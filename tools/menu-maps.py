"""Bake north-up selection maps from local Geofabrik extracts. See public/CREDITS.txt."""

import math
from pathlib import Path

import osmium
from shapely import LineString, MultiPoint, box, from_wkb, get_parts, line_merge, union_all
from shapely.affinity import affine_transform
from shapely.ops import polygonize


# The station anchors are JR station nodes; district and landmark labels are
# hand-picked WGS84 points in the same snapshots, in placement priority order.
GUIDES = {
    "osaka": {
        "pbf": "kansai-261213.osm.pbf",
        "stations": {"osaka": (135.4955732, 34.7022133)},  # n346685291
        "labels": [
            ("大阪城", 135.5259, 34.6873),
            ("中之島", 135.4896, 34.6920),
            ("淀川", 135.4636, 34.7010),
            ("十三", 135.4822, 34.7205),
            ("京橋", 135.5343, 34.6961),
            ("新大阪", 135.5002, 34.7335),
            ("本町", 135.5007, 34.6835),
            ("福島", 135.4868, 34.6973),
            ("都島", 135.5259, 34.7090),
            ("西九条", 135.4663, 34.6823),
            ("天満", 135.5123, 34.7049),
            ("なんば", 135.4997, 34.6672),
            ("天王寺", 135.5152, 34.6473),
            ("鶴橋", 135.5302, 34.6654),
            ("大阪港", 135.4344, 34.6539),
            ("江坂", 135.4971, 34.7589),
        ],
        # One running track per line, using route membership rather than way names.
        "lines": {
            "orange": ("大阪環状線", [10073682]),
            "teal": ("JR 京都線・神戸線", [11808754, 11808751]),
        },
    },
    "tokyo": {
        "pbf": "kanto-261201.osm.pbf",
        "stations": {
            "shinjuku": (139.7005142, 35.6902618),  # n2389061844
            "tokyo": (139.7667060, 35.6812546),  # n2149761647
        },
        "labels": [
            ("皇居", 139.7535, 35.6852),
            ("明治神宮", 139.6993, 35.6764),
            ("東京ドーム", 139.7519, 35.7056),
            ("渋谷", 139.7018, 35.6581),
            ("秋葉原", 139.7730, 35.6984),
            ("四ツ谷", 139.7306, 35.6860),
            ("六本木", 139.7335, 35.6625),
            ("銀座", 139.7651, 35.6720),
            ("上野", 139.7765, 35.7134),
            ("高田馬場", 139.7036, 35.7127),
            ("神楽坂", 139.7356, 35.7037),
            ("新宿御苑", 139.7101, 35.6852),
            ("中野", 139.6655, 35.7058),
            ("両国", 139.7930, 35.6958),
            ("池袋", 139.7112, 35.7302),
            ("東京タワー", 139.7454, 35.6586),
        ],
        "lines": {
            "orange": ("中央線快速", [10363876]),
            "teal": ("山手線", [1972920]),
        },
    },
}
WIDTH, HEIGHT = 2000, 1400
FRAME = box(0, 0, WIDTH, HEIGHT)
LINES = {
    "secondary": ("#42627e", 1.5, 0.6),
    "primary": ("#42627e", 1.8, 0.85),
    "rail": ("#658ba8", 1.8, 0.8),
    "teal": ("#68c8c3", 4, 1),
    "orange": ("#ffac77", 4, 1),
}


def projection(stations):
    """Local metric projection about the mean station position; 1 unit = 10 m."""
    lon, lat = (sum(axis) / len(axis) for axis in zip(*stations.values()))
    angle = math.radians(lat)
    x = 11141.3 * math.cos(angle) - 9.35 * math.cos(3 * angle)
    y = -11113.3 + 55.98 * math.cos(2 * angle)
    return [x, 0, 0, y, WIDTH / 2 - x * lon, HEIGHT / 2 - y * lat]


def sea(coasts):
    # OSM coastlines keep water on the right. Projected Y points down, so
    # sample on the mathematical left to distinguish the bay from its islands.
    samples = []
    for coast in coasts:
        (x, y), (u, v) = coast.coords[:2]
        samples.append(((x + u) / 2 - (v - y) * 1e-5, (y + v) / 2 + (u - x) * 1e-5))
    water = MultiPoint(samples)
    for face in polygonize(union_all([FRAME.boundary, *coasts])):
        if face.intersects(water):
            yield face


def extract(guide, matrix):
    pbf = Path(".cache") / guide["pbf"]
    routes = {key: color for color, (_, keys) in guide["lines"].items() for key in keys}
    tracks = {}
    for rel in osmium.FileProcessor(pbf, osmium.osm.RELATION).with_filter(osmium.filter.IdFilter(list(routes))):
        for member in rel.members:
            if member.type == "w" and member.role != "platform":
                tracks[member.ref] = routes[rel.id]

    roads = ["secondary", "primary", "trunk", "motorway"]
    areas = [("natural", "water"), ("waterway", "riverbank"), ("natural", "wood"),
             ("leisure", "park"), ("leisure", "garden"), ("landuse", "forest")]
    ways = [("highway", kind) for kind in roads] + [("railway", "rail"), ("natural", "coastline")]
    source = (osmium.FileProcessor(pbf, osmium.osm.NODE | osmium.osm.WAY)
              .with_areas(osmium.filter.TagFilter(*areas))
              .with_filter(osmium.filter.EntityFilter(osmium.osm.WAY | osmium.osm.AREA))
              .with_filter(osmium.filter.TagFilter(*areas, *ways)))
    layers = {key: [] for key in ["park", "water", "coast", *LINES]}
    factory = osmium.geom.WKBFactory()
    for obj in source:
        # Reject distant objects before converting the region to Shapely.
        nodes = next(iter(obj.outer_rings()), None) if obj.is_area() else obj.nodes
        if not nodes or not (head := nodes[0].location).valid():
            continue
        if not (-1000 <= matrix[0] * head.lon + matrix[4] <= WIDTH + 1000 and
                -1000 <= matrix[3] * head.lat + matrix[5] <= HEIGHT + 1000):
            continue
        if obj.is_area():
            if not any(obj.tags.get(key) == value for key, value in areas):
                continue
            layer = "water" if obj.tags.get("natural") == "water" or obj.tags.get("waterway") == "riverbank" else "park"
            geom = from_wkb(factory.create_multipolygon(obj))
        else:
            road = obj.tags.get("highway")
            if obj.tags.get("natural") == "coastline":
                layer = "coast"
            elif road in roads:
                layer = "secondary" if road == "secondary" else "primary"
            elif obj.tags.get("railway") == "rail" and ("service" not in obj.tags or obj.id in tracks):
                layer = tracks.get(obj.id, "rail")
            else:
                continue
            nodes = [n.location for n in obj.nodes if n.location.valid()]
            if len(nodes) < 2:
                continue
            geom = LineString([(n.lon, n.lat) for n in nodes])
        geom = affine_transform(geom, matrix)
        if geom.intersects(FRAME):
            clipped = geom.intersection(FRAME)
            layers[layer].extend(part for part in get_parts(clipped) if part.length > 0)
    layers["water"].extend(sea(layers.pop("coast")))
    return layers


def path(line, closed=False):
    points = [f"{round(x)},{round(y)}" for x, y in line.coords]
    if closed:
        return "M" + " ".join(points[:-1]) + "Z"
    return "M" + " ".join(points)


def render(layers):
    svg = [
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {WIDTH} {HEIGHT}" fill="none" stroke-linecap="round" stroke-linejoin="round">',
        '<!-- Map data (c) OpenStreetMap contributors, ODbL 1.0. See CREDITS.txt. -->',
        f'<rect width="{WIDTH}" height="{HEIGHT}" fill="#10243a"/>',
    ]
    for layer, color, minimum in [("park", "#194646", 110), ("water", "#204f76", 10)]:
        shapes = union_all([p for p in layers[layer] if p.area >= minimum]).simplify(0.9)
        rings = []
        for polygon in get_parts(shapes):
            rings.append(path(polygon.exterior, True))
            rings.extend(path(hole, True) for hole in polygon.interiors if hole.length > 16)
        svg.append(f'<path fill="{color}" fill-rule="evenodd" d="{"".join(rings)}"/>')
    for layer, (color, width, opacity) in LINES.items():
        merged = line_merge(union_all(layers[layer])).simplify(0.8)
        d = "".join(path(line) for line in get_parts(merged) if line.length > 0.5)
        svg.append(f'<path stroke="{color}" stroke-width="{width}" opacity="{opacity}" d="{d}"/>')
    return "\n".join([*svg, "</svg>", ""])


def metadata(city, guide, matrix):
    def point(lon, lat):
        return f"x: {matrix[0] * lon + matrix[4]:.1f}, y: {matrix[3] * lat + matrix[5]:.1f}"

    return [
        f"  {city}: {{",
        f"    lines: ['{guide['lines']['orange'][0]}', '{guide['lines']['teal'][0]}'],",
        "    stations: {",
        *(f"      {key}: {{ {point(*loc)} }}," for key, loc in guide["stations"].items()),
        "    },",
        "    labels: [",
        *(f"      {{ name: '{name}', {point(lon, lat)} }}," for name, lon, lat in guide["labels"]),
        "    ],",
        "  },",
    ]


if __name__ == "__main__":
    output = Path("public/shared/maps")
    output.mkdir(parents=True, exist_ok=True)
    typescript = [
        "// Generated by tools/menu-maps.py. Map data (c) OpenStreetMap contributors, ODbL 1.0.",
        "import type { CityId } from '../stations/registry.ts'",
        "",
        f"export const SHEET = {{ width: {WIDTH}, height: {HEIGHT} }} as const",
        "",
        "export interface CityGuide {",
        "  readonly lines: readonly [string, string]",
        "  readonly stations: Readonly<Record<string, { x: number; y: number }>>",
        "  readonly labels: readonly { name: string; x: number; y: number }[]",
        "}",
        "",
        "export const CITY_GUIDES: Record<CityId, CityGuide> = {",
    ]
    maps = {}
    for city, guide in GUIDES.items():
        matrix = projection(guide["stations"])
        typescript.extend(metadata(city, guide, matrix))
        maps[city] = render(extract(guide, matrix))
        print(f"{city}: {len(maps[city])} bytes", flush=True)
    for city, svg in maps.items():
        (output / f"{city}.svg").write_text(svg, encoding="utf8", newline="\n")
    Path("src/menu/cityGuides.ts").write_text("\n".join([*typescript, "}", ""]), encoding="utf8", newline="\n")
