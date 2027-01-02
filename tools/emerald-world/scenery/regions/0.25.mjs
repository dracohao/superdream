// Route 110 • Seaside Cycling Road
import { mergeVertices, mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export const name = "Route 110";

// Town rigs are the fallback when the live graphic has no human pack.
// Nanabs 16–18 and pickups 19, 20, 35 belong to the field prop stream.
export const actors = {
  1: 3,
  2: 3,
  3: 4,
  4: 3,
  5: 2,
  6: 7,
  7: 3,
  8: 7,
  9: 3,
  10: 7,
  11: 3,
  12: 3,
  13: 1,
  14: 2,
  15: 2,
  21: 3,
  22: 3,
  23: 3,
  24: 3,
  25: 3,
  26: 3,
  27: 3,
  28: 1,
  29: 1,
  30: 3,
  31: 4,
  32: 2,
  33: 7,
  34: 2,
  36: 8,
};

// Water, beach and banks are drawn by shoreline.mjs.
// Everything solid but the boulders is land: fences, houses, trees.
const boulder = (t) => t >= 0x150 && t <= 0x15b;
// On this route the app takes everything of the ground above .055 for road deck (RoadDeck.h).
export const shore = { kind: "beach", lip: 0.052, firm: (map) => (x, z) => !boulder(map.tile(x, z)) };

export default function route110(brush, coast) {
  const { T, root, map, random, tree, path, sign, flower } = brush;
  const { sin, cos, PI, abs, max, min, floor, ceil, hypot, round } = Math;
  const tau = 2 * PI,
    smooth = T.MathUtils.smoothstep;
  const between = (a, b) => a + (b - a) * random();
  const pick = (a) => a[floor(random() * a.length)];
  const jitter = (n) => between(-n, n);
  const teal = 0x1c797e,
    navy = 0x244361,
    marine = 0x235782,
    mint = 0x85d7cb;
  const ink = 0x28364d,
    plum = 0x683748,
    coral = 0xe55539,
    gold = 0xffb638;
  const cream = 0xffedc2,
    oak = 0x914532,
    copper = 0xc8753e,
    sky = 0xb4e6df;
  const paints = new Map();
  function paint(c) {
    if (c.isColor) return c;
    if (!paints.has(c)) paints.set(c, new T.Color(c));
    return paints.get(c);
  }
  const mix = (a, b, t) => paint(a).clone().lerp(paint(b), t);

  // Ground joins the brush's existing five-tile draws. Group the rigid
  // scenery around every other compiler centre. Stagger the grid at the
  // overlook (past the crags on the west) so the dense roofs cull alone.
  const bins = new Map();
  const sector = (v, split) => (v < split ? 2 + 10 * floor((v + 3) / 10) : 7 + 10 * floor((v - 2) / 10));
  let g;
  function at(x, z, kind = 0, local = false) {
    if (!kind && !local) {
      x = sector(x, 34.5);
      z = sector(z, x === 2 ? 64.5 : 54.5);
    }
    const id = floor((x + 0.5) / 5) + 64 * floor((z + 0.5) / 5) + kind * 4096;
    if (!bins.has(id)) bins.set(id, { kind, p: [], c: [], i: [], shells: [], boards: [] });
    g = bins.get(id);
  }
  function point(x, y, z, c, v = 1) {
    const { r, g: green, b } = paint(c);
    g.c.push(r * v, green * v, b * v);
    return g.p.push(x, y, z) / 3 - 1;
  }
  function quad(a, b, c, d) {
    g.i.push(a, b, c, a, c, d);
  }
  function join(a, b, n) {
    for (let j = 0; j < n; j++) {
      const k = (j + 1) % n;
      quad(a + j, b + j, b + k, a + k);
    }
  }
  function cap(a, n, top, regular = true) {
    // Only paired caps enclose a solid. Flags, leaves and shore ribbons
    // must remain two-sided even where they fold under themselves.
    if (regular && !top) g.shells.push(g.i.length);
    for (let i = 2; i < n; i++)
      if (top) g.i.push(a, a + i, a + i - 1);
      else g.i.push(a, a + i - 1, a + i);
    if (regular && top) g.shells.push(g.i.length);
  }
  // Field.metal can move low blue vertices in the Surf wake. Exclude
  // them from both sides of the test, allowing for position rounding.
  const mobile = (y, r, g, b) => y < 0.142 && b > r && g > r;
  function moves(color, y) {
    const { r, g, b } = paint(color);
    return mobile(y, r, g, b);
  }
  // A triangle is internal only when all three corners are in the SAME
  // convex solid. Inscribe the tests inside the bevels and polygon edges,
  // leaving extra clearance for the packer's 1/768 tile position grid.
  const solids = new Map();
  function cover(x, z, w, d, contains) {
    for (let i = round(x - w); i <= round(x + w); i++)
      for (let j = round(z - d); j <= round(z + d); j++) {
        const key = i + 64 * j;
        if (!solids.has(key)) solids.set(key, []);
        solids.get(key).push(contains);
      }
  }
  function slab(x, y, z, w, h, d, c, r = 0.025) {
    const a = g.p.length / 3,
      k = min(r, h * 0.4, w * 0.24, d * 0.24);
    if (!moves(c, y))
      cover(
        x,
        z,
        w / 2,
        d / 2,
        (u, v, s) =>
          v > y + 0.002 &&
          v < y + h - 0.002 &&
          abs(u - x) < w / 2 - k - 0.002 &&
          abs(s - z) < d / 2 - k - 0.002,
      );
    for (const [v, t, l] of [
      [0, k, 0.54],
      [k, 0, 0.8],
      [h - k, 0, 0.92],
      [h, k, 1],
    ]) {
      const u = w * 0.5 - t,
        f = d * 0.5 - t;
      for (const [i, j] of [
        [-u, -f],
        [u, -f],
        [u, f],
        [-u, f],
      ])
        point(x + i, y + v, z + j, c, l);
    }
    cap(a, 4, false);
    for (let j = a; j < a + 12; j += 4) join(j, j + 4, 4);
    cap(a + 12, 4, true);
  }
  // Horizontal contours. Carry each break in a rock's outline up through
  // the strata, and bias the upper faces towards the sun.
  function form(x, y, z, w, h, d, profile, n = 8, rough = 0) {
    let last;
    for (const [v, r, c, l = 1] of profile) {
      const a = g.p.length / 3;
      for (let j = 0; j < n; j++) {
        const t = (tau * j) / n,
          f = sin(3 * t + x * 8 + z * 7) + 0.54 * cos(t * 5 + z - v);
        const k = r * (1 + rough * f);
        point(
          x + w * (k * cos(t) + rough * v),
          y + h * (v + rough * 0.37 * r * f),
          z + d * k * sin(t),
          c,
          l * (1 + 0.054 * f),
        );
      }
      // The weathered rock fans can fold over the rim at the waterline.
      if (last === undefined) cap(a, n, false, !rough);
      else join(last, a, n);
      last = a;
    }
    cap(last, n, true, !rough);
  }
  const budProfile = [
    [-1, 0.24, 0.46],
    [-0.19, 1, 0.76],
    [0.63, 0.79, 1],
    [1, 0.28, 1.14],
  ];
  function bud(x, y, z, w, h, d, c, n = 7) {
    const inset = cos(PI / n);
    if (!moves(c, y - h))
      cover(x, z, w, d, (u, v, s) => {
        const t = (v - y) / h;
        if (abs(v - y) >= h - 0.002 || abs(u - x) >= w || abs(s - z) >= d) return false;
        const radius = hypot((u - x) / w, (s - z) / d) + 0.005 / min(w, h, d);
        for (let i = 1; i < budProfile.length; i++) {
          const [b, r] = budProfile[i];
          if (t > b) continue;
          const [a, q] = budProfile[i - 1];
          return radius < inset * (q + ((r - q) * (t - a)) / (b - a));
        }
      });
    form(
      x,
      y,
      z,
      w,
      h,
      d,
      budProfile.map(([v, r, l]) => [v, r, c, l]),
      n,
    );
  }
  // Curved ironwork, pipes, exposed roots and stems.
  function tube(nodes, r, c, n = 6) {
    let u = new T.Vector3(1, 0, 0);
    const p = nodes.map((a) => new T.Vector3(...a));
    for (let i = 0; i < p.length; i++) {
      const axis = p[min(i + 1, p.length - 1)]
        .clone()
        .sub(p[max(0, i - 1)])
        .normalize();
      if (abs(u.dot(axis)) > 0.97) u.set(0, 1, 0);
      u.addScaledVector(axis, -axis.dot(u)).normalize();
      const v = u.clone().cross(axis),
        k = Array.isArray(r) ? r[i] : r;
      const a = g.p.length / 3;
      for (let j = 0; j < n; j++) {
        const t = (tau * j) / n,
          dx = k * cos(t),
          dz = k * sin(t);
        point(
          p[i].x + u.x * dx + v.x * dz,
          p[i].y + u.y * dx + v.y * dz,
          p[i].z + u.z * dx + v.z * dz,
          c,
          0.89 + 0.11 * cos(t),
        );
      }
      if (i) join(a - n, a, n);
      else cap(a, n, false);
      if (i === p.length - 1) cap(a, n, true);
    }
  }
  function post(x, y, z, h, r, c, n = 6) {
    const radius = r * cos(PI / n) - 0.002;
    if (!moves(c, y))
      cover(
        x,
        z,
        r,
        r,
        (u, v, s) => v > y + 0.002 && v < y + h - 0.002 && (u - x) ** 2 + (s - z) ** 2 < radius * radius,
      );
    tube(
      [
        [x, y, z],
        [x, y + h, z],
      ],
      r,
      c,
      n,
    );
  }
  function leaf(x, y, z, t, length, h, w, c) {
    const u = cos(t),
      v = sin(t);
    const p = (k, s, r, l) =>
      point(x + u * length * k - s * w * v, y + h * k + r, z + v * length * k + s * w * u, c, l);
    const a = p(0, 0, 0, 0.35);
    p(0.47, -1, w * 0.82, 0.7);
    p(0.42, 0, w * 1.36, 1.12);
    p(0.47, 1, w * 0.86, 0.84);
    p(1, 0, 0, 1.17);
    g.i.push(a, a + 2, a + 1, a, a + 3, a + 2, a + 1, a + 2, a + 4, a + 2, a + 3, a + 4);
  }
  function plant(x, y, z, s, n = 8) {
    const t = random() * tau;
    for (let i = 0; i < n; i++)
      leaf(
        x,
        y,
        z,
        t + 2.4 * i,
        s * between(0.5, 1),
        s * (0.16 + (0.84 * i) / n),
        s * 0.21,
        pick([0x247055, 0x549b36, 0x87b643, 0xabc940]),
      );
  }
  function stone(x, z, s, h, y = -0.026) {
    const c = pick([0x9c7961, 0xc78954, 0xb0876c, 0x818479]);
    form(
      x,
      y,
      z,
      s,
      h,
      s * between(0.61, 0.94),
      [
        [0, 0.93, 0x574253],
        [0.46, 1, c],
        [0.82, 0.81, c],
        [1, 0.45, mix(c, 0xffe6a7, 0.37)],
      ],
      7,
      0.13,
    );
  }

  // The two-tile gates open to separate fenced yards. The eastern door
  // in each yard leads to the start of a ramp, not across the centre fence.
  const trails = [
    [
      [
        [15.1, -0.6],
        [14.55, 5.9],
        [13, 9.36],
        [12.02, 13.93],
        [8.5, 14.41],
        [5.94, 16.71],
      ],
      1.18,
    ],
    [
      [
        [6.09, 16.61],
        [4.4, 18.67],
        [4.08, 21.81],
      ],
      0.71,
    ],
    [
      [
        [12.1, 13.98],
        [12.46, 17.48],
        [15, 17.52],
        [15, 16.33],
      ],
      0.64,
    ],
    [
      [
        [18, 16.33],
        [18.34, 17.47],
        [21.28, 17.38],
        [21.5, 13.05],
      ],
      0.68,
    ],
    [
      [
        [-0.61, 69.55],
        [6.65, 69.59],
        [9.21, 69.95],
        [9, 74.5],
        [9.14, 85.56],
        [9, 91.35],
        [13.4, 91.67],
        [16.49, 92.88],
        [16.6, 95.46],
        [17.54, 97.2],
        [17.5, 99.61],
      ],
      1.19,
    ],
    [
      [
        [9.22, 69.93],
        [11.07, 68.6],
        [11, 66.34],
      ],
      0.58,
    ],
    [
      [
        [11.24, 69.93],
        [14.38, 70.2],
        [19.32, 70],
        [21.71, 70.48],
      ],
      0.52,
    ],
    [
      [
        [9.45, 89.76],
        [13.24, 89.62],
        [16, 89.54],
        [16, 88.2],
      ],
      0.73,
    ],
    [
      [
        [19, 88.17],
        [19.22, 90.32],
        [22, 91.13],
        [24.76, 92.68],
        [28.64, 92.51],
        [28.5, 90.7],
      ],
      0.7,
    ],
    [
      [
        [35, 24.17],
        [34.94, 25.68],
        [33.37, 26.48],
      ],
      0.45,
    ],
  ];
  for (const [line, r] of trails) {
    path(line, r);
    for (let j = 1; j < line.length; j++) {
      const [x, z] = line[j - 1],
        a = line[j][0] - x,
        b = line[j][1] - z,
        d = hypot(a, b);
      for (let k = 0; k < d * 5; k++) {
        const t = random(),
          o = (random() < 0.5 ? -1 : 1) * between(0.7, 1.04) * r;
        const u = x + t * a - (o * b) / d,
          v = z + t * b + (o * a) / d;
        if (map.solid(round(u), round(v))) continue;
        at(u, v);
        stone(u, v, between(0.029, 0.113), between(0.033, 0.065));
      }
    }
  }

  // Inclusive lane bounds (including the parking sign). Elevation F shares
  // its cells with the lower route or Surf. The visible water continues
  // beneath both elbows and the whole parking bay, including their fascias.
  const spans = [
    [19, 6, 32, 9],
    [21, 10, 22, 13],
    [26, 10, 28, 29],
    [9, 30, 30, 31],
    [11, 32, 13, 50],
    [8, 51, 20, 57],
    [16, 58, 18, 76],
    [14, 77, 29, 78],
    [27, 79, 29, 83],
    [22, 84, 35, 87],
    [28, 88, 29, 91],
  ];
  const onDeck = (x, z) => spans.some(([a, b, c, d]) => x >= a && x <= c && z >= b && z <= d);
  function wet(x, z) {
    const t = map.tile(max(0, min(39, x)), max(0, min(99, z)));
    if ((t >= 0x150 && t <= 0x19a) || t === 0xbf || t === 0x243 || (t >= 0x26b && t <= 0x26d)) return true;
    return t >= 0x2c5 && ((z >= 20 && z <= 37) || (z >= 43 && z <= 67) || (z >= 73 && z <= 85));
  }
  // Clear blades on the waterline without painting over the rival's grass.
  // Merge repeated shore runs into single buried strokes in narrow channels.
  for (let x = 0; x < map.width; x++) {
    for (let z = 0; z < map.height; z++) {
      const covered = (k) => wet(x, k) || onDeck(x, k);
      if (!covered(z)) continue;
      const start = z;
      while (z + 1 < map.height && covered(z + 1)) z++;
      path(
        [
          [x, start - 0.32],
          [x, z + 0.32],
        ],
        0.77,
      );
    }
  }
  const wave = (x, z) =>
    0.34 * sin(1.8 * x + z * 0.76 + sin(z * 2)) + 0.38 * cos(z * 4.13 - x) + 0.24 * sin(z * 11.8 + 2.1 * x);
  // The boulders of the breakwater, each on two by two tiles.
  for (let z = 0; z < map.height; z++)
    for (let x = 0; x < map.width; x++)
      if ([0x150, 0x15a].includes(map.tile(x, z))) {
        coast.rock({
          x: x + 0.5 + jitter(0.1),
          z: z + 0.5 + jitter(0.1),
          h: between(0.75, 1.35),
          r: between(0.74, 0.92),
          cap: random() < 0.3 ? 0.7 : 0,
        });
        for (let j = 0; j < 3; j++) {
          const t = tau * random(),
            r = between(0.14, 0.32);
          coast.rock({ x: x + 0.5 + 0.86 * cos(t), z: z + 0.5 + 0.84 * sin(t), h: r * between(0.8, 1.4), r });
        }
      }

  // Keep the tread within a shoe sole of the fixed field actor plane. Use
  // open decking on the shared cells and lift the side girders completely
  // clear of the lower passages. Only the two 2D4 ramps meet the footpaths.
  function tread(x, z) {
    if (x > 20.4 && x < 22.6 && z >= 9.5 && z <= 13.5) return 0.067 - 0.056 * smooth(z, 10.5, 13.5);
    if (x > 27.4 && x < 29.6 && z >= 87.5) return 0.067 - 0.056 * smooth(z, 87.5, 91.5);
    return 0.067;
  }
  function crossing(x, z) {
    return (
      (z === 15 && abs(x - 27) <= 1) ||
      (abs(z - 40) <= 1 && abs(x - 12) <= 1) ||
      (abs(z - 70) <= 1 && abs(x - 17) <= 1)
    );
  }
  function shared(x, z) {
    return crossing(x, z) || (z >= 23 && z <= 37) || (z >= 75 && z <= 85);
  }
  function closedDeck(x, z) {
    return onDeck(x, z) && !shared(x, z) && map.tile(x, z) !== 0x2d4;
  }
  function interior(x, z, inside) {
    for (let i = x - 1; i <= x + 1; i++) for (let j = z - 1; j <= z + 1; j++) if (!inside(i, j)) return false;
    return true;
  }
  function paved(x, z) {
    // The rolled sill closes the sides. Leave the underlay intact at
    // both ramps, at slat transitions and wherever a corner is clipped.
    if (!closedDeck(x, z)) return false;
    for (const side of [-1, 1]) {
      if (onDeck(x, z + side) && !closedDeck(x, z + side)) return false;
      for (const end of [-1, 1]) {
        const u = x + 0.5 * side,
          v = z + 0.5 * end;
        if (corner(u, v)[0] !== u) return false;
      }
    }
    return true;
  }
  function corner(x, z) {
    let a = 0,
      b = 0;
    for (const dx of [-0.5, 0.5])
      for (const dz of [-0.5, 0.5])
        if (onDeck(x + dx, z + dz)) {
          a += dx;
          b += dz;
        }
    return a * b ? [x + 0.34 * a, z + 0.34 * b] : [x, z];
  }
  function deckPoint(x, z, c, k = 1, rise = 0) {
    return point(x, tread(x, z) + rise, z, c, k);
  }
  function stripe(x, z, u, v, w, c, y = 0.009) {
    const s = (0.5 * w) / hypot(u - x, v - z),
      a = (v - z) * s,
      b = (x - u) * s;
    const i = deckPoint(x + a, z + b, c, 1, y);
    deckPoint(x - a, z - b, c, 1, y);
    deckPoint(u - a, v - b, c, 1, y);
    deckPoint(u + a, v + b, c, 1, y);
    quad(i, i + 1, i + 2, i + 3);
  }
  // The same enamel cycle device is set into both plazas and hangs over
  // each pair of toll doors. Project the drawing onto either face.
  function cycle(x, y, z, s, wall) {
    const p = ([a, b]) => (wall ? [x + a * s, y + b * s, z] : [x + a * s, y, z - b * s]);
    for (const side of [-1, 1]) {
      const circle = [];
      for (let j = 0; j <= 18; j++) {
        const t = (tau * j) / 18;
        circle.push(p([side * 0.57 + 0.35 * cos(t), -0.16 + 0.35 * sin(t)]));
      }
      tube(circle, s * 0.047, cream, 5);
    }
    const front = [0.57, -0.16],
      rear = [-0.57, -0.16],
      crank = [-0.05, -0.16];
    for (const line of [
      [rear, crank, [0.32, 0.24], [-0.24, 0.24], rear],
      [crank, [-0.31, 0.41]],
      [
        [-0.45, 0.42],
        [-0.17, 0.42],
      ],
      [front, [0.24, 0.48], [0.47, 0.5]],
    ])
      tube(line.map(p), 0.046 * s, cream, 5);
  }

  const postSites = new Set();
  function parapet(x, z, a, b, open, land) {
    const [u, v] = corner(x + 0.5 * (a + b), z + 0.5 * (b - a));
    const [r, s] = corner(x + 0.5 * (a - b), z + 0.5 * (b + a));
    const p = (t, h) => {
      const px = u + (r - u) * t,
        pz = v + (s - v) * t;
      return [px, tread(px, pz) + h, pz];
    };
    // Rolled blue edge, ivory lane line, inset reflector. Continue just
    // the flush sill across a lower path, never a post or a solid kerb.
    stripe(u - 0.18 * a, v - 0.18 * b, r - 0.18 * a, s - 0.18 * b, 0.046, cream);
    at(x, z);
    if (land) return;
    tube([p(-0.012, 0.007), p(1.012, 0.007)], open ? 0.084 : 0.123, navy, 7);
    const lip = open ? 0.081 : 0.135;
    tube([p(-0.012, lip), p(1.012, lip)], open ? 0.03 : 0.051, open ? sky : mint);
    if (open) {
      tube([p(0.14, 0.116), p(0.52, 0.116)], 0.022, gold, 5);
      return;
    }
    tube([p(-0.014, 0.56), p(1.014, 0.56)], 0.061, teal, 7);
    tube([p(-0.014, 0.602), p(1.014, 0.602)], 0.041, cream, 7);
    tube([p(0, 0.323), p(1, 0.323)], 0.022, 0x81abc1, 5);
    for (const j of [0, 1]) {
      const [px, py, pz] = p(j, 0),
        id = round(px * 100) + 10000 * round(pz * 100);
      if (postSites.has(id)) continue;
      postSites.add(id);
      post(px, py, pz, 0.595, 0.067, marine, 6);
      post(px, py + 0.09, pz, 0.14, 0.083, teal);
      post(px, py + 0.44, pz, 0.08, 0.073, gold);
    }
  }
  for (const [l, t, r, f] of spans)
    for (let z = t; z <= f; z++)
      for (let x = l; x <= r; x++) {
        const open = shared(x, z),
          land = crossing(x, z);
        at(x, z, 1);
        const corners = [
          corner(x - 0.5, z - 0.5),
          corner(x + 0.5, z - 0.5),
          corner(x - 0.5, z + 0.5),
          corner(x + 0.5, z + 0.5),
        ];
        const vertical = [30, 31, 77, 78, 84, 85].includes(z);
        const slats = land ? 7 : open ? 4 : 1;
        const panel = (u, v) => {
          const [a, b, c, d] = corners;
          const coord = (i) => (a[i] * (1 - u) + b[i] * u) * (1 - v) + (c[i] * (1 - u) + d[i] * u) * v;
          const px = coord(0),
            pz = coord(1);
          const k = 0.48 + 0.3 * sin(px * 1.63 + pz * 0.72) + 0.16 * cos(pz * 2.32 - px);
          const tint = mix(0x78a3bf, 0xb1cbd3, k).lerp(
            paint(navy),
            0.29 *
              (abs(px - x) * !onDeck(x + Math.sign(px - x), z) +
                abs(pz - z) * !onDeck(x, z + Math.sign(pz - z))),
          );
          return deckPoint(px, pz, tint, 0.98 + 0.054 * wave(px, pz));
        };
        // Narrow reveals over Surf, wider over the east-west trails. Keep the
        // slats perpendicular to travel and continuously joined to the spines.
        for (let j = 0; j < slats; j++) {
          const a = j / slats,
            b = (j + (land ? 0.64 : open ? 0.86 : 1)) / slats;
          if (vertical) quad(panel(a, 0), panel(a, 1), panel(b, 1), panel(b, 0));
          else quad(panel(0, a), panel(0, b), panel(1, b), panel(1, a));
        }
        if (!open && z % 3 === 0 && z !== 90)
          stripe(x - 0.5, z + 0.12, x + 0.5, z + 0.12, 0.018, 0x7495a9, 0.004);
        if (map.tile(x, z) === 0x2d4)
          for (let j = -1; j <= 1; j++)
            stripe(x - 0.46, z + j * 0.31, x + 0.46, z + j * 0.31, 0.078, cream, 0.006);
        for (const [a, b] of [
          [0, 1],
          [1, 0],
          [-1, 0],
          [0, -1],
        ]) {
          if (onDeck(x + a, z + b) || (b === 1 && (z === 13 || z === 91))) continue;
          at(x, z, 1);
          parapet(x, z, a, b, open, land);
        }
      }
  for (const [x, a, b] of [
    [27, 10, 29],
    [12, 32, 50],
    [17, 58, 76],
    [28, 79, 83],
  ]) {
    for (let z = a; z <= b; z++) {
      at(x, z, 1);
      for (const side of [-1, 1]) {
        const u = x + side * 1.23;
        if (shared(x, z)) {
          stripe(u, z - 0.5, u, z + 0.5, 0.11, teal, 0.005);
          stripe(u, z - 0.5, u, z + 0.5, 0.035, cream, 0.012);
        }
      }
      if ((z - a) % 2 === 0 && z !== 10) stripe(x, z - 0.34, x, z + 0.34, 0.072, 0xffdf83, 0.013);
    }
  }
  for (const [x, z, w] of [
    [9, 30.5, 22],
    [14, 77.5, 16],
  ])
    for (let i = 0; i < w; i++) {
      at(x + i, z, 1);
      if (i % 2 === 1 && x + i > (z < 50 ? 12 : 17) && x + i < (z < 50 ? 27 : 28))
        stripe(x + i - 0.29, z, x + i + 0.29, z, 0.073, cream, 0.012);
    }

  // Sweep the racing line round the bends and to the west of the big
  // enamel badge. Taper the directional paint into twin arrowheads.
  function bend(x, z, u, v, a, b) {
    const curve = (t) => [
      x * (1 - t) ** 2 + u * 2 * t * (1 - t) + a * t * t,
      z * (1 - t) ** 2 + v * 2 * t * (1 - t) + b * t * t,
    ];
    for (let i = 0; i < 16; i++) {
      if (i % 8 >= 5) continue;
      const p = curve(i / 16);
      at(...p, 1);
      stripe(...p, ...curve((i + 1) / 16), 0.067, cream, 0.013);
    }
  }
  bend(21.5, 9.47, 21.5, 6.27, 23.12, 6.27);
  bend(24.94, 6.27, 27, 6.27, 27, 10.6);
  bend(27, 28.98, 27, 30.5, 25.27, 30.5);
  bend(13.57, 30.5, 12, 30.5, 12, 31.41);
  bend(12, 50.9, 10.09, 55.9, 12.12, 56.08);
  bend(12.12, 56.08, 17, 56.09, 17, 57.64);
  bend(17, 76.49, 17, 77.5, 18.75, 77.5);
  bend(26.02, 77.5, 28, 77.5, 28, 78.33);
  for (const [x, z, angle] of [
    [27, 19, 0],
    [12, 46, 0],
    [17, 63, 0],
    [21, 30.5, PI / 2],
    [23, 77.5, -PI / 2],
    [28.5, 86, 0],
    [10.91, 54, 0.04],
  ]) {
    at(x, z, 1);
    const u = cos(angle),
      v = sin(angle),
      offset = abs(v) > 0.5 ? 0.478 : 0.779;
    for (const side of [-1, 1])
      for (const k of [-0.192, 0.19]) {
        const a = x + side * offset * u + k * v,
          b = z + side * offset * v - k * u;
        for (const dir of [-1, 1])
          stripe(
            a - 0.15 * side * v,
            b + 0.15 * side * u,
            a + 0.098 * side * v + 0.142 * dir * u,
            b - 0.098 * side * u + 0.142 * dir * v,
            0.068,
            cream,
            0.019,
          );
      }
  }

  // Bearing shoes on the solid cells, high bowstring trusses on either
  // side. The ground-level lanes run all the way between the abutments.
  function pier(x, z, h) {
    form(
      x,
      0,
      z,
      0.315,
      1,
      0.315,
      [
        [0, 1, ink],
        [0.14, 1, marine],
        [0.2, 0.82, sky],
        [0.25, 0.78, teal],
        [h - 0.24, 0.59, marine],
        [h - 0.22, 0.7, teal],
        [h - 0.14, 0.73, gold],
        [h - 0.12, 0.73, navy],
        [h, 0.63, teal],
      ],
      8,
    );
    post(x, h, z, 0.055, 0.224, cream, 8);
    bud(x, h + 0.118, z, 0.129, 0.134, 0.129, gold);
  }
  for (const [x, z, r] of [
    [27, 15, 1],
    [12, 40, 2],
    [17, 70, 2],
  ]) {
    // The trail stays visible between the grating bars. Carry its cool
    // reflected light out past both portals, fading into the sunlit dust.
    at(x, z, 1);
    const width = r - 0.475;
    for (let j = 0; j <= 8; j++)
      for (let i = 0; i <= 26; i++) {
        const b = ((j - 4) * width) / 4,
          a = (i - 13) / 6 + 0.072 * sin(b * 6 + z);
        const c = mix(0x61555a, 0xe7b971, smooth(abs(a) + 0.068 * cos(9 * b), 0.94, 2.14));
        const k = point(x + a, 0.012, z + b, c, 0.942 + 0.092 * sin(a * 14 + z) * cos(b * 7));
        if (j && i) quad(k - 28, k - 1, k, k - 27);
      }
    for (const side of [-1, 1]) {
      const u = x + 1.55 * side;
      at(u, z);
      for (const end of [-1, 1]) {
        const v = z + r * end;
        pier(u, v, 2.37);
        slab(u, 0.14, v, 0.51, 0.32, 0.52, marine);
        for (const h of [0.65, 1.73]) {
          post(u, h, v, 0.073, 0.235, teal, 8);
          post(u, h + 0.073, v, 0.041, 0.23, cream, 8);
        }
        tube(
          [
            [u, 1.47, v],
            [u, 1.88, v - 0.26 * end],
            [u, 2.03, v - 0.54 * end],
          ],
          0.081,
          teal,
        );
      }
      const arc = [],
        beam = [];
      for (let i = 0; i <= 12; i++) {
        const t = i / 6 - 1,
          v = z + t * r;
        const top = 2.33 + (1 - t * t) * (0.27 + 0.22 * r);
        arc.push([u, top, v]);
        beam.push([u, 2.03, v]);
        if (i % 2 === 0 && i > 0 && i < 12)
          tube(
            [
              [u, 2.03, v],
              [u, top, v],
            ],
            0.038,
            cream,
          );
        if (i % 2 === 1)
          tube(
            [arc[i - 1], [u, 2.03, v], [u, 2.33 + (1 - (t + 1 / 6) ** 2) * (0.27 + 0.22 * r), v + r / 6]],
            0.026,
            gold,
            5,
          );
      }
      tube(arc, 0.089, coral, 8);
      tube(beam, 0.073, teal, 7);
      tube(
        beam.map(([a, b, c]) => [a, b + 0.069, c]),
        0.031,
        cream,
      );
    }
  }

  // The southern face is set forward of the tread. Span the gaps between
  // pairs of deep-water piles with a high lattice and cantilevered heads.
  // Keep all the steel across navigable water above a surfer's head.
  for (const [x, z] of [
    [18, 34],
    [24, 34],
    [17, 81],
    [22, 81],
  ]) {
    at(x, z);
    for (const side of [-1, 1]) {
      const u = x + side * 0.267;
      post(u, 0.014, z, 1.89, 0.107, oak, 8);
      post(u, 0.04, z, 0.26, 0.163, navy);
      for (const y of [0.31, 1, 1.69]) post(u, y, z, 0.11, 0.131, gold);
      for (const y of [0.35, 1.04])
        tube(
          [
            [u, y, z + 0.093],
            [x - side * 0.267, y + 0.65, z + 0.093],
          ],
          0.044,
          copper,
        );
      tube(
        [
          [u, 1.66, z],
          [u, 2.07, z - 0.095],
          [u, 2.11, z - 0.44],
        ],
        0.105,
        marine,
      );
    }
    slab(x, 1.82, z, 1.04, 0.193, 0.63, navy);
    slab(x, 1.998, z, 1.16, 0.116, 0.68, teal);
    slab(x, 2.08, z, 1.22, 0.134, 0.711, cream);
    for (const side of [-1, 1]) bud(x + side * 0.29, 1.935, z + 0.319, 0.048, 0.048, 0.031, gold);
  }
  for (const [l, r, z] of [
    [14, 31, 34],
    [13, 26, 81],
  ]) {
    for (let x = l; x < r; x++) {
      at(x, z);
      const h = 2.19;
      slab(x + 0.5, h, z, 1.01, 0.23, 0.246, marine);
      slab(x + 0.5, h + 0.186, z, 1.01, 0.071, 0.267, mint);
      tube(
        [
          [x, h + 0.248, z],
          [x + 1, h + 0.248, z],
        ],
        0.051,
        cream,
      );
      tube(
        [
          [x, h + 0.029, z + 0.139],
          [x + 0.5, h + 0.187, z + 0.139],
          [x + 1, h + 0.029, z + 0.139],
        ],
        0.023,
        sky,
        5,
      );
      if (x % 2 === 0) {
        post(x, h - 0.024, z, 0.576, 0.053, navy);
        post(x, h + 0.482, z, 0.11, 0.069, gold);
      }
      tube(
        [
          [x, h + 0.475, z],
          [x + 1, h + 0.475, z],
        ],
        0.036,
        teal,
      );
    }
    for (const x of [l, r]) {
      at(x, z);
      if (map.solid(x, z - 2)) {
        tube(
          [
            [x, 2.206, z],
            [x, 2.21, z - 1],
            [x, 2.28, z - 2],
          ],
          0.091,
          teal,
        );
        pier(x, z - 2, 2.34);
      } else {
        // Cantilever above the turn, keeping the inner channel open.
        const next = x === l ? 18 : 22;
        tube(
          [
            [x, 2.67, z],
            [x, 2.163, z],
            [next, 1.98, z],
          ],
          0.065,
          teal,
        );
        post(x, 2.635, z, 0.14, 0.092, gold);
      }
    }
  }
  // The outlook has a solid apron, all the way out to the central piling.
  for (const x of [8, 11, 14, 20]) {
    at(x, 58);
    const v = x === 11 ? 59.64 : 58.85;
    for (const side of [-1, 1]) {
      const u = x + 0.27 * side;
      tube(
        [
          [u, 0.041, v],
          [u, 0.46, v],
          [u, 0.56, v - 0.37],
          [u, 0.31, 57.52],
        ],
        0.106,
        marine,
      );
      tube(
        [
          [u, 0.06, v],
          [u, 0.36, 57.72],
        ],
        0.056,
        teal,
      );
      post(u, 0.031, v, 0.126, 0.148, navy);
    }
    slab(x, 0.401, v - 0.17, 0.92, 0.125, 0.41, cream);
  }
  // Park, start and finish. A white bicycle in a sun-faded enamel oval.
  for (const [x, z, s] of [
    [24, 7.47, 1.01],
    [13.84, 54.1, 1.36],
    [31.76, 85.57, 0.97],
  ]) {
    at(x, z, 1);
    form(
      x,
      0.07,
      z,
      1.48 * s,
      0.021,
      0.893 * s,
      [
        [0, 1, teal],
        [0.38, 0.97, cream],
        [0.68, 0.94, cream],
        [1, 0.916, teal],
      ],
      40,
    );
    const first = g.p.length;
    cycle(x, 0.105, z, s, false);
    // Paint sits just above the inlay. Flatten only the cross-section of
    // these strokes, leaving the relief on the gatehouse medallions intact.
    for (let i = first + 1; i < g.p.length; i += 3) g.p[i] = 0.1 + 0.085 * (g.p[i] - 0.105);
  }
  for (const [x, z, w] of [
    [21.5, 9.835, 1.76],
    [28.5, 86.835, 1.76],
  ]) {
    at(x, z, 1);
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < 10; i++) {
        const u = x - w / 2 + (w * (i + 0.5)) / 10;
        stripe(u, z + j * 0.165, u, z + (j + 1) * 0.165, w / 10, (j + i) % 2 ? navy : cream, 0.007);
      }
  }
  for (const [x, z] of [
    [18, 6],
    [33, 9],
    [8, 31],
    [31, 31],
    [7, 52],
    [21, 56],
    [13, 78],
    [30, 78],
    [21, 87],
    [36, 87],
  ]) {
    at(x, z);
    pier(x, z, 1.26);
    post(x, 1.27, z, 1.32, 0.044, teal);
    bud(x, 2.59, z, 0.09, 0.09, 0.09, gold);
    const side = x < 16 || x === 18 || x === 21 ? -1 : 1;
    for (let j = 0; j < 2; j++) {
      const h = 2.51 - j * 0.34;
      const a = point(x, h, z, j ? gold : coral);
      point(x + 0.37 * side, h + 0.021, z + 0.083, j ? gold : coral, 0.91);
      point(x + 0.84 * side, h - 0.093, z - 0.06, j ? cream : coral, 1.14);
      point(x + 0.35 * side, h - 0.18, z + 0.08, j ? gold : coral);
      point(x, h - 0.27, z, j ? gold : coral, 0.76);
      g.i.push(a, a + 1, a + 3, a + 3, a + 1, a + 2, a, a + 3, a + 4);
    }
  }
  // Rack on the solid north edge. Its mounting plate and the ends of
  // the U-bolts sit outside Benjamin's patrol and the parking bays.
  at(18.93, 50.4);
  slab(18.93, 0.031, 50.263, 3.19, 0.148, 0.5, marine);
  for (let x = 17.61; x < 20.1; x += 0.5) {
    tube(
      [
        [x, 0.123, 50.31],
        [x, 0.72, 50.31],
        [x + 0.076, 0.82, 50.31],
        [x + 0.26, 0.82, 50.31],
        [x + 0.34, 0.72, 50.31],
        [x + 0.34, 0.123, 50.31],
      ],
      0.034,
      cream,
    );
  }
  for (const [x, z] of [
    [18, 51],
    [19, 51],
    [20, 51],
  ]) {
    at(x, z, 1);
    stripe(x - 0.47, z - 0.23, x - 0.47, z + 1.35, 0.046, cream);
    stripe(x - 0.47, z + 1.35, x + 0.32, z + 1.35, 0.046, cream);
  }

  // The two golden ticket halls and the Trick House have different roof
  // pitches. Sweep the standing seams up a flared hip, carrying the glaze
  // into a darker rolled lip. Lift the four tips of the pink roof.
  function roof(x, y, z, w, d, h, trick) {
    const glaze = trick ? 0xcd4563 : 0x42728b,
      light = trick ? 0xff8b8c : 0x7fb9ba;
    const shadow = trick ? plum : navy,
      capColor = trick ? gold : mint;
    const n = ceil(w * 7),
      rows = 7;
    function p(side, u, t) {
      const clip = (0.31 * max(0, abs(u) - 0.865)) / 0.135;
      const curl = (trick ? 0.42 : 0.11) * u ** 6 * (1 - t);
      return [
        x + w * u * (1 - (trick ? 0.14 : 0.24) * t * t),
        y + h * (0.56 * t + 0.44 * t * t) + curl,
        z + side * (d - clip) * (1 - t),
      ];
    }
    slab(x, y - 0.19, z, w * 1.92, 0.19, d * 1.94, shadow, 0.07);
    for (const side of [-1, 1]) {
      for (let j = 0; j <= rows; j++)
        for (let i = 0; i <= n; i++) {
          const u = (i * 2) / n - 1,
            t = j / rows;
          const enamel = mix(glaze, light, 0.19 + 0.17 * cos(8 * u) + 0.19 * t);
          const tile = trick ? mix(enamel, 0x791e50, 0.48 * (1 - t) ** 2) : enamel;
          const a = point(...p(side, u, t), tile, 0.91 + 0.07 * sin(i * 7.21));
          if (i && j) {
            if (side > 0) quad(a - n - 2, a - n - 1, a, a - 1);
            else quad(a - n - 2, a - 1, a, a - n - 1);
          }
        }
      for (let i = 0; i <= n; i++) {
        const u = (i * 2) / n - 1;
        const line = Array.from({ length: rows + 1 }, (_, j) => p(side, u, j / rows));
        const end = i === 0 || i === n;
        tube(line, end ? 0.058 : 0.031, end ? capColor : light);
        if (side > 0) bud(...line[0], 0.044, 0.048, 0.052, trick ? gold : sky, 6);
      }
      for (let j = 0; j < rows; j++) {
        const line = Array.from({ length: n + 1 }, (_, i) => p(side, (i * 2) / n - 1, j / rows));
        tube(line, j ? 0.014 : 0.072, j ? glaze : shadow, 5);
        if (!j)
          tube(
            line.map(([a, b, c]) => [a, b - 0.047, c + side * 0.052]),
            0.033,
            cream,
          );
      }
    }
    for (const side of [-1, 1]) {
      for (let i = 0; i <= rows; i++) {
        const j = point(...p(-1, side, i / rows), shadow);
        if (i < rows) point(...p(1, side, i / rows), glaze);
        if (i && i < rows) quad(j - 2, j - 1, j + 1, j);
        if (i === rows) g.i.push(j - 2, j - 1, j);
      }
      const a = p(1, side, 1);
      bud(...a, 0.127, 0.135, 0.13, capColor);
    }
    tube([p(1, -1, 1), p(1, 1, 1)], 0.114, shadow, 9);
    tube(
      [p(1, -1, 1), p(1, 1, 1)].map(([a, b, c]) => [a, b + 0.081, c]),
      0.064,
      capColor,
    );
  }
  function arch(x, y, z, r, c, k) {
    tube(
      Array.from({ length: 17 }, (_, j) => [x + r * cos((PI * j) / 16), y + r * sin((PI * j) / 16), z]),
      k,
      c,
      8,
    );
  }
  function door(x, z, trick) {
    const c = trick ? plum : coral;
    slab(x, 0.004, z + 0.31, 1.39, 0.079, 0.57, oak);
    slab(x, 0.015, z + 0.36, 1.33, 0.08, 0.54, cream);
    for (let j = 0; j < 3; j++) slab(x, 0.095, z + 0.32 + j * 0.104, 1.07, 0.018, 0.049, copper);
    slab(x, 0.08, z + 0.034, 1.28, 1.82, 0.19, ink, 0.068);
    for (const side of [-1, 1]) {
      slab(x + side * 0.582, 0.078, z + 0.144, 0.111, 1.88, 0.19, cream);
      slab(x + side * 0.248, 0.133, z + 0.127, 0.478, 1.64, 0.052, c);
      slab(x + side * 0.248, 0.874, z + 0.165, 0.377, 0.739, 0.046, ink);
      slab(x + side * 0.248, 0.918, z + 0.181, 0.314, 0.666, 0.043, 0xffc676);
      for (const t of [1.12, 1.36]) slab(x + side * 0.247, t, z + 0.201, 0.366, 0.037, 0.04, oak);
      slab(x + side * 0.244, 0.201, z + 0.158, 0.355, 0.456, 0.054, plum);
      slab(x + side * 0.244, 0.244, z + 0.181, 0.298, 0.363, 0.045, c);
      bud(x + side * 0.119, 0.801, z + 0.219, 0.058, 0.058, 0.049, gold);
    }
    slab(x, 1.827, z + 0.185, 1.45, 0.166, 0.61, trick ? oak : teal);
    for (let i = -3; i <= 3; i++)
      slab(x + 0.195 * i, 1.817, z + 0.474, 0.196, 0.15, 0.17, i % 2 ? cream : c, 0.043);
  }
  function windowBay(x, z, trick) {
    slab(x, 0.75, z + 0.041, 0.674, 1.021, 0.13, ink, 0.051);
    slab(x, 0.811, z + 0.097, 0.549, 0.882, 0.081, 0x32788c);
    slab(x, 0.849, z + 0.143, 0.49, 0.506, 0.019, sky);
    for (const side of [-1, 1]) {
      slab(x + side * 0.327, 0.768, z + 0.138, 0.077, 0.978, 0.11, cream);
      slab(x + side * 0.449, 0.776, z + 0.041, 0.157, 0.924, 0.084, trick ? plum : teal);
      for (let j = 0; j < 6; j++)
        slab(x + side * 0.449, 0.85 + j * 0.14, z + 0.092, 0.136, 0.036, 0.055, trick ? coral : mint);
    }
    slab(x, 0.783, z + 0.162, 0.041, 0.943, 0.048, cream);
    slab(x, 1.29, z + 0.162, 0.624, 0.053, 0.049, cream);
    slab(x, 0.706, z + 0.168, 0.837, 0.098, 0.26, cream);
    slab(x, 0.44, z + 0.22, 0.82, 0.22, 0.274, oak);
    slab(x, 0.58, z + 0.222, 0.899, 0.083, 0.311, copper);
    for (let j = 0; j < 7; j++) {
      const u = x + 0.113 * (j - 3),
        v = z + 0.24 + jitter(0.04);
      plant(u, 0.625, v, 0.159, 6);
      bud(u, 0.747 + jitter(0.052), v, 0.069, 0.064, 0.065, pick([cream, coral, gold]));
    }
  }
  function badge(x, y, z, trick) {
    for (const [r, c, d] of [
      [0.561, ink, 0],
      [0.524, gold, 0.051],
      [0.466, trick ? plum : teal, 0.099],
    ])
      tube(
        [
          [x, y, z + d],
          [x, y, z + d + 0.091],
        ],
        r,
        c,
        36,
      );
    if (trick) {
      tube(
        [
          [x - 0.18, y + 0.103, z + 0.205],
          [x - 0.156, y + 0.216, z + 0.205],
          [x - 0.044, y + 0.286, z + 0.205],
          [x + 0.098, y + 0.27, z + 0.205],
          [x + 0.176, y + 0.174, z + 0.205],
          [x + 0.157, y + 0.051, z + 0.205],
          [x, y - 0.052, z + 0.205],
          [x, y - 0.13, z + 0.205],
        ],
        0.052,
        cream,
        8,
      );
      bud(x, y - 0.254, z + 0.205, 0.064, 0.063, 0.043, cream);
    } else cycle(x, y, z + 0.211, 0.431, true);
  }
  const foundations = [];
  function building(x, z, trick = false) {
    const w = trick ? 2.16 : 2.79,
      d = trick ? 3.94 : 3.39,
      mid = z - d / 2;
    foundations.push([x, mid, w, d / 2]);
    // Give each dense roof its own tight bounds, independent of the road.
    at(x, mid, 0, true);
    slab(x, -0.016, mid, 2 * w + 0.21, 0.287, d + 0.2, ink, 0.065);
    slab(x, 0.14, mid, w * 2, 0.211, d + 0.13, trick ? oak : teal);
    slab(x, 0.28, mid, w * 2, 1.92, d, trick ? 0xffdec0 : 0xf6c552, 0.096);
    for (let j = 0; j < 6; j++)
      slab(x, 0.39 + j * 0.28, z - 0.011, w * 2 - 0.174, 0.029, 0.063, trick ? 0xe8b582 : 0xd99a43);
    for (const side of [-1, 1]) {
      const u = x + side * (w - 0.068);
      slab(u, 0.16, z + 0.028, 0.177, 2.07, 0.2, trick ? oak : cream);
      slab(u, 0.25, z + 0.026, 0.228, 0.23, 0.245, trick ? plum : teal);
      for (let j = 0; j < 3; j++) {
        const v = mid + (j - 1) * 0.93;
        slab(x + side * w, 0.79, v, 0.098, 1.07, 0.704, ink);
        slab(x + side * (w + 0.04), 0.862, v, 0.067, 0.919, 0.584, teal);
        slab(x + side * (w + 0.055), 0.862, v, 0.069, 0.523, 0.584, sky);
        slab(x + side * (w + 0.109), 0.862, v, 0.065, 0.919, 0.051, cream);
      }
      windowBay(x + side * (trick ? 1.282 : 0.487), z, trick);
      if (!trick) door(x + side * 1.5, z, false);
      const lantern = x + side * (trick ? 1.873 : 2.384);
      slab(lantern, 1.59, z + 0.107, 0.124, 0.141, 0.428, oak);
      post(lantern, 1.34, z + 0.294, 0.288, 0.109, 0xffd679, 9);
      for (const h of [1.29, 1.55]) post(lantern, h, z + 0.294, 0.064, 0.131, plum, 8);
      for (const dir of [-1, 1]) {
        const px = u + dir * 0.103;
        plant(px, 0.02, z + 0.203, 0.382);
        for (let k = 0; k < 3; k++)
          flower(px + jitter(0.22), z + 0.25 + jitter(0.15), pick([gold, cream, coral]));
      }
    }
    if (trick) door(x, z, true);
    const y = 2.308;
    roof(x, y, mid, w + 0.246, d * 0.5 + 0.418, trick ? 1.61 : 1.17, trick);
    if (trick) {
      // Folded gable, brass finials and a tier of tiny lookout windows.
      slab(x, 2.68, mid, 2.53, 0.87, 2.74, plum);
      for (let i = -3; i <= 3; i++) {
        slab(x + 0.331 * i, 2.981, mid + 1.403, 0.238, 0.459, 0.095, cream);
        slab(x + 0.331 * i, 3.034, mid + 1.462, 0.174, 0.349, 0.025, teal);
      }
      roof(x, 3.549, mid, 1.525, 1.786, 0.743, true);
      post(x, 4.26, mid, 0.389, 0.066, plum);
      bud(x, 4.619, mid, 0.158, 0.207, 0.158, gold);
      // Folded brass wings cup the ridge ornament. A faceted
      // turquoise light sits between the seams on the small roof.
      for (const side of [-1, 1]) {
        tube(
          [
            [x, 4.46, mid],
            [x + side * 0.22, 4.48, mid],
            [x + side * 0.379, 4.59, mid],
            [x + side * 0.47, 4.76, mid],
          ],
          [0.088, 0.092, 0.068, 0.012],
          gold,
          8,
        );
      }
      const kite = (u, t, lift) => [
        x + u,
        3.549 + 0.743 * (0.56 * t + 0.44 * t * t) + lift,
        mid + 1.786 * (1 - t),
      ];
      const corners = [
        [0, 0.13],
        [0.453, 0.45],
        [0, 0.795],
        [-0.453, 0.45],
      ];
      for (let j = 0; j < 4; j++) {
        const a = corners[j],
          b = corners[(j + 1) % 4];
        const center = point(...kite(-0.06, 0.49, 0.206), mint);
        const glass = [0x167378, 0x25a8a4, 0x67ccc3, 0x1b899a][j];
        point(...kite(...a, 0.062), glass);
        point(...kite(...b, 0.062), glass);
        g.i.push(center, center + 1, center + 2);
        tube([kite(...a, 0.027), kite(...b, 0.027)], 0.057, gold, 7);
      }
      for (const side of [-1, 1])
        tube(
          [
            [x + side * 1.12, y - 0.117, z + 0.503],
            [x + side * 0.39, y + 0.441, z + 0.525],
            [x, y + 0.56, z + 0.56],
          ],
          0.098,
          oak,
        );
    } else {
      slab(x, 3.077, mid, 2.28, 0.413, 1.03, navy, 0.095);
      slab(x, 3.43, mid, 2.36, 0.083, 1.167, cream);
      for (let j = -3; j <= 3; j++) {
        slab(x + j * 0.312, 3.161, mid + 0.536, 0.239, 0.207, 0.071, 0x62bbc0);
        slab(x + j * 0.312, 3.506, mid, 0.293, 0.054, 0.997, 0x438995);
      }
      for (let i = -2; i <= 2; i++) {
        const u = x + i * 0.23;
        slab(u, 1.93, z + 0.011, 0.161, 0.314, 0.199, cream);
      }
      arch(x, 1.85, z + 0.227, 0.79, cream, 0.061);
    }
    badge(x, 2.441, z + 0.526, trick);
  }
  building(16.5, 16);
  building(17.5, 88);
  building(11, 66, true);

  // New Mauville. A service tunnel cut into tilted red sandstone with a
  // riveted iron collar. Leave a full opening at (35,24) down to the sill.
  // Follow a vertical edge of the sandstone mesh from the grassy lip
  // down over its ledges. Shorter sprays break up the ends of the vines.
  function cascade(start, edge, count, lean) {
    const nodes = [];
    for (let i = 8; i >= 8 - count; i--) {
      const k = start + 3 * (10 * i + edge);
      nodes.push([g.p[k], g.p[k + 1], g.p[k + 2] + (i === 8 ? -0.042 : 0.019)]);
    }
    tube(nodes, 0.031, 0x396134, 5);
    let spray = 0;
    for (let i = 0; i < count; i++) {
      const a = nodes[i],
        b = nodes[i + 1];
      const steps = ceil(hypot(...b.map((q, j) => q - a[j])) / 0.186);
      for (let j = 0; j < steps; j++) {
        const [u, y, v] = a.map((q, k) => q + ((b[k] - q) * j) / steps);
        const phase = 2.4 * spray++ + edge + 7 * lean;
        const s = (1 - (0.46 * (i + j / steps)) / count) * (1 + 0.23 * cos(phase));
        for (const side of [-1, 1]) {
          const angle = PI * 0.5 + side * 0.92 + 0.49 * sin(phase + side) + lean;
          leaf(
            u,
            y,
            v,
            angle,
            0.31 * s,
            -(0.17 + 0.12 * cos(phase + side)) * s,
            0.139 * s,
            i === 0 ? 0x97bd41 : side === 1 ? 0x267451 : 0x509638,
          );
        }
      }
    }
  }
  function crag(x, z, w, h, d, falls = []) {
    at(x, z);
    const c = pick([0xbc7e62, 0xb87354, 0xb27a5d]),
      lit = mix(c, 0xffd590, 0.44);
    const start = g.p.length;
    form(
      x,
      -0.052,
      z,
      w,
      h,
      d,
      [
        [0, 1, 0x563f4b],
        [0.19, 0.98, 0x885449],
        [0.48, 0.86, c],
        [0.536, 0.83, lit],
        [0.553, 0.81, 0x905444],
        [0.68, 0.85, c],
        [0.887, 0.749, lit],
        [0.92, 0.68, 0x859640],
        [1, 0.495, 0xa8bc56],
      ],
      10,
      0.117,
    );
    for (const fall of falls) cascade(start, ...fall);
    plant(x, h - 0.102, z, 0.415);
    for (let i = 0; i < 3; i++) {
      const t = between(0.37, 2.7);
      bud(x + 0.48 * w * cos(t), h * 0.952, z + 0.56 * d * sin(t), 0.27, 0.153, 0.25, 0x78a53a);
    }
  }
  for (let j = 0; j < 5; j++)
    crag(j * 1.39 - 0.41, 61.06 + j * 0.421, 1.52, between(2.18, 3.43), j >= 3 ? 1.25 : 1.94);
  for (const args of [
    [36, 19.8, 1.41, 3.35, 2.06],
    [37.38, 20.13, 1.16, 3.96, 2.41],
    [34.71, 21.54, 1.77, 2.71, 1.8],
    [36, 22.03, 1.68, 3.51, 1.49, [[3, 3, -0.27]]],
    [37.59, 22.87, 0.947, 2.6, 1.75],
    [
      33.56,
      23.31,
      0.818,
      2.041,
      1.066,
      [
        [3, 6, 0.14],
        [2, 2, -0.25],
      ],
    ],
    [
      36.49,
      23.43,
      1.017,
      2.413,
      1.073,
      [
        [2, 5, -0.21],
        [1, 2, 0.09],
      ],
    ],
  ])
    crag(...args);
  at(35, 24);
  slab(35, 0.011, 24, 1.617, 0.061, 0.972, navy);
  slab(35, 0.022, 23.488, 1.46, 1.516, 0.165, 0x132436);
  tube(
    [
      [35, 1.323, 23.394],
      [35, 1.323, 23.566],
    ],
    0.687,
    0x132436,
    25,
  );
  for (const [r, c, v] of [
    [0.955, oak, 23.85],
    [0.859, ink, 23.953],
    [0.761, marine, 24.03],
  ]) {
    arch(35, 1.312, v, r, c, 0.115);
    for (const side of [-1, 1]) slab(35 + side * r, 0.031, v, 0.213, 1.294, 0.235, c);
  }
  for (let j = 0; j <= 10; j++) {
    const a = (PI * j) / 10;
    bud(35 + 0.867 * cos(a), 1.312 + 0.867 * sin(a), 24.081, 0.052, 0.052, 0.048, gold);
  }
  for (const side of [-1, 1])
    for (let j = 0; j < 6; j++)
      slab(35 + side * 0.806, 0.079 + j * 0.157, 24.141, 0.195, 0.151, 0.077, j % 2 ? ink : gold);
  slab(35, 1.939, 24.052, 0.566, 0.443, 0.139, teal);
  tube(
    [
      [35.057, 2.346, 24.152],
      [34.902, 2.157, 24.152],
      [35.096, 2.157, 24.152],
      [34.963, 1.986, 24.152],
    ],
    0.038,
    gold,
  );

  // Pale sea walls along the narrow causeways. The gaps on the southern
  // bank and the breaks beside the bridge abutments are real landing sites.
  const seaWall = (x, z) => {
    const t = map.tile(x, z);
    return t >= 0x3d && t <= 0x4f && t !== 0x40;
  };
  const fence = (x, z) => {
    const t = map.tile(x, z);
    return t >= 0x132 && t <= 0x14a;
  };
  for (let z = 0; z < 100; z++)
    for (let x = 0; x < 40; x++) {
      const stoneWall = seaWall(x, z);
      if (!stoneWall && !fence(x, z)) continue;
      at(x, z);
      if (stoneWall) {
        post(x, -0.012, z, 0.492, 0.135, 0x898678, 7);
        post(x, 0.369, z, 0.161, 0.164, cream, 7);
        if ((x + z) % 4 === 0) post(x, 0.513, z, 0.053, 0.119, teal);
      } else {
        post(x, -0.017, z, 0.668, 0.077, 0x446268);
        post(x, 0.557, z, 0.146, 0.101, 0xa8c6b1);
        post(x, 0.47, z, 0.06, 0.087, copper);
      }
      for (const [a, b] of [
        [1, 0],
        [0, 1],
      ]) {
        if (!(stoneWall ? seaWall : fence)(x + a, z + b)) continue;
        if (stoneWall) {
          slab(x + 0.5 * a, 0.033, z + 0.5 * b, a + 0.137, 0.285, b + 0.137, 0xb98c68);
          slab(x + 0.5 * a, 0.283, z + 0.5 * b, a + 0.115, 0.143, b + 0.115, 0xffe7b1);
          tube(
            [
              [x, 0.165, z],
              [x + a, 0.165, z + b],
            ],
            0.079,
            0x539484,
          );
        } else {
          for (const h of [0.228, 0.5])
            tube(
              [
                [x, h, z],
                [x + 0.5 * a, h - 0.042, z + 0.5 * b],
                [x + a, h, z + b],
              ],
              0.026,
              0x66867d,
              5,
            );
        }
      }
      if (random() < 0.56) plant(x + jitter(0.19), 0.008, z + jitter(0.184), between(0.28, 0.56));
      if (random() < 0.28) {
        const c = pick([cream, 0xff9851, 0xff6684]);
        for (let j = 0; j < 5; j++) flower(x + jitter(0.38), z + jitter(0.4), c);
      }
    }

  // Double-rooted Secret Base tree. Both hollows face the narrow south
  // shelf. Neither the concealed entries nor the four buried items get signs.
  at(16.5, 25);
  tree(16.5, 24.91, 0.826);
  for (const side of [-1, 1]) {
    const x = 16.5 + side * 0.5;
    tube(
      [
        [x + side * 0.085, -0.04, 25],
        [x, 0.522, 24.94],
        [16.5 + side * 0.191, 1.24, 24.84],
        [16.5 + side * 0.46, 1.796, 24.828],
      ],
      [0.45, 0.389, 0.33, 0.156],
      oak,
      10,
    );
    for (const dir of [-1, 1])
      tube(
        [
          [x + dir * 0.399, 0.043, 25.34],
          [x + dir * 0.284, 0.28, 25.23],
          [x, 0.829, 25.04],
        ],
        [0.078, 0.119, 0.087],
        copper,
      );
    bud(x, 0.46, 25.272, 0.23, 0.28, 0.088, 0x432a37, 11);
    arch(x, 0.46, 25.344, 0.23, 0xb57046, 0.039);
    for (let j = 0; j < 5; j++) leaf(x, 0.81, 25.32, j * 0.82, 0.22, -0.19, 0.092, 0x518939);
  }
  // Wetland plants in the lee of each island. Cupped pads have a notch
  // and split vein, and rushes carry an amber seed head above the water.
  for (const [x, z, dir] of [
    [14.32, 25, -1],
    [17.36, 26.65, 1],
    [27.5, 47.35, 1],
    [24.87, 46.43, -1],
    [32.46, 27, -1],
    [8.32, 19.66, 1],
    [31.29, 52.2, -1],
    [36.66, 62.61, 1],
    [29.33, 66.04, -1],
    [6.77, 29.4, 1],
    [1.37, 38.9, -1],
    [14.57, 73.72, -1],
    [19.8, 66.15, 1],
    [36.37, 56.8, 1],
  ]) {
    at(x, z);
    for (let j = 0; j < 9; j++) {
      const u = x + dir * between(0.09, 1.23),
        v = z + jitter(0.88);
      if (!wet(round(u), round(v)) || onDeck(round(u), round(v))) continue;
      const s = between(0.082, 0.215),
        t = tau * random();
      const a = point(u, 0.045, v, 0x267465);
      for (let k = 0; k <= 10; k++) {
        const r = t + k * 0.561;
        point(u + s * cos(r), 0.059 + 0.012 * sin(3 * r), v + s * sin(r), 0x8dbd46);
        if (k) g.i.push(a, a + k + 1, a + k);
      }
      if (j % 4 === 0) {
        for (let k = 0; k < 6; k++) leaf(u, 0.061, v, (k * tau) / 6, s * 0.59, 0.063, s * 0.16, 0xffafb1);
        bud(u, 0.097, v, 0.038, 0.041, 0.036, gold);
      }
    }
    for (let j = 0; j < 7; j++) {
      const u = x + jitter(0.19),
        v = z + jitter(0.51),
        h = between(0.341, 0.635);
      plant(u, 0.027, v, h * 0.55, 6);
      tube(
        [
          [u, 0.01, v],
          [u + 0.057, h * 0.69, v],
          [u + 0.123, h, v],
        ],
        [0.017, 0.013, 0.008],
        0x80a43d,
        4,
      );
      bud(u + 0.122, h, v, 0.031, 0.096, 0.034, 0xc57232, 5);
    }
  }

  // Berry plot. Keep the three planting centres bare for all growth stages.
  at(6, 11);
  path(
    [
      [5, 11],
      [7, 11],
    ],
    0.672,
  );
  form(
    6,
    -0.005,
    11,
    1.801,
    0.067,
    0.582,
    [
      [0, 1, 0x785337],
      [0.49, 0.96, 0xd99a54],
      [1, 0.89, 0x93522f],
    ],
    22,
  );
  for (let x = 5; x <= 7; x++) {
    form(
      x,
      0.043,
      11,
      0.48,
      0.058,
      0.384,
      [
        [0, 1, 0x623635],
        [0.76, 0.89, 0x995331],
        [1, 0.59, 0xa66437],
      ],
      12,
      0.053,
    );
    for (let j = 0; j < 9; j++)
      stone(x + jitter(0.426), 11 + (j % 2 ? -0.391 : 0.391), between(0.034, 0.087), 0.057, 0.031);
  }

  for (const { x, z } of map.signs) {
    if (![3, 0x1b].includes(map.tile(x, z))) continue;
    const first = root.children.length;
    sign(x, z);
    at(x, z);
    // Bake the brush's boards and bolts into the surrounding sector with
    // the original rounded normals. Only texture seams can be welded.
    for (const part of root.children.slice(first)) {
      part.updateMatrix();
      const geo = mergeVertices(part.geometry.deleteAttribute("uv"), 1e-6);
      geo.applyMatrix4(part.matrix);
      const tint = new T.BufferAttribute(new Float32Array(geo.attributes.position.count * 3), 3);
      for (let i = 0; i < tint.count; i++) part.material.color.toArray(tint.array, i * 3);
      geo.setAttribute("color", tint);
      g.boards.push(geo);
      root.remove(part);
    }
    if (x === 9 && z === 51) {
      // Blue parking plaque and cream P on the north edge of the overlook.
      slab(x, 0.561, z + 0.094, 0.67, 0.471, 0.062, marine);
      tube(
        [
          [x - 0.081, 0.631, z + 0.15],
          [x - 0.081, 0.959, z + 0.15],
          [x + 0.059, 0.959, z + 0.15],
          [x + 0.106, 0.921, z + 0.15],
          [x + 0.106, 0.846, z + 0.15],
          [x + 0.051, 0.796, z + 0.15],
          [x - 0.081, 0.796, z + 0.15],
        ],
        0.025,
        cream,
      );
    } else {
      if (x === 15 && z === 25)
        tube(
          [
            [x - 0.3, 0.892, z + 0.112],
            [x + 0.158, 0.816, z + 0.112],
            [x - 0.125, 0.713, z + 0.112],
            [x + 0.309, 0.65, z + 0.112],
          ],
          0.023,
          coral,
        );
      for (const side of [-1, 1]) {
        plant(x + side * 0.286, 0, z + 0.021, 0.263);
        stone(x + side * 0.19, z + 0.118, 0.134, 0.14);
      }
    }
  }

  // Stagger the forest canopy. Test actual trunk cells, and use smaller
  // crowns on the front row by the junction, berry bed and southern lane.
  const forest = (x, z) => [0xc6, 0xc7, 0x16, 0x17].includes(map.tile(x, z)) && map.solid(x, z);
  const trunks = [];
  for (let z = 0; z < 100; z++)
    for (let x = 0; x < 40; x++) {
      if (!forest(x, z)) continue;
      const front = !forest(x, z - 1),
        edge = front || !forest(x, z + 1) || !forest(x - 1, z) || !forest(x + 1, z);
      const u = x + jitter(0.217),
        v = z + jitter(0.21);
      const fringe = (z >= 74 && z <= 87 && x >= 6 && x <= 7) || (z >= 25 && z <= 29 && x <= 36);
      if (!fringe && trunks.every(([a, b]) => hypot(a - u, b - v) > (edge ? 1.83 : 2.28))) {
        let s = front ? between(0.52, 0.742) : edge ? between(0.732, 1.03) : between(0.936, 1.387);
        if (z >= 74 && z <= 87 && x === 5) s = 0.55;
        if ((z >= 25 && z <= 29 && x >= 37) || (z >= 13 && z <= 18 && x >= 30)) s = 0.44;
        if (z === 19 && x >= 7 && x <= 16) s = 0.358;
        if (z >= 15 && z <= 18 && x <= 3) s = 0.384;
        tree(u, v, s);
        trunks.push([u, v]);
      }
      if (edge) {
        at(x, z);
        for (let j = 0; j < 3; j++) {
          const a = x + jitter(0.331),
            b = z + jitter(0.336),
            s = between(0.21, 0.46);
          bud(a, 0.126, b, s, s * between(0.7, 1.23), s * 0.82, pick([0x448445, 0x5a9735, 0x86ac39]));
          plant(a, 0.073, b + 0.131, s * 1.16, 7);
        }
        if (random() < 0.45)
          stone(x + jitter(0.38), z + jitter(0.4), between(0.18, 0.372), between(0.16, 0.39));
      }
    }
  // Close the forest only along the unconnected parts of the west edge.
  for (let z = 83; z < 100; z += 2.38) tree(-1.44 + jitter(0.25), z, between(0.94, 1.36));
  for (const [x, z] of [
    [33, 25],
    [34, 27],
    [25, 93],
    [27, 94],
    [26, 95],
    [29, 94],
    [28, 95],
    [31, 94],
    [30, 95],
  ]) {
    const c = pick([0xff8267, 0xffaa39, 0xfff5c4]);
    at(x, z);
    for (let j = 0; j < 5; j++) {
      const u = x + jitter(0.304),
        v = z + jitter(0.29);
      plant(u, 0, v, 0.223, 5);
      for (let k = 0; k < 4; k++) flower(u + jitter(0.116), v + jitter(0.116), k === 0 ? cream : c);
    }
  }
  // Taller folded fans and seedheads at the toes of the encounter patches.
  // RegionBrush supplies the flexible blades on each individual 00D tile.
  for (let z = 0; z < 100; z++)
    for (let x = 0; x < 40; x++) {
      if (map.tile(x, z) !== 13) continue;
      if ((z >= 53 && z <= 56 && x >= 33 && x <= 35) || (z === 69 && x === 30)) continue;
      at(x, z);
      const u = x + jitter(0.37),
        v = z + jitter(0.365);
      for (let j = 0; j < 7; j++)
        leaf(u, 0.002, v, j * 2.4, 0.264, between(0.32, 0.562), 0.071, pick([0x5fab3b, 0x8abb36, 0x409459]));
      if (random() < 0.4)
        for (let j = 0; j < 3; j++) {
          const a = u + jitter(0.147),
            b = v + jitter(0.149),
            h = between(0.391, 0.607);
          tube(
            [
              [a, 0.19, b],
              [a + 0.13, h, b],
            ],
            0.01,
            0xb1c452,
            4,
          );
          bud(a + 0.13, h, b, 0.024, 0.079, 0.022, 0xe9ce58, 5);
        }
    }
  // RegionBrush scatters tiles from one seeded stream. Keep the same
  // pigment, blades and flowers downstream of every omitted meadow.
  // The .77-wide buried strokes reject all blades, leaving only gravel
  // trials. Beneath solid plinths every tuft is off the path.
  function advance(n) {
    for (let i = 0; i < n; i++) random();
  }
  function skipTufts(x, z) {
    const solid = map.solid(x, z);
    for (let i = 0; i < (solid ? 19 : 46); i++) {
      const u = x - 0.5 + random(),
        v = z - 0.5 + random();
      advance(2); // pigment and lane threshold
      const j = z + Math.sign(v - z);
      const end = wet(x, j) || onDeck(x, j) ? 0 : max(0, abs(v - z) - 0.32);
      const edge = hypot(u - x, end) - 0.77 + 0.078 * sin(v * 11 + u * 4) + 0.063 * cos(v * 4 + u * 7.7);
      if (edge < -0.18 && random() < 0.112) advance(2);
    }
    if (!solid && random() < 0.17) advance(7 * 3); // seven flower sites, all on the stroke
  }
  // Use the brush's submerged backing instead of a second full meadow
  // under opaque surfaces. Leave a ring for the distorted shoreline, keep
  // every opening through to the lower road, and allow for blade overhang
  // around the building plinths. Only the terrain pass sees this mask.
  const { terrain } = brush;
  if (terrain)
    brush.terrain = () => {
      const { water } = map;
      let pending;
      map.water = (x, z) => {
        if (pending) {
          skipTufts(...pending);
          pending = undefined;
        }
        if (water(x, z)) return true;
        // The backing samples four corners in place of an 8x8 grid. Defer
        // gravel until those four samples run. Leave the last column alone
        // because the off-map apron starts without a water callback.
        if (x < map.width - 1 && (interior(x, z, wet) || paved(x, z))) {
          advance(64 - 4);
          pending = [x, z];
          return true;
        }
        if (
          map.solid(x, z) &&
          foundations.some(([u, v, w, d]) => abs(x - u) + 0.85 < w && abs(z - v) + 0.85 < d)
        ) {
          advance(64 - 4 + 19 * 15);
          return true;
        }
        return false;
      };
      try {
        terrain();
      } finally {
        map.water = water;
      }
    };
  // Work on packed positions, but keep the original smooth normals on
  // every surviving vertex. In particular the joined rings of the rails
  // need their end caps during normal generation.
  function visibleFaces(geo, { p, i, c: color, shells }) {
    const packed = geo.attributes.position.array.map((v) => round(v * 768));
    const inWake = (k) => mobile(p[k + 1], color[k], color[k + 1], color[k + 2]);
    const land = (x, z) =>
      x >= 0 && x < map.width && z >= 0 && z < map.height && !map.water(x, z) && !wet(x, z) && !onDeck(x, z);
    function hidden(a, b, c, closed) {
      if (inWake(a) || inWake(b) || inWake(c)) return false;
      if (max(packed[a + 1], packed[b + 1], packed[c + 1]) < 0) {
        // Only cut below a continuous patch of solid ground. Keep the
        // cliff toes and margins against the recessed water backing.
        const x = round(p[a]),
          z = round(p[a + 2]);
        if (
          abs(p[b] - x) < 1.49 &&
          abs(p[c] - x) < 1.49 &&
          abs(p[b + 2] - z) < 1.49 &&
          abs(p[c + 2] - z) < 1.49 &&
          interior(x, z, land)
        )
          return true;
      }
      if (closed) {
        const x = packed[b] - packed[a],
          y = packed[b + 1] - packed[a + 1],
          z = packed[b + 2] - packed[a + 2];
        const u = packed[c] - packed[a],
          v = packed[c + 1] - packed[a + 1],
          w = packed[c + 2] - packed[a + 2];
        const nx = y * w - z * v,
          ny = z * u - x * w,
          nz = x * v - y * u;
        // Bound the dot product for rays toward the eye, divided by rise.
        // At .76 pitch and <= .38*sqrt(2.22) half-height the far edge
        // has dz/dy < 4.1. Pad to [-1,5] and allow eight tiles sideways
        // per tile up, including split views and the sun (32.4,20,8.6).
        if (ny + 8 * abs(nx) + max(5 * nz, -nz) <= 0) return true;
      }
      const masks = solids.get(round(p[a]) + 64 * round(p[a + 2]));
      return masks?.some(
        (test) =>
          test(p[a], p[a + 1], p[a + 2]) && test(p[b], p[b + 1], p[b + 2]) && test(p[c], p[c + 1], p[c + 2]),
      );
    }
    const indices = [],
      remap = new Int32Array(p.length / 3).fill(-1);
    let count = 0;
    let edge = 0;
    for (let j = 0; j < i.length; j += 3) {
      while (j === shells[edge]) edge++;
      if (hidden(i[j] * 3, i[j + 1] * 3, i[j + 2] * 3, edge % 2)) continue;
      for (let k = j; k < j + 3; k++) {
        if (remap[i[k]] < 0) remap[i[k]] = count++;
        indices.push(remap[i[k]]);
      }
    }
    for (const [key, attr] of Object.entries(geo.attributes)) {
      const out = new T.BufferAttribute(new Float32Array(3 * count), 3);
      for (let j = 0; j < remap.length; j++) if (remap[j] >= 0) out.copyAt(remap[j], attr, j);
      geo.setAttribute(key, out);
    }
    geo.setIndex(indices);
  }
  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.84, side: T.DoubleSide });
  for (const bin of bins.values()) {
    const { p, c, i, kind } = bin;
    if (!i.length) continue;
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    geo.setAttribute("color", new T.Float32BufferAttribute(c, 3));
    geo.setIndex(i);
    geo.computeVertexNormals();
    if (!kind) visibleFaces(geo, bin);
    if (!geo.index.count) continue;
    const mesh = new T.Mesh(bin.boards.length ? mergeGeometries([geo, ...bin.boards]) : geo, material);
    mesh.userData.fieldMaterial = kind;
    root.add(mesh);
  }
  bins.clear();
}
