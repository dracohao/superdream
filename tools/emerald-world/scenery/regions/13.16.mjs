// Fanlight Hall, ground floor. An original department-store lobby: a curved
// glass apse lights a prize desk, and its ginkgo-fan tracery is thrown across
// a radial terrazzo floor. Only walkability, warps and event positions come
// from the map; every form, colour and motif here is authored for this room.
export const name = "Fanlight Hall 1F";
export const indoor = true;
// Two desk attendants, two shoppers, a visitor and a companion. All stay live.
export const actors = { 1: 4, 2: 4, 3: 7, 4: 1, 5: 2, 6: 0 };

export default function fanlightHall({ T, root, map, random }) {
  const { PI, sin, cos, abs, min, max, hypot, exp, atan2, floor, ceil } = Math;
  const half = PI / 2,
    tau = 2 * PI,
    sides = [-1, 1];
  const night = 0x1d1730,
    grape = 0x43234f,
    plum = 0x6b3166,
    orchid = 0xa9568f;
  const blush = 0xf6cdb6,
    rose = 0xe98f86,
    coral = 0xf4694e,
    berry = 0xb42c50;
  const cream = 0xffefd2,
    milk = 0xfffaea,
    straw = 0xf7d79c;
  const pine = 0x17483f,
    leaf = 0x2f8a5b,
    celadon = 0x79bf9f,
    mist = 0xbfe5cd;
  const lime = 0xa9cf4b,
    teal = 0x1c7f86,
    sky = 0x5cc3dc,
    ink = 0x243356;
  const walnut = 0x5d2f2c,
    cherry = 0x964632,
    honey = 0xd98a43;
  const bronze = 0xa8652a,
    brass = 0xf0a632,
    gold = 0xffd36a;
  const metal = new Set([bronze, brass, gold]);
  const tint = (c, k) => new T.Color(c).multiplyScalar(k);
  const mix = (a, b, t) => new T.Color(a).lerp(new T.Color(b), t);
  const glow = tint(0xffe3a0, 1.9),
    pale = tint(0xeafff0, 1.65),
    noon = tint(0xfff3cc, 1.75);
  const sq = (x) => x * x,
    jitter = (r) => (2 * random() - 1) * r;
  const clamp = (x, a = 0, b = 1) => min(b, max(a, x));

  // --- Drawing kit: local frames baked into one indexed mesh per section.
  let frame = new T.Matrix4(),
    P = [],
    N = [],
    C = [],
    F = [];
  const p = new T.Vector3(),
    n = new T.Vector3(),
    paint = new T.Color();
  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 });
  function at(x, y, z, draw, yaw = 0, pitch = 0, roll = 0, scale = 1) {
    const parent = frame;
    frame = new T.Matrix4()
      .makeRotationFromEuler(new T.Euler(pitch, yaw, roll, "YXZ"))
      .scale(new T.Vector3(scale, scale, scale))
      .setPosition(x, y, z)
      .premultiply(parent);
    draw();
    frame = parent;
  }
  function pt(c, x, y, z, nx, ny, nz, k = 1) {
    p.set(x, y, z).applyMatrix4(frame);
    n.set(nx, ny, nz).transformDirection(frame);
    paint.set(c);
    // Metals carry a soft baked reflection band.
    if (metal.has(c)) k *= 0.8 + 0.62 * max(0, cos(5 * n.y + 3 * n.x - 1.2)) ** 6;
    k *= 0.93 + 0.07 * n.y + 0.04 * n.z;
    P.push(p.x, p.y, p.z);
    N.push(n.x, n.y, n.z);
    C.push(paint.r * k, paint.g * k, paint.b * (0.15 + 0.85 * k));
    return P.length / 3 - 1;
  }
  const quad = (a, b, c, d) => F.push(a, b, c, a, c, d);
  function finish(label) {
    const g = new T.BufferGeometry();
    for (const [key, a] of [
      ["position", P],
      ["normal", N],
      ["color", C],
    ])
      g.setAttribute(key, new T.Float32BufferAttribute(a, 3));
    g.setIndex(F);
    const m = new T.Mesh(g, material);
    m.name = label;
    m.castShadow = m.receiveShadow = true;
    root.add(m);
    P = [];
    N = [];
    C = [];
    F = [];
  }
  // Parametric surface; sample returns [x,y,z,color,light]. Smooth normals.
  function skin(cols, rows, sample, flip = false) {
    const s = [],
      e = 1e-3,
      base = P.length / 3;
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++) {
        const u = i / cols,
          v = j / rows,
          q = sample(u, v);
        const a = sample(min(1, u + e), v),
          b = sample(max(0, u - e), v);
        const c = sample(u, min(1, v + e)),
          d = sample(u, max(0, v - e));
        const ux = a[0] - b[0],
          uy = a[1] - b[1],
          uz = a[2] - b[2];
        const vx = c[0] - d[0],
          vy = c[1] - d[1],
          vz = c[2] - d[2];
        let nx = uy * vz - uz * vy,
          ny = uz * vx - ux * vz,
          nz = ux * vy - uy * vx;
        const l = hypot(nx, ny, nz) || 1,
          f = flip ? -1 / l : 1 / l;
        s.push(pt(q[3], q[0], q[1], q[2], nx * f || 0, ny * f || (l === 1 ? 1 : 0), nz * f || 0, q[4] ?? 1));
      }
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < cols; i++) {
        const a = base + j * (cols + 1) + i,
          b = a + 1,
          c = b + cols + 1,
          d = a + cols + 1;
        flip ? quad(a, d, c, b) : quad(a, b, c, d);
      }
  }
  function loop(a, b, m) {
    for (let j = 0; j < m; j++) {
      const k = (j + 1) % m;
      quad(a + j, b + j, b + k, a + k);
    }
  }
  // Turned profile, rows of [height, radius, colour, light].
  function turn(x, y, z, rows, m = 14, wobble) {
    let prev;
    for (const [i, [h, r, c, k = 1]] of rows.entries()) {
      const a = rows[max(0, i - 1)],
        b = rows[min(rows.length - 1, i + 1)],
        s = P.length / 3;
      for (let j = 0; j < m; j++) {
        const t = (tau * j) / m,
          R = r * (wobble ? wobble(t, i) : 1);
        pt(
          c,
          x + R * cos(t),
          y + h,
          z + R * sin(t),
          cos(t) * (b[0] - a[0] + 1e-5),
          a[1] - b[1],
          sin(t) * (b[0] - a[0] + 1e-5),
          k,
        );
      }
      if (i) loop(prev, s, m);
      prev = s;
    }
    const [h, r, c, k = 1] = rows.at(-1);
    if (r < 0.004) return;
    const o = pt(c, x, y + h, z, 0, 1, 0, k * 1.04),
      s = P.length / 3;
    for (let j = 0; j < m; j++)
      pt(c, x + r * cos((tau * j) / m), y + h, z + r * sin((tau * j) / m), 0, 1, 0, k * 1.04);
    for (let j = 0; j < m; j++) F.push(o, s + ((j + 1) % m), s + j);
  }
  const ball = (c, x, y, z, r, h = r, m = 10, k = 1) =>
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
  // Rounded, bevelled block. y is its foot.
  function block(c, x, y, z, w, h, d, r = 0.04, top = c) {
    r = min(r, w * 0.49, d * 0.49);
    const b = min(0.03, r * 0.6, h * 0.4),
      steps = r > 0.12 ? 6 : r > 0.05 ? 3 : 1,
      m = 4 * (steps + 1);
    let prev;
    for (const [dy, i, up, k, q] of [
      [0, 0, 0, 0.62, c],
      [h - b, 0, 0.15, 0.98, c],
      [h, b, 1, 1.06, top],
    ]) {
      const s = P.length / 3;
      for (let e = 0; e < 4; e++)
        for (let j = 0; j <= steps; j++) {
          const a = (e + j / steps) * half,
            u = cos(a),
            v = sin(a);
          pt(
            q,
            x + (e === 0 || e === 3 ? 1 : -1) * (w / 2 - r) + u * (r - i),
            y + dy,
            z + (e < 2 ? 1 : -1) * (d / 2 - r) + v * (r - i),
            u * (1 - up),
            up,
            v * (1 - up),
            k,
          );
        }
      if (prev !== undefined) loop(prev, s, m);
      prev = s;
    }
    const o = pt(top, x, y + h, z, 0, 1, 0, 1.06);
    for (let j = 0; j < m; j++) F.push(o, prev + ((j + 1) % m), prev + j);
  }
  function tube(c, r, points, steps = points.length * 3, m = 6, taper) {
    const curve = new T.CatmullRomCurve3(points.map((a) => new T.Vector3(...a)));
    const f = curve.computeFrenetFrames(steps, false),
      v = new T.Vector3();
    let prev;
    for (let i = 0; i <= steps; i++) {
      const q = curve.getPointAt(i / steps),
        s = P.length / 3,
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
  // Flat facing plate in the local XY plane, from an outline.
  function plate(c, z, outline, k = 1) {
    const s = P.length / 3;
    for (const [x, y] of outline) pt(c, x, y, z, 0, 0, 1, k);
    for (const [a, b, d] of T.ShapeUtils.triangulateShape(
      outline.map((a) => new T.Vector2(...a)),
      [],
    ))
      T.ShapeUtils.area([outline[a], outline[b], outline[d]].map(([x, y]) => ({ x, y }))) > 0
        ? F.push(s + a, s + b, s + d)
        : F.push(s + a, s + d, s + b);
  }
  const ring = (c, x, y, z, r, R, a = 0, b = tau, m = 28, k = 1) =>
    skin(
      m,
      1,
      (u, v) => {
        const t = a + (b - a) * u,
          q = r + (R - r) * v;
        return [x + q * cos(t), y + q * sin(t), z, c, k];
      },
      true,
    );
  // The house motif: a notched ginkgo leaf, veined, pointing up from its stem.
  function ginkgo(c, vein, x, y, z, s, roll = 0) {
    at(
      x,
      y,
      z,
      () => {
        skin(
          14,
          3,
          (u, v) => {
            const t = (u - 0.5) * 2.25,
              R = s * (1 - 0.2 * exp(-sq(t / 0.12)) + 0.03 * cos(t * 17));
            return [
              sin(t) * R * v,
              cos(t) * R * v,
              0.012 * s * sin(PI * v),
              c,
              (0.72 + 0.42 * v) * (1 + 0.08 * cos(t * 26)),
            ];
          },
          false,
        );
        for (const t of [-0.88, -0.55, -0.24, 0.24, 0.55, 0.88]) {
          const u = sin(t),
            v = cos(t),
            w = 0.016 * s;
          plate(vein, 0.022 * s, [
            [-v * w, u * w],
            [u * s * 0.86 - v * w * 0.3, v * s * 0.86 + u * w * 0.3],
            [u * s * 0.86 + v * w * 0.3, v * s * 0.86 - u * w * 0.3],
            [v * w, -u * w],
          ]);
        }
        plate(vein, 0.02 * s, [
          [-0.03 * s, 0.05 * s],
          [-0.045 * s, -0.42 * s],
          [0.02 * s, -0.44 * s],
          [0.03 * s, 0.05 * s],
        ]);
      },
      0,
      0,
      roll,
    );
  }

  // --- Plan
  const mid = (map.width - 1) / 2,
    south = map.height - 0.5;
  const lift = map.warps.find((w) => w.to === "13.22").x;
  const stair = map.warps.find((w) => w.to === "13.17").x;
  const exits = map.warps.filter((w) => w.to === "0.5").map((w) => w.x);
  const door = exits.reduce((a, b) => a + b, 0) / exits.length;
  const apseX = mid,
    apseZ = 0.5,
    apseW = 3.25,
    apseD = 2.05;
  const apse = (t, inset = 0) => [apseX - (apseW - inset) * cos(t), apseZ - (apseD - inset) * sin(t)];

  // --- Floor. Terrazzo laid in rings about the apse. Contact shade, the
  // fanned window light and the brass dividers are all baked in map space.
  const solids = [];
  for (let z = 1; z < map.height; z++)
    for (let x = 0; x < map.width; x++) if (map.solid(x, z)) solids.push([x, z]);
  function light(x, z) {
    let d = 3;
    for (const [u, v] of solids) d = min(d, hypot(max(0, abs(x - u) - 0.42), max(0, abs(z - v) - 0.42)));
    const r = hypot(x - apseX, (z - 0.2) * 1.02),
      a = atan2(z - 0.2, x - apseX);
    const wedge = (a / PI) * 7,
      edge = abs(wedge - Math.round(wedge));
    const beam = clamp((edge - 0.05) / 0.07) * exp(-sq(sq((r - 4.7) / 2.35))) * clamp((sin(a) - 0.16) * 3);
    const lamps =
      exp(-sq((x - lift) / 1.3) - sq((z - 1.6) / 1.2)) + exp(-sq((x - stair) / 1.2) - sq((z - 1.4) / 1.3));
    const entry = exp(-sq((x - door) / 1.7) - sq((z - 7.6) / 1.1));
    return [
      0.83 - 0.42 * exp(-4.2 * d) + 0.36 * beam + 0.22 * lamps + 0.3 * entry,
      clamp(0.34 * beam + 0.35 * lamps + 0.35 * entry),
    ];
  }
  const lit = (c, x, z, k = 1) => {
    const [l, w] = light(x, z);
    const q = new T.Color(c).multiplyScalar(l * k);
    q.r *= 1 + 0.1 * w;
    q.b *= 1 - 0.3 * w;
    return q;
  };
  function clip(poly, axis, limit, sign) {
    const out = [];
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i],
        b = poly[(i + 1) % poly.length];
      const u = sign * (a[axis] - limit),
        v = sign * (b[axis] - limit);
      if (u <= 0) out.push(a);
      if ((u < 0 && v > 0) || (u > 0 && v < 0)) {
        const t = u / (u - v);
        out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
      }
    }
    return out;
  }
  function sector(c, r, R, a, b, y, k = 1) {
    const nr = max(1, ceil((R - r) / 0.2)),
      na = max(1, ceil(((b - a) * R) / 0.2));
    for (let i = 0; i < nr; i++)
      for (let j = 0; j < na; j++) {
        const r0 = r + ((R - r) * i) / nr,
          r1 = r + ((R - r) * (i + 1)) / nr,
          a0 = a + ((b - a) * j) / na,
          a1 = a + ((b - a) * (j + 1)) / na;
        let q = [
          [r0, a0],
          [r1, a0],
          [r1, a1],
          [r0, a1],
        ].map(([s, t]) => [apseX + s * cos(t), apseZ + s * sin(t)]);
        if (q.every(([x, z]) => x < -0.5 || x > 17.5 || z > south || z < 0.5)) continue;
        q = clip(clip(clip(clip(q, 0, -0.5, -1), 0, 17.5, 1), 1, south, 1), 1, 0.5, -1);
        if (q.length < 3) continue;
        const s = q.map(([x, z]) => pt(lit(c, x, z, k), x, y, z, 0, 1, 0));
        for (let h = 1; h < s.length - 1; h++) F.push(s[0], s[h + 1], s[h]);
      }
  }
  const field = mix(cream, blush, 0.42),
    warm = mix(cream, straw, 0.45);
  sector(field, 0, 3.05, 0, PI, 0);
  for (let i = 0; i < 21; i++)
    sector(
      i % 3 === 1 ? mix(celadon, mist, 0.45) : i % 3 ? warm : field,
      3.14,
      5.02,
      (PI * i) / 21,
      (PI * (i + 1)) / 21,
      0,
    );
  for (const [r, R, c] of [
    [3.05, 3.14, brass],
    [5.02, 5.08, brass],
    [5.08, 5.42, mix(pine, teal, 0.32)],
    [5.42, 5.48, brass],
  ])
    sector(c, r, R, 0, PI, 0);
  for (let i = 0; i < 28; i++) sector(i % 2 ? field : warm, 5.48, 7.5, (PI * i) / 28, (PI * (i + 1)) / 28, 0);
  for (const [r, R, c] of [
    [7.5, 7.55, brass],
    [7.55, 7.76, mix(plum, orchid, 0.3)],
    [7.76, 7.81, brass],
  ])
    sector(c, r, R, 0, PI, 0);
  for (let i = 0; i < 36; i++)
    sector(i % 2 ? mix(field, rose, 0.16) : field, 7.81, 12.6, (PI * i) / 36, (PI * (i + 1)) / 36, 0);
  // Brass spokes, thinning away from the desk.
  for (let i = 1; i < 21; i++)
    sector(brass, 3.14, 5.02, (PI * i) / 21 - 0.0055, (PI * i) / 21 + 0.0055, 0.003);
  for (let i = 1; i < 28; i++)
    sector(brass, 5.48, 7.5, (PI * i) / 28 - 0.0032, (PI * i) / 28 + 0.0032, 0.003);
  // Ground stone chips.
  const chips = [plum, celadon, coral, milk, honey, teal, milk, rose];
  for (let i = 0; i < 3600; i++) {
    const x = -0.45 + 17.9 * random(),
      z = 1.5 + 5.95 * random(),
      s = 0.009 + 0.017 * random(),
      a = tau * random();
    const c = lit(mix(chips[i % 8], field, 0.3), x, z);
    const q = Array.from({ length: 5 }, (_, j) =>
      pt(
        c,
        x + s * cos(a - (j * tau) / 5 + jitter(0.3)),
        0.0055,
        z + s * sin(a - (j * tau) / 5 + jitter(0.3)) * 0.8,
        0,
        1,
        0,
      ),
    );
    F.push(q[0], q[1], q[2], q[0], q[2], q[3], q[0], q[3], q[4]);
  }
  // Ginkgo inlays riding the dark ring.
  for (let i = 0; i < 13; i++) {
    const a = (PI * (i + 0.5)) / 13,
      x = apseX + 5.25 * cos(a),
      z = apseZ + 5.25 * sin(a);
    if (z > south - 0.1 || z < 1.7) continue;
    at(x, 0.007, z, () => ginkgo(gold, bronze, 0, -0.03, 0, 0.145), half - a, -half);
  }
  // Coir mat with a scalloped border at the street doors.
  at(door, 0.004, south - 0.02, () => {
    for (const [r, c, y] of [
      [1.42, pine, 0],
      [1.33, brass, 0.004],
      [1.28, plum, 0.007],
      [0.98, brass, 0.01],
      [0.94, berry, 0.013],
    ])
      skin(
        40,
        4,
        (u, v) => [
          -r * cos(PI * u) * v,
          y + 0.006,
          -r * 0.93 * sin(PI * u) * v,
          c,
          0.86 + 0.14 * cos(v * 40),
        ],
        false,
      );
    for (let i = 0; i < 9; i++) {
      const a = (PI * (i + 0.5)) / 9;
      at(1.13 * cos(a), 0.026, -1.05 * sin(a), () => ginkgo(gold, plum, 0, -0.05, 0, 0.13), a - half, -half);
    }
    at(0, 0.024, -0.26, () => ginkgo(gold, berry, 0, 0, 0, 0.48), 0, -half);
  });
  block(bronze, door, -0.02, south + 0.02, 3.1, 0.045, 0.13, 0.02);
  // Stepped plinth below the cutaway edges.
  for (const [y, h, o, c] of [
    [-0.68, 0.2, 0.12, night],
    [-0.48, 0.27, 0.2, grape],
    [-0.21, 0.06, 0.27, brass],
    [-0.15, 0.13, 0.19, plum],
    [-0.03, 0.022, 0.1, brass],
  ]) {
    block(c, mid, y, south + o / 2, 18 + 2 * o, h, o, 0.03);
    for (const s of sides) block(c, mid + s * (9 + o / 2), y, 3.5, o, h, 8.02, 0.03);
  }
  skin(
    48,
    8,
    (u, v) => {
      const [x, z] = apse(PI * u);
      return [x, -0.004, 0.52 + (z - 0.5) * v, plum, 0.42 + 0.2 * v];
    },
    false,
  );
  finish("Radial terrazzo, light fan and entrance mat");

  // --- Low side parapets, open to the camera and to the sun.
  for (const s of sides)
    at(mid + s * 9.12, 0, 4.5, () => {
      block(grape, 0, 0, 0, 0.2, 0.09, 6.1, 0.03);
      block(plum, 0, 0.09, 0, 0.15, 0.36, 6.06, 0.03);
      block(brass, 0, 0.45, 0, 0.19, 0.03, 6.1, 0.03);
      block(cherry, 0, 0.48, 0, 0.23, 0.09, 6.14, 0.09, honey);
      for (let i = 0; i < 7; i++)
        at(
          -s * 0.082,
          0.27,
          -2.6 + i * 0.866,
          () => {
            block(orchid, 0, -0.12, -0.004, 0.7, 0.24, 0.012, 0.05);
            ginkgo(gold, bronze, 0, -0.05, 0.014, 0.13);
          },
          -s * half,
        );
    });

  // --- Panelled wall. Fluted sage panels over an aubergine dado.
  const top = 2.72;
  function wall(x0, x1) {
    const w = x1 - x0,
      x = (x0 + x1) / 2;
    block(grape, x, 0, 0.36, w, 0.16, 0.42, 0.02);
    block(plum, x, 0.16, 0.34, w, 0.62, 0.3, 0.02);
    block(brass, x, 0.78, 0.36, w, 0.035, 0.36, 0.02);
    block(mix(celadon, mist, 0.2), x, 0.815, 0.33, w, 1.49, 0.24, 0.02);
    const bays = max(1, Math.round(w / 0.95)),
      b = w / bays;
    for (let i = 0; i < bays; i++)
      at(x0 + b * (i + 0.5), 0, 0.5, () => {
        block(orchid, 0, 0.25, -0.01, b * 0.76, 0.43, 0.025, 0.03);
        block(plum, 0, 0.3, 0.002, b * 0.66, 0.33, 0.02, 0.03);
        // Reeded silk panel with an arched gold bead.
        const h = 0.88,
          W = b * 0.37;
        skin(
          40,
          8,
          (u, v) => [
            (u - 0.5) * 2 * W,
            0.92 + v * (h + 0.3 * sin(PI * u)),
            -0.03 + 0.02 * abs(sin(u * PI * 10)),
            mix(0x5aa586, mist, 0.35 + 0.55 * v),
            0.74 + 0.36 * abs(sin(u * PI * 10)),
          ],
          false,
        );
        tube(
          brass,
          0.016,
          [
            [-W, 0.9, 0],
            [-W, 1.3, 0],
            [-W, 1.8, 0],
            [-W * 0.72, 2, 0],
            [0, 2.1, 0],
            [W * 0.72, 2, 0],
            [W, 1.8, 0],
            [W, 1.3, 0],
            [W, 0.9, 0],
          ],
          26,
          6,
        );
        ginkgo(gold, bronze, 0, 1.42, 0.02, 0.23);
      });
    // Cornice: cove, bead course and a scalloped crest.
    block(cream, x, 2.305, 0.38, w, 0.09, 0.36, 0.02);
    block(brass, x, 2.395, 0.42, w, 0.03, 0.46, 0.02);
    skin(
      ceil(w * 4),
      5,
      (u, v) => [
        x0 + w * u,
        2.425 + 0.2 * v,
        0.58 + 0.14 * sin(half * v),
        mix(plum, orchid, v),
        0.8 + 0.3 * v,
      ],
      false,
    );
    block(brass, x, 2.62, 0.5, w, 0.05, 0.5, 0.02);
    block(walnut, x, 2.67, 0.46, w, 0.05, 0.44, 0.02, cherry);
    for (let i = 0, m = Math.round(w / 0.21); i < m; i++)
      ball(gold, x0 + (w * (i + 0.5)) / m, 2.35, 0.575, 0.034, 0.034, 7);
  }
  function pilaster(x) {
    block(night, x, 0, 0.6, 0.4, 0.17, 0.34, 0.05);
    block(brass, x, 0.17, 0.6, 0.36, 0.04, 0.31, 0.05);
    skin(
      28,
      10,
      (u, v) => {
        const t = (u - 0.5) * PI,
          r = 0.15 * (1 - 0.06 * v) * (1 - 0.06 * abs(sin(t * 7)));
        return [
          x + r * sin(t),
          0.21 + v * 1.86,
          0.6 + r * cos(t),
          mix(blush, milk, 0.35 + 0.4 * v),
          0.72 + 0.34 * abs(cos(t * 7)),
        ];
      },
      false,
    );
    // Capital of three curling leaves.
    turn(
      x,
      2.07,
      0.6,
      [
        [0, 0.15, brass],
        [0.05, 0.17, gold],
        [0.08, 0.14, bronze],
        [0.24, 0.19, brass],
        [0.3, 0.23, gold],
        [0.33, 0.21, brass],
      ],
      18,
    );
    for (const a of [-0.75, 0, 0.75])
      at(x + 0.17 * sin(a), 2.13, 0.6 + 0.17 * cos(a), () => ginkgo(leaf, gold, 0, 0, 0.02, 0.17), a, -0.28);
  }
  const left = apseX - apseW,
    right = apseX + apseW;
  wall(-0.5, 0.62);
  wall(3.38, left);
  wall(right, 15.02);
  wall(16.98, 17.5);
  for (const x of [4.35, left + 0.02, right - 0.02, 14.42]) pilaster(x);
  finish("Panelled wall, cornice and capitals");

  // --- Curved light-well: glazed apse, gallery and gold balustrade.
  const across =
    (y, z, c, k = 1, inset = 0) =>
    (u) => {
      const [x, w] = apse(PI * u, inset);
      return [x, y, w + z, c, k];
    };
  function band(c, y0, y1, inset0, inset1, k0 = 1, k1 = 1, m = 64) {
    skin(
      m,
      1,
      (u, v) => {
        const [x, z] = apse(PI * u, inset0 + (inset1 - inset0) * v);
        return [x, y0 + (y1 - y0) * v, z, c, k0 + (k1 - k0) * v];
      },
      false,
    );
  }
  band(plum, 0, 0.95, 0, 0, 0.55, 1);
  band(brass, 0.95, 1, 0.02, 0.09);
  band(gold, 1, 1.02, 0.09, 0);
  const panes = 7;
  function glazing(y0, y1, crown) {
    // Sky colour runs from peach at the sill to clear mint above.
    for (let i = 0; i < panes; i++) {
      const a = (PI * (i + 0.045)) / panes,
        b = (PI * (i + 0.955)) / panes;
      skin(
        14,
        10,
        (u, v) => {
          const [x, z] = apse(a + (b - a) * u),
            h = crown ? y0 + (y1 - y0) * (0.66 + 0.34 * sin(PI * u)) : y1;
          const hill = 0.3 + 0.1 * sin(5 * (a + (b - a) * u) + 0.7),
            t = clamp((v - hill) * 9);
          const day = mix(0xffd59b, 0x9fe6e4, clamp(v * 1.5 - 0.3));
          return [
            x,
            y0 + (h - y0) * v,
            z,
            mix(crown ? day : mix(leaf, celadon, v * 2), day, crown ? 1 : t),
            1.25 + 0.42 * v,
          ];
        },
        false,
      );
    }
  }
  glazing(1.02, 2.2, false);
  glazing(2.86, 3.72, true);
  for (let i = 0; i <= panes; i++) {
    const [x, z] = apse((PI * i) / panes, 0.03);
    for (const [y, h] of [
      [1.02, 1.2],
      [2.78, 0.86],
    ])
      turn(
        x,
        y,
        z,
        [
          [0, 0.075, bronze],
          [0.05, 0.055, brass],
          [h - 0.05, 0.05, gold],
          [h, 0.075, brass],
        ],
        8,
      );
    ball(gold, x, 3.7, z, 0.075, 0.09, 10);
  }
  for (let i = 0; i < panes; i++) {
    // Ginkgo tracery: ribs open from the foot of every pane.
    const a = (PI * (i + 0.5)) / panes,
      w = (PI / panes) * 0.46;
    const on = (t, y) => {
      const [x, z] = apse(a + t, 0.035);
      return [x, y, z];
    };
    for (const f of [-0.82, -0.42, 0, 0.42, 0.82])
      tube(brass, 0.015, [on(0, 1.04), on(f * w * 0.35, 1.42), on(f * w * 0.75, 1.8), on(f * w, 2.18)], 7, 5);
    for (const f of [-0.75, -0.38, 0, 0.38, 0.75])
      tube(gold, 0.014, [on(0, 2.86), on(f * w * 0.5, 3.14), on(f * w, 3.3 + 0.36 * cos(f * 1.1))], 6, 5);
    tube(
      brass,
      0.024,
      [-1, -0.7, -0.35, 0, 0.35, 0.7, 1].map((f) => on(f * w, 2.86 + 0.86 * (0.66 + 0.34 * cos(f * half)))),
      14,
      6,
    );
    tube(
      brass,
      0.013,
      [-0.95, -0.5, 0, 0.5, 0.95].map((f) => on(f * w * 0.75, 1.86 - 0.13 * f * f)),
      8,
      5,
    );
  }
  // Gallery slab with moulded nosing.
  const ledge = 0.5;
  band(grape, 2.16, 2.24, 0, ledge * 0.8, 0.5, 0.75);
  band(cream, 2.24, 2.34, ledge * 0.8, ledge, 0.9, 1.08);
  band(brass, 2.34, 2.4, ledge, ledge, 0.9, 1.1);
  band(plum, 2.4, 2.48, ledge, ledge - 0.03, 0.85, 1.1);
  band(gold, 2.48, 2.49, ledge - 0.03, ledge - 0.09);
  band(mix(cream, honey, 0.3), 2.49, 2.49, ledge - 0.09, 0, 1.05, 0.8);
  band(plum, 2.49, 2.86, 0, 0, 0.8, 1);
  const railing = 33;
  for (let i = 0; i <= railing; i++) {
    const t = (PI * i) / railing,
      [x, z] = apse(t, ledge - 0.09);
    if (i % 4 === 0)
      turn(
        x,
        2.49,
        z,
        [
          [0, 0.055, bronze],
          [0.04, 0.04, brass],
          [0.36, 0.034, gold],
          [0.42, 0.058, brass],
          [0.47, 0.04, gold],
        ],
        8,
      );
    else {
      const [u, v] = apse((PI * (i - 0.4)) / railing, ledge - 0.09),
        [q, r] = apse((PI * (i + 0.4)) / railing, ledge - 0.09);
      tube(
        gold,
        0.0125,
        [
          [x, 2.49, z],
          [u, 2.62, v],
          [x, 2.75, z],
          [q, 2.86, r],
        ],
        8,
        5,
      );
      tube(
        brass,
        0.0125,
        [
          [x, 2.49, z],
          [q, 2.62, r],
          [x, 2.75, z],
          [u, 2.86, v],
        ],
        8,
        5,
      );
    }
  }
  const ringAt = (y, inset) =>
    Array.from({ length: 33 }, (_, i) => {
      const [x, z] = apse((PI * i) / 32, inset);
      return [x, y, z];
    });
  tube(brass, 0.02, ringAt(2.54, ledge - 0.09), 64, 6);
  tube(brass, 0.036, ringAt(2.92, ledge - 0.09), 64, 8);
  // Pearl lamps hang from the gallery, one below each mullion.
  for (let i = 1; i < panes; i++) {
    const [x, z] = apse((PI * i) / panes, ledge * 0.62);
    turn(
      x,
      2.0,
      z,
      [
        [0, 0.012, brass],
        [0.02, 0.05, brass],
        [0.05, 0.06, gold],
        [0.16, 0.014, brass],
        [0.22, 0.014, brass],
      ],
      10,
    );
    ball(glow, x, 1.93, z, 0.1, 0.09, 12);
  }
  for (const x of [left + 0.02, right - 0.02]) {
    turn(
      x,
      2.72,
      0.55,
      [
        [0, 0.2, brass],
        [0.05, 0.17, gold],
        [0.09, 0.07, bronze],
        [0.2, 0.05, brass],
        [0.24, 0.12, gold],
        [0.27, 0.1, brass],
      ],
      14,
    );
    ball(glow, x, 3.13, 0.55, 0.17, 0.17, 14);
    ball(gold, x, 3.32, 0.55, 0.035, 0.06, 8);
  }
  finish("Curved light-well, gallery and gold balustrade");

  // --- Prize tiers, concentric with the apse and kept behind the desk.
  const tiers = [
    [0.0, 0.3, 1.42],
    [0.3, 0.3, 0.86],
    [0.6, 0.28, 0.32],
  ];
  for (const [i, [y, h, z1]] of tiers.entries()) {
    const W = 2.62 - 0.2 * i;
    // A shallow bow front follows the counter; the back runs into the apse.
    const front = (u) => {
      const x = (2 * u - 1) * W;
      return [apseX + x, z1 - 0.26 * sq(x / W)];
    };
    skin(
      40,
      1,
      (u, v) => {
        const [x, z] = front(u);
        return [x, y + h * v, z, berry, 0.55 + 0.5 * v];
      },
      false,
    );
    skin(
      40,
      4,
      (u, v) => {
        const [x, z] = front(u);
        return [
          x,
          y + h,
          z - 0.62 * v,
          mix(grape, berry, 0.72 - 0.48 * v + 0.19 * cos(3 * x + i)),
          1.08 - 0.38 * v * v,
        ];
      },
      false,
    );
    tube(
      brass,
      0.026,
      Array.from({ length: 21 }, (_, j) => {
        const [x, z] = front(j / 20);
        return [x, y + h, z + 0.006];
      }),
      40,
      6,
    );
    for (let j = 0; j < 12; j++) {
      const [x, z] = front((j + 0.5) / 12),
        [x1, z1b] = front((j + 1) / 12),
        [x0, z0b] = front(j / 12);
      // Swagged velvet between gold drops.
      tube(
        gold,
        0.013,
        [
          [x0, y + h - 0.05, z0b + 0.02],
          [x, y + h - 0.16, z + 0.03],
          [x1, y + h - 0.05, z1b + 0.02],
        ],
        8,
        5,
      );
    }
    for (const s of sides)
      skin(4, 1, (u, v) => [apseX + s * W, y + h * v, z1 - 0.26 - 0.62 * u, berry, 0.5 + 0.45 * v], s < 0);
  }
  const ribbon = (c, x, y, z, s = 1) =>
    at(
      x,
      y,
      z,
      () => {
        for (const a of [0, 1, 2, 3])
          tube(
            c,
            0.021,
            [
              [0, 0, 0],
              [0.06 * cos(a * half + 0.5), 0.07, 0.06 * sin(a * half + 0.5)],
              [0.12 * cos(a * half + 0.8), 0.03, 0.12 * sin(a * half + 0.8)],
              [0, 0.01, 0],
            ],
            9,
            5,
          );
        ball(c, 0, 0.025, 0, 0.028, 0.028, 7);
      },
      0,
      0,
      0,
      s,
    );
  function gift(x, y, z, w, h, c, r, yaw = 0) {
    at(
      x,
      y,
      z,
      () => {
        block(c, 0, 0, 0, w, h * 0.8, w, 0.02);
        block(c, 0, h * 0.72, 0, w * 1.08, h * 0.28, w * 1.08, 0.025);
        block(r, 0, -0.001, 0, w * 1.1, h * 1.012, 0.045, 0.01);
        block(r, 0, -0.001, 0, 0.045, h * 1.012, w * 1.1, 0.01);
        ribbon(r, 0, h, 0, w * 2.6);
      },
      yaw,
    );
  }
  const hatbox = (x, y, z, r, h, c, s) => {
    turn(
      x,
      y,
      z,
      [
        [0, r * 0.95, c, 0.7],
        [h * 0.7, r * 0.95, c],
        [h * 0.7, r * 1.05, s, 0.8],
        [h * 0.97, r * 1.05, s],
        [h, r * 0.98, s],
      ],
      24,
    );
    for (let i = 0; i < 12; i++) {
      const a = (tau * i) / 12;
      at(
        x + r * 0.952 * cos(a),
        y + h * 0.1,
        z + r * 0.952 * sin(a),
        () =>
          plate(s, 0.004, [
            [-0.016, 0],
            [0.016, 0],
            [0.016, h * 0.55],
            [-0.016, h * 0.55],
          ]),
        half - a,
      );
    }
    ribbon(gold, x, y + h, z, r * 4);
  };
  function vase(x, y, z, s, c, b) {
    turn(
      x,
      y,
      z,
      [
        [0, 0.08 * s, b],
        [0.03 * s, 0.09 * s, c],
        [0.13 * s, 0.16 * s, c],
        [0.22 * s, 0.15 * s, b],
        [0.25 * s, 0.145 * s, c],
        [0.34 * s, 0.07 * s, c],
        [0.4 * s, 0.06 * s, b],
        [0.45 * s, 0.1 * s, c],
        [0.46 * s, 0.06 * s, night],
      ],
      20,
    );
    for (let i = 0; i < 6; i++) {
      const a = (tau * i) / 6;
      at(
        x + 0.155 * s * cos(a),
        y + 0.12 * s,
        z + 0.155 * s * sin(a),
        () => ginkgo(gold, b, 0, 0, 0.006, 0.075 * s),
        half - a,
        -0.12,
      );
    }
  }
  function globe(x, y, z, s) {
    at(
      x,
      y,
      z,
      () => {
        turn(
          0,
          0,
          0,
          [
            [0, 0.13, walnut],
            [0.03, 0.12, cherry],
            [0.06, 0.03, brass],
            [0.13, 0.025, gold],
          ],
          16,
        );
        ring(brass, 0, 0.29, 0.0, 0.185, 0.21, -1.9, 1.5, 26);
        ring(brass, 0, 0.29, -0.004, 0.185, 0.21, -1.9, 1.5, 26);
        skin(
          24,
          14,
          (u, v) => {
            const a = tau * u,
              b = PI * (v - 0.5),
              r = 0.172;
            const land = sin(3 * a + 1) + cos(2 * a - 5 * b) + sin(6 * b + a * 2) > 0.75;
            return [
              r * cos(b) * cos(a),
              0.29 + r * sin(b),
              -r * cos(b) * sin(a),
              land ? lime : teal,
              land ? 1.1 : 1,
            ];
          },
          false,
        );
      },
      0.4,
      0,
      0,
      s,
    );
  }
  function gramophone(x, y, z, s, yaw) {
    at(
      x,
      y,
      z,
      () => {
        block(walnut, 0, 0, 0, 0.42, 0.05, 0.38, 0.03);
        block(cherry, 0, 0.05, 0, 0.37, 0.14, 0.33, 0.03, honey);
        turn(
          0,
          0.19,
          0.01,
          [
            [0, 0.15, brass],
            [0.02, 0.15, night],
            [0.026, 0.045, berry],
            [0.03, 0.01, gold],
          ],
          22,
        );
        tube(
          brass,
          0.02,
          [
            [0.14, 0.19, -0.12],
            [0.15, 0.3, -0.15],
            [0.1, 0.4, -0.14],
            [0.02, 0.43, -0.06],
          ],
          10,
          7,
        );
        at(
          0.02,
          0.43,
          -0.06,
          () =>
            skin(
              30,
              9,
              (u, v) => {
                const a = tau * u,
                  r = 0.02 + 0.21 * v ** 2.1 * (1 + 0.07 * v * cos(8 * a));
                return [
                  r * cos(a),
                  r * sin(a),
                  0.3 * v,
                  mix(walnut, gold, v * v),
                  0.56 + 0.68 * abs(cos(4 * a)) * v,
                ];
              },
              true,
            ),
          0,
          -0.5,
        );
        at(
          0.02,
          0.43,
          -0.06,
          () =>
            skin(
              30,
              9,
              (u, v) => {
                const a = tau * u,
                  r = 0.02 + 0.21 * v ** 2.1 * (1 + 0.07 * v * cos(8 * a));
                return [r * cos(a), r * sin(a), 0.3 * v - 0.006, brass, 0.6];
              },
              false,
            ),
          0,
          -0.5,
        );
      },
      yaw,
      0,
      0,
      s,
    );
  }
  function yacht(x, y, z, s, yaw) {
    at(
      x,
      y,
      z,
      () => {
        block(walnut, 0, 0, 0, 0.26, 0.04, 0.12, 0.03);
        for (const u of [-0.07, 0.07])
          turn(
            u,
            0.04,
            0,
            [
              [0, 0.012, brass],
              [0.07, 0.012, gold],
            ],
            6,
          );
        skin(
          16,
          8,
          (u, v) => {
            const f = (u - 0.5) * 2,
              w = 0.085 * (1 - f * f) ** 0.6,
              a = PI * v;
            return [
              f * 0.3,
              0.2 - 0.09 * sin(a) * (1 - 0.3 * f * f) + 0.03 * f * f,
              -w * cos(a),
              v > 0.25 && v < 0.75 ? coral : milk,
              0.95,
            ];
          },
          false,
        );
        skin(
          12,
          1,
          (u, v) => {
            const f = (u - 0.5) * 2,
              w = 0.083 * (1 - f * f) ** 0.6;
            return [f * 0.29, 0.198 + 0.03 * f * f, (v - 0.5) * -2 * w, honey, 1];
          },
          false,
        );
        tube(
          gold,
          0.008,
          [
            [0, 0.18, 0],
            [0, 0.5, 0],
            [0, 0.72, 0],
          ],
          3,
          6,
        );
        skin(
          6,
          8,
          (u, v) => [
            0.015 + 0.23 * u * (1 - v),
            0.25 + 0.44 * v,
            0.04 * sin(PI * u) * (1 - v),
            milk,
            0.95 + 0.12 * v,
          ],
          false,
        );
        skin(
          6,
          8,
          (u, v) => [
            -0.015 - 0.18 * u * (1 - v),
            0.25 + 0.36 * v,
            0.03 * sin(PI * u) * (1 - v),
            v > 0.3 && v < 0.5 ? coral : mist,
            1,
          ],
          true,
        );
      },
      yaw,
      0,
      0,
      s,
    );
  }
  function clock(x, y, z, s) {
    at(
      x,
      y,
      z,
      () => {
        block(walnut, 0, 0, 0, 0.4, 0.06, 0.2, 0.03);
        block(cherry, 0, 0.06, 0, 0.32, 0.2, 0.16, 0.04, honey);
        at(
          0,
          0.27,
          0.0,
          () => {
            turn(
              0,
              -0.08,
              0,
              [
                [0, 0.17, cherry, 0.8],
                [0.16, 0.17, honey],
              ],
              26,
            );
          },
          0,
          half,
        );
        ring(brass, 0, 0.27, 0.084, 0.12, 0.15);
        ring(milk, 0, 0.27, 0.083, 0, 0.121);
        for (let i = 0; i < 12; i++)
          ball(ink, 0.1 * cos((i * tau) / 12), 0.27 + 0.1 * sin((i * tau) / 12), 0.086, 0.007, 0.007, 5);
        plate(ink, 0.092, [
          [-0.006, 0.27],
          [-0.05, 0.33],
          [-0.04, 0.337],
          [0.006, 0.27],
        ]);
        plate(ink, 0.093, [
          [-0.005, 0.265],
          [0.07, 0.31],
          [0.074, 0.302],
          [0.005, 0.26],
        ]);
        ball(gold, 0, 0.47, 0, 0.028, 0.04, 8);
      },
      0,
      0,
      0,
      s,
    );
  }
  function parasol(x, y, z, s, c, d, lean) {
    at(
      x,
      y,
      z,
      () => {
        tube(
          cherry,
          0.012,
          [
            [0, 0, 0],
            [0, 0.3, 0],
            [0, 0.62, 0],
          ],
          3,
          6,
        );
        skin(
          48,
          6,
          (u, v) => {
            const a = tau * u,
              r = 0.34 * sin(v * 1.35) * (1 + 0.03 * cos(8 * a) * v);
            return [
              r * cos(a),
              0.62 - 0.2 * (1 - cos(v * 1.35)),
              -r * sin(a),
              floor(u * 7.999) % 2 ? c : d,
              0.85 + 0.2 * abs(cos(4 * a)),
            ];
          },
          true,
        );
        ball(gold, 0, 0.64, 0, 0.018, 0.04, 6);
      },
      0,
      lean,
      0,
      s,
    );
  }
  // Pleated silk screen seated on the back of the upper prize tier.
  // The gilt hem follows the rounded end of each leaf of the fan.
  at(apseX, 0.865, -0.21, () => {
    for (let j = -4; j <= 4; j++) {
      const leafPoint = (u, v) => {
        const a = (j + u - 0.5) * 0.286,
          fold = sin(PI * u);
        const r = v * (1.24 - 0.255 * a * a + 0.075 * fold);
        return [r * sin(a), r * cos(a), v * (0.055 * fold + 0.04 * cos(a))];
      };
      skin(4, 5, (u, v) => [
        ...leafPoint(u, 0.955 * v),
        mix(pine, teal, v),
        0.66 + 0.47 * v + 0.18 * sin(PI * u),
      ]);
      skin(4, 1, (u, v) => [...leafPoint(u, 0.955 + 0.045 * v), v ? gold : brass]);
      tube(brass, 0.012, [[0, 0, 0], leafPoint(0, 1)], 1, 5);
      if (j === 4) tube(brass, 0.012, [[0, 0, 0], leafPoint(1, 1)], 1, 5);
    }
  });
  // Centre the finest pieces behind the clear gap between the attendants.
  const shelf = (dx, i) => {
    const [y, h, z] = tiers[i],
      W = 2.62 - 0.2 * i;
    return [apseX + dx, y + h, z - 0.26 * sq(dx / W) - 0.26];
  };
  gift(...shelf(-2.2, 0), 0.3, 0.27, teal, gold, 0.3);
  gift(...shelf(2.2, 0), 0.32, 0.3, plum, gold, -0.3);
  hatbox(...shelf(-1.55, 0), 0.2, 0.22, mist, berry);
  hatbox(...shelf(1.62, 0), 0.19, 0.21, blush, teal);
  vase(...shelf(-0.9, 0), 0.85, sky, ink);
  vase(...shelf(0.95, 0), 0.85, coral, berry);
  clock(...shelf(0, 0), 0.92);
  yacht(...shelf(-1.95, 1), 0.95, 0.1);
  gift(...shelf(-1.3, 1), 0.27, 0.32, coral, milk, 0.2);
  globe(...shelf(-0.68, 1), 1.05);
  vase(...shelf(0, 1), 1.05, celadon, pine);
  gift(...shelf(0.62, 1), 0.3, 0.24, sky, milk, -0.2);
  gramophone(...shelf(1.36, 1), 0.95, -0.15);
  hatbox(...shelf(2.05, 1), 0.19, 0.3, straw, plum);
  parasol(...shelf(-1.75, 2), 0.95, coral, cream, 0.5);
  hatbox(...shelf(-0.95, 2), 0.22, 0.3, orchid, cream);
  gramophone(...shelf(0, 2), 1.25, 0.12);
  gift(...shelf(0.95, 2), 0.3, 0.34, lime, berry, 0.3);
  parasol(...shelf(1.75, 2), 0.95, teal, mist, 0.5);
  finish("Prize tiers with ribbons, clocks and instruments");

  // --- Lottery desk on x 6-11, z 2-3, with open sightlines to both staff.
  const deskA = 6,
    deskB = 11;
  function deskPath(u, o) {
    // Straight returns, quarter-round corners and a gently bowed front.
    const l = deskA - 0.36 - o,
      r = deskB + 0.36 + o,
      z0 = 1.56,
      z1 = 3.3 + o,
      R = 0.62 + o;
    const legs = [z1 - R - z0, half * R, r - l - 2 * R, half * R, z1 - R - z0],
      total = legs.reduce((a, b) => a + b, 0);
    let s = u * total;
    if (s <= legs[0]) return [l, z0 + s, -1, 0];
    s -= legs[0];
    if (s <= legs[1]) {
      const a = s / R;
      return [l + R - R * cos(a), z1 - R + R * sin(a), -cos(a), sin(a)];
    }
    s -= legs[1];
    if (s <= legs[2]) return [l + R + s, z1, 0, 1];
    s -= legs[2];
    if (s <= legs[3]) {
      const a = s / R;
      return [r - R + R * sin(a), z1 - R + R * cos(a), sin(a), cos(a)];
    }
    return [r, z1 - R - (s - legs[3]), 1, 0];
  }
  const deskBand = (c, y0, y1, o0, o1, k0 = 1, k1 = 1, ripple = 0) =>
    skin(
      ripple ? 288 : 120,
      ripple ? 3 : 1,
      (u, v) => {
        const f = ripple * abs(sin(u * PI * 46)),
          [x, z] = deskPath(u, o0 + (o1 - o0) * v + f);
        return [
          x,
          y0 + (y1 - y0) * v,
          z,
          c,
          (k0 + (k1 - k0) * v) * (ripple ? 0.66 + 0.42 * abs(sin(u * PI * 46)) : 1),
        ];
      },
      false,
    );
  deskBand(night, 0, 0.09, -0.05, -0.05);
  deskBand(brass, 0.09, 0.13, -0.03, -0.03);
  deskBand(mix(pine, teal, 0.35), 0.13, 0.62, -0.09, -0.07, 0.72, 1.12, 0.05);
  deskBand(brass, 0.62, 0.65, -0.03, 0.0);
  deskBand(plum, 0.65, 0.71, 0, 0.02);
  deskBand(gold, 0.71, 0.725, 0.02, 0.03);
  // Marble worktop: rounded lip, broad top and a dropped staff side.
  deskBand(cream, 0.725, 0.77, 0.03, 0.05, 0.85, 1);
  deskBand(milk, 0.77, 0.79, 0.05, 0.02, 1.05, 1.1);
  skin(
    160,
    10,
    (u, v) => {
      const [x, z] = deskPath(u, 0.02 - 0.62 * v),
        vein = exp(-sq(sin(x * 2.1 + z * 3.4 + sin(x * 5) * 0.7) / 0.09));
      const stone = mix(cream, rose, 0.08 + 0.48 * vein);
      const border = v === 0 ? brass : v <= 0.1 ? pine : v === 1 ? honey : stone;
      return [x, 0.79, z, border, 1.04];
    },
    false,
  );
  deskBand(cherry, 0.79, 0.12, -0.6, -0.6, 0.9, 0.6);
  for (let i = 0; i <= 8; i++) {
    const [x, z, nx, nz] = deskPath(0.17 + (0.66 * i) / 8, 0.01);
    at(
      x,
      0.36,
      z,
      () => {
        turn(
          0,
          -0.27,
          0.0,
          [
            [0, 0.06, bronze],
            [0.05, 0.045, brass],
            [0.5, 0.045, gold],
            [0.54, 0.065, brass],
          ],
          8,
        );
        ginkgo(gold, bronze, 0, -0.04, 0.055, 0.15);
      },
      atan2(nx, nz),
    );
  }
  // Raffle drum: a glazed brass cage of coloured tokens between the clerks.
  const drumX = 9,
    drumZ = 3.02;
  at(drumX, 0.79, drumZ, () => {
    block(walnut, 0, 0, 0, 0.72, 0.05, 0.4, 0.05, cherry);
    for (const s of sides) {
      tube(
        brass,
        0.024,
        [
          [s * 0.33, 0.04, 0.13],
          [s * 0.33, 0.2, 0.05],
          [s * 0.33, 0.33, 0],
        ],
        6,
        6,
      );
      tube(
        brass,
        0.024,
        [
          [s * 0.33, 0.04, -0.13],
          [s * 0.33, 0.2, -0.05],
          [s * 0.33, 0.33, 0],
        ],
        6,
        6,
      );
      at(
        s * 0.29,
        0.33,
        0,
        () => {
          turn(
            0,
            -0.02,
            0,
            [
              [0, 0.235, bronze],
              [0.02, 0.245, brass],
              [0.04, 0.225, gold],
            ],
            24,
          );
        },
        0,
        0,
        half,
      );
      ball(gold, s * 0.36, 0.33, 0, 0.035, 0.035, 8);
    }
    for (let i = 0; i < 12; i++) {
      const a = (tau * i) / 12;
      tube(
        i % 2 ? gold : brass,
        0.0095,
        [
          [-0.28, 0.33 + 0.23 * sin(a), 0.23 * cos(a)],
          [0, 0.33 + 0.25 * sin(a), 0.25 * cos(a)],
          [0.28, 0.33 + 0.23 * sin(a), 0.23 * cos(a)],
        ],
        6,
        5,
      );
    }
    const tokens = [coral, gold, teal, milk, orchid, lime, sky];
    for (let i = 0; i < 46; i++) {
      const a = tau * random(),
        r = 0.18 * Math.sqrt(random());
      ball(tokens[i % 7], jitter(0.23), 0.25 + r * sin(a) * 0.7, r * cos(a), 0.039, 0.039, 8);
    }
    tube(
      bronze,
      0.016,
      [
        [0.36, 0.33, 0],
        [0.43, 0.33, 0],
        [0.44, 0.41, 0.05],
        [0.44, 0.45, 0.08],
      ],
      7,
      6,
    );
    ball(berry, 0.47, 0.46, 0.09, 0.036, 0.03, 8);
    turn(
      0.0,
      0.05,
      0.27,
      [
        [0, 0.09, brass],
        [0.025, 0.12, gold],
        [0.03, 0.1, berry],
      ],
      16,
    );
    ball(gold, 0.02, 0.1, 0.27, 0.036, 0.036, 8);
  });
  // Ticket stacks, a service bell and a blotter for each attendant.
  for (const [x, c] of [
    [8, coral],
    [10, teal],
  ]) {
    block(c, x, 0.79, 3.05, 0.52, 0.012, 0.32, 0.03);
    block(milk, x - 0.09, 0.802, 3.04, 0.2, 0.01, 0.24, 0.01);
    for (let i = 0; i < 4; i++)
      at(
        x + 0.14,
        0.803 + i * 0.014,
        3.05,
        () => {
          block(i % 2 ? cream : straw, 0, 0, 0, 0.16, 0.013, 0.1, 0.01);
        },
        jitter(0.2),
      );
    turn(
      x + 0.38,
      0.79,
      3.12,
      [
        [0, 0.085, walnut],
        [0.022, 0.085, walnut],
        [0.026, 0.074, brass],
        [0.045, 0.072, gold],
        [0.068, 0.058, gold],
        [0.084, 0.032, brass],
        [0.09, 0.01, bronze],
        [0.105, 0.017, gold],
        [0.115, 0.008, gold],
      ],
      16,
    );
  }
  // Token bowls on the rounded corners, flowers on the returns.
  for (const [x, c] of [
    [6.9, orchid],
    [11.02, lime],
  ]) {
    turn(
      x,
      0.79,
      2.98,
      [
        [0, 0.07, brass],
        [0.03, 0.04, gold],
        [0.05, 0.05, mist],
        [0.12, 0.16, mist],
        [0.14, 0.165, milk],
        [0.13, 0.14, mist, 0.6],
      ],
      20,
    );
    for (let i = 0; i < 10; i++)
      ball(
        [c, gold, coral][i % 3],
        x + 0.085 * cos(i * 2.4) * (i ? 1 : 0),
        0.925 + 0.015 * (i % 3),
        2.98 + 0.085 * sin(i * 2.4) * (i ? 1 : 0),
        0.038,
        0.03,
        7,
      );
  }
  finish("Bowed prize desk and brass raffle drum");

  // --- Planting shared by the desk, lift and lounge.
  function foliage(x, y, z, s, count = 16, greens = [pine, leaf, 0x5dab4c, lime], limit = 1) {
    for (let i = 0; i < count; i++) {
      const a = i * 2.4 + jitter(0.25),
        t = i / count,
        L = s * (0.95 - 0.4 * t + jitter(0.08)),
        H = s * limit * (0.25 + 0.85 * t),
        W = s * (0.13 + 0.03 * random());
      const c = greens[i % 4];
      skin(
        2,
        7,
        (u, v) => {
          const q = (u - 0.5) * 2,
            w = W * sin(PI * min(1, v * 0.93 + 0.07)) ** 0.8,
            d = L * v * (1 - 0.12 * v);
          const up = H * sin(v * 2.1) * 0.9 - abs(q) * w * 0.35;
          return [
            x + d * cos(a) - q * w * sin(a),
            y + up,
            z + d * sin(a) + q * w * cos(a),
            c,
            (0.5 + 0.68 * v) * (u === 0.5 ? 1.2 : 0.95),
          ];
        },
        false,
      );
    }
  }
  function blossom(x, y, z, s, c, core = gold) {
    for (let i = 0; i < 6; i++) {
      const a = (tau * i) / 6;
      skin(
        4,
        4,
        (u, v) => {
          const q = (u - 0.5) * 2,
            w = 0.42 * s * sin(PI * min(1, 0.12 + v * 0.86)),
            d = s * v;
          return [
            x + d * cos(a) - q * w * sin(a),
            y + s * (0.42 * v * v + 0.12 * q * q),
            z + d * sin(a) + q * w * cos(a),
            c,
            0.72 + 0.4 * v,
          ];
        },
        false,
      );
    }
    ball(core, x, y + 0.1 * s, z, 0.17 * s, 0.2 * s, 7);
  }
  for (const [x, c] of [
    [6.02, coral],
    [10.98, orchid],
  ]) {
    vase(x, 0.79, 2.05, 0.55, cream, plum);
    foliage(x, 1.03, 2.05, 0.24, 10);
    for (let i = 0; i < 6; i++)
      blossom(
        x + 0.14 * cos(i * 2.4) * (i ? 1 : 0),
        1.17 + 0.05 * (i % 2) + (i ? 0 : 0.08),
        2.05 + 0.14 * sin(i * 2.4) * (i ? 1 : 0),
        0.085,
        i % 3 ? c : cream,
      );
  }
  finish("Desk flowers");

  // --- Lift. The warp tile is an open vestibule; the grille stands behind it.
  at(lift, 0, 0, () => {
    block(night, 0, -0.01, 0.99, 1.7, 0.02, 0.98, 0.02);
    for (let i = 0; i < 5; i++)
      block(i % 2 ? bronze : brass, 0, 0.011 + i * 0.0004, 0.62 + i * 0.17, 1.2, 0.004, 0.05, 0.01);
    // Warm car seen through the lattice.
    skin(12, 8, (u, v) => [(u - 0.5) * 1.5, 2.1 * v, -0.42, mix(honey, 0xffe3a8, v), 0.62 + 0.7 * v], false);
    for (const s of sides)
      skin(4, 8, (u, v) => [s * 0.75, 2.1 * v, -0.42 + 0.8 * u, mix(cherry, honey, v), 0.5 + 0.5 * v], s < 0);
    skin(6, 4, (u, v) => [(u - 0.5) * 1.5, 0.012, 0.4 - 0.82 * v, berry, 0.95 - 0.3 * v], false);
    block(walnut, 0, 0.7, -0.36, 1.36, 0.07, 0.09, 0.03, honey);
    ball(glow, 0, 1.86, -0.2, 0.16, 0.09, 14);
    for (const s of sides) {
      for (let i = 0; i <= 5; i++)
        block(i % 5 ? gold : brass, s * (0.03 + i * 0.135), 0.03, 0.45, 0.022, 2, 0.026, 0.008);
      for (let i = 0; i < 5; i++)
        for (let j = 0; j < 8; j++) {
          const x = s * (0.03 + i * 0.135),
            y = 0.06 + j * 0.245,
            d = s * 0.135;
          tube(
            brass,
            0.0085,
            [
              [x, y, 0.462],
              [x + d, y + 0.245, 0.462],
            ],
            1,
            4,
          );
          tube(
            bronze,
            0.0085,
            [
              [x + d, y, 0.455],
              [x, y + 0.245, 0.455],
            ],
            1,
            4,
          );
        }
      block(gold, s * 0.075, 0.93, 0.49, 0.035, 0.28, 0.05, 0.015);
      // Stepped portal jambs in aubergine and brass.
      block(night, s * 1.02, 0, 0.82, 0.52, 0.13, 1.02, 0.05);
      block(grape, s * 0.87, 0.13, 0.75, 0.22, 2.1, 0.84, 0.05);
      block(plum, s * 1.06, 0.13, 0.68, 0.22, 2.25, 0.7, 0.05);
      block(orchid, s * 1.23, 0.13, 0.6, 0.16, 2.36, 0.54, 0.05);
      for (const [x, z, h] of [
        [0.87, 1.175, 2.0],
        [1.06, 1.035, 2.15],
        [1.23, 0.875, 2.26],
      ])
        tube(
          brass,
          0.022,
          [
            [s * x, 0.15, z],
            [s * x, 1, z],
            [s * x, h, z],
          ],
          3,
          8,
        );
      turn(
        s * 0.87,
        1.62,
        1.2,
        [
          [0, 0.02, brass],
          [0.05, 0.06, gold],
          [0.08, 0.05, bronze],
        ],
        10,
      );
      ball(glow, s * 0.87, 1.78, 1.2, 0.085, 0.11, 12);
    }
    // Shell-shaped hood carrying the floor dial.
    block(plum, 0, 2.13, 0.66, 2.06, 0.13, 0.66, 0.05);
    block(brass, 0, 2.26, 0.68, 2.5, 0.04, 0.66, 0.04);
    at(0, 2.3, 0.9, () => {
      skin(
        66,
        6,
        (u, v) => {
          const a = PI * u,
            R = (0.42 + 0.78 * v) * (1 + 0.025 * v * abs(sin(a * 11)));
          return [
            -R * cos(a),
            R * sin(a) * 0.86,
            0.03 * abs(sin(a * 11)) * v - 0.05 * v,
            floor(u * 10.999) % 2 ? teal : mix(teal, celadon, 0.6),
            0.72 + 0.4 * abs(sin(a * 11)),
          ];
        },
        false,
      );
      skin(
        66,
        1,
        (u, v) => {
          const a = PI * u,
            R = 1.2 * (1 + 0.025 * abs(sin(a * 11)));
          return [-R * cos(a), R * sin(a) * 0.86, -0.05 - 0.32 * v, mix(teal, pine, 0.5), 0.8 - 0.3 * v];
        },
        false,
      );
      tube(
        gold,
        0.03,
        Array.from({ length: 45 }, (_, i) => {
          const a = (PI * i) / 44,
            R = 1.21 * (1 + 0.025 * abs(sin(a * 11)));
          return [-R * cos(a), R * sin(a) * 0.86, -0.02];
        }),
        66,
        7,
      );
      ring(night, 0, 0, 0.05, 0, 0.47, 0, PI);
      ring(brass, 0, 0, 0.054, 0.44, 0.5, 0, PI);
      ring(milk, 0, 0, 0.056, 0.17, 0.42, 0, PI, 28, 1.1);
      for (let i = 0; i < 6; i++) {
        const a = (PI * (i + 0.5)) / 6;
        ball(
          i ? ink : coral,
          0.345 * cos(PI - a),
          0.345 * sin(a),
          0.062,
          i ? 0.03 : 0.042,
          i ? 0.03 : 0.042,
          9,
          i ? 1 : 1.35,
        );
      }
      at(
        0,
        0,
        0.075,
        () =>
          plate(berry, 0, [
            [-0.028, 0],
            [0, 0.29],
            [0.028, 0],
          ]),
        0,
        0,
        (PI * 5) / 12,
      );
      ball(gold, 0, 0.01, 0.07, 0.055, 0.055, 12);
    });
    // Call plate on the approach side, at hand height.
    at(1.24, 1.02, 0.9, () => {
      block(brass, 0, -0.17, 0.01, 0.17, 0.36, 0.03, 0.03);
      block(night, 0, -0.14, 0.025, 0.12, 0.3, 0.015, 0.03);
      ball(glow, 0, 0.07, 0.042, 0.036, 0.036, 10);
      ball(mist, 0, -0.05, 0.042, 0.03, 0.03, 10);
      plate(gold, 0.043, [
        [-0.03, 0.115],
        [0.03, 0.115],
        [0, 0.15],
      ]);
    });
  });
  // Arrival lozenge in the floor. Flush, so the approach stays walkable.
  at(
    lift,
    0.008,
    1.98,
    () => {
      ring(brass, 0, 0, 0, 0.33, 0.37);
      ring(plum, 0, 0, -0.001, 0, 0.335);
      ginkgo(gold, berry, 0, -0.1, 0.004, 0.24);
    },
    0,
    -half,
  );
  finish("Lift vestibule, brass lattice and floor dial");

  // --- Grand stair on the walkable east warp.
  at(stair, 0, 0, () => {
    const rise = 0.165,
      run = 0.3;
    for (let i = 0; i < 7; i++) {
      const z = 0.42 - i * run,
        y = i * rise;
      block(
        mix(cream, blush, 0.35),
        0,
        -0.02,
        z - run * 0.5 + 0.02,
        1.06,
        y + rise + 0.02,
        run + 0.05,
        0.02,
        milk,
      );
      block(
        berry,
        0,
        y + 0.03,
        z - run * 0.5 + 0.032,
        0.66,
        rise - 0.02,
        run + 0.045,
        0.015,
        mix(berry, coral, 0.25),
      );
      block(gold, 0, y + rise - 0.03, z + 0.06, 0.72, 0.018, 0.018, 0.008);
      for (const s of sides) ball(gold, s * 0.37, y + rise - 0.02, z + 0.06, 0.024, 0.024, 7);
    }
    // Runner continues over the warp tile and curls out as an arrival tongue.
    skin(
      8,
      12,
      (u, v) => {
        const w = 0.33 + 0.17 * sq(v);
        return [
          (u - 0.5) * 2 * w,
          0.012,
          0.5 + 1.1 * v - 0.12 * sq(2 * u - 1) * v,
          abs(u - 0.5) > 0.4 ? gold : mix(berry, coral, 0.2),
          0.78 + 0.22 * v,
        ];
      },
      true,
    );
    at(0, 0.02, 1.18, () => ginkgo(gold, plum, 0, -0.08, 0, 0.2), 0, -half);
    // Lit landing and arched window beyond the last tread, inside a closed well.
    skin(4, 8, (u, v) => [(u - 0.5) * 1.3, 1 + 1.72 * v, -1.76, mix(plum, orchid, v), 0.6 + 0.3 * v], false);
    skin(
      20,
      8,
      (u, v) => [
        (u - 0.5) * 0.86,
        1.22 + (0.85 + 0.42 * sin(PI * u)) * v,
        -1.735,
        mix(0xffcf8c, 0xe9ffee, v),
        1.2 + 0.45 * v,
      ],
      false,
    );
    for (const f of [-0.3, -0.1, 0.1, 0.3])
      tube(
        gold,
        0.013,
        [
          [0, 1.22, -1.72],
          [f * 0.7, 1.7, -1.72],
          [f * 1.25, 2.05 + 0.36 * cos(f * 3.4), -1.72],
        ],
        6,
        5,
      );
    tube(
      brass,
      0.024,
      Array.from({ length: 17 }, (_, i) => [(i / 16 - 0.5) * 0.88, 2.07 + 0.42 * sin((PI * i) / 16), -1.72]),
      24,
      6,
    );
    for (const s of sides) {
      skin(
        12,
        6,
        (u, v) => [
          s * 0.6,
          2.62 * v,
          0.6 - 2.36 * u,
          v < 0.33 ? plum : mix(celadon, mist, v),
          0.55 + 0.45 * v,
        ],
        s > 0,
      );
      block(plum, s * 0.71, -0.1, -0.6, 0.2, 2.72, 2.36, 0.02);
      block(brass, s * 0.69, 2.62, -0.6, 0.26, 0.05, 2.4, 0.02);
      block(walnut, s * 0.71, 2.67, -0.6, 0.24, 0.05, 2.38, 0.02, cherry);
      block(night, s * 0.79, 0, 0.72, 0.42, 0.16, 0.62, 0.05);
      block(plum, s * 0.78, 0.16, 0.66, 0.34, 2.12, 0.46, 0.06);
      block(orchid, s * 0.78, 0.36, 0.88, 0.2, 1.55, 0.03, 0.05);
      ginkgo(gold, bronze, s * 0.78, 1.18, 0.905, 0.15);
      block(brass, s * 0.78, 2.28, 0.68, 0.42, 0.06, 0.54, 0.05);
      // Swept gold rail ending in a scroll beside the open tile.
      tube(
        brass,
        0.032,
        [
          [s * 0.53, 1.98, -1.55],
          [s * 0.53, 1.36, -0.42],
          [s * 0.53, 0.86, 0.5],
          [s * 0.55, 0.8, 0.95],
          [s * 0.61, 0.79, 1.17],
          [s * 0.71, 0.78, 1.2],
          [s * 0.75, 0.77, 1.1],
          [s * 0.69, 0.77, 1.06],
        ],
        40,
        8,
      );
      for (let i = 0; i < 6; i++) {
        const z = 0.34 - i * run,
          y = (i + 1) * rise;
        tube(
          gold,
          0.013,
          [
            [s * 0.53, y, z],
            [s * 0.56, y + 0.2, z],
            [s * 0.5, y + 0.42, z],
            [s * 0.53, 0.9 + 0.55 * (0.42 - z), z],
          ],
          7,
          5,
        );
      }
      turn(
        s * 0.68,
        0,
        1.13,
        [
          [0, 0.12, night],
          [0.05, 0.1, brass],
          [0.09, 0.06, bronze],
          [0.2, 0.045, brass],
          [0.42, 0.07, gold],
          [0.62, 0.04, brass],
          [0.74, 0.06, gold],
          [0.78, 0.05, brass],
        ],
        14,
      );
    }
    // Arched head with an upward chevron, the plain sign for the next floor.
    skin(
      40,
      4,
      (u, v) => {
        const a = PI * u,
          R = 0.62 + 0.36 * v;
        return [
          -R * cos(a),
          2.3 + R * sin(a) * 0.62,
          0.86 - 0.06 * v,
          mix(teal, celadon, 0.25 + 0.4 * v),
          0.8 + 0.25 * v,
        ];
      },
      false,
    );
    skin(
      40,
      1,
      (u, v) => {
        const a = PI * u;
        return [-0.98 * cos(a), 2.3 + 0.98 * sin(a) * 0.62, 0.8 - 0.36 * v, plum, 0.95 - 0.3 * v];
      },
      false,
    );
    for (const [r, c, w] of [
      [0.62, gold, 0.026],
      [0.98, brass, 0.03],
    ])
      tube(
        c,
        w,
        Array.from({ length: 25 }, (_, i) => [
          -r * cos((PI * i) / 24),
          2.3 + r * sin((PI * i) / 24) * 0.62,
          r < 0.7 ? 0.87 : 0.8,
        ]),
        36,
        7,
      );
    at(0, 2.79, 0.87, () => {
      ball(plum, 0, 0, -0.02, 0.17, 0.17, 18);
      ring(gold, 0, 0, 0.13, 0.125, 0.155);
      for (const y of [-0.055, 0.02])
        plate(glow, 0.155, [
          [-0.085, y - 0.02],
          [0, y + 0.055],
          [0.085, y - 0.02],
          [0.085, y + 0.02],
          [0, y + 0.095],
          [-0.085, y + 0.02],
        ]);
    });
  });
  finish("Grand stair with berry runner and scrolled rails");

  // --- North wall fixtures on the solid row.
  function pot(x, z, s, c, b) {
    turn(
      x,
      0,
      z,
      [
        [0, 0.2 * s, night],
        [0.04 * s, 0.22 * s, b],
        [0.08 * s, 0.19 * s, c, 0.8],
        [0.28 * s, 0.29 * s, c],
        [0.4 * s, 0.3 * s, b],
        [0.43 * s, 0.33 * s, gold],
        [0.47 * s, 0.32 * s, brass],
        [0.46 * s, 0.27 * s, walnut, 0.6],
      ],
      24,
      (t, i) => (i === 3 ? 1 + 0.02 * cos(12 * t) : 1),
    );
  }
  pot(-0.03, 1.03, 0.86, teal, brass);
  foliage(-0.03, 0.38, 1.03, 0.62, 20);
  for (let i = 0; i < 5; i++)
    blossom(
      -0.03 + 0.26 * cos(i * 2.4),
      0.92 + 0.07 * (i % 2),
      1.03 + 0.24 * sin(i * 2.4),
      0.11,
      i % 2 ? coral : cream,
    );
  // Floor guide: five pictograms, bottom to top, with this floor lit.
  at(4.62, 0, 1.02, () => {
    for (const s of sides) {
      turn(
        s * 0.52,
        0,
        0,
        [
          [0, 0.12, night],
          [0.04, 0.11, brass],
          [0.07, 0.035, bronze],
          [1.7, 0.032, brass],
          [1.74, 0.06, gold],
          [1.82, 0.02, gold],
        ],
        12,
      );
    }
    at(
      0,
      1.02,
      0,
      () => {
        block(walnut, 0, -0.66, -0.02, 0.98, 1.34, 0.08, 0.06);
        block(brass, 0, -0.62, 0.0, 0.92, 1.26, 0.06, 0.05);
        block(cream, 0, -0.59, 0.012, 0.86, 1.2, 0.055, 0.04);
        const icon = [
          (z) => {
            block(coral, 0, -0.07, z, 0.15, 0.11, 0.015, 0.01);
            ribbon(gold, 0, 0.04, z + 0.01, 0.55);
          },
          (z) => {
            turn(
              0,
              -0.08,
              z,
              [
                [0, 0.05, teal],
                [0.09, 0.05, teal],
                [0.12, 0.02, teal],
                [0.15, 0.02, gold],
              ],
              10,
            );
          },
          (z) => {
            plate(orchid, z, [
              [-0.045, 0.08],
              [0.045, 0.08],
              [0.03, 0.01],
              [0.09, -0.08],
              [-0.09, -0.08],
              [-0.03, 0.01],
            ]);
          },
          (z) => {
            ball(leaf, -0.03, 0.0, z, 0.055, 0.06, 9);
            ball(coral, 0.05, -0.03, z, 0.045, 0.045, 9);
          },
          (z) => {
            ring(gold, 0, 0, z, 0.0, 0.045);
            for (let i = 0; i < 8; i++)
              at(
                0,
                0,
                z,
                () =>
                  plate(gold, 0, [
                    [-0.014, 0.058],
                    [0.014, 0.058],
                    [0, 0.1],
                  ]),
                0,
                0,
                (i * PI) / 4,
              );
          },
        ];
        for (let i = 0; i < 5; i++) {
          const y = -0.465 + i * 0.232;
          block(i ? mix(mist, milk, 0.3) : straw, 0, y - 0.1, 0.034, 0.78, 0.205, 0.02, 0.04);
          for (let j = 0; j <= i; j++)
            ball(
              i ? plum : coral,
              -0.3 + (j % 3) * 0.07,
              y + (j < 3 ? 0.03 : -0.035),
              0.062,
              0.022,
              0.022,
              8,
            );
          at(0.17, y, 0, () => icon[i](0.062));
          if (!i) {
            tube(
              coral,
              0.014,
              [
                [-0.375, y - 0.09, 0.06],
                [0.375, y - 0.09, 0.06],
                [0.375, y + 0.09, 0.06],
                [-0.375, y + 0.09, 0.06],
                [-0.375, y - 0.09, 0.06],
              ],
              24,
              5,
            );
          }
        }
        at(0, 0.68, 0.0, () => {
          ring(brass, 0, 0, 0.0, 0.0, 0.34, 0, PI);
          ginkgo(gold, bronze, 0, 0.03, 0.02, 0.26);
        });
      },
      0,
      -0.09,
    );
  });
  // Hat salon: velvet dais, turned stands and an awning over x 12-14.
  at(13, 0, 1.02, () => {
    block(night, 0, 0, 0, 2.62, 0.1, 0.8, 0.2);
    block(grape, 0, 0.1, 0, 2.54, 0.2, 0.74, 0.2);
    block(brass, 0, 0.3, 0, 2.58, 0.03, 0.78, 0.2);
    block(orchid, 0, 0.33, 0, 2.48, 0.03, 0.68, 0.2, mix(orchid, blush, 0.2));
    const straws = [straw, cream, honey];
    function hat(x, z, h, r, c, b, kind) {
      turn(
        x,
        0.36,
        z,
        [
          [0, 0.1, walnut],
          [0.03, 0.08, cherry],
          [0.06, 0.022, brass],
          [h - 0.04, 0.02, gold],
          [h, 0.06, brass],
        ],
        12,
      );
      at(
        x,
        0.36 + h,
        z,
        () => {
          skin(
            40,
            10,
            (u, v) => {
              const a = tau * u,
                R = v < 0.5 ? 0.125 * sin(half * min(1, v * 2.6)) : 0.125 + (r - 0.125) * (v - 0.5) * 2;
              const y =
                v < 0.5
                  ? 0.15 * (1 - sq(v * 2) * 0.12) - (v > 0.4 ? (v - 0.4) * 1.2 : 0)
                  : 0.012 +
                    0.035 * sin((v - 0.5) * 5) +
                    (kind ? 0.06 * cos(a * 2) * (v - 0.5) * 2 : 0.015 * cos(a * 3) * (v - 0.5) * 2);
              return [R * cos(a), y, -R * sin(a), c, 0.82 + 0.2 * abs(sin(v * 26))];
            },
            true,
          );
          turn(
            0,
            0.018,
            0,
            [
              [0, 0.133, b, 0.9],
              [0.052, 0.129, b],
            ],
            26,
          );
          kind
            ? ribbon(b, 0.12, 0.06, 0.07, 1.1)
            : (blossom(0.1, 0.07, 0.1, 0.085, coral, gold), blossom(-0.0, 0.06, 0.14, 0.065, cream, gold));
        },
        0.2,
        0.2,
      );
    }
    hat(-0.98, 0.06, 0.34, 0.27, straws[0], berry, 0);
    hat(-0.36, -0.1, 0.62, 0.25, teal, gold, 1);
    hat(0.3, 0.08, 0.36, 0.29, straws[1], plum, 0);
    hat(0.95, -0.06, 0.55, 0.25, orchid, cream, 1);
    // Folded scarves and gloves fill the front of the dais.
    for (const [x, c] of [
      [-0.66, teal],
      [-0.02, coral],
      [0.62, lime],
    ])
      for (let i = 0; i < 3; i++)
        block(mix(c, milk, i * 0.22), x, 0.36 + i * 0.035, 0.2, 0.23 - 0.01 * i, 0.034, 0.16, 0.03);
    // Standing mirror with gold bead.
    // Awning: striped scallops, shallow enough to leave every hat in view.
    for (let i = 0; i < 11; i++) {
      const x = -1.25 + i * 0.25;
      skin(
        6,
        6,
        (u, v) => [
          x + (u - 0.5) * 0.25,
          2.18 - 0.33 * v ** 1.4 - (v > 0.86 ? 0.09 * sin(PI * u) : 0),
          -0.5 + 0.42 * v,
          i % 2 ? cream : berry,
          0.82 + 0.24 * v,
        ],
        true,
      );
      ball(gold, x - 0.125, 1.84, -0.07, 0.018, 0.03, 6);
    }
    tube(
      brass,
      0.024,
      [
        [-1.4, 2.19, -0.5],
        [0, 2.19, -0.5],
        [1.4, 2.19, -0.5],
      ],
      4,
      7,
    );
  });
  finish("Floor guide, hat salon and planting");

  // --- West lounge: a flower stall at z 5 and a velvet settee at z 7.
  at(0.5, 0, 5, () => {
    block(night, 0, 0, 0, 1.86, 0.08, 0.84, 0.36);
    block(teal, 0, 0.08, 0, 1.78, 0.3, 0.76, 0.34);
    block(brass, 0, 0.38, 0, 1.84, 0.035, 0.82, 0.36);
    block(milk, 0, 0.415, 0, 1.88, 0.05, 0.86, 0.37);
    block(walnut, 0, 0.44, 0, 1.62, 0.032, 0.6, 0.28);
    for (let i = 0; i < 7; i++) ginkgo(gold, pine, -0.66 + i * 0.22, 0.17, 0.385, 0.1);
    for (const [i, x] of [-0.62, -0.2, 0.23, 0.64].entries()) {
      const c = [coral, cream, orchid, gold][i];
      foliage(x, 0.44, 0, 0.31, 14, undefined, 0.7);
      for (const u of [-0.17, 0.05]) foliage(x + u, 0.46, 0.19, 0.15, 9, undefined, 0.75);
      for (const u of [-0.12, 0.12])
        blossom(x + u, 0.56, 0.2, 0.06, mix(c, milk, 0.45), c === gold ? berry : gold);
      for (let j = 0; j < 8; j++)
        blossom(
          x + (j ? 0.17 : 0) * cos(j * 2.4),
          0.67 + 0.045 * (j % 3),
          (j ? 0.18 : 0) * sin(j * 2.4),
          0.085,
          j % 4 === 3 ? mix(c, milk, 0.6) : c,
          c === gold ? berry : gold,
        );
    }
  });
  at(0.5, 0, 7, () => {
    for (const x of [-0.78, 0.78])
      for (const z of [-0.28, 0.28])
        turn(
          x,
          0,
          z,
          [
            [0, 0.03, brass],
            [0.1, 0.05, walnut],
            [0.14, 0.05, cherry],
          ],
          8,
        );
    block(walnut, 0, 0.13, 0, 1.84, 0.08, 0.8, 0.2);
    block(brass, 0, 0.2, 0, 1.86, 0.02, 0.82, 0.2);
    for (const x of [-0.43, 0.43])
      skin(
        14,
        14,
        (u, v) => {
          // plump seat cushions
          const a = (u - 0.5) * 2,
            b = (v - 0.5) * 2,
            e = (1 - a ** 6) * (1 - b ** 6);
          return [
            x + a * 0.42,
            0.22 + 0.17 * max(0, e) ** 0.4 + 0.012 * cos(a * 9) * e,
            -b * 0.34 - 0.04,
            mix(berry, coral, 0.12 + 0.12 * e),
            0.66 + 0.44 * max(0, e) ** 0.4,
          ];
        },
        false,
      );
    // Shell back on the south edge, three channels per seat.
    skin(
      72,
      10,
      (u, v) => {
        const x = (u - 0.5) * 1.84,
          f = abs(sin(u * PI * 8));
        return [
          x,
          0.2 + v * (0.36 + 0.2 * sin(PI * u) + 0.02 * f),
          0.27 + 0.05 * f * sin(PI * v) * -1 + 0.03 * v,
          mix(plum, berry, 0.35 + 0.3 * v),
          0.66 + 0.42 * f,
        ];
      },
      true,
    );
    skin(
      72,
      2,
      (u, v) => {
        const x = (u - 0.5) * 1.84,
          f = abs(sin(u * PI * 8));
        return [x, 0.2 + 0.36 + 0.2 * sin(PI * u) + 0.02 * f, 0.3 + 0.1 * v, plum, 1.05];
      },
      true,
    );
    skin(
      72,
      4,
      (u, v) => {
        const x = (u - 0.5) * 1.84,
          f = abs(sin(u * PI * 8));
        return [x, 0.1 + v * (0.46 + 0.2 * sin(PI * u) + 0.02 * f), 0.4, plum, 0.6 + 0.3 * v];
      },
      false,
    );
    tube(
      gold,
      0.02,
      Array.from({ length: 49 }, (_, i) => {
        const u = i / 48;
        return [(u - 0.5) * 1.86, 0.57 + 0.2 * sin(PI * u) + 0.02 * abs(sin(u * PI * 8)), 0.295];
      }),
      64,
      6,
    );
    for (const s of sides) {
      at(
        s * 0.88,
        0.24,
        -0.02,
        () =>
          turn(
            0,
            -0.3,
            0,
            [
              [0, 0.085, plum],
              [0.04, 0.1, berry],
              [0.56, 0.1, berry],
              [0.6, 0.08, plum],
            ],
            14,
          ),
        0,
        half,
      );
      at(
        s * 0.88,
        0.24,
        -0.33,
        () => {
          ring(gold, 0, 0, 0, 0.05, 0.07);
        },
        PI,
      );
    }
    for (const [x, c, r] of [
      [-0.68, teal, 0.25],
      [0.66, gold, -0.3],
    ])
      at(
        x,
        0.45,
        0.1,
        () => {
          skin(
            10,
            10,
            (u, v) => {
              const a = (u - 0.5) * 2,
                b = (v - 0.5) * 2,
                e = max(0, (1 - a * a) * (1 - b * b));
              return [
                a * 0.18 * (1 - 0.1 * b * b),
                b * 0.17 * (1 - 0.1 * a * a),
                0.07 * e ** 0.5,
                c,
                0.8 + 0.3 * e,
              ];
            },
            false,
          );
          ginkgo(milk, c, 0, -0.05, 0.075, 0.09);
        },
        PI + r,
        0.45,
      );
  });
  finish("Flower stall and shell-backed settee");

  // --- East vitrines, framing the gap at x 15.
  function vitrine(x, w, items) {
    at(x, 0, 7, () => {
      block(night, 0, 0, 0, w, 0.08, 0.8, 0.16);
      block(plum, 0, 0.08, 0, w - 0.06, 0.34, 0.74, 0.15);
      block(brass, 0, 0.42, 0, w, 0.035, 0.8, 0.16);
      block(mix(teal, celadon, 0.35), 0, 0.455, 0, w - 0.08, 0.03, 0.7, 0.14);
      const m = Math.round(w / 0.3);
      for (let i = 0; i < m; i++) ginkgo(gold, bronze, ((i + 0.5 - m / 2) * (w - 0.2)) / m, 0.21, 0.375, 0.1);
      // Only the frame of the case is modelled: opaque glass would hide it.
      const X = w / 2 - 0.07,
        Z = 0.33;
      for (const s of sides)
        for (const t of sides)
          turn(
            s * X,
            0.48,
            t * Z,
            [
              [0, 0.03, bronze],
              [0.03, 0.018, brass],
              [0.42, 0.018, gold],
              [0.45, 0.035, brass],
            ],
            8,
          );
      for (const t of sides) {
        tube(
          brass,
          0.02,
          [
            [-X, 0.93, t * Z],
            [0, 0.93, t * Z],
            [X, 0.93, t * Z],
          ],
          3,
          6,
        );
        tube(
          brass,
          0.02,
          [
            [t * X, 0.93, -Z],
            [t * X, 0.93, 0],
            [t * X, 0.93, Z],
          ],
          3,
          6,
        );
      }
      for (const s of sides) for (const t of sides) ball(gold, s * X, 0.965, t * Z, 0.034, 0.04, 8);
      at(0, 0.485, 0, items);
    });
  }
  function bottle(x, z, s, c, cap) {
    turn(
      x,
      0,
      z,
      [
        [0, 0.07 * s, c, 0.75],
        [0.02 * s, 0.085 * s, c],
        [0.13 * s, 0.08 * s, mix(c, milk, 0.25), 1.15],
        [0.17 * s, 0.035 * s, c],
        [0.2 * s, 0.03 * s, gold],
        [0.215 * s, 0.045 * s, cap],
        [0.27 * s, 0.03 * s, cap],
        [0.29 * s, 0.005, cap],
      ],
      12,
    );
  }
  vitrine(14, 0.92, () => {
    turn(
      0,
      0,
      0,
      [
        [0, 0.24, berry],
        [0.03, 0.24, rose],
        [0.06, 0.2, berry],
      ],
      22,
    );
    bottle(0, 0, 1.15, coral, gold);
    for (let i = 0; i < 6; i++)
      bottle(
        0.27 * cos((i * tau) / 6 + 0.5),
        0.2 * sin((i * tau) / 6 + 0.5),
        0.72,
        [sky, lime, orchid][i % 3],
        milk,
      );
  });
  vitrine(16.5, 1.88, () => {
    for (const [i, x] of [-0.62, -0.2, 0.24, 0.65].entries()) {
      turn(
        x,
        0,
        -0.08,
        [
          [0, 0.13, walnut],
          [0.03, 0.12, cherry],
          [0.05, 0.05, brass],
          [0.12 + 0.03 * (i % 2), 0.04, gold],
          [0.14 + 0.03 * (i % 2), 0.13, milk],
          [0.16 + 0.03 * (i % 2), 0.12, cream],
        ],
        18,
      );
      const y = 0.17 + 0.03 * (i % 2);
      if (i === 0)
        for (let j = 0; j < 14; j++) {
          const a = (tau * j) / 14;
          ball(j === 3 ? gold : milk, x + 0.09 * cos(a), y + 0.02, -0.08 + 0.075 * sin(a), 0.022, 0.022, 7);
        }
      if (i === 1)
        turn(
          x,
          y,
          -0.08,
          [
            [0, 0.05, brass],
            [0.03, 0.07, gold],
            [0.06, 0.1, brass],
            [0.13, 0.12, sky, 1.2],
            [0.18, 0.04, mist, 1.3],
            [0.2, 0.002, milk],
          ],
          8,
        );
      if (i === 2) {
        at(
          x,
          y + 0.09,
          -0.08,
          () => {
            ring(gold, 0, 0, 0.012, 0.05, 0.085);
            ring(milk, 0, 0, 0.01, 0, 0.052);
            ring(bronze, 0, 0, -0.01, 0, 0.085);
            plate(ink, 0.016, [
              [-0.004, 0],
              [0, 0.045],
              [0.004, 0],
            ]);
            plate(ink, 0.016, [
              [0, -0.004],
              [0.034, 0.014],
              [0, 0.005],
            ]);
          },
          0,
          -0.5,
        );
      }
      if (i === 3) {
        ball(berry, x, y + 0.05, -0.08, 0.07, 0.06, 12);
        ribbon(gold, x, y + 0.1, -0.08, 0.7);
      }
    }
    for (const x of [-0.42, 0.02, 0.45]) {
      block(berry, x, 0, 0.19, 0.22, 0.035, 0.13, 0.03, rose);
      ball(gold, x - 0.04, 0.05, 0.19, 0.02, 0.02, 7);
      ball(mist, x + 0.04, 0.05, 0.19, 0.02, 0.02, 7);
    }
  });
  finish("Perfume and jewellery vitrines");
}
