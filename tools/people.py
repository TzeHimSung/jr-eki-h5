"""Fit CC0 MakeHuman system clothing to the hm08 mesh. Run in a venv with bpy 4.5."""

import re
import sys
from pathlib import Path
from zipfile import ZipFile

import bpy
import numpy as np
import requests

cache = Path(".cache")
cache.mkdir(exist_ok=True)
for name, url in [
    (
        "base.obj",
        "https://raw.githubusercontent.com/makehumancommunity/makehuman/master/makehuman/data/3dobjs/base.obj",
    ),
    (
        "system.zip",
        "https://files.makehumancommunity.org/asset_packs/makehuman_system_assets/makehuman_system_assets_cc0.zip",
    ),
]:
    dst = cache / name
    if not dst.exists():
        with requests.get(url, stream=True, timeout=120) as r:
            r.raise_for_status()
            with dst.open("wb") as f:
                for p in r.iter_content(1024 * 1024):
                    f.write(p)
z = ZipFile(cache / "system.zip")
files = z.namelist()
if "--list" in sys.argv:
    print(" ".join(sorted(Path(f).stem for f in files if f.endswith(".obj"))))
    raise SystemExit(0)


def obj(s):
    return (
        z.read(next(e for e in files if "/" + s + ".obj" in e)).decode()
        if s != "base"
        else (cache / "base.obj").read_text()
    ).splitlines()


base = np.array(
    [list(map(float, l.split()[1:4])) for l in obj("base") if l.startswith("v ")]
)


def fitted(s):
    if s == "base":
        return base
    desc = z.read(next(e for e in files if "/" + s + ".mhclo" in e)).decode()
    scale = np.ones(3)
    for axis, i, j, val in re.findall(
        r"([xyz])_scale\s+(\d+)\s+(\d+)\s+([\d.]+)", desc
    ):
        d = "xyz".index(axis)
        scale[d] = abs(base[int(i), d] - base[int(j), d]) / float(val)
    pts = []
    for l in desc.split("verts 0", 1)[-1].split("delete_verts")[0].splitlines():
        w = l.strip().split()
        if not w or not w[0].isdigit():
            continue
        if len(w) == 1:
            pts.append(base[int(w[0])])
            continue
        if len(w) == 9:
            pts.append(
                np.array(w[3:6], float) @ base[np.array(w[0:3], int)]
                + np.array(w[6:], float) * scale
            )
    if len(pts) != len([l for l in obj(s) if l.startswith("v ")]):
        raise ValueError((s, len(pts)))
    return np.array(pts)


def part(name, tex, gender):
    uv = []
    tri = []
    tuv = []
    coords = fitted(name)
    for l in obj(name):
        if l.startswith("vt "):
            uv.append(tuple(map(float, l.split()[1:3])))
        if not l.startswith("f "):
            continue
        face = [tuple(int(q) - 1 for q in p.split("/")[:2]) for p in l.split()[1:]]
        vi = [v for v, t in face]
        if name == "base":
            if max(vi) >= 13380:
                continue
            x, y, d = coords[vi].mean(0)
            if not (
                y > 5.12
                and abs(x) < 0.99
                or abs(x) > 3.93
                and y < 3.1
            ):
                continue
        tri.append(vi)
        tuv.extend([uv[t] for v, t in face])
    # Apply the profile to all face, hair and eye parts in the same space.
    if name in ("base", "low-poly", hair, brow):
        head=np.clip((coords[:,1]-5.5)/.85,0.,1.)
        coords=coords.copy()
        coords[:,0]*=1+(head_width-1)*head
        coords[:,2]*=1+(head_depth-1)*head
    mesh = bpy.data.meshes.new(name)
    # X east, Y up and +Z facing after glTF export.
    mesh.from_pydata([(x, -d, y + 8.32) for x, y, d in coords], [], tri)
    layer = mesh.uv_layers.new(name="UVMap")
    for i, t in enumerate(tuv):
        layer.data[i].uv = t
    for p in mesh.polygons:
        p.use_smooth = True
    ob = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(ob)
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    node = mat.node_tree.nodes.new("ShaderNodeTexImage")
    pic = cache / (name + gender + ".png")
    pic.write_bytes(z.read(next(e for e in files if tex in e)))
    node.image = bpy.data.images.load(str(pic.absolute()))
    shader = mat.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = 0.76
    mat.node_tree.links.new(node.outputs["Color"], shader.inputs["Base Color"])
    ob.data.materials.append(mat)
    if name == "base" or name.startswith("shoes"):
        bpy.context.view_layer.objects.active = ob
        m = ob.modifiers.new("simplify", "DECIMATE")
        m.ratio = 0.62 if name == "base" else 0.42
        bpy.ops.object.modifier_apply(modifier=m.name)


# The universal hm08 fit lets us share the full-length warm outer layers.
for slot, gender, suit, hair, brow, age, head_width, head_depth in [
    ("traveller","male","male_casualsuit05","short04","eyebrow001","young",1.,1.),
    ("office","male","male_elegantsuit01","short02","eyebrow003","middleage",1.045,.985),
    ("pedestrian","female","male_casualsuit05","bob02","eyebrow005","young",.946,.98),
    ("commuter","male","male_casualsuit01","short03","eyebrow002","young",.982,1.06),
    ("tailored","female","male_elegantsuit01","ponytail01","eyebrow007","middleage",1.027,.972),
    ("visitor","female","male_casualsuit01","long01","eyebrow004","young",.966,1.013),
]:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for name, tex in [
        ("base", next(e for e in files if e.startswith(f"skins/{age}_asian_{gender}/") and e.endswith(".png") and "diffuse" in e)),
        (suit, "/" + suit + "_diffuse.png"),
        (hair, "/" + hair + "_diffuse.png"),
        ("low-poly", "/brown_eye.png"),
        (brow, "/"+brow+".png"),
        ("shoes03", "/shoes03_diffuse.png"),
    ]:
        part(name,tex,gender)
    bpy.ops.export_scene.gltf(
        filepath=str((cache / (slot + ".glb")).absolute()),
        export_format="GLB",
        export_image_format="AUTO",
        export_yup=True,
    )
