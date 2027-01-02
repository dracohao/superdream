"""Hand-shaped west bank and flowering sprays. Units and axes match bloom.py."""

from math import sqrt, exp

rng.seed(257)


def begin():
    global verts, faces, colors, uv
    verts = []
    faces = []
    colors = []
    uv = []


def vertex(p, color, k=1):
    verts.append(p)
    colors.append(tuple(q * k for q in color))
    uv.append((p.x + 0.41 * p.y, p.z + 0.1 * p.y))


def end(name):
    create(name, verts, faces, colors, uv)
    begin()


def stem(a, b, r, c):
    d = (b - a).normalized()
    x = d.orthogonal().normalized() * r
    y = d.cross(x)
    k = len(verts)
    for j in range(5):
        t = j * 1.256637
        v = x * cos(t) + y * sin(t)
        vertex(a + v, c, 0.66)
        vertex(b + v * 0.53, c, 1)
        m = k + j * 2
        n = k + (j + 1) % 5 * 2
        faces.append((m, n, n + 1, m + 1))


def blade(p, d, width, c, lift=0, light=1):
    # Fold along the midrib, then reflex at the tip.
    k = len(verts)
    w = V((-d.y, d.x, 0)).normalized() * width
    vertex(p, c, 0.45 * light)
    for t, f in ((0.38, 1), (0.76, 0.61)):
        b = p + t * d + V((0, 0, lift * 4 * t * (1 - t)))
        vertex(b - w * f, c, 0.84 * light)
        vertex(b + V((0, 0, width * 0.32)), c, light)
        vertex(b + w * f, c, 0.79 * light)
    vertex(p + d, c, 1.18 * light)
    for face in ((0, 1, 2), (0, 2, 3), (1, 4, 5, 2), (2, 5, 6, 3), (4, 7, 5), (5, 7, 6)):
        faces.append(tuple(k + i for i in face))


begin()
# Use the same branch endpoints as the subdivided cherry trunk, with open air
# between each spray instead of a solid shell. Top foliage gets peach rim light.
for j, (p, a, s, w) in enumerate(sprays):
    if j % 2 and s == 0:
        continue
    a += rand(-0.44, 0.44)
    reach = rand(0.19, 0.48)
    tail = rand(0.43, 0.89) if j % 8 == 0 else rand(0.06, 0.31)
    tip = p + vec(cos(a) * reach, -tail, sin(a) * reach)
    base = p - vec(0.29 * cos(a), 0.08, 0.29 * sin(a))
    mid = p + vec(0.09 * cos(a), 0.083, 0.09 * sin(a))
    stem(base, mid, 0.017, bark[1])
    stem(mid, tip, 0.011, bark[2])
    for i in range(12):
        t = i / 12
        v = base.lerp(mid, t * 3) if t < 0.333 else mid.lerp(tip, (t - 0.333) * 1.5)
        angle = a + (1 if i % 2 else -1) * rand(0.28, 1.94)
        l = rand(0.122, 0.28) * (1 - 0.34 * t)
        shade = max(0, min(5, s + rng.choice([0, 0, 1, 1, 2])))
        blade(
            v,
            vec(l * cos(angle), l * rand(-0.83, 0.48), l * sin(angle)),
            l * 0.372,
            petals[shade],
            l * 0.24,
            rand(0.76, 1.19),
        )
end("Sprigs")


# Raised turf along the root line and beds. Keep all path crossings flush.
def bank(x, z):
    def hump(a, b, r, s):
        return exp(-(((x - a) / r) ** 2) - ((z - b) / s) ** 2)

    return -0.035 + (
        0.53 * hump(-0.75, 8.66, 1.95, 3.3)
        + 0.23 * hump(1.41, 7, 1.03, 2.7)
        + 0.124 * hump(2.9, 8.92, 1, 0.51)
        + 0.092 * hump(6.58, 9.07, 0.7, 0.43)
        + 0.135 * hump(2.2, 12.42, 2.45, 1.1)
    ) * (1 + 0.107 * sin(4 * x + 3 * z) + 0.056 * cos(7 * z - 3 * x))


for j in range(121):
    for i in range(121):
        x = -2 + i * 0.084
        z = 4 + j * 0.084
        y = bank(x, z)
        vertex(
            vec(x, y, z), tint("86b743"), 0.68 + 0.14 * sin(x * 3 - z * 4) + 0.085 * cos(9 * x + 3 * z)
        )
        k = len(verts) - 1
        if i * j:
            faces.append((k - 122, k - 1, k, k - 121))
end("Turf")


# Eroded granite shoulders, buried bases, ledges of moss.
def stone(x, z, w, h, d):
    base = bank(x, z) * 0.8
    seed = rand(0, 6)
    slope = rand(-0.21, 0.21)
    for i, (r, t) in enumerate(
        ((0.74, -0.48), (1, 0.07), (0.98, 0.36), (0.83, 0.77), (0.66, 0.91), (0.31, 1), (0.001, 1.014))
    ):
        for j in range(14):
            a = 2 * pi * j / 14
            R = r * (1 + 0.082 * sin(3 * a + seed) + 0.052 * sin(5 * a - 0.4 * i))
            u = R * cos(a)
            v = R * sin(a)
            moss = i >= 4 or i == 3 and sin(a * 3 + seed) > 0.12
            color = tint("94af4f" if moss else "93847d" if w > 0.23 else "d8af83")
            vertex(
                vec(
                    x + w * (u + 0.13 * t),
                    base + h * (t + slope * u + 0.047 * sin(4 * a) * r),
                    z + d * v,
                ),
                color,
                0.42 + 0.54 * t + 0.079 * sin(3 * a),
            )
            k = len(verts) - 1
            n = k + 1 if j < 13 else k - 13
            if i:
                faces.append((k - 14, k, n, n - 14))


for shape in [
    (-0.33, 9.56, 0.94, 0.81, 0.67),
    (0.58, 9.65, 0.52, 0.59, 0.44),
    (0.82, 9.97, 0.31, 0.38, 0.32),
    (1.39, 8.38, 0.54, 0.55, 0.48),
    (1.83, 8.62, 0.33, 0.321, 0.32),
    (0.68, 6.94, 0.74, 0.85, 0.76),
    (2.27, 11.97, 0.43, 0.32, 0.41),
]:
    stone(*shape)
for i in range(68):
    x = rand(0.47, 3.93)
    z = 9.28 + 0.41 * sin(x * 2.1) + rand(-0.12, 0.08)
    r = rand(0.032, 0.158)
    stone(x, z, r, r * 0.92, r * 0.78)
end("Granite")
leaf = [tint(c) for c in ("246957", "46833d", "7aa52f", "9cae34", "448764", "38734e")]
for i in range(4200):
    x = rand(-1.68, 7.47)
    z = rand(5, 13)
    h = bank(x, z)
    if h < 0.003:
        continue
    for j in range(5):
        a = rand(0, 6.28)
        l = rand(0.054, 0.22)
        blade(
            vec(x, h - 0.021, z),
            vec(cos(a) * l * 0.63, l, sin(a) * l * 0.63),
            l * 0.086,
            rng.choice(leaf[1:4]),
            l * 0.17,
        )
for x, z, r, count in [
    (0.64, 9.26, 1, 57),
    (1.62, 8.83, 0.68, 33),
    (2.96, 8.92, 0.92, 37),
    (6.4, 8.97, 0.53, 19),
    (0.15, 7.16, 1.4, 47),
    (2.2, 12.26, 1, 24),
]:
    for j in range(count):
        X = x + rand(-r, r)
        Z = z + rand(-0.37, 0.36)
        p = vec(X, max(0, bank(X, Z)), Z)
        L = rand(0.17, 0.46)
        c = rng.choice(leaf)
        for i in range(11):
            a = i * 2.4
            l = L * rand(0.51, 1.14)
            blade(p, vec(l * cos(a), l * (1.12 - i * 0.105), l * sin(a)), l * 0.248, c, l * 0.32)
        if j % 3:
            continue
        head = p + vec(rand(-0.13, 0.13), L + 0.21, rand(-0.09, 0.09))
        stem(p, head, 0.008, leaf[2])
        c = tint(rng.choice(["917de1", "c0adff", "ede1ff", "ffcb81"]))
        for q in range(8):
            a = q * 2.4
            base = head + vec(0, -q * 0.034, 0)
            for u in range(5):
                t = u * 1.257
                blade(
                    base,
                    vec(
                        0.045 * cos(a) + 0.028 * cos(t),
                        0.018 + 0.028 * sin(t),
                        0.045 * sin(a) + 0.028 * sin(t),
                    ),
                    0.02,
                    c,
                    0.019,
                )
end("Herbs")
for i in range(640):
    x = rand(0.8, 7.5)
    z = rand(8.6, 11.9)
    if x > 3.45 and rand(0.0, 1) > 0.32:
        continue
    if abs(z - 9.94 - 0.37 * sin(2 * x)) > rand(0.09, 1.4):
        continue
    a = rand(0, 6.28)
    blade(
        vec(x, max(0.009, bank(x, z) + 0.012), z),
        vec(0.067 * cos(a), 0.005, 0.067 * sin(a)),
        0.023,
        rng.choice(petals[3:]),
        0.009,
    )
end("Litter")
