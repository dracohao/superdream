import { aside } from "../ledgeLand.mjs";
// Route 111 • From the switchback above Mauville to the ash road.
export const name = "Route 111";

// Fallback rigs. The four Winstrates share a threshold. Gabby and Ty have
// three mutually exclusive pairs. No town stand-ins for the fossil or the
// scripted descent (44/45), nor for items, berry plots, Cut or Rock Smash.
export const actors = {
  1: 8,
  2: 7,
  3: 1,
  4: 4,
  5: 1,
  8: 8,
  9: 3,
  10: 2,
  11: 3,
  12: 1,
  13: 2,
  14: 7,
  17: 1,
  21: 7,
  22: 2,
  23: 7,
  24: 2,
  28: 1,
  29: 3,
  30: 8,
  31: 4,
  32: 8,
  33: 3,
  34: 2,
  35: 3,
  36: 4,
  37: 1,
  38: 8,
  39: 2,
  40: 1,
  41: 3,
  43: 2,
  44: 0,
  45: 0,
  46: 2,
};

// Water, beach and banks are drawn by shoreline.mjs.
export const shore = { kind: "lake" };

export default function route111({ T, root, map, random, tree, path, flower, buildings }, lay) {
  const { sin, cos, PI, floor, round, hypot, abs, min, max } = Math;
  const tau = PI * 2,
    sides = [-1, 1],
    smooth = T.MathUtils.smoothstep;
  const range = (a, b) => a + random() * (b - a);
  const jitter = (a) => range(-a, a),
    choose = (a) => a[floor(random() * a.length)];
  const { width, height } = map;
  const inside = (x, z) => x >= 0 && x < width && z >= 0 && z < height;

  // BPEE Route111_NoMirageTower (0x08470bd8). Comparing both grids word
  // for word, these are the only 18 differences. Continue column 21 across
  // the gap, including its shallow southern edge and its collision bits.
  const column = (x, z) => (x >= 18 && x <= 20 && z >= 53 && z <= 58 ? 21 : x);
  const tile = (x, z) => (inside(x, z) ? map.tile(column(x, z), z) : -1);
  const blocked = (x, z) => !inside(x, z) || map.solid(column(x, z), z);
  const deep = (t) => t >= 0x248 && t <= 0x25a && t !== 0x24b && t !== 0x24c;
  const wet = (t) => t === 0xa1 || [0xb1, 0xb2, 0xb8, 0xba, 0xc0, 0xc2, 0xc3, 0xc4].includes(t);
  const grove = (t) => [0x16, 0x17, 0xc6, 0xce, 0x21f].includes(t);
  const ledge = (t) => [0x87, 0xd5, 0xd6, 0x8e, 0xff].includes(t);
  const sand = (x, z) =>
    z >= 35 &&
    ((z < 64 && x >= (z < 38 ? 20 : z < 42 ? 12 : 9)) ||
      (z >= 64 && z <= 104 && x >= 20 && (z < 95 || x >= 28)));
  const summit = (x, z) => z < 38 && [0x71, 0xbe, 0x6c, 0xe8].includes(tile(x, z));

  // Local indexed patches for the compiler's five-tile culling bins.
  // Ground material receives foot shadows, stone and wood cast them.
  const bins = new Map(),
    colors = new Map();
  function paint(c) {
    if (c.isColor) return c;
    if (!colors.has(c)) colors.set(c, new T.Color(c));
    return colors.get(c);
  }
  const mix = (a, b, t) => paint(a).clone().lerp(paint(b), t);
  function patch(x, z, ground = false) {
    const key = floor((x + 0.5) / 5) + 64 * floor((z + 0.5) / 5) + (ground ? 4096 : 0);
    if (!bins.has(key)) bins.set(key, { ground, p: [], c: [], i: [] });
    return bins.get(key);
  }
  function point(g, x, y, z, c, l = 1) {
    const color = paint(c);
    g.c.push(color.r * l, color.g * l, color.b * l);
    return g.p.push(x, y, z) / 3 - 1;
  }
  function quad(g, a, b, c, d) {
    g.i.push(a, b, c, a, c, d);
  }
  function belt(g, a, b, n) {
    for (let j = 0; j < n; j++) {
      const k = (j + 1) % n;
      quad(g, a + j, b + j, b + k, a + k);
    }
  }
  function lid(g, a, n) {
    for (let j = 2; j < n; j++) g.i.push(a, a + j, a + j - 1);
  }

  // Loft a weathered outline through coloured beds. The same fault passes
  // through successive layers, so the veins follow each outcrop's shape.
  function rock(x, y, z, w, h, d, beds, n = 9, rough = 0.09) {
    const g = patch(x, z),
      seed = x * 6.1 + z * 2.19,
      lean = rough * sin(seed * 2);
    let a;
    for (const [v, r, c, l = 1] of beds) {
      const b = g.p.length / 3;
      for (let i = 0; i < n; i++) {
        const t = (tau * i) / n + seed,
          f = sin(3 * t + seed) + 0.52 * cos(t * 5 - seed - 0.4 * v);
        const q = r * (1 + rough * f);
        point(
          g,
          x + w * (q * cos(t) + lean * v),
          y + h * (v + 0.43 * rough * r * f),
          z + d * (q * sin(t) - 0.6 * lean * v),
          c,
          l * (1 + 0.075 * f),
        );
      }
      if (a !== undefined) belt(g, a, b, n);
      a = b;
    }
    lid(g, a, n);
  }
  function bead(x, y, z, w, h, d, c, n = 7) {
    rock(
      x,
      y,
      z,
      w,
      h,
      d,
      [
        [-1, 0.24, c, 0.47],
        [-0.15, 1, c, 0.74],
        [0.65, 0.78, c],
        [1, 0.26, c, 1.12],
      ],
      n,
      0,
    );
  }
  function rod(nodes, r, c, n = 6) {
    const g = patch(nodes[0][0], nodes[0][2]);
    const line = nodes.map(([x, y, z]) => new T.Vector3(x, y, z));
    let u, prev;
    for (let i = 0; i < line.length; i++) {
      const axis = line[min(i + 1, line.length - 1)]
        .clone()
        .sub(line[max(i - 1, 0)])
        .normalize();
      if (!u) u = abs(axis.x) > 0.8 ? new T.Vector3(0, 1, 0) : new T.Vector3(1, 0, 0);
      const v = u.clone().cross(axis).normalize();
      u = axis.clone().cross(v);
      const b = g.p.length / 3,
        size = nodes[i][3] ?? r;
      for (let j = 0; j < n; j++) {
        const a = (tau * j) / n;
        const p = line[i]
          .clone()
          .addScaledVector(u, size * cos(a))
          .addScaledVector(v, size * sin(a));
        point(g, p.x, p.y, p.z, c, 0.84 + 0.16 * (u.y * cos(a) + v.y * sin(a)));
      }
      if (i) belt(g, prev, b, n);
      else for (let j = 2; j < n; j++) g.i.push(b, b + j - 1, b + j);
      prev = b;
    }
    lid(g, prev, n);
  }
  // Bevel the corners and turn the last course in towards a sunlit lip.
  function trim(x, y, z, w, h, d, c, r = 0.045, front = false) {
    const g = patch(x, z),
      a = w / 2,
      b = (front ? h : d) / 2,
      t = (front ? d : h) / 2;
    const bevel = min(0.042, t * 0.48, a * 0.18, b * 0.18),
      bend = min(r, a * 0.68, b * 0.68);
    let prev;
    for (const [rise, cut, l] of [
      [-t, 0, 0.55],
      [t - bevel, 0, 0.87],
      [t, bevel, 1.09],
    ]) {
      const m = g.p.length / 3,
        u = a - cut,
        v = b - cut,
        f = bend * 0.64;
      for (const [dx, dz] of [
        [u, v - f],
        [u - f, v],
        [-u + f, v],
        [-u, v - f],
        [-u, -v + f],
        [-u + f, -v],
        [u - f, -v],
        [u, -v + f],
      ])
        point(g, x + dx, y + (front ? -dz : rise), z + (front ? rise : dz), c, l);
      if (prev !== undefined) belt(g, prev, m, 8);
      else for (let j = 2; j < 8; j++) g.i.push(m, m + j - 1, m + j);
      prev = m;
    }
    lid(g, prev, 8);
  }
  const panel = (x, y, z, w, h, d, c, r) => trim(x, y, z, w, h, d, c, r, true);
  const cream = 0xffebbd,
    butter = 0xffcf68,
    brass = 0xde9035,
    rose = 0xd74840;
  const bark = 0x633931,
    oak = 0x9f5130,
    cedar = 0xc8753b,
    wine = 0x843444,
    ink = 0x293148;
  const teal = 0x20636c,
    jade = 0x279d91,
    mint = 0x85dfc8,
    sky = 0x63baca;
  const lime = 0xbadc50,
    coral = 0xff7860,
    pollen = 0xffb627;
  function stone(x, y, z, w, h, d, desert = false) {
    const [a, b, c] = desert ? [0x844141, 0xc07148, 0xf3b86e] : [0x58434b, 0x987160, 0xc9a17a];
    const cap = range(0.89, 1.05);
    rock(
      x,
      y - h * 0.08,
      z,
      w,
      h,
      d,
      [
        [0, 0.89, a, 0.58],
        [0.16, 1, a],
        [0.45, 0.89, b, 0.89],
        [0.53, 0.83, c, 0.87],
        [0.59, 0.84, b],
        [0.81, 0.67, b, 1.14],
        [cap, 0.36, c],
      ],
      9,
      0.136,
    );
  }
  function chip(x, y, z, r, c) {
    const d = r * range(0.55, 0.92);
    // Keep the breakable pair and the Cut trunk clear even after removal.
    if (hypot(x - 19, z - 100) < 0.4 || hypot(x - 18, z - 101) < 0.4 || hypot(x - 22, z - 21) < 0.4) return;
    rock(
      x,
      y,
      z,
      r,
      0.48 * r,
      d,
      [
        [-0.32, 1, c, 0.48],
        [0.56, 0.83, c],
        [0.92, 0.4, c, 1.1],
      ],
      5,
      0.18,
    );
  }
  // Folded, recurved leaves. A lighter centre rib runs to the very tip.
  function tuft(x, y, z, s, dry = false, n = 10) {
    const g = patch(x, z);
    const [low, mid, high] = dry
      ? choose([
          [0x523e3c, 0x498878, 0xc9d96e],
          [0x8e4c33, 0xd59039, 0xffe191],
          [0x394749, 0x32817a, 0x98c877],
        ])
      : choose([
          [0x214c44, 0x458d42, lime],
          [0x17504a, 0x318357, 0x98d464],
        ]);
    for (let j = 0; j < n; j++) {
      const t = j * 2.4 + jitter(0.22),
        u = cos(t),
        v = sin(t),
        k = (j + 0.5) / n,
        size = s * range(0.72, 1.14);
      const len = size * (0.32 + 0.69 * k),
        h = size * (1.17 - 0.7 * k),
        w = size * range(0.09, 0.19);
      const a = point(g, x, y, z, low);
      point(g, x + u * len * 0.42 + w * v, y + h * 0.58, z + v * len * 0.42 - w * u, mid, 0.82);
      point(g, x + u * len * 0.4, y + h * 0.76, z + v * len * 0.4, mid, 1.22);
      point(g, x + u * len * 0.42 - w * v, y + h * 0.58, z + v * len * 0.42 + w * u, mid);
      point(g, x + u * len, y + h * (1.18 - 0.56 * k), z + v * len, high);
      g.i.push(a, a + 2, a + 1, a, a + 3, a + 2, a + 1, a + 2, a + 4, a + 2, a + 3, a + 4);
    }
  }
  function bloom(x, y, z, r, c) {
    for (let j = 0; j < 5; j++) {
      const a = (j * tau) / 5;
      bead(x + 0.53 * r * cos(a), y, z + 0.53 * r * sin(a), 0.43 * r, 0.34 * r, 0.43 * r, c, 5);
    }
    bead(x, y + 0.26 * r, z, 0.38 * r, 0.29 * r, 0.38 * r, pollen, 6);
  }
  function pricklyPear(x, y, z, s) {
    for (const [u, v, w, h] of [
      [0, 0.24, 0.2, 0.31],
      [-0.15, 0.59, 0.16, 0.25],
      [0.18, 0.51, 0.15, 0.18],
      [0.27, 0.76, 0.114, 0.16],
    ]) {
      const px = x + u * s,
        py = y + v * s,
        c = u > 0 ? 0x88b64d : 0x549455;
      bead(px, py, z, w * s, h * s, 0.102 * s, c, 9);
      for (const a of [-1, 1])
        for (const b of [-1, 1])
          bead(
            px + a * w * s * 0.45,
            py + b * h * s * 0.32,
            z + 0.091 * s,
            0.014 * s,
            0.018 * s,
            0.014 * s,
            cream,
            5,
          );
    }
    for (const [u, v] of [
      [-0.19, 0.84],
      [0.29, 0.92],
    ])
      bloom(x + u * s, y + v * s, z, 0.091 * s, coral);
    tuft(x, y, z + 0.06, s * 0.27, true);
  }

  // Brush over the ground *beneath* the basin and the high road first.
  // This keeps meadow blades and random wildflowers out of sand and water.
  path(
    [
      [29, 48],
      [31, 61],
      [30, 81],
      [31, 95],
    ],
    10.5,
  );
  path(
    [
      [16, 44],
      [16, 59],
    ],
    6.22,
  );
  path(
    [
      [24, 43],
      [24, 58],
    ],
    7.43,
  );
  path(
    [
      [31.8, 89],
      [31.8, 103.6],
    ],
    2.65,
  );
  path(
    [
      [34, 2],
      [35, 32],
    ],
    3.35,
  );
  path(
    [
      [27.14, 3.94],
      [30.61, 4.57],
    ],
    1.985,
  );
  path(
    [
      [15.5, 32.4],
      [32, 29],
    ],
    4.48,
  );
  path(
    [
      [15.6, 28.2],
      [34, 25.8],
    ],
    3.18,
  );
  path(
    [
      [6.9, 109.1],
      [6.85, 116.4],
    ],
    3.81,
  );
  path(
    [
      [8.1, 105.91],
      [12.3, 106.54],
    ],
    2.45,
  );
  path(
    [
      [8, 117.94],
      [12.7, 118.66],
    ],
    2.11,
  );
  // Winding trails are drawn independently on either side of the ridge.
  // Match the width and centreline of Mauville at z = 139.5.
  function lane(nodes, r) {
    path(nodes, r);
    for (let i = 1; i < nodes.length; i++) {
      const [x, z] = nodes[i - 1],
        [u, v] = nodes[i],
        length = hypot(u - x, v - z);
      const dx = (u - x) / length,
        dz = (v - z) / length;
      for (let t = 0; t < length; t += range(0.11, 0.33)) {
        const a = choose(sides) * range(0.58, 0.99) * r;
        const px = x + dx * t + dz * a,
          pz = z + dz * t - dx * a;
        if (
          !inside(round(px), round(pz)) ||
          blocked(round(px), round(pz)) ||
          sin(px * 2.4 + pz * 3.7) + jitter(0.84) < -0.38
        )
          continue;
        chip(px, 0.003, pz, range(0.043, 0.132), choose([0xd9995b, 0xf7d698, 0xca8951, 0xffe4ae]));
      }
    }
  }
  lane(
    [
      [16, 140],
      [16.05, 135.2],
      [16.8, 134.3],
      [21.33, 134.1],
      [22, 133.3],
      [22, 127.1],
    ],
    1.32,
  );
  lane(
    [
      [22, 127.5],
      [22, 119.9],
      [21.2, 118.8],
      [21.6, 115.4],
      [21, 111],
      [20.5, 106.2],
      [19, 103.5],
    ],
    0.93,
  );
  lane(
    [
      [13, 113.2],
      [13.2, 115.6],
      [14.1, 116.49],
      [18, 116],
      [21.4, 116.6],
    ],
    0.72,
  );
  lane(
    [
      [21.38, 118.5],
      [24, 117.63],
      [27, 117.3],
      [28.6, 115.28],
      [30.96, 115],
      [31, 113],
    ],
    0.88,
  );
  lane(
    [
      [19, 104],
      [18.44, 101.46],
      [18.37, 98],
      [16.72, 96.51],
      [11.8, 93.07],
      [10.81, 90.3],
      [11.62, 87.48],
    ],
    0.78,
  );
  lane(
    [
      [-0.95, 69.53],
      [7.4, 69.47],
      [10.85, 69.86],
      [11.8, 71.8],
      [11.46, 80],
      [11.54, 87.8],
    ],
    0.957,
  );
  lane(
    [
      [9.9, 69.7],
      [10.48, 66.8],
      [11.82, 64.18],
      [12.6, 61.42],
    ],
    0.73,
  );
  lane(
    [
      [-1, 8.49],
      [10.9, 8.62],
      [16.54, 9.5],
      [18.79, 11.37],
      [18.45, 15.7],
      [17.2, 18.1],
      [16.35, 20.86],
      [13.1, 21.5],
      [11.68, 24.4],
      [8.6, 25.02],
      [8.25, 28.87],
    ],
    0.91,
  );
  lane(
    [
      [17.3, 20.75],
      [21, 21.05],
      [24.23, 20.91],
      [26, 19.95],
      [26, 18],
    ],
    0.514,
  );
  lane(
    [
      [-1, 29],
      [7.4, 28.91],
      [8.55, 29.49],
      [8.77, 35.21],
      [10.56, 37.88],
      [12, 40.24],
    ],
    1.12,
  );
  path(
    [
      [17.1, 5],
      [25.5, 5],
    ],
    0.76,
  );

  // A continuous mesa made from the solid contour. Interpolate crossings
  // between tile centres. One corner is a spur, opposite corners are two
  // separate spurs. The cap and each bed use the same edge samples.
  const stacks = [
    [18.5, 42.5, 0.39, -0.12, 0.61],
    [29.5, 46.5, 0.55, 0.15, 0.34],
    [12.5, 51.5, 0.44, -0.06, 0.7],
    [34.5, 55.5, 0.61, -0.19, 0.27],
    [35.5, 68.5, 0.38, 0.08, 0.52],
  ];
  const circle = [
    [25.5, 82.5],
    [32.5, 82.5],
    [23.5, 86.5],
    [34.5, 86.5],
    [25.5, 90.5],
    [32.5, 90.5],
  ];
  const desertStone = [...stacks, ...circle];
  function mesa(x, z) {
    if (!inside(x, z)) return z < 0 || (z < height && (x >= width || (x < 0 && z >= 100)));
    if (!blocked(x, z)) return false;
    const t = tile(x, z);
    if (
      t === 0xe0 ||
      t === 0xe2 ||
      t === 0x03 ||
      t === 0x1b ||
      t === 0x14c ||
      grove(t) ||
      ledge(t) ||
      t === 0x26 ||
      t === 0x27
    )
      return false;
    if (z >= 84 && z <= 87 && x >= 27 && x <= 31) return false; // sealed chamber
    if (z >= 107 && z <= 113 && x >= 29 && x <= 33) return false; // summit pavilion and its portal
    if (z >= 110 && z <= 114 && x >= 10 && x <= 17) return false;
    if (z >= 15 && z <= 18 && x >= 25 && x <= 28) return false;
    if (z >= 137 && x >= 6 && x <= 33 && t !== 0xe) return false;
    if (desertStone.some(([u, v]) => abs(u - x) < 1 && abs(v - z) < 1)) return false;
    return ![0x83, 0x84, 0x8b, 0x8c, 0xa3, 0xa4, 0xab, 0xac].includes(t);
  }
  const mesaPalette = [0x543746, 0x985043, 0xbb6843, 0xe18b4f, 0xffce81];
  const ridgePalette = [0x423443, 0x73444a, 0x985c50, 0xc68761, 0xe4b37d];
  const shalePalette = [0x414050, 0x644952, 0x886053, 0xb58467, 0xd6ae87];
  function climate(x, z) {
    return smooth(z, 24, 44) * (1 - smooth(z, 93, 112)) * smooth(x, 1, 23);
  }
  function bedColor(x, z, k) {
    const color = mix(z > 97 || z < 23 ? shalePalette[k] : ridgePalette[k], mesaPalette[k], climate(x, z));
    if (k === 4) {
      const moss = max(1 - smooth(z, 11, 31), smooth(z, 99, 118));
      const stain = smooth(sin(x * 0.94 + z * 0.27) + 0.54 * cos(z * 1.58 - x * 0.35), -0.77, 0.79);
      color.lerp(paint(0x85ac51), stain * moss * 0.88);
    }
    return color;
  }
  // Cut the crest back on the south side of every walkable ledge. The
  // player can stand at the very top of either bike run and behind the TM.
  function crest(x, z) {
    const a = round(x),
      b = round(z);
    let space = 4;
    for (let v = 1; v <= 3; v++)
      for (let u = -1; u <= 1; u++) {
        if (inside(a + u, b - v) && !blocked(a + u, b - v)) space = min(space, v + abs(u) * 0.55);
      }
    const rise =
      1.32 +
      0.36 * sin(x * 0.78 - z * 0.34) +
      0.28 * cos(z * 0.71 + x * 0.22) +
      0.124 * sin(x * 2.7 + z * 1.33) +
      0.28 * climate(x, z);
    return min(0.48 + (space - 1) * 0.74, rise + 0.38 * smooth(space, 2, 4));
  }
  function spine(x, z) {
    const h = crest(x, z);
    return [x + 0.135 * sin(z * 8 + x * 2), h, z + 0.143 * sin(x * 4 - z * 3)];
  }
  function cut(x, z, u, v) {
    // (x,z) is the occupied side. Tangential noise breaks up long runs.
    const dx = u - x,
      dz = v - z,
      t = 0.29 + 0.057 * sin(z * 3 + x * 3.63);
    const lean = 0.083 * cos(x * 11.4 - z * 6.56);
    const px = x + dx * t + dz * lean,
      pz = z + dz * t - dx * lean;
    return [px, crest(x, z) * (0.94 + 0.05 * sin(x * 1.1 + z * 8)), pz, dx, dz];
  }
  const beds = [
    [-0.045, 0.217, 0, 0.59],
    [0.13, 0.201, 1, 0.79],
    [0.31, 0.147, 2, 0.9],
    [0.35, 0.14, 3, 0.95],
    [0.39, 0.095, 1, 0.83],
    [0.62, 0.086, 2],
    [0.655, 0.118, 3],
    [0.703, 0.082, 2, 0.96],
    [0.818, 0.039, 2, 0.89],
    [0.88, 0.084, 3],
    [0.97, 0.044, 4],
    [1, 0, 4, 0.94],
  ];
  function cliff(g, A, M, B) {
    const [x, , z, dx, dz] = A,
      [u, , v, du, dv] = B;
    const len = hypot(x - u, z - v);
    const face = (p, half = false) => {
      const [a, b, c, s, t] = p,
        phase = a * 2.57 + c * 3.1,
        first = g.p.length / 3;
      const fault = 0.066 * sin(phase * 2.17) + 0.03 * cos(phase * 4.11);
      for (const [q, r, j, l = 1] of beds) {
        const scale = r * (1 + 0.24 * sin(phase + q * 6)) + (half ? 0.035 * (1 - q) : 0);
        const y = b * (q + sin(PI * q) * fault);
        point(g, a + s * scale, y, c + t * scale, bedColor(a, c, j), l * (0.95 + 0.105 * sin(phase + q)));
      }
      return first;
    };
    const left = face(A);
    const mid = face(M, true);
    const right = face(B);
    for (const [m, n] of [
      [left, mid],
      [mid, right],
    ])
      for (let j = 1; j < beds.length; j++) quad(g, m + j - 1, m + j, n + j, n + j - 1);
    if (len > 0.46 && random() < 0.57) {
      const a = (x + u) * 0.5 + (dx + du) * 0.1,
        b = (z + v) * 0.5 + (dz + dv) * 0.1;
      if ((abs(a - 31) < 0.78 && b > 111 && b < 114) || (abs(a - 29) < 0.74 && b > 85 && b < 88)) return;
      const dry = climate(a, b) > 0.39;
      for (let i = 0; i < 3; i++)
        chip(a + jitter(0.11), 0.012, b + jitter(0.11), range(0.055, 0.182), bedColor(a, b, 3));
      if (random() < 0.49) tuft(a, 0, b, range(0.14, 0.34), dry);
    }
  }
  for (let z = -10; z < height; z++)
    for (let x = -8; x < width + 8; x++) {
      const corners = [
        [x, z],
        [x + 1, z],
        [x + 1, z + 1],
        [x, z + 1],
      ];
      const on = corners.map(([u, v]) => mesa(u, v));
      const count = on.filter(Boolean).length;
      if (!count) continue;
      const g = patch(x + 0.5, z + 0.5);
      const top = ([u, h, v]) =>
        point(g, u, h, v, bedColor(u, v, 4), 0.67 + 0.105 * sin(u * 2.18 + v * 3.51) + 0.12 * h);
      if (count === 4) {
        const ids = corners.map(([u, v]) => top(spine(u, v)));
        quad(g, ids[0], ids[3], ids[2], ids[1]);
        continue;
      }
      for (let j = 0; j < 4; j++)
        if (on[j] && !on[(j + 3) % 4]) {
          const a = cut(...corners[j], ...corners[(j + 3) % 4]);
          const polygon = [a];
          let t = j;
          do {
            polygon.push(spine(...corners[t]));
            t = (t + 1) % 4;
          } while (on[t]);
          const b = cut(...corners[(t + 3) % 4], ...corners[t]);
          polygon.push(b);
          // Ease a concave corner back into the wall for shoulder clearance.
          const inset = count === 3 ? 0.118 : 0;
          const m = [
            (a[0] + b[0]) * 0.5 - inset * (a[3] + b[3]),
            (a[1] + b[1]) * 0.5 * (1 + 0.072 * sin(b[2] * 15 - b[0])),
            (a[2] + b[2]) * 0.5 - inset * (a[4] + b[4]),
            (a[3] + b[3]) * 0.5,
            (a[4] + b[4]) * 0.5,
          ];
          polygon.push(m);
          const center = top([0, 1, 2].map((i) => polygon.reduce((s, p) => s + p[i], 0) / polygon.length));
          const ids = polygon.map(top);
          for (let i = 0; i < ids.length; i++) g.i.push(center, ids[(i + 1) % ids.length], ids[i]);
          cliff(g, b, m, a);
        }
    }

  // Wind crosses the basin obliquely. Deep sand is the encounter mask,
  // not a cosmetic overlay on a road. Keep the long, pale breaks between
  // the dune fields, including both forks around the old tower site.
  path(
    [
      [23.5, 37.7],
      [33.61, 36.61],
    ],
    2.92,
  );
  path(
    [
      [19, 36],
      [20, 36],
    ],
    1.14,
  );
  path(
    [
      [9.9, 44],
      [12.1, 39],
    ],
    1.67,
  );
  path(
    [
      [10, 62],
      [14, 62],
    ],
    1.655,
  );
  path(
    [
      [31.7, 31],
      [35.6, 22],
    ],
    2.85,
  );
  path(
    [
      [16.6, 32],
      [17, 36.9],
    ],
    1.385,
  );
  path(
    [
      [11, 44],
      [12, 61.9],
    ],
    2.75,
  );
  path(
    [
      [9, 106.3],
      [13.62, 106.5],
    ],
    1.75,
  );
  path(
    [
      [4.3, 116.9],
      [8, 116.65],
    ],
    1.235,
  );
  const dune = (x, z) => (deep(tile(x, z)) ? 1 : 0);
  function weight(mask, x, z) {
    const a = floor(x),
      b = floor(z),
      u = smooth(x - a, 0.07, 0.93),
      v = smooth(z - b, 0.07, 0.93);
    return (
      (mask(a, b) * (1 - u) + mask(a + 1, b) * u) * (1 - v) +
      (mask(a, b + 1) * (1 - u) + mask(a + 1, b + 1) * u) * v
    );
  }
  function drift(x, z) {
    const amount = weight(dune, x + 0.08 * sin(z * 3 + x), z + 0.12 * sin(x * 2 - z * 0.8));
    const bend = z - 0.23 * x + 0.31 * cos(0.95 * x + 0.51 * z) + 0.6 * sin(x * 0.51 - z * 0.2);
    const roll = sin(2.26 * bend + 0.47 * sin(x * 0.61 + z)),
      swell = sin(7 * bend + x * 0.3);
    const light = 0.52 + 0.28 * roll + 0.15 * sin(x * 0.68 + z * 1.25);
    const y = 0.015 + amount * (0.021 + 0.014 * roll + 0.005 * swell);
    const color = mix(mix(0xeeb976, 0xffdea3, light), mix(0xcd6936, 0xffc156, light), amount);
    // Feather the two entrances into the compiler's ochre trail pigment.
    const apron = max(
      1 - smooth(z, 37.65, 40.86),
      smooth(z, 61.3, 63.32),
      (1 - smooth(x, 11.75, 14.08)) * (1 - smooth(z, 41.6, 43.84)),
    );
    color.lerp(paint(0xe8bd74), apron * (1 - smooth(x, 14, 19)));
    return [y, color, amount, 0.99 + 0.041 * swell + 0.04 * sin(x * 6.2 - z * 4.3)];
  }
  function groundTile(x, z, n, sample) {
    const g = patch(x, z, true);
    for (let j = 0; j <= n; j++)
      for (let i = 0; i <= n; i++) {
        let a = x + i / n - 0.5,
          b = z + j / n - 0.5;
        const u = a + 0.032 * sin(a * 14 + b * 5),
          v = b + 0.028 * cos(a * 8 - b * 12);
        const [y, c, , l] = sample(u, v);
        const k = point(g, u, y, v, c, l);
        if (i && j) quad(g, k - n - 2, k - 1, k, k - n - 1);
      }
  }
  // Curved, tapering slips of quartz on the sun-facing side of ripples.
  function fleck(g, x, z, length, w, slope, curve, c, yAt, steps = 6) {
    for (let j = 0; j <= steps; j++) {
      const u = (j / steps) * 2 - 1,
        a = x + length * u,
        b = z + slope * length * u + curve * u * u;
      const r = w * (1.04 - u * u),
        h = yAt(a, b);
      const k = point(g, a, h, b - r, c, 0.88);
      point(g, a, h + 0.002, b + r, c, 1.08);
      if (j) quad(g, k - 2, k - 1, k + 1, k);
    }
  }
  function desertTile(x, z) {
    groundTile(x, z, 5, drift);
    const g = patch(x, z, true);
    for (let j = 0; j < 4; j++) {
      const u = x + jitter(0.49),
        v = z + jitter(0.5),
        [y, c, a] = drift(u, v);
      if (a > 0.65 && random() < 0.52) {
        const q = range(0.18, 0.54);
        const slope = 0.22 + 0.29 * sin(0.95 * u + 0.51 * v) - 0.24 * cos(u * 0.51 - v * 0.2);
        for (let i = 0; i < 3; i++) {
          const side = q * range(0.62, 1.15);
          fleck(
            g,
            u + jitter(0.068),
            v + i * 0.117,
            side,
            range(0.01, 0.022),
            slope,
            -0.13 * side * side,
            mix(c, i === 1 ? 0xa64d31 : 0xffefaa, i === 1 ? 0.29 : 0.46),
            (p, r) => drift(p, r)[0] + 0.009,
          );
        }
      } else {
        const tint = mix(c, random() < 0.51 ? 0x963c22 : 0xfff4c4, range(0.2, 0.6));
        fleck(
          g,
          u,
          v,
          range(0.027, 0.082),
          range(0.012, 0.029),
          jitter(0.4),
          0.003,
          tint,
          () => y + 0.007,
          2,
        );
      }
    }
  }
  function highRoad(u, v) {
    const stratum = sin(u * 1.27 - v * 3.22 + sin(u * 0.83 + v));
    const ledge = 0.51 + 0.23 * stratum + 0.25 * sin(2 * v + 0.6 * u);
    return [0.017 + 0.005 * stratum, mix(0xb67451, 0xefbd81, ledge), 0, 0.94 + 0.07 * cos(v * 8 + u * 6)];
  }
  for (let z = 1; z < 106; z++)
    for (let x = 8; x < width; x++) {
      if (blocked(x, z) && (!sand(x, z) || mesa(x, z))) continue;
      if (summit(x, z) || tile(x, z) === 0xe8) {
        groundTile(x, z, 4, highRoad);
        const u = x + jitter(0.37),
          v = z + jitter(0.43);
        fleck(patch(x, z, true), u, v, range(0.13, 0.47), 0.021, 0.42, 0.044, 0xd18d5c, () => 0.029);
        chip(u, 0.014, v, range(0.04, 0.088), 0xffd89c);
      } else if (sand(x, z)) desertTile(x, z);
    }
  // Wind scours the leeward side of long, shallow barchans. Carry a
  // warm reflected edge into the shadow, and fork the crest at its tips.
  // Crossings flatten out as soon as a horn meets the light sand paths.
  function ripple(x, z, span, bow) {
    const g = patch(x, z, true),
      tilt = sin(x + z) * 0.19;
    const face = [
      [-0.55, -0.016, 0xe89b45],
      [-0.18, 0.009, 0xffc85b],
      [-0.04, 0.015, 0xffd477],
      [0, 0.017, 0xffdf8e],
      [0.055, 0.013, 0xc6633b],
      [0.165, 0.009, 0xd8783d],
      [0.55, -0.016, 0xf8ab50],
    ];
    for (let i = 0; i <= 30; i++) {
      const t = i / 15 - 1,
        u = x + span * t;
      const v = z + bow * t * t + tilt * span * t + 0.061 * sin(u * 3.55 + z);
      for (const [r, h, c] of face) {
        const p = v + r * (1 - 0.81 * t * t),
          [y, tint, depth] = drift(u, p);
        const strength = (1 - t * t) * smooth(depth, 0.14, 0.87);
        const a = point(g, u, y + (h + 0.013) * strength - 0.015 * (1 - strength), p, mix(tint, c, strength));
        if (i && r > -0.55) quad(g, a - 8, a - 7, a, a - 1);
      }
    }
  }
  for (const row of [
    [23.11, 41.74, 2.62, 0.73],
    [17.66, 44.21, 1.97, 0.37],
    [25.3, 45.14, 2.02, 0.55],
    [30.51, 48.26, 1.74, 0.49],
    [17, 49.26, 2.18, 0.62],
    [21.07, 51.3, 2.71, 0.88],
    [32.43, 53.65, 2.31, 1.32],
    [14.52, 54.1, 2.05, 0.49],
    [19.7, 55.72, 2.7, 0.72],
    [13.81, 57.19, 1.71, 0.66],
    [32.3, 57.58, 1.45, 0.67],
    [23.45, 62.63, 1.57, 0.31],
    [26.55, 67.39, 2.95, 1.18],
    [31.94, 66.22, 1.89, 0.53],
    [30.18, 69.3, 2.3, 0.7],
    [24.66, 71.09, 2.4, 0.66],
    [28.88, 74.76, 1.91, 0.45],
    [35.96, 73.89, 1.71, 0.51],
    [32.36, 76.82, 2.16, 0.73],
    [25.77, 77.35, 2.28, 0.64],
    [31.31, 80.66, 2.21, 0.76],
    [23.15, 81.95, 1.71, 0.58],
    [34.79, 84.4, 1.94, 0.77],
    [31.26, 98.12, 1.64, 0.67],
  ])
    ripple(...row);
  // A crescent leeward face spills down onto the ground, highest against
  // the base of the rock and completely flush at the ends of its horns.
  function duneBank(x, z, sx, sz) {
    const g = patch(x, z);
    for (let j = 0; j <= 18; j++) {
      const t = j / 9 - 1,
        q = 1 - t * t;
      for (const [d, h, c] of [
        [-0.14, 0, 0xbd6438],
        [0.19, 0.36, 0xf3af56],
        [0.36, 0.4, 0xffdc81],
        [0.45, 0.33, 0xe99741],
        [0.59, 0.12, 0xd78141],
        [0.79, 0, 0xf6ba69],
      ]) {
        const k = point(
          g,
          x + t * sx,
          0.012 + sz * h * q,
          z + d * sz + sz * (0.28 * t * t + 0.08 * sin(t * 6)),
          c,
          0.94 + 0.08 * q,
        );
        if (j && d > 0) quad(g, k - 7, k - 6, k, k - 1);
      }
    }
  }
  for (const [x, z, w, d] of [
    [27.6, 34.7, 1.43, 0.86],
    [20, 36.98, 1.17, 0.86],
    [29.71, 46.69, 0.92, 0.94],
    [18.36, 42.72, 1.33, 1.1],
    [12.43, 51.78, 1.26, 1],
    [34.4, 55.68, 1.11, 0.91],
    [35.6, 68.7, 1.36, 0.92],
    [25.65, 82.72, 1.14, 0.88],
    [32.41, 82.68, 1.22, 1.04],
    [23.6, 86.61, 1.22, 1.04],
    [34.37, 86.6, 1.2, 0.87],
    [25.6, 90.65, 1.09, 0.97],
    [32.37, 90.67, 1.13, 0.92],
  ])
    duneBank(x, z, w, d);

  // Saltating sand cuts a waist below the resistant honey-coloured bed.
  // The high keel runs downwind, dying into a broad polished facet.
  function ventifact(x, z, h, cut, tilt, tip) {
    const g = patch(x, z),
      cap = range(0.89, 1.05);
    const outline = [
      [1, 0],
      [0.68, 0.58],
      [0.17, 0.93],
      [-0.49, 0.84],
      [-0.91, 0.41],
      [-0.97, -0.26],
      [-0.54, -0.81],
      [0.06, -0.96],
      [0.73, -0.59],
    ];
    let last;
    for (const [v, r, c] of [
      [-0.09, 1, 0x884039],
      [0.13, 0.94, 0xb25c39],
      [0.24, 0.72, 0xd78245],
      [0.39, cut, 0x91413b],
      [0.49, cut + 0.04, 0x803438],
      [0.55, 0.74, 0xb45332],
      [0.59, 0.89, 0xe59851],
      [0.63, 0.9, 0xffd58a],
      [0.68, 0.87, 0xcd6638],
      [0.83, 0.77, 0xe08a49],
      [0.93, tip, 0xffc473],
      [1, tip * 0.73, 0xffdf96],
    ]) {
      const first = g.p.length / 3;
      for (const [u, w] of outline) {
        const flute = cos(5 * u + z) * sin(4 * w + x);
        const waist = 1 - smooth(abs(v - 0.41), 0, 0.22);
        const radius = r * (1 + 0.07 * flute - 0.17 * waist * u);
        const slope = tilt * u - 0.055 * w + 0.034 * flute;
        point(
          g,
          x + 0.88 * u * radius + 0.1 * v,
          h * (v * (cap - 0.08) + slope * (0.37 + 0.61 * v)),
          z + 0.81 * w * radius - 0.09 * v,
          c,
          1 + 0.11 * flute,
        );
      }
      if (last !== undefined) belt(g, last, first, outline.length);
      last = first;
    }
    lid(g, last, outline.length);
  }
  // Keep the ritual circle intact. Only the five exposed stacks catch
  // the full wind, from the broad table to the broken fin at the bend.
  for (const [x, z, cut, tilt, tip] of stacks) {
    ventifact(x, z, range(1.17, 1.68), cut, tilt, tip);
    stone(x - 0.48, 0, z + 0.41, 0.48, 0.5, 0.35, true);
    if (z !== 51.5) pricklyPear(x + 0.57, 0.025, z + 0.4, range(0.61, 1.02));
  }
  for (const [x, z] of circle) {
    rock(
      x,
      -0.05,
      z,
      0.918,
      range(1.29, 1.52),
      0.827,
      [
        [0, 1, 0x773b37],
        [0.26, 0.98, 0xb55d3e],
        [0.36, 0.84, 0xd1874e],
        [0.48, 0.78, 0xbb6b44],
        [0.52, 0.72, 0x733e3a],
        [0.57, 0.72, 0x78413b],
        [0.61, 0.8, 0xf4bc69],
        [0.88, 0.69, 0xd38a54],
        [1, 0.53, 0xfed283],
      ],
      8,
      0.082,
    );
    for (const j of [-1, 0, 1])
      bead(x + 0.168 * j, 0.68, z + 0.651 - 0.053 * abs(j), 0.042, 0.05, 0.042, 0xffda82);
    tuft(x - 0.62, 0, z + 0.41, 0.32, true);
  }
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      const t = tile(x, z);
      if (t === 0x93) {
        const y = crest(x, z);
        stone(x + 0.5, y * 0.58, z + 0.5, 0.83, range(1.07, 1.74), 0.86, climate(x, z) > 0.52);
      }
      if ((t === 0xe0 || t === 0xe2) && blocked(x, z)) {
        stone(x, 0, z, 0.451, range(0.42, 0.68), 0.416, sand(x, z));
        tuft(x + 0.22, 0.02, z + 0.31, 0.179, sand(x, z));
      }
      if ((t === 0x83 || t === 0xa3) && !desertStone.some(([u, v]) => abs(u - x) < 1 && abs(v - z) < 1))
        stone(x + 0.5, 0, z + 0.5, 0.91, 1.18, 0.82, sand(x, z));
      if (mesa(x, z) && mesa(x + 1, z) && mesa(x, z + 1) && random() < 0.28) {
        const y = crest(x, z),
          dry = climate(x, z) > 0.46;
        if (y < 0.9 || (z >= 104 && z <= 113 && x >= 27 && x <= 34)) continue;
        if (random() < 0.27) {
          const size = range(0.35, 0.86);
          stone(x, y - 0.34, z, size, range(0.64, 1.29), size * 0.85, dry);
          if (dry && random() < 0.45) pricklyPear(x + 0.43, y - 0.16, z + 0.33, 0.93);
        } else tuft(x, y - 0.078, z, range(0.22, 0.58), dry);
      }
    }

  function arch(x, y, z, w, h, r, c, foot = 0) {
    const p = [[x - w, foot, z]];
    for (let i = 0; i <= 14; i++) {
      const a = (PI * i) / 14;
      p.push([x - w * cos(a), y + h * sin(a), z]);
    }
    p.push([x + w, foot, z]);
    rod(p, r, c, 8);
  }
  // Desert Ruins. Flanking scree is outside the approach. The seal is
  // recessed under the capstone with seven amber studs in an H.
  buildings?.push([29, 87]);
  const ruin = [
    [0, 0.97, 0x613642],
    [0.12, 1, 0x884339],
    [0.35, 0.965, 0xb96242],
    [0.46, 0.99, 0xd27c4b],
    [0.54, 0.95, 0xf0a35e],
    [0.59, 0.93, 0x9d5040],
    [0.75, 0.87, 0xce7744],
    [0.92, 0.67, 0xe09352],
    [1, 0.42, 0xffcc81],
  ];
  rock(29, -0.023, 85.63, 1.58, 2.36, 1.22, ruin, 13, 0.056);
  stone(29, -0.021, 84.41, 1.57, 0.843, 0.774, true);
  for (const s of sides) {
    rock(29 + 1.28 * s, -0.05, 86.26, 0.841, 1.84, 0.91, ruin, 8, 0.078);
    rock(29 + 1.42 * s, -0.08, 85.17, 0.939, 1.17, 0.831, ruin, 7, 0.072);
    stone(29 + s * 1.62, 0, 87.03, 0.58, 0.68, 0.42, true);
    stone(29 + s * 0.92, 0, 87.18, 0.37, 0.52, 0.36, true);
    tuft(29 + s * 1.31, 0.04, 87.27, 0.26, true);
  }
  panel(29, 0.72, 86.758, 1.27, 1.59, 0.22, 0x412732, 0.47);
  panel(29, 0.6, 86.888, 1.05, 1.22, 0.057, 0x281e2d, 0.19);
  arch(29, 1.02, 86.931, 0.69, 0.66, 0.163, 0x934c37);
  arch(29, 1, 87.052, 0.62, 0.56, 0.049, 0xf4b25e);
  for (const s of sides)
    for (let i = 0; i < 3; i++)
      trim(29 + 0.721 * s, 0.17 + i * 0.327, 87.11, 0.3, 0.307, 0.37, i === 1 ? 0xb6623e : 0xd18652, 0.096);
  panel(29, 1.802, 87.112, 0.82, 0.77, 0.17, 0x633438, 0.29);
  for (const [u, v] of [
    [0, 0],
    [-1, 1],
    [-1, 0],
    [-1, -1],
    [1, 1],
    [1, 0],
    [1, -1],
  ])
    bead(29 + 0.176 * u, 1.832 + 0.174 * v, 87.213, 0.06, 0.06, 0.036, 0xffbb48);
  trim(29, 0.028, 87.25, 1.19, 0.066, 0.62, 0xd98d54, 0.11);
  // The background-event list also includes hidden items and secret bases.
  // Only seven have boards. Carry the nearby building's colours onto the
  // canopy and the enamel badge at the left end of each nameplate.
  function board(x, z, tips) {
    const cottage = z === 114 || z === 19,
      frame = cottage ? wine : teal;
    trim(x, 0.42, z, 0.148, 0.919, 0.163, bark);
    trim(x, 0.108, z, 0.214, 0.243, 0.219, oak);
    trim(x, 0.239, z, 0.227, 0.045, 0.229, brass);
    panel(x, 0.788, z, 1.018, 0.554, 0.147, frame, 0.103);
    panel(x, 0.79, z + 0.079, 0.934, 0.461, 0.062, cream, 0.092);
    for (const a of sides) bead(x + 0.408 * a, 0.938, z + 0.12, 0.024, 0.024, 0.023, brass, 5);
    for (const [v, w, c] of [
      [0.865, 0.487, ink],
      [0.782, 0.434, frame],
      [0.702, 0.317, cedar],
    ])
      panel(x - 0.09 + w * 0.5, v, z + 0.124, w, 0.036, 0.036, c, 0.018);
    trim(x, 1.079, z, 1.097, 0.094, 0.308, frame);
    trim(x, 1.138, z - 0.022, 0.981, 0.055, 0.231, cottage ? rose : jade);
    if (tips) {
      panel(x - 0.265, 0.858, z + 0.122, 0.075, 0.162, 0.03, rose);
      bead(x - 0.265, 0.686, z + 0.132, 0.043, 0.046, 0.032, rose);
    } else if (cottage) {
      for (const s of sides)
        rod(
          [
            [x - 0.265, 0.929, z + 0.13],
            [x - 0.265 + 0.144 * s, 0.792, z + 0.13],
          ],
          0.023,
          wine,
        );
      panel(x - 0.265, 0.739, z + 0.134, 0.167, 0.157, 0.037, oak);
      panel(x - 0.265, 0.713, z + 0.159, 0.065, 0.105, 0.027, butter);
    } else jewel(x - 0.266, 0.794, z + 0.123, 0.162, true);
  }
  for (const { x, z } of map.signs) {
    const t = tile(x, z);
    if (t === 0x03 || t === 0x1b) board(x, z, t === 0x1b);
    if (t !== 0x1a0 && t !== 0x1a8) continue;
    const h = crest(x, z),
      size = min(h * 0.48, 0.47);
    const c = t === 0x1a0 ? 0x984338 : 0xcb7a3b;
    panel(x, h * 0.42, z + 0.539, size * 1.44, size * 1.52, 0.087, 0x5a3537, 0.18);
    panel(x, h * 0.395, z + 0.586, size * 1.04, size * 1.13, 0.047, 0x402739, 0.11);
    arch(x, h * 0.42, z + 0.574, 0.78 * size, 0.87 * size, 0.06, c, h * 0.42 - 0.76 * size);
  }

  // Trainer Hill. The ivory summit pavilion sits behind a separate arch
  // at the foot of the hill. Its folded enamel roof falls away to the
  // north, so the route's dead end at (33,104) stays in view.
  buildings?.push([31, 113]);
  function jewel(x, y, z, r, front = false) {
    const g = patch(x, z);
    const p = (u, v, h, c, l) => point(g, x + u * r, y + (front ? v : h) * r, z + (front ? h : -v) * r, c, l);
    const center = p(0, 0, 0.59, mint, 1.17);
    const ring = [
      [0, 1],
      [-0.82, 0.45],
      [-0.82, -0.45],
      [0, -1],
      [0.82, -0.45],
      [0.82, 0.45],
    ];
    for (const [s, h, c] of [
      [1, 0, teal],
      [0.938, 0.13, brass],
      [0.88, 0.16, cream],
      [0.77, 0.19, jade],
      [0.63, 0.32, 0x1cb397],
    ]) {
      const a = g.p.length / 3;
      for (const [u, v] of ring) p(u * s, v * s, h, c, 1 + 0.24 * u + 0.1 * v);
      if (a !== center + 1) belt(g, a, a - 6, 6);
      if (s === 0.63) for (let i = 0; i < 6; i++) g.i.push(center, a + i, a + ((i + 1) % 6));
    }
  }
  // Compress the uphill side of the pavilion into the crest of the hill.
  // Even the highest point on the roof is south of the camera ray to TM37.
  const hillX = 31,
    hillZ = 109.97;
  path(
    [
      [27, 117],
      [30, 115],
      [31, 114],
    ],
    1.08,
  );
  rock(31, 0, 109, 2.91, 1.41, 2.646, ruin, 14, 0.056);
  for (const [y, w, h, d, c, r] of [
    [0.49, 4.91, 1.06, 4.53, 0x434253, 0.4],
    [1.08, 4.93, 0.31, 4.62, 0x975844, 0.41],
    [1.26, 4.89, 0.24, 4.63, 0xcf8552, 0.41],
    [1.37, 4.82, 0.14, 4.61, 0xf1b17c, 0.42],
    [1.56, 4.59, 0.35, 4.22, ink, 0.36],
    [1.77, 4.62, 0.27, 4.26, cream, 0.37],
    [2.78, 4.32, 2.16, 3.91, teal, 0.33],
    [3.82, 4.62, 0.26, 4.17, ink, 0.39],
    [4.04, 4.7, 0.29, 4.32, cream, 0.39],
    [4.21, 4.62, 0.16, 4.26, jade, 0.39],
    [4.36, 4.44, 0.2, 4.03, cream, 0.41],
    [4.48, 4.04, 0.09, 3.64, 0x62c5b7, 0.42],
  ])
    trim(hillX, y * 0.91, hillZ, w, h * 0.91, d * 0.803, c, r);
  jewel(31, 4.126, hillZ, 1.389);
  for (const s of sides) {
    for (const [x, w] of [
      [0.66, 0.81],
      [1.52, 0.66],
    ]) {
      panel(31 + x * s, 2.56, 111.56, w, 1.76, 0.12, sky);
      for (let j = 0; j < 7; j++)
        panel(31 + x * s, 1.932 + j * 0.221, 111.64, w - 0.05, 0.039, 0.065, j % 2 ? teal : mint);
    }
    for (const dx of [0.32, 1.09, 1.98]) {
      trim(31 + dx * s, 2.55, 111.64, 0.173, 1.91, 0.34, cream);
      trim(31 + dx * s, 1.851, 111.65, 0.251, 0.19, 0.39, brass);
    }
    for (let i = 0; i < 5; i++) {
      const u = 31 + 2.167 * s,
        v = hillZ - 1.04 + 0.52 * i;
      trim(u, 2.55, v, 0.177, 1.78, 0.436, sky);
      trim(u, 2.55, v - 0.264, 0.214, 1.83, 0.084, cream);
    }
    for (let i = 0; i < 4; i++) {
      const u = 31 + s * (1.21 + i * 0.203);
      trim(u, 4.127, hillZ, 0.103, 0.105, 1.32, cream);
    }
    for (let i = 0; i < 3; i++)
      rod(
        [
          [31 + s * 0.25, 1.96 + 0.41 * i, 111.701],
          [31 + s * 0.99, 2.33 + 0.41 * i, 111.701],
        ],
        0.064,
        jade,
      );
  }
  panel(31, 2.59, 111.701, 0.46, 1.75, 0.25, ink);
  jewel(31, 3.62, 111.921, 0.739, true);
  trim(31, 0.849, 111.962, 3.46, 1.732, 1.193, 0x874733, 0.16);
  for (const s of sides) {
    rock(31 + s * 1.805, 0, 112.23, 1.062, 1.774, 1.191, ruin, 9, 0.053);
    stone(31 + s * 1.943, -0.03, 113, 0.634, 0.85, 0.513);
    tuft(31 + s * 1.03, 0.116, 113.093, 0.459);
    trim(31 + s * 1.12, 0.44, 112.975, 0.37, 0.907, 0.37, oak);
    trim(31 + s * 1.12, 0.912, 112.975, 0.457, 0.083, 0.453, brass);
    trim(31 + s * 1.12, 1.105, 112.976, 0.324, 0.361, 0.319, butter);
    trim(31 + s * 1.12, 1.326, 112.976, 0.469, 0.121, 0.483, teal);
    for (const side of sides) trim(31 + s * 1.12 + 0.156 * side, 1.109, 113.118, 0.036, 0.357, 0.055, bark);
    trim(31 + s * 0.731, 1, 112.68, 0.269, 2.07, 0.41, teal, 0.07);
    trim(31 + s * 0.73, 1.04, 112.89, 0.083, 1.57, 0.066, mint);
    trim(31 + s * 0.734, 0.19, 112.7, 0.37, 0.39, 0.55, ink);
    trim(31 + s * 0.734, 0.36, 112.7, 0.392, 0.066, 0.58, brass);
  }
  panel(31, 0.94, 112.56, 1.36, 1.948, 0.19, ink, 0.21);
  panel(31, 0.917, 112.68, 1.12, 1.84, 0.074, 0x162437);
  trim(31, 0.037, 113, 1.331, 0.084, 0.91, 0xaaa499);
  trim(31, 0.08, 112.845, 1.19, 0.066, 0.59, cream);
  trim(31, 1.96, 112.78, 1.89, 0.354, 0.72, teal, 0.13);
  trim(31, 2.13, 112.76, 1.96, 0.108, 0.77, cream, 0.126);
  jewel(31, 2.12, 113.167, 0.38, true);

  // Both houses use clay barrel tiles. Each run curls over the eave and
  // ends under a half-round ridge cap. The lake house has slate glazing,
  // a gold clapboard front and four flowers above the family door.
  function cottage(x, z, winstrate) {
    buildings?.push([x, z]);
    const w = winstrate ? 4.68 : 3.6,
      d = winstrate ? 2.667 : 1.667,
      center = x + (winstrate ? 0 : 0.5);
    const wall = z - 0.494,
      ridge = wall - d / 2,
      front = z + 0.084,
      eave = 2.27,
      peak = winstrate ? 3.68 : 3.39;
    const back = wall - d - 0.102;
    const plaster = winstrate ? 0xf3bc51 : 0xf0bd82;
    const edge = winstrate ? 0x38425a : 0x76323a;
    const shades = winstrate
      ? [0x55728b, 0x67859b, 0x7294a9, 0x506883]
      : [0xcd4437, 0xec6341, 0xea5040, 0xd63737];
    trim(center, 1.14, ridge, w, 2.34, d, plaster, 0.124);
    trim(center, 0.201, ridge, w + 0.08, 0.39, d + 0.075, bark, 0.118);
    trim(center, 0.393, ridge, w + 0.104, 0.09, d + 0.095, cedar, 0.081);
    for (let j = 0; j < 9; j++)
      trim(center, 0.541 + 0.187 * j, ridge, w + 0.035, 0.178, d + 0.032, plaster, 0.05);
    for (const s of sides) {
      const u = center + s * (w / 2 - 0.07);
      for (const v of [wall - 0.06, wall - d + 0.06]) {
        trim(u, 1.16, v, 0.205, 2.326, 0.202, oak);
        trim(u, 0.25, v, 0.255, 0.448, 0.239, 0x81504a);
        trim(u, 1.86, v, 0.251, 0.133, 0.279, cream);
      }
      panel(u + s * 0.086, 1.29, ridge, 0.099, 1.19, 1.13, bark);
      trim(u + s * 0.145, 1.29, ridge, 0.067, 1, 1, sky);
      trim(u + s * 0.188, 1.29, ridge, 0.064, 1.09, 0.064, cream);
      trim(u + s * 0.188, 1.38, ridge, 0.061, 0.054, 1.07, cream);
      const g = patch(u, ridge);
      const a = point(g, u, peak - 0.04, ridge, plaster);
      point(g, u, eave - 0.106, front, oak);
      point(g, u, eave - 0.106, back, oak);
      if (s > 0) g.i.push(a, a + 1, a + 2);
      else g.i.push(a, a + 2, a + 1);
      rod(
        [
          [u, eave, front],
          [u, peak, ridge],
          [u, eave, back],
        ],
        0.102,
        cream,
      );
    }
    trim(center, 2.197, (front + back) / 2, w + 0.593, 0.226, d + 0.685, bark, 0.085);
    trim(center, 2.298, (front + back) / 2, w + 0.671, 0.081, d + 0.745, cream);
    const pitch = front - ridge,
      span = w + 0.67,
      runs = winstrate ? 17 : 14,
      unit = span / runs;
    for (const s of sides) {
      const run = s === 1 ? pitch : ridge - back;
      const g = patch(center, ridge + s * run * 0.55);
      for (let i = 0; i < runs; i++) {
        const u = center - span * 0.5 + unit * (i + 0.5);
        for (let j = 0; j < 6; j++) {
          const color = choose(shades);
          for (let b = 0; b < 3; b++) {
            const t = (j + b * 0.5) / 6,
              v = ridge + s * run * t;
            const h = peak + (eave - peak) * t - 0.071 * sin(PI * t) + [0.021, 0.05, 0.075][b];
            for (let l = 0; l <= 4; l++) {
              const f = l / 4,
                rise = 0.048 * sin(f * PI);
              const k = point(
                g,
                u + unit * (f - 0.5),
                h + rise,
                v,
                color,
                0.71 + 0.22 * sin(f * PI) + b * 0.105,
              );
              if (l && b) {
                if (s > 0) quad(g, k - 6, k - 1, k, k - 5);
                else quad(g, k - 6, k - 5, k, k - 1);
              }
            }
          }
          const base = g.p.length / 3 - 5;
          for (let l = 0; l <= 4; l++) {
            const k = base + l;
            const a = point(g, g.p[k * 3], g.p[k * 3 + 1] - (j === 5 ? 0.193 : 0.065), g.p[k * 3 + 2], edge);
            if (l && s > 0) quad(g, k - 1, a - 1, a, k);
            if (l && s < 0) quad(g, k - 1, k, a, a - 1);
          }
        }
        if (s === 1)
          rod(
            [
              [u - unit * 0.51, peak + 0.064, ridge],
              [u + unit * 0.51, peak + 0.064, ridge],
            ],
            0.121,
            shades[i % 4],
            9,
          );
      }
      const u = center + (s * span) / 2;
      rod(
        [
          [u, eave + 0.044, front],
          [u, (peak + eave) * 0.5, ridge + 0.5 * pitch],
          [u, peak + 0.07, ridge],
          [u, (peak + eave) * 0.5, (ridge + back) / 2],
          [u, eave + 0.044, back],
        ],
        0.09,
        edge,
        8,
      );
    }
    const chimney = center + w * 0.344,
      flue = ridge + (winstrate ? -0.39 : 0.318);
    trim(chimney, peak - 0.085, flue, 0.544, 1.03, 0.562, 0xb65e46);
    for (let j = 0; j < 3; j++) trim(chimney, peak + j * 0.148, flue, 0.56, 0.042, 0.58, 0xffc980);
    trim(chimney, peak + 0.43, flue, 0.721, 0.137, 0.73, oak);
    trim(chimney, peak + 0.51, flue, 0.49, 0.043, 0.494, ink);
    for (const u of winstrate ? [x - 1.394, x + 1.394] : [x + 1.359]) {
      panel(u, 1.21, wall + 0.071, 1.128, 1.33, 0.137, bark, 0.311);
      panel(u, 1.217, wall + 0.143, 0.946, 1.165, 0.051, teal, 0.302);
      panel(u, 1.172, wall + 0.181, 0.823, 1.001, 0.052, sky, 0.223);
      panel(u, 0.994, wall + 0.213, 0.807, 0.608, 0.024, 0xffd790);
      arch(u, 1.425, wall + 0.231, 0.497, 0.411, 0.067, cream, 0.635);
      panel(u, 1.215, wall + 0.228, 0.052, 1.125, 0.062, cream);
      panel(u, 1.335, wall + 0.227, 0.894, 0.054, 0.068, cream);
      for (const s of sides) {
        panel(u + s * 0.571, 1.12, wall + 0.166, 0.168, 0.869, 0.128, edge);
        for (let j = 0; j < 6; j++)
          panel(u + s * 0.574, 0.819 + j * 0.116, wall + 0.23, 0.156, 0.068, 0.06, teal);
      }
      trim(u, 0.579, wall + 0.245, 1.23, 0.245, 0.337, oak);
      trim(u, 0.673, wall + 0.247, 1.265, 0.084, 0.386, cedar);
      for (let j = 0; j < 6; j++) {
        const a = u + (j - 2.5) * 0.179;
        tuft(a, 0.68, wall + 0.265, 0.193);
        bloom(a, 0.846 + jitter(0.034), wall + 0.306, 0.088, j % 2 ? coral : cream);
      }
    }
    panel(x, 0.996, wall + 0.127, 1.176, 2.021, 0.22, bark, 0.215);
    panel(x, 0.939, wall + 0.25, 0.968, 1.858, 0.061, winstrate ? wine : teal, 0.131);
    for (const dx of [-0.322, -0.161, 0, 0.161, 0.322])
      panel(x + dx, 0.653, wall + 0.286, 0.143, 0.968, 0.031, winstrate ? 0xc95345 : jade);
    panel(x, 1.438, wall + 0.296, 0.77, 0.594, 0.045, butter, 0.192);
    for (const u of [-0.225, 0, 0.225]) panel(x + u, 1.436, wall + 0.322, 0.041, 0.615, 0.064, oak);
    panel(x, 1.435, wall + 0.34, 0.769, 0.045, 0.044, oak);
    bead(x + 0.309, 0.838, wall + 0.369, 0.082, 0.082, 0.093, brass);
    trim(x, 0.05, z + 0.042, 1.378, 0.105, 0.778, 0xb57a59, 0.134);
    trim(x, 0.112, z - 0.05, 1.234, 0.066, 0.593, cream, 0.114);
    trim(x, 2.014, z - 0.086, 1.471, 0.164, 0.777, edge, 0.112);
    panel(x, 2.051, z + 0.314, 1.492, 0.093, 0.077, brass);
    if (winstrate)
      for (let j = 0; j < 4; j++)
        bloom(x + (j - 1.5) * 0.263, 2.129, z + 0.234, 0.107, [rose, butter, cream, coral][j]);
  }
  cottage(13, 113, true);
  cottage(26, 18, false);

  // The pond's shore is bent in plan at the outside corners. Water,
  // foam and the low bank all use this same deformation.
  const water = (x, z) => (wet(tile(x, z)) ? 1 : 0);
  const pondY = (x, z) => 0.028 + 0.006 * sin(3.1 * x + z * 5.9) * cos(x * 0.92 - z * 8.2);
  function shore(x, z) {
    const dx = weight(water, x + 0.47, z) - weight(water, x - 0.47, z);
    const dz = weight(water, x, z + 0.47) - weight(water, x, z - 0.47);
    return [
      x + dx * (0.062 + 0.077 * sin(z * 4 + x) + 0.121 * abs(dz)),
      z + dz * (0.075 + 0.064 * cos(x * 4 - z) + 0.121 * abs(dx)),
    ];
  }
  for (const [x, z] of [
    [5.23, 109.38],
    [8.75, 115.65],
    [9.47, 118.57],
    [6.02, 107.73],
    [11.77, 106.94],
  ]) {
    const g = patch(x, z);
    for (const [dx, dz, r] of [
      [0, 0, 0.248],
      [0.314, -0.193, 0.128],
      [-0.22, 0.299, 0.161],
    ]) {
      const k = point(g, x + dx, 0.049, z + dz, 0x226d55);
      for (let j = 0; j <= 12; j++) {
        const t = j * 0.477 + x;
        point(g, x + dx + r * cos(t), 0.061 + 0.009 * sin(3 * t), z + dz + r * sin(t), 0x99c859);
        if (j) g.i.push(k, k + j + 1, k + j);
      }
    }
    bloom(x, 0.112, z, 0.128, 0xffacb7);
  }
  for (const spot of [
    [4.61, 111],
    [8.91, 105.47],
    [6.17, 117.37],
    [10.48, 117.94],
    [9.52, 110.38],
  ]) {
    const [x, z] = lay.hug(...spot, 0.06);
    tuft(x, 0.05, z, 0.34);
    for (let j = 0; j < 5; j++) {
      const u = x + jitter(0.246),
        v = z + jitter(0.171),
        h = range(0.33, 0.67);
      rod(
        [
          [u, 0.022, v],
          [u + 0.063, h, v],
        ],
        0.014,
        0x80b046,
        4,
      );
      bead(u + 0.063, h, v, 0.033, 0.112, 0.033, 0x984f2e, 5);
    }
  }

  function fence(x, z, u, v, garden) {
    const count = round(hypot(u - x, v - z) * (garden ? 2.25 : 1.84));
    const rail = garden ? 0x8c674e : oak;
    for (const y of [0.19, 0.383])
      for (let i = 0; i < 3; i++) {
        const dx = (u - x) / 3,
          dz = (v - z) / 3;
        rod(
          [
            [x + dx * i, y, z + dz * i],
            [x + dx * (i + 1), y, z + dz * (i + 1)],
          ],
          0.054,
          rail,
        );
      }
    for (let i = 0; i <= count; i++) {
      const a = x + ((u - x) * i) / count,
        b = z + ((v - z) * i) / count,
        post = i === 0 || i === count;
      const r = post ? 0.109 : 0.071,
        h = post ? 0.711 : range(0.48, 0.585);
      const c = garden ? cream : 0xe6a358;
      trim(a, h / 2, b, 2 * r, h, 2 * r, c);
      trim(a, h - 0.058, b, 2.36 * r, 0.076, r * 2.36, post ? teal : cedar);
      rock(
        a,
        h - 0.022,
        b,
        r * 1.12,
        0.107,
        r * 1.12,
        [
          [0, 1, c],
          [0.59, 0.894, c],
          [1, 0.211, c],
        ],
        6,
        0,
      );
      bead(a, 0.365, b + r, 0.022, 0.022, 0.02, brass, 5);
    }
  }
  for (const x of [10, 17]) fence(x, 110, x, 114, true);
  fence(10.15, 114, 12.31, 114, true);
  fence(13.69, 114, 15.59, 114, true);
  fence(15.54, 110, 16.98, 110, true);
  fence(6, 137, 12, 137, false);
  fence(12, 137.3, 12, 139.4, false);
  fence(20, 137.33, 20, 139.41, false);
  fence(20, 137, 33.2, 137, false);
  // Low masonry courses across the two sets of steps above Mauville.
  for (const z of [122, 125])
    for (let j = 0; j < 4; j++) {
      const v = z - 0.37 + j * 0.25;
      trim(22, 0.017 - 0.009 * j, v, 3, 0.107, 0.254, j % 2 ? 0xdec4a4 : 0xe9d4ab, 0.039);
      for (const s of sides) trim(22 + 1.43 * s, 0.069 - 0.013 * j, v, 0.112, 0.128, 0.24, 0xb47451);
    }
  // Three muddy ruts in each of the two Mach Bike approaches. The ribs
  // are shallow so a rider or a player sliding down keeps sole contact.
  for (const [x, z] of [
    [29, 6],
    [17, 36],
  ]) {
    path(
      [
        [x, z - 0.33],
        [x, z + 1.41],
      ],
      0.66,
    );
    for (let i = 0; i < 10; i++) {
      const v = z - 0.397 + i * 0.2;
      trim(x, 0.022, v, 0.982, 0.057, 0.215, i % 2 ? 0xbb7850 : 0xc58352);
      for (const dx of [-0.29, 0, 0.29]) trim(x + dx, 0.043, v, 0.078, 0.029, 0.214, 0x96533c);
      if (i % 3 === 1)
        rod(
          [
            [x - 0.454, 0.069, v],
            [x, 0.063, v + 0.091],
            [x + 0.454, 0.068, v],
          ],
          0.032,
          0xf4c085,
          5,
        );
    }
  }
  aside([bins], () => {
    for (const [x, z, w] of [
      [14, 13, 7],
      [16, 16, 5],
      [18, 19, 4],
      [8, 23, 3],
      [14, 23, 5],
      [4, 26, 3],
      [10, 26, 3],
    ]) {
      const g = patch(x + w / 2, z);
      for (let j = 0; j <= w * 4; j++) {
        const u = x - 0.459 + ((w - 0.082) * j) / (w * 4),
          h = 0.9 + 0.1 * sin(u * 6 + z);
        for (const [v, y, c] of [
          [-0.396, 0.006, 0x90c147],
          [-0.136, 0.21, 0x99c940],
          [0.074, 0.251, 0xadd552],
          [0.16, 0.204, 0x714b32],
          [0.23, 0.144, 0xc98245],
          [0.315, 0.026, 0x693d3b],
          [0.393, 0.007, 0x76a041],
        ]) {
          const k = point(g, u, y * h, z + v + 0.054 * cos(u * 5 + z), c);
          if (j && v > -0.396) quad(g, k - 8, k - 7, k, k - 1);
        }
      }
      for (let j = 0; j < w; j++) tuft(x + j, 0.169, z - 0.056, 0.153);
    }
  });
  rod(
    [
      [20, 0.085, 13],
      [20.11, 0.142, 12.6],
      [20.06, 0.051, 11.74],
    ],
    0.126,
    oak,
  );
  // The berry trees use live growth models. Only the peat and its lip
  // persist after picking, with a narrow break between Oran and Razz.
  for (const x of [18.5, 22.5]) {
    trim(x, 0.012, 5, 2.61, 0.095, 0.931, 0x754032, 0.293);
    for (let j = 0; j < 77; j++)
      chip(
        x + jitter(1.191),
        0.052,
        5 + jitter(0.38),
        range(0.028, 0.068),
        choose([0x994b2c, 0x643327, 0xb36736]),
      );
  }
  // Preserve both faces of the Secret Power tree where the boy stands.
  tree(13.48, 18.476, 1.08);
  for (const x of [13, 14]) {
    rod(
      [
        [x, 0.009, 19, 0.261],
        [x, 0.801, 18.91, 0.26],
        [13.48, 1.58, 18.53, 0.387],
      ],
      0.27,
      bark,
      9,
    );
    arch(x, 0.516, 19.201, 0.156, 0.247, 0.043, 0xc87937, 0.173);
    panel(x, 0.388, 19.195, 0.247, 0.52, 0.049, 0x412732, 0.111);
  }
  const planted = [];
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      const t = tile(x, z);
      if (t === 4) {
        for (let j = 0; j < 19; j++)
          flower(x + jitter(0.396), z + jitter(0.39), choose([0xffbc28, 0xff9864, cream]));
        tuft(x - 0.231, 0, z + 0.087, 0.236);
      }
      if (!blocked(x, z) || (!grove(t) && t !== 0xe)) continue;
      const u = x + jitter(0.08),
        v = z + jitter(0.09);
      tuft(u, 0.01, v, range(0.3, 0.47));
      const thick = grove(tile(x - 1, z)) && grove(tile(x + 1, z)) && grove(tile(x, z - 1));
      if (planted.some(([a, b]) => hypot(a - u, b - v) < (thick ? 1.6 : 1.24))) continue;
      let size = thick ? range(0.81, 1.23) : range(0.53, 0.844);
      if (x === 24 && z >= 15 && z <= 20) size = min(size, 0.392);
      if (z >= 114 && z <= 116 && abs(x - 24) <= 2) size = min(size, z === 116 ? 0.273 : 0.48);
      tree(u, v, size);
      planted.push([u, v]);
    }
  for (const [x, z, r, c] of [
    [13, 7, 0.57, 0xffbc69],
    [16, 7, 0.77, cream],
    [25.3, 9, 0.87, 0xffb736],
    [28.39, 13.6, 1.21, coral],
    [30.07, 17.82, 0.75, cream],
    [15.5, 22, 0.56, 0xffb239],
    [5.35, 15.45, 0.98, cream],
    [4.12, 30.96, 0.67, coral],
    [6, 65.34, 0.711, cream],
    [14.83, 71.2, 0.664, coral],
    [9.6, 75.61, 0.603, cream],
    [9.1, 81.21, 0.53, 0xffcf51],
    [7, 85, 0.63, coral],
    [14.02, 88.77, 0.822, cream],
    [11.4, 91.57, 0.709, 0xffb736],
    [16.7, 108, 0.82, cream],
    [19.83, 108.3, 0.821, 0xffbb41],
    [22.96, 111, 0.66, cream],
    [15.76, 115, 0.74, coral],
    [18.55, 117.73, 0.516, cream],
    [25, 119.6, 0.92, 0xffbc50],
    [24.31, 130, 0.62, cream],
    [14.1, 135, 0.89, coral],
    [18.82, 137.23, 0.733, 0xffce39],
  ]) {
    for (let j = 0; j < 29; j++) {
      const u = x + jitter(r),
        v = z + jitter(r * 0.66);
      if (!blocked(round(u), round(v)) && !wet(tile(round(u), round(v))))
        flower(u, v, random() < 0.24 ? 0xffeda3 : c);
    }
  }

  // Handfuls of dark gravel catch in the lee of each sandstone shoulder.
  // Isolated blooms break up the deep banks without marking hidden items.
  for (const [x, z] of desertStone) {
    for (let i = 0; i < 19; i++) {
      const a = range(-PI, 0.12),
        u = x + cos(a) * range(0.78, 1.27),
        v = z + sin(a) * range(0.67, 1.22);
      chip(u, 0.039, v, range(0.032, 0.123), choose([0xd47a39, 0x9f4731, 0xffd175, 0xc17b4a]));
    }
    tuft(x + 0.674, 0.043, z - 0.575, 0.301, true);
  }
  for (const [x, z, s] of [
    [26, 36, 0.69],
    [33.71, 38, 0.84],
    [30.57, 43.2, 1.07],
    [11.16, 46, 0.81],
    [10.4, 50, 0.97],
    [32.68, 49.08, 0.73],
    [35.62, 58.19, 0.99],
    [14.74, 62.74, 0.88],
    [36.56, 61.85, 0.83],
    [20.32, 69.3, 0.87],
    [37.59, 75.22, 0.94],
    [20.36, 82.98, 0.65],
    [36.63, 85, 0.72],
    [27.84, 95.17, 0.69],
    [29.33, 99.49, 0.65],
  ]) {
    if (!blocked(round(x), round(z))) continue;
    pricklyPear(x, 0.034, z, s);
    for (let i = 0; i < 4; i++) {
      const u = x + jitter(0.23),
        v = z + range(0.19, 0.43);
      tuft(u, 0.025, v, range(0.14, 0.31), true);
      bloom(u, 0.18, v, 0.058, choose([rose, coral, butter]));
    }
  }
  // Ivy trails over moist faces near the pond and at the north orchard.
  // Start the runners just behind the crown of a south-facing exposure.
  for (let z = 0; z < 137; z++)
    for (let x = 1; x < width - 1; x++) {
      if (
        (z > 23 && z < 105) ||
        !mesa(x, z) ||
        blocked(x, z + 1) ||
        !mesa(x + 1, z) ||
        blocked(x + 1, z + 1) ||
        random() > 0.64 ||
        tile(x, z) === 0x1a0 ||
        (x >= 28 && z < 115 && z > 104)
      )
        continue;
      const h = crest(x, z);
      if (h < 0.81) continue;
      for (let i = 0; i < 5; i++) {
        const u = x + range(-0.033, 0.63),
          v = z + range(0.227, 0.365);
        const radius = range(0.127, 0.311);
        bead(u, h - 0.02, v, radius, radius * 0.75, radius * 0.86, choose([0x54853b, 0x78a046, 0x8db740]));
        tuft(u, h + 0.04, v, radius);
        if (random() < 0.33) bloom(u, h + 0.132, v + 0.092, 0.081, choose([coral, butter, cream]));
        const end = range(2, 7);
        for (let j = 1; j < end; j++) {
          const r = 0.101 - 0.008 * j;
          bead(
            u + 0.053 * sin(j * 3),
            h - 0.107 * j,
            v + 0.087 + 0.036 * j,
            r,
            r * 1.24,
            0.062,
            choose([0x468347, 0x68a045, 0x87ae36]),
            5,
          );
        }
      }
    }
  // Dense flower drifts inside the fence, with a clear centre for Victor.
  for (const s of sides)
    for (let i = 0; i < 22; i++) {
      const x = 13 + s * range(0.81, 2.27),
        z = 113.473 + jitter(0.225);
      tuft(x, 0.012, z, range(0.099, 0.219));
      flower(x, z, choose([0xfff0ad, 0xffc239, 0xfe7056, 0xff9a62]));
    }

  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.91, side: T.DoubleSide });
  for (const { p, c, i, ground } of bins.values()) {
    if (!i.length) continue;
    const geometry = new T.BufferGeometry();
    geometry.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    geometry.setAttribute("color", new T.Float32BufferAttribute(c, 3));
    geometry.setIndex(i);
    geometry.computeVertexNormals();
    const m = new T.Mesh(geometry, mat);
    if (ground) m.userData.fieldMaterial = 1;
    root.add(m);
  }
}
