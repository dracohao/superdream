import { dice } from "../natureKit.mjs";
import { aside } from "../ledgeLand.mjs";
// Route 120 — Fortree, the rain pools and the east road to Lilycove.
export const name = "Route 120";

// Fallbacks for live human poses only. The bridge encounter, its shadow and
// the five other invisible encounters must never acquire a villager alias.
export const actors = {
  11: 2,
  12: 2,
  13: 3,
  14: 1,
  15: 8, // Colin, Robert, Lorenzo, Jenna, Jeffrey
  17: 2,
  18: 4,
  19: 4,
  20: 2, // Ty and Gabby, both visits
  23: 7,
  24: 4,
  25: 2,
  26: 4,
  27: 4, // Berry Beauty, Jennifer, Chip, Clarissa, Angelica
  30: 0,
  31: 8,
  34: 3,
  35: 3, // Steven, Keigo and Riley
  36: 0,
  37: 0,
  38: 0,
  39: 0,
  40: 0,
  41: 0,
  42: 1,
  43: 2, // Callie and Leonel
};

// Water, beach and banks are drawn by shoreline.mjs.
export const shore = {
  kind: "river",
  water: (map) => (x, z) => map.water(x, z) || rain.has(map.tile(x, z)),
  // Rain lies in the grass without a cut bank.
  bank: (map) => (x, z) => {
    for (let j = -1; j <= 1; j++)
      for (let i = -1; i <= 1; i++)
        if (rain.has(map.tile(Math.round(x) + i, Math.round(z) + j))) return false;
    return true;
  },
};
const rain = new Set([0xc8, 0xc9, 0xca, 0xd0, 0xd1, 0xd2, 0xd8, 0xd9, 0xda, 0x274, 0x275, 0x27c, 0x27d]);

export default function route120({ T, root, map, random, tree, path, sign, flower }, lay) {
  const { PI, sin, cos, floor, round, min, max, abs, hypot, sqrt } = Math;
  const { lerp, smoothstep } = T.MathUtils;
  const rainGarden = dice(120035);
  const turn = 2 * PI;
  const range = (a, b) => lerp(a, b, random());
  const jitter = (n) => range(-n, n);
  const pick = (a) => a[floor(random() * a.length)];
  const inside = (x, z) => x >= 0 && z >= 0 && x < map.width && z < map.height;
  const tile = (x, z) => (inside(x, z) ? map.tile(x, z) : -1);
  const blocked = (x, z) => inside(x, z) && map.solid(x, z);
  const neighbors = [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
  ];
  const cream = 0xffedb8,
    gold = 0xffbd49,
    coral = 0xff7356;
  const bark = 0x673a36,
    heartwood = 0x9b5034,
    flax = 0xffcd80;
  const jade = 0x237e72,
    pine = 0x164754,
    moss = 0x548a41,
    lime = 0xb8d857;
  const colors = new Map();
  function paint(c) {
    if (c.isColor) return c;
    if (!colors.has(c)) colors.set(c, new T.Color(c));
    return colors.get(c);
  }
  const mix = (a, b, k) => paint(a).clone().lerp(paint(b), k);

  // Retain the field renderer's small culling cells. Pigment for the pools
  // and low ground cover receives the same contact shadows as the meadow.
  const cells = new Map();
  function cell(x, z, material = 0) {
    const key = floor((x + 0.5) / 5) + 64 * floor((z + 0.5) / 5) + 4096 * material;
    if (!cells.has(key)) cells.set(key, { p: [], c: [], i: [], material });
    return cells.get(key);
  }
  function point(g, x, y, z, hue, value = 1) {
    const c = paint(hue);
    g.c.push(c.r * value, c.g * value, c.b * value);
    return g.p.push(x, y, z) / 3 - 1;
  }
  function quad(g, a, b, c, d) {
    g.i.push(a, b, c, a, c, d);
  }
  function join(g, a, b, n) {
    for (let j = 0; j < n; j++) {
      const k = (j + 1) % n;
      quad(g, a + j, b + j, b + k, a + k);
    }
  }
  function cap(g, start, n, top = true) {
    for (let j = 1; j < n - 1; j++) {
      if (top) g.i.push(start, start + j + 1, start + j);
      else g.i.push(start, start + j, start + j + 1);
    }
  }

  // Contour rings share a fracture pattern from the foot to the crown.
  function mass(x, y, z, w, h, d, rings, rough = 0.08, n = 8, lean = 0, buried = false) {
    const g = cell(x, z),
      phase = x * 4.37 + z * 6.71 + y;
    let last;
    for (const [v, r, tint, value = 1] of rings) {
      const start = g.p.length / 3;
      for (let j = 0; j < n; j++) {
        const a = (j * turn) / n + phase;
        const f = sin(a * 3 + phase + v * 0.7) + 0.5 * cos(a * 5 - phase);
        const s = r * (1 + rough * f);
        point(
          g,
          x + cos(a) * w * s + lean * v,
          y + (v + rough * r * (0.42 * f + 0.38 * sin(a))) * h,
          z + sin(a) * d * s,
          tint,
          value * (1 + rough * f),
        );
      }
      if (last !== undefined) join(g, last, start, n);
      else if (!buried && y > 0) cap(g, start, n, false);
      last = start;
    }
    cap(g, last, n);
  }
  function stone(x, y, z, w, h, d, c) {
    mass(
      x,
      y,
      z,
      w,
      h,
      d,
      w < 0.19
        ? [
            [0, 1, c, 0.52],
            [1, 0.57, c, 1.09],
          ]
        : [
            [0, 0.96, c, 0.43],
            [0.48, 1, c, 0.73],
            [0.86, 0.81, c],
            [1, 0.54, c, 1.12],
          ],
      0.105,
      w < 0.19 ? 5 : 8,
      w * 0.08,
    );
  }
  function bud(x, y, z, w, h, d, c) {
    mass(
      x,
      y - h,
      z,
      w,
      h * 2,
      d,
      [
        [0, 0.36, c, 0.5],
        [0.51, 1, c, 0.89],
        [1, 0.44, c, 1.19],
      ],
      0.04,
      6,
    );
  }

  // Hand-hewn planks and cut stones. Separate end grain from the bevel.
  function slab(x, y, z, w, h, d, c, bevel = 0.03, skew = 0, plank = false) {
    const g = cell(x, z),
      b = min(bevel, h * 0.43, w * 0.24, d * 0.24);
    const start = g.p.length / 3;
    for (const [dy, inset, light] of [
      [0, 0, 0.53],
      [h - b, 0, 0.84],
      [h, b, 1.04],
    ]) {
      const a = w / 2 - inset,
        k = d / 2 - inset;
      for (const [u, v] of [
        [a, b - k],
        [a, k - b],
        [a - b, k],
        [b - a, k],
        [-a, k - b],
        [-a, b - k],
        [b - a, -k],
        [a - b, -k],
      ])
        point(g, x + u + skew * v, y + dy, z + v, c, light);
    }
    join(g, start, start + 8, 8);
    join(g, start + 8, start + 16, 8);
    const e = start + 16;
    if (!plank) cap(g, e, 8);
    else {
      // Follow the bevel exactly, carrying a warm worn strip between
      // the two rows of pegs without laying a film over the planks.
      const u = w / 2 - b;
      let left = e + 5,
        right = e;
      quad(g, left, right, e + 7, e + 6);
      for (const v of [-0.66, -0.21, 0.24, 0.66]) {
        const tint = mix(c, flax, 0.49 - 0.65 * abs(v));
        const k = point(g, x - u + skew * v, y + h, z + v, tint);
        point(g, x + u + skew * v, y + h, z + v, tint);
        quad(g, left, k, k + 1, right);
        left = k;
        right = k + 1;
      }
      quad(g, left, e + 4, e + 1, right);
      quad(g, e + 4, e + 3, e + 2, e + 1);
    }
    if (y > 0) cap(g, start, 8, false);
  }
  function stem(a, b, r, c, end = r, n = 6) {
    const g = cell((a[0] + b[0]) * 0.5, (a[2] + b[2]) * 0.5);
    const t = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
    const u =
      abs(t.y) < 0.98 ? new T.Vector3(-t.z, 0, t.x).normalize() : new T.Vector3(0, t.z, -t.y).normalize();
    const v = u.clone().cross(t),
      start = g.p.length / 3;
    for (const p of [a, b]) {
      for (let i = 0; i < n; i++) {
        const l = cos((turn * i) / n),
          m = sin((turn * i) / n),
          s = p === a ? r : end;
        point(
          g,
          p[0] + s * (u.x * l + v.x * m),
          p[1] + s * (u.y * l + v.y * m),
          p[2] + s * (u.z * l + v.z * m),
          c,
          0.91 + 0.16 * (u.y * l + v.y * m),
        );
      }
    }
    join(g, start, start + n, n);
    cap(g, start + n, n);
    cap(g, start, n, false);
  }

  // Folded, arcing leaves with a pale vein. The windward side catches
  // light even in the blue shade of the cliff.
  function leaf(x, y, z, a, len, h, width, c, rise, base = pine) {
    const g = cell(x, z),
      dx = cos(a),
      dz = sin(a);
    const p = point(g, x, y, z, base);
    for (const t of [0.4, 0.75]) {
      const w = width * (t < 0.5 ? 1 : 0.72),
        bend = sin(t * PI);
      const mid = mix(base, c, t < 0.5 ? 0.65 : 0.95);
      for (const s of [-1, 0, 1]) {
        const u = s * w + bend * len * 0.07;
        point(
          g,
          x + dx * t * len - dz * u,
          y + t * h + rise * bend + (s ? 0 : w * 0.34),
          z + dz * t * len + dx * u,
          mid,
          s ? 0.93 : 1.26,
        );
      }
    }
    point(g, x + dx * len, y + h, z + dz * len, c, 1.13);
    g.i.push(p, p + 2, p + 1, p, p + 3, p + 2);
    quad(g, p + 1, p + 2, p + 5, p + 4);
    quad(g, p + 2, p + 3, p + 6, p + 5);
    g.i.push(p + 4, p + 5, p + 7, p + 5, p + 6, p + 7);
  }
  function rosette(x, y, z, size, warm = false, count = 9) {
    const phase = random() * turn;
    const tips = warm ? [0x79be43, lime, 0xd4dc55] : [0x4bb26c, 0x7bc65c, 0x3da57b];
    for (let i = 0; i < count; i++) {
      const k = i / count;
      leaf(
        x,
        y,
        z,
        phase + 2.4 * i,
        size * (0.97 - 0.64 * k),
        size * (0.19 + 0.86 * k + jitter(0.12)),
        size * range(0.1, 0.17),
        pick(tips),
        size * (0.31 - 0.25 * k),
      );
    }
  }
  function ginger(x, y, z, size) {
    rosette(x, y, z, size * 0.84);
    stem([x, y, z], [x + 0.08 * size, y + 1.31 * size, z], 0.027 * size, moss);
    for (let j = 0; j < 6; j++) {
      const k = j / 6,
        a = j * 2.37;
      leaf(
        x + 0.08 * size,
        y + (0.76 + k * 0.56) * size,
        z,
        a,
        (0.33 - 0.21 * k) * size,
        0.26 * size,
        0.118 * size,
        j < 4 ? coral : gold,
        0.024 * size,
        0xb52c39,
      );
    }
  }
  function vine(x, y, z, length) {
    let last = [x, y, z];
    for (let j = 1; j <= 5; j++) {
      const t = j / 5;
      const next = [x + 0.056 * sin(j * 1.7), y - length * t, z + 0.11 * sin(t * 2.4)];
      stem(last, next, 0.015, 0x456138, 0.011, 4);
      leaf(...next, j % 2 ? 0.45 : PI - 0.45, 0.19 - 0.06 * t, -0.084, 0.081, j < 4 ? 0x6aa942 : lime, 0.045);
      last = next;
    }
  }

  // The two sandy sweeps terminate at the actual encounter grass. Narrow
  // paths on the far side pick up at the ends of the bridges and stairs.
  const roads = [];
  function trail(nodes, radius) {
    path(nodes, radius);
    for (let j = 1; j < nodes.length; j++) {
      const [x, z] = nodes[j - 1],
        dx = nodes[j][0] - x,
        dz = nodes[j][1] - z;
      const len = hypot(dx, dz);
      roads.push([x, z, dx / len, dz / len, len, radius]);
    }
  }
  trail(
    [
      [-0.55, 8.15],
      [2.7, 7.74],
      [5, 6.68],
      [8.4, 6.54],
    ],
    0.64,
  );
  trail(
    [
      [6.7, 6.56],
      [12.6, 6.41],
      [16.65, 5.86],
      [20.1, 5.02],
      [25, 4.36],
      [30.7, 4.59],
    ],
    1.02,
  );
  trail(
    [
      [30.3, 4.52],
      [33.77, 5.13],
      [35.55, 5.86],
    ],
    0.53,
  );
  trail(
    [
      [19.9, 6.03],
      [19.47, 8.08],
      [19.04, 8.95],
    ],
    0.48,
  );
  trail(
    [
      [20, 11.02],
      [20.02, 12.94],
    ],
    0.46,
  );
  trail(
    [
      [26.98, 15.54],
      [29.3, 15.62],
      [31.88, 15.05],
      [34.38, 14.2],
    ],
    0.69,
  );
  trail(
    [
      [8.43, 15.51],
      [6.76, 15.58],
      [5.47, 16.7],
      [5.06, 20.61],
      [4.42, 22.06],
      [3.06, 23.73],
      [3.63, 26.2],
      [5.15, 27.67],
      [6.72, 28.64],
    ],
    0.62,
  );
  trail(
    [
      [32.79, 35.14],
      [32.75, 37.38],
      [31.95, 39.42],
    ],
    0.46,
  );
  trail(
    [
      [34.2, 27.46],
      [35.04, 29.47],
      [35, 33.21],
      [34.06, 34.98],
    ],
    0.38,
  );
  trail(
    [
      [5.64, 56.64],
      [7, 55.72],
      [8.5, 56.46],
      [11.51, 57.04],
      [12.02, 60.32],
      [12.02, 63.62],
      [12, 67.18],
    ],
    0.5,
  );
  trail(
    [
      [35.92, 61.99],
      [37.14, 64.33],
      [36.01, 66.53],
      [33.85, 67.52],
      [31.97, 67.52],
    ],
    0.61,
  );
  trail(
    [
      [23.48, 67.45],
      [21.41, 67.6],
      [20.92, 69.58],
      [21.77, 71.8],
    ],
    0.56,
  );
  trail(
    [
      [22, 75.19],
      [22, 76.63],
      [22.91, 78.53],
      [25.15, 79.83],
    ],
    0.46,
  );
  trail(
    [
      [17.55, 78.16],
      [17.96, 80],
      [18.67, 81.93],
      [17.58, 84.71],
    ],
    0.43,
  );
  trail(
    [
      [10.99, 75.42],
      [11.45, 77.21],
      [11.16, 81.84],
      [11.93, 84.49],
      [12, 87.82],
      [13.3, 88.73],
      [15.56, 88.23],
      [17.97, 87.3],
    ],
    0.53,
  );
  trail(
    [
      [17.55, 84.28],
      [17.67, 86.08],
      [18.53, 88.1],
      [20.48, 89.24],
      [23.48, 89.54],
      [30.86, 89.42],
      [34.33, 89.95],
      [37.04, 90.57],
      [39.54, 90.52],
    ],
    1.01,
  );

  // Fortree's pale flooded turf (291) has individual pools in it (274,
  // 27C and the general tileset puddles). Neither is a Surf boundary.
  const deepTiles = new Set([
    0x2d, 0x98, 0x99, 0x9a, 0xa1, 0xb0, 0xb1, 0xb2, 0xb8, 0xba, 0xc0, 0xc2, 0xc3, 0xc4, 0xcb, 0xcc, 0x26e,
    0x26f, 0x277, 0x2f4, 0x2af,
  ]);
  const puddles = new Set([0xc8, 0xc9, 0xca, 0xd0, 0xd1, 0xd2, 0xd8, 0xd9, 0xda, 0x274, 0x275, 0x27c, 0x27d]);
  const wetTurf = new Set([0x288, 0x28a, 0x290, 0x291, 0x292, 0x298, 0x299, 0x29a]);
  const grass = (t) => t === 0x15 || t === 0x208 || (t >= 0x281 && t <= 0x283);
  const forest = (t) => [0x16, 0x17, 0xc6, 0xc7, 0x227, 0x284, 0x2d7, 0x2df, 0x2e7].includes(t);
  const deck = (x, z) =>
    (x >= 8 && x <= 27 && z >= 15 && z <= 16) || (x >= 23 && x <= 32 && z >= 67 && z <= 68);
  function water(x, z) {
    // The high camera sees beyond the last row at the southern overlook.
    if (z >= 100 && x >= 11 && x <= 39) return 1;
    const t = tile(x, z);
    if (deepTiles.has(t) || deck(x, z)) return 1;
    if (puddles.has(t)) return 2;
    return 0;
  }
  for (const [x, z, u, v, l, r] of roads) {
    for (let k = 0; k < l * 2.75; k++) {
      const t = l * random(),
        side = pick([-1, 1]) * range(0.51, 1.05) * r;
      const a = x + u * t - v * side,
        b = z + v * t + u * side;
      for (let j = 0; j < 4; j++) {
        const X = a + jitter(0.18),
          Z = b + jitter(0.17),
          i = round(X),
          m = round(Z);
        if (!inside(i, m) || water(i, m) || blocked(i, m) || grass(tile(i, m))) continue;
        const size = range(0.057, 0.147) / (1 + j * 0.37);
        stone(
          X,
          -0.01,
          Z,
          size,
          0.016 + size * 0.22,
          size * range(0.47, 0.81),
          pick([0xd38c56, 0xe8aa6f, 0xf1c483, 0xffda9a]),
        );
      }
    }
  }

  // Stone portals. The lit voussoirs have real reveals, with the throat set
  // back behind the walkable warp. Water meets the threshold at the Slab.
  function portal(x, z, tomb) {
    const flank = tomb ? 0x84776a : 0x895448;
    const crown = tomb ? 0xb5a181 : 0xce8660;
    const stones = tomb ? [0xcab492, 0xada087, 0xc4a789, 0xd9bb8f] : [0xb26445, 0xa45941, 0xd7824d, 0xb97352];
    const base = tomb ? 0x43444b : 0x483342;
    const t = z - 0.703;
    // Rake both crests forward to keep the approach behind each mound clear.
    mass(
      x,
      -0.08,
      z - 1.69,
      1.89,
      tomb ? 2.56 : 2.34,
      1.24,
      [
        [0, 0.94, base],
        [0.44, 1, flank],
        [0.72, 0.84, flank],
        [0.9, 0.64, crown],
        [1, 0.33, crown],
      ],
      0.069,
      11,
      -0.12,
    );
    for (const s of [-1, 1]) {
      mass(
        x + s * 1.46,
        -0.059,
        z - 1.15,
        1.012,
        1.81,
        1.43,
        [
          [0, 0.98, base],
          [0.23, 1, flank, 0.73],
          [0.3, 0.91, flank, 0.93],
          [0.64, 0.85, flank],
          [0.81, 0.71, crown],
          [1, 0.41, crown],
        ],
        0.076,
        9,
        -s * 0.32,
      );
      for (let j = 0; j < 5; j++) {
        const u = x + s * (1.05 + j * 0.233);
        const b = z - 0.043 - j * 0.159;
        const h = range(0.79, 1.25) * (1 - j * 0.12);
        mass(
          u,
          -0.023,
          b,
          0.412,
          h,
          0.394,
          [
            [0, 1, base],
            [0.65, 0.81, flank],
            [1, 0.48, pick(stones)],
          ],
          0.116,
          6,
          -s * 0.07,
        );
        stone(u, -0.026, b + 0.28, 0.21, 0.21, 0.24, flank);
        if (j % 2) rosette(u, 0.031, b + 0.39, tomb ? 0.33 : 0.204, tomb);
      }
      stone(x + s * 0.83, 1.13, z - 1.19, 0.72, 1.01, 0.72, flank);
      for (let j = 0; j < 2; j++) {
        const c = pick(stones);
        slab(x + s * 0.804, j * 0.43 - 0.034, t - 0.118, 0.434, 0.433, 0.84, c, 0.063, s * 0.04);
        slab(x + s * 0.792, j * 0.43 + 0.318, t - 0.099, 0.483, 0.082, 0.86, flank);
      }
      if (tomb) {
        slab(x + s * 0.795, 0.111, t + 0.32, 0.121, 0.549, 0.061, 0x756759);
        slab(x + s * 0.795, 0.165, t + 0.36, 0.031, 0.44, 0.032, 0xc6ab67);
      }
    }
    const g = cell(x, z),
      cy = 0.777;
    const arch = (a, r, b, c, value = 1) => point(g, x + r * cos(a), cy + r * sin(a), b, c, value);
    const middle = point(g, x, cy - 0.033, t - 0.47, 0x11192b);
    const left = point(g, x - 0.66, -0.055, t - 0.47, 0x131e2d);
    const right = point(g, x + 0.66, -0.055, t - 0.47, 0x131e2d);
    const back = point(g, x + 0.66, cy, t - 0.47, 0x101529);
    point(g, x - 0.66, cy, t - 0.47, 0x101529);
    quad(g, left, right, back, back + 1);
    for (let j = 0; j < 11; j++) {
      const a = (PI * j) / 11,
        b = (PI * (j + 1)) / 11;
      const start = arch(a, 0.607, t + 0.279, base);
      arch(a, 0.672, t - 0.47, 0x101529);
      arch(b, 0.672, t - 0.47, 0x101529);
      arch(b, 0.607, t + 0.279, base);
      quad(g, start, start + 1, start + 2, start + 3);
      g.i.push(middle, start + 1, start + 2);
      const c = pick(stones),
        r = j === 5 ? 1.174 : range(1.011, 1.109);
      const k = g.p.length / 3;
      for (const [rad, dz, v] of [
        [0.61, -0.24, 0.54],
        [0.605, 0.274, 0.69],
        [0.672, 0.354, 1.02],
        [r - 0.06, 0.34, 1.06],
        [r, 0.286, 0.89],
        [r, -0.291, 0.63],
      ]) {
        for (const u of [a + 0.007, b - 0.007]) arch(u, rad, t + dz, c, v);
      }
      for (let u = k; u < k + 10; u += 2) quad(g, u, u + 2, u + 3, u + 1);
      for (let side = 0; side <= 1; side++)
        for (let u = k + side + 2; u < k + side + 10; u += 2) g.i.push(k + side, u, u + 2);
    }
    stone(x, 1.676, z - 1.23, 1.131, 0.72, 0.789, crown);
    if (tomb) {
      // Seven recessed studs and a lichen-covered lintel over the entrance.
      slab(x, 1.815, t - 0.072, 1.34, 0.427, 0.694, flank, 0.09);
      slab(x, 1.877, t + 0.284, 1.084, 0.292, 0.069, base, 0.037);
      for (let j = -3; j <= 3; j++) {
        const h = 2.027 + ((j + 3) % 2 ? 0.062 : -0.054);
        bud(x + j * 0.126, h, t + 0.326, 0.039, 0.036, 0.016, 0xf4d081);
      }
      mass(x - 0.2, 2.245, z - 1.52, 0.85, 0.261, 0.663, [
        [0, 1, moss],
        [0.77, 0.79, 0x849945],
        [1, 0.51, lime],
      ]);
      rosette(x - 0.514, 2.399, z - 1.266, 0.45, true);
      vine(x - 0.93, 2.08, t + 0.246, 0.65);
      vine(x + 0.91, 2.021, t + 0.237, 0.366);
    } else {
      for (const s of [-1, 1]) {
        for (let j = 0; j < 4; j++) {
          const u = x + s * (0.46 + j * 0.33);
          stone(u, 1.69 - 0.186 * j, z - 1.07, 0.452, 0.839 - 0.097 * j, 0.615, pick(stones));
        }
        for (let j = 0; j < 5; j++)
          stone(x + s * range(0.87, 1.94), 0.023, z + range(0.21, 0.47), 0.14, 0.112, 0.089, 0xc3754b);
      }
    }
    for (let j = 0; j < 3; j++)
      slab(
        x,
        0.009,
        t - 0.333 + j * 0.305,
        1.315,
        0.063 - j * 0.009,
        0.31,
        j === 0 ? base : j === 1 ? flank : crown,
        0.019,
      );
  }
  for (const { x, z, to } of map.warps) portal(x, z, to === "24.68");
  const ring = [
    [3.5, 50.5],
    [10.5, 50.5],
    [1.5, 54.5],
    [12.5, 54.5],
    [3.5, 58.5],
    [10.5, 58.5],
  ];
  for (const [x, z] of ring) {
    const h = range(1.23, 1.63),
      lean = (7 - x) * 0.027;
    mass(
      x,
      -0.052,
      z,
      0.955,
      h,
      0.899,
      [
        [0, 1, 0x474650],
        [0.19, 1, 0x827166],
        [0.58, 0.72, 0x938273],
        [0.67, 0.697, 0x635858],
        [0.705, 0.703, 0xba9e80],
        [0.91, 0.521, 0xb49879],
        [1, 0.291, 0xd3b588],
      ],
      0.067,
      8,
      lean,
    );
    for (let j = 0; j < 4; j++) {
      const a = j * 1.57 + 0.81;
      stone(x + 0.764 * cos(a), -0.024, z + 0.733 * sin(a), 0.276, 0.316, 0.24, 0x927666);
    }
    // A weathered inset with three recessed discs on the sunward face.
    slab(x + lean * 0.46, h * 0.287, z + 0.644, 0.768, 0.341, 0.221, 0x766455, 0.061);
    slab(x + lean * 0.46, h * 0.287 + 0.043, z + 0.752, 0.608, 0.23, 0.061, 0x443d44, 0.026);
    for (let j = -1; j <= 1; j++) {
      const a = x + 0.178 * j + lean * 0.46;
      bud(a, h * 0.287 + 0.158, z + 0.784, 0.069, 0.068, 0.026, 0xe6bd70);
      bud(a, h * 0.287 + 0.158, z + 0.802, 0.041, 0.042, 0.019, 0x805448);
    }
    mass(
      x + lean - 0.052,
      h - 0.137,
      z - 0.04,
      0.44,
      0.156,
      0.383,
      [
        [0, 1, moss, 0.7],
        [0.69, 0.91, 0x789747],
        [1, 0.61, 0xb1b850],
      ],
      0.094,
    );
    vine(x + lean - 0.242, h - 0.037, z + 0.261, h * 0.37);
    rosette(x - 0.54, 0.051, z + 0.68, 0.486, true);
    rosette(x + 0.66, 0.025, z - 0.388, 0.325);
  }

  // Clear the brush beneath shallow water and the deck. Deep lake tiles
  // already get a submerged floor from the compiler.
  for (let z = 0; z < map.height; z++) {
    const bare = (x) => water(x, z) === 2 || deck(x, z) || [0x2af, 0x2f4].includes(tile(x, z));
    for (let x = 0; x < map.width; x++) {
      if (!bare(x)) continue;
      const a = x;
      while (bare(x + 1)) x++;
      path(
        [
          [a - 0.073, z],
          [x + 0.073, z],
        ],
        deck(x, z) ? 0.63 : 0.494,
      );
    }
  }

  // Corner displacements are shared across chunks. Soften both the inside
  // and outside of a bend without moving any tile centre across the bank.
  function shoreline(x, z, type) {
    let dx = 0,
      dz = 0,
      count = 0;
    for (const i of [-1, 1])
      for (const j of [-1, 1]) {
        if (water(round(x + i * 0.08), round(z + j * 0.08)) === type) {
          dx -= i;
          dz -= j;
          count++;
        }
      }
    if (!dx && !dz) return [x, z, 0, 0];
    // Smooth an entire half-tile around the corner, including the normal
    // used for the concentric bands, so the lip doesn't turn back on itself.
    let nx = 0,
      nz = 0,
      fill = 0;
    for (let i = -2; i <= 2; i++)
      for (let j = -2; j <= 2; j++) {
        if (water(round(x + i * 0.231 + 0.012), round(z + j * 0.231 + 0.012)) !== type) continue;
        nx -= i;
        nz -= j;
        fill++;
      }
    const l = hypot(nx, nz) || 1;
    const f = dx && dz ? (count === 1 ? -1 : 1) : (fill - (dx + dz > 0 ? 10 : 15)) / 8;
    const ripple = 0.047 * sin(5.3 * x + 3 * z) + 0.034 * cos(2 * x - 6 * z);
    const offset = f * (type === 2 ? 0.249 : 0.158) + ripple;
    return [x + (nx * offset) / l, z + (nz * offset) / l, nx / l, nz / l];
  }
  const banks = [],
    pools = [];
  for (let z = 0; z <= 104; z++)
    for (let x = 0; x < map.width; x++) {
      const type = water(x, z);
      if (!type) continue;
      pools.push([x, z, type]);
      if (type === 3) continue;
      for (const [u, v] of neighbors) {
        if (water(x + u, z + v) === type || deck(x, z)) continue;
        banks.push([x + 0.5 * u, z + 0.5 * v, u, v, type]);
      }
    }
  function depth(x, z, type) {
    let d = 7;
    for (const [a, b, u, v, k] of banks) {
      if (type !== k || abs(b - z) > 3.2 || abs(a - x) > 3.2) continue;
      const dx = max(0, abs(x - a) - abs(v) * 0.5),
        dz = max(0, abs(z - b) - abs(u) * 0.5);
      d = min(d, dx * dx + dz * dz);
    }
    return sqrt(d);
  }
  const level = 0.027;
  function poolLight(x, z, d, type) {
    const cloud = sin(z * 3.3 + x * 0.92 + sin(x * 2.1)) * 0.25 + 0.12 * cos(x * 2.6 - z * 7);
    const streak = 0.09 * sin(z * 15.1 + sin(x * 3.1) + x * 1.47);
    const sun = smoothstep(sin(x * 3.6 - z * 1.81 + cloud), 0.72, 1);
    if (type === 3) return mix(0x489679, 0xa6dd9e, 0.45 + cloud + streak);
    if (type === 2) {
      const center = mix(0x458ca1, 0x94dee1, 0.56 + cloud + streak);
      return mix(0x7a9861, center, smoothstep(d, 0, 0.37));
    }
    const blue = mix(0x175590, 0x258ec2, 0.54 + cloud + streak);
    const lagoon = mix(0x30bcc2, blue, smoothstep(d + 0.37 * cloud, 0.1, 2.26));
    const tint = mix(0x9de9cb, lagoon, smoothstep(d, 0, 0.63));
    const span = z < 25 ? 15.5 : 67.5;
    const shade = 1 - smoothstep(abs(z - span - 0.22), 1.08, 1.74);
    return tint
      .lerp(paint(0xa6f7ee), 0.114 * sun + 0.047 * max(0, cloud))
      .lerp(paint(0x133e66), 0.83 * shade);
  }
  // Broken reflections: flat strokes for the sky and interrupted elliptical
  // rings where rain falls into the shallows.
  function glint(x, y, z, w, d, c, value = 1, material = 1) {
    const g = cell(x, z, material),
      i = point(g, x - w, y, z, c, value * 0.64);
    point(g, x - 0.22 * w, y, z + d, c, value);
    point(g, x + w, y, z + 0.14 * d, c, value * 0.79);
    point(g, x + 0.19 * w, y, z - d, c, value);
    quad(g, i, i + 1, i + 2, i + 3);
  }
  function pad(x, z, r, bloom) {
    const g = cell(x, z),
      phase = random() * turn;
    const h = 0.054 + 0.046 * r;
    const tint = pick([0x53a85a, 0x71b839, 0x8ac742]);
    // Fold the pad up from its wet centre. Each vein terminates in a
    // shallow scallop, with the cleft left open on the current side.
    const rim = mix(tint, 0x14765d, 0.47 + 0.25 * sin(6 * x + z));
    stem([x, -0.065, z], [x, h + (bloom ? 0.115 : 0), z], 0.017, pine, 0.023, 5);
    const heart = point(g, x, h, z, 0xd8dc63);
    let prev;
    for (let j = 0; j <= 10; j++) {
      const a = phase + j * 0.581,
        s = r * (1 + 0.049 * sin(5 * a));
      const dx = cos(a) * s,
        dz = sin(a) * s,
        curl = 0.013 * sin(3 * a);
      const i = point(g, x + dx * 0.62, h + 0.006 + curl * 0.4, z + dz * 0.62, tint, j % 2 ? 0.78 : 1.14);
      point(g, x + dx, h + 0.018 + curl, z + dz, rim);
      if (j) {
        g.i.push(heart, i, prev);
        const b = a - 0.29;
        const tip = point(g, x + cos(b) * s * 1.06, h + 0.019 + curl, z + sin(b) * s * 1.06, tint);
        g.i.push(prev, tip, prev + 1, prev, i, tip, i, i + 1, tip);
      }
      prev = i;
    }
    if (!bloom) return;
    for (let j = 0; j < 12; j++)
      leaf(
        x,
        h + 0.022,
        z,
        phase + j * 2.4,
        r * (j < 7 ? 0.94 : 0.55),
        j < 7 ? 0.081 + 0.024 * sin(j * 5) : 0.153,
        r * 0.264,
        j < 7 ? 0xff92a7 : 0xfff1ce,
        -0.019,
        0xc33263,
      );
    bud(x, h + 0.134, z, 0.059, 0.045, 0.059, gold);
  }
  for (const [x, z] of [
    [10.94, 12.9],
    [15.67, 13.32],
    [23.8, 14.2],
    [12.65, 20.35],
    [15.37, 22.94],
    [23.96, 21.26],
    [24.88, 65.84],
    [30.86, 71.8],
    [25.19, 74.28],
    [28, 77.59],
    [1.11, 81.08],
    [7.66, 83.82],
    [5.89, 86.77],
    [31.74, 96.11],
    [36.17, 96.55],
    [21, 98.12],
  ]) {
    pad(x, z, 0.246, true);
    for (let j = 0; j < 6; j++) {
      const a = x + cos(2.4 * j) * (0.41 + j * 0.085),
        b = z + sin(2.4 * j) * (0.42 + j * 0.075);
      if (
        water(round(a), round(b)) === 1 &&
        depth(a, b, 1) > 0.23 &&
        abs(b - 15.5) > 1.29 &&
        abs(b - 67.5) > 1.29
      )
        pad(a, b, range(0.105, 0.192), false);
    }
  }

  // Two continuous lanes at walking height. Keep the front ropes below
  // knee height and the projecting uprights outside Steven's blocking.
  function bridge(left, right, z, posts, south) {
    const length = right - left,
      mid = (left + right) / 2;
    const boards = south
      ? [0xcd945c, 0xdca771, 0xc38555, 0xe5ac6e]
      : [0xc77542, 0xd5884b, 0xe39954, 0xcd7843, 0xe9a461];
    const stain = south ? 0x426e69 : 0x276365;
    const trim = south ? 0xe2aa44 : 0xeb6446;
    path(
      [
        [left, z],
        [right, z],
      ],
      1.02,
    );
    slab(mid, -0.06, z, length, 0.082, 2.04, 0x502e33);
    const count = round(length / 0.354),
      step = length / count;
    for (let i = 0; i < count; i++) {
      const x = left + step * (i + 0.5);
      const y = 0.055 + 0.015 * sin((PI * (x - left)) / length) + jitter(0.006);
      const skew = jitter(0.006),
        depth = 2.08 + jitter(0.065);
      // More of the pale grain shows through the worn middle of the deck.
      const wood = mix(pick(boards), heartwood, 0.24 + 0.15 * cos(x * 1.7));
      slab(x, -0.025, z, step - 0.012, y + 0.025, depth, wood, 0.022, skew, true);
      // Thin curled grain, knots, dark pegs and worn lips at both ends.
      const g = cell(x, z);
      for (let j = 0; j < 4; j++) {
        const u = jitter(0.126),
          v = jitter(0.57),
          len = range(0.09, 0.398);
        const tint = mix(wood, j < 2 ? bark : flax, range(0.23, 0.65));
        for (let k = 0; k <= 4; k++) {
          const b = v + len * (k * 0.5 - 1);
          const a = x + u + 0.017 * sin(8 * b + i + j) + skew * b;
          const w = 0.002 + 0.007 * sin((PI * k) / 4);
          const p = point(g, a - w, y + 0.004, z + b, tint);
          point(g, a + w, y + 0.004, z + b, tint);
          if (k) quad(g, p - 2, p, p + 1, p - 1);
        }
      }
      if (i % 4 === 1) {
        const v = jitter(0.57);
        glint(x, y + 0.005, z + v, 0.048, 0.124, heartwood);
        glint(x + 0.007, y + 0.009, z + v - 0.024, 0.026, 0.087, wood);
      }
      for (const s of [-1, 1]) {
        stone(x + 0.012, y - 0.004, z + s * 0.794, 0.032, 0.021, 0.032, 0x4c3a38);
        slab(x, y - 0.01, z + s * 0.94, step - 0.042, 0.016, 0.039, flax, 0.005, skew);
      }
    }
    for (const s of [-1, 1]) {
      const pz = z + s * 1.013;
      slab(mid, -0.049, pz + s * 0.071, length, 0.107, 0.139, 0x532f30, 0.022);
      slab(mid, -0.052, pz, length, 0.157, 0.123, heartwood);
      slab(mid, 0.091, pz, length, 0.055, 0.138, 0xe89952, 0.014);
      for (const [j, x] of posts.entries()) {
        const end = j === 0 || j === posts.length - 1;
        const r = end ? 0.154 : 0.091;
        const h = end ? 0.89 : s < 0 ? 0.631 : 0.438;
        // The square shoes key into the stringers. Brass pins and crossed
        // lashings face the water, away from both walking lanes.
        slab(x, 0.021, pz + s * 0.07, r * 2.96, 0.148, r * 2.47, stain, 0.026);
        if (s === 1) {
          bud(x, 0.092, pz + 0.069 + r * 1.24, 0.036, 0.036, 0.022, gold);
          for (const k of [-1, 1])
            stem([x - k * r, 0.148, pz + r * 0.88], [x + k * r, 0.292, pz + r * 0.88], 0.016, flax, 0.014, 5);
        }
        mass(
          x,
          -0.038,
          pz,
          r,
          h + 0.038,
          r,
          [
            [0, 1.14, bark],
            [0.27, 1.06, heartwood],
            [0.85, 0.91, 0xc27943],
            [1, 0.86, 0xe19d57],
          ],
          0.024,
          9,
        );
        for (const [f, c, k] of [
          [0.23, stain, 1.17],
          [0.68, flax, 1.09],
          [0.76, flax, 1.08],
          [0.91, stain, 1.1],
        ]) {
          const y = h * f;
          stem([x, y - 0.026, pz], [x, y + 0.024, pz], r * k, c, r * k, 9);
        }
        stem([x, h - 0.021, pz], [x, h + 0.039, pz], r * 1.1, stain, r * 0.92, 9);
        stem([x, h + 0.039, pz], [x, h + 0.055, pz], r * 0.78, flax, r * 0.73, 9);
        if (end) {
          // Cast water lilies clasp the gilded beads at the abutments.
          mass(
            x,
            h + 0.032,
            pz,
            0.187,
            0.122,
            0.187,
            [
              [0, 0.6, pine],
              [0.54, 1, jade],
              [1, 0.81, flax],
            ],
            0,
            10,
          );
          for (let i = 0; i < 7; i++)
            leaf(x, h + 0.112, pz, (i * turn) / 7, 0.222, 0.104, 0.082, south ? gold : 0x69d6bc, -0.04, jade);
          bud(x, h + 0.214, pz, 0.112, 0.137, 0.112, gold);
          stem([x, 0.345, pz], [x, 0.462, pz], r * 1.13, trim, r * 1.1, 9);
          rosette(x + s * 0.19, 0.01, pz + s * 0.23, 0.33, true);
          for (let k = 0; k < 3; k++) {
            const a = x + jitter(0.18);
            stone(a, -0.016, pz + s * range(0.1, 0.24), 0.18, 0.18, 0.14, 0x87947e);
          }
        }
        if (!j) continue;
        const a = posts[j - 1],
          prevEnd = j === 1;
        const high = s < 0 ? 0.48 : 0.348;
        const cable = (t, lower) => [
          lerp(a, x, t),
          high +
            lerp(prevEnd ? 0.19 : 0, end ? 0.19 : 0, t) -
            (0.109 + 0.013 * (x - a)) * 4 * t * (1 - t) -
            lower,
          pz + s * 0.053 * sin(PI * t),
        ];
        for (const offset of s < 0 ? [0, 0.151] : [0]) {
          for (let k = 0; k < 10; k++)
            stem(
              cable(k / 10, offset),
              cable((k + 1) / 10, offset),
              offset ? 0.017 : 0.033,
              offset ? 0xb47b4b : 0xedb06c,
            );
        }
        for (const f of [0.22, 0.78]) {
          const [u, y, v] = cable(f, 0);
          stem([u, y - 0.058, v], [u, y + 0.046, v], 0.041, trim);
          if (s < 0) stem([u, y - 0.168, v], [u, y - 0.034, v], 0.018, 0xc77f45);
        }
      }
    }
  }
  bridge(7.51, 27.49, 15.5, [7.82, 10.14, 14.78, 17.96, 21.06, 24.13, 27.18], false);
  bridge(22.51, 32.49, 67.5, [22.8, 25.07, 27.5, 29.93, 32.2], true);

  // The drop ledges are jumpable. The scarps are solid except for four
  // stair cuts, the two doors and the low terrace above the south bridge.
  const ledges = new Set([0x203, 0x204, 0x205, 0x209, 0x20b, 0x20c]);
  function cliff(x, z) {
    if (!blocked(x, z)) return false;
    const t = tile(x, z);
    if (z >= 49 && z <= 59 && x <= 13) return false; // the Tomb and its satellites
    if (abs(x - 19) <= 2 && z >= 20 && z <= 23) return false; // Scorched Slab
    if (t === 0x1b0) return true;
    return (
      (t >= 0x6a && t <= 0xaa) ||
      t === 0xce ||
      t === 0xee ||
      (t >= 0x230 && t <= 0x242) ||
      t === 0x26c ||
      t === 0x20e
    );
  }
  function lip(x, z) {
    let dx = 0,
      dz = 0,
      count = 0,
      near = false;
    for (const i of [-1, 1])
      for (const j of [-1, 1]) {
        const u = round(x + i * 0.07),
          v = round(z + j * 0.07);
        if (cliff(u, v)) {
          dx -= i;
          dz -= j;
          count++;
        } else if (!blocked(u, v) && v < z) near = true;
      }
    const l = hypot(dx, dz) || 1;
    const edge = dx && dz ? (count === 1 ? -0.14 : 0.084) : 0.016 / l;
    const f = sin(x * 3.3 - z * 1.4) + 0.4 * cos(x * 5 + z * 5.87);
    const h = 0.87 + 0.13 * f + 0.18 * sin(x * 0.86 + z * 0.51) + 0.24 * (count === 4);
    const front = !blocked(round(x), floor(z - 0.61)) || !blocked(round(x), floor(z - 1.1));
    const y = min(h, near || front ? 0.54 + 0.078 * f : 1.34);
    return [
      x + dx * edge + 0.047 * sin(z * 3.78 + x * 4),
      y,
      z + dz * edge + 0.046 * cos(x * 5 - z * 2.5),
      dx / l,
      dz / l,
    ];
  }
  // Rain darkens the porous stone between shelves. Moss gathers along the
  // same seep across tile seams, with a cool sky colour on the wet rim.
  function seep(x, z) {
    return smoothstep(
      sin(x * 1.45 + z * 0.52) + cos(z * 0.92 + x * 0.7) + 0.34 * sin(4 * x - 3 * z),
      -0.94,
      1.24,
    );
  }
  const mantle = (x, z) => mix(0x886e5e, 0x628343, seep(x, z));
  function terrace(x, z) {
    const g = cell(x, z);
    const [a, h, b] = lip(x, z);
    const green = sin(x * 1.45 + z * 0.52) + cos(z * 0.92 + x * 0.7);
    const capColor = mantle(a, b);
    const center = point(g, a, h + 0.047, b, capColor);
    for (const [u, v] of neighbors) {
      const edge = !cliff(x + u, z + v);
      const exposed = edge && !forest(tile(x + u, z + v));
      let last;
      for (let k = -1; k <= 1; k++) {
        const [X, H, Z, dx, dz] = lip(x + 0.5 * (u - k * v), z + 0.5 * (v + k * u));
        const f = sin(6 * X + Z * 3) * 0.061 + 0.063 * cos(X - 7 * Z);
        const p = point(g, X, H, Z, mantle(X, Z), 1 + f);
        if (k > -1) g.i.push(center, p, last);
        if (edge) {
          // Light top bevel, broken bedding planes and a cool undercut.
          const sheen = smoothstep(cos(4 * X + 2 * Z + sin(5 * Z)), 0.05, 1);
          const rim = mix(mantle(X, Z), 0xc2d4b3, 0.12 + 0.38 * sheen);
          let j = 0;
          for (const [r, t, c] of [
            [0.064, 0.902, rim],
            [0.092, 0.72 + f, 0x716760],
            [0.063, 0.655 + f, 0x443e49],
            [0.109, 0.607 + f, mix(0x886f62, 0x9db6b3, 0.51 * sheen)],
            [0.132, 0.27 - f, 0x625452],
            [0.113, 0.205 - f, 0x544753],
            [0.151, 0.155 - f, 0x71605a],
            [0.176, -0.058, 0x394858],
          ]) {
            const i = point(g, X + r * dx, H * t, Z + r * dz, c, 1 + f * 1.4);
            if (k > -1) quad(g, last + j, i - 1, i, last + j + 1);
            j++;
          }
        }
        last = p;
      }
      if (!exposed) continue;
      const X = x + 0.413 * u + jitter(0.11) * v,
        Z = z + 0.413 * v + jitter(0.11) * u;
      if (random() < 0.74) {
        const r = range(0.153, 0.321);
        stone(X, -0.03, Z, r, r * range(0.86, 1.64), r * 0.85, pick([0x937969, 0x726864, 0x9f886d]));
        stone(X + 0.21 * v, -0.01, Z - 0.21 * u, r * 0.54, 0.117, r * 0.42, 0x868675);
      }
      if (tile(x, z) !== 0x1b0 && green > -0.54 && random() < 0.51) {
        const [px, py, pz] = lip(x + 0.5 * u, z + 0.5 * v);
        mass(
          px - u * 0.087,
          py - 0.099,
          pz - v * 0.087,
          0.237,
          0.202,
          0.209,
          [
            [0, 0.89, 0x507443],
            [0.61, 1, moss],
            [1, 0.69, 0xa3bd50],
          ],
          0.11,
        );
        rosette(px - u * 0.088, py - 0.003, pz - v * 0.088, range(0.16, 0.29), true, 7);
        if (v === 1 && random() < 0.59) vine(px, py, pz + 0.006, py * 0.82);
      }
    }
    if (tile(x, z) === 0x1b0) {
      // Blue cave base. A blind cleft in the face, smaller than a door.
      const [px, py, pz] = lip(x, z + 0.5);
      for (const s of [-1, 1]) {
        stone(px + s * 0.256, 0.003, pz + 0.061, 0.205, py * 0.86, 0.129, 0x778484);
        stem(
          [px + s * 0.207, 0.024, pz + 0.16],
          [px + s * 0.125, py * 0.63, pz + 0.135],
          0.054,
          0x8ca1a1,
          0.073,
        );
      }
      stone(px, 0.008, pz + 0.126, 0.164, py * 0.68, 0.066, 0x293c50);
      stone(px, py * 0.58, pz + 0.083, 0.316, py * 0.31, 0.119, 0x879896);
    }
  }
  for (let z = 0; z < map.height; z++)
    for (let x = 0; x < map.width; x++) {
      const t = tile(x, z);
      if (cliff(x, z)) terrace(x, z);
      if (ledges.has(t))
        aside([cells], () => {
          const vertical = t === 0x203;
          for (let j = -1; j <= 1; j++) {
            const X = x + (vertical ? jitter(0.038) : j / 3),
              Z = z + (vertical ? j / 3 : jitter(0.038));
            const h = range(0.21, 0.328);
            stone(X, -0.029, Z, 0.307, h, 0.29, pick([0xab7860, 0xb5805e, 0x956048]));
            stone(X - 0.059, h * 0.63, Z - 0.059, 0.23, 0.102, 0.21, 0x8faa53);
          }
        });
      if (t === 0x71 && !blocked(x, z)) {
        path(
          [
            [x - 0.09, z],
            [x + 0.09, z],
          ],
          0.58,
        );
        for (let j = 0; j < 8; j++) {
          const r = range(0.065, 0.22);
          stone(
            x + jitter(0.4),
            -0.017,
            z + jitter(0.39),
            r,
            0.048,
            r * 0.74,
            pick([0xd9ab7f, 0xc2aa88, 0xe8c496]),
          );
        }
      }
    }
  for (const [x, z, len] of [
    [20, 11, 2],
    [12, 65, 2],
    [22, 76, 1],
    [12, 86, 2],
  ]) {
    path(
      [
        [x, z - 0.34],
        [x, z + len - 0.59],
      ],
      0.51,
    );
    for (let j = 0; j < len * 4; j++) {
      const b = z - 0.376 + j * 0.25,
        y = 0.035 + 0.066 * (1 - j / (len * 4));
      slab(x, -0.021, b, 1.017, y + 0.021, 0.242, pick([0xc7b194, 0xe1ccad, 0xd1c1a5]), 0.017);
      slab(x, y - 0.006, b + 0.076, 0.905, 0.012, 0.031, cream, 0.004);
      for (const s of [-1, 1]) {
        const h = 0.14 + 0.19 * (1 - j / (len * 4));
        slab(x + s * 0.546, -0.018, b, 0.126, h, 0.259, 0x907e72);
        slab(x + s * 0.546, h - 0.022, b, 0.145, 0.061, 0.252, 0xdbb68a);
      }
    }
  }

  // Denser folded blades in long grass, with a low comb of exposed roots
  // on 208. Leave the trainer lanes and every item ball in the brush visible.
  function grassClump(x, z, h, angle, tip, width) {
    const g = cell(x, z, 1);
    // A common lean makes each stand read as a sweep from above. The
    // outer blades are thin silhouettes behind the two curved inner ones.
    const wind = 0.41 + 0.29 * sin(0.86 * x + 0.65 * z) + 0.16 * cos(2 * z - 0.32 * x);
    const mid = mix(0x256944, tip, 0.42);
    for (let j = 0; j < 4; j++) {
      const a = wind + (j - 1.5) * 0.39 + 0.22 * sin(angle) + jitter(0.19);
      const dx = cos(a),
        dz = sin(a);
      const y = h * range(0.68, 1.115),
        bend = y * range(0.33, 0.61);
      const w = width * range(0.71, 1.08),
        light = range(0.94, 1.14);
      const i = g.p.length / 3;
      for (const s of [-1, 1]) point(g, x + dx * w * s, 0.002, z + dz * w * s, 0x215e42);
      if (j === 0 || j === 3) {
        point(g, x + dz * bend, y * 0.91, z - dx * bend, tip, light * 0.91);
        g.i.push(i, i + 1, i + 2);
        continue;
      }
      for (const s of [-1, 1])
        point(
          g,
          x + dz * bend * 0.31 + dx * w * s * 0.74,
          y * 0.56,
          z - dx * bend * 0.31 + dz * w * s * 0.74,
          mid,
          s > 0 ? 1.12 : 0.94,
        );
      point(g, x + dz * bend + 0.094 * y, y, z - dx * bend, tip, light);
      g.i.push(i, i + 1, i + 2, i + 2, i + 1, i + 3, i + 2, i + 3, i + 4);
    }
  }
  for (let z = 0; z < map.height; z++)
    for (let x = 0; x < map.width; x++) {
      if (!grass(tile(x, z))) continue;
      const tall = tile(x, z) === 0x15;
      for (let j = 0; j < (tall ? 24 : 13); j++) {
        const a = x + jitter(0.477),
          b = z + jitter(0.477);
        const wash = 0.48 + 0.22 * sin(a * 3.4 + b * 4.48) + 0.17 * cos(a * 1.77 - b * 0.86) + jitter(0.12);
        const sun =
          0.42 +
          0.24 * sin(a * 1.23 + b * 0.61 + sin(b)) +
          0.19 * cos(b * 1.62 - a * 0.55) +
          0.24 * (wash - 0.5);
        const tip = mix(tall ? 0x459852 : 0x578e43, tall ? 0xc6dc61 : 0x98bb4b, sun);
        const show = min(1, 0.37 + 1.19 * hypot(a - 20, b - 55));
        const h = (tall ? 0.52 + 0.16 * wash : 0.231) * range(0.71, 1.07) * show;
        grassClump(a, b, h, random() * turn, tip, tall ? 0.076 : 0.048);
        if (tall && h > 0.49 && random() < 0.029) {
          stem([a, h * 0.49, b], [a + 0.072, h * 1.16, b], 0.011, 0xaab551, 0.008, 4);
          leaf(a + 0.064, h, b, 0.2, 0.093, 0.183, 0.035, 0xf2d46c, 0.016, 0xafad4c);
        }
      }
    }

  function thicket(x, y, z, r, h, c) {
    const shadow = mix(pine, c, 0.23);
    mass(
      x,
      y - 0.064,
      z,
      r,
      h + 0.072,
      r * 0.91,
      [
        [0, 0.77, pine],
        [0.41, 1, shadow],
        [0.74, 0.822, c, 0.82],
        [1, 0.46, c, 1.09],
      ],
      0.106,
      8,
    );
    for (let j = 0; j < 3; j++) {
      const a = j * 2.39 + x,
        s = r * range(0.37, 0.62);
      const u = x + 0.59 * r * cos(a),
        v = z + 0.57 * r * sin(a);
      const rise = h * range(0.43, 0.77);
      mass(
        u,
        y - 0.038,
        v,
        s,
        rise,
        s,
        [
          [0, 0.81, pine],
          [0.6, 1, c, 0.66],
          [1, 0.6, c, 1.06],
        ],
        0.133,
        6,
      );
    }
    for (let j = 0; j < 9; j++) {
      const a = j * 2.39 + z,
        s = r * range(0.42, 0.72);
      leaf(
        x + 0.37 * r * cos(a),
        y + h * 0.67,
        z + 0.37 * r * sin(a),
        a,
        s,
        h * range(-0.29, 0.44),
        0.119 * r,
        mix(c, lime, range(0.28, 0.81)),
        h * 0.24,
      );
    }
  }

  // The five large shrubs are interaction faces, not signs. Separate two
  // banks of leaves around a shaded seam with woven runners over the top.
  const hedges = map.signs.filter(({ x, z }) => tile(x, z) === 0x271);
  for (const { x, z } of hedges) {
    thicket(x, 0.02, z - 0.046, 0.676, 0.873, 0x589b40);
    for (const s of [-1, 1]) {
      thicket(x + s * 0.794, 0, z, 0.758, 0.946, 0x509e46);
      stem([x + s * 0.24, 0.024, z + 0.421], [x + s * 0.165, 0.509, z + 0.466], 0.077, 0x61533b);
      stem([x + s * 0.165, 0.509, z + 0.466], [x - s * 0.082, 0.776, z + 0.462], 0.072, 0x8b733c, 0.046);
      rosette(x + s * 0.57, 0.011, z + 0.43, 0.357, true);
      vine(x + s * 0.43, 0.91, z + 0.555, 0.47);
    }
    rosette(x, 0.627, z - 0.013, 0.471, true, 12);
    for (let j = 0; j < 12; j++) {
      const u = range(0.48, 1.21) * pick([-1, 1]);
      bud(x + u, range(0.59, 0.878), z + 0.465, 0.061, 0.042, 0.063, pick([cream, 0xf6a842]));
    }
  }

  // Three beds of soft soil. Trees, fruit, the cutter obstacles and pickup
  // balls arrive with the save-dependent prop stream.
  for (const [x, z, n] of [
    [4, 79, 4],
    [34, 24, 3],
    [9, 92, 3],
  ]) {
    path(
      [
        [x - 0.08, z],
        [x + n - 0.92, z],
      ],
      0.447,
    );
    const mid = x + (n - 1) * 0.5;
    mass(
      mid,
      -0.041,
      z,
      n * 0.5 + 0.26,
      0.108,
      0.655,
      [
        [0, 1, 0x76503c],
        [0.71, 0.989, 0x9b6042],
        [1, 0.847, 0xbb7952],
      ],
      0.037,
      16,
    );
    for (let j = 0; j < n; j++)
      mass(
        x + j,
        -0.016,
        z,
        0.57,
        0.105,
        0.437,
        [
          [0, 1, bark],
          [0.54, 1, 0x825141],
          [1, 0.691, 0x9d6041],
        ],
        0.041,
        9,
      );
    for (let j = 0; j < n * 16; j++) {
      const u = mid + jitter(n * 0.49),
        v = z + pick([-1, 1]) * range(0.285, 0.479);
      stone(
        u,
        0.013,
        v,
        range(0.051, 0.096),
        range(0.044, 0.088),
        0.074,
        pick([0xa9623e, 0xd79057, 0x6d4533]),
      );
    }
  }
  for (const { x, z } of map.signs)
    if (tile(x, z) === 3) {
      sign(x, z);
      for (const s of [-1, 1]) {
        rosette(x + s * 0.354, 0.01, z, 0.299, true, 6);
        for (let j = 0; j < 4; j++)
          flower(x + s * range(0.18, 0.54), z + range(0.078, 0.33), j ? cream : coral);
      }
    }

  // Break the flat crest into tilted slabs, lichen shelves and rosettes.
  // The lower, camera-facing edge stays clear along each accessible ledge.
  for (let z = 0; z < map.height; z++)
    for (let x = 0; x < map.width; x++) {
      if (!cliff(x, z) || tile(x, z) === 0x1b0) continue;
      const [u, h, v] = lip(x, z);
      const near = !blocked(x, z - 1);
      const w = range(0.38, 0.636),
        d = min(w, range(0.37, 0.533));
      const rise = range(0.22, 0.674) * (near ? 0.48 : 1);
      const shade = mix(
        pick([0x947966, 0x846458, 0x837764, 0x9e866a, 0x706261]),
        0x435f58,
        0.58 * seep(u, v),
      );
      const gloss = mix(shade, 0xbed6cc, 0.13 + 0.25 * smoothstep(sin(v * 2.4 - u), 0.2, 1));
      if (random() < 0.7) {
        mass(
          u,
          h - 0.27,
          v,
          w,
          rise + 0.27,
          d,
          [
            [0, 0.92, 0x554956],
            [0.39, 1, shade, 0.77],
            [0.69, 0.874, shade],
            [0.757, 0.867, shade, 0.76],
            [0.94, 0.69, gloss],
            [1, 0.607, shade, 1.08],
          ],
          0.088,
          7,
          jitter(0.14),
          true,
        );
        if (random() < 0.49) {
          mass(
            u,
            h + rise - 0.122,
            v,
            w * 0.625,
            0.188,
            d * 0.667,
            [
              [0, 1, 0x698041],
              [0.68, 1, 0x92a744],
              [1, 0.612, 0xb7c752],
            ],
            0.135,
            7,
          );
          if (!near) rosette(u, h + rise - 0.006, v, range(0.178, 0.45), true);
        }
      }
      for (let j = 0; j < 3; j++) {
        const s = range(0.108, 0.254);
        // Only the shoulders of these chips emerge from the crest.
        mass(
          u + jitter(0.341),
          h - 0.209,
          v + jitter(0.314),
          s,
          s + 0.222,
          s * 0.91,
          s < 0.19
            ? [
                [0, 1, shade, 0.52],
                [1, 0.57, gloss],
              ]
            : [
                [0, 0.96, shade, 0.43],
                [0.78, 0.88, shade],
                [1, 0.54, gloss],
              ],
          0.105,
          5,
          s * 0.08,
          true,
        );
      }
      if (!near && !cliff(x, z + 1) && random() < 0.42)
        vine(x + 0.14, lip(x, z + 0.5)[1] + 0.048, z + 0.483, h * 0.78);
    }

  // Soft woodland skirt on the collision boundary. Thin the canopy on the
  // south of live events so a trainer is visible from the approach, before
  // the field renderer cuts back foreground branches around the player.
  const woodland = (x, z) => forest(tile(x, z)) && blocked(x, z);
  const margin = (x, z) => z < 0 || (x < 0 && z >= 20) || (x >= 40 && z < 80);
  const grove = [];
  function plant(x, z, size, spacing) {
    if (grove.some(([a, b, s]) => hypot(a - x, b - z) < spacing * (size + s) * 0.5)) return;
    let scale = size;
    for (const e of map.events) {
      const d = max(abs(e.x - x), 0.76 * abs(e.z + 1.76 - z));
      scale = min(scale, 0.46 + 0.75 * smoothstep(d, 1.25, 3.2));
    }
    if (abs(x - 19) < 3.6 && z > 24 && z < 29) scale = min(scale, 0.46);
    if (x < 8 && z > 9 && z < 14) scale = min(scale, 0.66);
    if (x > 39 && z > 53 && z < 59) scale = min(scale, 0.63);
    grove.push([x, z, scale]);
    // The canopy projects down-screen over the toe of the next terrace.
    // Keep full spacing, then reduce the nearest crowns independently.
    for (let i = round(x) - 3; i <= round(x) + 3; i++) {
      for (let j = round(z) - 3; j <= round(z) + 2; j++) {
        if (!inside(i, j) || blocked(i, j)) continue;
        if (hypot(x - i, z - j) < 1.96) scale = min(scale, 0.78);
        else if (abs(x - i) < 2.55 && z - j > 0.48 && z - j < 2.88) scale = min(scale, 1);
      }
    }
    tree(x, z, scale);
  }
  // Continue the wood line outside the camera frustum, stopping precisely
  // at the Fortree (z 0–19) and Route 121 (z 80–99) connection strips.
  for (let j = 0; j < 7600; j++) {
    const u = range(-6.9, 46),
      v = range(-8, 99.41);
    const x = round(u),
      z = round(v);
    if (margin(x, z)) {
      plant(u, v, range(1.05, 1.78), 2.84);
      continue;
    }
    if (!woodland(x, z) || !neighbors.every(([i, k]) => woodland(x + i, z + k) || margin(x + i, z + k)))
      continue;
    plant(u, v, range(0.968, 1.39), 2.83);
  }
  for (let j = 0; j < 3200; j++) {
    const x = floor(random() * map.width),
      z = floor(random() * map.height);
    if (!woodland(x, z) || tile(x, z) === 0x17 || tile(x, z) === 0x16) continue;
    const front = !blocked(x, z - 1);
    plant(x + jitter(0.167), z + jitter(0.164), front ? range(0.55, 0.747) : range(0.69, 1.04), 2.48);
  }
  for (let z = 0; z < map.height; z++)
    for (let x = 0; x < map.width; x++) {
      if (!woodland(x, z)) continue;
      const edge = neighbors.some(([i, k]) => !woodland(x + i, z + k));
      if (!edge && random() < 0.81) continue;
      const front = !blocked(x, z - 1);
      const h = front ? range(0.43, 0.79) : range(0.658, 1.16);
      const c = pick([0x398247, 0x479849, 0x5b9c42, 0x4b9145, 0x258560]);
      thicket(x + jitter(0.09), -0.018, z + jitter(0.09), range(0.557, 0.69), h, c);
      if (!edge) continue;
      const [u, v] = pick(neighbors.filter(([i, k]) => !woodland(x + i, z + k)));
      const X = x + u * 0.426 + jitter(0.145) * v,
        Z = z + v * 0.426 + jitter(0.145) * u;
      if (random() < 0.145) ginger(X, 0.02, Z, range(0.32, 0.581));
      else rosette(X, 0, Z, range(0.31, 0.59), random() < 0.56, 7);
    }

  // Cover the broken strips of forest-over-ground and the submerged toes
  // of the two portal mounds that also carry a collision bit.
  for (let z = 0; z < map.height; z++)
    for (let x = 0; x < map.width; x++) {
      if (!blocked(x, z)) continue;
      const t = tile(x, z);
      if (t === 0x1d || t === 2 || t === 1 || t === 0xf || t === 0xe || t === 0xd3)
        thicket(x, 0, z, 0.596, 0.526, 0x508f46);
    }
  stone(7, -0.032, 52.118, 0.896, 0.721, 0.532, 0x928173);
  stone(19, -0.037, 20.147, 0.782, 0.65, 0.574, 0x974e3a);
  for (const [x, z] of [
    [18, 20],
    [20, 20],
    [17, 23],
    [21, 23],
    [6, 52],
    [8, 52],
    [5, 55],
    [9, 55],
  ]) {
    stone(x, -0.048, z, 0.507, 0.637, 0.537, z < 30 ? 0xb26a4c : 0x958570);
    rosette(x + 0.153, 0.39, z + 0.21, 0.296, true);
  }
  path(
    [
      [7, 54.42],
      [7, 55.47],
    ],
    0.618,
  );
  for (let j = 0; j < 4; j++)
    slab(6.542 + j * 0.305, -0.012, 55.122, 0.293, 0.048, 0.651, 0xc9a77d, 0.016, jitter(0.046));

  // Reed fans at the waterline, their copper seed heads catching the sun.
  for (const [x, z, u, v, type] of banks) {
    if (z > 99 || random() > (type === 2 ? 0.137 : 0.326)) continue;
    const [a, b] = lay.hug(x + u * 0.03, z + v * 0.03, -0.03);
    if (deck(round(a), round(b)) || (abs(a - 19) < 1 && abs(b - 23) < 1)) continue;
    const s = type === 1 ? range(0.327, 0.52) : 0.259;
    for (let j = 0; j < 9; j++) {
      const f = j / 9,
        X = a + jitter(0.097),
        Z = b + jitter(0.097);
      leaf(
        X,
        0.016,
        Z,
        f * turn,
        s * range(0.156, 0.53),
        s * range(0.5, 1.29),
        s * 0.084,
        pick([lime, 0x8cbd47, 0xccda67]),
        0.083,
        jade,
      );
    }
    if (s < 0.39) continue;
    for (const dx of [-0.083, 0.109]) {
      const h = range(1.08, 1.54) * s;
      stem([a + dx, 0.027, b], [a + dx + 0.071, h, b], 0.012, 0xb3ac4d, 0.009, 5);
      stem([a + dx + 0.052, h - 0.135, b], [a + dx + 0.079, h + 0.043, b], 0.037, 0x9c5936, 0.027);
      bud(a + dx + 0.079, h + 0.045, b, 0.022, 0.029, 0.022, flax);
    }
  }

  function fern(x, y, z, angle, size) {
    const dx = cos(angle),
      dz = sin(angle);
    let prev = [x, y, z];
    for (let j = 1; j <= 7; j++) {
      const t = j / 7,
        reach = size * t,
        height = size * (1.12 * t - 0.918 * t * t);
      const next = [x + reach * dx, y + height, z + reach * dz];
      stem(prev, next, size * 0.014, 0x88aa46, 0.009, 4);
      for (const side of [-1, 1]) {
        leaf(
          ...next,
          angle + side * (1.17 - 0.32 * t),
          size * (0.254 - 0.177 * t),
          size * (0.092 - 0.161 * t),
          0.051 * size,
          mix(0x57ab52, 0xc4dd4f, t),
          size * 0.034,
          0x4b8542,
        );
      }
      prev = next;
    }
  }

  // Rain forest understory. Fans of pinnate fronds and coral ginger frame
  // the clearings rather than putting another obstruction on the paths.
  for (const [x, z, a] of [
    [2.51, 4.3, 0.52],
    [8.72, 4.31, 1.57],
    [4.89, 9.41, -1.44],
    [16.27, 3.39, 1.07],
    [32.43, 2.8, 2.06],
    [8.09, 14.13, -1.87],
    [3.51, 17.75, 0.21],
    [1.38, 22.45, -0.66],
    [10.02, 25.62, 1.11],
    [28.71, 18.09, -0.414],
    [36.19, 14.83, -1.62],
    [32.18, 25.7, 1.27],
    [36.36, 32.72, 2.92],
    [13.54, 32.27, 2.64],
    [20.36, 33.06, 0.09],
    [8.58, 33.76, -0.12],
    [30.09, 28.24, 2.07],
    [18.85, 41.87, 1.36],
    [38.11, 46.09, 2.86],
    [4.21, 48.16, 1.45],
    [12.35, 48.01, 2.06],
    [1.22, 62.84, -1.26],
    [9.14, 66.73, -0.92],
    [18.52, 60.43, 0.42],
    [36.1, 66.27, 2.13],
    [24.22, 82.03, 2.71],
    [8.86, 74.47, 1.49],
    [10.27, 84.75, 1.11],
    [3.32, 77.17, 1.02],
    [12.37, 94.66, -0.22],
    [26.14, 92.57, -1.42],
    [32.17, 86.68, 1.41],
    [37.03, 86.01, 2.19],
  ]) {
    for (let i = -1; i <= 1; i++) fern(x, 0.01, z, a + i * 0.83, range(0.569, 0.769));
    ginger(x + 0.147, 0.024, z - 0.164, range(0.466, 0.72));
  }
  function flowers(x, z, r, count, hue) {
    for (let j = 0; j < count; j++) {
      const a = random() * turn,
        s = sqrt(random()) * r;
      const X = x + s * cos(a),
        Z = z + 0.69 * s * sin(a),
        u = round(X),
        v = round(Z);
      if (!inside(u, v) || water(u, v) || grass(tile(u, v)) || blocked(u, v)) continue;
      if (
        roads.some(([px, pz, dx, dz, l, w]) => {
          const t = max(0, min(l, (X - px) * dx + (Z - pz) * dz));
          return hypot(X - px - t * dx, Z - pz - t * dz) < w - 0.08;
        })
      )
        continue;
      flower(X, Z, random() < 0.26 ? cream : hue);
      if (j % 3 === 0) rosette(X, 0.008, Z, range(0.107, 0.193), true, 5);
    }
  }
  for (const [x, z, r, n, c] of [
    [1.44, 5.37, 1.26, 31, coral],
    [5.41, 5.19, 0.933, 16, gold],
    [9.27, 8.37, 1.39, 32, 0xff9780],
    [13.14, 4.98, 0.79, 18, gold],
    [17.68, 7.73, 0.943, 19, coral],
    [25.7, 3.09, 0.823, 16, 0xff9780],
    [32.87, 4.06, 0.69, 18, gold],
    [33.31, 15.27, 0.69, 17, coral],
    [28.18, 17.06, 0.711, 16, gold],
    [6.02, 17.64, 0.791, 19, 0xff9e70],
    [3.77, 20.43, 0.78, 19, gold],
    [2.12, 25.49, 1.2, 33, 0xfca1a2],
    [7.16, 31.02, 0.862, 15, gold],
    [32.45, 33.12, 0.627, 12, 0xff8275],
    [37.22, 25.7, 0.557, 11, gold],
    [10.84, 48.69, 0.921, 21, 0xff9563],
    [3.06, 52.63, 0.831, 15, 0xffb965],
    [8.93, 56.42, 0.761, 15, cream],
    [4.16, 60.88, 0.705, 17, 0xff9b84],
    [10.22, 63.76, 1.01, 27, coral],
    [21.86, 62.44, 0.792, 17, gold],
    [34.08, 68.86, 1.22, 23, gold],
    [19.09, 70.81, 0.854, 19, coral],
    [8.03, 77.89, 0.823, 23, 0xff816c],
    [12.81, 83.84, 0.734, 18, gold],
    [23.08, 80.47, 0.869, 14, cream],
    [15.78, 90.72, 0.774, 17, 0xffb252],
    [31.35, 91.21, 0.72, 18, 0xff9679],
    [35.21, 87.39, 0.91, 23, gold],
  ])
    flowers(x, z, r, n, c);
  for (let z = 0; z < map.height; z++)
    for (let x = 0; x < map.width; x++) {
      if (tile(x, z) === 4) flowers(x, z, 0.508, 17, coral);
    }
  // Scattered tree ferns rise out of the low skirt where the wet forest
  // reaches the water. Older fronds droop; inner spears are still opening.
  for (const [x, z, h] of [
    [2, 3, 1.49],
    [12, 3.77, 1.23],
    [7.14, 12.93, 1.52],
    [1.76, 18, 1.27],
    [9, 22.32, 1.28],
    [27.5, 24.31, 1.47],
    [31.06, 27.59, 1.19],
    [22.03, 26.71, 1.32],
    [13.61, 31.48, 1.23],
    [6.65, 35.51, 1.38],
    [26.57, 32.18, 1.16],
    [36.93, 37.54, 1.56],
    [12.35, 40.6, 1.25],
    [3.66, 46.91, 1.27],
    [19.69, 59.49, 1.43],
    [32.71, 64.67, 1.66],
    [35.36, 72.84, 1.47],
    [8.58, 70.29, 1.51],
    [2.13, 75.48, 1.49],
    [9.66, 82.98, 1.58],
    [34.47, 81.96, 1.44],
    [14.08, 94.58, 1.24],
    [28.61, 93.58, 1.39],
  ]) {
    const bend = 0.12 * sin(x + z);
    stem([x, 0, z], [x + bend, h * 0.68, z], 0.137, 0x624838, 0.092, 8);
    stem([x + bend, h * 0.68, z], [x, h, z], 0.108, 0x8b6e3f, 0.083, 8);
    for (let j = 0; j < 15; j++) {
      const k = j / 15,
        a = j * 2.4 + z;
      const s = (1.14 - 0.78 * k) * h * 0.706;
      leaf(
        x,
        h - 0.181 + 0.176 * k,
        z,
        a,
        s,
        h * (0.711 * k - 0.261),
        s * 0.214,
        mix(0x2d9364, 0xc1dd48, k),
        s * 0.332,
        0x0f554e,
      );
    }
  }

  // A broken spray of five-petalled flowers, cupped around amber throats.
  function spray(x, y, z, size, hue) {
    const g = cell(x, z),
      phase = rainGarden(0, turn);
    for (let j = 0; j < 5; j++) {
      const a = phase + j * 2.4,
        r = size * sqrt(j) * 0.93;
      const X = x + r * cos(a),
        Z = z + r * sin(a),
        Y = y - r * 0.36;
      const s = size * rainGarden(0.64, 1.06);
      const core = point(g, X, Y + 0.022, Z, gold, 1.36);
      for (let k = 0; k < 5; k++) {
        const b = a + (k * turn) / 5,
          dx = cos(b) * s,
          dz = sin(b) * s;
        const i = point(g, X + 0.21 * dx, Y, Z + 0.21 * dz, coral);
        point(g, X + 0.67 * dx + 0.39 * dz, Y + s * (0.37 - 0.24 * sin(b)), Z + 0.67 * dz - 0.39 * dx, hue);
        point(g, X + dx, Y + s * (0.52 - 0.24 * sin(b)), Z + dz, mix(hue, cream, 0.4), 1.25);
        point(
          g,
          X + 0.67 * dx - 0.39 * dz,
          Y + s * (0.36 - 0.24 * sin(b)),
          Z + 0.67 * dz + 0.39 * dx,
          hue,
          1.12,
        );
        quad(g, i, i + 3, i + 2, i + 1);
        g.i.push(core, i + 3, i, core, i, i + 1);
      }
    }
  }

  // The lower tier spreads over the stone. Taller, lighter spears open
  // inside it. Give each crown one direction of light and a dark skirt.
  function fan(x, y, z, r, heading, warm) {
    const base = warm ? 0x355f36 : 0x11574a;
    for (let j = 0; j < 13; j++) {
      const k = j / 13,
        a = heading + j * 2.4 + rainGarden(-0.23, 0.23);
      const len = r * (1 - 0.53 * k) * rainGarden(0.77, 1.2);
      const c = mix(
        warm ? 0x579535 : 0x248661,
        warm ? 0xc7d957 : 0x89c868,
        0.17 + 0.54 * k + 0.16 * cos(a + 0.7),
      );
      leaf(
        x,
        y,
        z,
        a,
        len,
        r * (0.92 * k - 0.26 + 0.13 * cos(a - heading)),
        r * (0.18 - 0.08 * k),
        c,
        r * 0.33,
        base,
      );
    }
  }
  function shrub(x, y, z, r, heading, bloom) {
    const hue = rainGarden() < 0.67 ? 0xff8364 : 0xffedbc;
    for (let j = 0; j < 3; j++) {
      const a = heading + (j === 1 ? 1.33 : -1.27);
      const w = j ? r * rainGarden(0.45, 0.72) : r;
      const X = x + (j ? 0.73 * r * cos(a) : 0),
        Z = z + (j ? 0.73 * r * sin(a) : 0);
      const h = w * rainGarden(0.64, 0.96);
      const c = mix(0x27774a, 0x82ab38, rainGarden(0.12, 0.81));
      mass(
        X,
        y - 0.18,
        Z,
        w,
        h + 0.18,
        w * 0.87,
        [
          [0, 0.73, 0x173e3e],
          [0.58, 1, 0x296443],
          [0.86, 0.81, c],
          [1, 0.46, c, 1.13],
        ],
        0.12,
        7,
      );
      for (let k = 0; k < 12; k++) {
        const b = k * 2.4 + a,
          t = 0.42 + (0.42 * k) / 12;
        leaf(
          X + w * t * 0.72 * cos(b),
          y + h * (1.02 - 0.42 * t),
          Z + w * t * 0.72 * sin(b),
          b,
          w * rainGarden(0.39, 0.64),
          w * (0.42 - 0.63 * t),
          w * 0.17,
          mix(c, 0xb9d650, 0.29 + 0.18 * cos(b + 0.7)),
          w * 0.16,
          0x256038,
        );
      }
      if (bloom && j !== 2) spray(X + 0.16 * w, y + h + 0.07 * w, Z + 0.19 * w, 0.16 * w, hue);
    }
  }

  // The long east lip beside the encounter field. Leave deliberate gaps
  // between climbing beds so that whole sections of wet rock still show.
  for (const [z, r, flowering] of [
    [43.3, 0.51, true],
    [44.1, 0.34],
    [46.2, 0.65],
    [47, 0.48, true],
    [49.7, 0.44],
    [50.3, 0.58, true],
    [51.2, 0.52],
    [53.6, 0.62, true],
    [55.7, 0.48],
    [56.4, 0.37, true],
  ]) {
    const [x, h, b] = lip(17.5, round(z));
    const crest = max(h, lip(17, round(z))[1]);
    shrub(x - 0.34, crest - 0.04, z, r, 0, flowering);
    fan(x - 0.09, h + 0.02, b + 0.23, r * 0.92, 0.2, false);
    fan(x + 0.14, 0.04, z - 0.26, r * 0.83, 0, true);
    fern(x - 0.13, h + 0.06, b - 0.08, 0.38, r * 1.04);
  }

  // Low broken fringes at the feet of the trees and in the rock clefts.
  // Stay on the blocked side, away from the bridge, stairs and doorways.
  for (let z = 28; z <= 60; z++)
    for (let x = 1; x < 39; x++) {
      const rock = cliff(x, z);
      if (!rock && !woodland(x, z)) continue;
      for (const [u, v] of neighbors) {
        const t = tile(x + u, z + v);
        if (!grass(t) && !wetTurf.has(t) && t !== 1) continue;
        if (blocked(x + u, z + v) || water(x + u, z + v)) continue;
        const X = x + 0.34 * u,
          Z = z + 0.34 * v,
          a = Math.atan2(v, u);
        const lush = seep(X, Z);
        if (rock) {
          const [px, h, pz] = lip(x + 0.5 * u, z + 0.5 * v);
          if (v >= 0 && lush > 0.46)
            fan(px - 0.09 * u, h - 0.016, pz - 0.09 * v, 0.29 + 0.23 * lush, a, true);
          if (lush > 0.18) fan(px + 0.13 * u, 0.015, pz + 0.13 * v, 0.26 + 0.23 * lush, a, false);
        } else if (lush > 0.33 && v >= 0) {
          const r = rainGarden(0.37, 0.64);
          shrub(X, 0.18, Z, r, a, lush > 0.78 && rainGarden() < 0.42);
          fan(X + 0.19 * u, 0.11, Z + 0.19 * v, r * 0.81, a, false);
        }
        const n = 4 + floor(7 * lush);
        for (let j = 0; j < n; j++) {
          const t = (j + rainGarden()) / n - 0.5,
            reach = rainGarden(0.16, 0.38);
          const px = X + reach * u - t * v,
            pz = Z + reach * v + t * u;
          const h = rainGarden(0.15, 0.39) * (0.76 + 0.52 * lush);
          // Fine sedges share a dark foot under the broader folded leaves.
          const g = cell(px, pz),
            foot = point(g, px, 0, pz, 0x245e45);
          for (let k = -1; k <= 1; k++) {
            const dx = cos(a + k * 0.73),
              dz = sin(a + k * 0.73),
              len = h * rainGarden(0.39, 0.96);
            const c = mix(0x5da144, 0xc1d858, rainGarden(0.12, 0.78));
            const w = h * 0.126,
              mid = mix(0x245e45, c, 0.46);
            const i = point(g, px + dx * len * 0.29 + dz * w, h * 0.44, pz + dz * len * 0.29 - dx * w, mid);
            point(g, px + dx * len * 0.29 - dz * w, h * 0.44, pz + dz * len * 0.29 + dx * w, mid, 1.18);
            point(g, px + dx * len, h * (1 - 0.32 * abs(k)), pz + dz * len, c);
            g.i.push(foot, i + 1, i, i, i + 1, i + 2);
          }
        }
      }
    }

  // Reflected canopy and little windows of sky. Group the still strokes
  // in the existing meadow batches (zero wind), above the moving water.
  for (const [x, z, type] of pools) {
    if (type !== 2 || rainGarden() > 0.32 || lay.out(x, z) < 0.36) continue;
    const a = x + rainGarden(-0.16, 0.16),
      b = z + rainGarden(-0.25, 0.25);
    for (let j = 0; j < 5; j++) {
      const X = a + rainGarden(-0.18, 0.18),
        Z = b + j * 0.071;
      const w = rainGarden(0.105, 0.31) * (1 - 0.12 * j);
      if (min(lay.out(X - w, Z), lay.out(X + w, Z)) < 0.14) continue;
      const c = j < 2 ? 0x458982 : j === 3 ? 0xc2ede0 : 0x87cabe;
      glint(X, lay.waterline + 0.012, Z, w, j < 2 ? 0.036 : 0.019, c, 1, 6);
    }
  }

  const surface = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  for (const { p, c, i, material } of cells.values()) {
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    geo.setAttribute("color", new T.Float32BufferAttribute(c, 3));
    geo.setIndex(i);
    geo.computeVertexNormals();
    const mesh = new T.Mesh(geo, surface);
    if (material) mesh.userData.fieldMaterial = material;
    root.add(mesh);
  }
}
