import { aside } from "../ledgeLand.mjs";
// Lilycove City • the gallery walk, the tide stairs and the outer roadstead.
export const name = "Lilycove City";

// Fallbacks for the live object graphics. 11 is the removable Max Repel.
// The rival (17), the five Aqua members and the couples are all script-owned.
export const actors = {
  1: 3,
  2: 1,
  3: 2,
  4: 3,
  5: 8,
  6: 4,
  7: 8,
  8: 4,
  9: 8,
  10: 3,
  12: 3,
  13: 3,
  14: 3,
  15: 3,
  16: 8,
  17: 7,
  18: 3,
  19: 7,
  20: 8,
  21: 3,
  22: 2,
};

// The sea and its beaches are drawn by shoreline.mjs.
const sands = new Set([
  0x124, 0x19b, 0x166, 0x19e, 0x1ae, 0x16e, 0x15f, 0x15e, 0x16f, 0x167, 0x197, 0x19f, 0x19c, 0x196, 0x195,
  0x19d, 0x186, 0x18e, 0x1a7, 0x1a5, 0x1a6, 0x185, 0x18d, 0x240, 0xe2, 0x194,
]);
export const shore = {
  kind: "beach",
  beyond: (x, z) => (z < 0 ? x >= 39 : x < 0 ? z >= 23 : undefined),
  sand: (map) => (x, z) => sands.has(map.tile(x, z)) || (x === 70 && z < 6 && z > 2),
};

export default function lilycove(
  { T, root, map, random, tree, path, house, serviceIcon, sign, flower, buildings = [] },
  coast,
) {
  const { cos, sin, PI, floor, abs, hypot, min, max, sqrt, round } = Math;
  const { smoothstep: smooth, lerp, clamp } = T.MathUtils;
  const turn = PI * 2,
    sides = [-1, 1];
  const range = (a, b) => lerp(a, b, random());
  const jitter = (a) => range(-a, a);
  const pick = (a) => a[floor(random() * a.length)];
  const ink = 0x26364b,
    deep = 0x164365,
    sea = 0x1b7283,
    teal = 0x139596;
  const mint = 0x5fd0bf,
    sky = 0x8be1e3,
    light = 0xd1f9ed;
  const plum = 0x71354b,
    ruby = 0xbc2851,
    rose = 0xf1586c,
    blush = 0xff9c89;
  const claret = 0x86393a,
    tile = 0xcf5234,
    coral = 0xf57441,
    red = 0xeb3e2b;
  const shade = 0x553039,
    walnut = 0x824332,
    cedar = 0xb86439,
    honey = 0xde9452;
  const bronze = 0xb56a33,
    gold = 0xffb52d,
    lemon = 0xffdc5e,
    butter = 0xffdb90;
  const shell = 0xffebc2,
    salt = 0xfff9e1,
    sand = 0xe8b96e,
    clay = 0xc28356;
  const fir = 0x155745,
    fern = 0x358543,
    grass = 0x7db834,
    lime = 0xc3de57;
  const palette = new Map();
  function paint(c) {
    if (c.isColor) return c;
    if (!palette.has(c)) palette.set(c, new T.Color(c));
    return palette.get(c);
  }
  const blend = (a, b, t) => paint(a).clone().lerp(paint(b), t);
  const tint = (a, t) => paint(a).clone().multiplyScalar(t);

  // Share vertices around curved profiles. Split at the lips of cornices,
  // tile courses and inlaid stone. Match the compiler's five-tile culling.
  const pieces = new Map();
  function patch(x, z, ground = false) {
    const k = floor((x + 0.5) / 5) + 32 * floor((z + 0.5) / 5) + (ground ? 1024 : 0);
    if (!pieces.has(k)) pieces.set(k, { p: [], c: [], i: [], ground });
    return pieces.get(k);
  }
  // Set the rear bays back from the northern walk, retaining full-sized
  // porticoes on the southern face. Recompute normals after the setback.
  let setback;
  function point(g, x, y, z, c, k = 1) {
    if (setback && z < setback.hinge) z += (setback.hinge - z) * setback.amount;
    const v = paint(c);
    g.c.push(v.r * k, v.g * k, v.b * (0.12 + 0.88 * k));
    return g.p.push(x, y, z) / 3 - 1;
  }
  function quad(g, a, b, c, d) {
    g.i.push(a, b, c, a, c, d);
  }
  function face(c, vertices, ground = false) {
    const g = patch(vertices[0][0], vertices[0][2], ground);
    const a = g.p.length / 3;
    for (let i = 0; i < vertices.length; i++) {
      const [x, y, z, k] = vertices[i];
      point(g, x, y, z, c, k);
      if (i > 1) g.i.push(a, a + i - 1, a + i);
    }
  }
  function join(g, a, b, n) {
    for (let j = 0; j < n; j++) {
      const k = (j + 1) % n;
      quad(g, a + j, b + j, b + k, a + k);
    }
  }
  function lid(g, a, n, top) {
    // Separate the flat normals of broad caps from the turned sides.
    const b = g.p.length / 3;
    for (let j = 0; j < n; j++) {
      const k = (a + j) * 3;
      g.p.push(g.p[k], g.p[k + 1], g.p[k + 2]);
      g.c.push(g.c[k], g.c[k + 1], g.c[k + 2]);
      if (j > 1) g.i.push(b, b + j - (top ? 0 : 1), b + j - (top ? 1 : 0));
    }
  }
  // Rows are [rise, radius, pigment, value]. Turn towards the street for
  // a medallion, or nibble away the same fault through successive courses.
  function lathe(x, y, z, rows, n = 12, aspect = 1, front = false, rough = 0) {
    const g = patch(x, z),
      phase = rough ? x * 3.2 - z * 4.17 : 0;
    let last;
    for (const [h, r, c, k] of rows) {
      const b = g.p.length / 3;
      for (let j = 0; j < n; j++) {
        const t = (j * turn) / n + phase;
        const d = r * (1 + rough * (sin(3 * t + phase + h) + 0.59 * cos(5 * t - phase)));
        const dx = cos(t) * d + rough * h * sin(phase),
          dz = sin(t) * d * aspect;
        point(g, x + dx, y + (front ? -dz : h), z + (front ? h : dz), c, k);
      }
      if (last !== undefined) join(g, last, b, n);
      else if (y + rows[0][0] > 0.05 || front) lid(g, b, n, false);
      last = b;
    }
    lid(g, last, n, true);
  }
  function bead(x, y, z, w, h, d, c, n = 7) {
    lathe(
      x,
      y,
      z,
      [
        [-h, 0.32 * w, c, 0.45],
        [-h * 0.26, w, c, 0.78],
        [h * 0.54, 0.84 * w, c],
        [h, 0.23 * w, c, 1.15],
      ],
      n,
      d / w,
    );
  }
  function plate(x, y, z, r, c, depth = 0.055, aspect = 1) {
    lathe(
      x,
      y,
      z,
      [
        [0, r, c, 0.6],
        [depth * 0.7, r, c],
        [depth, 0.93 * r, c, 1.1],
      ],
      20,
      aspect,
      true,
    );
  }
  // A rounded footprint can change size, radius and centre at each level.
  function course(x, z, rows, n = 2) {
    const g = patch(x, z),
      count = 4 * (n + 1);
    let last;
    for (const [y, w, d, r, c, k, dx = 0, dz = 0] of rows) {
      const b = g.p.length / 3,
        R = min(r, w * 0.407, d * 0.407);
      for (let i = 0; i < 4; i++) {
        const u = (i === 0 || i === 3 ? 1 : -1) * (w / 2 - R);
        const v = (i < 2 ? 1 : -1) * (d / 2 - R);
        for (let j = 0; j <= n; j++) {
          const t = ((i + j / n) * PI) / 2;
          point(g, x + dx + u + R * cos(t), y, z + dz + v + R * sin(t), c, k);
        }
      }
      if (last !== undefined) join(g, last, b, count);
      else if (y > 0.04) lid(g, b, count, false);
      last = b;
    }
    lid(g, last, count, true);
  }
  function slab(x, y, z, w, h, d, c, r = 0.055) {
    const bevel = min(h * 0.22, r * 0.35, w * 0.1, d * 0.1);
    course(
      x,
      z,
      [
        [y - h / 2, w, d, r, c, 0.63],
        [y + h / 2 - bevel, w, d, r, c],
        [y + h / 2, w - bevel * 2, d - bevel * 2, r * 0.8, c, 1.1],
      ],
      r > 0.15 ? 3 : 1,
    );
  }
  function rod(A, B, r, c, n = 6, end = r) {
    const [x, y, z] = A,
      g = patch(x, z),
      b = g.p.length / 3;
    const dx = B[0] - x,
      dy = B[1] - y,
      dz = B[2] - z,
      l = hypot(dx, dy, dz);
    const flat = hypot(dx, dz),
      u = flat ? dz / flat : 1,
      v = flat ? -dx / flat : 0;
    for (const [p, w, k] of [
      [A, r, 0.76],
      [B, end, 1],
    ]) {
      for (let j = 0; j < n; j++) {
        const a = w * cos((j * turn) / n),
          s = (w * sin((j * turn) / n)) / l;
        point(g, p[0] + a * u - s * dy * v, p[1] + s * (dx * v - dz * u), p[2] + a * v + s * dy * u, c, k);
      }
    }
    join(g, b, b + n, n);
    if (n >= 6) lid(g, b + n, n, true);
  }
  function line(pts, r, c, n = 5) {
    for (let j = 1; j < pts.length; j++) rod(pts[j - 1], pts[j], r, c, n);
  }
  function curve(segments, fn) {
    return Array.from({ length: segments + 1 }, (_, i) => fn(i / segments, i));
  }
  // Raised voussoirs with a separate intrados and outer bevel.
  function arch(x, y, z, r, h, breadth, depth, c, n = 15) {
    const g = patch(x, z);
    for (let j = 0; j < n; j++) {
      const k = g.p.length / 3,
        key = j === (n - 1) / 2;
      for (const i of [j + 0.015, j + 0.985]) {
        const t = (i * PI) / n;
        for (const [s, a, v] of [
          [0, 0, 0.46],
          [0, 0.84, 0.71],
          [0.11, 1, 1],
          [0.9, 1, 1.06],
          [1, 0.87, 0.9],
          [1, 0, 0.6],
        ]) {
          const w = s * breadth * (key ? 1.21 : 1);
          point(
            g,
            x + (r + w) * cos(t),
            y + (h + w) * sin(t),
            z + depth * a * (key ? 1.12 : 1),
            c,
            v * (j % 2 ? 0.93 : 1),
          );
        }
      }
      for (let i = 0; i < 5; i++) quad(g, k + i, k + 1 + i, k + 7 + i, k + 6 + i);
    }
  }
  function star(x, y, z, r, c, points = 5) {
    const g = patch(x, z),
      k = point(g, x, y, z + r * 0.33, c, 1.19);
    for (let i = 0; i < 2 * points; i++) {
      const t = (i * PI) / points,
        l = i % 2 ? r * 0.48 : r;
      point(g, x + l * sin(t), y + l * cos(t), z, c, i % 2 ? 0.65 : 1);
      g.i.push(k, k + 1 + ((i + 1) % (2 * points)), k + 1 + i);
    }
  }
  function flag(x, y, z, h, w, c, trim = salt) {
    rod([x, y, z], [x, y + h + 0.06, z], 0.032, bronze, 7, 0.022);
    bead(x, y + h + 0.08, z, 0.067, 0.08, 0.067, gold);
    const g = patch(x, z);
    for (let i = 0; i <= 8; i++) {
      const t = i / 8,
        v = z + w * 0.12 * sin(6 * t),
        a = y + h - w * (0.04 + 0.12 * sin(3 * t));
      const b = g.p.length / 3;
      for (const f of [0, 0.68, 1]) {
        point(
          g,
          x + w * t,
          a - abs(w) * (0.5 - t * 0.18) * f,
          v + 0.038 * f,
          c === trim || f < 0.68 ? c : trim,
          1 - 0.18 * f,
        );
      }
      if (i) for (let j = 0; j < 2; j++) quad(g, b + j - 3, b + j - 2, b + j + 1, b + j);
    }
  }
  function lantern(x, y, z, h = 1.57) {
    rod([x, y, z], [x, y + h, z], 0.069, deep, 8, 0.041);
    lathe(
      x,
      y + h,
      z,
      [
        [-0.16, 0.075, sea],
        [-0.09, 0.19, ink],
        [-0.035, 0.148, gold],
        [0.01, 0.123, butter],
        [0.24, 0.16, 0xfff3a0, 1.29],
        [0.25, 0.2, bronze],
        [0.29, 0.211, deep],
        [0.395, 0.072, teal],
        [0.45, 0.038, gold],
      ],
      8,
    );
    for (const s of sides)
      rod([x + s * 0.093, y + h, z + 0.092], [x + s * 0.116, y + h + 0.25, z + 0.116], 0.014, bronze, 4);
  }

  // Curled lance leaves are folded along a light midrib.
  function leaves(x, y, z, r, count = 10) {
    const g = patch(x, z);
    for (let j = 0; j < count; j++) {
      const t = j * 2.4 + x,
        u = cos(t),
        v = sin(t),
        w = r * range(0.09, 0.21);
      const l = r * range(0.52, 1.14),
        h = r * range(0.48, 1.16),
        k = g.p.length / 3;
      const c = pick([fern, grass, 0x62ac45, 0x299465]);
      point(g, x, y, z, fir, 0.66);
      for (const s of [-1, 0, 1])
        point(
          g,
          x + u * l * 0.44 - v * w * s,
          y + h * (s ? 0.73 : 0.89),
          z + v * l * 0.44 + u * w * s,
          c,
          1 + 0.28 * s,
        );
      point(g, x + u * l, y + h * range(0.41, 1.32), z + v * l, blend(c, lime, 0.39));
      g.i.push(k, k + 2, k + 1, k, k + 3, k + 2, k + 1, k + 2, k + 4, k + 2, k + 3, k + 4);
    }
  }
  function bouquet(x, y, z, r, c) {
    leaves(x, y, z, r, 12);
    for (let j = 0; j < 6; j++) {
      const t = j * 2.4,
        u = x + r * 0.59 * cos(t),
        v = z + r * 0.54 * sin(t);
      bead(u, y + r * range(0.68, 1.01), v, r * 0.21, r * 0.18, r * 0.22, j % 3 ? c : shell, 5);
    }
  }
  function palm(x, z, h, reach) {
    const lean = jitter(0.29);
    let prev = [x, 0, z];
    for (let j = 1; j <= 9; j++) {
      const t = j / 9,
        p = [x + lean * sin(t * 2), t * h, z + t * 0.16];
      rod(prev, p, 0.16 - 0.07 * t, j % 3 ? walnut : cedar, 7, 0.131 - 0.065 * t);
      prev = p;
    }
    const [u, , v] = prev,
      g = patch(u, v);
    for (let j = 0; j < 11; j++) {
      const a = j * 2.4,
        dx = cos(a),
        dz = sin(a),
        l = reach * range(0.72, 1.18);
      const lift = j % 3 === 0 ? 0.26 : -range(0.25, 0.58);
      const c = pick([fir, 0x127455, 0x4d9e3b, 0x86b83b]);
      for (let i = 0; i < 6; i++) {
        const k = g.p.length / 3;
        for (const t of [i / 6, (i + 1) / 6]) {
          const r = l * sin(t * 1.55),
            y = h + l * (0.44 * sin(t * PI) + t * lift);
          for (const s of [-1, 0, 1]) {
            const w = l * s * (0.02 + 0.13 * sin(t * PI)) * (t === i / 6 ? 0.76 : 1);
            point(
              g,
              u + r * dx - w * dz,
              y - abs(w) * 0.6,
              v + r * dz + w * dx,
              blend(c, lime, 0.39 * t),
              s === 0 ? 1.3 : 0.69,
            );
          }
        }
        quad(g, k, k + 1, k + 4, k + 3);
        quad(g, k + 1, k + 2, k + 5, k + 4);
      }
    }
    for (const s of sides) bead(u + s * 0.117, h - 0.09, v + 0.07, 0.135, 0.19, 0.14, honey);
  }

  // Windows share a sea-coloured rebate, pale sky at the sill and a
  // broken reflection on the west pane. All front offsets are from the wall.
  function windowBay(x, y, z, w, h, frame = shell, box = false) {
    slab(x, y, z, w + 0.105, h + 0.13, 0.13, frame, 0.059);
    slab(x, y, z + 0.064, w, h, 0.074, ink, 0.035);
    const a = w * 0.43,
      b = h * 0.44;
    face(sky, [
      [x - a, y - b, z + 0.108],
      [x + a, y - b, z + 0.108],
      [x + a, y + b, z + 0.108, 0.31],
      [x - a, y + b, z + 0.108, 0.31],
    ]);
    face(light, [
      [x - a * 0.91, y - 0.06 * h, z + 0.114],
      [x - a * 0.55, y - 0.06 * h, z + 0.114],
      [x + 0.11 * w, y + b, z + 0.114],
      [x - 0.02 * w, y + b, z + 0.114],
    ]);
    slab(x, y, z + 0.12, 0.044, h, 0.044, frame);
    slab(x, y + h * 0.19, z + 0.122, w, 0.043, 0.045, frame);
    slab(x, y - h / 2 - 0.051, z + 0.067, w + 0.2, 0.095, 0.26, frame);
    if (box) {
      slab(x, y - h / 2 - 0.065, z + 0.21, w + 0.12, 0.21, 0.26, cedar);
      slab(x, y - h / 2 + 0.004, z + 0.21, w + 0.17, 0.077, 0.29, honey);
      for (let j = -1; j <= 1; j++)
        bouquet(x + j * w * 0.34, y - h / 2 + 0.04, z + 0.23, 0.158, j ? rose : lemon);
    }
  }
  function portal(x, z, c, wide = 1) {
    const w = wide;
    slab(x, 1.01, z - 0.07, w + 0.38, 2.04, 0.29, c, 0.11);
    slab(x, 0.967, z + 0.073, w + 0.115, 1.95, 0.106, ink);
    for (const s of sides) {
      const u = x + s * w * 0.248;
      slab(u, 0.95, z + 0.123, w * 0.465, 1.794, 0.057, walnut);
      slab(u, 0.97, z + 0.152, w * 0.42, 1.73, 0.033, c);
      slab(u, 1.31, z + 0.171, w * 0.35, 0.796, 0.042, deep);
      face(butter, [
        [u - w * 0.153, 0.947, z + 0.198],
        [u + w * 0.153, 0.947, z + 0.198],
        [u + w * 0.153, 1.67, z + 0.198, 1.29],
        [u - w * 0.153, 1.67, z + 0.198, 1.29],
      ]);
      slab(u, 1.472, z + 0.201, w * 0.33, 0.037, 0.039, bronze);
      slab(u, 0.455, z + 0.18, w * 0.31, 0.41, 0.032, ink);
      slab(u, 0.455, z + 0.19, w * 0.26, 0.353, 0.041, c);
      rod([x + s * 0.096, 0.766, z + 0.258], [x + s * 0.096, 1.105, z + 0.258], 0.032, gold, 7);
      for (const y of [0.78, 1.09]) bead(x + s * 0.096, y, z + 0.236, 0.048, 0.048, 0.061, butter);
    }
    slab(x, 0.028, z + 0.302, w + 0.64, 0.07, 0.57, clay, 0.11);
    slab(x, 0.067, z + 0.204, w + 0.44, 0.066, 0.506, shell, 0.081);
    slab(x, 1.971, z + 0.11, w + 0.49, 0.144, 0.421, butter, 0.069);
  }
  function post(x, y, z, h, r, c = shell) {
    lathe(
      x,
      y,
      z,
      [
        [0, r * 1.31, bronze],
        [0.08, r * 1.48, c],
        [0.22, r * 1.29, c],
        [0.26, r, c, 0.74],
        [h - 0.25, r * 0.83, c],
        [h - 0.19, r * 1.21, butter],
        [h - 0.13, r * 1.36, c],
        [h - 0.06, r * 1.4, c],
        [h, r * 1.54, gold],
      ],
      10,
    );
  }
  function awning(x, y, z, w, n, c, d = 0.54) {
    const g = patch(x, z),
      a = w / n;
    for (let i = 0; i < n; i++) {
      const k = g.p.length / 3,
        u = x - w / 2 + a * i,
        hue = i % 2 ? salt : c;
      for (let j = 0; j <= 5; j++) {
        const t = j / 5,
          v = z + sin(t * 1.49) * d,
          h = y - d * 0.63 * (1 - cos(t * 1.49));
        point(g, u, h, v, hue, 1 - 0.3 * t);
        point(g, u + a, h, v, hue, 1 - 0.3 * t);
        if (j) quad(g, k + j * 2 - 2, k + j * 2, k + j * 2 + 1, k + j * 2 - 1);
      }
      const b = g.p.length / 3,
        h = y - d * 0.574;
      for (let j = 0; j <= 6; j++) {
        const t = j / 6;
        point(g, u + a * t, h, z + d * 0.994, hue);
        point(g, u + a * t, h - 0.064 - 0.088 * sin(t * PI), z + d, hue, 0.79);
        if (j) quad(g, b + j * 2 - 2, b + j * 2 - 1, b + j * 2 + 1, b + j * 2);
      }
    }
  }
  // Overlapping glazed pans, narrower at the crown. Rounded hips, a shadow
  // at each drip and a pair of rolled seams for each change of slope.
  function roof(x, y, z, w, d, h, c, topW, topD, rows = 6) {
    const at = (t) => [lerp(w, topW, t), lerp(d, topD, t), y + h * (t * 0.68 + 0.32 * t * t)];
    slab(x, y - 0.087, z, w - 0.084, 0.215, d - 0.08, shade, 0.22);
    slab(x, y - 0.035, z, w, 0.075, d, c, 0.21);
    for (let j = 0; j < rows; j++) {
      const [a, b, l] = at(j / rows),
        [A, B, H] = at((j + 1) / rows);
      const hue = blend(c, butter, 0.02 * random());
      course(
        x,
        z,
        [
          [l, a, b, 0.21, hue, 0.46],
          [l + 0.061, a + 0.035, b + 0.035, 0.23, hue, 1.09],
          [H + 0.035, A - 0.046, B - 0.046, 0.22, hue, 0.74],
        ],
        3,
      );
      const n = round((a - 0.59) / 0.348);
      for (let i = 0; i < n; i++) {
        const t = (i + 0.21 + 0.5 * (j % 2)) / n - 0.5;
        rod(
          [x + t * (a - 0.46), l + 0.061, z + b * 0.5],
          [x + t * (A - 0.45), H + 0.004, z + B * 0.5],
          0.016,
          hue,
          4,
          0.012,
        );
      }
    }
    for (const s of sides)
      for (const q of sides) {
        line(
          curve(rows, (t) => {
            const [a, b, l] = at(t);
            return [x + s * (a * 0.5 - 0.117), l + 0.061, z + q * (b * 0.5 - 0.117)];
          }),
          0.064,
          c,
        );
      }
    slab(x, y + h + 0.057, z, topW + 0.112, 0.13, topD + 0.08, c, 0.132);
  }
  function dormer(x, y, z, c) {
    slab(x, y, z - 0.13, 1.02, 0.56, 0.68, shell);
    face(butter, [
      [x - 0.51, y + 0.271, z + 0.2],
      [x + 0.51, y + 0.271, z + 0.2],
      [x, y + 0.71, z + 0.2],
    ]);
    for (const s of sides) {
      face(c, [
        [x, y + 0.72, z + 0.33],
        [x + s * 0.66, y + 0.24, z + 0.33],
        [x + s * 0.66, y + 0.24, z - 0.5],
        [x, y + 0.72, z - 0.5],
      ]);
      rod([x + s * 0.66, y + 0.24, z + 0.35], [x, y + 0.72, z + 0.35], 0.074, walnut, 7);
    }
    plate(x, y + 0.093, z + 0.21, 0.281, c);
    plate(x, y + 0.093, z + 0.26, 0.219, deep);
    plate(x, y + 0.093, z + 0.31, 0.17, sky);
    slab(x, y + 0.093, z + 0.377, 0.04, 0.365, 0.036, shell);
    slab(x, y + 0.093, z + 0.377, 0.365, 0.04, 0.036, shell);
  }
  function cottage(x, z, c, club = false) {
    const a = x + (club ? 0 : 0.5),
      d = club ? 3.46 : 2.72,
      w = club ? 4.76 : 3.8,
      b = z - d / 2 + 0.07;
    buildings.push([x, z]);
    if (!club) setback = { hinge: z - 0.121, amount: 0.313 };
    course(
      a,
      b,
      [
        [0, w + 0.08, d + 0.15, 0.21, shade],
        [0.32, w + 0.073, d + 0.13, 0.24, clay],
        [0.44, w, d, 0.19, butter],
        [1.67, w, d, 0.19, shell],
        [2.09, w, d, 0.19, sand],
      ],
      3,
    );
    slab(a, 0.387, b, w + 0.14, 0.093, d + 0.19, honey, 0.23);
    for (const s of sides) {
      const u = a + s * (w / 2 - 0.2);
      slab(u, 1.103, z + 0.067, 0.151, 1.97, 0.169, walnut);
      slab(a + (s * w) / 2, 1.36, b, 0.094, 0.098, d - 0.14, cedar);
      for (const q of sides) {
        const v = b + q * d * 0.22;
        slab(a + s * w * 0.5, 1.22, v, 0.135, 1.046, 0.76, walnut);
        slab(a + s * (w * 0.5 + 0.064), 1.23, v, 0.058, 0.856, 0.65, sky);
        slab(a + s * (w * 0.5 + 0.104), 1.23, v, 0.054, 0.926, 0.048, shell);
      }
      const f = x + s * (club ? 1.43 : s < 0 ? 0.972 : 1.32);
      windowBay(f, 1.216, z + 0.088, club ? 1.045 : s < 0 ? 0.51 : 1.25, 1.06, walnut, true);
      for (const m of sides) {
        const v = f + m * (club ? 0.661 : s < 0 ? 0.357 : 0.74);
        slab(v, 1.26, z + 0.17, 0.136, 0.91, 0.095, c);
      }
    }
    portal(x, z + 0.086, club ? ruby : sea, 0.935);
    roof(a, 2.17, b, w + 0.44, d + 0.426, 1.156, c, w - 1.39, 0.369);
    dormer(a, 2.655, b + 0.73, c);
    for (const s of sides)
      rod([x + s * 0.66, 1.65, z + 0.166], [x + s * 0.66, 2.045, z + 0.6], 0.052, walnut);
    awning(x, 2.244, z + 0.102, 1.66, 7, c, 0.551);
    if (club) {
      plate(x, 2.38, z + 0.52, 0.45, deep);
      plate(x, 2.38, z + 0.561, 0.376, ruby);
      for (const s of sides) plate(x + s * 0.105, 2.45, z + 0.61, 0.131, salt, 0.03);
      face(salt, [
        [x - 0.218, 2.38, z + 0.645],
        [x, 2.152, z + 0.645],
        [x + 0.218, 2.38, z + 0.645],
      ]);
      for (const s of sides) flag(a + s * 1.36, 3.27, b, 0.79, 0.56, rose);
    } else {
      const u = a + 1.021;
      slab(u, 3.041, b - 0.26, 0.462, 0.945, 0.464, clay, 0.075);
      slab(u, 3.48, b - 0.26, 0.551, 0.17, 0.564, walnut, 0.067);
      lathe(
        u,
        3.565,
        b - 0.26,
        [
          [0, 0.19, cedar],
          [0.163, 0.205, honey],
          [0.164, 0.155, shade],
        ],
        9,
      );
    }
    setback = undefined;
  }
  cottage(36, 6, teal);
  cottage(42, 6, tile);
  cottage(55, 15, 0x4485b5);
  cottage(11, 22, 0xda6636);
  cottage(12, 14, 0x328580);
  cottage(39, 14, 0xb83c52, true);
  house(24, 14, "center");
  // Both north-facing Centre signs share one wall plaque.
  slab(25.5, 1.317, 14.349, 1.304, 0.504, 0.082, claret);
  slab(25.5, 1.317, 14.396, 1.195, 0.416, 0.055, salt);
  serviceIcon(25.5, 1.317, 14.43, 0.201, true);
  for (const { x, z } of map.signs) if (map.tile(x, z) === 3) sign(x, z);

  // Copper cupolas with gilt ribs. Use the same profile for the glass
  // lantern over the shops and the smaller pair at the museum.
  function dome(x, y, z, r, c) {
    const rows = [
      [0, 1, deep],
      [0.088, 1.03, gold],
      [0.14, 0.989, c],
      [0.37, 0.955, c],
      [0.633, 0.81, c],
      [0.848, 0.587, c],
      [0.966, 0.28, c],
      [1.021, 0.124, gold],
    ];
    lathe(
      x,
      y,
      z,
      rows.map(([h, w, t]) => [h * r, w * r, t]),
      24,
    );
    for (let j = 0; j < 12; j++) {
      const a = (turn * j) / 12;
      line(
        rows.slice(2).map(([h, w]) => [x + cos(a) * w * r, y + h * r, z + sin(a) * w * r]),
        0.024,
        butter,
      );
    }
    bead(x, y + 1.099 * r, z, 0.101 * r, 0.163 * r, 0.101 * r, gold);
  }
  function store() {
    buildings.push([27, 6], [24, 6], [30, 6]);
    // The three broad terraces diminish in height and depth toward the
    // high glass light. The low front canopy stops behind the rival.
    course(
      27,
      2.89,
      [
        [0, 8.82, 6.14, 0.7, walnut],
        [0.34, 8.91, 6.23, 0.72, clay],
        [0.46, 8.81, 6.14, 0.69, butter],
        [2.28, 8.81, 6.14, 0.69, shell],
        [2.45, 8.81, 6.14, 0.69, sand],
      ],
      5,
    );
    for (let i = 0; i < 3; i++) {
      const w = 9.13 - 1.48 * i,
        d = 6.38 - 1.27 * i,
        y = 2.406 + i * 1.288,
        z = 2.85 - i * 0.119;
      course(
        27,
        z,
        [
          [y - 0.147, w - 0.38, d - 0.38, 0.74, deep],
          [y, w, d, 0.77, sea],
          [y + 0.092, w + 0.06, d + 0.06, 0.77, mint],
          [y + 0.181, w, d, 0.77, teal],
          [y + 0.213, w - 0.141, d - 0.141, 0.76, bronze],
          [y + 0.267, w - 0.23, d - 0.23, 0.75, butter],
        ],
        5,
      );
      if (i === 2) break;
      const a = w - 1.72,
        b = d - 1.53;
      slab(27, y + 0.756, z - 0.087, a, 1.021, b, shell, 0.51);
      const n = 9 - i * 2;
      for (let j = 0; j < n; j++) {
        const u = 27 + (j - (n - 1) / 2) * 0.733;
        windowBay(u, y + 0.756, z - 0.079 + b / 2, 0.532, 0.721, j % 2 ? sea : deep);
      }
      for (const s of sides) {
        for (let j = -2; j <= 2; j++) {
          const v = z - 0.07 + (j * (b - 0.95)) / 5,
            u = 27 + s * (a / 2);
          slab(u, y + 0.76, v, 0.13, 0.846, 0.621, deep);
          slab(u + s * 0.056, y + 0.766, v, 0.086, 0.692, 0.496, sky);
        }
        for (const q of sides) post(27 + q * (a / 2 - 0.261), y + 0.21, z + s * (b / 2 - 0.37), 1.047, 0.155);
      }
      for (let j = 0; j <= 12 - 2 * i; j++) {
        const u = 27 + (j - 6 + i) * 0.59;
        rod([u, y + 0.231, z + d * 0.5 - 0.27], [u, y + 0.536, z + d * 0.5 - 0.27], 0.028, bronze, 5);
      }
      const aRail = 3.58 - i * 0.59;
      rod(
        [27 - aRail, y + 0.528, z + d * 0.5 - 0.27],
        [27 + aRail, y + 0.528, z + d * 0.5 - 0.27],
        0.039,
        gold,
        7,
      );
    }
    for (const s of sides) {
      for (const j of [1.625, 2.607, 3.591]) windowBay(27 + s * j, 1.25, 5.98, 0.823, 1.52, deep);
      awning(27 + s * 2.583, 2.317, 5.963, 2.96, 13, red, 0.693);
      for (const j of [1.13, 4.014]) post(27 + s * j, 0, 6.127, 2.28, 0.143);
      const u = 27 + s * 3.512;
      lathe(
        u,
        2.584,
        4.85,
        [
          [0, 0.75, deep],
          [0.139, 0.826, teal],
          [0.211, 0.747, gold],
          [0.243, 0.702, deep],
          [1.24, 0.702, sea],
          [1.341, 0.799, deep],
        ],
        16,
      );
      for (let j = 0; j < 12; j++) {
        const a = (j * PI) / 6;
        rod(
          [u + 0.7 * cos(a), 2.806, 4.85 + 0.7 * sin(a)],
          [u + 0.7 * cos(a), 3.827, 4.85 + 0.7 * sin(a)],
          0.052,
          shell,
        );
      }
      dome(u, 3.9, 4.85, 0.839, tile);
      flag(u, 4.842, 4.85, 0.886, 0.71, red, butter);
      bouquet(27 + s * 1.652, 0.17, 6.194, 0.322, red);
    }
    dome(27, 5.218, 2.68, 1.299, teal);
    for (const s of sides) {
      slab(27 + s * 1.93, 5.275, 2.68, 0.944, 0.179, 2.118, deep, 0.122);
      for (let i = 0; i < 6; i++)
        slab(27 + s * 1.93, 5.389, 1.818 + i * 0.337, 0.815, 0.124, 0.289, sky, 0.063);
    }
    portal(27, 6.006, sea, 1.433);
    arch(27, 1.86, 6.043, 0.918, 0.882, 0.245, 0.302, shell);
    slab(27, 2.06, 6.219, 2.57, 0.192, 0.79, deep, 0.112);
    slab(27, 2.145, 6.22, 2.591, 0.063, 0.8, gold);
    // Little enamel shopping bag, with an actual curved handle.
    plate(27, 2.93, 6.228, 0.8, bronze, 0.093);
    plate(27, 2.93, 6.301, 0.736, lemon, 0.099);
    plate(27, 2.93, 6.386, 0.648, red);
    arch(27, 3.067, 6.447, 0.167, 0.199, 0.066, 0.066, salt, 11);
    face(salt, [
      [26.633, 2.584, 6.463],
      [27.367, 2.584, 6.463],
      [27.304, 3.119, 6.463],
      [26.696, 3.119, 6.463],
    ]);
    star(27, 2.865, 6.475, 0.227, teal);
  }
  store();

  // Small framed seascapes on the loggia. The distant headlands,
  // setting sun and lateen sails are all cut from coloured triangles.
  function painting(x, y, z, w, c, flip) {
    const h = w * 0.714;
    slab(x, y, z, w + 0.19, h + 0.19, 0.123, walnut);
    slab(x, y, z + 0.056, w + 0.118, h + 0.125, 0.053, gold);
    const draw = (col, d, ...a) =>
      face(
        col,
        a.map(([u, v, k]) => [x + flip * w * u, y + h * v, z + 0.091 + d * 0.004, k]),
      );
    draw(c, 0, [-0.5, -0.5], [0.5, -0.5], [0.5, 0.5, 0.57], [-0.5, 0.5, 0.57]);
    plate(x - flip * w * 0.221, y + h * 0.2, z + 0.094, w * 0.099, lemon, 0.01);
    draw(deep, 4, [-0.5, -0.19], [-0.5, 0.096], [-0.22, -0.013], [0.046, -0.196]);
    draw(sea, 4, [-0.08, -0.173], [0.22, 0.17], [0.5, 0.022], [0.5, -0.19]);
    draw(teal, 5, [-0.5, -0.5, 0.48], [0.5, -0.5, 0.48], [0.5, -0.134], [-0.5, -0.134]);
    draw(salt, 7, [-0.162, -0.19], [0.053, -0.19], [0.053, 0.244]);
    draw(butter, 7, [0.087, -0.19], [0.255, -0.19], [0.087, 0.1]);
    draw(ink, 8, [-0.171, -0.278], [0.218, -0.278], [0.284, -0.211], [-0.211, -0.211]);
    draw(light, 9, [-0.43, -0.368], [0.13, -0.392], [0.312, -0.34]);
  }
  function museum() {
    buildings.push([8.6, 5], [11.5, 5], [15, 5]);
    slab(11.5, 0.233, 3.279, 9.88, 0.49, 3.41, clay, 0.277);
    course(
      11.5,
      3.25,
      [
        [0.393, 9.69, 3.16, 0.32, honey],
        [0.54, 9.69, 3.16, 0.32, shell],
        [2.26, 9.69, 3.16, 0.32, shell],
        [2.49, 9.69, 3.16, 0.32, clay],
      ],
      3,
    );
    roof(11.5, 2.657, 3.354, 10.031, 3.827, 0.983, 0x347489, 7.319, 1.131);
    for (const s of sides) {
      const u = 11.5 + s * 3.68;
      dome(u, 3.454, 3.368, 0.863, teal);
      painting(u, 1.414, 4.938, 1.356, s < 0 ? blush : sky, s);
      windowBay(11.5 + s * 2.366, 1.362, 4.901, 0.699, 1.364, sea);
      for (const a of [1.423, 1.869, 2.869, 4.531]) post(11.5 + s * a, 0, 5.137, 2.581, 0.173);
      const f = 11.5 + s * 3.147;
      slab(f, 0.219, 5.498, 2.743, 0.414, 0.576, clay, 0.128);
      slab(f, 0.43, 5.498, 2.874, 0.105, 0.593, butter, 0.12);
      for (let j = 0; j < 7; j++) bouquet(f + (j - 3) * 0.38, 0.472, 5.539, 0.248, j % 3 ? salt : rose);
    }
    // Two doors under one portico. No post down the centre of the stair.
    for (const x of [11, 12]) portal(x, 4.885, deep, 0.936);
    slab(11.5, 2.524, 5.101, 4.49, 0.257, 1.121, shell, 0.138);
    face(sand, [
      [9.292, 2.63, 5.589],
      [13.708, 2.63, 5.589],
      [11.5, 3.925, 5.589],
    ]);
    face(sea, [
      [9.73, 2.73, 5.6],
      [13.27, 2.73, 5.6],
      [11.5, 3.728, 5.6],
    ]);
    for (const s of sides) {
      const x = 11.5 + s * 2.311;
      face(teal, [
        [x, 2.632, 5.74],
        [11.5, 3.972, 5.74],
        [11.5, 3.972, 3.24],
        [x, 2.632, 3.24],
      ]);
      rod([x, 2.631, 5.702], [11.5, 3.971, 5.702], 0.099, shell, 8);
    }
    for (let i = -7; i <= 7; i++) slab(11.5 + i * 0.277, 2.481, 5.676, 0.137, 0.151, 0.095, butter);
    for (let j = -5; j <= 5; j++) {
      const a = j * 0.24;
      rod(
        [11.5, 2.799, 5.681],
        [11.5 + 0.786 * sin(a), 2.847 + 0.654 * cos(a), 5.689],
        0.043,
        gold,
        5,
        0.092,
      );
    }
    bead(11.5, 2.844, 5.728, 0.156, 0.154, 0.096, salt);
    for (const s of sides) {
      for (let j = 0; j < 4; j++) {
        const u = 11.5 + s * 1.431;
        slab(u, 0.218, 5.145 + j, 0.748, 0.557 - 0.083 * j, 0.983, clay, 0.11);
        slab(u, 0.511 - 0.044 * j, 5.145 + j, 0.827, 0.132, 1.015, shell, 0.091);
      }
      lantern(11.5 + s * 1.44, 0.38, 8, 1.21);
    }
  }
  setback = { hinge: 4.813, amount: 0.338 };
  museum();
  setback = undefined;

  function contest() {
    buildings.push([23, 24], [20.8, 23], [25.2, 23]);
    course(
      23,
      21.529,
      [
        [0, 6.806, 5.12, 0.84, plum],
        [0.391, 6.9, 5.167, 0.868, ruby],
        [0.473, 6.734, 4.951, 0.839, butter],
        [2.174, 6.734, 4.951, 0.839, shell],
        [2.39, 6.804, 5.191, 0.891, plum],
      ],
      6,
    );
    // Lobed porcelain shell. Raised gold ribs follow its meridians and
    // strawberry edging rolls up into the valleys between the petals.
    const petals = 18,
      g = patch(23, 21.59);
    const contour = (t, a, f) => {
      const r = cos(t * 1.496) * (1 - 0.057 * f);
      return [
        23 + 3.612 * r * cos(a),
        2.36 + 1.537 * sin(t * 1.496) - 0.196 * f * (1 - t),
        21.59 + 2.86 * r * sin(a),
      ];
    };
    for (let j = 0; j < petals; j++) {
      const a = (j * turn) / petals;
      for (let i = 0; i <= 6; i++) {
        const t = i / 6,
          b = g.p.length / 3,
          v = a + (turn * t) / petals,
          f = sin(t * PI);
        const c = blend(j % 2 ? rose : 0xe53d65, blush, f * 0.416);
        for (let q = 0; q <= 8; q++) {
          const [x, y, z] = contour(q / 8, v, f);
          point(g, x, y, z, q === 0 ? plum : q === 1 ? gold : c, 0.74 + 0.33 * f);
          if (q && i) quad(g, b + q - 10, b + q - 9, b + q, b + q - 1);
        }
      }
      line(
        curve(8, (t) => contour(t, a, 0)),
        0.044,
        butter,
      );
      const [x, y, z] = contour(0, a, 0);
      bead(x, y - 0.019, z, 0.095, 0.143, 0.094, gold);
    }
    lathe(
      23,
      3.81,
      21.59,
      [
        [0, 0.523, plum],
        [0.17, 0.546, gold],
        [0.261, 0.466, lemon],
        [0.36, 0.246, ruby],
        [0.52, 0.136, butter],
      ],
      16,
    );
    star(23, 4.583, 21.59, 0.57, gold);
    star(23, 4.584, 21.669, 0.343, lemon);
    for (const s of sides) {
      const u = 23 + s * 2.349;
      windowBay(u, 1.205, 24.024, 0.882, 1.32, ruby, true);
      arch(u, 1.892, 24.059, 0.426, 0.287, 0.097, 0.147, gold, 11);
      for (const a of [1.654, 2.965]) post(23 + s * a, 0, 24.183, 2.267, 0.142, butter);
      // Draped and pinched ribbons running from the rosette to each pier.
      const ribbon = curve(12, (t) => [23 + s * (0.191 + 1.57 * t), 3.408 - 1.12 * t * t, 24.374 - 0.3 * t]);
      line(ribbon, 0.086, ruby, 7);
      line(
        ribbon.map(([x, y, z]) => [x, y + 0.065, z + 0.031]),
        0.027,
        gold,
      );
      const v = 23 + s * 1.451;
      slab(v, 1.103, 24.273, 0.344, 2.181, 0.381, ruby, 0.14);
      for (let j = 0; j < 6; j++) bead(v, 0.317 + 0.307 * j, 24.469, 0.067, 0.068, 0.059, lemon);
    }
    plate(23, 1.803, 24.021, 1.307, plum, 0.081, 1.081);
    portal(23, 24.134, ruby, 1.702);
    for (const [r, c, d] of [
      [1.027, ruby, 0.095],
      [1.189, butter, 0.155],
      [1.351, plum, 0.094],
    ]) {
      arch(23, 1.881, 24.238, r, r * 0.941, 0.165, d, c, 19);
    }
    for (let j = 0; j < 17; j++) {
      const t = (PI * j) / 16;
      bead(23 + 1.271 * cos(t), 1.881 + 1.197 * sin(t), 24.411, 0.059, 0.06, 0.053, lemon);
    }
    for (const s of sides) post(23 + s * 1.213, 0, 24.266, 2.02, 0.144, shell);
    plate(23, 2.953, 24.394, 0.628, gold, 0.069);
    plate(23, 2.953, 24.455, 0.535, ruby, 0.053);
    star(23, 2.973, 24.509, 0.432, lemon);
    // Inlaid fan on the forecourt.
    for (let i = 0; i < 15; i++) {
      const spoke = (t) => [23 + 1.36 * cos(t), 0.021, 24.317 + 0.972 * sin(t)];
      face(
        i % 2 ? butter : blush,
        [[23, 0.021, 24.31], spoke(((i + 0.97) * PI) / 15), spoke((i * PI) / 15)],
        true,
      );
    }
  }
  contest();

  function motel() {
    buildings.push([37, 24], [40, 24]);
    const x = 38.5;
    course(
      x,
      22.34,
      [
        [0, 5.857, 3.55, 0.49, walnut],
        [0.287, 5.849, 3.551, 0.49, honey],
        [0.366, 5.706, 3.263, 0.469, butter],
        [2.033, 5.706, 3.263, 0.469, sand],
        [2.158, 5.419, 2.986, 0.454, cedar],
        [3.269, 5.419, 2.986, 0.454, shell],
      ],
      4,
    );
    for (const s of sides) {
      for (let i = 0; i < 4; i++) {
        const v = 23.451 - 0.72 * i;
        slab(x + s * 2.83, 1.22, v, 0.119, 1.249, 0.549, walnut);
        slab(x + s * 2.893, 1.23, v, 0.075, 1.09, 0.438, sky);
      }
    }
    portal(37, 24.036, teal);
    for (const u of [38.42, 39.51, 40.592]) windowBay(u, 1.23, 24.005, 0.862, 1.263, walnut, true);
    slab(x, 2.138, 22.389, 6.023, 0.253, 4.005, walnut, 0.262);
    slab(x, 2.227, 22.389, 6.081, 0.091, 4.052, sand, 0.268);
    for (let i = 0; i < 5; i++) windowBay(36.593 + i * 0.956, 2.764, 23.874, 0.701, 0.844, sea);
    for (const a of [36, 37.981, 39.916, 41.021]) post(a, 0, 24.242, 2.12, 0.112);
    for (let i = 0; i <= 23; i++) {
      const u = 35.864 + i * 0.231;
      rod([u, 2.224, 24.317], [u, 2.681, 24.317], i % 4 ? 0.022 : 0.042, walnut, 5);
    }
    slab(x, 2.688, 24.32, 5.59, 0.079, 0.141, honey);
    roof(x, 3.422, 22.341, 6.012, 3.855, 1.094, 0xe16c39, 3.08, 0.61);
    awning(37, 2.302, 24.231, 1.975, 9, teal, 0.496);
    plate(39.683, 3.454, 24.227, 0.91, deep, 0.081, 0.59);
    plate(39.683, 3.454, 24.296, 0.862, gold, 0.067, 0.565);
    plate(39.683, 3.454, 24.352, 0.79, teal, 0.066, 0.542);
    for (let j = -2; j <= 2; j++) {
      const t = j * 0.63;
      rod(
        [39.683, 3.209, 24.438],
        [39.683 + 0.492 * sin(t), 3.219 + 0.506 * cos(t), 24.44],
        0.023,
        salt,
        8,
        0.121,
      );
    }
    bead(39.683, 3.331, 24.496, 0.143, 0.096, 0.068, gold);
  }
  setback = { hinge: 23.91, amount: 0.344 };
  motel();
  setback = undefined;

  function anchor(x, y, z, r, c) {
    plate(x, y + r * 0.647, z, r * 0.227, c, 0.052);
    plate(x, y + r * 0.647, z + 0.045, r * 0.112, deep, 0.049);
    rod([x, y - r * 0.777, z + 0.059], [x, y + r * 0.546, z + 0.059], r * 0.09, c, 7);
    rod(
      [x - r * 0.463, y + r * 0.211, z + 0.055],
      [x + r * 0.463, y + r * 0.211, z + 0.055],
      r * 0.075,
      c,
      7,
    );
    line(
      curve(10, (t) => [x + 0.72 * r * cos(PI * t), y - r * (0.216 + 0.52 * sin(PI * t)), z + 0.054]),
      0.086 * r,
      c,
      7,
    );
    for (const s of sides)
      face(c, [
        [x + s * 0.831 * r, y - r * 0.033, z + 0.082],
        [x + s * 0.896 * r, y - r * 0.426, z + 0.082],
        [x + s * 0.468 * r, y - r * 0.256, z + 0.082],
      ]);
  }
  function pennants(A, B, sag, n) {
    const rope = (t) => [
      lerp(A[0], B[0], t),
      lerp(A[1], B[1], t) - 4 * t * (1 - t) * sag,
      lerp(A[2], B[2], t),
    ];
    line(curve(n * 2, rope), 0.013, walnut);
    for (let j = 0; j < n; j++) {
      const [x, y, z] = rope((j + 0.5) / n);
      face([red, shell, teal, lemon][j % 4], [
        rope((j + 0.083) / n),
        [x + 0.024, y - 0.222, z + 0.046, 0.72],
        rope((j + 0.917) / n),
      ]);
    }
  }
  function harbor() {
    buildings.push([12, 32], [9.81, 32], [14.34, 32]);
    const x = 12,
      z = 29.944;
    course(
      x,
      z,
      [
        [0, 6.858, 4.474, 0.513, deep],
        [0.288, 6.858, 4.474, 0.513, sea],
        [0.421, 6.781, 4.272, 0.421, shell],
        [2.231, 6.781, 4.272, 0.421, butter],
      ],
      4,
    );
    for (const s of sides) {
      for (const u of [1.538, 2.617]) {
        const a = x + s * u;
        windowBay(a, 1.239, 32.09, 0.876, 1.37, deep);
        slab(a, 0.521, 32.222, 1.021, 0.126, 0.246, cedar);
      }
      for (let i = 0; i < 5; i++) {
        const u = x + 3.378 * s,
          v = 28.5 + i * 0.735;
        slab(u, 1.181, v, 0.082, 1.43, 0.648, deep);
        slab(u + 0.06 * s, 1.234, v, 0.079, 1.24, 0.528, sky);
        slab(u + 0.099 * s, 1.427, v, 0.062, 0.063, 0.601, shell);
      }
      post(x + s * 3.117, 0, 32.213, 2.257, 0.161, sea);
      lantern(x + s * 0.97, 0.048, 32.33, 1.495);
    }
    portal(12, 32.059, deep, 1.301);
    slab(x, 2.239, z, 7.108, 0.22, 4.787, deep, 0.268);
    slab(x, 2.332, z, 7.135, 0.114, 4.845, butter, 0.239);
    // Two vaults of ribbed blue zinc divided by a clerestory.
    for (const s of sides) {
      const u = x + s * 2.004,
        g = patch(u, z);
      for (let i = 0; i < 13; i++) {
        const k = g.p.length / 3;
        for (let j = 0; j <= 16; j++) {
          const a = (PI * j) / 16,
            v = u + 1.549 * cos(a),
            h = 2.356 + 0.71 * sin(a);
          for (const q of [0, 1]) {
            const b = z - 2.368 + (i + q) * 0.366;
            point(g, v, h, b, i % 2 ? 0x337295 : 0x307d98, 0.73 + 0.31 * sin(a));
          }
          if (j) quad(g, k + 2 * j - 2, k + 2 * j - 1, k + 2 * j + 1, k + 2 * j);
        }
      }
      for (let j = 0; j <= 6; j++)
        line(
          curve(14, (t) => [u + 1.552 * cos(t * PI), 2.362 + 0.72 * sin(t * PI), z - 2.357 + j * 0.791]),
          0.033,
          mint,
        );
      plate(u, 2.306, 32.248, 1.46, deep, 0.102, 0.471);
      arch(u, 2.323, 32.341, 1.415, 0.618, 0.117, 0.125, shell);
      for (let i = -3; i <= 3; i++) {
        const a = i * 0.315;
        rod([u, 2.308, 32.361], [u + 1.363 * sin(a), 2.334 + 0.567 * cos(a), 32.362], 0.028, mint);
      }
    }
    slab(x, 2.977, z, 2.344, 1.362, 4.263, shell, 0.161);
    for (let i = 0; i < 6; i++) {
      const u = x - 0.907 + i * 0.363;
      slab(u, 3.227, 32.094, 0.307, 0.694, 0.151, sea);
      slab(u, 3.227, 32.159, 0.237, 0.544, 0.077, sky);
    }
    roof(x, 3.721, z, 2.679, 4.757, 0.691, tile, 1.145, 2.791, 4);
    plate(x, 2.77, 32.299, 0.79, bronze, 0.119);
    plate(x, 2.77, 32.391, 0.718, butter, 0.133);
    plate(x, 2.77, 32.515, 0.609, deep, 0.069);
    anchor(x, 2.777, 32.588, 0.586, salt);
    for (const s of sides) {
      rod([12 + s * 3.277, 2.516, 31.777], [12 + s * 3.277, 4.664, 31.777], 0.039, cedar, 6);
      pennants([12 + s * 3.277, 4.584, 31.777], [12, 5.085, 31.031], 0.418, 9);
    }
    flag(12, 4.304, 31.031, 1.15, 0.913, red);
  }
  setback = { hinge: 31.594, amount: 0.309 };
  harbor();
  setback = undefined;

  function lighthouse(x, z) {
    buildings.push([x, z + 1.5]);
    lathe(
      x,
      0,
      z,
      [
        [0, 1.158, ink],
        [0.197, 1.231, deep],
        [0.526, 1.091, sea],
        [0.561, 1.02, bronze],
        [0.671, 1.033, shell],
        [0.727, 0.942, sand],
        [1.243, 0.849, salt],
        [1.25, 0.856, red],
        [1.979, 0.748, tile],
        [1.986, 0.755, shell],
        [2.657, 0.668, salt],
        [2.664, 0.67, red],
        [3.3, 0.579, tile],
        [3.31, 0.586, shell],
        [3.618, 0.58, salt],
        [3.711, 0.773, walnut],
        [3.861, 0.93, deep],
        [3.946, 0.934, gold],
      ],
      24,
    );
    for (let i = 0; i < 12; i++) {
      const a = (i * PI) / 6,
        u = cos(a),
        v = sin(a);
      rod([x + u * 0.873, 3.941, z + v * 0.873], [x + u * 0.873, 4.324, z + v * 0.873], 0.024, deep, 5);
      // Turned sockets and alternating knees carry the gallery overhang.
      lathe(
        x + u * 0.873,
        3.934,
        z + v * 0.873,
        [
          [0, 0.061, ink],
          [0.076, 0.049, sea],
          [0.099, 0.031, gold],
        ],
        6,
      );
      if (i % 2) {
        rod([x + u * 0.53, 3.946, z + v * 0.53], [x + u * 0.53, 4.791, z + v * 0.53], 0.053, ink);
        rod([x + u * 0.54, 3.397, z + v * 0.54], [x + u * 0.853, 3.84, z + v * 0.853], 0.074, deep, 6, 0.046);
        rod([x + u * 0.178, 5.192, z + v * 0.178], [x + u * 0.646, 4.829, z + v * 0.646], 0.022, honey, 6);
      }
      if (i % 3 === 0)
        rod([x + u * 1.01, 0.586, z + v * 1.01], [x + u * 0.57, 3.71, z + v * 0.57], 0.041, shell);
    }
    line(
      curve(24, (t) => [x + 0.877 * cos(t * turn), 4.33, z + 0.877 * sin(t * turn)]),
      0.03,
      bronze,
    );
    line(
      curve(24, (t) => [x + 0.873 * cos(t * turn), 4.125, z + 0.873 * sin(t * turn)]),
      0.016,
      sea,
    );
    // Stepped annular prisms behind the six uprights.
    for (const h of [4.194, 4.311, 4.558])
      lathe(
        x,
        h,
        z,
        [
          [0, 0.467, gold],
          [0.043, 0.524, butter, 1.4],
          [0.064, 0.522, salt, 1.65],
        ],
        18,
      );
    lathe(
      x,
      3.949,
      z,
      [
        [0, 0.612, deep],
        [0.126, 0.612, sea],
        [0.161, 0.46, gold],
        [0.289, 0.498, lemon, 1.48],
        [0.428, 0.49, salt, 1.62],
        [0.633, 0.49, butter, 1.4],
        [0.74, 0.473, gold],
        [0.776, 0.671, deep],
        [0.853, 0.719, sea],
        [0.956, 0.514, tile],
        [1.214, 0.246, red],
        [1.278, 0.112, bronze],
        [1.612, 0.042, gold],
      ],
      18,
    );
    // A pivoting swallowtail vane balances a gilt spear on the ridge pin.
    bead(x, 5.496, z, 0.109, 0.094, 0.109, gold, 10);
    rod([x, 5.51, z], [x, 5.89, z], 0.026, deep);
    bead(x, 5.884, z, 0.053, 0.058, 0.053, lemon);
    rod([x - 0.61, 5.715, z], [x + 0.654, 5.715, z], 0.021, bronze);
    for (const s of sides) {
      rod([x + 0.319, 5.715 + s * 0.119, z], [x + 0.769, 5.715 + s * 0.209, z - 0.064], 0.014, butter, 6);
      face(s > 0 ? lemon : gold, [
        [x - 0.85, 5.715, z],
        [x - 0.498, 5.715 + s * 0.143, z],
        [x - 0.562, 5.715, z + 0.05],
      ]);
      face(s > 0 ? mint : teal, [
        [x + 0.217, 5.715, z],
        [x + 0.319, 5.715 + s * 0.119, z],
        [x + 0.769, 5.715 + s * 0.209, z - 0.064],
        [x + 0.628, 5.715, z],
      ]);
    }
    for (let i = 0; i < 2; i++) {
      const y = 1.393 + i * 1.282,
        b = z + 0.853 - i * 0.192;
      plate(x, y, b, 0.154, bronze, 0.065, 1.62);
      plate(x, y, b + 0.052, 0.119, deep, 0.05, 1.673);
      plate(x, y, b + 0.086, 0.087, sky, 0.054, 1.58);
      line(
        curve(8, (t) => [x + 0.158 * cos(t * PI), y + 0.244 * sin(t * PI), b + 0.071]),
        0.028,
        gold,
      );
      bead(x - 0.029, y + 0.057, b + 0.139, 0.026, 0.041, 0.012, light, 6);
    }
  }
  lighthouse(18.11, 30.227);

  // A little lapstrake launch, with pinched bow, open well and thwarts.
  // Only moor it over the permanently blocked water behind the tree line.
  function skiff(x, z, w, c) {
    const g = patch(x, z),
      n = 24;
    let prev;
    for (const [y, r, hue, k] of [
      [-0.038, 0.68, deep, 0.5],
      [0.115, 0.89, c, 0.8],
      [0.194, 0.948, shell, 1],
      [0.296, 1, c, 1],
      [0.38, 1.032, walnut, 1],
      [0.42, 1.032, honey, 1],
      [0.41, 0.912, butter, 1],
      [0.344, 0.898, walnut, 1],
      [0.088, 0.69, cedar, 0.55],
    ]) {
      const b = g.p.length / 3;
      for (let i = 0; i < n; i++) {
        const a = (i * turn) / n;
        point(
          g,
          x + w * r * cos(a),
          y * (1 + 0.54 * cos(a) ** 4),
          z + r * 0.58 * sin(a) * (1 - 0.26 * cos(a)),
          hue,
          k,
        );
      }
      if (prev !== undefined) join(g, prev, b, n);
      prev = b;
    }
    lid(g, prev, n, true);
    for (const s of sides) slab(x + s * w * 0.36, 0.319, z, 0.243, 0.079, 0.94, honey);
    rod([x - w * 0.48, 0.331, z - 0.372], [x + w * 0.799, 0.613, z + 0.226], 0.037, sand);
    bead(x + w * 0.768, 0.61, z + 0.221, 0.254, 0.051, 0.107, cedar);
    for (let i = 0; i < 3; i++)
      bead(x - 0.08 + i * 0.14, 0.339, z, 0.103, 0.127, 0.285, i === 1 ? shell : teal);
  }
  skiff(51.794, 1.519, 1.827, tile);
  skiff(55.795, 2.504, 1.454, teal);

  // Streets follow the metatile widths. Keep the broad sandy band over
  // the beach underpaint and off the grassy path to the two cliff experts.
  path(
    [
      [-8, 16.213],
      [9, 16.543],
      [39.922, 16.52],
    ],
    1.04,
  );
  path(
    [
      [8.38, 8.595],
      [28, 8.451],
      [42.087, 8.632],
    ],
    1.018,
  );
  path(
    [
      [31.549, 8.496],
      [31.463, 16.7],
      [31.582, 25.35],
    ],
    1.121,
  );
  path(
    [
      [8.004, 25.541],
      [27.698, 25.52],
      [42.327, 25.443],
    ],
    1.035,
  );
  path(
    [
      [8.027, 25.385],
      [7.469, 32.998],
      [9.02, 34.1],
      [15.337, 34.109],
    ],
    1.141,
  );
  path(
    [
      [42, 25.399],
      [46.062, 24.123],
      [48.822, 22.153],
      [51.31, 21.523],
    ],
    0.535,
  );
  path(
    [
      [39.491, 16.478],
      [42.272, 17.769],
      [45.602, 18.529],
    ],
    0.577,
  );
  path(
    [
      [41.824, 8.491],
      [48.306, 7.464],
      [54.74, 7.501],
    ],
    0.72,
  );
  path(
    [
      [53.01, 16.335],
      [55.577, 17.947],
      [55.449, 22.612],
    ],
    0.942,
  );
  path(
    [
      [52.419, 24.89],
      [61.642, 26.216],
    ],
    3.957,
  );
  path(
    [
      [7.055, 31.544],
      [17.087, 31.832],
    ],
    1.386,
  );
  path(
    [
      [66.4, 24.6],
      [67.749, 17.674],
      [67.071, 4],
    ],
    7.139,
  );
  path(
    [
      [60.38, 4],
      [61.834, 15.039],
      [59.959, 26.946],
    ],
    2.15,
  );
  path(
    [
      [6.651, 33.858],
      [17.53, 33.438],
    ],
    2.62,
  );
  path(
    [
      [8.633, 35.433],
      [14.401, 35.989],
    ],
    0.987,
  );
  path(
    [
      [75, 0.4],
      [77.439, 3.393],
    ],
    2.764,
  );
  path(
    [
      [35.5, 31.289],
      [43.838, 31.428],
    ],
    2.026,
  );
  for (const { x, z, to } of map.warps) {
    if (to === "24.23") continue;
    const end = z <= 6 ? 8.57 : z <= 15 ? 16.51 : z <= 24 ? 25.5 : 34.35;
    path(
      [
        [x, z],
        [x, end],
      ],
      to === "13.16" || to === "13.4" ? 1.279 : 0.721,
    );
  }

  function chip(x, y, z, w, d, c, angle = 0) {
    const g = patch(x, z, true),
      k = g.p.length / 3,
      n = 7;
    for (let j = 0; j < n; j++) {
      const a = (j * turn) / n,
        u = w * range(0.79, 1.09) * cos(a),
        v = d * range(0.81, 1.073) * sin(a);
      point(
        g,
        x + u * cos(angle) - v * sin(angle),
        y,
        z + u * sin(angle) + v * cos(angle),
        c,
        0.874 + 0.182 * cos(a),
      );
    }
    for (let i = 1; i < n - 1; i++) g.i.push(k, k + i + 1, k + i);
  }
  function avenue(x, z, length, vertical = false) {
    // Fragments of a double kerb, sunk individually into the sandy verge.
    for (const s of sides) {
      for (let j = 0; j < length;) {
        const span = range(0.17, 0.491),
          l = j + span * 0.5;
        const v = s * (0.91 + 0.047 * sin(l * 1.14) + jitter(0.037)),
          u = x + (vertical ? v : l),
          b = z + (vertical ? l : v);
        const X = round(u),
          Z = round(b);
        j += span + range(0.028, 0.102);
        if (
          map.solid(X, Z) ||
          (vertical
            ? [9, 16, 25].some((t) => abs(t + 0.3 - b) < 1.334)
            : abs(u - 31.5) < 1.451 || map.warps.some((p) => abs(p.x - u) < 1.124 && abs(p.z - b) < 2.555))
        )
          continue;
        if (random() < 0.28) continue;
        chip(
          u,
          0.015 + jitter(0.003),
          b,
          span * 0.58,
          range(0.06, 0.155),
          pick([butter, 0xe4a560, 0xf9d790, 0xc98d55]),
          (vertical ? PI * 0.5 : 0) + jitter(0.17),
        );
        for (let i = 0; i < 4; i++)
          chip(
            u + jitter(0.292),
            0.009,
            b + jitter(0.219),
            range(0.021, 0.086),
            0.042,
            pick([sand, clay, butter]),
          );
      }
    }
  }
  avenue(0.362, 16.47, 39.49);
  avenue(8.803, 8.582, 33.41);
  avenue(8.511, 25.541, 33);
  avenue(31.518, 8.897, 16.588, true);
  function compass(x, z, r) {
    const g = patch(x, z, true);
    for (let j = 0; j < 32; j++) {
      const a = (turn * j) / 32;
      const p = (d, t, y) => [x + r * d * sin(t), y, z - r * d * cos(t)];
      for (const [l, b, c] of [
        [0, 0.731, 0xf7d193],
        [0.735, 0.779, cedar],
        [0.78, 0.941, j % 2 ? teal : shell],
        [0.943, 1, honey],
      ]) {
        const pts = [p(l, a, 0.016), p(b, a, 0.016), p(b, a + 0.194, 0.016)];
        if (l) pts.push(p(l, a + 0.194, 0.016));
        face(c, pts.reverse(), true);
      }
      if (j % 4) continue;
      for (const s of sides) {
        const k = point(g, x, 0.024, z, butter);
        point(g, ...p(j % 8 ? 0.47 : 0.697, a, 0.024), s < 0 ? clay : deep);
        point(g, ...p(0.213, a + (s * PI) / 8, 0.024), s < 0 ? tile : teal);
        g.i.push(k, k + (s < 0 ? 1 : 2), k + (s < 0 ? 2 : 1));
      }
    }
    chip(x, 0.032, z, r * 0.118, r * 0.118, gold);
  }
  compass(31.509, 16.482, 1.241);
  compass(31.495, 25.52, 0.936);
  compass(27, 8.586, 0.854);

  // Splayed cheek walls do the climbing. Keep the centre of the steps
  // close to the fixed actor plane, including the transition at each end.
  function stair(x, z, length, width, rail = true) {
    const count = round(length * 4);
    for (let j = 0; j < count; j++) {
      const t = j / count,
        a = z + (t + 0.5 / count) * length,
        top = 0.027 + 0.074 * (1 - t);
      slab(
        x,
        top * 0.5 - 0.005,
        a,
        width,
        top + 0.01,
        length / count - 0.009,
        j % 2 ? 0xf7d99a : butter,
        0.028,
      );
      face(
        clay,
        [
          [x - width / 2, top + 0.004, a + 0.086],
          [x + width / 2, top + 0.004, a + 0.086],
          [x + width / 2, top + 0.004, a + 0.058],
          [x - width / 2, top + 0.004, a + 0.058],
        ],
        true,
      );
      for (const s of sides) {
        const u = x + s * (width * 0.5 - 0.167);
        face(
          t % 1 < 0.5 ? sea : teal,
          [
            [u - 0.053, top + 0.006, a + 0.112],
            [u + 0.053, top + 0.006, a + 0.112],
            [u + 0.053, top + 0.006, a - 0.112],
            [u - 0.053, top + 0.006, a - 0.112],
          ],
          true,
        );
      }
    }
    if (!rail) return;
    for (const s of sides) {
      const a = x + s * (width * 0.5 + 0.406);
      for (let j = 0; j < count; j++) {
        const t = j / count,
          y = 1.094 - 0.77 * t,
          v = z + (t + 0.5 / count) * length;
        slab(a, y / 2, v, 0.731, y, length / count + 0.005, clay);
        slab(a, y, v, 0.829, 0.111, length / count + 0.009, shell);
        if (j % 2 === 0) rod([a, y, v], [a, y + 0.391, v], 0.042, bronze);
      }
      rod([a, 1.55, z - 0.063], [a, 0.702, z + length + 0.026], 0.058, walnut, 8);
      lantern(a + s * 0.289, 1.028, z + 0.35, x > 50 ? 0.491 : 0.811);
      bouquet(a, 0.421, z + length - 0.183, 0.291, rose);
    }
  }
  stair(11.5, 5.385, 3.136, 2.038, false);
  stair(31.5, 10.52, 2.947, 2.018);
  stair(55.5, 19.525, 1.973, 2.017);

  // Timber landing and breakwater. Vary butt joints and pin the boards
  // to the joists. The inner pier meets clear water at x=19.
  function dock(x, z, w, d, rows) {
    for (let i = 0; i < rows; i++) {
      const h = d / rows,
        v = z + h * (i + 0.5);
      for (let u = x; u < x + w - 0.001;) {
        const a = min(x + w - u, range(1.882, 3.374));
        const l = x + w - u - a < 0.553 ? x + w - u : a;
        const c = pick([0xcb8051, 0xdb985d, 0xf3b577, 0xd6925e, 0xe5a359]);
        const y = 0.028 + jitter(0.003);
        face(
          walnut,
          [
            [u, 0.014, v + h / 2],
            [u + l, 0.014, v + h / 2],
            [u + l, 0.014, v - h / 2],
            [u, 0.014, v - h / 2],
          ],
          true,
        );
        const X = u + l - 0.014,
          Y = v + h / 2 - 0.009,
          B = v - h / 2 + 0.009;
        face(
          c,
          [
            [u + 0.011, y, Y, 0.89],
            [X, y, Y, 0.87],
            [X, y, B, 1.126],
            [u + 0.011, y, B, 1.04],
          ],
          true,
        );
        for (const s of sides) {
          const t = u + l / 2 + s * (l / 2 - 0.075);
          chip(t, y + 0.007, v, 0.027, 0.025, walnut);
          const m = v + s * h * 0.198;
          face(
            tint(c, s < 0 ? 0.81 : 1.11),
            [
              [u + 0.173, y + 0.004, m],
              [u + l * 0.637, y + 0.004, m + 0.023],
              [u + l - 0.133, y + 0.004, m - 0.006],
            ],
            true,
          );
        }
        u += l;
      }
    }
  }
  dock(6.49, 31.471, 11.988, 4.043, 12);
  dock(8.512, 35.517, 5.973, 1.029, 3);
  dock(15.493, 28.49, 4.005, 3.006, 9);

  function ropeFence(x, z, X, Z, n) {
    for (let j = 0; j <= n; j++) {
      const u = lerp(x, X, j / n),
        v = lerp(z, Z, j / n);
      lathe(
        u,
        0,
        v,
        [
          [0, 0.114, ink],
          [0.695, 0.1, cedar],
          [0.733, 0.112, butter],
          [0.776, 0.114, shell],
          [0.821, 0.101, walnut],
          [0.873, 0.099, honey],
        ],
        8,
      );
      if (j)
        line(
          curve(7, (t) => [
            u - ((1 - t) * (X - x)) / n,
            0.756 - 0.116 * sin(t * PI),
            v - ((1 - t) * (Z - z)) / n,
          ]),
          0.025,
          butter,
        );
    }
  }
  ropeFence(14.352, 36.079, 18.072, 36.079, 4);
  ropeFence(18.061, 32.05, 18.061, 36.046, 4);
  ropeFence(4.154, 35.181, 5.221, 35.181, 1);
  ropeFence(5.623, 36.017, 8.156, 36.017, 3);
  ropeFence(8.344, 36.961, 13.862, 36.961, 5);
  ropeFence(16.018, 28.017, 24.901, 28.017, 9);
  ropeFence(9.049, 28.077, 15.48, 28.077, 7);
  ropeFence(16.035, 31.267, 19.093, 31.267, 3);
  ropeFence(49.19, 2.32, 52.825, 2.32, 4);
  ropeFence(53.316, 3.313, 57.11, 3.313, 4);

  function quay(x, z, dry) {
    const r = range(0.11, 0.231),
      h = range(0.294, 0.336);
    course(
      x,
      z,
      [
        [-0.097, 1.017, 1.023, r, ink],
        [0.112, 1.025, 0.999, r, 0x80584c],
        [h - 0.061, 1, 0.997, r, clay],
        [h, 1.04, 1.02, 0.085, walnut],
      ],
      1,
    );
    slab(x, h + 0.027, z, 0.984, 0.119, 1.016, dry ? sand : 0xdeae77);
    if (!dry) {
      for (const s of sides) {
        const u = x + s * 0.249;
        slab(u, 0.147, z + 0.49, 0.369, 0.212, 0.125, s < 0 ? 0xaf7250 : 0xc18258);
      }
    }
  }
  function gardenRail(x, z) {
    const prev = map.tile(x - 1, z),
      next = map.tile(x + 1, z);
    const start = prev < 0x250 || prev > 0x254,
      end = next < 0x250 || next > 0x254;
    const a = start ? -0.391 : -0.504,
      b = end ? 0.391 : 0.504;
    slab(x, 0.172, z, 0.999, 0.391, 0.629, clay, 0.094);
    slab(x, 0.352, z, 1.001, 0.079, 0.701, butter);
    for (const y of [0.518, 0.728]) rod([x + a, y, z - 0.117], [x + b, y, z - 0.117], 0.044, sea, 6);
    if (start || end || x % 2 === 0) {
      const u = x + (start ? a : end ? b : 0);
      post(u, 0.371, z - 0.108, 0.544, 0.091);
      bead(u, 0.961, z - 0.113, 0.097, 0.095, 0.096, teal);
      if (start && [8, 15, 27, 33].includes(x)) lantern(u, 0.966, z - 0.113, 0.521);
    }
    for (let j = 0; j < 3; j++)
      bouquet(x - 0.324 + j * 0.332, 0.409, z + 0.122, 0.207, (x + j) % 4 ? rose : lemon);
  }
  function outcrop(x, z, h, wet = false, r = 0.648, cap = true) {
    coast.rock({ x, z, h, r, warm: wet ? 0 : 0.4, cap: cap ? 1 : 0 });
  }

  // One-way banks in the eastern gardens are low and asymmetric. A pale
  // broken lip faces the landing side, a tufted bank faces the take-off.
  function ledge(x, z, t) {
    const dx = t === 0x86 ? 1 : t === 0x85 ? -1 : 0,
      dz = dx ? 0 : 1;
    const g = patch(x, z);
    for (let j = 0; j < 4; j++) {
      const k = g.p.length / 3;
      for (const a of [j * 0.25 - 0.5, j * 0.25 - 0.253]) {
        for (const [d, h, c] of [
          [-0.449, 0, fern],
          [-0.135, 0.138, grass],
          [0.178, 0.221, lime],
          [0.23, 0.215, sand],
          [0.198, 0.143, clay],
          [0.322, 0.014, walnut],
        ]) {
          point(g, x + d * dx + a * dz, h + 0.019 * cos(a * 9 + x), z + d * dz - a * dx, c);
        }
      }
      for (let i = 0; i < 5; i++) quad(g, k + i, k + 1 + i, k + 7 + i, k + 6 + i);
    }
    if ((x + z) % 3 === 0) leaves(x - 0.207 * dx, 0.083, z - 0.207 * dz, 0.168, 6);
  }
  const forest = (x, z) => {
    const t = map.tile(x, z);
    return map.solid(x, z) && t >= 0x1d4 && t <= 0x1f3;
  };
  const hiddenStone = (x, z) => (x === 36 && z === 31) || (x === 61 && z === 7) || (x === 64 && z === 31);
  for (let z = 0; z < map.height; z++)
    for (let x = 0; x < map.width; x++) {
      const t = map.tile(x, z);
      if (t === 4) {
        for (let i = 0; i < 26; i++)
          flower(x + jitter(0.493), z + jitter(0.411), pick([rose, lemon, salt, blush]));
      }
      if (!map.solid(x, z)) continue;
      if (forest(x, z)) {
        if ([0x1d4, 0x1d6].includes(t)) {
          const a = x + 0.5 + jitter(0.084),
            b = z + 0.5 + jitter(0.07);
          // The shared crown spreads just over two tiles at full size.
          // Trim overhangs on narrow lanes, especially on the camera side.
          let size = range(0.813, 1.086);
          for (let i = x - 3; i <= x + 4; i++)
            for (let j = z - 4; j <= z + 3; j++) {
              if (map.solid(i, j)) continue;
              const clearance = hypot(a - i, (b - j) * (j < b ? 0.776 : 1));
              size = min(size, 0.156 + 0.223 * clearance);
            }
          tree(a, b, size);
        }
        if (!forest(x, z + 1) || !forest(x + 1, z) || !forest(x - 1, z)) {
          bead(x, 0.115, z, 0.597, 0.251, 0.49, fir);
          bouquet(x, 0.163, z + 0.119, 0.411, pick([blush, lemon, salt]));
          for (let i = 0; i < 6; i++)
            flower(x + jitter(0.522), z + 0.484 + jitter(0.173), pick([butter, salt, rose]));
        }
        continue;
      }
      if (t >= 0x250 && t <= 0x254) {
        gardenRail(x, z);
        continue;
      }
      if (z === 6 && ((x >= 7 && x <= 9) || (x >= 14 && x <= 16))) {
        gardenRail(x, z);
        continue;
      }
      if (t === 0x194 || t === 0xe2) {
        const wet = t === 0x194;
        outcrop(x, z, range(0.49, 0.694), wet, 0.466, false);
        for (const s of sides) {
          const a = x + 0.324 * s;
          outcrop(a, z + 0.211, range(0.165, 0.293), wet, 0.187, false);
          if (hiddenStone(x, z)) bead(a, 0.117, z + 0.341, 0.063, 0.074, 0.064, shell);
        }
        continue;
      }
      if (t === 0x85 || t === 0x86 || t === 0x87 || t === 0x8d) {
        aside([pieces], () => ledge(x, z, t));
        continue;
      }
      if (t === 0xaf || t === 0xcf) continue;
      if (((x === 30 || x === 33) && z >= 11 && z <= 13) || ((x === 54 || x === 57) && z >= 20 && z <= 21))
        continue;
      if (x >= 16 && x <= 19 && z >= 29 && z <= 31) continue;
      if (x >= 66 && x <= 74 && z < 6) continue;
      if (
        (x >= 16 && x <= 24 && z === 28) ||
        (x === 18 && z >= 32 && z <= 36) ||
        (x >= 4 && x <= 17 && z >= 35 && z <= 37)
      ) {
        quay(x, z, true);
        continue;
      }
      if (
        (t >= 0x150 && t <= 0x17e) ||
        (t >= 0xee && t <= 0xef) ||
        t === 0x1fa ||
        t === 0x1fb ||
        t === 0x182 ||
        t === 0x184 ||
        t === 0x242 ||
        t === 0x2cb ||
        (x >= 73 && t <= 0x94)
      ) {
        if (z <= 3 && x <= 58) continue;
        const rock =
          t === 0x150 ||
          t === 0x151 ||
          t === 0x158 ||
          t === 0x159 ||
          t === 0x175 ||
          t === 0x176 ||
          t === 0x17d ||
          t === 0x17e;
        outcrop(
          x + jitter(0.056),
          z + jitter(0.058),
          range(0.58, 1.042) * (rock ? 1 : 1.358),
          true,
          0.686,
          !rock && random() < 0.29,
        );
        if (random() < 0.48) outcrop(x + jitter(0.31), z + 0.361, range(0.225, 0.438), true, 0.23, false);
        continue;
      }
      if ((t >= 0x68 && t <= 0x92) || [0x2b3, 0x2b4, 0x2b5, 0x2a2].includes(t)) {
        const surf = (z >= 28 && x < 35) || z >= 37 || (z < 5 && x >= 35);
        const low = t === 0x82 || t === 0x92 || t === 0x6e || t === 0x6f || t === 0x2b4 || t === 0x2b3;
        const bank = z <= 12 && x <= 58 && !low;
        if (z === 11 && x >= 8 && x <= 33) {
          quay(x, z, false);
          continue;
        }
        const h = range(0.89, 1.11) * (low ? 0.455 : bank ? 1.46 : surf ? 0.685 : 0.923);
        outcrop(x, z, h, surf, 0.663, !surf && !low);
        if (!surf && random() < 0.47) leaves(x + jitter(0.314), 0.027, z + 0.431, 0.31);
      }
    }
  for (const [x, z, h, r] of [
    [5.146, 29.25, 2.616, 1.295],
    [3.166, 25.09, 2.387, 1.357],
    [25.098, 28.29, 1.38, 0.988],
    [33.998, 30.479, 1.916, 0.787],
    [49.029, 26.784, 1.611, 0.686],
    [58.002, 16.373, 1.598, 0.691],
    [57.122, 6.529, 2.034, 0.828],
    [45.67, 4.118, 2.385, 1.241],
    [4.283, 4.641, 2.788, 1.375],
    [64.486, 5.627, 1.808, 0.853],
  ])
    palm(x, z, h, r);
  for (let j = 0; j < 2; j++)
    for (let x = -7; x < 38; x += range(2.273, 3.376)) {
      if (j === 0 && x > 7 && x < 16) continue;
      tree(x, -3.091 - j * 3.048 + jitter(0.411), range(1.053, 1.474));
    }
  for (let z = -4; z < 10; z += 2.37) tree(-2.961 + jitter(0.281), z, 1.089);
  for (const [x, z] of [
    [4.7, 15.2],
    [7, 14.7],
    [14.735, 15.235],
    [22, 15.026],
    [28.354, 15.088],
    [18.465, 18.439],
    [26.936, 18.324],
    [10, 23.84],
    [17.663, 24.001],
    [28.78, 26.908],
    [33.091, 24.31],
    [33.92, 18.15],
    [42.417, 19.1],
    [44.21, 23.18],
    [43.44, 26.4],
    [50.46, 6.36],
    [35, 7.455],
    [31.993, 6.826],
    [22.713, 6.734],
    [7.62, 9.3],
    [48.089, 13.378],
    [56.872, 18.19],
  ]) {
    for (let i = 0; i < 41; i++) {
      const u = x + jitter(0.845),
        v = z + jitter(0.402);
      if (!map.solid(round(u), round(v))) flower(u, v, pick([0xff8b52, rose, salt, lemon]));
    }
  }

  const water = map.water;
  const coves = [
    [76.5, 12.5],
    [76.5, 14.5],
    [77.5, 16.5],
  ];
  function tide(x, z, w, h, base, depth, c, from = 0, to = turn) {
    const g = patch(x, z);
    for (let j = 0; j <= 18; j++) {
      const t = j / 18,
        a = lerp(from, to, t),
        r = 1 + 0.053 * sin(4 * a + x) + 0.024 * cos(a * 7);
      const b = g.p.length / 3;
      for (const s of sides) {
        const d = r + s * depth * (0.134 + 0.847 * sin(t * PI));
        point(g, x + w * cos(a) * d, base, z + h * sin(a) * d, c, s < 0 ? 0.79 : 1.074);
      }
      if (j) quad(g, b - 2, b, b + 1, b - 1);
    }
  }
  function glint(x, y, z, w, h, c) {
    face(c, [
      [x - w, y, z],
      [x + w * 0.198, y + 0.002, z + h],
      [x + w, y, z - h * 0.31],
      [x - w * 0.14, y, z - h],
    ]);
  }
  function starfish(x, z, r) {
    const g = patch(x, z, true),
      b = point(g, x, 0.054, z, butter);
    for (let i = 0; i < 10; i++) {
      const t = (i * PI) / 5 + x,
        l = i % 2 ? 0.351 * r : r;
      point(g, x + cos(t) * l, 0.021, z + sin(t) * l, i % 2 ? tile : coral);
      g.i.push(b, b + 1 + ((i + 1) % 10), b + 1 + i);
    }
  }
  // Sunlit rubble breaks up the silhouette of the seawall. Follow only
  // exposed edges so the details stay on the reef and out of the surf lane.
  for (let z = 0; z < 39; z++)
    for (let x = 0; x < 80; x++) {
      if (!map.solid(x, z) || water(x, z)) continue;
      for (const [dx, dz] of [
        [-1, 0],
        [1, 0],
        [0, 1],
        [0, -1],
      ]) {
        if (!water(x + dx, z + dz) || map.solid(x + dx, z + dz)) continue;
        const u = x + dx * 0.494,
          v = z + dz * 0.494;
        for (let j = 0; j < 3; j++) {
          const t = jitter(0.443),
            r = range(0.07, 0.24);
          coast.rock({ x: u + dz * t + dx * 0.09, z: v + dx * t + dz * 0.09, h: r * 1.3 + 0.08, r });
        }
      }
    }

  // The recess in the north stack faces a one-tile surf warp at (70,5).
  // Keep the throat open down to the water. Stack broken capstones and
  // a crest across the lintel rather than planting a door in the channel.
  function grotto() {
    buildings.push([70, 5]);
    for (let i = 66; i <= 74; i++)
      for (let j = -1; j <= 5; j++) {
        if ((i === 70 && j >= 4) || (j < 0 && i >= 70 && i <= 71)) continue;
        if (j >= 0 && !map.solid(i, j)) continue;
        const t = hypot((i - 70) * 0.263, (j - 2) * 0.186);
        const h = min(
          (i === 70 || i === 71) && j === 3 ? 1.378 : 4,
          max(0.737, 3.65 - t * 2.106) + jitter(0.291),
        );
        if (j >= 4 && abs(i - 70) === 1) continue;
        outcrop(i, j, h, true, j < 3 ? 0.644 : 0.748, j < 4);
        if (j === 5 && abs(i - 70) > 1) outcrop(i + 0.2, j + 0.336, range(0.433, 0.816), true, 0.361, false);
      }
    plate(70, 0.783, 4.307, 1.076, 0x031129, 0.083, 1.364);
    slab(70, 0.791, 4.153, 1.98, 1.666, 0.176, ink);
    face(0x124458, [
      [69.286, 0.023, 4.336],
      [69.283, 0.025, 5.477],
      [70.717, 0.025, 5.477],
      [70.714, 0.023, 4.336],
    ]);
    for (const s of sides) {
      const u = 70 + s * 0.976;
      outcrop(u, 4.813, 2.216, true, 0.481, false);
      lantern(u, 0.48, 5.426, 0.713);
      rod([u, 0, 5.391], [u, 0.642, 5.391], 0.138, ink);
    }
    arch(70, 1.265, 4.949, 0.774, 0.722, 0.415, 0.539, 0x52607a, 11);
    arch(70, 1.27, 5.396, 0.727, 0.672, 0.114, 0.088, deep);
    for (const s of sides) outcrop(70 + s * 1.392, 4.075, 2.341, true, 0.587, true);
    // This boulder bridges the opening at head height.
    coast.rock({ x: 70, z: 3.95, h: 1.5, r: 1.2, cap: 1, y: 1.8 });
    coast.rock({ x: 70, z: 4.6, h: 0.8, r: 0.72, cap: 1, y: 2 });
    plate(70, 2.345, 5.609, 0.432, deep);
    anchor(70, 2.369, 5.68, 0.415, mint);
    for (const s of sides) flag(70 + s * 1.594, 1.279, 4.858, 1.933, 0.877, deep, mint);
  }
  grotto();

  // The map load script swaps three 2-by-2 Wailmer groups in and out.
  // Keep everything tall on the fixed reef. The three frothy eddies and
  // flush floating collars can be crossed once the cartridge opens the way.
  function buoy(x, z, h) {
    lathe(
      x,
      h,
      z,
      [
        [0, 0.242, ink],
        [0.159, 0.329, red],
        [0.32, 0.324, shell],
        [0.448, 0.247, red],
        [0.563, 0.154, deep],
        [0.962, 0.087, deep],
        [1.046, 0.12, gold],
        [1.209, 0.099, lemon],
      ],
      12,
    );
    flag(x, h + 0.933, z, 1.163, 0.726, deep, mint);
    plate(x, h + 0.868, z + 0.135, 0.29, deep);
    anchor(x, h + 0.89, z + 0.192, 0.276, light);
  }
  buoy(76.297, 10.89, 1.033);
  buoy(78.518, 18.916, 0.71);
  for (const [j, [u, v]] of coves.entries()) {
    const start = j * 2.117;
    for (let k = 0; k < 3; k++) {
      const a = start + (k * turn) / 3;
      tide(u, v, 0.982, 0.897, 0.043, 0.048, 0xcbffed, a, a + 1.731);
      tide(u, v, 0.796, 0.739, 0.037, 0.042, 0x53e1db, a - 0.45, a + 0.931);
      for (let i = 0; i < 4; i++)
        glint(u + jitter(0.746), 0.042, v + jitter(0.564), range(0.054, 0.142), 0.026, sky);
    }
    for (const s of sides) {
      const a = u + s * 0.896;
      lathe(
        a,
        0.019,
        v,
        [
          [0, 0.123, ink],
          [0.036, 0.117, red],
          [0.058, 0.092, salt],
          [0.063, 0.056, red],
        ],
        9,
      );
    }
  }

  // The rear wall cells of the sprites belong to the collision footprint
  // even where the roof has receded. Carry the coping past the eaves and
  // finish the back gardens at the exact edge of the walk.
  for (const x of [11, 12, 13, 14, 23, 24, 25, 26]) quay(x, 11, false);
  for (const [left, right, z] of [
    [7, 16, 2],
    [11, 12, 19],
    [36, 41, 21],
    [20, 20, 19],
    [26, 26, 19],
    [4, 4, 10],
    [57, 57, 12],
  ]) {
    for (let x = left; x <= right; x++) {
      slab(x, 0.198, z, 0.994, 0.397, 0.719, clay, 0.116);
      slab(x, 0.384, z, 1.005, 0.093, 0.807, butter);
      for (let j = -1; j <= 1; j++) {
        const u = x + j * 0.327,
          h = range(0.195, 0.294);
        bead(u, 0.438, z, 0.266, h, 0.325, fern, 7);
        bouquet(u, 0.429 + h * 0.573, z - 0.056, 0.284, (j + x) % 4 ? shell : rose);
      }
    }
  }
  // The two moorings on the far inlet are solid water in the header.
  // Rest the ropes on timber fenders and float the launches behind them.
  for (const [x, z, w] of [
    [49, 2, 4],
    [53, 3, 5],
    [9, 28, 7],
    [16, 31, 2],
  ]) {
    slab(x + (w - 1) / 2, 0.083, z, w - 0.044, 0.222, 0.779, walnut, 0.1);
    for (let j = 0; j < w; j++) {
      const u = x + j;
      slab(u, 0.217, z, 0.983, 0.112, 0.811, j % 2 ? honey : cedar, 0.071);
      for (const s of sides) bead(u + s * 0.347, 0.274, z - 0.297, 0.028, 0.023, 0.028, ink, 5);
    }
  }
  for (const [x, z] of [
    [49, 1],
    [50, 1],
    [53, 1],
    [54, 1],
    [57, 2],
    [19, 29],
  ]) {
    lathe(
      x,
      0,
      z,
      [
        [0, 0.214, ink],
        [0.396, 0.186, walnut],
        [0.43, 0.202, shell],
        [0.552, 0.202, shell],
        [0.571, 0.211, red],
        [0.706, 0.184, tile],
        [0.741, 0.149, honey],
      ],
      9,
    );
    if (z < 3) tide(x, z, 0.371, 0.324, 0.031, 0.055, light, 0.392, 4.831);
  }
  const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  for (const { p, c, i, ground } of pieces.values()) {
    if (!i.length) continue;
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    geo.setAttribute("color", new T.Float32BufferAttribute(c, 3));
    geo.setIndex(i);
    geo.computeVertexNormals();
    const mesh = new T.Mesh(geo, material);
    mesh.name = ground ? "Lilycove • shell and sand" : "Lilycove • city and tide";
    if (ground) mesh.userData.fieldMaterial = 1;
    mesh.castShadow = !ground;
    mesh.receiveShadow = true;
    root.add(mesh);
  }
}
