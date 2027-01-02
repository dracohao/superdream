// Lilycove Department Store, fourth floor: the disc hall. Sealed technical
// machines climb the back wall in spectral order around an engaged brass
// carousel, below a stained rose window. Fish-scale paving catches the light
// thrown off all those discs.
export const name = "Lilycove City · Department Store 4F";
export const indoor = true;
// Gentleman, shopper, youngster, left clerk, right clerk. All stay live.
export const actors = { 1: 8, 2: 4, 3: 3, 4: 4, 5: 4 };

export default function discHall({ T, root, map, random }) {
  const { PI, sin, cos, abs, min, max, hypot, exp, atan2, sqrt, ceil } = Math;
  const half = PI / 2,
    tau = 2 * PI,
    sides = [-1, 1];
  const night = 0x171a3a,
    indigo = 0x283378,
    iris = 0x5551ad,
    lilac = 0xb9a5e6;
  const walnut = 0x5a2a2b,
    cherry = 0x97432f,
    honey = 0xd98743,
    amber = 0xffbd5e;
  const cream = 0xffedd0,
    milk = 0xfffaec,
    blush = 0xf4c9bd,
    coral = 0xf25f4b;
  const wine = 0x96264a,
    teal = 0x167f86,
    mint = 0x83dcc0,
    silver = 0xc9d6e6;
  const leaf = 0x2f8a4b,
    fresh = 0x8ac43d;
  const bronze = 0x9a5c2c,
    brass = 0xdfa13f,
    gold = 0xffe092;
  const metal = new Set([bronze, brass, gold]);
  const tint = (c, k) => new T.Color(c).multiplyScalar(k);
  const mix = (a, b, t) => new T.Color(a).lerp(new T.Color(b), t);
  const glow = tint(0xffe3a0, 1.9);
  const sq = (x) => x * x,
    jitter = (r) => (2 * random() - 1) * r;
  const clamp = (x, a = 0, b = 1) => min(b, max(a, x));
  const hue = (h, s = 0.86, l = 0.6) => new T.Color().setHSL(((h % 1) + 1) % 1, s, l, T.SRGBColorSpace);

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
  // A slab facing +Z, centred in x and y with its back at z.
  const tablet = (c, x, y, z, w, h, d, r = 0.04, face = c) =>
    at(x, y, z, () => block(c, 0, 0, 0, w, d, h, r, face), 0, half);
  const line = (c, x, y, z, u, v, w) => {
    // flat stroke in XY
    const l = hypot(u - x, v - y) || 1,
      a = ((-(v - y) / l) * w) / 2,
      b = (((u - x) / l) * w) / 2;
    plate(c, z, [
      [x - a, y - b],
      [u - a, v - b],
      [u + a, v + b],
      [x + a, y + b],
    ]);
  };

  // --- Technical machines
  // Elemental lacquers, arranged around the spectrum for the displays.
  const lacquer = [
    0xe8344a, 0xf4622d, 0xf09a38, 0xf7c52f, 0xc9cf3a, 0x6cc246, 0x2fa968, 0x35b8ae, 0x58c6ee, 0x3d83ea,
    0x5659dd, 0x8a5be0, 0xb657cf, 0xee6bb0, 0xd7b48a, 0x9aa9bd, 0x4e4668,
  ];
  // Diffraction is confined to two opposed fans, as on a real pressed disc,
  // so the lacquer still carries the element.
  function disc(c, r, turn0 = 0.7, m = 30, fine = true) {
    const stops = fine
      ? [
          [1, 0.55, -0.02],
          [0.985, 1.25, 0.006],
          [0.93, 0.8, 0.006],
          [0.9, 1.05, 0.004],
          [0.66, 0.98, 0.004],
          [0.4, 0.9, 0.004],
          [0.375, 1.3, 0.012],
          [0.3, 1.12, 0.012],
          [0.285, 0.6, 0.006],
          [0.15, 0.8, 0.006],
        ]
      : [
          [1, 0.6, -0.01],
          [0.97, 1.2, 0.006],
          [0.66, 0.98, 0.004],
          [0.4, 0.92, 0.004],
          [0.37, 1.25, 0.012],
          [0.15, 1, 0.01],
        ];
    const base = P.length / 3;
    for (const [s, k, z] of stops)
      for (let j = 0; j < m; j++) {
        const a = (tau * j) / m;
        let d = (((a - turn0) % PI) + PI) % PI;
        if (d > half) d -= PI;
        const fan = exp(-sq(sq(d / 0.55))),
          core = exp(-sq((d + 0.1) / 0.13));
        const band =
          s < 0.38
            ? mix(silver, milk, 0.5)
            : mix(mix(c, milk, 0.06), hue(0.5 - d * 0.85 + s * 0.16, 0.95, 0.62), 0.82 * fan).lerp(
                new T.Color(milk),
                0.62 * core,
              );
        const shade = 0.8 + 0.28 * cos(2 * (a - turn0));
        pt(
          band,
          r * s * cos(a),
          r * s * sin(a),
          z * r * 3,
          0.25 * cos(a) * (s > 0.97),
          0.25 * sin(a) * (s > 0.97),
          1,
          k * (s < 0.38 ? 1 : shade + 0.45 * core + 0.2 * fan),
        );
      }
    for (let i = 1; i < stops.length; i++) loop(base + (i - 1) * m, base + i * m, m);
    const o = pt(night, 0, 0, 0.004, 0, 0, 1, 0.8),
      s = P.length / 3;
    for (let j = 0; j < m; j++)
      pt(night, r * 0.15 * cos((tau * j) / m), r * 0.15 * sin((tau * j) / m), 0.004, 0, 0, 1, 0.8);
    for (let j = 0; j < m; j++) F.push(o, s + j, s + ((j + 1) % m));
  }
  // Sealed case. Origin is the foot, the lid faces +Z.
  let serial = 0;
  function caseOf(i, s = 0.44, lean = -0.4) {
    const c = lacquer[((i % 17) + 17) % 17],
      t = 0.55 + 0.35 * sin(2.4 * serial++);
    at(
      0,
      0.01,
      0,
      () => {
        tablet(mix(c, night, 0.55), 0, s / 2, -0.035, s, s, 0.05, (0.045 * s) / 0.44, gold);
        tablet(night, 0, s / 2, 0.012, s * 0.9, s * 0.9, 0.008, 0.035, mix(c, night, 0.62));
        at(0, s * 0.525, 0.028, () => disc(c, s * 0.39, t, 26, s > 0.4));
        // Hinge, colour tag and the corner reflections in the clear lid.
        block(brass, 0, -0.006, -0.012, s * 0.5, 0.02, 0.08, 0.008);
        tablet(c, 0, s * 0.075, 0.02, s * 0.42, s * 0.07, 0.012, 0.012, mix(c, milk, 0.25));
        const z = 0.052,
          g = tint(milk, 1.12);
        plate(g, z, [
          [-0.42 * s, 0.74 * s],
          [-0.42 * s, 0.67 * s],
          [-0.2 * s, 0.93 * s],
          [-0.27 * s, 0.93 * s],
        ]);
        plate(g, z, [
          [-0.42 * s, 0.62 * s],
          [-0.42 * s, 0.6 * s],
          [-0.13 * s, 0.93 * s],
          [-0.155 * s, 0.93 * s],
        ]);
        plate(g, z, [
          [0.42 * s, 0.2 * s],
          [0.42 * s, 0.27 * s],
          [0.31 * s, 0.1 * s],
          [0.36 * s, 0.1 * s],
        ]);
      },
      0,
      lean,
    );
  }

  // Foliage: folded, arching blades from a common root.
  function blade(c, a, l, h, w, x = 0, y = 0, z = 0) {
    at(
      x,
      y,
      z,
      () =>
        skin(
          2,
          5,
          (u, v) => {
            const q = 2 * u - 1,
              W = w * sin(PI * min(1, 0.1 + 0.9 * v)) ** 0.8;
            return [
              q * W,
              h * v + 0.55 * l * v * (1 - v) - abs(q) * W * 0.45,
              l * v,
              c,
              0.5 + 0.68 * v + (u === 0.5 ? 0.2 : 0),
            ];
          },
          true,
        ),
      a,
    );
  }
  function flower(c, x, y, z, r, a = 0) {
    at(
      x,
      y,
      z,
      () => {
        for (let j = 0; j < 5; j++)
          at(
            0,
            0,
            0,
            () =>
              skin(
                2,
                3,
                (u, v) => {
                  const q = 2 * u - 1,
                    W = r * 0.46 * sin(PI * (0.12 + 0.8 * v));
                  return [q * W, r * 0.34 * sin(v * 2.1) - abs(q) * r * 0.06, r * v, c, 0.72 + 0.42 * v];
                },
                true,
              ),
            (j * tau) / 5,
          );
        ball(gold, 0, r * 0.2, 0, r * 0.2, r * 0.17, 6);
      },
      a,
      0.55,
    );
  }
  function planter(x, z, s, petal, pot = teal) {
    at(
      x,
      0,
      z,
      () => {
        turn(
          0,
          0,
          0,
          [
            [0, 0.19, night],
            [0.05, 0.23, brass],
            [0.09, 0.2, pot, 0.7],
            [0.24, 0.3, pot, 1],
            [0.37, 0.31, pot, 1.15],
            [0.44, 0.26, pot, 0.9],
            [0.46, 0.31, brass],
            [0.52, 0.31, gold],
            [0.5, 0.25, walnut, 0.5],
          ],
          20,
          (t, i) => (i > 1 && i < 6 ? 1 + 0.03 * cos(t * 10) : 1),
        );
        for (let i = 0; i < 22; i++)
          blade(
            [leaf, 0x1f6d4b, fresh, 0x4fa53c][i % 4],
            i * 2.4 + jitter(0.2),
            0.5 - 0.014 * i + jitter(0.05),
            0.1 + 0.027 * i,
            0.075,
            0,
            0.48,
          );
        for (let i = 0; i < 6; i++) {
          const a = i * 2.4 + 0.5,
            r = 0.12 + (0.17 * ((i * 7) % 5)) / 5,
            h = 0.86 + 0.1 * sin(i * 3);
          tube(
            leaf,
            0.011,
            [
              [0, 0.5, 0],
              [r * 0.4 * sin(a), 0.5 + (h - 0.5) * 0.6, r * 0.4 * cos(a)],
              [r * sin(a), h, r * cos(a)],
            ],
            4,
            4,
          );
          flower(i % 3 ? petal : cream, r * sin(a), h, r * cos(a), 0.12, a);
        }
      },
      0,
      0,
      0,
      s,
    );
  }
  // Pressed numerals on a disc-shaped plaque.
  function numeral(n, s, c = milk) {
    const w = 0.085 * s,
      z = 0.05;
    const runs = {
      3: [
        [
          [-0.2, 0.3],
          [-0.07, 0.36],
          [0.08, 0.35],
          [0.18, 0.25],
          [0.15, 0.1],
          [0, 0.03],
          [0.17, -0.04],
          [0.21, -0.2],
          [0.1, -0.33],
          [-0.07, -0.35],
          [-0.22, -0.27],
        ],
      ],
      4: [
        [
          [0.1, -0.36],
          [0.1, 0.36],
          [-0.24, -0.12],
          [0.25, -0.12],
        ],
      ],
      5: [
        [
          [0.2, 0.34],
          [-0.15, 0.34],
          [-0.19, 0.02],
          [0, 0.09],
          [0.17, 0.02],
          [0.22, -0.15],
          [0.13, -0.31],
          [-0.04, -0.36],
          [-0.21, -0.28],
        ],
      ],
    }[n];
    for (const r of runs)
      for (let i = 1; i < r.length; i++) {
        line(c, r[i - 1][0] * s, r[i - 1][1] * s, z, r[i][0] * s, r[i][1] * s, w);
        for (const q of [r[i - 1], r[i]]) ring(c, q[0] * s, q[1] * s, z, 0, w / 2, 0, tau, 8);
      }
  }
  function plaque(n, c, r) {
    at(0, 0, 0, () => {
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
              [-0.06, r * 0.98, bronze],
              [0, r * 1.08, brass],
              [0.03, r * 1.02, gold],
              [0.03, r * 0.9, c, 0.8],
              [0.036, 0.001, c, 1.1],
            ],
            36,
          ),
        0,
        half,
      );
      for (let i = 0; i < 24; i++)
        ball(gold, r * 0.96 * cos((tau * i) / 24), r * 0.96 * sin((tau * i) / 24), 0.035, 0.022, 0.022, 5);
      numeral(n, r * 1.35);
    });
  }

  // --- Plan
  const south = map.height - 0.5,
    mid = (map.width - 1) / 2,
    face = 0.5;
  const lift = map.warps.find((w) => w.to === "13.22").x;
  const up = map.warps.find((w) => w.to === "13.20").x,
    down = map.warps.find((w) => w.to === "13.18").x;
  const hub = 7.8,
    bays = [4.9, 10.7],
    bayW = 2.62;

  // --- Floor. Overlapping scales, shaded in map space.
  const solids = [];
  for (let z = 1; z < map.height; z++)
    for (let x = 0; x < map.width; x++) if (map.solid(x, z)) solids.push([x, z]);
  // Spectral caustic below the rose window and warm spill from the cabinets.
  function lit(c, x, z, k = 1) {
    let d = 3;
    for (const [u, v] of solids) d = min(d, hypot(max(0, abs(x - u) - 0.42), max(0, abs(z - v) - 0.42)));
    const r = hypot((x - hub) * 0.8, z + 0.6),
      a = atan2(z + 0.6, (x - hub) * 0.8);
    const ray = 0.55 + 0.45 * cos(a * 22) ** 2,
      veil = clamp((a - 0.45) * 4) * clamp((PI - 0.45 - a) * 4);
    const band = clamp((r - 2.75) / 1.5),
      on = exp(-sq(sq((r - 3.5) / 0.86))) * veil * ray;
    let warm = 0;
    for (const u of [...bays, lift, up, down]) warm += exp(-sq((x - u) / 1.25) - sq((z - 1.7) / 0.9));
    const g = 0.9 - 0.5 * exp(-4 * d) + 0.17 * warm + 0.22 * on + 0.03 * sin(x * 1.3 + z) * cos(z * 1.7);
    const q = new T.Color(c).lerp(hue(0.97 - band * 0.8, 0.9, 0.74), 0.42 * on).multiplyScalar(g * k);
    q.r *= 1 + 0.07 * warm;
    q.b *= 1 - 0.18 * min(1, warm);
    return q;
  }
  const R = 0.4,
    top0 = (u) => sqrt(max(0, 1 - u * u)),
    slate = [
      mix(cream, blush, 0.35),
      mix(cream, lilac, 0.42),
      mix(cream, blush, 0.75),
      mix(cream, lilac, 0.2),
    ];
  for (let j = 0; j <= 19; j++)
    for (let i = -1; i <= 23; i++) {
      const cx = -0.5 + i * 2 * R + (j % 2) * R,
        cz = -0.1 + j * R;
      if (cx < -0.5 - R || cx > 17.5 + R) continue;
      const c = mix(slate[(i * 3 + j * 5 + 40) % 4], milk, random() * 0.28),
        side = (v) => -1 + top0(1 - abs(v));
      const fit = (x, z) => [clamp(x, -0.5, 17.5), clamp(z, face - 0.01, south)];
      const draw = (c, y, lo, hi, rows, cols, k) => {
        // u across, v from the southern cusp to the crown
        skin(
          cols,
          rows,
          (u, v) => {
            const q = -cos(PI * u),
              a = lo(q),
              b = hi(q);
            const [x, z] = fit(cx + q * R, cz - (a + (b - a) * v) * R);
            return [x, y, z, lit(c, x, z, k * (0.95 + 0.1 * v)), 1];
          },
          false,
        );
      };
      if (cz - R > south || cz + R < face) continue;
      draw(c, 0, side, top0, 3, 8, 1);
      // Brass-lipped crown and one engraved groove.
      const crest = (s, w, c, y, k) => {
        const base = P.length / 3;
        let n = 0;
        for (let h = 0; h <= 12; h++) {
          const a = (PI * h) / 12;
          for (const e of [s, s - w]) {
            const [x, z] = fit(cx + e * R * cos(a), cz - e * R * sin(a));
            pt(lit(c, x, z, k), x, y, z, 0, 1, 0);
          }
          if (h) {
            const q = base + 2 * h;
            F.push(q - 2, q, q + 1, q - 2, q + 1, q - 1);
          }
        }
      };
      crest(1, 0.05, mix(brass, blush, 0.3), 0.004, 0.98);
      crest(0.7, 0.035, mix(c, honey, 0.4), 0.003, 0.95);
    }
  // Grout bed closes the hairlines between neighbouring curves.
  skin(
    72,
    28,
    (u, v) => {
      const x = -0.5 + 18 * u,
        z = face + (south - face) * v;
      return [x, -0.006, z, lit(mix(cream, blush, 0.5), x, z)];
    },
    true,
  );
  // Stepped plinth under the cutaway edge.
  for (const [y, h, o, c] of [
    [-0.7, 0.2, 0.12, night],
    [-0.5, 0.28, 0.2, indigo],
    [-0.22, 0.05, 0.27, brass],
    [-0.17, 0.14, 0.19, walnut],
    [-0.034, 0.024, 0.1, brass],
  ]) {
    block(c, mid, y, south + o / 2, 18 + 2 * o, h, o, 0.03);
    for (const s of sides) block(c, mid + s * (9 + o / 2), y, 3.5, o, h, 8.02, 0.03);
  }
  finish("Fish-scale paving, spectral caustic and plinth");

  // Customers' runner: midnight wool, woven with overlapping grooves.
  at(8, 0, 3.98, () => {
    const W = 2.55,
      D = 0.52;
    const oval = (s, t) => {
      const q = (a) => Math.sign(a) * abs(a) ** 0.42;
      return [s * q(cos(t)), s * q(sin(t))];
    };
    for (const [s, y, c, k] of [
      [1, 0.006, brass, 0.8],
      [0.985, 0.009, wine, 1],
      [0.945, 0.012, gold, 0.95],
      [0.93, 0.014, indigo, 0.9],
    ])
      skin(
        56,
        3,
        (u, v) => {
          const [a, b] = oval(1, tau * u);
          const f = v;
          const e = (1 - s) * W;
          return [a * (W - e) * f, y, b * (D - e) * f, mix(c, iris, c === indigo ? 0.3 * (1 - f) : 0), k];
        },
        true,
      );
    for (let i = -3; i <= 3; i++)
      at(
        i * 0.68,
        0.018,
        0,
        () => {
          for (const [r, c] of [
            [0.36, brass],
            [0.27, lilac],
            [0.18, coral],
            [0.09, gold],
          ])
            ring(c, 0, 0, r * 0.01, r - 0.022, r, 0, tau, 30);
          for (let j = 0; j < 8; j++)
            line(
              i % 2 ? lilac : gold,
              0.12 * cos((j * tau) / 8),
              0.12 * sin((j * tau) / 8),
              0,
              0.23 * cos((j * tau) / 8),
              0.23 * sin((j * tau) / 8),
              0.016,
            );
        },
        0,
        -half,
      );
    for (const s of sides)
      for (let i = 0; i < 17; i++)
        block(i % 2 ? gold : cream, s * (W + 0.035), 0.002, (i - 8) * 0.055, 0.09, 0.008, 0.022, 0.004);
  });
  // Inlaid arrows on the three warp approaches.
  for (const [x, dir, c] of [
    [lift, 1, wine],
    [up, 1, coral],
    [down, -1, teal],
  ])
    at(x, 0.006, 1.02, () => {
      for (const [w, h, q, y] of [
        [0.84, 0.92, brass, 0],
        [0.79, 0.87, c, 0.004],
        [0.67, 0.75, gold, 0.007],
        [0.645, 0.725, c, 0.01],
      ])
        skin(
          24,
          2,
          (u, v) => {
            const a = tau * u,
              f = (t) => Math.sign(t) * abs(t) ** 0.35;
            return [(w / 2) * v * f(cos(a)), y, (h / 2) * v * f(sin(a)), q, 0.88 + 0.12 * v];
          },
          true,
        );
      for (const o of [-0.12, 0.06])
        for (const s of sides)
          at(0, 0.014, o, () => line(milk, 0, dir * 0.08, 0, s * 0.17, -dir * 0.06, 0.05), 0, -half);
    });
  finish("Runner and landing inlays");

  // --- Low side parapets.
  for (const s of sides)
    at(mid + s * 9.12, 0, 4.5, () => {
      block(night, 0, 0, 0, 0.2, 0.09, 6.1, 0.03);
      block(indigo, 0, 0.09, 0, 0.15, 0.36, 6.06, 0.03);
      block(brass, 0, 0.45, 0, 0.19, 0.03, 6.1, 0.03);
      block(walnut, 0, 0.48, 0, 0.23, 0.09, 6.14, 0.09, cherry);
      for (let i = 0; i < 7; i++)
        at(
          -s * 0.08,
          0.27,
          -2.6 + i * 0.866,
          () => {
            for (const [r, c] of [
              [0.15, brass],
              [0.1, lilac],
              [0.05, gold],
            ])
              ring(c, 0, 0, 0.006, r - 0.018, r, 0, tau, 24);
            line(brass, -0.4, 0, 0.005, -0.17, 0, 0.016);
            line(brass, 0.17, 0, 0.005, 0.4, 0, 0.016);
          },
          -s * half,
        );
    });

  // --- Wall. Indigo silk with overlapping gilt grooves over a walnut dado.
  const wallTop = 2.62;
  function wall(x0, x1, y0 = 0) {
    const w = x1 - x0,
      x = (x0 + x1) / 2;
    if (y0 < 0.1) {
      block(night, x, 0, 0.36, w, 0.15, 0.4, 0.02);
      block(walnut, x, 0.15, 0.34, w, 0.64, 0.3, 0.02);
      const n = max(1, Math.round(w / 0.55));
      for (let i = 0; i < n; i++) {
        const u = x0 + (w * (i + 0.5)) / n;
        tablet(cherry, u, 0.47, 0.485, w / n - 0.07, 0.5, 0.022, 0.04, honey);
        tablet(walnut, u, 0.47, 0.5, w / n - 0.17, 0.4, 0.018, 0.03, cherry);
      }
      block(brass, x, 0.79, 0.37, w, 0.035, 0.36, 0.02);
    }
    const y1 = max(0.82, y0),
      h = wallTop - 0.32 - y1;
    block(night, x, y1, 0.24, w, h + 0.32, 0.46, 0.01);
    skin(
      ceil(w * 5),
      6,
      (u, v) => [
        x0 + w * u,
        y1 + h * v,
        0.476,
        mix(indigo, iris, 0.12 + 0.5 * v),
        0.72 + 0.42 * v + 0.05 * sin(u * w * 60),
      ],
      false,
    );
    // Half-drop pattern, clipped to the panel.
    for (let j = 0; j * 0.3 < h; j++)
      for (let i = 0; i <= ceil(w / 0.6); i++) {
        const cx = x0 + i * 0.6 + (j % 2) * 0.3 - 0.15,
          cy = y1 + j * 0.3;
        for (const [r, c] of [
          [0.285, brass],
          [0.2, lilac],
          [0.115, gold],
        ])
          for (let q = 0; q < 14; q++) {
            const a = (PI * q) / 14,
              b = (PI * (q + 1)) / 14,
              X = [cx + r * cos(a), cx + r * cos(b)];
            if (min(...X) < x0 + 0.02 || max(...X) > x1 - 0.02 || cy + r * max(sin(a), sin(b)) > y1 + h)
              continue;
            ring(c, cx, cy, 0.483, r - 0.012, r, a, b, 1, 0.85);
          }
      }
    // Cornice with bead course.
    block(cream, x, 2.3, 0.38, w, 0.09, 0.36, 0.02);
    block(brass, x, 2.39, 0.42, w, 0.03, 0.46, 0.02);
    skin(
      ceil(w * 3),
      5,
      (u, v) => [
        x0 + w * u,
        2.42 + 0.15 * v,
        0.6 + 0.12 * sin(half * v),
        mix(walnut, cherry, v),
        0.85 + 0.3 * v,
      ],
      false,
    );
    for (let i = 0, m = max(1, Math.round(w / 0.19)); i < m; i++)
      ball(gold, x0 + (w * (i + 0.5)) / m, 2.345, 0.57, 0.03, 0.03, 6);
  }
  function pilaster(x, z = 0.62, h = 2.3) {
    at(x, 0, z, () => {
      block(night, 0, 0, 0, 0.36, 0.16, 0.34, 0.05);
      block(brass, 0, 0.16, 0, 0.33, 0.04, 0.31, 0.05);
      skin(
        24,
        8,
        (u, v) => {
          const t = (u - 0.5) * (PI + 0.6),
            r = 0.135 * (1 - 0.05 * v) * (1 - 0.07 * abs(sin(t * 6)));
          return [
            r * sin(t),
            0.2 + v * (h - 0.42),
            r * cos(t),
            mix(cherry, honey, 0.2 + 0.4 * v),
            0.7 + 0.4 * abs(cos(t * 6)),
          ];
        },
        false,
      );
      turn(
        0,
        h - 0.24,
        0,
        [
          [0, 0.13, brass],
          [0.04, 0.16, gold],
          [0.07, 0.13, bronze],
          [0.17, 0.16, brass],
          [0.22, 0.21, gold],
          [0.25, 0.19, brass],
        ],
        16,
      );
      for (const s of [-1, 0, 1])
        at(
          0.14 * sin(s * 0.8),
          h - 0.12,
          0.15 * cos(s * 0.8),
          () => {
            ring(gold, 0, 0, 0, 0, 0.055, 0, tau, 12);
            ring(coral, 0, 0, 0.006, 0, 0.03, 0, tau, 10);
          },
          s * 0.8,
        );
    });
  }
  const L = hub - 1.5,
    Rr = hub + 1.5,
    gap = 0.68;
  wall(-0.5, lift - 1.02);
  wall(lift + 1.02, L);
  wall(Rr, up - gap);
  wall(up + gap, down - gap);
  wall(down + gap, 17.5);
  wall(lift - 1.02, lift + 1.02, 2.02);
  wall(up - gap, up + gap, 2.02);
  wall(down - gap, down + gap, 2.02);
  for (const [a, b] of [
    [-0.5, L],
    [Rr, 17.5],
  ]) {
    // unbroken coping
    block(brass, (a + b) / 2, 2.56, 0.5, b - a, 0.04, 0.5, 0.02);
    block(night, (a + b) / 2, 2.6, 0.44, b - a, 0.05, 0.46, 0.02, indigo);
    block(brass, (a + b) / 2, 2.645, 0.3, b - a - 0.08, 0.018, 0.05, 0.01);
  }
  for (const x of [L - 0.02, Rr + 0.02]) pilaster(x, 0.68, 2.62);
  for (const x of [3.3, -0.28]) pilaster(x);
  finish("Gilt-groove silk, walnut dado and cornice");

  // --- Rose window in an arched gable, above the carousel.
  at(hub, 0, 0, () => {
    const cy = 2.66,
      r0 = 1.12,
      W = 1.5;
    // Masonry with an arched head, set behind the leading.
    const head = (u) => 2.62 + 1.3 * sqrt(max(0, 1 - sq(u / 1.5))) ** 1.0;
    skin(
      48,
      8,
      (u, v) => {
        const x = W * (2 * u - 1);
        return [x, head(x) * v, 0.46, mix(night, iris, 0.12 + 0.62 * v), 0.7 + 0.5 * v];
      },
      false,
    );
    skin(
      48,
      1,
      (u, v) => {
        const x = -W * cos(PI * u),
          y = 2.62 + 1.3 * sin(PI * u);
        return [x, y, 0.24 + 0.36 * v, cherry, 0.9 + 0.25 * v];
      },
      true,
    );
    for (const [r, z, q, c] of [
      [0.05, 0.6, 1.3, brass],
      [0.032, 0.64, 1.22, gold],
    ])
      tube(
        c,
        r,
        Array.from({ length: 25 }, (_, i) => [
          -(W - 1.3 + q) * cos((PI * i) / 24),
          2.62 + q * sin((PI * i) / 24),
          z,
        ]),
        60,
        7,
      );
    for (let i = 1; i < 24; i++) {
      const a = (PI * i) / 24;
      ball(i % 2 ? gold : cream, 1.42 * cos(a), 2.62 + 1.22 * sin(a), 0.66, 0.035, 0.035, 7);
    }
    for (const s of sides)
      at(s * 1.17, 0, 0.46, () => {
        tablet(brass, 0, 0.98, 0, 0.44, 1.42, 0.02, 0.06);
        tablet(night, 0, 0.98, 0.014, 0.4, 1.38, 0.014, 0.05, mix(indigo, iris, 0.35));
        for (let i = 0; i < 4; i++)
          for (const [r, c] of [
            [0.15, brass],
            [0.1, lilac],
            [0.05, coral],
          ])
            ring(c, 0, 0.45 + i * 0.35, 0.032, r - 0.014, r, 0, tau, 24);
        for (let i = 0; i < 3; i++) line(gold, 0, 0.61 + i * 0.35, 0.032, 0, 0.64 + i * 0.35, 0.05);
      });
    at(0, cy, 0.47, () => {
      ring(night, 0, 0, 0.004, 0, r0, 0, tau, 64);
      // Two courses of glass: broad spectral petals, then pale crescents.
      const n = 16;
      for (let i = 0; i < n; i++) {
        const a = (tau * (i + 0.5)) / n + half,
          g = 0.055;
        skin(
          6,
          6,
          (u, v) => {
            const t = (2 * u - 1) * (PI / n - 0.028 / (0.36 + 0.4 * v)),
              r = 0.33 + (0.43 + 0.09 * cos((2 * u - 1) * half)) * v;
            return [
              r * cos(a - t),
              r * sin(a - t),
              0.012,
              mix(hue(-i / n + 0.02, 0.9, 0.6), milk, 0.1 + 0.3 * sq(1 - v)),
              1.02 + 0.55 * v,
            ];
          },
          false,
        );
        const b = (tau * i) / n + half;
        at(0.93 * cos(b), 0.93 * sin(b), 0.014, () => {
          ring(hue(-(i - 0.5) / n + 0.04, 0.8, 0.76), 0, 0, 0, 0, 0.115, 0, tau, 16, 1.35);
          ring(milk, 0, 0, 0.004, 0.0, 0.04, 0, tau, 10, 1.4);
          tube(
            brass,
            0.012,
            Array.from({ length: 13 }, (_, j) => [
              0.122 * cos((tau * j) / 12),
              0.122 * sin((tau * j) / 12),
              0.01,
            ]),
            14,
            5,
          );
        });
        tube(
          brass,
          0.014,
          [
            [0.31 * cos(b), 0.31 * sin(b), 0.03],
            [0.56 * cos(b), 0.56 * sin(b), 0.04],
            [0.8 * cos(b), 0.8 * sin(b), 0.03],
          ],
          4,
          5,
        );
      }
      for (const [r, w, c] of [
        [1.08, 0.045, brass],
        [0.3, 0.03, gold],
        [1.0, 0.012, gold],
      ])
        tube(
          c,
          w,
          Array.from({ length: 49 }, (_, i) => [r * cos((tau * i) / 48), r * sin((tau * i) / 48), 0.03]),
          72,
          7,
        );
      at(0, 0, 0.03, () => disc(0xfff0d8, 0.27, 0.9, 36));
    });
  });
  finish("Prismatic rose window");

  // --- Lift. The vestibule stays clear; the folded gate sits in the wall.
  function portal(x, w, h, c, draw) {
    at(x, 0, 0, () => {
      for (const s of sides)
        at(s * (w / 2 + 0.13), 0, 0.66, () => {
          block(night, 0, 0, 0, 0.32, 0.18, 0.4, 0.05);
          block(brass, 0, 0.18, 0, 0.29, 0.04, 0.37, 0.05);
          block(walnut, 0, 0.22, 0, 0.24, h - 0.3, 0.3, 0.04);
          tablet(c, 0, h * 0.5, 0.15, 0.15, h - 0.75, 0.014, 0.03);
          tablet(mix(c, milk, 0.25), 0, h * 0.5, 0.162, 0.09, h - 0.86, 0.012, 0.03);
          for (let j = 0; j < 5; j++) ring(gold, 0, 0.55 + (j * (h - 1.05)) / 4, 0.182, 0, 0.028, 0, tau, 10);
          block(brass, 0, h - 0.1, 0, 0.31, 0.05, 0.38, 0.05);
          block(gold, 0, h - 0.05, 0, 0.35, 0.05, 0.42, 0.06);
        });
      draw(w, h);
    });
  }
  const arch = (c, r, rx, ry, y, z, m = 30) =>
    tube(
      c,
      r,
      Array.from({ length: 15 }, (_, i) => [-rx * cos((PI * i) / 14), y + ry * sin((PI * i) / 14), z]),
      m,
      8,
    );
  portal(lift, 1.56, 2.05, wine, (w, h) => {
    // Car interior and lattice.
    skin(
      12,
      6,
      (u, v) => [w * (u - 0.5), h * v, -0.42, mix(wine, honey, 0.25 + 0.5 * v), 0.6 + 0.6 * v],
      false,
    );
    for (const s of sides)
      skin(
        4,
        6,
        (u, v) => [
          (s * w) / 2,
          h * v,
          -0.42 + 0.9 * (s > 0 ? 1 - u : u),
          mix(walnut, cherry, v),
          0.7 + 0.5 * v,
        ],
        false,
      );
    skin(
      8,
      4,
      (u, v) => [w * (u - 0.5), 0.002, -0.42 + 0.92 * v, mix(wine, coral, 0.3 * v), 0.65 + 0.3 * v],
      true,
    );
    block(brass, 0, 0.004, 0.47, w, 0.02, 0.1, 0.01);
    const n = 7;
    for (const s of sides)
      for (let i = 0; i < n; i++) {
        const x = s * (0.06 + (i * (w / 2 - 0.1)) / n),
          dx = (s * (w / 2 - 0.1)) / n;
        block(brass, x, 0.05, 0.36, 0.022, h - 0.12, 0.03, 0.008);
        for (let j = 0; j < 5; j++) {
          const y = 0.16 + j * 0.36;
          tube(
            bronze,
            0.009,
            [
              [x, y, 0.375],
              [x + dx, y + 0.34, 0.375],
            ],
            1,
            4,
          );
          tube(
            gold,
            0.009,
            [
              [x + dx, y, 0.385],
              [x, y + 0.34, 0.385],
            ],
            1,
            4,
          );
        }
      }
    for (const s of sides) block(gold, s * 0.075, 0.78, 0.42, 0.035, 0.42, 0.05, 0.015);
    // Fanned shell with a disc-shaped floor plaque.
    skin(
      36,
      6,
      (u, v) => {
        const a = PI * u,
          q = 0.34 + v * 0.72,
          z = 0.56 + 0.24 * sin(v * PI * 0.6) + 0.03 * abs(sin(a * 9));
        return [
          -q * cos(a) * 1.02,
          h + 0.02 + q * sin(a) * 0.86,
          z,
          mix(wine, coral, 0.25 + 0.5 * v),
          0.68 + 0.3 * abs(sin(a * 9)) + 0.2 * v,
        ];
      },
      false,
    );
    arch(gold, 0.04, 1.1, 0.93, h + 0.02, 0.76);
    block(brass, 0, h - 0.02, 0.62, w + 0.62, 0.07, 0.4, 0.04);
    at(0, h + 0.32, 0.9, () => plaque(4, wine, 0.36), 0, -0.3);
  });
  // Call plate.
  at(lift + 1.17, 1.12, 0.81, () => {
    tablet(brass, 0, 0, 0, 0.13, 0.3, 0.03, 0.04, gold);
    for (const s of sides)
      at(0, s * 0.065, 0.035, () => {
        ring(milk, 0, 0, 0, 0, 0.042, 0, tau, 14, 1.25);
        line(walnut, -0.02, -s * 0.012, 0.004, 0, s * 0.015, 0.012);
        line(walnut, 0, s * 0.015, 0.004, 0.02, -s * 0.012, 0.012);
      });
  });
  finish("Lift • folding gate and fluted shell");

  // --- Stairs begin beyond the level warp tiles.
  function stairs(x, dir, c, n) {
    portal(x, 1.08, 2, c, (w, h) => {
      const steps = dir > 0 ? 6 : 8,
        rise = 0.17 * dir,
        run = 0.21;
      for (let i = 0; i < steps; i++) {
        const y = rise * (i + (dir > 0 ? 1 : 0)),
          z = 0.44 - run * (i + 0.5);
        block(
          milk,
          0,
          min(y, 0) - 0.1 - (dir < 0 ? 0.3 : 0),
          z,
          w,
          y - min(y, 0) + 0.1 + (dir < 0 ? 0.3 : 0),
          run + 0.01,
          0.012,
          cream,
        );
        block(c, 0, y, z, w * 0.62, 0.012, run + 0.015, 0.006, mix(c, milk, 0.12));
        for (const s of sides) block(gold, s * w * 0.33, y, z, 0.025, 0.017, run + 0.014, 0.006);
        tube(
          brass,
          0.012,
          [
            [-w * 0.33, y + 0.024, z - run * 0.5 + 0.02],
            [w * 0.33, y + 0.024, z - run * 0.5 + 0.02],
          ],
          1,
          5,
        );
      }
      const back = 0.44 - run * steps,
        base = dir > 0 ? 0 : -1.7;
      // The shaft roof falls away behind the wall, out of the raised camera.
      const lid = (z) => min(2.5, 2.5 + (z - 0.2) * 1.25);
      for (const s of sides) {
        skin(
          8,
          6,
          (u, v) => {
            const z = s > 0 ? 0.5 + (back - 0.5) * u : back + (0.5 - back) * u;
            return [
              s * (w / 2 + 0.01),
              base + (lid(z) - base) * v,
              z,
              mix(indigo, iris, 0.3 + 0.5 * v),
              0.8 + 0.45 * v,
            ];
          },
          true,
        );
        const rail = [0.98, 0.9, 0.8]
          .map((_, i) => {
            const q = i * (dir > 0 ? 0.3 : 0.5);
            return [s * (w / 2 - 0.07), 0.86 + rise * steps * q, max(back + 0.03, 0.42 - run * steps * q)];
          })
          .map(([x, y, z]) => [x, min(y, lid(z) - 0.06), z]);
        tube(gold, 0.032, rail, 12, 8);
        for (let i = 0; i < steps; i += 2)
          tube(
            brass,
            0.013,
            [
              [s * (w / 2 - 0.07), rise * (i + 1), 0.44 - run * (i + 0.5)],
              [s * (w / 2 - 0.07), 0.8 + rise * (i + 0.6), 0.44 - run * (i + 0.5)],
            ],
            1,
            5,
          );
      }
      skin(
        6,
        4,
        (u, v) => [
          w * (u - 0.5),
          base + (lid(back) - base) * v,
          back,
          mix(iris, lilac, 0.4 + 0.4 * v),
          0.95 + 0.3 * v,
        ],
        false,
      );
      skin(
        4,
        4,
        (u, v) => {
          const z = 0.3 + (back - 0.3) * v;
          return [(w + 0.06) * (u - 0.5), lid(z) + 0.01, z, indigo, 0.9];
        },
        false,
      );
      // Newels with polished finials frame the clear tile.
      for (const s of sides)
        at(s * (w / 2 + 0.12), 0, 1.18, () => {
          turn(
            0,
            0,
            0,
            [
              [0, 0.11, night],
              [0.05, 0.12, brass],
              [0.1, 0.07, cherry],
              [0.32, 0.055, honey],
              [0.5, 0.075, cherry],
              [0.62, 0.05, brass],
              [0.66, 0.09, gold],
              [0.7, 0.05, bronze],
            ],
            14,
          );
          ball(mix(c, milk, 0.15), 0, 0.78, 0, 0.1, 0.1, 14, 1.1);
          ball(milk, -0.035, 0.84, 0.05, 0.022, 0.022, 6, 1.4);
          tube(
            gold,
            0.028,
            [
              [0, 0.56, -0.05],
              [0, 0.6, -0.25],
              [0, 0.78, -0.42],
            ],
            8,
            7,
          );
        });
      skin(
        30,
        4,
        (u, v) => {
          const a = PI * u,
            q = 0.5 + v * 0.3;
          return [
            -q * cos(a),
            h - 0.02 + q * sin(a) * 0.78,
            0.58 + 0.1 * sin(v * PI),
            mix(c, milk, 0.06 + 0.22 * v),
            0.75 + 0.35 * v,
          ];
        },
        false,
      );
      skin(
        24,
        3,
        (u, v) => {
          const a = PI * u;
          return [
            -0.52 * cos(a) * v,
            h - 0.02 + 0.42 * sin(a) * v,
            0.585,
            mix(night, c, 0.35),
            0.8 + 0.3 * v,
          ];
        },
        false,
      );
      arch(gold, 0.036, 0.82, 0.64, h - 0.01, 0.68);
      arch(brass, 0.02, 0.52, 0.42, h - 0.01, 0.66);
      block(brass, 0, h - 0.05, 0.66, w + 0.52, 0.06, 0.3, 0.03);
      at(0, h + 0.3, 0.84, () => plaque(n, c, 0.31), 0, -0.3);
    });
  }
  stairs(up, 1, coral, 5);
  stairs(down, -1, teal, 3);
  finish("Stair portals, runners and newels");

  // --- Cabinets of sealed machines: four stepped tiers in spectral order.
  function cabinet(x, flip) {
    const w = bayW,
      tiers = [
        [0.2, 1.2, 0.46],
        [0.7, 0.97, 0.45],
        [1.17, 0.76, 0.42],
        [1.62, 0.6, 0.4],
      ];
    at(x, 0, 0, () => {
      block(night, 0, 0, 0.98, w, 0.12, 0.98, 0.08);
      block(brass, 0, 0.12, 0.98, w - 0.03, 0.03, 0.96, 0.08);
      // Amber back wall, cooler towards the crown.
      skin(
        18,
        10,
        (u, v) => [
          (w - 0.1) * (u - 0.5),
          0.15 + v * (1.95 + 0.36 * sin(PI * u)),
          0.49,
          mix(0xd9663f, wine, 0.25 + 0.6 * v),
          0.7 + 0.7 * exp(-sq((u - 0.5) / 0.36)),
        ],
        false,
      );
      tiers.forEach(([y, z, s], i) => {
        const d = 0.32,
          n = 5,
          low = i ? tiers[i - 1][0] - 0.1 : 0.13;
        block(walnut, 0, low, z - 0.03, w - 0.08, y - low - 0.045, d, 0.03);
        block(walnut, 0, y - 0.05, z, w - 0.04, 0.05, d + 0.03, 0.03, cherry);
        block(gold, 0, y - 0.043, z + d / 2 + 0.012, w - 0.07, 0.03, 0.014, 0.006);
        // Warm lamp strip under each lip.
        if (i) block(glow, 0, y - 0.075, z + d / 2 - 0.02, w - 0.24, 0.014, 0.02, 0.005);
        for (let j = 0; j < n; j++) {
          const k = ((flip ? 9 : 0) + j * 1.8 + i * 1.15) | 0;
          at((j - (n - 1) / 2) * 0.495, y, z + 0.06, () => {
            if (i === 2 && j === (flip ? 1 : 3)) {
              // unsealed sample on an easel
              for (const s of sides)
                tube(
                  gold,
                  0.014,
                  [
                    [s * 0.13, 0, 0.06],
                    [s * 0.05, 0.36, -0.12],
                  ],
                  2,
                  5,
                );
              block(brass, 0, 0.035, 0.04, 0.32, 0.025, 0.06, 0.01);
              at(
                0,
                0.245,
                0.02,
                () => {
                  disc(lacquer[k % 17], 0.2, 0.9, 34);
                  ball(gold, 0, 0, 0.02, 0.03, 0.03, 8);
                },
                0,
                -0.42,
              );
            } else if (!i && j === (flip ? 3 : 1)) {
              // restock pile
              for (let q = 0; q < 4; q++)
                at(
                  jitter(0.02),
                  q * 0.055,
                  -0.02,
                  () => {
                    const c = lacquer[(k + q * 2) % 17];
                    block(mix(c, night, 0.4), 0, 0, 0, 0.4, 0.045, 0.34, 0.03, c);
                    block(gold, 0, 0.012, 0.171, 0.2, 0.02, 0.01, 0.004);
                  },
                  jitter(0.12),
                );
              at(0.0, 0.235, -0.02, () => disc(lacquer[(k + 7) % 17], 0.155, 0.6, 28), 0, -half + 0.0);
            } else caseOf(k, s, -0.36);
          });
        }
      });
      // Scrolled ends follow the stepped shelves.
      for (const s of sides) {
        const prof = [
          [1.47, 0.05],
          [1.47, 0.42],
          [1.38, 0.5],
          [1.24, 0.56],
          [1.24, 0.92],
          [1.14, 1],
          [1.02, 1.05],
          [1.02, 1.38],
          [0.92, 1.46],
          [0.8, 1.52],
          [0.8, 2],
          [0.5, 2.06],
        ];
        const X = s * (w / 2 - 0.02);
        at(X, 0, 0, () => {
          for (const e of sides) {
            // two cheeks
            const b = P.length / 3,
              o = [[0.46, 0.05], ...prof, [0.46, 2.06]];
            for (const [z, y] of o) pt(cherry, e * 0.045, y, z, e, 0, 0, 0.72 + (0.2 * y) / 2);
            for (const t of T.ShapeUtils.triangulateShape(
              o.map((a) => new T.Vector2(...a)),
              [],
            ))
              F.push(b + t[0], b + t[e > 0 ? 2 : 1], b + t[e > 0 ? 1 : 2]);
          }
          tube(
            brass,
            0.045,
            prof.map(([z, y]) => [0, y, z]),
            44,
            8,
          );
          tube(
            gold,
            0.02,
            prof.map(([z, y]) => [0, y + 0.035, z + 0.03]),
            44,
            5,
          );
          at(0, 0.47, 1.44, () => {
            for (const e of sides)
              at(
                e * 0.05,
                0,
                0,
                () => {
                  ring(gold, 0, 0, 0.004, 0, 0.09, 0, tau, 18);
                  ring(coral, 0, 0, 0.008, 0, 0.05, 0, tau, 14);
                },
                e * half,
              );
          });
        });
      }
      // Bowed valance, picture lamps and a pressed-disc badge.
      skin(
        30,
        4,
        (u, v) => {
          const a = PI * u;
          return [
            (w / 2 - 0.02) * (2 * u - 1),
            2 + 0.13 * v + 0.34 * sin(a),
            0.52 + 0.24 * sin(v * half),
            mix(walnut, cherry, v),
            0.8 + 0.4 * v,
          ];
        },
        false,
      );
      tube(
        gold,
        0.032,
        Array.from({ length: 13 }, (_, i) => [
          (w / 2 - 0.02) * (i / 6 - 1),
          2.15 + 0.34 * sin((PI * i) / 12),
          0.78,
        ]),
        30,
        7,
      );
      tube(
        brass,
        0.02,
        Array.from({ length: 13 }, (_, i) => [
          (w / 2 - 0.02) * (i / 6 - 1),
          2 + 0.34 * sin((PI * i) / 12),
          0.55,
        ]),
        30,
        6,
      );
      // Opal marquee globes sit proud of the arch, clear of the discs.
      for (let q = 0; q < (flip ? 0 : 5); q++) {
        const u = (q - 2) * 0.52,
          h = 2.2 + 0.34 * sin(PI * (u / w + 0.5));
        turn(
          u,
          h,
          0.74,
          [
            [-0.03, 0.03, bronze],
            [0, 0.07, brass],
            [0.03, 0.05, gold],
            [0.045, 0.075, tint(0xf2a44e, 0.95)],
            [0.1, 0.105, tint(0xffc878, 0.98)],
            [0.16, 0.085, tint(0xffe1a4, 1.02)],
            [0.2, 0.02, tint(milk, 1.05)],
          ],
          14,
        );
      }
    });
  }
  cabinet(bays[0], false);
  cabinet(bays[1], true);
  // Rolling ladder on the eastern cabinet, hung from a rail above the arch.
  at(bays[1] + 0.93, 0, 0, () => {
    const a = [1.44, 0.06],
      b = [0.93, 2.5];
    tube(
      brass,
      0.024,
      [
        [-2.12, 2.52, 0.9],
        [-0.9, 2.52, 0.9],
        [0.28, 2.52, 0.9],
      ],
      6,
      7,
    );
    for (const u of [-2.08, -0.9, 0.22]) {
      tube(
        bronze,
        0.02,
        [
          [u, 2.52, 0.9],
          [u, 2.5, 0.68],
          [u, 2.42, 0.6],
        ],
        6,
        6,
      );
      ball(gold, u, 2.52, 0.9, 0.045, 0.045, 8);
    }
    for (const s of sides) {
      tube(
        honey,
        0.03,
        [
          [s * 0.17, a[1], a[0]],
          [s * 0.16, b[1], b[0]],
        ],
        2,
        8,
      );
      at(
        s * 0.17,
        0.06,
        1.44,
        () =>
          turn(
            0,
            0,
            0,
            [
              [-0.055, 0.001, night],
              [-0.055, 0.055, night],
              [0.055, 0.055, night],
              [0.055, 0.02, gold],
            ],
            14,
          ),
        0,
        0,
        half,
      );
      tube(
        gold,
        0.022,
        [
          [s * 0.16, 2.46, 0.95],
          [s * 0.16, 2.58, 0.93],
          [s * 0.16, 2.5, 0.86],
        ],
        8,
        6,
      );
    }
    for (let i = 0; i < 9; i++) {
      const t = (i + 0.7) / 9.4,
        z = a[0] + (b[0] - a[0]) * t,
        y = a[1] + (b[1] - a[1]) * t;
      block(i % 2 ? honey : 0xeca55c, 0, y, z, 0.33, 0.03, 0.085, 0.012);
    }
  });
  finish("Spectral disc cabinets and rolling ladder");

  // --- Brass carousel, engaged with the wall below the rose window.
  at(hub, 0, 0.44, () => {
    turn(
      0,
      0,
      0,
      [
        [0, 1.03, night],
        [0.07, 1.04, night],
        [0.08, 1.0, brass],
        [0.12, 1.0, gold],
        [0.13, 0.94, wine, 0.7],
        [0.27, 0.96, wine, 1.05],
        [0.28, 1.02, brass],
        [0.33, 1.03, gold],
        [0.34, 1, brass],
        [0.345, 0.97, walnut],
        [0.35, 0.9, cherry],
      ],
      56,
    );
    for (let i = 0; i < 21; i++) {
      const a = -half + (PI * i) / 20;
      at(
        0.965 * sin(a),
        0.2,
        0.965 * cos(a),
        () => {
          ring(gold, 0, 0, 0, 0, 0.045, 0, tau, 12);
          ring(milk, 0, 0, 0.005, 0, 0.02, 0, tau, 8, 1.3);
        },
        a,
      );
    }
    const tiers = [
      [0.35, 0.88, 0.43, 5],
      [0.86, 0.63, 0.37, 4],
      [1.32, 0.4, 0.3, 3],
    ];
    tiers.forEach(([y, r, s, n], i) => {
      if (i) {
        turn(
          0,
          y - 0.16,
          0,
          [
            [-0.36, r - 0.2, bronze],
            [-0.1, r - 0.16, brass],
            [0, r - 0.05, wine, 0.7],
            [0.07, r + 0.1, wine],
            [0.1, r + 0.15, brass],
            [0.135, r + 0.16, gold],
            [0.15, r + 0.12, brass],
            [0.158, r + 0.1, walnut],
            [0.16, r, cherry],
          ],
          48,
          (t, j) => (j < 2 ? 1 + 0.05 * cos(t * 16) : 1),
        );
        for (let j = 0; j < n * 2 + 3; j++) {
          const a = -half + (PI * j) / (n * 2 + 2);
          ball(j % 2 ? gold : glow, (r + 0.12) * sin(a), y - 0.085, (r + 0.12) * cos(a), 0.022, 0.022, 6);
        }
      }
      for (let j = 0; j < n; j++) {
        const step = [0.56, 0.68, 0.9][i],
          a = (j - (n - 1) / 2) * step;
        at(
          r * sin(a),
          y,
          r * cos(a),
          () =>
            caseOf(
              [
                [0, 3, 5, 9, 12],
                [2, 7, 10, 13],
                [4, 8, 11],
              ][i][j],
              s,
              -0.3,
            ),
          a,
        );
        if (j < n - 1) {
          const b = a + step / 2,
            q = r + 0.05;
          turn(
            q * sin(b),
            y,
            q * cos(b),
            [
              [0, 0.035, brass],
              [0.05, 0.016, gold],
              [0.2, 0.014, gold],
              [0.23, 0.034, brass],
              [0.27, 0.004, gold],
            ],
            8,
          );
        }
      }
    });
    // Lantern crown: ribbed opal globe under a gilded coronet.
    turn(
      0,
      1.62,
      0,
      [
        [-0.3, 0.13, bronze],
        [-0.04, 0.15, brass],
        [0, 0.3, gold],
        [0.04, 0.31, brass],
        [0.06, 0.24, wine],
      ],
      28,
    );
    turn(
      0,
      1.68,
      0,
      [
        [0, 0.17, tint(0xf0a04c, 1)],
        [0.08, 0.23, tint(0xffc97c, 1)],
        [0.2, 0.235, tint(0xffe3ad, 1.02)],
        [0.3, 0.16, tint(milk, 1.02)],
      ],
      24,
      (t) => 1 + 0.03 * cos(t * 12),
    );
    for (let i = 0; i < 8; i++) {
      const a = (tau * i) / 8;
      tube(
        gold,
        0.013,
        [
          [0.2 * sin(a), 1.68, 0.2 * cos(a)],
          [0.255 * sin(a), 1.82, 0.255 * cos(a)],
          [0.12 * sin(a), 2, 0.12 * cos(a)],
        ],
        7,
        5,
      );
    }
    turn(
      0,
      1.98,
      0,
      [
        [0, 0.17, brass],
        [0.04, 0.19, gold],
        [0.07, 0.1, bronze],
        [0.12, 0.05, brass],
        [0.16, 0.07, gold],
      ],
      20,
    );
    at(0, 2.25, 0, () => disc(0xf7c52f, 0.13, 0.6, 24));
  });
  finish("Engaged brass carousel");

  // --- Sales counter. One continuous section swept round the U-shaped plan.
  const deck = 0.87;
  {
    const cx = 8,
      zN = 4.64,
      zS = 7.42,
      hw = 2.44,
      rad = 0.82,
      path = [];
    const add = (x, z, nx, nz, ix, iz) => path.push({ x, z, nx, nz, ix, iz });
    const iw = 1.56,
      iz0 = 5.42,
      ir = 0.16;
    for (let i = 0; i <= 12; i++)
      add(cx - hw, zS + ((zN + rad - zS) * i) / 12, -1, 0, cx - iw, zS + ((iz0 + ir - zS) * i) / 12);
    for (let i = 1; i <= 14; i++) {
      const a = (half * i) / 14;
      add(
        cx - hw + rad - rad * cos(a),
        zN + rad - rad * sin(a),
        -cos(a),
        -sin(a),
        cx - iw + ir - ir * cos(a),
        iz0 + ir - ir * sin(a),
      );
    }
    for (let i = 1; i <= 22; i++) {
      const t = i / 22;
      add(cx - hw + rad + 2 * (hw - rad) * t, zN, 0, -1, cx - iw + ir + 2 * (iw - ir) * t, iz0);
    }
    for (let i = 1; i <= 14; i++) {
      const a = (half * i) / 14;
      add(
        cx + hw - rad + rad * sin(a),
        zN + rad - rad * cos(a),
        sin(a),
        -cos(a),
        cx + iw - ir + ir * sin(a),
        iz0 + ir - ir * cos(a),
      );
    }
    for (let i = 1; i <= 12; i++)
      add(
        cx + hw,
        zN + rad + ((zS - zN - rad) * i) / 12,
        1,
        0,
        cx + iw,
        iz0 + ir + ((zS - iz0 - ir) * i) / 12,
      );
    // [fraction across, outward offset, height, colour, light]
    const sect = [
      [0, -0.1, 0, night, 0.6],
      [0, -0.08, 0.12, night, 1],
      [0, -0.03, 0.13, brass, 1],
      [0, -0.03, 0.17, gold, 1],
      [0, -0.09, 0.18, indigo, 0.7],
      [0, -0.09, 0.66, iris, 0.95],
      [0, -0.04, 0.67, brass, 1],
      [0, -0.04, 0.71, gold, 1],
      [0, -0.07, 0.72, walnut, 0.8],
      [0, 0.0, 0.77, cherry, 1],
      [0, 0.04, 0.79, milk, 0.8],
      [0, 0.05, 0.84, milk, 1],
      [0, 0.02, deck, milk, 1.06],
      [0, -0.1, deck, milk, 1.03],
      [0.14, 0, deck, cream, 1.02],
      [0.16, 0, deck + 0.004, brass, 1],
      [0.185, 0, deck + 0.004, brass, 1],
      [0.19, 0, deck, cream, 1],
      [0.88, 0, deck, cream, 1],
      [1, 0, deck, milk, 1],
      [1, -0.03, deck - 0.04, milk, 0.9],
      [1, 0.02, deck - 0.05, cherry, 0.8],
      [1, 0.02, 0.06, walnut, 0.65],
      [1, 0.02, 0, night, 0.5],
    ];
    const base = P.length / 3,
      m = path.length;
    sect.forEach(([f, o, y, c, k], j) => {
      const [a, b] = [sect[max(0, j - 1)], sect[min(sect.length - 1, j + 1)]];
      for (const [i, q] of path.entries()) {
        const X = q.x + (q.ix - q.x) * f + q.nx * o * (f < 0.5 ? 1 : -1),
          Z = q.z + (q.iz - q.z) * f + q.nz * o * (f < 0.5 ? 1 : -1);
        const flat = (f > 0 && f < 1) || y === deck,
          dy = b[2] - a[2],
          dO = (b[1] - a[1]) * (f < 0.5 ? 1 : -1) - (b[0] - a[0]) * 0.8;
        const l = hypot(dy, dO) || 1,
          s = q.nx,
          t = q.nz;
        const vein =
          flat && c !== brass
            ? 1 +
              0.035 * sin(X * 9 + sin(Z * 7) * 2) -
              0.13 * exp(-sq(sin(X * 2.3 + Z * 3.1 + 0.6 * sin(Z * 5 + X * 3)) / 0.045))
            : 1;
        pt(c, X, y, Z, flat ? 0 : (s * dy) / l, flat ? 1 : -dO / l, flat ? 0 : (t * dy) / l, k * vein);
      }
      if (j)
        for (let i = 1; i < m; i++) {
          const e = base + (j - 1) * m + i,
            g = base + j * m + i;
          F.push(e - 1, g, g - 1, e - 1, e, g);
        }
    });
    // Closed southern ends.
    for (const e of [0, m - 1]) {
      const b = P.length / 3,
        q = path[e];
      const o = sect.map(([f, o, y]) => [q.x + (q.ix - q.x) * f + q.nx * o * (f < 0.5 ? 1 : -1), y]);
      for (const [x, y] of o) pt(walnut, x, y, zS, 0, 0, 1, 0.8 + 0.3 * y);
      for (const [a, g, d] of T.ShapeUtils.triangulateShape(
        o.map((a) => new T.Vector2(...a)),
        [],
      ))
        F.push(b + a, b + g, b + d);
    }
    // Velvet flutes and gilt studs on the customer side.
    for (let i = 1; i < m - 1; i += 1) {
      const q = path[i],
        a = atan2(q.nx, q.nz);
      at(
        q.x - q.nx * 0.085,
        0.2,
        q.z - q.nz * 0.085,
        () => {
          tube(
            i % 2 ? iris : lilac,
            0.026,
            [
              [0, 0, 0],
              [0, 0.22, 0.012],
              [0, 0.45, 0],
            ],
            3,
            6,
          );
          if (i % 4 === 2)
            at(0, 0.23, 0.03, () => {
              ring(brass, 0, 0, 0, 0, 0.062, 0, tau, 14);
              ring(coral, 0, 0, 0.006, 0, 0.04, 0, tau, 12);
              ring(gold, 0, 0, 0.012, 0, 0.016, 0, tau, 8);
            });
        },
        a,
      );
    }
  }
  for (let i = 0; i < 6; i++)
    for (const [y, h] of [
      [0.14, 0.34],
      [0.52, 0.2],
    ])
      at(6.92 + i * 0.432, 0, 5.445, () => {
        tablet(cherry, 0, y + h / 2, 0, 0.39, h, 0.02, 0.03, honey);
        tablet(walnut, 0, y + h / 2, 0.014, 0.31, h - 0.08, 0.012, 0.02, cherry);
        tube(
          gold,
          0.013,
          [
            [-0.06, y + h / 2, 0.02],
            [-0.05, y + h / 2 - 0.02, 0.05],
            [0.05, y + h / 2 - 0.02, 0.05],
            [0.06, y + h / 2, 0.02],
          ],
          8,
          5,
        );
      });
  for (const s of sides) {
    // panelled returns and ends
    for (let i = 0; i < 3; i++)
      at(
        8 + s * 1.538,
        0,
        5.98 + i * 0.52,
        () => {
          tablet(cherry, 0, 0.42, 0, 0.44, 0.6, 0.02, 0.04, honey);
          tablet(walnut, 0, 0.42, 0.014, 0.35, 0.5, 0.012, 0.03, cherry);
        },
        -s * half,
      );
    at(8 + s * 1.98, 0, 7.425, () => {
      tablet(brass, 0, 0.44, 0, 0.6, 0.62, 0.02, 0.06);
      tablet(iris, 0, 0.44, 0.012, 0.56, 0.58, 0.016, 0.05, indigo);
      for (const [r, c] of [
        [0.2, brass],
        [0.14, lilac],
        [0.08, coral],
        [0.03, gold],
      ])
        ring(c, 0, 0.44, 0.032, max(0, r - 0.02), r, 0, tau, 28);
    });
    // Each clerk's order pad and pencil.
    at(
      8 + s * 0.42,
      deck,
      5.24,
      () => {
        block(walnut, 0, 0, 0, 0.24, 0.018, 0.2, 0.02);
        block(milk, 0, 0.018, 0.004, 0.2, 0.02, 0.165, 0.01);
        block(gold, 0, 0.03, -0.085, 0.1, 0.02, 0.03, 0.008);
        for (let i = 0; i < 3; i++)
          block(iris, -0.02 + 0.01 * (i % 2), 0.039, -0.03 + i * 0.035, 0.12, 0.002, 0.008, 0.002);
        tube(
          coral,
          0.009,
          [
            [0.15, 0.02, -0.07],
            [0.17, 0.02, 0.08],
          ],
          1,
          6,
        );
      },
      s * 0.1,
    );
  }
  // Left tray: four impact machines. Right tray: four screens and wards.
  for (const s of sides)
    at(8 + s * 1.1, deck, 4.98, () => {
      block(brass, 0, 0, 0, 1.24, 0.02, 0.5, 0.06);
      block(s < 0 ? wine : teal, 0, 0.02, 0, 1.19, 0.014, 0.45, 0.05);
      const kinds = s < 0 ? [0, 3, 8, 14] : [14, 15, 12, 13];
      for (let i = 0; i < 4; i++) at(-0.435 + i * 0.29, 0.036, 0.045, () => caseOf(kinds[i], 0.27, -1.02));
      // Raised badge at the head of each tray, legible without lettering.
      for (const q of sides) block(gold, q * 0.32, 0.034, 0.145, 0.4, 0.006, 0.02, 0.006);
      at(
        0,
        0.036,
        0.145,
        () => {
          ring(gold, 0, 0, 0.002, 0, 0.06, 0, tau, 18);
          if (s < 0)
            for (let i = 0; i < 8; i++)
              line(wine, 0, 0, 0.006, 0.052 * cos((i * tau) / 8), 0.052 * sin((i * tau) / 8), 0.014);
          else
            plate(teal, 0.006, [
              [-0.034, 0.036],
              [-0.03, -0.01],
              [0, -0.046],
              [0.03, -0.01],
              [0.034, 0.036],
              [0, 0.044],
            ]);
        },
        0,
        -half,
      );
    });
  // Hand-cranked till between the clerks.
  at(8, deck, 5.02, () => {
    block(night, 0, 0, 0, 0.52, 0.05, 0.4, 0.06);
    block(cherry, 0, 0.05, 0, 0.48, 0.13, 0.36, 0.05, honey);
    block(gold, 0, 0.17, 0, 0.44, 0.02, 0.32, 0.05);
    skin(
      16,
      8,
      (u, v) => {
        const a = PI * v;
        return [
          0.2 * (2 * u - 1),
          0.19 + 0.2 * sin(a) ** 0.7,
          -0.13 * cos(a) + 0.01,
          mix(teal, mint, 0.2 + 0.3 * sin(a)),
          0.8 + 0.35 * sin(a),
        ];
      },
      true,
    );
    for (const s of sides)
      at(s * 0.2, 0.19, 0.01, () => {
        for (const q of [0])
          skin(
            1,
            12,
            (u, v) => {
              const a = PI * v;
              return [0, u * 0.2 * sin(a) ** 0.7, -0.13 * cos(a), brass, 0.9];
            },
            s < 0,
          );
      });
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 3; j++)
        ball(
          j === 1 ? coral : milk,
          -0.105 + i * 0.07,
          0.27 + j * 0.05,
          0.115 - j * 0.036,
          0.021,
          0.016,
          8,
          1.1,
        );
    tablet(night, 0, 0.45, -0.03, 0.3, 0.12, 0.03, 0.03, gold);
    for (let i = -1; i <= 1; i++) tablet(milk, i * 0.08, 0.45, 0.002, 0.06, 0.08, 0.006, 0.01);
    tube(
      brass,
      0.016,
      [
        [0.22, 0.28, 0],
        [0.29, 0.28, 0.02],
        [0.31, 0.38, 0.05],
      ],
      6,
      6,
    );
    ball(coral, 0.31, 0.4, 0.055, 0.032, 0.032, 8);
  });
  for (const s of sides) {
    // Reading lamp whose opal shade echoes the discs on sale.
    at(8 + s * 2, deck, 6.98, () => {
      turn(
        0,
        0,
        0,
        [
          [0, 0.17, night],
          [0.03, 0.17, brass],
          [0.05, 0.12, gold],
          [0.07, 0.035, bronze],
          [0.2, 0.05, brass],
          [0.24, 0.025, gold],
          [0.42, 0.022, brass],
        ],
        18,
      );
      turn(
        0,
        0.36,
        0,
        [
          [0, 0.29, gold],
          [0.02, 0.295, brass],
          [0.05, 0.27, tint(s < 0 ? 0xff9d7e : 0x8fe0d2, 1.12)],
          [0.13, 0.19, tint(s < 0 ? 0xffc79a : 0xc2f3dd, 1.3)],
          [0.19, 0.08, tint(milk, 1.35)],
          [0.2, 0.045, gold],
          [0.25, 0.02, brass],
        ],
        32,
        (t, i) => (i > 1 && i < 5 ? 1 + 0.035 * abs(cos(t * 8)) : 1),
      );
    });
    // Wrapped purchase and a small vase on each return.
    at(
      8 + s * 2.02,
      deck,
      6.32,
      () => {
        block(s < 0 ? 0xf0b266 : lilac, 0, 0, 0, 0.36, 0.13, 0.34, 0.02, s < 0 ? 0xffcf86 : 0xd3c2f5);
        for (const q of [0, half])
          at(
            0,
            0.001,
            0,
            () => block(s < 0 ? wine : coral, 0, 0, 0, 0.05, 0.137, 0.375 - (q ? 0 : 0.014), 0.004),
            q,
          );
        for (let i = 0; i < 4; i++)
          at(
            0,
            0.14,
            0,
            () =>
              skin(
                3,
                6,
                (u, v) => [
                  (2 * u - 1) * 0.028 * sin(PI * v) + 0.0,
                  0.055 * sin(PI * v),
                  0.125 * v,
                  s < 0 ? wine : coral,
                  0.8 + 0.4 * v,
                ],
                true,
              ),
            i * half + 0.5,
          );
      },
      s * 0.18,
    );
    at(8 + s * 2.03, deck, 5.72, () => {
      turn(
        0,
        0,
        0,
        [
          [0, 0.05, milk],
          [0.02, 0.075, milk],
          [0.1, 0.085, s < 0 ? teal : coral],
          [0.17, 0.04, milk],
          [0.21, 0.055, gold],
        ],
        16,
      );
      for (let i = 0; i < 7; i++) blade(i % 2 ? leaf : fresh, i * 2.4, 0.13, 0.1, 0.03, 0, 0.19, 0);
      for (let i = 0; i < 4; i++)
        flower(
          [cream, 0xff8d70, 0xffd56e, 0xf39cc4][i],
          0.075 * sin(i * 1.7),
          0.29 + 0.02 * (i % 2),
          0.075 * cos(i * 1.7),
          0.07,
          i,
        );
    });
  }
  finish("Swept counter, trays, till and reading lamps");

  // --- West: record-shop browser. Upright cases, spectral divider tabs.
  at(1.5, 0, 5.52, () => {
    block(night, 0, 0, 0, 1.8, 0.12, 1.78, 0.24);
    block(brass, 0, 0.12, 0, 1.86, 0.035, 1.84, 0.24);
    block(cherry, 0, 0.155, 0, 1.76, 0.37, 1.74, 0.2, walnut);
    block(brass, 0, 0.5, 0, 1.86, 0.035, 1.84, 0.22);
    block(honey, 0, 0.535, 0, 1.88, 0.05, 1.86, 0.22, 0xeea55a);
    for (const s of sides)
      for (const e of sides)
        for (const q of [0, half])
          at(
            0,
            0,
            0,
            () => {
              tablet(walnut, s * 0.43, 0.33, 0.872, 0.72, 0.25, 0.012, 0.05);
              tablet(iris, s * 0.43, 0.33, 0.882, 0.64, 0.18, 0.012, 0.04, indigo);
              ring(gold, s * 0.43, 0.33, 0.9, 0.045, 0.06, 0, tau, 20);
              ring(lilac, s * 0.43, 0.33, 0.9, 0, 0.03, 0, tau, 14);
            },
            e > 0 ? q : q + PI,
          );
    for (const sx of sides)
      for (const sz of [0, 1])
        at(sx * 0.44, 0.585, -0.42 + sz * 0.84, () => {
          block(walnut, 0, 0, 0, 0.78, 0.012, 0.76, 0.05, night);
          for (const s of sides) {
            block(honey, s * 0.385, 0, 0, 0.035, 0.2, 0.76, 0.012);
            block(gold, s * 0.385, 0.2, 0, 0.042, 0.012, 0.77, 0.006);
          }
          block(honey, 0, 0, 0.37, 0.78, 0.13, 0.035, 0.012);
          block(gold, 0, 0.13, 0.37, 0.79, 0.012, 0.042, 0.006);
          block(honey, 0, 0, -0.37, 0.78, 0.24, 0.035, 0.012);
          const first = sx < 0 ? (sz ? 0 : 4) : sz ? 8 : 12;
          for (let i = 0; i < 10; i++) {
            const k = first + (((i / 10) * 4.2) | 0),
              c = lacquer[k % 17],
              z = -0.27 + i * 0.052,
              tab = i % 3 === 0;
            at(
              ((i % 2) - 0.5) * 0.02,
              0.012 + 0.01 * sin(i * 7),
              z,
              () => {
                tablet(c, 0, 0.21, 0, 0.62, 0.4, 0.03, 0.02, mix(c, milk, 0.18));
                if (tab) {
                  const x = (i / 3 - 1.5) * 0.15;
                  tablet(mix(c, milk, 0.45), x, 0.44, 0.006, 0.13, 0.07, 0.014, 0.02, milk);
                  ring(c, x, 0.445, 0.021, 0, 0.022, 0, tau, 10);
                } else line(milk, -0.27, 0.39, 0.032, 0.27, 0.39, 0.014);
              },
              0,
              -0.5 + 0.02 * i,
            );
          }
          at(0, 0.012, 0.27, () => caseOf(first + 4, 0.5, -0.32), 0);
        });
    // Turned finial with a slowly tilted display pressing.
    turn(
      0,
      0.58,
      0,
      [
        [0, 0.09, brass],
        [0.05, 0.05, gold],
        [0.3, 0.03, brass],
        [0.34, 0.06, gold],
        [0.38, 0.03, bronze],
      ],
      14,
    );
    at(
      0,
      1.08,
      0,
      () => {
        disc(0xe8344a, 0.15, 0.4, 30);
        tube(
          gold,
          0.014,
          Array.from({ length: 17 }, (_, i) => [0.155 * cos((tau * i) / 16), 0.155 * sin((tau * i) / 16), 0]),
          24,
          5,
        );
      },
      0.12,
      -0.5,
    );
  });
  finish("Browser bins");

  // --- East: the listening-stage reader, with sealed cases on its steps.
  at(14.5, 0, 5.52, () => {
    const slabby = (c, y, h, w, d, r, top = c, z = 0) => block(c, 0, y, z, w, h, d, r, top);
    slabby(night, 0, 0.1, 3.86, 1.8, 0.5);
    slabby(brass, 0.1, 0.03, 3.9, 1.86, 0.52);
    slabby(indigo, 0.13, 0.25, 3.8, 1.76, 0.48);
    slabby(brass, 0.38, 0.03, 3.9, 1.86, 0.52);
    slabby(walnut, 0.41, 0.05, 3.92, 1.88, 0.52, cherry);
    for (const s of sides) {
      block(gold, 0, 0.457, s * 0.86, 2.9, 0.006, 0.022, 0.008);
    }
    // Upholstered ribs round the plinth.
    for (const s of sides)
      for (let i = 0; i < 25; i++)
        tube(
          i % 2 ? iris : lilac,
          0.028,
          [
            [-1.38 + i * 0.115, 0.15, s * 0.885],
            [-1.38 + i * 0.115, 0.37, s * 0.885],
          ],
          1,
          6,
        );
    slabby(walnut, 0.46, 0.17, 3.3, 1.1, 0.36, cherry, -0.2);
    slabby(gold, 0.62, 0.02, 3.34, 1.14, 0.36, brass, -0.2);
    slabby(wine, 0.635, 0.02, 3.24, 1.04, 0.34, wine, -0.2);
    // Sound rings tooled into the felt around each horn.
    for (const s of sides)
      at(
        s * 1.22,
        0.657,
        -0.26,
        () => {
          for (let i = 0; i < 4; i++)
            ring(
              i % 2 ? mix(wine, coral, 0.6) : gold,
              0,
              0,
              0.001 * i,
              0.21 + i * 0.062,
              0.224 + i * 0.062,
              0,
              tau,
              36,
            );
        },
        0,
        -half,
      );
    // Central reader deck.
    at(0, 0.65, -0.03, () => {
      turn(
        0,
        0,
        0,
        [
          [0, 0.5, night],
          [0.03, 0.53, brass],
          [0.05, 0.52, gold],
          [0.06, 0.42, teal, 0.7],
          [0.1, 0.33, teal, 1.1],
          [0.12, 0.24, brass],
        ],
        44,
      );
      at(
        0,
        0.35,
        0,
        () => {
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
                  [-0.07, 0.6, walnut],
                  [-0.03, 0.72, brass],
                  [0, 0.735, gold],
                  [0.02, 0.71, night],
                  [0.022, 0.66, night],
                ],
                56,
              ),
            0,
            half,
          );
          at(0, 0, 0.035, () => disc(0x6a5cf0, 0.655, 0.95, 72));
          ball(gold, 0, 0, 0.08, 0.075, 0.05, 14);
          ball(milk, -0.02, 0.03, 0.12, 0.018, 0.015, 6, 1.4);
          // Articulated optical pickup.
          at(
            0.72,
            0.17,
            0.04,
            () =>
              turn(
                0,
                0,
                0,
                [
                  [0, 0.11, night],
                  [0.03, 0.12, brass],
                  [0.12, 0.06, gold],
                  [0.17, 0.085, brass],
                ],
                18,
              ),
            0,
            half,
          );
          tube(
            gold,
            0.028,
            [
              [0.72, 0.17, 0.2],
              [0.6, -0.04, 0.24],
              [0.42, -0.13, 0.2],
              [0.3, -0.13, 0.13],
            ],
            18,
            8,
          );
          tablet(cherry, 0.28, -0.13, 0.09, 0.16, 0.1, 0.07, 0.03, honey);
          ball(tint(mint, 1.4), 0.24, -0.13, 0.17, 0.025, 0.02, 8);
        },
        0,
        -1.06,
      );
    });
    // Paired morning-glory horns.
    for (const s of sides)
      at(s * 1.22, 0.655, -0.26, () => {
        turn(
          0,
          0,
          0,
          [
            [0, 0.19, night],
            [0.03, 0.2, brass],
            [0.07, 0.12, cherry],
            [0.1, 0.05, gold],
          ],
          18,
        );
        tube(
          brass,
          0.035,
          [
            [0, 0.08, 0],
            [0, 0.18, 0.03],
            [-s * 0.02, 0.27, 0.175],
          ],
          10,
          8,
        );
        at(
          -s * 0.02,
          0.28,
          0.18,
          () => {
            // Repoussé petals turn back at the lip. The seam wire follows the
            // same twist as the folds, all the way down to the dark throat.
            const bell = (t, v) => {
              const lobe = cos(7 * t),
                a = t + s * 0.31 * v;
              const r = (0.035 + 0.374 * v ** 2) * (1 + 0.119 * v * lobe);
              return [r * cos(a), 0.42 * v - 0.095 * v ** 6 + 0.042 * v * v * lobe, r * sin(a)];
            };
            const enamel = s < 0 ? 0xe6373d : 0xb33779;
            skin(56, 10, (u, v) => {
              const t = tau * u,
                light = 0.5 + 0.5 * cos(7 * t);
              const c =
                v < 0.4
                  ? mix(night, enamel, v * 2.5)
                  : mix(enamel, s < 0 ? amber : blush, light * (0.16 + 0.76 * v ** 3));
              return [...bell(t, v), c, 0.58 + 0.48 * light + 0.19 * v];
            });
            turn(
              0,
              0,
              0,
              [
                [0, 0.033, bronze],
                [0.068, 0.046, brass],
                [0.074, 0.04, gold],
                [0.075, 0.031, night],
              ],
              16,
            );
            for (let i = 0; i < 7; i++) {
              const t = (tau * (i + 0.5)) / 7;
              tube(
                brass,
                0.006,
                Array.from({ length: 9 }, (_, j) => bell(t, 0.2 + 0.1 * j)),
                10,
                5,
              );
            }
            tube(
              gold,
              0.014,
              Array.from({ length: 57 }, (_, i) => bell((tau * i) / 56, 1)),
              84,
              6,
            );
          },
          s * 0.16,
          0.62,
        );
      });
    // Forward shelf of sealed releases, plus three soft-touch controls.
    for (const s of sides)
      for (let i = 0; i < 3; i++)
        at(s * (0.72 + i * 0.45), 0.46, 0.68, () => caseOf(s < 0 ? 5 - i * 2 : 9 + i * 2, 0.42, -0.62));
    block(brass, 0, 0.46, 0.66, 0.86, 0.03, 0.34, 0.07);
    block(night, 0, 0.49, 0.66, 0.8, 0.02, 0.28, 0.06);
    for (let i = -1; i <= 1; i++) {
      turn(
        i * 0.24,
        0.5,
        0.66,
        [
          [0, 0.08, brass],
          [0.02, 0.085, gold],
          [0.03, 0.066, [coral, amber, mint][i + 1], 0.9],
          [0.07, 0.055, [coral, amber, mint][i + 1], 1.25],
        ],
        18,
      );
    }
  });
  finish("Listening-stage reader and petal horns");

  // --- Planting and lamps.
  planter(0.08, 1.02, 0.92, coral);
  planter(14.5, 1.02, 0.72, 0xf39cc4, wine);
  planter(17.32, 1.02, 0.6, amber);
  // Trailing baskets over the cabinet shoulders.
  for (const [x, s] of [
    [L - 0.02, 1],
    [Rr + 0.02, -1],
  ])
    at(x, 2.88, 0.72, () => {
      turn(
        0,
        0,
        0,
        [
          [0, 0.06, brass],
          [0.05, 0.17, gold],
          [0.17, 0.2, brass],
          [0.2, 0.17, walnut],
        ],
        16,
      );
      for (let i = 0; i < 16; i++)
        blade(
          [leaf, fresh, 0x1f6d4b][i % 3],
          i * 2.4,
          0.27 + 0.05 * sin(i * 3),
          0.12 * cos(i * 1.7),
          0.055,
          0,
          0.18,
          0,
        );
      for (let q = -1; q <= 1; q++) {
        const f = (t) => [
          q * 0.13 + s * 0 + 0.05 * sin(t * 5 + q),
          0.2 - 0.95 * t - 0.12 * abs(q) * t,
          0.16 + 0.08 * sin(PI * t),
        ];
        tube(leaf, 0.01, [0, 0.3, 0.6, 1].map(f), 8, 4);
        for (let i = 1; i < 8; i++) blade(i % 2 ? fresh : leaf, i * 2.4 + q, 0.12, -0.02, 0.038, ...f(i / 8));
      }
      for (let i = 0; i < 5; i++)
        flower(i % 2 ? coral : cream, 0.17 * sin(i * 2.4), 0.28, 0.17 * cos(i * 2.4), 0.085, i);
    });
  finish("Planters and trailing baskets");
}
