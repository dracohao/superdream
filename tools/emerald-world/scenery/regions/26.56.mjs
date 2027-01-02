import { noise, fbm } from "../natureKit.mjs";

export const name = "Faraway Island Entrance";
export const actors = { 1: 2, 2: 0 };
export const berths = { 2: 1 };
export const fieldModels = true;

const pier = (x, z) => x >= 10 && x <= 17 && z <= 40 && z >= (x < 14 ? 37 : 35);
const reef = (id) => id >= 336 && id <= 347;
export const shore = {
  kind: "beach",
  depth: 1.18,
  trim: false,
  water: (m) => (x, z) => m.water(x, z) || m.behavior(x, z) === 22 || pier(x, z) || reef(m.tile(x, z)),
  beyond: (x, z) => !(z < 0 && x >= 1 && x <= 32),
  firm: () => () => true,
  bank: () => () => false,
};

export default function landing(brush, coast) {
  const { T, root, map, random, tree } = brush;
  // One surface runs from the wet sand to the tops of the headlands.
  brush.terrain = () => {};
  const { sin, cos, PI, floor, round, min, max } = Math;
  const tau = PI * 2;
  const between = (a, b) => a + (b - a) * random();
  const pick = (a) => a[floor(random() * a.length)];
  const angle = () => random() * tau;
  const tile = (x, z) => map.tile(round(x), round(z));
  // Keep detail local to the compiler's five-tile culling cells. All the
  // pigments below are sRGB swatches, all shading is applied in linear space.
  const cells = new Map(),
    pigment = new Map();
  let pos, rgb, indices;
  function cell(x, z) {
    const key = floor((x + 0.5) / 5) + 32 * floor((z + 0.5) / 5);
    if (!cells.has(key)) cells.set(key, [[], [], []]);
    const patch = cells.get(key);
    pos = patch[0];
    rgb = patch[1];
    indices = patch[2];
  }
  function point(x, y, z, hex, l = 1) {
    if (!pigment.has(hex)) pigment.set(hex, new T.Color(hex));
    const c = pigment.get(hex);
    rgb.push(c.r * l, c.g * l, c.b * l);
    return pos.push(x, y, z) / 3 - 1;
  }
  function join(a, b, n) {
    for (let i = 0; i < n; ++i) {
      const j = (i + 1) % n;
      indices.push(a + i, b + i, b + j, a + i, b + j, a + j);
    }
  }
  function cap(a, n, center) {
    for (let i = 0; i < n; ++i) indices.push(a + i, center, a + ((i + 1) % n));
  }

  // Irregular sections of fieldstone, buried shingle and moss hummocks.
  // Rotate the long axis separately from the tilt of the crown.
  function stone(x, y, z, w, h, d, c, moss = c, turn = 0, n = 8) {
    const p = angle(),
      a = cos(turn),
      b = sin(turn),
      tilt = between(-0.2, 0.2);
    const start = pos.length / 3;
    const layers =
      h < 0.09
        ? [
            [1, 0, 0.64],
            [0.73, 0.83, 1],
          ]
        : [
            [0.89, -0.36, 0.42],
            [1, 0.27, 0.69],
            [0.86, 0.72, 0.84],
            [0.54, 0.94, 1],
          ];
    for (const [r, t, light] of layers) {
      const k = pos.length / 3;
      for (let i = 0; i < n; ++i) {
        const q = (tau * i) / n;
        const lobe = sin(3 * q + p) + 0.54 * sin(5 * q - p);
        const R = r * (1 + 0.094 * lobe);
        const u = w * (R * cos(q) + t * 0.09),
          v = d * R * sin(q);
        const lift = t + r * (0.051 * lobe + tilt * cos(q));
        const hue = t > 0.8 || (t > 0.6 && lobe > 0.24) ? moss : c;
        point(x + u * a - v * b, y + h * lift, z + v * a + u * b, hue, light + 0.08 * lobe);
      }
      if (k > start) join(k - n, k, n);
    }
    cap(pos.length / 3 - n, n, point(x, y + h, z, moss, 1.06));
  }

  // Swept stalks and roots. Parallel transport keeps the ribs continuous
  // where a root dives back into the bank.
  function branch(nodes, c, n = 6, bark = false) {
    let side = new T.Vector3(1, 0, 0);
    nodes.forEach(([x, y, z, r], i) => {
      const a = nodes[max(0, i - 1)],
        b = nodes[min(nodes.length - 1, i + 1)];
      const axis = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
      if (Math.abs(axis.dot(side)) > 0.98) side.set(0, 0, 1);
      const across = side.cross(axis).normalize();
      side = axis.clone().cross(across);
      const k = pos.length / 3;
      for (let j = 0; j < n; ++j) {
        const q = (tau * j) / n,
          u = r * cos(q),
          v = r * sin(q);
        point(
          x + side.x * u + across.x * v,
          y + side.y * u + across.y * v,
          z + side.z * u + across.z * v,
          bark ? [0x754033, 0x693734, 0x4d3032, 0x924832, 0xd28c51, 0x995536][j] : c,
          0.76 + 0.19 * cos(q * 3) + (0.15 * i) / (nodes.length - 1),
        );
      }
      if (i) join(k - n, k, n);
      if (i === nodes.length - 1) cap(k, n, point(x, y, z, c));
    });
  }

  // Cupped lance leaves with a bright folded midrib. A shorter five-vertex
  // version gives the meadow grass a dark foot and a wind-combed tip.
  function leaf(x, y, z, q, r, h, w, arch, c, tip) {
    const a = cos(q),
      b = sin(q);
    const P = (t, u, v, color, l) =>
      point(x + a * t * r + b * w * u, y + t * h + v, z + b * t * r - a * w * u, color, l);
    const k = P(0, 0, 0, c, 0.38);
    P(0.39, -1, arch, c, 0.74);
    P(0.42, 0, arch + w * 0.44, c, 1.18);
    P(0.39, 1, arch, c, 0.9);
    P(0.76, -0.68, 0.72 * arch, c, 0.94);
    P(0.8, 0, 0.65 * arch + w * 0.23, tip, 0.95);
    P(0.76, 0.68, 0.72 * arch, c, 1.05);
    P(1, 0, 0, tip, 1.09);
    indices.push(
      k,
      k + 1,
      k + 2,
      k,
      k + 2,
      k + 3,
      k + 1,
      k + 4,
      k + 2,
      k + 2,
      k + 4,
      k + 5,
      k + 2,
      k + 5,
      k + 3,
      k + 3,
      k + 5,
      k + 6,
      k + 4,
      k + 7,
      k + 5,
      k + 5,
      k + 7,
      k + 6,
    );
  }
  function tuft(x, y, z, size, c, tips, count) {
    const p = angle();
    for (let i = 0; i < count; ++i) {
      const q = p + 2.4 * i,
        a = cos(q),
        b = sin(q);
      const h = size * between(0.63, 1.26),
        r = h * between(0.34, 0.85);
      const u = r * a + h * 0.19,
        v = r * b - 0.1 * h;
      const w = h * between(0.087, 0.17);
      const k = point(x - w * b, y, z + w * a, 0x185443, 0.72);
      point(x + w * b, y, z - w * a, 0x185443, 0.72);
      point(x + 0.32 * u - 0.72 * w * b, y + 0.68 * h, z + 0.32 * v + 0.72 * w * a, c, 0.9);
      point(x + 0.32 * u + 0.72 * w * b, y + 0.68 * h, z + 0.32 * v - 0.72 * w * a, c);
      point(x + u, y + h, z + v, tips, 1.07);
      indices.push(k, k + 2, k + 1, k + 1, k + 2, k + 3, k + 2, k + 4, k + 3);
    }
  }
  function rosette(x, y, z, s, c, tip, count = 9) {
    const p = angle();
    for (let i = 0; i < count; ++i) {
      const t = i / count,
        l = s * between(0.83, 1.12);
      leaf(
        x,
        y,
        z,
        p + i * 2.4,
        l * (1 - 0.64 * t),
        l * (0.13 + 0.89 * t),
        l * between(0.14, 0.25),
        l * (0.21 - 0.15 * t),
        c,
        tip,
      );
    }
  }
  function fern(x, y, z, s) {
    const p = angle();
    for (let j = 0; j < 6; ++j) {
      const q = p + j * 2.4,
        a = cos(q),
        b = sin(q),
        r = s * between(0.74, 1);
      const spine = (t) => [
        x + a * r * t,
        y + r * (0.17 * t + 1.68 * t * (1 - t)),
        z + b * r * t,
        r * (0.017 - 0.01 * t),
      ];
      branch([0, 0.24, 0.5, 0.76, 1].map(spine), 0xa8c444, 4);
      for (let i = 1; i <= 6; ++i) {
        const t = i * 0.136,
          [u, v, w] = spine(t);
        const d = r * (0.23 - 0.1 * t + 0.06 * sin(5 * t));
        for (const side of [-1, 1]) {
          leaf(
            u,
            v - 0.012,
            w,
            q + side * (1.21 - 0.53 * t),
            d,
            d * (0.64 - 1.38 * t),
            0.246 * d,
            0.18 * d,
            j % 2 ? 0x529e52 : 0x80b634,
            0xd4e858,
          );
        }
      }
    }
  }

  const sat = (v) => max(0, min(1, v));
  const ease = (a, b, v) => {
    const t = sat((v - a) / (b - a));
    return t * t * (3 - 2 * t);
  };
  const mix = (a, b, t) => a + (b - a) * t;
  function tint(a, b, t) {
    if (!pigment.has(a)) pigment.set(a, new T.Color(a));
    if (!pigment.has(b)) pigment.set(b, new T.Color(b));
    return pigment.get(a).clone().lerp(pigment.get(b), sat(t));
  }
  const wall = (x, z) =>
    +(
      map.solid(x, max(0, z)) &&
      !pier(x, z) &&
      !reef(tile(x, z)) &&
      !map.water(x, max(0, z)) &&
      !(x === 3 && z === 32) &&
      x > 0 &&
      x < 34 &&
      z < 41
    );
  const forest = (x, z) => +(z < 17 && x >= 6 && x <= 29);
  function field(test, x, z) {
    const i = floor(x),
      j = floor(z);
    return mix(mix(test(i, j), test(i + 1, j), x - i), mix(test(i, j + 1), test(i + 1, j + 1), x - i), z - j);
  }
  // Erode only the margins between walk and collision centres. Keep a
  // lower sill on the forest side so the little tidal pools remain visible.
  function sample(x, z) {
    const wave = fbm(x * 1.23, z * 1.23, 13, 3);
    const vein = noise(0.57 * x, 0.51 * z, 4);
    const u = x + 0.19 * noise(x * 0.86, z * 0.86, 7),
      v = z + 0.18 * noise(x * 0.86, z * 0.86, 8);
    const f = field(wall, u, v),
      jungle = field(forest, u, v);
    const ridge = ease(0.31, 0.78, f + 0.21 * wave);
    const summit =
      (1.04 + 0.39 * sin(0.69 * x + 0.42 * z) + 0.42 * vein + 0.34 * wave) * mix(1, 0.24, jungle);
    const d = coast.out(x, z);
    const y = ridge * summit - 0.39 * ease(-0.17, 0.18, d) * (1 - ridge);
    const turf = ease(0.62, 0.95, ridge + 0.36 * wave);
    const green = max(turf, jungle * sat(0.37 + vein + 0.28 * wave + f * 1.6));
    return { x, z, y, f, ridge, green, jungle, d, wave, vein, turf };
  }
  function surface({ x, z, y, f, ridge, green, jungle, d, wave, vein, turf }) {
    const grit = noise(5 * x, 5 * z, 6);
    const band = sin(19 * y + 1.3 * x + wave * 4);
    const cool = ease(-0.36, 0.4, noise(0.24 * x, 0.32 * z, 8) - 0.33 * band - 0.17 * y);
    const rock = tint(0xd89859, 0x76889a, cool);
    const sand = tint(0xe1a35e, 0xffdf96, 0.55 + vein + 0.85 * wave + grit * 0.26);
    sand.lerp(tint(0x97583e, 0x58494a, vein + 0.6), 0.9 * ease(0.01, 0.42, f));
    sand.lerp(rock, ease(0.02, 0.34, ridge));
    sand.lerp(tint(0x17644d, 0x9abb3c, 0.5 + 0.88 * vein + 0.9 * wave + 0.23 * grit), green);
    const light =
      (1 - 0.32 * ease(0.07, 0.4, f) * (1 - ridge)) *
      (1 + 0.21 * wave + 0.11 * grit + 0.15 * band * ridge * (1 - turf)) *
      (1 - 0.45 * ease(0.7, 1, f) * jungle) *
      (1 - 0.31 * ease(-0.48, -0.12, d));
    rgb.push(sand.r * light, sand.g * light, sand.b * light);
    return pos.push(x, y, z) / 3 - 1;
  }
  function spray(x, y, z, s) {
    const hue = pick([0xff6635, 0xffab24, 0xffefe1]);
    for (let i = 0; i < 3; i++) {
      const a = angle(),
        u = x + 0.11 * s * cos(a),
        v = z + 0.11 * s * sin(a),
        h = y + s * between(0.15, 0.3);
      branch(
        [
          [x, y, z, 0.009],
          [u, h, v, 0.006],
        ],
        0x619439,
        4,
      );
      for (let j = 0; j < 5; j++)
        leaf(u, h, v, (j * tau) / 5 + a, 0.066 * s, 0.03 * s, 0.029 * s, 0.02 * s, hue, 0xffdf77);
      stone(u, h, v, 0.026 * s, 0.037 * s, 0.026 * s, 0xffb32d);
    }
  }

  // The surface lattice is shared across each patch. Offsetting its knots
  // breaks up long straight highlights along the cliff rim.
  const N = 8;
  for (let Z = -10; Z < 41; Z += 5)
    for (let X = 0; X < 34; X += 5) {
      cell(X + 2, Z + 2);
      const grid = new Map();
      function knot(i, j) {
        const k = i + 64 * j;
        if (!grid.has(k)) {
          const x = X - 0.5 + i / N,
            z = Z - 0.5 + j / N;
          grid.set(k, surface(sample(x + 0.034 * sin(45 * x + 32 * z), z + 0.034 * cos(34 * x - 17 * z))));
        }
        return grid.get(k);
      }
      for (let z = Z; z < min(Z + 5, 41); z++)
        for (let x = X; x < min(X + 5, 35); x++) {
          if (coast.out(x, z) > 1.22 && !wall(x, z)) continue;
          for (let j = (z - Z) * N; j < (z - Z + 1) * N; j++)
            for (let i = (x - X) * N; i < (x - X + 1) * N; i++) {
              const a = knot(i, j),
                b = knot(i + 1, j),
                c = knot(i, j + 1),
                d = knot(i + 1, j + 1);
              indices.push(a, c, b, b, c, d);
            }
          if (z < 0) continue;
          for (let k = 0; k < 24; k++) {
            const u = x + random() - 0.5,
              v = z + random() - 0.5;
            const { y, f, d, ridge, green, jungle, vein, wave } = sample(u, v);
            if (d > -0.26 && ridge < 0.85) continue;
            if (green > 0.53 && (ridge > 0.93 || ridge < 0.08)) {
              if (k < 4 && f > 0.72 && random() < 0.59) {
                const r = between(0.24, 0.65) * (jungle ? 1.35 : 1) * (f < 0.84 ? 0.65 : 1);
                rosette(
                  u,
                  y - 0.055,
                  v,
                  r,
                  pick([0x16634a, 0x298441, 0x478c36]),
                  pick([0xb6d94d, 0x76c758, 0x65b772]),
                );
              } else if (k === 6 && random() < 0.3) spray(u, y - 0.03, v, 0.9);
              else if (k < 17)
                tuft(
                  u,
                  y - 0.035,
                  v,
                  between(0.115, 0.28),
                  0x539636,
                  vein + wave > 0 ? 0xc2da58 : 0x80c45a,
                  4,
                );
            } else if (ridge < 0.09) {
              if (f > 0.16 && k < 7) rosette(u, y - 0.048, v, between(0.115, 0.27), 0x367c3f, 0xc3de64, 6);
              else if (k < 9 || f > 0.14) {
                const r = between(0.009, 0.032) * (1 + f * 4);
                const c = pick([0xffedbf, 0xd9a35e, 0xb87a49, 0xffdf9d]);
                const first = point(u - r, y + 0.003, v, c, 0.71);
                point(u, y + 0.004, v + r * 0.7, c);
                point(u + r, y + 0.004, v, c, 1.1);
                point(u, y + 0.005, v - r * 0.72, c, 0.76);
                cap(first, 4, point(u, y + r * 0.52, v, c, 1.18));
              }
            }
          }
        }
    }

  // Long split beds follow the tangent of each escarpment. Share their
  // rake and fault lines but vary the amount of stone worn away by salt.
  function shelf(x, z, a, w, d, y, h, lean, c, top) {
    const n = 10,
      p = angle(),
      start = pos.length / 3;
    for (const [r, t, light] of [
      [0.81, -0.35, 0.32],
      [1, 0.18, 0.63],
      [0.97, 0.71, 0.88],
      [0.83, 0.94, 1],
      [0.58, 1, 1],
    ]) {
      const k = pos.length / 3;
      for (let i = 0; i < n; i++) {
        const q = (tau * i) / n,
          chip = sin(3 * q + p) + 0.61 * cos(q * 5 + p);
        const u = w * r * (cos(q) * 1.37 - 0.37 * cos(q) ** 3) * (1 + 0.09 * chip);
        const v = d * r * (sin(q) * 1.37 - 0.37 * sin(q) ** 3) * (1 + 0.13 * chip);
        point(
          x + cos(a) * u - sin(a) * v,
          y + lean * u + h * (t + 0.07 * chip),
          z + sin(a) * u + cos(a) * v,
          t > 0.91 || (t > 0.6 && chip > 0.74) ? top : c,
          light + 0.08 * chip,
        );
      }
      if (k > start) join(k - n, k, n);
    }
    cap(pos.length / 3 - n, n, point(x, y + h * 1.06, z, top));
  }
  for (let z = 0.3; z < 40; z += 0.29)
    for (let x = 0.4; x < 33.7; x += 0.29) {
      const u = x + between(-0.11, 0.11),
        v = z + between(-0.11, 0.11);
      const { f, jungle, vein, wave, d } = sample(u, v);
      if (f < 0.49 || f > 0.69 || jungle > 0.5 || d > 0.52 || random() < (d > -0.64 ? 0.19 : 0.36)) continue;
      const a =
        PI +
        Math.atan2(
          field(wall, u + 0.25, v) - field(wall, u - 0.25, v),
          field(wall, u, v - 0.25) - field(wall, u, v + 0.25),
        );
      const h = sample(u - 0.25 * sin(a), v + 0.25 * cos(a)).y;
      if (h < 0.35) continue;
      cell(u, v);
      const w = between(0.28, 0.54),
        r = between(0.136, 0.24),
        lean = 0.21 * sin(u + 0.6 * v);
      const slate = pick([0x576576, 0x716878, 0x667480]);
      const ochre = pick([0xca8652, 0xde9b60, 0xb87b53]);
      const warm = vein + wave > 0.04;
      const base = d > -0.6 ? -0.3 : -0.04;
      const split = 0.42 + 0.12 * sin(2.6 * u + 1.63 * v),
        seam = 0.69 + 0.09 * cos(1.75 * v - 2.1 * u);
      shelf(u, v, a, w, r, base, (split + 0.03) * h - base, lean, slate, warm ? ochre : 0x909394);
      shelf(
        u,
        v,
        a + 0.13 * vein,
        w * between(0.74, 1.07),
        r * 0.97,
        (split - 0.03) * h,
        (seam - split + 0.05) * h,
        lean,
        warm ? ochre : slate,
        warm ? 0xf0b975 : 0xaf9f84,
      );
      shelf(
        u - 0.045 * sin(a),
        v + 0.045 * cos(a),
        a - 0.28 * wave,
        w * between(0.76, 1.1),
        r * 0.99,
        (seam - 0.03) * h,
        (0.96 - seam) * h,
        lean,
        warm ? 0xb67c4a : 0x867a68,
        wave > -0.09 ? 0x7bab3b : 0xd2a061,
      );
      if (random() < 0.48) {
        rosette(u, 0.87 * h, v, 0.21, 0x448037, 0xbed646, 6);
        for (let j = 0; j < 4; j++) {
          const t = between(-w * 0.6, w * 0.6);
          leaf(
            u + t * cos(a),
            0.87 * h + t * lean,
            v + t * sin(a),
            a - PI / 2 + between(-0.28, 0.28),
            r * 1.26,
            -between(0.19, 0.47),
            0.052,
            0.135,
            0x427932,
            0xb0d842,
          );
        }
      }
    }
  for (let i = 0; i < 2; i++)
    for (let x = 2; x < 34; x += between(2.7, 4.1))
      tree(x, -3.5 - 4 * i + between(-1, 1), between(1.42, 1.92));

  // Interleaved sea almonds at the rear of the thicket. The last two
  // lean over the gap leading into the island interior.
  for (const [x, z, s] of [
    [3, 1, 1.8],
    [6, 2, 1.25],
    [8, 0, 1.3],
    [12.9, 1.5, 1.23],
    [16, -0.4, 1.61],
    [20, 1, 1.52],
    [23, 2, 1.86],
    [26, 0.3, 1.55],
    [29, 2, 1.78],
    [31, 5, 1.54],
    [6.7, 6, 1.27],
    [11, 4, 0.88],
    [18.9, 5, 1.05],
    [26, 5, 1.32],
    [14, 8, 1.05],
    [6.6, 10, 1.1],
    [9, 12, 0.91],
    [12, 14, 0.88],
    [14.7, 12.8, 0.7],
    [26, 10, 0.86],
    [30, 12, 1.48],
    [20.85, 5.9, 1.04],
    [24.37, 6.1, 0.93],
    [3, 8, 1.69],
    [2.2, 14, 1.44],
    [5.4, 16, 1.32],
    [27, 16, 1.2],
    [8, 23, 1.27],
    [22, 24, 1.06],
    [32.6, 34.2, 1.37],
  ])
    tree(x, z, s);
  for (let z = 0; z < 46; z++)
    for (let x = 0; x < 34; x++) {
      if ([336, 346].includes(tile(x, z)))
        coast.stack({ x: x + 0.5, z: z + 0.54, h: between(1, 2.4), r: 0.82, warm: 0.24, cap: 0.8 });
    }

  // Bent coconut trunks, folded pinnae in opposite pairs.
  function palm(x, z, s, q) {
    cell(x, z);
    const y = sample(x, z).y - 0.17;
    const stem = (t) => [
      x + s * cos(q) * t * (0.9 - 0.36 * t),
      y + s * t * 1.85,
      z + s * sin(q) * t * 0.56,
      s * (0.106 - 0.05 * t + 0.038 * max(0, 1 - t * 4)),
    ];
    branch(
      Array.from({ length: 10 }, (_, i) => stem(i / 9)),
      0x9e6035,
      6,
      true,
    );
    const [X, Y, Z] = stem(1);
    for (let i = 0; i < 10; i++) {
      const a = q + i * 2.4,
        r = s * between(1, 1.46) * (1 - 0.038 * i);
      const rib = (t) => [
        X + r * cos(a) * t,
        Y + r * (t * (i * 0.105 - 0.61) + 2.32 * t * (1 - t)),
        Z + r * sin(a) * t,
        0.024 * s * (1 - 0.93 * t),
      ];
      branch(
        Array.from({ length: 8 }, (_, j) => rib(j / 7)),
        0xacbd46,
        4,
      );
      for (let j = 1; j <= 11; j++) {
        const t = j / 12,
          [u, v, w] = rib(t);
        const d = r * (0.12 + 0.23 * sin(PI * t)) * between(0.86, 1.08);
        for (const side of [-1, 1])
          leaf(
            u,
            v,
            w,
            a + side * (1.26 - 0.73 * t),
            d,
            -d * (0.52 + 0.38 * t),
            r * 0.069,
            d * 0.21,
            i < 4 ? 0x146548 : 0x3c963a,
            i < 5 ? 0x9ec430 : 0xd5e35a,
          );
      }
    }
    for (let i = 0; i < 4; i++)
      stone(
        X + s * 0.11 * cos(i * 2),
        Y - 0.12 * s,
        Z + s * 0.11 * sin(i * 2),
        s * 0.105,
        s * 0.16,
        s * 0.105,
        0xbb7026,
        0xebaf36,
      );
  }
  for (const p of [
    [6.6, 34.9, 1.23, 3],
    [10, 35, 0.88, 3.4],
    [18.8, 34, 1.26, 0.1],
    [19, 31, 0.78, 1],
    [24, 28, 1.14, 0.3],
    [22.8, 22, 1.03, 3],
    [27, 19, 1.25, 1],
    [8, 27, 0.93, 3.7],
    [6.6, 20, 0.97, 2.7],
    [16.7, 17.9, 0.92, 3.2],
    [20.45, 17.15, 1.08, 0.55],
    [3.4, 10, 1.1, 2],
    [29, 8, 0.95, 5],
    [31.4, 37, 1.13, 3.7],
  ])
    palm(...p);

  // Buttresses frame both forest warps. Low ferns leave a bright
  // sandy throat directly in front of the dark recess.
  for (const side of [-1, 1]) {
    const x = 22.5 + side * 1.49;
    cell(x, 6);
    branch(
      [
        [x, 0.02, 6, 0.29],
        [x, 0.92, 6, 0.26],
        [x - side * 0.27, 1.61, 6, 0.2],
        [x - side * 0.83, 1.95, 6, 0.14],
        [22.5, 2.13, 6, 0.084],
      ],
      0x663b28,
      6,
      true,
    );
    for (let i = 0; i < 3; i++) {
      const u = x + side * (i * 0.35 - 0.2);
      branch(
        [
          [x, 0.77, 6, 0.135],
          [u, 0.26, 6.76, 0.112],
          [u, 0.01, 7.47, 0.024],
        ],
        0x805235,
      );
      fern(u, 0.16, 6.88, 0.46);
      rosette(u, 1.84, 6.07, 0.59, 0x196643, 0x96be47);
    }
  }
  for (const [x, z] of [
    [16, 18],
    [18, 18],
    [19, 23],
    [12, 29],
    [14, 24],
    [7, 26],
    [7, 31],
    [4, 30],
    [17, 34],
    [13, 34],
  ]) {
    cell(x, z);
    fern(x, sample(x, z).y - 0.04, z, 0.5);
  }

  // Split boards with bevelled edges, end grain and iron nail heads.
  function board(x, y, z, w, h, d, c) {
    const k = pos.length / 3;
    for (const [a, b, l] of [
      [0, 0, 0.39],
      [0, h - 0.018, 0.68],
      [0.015, h, 1],
    ]) {
      for (const [u, v] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ])
        point(x + u * (w / 2 - a), y + b, z + v * (d / 2 - a), c, l);
    }
    join(k, k + 4, 4);
    join(k + 4, k + 8, 4);
    cap(k + 8, 4, point(x, y + h, z, c, 1.18));
  }
  cell(3, 32);
  branch(
    [
      [3, -0.18, 32, 0.104],
      [2.96, 0.94, 32, 0.079],
    ],
    0x805433,
    6,
    true,
  );
  for (let i = 0; i < 3; i++)
    board(3, 0.48 + 0.178 * i, 32, between(0.93, 1.08), 0.17, 0.13, [0x9f623c, 0xd69a5e, 0xbb814c][i]);
  for (const x of [2.68, 3.32]) stone(x, 0.75, 32.07, 0.035, 0.044, 0.03, 0x51413c);
  rosette(2.73, 0, 32.12, 0.27, 0x538630, 0xc4d84c);
  for (let row = 0; row < 24; row++) {
    const z = 34.35 + row * 0.25;
    const left = row < 9 ? 14.28 : 10.27;
    const ends = [left, ...(row < 9 ? [] : [between(12.65, 14.85)]), 17.72];
    for (let j = 1; j < ends.length; j++) {
      const a = ends[j - 1],
        b = ends[j];
      cell((a + b) / 2, z);
      board(
        (a + b) / 2,
        -0.117,
        z,
        b - a - 0.012,
        between(0.136, 0.146),
        0.245,
        pick([0xb77649, 0xd59859, 0xcd8851, 0xc7834b]),
      );
      for (const u of [a + 0.16, b - 0.16]) stone(u, 0.026, z, 0.023, 0.012, 0.023, 0x534541);
      for (let i = 0; i < 3; i++) {
        const u = between(a + 0.1, b - 0.8);
        leaf(u, 0.033, z + between(-0.08, 0.08), 0, between(0.18, 0.74), 0, 0.009, 0.001, 0x955030, 0xdea267);
      }
    }
  }
  for (const [x, z] of [
    [14.39, 35],
    [17.58, 35],
    [14.39, 36.72],
    [17.58, 37.25],
    [10.4, 36.72],
    [10.4, 39.87],
    [17.58, 39.87],
    [15.36, 40],
    [11.75, 40],
  ]) {
    cell(x, z);
    branch(
      [
        [x, -0.65, z, 0.16],
        [x, 0.41, z, 0.136],
        [x, 0.46, z, 0.123],
      ],
      0xf2bd79,
      6,
      true,
    );
    for (let i = 0; i < 3; i++)
      branch(
        [
          [x, 0.16 + i * 0.048, z, 0.158],
          [x, 0.202 + i * 0.048, z, 0.157],
        ],
        0xdfb066,
        10,
      );
  }
  // Coir handlines stay on the impassable edges. The two boarding
  // squares by the captain remain open to the vessel.
  for (const [x, z, X, Z] of [
    [10.4, 39.87, 10.4, 36.72],
    [10.4, 36.72, 14.39, 36.72],
    [14.39, 36.72, 14.39, 35],
    [17.58, 35, 17.58, 37.25],
    [17.58, 37.25, 17.58, 39.87],
    [17.58, 39.87, 15.36, 40],
    [10.4, 39.87, 11.75, 40],
  ]) {
    cell(x, z);
    branch(
      Array.from({ length: 15 }, (_, j) => {
        const t = j / 14;
        return [mix(x, X, t), 0.32 - 0.73 * t * (1 - t), mix(z, Z, t), 0.032];
      }),
      0xf1bc6e,
      5,
    );
  }
  for (const x of [11, 13, 15, 17]) {
    cell(x, 40);
    board(x, -0.33, 40.18, 2, 0.27, 0.22, 0x824931);
  }
  for (const [x, z] of [
    [14.33, 37.1],
    [16.84, 39.65],
  ]) {
    cell(x, z);
    for (let j = 0; j < 3; j++) {
      const r = 0.13 + 0.049 * j;
      branch(
        Array.from({ length: 20 }, (_, i) => {
          const q = (tau * i) / 19;
          return [x + r * cos(q), 0.054 + 0.011 * cos(2 * q), z + r * sin(q) * 0.81, 0.028];
        }),
        0xffcd7e,
        5,
      );
    }
  }
  const paint = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  for (const [p, c, i] of cells.values()) {
    if (!i.length) continue;
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
    g.setIndex(i);
    g.computeVertexNormals();
    root.add(new T.Mesh(g, paint));
  }
}
