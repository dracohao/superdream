"""Blender model for the flowering trees on the village boundary."""

import bpy, os, random
from mathutils import Vector as V
from math import sin, cos, pi

bpy.ops.wm.read_factory_settings(use_empty=True)
root = os.path.dirname(os.path.abspath(__file__))
rng = random.Random(818)
rand = rng.uniform


def vec(x, y, z):
    return V((x, -z, y))


def tint(hexcode):
    return tuple((int(hexcode[i : i + 2], 16) / 255) ** 2.2 for i in (0, 2, 4))


bark = [tint(c) for c in ["472338", "693347", "905050", "ad6960"]]
petals = [tint(c) for c in ["833358", "bc456c", "e56083", "ff91a4", "ffbda9", "ffdeb9"]]
meshdata = []


def create(name, vertices, faces, colors, uv, soft=True):
    m = bpy.data.meshes.new(name)
    m.from_pydata(vertices, [], faces)
    m.update()
    assert not m.validate()
    paint = m.color_attributes.new(name="Pigment", type="FLOAT_COLOR", domain="POINT")
    for d, c in zip(paint.data, colors):
        d.color = (*c, 1)
    layer = m.uv_layers.new(name="Grain")
    for i, l in enumerate(m.loops):
        layer.data[i].uv = uv[l.vertex_index]
    for p in m.polygons:
        p.use_smooth = soft
    o = bpy.data.objects.new(name, m)
    bpy.context.scene.collection.objects.link(o)
    meshdata.append(o)


def wood(path):
    points = [vec(*p[:3]) for p in path]
    # Interpolate the radius along each sweeping branch.
    verts = []
    faces = []
    colors = []
    uv = []
    section = 18
    axis = vec(0, 0, 1)
    for i, (p, ctrl) in enumerate(zip(points, path)):
        t = (points[min(len(path) - 1, i + 1)] - points[max(i - 1, 0)]).normalized()
        if abs(axis.dot(t)) > 0.97:
            axis = vec(1, 0, 0)
        x = t.cross(axis).normalized()
        axis = x.cross(t)
        for j in range(section):
            a = 2 * pi * j / section + 0.14 * i
            radial = axis * cos(a) + x * sin(a)
            r = ctrl[3] * (1 + 0.124 * sin(5 * a + i * 0.28) + 0.06 * sin(8 * a))
            v = p + radial * r
            verts.append(v)
            lum = 0.41 - 0.38 * radial.x + 0.14 * radial.z + 0.16 * cos(5 * a)
            colors.append(bark[min(3, max(0, int(3.9 * lum)))])
            uv.append((j / section, i / (len(path) - 1)))
            if i:
                k = i * section + j
                n = i * section + (j + 1) % section
                faces.append((k - section, n - section, n, k))
    create("Bough", verts, faces, colors, uv)
    sub = meshdata[-1].modifiers.new("Flow", "SUBSURF")
    sub.levels = sub.render_levels = 1


wood(
    [
        (0, -0.23, 0, 0.56),
        (0, 0.13, 0, 0.396),
        (-0.14, 0.71, 0.08, 0.311),
        (-0.38, 1.32, 0.13, 0.279),
        (-0.33, 1.82, 0.14, 0.329),
        (-0.15, 2.12, 0.06, 0.271),
        (0.23, 2.54, -0.16, 0.226),
        (0.38, 2.98, -0.22, 0.18),
        (0.11, 3.84, -0.25, 0.131),
        (-0.29, 4.21, -0.22, 0.082),
        (-0.1, 5.28, 0.22, 0.021),
    ]
)
for i in range(7):
    a = i * 0.898
    wood(
        [
            (-0.13, 0.84, 0.09, 0.114),
            (cos(a) * 0.32, 0.23, sin(a) * 0.32, 0.191),
            (cos(a) * 0.6, 0.055, sin(a) * 0.54, 0.117),
            (cos(a + 0.13) * 1.12, -0.12, sin(a + 0.13) * 1.12, 0.019),
        ]
    )
sprays = []


def clump(x, y, z, w, h, d, top):
    v = []
    f = []
    c = []
    uv = []
    phase = rand(0, 6)

    def at(a, t):
        ripple = (
            0.12 * sin(5 * a + phase)
            + 0.13 * cos(3 * a - t)
            + 0.063 * cos(a * 9 + phase)
            + 0.066 * sin(14 * a - 4 * t)
        )
        r = (1 - t * t) ** 0.56 * (1 + ripple)
        p = vec(
            x + w * r * cos(a),
            y + h * (t + r * (ripple * 0.72 + 0.16 * cos(a + phase))),
            z + d * r * sin(a),
        )
        s = int(1.66 + t * 1.82 - 0.67 * cos(a) + 0.49 * sin(a) + top * 0.94 + 0.32 * sin(6 * a + phase))
        return p, min(4, max(0, s))

    for i in range(10):
        for j in range(26):
            a = 2 * pi * j / 26
            t = i / 4.5 - 1
            p, s = at(a, t)
            v.append(p)
            c.append(petals[s])
            uv.append((p.x + 0.31 * p.y, p.z - 0.57 * p.y))
            if i:
                k = i * 26 + j
                n = i * 26 + (j + 1) % 26
                f.append((k - 26, k, n, n - 26))
    create("Crown", v, f, c, uv)
    for j in range(25):
        a = rand(0, 6.28)
        t = rand(-0.86, 0.92)
        p, s = at(a, t)
        sprays.append((p, a, s, rand(0.069, 0.175)))
        if t < -0.27 and j % 5 == 0:
            for k in range(1, rng.randint(2, 6)):
                sprays.append((p + vec(0.062 * sin(k), -0.103 * k, 0.027 * k), a, s, 0.131 - 0.013 * k))


for j, (x, y, z, w) in enumerate(
    [
        (2.06, 3.16, 0.87, 1.12),
        (-1.91, 2.91, 0.97, 1.38),
        (-0.44, 3.54, 2.23, 1.15),
        (0.51, 3.78, -2.26, 1.24),
        (-1.94, 3.96, -1.47, 1.35),
        (2.27, 4.31, -0.57, 1.06),
        (0.89, 4.71, 0.97, 1.28),
        (-1.04, 4.53, 1.21, 1.33),
        (-0.37, 5.61, -0.13, 1.49),
    ]
):
    base = (-0.32, 1.68, 0.117) if j < 3 else (0.29, 2.69, -0.16) if j < 6 else (0.09, 3.69, -0.23)
    mid = (x * 0.65, y - 0.83, z * 0.59)
    wood(
        [
            (*base, 0.218),
            (base[0] + 0.29 * x, base[1] + 0.48, base[2] + 0.21 * z, 0.146),
            (*mid, 0.117),
            (0.92 * x, y - 0.59, 0.91 * z, 0.078),
            (x, y, z, 0.02),
        ]
    )
    clump(x, y, z, w, 0.69 * w, w * 0.94, j / 8)
    for i in range(4):
        a = i * 1.571 + j * 0.75
        X = x + 0.76 * w * cos(a)
        Z = z + 0.76 * w * sin(a)
        Y = y + w * rand(-0.29, 0.29)
        wood(
            [(*mid, 0.072), ((mid[0] + X) * 0.5, Y - 0.49, (mid[2] + Z) * 0.5, 0.049), (X, Y, Z, 0.009)]
        )
        clump(X, Y, Z, w * 0.61, w * rand(0.256, 0.44), w * 0.58, j / 8)
v = []
f = []
c = []
uv = []
for p, a, s, w in sprays:
    n = vec(cos(a), rand(-0.4, 0.65), sin(a)).normalized()
    x = n.cross(vec(0, 1, 0)).normalized()
    y = n.cross(x)
    for j in range(5):
        t = j * 2 * pi / 5
        u = x * cos(t) + y * sin(t)
        h = x * sin(t) - y * cos(t)
        k = len(v)
        color = petals[min(5, s + (2 if j % 3 else 1))]
        for A, B, D in [
            (0, 0, 0),
            (0.62, -0.45, 0.23),
            (1, -0.27, 0.4),
            (0.91, 0, 0.35),
            (1, 0.28, 0.4),
            (0.61, 0.41, 0.21),
        ]:
            v.append(p + w * (u * A + h * B + n * D))
            c.append(color if A else petals[s])
            uv.append((A, B))
        for l in range(1, 5):
            f.append((k, k + l, k + l + 1))
create("Petals", v, f, c, uv)
exec(compile(open(root + "/glade.py").read(), "glade.py", "exec"))
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=root + "/bloom.blend")
for o in meshdata:
    bpy.context.view_layer.objects.active = o
    if o.modifiers.get("Flow"):
        bpy.ops.object.modifier_apply(modifier="Flow")
for label in ["Bough", "Crown", "Petals"]:
    bpy.ops.object.select_all(action="DESELECT")
    for o in bpy.context.scene.objects:
        if o.name.startswith(label):
            o.select_set(True)
            bpy.context.view_layer.objects.active = o
    bpy.ops.object.join()
    bpy.context.object.name = label
bpy.ops.export_scene.gltf(
    filepath=root + "/bloom.glb",
    export_format="GLB",
    export_vertex_color="ACTIVE",
    export_animations=False,
)
