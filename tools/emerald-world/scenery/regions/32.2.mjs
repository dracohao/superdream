// Route 119, a cabin in the wet woods. One bird keeper, six Wingull, and a
// head full of rumours about the Cave of Origin.
export const name = "Route 119 Cabin";
export const indoor = true;
// Every flock member keeps the small seabird alias used for Peeko. The
// cartridge graphic selects the full model when that pack is installed.
export const actors = { 1: 4, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1, 7: 1 };

const { PI, sin, cos, abs, min, max, hypot, exp, floor, round, sqrt, atan2 } = Math;
const tau = 2 * PI,
  half = PI / 2,
  sides = [-1, 1];
const ink = 0x1d2438,
  night = 0x26294c,
  plum = 0x4f2a35,
  bark = 0x6b3a30,
  umber = 0x874a2f;
const russet = 0xa9592f,
  cedar = 0xc97a3d,
  honey = 0xe9a552,
  straw = 0xf5c869,
  butter = 0xffe09a;
const cream = 0xfff0cd,
  white = 0xfffaf0,
  iron = 0x39435a,
  steel = 0x7f96a8;
const navy = 0x213d6e,
  blue = 0x2f6fae,
  sky = 0x74c3e4,
  teal = 0x1f7275,
  foam = 0xa8e6d8;
const red = 0xd8412f,
  coral = 0xf4774c,
  gold = 0xffbd3b,
  brass = 0xcf8a2e;
const pine = 0x15484a,
  fern = 0x2c7a48,
  leafy = 0x57a53c,
  lime = 0xa9d24a,
  moss = 0x6d9a3a;

export default function cabin({ T, root, map, random, tree }) {
  const { width, height } = map,
    end = height - 0.5;
  const gate = (map.warps[0].x + map.warps[1].x) / 2;
  const range = (a, b) => a + (b - a) * random();
  const pick = (a) => a[floor(random() * a.length)];
  const sat = (t) => min(1, max(0, t));
  const ease = (t, a, b) => {
    t = sat((t - a) / (b - a));
    return t * t * (3 - 2 * t);
  };
  const palette = new Map();
  function paint(c) {
    if (c.isColor) return c;
    if (!palette.has(c)) palette.set(c, new T.Color(c));
    return palette.get(c);
  }
  const tone = (c, k) => paint(c).clone().multiplyScalar(k);
  const mix = (a, b, t) => paint(a).clone().lerp(paint(b), sat(t));
  const ember = tone(0xff7a1c, 1.8),
    flame = tone(0xff9c1c, 1.9),
    glow = tone(0xffe9a0, 2.2);

  // ---- One accumulator. Local frames keep fittings right-handed. ----
  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 });
  let pos = [],
    norm = [],
    rgb = [],
    index = [],
    frame = new T.Matrix4(),
    raw = false;
  const p = new T.Vector3(),
    n = new T.Vector3(),
    nm = new T.Matrix3();
  const pose = new T.Object3D(),
    m = new T.Matrix4();
  function finish(label) {
    const g = new T.BufferGeometry();
    for (const [key, a] of [
      ["position", pos],
      ["normal", norm],
      ["color", rgb],
    ])
      g.setAttribute(key, new T.Float32BufferAttribute(a, 3));
    g.setIndex(index);
    const mesh = new T.Mesh(g, material);
    mesh.name = label;
    mesh.castShadow = mesh.receiveShadow = true;
    root.add(mesh);
    pos = [];
    norm = [];
    rgb = [];
    index = [];
  }
  function at(x, y, z, yaw, draw, scale = 1, pitch = 0, roll = 0) {
    const saved = frame;
    pose.position.set(x, y, z);
    pose.rotation.set(pitch, yaw, roll, "YXZ");
    pose.scale.setScalar(scale);
    pose.updateMatrix();
    frame = saved.clone().multiply(pose.matrix);
    draw();
    frame = saved;
  }
  function put(g, c, x = 0, y = 0, z = 0, w = 1, h = 1, d = 1, yaw = 0, pitch = 0, roll = 0) {
    pose.position.set(x, y, z);
    pose.rotation.set(pitch, yaw, roll, "YXZ");
    pose.scale.set(w, h, d);
    pose.updateMatrix();
    m.multiplyMatrices(frame, pose.matrix);
    nm.getNormalMatrix(m);
    const base = pos.length / 3,
      a = g.attributes,
      flat = typeof c !== "function" && paint(c);
    for (let i = 0; i < a.position.count; i++) {
      p.fromBufferAttribute(a.position, i);
      const lx = p.x,
        ly = p.y,
        lz = p.z;
      p.applyMatrix4(m);
      n.fromBufferAttribute(a.normal, i).applyNormalMatrix(nm);
      pos.push(p.x, p.y, p.z);
      norm.push(n.x, n.y, n.z);
      const t = flat || paint(c(p.x, p.y, p.z, i, lx, ly, lz));
      const f =
        raw || t.r > 1.05
          ? 1
          : (0.87 + 0.13 * n.y + 0.05 * n.z) * (p.y < 0.03 ? 1 : 0.74 + 0.26 * min(1, p.y * 1.8));
      rgb.push(t.r * f, t.g * (0.05 + 0.95 * f), t.b * (0.2 + 0.8 * f));
    }
    for (const i of g.index.array) index.push(i + base);
  }
  function geo(v, f, normals) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(v, 3));
    g.setIndex(f);
    if (normals) g.setAttribute("normal", new T.Float32BufferAttribute(normals, 3));
    else g.computeVertexNormals();
    return g;
  }
  // U runs east, V runs up a face or north along the floor.
  function sheet(c, cols, rows, point, up) {
    const v = [],
      f = [],
      ns = [];
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++) {
        const k = v.length / 3;
        v.push(...point(i / cols, j / rows, i, j));
        if (up) ns.push(...up);
        if (i && j) f.push(k - cols - 2, k - cols - 1, k, k, k - 1, k - cols - 2);
      }
    put(geo(v, f, up && ns), c);
  }
  function cut(c, points, z = 0, y0 = 0) {
    const path = points.map((a) => new T.Vector2(a[0], a[1] + y0)),
      v = [],
      ns = [];
    for (const q of path) {
      v.push(q.x, q.y, z);
      ns.push(0, 0, 1);
    }
    const f = T.ShapeUtils.triangulateShape(path, []).flat();
    put(geo(v, f, ns), c);
  }
  const cube = new T.BoxGeometry();
  const orbs = [
    new T.SphereGeometry(1, 7, 5),
    new T.SphereGeometry(1, 12, 8),
    new T.SphereGeometry(1, 18, 12),
  ];
  const bar = (...a) => put(cube, ...a);
  function oval(c, x, y, z, rx, ry, rz, ...turn) {
    const r = max(rx, ry, rz);
    put(orbs[r < 0.07 ? 0 : r < 0.24 ? 1 : 2], c, x, y, z, rx, ry, rz, ...turn);
  }
  const drum = (c, x, y, z, r, h, foot = r, count = 14, pitch = 0) =>
    put(new T.CylinderGeometry(r, foot, h, count), c, x, y, z, 1, 1, 1, 0, pitch);
  const turned = (c, x, y, z, profile, count = 16) =>
    put(
      new T.LatheGeometry(
        profile.map((a) => new T.Vector2(...a)),
        count,
      ),
      c,
      x,
      y,
      z,
    );
  function line(c, r, points, steps = 8, slices = 6) {
    put(
      new T.TubeGeometry(new T.CatmullRomCurve3(points.map((a) => new T.Vector3(...a))), steps, r, slices),
      c,
    );
  }
  function slab(c, x, y, z, w, h, d, r = 0.05, yaw = 0, pitch = 0, roll = 0) {
    r = min(r, w * 0.48, d * 0.48);
    const b = min(0.42 * h, 0.58 * r, 0.043),
      q = r > 0.15 ? 5 : 3,
      N = 4 * q,
      v = [],
      ns = [],
      f = [];
    for (let row = 0; row < 4; row++) {
      const s = row < 2 ? -1 : 1,
        cap = row === 0 || row === 3;
      for (let i = 0; i < N; i++) {
        const corner = floor(i / q),
          a = (corner + (i % q) / (q - 1)) * half;
        const R = cap ? r - b : r,
          k = row * N + i,
          l = row * N + ((i + 1) % N);
        v.push(
          (corner < 2 ? 1 : -1) * (w / 2 - r) + sin(a) * R,
          s * (h / 2 - (cap ? 0 : b)),
          (corner === 0 || corner === 3 ? 1 : -1) * (d / 2 - r) + cos(a) * R,
        );
        ns.push(...(cap ? [0, s, 0] : [sin(a), 0, cos(a)]));
        if (row < 3) f.push(k, l, k + N, k + N, l, l + N);
        if (cap && i && i < N - 1) f.push(row * N, s < 0 ? l : k, s < 0 ? k : l);
      }
    }
    put(geo(v, f, ns), c, x, y, z, 1, 1, 1, yaw, pitch, roll);
  }
  const panel = (c, x, y, z, w, h, d, r, roll = 0) =>
    at(x, y, z, 0, () => slab(c, 0, 0, 0, w, d, h, r, 0, half), 1, 0, roll);

  // ---- The materials of the woods: logs, field stones, fronds. ----
  const streak = (a, l, s) =>
    0.5 * sin(a * 5 + s + sin(l * 1.7 + s) * 1.4) +
    0.3 * sin(a * 13 - l * 2.3 + s * 3) +
    0.2 * sin(l * 9 + a * 3 + s);
  // Growth rings: thin dark winters between broad summers, then sapwood and
  // bark. Each entry is a radius and its pigment, from the pith outwards.
  function rings(count, sunny = honey) {
    const out = [
        [0, umber],
        [0.035, umber],
        [0.05, cedar],
      ],
      w = 0.21 / (count + 2);
    for (let k = 1; k <= count; k++) {
      const R = 0.88 * ((k - 0.25) / count) ** 0.87 - 0.02,
        c = mix(sunny, butter, (0.28 * (k % 3)) / 2);
      out.push(
        [R - w * 1.7, c],
        [R - w * 0.6, mix(russet, cedar, 0.5)],
        [R + w * 0.4, mix(russet, cedar, 0.5)],
        [R + w * 1.4, c],
      );
    }
    return [
      ...out.filter((a, i) => !i || a[0] > 0.05 || i < 3).sort((a, b) => a[0] - b[0]),
      [0.9, straw],
      [0.945, butter],
      [0.955, bark],
      [1, bark],
    ];
  }
  const sawn = rings(4),
    table12 = rings(10, 0xf0b262);
  // A log from A to B, seated round in every section, with both ends sawn.
  function log(A, B, r, o = {}) {
    const {
      light = 0xd68f48,
      dark = 0x9c5730,
      sides: K = 14,
      seed = random() * 40,
      ends = [1, 1],
      bark: skin = 0,
    } = o;
    const a = new T.Vector3(...A),
      b = new T.Vector3(...B),
      t = b.clone().sub(a),
      L = t.length();
    t.normalize();
    const u = abs(t.y) > 0.9 ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 1, 0);
    const w = t.clone().cross(u).normalize();
    u.copy(w).cross(t).normalize();
    const t0 = t,
      N = max(2, Math.ceil(L * 3.2)),
      v = [],
      ns = [],
      f = [],
      tint = [];
    const wob = (l, q) =>
      r *
      (1 +
        0.035 * sin(l * 2.1 + seed) +
        0.025 * sin(q * 3 + l * 1.3 + seed * 2) +
        skin * 0.05 * sin(q * 9 + sin(l * 6)));
    for (let i = 0; i <= N; i++)
      for (let j = 0; j <= K; j++) {
        const q = (tau * j) / K,
          l = (L * i) / N,
          R = wob(l, q % tau),
          cu = cos(q),
          cw = sin(q),
          k = v.length / 3;
        v.push(
          a.x + t.x * l + (u.x * cu + w.x * cw) * R,
          a.y + t.y * l + (u.y * cu + w.y * cw) * R,
          a.z + t.z * l + (u.z * cu + w.z * cw) * R,
        );
        ns.push(u.x * cu + w.x * cw, u.y * cu + w.y * cw, u.z * cu + w.z * cw);
        const g = streak(q % tau, l, seed);
        tint.push(mix(dark, light, 0.62 + 0.5 * g).multiplyScalar(1 - 0.25 * exp(-min(l, L - l) * 9)));
        if (i && j) f.push(k - K - 2, k - K - 1, k, k, k - 1, k - K - 2);
      }
    put(geo(v, f, ns), (x, y, z, i) => tint[i]);
    for (const e of [0, 1])
      if (ends[e]) {
        const s = e ? 1 : -1,
          l = e ? L : 0,
          V = [],
          NS = [],
          F = [],
          C = [];
        sawn.forEach(([R, dye], i) => {
          for (let j = 0; j <= K; j++) {
            const q = (tau * j) / K,
              rr = wob(l, q % tau) * R * (1 + 0.05 * sin(3 * q + seed) * R * (1 - R) * 4),
              out = l + s * (0.012 - 0.03 * ease(R, 0.9, 1)),
              k = V.length / 3;
            const cu = cos(q) * rr,
              cw = sin(q) * rr;
            V.push(
              a.x + t.x * out + u.x * cu + w.x * cw,
              a.y + t.y * out + u.y * cu + w.y * cw,
              a.z + t.z * out + u.z * cu + w.z * cw,
            );
            NS.push(t.x * s, t.y * s, t.z * s);
            C.push(paint(dye));
            if (i && j) F.push(k - K - 2, k - K - 1, k, k, k - 1, k - K - 2);
          }
        });
        put(geo(V, F, NS), (x, y, z, i) => C[i]);
      }
    // Checks and adze marks follow the grain; a few logs keep their knots.
    if (r > 0.15 && !skin)
      for (let k = 0; k < L * 5; k++) {
        const l = range(0.05, 0.7) * min(1, L * 0.5),
          s0 = range(0.05, max(0.06, L - l - 0.05)),
          q0 = random() * tau,
          knot = k % 9 === 4;
        const c = knot ? umber : k % 3 ? tone(dark, 0.82) : tone(light, 1.17),
          W = knot ? 0.16 : range(0.03, 0.07),
          len = knot ? 0.13 : l;
        sheet(
          c,
          6,
          2,
          (e, t) => {
            const q = q0 + (t - 0.5) * 2 * W * sin(PI * e) ** 0.8,
              d = s0 + len * e,
              R = wob(d, (q + tau) % tau) + 0.0045;
            return [
              a.x + t0.x * d + (u.x * cos(q) + w.x * sin(q)) * R,
              a.y + t0.y * d + (u.y * cos(q) + w.y * sin(q)) * R,
              a.z + t0.z * d + (u.z * cos(q) + w.z * sin(q)) * R,
            ];
          },
          [u.x * cos(q0) + w.x * sin(q0), u.y * cos(q0) + w.y * sin(q0), u.z * cos(q0) + w.z * sin(q0)],
        );
      }
  }
  // River cobbles, softly squared off, greener on their shoulders.
  function rock(c, x, y, z, rx, ry, rz, o = {}) {
    const { green = 0, turn = 0, roll = 0 } = o,
      s = random() * 30,
      v = [],
      f = [],
      N = 12,
      M = 8;
    for (let j = 0; j <= M; j++)
      for (let i = 0; i <= N; i++) {
        const a = (tau * (i % N)) / N,
          b = (PI * j) / M,
          k = v.length / 3;
        const X = sin(b) * cos(a),
          Y = cos(b),
          Z = sin(b) * sin(a);
        const e = 1 / (abs(X) ** 3.1 + abs(Y) ** 3.1 + abs(Z) ** 3.1) ** (1 / 3.1);
        const w = e * (1 + 0.05 * sin(3 * X + s) + 0.045 * sin(4 * Z - s + 2 * Y));
        v.push(X * w, Y * w, Z * w);
        if (i && j) f.push(k - N - 2, k - N - 1, k, k, k - 1, k - N - 2);
      }
    const g = geo(v, f),
      q = g.attributes.normal;
    // Close the seam and the poles of the shared normal field.
    for (let j = 0; j <= M; j++) {
      const a = j * (N + 1),
        b = a + N;
      p.fromBufferAttribute(q, a).add(n.fromBufferAttribute(q, b)).normalize();
      q.setXYZ(a, p.x, p.y, p.z);
      q.setXYZ(b, p.x, p.y, p.z);
    }
    for (let i = 0; i <= N; i++) {
      q.setXYZ(i, 0, 1, 0);
      q.setXYZ(M * (N + 1) + i, 0, -1, 0);
    }
    // The sphere is wound clockwise from outside in this parameterisation.
    for (let i = N + 1; i < M * (N + 1); i++) {
      p.fromBufferAttribute(g.attributes.position, i);
      if (p.x * q.getX(i) + p.y * q.getY(i) + p.z * q.getZ(i) < 0)
        q.setXYZ(i, -q.getX(i), -q.getY(i), -q.getZ(i));
    }
    put(
      g,
      (X, Y, Z, i, lx, ly, lz) => {
        const k = 0.82 + 0.22 * ly + 0.07 * sin(lx * 5 + s) * cos(lz * 6 + ly * 4);
        if (o.fire) {
          const radius = hypot(X - 0.48, (Y - 0.29) * 0.91);
          return mix(tone(c, k), flame, 0.74 * exp(-5 * radius ** 2));
        }
        return green
          ? mix(tone(c, k), moss, green * ease(ly + 0.2 * sin(5 * lx + 3 * lz + s), 0.25, 0.8))
          : tone(c, k);
      },
      x,
      y,
      z,
      rx,
      ry,
      rz,
      turn,
      0,
      roll,
    );
  }
  const cobble = () => pick([0x8d8f9b, 0xa39c98, 0x77819a, 0xb7a58f, 0x94867f, 0x6d7a8c]);
  function leaf(c, x, y, z, a, length, rise, curl, wide) {
    const dx = sin(a),
      dz = cos(a);
    sheet(
      (X, Y, Z, i) => tone(c, 0.52 + floor(i / 3) * 0.13 + (i % 3 === 1 ? 0.2 : 0)),
      2,
      4,
      (u, v) => {
        const w = (2 * u - 1) * (0.004 + wide * sin(PI * v) ** 0.73);
        return [
          x - v * length * dx + w * dz,
          y + rise * v + curl * sin(PI * v) - abs(w) * 0.48,
          z - v * length * dz - w * dx,
        ];
      },
    );
  }
  // Pinnate frond: an arching rib with folded leaflets that shorten to a tip.
  function frond(c, a, length, rise, droop, pairs = 9) {
    const dx = sin(a),
      dz = cos(a),
      v = [],
      f = [],
      tint = [];
    const rib = (t) => [dx * length * t, rise * sin(t * 2.2) - droop * t * t, dz * length * t];
    for (let i = 1; i <= pairs; i++) {
      const t = 0.12 + (0.88 * i) / pairs,
        [x, y, z] = rib(t),
        w = length * 0.34 * sin(PI * min(1, t * 0.86 + 0.1)) ** 0.8 + 0.012;
      for (const s of sides) {
        const k = v.length / 3,
          g = 0.055 * length + 0.008,
          X = dz * s,
          Z = -dx * s;
        v.push(
          x - dx * g,
          y,
          z - dz * g,
          x + dx * g,
          y + 0.004,
          z + dz * g,
          x + X * w * 0.55 + dx * (w * 0.3 + g),
          y + 0.012,
          z + Z * w * 0.55 + dz * (w * 0.3 + g),
          x + X * w + dx * w * 0.5,
          y - w * 0.22,
          z + Z * w + dz * w * 0.5,
        );
        for (const q of [0.62, 0.74, 1.05, 1.3]) tint.push(tone(c, q * (0.72 + 0.4 * t)));
        if (s > 0) f.push(k, k + 2, k + 1, k, k + 3, k + 2);
        else f.push(k, k + 1, k + 2, k, k + 2, k + 3);
      }
    }
    put(geo(v, f), (x, y, z, i) => tint[i]);
    line(tone(c, 0.7), 0.008 + length * 0.008, [0, 0.35, 0.7, 1].map(rib), 5, 4);
  }
  function fernery(x, y, z, size, count = 11) {
    at(
      x,
      y,
      z,
      random() * tau,
      () => {
        for (let i = 0; i < count; i++) {
          const k = i / count;
          frond(
            pick(k < 0.5 ? [0x23704b, fern, 0x35853f] : [leafy, 0x7dbd3e, lime]),
            i * 2.399,
            range(0.78, 1) * (1 - 0.45 * k),
            0.34 + 0.5 * k,
            0.5 - 0.42 * k,
            9,
          );
        }
      },
      size,
    );
  }
  function toadstool(x, y, z, size, c = red) {
    at(
      x,
      y,
      z,
      random() * 6,
      () => {
        turned(
          cream,
          0,
          0,
          0,
          [
            [0.1, 0],
            [0.07, 0.12],
            [0.06, 0.3],
            [0.09, 0.36],
          ],
          10,
        );
        turned(
          (X, Y, Z, i, lx, ly) => mix(tone(c, 0.7), c, ly * 5),
          0,
          0.3,
          0,
          [
            [0.05, 0.02],
            [0.27, 0],
            [0.29, 0.05],
            [0.22, 0.16],
            [0.1, 0.225],
            [0.001, 0.24],
          ],
          14,
        );
        for (let i = 0; i < 6; i++)
          oval(
            white,
            0.17 * sin(i * 2.4) * (i ? 1 : 0),
            i ? 0.455 : 0.54,
            0.17 * cos(i * 2.4) * (i ? 1 : 0),
            0.04,
            0.02,
            0.04,
          );
      },
      size,
    );
  }
  function lantern(x, y, z, size = 1) {
    at(
      x,
      y,
      z,
      0.3,
      () => {
        drum(iron, 0, 0.03, 0, 0.13, 0.06, 0.15, 8);
        drum(glow, 0, 0.19, 0, 0.094, 0.25, 0.094, 8);
        oval(tone(white, 1.6), 0, 0.16, 0, 0.035, 0.075, 0.035);
        for (let i = 0; i < 4; i++)
          bar(iron, 0.105 * sin(i * half), 0.19, 0.105 * cos(i * half), 0.02, 0.28, 0.02, i * half);
        turned(
          iron,
          0,
          0.31,
          0,
          [
            [0.15, 0],
            [0.14, 0.025],
            [0.06, 0.1],
            [0.045, 0.14],
            [0.001, 0.15],
          ],
          8,
        );
        line(
          brass,
          0.011,
          [
            [-0.12, 0.3, 0],
            [-0.1, 0.47, 0],
            [0, 0.53, 0],
            [0.1, 0.47, 0],
            [0.12, 0.3, 0],
          ],
          10,
          5,
        );
      },
      size,
    );
  }

  // ---- Wingull, as a keeper would whittle one: long wings, big bill. ----
  function whittled(o = {}) {
    const { body = white, stripe = blue, bill = gold, tip = ink, lift = 0.16 } = o;
    oval(body, 0, 0, 0, 0.1, 0.095, 0.165);
    oval(body, 0, 0.075, 0.13, 0.083, 0.08, 0.085);
    oval(bill, 0, 0.06, 0.235, 0.042, 0.036, 0.085);
    oval(tip, 0, 0.045, 0.305, 0.028, 0.03, 0.032);
    for (const s of sides) {
      oval(ink, s * 0.068, 0.098, 0.168, 0.013, 0.02, 0.015);
      sheet(
        (x, y, z, i) => (floor(i / 15) === 1 ? paint(stripe) : i % 15 > 11 ? paint(stripe) : paint(body)),
        14,
        2,
        (u, v) => {
          const t = s > 0 ? u : 1 - u,
            w = 0.085 * (1 - t) ** 0.5 + 0.018;
          return [
            s * (0.05 + 0.5 * t),
            0.04 + lift * sin(t * 2.4) + 0.012 * sin(PI * v),
            0.03 + (0.5 - v) * 2 * w - 0.16 * t * t,
          ];
        },
      );
    }
    sheet(stripe, 2, 1, (u, v) => [(u - 0.5) * (0.07 + 0.08 * v), 0.02 + 0.02 * v, -0.14 - 0.1 * v]);
  }
  // The same bird as flat needlework, drawn on the local XY plane.
  function motif(z, lift = 1, wrap = (c) => c) {
    const wing = (s) => {
      const top = [],
        low = [],
        mid = [];
      for (let i = 0; i <= 9; i++) {
        const t = i / 9,
          x = s * (0.04 + 0.56 * t),
          y = 0.1 + 0.2 * lift * sin(t * 2.5) - 0.1 * t,
          w = 0.075 * (1 - t) ** 0.6 + 0.004;
        top.push([x, y + w]);
        low.push([x, y - w]);
        mid.push([x, y, w]);
      }
      cut(wrap(white), [...top, ...low.reverse()], z);
      sheet(
        wrap(blue),
        9,
        1,
        (u, v) => {
          const [x, y, w] = mid[round(u * 9)];
          return [x, y + (v - 0.5) * w * 0.8, z + 0.004];
        },
        [0, 0, 1],
      );
    };
    wing(1);
    wing(-1);
    const egg = (c, x, y, a, b, h) =>
      cut(
        wrap(c),
        Array.from({ length: 14 }, (_, i) => [x + a * cos((i * tau) / 14), y + b * sin((i * tau) / 14)]),
        z + h,
      );
    egg(white, 0, 0.04, 0.09, 0.13, 0.006);
    egg(white, 0, 0.15, 0.08, 0.075, 0.008);
    egg(gold, 0, 0.1, 0.045, 0.06, 0.011);
    egg(ink, 0, 0.062, 0.022, 0.02, 0.014);
    for (const s of sides) egg(ink, s * 0.043, 0.17, 0.012, 0.017, 0.014);
  }
  function feather(c, x, y, z, a, size, wrap = (q) => q) {
    sheet(
      wrap(c),
      2,
      6,
      (u, v) => {
        const w = (u - 0.5) * size * 0.3 * sin(PI * min(1, 0.1 + v * 0.9)) ** 0.6,
          l = size * (v - 0.5),
          b = 0.08 * size * sin(v * 3);
        return [
          x + (w + b) * cos(a) + l * sin(a),
          y + (u === 0.5 ? 0.006 : 0),
          z - (w + b) * sin(a) + l * cos(a),
        ];
      },
      [0, 1, 0],
    );
    sheet(
      wrap(steel),
      1,
      4,
      (u, v) => {
        const w = (u - 0.5) * size * 0.03,
          l = size * (v * 1.15 - 0.72),
          b = 0.08 * size * sin((l / size + 0.5) * 3);
        return [x + (w + b) * cos(a) + l * sin(a), y + 0.009, z - (w + b) * sin(a) + l * cos(a)];
      },
      [0, 1, 0],
    );
  }

  // ---- Floor: broad split planks, warmed by the hearth. ----
  const blocked = [];
  for (let z = 1; z < height; z++) for (let x = 0; x < width; x++) if (map.solid(x, z)) blocked.push([x, z]);
  function ground(c, x, z) {
    let d = min(x + 0.54, width - 0.46 - x, end + 0.15 - z, z - (x > 7.5 ? -0.52 : 0.5));
    for (const [u, v] of blocked) d = min(d, hypot(max(0, abs(u - x) - 0.36), max(0, abs(v - z) - 0.36)));
    const shade = 1 - 0.6 * exp(-max(0, d) * 4.2);
    const pane = (u, v) => exp(-(u ** 6) - v ** 6) * (1 - 0.7 * exp(-90 * (abs(u) - 0.36) ** 2));
    const sun =
      pane((x - 5.2 + 0.34 * (z - 1.5)) / 1.5, (z - 2.75) / 1.05) +
      0.6 * pane((x - gate) / 0.95, (z - 8) / 0.8);
    const hearth = exp(-(((x - 0.5) / 1.15) ** 2) - ((z - 1.7) / 1.05) ** 2) * (z > 1.35 ? 1 : 0);
    const col = tone(c, (0.93 + 0.05 * sin(x * 1.3 + z) + 0.03 * cos(3 * x - 2 * z)) * shade);
    const warm = 1 + 0.49 * sun * shade;
    col.r = col.r * warm + (0.05 * sun + 0.52 * hearth) * shade;
    col.g = col.g * warm + (0.055 * sun + 0.19 * hearth) * shade;
    col.b = col.b * (1 + 0.1 * sun) + 0.02 * (1 - shade);
    return col;
  }
  function planks() {
    bar(plum, 4.5, -0.13, 4.1, 10.1, 0.17, 9.3);
    let z = -0.5,
      row = 0;
    while (z < end + 0.1) {
      const d = min(range(0.44, 0.62), end + 0.14 - z);
      let x = -0.52;
      while (x < width - 0.49) {
        let q = x + (x < 0 ? range(1.2, 4.3) : range(3, 5.4));
        if (q > width - 1.4) q = width - 0.48;
        const w = q - x,
          tint = tone(pick([0xc98445, 0xbf7a3f, 0xd38f4e, 0xc48048, 0xb9723c]), range(0.95, 1.06));
        const s = random() * 40,
          nx = Math.ceil(w * 9),
          X0 = x,
          Z0 = z;
        const knots = Array.from({ length: random() < 0.55 ? 0 : 1 }, () => [
          range(x + 0.3, q - 0.3),
          range(z + 0.15, z + d - 0.15),
        ]);
        sheet(
          (X, Y, Z, i) => {
            const row = floor(i / (nx + 1)),
              col = i % (nx + 1);
            if (!row || row === 8 || !col || col === nx) return ground(tone(bark, 0.62), X, Z);
            // Follow the split around a knot, with a bright planed edge.
            let grain = Z + 0.025 * sin(X * 1.6 + s);
            for (const [u, v] of knots) grain -= 0.057 * Math.tanh(18 * (Z - v)) * exp(-6 * (X - u) ** 2);
            let e = 1 + 0.11 * sin(grain * 35 + s) + 0.074 * sin(grain * 19 - X * 2 + s);
            if (row === 1) e += 0.24;
            for (const [u, v] of knots)
              e += 0.16 * sin(26 * hypot((X - u) * 0.45, Z - v)) * exp(-9 * hypot((X - u) * 0.5, Z - v));
            return ground(tone(tint, e), X, Z);
          },
          nx,
          8,
          (u, v, i, j) => {
            const e = !i || !j || i === nx || j === 8;
            const t = [0, 0.035, 0.16, 0.33, 0.5, 0.67, 0.84, 0.965, 1][j],
              h = i === 1 || i === nx - 1 ? [0.012, w - 0.012][+(i > 1)] : w * u;
            return [X0 + h, e ? -0.03 : -0.011, Z0 + d * (1 - t)];
          },
        );
        // Drawn grain, knots and oak pegs at each joint.
        for (let k = 0; k < w * 2.4; k++) {
          const l = min(w * 0.5, range(0.2, 0.9)),
            a = range(x + 0.06, q - l - 0.06),
            b = range(z + 0.07, z + d - 0.07),
            c = tone(tint, k % 4 ? 0.61 : 1.39);
          sheet(
            (X, Y, Z) => ground(c, X, Z),
            5,
            1,
            (u, v) => [
              a + l * u,
              -0.008,
              b + 0.012 * sin(tau * u + s) + (0.5 - v) * (0.003 + 0.012 * sin(PI * u)),
            ],
          );
        }
        for (const [u, v] of knots)
          for (const [r, c, h] of [
            [0.05, 0x9a5930, -0.008],
            [0.026, umber, -0.0055],
          ])
            sheet(
              (X, Y, Z) => ground(c, X, Z),
              12,
              1,
              (a, t) => [u + r * 1.6 * (1 - t) * sin(-a * tau), h, v + r * (1 - t) * cos(a * tau)],
              [0, 1, 0],
            );
        for (const u of [x + 0.09, q - 0.09])
          for (const v of [0.24, 0.76])
            sheet(
              (X, Y, Z) => ground(plum, X, Z),
              7,
              1,
              (a, t) => [
                u + 0.021 * (1 - t) * sin(-a * tau),
                -0.007,
                z + d * v + 0.021 * (1 - t) * cos(a * tau),
              ],
              [0, 1, 0],
            );
        x = q;
      }
      z += d;
      row++;
    }
    finish("Split-plank floor • knots and oak pegs");
  }

  // ---- Shell: scribed logs, moss chinking, a stepped cutaway. ----
  const R = 0.188,
    pitch = 0.335,
    level = (i) => 0.17 + pitch * i;
  const glass = { x: 5.55, w: 3.1, y0: 1.01, y1: 2.35 };
  function shell() {
    const L = glass.x - glass.w / 2,
      Q = glass.x + glass.w / 2;
    const chink = (a, b, y, z) =>
      sheet(
        (x, Y, Z) =>
          mix(0xe0cba0, moss, 0.32 + 0.5 * sin(x * 3.1 + y * 9) * sin(x * 1.3 - y * 4)).multiplyScalar(0.72),
        Math.ceil((b - a) * 5),
        1,
        (u, v) => [a + (b - a) * u, y + (v - 0.5) * 0.12, z + 0.012 * sin(u * 30)],
        [0.3, 0.2, 0.9],
      );
    for (let i = 0; i < 9; i++) {
      const y = level(i),
        out = -1.04 - 0.07 * (i % 2),
        open = i > 2 && i < 7;
      log([out, y, 0.3], [open ? L : 7.62 + 0.04 * (i % 2), y, 0.3], R);
      if (open) log([Q, y, 0.3], [7.62 + 0.04 * (i % 2), y, 0.3], R, { ends: [0, 1] });
      log([7.3, y, -0.7], [10.02 + 0.07 * (i % 2), y, -0.7], R);
      if (i < 8) {
        const top = y + pitch / 2;
        if (i > 1 && i < 7) {
          chink(-0.6, L, top, 0.43);
          chink(Q, 7.3, top, 0.43);
        } else chink(-0.6, 7.3, top, 0.43);
        chink(7.55, 9.6, top, -0.57);
      }
    }
    // The gable walls step down toward the lens and never cross a doorway.
    const reach = [8.99, 9.02, 3.45, 2.72, 2.14, 1.7, 1.36, 1.12, 0.95, 0.84];
    for (let i = 0; i < 10; i++) {
      const y = pitch * i + 0.002;
      log([-0.725, y, -0.05], [-0.725, y, reach[i]], R, { ends: [0, 1] });
      log([9.725, y, -1.02], [9.725, y, reach[i] - (i > 1 ? 0.75 : 0)], R);
      log([7.47, y, -1], [7.47, y, 0.58 + 0.03 * (i % 2)], R * 0.97);
    }
    for (const [a, b] of [
      [-1.07, gate - 1.05],
      [gate + 1.05, 10.07],
    ])
      log([a, 0.115, 8.725], [b, 0.115, 8.725], 0.178);
    // A ridge-pole plate with the butts of the rafters still showing.
    log([-1.2, 3.19, 0.3], [7.72, 3.19, 0.3], 0.15, { light: 0xb96d3b, dark: 0x7d432c });
    log([7.2, 3.19, -0.7], [10.2, 3.19, -0.7], 0.15, { light: 0xb96d3b, dark: 0x7d432c });
    for (let x = -0.35; x < 10; x += 0.93) {
      const z = x > 7.4 ? -0.7 : 0.3;
      log([x, 3.3, z - 0.42], [x, 3.3, z + 0.3], 0.085, { sides: 9 });
    }
    for (const s of sides) {
      const x = gate + s * 1.09;
      log([x, -0.18, 8.725], [x, 0.56, 8.725], 0.15, { bark: 1 });
      if (s < 0) lantern(x, 0.575, 8.725, 0.92);
      else {
        toadstool(x + 0.02, 0.55, 8.74, 0.42, coral);
        toadstool(x - 0.07, 0.55, 8.68, 0.27, coral);
      }
    }
    finish("Log shell • notched corners and moss chinking");

    // Half-round doorstep, then a coir mat with webbed blue footprints.
    log([gate - 0.98, -0.17, 8.82], [gate + 0.98, -0.17, 8.82], 0.19, {
      light: honey,
      dark: cedar,
      sides: 18,
    });
    const z = end - 0.47,
      warp = (c) => (x, y, Z) => ground(tone(c, 1 + 0.09 * sin(x * 60) * sin(Z * 60)), x, Z);
    slab(warp(umber), gate, -0.004, z, 1.95, 0.03, 0.87, 0.09);
    slab(warp(0xd9a35c), gate, 0.008, z, 1.86, 0.026, 0.78, 0.07);
    for (const s of sides) {
      for (const k of [0.32, 0.35]) bar(warp(teal), gate, 0.0225, z + s * k, 1.7, 0.004, 0.014);
      for (let i = 0; i < 17; i++)
        bar(warp(umber), gate + s * 1.0, 0.006, z + (i - 8) * 0.049, 0.09, 0.008, 0.014);
    }
    [
      [-0.62, 0.1, 0.3],
      [-0.28, -0.12, 0.12],
      [0.08, 0.1, -0.05],
      [0.42, -0.1, 0.1],
      [0.72, 0.09, -0.12],
    ].forEach(([x, d, a]) => {
      at(gate + x, 0.024, z + d, a + 0.5, () => {
        for (const t of [-0.62, 0, 0.62])
          sheet(
            warp(navy),
            1,
            3,
            (u, v) => {
              const r = 0.2 * v,
                w = (u - 0.5) * (0.018 + 0.03 * v);
              return [r * sin(t) + w * cos(t), 0, -(r * cos(t) - w * sin(t))];
            },
            [0, 1, 0],
          );
        sheet(
          warp(blue),
          6,
          1,
          (u, v) => {
            const t = (u - 0.5) * 1.24;
            return [0.15 * v * sin(t), -0.001, -0.15 * v * cos(t)];
          },
          [0, 1, 0],
        );
      });
    });
    finish("Doorstep • coir mat and webbed footprints");
  }

  // ---- Braided rag rug. Every strand is a small raised lozenge. ----
  function rug() {
    const cx = 4,
      cz = 4.5,
      W = 3.42,
      D = 1.88,
      r0 = 1.55;
    // Point on a rounded rectangle, parameterised by arc length.
    const outline = (d) => {
      const w = W - d,
        h = D - d,
        r = max(0.02, min(r0 - d, h, w)),
        a = 2 * (w - r),
        b = 2 * (h - r),
        q = r * half;
      const total = 2 * a + 2 * b + 4 * q;
      return [
        total,
        (l) => {
          l = ((l % total) + total) % total;
          for (const [len, x, z, dx, dz, t0] of [
            [a, -a / 2, -h, 1, 0],
            [q, a / 2, -b / 2, 0, 0, -half],
            [b, w, -b / 2, 0, 1],
            [q, a / 2, b / 2, 0, 0, 0],
            [a, a / 2, h, -1, 0],
            [q, -a / 2, b / 2, 0, 0, half],
            [b, -w, b / 2, 0, -1],
            [q, -a / 2, -b / 2, 0, 0, PI],
          ]) {
            if (l <= len || (len === 0 && l <= 0)) {
              if (dx || dz) return [x + dx * l, z + dz * l, dx, dz];
              const t = t0 + l / max(r, 1e-6);
              return [x + r * cos(t), z + r * sin(t), -sin(t), cos(t)];
            }
            l -= len;
          }
          return [-a / 2, -h, 1, 0];
        },
      ];
    };
    const rings = [
      navy,
      navy,
      0x2b5a8e,
      teal,
      cream,
      teal,
      0x2b7c8c,
      0x3f93a4,
      coral,
      0x3f93a4,
      0x59adb5,
      0x59adb5,
      cream,
      0x76c2bd,
      0x76c2bd,
      0x8fd0c2,
      0x8fd0c2,
    ];
    const other = [
      0x31508a,
      0x2b5a8e,
      0x3b75a5,
      0x2f8a8c,
      straw,
      0x2b7c8c,
      0x3f93a4,
      0x59adb5,
      0xffa070,
      0x59adb5,
      0x76c2bd,
      0x6db9bd,
      0xffe3a8,
      0x8fd0c2,
      0x86cabf,
      0xa3dbc9,
      0x9cd7c7,
    ];
    const v = [],
      f = [],
      ns = [],
      tint = [],
      step = D / rings.length;
    // A dark woven base closes the pinholes between the braids.
    const [total, curve] = outline(-0.02);
    sheet(
      (x, y, z) => ground(0x24506a, x, z),
      96,
      1,
      (u, t) => {
        const [x, z] = curve(-u * total);
        return [cx + x * t, -0.002 + 0.003 * t, cz + z * t];
      },
      [0, 1, 0],
    );
    rings.forEach((c, i) => {
      const d = step * (i + 0.5),
        [len, walk] = outline(d),
        N = max(10, round(len / 0.118)),
        wide = step * 0.5;
      for (let j = 0; j < N; j++)
        for (const s of sides) {
          const [x, z, dx, dz] = walk((len * (j + (s > 0 ? 0.5 : 0))) / N),
            nx = -dz,
            nz = dx,
            o = s * wide * 0.44,
            k = v.length / 3;
          // The strand leans across the braid; its crown catches the light.
          const ax = dx * 0.92 + nx * s * 0.5,
            az = dz * 0.92 + nz * s * 0.5,
            l = 0.084,
            w = wide * 0.63;
          const X = cx + x + nx * o,
            Z = cz + z + nz * o,
            bx = -az,
            bz = ax;
          for (const [a, b, h, p, q] of [
            [-1, 0, 0.006, 0, 0],
            [0, -1, 0.006, 0, 0],
            [1, 0, 0.006, 0, 0],
            [0, 1, 0.006, 0, 0],
            [0, 0, 0.021, 0, 0],
          ]) {
            v.push(X + ax * l * a + bx * w * b, h, Z + az * l * a + bz * w * b);
            ns.push(ax * a * 0.4 + bx * b * 0.75, 0.8, az * a * 0.4 + bz * b * 0.75);
            tint.push(
              ground(tone(s > 0 ? c : other[i], (h > 0.01 ? 1.12 : 0.72) + 0.05 * sin(j * 2.3 + i)), X, Z),
            );
          }
          f.push(k, k + 4, k + 1, k + 1, k + 4, k + 2, k + 2, k + 4, k + 3, k + 3, k + 4, k);
        }
    });
    raw = true;
    put(geo(v, f, ns), (x, y, z, i) => tint[i]);
    raw = false;
    // Three felt birds, tacked on with cream thread.
    for (const [x, z, a, s] of [
      [4.75, 4.05, 0.34, 0.98],
      [5.75, 4.86, -0.12, 1.22],
      [6.42, 3.86, -0.38, 0.8],
    ])
      at(x, 0.031, z, a, () => motif(0.002, 0.9, (c) => (X, Y, Z) => ground(c, X, Z)), s, -half);
    // A few real ones, moulted.
    const w = (c) => (X, Y, Z) => ground(c, X, Z);
    for (const [c, x, z, a, s] of [
      [white, 7.93, 3.7, 0.7, 0.34],
      [sky, 1.02, 6.9, -0.9, 0.3],
      [white, 6.4, 7.3, 2.1, 0.33],
      [white, 1.1, 2.35, 1.3, 0.27],
      [sky, 8.4, 6.5, -0.3, 0.26],
    ])
      feather(c, x, 0.001 + (x > 0.6 && x < 7.4 && z > 2.6 && z < 6.4 ? 0.024 : 0), z, a, s, w);
    finish("Braided rug • three felt Wingull");
  }

  // ---- Hearth: river stones, live coals, and the cave on the chimney. ----
  function hearth() {
    const fireStone = (c, x, y, z, w, h, d, roll = 0) => rock(c, x, y, z, w, h, d, { roll, fire: true });
    const X = 0.48,
      front = 1.31,
      W = 0.92,
      ow = 0.47,
      spring = 0.4;
    at(X, 0, 0, 0, () => {
      for (const s of sides) bar(0x4a4048, (s * (W + ow)) / 2, 0.62, 0.9, W - ow - 0.04, 1.24, 0.74);
      bar(0x4a4048, 0, 1.07, 0.9, 2 * W - 0.08, 0.34, 0.74);
      sheet(
        (x, y, z) => mix(0x2a1a22, 0x8f3d22, exp(-y * 3.4)),
        8,
        6,
        (u, v) => [(u - 0.5) * 1.0, v * 0.98, 0.62],
      );
      for (const s of sides)
        sheet(
          (x, y, z) => mix(0x2a1a22, 0xb04a22, exp(-y * 3)),
          4,
          5,
          (u, v) => [s * ow, v * 0.9, s > 0 ? 1.27 - 0.65 * u : 0.62 + 0.65 * u],
        );
      sheet(
        (x, y, z) => mix(0x3a2226, 0xc65a25, exp(-6 * x * x)),
        6,
        4,
        (u, v) => [(u - 0.5) * 0.98, 0.025, 1.36 - v * 0.74],
        [0, 1, 0],
      );
      // Fill the spandrels behind the arch ring.
      const arch = Array.from({ length: 15 }, (_, i) => {
        const a = (PI * i) / 14;
        return [ow * cos(a), spring + ow * 0.86 * sin(a)];
      });
      cut(
        0x4a4048,
        [[ow, 0], ...arch, [-ow, 0], [-W + 0.04, 0], [-W + 0.04, 1.22], [W - 0.04, 1.22], [W - 0.04, 0]],
        front - 0.03,
      );
      // Voussoirs, then two courses up each jamb and a cap course.
      for (let i = 0; i < 9; i++) {
        const a = (PI * (i + 0.5)) / 9;
        fireStone(
          i === 4 ? 0xc9b79a : cobble(),
          (ow + 0.12) * cos(a),
          spring + (ow * 0.86 + 0.12) * sin(a),
          front,
          i === 4 ? 0.115 : 0.1,
          0.13,
          0.105,
          a - half,
        );
      }
      for (const s of sides) {
        let y = 0;
        while (y < 0.42) {
          const h = range(0.15, 0.2),
            w = W - ow,
            k = range(0.42, 0.58);
          fireStone(
            cobble(),
            s * (ow + (w * k) / 2 + 0.01),
            y + h / 2,
            front,
            (w * k) / 2 + 0.008,
            h / 2 + 0.006,
            0.1,
          );
          fireStone(
            cobble(),
            s * (ow + w * k + (w * (1 - k)) / 2),
            y + h / 2,
            front - 0.01,
            (w * (1 - k)) / 2 + 0.008,
            h / 2 + 0.006,
            0.1,
          );
          y += h;
        }
        while (y < 1.1) {
          const h = range(0.16, 0.21),
            inner =
              y < 0.95 ? sqrt(max(0, 1 - ((y + h / 2 - spring) / (ow * 0.86 + 0.25)) ** 2)) * (ow + 0.25) : 0;
          let x = max(inner, 0.01);
          while (x < W - 0.05) {
            let w = range(0.18, 0.3);
            if (W - x - w < 0.13) w = W - x;
            fireStone(
              cobble(),
              s * (x + w / 2),
              y + h / 2,
              front - 0.01,
              w / 2 + 0.008,
              h / 2 + 0.006,
              0.095,
            );
            x += w;
          }
          y += h;
        }
        for (let j = 0; j < 6; j++)
          for (let k = 0; k < 3; k++)
            fireStone(
              cobble(),
              s * (W - 0.06),
              0.1 + j * 0.195,
              0.66 + k * 0.25 + (j % 2) * 0.06,
              0.1,
              0.1,
              0.135,
            );
      }
      // Stone apron stays inside the solid row.
      for (let i = 0; i < 6; i++) fireStone(cobble(), (i - 2.5) * 0.318, 0.015, 1.41, 0.165, 0.05, 0.078);
      // Mantel: a split log with the bark left on its lip.
      slab(
        (x, y, z) => mix(umber, honey, 0.6 + 0.4 * sin(z * 50 + 2 * sin(x * 3))),
        0,
        1.285,
        0.95,
        2.06,
        0.13,
        1.0,
        0.07,
      );
      log([-1.05, 1.27, 1.42], [1.05, 1.27, 1.42], 0.082, { bark: 1, light: umber, dark: plum });
      // A pair of splayed oak corbels let into the split log. The brass
      // through-pins sit just below the lip, clear of the arch stones.
      for (const s of sides) {
        const u = s * 0.772;
        sheet(
          (x, y, z) => mix(umber, straw, 0.46 + 0.23 * sin(51 * x + y * 4)),
          8,
          5,
          (a, b) => [
            u + (a - 0.5) * (0.13 + 0.16 * b),
            0.82 + 0.41 * b,
            1.411 + 0.061 * b ** 3 - 0.036 * (2 * a - 1) ** 6,
          ],
        );
        for (const side of sides)
          sheet(bark, 1, 5, (a, b) => [
            u + side * (0.065 + 0.08 * b),
            0.82 + 0.41 * b,
            1.28 + (0.095 + 0.061 * b ** 3) * (side > 0 ? 1 - a : a),
          ]);
        oval(brass, u, 1.103, 1.432, 0.059, 0.059, 0.025);
        oval(butter, u, 1.112, 1.45, 0.027, 0.027, 0.012);
      }
      // Chimney breast.
      bar(0x4a4048, 0, 2.35, 0.74, 1.2, 2.0, 0.42);
      let y = 1.35,
        row = 0;
      while (y < 3.3) {
        const h = range(0.19, 0.25);
        let x = -0.63;
        while (x < 0.6) {
          let w = range(0.2, 0.36);
          if (0.63 - x - w < 0.16) w = 0.63 - x;
          rock(cobble(), x + w / 2, y + h / 2, 0.95, w / 2 + 0.008, h / 2 + 0.007, 0.09);
          x += w;
        }
        for (const s of sides)
          for (let k = 0; k < 2; k++)
            rock(cobble(), s * 0.59, y + h / 2, 0.64 + k * 0.2, 0.09, h / 2 + 0.007, 0.11);
        y += h;
        row++;
      }
      slab(0x5c5560, 0, 3.36, 0.74, 1.42, 0.1, 0.62, 0.06);
    });
    finish("River-stone hearth");

    at(X, 0, 0, 0, () => {
      // Coals, birch logs, and tongues of fire modelled as twisted leaves.
      for (let i = 0; i < 44; i++) {
        const a = i * 2.4,
          r = 0.33 * sqrt(i / 44);
        oval(
          i % 3 ? ember : tone(0xff4a1c, 1.5),
          r * 1.15 * cos(a),
          0.065 + 0.03 * random(),
          1.0 + r * 0.75 * sin(a),
          0.055,
          0.04,
          0.05,
          a,
        );
      }
      log([-0.34, 0.075, 1.2], [0.33, 0.08, 1.16], 0.052, { bark: 1, light: 0x7a4030, dark: 0x3a2026 });
      log([-0.3, 0.13, 0.86], [0.32, 0.17, 0.92], 0.06, { bark: 1, light: 0x7a4030, dark: 0x3a2026 });
      log([-0.2, 0.25, 0.93], [0.24, 0.23, 1.05], 0.055, { bark: 1, light: 0x8b4c33, dark: 0x3a2026 });
      const tongue = (c, x, z, h, w, a) =>
        sheet(
          (X, Y, Z, i, lx, ly) =>
            paint(c)
              .clone()
              .lerp(tone(0xff3d0c, 1.35), sat((ly - 0.1) / h - 0.2) * 0.9),
          4,
          8,
          (u, v) => {
            const q = w * sin(PI * (v * 0.82 + 0.13)) ** 1.1 * (1 - v ** 3),
              sw = 0.05 * sin(v * 5 + a * 3) * v,
              k = (u - 0.5) * 2;
            return [x + k * q * cos(a) + sw, 0.1 + h * v, z + k * q * sin(a) + 0.3 * q * (1 - k * k)];
          },
        );
      for (const [x, h, w] of [
        [-0.22, 0.3, 0.1],
        [-0.08, 0.46, 0.13],
        [0.09, 0.54, 0.14],
        [0.23, 0.34, 0.1],
        [0, 0.38, 0.12],
      ])
        for (const a of [0, 1.2, -1])
          tongue(flame, x, 1.05 - 0.5 * abs(x), h * (1 - 0.1 * abs(a)), w * 1.15, a);
      for (const [x, h] of [
        [-0.06, 0.25],
        [0.08, 0.31],
      ])
        for (const a of [0, 1.5]) tongue(tone(0xffd23c, 2.1), x, 1.12, h, 0.085, a);
      // Fire dogs with curled brass heads.
      for (const s of sides) {
        line(
          iron,
          0.021,
          [
            [s * 0.37, 0.02, 1.25],
            [s * 0.36, 0.15, 1.24],
            [s * 0.37, 0.29, 1.26],
          ],
          6,
        );
        oval(brass, s * 0.37, 0.32, 1.26, 0.04, 0.045, 0.04);
        line(
          iron,
          0.019,
          [
            [s * 0.37, 0.1, 1.24],
            [s * 0.34, 0.1, 0.8],
          ],
          2,
        );
      }
    });
    finish("Fire • coals, birch and brass dogs");

    // The keeper's favourite rumour, painted on a round of cypress: the Cave
    // of Origin, with the two old spirits circling its light.
    at(X, 2.02, 1.045, 0, () => {
      const ring = (c, r0, r1, z, N = 48) =>
        sheet(
          c,
          N,
          1,
          (u, v) => {
            const r = r0 + (r1 - r0) * v;
            return [r * sin(-u * tau), r * cos(u * tau), z];
          },
          [0, 0, 1],
        );
      drum((x, y, z, i, lx, ly, lz) => paint(bark), 0, 0, 0.03, 0.5, 0.09, 0.5, 36, half);
      ring(butter, 0.41, 0.485, 0.078);
      ring(brass, 0.405, 0.425, 0.082);
      sheet(
        (x, y, z, i, lx, ly) => mix(0x3a4d92, 0x16183c, hypot(lx, ly + 0.05) * 2.5),
        40,
        5,
        (u, v) => [0.41 * v * sin(u * tau), 0.41 * v * cos(u * tau), 0.079],
        [0, 0, 1],
      );
      // Rock jaws of the cave, in two depths.
      for (const [c, k, z] of [
        [0x4b3f74, 1, 0.083],
        [0x2a2550, 1.13, 0.088],
      ]) {
        const out = [],
          inn = [];
        for (let i = 0; i <= 30; i++) {
          const a = -0.62 + ((PI + 1.24) * i) / 30,
            j = 1 + 0.07 * sin(i * 1.27 + k) + 0.045 * sin(i * 2.9);
          out.push([0.408 * cos(a), 0.408 * sin(a)]);
          inn.push([0.285 * k * j * cos(a), 0.29 * k * j * sin(a) - 0.02]);
        }
        cut(c, [...out, ...inn.reverse()], z);
      }
      cut(
        0x231f45,
        [
          [-0.34, -0.225],
          [-0.2, -0.2],
          [-0.06, -0.225],
          [0.1, -0.195],
          [0.24, -0.22],
          [0.34, -0.225],
          [0.2, -0.355],
          [0, -0.408],
          [-0.2, -0.355],
        ],
        0.09,
      );
      const spirit = (c, c2, turn) => {
        sheet(
          (x, y, z, i) => mix(c2, c, (i % 25) / 24),
          24,
          2,
          (u, v) => {
            const a = turn + u * 4.3,
              r = 0.055 + 0.135 * u,
              w = 0.062 * sin(PI * min(1, u * 0.8 + 0.16)) ** 0.8 * (1 - 0.25 * u);
            return [
              (r + (v - 0.5) * w) * cos(a),
              (r + (v - 0.5) * w) * sin(a) * 0.95,
              0.094 + 0.006 * (v === 0.5),
            ];
          },
          [0, 0, 1],
        );
        const a = turn + 4.3;
        oval(c, 0.19 * cos(a), 0.18 * sin(a), 0.095, 0.036, 0.036, 0.012);
        oval(glow, 0.197 * cos(a), 0.187 * sin(a), 0.106, 0.009, 0.009, 0.006);
      };
      spirit(tone(0xff4a35, 1.3), 0xffc070, 0.3);
      spirit(tone(0x3fa4ff, 1.25), 0x9df0ff, 0.3 + PI);
      oval(glow, 0, 0, 0.096, 0.042, 0.042, 0.012);
      for (let i = 0; i < 16; i++)
        oval(
          i % 4 ? brass : i % 8 ? sky : coral,
          0.447 * cos((i * tau) / 16),
          0.447 * sin((i * tau) / 16),
          0.082,
          0.014,
          0.014,
          0.012,
        );
    });
    // Along the mantel: a whittled bird, two glass orbs, quills and candles.
    at(-0.23, 1.35, 1.27, 0.42, () => {
      drum(umber, 0, 0.025, 0, 0.1, 0.05, 0.12, 12);
      line(
        iron,
        0.011,
        [
          [0, 0.04, 0],
          [0.01, 0.14, 0],
          [0, 0.24, 0],
        ],
        4,
      );
      at(0, 0.3, 0, 0, () => whittled(), 0.82);
    });
    for (const [x, c, c2] of [
      [0.27, 0xe2392f, 0xffa060],
      [0.7, 0x2c66d4, 0x8fe0ff],
    ]) {
      turned(
        brass,
        x,
        1.35,
        1.29,
        [
          [0.075, 0],
          [0.08, 0.02],
          [0.045, 0.04],
          [0.06, 0.065],
        ],
        12,
      );
      oval(
        (X, Y, Z, i, lx, ly, lz) => mix(c, c2, ease(ly - lx * 0.4, 0.1, 1)),
        x,
        1.485,
        1.29,
        0.085,
        0.085,
        0.085,
      );
      oval(tone(white, 1.3), x - 0.03, 1.53, 1.355, 0.018, 0.022, 0.01);
    }
    for (const [x, z, h] of [
      [1.1, 1.22, 0.24],
      [1.22, 1.33, 0.15],
    ]) {
      turned(
        brass,
        x,
        1.35,
        z,
        [
          [0.085, 0],
          [0.09, 0.018],
          [0.05, 0.025],
        ],
        12,
      );
      drum(cream, x, 1.37 + h / 2, z, 0.037, h, 0.042, 10);
      oval(cream, x + 0.035, 1.35 + h, z, 0.015, 0.05, 0.015);
      oval(glow, x, 1.42 + h, z, 0.02, 0.05, 0.02);
    }
    turned(
      (X, Y, Z, i, lx, ly) => mix(teal, foam, ly * 5),
      0.93,
      1.35,
      1.24,
      [
        [0.05, 0],
        [0.072, 0.03],
        [0.066, 0.12],
        [0.04, 0.16],
        [0.055, 0.19],
      ],
      12,
    );
    for (let i = 0; i < 5; i++)
      at(
        0.93,
        1.5,
        1.24,
        i * 1.3,
        () =>
          at(
            0.03,
            0.16,
            0,
            0,
            () => feather([white, sky, white, coral, blue][i], 0, 0, 0, 0, 0.32),
            1,
            half - 0.12,
            -0.2,
          ),
        1,
      );
    finish("Mantel • Cave of Origin medallion and keepsakes");
  }

  // ---- Six arched berths under one shingled roof. ----
  const flock = [coral, 0x4fa7d8, gold, 0x7fbf4d, 0xb678c9, 0xf3f0e0];
  function berths() {
    at(2.53, 0, 0, 0, () => {
      const w = 0.585,
        h = 0.55,
        front = 1.3;
      for (const s of sides)
        for (const z of [0.68, 1.22]) log([s * 0.84, 0, z], [s * 0.84, 0.2, z], 0.07, { sides: 10 });
      slab(umber, 0, 0.2, 0.93, 1.92, 0.1, 0.88, 0.04);
      bar(0x3c2430, 0, 0.8, 0.66, 1.78, 1.14, 0.1);
      for (const s of sides) panelSide(s);
      function panelSide(s) {
        slab(russet, s * 0.905, 0.81, 0.94, 0.07, 1.16, 0.76, 0.02);
        for (const y of [0.42, 0.81, 1.18]) bar(umber, s * 0.945, y, 0.94, 0.012, 0.02, 0.74);
      }
      for (let r = 0; r < 2; r++) {
        slab(honey, 0, 0.27 + r * h, 0.96, 1.82, 0.05, 0.76, 0.02);
        for (let q = 0; q < 3; q++)
          at((q - 1) * w, 0.27 + r * h, front, 0, () => {
            const c = flock[r * 3 + q],
              ow = 0.205,
              sp = 0.235;
            for (const s of sides)
              sheet(
                (x, y, z) => mix(0x3c2430, russet, (z - 0.7) * 1.5),
                1,
                1,
                (u, v) => [s * 0.28, v * 0.54, s > 0 ? -u * 0.6 : -0.6 + u * 0.6],
              );
            // Plate cut to the arch, then a moulded surround.
            const inner = [],
              N = 22;
            for (let i = 0; i <= N; i++) {
              const t = i / N;
              if (t < 0.22) inner.push([ow, 0.1 + ((sp - 0.1) * t) / 0.22]);
              else if (t > 0.78) inner.push([-ow, sp - ((sp - 0.1) * (t - 0.78)) / 0.22]);
              else {
                const a = (PI * (t - 0.22)) / 0.56;
                inner.push([ow * cos(a), sp + ow * 0.95 * sin(a)]);
              }
            }
            const outer = inner.map(([x, y]) => {
              const dx = x,
                dy = y - 0.24,
                k = min(w / 2 / max(1e-5, abs(dx)), (dy > 0 ? h - 0.25 : 0.23) / max(1e-5, abs(dy)));
              return [dx * k, 0.24 + dy * k];
            });
            sheet(
              (x, y, z) => mix(cedar, honey, 0.5 + 0.5 * sin(x * 55 + 1.5 * sin(y * 9))),
              N,
              1,
              (u, v, i) => [...(v ? inner : outer)[i], 0],
              [0, 0, 1],
            );
            bar(cedar, 0, 0.06, 0, w, 0.11, 0.02);
            line(
              c,
              0.024,
              inner.map(([x, y]) => [x * 1.06, y, 0.012]),
              28,
              6,
            );
            // Straw nest, spilling a little over the lip.
            for (let i = 0; i < 34; i++) {
              const a = i * 2.4,
                k = range(0.13, 0.2),
                y = range(0.05, 0.135),
                b = a + range(0.5, 1.1),
                s = pick([straw, butter, 0xd9a64a, honey]);
              line(
                s,
                0.008,
                [
                  [k * cos(a), y, -0.16 + k * sin(a) * 0.8],
                  [1.1 * k * cos((a + b) / 2), y + 0.02, -0.16 + 1.1 * k * sin((a + b) / 2) * 0.8],
                  [k * cos(b), y + range(-0.02, 0.03), -0.16 + k * sin(b) * 0.8],
                ],
                3,
                3,
              );
            }
            for (let i = 0; i < 5; i++)
              line(
                straw,
                0.007,
                [
                  [range(-0.16, 0.16), 0.1, -0.03],
                  [range(-0.17, 0.17), 0.12, 0.035],
                  [range(-0.18, 0.18), range(0.0, 0.06), 0.055],
                ],
                3,
                3,
              );
            oval(c, 0, 0.1, -0.17, 0.135, 0.045, 0.1);
            oval(tone(c, 0.72), 0, 0.122, -0.17, 0.1, 0.028, 0.07);
            // Perch and its enamel button.
            drum(umber, 0, 0.035, 0.07, 0.017, 0.15, 0.017, 8, half);
            oval(c, 0, 0.035, 0.15, 0.028, 0.028, 0.02);
          });
      }
      // What each bird has dragged home.
      at(-w, 0.4, 1.13, 0.5, () => {
        oval(0xe87f6a, 0, 0.05, 0, 0.05, 0.04, 0.05);
        for (let i = 0; i < 5; i++)
          oval(cream, 0.04 * cos(i * 1.3), 0.06, 0.04 * sin(i * 1.3), 0.012, 0.035, 0.012);
      });
      at(w, 0.4, 1.13, 0, () => {
        oval(sky, 0, 0.06, 0, 0.055, 0.055, 0.055);
        oval(white, -0.02, 0.09, 0.035, 0.014, 0.014, 0.01);
      });
      at(0, 0.95, 1.13, 0.2, () => {
        drum(brass, 0, 0.055, 0, 0.06, 0.02, 0.06, 14, half);
        drum(ink, 0, 0.055, 0.012, 0.042, 0.006, 0.042, 14, half);
      });
      // Roof: two slopes of split shingles, sea blues going to moss.
      const eave = 1.36,
        ridge = 1.92,
        zf = 1.39,
        zr = 0.93;
      for (const s of sides) {
        const z1 = s > 0 ? zf : 0.5;
        sheet(umber, 1, 1, (u, v) => [
          (u - 0.5) * 1.98,
          eave - 0.02 + (ridge - eave) * v,
          z1 + (zr - z1) * v,
        ]);
      }
      for (const s of sides)
        cut(
          (x, y) => mix(cedar, honey, 0.5 + 0.5 * sin(y * 60)),
          [
            [-0.42, 0],
            [0.48, 0],
            [0, 0.52],
          ],
          0,
        );
      for (let j = 0; j < 6; j++)
        for (let i = 0; i < 12 + (j % 2); i++) {
          const v0 = j / 6.2,
            sw = 2.04 / 12,
            x = -1.02 + sw * (i + (j % 2 ? 0 : 0.5)),
            k = range(0.86, 1.12);
          const c = tone(
              mix(pick([0x2d6f86, 0x37839a, 0x2a5f7c, 0x4a93a0]), moss, random() < 0.16 ? 0.75 : 0.08),
              k,
            ),
            dl = range(-0.02, 0.02);
          const pt = (v, o) => [eave + (ridge - eave) * v + o * 0.66, zf + (zr - zf) * v + o * 0.75];
          const L = [];
          for (let q = 0; q <= 6; q++) {
            const a = (PI * q) / 6;
            L.push([x - sw * 0.47 * cos(a), v0 - 0.03 + dl - 0.055 * sin(a)]);
          }
          const v = [],
            f = [],
            [ty, tz] = pt(min(1, v0 + 0.24), 0.012);
          v.push(x - sw * 0.47, ty, tz, x + sw * 0.47, ty, tz);
          for (const [X, V] of L) {
            const [y, z] = pt(V, 0.045);
            v.push(X, y, z);
          }
          for (const [X, V] of L) {
            const [y, z] = pt(V, 0.008);
            v.push(X, y, z);
          }
          f.push(0, 2, 5, 0, 5, 1, 1, 5, 8);
          for (let q = 2; q < 8; q++) {
            if (q < 5) f.push(5, q, q + 1);
            else if (q < 8) f.push(5, q, q + 1);
            f.push(q, q + 7, q + 1, q + 1, q + 7, q + 8);
          }
          if (abs(x) < 1.0)
            put(geo(v, f), (X, Y, Z, q) => (q > 8 ? tone(c, 0.45) : q < 2 ? tone(c, 0.8) : c));
        }
      log([-1.04, ridge + 0.03, zr], [1.04, ridge + 0.03, zr], 0.062, { sides: 10, light: honey });
      // Copper weathervane, permanently pointing at the sea.
      line(
        iron,
        0.014,
        [
          [0.42, ridge + 0.05, zr],
          [0.42, ridge + 0.42, zr],
        ],
        2,
      );
      line(
        iron,
        0.01,
        [
          [0.24, ridge + 0.22, zr],
          [0.6, ridge + 0.22, zr],
        ],
        2,
      );
      oval(brass, 0.42, ridge + 0.23, zr, 0.032, 0.032, 0.032);
      at(
        0.42,
        ridge + 0.46,
        zr,
        0.75,
        () => whittled({ body: 0x4fae9b, stripe: teal, bill: brass, tip: umber }),
        0.7,
      );
    });
    finish("Six berths • straw nests under blue shingles");
  }

  // Letters and postcards on a cord between the chimney and the window.
  function post() {
    const x0 = 1.42,
      x1 = 3.72,
      sag = (u) => 2.66 - 0.13 * sin(PI * u);
    line(
      cream,
      0.01,
      [0, 0.25, 0.5, 0.75, 1].map((u) => [x0 + (x1 - x0) * u, sag(u), 0.53]),
      16,
      5,
    );
    const scenes = [
      () => {
        cut(0xffb16b, box(0.4, 0.28), 0.01);
        oval(tone(0xfff1b0, 1.2), -0.08, 0.03, 0.014, 0.05, 0.05, 0.006);
        cut(
          0x2f7f9b,
          [
            [-0.2, -0.14],
            [0.2, -0.14],
            [0.2, -0.03],
            [-0.2, -0.03],
          ],
          0.018,
        );
        for (let i = 0; i < 3; i++)
          bar(cream, -0.08 + i * 0.02, -0.05 - i * 0.03, 0.022, 0.1 - i * 0.02, 0.007, 0.004);
      },
      () => {
        cut(0x8fd3ea, box(0.4, 0.28), 0.01);
        cut(
          0x8a4a3c,
          [
            [-0.18, -0.14],
            [0.18, -0.14],
            [0.05, 0.06],
            [-0.05, 0.06],
          ],
          0.014,
        );
        cut(
          0xff6b35,
          [
            [-0.05, 0.06],
            [0.05, 0.06],
            [0.03, -0.03],
            [0.0, 0.01],
            [-0.03, -0.05],
          ],
          0.018,
        );
        oval(cream, 0.03, 0.1, 0.018, 0.06, 0.025, 0.008);
      },
      () => {
        cut(0x20345f, box(0.4, 0.28), 0.01);
        oval(tone(cream, 1.1), 0.1, 0.06, 0.014, 0.035, 0.035, 0.006);
        for (let i = 0; i < 4; i++)
          cut(
            [fern, 0x2a6b58][i % 2],
            [
              [-0.2 + i * 0.1, -0.14],
              [-0.06 + i * 0.1, -0.14],
              [-0.13 + i * 0.1, 0.02 + 0.03 * (i % 2)],
            ],
            0.015 + i * 0.002,
          );
      },
      () => {
        cut(0x74cfd0, box(0.4, 0.28), 0.01);
        at(0, -0.03, 0.014, 0, () => motif(0.01, 1), 0.33);
      },
    ];
    function box(w, h) {
      return [
        [-w / 2, -h / 2],
        [w / 2, -h / 2],
        [w / 2, h / 2],
        [-w / 2, h / 2],
      ];
    }
    scenes.forEach((draw, i) => {
      const u = (i + 0.6) / 4.2;
      at(
        x0 + (x1 - x0) * u,
        sag(u) - 0.17,
        0.55,
        0,
        () => {
          slab(white, 0, 0, 0, 0.46, 0.014, 0.34, 0.015, 0, half);
          draw();
          bar(straw, 0, 0.16, 0.02, 0.03, 0.09, 0.03);
        },
        1,
        -0.06,
        range(-0.09, 0.09),
      );
    });
    finish("Postcards on a cord");
  }

  // ---- Window seat over the stream. ----
  function seat() {
    const { x, w, y0, y1 } = glass,
      H = y1 - y0,
      mid = (y0 + y1) / 2;
    // Casing, mullions, sill.
    for (const s of sides) panel(teal, x + s * (w / 2 + 0.03), mid, 0.37, 0.17, H + 0.3, 0.34, 0.035);
    panel(teal, x, y1 + 0.05, 0.37, w + 0.32, 0.19, 0.36, 0.035);
    slab(honey, x, y1 + 0.165, 0.4, w + 0.5, 0.06, 0.46, 0.03);
    slab(honey, x, y0 - 0.05, 0.45, w + 0.46, 0.09, 0.62, 0.04);
    slab(butter, x, y0 - 0.002, 0.45, w + 0.5, 0.025, 0.66, 0.04);
    for (const s of sides) panel(cream, x + (s * w) / 6, mid, 0.33, 0.085, H, 0.1, 0.02);
    bar(cream, x, y1 - 0.42, 0.33, w, 0.055, 0.075);
    for (const s of sides) for (const y of [y0 + 0.03, y1 - 0.03]) bar(cream, x, y, 0.33, w, 0.07, 0.09);
    for (const s of sides) bar(cream, x + s * (w / 2 - 0.03), mid, 0.33, 0.07, H, 0.09);
    for (const k of [-1, 0, 1])
      for (const [a, b, c] of [
        [-0.2, 0.11, 0.035],
        [-0.1, 0.13, 0.014],
      ])
        bar(tone(0xd9f6ff, 1.1), x + (k * w) / 3 + a, y0 + 0.5 + b, 0.335, c, 0.42, 0.006, 0, 0, -0.55);
    // Scrolled brackets cut from the same board as the cap. Keep the
    // lower lights clear for the stream and the little bottles on the sill.
    for (const s of sides) {
      const end = x + s * (w / 2 + 0.04);
      const scroll = [
        [0, 0],
        [0.6, 0],
        [0.56, 0.083],
        [0.43, 0.11],
        [0.34, 0.19],
        [0.3, 0.27],
        [0.21, 0.275],
        [0.14, 0.34],
        [0.1, 0.5],
        [0, 0.53],
      ];
      const edge = scroll.map(([u, v]) => [end - s * u, y1 + 0.056 - v]);
      const outline = new T.Shape(edge.map(([u, v]) => new T.Vector2(u, v)));
      const bracket = new T.ExtrudeGeometry(outline, { depth: 0.072, bevelEnabled: false });
      bracket.setIndex(Array.from({ length: bracket.attributes.position.count }, (_, i) => i));
      put(bracket, umber, 0, 0, 0.484);
      cut(
        (X, Y) => mix(cedar, straw, 0.48 + 0.36 * sin(33 * Y + 4 * X)),
        scroll.map(([u, v]) => [end - s * u * 0.94, y1 + 0.056 - v * 0.91]),
        0.562,
      );
      const U = end - s * 0.156;
      oval(brass, U, y1 - 0.083, 0.563, 0.075, 0.075, 0.021);
      oval(teal, U, y1 - 0.083, 0.578, 0.048, 0.048, 0.015);
    }
    // Bench: painted drawers with rope pulls, one long quilted pad.
    const c0 = 5.49,
      W = 3.72;
    slab(umber, c0, 0.06, 0.95, W - 0.08, 0.12, 0.84, 0.03);
    bar(0x2c6f74, c0, 0.33, 0.92, W - 0.06, 0.46, 0.78);
    for (let i = 0; i < 4; i++) {
      const u = c0 + ((i - 1.5) * (W - 0.1)) / 4;
      panel(
        (X, Y, Z) => tone(mix(0x3f8f8f, 0x63b0a4, 0.5 + 0.5 * sin(Y * 48 + sin(X * 3))), 1),
        u,
        0.325,
        1.33,
        (W - 0.1) / 4 - 0.05,
        0.37,
        0.07,
        0.03,
      );
      panel(
        (X, Y) => mix(umber, cedar, 0.55 + 0.31 * sin(Y * 56 + 1.7 * sin(X * 6))),
        u,
        0.325,
        1.372,
        (W - 0.1) / 4 - 0.16,
        0.26,
        0.012,
        0.02,
      );
      line(
        straw,
        0.02,
        [
          [u - 0.1, 0.37, 1.375],
          [u - 0.06, 0.31, 1.42],
          [u, 0.29, 1.43],
          [u + 0.06, 0.31, 1.42],
          [u + 0.1, 0.37, 1.375],
        ],
        10,
        6,
      );
      for (const s of sides) oval(brass, u + s * 0.1, 0.375, 1.385, 0.03, 0.03, 0.02);
    }
    slab(
      (X, Y, Z) => mix(cedar, honey, 0.55 + 0.45 * sin(Z * 55 + 1.6 * sin(X * 2.4))),
      c0,
      0.575,
      0.96,
      W,
      0.07,
      0.92,
      0.04,
    );
    finish("Window seat • rope-pull drawers and casing");

    const quilt = (X, Y, Z, i, lx, ly, lz) =>
      mix(0xd9553a, 0xf07b4e, 0.5 + 0.28 * sin(lx * 14.3) * sin(lz * 14) + 0.3 * ly);
    for (let i = 0; i < 3; i++) {
      const u = 4.2 + i * 1.2;
      slab(quilt, u, 0.69, 0.97, 1.19, 0.17, 0.8, 0.13);
      for (const q of [0.625, 0.755])
        for (const s of [1])
          line(
            butter,
            0.013,
            [
              [u - 0.58, q, 1.3],
              [u - 0.5, q, 1.366],
              [u, q, 1.372],
              [u + 0.5, q, 1.366],
              [u + 0.58, q, 1.3],
            ],
            12,
            5,
          );
      for (const s of sides)
        for (const t of sides) oval(butter, u + s * 0.28, 0.778, 0.97 + t * 0.18, 0.032, 0.014, 0.032);
    }
    // Pillows: a gull on navy, a knotted cream one, a round in sea green.
    const pillow = (c, w, h) => {
      const v = [],
        f = [],
        N = 26;
      for (const s of sides)
        for (let j = 0; j <= N; j++)
          for (let i = 0; i <= N; i++) {
            const a = (2 * i) / N - 1,
              b = (2 * j) / N - 1,
              k = (1 - a ** 4) * (1 - b ** 4),
              pinch = 1 - 0.09 * (1 - abs(a) ** 2) * abs(b) ** 3 - 0.09 * (1 - abs(b) ** 2) * abs(a) ** 3,
              q = v.length / 3;
            v.push(((a * w) / 2) * pinch, ((b * h) / 2) * pinch, s * 0.1 * k ** 0.55);
            if (i && j)
              f.push(
                ...(s > 0
                  ? [q - N - 2, q - N - 1, q, q, q - 1, q - N - 2]
                  : [q - N - 2, q, q - N - 1, q, q - N - 2, q - 1]),
              );
          }
      put(geo(v, f), c);
    };
    at(
      3.98,
      0.97,
      0.79,
      0.5,
      () => {
        pillow(navy, 0.5, 0.5);
        at(0, -0.05, 0.104, 0, () => motif(0.004, 1), 0.37);
      },
      1,
      -0.42,
    );
    at(
      4.4,
      0.93,
      0.82,
      -0.1,
      () =>
        pillow((X, Y, Z, i, lx) => paint(abs(((lx * 9 + 9.5) % 1) - 0.5) < 0.17 ? gold : cream), 0.44, 0.4),
      1,
      -0.55,
    );
    at(
      6.98,
      0.95,
      0.77,
      -0.42,
      () =>
        pillow(
          (X, Y, Z, i, lx, ly) => mix(teal, foam, 0.5 + 0.5 * sin(ly * 40 + 2 * sin(lx * 18))),
          0.48,
          0.46,
        ),
      1,
      -0.42,
    );
    // Patchwork thrown over the edge of the seat.
    const patches = [cream, coral, teal, gold, sky, navy, 0xb7d56a, red];
    const drape = (u, v) => {
      const X = 5.62 + (u - 0.5) * 0.78 + 0.05 * sin(v * 5),
        l = v * 1.28,
        fold = 0.018 * sin(u * 19 + v * 3);
      if (l < 0.42) return [X, 0.21 + l + 0.02 * sin(u * 9), 1.425 + fold + 0.02 * (1 - l)];
      const t = l - 0.42;
      if (t < 0.24) {
        const a = (t / 0.24) * half;
        return [X, 0.63 + 0.17 * sin(a) + fold * 0.4, 1.29 + 0.135 * cos(a) + fold * cos(a)];
      }
      return [X, 0.8 + 0.4 * abs(fold), 1.29 - (t - 0.24) * 0.86];
    };
    sheet(butter, 24, 32, drape);
    // Each patch is its own crisp square with a contrasting middle.
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 9; j++) {
        const c = patches[(i * 3 + j * 5) % 8],
          c2 = patches[(i * 3 + j * 5 + 3) % 8];
        for (const [k, dye, o] of [[0.44, c, 0.006], ...((i + j) % 2 ? [[0.22, c2, 0.011]] : [])])
          sheet(dye, 4, 4, (u, v) => {
            let [a, b] = [(u - 0.5) * 2 * k, (v - 0.5) * 2 * k];
            if (dye === c2) [a, b] = [a + b, b - a];
            const P = drape(0.02 + (0.96 * (i + 0.5 + a)) / 6, 0.015 + (0.97 * (j + 0.5 + b)) / 9),
              over = ease(j + 0.5 + b, 2.6, 4.6);
            return [P[0], P[1] + o * over, P[2] + o * (1 - over)];
          });
      }
    // Reading matter, a letter, a dish of crumbs.
    at(6.2, 0.79, 1.02, -0.3, () => {
      slab(red, 0, 0.012, 0, 0.44, 0.02, 0.32, 0.02);
      for (const s of sides)
        sheet(
          (X, Y, Z, i) => tone(cream, i % 2 ? 0.97 : 1),
          6,
          1,
          (u, v) => {
            const t = s > 0 ? u : 1 - u;
            return [s * t * 0.205, 0.028 + 0.035 * sin(PI * t ** 0.6), (0.5 - v) * 0.29];
          },
        );
      for (const s of sides)
        for (let i = 0; i < 5; i++) bar(steel, s * 0.11, 0.062, -0.1 + i * 0.045, 0.13, 0.002, 0.008);
      sheet(red, 1, 4, (u, v) => [(u - 0.5) * 0.022, 0.06 - 0.05 * ease(v, 0.8, 1), 0.1 + v * 0.12]);
    });
    finish("Window seat • quilted pads, pillows and patchwork");

    // Sill row: glass net floats and sprouting cuttings.
    const float = (u, c, r) => {
      oval((X, Y, Z, i, lx, ly) => mix(c, foam, ease(ly, -0.2, 1)), u, y0 + 0.01 + r, 0.6, r, r, r);
      for (let k = 0; k < 3; k++)
        at(u, y0 + 0.01 + r, 0.6, (k * PI) / 3, () =>
          put(new T.TorusGeometry(r * 1.02, 0.007, 4, 18), straw),
        );
      put(new T.TorusGeometry(r * 1.02, 0.007, 4, 18), straw, u, y0 + 0.01 + r, 0.6, 1, 1, 1, 0, half);
    };
    float(4.24, 0x1f8a80, 0.105);
    float(4.45, 0x2f66b0, 0.075);
    float(6.72, 0x2d9a63, 0.09);
    for (const [u, c] of [
      [4.95, coral],
      [5.26, cream],
      [6.4, 0x4f93b8],
    ]) {
      turned(
        c,
        u,
        y0 + 0.01,
        0.6,
        [
          [0.05, 0],
          [0.072, 0.01],
          [0.085, 0.12],
          [0.095, 0.125],
          [0.095, 0.15],
          [0.075, 0.15],
          [0.07, 0.13],
        ],
        12,
      );
      drum(plum, u, y0 + 0.14, 0.6, 0.072, 0.01);
      for (let i = 0; i < 7; i++)
        leaf(
          pick([leafy, lime, fern]),
          u,
          y0 + 0.14,
          0.6,
          i * 2.4,
          range(0.09, 0.15),
          range(0.05, 0.17),
          0.04,
          0.035,
        );
    }
    // Storm lanterns on forged brackets either side of the glass.
    for (const u of [3.77, 7.3]) {
      line(
        iron,
        0.018,
        [
          [u, 2.42, 0.5],
          [u, 2.5, 0.62],
          [u, 2.46, 0.74],
          [u, 2.36, 0.74],
        ],
        8,
      );
      lantern(u, 1.86, 0.74, 0.95);
    }
    // Herbs drying from the head of the casing.
    for (const [u, c] of [
      [4.32, 0x9c79c4],
      [4.62, moss],
      [6.62, 0xe3b04a],
      [6.88, 0x9c79c4],
    ]) {
      line(
        straw,
        0.008,
        [
          [u, 2.5, 0.62],
          [u, 2.38, 0.64],
        ],
        2,
        4,
      );
      drum(red, u, 2.375, 0.64, 0.026, 0.03, 0.03, 8);
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4,
          r = 0.035 + 0.035 * random(),
          l = range(0.18, 0.27);
        line(
          fern,
          0.005,
          [
            [u, 2.37, 0.64],
            [u + r * 0.6 * cos(a), 2.37 - l * 0.5, 0.64 + r * 0.6 * sin(a)],
            [u + r * cos(a), 2.37 - l, 0.64 + r * sin(a)],
          ],
          3,
          3,
        );
        oval(c, u + r * cos(a), 2.37 - l, 0.64 + r * sin(a), 0.018, 0.045, 0.018);
      }
    }
    finish("Sill • net floats, cuttings and drying herbs");
  }

  // ---- Wet-weather nook. Its two cells are cut off, so dress them freely. ----
  function nook() {
    log([7.85, 2.12, -0.47], [9.42, 2.12, -0.47], 0.045, { sides: 9, light: umber, dark: plum });
    const peg = (x) => {
      drum(honey, x, 2.12, -0.38, 0.022, 0.16, 0.022, 8, half);
      oval(honey, x, 2.125, -0.3, 0.034, 0.034, 0.022);
    };
    [8.1, 8.72, 9.16].forEach(peg);
    // Oilskin coat and sou'wester.
    at(8.1, 0, -0.33, 0, () => {
      sheet(
        (x, y, z, i, lx, ly) => tone(0xffc62e, 0.8 + 0.22 * cos(lx * 34 + 1.2) + 0.1 * ly * 0.3),
        20,
        9,
        (u, v) => {
          const a = (u - 0.5) * 2,
            w = 0.17 + 0.19 * (1 - v) ** 0.8;
          return [
            a * w,
            0.98 + 1.08 * v,
            0.1 * sqrt(max(0, 1 - a * a * 0.8)) + 0.025 * cos(a * 12) * (1 - v),
          ];
        },
      );
      for (const s of sides)
        sheet(
          (x, y, z, i) => tone(0xffc62e, 0.72 + 0.1 * (i % 7)),
          6,
          6,
          (u, v) => {
            const a = (u - 0.5) * 2;
            return [
              s * (0.17 + 0.15 * (1 - v)) + a * 0.07,
              1.32 + 0.64 * v,
              0.06 + 0.07 * sqrt(1 - a * a * 0.9),
            ];
          },
        );
      line(
        0xb87a12,
        0.009,
        [
          [0, 1.02, 0.13],
          [0, 1.5, 0.125],
          [0, 1.95, 0.11],
        ],
        5,
        4,
      );
      for (let i = 0; i < 4; i++) oval(navy, 0.035, 1.2 + i * 0.19, 0.135, 0.021, 0.021, 0.012);
      turned(
        (x, y, z, i, lx, ly) => tone(0xffc62e, 0.75 + ly * 1.5),
        0,
        2.06,
        0.1,
        [
          [0.27, -0.02],
          [0.25, 0.02],
          [0.15, 0.06],
          [0.14, 0.15],
          [0.08, 0.21],
          [0.001, 0.22],
        ],
        16,
      );
    });
    // Umbrella, furled; and a mail satchel for the flock.
    at(8.72, 0, -0.3, 0, () => {
      turned(
        (x, y, z, i) => tone(red, i % 11 < 5 ? 1 : 0.8),
        0,
        1.02,
        0,
        [
          [0.012, 0],
          [0.05, 0.14],
          [0.085, 0.5],
          [0.075, 0.74],
          [0.03, 0.82],
        ],
        10,
      );
      line(
        umber,
        0.016,
        [
          [0, 1.8, 0],
          [0, 2.05, 0],
          [0.04, 2.13, 0],
          [0.09, 2.08, 0],
        ],
        8,
      );
      bar(gold, 0, 1.55, 0, 0.17, 0.035, 0.17);
    });
    at(9.16, 0, -0.28, 0, () => {
      line(
        umber,
        0.017,
        [
          [-0.16, 1.62, 0],
          [-0.1, 1.95, 0],
          [0, 2.14, 0],
          [0.1, 1.95, 0],
          [0.16, 1.62, 0],
        ],
        12,
      );
      panel(russet, 0, 1.48, 0, 0.42, 0.33, 0.14, 0.07);
      panel(cedar, 0, 1.545, 0.07, 0.43, 0.2, 0.05, 0.08);
      panel(brass, 0, 1.46, 0.1, 0.06, 0.07, 0.02, 0.01);
      for (const [x, r] of [
        [-0.08, 0.2],
        [0.07, -0.12],
      ])
        panel(cream, x, 1.66, -0.01, 0.2, 0.15, 0.012, 0.01, r);
    });
    // Boots on a slatted tray.
    for (let i = 0; i < 5; i++) slab(honey, 8.05, 0.05, 0.02 + (i - 2) * 0.1, 0.78, 0.03, 0.07, 0.02);
    for (const [x, a] of [
      [7.88, 0.12],
      [8.13, -0.16],
    ])
      at(x, 0.065, 0.02, a, () => {
        const c = 0x2f8f86;
        turned(
          (X, Y, Z, i, lx, ly) => tone(c, 0.72 + ly * 0.6),
          0,
          0.04,
          -0.05,
          [
            [0.075, 0],
            [0.08, 0.1],
            [0.085, 0.3],
            [0.1, 0.4],
            [0.085, 0.4],
            [0.07, 0.36],
          ],
          12,
        );
        oval(c, 0, 0.07, 0.06, 0.078, 0.072, 0.15);
        slab(cream, 0, 0.015, 0.03, 0.17, 0.035, 0.33, 0.08);
        drum(cream, 0, 0.42, -0.05, 0.102, 0.025, 0.102, 12);
      });
    // Two rods in the corner and a landing net.
    for (const [x, z, t] of [
      [9.2, -0.2, 0.1],
      [9.38, -0.1, 0.02],
    ]) {
      line(
        umber,
        0.018,
        [
          [x, 0.02, z + 0.3],
          [x + t * 0.4, 1.2, z + 0.05],
          [x + t, 2.45, z - 0.18],
        ],
        8,
        6,
      );
      line(
        brass,
        0.024,
        [
          [x, 0.1, z + 0.285],
          [x + 0.01, 0.42, z + 0.22],
        ],
        3,
        7,
      );
      drum(iron, x - 0.03, 0.5, z + 0.2, 0.055, 0.05, 0.055, 12, half);
    }
    finish("Wet-weather nook • oilskin, satchel and rods");

    // The solid row in front: a crate of fish on ice, and a fern in a churn.
    at(7.99, 0, 2, 0.07, () => {
      for (const s of sides) for (const t of sides) bar(umber, s * 0.37, 0.24, t * 0.3, 0.07, 0.48, 0.07);
      for (const y of [0.12, 0.27, 0.42]) {
        for (const s of sides) {
          slab(pick([honey, cedar, 0xdb9850]), 0, y, s * 0.335, 0.86, 0.12, 0.035, 0.015);
          slab(pick([honey, cedar]), s * 0.41, y, 0, 0.035, 0.12, 0.66, 0.015);
        }
      }
      for (const s of sides) {
        const x = s * 0.3;
        bar(brass, x, 0.27, 0.356, 0.03, 0.44, 0.012);
      }
      bar(0x7fb6c8, 0, 0.32, 0, 0.78, 0.1, 0.6);
      for (let i = 0; i < 46; i++)
        slab(
          pick([0xdff6fb, 0xb8e4f0, white, 0x9ed6e8]),
          range(-0.35, 0.35),
          range(0.37, 0.42),
          range(-0.27, 0.27),
          range(0.07, 0.12),
          range(0.05, 0.08),
          range(0.07, 0.11),
          0.015,
          random() * 3,
          random(),
          random(),
        );
      const fish = (x, z, a, c, k) =>
        at(
          x,
          0.47,
          z,
          a,
          () => {
            oval(
              (X, Y, Z, i, lx, ly) => mix(0xe9f3f2, c, ease(ly, -0.1, 0.5)),
              0,
              0,
              0,
              0.25,
              0.06,
              0.085,
              0,
              0.5,
            );
            cut(
              tone(c, 0.9),
              [
                [-0.21, 0],
                [-0.35, 0.1],
                [-0.31, 0],
                [-0.35, -0.1],
              ],
              0,
            );
            sheet(tone(c, 0.9), 2, 1, (u, v) => [-0.21 - 0.15 * v, 0.02, (u - 0.5) * (0.03 + 0.2 * v)]);
            oval(ink, 0.18, 0.035, 0.055, 0.014, 0.014, 0.012);
            oval(gold, 0.175, 0.033, 0.05, 0.021, 0.021, 0.01);
            line(
              tone(c, 0.6),
              0.008,
              [
                [0.1, 0.058, -0.02],
                [0.075, 0.052, 0.035],
                [0.1, 0.03, 0.07],
              ],
              5,
              4,
            );
            for (let i = 0; i < 4; i++)
              oval(white, 0.02 - i * 0.055, 0.051 - i * 0.002, 0.035 + 0.008 * (i % 2), 0.014, 0.008, 0.01);
          },
          k,
        );
      fish(-0.02, -0.13, 0.2, 0x3f78b8, 1);
      fish(0.04, 0.06, -0.12, 0x4b9aa8, 1.05);
      fish(-0.03, 0.21, 0.08, 0x3f78b8, 0.9);
      fish(0.12, -0.02, 2.9, 0x5a6fb5, 0.8);
    });
    at(9, 0, 2.02, 0, () => {
      turned(
        (X, Y, Z, i, lx, ly) => mix(0x3d7d8f, 0x9fd4d2, ly * 1.5 + 0.2 * sin(lx * 20)),
        0,
        0,
        0,
        [
          [0.24, 0],
          [0.27, 0.03],
          [0.28, 0.34],
          [0.25, 0.44],
          [0.2, 0.5],
          [0.21, 0.56],
          [0.25, 0.59],
          [0.24, 0.61],
          [0.19, 0.59],
        ],
        20,
      );
      for (const y of [0.1, 0.36])
        put(new T.TorusGeometry(0.283, 0.018, 6, 24), brass, 0, y, 0, 1, 1, 1, 0, half);
      for (const s of sides)
        line(
          iron,
          0.018,
          [
            [s * 0.27, 0.38, 0],
            [s * 0.35, 0.43, 0],
            [s * 0.34, 0.51, 0],
            [s * 0.23, 0.52, 0],
          ],
          8,
        );
      drum(plum, 0, 0.57, 0, 0.19, 0.02);
      fernery(0, 0.57, 0, 0.56, 13);
    });
    finish("Catch of the day and a churn of ferns");
  }

  // ---- Table: one slice of an old river cypress, and two stump stools. ----
  function slice(x, y, z, rx, rz, h, seed, o = {}) {
    const K = 48,
      edge = (a) => 1 + 0.05 * sin(3 * a + seed) + 0.035 * sin(5 * a - seed) + 0.02 * sin(11 * a + seed * 2);
    const v = [],
      f = [],
      ns = [],
      C = [],
      rows = o.fine ? table12 : sawn,
      last = rows.length - 1;
    rows.forEach(([r, dye], i) => {
      for (let j = 0; j <= K; j++) {
        const a = (tau * j) / K,
          e = edge(a) * r * (1 + 0.1 * r * (1 - r) * sin(2 * a + 7 * r + seed)),
          k = v.length / 3;
        v.push(rx * e * sin(a), h - (i === last ? 0.018 : 0), rz * e * cos(a));
        ns.push(0, 1, 0);
        const crack = exp(-(((a - 2.1 - (seed % 1)) * 16) ** 2)) * ease(r, 0.15, 0.8);
        C.push(tone(dye, 1 - 0.5 * crack));
        if (i && j) f.push(k - K - 2, k - K - 1, k, k, k - 1, k - K - 2);
      }
    });
    put(geo(v, f, ns), (X, Y, Z, i) => C[i], x, y, z);
    sheet(
      (X, Y, Z, i) =>
        tone(mix(umber, plum, 0.5 + 0.5 * sin(i * 2.7)), 0.8 + 0.3 * (floor(i / (K * 2 + 1)) / 4)),
      K * 2,
      4,
      (u, t) => {
        const a = u * tau,
          e = edge(a) * (1 - 0.1 * (1 - t) ** 2 + 0.012 * sin(a * 31 + t * 3));
        return [x + rx * e * sin(a), y + (h - 0.018) * t, z + rz * e * cos(a)];
      },
    );
  }
  function table() {
    const X = 2.33,
      Z = 4.5,
      top = 0.74;
    // Root-flared pedestal.
    sheet(
      (x, y, z, i) => mix(plum, umber, 0.5 + 0.4 * sin(i * 1.9) + 0.3 * y),
      40,
      8,
      (u, v) => {
        const a = u * tau,
          flare = (1 - v) ** 2.2,
          r = 0.28 + flare * (0.2 + 0.13 * cos(5 * a + 0.4)) + 0.03 * sin(9 * a) + 0.05 * v;
        return [X + r * sin(a), v * 0.64 + 0.0, Z + r * 1.15 * cos(a)];
      },
    );
    slice(X, 0.6, Z, 0.74, 0.95, top - 0.6, 1.3, { fine: true });
    for (const [z, c, c2, s] of [
      [4.02, 0x2f6fae, 0x7cc4e6, 3.1],
      [4.98, 0xd9553a, 0xffa26a, 5.4],
    ]) {
      slice(3.21, 0.0, z, 0.235, 0.235, 0.37, s);
      turned(
        (x, y, Z2, i, lx, ly, lz) => mix(c, c2, 0.5 + 0.5 * cos(atan2(lx, lz) * 8)),
        3.21,
        0.37,
        z,
        [
          [0.2, 0],
          [0.235, 0.025],
          [0.235, 0.06],
          [0.18, 0.092],
          [0.05, 0.097],
          [0.001, 0.09],
        ],
        32,
      );
      oval(cream, 3.21, 0.465, z, 0.028, 0.012, 0.028);
    }
    finish("Cypress-slice table and stump stools");

    at(X, top + 0.003, Z, 0, () => {
      // Field journal, open at the cave.
      at(0.08, 0, 0.34, -0.2, () => {
        slab(teal, 0, 0.014, 0, 0.76, 0.028, 0.52, 0.03);
        for (const s of sides)
          sheet(cream, 8, 1, (u, v) => {
            const t = s > 0 ? u : 1 - u;
            return [s * t * 0.355, 0.032 + 0.04 * sin(PI * t ** 0.55), (0.5 - v) * 0.47];
          });
        const page = (s, z) => (lx, lz) => {
          const t = abs(lx) / 0.355;
          return [lx, 0.036 + 0.04 * sin(PI * t ** 0.55) + z, lz];
        };
        const L = page(-1, 0.002),
          blot = (c, cx, cz, rx, rz, h, N = 20, t0 = 0, t1 = tau) =>
            sheet(
              c,
              N,
              1,
              (u, v) => {
                const a = t0 + (t1 - t0) * u;
                return page(1, h)(cx + rx * v * cos(a), cz + rz * v * sin(a));
              },
              [0, 1, 0],
            );
        blot(0x35406e, -0.185, 0.02, 0.125, 0.165, 0.003, 20, PI, tau);
        blot(0x35406e, -0.185, 0.02, 0.125, 0.07, 0.003, 20, 0, PI);
        blot(0xffdf8a, -0.185, 0.025, 0.072, 0.1, 0.006, 16, PI, tau);
        blot(0xffdf8a, -0.185, 0.025, 0.072, 0.03, 0.006, 16, 0, PI);
        for (const [c, t] of [
          [red, 0],
          [blue, PI],
        ])
          sheet(
            c,
            10,
            1,
            (u, v) => {
              const a = t + u * 3.1,
                r = 0.012 + 0.04 * u;
              return page(1, 0.01)(
                -0.185 + (r + (v - 0.5) * 0.022) * cos(a),
                -0.012 + (r + (v - 0.5) * 0.022) * sin(a),
              );
            },
            [0, 1, 0],
          );
        for (let i = 0; i < 6; i++)
          sheet(
            steel,
            6,
            1,
            (u, v) =>
              page(1, 0.003)(
                0.06 + (i === 5 ? 0.12 : 0.23) * u,
                -0.15 + i * 0.055 + 0.006 * sin(u * 20 + i) + 0.009 * v,
              ),
            [0, 1, 0],
          );
        sheet(red, 1, 5, (u, v) => [0.01 + (u - 0.5) * 0.025, 0.04 - 0.03 * v * v, 0.2 + v * 0.13]);
        line(
          gold,
          0.013,
          [
            [0.2, 0.09, 0.17],
            [0.42, 0.06, 0.06],
          ],
          1,
          6,
        );
        oval(coral, 0.2, 0.09, 0.17, 0.016, 0.016, 0.016);
      });
      // Enamel mug, still steaming hot from the crane.
      at(-0.42, 0, 0.1, 0.4, () => {
        turned(
          (x, y, z, i, lx, ly) => paint(ly > 0.19 ? navy : 0x5fb2d8),
          0,
          0,
          0,
          [
            [0.09, 0],
            [0.105, 0.012],
            [0.108, 0.19],
            [0.114, 0.2],
            [0.1, 0.2],
            [0.096, 0.16],
          ],
          18,
        );
        drum(0x6b2f22, 0, 0.165, 0, 0.098, 0.008, 0.098, 18);
        line(
          0x5fb2d8,
          0.018,
          [
            [0.1, 0.16, 0],
            [0.175, 0.15, 0],
            [0.175, 0.06, 0],
            [0.1, 0.05, 0],
          ],
          10,
        );
        for (const [a, b] of [
          [0.4, 0.06],
          [2, 0.11],
          [4.1, 0.08],
        ])
          oval(white, 0.108 * sin(a), b, 0.108 * cos(a), 0.012, 0.012, 0.012);
      });
      // A plate of fish-shaped biscuits, one already bitten.
      at(-0.12, 0, -0.42, 0, () => {
        turned(
          white,
          0,
          0,
          0,
          [
            [0.001, 0.012],
            [0.13, 0.012],
            [0.22, 0.035],
            [0.235, 0.05],
            [0.225, 0.032],
            [0.13, 0],
          ],
          26,
        );
        put(new T.TorusGeometry(0.226, 0.008, 5, 28), blue, 0, 0.046, 0, 1, 1, 1, 0, half);
        for (let i = 0; i < 6; i++)
          at(
            [-0.09, 0.06, 0.0, 0.1, -0.05, 0.02][i],
            0.03 + 0.028 * floor(i / 2),
            [-0.06, -0.08, 0.07, 0.05, 0.03, -0.01][i],
            i * 1.9,
            () => {
              slab(
                (x, y, z, q) => mix(0xd98a3c, 0xf6bf6c, 0.5 + 0.3 * sin(q)),
                0,
                0,
                0,
                0.15,
                0.03,
                0.085,
                0.042,
              );
              sheet(
                0xd98a3c,
                1,
                1,
                (u, v) => [-0.065 - 0.055 * v, 0.008, (u - 0.5) * (0.03 + 0.08 * v)],
                [0, 1, 0],
              );
              oval(umber, 0.045, 0.017, 0.012, 0.008, 0.004, 0.008);
            },
          );
      });
      // Candle in a jam jar, and quills in an ink pot.
      at(0.43, 0, -0.28, 0, () => {
        turned(
          (x, y, z, i, lx, ly) => mix(0x8fc6c4, 0xd8f3ea, ly * 4),
          0,
          0,
          0,
          [
            [0.085, 0],
            [0.098, 0.02],
            [0.098, 0.13],
            [0.08, 0.15],
          ],
          16,
        );
        put(new T.TorusGeometry(0.086, 0.012, 6, 18), straw, 0, 0.145, 0, 1, 1, 1, 0, half);
        drum(cream, 0, 0.14, 0, 0.068, 0.02);
        oval(flame, 0, 0.215, 0, 0.028, 0.065, 0.028);
        oval(glow, 0, 0.2, 0.012, 0.016, 0.038, 0.018);
      });
      at(0.36, 0, -0.62, 0, () => {
        turned(
          night,
          0,
          0,
          0,
          [
            [0.06, 0],
            [0.075, 0.02],
            [0.07, 0.07],
            [0.035, 0.09],
            [0.045, 0.11],
            [0.03, 0.11],
          ],
          12,
        );
        at(0.05, 0.2, -0.03, 0.6, () => feather(white, 0, 0, 0, 0, 0.4), 1, half - 0.35, -0.35);
      });
    });
    finish("Tabletop • cave journal, mug and fish biscuits");
  }

  // ---- Stone birdbath in the south-east corner. Low, so it hides no one. ----
  function bath() {
    at(9.02, 0, 8.02, 0, () => {
      for (let i = 0; i < 7; i++)
        rock(cobble(), 0.23 * sin(i * 0.9), 0.09, 0.23 * cos(i * 0.9), 0.13, 0.1, 0.12, { green: 0.7 });
      for (let i = 0; i < 5; i++)
        rock(cobble(), 0.13 * sin(i * 1.26), 0.25, 0.13 * cos(i * 1.26), 0.12, 0.1, 0.11, { green: 0.3 });
      turned(
        (x, y, z, i, lx, ly) => mix(0x757f91, 0xb9bdbb, ly * 4 + 0.3 * sin(lx * 30)),
        0,
        0.33,
        0,
        [
          [0.16, 0],
          [0.33, 0.05],
          [0.43, 0.16],
          [0.43, 0.2],
          [0.385, 0.2],
          [0.35, 0.13],
        ],
        28,
      );
      sheet(
        (x, y, z, i, lx, ly, lz) =>
          mix(0x2a88a8, 0xa6f0ee, 0.45 + 0.45 * sin(24 * hypot(lx - 0.1, lz + 0.08))),
        28,
        7,
        (u, v) => [0.378 * v * sin(u * tau), 0.5, -0.378 * v * cos(u * tau)],
        [0, 1, 0],
      );
      for (const [x, z, r] of [
        [-0.16, 0.1, 0.07],
        [0.12, 0.18, 0.05],
      ])
        sheet(
          leafy,
          14,
          1,
          (u, v) => [x + r * v * sin(0.3 + u * 5.7), 0.508, z - r * v * cos(0.3 + u * 5.7)],
          [0, 1, 0],
        );
      // Driftwood perch across the rim, moss at one end.
      line(
        (x, y, z) => mix(0xb9a38c, 0xe5d6bd, 0.5 + 0.5 * sin(x * 40 + y * 30)),
        0.03,
        [
          [-0.42, 0.55, -0.28],
          [-0.15, 0.62, -0.2],
          [0.1, 0.6, -0.26],
          [0.36, 0.74, -0.22],
        ],
        12,
        7,
      );
      line(
        0xcab59a,
        0.018,
        [
          [0.08, 0.6, -0.26],
          [0.16, 0.72, -0.33],
          [0.17, 0.84, -0.32],
        ],
        5,
        6,
      );
      oval(moss, -0.36, 0.575, -0.265, 0.07, 0.03, 0.05);
      feather(white, 0.03, 0.507, 0.02, 0.8, 0.17);
    });
    fernery(9.2, 0.02, 7.55, 0.3, 8);
    toadstool(8.72, 0.0, 8.3, 0.3, coral);
    toadstool(8.64, 0, 8.18, 0.2, coral);
    finish("Birdbath • river stone and driftwood");
  }

  // ---- The woods outside: a mossy shelf, and a stream below the glass. ----
  const wash = (x, z) =>
    0.5 * sin(1.7 * x + z) * cos(1.9 * z - 0.6 * x) + 0.3 * sin(4.1 * x - 2.3 * z) + 0.2 * sin(7 * z + 5 * x);
  const brook = (z) => glass.x + 0.25 + 0.42 * sin(z * 1.25 + 0.4) + (z > -1 ? 0 : (z + 1) * 0.05);
  // Shelves carried out under the big trees, the woodpile and the block.
  const grove = [
    [-2.5, -1.7, 1.25],
    [0.4, -3, 1.4],
    [2.7, -4.3, 1.3],
    [9.9, -4.1, 1.4],
    [12.3, -2.5, 1.25],
    [5.9, -5.7, 1.5],
  ];
  const knoll = (x, z) =>
    [...grove.map((a) => [...a.slice(0, 2), 2.6, 1.9]), [11.1, 4.6, 1.7, 2.5], [-2.2, 2.4, 1.2, 1.6]].reduce(
      (k, [u, v, h, r]) => max(k, h * exp(-((((x - u) ** 2 + (z - v) ** 2) / (r * r)) ** 1.5))),
      0,
    );
  function relief(x, z) {
    let y = -0.2 + 0.06 * wash(x, z);
    const rise = ease(-z, 0.75, 3.5);
    y += 2.15 * rise + 0.2 * wash(x * 0.8, z * 0.9) * rise;
    const d = abs(x - brook(z));
    if (z < 0) y -= (0.34 + 0.1 * rise) * exp(-((d / 0.52) ** 4));
    // Fall away into the dark at an irregular shoreline.
    const out = max(-1.0 - x, x - 10, z - 9.1, (-4.6 - z) * 0.8),
      shore = 1.55 + 0.4 * wash(x * 0.7, z * 0.7);
    y -= 2.4 * ease(out - knoll(x, z), shore - 0.7, shore + 0.9);
    return y;
  }
  function woods() {
    const EARTH = 0x151a20;
    const step = 0.2,
      x0 = -6.6,
      x1 = 15.2,
      z0 = -8.8,
      z1 = 13.8;
    const rim = (x, z) => ease(max(-1.0 - x, x - 10, z - 9.1, (-4.6 - z) * 0.8) - knoll(x, z), 0.75, 1.9);
    const pick2 = (w) => (w > 0 ? 0xb9cf55 : 0x1f5247);
    const soil = (x, z) => {
      const w = wash(x, z),
        g = sin(9 * x + 5 * z) * cos(8 * z - 5 * x);
      let c = mix(0x37693a, 0x86b445, 0.48 + 0.45 * w + 0.12 * g);
      c = mix(c, 0x7d5a38, ease(w - 0.3 * g, 0.38, 0.7) * 0.7);
      if (z < 0) c = mix(c, 0x565a62, exp(-(((abs(x - brook(z)) - 0.5) / 0.2) ** 2)) * 0.8);
      if (z < -0.4) c = mix(c, pick2(w), 0.55 * ease(sin(5.3 * x + 2 * z) + sin(4.4 * z - 3 * x), 0.1, 0.9));
      const path = exp(-(((x - gate - 0.25 * sin((z - 9) * 1.2)) / 0.62) ** 4)) * ease(z, 8.6, 9.2);
      c = mix(c, 0xa07a4b, path * 0.75);
      const wall = min(max(-1.0 - x, x - 10, z - 8.95, -z), 2);
      c = c.multiplyScalar(1 - 0.45 * exp(-max(0, wall) * 5));
      return mix(mix(c, 0x4d3a2c, ease(rim(x, z), 0.12, 0.4)), EARTH, ease(rim(x, z), 0.3, 0.8));
    };
    for (let a = x0; a < x1; a += 4.4)
      for (let b = z0; b < z1; b += 4.8) {
        const v = [],
          f = [],
          tint = [],
          fade = [],
          ids = new Map();
        const get = (i, j) => {
          const key = i + 999 * j;
          if (!ids.has(key)) {
            const I = i + round((a - x0) / step),
              J = j + round((b - z0) / step),
              x = a + i * step + 0.05 * sin(I * 5 + J * 3),
              z = b + j * step + 0.05 * cos(I * 7 - J * 2);
            ids.set(key, v.length / 3);
            v.push(x, relief(x, z), z);
            tint.push(soil(x, z));
            fade.push(rim(x, z));
          }
          return ids.get(key);
        };
        // Trim each triangle on the shoreline so the shelf ends in a clean curve.
        const clip = (...t) => {
          const out = [];
          t.forEach((k, i) => {
            const l = t[(i + 1) % 3],
              A = 0.82 - fade[k],
              B = 0.82 - fade[l];
            if (A >= 0) out.push(k);
            if (A >= 0 !== B >= 0) {
              const e = A / (A - B),
                w = v.length / 3;
              for (let q = 0; q < 3; q++) v.push(v[3 * k + q] + e * (v[3 * l + q] - v[3 * k + q]));
              tint.push(mix(tint[k], tint[l], e));
              fade.push(0.82);
              out.push(w);
            }
          });
          for (let i = 2; i < out.length; i++) f.push(out[0], out[i - 1], out[i]);
        };
        for (let i = 0; i < 22; i++)
          for (let j = 0; j < 24; j++) {
            const x = a + (i + 0.5) * step,
              z = b + (j + 0.5) * step;
            if (x > -0.6 && x < 9.6 && z > (x < 7.3 ? 0.45 : -0.55) && z < 8.6) continue;
            const [q, r, s, t] = [get(i, j + 1), get(i + 1, j + 1), get(i + 1, j), get(i, j)];
            clip(q, r, s);
            clip(q, s, t);
          }
        if (f.length) {
          const g = geo(v, f);
          raw = true;
          put(g, (x, y, z, i) => tint[i]);
          raw = false;
          finish("Mossy ground");
        }
      }
    // Falling water in three pitches, brushed with foam.
    const fall = [];
    for (let i = 0; i <= 40; i++) fall.push(-0.62 - (4.1 * i) / 40);
    sheet(
      (x, y, z, i) => {
        const u = i % 27,
          j = floor(i / 27),
          s =
            sin(u * 1.9 + 1.5 * sin(j * 0.33 + u * 0.4)) +
            0.7 * sin(u * 4.3 - j * 0.4) +
            0.5 * sin(j * 0.9 + u);
        return !u || u === 26 || s > 1.15 ? tone(0xf1fffb, 1.05) : mix(0x1a7596, 0x7fdce0, 0.42 + 0.34 * s);
      },
      26,
      40,
      (u, v, i, j) => {
        const z = fall[j],
          terrace =
            1.95 * ease(-z, 1.05, 1.45) * 0.42 +
            1.95 * ease(-z, 2.0, 2.4) * 0.33 +
            1.95 * ease(-z, 3.1, 3.5) * 0.3;
        return [
          brook(z) + (u - 0.5) * (0.92 - 0.1 * v + 0.1 * sin(j * 0.8) * abs(u - 0.5)),
          -0.33 + terrace + 0.025 * sin(u * 14 + j) + 0.16 * ease(v, 0, 0.2),
          z,
        ];
      },
    );
    for (const [z, y] of [
      [-1.0, -0.13],
      [-1.95, 0.66],
      [-3.02, 1.28],
    ])
      for (let i = 0; i < 16; i++) {
        const r = range(0.025, 0.085);
        oval(
          tone(white, 1.05),
          brook(z) + range(-0.42, 0.42),
          y + range(-0.03, 0.02),
          z + range(-0.03, 0.22),
          r,
          r * 0.6,
          r * 0.85,
        );
      }
    // Boulders shoulder the brook; ferns lean over it.
    for (let i = 0; i < 9; i++)
      for (const s of sides) {
        const z = -0.75 - i * 0.42,
          x = brook(z) + s * range(0.55, 0.74),
          r = range(0.13, 0.27);
        rock(cobble(), x, relief(x, z) + 0.05, z, r, r * 0.75, r * 0.9, { green: 0.8, turn: random() * 3 });
      }
    for (const [x, z, s] of [
      [4.4, -0.55, 0.62],
      [4.9, -1.5, 0.6],
      [6.75, -0.6, 0.66],
      [7.0, -1.6, 0.7],
      [4.2, -2.2, 0.8],
      [6.7, -2.6, 0.75],
      [5, -2.7, 0.55],
      [7.6, -2.3, 0.7],
      [4.05, -1.1, 0.7],
      [4.5, -0.95, 0.5],
      [7.35, -0.8, 0.6],
      [6.95, -1.15, 0.5],
      [4.6, -1.95, 0.6],
      [7.2, -2.1, 0.6],
      [3.9, -0.55, 0.55],
      [7.7, -0.5, 0.5],
    ])
      fernery(x, relief(x, z), z, s, 10);
    // Small blooms on the bank, and drifts of moss at the falls.
    for (let i = 0; i < 34; i++) {
      const s = i % 2 ? 1 : -1,
        z = range(-2.6, -0.4),
        x = brook(z) + s * range(0.75, 1.9),
        y = relief(x, z),
        c = pick([white, white, 0xffd76a, 0xf59ac0]);
      line(
        fern,
        0.008,
        [
          [x, y, z],
          [x, y + 0.1, z + 0.01],
        ],
        1,
        3,
      );
      for (let k = 0; k < 5; k++)
        oval(c, x + 0.032 * sin(k * 1.257), y + 0.12, z + 0.03 * cos(k * 1.257), 0.024, 0.012, 0.024);
      oval(gold, x, y + 0.13, z, 0.016, 0.012, 0.016);
    }
    finish("Brook below the window");

    // West wall: rain barrel, foxgloves, mushrooms.
    at(-1.62, relief(-1.62, 2.1), 2.1, 0, () => {
      const K = 16;
      for (let i = 0; i < K; i++)
        at(0, 0, 0, (i * tau) / K, () => {
          const c = tone(pick([russet, cedar, 0xb5663a]), range(0.88, 1.1));
          sheet(c, 1, 6, (u, v) => {
            const r = 0.33 + 0.07 * sin(PI * v),
              a = (((u - 0.5) * tau) / K) * 0.94;
            return [r * sin(a), 0.86 * v, r * cos(a)];
          });
        });
      for (const [y, r] of [
        [0.1, 0.364],
        [0.44, 0.405],
        [0.76, 0.364],
      ])
        put(new T.TorusGeometry(r, 0.02, 6, 28), iron, 0, y, 0, 1, 1, 1.6, 0, half);
      sheet(
        (x, y, z, i, lx, ly, lz) => mix(0x1f6f8f, 0x9be6ea, 0.4 + 0.4 * sin(28 * hypot(lx, lz - 0.05))),
        24,
        5,
        (u, v) => [0.33 * v * sin(u * tau), 0.8, -0.33 * v * cos(u * tau)],
        [0, 1, 0],
      );
    });
    const spire = (x, z, h, c) =>
      at(x, relief(x, z), z, random() * 6, () => {
        line(
          fern,
          0.014,
          [
            [0, 0, 0],
            [0.02, h * 0.6, 0],
            [0, h, 0.03],
          ],
          5,
          5,
        );
        for (let i = 0; i < 7; i++) leaf(pick([fern, leafy]), 0, 0.02, 0, i * 2.4, 0.26, 0.05, 0.09, 0.06);
        for (let i = 0; i < 15; i++) {
          const t = i / 15,
            y = h * (0.38 + 0.62 * t),
            a = i * 2.1,
            r = 0.05 * (1 - 0.6 * t);
          oval(
            mix(c, 0xffd9ea, 0.3 * random()),
            r * 1.4 * cos(a),
            y,
            r * 1.4 * sin(a),
            0.04 * (1.1 - 0.7 * t),
            0.05 * (1.1 - 0.6 * t),
            0.04 * (1.1 - 0.7 * t),
          );
        }
      });
    for (const [x, z, h] of [
      [-1.45, 3.4, 0.8],
      [-1.75, 3.6, 0.95],
      [-1.42, 3.85, 0.66],
      [10.55, 1.1, 0.8],
      [10.8, 0.75, 1.0],
      [5.9, 9.55, 0.42],
      [6.25, 9.7, 0.5],
      [0.6, 9.6, 0.46],
    ])
      spire(x, z, h, pick([0xc65aa0, 0xe07bb4, 0x9b63c9]));
    for (const [x, z, s] of [
      [-1.5, 4.9, 0.62],
      [-1.95, 6.0, 0.72],
      [-1.45, 7.5, 0.6],
      [-1.6, 0.9, 0.7],
      [-1.3, 9.2, 0.62],
      [1.25, 9.55, 0.5],
      [2, 9.4, 0.36],
      [5.2, 9.45, 0.4],
      [7.4, 9.6, 0.55],
      [8.8, 9.45, 0.5],
      [10.6, 8.6, 0.7],
      [10.7, 7.3, 0.55],
      [10.75, 2.1, 0.66],
      [10.6, -0.3, 0.7],
      [-1.7, -0.5, 0.7],
    ])
      fernery(x, relief(x, z) - 0.02, z, s, 11);
    for (const [x, z, r] of [
      [-1.55, 6.8, 0.24],
      [-2.05, 5.2, 0.3],
      [-1.35, 8.4, 0.2],
      [10.9, 8, 0.26],
      [6.8, 9.75, 0.2],
      [0.1, 9.55, 0.26],
      [9.8, 9.7, 0.3],
      [10.95, 6.6, 0.22],
      [-2.2, 2.9, 0.26],
    ])
      rock(cobble(), x, relief(x, z) + r * 0.3, z, r * 1.2, r * 0.8, r, { green: 0.85, turn: random() * 3 });
    for (const [x, z, s] of [
      [-1.35, 6.4, 0.5],
      [-1.52, 6.52, 0.34],
      [-1.22, 6.55, 0.26],
      [8.1, 9.35, 0.42],
      [8.27, 9.45, 0.28],
      [2.05, 9.15, 0.3],
      [10.42, 7.9, 0.4],
      [10.5, 8.05, 0.27],
    ])
      toadstool(x, relief(x, z), z, s);
    // Turf, clover and leaf litter, thickest away from the trodden line.
    for (let i = 0; i < 1500; i++) {
      const x = range(-3.2, 12.4),
        z = range(-0.9, 11.2);
      if ((x > -1.12 && x < 10.12 && z < 9.02) || rim(x, z) > 0.55 || (abs(x - gate) < 0.75 && z > 8.8))
        continue;
      const y = relief(x, z),
        a = random() * tau,
        h = range(0.07, 0.17),
        k = i % 9;
      if (k === 0) {
        slab(pick([russet, 0xc8963f, umber]), x, y + 0.02, z, 0.09, 0.01, 0.05, 0.024, a, 0.2);
        continue;
      }
      if (k === 1) {
        for (let j = 0; j < 3; j++)
          oval(
            0x5fa347,
            x + 0.035 * sin(j * 2.1 + a),
            y + 0.045,
            z + 0.035 * cos(j * 2.1 + a),
            0.034,
            0.009,
            0.034,
          );
        continue;
      }
      const v = [],
        f = [];
      for (let j = 0; j < 4; j++) {
        const q = a + j * 1.7,
          b = v.length / 3,
          dx = sin(q),
          dz = cos(q);
        v.push(
          x - dz * 0.016,
          y - 0.01,
          z + dx * 0.016,
          x + dz * 0.016,
          y - 0.01,
          z - dx * 0.016,
          x + dx * h * 0.55,
          y + h * (1 - j * 0.12),
          z + dz * h * 0.55,
        );
        f.push(b, b + 1, b + 2);
      }
      const c = pick([0x4d8f3c, 0x74ad3f, 0x9cc64a, 0x357a45]);
      const g = geo(v, f, Array.from({ length: 12 }, () => [0.2, 0.95, 0.2]).flat());
      put(g, (X, Y, Z, q) => tone(c, q % 3 === 2 ? 1.25 : 0.7));
    }
    // Stepping stones up to the door.
    for (const [x, z, a, b] of [
      [3.42, 9.32, 0.52, 0.2],
      [3.7, 9.86, 0.4, 0.22],
    ])
      rock(0xa9a59c, x, relief(x, z) + 0.02, z, a, 0.07, b, { green: 0.25, turn: range(-0.2, 0.2) });
    finish("Rain barrel, foxgloves and stepping stones");

    // East wall: a season of split wood, and the block it was split on.
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 7 - j; i++) {
        const z = 3.0 + (i + j * 0.5) * 0.335,
          y = relief(10.7, z) + 0.15 + j * 0.285;
        log([10.38 + range(-0.04, 0.04), y, z], [11.14 + range(-0.05, 0.05), y, z], range(0.14, 0.165), {
          bark: 1,
          sides: 11,
          light: umber,
          dark: plum,
        });
      }
    for (const z of [2.78, 5.38]) log([10.75, -0.3, z], [10.75, 0.95, z], 0.055, { sides: 9 });
    slice(10.95, relief(10.95, 6.15) - 0.1, 6.0, 0.3, 0.3, 0.5, 2.2);
    at(10.95, relief(10.95, 6.15) + 0.4, 6.0, 0.7, () => {
      line(
        honey,
        0.028,
        [
          [0.04, 0.05, 0],
          [0.3, 0.32, 0.02],
          [0.55, 0.5, 0],
        ],
        7,
        7,
      );
      at(0.02, 0.06, 0, 0, () => {
        slab(steel, 0, 0, 0, 0.1, 0.26, 0.06, 0.02, 0, 0, 0.75);
        slab(0xd7e6ea, -0.075, -0.075, 0, 0.05, 0.24, 0.025, 0.01, 0, 0, 0.75);
      });
    });
    finish("Woodpile and splitting block");
    for (const [x, z, s] of grove) tree(x, z, s);
  }

  planks();
  shell();
  rug();
  hearth();
  berths();
  post();
  seat();
  nook();
  table();
  bath();
  woods();
}
