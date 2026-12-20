"""Read only the Osaka Station block and its neighbours from the PLATEAU data."""

import concurrent.futures
import io
import json
import re
import struct
import sys
import xml.etree.ElementTree as ET
import zipfile
import zlib
from pathlib import Path

import requests

s = requests.Session()


def obtain(url, start, end):
    r = s.get(url, headers={"Range": f"bytes={start}-{end}"}, stream=True, timeout=60)
    if r.status_code != 206 or not (r.headers.get("Content-Range") or "").startswith(
        "bytes " + str(start) + "-"
    ):
        raise Exception(f"{r.status_code} {r.headers.get('Content-Range')}")
    return r.content


def find_dir(url, n):
    x = obtain(url, n - 4096, n - 1)
    i = x.rfind(b"PK\x05\x06")
    _, _, _, _, cnt, size, offset, l = struct.unpack_from("<4sHHHHIIH", x, i)
    print("central directory:", cnt, size, offset)
    if cnt == 65535 or size == 4294967295:
        _, _, _, _, _, _, _, cnt, size, offset = struct.unpack_from(
            "<4sQHHIIQQQQ", x, x.rfind(b"PK\x06\x06")
        )
    if size > 16000000:
        raise ValueError("Unexpected archive directory size")
    archive = obtain(url, offset, n - 1)
    files = zipfile.ZipFile(io.BytesIO(archive)).infolist()
    for f in files:
        f.header_offset += offset
    return files


base = "https://www.geospatial.jp/ckan/api/3/action/package_show?id=plateau-27100-osaka-shi-2025"
d = s.get(base, timeout=60).json()["result"]
url = next(r["url"] for r in d["resources"] if r["url"].endswith("citygml_1_op.zip"))


def load(a):
    h = obtain(url, a.header_offset, a.header_offset + a.compress_size + 512)
    size = 30 + sum(struct.unpack_from("<HH", h, 26))
    b = h[size : size + a.compress_size]
    b = zlib.decompress(b, -15) if a.compress_type == 8 else b
    assert zlib.crc32(b) == a.CRC
    return b


with s.get(url, headers={"Range": "bytes=0-15"}, timeout=60, stream=True) as header:
    f = find_dir(url, int(header.headers["Content-Range"].split("/")[-1]))

out = []
detail = "--detail" in sys.argv


def coords(ring):
    v = list(map(float, ring.text.split()))
    for lat, lng, alt in zip(v[::3], v[1::3], v[2::3]):
        a, b = (lng - 135.496) * 91590, (34.7025 - lat) * 110936
        yield (
            round(0.853 * a - 0.523 * b + 12, 2),
            round(0.523 * a + 0.853 * b - 5, 2),
            round(alt, 2),
        )


def feature_id(t):
    return t.get("{http://www.opengis.net/gml}id")


def appearances(tree):
    textures = {}
    for texture in tree.iter("ParameterizedTexture"):
        name = Path(texture.findtext("imageURI")).name
        for target in texture.findall("target"):
            coords_by_ring = {}
            for uv in target.iter("textureCoordinates"):
                coords_by_ring[uv.get("ring").lstrip("#")] = [
                    round(float(v), 6) for v in uv.text.split()[:-2]
                ]
            textures[target.get("uri").lstrip("#")] = (name, coords_by_ring)
    return textures


def local_geometry(tree):
    textures = appearances(tree)
    for t in tree.iter("Road"):
        for ring in t.findall(".//lod1MultiSurface//exterior//posList"):
            pts = [[x, z] for x, z, _ in coords(ring)][:-1]
            if len(pts) > 2 and any(x * x + z * z < 825**2 for x, z in pts):
                yield pts
    for t in tree.iter("Building"):
        if t.find("lod2Solid") is None:
            continue
        ring = t.find(".//lod0FootPrint//exterior//posList")
        if ring is None:
            ring = t.find(".//lod0RoofEdge//exterior//posList")
        if ring is None:
            continue
        pts = list(coords(ring))
        if not any(x * x + z * z < 825**2 for x, z, _ in pts):
            continue
        cx, cz = [round((min(a) + max(a)) / 2, 1) for a in list(zip(*pts))[:2]]
        faces, holes, mapping = [], {}, {}
        image = None
        for face in t.findall(".//lod2MultiSurface//Polygon"):
            rings = face.findall("./exterior/LinearRing") + face.findall("./interior/LinearRing")
            paths = [list(coords(r.find("posList")))[:-1] for r in rings]
            if not paths or min(map(len,paths)) < 3:
                continue
            idx=len(faces)
            faces.append(paths[0])
            if len(paths)>1:
                holes[idx]=paths[1:]
            mapped = textures.get(feature_id(face))
            if mapped:
                name, uvs=mapped
                if image and name!=image:
                    raise ValueError(f"Multiple atlases for {feature_id(t)}")
                image=name
                uv=[v for r in rings for v in uvs.get(feature_id(r),[])]
                if len(uv)==2*sum(map(len,paths)):
                    mapping[idx]=uv
        if not any(faces):
            continue
        ground = min(p[2] for f in faces for p in f)
        def ring3(path):
            return [[x,round(h-ground,2),z] for x,z,h in path]
        yield {
            "id": feature_id(t),
            "center": [cx, cz],
            "footprint":[[x,z] for x,z,_ in pts[:-1]],
            "elevation":ground,
            "faces":[ring3(p) for p in faces],
            **({"holes":{i:[ring3(p) for p in paths] for i,paths in holes.items()}} if holes else {}),
            **({"texture":image,"uv":mapping} if mapping else {}),
        }


def parse(a):
    if not re.search(
        r"/(523503[345][89]|523504[345]0)_"
        + ("(bldg|tran)" if detail else "bldg")
        + r".*gml$",
        a.filename,
    ):
        return []
    path = Path(".cache", Path(a.filename).name)
    if not path.exists():
        path.write_bytes(load(a))
    tree = ET.parse(path)
    for t in tree.iter():
        t.tag = t.tag.split("}")[-1]
    if detail:
        return list(local_geometry(tree))
    result = []
    for t in tree.iter("Building"):
        h = float(t.findtext("measuredHeight") or 0)
        if h < 6:
            continue
        ring = t.find(".//lod0FootPrint//exterior//posList")
        if ring is None:
            continue
        arr = list(map(float, ring.text.split()))
        xy = [
            (round((lng - 135.496) * 91590, 1), round((34.7025 - lat) * 110936, 1))
            for lat, lng in zip(arr[::3], arr[1::3])
        ][:-1]
        if len(xy) < 3:
            continue
        x0, z0 = map(min, zip(*xy))
        x1, z1 = map(max, zip(*xy))
        if abs(x0 + x1) > 2750 or abs(z0 + z1) > 2600:
            continue
        if h < 18 and max(abs(x0), abs(z0)) > 630:
            continue
        result.append([h, xy])
    return result


Path(".cache").mkdir(exist_ok=True)
with concurrent.futures.ThreadPoolExecutor(4) as p:
    for r in p.map(parse, [i for i in f if i.filename.endswith(".gml")]):
        out.extend(r)
if not out:
    raise ValueError("No Osaka footprints were found")
if detail:
    data = {
        "roads": [a for a in out if isinstance(a, list)],
        "buildings": [a for a in out if isinstance(a, dict)],
    }
    images={b["texture"] for b in data["buildings"] if "texture" in b}
    out_dir=Path("public/stations/osaka/city")
    out_dir.mkdir(parents=True, exist_ok=True)
    atlas=[item for item in f if "_appearance/" in item.filename and Path(item.filename).name in images]
    assert len(images)==len(atlas)
    def extract_image(entry):
        path=out_dir/Path(entry.filename).name
        if not path.exists() or zlib.crc32(path.read_bytes()) != entry.CRC:
            path.write_bytes(load(entry))
    with concurrent.futures.ThreadPoolExecutor(4) as pool:
        list(pool.map(extract_image,atlas))
    print(len(data["roads"]), "roads", len(data["buildings"]), "buildings", len(images), "appearance maps")
    Path("public/stations/osaka/city.json").write_text(json.dumps(data, separators=(",", ":")))
else:
    Path("public/stations/osaka/far.json").write_text(json.dumps(out, separators=(",", ":")))
print(len(out), "building outlines")
