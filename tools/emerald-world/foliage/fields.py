"""Derive planting areas and clear canopies against the original scene geometry."""

import json, struct, numpy as np
from scipy import ndimage as nd
from pathlib import Path

D = np.dtype(
    [
        ("p", "<i2", 3),
        ("uv", "<i2", 2),
        ("n", "u1", 3),
        ("wind", "u1"),
        ("c", "u1", 3),
        ("tree", "u1"),
        ("b", "<u2"),
    ]
)
WIND = np.array([0.885, 0, -0.465])
st = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))


def tris(s, B, want):
    """corners (n,3,3) in map space of all chunks for which want(k,q) holds, with their vertex rows"""
    P, V = [], []
    for k, q in enumerate(s["chunks"]):
        if not want(k, q):
            continue
        i = np.frombuffer(B[q["start"] : q["start"] + 4 * q["count"]], "<u4").reshape(-1, 3)
        v = np.frombuffer(B[q["vertex"] : q["vertex"] + 20 * int(i.max() + 1)], D)
        p = v["p"] / 768.0
        if "x" in q:
            a = q.get("yaw") or 0
            c, n = np.cos(a), np.sin(a)
            p = p * q["scale"]
            p = np.stack(
                [
                    p[:, 0] * c - p[:, 2] * n + q["x"],
                    p[:, 1] + (q.get("y") or 0),
                    p[:, 0] * n + p[:, 2] * c + q["z"],
                ],
                1,
            )
        P.append(p[i])
        V.append(v[i])
    return (np.concatenate(P), np.concatenate(V)) if P else (np.zeros((0, 3, 3)), np.zeros((0, 3), D))


def points(t, step):
    """points on the triangles, no further apart than about step"""
    if not len(t):
        return np.zeros((0, 3))
    e = np.linalg.norm(t[:, [1, 2, 0]] - t, axis=2).max(1)
    out = [t.reshape(-1, 3), t.mean(1)]
    last = 1
    for n in (4, 10, 30, 60, 1000):
        m = (e > step * last) & (e <= step * n)
        last = n
        if not m.any():
            continue
        a, b = np.meshgrid(np.linspace(0, 1, min(n, 60) + 1), np.linspace(0, 1, min(n, 60) + 1))
        o = a + b <= 1
        a, b = a[o], b[o]
        T = t[m]
        out.append(
            (
                T[:, None, 0]
                + a[None, :, None] * (T[:, None, 1] - T[:, None, 0])
                + b[None, :, None] * (T[:, None, 2] - T[:, None, 0])
            ).reshape(-1, 3)
        )
    return np.concatenate(out)


class Space:
    """What is solid, as heights over a grid of an eighth of a tile, and how far any point is from it."""

    def __init__(o, x0, z0, w, h, top, ground):
        o.x0, o.z0, o.w, o.h, o.ground = x0, z0, w, h, ground
        o.y0 = float(np.floor(ground.min() - 1))
        hi = max(top.max(), ground.max()) + 4
        n = int((hi - o.y0) * 5) + 1
        o.top2 = nd.maximum_filter(top, 2)[::2, ::2]
        full = o.y0 + (np.arange(n) + 0.5) / 5 < o.top2[..., None]
        o.d = (
            nd.distance_transform_edt(~full, sampling=(0.25, 0.25, 0.2))
            - nd.distance_transform_edt(full, sampling=(0.25, 0.25, 0.2))
        ).astype(np.float32)
        g = np.gradient(o.d, 0.25, 0.25, 0.2)
        o.g = [g[1], g[2], g[0]]
        o.any = (top > -50).any()

    def look(o, a, p):
        return nd.map_coordinates(
            a,
            [
                (p[..., 2] - o.z0) * 4 - 0.5,
                (p[..., 0] - o.x0) * 4 - 0.5,
                (p[..., 1] - o.y0) * 5 - 0.5,
            ],
            order=1,
            mode="nearest",
        )

    def land(o, p):
        return nd.map_coordinates(
            o.ground,
            [(p[..., 2] - o.z0) * 8 - 0.5, (p[..., 0] - o.x0) * 8 - 0.5],
            order=1,
            mode="nearest",
        )


G = np.arange(40) + 0.5
BALL = np.stack(
    [
        np.sqrt(1 - (1 - G / 20) ** 2) * np.cos(G * 2.39996),
        1 - G / 20,
        np.sqrt(1 - (1 - G / 20) ** 2) * np.sin(G * 2.39996),
    ],
    1,
)
sway = lambda p, k: p + WIND * (0.52 * k * st(0.1, 4.2, p[..., 1:2]))


def clear(space, T, clusters):
    """T rows: x y z size bush palette kind -> per tree 7 x (shift x y z, size)"""
    n = len(T)
    push = np.zeros((n, 7, 4))
    push[..., 3] = 1
    give = np.ones(n)
    if not n:
        return push, give
    c = np.zeros((n, 7, 3))
    r = np.zeros((n, 7, 3))
    has = np.zeros((n, 7), bool)
    for i, t in enumerate(T):
        m = clusters[int(t[6])]
        k = len(m)
        c[i, :k] = m[:, :3] * t[3]
        has[i, :k] = True
        r[i, :k] = (
            m[:, 3:] * t[3] * (np.array([1.15, 0.62, 0.70]) if t[4] else np.array([1.20, 0.80, 1.06]))
            + 0.10 * t[3]
        )
    base = T[:, None, :3]
    bush = T[:, 4] > 0
    foot = space.land(T[:, :3])

    def worst(sh, sc):
        """deepest point of every cluster and the way out of it"""
        q = (base + c + sh)[:, :, None] + BALL * (r * sc[..., None])[:, :, None]
        best = None
        for p in (q, sway(q, give[:, None, None, None])):
            d = space.look(space.d, p) - 0.15
            j = d.argmin(2)
            m = np.take_along_axis(d, j[..., None], 2)[..., 0]
            at = np.take_along_axis(p, j[..., None, None], 2)[:, :, 0]
            way = np.stack([space.look(g, at) for g in space.g], -1)
            way[..., 1] *= 0.35
            way /= np.maximum(np.linalg.norm(way, axis=-1, keepdims=True), 0.2)
            best = (
                (m, way)
                if best is None
                else (
                    np.minimum(m, best[0]),
                    np.where((m < best[0])[..., None], way, best[1]),
                )
            )
        low = q[..., 1].min(2)
        fl = space.land(q)
        fl = np.where(np.abs(fl - foot[:, None, None]) < 0.6, fl, -99).max(2)
        short = np.where(bush[:, None], 0, np.maximum(0, fl + 1.6 - low))
        return np.where(has, best[0], 9), best[1], np.where(has, short, 0)

    d, _, _ = worst(push[..., :3], push[..., 3])
    give = np.where(
        (d < -0.1).any(1), 0.35, 1.0
    )  # beside a house a tree stands sheltered and sways less
    for turn in range(2):
        for step in range(14):
            d, way, short = worst(push[..., :3], push[..., 3])
            bad = d < 0
            if not bad.any() and not (short > 0.02).any():
                break
            push[..., :3] += np.where(bad[..., None], way * np.minimum(-d, 0.35)[..., None] * 1.05, 0)
            push[..., 1] += short * 0.7
            L = np.linalg.norm(push[..., :3], axis=2)
            cap = 1.15 * T[:, None, 3]
            push[..., :3] *= np.minimum(1, cap / np.maximum(L, 1e-6))[..., None]
            if step > 4:
                push[..., 3] = np.where(bad, push[..., 3] * 0.93, push[..., 3])
        if turn == 0:  # the whole tree goes along: it leans away and stays in one piece
            mean = (push[..., :3] * has[..., None]).sum(1) / np.maximum(has.sum(1), 1)[:, None]
            push[..., :3] = push[..., :3] * 0.5 + mean[:, None] * 0.6
            push[..., 3] = 1
    d, _, _ = worst(push[..., :3], push[..., 3])
    out = has & ((d < -0.02) | (push[..., 3] < 0.5))
    fork = np.array([0.10, 1.6, 0]) * T[:, None, 3:4]
    push[..., :3] = np.where(out[..., None], (fork - c) * 0.9 * (~bush[:, None, None]), push[..., :3])
    push[..., 3] = np.where(out, 0, push[..., 3])
    print(
        "   clusters",
        int(has.sum()),
        "moved",
        int((has & ~out & (np.linalg.norm(push[..., :3], axis=2) > 0.08)).sum()),
        "smaller",
        int((has & ~out & (push[..., 3] < 0.98)).sum()),
        "left out",
        int(out.sum()),
    )
    return push, give


def raster(t, x0, z0, w, h, start):
    """highest surface of triangles over the grid"""
    top = np.full((h, w), start, np.float32)
    g = (t[:, :, [0, 2]] - (x0, z0)) * 8 - 0.5
    lo = np.maximum(np.ceil(g.min(1)), 0).astype(int)
    hi = np.minimum(np.floor(g.max(1)), (w - 1, h - 1)).astype(int)
    # Batch triangles by their projected area to bound temporary storage.
    sizes = np.maximum(hi - lo + 1, 0)
    area = sizes.prod(axis=1)
    for power in range(int(area.max(initial=0)).bit_length()):
        indices = np.flatnonzero((area >> power) == 1)
        limit = max(1, 131072 >> power)
        for start_at in range(0, len(indices), limit):
            ids = indices[start_at : start_at + limit]
            k = np.repeat(ids, area[ids])
            offset = np.arange(k.size) - np.repeat(np.cumsum(area[ids]) - area[ids], area[ids])
            X = lo[k, 0] + offset % sizes[k, 0]
            Y = lo[k, 1] + offset // sizes[k, 0]
            A = g[k, 0]
            B = g[k, 1] - A
            Q = g[k, 2] - A
            d = B[:, 0] * Q[:, 1] - Q[:, 0] * B[:, 1]
            good = np.abs(d) >= 1e-9
            d[~good] = 1
            u = ((X - A[:, 0]) * Q[:, 1] - (Y - A[:, 1]) * Q[:, 0]) / d
            v = (B[:, 0] * (Y - A[:, 1]) - B[:, 1] * (X - A[:, 0])) / d
            ok = good & (u >= -0.001) & (v >= -0.001) & (u + v <= 1.001)
            y = t[k, 0, 1] + u * (t[k, 1, 1] - t[k, 0, 1]) + v * (t[k, 2, 1] - t[k, 0, 1])
            np.maximum.at(top, (Y[ok], X[ok]), y[ok].astype(np.float32))
    return top


def splat(p, x0, z0, w, h, start):
    top = np.full((h, w), start, np.float32)
    i = ((p[:, 0] - x0) * 8).astype(int)
    j = ((p[:, 2] - z0) * 8).astype(int)
    k = (i >= 0) & (j >= 0) & (i < w) & (j < h)
    np.maximum.at(top, (j[k], i[k]), p[k, 1].astype(np.float32))
    return top


def isgreen(c):
    c = c.astype(float)
    return (c[..., 1] > c[..., 0] * 1.02) & (c[..., 1] > c[..., 2] * 1.3)


def green(B, q):
    i = np.unique(np.frombuffer(B[q["start"] : q["start"] + 4 * q["count"]], "<u4"))
    return (
        isgreen(np.frombuffer(B[q["vertex"] : q["vertex"] + 20 * int(i.max() + 1)], D)[i]["c"]).mean()
        > 0.5
    )


def chunk_roles(s, B):
    """Mesh indices painted by Grove and those replaced by its living foliage."""
    ground = [k for k, q in enumerate(s["chunks"]) if q["material"] == 1]
    gone = [
        k
        for k, q in enumerate(s["chunks"])
        if q["material"] in (2, 5) or q["material"] == 6 and (green(B, q))
    ]
    return ground, gone


def cells(key, ROM):
    """behaviour of every tile of the map, from the cartridge"""

    u = lambda a: struct.unpack_from("<I", ROM, a & 0x1FFFFFF)[0]
    g, n = map(int, key.split("."))
    n %= 256
    L = u(u(u(0x486578 + 4 * g) + 4 * n))
    w, h = u(L), u(L + 4)
    m = np.frombuffer(ROM, "<u2", w * h, u(L + 12) & 0x1FFFFFF) & 1023
    a = [u(u(L + 16) + 16) & 0x1FFFFFF, u(u(L + 20) + 16) & 0x1FFFFFF]
    return np.array(
        [
            struct.unpack_from("<H", ROM, a[k >= 512] + 2 * (int(k) - 512 * (int(k) > 511)))[0] & 255
            for k in m
        ]
    ).reshape(h, w)


def derive(t, v, known, x0, z0, w, h, key, rom):
    """road, tall, where grass grows and the colour of bare earth, for a map without a painted kit field"""
    c = v["c"].reshape(-1, 3).astype(float)
    p = t.reshape(-1, 3)
    g = isgreen(c)
    i = ((p[:, 0] - x0) * 8).astype(int)
    q = ((p[:, 2] - z0) * 8).astype(int)
    k = (i >= 0) & (q >= 0) & (i < w) & (q < h)
    c, g, i, q = c[k], g[k], i[k], q[k]
    n = np.zeros((h, w))
    np.add.at(n, (q, i), 1)
    m = np.zeros((h, w))
    np.add.at(m, (q, i), g)
    near = tuple(nd.distance_transform_edt(n == 0, return_distances=False, return_indices=True))
    grass = (m / np.maximum(n, 1))[near] > 0.5
    grass = nd.binary_opening(nd.median_filter(grass, 5), iterations=1)
    grass &= known
    road = np.clip(
        (nd.distance_transform_edt(grass) - nd.distance_transform_edt(~grass)) / 8 * 0.8,
        -1,
        1,
    )
    e = np.stack([np.bincount(q[~g] * w + i[~g], c[~g, b], h * w) for b in range(3)], 1).reshape(h, w, 3)
    r = np.bincount(q[~g] * w + i[~g], minlength=h * w).reshape(h, w)
    e = (
        np.stack([nd.gaussian_filter(e[..., b], 4) for b in range(3)], 2)
        / np.maximum(nd.gaussian_filter(r.astype(float), 4), 1e-4)[..., None]
    )
    far = tuple(
        nd.distance_transform_edt(
            nd.gaussian_filter(r.astype(float), 4) < 0.02,
            return_distances=False,
            return_indices=True,
        )
    )
    e = e[far]
    tint = np.clip((e / np.array([121, 102, 57])) ** 1.1 * 128, 24, 255).astype(np.uint8)
    b = cells(key, rom)
    tall = np.zeros((h, w))
    for z, x in np.argwhere((b == 2) | (b == 3)):
        tall[
            max(0, int((z - 0.5 - z0) * 8)) : int((z + 0.5 - z0) * 8),
            max(0, int((x - 0.5 - x0) * 8)) : int((x + 0.5 - x0) * 8),
        ] = 1
    print("   grass %.2f of the ground, tall tiles %d" % (grass.mean(), ((b == 2) | (b == 3)).sum()))
    return road.astype(np.float32), tall.astype(np.float32), grass, tint


def run(key, pack, work, clusters, land, rom):
    H = str(work)
    base = str(pack / "regions" / key)
    s = json.loads(Path(base + ".json").read_bytes())
    B = np.memmap(base + ".bin", np.uint8, "r")
    x0, z0 = -13.5, -13.5
    w, h = (s["width"] + 27) * 8, (s["height"] + 27) * 8
    t, v = tris(s, B, lambda k, q: q["material"] == 1)
    top = raster(t, x0, z0, w, h, -9.0)
    known = top > -5
    height = np.where(known, top, 0)
    road, tall, grow, tint = derive(t, v, known, x0, z0, w, h, key, rom)
    t, v = tris(s, B, lambda k, q: q["material"] not in (1, 2, 5, 6) and not q.get("actor"))
    t = t[(v["tree"] != 1).all(1)] if len(t) else t
    solid = splat(points(t, 0.12), x0, z0, w, h, -99.0)
    solid = np.where(solid > height + 0.45, nd.maximum_filter(solid, 2), -99)
    space = Space(x0, z0, w, h, solid, height)
    # Zero-height instances are buried skirts at the edge of the authored mesh.
    T = [
        [
            q["x"],
            q.get("y") or 0,
            q["z"],
            max(0.72, min(1.5, q["top"] / 4.3)) if q["top"] > 1.9 else q["top"] / 1.1,
            int(q["top"] <= 1.9),
        ]
        for q in s["chunks"]
        if q["material"] == 5 and q["top"] > 0
    ]
    rng = np.random.default_rng(19)
    L = []
    for x, y, z, k, b in T:
        f = (np.sin(x * 12.99 + z * 78.23) * 437.5) % 1
        pal = 0 if f < 0.46 else 3 if f < 0.72 else 2 if f < 0.92 else 4
        L.append(
            [
                x,
                max(y, float(space.land(np.array([[x, 0, z]]))[0])) - 0.02,
                z,
                k * rng.uniform(0.95, 1.05),
                b,
                0 if b else pal,
                rng.integers(5, 7) if b else rng.integers(0, 5),
            ]
        )
    T = np.array(L).reshape(-1, 7)
    push, give = clear(space, T, clusters)
    foot = nd.distance_transform_edt(solid <= height + 0.45) / 8

    drop = nd.maximum_filter(height, 3) - nd.minimum_filter(height, 3)
    steep = drop > 0.20
    room = np.minimum(
        np.minimum(nd.distance_transform_edt(grow & ~steep) / 8, 2),
        np.maximum(0, foot - 0.10) * 1.5,
    )
    np.stack([road, height, tall, room], -1).astype(np.float32).tofile(f"{H}/{key}.f32")
    # lips: the upper side of a step, and the way down
    lip = []
    if known.any():
        g = nd.gaussian_filter(height, 1.5)
        gz, gx = np.gradient(g)
        L = np.hypot(gx, gz)
        up = (
            steep
            & (height > nd.maximum_filter(height, 5) - 0.06)
            & (L > 0.02)
            & (road > -0.05)
            & (solid < height + 0.45)
        )
        for a, b in np.argwhere(up):
            lip.append(
                [
                    x0 + (b + 0.5) / 8,
                    height[a, b],
                    z0 + (a + 0.5) / 8,
                    0,
                    -gx[a, b] / L[a, b],
                    -gz[a, b] / L[a, b],
                    0,
                    0,
                ]
            )
    np.array(lip, np.float32).tofile(f"{H}/{key}.lip")
    tint.tofile(f"{H}/{key}.tint")
    stones = []
    box = [-13.4, -0.5, s["width"] + 12.4, s["height"] - 0.5]
    ground, gone = chunk_roles(s, B)
    at = land.get(key, [int(s.get("id", 0)) % 97 * 31, int(s.get("id", 0)) % 89 * 29])
    (work / (key + ".json")).write_text(
        json.dumps(
            dict(
                at=at,
                x0=x0,
                z0=z0,
                w=w,
                h=h,
                box=box,
                trees=[[round(float(x), 4) for x in [*t, g]] for t, g in zip(T, give)],
                push=push.reshape(len(T), 28).round(4).tolist(),
                ground=ground,
                gone=gone,
                leafy=[],
                stones=stones,
                soil=bool(tint is None or grow.mean() > 0.6),
            ),
            allow_nan=False,
        )
    )
    return len(T), int(grow.sum())
