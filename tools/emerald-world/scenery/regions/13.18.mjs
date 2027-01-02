// Lilycove Department Store, third floor. A capture-gear and training-tonic
// salon finished in broken-tile mosaic: the counter, islands, benches and
// roofline are all clad in individually cut, glazed ceramic shards.
// Walkability, warps and event positions come from the map.
export const name = "Lilycove City · Department Store 3F";
export const indoor = true;
// Triathlete, collector, shopper, tonic clerk, booster clerk. All stay live.
export const actors = { 1: 2, 2: 7, 3: 3, 4: 4, 5: 4 };

export default function mosaicSalon({ T, root, map, random }) {
  const { PI, sin, cos, abs, min, max, hypot, exp, ceil, round, sign, sqrt } = Math;
  const half = PI / 2,
    tau = 2 * PI,
    sides = [-1, 1];
  const night = 0x18203f,
    navy = 0x233a78,
    cobalt = 0x2859c4,
    sky = 0x4fb4ea,
    ice = 0xc4f0ee;
  const teal = 0x0c7f8b,
    aqua = 0x22b8ab,
    mint = 0x8fe3c0,
    violet = 0x7c58c4,
    lilac = 0xc5a3f2;
  const wine = 0x8e2440,
    red = 0xe5342f,
    coral = 0xff6a48,
    peach = 0xffb183,
    blush = 0xffdcc2;
  const sun = 0xffb81f,
    lemon = 0xffe07a,
    cream = 0xffeccb,
    milk = 0xfffaf0,
    stone = 0xd9b592;
  const umber = 0x4a2430,
    chestnut = 0x8a4428,
    honey = 0xdd8f45;
  const bronze = 0x9d5c25,
    brass = 0xefa52c,
    gold = 0xffd66d;
  const forest = 0x1c7048,
    leaf = 0x3fa650,
    lime = 0xa4d343;
  const metal = new Set([bronze, brass, gold]);
  const mix = (a, b, t) => new T.Color(a).lerp(new T.Color(b), min(1, max(0, t)));
  const lamp = new T.Color(0xffe6a8).multiplyScalar(1.85),
    glint = new T.Color(0xf4ffff).multiplyScalar(1.5);
  const sq = (x) => x * x,
    clamp = (x, a = 0, b = 1) => min(b, max(a, x)),
    jitter = (r) => (2 * random() - 1) * r;
  const step = (a, b, x) => {
    const t = clamp((x - a) / (b - a));
    return t * t * (3 - 2 * t);
  };
  const ramp = (cs, t) => {
    const f = clamp(t) * (cs.length - 1),
      i = min(cs.length - 2, f | 0);
    return mix(cs[i], cs[i + 1], f - i);
  };

  // --- Drawing kit. Two buffers per section: matt, and glazed ceramic.
  let frame = new T.Matrix4(),
    kind = 0,
    still = false;
  const fresh = () => ({ P: [], N: [], C: [], F: [] });
  let bufs = { 0: fresh(), 12: fresh() };
  const p = new T.Vector3(),
    n = new T.Vector3(),
    ink = new T.Color();
  const e1 = new T.Vector3(),
    e2 = new T.Vector3(),
    e3 = new T.Vector3();
  const gloss = (draw) => {
    const k = kind;
    kind = 12;
    draw();
    kind = k;
  };
  const matt = (draw) => {
    const k = kind;
    kind = 0;
    draw();
    kind = k;
  };
  function at(x, y, z, draw, yaw = 0, pitch = 0, roll = 0, s = 1) {
    const parent = frame;
    frame = new T.Matrix4()
      .makeRotationFromEuler(new T.Euler(pitch, yaw, roll, "YXZ"))
      .scale(new T.Vector3(s, s, s))
      .setPosition(x, y, z)
      .premultiply(parent);
    draw();
    frame = parent;
  }
  const world = (x, y, z) => new T.Vector3(x, y, z).applyMatrix4(frame);
  function pt(c, x, y, z, nx, ny, nz, k = 1) {
    const { P, N, C } = bufs[kind];
    p.set(x, y, z).applyMatrix4(frame);
    n.set(nx, ny, nz).transformDirection(frame);
    ink.set(c);
    // The long wall stands almost edge-on to the sun, where cast shadows
    // break into stripes. Give it an even, baked wash instead.
    if (still) {
      n.set(-0.3, 0, 0.954);
      ink.r *= 2.05;
      ink.g *= 1.62;
      ink.b *= 0.98;
    }
    if (metal.has(c)) k *= 0.8 + 0.7 * max(0, cos(5 * n.y + 3 * n.x - 1.2)) ** 6;
    k *= (0.93 + 0.07 * n.y + 0.04 * n.z) * (kind ? 1.16 - 0.5 * max(0, n.y) ** 2 : 1);
    P.push(p.x, p.y, p.z);
    N.push(n.x, n.y, n.z);
    C.push(ink.r * k, ink.g * k, ink.b * (0.15 + 0.85 * k));
    return P.length / 3 - 1;
  }
  // Winding follows the authored normals.
  function tri(a, b, c) {
    const { P, N, F } = bufs[kind];
    e1.fromArray(P, b * 3).sub(e3.fromArray(P, a * 3));
    e2.fromArray(P, c * 3).sub(e3);
    e1.cross(e2);
    const f =
      e1.x * (N[a * 3] + N[b * 3] + N[c * 3]) +
      e1.y * (N[a * 3 + 1] + N[b * 3 + 1] + N[c * 3 + 1]) +
      e1.z * (N[a * 3 + 2] + N[b * 3 + 2] + N[c * 3 + 2]);
    f < 0 ? F.push(a, c, b) : F.push(a, b, c);
  }
  const quad = (a, b, c, d) => {
    tri(a, b, c);
    tri(a, c, d);
  };
  const materials = {
    0: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }),
    12: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.25 }),
  };
  function finish(label) {
    for (const k of [0, 12]) {
      const { P, N, C, F } = bufs[k];
      if (!F.length) continue;
      const g = new T.BufferGeometry();
      for (const [key, a] of [
        ["position", P],
        ["normal", N],
        ["color", C],
      ])
        g.setAttribute(key, new T.Float32BufferAttribute(a, 3));
      g.setIndex(F);
      const m = new T.Mesh(g, materials[k]);
      m.name = label + (k ? " • glaze" : "");
      m.castShadow = m.receiveShadow = true;
      if (k) m.userData.fieldMaterial = k;
      root.add(m);
    }
    bufs = { 0: fresh(), 12: fresh() };
  }
  // Surface normal by differences, turned away from `from` (or to the room).
  const toRoom = new T.Vector3(0.02, 0.6, 0.8);
  function normalAt(f, u, v, from) {
    const e = 1e-3,
      a = f(min(1, u + e), v),
      b = f(max(0, u - e), v),
      c = f(u, min(1, v + e)),
      d = f(u, max(0, v - e)),
      q = f(u, v);
    const r = new T.Vector3(a[0] - b[0], a[1] - b[1], a[2] - b[2]).cross(
      new T.Vector3(c[0] - d[0], c[1] - d[1], c[2] - d[2]),
    );
    if (r.lengthSq() < 1e-16) r.set(0, 1, 0);
    r.normalize();
    const s = from
      ? r.x * (q[0] - from[0]) + r.y * (q[1] - from[1]) + r.z * (q[2] - from[2])
      : e1.copy(r).transformDirection(frame).dot(toRoom);
    return s < 0 ? r.negate() : r;
  }
  function skin(cols, rows, f, from) {
    const s = [];
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++) {
        const u = i / cols,
          v = j / rows,
          q = f(u, v),
          r = normalAt(f, u, v, from);
        s.push(pt(q[3], q[0], q[1], q[2], r.x, r.y, r.z, q[4] ?? 1));
      }
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < cols; i++) {
        const a = s[j * (cols + 1) + i],
          b = a + 1,
          d = a + cols + 1;
        quad(a, b, d + 1, d);
      }
  }
  // Cut mosaic. Voronoi shards over a w × h sheet, wrapped on a surface.
  // paint gets sheet coordinates in tiles; returning null leaves a gap.
  function clip(poly, nx, ny, d) {
    const out = [];
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i],
        b = poly[(i + 1) % poly.length],
        u = a[0] * nx + a[1] * ny - d,
        v = b[0] * nx + b[1] * ny - d;
      if (u <= 0) out.push(a);
      if ((u < 0 && v > 0) || (u > 0 && v < 0)) {
        const t = u / (u - v);
        out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
      }
    }
    return out;
  }
  function shards(
    w,
    h,
    size,
    place,
    paint,
    { from, joint = 0.016, lift = 0.012, tilt = 0.07, wrap = false, edge } = {},
  ) {
    const cols = max(2, ceil(w / size)),
      rows = max(1, ceil(h / size)),
      dx = w / cols,
      dy = h / rows;
    const seeds = Array.from({ length: rows }, () =>
      Array.from({ length: cols }, () => [random() * 0.84 + 0.08, random() * 0.84 + 0.08]),
    );
    const seed = (i, j) => {
      const [a, b] = seeds[j][(i + cols) % cols];
      return [(i + a) * dx, (j + b) * dy];
    };
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < cols; i++) {
        const c = seed(i, j),
          dye = paint(c[0], c[1]);
        if (!dye) continue;
        let poly = [
          [c[0] - dx * 2, c[1] - dy * 2],
          [c[0] + dx * 2, c[1] - dy * 2],
          [c[0] + dx * 2, c[1] + dy * 2],
          [c[0] - dx * 2, c[1] + dy * 2],
        ];
        for (let b = max(0, j - 2); b <= min(rows - 1, j + 2); b++)
          for (let a = i - 2; a <= i + 2; a++) {
            if ((a === i && b === j) || (!wrap && (a < 0 || a >= cols))) continue;
            const q = seed(a, b),
              nx = q[0] - c[0],
              ny = q[1] - c[1],
              l = hypot(nx, ny);
            poly = clip(
              poly,
              nx / l,
              ny / l,
              (sq(q[0]) + sq(q[1]) - sq(c[0]) - sq(c[1])) / (2 * l) - joint / 2,
            );
          }
        poly = clip(clip(poly, 0, -1, 0), 0, 1, h);
        if (!wrap) poly = clip(clip(poly, -1, 0, 0), 1, 0, w);
        if (edge) for (const [nx, ny, d] of edge) poly = clip(poly, nx, ny, d);
        if (poly.length < 3) continue;
        let mx = 0,
          my = 0;
        for (const [a, b] of poly) {
          mx += a / poly.length;
          my += b / poly.length;
        }
        const f = (u, v) => place(wrap ? (u + 1) % 1 : clamp(u), clamp(v)),
          [ax, ay, az, k = 1] = [jitter(tilt), jitter(tilt), jitter(tilt), dye[1]];
        const put = (a, b) => {
          const u = a / w,
            v = b / h,
            q = f(u, v),
            r = normalAt(f, wrap ? clamp((u + 1) % 1, 0.002, 0.998) : clamp(u), clamp(v), from);
          return pt(
            dye[0],
            q[0] + r.x * lift,
            q[1] + r.y * lift,
            q[2] + r.z * lift,
            r.x + ax,
            r.y + ay,
            r.z + az,
            k,
          );
        };
        const o = put(mx, my),
          s = poly.map(([a, b]) => put(a, b));
        for (let q = 0; q < s.length; q++) tri(o, s[q], s[(q + 1) % s.length]);
      }
  }
  function loop(a, b, m) {
    for (let j = 0; j < m; j++) {
      const k = (j + 1) % m;
      quad(a + j, b + j, b + k, a + k);
    }
  }
  function lid(c, x, y, z, ring, k = 1) {
    const o = pt(c, x, y, z, 0, 1, 0, k),
      s = ring.map(([a, b]) => pt(c, a, y, b, 0, 1, 0, k));
    for (let j = 0; j < s.length; j++) tri(o, s[j], s[(j + 1) % s.length]);
  }
  // Turned profile, rows of [height, radius, colour, light].
  function turn(x, y, z, rows, m = 16, wobble) {
    let prev;
    // Glazes meet on a clean line: repeat a ring wherever the colour changes.
    const cut = rows.flatMap(([h, r, c, k = 1], i) =>
      i && rows[i - 1][2] !== c
        ? [
            [i - 1, c],
            [i, c],
          ]
        : [[i, c]],
    );
    for (const [e, [i, c]] of cut.entries()) {
      const [h, r, , k = 1] = rows[i],
        a = rows[max(0, i - 1)],
        b = rows[min(rows.length - 1, i + 1)],
        s = bufs[kind].P.length / 3;
      const dh = b[0] - a[0],
        dr = a[1] - b[1];
      for (let j = 0; j < m; j++) {
        const t = (tau * j) / m,
          R = r * (wobble ? wobble(t, i) : 1);
        pt(c, x + R * cos(t), y + h, z + R * sin(t), cos(t) * (dh + 1e-5), dr, sin(t) * (dh + 1e-5), k);
      }
      if (e && !(cut[e - 1][0] === i)) loop(prev, s, m);
      prev = s;
    }
    const [h, r, c, k = 1] = rows.at(-1);
    if (r > 0.004)
      lid(
        c,
        x,
        y + h,
        z,
        Array.from({ length: m }, (_, j) => [x + r * cos((tau * j) / m), z + r * sin((tau * j) / m)]),
        k * 1.04,
      );
  }
  const bead = (c, x, y, z, r, h = r, m = 10, k = 1) =>
    turn(
      x,
      y,
      z,
      Array.from({ length: 7 }, (_, i) => {
        const a = -half + (PI * i) / 6;
        return [h * sin(a), max(0.001, r * cos(a)), c, k * (0.9 + 0.16 * sin(a))];
      }),
      m,
    );
  function tube(c, r, points, steps = points.length * 3, m = 6, taper) {
    const curve = new T.CatmullRomCurve3(points.map((a) => new T.Vector3(...a)));
    const f = curve.computeFrenetFrames(steps, false),
      v = new T.Vector3();
    let prev;
    for (let i = 0; i <= steps; i++) {
      const q = curve.getPointAt(i / steps),
        s = bufs[kind].P.length / 3,
        R = r * (taper ? taper(i / steps) : 1);
      for (let j = 0; j < m; j++) {
        v.copy(f.normals[i])
          .multiplyScalar(cos((tau * j) / m))
          .addScaledVector(f.binormals[i], -sin((tau * j) / m));
        pt(c, q.x + v.x * R, q.y + v.y * R, q.z + v.z * R, v.x, v.y, v.z);
      }
      if (i) loop(prev, s, m);
      prev = s;
    }
  }
  function wire(c, r, points) {
    for (let i = 0; i < points.length; i++) {
      bead(c, ...points[i], r, r, 8);
      if (i) tube(c, r, [points[i - 1], points[i]], 1, 8);
    }
  }
  // Extrude a profile of [offset, height, colour, light] along a plan path
  // which returns [x, z, outward x, outward z].
  function sweep(path, cols, profile, closed = false) {
    let last;
    const cut = profile.flatMap(([o, y, c], i) =>
      i && profile[i - 1][2] !== c
        ? [
            [i - 1, c],
            [i, c],
          ]
        : [[i, c]],
    );
    for (let i = 0; i <= cols; i++) {
      const [x, z, nx, nz] = path(i / cols),
        row = [];
      for (const [j, c] of cut) {
        const [o, y, , k = 1] = profile[j],
          a = profile[max(0, j - 1)],
          b = profile[min(profile.length - 1, j + 1)];
        const du = b[1] - a[1],
          dv = a[0] - b[0],
          l = hypot(du, dv) || 1;
        row.push(pt(c, x + nx * o, y, z + nz * o, (nx * du) / l, dv / l, (nz * du) / l, k));
      }
      if (last) for (let j = 1; j < row.length; j++) quad(last[j - 1], row[j - 1], row[j], last[j]);
      last = row;
    }
    if (closed) {
      const [o, y, c, k = 1] = profile.at(-1),
        ring = Array.from({ length: cols }, (_, i) => {
          const [x, z, nx, nz] = path(i / cols);
          return [x + nx * o, z + nz * o];
        });
      let mx = 0,
        mz = 0;
      for (const [a, b] of ring) {
        mx += a / cols;
        mz += b / cols;
      }
      lid(c, mx, y, mz, ring, k);
    }
  }
  const blob =
    (X, Z, A, B, e = 2.8, ripple = 0) =>
    (u) => {
      const g = (t) => {
        const c = cos(t),
          s = sin(t),
          k = 1 + ripple * cos(5 * t + 0.6);
        return [X + A * k * sign(c) * abs(c) ** (2 / e), Z + B * k * sign(s) * abs(s) ** (2 / e)];
      };
      const t = tau * u + 0.0007,
        a = g(t - 0.004),
        b = g(t + 0.004),
        l = hypot(b[0] - a[0], b[1] - a[1]);
      return [...g(t), (b[1] - a[1]) / l, -(b[0] - a[0]) / l];
    };
  const puck = (c, X, Z, A, B, y, h, top = c, r = 0.03) =>
    sweep(
      blob(X, Z, A, B, 4),
      32,
      [
        [-0.012, y, c, 0.62],
        [0, y + 0.02, c, 0.85],
        [0, y + h - r, c],
        [-r * 0.3, y + h - r * 0.3, top, 1.08],
        [-r, y + h, top, 1.06],
      ],
      true,
    );
  // Plate in the XY plane, facing +Z.
  function plate(c, z, outline, k = 1) {
    const s = outline.map(([x, y]) => pt(c, x, y, z, 0, 0, 1, k));
    for (const t of T.ShapeUtils.triangulateShape(
      outline.map((a) => new T.Vector2(...a)),
      [],
    ))
      tri(s[t[0]], s[t[1]], s[t[2]]);
  }
  const oval = (rx, ry, m = 28) =>
    Array.from({ length: m }, (_, i) => [rx * cos((tau * i) / m), ry * sin((tau * i) / m)]);

  // --- Plan
  const mid = (map.width - 1) / 2,
    south = map.height - 0.5;
  const lift = map.warps.find((w) => w.to === "13.22").x;
  const down = map.warps.find((w) => w.to === "13.17").x,
    up = map.warps.find((w) => w.to === "13.19").x;
  const isles = [
    [2.5, 5],
    [14.5, 5],
  ];

  // --- Floor. A smooth field of distances to the furniture steers the
  // coloured shards, so rings pool around each fixture and run together.
  const box = (x, z, X, Z, A, B, r) => {
    const a = abs(x - X) - A + r,
      b = abs(z - Z) - B + r;
    return hypot(max(a, 0), max(b, 0)) + min(max(a, b), 0) - r;
  };
  const forms = (x, z) => [
    box(x, z, 8.5, 2, 2.98, 1.48, 0.7),
    ...isles.map(([a, b]) => box(x, z, a, b, 0.98, 1.46, 0.6)),
    box(x, z, lift, 0.4, 0.95, 0.75, 0.6),
    box(x, z, down, 0.3, 0.66, 0.62, 0.5),
    box(x, z, up, 0.3, 0.66, 0.62, 0.5),
    box(x, z, -0.2, 1, 0.6, 0.5, 0.3),
    box(x, z, 4, 1, 0.5, 0.42, 0.4),
  ];
  const pool = (x, z) => -0.2 * Math.log(forms(x, z).reduce((s, d) => s + exp(-d / 0.2), 0));
  function light(x, z) {
    const f = forms(x, z),
      d = max(0, min(...f, x + 0.75, 17.75 - x));
    const glow =
      exp(-sq((x - lift) / 1.1) - sq((z - 1.4) / 1.1)) +
      0.8 * exp(-sq((x - up) / 1) - sq((z - 1.3) / 1.1)) +
      0.5 * exp(-sq((x - down) / 1) - sq((z - 1.3) / 1.1));
    return 0.98 - 0.5 * exp(-5 * d) + 0.16 * glow + 0.04 * sin(x * 0.9 + z * 1.7);
  }
  matt(() =>
    skin(74, 28, (u, v) => [
      -0.75 + 18.5 * u,
      -0.014,
      0.5 + 7 * v,
      0xe6cba8,
      light(-0.75 + 18.5 * u, 0.5 + 7 * v) * 0.7,
    ]),
  );
  const quiet = [cream, milk, mix(cream, blush, 0.5), mix(milk, ice, 0.45), mix(milk, lemon, 0.22), milk];
  matt(() =>
    shards(
      18,
      map.height - 1,
      0.285,
      (u, v) => [-0.5 + 18 * u, 0, 0.5 + 7 * v],
      (a, b) => {
        const x = a - 0.5,
          z = b + 0.5;
        const desk = abs(x - 8.5) < 2.3 && z > 1.2 && z < 2.85;
        if (!desk && min(...forms(x, z).slice(0, 3)) < -0.32) return null;
        const d = pool(x, z),
          r = random(),
          k = light(x, z) * (desk ? 0.9 : 0.82) + jitter(0.03);
        let c = quiet[(r * 6) | 0];
        if (desk) c = r < 0.5 ? mix(aqua, cream, 0.55) : quiet[(r * 12 - 6) | 0];
        else if (d > 0.0 && d < 0.25) c = [teal, aqua, cobalt, aqua][(r * 4) | 0];
        else if (d >= 0.25 && d < 0.4) c = r < 0.35 ? sun : r < 0.6 ? mix(sun, lemon, 0.5) : lemon;
        else if (d >= 0.4 && d < 0.72)
          c = mix([aqua, mint, sky][(r * 3) | 0], cream, 0.3 + (0.6 * (d - 0.4)) / 0.32);
        else if (d >= 1.0 && d < 1.2) c = mix(r < 0.4 ? coral : peach, cream, 0.42);
        else if (d >= 1.2 && d < 1.3) c = mix(lemon, cream, 0.45);
        return [c, k];
      },
      { joint: 0.017, lift: 0.002, tilt: 0.03 },
    ),
  );
  // Cutaway plinth: dark heel, brass beads and a shard frieze.
  for (const [o, h, H, c] of [
    [0.07, -0.72, -0.52, night],
    [0.17, -0.52, -0.46, brass],
    [0.13, -0.46, -0.1, teal],
    [0.2, -0.1, -0.05, brass],
    [0.17, -0.05, 0.012, teal],
  ]) {
    const L = 9 + o;
    skin(48, 1, (u, v) => [mid - L + 2 * L * u, h + (H - h) * v, south + o, c, 0.72 + 0.3 * v]);
    skin(48, 1, (u, v) => [mid - L + 2 * L * u, H, south + o - (o + 0.02) * v, c, 0.9]);
    for (const s of sides)
      skin(1, 1, (u, v) => [mid + s * L, h + (H - h) * v, 0.2 + (south + o - 0.2) * u, c, 0.7 + 0.3 * v], [
        mid,
        -0.3,
        4,
      ]);
  }
  gloss(() =>
    shards(
      18.2,
      0.33,
      0.19,
      (u, v) => [mid - 9.1 + 18.2 * u, -0.445 + 0.33 * v, south + 0.135],
      (a, b) => {
        const w = 0.165 + 0.075 * sin(a * 2.4);
        return [
          abs(b - w) < 0.07
            ? random() < 0.5
              ? sun
              : coral
            : b < w
              ? [cobalt, navy, violet][(random() * 3) | 0]
              : [aqua, mint, milk][(random() * 3) | 0],
          0.95,
        ];
      },
    ),
  );
  finish("Broken-tile floor and frieze");

  // --- Serpentine parapets, one shard-clad bench back on either side.
  for (const s of sides) {
    const X = mid + s * 9.23,
      top = (z) => 0.5 + 0.1 * sin(z * 2.05 + s),
      bow = (z) => 0.045 * sin(z * 3.1 + s * 0.6);
    const face = (u, v, g = 0) => {
      // up the room face, over the lip, down the outside
      const z = 0.75 + 6.72 * u,
        a = PI * clamp((v - 0.36) / 0.28),
        H = top(z) - 0.12;
      const y = v < 0.36 ? (v / 0.36) * H : v > 0.64 ? ((1 - v) / 0.36) * H : H + (0.12 - g) * sin(a);
      return [
        X +
          bow(z) -
          s * (v < 0.36 ? 0.13 - g + 0.05 * sin((PI * v) / 0.36) : v > 0.64 ? g - 0.13 : (0.13 - g) * cos(a)),
        y,
        z,
      ];
    };
    const inside = [X, 0.12, 4];
    matt(() => skin(60, 16, (u, v) => [...face(u, v, 0.03), stone, 0.7], inside));
    gloss(() =>
      shards(
        6.72,
        1.3,
        0.15,
        (u, v) => face(u, v),
        (a, b) => {
          const t = a * 1.5 + b * 2.1 + s,
            r = random();
          return [
            r < 0.14
              ? milk
              : ramp(
                  [cobalt, sky, aqua, mint, lemon, sun, coral, lilac, violet, cobalt],
                  (((t % 9) + 9) % 9) / 9,
                ),
            0.94 + jitter(0.12),
          ];
        },
        { from: inside },
      ),
    );
    gloss(() => {
      for (const z of [0.75, 7.45]) {
        turn(
          X + bow(z),
          0,
          z,
          [
            [0, 0.23, navy],
            [0.1, 0.24, cobalt],
            [0.14, 0.21, sun],
            [0.5, 0.18, milk],
            [0.62, 0.2, aqua],
            [0.66, 0.1, sun],
          ],
          20,
        );
        bead(coral, X + bow(z), 0.79, z, 0.16, 0.16, 18);
      }
    });
  }
  finish("Serpentine mosaic parapets");

  // --- North wall with an undulating head, pierced by three soft arches.
  const face = 0.5,
    doors = [
      [lift, 0.8, 2.08],
      [down, 0.62, 2.0],
      [up, 0.62, 2.0],
    ];
  const crown = (x) => 2.86 + 0.13 * sin(x * 0.86 + 0.5) + 0.2 * exp(-sq((x - 8.5) / 2.1));
  const arch = (t, W, H) => [W * sin(half * t), H * (1 - abs(sin(half * t)) ** 3.1) ** 0.52];
  const wash = (x, y) => {
    // Contact shade under the coping and beside the raised pieces.
    let k = 1 - 0.42 * exp(-4.5 * max(0, crown(x) - 0.12 - y));
    const near = (X, Y, A, B) => {
      const d = hypot((x - X + 0.05) / A, (y - Y + 0.06) / B) - 1;
      k *= 1 - 0.34 * exp(-7 * max(0, d));
    };
    near(8.5, 1.86, 1.55, 1.45);
    for (const s of sides) near(8.5 + s * 2.27, 1.69, 0.95, 1);
    for (const [X, W, H] of doors) {
      near(X, 0.4, W + 0.28, H - 0.12);
      near(X, H + 0.42, 0.36, 0.36);
    }
    for (const [X, W] of doors) k += 0.16 * exp(-sq((x - X) / (W + 0.4)) - sq((y - 1.7) / 0.9));
    return k * (0.8 + 0.2 * step(0, 1.2, y)) + 0.025 * sin(9 * x + 4 * y) * cos(5 * y - 3 * x);
  };
  const plaster = (x, y) => mix(0xffd9a8, 0xfff0d0, 0.5 + 0.5 * sin(x * 0.7 + y * 0.8));
  let start = -0.8;
  still = true;
  for (const [X, W, H] of doors) {
    const a = start,
      b = X - W;
    skin(ceil((b - a) * 5), 14, (u, v) => {
      const x = a + (b - a) * u,
        y = crown(x) * v;
      return [x, y, face, plaster(x, y), wash(x, y)];
    });
    skin(44, 10, (u, v) => {
      const [q, h] = arch(2 * u - 1, W, H),
        x = X + q,
        y = h + (crown(x) - h) * v;
      return [x, y, face, plaster(x, y), wash(x, y)];
    });
    still = false;
    skin(
      44,
      2,
      (u, v) => {
        const [q, h] = arch(2 * u - 1, W, H);
        return [X + q, h, face - 0.42 * v, mix(peach, wine, v * 0.8), 0.86 - 0.35 * v];
      },
      [X, 9, 0],
    );
    still = true;
    start = X + W;
  }
  skin(6, 14, (u, v) => {
    const x = start + (17.8 - start) * u,
      y = crown(x) * v;
    return [x, y, face, plaster(x, y), wash(x, y)];
  });
  still = false;
  // Shard wainscot, its upper line rolling like surf.
  const surf = (x) => 0.82 + 0.11 * sin(x * 1.9) + 0.05 * sin(x * 4.3 + 1);
  const between = [
    [-0.8, lift - 1.08],
    [lift + 1.08, 5.3],
    [11.7, down - 0.88],
    [down + 0.88, up - 0.88],
    [up + 0.88, 17.8],
  ];
  gloss(() => {
    for (const [a, b] of between)
      if (b - a > 0.15) {
        shards(
          b - a,
          1,
          0.17,
          (u, v) => {
            const x = a + (b - a) * u;
            return [x, surf(x) * v, face + 0.012];
          },
          (q, v) => {
            const r = random();
            return [
              v > 0.88
                ? r < 0.6
                  ? sun
                  : lemon
                : r < 0.1
                  ? milk
                  : ramp([navy, cobalt, teal, aqua, mint], v + jitter(0.14)),
              0.98,
            ];
          },
        );
        tube(
          milk,
          0.034,
          Array.from({ length: 13 }, (_, i) => {
            const x = a + ((b - a) * i) / 12;
            return [x, surf(x) + 0.02, face + 0.03];
          }),
          24,
          7,
        );
      }
  });
  // Dragon-back coping of overlapping glazed scales.
  matt(() =>
    skin(
      120,
      8,
      (u, v) => {
        const x = -0.95 + 18.9 * u,
          a = PI * v;
        return [x, crown(x) + 0.2 * sin(a), 0.26 + 0.34 * cos(a), umber, 0.8];
      },
      [mid, 2, 0.26],
    ),
  );
  gloss(() => {
    const hue = (x) =>
      ramp(
        [violet, cobalt, teal, aqua, mint, sun, coral, sun, mint, aqua, teal, cobalt, violet],
        (x + 1) / 19,
      );
    for (let row = 0; row < 5; row++)
      for (let i = 0; i < 66; i++) {
        const w = 18.8 / 66,
          X = -0.9 + w * (i + 0.5 + (row % 2) * 0.5),
          a0 = 0.02 + row * 0.36,
          r = random(),
          c = r < 0.08 ? milk : mix(hue(X), r < 0.5 ? night : milk, 0.18 * random());
        skin(
          4,
          4,
          (u, v) => {
            const q = 2 * u - 1,
              a = a0 + 0.6 * (1 - v) - 0.1 * sq(q) * v,
              R = 0.36 + 0.045 * v * (1 - 0.5 * q * q);
            const x = X + q * w * 0.56 * (v < 0.55 ? 1 : sqrt(max(0, 1 - sq((v - 0.55) / 0.47)))),
              A = a0 + 0.62 * (1 - v);
            return [x, crown(x) + 0.02 + 0.62 * R * sin(A), 0.26 + R * cos(A), c, 0.74 + 0.36 * v];
          },
          [X, crown(X) - 0.3, 0.26],
        );
      }
    tube(
      milk,
      0.065,
      Array.from({ length: 40 }, (_, i) => {
        const x = -0.95 + (18.9 * i) / 39;
        return [x, crown(x) + 0.265, 0.22];
      }),
      120,
      9,
    );
    for (let i = 0; i < 19; i++) {
      const x = -0.5 + i,
        y = crown(x) + 0.33;
      turn(
        x,
        y - 0.03,
        0.22,
        [
          [0, 0.1, brass],
          [0.03, 0.075, brass],
        ],
        14,
      );
      bead([coral, sun, aqua, milk][i % 4], x, y + 0.07, 0.22, 0.095, 0.095, 14);
    }
  });
  finish("Rolling wall and dragon-back coping");

  // --- Mosaic portals. Each arch carries porcelain rolls and a floor disc.
  const glyph = {
    2: [
      [
        [-0.5, 0.55],
        [-0.15, 0.95],
        [0.3, 0.85],
        [0.42, 0.45],
        [-0.5, -0.9],
        [0.5, -0.9],
      ],
    ],
    3: [
      [
        [-0.5, 0.85],
        [0.42, 0.85],
        [-0.05, 0.15],
        [0.4, -0.1],
        [0.42, -0.6],
        [0, -0.92],
        [-0.5, -0.7],
      ],
    ],
    4: [
      [
        [0.22, -0.92],
        [0.22, 0.92],
        [-0.55, -0.35],
        [0.55, -0.35],
      ],
    ],
    F: [
      [
        [-0.35, -0.92],
        [-0.35, 0.9],
        [0.5, 0.9],
      ],
      [
        [-0.35, 0.05],
        [0.35, 0.05],
      ],
    ],
  };
  function disc(floorNo, y, z, r, c) {
    at(
      0,
      y,
      z,
      () =>
        gloss(() => {
          at(
            0,
            0,
            0,
            () =>
              turn(
                0,
                0,
                0,
                [
                  [0, r * 1.1, bronze],
                  [0.06, r * 1.16, brass],
                  [0.1, r * 1.1, gold],
                  [0.105, r, milk],
                  [0.13, r * 0.96, milk],
                  [0.135, r * 0.88, c],
                  [0.17, r * 0.6, c, 1.06],
                  [0.185, r * 0.2, c, 1.1],
                ],
                36,
              ),
            0,
            half,
          );
          for (const [i, g] of [floorNo, "F"].entries())
            for (const line of glyph[g])
              wire(
                milk,
                (0.036 * r) / 0.3,
                line.map(([a, b]) => [(a * 0.24 + (i ? 0.3 : -0.27) * 1) * r * 1.3, b * r * 0.46, 0.2]),
              );
        }),
      0,
      -0.32,
    );
  }
  function portal(X, W, H, a, b) {
    at(X, 0, 0, () => {
      gloss(() => {
        for (const [grow, r, z, c] of [
          [0.0, 0.05, 0.55, milk],
          [0.25, 0.06, 0.55, milk],
        ])
          tube(
            c,
            r,
            Array.from({ length: 37 }, (_, i) => {
              const [x, y] = arch(-1 + i / 18, W + grow, H + grow);
              return [x, y, z];
            }),
            110,
            9,
          );
        const span = 2 * H + 1.2;
        shards(
          span,
          0.25,
          0.13,
          (u, v) => {
            const [x, y] = arch(2 * u - 1, W + 0.25 * v, H + 0.25 * v);
            return [x, y, face + 0.05 + 0.035 * sin(PI * v)];
          },
          (q) => {
            const r = random();
            return [
              r < 0.16
                ? milk
                : sin(q * 5) > 0
                  ? r < 0.6
                    ? a
                    : mix(a, milk, 0.35)
                  : r < 0.6
                    ? b
                    : mix(b, milk, 0.3),
              1.02,
            ];
          },
        );
      });
      matt(() =>
        skin(60, 1, (u, v) => {
          const [x, y] = arch(2 * u - 1, W + 0.25 * v, H + 0.25 * v);
          return [x, y, face + 0.045, stone, 0.75];
        }),
      );
    });
  }
  portal(lift, 0.8, 2.08, cobalt, aqua);
  portal(down, 0.62, 2.0, cobalt, sky);
  portal(up, 0.62, 2.0, coral, sun);
  at(down, 0, 0, () => disc(2, 2.42, 0.66, 0.3, cobalt));
  at(up, 0, 0, () => disc(4, 2.42, 0.66, 0.3, red));
  at(lift, 0, 0, () => disc(3, 2.53, 0.66, 0.33, teal));

  // Lift: enamel leaves with a rising sun across the closed pair.
  at(lift, 0, 0, () => {
    skin(1, 1, (u, v) => [(u - 0.5) * 1.7, 0.004, 0.5 - 0.45 * v, brass, 0.8]);
    gloss(() => {
      const sunY = 0.62;
      for (const s of sides) {
        skin(8, 16, (u, v) => [s * (0.012 + 0.8 * u), 2.1 * v, 0.27, mix(red, coral, v), 0.9 + 0.14 * v]);
        for (let i = 0; i < 7; i++) {
          // tapered rays, cut to the leaf
          const a = (half * (i + 0.18)) / 7,
            b = (half * (i + 0.72)) / 7,
            R = 2.2;
          let w = [
            [0.36 * cos(a), 0.36 * sin(a)],
            [R * cos(a), R * sin(a)],
            [R * cos(b), R * sin(b)],
            [0.36 * cos(b), 0.36 * sin(b)],
          ];
          w = clip(clip(w, 1, 0, 0.81), 0, 1, 2.1 - sunY);
          if (w.length > 2)
            plate(
              i % 2 ? lemon : peach,
              0.276,
              w.map(([x, y]) => [s * x, y + sunY]),
              1.05,
            );
        }
        for (const [R, c, z] of [
          [0.33, milk, 0.279],
          [0.285, sun, 0.283],
        ])
          plate(
            c,
            z,
            Array.from({ length: 14 }, (_, i) => {
              const a = (half * i) / 13;
              return [s * R * cos(a), sunY + R * sin(a)];
            }).concat([[s * 0.012, sunY]]),
            1.05,
          );
        for (let j = 0; j < 4; j++)
          skin(20, 2, (u, v) => {
            const x = 0.012 + 0.8 * u,
              y = sunY - 0.155 * j;
            return [
              s * x,
              max(0, y - (j ? 0.035 * sin(x * 15.6 + j * 1.6) + 0.02 : 0) - 0.21 * v),
              0.274 + 0.007 * j,
              [aqua, teal, cobalt, navy][j],
              1.12 - 0.25 * v,
            ];
          });
        tube(
          gold,
          0.024,
          [
            [s * 0.09, 0.78, 0.33],
            [s * 0.115, 1.0, 0.36],
            [s * 0.09, 1.22, 0.33],
          ],
          8,
          8,
        );
        bead(brass, s * 0.09, 0.78, 0.32, 0.035, 0.035, 8);
        bead(brass, s * 0.09, 1.22, 0.32, 0.035, 0.035, 8);
      }
      tube(
        brass,
        0.02,
        Array.from({ length: 21 }, (_, i) => [
          0.35 * cos((PI * i) / 20),
          sunY + 0.35 * sin((PI * i) / 20),
          0.297,
        ]),
        30,
        6,
      );
      tube(
        brass,
        0.018,
        [
          [-0.8, sunY, 0.297],
          [0, sunY, 0.297],
          [0.8, sunY, 0.297],
        ],
        2,
        6,
      );
    });
    skin(1, 4, (u, v) => [(u - 0.5) * 0.018, 2.1 * v, 0.3, night, 0.8]);
    for (let i = 0; i < 4; i++)
      skin(1, 1, (u, v) => [(u - 0.5) * 1.5, 0.007, 0.47 - 0.05 * i - 0.018 * v, i % 2 ? bronze : gold, 1]);
    // Call plate on the right pier.
    at(1.17, 1.08, 0.56, () =>
      gloss(() => {
        at(0, -0.17, 0, () => puck(brass, 0, 0, 0.1, 0.03, 0, 0.36));
        bead(lamp, 0, 0.09, 0.04, 0.04, 0.04, 12);
        bead(red, 0, -0.05, 0.04, 0.036, 0.036, 12);
      }),
    );
  });
  // Two ceramic mushroom lamps mark the lift approach on the solid row.
  for (const s of sides)
    at(lift + s * 1.12, 0, 1.0, () =>
      gloss(() => {
        turn(
          0,
          0,
          0,
          [
            [0, 0.2, navy],
            [0.05, 0.22, cobalt],
            [0.1, 0.17, sun],
            [0.14, 0.1, milk],
            [0.5, 0.062, milk],
            [0.86, 0.075, mint],
            [0.9, 0.12, brass],
            [0.93, 0.1, lamp],
            [1.0, 0.2, lamp],
            [1.02, 0.3, coral, 0.9],
            [1.08, 0.3, coral],
            [1.18, 0.24, coral],
            [1.26, 0.12, peach],
            [1.28, 0.03, milk],
          ],
          24,
        );
        for (let i = 0; i < 7; i++) {
          const a = (tau * i) / 7 + 0.3;
          bead(milk, 0.235 * cos(a), 1.165, 0.235 * sin(a), 0.035, 0.026, 8);
        }
      }),
    );

  // Stairs. Painted tile risers; one flight climbs, the other sinks away.
  for (const [X, rise, cs] of [
    [down, -0.115, [cobalt, sky, milk]],
    [up, 0.17, [coral, sun, milk]],
  ])
    at(X, 0, 0, () => {
      const run = 0.27,
        W = 0.56;
      for (let i = 0; i < 9; i++) {
        const z = 0.5 - i * run,
          y0 = rise * i,
          y1 = rise * (i + 1),
          y = rise > 0 ? y1 : y1;
        skin(8, 2, (u, v) => [
          (2 * u - 1) * W,
          y,
          z + 0.03 - (run + 0.03) * v,
          rise > 0 ? mix(cream, stone, 0.25) : mix(ice, sky, 0.1 * i),
          (1 - 0.035 * i) * (1.04 - 0.12 * v),
        ]);
        gloss(() => {
          const lo = min(y0, y1),
            Z = rise > 0 ? z + 0.004 : z - run - 0.0;
          if (rise > 0) {
            skin(1, 1, (u, v) => [(2 * u - 1) * W, lo + 0.165 * v, Z, milk, 0.9]);
            for (let j = 0; j < 6; j++)
              at(-W + 0.187 * (j + 0.5), lo + 0.08, Z + 0.006, () => {
                plate(cs[(i + j) % 2], 0, oval(0.075, 0.066, 4));
                plate(cs[(i + j + 1) % 2], 0.004, oval(0.034, 0.03, 8));
                for (const q of sides)
                  plate(
                    navy,
                    0.004,
                    oval(0.016, 0.016, 6).map(([a, b]) => [a + q * 0.09, b + 0.06]),
                  );
              });
          }
          tube(
            rise > 0 ? gold : sun,
            0.017,
            [
              [-W, y + 0.004, z + 0.03],
              [0, y + 0.004, z + 0.03],
              [W, y + 0.004, z + 0.03],
            ],
            2,
            6,
          );
          for (let j = 0; j < 5; j++)
            at(
              (j - 2) * 0.21,
              y + 0.005,
              z - 0.11,
              () => plate(mix(cs[(i + j) % 3], cream, 0.25), 0, oval(0.07, 0.06, 4), 1 - 0.05 * i),
              0,
              -half,
            );
        });
      }
      // Curving well with a wash of light at the far end.
      for (const s of sides)
        skin(
          12,
          10,
          (u, v) => [
            s * (W + 0.03),
            -1.6 + 4.2 * v,
            0.1 - 2.3 * u,
            ramp(rise > 0 ? [wine, coral, peach] : [navy, cobalt, sky, ice], v * 0.8 + 0.1),
            1 - 0.3 * u,
          ],
          [s * 2, 1, -1],
        );
      skin(8, 10, (u, v) => [
        (2 * u - 1) * (W + 0.03),
        -1.6 + 4.2 * v,
        -2.0,
        ramp(rise > 0 ? [coral, peach, lemon] : [cobalt, sky, ice, lemon], v),
        rise > 0 ? 1.15 : 1.05,
      ]);
      for (const s of sides)
        gloss(() => {
          // Porcelain newel and a drooping rail, kept off the walkable tile.
          turn(
            s * 0.71,
            0,
            0.78,
            [
              [0, 0.13, navy],
              [0.05, 0.14, cs[0]],
              [0.09, 0.1, sun],
              [0.13, 0.065, milk],
              [0.45, 0.05, milk],
              [0.62, 0.07, cs[1]],
              [0.66, 0.1, brass],
              [0.69, 0.06, brass],
            ],
            18,
          );
          bead(cs[0], s * 0.71, 0.8, 0.78, 0.12, 0.12, 18);
          tube(
            brass,
            0.03,
            [
              [s * 0.71, 0.68, 0.78],
              [s * 0.6, 0.72, 0.52],
              [s * 0.52, 0.74 + rise * 1.2, 0.12],
              [s * 0.52, 0.78 + rise * 4, -0.7],
              [s * 0.52, 0.78 + rise * 7, -1.6],
            ],
            24,
            8,
          );
        });
      at(
        0,
        0.006,
        1.62,
        () =>
          matt(() => {
            // flush arrow glyph on the landing
            plate(rise > 0 ? coral : cobalt, 0, oval(0.36, 0.3, 32));
            plate(milk, 0.003, oval(0.315, 0.258, 32));
            plate(rise > 0 ? coral : cobalt, 0.006, oval(0.285, 0.23, 32));
            const d = sign(rise);
            for (const y of [-0.07, 0.05])
              plate(milk, 0.009, [
                [-0.14, y - 0.05 * d],
                [0, y + 0.07 * d],
                [0.14, y - 0.05 * d],
                [0.14, y + 0.0 * d],
                [0, y + 0.12 * d],
                [-0.14, y + 0.0 * d],
              ]);
          }),
        0,
        -half,
      );
    });
  finish("Lift and tiled stairs");

  // Faceted glazed bottles on the display stands.
  function orb(type, x, y, z, r, { yaw = 0 } = {}) {
    const glaze = [aqua, coral, lemon, violet, leaf, cobalt][type.length % 6];
    at(
      x,
      y,
      z,
      () =>
        gloss(() =>
          turn(
            0,
            0,
            0,
            [
              [-0.87, 0.52, glaze],
              [-0.28, 0.91, glaze],
              [0.31, 0.77, glaze],
              [0.56, 0.35, glaze],
              [0.78, 0.35, brass],
              [0.87, 0, brass],
            ],
            8,
          ),
        ),
      yaw,
      0,
      0,
      r,
    );
  }
  const cup = (x, y, z, r, c) =>
    gloss(() =>
      turn(
        x,
        y,
        z,
        [
          [0, r * 0.62, c, 0.8],
          [r * 0.12, r * 0.66, c],
          [r * 0.3, r * 0.3, c],
          [r * 0.5, r * 0.34, brass],
          [r * 0.72, r * 0.72, milk],
          [r * 0.8, r * 0.7, milk],
        ],
        16,
      ),
    );
  const seated = (type, x, y, z, r, c = milk, o = {}) => {
    cup(x, y, z, r, c);
    orb(type, x, y + r * 1.52, z, r, o);
  };

  // --- Display wall behind the clerks: a glazed rosette, set in a
  // sunburst of cut tile, between two lit kiln niches.
  const SX = 8.5,
    SY = 1.86;
  matt(() =>
    skin(48, 8, (u, v) => {
      const a = tau * u,
        R = 1.5 * v;
      return [SX + R * cos(a), SY + R * 0.93 * sin(a), face + 0.03, stone, 0.8];
    }),
  );
  gloss(() => {
    shards(
      tau * 1.1,
      0.68,
      0.115,
      (u, v) => {
        const a = tau * u,
          R = 0.84 + 0.66 * v;
        return [SX + R * cos(a), SY + R * 0.93 * sin(a), face + 0.06 + 0.05 * sin(PI * v)];
      },
      (q, b) => {
        const ray = Math.floor((q / 1.1 / tau) * 20) % 2,
          r = random();
        return [
          b > 0.56
            ? r < 0.6
              ? cobalt
              : navy
            : ray
              ? ramp([lemon, sun, coral], b / 0.5 + jitter(0.12))
              : ramp([milk, mint, aqua], b / 0.5 + jitter(0.12)),
          1.05,
        ];
      },
      { wrap: true },
    );
    for (const [R, r, c] of [
      [1.52, 0.055, milk],
      [0.83, 0.05, brass],
    ])
      tube(
        c,
        r,
        Array.from({ length: 49 }, (_, i) => {
          const a = (tau * i) / 48 + 0.01;
          return [SX + R * cos(a), SY + R * 0.93 * sin(a), face + 0.09];
        }),
        96,
        9,
      );
    at(
      SX,
      SY,
      face + 0.12,
      () =>
        turn(
          0,
          0,
          0,
          [
            [0, 0.79, brass],
            [0.14, 0.59, aqua],
            [0.33, 0.32, cobalt],
            [0.45, 0, mint],
          ],
          10,
        ),
      0,
      half,
    );
  });
  // Kiln niches with bowed porcelain shelves.
  for (const s of sides)
    at(SX + s * 2.27, 0, 0, () => {
      const W = 0.67,
        lo = 0.98,
        H = 1.42;
      const rim = (t, g = 0) => [(W + g) * cos(t) * (1 + 0.07 * sin(t)), lo + H / 2 + (H / 2 + g) * sin(t)];
      skin(14, 8, (u, v) => {
        const [x, y] = rim(PI * (1 + u));
        return [
          x * v,
          lo + H / 2 + (y - lo - H / 2) * v,
          face + 0.012,
          ramp([peach, coral, wine], v),
          1.22 - 0.55 * v,
        ];
      });
      gloss(() => {
        // Flute the upper half of the niche like a scallop shell. The folds
        // die away into the porcelain rim and the flat lower half.
        skin(54, 8, (u, v) => {
          const a = PI * u,
            flute = sin(9 * a) ** 2,
            [x, y] = rim(a);
          const glaze = s < 0 ? mix(navy, aqua, v) : mix(wine, coral, v);
          return [
            x * v,
            lo + H / 2 + (y - lo - H / 2) * v,
            face + 0.012 + 0.075 * sin(PI * v) * flute,
            v === 1 ? gold : glaze,
            0.62 + 0.46 * flute + 0.16 * v,
          ];
        });
        const line = (g) =>
          Array.from({ length: 41 }, (_, i) => {
            const [x, y] = rim((tau * i) / 40 + 0.013, g);
            return [x, y, face + 0.12];
          });
        tube(milk, 0.06, line(0.03), 80, 9);
        tube(brass, 0.026, line(0.1), 80, 7);
        shards(
          4.6,
          0.16,
          0.13,
          (u, v) => {
            const [x, y] = rim(tau * u, 0.1 + 0.16 * v);
            return [x, y, face + 0.05];
          },
          (q) => [
            random() < 0.2
              ? milk
              : s < 0
                ? random() < 0.5
                  ? aqua
                  : cobalt
                : random() < 0.5
                  ? coral
                  : violet,
            1.02,
          ],
          { wrap: true },
        );
        for (const [j, y] of [1.12, 1.6].entries()) {
          const w = j ? 0.66 : 0.6;
          skin(18, 3, (u, v) => [
            (2 * u - 1) * w,
            y,
            face + (0.36 - 0.1 * sq(2 * u - 1)) * v,
            milk,
            0.8 + 0.28 * v,
          ]);
          skin(18, 2, (u, v) => [
            (2 * u - 1) * w,
            y - 0.055 * v,
            face + (0.36 - 0.1 * sq(2 * u - 1)) + 0.012 * sin(PI * v),
            v === 0 ? gold : s < 0 ? teal : wine,
            1.05 - 0.2 * v,
          ]);
        }
      });
      if (s < 0) {
        // tonics in stoneware jars
        for (let i = 0; i < 3; i++)
          seated(["net", "dive", "nest"][i], (i - 1) * 0.36, 1.12, face + 0.17, 0.115, sun);
        for (let i = 0; i < 3; i++)
          seated(["premier", "luxury", "timer"][i], (i - 1) * 0.38, 1.6, face + 0.18, 0.125, coral);
      } else {
        for (let i = 0; i < 3; i++)
          seated(["repeat", "safari", "ultra"][i], (i - 1) * 0.36, 1.12, face + 0.17, 0.115, mint);
        for (let i = 0; i < 3; i++)
          seated(["great", "master", "poke"][i], (i - 1) * 0.38, 1.6, face + 0.18, 0.125, cobalt);
      }
    });
  // Low back bar: bowed, tiled, topped in porcelain with a few studio jars.
  const bar = (u) => {
    const x = 5.72 + 5.56 * u,
      d = 0.08 * cos(PI * (u - 0.5) * 2);
    return [x, 1.16 + d, 0, 1];
  };
  sweep(bar, 60, [
    [-0.02, 0, night, 0.7],
    [-0.02, 0.08, night],
  ]);
  matt(() =>
    sweep(bar, 60, [
      [-0.02, 0.08, stone, 0.7],
      [0.0, 0.62, stone],
    ]),
  );
  gloss(() => {
    shards(
      5.56,
      0.54,
      0.16,
      (u, v) => {
        const [x, z] = bar(u);
        return [x, 0.08 + 0.54 * v, z + 0.04 * sin(PI * v)];
      },
      (a, b) => {
        const r = random(),
          w = 0.27 + 0.11 * sin(a * 3.4);
        return [
          abs(b - w) < 0.06
            ? sun
            : r < 0.1
              ? milk
              : b < w
                ? [navy, cobalt, violet][(r * 3) | 0]
                : [aqua, mint, sky][(r * 3) | 0],
          0.95,
        ];
      },
    );
    sweep(bar, 60, [
      [0.03, 0.61, brass],
      [0.05, 0.63, gold],
      [0.045, 0.655, milk],
      [0.06, 0.69, milk],
      [0.03, 0.72, milk, 1.05],
      [-0.62, 0.72, milk, 0.82],
    ]);
  });
  function jar(x, y, z, s, c, d, m = 22) {
    gloss(() => {
      turn(
        x,
        y,
        z,
        [
          [0, 0.09 * s, d, 0.8],
          [0.02 * s, 0.11 * s, c],
          [0.12 * s, 0.185 * s, c],
          [0.17 * s, 0.19 * s, d],
          [0.19 * s, 0.19 * s, milk],
          [0.21 * s, 0.186 * s, c],
          [0.31 * s, 0.13 * s, c],
          [0.35 * s, 0.1 * s, d],
          [0.38 * s, 0.12 * s, milk],
          [0.4 * s, 0.115 * s, milk],
          [0.42 * s, 0.1 * s, d],
          [0.47 * s, 0.045 * s, d],
          [0.49 * s, 0.045 * s, brass],
          [0.53 * s, 0.04 * s, gold],
          [0.55 * s, 0.01, gold],
        ],
        m,
      );
      for (let i = 0; i < 8; i++) {
        const a = (tau * i) / 8;
        bead(
          i % 2 ? sun : coral,
          x + 0.186 * s * cos(a),
          y + 0.18 * s,
          z + 0.186 * s * sin(a),
          0.018 * s,
          0.022 * s,
          6,
        );
      }
    });
  }
  jar(6.05, 0.72, 0.98, 0.8, sky, navy);
  jar(6.5, 0.72, 0.93, 0.62, milk, cobalt);
  jar(10.95, 0.72, 0.98, 0.8, coral, wine);
  jar(10.5, 0.72, 0.93, 0.62, lemon, violet);
  jar(7.05, 0.72, 0.9, 0.55, mint, teal);
  jar(9.95, 0.72, 0.9, 0.55, lilac, violet);
  finish("Sunburst relief and kiln niches");

  // --- The counter: one swelling ribbon on x 6-11, z 1-3.
  function ribbon(u) {
    const L = 5.62,
      R = 11.38,
      z0 = 0.95,
      z1 = 3.4,
      r = 0.95;
    const legs = [z1 - r - z0, half * r, R - L - 2 * r, half * r, z1 - r - z0],
      total = legs.reduce((a, b) => a + b, 0);
    let s = clamp(u) * total;
    if (s <= legs[0]) return [L, z0 + s, -1, 0];
    s -= legs[0];
    if (s <= legs[1]) {
      const a = s / r;
      return [L + r - r * cos(a), z1 - r + r * sin(a), -cos(a), sin(a)];
    }
    s -= legs[1];
    if (s <= legs[2]) return [L + r + s, z1 + 0.055 * sin((PI * s) / legs[2]) ** 2, 0, 1];
    s -= legs[2];
    if (s <= legs[3]) {
      const a = s / r;
      return [R - r + r * sin(a), z1 - r + r * cos(a), sin(a), cos(a)];
    }
    return [R, z1 - r - (s - legs[3]), 1, 0];
  }
  const span = 2 * (1.5 + half * 0.95) + 3.86,
    belly = (v) => -0.1 + 0.1 * cos((v - 0.12) * 1.55);
  sweep(ribbon, 120, [
    [-0.2, 0, night, 0.6],
    [-0.16, 0.03, night],
    [-0.16, 0.1, night, 0.8],
  ]);
  matt(() =>
    sweep(
      ribbon,
      120,
      Array.from({ length: 9 }, (_, j) => [
        belly(j / 8) - 0.008,
        0.1 + (0.54 * j) / 8,
        stone,
        0.6 + 0.03 * j,
      ]),
    ),
  );
  gloss(() => {
    sweep(ribbon, 120, [
      [-0.17, 0.085, bronze],
      [-0.09, 0.09, brass],
      [-0.075, 0.11, gold],
      [-0.1, 0.125, brass],
    ]);
    shards(
      span,
      0.56,
      0.125,
      (u, v) => {
        const [x, z, a, b] = ribbon(u);
        return [x + a * belly(v), 0.1 + 0.54 * v, z + b * belly(v)];
      },
      (a, b) => {
        // Two rolling waves with a foam crest; suns ride in the troughs.
        const r = random(),
          t = a - span / 2,
          w = 0.24 + 0.13 * sin(t * 3.1),
          k = 0.13 + 0.06 * sin(t * 3.1 + 2);
        const q = Math.round(t / 2.027) * 2.027 + 1.52 * 0,
          disc = hypot(t - q - 0.0, (b - 0.4) * 1.1);
        if (disc < 0.09) return [red, 1.08];
        if (disc < 0.17) return [sun, 1.06];
        if (abs(b - w) < 0.045) return [milk, 1.04];
        return [
          b < k
            ? r < 0.5
              ? navy
              : cobalt
            : b < w
              ? r < 0.5
                ? cobalt
                : r < 0.8
                  ? teal
                  : sky
              : r < 0.12
                ? milk
                : r < 0.55
                  ? aqua
                  : r < 0.8
                    ? mint
                    : teal,
          1,
        ];
      },
      { from: [8.5, 0.3, 1.6], joint: 0.013 },
    );
    // Rolled porcelain top with a brass bead and a faint blue crackle.
    sweep(ribbon, 140, [
      [-0.06, 0.62, bronze],
      [0.03, 0.64, brass],
      [0.045, 0.665, gold],
      [0.03, 0.685, brass],
      [0.055, 0.7, milk, 0.86],
      [0.085, 0.735, milk],
      [0.075, 0.775, milk, 1.06],
      [0.04, 0.79, milk, 1.07],
    ]);
    matt(() =>
      skin(220, 14, (u, v) => {
        const [x, z, a, b] = ribbon(u),
          o = 0.04 - 0.76 * v,
          X = x + a * o,
          Z = z + b * o;
        const vein = exp(-sq(sin(X * 1.7 + Z * 2.6 + sin(X * 3.1 + Z) * 0.8) / 0.11)),
          cloud = 0.5 + 0.5 * sin(X * 2.3 - Z * 4 + sin(Z * 5));
        const porcelain = mix(mix(milk, cream, 0.65 * cloud), sky, 0.42 * vein);
        const tide = 0.5 + 0.5 * cos(12 * u * PI);
        return [
          X,
          0.79,
          Z,
          v === 0 ? gold : v <= 1 / 14 ? mix(cobalt, teal, tide) : v === 1 ? sky : porcelain,
          1,
        ];
      }),
    );
    sweep(ribbon, 120, [
      [-0.72, 0.79, cobalt],
      [-0.75, 0.77, cobalt],
      [-0.75, 0.72, navy],
      [-0.7, 0.7, chestnut, 0.8],
      [-0.7, 0, umber, 0.6],
    ]);
  });
  finish("Rolling mosaic counter");

  // --- Counter fittings.
  function bottle(x, y, z, s, c, cap = gold, mark) {
    at(
      x,
      y,
      z,
      () =>
        gloss(() => {
          turn(
            0,
            0,
            0,
            [
              [0, 0.075, c, 0.7],
              [0.015, 0.09, c, 0.9],
              [0.16, 0.092, c],
              [0.2, 0.075, mix(c, milk, 0.3)],
              [0.225, 0.04, c],
              [0.25, 0.04, milk],
              [0.255, 0.055, cap],
              [0.3, 0.055, cap],
              [0.315, 0.04, cap],
              [0.32, 0.004, cap],
            ],
            16,
          );
          skin(
            8,
            2,
            (u, v) => {
              const a = -0.95 + 1.9 * u;
              return [0.0945 * sin(a), 0.045 + 0.1 * v, 0.0945 * cos(a), milk, 1.05];
            },
            [0, 0.1, 0],
          );
          if (mark === "x")
            for (const q of sides)
              wire(c, 0.011, [
                [-0.03 * q, 0.066, 0.1],
                [0.03 * q, 0.124, 0.1],
              ]);
          else
            plate(
              c,
              0.099,
              oval(0.026, 0.032, 10).map(([a, b]) => [a, b + 0.094]),
            );
          skin(
            1,
            3,
            (u, v) => {
              const a = 0.98 + 0.16 * u;
              return [0.096 * sin(a), 0.03 + 0.14 * v, 0.096 * cos(a), glint];
            },
            [0, 0.1, 0],
          );
        }),
      0,
      0,
      0,
      s,
    );
  }
  // Glass is read from brass edges and thin, bright reflections.
  function vitrine(w, d, h, fill) {
    for (const s of sides)
      for (const t of sides) {
        tube(
          brass,
          0.017,
          [
            [(s * w) / 2, 0, (t * d) / 2],
            [(s * w) / 2, h, (t * d) / 2],
          ],
          1,
          7,
        );
        bead(gold, (s * w) / 2, h + 0.02, (t * d) / 2, 0.03, 0.03, 9);
      }
    for (const y of [0.012, h])
      wire(y > 0.1 ? gold : brass, 0.015, [
        [-w / 2, y, -d / 2],
        [w / 2, y, -d / 2],
        [w / 2, y, d / 2],
        [-w / 2, y, d / 2],
        [-w / 2, y, -d / 2],
      ]);
    gloss(() => {
      for (const [a, b] of [
        [0.1, 0.035],
        [0.17, 0.012],
      ]) {
        plate(
          glint,
          d / 2,
          [
            [-w / 2 + a, h * 0.3],
            [-w / 2 + a + b, h * 0.3],
            [-w / 2 + a + b + h * 0.35, h * 0.94],
            [-w / 2 + a + h * 0.35, h * 0.94],
          ],
          0.8,
        );
        at(
          0,
          h,
          0,
          () =>
            plate(
              glint,
              0,
              [
                [w * 0.5 - a - b - 0.2, -d / 2 + 0.03],
                [w * 0.5 - a - 0.2, -d / 2 + 0.03],
                [w * 0.5 - a, d * 0.5 - 0.04],
                [w * 0.5 - a - b, d * 0.5 - 0.04],
              ],
              0.8,
            ),
          0,
          -half,
        );
      }
    });
    fill();
  }
  for (const s of sides)
    at(8.5 + s * 2.52, 0.79, 2.02, () => {
      gloss(() => puck(s < 0 ? wine : navy, 0, 0, 0.27, 0.44, 0, 0.045, s < 0 ? red : cobalt));
      vitrine(0.5, 0.84, 0.36, () => {
        const set = s < 0 ? ["poke", "great", "ultra", "premier"] : ["dive", "net", "nest", "luxury"];
        for (let i = 0; i < 4; i++)
          orb(set[i], i % 2 ? 0.115 : -0.115, 0.15, i < 2 ? -0.18 : 0.2, 0.1, { yaw: jitter(0.25) });
      });
    });
  // Tonic tray for the left clerk; six vitamins from the live shelf list.
  at(7.72, 0.79, 2.98, () => {
    gloss(() => puck(teal, 0, 0, 0.5, 0.21, 0, 0.03, mint));
    [coral, sun, sky, lime, violet, red].forEach((c, i) =>
      bottle(-0.36 + 0.145 * i, 0.03, i % 2 ? 0.06 : -0.07, 0.92, c, i % 2 ? gold : milk),
    );
  });
  // Seven boosters for the right clerk, each with its painted cross.
  at(10.02, 0.79, 2.98, () => {
    gloss(() => puck(wine, 0, 0, 0.5, 0.21, 0, 0.03, peach));
    [red, cobalt, aqua, violet, sun, leaf, coral].forEach((c, i) =>
      bottle(-0.375 + 0.125 * i, 0.03, i % 2 ? 0.07 : -0.07, 0.86, c, milk, "x"),
    );
  });
  // Enamel till between the two stations.
  at(
    8.87,
    0.79,
    2.98,
    () =>
      gloss(() => {
        puck(brass, 0, 0, 0.28, 0.23, 0, 0.035);
        puck(coral, 0, -0.01, 0.25, 0.2, 0.035, 0.1, coral);
        skin(12, 8, (u, v) => [
          (2 * u - 1) * 0.235,
          0.13 + 0.2 * step(0, 1, v),
          0.18 - 0.24 * v,
          coral,
          0.95 + 0.12 * v,
        ]); // sloping keyboard
        for (const s of sides)
          skin(
            6,
            6,
            (u, v) => {
              const z = 0.18 - 0.36 * u,
                h = u < 0.67 ? 0.13 + 0.2 * step(0, 1, u * 1.5) : 0.33;
              return [s * 0.237, 0.1 + (h - 0.1) * v, z, red, 0.95];
            },
            [0, 0.2, 0],
          );
        for (let i = 0; i < 4; i++)
          for (let j = 0; j < 3; j++)
            turn(
              -0.13 + 0.087 * i,
              0.165 + 0.055 * j + 0.012,
              0.115 - 0.062 * j,
              [
                [0, 0.02, brass],
                [0.02, 0.027, milk],
                [0.03, 0.022, [milk, lemon, mint][j]],
              ],
              10,
            );
        at(
          0,
          0.33,
          -0.11,
          () => {
            turn(
              0,
              -0.235,
              0,
              [
                [0, 0.075, red],
                [0.02, 0.09, coral],
                [0.45, 0.09, coral],
                [0.47, 0.075, red],
              ],
              20,
            );
          },
          0,
          0,
          half,
        );
        at(
          0,
          0.33,
          -0.11,
          () =>
            turn(
              0,
              -0.235,
              0,
              [
                [0, 0.09, coral],
                [0.47, 0.09, coral],
              ],
              20,
            ),
          0,
          0,
          half,
        );
        at(
          0,
          0.345,
          -0.03,
          () => {
            plate(brass, 0.012, oval(0.155, 0.055, 24));
            plate(lamp, 0.016, oval(0.135, 0.04, 24));
            for (let i = 0; i < 3; i++)
              plate(
                night,
                0.02,
                oval(0.017, 0.024, 8).map(([a, b]) => [a - 0.06 + 0.06 * i, b]),
              );
          },
          0,
          -0.3,
        );
        tube(
          brass,
          0.014,
          [
            [0.25, 0.2, -0.02],
            [0.3, 0.26, 0],
            [0.31, 0.36, 0.03],
          ],
          6,
          7,
        );
        bead(cobalt, 0.312, 0.385, 0.034, 0.03, 0.034, 10);
        at(
          0,
          0.2,
          -0.215,
          () => {
            // customer face: a brass-rayed sun and a price flag
            plate(brass, 0.004, [
              [-0.19, -0.12],
              [0.19, -0.12],
              [0.19, 0.06],
              [-0.19, 0.06],
            ]);
            plate(cobalt, 0.008, [
              [-0.175, -0.105],
              [0.175, -0.105],
              [0.175, 0.045],
              [-0.175, 0.045],
            ]);
            for (let i = 0; i < 7; i++) {
              const a = (PI * (i + 0.5)) / 7;
              plate(
                i % 2 ? milk : gold,
                0.012,
                [
                  [0.05 * cos(a - 0.13), -0.1 + 0.05 * sin(a - 0.13)],
                  [0.05 * cos(a + 0.13), -0.1 + 0.05 * sin(a + 0.13)],
                  [0.15 * cos(a + 0.1), -0.1 + 0.14 * sin(a + 0.1)],
                  [0.15 * cos(a - 0.1), -0.1 + 0.14 * sin(a - 0.1)],
                ].map(([a, b]) => [-a, b]),
              );
            }
            plate(
              sun,
              0.014,
              oval(0.045, 0.045, 14).map(([a, b]) => [a, max(0, b) - 0.1]),
            );
          },
          PI,
        );
        turn(
          0,
          0.4,
          -0.11,
          [
            [0, 0.05, brass],
            [0.03, 0.03, gold],
            [0.09, 0.025, brass],
          ],
          12,
        );
        puck(milk, 0, -0.11, 0.13, 0.025, 0.48, 0.12);
        for (let i = 0; i < 3; i++)
          for (const q of sides)
            at(
              -0.07 + 0.07 * i,
              0.545,
              -0.11 + q * 0.027,
              () => plate(i === 1 ? red : navy, 0, oval(0.02, 0.03, 10)),
              q < 0 ? PI : 0,
            );
      }),
    PI,
  );
  // Bell and spare shells near each corner; low flowers on the bend.
  gloss(() => {
    for (const x of [6.72, 10.78])
      turn(
        x,
        0.79,
        2.93,
        [
          [0, 0.09, umber],
          [0.025, 0.09, umber],
          [0.03, 0.078, brass],
          [0.055, 0.074, gold],
          [0.08, 0.056, gold],
          [0.096, 0.025, brass],
          [0.1, 0.012, bronze],
          [0.115, 0.018, gold],
          [0.125, 0.006, gold],
        ],
        18,
      );
  });
  finish("Glass cases, till and tonic trays");

  // --- Planting.
  function foliage(x, y, z, s, count = 16, greens = [forest, leaf, 0x5fb84e, lime], up = 1) {
    for (let i = 0; i < count; i++) {
      const a = i * 2.4 + jitter(0.25),
        t = i / count,
        L = s * (0.95 - 0.4 * t + jitter(0.08)),
        H = s * up * (0.25 + 0.85 * t),
        W = s * (0.13 + 0.03 * random()),
        c = greens[i % 4];
      skin(2, 6, (u, v) => {
        const q = (u - 0.5) * 2,
          w = W * sin(PI * min(1, v * 0.93 + 0.07)) ** 0.8,
          d = L * v * (1 - 0.12 * v);
        return [
          x + d * cos(a) - q * w * sin(a),
          y + H * sin(v * 2.1) * 0.9 - abs(q) * w * 0.35,
          z + d * sin(a) + q * w * cos(a),
          c,
          (0.55 + 0.62 * v) * (u === 0.5 ? 1.18 : 0.95),
        ];
      });
    }
  }
  function bloom(x, y, z, s, c, core = sun) {
    for (let i = 0; i < 6; i++) {
      const a = (tau * i) / 6;
      skin(4, 3, (u, v) => {
        const q = (u - 0.5) * 2,
          w = 0.42 * s * sin(PI * min(1, 0.12 + v * 0.86)),
          d = s * v;
        return [
          x + d * cos(a) - q * w * sin(a),
          y + s * (0.42 * v * v + 0.12 * q * q),
          z + d * sin(a) + q * w * cos(a),
          c,
          0.78 + 0.36 * v,
        ];
      });
    }
    bead(core, x, y + 0.1 * s, z, 0.17 * s, 0.2 * s, 7);
  }
  // A squat pot, clad in shards like the rest of the room.
  function pot(x, z, s, a, b) {
    const prof = (v) => s * (0.2 + 0.14 * sin(PI * (0.12 + 0.7 * v)));
    matt(() => {
      turn(
        x,
        0,
        z,
        [
          [0, 0.24 * s, night],
          [0.05 * s, 0.25 * s, umber],
          [0.06 * s, 0.2 * s, umber],
        ],
        20,
      );
      turn(
        x,
        0.05 * s,
        z,
        Array.from({ length: 7 }, (_, i) => [(0.42 * s * i) / 6, prof(i / 6) - 0.008, stone, 0.7]),
        24,
      );
      turn(
        x,
        0.45 * s,
        z,
        [
          [0, 0.27 * s, umber, 0.6],
          [0.02, 0.25 * s, chestnut, 0.7],
        ],
        20,
      );
    });
    gloss(() => {
      shards(
        tau * 0.3 * s,
        0.42 * s,
        0.13,
        (u, v) => [x + prof(v) * cos(tau * u), 0.05 * s + 0.42 * s * v, z + prof(v) * sin(tau * u)],
        (q, h) => {
          const r = random(),
            w = 0.5 + 0.2 * sin((q / (0.3 * s)) * 3);
          return [r < 0.12 ? milk : h / (0.42 * s) > w ? a : r < 0.55 ? b : mix(b, milk, 0.3), 1];
        },
        { from: [x, 0.25 * s, z], wrap: true, joint: 0.013 },
      );
      tube(
        milk,
        0.034 * s,
        Array.from({ length: 25 }, (_, i) => [
          x + 0.285 * s * cos((tau * i) / 24),
          0.485 * s,
          z + 0.285 * s * sin((tau * i) / 24),
        ]),
        48,
        8,
      );
    });
  }
  pot(-0.08, 1.06, 1, sun, cobalt);
  foliage(-0.08, 0.46, 1.06, 0.72, 22);
  for (let i = 0; i < 6; i++)
    bloom(
      -0.08 + 0.32 * cos(i * 2.4),
      1.02 + 0.09 * (i % 3),
      1.06 + 0.3 * sin(i * 2.4),
      0.13,
      i % 2 ? coral : milk,
    );
  // Citrus standard on the solid tile between counter and stairs.
  pot(12.02, 1.02, 0.86, coral, aqua);
  tube(
    chestnut,
    0.04,
    [
      [12.02, 0.4, 1.02],
      [12.05, 0.8, 1.0],
      [12.0, 1.25, 1.02],
    ],
    8,
    8,
  );
  bead(forest, 12.01, 1.5, 1.02, 0.25, 0.27, 12, 0.7);
  for (let i = 0; i < 150; i++) {
    // overlapping leaves, each lifting off the crown
    const a = i * 2.4 + jitter(0.2),
      y = 1 - (2 * (i + 0.5)) / 150,
      q = sqrt(1 - y * y),
      c = [forest, leaf, 0x5fb84e, leaf, lime][i % 5];
    at(
      12.01 + 0.24 * q * cos(a),
      1.5 + 0.26 * y,
      1.02 + 0.24 * q * sin(a),
      () =>
        skin(2, 3, (u, v) => {
          const w = (u - 0.5) * 2,
            W = 0.062 * sin(PI * min(1, 0.15 + v * 0.85));
          return [
            w * W,
            0.035 + 0.05 * sin(PI * v) - abs(w) * 0.02,
            0.17 * v - 0.02,
            c,
            0.62 + 0.45 * v + 0.12 * y,
          ];
        }),
      half - a,
      Math.acos(clamp(y, -1, 1)) * 0.8 + 0.15,
      jitter(0.4),
    );
  }
  gloss(() => {
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4,
        y = 0.5 - i * 0.13;
      bead(
        i % 3 ? 0xff9a26 : sun,
        12.01 + 0.35 * sqrt(1 - y * y) * cos(a),
        1.5 + 0.38 * y,
        1.02 + 0.36 * sqrt(1 - y * y) * sin(a),
        0.068,
        0.068,
        12,
      );
    }
  });
  // Trough between the two stairs, on x 14-15.
  const trough = blob(14.5, 1.0, 0.62, 0.27, 3);
  matt(() =>
    sweep(
      trough,
      48,
      [
        [-0.05, 0, night],
        [-0.04, 0.07, night],
        [-0.01, 0.08, stone, 0.7],
        [-0.01, 0.42, stone, 0.7],
        [-0.07, 0.42, umber, 0.7],
      ],
      true,
    ),
  );
  gloss(() => {
    shards(
      2.9,
      0.33,
      0.13,
      (u, v) => {
        const [x, z, a, b] = trough(u);
        return [x + a * 0.02 * sin(PI * v), 0.08 + 0.33 * v, z + b * 0.02 * sin(PI * v)];
      },
      (a, b) => [
        random() < 0.12
          ? milk
          : b > 0.16 + 0.07 * sin(a * 6.5)
            ? random() < 0.6
              ? coral
              : sun
            : random() < 0.6
              ? violet
              : cobalt,
        1,
      ],
      { from: [14.5, 0.2, 1], wrap: true, joint: 0.013 },
    );
    sweep(trough, 60, [
      [0.0, 0.4, milk, 0.9],
      [0.035, 0.425, milk],
      [0.03, 0.455, milk, 1.05],
      [-0.05, 0.46, milk],
    ]);
  });
  for (const [i, x] of [-0.42, -0.14, 0.14, 0.42].entries()) {
    foliage(14.5 + x, 0.42, 1.0, 0.33, 12);
    for (let j = 0; j < 4; j++)
      bloom(
        14.5 + x + 0.15 * cos(j * 2.4 + i),
        0.72 + 0.06 * (j % 3),
        1.02 + 0.14 * sin(j * 2.4 + i),
        0.095,
        [lilac, coral, milk, sun][(i + j) % 4],
        (i + j) % 4 === 3 ? red : sun,
      );
  }
  pot(17.28, 1.04, 0.8, violet, sun);
  foliage(17.28, 0.38, 1.04, 0.5, 16);
  for (let i = 0; i < 4; i++)
    bloom(
      17.28 + 0.2 * cos(i * 2.4),
      0.82 + 0.06 * (i % 2),
      1.04 + 0.2 * sin(i * 2.4),
      0.11,
      i % 2 ? lilac : milk,
    );
  finish("Mosaic pots and citrus standard");

  // --- Capsule machine on (4,1): a porcelain column and a globe of balls.
  at(4.04, 0, 1.0, () => {
    gloss(() => {
      turn(
        0,
        0,
        0,
        [
          [0, 0.33, night],
          [0.05, 0.35, navy],
          [0.11, 0.31, brass],
          [0.15, 0.24, red],
          [0.24, 0.17, red],
          [0.52, 0.16, coral],
          [0.64, 0.24, red],
          [0.7, 0.31, brass],
          [0.74, 0.3, gold],
          [0.76, 0.24, wine],
        ],
        30,
        (t, i) => (i > 2 && i < 6 ? 1 + 0.03 * cos(10 * t) : 1),
      );
      at(
        0,
        0.44,
        0.17,
        () => {
          turn(
            0,
            0,
            0,
            [
              [0, 0.12, brass],
              [0.03, 0.12, gold],
              [0.035, 0.09, milk],
              [0.05, 0.08, milk],
            ],
            22,
          );
          at(0, 0.07, 0, () =>
            wire(brass, 0.019, [
              [-0.07, 0, -0.04],
              [0.07, 0, 0.04],
            ]),
          );
        },
        0,
        half,
      );
      at(0, 0.24, 0.24, () => puck(brass, 0, 0, 0.1, 0.07, -0.03, 0.1, umber));
    });
    // Packed in shells so the balls touch the glass on all sides.
    const types = [
      "poke",
      "great",
      "ultra",
      "premier",
      "net",
      "dive",
      "nest",
      "repeat",
      "timer",
      "luxury",
      "master",
      "safari",
    ];
    for (let i = 0; i < 34; i++) {
      const y = 1 - (2 * (i + 0.5)) / 34,
        a = i * 2.4,
        r = 0.265 * sqrt(1 - y * y);
      if (y < 0.62)
        orb(types[i % 12], r * cos(a), 1.08 + 0.265 * y, r * sin(a), 0.088, {
          yaw: jitter(1.2),
          pitch: -0.5 + jitter(0.6),
          m: 14,
        });
    }
    gloss(() => {
      for (let i = 0; i < 8; i++) {
        const a = (tau * i) / 8 + 0.2;
        tube(
          brass,
          0.011,
          Array.from({ length: 9 }, (_, j) => {
            const b = -1.12 + (2.3 * j) / 8;
            return [0.375 * cos(b) * cos(a), 1.09 + 0.375 * sin(b), 0.375 * cos(b) * sin(a)];
          }),
          12,
          5,
        );
      }
      skin(
        6,
        8,
        (u, v) => {
          const a = 2.0 + 0.24 * u,
            b = 0.1 + 0.75 * v;
          return [0.38 * cos(b) * cos(a), 1.09 + 0.38 * sin(b), 0.38 * cos(b) * sin(a), glint];
        },
        [0, 1.09, 0],
      );
      turn(
        0,
        1.41,
        0,
        [
          [0, 0.21, brass],
          [0.03, 0.2, gold],
          [0.04, 0.17, red],
          [0.1, 0.12, coral],
          [0.13, 0.05, brass],
        ],
        22,
      );
      bead(sun, 0, 1.58, 0, 0.055, 0.055, 12);
    });
  });
  finish("Capsule machine");

  // --- Selling islands: swelling mosaic hulls, porcelain decks, two tiers.
  function island(X, Z, wave, deck) {
    const hull = blob(X, Z, 0.93, 1.41, 2.9),
      swell = (v) => -0.13 + 0.12 * cos((v - 0.12) * 1.5);
    sweep(hull, 72, [
      [-0.26, 0, night, 0.6],
      [-0.22, 0.03, night],
      [-0.2, 0.11, night, 0.8],
    ]);
    matt(() =>
      sweep(
        hull,
        72,
        Array.from({ length: 7 }, (_, j) => [swell(j / 6) - 0.008, 0.1 + (0.4 * j) / 6, stone, 0.65]),
      ),
    );
    gloss(() => {
      sweep(hull, 90, [
        [-0.2, 0.09, bronze],
        [-0.13, 0.095, brass],
        [-0.115, 0.115, gold],
        [-0.14, 0.13, brass],
      ]);
      shards(
        7.6,
        0.42,
        0.125,
        (u, v) => {
          const [x, z, a, b] = hull(u);
          return [x + a * swell(v), 0.1 + 0.4 * v, z + b * swell(v)];
        },
        wave,
        { from: [X, 0.2, Z], wrap: true, joint: 0.013 },
      );
      sweep(
        hull,
        96,
        [
          [-0.08, 0.48, brass],
          [-0.0, 0.495, gold],
          [-0.01, 0.51, brass],
          [0.015, 0.52, milk, 0.88],
          [0.035, 0.55, milk],
          [0.025, 0.58, milk, 1.05],
          [-0.02, 0.595, milk, 1.06],
          [-0.05, 0.595, deck],
          [-0.09, 0.58, deck, 0.95],
        ],
        true,
      );
      // Raised second deck
      const tier = blob(X, Z - 0.06, 0.5, 0.88, 2.7);
      sweep(
        tier,
        64,
        [
          [0, 0.58, deck, 0.6],
          [0.0, 0.6, milk, 0.8],
          [0.0, 0.76, milk],
          [0.03, 0.775, brass],
          [0.04, 0.79, gold],
          [0.045, 0.81, milk],
          [0.03, 0.84, milk, 1.06],
          [-0.02, 0.85, milk, 1.06],
          [-0.04, 0.848, deck, 0.98],
        ],
        true,
      );
      for (let i = 0; i < 26; i++) {
        const [x, z, a, b] = tier((i + 0.5) / 26);
        bead(i % 2 ? sun : coral, x + a * 0.004, 0.69, z + b * 0.004, 0.032, 0.045, 8);
      }
    });
    matt(() => {
      // cloth inlays, so the glazed stock stays the brightest thing
      sweep(
        hull,
        72,
        [
          [-0.055, 0.592, deck, 0.8],
          [-0.07, 0.6, deck, 0.9],
        ],
        true,
      );
      sweep(
        blob(X, Z - 0.06, 0.5, 0.88, 2.7),
        56,
        [
          [-0.045, 0.847, deck, 0.8],
          [-0.06, 0.853, deck, 0.94],
        ],
        true,
      );
    });
    const spot = (u, o = 0.25) => {
      const [x, z, a, b] = hull(u);
      return [x - a * o, z - b * o, Math.atan2(a, b)];
    };
    return spot;
  }
  // West: the bottle collection, turned outward around a single grand piece.
  const west = island(
    2.5,
    5,
    (a, b) => {
      const r = random(),
        w = 0.2 + 0.09 * sin((a * tau * 5) / 7.6);
      return [
        abs(b - w) < 0.04
          ? milk
          : r < 0.1
            ? lemon
            : b < w
              ? r < 0.55
                ? wine
                : red
              : r < 0.5
                ? coral
                : r < 0.8
                  ? sun
                  : peach,
        1,
      ];
    },
    mix(teal, night, 0.55),
  );
  [
    "great",
    "ultra",
    "net",
    "dive",
    "poke",
    "repeat",
    "timer",
    "luxury",
    "premier",
    "nest",
    "safari",
    "master",
  ].forEach((t, i) => {
    const [x, z] = west((i + 0.5) / 12, 0.245);
    seated(t, x, 0.585, z, 0.135, [sun, milk, coral][i % 3], { yaw: clamp((x - 2.5) * 0.5, -0.5, 0.5) });
  });
  at(2.5, 0.85, 4.94, () => {
    gloss(() =>
      turn(
        0,
        0,
        0,
        [
          [0, 0.34, navy],
          [0.04, 0.36, cobalt],
          [0.07, 0.3, brass],
          [0.1, 0.17, milk],
          [0.2, 0.12, milk],
          [0.24, 0.2, brass],
          [0.27, 0.23, gold],
          [0.28, 0.2, brass],
        ],
        32,
      ),
    );
    orb("poke", 0, 0.55, 0, 0.33, { m: 40, pitch: -0.5 });
    gloss(() => {
      // cloche ribs, finial and a sweep of reflected light
      for (let i = 0; i < 6; i++) {
        const a = (tau * i) / 6 + 0.52;
        tube(
          brass,
          0.012,
          [
            [0.43 * cos(a), 0.03, 0.43 * sin(a)],
            [0.45 * cos(a), 0.42, 0.45 * sin(a)],
            [0.36 * cos(a), 0.8, 0.36 * sin(a)],
            [0.17 * cos(a), 0.98, 0.17 * sin(a)],
            [0, 1.02, 0],
          ],
          18,
          6,
        );
      }
      tube(
        gold,
        0.018,
        Array.from({ length: 33 }, (_, i) => [0.44 * cos((tau * i) / 32), 0.045, 0.44 * sin((tau * i) / 32)]),
        64,
        7,
      );
      // A petalled crown gathers the ribs above the display.
      turn(
        0,
        0.934,
        0,
        [
          [-0.008, 0.004, bronze],
          [0, 0.233, bronze],
          [0.028, 0.224, gold],
          [0.06, 0.16, teal],
          [0.078, 0.092, mint],
          [0.088, 0.066, brass],
          [0.096, 0.053, gold],
        ],
        24,
        (a, i) => (i < 4 ? 1 + 0.1 * cos(6 * a - 3.12) : 1),
      );
      bead(coral, 0, 1.06, 0, 0.062, 0.06, 12);
      skin(
        3,
        10,
        (u, v) => {
          const a = 2.25 + 0.14 * u,
            b = 0.2 + 0.85 * v;
          return [0.455 * cos(b) * cos(a), 0.38 + 0.6 * sin(b), 0.455 * cos(b) * sin(a), glint];
        },
        [0, 0.4, 0],
      );
    });
  });
  for (const z of [4.32, 5.56])
    for (const s of sides)
      if (z > 5 || s)
        seated(
          z > 5 ? (s > 0 ? "dive" : "ultra") : s > 0 ? "nest" : "great",
          2.5 + s * 0.23,
          0.85,
          z,
          0.11,
          s > 0 ? coral : cobalt,
        );
  finish("Glazed bottle island");

  // East: training counter. Tonics outside, a long glass case at the heart.
  const east = island(
    14.5,
    5,
    (a, b) => {
      const r = random(),
        w = 0.2 + 0.09 * sin((a * tau * 5) / 7.6 + 1);
      return [
        abs(b - w) < 0.04
          ? sun
          : r < 0.1
            ? milk
            : b < w
              ? r < 0.55
                ? navy
                : violet
              : r < 0.5
                ? aqua
                : r < 0.8
                  ? mint
                  : sky,
        1,
      ];
    },
    mix(cobalt, night, 0.58),
  );
  const dyes = [coral, sun, sky, lime, violet, red, aqua, cobalt];
  for (let i = 0; i < 14; i++) {
    const [x, z, a] = east((i + 0.5) / 14, 0.24);
    if (i % 2)
      at(
        x,
        0.585,
        z,
        () => {
          gloss(() =>
            turn(
              0,
              0,
              0,
              [
                [0, 0.12, milk],
                [0.03, 0.12, milk],
                [0.035, 0.1, sun],
              ],
              18,
            ),
          );
          bottle(0, 0.035, 0, 1.35, dyes[(i >> 1) % 8], gold);
        },
        clamp(sin(a) * 0.5, -0.5, 0.5),
      );
    else
      at(x, 0.585, z, () => {
        // three crossed boosters in a dish
        gloss(() =>
          turn(
            0,
            0,
            0,
            [
              [0, 0.1, navy],
              [0.02, 0.15, cobalt],
              [0.05, 0.17, milk],
              [0.045, 0.14, sky],
            ],
            20,
          ),
        );
        for (let j = 0; j < 3; j++)
          bottle(
            0.075 * cos((j * tau) / 3 + 0.5),
            0.045,
            0.075 * sin((j * tau) / 3 + 0.5),
            0.66,
            dyes[(i + j * 3) % 8],
            milk,
            "x",
          );
      });
  }
  at(14.5, 0.85, 4.94, () => {
    vitrine(0.82, 1.36, 0.42, () => {
      matt(() => puck(wine, 0, 0, 0.38, 0.64, -0.005, 0.03, 0x9e2f52));
      // Trainer's belt, coiled, with four shrunken balls in its clips.
      const coil = (t) => [0.25 * cos(t), 0.09, -0.33 + 0.2 * sin(t)];
      for (const y of [0.05, 0.13])
        tube(
          chestnut,
          0.017,
          Array.from({ length: 33 }, (_, i) => {
            const [a, , c] = coil((tau * i) / 32);
            return [a, y, c];
          }),
          48,
          6,
        );
      skin(
        48,
        1,
        (u, v) => {
          const [a, , c] = coil(tau * u);
          return [a, 0.05 + 0.08 * v, c, honey, 0.95];
        },
        [0, 0.09, -0.33],
      );
      for (let i = 0; i < 4; i++) {
        const t = 0.45 + i * 0.75,
          [a, , c] = coil(t);
        orb(["poke", "great", "ultra", "net"][i], a * 1.12, 0.12, -0.33 + (c + 0.33) * 1.2, 0.06, {
          yaw: half - t,
          m: 12,
          pitch: -0.3,
        });
      }
      // Ceramic hand weights and a silver-blue whistle.
      gloss(() => {
        for (const [z, c] of [
          [0.12, cobalt],
          [0.3, coral],
        ])
          at(
            -0.13,
            0.1,
            z,
            () => {
              turn(
                0,
                -0.17,
                0,
                [
                  [0, 0.05, c],
                  [0.02, 0.078, c],
                  [0.09, 0.078, c],
                  [0.11, 0.05, c],
                  [0.115, 0.026, gold],
                  [0.225, 0.026, gold],
                  [0.23, 0.05, c],
                  [0.25, 0.078, c],
                  [0.32, 0.078, c],
                  [0.34, 0.05, c],
                ],
                18,
              );
            },
            0,
            0,
            half,
          );
        at(
          0.22,
          0.09,
          0.22,
          () => {
            turn(
              0,
              -0.035,
              0,
              [
                [0, 0.06, sky],
                [0.01, 0.07, sky],
                [0.06, 0.07, sky],
                [0.07, 0.06, sky],
              ],
              18,
            );
            wire(sky, 0.022, [
              [0, 0.02, 0.06],
              [-0.12, 0.02, 0.065],
            ]);
          },
          0.3,
          half,
        );
        tube(
          red,
          0.01,
          [
            [0.24, 0.06, 0.17],
            [0.3, 0.05, 0.02],
            [0.12, 0.05, -0.02],
            [0.05, 0.05, 0.08],
            [0.18, 0.05, 0.12],
            [0.24, 0.06, 0.17],
          ],
          24,
          5,
        );
        turn(
          0.2,
          0.026,
          0.48,
          [
            [0, 0.075, brass],
            [0.02, 0.09, gold],
            [0.05, 0.09, brass],
            [0.055, 0.075, milk],
          ],
          22,
        );
        at(
          0.2,
          0.085,
          0.48,
          () => {
            plate(red, 0, [
              [-0.01, 0],
              [0, 0.055],
              [0.01, 0],
            ]);
            plate(navy, 0, [
              [-0.01, 0],
              [0, -0.055],
              [0.01, 0],
            ]);
          },
          0.4,
          -half,
        );
        for (let i = 0; i < 4; i++)
          bead([sun, aqua, coral, violet][i], -0.24 + 0.09 * i, 0.06, 0.5, 0.034, 0.034, 9);
      });
    });
  });
  // Enamel pennant signs identify each island from across the floor.
  function flag(X, Z, c, draw) {
    at(X, 0.58, Z, () =>
      gloss(() => {
        turn(
          0,
          0,
          0,
          [
            [0, 0.09, navy],
            [0.03, 0.08, brass],
            [0.05, 0.02, brass],
            [0.36, 0.018, gold],
            [0.38, 0.03, gold],
          ],
          12,
        );
        at(
          0,
          0.54,
          0,
          () => {
            at(
              0,
              0,
              0,
              () =>
                turn(
                  0,
                  -0.03,
                  0,
                  [
                    [0, 0.19, bronze],
                    [0.02, 0.205, brass],
                    [0.045, 0.2, gold],
                    [0.05, 0.18, milk],
                    [0.06, 0.165, c],
                    [0.075, 0.12, c],
                  ],
                  28,
                ),
              0,
              half,
            );
            at(0, 0, 0.05, draw);
          },
          0,
          -0.4,
        );
      }),
    );
  }
  flag(3.0, 4.08, cobalt, () => orb("premier", 0, 0, 0.0, 0.085, { pitch: 0, m: 16 }));
  flag(15.0, 4.08, red, () => {
    for (const q of sides)
      wire(milk, 0.02, [
        [-0.07 * q, -0.07, 0.0],
        [0.07 * q, 0.07, 0.0],
      ]);
  });
  finish("Training island and glass case");
}
