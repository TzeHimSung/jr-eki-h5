"""Bake the offline national transport layers. See public/CREDITS.txt for snapshot and licence."""

from collections import defaultdict
import gzip
import json
from pathlib import Path
import re

import numpy as np
import osmium
import shapely as geo


PBF = Path(".cache/japan-261201.osm.pbf")
OUTPUT = Path(".cache/menu-transport")
TILE = 6400
CITY_RADIUS = 1200
STREET_RADIUS = 650
# Operating railway and train relations, including shared/mini-Shinkansen tracks.
# The highspeed tag alone both misses running lines and includes test tracks.
SHINKANSEN = {
    5947648, 1860622, 5361971, 5361845,  # Hokkaido, Tohoku, Akita, Yamagata
    1860557, 18877841, 1926393,          # Joetsu (two sections), Hokuriku
    5263977, 1837932, 1565609, 7356208,  # Tokaido, Sanyo, Kyushu, Nishi Kyushu
    1948965, 12437350, 1950427, 12440668,  # Komachi and Tsubasa through routes
}
ROADS = {
    "motorway": "motorway", "trunk": "trunk", "primary": "road", "secondary": "road",
    "tertiary": "road", "motorway_link": "road", "trunk_link": "road",
    "unclassified": "block", "residential": "block",
}
WAYS = [
    *(("highway", key) for key in ROADS),
    *(("railway", key) for key in ("rail", "light_rail", "subway", "monorail", "tram")),
    ("waterway", "river"), ("waterway", "canal"),
]
WATER = [("natural", "water"), ("waterway", "riverbank")]
GREEN = [("leisure", "park"), ("leisure", "garden"), ("natural", "wood"), ("landuse", "forest")]
# Maximum simplification error in the city, in the countryside and at national scale.
ERROR = {
    "shinkansen": (0.6, 1, 12), "jr": (0.7, 1.5, 16), "rail": (0.8, 2, 18),
    "motorway": (0.8, 2, 20), "trunk": (1, 3, 26), "road": (1.2, 4, None),
    "block": (0.8, 0.8, None), "river": (2, 8, 36),
    "water": (1.1, 7, 25), "park": (2, 5, None),
}


def project(xy):
    """North-up in the same global space as the coast and station pins (~10 m/unit)."""
    lon, lat = xy.T if isinstance(xy, np.ndarray) else xy
    result = (lon - 122) * 9000, (46 - lat) * 11100
    return np.asarray(result).T if isinstance(xy, np.ndarray) else result


def city_index():
    cities = json.loads(Path("tools/menu-cities.json").read_text(encoding="utf8"))
    centres = project(np.array([(c["lon"], c["lat"]) for c in cities]))
    # Index neighbouring centres for the millions of minor ways outside the guides.
    cells = defaultdict(list)
    for x, y in centres.tolist():
        col, row = int(x // CITY_RADIUS), int(y // CITY_RADIUS)
        for i in range(col - 1, col + 2):
            for j in range(row - 1, row + 2):
                cells[i, j].append((x, y))

    def nearby(way, radius):
        head = way.nodes[0].location
        if not head.valid():
            return False
        x, y = project((head.lon, head.lat))
        return any((x - a)**2 + (y - b)**2 < radius**2
                   for a, b in cells.get((int(x // CITY_RADIUS), int(y // CITY_RADIUS)), ()))

    return centres, nearby


def is_jr(tags):
    operator = tags.get("operator", "")
    return "旅客鉄道" in operator or operator.startswith(("JR ", "JR東", "JR西", "JR四国", "JR九州", "JR北海道"))


def railway_routes():
    # Fill operator gaps on running tracks from train-route membership.
    tracks, express = set(), set()
    routes = (osmium.FileProcessor(PBF, osmium.osm.RELATION)
              .with_filter(osmium.filter.TagFilter(("route", "train"), ("route", "railway"))))
    for route in routes:
        if route.id in SHINKANSEN:
            express.update(m.ref for m in route.members if m.type == "w")
        if route.tags.get("route") == "train" and (is_jr(route.tags) or route.id in SHINKANSEN):
            tracks.update(m.ref for m in route.members if m.type == "w" and m.role != "platform")
    return tracks, express


def line_layer(way, tracks, express, nearby):
    tags = way.tags
    road = tags.get("highway")
    if road in ROADS:
        layer = ROADS[road]
        if layer == "block" and not nearby(way, STREET_RADIUS):
            return None
        if road in ("tertiary", "motorway_link", "trunk_link") and not nearby(way, CITY_RADIUS):
            return None
        return layer
    railway = tags.get("railway")
    if railway:
        usage = tags.get("usage")
        if usage in ("test", "yard") or ("service" in tags and way.id not in tracks):
            return None
        if railway == "rail":
            if tags.get("highspeed") == "yes" or way.id in express:
                return "shinkansen"
            main = usage in (None, "main") and tags.get("railway:traffic_mode") != "freight"
            if main and (is_jr(tags) or (way.id in tracks and not tags.get("operator"))):
                return "jr"
        return "rail"
    if tags.get("waterway") == "river" or (tags.get("waterway") == "canal" and nearby(way, CITY_RADIUS)):
        return "river"
    return None


def extract(nearby):
    tracks, express = railway_routes()
    source = (osmium.FileProcessor(PBF, osmium.osm.NODE | osmium.osm.WAY)
              .with_locations("sparse_mem_array")
              .with_areas(osmium.filter.TagFilter(*WATER, *GREEN))
              .with_filter(osmium.filter.EntityFilter(osmium.osm.WAY | osmium.osm.AREA))
              .with_filter(osmium.filter.TagFilter(*WAYS, *WATER, *GREEN)))
    factory = osmium.geom.WKBFactory()
    layers = defaultdict(list)
    refs = defaultdict(list)
    invalid = 0
    for obj in source:
        if obj.is_area():
            if any(obj.tags.get(k) == v for k, v in WATER):
                layer = "water"
            elif any(obj.tags.get(k) == v for k, v in GREEN):
                layer = "park"
            else:
                continue
        else:
            layer = line_layer(obj, tracks, express, nearby)
            if not layer:
                continue
        try:
            wkb = factory.create_multipolygon(obj) if obj.is_area() else factory.create_linestring(obj.nodes)
        except (osmium.InvalidLocationError, RuntimeError):
            # Skip broken rings and ways with fewer than two usable nodes.
            invalid += 1
            continue
        if layer in ("motorway", "trunk"):
            ref = obj.tags.get("ref", "").split(";")[0]
            pattern = r"[A-Z]\d{1,3}[A-Z]?" if layer == "motorway" else r"\d{1,3}"
            if re.fullmatch(pattern, ref):
                refs[layer].append((len(layers[layer]), ref))
        layers[layer].append(bytes.fromhex(wkb))
    print(f"Skipped {invalid} invalid geometries")
    return layers, refs


def encode(parts, polygons=False):
    """SVG paths in absolute coordinates. Inner rings wind opposite to the shell."""
    lines = geo.get_rings(geo.orient_polygons(parts)) if polygons else parts
    paths = []
    for line in lines:
        points = [f"{round(x)},{round(y)}" for x, y in line.coords]
        if polygons:
            paths.append("M" + "L".join(points[:-1]) + "Z")
        else:
            paths.append("M" + "L".join(points))
    return "".join(paths)


def tiles(shapes, polygons):
    """Simplify before clipping so roads meet exactly on both sides of a tile edge."""
    index = geo.STRtree(shapes)
    x0, y0, x1, y1 = (geo.total_bounds(shapes) // TILE).astype(int)
    for col in range(x0, x1 + 1):
        for row in range(y0, y1 + 1):
            x, y = col * TILE, row * TILE
            frame = geo.box(x, y, x + TILE, y + TILE)
            group = shapes[np.sort(index.query(frame))]
            if not len(group):
                continue
            left, top, right, bottom = geo.bounds(group).T
            crosses = (left < x) | (top < y) | (right > x + TILE) | (bottom > y + TILE)
            group[crosses] = geo.intersection(group[crosses], frame, grid_size=1)
            parts = geo.get_parts(group)
            kind = geo.GeometryType.POLYGON if polygons else geo.GeometryType.LINESTRING
            parts = parts[(geo.get_type_id(parts) == kind) & ~geo.is_empty(parts)]
            if len(parts):
                yield f"{col}-{row}", encode(parts, polygons)


def shields(lines, refs, spacing):
    # Prefer labels along the longer stretches of each numbered road.
    ids, numbers = zip(*refs)
    ways = lines[list(ids)]
    centres = geo.line_interpolate_point(ways, 0.5, normalized=True)
    points = np.rint(geo.get_coordinates(centres)).astype(int).tolist()
    seen = set()
    for i in np.argsort(-geo.length(ways), kind="stable"):
        x, y = points[i]
        key = x // spacing, y // spacing, numbers[i]
        if key not in seen:
            seen.add(key)
            yield x, y, numbers[i]


def corridors(shapes, tolerance):
    """At small scales a parallel carriageway or running track can hide under its neighbour."""
    lines = geo.simplify(shapes, tolerance, preserve_topology=False)
    lines = lines[geo.length(lines) >= tolerance / 2]
    lines = lines[np.argsort(-geo.length(lines), kind="stable")]
    index = geo.STRtree(lines)
    hidden = np.zeros(len(lines), dtype=bool)
    for i, line in enumerate(lines):
        if not hidden[i]:
            nearby = index.query(geo.buffer(line, tolerance, quad_segs=2), predicate="covers")
            hidden[nearby[nearby > i]] = True
    return lines[~hidden]


def geometry(layer, shapes, districts):
    polygons = layer in ("water", "park")
    local, regional, national = ERROR[layer]
    if polygons:
        shapes = geo.get_parts(shapes)
        area = geo.area(shapes)
        urban = geo.intersects(districts, shapes)
        keep = urban & (area >= (18 if layer == "water" else 60))
        if layer == "water":
            keep |= area >= 600
        else:
            # Large forests can span tens of kilometres beyond a city's outskirts.
            urban &= area < 10000
        shapes = shapes[keep]
        tolerance = np.where(urban[keep], local, regional)
    else:
        # Do not node the network at every crossing: that would split flyovers,
        # prevent simplification and leave many tiny isolated segments.
        shapes = geo.get_parts(geo.line_merge(geo.multilinestrings(shapes)))
        tolerance = np.where(geo.intersects(districts, shapes), local, regional)

    if layer in ("shinkansen", "jr"):
        yield "japan", encode(corridors(shapes, 50))
    if national:
        if polygons:
            coarse = geo.simplify(shapes[geo.area(shapes) >= 10000], national, preserve_topology=False)
        elif layer == "river":
            coarse = geo.simplify(shapes[geo.length(shapes) >= 1200], national, preserve_topology=False)
        else:
            coarse = corridors(shapes, national)
        coarse = geo.get_parts(geo.set_precision(coarse, 1))
        yield "overview", encode(coarse[~geo.is_empty(coarse)], polygons)
    detail = geo.simplify(shapes, tolerance, preserve_topology=layer == "water")
    detail = geo.get_parts(geo.set_precision(detail, 1))
    yield from tiles(detail[~geo.is_empty(detail)], polygons)


def save(path, data):
    raw = json.dumps(data, ensure_ascii=False, separators=(",", ":")).encode("utf8")
    path.write_bytes(gzip.compress(raw, compresslevel=9, mtime=0))


def bake():
    centres, nearby = city_index()
    districts = geo.union_all(geo.buffer(geo.points(centres), CITY_RADIUS))
    geo.prepare(districts)
    layers, refs = extract(nearby)
    atlas = defaultdict(dict)
    for layer in ERROR:
        blobs = layers.pop(layer)
        print(f"{layer}: {len(blobs)} features", flush=True)
        shapes = geo.transform(geo.from_wkb(blobs), project)
        for key, path in geometry(layer, shapes, districts):
            atlas[key][layer] = path
        if layer in refs:
            atlas["overview"].setdefault("refs", []).extend(shields(shapes, refs[layer], 2400))
            for x, y, ref in shields(shapes, refs[layer], 500):
                atlas[f"{x // TILE}-{y // TILE}"].setdefault("refs", []).append((x, y, ref))
    atlas["overview"]["tiles"] = sorted(atlas.keys() - {"overview", "japan"})
    OUTPUT.mkdir(parents=True, exist_ok=True)
    for key, data in atlas.items():
        save(OUTPUT / f"{key}.bin", data)
    print(f"{len(atlas) - 2} tiles, overview and country map written to {OUTPUT}")


if __name__ == "__main__":
    bake()
