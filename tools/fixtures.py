"""Offline, original Blender street kit. Values in metres in the game frame."""

import bpy
import bmesh
from mathutils import Matrix
from math import pi
from pathlib import Path

bpy.ops.wm.read_factory_settings(use_empty=True)
white, black, silver = 0xEDECE8, 0x191E28, 0x98A3A9
navy, blue, red, glass = 0x153863, 0x248FCF, 0xE43924, 0x253948
bm = bmesh.new()
layer = bm.verts.layers.float_color.new("Color")


def paint(verts, color):
    rgba = tuple(((color >> shift & 255) / 255) ** 2.2 for shift in (16, 8, 0)) + (1,)
    for v in verts:
        v[layer] = rgba


def box(x, y, z, w, h, d, c, r=0):
    verts = bmesh.ops.create_cube(bm, size=1)["verts"]
    for v in verts:
        a, b, k = v.co
        v.co = (a * w + x, b * d - z, k * h + y)
    paint(verts, c)
    if r:
        edges = set(e for v in verts for e in v.link_edges)
        bmesh.ops.bevel(bm, geom=[*edges, *verts], offset=r, segments=3, affect="EDGES")


def cylinder(x, y, z, r, length, c, wheel=False):
    m = Matrix.Translation((x, -z, y))
    if wheel:
        m = m @ Matrix.Rotation(pi / 2, 4, "Y")
    verts = bmesh.ops.create_cone(
        bm,
        cap_ends=True,
        cap_tris=False,
        segments=16,
        radius1=r,
        radius2=r,
        depth=length,
        matrix=m,
    )["verts"]
    paint(verts, c)


def finish(name):
    global layer
    bm.normal_update()
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    mesh.color_attributes.active_color = mesh.color_attributes["Color"]
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    bm.clear()
    layer = bm.verts.layers.float_color.new("Color")


box(0, 0.956, 0, 1.09, 1.8, 0.74, white, 0.05)
box(0, 0.072, 0, 0.97, 0.14, 0.6, black, 0.015)
box(0, 1.31, 0.36, 1.047, 0.941, 0.08, blue, 0.025)
box(0, 1.328, 0.409, 0.992, 0.844, 0.052, 0xCEE1EA, 0.019)
palette = [0xA96432, 0x2D57A9, 0xE14F31, 0x75AB47, 0x204843, 0xFCAC20, 0xEBECED]
for i in range(3):
    y = 1.083 + i * 0.27
    box(0, y - 0.118, 0.441, 0.975, 0.065, 0.034, navy)
    for k in range(12):
        x = k * 0.08 - 0.44
        c = palette[(i * 4 + k // 2) % len(palette)]
        cylinder(x, y, 0.447, 0.032, 0.14, c)
        cylinder(x, y - 0.02, 0.447, 0.0325, 0.025, white)
        cylinder(x, y + 0.072, 0.447, 0.022, 0.016, silver)
        cylinder(x, y + 0.092, 0.447, 0.016, 0.025, blue if k % 2 else red)
        box(x, y - 0.118, 0.462, 0.053, 0.023, 0.018, 0xBFE7FF, 0.006)
box(0, 0.77, 0.38, 1.049, 0.097, 0.04, blue)
box(-0.09, 0.29, 0.39, 0.71, 0.205, 0.053, black, 0.018)
box(-0.09, 0.297, 0.42, 0.642, 0.135, 0.032, 0x394A5C, 0.01)
box(0.318, 0.605, 0.404, 0.32, 0.335, 0.054, silver, 0.01)
box(0.34, 0.638, 0.44, 0.207, 0.16, 0.044, navy)
box(0.34, 0.645, 0.469, 0.175, 0.117, 0.022, 0x8EDDFF)
box(0.318, 0.486, 0.45, 0.189, 0.029, 0.044, black)
box(-0.195, 0.571, 0.385, 0.5, 0.16, 0.061, 0xD52216, 0.018)
finish("Vending")

box(0, 1.035, 0, 2.54, 2.07, 0.75, 0x434F51, 0.03)
for i in range(6):
    for j in range(4):
        x, y = -1.05 + 0.42 * i, 0.31 + j * 0.49
        box(x, y, 0.38, 0.407, 0.475, 0.045, 0xBCCBC7 if i % 2 else 0xD4DCD6, 0.012)
        box(x + 0.132, y + 0.04, 0.419, 0.092, 0.255, 0.064, 0x4E595B, 0.012)
        box(x + 0.132, y + 0.09, 0.456, 0.08, 0.044, 0.022, 0x86D27E)
        box(x + 0.132, y - 0.015, 0.458, 0.061, 0.07, 0.012, black)
        box(x - 0.13, y + 0.17, 0.412, 0.106, 0.045, 0.015, navy)
box(0, 2.155, 0, 2.54, 0.15, 0.74, navy, 0.016)
finish("Lockers")

for bus in (False, True):
    w, d = (2.42, 10.62) if bus else (1.79, 4.64)
    length = d / 2
    c = 0xE8EAE0 if bus else 0x243448
    box(0, 0.76, 0, w, 1.05 if bus else 0.84, d, c, 0.145)
    top = 2.91 if bus else 1.55
    roof = d - 0.14 if bus else d * 0.59
    middle = 1.91 if bus else 1.24
    box(0, middle, 0, w - 0.125, 1.89 if bus else 0.76, roof, glass, 0.11)
    box(0, top, 0, w - 0.08, 0.142, roof, c, 0.068)
    if bus:
        box(0, 3.088, 0, 1.8, 0.24, 4.3, white, 0.079)
        for s in [-1, 1]:
            box(s * (w / 2 - 0.041), 2.65, 0, 0.067, 0.43, roof, c)
            for j in range(9):
                box(
                    s * (w / 2 - 0.05),
                    1.96,
                    -4.82 + j * 1.22,
                    0.064,
                    1.88,
                    0.076,
                    black,
                )
            box(s * w / 2, 1, 0, 0.037, 0.25, d - 0.2, 0x379477)
            box(s * w / 2, 0.81, 0, 0.038, 0.064, d - 0.2, 0xE2A93C)
            for z in (4.31, -0.78):
                box(s * (w / 2 + 0.034), 1.4, z, 0.05, 2.12, 1.09, black)
                for u in [-0.25, 0.25]:
                    box(s * (w / 2 + 0.064), 1.58, z + u, 0.02, 1.44, 0.429, 0x4D6877)
        box(0, 2.69, length - 0.028, 2.14, 0.396, 0.127, black)
    else:
        box(0, 1.69, 0, 0.416, 0.174, 0.24, 0xFFBB51, 0.045)
        for s in [-1, 1]:
            for z in [-1.26, 0, 1.26]:
                box(s * 0.83, 1.25, z, 0.067, 0.58, 0.087, c)
            box(s * 0.905, 0.93, 0, 0.015, 0.07, d - 0.24, 0xF5BF49)
            for z in [-0.94, 0.27]:
                box(s * 0.91, 1.06, z, 0.038, 0.04, 0.165, silver)
    for s in [-1, 1]:
        box(
            s * (w / 2 + 0.047),
            middle,
            length - 0.27 if bus else 1.18,
            0.24,
            0.21,
            0.15,
            c,
            0.044,
        )
        for front in [-1, 1]:
            box(
                s * w * 0.349,
                0.75,
                front * length,
                0.289,
                0.174,
                0.067,
                white if front > 0 else red,
                0.029,
            )
            z = front * d * 0.31
            r = 0.48 if bus else 0.316
            cylinder(s * w * 0.475, r, z, r, 0.188, black, True)
            cylinder(s * (w * 0.475 + 0.1), r, z, r * 0.59, 0.03, silver, True)
            cylinder(s * (w * 0.475 + 0.125), r, z, r * 0.31, 0.033, 0x4F555B, True)
        box(0, 0.55, s * length, 0.36, 0.173, 0.04, 0x194633)
    finish("Bus" if bus else "Taxi")
bm.free()
bpy.ops.export_scene.gltf(
    filepath=str(Path("public/fixtures.glb").absolute()),
    export_format="GLB",
    export_vertex_color="ACTIVE",
    export_materials="NONE",
    export_yup=True,
)
