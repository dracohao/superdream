// Route 121 — the orchard walk, Safari Zone lodge and Mt. Pyre landing.
export const name = "Route 121";

// Town stand-ins. Berry plots, Cut trees and item balls belong to the save.
export const actors = {
  1: 4, // Woman at the pier
  10: 1,
  11: 1, // Kate and Joy
  12: 3,
  13: 3,
  14: 3, // Departing Aqua grunts
  17: 7,
  18: 8,
  19: 4,
  20: 7, // Vanessa, Walter, Tammy, Jessica
  23: 3,
  24: 2,
  25: 4, // Cale, Myles, Pat
  26: 8,
  27: 7, // Marcel and Cristin
};

// Water, beach and banks are drawn by shoreline.mjs.
export const shore = {
  kind: "cliff",
  water: (map) => (x, z) => map.water(x, z) || (z > 12 && map.tile(x, z) >= 0x150 && map.tile(x, z) <= 0x16d),
};

export default function route121({ T, root, map, random, tree, path, sign, flower, buildings }, lay) {
  const { sin, cos, PI, abs, floor, ceil, min, max, sqrt, hypot, round } = Math;
  const { lerp, smoothstep } = T.MathUtils;
  const tau = PI * 2;
  const range = (a, b) => lerp(a, b, random());
  const jitter = (d) => range(-d, d);
  const pick = (a) => a[floor(random() * a.length)];
  const ink = 0x32293a,
    plum = 0x553442,
    bark = 0x683a31,
    walnut = 0x944632;
  const cedar = 0xbc6736,
    ochre = 0xe79848,
    amber = 0xffbc3d,
    straw = 0xffdf89;
  const cream = 0xfff0bd,
    ivory = 0xfff9de,
    tomato = 0xe3482e,
    rose = 0xff7680;
  const spruce = 0x184456,
    pine = 0x166257,
    jade = 0x208575,
    mint = 0x6bcbae;
  const greens = [0x327644, 0x488f39, 0x78ac32, 0x9bc844, 0xc7db54];
  const petals = [0xff835d, 0xffb23a, 0xffefa1, 0xffebb9, 0xff9594];
  const paints = new Map();
  function paint(c) {
    if (c.isColor) return c;
    if (!paints.has(c)) paints.set(c, new T.Color(c));
    return paints.get(c);
  }
  const mix = (a, b, t) => paint(a).clone().lerp(paint(b), t);

  // One indexed surface per visibility cell. Keep the grain, edge light and
  // contact shade in the vertices so these work in both field passes.
  const cells = new Map();
  function cell(x, z) {
    const k = floor((x + 0.5) / 5) + 64 * floor((z + 0.5) / 5);
    if (!cells.has(k)) cells.set(k, { p: [], c: [], i: [] });
    return cells.get(k);
  }
  function point(g, x, y, z, hue, f = 1) {
    const c = paint(hue);
    g.c.push(c.r * f, c.g * f, c.b * f);
    return g.p.push(x, y, z) / 3 - 1;
  }
  function quad(g, a, b, c, d) {
    g.i.push(a, b, c, a, c, d);
  }
  function join(g, a, b, n) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      quad(g, a + i, b + i, b + j, a + j);
    }
  }
  function cap(g, a, n, top) {
    for (let j = 1; j < n - 1; j++) g.i.push(a, a + j + (top ? 1 : 0), a + j + (top ? 0 : 1));
  }
  // Profiles are ordered from root to crown. The fluting follows each
  // contour upward, breaking into smaller lobes as it reaches the light.
  function mound(x, y, z, w, h, d, rows, n = 8, ripple = 0.08, lean = 0) {
    const g = cell(x, z),
      phase = 4.3 * x - 1.13 * z;
    let prev;
    for (const [v, r, hue, f = 1] of rows) {
      const start = g.p.length / 3;
      for (let j = 0; j < n; j++) {
        const a = (tau * j) / n + phase;
        const fold = sin(3 * a + phase + v) + 0.5 * cos(5 * a - phase - v);
        const k = r * (1 + ripple * fold);
        point(
          g,
          x + w * k * cos(a) + lean * v,
          y + h * (v + ripple * r * (0.42 * sin(a + phase) + 0.27 * fold)),
          z + d * k * sin(a),
          hue,
          f * (1 + 0.75 * ripple * fold),
        );
      }
      if (prev !== undefined) join(g, prev, start, n);
      else if (y > 0) cap(g, start, n, false);
      prev = start;
    }
    cap(g, prev, n, true);
  }
  function oval(x, y, z, w, h, d, c, n = 7) {
    mound(
      x,
      y - h,
      z,
      w,
      h * 2,
      d,
      [
        [0, 0.33, c, 0.52],
        [0.41, 1, c, 0.85],
        [0.8, 0.81, c],
        [1, 0.35, c, 1.16],
      ],
      n,
      0,
    );
  }
  function chip(x, y, z, w, h, d, c) {
    mound(
      x,
      y,
      z,
      w,
      h,
      d,
      [
        [0, 1, c, 0.61],
        [0.76, 0.9, c],
        [1, 0.58, c, 1.05],
      ],
      6,
      0.13,
    );
  }

  // Parallel transport a ring along a bent bough, rope or moulding.
  function sweep(nodes, radius, c, n = 7) {
    const mid = nodes[nodes.length >> 1],
      g = cell(mid[0], mid[2]);
    const p = nodes.map(([x, y, z]) => new T.Vector3(x, y, z));
    let u,
      start = g.p.length / 3;
    for (let i = 0; i < p.length; i++) {
      const t = p[min(p.length - 1, i + 1)]
        .clone()
        .sub(p[max(0, i - 1)])
        .normalize();
      if (!u) u = abs(t.y) < 0.95 ? new T.Vector3(0, 1, 0) : new T.Vector3(1, 0, 0);
      const v = u.clone().cross(t).normalize();
      u = t.clone().cross(v);
      const [x, y, z, r = radius, col = c] = nodes[i];
      for (let j = 0; j < n; j++) {
        const a = (tau * j) / n,
          q = cos(a),
          s = sin(a);
        const dy = q * u.y + s * v.y;
        point(
          g,
          x + r * (q * u.x + s * v.x),
          y + r * dy,
          z + r * (q * u.z + s * v.z),
          col,
          0.87 + 0.17 * dy + 0.07 * sin(a * 3),
        );
      }
      if (i) join(g, start + n * (i - 1), start + n * i, n);
    }
    cap(g, start, n, false);
    cap(g, start + n * (p.length - 1), n, true);
  }
  const rod = (a, b, r, c, n) => sweep([a, b], r, c, n);
  const disc = (x, y, z, r, d, c, n = 16) => rod([x, y, z - d / 2], [x, y, z + d / 2], r, c, n);

  // Bevels catch light along the edges of planks, posts and cut stone.
  function slab(x, y, z, w, h, d, c, bevel = 0.042, yaw = 0) {
    const g = cell(x, z),
      start = g.p.length / 3;
    const b = min(w * 0.22, d * 0.22, bevel),
      e = min(h * 0.26, b * 0.58);
    const ca = cos(yaw),
      sa = sin(yaw);
    for (const [v, s, l] of [
      [-h / 2, 0, 0.6],
      [h / 2 - e, 0, 0.88],
      [h / 2, e, 1.08],
    ]) {
      const a = w / 2 - s,
        k = d / 2 - s,
        t = b - 0.5 * s;
      for (const [u, j] of [
        [a, k - t],
        [a - t, k],
        [-a + t, k],
        [-a, k - t],
        [-a, -k + t],
        [-a + t, -k],
        [a - t, -k],
        [a, -k + t],
      ])
        point(g, x + u * ca - j * sa, y + v, z + j * ca + u * sa, c, l);
    }
    cap(g, start, 8, false);
    join(g, start, start + 8, 8);
    join(g, start + 8, start + 16, 8);
    cap(g, start + 16, 8, true);
  }

  // Folded leaf with a central ridge, warm tip and drooping outer margins.
  function leaf(x, y, z, a, l, rise, w, arch, c) {
    const g = cell(x, z),
      ca = cos(a),
      sa = sin(a);
    const p = (t, s, h, f) =>
      point(g, x + l * t * ca - w * s * sa, y + t * rise + h, z + l * t * sa + w * s * ca, c, f);
    const b = p(0, 0, 0, 0.35);
    for (const t of [0.37, 0.7]) {
      const k = t < 0.5 ? 0.94 : 0.76;
      p(t, -k, arch * 0.78, 0.68 + t * 0.24);
      p(t, 0, arch + 0.29 * w, 0.88 + t * 0.31);
      p(t, k, arch * 0.81, 0.6 + t * 0.34);
    }
    p(1, 0, 0, 1.22);
    g.i.push(b, b + 2, b + 1, b, b + 3, b + 2, b + 4, b + 5, b + 7, b + 5, b + 6, b + 7);
    quad(g, b + 1, b + 2, b + 5, b + 4);
    quad(g, b + 2, b + 3, b + 6, b + 5);
  }
  function rosette(x, y, z, s, n = 8) {
    const phase = tau * random();
    for (let i = 0; i < n; i++) {
      let t = i / n;
      leaf(
        x,
        y,
        z,
        phase + i * 2.4,
        s * range(0.77, 1.12) * (1 - 0.56 * t),
        s * (0.02 + 0.81 * t),
        s * range(0.13, 0.23),
        s * (0.33 - 0.21 * t),
        greens[min(4, floor(t * 4 + random()))],
      );
    }
  }
  function cushion(x, y, z, r, h, d, light = 0) {
    mound(
      x,
      y,
      z,
      r,
      h,
      d,
      [
        [0, 0.63, 0x16404a],
        [0.38, 1, greens[light], 0.75],
        [0.73, 0.84, greens[light + 1]],
        [1, 0.43, greens[light + 2]],
      ],
      9,
      0.13,
    );
  }
  function blossoms(x, z, w, d, n, c) {
    for (let i = 0; i < n; i++) {
      const a = tau * random(),
        r = sqrt(random());
      flower(x + w * r * cos(a), z + d * r * sin(a), random() < 0.23 ? cream : c);
    }
  }

  // Main vein of ochre through the west glade, then narrower desire lines.
  // Never paint over encounter grass. The four Aqua triggers span x=25.
  function walk(nodes, r, density = 3) {
    path(nodes, r);
    for (let i = 1; i < nodes.length; i++) {
      const [x, z] = nodes[i - 1],
        [u, v] = nodes[i],
        len = hypot(u - x, v - z);
      for (let j = 0; j < len * density; j++) {
        const t = random(),
          side = (random() < 0.5 ? -1 : 1) * r * range(0.55, 0.98);
        const cx = lerp(x, u, t) + (side * (v - z)) / len,
          cz = lerp(z, v, t) - (side * (u - x)) / len;
        for (let k = 0; k < 3; k++) {
          const px = cx + jitter(0.16),
            pz = cz + jitter(0.12);
          const tx = round(px),
            tz = round(pz);
          if (map.solid(tx, tz) || [13, 0x1c6, 0x1c7].includes(map.tile(tx, tz))) continue;
          const a = range(0.037, 0.137) * (1 - 0.2 * k);
          chip(
            px,
            -0.007,
            pz,
            a,
            0.014 + a * 0.131,
            a * range(0.43, 0.86),
            pick([0xd7965a, 0xe3ac67, 0xffd28a, 0xf3c17b, 0xf9dbac]),
          );
        }
      }
    }
  }
  walk(
    [
      [-0.5, 10.51],
      [2.6, 10.5],
      [4.65, 9.84],
      [6.2, 8.98],
      [9.8, 8.57],
      [11.68, 8.67],
    ],
    1.03,
    6,
  );
  walk(
    [
      [11.3, 8.68],
      [14.3, 7.36],
      [16.5, 6.8],
      [18.63, 6.92],
      [20.8, 7.45],
    ],
    0.55,
  );
  walk(
    [
      [17.65, 6.93],
      [18.36, 5.48],
      [21.63, 5.3],
    ],
    0.32,
  );
  walk(
    [
      [14.55, 3.07],
      [16.21, 3.14],
      [16.88, 3.02],
    ],
    0.38,
  );
  walk(
    [
      [27.4, 6.42],
      [29, 6.78],
      [30.48, 7.26],
      [30.52, 11.7],
      [30.39, 13.6],
    ],
    0.77,
  );
  walk(
    [
      [30.5, 7.38],
      [31.19, 5.17],
      [33.71, 5.06],
      [35.28, 6.32],
      [37.46, 6.49],
    ],
    0.46,
  );
  walk(
    [
      [37, 5.08],
      [37.47, 6.93],
      [37.5, 8.86],
      [38.46, 9.82],
      [41.27, 9.94],
      [42.56, 10.83],
      [42.54, 11.48],
    ],
    0.65,
  );
  walk(
    [
      [30.42, 12.41],
      [28.5, 12.15],
      [26.14, 12.03],
      [24.41, 13.35],
      [21.05, 14.12],
      [18.41, 14.1],
    ],
    0.35,
  );
  walk(
    [
      [30.55, 12.4],
      [34.18, 12.17],
      [37.45, 12.72],
    ],
    0.36,
  );
  walk(
    [
      [45.3, 12.67],
      [48.18, 13.4],
      [51.14, 12.82],
      [55.63, 13.42],
    ],
    0.44,
  );
  walk(
    [
      [52.9, 5.77],
      [51.33, 6.44],
      [51.65, 8.04],
      [54.93, 8.22],
      [54.93, 9.93],
    ],
    0.35,
  );
  walk(
    [
      [60.67, 5.68],
      [63.5, 5.58],
      [64.97, 5.23],
      [65.02, 3.26],
    ],
    0.34,
  );
  walk(
    [
      [63.54, 5.67],
      [63.49, 7.39],
      [63.02, 10.64],
      [64.28, 11.03],
      [68.44, 11.15],
      [71.45, 11.12],
      [73.75, 10.57],
      [75.51, 8.07],
      [77.7, 7.04],
      [79.6, 6.94],
    ],
    0.47,
  );
  walk(
    [
      [73.87, 10.55],
      [72.6, 12.72],
      [70.37, 13.63],
      [68.63, 13.64],
      [66.32, 13.06],
      [63.35, 13.13],
    ],
    0.34,
  );
  walk(
    [
      [59, 7.53],
      [59.22, 9.4],
      [59.9, 10.19],
    ],
    0.28,
  );
  walk(
    [
      [76.21, 7.86],
      [75.59, 5.41],
      [74.27, 5.19],
    ],
    0.31,
  );
  // Under the landing, reefs and western strips of wet sand.
  path(
    [
      [30.5, 13.98],
      [30.5, 18.28],
    ],
    1.83,
  );
  path(
    [
      [28.16, 14.06],
      [28.16, 18.09],
    ],
    0.76,
  );
  path(
    [
      [32.84, 14.04],
      [32.84, 18.09],
    ],
    0.76,
  );
  path(
    [
      [9, 16],
      [14, 16],
    ],
    0.65,
  );
  path(
    [
      [5, 18],
      [3, 19],
    ],
    0.57,
  );
  for (const [x, z] of [
    [15.5, 2],
    [65.5, 14],
  ]) {
    path(
      [
        [x - 1.56, z],
        [x + 1.56, z],
      ],
      0.57,
    );
    for (const side of [-1, 1]) {
      for (let i = 0; i < 8; i++)
        chip(
          x - 1.81 + i * 0.516,
          -0.025,
          z + side * (0.421 + jitter(0.029)),
          0.28,
          range(0.09, 0.14),
          0.086,
          pick([0x975039, 0xbf7c4b, 0xd78f5c]),
        );
      rosette(x + side * 2.03, 0, z + 0.21, 0.24);
    }
  }

  // Red tuff exposed between cool seams and a broken turf lip. Change the
  // thickness of each bed along the run, keeping the stair cuts open.
  function bluff(x, z, w, h, d, coast = false) {
    const rows = coast
      ? [
          [0, 0.94, 0x394253],
          [0.21, 1, 0x65516a],
          [0.29, 0.94, 0x8d6260],
          [0.56, 0.97, 0xaf6753],
          [0.61, 0.88, 0x814749],
          [0.76, 1, 0xcd8159],
          [0.87, 0.94, 0xe5ac6c],
          [0.96, 0.86, 0x7c9f39],
          [1, 0.61, 0xb7d65a],
        ]
      : [
          [0, 0.93, 0x513640],
          [0.26, 1, 0x92504a],
          [0.42, 0.96, 0xc77b55],
          [0.48, 0.87, 0x7f4645],
          [0.66, 0.98, 0xbd6952],
          [0.84, 0.97, 0xe19a63],
          [0.9, 0.89, 0xf3bd77],
          [0.96, 0.85, 0x729e3e],
          [1, 0.67, 0xb2ce47],
        ];
    const g = cell(x, z),
      n = 15,
      phase = x * 1.15 + z * 0.9;
    let last;
    for (const [t, r, c] of rows) {
      const b = g.p.length / 3;
      for (let i = 0; i < n; i++) {
        const a = ((i + 0.37) * tau) / n;
        const dx = Math.sign(cos(a)) * abs(cos(a)) ** (0.76 + 0.14 * cos(phase));
        const dz = Math.sign(sin(a)) * abs(sin(a)) ** (0.73 + 0.18 * sin(phase));
        const crease = 0.56 * sin(4 * a + phase) + 0.41 * sin(7 * a - phase + t);
        const k = r * (1 + 0.14 * crease + 0.069 * sin(3 * a - phase + 1.2 * t));
        const slope = 0.124 * dx * sin(phase) + 0.071 * crease + 0.046 * cos(3 * a - phase);
        const hue = t >= 0.95 ? mix(0x488042, c, 0.71 + 0.25 * cos(a * 3 + phase)) : c;
        point(
          g,
          x + w * (k * dx + 0.084 * t * sin(phase)),
          lerp(-0.14, h, t) + h * slope,
          z + d * (dz * k - 0.064 * t + 0.1 * dx * sin(phase)),
          hue,
          0.9 + 0.22 * crease + 0.094 * dx,
        );
      }
      if (last !== undefined) join(g, last, b, n);
      last = b;
    }
    const m = point(g, x, h * 1.07, z, 0xa8cc49);
    for (let i = 0; i < n; i++) g.i.push(m, last + ((i + 1) % n), last + i);
  }
  function drape(x, y, z, len) {
    const a = range(-0.24, 0.24),
      n = max(3, ceil(len * 6));
    const stem = [];
    for (let j = 0; j <= n; j++) {
      const t = j / n,
        v = x + t * a + 0.043 * sin(5 * t),
        u = z + 0.13 * sin(2.5 * t);
      stem.push([v, y - len * t, u]);
      if (j)
        leaf(
          v,
          y - len * t,
          u,
          j % 2 ? 0.7 : 2.44,
          0.13 * (1.36 - t * 0.6),
          -0.13,
          0.068,
          0.054,
          greens[1 + (j % 3)],
        );
    }
    sweep(stem, 0.016, 0x507733, 5);
  }
  function shelf(x1, z1, x2, z2, height, depth = 0.49, coast = false) {
    const dx = x2 - x1,
      dz = z2 - z1,
      len = hypot(dx, dz);
    const n = ceil(len / (coast ? 1.68 : 1.54));
    const stop = (i) => (i + (i > 0 && i < n ? 0.203 * sin(i * 4.28 + x1 - z1) : 0)) / n;
    for (let i = 0; i < n; i++) {
      const t = 0.5 * (stop(i) + stop(i + 1)),
        x = x1 + t * dx,
        z = z1 + t * dz;
      const a = len * (stop(i + 1) - stop(i)) * (i === 0 || i === n - 1 ? 0.553 : 0.67);
      const h = height * (0.93 + 0.19 * cos(0.87 * x + z) + jitter(0.14)),
        d = depth * range(0.93, 1.09);
      bluff(x, z, dx ? a : d, h, dx ? d : a, coast);
      // The turf breaks up into mats of sedum, tiny flower heads and
      // draping ferns rather than one crown per outcrop.
      const w = dx ? a : d,
        l = dx ? d : a;
      for (let k = 0; k < ceil(w * 4); k++) {
        const u = x + w * jitter(0.67),
          v = z + l * jitter(0.47),
          y = h * 0.837;
        const r = range(0.12, 0.32);
        if (random() < 0.52) {
          cushion(u, y, v, r * 1.27, 0.16 * h + 0.44 * r, r, 1);
          if ((i + k) % 3 === 1) {
            const col = pick(petals);
            for (let j = 0; j < 4; j++)
              oval(
                u + jitter(0.112),
                h * 0.99 + 0.36 * r + jitter(0.027),
                v + jitter(0.074),
                0.048,
                0.042,
                0.05,
                col,
                5,
              );
          }
        } else rosette(u, y, v, r + 0.063, 7);
      }
      if (dx && random() < 0.57) drape(x + jitter(0.23), h, z + d * 0.83, range(0.38, 0.77) * h);
      if (dx && random() < 0.87) {
        const u = x + jitter(0.46) * w;
        for (let k = 0; k < 4; k++) {
          const r = range(0.067, 0.175);
          chip(
            u + jitter(0.36),
            -0.048,
            z + d * 0.94,
            r,
            r * range(1.19, 2.04),
            r * 0.87,
            pick([0xca8e64, 0x9b5650, 0x8d5951]),
          );
        }
        if (a > 0.48)
          mound(
            u,
            -0.085,
            z + 0.683 * d,
            0.336,
            h * range(0.52, 1.04),
            0.251,
            [
              [0, 1, 0x673e48],
              [0.49, 0.9, 0xa75546],
              [0.76, 0.839, 0xc87250],
              [1, 0.56, 0xe1a46b],
            ],
            7,
            0.17,
          );
      }
    }
  }
  shelf(-0.5, 4.65, 5.49, 4.65, 1.01, 0.83);
  shelf(4.57, -0.8, 4.57, 4.5, 1.97, 0.89);
  shelf(-0.5, 2.9, 1.58, 2.9, 1.15);
  shelf(1.53, 2, 3.49, 2, 0.76);
  shelf(44.5, -0.76, 44.5, 5.58, 1.54, 0.89);
  shelf(40.55, 5, 44.5, 5, 0.73);
  bluff(45.01, 5.92, 0.49, 1.03, 0.54);
  shelf(41, 5.35, 41, 8.29, 0.79);
  shelf(44, 5.3, 44, 11.36, 0.8);
  shelf(35.91, 7.62, 35.91, 10.39, 0.85);
  shelf(38.5, 8, 41.4, 8, 0.64);
  shelf(36.56, 11, 41.49, 11, 0.85);
  shelf(24, 10.47, 29.48, 10.47, 0.51, 0.88);
  shelf(31.52, 10.44, 36.69, 10.44, 0.56, 0.89);
  arch(26.74, 10.53, 1.8, 1.62, 0.767, true);
  arch(34.1, 10.55, 1.668, 1.68, 0.754, true);
  shelf(20, 11.53, 25.46, 11.53, 1.23, 0.89);
  bluff(20.06, 11.29, 0.53, 1.04, 0.74);
  shelf(15.58, 12.5, 21.44, 12.5, 1.19, 0.91);
  shelf(16, 12.17, 16, 14.45, 0.91);
  shelf(26.52, 13, 29.5, 13, 0.66);
  shelf(31.52, 13, 34.46, 13, 0.55);
  shelf(-0.5, 14, 8.27, 14, 0.68);
  shelf(7.56, 14.54, 17.46, 14.54, 0.684, 0.92);
  arch(12.47, 14.61, 3.18, 2.34, 0.766, true);
  shelf(14.56, 16, 18.45, 16, 0.66);
  shelf(4.59, 16, 8.48, 16, 0.71);
  shelf(2.6, 17, 5.5, 17, 0.75);
  shelf(1.64, 18, 3.49, 18, 0.6);
  shelf(0.53, 19, 2.51, 19, 0.61);
  shelf(5.97, 17, 5.97, 19.4, 0.76);
  bluff(6.07, 17.04, 0.55, 0.76, 0.587, true);
  shelf(3.59, 19, 6.41, 19, 0.62);
  shelf(6.47, 17, 15.5, 17, 0.64, 0.49, true);
  shelf(17.49, 15, 23.44, 15, 0.68, 0.5, true);
  shelf(22.54, 14, 27.59, 14, 0.67, 0.5, true);
  shelf(33.6, 14, 39.42, 14, 0.62, 0.49, true);
  shelf(38.58, 15, 74.47, 15, 0.64, 0.5, true);
  shelf(74, 12.67, 74, 15.39, 0.69, 0.46, true);
  shelf(74.25, 13, 78.41, 13, 0.66, 0.5, true);
  shelf(77.51, 12, 79.47, 12, 0.76, 0.51, true);

  // Recessed, sealed niches. The lip around the dark red seam is raised
  // just clear of the stratum and the loose pieces nest against its foot.
  for (const [x, z] of [
    [18, 13],
    [40, 11],
  ]) {
    const y = z === 11 ? 0.32 : 0.47,
      r = z === 11 ? 0.36 : 0.48;
    oval(x, y, z + 0.442, r, y * 1.09, 0.16, 0x894143, 11);
    oval(x, y * 0.92, z + 0.495, r * 0.81, y * 0.93, 0.13, plum, 11);
    sweep(
      [
        [x - 0.16, 0.026, z + 0.606],
        [x + 0.045, y * 0.81, z + 0.63],
        [x - 0.064, y, z + 0.64],
        [x + 0.11, y * 1.64, z + 0.62, 0.016],
      ],
      0.041,
      ink,
    );
    for (let j = 0; j <= 8; j++) {
      const a = (j * PI) / 8;
      chip(
        x + r * cos(a),
        0.8 * y + 1.12 * y * sin(a) - 0.1,
        z + 0.51,
        0.155,
        0.21,
        0.15,
        pick([0xbd6653, 0xda794f, 0xde955c]),
      );
    }
    for (const s of [-1, 1]) rosette(x + r * s, 0, z + 0.58, 0.227);
  }

  // Shallow nosings and deeply coloured joints suggest the grade while
  // keeping the player's sole on the shared, level field plane.
  for (const [x, z, rows] of [
    [30.5, 10, 2],
    [30.5, 13, 1],
    [37.5, 8, 1],
    [42.5, 11, 1],
  ]) {
    const n = 4 * rows;
    path(
      [
        [x, z - 0.08],
        [x, z + rows - 0.93],
      ],
      1.13,
    );
    for (let j = 0; j < n; j++) {
      const v = z - 0.375 + j * 0.25,
        h = 0.043 + 0.052 * (1 - j / n);
      slab(x, h * 0.42, v, 1.92, h, 0.25, 0x965b42);
      slab(x, h - 0.018, v, 1.94, 0.04, 0.222, pick([0xf6c589, 0xe4aa72, 0xffd994]));
      slab(x, h + 0.003, v + 0.097, 1.88, 0.016, 0.036, cream);
    }
    for (const s of [-1, 1]) {
      const u = x + s * 0.974;
      for (let k = 0; k < rows * 2; k++)
        slab(u, 0.108, z - 0.25 + k * 0.5, 0.17, 0.27 - (0.053 * k) / rows, 0.481, 0xca7850);
      for (const v of [z - 0.43, z + rows - 0.57]) {
        slab(u, 0.17, v, 0.218, 0.36, 0.211, walnut);
        slab(u, 0.36, v, 0.237, 0.088, 0.24, straw);
        rosette(u - s * 0.02, 0.005, v + 0.12, 0.18, 6);
      }
    }
  }

  // A succession of wind-cut windows in the high orchard rim. Sweep the
  // actual underside of the span, keeping the opening through the rock.
  function arch(x, z, w, h, d, low = false) {
    const g = cell(x, z),
      n = 22;
    const profile = [
      [-0.98, 0, 0x5b4353],
      [-1, 0.58, 0x995457],
      [-0.87, 0.9, 0xce8455],
      [-0.66, 1, 0x79a43b],
      [0.53, 1, 0xaac543],
      [0.86, 0.91, 0x598431],
      [1, 0.83, 0xf0b471],
      [0.92, 0.56, 0xc67856],
      [1, 0.49, 0x8c4750],
      [0.97, 0.34, 0xb4624e],
      [0.8, 0.13, 0x774050],
      [0.54, 0, 0x4a3444],
    ];
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        a = PI * t,
        k = g.p.length / 3;
      const top = h * (0.59 + 0.42 * sin(a) + 0.033 * sin(5 * a) + 0.015 * cos(a * 16));
      const y = h * (0.86 * sin(a) ** 0.72 - 0.17 + 0.023 * cos(7 * a));
      for (const [side, f, c] of profile) {
        const u = x - w * cos(a) * (1 + 0.29 * f);
        point(
          g,
          u,
          lerp(y, top, f),
          z + d * (side * (1 + jitter(0.079)) + 0.24 * sin(5 * a)),
          c,
          range(0.83, 1.09),
        );
      }
      if (i) join(g, k, k - profile.length, profile.length);
    }
    for (const s of [-1, 1]) bluff(x + w * s, z, w * 0.46, h * 0.76, d * 1.09);
    const nClumps = low ? 8 : 11;
    for (let j = 0; j < nClumps; j++) {
      const a = ((j + 0.5) * PI) / nClumps,
        u = x - 1.19 * w * cos(a);
      const y = h * (0.56 + 0.42 * sin(a) + 0.033 * sin(5 * a));
      const edge = z + d * (0.89 + 0.22 * sin(5 * a));
      if (low) {
        cushion(u, y - 0.135, z + 0.113, w * range(0.132, 0.26), range(0.21, 0.4), 0.42, j % 2);
        rosette(u, y * 0.958, z + 0.18, 0.33);
        if (j % 3) drape(u, y - 0.13, edge, range(0.33, 0.74));
      } else {
        cushion(u, y - 0.27, z + 0.16, range(0.56, 1.13), range(0.55, 1.27), 0.76, j % 2);
        if (j % 3) drape(u, y - 0.21, edge, range(0.48, 1.6));
      }
    }
  }
  for (let x = -3; x < 85; x += range(3.8, 5.6)) {
    const h = range(4.4, 8.9);
    mound(
      x,
      -0.51,
      -10 + jitter(1.6),
      range(4.3, 6.6),
      h,
      4.9,
      [
        [0, 1, 0x235761],
        [0.41, 0.88, 0x34796b],
        [0.68, 0.73, 0x57986e],
        [0.88, 0.5, 0x78b662],
        [1, 0.21, 0xa4c968],
      ],
      13,
      0.124,
      range(-1.9, 1.9),
    );
  }
  for (const [x, z, w, h] of [
    [3, -2.64, 3.3, 4.5],
    [15, -1.72, 3.82, 4.61],
    [29.5, -1.34, 3.3, 3.67],
    [47, -1.51, 3.3, 4.24],
    [59.5, -1.53, 4.5, 4.12],
    [75, -3, 4.5, 5.49],
  ])
    arch(x, z, w, h, 1.26);
  for (let x = 1; x < 80; x += range(2.8, 4.2)) tree(x, -5.48 + jitter(1.43), range(1.12, 1.68));

  // Low espalier fruit trees occupy the same solid footprint as the wild
  // canopy. The short ones behind trainers stay below their sight lines.
  function fruitTree(x, z, s, hue) {
    const trunk = [
      [x, -0.04, z, 0.23 * s, bark],
      [x + 0.05 * s, 0.39 * s, z, 0.142 * s, walnut],
      [x - 0.07 * s, 0.78 * s, z - 0.02, 0.13 * s, cedar],
      [x + 0.08 * s, 1.48 * s, z, 0.055 * s, walnut],
    ];
    sweep(trunk, 0.12, bark, 9);
    for (let j = 0; j < 5; j++) {
      const a = j * 2.4,
        dx = s * cos(a),
        dz = s * sin(a);
      rod([x, 0.26 * s, z, 0.124 * s], [x + dx * 0.51, -0.038, z + dz * 0.43, 0.043 * s], 0.1, bark);
      const u = x + dx * 0.57,
        v = z + dz * 0.49,
        y = s * (0.88 + 0.087 * j);
      sweep(
        [trunk[1], [x + 0.34 * dx, y - 0.24 * s, z + 0.27 * dz, 0.086 * s], [u, y + 0.26 * s, v, 0.04 * s]],
        0.09,
        walnut,
      );
      cushion(u, y - 0.15 * s, v, 0.63 * s, 0.86 * s, 0.53 * s, j % 2);
      for (let i = 0; i < 8; i++) {
        const b = a + range(-1.45, 1.45),
          k = i % 2;
        const X = u + s * 0.39 * cos(b),
          Z = v + s * 0.34 * sin(b);
        const Y = y + s * (0.23 + k * 0.24 + jitter(0.093));
        leaf(X, Y, Z, b, 0.34 * s, s * (0.1 * k - 0.157), 0.1 * s, 0.105 * s, pick(greens.slice(1)));
        if (i % 3 === 0 && i < 6) {
          const r = range(0.088, 0.139) * s;
          const fx = X + 0.114 * s * cos(b),
            fz = Z + 0.123 * s * sin(b);
          rod([fx, Y + 0.07 * s, fz], [fx, Y - 0.168 * s, fz], 0.015 * s, bark, 5);
          oval(fx, Y - 0.183 * s, fz, r, r * 1.08, r, hue);
          leaf(fx, Y - 0.086 * s, fz, b + 0.91, r * 1.47, 0.04 * s, r * 0.49, 0.037 * s, greens[3]);
        }
      }
    }
    cushion(x - 0.08 * s, 1.14 * s, z - 0.08, 0.94 * s, 0.94 * s, 0.81 * s, 1);
    for (let i = 0; i < 9; i++) {
      const a = (tau * i) / 9;
      rosette(x + 0.62 * s * cos(a), s * 1.72, z + 0.53 * s * sin(a), 0.26 * s, 5);
    }
    rosette(x - 0.23 * s, 0, z + 0.14 * s, 0.46 * s);
  }
  for (const [x, z, s, c] of [
    [2.92, 1.09, 0.84, amber],
    [7.03, 4.36, 1.12, tomato],
    [10.81, 4.47, 1.17, ochre],
    [12.59, 4.37, 0.81, rose],
    [18.96, 2.28, 0.96, amber],
    [23.46, 2.69, 1.09, rose],
    [28.48, 0.47, 0.98, tomato],
    [33.26, 0.69, 1.06, ochre],
    [49.68, 0.38, 1.12, amber],
    [54.75, 2.48, 0.96, tomato],
    [56.55, 2.37, 0.89, ochre],
    [61.82, 0.43, 1.04, rose],
    [66, 0.4, 1.18, tomato],
    [69.58, 2.49, 1.18, amber],
    [74.42, 2.52, 1.26, rose],
    [78.67, 2.78, 1.09, tomato],
    [8.53, 12.79, 0.65, amber],
    [12.83, 12.86, 0.61, tomato],
    [15.07, 12.89, 0.61, ochre],
    [33.72, 8.89, 0.63, amber],
    [76.95, 11.65, 0.63, rose],
  ])
    fruitTree(x, z, s, c);

  for (const [x, z, s] of [
    [0.63, 1.17, 1.03],
    [6.71, 0.91, 1.34],
    [9.06, 2.98, 1.13],
    [11.41, 1.22, 1.32],
    [18.86, 0.25, 0.95],
    [21.37, 1.75, 1.47],
    [24.94, 0.85, 1.21],
    [32.14, -0.26, 0.93],
    [40.24, -0.23, 0.86],
    [51.35, -0.51, 0.94],
    [55.35, 0.25, 1.22],
    [63.59, 0.16, 1.09],
    [69, 0.16, 1.47],
    [71.99, 1.51, 1.21],
    [75.21, 0.24, 1.37],
    [77.4, 1.34, 1.04],
    [79.55, 0.17, 1.18],
    [0.6, 17.69, 0.49],
    [3.47, 15.84, 0.46],
    [10.73, 13.11, 0.51],
    [32.47, 7.13, 0.54],
    [35.04, 8.79, 0.54],
    [78.87, 10.54, 0.56],
  ])
    tree(x, z, s);

  // Double secret-base tree. The carved recesses sit exactly one tile
  // apart, and the tile immediately north of each trunk remains open.
  for (const s of [-1, 1]) {
    const x = 42.5 + s * 0.5;
    sweep(
      [
        [x, -0.11, 7, 0.464, bark],
        [x, 0.38, 7, 0.378, walnut],
        [x - 0.2 * s, 0.65, 7, 0.28, cedar],
        [x + 0.12 * s, 0.82, 7, 0.18, bark],
        [x + 0.62 * s, 1.02, 6.9, 0.061],
      ],
      0.11,
      bark,
      10,
    );
    for (let i = 0; i < 4; i++) {
      const a = 0.23 + i * 0.88;
      sweep(
        [
          [x, 0.49, 7, 0.108],
          [x + 0.29 * cos(a), 0.16, 7 + 0.3 * sin(a), 0.12],
          [x + 0.57 * cos(a), 0.002, 7 + 0.53 * sin(a), 0.043],
        ],
        0.09,
        bark,
      );
    }
    oval(x, 0.45, 7.33, 0.242, 0.307, 0.089, cedar);
    oval(x, 0.444, 7.361, 0.196, 0.267, 0.081, ink);
    for (let j = 0; j < 2; j++) {
      const u = x + j * 0.54 * s;
      cushion(u, 0.75 - j * 0.08, 6.99, 0.718, 0.55, 0.51, j);
      drape(u + 0.29 * s, 1.14 - j * 0.21, 7.39, 0.59);
      rosette(u, 1.08 - j * 0.09, 7.18, 0.31);
    }
    rosette(x + s * 0.31, 0.02, 7.3, 0.31);
  }
  cushion(42.5, 0.82, 7.04, 0.92, 0.55, 0.53, 1);
  rosette(42.5, 1.31, 7.13, 0.28);

  // Split rails run down the middle of the solid fence tiles. End posts
  // sit inside each end tile, leaving full one-tile breaks for Cut.
  function fence(x, z, u, v) {
    const len = hypot(u - x, v - z),
      dx = (u - x) / len,
      dz = (v - z) / len;
    const count = ceil(len / 1.56);
    const p = (t, y, offset = 0) => [x + dx * t - dz * offset, y, z + dz * t + dx * offset];
    const low = (z === 11 && v === 11) || (z === 9 && v === 9) || (z === 7 && v === 7);
    const h = low ? 0.46 : 0.64;
    for (let i = 0; i <= count; i++) {
      const a = (i * len) / count,
        b = ((i + 1) * len) / count;
      const [X, , Z] = p(a, 0);
      const end = !i || i === count;
      slab(X, h * 0.44, Z, 0.135, h * 1.15, 0.135, 0x427078);
      slab(X, h, Z, 0.181, 0.073, 0.181, spruce);
      slab(X, h + 0.06, Z, 0.157, 0.068, 0.157, end ? amber : 0x9ecfc0);
      if (end) {
        slab(X, 0.074, Z, 0.219, 0.16, 0.219, 0x776663);
        rosette(X + 0.096, 0, Z + 0.115, 0.248);
      }
      if (i === count) break;
      for (const t of [0.39, 0.85]) rod(p(a, h * t), p(b, h * t), 0.051, t > 0.8 ? 0x78b6bb : 0x356079);
      for (let j = 1; j < 5; j++) {
        const t = lerp(a, b, j / 5);
        rod(p(t, 0.065), p(t, h * 0.94), 0.036, j % 2 ? 0x509399 : 0x42647d, 5);
      }
      if (i % 3 === 1) {
        for (const s of [-1, 1])
          rod(p((a + b) / 2, 0.12, 0.047), p(s === 1 ? a : b, h * 0.85, 0.047), 0.027, 0xd9b37b, 5);
      }
      const r = random();
      if (r < 0.58) {
        const [x0, , z0] = p(lerp(a, b, 0.53), 0, 0.119);
        const k = h * range(0.51, 0.97);
        cushion(x0, -0.025, z0, dx ? 0.54 : 0.24, k, dz ? 0.54 : 0.24, 1);
        for (let j = 0; j < 5; j++) {
          const [fx, , fz] = p(lerp(a, b, range(0.35, 0.71)), 0, 0.21 + jitter(0.09));
          leaf(fx, k * 0.63, fz, random() * tau, 0.196, range(0.08, 0.18), 0.072, 0.082, greens[2 + (j % 3)]);
          if (j % 2) oval(fx, k * 0.84, fz, 0.075, 0.065, 0.073, pick(petals), 6);
        }
      } else if (r < 0.82) blossoms(X + 0.18, Z + 0.176, 0.21, 0.22, 6, pick(petals));
    }
  }
  for (const [a, z, b] of [
    [17, 4, 34],
    [40, 4, 43],
    [46, 4, 64],
    [66, 4, 79],
    [17, 9, 29],
    [45, 7, 50],
    [53, 7, 56],
    [59, 7, 61],
    [64, 7, 73],
    [48, 9, 53],
    [55, 9, 56],
    [45, 11, 56],
    [62, 12, 71],
    [59, 14, 61],
  ])
    fence(a - 0.27, z, b + 0.27, z);
  for (const [x, a, b] of [
    [26, -0.45, 4],
    [43, -0.45, 4],
    [73, 4, 9.27],
    [56, 7, 9],
    [56, 9, 11],
    [61, 7, 14],
    [64, 7, 9.27],
  ])
    fence(x, a, x, b);

  for (let z = 0; z < map.height; z++)
    for (let x = 0; x < map.width; x++) {
      const t = map.tile(x, z);
      if (t === 4) {
        const c = pick(petals);
        blossoms(x, z, 0.39, 0.29, 12, c);
        rosette(x + jitter(0.18), 0, z - 0.05, 0.247, 6);
      }
      // The south row of the west grass uses tree-overhang metatiles.
      if (t === 0x1c6 || t === 0x1c7)
        for (let j = 0; j < 19; j++) rosette(x + jitter(0.466), 0, z + jitter(0.445), range(0.24, 0.47), 6);
      if ((t >= 0x1d4 && t <= 0x1e7) || t === 0xc6) {
        if (map.solid(x, z + 1) && z < 1 && x % 2) {
          cushion(x, -0.08, z, 0.78, 0.61, 0.65, 0);
          continue;
        }
        const u = x + jitter(0.126),
          v = z + jitter(0.136),
          k = z > 5 ? 0.49 : 0.76;
        cushion(u, -0.041, v, range(0.5, 0.78), k * range(0.78, 1.33), range(0.46, 0.69), x % 2);
        rosette(u - 0.23, 0.04, v + 0.33, range(0.29, 0.47));
        if (random() < 0.58) blossoms(u, v + 0.49, 0.49, 0.21, 8, pick(petals));
      }
    }
  for (const [x, z, w, d, c] of [
    [1.9, 6.69, 1.94, 0.36, 0xff9f6f],
    [6.74, 7.27, 0.93, 0.32, cream],
    [9.35, 6.05, 1.81, 0.47, amber],
    [6.22, 11.6, 1.23, 0.42, rose],
    [11.81, 7.07, 0.51, 0.23, amber],
    [19.44, 8.39, 1.15, 0.32, 0xff8a56],
    [17.46, 5.42, 0.44, 0.52, cream],
    [29.32, 5.06, 1.19, 0.29, rose],
    [36.3, 6.97, 0.47, 0.26, amber],
    [40.33, 6.77, 0.23, 0.53, cream],
    [48.75, 6.55, 1.23, 0.24, amber],
    [51.37, 14.27, 1.8, 0.31, rose],
    [71.39, 14.18, 1.6, 0.31, 0xff9c54],
    [78.76, 5.27, 0.78, 0.48, rose],
  ])
    blossoms(x, z, w, d, ceil(32 * w * d + 7), c);

  // Safari lodge. Deep lap joints between the courses of fired green
  // ceramic, with rising corners and a gilded ridge on the lantern roof.
  function hip(x, y, z, w, h, d, tiers) {
    const g = cell(x, z),
      side = tiers > 3 ? 14 : 7,
      n = 4 * side;
    function rim(t, extra, c, shade) {
      const start = g.p.length / 3;
      const a = w * (1 - 0.761 * t + extra),
        b = d * (1 - 0.832 * t + extra);
      for (let i = 0; i < n; i++) {
        const s = floor(i / side),
          k = (i % side) / side,
          q = k * 2 - 1;
        const X = [1, -q, -1, q][s],
          Z = [q, 1, -q, -1][s];
        const e = 0.16 * (1 - t) * abs(q) ** 4;
        // Blue-green glaze pools toward the hips. A warmer wash catches
        // the broad middle of the lower courses on each roof face.
        const wash = 0.5 + 0.31 * cos(q * 4 + t * 3 + s) + 0.19 * sin(i * 1.7 + t * 5);
        const glaze = t < 0 ? c : mix(mix(c, 0x8cd680, 0.19 * wash * (1 - t)), spruce, 0.52 * q * q);
        point(
          g,
          x + X * a,
          y + h * (0.72 * t + 0.28 * t * t + e),
          z + Z * b,
          glaze,
          shade * (1 + 0.085 * sin(i * 9) + 0.038 * cos(i * 7)),
        );
      }
      return start;
    }
    function closeRim(start, top) {
      const center = point(g, x, y + (top ? h : 0), z, top ? jade : walnut);
      for (let i = 0; i < n; i++) {
        const a = start + i,
          b = start + ((i + 1) % n);
        if (top) g.i.push(center, b, a);
        else g.i.push(center, a, b);
      }
    }
    let prev = rim(-0.118, -0.036, walnut, 0.7);
    closeRim(prev, false);
    for (let i = 0; i < tiers; i++) {
      const t = i / tiers,
        k = (i + 1) / tiers;
      const rows = [
        [t - 0.062, 0.013, i ? spruce : cedar, 0.94],
        [t - 0.027, 0.024, i ? jade : straw, 1.11],
        [t, 0.021, i ? 0x4cb890 : 0x64c6a0, 1.04],
        [k, -0.005, 0x17696c, 0.91],
      ];
      for (const row of rows) {
        const b = rim(...row);
        join(g, prev, b, n);
        prev = b;
      }
    }
    closeRim(prev, true);
    for (const u of [-1, 1])
      for (const v of [-1, 1]) {
        const control = [];
        for (let i = 0; i <= 6; i++) {
          const t = i / 6;
          control.push([
            x + u * w * (1 - 0.761 * t),
            y + h * (0.72 * t + 0.28 * t * t + 0.16 * (1 - t)),
            z + v * d * (1 - 0.832 * t),
          ]);
        }
        sweep(control, 0.046 * w, 0x27736b, 9);
        oval(...control[0], 0.061 * w, 0.061 * w, 0.061 * w, amber);
        if (tiers <= 3) continue;
        // A raised slip of ochre runs up each dark roll. At the eave it
        // turns back into a curled leaf, with a smaller fold on either side.
        sweep(
          control.map(([a, b, c], i) => [a, b + 0.117, c, i === 6 ? 0.016 : 0.032]),
          0.032,
          straw,
          6,
        );
        if (v < 0) continue;
        const [a, b, c] = control[0];
        for (const side of [-1, 0, 1]) {
          const fold = [];
          for (let j = 0; j <= 8; j++) {
            const t = j / 8,
              fan = side * 0.24 * sin(1.8 * t);
            const reach = 0.31 * sin(3.38 * t) - 0.13 * abs(side) * t;
            const rise = (0.62 - 0.23 * abs(side)) * t * t + 0.056 * t;
            fold.push([
              a + u * (reach + fan),
              b + rise,
              c + v * (reach - fan),
              (side ? 0.083 : 0.129) * (1 - 0.91 * t * t),
              mix(side ? pine : ochre, side ? mint : straw, t),
            ]);
          }
          sweep(fold, 0.1, amber, 7);
        }
      }
    slab(x, y + h, z, 0.53 * w, 0.16 * h, 0.394 * d, 0x185463, 0.13);
    rod([x - 0.29 * w, y + 1.078 * h, z], [x + 0.29 * w, y + 1.078 * h, z], 0.081 * h, ochre, 10);
  }
  function paw(x, y, z, s) {
    oval(x, y - 0.071 * s, z, 0.153 * s, 0.102 * s, 0.042 * s, cream, 9);
    for (const i of [-1.5, -0.5, 0.5, 1.5]) {
      const t = 1 - abs(i) * 0.65;
      oval(x + i * 0.115 * s, y + (0.039 + 0.128 * t) * s, z, 0.049 * s, 0.065 * s, 0.033 * s, straw);
    }
  }
  function lantern(x, y, z, s) {
    for (const [v, r, c] of [
      [0, 0.14, spruce],
      [0.29, 0.156, spruce],
      [0.335, 0.12, ochre],
    ])
      slab(x, y + v * s, z, r * 2 * s, 0.054 * s, r * 2 * s, c);
    oval(x, y + 0.15 * s, z, 0.106 * s, 0.181 * s, 0.106 * s, 0xffdd7d, 9);
    for (const dx of [-1, 1])
      for (const dz of [-1, 1])
        rod(
          [x + 0.093 * dx * s, y, z + 0.093 * dz * s],
          [x + 0.106 * dx * s, y + 0.29 * s, z + 0.106 * dz * s],
          0.015 * s,
          bark,
          5,
        );
    oval(x, y + 0.392 * s, z, 0.052 * s, 0.076 * s, 0.052 * s, amber);
  }
  function lodge(x, z) {
    buildings?.push([x, z]);
    const bay = (u, y, v, w, h, d, c, b) => slab(x + u, y, z + v, w, h, d, c, b);
    const bar = (u, y, v, r, c) => disc(x + u, y, z + v, r, 0.074, c, 28);
    bay(0, 1.08, -2.46, 4.76, 2.2, 5.1, 0xffdf9c, 0.19);
    bay(0, 0.18, -2.46, 4.83, 0.41, 5.23, 0x904937, 0.14);
    bay(0, 0.43, -2.46, 4.82, 0.093, 5.24, ochre);
    bay(0, 1.89, -2.4, 4.88, 0.32, 5.3, walnut, 0.1);
    bay(0, 2.08, -2.4, 5.05, 0.158, 5.47, straw, 0.08);
    bay(0, 0.01, 0.4, 1.79, 0.081, 0.77, 0xb8724b);
    bay(0, 0.046, 0.371, 1.61, 0.071, 0.634, 0xffdb9c);
    for (let j = 0; j < 3; j++) bay(0, 0.089, 0.53 + 0.044 * j, 1.31, 0.014, 0.021, cedar);
    for (const [w, v, c] of [
      [0.82, 0.18, cedar],
      [0.727, 0.236, cream],
      [0.642, 0.289, ink],
    ]) {
      bay(0, 0.67, v, w * 2, 1.36, 0.081, c);
      bar(0, 1.318, v, w, c);
    }
    bar(0, 1.292, 0.316, 0.545, 0xf4ac4d);
    for (let i = 0; i <= 6; i++) {
      const a = (i * PI) / 6;
      rod([x, 1.3, z + 0.366], [x + 0.568 * cos(a), 1.3 + 0.568 * sin(a), z + 0.366], 0.025, walnut);
    }
    for (const s of [-1, 1]) {
      bay(0.283 * s, 0.72, 0.331, 0.533, 1.34, 0.061, pine);
      bay(0.283 * s, 0.982, 0.37, 0.405, 0.62, 0.028, 0x83d3cd);
      bay(0.283 * s, 1.15, 0.395, 0.399, 0.244, 0.024, 0xc0edda);
      bay(0.283 * s, 0.98, 0.417, 0.434, 0.048, 0.047, cream);
      bay(0.283 * s, 0.41, 0.38, 0.412, 0.329, 0.044, spruce);
      bay(0.283 * s, 0.41, 0.401, 0.322, 0.237, 0.035, jade);
      bay(0.086 * s, 0.734, 0.45, 0.045, 0.236, 0.065, amber);
      for (const u of [0.94, 2.21]) {
        bay(u * s, 1.02, 0.141, 0.19, 2.03, 0.26, walnut);
        bay(u * s, 1.07, 0.275, 0.068, 1.92, 0.025, ochre);
        bay(u * s, 0.258, 0.15, 0.305, 0.51, 0.31, bark);
        bay(u * s, 0.514, 0.15, 0.326, 0.066, 0.351, straw);
        bay(u * s, 1.806, 0.188, 0.277, 0.158, 0.34, ochre);
      }
      const U = 1.565 * s;
      bay(U, 1.19, 0.126, 0.94, 1.05, 0.136, bark, 0.052);
      bay(U, 1.18, 0.207, 0.8, 0.923, 0.066, 0x428598);
      for (let j = 0; j < 3; j++)
        bay(U, 1.46 - 0.259 * j, 0.242, 0.742, 0.233, 0.03, [0x5096ab, 0x89d3d3, 0xc5e5ce][j]);
      for (let j of [-1, 1]) bay(U + j * 0.134, 1.19, 0.269, 0.038, 0.932, 0.033, cream);
      for (let j = 0; j < 3; j++) bay(U, 1.586 - 0.284 * j, 0.277, 0.824, 0.039, 0.048, cream);
      bay(U, 0.65, 0.277, 0.961, 0.26, 0.347, cedar);
      bay(U, 0.7, 0.281, 1.026, 0.068, 0.395, ochre);
      for (let j = 0; j < 7; j++) {
        const X = x + U + (j - 3) * 0.112;
        rosette(X, 0.695, z + 0.36, 0.18, 5);
        oval(X, 0.85 + jitter(0.047), z + 0.423, 0.075, 0.07, 0.075, pick([tomato, amber, ivory]), 6);
      }
      lantern(x + s * 0.939, 1.05, z + 0.411, 0.96);
      // Oak side braces and deep, shaded reveals on the return walls.
      for (let j = 0; j < 5; j++) {
        const v = -0.41 - j * 1.05;
        bay(s * 2.39, 1.1, v, 0.126, 2.18, 0.17, cedar);
        if (j < 4) {
          bay(s * 2.39, 1.28, v - 0.53, 0.078, 0.86, 0.66, pine);
          for (let k = 0; k < 4; k++) bay(s * 2.44, 1.02 + 0.153 * k, v - 0.53, 0.074, 0.104, 0.601, mint);
        }
      }
      rosette(x + 2.286 * s, 0.02, z + 0.25, 0.48);
      blossoms(x + s * 2.13, z + 0.463, 0.32, 0.21, 8, 0xff8937);
    }
    hip(x, 2.24, z - 2.31, 2.68, 1.42, 2.91, 6);
    // Curved fascia and individually raised enamel letters. Pitch the
    // inscription towards the high field camera.
    const place = (u, y, v) => [
      x + u,
      2.512 + y + 0.192 * cos(1.54 * u),
      z + 0.752 + v - 0.41 * y - 0.041 * u * u,
    ];
    const fascia = cell(x, z);
    const frame = [
      [-0.346, -0.16, bark],
      [-0.346, 0.05, bark],
      [-0.285, 0.074, amber],
      [-0.232, 0.043, straw],
      [-0.21, 0.016, spruce],
      [0.212, 0.016, pine],
      [0.236, 0.037, straw],
      [0.294, 0.056, amber],
      [0.32, -0.14, walnut],
    ];
    for (let i = 0; i <= 24; i++) {
      const b = fascia.p.length / 3,
        u = 1.87 - (i * 3.74) / 24;
      for (const [h, d, c] of frame) point(fascia, ...place(u, h, d), c);
      if (i) join(fascia, b, b - frame.length, frame.length);
      if (!i || i === 24) cap(fascia, b, frame.length, !i);
    }
    const strokes = {
      S: [
        [
          [1, 0.9],
          [0.78, 1],
          [0.19, 1],
          [0, 0.84],
          [0.03, 0.64],
          [0.95, 0.4],
          [1, 0.18],
          [0.78, 0],
          [0.16, 0],
          [0, 0.12],
        ],
      ],
      A: [
        [
          [0, 0],
          [0.45, 1],
          [0.55, 1],
          [1, 0],
        ],
        [
          [0.18, 0.39],
          [0.82, 0.39],
        ],
      ],
      F: [
        [
          [0, 0],
          [0, 1],
          [1, 1],
        ],
        [
          [0, 0.54],
          [0.79, 0.54],
        ],
      ],
      R: [
        [
          [0, 0],
          [0, 1],
          [0.81, 1],
          [1, 0.83],
          [1, 0.61],
          [0.79, 0.5],
          [0, 0.5],
        ],
        [
          [0.42, 0.5],
          [1, 0],
        ],
      ],
      I: [
        [
          [0.5, 0],
          [0.5, 1],
        ],
        [
          [0.14, 1],
          [0.86, 1],
        ],
        [
          [0.14, 0],
          [0.86, 0],
        ],
      ],
    };
    for (let i = 0; i < 6; i++)
      for (const line of strokes["SAFARI"[i]]) {
        const pts = line.map(([u, v]) =>
          place((i - 2.5) * 0.387 + (u - 0.5) * 0.244, (v - 0.5) * 0.308, 0.073),
        );
        sweep(pts, 0.032, ivory);
      }
    for (const s of [-1, 1]) paw(...place(s * 1.526, 0, 0.093), 0.81);
    // Raised lantern and wind arrow above the hip.
    bay(0, 3.83, -2.33, 1.05, 0.57, 0.97, walnut, 0.14);
    for (let i = -2; i <= 2; i++) bay(0.171 * i, 3.913, -1.841, 0.126, 0.293, 0.054, straw);
    hip(x, 4.092, z - 2.33, 0.79, 0.54, 0.732, 3);
    rod([x, 4.63, z - 2.33], [x, 5.32, z - 2.33], 0.036, bark);
    oval(x, 5.32, z - 2.33, 0.092, 0.092, 0.092, amber);
    rod([x - 0.52, 5.1, z - 2.33], [x + 0.54, 5.1, z - 2.33], 0.029, ochre);
    for (const s of [-1, 1]) {
      rod([x + 0.34, 5.1 + s * 0.117, z - 2.33], [x + 0.54, 5.1, z - 2.33], 0.042, amber);
      for (let j = 0; j < 3; j++)
        rod(
          [x - 0.277 - 0.105 * j, 5.1, z - 2.33],
          [x - 0.41 - 0.105 * j, 5.1 + s * 0.135, z - 2.33],
          0.038,
          tomato,
        );
    }
  }
  const gate = map.warps[0];
  lodge(gate.x, gate.z);
  sign(39, 6);
  disc(39, 1.215, 6, 0.231, 0.092, pine);
  paw(39, 1.215, 6.063, 0.72);
  rosette(39.225, 0.01, 6.16, 0.29);
  blossoms(38.8, 6.08, 0.19, 0.22, 7, rose);

  // The tidal shelf. The darker stone quadrants are solid reef in the ROM.
  // Keep everything below the adjoining water surface inside Route 122.
  const reef = (x, z) => {
    const t = map.tile(x, z);
    return t >= 0x150 && t <= 0x16d;
  };
  function water(x, z) {
    if (z >= map.height) return x >= 7 && x < map.width;
    if (x < 0 || x >= map.width) return false;
    const t = map.tile(x, z);
    return (t >= 0x170 && t <= 0x19a) || reef(x, z);
  }
  const rocks = [
    [25.5, 18.5],
    [26.5, 16.5],
    [34.5, 16.5],
    [36.5, 17.5],
    [38.5, 18.5],
    [40.5, 18.5],
  ];
  const coast = [];
  for (let z = 13; z < 20; z++)
    for (let x = 0; x < 80; x++) {
      if (reef(x, z))
        path(
          [
            [x - 0.16, z],
            [x + 0.16, z],
          ],
          0.76,
        );
      if (!water(x, z)) continue;
      for (const [dx, dz] of [
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1],
      ]) {
        if (x + dx >= 0 && x + dx < 80 && z + dz < 20 && !water(x + dx, z + dz))
          coast.push([x + 0.5 * dx, z + 0.5 * dz, abs(dz) * 0.5, abs(dx) * 0.5]);
      }
    }
  function depth(u, v) {
    let r = 6.25;
    for (const [x, z, w, d] of coast) {
      if (abs(x - u) > 3) continue;
      r = min(r, max(0, abs(x - u) - w) ** 2 + max(0, abs(z - v) - d) ** 2);
    }
    for (const [x, z] of rocks) r = min(r, max(0, hypot(x - u, z - v) - 0.85) ** 2);
    return sqrt(r);
  }
  // The shoal turns at Lilycove. Its water behaviour matches the channel,
  // but the impassable shallows have a separate collision bit.
  for (let z = 13; z < 20; z++)
    for (let x = 67; x < 80; x++)
      if (water(x, z) && map.solid(x, z)) {
        const a = x + jitter(0.083),
          h = range(0.28, 0.58);
        lay.rock({ x: a, z: z + jitter(0.1), h: 1.6 * h, r: range(0.42, 0.62), warm: 0.25 });
      }
  for (const [x, z] of rocks) {
    const h = range(0.69, 1.09);
    lay.stack({ x, z, h: 1.25 * h, r: 0.92, warm: 0.3, cap: random() < 0.6 ? 0.9 : 0 });
  }

  // Lookout emblem, repeated on the sign and in brass marquetry at the
  // end of the pier. Orient the same silhouette into the deck or the sky.
  function pyre(x, y, z, s, flat) {
    const p = (a, b, h) => (flat ? [x + s * a, y + s * h, z - s * b] : [x + s * a, y + s * b, z + s * h]);
    const g = cell(x, z);
    function patch(poly, h, c) {
      const b = g.p.length / 3;
      for (const [a, v] of poly) point(g, ...p(a, v, h), c);
      cap(g, b, poly.length, false);
    }
    patch(
      Array.from({ length: 18 }, (_, i) => [
        0.31 + 0.282 * cos((i * tau) / 18),
        0.17 + 0.282 * sin((i * tau) / 18),
      ]),
      0.008,
      amber,
    );
    for (const [u, v, r, c] of [
      [0.31, 0.14, 0.41, 0x597d92],
      [-0.37, 0.29, 0.44, mint],
      [-0.06, 0.571, 0.528, cream],
    ]) {
      const h = 0.033 + 0.079 * v;
      patch(
        [
          [u - r, -0.294],
          [u + r, -0.294],
          [u, v],
        ],
        h,
        c,
      );
      patch(
        [
          [u, -0.294],
          [u + r, -0.294],
          [u, v],
        ],
        h + 0.009,
        c === cream ? ochre : jade,
      );
    }
    for (let i = 0; i < 2; i++) {
      const w = 0.62 - i * 0.24;
      sweep(
        Array.from({ length: 11 }, (_, j) =>
          p(w * (j / 5 - 1), -0.409 - i * 0.117 + 0.028 * sin(j * 1.3), 0.067),
        ),
        s * 0.029,
        mint,
        5,
      );
    }
  }
  function landing() {
    // No rail along the boarding side. The rope returns lie inside the two
    // blocked edge columns; the four surf approaches are clear to z=19.
    slab(30.5, -0.064, 16, 5.87, 0.161, 4.956, bark);
    for (let j = 0; j < 18; j++) {
      const z = 13.65 + j * 0.275,
        seam = 30.5 + range(-1.55, 1.55);
      for (const [l, r] of [
        [27.63, seam],
        [seam, 33.37],
      ]) {
        const color = pick([0xd99352, 0xe2ac6b, 0xedb977, 0xdca467, 0xf2c483]);
        slab((l + r) / 2, 0.023, z, r - l - 0.013, 0.067, 0.268, color, 0.023);
        for (const x of [l + 0.087, r - 0.087]) oval(x, 0.057, z, 0.023, 0.011, 0.023, 0x684434, 6);
        const g = cell(l, z);
        for (let k = 0; k < 4; k++) {
          const a = range(l + 0.05, r - 0.48),
            b = min(a + range(0.22, 1.07), r - 0.04);
          const v = z + jitter(0.096),
            n = g.p.length / 3;
          for (const [u, t] of [
            [a, 0],
            [lerp(a, b, 0.46), 0.009],
            [b, 0.009],
            [lerp(a, b, 0.46), -0.012],
          ])
            point(g, u, 0.06, v + t, color, k % 2 ? 0.71 : 1.31);
          quad(g, n, n + 1, n + 2, n + 3);
        }
      }
    }
    for (const s of [-1, 1]) {
      const x = 30.5 + 2.57 * s;
      slab(x, 0.066, 16, 0.34, 0.12, 4.99, cedar);
      for (let j = 0; j <= 3; j++) {
        const z = 13.88 + j * 1.414;
        mound(
          x,
          -0.15,
          z,
          0.149,
          1,
          0.149,
          [
            [0, 1, bark],
            [0.56, 0.87, walnut],
            [1, 0.98, ochre],
          ],
          10,
          0.026,
        );
        for (const [y, h, r, c] of [
          [0.32, 0.056, 0.149, spruce],
          [0.673, 0.047, 0.161, spruce],
          [0.75, 0.033, 0.152, cream],
          [0.797, 0.036, 0.158, cream],
          [0.865, 0.084, 0.179, pine],
          [0.921, 0.04, 0.141, straw],
        ])
          rod([x, y - h / 2, z], [x, y + h / 2, z], r, c, 10);
        if (!j || j === 3) lantern(x, 0.937, z, 0.83);
        if (j === 3) continue;
        for (const y of [0.394, 0.719]) {
          const cable = [];
          for (let k = 0; k <= 10; k++) {
            const t = k / 10;
            cable.push([x + s * 0.06 * sin(t * PI), y - 4 * t * (1 - t) * 0.185, z + 1.414 * t]);
          }
          sweep(cable, 0.032, 0xffd696, 6);
        }
      }
    }
    // Lashings, a life ring resting against the pile, and coiled painter.
    for (let i = 0; i < 12; i++) {
      const line = [];
      for (let k = 0; k < 4; k++) {
        const a = (tau * (i + k / 3)) / 12;
        line.push([28.16 + 0.31 * cos(a), 0.433 + 0.29 * sin(a), 16.92 - 0.125 * sin(a)]);
      }
      sweep(line, 0.094, i % 3 === 0 ? ivory : tomato, 9);
    }
    const coil = [];
    for (let i = 0; i <= 62; i++) {
      const a = i * 0.39,
        r = 0.329 - i * 0.00391;
      coil.push([32.81 + r * cos(a), 0.097, 15.94 + r * sin(a)]);
    }
    sweep(coil, 0.028, 0xfdca75, 6);
    for (const [r, h, c] of [
      [0.96, 0.064, walnut],
      [0.92, 0.072, straw],
      [0.859, 0.079, pine],
    ])
      rod([30.5, h - 0.009, 17.1], [30.5, h, 17.1], r, c, 40);
    pyre(30.5, 0.08, 17.1, 0.839, true);
    sign(32, 14);
    disc(32, 1.318, 14, 0.398, 0.084, ochre, 20);
    disc(32, 1.318, 14.049, 0.355, 0.048, spruce, 20);
    pyre(32, 1.319, 14.078, 0.369, false);
  }
  landing();

  // Short fans of stone set into the approach. Use the threshold as the
  // origin so the last stones point straight back to the double doors.
  for (let j = 0; j < 3; j++) {
    const r = 0.84 + 0.249 * j,
      count = 6 + j;
    for (let i = 0; i < count; i++) {
      const a = ((i - (count - 1) / 2) * 1.94) / count;
      slab(
        gate.x + r * sin(a),
        0.012,
        gate.z - 0.043 + r * cos(a),
        (r * 1.84) / count,
        0.043,
        0.225,
        pick([0xd78652, 0xf6bb77, 0xf3cd93, 0xf6db9e]),
        0.038,
        -a,
      );
    }
  }
  // Ferny fringes follow the light-facing edge of the orchard. Little
  // pendulous clusters catch the sun below the dark fruiting branches.
  for (let z = 0; z < 6; z++)
    for (let x = 0; x < map.width; x++) {
      const tile = map.tile(x, z);
      if (tile < 0x1d4 || tile > 0x1e7 || map.solid(x, z + 1)) continue;
      const r = range(0.23, 0.38);
      const u = x + jitter(0.23),
        v = z + 0.33;
      for (let j = 0; j < 9; j++) {
        const t = j / 8;
        leaf(
          u,
          0.21,
          v,
          PI * (0.07 + t * 0.86),
          r * range(0.84, 1.26),
          range(-0.101, 0.124),
          r * 0.24,
          r * range(0.36, 0.72),
          pick(greens.slice(1)),
        );
      }
      if (random() < 0.55) {
        const a = u + jitter(0.16),
          c = pick([tomato, amber, rose, 0xff9953]);
        for (let j = 0; j < 5; j++) {
          const b = j * 2.38;
          oval(a + 0.11 * cos(b), 0.376 + 0.039 * j, v + 0.112 * sin(b), 0.065, 0.069, 0.065, c, 6);
        }
        leaf(a, 0.56, v, 1, 0.17, 0.03, 0.069, 0.075, greens[3]);
        leaf(a, 0.53, v, 2.47, 0.214, 0.041, 0.076, 0.072, greens[2]);
      }
    }
  // Layer the orchard floor all the way through the windows in the ridge.
  for (let x = 0; x < map.width; x += range(1.14, 1.97)) {
    const z = -3.84 + jitter(0.62);
    cushion(x, -0.14, z, range(1.21, 2.13), range(0.94, 2.14), 1.87, 0);
    cushion(x + 0.53, -0.09, z + 1.44, range(0.78, 1.27), range(0.51, 1.11), 1.03, 1);
    rosette(x, -0.034, z + 2.12, 0.64);
  }

  const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  for (const { p, c, i } of cells.values()) {
    const geometry = new T.BufferGeometry();
    geometry.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    geometry.setAttribute("color", new T.Float32BufferAttribute(c, 3));
    geometry.setIndex(i);
    geometry.computeVertexNormals();
    root.add(new T.Mesh(geometry, material));
  }
}
