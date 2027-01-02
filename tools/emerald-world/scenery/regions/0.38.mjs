import { aside } from "../ledgeLand.mjs";
// Route 123 — the Berry Master's nursery, the hanging terraces and the
// long green walk down to the Mt. Pyre causeway.
export const name = "Route 123";

// Town stand-ins. Berry plots, Cut trees and item balls belong to the save.
export const actors = {
  8: 7,
  9: 2,
  22: 1,
  26: 4, // Wendy, Braxton, Giga Drain girl, Violet
  27: 1,
  28: 1, // Miu and Yuki
  29: 3,
  30: 1,
  31: 4, // Cameron, Jacki, Kindra
  34: 3,
  35: 7,
  36: 2, // Jonas, Kayley, Ed
  37: 8,
  38: 2,
  39: 8,
  41: 7,
  42: 3, // Fernando, Alberto, Frederick, Jazmyn, Davis
};

// Water, beach and banks are drawn by shoreline.mjs.
export const shore = {
  kind: "cliff",
  water: (map) => (x, z) => map.water(x, z) && map.behavior(x, z) !== 0x10,
  firm: () => () => true,
};
export const pools = [{ kind: "lake", water: (map) => (x, z) => map.behavior(x, z) === 0x10 }];

export default function route123(brush, coast) {
  const { T, root, map, random, tree, path, sign, flower, buildings } = brush;
  const { sin, cos, PI, abs, floor, ceil, min, max, sqrt, hypot, round } = Math;
  const { lerp, smoothstep: smooth, clamp } = T.MathUtils;
  const tau = PI * 2,
    sides = [-1, 1];
  const range = (a, b) => lerp(a, b, random());
  const jitter = (d) => range(-d, d);
  const pick = (a) => a[floor(random() * a.length)];
  const ink = 0x32293a,
    bark = 0x683a31,
    walnut = 0x8f4833,
    cedar = 0xbc6d3c;
  const ochre = 0xe79c4c,
    amber = 0xffbc3d,
    straw = 0xffdf96,
    cream = 0xfff0c9;
  const ivory = 0xfffae4,
    tomato = 0xe3432f,
    berry = 0xc02f46,
    rose = 0xff7f86;
  const spruce = 0x184456,
    pine = 0x166257,
    jade = 0x208575,
    mint = 0x6bcbae;
  const greens = [0x24663f, 0x3f8a39, 0x6ba733, 0x95c641, 0xc6dc57];
  const petals = [0xff8a63, 0xffb83c, 0xfff2b4, 0xffe9c4, 0xff9aa0];
  const paints = new Map();
  function paint(c) {
    if (c.isColor) return c;
    if (!paints.has(c)) paints.set(c, new T.Color(c));
    return paints.get(c);
  }
  const mix = (a, b, t) =>
    paint(a)
      .clone()
      .lerp(paint(b), clamp(t, 0, 1));

  // ---- cartridge layout -------------------------------------------------
  const { width, height } = map;
  const inside = (x, z) => x >= 0 && z >= 0 && x < width && z < height;
  const tile = map.tile,
    id = (x, z) => (inside(x, z) ? tile(x, z) : -1);
  const timbered = new Set([0x16, 0x17, 0xc6, 0xc7, 0x40, 0x277, 0x27f]);
  const wood = (x, z) => inside(x, z) && map.solid(x, z) && timbered.has(id(x, z));
  const open = (x, z) => inside(x, z) && !map.solid(x, z) && !map.water(x, z);
  const wet = (x, z) => inside(x, z) && map.water(x, z);
  // The canopy-shaded 0x025 cells carry the same encounters as 0x00d.
  // Let the shared meadow plant both with swaying long grass.
  map.tile = (x, z) => {
    const t = tile(x, z);
    return t === 0x25 ? 13 : t;
  };
  const live = map.events.map((e) => [e.x, e.z]);
  const plots = [
    [11, 2, 3],
    [14, 2, 3],
    [17, 2, 3],
    [11, 2, 5],
    [14, 2, 5],
    [17, 2, 5],
    [81, 3, 1],
    [109, 3, 13],
  ];

  // The field camera looks down at .76 radians. Return the tallest thing
  // that can stand here without covering somebody on the open ground behind.
  function sight(x, z, r = 0.5) {
    let h = 9;
    for (let v = max(0, ceil(z - 9)); v <= min(height - 1, z + 0.4); v++)
      for (let u = max(0, ceil(x - r - 0.3)); u <= min(width - 1, x + r + 0.3); u++)
        if (open(u, v)) h = min(h, 0.66 + 0.95 * max(0, z - v - 0.22 * r));
        else if (wet(u, v)) h = min(h, 0.95 + 0.95 * max(0, z - v - 0.22 * r));
    return h;
  }
  function gapTo(x, z) {
    let d = 6;
    for (let v = round(z) - 3; v <= round(z) + 3; v++)
      for (let u = round(x) - 3; u <= round(x) + 3; u++)
        if (open(u, v) || wet(u, v))
          d = min(d, hypot(max(0, abs(u - x) - 0.5), max(0, abs(v - z) - 0.5)) + (wet(u, v) ? 0.2 : 0));
    return d;
  }

  // ---- surface kit ------------------------------------------------------
  // One indexed mesh per culling cell. Foliage stores the normal of the
  // whole crown so hundreds of small leaves still shade as a soft mass.
  const cells = new Map();
  function cell(x, z, ground = false) {
    const k = floor((x + 0.5) / 5) + 64 * floor((z + 0.5) / 5) + (ground ? 8192.5 : 0);
    if (!cells.has(k)) cells.set(k, { p: [], c: [], i: [], n: [], ground });
    return cells.get(k);
  }
  function point(g, x, y, z, hue, f = 1, n) {
    const c = paint(hue);
    g.c.push(c.r * f, c.g * f, c.b * f);
    const k = g.p.push(x, y, z) / 3 - 1;
    if (n) g.n.push(k, n[0], n[1], n[2]);
    return k;
  }
  const quad = (g, a, b, c, d) => g.i.push(a, b, c, a, c, d);
  function join(g, a, b, n) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      quad(g, a + i, b + i, b + j, a + j);
    }
  }
  function cap(g, a, n, top) {
    for (let j = 1; j < n - 1; j++) g.i.push(a, a + j + (top ? 1 : 0), a + j + (top ? 0 : 1));
  }
  function mound(x, y, z, w, h, d, rows, n = 9, ripple = 0.08, lean = 0) {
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
  const oval = (x, y, z, w, h, d, c, n = 7) =>
    mound(
      x,
      y - h,
      z,
      w,
      h * 2,
      d,
      [
        [0, 0.33, c, 0.52],
        [0.22, 0.8, c, 0.72],
        [0.5, 1, c, 0.92],
        [0.8, 0.78, c, 1.05],
        [1, 0.3, c, 1.2],
      ],
      n,
      0,
    );
  const chip = (x, y, z, w, h, d, c, n = 7) =>
    mound(
      x,
      y,
      z,
      w,
      h,
      d,
      [
        [0, 0.97, c, 0.55],
        [0.55, 1, c, 0.86],
        [0.86, 0.8, c, 1.02],
        [1, 0.46, c, 1.12],
      ],
      n,
      0.1,
    );

  function sweep(nodes, radius, c, n = 7) {
    const mid = nodes[nodes.length >> 1],
      g = cell(mid[0], mid[2]);
    const p = nodes.map(([x, y, z]) => new T.Vector3(x, y, z));
    let u;
    const start = g.p.length / 3;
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
          s = sin(a),
          dy = q * u.y + s * v.y;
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
  const disc = (x, y, z, r, d, c, n = 20) => rod([x, y, z - d / 2], [x, y, z + d / 2], r, c, n);
  function slab(x, y, z, w, h, d, c, bevel = 0.042, yaw = 0) {
    const g = cell(x, z),
      start = g.p.length / 3;
    const b = min(w * 0.22, d * 0.22, bevel),
      e = min(h * 0.26, b * 0.58),
      ca = cos(yaw),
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

  // Folded blade with a raised midrib and a warm tip.
  function leaf(x, y, z, a, l, rise, w, arch, c, n) {
    const g = cell(x, z),
      ca = cos(a),
      sa = sin(a);
    const p = (t, s, h, f) =>
      point(g, x + l * t * ca - w * s * sa, y + t * rise + h, z + l * t * sa + w * s * ca, c, f, n);
    const b = p(0, 0, 0, 0.45);
    p(0.38, -1, arch * 0.8, 0.82);
    p(0.46, 0, arch + 0.3 * w, 1);
    p(0.38, 1, arch * 0.8, 0.76);
    p(1, 0, 0, 1.24);
    g.i.push(b, b + 2, b + 1, b, b + 3, b + 2, b + 1, b + 2, b + 4, b + 2, b + 3, b + 4);
  }
  function rosette(x, y, z, s, n = 8, tones = greens) {
    const phase = tau * random();
    for (let i = 0; i < n; i++) {
      const t = i / n;
      leaf(
        x,
        y,
        z,
        phase + i * 2.4,
        s * range(0.8, 1.15) * (1 - 0.5 * t),
        s * (0.05 + 0.85 * t),
        s * range(0.15, 0.24),
        s * (0.33 - 0.2 * t),
        tones[min(4, floor(t * 4 + random()))],
        [0.2 * cos(phase + i * 2.4), 0.95, 0.2 * sin(phase + i * 2.4)],
      );
    }
  }
  // A clipped or billowing crown: dark interior, then a golden spiral of
  // overlapping leaves that droop from the shoulder and lift at the top.
  function crown(x, y, z, w, h, d, size, tones = greens, density = 1) {
    mound(
      x,
      y,
      z,
      w * 0.86,
      h * 0.9,
      d * 0.86,
      [
        [0, 0.62, tones[0], 0.55],
        [0.35, 1, tones[0], 0.8],
        [0.72, 0.8, tones[1], 0.7],
        [1, 0.32, tones[1], 0.85],
      ],
      9,
      0.09,
    );
    const n = ceil((density * 8.4 * (w * d + 0.62 * h * (w + d))) / (size * size)),
      g = tau * random();
    for (let i = 0; i < n; i++) {
      const v = 1 - ((i + 0.5) / n) * 0.96,
        q = sqrt(max(0, 1 - v * v)),
        a = g + i * 2.39996;
      const nx = q * cos(a),
        nz = q * sin(a),
        lump = 1 + 0.1 * sin(3 * a + g) + 0.075 * cos(5 * a - 4 * v) + jitter(0.05);
      const shade = clamp(0.46 * v + 0.2 * nx + 0.34 + jitter(0.13), 0, 0.999) * 4;
      const hue = mix(tones[floor(shade)], tones[min(4, floor(shade) + 1)], shade % 1);
      // Lie along the crown like roof tiles, tips lifting off the surface.
      const l = size * range(0.85, 1.45);
      leaf(
        x + w * nx * lump * 0.9,
        y + h * (0.08 + 0.92 * v) * lump,
        z + d * nz * lump * 0.9,
        a + jitter(0.55),
        l * (0.42 + 0.5 * v),
        l * (0.24 - 0.9 * q + jitter(0.22)),
        l * 0.25,
        l * 0.11,
        hue,
        [nx * 0.85 + jitter(0.12), 0.3 + v, nz * 0.85 + jitter(0.12)],
      );
    }
  }
  function blossom(x, y, z, r, c) {
    const g = cell(x, z),
      a0 = tau * random(),
      m = point(g, x, y + 0.1 * r, z, mix(c, 0xf09030, 0.55), 1, [0, 1, 0.2]);
    for (let i = 0; i < 5; i++) {
      const a = a0 + (i * tau) / 5,
        p = (b, l, h, f) =>
          point(g, x + cos(b) * l * r, y + h * r, z + sin(b) * l * r, c, f, [0.3 * cos(b), 1, 0.3 * sin(b)]);
      const b = p(a - 0.5, 0.66, 0.24, 0.9);
      p(a - 0.2, 1.05, 0.34, 1.08);
      p(a + 0.25, 1.05, 0.34, 1.08);
      p(a + 0.5, 0.66, 0.24, 0.9);
      g.i.push(m, b + 1, b, m, b + 2, b + 1, m, b + 3, b + 2);
    }
    oval(x, y + 0.2 * r, z, r * 0.24, r * 0.2, r * 0.24, amber, 5);
  }
  function drift(x, z, w, d, n, c) {
    for (let i = 0; i < n; i++) {
      const a = tau * random(),
        r = sqrt(random()),
        u = x + w * r * cos(a),
        v = z + d * r * sin(a);
      if (open(round(u), round(v)) && map.tile(round(u), round(v)) !== 13)
        flower(u, v, random() < 0.2 ? cream : c);
    }
  }
  // Fruit with a glint, hung on a short stalk under one leaf.
  function fruit(x, y, z, r, c) {
    oval(x, y, z, r, r * 1.08, r, c, 8);
    oval(x - 0.3 * r, y + 0.5 * r, z + 0.62 * r, r * 0.26, r * 0.2, r * 0.18, mix(c, ivory, 0.72), 5);
    leaf(x, y + r, z, tau * random(), r * 1.9, 0.2 * r, r * 0.6, 0.3 * r, greens[3]);
  }

  // ---- ground -----------------------------------------------------------
  // Beach-coloured lanes follow the sand cells in the ROM. A fainter trod
  // line carries on across the turf between them so the walk stays legible.
  function lane(nodes, r, grit = 3) {
    path(nodes, r);
    for (let i = 1; i < nodes.length; i++) {
      const [x, z] = nodes[i - 1],
        [u, v] = nodes[i],
        len = hypot(u - x, v - z);
      for (let j = 0; j < len * grit; j++) {
        const t = random(),
          s = pick(sides) * r * range(0.5, 1);
        const cx = lerp(x, u, t) + (s * (v - z)) / len,
          cz = lerp(z, v, t) - (s * (u - x)) / len;
        for (let k = 0; k < 3; k++) {
          const px = cx + jitter(0.17),
            pz = cz + jitter(0.12);
          if (!open(round(px), round(pz)) || map.tile(round(px), round(pz)) === 13) continue;
          const a = range(0.035, 0.12) * (1 - 0.2 * k);
          chip(
            px,
            -0.007,
            pz,
            a,
            0.014 + a * 0.14,
            a * range(0.45, 0.86),
            pick([0xd7965a, 0xe3ac67, 0xffd28a, 0xf3c17b, 0xf9dbac]),
            6,
          );
        }
      }
    }
  }
  lane(
    [
      [45.35, 16.5],
      [48, 16.42],
      [51.7, 16.55],
    ],
    0.74,
    6,
  );
  lane(
    [
      [58.35, 15.5],
      [62.9, 15.55],
      [64.3, 16.3],
      [68.75, 16.5],
    ],
    0.75,
    6,
  );
  lane(
    [
      [73.3, 15.5],
      [75.8, 15.45],
      [77, 14.6],
      [78.8, 14.5],
    ],
    0.75,
    6,
  );
  lane(
    [
      [82.35, 14.5],
      [84.9, 14.6],
      [86.2, 15.4],
      [89.75, 15.5],
    ],
    0.75,
    6,
  );
  lane(
    [
      [102.35, 15.5],
      [108, 15.45],
      [113.6, 15.35],
      [116.2, 14.3],
      [118.5, 13.3],
      [119.4, 12],
      [119.5, 10],
      [119.5, -0.5],
    ],
    0.78,
    5,
  );
  lane(
    [
      [-1, 10.9],
      [3.2, 11.1],
      [6.1, 12.6],
      [8.7, 14.4],
    ],
    0.5,
    4,
  );
  for (const nodes of [
    [
      [39.4, 14.6],
      [41, 15.8],
      [43.2, 16.7],
      [45.4, 16.5],
    ],
    [
      [51.7, 16.5],
      [54.9, 16.2],
    ],
    [
      [56.9, 15.9],
      [58.4, 15.5],
    ],
    [
      [68.9, 16.5],
      [70.4, 16.3],
    ],
    [
      [71.7, 16.2],
      [73.3, 15.6],
    ],
    [
      [78.8, 14.5],
      [80.4, 14.5],
    ],
    [
      [81.6, 14.5],
      [82.4, 14.5],
    ],
    [
      [89.8, 15.5],
      [91.6, 14.2],
      [92.1, 12],
      [92, 5.4],
    ],
    [
      [100.2, 15.6],
      [102.3, 15.5],
    ],
    [
      [42.6, 9.6],
      [44, 7],
      [43.6, 3],
      [42, 2.9],
    ],
    [
      [73.9, 5.8],
      [75, 7.4],
      [75.5, 9.6],
    ],
    [
      [61.8, 12.2],
      [62.5, 10.6],
    ],
    [
      [119.4, 12.6],
      [124.4, 13],
      [126, 13],
    ],
    [
      [128, 10.8],
      [128, 16.6],
    ],
    [
      [129, 11],
      [137.6, 11],
    ],
  ])
    lane(nodes, 0.2, 2);
  // The nursery road is paler mown turf in the cartridge: a broad earth
  // ride, with hand-laid stepping stones wandering down the crown of it.
  const ride = [
    [
      [8.6, 14.52],
      [15, 14.42],
      [24, 14.58],
      [33, 14.45],
      [38.8, 14.5],
    ],
    [
      [21.6, 14.3],
      [21.45, 12],
      [21.5, 9.4],
      [22, 7.4],
    ],
  ];
  lane(ride[0], 0.66, 5);
  lane(ride[1], 0.52, 5);
  path(
    [
      [14.6, 4],
      [14.5, 8.2],
      [18, 9.6],
      [21, 10.2],
    ],
    0.27,
  );
  path(
    [
      [11, 4],
      [18.2, 4],
    ],
    0.24,
  );
  for (const [k, line] of ride.entries()) {
    const curve = new T.CatmullRomCurve3(line.map(([x, z]) => new T.Vector3(x, 0, z)));
    const n = round(curve.getLength() / 0.62);
    for (let i = 0; i <= n; i++) {
      const p = curve.getPoint(i / n),
        s = (i % 2 ? 1 : -1) * range(0.12, 0.3);
      const u = p.x + (k ? s : jitter(0.08)),
        v = p.z + (k ? jitter(0.08) : s),
        r = range(0.21, 0.3);
      chip(u, -0.03, v, r * 1.12, 0.062, r * 0.86, pick([0xcdbb9d, 0xe2cda5, 0xbfae98, 0xd9bd92]), 8);
      if (i % 3 === 0) rosette(u + pick(sides) * r, 0.0, v + 0.12, 0.13, 5);
    }
  }

  // ---- terraces ---------------------------------------------------------
  // Each jumping lip steps down twice: a rolled turf brow over a course of
  // fitted tuff, a planted shelf, then a second, lower kerb of stones.
  // Runs are traced so that the drop always lies on the right-hand side.
  const tuff = [0xc9774f, 0xb9654a, 0xd98d5c, 0xa9583f, 0xe0a068];
  const brow = [
    [-0.46, -0.03, 0x85b94a],
    [-0.32, 0.3, 0x86ba48],
    [-0.16, 0.8, 0x8fc147],
    [0.0, 1, 0xaad14d],
    [0.1, 0.86, 0x7da637],
    [0.09, 0.72, 0x5a4a33],
    [0.13, 0.66, 0x9b5641],
    [0.17, 0.38, 0xb86a48],
    [0.18, 0.35, 0x5b7c35],
    [0.29, 0.37, 0x93bf42],
    [0.35, 0.31, 0xa8cf4c],
    [0.37, 0.22, 0x6a5136],
    [0.4, 0.12, 0xb0684a],
    [0.45, -0.03, 0x6d4637],
  ];
  function traceLine(nodes, step) {
    const out = [];
    for (let i = 1; i < nodes.length; i++) {
      const [x, z] = nodes[i - 1],
        [u, v] = nodes[i],
        len = hypot(u - x, v - z),
        n = ceil(len / step);
      for (let j = i > 1 ? 1 : 0; j <= n; j++) out.push([lerp(x, u, j / n), lerp(z, v, j / n)]);
    }
    // Two passes of corner relaxation round the elbows without moving ends.
    for (let k = 0; k < 6; k++)
      for (let i = 1; i < out.length - 1; i++)
        out[i] = [
          0.25 * out[i - 1][0] + 0.5 * out[i][0] + 0.25 * out[i + 1][0],
          0.25 * out[i - 1][1] + 0.5 * out[i][1] + 0.25 * out[i + 1][1],
        ];
    return out;
  }
  const ledges = [
    [
      [29, 6.62],
      [29, 11],
      [31.7, 11],
    ],
    [
      [35.5, 11],
      [42, 11],
      [42, 18.35],
    ],
    [
      [48, 3.65],
      [48, 8.35],
    ],
    [
      [53.6, 6],
      [55, 6],
      [55, 11.35],
    ],
    [
      [62.6, 5],
      [69.4, 5],
    ],
    [
      [59.6, 9],
      [65.4, 9],
    ],
    [
      [56.6, 13],
      [63.4, 13],
    ],
    [
      [49.6, 14],
      [56, 14],
      [56, 17.35],
    ],
    [
      [73.6, 11],
      [78.4, 11],
    ],
    [
      [78, 0.6],
      [78, 7.35],
    ],
    [
      [81, 12.65],
      [81, 17.35],
    ],
    [
      [71, 14.65],
      [71, 18.35],
    ],
  ];
  function terrace(nodes, h = 0.5) {
    const line = traceLine(nodes, 0.14),
      seed = nodes[0][0] * 1.7 + nodes[0][1];
    let prev, pg;
    for (let i = 0; i < line.length; i++) {
      const [x, z] = line[i],
        a = line[max(0, i - 1)],
        b = line[min(i + 1, line.length - 1)];
      const l = hypot(b[0] - a[0], b[1] - a[1]),
        u = (a[1] - b[1]) / l,
        w = (b[0] - a[0]) / l;
      const t = i * 0.14,
        edge = min(i, line.length - 1 - i) * 0.14;
      const e = 0.05 + 0.95 * smooth(edge, 0, 0.55);
      const H = h * e * (1 + 0.1 * sin(1.3 * t + seed) + 0.05 * sin(3.7 * t));
      const sag = 0.05 * sin(2.1 * t + seed) + 0.024 * sin(6.3 * t);
      const row = brow.map(([d, y, c], k) => {
        const lip = k > 2 && k < 6 ? 0.026 * sin(9.1 * t + k) + 0.02 * cos(17 * t) : 0;
        const q = k
          ? d * lerp(0.72, 1, e) + sag * (k === 13 ? 0.3 : 1) + lip
          : d + 0.05 * sin(4.3 * t + seed) + 0.04 * sin(11 * t);
        return [
          x + u * q,
          y * H + (k ? 0 : -0.0),
          z + w * q,
          c,
          0.93 + 0.09 * sin(5 * t + k) + jitter(0.045),
        ];
      });
      const g = cell(x, z);
      if (prev) {
        const s = g.p.length / 3,
          n = row.length;
        for (const q of prev) point(g, ...q);
        for (const q of row) point(g, ...q);
        for (let k = 0; k < n - 1; k++) quad(g, s + k, s + k + 1, s + k + 1 + n, s + k + n);
        if (i === 1) for (let k = 1; k < n - 1; k++) g.i.push(s, s + k + 1, s + k);
        if (i === line.length - 1) for (let k = 1; k < n - 1; k++) g.i.push(s + n, s + n + k, s + n + k + 1);
      }
      prev = row;
      const at = (d, j = 0) => [x + u * (d + sag) - w * j, z + w * (d + sag) + u * j];
      if (i % 2 === 0) {
        // upper course
        const [X, Z] = at(0.155, jitter(0.03)),
          r = range(0.12, 0.165);
        chip(X, 0.36 * H, Z, abs(w) > 0.5 ? r : 0.075, 0.34 * H, abs(w) > 0.5 ? 0.075 : r, pick(tuff));
      }
      if (i % 2 === 1) {
        // lower kerb
        const [X, Z] = at(0.4, jitter(0.04)),
          r = range(0.12, 0.18);
        chip(
          X,
          -0.03,
          Z,
          abs(w) > 0.5 ? r : 0.085,
          0.3 * H + range(0.02, 0.06),
          abs(w) > 0.5 ? 0.085 : r,
          pick(tuff),
        );
      }
      if (i % 3 === 1) {
        // planted shelf
        const [X, Z] = at(0.27, jitter(0.06)),
          k = random();
        if (k < 0.5) rosette(X, 0.33 * H, Z, range(0.1, 0.17), 6);
        else if (k < 0.86)
          for (let j = 0; j < 3; j++) {
            const [p, q] = at(0.27 + jitter(0.06), jitter(0.12));
            blossom(
              p,
              0.4 * H + range(0.02, 0.08),
              q,
              range(0.05, 0.075),
              petals[(floor(t / 1.9) + floor(seed)) % 5],
            );
          }
        else
          for (let j = 0; j < 5; j++) {
            const [p, q] = at(0.3, jitter(0.13));
            leaf(
              p,
              0.35 * H,
              q,
              Math.atan2(w, u) + jitter(0.6),
              0.17,
              -0.12,
              0.05,
              0.04,
              greens[2 + (j % 3)],
            );
          }
      }
      for (let j = 0; j < 5; j++) {
        // turf blades hide the seam with the meadow
        const d = range(-0.48, 0.02),
          [X, Z] = at(d, jitter(0.08)),
          y = H * clamp((d + 0.46) * 2.2, 0, 1) * e - 0.01;
        const c = pick([0x6fa93f, 0x86bd45, 0xa9d24e]),
          a = tau * random(),
          l = range(0.07, 0.15);
        for (let q = 0; q < 3; q++) leaf(X, y, Z, a + q * 2.1, l * 0.5, l, 0.016, 0.01, c, [0.1, 1, 0.1]);
      }
      if (i % 4 === 0) {
        // moss hanging over the brow
        const [X, Z] = at(0.05, jitter(0.07));
        for (let j = 0; j < 4; j++)
          leaf(
            X,
            0.96 * H,
            Z,
            Math.atan2(w, u) + jitter(1),
            range(0.13, 0.2),
            range(-0.17, -0.06),
            0.05,
            0.05,
            greens[1 + (j % 4)],
          );
        if (random() < 0.5) rosette(X - u * 0.2, 0.9 * H, Z - w * 0.2, range(0.1, 0.2), 6);
      }
    }
    for (const [x, z] of [line[0], line.at(-1)]) {
      for (let j = 0; j < 4; j++) {
        const a = j * 1.6 + seed,
          r = range(0.09, 0.17);
        chip(x + 0.24 * cos(a), -0.03, z + 0.24 * sin(a), r, r * range(1.1, 1.7), r * 0.85, pick(tuff), 8);
      }
      rosette(x + 0.1, 0.02, z + 0.2, 0.24, 7);
    }
  }
  aside([cells], () => ledges.forEach((l) => terrace(l)));

  // The long bluff holds three secret hollows. It climbs in planted steps
  // from the footpath to a meadow on the roof, leaning back as it rises.
  function bluff() {
    const face = [
      [45.72, 0.4],
      [45.62, 3.42],
      [53.42, 3.44],
      [53.5, 4.44],
      [54.42, 4.46],
      [54.5, 5.45],
      [59.42, 5.47],
      [59.46, 0.4],
    ];
    // Heading east along the front, the walkable side is on the right.
    const line = traceLine(face, 0.17),
      n = line.length,
      H = 2.15;
    const rows = [
      [0.03, -0.05, 0x7a4a3c],
      [0.05, 0.12, 0xa95e43],
      [0.02, 0.3, 0xcf7d52],
      [-0.03, 0.42, 0xe89c62],
      [-0.05, 0.45, 0xa65c43],
      [0, 0.52, 0xd58354],
      [-0.02, 0.68, 0xf0ad6e],
      [-0.07, 0.76, 0x6f9436],
      [-0.13, 0.8, 0xa3cb48],
      [-0.33, 0.8, 0x92be42],
      [-0.37, 0.86, 0x98563f],
      [-0.36, 1.02, 0xcf7a50],
      [-0.4, 1.2, 0xe99d62],
      [-0.42, 1.23, 0xa65c43],
      [-0.38, 1.3, 0xda8a58],
      [-0.43, 1.45, 0xf2b173],
      [-0.5, 1.53, 0x74993a],
      [-0.57, 1.57, 0xa9d04b],
      [-0.8, 1.56, 0x95c144],
      [-0.85, 1.63, 0x9f5c43],
      [-0.86, 1.8, 0xda8b5a],
      [-0.9, 1.97, 0xf2b475],
      [-0.97, 2.06, 0x7ca33a],
      [-1.06, 2.12, 0xb6d84f],
      [-1.5, 2.17, 0xa6cd49],
    ];
    const at = (i, d) => {
      const [x, z] = line[i],
        a = line[max(0, i - 2)],
        b = line[min(n - 1, i + 2)],
        l = hypot(b[0] - a[0], b[1] - a[1]);
      return [x + ((a[1] - b[1]) / l) * d, z + ((b[0] - a[0]) / l) * d];
    };
    const pos = (i, k) => {
      const [d, y] = rows[k],
        t = i * 0.17;
      // Rounded buttresses with tight dark clefts, out of step on each tier.
      const tier = k < 10 ? 0 : k < 19 ? 1 : 2,
        e = min(1, min(i, n - 1 - i) * 0.2);
      const q = t / [1.36, 1.72, 1.94][tier] + tier * 0.37 + 0.16 * sin(t * 1.3 + tier),
        f = q - floor(q);
      const flute =
        [0.2, 0.24, 0.2][tier] * (sqrt(max(0, sin(PI * f))) - 0.86) + 0.03 * sin(7.1 * t - k * 0.3);
      const [x, z] = at(i, d + flute * e * ((k > 7 && k < 10) || (k > 16 && k < 19) || k > 22 ? 0.75 : 1));
      return [
        x,
        y * (1 + 0.06 * sin(0.8 * t) + 0.035 * sin(2.3 * t + tier)) +
          0.035 * (y > 0.1 ? 1 : 0) * sin(q * tau + 0.6),
        z,
      ];
    };
    // Turn the profile through the outside and inside corners; the setbacks
    // stay shorter than each step so the benches never fold over.
    for (let i = 1; i < n; i++) {
      const [x, z] = line[i],
        g = cell(x, z),
        s = g.p.length / 3;
      for (const j of [i - 1, i])
        rows.forEach(([, , c], k) =>
          point(g, ...pos(j, k), c, 1.02 + 0.07 * sin(j * 0.9 + k * 0.5) + 0.05 * sin(j * 2.7 - k)),
        );
      for (let k = 0; k < rows.length - 1; k++)
        quad(g, s + k, s + k + 1, s + k + 1 + rows.length, s + k + rows.length);
    }
    // Weathered blocks shoulder out of every tier. Each has its own bedding,
    // so the wall reads as stacked sandstone instead of ruled stripes.
    const doors = map.signs.filter((s) => id(s.x, s.z) === 0x1a0);
    for (const [o, y, h, step] of [
      [0.1, -0.04, 0.8, 0.86],
      [0.48, 0.74, 0.8, 0.96],
      [0.95, 1.5, 0.6, 1.06],
    ]) {
      const run = [
        [45.65 + o, 1],
        [45.65 + o, 3.43 - o],
        [53.46 + o, 3.43 - o],
        [53.46 + o, 4.45 - o],
        [54.46 + o, 4.45 - o],
        [54.46 + o, 5.46 - o],
        [59.3, 5.46 - o],
      ];
      const blocks = [];
      for (let i = 1; i < run.length; i++) {
        const [a, b] = run[i - 1],
          [u, v] = run[i],
          len = hypot(u - a, v - b),
          k = max(1, round(len / step)),
          across = i % 2 === 0;
        const cuts = [0];
        for (let j = 1; j < k; j++) cuts.push((j + jitter(0.2)) / k);
        cuts.push(1);
        for (let j = 0; j < k; j++) {
          const t = (cuts[j] + cuts[j + 1]) / 2,
            w = (cuts[j + 1] - cuts[j]) * len * 0.56;
          blocks.push([lerp(a, u, t), lerp(b, v, t), across ? w : 0.3, across ? 0.3 : w]);
        }
      }
      for (const [x, z, w, l] of blocks) {
        const H1 = h * range(0.88, 1.12),
          tone = pick([0xd07c51, 0xc77250, 0xda8a58, 0xc9805f]);
        if (y < 0 && z > 3 && doors.some((q) => abs(q.x - x) < 0.24 + w)) continue;
        mound(
          x,
          y,
          z,
          w,
          H1,
          l,
          [
            [0, 0.97, mix(tone, 0x63384a, 0.45)],
            [0.1, 1.05, mix(tone, 0x7a3f3c, 0.3)],
            [0.34, 1.02, tone],
            [0.37, 0.97, mix(tone, 0x7a3a35, 0.5)],
            [0.42, 1, mix(tone, straw, 0.12)],
            [0.66, 1.03, mix(tone, straw, 0.2)],
            [0.69, 0.98, mix(tone, 0x7a3a35, 0.4)],
            [0.74, 1, mix(tone, straw, 0.28)],
            [0.86, 0.93, 0xf2b679],
            [0.93, 0.84, 0x8fbb42],
            [1, 0.55, 0xb3d74c],
          ],
          13,
          0.075,
          jitter(0.06),
        );
        if (random() < 0.6) rosette(x + w * jitter(0.5), y + H1 * 0.94, z + 0.03, range(0.14, 0.24), 7);
        if (random() < 0.35)
          for (let j = 0; j < 4; j++)
            blossom(
              x + w * jitter(0.7),
              y + H1 + range(0, 0.07),
              z + 0.1 + jitter(0.08),
              0.07,
              petals[floor(x / 3) % 5],
            );
      }
    }
    // Roof meadow, cambered so the light rolls over it.
    for (let x = 46.75; x < 59; x += 0.25)
      for (let z = 0.2; z < 4.5; z += 0.25) {
        const front = x < 54.3 ? 2.45 : x < 55.3 ? 3.45 : 4.45;
        if (z + 0.25 > front) continue;
        const g = cell(x, z),
          s = g.p.length / 3;
        for (const [a, b] of [
          [0, 0],
          [0.25, 0],
          [0.25, 0.25],
          [0, 0.25],
        ]) {
          const X = x + a,
            Z = z + b;
          point(
            g,
            X,
            H - 0.05 + 0.05 * sin(X * 1.3 + Z) + 0.04 * cos(Z * 2.1 - X * 0.7),
            Z,
            mix(0x86b845, 0xa8d04c, 0.5 + 0.5 * sin(X * 1.9) * cos(Z * 1.7)),
          );
        }
        quad(g, s, s + 3, s + 2, s + 1);
      }
    for (let i = 4; i < n - 3; i++) {
      const near = map.signs.some(
        (s) => id(s.x, s.z) === 0x1a0 && abs(s.x - line[i][0]) < 0.62 && line[i][1] > 3,
      );
      for (const [k, h] of [
        [8, 0.8],
        [17, 1.57],
        [23, 2.12],
      ]) {
        if (random() < 0.42) continue;
        const [x, y, z] = pos(i, k),
          r = random();
        if (r < 0.3)
          crown(x, y - 0.06, z - 0.12, range(0.16, 0.28), range(0.16, 0.3), range(0.14, 0.22), 0.12);
        else if (r < 0.62) rosette(x, y - 0.02, z - 0.06, range(0.16, 0.3), 8);
        else if (r < 0.8)
          for (let j = 0; j < 4; j++)
            blossom(
              x + jitter(0.15),
              y + range(0.05, 0.12),
              z + jitter(0.1),
              range(0.06, 0.09),
              petals[(k + floor(i / 9)) % 5],
            );
        // Trailing runners spill to the bench below.
        if (random() < 0.32 && !(near && k === 8)) {
          const len = range(0.25, 0.6),
            nodes = [];
          for (let j = 0; j <= 5; j++) {
            const u = x + 0.05 * sin(j * 1.4 + i),
              v = z + 0.1 + 0.012 * j,
              w = y - (len * j) / 5;
            nodes.push([u, w, v, 0.013]);
            if (j)
              for (const s of sides)
                leaf(
                  u,
                  w,
                  v,
                  s > 0 ? 0.5 : 2.6,
                  0.12 * (1.3 - j * 0.12),
                  -0.08,
                  0.045,
                  0.04,
                  greens[1 + ((j + i) % 4)],
                );
          }
          sweep(nodes, 0.013, 0x56773a, 5);
        }
      }
      if (random() < 0.3 && !near && line[i][1] > 3) {
        const [x, , z] = pos(i, 0),
          r = range(0.1, 0.24);
        chip(x, -0.04, z + 0.03, r, r * range(0.8, 1.3), r * 0.8, pick(tuff), 8);
        if (random() < 0.5) rosette(x + 0.2, 0, z + 0.06, 0.2, 6);
      }
    }
    for (const [x, z, s] of [
      [47.6, 1.2, 0.5],
      [50.4, 0.9, 0.7],
      [53.1, 1.4, 0.6],
      [55.4, 2.4, 0.55],
      [58, 2.2, 0.62],
      [57.1, 3.6, 0.36],
      [51.9, 1.9, 0.34],
    ]) {
      crown(x, H - 0.05, z, s * 1.1, s * 1.3, s, 0.2);
      if (s > 0.5)
        for (let j = 0; j < 9; j++)
          blossom(
            x + s * jitter(0.9),
            H + s * range(0.7, 1.2),
            z + s * range(0.2, 0.9),
            0.08,
            j % 3 ? cream : rose,
          );
    }
    for (let i = 0; i < 620; i++) {
      const x = range(46.8, 58.2),
        z = range(0.4, x < 55 ? 2.3 : 4.3),
        a = tau * random(),
        l = range(0.08, 0.18),
        c = pick([0x6fa93f, 0x93c647, 0xb7da55]);
      for (let q = 0; q < 4; q++)
        leaf(x, H - 0.03, z, a + q * 1.6, l * 0.5, l, 0.018, 0.01, c, [0.1, 1, 0.1]);
      if (i % 9 === 0) blossom(x, H + 0.12, z, 0.075, petals[floor(x / 2.5) % 5]);
    }
    for (const { x, z } of map.signs) if (id(x, z) === 0x1a0) hollow(x, z + 0.47);
  }
  // Secret Power reads the face just above the path: a cool cleft inside a
  // ring of split stones, small enough to look sealed until it is opened.
  function hollow(x, z) {
    const g = cell(x, z),
      n = 18,
      m = point(g, x, 0.36, z - 0.02, 0x3a2438);
    const s = g.p.length / 3;
    for (let j = 0; j <= n; j++) {
      const a = (PI * j) / n,
        r = 0.31 + 0.02 * sin(5 * a);
      point(g, x - r * cos(a), 0.06 + 0.62 * sin(a) ** 0.8, z + 0.03, 0x4e2e3c);
      point(g, x - (r + 0.1) * cos(a), 0.05 + 0.74 * sin(a) ** 0.8, z + 0.1, 0x8b4b3f);
    }
    for (let j = 0; j < n; j++) {
      g.i.push(m, s + 2 * j + 2, s + 2 * j);
      quad(g, s + 2 * j, s + 2 * j + 2, s + 2 * j + 3, s + 2 * j + 1);
    }
    g.i.push(m, s, s + 2 * n);
    sweep(
      [
        [x - 0.1, 0.08, z + 0.05],
        [x + 0.05, 0.24, z + 0.06],
        [x - 0.04, 0.38, z + 0.06],
        [x + 0.08, 0.58, z + 0.06, 0.008],
      ],
      0.022,
      0x9b5a86,
      5,
    );
    for (let j = 0; j <= 8; j++) {
      const a = (PI * j) / 8,
        r = range(0.12, 0.15);
      chip(
        x - 0.4 * cos(a),
        0.02 + 0.68 * sin(a) ** 0.85 - 0.07,
        z + 0.07,
        r,
        0.17 + 0.03 * sin(j * 3),
        0.13,
        pick([0xd98755, 0xe7a268, 0xc97450]),
        8,
      );
    }
    for (const u of sides) {
      rosette(x + 0.5 * u, 0, z + 0.1, 0.22, 7);
      blossom(x + 0.46 * u, 0.17, z + 0.2, 0.07, cream);
    }
  }
  bluff();

  // ---- standing stones --------------------------------------------------
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++)
      if (id(x, z) === 0xe0) {
        const r = range(0.38, 0.45),
          h = range(0.5, 0.68),
          tone = pick([0x9a8f93, 0xa89a8f, 0x8c8b97]);
        mound(
          x,
          -0.05,
          z,
          r,
          h,
          r * 0.9,
          [
            [0, 1.02, mix(tone, ink, 0.55)],
            [0.16, 1.08, mix(tone, bark, 0.35)],
            [0.42, 1, tone],
            [0.5, 0.93, mix(tone, ink, 0.3)],
            [0.56, 0.96, tone],
            [0.8, 0.76, mix(tone, straw, 0.3)],
            [1, 0.36, mix(tone, straw, 0.45)],
          ],
          11,
          0.1,
          jitter(0.08),
        );
        for (let j = 0; j < 5; j++) {
          const a = 1.3 * j + x,
            q = range(0.08, 0.16);
          chip(x + 0.4 * cos(a), -0.03, z + 0.34 * sin(a), q, q * 1.1, q * 0.8, mix(tone, cream, 0.12), 7);
        }
        for (let j = 0; j < 4; j++)
          rosette(x - 0.08 + jitter(0.16), h * 0.86, z - 0.05 + jitter(0.14), range(0.1, 0.16), 5);
        rosette(x - 0.3, 0, z + 0.28, 0.2, 7);
        rosette(x + 0.33, 0, z + 0.2, 0.16, 6);
        blossom(x + 0.3, 0.12, z + 0.33, 0.07, pick(petals));
      }

  // ---- woods ------------------------------------------------------------
  const blossomTones = [0x8a5a5e, 0xd9767c, 0xfb9793, 0xffbda9, 0xffe6cf];
  const creamTones = [0x7a8a48, 0xb9b765, 0xf3cf9f, 0xffe3c4, 0xfff4e4];
  const limeTones = [0x3c743a, 0x6ea22f, 0x9cc93a, 0xc4de4d, 0xe5ee7d];
  // Orchard trees: a forked, flared bole and separate pads of leaf, with
  // enough sky between the pads to see the boughs carrying them.
  function orchard(x, z, s, tones, fruits) {
    const a0 = tau * random(),
      lean = jitter(0.12) * s;
    sweep(
      [
        [x, -0.05, z, 0.2 * s],
        [x + 0.02, 0.12 * s, z, 0.13 * s],
        [x + lean, 0.62 * s, z, 0.1 * s, walnut],
        [x + lean * 1.4, 1.05 * s, z, 0.085 * s, walnut],
      ],
      0.1,
      bark,
      9,
    );
    for (let j = 0; j < 5; j++) {
      const a = a0 + (j * tau) / 5;
      rod(
        [x, 0.1 * s, z, 0.075 * s],
        [x + 0.34 * s * cos(a), -0.02, z + 0.3 * s * sin(a), 0.022 * s],
        0.05,
        bark,
        6,
      );
    }
    const pads = [[0, 1.62, 0, 0.74]];
    for (let j = 0; j < 5; j++) {
      const a = a0 + (j * tau) / 5 + jitter(0.2);
      pads.push([0.72 * cos(a), 1.08 + 0.2 * (j % 2), 0.6 * sin(a), range(0.52, 0.64)]);
    }
    for (const [u, y, v, r] of pads) {
      const X = x + lean + u * s,
        Z = z + v * s,
        R = r * s;
      sweep(
        [
          [x + lean, 0.6 * s, z, 0.075 * s],
          [x + lean + 0.5 * u * s, (0.55 + 0.3 * y) * s, z + 0.5 * v * s, 0.055 * s],
          [X, y * s, Z, 0.03 * s],
        ],
        0.05,
        walnut,
        6,
      );
      crown(X, (y - 0.16) * s, Z, R, R * 0.86, R * 0.9, 0.19 * sqrt(s), tones, 0.72);
      if (fruits)
        for (let j = 0; j < 4; j++) {
          const a = j * 1.7 + a0 + u * 3;
          fruit(
            X + R * 0.82 * cos(a),
            (y + 0.02 + 0.12 * (j % 2)) * s,
            Z + R * 0.78 * abs(sin(a)) + 0.02,
            0.085 * sqrt(s),
            fruits,
          );
        }
    }
  }
  const planted = [];
  const clearOf = (x, z, r) => planted.every(([u, v, q]) => hypot(x - u, (z - v) * 1.12) > r + q);
  function plant(x, z, want, kind) {
    const gap = gapTo(x, z);
    let s = min(want, (gap + 0.36) / (kind ? 2.15 : 2), sight(x, z, min(2.2, 1.9 * want)) / 4.15);
    if (live.some(([u, v]) => abs(u - x) < 2.7 * s + 0.5 && z > v - 1.7 && z - v < 3.8 * s + 0.5))
      s = min(s, 0.42);
    for (const [u, v] of live)
      if (z > v + 0.2 && abs(u - x) < 2.2 * s + 0.4) s = min(s, (0.1 + 0.95 * (z - v)) / 4.2);
    if (s < 0.24 || !clearOf(x, z, 0.78 * s)) return false;
    planted.push([x, z, 0.78 * s]);
    if (kind) orchard(x, z, min(1.5, s * 1.75), ...kind);
    else tree(x, z, s);
    return true;
  }
  const kinds = [[blossomTones], [creamTones], [limeTones, tomato], [limeTones, amber], [greens, rose]];
  // Fixed accents first, then fill from the deepest wood out to the fringe.
  for (const [x, z, s, k] of [
    [22, 1.2, 0.9, 0],
    [25, 1.4, 0.7, 2],
    [28.4, 2.9, 0.95, 3],
    [32.6, 3.7, 0.8, 0],
    [30.6, 5.1, 0.62, 1],
    [7, 3.6, 0.9, 0],
    [4.4, 5.6, 0.72, 2],
    [1.4, 6.6, 0.7, 1],
    [37.6, 1, 0.8, 1],
    [10.5, 8.85, 0.45, 2],
    [33.1, 11.9, 0.5, 0],
    [44.5, 12.2, 0.6, 2],
    [60.8, 4.4, 0.72, 0],
    [62.2, 2.6, 0.9, 1],
    [71.6, 8.5, 0.56, 3],
    [86.3, 3, 0.8, 0],
    [89.4, 7.6, 0.6, 2],
    [94.6, 7.2, 0.9, 1],
    [98.4, 8.2, 0.8, 0],
    [104.6, 10.6, 0.75, 2],
    [112.6, 10.3, 0.7, 0],
    [126.4, 11.4, 0.66, 1],
    [133, 9.2, 0.72, 0],
    [132, 12.6, 0.5, 2],
    [135.7, 15.6, 0.5, 3],
    [131, 15.6, 0.5, 0],
    [93.4, 17.1, 0.5, 1],
    [73, 18.5, 0.5, 0],
    [34.4, 17.4, 0.5, 2],
    [2.4, 13.9, 0.62, 0],
    [6.4, 16.6, 0.62, 3],
  ])
    plant(x, z, s, kinds[k]);
  const spots = [];
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++)
      if (wood(x, z)) {
        const u = x + jitter(0.3),
          v = z + jitter(0.24);
        spots.push([u, v, gapTo(u, v) + range(0, 0.6)]);
      }
  spots.sort((a, b) => b[2] - a[2]);
  for (const [x, z] of spots) plant(x, z, range(0.72, 1.08), random() < 0.13 ? pick(kinds) : 0);
  // Beyond the map: rising groves north of the inland half, a headland by
  // the sea, and the southern canopy under the lower edge of the screen.
  for (let x = -2; x < 94; x += 2.5) {
    plant(x + jitter(0.5), -1.9 + jitter(0.4), range(0.85, 1.15));
    if (x < 68) {
      plant(x + 1.2 + jitter(0.5), -4.6 + jitter(0.5), range(1.15, 1.5));
      plant(x + jitter(0.5), -7.8 + jitter(0.7), range(1.4, 1.8));
    }
  }
  for (let j = 0; j < 3; j++)
    for (let x = -1; x < 142; x += 2.7 + j * 0.4)
      plant(x + jitter(0.5), 20.9 + 2.5 * j + jitter(0.35), range(0.62, 0.78) + 0.17 * j);
  for (let z = 8.6; z < 25; z += 2.5)
    for (let j = 0; j < 3; j++)
      plant(141.2 + 2.8 * j + jitter(0.4), z + jitter(0.5), range(0.7, 0.85) + 0.16 * j);

  for (let i = 0; i < 300; i++) {
    const east = i > 265,
      x = east ? range(140, 142) : range(-3, 143),
      z = east ? range(10, 20) : range(19.8, 23.8);
    crown(
      x,
      -0.12,
      z,
      range(0.6, 0.95),
      range(0.5, 0.95),
      range(0.5, 0.8),
      0.32,
      random() < 0.2 ? limeTones : greens,
      0.6,
    );
  }

  // Route 122's sea runs behind the eastern woods. Give the last trees a
  // grassy headland to stand on, with a tumbled foot at the waterline.
  for (let x = 68; x < 96; x += 2) {
    const g = cell(x + 1, -2, true),
      k = g.p.length / 3,
      edge = (u) => -3.5 - 0.35 * sin(u * 0.9) - 0.2 * sin(u * 2.3);
    for (const u of [x, x + 1, x + 2])
      for (const [z, y, c] of [
        [-0.47, -0.004, 0x86bb4e],
        [-1, 0.05, 0x7db04a],
        [edge(u), 0.07, 0x7cae4a],
        [edge(u) - 0.3, -0.12, 0x9a7a5c],
      ])
        point(g, u, y, z, c);
    for (let i = 0; i < 2; i++)
      for (let j = 0; j < 3; j++)
        quad(g, k + 4 * i + j, k + 4 * i + j + 4, k + 4 * i + j + 5, k + 4 * i + j + 1);
    for (let j = 0; j < 4; j++) {
      const u = x + 0.25 + j * 0.5,
        q = range(0.26, 0.42);
      mound(
        u,
        -0.1,
        edge(u) - 0.1,
        q,
        range(0.35, 0.6),
        q * 0.85,
        [
          [0, 1.04, 0x35566a],
          [0.3, 1.03, 0x54566f],
          [0.55, 0.94, 0x9b8290],
          [1, 0.4, 0xc4a797],
        ],
        9,
        0.1,
      );
    }
    crown(x + range(0, 2), -0.05, range(-3.1, -1), range(0.6, 0.9), range(0.6, 1), 0.7, 0.3);
    crown(x + range(0, 2), -0.05, range(-1.4, -0.7), range(0.5, 0.7), range(0.5, 0.8), 0.5, 0.27);
  }

  // Leafy hems. No solid cell facing the player is left as a bare edge.
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      if (!wood(x, z)) continue;
      const n = open(x, z - 1),
        s = open(x, z + 1),
        e = open(x + 1, z),
        w = open(x - 1, z);
      const shore = wet(x, z - 1) || wet(x + 1, z) || wet(x - 1, z) || wet(x, z + 1);
      const hem = n || s || e || w || shore;
      if (!hem) {
        if ((x + z) % 2 && sight(x, z, 0.4) > 1)
          crown(
            x + jitter(0.2),
            -0.08,
            z + jitter(0.2),
            range(0.48, 0.66),
            range(0.5, 0.85),
            0.55,
            0.27,
            greens,
            0.75,
          );
        else rosette(x + jitter(0.3), 0, z + jitter(0.3), range(0.3, 0.46), 8);
        continue;
      }
      const h = min(sight(x, z, 0.4) * 0.8, range(0.44, 0.8)),
        k = random();
      const tones = k < 0.12 ? limeTones : greens;
      crown(
        x + (e ? -0.05 : w ? 0.05 : jitter(0.1)),
        -0.06,
        z + (s ? -0.08 : 0),
        range(0.43, 0.5),
        h,
        range(0.38, 0.46),
        0.21,
        tones,
      );
      if (e || w || k < 0.5)
        crown(
          x + jitter(0.26),
          -0.05,
          z + (s ? 0.12 : jitter(0.14)),
          range(0.24, 0.32),
          h * range(0.5, 0.72),
          0.25,
          0.17,
          random() < 0.3 ? limeTones : tones,
        );
      if (k > 0.55) {
        const c = petals[(floor(x / 7) + z) % 5];
        for (let j = 0; j < 6; j++) {
          const a = range(0.1, 3.04);
          blossom(x + 0.4 * cos(a), h * range(0.35, 0.85), z - 0.05 + 0.39 * sin(a), range(0.055, 0.085), c);
        }
      } else if (k < 0.24)
        for (let j = 0; j < 4; j++) {
          const a = range(0.3, 2.8);
          fruit(
            x + 0.42 * cos(a),
            h * range(0.4, 0.75),
            z - 0.06 + 0.43 * sin(a),
            0.055,
            pick([tomato, berry, amber]),
          );
        }
      if (s) for (let j = 0; j < 2; j++) rosette(x + jitter(0.42), 0, z + 0.36, range(0.18, 0.3), 7);
    }

  // ---- fences, trellis and arbors ---------------------------------------
  const isFence = (t) => [0x140, 0x141, 0x142, 0x132, 0x133, 0x139, 0x148, 0x149].includes(t);
  function post(x, z, h, cap = true) {
    slab(x, h * 0.5 - 0.03, z, 0.13, h + 0.06, 0.13, 0xe9d3a4);
    slab(x, 0.07, z, 0.19, 0.16, 0.19, 0xa77a5c);
    if (cap) {
      slab(x, h + 0.02, z, 0.18, 0.05, 0.18, cedar);
      oval(x, h + 0.1, z, 0.075, 0.075, 0.075, tomato, 9);
    }
  }
  function climber(x, z, y0, y1, c, n = 7) {
    for (let j = 0; j < n; j++) {
      const t = j / (n - 1),
        a = j * 2.4,
        y = lerp(y0, y1, t);
      leaf(
        x + 0.07 * cos(a),
        y,
        z + 0.08 + 0.03 * sin(a),
        a,
        range(0.12, 0.19),
        range(-0.03, 0.08),
        0.055,
        0.05,
        greens[1 + (j % 4)],
      );
      if (j % 2) blossom(x + 0.1 * cos(a), y + 0.05, z + 0.13, range(0.05, 0.075), c);
    }
  }
  // Round-headed pickets on two rails. Roses thread every other bay.
  function fence(x, z, u, v, h = 0.52) {
    const len = hypot(u - x, v - z),
      dx = (u - x) / len,
      dz = (v - z) / len,
      bays = max(1, round(len / 1.5));
    for (const y of [0.17, 0.38]) rod([x, y, z], [u, y, v], 0.028, 0xd9b57f, 6);
    for (let i = 0; i <= bays; i++) {
      const t = (i * len) / bays,
        X = x + dx * t,
        Z = z + dz * t;
      post(X, Z, h + 0.06);
      if (i % 2 === 0) {
        rosette(X + 0.1, 0, Z + 0.12, 0.2, 7);
        climber(X, Z, 0.1, h, pick([rose, cream, 0xffa46e]), 6);
      }
      if (i === bays) break;
      const n = 6,
        step = len / bays / n;
      for (let j = 1; j < n; j++) {
        const q = t + j * step,
          a = x + dx * q + dz * 0.035,
          b = z + dz * q + dx * 0.035,
          k = h * (0.86 + 0.09 * sin((PI * j) / n));
        slab(
          a,
          k * 0.5,
          b,
          abs(dx) * 0.085 + abs(dz) * 0.036,
          k,
          abs(dz) * 0.085 + abs(dx) * 0.036,
          j % 2 ? ivory : 0xfbeccb,
          0.02,
        );
        oval(a, k, b, abs(dx) * 0.043 + abs(dz) * 0.02, 0.045, abs(dz) * 0.043 + abs(dx) * 0.02, ivory, 6);
      }
      if (random() < 0.45) {
        const q = t + (len / bays) * range(0.35, 0.65),
          a = x + dx * q,
          b = z + dz * q;
        crown(
          a + dz * 0.02,
          -0.04,
          b + 0.05,
          abs(dx) * 0.34 + 0.14,
          h * range(0.6, 0.9),
          abs(dz) * 0.34 + 0.13,
          0.14,
        );
        const c = pick([rose, cream, 0xffa46e]);
        for (let j = 0; j < 6; j++)
          blossom(
            a + jitter(0.13 + 0.25 * abs(dx)),
            h * range(0.35, 0.85),
            b + 0.17 + jitter(0.03),
            0.065,
            c,
          );
      }
    }
  }
  fence(9, 0.6, 9, 11);
  fence(9, 11, 19.3, 11);
  fence(23.72, 11, 26, 11);
  fence(26, 11, 26, 0.6);
  fence(10, 2, 10, 7);
  fence(10, 7, 12.35, 7);
  fence(16.65, 7, 19, 7);
  fence(19, 7, 19, 2);
  fence(12.7, 17, 23.4, 17, 0.46);
  fence(25.6, 17, 30.35, 17, 0.46);
  post(11.32, 17, 0.54);
  fence(10.4, 17, 11.3, 17, 0.46);

  // Behind the back row of plots: a fan trellis with trained cordons. It is
  // open work, so the walk along the north fence can still be seen through it.
  for (let i = 0; i < 4; i++) {
    const x0 = 10 + i * 2.25,
      x1 = x0 + 2.25,
      z = 2;
    post(x0, z, 0.98);
    if (i === 3) post(x1, z, 0.98);
    for (const y of [0.12, 0.92]) rod([x0, y, z], [x1, y, z], 0.03, 0xe3c48f, 6);
    for (let j = -3; j < 8; j++)
      for (const s of sides) {
        const a = x0 + 0.32 * j,
          b = a + 0.8,
          lo = max(x0, a),
          hi = min(x1, b);
        if (hi <= lo) continue;
        const f = (x) => 0.12 + (0.8 * (x - a)) / 0.8,
          y = (x) => (s > 0 ? f(x) : 1.04 - f(x));
        rod([lo, y(lo), z + 0.012 * s], [hi, y(hi), z + 0.012 * s], 0.014, 0xf3dfb4, 5);
      }
    const cx = (x0 + x1) / 2,
      c = [tomato, amber, 0x7755bd, rose][i];
    sweep(
      [
        [cx, 0, z + 0.06, 0.05],
        [cx + 0.03, 0.45, z + 0.07, 0.036],
        [cx, 0.88, z + 0.06, 0.018],
      ],
      0.04,
      walnut,
      7,
    );
    for (const y of [0.32, 0.56, 0.8])
      for (const s of sides) {
        const l = 1.02 - 0.35 * y;
        sweep(
          [
            [cx, y - 0.08, z + 0.07, 0.024],
            [cx + s * l * 0.5, y, z + 0.09, 0.02],
            [cx + s * l, y + 0.05, z + 0.07, 0.01],
          ],
          0.02,
          walnut,
          5,
        );
        for (let j = 1; j <= 5; j++) {
          const u = cx + (s * l * j) / 5.2;
          for (let k = 0; k < 4; k++)
            leaf(
              u,
              y + 0.02,
              z + 0.09,
              k * 1.7 + j,
              0.15,
              range(-0.04, 0.08),
              0.055,
              0.05,
              greens[1 + ((j + k) % 4)],
            );
          if ((j + round(y * 9)) % 2) fruit(u, y - 0.055, z + 0.15, 0.052, c);
        }
      }
  }
  // Bent-hazel arbors: two slender hoops, open lattice between, and leaf
  // gathered at the shoulders. Their crowns stay above a trainer's hat.
  // Drooping wisteria on the seaward arbor. Layer folded petals around
  // a curved stem, tapering from violet shoulders to pale unopened tips.
  function raceme([x, y, z], length, lean) {
    const axis = (t) => [x + lean * t * t, y - length * t, z + 0.095 * sin(2 * t)];
    sweep([axis(0), axis(0.25), axis(0.5), axis(0.75), axis(1)], 0.012, pine, 5);
    for (let i = 0; i < 17; i++) {
      const t = i / 17,
        [u, h, v] = axis(t),
        r = (1 - 0.79 * t) * (0.126 + 0.019 * sin(i * 4));
      const c = mix(i % 3 ? 0x8661cf : 0x6546aa, 0xffdefa, t * t);
      leaf(u, h, v, i * 2.4 + x, r, -0.09 + 0.025 * t, 0.61 * r, 0.036, c);
    }
    oval(...axis(1), 0.027, 0.046, 0.027, 0xffe6ff, 5);
  }
  function arbor(x, z, w, h, c, tones = greens, wood = 0xd7a86b, flowering = false) {
    const at = (t, q) => {
      const a = PI * t;
      return [x - w * cos(a) * (1 + 0.05 * sin(a)), h * (0.6 * min(1, sin(a) * 2.4) + 0.4 * sin(a)), z + q];
    };
    for (const q of [-0.2, 0.2]) {
      const hoop = [];
      for (let i = 0; i <= 24; i++) hoop.push([...at(i / 24, q), 0.036 + 0.014 * abs(1 - i / 12)]);
      sweep(hoop, 0.04, wood, 7);
    }
    for (let i = 1; i < 18; i++) {
      const t = i / 18,
        a = at(t, -0.23),
        b = at(t, 0.23);
      rod(a, b, 0.017, 0xf1d3a0, 5);
    }
    for (const s of sides) {
      const X = x + s * w;
      chip(X, -0.03, z, 0.2, 0.13, 0.33, 0xb98463, 9);
      crown(X + s * 0.03, -0.02, z + 0.02, 0.21, 0.42, 0.3, 0.14, tones);
      for (let i = 0; i < 34; i++) {
        const t = 0.02 + 0.42 * (i / 34) ** 1.1,
          p = at(s > 0 ? 1 - t : t, jitter(0.24));
        for (let k = 0; k < 3; k++)
          leaf(
            p[0] + jitter(0.07),
            p[1] + jitter(0.05),
            p[2] + 0.04,
            tau * random(),
            range(0.14, 0.22),
            range(-0.13, 0.05),
            0.065,
            0.055,
            tones[1 + ((i + k) % 4)],
          );
        if (i % 2)
          blossom(p[0] + jitter(0.08), p[1] + 0.04, p[2] + 0.1, range(0.06, 0.09), i % 6 === 1 ? cream : c);
      }
    }
    if (flowering) {
      for (const [t, l, lean] of [
        [0.177, 0.42, -0.08],
        [0.22, 0.65, 0.065],
        [0.264, 0.36, 0.07],
        [0.312, 0.46, 0.04],
        [0.695, 0.32, -0.05],
        [0.757, 0.59, 0.065],
        [0.807, 0.41, 0.1],
      ]) {
        const p = at(t, 0.2);
        raceme(p, l, lean);
        for (let i = 0; i < 5; i++)
          leaf(...p, i * 2.4 + l, 0.22, 0.045 * cos(i), 0.076, 0.084, i % 2 ? jade : greens[3]);
      }
    }
    for (const t of [0.4, 0.5, 0.6]) {
      // a few hanging racemes at the crown
      const p = at(t, 0.2);
      for (let j = 0; j < 4; j++)
        blossom(p[0] + jitter(0.03), p[1] - 0.05 - 0.06 * j, p[2], 0.06 - 0.009 * j, mix(c, cream, j * 0.2));
      for (let k = 0; k < 4; k++)
        leaf(p[0], p[1] + 0.02, p[2], k * 1.6, 0.15, 0.03, 0.055, 0.04, tones[2 + (k % 3)]);
    }
  }
  arbor(21.55, 11, 2.1, 2.15, rose);
  arbor(92, 6.35, 0.72, 1.72, 0xffc46b, limeTones);
  for (const x of [11.32, 12.7]) {
    crown(x, -0.03, 17.05, 0.24, 0.4, 0.22, 0.14);
    climber(x, 17.1, 0.15, 0.52, 0xffa46e, 8);
  }
  // Obelisks mark the inner gate and stay clear of the plant sightlines.
  for (const x of [12.42, 16.58]) {
    for (const s of sides)
      for (const q of sides)
        rod([x + 0.17 * s, 0, 7 + 0.17 * q], [x + 0.02 * s, 1.18, 7 + 0.02 * q], 0.022, 0xf0d5a2, 5);
    for (const [y, r] of [
      [0.32, 0.13],
      [0.62, 0.09],
      [0.9, 0.055],
    ])
      for (const s of sides) {
        rod([x - r, y, 7 + s * r], [x + r, y, 7 + s * r], 0.015, 0xf0d5a2, 5);
        rod([x + s * r, y, 7 - r], [x + s * r, y, 7 + r], 0.015, 0xf0d5a2, 5);
      }
    oval(x, 1.25, 7, 0.08, 0.09, 0.08, tomato, 9);
    crown(x, -0.03, 7, 0.24, 0.26, 0.24, 0.13);
    for (let i = 0; i < 16; i++) {
      const t = i / 16,
        a = i * 1.05,
        r = 0.2 * (1 - t * 0.85),
        p = [x + r * cos(a), 0.12 + t * 0.95, 7 + r * sin(a)];
      leaf(...p, a, 0.15, -0.02, 0.05, 0.05, greens[1 + (i % 4)]);
      leaf(...p, a + 2, 0.12, 0.03, 0.05, 0.05, greens[2 + (i % 3)]);
      if (i % 3 === 1) blossom(p[0] + 0.03 * cos(a), p[1] + 0.03, p[2] + 0.05, 0.065, 0x9f8cf2);
    }
  }

  // ---- berry beds -------------------------------------------------------
  // Only the tilled soil and its kerb live here. Seedlings, blossom, fruit
  // and watering all come from the save.
  for (const [x, n, z] of plots) {
    const cx = x + (n - 1) / 2,
      w = n / 2 + 0.02,
      g = cell(cx, z),
      N = 40,
      rings = [
        [1.0, -0.03, 0x54352c],
        [0.96, 0.035, 0x70442f],
        [0.84, 0.05, 0x8a5638],
        [0.45, 0.052, 0x94603d],
      ];
    let last;
    for (const [r, y, c] of rings) {
      const s = g.p.length / 3;
      for (let i = 0; i < N; i++) {
        const a = (tau * i) / N,
          X = Math.sign(cos(a)) * abs(cos(a)) ** 0.55,
          Z = Math.sign(sin(a)) * abs(sin(a)) ** 0.62;
        point(
          g,
          cx + w * r * X,
          y + 0.012 * sin(9 * a),
          z + 0.03 + 0.43 * r * Z,
          c,
          1 + 0.1 * sin(7 * a + r * 5),
        );
      }
      if (last !== undefined) join(g, last, s, N);
      last = s;
    }
    cap(g, last, N, true);
    for (let i = 0; i < n * 26; i++) {
      // crumbs and straw mulch
      const u = cx + jitter(w * 0.86),
        v = z + 0.03 + jitter(0.32),
        r = range(0.018, 0.045);
      if (i % 4) chip(u, 0.04, v, r, r * 0.7, r * 0.8, pick([0x7b4b34, 0xa36b45, 0x5f3b2e]), 5);
      else slab(u, 0.057, v, range(0.09, 0.17), 0.01, 0.013, pick([0xe9c67a, 0xf6dc98]), 0.004, jitter(1.2));
    }
    const kerb = round((w * 4 + 1.72) / 0.215);
    for (let i = 0; i < kerb; i++) {
      const a = (tau * i) / kerb,
        X = Math.sign(cos(a)) * abs(cos(a)) ** 0.55,
        Z = Math.sign(sin(a)) * abs(sin(a)) ** 0.62;
      chip(
        cx + w * 1.0 * X,
        -0.03,
        z + 0.03 + 0.45 * Z,
        range(0.075, 0.105),
        range(0.085, 0.115),
        range(0.06, 0.08),
        pick([0xd9a877, 0xc68d64, 0xe9c493, 0xb97f5e]),
        7,
      );
    }
    // Wooden plant labels at the head of each row.
    slab(cx - w + 0.14, 0.13, z - 0.33, 0.03, 0.25, 0.022, walnut, 0.008);
    slab(cx - w + 0.14, 0.25, z - 0.315, 0.17, 0.11, 0.026, ivory, 0.02);
    oval(cx - w + 0.14, 0.25, z - 0.298, 0.034, 0.036, 0.012, [tomato, 0x5b6fd0, amber][x % 3], 7);
  }

  // Bedding posies on their exact cells, low and open at the centre.
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++)
      if (id(x, z) === 4) {
        const c = petals[x % 5];
        for (let j = 0; j < 9; j++) rosette(x + jitter(0.33), 0, z + jitter(0.24), range(0.12, 0.19), 5);
        for (let j = 0; j < 13; j++)
          blossom(
            x + 0.34 * cos(j * 2.4) * sqrt(j / 13),
            range(0.1, 0.17),
            z + 0.26 * sin(j * 2.4) * sqrt(j / 13),
            range(0.07, 0.1),
            j % 4 ? c : cream,
          );
      }

  // ---- Berry Master's house ---------------------------------------------
  function house() {
    buildings?.push([22, 6]);
    const X = 22.5,
      F = 6.12; // wall centre and face
    const bay = (u, y, v, w, h, d, c, b) => slab(X + u, y, F + v, w, h, d, c, b);
    bay(0, 0.14, -1.76, 4.02, 0.34, 3.66, 0x99655a, 0.12);
    for (let i = 0; i < 13; i++)
      if (i < 3 || i > 5)
        chip(
          X - 1.92 + 0.32 * i,
          -0.03,
          F + 0.09,
          0.17,
          0.33 + 0.03 * sin(i * 4),
          0.09,
          pick([0xb98573, 0xa87465, 0xcd9a7f]),
          8,
        );
    bay(0, 1.02, -1.76, 3.84, 1.74, 3.5, 0xffca7c, 0.14);
    // Timber frame with warm infill and a lapped plank apron.
    for (const u of [-1.86, -1.12, 0.12, 0.72, 1.86]) {
      bay(u, 0.98, 0.03, 0.15, 1.76, 0.13, walnut);
      bay(u, 1.02, 0.1, 0.055, 1.62, 0.02, ochre);
    }
    for (const s of sides)
      for (let j = 0; j < 4; j++) bay(s * 1.92, 1, -0.55 - j * 0.95, 0.1, 1.75, 0.15, walnut);
    bay(0, 1.82, 0.03, 4, 0.16, 0.17, walnut);
    bay(0, 1.89, 0.08, 3.96, 0.05, 0.12, straw);
    bay(0.42, 1.4, 0.02, 0.5, 0.08, 0.09, cedar);
    for (let j = 0; j < 3; j++)
      bay(1.29, 0.4 + 0.12 * j, 0.05 + 0.012 * (2 - j), 1.02, 0.11, 0.06, j % 2 ? 0xcc8148 : 0xda9556, 0.02);
    // Rounded berry-red door at the warp, x=22.
    const D = -0.5;
    bay(D, 0.05, 0.24, 1.02, 0.1, 0.46, 0xb98463);
    bay(D, 0.115, 0.22, 0.9, 0.05, 0.38, 0xf1d2a0);
    const arch = (r, h, v, d, c) => {
      bay(D, h / 2 + 0.1, v, 2 * r, h, d, c, 0.03);
      disc(X + D, h + 0.1, F + v, r, d, c, 28);
    };
    arch(0.5, 1.1, 0.03, 0.15, walnut);
    arch(0.44, 1.1, 0.075, 0.12, straw);
    arch(0.385, 1.09, 0.11, 0.1, 0xb9343c);
    for (let j = -2; j <= 2; j++) bay(D + j * 0.148, 0.62, 0.166, 0.012, 1.0, 0.012, 0x7e2233, 0.004);
    for (const y of [0.36, 0.98]) bay(D - 0.12, y, 0.172, 0.5, 0.06, 0.025, ink, 0.01);
    disc(X + D, 1.2, F + 0.165, 0.17, 0.04, straw);
    disc(X + D, 1.2, F + 0.188, 0.13, 0.03, 0x8fd8d3);
    bay(D, 1.2, 0.21, 0.026, 0.27, 0.015, straw, 0.005);
    bay(D, 1.2, 0.21, 0.27, 0.026, 0.015, straw, 0.005);
    oval(X + D + 0.27, 0.7, F + 0.2, 0.045, 0.045, 0.045, amber, 9);
    // Greenhouse window with seedlings on the sill.
    bay(1.29, 1.16, 0.05, 1.02, 0.84, 0.14, walnut, 0.05);
    bay(1.29, 1.16, 0.1, 0.9, 0.72, 0.08, cream, 0.03);
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 2; j++)
        bay(1.01 + 0.28 * i, 1.33 - 0.33 * j, 0.145, 0.25, 0.3, 0.02, j ? 0x73c4c9 : 0xb5ece0, 0.01);
    for (let i = 0; i < 3; i++) slab(X + 0.95 + 0.28 * i, 1.36, F + 0.16, 0.03, 0.2, 0.008, ivory, 0.002, 0);
    bay(1.29, 0.72, 0.2, 1.14, 0.09, 0.32, cedar);
    bay(1.29, 0.775, 0.2, 1.18, 0.035, 0.36, straw);
    for (let i = 0; i < 5; i++) {
      const x = X + 0.85 + i * 0.22,
        z = F + 0.24;
      mound(
        x,
        0.78,
        z,
        0.085,
        0.15,
        0.085,
        [
          [0, 0.68, 0xb85a38],
          [0.78, 0.95, 0xd8734a],
          [0.8, 1.12, 0xe8875a],
          [1, 1.12, 0xe8875a],
          [1.01, 0.85, 0x5f3b2e],
        ],
        10,
        0,
      );
      rosette(x, 0.91, z, 0.13, 7);
      if (i % 2) blossom(x, 1.03, z + 0.03, 0.065, petals[i]);
      else fruit(x + 0.03, 1.02, z + 0.05, 0.04, tomato);
    }
    // Curved, swept roof with overlapping scalloped shingles.
    const W = 2.14,
      ridge = 3.02,
      eave = 1.84,
      zr = F - 1.78,
      reach = 2.14;
    const roof = (t, s) => [
      eave + (ridge - eave) * (1.32 * (1 - t) - 0.32 * (1 - t) ** 2) - 0.03 * sin(PI * t),
      zr + s * reach * t,
    ];
    for (const s of sides) {
      const under = cell(X, F),
        k = under.p.length / 3,
        n = 10;
      for (let i = 0; i <= n; i++) {
        const [y, z] = roof(i / n, s);
        for (const u of sides) point(under, X + u * W, y - 0.09, z, 0x6b3430);
      }
      for (let i = 0; i < n; i++) quad(under, k + 2 * i, k + 2 * i + 1, k + 2 * i + 3, k + 2 * i + 2);
      const courses = 11;
      for (let r = courses - 1; r >= 0; r--) {
        const band = r === 4,
          cols = 15,
          step = (2 * W) / cols;
        for (let c = 0; c <= cols; c++) {
          const x = X - W + step * (c + (r % 2 ? 0 : -0.5)) + step * 0.5;
          if (x < X - W - 0.01 || x > X + W + 0.01) continue;
          const t0 = r / courses,
            t1 = (r + 1.42) / courses,
            g = cell(x, F - (s > 0 ? 0 : 3)),
            q = g.p.length / 3;
          const hue = band
            ? pick([0xffe3a1, 0xffd98c])
            : pick([0xcf3f3c, 0xdc4c40, 0xc23640, 0xe05c48, 0xb92f3d]);
          for (let j = 0; j <= 4; j++) {
            const v = j / 4,
              t = min(1.04, lerp(t0, t1, v)),
              [y, z] = roof(t, s);
            const w = step * 0.52 * (v < 0.6 ? 1 : sqrt(max(0, 1 - ((v - 0.6) / 0.42) ** 2)));
            for (const u of [-1, 0, 1])
              point(
                g,
                clamp(x + u * w, X - W, X + W),
                y + 0.03 + 0.035 * v + (u ? 0 : 0.026),
                z,
                hue,
                (0.72 + 0.4 * v) * (u ? 0.95 : 1.06),
              );
          }
          for (let j = 0; j < 4; j++)
            for (let u = 0; u < 2; u++) {
              const a = q + 3 * j + u;
              quad(g, a, a + 3, a + 4, a + 1);
            }
        }
      }
    }
    for (let i = 0; i < 12; i++)
      rod(
        [X - W + i * 0.357, ridge + 0.07, zr],
        [X - W + 0.37 + i * 0.357, ridge + 0.07, zr],
        0.105,
        i % 2 ? 0xffe0a0 : 0xf6c67c,
        10,
      );
    for (const u of sides) {
      const gable = cell(X + u * 2, zr),
        k = point(gable, X + u * 1.94, ridge - 0.1, zr, 0xffd88f);
      point(gable, X + u * 1.94, eave - 0.05, zr + reach * 0.86, 0xf2bd73);
      point(gable, X + u * 1.94, eave - 0.05, zr - reach * 0.86, 0xf2bd73);
      gable.i.push(k, k + 1, k + 2);
      for (const s of sides) {
        const board = [];
        for (let i = 0; i <= 8; i++) {
          const [y, z] = roof(i / 8, s);
          board.push([X + u * (W + 0.02), y + 0.02, z, 0.058]);
        }
        sweep(board, 0.058, cream, 7);
        oval(...board.at(-1).slice(0, 3), 0.1, 0.1, 0.1, amber, 9);
      }
      oval(X + u * W, ridge + 0.08, zr, 0.15, 0.15, 0.15, tomato, 10);
      oval(X + u * W, ridge + 0.26, zr, 0.05, 0.07, 0.05, amber, 7);
    }
    const [ey, ez] = roof(1.02, 1);
    rod([X - W, ey - 0.05, ez], [X + W, ey - 0.05, ez], 0.05, cedar, 8);
    // Eyebrow dormer with the nursery's berry in stained glass.
    const [dy, dz] = [2.44, F - 0.46];
    disc(X + 0.55, dy, dz, 0.42, 0.5, 0xb92f3d, 28);
    disc(X + 0.55, dy, dz + 0.22, 0.4, 0.14, cream, 28);
    disc(X + 0.55, dy, dz + 0.27, 0.32, 0.1, spruce, 28);
    disc(X + 0.55, dy, dz + 0.3, 0.28, 0.06, 0x74c3c8, 28);
    disc(X + 0.49, dy + 0.07, dz + 0.318, 0.16, 0.05, 0xa9e6da, 20);
    for (const a of [0, PI / 2])
      rod(
        [X + 0.55 - 0.29 * cos(a), dy - 0.29 * sin(a), dz + 0.345],
        [X + 0.55 + 0.29 * cos(a), dy + 0.29 * sin(a), dz + 0.345],
        0.022,
        cream,
        6,
      );
    slab(X + 0.55, dy - 0.36, dz + 0.36, 0.8, 0.07, 0.24, cedar);
    for (let i = 0; i < 7; i++) {
      rosette(X + 0.28 + i * 0.09, dy - 0.33, dz + 0.42, 0.13, 5);
      blossom(X + 0.28 + i * 0.09, dy - 0.23, dz + 0.45, 0.055, i % 2 ? amber : cream);
    }
    for (let i = 0; i <= 10; i++) {
      const a = (PI * i) / 10;
      chip(
        X + 0.55 - 0.45 * cos(a),
        dy + 0.42 * sin(a) - 0.04,
        dz + 0.2,
        0.085,
        0.09,
        0.17,
        i % 2 ? 0xdc4c40 : 0xcf3f3c,
        7,
      );
    }
    // Stone chimney with a copper cowl.
    const [cy] = roof(0.42, -1);
    for (let j = 0; j < 6; j++)
      for (const u of sides)
        chip(
          X - 1.3 + u * 0.13,
          cy - 0.2 + 0.155 * j,
          zr - 0.7,
          0.17,
          0.17,
          0.2,
          pick([0xb18a80, 0xc39c8a, 0x9b7772]),
          7,
        );
    slab(X - 1.3, cy + 0.76, zr - 0.7, 0.62, 0.09, 0.5, 0x7c5650);
    oval(X - 1.3, cy + 0.86, zr - 0.7, 0.17, 0.12, 0.17, 0xc9713f, 10);
    // Porch hood on carved brackets, dressed with a fruiting vine.
    for (const s of sides) {
      const x = X + D + s * 0.62;
      rod([x, 1.38, F + 0.05], [x, 1.62, F + 0.44], 0.035, walnut, 6);
      sweep(
        [
          [x, 0.02, F + 0.24, 0.032],
          [x + 0.03 * s, 0.6, F + 0.26, 0.026],
          [x - 0.02 * s, 1.2, F + 0.24, 0.022],
          [x, 1.68, F + 0.36, 0.016],
        ],
        0.03,
        0x7a5a37,
        6,
      );
      for (let j = 0; j < 12; j++) {
        const y = 0.1 + j * 0.13,
          a = j * 2.4;
        leaf(x + 0.05 * cos(a), y, F + 0.29, a, 0.16, range(-0.04, 0.06), 0.06, 0.05, greens[1 + (j % 4)]);
        leaf(x + 0.04 * sin(a), y + 0.05, F + 0.31, a + 1.5, 0.14, -0.03, 0.055, 0.05, greens[2 + (j % 3)]);
        if (j % 4 === 2) fruit(x + 0.05 * cos(a), y, F + 0.36, 0.045, 0x7b58c9);
      }
      rosette(x + s * 0.05, 0, F + 0.3, 0.24, 8);
    }
    slab(X + D, 1.68, F + 0.29, 1.5, 0.06, 0.44, walnut);
    for (let i = 0; i < 7; i++)
      slab(
        X + D - 0.63 + i * 0.21,
        1.735 + 0.03 * sin((i * PI) / 6),
        F + 0.31,
        0.19,
        0.05,
        0.47,
        i % 2 ? 0xffe3a1 : 0xdc4c40,
        0.02,
      );
    // Rain barrel, stacked crates of harvest and a watering can.
    const bx = X + 1.72,
      bz = F + 0.28;
    mound(
      bx - 0.02,
      0,
      bz,
      0.19,
      0.46,
      0.17,
      [
        [0, 0.84, 0x7c4a35],
        [0.2, 0.97, cedar],
        [0.21, 1.03, ink],
        [0.29, 1.04, ink],
        [0.3, 1, 0xcd8450],
        [0.7, 1, cedar],
        [0.71, 1.03, ink],
        [0.79, 1.02, ink],
        [0.8, 0.97, 0xcd8450],
        [1, 0.88, cedar],
        [1.01, 0.76, 0x2d8791],
      ],
      14,
      0,
    );
    for (let i = 0; i < 2; i++) {
      const x = X + 0.42 + i * 0.42,
        z = F + 0.34;
      slab(x, 0.12, z, 0.36, 0.2, 0.26, 0x9a5c39);
      slab(x, 0.17, z + 0.135, 0.37, 0.06, 0.02, 0xe2aa68);
      slab(x, 0.07, z + 0.135, 0.37, 0.06, 0.02, 0xd5975a);
      for (let j = 0; j < 8; j++)
        fruit(
          x - 0.12 + 0.08 * (j % 4),
          0.24 + 0.02 * (j % 3),
          z - 0.06 + 0.11 * (j >> 2),
          0.05,
          [tomato, 0x5b6fd0][i],
        );
    }
    // Fruit weather vane over the ridge.
    const vx = X - 0.35;
    rod([vx, ridge + 0.1, zr], [vx, ridge + 0.62, zr], 0.022, ink, 6);
    rod([vx - 0.3, ridge + 0.42, zr], [vx + 0.3, ridge + 0.42, zr], 0.018, ochre, 6);
    leaf(vx + 0.24, ridge + 0.42, zr, 0, 0.2, 0, 0.09, 0.02, amber);
    fruit(vx, ridge + 0.7, zr, 0.1, tomato);
  }
  house();

  // Berry crest on the nursery board, and small gardens at all three signs.
  for (const { x, z } of map.signs)
    if (id(x, z) === 3) {
      sign(x, z);
      for (const s of sides) {
        rosette(x + s * 0.3, 0, z + 0.14, 0.24, 8);
        blossom(x + s * 0.27, 0.15, z + 0.23, 0.08, s < 0 ? amber : cream);
      }
      if (x < 30) {
        // A carved sprig: three berries under a pair of broad leaves.
        for (const s of sides)
          for (const [l, a] of [
            [0.3, 0.1],
            [0.24, 0.55],
          ])
            leaf(x, 1.12, z + 0.05, s > 0 ? a : PI - a, l, l * 0.62, 0.075, 0.05, greens[s > 0 ? 3 : 2]);
        rod([x, 1.02, z + 0.03], [x, 1.24, z + 0.04], 0.02, walnut, 6);
        fruit(x - 0.085, 1.1, z + 0.1, 0.062, tomato);
        fruit(x + 0.085, 1.1, z + 0.1, 0.062, 0x5b6fd0);
        fruit(x, 1.19, z + 0.08, 0.062, amber);
      } else {
        disc(x, 1.22, z + 0.02, 0.23, 0.07, spruce);
        disc(x, 1.22, z + 0.055, 0.19, 0.05, 0xffd68a);
        const g = cell(x, z);
        for (const [u, r, h, c] of [
          [-0.06, 0.1, 0.15, 0x597d92],
          [0.05, 0.12, 0.21, jade],
        ]) {
          const k = point(g, x + u - r, 1.1, z + 0.088, c);
          point(g, x + u + r, 1.1, z + 0.088, c);
          point(g, x + u, 1.1 + h, z + 0.09, c, 1.2);
          g.i.push(k, k + 1, k + 2);
        }
      }
    }

  // ---- water ------------------------------------------------------------
  // Pond planting hugs the corners and north rim. Pads float flush, so the
  // surface stays free for Surf from any bank.
  for (const [x, z, s] of [
    [33.75, 3.7, 1],
    [34.6, 3.44, 0.8],
    [36.1, 3.5, 0.9],
    [41.3, 3.42, 0.9],
    [41.72, 4.2, 0.7],
    [33.5, 6.2, 0.7],
    [33.55, 8.3, 0.8],
    [41.62, 8.5, 0.7],
    [38.6, 3.42, 0.6],
  ]) {
    for (let j = 0; j < 11 * s; j++) {
      const a = tau * random(),
        h = range(0.32, 0.62) * s,
        u = x + jitter(0.2),
        v = z + jitter(0.1);
      leaf(u, 0, v, a, h * 0.4, h, 0.028, h * 0.2, greens[1 + (j % 4)]);
      if (j % 4 === 0) {
        rod([u, 0, v], [u + 0.02, h * 1.1, v], 0.011, 0x6c9a3a, 5);
        oval(u + 0.02, h * 1.12, v, 0.026, 0.075, 0.026, 0x8a4c30, 7);
      } else if (j % 4 === 2) {
        blossom(u, h * 0.9, v, 0.075, 0x8f86f0);
        blossom(u + 0.03, h * 0.72, v + 0.03, 0.06, 0xb9b0ff);
      }
    }
    rosette(x, 0, z + 0.08, 0.2, 6);
  }
  function pad(x, z, r, bloom) {
    const g = cell(x, z),
      n = 18,
      a0 = tau * random(),
      m = point(g, x, 0.022, z, 0x9fd05a);
    for (let i = 0; i <= n; i++) {
      const a = a0 + 0.22 + ((tau - 0.44) * i) / n;
      point(g, x + r * cos(a), 0.03 + 0.008 * sin(5 * a), z + r * 0.93 * sin(a), i % 3 ? 0x4c9b46 : 0x6db54c);
    }
    for (let i = 0; i < n; i++) g.i.push(m, m + i + 2, m + i + 1);
    if (bloom)
      for (const [q, k] of [
        [0.12, cream],
        [0.075, rose],
      ])
        for (let i = 0; i < 8; i++) {
          const a = (i * tau) / 8 + q * 9;
          leaf(x, 0.035, z, a, q, q * 0.75, q * 0.3, 0.01, k);
        }
  }
  for (const [x, z, r, b] of [
    [34.5, 4.35, 0.2, 1],
    [34.95, 4.6, 0.15],
    [34.4, 4.85, 0.14],
    [36.4, 4.3, 0.17],
    [36.8, 4.45, 0.2, 1],
    [40.7, 4.4, 0.21, 1],
    [41.1, 4.8, 0.16],
    [40.4, 4.75, 0.12],
    [34.3, 7.9, 0.2],
    [34.75, 8.1, 0.16, 1],
    [41, 7.9, 0.2, 1],
    [40.6, 8.15, 0.14],
    [38.1, 6.2, 0.18, 1],
    [38.5, 6.4, 0.13],
    [37.7, 6.5, 0.14],
  ])
    pad(x, z, r, b);

  // ---- Mt. Pyre causeway -------------------------------------------------
  // Smaller cousins of the landing lights. A flared copper canopy,
  // amber paper between dark ribs and a narrow turned brass finial.
  function lantern(x, y, z, s) {
    slab(x, y, z, 0.3 * s, 0.07 * s, 0.3 * s, spruce);
    mound(
      x,
      y,
      z,
      s,
      s,
      s,
      [
        [0, 0.16, walnut],
        [0.05, 0.15, amber],
        [0.19, 0.148, ivory],
        [0.286, 0.15, straw],
        [0.3, 0.188, bark],
        [0.318, 0.263, amber],
        [0.345, 0.276, spruce],
        [0.373, 0.214, pine],
        [0.46, 0.092, jade],
        [0.482, 0.061, mint],
        [0.51, 0.058, amber],
        [0.574, 0.014, cream],
      ],
      8,
      0,
    );
    for (const a of sides)
      for (const b of sides)
        rod(
          [x + 0.106 * a * s, y, z + 0.106 * b * s],
          [x + 0.12 * a * s, y + 0.31 * s, z + 0.12 * b * s],
          0.016 * s,
          bark,
          5,
        );
  }

  // Sea fennel grows in a few pockets between the armour stones. Long
  // blue leaves spill down the outside, shorter lime tips turn inland.
  function fennel(x, z, s, k) {
    for (let i = 0; i < 11; i++) {
      const a = i * 2.4 + z,
        spread = cos(a) * s,
        l = k * (0.23 + 0.11 * cos(3 * a));
      leaf(
        x,
        0.15,
        z,
        a,
        l,
        k * (0.12 - 0.21 * spread),
        0.063 * k,
        0.15 * k,
        spread > 0.25 ? 0x399481 : i % 2 ? 0x8ebc42 : 0xbcd957,
      );
    }
  }

  // One course of dressed blocks and a pale coping, broken by lantern piers.
  function parapet(x, z, u, v) {
    const len = hypot(u - x, v - z),
      dx = (u - x) / len,
      dz = (v - z) / len,
      n = round(len / 0.5);
    for (let i = 0; i < n; i++) {
      const t = ((i + 0.5) * len) / n,
        a = x + dx * t,
        b = z + dz * t;
      for (const [y, h, k] of [
        [0.09, 0.2, 0],
        [0.27, 0.17, 0.5],
      ]) {
        const q = ((k * len) / n) * 0.5;
        slab(
          a + dx * q * (i % 2 ? 1 : -1) * 0.3,
          y,
          b + dz * q * (i % 2 ? 1 : -1) * 0.3,
          ((abs(dx) * len) / n) * 0.97 + abs(dz) * 0.32,
          h,
          ((abs(dz) * len) / n) * 0.97 + abs(dx) * 0.32,
          pick([0xb7a6a0, 0xa8989a, 0xc6b3a5, 0x9d8f97]),
          0.05,
        );
      }
      slab(
        a,
        0.4,
        b,
        ((abs(dx) * len) / n) * 0.985 + abs(dz) * 0.4,
        0.09,
        ((abs(dz) * len) / n) * 0.985 + abs(dx) * 0.4,
        i % 3 ? 0xf0e0c4 : 0xe3d1b6,
        0.04,
      );
      if (random() < 0.3)
        rosette(a + 0.2 * abs(dz) * (x > 120 ? -1 : 1), 0, b + 0.2 * abs(dx), range(0.14, 0.24), 6);
      if (random() < 0.24)
        for (let j = 0; j < 4; j++) leaf(a, 0.44, b, tau * random(), 0.16, -0.08, 0.05, 0.04, greens[1 + j]);
    }
  }
  function pier(x, z, light) {
    slab(x, 0.1, z, 0.52, 0.26, 0.52, 0x8f828d);
    slab(x, 0.36, z, 0.42, 0.4, 0.42, 0xb7a6a0);
    slab(x, 0.59, z, 0.52, 0.09, 0.52, 0xf0e0c4);
    if (light) lantern(x, 0.66, z, 0.86);
    else oval(x, 0.71, z, 0.13, 0.12, 0.13, 0xe3d1b6, 10);
  }
  for (const x of [118, 121]) {
    parapet(x, -0.45, x, 9.2);
    [0, 3.05, 6.1, 9.22].forEach((z, i) => pier(x, z, i % 2 === 0 || i === 3));
    // Sea wall below the coping, with weed, barnacles and lapping foam.
    const s = x < 120 ? -1 : 1,
      X = x + s * 0.5;
    const pockets =
      s < 0
        ? [
            [1.3, 0.9],
            [1.62, 0.62],
            [5.68, 1],
            [8.79, 0.75],
          ]
        : [
            [2.78, 0.85],
            [4.3, 0.6],
            [7.77, 0.77],
            [8.12, 1],
            [8.45, 0.68],
          ];
    for (const [z, k] of pockets) fennel(X - 0.12 * s, z, s, k);
    for (let z = -0.35; z < 9.6; z += 0.48) {
      const r = range(0.24, 0.31),
        c = pick([0x8a7787, 0x9b8290, 0x77707f]);
      mound(
        X - s * 0.08,
        -0.08,
        z,
        0.2,
        range(0.24, 0.36),
        r,
        [
          [0, 1.05, 0x35566a],
          [0.35, 1.02, 0x54566f],
          [0.6, 0.92, c],
          [1, 0.55, mix(c, straw, 0.3)],
        ],
        9,
        0.1,
      );
    }
  }
  parapet(113.6, 10, 116.45, 10);
  parapet(121.6, 10, 124.45, 10);
  pier(113.6, 10);
  pier(124.45, 10);
  arbor(119.5, 8.62, 1.42, 2.2, 0xb9a6f5, greens, 0xcaa57c, true);
  // Paired threshold stones where the green walk meets the crossing.
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 4; i++)
      slab(
        118.93 + i * 0.38 + jitter(0.02),
        0.008,
        9.05 + j * 0.42,
        0.35,
        0.04,
        0.38,
        pick([0xd9c6ab, 0xc9b49c, 0xe9d8b9]),
        0.05,
      );

  // Close the hairline between the playable turf and the lower apron.
  function skirt(x, z, u, v, dx, dz) {
    const len = hypot(u - x, v - z),
      n = ceil(len / 2.5);
    for (let i = 0; i < n; i++) {
      const [a, b, c, d] = [
        lerp(x, u, i / n),
        lerp(z, v, i / n),
        lerp(x, u, (i + 1) / n),
        lerp(z, v, (i + 1) / n),
      ];
      const g = cell((a + c) / 2, (b + d) / 2, true),
        k = point(g, a - dx * 0.03, -0.004, b - dz * 0.03, 0x86bb4e);
      point(g, c - dx * 0.03, -0.004, d - dz * 0.03, 0x86bb4e);
      point(g, c + dx * 0.5, -0.09, d + dz * 0.5, 0x86bb4e);
      point(g, a + dx * 0.5, -0.09, b + dz * 0.5, 0x86bb4e);
      quad(g, k, k + 1, k + 2, k + 3);
    }
  }
  // Route 118 slopes its bay under our south-west woods. Keep it buried.
  for (const [z, v] of [
    [19.95, 31],
    [-14, -0.95],
  ])
    for (let x = -0.5; x < 16; x += 3.3) {
      const g = cell(x + 1.6, (z + v) / 2, true),
        k = g.p.length / 3;
      for (const [a, b] of [
        [x, z],
        [x + 3.3, z],
        [x + 3.3, v],
        [x, v],
      ])
        point(g, a, -0.022, b, 0x7fb54a);
      quad(g, k, k + 3, k + 2, k + 1);
    }
  skirt(-0.5, 19.5, 139.5, 19.5, 0, 1);
  skirt(-0.5, -0.5, 94.5, -0.5, 0, -1);
  skirt(139.5, 9.5, 139.5, 19.5, 1, 0);

  // ---- wildflowers -------------------------------------------------------
  for (const [x, z, w, d, n, c] of [
    [3, 10, 2.4, 0.8, 34, 0xff9f6f],
    [6.6, 9.4, 1.4, 1.2, 30, cream],
    [15, 1, 3, 0.35, 34, rose],
    [14.5, 8.7, 1.8, 0.5, 26, amber],
    [24.4, 8.4, 1, 1.2, 26, cream],
    [24.5, 10, 1, 0.5, 16, rose],
    [27.9, 8.2, 0.8, 2.4, 34, 0xff9f6f],
    [31.6, 9.6, 1.8, 0.7, 26, amber],
    [17, 13.1, 3, 0.35, 22, cream],
    [30, 12.7, 3.4, 0.5, 34, rose],
    [20, 16, 8, 0.4, 48, amber],
    [42.6, 2.6, 2, 0.9, 40, cream],
    [44.8, 5.4, 1.6, 1.4, 38, 0xff9f6f],
    [38, 12.4, 3.2, 0.6, 34, cream],
    [51, 18, 2.2, 0.4, 20, amber],
    [58.6, 11.3, 1.6, 1.3, 38, rose],
    [60.4, 7.6, 2.4, 0.8, 36, cream],
    [66, 8, 1.7, 1, 30, amber],
    [53, 12, 1.6, 1.2, 34, cream],
    [59.5, 14.2, 3.4, 0.5, 32, 0xff9f6f],
    [76, 9.8, 2, 0.8, 34, rose],
    [74.6, 6.4, 1.8, 1, 28, cream],
    [82, 3.4, 2.6, 0.9, 42, amber],
    [79.4, 6, 1, 1.6, 24, rose],
    [77, 12.6, 2.4, 0.6, 30, cream],
    [85.4, 12.8, 2.4, 0.6, 30, rose],
    [92, 13.6, 2, 1, 30, amber],
    [106, 14.2, 2.6, 0.4, 28, cream],
    [111.4, 14.4, 1.6, 0.25, 16, rose],
    [105, 17.4, 2.8, 0.6, 32, amber],
    [116.4, 12, 2, 0.7, 34, rose],
    [123.4, 12.4, 2.2, 1, 38, cream],
    [121.5, 14.4, 1.6, 0.8, 26, amber],
    [134, 11, 4, 0.3, 30, rose],
    [133, 14.4, 4, 0.3, 28, cream],
  ])
    drift(x, z, w, d, n, c);

  // ---- bake --------------------------------------------------------------
  const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  for (const { p, c, i, n, ground } of cells.values()) {
    if (!i.length) continue;
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
    g.setIndex(i);
    g.computeVertexNormals();
    const N = g.attributes.normal;
    for (let k = 0; k < n.length; k += 4) {
      const l = hypot(n[k + 1], n[k + 2], n[k + 3]) || 1;
      N.setXYZ(n[k], n[k + 1] / l, n[k + 2] / l, n[k + 3] / l);
    }
    const mesh = new T.Mesh(g, material);
    if (ground) mesh.userData.fieldMaterial = 1;
    root.add(mesh);
  }
}
