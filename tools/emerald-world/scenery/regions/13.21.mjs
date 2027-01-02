// Lilycove Department Store rooftop: a cafe garden above the headland at
// sundown. The walkable stage is modelled at full scale. The town, beach,
// lighthouse and bay below are a forced-perspective diorama with the low sun,
// haze and water reflections worked into their pigment.
export const name = "Lilycove City · Department Store Rooftop";
// Gentleman, shopper, sale attendant, old man's companion. All stay live.
export const actors = { 1: 8, 2: 3, 3: 4, 4: 2 };

export default function rooftop(brush) {
  const { T, root, map, random } = brush;
  brush.terrain = () => {}; // paving, planting and sea are all authored here
  const { PI, sin, cos, abs, min, max, hypot, exp, atan2, sqrt, floor, round } = Math;
  const half = PI / 2,
    tau = 2 * PI,
    sides = [-1, 1];
  const night = 0x262048,
    plum = 0x4d2a4c,
    umber = 0x5b3023,
    teak = 0xa8602f,
    honey = 0xd99046;
  const cream = 0xf0dcb4,
    milk = 0xfff4dc,
    sand = 0xdcb887,
    clay = 0xc8573a,
    coral = 0xe9583f;
  const violet = 0x6a4fc0,
    iris = 0x8f7ae0,
    lilac = 0xc5b4ec,
    teal = 0x17807f,
    mint = 0x7ed0b4;
  const leafDark = 0x1e5a3c,
    leaf = 0x3a8a3e,
    fresh = 0x83b936,
    lime = 0xb9cf45;
  const lemon = 0xffcb2e,
    blush = 0xf78f8a,
    rose = 0xe33d6d,
    saffron = 0xeea22c;
  const bronze = 0x8f5529,
    brass = 0xd99b3c,
    gold = 0xffdf8c,
    steel = 0x9fb2c4;
  const metal = new Set([bronze, brass, gold, steel]);
  const tint = (c, k) => new T.Color(c).multiplyScalar(k);
  const mix = (a, b, t) => new T.Color(a).lerp(new T.Color(b), t);
  const sq = (x) => x * x,
    jitter = (r) => (2 * random() - 1) * r,
    pick = (a) => a[floor(random() * a.length)];
  const clamp = (x, a = 0, b = 1) => min(b, max(a, x));
  const smooth = (a, b, x) => {
    const t = clamp((x - a) / (b - a));
    return t * t * (3 - 2 * t);
  };
  const glow = new T.Color(2.1, 1.45, 0.62);

  // --- Light on the diorama. Same sun bearing as the field shader.
  const Ls = [0.83, 0.512, 0.22],
    eye = [8.5, 10.5, 12.5],
    fogged = [0.4, 0.66, 0.95];
  let blocks = () => -99,
    distant = false;
  function shadeAt(x, y, z) {
    for (let t = 0.25; t < 7; t += 0.3)
      if (blocks(x + Ls[0] * t, z + Ls[2] * t) > y + Ls[1] * t + 0.03) return 0;
    return 1;
  }
  // Rose over the open sea, apricot toward the sun.
  function sky(rx, ry, rz) {
    const l = hypot(rx, ry, rz) || 1;
    rx /= l;
    ry = max(0.02, ry / l);
    rz /= l;
    const s = max(0, rx * Ls[0] + ry * Ls[1] + rz * Ls[2]),
      e = smooth(-0.7, 0.85, rx),
      h = exp(-2.6 * ry);
    const hot = 7 * s ** 160 + 1.1 * s ** 22 + 0.34 * s ** 5;
    return [
      0.2 + (0.62 + 0.46 * e) * h + hot * 1.1,
      0.27 + (0.24 + 0.26 * e) * h + hot * 0.72,
      0.52 + (0.13 - 0.16 * e) * h + hot * 0.3,
    ];
  }
  // Undo the shader's cool fill and blue distance so the dusk colours survive.
  function solve(c, x, y, z) {
    const r = hypot(x - eye[0], y - eye[1], z - eye[2]),
      away = hypot(x - 8.5, z - 5); // the shader's farAir
    const f = 0.2 * smooth(24, 46, away) + 0.32 * smooth(52, 120, away);
    const w = 0.34 * smooth(22, 42, r),
      e = smooth(-8, 26, x);
    const veil = [1.0, 0.7, 0.52 - 0.1 * e],
      fill = [0.52, 0.56, 0.8],
      lift = [0.017, 0.021, 0.056];
    const g = 0.33 * c[0] + 0.45 * c[1] + 0.22 * c[2];
    c = c.map((v) => v + (g - v) * 0.38 * f);
    const q = c.map((v, i) => ((v + (veil[i] - v) * w - f * fogged[i]) / (1 - f) - lift[i]) / fill[i]),
      m = 0.2 * f * f * max(q[0], q[1], q[2], 0.05);
    return q.map((v) => clamp(0.5 * (v + m + sqrt(sq(v - m) + 0.004)), 0, 2.5)); // soft floor keeps distant hues natural
  }
  function lit(c, x, y, z, nx, ny, nz, k = 1) {
    const d = max(0, nx * Ls[0] + ny * Ls[1] + nz * Ls[2]),
      key = d > 0.02 ? d * shadeAt(x + nx * 0.06, y + ny * 0.06, z + nz * 0.06) * 1.5 : 0;
    const up = 0.5 + 0.5 * ny;
    return [
      c.r * k * (1.5 * key + 0.36 + 0.12 * up),
      c.g * k * (0.92 * key + 0.31 + 0.17 * up),
      c.b * k * (0.5 * key + 0.4 + 0.36 * up),
    ];
  }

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
    if (distant) {
      const q = solve(lit(paint, p.x, p.y, p.z, n.x, n.y, n.z, k), p.x, p.y, p.z);
      P.push(p.x, p.y, p.z);
      N.push(-0.83, -0.512, -0.22);
      C.push(...q);
      return P.length / 3 - 1;
    }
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
  const emit = (label, kind) => {
    finish(label);
    if (kind) root.children.at(-1).userData.fieldMaterial = kind;
  };

  // --- Small botany. Leaves are folded blades lit as one soft mass.
  function leafAt(c, x, y, z, dx, dy, dz, l, w, ox, oy, oz, k = 1) {
    let sx = -dz,
      sz = dx;
    const q = hypot(sx, sz) || 1;
    sx *= w / q;
    sz *= w / q;
    const mx = x + dx * l * 0.5,
      my = y + dy * l * 0.5 + l * 0.1,
      mz = z + dz * l * 0.5;
    const a = pt(c, x, y, z, ox, oy, oz, k * 0.62),
      b = pt(c, mx + sx, my - w * 0.35, mz + sz, ox + (sx / w) * 0.45, oy, oz + (sz / w) * 0.45, k * 0.92);
    const d = pt(
        c,
        mx - sx,
        my - w * 0.35,
        mz - sz,
        ox - (sx / w) * 0.45,
        oy,
        oz - (sz / w) * 0.45,
        k * 0.92,
      ),
      m = pt(c, mx, my, mz, ox, oy + 0.3, oz, k * 1.16);
    const t = pt(c, x + dx * l, y + dy * l - l * 0.08, z + dz * l, ox, oy, oz, k * 1.24);
    F.push(a, b, m, m, b, t, a, m, d, m, t, d);
  }
  function grass(x, y, z, h, w, c0, c1, a = random() * tau, bend = 0.5) {
    const u = cos(a),
      v = sin(a),
      s = P.length / 3;
    for (const [t, q, c] of [
      [0, 1, c0],
      [0.55, 0.7, mix(c0, c1, 0.55)],
    ])
      for (const e of sides)
        pt(
          c,
          x + u * h * bend * t * t - v * w * q * e,
          y + h * t,
          z + v * h * bend * t * t + u * w * q * e,
          u * 0.3,
          0.9,
          v * 0.3,
        );
    pt(c1, x + u * h * bend, y + h, z + v * h * bend, u * 0.3, 0.9, v * 0.3);
    F.push(s, s + 1, s + 2, s + 2, s + 1, s + 3, s + 2, s + 3, s + 4);
  }
  function bloom(c, x, y, z, r, nx = 0, ny = 1, nz = 0, petals = 5) {
    const up = abs(ny) > 0.95 ? [1, 0, 0] : [0, 1, 0];
    let ax = up[1] * nz - up[2] * ny,
      ay = up[2] * nx - up[0] * nz,
      az = up[0] * ny - up[1] * nx;
    const l = hypot(ax, ay, az);
    ax /= l;
    ay /= l;
    az /= l;
    const bx = ny * az - nz * ay,
      by = nz * ax - nx * az,
      bz = nx * ay - ny * ax,
      t0 = random() * tau;
    const go = (a, q, h) => {
      const u = cos(a) * q,
        v = sin(a) * q;
      return [x + ax * u + bx * v + nx * h, y + ay * u + by * v + ny * h, z + az * u + bz * v + nz * h];
    };
    for (let j = 0; j < petals; j++) {
      const a = t0 + (j * tau) / petals,
        g = (0.52 * tau) / petals,
        i = P.length / 3;
      for (const [e, q, h, k] of [
        [0, 0.1, 0, 0.72],
        [-g, 0.72, 0.16, 1],
        [0, 1, 0.2, 1.16],
        [g, 0.72, 0.16, 1],
      ])
        pt(c, ...go(a + e, q * r, h * r), nx, ny, nz, k);
      F.push(i, i + 1, i + 2, i, i + 2, i + 3);
    }
    const i = P.length / 3;
    pt(gold, ...go(0, 0, r * 0.24), nx, ny, nz, 1.1);
    for (let j = 0; j < 6; j++) pt(lemon, ...go((j * tau) / 6, r * 0.22, r * 0.1), nx, ny, nz, 0.95);
    for (let j = 0; j < 6; j++) F.push(i, i + 1 + j, i + 1 + ((j + 1) % 6));
  }
  // Rounded shrub: a dark heart under layered leaves, with fruit or flowers.
  function shrub(
    x,
    y,
    z,
    rx,
    ry,
    { n: count = 230, l = 0.13, hues = [leafDark, leaf, leaf, fresh], fruit, petal, m = 9 } = {},
  ) {
    turn(
      x,
      y - ry * 0.8,
      z,
      [0, 0.35, 0.75, 1.15, 1.5, 1.62].map((h, i) => [
        h * ry,
        rx * [0.5, 0.78, 0.86, 0.72, 0.38, 0.01][i],
        leafDark,
        0.42 + 0.07 * i,
      ]),
      10,
    );
    for (let i = 0; i < count; i++) {
      const v = 1 - (1.72 * (i + 0.5)) / count,
        a = i * 2.39996 + jitter(0.3),
        q = sqrt(max(0, 1 - v * v));
      const ox = q * cos(a),
        oz = q * sin(a),
        e = 0.8 + random() * 0.2;
      let dx = ox + jitter(0.7),
        dy = v * 0.75 + 0.25 + jitter(0.5),
        dz = oz + jitter(0.7);
      const s = hypot(dx, dy, dz);
      const c = mix(pick(hues), lime, 0.35 * max(0, v) * random());
      leafAt(
        c,
        x + ox * rx * e,
        y + v * ry * e,
        z + oz * rx * e,
        dx / s,
        dy / s,
        dz / s,
        l * (0.75 + 0.55 * random()),
        l * 0.27,
        ox * 0.8,
        v * 0.8 + 0.35,
        oz * 0.8,
        0.62 + (0.33 * (v + 1)) / 2 + 0.25 * random(),
      );
    }
    for (let i = 0; i < m; i++) {
      const a = i * 2.4 + 0.8,
        v = 0.75 - (1.1 * i) / m,
        q = sqrt(1 - v * v),
        ox = q * cos(a),
        oz = q * sin(a);
      if (fruit)
        at(
          x + ox * rx * 1.02,
          y + v * ry * 1.02,
          z + oz * rx * 1.02,
          () => {
            turn(
              0,
              -0.058,
              0,
              [
                [0, 0.004, fruit, 0.8],
                [0.018, 0.032, fruit, 0.86],
                [0.055, 0.046, fruit, 1],
                [0.09, 0.034, fruit, 1.1],
                [0.116, 0.006, fruit, 1.1],
              ],
              9,
            );
          },
          0,
          jitter(0.5),
          jitter(0.5),
        );
      if (petal)
        bloom(
          petal,
          x + ox * rx * 1.08,
          y + v * ry * 1.08,
          z + oz * rx * 1.08,
          0.062 + random() * 0.02,
          ox * 0.75,
          v * 0.6 + 0.5,
          oz * 0.75,
        );
    }
  }
  // A trailing mat over a trough or rail: leaves along +X with blossoms.
  function trail(x0, x1, y, z, { petal = rose, spread = 0.1, dense = 95, drop = 0.12, l = 0.09 } = {}) {
    const n = round((x1 - x0) * dense);
    for (let i = 0; i < n; i++) {
      const u = x0 + (x1 - x0) * random(),
        a = random() * PI,
        s = sin(a),
        o = cos(a);
      const w = spread * (0.75 + 0.35 * sin(u * 5.3)),
        yy = y + s * w * 0.8 - (s < 0.35 ? drop * random() : 0);
      let dx = jitter(0.8),
        dy = s * 0.7 + jitter(0.4),
        dz = o + jitter(0.4);
      const q = hypot(dx, dy, dz);
      leafAt(
        pick([leafDark, leaf, fresh, leaf]),
        u,
        yy,
        z + o * w,
        dx / q,
        dy / q,
        dz / q,
        l * (0.7 + 0.6 * random()),
        l * 0.3,
        0,
        s + 0.2,
        o,
        0.65 + 0.5 * s * random() + 0.1,
      );
      if (petal && random() < 0.17)
        bloom(
          random() < 0.8 ? petal : mix(petal, milk, 0.5),
          u,
          yy + s * 0.03,
          z + o * (w + 0.03),
          0.045 + 0.02 * random(),
          (dx / q) * 0.3,
          s * 0.7 + 0.3,
          o * 0.8,
        );
    }
  }

  // --- Plan. Solid cells and the roof outline come from the cartridge grid.
  const solids = [];
  for (let z = 0; z < 8; z++) for (let x = 0; x < 18; x++) if (map.solid(x, z)) solids.push([x, z]);
  const stair = map.warps[0],
    air = (x, z) => x > 15.4 && z < 1.6;
  if (
    stair.x !== 13 ||
    stair.z !== 3 ||
    !map.solid(9, 1) ||
    !map.solid(10, 1) ||
    !map.solid(1, 3) ||
    !map.solid(1, 5) ||
    !map.solid(5, 5) ||
    !map.solid(16, 4) ||
    map.solid(16, 3)
  )
    throw Error("Rooftop does not match the cartridge");
  const props = [
    [12, 0.55, 14.4, 3.4, 0.5],
    [8.55, 0.45, 10.45, 1.2, 0.42],
    [0.55, 2.6, 2.45, 3.45, 0.36],
    [0.55, 4.6, 2.45, 5.45, 0.36],
    [4.6, 4.75, 6.4, 5.35, 0.24],
    [8.75, 4.85, 10.3, 5.2, 0.2],
    [15.8, 3.7, 16.4, 5.3, 0.26],
    [-0.5, -0.5, 17.5, 0.02, 0.3],
    [-0.5, 6.8, 17.5, 7.2, 0.3],
    [-0.5, 0, -0.05, 7, 0.3],
    [17.05, 1.8, 17.5, 7, 0.3],
    [15.1, -0.5, 15.6, 2.1, 0.3],
    [15.2, 1.6, 17.5, 2.1, 0.3],
  ];
  // Contact shade and long patches of evening sun on the paving.
  function paved(c, x, z, k = 1) {
    let g = 1;
    for (const [a, b, d, e, s] of props)
      g *= 1 - s * exp(-4.6 * hypot(max(0, a - x, x - d), max(0, b - z, z - e)));
    const warm = 0.5 + 0.5 * sin(x * 0.62 + z * 0.35 - 1.1);
    const q = new T.Color(c).multiplyScalar(g * k * (0.94 + 0.09 * warm));
    q.b *= 0.98 - 0.12 * warm;
    q.r *= 1 + 0.05 * warm;
    return q;
  }

  // --- Paving. Bevelled octagons with living clover joints.
  const stone = [0xe9c99c, 0xe4bd92, 0xeed3a9, 0xdfb797, 0xe8c4a4, 0xf0d6b4];
  for (let z = 0; z < 7; z++)
    for (let x = 0; x < 18; x++) {
      if (air(x, z)) continue;
      if (!(x === 13 && (z === 1 || z === 2))) {
        const s = P.length / 3;
        for (const [u, v] of [
          [-0.5, 0.5],
          [0.5, 0.5],
          [0.5, -0.5],
          [-0.5, -0.5],
        ])
          pt(paved(0x6f6448, x + u, z + v), x + u, -0.02, z + v, 0, 1, 0);
        quad(s, s + 1, s + 2, s + 3);
      } else continue;
      const c = mix(stone[(x * 5 + z * 3 + ((x * z) % 4)) % 6], pick(stone), random() * 0.6),
        a = 0.487,
        b = 0.282,
        k0 = 0.95 + random() * 0.09,
        m = 4;
      const rim = [];
      const corner = [
        [a, -b],
        [a, b],
        [b, a],
        [-b, a],
        [-a, b],
        [-a, -b],
        [-b, -a],
        [b, -a],
      ];
      for (let i = 0; i < 8; i++)
        for (let j = 0; j < m; j++) {
          const p0 = corner[i],
            p1 = corner[(i + 1) % 8];
          rim.push([p0[0] + ((p1[0] - p0[0]) * j) / m, p0[1] + ((p1[1] - p0[1]) * j) / m]);
        }
      let prev;
      const inlay = (x * 7 + z * 11) % 9 === 0;
      for (const [s, y, k, d] of [
        [1, -0.02, 0.62],
        [0.985, -0.004, 0.9],
        [0.955, 0, 1.07],
        [0.8, 0, 1.0],
        [0.79, -0.003, 0.84],
        [0.765, -0.003, 0.84],
        [0.755, 0, 1.05],
        [0.42, 0, 0.985],
      ]) {
        const base = P.length / 3;
        for (const [u, v] of rim) {
          const r = 1 / hypot(u, v),
            wear = 0.985 + 0.03 * sin(x * 3.1 + u * 9 + z) * cos(z * 2.3 + v * 8);
          pt(
            paved(inlay && s < 0.76 ? mix(c, clay, 0.33) : c, x + u * s, z + v * s, k * k0 * wear),
            x + u * s,
            y,
            z + v * s,
            u * r * (s > 0.96 ? 0.5 : 0),
            1,
            v * r * (s > 0.96 ? 0.5 : 0),
          );
        }
        if (prev !== undefined)
          for (let j = 0; j < 32; j++) {
            const e = (j + 1) % 32;
            F.push(prev + j, base + j, base + e, prev + j, base + e, prev + e);
          }
        prev = base;
      }
      const o = pt(paved(inlay ? mix(c, clay, 0.33) : c, x, z, k0), x, 0, z, 0, 1, 0);
      for (let j = 0; j < 32; j++) F.push(o, prev + ((j + 1) % 32), prev + j);
    }
  // Mortar bed and a terracotta border under the rails and troughs.
  const strip = (x0, x1, z0, z1, c, y) =>
    skin(round((x1 - x0) * 5), max(1, round((z1 - z0) * 5)), (u, v) => {
      const x = x0 + (x1 - x0) * u,
        z = z1 + (z0 - z1) * v;
      return [x, y, z, paved(c, x, z), 1];
    });
  strip(-0.5, 17.5, 6.5, 7.0, 0x6f6448, -0.02);
  strip(-0.5, 17.5, 6.94, 7.4, cream, 0.0);
  for (let i = 0; i < 60; i++) {
    const u = -0.35 + i * 0.3 + 0.0;
    for (const j of [0, 1])
      block(
        paved(pick([0xc98058, 0xd2906a, 0xbd7452]), u + j * 0.15, 6.6),
        u + j * 0.15 - 0.02,
        -0.03,
        6.6 + j * 0.17,
        0.285,
        0.034,
        0.155,
        0.02,
      );
  }
  for (let z = 0; z < 7; z++)
    for (let x = 0; x < 17; x++) {
      const u = x + 0.5,
        v = z + 0.5;
      if (
        air(u + 0.4, v - 0.4) ||
        hypot(u - 7.5, v - 2.95) < 1.3 ||
        (x >= 11 && x <= 14 && z < 3) ||
        (v > 6.45 && z === 6)
      )
        continue;
      const s = P.length / 3;
      pt(paved(0x47663a, u, v), u, 0.012, v, 0, 1, 0);
      for (const [i, j] of [
        [0.2, 0],
        [0, 0.2],
        [-0.2, 0],
        [0, -0.2],
      ])
        pt(paved(0x3c4a2c, u + i, v + j), u + i, -0.012, v + j, 0, 1, 0);
      for (let i = 0; i < 4; i++) F.push(s, s + 1 + ((i + 1) % 4), s + 1 + i);
      for (let i = 0; i < 30; i++) {
        const a = jitter(1),
          b = jitter(1 - abs(a)),
          g = paved(0x466f30, u, v),
          t = paved(mix(leaf, lime, 0.25 + 0.6 * random()), u, v);
        grass(u + a * 0.185, 0, v + b * 0.185, 0.035 + 0.05 * random(), 0.011, g, t, undefined, 0.7);
      }
      if ((x * 3 + z * 7) % 4 === 0)
        for (let i = 0; i < 4; i++) {
          const a = jitter(0.12),
            b = jitter(0.11 - abs(a) * 0.5);
          bloom(
            paved(i % 4 ? milk : blush, u, v, 1.05),
            u + a,
            0.05 + random() * 0.025,
            v + b,
            0.026,
            0,
            1,
            0,
            6,
          );
        }
    }
  emit("Octagon pavers, clover joints", 6);

  // Inlaid mariner's rose in the open floor, its long point toward the bay.
  at(7.5, 0.004, 2.95, () => {
    const disc = (r, R, c, k = 1, y = 0, m = 64) =>
      skin(m, 1, (u, v) => {
        const t = -tau * u,
          q = r + (R - r) * v;
        return [q * cos(t), y, q * sin(t), paved(c, 7.5 + q * cos(t), 2.95 + q * sin(t), k), 1];
      });
    disc(0.0, 1.16, 0xdcb48a);
    disc(1.05, 1.16, 0x9a4a37, 1, 0.002);
    disc(1.02, 1.05, brass, 0.9, 0.003);
    disc(0.7, 0.735, 0x2b7272, 1, 0.002);
    disc(0.38, 0.41, brass, 0.9, 0.002);
    for (let i = 0; i < 40; i++) {
      const a = (tau * i) / 40;
      at(1.105 * cos(a), 0.004, 1.105 * sin(a), () =>
        disc(0, 0.018 + 0.012 * (i % 5 === 0), i % 5 ? sand : gold, 1, 0, 8),
      );
    }
    for (const [n, r, w, o, c, d] of [
      [8, 0.68, 0.1, PI / 8, 0xc98b58, 0xe9caa0],
      [4, 0.84, 0.15, PI / 4, 0x1f6e74, 0x67b0a4],
      [4, 1.0, 0.19, 0, 0xb64331, 0xf2d6a6],
    ])
      for (let i = 0; i < n; i++) {
        const a = o + (tau * i) / n,
          R = r,
          q = PI / (n === 8 ? 8 : 4);
        for (const e of sides) {
          const s = P.length / 3;
          for (const [t, l] of [
            [0, 0],
            [a, R],
            [a + e * q, w * 1.35],
          ])
            pt(
              paved(e > 0 ? c : d, 7.5 + l * cos(t), 2.95 + l * sin(t)),
              l * cos(t),
              0.004 + (n === 8 ? 0 : 0.001) + (r === 1 ? 0.001 : 0),
              l * sin(t),
              0,
              1,
              0,
            );
          e > 0 ? F.push(s, s + 2, s + 1) : F.push(s, s + 1, s + 2);
        }
      }
    disc(0, 0.1, brass, 1, 0.007, 24);
    disc(0, 0.07, 0x1f6e74, 1, 0.008, 24);
  });
  emit("Mariner's rose inlay", 6);

  // --- Coping, cornice and rail around the real outline.
  // Each run is drawn along local +X with the open air on local -Z.
  const outline = [
    [-0.5, 7.45],
    [-0.5, -0.5],
    [15.5, -0.5],
    [15.5, 1.5],
    [17.5, 1.5],
    [17.5, 7.45],
  ];
  const run = (a, b, draw) => {
    const dx = b[0] - a[0],
      dz = b[1] - a[1];
    at(a[0], 0, a[1], () => draw(hypot(dx, dz)), atan2(-dz, dx));
  };
  function coping(L, e0 = 0.12, e1 = 0.12) {
    const x = L / 2 + (e1 - e0) / 2,
      W = L + e0 + e1;
    block(milk, x, -0.02, 0.06, W, 0.075, 0.42, 0.03);
    block(mix(0x8fa7dd, lilac, 0.35), x, -0.09, 0.02, W - 0.04, 0.07, 0.42, 0.02);
    block(cream, x, -0.19, 0.03, W, 0.1, 0.34, 0.02);
    block(mix(0x7288c9, lilac, 0.2), x, -0.3, 0.06, W - 0.04, 0.11, 0.3, 0.01);
    const n = round(L / 0.17);
    for (let i = 0; i < n; i++) {
      const u = ((i + 0.5) * L) / n;
      at(u, -0.3, -0.09, () => block(cream, 0, 0, 0, 0.085, 0.1, 0.1, 0.02));
    }
  }
  // Turned balusters, a coral handrail and brass-capped piers.
  function rail(L, piers, { y = 0.055, first = true, last = true } = {}) {
    const post = (u) => {
      block(cream, u, y, 0, 0.24, 0.1, 0.24, 0.03);
      block(milk, u, y + 0.1, 0, 0.18, 0.46, 0.18, 0.035);
      block(clay, u, y + 0.24, 0, 0.194, 0.12, 0.194, 0.035);
      block(cream, u, y + 0.56, 0, 0.25, 0.06, 0.25, 0.03);
      turn(
        u,
        y + 0.62,
        0,
        [
          [0, 0.09, bronze],
          [0.02, 0.05, brass],
          [0.05, 0.075, coral],
          [0.1, 0.095, coral, 1.1],
          [0.15, 0.075, coral, 1.2],
          [0.185, 0.02, gold],
          [0.2, 0.004, gold],
        ],
        14,
      );
    };
    block(cream, L / 2, y - 0.01, 0, L, 0.07, 0.17, 0.02, milk);
    for (let i = 0; i < piers; i++) {
      const a = (L * i) / piers,
        b = (L * (i + 1)) / piers,
        n = round((b - a - 0.24) / 0.17);
      for (let j = 0; j < n; j++) {
        const u = a + 0.12 + ((b - a - 0.24) * (j + 0.5)) / n;
        turn(
          u,
          y + 0.05,
          0,
          [
            [0, 0.045, cream, 0.8],
            [0.03, 0.045, cream],
            [0.05, 0.022, sand],
            [0.13, 0.048, cream, 0.95],
            [0.19, 0.043, cream, 1.05],
            [0.32, 0.019, milk],
            [0.36, 0.034, brass],
            [0.385, 0.022, milk],
            [0.43, 0.036, cream],
          ],
          8,
        );
      }
      if (i || first) post(a);
      if (i === piers - 1 && last) post(b);
    }
    // Rounded rail with a lit crown.
    const prof = [
      [-0.075, 0],
      [-0.09, 0.03],
      [-0.075, 0.065],
      [-0.03, 0.085],
      [0.03, 0.085],
      [0.075, 0.065],
      [0.09, 0.03],
      [0.075, 0],
    ];
    skin(max(2, round(L * 2)), 7, (u, v) => {
      const q = prof[min(7, round(v * 7))];
      return [u * L, y + 0.48 + q[1], -q[0], q[1] > 0.06 ? mix(coral, blush, 0.35) : coral, 1];
    });
    tube(
      brass,
      0.012,
      [
        [0, y + 0.53, 0.095],
        [L / 2, y + 0.53, 0.095],
        [L, y + 0.53, 0.095],
      ],
      max(2, round(L)),
      5,
    );
  }
  for (let i = 1; i < outline.length; i++)
    run(outline[i - 1], outline[i], (L) =>
      coping(L, i === 3 || i === 4 ? -0.05 : 0.1, i === 2 || i === 3 ? 0.1 : 0.1),
    );
  at(17.5, 0, 7.45, () => coping(18), PI);
  emit("Coping and dentil cornice");
  run([-0.26, 6.95], [-0.26, -0.26], (L) => rail(L, 4));
  run([-0.26, -0.26], [15.2, -0.26], (L) => rail(L, 8, { first: false }));
  run([15.2, -0.26], [15.2, 1.8], (L) => rail(L, 1, { first: false }));
  run([15.2, 1.8], [17.26, 1.8], (L) => rail(L, 1, { first: false }));
  run([17.26, 1.8], [17.26, 6.95], (L) => rail(L, 3, { first: false }));
  emit("Garden rail");
  run([17.26, 6.95], [-0.26, 6.95], (L) => rail(L, 9, { first: false, last: false }));
  emit("South rail");

  // --- Rail planting: glazed troughs and climbers in the solid edge cells.
  function trough(x0, x1, z, c, petal) {
    const L = x1 - x0;
    block(umber, (x0 + x1) / 2, 0, z, L - 0.08, 0.04, 0.22, 0.02);
    block(c, (x0 + x1) / 2, 0.035, z, L, 0.2, 0.29, 0.08, mix(c, milk, 0.25));
    block(0x4a3324, (x0 + x1) / 2, 0.2, z, L - 0.08, 0.045, 0.21, 0.05);
    for (let i = 0; i < round(L / 0.3); i++)
      at(x0 + 0.15 + i * 0.3, 0.13, z + 0.15, () =>
        ring(mix(c, milk, 0.55), 0, 0, 0, 0.05, 0.07, PI, tau, 10),
      );
    for (let i = 0; i < L * 46; i++) {
      const u = x0 + 0.06 + (L - 0.12) * random(),
        a = random() * tau,
        h = 0.16 + 0.2 * random();
      grass(u, 0.24, z + jitter(0.09), h, 0.017, leafDark, mix(leaf, lime, random() * 0.8), a, 0.55);
    }
    for (let i = 0; i < L * 11; i++) {
      const u = x0 + 0.08 + (L - 0.16) * random(),
        h = 0.36 + 0.17 * random(),
        v = z + jitter(0.1);
      tube(
        leaf,
        0.007,
        [
          [u, 0.22, v],
          [u + jitter(0.02), h * 0.7, v + 0.01],
          [u + jitter(0.05), h, v + 0.03],
        ],
        3,
        4,
      );
      bloom(random() < 0.72 ? petal : milk, u, h, v + 0.03, 0.062 + 0.02 * random(), jitter(0.3), 0.8, 0.5);
    }
  }
  trough(1.15, 3.0, 0.12, teal, blush);
  trough(4.15, 5.7, 0.12, 0x8a4f9c, lemon);
  trough(6.7, 8.3, 0.12, clay, milk);
  trough(11.0, 11.95, 0.12, teal, rose);
  at(0.02, 0, 0, () => {
    at(
      0,
      0,
      0,
      () => {
        trough(-3.0, -1.3, 0, clay, lemon);
        trough(-6.2, -4.7, 0, teal, blush);
      },
      half,
    );
  });
  at(17.0, 0, 0, () => at(0, 0, 0, () => trough(2.75, 3.55, 0, saffron, rose), -half));
  at(17.0, 0, 0, () => at(0, 0, 0, () => trough(5.65, 6.55, 0, teal, lilac), -half));
  emit("Rail troughs");
  // Bougainvillea spilling over selected bays.
  for (const [a, b, c] of [
    [5.4, 8.6, rose],
    [10.6, 12.5, 0xf2673c],
  ])
    at(0, 0, -0.26, () => trail(a, b, 0.6, 0, { petal: c, dense: 120, drop: 0.34, spread: 0.12 }));
  at(-0.26, 0, 0, () =>
    at(0, 0, 0, () => trail(-4.8, -2.6, 0.6, 0, { petal: rose, dense: 120, drop: 0.34, spread: 0.12 }), half),
  );
  at(0, 0, 6.98, () => {
    trail(2.2, 4.0, 0.53, 0.03, { petal: 0xf2673c, dense: 110, drop: 0.36, spread: 0.09 });
    trail(11.2, 13.9, 0.53, 0.03, { petal: rose, dense: 110, drop: 0.36, spread: 0.09 });
  });
  emit("Bougainvillea");

  // --- Citrus planters.
  for (const [z, c, fruit, petal] of [
    [3, saffron, lemon, undefined],
    [5, saffron, undefined, coral],
  ])
    at(1.5, 0, z + 0.04, () => {
      for (const u of [-0.78, 0.78])
        for (const v of [-0.24, 0.24])
          turn(
            u,
            0,
            v,
            [
              [0, 0.05, umber],
              [0.05, 0.06, bronze],
              [0.08, 0.045, umber],
            ],
            8,
          );
      block(umber, 0, 0.06, 0, 1.76, 0.05, 0.66, 0.05);
      block(c, 0, 0.09, 0, 1.86, 0.32, 0.76, 0.12, mix(c, milk, 0.3));
      block(clay, 0, 0.18, 0, 1.874, 0.1, 0.774, 0.12);
      block(mix(c, milk, 0.45), 0, 0.4, 0, 1.92, 0.055, 0.82, 0.12);
      block(0x4a3021, 0, 0.41, 0, 1.72, 0.055, 0.62, 0.1);
      for (let i = 0; i < 7; i++)
        at((i - 3) * 0.25, 0.23, 0.389, () => {
          for (let j = 0; j < 4; j++)
            at(
              0,
              0,
              0,
              () =>
                plate(milk, 0, [
                  [0, 0.008],
                  [0.021, 0.03],
                  [0, 0.052],
                  [-0.021, 0.03],
                ]),
              0,
              0,
              j * half,
            );
          ring(gold, 0, 0, 0.002, 0, 0.012, 0, tau, 8);
        });
      for (let i = 0; i < 3; i++) {
        const u = (i - 1) * 0.57,
          h = 0.74 + [0.02, 0.1, -0.01][i];
        tube(
          umber,
          0.03,
          [
            [u, 0.42, 0],
            [u + 0.03, 0.6, 0.01],
            [u, h, 0],
          ],
          4,
          6,
        );
        shrub(u, h + 0.02, 0.0, 0.3, 0.27, {
          fruit,
          petal,
          m: fruit ? 9 : 12,
          l: 0.14,
          hues: [leafDark, leaf, leaf, fresh, fresh],
        });
      }
      trail(-0.84, 0.84, 0.45, 0.28, {
        petal: fruit ? milk : lemon,
        dense: 60,
        drop: 0.13,
        spread: 0.07,
        l: 0.07,
      });
      trail(-0.84, 0.84, 0.45, -0.28, { petal: milk, dense: 40, drop: 0.06, spread: 0.06, l: 0.07 });
    });
  emit("Citrus and hibiscus planters");

  // --- Stair pavilion. The doorway is the live warp, the steps really drop.
  at(13, 0, 0, () => {
    const front = 2.72,
      back = 0.52,
      W = 1.42,
      H = 2.12,
      w = 0.56,
      R = 0.56,
      spring = 1.16;
    // Stucco front with an arched opening.
    const wall = 0xf3dcb8,
      arc = (u) => spring + sqrt(max(0, R * R - u * u));
    const face = (u, y) => [
      u,
      y,
      front,
      mix(wall, blush, 0.1 * (1 - y / H)),
      0.86 + 0.14 * smooth(0, 0.5, y),
    ];
    const n0 = N.length;
    skin(4, 8, (a, b) => face(-W + 0.12 + (W - 0.12 - w) * a, H * b));
    skin(4, 8, (a, b) => face(w + (W - 0.12 - w) * a, H * b));
    skin(20, 4, (a, b) => {
      const u = -w + 2 * w * a,
        y = arc(u);
      return face(u, y + (H - y) * b);
    });
    // The entrance looks away from the low sun, so it sits in soft shade.
    for (let i = n0; i < N.length; i += 3) {
      N[i] = -0.42;
      N[i + 1] = 0.1;
      N[i + 2] = 0.9;
    }
    for (let i = n0; i < C.length; i++) C[i] *= 1.22;
    for (const s of sides) {
      skin(
        5,
        8,
        (a, b) => {
          const t = half * a;
          return [
            s * (W - 0.12 + 0.12 * sin(t)),
            H * b,
            front - 0.12 + 0.12 * cos(t),
            wall,
            0.86 + 0.14 * smooth(0, 0.5, H * b),
          ];
        },
        s < 0,
      );
      skin(
        6,
        8,
        (a, b) => [
          s * W,
          H * b,
          front - 0.12 + (back - front + 0.12) * a,
          wall,
          0.84 + 0.16 * smooth(0, 0.6, H * b),
        ],
        s < 0,
      );
    }
    skin(8, 4, (a, b) => [W - 2 * W * a, H * b, back, wall, 0.9]);
    // Jambs, soffit and a lamp-lit shaft down to the fifth floor.
    const deep = (y, z) =>
      mix(mix(0xffc478, 0xe07a4c, smooth(front, 1.2, z)), 0x6b2f45, smooth(-0.1, -1.3, y));
    for (const s of sides)
      skin(
        8,
        10,
        (a, b) => {
          const z = front - (front - 0.7) * a,
            y = -1.35 + (spring + 1.35) * b;
          return [s * w, y, z, deep(y, z), 1.05];
        },
        s > 0,
      );
    skin(12, 8, (a, b) => {
      const t = PI * a,
        z = front - (front - 0.7) * b;
      return [R * cos(t), spring + R * sin(t), z, deep(1.6, z), 0.95];
    });
    skin(6, 8, (a, b) => [
      -w + 2 * w * a,
      -1.35 + (arc(-w + 2 * w * a) + 1.35) * b,
      0.7,
      deep(-1.35 + 3 * b, 0.8),
      0.9,
    ]);
    for (let i = 0; i < 6; i++) {
      const z = 2.42 - 0.3 * i,
        y = -0.19 * (i + 1);
      block(mix(0xeec28c, 0x8b4557, i / 6), 0, y - 0.03, z - 0.15 + 0.02, 2 * w, 0.04 + 0.0, 0.32, 0.01);
      block(
        mix(clay, 0x6b2f45, i / 7),
        0,
        y - 0.0,
        z - 0.015,
        2 * w - 0.02,
        0.022,
        0.045,
        0.01,
        mix(brass, 0x8b4557, i / 8),
      );
      skin(4, 1, (a, b) => [-w + 2 * w * a, y + 0.19 * b, z, mix(teal, 0x44243c, i / 7), 0.8]);
    }
    // Brass handrails run down both jambs.
    for (const s of sides) {
      tube(
        brass,
        0.018,
        [
          [s * 0.49, 0.6, 2.55],
          [s * 0.49, -0.45, 0.85],
        ],
        2,
        6,
      );
      block(brass, s * 0.49, 0, 2.55, 0.03, 0.6, 0.03, 0.008);
      ball(gold, s * 0.49, 0.62, 2.55, 0.03, 0.03, 8);
    }
    // Glazed arch border, keystone and piers.
    for (let i = 0; i <= 18; i++) {
      const t = (PI * i) / 18,
        q = R + 0.085,
        c = i % 2 ? teal : milk;
      at(
        q * cos(t),
        spring + q * sin(t),
        front,
        () => tablet(c, 0, 0, -0.01, 0.125, 0.13, 0.055, 0.02, mix(c, milk, 0.2)),
        0,
        0,
        t - half,
      );
    }
    for (const s of sides)
      for (let j = 0; j < 9; j++)
        tablet(j % 2 ? teal : milk, s * (w + 0.085), 0.1 + j * 0.125, front - 0.01, 0.13, 0.115, 0.055, 0.02);
    for (const s of sides) {
      block(clay, s * (w + 0.085), 0, front + 0.03, 0.2, 0.05, 0.16, 0.02);
      // Low wing planters occupy the solid cells beside the approach.
      const u = s * 1.0;
      block(umber, u, 0, 3.08, 0.78, 0.05, 0.7, 0.08);
      block(0xe9cda3, u, 0.04, 3.08, 0.8, 0.36, 0.72, 0.12, cream);
      block(teal, u, 0.13, 3.08, 0.812, 0.09, 0.732, 0.12);
      block(milk, u, 0.39, 3.08, 0.86, 0.05, 0.78, 0.12);
      block(0x4a3324, u, 0.4, 3.08, 0.68, 0.05, 0.6, 0.1);
      shrub(u - 0.05 * s, 0.6, 2.98, 0.26, 0.24, { petal: s > 0 ? rose : lemon, m: 13, n: 190, l: 0.13 });
      shrub(u + 0.12 * s, 0.52, 3.24, 0.15, 0.13, { petal: milk, m: 7, n: 80, l: 0.1 });
      shrub(u - 0.22 * s, 0.51, 3.23, 0.13, 0.12, {
        n: 70,
        l: 0.1,
        hues: [0x39706a, 0x5fa08c, mint],
        petal: lilac,
        m: 5,
      });
      // Lanterns
      tube(
        bronze,
        0.016,
        [
          [s * 0.98, 1.62, front],
          [s * 0.98, 1.68, front + 0.1],
          [s * 0.98, 1.64, front + 0.17],
        ],
        6,
        6,
      );
      turn(
        s * 0.98,
        1.36,
        front + 0.17,
        [
          [0, 0.03, bronze],
          [0.02, 0.075, brass],
          [0.04, 0.06, glow],
          [0.12, 0.082, glow],
          [0.19, 0.06, glow],
          [0.2, 0.085, brass],
          [0.235, 0.05, brass],
          [0.28, 0.012, gold],
        ],
        12,
      );
    }
    // Scalloped awning, kept above head height and shallow for the field view.
    for (let i = 0; i < 10; i++) {
      const a0 = -0.86 + i * 0.172,
        c = i % 2 ? milk : coral;
      skin(
        2,
        6,
        (a, b) => [
          a0 + 0.172 * a,
          1.96 - 0.085 * sin(b * half) - 0.1 * b * b,
          front + 0.02 + 0.32 * b,
          c,
          0.92 + 0.12 * (1 - b),
        ],
        true,
      );
      skin(
        6,
        2,
        (a, b) => [
          a0 + 0.172 * a,
          1.778 - b * (0.05 + 0.05 * sin(PI * a)),
          front + 0.342 + 0.004 * b,
          c,
          0.98,
        ],
        true,
      );
    }
    tube(
      brass,
      0.014,
      [
        [-0.87, 1.97, front + 0.03],
        [0, 1.97, front + 0.03],
        [0.87, 1.97, front + 0.03],
      ],
      4,
      6,
    );
    // Medallion with the lower floor and a downward chevron.
    at(0, 2.3, front + 0.12, () => {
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
              [-0.03, 0.24, bronze],
              [0.02, 0.262, brass],
              [0.05, 0.25, gold],
              [0.05, 0.222, 0x2d57b0, 0.9],
              [0.055, 0.001, 0x3f74d6, 1.1],
            ],
            36,
          ),
        0,
        half,
      );
      const w = 0.034,
        z = 0.062;
      for (const [a, b, c, d] of [
        [-0.03, 0.085, -0.12, 0.085],
        [-0.12, 0.085, -0.125, 0.01],
        [-0.125, 0.01, -0.06, 0.025],
        [-0.06, 0.025, -0.035, -0.03],
        [-0.035, -0.03, -0.06, -0.085],
        [-0.06, -0.085, -0.125, -0.07],
        [0.04, 0.085, 0.04, -0.09],
        [0.04, 0.085, 0.13, 0.085],
        [0.04, 0.005, 0.105, 0.005],
      ])
        line(milk, a, b, z, c, d, w);
      for (const [a, b] of [
        [-0.12, 0.085],
        [-0.125, 0.01],
        [-0.06, 0.025],
        [-0.035, -0.03],
        [-0.06, -0.085],
        [0.04, 0.085],
      ])
        ring(milk, a, b, z, 0, w / 2, 0, tau, 8);
    });
    // Climbing roses on a teak trellis soften the long west wall.
    at(
      -W,
      0,
      1.55,
      () => {
        for (let i = 0; i < 6; i++) block(teak, -0.75 + i * 0.3, 0.04, 0.035, 0.028, 1.72, 0.03, 0.006);
        for (let j = 0; j < 6; j++) block(honey, 0, 0.24 + j * 0.29, 0.055, 1.72, 0.028, 0.03, 0.006);
        for (const [a, b, c] of [
          [-0.7, -0.15, 0.5],
          [0.1, 0.75, -0.2],
          [0.55, -0.4, 0.25],
        ])
          tube(
            umber,
            0.014,
            [
              [a, 0.0, 0.09],
              [(a + b) / 2 + 0.1, 0.55, 0.08],
              [b, 1.05, 0.09],
              [c, 1.7, 0.08],
            ],
            14,
            5,
            (t) => 1.3 - 0.7 * t,
          );
        for (let i = 0; i < 620; i++) {
          const v = random() ** 0.85,
            spread = 0.3 + 0.52 * v,
            m = 0.22 * sin(v * 7) + (i % 2 ? 0.3 : -0.3) * v,
            u = clamp(m + jitter(spread), -0.86, 0.86),
            y = 0.12 + 1.72 * v,
            z = 0.07 + 0.09 * random();
          let dx = jitter(0.9),
            dy = jitter(0.6) - 0.1,
            dz = 0.6;
          const q = hypot(dx, dy, dz);
          leafAt(
            pick([leafDark, leaf, leaf, fresh]),
            u,
            y,
            z,
            dx / q,
            dy / q,
            dz / q,
            0.11 + 0.05 * random(),
            0.036,
            dx * 0.3,
            0.35,
            1,
            0.7 + 0.4 * random(),
          );
          if (i % 9 === 0)
            bloom(
              pick([blush, rose, milk, blush]),
              u,
              y,
              z + 0.08,
              0.055 + 0.025 * random(),
              dx * 0.3,
              0.25,
              0.9,
            );
        }
      },
      -half,
    );
    // Parapet and meadow roof.
    const cz = (front + back) / 2,
      D = front - back;
    block(cream, 0, H - 0.02, cz, 2 * W + 0.16, 0.09, D + 0.16, 0.16);
    block(mix(0x7f97d6, lilac, 0.3), 0, H + 0.07, cz, 2 * W + 0.06, 0.05, D + 0.06, 0.15);
    block(milk, 0, H + 0.12, cz, 2 * W + 0.14, 0.07, D + 0.14, 0.16);
    block(0x55702e, 0, H + 0.13, cz, 2 * W - 0.12, 0.09, D - 0.12, 0.13, 0x5f8a33);
    for (let i = 0; i < 1500; i++) {
      const u = jitter(W - 0.1),
        v = cz + jitter(D / 2 - 0.1),
        edge = min(W - abs(u), D / 2 - abs(v - cz));
      grass(
        u,
        H + 0.21,
        v,
        (0.07 + 0.15 * random()) * (0.6 + 0.5 * smooth(0, 0.3, edge)),
        0.018,
        0x3f6b2c,
        mix(leaf, lime, 0.25 + 0.7 * random()),
        undefined,
        0.6,
      );
    }
    for (let i = 0; i < 90; i++) {
      const u = jitter(W - 0.14),
        v = cz + jitter(D / 2 - 0.14),
        h = 0.17 + 0.12 * random();
      grass(u, H + 0.2, v, h, 0.006, leaf, leaf, 0, 0);
      bloom(
        pick([milk, lemon, coral, lilac, milk]),
        u,
        H + 0.2 + h,
        v,
        0.05 + 0.025 * random(),
        jitter(0.3),
        0.9,
        0.3,
      );
    }
    // Solar vents: two small cowls catch the light.
    for (const [u, v] of [
      [-0.8, 1.15],
      [0.86, 0.98],
    ]) {
      turn(
        u,
        H + 0.18,
        v,
        [
          [0, 0.12, bronze],
          [0.04, 0.09, brass],
          [0.3, 0.09, steel],
          [0.32, 0.17, steel],
          [0.4, 0.19, steel, 1.1],
          [0.47, 0.13, brass],
          [0.5, 0.02, gold],
        ],
        16,
      );
      for (let i = 0; i < 10; i++)
        at(
          u + 0.092 * cos((i * tau) / 10),
          H + 0.27,
          v + 0.092 * sin((i * tau) / 10),
          () => block(plum, 0, 0, 0, 0.012, 0.14, 0.02, 0.003),
          (-i * tau) / 10,
        );
    }
    // A little cutter turns on a verdigris bearing between the two vents.
    // Tip the beaten sails back so their curved faces catch the evening sky.
    at(0, H + 0.19, cz + 0.19, () => {
      turn(
        0,
        0,
        0,
        [
          [0, 0.28, bronze],
          [0.27, 0.22, teal],
          [0.31, 0.24, brass],
          [0.34, 0.21, gold],
          [0.42, 0.12, teal],
          [0.45, 0.08, mint],
          [0.47, 0.061, bronze],
          [0.62, 0.055, brass],
        ],
        24,
      );
      ball(gold, 0, 0.53, 0, 0.09, 0.085, 12);
      at(
        0,
        0.61,
        0,
        () => {
          tube(
            gold,
            0.028,
            [
              [-0.92, 0, 0],
              [0.94, 0, 0],
            ],
            1,
            8,
          );
          plate(
            gold,
            0,
            [
              [0.82, -0.12],
              [1.09, 0],
              [0.82, 0.12],
              [0.88, 0],
            ],
            1.35,
          );
          for (const s of sides)
            plate(teal, 0, [
              [-0.98, 0],
              [-1.09, s * 0.15],
              [-0.79, s * 0.115],
              [-0.68, 0],
            ]);
          // Swept hull with a gold sheer strake.
          const sheer = (u) => 0.17 + 0.12 * sq(2 * u - 1) + 0.05 * u;
          skin(24, 4, (u, v) => [
            (u - 0.5) * (1.04 + 0.48 * v),
            -0.018 + sheer(u) * v,
            0.075 * sin(PI * u) * sin(PI * v),
            v === 1 ? gold : mix(night, teal, v),
            1,
          ]);
          tube(
            gold,
            0.022,
            Array.from({ length: 17 }, (_, i) => [(i / 16 - 0.5) * 1.52, sheer(i / 16) - 0.018, 0]),
            20,
            6,
          );
          tube(
            brass,
            0.022,
            [
              [0, 0.13, 0],
              [0, 1.17, 0],
            ],
            2,
            8,
          );
          ball(gold, 0, 1.17, 0, 0.042, 0.042, 8);
          for (const s of sides) {
            const sail = (u, v) => {
              const w = (s < 0 ? 0.65 : 0.58) * (1 - v) + 0.012;
              return [
                s * u * w,
                0.23 + 0.11 * u * (1 - v) + v * (s < 0 ? 0.82 : 0.68),
                0.17 * sin(PI * u) * (1 - v),
                mix(s < 0 ? coral : saffron, milk, 0.15 + 0.64 * v),
                0.82 + 0.28 * sin(PI * u),
              ];
            };
            skin(10, 8, sail, s < 0);
            tube(
              gold,
              0.014,
              Array.from({ length: 9 }, (_, i) => sail(1, i / 8).slice(0, 3)),
              8,
              5,
            );
          }
          plate(coral, 0, [
            [0, 1.16],
            [-0.29, 1.09],
            [0, 1.053],
          ]);
        },
        0.09,
        -0.49,
      );
    });
  });
  emit("Stair pavilion");

  // --- Drinks machines, facing the terrace.
  const cans = [
    [0x2f8fd0, milk],
    [0xf25a3c, lemon],
    [lemon, 0xf08a24],
    [0x39a86b, milk],
    [0xe34a7a, milk],
    [0x7a5bd0, lilac],
  ];
  function can(c, x, y, z, s = 1) {
    turn(
      x,
      y,
      z,
      [
        [0, 0.03 * s, steel],
        [0.012 * s, 0.038 * s, c[0], 0.85],
        [0.045 * s, 0.038 * s, c[0]],
        [0.05 * s, 0.0385 * s, c[1]],
        [0.075 * s, 0.0385 * s, c[1]],
        [0.08 * s, 0.038 * s, c[0]],
        [0.115 * s, 0.038 * s, c[0], 1.1],
        [0.13 * s, 0.03 * s, steel],
        [0.135 * s, 0.025 * s, gold],
      ],
      10,
    );
  }
  function bottle(c, x, y, z) {
    turn(
      x,
      y,
      z,
      [
        [0, 0.03, c, 0.8],
        [0.02, 0.037, c],
        [0.07, 0.037, mix(c, milk, 0.5), 1.1],
        [0.075, 0.038, milk],
        [0.105, 0.038, milk],
        [0.11, 0.037, c],
        [0.14, 0.034, c, 1.1],
        [0.17, 0.014, mix(c, milk, 0.4)],
        [0.185, 0.014, milk],
        [0.19, 0.017, coral],
        [0.21, 0.017, coral],
      ],
      10,
    );
  }
  function vendor(x, body, trim, fizz) {
    at(x, 0, 0.82, () => {
      const W = 0.88,
        D = 0.66,
        H = 1.78,
        f = D / 2;
      for (const u of sides) block(night, u * 0.34, 0, 0.0, 0.1, 0.05, 0.5, 0.02);
      block(body, 0, 0.045, 0, W, H - 0.045, D, 0.09, mix(body, milk, 0.25));
      block(mix(body, night, 0.4), 0, 0.045, 0.005, W + 0.012, 0.1, D + 0.012, 0.09);
      block(brass, 0, 0.145, 0.004, W + 0.008, 0.018, D + 0.008, 0.09);
      // Domed marquee: a droplet and three bubbles, no lettering.
      block(trim, 0, H - 0.33, 0.012, W + 0.03, 0.26, D + 0.03, 0.1, mix(trim, milk, 0.3));
      block(brass, 0, H - 0.345, 0.012, W + 0.045, 0.018, D + 0.045, 0.1);
      block(brass, 0, H - 0.075, 0.012, W + 0.045, 0.018, D + 0.045, 0.1);
      at(0, H - 0.2, f + 0.03, () => {
        tablet(milk, 0, 0, -0.005, 0.56, 0.18, 0.016, 0.08, tint(milk, 1.35));
        const drop = [];
        for (let j = 0; j <= 20; j++) {
          const t = (PI * 0.86 * j) / 20 - PI * 0.43 - half;
          drop.push([0.045 * cos(t), -0.02 + 0.045 * sin(t)]);
        }
        drop.push([0, 0.07]);
        plate(fizz, 0.013, drop);
        for (const [u, v, r] of [
          [-0.13, 0.01, 0.03],
          [-0.19, -0.03, 0.018],
          [-0.08, -0.045, 0.014],
          [0.13, 0.01, 0.03],
          [0.19, -0.03, 0.018],
          [0.08, -0.045, 0.014],
        ])
          ring(fizz, u, v, 0.013, 0, r, 0, tau, 14);
      });
      // Lit showcase with three stocked shelves.
      const x0 = -0.36,
        x1 = 0.17,
        y0 = 0.66,
        y1 = 1.4,
        back = f - 0.14;
      tablet(night, (x0 + x1) / 2, (y0 + y1) / 2, f - 0.0, x1 - x0 + 0.09, y1 - y0 + 0.09, 0.018, 0.05, plum);
      plate(tint(0xfff0c8, 1.35), f + 0.0185, [
        [x0, y0],
        [x1, y0],
        [x1, y1],
        [x0, y1],
      ]);
      for (let r = 0; r < 3; r++) {
        const y = y0 + 0.02 + r * 0.245;
        block(steel, (x0 + x1) / 2, y - 0.014, f + 0.052, x1 - x0, 0.014, 0.075, 0.006, milk);
        for (let i = 0; i < 6; i++) {
          const u = x0 + 0.045 + i * 0.088;
          r === 1
            ? bottle(cans[(i * 2 + (fizz === cans[0][0] ? 0 : 3)) % 6][0], u, y, f + 0.055)
            : can(cans[(floor(i / 2) + r + (fizz === cans[0][0] ? 0 : 3)) % 6], u, y, f + 0.055, 1.18);
        }
        for (let i = 0; i < 3; i++) {
          const u = x0 + 0.09 + i * 0.176;
          tablet(milk, u, y - 0.026, f + 0.092, 0.1, 0.026, 0.006, 0.006);
          ball(
            i === r ? tint(0xff5a3a, 1.4) : tint(0x74e08a, 1.2),
            u + 0.066,
            y - 0.026,
            f + 0.094,
            0.009,
            0.009,
            6,
          );
        }
      }
      const frame = (c, z, d, o) => {
        for (const u of [x0 - o, x1 + o])
          tablet(c, u, (y0 + y1) / 2, z, 0.035, y1 - y0 + 2 * o + 0.03, d, 0.015);
        for (const v of [y0 - o, y1 + o])
          tablet(c, (x0 + x1) / 2, v, z, x1 - x0 + 2 * o + 0.03, 0.035, d, 0.015);
      };
      frame(brass, f, 0.115, 0.035);
      const g = tint(0xffffff, 1.25);
      plate(g, f + 0.118, [
        [x0 + 0.02, y0 + 0.4],
        [x0 + 0.02, y0 + 0.34],
        [x0 + 0.3, y1 - 0.02],
        [x0 + 0.26, y1 - 0.02],
      ]);
      plate(g, f + 0.118, [
        [x0 + 0.02, y0 + 0.3],
        [x0 + 0.02, y0 + 0.28],
        [x0 + 0.35, y1 - 0.02],
        [x0 + 0.335, y1 - 0.02],
      ]);
      // Selector column: coin slot, bill mouth, return cup and round keys.
      tablet(mix(trim, night, 0.35), 0.315, 1.02, f, 0.155, 0.74, 0.02, 0.04, mix(trim, night, 0.2));
      for (let i = 0; i < 6; i++)
        at(0.285 + (i % 2) * 0.06, 1.3 - floor(i / 2) * 0.075, f + 0.02, () =>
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
                  [0, 0.024, brass],
                  [0.012, 0.024, brass],
                  [0.013, 0.018, cans[i][0]],
                  [0.024, 0.012, cans[i][0], 1.2],
                ],
                10,
              ),
            0,
            half,
          ),
        );
      tablet(night, 0.315, 1.055, f + 0.02, 0.1, 0.05, 0.008, 0.01, 0x1b3d38);
      for (let i = 0; i < 3; i++)
        tablet(tint(0x8dffc0, 1.2), 0.288 + i * 0.027, 1.055, f + 0.028, 0.012, 0.026, 0.002, 0.003);
      tablet(steel, 0.315, 0.965, f + 0.02, 0.09, 0.055, 0.012, 0.015);
      tablet(night, 0.315, 0.965, f + 0.032, 0.012, 0.036, 0.003, 0.004);
      tablet(steel, 0.315, 0.875, f + 0.02, 0.1, 0.04, 0.014, 0.01);
      tablet(night, 0.315, 0.875, f + 0.034, 0.08, 0.012, 0.003, 0.004);
      tablet(night, 0.315, 0.74, f + 0.018, 0.1, 0.08, 0.012, 0.02);
      at(0.315, 0.705, f + 0.035, () => block(brass, 0, 0, 0, 0.1, 0.03, 0.04, 0.012));
      // Delivery hatch with a can waiting under the flap.
      tablet(night, -0.09, 0.38, f - 0.004, 0.56, 0.21, 0.02, 0.04, plum);
      at(-0.09, 0.335, f + 0.03, () =>
        at(0, 0, 0, () => can(cans[fizz === cans[0][0] ? 0 : 1], 0, -0.07, 0, 1.1), 0, 0, half),
      );
      tablet(steel, -0.09, 0.445, f + 0.012, 0.52, 0.075, 0.03, 0.02, mix(steel, milk, 0.4));
      block(brass, -0.09, 0.275, f + 0.02, 0.6, 0.02, 0.05, 0.008);
      tablet(mix(body, milk, 0.18), 0, 0.205, f - 0.002, 0.74, 0.075, 0.014, 0.02);
      for (let i = 0; i < 9; i++)
        tablet(night, -0.32 + i * 0.08, 0.205, f + 0.012, 0.05, 0.012, 0.003, 0.004);
      // Enamel waves around the flank.
      for (const s of sides)
        at(
          (s * W) / 2,
          0,
          0,
          () => {
            for (let j = 0; j < 3; j++)
              skin(18, 1, (u, v) => [
                -0.3 + 0.6 * u,
                0.45 + j * 0.09 + 0.045 * sin(u * tau * 1.5 + j) + 0.04 * v,
                0.004,
                j === 1 ? milk : trim,
                1,
              ]);
          },
          s * half,
        );
      for (let i = 0; i < 5; i++)
        block(mix(body, night, 0.35), -0.26 + i * 0.13, H - 0.002, -0.05, 0.07, 0.012, 0.36, 0.005);
      // Enamel citrus wedges on the rear rail, clear of the cooling slots.
      at(
        0,
        H + 0.038,
        -0.265,
        () => {
          const pulp = fizz === cans[0][0] ? lime : 0xff8b21;
          block(trim, 0, -0.05, 0, 0.74, 0.067, 0.09, 0.026, gold);
          ring(cream, 0, 0, 0, 0, 0.312, 0, PI, 32);
          skin(
            32,
            2,
            (u, v) => [
              (0.312 + 0.03 * v) * cos(PI * u),
              (0.312 + 0.03 * v) * sin(PI * u),
              0.018 * sin(PI * v),
              pulp,
              1,
            ],
            true,
          );
          for (let j = 0; j < 5; j++) {
            const a = (PI * j) / 5;
            skin(
              6,
              2,
              (u, v) => {
                const t = a + 0.045 + 0.535 * u,
                  r = 0.043 + 0.237 * v;
                return [
                  r * cos(t),
                  r * sin(t),
                  -0.003 + sin(PI * v) * (0.021 + 0.022 * sin(PI * u)),
                  mix(pulp, milk, 0.32 * (1 - v)),
                  1.08,
                ];
              },
              true,
            );
          }
        },
        0,
        -0.62,
      );
    });
  }
  vendor(9, 0x24689e, 0x2d95b8, 0x2f8fd0);
  vendor(10, 0xc8412f, 0xf08a35, 0xf25a3c);
  // Bottle crate and a returned can beside the machines.
  at(
    8.47,
    0,
    0.36,
    () => {
      block(teak, 0, 0, 0, 0.34, 0.03, 0.26, 0.01);
      for (const v of [-0.12, 0.12])
        for (let j = 0; j < 3; j++) block(honey, 0, 0.03 + j * 0.065, v, 0.34, 0.048, 0.018, 0.006);
      for (const u of [-0.16, 0.16])
        for (let j = 0; j < 3; j++) block(teak, u, 0.03 + j * 0.065, 0, 0.018, 0.048, 0.24, 0.006);
      for (let i = 0; i < 6; i++)
        bottle(cans[(i * 5) % 6][0], -0.1 + (i % 3) * 0.1, 0.05, -0.055 + floor(i / 3) * 0.11);
    },
    0.18,
  );
  emit("Drinks machines");

  // --- Cafe furniture
  const rattan = 0xc98a4a;
  function glass(c, x, y, z) {
    turn(
      x,
      y,
      z,
      [
        [0, 0.026, milk],
        [0.01, 0.028, c, 0.95],
        [0.075, 0.036, c, 1.1],
        [0.077, 0.03, mix(c, milk, 0.5)],
        [0.08, 0.034, milk],
        [0.1, 0.038, milk],
        [0.1, 0.03, mix(c, milk, 0.4)],
      ],
      12,
    );
    tube(
      coral,
      0.005,
      [
        [x - 0.01, y + 0.05, z],
        [x + 0.012, y + 0.1, z],
        [x + 0.035, y + 0.17, z],
      ],
      3,
      5,
    );
    at(x - 0.036, y + 0.095, z, () => ring(lemon, 0, 0, 0, 0, 0.022, 0, tau, 10), 0.5);
  }
  function plateOf(x, y, z, c) {
    turn(
      x,
      y,
      z,
      [
        [0, 0.05, milk],
        [0.008, 0.08, milk],
        [0.016, 0.095, c],
        [0.018, 0.09, milk],
        [0.012, 0.05, cream],
      ],
      20,
    );
    turn(
      x,
      y + 0.014,
      z,
      [
        [0, 0.045, 0xd98b45],
        [0.02, 0.055, 0xe7a155],
        [0.045, 0.05, 0xfff0d0],
        [0.06, 0.052, 0xfff0d0],
        [0.075, 0.03, 0xffdfae],
      ],
      12,
    );
    ball(rose, x + 0.005, y + 0.1, z, 0.018, 0.018, 8);
  }
  // Violet two-seat settee: curved rattan back, woven sides, piped cushions.
  at(5.5, 0, 5.0, () => {
    for (const u of [-0.78, 0.78])
      for (const v of [-0.2, 0.2])
        turn(
          u,
          0,
          v,
          [
            [0, 0.02, brass],
            [0.03, 0.028, brass],
            [0.05, 0.022, umber],
            [0.24, 0.034, teak],
          ],
          8,
        );
    block(teak, 0, 0.2, 0, 1.78, 0.055, 0.56, 0.1);
    block(umber, 0, 0.185, 0.01, 1.7, 0.03, 0.5, 0.08);
    // The low back faces north so the seats look onto the terrace.
    const back = (t, h) => {
      const a = PI * (1 - t),
        q = (v) => Math.sign(v) * abs(v) ** 0.55;
      return [0.86 * q(cos(a)), h, -0.02 - 0.27 * q(sin(a))];
    };
    const rimY = (t) => 0.47 + 0.07 * sin(PI * t);
    for (let i = 0; i <= 46; i++) {
      const t = i / 46,
        a = back(t, 0.25),
        b = back(t, rimY(t));
      tube(
        i % 2 ? rattan : honey,
        0.0085,
        [a, [((a[0] + b[0]) / 2) * 1.012, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2 - 0.01], b],
        3,
        4,
      );
    }
    for (const h of [0.32, 0.4])
      tube(
        rattan,
        0.009,
        Array.from({ length: 17 }, (_, i) => back(i / 16, h)),
        32,
        5,
      );
    tube(
      teak,
      0.028,
      Array.from({ length: 17 }, (_, i) => back(i / 16, rimY(i / 16))),
      36,
      8,
    );
    for (const s of sides) {
      const c = violet;
      skin(
        16,
        8,
        (u, v) => {
          const a = tau * u,
            q = (t) => Math.sign(t) * abs(t) ** 0.38,
            r = v < 0.55 ? 1 : cos(((v - 0.55) / 0.45) * half) ** 0.45;
          return [
            s * 0.41 + 0.385 * r * q(cos(a)),
            0.255 + 0.13 * (v < 0.55 ? (v / 0.55) * 0.6 : 0.6 + 0.4 * sin(((v - 0.55) / 0.45) * half)),
            0.03 + 0.225 * r * q(sin(a)),
            mix(c, iris, 0.35 * v),
            0.8 + 0.25 * v,
          ];
        },
        true,
      );
      tube(
        gold,
        0.007,
        Array.from({ length: 25 }, (_, i) => {
          const a = (tau * i) / 24,
            q = (t) => Math.sign(t) * abs(t) ** 0.38;
          return [s * 0.41 + 0.385 * q(cos(a)), 0.335, 0.03 + 0.225 * q(sin(a))];
        }),
        40,
        4,
      );
      ball(gold, s * 0.41, 0.385, 0.03, 0.014, 0.008, 8);
    }
    for (const [u, c, d, a] of [
      [-0.62, coral, milk, 0.35],
      [0.6, teal, lemon, -0.4],
    ])
      at(
        u,
        0.47,
        -0.12,
        () => {
          skin(10, 10, (p, q) => {
            const x = 2 * p - 1,
              y = 2 * q - 1,
              e = sqrt(max(0, (1 - x ** 4) * (1 - y ** 4)));
            return [
              x * 0.125 * (1 - 0.08 * y * y),
              y * 0.125 * (1 - 0.08 * x * x),
              0.052 * e,
              mix(c, d, abs(sin(7 * x + 7 * y)) > 0.93 ? 0.8 : 0),
              0.9 + 0.15 * e,
            ];
          });
          skin(
            10,
            10,
            (p, q) => {
              const x = 2 * p - 1,
                y = 2 * q - 1,
                e = sqrt(max(0, (1 - x ** 4) * (1 - y ** 4)));
              return [x * 0.125 * (1 - 0.08 * y * y), y * 0.125 * (1 - 0.08 * x * x), -0.052 * e, c, 0.8];
            },
            true,
          );
        },
        a,
        -0.35,
      );
  });
  emit("Violet settee");
  // Marble bistro table with two bentwood chairs.
  at(9.5, 0, 5.0, () => {
    const top = 0.56;
    turn(
      0,
      0,
      0,
      [
        [0, 0.19, bronze],
        [0.02, 0.2, brass],
        [0.045, 0.11, bronze],
        [0.09, 0.035, umber],
        [0.3, 0.024, umber],
        [0.36, 0.04, brass],
        [0.4, 0.024, umber],
        [top - 0.03, 0.06, umber],
        [top - 0.025, 0.27, brass],
        [top - 0.01, 0.285, brass],
        [top, 0.28, gold],
      ],
      28,
    );
    skin(36, 5, (u, v) => {
      const a = -tau * u,
        r = 0.272 * v,
        x = r * cos(a),
        z = r * sin(a),
        vein = abs(sin(9 * x + 5 * z + 2 * sin(8 * z + 3 * x)));
      return [x, top + 0.004, z, mix(milk, 0x9fb0b8, 0.55 * max(0, 1 - vein * 7)), 1];
    });
    glass(0xffb347, -0.13, top + 0.004, 0.05);
    glass(0xf27a86, 0.1, top + 0.004, -0.1);
    plateOf(0.1, top + 0.004, 0.11, teal);
    turn(
      -0.04,
      top + 0.004,
      -0.12,
      [
        [0, 0.03, teal],
        [0.03, 0.045, teal, 1.1],
        [0.07, 0.03, teal],
        [0.09, 0.034, mint],
        [0.09, 0.02, umber],
      ],
      14,
    );
    for (let i = 0; i < 5; i++) {
      const a = i * 1.3,
        u = -0.04 + 0.045 * cos(a),
        v = -0.12 + 0.045 * sin(a),
        h = top + 0.19 + 0.03 * sin(i * 3);
      tube(
        leaf,
        0.004,
        [
          [-0.04, top + 0.08, -0.12],
          [(u - 0.04) / 2, h - 0.05, (v - 0.12) / 2],
          [u, h, v],
        ],
        3,
        4,
      );
      bloom(i % 2 ? lemon : milk, u, h, v, 0.035, cos(a) * 0.3, 0.9, sin(a) * 0.3);
    }
    for (const s of sides)
      at(
        s * 0.6,
        0,
        0.02,
        () => {
          // local +Z is the sitter's front
          for (const u of sides) {
            tube(
              teak,
              0.015,
              [
                [u * 0.15, 0, 0.17],
                [u * 0.135, 0.17, 0.14],
                [u * 0.13, 0.33, 0.12],
              ],
              5,
              6,
            );
            tube(
              teak,
              0.015,
              [
                [u * 0.17, 0, -0.19],
                [u * 0.14, 0.33, -0.13],
                [u * 0.145, 0.52, -0.17],
                [u * 0.1, 0.7, -0.2],
                [0, 0.755, -0.21],
              ],
              12,
              6,
            );
          }
          tube(
            teak,
            0.01,
            [
              [-0.14, 0.15, 0.13],
              [0, 0.15, 0.0],
              [0.14, 0.15, 0.13],
            ],
            8,
            5,
          );
          tube(
            rattan,
            0.01,
            [
              [-0.11, 0.34, -0.14],
              [-0.085, 0.52, -0.17],
              [0, 0.63, -0.19],
              [0.085, 0.52, -0.17],
              [0.11, 0.34, -0.14],
            ],
            14,
            5,
          );
          turn(
            0,
            0.32,
            0,
            [
              [0, 0.175, umber],
              [0.012, 0.19, teak],
              [0.03, 0.19, honey],
              [0.038, 0.17, rattan],
            ],
            24,
          );
          turn(
            0,
            0.355,
            0,
            [
              [0, 0.15, coral],
              [0.02, 0.165, coral, 1.05],
              [0.04, 0.14, coral, 1.12],
              [0.05, 0.05, blush],
            ],
            24,
          );
          ball(gold, 0, 0.402, 0, 0.012, 0.008, 8);
        },
        s > 0 ? -half - 0.18 : half + 0.18,
      );
  });
  emit("Bistro table and bentwood chairs");
  // Violet shell loungers on the east side, turned to the evening terrace.
  for (const [z, yaw, c] of [
    [4, -half - 0.12, violet],
    [5, -half + 0.1, violet],
  ])
    at(
      16.03,
      0,
      z,
      () => {
        for (const u of sides)
          for (const v of [-0.15, 0.17])
            tube(
              teak,
              0.018,
              [
                [u * 0.24, 0, v * 1.35],
                [u * 0.18, 0.2, v],
              ],
              3,
              7,
            );
        turn(
          0,
          0.17,
          0,
          [
            [0, 0.2, umber],
            [0.02, 0.27, teak],
            [0.05, 0.28, honey],
            [0.055, 0.2, teak],
          ],
          24,
        );
        // Scalloped shell back with a rolled rim.
        const shell = (u, v, o) => {
          const a = -PI * 1.12 * (u - 0.5),
            h = 0.2 + v * (0.03 + 0.5 * max(0, cos((u - 0.5) * 2.95)) ** 0.6),
            r = 0.27 + 0.1 * v + 0.012 * cos(u * PI * 18) * v + o;
          return [r * sin(a) * 1.02, h, -r * cos(a) * 0.92 + 0.05];
        };
        skin(54, 8, (u, v) => [
          ...shell(u, v, 0),
          mix(c, iris, 0.55 * v + 0.15 * cos(u * PI * 18)),
          0.78 + 0.3 * v,
        ]);
        skin(54, 8, (u, v) => [...shell(u, v, 0.028), mix(violet, plum, 0.25), 0.8 + 0.2 * v], true);
        tube(
          gold,
          0.012,
          Array.from({ length: 28 }, (_, i) => shell(i / 27, 1, 0.014)),
          54,
          6,
        );
        skin(
          20,
          8,
          (u, v) => {
            const a = tau * u,
              r = v < 0.5 ? 1 : cos((v - 0.5) * PI) ** 0.5;
            return [
              0.245 * r * cos(a),
              0.215 + 0.12 * (v < 0.5 ? v : 0.5 + 0.5 * sin((v - 0.5) * PI)),
              0.05 + 0.235 * r * sin(a),
              mix(iris, lilac, 0.5 * v),
              0.85 + 0.25 * v,
            ];
          },
          true,
        );
        ball(gold, 0, 0.338, 0.05, 0.013, 0.008, 8);
      },
      yaw,
    );
  at(16.42, 0, 4.5, () => {
    turn(
      0,
      0,
      0,
      [
        [0, 0.1, bronze],
        [0.02, 0.11, brass],
        [0.04, 0.025, umber],
        [0.33, 0.02, umber],
        [0.35, 0.12, teak],
        [0.365, 0.135, honey],
        [0.385, 0.13, rattan],
      ],
      22,
    );
    glass(0x8fd07a, 0.045, 0.387, 0.03);
    turn(
      -0.05,
      0.387,
      -0.02,
      [
        [0, 0.045, coral],
        [0.012, 0.05, coral],
        [0.018, 0.045, milk],
        [0.018, 0.01, cream],
      ],
      14,
    );
  });
  emit("Shell loungers");

  // --- Bay viewer clamped to the north walk, trained on the lighthouse.
  at(3.55, 0, 0.14, () => {
    turn(
      0,
      0,
      0,
      [
        [0, 0.17, umber],
        [0.03, 0.18, bronze],
        [0.06, 0.12, brass],
        [0.09, 0.06, teal],
        [0.5, 0.045, teal],
        [0.55, 0.065, brass],
        [0.6, 0.04, brass],
        [0.68, 0.05, bronze],
      ],
      18,
    );
    at(0, 0.88, 0, () => {
      for (const s of sides) block(brass, s * 0.115, -0.2, 0, 0.022, 0.24, 0.05, 0.01);
      at(
        0,
        0,
        0,
        () => {
          at(
            0,
            0,
            0,
            () =>
              turn(
                0,
                -0.22,
                0,
                [
                  [0, 0.05, night],
                  [0.02, 0.085, brass],
                  [0.04, 0.095, coral],
                  [0.26, 0.115, coral, 1.05],
                  [0.28, 0.125, brass],
                  [0.31, 0.125, brass],
                  [0.33, 0.105, teal],
                  [0.4, 0.12, teal],
                  [0.42, 0.128, brass],
                  [0.44, 0.11, night],
                ],
                22,
              ),
            0,
            -half,
          );
          for (const s of sides)
            at(s * 0.045, 0, 0.2, () =>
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
                      [0, 0.032, night],
                      [0.05, 0.036, brass],
                      [0.08, 0.03, night],
                    ],
                    12,
                  ),
                0,
                half,
              ),
            );
          block(teal, 0, 0.115, -0.02, 0.11, 0.05, 0.12, 0.02, mint);
        },
        -0.55,
        -0.08,
      );
    });
  });
  emit("Bay viewer");

  // --- Festoon lights swagged between slender masts along the bay side.
  const masts = [
      [-0.26, 6.95],
      [-0.26, -0.26],
      [5.62, -0.26],
      [11.5, -0.26],
    ],
    tops = [];
  for (const [x, z] of masts) {
    turn(
      x,
      0.5,
      z,
      [
        [0, 0.035, bronze],
        [0.06, 0.026, umber],
        [1.0, 0.021, umber],
        [1.95, 0.017, umber],
        [1.98, 0.035, brass],
        [2.03, 0.045, brass],
        [2.09, 0.03, gold],
        [2.13, 0.004, gold],
      ],
      10,
    );
    tops.push([x, 2.46, z]);
  }
  tops.push([13 - 1.42, 2.2, 0.6]);
  for (let i = 1; i < tops.length; i++) {
    const a = tops[i - 1],
      b = tops[i],
      L = hypot(b[0] - a[0], b[2] - a[2]),
      sag = 0.09 * L;
    if (L < 1) continue;
    const go = (t) => [
      a[0] + (b[0] - a[0]) * t,
      a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t),
      a[2] + (b[2] - a[2]) * t,
    ];
    tube(
      umber,
      0.01,
      Array.from({ length: 13 }, (_, j) => go(j / 12)),
      36,
      5,
    );
    for (let j = 1, m = round(L / 0.46); j < m; j++) {
      const [x, y, z] = go(j / m);
      turn(
        x,
        y - 0.125,
        z,
        [
          [0, 0.006, glow],
          [0.02, 0.034, glow],
          [0.05, 0.043, glow],
          [0.08, 0.028, glow],
          [0.085, 0.02, bronze],
          [0.125, 0.016, umber],
        ],
        9,
      );
    }
  }
  emit("Festoon lights");

  // --- Living trees in glazed pots, on solid corners only.
  function pot(x, z, s, c, tree = 0.62) {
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
            [0, 0.27, umber],
            [0.04, 0.3, bronze],
            [0.07, 0.27, c, 0.75],
            [0.22, 0.36, c, 0.95],
            [0.38, 0.385, c, 1.05],
            [0.46, 0.35, c, 0.95],
            [0.48, 0.39, brass],
            [0.54, 0.395, gold],
            [0.545, 0.34, brass],
            [0.5, 0.32, 0x4a3021],
            [0.52, 0.001, 0x5a3d28],
          ],
          28,
          (t, i) => (i > 1 && i < 6 ? 1 + 0.018 * cos(t * 14) : 1),
        );
        for (let i = 0; i < 12; i++) {
          const a = (i * tau) / 12;
          at(
            0.387 * cos(a),
            0.33,
            0.387 * sin(a),
            () =>
              plate(milk, 0, [
                [0, -0.05],
                [0.03, 0],
                [0, 0.05],
                [-0.03, 0],
              ]),
            half - a,
          );
        }
        for (let i = 0; i < 60; i++) {
          const a = random() * tau,
            r = 0.3 * sqrt(random());
          grass(
            r * cos(a),
            0.5,
            r * sin(a),
            0.1 + 0.1 * random(),
            0.016,
            leafDark,
            mix(leaf, lime, random() * 0.7),
            a,
            0.8,
          );
        }
        for (let i = 0; i < 9; i++) {
          const a = i * 2.4,
            r = 0.24 + 0.06 * random();
          bloom(
            i % 3 ? milk : lemon,
            r * cos(a),
            0.62 + 0.04 * random(),
            r * sin(a),
            0.05,
            cos(a) * 0.4,
            0.85,
            sin(a) * 0.4,
          );
        }
      },
      0,
      0,
      0,
      s,
    );
    brush.tree(x, z, tree);
  }
  pot(0.12, 0.1, 0.86, teal, 0.4);
  pot(14.72, 1.05, 0.62, clay, 0.3);
  pot(16.98, 2.3, 0.72, 0x8a4f9c, 0.33);
  pot(0.0, 6.62, 0.7, clay, 0.28);
  emit("Tree pots");

  // --- South elevation. Scale tiles, three lit windows and shop awnings.
  const ground = -3.9,
    tide = -4.3;
  at(8.5, 0, 7.44, () => {
    const W = 9.02,
      y0 = ground,
      y1 = -0.32,
      bays = [-7, 0, 7];
    skin(1, 1, (u, v) => [-W + 2 * W * u, y0 + (y1 - y0) * v, 0, 0x6d7fc0, 0.8]);
    const rows = 22,
      rh = (y1 - y0 - 0.5) / rows;
    for (let j = 0; j < rows; j++)
      for (let i = 0; i <= 60; i++) {
        const u = -W + (i + (j % 2) * 0.5) * 0.3,
          v = y0 + 0.5 + (j + 1) * rh;
        if (
          u > W ||
          bays.some((b) => abs(u - b) < 0.98 && v > -2.95 && v < -0.95) ||
          (v < -2.75 && abs(u) < 8.2)
        )
          continue;
        const c = mix(
            mix(0x9db4ea, 0x7f94d6, random()),
            lilac,
            0.25 * random() + 0.35 * ((i + j * 2) % 7 === 0),
          ),
          s = P.length / 3,
          a = 0.148;
        for (const [x, y, z, k] of [
          [-a, 0, 0.012, 0.86],
          [a, 0, 0.012, 0.86],
          [a, -rh * 0.55, 0.03, 1],
          [a * 0.62, -rh * 1.05, 0.042, 1.08],
          [0, -rh * 1.28, 0.046, 1.12],
          [-a * 0.62, -rh * 1.05, 0.042, 1.08],
          [-a, -rh * 0.55, 0.03, 1],
        ])
          pt(c, clamp(u + x, -W, W), v + y, z, x * 1.2, 0.3, 1, k);
        for (let q = 1; q < 6; q++) F.push(s, s + q + 1, s + q);
      }
    for (const s of sides) {
      block(cream, s * (W - 0.05), y0, 0.03, 0.34, y1 - y0, 0.22, 0.04);
      for (let j = 0; j < 8; j++)
        block(j % 2 ? milk : sand, s * (W - 0.05), y0 + 0.1 + j * 0.43, 0.05, 0.42, 0.2, 0.26, 0.04);
    }
    block(cream, 0, -0.98, 0.03, 2 * W, 0.09, 0.14, 0.02);
    block(clay, 0, -1.03, 0.03, 2 * W, 0.05, 0.11, 0.02);
    for (const b of bays)
      at(b, -1.95, 0.05, () => {
        // Bay window: arched head, mullions, curtains, evening lamp and sill box.
        const pane = (u, v) =>
          mix(
            mix(0x3c6ec0, 0xffd08a, smooth(-0.5, 0.55, -v + 0.2 * sin(u * 3))),
            0xfff0c4,
            exp(-6 * (sq(u - 0.25) + sq(v + 0.12))),
          );
        skin(24, 12, (u, v) => {
          const x = -0.82 + 1.64 * u,
            h = 0.42 + 0.3 * sqrt(max(0, 1 - sq(x / 0.86)));
          return [x, -0.62 + (h + 0.62) * v, 0.02, pane(x, -0.62 + (h + 0.62) * v), 1.25];
        });
        for (const s of sides)
          skin(
            10,
            8,
            (u, v) => {
              const x = s * (0.8 - 0.3 * u * (1 - 0.45 * sin(v * PI))),
                h = 0.42 + 0.3 * sqrt(max(0, 1 - sq(x / 0.86)));
              return [
                x,
                -0.62 + (h + 0.6) * v,
                0.035 + 0.012 * cos(u * 22),
                mix(coral, blush, 0.3 + 0.25 * cos(u * 22)),
                1,
              ];
            },
            s > 0,
          );
        const arch = (r, w, z, c, d) => {
          const o = (t) =>
            t < 0.2
              ? [-r, -0.64 + ((0.42 + 0.64) * t) / 0.2]
              : t > 0.8
                ? [r, -0.64 + ((0.42 + 0.64) * (1 - t)) / 0.2]
                : [-r * cos((PI * (t - 0.2)) / 0.6), 0.42 + (r - 0.55) * sin((PI * (t - 0.2)) / 0.6)];
          skin(
            48,
            1,
            (u, v) => {
              const a = o(u),
                e = [0, -0.05],
                L = hypot(a[0] - e[0], a[1] - e[1]);
              return [a[0] - ((a[0] - e[0]) / L) * w * v, a[1] - ((a[1] - e[1]) / L) * w * v, z, c, 1];
            },
            true,
          );
          skin(48, 1, (u, v) => {
            const a = o(u);
            return [a[0], a[1], z - d * v, c, 0.8];
          });
        };
        arch(0.98, 0.16, 0.1, milk, 0.1);
        arch(0.86, 0.05, 0.13, teal, 0.05);
        for (const x of [-0.28, 0.28]) tablet(milk, x, 0.03, 0.03, 0.045, 1.34, 0.05, 0.01);
        tablet(milk, 0, 0.16, 0.03, 1.6, 0.045, 0.06, 0.01);
        block(cream, 0, -0.76, 0.12, 2.02, 0.11, 0.34, 0.03);
        block(clay, 0, -0.93, 0.16, 1.7, 0.17, 0.24, 0.05, coral);
        at(0, 0, 0.17, () =>
          trail(-0.8, 0.8, -0.72, 0, {
            petal: b ? lemon : rose,
            dense: 70,
            drop: 0.2,
            spread: 0.09,
            l: 0.08,
          }),
        );
      });
    // Ground floor display bays under striped awnings.
    for (let i = 0; i < 6; i++)
      at(-6.85 + i * 2.74, y0, 0.03, () => {
        block(0x3b3f78, 0, 0, 0.0, 2.5, 1.02, 0.05, 0.02);
        skin(12, 6, (u, v) => [
          -1.05 + 2.1 * u,
          0.2 + 0.75 * v,
          0.035,
          mix(0xffc875, 0xfff1cb, exp(-7 * sq(u - 0.5)) * v),
          1.35,
        ]);
        for (const u of [-1.12, -0.38, 0.38, 1.12]) tablet(milk, u, 0.52, 0.03, 0.06, 0.98, 0.05, 0.01);
        block(cream, 0, 0, 0.05, 2.5, 0.18, 0.14, 0.02);
        for (let j = 0; j < 5; j++) {
          const u = -0.8 + j * 0.4;
          j % 2
            ? ball([coral, teal, violet][(i + j) % 3], u, 0.32, 0.05, 0.1, 0.13, 8)
            : block([lemon, rose, mint][(i + j) % 3], u, 0.2, 0.05, 0.17, 0.26, 0.04, 0.02);
        }
        const c = [coral, teal, violet][i % 3];
        for (let j = 0; j < 14; j++) {
          const a = -1.33 + j * 0.19,
            q = j % 2 ? milk : c;
          skin(1, 5, (u, v) => [a + 0.19 * u, 1.18 - 0.13 * v - 0.12 * v * v, 0.03 + 0.46 * v, q, 1], true);
          skin(4, 1, (u, v) => [a + 0.19 * u, 0.93 - v * (0.05 + 0.04 * sin(PI * u)), 0.49, q, 0.95], true);
        }
      });
    block(cream, 0, y0, 0.06, 2 * W, 0.08, 0.2, 0.02);
  });
  emit("South elevation");

  // --- Headland diorama
  distant = true;
  const nz2 = (x, z) => sin(x * 1.27 + 2.1 * sin(z * 0.71)) * cos(z * 1.13 - 1.4 * sin(x * 0.53));
  const rough = (x, z) =>
    0.55 * nz2(x, z) + 0.28 * nz2(x * 2.17 + 5, z * 2.17) + 0.17 * nz2(x * 4.6, z * 4.6 + 9);
  function cape(x, z) {
    // distance inside the lighthouse point
    const ax = 15.5,
      az = -5.5,
      bx = 25.4,
      bz = -11.6,
      t = clamp(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / (sq(bx - ax) + sq(bz - az)));
    return (
      2.75 -
      0.5 * t +
      0.55 * rough(x * 0.62, z * 0.62) -
      hypot(x - ax - (bx - ax) * t, z - az - (bz - az) * t)
    );
  }
  const coast = (x) => -9.3 + 1.1 * sin(0.33 * x + 0.9) + 0.45 * sin(0.83 * x) + 33 * smooth(17, 33, x);
  const inland = (x, z) => max((z - coast(x)) * 0.8, cape(x, z));
  function height(x, z) {
    const d = inland(x, z),
      q = cape(x, z);
    if (d < 0) return tide - 0.05 + max(-1.3, 0.42 * d);
    const flat =
      tide -
      0.05 +
      0.18 * smooth(0, 1.5, d) +
      (ground - tide - 0.13) * smooth(1.5, 2.1, d) +
      0.03 * rough(x, z) * smooth(2.2, 4, d);
    const bluff =
      smooth(-0.05, 0.62 + 0.05 * rough(x * 1.7, z * 1.7), q) * 0.85 +
      smooth(0.7, 1.4, q + 0.05 * rough(x * 1.5, z * 1.5)) * 0.8 +
      0.5 * smooth(1, 2.8, q);
    return max(flat, tide - 0.05 + bluff * (1 + 0.14 * rough(x * 0.9, z * 0.9)));
  }
  const street = (x, z) =>
    min(
      abs(z + 3.1 - 0.7 * sin(x * 0.31)),
      abs(x + 7.9 - 0.9 * sin(z * 0.33)),
      abs(x + 16.5 + 1.1 * sin(z * 0.4)),
      abs(z - 10.4 - 0.5 * sin(x * 0.2)),
      abs(z - 3.4 + 0.6 * sin(x * 0.27)) + 99 * (x > -1),
      abs(x - 20.3 - 0.05 * z) + 99 * (z < 1),
    ) - 0.34;
  const inStore = (x, z, e = 0) => x > -0.6 - e && x < 17.6 + e && z > -0.6 - e && z < 7.6 + e;
  // Town plan first, so terrain and roofs can shade one another.
  const homes = [],
    G = 0.2,
    gx = -36,
    gz = -36,
    gw = 440,
    gh = 290,
    relief = new Float32Array(gw * gh);
  const landmark = [
    [-5.6, -6.0, 1.9],
    [-12.2, -5.8, 1.7],
    [-4.2, -1.0, 0.9],
    [-4.6, 4.9, 1],
    [22.6, -10.2, 1.2],
  ];
  const clearOf = (x, z, r) =>
    landmark.every((a) => hypot(a[0] - x, a[1] - z) > a[2] + r) &&
    homes.every((a) => hypot(a.x - x, a.z - z) > r + 0.72 * a.s + 0.1);
  for (let i = 0; i < 9000 && homes.length < 120; i++) {
    const x = -30 + random() * 62,
      z = -9 + random() * 26,
      s = z > 8 ? 1.25 : 0.92 + 0.2 * random();
    if (
      inland(x, z) < 2.9 ||
      cape(x, z) > -0.8 ||
      street(x, z) < 0.62 * s ||
      street(x, z) > 1.7 ||
      inStore(x, z, 1.1) ||
      (z > 7 && z < 11 && x > -2.2 && x < 19.2) ||
      !clearOf(x, z, 0.78 * s)
    )
      continue;
    homes.push({
      x,
      z,
      s,
      h: (0.62 + 0.34 * random()) * s,
      yaw: floor(random() * 4) * half + jitter(0.1),
      roof: pick([0xd9553d, 0xe07a45, 0x2d7f8c, 0x6a58b0, 0xc94a5c, 0x3b6fae]),
      wall: pick([0xffeccb, 0xf9d8bd, 0xf3e6d8, 0xe8dcf0]),
    });
  }
  for (let j = 0; j < gh; j++)
    for (let i = 0; i < gw; i++) {
      const x = gx + i * G,
        z = gz + j * G;
      relief[i + j * gw] = inStore(x, z) ? 0 : max(tide, height(x, z));
    }
  const raise = (x, z, r, y) => {
    for (let j = floor((z - r - gz) / G); j <= (z + r - gz) / G; j++)
      for (let i = floor((x - r - gx) / G); i <= (x + r - gx) / G; i++)
        if (i >= 0 && j >= 0 && i < gw && j < gh && hypot(gx + i * G - x, gz + j * G - z) < r)
          relief[i + j * gw] = max(relief[i + j * gw], y);
  };
  for (const h of homes) raise(h.x, h.z, 0.46 * h.s, ground + h.h * 0.8);
  raise(-5.6, -6, 1.2, ground + 0.5);
  raise(-12.2, -5.8, 1.0, ground + 0.6);
  raise(-4.2, -1, 0.6, ground + 0.45);
  raise(-4.6, 4.9, 0.6, ground + 0.45);
  raise(22.6, -10.2, 0.3, height(22.6, -10.2) + 2.2);
  const grove = [];
  for (let i = 0; i < 12000 && grove.length < 330; i++) {
    const x = -31 + random() * 62,
      z = -10 + random() * 28,
      d = inland(x, z),
      q = cape(x, z),
      s = 0.62 + 0.5 * random();
    if (
      inStore(x, z, 0.75) ||
      (z > 7 && z < 9.45 && x > -1.6 && x < 18.6) ||
      (d < 2.95 && q < 1.3) ||
      (street(x, z) < 0.32 && q < 1) ||
      !clearOf(x, z, 0.24) ||
      hypot(x - 22.6, z + 10.2) < 1.5
    )
      continue;
    if (q > 1.2 && random() < 0.55) continue;
    const y = height(x, z);
    grove.push([x, y, z, s]);
    raise(x, z, 0.2 * s, y + 0.5 * s);
  }
  blocks = (x, z) => {
    const i = round((x - gx) / G),
      j = round((z - gz) / G);
    return i < 0 || j < 0 || i >= gw || j >= gh ? -99 : relief[i + j * gw];
  };

  // Terrain
  function sheet(x0, x1, z0, z1, nx, nz, keep, sample) {
    const id = new Int32Array((nx + 1) * (nz + 1)).fill(-1);
    const get = (i, j) => {
      const q = i + j * (nx + 1);
      if (id[q] < 0) {
        id[q] = P.length / 3;
        const x = x0 + ((x1 - x0) * i) / nx,
          z = z0 + ((z1 - z0) * j) / nz,
          [y, c] = sample(x, z);
        P.push(x, y, z);
        N.push(-0.83, -0.512, -0.22);
        C.push(...c);
      }
      return id[q];
    };
    for (let j = 0; j < nz; j++)
      for (let i = 0; i < nx; i++) {
        if (!keep(x0 + ((x1 - x0) * (i + 0.5)) / nx, z0 + ((z1 - z0) * (j + 0.5)) / nz)) continue;
        const a = get(i, j),
          b = get(i + 1, j),
          c = get(i + 1, j + 1),
          d = get(i, j + 1);
        F.push(a, d, c, a, c, b);
      }
  }
  const ink = (c) => new T.Color(c),
    Sand = ink(0xf3d3a0),
    Wet = ink(0xb88a68),
    Lawn = ink(0x86ad49),
    Glade = ink(0x4f8745),
    Rock = ink(0xcfa87c),
    Rose = ink(0x9c7660),
    Paver = ink(0xe8cfae),
    Edge = ink(0xfff0d4);
  sheet(
    -32,
    40,
    -16,
    19,
    420,
    210,
    (x, z) => inland(x, z) > -0.7 && !inStore(x, z, -0.5),
    (x, z) => {
      const y = height(x, z),
        e = 0.12,
        gxx = (height(x + e, z) - height(x - e, z)) / (2 * e),
        gzz = (height(x, z + e) - height(x, z - e)) / (2 * e),
        l = hypot(gxx, 1, gzz);
      const d = inland(x, z),
        q = cape(x, z),
        s = street(x, z),
        n = rough(x * 1.6, z * 1.6),
        steep = smooth(0.45, 1.1, hypot(gxx, gzz));
      const c = Lawn.clone().lerp(Glade, clamp(0.45 + 0.6 * n));
      if (q < 0.3) {
        c.lerp(Sand, 1 - smooth(1.5, 1.9, d));
        c.lerp(Wet, 1 - smooth(0.0, 0.35, d));
        c.lerp(Edge, smooth(1.66, 1.84, d) * (1 - smooth(1.9, 2.08, d)));
        c.lerp(Paver, smooth(1.95, 2.05, d) * (1 - smooth(2.55, 2.65, d)) * (0.86 + 0.1 * sin(x * 9)));
        if (d > 2.6) {
          c.lerp(Edge, (1 - smooth(0.02, 0.1, s)) * 0.8);
          c.lerp(
            Paver.clone().lerp(
              Sand,
              0.5 + 0.5 * sin(x * 21 + 3 * sin(z * 17)) * sin(z * 23 + 2 * sin(x * 15)),
            ),
            1 - smooth(-0.06, 0.0, s),
          );
        }
      } else {
        const strata = smooth(-0.3, 0.3, sin(y * 15 + 1.1 * n));
        c.lerp(Rock.clone().lerp(Rose, 0.65 * strata), steep);
        if (y < tide + 0.12) c.lerp(Wet, 0.7);
        const track = abs(z - (-5.5 - (x - 15.5) * 0.62 + 0.5 * sin(x * 0.8)));
        if (steep < 0.3) c.lerp(Sand, 0.8 * (1 - smooth(0.1, 0.2, track)));
      }
      if (x > -1.3 && x < 18.3 && z > 7 && z < 9.4) {
        c.copy(Paver).lerp(Sand, 0.4 + 0.3 * sin(x * 4.6) * sin(z * 4.6));
        if (z > 9.26) c.copy(Edge);
      }
      let ao = 1;
      for (const h of homes) {
        const r = hypot(h.x - x, h.z - z);
        if (r < 1.1 * h.s) ao = min(ao, 0.55 + 0.45 * smooth(0.45 * h.s, 1.05 * h.s, r));
      }
      if (x > -2.4 && x < 19.4 && z > -2.4 && z < 9.6)
        ao *= 0.5 + 0.5 * smooth(0, 1.8, max(-0.6 - x, x - 17.6, -0.6 - z, z - 7.6));
      return [y, solve(lit(c, x, y, z, -gxx / l, 1 / l, -gzz / l, ao * (0.94 + 0.12 * n)), x, y, z)];
    },
  );
  emit("Lilycove headland");

  // The bay. Reflections are traced per vertex from the terrace.
  const swell = [
    [0.31, 0.95, 0.052, 1.25],
    [-0.52, 0.85, 0.05, 1.9],
    [0.78, 0.62, 0.046, 2.7],
    [-0.15, 0.99, 0.05, 3.6],
    [0.55, 0.83, 0.048, 4.9],
    [-0.83, 0.55, 0.042, 6.3],
    [0.12, 0.99, 0.042, 8.3],
    [0.9, 0.43, 0.036, 10.4],
  ];
  function slope(x, z) {
    let a = 0,
      b = 0;
    const w = 0.8 * sin(x * 0.31 + z * 0.17) + 0.5 * sin(z * 0.53 - x * 0.21);
    for (const [i, [u, v, s, f]] of swell.entries()) {
      const c = s * cos(f * (u * x + v * z) + i * 1.9 + w * (1 + 0.4 * i));
      a += u * c;
      b += v * c;
    }
    const calm = 0.55 + 0.45 * smooth(-0.6, 0.5, sin(x * 0.23 + z * 0.61 + 1.2 * sin(x * 0.11)));
    return [a * calm, b * calm];
  }
  const Deep = ink(0x1c8fae),
    Shoal = ink(0x57c3b4),
    Kelp = ink(0x2a74ad);
  function water(x, z) {
    const [a, b] = slope(x, z),
      l = hypot(a, 1, b),
      nx = -a / l,
      ny = 1 / l,
      nz = -b / l;
    let vx = eye[0] - x,
      vy = eye[1] - tide,
      vz = eye[2] - z;
    const r = hypot(vx, vy, vz);
    vx /= r;
    vy /= r;
    vz /= r;
    const cs = max(0, nx * vx + ny * vy + nz * vz),
      s = sky(2 * cs * nx - vx, 2 * cs * ny - vy, 2 * cs * nz - vz),
      fr = 0.16 + 0.84 * (1 - cs) ** 3;
    const d = -inland(x, z),
      body = Shoal.clone()
        .lerp(Deep, smooth(0.2, 2.6, d + 0.5 * rough(x * 0.7, z * 0.7)))
        .lerp(Kelp, 0.5 * smooth(3, 10, d));
    let c = [body.r, body.g, body.b].map(
      (v, i) =>
        v * (0.86 + 0.62 * (nx * Ls[0] + ny * Ls[1]) * [1.2, 1, 0.8][i]) * (1 - fr) + s[i] * fr * 1.15,
    );
    // Surf arrives in three broken lines, each parallel to the shore.
    const n = rough(x * 1.9, z * 1.9),
      f = max(
        exp(-sq((d + 0.4) / 0.11)),
        0.8 * exp(-sq((d - 0.1 - 0.05 * n) / 0.1)),
        0.75 * exp(-sq((d - 0.55 - 0.16 * n) / 0.075)) * smooth(-0.5, 0.1, rough(x * 0.8 + 3, z * 0.8)),
        0.55 * exp(-sq((d - 1.15 - 0.25 * n) / 0.07)) * smooth(-0.2, 0.3, rough(x * 0.7 - 7, z * 0.7)),
      );
    c = c.map((v, i) => v + ([1.12, 0.93, 0.86][i] - v) * clamp(f));
    return solve(c, x, tide, z);
  }
  // Past the visible bay the sheet lifts into the haze, inside the far plane.
  const lift = (z) => tide + (z < -25 ? 9 * ((-25 - z) / 11) ** 1.6 : 0);
  sheet(
    -33,
    47,
    -27,
    19,
    340,
    235,
    (x, z) => inland(x, z) < 0.95,
    (x, z) => [lift(z), water(x, z)],
  );
  emit("Sunset bay");
  sheet(
    -33,
    47,
    -37,
    -27,
    40,
    20,
    () => true,
    (x, z) => [lift(z), water(x, z)],
  );
  emit("Far water");
  // Sun glints: fine horizontal flecks where the swell faces the low sun.
  for (let i = 0, k = 0; i < 60000 && k < 3400; i++) {
    const x = 2 + random() * 44,
      z = -26 + random() * 38;
    if (inland(x, z) > -0.3) continue;
    const [a, b] = slope(x, z),
      l = hypot(a, 1, b),
      nx = -a / l,
      ny = 1 / l,
      nz = -b / l;
    let vx = eye[0] - x,
      vy = eye[1] - tide,
      vz = eye[2] - z;
    const r = hypot(vx, vy, vz);
    vx /= r;
    vy /= r;
    vz /= r;
    const cs = nx * vx + ny * vy + nz * vz,
      q = max(0, (2 * cs * nx - vx) * Ls[0] + (2 * cs * ny - vy) * Ls[1] + (2 * cs * nz - vz) * Ls[2]);
    if (q ** 9 < random() * 0.9 + 0.03) continue;
    k++;
    const w = 0.05 + 0.11 * random() * q,
      h = 0.01 + 0.012 * random(),
      s = P.length / 3,
      c = solve([2.3, 1.62, 0.8], x, tide, z);
    for (const [u, v] of [
      [-w, 0],
      [0, h],
      [w, 0],
      [0, -h],
    ]) {
      P.push(x + u, tide + 0.012, z + v);
      N.push(-0.83, -0.512, -0.22);
      C.push(...c);
    }
    F.push(s, s + 2, s + 1, s, s + 3, s + 2);
  }
  // Brushed crests keep the swell crisp at any distance.
  for (let i = 0; i < 3600; i++) {
    const x = -31 + random() * 76,
      z = -24 + random() * 40,
      d = -inland(x, z);
    if (d < 1.5) continue;
    const [a, b] = slope(x, z);
    if (hypot(a, b) < 0.05 || b > 0) continue;
    const L = 0.14 + 0.3 * random(),
      W = 0.012 + 0.014 * random(),
      warm = smooth(-6, 30, x),
      yaw = -0.25 + 0.12 * sin(x * 0.4 + z * 0.6),
      s = P.length / 3;
    const c = solve([0.8 + 0.62 * warm, 0.7 + 0.24 * warm, 0.86 - 0.28 * warm], x, tide, z),
      dim = solve([0.5 + 0.3 * warm, 0.55 + 0.1 * warm, 0.72], x, tide, z);
    for (let j = 0; j <= 6; j++) {
      const t = j / 3 - 1,
        w = W * (1 - t * t),
        u = L * t,
        v = -0.05 * (1 - t * t);
      for (const e of [-1, 1]) {
        P.push(
          x + u * cos(yaw) + (v + e * w) * sin(yaw),
          tide + 0.01,
          z - u * sin(yaw) + (v + e * w) * cos(yaw),
        );
        N.push(-0.83, -0.512, -0.22);
        C.push(...(e < 0 ? c : dim));
      }
      if (j) {
        const q = s + 2 * j;
        F.push(q - 2, q - 1, q + 1, q - 2, q + 1, q);
      }
    }
  }
  emit("Sun path");

  // --- Town
  function home({ x, z, s, h, yaw, roof, wall }) {
    at(
      x,
      ground - 0.02,
      z,
      () => {
        const w = 0.92,
          d = 0.68,
          e = 0.07;
        h /= s;
        block(wall, 0, 0, 0, w, h, d, 0.05);
        block(mix(wall, umber, 0.5), 0, 0, 0, w + 0.03, 0.07, d + 0.03, 0.05);
        // Hipped, slightly swept roof with a ridge cap.
        for (const [ax, sg] of [
          [0, 1],
          [0, -1],
          [1, 1],
          [1, -1],
        ]) {
          // Six lapped courses, each with a lifted lower lip.
          const L = ax ? d : w,
            D = ax ? w : d,
            r = ax ? 0 : (w - d) / 2 + 0.02;
          for (let k = 0; k < 6; k++)
            skin(2, 2, (u, t) => {
              const v = (k + max(0, 2 * t - 1)) / 6,
                tip = t < 0.5 ? 0 : 1,
                half0 = (L / 2 + e) * (1 - v) + r * v,
                off = (D / 2 + e) * (1 - v) + (ax ? (w - d) / 2 + 0.02 : 0) * v,
                a = (2 * u - 1) * half0;
              const y = h - 0.02 + 0.36 * v ** 1.15 + (t < 0.3 ? -0.004 : 0.024 * (1 - max(0, 2 * t - 1)));
              return [
                ax ? sg * off : a * sg,
                y,
                ax ? -a * sg : sg * off,
                mix(roof, k % 2 ? milk : umber, 0.07),
                0.8 + 0.05 * k + (t < 0.3 ? -0.3 : 0.1 * (1 - tip) + 0.05),
              ];
            });
        }
        tube(
          milk,
          0.018,
          [
            [-(w - d) / 2, h + 0.345, 0],
            [0, h + 0.35, 0],
            [(w - d) / 2, h + 0.345, 0],
          ],
          2,
          5,
        );
        block(clay, 0.2, h + 0.12, -0.12, 0.09, 0.27, 0.09, 0.015, umber);
        for (const g of sides) {
          for (const u of [-0.27, 0.27]) {
            at(
              0,
              0,
              0,
              () => {
                tablet(milk, u, h * 0.58, d / 2 - 0.004, 0.2, 0.24, 0.014, 0.02);
                plate(u * g > 0 ? glow : 0x5c86ac, d / 2 + 0.012, [
                  [u - 0.075, h * 0.58 - 0.095],
                  [u + 0.075, h * 0.58 - 0.095],
                  [u + 0.075, h * 0.58 + 0.095],
                  [u - 0.075, h * 0.58 + 0.095],
                ]);
              },
              g > 0 ? 0 : PI,
            );
          }
        }
        for (const u of [-0.41, 0.41])
          for (const g of sides)
            block(0x4f8a45, u * 0.9, 0, g * (d / 2 + 0.1), 0.22, 0.13, 0.12, 0.05, 0x86b84c);
        tablet(mix(roof, umber, 0.4), 0, 0.17, d / 2 - 0.004, 0.17, 0.33, 0.02, 0.03);
        block(cream, 0, 0, d / 2 + 0.06, 0.26, 0.04, 0.12, 0.02);
      },
      yaw,
      0,
      0,
      s,
    );
  }
  for (const h of homes) home(h);
  // Contest Hall, its ribbed dome set above the esplanade.
  at(-5.6, ground, -6, () => {
    turn(
      0,
      0,
      0,
      [
        [0, 1.62, sand],
        [0.06, 1.62, cream],
        [0.1, 1.5, cream],
        [0.12, 1.34, cream],
        [0.55, 1.34, milk],
        [0.58, 1.46, clay],
        [0.64, 1.46, coral],
        [0.66, 1.3, milk],
      ],
      40,
    );
    for (let i = 0; i < 20; i++) {
      const a = (i * tau) / 20;
      turn(
        1.42 * cos(a),
        0.1,
        1.42 * sin(a),
        [
          [0, 0.05, milk],
          [0.03, 0.032, milk],
          [0.42, 0.028, milk],
          [0.46, 0.055, milk],
        ],
        7,
      );
    }
    skin(60, 12, (u, v) => {
      const a = -tau * u,
        t = v * half,
        r = 1.26 * cos(t) * (1 + 0.018 * cos(a * 15));
      return [
        r * cos(a),
        0.66 + 0.82 * sin(t),
        r * sin(a),
        mix(floor(u * 15 + 0.5) % 2 ? 0x9678d8 : 0xf4a6b8, milk, 0.12 * v),
        0.92 + 0.1 * cos(a * 15),
      ];
    });
    turn(
      0,
      1.46,
      0,
      [
        [0, 0.2, brass],
        [0.05, 0.22, gold],
        [0.07, 0.1, brass],
        [0.2, 0.05, gold],
        [0.26, 0.09, coral],
        [0.33, 0.06, coral],
        [0.4, 0.005, gold],
      ],
      14,
    );
    at(
      0,
      0.05,
      1.5,
      () => {
        block(cream, 0, 0, 0, 0.9, 0.62, 0.5, 0.08);
        block(coral, 0, 0.62, 0.02, 1.02, 0.09, 0.58, 0.1);
        tablet(glow, 0, 0.28, 0.25, 0.44, 0.46, 0.02, 0.12);
      },
      0.25,
    );
    for (let i = 0; i < 8; i++) {
      const a = (i * tau) / 8 + 0.2;
      tube(
        milk,
        0.012,
        [
          [1.5 * cos(a), 0.64, 1.5 * sin(a)],
          [1.5 * cos(a), 1.05, 1.5 * sin(a)],
          [1.5 * cos(a), 1.25, 1.5 * sin(a)],
        ],
        2,
        4,
      );
      at(1.5 * cos(a), 1.13, 1.5 * sin(a), () =>
        skin(4, 1, (u, v) => [
          0.02 + 0.26 * u,
          0.11 * (v - 0.5) * (1 - 0.6 * u) + 0.02 * sin(u * 6),
          0.01,
          [coral, lemon, teal][i % 3],
          1.2,
        ]),
      );
    }
  });
  // Museum with a sea-green copper roof.
  at(
    -12.2,
    ground,
    -5.8,
    () => {
      block(sand, 0, 0, 0, 2.7, 0.12, 1.9, 0.05);
      block(cream, 0, 0.1, -0.1, 2.2, 0.72, 1.3, 0.05);
      block(milk, 0, 0.8, 0.06, 2.5, 0.1, 1.75, 0.05);
      for (let i = 0; i < 7; i++)
        turn(
          -1.02 + i * 0.34,
          0.12,
          0.72,
          [
            [0, 0.07, milk],
            [0.04, 0.05, milk],
            [0.62, 0.042, milk],
            [0.68, 0.07, milk],
          ],
          8,
        );
      for (const g of sides)
        skin(6, 4, (u, v) => [
          (2 * u - 1) * 1.28 * g,
          0.88 + 0.46 * v,
          g * (0.9 - 0.88 * v) + 0.05,
          mix(0x3f9c90, mint, 0.3 * v),
          0.95,
        ]);
      for (const g of sides)
        at(
          g * 1.24,
          0.88,
          0.05,
          () =>
            plate(milk, 0, [
              [-0.86, 0],
              [0.86, 0],
              [0, 0.45],
            ]),
          g * half,
        );
    },
    0.12,
  );
  // Red and blue roofed civic buildings beside the store.
  for (const [x, z, c, yaw] of [
    [-4.2, -1, 0xdc3f3a, 0.05],
    [-4.6, 4.9, 0x2f7fc4, 0.05],
  ])
    at(
      x,
      ground,
      z,
      () => {
        block(cream, 0, 0, 0, 1.6, 0.62, 1.15, 0.1);
        block(c, 0, 0.56, 0, 1.72, 0.2, 1.27, 0.12);
        block(c, 0, 0.74, 0, 1.4, 0.15, 0.98, 0.12, mix(c, milk, 0.15));
        block(milk, 0, 0.62, 0, 1.74, 0.03, 1.29, 0.12);
        tablet(glow, 0, 0.24, 0.575, 0.4, 0.4, 0.02, 0.05);
        at(0, 0.72, 0.64, () => {
          ring(milk, 0, 0, 0.02, 0, 0.15, 0, tau, 20);
          ring(c, 0, 0, 0.024, 0.05, 0.115, 0, tau, 20);
        });
      },
      yaw,
    );
  emit("Town and Contest Hall");

  // Broadleaf crowns, palms and beach life.
  function crown(x, y, z, s) {
    tube(
      umber,
      0.05 * s,
      [
        [x, y - 0.05, z],
        [x + 0.02 * s, y + 0.3 * s, z],
      ],
      1,
      5,
    );
    const c = mix(
      pick([0x3f7d3f, 0x5f9a3c, 0x2f6f4a, 0x7fa63e]),
      0xe29a45,
      random() < 0.12 ? 0.55 : 0.08 * random(),
    );
    for (const [u, h, v, r] of [
      [0, 0.5, 0, 0.34],
      [0.2, 0.4, 0.1, 0.22],
      [-0.18, 0.42, 0.12, 0.23],
      [0.02, 0.72, -0.04, 0.22],
    ]) {
      const w = random() * 6;
      turn(
        x + u * s,
        y + h * s,
        z + v * s,
        [-0.9, -0.35, 0.2, 0.7, 0.98].map((t) => [
          t * r * s * 0.86,
          max(0.004, sqrt(max(0, 1 - t * t)) * r * s),
          c,
          0.7 + (0.32 * (t + 1)) / 2,
        ]),
        8,
        (a, i) => 1 + 0.13 * sin(a * 3 + w + i * 1.7),
      );
    }
  }
  for (const a of grove) crown(...a);
  // Kitchen gardens: loose drifts of blossom around the houses.
  for (let i = 0; i < homes.length * 10; i++) {
    const h = homes[i % homes.length],
      a = random() * tau,
      r = (0.72 + 0.5 * random()) * h.s,
      x = h.x + r * cos(a),
      z = h.z + r * sin(a);
    if (street(x, z) < 0.1 || inland(x, z) < 2.7 || inStore(x, z, 0.2)) continue;
    const c = pick([coral, lemon, milk, rose, lilac, fresh, fresh]),
      s = (0.045 + 0.05 * random()) * h.s;
    turn(
      x,
      ground - 0.02,
      z,
      [
        [0, s, leafDark],
        [s * 0.6, s * 0.9, leaf],
        [s * 1.0, 0.003, fresh],
      ],
      6,
    );
    if (c !== fresh)
      for (let j = 0; j < 3; j++) {
        const u = x + jitter(s),
          v = z + jitter(s),
          i = P.length / 3,
          w = random() * 6; // five-point blossom
        pt(gold, u, ground + s * 1.0, v, 0, 1, 0, 1.1);
        for (let q = 0; q < 10; q++) {
          const r = s * (q % 2 ? 0.28 : 0.66);
          pt(
            c,
            u + r * cos(w + (q * tau) / 10),
            ground + s * 0.98,
            v + r * sin(w + (q * tau) / 10),
            0,
            1,
            0,
            q % 2 ? 0.8 : 1.1,
          );
        }
        for (let q = 0; q < 10; q++) F.push(i, i + 1 + ((q + 1) % 10), i + 1 + q);
      }
  }
  for (let i = 0; i < 26; i++) {
    const x = -28 + i * 1.85 + jitter(0.5),
      z = coast(x) + (1.55 + jitter(0.12)) / 0.8,
      y = height(x, z);
    if (cape(x, z) > -0.5 || x > 19) continue;
    const l = jitter(0.25),
      h = 0.85 + 0.25 * random();
    tube(
      0x9a6a48,
      0.032,
      [
        [x, y - 0.05, z],
        [x + l * 0.4, y + h * 0.5, z],
        [x + l, y + h, z],
      ],
      5,
      6,
      (t) => 1.25 - 0.5 * t,
    );
    for (let j = 0; j < 9; j++)
      at(
        x + l,
        y + h,
        z,
        () =>
          skin(
            2,
            5,
            (u, v) => {
              const e = 2 * u - 1;
              return [
                e * 0.075 * sin(PI * (0.12 + 0.86 * v)),
                0.16 * sin(v * 2.2) - 0.32 * v * v - abs(e) * 0.03,
                0.52 * v,
                mix(0x3c7f45, lime, 0.45 * v),
                0.8 + 0.4 * v,
              ];
            },
            true,
          ),
        (j * tau) / 9 + jitter(0.2),
      );
  }
  for (let i = 0; i < 34; i++) {
    const x = -27 + random() * 46,
      z = coast(x) + (0.55 + 0.75 * random()) / 0.8,
      y = height(x, z);
    if (cape(x, z) > -0.4) continue;
    const c = pick([coral, teal, lemon, violet, rose]);
    at(
      x,
      y,
      z,
      () => {
        tube(
          milk,
          0.01,
          [
            [0, 0, 0],
            [0, 0.2, 0],
            [0, 0.4, 0],
          ],
          1,
          4,
        );
        for (let j = 0; j < 8; j++)
          skin(1, 3, (u, v) => {
            const a = (-(j + u) * tau) / 8,
              r = 0.27 * v;
            return [r * cos(a), 0.42 - 0.1 * v * v, r * sin(a), j % 2 ? milk : c, 1.05 - 0.1 * v];
          });
        block(pick([milk, blush, mint]), 0.2, 0.0, 0.14, 0.14, 0.018, 0.32, 0.01);
      },
      random() * tau,
      jitter(0.14),
      jitter(0.14),
    );
  }
  // Store forecourt: ribbons of stone, lamp standards, planters and benches.
  for (let i = 0; i <= 14; i++)
    block(0xc08a66, -1.1 + i * 1.37, ground - 0.055, 8.45, 0.035, 0.07, 1.6, 0.008);
  for (const z of [7.95, 8.75]) block(0xc08a66, 8.5, ground - 0.055, z, 19.3, 0.07, 0.035, 0.008);
  for (let i = 0; i < 8; i++) {
    const x = -0.42 + i * 2.55;
    turn(
      x,
      ground,
      9.0,
      [
        [0, 0.09, umber],
        [0.05, 0.05, bronze],
        [0.75, 0.028, umber],
        [0.79, 0.06, brass],
        [0.82, 0.075, glow],
        [0.92, 0.085, glow],
        [0.99, 0.05, glow],
        [1.0, 0.09, umber],
        [1.05, 0.01, brass],
      ],
      10,
    );
    if (i < 7) {
      const u = x + 1.27;
      turn(
        u,
        ground,
        9.0,
        [
          [0, 0.24, umber],
          [0.04, 0.26, cream],
          [0.18, 0.27, cream],
          [0.2, 0.29, milk],
          [0.21, 0.23, 0x4a3021],
        ],
        16,
      );
      crown(u, ground + 0.18, 9.0, 0.72);
      for (let j = 0; j < 7; j++)
        bloom(j % 2 ? coral : lemon, u + 0.2 * cos(j * 0.9), ground + 0.25, 9.0 + 0.2 * sin(j * 0.9), 0.05);
      for (const s of sides) {
        block(teak, u + s * 0.62, ground + 0.13, 9.0, 0.42, 0.035, 0.17, 0.01);
        for (const q of sides) block(umber, u + s * 0.62 + q * 0.15, ground, 9.0, 0.03, 0.14, 0.14, 0.005);
      }
    }
  }
  emit("Groves, palms and parasols");

  // Lighthouse on the point, keeper's cottage and sea stacks.
  const ly = height(22.6, -10.2);
  at(22.6, ly - 0.06, -10.2, () => {
    turn(
      0,
      0,
      0,
      [
        [0, 0.72, Rock],
        [0.12, 0.7, sand],
        [0.16, 0.6, cream],
      ],
      20,
    );
    const rows = [];
    for (let i = 0; i <= 15; i++) {
      const t = i / 15,
        c = floor(i / 3) % 2 ? coral : milk;
      rows.push([0.16 + 2.35 * t, 0.46 - 0.2 * t ** 0.8, c]);
      if (i % 3 === 2 && i < 15) rows.push([0.16 + 2.35 * (t + 0.0665), 0.46 - 0.2 * (t + 0.0665) ** 0.8, c]);
    }
    turn(0, 0, 0, rows, 24);
    turn(
      0,
      2.5,
      0,
      [
        [0, 0.26, milk],
        [0.03, 0.4, umber],
        [0.07, 0.42, milk],
        [0.09, 0.4, milk],
        [0.1, 0.22, umber],
      ],
      20,
    );
    for (let i = 0; i < 14; i++)
      tube(
        umber,
        0.01,
        [
          [0.39 * cos((i * tau) / 14), 2.58, 0.39 * sin((i * tau) / 14)],
          [0.39 * cos((i * tau) / 14), 2.7, 0.39 * sin((i * tau) / 14)],
          [0.39 * cos((i * tau) / 14), 2.8, 0.39 * sin((i * tau) / 14)],
        ],
        1,
        4,
      );
    turn(
      0,
      2.79,
      0,
      [
        [0, 0.38, coral],
        [0.012, 0.4, coral],
        [0.025, 0.38, coral],
      ],
      20,
    );
    turn(
      0,
      2.6,
      0,
      [
        [0, 0.2, tint(0xfff0a8, 2.2)],
        [0.36, 0.2, tint(0xffe08a, 2.4)],
      ],
      14,
    );
    for (let i = 0; i < 7; i++)
      block(umber, 0.205 * cos((i * tau) / 7), 2.6, 0.205 * sin((i * tau) / 7), 0.022, 0.37, 0.022, 0.005);
    turn(
      0,
      2.95,
      0,
      [
        [0, 0.32, umber],
        [0.03, 0.33, coral],
        [0.14, 0.22, coral],
        [0.24, 0.08, coral, 1.1],
        [0.27, 0.05, brass],
        [0.31, 0.06, gold],
        [0.42, 0.006, gold],
      ],
      18,
    );
    for (const [a, h] of [
      [1.2, 0.45],
      [1.9, 1.1],
      [1.0, 1.75],
    ])
      at(0, h, 0, () => tablet(glow, 0, 0, 0.46 - 0.09 * h, 0.11, 0.2, 0.02, 0.05), a - 0.6);
  });
  home({ x: 20.9, z: -9.4, s: 1.0, h: 0.62, yaw: 0.35, roof: 0xd9553d, wall: 0xfff0d8 });
  for (let i = 0; i < 22; i++)
    at(
      19.4 + 0.32 * i - 1.2 * 0,
      height(19.4 + 0.32 * i, -7.55 - 0.21 * i + 0.1 * sin(i)),
      -7.55 - 0.21 * i + 0.1 * sin(i),
      () => {
        block(milk, 0, -0.05, 0, 0.03, 0.24, 0.03, 0.006);
        if (i < 21) block(milk, 0.16, 0.12, -0.1, 0.36, 0.025, 0.02, 0.005);
      },
      0.58,
    );
  function crag(x, z, r, h) {
    const w = random() * 9;
    turn(
      x,
      tide - 0.25,
      z,
      [
        [0, r * 1.15, Wet, 0.8],
        [0.3, r * 1.04, Rose, 0.9],
        [0.3 + h * 0.3, r * 0.92, Rock],
        [0.3 + h * 0.55, r * 0.8, Rose, 1.05],
        [0.3 + h * 0.8, r * 0.6, Rock, 1.1],
        [0.3 + h * 0.93, r * 0.42, Lawn],
        [0.3 + h, r * 0.12, Lawn, 1.1],
      ],
      16,
      (a, i) => 1 + 0.17 * sin(a * 3 + w) + 0.1 * sin(a * 7 + w * 2 + i * 0.9) + 0.05 * sin(a * 11 - i),
    );
  }
  for (const a of [
    [28.6, -14.0, 0.75, 1.5],
    [29.9, -13.0, 0.45, 0.8],
    [27.5, -15.7, 0.36, 0.6],
    [31.5, -4.5, 0.95, 1.3],
    [33.1, -5.4, 0.5, 0.7],
    [24.3, 3.2, 0.4, 0.45],
    [26.2, -1.2, 0.32, 0.4],
    [12.0, -10.9, 0.36, 0.4],
    [11.2, -11.5, 0.24, 0.3],
  ])
    if (inland(a[0], a[1]) < 0.2) crag(...a);
  emit("Lighthouse point");

  // Harbour: timber pier, the white ferry and evening sails.
  at(-9.6, 0, 0, () => {
    for (let j = 0; j < 34; j++)
      block(j % 3 ? 0xb98256 : 0xa06a44, jitter(0.02), tide + 0.3, -7.7 - j * 0.15, 0.72, 0.045, 0.135, 0.01);
    for (let j = 0; j < 9; j++)
      for (const s of sides)
        turn(
          s * 0.36,
          tide - 0.2,
          -7.8 - j * 0.6,
          [
            [0, 0.05, umber],
            [0.72, 0.045, umber],
            [0.73, 0.05, milk],
            [0.77, 0.03, milk],
          ],
          7,
        );
    for (let j = 0; j < 4; j++) {
      turn(
        -0.3,
        tide + 0.34,
        -8.4 - j * 1.2,
        [
          [0, 0.02, umber],
          [0.5, 0.014, umber],
          [0.52, 0.05, glow],
          [0.6, 0.055, glow],
          [0.63, 0.03, umber],
        ],
        8,
      );
    }
  });
  function hull(L, B, D, c, stripe, sheer = 0.1) {
    // bow toward +X
    const sec = (u, v) => {
      const t = 2 * u - 1,
        b = B * (t > 0 ? 1 - t ** 2.4 : 1 - 0.35 * t ** 4) * (0.55 + 0.45 * v ** 0.6),
        y = -0.06 + (D + sheer * t * t * (t > 0 ? 1.5 : 0.6)) * v;
      return [(L / 2) * t * (1 + 0.07 * v * (t > 0)), y, b];
    };
    for (const s of sides)
      skin(
        28,
        7,
        (u, v) => {
          const [x, y, b] = sec(u, v);
          return [x, y, s * b, v < 0.2 ? 0x9c3c3c : v > 0.62 && v < 0.78 ? stripe : c, 1];
        },
        s < 0,
      );
    skin(28, 2, (u, v) => {
      const [x, y, b] = sec(u, 1);
      return [x, y - 0.015, b * (1 - 2 * v), 0xd9a871, 1];
    });
    skin(
      1,
      4,
      (u, v) => {
        const [x, y, b] = sec(0.0, v);
        return [x, y, b * (1 - 2 * u), c, 0.9];
      },
      true,
    );
  }
  at(
    -7.35,
    tide,
    -11.0,
    () => {
      hull(5.2, 0.62, 0.62, milk, 0x2f79b8, 0.16);
      block(milk, -0.25, 0.52, 0, 3.4, 0.28, 0.92, 0.2);
      block(0x2f79b8, -0.25, 0.8, 0, 3.5, 0.035, 0.98, 0.2, cream);
      block(milk, -0.1, 0.83, 0, 2.6, 0.24, 0.74, 0.16);
      block(cream, -0.1, 1.07, 0, 2.7, 0.03, 0.8, 0.16);
      block(milk, 0.75, 1.08, 0, 0.62, 0.2, 0.6, 0.1);
      block(coral, 0.75, 1.28, 0, 0.68, 0.03, 0.66, 0.1);
      for (const s of sides)
        at(
          0,
          0,
          0,
          () => {
            for (let i = 0; i < 15; i++) {
              ring(
                i % 4 ? tint(0xffd58a, 1.5) : 0x3d6f99,
                -1.75 + i * 0.21,
                0.66,
                0.463,
                0,
                0.045,
                0,
                tau,
                8,
              );
              ring(tint(0xffd58a, 1.5), -1.25 + i * 0.165, 0.95, 0.373, 0, 0.036, 0, tau, 8);
            }
            for (let i = 0; i < 22; i++) block(milk, -2.35 + i * 0.215, 0.6, 0.52, 0.012, 0.1, 0.012, 0.003);
          },
          s > 0 ? 0 : PI,
        );
      for (const u of [-0.75, -0.05])
        at(
          u,
          1.08,
          0,
          () =>
            turn(
              0,
              0,
              0,
              [
                [0, 0.17, coral],
                [0.2, 0.16, coral],
                [0.21, 0.165, milk],
                [0.3, 0.16, milk],
                [0.31, 0.165, umber],
                [0.36, 0.16, umber],
                [0.36, 0.12, night],
              ],
              16,
              () => 1,
            ),
          0,
          0,
          0.14,
        );
      tube(
        umber,
        0.014,
        [
          [1.35, 0.7, 0],
          [1.36, 1.3, 0],
          [1.36, 1.75, 0],
        ],
        2,
        5,
      );
      for (const s of sides)
        for (let i = 0; i < 3; i++)
          at(-0.95 + i * 0.5, 0.88, s * 0.5, () => block(coral, 0, 0, 0, 0.34, 0.09, 0.12, 0.05, milk));
    },
    0.1,
  );
  function sail(x, z, s, yaw, c) {
    at(
      x,
      tide,
      z,
      () => {
        hull(0.95, 0.17, 0.17, c, milk, 0.06);
        tube(
          umber,
          0.012,
          [
            [0.05, 0.1, 0],
            [0.05, 0.7, 0],
            [0.05, 1.25, 0],
          ],
          1,
          5,
        );
        for (const o of [0, 1])
          skin(6, 8, (u, v) =>
            o
              ? [0.09 + 0.36 * (1 - v) * u, 0.2 + 0.78 * v, 0.09 * sin(PI * u * 0.9) * (1 - v), milk, 1.15]
              : [
                  0.03 - 0.44 * (1 - v) * u,
                  0.22 + 0.98 * v,
                  0.12 * sin(PI * u * 0.9) * (1 - v),
                  mix(milk, v > 0.55 && v < 0.7 ? c : cream, v > 0.55 && v < 0.7 ? 0.8 : 0.3),
                  1.15,
                ],
          );
      },
      yaw,
      0,
      0.1,
      s,
    );
  }
  for (const a of [
    [1.2, -11.8, 1.15, 0.5, coral],
    [5.6, -13.6, 1.0, 0.2, teal],
    [14.0, -13.2, 1.1, 2.7, violet],
    [9.2, -16.5, 0.9, 0.4, lemon],
    [30.5, -9.2, 1.2, 0.35, coral],
    [27.2, 2.6, 1.1, 2.4, teal],
    [-15.5, -11.4, 1.05, 0.3, rose],
  ])
    sail(...a);
  emit("Harbour and sails");
}
