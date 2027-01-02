"""Littleroot house. Coordinates in tile units, with the front wall at z=0.
Run with Blender in background mode. Save the editable layers before batching."""

import bpy, bmesh, os, math, random
from mathutils import Vector as V
from mathutils.bvhtree import BVHTree
from math import pi, sin, cos, sqrt
from collections import defaultdict

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
folder = os.path.dirname(os.path.abspath(__file__))
rng = random.Random(227)
choice = rng.choice
rand = rng.uniform
timber = "633733"
edge = "925039"
cedar = "ba7141"
ebony = "422739"
cream = "ffe7b7"
brick = "ab5441"
plinth = "95827a"
mortar = "6c5253"
sage = "298586"
teal = "175260"
gold = "e59a3a"
sun = "ffe99a"
glass = "47889b"
steel = "30344b"
group = "Walls"
batches = defaultdict(lambda: [[], [], [], []])


def rgb(h):
    return tuple((int(h[i : i + 2], 16) / 255) ** 2.2 for i in (0, 2, 4))


def point(p):
    return (p[0], -p[2], p[1])


def part(v, f, c, bevel=0, kind="plain"):
    a, b, tags, uv = batches[group, bevel, kind]
    off = len(a)
    a.extend(point(p) for p in v)
    b.extend(tuple(i + off for i in face) for face in f)
    tags.extend([rgb(c)] * len(v))
    uv.extend([(p[0] + 0.61 * p[2], p[1]) for p in v])


def prism(poly, z, d, c, b=0.012, kind="plain"):
    n = len(poly)
    v = [(x, y, z + side) for side in [0, -d] for x, y in poly]
    f = [tuple(range(n)), tuple(reversed(range(n, 2 * n)))]
    for i in range(n):
        j = (i + 1) % n
        f.append((i, i + n, j + n, j))
    part(v, f, c, b, kind)


def box(x, y, z, w, h, d, c, b=0.012, kind="plain"):
    prism(
        [(x - w / 2, y - h / 2), (x + w / 2, y - h / 2), (x + w / 2, y + h / 2), (x - w / 2, y + h / 2)],
        z + d / 2,
        d,
        c,
        b,
        kind,
    )


def beam(a, b, w, h, c, bev=0.012):
    u, v = V(a), V(b)
    t = (v - u).normalized()
    side = t.cross(V((0, 0, 1) if abs(t.z) < 0.92 else (1, 0, 0))).normalized()
    normal = side.cross(t)
    vs = [
        p + w * s * side / 2 + h * k * normal / 2
        for p in (u, v)
        for s, k in [(-1, -1), (1, -1), (1, 1), (-1, 1)]
    ]
    part(
        vs,
        [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)],
        c,
        bev,
        "wood",
    )


def pipe(path, r, c, n=9, kind="plain"):
    vs = []
    faces = []
    axis = V((0, 0, 1))
    for i, p in enumerate(path):
        t = (V(path[min(i + 1, len(path) - 1)]) - V(path[max(0, i - 1)])).normalized()
        if abs(axis.dot(t)) > 0.98:
            axis = V((1, 0, 0))
        x = t.cross(axis).normalized()
        axis = x.cross(t).normalized()
        radius = r[i] if isinstance(r, list) else r
        for j in range(n):
            a = j * 2 * pi / n
            vs.append(V(p) + radius * (x * sin(a) + axis * cos(a)))
            k = i * n + j
            l = i * n + (j + 1) % n
            if i:
                faces.append((k - n, l - n, l, k))
    faces.extend([tuple(range(n)), tuple(range(len(vs) - n, len(vs)))])
    part(vs, faces, c, 0, kind)


def lathe(x, z, ys, c, n=14, kind="plain"):
    pipe([(x, y, z) for y, r in ys], [r for y, r in ys], c, n, kind)


def arc(x, y, r, z, a=0, b=pi, n=24):
    return [
        (x + r * cos(a + (b - a) * j / n), y + r * sin(a + (b - a) * j / n), z) for j in range(n + 1)
    ]


def arch(x, y, r, base, z, c, d):
    prism([(x - r, base), (x + r, base)] + [(u, v) for u, v, _ in arc(x, y, r, z)], z, d, c)


def band(x, y, r, w, z, c, d, a=0, b=pi, n=24):
    prism(
        [(u, v) for u, v, _ in arc(x, y, r, z, a, b, n) + arc(x, y, r - w, z, b, a, n)], z, d, c, 0.006
    )


# Splayed plaster walls, timber frame and stepped stone water table.
box(0, 1.49, -1.76, 4.69, 2.19, 3.52, cream, 0.035, "lime")
box(0, 0.249, -1.76, 4.76, 0.544, 3.59, mortar)
stone = ["aa8e7e", "b9937f", "d8b391", "c59f82", "c4a58c"]
for j in range(3):
    widths = [
        [0.72, 0.54, 0.77, 0.52, 0.7, 0.81, 0.74],
        [0.39, 0.68, 0.53, 0.91, 0.71, 0.56, 0.64, 0.38],
        [0.84, 0.53, 0.59, 0.82, 0.66, 0.77, 0.59],
    ][j]
    p = -2.4
    for w in widths:
        box(p + w / 2, 0.082 + j * 0.176, 0.01, w - 0.012, 0.175, 0.16, choice(stone), 0.027, "lime")
        p += w
for s in [-1, 1]:
    for j in range(3):
        for i in range(6):
            box(
                s * 2.35,
                0.082 + j * 0.176,
                -0.265 - 0.594 * i,
                0.136,
                0.176,
                0.585,
                choice(stone),
                0.024,
                "lime",
            )
    for z in [-3.52, -1.79, 0]:
        beam((2.32 * s, 0.36, z), (2.32 * s, 2.55, z), 0.165, 0.179, timber)
        box(2.32 * s, 0.455, z, 0.236, 0.272, 0.257, edge)
    for y in [0.55, 2.32, 2.52]:
        beam((2.34 * s, y, 0.08), (2.34 * s, y, -3.61), 0.127, 0.135, edge if y == 0.55 else timber)
    for z in [0, -3.52]:
        beam((2.32 * s, 1.94, z), (1.83 * s, 2.42, z), 0.115, 0.144, edge)
    for z in [-0.76, -2.68]:
        x = s * 2.36
        box(x, 1.451, z, 0.072, 1.23, 0.956, teal)
        for j in [-1, 1]:
            box(x + s * 0.044, 1.45, z + j * 0.199, 0.058, 1.03, 0.364, glass)
            box(x + s * 0.085, 1.45, z + j * 0.457, 0.113, 1.3, 0.095, timber)
            box(x + s * 0.09, 1.45 + j * 0.61, z, 0.139, 0.097, 1.077, edge)
        for y in [1.375, 1.776]:
            box(x + s * 0.102, y, z, 0.045, 0.046, 0.806, cream, 0.006)
        box(x + s * 0.12, 0.81, z, 0.29, 0.098, 1.185, cedar)
for y, h in [(0.57, 0.114), (2.38, 0.174), (2.571, 0.148)]:
    for z in [0.036, -3.553]:
        beam((-2.48, y, z), (2.48, y, z), h, 0.146, timber)
# Main roof. The slope flattens towards a kicked eave. Overlapping clay
# shingles terminate in a slightly irregular rounded nose.
group = "Kiln fired tiles"


def roof(x, z, length, half, base, rise, cross=False):
    def pos(u, t, y, side):
        h = base + rise * max(0, 1 - t) ** 1.215 + 0.109 * (2 * u / length) ** 6 * t * t
        return (x + side * half * t, h + y, z + u) if cross else (x + u, h + y, z + side * half * t)

    for side in [-1, 1]:
        # Planked soffit.
        for j in range(12):
            a = j / 12
            b = (j + 1) / 12
            for span in range(12):
                v = [
                    pos(length * (u / 12 - 0.5), t, y, side)
                    for y in [-0.117, -0.012]
                    for t in [a, b]
                    for u in [span, span + 1]
                ]
                part(
                    v,
                    [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (1, 5, 7, 3), (0, 2, 6, 4)],
                    timber,
                )
            for end in [-1, 1]:
                u = end * length / 2
                beam(pos(u, a, -0.009, side), pos(u, b, -0.009, side), 0.159, 0.165, edge, 0.016)
                beam(pos(u, a, 0.063, side), pos(u, b, 0.063, side), 0.07, 0.181, cedar, 0.009)
                if not cross:
                    # Infill at the side gable.
                    v = [
                        pos(U, t, h, side)
                        for U in [end * 2.294, end * 2.341]
                        for t in [a, b]
                        for h in [0, base - pos(U, t, 0, side)[1] - 0.06]
                    ]
                    part(
                        v,
                        [
                            (0, 1, 3, 2),
                            (4, 6, 7, 5),
                            (0, 4, 5, 1),
                            (2, 3, 7, 6),
                            (1, 5, 7, 3),
                            (0, 2, 6, 4),
                        ],
                        cream,
                    )
        rows = 6 if cross else 9
        cols = round(length / 0.336)
        for row in range(rows):
            for i in range(cols + row % 2):
                l = max(0, i - 0.5 * (row % 2))
                r = min(cols, i + 1 - 0.5 * (row % 2))
                u = (l + r) * length / (2 * cols) - length / 2
                if not cross and side == 1 and row > 3 and abs(u + 0.97) < 0.79:
                    continue
                w = (r - l) * length / cols * 0.504
                clay = choice(["bd4831", "d65535", "e0653a", "c74a33", "d95538", "e77846"])
                vs = []
                fs = []
                lip = rand(-0.004, 0.004)
                for j, (v, h) in enumerate(
                    [(-0.055, 0.006), (0.46, 0.021), (0.98, 0.048), (1.038, 0.039), (1.026, -0.007)]
                ):
                    for k in range(7):
                        a = (k - 3) / 3
                        t = (row + v + (0.085 * (1 - a * a) + lip) * (j >= 2)) / rows
                        vs.append(pos(u + a * w, t, h + 0.016 * (1 - a * a) + lip, side))
                        q = j * 7 + k
                        if j and k:
                            fs.append((q - 8, q - 7, q, q - 1))
                for k in [0, 6]:
                    fs.append(tuple(k + 7 * j for j in range(5)))
                fs.append(tuple([28 + k for k in range(7)] + list(reversed(range(7)))))
                part(vs, fs, clay, 0, "clay")
        for j in range(12):
            beam(
                pos(length * (j / 12 - 0.5), 1, -0.082, side),
                pos(length * ((j + 1) / 12 - 0.5), 1, -0.082, side),
                0.141,
                0.176,
                timber,
            )
    n = round(length / 0.404)
    for i in range(n):
        a = length * (i / n - 0.5)
        b = a + length / n
        pipe(
            [pos(u, 0, 0.054, 1) for u in [a - 0.033, a, b - 0.027, b]],
            [0.134, 0.141, 0.122, 0.117],
            "ad432d",
            14,
            "clay",
        )


roof(0, -1.76, 5.43, 2.192, 2.456, 1.885)
group = "Cross gable"
X = -0.983
box(X, 1.732, -0.39, 2.18, 2.52, 1.16, cream, 0.033, "lime")
prism(
    [
        (X - 1.11, 2.922),
        (X + 1.11, 2.922),
        (X + 0.865, 3.325),
        (X + 0.412, 3.945),
        (X, 4.435),
        (X - 0.412, 3.945),
        (X - 0.865, 3.325),
    ],
    0.19,
    1.61,
    cream,
    0.024,
    "lime",
)
roof(X, -0.501, 2.09, 1.389, 3.075, 1.518, True)
for s in [-1, 1]:
    u = X + s * 1.018
    beam((u, 0.426, 0.225), (u, 3.122, 0.225), 0.145, 0.166, timber)
    beam((u, 2.36, 0.236), (u - s * 0.47, 2.816, 0.236), 0.098, 0.143, edge)
    beam((u, 2.94, 0.226), (X, 4.422, 0.226), 0.116, 0.13, timber)
    for j in range(3):
        box(u, 0.302 + j * 1.206, 0.25, 0.212, 0.218, 0.191, edge)
for y in [0.568, 2.748]:
    box(X, y, 0.24, 2.32, 0.157, 0.213, timber, 0.018, "wood")
    box(X, y + 0.089, 0.265, 2.345, 0.034, 0.214, cedar, 0.006)
# Round, recessed quatrefoil window in the upper loft.
for r, z, c in [
    (0.498, 0.273, timber),
    (0.439, 0.292, cedar),
    (0.397, 0.307, teal),
    (0.35, 0.324, glass),
]:
    pipe([(X, 3.418, z - 0.08), (X, 3.418, z)], r, c, 48)
for i in range(4):
    a = i * pi * 0.5
    band(
        X + 0.142 * cos(a), 3.418 + 0.142 * sin(a), 0.147, 0.028, 0.353, cream, 0.043, 0, 2 * pi - 0.001
    )
pipe([(X, 3.418, 0.32), (X, 3.418, 0.365)], 0.061, gold)
group = "Bay window"
# The angled cheeks bring the sill out over the planter.
for a, b in [
    ((X - 0.872, 0.277), (X - 0.542, 0.581)),
    ((X - 0.542, 0.581), (X + 0.542, 0.581)),
    ((X + 0.542, 0.581), (X + 0.872, 0.277)),
]:

    def pt(t, y, d=0):
        return (a[0] + t * (b[0] - a[0]), y, a[1] + t * (b[1] - a[1]) + d)

    panes = 3 if a[1] == b[1] else 1
    for j in range(panes):
        for bottom, top, c in [(1.02, 1.51, "568c93"), (1.51, 2.017, "376380"), (2.017, 2.37, "254461")]:
            l = j / panes
            r = (j + 1) / panes
            vs = [pt(l, bottom), pt(r, bottom), pt(r, top), pt(l, top)]
            part(vs, [(0, 1, 2, 3)], c, 0, "glass")
            if bottom == 2.017:
                for t in [0, 0.5]:
                    beam(
                        pt(l + (r - l) * t, bottom + 0.02, 0.03),
                        pt(l + (r - l) * (t + 0.5), top - 0.02, 0.03),
                        0.018,
                        0.022,
                        cream,
                        0.003,
                    )
                    beam(
                        pt(l + (r - l) * t, top - 0.02, 0.03),
                        pt(l + (r - l) * (t + 0.5), bottom + 0.02, 0.03),
                        0.018,
                        0.022,
                        cream,
                        0.003,
                    )
    for y in [1.51, 2.017]:
        beam(pt(0, y, 0.035), pt(1, y, 0.035), 0.042, 0.052, cream, 0.006)
    for j in range(panes + 1):
        beam(pt(j / panes, 0.982, 0.032), pt(j / panes, 2.382, 0.032), 0.064, 0.069, cream, 0.009)
    for y, w, c in [
        (0.964, 0.155, edge),
        (2.388, 0.122, timber),
        (2.451, 0.059, cedar),
        (2.515, 0.088, teal),
    ]:
        beam(pt(-0.066, y), pt(1.066, y), w, 0.17, c)
for s in [-1, 1]:
    u = X + s * 0.873
    box(u, 1.69, 0.408, 0.184, 1.452, 0.09, teal)
    for j in range(11):
        beam(
            (u - 0.107, 1.078 + j * 0.118, 0.488),
            (u + 0.107, 1.078 + j * 0.118, 0.488),
            0.082,
            0.065,
            sage,
        )
    beam((u, 0.574, 0.391), (u, 0.965, 0.76), 0.096, 0.094, edge)
# Rolled seam along the little hipped copper bay roof.
for i in range(8):
    a = i / 8
    b = (i + 1) / 8
    vs = [
        (X + u * w, y, z)
        for y, z, w in [(2.512, 0.698, 0.798), (2.561, 0.57, 0.829), (2.68, 0.287, 1.0)]
        for u in (2 * a - 1, 2 * b - 1)
    ]
    part(vs, [(0, 1, 3, 2), (2, 3, 5, 4)], "337071")
    pipe([vs[0], vs[2], vs[4]], 0.014, teal)
box(X, 0.865, 0.631, 1.913, 0.26, 0.421, teal, 0.036)
box(X, 0.961, 0.638, 1.99, 0.083, 0.457, sage)
box(X, 0.767, 0.638, 1.945, 0.06, 0.45, edge)
for x in [-0.774, -0.225, 0.225, 0.774]:
    box(X + x, 0.873, 0.857, 0.034, 0.269, 0.024, gold, 0.004)
group = "Arched entry"
D = 1
arch(D, 1.563, 0.799, 0.097, 0.088, ebony, 0.106)
for j in range(9):
    x = (j - 4) * 0.135
    h = 1.54 + sqrt(0.607**2 - x * x)
    box(
        D + x,
        (0.145 + h) / 2,
        0.119,
        0.133,
        h - 0.145,
        0.074,
        choice(["176661", "216d69", "237772"]),
        0.008,
        "wood",
    )
for s in [-1, 1]:
    for x, w, c in [(0.735, 0.168, timber), (0.621, 0.073, cedar)]:
        box(D + s * x, 0.851, 0.148, w, 1.475, 0.213, c, 0.014, "wood")
    box(D + s * 0.734, 0.284, 0.171, 0.252, 0.368, 0.311, "b49070", 0.024)
    box(D + s * 0.733, 1.554, 0.157, 0.235, 0.096, 0.262, cedar)
for r, w, z, c in [
    (0.831, 0.176, 0.237, timber),
    (0.732, 0.069, 0.269, edge),
    (0.651, 0.057, 0.212, cedar),
]:
    band(D, 1.553, r, w, z, c, 0.181)
for j in range(11):
    a = pi * j / 11 + 0.008
    band(
        D,
        1.553,
        0.854,
        0.097,
        0.268,
        choice(["c58254", "b56844", "d48d57"]),
        0.098,
        a,
        a + pi / 11 - 0.016,
        4,
    )
prism([(0.874, 2.392), (1.126, 2.392), (1.077, 2.244), (0.923, 2.244)], 0.301, 0.13, cream)
arch(D, 1.553, 0.526, 1.516, 0.181, teal, 0.044)
arch(D, 1.553, 0.469, 1.545, 0.187, "ffcb64", 0.046)
for i in range(1, 6):
    a = i * pi / 6
    beam(
        (D, 1.553, 0.211), (D + 0.481 * cos(a), 1.553 + 0.481 * sin(a), 0.211), 0.035, 0.041, edge, 0.005
    )
band(D, 1.553, 0.181, 0.034, 0.219, gold, 0.034)
for y in [0.235, 1.51]:
    box(D, y, 0.186, 1.15, 0.101, 0.061, sage)
for s in [-1, 1]:
    x = D + s * 0.263
    for y in [0.372, 1.346]:
        box(x, y, 0.187, 0.421, 0.038, 0.042, "408b77", 0.006)
    for u in [-0.199, 0.199]:
        box(x + u, 0.86, 0.187, 0.036, 0.982, 0.042, "408b77", 0.006)
for y in [0.479, 1.238]:
    prism(
        [(0.438, y - 0.053), (0.727, y - 0.034), (0.826, y), (0.727, y + 0.034), (0.438, y + 0.053)],
        0.229,
        0.029,
        steel,
    )
    for x in [0.496, 0.719]:
        pipe([(x, y, 0.226), (x, y, 0.245)], 0.016, gold)
pipe([(1.442, 0.91, 0.19), (1.442, 0.91, 0.239)], 0.074, steel, 16)
pipe([(1.445, 0.91, 0.226), (1.445, 0.91, 0.301), (1.445, 0.91, 0.322)], [0.036, 0.061, 0.046], gold, 16)
for y, z, w, d in [(0.032, 0.603, 1.94, 0.593), (0.104, 0.317, 1.638, 0.494)]:
    box(1, y, z, w, 0.106, d, "ccaa85", 0.027, "lime")
    box(1, y + 0.021, z + d / 2, w - 0.053, 0.044, 0.052, "f4cf9f")
# Hanging copper lantern, swept mounting bracket and turned cap.
group = "Bronze lantern"
L = 0.055
box(L, 1.981, 0.269, 0.142, 0.44, 0.126, timber)
pipe(
    [
        (L, y, z)
        for y, z in [
            (1.959, 0.266),
            (2.131, 0.366),
            (2.216, 0.531),
            (2.187, 0.714),
            (2.105, 0.749),
            (2.068, 0.671),
        ]
    ],
    0.023,
    steel,
)
pipe([(L, 2.127, 0.679), (L, 1.929, 0.679)], 0.017, steel)
lathe(L, 0.679, [(1.446, 0.105), (1.846, 0.14)], sun, 8, "light")
lathe(L, 0.679, [(1.837, 0.192), (1.874, 0.193), (1.95, 0.066), (2, 0.031)], steel, 8)
lathe(L, 0.679, [(1.371, 0.023), (1.432, 0.125), (1.461, 0.135)], steel, 8)
for j in range(8):
    a = j * pi / 4
    pipe(
        [
            (L + 0.105 * cos(a), 1.445, 0.679 + 0.105 * sin(a)),
            (L + 0.145 * cos(a), 1.851, 0.679 + 0.145 * sin(a)),
        ],
        0.013,
        edge,
        6,
    )
# Carved lintel supports follow the sweep of the projecting dormer.
for s in [-1, 1]:
    for j in range(3):
        u = X + s * (0.604 + 0.191 * j)
        box(u, 2.654, 0.362, 0.078, 0.182, 0.226, cedar)
    beam((X + s * 0.93, 2.093, 0.247), (X + s * 0.93, 2.65, 0.459), 0.099, 0.096, edge)
# Cast iron curl and copper vent on top of each masonry flue.
group = "Chimney"
box(1.471, 4.066, -1.889, 0.619, 1.542, 0.672, mortar)
for j in range(7):
    y = 3.748 + j * 0.168
    for s in [-1, 1]:
        box(1.471 + s * 0.159, y, -1.549, 0.308, 0.162, 0.138, choice(stone), 0.014)
        box(1.471 + s * 0.309, y, -1.93, 0.118, 0.162, 0.589, choice(stone), 0.014)
for y, w, c in [(4.771, 0.748, brick), (4.87, 0.858, edge)]:
    box(1.471, y, -1.889, w, 0.101, w, c, 0.02)
for x, h in [(1.327, 5.238), (1.62, 5.126)]:
    lathe(x, -1.889, [(4.903, 0.124), (h - 0.078, 0.099), (h - 0.072, 0.131), (h, 0.131)], "a34b34")
    lathe(x, -1.889, [(h, 0.098), (h + 0.003, 0.098)], ebony)
    for s in [-1, 1]:
        pipe([(x + s * 0.076, h, -1.889), (x + s * 0.076, h + 0.089, -1.889)], 0.012, steel)
    lathe(x, -1.889, [(h + 0.076, 0.143), (h + 0.091, 0.139), (h + 0.141, 0.018)], teal)

# A shallow stone border and irregular flags keep the doorway legible in shadow.
group = "Garden"


def flag(x, z, w, d, y, c):
    pts = [
        (-0.41, -0.39),
        (-0.19, -0.51),
        (0.32, -0.456),
        (0.48, -0.242),
        (0.486, 0.189),
        (0.26, 0.462),
        (-0.164, 0.503),
        (-0.464, 0.307),
    ]
    vs = [(x + w * u, h, z + d * v) for h in [-0.026, y] for u, v in pts]
    part(
        vs,
        [tuple(range(8)), tuple(range(8, 16))]
        + [(j, (j + 1) % 8, (j + 1) % 8 + 8, j + 8) for j in range(8)],
        c,
        0.012,
        "lime",
    )


for x, z, w, d in [
    (0.644, 1.084, 0.844, 0.386),
    (1.433, 1.118, 0.701, 0.393),
    (0.964, 1.45, 0.894, 0.342),
    (1.611, 1.469, 0.333, 0.316),
    (0.568, 1.791, 0.498, 0.314),
    (1.16, 1.824, 0.609, 0.308),
    (1.727, 1.937, 0.357, 0.244),
    (1.321, 2.176, 0.538, 0.217),
]:
    flag(x, z, w, d, rand(0.019, 0.039), choice(["dbb789", "e4c097", "edcea3", "ceb087"]))
for j in range(9):
    flag(
        -2.25 + 0.31 * j, 0.923 + 0.077 * cos(j * 0.834), 0.313, 0.246, rand(0.148, 0.21), choice(stone)
    )


def leaf(p, tip, w, c, fold=0.035):
    a = V(p)
    b = V(tip)
    mid = (a + b) * 0.5
    axis = (b - a).cross(V((0, 0.81, 0.59))).normalized() * w
    vs = [a, mid - axis, mid + V((0, fold, 0.03)), mid + axis, b]
    part(vs, [(0, 1, 2), (0, 2, 3), (2, 1, 4), (3, 2, 4)], c, 0, "leaf")


def plant(x, y, z, r, bloom=False):
    for j in range(12):
        a = j * 2.4
        m = r * (0.43 + 0.57 * j / 11)
        tip = (x + m * cos(a), y + r * rand(0.84, 1.46) - m * 0.53, z + 0.807 * m * sin(a))
        leaf(
            (x, y, z),
            tip,
            r * 0.21,
            choice(["245556", "246953", "317e54", "689744", "91b645"]),
            0.28 * r,
        )
    if bloom:
        for j in range(4):
            u = x + rand(-r * 0.56, r * 0.56)
            v = y + r * rand(1, 1.44)
            w = z + rand(0, 0.62 * r)
            c = choice(["fff3b8", "ffe3a4", "ff877d", "ff9c94", "bcaaff"])
            pipe([(x, y, z), (u, v, w)], 0.007, "427444", 5)
            for i in range(5):
                a = i * 1.257 + j
                leaf(
                    (u, v, w),
                    (u + 0.069 * cos(a), v + 0.064 * sin(a), w - 0.028 * sin(a)),
                    0.032,
                    c,
                    0.012,
                )
            pipe([(u, v, w), (u, v + 0.015, w + 0.03)], 0.026, "e69429", 6)


for j in range(9):
    plant(X - 0.807 + 0.198 * j, 0.951, 0.724, rand(0.153, 0.237), True)
for j in range(14):
    plant(-2.248 + 0.181 * j, 0.06, 0.601, rand(0.209, 0.452), j % 3 == 1)
for x, z in [
    (-2.363, 0.647),
    (-2.576, 0.29),
    (2.362, 0.41),
    (2.207, 0.616),
    (-2.636, -1.28),
    (2.588, -2.091),
]:
    plant(x, 0.043, z, 0.398, True)
for x, z, h in [(1.984, 0.5, 0.513), (2.176, 0.764, 0.329), (-2.161, 0.942, 0.281)]:
    lathe(
        x,
        z,
        [
            (0.01, h * 0.334),
            (0.062, h * 0.346),
            (0.81 * h, h * 0.476),
            (0.82 * h, h * 0.534),
            (h, h * 0.534),
        ],
        "b35136",
    )
    lathe(x, z, [(h - 0.064, h * 0.549), (h - 0.032, h * 0.549)], "ef9f59")
    plant(x, h, z, h * 0.79, True)
# Two climbing jasmine stems wind around the left post.
for k in [0, 1]:
    path = [
        (
            -2.136 + 0.094 * sin(12 * t + k) + max(0, t - 0.65) * 1.06,
            0.272 + t * 2.524,
            0.398 + 0.051 * cos(t * 13),
        )
        for t in [i / 24 for i in range(25)]
    ]
    pipe(path, 0.014, "526238")
    for i, (x, y, z) in enumerate(path):
        s = (-1) ** (i + k)
        leaf(
            (x, y, z),
            (x + s * rand(0.112, 0.246), y + rand(-0.122, 0.19), z + 0.087),
            0.079,
            choice(["25544d", "377455", "6e9b44"]),
        )
        if i in (4, 11, 17, 21) and k == 0:
            plant(x, y, z, 0.112, True)
# A crooked row of slate pavers frames the planting beds.
for x, z, q in [
    (-1.77, 1.13, 0.17),
    (-1.47, 1.2, 0.24),
    (-0.238, 1.078, 0.22),
    (0.068, 1.373, 0.138),
    (1.964, 1.191, 0.177),
    (1.94, 1.452, 0.237),
    (1.63, 1.76, 0.139),
]:
    flag(x, z, q * 1.34, q, 0.034, "b69778")
for x, y, z in [(-1.576, 1.062, 0.857), (-0.426, 0.985, 0.799), (-0.75, 1.01, 0.856)]:
    for j in range(9):
        t = j / 9
        leaf(
            (x, y - 0.393 * t, z),
            (x + 0.093 * cos(j * 3.14), y - 0.405 * t - 0.119, z + 0.063),
            0.05,
            choice(["679344", "327153", "7ea650"]),
        )
# Deep window reveal with drawn-back linen and interior shelving.
group = "Linen"
for s in [-1, 1]:
    for j in range(8):
        vs = []
        fs = []
        for i, (y, inside, width, z) in enumerate(
            [
                (1.017, 0.319, 0.206, 0.457),
                (1.154, 0.375, 0.183, 0.461),
                (1.352, 0.413, 0.119, 0.463),
                (1.417, 0.43, 0.094, 0.49),
                (1.548, 0.37, 0.158, 0.472),
                (1.804, 0.193, 0.326, 0.491),
                (2.03, 0.047, 0.471, 0.468),
            ]
        ):
            for k in range(5):
                t = (j + k / 4) / 8
                vs.append(
                    (X + s * (inside + t * width), y + 0.009 * cos(7 * t), z + 0.021 * sin(pi * k / 4))
                )
                l = i * 5 + k
                if i and k:
                    fs.append((l - 6, l - 5, l, l - 1))
        part(vs, fs, "efbc7e" if j % 2 == 0 else "ffdb99", 0, "linen")
    box(X + s * 0.46, 1.39, 0.528, 0.124, 0.045, 0.033, gold, 0.008)
box(X, 1.041, 0.324, 1.132, 0.119, 0.287, edge)
for i in range(6):
    h = [0.222, 0.278, 0.27, 0.186, 0.216, 0.205][i]
    box(
        X + 0.017 + i * 0.048,
        1.095 + h * 0.5,
        0.419,
        0.042,
        h,
        0.104,
        [teal, "943e3f", gold, edge, teal, "943e3f"][i],
        0.005,
    )
lathe(
    X - 0.21,
    0.439,
    [(1.104, 0.047), (1.17, 0.075), (1.204, 0.061), (1.238, 0.027), (1.263, 0.035)],
    sage,
)
for i in range(4):
    u = X - 0.21 + 0.041 * (i - 1.5)
    y = 1.359 + 0.038 * sin(i * 4)
    pipe([(X - 0.21, 1.259, 0.439), (u, y, 0.437)], 0.005, "275a4f", 5)
    pipe([(u, y, 0.437), (u, y + 0.041, 0.438)], [0.031, 0.021], cream, 8)
# Side gables have distinct exposed trusses around a small louver.
group = "Trusses"
for s in [-1, 1]:
    x = 2.366 * s
    for t in [-1, 1]:
        beam((x, 2.51, -1.76 + 0.991 * t), (x, 3.378, -1.76 + 0.16 * t), 0.082, 0.085, edge)
        beam((x, 2.503, -1.76 + 0.388 * t), (x, 3.813, -1.76 + 0.388 * t), 0.079, 0.082, edge)
    box(x, 3.277, -1.76, 0.058, 0.634, 0.614, teal)
    for j in range(6):
        box(x + s * 0.05, 3.038 + j * 0.091, -1.76, 0.088, 0.048, 0.56, sage, 0.009)
    box(x + s * 0.04, 2.939, -1.76, 0.169, 0.082, 0.774, cedar)
# A little copper swallow facing the road. One on the red house only.
group = "Swallow"
pipe([(X, 4.64, 0.274), (X, 5.073, 0.274)], 0.018, steel, 9, "swallow")
prism(
    [
        (X - 0.338, 4.942),
        (X - 0.201, 5.051),
        (X - 0.256, 5.147),
        (X - 0.079, 5.072),
        (X + 0.029, 5.11),
        (X + 0.127, 5.092),
        (X + 0.208, 5.033),
        (X + 0.31, 5.01),
        (X + 0.192, 4.984),
        (X + 0.131, 4.951),
        (X + 0.037, 4.939),
        (X - 0.092, 4.977),
    ],
    0.312,
    0.056,
    "a6652a",
    0.009,
    "swallow",
)
prism(
    [(X + 0.095, 4.989), (X - 0.086, 5.021), (X - 0.238, 5.253), (X - 0.131, 5.207), (X + 0.038, 5.127)],
    0.34,
    0.047,
    "e4a84b",
    0.006,
    "swallow",
)
pipe([(X - 0.414, 4.894, 0.27), (X + 0.346, 4.894, 0.27)], 0.014, gold, 7, "swallow")
prism([(X + 0.459, 4.894), (X + 0.306, 4.96), (X + 0.306, 4.822)], 0.3, 0.046, gold, 0.004, "swallow")
# Blue house has a small attic balcony with a copper handrail.
group = "Balcony"
box(X, 2.808, 0.54, 2.173, 0.097, 0.802, edge, 0.018, "gallery")
for i in range(11):
    u = X - 1 + i * 0.2
    pipe([(u, 2.82, 0.893), (u, 3.168, 0.893)], 0.018, steel, 8, "gallery")
    if i % 2 == 0:
        pipe([(u, 3.113, 0.893), (u, 3.221, 0.893)], [0.051, 0.037], gold, 8, "gallery")
for s in [-1, 1]:
    beamEnd = X + s * 0.987
    pipe([(beamEnd, 3.165, 0.892), (beamEnd, 3.165, 0.231)], 0.031, edge, 9, "gallery")
    pipe([(beamEnd, 2.35, 0.34), (beamEnd, 2.701, 0.801)], 0.058, edge, 9, "gallery")
for y in [2.89, 3.156]:
    pipe([(X - 1.058, y, 0.889), (X + 1.058, y, 0.889)], 0.033, edge, 9, "gallery")

# Retain the separate carpentry layers and editable bevels in the working scene.
objects = []
for (label, width, kind), (vs, fs, cols, uv) in batches.items():
    data = bpy.data.meshes.new(label)
    data.from_pydata(vs, [], fs)
    data.update()
    assert not data.validate(verbose=True)
    attr = data.color_attributes.new(name="Paint", type="FLOAT_COLOR", domain="POINT")
    for i, c in enumerate(cols):
        attr.data[i].color = (*c, 1)
    uvs = data.uv_layers.new(name="Material")
    for i, l in enumerate(data.loops):
        uvs.data[i].uv = uv[l.vertex_index]
    bm = bmesh.new()
    bm.from_mesh(data)
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    bm.to_mesh(data)
    bm.free()
    o = bpy.data.objects.new(label + " " + kind, data)
    scene.collection.objects.link(o)
    objects.append(o)
    o["finish"] = kind
    if width:
        mod = o.modifiers.new("Soft edges", "BEVEL")
        mod.width = width
        mod.segments = 2
        mod.limit_method = "ANGLE"
        mod.angle_limit = 0.6
    if kind == "clay":
        for p in data.polygons:
            p.use_smooth = True
    o.data.color_attributes.active_color_index = 0
for a in bpy.context.screen.areas:
    if a.type == "VIEW_3D":
        view = a.spaces.active
        view.shading.color_type = "VERTEX"
        view.region_3d.view_location = (0, 1.38, 2)
        view.region_3d.view_distance = 9
        view.region_3d.view_rotation = V((3, -11, 2.4)).to_track_quat("Z", "Y")
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=folder + "/house.blend")
for o in objects:
    bpy.context.view_layer.objects.active = o
    if o.modifiers.get("Soft edges"):
        bpy.ops.object.modifier_apply(modifier="Soft edges")
verts = []
faces = []
for o in objects:
    m = o.data
    if o["finish"] in ("glass", "swallow", "gallery"):
        continue
    start = len(verts)
    verts.extend(v.co.copy() for v in m.vertices)
    faces.extend(tuple(i + start for i in p.vertices) for p in m.polygons)
print("Cottage", len(verts), "vertices", flush=True)
tree = BVHTree.FromPolygons(verts, faces)
dirs = [
    V(
        (
            cos(i * 2.4) * sqrt(1 - (i / 11 - 0.95) ** 2),
            sin(i * 2.4) * sqrt(1 - (i / 11 - 0.95) ** 2),
            i / 11 - 0.95,
        )
    )
    for i in range(22)
]
for o in objects:
    m = o.data
    a = m.color_attributes["Paint"]
    if o["finish"] in ("light", "glass"):
        continue
    for i, v in enumerate(m.vertices):
        n = v.normal
        p = v.co + n * 0.009
        amount = 0
        total = 0.001
        for d in dirs:
            w = n.dot(d)
            if w <= 0.05:
                continue
            total += w
            dist = tree.ray_cast(p, d, 0.63)[3]
            if dist != None:
                amount += w * (1 - dist / 0.63) ** 0.6
        r, g, b, _ = a.data[i].color
        ao = amount / total
        a.data[i].color = (r * (1 - 0.62 * ao), g * (1 - 0.69 * ao), b * (1 - 0.53 * ao), 1)
for name in sorted({o["finish"] for o in objects}):
    bpy.ops.object.select_all(action="DESELECT")
    sel = [o for o in scene.objects if o["finish"] == name]
    for o in sel:
        o.select_set(True)
    bpy.context.view_layer.objects.active = sel[0]
    if len(sel) > 1:
        bpy.ops.object.join()
    bpy.context.object.name = name
bpy.ops.export_scene.gltf(
    filepath=folder + "/house.glb",
    export_format="GLB",
    export_vertex_color="ACTIVE",
    export_animations=False,
)
