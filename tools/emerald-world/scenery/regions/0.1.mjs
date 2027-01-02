// Slateport City. The interview, the queue, the clerks and Scott all belong
// to the cartridge, including the objects which only appear once.
export const name = "Slateport City";
export const actors = {
  1: 2,
  2: 8,
  3: 3,
  4: 4,
  5: 1,
  6: 2,
  7: 4,
  8: 1,
  9: 3,
  10: 7,
  11: 8,
  12: 3,
  13: 3,
  14: 4,
  15: 2,
  16: 3,
  17: 7,
  18: 3,
  19: 3,
  20: 8,
  21: 8,
  22: 2,
  23: 7,
  24: 8,
  25: 2,
  26: 3,
  27: 3,
  28: 3,
  29: 3,
  30: 3,
  31: 3,
  32: 3,
  33: 3,
  34: 4,
  35: 2,
};

// Water, beach and banks are drawn by shoreline.mjs.
const beachy = new Set([0x124, 0x275, 0x276, 0x2bc, 0x2c4]);
const afloat = (t) =>
  (t >= 0x150 && t <= 0x19a) ||
  (t >= 0x338 && t <= 0x33a) ||
  (t >= 0x340 && t <= 0x342) ||
  (t >= 0x346 && t <= 0x34a) ||
  [
    0x11d, 0x123, 0x125, 0x12b, 0x12c, 0x12d, 0x145, 0x146, 0x27d, 0x34e, 0x34f, 0x356, 0x357, 0x35e, 0x35f,
    0x368, 0x370, 0x378, 0x380,
  ].includes(t);
export const shore = {
  kind: "cliff",
  sand: (map) => (x, z) => beachy.has(map.tile(x, z)),
  water: (map) => (x, z) => map.water(x, z) || (afloat(map.tile(x, z)) && map.solid(x, z)),
  bank: () => (x, z) => z < 27,
  beyond: (x, z) => (x < 0 ? z >= 4 : x >= 40 ? true : undefined),
};

export default function slateport(
  { T, root, map, random, tree, path, house, serviceIcon, sign, flower, buildings = [] },
  coast,
) {
  const { sin, cos, PI, abs, min, max, hypot, floor, sqrt } = Math;
  const tau = 2 * PI,
    range = (a, b) => a + random() * (b - a);
  const pick = (list) => list[floor(random() * list.length)];
  const smooth = T.MathUtils.smoothstep;
  const cream = 0xffefc8,
    ivory = 0xfff8e2,
    butter = 0xffd78c,
    gold = 0xffba3f;
  const copper = 0xb66634,
    oak = 0xc17b43,
    wood = 0x925135,
    nut = 0x653938;
  const coal = 0x23354c,
    marine = 0x215478,
    teal = 0x167e83,
    jade = 0x35ae99;
  const sky = 0x77d9d6,
    ice = 0xb2f4df,
    red = 0xe04c35,
    wine = 0x963647;
  const leaf = 0x419647,
    lime = 0x94c83c,
    pine = 0x237355,
    pink = 0xff7676;
  const sides = [-1, 1],
    palette = new Map();
  function paint(c) {
    if (c.isColor) return c;
    if (!palette.has(c)) palette.set(c, new T.Color(c));
    return palette.get(c);
  }
  const tone = (c, k) => paint(c).clone().multiplyScalar(k);
  const mix = (a, b, k) => paint(a).clone().lerp(paint(b), k);

  // Work in the same five-tile neighborhoods as the iOS culler. Split
  // normals at folded edges, share them over blown glass and turned wood.
  const batches = new Map();
  function batch(x, z, ground = false) {
    const key = [floor((x + 0.5) / 5), floor((z + 0.5) / 5), +ground].join(",");
    if (!batches.has(key)) batches.set(key, { p: [], c: [], i: [], ground });
    return batches.get(key);
  }
  function point(b, x, y, z, c, k = 1) {
    const rgb = paint(c);
    b.c.push(rgb.r * k, rgb.g * k, rgb.b * (0.15 + 0.85 * k));
    return b.p.push(x, y, z) / 3 - 1;
  }
  function quad(b, a, u, v, w) {
    b.i.push(a, u, v, a, v, w);
  }
  function face(c, ...points) {
    const b = batch(points[0][0], points[0][2]),
      j = b.p.length / 3;
    for (const [x, y, z, k] of points) point(b, x, y, z, c, k);
    for (let i = 2; i < points.length; i++) b.i.push(j, j + i - 1, j + i);
  }
  function connect(b, lower, n) {
    for (let i = 0; i < n; i++) {
      const l = lower + i,
        r = lower + ((i + 1) % n);
      quad(b, l, r, r + n, l + n);
    }
  }
  // Profile rows: height, radius, highlight, optional horizontal drift.
  function turn(c, x, y, z, profile, n = 12, depth = 1, front = false) {
    const b = batch(x, z);
    for (const [j, [h, r, k, dx = 0]] of profile.entries()) {
      const start = b.p.length / 3;
      for (let i = 0; i < n; i++) {
        const a = (i * tau) / n,
          d = cos(a) * r * depth;
        point(b, x + sin(a) * r + dx, y + (front ? -d : h), z + (front ? h : d), c, k);
      }
      if (j) connect(b, start - n, n);
      if (j === profile.length - 1 || !j)
        for (let i = 2; i < n; i++) b.i.push(start, start + i - (j ? 1 : 0), start + i - (j ? 0 : 1));
    }
  }
  function drum(c, x, y, z, r, h, n = 12, depth = 1) {
    turn(
      c,
      x,
      y,
      z,
      [
        [-h / 2, r, 0.68],
        [h / 2, r, 1],
      ],
      n,
      depth,
    );
  }
  function coin(c, x, y, z, r, d = 0.08, n = 18) {
    turn(
      c,
      x,
      y,
      z,
      [
        [-d / 2, r, 0.64],
        [d * 0.27, r, 1],
        [d / 2, r * 0.91, 1.08],
      ],
      n,
      1,
      true,
    );
  }
  // Indexed, smooth little ellipsoids for fruit, petals and finials.
  const ico = new T.IcosahedronGeometry(1, 0).attributes.position;
  const pts = [],
    tris = [];
  for (let i = 0; i < ico.count; i++) {
    const a = new T.Vector3().fromBufferAttribute(ico, i);
    let j = pts.findIndex((p) => p.equals(a));
    if (j < 0) j = pts.push(a) - 1;
    tris.push(j);
  }
  function bud(c, x, y, z, w, h = w, d = w) {
    const b = batch(x, z),
      j = b.p.length / 3;
    for (const v of pts) point(b, x + w * v.x, y + h * v.y, z + d * v.z, c, 0.86 + 0.33 * v.y);
    for (const i of tris) b.i.push(j + i);
  }
  function spar(c, a, e, radius, end = radius, n = 6) {
    const b = batch(a[0], a[2]),
      j = b.p.length / 3;
    const axis = new T.Vector3(e[0] - a[0], e[1] - a[1], e[2] - a[2]).normalize();
    const u = abs(axis.y) > 0.9 ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 1, 0);
    const v = new T.Vector3().crossVectors(axis, u).normalize();
    u.crossVectors(v, axis);
    for (const p of [a, e])
      for (let i = 0; i < n; i++) {
        const t = (tau * i) / n,
          r = p === a ? radius : end,
          s = r * sin(t),
          q = r * cos(t);
        point(
          b,
          p[0] + q * u.x + s * v.x,
          p[1] + q * u.y + s * v.y,
          p[2] + q * u.z + s * v.z,
          c,
          p === a ? 0.82 : 1,
        );
      }
    connect(b, j, n);
  }
  function line(c, ps, r, n = 5) {
    for (let i = 1; i < ps.length; i++) spar(c, ps[i - 1], ps[i], r, r, n);
  }
  function arc(c, x, y, z, r, thickness, a = 0, e = tau, n = 18) {
    line(
      c,
      Array.from({ length: n + 1 }, (_, i) => {
        const t = a + ((e - a) * i) / n;
        return [x + r * cos(t), y + r * sin(t), z];
      }),
      thickness,
    );
  }
  function rim(x, z, w, d, r) {
    const a = w / 2,
      b = d / 2;
    if (!r)
      return [
        [x - a, z + b],
        [x + a, z + b],
        [x + a, z - b],
        [x - a, z - b],
      ];
    return [
      [x - a + r, z + b],
      [x + a - r, z + b],
      [x + a, z + b - r],
      [x + a, z - b + r],
      [x + a - r, z - b],
      [x - a + r, z - b],
      [x - a, z - b + r],
      [x - a, z + b - r],
    ];
  }
  function box(c, x, y, z, w, h, d, r = 0) {
    const b = batch(x, z),
      points = rim(x, z, w, d, min(w * 0.45, d * 0.45, r));
    const top = y + h / 2,
      foot = y - h / 2,
      j = b.p.length / 3;
    for (const [u, v] of points) point(b, u, top, v, c, 1.04);
    for (let i = 2; i < points.length; i++) b.i.push(j, j + i - 1, j + i);
    for (let i = 0; i < points.length; i++) {
      const [u, v] = points[i],
        [p, q] = points[(i + 1) % points.length],
        k = b.p.length / 3;
      point(b, u, foot, v, c, 0.65);
      point(b, p, foot, q, c, 0.65);
      point(b, p, top, q, c);
      point(b, u, top, v, c);
      quad(b, k, k + 1, k + 2, k + 3);
    }
  }
  // Paint shallow details into the paving, below the actors' soles.
  function patch(c, x, z, w, d, y = 0.021, n = 7, skew = 0) {
    const b = batch(x, z, true),
      j = b.p.length / 3;
    for (let i = 0; i < n; i++) {
      const t = (tau * i) / n,
        v = d * cos(t);
      point(b, x + w * sin(t) + skew * v, y, z + v, c, 1 - 0.14 * cos(t));
    }
    for (let i = 2; i < n; i++) b.i.push(j, j + i - 1, j + i);
  }
  function pennant(x, y, z, c, size = 1) {
    const p = [x, y, z];
    spar(nut, [x, y - size * 0.94, z], p, 0.032);
    bud(gold, x, y + 0.018, z, 0.078);
    for (let i = 0; i < 4; i++) {
      const pt = (t, f) => [
        x + t * size,
        y + size * (0.073 * sin(t * 6) - 0.06 - f * (1 - t) * 0.49),
        z + size * 0.137 * sin(7 * t),
        1 - 0.24 * f,
      ];
      const a = i * 0.25,
        b = a + 0.25;
      if (i === 3) face(c, pt(a, 1), pt(b, 0), pt(a, 0));
      else face(i === 0 ? cream : c, pt(a, 1), pt(b, 1), pt(b, 0), pt(a, 0));
    }
  }

  // The beach, decks and water cover the outdoor brush. Wide, buried
  // paths suppress its grass without visiting every water tile per blade.
  for (const [x, z, u, v, r] of [
    [-2, 6, -2, 20, 5.28],
    [-3, 20, -3, 56, 4.84],
    [7.7, 38.1, 7.7, 49.8, 6.72],
    [1, 59.1, 38, 59.1, 4.91],
    [24, 51.9, 39, 51.9, 3.76],
    [30, 24, 36, 24, 7.91],
    [29, 32, 39, 32, 7.19],
    [37, 2, 40, 14, 5.04],
    [26, 41, 38, 41, 7.88],
    [4.9, 52, 11.7, 52, 4.23],
    [30, 11, 35, 11, 2.8],
    [3.3, 35, 11.8, 35, 3.51],
    [22, 48.88, 25, 48.88, 2.63],
    [36, 55, 39, 55, 3.54],
    [24.2, 20.2, 26.2, 19.7, 2.87],
    [22.93, 26.7, 23.61, 27.81, 1.85],
  ])
    path(
      [
        [x, z],
        [u, v],
      ],
      r,
    );
  path(
    [
      [18.12, -13],
      [17.91, 4.3],
      [18.12, 9],
      [18, 14],
    ],
    1.23,
  );
  path(
    [
      [9, 14],
      [18, 14],
      [28, 14],
      [28, 12],
    ],
    1.45,
  );
  path(
    [
      [10, 11.8],
      [10.12, 17.5],
      [9.95, 27],
      [10, 35],
    ],
    1.38,
  );
  path(
    [
      [5, 19],
      [5, 20.4],
      [10, 20.55],
      [18, 20.39],
      [19, 19],
    ],
    0.96,
  );
  path(
    [
      [4, 25.94],
      [4.2, 27.64],
      [10, 27.52],
      [18, 27.56],
      [23, 27.62],
    ],
    1.09,
  );
  path(
    [
      [13, 26],
      [13, 27.47],
    ],
    0.83,
  );
  path(
    [
      [18, 20.5],
      [18.12, 28],
      [17.93, 38],
      [18, 48],
      [18, 58.2],
    ],
    1.43,
  );
  path(
    [
      [13, 52],
      [17, 52.26],
      [22, 52.11],
    ],
    1.5,
  );
  path(
    [
      [18, 39.6],
      [24, 39.59],
      [26, 38],
    ],
    1.04,
  );
  path(
    [
      [18, 46],
      [21, 45.99],
      [21, 44],
    ],
    0.96,
  );

  const wet = new Set([0x11d, 0x123, 0x125, 0x12b, 0x12c, 0x12d, 0x145, 0x146]);
  const reef = (t) => t >= 0x150 && t <= 0x16c;
  const mooring = (t) =>
    (t >= 0x338 && t <= 0x33a) ||
    (t >= 0x340 && t <= 0x342) ||
    (t >= 0x346 && t <= 0x34a) ||
    [0x34e, 0x34f, 0x356, 0x357, 0x35e, 0x35f, 0x368, 0x370, 0x378, 0x380].includes(t);
  function ocean(x, z) {
    if (x < 0) return z >= 4;
    if (x >= map.width) return true;
    const t = map.tile(x, z);
    return (
      wet.has(t) ||
      (t >= 0x150 && t <= 0x19a) ||
      mooring(t) ||
      (z === 32 && x >= 24 && x <= 31) ||
      t === 0x27d
    );
  }
  const beach = (t) => [0x124, 0x275, 0x276, 0x2bc, 0x2c4].includes(t);
  const ripple = (x, z) =>
    0.46 * sin(2.7 * z + x + sin(3 * x)) + 0.31 * cos(6.7 * z - 1.45 * x) + 0.23 * sin(11 * z + 3 * x);
  // Meet the shore at y=0. Out in the channel, clear the five steps of
  // quantized grit on the compiler's floor by a further two steps.
  const waterline = 0,
    skin = waterline + 7 / 768;
  function seaLevel(x, z) {
    // Test all cells sharing a corner so adjoining sheets agree exactly.
    for (let j = max(0, Math.ceil(z - 0.5)); j <= min(59, z + 0.5); j++)
      for (let i = Math.ceil(x - 0.5); i <= x + 0.5; i++) if (!ocean(i, j)) return waterline;
    return skin;
  }
  function seaPoint(x, z) {
    let shore = 3.5;
    for (let j = max(0, floor(z) - 3); j <= min(59, z + 4); j++)
      for (let i = floor(x) - 3; i <= x + 4; i++)
        if (!ocean(i, j) || (i >= 0 && i < 40 && map.solid(i, j)))
          shore = min(shore, hypot(max(0, abs(x - i) - 0.5), max(0, abs(z - j) - 0.5)));
    const w = ripple(x, z);
    const c = mix(0x2479b9, 0x18b9bd, 0.31 + 0.25 * sin(x * 0.75 + z * 0.39) + 0.19 * w);
    c.lerp(paint(0x42d4c1), 1 - smooth(shore + w * 0.26, 0, 2.46));
    c.lerp(paint(0xb2f2d7), 0.83 * (1 - smooth(shore, 0, 0.68)));
    return c.multiplyScalar(0.989 + 0.151 * w + 0.036 * sin(17 * z + 5 * x));
  }
  function sandPoint(x, z) {
    return mix(0xebb06f, 0xffe29f, 0.48 + 0.23 * sin(2 * z - x) + 0.16 * ripple(x, z));
  }
  // Concentrate the first subdivision beside the bank. Query both
  // neighbours on a shared edge so there are no cracks in the foam.
  function coastSample(x, z, i, j, axis) {
    if (i !== 1 && i !== 2) return i / 3;
    const s = i === 1 ? -1 : 1;
    const a = x + (axis === 0 ? s : 0),
      e = z + (axis === 1 ? s : 0);
    const edge = j === 0 ? -1 : j === 3 ? 1 : 0;
    if (e < 0 || e >= map.height) return i / 3;
    const otherZ = e + (axis === 0 ? edge : 0);
    const near =
      !ocean(a, e) ||
      (edge && otherZ >= 0 && otherZ < map.height && !ocean(a + (axis === 1 ? edge : 0), otherZ));
    return near ? 0.5 + 0.454 * s : i / 3;
  }
  function sheet(x, z, sea) {
    const b = batch(x, z, true);
    const N = x < 0 || x >= 40 ? 1 : 3;
    for (let v = 0; v <= N; v++)
      for (let u = 0; u <= N; u++) {
        const a = x - 0.5 + (sea && N === 3 ? coastSample(x, z, u, v, 0) : u / N);
        const e = z - 0.5 + (sea && N === 3 ? coastSample(x, z, v, u, 1) : v / N);
        const h = sea ? seaLevel(a, e) : 0.016;
        const k = point(b, a, a > 39.5 ? -0.032 : h, e, sea ? seaPoint(a, e) : sandPoint(a, e));
        if (u && v) {
          // At a concave corner the diagonal must reach the raised point.
          // Otherwise three shore samples form a coplanar patch of turf.
          const opposite = k - N - 2;
          if (b.p[k * 3 + 1] === waterline && b.p[opposite * 3 + 1] === waterline)
            quad(b, k - 1, k, k - N - 1, opposite);
          else quad(b, opposite, k - 1, k, k - N - 1);
        }
      }
    // Broken strokes of sun and thin foam lines against the masonry.
    if (x >= 40) return;
    if (sea) {
      if (random() < 0.52) {
        const u = x + range(-0.23, 0.23),
          v = z + range(-0.31, 0.31);
        patch(
          mix(seaPoint(u, v), ice, range(0.31, 0.66)),
          u,
          v,
          range(0.09, 0.31),
          range(0.018, 0.048),
          0.016,
          6,
          0.76,
        );
        if (random() < 0.57) patch(0xe5fff4, u + 0.12, v + 0.084, 0.093, 0.021, 0.019, 4, 0.76);
      }
      for (const [dx, dz] of [
        [0, 1],
        [1, 0],
        [0, -1],
        [-1, 0],
      ]) {
        if (z + dz < 0 || z + dz >= 60 || ocean(x + dx, z + dz)) continue;
        for (let i = -1; i <= 1; i++) {
          const t = i * 0.32 + range(-0.053, 0.053),
            u = x + 0.416 * dx + t * dz,
            v = z + 0.416 * dz + t * dx;
          const r = range(0.106, 0.202),
            w = range(0.026, 0.079);
          patch(i === 0 ? ice : 0xe2fff2, u, v, dx ? w : r, dx ? r : w, 0.02 + i * 0.002);
        }
      }
    } else
      for (let i = 0; i < 8; i++) {
        const r = range(0.017, 0.095);
        patch(
          pick([0xe09e66, cream, butter]),
          x + range(-0.47, 0.47),
          z + range(-0.47, 0.47),
          r,
          r * 0.61,
          0.022 + i * 0.001,
          5,
        );
      }
  }
  function rock(x, z, r) {
    coast.rock({ x, z, h: r * range(0.75, 1.3), r });
  }
  for (let z = 0; z < 60; z++)
    for (let x = -12; x < 51; x++) {
      const t = x < 0 || x >= map.width ? -1 : map.tile(x, z),
        sea = ocean(x, z);
      if (sea || beach(t)) sheet(x, z, sea);
      if (reef(t)) {
        rock(x, z, range(0.49, 0.74));
        rock(x - 0.32, z + 0.31, 0.28);
      }
    }
  // Continue the beach below the two exits. This lip drops under the
  // connecting route's surface as soon as it crosses the map seam.
  for (let x = -12; x <= 50; x++)
    for (const s of sides) {
      if (s < 0 && x < 36) continue;
      const edge = s > 0 ? 59.5 : -0.5;
      const sea = x < 8 || x > 35;
      const b = batch(x, edge, true),
        c = sea ? seaPoint : sandPoint;
      for (let j = 0; j <= 7; j++) {
        const z = edge + s * (j === 0 ? 0 : j === 1 ? 0.07 : j - 1);
        const height = (u) => (j || u > 39.5 ? -0.038 : sea ? seaLevel(u, edge) : 0.016);
        const i = point(b, x - s * 0.5, height(x - s * 0.5), z, c(x - s * 0.5, z));
        point(b, x + s * 0.5, height(x + s * 0.5), z, c(x + s * 0.5, z));
        if (j) quad(b, i - 2, i, i + 1, i - 1);
      }
    }

  // Long planks break across joists, with staggered butt joints, nail heads
  // and streaks of blond grain. The museum island has its own shell paving.
  const decks = [
    [21.48, 25.64, 25.52, 29.48],
    [23.54, 32.51, 38.5, 34.5],
    [23.54, 34.5, 31.5, 38.52],
    [19.46, 38.52, 38.46, 42.12],
    [19.46, 42.12, 32.38, 47.03],
    [19.48, 51, 28.47, 53.54],
    [28.47, 50.4, 30.56, 56.42],
    [30.56, 50.4, 34.47, 51.53],
    [34.47, 50.4, 37.34, 56.42],
    [30.56, 54.51, 34.47, 56.42],
    [31.57, 56.42, 33.47, 58.59],
  ];
  function wharf(x, z, u, v) {
    const count = Math.ceil((v - z) * 3.3),
      w = (v - z) / count;
    for (let i = 0; i < count; i++) {
      const a = z + w * i,
        e = a + w;
      let l = x;
      while (l < u) {
        let r = l + range(2.48, 4.56) * (l === x ? range(0.32, 1) : 1);
        if (u - r < 0.83) r = u;
        const b = batch((l + r) * 0.5, a, true);
        const color = mix(0xbd7852, 0xf2bd7c, range(0.26, 0.95));
        const j = point(b, l, 0.017, a, wood);
        point(b, l, 0.017, e, wood);
        point(b, r, 0.017, e, wood);
        point(b, r, 0.017, a, wood);
        quad(b, j, j + 1, j + 2, j + 3);
        const k = point(b, l + 0.01, 0.024, a + 0.009, color, 1.16);
        point(b, l + 0.01, 0.024, e - 0.008, color, 0.86);
        point(b, r - 0.01, 0.024, e - 0.008, color, 0.91);
        point(b, r - 0.01, 0.024, a + 0.009, color, 1.06);
        quad(b, k, k + 1, k + 2, k + 3);
        if (r - l > 0.83) {
          for (const end of [l + 0.095, r - 0.095]) patch(wood, end, a + w * 0.33, 0.021, 0.021, 0.029, 5);
          patch(
            tone(color, random() < 0.6 ? 0.83 : 1.19),
            (l + r) / 2,
            range(a + 0.06, e - 0.06),
            (r - l) * range(0.13, 0.42),
            0.012,
            0.028,
            5,
          );
        }
        l = r;
      }
    }
  }
  for (const deck of decks) wharf(...deck);
  // Soft-edged stretches of shell limestone exposed through the ochre dust.
  function stonework(x, z) {
    const b = batch(x, z, true);
    const field = (u, v) =>
      mix(0xc88d67, 0xffdead, 0.55 + 0.15 * sin(u * 2 + v * 4) + 0.13 * cos(v * 2.7 - u));
    const j = point(b, x - 0.5, 0.013, z - 0.5, field(x - 0.5, z - 0.5));
    point(b, x - 0.5, 0.013, z + 0.5, field(x - 0.5, z + 0.5));
    point(b, x + 0.5, 0.013, z + 0.5, field(x + 0.5, z + 0.5));
    point(b, x + 0.5, 0.013, z - 0.5, field(x + 0.5, z - 0.5));
    quad(b, j, j + 1, j + 2, j + 3);
  }
  const market = (x, z) => x >= 2 && x <= 13 && z >= 33 && z <= 55;
  function street(x, z) {
    const t = map.tile(x, z);
    return (
      market(x, z) ||
      (t >= 0x208 && t <= 0x21f) ||
      [0x232, 0x233, 0x23a, 0x23b, 0x244, 0x24b, 0x24c, 0x277].includes(t)
    );
  }
  for (let z = 0; z < 60; z++)
    for (let x = 0; x < 40; x++) {
      if (market(x, z) || (x >= 25 && x <= 36 && z >= 22 && z <= 30 && !ocean(x, z))) stonework(x, z);
      if (!street(x, z) && !(z === 29 && x >= 27 && x <= 35)) continue;
      for (let m = 0; m < 4; m++) {
        const u = x + range(-0.48, 0.48),
          v = z + range(-0.48, 0.48);
        if (cos(u * 3.2 + v) * sin(2 * v - u) + random() < 0.49) continue;
        for (let k = 0; k < 3; k++) {
          const a = u + range(-0.33, 0.33),
            e = v + range(-0.22, 0.22),
            w = range(0.055, 0.204);
          const h = 0.018 + k * 0.003;
          patch(0xcf9260, a, e, w, w * 0.61, h, 7, 0.17);
          patch(
            pick([0xfad193, 0xeeb77c, 0xffe1ac]),
            a + 0.008,
            e - 0.025,
            w * 0.95,
            w * 0.55,
            h + 0.002,
            7,
            0.17,
          );
        }
      }
    }
  function compass(x, z, r) {
    const b = batch(x, z, true);
    for (let i = 0; i < 32; i++) {
      const a = (i * tau) / 32,
        e = a + tau / 32;
      const mark = (t, s, c) => point(b, x + sin(t) * s * r, 0.032, z + cos(t) * s * r, c);
      quad(b, mark(a, 1, wood), mark(e, 1, wood), mark(e, 0.92, cream), mark(a, 0.92, cream));
      quad(
        b,
        mark(a, 0.92, cream),
        mark(e, 0.92, cream),
        mark(e, 0.8, i % 2 ? butter : copper),
        mark(a, 0.8, i % 2 ? butter : copper),
      );
    }
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 4,
        p = (t, s) => [x + r * s * sin(t), 0.035, z + r * s * cos(t)];
      const tip = p(a, i % 2 ? 0.58 : 0.83),
        center = [x, 0.035, z];
      face(i % 2 ? copper : marine, center, p(a - 0.43, 0.22), tip);
      face(i % 2 ? gold : teal, center, tip, p(a + 0.43, 0.22));
    }
    patch(cream, x, z, r * 0.12, r * 0.12, 0.041, 10);
  }
  compass(18, 27.76, 1.12);
  compass(18, 14, 0.85);
  compass(10, 34.12, 0.89);
  compass(18, 52, 0.92);
  compass(30.5, 28.16, 0.81);

  // Fan-shaped leaves with a raised midrib, a darker folded half and
  // visible sky between the fronds.
  function frond(x, y, z, t, l, lift, w, drop, c, split = false) {
    const b = batch(x, z),
      n = split ? 8 : 3,
      start = b.p.length / 3;
    for (let i = 0; i <= n; i++) {
      const f = i / n,
        a = t + 0.2 * f,
        u = x + l * f * sin(a),
        v = z + l * f * cos(a);
      const h = y + lift * f + drop * 4 * f * (1 - f);
      const width = w * (0.09 + 0.91 * sin(PI * f) ** 0.66);
      const k = 0.56 + f * 0.68;
      for (let s = -1; s <= 1; s++) {
        const d = width * s * (split && i % 2 ? 0.71 : 1);
        point(b, u + cos(a) * d, h - abs(d) * 0.44, v - sin(a) * d, c, k * (1 + s * 0.18));
      }
      if (i)
        for (let j = 0; j < 2; j++) {
          const q = start + (i - 1) * 3 + j;
          quad(b, q, q + 3, q + 4, q + 1);
        }
    }
  }
  function spray(x, y, z, s, c = leaf, n = 8) {
    for (let i = 0; i < n; i++) {
      const u = random();
      frond(
        x,
        y,
        z,
        i * 2.4,
        s * (1 - u * 0.72),
        s * (0.29 + u * 0.88),
        s * 0.205,
        s * 0.16,
        mix(c, lime, random() * 0.76),
      );
    }
  }
  function blossoms(x, y, z, s, c) {
    bud(pine, x, y, z, s, 0.81 * s, s * 0.91);
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4,
        u = x + sin(a) * s * 0.68,
        v = z + cos(a) * s * 0.7,
        h = y + s * range(0.14, 0.68);
      bud(pick([leaf, lime, 0x69b536]), u, h, v, s * 0.48, s * 0.53, s * 0.49);
      bud(i % 3 ? c : cream, u, h + s * 0.36, v + 0.06, s * 0.228);
    }
  }
  function palm(x, z, s, lean) {
    const u = x + lean,
      y = s * 2.49;
    for (let i = 0; i < 9; i++) {
      const f = i / 9,
        r = (0.192 - 0.072 * f) * s;
      turn(
        i % 3 === 0 ? wood : oak,
        x + lean * f * f,
        f * y,
        z,
        [
          [0, r, 0.62],
          [s * 0.26, r * 0.87, 1, (lean * (2 * f + 1 / 9)) / 9],
          [s * 0.3, r * 1.05, 1.12, (lean * (2 * f + 1 / 9)) / 9],
        ],
        8,
      );
    }
    for (let i = 0; i < 13; i++) {
      const r = i / 13;
      frond(
        u,
        y,
        z,
        i * 2.4,
        s * (1.51 - 0.98 * r),
        s * (1.86 * r - 0.94),
        s * 0.274,
        0.71 * s,
        mix(pine, lime, r * 0.93),
        true,
      );
    }
    for (let i = -1; i <= 1; i++)
      bud(i ? copper : gold, u + i * 0.174, y - 0.11, z + 0.135, 0.14, 0.17, 0.145);
    spray(x, 0, z, 0.55);
  }
  for (let z = 1; z < 10; z += 2.31)
    for (let x = 1; x < 36; x += 2.47) {
      const t = map.tile(Math.round(x), Math.round(z));
      if (t !== 0xc6 && t !== 0xc7) continue;
      let a = x + range(-0.22, 0.22),
        b = z + range(-0.21, 0.21),
        size = range(0.89, 1.21);
      // Leave a full crown's clearance beside Surf and the Route 110 throat.
      if (x < 2 && z > 3) {
        a = 1.92;
        size = 0.81;
      }
      if (x >= 20 && x < 22) a = 21.95;
      tree(a, b, size);
    }
  for (let z = 0; z < 14; z++)
    for (let x = 0; x < 36; x++) {
      if (map.tile(x, z) === 0x16) {
        blossoms(x, 0.21, z, 0.56, pick([pink, gold, cream]));
        if (z < 7 && x % 2) spray(x, 0.36, z, 0.65);
      }
    }
  tree(2, 10.19, 0.77);
  for (const [x, z, s, a] of [
    [2.04, 11.84, 0.82, 0.12],
    [7, 11, 0.77, 0.036],
    [13, 11, 0.734, 0.026],
    [27, 25.59, 0.752, -0.12],
    [34, 25.59, 0.746, 0.12],
    [33.26, 6.8, 1.28, 0.44],
    [2, 5, 1.18, -0.37],
  ])
    palm(x, z, s, a);
  for (const [x, z] of [
    [7, 10],
    [7, 11],
    [7, 12],
    [13, 10],
    [13, 11],
    [13, 12],
    [27, 25],
    [27, 26],
    [34, 25],
    [34, 26],
  ])
    blossoms(x, 0.28, z, 0.54, pink);
  for (let z = 31; z <= 50; z++) {
    const x = z === 31 ? 14 : 15;
    if (map.tile(x, z) !== 4) continue;
    for (let j = 0; j < 14; j++)
      flower(x + range(-0.38, 0.38), z + range(-0.38, 0.38), pick([pink, gold, cream]));
    spray(x + 0.22, 0, z, 0.32);
  }
  for (const x of [2, 4, 6])
    for (let j = 0; j < 13; j++)
      flower(x + range(-0.39, 0.39), 31 + range(-0.39, 0.39), pick([red, pink, cream]));

  function bollard(x, z) {
    drum(coal, x, 0.11, z, 0.294, 0.18);
    drum(marine, x, 0.32, z, 0.172, 0.44);
    drum(cream, x, 0.48, z, 0.186, 0.11);
    drum(coal, x, 0.57, z, 0.26, 0.106);
    drum(gold, x, 0.635, z, 0.24, 0.067);
  }
  // Slab copings with a salt-dark base around the piers, and separate
  // timber-and-rope fences on dry ground. Endpoints are post centres.
  function wall(x, z, u, v, sea = true) {
    const len = hypot(u - x, v - z),
      dx = (u - x) / len,
      dz = (v - z) / len;
    const count = Math.ceil(len / (sea ? 1.16 : 1.55)),
      step = len / count;
    const pt = (a, y) => [x + dx * a, y, z + dz * a];
    const block = (c, t, y, w, h, d, r) => box(c, x + dx * t, y, z + dz * t, dx ? w : d, h, dz ? w : d, r);
    if (sea) block(marine, len / 2, 0.108, len + 0.46, 0.244, 0.39, 0.04);
    for (let i = 0; i <= count; i++) {
      const a = i * step;
      if (!sea || i % 3 === 0 || i === count) {
        if (sea) {
          block(0xa36953, a, 0.217, 0.41, 0.422, 0.41, 0.07);
          block(cream, a, 0.46, 0.49, 0.116, 0.49, 0.083);
        } else {
          block(wood, a, 0.36, 0.187, 0.76, 0.187, 0.022);
          block(teal, a, 0.621, 0.206, 0.17, 0.206, 0.02);
          block(butter, a, 0.759, 0.23, 0.095, 0.23, 0.052);
          if (i % 2 === 0) spray(x + dx * a, 0.01, z + dz * a, 0.329, pine, 6);
        }
      }
      if (i === count) continue;
      if (sea) {
        block(pick([0xf9cc93, 0xf3cd9c, 0xe4b584]), a + step / 2, 0.31, step - 0.023, 0.222, 0.38, 0.045);
      } else {
        block(0xd79656, a + step / 2, 0.29, step, 0.137, 0.094);
        line(cream, [pt(a, 0.59), pt(a + 0.5 * step, 0.478), pt(a + step, 0.59)], 0.041);
      }
    }
  }
  for (const edge of [
    [15, 3, 15, 8],
    [21, 3, 21, 8],
    [3, 8, 7.6, 8],
    [12.46, 8, 15, 8],
    [21, 8, 24.6, 8],
    [3, 8, 3, 21],
    [1, 21, 3, 21],
    [1, 21, 1, 55],
    [1, 32, 8, 32],
    [12, 32, 14, 32],
    [14, 32, 14, 50],
    [22, 18, 22, 25.8],
    [22, 29.3, 22, 34],
    [22, 34, 23.7, 34],
  ])
    wall(...edge, false);
  for (const edge of [
    [22, 26, 24.33, 26],
    [22, 29, 24.33, 29],
    [25, 22.96, 25, 25.21],
    [25.92, 22, 35, 22],
    [36, 23, 36, 30],
    [25, 30, 36, 30],
    [32, 16, 37.6, 16],
    [33, 39, 38, 39],
    [38, 39, 38, 42],
    [33, 42, 38, 42],
    [32, 43, 32, 47],
    [20, 47, 32, 47],
    [20, 48, 20, 51],
    [20, 51, 27, 51],
    [28, 50, 37, 50],
    [37, 50, 37, 56],
    [20, 54, 28, 54],
    [28, 54, 28, 56],
    [28, 56, 31, 56],
    [31, 56, 31, 58],
    [34, 56, 37, 56],
    [34, 56, 34, 58],
    [20, 54, 20, 58],
    [1, 56, 7, 56],
    [8, 57, 15, 57],
    [16, 57, 16, 58],
  ])
    wall(...edge);
  for (const [x, z] of [
    [33, 34],
    [37, 34],
    [32, 38],
    [36, 39],
    [38, 41],
    [31, 47],
  ])
    bollard(x, z);

  function lamp(x, y, z, r = 0.128) {
    drum(coal, x, y + r * 1.26, z, r * 0.79, 0.091, 8);
    turn(
      0xffdc70,
      x,
      y,
      z,
      [
        [-1.26 * r, 0.63 * r, 0.72],
        [-r, r, 1.15],
        [0.7 * r, r, 1.35],
        [r, 0.73 * r, 1],
      ],
      8,
    );
    drum(copper, x, y - r * 1.28, z, r * 0.81, 0.078, 8);
    for (const s of sides)
      spar(nut, [x + s * r * 0.61, y - r, z + r * 0.55], [x + s * r * 0.61, y + r, z + r * 0.55], 0.012);
  }
  function porthole(x, y, z, r) {
    coin(coal, x, y, z, r, 0.16);
    coin(gold, x, y, z + 0.081, r * 0.886, 0.088);
    coin(marine, x, y, z + 0.13, r * 0.73, 0.063);
    coin(sky, x, y - 0.03, z + 0.166, r * 0.62, 0.033);
    arc(ice, x, y, z + 0.202, r * 0.49, 0.025, 0.56, 2.31, 7);
    for (let i = 0; i < 6; i++)
      bud(cream, x + 0.79 * r * cos((i * PI) / 3), y + 0.79 * r * sin((i * PI) / 3), z + 0.133, 0.023);
  }
  function anchor(x, y, z, s) {
    const p = (a, b) => [x + a * s, y + b * s, z];
    arc(cream, x, y + s * 0.73, z, s * 0.19, s * 0.068, 0, tau, 12);
    spar(cream, p(0, 0.61), p(0, -0.71), s * 0.098);
    spar(cream, p(-0.47, 0.34), p(0.47, 0.34), s * 0.086);
    for (const d of sides) {
      line(cream, [p(0, -0.71), p(0.45 * d, -0.52), p(0.64 * d, -0.23)], 0.087 * s);
      face(gold, p(0.34 * d, -0.25), p(0.78 * d, -0.04), p(0.75 * d, -0.52));
    }
  }
  function windowBay(x, y, z, w, h = 1) {
    box(nut, x, y, z, w + 0.19, h + 0.2, 0.119, 0.038);
    box(cream, x, y, z + 0.053, w + 0.108, h + 0.108, 0.108);
    box(marine, x, y, z + 0.108, w, h, 0.07);
    box(sky, x, y - 0.081, z + 0.147, w - 0.045, h - 0.204, 0.02);
    for (const s of sides) {
      const a = x + s * w * 0.236;
      face(
        ice,
        [a - 0.16, y - h * 0.29, z + 0.16],
        [a - 0.061, y - h * 0.29, z + 0.16],
        [a + 0.14, y + 0.1, z + 0.16],
        [a + 0.032, y + 0.1, z + 0.16],
      );
    }
    box(cream, x, y, z + 0.168, 0.055, h, 0.05);
    box(cream, x, y + h * 0.158, z + 0.17, w, 0.053, 0.054);
    box(wood, x, y - h / 2 - 0.115, z + 0.091, w + 0.33, 0.134, 0.32, 0.055);
  }
  function entry(x, z, c, w = 1.14) {
    const r = w / 2;
    box(0xb77854, x, 0.049, z + 0.31, w + 0.53, 0.11, 0.65, 0.095);
    box(0xffda99, x, 0.106, z + 0.23, w + 0.42, 0.09, 0.59, 0.073);
    box(nut, x, 1.03, z, w + 0.376, 2.05, 0.145);
    box(coal, x, 1, z + 0.09, w + 0.043, 1.975, 0.064);
    for (const s of sides) {
      box(c, x + s * (r + 0.081), 1.061, z + 0.117, 0.158, 2.048, 0.24, 0.038);
      box(cream, x + s * (r + 0.081), 0.265, z + 0.13, 0.232, 0.34, 0.27, 0.036);
      box(gold, x + s * (r + 0.081), 1.91, z + 0.13, 0.234, 0.091, 0.26, 0.036);
      const a = x + s * (r * 0.5);
      box(c, a, 1.02, z + 0.139, r - 0.036, 1.806, 0.065);
      box(marine, a, 1.28, z + 0.176, r - 0.112, 1.074, 0.04);
      box(sky, a, 1.19, z + 0.205, r - 0.17, 0.862, 0.025);
      box(ice, a, 1.37, z + 0.226, r - 0.17, 0.079, 0.022);
      box(cream, a, 1.593, z + 0.231, r - 0.106, 0.041, 0.03);
      box(gold, x + s * 0.098, 0.909, z + 0.257, 0.051, 0.376, 0.07);
      box(tone(c, 0.67), a, 0.443, z + 0.178, r - 0.14, 0.323, 0.036);
    }
    box(cream, x, 2.045, z + 0.116, w + 0.54, 0.148, 0.387, 0.042);
    box(c, x, 2.148, z + 0.105, w + 0.65, 0.104, 0.441, 0.061);
  }
  function planter(x, z, w, c = pink) {
    box(wood, x, 0.443, z, w, 0.472, 0.425, 0.081);
    box(0xe59458, x, 0.646, z, w + 0.091, 0.11, 0.494, 0.068);
    for (let i = -1; i <= 1; i++) blossoms(x + i * w * 0.327, 0.727, z, 0.217, c);
  }
  // Copper and glazed tile hips. Offset the joints in successive courses,
  // flaring the bottom edge of each pan over a shaded drip line.
  function hip(x, y, z, w, d, h, c, cap = 0.94) {
    const rows = 6;
    const level = (t) => y + h * (0.68 * t + 0.32 * t * t);
    for (const s of sides) {
      box(nut, x, y - 0.081, z + s * (d * 0.5 - 0.084), w, 0.224, 0.177);
      box(butter, x, y - 0.107, z + s * d * 0.5, w, 0.06, 0.051);
      box(wood, x + s * (w * 0.5 - 0.085), y - 0.086, z, 0.162, 0.231, d);
      for (let i = 0; i < rows; i++) {
        const a = i / rows,
          b = (i + 1) / rows;
        const width = (t) => w - 2 * t * cap;
        const n = Math.round(width(a) / 0.35);
        const p = (t, u, up, k) => [x + s * width(t) * u, level(t) + up, z + s * d * 0.5 * (1 - t), k];
        for (let j = 0; j < n; j++) {
          const l = j / n - 0.5,
            r = l + 1 / n;
          const tile = tone(c, range(0.85, 1.13));
          face(tile, p(a, l, 0.054, 1), p(a, r, 0.054, 1.1), p(b, r, 0, 0.66), p(b, l, 0, 0.79));
          face(tile, p(a, l, -0.012, 0.57), p(a, r, -0.012, 0.58), p(a, r, 0.054, 0.9), p(a, l, 0.054, 0.9));
        }
        const edge = (t, u, k) => [x + s * width(t) * 0.5, level(t) + k, z + s * d * 0.5 * (1 - t) * u];
        if (i === rows - 1) face(c, edge(a, 1, 0.054), edge(a, -1, 0.054), edge(1, 0, 0));
        else face(c, edge(a, 1, 0.054), edge(a, -1, 0.054), edge(b, -1, 0), edge(b, 1, 0));
        face(tone(c, 0.65), edge(a, 1, -0.01), edge(a, -1, -0.01), edge(a, -1, 0.054), edge(a, 1, 0.054));
        for (const side of sides) spar(tone(c, 1.24), edge(a, side, 0.064), edge(b, side, 0.064), 0.065);
      }
    }
    box(tone(c, 0.69), x, y + h + 0.064, z, w - 2 * cap + 0.38, 0.194, 0.294, 0.06);
    box(tone(c, 1.18), x, y + h + 0.157, z, w - 2 * cap + 0.42, 0.079, 0.224, 0.06);
  }
  function villa(x, z, width, door, c, trim, club = false) {
    const depth = club ? 3.036 : 2.02,
      mid = z - depth * 0.5;
    box(wood, x, 0.204, mid, width, 0.429, depth, 0.105);
    box(0xf5bd78, x, 1.25, mid, width - 0.062, 1.91, depth, 0.105);
    for (let i = 0; i < 10; i++)
      box(i % 2 ? butter : 0xffcc8a, x, 0.474 + i * 0.169, z - 0.028, width - 0.225, 0.153, 0.096);
    for (const s of sides) {
      const a = x + s * (width / 2 - 0.153);
      box(nut, a, 1.17, z, 0.186, 2.16, 0.23, 0.034);
      box(cream, a, 0.34, z, 0.25, 0.196, 0.29, 0.03);
      for (let i = 0; i < 4; i++) {
        const u = z - depth * (0.17 + 0.21 * i);
        box(wood, a, 2.028, u, 0.43, 0.148, 0.116);
      }
    }
    const windows = club ? [2.48, 5.52] : door ? [door + 1.59] : [25.34, 27.04, 28.68];
    for (const a of windows) {
      windowBay(a, 1.258, z + 0.04, club ? 0.924 : 1.02, 0.933);
      planter(a, z + 0.28, 1.17, club ? pink : gold);
      for (const s of sides) box(trim, a + s * 0.651, 1.275, z + 0.123, 0.155, 1.081, 0.113);
    }
    if (door) {
      buildings.push([door, z]);
      entry(door, z + 0.045, trim, club ? 1.23 : 1.04);
    }
    hip(x, 2.327, mid, width + 0.346, depth + 0.49, club ? 1.251 : 0.946, c, club ? 1.41 : 0.691);
    if (club) {
      coin(marine, x, 2.49, z + 0.231, 0.592, 0.214);
      coin(cream, x, 2.49, z + 0.353, 0.505, 0.094);
      for (const s of sides) {
        coin(red, x + s * 0.149, 2.58, z + 0.423, 0.184, 0.079);
        face(
          wine,
          [x + 0.15 * s, 2.2, z + 0.358],
          [x + 0.5 * s, 2.31, z + 0.358],
          [x + 0.719 * s, 1.838, z + 0.388],
          [x + 0.43 * s, 1.961, z + 0.389],
        );
      }
      face(red, [x, 2.116, z + 0.461], [x + 0.31, 2.49, z + 0.461], [x - 0.31, 2.49, z + 0.461]);
    } else {
      const a = x + width * 0.272;
      box(0xae6049, a, 3, mid - 0.132, 0.459, 1.08, 0.55, 0.033);
      box(butter, a, 3.51, mid - 0.132, 0.582, 0.17, 0.696, 0.046);
      box(nut, a, 3.601, mid - 0.132, 0.407, 0.022, 0.45);
    }
  }
  villa(5.5, 19, 3.74, 5, 0x715e91, red);
  villa(4, 26, 4.738, 4, 0x76a831, teal, true);
  villa(21.5, 44, 3.771, 21, 0x7065a2, red);
  villa(26.59, 44, 5.651, null, 0x686297, teal);
  buildings.push([26.62, 44]);

  // The two north-facing BG events at each shop share one enamel plate.
  for (const [x, z, clinic] of [
    [19, 19, true],
    [13, 26, false],
  ]) {
    const first = root.children.length;
    house(x, z, clinic ? "center" : "mart");
    // Pull the stock eaves forward to clear the one-tile lane behind.
    for (const part of root.children.slice(first)) {
      part.position.z = z + 0.79 * (part.position.z - z);
      part.scale.z *= 0.79;
    }
    const a = x + 1.48,
      c = clinic ? red : marine;
    box(c, a, 1.504, z + 0.321, 1.331, 0.508, 0.132, 0.05);
    box(cream, a, 1.504, z + 0.397, 1.212, 0.417, 0.056);
    serviceIcon(a, 1.504, z + 0.43, 0.201, clinic);
  }
  for (const { x, z } of map.signs) {
    if ((z === 19 && x >= 20) || (z === 26 && (x === 14 || x === 15))) continue;
    sign(x, z);
    if (z === 36) continue;
    for (const s of sides) {
      spray(x + s * 0.28, 0.018, z, 0.198, pine, 5);
      flower(x + s * 0.29, z + 0.085, s === 1 ? gold : pink);
    }
  }

  // Battle Tent. A scalloped, tensioned roof above a ring of fabric
  // panels. Split the front curtains to leave Scott's full exit clear.
  buildings.push([10, 12]);
  const tentX = 10,
    tentZ = 9.768;
  const panels = 18;
  for (let i = 0; i < panels; i++) {
    const c = [red, cream, 0xf76540][i % 3];
    const panel = (f, h, r, k = 1) => {
      const a = ((i + f) * tau) / panels,
        swell = sin(f * PI);
      return [
        tentX + r * sin(a) * (1 + 0.039 * swell),
        h,
        tentZ + r * 0.897 * cos(a) * (1 + 0.039 * swell),
        k,
      ];
    };
    const section = [
      [2.072, 2.42, 0.67],
      [2.3, 2.458, 1.09],
      [2.65, 2.212, 1],
      [3.12, 1.61, 0.99],
      [3.35, 1.066, 0.95],
      [3.73, 0.451, 1.07],
      [4.173, 0.098, 0.96],
    ];
    for (let j = 0; j < 4; j++) {
      const a = j / 4,
        b = (j + 1) / 4,
        edge = (f) => 1.909 - 0.161 * sin(PI * f);
      if (i !== 0 && i !== panels - 1) {
        face(
          i % 2 ? 0xf4b071 : 0xd85039,
          panel(a, 0.06, 2.318, 0.51),
          panel(b, 0.06, 2.318, 0.51),
          panel(b, 2.08, 2.216),
          panel(a, 2.08, 2.216),
        );
      }
      face(
        gold,
        panel(a, edge(a), 2.42),
        panel(b, edge(b), 2.42),
        panel(b, 2.076, 2.42, 0.69),
        panel(a, 2.076, 2.42, 0.69),
      );
      for (let m = 1; m < section.length; m++)
        face(
          c,
          panel(a, ...section[m - 1]),
          panel(b, ...section[m - 1]),
          panel(b, ...section[m]),
          panel(a, ...section[m]),
        );
    }
    if (i !== 0) {
      spar(wine, panel(0, 0.05, 2.345), panel(0, 2.19, 2.385), 0.083);
      bud(gold, ...panel(0, 2.279, 2.461).slice(0, 3), 0.098);
    }
    line(
      cream,
      section.map(([h, r]) => panel(0, h + 0.028, r + 0.01)),
      0.023,
    );
  }
  drum(gold, 10, 4.088, tentZ, 0.192, 0.199);
  pennant(10, 4.937, tentZ, red, 1.164);
  box(coal, 10, 1, 11.449, 1.59, 2, 0.181);
  for (const s of sides) {
    for (const t of sides) {
      const a = 10 + s * 2.08,
        b = 10 + t * 1.973;
      drum(oak, a, 0.17, b, 0.068, 0.34, 8);
      spar(butter, [a, 0.281, b], [10 + s * 1.62, 2.265, tentZ + t * 1.55], 0.026);
    }
    const u = 10 + s * 0.862;
    turn(
      red,
      u,
      0,
      11.947,
      [
        [0.04, 0.294, 0.74],
        [0.9, 0.151, 1.06, s * 0.14],
        [1.7, 0.283, 0.91],
        [2.35, 0.31, 1.15, -s * 0.26],
      ],
      10,
    );
    drum(gold, u + s * 0.14, 0.91, 11.947, 0.19, 0.163);
    lamp(u + s * 0.36, 1.55, 11.897);
  }
  arc(marine, 10, 1.72, 12.03, 1.04, 0.164, 0, PI);
  arc(cream, 10, 1.72, 12.16, 1.04, 0.066, 0, PI);
  coin(marine, 10, 2.538, 12.192, 0.611, 0.206);
  coin(cream, 10, 2.538, 12.309, 0.493, 0.107);
  // A folded compass rose in the tent's original enamel rim.
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4;
    const p = (t, r, d) => [10 + r * sin(t), 2.538 + r * cos(t), 12.35 + d];
    for (const side of sides)
      face(
        side === 1 ? red : wine,
        p(a, 0, 0.142),
        p(a, i % 2 ? 0.298 : 0.444, 0.014),
        p(a + (side * PI) / 8, 0.162, 0.011),
      );
  }

  // Cross sections of the two standing-seam roofs. Clerestory panes
  // follow the curve, with proud ribs over the seams and a rolled fascia.
  function vault(x, y, z, w, d, h, c, glass) {
    const p = (a, b, r = 0) => [x + a * (w / 2 + r) * sin(b), y + (h + r) * cos(b), z + d / 2];
    const panel = (a, b, v, r = 0, k = 1) => {
      const q = p(a, b, r);
      return [q[0], q[1], q[2] - v, k];
    };
    for (const s of sides) {
      for (let i = 0; i < 9; i++) {
        const a = (PI * i) / 18,
          b = a + PI / 18;
        const left = s === 1 ? a : b,
          right = s === 1 ? b : a;
        face(cream, [x, y, z + d / 2], p(s, right), p(s, left));
        face(wood, [x, y, z - d / 2], panel(s, left, d), panel(s, right, d));
        const pane = glass && (i === 2 || i === 3 || i === 6);
        for (let j = 0; j < 6; j++) {
          const paint = pane && j > 0 && j < 5 ? (j % 2 ? sky : 0x52adc1) : tone(c, range(0.87, 1.04));
          const lo = (j * d) / 6,
            hi = lo + d / 6;
          face(
            paint,
            panel(s, left, lo, 0, 0.86),
            panel(s, right, lo),
            panel(s, right, hi, 0, 0.93),
            panel(s, left, hi, 0, 0.81),
          );
          if (pane && j) spar(marine, panel(s, a, lo, 0.028), panel(s, b, lo, 0.028), 0.027);
        }
        spar(tone(c, 1.13), panel(s, b, 0, 0.019), panel(s, b, d, 0.019), 0.044);
        spar(nut, panel(s, a, 0), panel(s, b, 0), 0.111);
        spar(butter, panel(s, a, -0.076, 0.024), panel(s, b, -0.076, 0.024), 0.064);
      }
    }
    spar(c, panel(1, 0, 0, 0.03), panel(1, 0, d, 0.03), 0.111);
  }

  // Harbor terminus: striped pilot house, clock in the pediment, blue
  // wave frieze and a pair of brass-rimmed roundels facing the interview.
  buildings.push([28, 12]);
  box(0x93624b, 28, 0.133, 7.161, 6.809, 0.294, 0.621, 0.116);
  box(marine, 28, 0.268, 9.653, 6.854, 0.551, 4.75, 0.227);
  box(cream, 28, 1.393, 9.643, 6.764, 2.214, 4.738, 0.218);
  for (let i = 0; i < 9; i++) box(i % 2 ? ivory : cream, 28, 0.599 + i * 0.216, 12.014, 6.416, 0.206, 0.061);
  for (const s of sides) {
    const a = 28 + 3.165 * s;
    box(teal, a, 1.384, 12.008, 0.242, 2.434, 0.242, 0.038);
    for (let j = 0; j < 6; j++) {
      const x = 28 + s * (1.04 + j * 0.361);
      const y = 0.781 + 0.132 * sin(j * 1.93);
      box(j % 2 ? teal : 0x298fb1, x, (y + 0.381) / 2, 12.065, 0.369, y - 0.381, 0.056);
      spar(
        sky,
        [x - s * 0.18, y, 12.119],
        [x + s * 0.18, 0.781 + 0.132 * sin((j + 1) * 1.93), 12.119],
        0.051,
      );
    }
    porthole(28 + 1.935 * s, 1.647, 12.091, 0.538);
    lamp(28 + s * 0.992, 1.631, 12.231, 0.147);
    planter(28 + s * 2.54, 12.255, 0.951, gold);
  }
  box(marine, 28, 2.46, 9.662, 7.156, 0.241, 5.046, 0.138);
  box(gold, 28, 2.541, 9.662, 7.193, 0.072, 5.07, 0.131);
  vault(28, 2.56, 9.681, 7.16, 4.977, 1.235, red, false);
  entry(28, 12.082, marine, 1.279);
  coin(marine, 28, 3.045, 12.234, 0.704, 0.224, 32);
  coin(gold, 28, 3.045, 12.386, 0.597, 0.112, 32);
  coin(ivory, 28, 3.045, 12.451, 0.526, 0.065, 32);
  for (let i = 0; i < 12; i++) {
    const a = (i * PI) / 6;
    bud(marine, 28 + 0.442 * cos(a), 3.045 + 0.442 * sin(a), 12.498, i % 3 ? 0.028 : 0.048);
  }
  line(
    coal,
    [
      [27.791, 3.165, 12.524],
      [28, 3.045, 12.524],
      [28.238, 3.327, 12.524],
    ],
    0.041,
  );
  coin(red, 28, 3.045, 12.541, 0.065);
  for (const s of sides) {
    box(teal, 28 + s * 1.586, 2.755, 12.201, 1.225, 0.167, 0.12);
    box(gold, 28 + s * 1.366, 2.971, 12.214, 0.804, 0.09, 0.097);
  }
  box(wine, 28, 3.788, 9.343, 1.346, 0.261, 1.392, 0.147);
  box(cream, 28, 4.151, 9.343, 1.114, 0.665, 1.108, 0.117);
  for (let j = 0; j < 3; j++) box(marine, 28, 4.051 + 0.121 * j, 9.904, 0.774, 0.069, 0.048);
  hip(28, 4.616, 9.343, 1.641, 1.536, 0.542, teal, 0.637);
  pennant(28, 5.838, 9.343, red);

  // Twin windscoops. The cream return curls inside a flared red bell.
  // The signal halyards dip from the pilot house to the intake collars.
  for (const s of sides) {
    const x = 28 + s * 2.365,
      z = 10.56;
    turn(
      wine,
      x,
      3.19,
      z,
      [
        [0, 0.46, 0.57],
        [0.39, 0.415, 0.89],
        [0.47, 0.32, 1],
      ],
      14,
    );
    turn(
      ivory,
      x,
      3.61,
      z,
      [
        [0, 0.269, 0.74],
        [0.49, 0.26, 1],
        [0.67, 0.195, 1],
        [0.75, 0.065, 1],
      ],
      14,
    );
    drum(gold, x, 3.739, z, 0.29, 0.085, 14);
    turn(
      ivory,
      x,
      4.107,
      z,
      [
        [-0.17, 0.161, 0.72],
        [0.064, 0.268, 1],
        [0.35, 0.398, 1.08],
      ],
      16,
      1,
      true,
    );
    turn(
      red,
      x,
      4.107,
      z,
      [
        [0.337, 0.419, 0.76],
        [0.438, 0.437, 1],
        [0.459, 0.36, 1.09],
        [0.357, 0.332, 0.56],
      ],
      16,
      1,
      true,
    );
    coin(wine, x, 4.107, z + 0.376, 0.329, 0.035, 16);
    const rig = (t) => [28 + s * (0.53 + 1.835 * t), 4.44 - 0.442 * t - 0.117 * sin(PI * t), 9.8 + 0.79 * t];
    line(
      nut,
      Array.from({ length: 9 }, (_, i) => rig(i / 8)),
      0.018,
    );
    for (let j = 0; j < 3; j++) {
      const cloth = (u, h) => {
        const [a, b, c] = rig(0.061 + 0.257 * j + 0.211 * u);
        return [a, b - h * (0.36 - 0.102 * u), c + h * (0.093 + 0.117 * sin(PI * u)), 1 - 0.28 * h];
      };
      for (let k = 0; k < 3; k++) {
        const a = k / 3,
          b = (k + 1) / 3;
        face(
          k === 1 ? ivory : [marine, gold, teal][s > 0 ? j : 2 - j],
          cloth(a, 0),
          cloth(b, 0),
          cloth(b, 1),
          cloth(a, 1),
        );
      }
    }
  }

  // Oceanic Museum. A sea-green glass rotunda on a stepped limestone
  // plinth. The two independent doors meet under the shell fanlight.
  buildings.push([30.5, 26]);
  box(0xa67259, 30.5, 0.143, 24.031, 6.113, 0.301, 4.202, 0.343);
  box(marine, 30.5, 0.419, 24.031, 6.038, 0.346, 4.157, 0.388);
  box(0x6fbebe, 30.5, 1.549, 24.02, 5.916, 2.223, 3.986, 0.41);
  for (const s of sides) {
    const u = 30.5 + s * 2.059;
    windowBay(u, 1.5, 26.023, 0.884, 1.434);
    for (const a of [1.347, 2.768]) {
      const x = 30.5 + s * a;
      turn(
        cream,
        x,
        0,
        26.051,
        [
          [0.119, 0.243, 0.66],
          [0.493, 0.226, 0.88],
          [0.58, 0.169, 1.06],
          [2.146, 0.139, 1],
          [2.232, 0.235, 0.76],
          [2.421, 0.267, 1.1],
        ],
        12,
      );
      drum(gold, x, 2.149, 26.051, 0.19, 0.092);
      drum(teal, x, 0.563, 26.051, 0.208, 0.079);
    }
    lamp(u, 1.951, 26.38, 0.158);
  }
  entry(30.5, 26.053, marine, 2.059);
  for (const [y, w, d, h, c] of [
    [2.462, 6.255, 4.437, 0.231, marine],
    [2.599, 6.418, 4.577, 0.132, cream],
    [2.724, 6.29, 4.491, 0.14, gold],
    [2.866, 6.124, 4.355, 0.211, teal],
  ])
    box(c, 30.5, y, 24.212, w, h, d - 0.292, 0.594);
  for (let i = -9; i <= 9; i++) box(cream, 30.5 + i * 0.265, 2.389, 26.24, 0.139, 0.208, 0.133);
  const dome = [
    [2.922, 2.658],
    [3.155, 2.565],
    [3.539, 2.182],
    [3.895, 1.588],
    [4.13, 0.872],
    [4.169, 0.257],
  ];
  function glassPoint(i, j, k = 1) {
    const [y, r] = dome[j],
      a = (i * tau) / 24;
    return [30.5 + r * sin(a), y, 24.119 + r * 0.59 * cos(a), k];
  }
  for (let i = 0; i < 24; i++) {
    for (let j = 0; j < dome.length - 1; j++) {
      const c = mix(teal, sky, 0.38 + 0.39 * sin(i * 2.7) + 0.06 * j);
      face(
        c,
        glassPoint(i, j, 0.84),
        glassPoint(i + 1, j, 0.73),
        glassPoint(i + 1, j + 1),
        glassPoint(i, j + 1, 1.24),
      );
    }
    line(
      i % 3 ? 0x28747d : cream,
      dome.map((_, j) => glassPoint(i, j)),
      i % 3 ? 0.034 : 0.06,
    );
    for (const j of [1, 3]) spar(gold, glassPoint(i, j), glassPoint(i + 1, j), 0.033);
  }
  drum(gold, 30.5, 4.21, 24.119, 0.416, 0.175, 18);
  bud(ice, 30.5, 4.459, 24.119, 0.356, 0.413, 0.356);
  for (const s of sides)
    for (const t of sides) {
      const u = 30.5 + 2.58 * s,
        v = 24.228 + t * 1.463;
      drum(copper, u, 3.012, v, 0.222, 0.265);
      bud(butter, u, 3.22, v, 0.216);
    }
  coin(marine, 30.5, 2.736, 26.369, 0.632, 0.192, 28);
  for (let i = -3; i <= 3; i++) {
    const t = i * 0.376;
    spar(
      i % 2 ? butter : gold,
      [30.5, 2.452, 26.475],
      [30.5 + 0.52 * sin(t), 2.529 + 0.65 * cos(t), 26.524],
      0.049,
      0.123,
      8,
    );
    bud(cream, 30.5 + 0.52 * sin(t), 2.529 + 0.65 * cos(t), 26.524, 0.118);
  }
  bud(ice, 30.5, 2.477, 26.597, 0.173);

  // Stern's. There is a second clear cell at (26,37) behind the warp.
  // Recess the lobby into the shed instead of running the wall through it.
  buildings.push([26, 38], [29.5, 38]);
  box(0x644543, 27.5, 0.319, 34.605, 7.914, 0.659, 3.554, 0.102);
  box(oak, 27.5, 1.594, 34.978, 7.78, 2.415, 2.794, 0.134);
  box(wood, 27.5, 0.912, 33.526, 7.78, 0.623, 0.57, 0.107);
  for (const [x, w] of [
    [24.468, 1.718],
    [29.012, 4.751],
  ]) {
    box(nut, x, 1.319, 37.194, w, 2.627, 1.69, 0.071);
    box(marine, x, 0.233, 37.209, w, 0.449, 1.692, 0.091);
  }
  for (let i = 0; i < 23; i++)
    if (abs(23.861 + i * 0.33 - 26) > 0.751)
      box(pick([oak, 0xcf8647, 0xad613a]), 23.861 + i * 0.33, 1.559, 38.018, 0.317, 2.062, 0.132);
  for (let j = 0; j < 5; j++) {
    const a = 23.795 + j * 1.865;
    box(marine, a, 1.402, 38.096, 0.143, 2.737, 0.208);
    box(gold, a, 0.496, 38.193, 0.213, 0.123, 0.115);
  }
  box(marine, 27.5, 2.747, 35.925, 8.105, 0.306, 3.201, 0.12);
  box(0x45738a, 27.5, 2.514, 33.939, 7.839, 0.163, 0.846, 0.074);
  box(marine, 29.521, 2.747, 37.857, 4.054, 0.306, 0.782, 0.12);
  for (const s of sides) {
    const a = 27.5 + s * 2.027,
      lip = s < 0 ? 37.513 : 38.243;
    box(copper, a, 2.802, lip + 0.013, 4.041, 0.103, 0.107);
    vault(a, 2.862, (lip + 34.413) / 2, 4.046, lip - 34.413, 1.197, 0x40758a, true);
    coin(marine, a, 3.314, lip + 0.072, 0.449, 0.181);
    if (s < 0) anchor(a, 3.29, lip + 0.173, 0.403);
    else
      for (let j = -2; j <= 2; j++)
        box(butter, a, 3.312 + j * 0.117, 38.422, 0.641 - 0.092 * abs(j), 0.048, 0.064);
  }
  // A pair of projecting eaves flanks the open slot over the lobby.
  for (const [x, w] of [
    [24.384, 1.813],
    [27.114, 0.793],
  ]) {
    box(teal, x, 2.656, 37.854, w, 0.149, 0.861, 0.046);
    box(gold, x, 2.651, 38.254, w, 0.069, 0.112);
    for (let j = 0; j < floor(w * 5); j++)
      box(j % 2 ? jade : 0x2f898a, x - w * 0.5 + 0.14 + 0.2 * j, 2.741, 37.869, 0.14, 0.033, 0.743);
  }
  entry(26, 36.389, teal);
  box(butter, 26, 0.052, 37.686, 1.236, 0.093, 2.035);
  for (const s of sides) {
    box(teal, 26 + s * 0.657, 1.164, 38.107, 0.136, 2.317, 0.204);
    box(gold, 26 + s * 0.657, 0.48, 38.109, 0.165, 0.087, 0.246);
  }
  box(marine, 26, 2.41, 38.085, 1.562, 0.451, 0.211);
  for (let i = 0; i < 8; i++)
    box(i % 2 ? cream : teal, 25.312 + i * 0.196, 2.233, 38.238, 0.194, 0.133, 0.39);
  porthole(24.565, 1.55, 38.108, 0.437);
  box(nut, 29.291, 1.362, 38.182, 3.289, 2.446, 0.12);
  for (const s of sides) {
    const a = 29.291 + s * 0.79;
    box(wood, a, 1.272, 38.261, 1.493, 2.214, 0.114);
    for (let i = 0; i < 5; i++) box(0xc57847, a + (i - 2) * 0.293, 1.234, 38.339, 0.271, 2.05, 0.089);
    for (const y of [0.309, 2.11]) box(nut, a, y, 38.406, 1.493, 0.153, 0.09);
    spar(nut, [a - s * 0.667, 0.282, 38.426], [a + s * 0.67, 2.113, 38.426], 0.087);
    box(gold, a - s * 0.598, 1.069, 38.473, 0.056, 0.321, 0.058);
  }
  for (const a of [25.156, 26.846, 30.994]) lamp(a, 1.98, 38.378, 0.162);
  for (const a of [24.323, 28.465]) {
    drum(coal, a, 3.784, 35.31, 0.277, 1.58);
    for (let i = 0; i < 3; i++) drum(i === 2 ? nut : red, a, 4.12 + i * 0.197, 35.31, 0.302, 0.123);
    drum(0x16263c, a, 4.58, 35.31, 0.238, 0.023);
  }
  for (const a of [21.54, 22.838]) {
    for (const s of sides) spar(wood, [a, 0.038, 35.5 + 0.705 * s], [a, 0.61, 35.5 + 0.35 * s], 0.099);
    box(nut, a, 0.326, 35.5, 0.139, 0.151, 1.404);
  }
  spar(nut, [23.176, 0, 34.746], [23.176, 3.136, 34.746], 0.13);
  spar(wood, [23.188, 1.539, 34.746], [21.324, 3.114, 35.499], 0.097);
  spar(oak, [23.37, 3.014, 34.663], [21.046, 3.014, 35.624], 0.123);
  spar(coal, [21.28, 3.04, 35.51], [21.28, 1.66, 35.51], 0.024);
  coin(gold, 21.28, 1.772, 35.51, 0.169);
  arc(coal, 21.28, 1.484, 35.51, 0.146, 0.037, PI * 0.52, PI * 2.05, 11);

  // A stayed derrick with a reeved tackle and a hand winch. Follow
  // the diagonal of the existing jib back to the foot of the mast.
  const mast = [23.176, 3.975, 34.746],
    sheave = [21.28, 3.103, 35.51];
  spar(wood, [23.176, 2.99, 34.746], mast, 0.122, 0.083);
  drum(marine, 23.176, 3.899, 34.746, 0.147, 0.183);
  bud(gold, ...mast, 0.123);
  spar(coal, mast, sheave, 0.033);
  for (const t of [0.32, 0.65]) {
    const u = 23.176 - 1.896 * t,
      v = 34.746 + 0.764 * t;
    spar(copper, [u, 3.019, v], [u, 3.975 - 0.872 * t, v], 0.047);
  }
  for (const [x, y, z, r] of [
    [...sheave, 0.288],
    [23.176, 2.044, 34.746, 0.387],
  ]) {
    coin(marine, x, y, z, r, 0.312, 16);
    coin(gold, x, y, z + 0.164, r * 0.84, 0.086, 16);
    coin(wood, x, y, z + 0.214, r * 0.586, 0.049, 12);
    coin(butter, x, y, z + 0.254, r * 0.243, 0.069, 8);
  }
  spar(coal, [21.495, 3.113, 35.51], [21.337, 1.785, 35.51], 0.023);
  spar(coal, [21.23, 3.32, 35.51], [23.398, 2.278, 34.746], 0.027);
  spar(marine, [23.176, 2.044, 35.022], [23.394, 1.805, 35.022], 0.052);
  spar(oak, [23.394, 1.805, 35.022], [23.394, 1.805, 35.271], 0.062);
  bud(gold, 23.394, 1.805, 35.271, 0.067);

  // Only the permanently solid moorings are represented. Each little
  // clinker hull has a shaped bow, an inset well, thwarts and tied canvas.
  function hull(x, y, z, k, c, dry = false) {
    const p = (u, h, v) => [x + k * u, y + h * k, z + v * k];
    const sections = [
      [-1.381, 0.045, 0.18],
      [-0.917, 0.428, 0.06],
      [-0.377, 0.587, 0],
      [0.39, 0.601, 0],
      [1.037, 0.497, 0.053],
      [1.256, 0.378, 0.106],
    ];
    for (const s of sides) {
      const row = (i, j) => {
        const [a, d, l] = sections[i];
        return p(
          a * [0.79, 0.929, 1, 1, 0.925][j],
          [0, 0.215, 0.501, 0.611, 0.586][j] + l,
          d * s * [0.52, 0.85, 1, 1.033, 0.83][j],
        );
      };
      for (let i = 1; i < sections.length; i++) {
        for (let j = 0; j < 4; j++)
          face(
            [nut, c, dry ? oak : ivory, butter][j],
            row(i - 1, j),
            row(i, j),
            row(i, j + 1),
            row(i - 1, j + 1),
          );
        face(
          wood,
          row(i - 1, 4),
          row(i, 4),
          p(sections[i][0] * 0.925, 0.29, 0),
          p(sections[i - 1][0] * 0.925, 0.29, 0),
        );
      }
      for (const i of [0, 5])
        face(
          c,
          row(i, 0),
          row(i, 3),
          p(sections[i][0], 0.611 + sections[i][2], 0),
          p(sections[i][0] * 0.79, 0, 0),
        );
    }
    for (const a of [-0.673, 0.097, 0.78])
      box(butter, x + a * k, y + 0.567 * k, z, 0.158 * k, 0.075 * k, 0.913 * k);
    if (dry) {
      // Steam-bent frames still proud of the unfinished gunwale.
      for (const [u, d, l] of sections.slice(1, -1)) {
        const keel = p(u * 0.925, 0.287, 0);
        for (const t of sides) {
          const end = p(u, 0.769 + l, t * d * 1.065);
          line(
            butter,
            [keel, p(u * 0.94, 0.337 + l, t * d * 0.64), p(u, 0.59 + l, t * d * 0.924), end],
            0.039,
          );
          bud(copper, ...end, 0.051);
        }
      }
      return;
    }
    patch(0x218d9c, x, z, 1.351 * k, 0.739 * k, 0.021, 13);
    spar(wood, p(0.114, 0.422, 0), p(0.114, 2.547, 0), 0.054, 0.034);
    for (const a of [-1.31, 1.213]) spar(cream, p(a, 0.693, 0), p(0.114, 2.334, 0), 0.016);
    for (const s of sides) {
      const panel = (t, u) =>
        p(
          0.114 + s * (1 - t) * u * (s === 1 ? 0.81 : 1.117),
          0.831 + t * (s === 1 ? 1.094 : 1.515),
          0.038 + 0.281 * sin(u * PI) * (1 - t),
        );
      for (let j = 0; j < 4; j++) {
        const a = j / 4,
          b = a + 0.25;
        face(c, panel(0, a), panel(0, b), panel(0.153, b), panel(0.153, a));
        face(s > 0 ? cream : ice, panel(0.153, a), panel(0.153, b), panel(1, 0));
      }
    }
    pennant(x + 0.114 * k, y + 2.594 * k, z, red, 0.523 * k);
  }
  hull(22.064, 0.31, 35.52, 1, 0x9a563b, true);
  for (const z of [35, 36]) box(wood, 22, 0.123, z, 2.684, 0.211, 0.24, 0.04);
  hull(34, waterline, 36.985, 1.046, teal);
  hull(37, waterline, 37.88, 0.789, red);
  hull(35, waterline, 44.981, 1.016, marine);
  hull(36, waterline, 48.842, 0.97, teal);
  // Only one solid cell remains at the eastern edge.
  hull(39, waterline, 44.098, 0.39, red);
  for (const [a, b, c, d] of [
    [34, 37.46, 33.91, 38.92],
    [37, 38.197, 36, 39],
    [35, 44.49, 35.47, 42],
    [36, 49.22, 36.15, 50],
    [39, 43.89, 38, 42],
  ]) {
    line(
      wood,
      [
        [a, 0.57, b],
        [(a + c) / 2, 0.173, (b + d) / 2],
        [c, 0.449, d],
      ],
      0.023,
    );
  }

  // Raised lantern on the south breakwater. Narrow the waist so the
  // east walk and the man just north of the lawn stay in view.
  const lx = 32.5,
    lz = 53.897;
  buildings.push([lx, 54]);
  box(0xbb916a, lx, 0.097, 53.5, 1.899, 0.17, 1.846, 0.293);
  turn(
    cream,
    lx,
    0,
    lz,
    [
      [0, 0.936, 0.66],
      [0.34, 0.81, 1],
      [0.483, 0.744, 0.81],
      [2.716, 0.552, 1],
      [2.914, 0.801, 0.93],
    ],
    24,
  );
  for (const [y, r, h, c] of [
    [0.205, 0.834, 0.218, marine],
    [0.398, 0.786, 0.087, copper],
    [1.956, 0.649, 0.359, red],
    [2.835, 0.817, 0.199, marine],
    [2.994, 0.901, 0.12, cream],
    [3.151, 0.574, 0.223, red],
    [3.473, 0.461, 0.539, 0xffd162],
    [3.77, 0.535, 0.131, marine],
  ])
    drum(c, lx, y, lz, r, h, 24);
  porthole(lx, 1.175, lz + 0.609, 0.231);
  for (let i = 0; i < 12; i++) {
    const p = (t, y, r) => [lx + r * sin((t * PI) / 6), y, lz + r * cos((t * PI) / 6)];
    spar(marine, p(i, 3.021, 0.824), p(i, 3.434, 0.824), 0.024);
    spar(marine, p(i, 3.412, 0.824), p(i + 1, 3.412, 0.824), 0.031);
    if (i % 2 === 0) spar(nut, p(i, 3.167, 0.486), p(i, 3.784, 0.486), 0.036);
  }
  turn(
    red,
    lx,
    3.81,
    lz,
    [
      [0, 0.594, 0.65],
      [0.095, 0.598, 1],
      [0.362, 0.235, 1.02],
      [0.517, 0.087, 1.3],
    ],
    20,
  );
  bud(gold, lx, 4.385, lz, 0.134);
  for (const [x, z] of [
    [31.83, 54.19],
    [33.157, 54.231],
  ])
    spray(x, 0.01, z, 0.369);

  // Street shades are cantilevered from the two blocked end tiles.
  // Bows are shallow on the north side, looking over the walkable row
  // immediately behind each seller.
  function awning(x, z, w, c, accent, gate = false) {
    const h = gate ? 2.161 : 2.064,
      y0 = gate ? 2.04 : 1.954;
    const rear = gate ? 0.057 : 0.196,
      front = gate ? 0.358 : 0.207;
    for (const s of sides) {
      const a = x + (s * w) / 2;
      box(wood, a, h * 0.5, z + 0.019, 0.118, h, 0.132);
      box(c, a, 0.308, z + 0.02, 0.185, 0.534, 0.204, 0.041);
      box(gold, a, h - 0.154, z + 0.02, 0.175, 0.158, 0.18, 0.032);
      spar(oak, [a, h - 0.534, z], [a, h - 0.088, z + front], 0.045);
      spar(nut, [a, h - 0.064, z - rear], [a, h - 0.064, z + front], 0.056);
      if (gate) {
        lamp(a, h - 0.57, z + 0.486, 0.183);
        spar(nut, [a, h - 0.26, z], [a + s * 0.221, h + 0.358, z], 0.038);
        pennant(a + s * 0.221, h + 0.899, z, c, 0.663);
      }
    }
    const n = gate ? 11 : Math.round(w * 2) + 1;
    const width = w + 0.411;
    const edge = (t) => y0 + 0.073 * (2 * t - 1) ** 2;
    const p = (u, t, r, k) => [x + width * (u - 0.5), edge(u) + r, z + t, k];
    for (let i = 0; i < n; i++) {
      const paint = i % 2 ? cream : i % 4 === 0 ? c : accent;
      for (let j = 0; j < 4; j++) {
        const a = (i + j / 4) / n,
          b = a + 0.25 / n;
        const bow = (t) => sin((t * n - i) * PI);
        const fold = (t) => 0.043 * bow(t);
        const roof = (t, m) =>
          p(
            t,
            [-rear, gate ? 0.123 : 0.081, front * 0.7, front][m],
            fold(t) + [0.015, 0.195, 0.081, 0][m],
            m === 1 ? 1.14 : 0.88 + fold(t) * 3,
          );
        for (let m = 0; m < 3; m++) face(paint, roof(a, m + 1), roof(b, m + 1), roof(b, m), roof(a, m));
        const hem = (t, f) => p(t, front + 0.016, -0.075 - 0.117 * bow(t) + f, 0.77 + f);
        face(paint, hem(a, 0), hem(b, 0), roof(b, 3), roof(a, 3));
        face(butter, hem(a, -0.034), hem(b, -0.034), hem(b, 0), hem(a, 0));
      }
    }
    spar(nut, [x - w / 2, h - 0.146, z + front - 0.054], [x + w / 2, h - 0.146, z + front - 0.054], 0.042);
  }
  for (const [x, z] of [
    [18, 9],
    [10, 32],
  ])
    awning(x, z, 4, 0xe77832, red, true);
  const shades = [
    [4, 43, 4, red, 0xfb893a],
    [11.5, 43, 3, teal, jade],
    [4, 47, 4, 0x4771c3, 0x359cc1],
    [11.5, 47, 3, 0xf0a728, red],
    [4, 51, 4, 0xd84d6c, 0xf48173],
    [11.5, 51, 3, 0x6165ad, teal],
  ];
  for (const [x, z, w, c, accent] of shades) {
    awning(x, z, w, c, accent);
    box(tone(c, 0.77), x, 0.026, z, w - 0.29, 0.014, 1.24);
    for (const s of sides) {
      box(butter, x, 0.038, z + s * 0.535, w - 0.29, 0.008, 0.041);
      box(accent, x, 0.038, z + s * 0.309, w - 0.29, 0.008, 0.023);
      for (let j = 1; j < 5 * w - 1; j++) {
        const a = x - w * 0.5 + 0.1 + j * 0.2;
        patch(j % 2 ? cream : accent, a, z + s * 0.42, 0.079, 0.073, 0.04, 4);
        box(cream, a, 0.027, z + s * 0.664, 0.033, 0.016, 0.105);
      }
      // Corner tassels and a braid just below the scallops.
      const a = x + s * w * 0.5;
      line(
        gold,
        [
          [a, 1.918, z + 0.203],
          [a + s * 0.172, 1.811, z + 0.23],
          [a, 1.659, z + 0.248],
        ],
        0.019,
      );
      turn(
        c,
        a,
        1.451,
        z + 0.252,
        [
          [0, 0.086, 0.83],
          [0.147, 0.039, 1],
          [0.211, 0.051, 1.21],
        ],
        7,
      );
      bud(gold, a, 1.705, z + 0.252, 0.067);
      for (const d of sides) spar(wood, [a, 0.823, z], [a + d * 0.194, 1.91, z], 0.018);
    }
  }
  function crate(x, z, y = 0, s = 0.734) {
    box(wood, x, y + 0.39 * s, z, s, 0.779 * s, s, 0.046);
    for (let i = 0; i < 4; i++) {
      const a = x + (i - 1.5) * s * 0.223;
      box(i % 2 ? oak : 0xd39252, a, y + 0.407 * s, z + 0.494 * s, 0.211 * s, 0.704 * s, 0.059 * s);
      box(i % 2 ? oak : 0xd39252, a, y + 0.794 * s, z, 0.211 * s, 0.065 * s, s);
    }
    for (const k of sides) {
      box(butter, x + k * s * 0.432, y + 0.413 * s, z + 0.532 * s, s * 0.107, 0.824 * s, 0.096 * s);
      box(tone(oak, 1.28), x, y + (0.4 + 0.327 * k) * s, z + 0.533 * s, s, 0.098 * s, 0.094 * s);
    }
    spar(
      wood,
      [x - s * 0.385, y + 0.092 * s, z + s * 0.609],
      [x + s * 0.385, y + 0.74 * s, z + s * 0.609],
      0.056 * s,
      0.056 * s,
      4,
    );
  }
  function jug(x, y, z, s, c) {
    turn(
      c,
      x,
      y,
      z,
      [
        [0.009, 0.19 * s, 0.62],
        [0.197 * s, 0.267 * s, 0.79],
        [0.411 * s, 0.286 * s, 1],
        [0.529 * s, 0.172 * s, 1.1],
        [0.634 * s, 0.132 * s, 0.8],
        [0.681 * s, 0.187 * s, 0.96],
      ],
      10,
    );
    drum(cream, x, y + 0.364 * s, z, 0.291 * s, 0.08 * s, 10);
    drum(nut, x, y + 0.681 * s, z, 0.135 * s, 0.022, 10);
  }
  function basket(x, z, c, y = 0.017, r = 0.365) {
    turn(
      oak,
      x,
      y,
      z,
      [
        [0, r * 0.65, 0.57],
        [0.079, r * 0.735, 0.95],
        [0.366, r, 0.89],
        [0.425, r * 1.02, 1],
      ],
      10,
    );
    for (const h of [0.134, 0.294, 0.416])
      drum(h === 0.416 ? butter : wood, x, y + h, z, r * (0.739 + 0.755 * h), 0.044, 10);
    for (let i = 0; i < 13; i++) {
      const t = i * 2.4,
        d = r * 0.758 * sqrt(i / 13);
      const u = x + d * sin(t),
        v = z + d * cos(t),
        h = y + 0.566 - 0.126 * (i / 13);
      bud(tone(c, range(0.79, 1.12)), u, h, v, 0.105, 0.097, 0.105);
      if (i % 4 === 0) bud(leaf, u + 0.056, h + 0.08, v, 0.074, 0.04, 0.04);
    }
  }
  function bouquet(x, z) {
    jug(x, 0.01, z, 0.83, teal);
    spray(x, 0.5, z, 0.353, pine, 6);
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4,
        u = x + sin(a) * 0.204,
        v = z + cos(a) * 0.22,
        h = range(0.716, 0.904);
      bud(pick([red, pink, cream, gold]), u, h, v, 0.127, 0.144, 0.126);
      bud(gold, u, h + 0.096, v + 0.047, 0.055);
    }
  }
  function flask(x, y, z, c, s) {
    turn(
      c,
      x,
      y,
      z,
      [
        [0, s * 0.268, 0.76],
        [s * 0.54, s * 0.275, 1],
        [s * 0.728, s * 0.131, 1],
        [s * 0.924, s * 0.131, 1.21],
      ],
      8,
    );
    drum(cream, x, y + 0.371 * s, z, 0.28 * s, 0.171 * s, 8);
    drum(oak, x, y + 0.96 * s, z, 0.146 * s, 0.104 * s, 8);
  }
  // ROM vase and crate cells give the two market lanes their asymmetric
  // jogs. The open counter at (10,36) doubles as the Berry Crush board.
  for (let z = 33; z <= 56; z++)
    for (let x = 2; x <= 13; x++) {
      if (!map.solid(x, z)) continue;
      const t = map.tile(x, z);
      if (x === 5 && z === 38) continue; // the decor clerk's display below
      if ([0x33e, 0x33f, 0x32e, 0x32f, 0x336, 0x337].includes(t)) {
        crate(x, z);
        if ([0x336, 0x337].includes(t)) crate(x + 0.064, z, 0.601, 0.615);
      }
      if (t === 0x20c || t === 0x28e)
        jug(x, 0.017, z, range(0.92, 1.248), pick([marine, teal, 0xb9543d, 0x966147]));
      if (t === 0x21b || t === 0x21c || t === 0x22b)
        basket(x, z, t === 0x21b ? lime : t === 0x21c ? 0xff9622 : red);
      if (t === 0x344 || t === 0x213) bouquet(x, z);
      if (t === 0x223 || t === 0x28d || t === 0x20b || t === 0x214) {
        crate(x, z, 0, 0.637);
        for (let i = 0; i < 3; i++)
          flask(x - 0.185 + 0.183 * i, 0.546, z, [jade, red, gold][i], range(0.284, 0.411));
      }
    }
  // Bespoke wares stay on the ends of the stalls. Even the conditional
  // TM clerk leaves a usable, empty bay when his flag hides him.
  for (const [x, z, w, c] of shades)
    for (const s of sides) {
      const a = x + w * 0.5 * s;
      box(wood, a, 0.394, z + 0.126, 0.583, 0.339, 0.581, 0.044);
      box(butter, a, 0.594, z + 0.126, 0.635, 0.096, 0.634, 0.041);
      for (const d of sides) box(oak, a + d * 0.204, 0.212, z + 0.313, 0.082, 0.382, 0.083);
      box(c, a, 0.431, z + 0.427, 0.56, 0.151, 0.034);
      box(gold, a, 0.452, z + 0.452, 0.329, 0.033, 0.019);
      if (z === 51 && x === 4) {
        const hue = s === 1 ? gold : pink;
        bud(hue, a, 0.821, z + 0.209, 0.216, 0.241, 0.17);
        for (const k of sides) {
          bud(hue, a + k * 0.149, 1.001, z + 0.206, 0.096, 0.11, 0.097);
          bud(coal, a + k * 0.071, 0.864, z + 0.344, 0.027);
        }
        bud(cream, a, 0.797, z + 0.362, 0.092, 0.063, 0.042);
      } else if (z === 47 && x > 10) {
        for (let j = 0; j < 3; j++) {
          const u = a - 0.136 + j * 0.13,
            h = 0.795 + 0.04 * j,
            v = z + 0.221 + j * 0.066;
          coin([teal, wine, gold][j], u, h, v, 0.153, 0.061, 12);
          coin(cream, u, h, v + 0.046, 0.054, 0.026, 8);
        }
      } else if (z === 43 && x === 4) {
        drum(cream, a, 0.686, z + 0.19, 0.248, 0.102);
        for (let j = -1; j <= 1; j++)
          bud(j === 0 ? gold : 0xe0a363, a + j * 0.106, 0.783, z + 0.191, 0.122, 0.085, 0.144);
      } else
        for (let j = -1; j <= 1; j++)
          flask(a + j * 0.162, 0.643, z + 0.251, j === 0 ? c : jade, j === 0 ? 0.418 : 0.319);
    }

  // The sellers face one another across the northern aisle. Set a pestle
  // next to the rankings board, and a sample of painted ware opposite.
  turn(
    cream,
    10,
    0.025,
    36.213,
    [
      [0.01, 0.167, 0.64],
      [0.111, 0.193, 0.83],
      [0.306, 0.284, 1],
      [0.362, 0.281, 1.11],
    ],
    12,
  );
  drum(wine, 10, 0.394, 36.213, 0.223, 0.024);
  spar(oak, [9.989, 0.388, 36.221], [10.367, 0.715, 36.227], 0.061, 0.046);
  bud(wood, 10.367, 0.715, 36.227, 0.066);
  crate(5, 38);
  jug(5, 0.632, 38, 0.754, 0x427bad);

  // Coastal planting in the little pockets between fence posts. Low
  // leaves and blooms along the lane give way to taller sprays on the sea.
  for (const x of [1, 14])
    for (let z = 33; z <= (x === 1 ? 55 : 49); z++) {
      if (z % 4 === 1) continue;
      spray(x, 0.043, z + 0.127, 0.38, pine, 6);
      if (z % 2) blossoms(x, 0.23, z - 0.21, 0.277, z % 3 ? pink : gold);
    }
  for (const [x, z] of [
    [25, 23],
    [35, 22],
    [36, 25],
    [36, 28],
    [25, 30],
    [35, 30],
    [1, 21],
    [3, 17],
    [3, 15],
    [3, 9],
    [15, 5],
    [21, 7],
    [22, 21],
    [22, 32],
    [20, 49],
    [20, 56],
    [28, 55],
  ]) {
    spray(x, 0.218, z, 0.461, leaf, 7);
    blossoms(x, 0.41, z, 0.272, z % 2 ? gold : pink);
  }
  for (const s of sides) {
    for (const z of [53.069, 53.426]) {
      const x = lx + s * 0.674;
      spray(x, 0.188, z, 0.327);
      for (let j = -1; j <= 1; j++) bud(j === 0 ? pink : cream, x + 0.103 * j, 0.437, z + 0.045 * j, 0.085);
    }
    for (let i = 0; i < 17; i++) {
      const a = (PI * (i + 0.5)) / 17;
      patch(
        i % 2 ? marine : cream,
        lx + s * 1.321 * sin(a),
        53.51 + s * 1.293 * cos(a),
        0.107,
        0.09,
        0.035,
        6,
      );
    }
  }
  // A low line of split stones breaks up the edge of the main avenue.
  // Leave the intersections wide and keep the worn centre clear.
  for (const [from, to] of [
    [10, 12],
    [22, 25],
    [30, 38],
    [41, 45],
    [48, 50],
    [54, 57],
  ]) {
    for (const s of sides)
      for (let z = from - 0.25; z < to + 0.36;) {
        const w = range(0.102, 0.216),
          d = range(0.137, 0.319);
        const x = 18 + s * (1.224 + 0.077 * cos(z * 3.41) + range(-0.063, 0.063));
        patch(0xb47a55, x, z, w, d, 0.014, 7, 0.087);
        patch(
          pick([0xf7d79a, 0xecbb86, 0xe5b17e]),
          x + 0.018,
          z - 0.019,
          w * 0.95,
          d * 0.91,
          0.021,
          7,
          0.087,
        );
        z += d * 2 + range(0.021, 0.131);
      }
  }
  // Sunlit ripples over cooler submerged streaks. The wharf edge is
  // straight masonry, while the coves and sand have small curling lips.
  for (let z = 0; z < 60; z++)
    for (let x = -5; x < 40; x++) {
      if (!ocean(x, z)) continue;
      const c = seaPoint(x, z);
      if (random() < 0.64) {
        const a = x + range(-0.228, 0.228),
          b = z + range(-0.237, 0.237);
        patch(mix(c, marine, 0.167), a, b, range(0.137, 0.358), 0.061, 0.013, 6, -1.37);
        patch(mix(c, ice, 0.52), a + 0.047, b - 0.051, 0.164, 0.017, 0.017, 5, -1.256);
      }
      if (x < 0 || z < 9 || !((x >= 23 && z < 20) || z >= 54)) continue;
      for (const [u, v] of [
        [0, 1],
        [1, 0],
        [0, -1],
        [-1, 0],
      ]) {
        if (x + u < 0 || x + u >= 40 || z + v >= 60 || ocean(x + u, z + v) || map.solid(x + u, z + v))
          continue;
        for (let j = 0; j < 9; j++) {
          const t = (j - 4) * 0.116,
            h = 0.464 + 0.061 * cos(5 * x + z + 7 * t);
          const a = x + u * h + v * t,
            b = z + v * h + u * t;
          patch(0xf0c57a, a + 0.038 * u, b + 0.038 * v, 0.133, 0.108, 0.026, 7);
          patch(j % 3 ? 0xe6fff0 : ice, a - 0.041 * u, b - 0.041 * v, 0.114, 0.078, 0.03, 6);
        }
      }
    }

  const material = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide });
  for (const [key, b] of batches) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(b.p, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(b.c, 3));
    g.setIndex(b.i);
    g.computeVertexNormals();
    const mesh = new T.Mesh(g, material);
    mesh.name = "Slateport " + key;
    if (b.ground) mesh.userData.fieldMaterial = 1;
    root.add(mesh);
  }
}
