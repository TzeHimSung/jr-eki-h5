"""Extract the Umeda public walkway network from a dated Geofabrik Kansai extract."""

import concurrent.futures
import hashlib
import json
from pathlib import Path
import requests
import osmium
from shapely.geometry import Point, LineString, box, Polygon
from shapely import set_precision
import re
import sys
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


# Keep contiguous corridors to Shin Umeda City, Herbis, Chayamachi and
# Izumi-no-Hiroba, not an arbitrary enlargement of all surrounding suburbs.
disk = unary_union([Point(0, 0).buffer(510), box(-409,-675,-105,-350),
    box(300,-482,652,136),box(328,87,587,452),box(-606,114,-369,283)])
disk_buffer=disk.buffer(85)



def vertex(p):
    return [round(p.x,1),round(p.y,1)]


def number(value, backup):
    found=re.match(r"^(\d+(?:\.\d+)?)",value or "")
    return float(found[1]) if found else backup


def extract():
    paths=[]
    result={"street":[],"walkways":[],"shops":[],"platforms":[],"rails":[],"landscape":[],"sites":[]}
    traffic={"primary":12,"secondary":10,"tertiary":9,"trunk":15,"unclassified":5.5,"residential":4.5,
      "primary_link":6,"secondary_link":6,"tertiary_link":6,"trunk_link":6,"service":3.8,"living_street":4.5}
    for o in (osmium.FileProcessor(str(pbf),osmium.osm.NODE|osmium.osm.WAY).with_locations()
              .with_filter(osmium.filter.KeyFilter("shop","amenity","entrance","railway","highway","natural","barrier","tourism","public_transport","man_made","landuse","leisure","building","place"))):
        if o.is_node(): head=o.location
        elif len(o.nodes)>1: head=o.nodes[0].location
        else: continue
        if not head.valid() or abs(head.lon-135.496)>.015 or abs(head.lat-34.7025)>.013:continue
        tags=dict(o.tags)
        pts=[local(head)] if o.is_node() else [local(n.location) for n in o.nodes if n.location.valid()]
        if not pts:continue
        geom=Point(pts[0]) if len(pts)==1 else LineString(pts)
        if not geom.intersects(disk_buffer):continue
        ident=o.type_str()+str(o.id)
        name=tags.get("name:ja",tags.get("name",""))
        level=tags.get("level")
        rail=tags.get("railway")
        road=tags.get("highway")
        food=tags.get("amenity")
        def point(kind):
            x,z=vertex(geom.centroid)
            return {k:v for k,v in dict(id=ident,x=x,z=z,type=kind,name=name,
                en=tags.get("name:en"),ref=tags.get("ref"),level=level).items() if v is not None and v!=""}
        if tags.get("shop") or food in ("cafe","restaurant","fast_food","pub","bar","pharmacy","bank"):
            if name:result["shops"].append(point(tags.get("shop",food)))
        if rail=="platform" and tags.get("ref") and len(pts)>2:
            result["platforms"].append(dict(point("platform"),points=pts))
        if rail=="rail" and len(pts)>1:
            result["rails"].append(dict(point("rail"),points=pts,operator=tags.get("operator",""),layer=tags.get("layer","0")))
        if len(pts)>3 and pts[0]==pts[-1]:
            zone=tags.get("natural",tags.get("landuse",tags.get("leisure","")))
            if zone in ("park","water","grass","forest","shrubbery","garden","wood","construction") and Polygon(pts).area>25:
                result["landscape"].append(dict(point(zone),points=pts))
            if "building" in tags and name:
                result["sites"].append(dict(point(tags["building"]),points=pts,
                      height=number(tags.get("height"),0),stories=number(tags.get("building:levels"),0)))
        if tags.get("access") in ("private","no"):continue
        kind=None
        if road in ("steps","elevator","traffic_signals","crossing","bus_stop","street_lamp"):kind=road
        elif tags.get("natural")=="tree":kind="tree"
        elif rail=="subway_entrance":kind=rail
        elif tags.get("entrance") in ("yes","main","exit"):kind="entrance"
        elif food in ("bench","waste_basket","vending_machine","bicycle_parking","parking_entrance","toilets","drinking_water"):kind=food
        elif tags.get("barrier")=="bollard":kind="bollard"
        if kind and geom.intersects(disk):
            # Some platforms still carry highway=bus_stop in this extract
            # after the final UMEGLE service on 31 December 2025.
            if road=="bus_stop" and (tags.get("disused")=="yes" or
                  tags.get("network") in ("梅田エリア巡回バス","うめぐるバス")):
                continue
            p=point(kind)
            if road=="bus_stop" and tags.get("local_ref"):p["ref"]=tags["local_ref"]
            if road=="steps":p.update(points=pts,conveying=tags.get("conveying","no"),incline=tags.get("incline",""))
            result["walkways"].append(p)
        if o.is_node() or geom.length<.5:continue
        if road in traffic and not tags.get("tunnel") and tags.get("layer","0")=="0" and not tags.get("service") in ("driveway","parking_aisle"):
            result["street"].append(dict(id=ident,points=pts,type=road,name=name,
                width=number(tags.get("width"),traffic[road]),lanes=number(tags.get("lanes"),2),
                oneway=tags.get("oneway","no")))
        if road not in ("footway","pedestrian","path") or tags.get("foot")=="no":continue
        if ";" in (level or "") or level not in (None,"-1","0","1"):continue
        y=-6 if level=="-1" or tags.get("tunnel")=="yes" else (6 if "bridge" in tags or level=="1" else 0)
        for section in getattr((line:=geom.intersection(disk)),"geoms",[line]):
            if section.length<.5:continue
            w=max(1.8,min(14,number(tags.get("width"), 6 if road=="pedestrian" else 4 if y else 3)))
            points=[[round(x,1),round(z,1)] for x,z in section.simplify(.18).coords]
            paths.append(dict(id=ident,points=points,y=y,width=w,crossing=tags.get("footway")=="crossing",
                              area=tags.get("area")=="yes" and points[0]==points[-1]))
    return paths,result


def output(name,data):
    name.write_text(json.dumps(data,ensure_ascii=False,separators=(",",":")),encoding="utf8")


source=cache/"kansai-261213-umeda-v3.json"
if not source.exists() or "--extract" in sys.argv:
    output(source,extract())
paths,street=json.loads(source.read_text(encoding="utf8"))
surfaces=[]
for y in (0,6,-6):
    # Custom station structures own the tracks, each concourse and the gates.
    skip={0:box(-246,-64,126,64), 6:box(-510,-59,172,54),
          -6:box(-326,-245,-49,-91)}[y]
    parts=[]
    for path in paths:
        if path["y"]!=y:continue
        pts=path["points"]
        part=Polygon(pts).buffer(0) if path["area"] and len(pts)>3 else LineString(pts).buffer(path["width"]/2,quad_segs=2)
        parts.append(part)
    ground = set_precision(unary_union(parts).difference(skip).simplify(.145),.01)
    for poly in getattr(ground,"geoms",[ground]):
        if poly.area<18:continue
        rings=[[[round(x,2),round(z,2)] for x,z in r.coords] for r in [poly.exterior,*poly.interiors]]
        surfaces.append(dict(y=y,rings=rings))
output(Path("public/stations/osaka/walkways.json"),dict(paths=paths,surfaces=surfaces))
street["crosswalks"]=[p for p in paths if p["crossing"] and p["y"]==0]
output(Path("public/stations/osaka/street.json"),street)
print(len(paths),"paths",len(surfaces),"surfaces",{k:len(v) for k,v in street.items()})
