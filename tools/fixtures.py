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

# +Z is the front. The left side (+X) faces the platform at the bus stop.
for kind,w,d,top,c in (
    ("Taxi",1.79,4.64,1.55,0x243448),
    ("Wagon",1.84,4.75,1.74,0xE9E9E5),
    ("Compact",1.67,3.78,1.55,0x953435),
    ("Minivan",1.86,4.89,1.87,0x384246),
    ("Bus",2.42,10.62,2.91,0xEDE5C4),
    ("LowFloor",2.42,10.62,2.91,0xF2F2EF),
    ("Coach",2.49,11.94,3.43,0xE7EDF4),
):
    bus=d>9
    coach=kind=="Coach"
    taxi=kind=="Taxi"
    length=d/2
    box(0, 0.76, 0, w, 1.05 if bus else 0.84, d, c, 0.145)
    roof=d-.14 if bus else d*(.59 if taxi else .83 if kind=="Minivan" else .74)
    middle=(top+1)/2
    shift=0 if bus or taxi else (roof-d)*.45
    box(0,middle,shift,w-.125,top-1.07,roof,glass,.11)
    box(0,top,shift,w-.08,.142,roof,c,.068)
    for s in [-1,1]:
        box(0,.32,s*(length-.041),w-.28,.116,.091,black,.03)
        box(0,.51,s*(length+.009),.43,.208,.05,silver,.015)
        box(0,.51,s*(length+.041),.397,.183,.045,0x16402C if taxi or bus else white)
        for k in [-1,1]:
            box(k*w*.438,.763,(length+.015)*s,.083,.156,.051,0xD98719)
        if not bus:
            box(0,1.197,s*.66*d/2+shift,w*.48,.04,.023,black)
            box(0,.99,s*(length-.13),.77,.042,.26,silver)
        for y in [.66,.729,.798,.867]:
            box(0,y,length+.014,w*.409,.046,.038,0x172129)
    box(0,.92,length+.028,.19,.084,.042,silver,.019)
    if bus:
        box(0,top+.178,0,1.8,.24,4.3,white,.079)
        for j in range(10):
            box(0,top+.31,j*.32-1.52,1.27,.02,.083,silver)
        for j in range(4):
            box(-.33,.98+j*.076,-length-.035,.93,.035,.021,black)
        for j in [-1,1]:
            box(j*.55,1.42,length-.022,.95,.034,.046,black)
            box(j*1.04,top-.49,length-.049,.09,.12,.094,white)
        for s in [-1, 1]:
            box(s*(w/2-.041),top-.26,0,.067,.43,roof,c)
            for j in range(9):
                box(
                    s * (w / 2 - 0.05),
                    middle,
                    (j-4)*roof*.116,
                    0.064,
                    top-1,
                    0.076,
                    black,
                )
            if coach:
                for j in range(4):
                    box(s*w/2,1.26,j*2.12-3.55,.04,.96,2.09,0x275092)
                    box(s*w/2,.69,j*2.12-3.55,.045,.13,2.09,0x4187CB)
                box(s*w/2,top-.39,0,.042,.19,roof,0x30578C)
                box(s*w/2,1.77,0,.04,.067,roof,0x52A2D6)
            elif kind=="LowFloor":
                for z,width,paint_color in [(-3.78,2.75,0x689FCA),(-1.88,1.01,0x87C7E3),(.1,2.89,0x70B14E)]:
                    box(s*w/2,.86,z,.039,.88,width,paint_color)
                box(s*w/2,2.67,-3.78,.039,.38,2.75,0x689FCA)
                box(s*w/2,2.67,.1,.039,.38,2.89,0x70B14E)
            else:
                box(s*w/2,1,0,.037,.25,d-.2,0x379477)
                box(s*w/2,.81,0,.038,.064,d-.2,0xE2A93C)
            for z in ([length-.98] if coach else [4.31,-.78]) if s>0 else []:
                box(s * (w / 2 + 0.034), 1.4, z, 0.05, 2.12, 1.09, black)
                for u in [-0.25, 0.25]:
                    box(s * (w / 2 + 0.064), 1.58, z + u, 0.02, 1.44, 0.429, 0x4D6877)
        box(0,top-.22,length-.028,2.14,.396,.127,black)
        if not coach:
            box(w/2+.04,.79,-d*.31,.05,.59,1.18,c,.045)
        box(w/2+.02,1.84,.81,.063,.4,1.53,black)
        for i in range(8):
            box(-w/2+.039,1.44,-3.97+i*1.07,.055,.49,.59,0x314354)
    else:
        if taxi:box(0,1.69,0,.416,.174,.24,0xFFBB51,.045)
        if kind in ("Minivan","Wagon"):
            for s in [-1,1]:box(s*w*.367,top+.1,shift,.062,.07,roof*.86,silver,.021)
        box(0,top-.15,shift-roof/2,1.39,.045,.071,red)
        for s in [-1,1]:box(s*w*.32,.454,length,.21,.069,.055,white)
        for s in [-1, 1]:
            for z in [-.45,-.08,.12,.44]:
                box(s*(w/2-.058),middle,shift+z*roof,.067,top-1.06,.078,c)
            if taxi:box(s*.905,.93,0,.015,.07,d-.24,0xF5BF49)
            for z in [-.39,.04]:
                box(s*(w/2+.009),1.06,z*roof+shift,.038,.04,.165,silver)
                box(s*(w/2+.005),.86,z*roof+shift-.1,.014,.53,.018,black)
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
    finish(kind)
bm.free()
bpy.ops.export_scene.gltf(
    filepath=str(Path("public/shared/models/fixtures.glb").absolute()),
    export_format="GLB",
    export_vertex_color="ACTIVE",
    export_materials="NONE",
    export_yup=True,
)
