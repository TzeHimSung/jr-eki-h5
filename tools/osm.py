"""Extract the Umeda public walkway network from a dated Geofabrik Kansai extract."""

import concurrent.futures
import hashlib
import json
from pathlib import Path
import requests
import osmium
from shapely.geometry import Point, LineString, box
from shapely.ops import unary_union

url = "https://download.geofabrik.de/asia/japan/kansai/kansai-261213.osm.pbf"
cache = Path(".cache")
cache.mkdir(exist_ok=True)
pbf = cache / "kansai-261213.osm.pbf"


def download():
    checksum = requests.get(url + ".md5", timeout=20).text.split()[0]
    size = int(requests.head(url, timeout=20).headers["content-length"])
    chunk = 8 * 1024 * 1024

    def fetch(offset):
        end = min(size, offset + chunk) - 1
        part = cache / f"region-{offset}.part"
        if part.exists() and part.stat().st_size == end - offset + 1:
            return part
        for i in range(4):
            try:
                r = requests.get(
                    url, headers={"Range": f"bytes={offset}-{end}"}, timeout=85
                )
                assert r.status_code == 206 and len(r.content) == end - offset + 1, (
                    r.status_code
                )
                part.write_bytes(r.content)
                return part
            except Exception:
                if i == 3:
                    raise

    with concurrent.futures.ThreadPoolExecutor(6) as pool, pbf.open("wb") as out:
        md5 = hashlib.md5()
        for part in pool.map(fetch, range(0, size, chunk)):
            data = part.read_bytes()
            out.write(data)
            md5.update(data)
        assert md5.hexdigest() == checksum


if not pbf.is_file() or pbf.stat().st_size != 357384075:
    download()


# X is parallel to the high-level tracks, positive towards Kyoto.
def local(loc):
    x, z = (loc.lon - 135.496) * 91590, (34.7025 - loc.lat) * 110936
    return (round(0.853 * x - 0.523 * z + 12, 1), round(0.523 * x + 0.853 * z - 5, 1))


disk = Point(0, 0).buffer(510)


def extract():
    paths = []
    for w in (
        osmium.FileProcessor(str(pbf), osmium.osm.NODE | osmium.osm.WAY)
        .with_locations()
        .with_filter(osmium.filter.EntityFilter(osmium.osm.WAY))
        .with_filter(
            osmium.filter.TagFilter(
                *[("highway", h) for h in ("pedestrian", "footway", "path", "steps")]
            )
        )
    ):
        if w.tags.get("access") in ("no", "private") or w.tags.get("foot") == "no":
            continue
        if not w.nodes or not w.nodes[0].location.valid():
            continue
        if (
            abs(w.nodes[0].lon - 135.496) > 0.01
            or abs(w.nodes[0].lat - 34.7025) > 0.009
        ):
            continue
        points = [local(n.location) for n in w.nodes if n.location.valid()]
        if len(points) < 2 or not LineString(points).intersects(disk):
            continue
        tags = {
            k: v
            for k, v in w.tags
            if k
            in {
                "level",
                "highway",
                "layer",
                "tunnel",
                "bridge",
                "indoor",
                "width",
                "footway",
                "name",
                "area",
                "incline",
                "location",
            }
        }
        paths.append([points, tags])
    return paths


source = cache / "paths.json"
if not source.exists():
    source.write_text(json.dumps(extract(), ensure_ascii=False), encoding="utf8")
paths = []
for coords, tags in json.loads(source.read_text(encoding="utf8")):
    if tags.get("highway") == "steps" or ";" in tags.get("level", ""):
        continue
    y = (
        -6
        if tags.get("level") == "-1" or tags.get("tunnel") == "yes"
        else (6 if "bridge" in tags or tags.get("level") == "1" else 0)
    )
    line = LineString(coords).intersection(disk)
    for section in getattr(line, "geoms", [line]):
        if section.length < 0.5:
            continue
        w = 6 if tags.get("highway") == "pedestrian" else 4 if y != 0 else 3
        points = [[round(x, 1), round(z, 1)] for x, z in section.simplify(0.18).coords]
        paths.append(
            dict(
                points=points, y=y, width=w, crossing=tags.get("footway") == "crossing"
            )
        )
surfaces = []
for y in (0, 6, -6):
    # The station has dedicated indoor surfaces. OSM ways passing through
    # these volumes must not bridge tracks, shops, or ticket barriers.
    skip = {
        0: box(-161, -65, 104, 63),
        6: box(-480, -68, 480, 65),
        -6: box(-188, -218, -47, -106),
    }[y]
    ground = unary_union(
        [
            LineString(p["points"]).buffer(p["width"] / 2, quad_segs=2)
            for p in paths
            if p["y"] == y
        ]
    ).difference(skip)
    for poly in getattr(ground, "geoms", [ground]):
        if poly.area < 24:
            continue
        poly = poly.simplify(0.23)
        rings = [
            [[round(x, 3), round(z, 3)] for x, z in r.coords]
            for r in [poly.exterior, *poly.interiors]
        ]
        surfaces.append(dict(y=y, rings=rings))
Path("public/walkways.json").write_text(
    json.dumps({"paths": paths, "surfaces": surfaces}, separators=(",", ":"))
)
print(len(paths), "walkways")
