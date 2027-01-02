import { aside } from "../ledgeLand.mjs";
// Route 115 • The strand below the bluffs, the pine headland and the stepped
// limestone shoulder that hides the western mouth of Meteor Falls.
export const name = "Route 115";

// Trainers and the walker on the south lawn. Harvests, pickups and the smash
// rock belong to the cartridge-driven prop pass and are never modelled here.
export const actors = {
  1: 1,
  2: 8,
  3: 4,
  7: 2,
  8: 4,
  9: 8,
  17: 2,
  18: 3,
  19: 2,
  20: 7,
  21: 7,
};

// Water, beach and banks are drawn by shoreline.mjs.
const footing = [
  0x11b, 0x11c, 0x123, 0x124, 0x12b, 0x12c, 0x12d, 0x13d, 0x145, 0x146, 0x152, 0x153, 0x155, 0x15d, 0x170,
];
const bluffs = [0x7c, 0x80, 0x88, 0x89, 0x90, 0x172, 0x177, 0x17a, 0x1a0, 0x1a8];
export const shore = {
  kind: "beach",
  bank: () => () => false,
  firm: (map) => (x, z) => bluffs.includes(map.tile(x, z)),
  sand: (map) => (x, z) => footing.includes(map.tile(x, z)) && !map.water(x, z),
};

export default function route115({ T, root, map, random, tree, path, sign, flower }, lay) {
  const { sin, cos, PI, abs, sqrt, floor, round, min, max, hypot, atan2 } = Math;
  const tau = 2 * PI,
    { width, height } = map;
  const smooth = (x, a, b) => T.MathUtils.smoothstep(x, a, b);
  const range = (a, b) => a + (b - a) * random();
  const jitter = (r) => range(-r, r);
  const pick = (a) => a[floor(random() * a.length)];
  const ivory = 0xfff0cd,
    foam = 0xf4fff6,
    brass = 0xf5b54a,
    teal = 0x237678;
  const timber = 0x7a4a3a,
    moss = 0x6f8f38,
    mint = 0xb9d95a;
  const pigments = new Map();
  function color(c) {
    if (c.isColor) return c;
    if (!pigments.has(c)) pigments.set(c, new T.Color(c));
    return pigments.get(c);
  }
  const mix = (a, b, t) =>
    color(a)
      .clone()
      .lerp(color(b), min(1, max(0, t)));
  const light = (c, k) => color(c).clone().multiplyScalar(k);
  // Repeatable value noise for forms that must agree between passes.
  const hash = (x, z) => {
    const s = sin(x * 127.1 + z * 311.7) * 43758.5453;
    return s - floor(s);
  };
  function noise(x, z) {
    const i = floor(x),
      j = floor(z),
      u = x - i,
      v = z - j;
    const a = u * u * (3 - 2 * u),
      b = v * v * (3 - 2 * v);
    return (
      (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) +
      (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b
    );
  }

  // One indexed surface per five-tile visibility cell. Pigment that lies on
  // the ground receives shade without casting it. Vertices marked for welding
  // share normals across cells, so no seam shows in the long cliffs.
  const patches = new Map(),
    welds = new Map();
  let patch;
  function at(x, z, ground = false) {
    const key = [floor((x + 0.5) / 5), floor((z + 0.5) / 5), +ground].join();
    if (!patches.has(key))
      patches.set(key, { pos: [], rgb: [], index: [], weld: [], shared: new Map(), ground });
    patch = patches.get(key);
  }
  function v(x, y, z, c, l = 1) {
    const p = color(c);
    patch.rgb.push(p.r * l, p.g * l, p.b * l);
    return patch.pos.push(x, y, z) / 3 - 1;
  }
  function weld(k) {
    patch.weld.push(k);
    return k;
  }
  const tri = (a, b, c) => patch.index.push(a, b, c);
  const quad = (a, b, c, d) => patch.index.push(a, b, c, a, c, d);
  function join(lower, upper) {
    for (let i = 0; i < lower.length; i++) {
      const j = (i + 1) % lower.length;
      quad(lower[i], upper[i], upper[j], lower[j]);
    }
  }
  function cap(ring, center) {
    for (let i = 0; i < ring.length; i++) tri(ring[i], center, ring[(i + 1) % ring.length]);
  }

  // Tapered limbs, rails and bindings. The frame is carried through bends.
  function stem(points, radii, c, sides = 6) {
    const pts = points.map((p) => new T.Vector3(...p));
    let axis = new T.Vector3(0, 0, 1),
      last;
    pts.forEach((p, i) => {
      const t = pts[min(i + 1, pts.length - 1)]
        .clone()
        .sub(pts[max(0, i - 1)])
        .normalize();
      if (abs(axis.dot(t)) > 0.97) axis.set(1, 0, 0);
      const u = new T.Vector3().crossVectors(t, axis).normalize();
      axis = new T.Vector3().crossVectors(u, t);
      const r = radii[i] ?? radii,
        tint = Array.isArray(c) ? c[i] : c;
      const ring = Array.from({ length: sides }, (_, k) => {
        const a = (tau * k) / sides;
        const q = p
          .clone()
          .addScaledVector(u, r * cos(a))
          .addScaledVector(axis, r * sin(a));
        return v(q.x, q.y, q.z, tint, 0.88 + 0.12 * sin(a));
      });
      if (last) join(last, ring);
      last = ring;
    });
    const p = pts.at(-1);
    cap(last, v(p.x, p.y, p.z, Array.isArray(c) ? c.at(-1) : c, 1.2));
  }
  function slab(x, y, z, w, h, d, c, bevel = 0.027, angle = 0) {
    const b = min(bevel, w * 0.21, d * 0.21, h * 0.44),
      ca = cos(angle),
      sa = sin(angle);
    const ring = (shrink, dy, l) => {
      const a = w * 0.5 - shrink,
        e = d * 0.5 - shrink,
        r = b - shrink * 0.54;
      return [
        [a - r, e],
        [-a + r, e],
        [-a, e - r],
        [-a, -e + r],
        [-a + r, -e],
        [a - r, -e],
        [a, -e + r],
        [a, e - r],
      ].map(([u, k]) => v(x + ca * u - sa * k, y + dy, z + sa * u + ca * k, c, l));
    };
    const lip = ring(0, h * 0.5 - b, 0.83),
      face = ring(b, h * 0.5, 1.09);
    join(ring(0, -h * 0.5, 0.48), lip);
    join(lip, face);
    cap(face, v(x, y + h * 0.5, z, c));
  }
  // Water-worn stone, seven unequal corners that keep one fracture throughout.
  function lump(x, y, z, w, h, d, c, n = 7, lean = 0, rough = 0.14) {
    const a = random() * tau;
    const rim = Array.from({ length: n }, (_, i) => {
      const t = a + ((i + jitter(0.13)) * tau) / n,
        k = 1 + jitter(rough);
      return [k * cos(t), k * sin(t), jitter(0.07), 1 + jitter(0.13)];
    });
    let prev;
    for (const [e, r, l] of [
      [0.03, 0.74, 0.39],
      [0.41, 1, 0.73],
      [0.85, 0.76, 1.03],
    ]) {
      const next = rim.map(([u, t, b, k]) =>
        v(x + w * u * r + lean * e, y + h * (e + b), z + d * t * r, c, k * l),
      );
      if (prev) join(prev, next);
      prev = next;
    }
    cap(prev, v(x + lean, y + h, z, c, 1.2));
  }
  // Bedded rock. Every profile row is [height, radius, pigment].
  function rock(x, y, z, w, h, d, rows, n = 9, rough = 0.15, lean = 0) {
    const phase = random() * tau,
      large = w > 0.38;
    const rim = Array.from({ length: n }, (_, i) => {
      const a = phase + (tau * (i + jitter(0.16))) / n,
        s = 1 + jitter(rough);
      return [s * cos(a), s * sin(a), jitter(0.38) * rough, range(0.78, 1.15)];
    });
    let prev;
    for (const [e, r, c] of rows) {
      const next = rim.map(([u, t, dy, l]) => {
        const tilt = large ? 0.11 * u * cos(phase) + 0.08 * t * sin(phase) : 0;
        const k = large ? r * (1 + 0.06 * sin(7 * u + 3 * e + phase)) : r;
        return v(x + w * k * u + lean * e, y + h * (e + (dy + tilt) * r), z + d * k * t, c, l);
      });
      if (prev) join(prev, next);
      prev = next;
    }
    const [e, , c] = rows.at(-1);
    cap(prev, v(x + lean, y + h * (e + 0.035), z, c, 1.07));
  }
  function flake(x, y, z, r, d, c, lift = 0.008, angle = 0) {
    const k = v(x, y + lift, z, c, 1.15),
      a = cos(angle),
      b = sin(angle),
      ring = [];
    for (let i = 0; i < 5; i++) {
      const u = cos((i * tau) / 5) * r,
        t = sin((i * tau) / 5) * d;
      ring.push(v(x + u * a - t * b, y, z + u * b + t * a, c, 0.77 + 0.21 * cos((i * tau) / 5)));
    }
    cap(ring, k);
  }
  // Folded blade with a raised midrib.
  function leaf(x, y, z, a, r, h, w, c, bend = 0.04) {
    const ca = cos(a),
      sa = sin(a);
    const p = (u, dy, s, l) => v(x + r * u * ca - w * s * sa, y + dy, z + r * u * sa + w * s * ca, c, l);
    const base = p(0, 0, 0, 0.42),
      tip = p(1, h, 0, 1.35);
    const l = p(0.46, h * 0.59 + bend, 1, 0.82),
      b = p(0.46, h * 0.59 + bend, -1, 0.99);
    const m = p(0.49, h * 0.59 + bend + w * 0.34, 0, 1.15);
    quad(base, l, tip, m);
    quad(base, m, tip, b);
  }
  function tuft(x, y, z, s, hue, count = 9) {
    for (let i = 0; i < count; i++) {
      const t = range(0.15, 0.97);
      leaf(
        x,
        y,
        z,
        2.4 * i + random(),
        s * t,
        s * (1 - 0.8 * t),
        s * range(0.061, 0.16),
        light(hue, range(0.68, 1.22)),
        s * 0.24,
      );
    }
  }
  function bloom(x, y, z, r, c, n = 5) {
    const a = random() * tau;
    for (let j = 0; j < n; j++) leaf(x, y, z, a + (j * tau) / n, r, r * 0.32, r * 0.44, c, 0.17 * r);
    lump(x, y + 0.1 * r, z, r * 0.24, r * 0.36, r * 0.24, brass, 5);
  }

  // ---- Reading the ground -------------------------------------------------
  // The edges repeat beyond the border so the woods, the ridge and the sea
  // carry on into the haze wherever no neighbouring map is attached.
  const inside = (x, z) => x >= 0 && z >= 0 && x < width && z < height;
  function id(x, z) {
    if (x < 0) return 0x170;
    if (z < 0 && x < 2) return x ? 0x88 : 0x123;
    return map.tile(min(width - 1, x), min(height - 1, max(0, z)));
  }
  const solid = (x, z) => !inside(x, z) || map.solid(x, z);
  const open = (x, z) => inside(x, z) && !map.solid(x, z);
  const reefIDs = new Set([
    0x150, 0x151, 0x158, 0x159, 0x175, 0x176, 0x17d, 0x17e, 0x348, 0x349, 0x350, 0x351,
  ]);
  const reef = (x, z) => reefIDs.has(id(x, z)) && !(x === 10 && z === 79);
  const stair = (x, z) => id(x, z) === 0xaf || id(x, z) === 0xcf;
  const free = new Set([0x253, 0x254, 0x25b, 0x25c, 0x255]);
  const stone = (t) =>
    (t >= 0x233 && t <= 0x265) || t === 0x208 || (t >= 0x32a && t <= 0x333) || t === 0x2d6 || t === 0x2d7;
  // Walls of the mountain, and the paler shelves one can stand on.
  const wall = (x, z) => (solid(x, z) && stone(id(x, z)) && !free.has(id(x, z))) || id(x, z) === 0x261;
  const shelf = (x, z) =>
    inside(x, z) &&
    !wall(x, z) &&
    !stair(x, z) &&
    (stone(id(x, z)) || id(x, z) === 0xe8 || (x === 25 && z === 38));
  const bluffIDs = new Set([0x7c, 0x80, 0x88, 0x89, 0x90, 0x172, 0x177, 0x17a, 0x1a0, 0x1a8]);
  const bluff = (x, z) => bluffIDs.has(id(x, z)) || (x === 10 && z === 79);
  const sandIDs = new Set([
    0x11b, 0x11c, 0x123, 0x124, 0x12b, 0x12c, 0x12d, 0x13d, 0x145, 0x146, 0x152, 0x153, 0x155, 0x15d, 0x170,
  ]);
  const strand = (x, z) => sandIDs.has(id(x, z)) || reef(x, z);
  const pine = (x, z) => [0xc6, 0xc7, 0x16, 0x17].includes(id(x, z));
  const lawn = (x, z) => !wall(x, z) && !shelf(x, z) && !bluff(x, z) && !strand(x, z);

  // Highest form that keeps an actor's boots visible from the southern lens.
  // Each column of tiles is judged alone and blended at its sides, since the
  // lens looks due north. A rib beside a path may therefore stand tall.
  function column(i, z) {
    for (let j = floor(z + 0.52); j > z - 9.5 && j >= 0; j--)
      if (z - j - 0.5 > -0.02 && ((open(i, j) && id(i, j) !== 0x261) || id(i, j) === 0x255))
        return min(5.5, 0.28 + 0.8 * (z - j - 0.5));
    return 5.5;
  }
  function sight(x, z) {
    const i = floor(x),
      f = smooth(x - i, 0.34, 0.66);
    return (f < 1 ? column(i, z) * (1 - f) : 0) + (f > 0 ? column(i + 1, z) * f : 0);
  }
  // Distance to the nearest cell outside a union, with the way out of it.
  function escape(x, z, member, r) {
    let d = r * r,
      u = 0,
      t = 0;
    for (let j = round(z) - r; j <= round(z) + r; j++)
      for (let i = round(x) - r; i <= round(x) + r; i++) {
        const a = max(abs(x - i) - 0.5, 0),
          b = max(abs(z - j) - 0.5, 0),
          k = a * a + b * b;
        if (k > d + 1e-6 || member(i, j)) continue;
        const p = a * Math.sign(i - x),
          q = b * Math.sign(j - z);
        if (k < d - 1e-6) {
          d = k;
          u = p;
          t = q;
        } else {
          u += p;
          t += q;
        }
      }
    const l = hypot(u, t);
    return [sqrt(d), l ? u / l : 0, l ? t / l : 0];
  }
  const compass = [
    [-1, 0],
    [0, 1],
    [1, 0],
    [0, -1],
  ];
  function outward(x, z, member) {
    let a = 0,
      b = 0;
    if (abs(x - round(x)) > 0.49 && abs(z - round(z)) > 0.49) {
      for (const i of [-1, 1])
        for (const j of [-1, 1])
          if (!member(round(x + 0.1 * i), round(z + 0.1 * j))) {
            a += i;
            b += j;
          }
    } else
      for (const [u, t] of compass)
        if (!member(round(x + 0.13 * u + 0.003), round(z + 0.13 * t + 0.003))) {
          a += u;
          b += t;
        }
    const l = hypot(a, b) || 1;
    return [a / l, b / l];
  }

  // ---- Suppress meadow blades below sand, stone and cliffs -----------------
  for (let z = -13; z < height; z++)
    for (let x = -13; x < width + 13; x++) {
      const bare = (a, b) => a < width && ((!lawn(a, b) && !bluff(a, b)) || stair(a, b));
      if (!bare(x, z) || z < 0 || x < 0 || map.water(x, z)) continue;
      const start = x;
      while (bare(x + 1, z)) x++;
      // Long, broad strokes in the mountain keep the sampling cheap.
      path(
        [
          [start + 0.05, z],
          [x + 0.06, z],
        ],
        0.6,
      );
    }
  path(
    [
      [26.5, 50.1],
      [26.42, 55],
      [26.6, 60],
      [26.5, 66.9],
    ],
    0.87,
  );
  path(
    [
      [12.3, 5.12],
      [14.1, 5.22],
    ],
    0.78,
  );
  path(
    [
      [21, 80.4],
      [21.06, 78.5],
      [20.7, 77.1],
    ],
    0.9,
  );
  path(
    [
      [31, 63.9],
      [31, 65.1],
    ],
    0.85,
  );

  // ---- Sea and strand -------------------------------------------------------
  // Trace the shoreline inside its own tiles, then soften the square corners.
  const G = 8,
    X0 = -2.5,
    Z0 = -20.5,
    NX = 27 * G,
    NZ = 100 * G + 1;
  function land(x, z) {
    const i = round(x),
      j = round(z),
      u = x - i,
      t = z - j;
    switch (id(i, j)) {
      case 0x170:
        return 0;
      case 0x123:
        return +(u > 0);
      case 0x12b:
        return +(u > 0 && t < 0);
      case 0x12c:
        return +(t < 0);
      case 0x12d:
        return +(u < 0 && t < 0);
      case 0x145:
        return +!(u < 0 && t > 0);
      case 0x146:
        return +!(u > 0 && t > 0);
      case 0x11b:
        return +(u > -0.1 && t > -0.1);
      case 0x11c:
        return +(t > -0.32);
      case 0x152:
      case 0x153:
        return +(t < -0.1);
      case 0x155:
      case 0x15d:
        return +(u > 0.1);
      case 0x172:
        return +(u > -0.2 && t > -0.2);
      default:
        return reef(i, j) ? 0 : 1;
    }
  }
  let mask = new Float32Array(NX * NZ);
  for (let j = 0; j < NZ; j++)
    for (let i = 0; i < NX; i++) mask[i + j * NX] = land(X0 + (i + 0.5) / G, Z0 + (j + 0.5) / G);
  for (let pass = 0; pass < 3; pass++)
    for (const step of [1, NX]) {
      const next = mask.slice();
      for (let k = 3 * NX + 3; k < mask.length - 3 * NX - 3; k++) {
        let s = 0;
        for (let e = -2; e <= 2; e++) s += mask[k + e * step];
        next[k] = s / 5;
      }
      mask = next;
    }
  // Two chamfer sweeps give a signed distance in tiles. Positive is dry.
  const span = [1, -1].map((side) => {
    const d = Float32Array.from(mask, (m) => {
      const e = (m - 0.5) * side;
      return e <= 0 ? 0 : e < 0.13 ? e * 3.2 : 1e3;
    });
    const relax = (k, o, w) => {
      if (d[k + o] + w < d[k]) d[k] = d[k + o] + w;
    };
    for (let j = 1; j < NZ - 1; j++)
      for (let i = 1; i < NX - 1; i++) {
        const k = i + j * NX;
        relax(k, -1, 1);
        relax(k, -NX, 1);
        relax(k, -NX - 1, 1.414);
        relax(k, -NX + 1, 1.414);
      }
    for (let j = NZ - 2; j > 0; j--)
      for (let i = NX - 2; i > 0; i--) {
        const k = i + j * NX;
        relax(k, 1, 1);
        relax(k, NX, 1);
        relax(k, NX + 1, 1.414);
        relax(k, NX - 1, 1.414);
      }
    return d;
  });
  const tide = Float32Array.from(mask, (_, k) => min(60, span[0][k]) / G - min(90, span[1][k]) / G);
  function shore(x, z) {
    const over = min(0, x - X0 - 0.5);
    const a = min(NX - 2.01, max(1, (x - X0) * G - 0.5)),
      b = min(NZ - 2.01, max(1, (z - Z0) * G - 0.5));
    const i = floor(a),
      j = floor(b),
      u = a - i,
      t = b - j,
      k = i + j * NX;
    return (
      (tide[k] * (1 - u) + tide[k + 1] * u) * (1 - t) +
      (tide[k + NX] * (1 - u) + tide[k + NX + 1] * u) * t +
      over
    );
  }
  const reefs = [];
  for (let z = 0; z < height; z++)
    for (let x = -1; x < width; x++) {
      const t = id(x, z);
      if (t === 0x150) reefs.push([x + 0.5, z + 0.5, 0]);
      if (t === 0x348) reefs.push([x + 0.5, z + 0.5, 1]);
      if (t === 0x175 && !bluff(x, z)) reefs.push([x + 0.5, z + 0.5, 2]);
      // Halves cut off by the western border.
      if (x === 0 && t === 0x151) reefs.push([-0.5, z + 0.5, 0]);
      if (x === 0 && t === 0x349) reefs.push([-0.5, z + 0.5, 1]);
      if (x === 0 && t === 0x176) reefs.push([-0.5, z + 0.5, 2]);
    }
  const swell = (x, z) =>
    0.43 * sin(z * 2.6 + 0.71 * x + sin(x * 1.97)) +
    0.28 * sin(x * 2.13 - z * 1.31) +
    0.2 * cos(z * 6.3 + x * 2.4) +
    0.09 * sin(11 * z - 3 * x);
  const harbour = [
    [0.3, 0xd2f4dc],
    [0.68, 0x9fe3cb],
    [1.24, 0x50bfba],
    [2.6, 0x2699ac],
    [6, 0x277ca5],
    [12, 0x265f92],
  ];
  function lagoon(x, z, d) {
    const w = swell(x, z);
    let depth = -d;
    for (const [a, b] of reefs)
      if (abs(a - x) < 5 && abs(b - z) < 5) depth = min(depth, max(0.3, hypot(x - a, z - b) - 0.7));
    const current = sin(0.38 * x + 1.37 * sin(0.33 * z) + 0.19 * z) * 0.69 + 0.31 * cos(x * 0.63 - z * 0.52);
    const reach = depth + 0.4 * w + 0.62 * current;
    const c = mix(0x1a4fa3, 0x2286cd, 0.52 + 0.42 * current)
      .lerp(color(0x0fa9c4), 1 - smooth(reach, 0.8, 5.2))
      .lerp(color(0x5fe0d0), 1 - smooth(reach, 0.1, 2.2))
      .lerp(color(0xbdf2d3), smooth(d, -0.95, 0.02));
    c.multiplyScalar(0.98 + 0.16 * w);
    // Rustboro paints its harbour in broader strokes. Meet it at the border.
    const meet = smooth(z, 71, 79.4);
    if (meet > 0) {
      let e = harbour[0][1];
      for (let k = 1; k < harbour.length; k++) {
        const [p, q] = harbour[k - 1],
          [r, s] = harbour[k];
        if (depth > p) e = mix(q, s, (depth - p) / (r - p));
      }
      c.lerp(color(e), meet * 0.9);
    }
    return c;
  }
  // Shade gathers below the bluffs, and warm ripples cross the open sand.
  function sand(x, z, d) {
    const near = escape(x, z, (a, b) => !bluff(a, b), 2)[0];
    const w = swell(x * 0.8, z * 0.8),
      g = noise(x * 1.7, z * 2.3);
    const comb = sin(z * 15 + 2.4 * sin(x * 1.3) + 3 * noise(x, z)) * smooth(d, 0.7, 1.7);
    const dry = mix(0xeebb7c, 0xffe6ab, 0.35 + 0.52 * g + 0.12 * w);
    const c = mix(0xc58a5e, dry, smooth(d + 0.15 * w, 0.02, 0.85));
    c.lerp(color(0x9a7463), 0.5 * (1 - smooth(near + 0.1 * w, 0.02, 0.62)));
    return c.multiplyScalar(1 + 0.035 * comb + 0.03 * w);
  }
  const level = (x, z, d) => 0.012 + 0.036 * smooth(z, 76, 79.4) * (1 - smooth(d, -0.6, -0.1));
  function strandAt(x, z) {
    const d = shore(x, z);
    const c =
      d < -0.24
        ? lagoon(x, z, d)
        : d > 0.16
          ? sand(x, z, d)
          : lagoon(x, z, d).lerp(sand(x, z, d), smooth(d, -0.24, 0.16));
    return [level(x, z, d), c];
  }
  // Pale scree worn smooth along the way up to the falls and the high ledges.
  const trails = [
    [26.5, 50, 26.4, 47],
    [26.4, 47, 24.5, 42.6],
    [24.5, 42.6, 25.6, 39.4],
    [25.6, 39.4, 27, 37.7],
    [18, 14.5, 18.2, 11],
    [18.2, 11, 19, 9.3],
    [19, 9.3, 26.6, 11],
    [26.6, 11, 26.6, 13.5],
    [28, 11, 28, 7],
    [28, 7, 30.5, 7.3],
    [26.6, 13.5, 23.3, 16.5],
    [23.3, 16.5, 24, 20],
    [24, 20, 27.5, 19.5],
    [27.5, 19.5, 31.5, 16],
  ];
  function sparse(x, z) {
    let d = 9;
    for (const [a, b, p, q] of trails) {
      const i = p - a,
        j = q - b,
        k = min(1, max(0, ((x - a) * i + (z - b) * j) / (i * i + j * j)));
      d = min(d, hypot(x - a - i * k, z - b - j * k));
    }
    return d;
  }
  function scree(x, z) {
    const g = noise(x * 1.3 + 9, z * 1.6),
      f = noise(x * 4.2, z * 5.1),
      worn = 1 - smooth(sparse(x, z) + 0.5 * f, 0.45, 1.25);
    const c = mix(0xb7946f, 0xdabd8a, 0.22 + 0.6 * g + 0.22 * f);
    c.lerp(color(0xf4d9a0), 0.62 * worn);
    c.lerp(color(0xa2a65a), 0.5 * smooth(g + 0.3 * f, 0.82, 1.08) * (1 - worn));
    const [e] = escape(x, z, (a, b) => !wall(a, b), 2);
    c.lerp(color(0x6f5560), 0.66 * (1 - smooth(e, 0, 0.62)));
    return [0.012, c.multiplyScalar(0.97 + 0.06 * sin(z * 8.1 + 1.8 * sin(x * 0.9)))];
  }
  function sheet(x, z, N, sample) {
    const key = sample.name;
    function point(i, j) {
      const k = key + i + "/" + j;
      if (patch.shared.has(k)) return patch.shared.get(k);
      const u = i / N - 0.5 + (0.16 / N) * sin(i * 42.7 + j * 13.95),
        t = j / N - 0.5 + (0.16 / N) * sin(j * 53.1 - i * 7.6);
      const [y, c] = sample(u, t),
        n = v(u, y, t, c);
      patch.shared.set(k, n);
      return n;
    }
    for (let j = z * N; j < (z + 1) * N; j++)
      for (let i = x * N; i < (x + 1) * N; i++)
        quad(point(i, j), point(i, j + 1), point(i + 1, j + 1), point(i + 1, j));
  }
  for (let z = -16; z < height; z++)
    for (let x = -15; x < width; x++) {
      at(x, z, true);
      if (strand(x, z) || (bluff(x, z) && x < 22)) {
        const d = shore(x, z);
        sheet(x, z, d > -1.4 ? 6 : d > -5 ? 4 : 2, strandAt);
      } else if (shelf(x, z) || stair(x, z)) sheet(x, z, 5, scree);
    }

  function fleck(x, z, w, d, c, slant = 0, y = 0.02) {
    const k = v(x - w, y, z - slant, c, 0.82);
    v(x - w * 0.24, y, z + d - 0.24 * slant, c);
    v(x + w, y, z + slant, c, 0.9);
    v(x + w * 0.34, y, z - d + 0.34 * slant, c, 1.1);
    quad(k, k + 1, k + 2, k + 3);
  }

  // ---- Stepped limestone ----------------------------------------------------
  // Broad beds, each with a crumbling riser and a lichen-covered tread. The
  // treads are cut back to the sightline of whoever is standing to the north.
  const cave = map.warps.find((w) => w.to === "24.0");
  const fissures = map.warps.filter((w) => w.to === "24.104");
  // Only the massif itself rises high. Loose ribs keep to shoulder height.
  const core = (x, z) => [-1, 0, 1].every((u) => [-1, 0, 1].every((t) => wall(x + u, z + t)));
  function heft(x, z) {
    let d = 2;
    for (let j = round(z) - 2; j <= round(z) + 2; j++)
      for (let i = round(x) - 2; i <= round(x) + 2; i++) {
        const k = hypot(max(0, abs(x - i) - 0.5), max(0, abs(z - j) - 0.5));
        if (k < d && core(i, j)) d = k;
      }
    return 1 - smooth(d, 0.75, 1.9);
  }
  const R = 6,
    ridge = new Map();
  const courses = [0, 0.58, 0.94, 1.72, 2.06, 2.78, 3.62, 3.98, 4.84, 5.3, 6.2, 7];
  function course(y) {
    let k = 0;
    while (k < courses.length - 2 && y >= courses[k + 1]) k++;
    return [k, (y - courses[k]) / (courses[k + 1] - courses[k])];
  }
  const tread = (y) => {
    const [k, f] = course(max(0, y));
    return courses[k] + (courses[k + 1] - courses[k]) * smooth(f, 0.42, 0.86);
  };
  function brow(i, j) {
    const key = i + 4096 * j;
    if (ridge.has(key)) return ridge.get(key);
    const a = i / R - 0.5,
      b = j / R - 0.5;
    const [d, eu, et] = escape(a, b, wall, 5);
    const [u, t] = d < 0.02 ? outward(a, b, wall) : [eu, et];
    // Rounded buttresses, with a narrow joint between neighbours.
    const along = a * abs(t) + b * abs(u);
    const joint = abs(sin(along * 2.15 + 2.2 * noise(a * 0.6, b * 0.6)));
    const butt = 0.1 + 0.2 * noise(along * 1.05 + 3 * u, 7 * t + 2) - 0.06 * smooth(joint, 0.02, 0.3) + 0.06;
    const back = butt * (1 - smooth(d, 0, 0.55));
    const wob = 0.1 * smooth(d, 0.1, 0.7);
    const x = a - u * back + wob * (hash(i, j) - 0.5),
      z = b - t * back + wob * (hash(j, i) - 0.5);
    const n = noise(a * 0.42 + 4, b * 0.42),
      f = noise(a * 1.5, b * 1.5 + 7),
      g = noise(a * 3.7 + 2, b * 3.7);
    const summit = smooth(hypot((a - 34) * 0.9, b - 29), 9.5, 2);
    const crest = smooth(b, 6, -6);
    const warp = d + 0.8 * (f - 0.5) + 0.3 * (g - 0.5);
    const mass = heft(a, b);
    let y = tread(
      0.66 +
        0.42 * n +
        mass * (0.62 + 0.2 * n + 0.66 * max(0, warp - 0.1)) +
        1.7 * summit +
        1.1 * crest * smooth(a, 17, 22),
    );
    y += 0.11 * (f - 0.5) + 0.07 * (g - 0.5);
    // The falls entrance is held under one high, unbroken shoulder.
    const hood = max(abs(a - cave.x) - 2.1, abs(b - cave.z + 1) - 1.6);
    y = max(y, (3.05 + 0.4 * f) * (1 - smooth(hood, -0.35, 1.1)));
    for (const w of fissures) if (abs(a - w.x) < 1.5 && abs(b - w.z) < 0.7) y = max(y, 1.9 + 0.3 * f);
    for (const w of map.signs)
      if (id(w.x, w.z) === 0x208 && abs(a - w.x) < 1.1 && abs(b - w.z) < 0.7) y = max(y, 1.02 + 0.3 * f);
    const clear = sight(a, b);
    if (y > clear) {
      const step = 0.5,
        q = (clear - 0.02) / step,
        k = floor(q);
      y = max(0.24, clear - 0.02 - 0.45 * step * (q - k - smooth(q - k, 0.4, 0.9))) + 0.04 * (g - 0.5);
    }
    const p = { x, z, y, u, t, d, joint, f, g, n, a, b };
    ridge.set(key, p);
    return p;
  }
  // Warm khaki stone drifts into Route 114's copper towards the shared border.
  const copper = (x) => smooth(x, 34, 40);
  const tone = (a, b, x) => mix(a, b, copper(x));
  const layers = [
    [0.1, 0x8c6c62],
    [0.4, 0xb0896a],
    [0.52, 0x6d5462],
    [0.62, 0xe8cc98],
    [0.94, 0xcfa97c],
    [1.01, 0xf0d9a6],
  ];
  function bedding(y, x) {
    const [k, f] = course(y);
    const c = layers.find((e) => f <= e[0])?.[1] ?? 0xf0d9a6;
    return tone(c, 0xc97a45, x - 2).multiplyScalar(0.93 + 0.12 * hash(k, 3));
  }
  function capTint(p, steep) {
    const lichen = smooth(p.n * 0.6 + p.f * 0.55, 0.42, 0.72);
    const top = tone(0xd8bf8d, 0xe2ab6b, p.a)
      .clone()
      .lerp(tone(0x9aa353, 0xb98f45, p.a), 0.78 * lichen);
    top.lerp(color(0xf3dfae), 0.4 * smooth(p.g, 0.62, 0.9));
    return top.lerp(color(0xcfa97c), 0.6 * smooth(steep, 0.5, 1.5)).multiplyScalar(0.93 + 0.15 * p.f);
  }
  // Lower lip, soft shaded seam and proud upper lip of every bed.
  const beds = [],
    levels = [];
  for (let n = 0; n < courses.length - 1; n++) {
    const h = courses[n + 1] - courses[n],
      deep = 0.6 + 0.8 * hash(n, 9);
    for (const [f, o, c] of [
      [0.06, -0.02, 0x8c6c62],
      [0.4, 0.02, 0xb0896a],
      [0.44, -0.05 * deep, 0x6d5462],
      [0.52, -0.05 * deep, 0x745a62],
      [0.56, 0.05 * deep, 0xe8cc98],
      [0.94, 0.06 * deep, 0xcfa97c],
      [0.985, 0.02, 0xf0d9a6],
    ])
      beds.push([n, courses[n] + f * h, o, c]);
    for (const [f] of layers.slice(0, -1)) levels.push(courses[n] + f * h);
  }
  // Slice the risers along the same bedding planes as the outer faces.
  function strata(a, b, c) {
    let poly = [a, b, c].map((p) => [p.x, p.y, p.z]);
    // Opaque backing, in case quantized slices leave a pinhole.
    tri(...poly.map((p) => v(p[0], p[1] - 0.025, p[2], 0x94705f)));
    const low = min(a.y, b.y, c.y),
      high = max(a.y, b.y, c.y),
      dip = 0.1 * sin(a.a * 0.5 + a.b * 0.37);
    const face = [...levels.map((y) => y + dip).filter((y) => y > low + 0.004 && y < high - 0.004), 99];
    const l = 0.84 + 0.3 * hash(floor(a.a * 1.7 + a.b * 1.3), floor(low * 3));
    for (const y of face) {
      const under = [],
        over = [];
      for (let i = 0; i < poly.length; i++) {
        const p = poly[i],
          q = poly[(i + 1) % poly.length];
        if (p[1] <= y) under.push(p);
        else over.push(p);
        if (p[1] <= y !== q[1] <= y) {
          const f = (y - p[1]) / (q[1] - p[1]),
            m = p.map((e, k) => e + (q[k] - e) * f);
          under.push(m);
          over.push(m);
        }
      }
      if (under.length > 2) {
        const mid = under.reduce((t, p) => t + p[1], 0) / under.length - dip;
        const tint = bedding(max(0, mid), a.a);
        const k = under.map((p) => weld(v(...p, tint, l)));
        for (let i = 2; i < k.length; i++) tri(k[0], k[i - 1], k[i]);
      }
      poly = over;
      if (poly.length < 3) break;
    }
  }
  function crag(x, z, N) {
    const S = R / N;
    const top = (i, j) => {
      const key = "c" + i + "/" + j;
      if (!patch.shared.has(key)) {
        const p = brow(i, j);
        const steep =
          hypot(brow(i + 1, j).y - brow(i - 1, j).y, brow(i, j + 1).y - brow(i, j - 1).y) * R * 0.5;
        patch.shared.set(key, weld(v(p.x, p.y, p.z, capTint(p, steep))));
      }
      return patch.shared.get(key);
    };
    for (let j = z * R; j < (z + 1) * R; j += S)
      for (let i = x * R; i < (x + 1) * R; i += S) {
        // Split along the shallower diagonal so the risers stay crisp.
        const q = [
            [i, j],
            [i, j + S],
            [i + S, j + S],
            [i + S, j],
          ],
          p = q.map((e) => brow(...e));
        const sets =
          abs(p[0].y - p[2].y) < abs(p[1].y - p[3].y)
            ? [
                [0, 1, 2],
                [0, 2, 3],
              ]
            : [
                [0, 1, 3],
                [1, 2, 3],
              ];
        for (const set of sets) {
          const y = set.map((e) => p[e].y);
          if (max(...y) - min(...y) > (0.8 * S) / R) strata(...set.map((e) => p[e]));
          else tri(...set.map((e) => top(...q[e])));
        }
      }
    for (const [u, t] of compass) {
      if (wall(x + u, z + t)) continue;
      const x0 = x + u * 0.5 - t * 0.5,
        z0 = z + t * 0.5 + u * 0.5,
        dx = t,
        dz = -u;
      let last, old;
      const door = id(x, z) === 0x261;
      for (let k = 0; k <= R; k++) {
        const a = x0 + (dx * k) / R,
          b = z0 + (dz * k) / R;
        const p = brow(round((a + 0.5) * R), round((b + 0.5) * R)),
          row = [],
          ys = [];
        const back = hypot(p.x - a, p.z - b),
          dip = 0.1 * sin(a * 0.5 + b * 0.37);
        // Ledges swell and pinch out along the face, never running true.
        const corner = abs(p.u * p.t) > 0.01,
          side = corner ? 0 : u + 3 * t;
        const run = corner ? a + b : a * abs(t) + b * abs(u);
        for (let e = -1; e < beds.length; e++) {
          const [n, g, out, c] = e < 0 ? [0, 0, 0, 0] : beds[e];
          const over = e >= 0 && g + dip > p.y - 0.05;
          let y = e < 0 ? -0.06 : max(0.01, min(p.y, g + dip + 0.05 * sin(run * 2.3 + n)));
          if (over) y = p.y;
          if (door) y = max(1.5, y);
          // Courses split into unequal blocks, offset from bed to bed.
          const block = hash(floor(run * 1.5 + n * 0.43 + noise(a, b + n)), n * 7 + side);
          const proud = smooth(noise(run * 0.9 + n * 5.3, n * 3.1 + side), 0.2, 0.62);
          let o = over ? 0 : back * (1 - (y / p.y) ** 2) + out * (0.25 + 1.15 * proud) + 0.2 * (block - 0.5);
          o = min(o, back + 0.06);
          const tint = over
            ? capTint(p, 0.3).lerp(color(0xf7e4b4), 0.35)
            : (e < 0 ? color(0x4b3a4c) : tone(c, 0xc06a3c, a - 2).lerp(color(0xb58f6e), 0.72 * (1 - proud)))
                .clone()
                .multiplyScalar(0.82 + 0.3 * block + 0.12 * (p.g - 0.5));
          // A cool mineral seam bleeds out through the bedding on either
          // side of the vault, breaking up the long ochre stripes.
          const seam = y - 1.91 - 0.32 * (a - cave.x) - 0.18 * sin(2 * a);
          const stain = 1 - smooth(hypot((a - cave.x) / 4, (b - cave.z) / 2, seam / 1.55), 0.22, 1);
          if (stain) tint.lerp(color(n % 2 ? 0x405068 : 0x527483), 0.72 * stain);
          row.push(weld(v(p.x + p.u * o, y, p.z + p.t * o, tint)));
          ys.push(over ? 1 : 0);
          if (over) break;
        }
        // Where a tall column meets a short one, the beds pinch out together.
        const real = row.length;
        while (row.length <= beds.length) {
          const c = beds[row.length - 1][3];
          row.push(weld(v(p.x, p.y, p.z, tone(c, 0xc06a3c, a - 2).lerp(color(0xb58f6e), 0.4))));
        }
        if (last)
          for (let e = 1; e < max(real, old); e++) {
            const [A, B, C, D] = [last[e - 1], row[e - 1], row[e], last[e]];
            if (e < real) tri(A, B, C);
            if (e < old) tri(A, C, D);
            else if (e < real && e === old) tri(A, C, D);
          }
        last = row;
        old = real;
      }
    }
  }
  const rubble = [0xb18a66, 0x94705f, 0xd8b684, 0xc39d72];
  const wallAt = (x, z) => x > 14 && x <= 39 + (z > 39 ? 7 : 0) && wall(x, z);
  for (let z = -13; z < 52; z++)
    for (let x = 15; x < 47; x++) {
      if (!wallAt(x, z)) continue;
      at(x, z);
      const far = z < -1 || x > 40 || (x > 32 && z > 14 && z < 33);
      crag(x, z, far ? 3 : 6);
    }
  // Talus at the foot of each face. Most of it lies within the wall's tile.
  const gate = (x, z) =>
    stair(x, z) ||
    id(x, z) === 0x261 ||
    id(x, z) === 0xe8 ||
    id(x, z) === 0x208 ||
    fissures.some((w) => abs(w.x - x) < 0.6 && abs(w.z + 0.5 - z) < 1);
  for (let z = 0; z < 50; z++)
    for (let x = 15; x < 40; x++) {
      if (!wall(x, z) || gate(x, z)) continue;
      for (const [u, t] of compass) {
        if (wall(x + u, z + t) || gate(x + u, z + t) || !inside(x + u, z + t)) continue;
        at(x, z);
        const n = random() < 0.55 ? 4 : 2,
          m = jitter(0.32);
        for (let k = 0; k < n; k++) {
          const s = k ? range(0.05, 0.13) : range(0.13, 0.25),
            e = m + jitter(0.2);
          const a = x + u * (0.5 + 0.02 - 0.3 * s) + t * e,
            b = z + t * (0.5 + 0.02 - 0.3 * s) + u * e;
          lump(a, -0.03, b, s, s * range(0.8, 1.4), s * 0.86, tone(pick(rubble), 0xc07c4c, x), k ? 5 : 7);
        }
        if (random() < 0.4)
          tuft(
            x + u * 0.5 + t * m,
            0.01,
            z + t * 0.5 + u * m,
            range(0.16, 0.3),
            pick([moss, 0xa3a94a, 0x86963c]),
            7,
          );
      }
    }

  // Spurs of harder stone stand loose on the shelves. Bouldering country.
  const limestone = [
    [0, 0.92, 0x5c4657],
    [0.1, 1, 0x7f6262],
    [0.27, 0.95, 0xa57f64],
    [0.31, 0.99, 0xe0c08c],
    [0.36, 0.88, 0x856661],
    [0.58, 0.83, 0xb48c69],
    [0.62, 0.86, 0xe6c892],
    [0.68, 0.72, 0x927062],
    [0.88, 0.52, 0xc6a477],
    [1, 0.27, 0xeed7a5],
  ];
  const spire = [
    [0, 1, 0x5c4657],
    [0.08, 1.03, 0x7f6262],
    [0.2, 0.9, 0xa57f64],
    [0.235, 0.97, 0xe8cc98],
    [0.36, 0.92, 0xcfa97c],
    [0.38, 0.8, 0x745a62],
    [0.45, 0.78, 0x856661],
    [0.475, 0.86, 0xe8cc98],
    [0.6, 0.78, 0xc7a077],
    [0.62, 0.64, 0x745a62],
    [0.69, 0.62, 0x927062],
    [0.71, 0.7, 0xe6c892],
    [0.85, 0.56, 0xc6a477],
    [0.93, 0.4, 0xdcc08e],
    [1, 0.18, 0xf2dfae],
  ];
  const cobble = [
    [0, 0.86, 0x5c4657],
    [0.3, 1, 0x9a7864],
    [0.62, 0.88, 0xbd9871],
    [0.9, 0.52, 0xddc08c],
  ];
  function boulder(x, z, s, h, rows = cobble) {
    rock(x, -0.05, z, s, h, s * 0.92, rows, 9, 0.13, jitter(0.05));
    for (let i = 0; i < 4; i++) {
      const a = random() * tau,
        r = range(0.05, 0.12);
      lump(x + s * 1.02 * cos(a), -0.02, z + s * 0.98 * sin(a), r, r, r * 0.85, pick(rubble), 5);
    }
  }
  for (let z = 0; z < 48; z++)
    for (let x = 15; x < 40; x++) {
      const t = id(x, z);
      if (!inside(x, z)) continue;
      if (t === 0x255) {
        at(x, z);
        boulder(x, z, 0.43, range(0.6, 0.74));
        // Chalk from the climbers' hands, a little crash of thyme at the base.
        for (let i = 0; i < 4; i++)
          tuft(x + jitter(0.32), 0.01, z + range(0.2, 0.4), range(0.14, 0.24), pick([moss, 0x9ca545]), 6);
        if (random() < 0.6) tuft(x + jitter(0.1), 0.56, z - 0.06, 0.2, 0x9aa54a, 7);
      }
      if (t === 0x253) {
        const X = x + 0.5,
          Z = z + 0.5;
        at(X, Z);
        const lean = jitter(0.1);
        rock(X + 0.06, -0.07, Z - 0.02, 0.66, 1.55, 0.6, spire, 13, 0.17, lean);
        rock(X - 0.42, -0.06, Z + 0.22, 0.46, 1.02, 0.5, spire, 10, 0.17, -0.08);
        rock(X + 0.5, -0.06, Z + 0.3, 0.38, 0.72, 0.42, spire, 9, 0.17, 0.07);
        rock(X + 0.02, -0.06, Z + 0.56, 0.36, 0.42, 0.3, cobble, 8, 0.15);
        for (let i = 0; i < 9; i++) {
          const a = random() * tau,
            r = range(0.05, 0.15);
          lump(X + 0.93 * cos(a), -0.02, Z + 0.9 * sin(a), r, r, r * 0.85, pick(rubble), 5);
          if (i % 3 === 0) tuft(X + 0.86 * cos(a), 0.01, Z + 0.84 * sin(a), range(0.18, 0.3), moss, 7);
        }
        cushion(X - 0.46, 0.93, Z + 0.24, 0.2);
        cushion(X + 0.54, 0.63, Z + 0.32, 0.17);
        tuft(X + lean + 0.06, 1.44, Z, 0.24, 0x9aa54a, 9);
      }
    }
  // Thrift and stonecrop cushions root in the cracks.
  function cushion(x, y, z, s, petals = pick([0xff8fa0, 0xfff0d8, 0xffb740, 0xf46a5c])) {
    lump(x, y - 0.3 * s, z, s * 0.95, s * 0.72, s * 0.85, 0x55802f, 7);
    lump(x + 0.3 * s, y - 0.25 * s, z + 0.35 * s, s * 0.6, s * 0.55, s * 0.55, 0x86a53b, 6);
    tuft(x, y + 0.1 * s, z, s * 1.25, 0x7da23c, 11);
    for (let i = 0; i < 6; i++) {
      const a = i * 2.4,
        r = s * range(0.15, 0.85);
      bloom(x + r * cos(a), y + s * range(0.42, 0.66), z + r * sin(a), s * range(0.17, 0.25), petals);
    }
  }
  // Mats and hanging runners on the finished treads.
  for (let i = 0; i < 270; i++) {
    const a = range(15.4, 39.4),
      b = range(-3, 50);
    if (!wallAt(round(a), round(b))) continue;
    const p = brow(round((a + 0.5) * R), round((b + 0.5) * R));
    if (p.d < 0.22 || (p.y > sight(p.x, p.z) - 0.02 && p.y < 0.55)) continue;
    if (hypot(p.a - cave.x, (p.b - 36.6) * 0.8) < 1.7) continue;
    at(p.x, p.z);
    const room = sight(p.x, p.z - 0.2) - p.y,
      s = min(range(0.17, 0.4), max(0.13, room * 0.5));
    if (random() < 0.52) {
      rock(p.x, p.y - s * 0.5, p.z, s * 1.15, s * 1.35, s, cobble, 8, 0.15, jitter(0.06));
      if (random() < 0.5)
        lump(p.x + s * 1.1, p.y - 0.1, p.z + 0.1, s * 0.5, s * 0.6, s * 0.5, pick(rubble), 6);
      if (random() < 0.5) tuft(p.x - s, p.y - 0.02, p.z + 0.12, s, pick([moss, 0xa9a845]), 8);
    } else cushion(p.x, p.y, p.z, s);
  }
  for (let z = 0; z < 50; z++)
    for (let x = 15; x < 40; x++) {
      if (!wall(x, z) || wall(x, z + 1) || gate(x, z) || gate(x, z + 1) || random() < 0.5) continue;
      const p = brow(round((x + 0.5 + jitter(0.3)) * R), (z + 1) * R);
      if (p.y < 0.75 || (abs(x - cave.x) < 2 && z === 37)) continue;
      at(p.x, p.z);
      for (let r = 0; r < 2; r++) {
        const u = p.x + (r - 0.5) * 0.2 + jitter(0.07),
          len = p.y * range(0.22, 0.6),
          o = 0.13;
        stem(
          [
            [u, p.y - 0.02, p.z - 0.16],
            [u, p.y + 0.03, p.z + 0.04],
            [u, p.y - 0.16, p.z + o + 0.08],
            [u + 0.05, p.y - len, p.z + o + 0.08],
          ],
          [0.012, 0.011, 0.008, 0.004],
          0x4d7434,
          3,
        );
        for (let k = 0; k < 11; k++) {
          const t = k / 10;
          leaf(
            u + 0.05 * t,
            p.y - 0.04 - t * (len - 0.04),
            p.z + o + 0.05 + 0.03 * t,
            (k % 2 ? 0.25 : 2.85) + jitter(0.25),
            0.17 - 0.08 * t,
            -0.07,
            0.075 - 0.025 * t,
            mix(0xa3bd48, 0x4b8040, t),
          );
        }
      }
      tuft(p.x, p.y, p.z - 0.06, 0.24, 0x8fa440, 8);
    }

  // ---- Grass-backed bluffs --------------------------------------------------
  // A sheer rose face towards the sea. The landward side is a soft turf berm.
  const berm = new Map();
  const lip = (x, z) => bluff(x, z) || (stair(x, z) && z > 30 && x < 20);
  // The brink follows a softened outline of the tiles, not their corners. Only
  // solid tiles move, and the stairs and hideouts keep their place.
  const held = map.signs.map((s) => [s.x, s.z]);
  for (let z = 0; z < height; z++) for (let x = 0; x < 22; x++) if (stair(x, z)) held.push([x, z]);
  const low = (x, z) => strand(x, z) || map.water(min(width - 1, max(0, x)), min(height - 1, max(0, z)));
  const share = (t, c) => 1 / (1 + Math.exp((t - c - 0.5) * 3.1)) - 1 / (1 + Math.exp((t - c + 0.5) * 3.1));
  function height01(a, b) {
    let s = 0;
    for (let z = round(b) - 2; z <= round(b) + 2; z++)
      for (let x = round(a) - 2; x <= round(a) + 2; x++) if (!low(x, z)) s += share(a, x) * share(b, z);
    return s;
  }
  function soften(a, b, d, g = 1) {
    const k =
      smooth(g, 0, 0.7) *
      (1 - smooth(d, 0.1, 0.95)) *
      smooth(min(9, ...held.map(([x, z]) => max(abs(a - x), abs(b - z)))), 0.7, 1.6);
    if (!k) return [0, 0];
    const f = height01(a, b),
      gx = (height01(a + 0.1, b) - f) * 10,
      gz = (height01(a, b + 0.1) - f) * 10;
    const wave = 0.5 + 0.16 * (noise(a * 0.8 + 7, b * 0.8) - 0.5),
      n = (wave - f) / max(0.12, gx * gx + gz * gz),
      l = max(1, hypot(n * gx, n * gz) / 0.52);
    return [(k * n * gx) / l, (k * n * gz) / l];
  }
  function swale(i, j) {
    const key = i + 4096 * j;
    if (berm.has(key)) return berm.get(key);
    const a = i / R - 0.5,
      b = j / R - 0.5;
    const [d, eu, et] = escape(a, b, bluff, 2);
    const [u, t] = d < 0.02 ? outward(a, b, bluff) : [eu, et];
    const [g] = escape(a, b, (p, q) => bluff(p, q) || strand(p, q) || stair(p, q), 2);
    const ragged = noise(a * 2.2, b * 2.2),
      fine = noise(a * 5, b * 5);
    const sea = g > 0.02;
    const back = (sea ? 0.1 + 0.16 * ragged : 0.02) * (1 - smooth(d, 0, 0.5));
    let y = 0.014 + (0.5 + 0.2 * ragged) * smooth(g, 0.02, 0.8) + 0.05 * (fine - 0.5);
    y = max(0.014, min(y, sight(a, b) - 0.02));
    const [mx, mz] = soften(a, b, d, g);
    const p = { x: a - u * back + mx, z: b - t * back + mz, back, y, u, t, d, g, ragged, fine, a, b };
    berm.set(key, p);
    return p;
  }
  // Mixed exactly like the surrounding meadow, so the berm has no outline.
  function meadow(x, z) {
    const w = 0.5 + 0.34 * cos(x * 2.34 + z * 1.97) * sin(z * 2.5 - x) + 0.13 * sin(x * 7.6 + z * 8.12);
    return mix(0x8fc752, 0xb0d751, w)
      .lerp(color(0x6ba750), 0.25 - 0.19 * cos(z * 1.25 - x * 0.8))
      .multiplyScalar(0.935 + 0.17 * w);
  }
  const turf = (p) =>
    meadow(p.a, p.b).lerp(color(0xb98a58), 0.5 * (1 - smooth(p.d, 0.02, 0.13)) * smooth(p.g, 0.3, 0.7));
  function blades(x, y, z, k = 1) {
    const c = meadow(x, z),
      h = range(0.06, 0.19) * k;
    for (let f = 0; f < 3; f++) {
      const a = 2.4 * f + random() * 1.6,
        u = cos(a),
        t = sin(a),
        l = h * range(0.7, 1.2),
        e = l * range(0.27, 0.62),
        w = 0.03;
      const q = v(x - t * w, y - 0.01, z + u * w, c, 0.42);
      v(x + t * w, y - 0.01, z - u * w, c, 0.42);
      v(x + u * e, y + l, z + t * e, c, range(0.9, 1.35));
      tri(q, q + 1, q + 2);
    }
  }
  const rose = (y) => {
    const f = y / 0.62;
    return f < 0.14
      ? mix(0x573a48, 0x7c4f50, f / 0.14)
      : f < 0.42
        ? mix(0x7c4f50, 0xae6e5a, (f - 0.14) / 0.28)
        : f < 0.54
          ? color(0xe2a582)
          : f < 0.66
            ? color(0x8a5750)
            : mix(0xb27460, 0xdca07b, (f - 0.66) / 0.34);
  };
  for (let z = -13; z < height; z++)
    for (let x = 0; x < 22; x++) {
      if (!bluff(x, z)) continue;
      at(x, z, true);
      const top = (i, j) => {
        const key = "b" + i + "/" + j;
        if (!patch.shared.has(key)) {
          const p = swale(i, j);
          patch.shared.set(key, weld(v(p.x, p.y, p.z, turf(p))));
        }
        return patch.shared.get(key);
      };
      for (let j = z * R; j < (z + 1) * R; j++)
        for (let i = x * R; i < (x + 1) * R; i++)
          quad(top(i, j), top(i, j + 1), top(i + 1, j + 1), top(i + 1, j));
      if (z > -3)
        for (let k = 0; k < 44; k++) {
          const p = swale(floor(range(x + 0.02, x + 0.98) * R), floor(range(z + 0.02, z + 0.98) * R));
          blades(p.x + jitter(0.08), p.y, p.z + jitter(0.08));
        }
      for (const [u, t] of compass) {
        if (bluff(x + u, z + t)) continue;
        at(x, z, !strand(x + u, z + t) && !stair(x + u, z + t));
        const beach = strand(x + u, z + t) || stair(x + u, z + t);
        const x0 = x + u * 0.5 - t * 0.5,
          z0 = z + t * 0.5 + u * 0.5,
          dx = t,
          dz = -u,
          K = beach ? 8 : 2;
        let last;
        for (let k = 0; k <= R; k++) {
          const a = x0 + (dx * k) / R,
            b = z0 + (dz * k) / R;
          const p = swale(round((a + 0.5) * R), round((b + 0.5) * R)),
            back = p.back,
            row = [];
          for (let e = 0; e <= K; e++) {
            const s = e / K,
              y = s * p.y - (e ? 0 : 0.05),
              f = y / 0.62;
            const bulge =
              0.06 * (smooth(f, 0.4, 0.5) - smooth(f, 0.56, 0.66)) +
              0.08 * (noise(a * 4 + b * 3.4, y * 5) - 0.5);
            const o = e === K ? 0 : back * (1 - s ** 1.5) + (beach ? min(bulge, 0.05) : 0.07 * (1 - s));
            const c = !beach
              ? turf(p).multiplyScalar(0.7 + 0.3 * s)
              : e === K
                ? turf(p)
                : rose(y + 0.05 * (p.ragged - 0.5))
                    .clone()
                    .multiplyScalar(0.84 + 0.3 * noise(a * 3.3, b * 3.3));
            row.push(weld(v(p.x + p.u * o, y, p.z + p.t * o, c)));
          }
          if (last) for (let e = 1; e <= K; e++) quad(last[e - 1], row[e - 1], row[e], last[e]);
          last = row;
        }
        if (!beach || gate(x + u, z + t) || z < 0) continue;
        // Turf curls over the brink. Fallen blocks gather in the sand.
        for (let k = 0; k < 3; k++) {
          const e = jitter(0.48),
            p = swale(round((x + 0.5 * u + t * e + 0.5) * R), round((z + 0.5 * t + u * e + 0.5) * R));
          if (p.y > 0.3)
            tuft(
              p.x - 0.05 * u,
              p.y - 0.02,
              p.z - 0.05 * t,
              range(0.17, 0.3),
              pick([0x86b23e, 0xa9c84a, 0x6b9a3a]),
              9,
            );
        }
        const e = jitter(0.4),
          wetFoot = shore(x + u, z + t) < 0.1;
        for (let k = 0; k < (wetFoot ? 5 : 3); k++) {
          const s = k ? range(0.05, 0.12) : range(0.12, wetFoot ? 0.3 : 0.22),
            m = e + jitter(0.24);
          const [mx, mz] = soften(x + u * 0.5 + t * m, z + t * 0.5 + u * m, 0);
          lump(
            x + u * (0.5 - 0.25 * s) + t * m + mx,
            -0.03,
            z + t * (0.5 - 0.25 * s) + u * m + mz,
            s,
            s * range(0.8, 1.5),
            s * 0.85,
            wetFoot && !k ? 0x7d5358 : pick([0xa76a58, 0xcf9474, 0x87565a]),
            k ? 5 : 7,
          );
        }
      }
      if (z < 0) continue;
      at(x, z);
      // Long marram and pink sea thrift lean along the crest.
      for (let k = 0; k < 7; k++) {
        const p = swale(round((x + jitter(0.42) + 0.5) * R), round((z + jitter(0.42) + 0.5) * R));
        if (p.g < 0.3 || p.y > sight(p.x, p.z)) continue;
        if (k < 5) tuft(p.x, p.y - 0.01, p.z, range(0.13, 0.25), mix(0x74a83c, 0xb7d251, random()), 8);
        else if (random() < 0.42)
          for (let i = 0; i < 4; i++) {
            const a = p.x + jitter(0.13),
              b = p.z + jitter(0.13),
              h = range(0.1, 0.19);
            stem(
              [
                [a, p.y - 0.02, b],
                [a + 0.01, p.y + h, b],
              ],
              0.008,
              0x759a3f,
              3,
            );
            lump(a + 0.01, p.y + h - 0.02, b, 0.042, 0.055, 0.042, pick([0xff8da2, 0xffb1b0, 0xf56f8c]), 6);
          }
      }
    }
  // North-facing drop above the southern beach. It cannot rise far without
  // hiding the walkway, so roots and tussocks mark the edge instead.
  for (let z = 1; z < height; z++)
    for (let x = 5; x < 23; x++) {
      if (!lawn(x, z) || !open(x, z) || !open(x, z - 1) || !strand(x, z - 1)) continue;
      at(x, z);
      for (let k = 0; k < 6; k++) {
        const a = x - 0.5 + (k + 0.5) / 6 + jitter(0.04),
          b = z - 0.5 + 0.07 * sin(a * 3) + jitter(0.03);
        lump(
          a,
          -0.05,
          b,
          range(0.09, 0.14),
          range(0.13, 0.19),
          range(0.08, 0.12),
          pick([0xa76a58, 0x87565a, 0xc98b6d]),
          6,
        );
        if (k % 2) tuft(a, 0.06, b + 0.05, range(0.12, 0.2), pick([0x86b23e, 0xa9c84a]), 8);
      }
    }

  // ---- The western mouth of Meteor Falls -------------------------------------
  // The arch answers the one on Route 114, down to the star-blue keystone.
  function vault(w, h) {
    const p = [];
    for (let i = 0; i <= 14; i++) {
      const a = PI * (1 - i / 14),
        s = sin(a);
      p.push(
        i === 0 || i === 14
          ? [w * cos(a), -0.04]
          : [w * cos(a) * (1 + 0.06 * s), h * (0.5 + 0.5 * s ** 0.72) * (i === 1 || i === 13 ? 0.72 : 1)],
      );
    }
    return p;
  }
  function mouth({ x, z }) {
    at(x, z);
    const arch = vault(0.69, 1.78),
      night = 0x0d1226;
    let last;
    const centre = v(x, -0.04, z - 0.62, night);
    for (const [s, d, c] of [
      [0.7, -0.6, night],
      [0.8, -0.3, 0x151a34],
      [0.9, 0.02, 0x232744],
      [0.97, 0.28, 0x40374f],
      [1, 0.6, 0x5a4555],
      [1.05, 0.68, 0xb18868],
      [1.2, 0.72, 0xe9cc97],
      [1.31, 0.65, 0xb48f6d],
      [1.44, 0.36, 0xa27f65],
    ]) {
      const row = arch.map(([a, b], i) =>
        v(x + s * a, b * s, z + d + 0.03 * sin(i * 4), c, 1 + 0.12 * cos(i * 2.8)),
      );
      for (let i = 1; i < row.length; i++)
        if (last) quad(last[i - 1], row[i - 1], row[i], last[i]);
        else tri(centre, row[i], row[i - 1]);
      last = row;
    }
    // A shadowed return closes the corners between the arch and the passage.
    let edge;
    arch.forEach(([a, b], i) => {
      const o = v(x + 0.99 * a, 0.99 * b, z + 0.6, 0x343050),
        n = v(x + max(-0.44, min(0.44, a)), min(1.42, b), z + 0.58, night);
      if (edge) quad(edge[0], edge[1], n, o);
      edge = [o, n];
    });
    // Weathered voussoirs, wedged radially, and heavy springers on each side.
    for (let i = 1; i < 14; i++) {
      if (i === 7) continue;
      const [a, b] = arch[i],
        s = 1.27,
        side = Math.sign(a);
      lump(
        x + s * a,
        b * s - 0.15,
        z + 0.58,
        0.2,
        0.33,
        0.2,
        pick([0xc7a079, 0xb08a6b, 0xdcbb8d]),
        7,
        0.03 * side,
      );
    }
    for (const s of [-1, 1]) {
      rock(x + s * 1.16, -0.06, z + 0.52, 0.34, 1.02, 0.33, limestone, 9, 0.12, -0.05 * s);
      rock(x + s * 1.62, -0.06, z + 0.56, 0.29, 0.56, 0.28, limestone, 8, 0.13);
      cushion(x + s * 1.58, 0.5, z + 0.58, 0.2, 0xff8fa0);
    }
    // Flat cleavage faces, darker at the host rock and clear at the tip.
    // Grow out of the springers, clear of the step and the fallen stone.
    function prism(dx, y, dz, lean, h, r) {
      const point = (i, t, w, c) => {
        const a = (i * PI) / 3 + 0.21;
        return v(x + dx + t * lean + w * cos(a), y + t * h, z + dz + 0.16 * t + w * sin(a), c);
      };
      for (let i = 0; i < 6; i++) {
        const hue = [0x56ced1, 0x3387af, 0x98f4e4, 0x317391, 0x54baca, 0x56a0c7][i];
        const a = point(i, 0.73, r, hue),
          b = point(i + 1, 0.73, r, hue);
        quad(point(i, 0, r, 0x353556), a, b, point(i + 1, 0, r, 0x272648));
        tri(a, point(i, 1, 0, 0xf4ffec), b);
      }
    }
    for (const args of [
      [-1.22, 0.65, 0.53, -0.28, 1.32, 0.174],
      [-1.34, 0.47, 0.58, -0.52, 0.91, 0.135],
      [-1.08, 0.64, 0.68, -0.045, 0.75, 0.105],
      [-1.23, 0.63, 0.71, -0.24, 0.48, 0.084],
      [1.2, 0.67, 0.54, 0.38, 0.96, 0.146],
      [1.32, 0.52, 0.6, 0.51, 0.69, 0.092],
      [1.11, 0.71, 0.64, 0.09, 0.62, 0.11],
    ])
      prism(...args);
    // The brow carries the ridge across the opening, then hangs with thyme.
    for (const [dx, y, w, h] of [
      [-0.62, 1.72, 0.42, 0.66],
      [0.64, 1.7, 0.44, 0.7],
      [0.02, 1.98, 0.5, 0.62],
    ])
      rock(x + dx, y, z + 0.42, w, h, 0.3, cobble, 9, 0.13, jitter(0.05));
    for (const [dx, y, dz, s] of [
      [-0.66, 2.34, 0.42, 0.25],
      [0.68, 2.36, 0.42, 0.24],
      [0.06, 2.58, 0.42, 0.23],
    ])
      cushion(x + dx, y, z + dz, s, dx > 0 ? 0xfff0d8 : 0xff8fa0);
    for (let j = 0; j < 9; j++) {
      const k = v(x - 0.68, 0.012, z + 0.62 - 0.22 * j, mix(0xc9a477, night, j / 4.2));
      v(x + 0.68, 0.012, z + 0.62 - 0.22 * j, mix(0xc9a477, night, j / 4.2));
      if (j) quad(k - 2, k, k + 1, k - 1);
    }
    for (let i = 0; i < 9; i++) {
      const a = -0.95 + i * 0.24,
        len = 0.22 + 0.5 * abs(a) * range(0.8, 1.2),
        y = 2.44 - 0.22 * a * a;
      stem(
        [
          [x + a, y, z + 0.4],
          [x + a, y - 0.1, z + 0.62],
          [x + a + 0.03, y - len, z + 0.74],
        ],
        [0.018, 0.015, 0.005],
        0x4d7434,
        4,
      );
      for (let k = 0; k < 6; k++)
        leaf(
          x + a + (0.03 * k) / 5,
          y - 0.08 - ((len - 0.08) * k) / 5,
          z + 0.66 + (0.07 * k) / 5,
          k % 2 ? 0.4 : 2.7,
          0.13,
          -0.05,
          0.055,
          mix(0xb3c850, 0x4b8040, k / 5),
        );
    }
    lump(x, 2.02, z + 0.6, 0.33, 0.54, 0.17, 0x7a5a58, 8);
    const hub = v(x - 0.045, 2.41, z + 1.04, 0xd6fff2, 1.1);
    for (let i = 0; i < 8; i++) {
      const q = (j, r, d, c) =>
        v(x + 0.29 * r * cos((j * PI) / 4), 2.31 + 0.32 * r * sin((j * PI) / 4), z + d, c);
      const tint = i % 2 ? 0x239da8 : 0x244878;
      const a = q(i, 1, 0.71, tint),
        b = q(i + 1, 1, 0.71, tint);
      tri(a, b, hub);
      quad(a, q(i, 0.66, 0.54, night), q(i + 1, 0.66, 0.54, night), b);
    }
    for (let j = 0; j < 4; j++)
      slab(x, 0.02, z + 0.62 - 0.27 * j, 1.3 - 0.04 * j, 0.05, 0.25, mix(0xe0bf8e, 0x3c3550, j / 3.2), 0.02);
    // A fallen star lies where the cartridge keeps its last boulder.
    const [X, Z] = [x + 1, z + 1];
    at(X, Z);
    rock(
      X,
      -0.07,
      Z,
      0.44,
      0.66,
      0.41,
      [
        [0, 0.9, 0x2e2a40],
        [0.3, 1, 0x4a4258],
        [0.62, 0.9, 0x5f566b],
        [0.88, 0.56, 0x7b7180],
        [1, 0.25, 0x9a8f97],
      ],
      8,
      0.17,
      0.05,
    );
    for (let i = 0; i < 6; i++) {
      const a = i * 2.4 + 0.5,
        r = 0.37 - 0.03 * i,
        y = 0.12 + 0.085 * i;
      stem(
        [
          [X + r * cos(a), y, Z + r * 0.94 * sin(a)],
          [X + 1.24 * r * cos(a), y + 0.16, Z + 1.2 * r * sin(a)],
        ],
        [0.052, 0.004],
        [0x3fb2c4, 0xdffff6],
        5,
      );
    }
    for (let i = 0; i < 12; i++) {
      const a = random() * tau,
        r = range(0.44, 0.56);
      flake(
        X + r * cos(a),
        0.02,
        Z + r * sin(a),
        range(0.02, 0.05),
        0.02,
        pick([0x5f566b, 0x64d6dc]),
        0.02,
        a,
      );
    }
  }
  mouth(cave);

  // Terra Cave has not opened yet. Two hairline faults, stuffed with rubble.
  for (const { x, z } of fissures) {
    at(x, z);
    let last;
    for (const [s, d, c] of [
      [0.55, 0.47, 0x1b1a30],
      [0.8, 0.52, 0x352b40],
      [1, 0.6, 0x7b5a5a],
      [1.3, 0.6, 0xd6b284],
      [1.6, 0.42, 0xa9845f],
    ]) {
      const row = [
        [-0.24, -0.04],
        [-0.27, 0.4],
        [-0.16, 0.82],
        [-0.09, 1.12],
        [0.02, 1.34],
        [0.1, 1.05],
        [0.24, 0.74],
        [0.25, 0.36],
        [0.27, -0.04],
      ].map(([a, b], i) =>
        v(x + s * a, b * (0.9 + 0.1 * s), z + d + 0.02 * sin(i * 5), c, 1 + 0.1 * cos(i * 3)),
      );
      if (last) for (let i = 1; i < row.length; i++) quad(last[i - 1], row[i - 1], row[i], last[i]);
      else for (let i = 2; i < row.length; i++) tri(row[0], row[i], row[i - 1]);
      last = row;
    }
    for (let i = 0; i < 6; i++) {
      const s = range(0.07, 0.17);
      lump(x - 0.3 + i * 0.12, -0.03, z + 0.47 + jitter(0.03), s, s * 1.2, s * 0.8, pick(rubble), 6);
    }
  }
  // Blind pockets where a hideout can be dug.
  function pocket(x, z, frame, y = 0.52) {
    at(x, z);
    slab(x, y - 0.06, z + 0.5, 0.66, 0.76, 0.12, 0x6b4a4c, 0.05);
    slab(x, y - 0.08, z + 0.56, 0.47, 0.6, 0.06, 0x2b2438, 0.04);
    for (const s of [-1, 1]) lump(x + s * 0.36, -0.04, z + 0.52, 0.13, y + 0.36, 0.11, frame, 6);
    lump(x, y + 0.24, z + 0.5, 0.47, 0.22, 0.15, frame, 8);
    tuft(x - 0.4, 0.01, z + 0.58, 0.22, moss, 8);
    for (let i = 0; i < 4; i++)
      lump(x + 0.2 + 0.1 * i, -0.03, z + 0.56 + jitter(0.03), 0.06, 0.08, 0.05, frame, 5);
  }
  for (const { x, z } of map.signs) {
    const t = id(x, z);
    if (t === 3) sign(x, z);
    if (t === 0x208) pocket(x, z, tone(0xcfa97c, 0xd08b52, x));
    if (t === 0x1a0 || t === 0x1a8) pocket(x, z, 0xbd7c65, 0.36);
  }

  // ---- Stairs, chute, rails and one-way banks -------------------------------
  function steps(x, z, rows, pale) {
    const mid = x + 0.5,
      n = 5 * rows;
    for (let k = 0; k < n; k++) {
      const b = z + 0.43 - k * 0.2,
        h = 0.035 + (0.085 * k) / (n - 1);
      at(mid, b);
      slab(mid, h * 0.5 - 0.02, b, 2.02, h + 0.04, 0.215, pale ? 0x77605c : 0x7c4f50);
      // Three uneven treads to a course.
      let a = mid - 0.98;
      for (const w of k % 2 ? [0.72, 0.56, 0.68] : [0.5, 0.8, 0.66]) {
        slab(
          a + w / 2,
          h - 0.004,
          b + 0.005,
          w - 0.02,
          0.04,
          0.19,
          light(pale ? 0xe2c793 : 0xdcab80, range(0.9, 1.07)),
          0.016,
        );
        a += w;
      }
    }
    for (const s of [-1, 1])
      for (let k = 0; k < 2 * rows; k++) {
        const b = z + 0.28 - k * 0.5;
        at(mid, b);
        lump(
          mid + s * 1.02,
          -0.04,
          b,
          0.13,
          0.24 + 0.035 * k,
          0.24,
          pale ? pick([0xc7a47b, 0xb48c67]) : pick([0xb9775f, 0xcf9474]),
          7,
        );
        if (k % 2 === 0) tuft(mid + s * 1.04, 0.1, b + 0.2, 0.2, moss, 7);
      }
  }
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++)
      if (id(x, z) === 0xaf && id(x, z + 1) !== 0xaf) steps(x, z, id(x, z - 1) === 0xaf ? 2 : 1, x > 17);

  // Rain runs down the clay chute. Only a Mach Bike has the speed to climb it.
  for (let k = 0; k < 16; k++)
    for (let e = 0; e < 8; e++) {
      at(28, 8.5);
      const q = (i, j) => {
        const u = 27.53 + i * 0.1175,
          t = 7.5 + j * 0.125;
        const rut = cos((u - 28) * 13 + 0.5 * sin(t * 2.4)),
          g = noise(u * 5, t * 1.6);
        return v(
          u + 0.03 * sin(t * 5),
          0.026 + 0.012 * rut,
          t,
          mix(
            mix(0x9b5b52, 0xd9977f, 0.5 + 0.4 * rut),
            0xf7d3bd,
            0.8 * smooth(g, 0.62, 0.85) * smooth(rut, -0.2, 0.7),
          ),
        );
      };
      const a = q(e, k),
        b = q(e, k + 1),
        c = q(e + 1, k + 1),
        d = q(e + 1, k);
      quad(a, b, c, d);
    }
  for (let i = 0; i < 14; i++) {
    const s = i % 2 ? -1 : 1,
      b = 7.6 + i * 0.145;
    lump(28 + s * 0.5, -0.02, b, 0.09, range(0.1, 0.19), 0.11, pick([0xa8685a, 0xc98b74, 0xb48c67]), 6);
  }
  for (let i = 0; i < 10; i++)
    flake(
      28 + jitter(0.42),
      0.03,
      9.55 + jitter(0.16),
      range(0.03, 0.1),
      0.04,
      pick([0xc98b74, 0xa8685a]),
      0.01,
      jitter(1),
    );

  // Whitewashed rail along the drop.
  const fence = (x, z) => [0x139, 0x140, 0x148, 0x149].includes(id(x, z));
  for (let z = 38; z < 51; z++)
    for (let x = 15; x < 26; x++) {
      if (!fence(x, z)) continue;
      at(x, z);
      const lean = jitter(0.02);
      stem(
        [
          [x, -0.04, z],
          [x + lean, 0.3, z],
          [x + lean, 0.56, z],
        ],
        [0.1, 0.085, 0.092],
        [0xb99a7d, 0xf4dfb8, 0xffefcf],
        8,
      );
      lump(x + lean, 0.53, z, 0.115, 0.1, 0.115, 0xfff6de, 8);
      stem(
        [
          [x, 0.335, z],
          [x + lean, 0.385, z],
        ],
        0.099,
        0xb98350,
        8,
      );
      for (const [u, t] of [
        [1, 0],
        [0, 1],
      ]) {
        if (!fence(x + u, z + t)) continue;
        for (const y of [0.2, 0.43]) {
          const s = jitter(0.025);
          stem(
            [
              [x + 0.04 * u, y, z + 0.04 * t],
              [x + 0.5 * u, y - 0.012 + s, z + 0.5 * t],
              [x + 0.97 * u, y, z + 0.97 * t],
            ],
            [0.045, 0.037, 0.045],
            [0xe9cfa4, 0xffeccb, 0xe2c497],
            6,
          );
        }
      }
      if (random() < 0.6) tuft(x + jitter(0.2), 0.01, z + 0.1, 0.24, pick([0x86b23e, 0x6b9a3a]), 8);
      if (random() < 0.5)
        for (let i = 0; i < 5; i++)
          flower(x + jitter(0.4), z + jitter(0.3), pick([0xffffff, 0xffc34a, 0xff9c86]));
    }

  const southward = new Set([0x87, 0x8d, 0xd5, 0xd6]),
    westward = new Set([0x85, 0x8d, 0xfe]);
  function bank(x, z, west) {
    const set = west ? westward : southward,
      du = west ? 0 : 1,
      dt = west ? 1 : 0;
    const ends = [-1, 1].map((s) => !set.has(id(x + du * s, z + dt * s)) && !solid(x + du * s, z + dt * s));
    let last, crest;
    for (let k = 0; k <= 8; k++) {
      const e = k / 8 - 0.5,
        w = west ? z + e : x + e,
        line = west ? x : z;
      let h = 0.74 + 0.5 * noise(w * 2.4, line * 3);
      if (ends[0]) h *= smooth(e, -0.5, -0.2);
      if (ends[1]) h *= 1 - smooth(e, 0.2, 0.5);
      const sway = 0.07 * sin(w * 2.7 + line) + 0.09 * (noise(w * 3.1, line) - 0.5);
      const spot = (o) => (west ? [x - o, z + e] : [x + e, z + o]);
      at(x, z, true);
      const back = [
        [-0.49, -0.012],
        [-0.3, 0.06],
        [-0.08, 0.16],
        [0.12, 0.26],
        [0.25, 0.29],
        [0.31, 0.26],
      ].map(([o, y], i) => {
        const [a, b] = spot(o + (i ? sway : 0));
        return v(a, y * h, b, meadow(a, b), i > 3 ? 1.08 : 1);
      });
      if (crest) for (let i = 1; i < back.length; i++) quad(crest[i - 1], crest[i], back[i], back[i - 1]);
      crest = back;
      if (k < 8)
        for (let i = 0; i < 6; i++) {
          const o = range(-0.44, 0.3),
            f = smooth(o, -0.45, 0.25),
            [a, b] = spot(o + sway);
          blades(a + jitter(0.05), 0.28 * f * h, b + jitter(0.05), 0.9);
        }
      at(x, z);
      const row = [
        [0.26, 0.29, 0x9bbf4c],
        [0.32, 0.255, 0x7a9b3c],
        [0.3, 0.215, 0x6e4640],
        [0.4, 0.18, 0xb27a58],
        [0.43, 0.12, 0xdca77c],
        [0.41, 0.085, 0x7c4f50],
        [0.5, -0.03, 0x8a5a4c],
      ].map(([o, y, c], i) => {
        const a = o + sway,
          l = 0.9 + 0.22 * noise(w * 5, i * 3);
        return west ? v(x - a, y * h, z + e, c, l) : v(x + e, y * h, z + a, c, l);
      });
      if (last) for (let i = 1; i < row.length; i++) quad(last[i - 1], last[i], row[i], row[i - 1]);
      if (k < 8 && h > 0.4) {
        const a = 0.22 + sway,
          p = west ? [x - a, z + e + 0.06] : [x + e + 0.06, z + a];
        tuft(p[0], 0.25 * h, p[1], range(0.11, 0.19), pick([0x86b23e, 0xa9c84a, 0xc3dc5f]), 7);
        for (let i = 0; i < 3; i++) {
          const o = 0.33 + sway + jitter(0.05),
            m = jitter(0.06),
            [u, q] = west ? [x - o, z + e + m] : [x + e + m, z + o];
          leaf(
            u,
            0.25 * h,
            q,
            (west ? PI : PI / 2) + jitter(0.8),
            range(0.08, 0.17),
            -range(0.04, 0.13),
            0.03,
            meadow(u, q).multiplyScalar(range(0.8, 1.3)),
            0.05,
          );
        }
        if (k % 3 !== 1) {
          const q = west ? [x - a - 0.19, z + e] : [x + e, z + a + 0.19];
          lump(
            q[0],
            -0.03,
            q[1],
            range(0.06, 0.11),
            range(0.08, 0.16),
            0.07,
            pick([0xb9775f, 0x94605a, 0xd9b08a]),
            6,
          );
        }
      }
      last = row;
    }
  }
  for (let z = 48; z < height; z++)
    for (let x = 12; x < 36; x++) {
      if (southward.has(id(x, z))) aside([patches, welds], () => bank(x, z, false));
      if (westward.has(id(x, z))) aside([patches, welds], () => bank(x, z, true));
    }

  // ---- Turned soil ----------------------------------------------------------
  // The beds only. What grows in them follows the save file.
  function plot(cx, cz, w, d) {
    const N = round(w * 14),
      M = round(d * 14);
    for (let j = 0; j < M; j++)
      for (let i = 0; i < N; i++) {
        at(cx, cz);
        const q = (a, b) => {
          const s = (a / N) * 2 - 1,
            t = (b / M) * 2 - 1;
          const key = "p" + cx + a + "/" + b;
          if (patch.shared.has(key)) return patch.shared.get(key);
          const k = 1 - 0.13 * abs(s * t) ** 3,
            x = cx + s * w * k,
            z = cz + t * d * k;
          const rim = 1 - smooth(max(abs(s), abs(t)), 0.8, 1),
            furrow = 0.5 + 0.5 * cos(z * 21 + 0.5 * sin(x * 3));
          const n = v(
            x + 0.025 * sin(z * 9),
            0.008 + rim * (0.028 + 0.034 * furrow),
            z + 0.03 * sin(x * 7),
            mix(0x6e4038, 0xb0724f, 0.25 + 0.55 * furrow + 0.3 * (noise(x * 6, z * 6) - 0.5)),
          );
          patch.shared.set(key, n);
          return n;
        };
        quad(q(i, j), q(i, j + 1), q(i + 1, j + 1), q(i + 1, j));
      }
    const count = round((w + d) * 9);
    for (let i = 0; i < count; i++) {
      const a = (tau * i) / count,
        c = cos(a),
        s = sin(a),
        m = max(abs(c), abs(s)) ** 0.86;
      const x = cx + ((w + 0.03) * c) / m,
        z = cz + ((d + 0.03) * s) / m,
        r = range(0.055, 0.1);
      lump(x, -0.02, z, r * 1.2, r, r, pick([0xd9b08a, 0xb48d74, 0xecd3a4, 0x94706a]), 6);
      if (i % 5 === 0) tuft(x, 0.01, z + 0.06, 0.14, 0x86b23e, 6);
    }
  }
  plot(13, 5.22, 1.85, 0.62);
  plot(31, 64.5, 0.88, 1.36);

  // ---- Pines of the headland --------------------------------------------------
  // Salt wind has combed every crown inland. Beside the paths they stay as low
  // cushions, so the one-tile lanes between the trunks remain readable.
  const needles = [0x1c5148, 0x26704f, 0x3b8a4c, 0x8dbb45, 0xd2de68];
  function pad(x, y, z, r, tone, detail = 1) {
    const n = detail > 0.5 ? 11 : 7,
      phase = random() * tau;
    const rim = Array.from({ length: n }, (_, i) => [
      phase + (tau * (i + jitter(0.2))) / n,
      range(0.86, 1.14),
      jitter(0.05),
    ]);
    let last;
    for (const [h, s, c, l] of [
      [-0.2, 0.5, needles[0], 0.7],
      [-0.06, 0.98, needles[1], 0.8],
      [0.12, 0.9, needles[2], 1],
      [0.3, 0.5, mix(needles[2], needles[3], tone), 1.05],
    ]) {
      const row = rim.map(([a, k, e]) =>
        v(x + r * s * k * cos(a), y + r * (h + e), z + r * s * k * sin(a), c, l * (0.9 + 0.2 * random())),
      );
      if (last) join(last, row);
      last = row;
    }
    cap(last, v(x, y + r * 0.42, z, mix(needles[3], needles[4], tone), 1));
    // Bundles of needles break the edge of every cushion.
    const fringe = detail > 0.5 ? 15 : detail > 0.4 ? 10 : 0;
    for (let i = 0; i < fringe; i++) {
      const a = phase + (tau * (i + jitter(0.3))) / fringe,
        k = range(0.78, 0.9);
      leaf(
        x + r * k * cos(a),
        y - 0.02 * r,
        z + r * k * sin(a),
        a + jitter(0.3),
        r * range(0.26, 0.42),
        -r * range(0.1, 0.24),
        r * 0.085,
        light(mix(needles[1], needles[3], random() * 0.8), range(0.8, 1.15)),
        0.03 * r,
      );
    }
    const count = round(26 * max(0.5, detail));
    for (let i = 0; i < count; i++) {
      const a = phase + i * 2.4,
        t = sqrt((i + 0.5) / count),
        e = 1 - t;
      const u = x + r * 0.82 * t * cos(a),
        b = z + r * 0.82 * t * sin(a),
        h = y + r * (0.02 + 0.36 * (1 - t * t));
      const c = mix(mix(needles[2], needles[3], 0.3 + 0.7 * e), needles[4], 0.5 * random() * tone + 0.22 * e);
      const len = r * range(0.32, 0.52);
      for (const s of detail > 0.5 ? [-0.38, 0.38] : [0])
        leaf(
          u,
          h,
          b,
          a + s + jitter(0.2),
          len * (0.5 + 0.5 * t),
          len * (0.75 - 0.62 * t),
          len * (detail > 0.5 ? 0.17 : 0.27),
          light(c, range(0.82, 1.12)),
          len * 0.12,
        );
    }
  }
  function pineTree(x, z, h, detail = 1) {
    at(x, z);
    const lean = 0.13 * h * range(0.4, 1),
      sway = jitter(0.06);
    const p = (t) => [x + lean * t * t + 0.05 * sin(5 * t + x), h * t, z + sway * t];
    if (detail > 0.4) {
      stem(
        [[x - 0.02, -0.06, z], [x, 0.08, z], p(0.35), p(0.7), p(0.86)],
        [0.17, 0.11, 0.085, 0.06, 0.03],
        [0x5a3437, 0x8f5140, 0xb06a48, 0x9d5a41, 0x7c4638],
        7,
      );
      for (let i = 0; i < 4; i++) {
        const a = i * 1.57 + random();
        lump(x + 0.14 * cos(a), -0.05, z + 0.14 * sin(a), 0.09, 0.13, 0.07, 0x7a4640, 5);
      }
    }
    const tiers = detail > 0.5 ? 5 : detail > 0.4 ? 4 : 3,
      spin = random() * tau,
      tone = random();
    for (let i = 0; i < tiers; i++) {
      const f = 1 - i / tiers,
        t = detail > 0.4 ? 0.42 + 0.5 * (1 - f) : 0.62 + 0.3 * (1 - f);
      const a = spin + i * 2.4,
        o = 0.26 * f,
        [X, y, Z] = p(t);
      const u = X + o * cos(a) + 0.06,
        b = Z + o * sin(a),
        r = range(0.42, 0.5) * (0.62 + 0.42 * f) * min(1.2, 0.55 + h * 0.2);
      if (i < tiers - 1 && detail > 0.4) stem([p(t - 0.1), [u, y - 0.06 * r, b]], [0.04, 0.018], 0x8f5140, 4);
      pad(u, y, b, r, tone, detail);
    }
  }
  function cushionPine(x, z, h) {
    at(x, z);
    const tone = random(),
      r = min(0.44, 0.2 + h * 0.42);
    lump(x, -0.05, z, r * 0.8, h * 0.55, r * 0.76, 0x2a6a4c, 8);
    for (let i = 0; i < 3; i++) {
      const a = i * 2.1 + x * 2 + z,
        o = r * 0.42;
      pad(x + o * cos(a), h * (0.32 + 0.1 * i), z + o * sin(a) * 0.8 + 0.04, r * 0.68, tone);
    }
    pad(x, h * 0.68, z - 0.02, r * 0.62, min(1, tone + 0.3));
  }
  for (let z = 0; z < 36; z++)
    for (let x = 2; x < 17; x++) {
      if (!pine(x, z)) continue;
      const X = x + jitter(0.09),
        Z = z + jitter(0.09);
      const room = min(sight(x, z - 0.3), sight(x, z) + 0.1);
      // The needle tips add a little to the nominal height.
      const h = min(range(2.35, 3.25), room * 0.86);
      const buried = ![
        [1, 0],
        [-1, 0],
        [0, 1],
        [1, 1],
        [-1, 1],
      ].some(([u, t]) => open(x + u, z + t));
      if (h > 1.25) pineTree(X, Z, h, buried ? 0.5 : 1);
      else cushionPine(X, Z, max(0.34, h));
      // Dropped cones and a mulch of russet needles below the skirts.
      for (let i = 0; i < 7; i++)
        flake(
          X + jitter(0.62),
          0.015,
          Z + jitter(0.62),
          range(0.05, 0.15),
          0.02,
          pick([0xa8653c, 0xc98a4a, 0x7c4c3a]),
          0.006,
          random() * 3,
        );
      if (random() < 0.2)
        for (let i = 0; i < 2; i++)
          lump(X + jitter(0.45), -0.005, Z + 0.36 + jitter(0.1), 0.045, 0.075, 0.045, 0x8a5136, 6);
    }
  for (let z = -1; z > -15; z -= 1.12)
    for (let x = 2.2; x < 15.6; x += 1.12)
      pineTree(x + jitter(0.3), z + jitter(0.3), range(2.5, 3.7), z > -6 ? 0.45 : 0.3);
  // Wind-dwarfed trees hold the highest benches above the falls.
  for (const [a, b, h] of [
    [34.4, 22.6, 2.1],
    [36.6, 24.9, 2.4],
    [31.2, 26.2, 2],
    [33.4, 28.4, 2.5],
    [37.6, 29.4, 2.3],
    [35.3, 31.6, 2],
    [30.2, 30, 1.8],
    [18.7, -1.4, 2.4],
    [22.8, -3.2, 2.2],
    [27.4, -1.6, 2.6],
    [33, -3, 2.4],
    [37.2, -1.2, 2.3],
    [20.4, 2, 1.7],
    [29.3, 1.3, 1.6],
    [34.6, 1.4, 1.5],
    [18.5, 30.6, 1.1],
    [21.6, 33.4, 1],
    [25.4, 33.2, 1.3],
    [38.2, 45.6, 1.5],
    [36.4, 42.7, 1.2],
  ]) {
    const p = brow(round((a + 0.5) * R), round((b + 0.5) * R));
    at(p.x, p.z);
    const base = patch.pos.length,
      h1 = min(h, max(0.5, sight(p.x, p.z - 0.4) - p.y));
    pineTree(p.x, p.z, h1);
    for (let k = base + 1; k < patch.pos.length; k += 3) patch.pos[k] += p.y - 0.06;
  }

  // Broad evergreen scrub. Waxy leaves, with sprays of beach rose.
  function scrub(x, z, w, h, petals, y = 0) {
    at(x, z);
    const c = pick([0x2f7a46, 0x3d8a3f, 0x2a7450]);
    const lobes = [
      [0, 0, 1],
      ...[0, 1, 2, 3, 4].map((i) => {
        const a = i * 1.257 + x,
          k = range(0.4, 0.5);
        return [k * cos(a), k * sin(a), range(0.56, 0.7)];
      }),
    ];
    for (const [u, t, k] of lobes) {
      const X = x + w * u,
        Z = z + w * t * 0.9,
        W = w * (k < 1 ? k : 0.74),
        H = h * (k < 1 ? k * 0.92 : 1);
      rock(
        X,
        y - 0.05,
        Z,
        W * 0.84,
        H * 0.9,
        W * 0.8,
        [
          [0, 0.86, 0x1d4b43],
          [0.35, 1, light(c, 0.72)],
          [0.72, 0.84, c],
          [1, 0.4, mix(c, 0x9cc446, 0.4)],
        ],
        8,
        0.1,
      );
      const n = round(14 + 26 * W);
      for (let i = 0; i < n; i++) {
        const f = (i + 0.4) / n,
          a = i * 2.4 + u * 9,
          p = cos(f * PI * 0.47),
          q = sin(f * PI * 0.47);
        const len = range(0.2, 0.3) * (0.62 + 0.5 * w);
        leaf(
          X + W * 0.7 * q * cos(a),
          y + H * (0.12 + 0.72 * p),
          Z + W * 0.66 * q * sin(a),
          a + jitter(0.4),
          len * (0.5 + 0.5 * q),
          len * (0.62 * p - 0.12 * q),
          len * 0.36,
          mix(c, pick([0xc3de58, 0x8fc446, 0x5aa648]), 0.15 + 0.7 * p * random()),
          len * 0.2,
        );
      }
      if (petals)
        for (let i = 0; i < 2; i++) {
          const a = range(0, tau),
            q = range(0.2, 0.75);
          bloom(
            X + W * 0.8 * q * cos(a),
            y + H * (0.98 - 0.4 * q * q),
            Z + W * 0.8 * q * sin(a),
            range(0.09, 0.125),
            petals,
          );
        }
    }
  }
  // The hollow bush beside the bluff is roomy enough for a hideout.
  {
    const x = 7.5,
      z = 19.5;
    scrub(x, z - 0.1, 1.02, 1.42);
    scrub(x - 0.62, z + 0.42, 0.5, 0.72);
    scrub(x + 0.64, z + 0.4, 0.5, 0.68);
    at(x, z);
    lump(x, -0.05, z + 0.66, 0.34, 0.72, 0.2, 0x10262b, 9);
    for (let i = 0; i < 9; i++) {
      const a = (PI * i) / 8,
        X = x + 0.4 * cos(a),
        Y = 0.16 + 0.62 * sin(a);
      leaf(
        X,
        Y,
        z + 0.8,
        a < PI / 2 ? 0.4 : 2.7,
        0.26,
        0.05,
        0.09,
        pick([0x5aa648, 0x8fc446, 0x3d8a3f]),
        0.05,
      );
    }
  }

  // ---- Broadleaf woods to the south ------------------------------------------
  // Try each crown against the camera ray of every tile it could cover.
  function shade(X, Z, size) {
    for (; size > 0.4; size -= 0.04) {
      let blocked = false;
      for (let j = floor(Z); j > Z - 7 && !blocked; j--)
        for (let i = floor(X - 3); i <= X + 4 && !blocked; i++) {
          if (!open(i, j)) continue;
          const u = max(0, abs(i - X) - 0.22) / (2.2 * size);
          for (let d = 0; d < 7 && !blocked; d += 0.15)
            for (const h of [0.42, 1.1]) {
              const y = (h + 0.95 * d - 2.3 * size) / (1.6 * size),
                t = (j + d - Z) / (2.1 * size);
              blocked ||= u * u + y * y + t * t < 1;
            }
        }
      if (!blocked) break;
    }
    return size;
  }
  for (let z = 50; z < height; z++)
    for (let x = 11; x < width; x++) {
      const t = id(x, z);
      if ((t !== 0x1d4 && t !== 0x1d6) || !solid(x, z)) continue;
      const X = x + 0.5,
        Z = z + 0.92;
      const inner = [
        [-1, 0],
        [2, 0],
        [0, 2],
        [1, 2],
        [-1, 1],
        [2, 1],
      ].every(([u, w]) => solid(x + u, z + w));
      if (inner && x > 35 && (x + z * 3) % 4 === 0) continue;
      const place = X + (inner ? jitter(0.2) : 0);
      const size = shade(place, Z, inner ? range(0.9, 1.08) : range(0.6, 0.7));
      if (size > 0.4) tree(place, Z, size);
      if (size <= 0.4 || !inner) {
        const low = size <= 0.4;
        for (const [u, w] of low
          ? [
              [0, 0],
              [1, 0],
              [0, 1],
              [1, 1],
            ]
          : [
              [0, 1],
              [1, 1],
            ]) {
          if (!solid(x + u, z + w)) continue;
          const lid = sight(x + u, z + w - 0.25);
          if (lid > 0.36)
            scrub(
              x + u + jitter(0.05),
              z + w + jitter(0.05),
              range(0.4, 0.48),
              min(low ? 0.74 : 0.5, lid * 0.88),
              random() < 0.4 ? pick([0xff8fa0, 0xfff0d8, 0xffb740]) : null,
            );
        }
      }
    }
  for (let z = 51; z < 82; z += 2.4)
    for (let x = 41.2; x < 49; x += 2.5) tree(x + jitter(0.4), min(79.3, z + jitter(0.4)), range(0.95, 1.2));

  // ---- Reefs ----------------------------------------------------------------
  const basalt = [
    [0, 0.94, 0x18425e],
    [0.25, 1, 0x305575],
    [0.54, 0.81, 0x587592],
    [0.62, 0.75, 0x9ec4c1],
    [0.68, 0.68, 0x496b80],
    [0.96, 0.34, 0x899eac],
  ];
  const stack = (wet, low, mid, pale, dark, top) => [
    [0, 1, 0x24405a],
    [0.07, 1.04, wet],
    [0.17, 0.92, low],
    [0.2, 1, pale],
    [0.31, 0.95, mid],
    [0.335, 0.82, dark],
    [0.43, 0.8, low],
    [0.455, 0.89, pale],
    [0.58, 0.79, mid],
    [0.6, 0.66, dark],
    [0.7, 0.63, low],
    [0.725, 0.7, pale],
    [0.87, 0.52, mid],
    [1, 0.2, top],
  ];
  const grey = stack(0x4b5364, 0x9c8a77, 0xb9a585, 0xe6d3a4, 0x6d6066, 0xefdfb6);
  const russet = stack(0x523f53, 0x9c5a4e, 0xc07b62, 0xeab690, 0x74434a, 0xf3cda6);
  for (const [x, z, kind] of reefs) {
    if (x > 0)
      lay.stack({
        x,
        z,
        h: kind ? range(1.3, 1.9) : range(0.6, 1),
        r: kind ? range(0.66, 0.82) : range(0.72, 0.9),
        warm: [0.05, 0.3, 0.5][kind],
        cap: kind && random() < 0.6 ? 0.9 : 0,
      });
  }

  // ---- Wrack line, shells and driftwood ---------------------------------------
  const clearing = (x, z) => map.events.some((e) => hypot(e.x - x, e.z - z) < 0.6);
  function shell(x, z, r) {
    const a = tau * random(),
      c = pick([0xfff6de, 0xffa279, 0xf17757]),
      foot = v(x, 0.02, z, 0xb76e52);
    let last;
    for (let i = 0; i <= 14; i++) {
      const b = a - 1.05 + i * 0.15,
        l = i % 2 ? 0.72 : 1.08;
      const row = [
        v(x + 0.62 * r * cos(b), r * 0.342 * l, z + 0.62 * r * sin(b), c, l),
        v(x + r * l ** 0.24 * cos(b), 0.02, z + r * l ** 0.24 * sin(b), ivory, l),
      ];
      if (last) {
        tri(foot, row[0], last[0]);
        quad(last[0], row[0], row[1], last[1]);
      }
      last = row;
    }
  }
  function star(x, z, r) {
    const a = tau * random();
    for (let j = 0; j < 5; j++) {
      const b = a + (j * tau) / 5;
      leaf(x, 0.02, z, b, r, 0.004, r * 0.24, 0xf36343, 0.14 * r);
      for (const t of [0.3, 0.57])
        lump(x + r * t * cos(b), 0.03, z + r * t * sin(b), 0.013, 0.022, 0.013, ivory, 5);
    }
    lump(x, 0.016, z, r * 0.33, 0.045, r * 0.33, 0xff9853, 7);
  }
  for (let j = 0; j < 2300; j++) {
    const x = range(-0.4, 21.4),
      z = range(-1, 79),
      d = shore(x, z);
    if (d < 0.16 || !strand(round(x), round(z)) || solid(round(x), round(z))) continue;
    at(x, z, true);
    const c = pick([0xfff0bd, 0xd89160, 0xe3a368, 0xffe4a1]);
    for (let i = 0; i < 4; i++) {
      const r = range(0.013, 0.068);
      fleck(x + jitter(0.24), z + jitter(0.11), r, 0.45 * r, c, r * jitter(0.6), 0.018);
    }
    // Kelp and sea glass collect along last night's tide.
    if (abs(d - 0.62 - 0.12 * sin(z * 1.7 + x)) < 0.09)
      for (let i = 0; i < 4; i++)
        flake(
          x + jitter(0.12),
          0.016,
          z + jitter(0.12),
          range(0.04, 0.13),
          range(0.014, 0.03),
          pick([0x6b6a3a, 0x8c7a3e, 0x4f5f42, 0xa9864e]),
          0.014,
          random() * 3,
        );
    if (clearing(x, z)) continue;
    if (random() < 0.16) {
      const s = range(0.02, 0.07);
      lump(x, -0.002, z, s, 0.5 * s, 0.8 * s, pick([0x936363, 0xdaa073, ivory, 0x7fc4b4]), 6);
    }
    if (d > 0.3 && d < 1.3 && j % 9 === 1) shell(x, z, range(0.08, 0.15));
    if (d > 0.3 && d < 1 && j % 71 === 2) star(x, z, range(0.13, 0.2));
  }
  for (const [x, z, angle, len] of [
    [8.4, 31.5, 0.4, 0.8],
    [12.3, 35.2, -0.5, 0.9],
    [14.4, 48.3, 0.3, 0.85],
    [16.4, 53.4, -0.2, 1],
    [13.6, 51.3, 1.1, 0.6],
    [8.2, 62.2, -0.35, 0.9],
    [6.8, 68.4, 1.2, 0.8],
    [9.4, 72.3, 0.2, 0.95],
    [17.2, 60, 0.08, 0.8],
  ]) {
    at(x, z);
    const p = (s, t, y) => [
      x + s * len * cos(angle) - t * sin(angle),
      y,
      z + s * len * sin(angle) + t * cos(angle),
    ];
    stem(
      [p(-0.48, 0.05, 0.03), p(-0.21, 0, 0.05), p(0.17, 0, 0.055), p(0.44, 0.15, 0.045)],
      [0.015, 0.05, 0.06, 0.022],
      [ivory, 0xcfa77c, 0xb8875f, ivory],
      7,
    );
    stem(
      [p(0.11, 0, 0.05), p(0.21, -0.068, 0.11), p(0.38, -0.18, 0.075)],
      [0.036, 0.028, 0.008],
      0xe8cfa4,
      5,
    );
    for (let i = 0; i < 5; i++) {
      const [u, , t] = p(range(-0.41, 0.5), range(-0.19, 0.12), 0),
        s = range(0.03, 0.07);
      lump(u, 0, t, s, 0.7 * s, 0.76 * s, pick([ivory, 0xe6a974, 0xb97853]), 6);
    }
  }
  // Beach morning-glory creeps out from the foot of the bluffs.
  for (let i = 0; i < 74; i++) {
    const x = range(1, 21),
      z = range(1, 72),
      X = round(x),
      Z = round(z);
    if (!strand(X, Z) || solid(X, Z) || shore(x, z) < 0.75 || gate(X, Z - 1) || clearing(x, z)) continue;
    const [d] = escape(x, z, (a, b) => !bluff(a, b), 2);
    if (d > 0.55) continue;
    at(x, z);
    const a = PI + jitter(0.9),
      n = 9,
      pts = Array.from({ length: n }, (_, k) => [
        x + 0.1 * k * cos(a) + 0.03 * sin(k * 2),
        0.025,
        z + 0.1 * k * sin(a) * 0.6 + 0.05 * sin(k),
      ]);
    stem(pts, 0.009, 0x7a8f3f, 3);
    pts.forEach(([u, y, t], k) => {
      for (const s of [-1, 1])
        leaf(
          u,
          y,
          t,
          a + s * range(0.8, 1.4),
          range(0.09, 0.15),
          0.04,
          0.055,
          pick([0x6b9f3c, 0x93bd45, 0x4f8a3f]),
          0.02,
        );
      if (k % 4 === 2) bloom(u, 0.05, t, 0.075, 0xf77fb0);
    });
  }

  // ---- Lawns ------------------------------------------------------------------
  // The marked clumps are knee-high lilies. The rest is loose summer meadow.
  for (let z = 50; z < height; z++)
    for (let x = 14; x < 35; x++) {
      if (id(x, z) !== 4) continue;
      at(x, z);
      const c = pick([0xff5d48, 0xff7a4a, 0xf4495a]);
      tuft(x, 0.01, z, 0.34, 0x5a9a3c, 14);
      for (let i = 0; i < 7; i++) {
        const a = i * 2.4 + x,
          r = 0.1 + 0.035 * i,
          h = 0.3 - 0.02 * i,
          X = x + r * cos(a),
          Z = z + r * sin(a) * 0.85;
        stem(
          [
            [x + r * 0.4 * cos(a), 0, z + r * 0.4 * sin(a)],
            [X, h, Z],
          ],
          0.009,
          0x5a8f3a,
          3,
        );
        bloom(X, h, Z, 0.115, i % 3 === 2 ? 0xffd9a0 : c, 6);
      }
    }
  for (let i = 0; i < 520; i++) {
    const x = range(6, 33),
      z = range(14, 79),
      X = round(x),
      Z = round(z);
    if (!lawn(X, Z) || !open(X, Z) || id(X, Z) === 0xd || (abs(x - 26.5) < 1.2 && z > 49 && z < 68)) continue;
    if (noise(x * 0.5, z * 0.5 + 20) < 0.56) continue;
    const c = pick([0xffffff, 0xfff6de, 0xffc34a, 0xff9c86]);
    for (let k = 0; k < 4; k++) flower(x + jitter(0.35), z + jitter(0.3), c);
  }
  for (const [x, z] of [
    [32, 54],
    [30, 62],
  ]) {
    at(x, z);
    boulder(x, z, 0.43, 0.66, [
      [0, 0.88, 0x573a48],
      [0.3, 1, 0x9a6456],
      [0.55, 0.92, 0xc98b6d],
      [0.62, 0.94, 0xe9b994],
      [0.7, 0.78, 0x9a6456],
      [1, 0.4, 0xdfae8a],
    ]);
    for (let i = 0; i < 5; i++)
      tuft(x + jitter(0.4), 0.01, z + range(0.2, 0.42), range(0.16, 0.26), pick([0x86b23e, 0x6b9a3a]), 8);
  }
  // Pebbles kicked along the sandy lane, and little wind-blown fans at its ends.
  for (let i = 0; i < 260; i++) {
    const z = range(49.4, 67.4),
      s = random() < 0.5 ? -1 : 1,
      x = 26.5 + s * (random() < 0.6 ? range(0.68, 0.98) : range(0, 0.8));
    at(x, z, true);
    const r = range(0.018, 0.06);
    if (i % 3) flake(x, 0.012, z, r * 1.3, r * 0.7, pick([0xffe4a1, 0xc98f5c, 0xf6cf92]), 0.012, jitter(1));
    else if (!clearing(x, z))
      lump(x, -0.004, z, r, r * 0.7, r * 0.85, pick([0xd9b08a, 0xb48d74, 0xecd3a4]), 6);
  }
  // Grit, chips and thyme on the limestone shelves.
  for (let z = 0; z < 49; z++)
    for (let x = 15; x < 40; x++) {
      if (!shelf(x, z) || !open(x, z) || id(x, z) === 0xe8) continue;
      at(x, z);
      const [e] = escape(x, z, (a, b) => !wall(a, b), 2);
      for (let j = 0; j < 8; j++) {
        const r = range(0.02, 0.085);
        flake(
          x + jitter(0.49),
          0.016,
          z + jitter(0.49),
          r * 1.3,
          r * 0.65,
          tone(pick([0xf3deb0, 0xa98668, 0xcda97c, 0xe9cc97]), 0xd8955c, x),
          0.012,
          jitter(0.6),
        );
      }
      if ((e < 0.6 && random() < 0.6) || random() < 0.13) {
        const a = x + jitter(0.4),
          b = z + jitter(0.4);
        if (clearing(a, b)) continue;
        if (random() < 0.55)
          for (let j = 0; j < 4; j++) {
            const r = range(0.035, 0.11);
            lump(a + jitter(0.2), -0.005, b + jitter(0.16), r, r * 0.6, r * 0.8, pick(rubble), 6);
          }
        else tuft(a, 0.01, b, range(0.12, 0.22), pick([moss, 0xa9a845, 0x8b9a40]), 8);
      }
    }

  // ---- Assemble -----------------------------------------------------------------
  const meshes = [...patches.values()].filter((p) => p.index.length);
  const spot = (p, k) => [p.pos[3 * k], p.pos[3 * k + 1], p.pos[3 * k + 2]].map((e) => round(e * 400)).join();
  for (const p of meshes) {
    const g = (p.geometry = new T.BufferGeometry());
    g.setAttribute("position", new T.Float32BufferAttribute(p.pos, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(p.rgb, 3));
    g.setIndex(p.index);
    g.computeVertexNormals();
    const n = g.attributes.normal;
    for (const k of p.weld) {
      const key = spot(p, k),
        sum = welds.get(key) ?? [0, 0, 0];
      welds.set(key, [sum[0] + n.getX(k), sum[1] + n.getY(k), sum[2] + n.getZ(k)]);
    }
  }
  const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  for (const p of meshes) {
    const n = p.geometry.attributes.normal;
    for (const k of p.weld) {
      const [a, b, c] = welds.get(spot(p, k)),
        l = hypot(a, b, c) || 1;
      n.setXYZ(k, a / l, b / l, c / l);
    }
    const mesh = new T.Mesh(p.geometry, material);
    if (p.ground) mesh.userData.fieldMaterial = 1;
    root.add(mesh);
  }
}
