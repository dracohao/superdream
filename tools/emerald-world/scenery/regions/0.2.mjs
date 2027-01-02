// Mauville City · Route 111 above, Cycling Road below.
export const name = "Mauville City";
// Wally, his uncle, Wattson and Scott are events 6, 7, 8 and 11. The X Speed
// at (28,19) is a flag-controlled prop (9) and has no town actor.
export const actors = {
  1: 3,
  2: 3,
  3: 8,
  4: 4,
  5: 3,
  6: 3,
  7: 2,
  8: 2,
  10: 2,
  11: 8,
};

// Water, beach and banks are drawn by shoreline.mjs.
export const shore = { kind: "cliff" };

export default function mauville({ T, root, map, buildings, random, tree, path, flower, boulder }) {
  const { PI, sin, cos, hypot, floor, abs, min, max, sqrt } = Math;
  const tau = 2 * PI,
    sides = [-1, 1];
  const wiggle = (r) => (random() * 2 - 1) * r;
  const pick = (a) => a[floor(random() * a.length)];
  const night = 0x243644,
    ink = 0x303049,
    sea = 0x205767,
    jade = 0x198582;
  const mint = 0x59c5af,
    ice = 0xaff2db,
    sky = 0x63bad0,
    blue = 0x287ead;
  const coal = 0x492d33,
    bark = 0x773e30,
    wood = 0xb85f37,
    copper = 0xd9833f;
  const brass = 0xe99b30,
    lemon = 0xffce38,
    butter = 0xffe68a,
    pearl = 0xfff7dc;
  const stucco = 0xffe6b0,
    plaster = 0xf2c078,
    clay = 0xcd553c,
    red = 0xe8413d;
  const berry = 0xb53355,
    rose = 0xf57583,
    plum = 0x663454,
    grape = 0x834e7d;
  const pollen = [lemon, 0xffab35, 0xfff2b0, pearl],
    coral = [rose, 0xff9477, pearl];
  const foliage = [0x397748, 0x56943a, 0x78ab3d, 0x9dc847];

  // Build indexed patches at the field compiler's culling scale. Keep the
  // highlight on a rolled edge continuous, splitting normals at each rebate.
  const patches = new Map(),
    palette = new Map();
  function patch(x, z) {
    const id = floor((x + 0.5) / 5) + 32 * floor((z + 0.5) / 5);
    if (!patches.has(id)) patches.set(id, { positions: [], colors: [], faces: [] });
    return patches.get(id);
  }
  function point(g, p, c, value = 1) {
    if (!palette.has(c)) palette.set(c, new T.Color(c));
    const { r, g: green, b } = palette.get(c);
    g.colors.push(r * value, green * value, b * value);
    return g.positions.push(...p) / 3 - 1;
  }
  function face(c, pts, light = []) {
    const g = patch(pts[0][0], pts[0][2]);
    const base = g.positions.length / 3;
    pts.forEach((p, j) => {
      point(g, p, c, light[j]);
      if (j > 1) g.faces.push(base, base + j - 1, base + j);
    });
  }
  function join(g, a, b, n, loop = true) {
    for (let i = 0; i < (loop ? n : n - 1); ++i) {
      const j = (i + 1) % n;
      g.faces.push(a + i, b + i, b + j, a + i, b + j, a + j);
    }
  }
  function rim(w, d, r, n) {
    const a = w / 2,
      b = d / 2;
    if (!r)
      return [
        [a, b],
        [-a, b],
        [-a, -b],
        [a, -b],
      ];
    // Preserve the straight edges between arcs after 1/768-tile packing.
    r = min(a * 0.86, b * 0.86, r);
    const pts = [];
    for (let k = 0; k < 4; k++) {
      const x = (k === 0 || k === 3 ? 1 : -1) * (a - r);
      const z = (k < 2 ? 1 : -1) * (b - r);
      for (let j = 0; j <= n; j++) {
        const t = ((k + j / n) * PI) / 2;
        pts.push([x + r * cos(t), z + r * sin(t)]);
      }
    }
    return pts;
  }
  // A course follows a series of horizontal profiles [height,width,depth,
  // corner radius,light]. Upright plaques use the same profiles facing south.
  function course(c, x, y, z, profiles, front = false, n = 2) {
    const g = patch(x, z);
    let prior, ring;
    for (const [h, w, d, r, value] of profiles) {
      ring = rim(w, d, r, n).map(([u, v]) => (front ? [x + u, y - v, z + h] : [x + u, y + h, z + v]));
      const start = g.positions.length / 3;
      for (const p of ring) point(g, p, c, value);
      if (prior !== undefined) join(g, prior, start, ring.length);
      prior = start;
    }
    face(c, ring.reverse());
  }
  function slab(c, x, y, z, w, h, d, r = 0.05) {
    const e = min(0.045, h * 0.26, w * 0.11, d * 0.11);
    course(
      c,
      x,
      y,
      z,
      [
        [-h / 2, w, d, r, 0.56],
        [h / 2 - e, w, d, r, 0.91],
        [h / 2, w - e * 1.34, d - e * 1.34, r, 1.16],
      ],
      false,
      r > 0.12 ? 3 : 1,
    );
  }
  function panel(c, x, y, z, w, h, d, r = 0.045) {
    const e = min(d * 0.34, 0.027, w * 0.11, h * 0.11);
    course(
      c,
      x,
      y,
      z,
      [
        [-d, w, h, r, 0.54],
        [-e, w, h, r, 0.85],
        [0, w - e * 1.4, h - e * 1.4, r, 1.15],
      ],
      true,
      r > 0.12 ? 3 : 1,
    );
  }
  function turn(c, x, y, z, profile, n = 12, front = false) {
    const g = patch(x, z);
    let last, ring;
    for (const [h, r, value] of profile) {
      const start = g.positions.length / 3;
      ring = [];
      for (let j = 0; j < n; j++) {
        const a = (tau * j) / n,
          u = r * cos(a),
          v = r * sin(a);
        const p = front ? [x + u, y - v, z + h] : [x + u, y + h, z + v];
        point(g, p, c, value);
        ring.push(p);
      }
      if (last !== undefined) join(g, last, start, n);
      last = start;
    }
    face(c, ring.reverse());
  }
  function coin(c, x, y, z, r, d = 0.04, n = 20) {
    turn(
      c,
      x,
      y,
      z,
      [
        [-d, r, 0.5],
        [-d * 0.31, r],
        [0, r * 0.95, 1.2],
      ],
      n,
      true,
    );
  }
  function orb(c, x, y, z, rx, ry = rx, rz = rx, n = 8) {
    const g = patch(x, z);
    const lo = point(g, [x, y - ry, z], c, 0.31),
      hi = point(g, [x, y + ry, z], c, 1.24);
    for (let j = -1; j <= 1; j++) {
      const k = g.positions.length / 3;
      for (let i = 0; i < n; i++) {
        const a = (i * tau) / n,
          s = j ? 0.72 : 1;
        point(
          g,
          [x + rx * s * cos(a), y + ry * j * 0.7, z + rz * s * sin(a)],
          c,
          0.78 + 0.31 * j + 0.06 * cos(a),
        );
        const t = k + ((i + 1) % n);
        if (j === -1) g.faces.push(lo, k + i, t);
        if (j === 1) g.faces.push(hi, t, k + i);
      }
      if (j > -1) join(g, k - n, k, n);
    }
  }
  function rod(c, a, b, r, end = r, n = 6) {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      dz = b[2] - a[2];
    const l = hypot(dx, dy, dz),
      f = hypot(dx, dz),
      x = f ? dz / f : 1,
      z = f ? -dx / f : 0;
    const g = patch(a[0], a[2]),
      base = g.positions.length / 3;
    for (const p of [a, b]) {
      const radius = p === a ? r : end;
      for (let j = 0; j < n; j++) {
        const t = ((j + 0.5) * tau) / n,
          u = cos(t) * radius,
          v = (sin(t) * radius) / l;
        point(
          g,
          [p[0] + u * x - v * dy * z, p[1] - v * f, p[2] + u * z + v * dy * x],
          c,
          0.93 - 0.17 * sin(t),
        );
      }
    }
    join(g, base, base + n, n);
  }
  function pipe(c, pts, r, n = 6) {
    for (let i = 1; i < pts.length; ++i) rod(c, pts[i - 1], pts[i], r, r, n);
  }
  function hoop(c, x, y, z, r, tube, n = 24, start = 0, arc = tau) {
    const g = patch(x, z),
      base = g.positions.length / 3,
      full = arc === tau;
    for (let j = 0; j < (full ? n : n + 1); j++) {
      const a = start + (arc * j) / n;
      for (let k = 0; k < 6; k++) {
        const b = (tau * k) / 6,
          d = r + tube * cos(b);
        point(g, [x + d * cos(a), y + d * sin(a), z + tube * sin(b)], c, 0.9 + 0.17 * sin(b));
      }
      if (j) join(g, base + (j - 1) * 6, base + j * 6, 6);
    }
    if (full) join(g, base + (n - 1) * 6, base, 6);
  }

  // Enamel lettering. The different shop fronts have their own proportions,
  // but share a single weight and rounded stroke endings.
  const letters = {
    A: [
      [-3, -4, 0, 4, 3, -4],
      [-2, -1, 2, -1],
    ],
    B: [
      [-3, -4, -3, 4, 1, 4, 3, 2, 1, 0, -3, 0],
      [1, 0, 3, -2, 1, -4, -3, -4],
    ],
    E: [
      [3, 4, -3, 4, -3, -4, 3, -4],
      [-3, 0, 2, 0],
    ],
    G: [[3, 3, 1, 4, -1, 4, -3, 2, -3, -2, -1, -4, 3, -4, 3, 0, 0, 0]],
    I: [
      [-2, 4, 2, 4],
      [0, 4, 0, -4],
      [-2, -4, 2, -4],
    ],
    K: [
      [-3, 4, -3, -4],
      [3, 4, -3, -1],
      [-1, 1, 3, -4],
    ],
    L: [[-3, 4, -3, -4, 3, -4]],
    M: [[-3, -4, -3, 4, 0, -1, 3, 4, 3, -4]],
    R: [
      [-3, -4, -3, 4, 1, 4, 3, 2, 1, 0, -3, 0],
      [0, 0, 3, -4],
    ],
    T: [
      [-3, 4, 3, 4],
      [0, 4, 0, -4],
    ],
    U: [[-3, 4, -3, -2, -1, -4, 1, -4, 3, -2, 3, 4]],
    V: [[-3, 4, 0, -4, 3, 4]],
    Y: [
      [-3, 4, 0, 0, 3, 4],
      [0, 0, 0, -4],
    ],
  };
  function word(text, x, y, z, h, c) {
    const s = h / 8;
    for (let j = 0; j < text.length; j++) {
      const u = x + (j - (text.length - 1) * 0.5) * s * 10;
      for (const stroke of letters[text[j]]) {
        const pts = [];
        for (let k = 0; k < stroke.length; k += 2) pts.push([u + s * stroke[k], y + s * stroke[k + 1], z]);
        // Keep the lit face continuous at small sizes and oblique angles.
        for (let k = 1; k < pts.length; k++) {
          const [a, b] = pts[k - 1],
            [d, e] = pts[k],
            r = (s * 1.01) / hypot(d - a, e - b);
          const v = (d - a) * r,
            l = (e - b) * r;
          face(c, [
            [a + l, b - v, z],
            [d + l, e - v, z],
            [d - l, e + v, z],
            [a - l, b + v, z],
          ]);
        }
        for (const [a, b] of pts) {
          const cap = [];
          for (let i = 0; i < 8; i++) cap.push([a + s * cos((i * PI) / 4), b + s * sin((i * PI) / 4), z]);
          face(c, cap);
        }
      }
    }
  }
  function bolt(x, y, z, r, c, flat = false) {
    const p = [
      [0.03, 1],
      [0.6, 1],
      [-0.03, 0.18],
      [0.55, 0.18],
      [-0.46, -1],
      [-0.14, -0.12],
      [-0.61, -0.12],
    ];
    for (const tri of [
      [0, 2, 1],
      [0, 6, 2],
      [6, 5, 2],
      [2, 5, 3],
      [5, 4, 3],
    ])
      face(
        c,
        tri.map((i) =>
          flat ? [x + p[i][0] * r, y, z - p[i][1] * r] : [x + p[i][0] * r, y + p[i][1] * r, z],
        ),
      );
  }
  function spark(x, y, z, r, c) {
    for (let j = 0; j < 4; j++) {
      const a = (j * PI) / 2;
      const p = (t, d) => [x + 0.8 * r * d * cos(t), y + r * d * sin(t), z];
      face(c, [[x, y, z + 0.025], p(a, 1), p(a + PI / 4, 0.38), p(a + PI / 2, 1)], [1.32, 1, 0.77, 1]);
    }
  }

  // Folded lance leaves, sprays of nasturtiums and clover between the posts.
  function leaf(x, y, z, a, r, lift, c) {
    const u = r * cos(a),
      v = r * sin(a),
      w = 0.34;
    const g = patch(x, z),
      k = point(g, [x, y, z], c, 0.42);
    point(g, [x + u * 0.54 - v * w, y + lift * 0.72 + r * 0.19, z + v * 0.54 + u * w], c, 0.85);
    point(g, [x + u * 0.6, y + lift * 0.76 + r * 0.31, z + v * 0.6], c, 1.16);
    point(g, [x + u * 0.54 + v * w, y + lift * 0.72 + r * 0.19, z + v * 0.54 - u * w], c, 0.74);
    point(g, [x + u, y + lift, z + v], c, 1.24);
    g.faces.push(k, k + 1, k + 2, k, k + 2, k + 3, k + 1, k + 4, k + 2, k + 2, k + 4, k + 3);
  }
  function blossom(x, y, z, r, c) {
    const g = patch(x, z),
      k = point(g, [x, y, z], brass);
    for (let j = 0; j < 5; j++) {
      const a = (j * tau) / 5,
        u = cos(a) * r,
        v = sin(a) * r;
      const n = point(g, [x + u * 0.49 - v * 0.42, y + r * 0.19, z + v * 0.49 + u * 0.42], c, 0.91);
      point(g, [x + u, y + r * 0.46, z + v], c, 1.3);
      point(g, [x + u * 0.49 + v * 0.42, y + r * 0.19, z + v * 0.49 - u * 0.42], c);
      g.faces.push(k, n, n + 1, k, n + 1, n + 2);
    }
  }
  function shrub(x, y, z, r, h, petals, depth = r) {
    orb(0x407448, x, y + h * 0.38, z, r * 0.84, h * 0.57, depth * 0.82);
    for (let j = 0; j < 12 + floor(r * 24); j++) {
      const a = j * 2.4,
        t = sqrt(random()),
        l = sqrt(1 - t * t);
      const u = x + r * t * cos(a) * 0.79,
        v = z + depth * t * sin(a) * 0.79;
      const b = y + h * (0.39 + 0.48 * l);
      leaf(u, b, v, a + wiggle(0.72), r * (0.26 + random() * 0.26), h * (l * 0.35 - 0.14), pick(foliage));
      if (petals && j % 4 === 0) blossom(u, b + 0.086, v, min(0.105, 0.065 + r * 0.08), pick(petals));
    }
  }
  function boxGarden(x, y, z, w, petals) {
    slab(bark, x, y, z, w, 0.19, 0.29, 0.04);
    slab(clay, x, y + 0.067, z, w + 0.08, 0.105, 0.334);
    for (let i = 0; i < w * 7; i++) {
      const u = x - w * 0.48 + i * 0.14,
        v = z + wiggle(0.08);
      for (let j = 0; j < 5; j++) leaf(u, y + 0.1, v, 2.4 * j, 0.13, 0.08 + wiggle(0.08), pick(foliage));
      blossom(u, y + 0.24 + wiggle(0.04), v + 0.046, 0.094, pick(petals));
    }
  }

  // The roadway is ochre over grass. Set broken runs of limestone into its
  // verge and draw brass hubs flush with the dirt at the two main turns.
  function paving(x, z, w, d, c, y = 0.023) {
    const pts = [],
      side = [];
    for (let j = 0; j < 7; j++) {
      const a = (j * tau) / 7,
        f = 0.44 + random() * 0.11;
      const u = w * f * cos(a),
        v = d * f * sin(a);
      pts.push([x + u, y, z + v]);
      side.push([x + u * 1.08, 0.002, z + v * 1.08]);
    }
    const g = patch(x, z),
      k = g.positions.length / 3;
    for (const p of side) point(g, p, c, 0.52);
    for (const p of pts) point(g, p, c, 0.91);
    join(g, k, k + 7, 7);
    face(c, pts.reverse());
  }
  const lanes = [];
  function lane(nodes, r) {
    path(nodes, r);
    for (let i = 1; i < nodes.length; i++) {
      const [x, z] = nodes[i - 1],
        [X, Z] = nodes[i],
        l = hypot(X - x, Z - z);
      const u = (X - x) / l,
        v = (Z - z) / l;
      lanes.push({ x, z, l, u, v, r });
      for (const s of sides)
        for (let d = 0.19; d < l; d += 0.18 + random() * 0.24) {
          const a = x + u * d - v * (r - 0.09) * s,
            b = z + v * d + u * (r - 0.09) * s;
          if (random() > 0.6 + 0.32 * sin(a * 1.9 + b * 2.5)) continue;
          const size = 0.12 + random() * 0.23;
          paving(
            a + wiggle(0.072),
            b + wiggle(0.075),
            size * (0.6 + abs(u) * 0.56),
            size * (0.6 + abs(v) * 0.48),
            pick([0xcc9160, 0xf5cc8d, 0xd79d60, 0xf1d29d]),
            0.013 + random() * 0.013,
          );
        }
    }
  }
  function inlay(c, x, z, y, r, w, start = 0, arc = tau, n = 48) {
    const g = patch(x, z),
      k = g.positions.length / 3;
    for (let j = 0; j <= n; j++) {
      const a = start + (j * arc) / n;
      for (const d of [r, r - w]) point(g, [x + d * cos(a), y, z - d * sin(a)], c);
      if (j) join(g, k + 2 * j - 2, k + 2 * j, 2, false);
    }
  }
  function hub(x, z, r) {
    path(
      [
        [x - 0.08, z],
        [x + 0.08, z],
      ],
      r * 1.2,
    );
    turn(
      0xb87445,
      x,
      0,
      z,
      [
        [0.004, r, 0.63],
        [0.027, r * 0.98],
      ],
      48,
    );
    inlay(plaster, x, z, 0.031, r * 0.96, r * 0.9);
    inlay(sea, x, z, 0.034, r * 0.9, 0.053);
    for (let j = 0; j < 12; j++) {
      const a = (tau * j) / 12;
      inlay(j % 3 ? brass : jade, x, z, 0.036, r * 0.8, r * 0.15, a + 0.04, tau / 12 - 0.08, 6);
    }
    turn(
      jade,
      x,
      0,
      z,
      [
        [0.032, r * 0.58],
        [0.039, r * 0.55],
      ],
      32,
    );
    bolt(x, 0.044, z, r * 0.48, butter, true);
  }
  lane(
    [
      [-1, 8.53],
      [5, 8.42],
      [10, 8.58],
      [16, 8.51],
      [22.3, 8.46],
      [28.6, 8.57],
      [35, 8.42],
      [41, 8.53],
    ],
    1.04,
  );
  lane(
    [
      [16, -1],
      [16.04, 3.5],
      [15.96, 6],
      [16, 8.51],
    ],
    1.33,
  );
  lane(
    [
      [8, 4.8],
      [8, 6.54],
      [7.97, 8.48],
    ],
    1.19,
  );
  lane(
    [
      [22, 5.1],
      [22.36, 6.7],
      [22.4, 8.5],
    ],
    0.89,
  );
  lane(
    [
      [35, 5.04],
      [35.42, 6.57],
      [35.46, 8.51],
    ],
    0.92,
  );
  lane(
    [
      [28.58, 8.5],
      [28.44, 12.6],
      [28.5, 15.5],
    ],
    0.91,
  );
  lane(
    [
      [32.54, 15.48],
      [28.5, 15.5],
      [23, 15.55],
      [18.2, 15.48],
      [16.17, 15.72],
    ],
    1.01,
  );
  lane(
    [
      [16.17, 15.7],
      [16, 17.23],
      [16.04, 19.32],
    ],
    1.32,
  );
  lane(
    [
      [12.54, 8.5],
      [12.45, 12.26],
      [12.56, 15.51],
      [12.37, 16.14],
    ],
    0.9,
  );
  path(
    [
      [12.55, 16.09],
      [9.4, 16.44],
      [8, 15.88],
      [8, 13],
    ],
    0.53,
  );
  path(
    [
      [8, 12.12],
      [8, 13.35],
    ],
    0.94,
  );
  for (const x of [19, 23, 32])
    path(
      [
        [x, 14],
        [x, 15.54],
      ],
      0.72,
    );
  hub(16, 8.42, 1.37);
  hub(28.5, 15.46, 1.04);

  // Worn cycle-lane paint. Leave gaps in the keylines as they approach
  // the retail entrances. The embedded arrows point to the two side routes.
  function cycleMark(x, z, dir) {
    const enamel = 0xfff0c3;
    for (const s of sides) inlay(enamel, x + s * 0.408, z + 0.14, 0.029, 0.29, 0.055, 0, tau, 24);
    function stripe(a, b, width) {
      const [u, v] = a,
        [p, q] = b,
        f = (width * 0.5) / hypot(p - u, q - v);
      const dx = (v - q) * f,
        dz = (p - u) * f;
      const pts = [
        [u - dx, v - dz],
        [u + dx, v + dz],
        [p + dx, q + dz],
        [p - dx, q - dz],
      ];
      if (dir < 0) pts.reverse();
      face(
        enamel,
        pts.map(([a, b]) => [x + a * dir, 0.029, z + b]),
      );
    }
    const hub = [-0.037, 0.14],
      fork = [0.238, -0.247],
      seat = [-0.198, -0.251];
    for (const [a, b] of [
      [[-0.408, 0.14], hub],
      [[-0.408, 0.14], seat],
      [seat, fork],
      [hub, seat],
      [hub, fork],
      [
        [0.408, 0.14],
        [0.196, -0.362],
      ],
      [
        [0.17, -0.357],
        [0.389, -0.357],
      ],
      [
        [-0.327, -0.29],
        [-0.117, -0.29],
      ],
    ])
      stripe(a, b, 0.063);
    for (const t of [0.936, 1.176]) for (const s of sides) stripe([t - 0.167, s * 0.262], [t, 0], 0.073);
  }
  cycleMark(31.793, 8.538, 1);
  cycleMark(4.17, 8.467, -1);

  // Eight stock bicycles. The two banks are three tiles wide each. The gap
  // at x=29 and both rows of grass between the racks and the road stay open.
  function bicycle(x, y, z, s, c, race, display = false) {
    const p = (u, h, d = 0) => [x + u * s, y + h * s, z + d * s];
    const tube = (color, a, b, r = 0.024) => rod(color, p(...a), p(...b), r * s, r * s, 5);
    for (const side of sides) {
      const u = side * 0.408;
      hoop(night, ...p(u, 0.294), 0.262 * s, 0.032 * s, 20);
      hoop(display ? butter : pearl, ...p(u, 0.294, 0.012), 0.228 * s, 0.012 * s, 20);
      for (let i = 0; i < 5; i++) {
        const a = (i * PI) / 5,
          a1 = 0.229 * cos(a),
          a2 = 0.229 * sin(a);
        tube(0x93a8a1, [u - a1, 0.294 - a2], [u + a1, 0.294 + a2], 0.007);
      }
      coin(brass, ...p(u, 0.294, 0.033), 0.046 * s, 0.054 * s, 8);
    }
    const rear = [-0.408, 0.294, 0.017],
      crank = [-0.043, 0.27, 0.017],
      seat = [-0.17, 0.683, 0.017];
    const fork = [0.273, 0.641, 0.017],
      front = [0.408, 0.294, 0.017];
    for (const [a, b] of [
      [rear, crank],
      [rear, seat],
      [crank, seat],
      [seat, fork],
      [crank, fork],
      [fork, front],
    ])
      tube(c, a, b, race ? 0.024 : 0.032);
    tube(ink, seat, [-0.202, 0.779], 0.019);
    orb(coal, ...p(-0.18, 0.788), 0.115 * s, 0.037 * s, 0.071 * s, 6);
    tube(night, fork, [0.233, 0.775]);
    tube(ink, [0.233, 0.775], [0.344, 0.823]);
    tube(night, [0.344, 0.823, -0.153], [0.344, 0.823, 0.153]);
    for (const d of sides)
      tube(c, [0.344, 0.823, d * 0.153], [race ? 0.35 : 0.24, race ? 0.726 : 0.85, d * 0.153], 0.021);
    coin(night, ...p(-0.043, 0.27, 0.058), 0.085 * s, 0.054 * s, 12);
    coin(brass, ...p(-0.043, 0.27, 0.067), 0.054 * s, 0.022 * s, 10);
    tube(ink, [-0.41, 0.263, 0.038], [-0.043, 0.19, 0.038], 0.011);
    tube(pearl, [-0.043, 0.27, 0.076], [0.036, 0.19, 0.076], 0.015);
    tube(night, [0.036, 0.19, 0.061], [0.036, 0.19, 0.145], 0.024);
    if (!race) {
      hoop(c, ...p(-0.408, 0.294), 0.308 * s, 0.025 * s, 9, PI * 0.27, PI * 0.7);
      tube(sea, [-0.55, 0.632], [-0.17, 0.632], 0.019);
      tube(sea, [-0.5, 0.632], rear, 0.013);
    }
  }
  for (const x of [27, 31]) {
    path(
      [
        [x - 0.63, 3.49],
        [x + 0.63, 3.49],
      ],
      0.98,
    );
    slab(0xa46746, x, 0.028, 3.49, 2.88, 0.074, 1.86, 0.21);
    for (let i = 0; i < 9; i++)
      slab(i % 2 ? 0xc99868 : 0xd8a676, x + (i - 4) * 0.307, 0.078, 3.49, 0.297, 0.041, 1.79, 0.02);
    for (const z of [3, 3.96]) {
      rod(sea, [x - 1.36, 0.187, z - 0.14], [x + 1.36, 0.187, z - 0.14], 0.032);
      for (const dx of [-1.3, 0, 1.3]) {
        rod(ink, [x + dx, 0.08, z - 0.14], [x + dx, 0.35, z - 0.14], 0.042);
        orb(brass, x + dx, 0.369, z - 0.14, 0.058);
      }
      for (const s of sides) {
        const u = x + s * 0.683,
          race = s > 0 === (z === 3);
        const c = x === 27 ? (race ? red : blue) : race ? jade : brass;
        hoop(sea, u - 0.38, 0.13, z - 0.06, 0.173, 0.021, 8, 0, PI);
        bicycle(u, 0.094, z, 0.942, c, race);
      }
    }
  }

  // Front walls are measured to their finished face. The stone skirt sits
  // just inside the lot, with a low flashing at the rear of every roof so
  // the walkable tile behind it stays visible from the elevated camera.
  function walls(x, z, w, d, h, wall, trim) {
    const v = z - d / 2;
    course(wall, x, 0, v, [
      [0.04, w, d, 0.17, 0.55],
      [0.52, w, d, 0.17, 0.95],
      [h - 0.3, w, d, 0.17],
      [h, w, d, 0.17, 0.65],
    ]);
    slab(coal, x, 0.106, v, w + 0.09, 0.22, d + 0.1, 0.18);
    slab(trim, x, 0.268, v, w + 0.067, 0.236, d + 0.07, 0.171);
    slab(plaster, x, 0.414, v, w + 0.096, 0.066, d + 0.098, 0.167);
    slab(trim, x, h - 0.06, v, w + 0.14, 0.16, d + 0.14, 0.22);
    for (const side of sides) {
      const u = x + side * (w / 2 - 0.135);
      slab(trim, u, h / 2, z - 0.122, 0.189, h, 0.25, 0.05);
      for (const y of [0.48, h - 0.256]) slab(brass, u, y, z - 0.122, 0.225, 0.09, 0.28);
      for (let k = 0; k < 3; k++) {
        const px = x + side * w * 0.5,
          pz = v + (k - 1) * d * 0.21;
        slab(sea, px, 1.17, pz, 0.08, 0.97, d * 0.18, 0.03);
        slab(sky, px + side * 0.04, 1.17, pz, 0.05, 0.84, d * 0.15, 0.02);
        for (const y of [0.71, 1.36, 1.61])
          slab(stucco, px + side * 0.056, y, pz, 0.075, 0.055, d * 0.18, 0.02);
      }
    }
  }
  function glass(x, y, z, w, h, trim, panes = 2, glow = false) {
    panel(trim, x, y, z + 0.056, w + 0.135, h + 0.15, 0.092, 0.091);
    panel(night, x, y, z + 0.079, w + 0.062, h + 0.066, 0.045);
    for (let j = 0; j < panes; j++) {
      const a = x - w / 2 + (j * w) / panes + 0.017,
        b = a + w / panes - 0.034,
        v = z + 0.085;
      const t = y + h / 2,
        m = y + h * 0.13,
        f = y - h / 2;
      face(
        glow ? brass : sky,
        [
          [a, f, v],
          [b, f, v],
          [b, t, v],
          [a, t, v],
        ],
        [1.32, 1.17, 0.32, 0.33],
      );
      face(
        glow ? butter : ice,
        [
          [a, f, v + 0.006],
          [b, f, v + 0.006],
          [b, m, v + 0.006],
          [a, m - h * 0.18, v + 0.006],
        ],
        [0.76, 0.9, 0.67, 0.57],
      );
      const u = (b - a) * 0.21;
      face(
        glow ? pearl : 0xb3e5e2,
        [
          [a, m, v + 0.011],
          [a + u, m, v + 0.011],
          [a + 3 * u, t, v + 0.011],
          [a + u * 2, t, v + 0.011],
        ],
        [0.78, 0.75, 0.52, 0.51],
      );
      if (j) panel(stucco, a - 0.017, y, z + 0.115, 0.034, h + 0.033, 0.035, 0.01);
    }
    panel(stucco, x, y + h * 0.196, z + 0.124, w + 0.067, 0.043, 0.04, 0.012);
    slab(stucco, x, y - h / 2 - 0.078, z + 0.075, w + 0.19, 0.089, 0.235);
  }
  function door(x, z, c, double = true) {
    slab(bark, x, 0.038, z + 0.125, 1.42, 0.092, 0.67, 0.104);
    slab(0xf0bd84, x, 0.089, z + 0.19, 1.344, 0.066, 0.595, 0.087);
    for (let i = -2; i <= 2; i++) slab(0xcd8957, x + i * 0.212, 0.124, z + 0.39, 0.172, 0.016, 0.044, 0.012);
    panel(coal, x, 1.039, z + 0.067, 1.27, 2.017, 0.171, 0.153);
    panel(stucco, x, 1.06, z + 0.124, 1.17, 1.968, 0.088, 0.124);
    panel(night, x, 1.014, z + 0.154, 1.032, 1.837, 0.044, 0.076);
    if (double) {
      for (const s of sides) {
        const u = x + s * 0.237;
        panel(c, u, 1.015, z + 0.183, 0.447, 1.757, 0.044, 0.03);
        glass(u, 1.33, z + 0.145, 0.318, 0.728, brass, 1, true);
        panel(sea, u, 0.548, z + 0.201, 0.34, 0.478, 0.023);
        rod(butter, [x + s * 0.081, 0.8, z + 0.253], [x + s * 0.081, 1.129, z + 0.253], 0.026);
      }
    } else {
      for (let j = -2; j <= 2; j++) panel(c, x + j * 0.178, 0.971, z + 0.194, 0.171, 1.69, 0.052, 0.015);
      glass(x, 1.394, z + 0.167, 0.603, 0.508, bark, 2, true);
      for (const s of sides) panel(bark, x + s * 0.194, 0.578, z + 0.211, 0.304, 0.512, 0.042);
      coin(brass, x + 0.297, 0.952, z + 0.262, 0.089, 0.077, 10);
      orb(butter, x + 0.297, 0.952, z + 0.275, 0.049);
    }
    slab(c, x, 1.992, z + 0.1, 1.406, 0.153, 0.514);
    slab(brass, x, 1.943, z + 0.328, 1.387, 0.052, 0.068);
  }
  function awning(x, y, z, w, d, sag, col, n) {
    for (let j = 0; j < n; j++) {
      const l = x - w * 0.5 + (w * j) / n,
        r = x - w * 0.5 + (w * (j + 1)) / n;
      const c = j % 2 ? pearl : col,
        g = patch(l, z),
        k = g.positions.length / 3;
      for (let m = 0; m <= 5; m++) {
        const t = m * 0.1 * PI,
          h = y - sag * (1 - cos(t)),
          v = z + d * sin(t);
        point(g, [l, h, v], c, 0.79 + 0.22 * sin(t));
        point(g, [r, h, v], c, 1.11);
        if (m) join(g, k + 2 * m - 2, k + 2 * m, 2, false);
      }
      const h = y - sag;
      panel(c, (r + l) / 2, h - 0.04, z + d + 0.021, r - l + 0.003, 0.169, 0.052, 0.082);
    }
    for (const s of sides) {
      const u = x + s * (w * 0.49);
      rod(brass, [u, y - sag - 0.26, z], [u, y - sag - 0.06, z + d * 0.91], 0.024);
    }
  }
  function sconce(x, y, z) {
    panel(bark, x, y, z + 0.12, 0.146, 0.413, 0.14);
    turn(
      night,
      x,
      y,
      z + 0.195,
      [
        [-0.216, 0.048],
        [-0.14, 0.114],
        [-0.107, 0.114],
      ],
      8,
    );
    turn(
      butter,
      x,
      y,
      z + 0.195,
      [
        [-0.112, 0.086],
        [0.022, 0.12, 1.32],
        [0.139, 0.093],
      ],
      8,
    );
    turn(
      sea,
      x,
      y,
      z + 0.195,
      [
        [0.116, 0.144],
        [0.173, 0.088],
        [0.198, 0.034],
      ],
      8,
    );
    for (const s of sides)
      rod(brass, [x + s * 0.06, y - 0.145, z + 0.27], [x + s * 0.071, y + 0.141, z + 0.27], 0.014);
  }

  // Rolled enamel. The rear edge steps down towards the lane. Each rib
  // traces the same crown as the courses below, including the turned lip.
  function vault(x, z, w, d, h, rise, c, trim, n) {
    const ribs = [
      [0, 0, 0],
      [0.12, 0.035, 0.2],
      [0.22, 0.185, 0.43],
      [0.36, 0.45, 0.64],
      [0.51, d * 0.34, 0.82],
      [0.6, d * 0.52, 0.94],
      [0.63, d - 0.54, 0.99],
      [0.55, d - 0.28, 0.94],
      [0.39, d - 0.09, 0.81],
      [0.25, d, 0.59],
    ];
    const profile = ribs.map(([dy, b, l]) => [x, h + dy * rise, z - b, l]);
    const g = patch(x, z - d / 2);
    for (let j = 0; j < n; j++) {
      const value = 0.91 + random() * 0.17;
      const base = g.positions.length / 3;
      for (const [k, [, y, v, l]] of profile.entries()) {
        for (const dx of [1, 0]) {
          const u = x + w * ((j + dx) / n - 0.5);
          point(g, [u, y, v], c, (0.44 + 0.66 * l) * value);
        }
        if (k) join(g, base + (k - 1) * 2, base + k * 2, 2, false);
      }
      if (j === 0 || j === n - 1 || j % 2 === 0) {
        const u = x + w * ((j === n - 1 ? n : j) / n - 0.5);
        pipe(
          j === 0 || j === n - 1 ? trim : c,
          profile.map(([, y, v]) => [u, y + 0.013, v]),
          0.036,
        );
      }
    }
    for (const s of sides) {
      const u = x + s * w * 0.5;
      const pts = profile.map(([, y, v]) => [u, y, v]);
      pts.push([u, h - 0.06, z - d], [u, h - 0.06, z]);
      face(trim, s > 0 ? pts.reverse() : pts);
    }
    slab(trim, x, h + 0.012, z - d, w, 0.494, 0.072);
    slab(trim, x, h - 0.052, z - d * 0.5, w + 0.12, 0.15, d + 0.079, 0.07);
    slab(brass, x, h + 0.039, z, w + 0.039, 0.05, 0.078);
  }
  function skylight(x, y, z, w, d, trim) {
    slab(trim, x, y, z, w + 0.164, 0.127, d + 0.146, 0.105);
    const n = Math.ceil(w / 0.323);
    for (let k = 0; k < n; k++) {
      const u = x - w / 2 + ((k + 0.5) * w) / n;
      slab(k % 2 ? sky : mint, u, y + 0.088, z, w / n - 0.026, 0.072, d, 0.035);
      slab(ice, u, y + 0.126, z - 0.32 * d, w / n - 0.06, 0.015, 0.049);
    }
    for (const s of sides) slab(brass, x, y + 0.089, z + s * d * 0.51, w + 0.14, 0.071, 0.044);
  }

  // Wattson's turbine hall. The recessed wings end on row 4. Only the
  // three centre tiles reach row 5, directly north of Wally and his uncle.
  function coil(x, y, z) {
    turn(
      night,
      x,
      y,
      z,
      [
        [0, 0.428],
        [0.18, 0.414],
        [0.24, 0.315],
      ],
      16,
    );
    turn(copper, x, y, z, [
      [0.21, 0.223],
      [0.88, 0.223],
      [0.94, 0.127],
    ]);
    for (let j = 0; j < 4; j++) {
      const a = 0.25 + j * 0.173;
      turn(
        j % 2 ? mint : ice,
        x,
        y,
        z,
        [
          [a, 0.232],
          [a + 0.059, 0.336],
          [a + 0.097, 0.333],
          [a + 0.119, 0.204],
        ],
        16,
      );
    }
    turn(brass, x, y, z, [
      [0.91, 0.142],
      [1.073, 0.11],
    ]);
    orb(lemon, x, y + 1.177, z, 0.199, 0.19, 0.199, 12);
    orb(pearl, x + 0.072, y + 1.274, z + 0.105, 0.061);
  }
  // Canted turbine housings bedded into the slope below the skylight.
  // Sweep each blade back from a raised leading edge to a dark throat.
  function turbine(x, z, side) {
    const p = (angle, r, h) => {
      const u = r * cos(angle),
        v = r * sin(angle);
      return [x + u, 2.663 + 0.54 * v + 0.842 * h, z - 0.842 * v + 0.54 * h];
    };
    const profile = [
      [-0.377, 0.479],
      [0.055, 0.49],
      [0.129, 0.451],
      [0.141, 0.397],
      [0.032, 0.36],
    ];
    for (let i = 0; i < 20; i++) {
      const a = (tau * i) / 20,
        b = (tau * (i + 1)) / 20;
      for (let j = 1; j < profile.length; j++) {
        const [h, r] = profile[j - 1],
          [k, t] = profile[j];
        face(
          [sea, jade, butter, copper][j - 1],
          [p(a, r, h), p(b, r, h), p(b, t, k), p(a, t, k)],
          [0.68, 0.74, 1.12, 1],
        );
      }
      face(night, [p(a, 0.36, 0.032), p(b, 0.36, 0.032), p(0, 0, 0.032)]);
    }
    for (let i = 0; i < 6; i++) {
      const a = (tau * i) / 6 + side * 0.23;
      const root = p(a, 0.067, 0.115),
        tip = p(a + 0.39, 0.344, 0.098);
      face(mint, [root, tip, p(a + 0.91, 0.316, 0.051), p(a + 0.59, 0.083, 0.06)], [0.74, 1.18, 0.77, 0.55]);
      face(ice, [root, p(a + 0.11, 0.276, 0.118), tip], [0.7, 1.19, 1]);
    }
    rod(brass, p(0, 0, 0.02), p(0, 0, 0.143), 0.12, 0.088, 10);
    orb(lemon, ...p(0, 0, 0.141), 0.085, 0.073, 0.073);
  }
  function gym(x, z) {
    const u = x - 0.5,
      v = z - 0.658;
    walls(u, v, 5.71, 2.423, 1.953, stucco, sea);
    vault(u, v + 0.148, 5.858, 2.588, 1.978, 1.16, 0xeaa132, sea, 14);
    skylight(u, 2.715, 2.57, 2.28, 0.594, sea);
    for (const [a, w] of [
      [x - 2.272, 1.53],
      [x + 1.85, 0.673],
    ]) {
      glass(a, 1.211, v, w, 1.155, sea, w > 1 ? 4 : 2);
      boxGarden(a, 0.48, v + 0.135, w, pollen);
      slab(jade, a, 1.811, v + 0.12, w + 0.182, 0.128, 0.336);
    }
    for (const s of sides) {
      const a = u + s * 2.149;
      // Raised ceramic insulators and exposed copper busbars curve over
      // the yellow roof. The dark discs anchor the assembly to the ribs.
      turn(
        sea,
        a,
        2.44,
        3.41,
        [
          [0, 0.511],
          [0.194, 0.513],
          [0.221, 0.457],
        ],
        20,
      );
      coil(a, 2.537, 3.41);
      for (let i = 0; i < 8; i++) {
        const t = (tau * i) / 8;
        orb(butter, a + 0.444 * cos(t), 2.674, 3.41 + 0.444 * sin(t), 0.042, 0.034, 0.042, 5);
      }
      for (let j = 0; j < 3; j++) {
        const t = a + s * (0.218 + j * 0.131);
        pipe(
          j === 1 ? butter : copper,
          [
            [t, 2.591, 3.57],
            [t, 2.487, 3.991],
            [t, 2.287, 4.354],
            [t, 2.1, 4.51],
            [t, 1.907, 4.524],
          ],
          0.044,
        );
        coin(sea, t, 1.912, 4.526, 0.058, 0.078, 9);
      }
      turbine(u + s * 1.268, v - 0.79, s);
      const vent = u + s * 1.737;
      slab(sea, vent, 2.704, 2.53, 0.655, 0.085, 0.546, 0.083);
      for (let j = -2; j <= 2; j++) {
        slab(mint, vent + j * 0.111, 2.76, 2.53, 0.068, 0.041, 0.378, 0.016);
      }
      // Bow the lead forward over the rolled lip, clear of the rotor.
      const cable = Array.from({ length: 13 }, (_, j) => {
        const t = j / 12;
        return [
          a + (x - a) * t,
          3.614 - 0.435 * sin(PI * t) - 0.65 * t,
          3.41 + t * 1.482 + 0.614 * sin(PI * t),
        ];
      });
      pipe(ink, cable, 0.032);
    }
    course(jade, x, 0, z - 0.27, [
      [0.14, 2.44, 1.17, 0.28, 0.55],
      [2.19, 2.44, 1.17, 0.28],
    ]);
    for (const s of sides) {
      const a = x + s * 1.016;
      turn(sea, a, 0, z + 0.124, [
        [0.025, 0.294],
        [0.22, 0.293],
        [0.34, 0.231],
        [2.221, 0.235],
        [2.302, 0.319],
      ]);
      for (let i = 0; i < 6; i++) {
        const y = 0.356 + 0.31 * i;
        turn(
          i === 0 || i === 5 ? brass : mint,
          a,
          y,
          z + 0.124,
          [
            [0, 0.23],
            [0.041, 0.254],
            [0.105, 0.246],
          ],
          10,
        );
      }
      sconce(a, 1.437, z + 0.31);
    }
    door(x, z + 0.176, sea);
    slab(sea, x, 2.217, z - 0.27, 2.726, 0.389, 1.626, 0.32);
    slab(lemon, x, 2.358, z - 0.266, 2.783, 0.124, 1.662, 0.29);
    panel(night, x, 2.272, z + 0.583, 1.66, 0.495, 0.209, 0.126);
    word("GYM", x, 2.278, z + 0.618, 0.294, butter);
    for (const s of sides)
      for (let k = 0; k < 3; k++) {
        const l = 1.29 - k * 0.16;
        panel(
          k === 1 ? butter : brass,
          x + s * (l / 2 + 0.4),
          2.746 + k * 0.163,
          z + 0.105,
          l,
          0.118,
          0.126,
          0.056,
        );
        coin(ice, x + s * (l + 0.39), 2.746 + k * 0.163, z + 0.139, 0.067, 0.074, 10);
      }
    coin(sea, x, 3.018, z + 0.188, 0.756, 0.444, 40);
    coin(lemon, x, 3.018, z + 0.246, 0.674, 0.105, 40);
    coin(night, x, 3.018, z + 0.295, 0.574, 0.079, 40);
    hoop(mint, x, 3.018, z + 0.31, 0.518, 0.017, 32);
    bolt(x, 3.018, z + 0.318, 0.448, brass);
    bolt(x - 0.032, 3.058, z + 0.331, 0.455, lemon);
    spark(x + 0.295, 3.31, z + 0.338, 0.087, pearl);
  }

  // A curved marquee spans the open warp. No lintel, reel or door leaf
  // intersects the walk into the lobby at (8,13).
  function gameCorner(x, doorZ) {
    const z = doorZ - 0.22,
      v = z + 0.114;
    for (const s of sides) {
      const u = x + s * 2.109;
      walls(u, v, 2.538, 2.039, 1.962, grape, plum);
      glass(u, 1.1, v, 1.926, 1.146, brass, 4);
      boxGarden(u, 0.398, v + 0.157, 1.8, coral);
      for (let j = 0; j < 4; j++) {
        const a = u + (j - 1.5) * 0.471;
        panel(j % 2 ? jade : mint, a, 1.648, v + 0.147, 0.453, 0.191, 0.09, 0.044);
        spark(a, 1.639, v + 0.165, 0.082, butter);
      }
      for (const t of sides) {
        const a = u + t * 1.109;
        turn(plum, a, 0, v + 0.003, [
          [0.04, 0.181],
          [0.26, 0.184],
          [0.33, 0.137],
          [1.934, 0.14],
        ]);
        for (let j = 0; j < 6; j++)
          coin(j % 2 ? butter : rose, a, 0.451 + 0.237 * j, v + 0.159, 0.056, 0.061, 9);
      }
    }
    // Recessed light strips and the runner lead into the dark double doors.
    panel(coal, x, 1, z - 0.648, 1.869, 2.023, 1.276, 0.081);
    face(
      ink,
      [
        [x - 0.884, 0, z - 0.615],
        [x + 0.884, 0, z - 0.615],
        [x + 0.884, 2, z - 0.615],
        [x - 0.884, 2, z - 0.615],
      ],
      [0.87, 0.87, 0.12, 0.12],
    );
    for (const s of sides) {
      panel(plum, x + s * 0.301, 0.873, z - 0.591, 0.581, 1.624, 0.035);
      panel(0x513451, x + s * 0.301, 1.17, z - 0.579, 0.478, 0.77, 0.026);
      panel(brass, x + s * 0.108, 0.892, z - 0.55, 0.038, 0.329, 0.071, 0.014);
      for (let k = 0; k < 3; k++) {
        panel(
          k === 1 ? butter : rose,
          x + s * (0.632 + 0.061 * k),
          1.089,
          z - 0.528 + 0.116 * k,
          0.031,
          1.742 - 0.146 * k,
          0.054,
          0.01,
        );
      }
    }
    slab(plum, x, 0.024, z - 0.15, 1.86, 0.06, 1.73, 0.03);
    slab(berry, x, 0.061, z - 0.115, 1.309, 0.032, 1.85, 0.042);
    for (let i = -1; i <= 1; i++) {
      const u = x + 0.287 * i;
      face(i ? brass : butter, [
        [u - 0.105, 0.085, z + 0.449],
        [u, 0.085, z + 0.58],
        [u + 0.105, 0.085, z + 0.449],
        [u, 0.085, z + 0.318],
      ]);
    }
    for (const s of sides) {
      slab(brass, x + s * 0.563, 0.081, z - 0.115, 0.054, 0.022, 1.82);
      const a = x + s * 0.77;
      turn(brass, a, 0, v - 0.053, [
        [0.031, 0.19],
        [0.31, 0.197],
        [0.4, 0.115],
        [1.944, 0.114],
      ]);
      turn(berry, a, 0, v - 0.053, [
        [0.44, 0.131],
        [1.75, 0.133],
      ]);
      sconce(a, 1.481, v + 0.056);
    }
    vault(x, v + 0.094, 6.862, 2.104, 1.982, 0.888, grape, plum, 18);
    for (let j = -7; j <= 7; j++) {
      const u = x + j * 0.418;
      pipe(
        j % 2 ? berry : rose,
        [
          [u, 2.098, z + 0.207],
          [u, 2.414, z - 0.093],
          [u, 2.561, z - 0.66],
          [u, 2.58, z - 1.531],
          [u, 2.407, z - 1.765],
        ],
        0.061,
      );
    }
    for (const [y, w, d, c] of [
      [1.943, 6.881, 1.076, plum],
      [2.062, 6.832, 1.021, rose],
      [2.16, 6.811, 0.96, brass],
    ]) {
      slab(c, x, y, z - 0.318, w, 0.15, d, 0.334);
    }
    for (let j = -14; j <= 14; j++)
      if (abs(j) > 6) coin(j % 3 ? butter : pearl, x + j * 0.213, 2.014, z + 0.246, 0.055, 0.061, 8);
    course(berry, x, 0, z - 0.378, [
      [2.082, 2.871, 1.073, 0.4, 0.61],
      [2.23, 3.1, 1.371, 0.4],
      [2.49, 2.61, 1.283, 0.32],
    ]);
    panel(plum, x, 2.307, z + 0.318, 2.145, 0.526, 0.254, 0.201);
    word("GAME", x, 2.306, z + 0.335, 0.314, pearl);
    panel(brass, x, 2.913, z + 0.254, 2.05, 1.061, 0.648, 0.214);
    panel(plum, x, 2.915, z + 0.309, 1.938, 0.959, 0.114, 0.174);
    for (let i = -1; i <= 1; i++) {
      const u = x + i * 0.569;
      panel(stucco, u, 2.928, z + 0.367, 0.501, 0.727, 0.089, 0.078);
      const p = [
        [u - 0.137, 3.131, z + 0.383],
        [u + 0.12, 3.131, z + 0.383],
        [u - 0.059, 2.735, z + 0.383],
      ];
      pipe(red, p, 0.055, 8);
      for (const [a, b] of p) coin(red, a, b, z + 0.429, 0.052, 0.067, 8);
    }
    for (const s of sides) {
      for (let j = 0; j < 3; j++) {
        const u = x + s * (1.079 + j * 0.259);
        panel(
          j === 1 ? brass : berry,
          u,
          2.55 - j * 0.088,
          z + 0.173,
          0.245,
          0.916 - j * 0.174,
          0.298,
          0.099,
        );
      }
      spark(x + s * 1.46, 2.709, z + 0.238, 0.27, butter);
      spark(x + s * 1.886, 2.485, z + 0.219, 0.147, rose);
      for (let k = 0; k < 4; k++) coin(butter, x + s * 0.914, 2.593 + k * 0.218, z + 0.379, 0.037, 0.061, 8);
    }
    spark(x, 3.418, z + 0.348, 0.238, lemon);
  }

  // Glazed clay roofs. Each downslope run bows from the ridge, rolls
  // over the next row of tiles and ends in a small terracotta half-round.
  function tiles(x, z, w, d, h, rise, c, trim) {
    const ridge = z - d * 0.5,
      n = Math.round(w / 0.268),
      step = w / n;
    const level = (t) => h + rise * (1 - t * (1.303 - 0.303 * t));
    for (const s of sides) {
      const u = x + (s * w) / 2;
      const a = [
        [u, h, z],
        [u, level(0.5), z - d * 0.25],
        [u, level(0), ridge],
        [u, level(0.5), ridge - d * 0.25],
        [u, h, z - d],
      ];
      face(trim, s > 0 ? a.reverse() : a);
      pipe(trim, a, 0.067);
      const g = patch(x, ridge + s * d * 0.25);
      for (let j = 0; j < n; j++) {
        const tone = 0.86 + 0.26 * random(),
          a = x - w / 2 + j * step;
        for (let row = 0; row < 4; row++) {
          const first = g.positions.length / 3;
          for (let k = 0; k < 3; k++) {
            const t = (row + [0, 0.915, 1][k]) / 4,
              v = ridge + (s * t * d) / 2;
            const top = level(t) + [0, 0.037, 0.002][k];
            for (let i = 0; i < 4; i++) {
              const u = a + (step * (s === 1 ? i : 3 - i)) / 3;
              point(
                g,
                [u, top + (i === 1 || i === 2 ? 0.047 : 0), v],
                c,
                tone * [0.75, 1.11, 0.67][k] * [0.74, 1, 1, 0.74][i],
              );
            }
            if (k) join(g, first + (k - 1) * 4, first + k * 4, 4, false);
          }
        }
        if (s > 0) coin(c, a + step / 2, h - 0.014, z + 0.035, step * 0.394, 0.078, 9);
      }
      slab(trim, x, h - 0.077, ridge + s * (d * 0.5 - 0.067), w + 0.033, 0.164, 0.185);
    }
    rod(trim, [x - w / 2 - 0.063, level(0), ridge], [x + w / 2 + 0.063, level(0), ridge], 0.096, 0.096, 10);
    for (const s of sides) orb(brass, x + (s * w) / 2, level(0), ridge, 0.081, 0.113, 0.113);
  }
  function stack(x, y, z, trim) {
    slab(wood, x, y, z, 0.434, 0.873, 0.446);
    for (let j = 0; j < 4; j++) slab(copper, x, y - 0.201 + 0.163 * j, z, 0.467, 0.049, 0.478);
    slab(trim, x, y + 0.421, z, 0.552, 0.155, 0.569);
    slab(coal, x, y + 0.504, z, 0.311, 0.028, 0.307, 0.028);
  }
  function bikeShop(x, z) {
    const u = x + 1,
      v = z + 0.12;
    walls(u, v, 4.72, 3.361, 2.071, plaster, bark);
    tiles(u, v + 0.184, 4.935, 3.64, 2.146, 1.018, berry, bark);
    stack(u + 1.611, 2.956, 3.012, sea);
    glass(u + 0.83, 1.22, v, 2.221, 1.242, sea, 3);
    awning(u + 0.842, 1.978, v, 2.52, 0.542, 0.305, jade, 9);
    door(x, v, sea, false);
    sconce(x - 0.793, 1.44, v + 0.016);
    // Workshop window, a wheel on its truing stand and a brass track pump.
    const wheel = u + 1.13;
    slab(bark, wheel, 0.454, v + 0.161, 1.411, 0.107, 0.322);
    for (const s of sides) rod(brass, [wheel + s * 0.231, 0.482, v + 0.276], [wheel, 0.918, v + 0.276], 0.03);
    hoop(night, wheel, 0.942, v + 0.271, 0.342, 0.045, 24);
    hoop(butter, wheel, 0.942, v + 0.291, 0.29, 0.014, 24);
    for (let j = 0; j < 12; j++) {
      const a = (j * PI) / 6;
      rod(
        pearl,
        [wheel, 0.942, v + 0.285],
        [wheel + 0.29 * cos(a), 0.942 + 0.29 * sin(a), v + 0.285],
        0.009,
        0.009,
        4,
      );
    }
    coin(red, wheel, 0.942, v + 0.312, 0.091, 0.049);
    slab(night, u + 0.012, 0.088, v + 0.228, 0.399, 0.123, 0.234);
    turn(
      red,
      u + 0.012,
      0.127,
      v + 0.228,
      [
        [0, 0.081],
        [0.582, 0.081],
        [0.621, 0.069],
      ],
      10,
    );
    rod(ink, [u + 0.012, 0.73, v + 0.228], [u + 0.012, 0.973, v + 0.228], 0.033);
    rod(bark, [u - 0.164, 0.973, v + 0.228], [u + 0.189, 0.973, v + 0.228], 0.048);
    pipe(
      night,
      [
        [u + 0.051, 0.184, v + 0.243],
        [u + 0.231, 0.17, v + 0.243],
        [u + 0.269, 0.36, v + 0.243],
        [u + 0.234, 0.61, v + 0.243],
        [u + 0.064, 0.659, v + 0.243],
      ],
      0.016,
    );
    boxGarden(u - 0.071, 0.488, v + 0.083, 0.541, coral);
    // A winged head badge, with a full-size racing frame in relief.
    panel(bark, u, 2.728, v + 0.173, 3.193, 1.282, 0.368, 0.448);
    panel(brass, u, 2.738, v + 0.238, 3.105, 1.226, 0.108, 0.436);
    panel(sea, u, 2.738, v + 0.267, 2.967, 1.114, 0.076, 0.394);
    for (const s of sides)
      for (let k = 0; k < 3; k++) {
        panel(
          k === 1 ? butter : brass,
          u + s * (1.529 + k * 0.069),
          2.64 + 0.154 * k,
          v + 0.155,
          0.639 + k * 0.112,
          0.107,
          0.171,
          0.049,
        );
      }
    bicycle(u, 2.238, v + 0.33, 1.195, lemon, true, true);
    panel(jade, x, 2.147, v + 0.468, 1.722, 0.47, 0.299, 0.104);
    word("BIKE", x, 2.165, v + 0.491, 0.226, pearl);
  }

  // Domed enamel with a rolled edge and a glint on the upper lobe.
  function heart(x, y, z, r, paint) {
    const outline = new T.Shape();
    outline.moveTo(0, 0.42);
    outline.bezierCurveTo(-0.44, 1.14, -1.36, 0.52, -0.74, -0.21);
    outline.quadraticCurveTo(-0.49, -0.53, 0, -0.91);
    outline.quadraticCurveTo(0.49, -0.53, 0.74, -0.21);
    outline.bezierCurveTo(1.36, 0.52, 0.44, 1.14, 0, 0.42);
    const edge = outline.getPoints(5);
    const rim = (p, k, h) => [x + p.x * r * k, y + p.y * r * k, z + h * r];
    for (let j = 1; j < edge.length; j++) {
      const a = edge[j - 1],
        b = edge[j],
        u = rim(a, 0.94, 0.12),
        v = rim(b, 0.94, 0.12);
      face(paint, [rim(a, 1, -0.01), rim(b, 1, -0.01), v, u], [0.56, 0.56, 1, 1]);
      face(paint, [[x, y, z + 0.19 * r], u, v], [1.17, 1, 1]);
    }
    coin(0xfff3cf, x - 0.53 * r, y + 0.48 * r, z + 0.17 * r, 0.106 * r, 0.07 * r, 10);
  }
  function store(x, z, center) {
    const u = x + 0.5,
      v = z + 0.119,
      color = center ? red : blue,
      shade = center ? berry : sea;
    const depth = center ? 3.238 : 2.184;
    walls(u, v, 3.756, depth, 1.991, pearl, shade);
    door(x, v, shade);
    glass(x - 0.951, 1.24, v, 0.469, 1.102, shade, 1);
    boxGarden(x - 0.968, 0.544, v + 0.11, 0.556, center ? coral : pollen);
    glass(x + 1.421, 1.286, v, 1.383, 1.04, shade, 3);
    slab(shade, u, 2.033, v - depth * 0.5, 3.98, 0.246, depth + 0.309, 0.277);
    // A compact wraparound cornice and a ribbed, barrel-shaped sign roof.
    const d = depth + 0.251;
    course(color, u, 0, v - depth * 0.5, [
      [2.079, 3.986, d, 0.29, 0.64],
      [2.209, 4.036, d + 0.048, 0.33],
      [2.334, 3.894, d - 0.052, 0.262, 1.06],
      [2.551, 3.324, d - 0.532, 0.263, 0.88],
    ]);
    slab(pearl, u, 2.232, v - depth * 0.5, 4.051, 0.064, d + 0.065, 0.33);
    vault(u, v - 0.129, 3.364, d - 0.479, 2.506, center ? 0.98 : 0.747, color, shade, 10);
    skylight(u, center ? 3.135 : 2.994, v - depth * 0.58, 1.43, center ? 0.781 : 0.56, shade);
    awning(x + 1.403, 1.946, v, 1.681, 0.392, 0.249, color, 7);
    // One continuous plaque spans both direction-specific sign triggers.
    panel(shade, x + 1.45, 0.857, v + 0.182, 1.566, 0.581, 0.16, 0.114);
    panel(stucco, x + 1.45, 0.858, v + 0.213, 1.475, 0.509, 0.044, 0.085);
    if (center) heart(x + 1.45, 0.877, v + 0.214, 0.237, red);
    else word("MART", x + 1.45, 0.867, v + 0.228, 0.232, shade);
    boxGarden(x + 1.44, 0.34, v + 0.131, 1.35, center ? coral : pollen);
    const y = 2.58;
    coin(shade, x, y, v + 0.226, 0.593, 0.488, 36);
    coin(pearl, x, y, v + 0.29, 0.511, 0.11, 36);
    coin(sea, x, y, v + 0.321, 0.441, 0.072, 32);
    if (center) {
      coin(pearl, x, y, v + 0.341, 0.379, 0.035, 32);
      // Fold the enamel back into the bezel along one continuous outline.
      const edge = [
        [0, 0.149],
        [0.074, 0.217],
        [0.183, 0.219],
        [0.258, 0.152],
        [0.269, 0.043],
        [0.231, -0.034],
        [0, -0.264],
      ];
      for (const side of sides) {
        const rim = edge.map(([u, h]) => [x + side * u, y + h, v + 0.339]);
        const peak = [x, y + 0.037, v + 0.339 + 0.067];
        for (let j = 1; j < rim.length; j++) {
          const tri = [peak, rim[j - 1], rim[j]];
          if (side > 0) tri.reverse();
          face(red, tri);
        }
      }
    } else {
      hoop(butter, x, y + 0.13, v + 0.371, 0.142, 0.035, 12, 0, PI);
      panel(pearl, x, y - 0.064, v + 0.409, 0.469, 0.379, 0.092, 0.041);
      spark(x, y - 0.059, v + 0.419, 0.123, blue);
    }
  }
  function villa(x, z, east) {
    const u = x + (east ? 1 : 0.5),
      w = east ? 4.747 : 3.741,
      v = z + 0.118;
    const c = east ? grape : berry,
      trim = east ? bark : sea;
    walls(u, v, w, 2.419, 1.948, east ? plaster : stucco, trim);
    tiles(u, v + 0.193, w + 0.209, 2.705, 2.036, 0.844, c, trim);
    stack(u + (east ? 1.484 : -1.118), 2.69, z - 1.259, trim);
    door(x, v, east ? jade : clay, false);
    sconce(x - 0.837, 1.236, v);
    for (const a of east ? [x + 1.284, x + 2.48] : [x + 1.37]) {
      glass(a, 1.227, v, 0.692, 0.955, bark, 2, true);
      for (const s of sides) {
        panel(trim, a + s * 0.471, 1.217, v + 0.112, 0.157, 1.095, 0.138, 0.022);
        for (let j = 0; j < 5; j++)
          panel(east ? wood : jade, a + s * 0.471, 0.861 + j * 0.163, v + 0.143, 0.146, 0.073, 0.042, 0.013);
      }
      boxGarden(a, 0.546, v + 0.113, 0.987, east ? pollen : coral);
    }
    if (!east) return;
    // The Rock Smash house adjoins a deeper, doorless yellow workshop.
    walls(37.5, 15.198, 3.773, 3.11, 1.823, 0xf9bc53, bark);
    tiles(37.5, 15.381, 3.949, 3.305, 1.889, 0.806, sea, night);
    for (const a of [36.727, 38.273]) {
      glass(a, 1.118, 15.198, 1.005, 0.798, wood, 3, true);
      awning(a, 1.748, 15.198, 1.293, 0.361, 0.226, clay, 5);
      boxGarden(a, 0.493, 15.33, 1.243, coral);
    }
    coin(brass, 37.5, 1.94, 15.446, 0.429, 0.312, 22);
    coin(sea, 37.5, 1.94, 15.498, 0.36, 0.104, 22);
    rod(copper, [37.346, 1.725, 15.546], [37.629, 2.081, 15.546], 0.041);
    rod(pearl, [37.435, 2.178, 15.554], [37.779, 1.923, 15.554], 0.092, 0.071, 7);
  }
  for (const { x, z, to } of map.warps) {
    buildings?.push([x, z]);
    switch (to) {
      case "10.0":
        gym(x, z);
        break;
      case "10.1":
        bikeShop(x, z);
        break;
      case "10.2":
        villa(x, z, true);
        break;
      case "10.3":
        gameCorner(x, z);
        break;
      case "10.4":
        villa(x, z, false);
        break;
      case "10.5":
        store(x, z, true);
        break;
      case "10.7":
        store(x, z, false);
        break;
    }
  }

  // Copper-tipped cedar pickets sit on the solid fence tiles. The lower
  // rail carries a gentle dip in each span; leaves break up the silhouette.
  const posts = new Set();
  function lamp(x, z) {
    turn(
      sea,
      x,
      0,
      z,
      [
        [0, 0.178],
        [0.154, 0.176],
        [0.236, 0.114],
        [0.371, 0.079],
        [1.44, 0.053],
        [1.59, 0.12],
      ],
      10,
    );
    for (const h of [0.283, 1.273, 1.406])
      turn(
        brass,
        x,
        h,
        z,
        [
          [0, 0.089],
          [0.048, 0.1],
          [0.071, 0.076],
        ],
        10,
      );
    turn(
      night,
      x,
      1.526,
      z,
      [
        [0, 0.121],
        [0.09, 0.239],
        [0.137, 0.217],
      ],
      8,
    );
    turn(
      butter,
      x,
      1.653,
      z,
      [
        [0, 0.168],
        [0.288, 0.209, 1.36],
        [0.405, 0.143],
      ],
      8,
    );
    for (let i = 0; i < 4; i++) {
      const a = PI * (i * 0.5 + 0.25);
      rod(
        sea,
        [x + 0.162 * cos(a), 1.636, z + 0.162 * sin(a)],
        [x + 0.234 * cos(a), 2.032, z + 0.234 * sin(a)],
        0.018,
      );
    }
    turn(
      jade,
      x,
      2.003,
      z,
      [
        [0, 0.279],
        [0.053, 0.287],
        [0.181, 0.098],
        [0.222, 0.068],
      ],
      8,
    );
    orb(lemon, x, 2.268, z, 0.062, 0.093, 0.062);
  }
  function fence(x, z, X, Z) {
    const count = abs(X - x) + abs(Z - z),
      dx = Math.sign(X - x),
      dz = Math.sign(Z - z);
    for (let j = 0; j <= count; j++) {
      const a = x + dx * j,
        b = z + dz * j;
      if (!posts.has(b * 40 + a)) {
        posts.add(b * 40 + a);
        const end = j === 0 || j === count;
        const h = end ? 0.766 : 0.619 + wiggle(0.037);
        turn(
          wood,
          a,
          0,
          b,
          [
            [0, 0.132, 0.45],
            [0.145, 0.106],
            [h - 0.087, 0.091],
            [h, 0.092],
          ],
          8,
        );
        turn(
          end ? sea : bark,
          a,
          h - 0.098,
          b,
          [
            [0, 0.112],
            [0.11, 0.115],
            [0.126, 0.09],
          ],
          8,
        );
        turn(
          end ? brass : plaster,
          a,
          h + 0.017,
          b,
          [
            [0, 0.113],
            [0.059, 0.107],
            [0.12, 0.036],
          ],
          8,
        );
        if (random() < 0.44)
          shrub(a + wiggle(0.174), 0, b + wiggle(0.12), 0.257, 0.342, random() < 0.6 ? coral : null);
      }
      if (!j) continue;
      const u = a - dx * 0.5,
        v = b - dz * 0.5;
      rod(bark, [a - dx, 0.469, b - dz], [a, 0.469, b], 0.057);
      rod(copper, [a - dx, 0.512, b - dz], [a, 0.512, b], 0.037);
      pipe(
        sea,
        [
          [a - dx, 0.303, b - dz],
          [u, 0.179, v],
          [a, 0.303, b],
        ],
        0.031,
      );
      if (random() < 0.55) {
        for (let k = 0; k < 7; k++) {
          const t = wiggle(0.319);
          leaf(
            u + t * dx,
            0.147 + abs(t) * 0.33,
            v + t * dz,
            k * 2.39,
            0.175,
            0.085 + wiggle(0.096),
            pick(foliage),
          );
        }
      }
    }
  }
  for (const span of [
    [0, 0, 0, 6],
    [0, 4, 4, 4],
    [11, 4, 12, 4],
    [12, 0, 12, 4],
    [20, 0, 20, 4],
    [25, 2, 25, 5],
    [25, 2, 33, 2],
    [33, 2, 33, 5],
    [0, 11, 0, 14],
    [0, 14, 6, 14],
    [6, 14, 6, 18],
    [6, 18, 14, 18],
    [14, 12, 14, 18],
    [14, 12, 17, 12],
    [19, 18, 24, 18],
    [27, 18, 32, 18],
    [19, 18, 19, 19],
    [11, 19, 11, 19],
  ])
    fence(...span);
  for (const [x, z] of [
    [0, 6],
    [12, 4],
    [20, 4],
    [25, 5],
    [33, 2],
    [0, 13],
    [14, 18],
    [19, 19],
    [31.54, 18],
  ])
    lamp(x, z);

  function board(x, z, wording, c) {
    const big = wording === "MAUVILLE",
      w = big ? 1.268 : 1.135;
    for (const s of sides) {
      const u = x + s * w * 0.34;
      turn(
        bark,
        u,
        0,
        z,
        [
          [0, 0.087],
          [0.156, 0.084],
          [0.171, 0.059],
          [1.02, 0.062],
        ],
        8,
      );
      turn(
        brass,
        u,
        0.191,
        z,
        [
          [0, 0.071],
          [0.081, 0.072],
        ],
        8,
      );
    }
    panel(coal, x, 0.873, z + 0.048, w, 0.678, 0.196, 0.095);
    panel(c, x, 0.881, z + 0.092, w - 0.071, 0.594, 0.083, 0.076);
    word(wording, x, 0.893, z + 0.117, big ? 0.109 : 0.163, pearl);
    for (const s of sides) {
      coin(brass, x + s * (w * 0.5 - 0.139), 1.075, z + 0.113, 0.033, 0.045, 8);
      panel(brass, x + s * 0.139, 0.702, z + 0.113, 0.218, 0.036, 0.025, 0.013);
    }
    slab(brass, x, 1.195, z, w + 0.054, 0.083, 0.267, 0.043);
    slab(c, x, 1.246, z, w + 0.104, 0.081, 0.279, 0.058);
    if (big || wording === "GYM") {
      coin(brass, x, 1.295, z + 0.096, 0.264, 0.188);
      coin(sea, x, 1.295, z + 0.137, 0.214, 0.066);
      bolt(x, 1.295, z + 0.144, 0.173, lemon);
    } else if (wording === "GAME") spark(x, 1.262, z + 0.157, 0.213, lemon);
    else {
      for (const s of sides) hoop(butter, x + s * 0.17, 1.351, z + 0.05, 0.112, 0.023, 14);
      pipe(
        brass,
        [
          [x - 0.17, 1.351, z + 0.05],
          [x - 0.064, 1.503, z + 0.05],
          [x + 0.081, 1.49, z + 0.05],
          [x + 0.17, 1.351, z + 0.05],
        ],
        0.022,
      );
    }
    for (const s of sides) shrub(x + s * 0.338, 0, z + 0.039, 0.204, 0.236, big ? pollen : coral);
  }
  for (const { x, z } of map.signs) {
    if (x === 19) board(x, z, "MAUVILLE", sea);
    if (x === 33) board(x, z, "BIKE", jade);
    if (x === 11) board(x, z, z === 6 ? "GYM" : "GAME", z === 6 ? sea : plum);
  }

  // A shallow curling shoreline continues into the Route 110 / 118 water.
  // Consume the grass brush just inside the bank, leaving room to surf.
  path(
    [
      [36.66, 18.79],
      [39.16, 18.79],
    ],
    1.24,
  );
  function shore(i, j) {
    const u = i / 28,
      v = j / 14;
    return [
      35.531 + 3.969 * u + 0.293 * (1 - v) ** 4 * (1 - u) ** 3,
      0.054 + 0.011 * sin(i * 1.06 + j * 0.8) + 0.006 * sin(j * 2.23),
      17.762 + 1.738 * v + 0.258 * (1 - u) ** 5 * (1 - v) ** 3,
    ];
  }
  const water = patch(37, 19);
  for (let j = 0; j <= 14; j++) {
    const k = water.positions.length / 3;
    for (let i = 0; i <= 28; i++) {
      const hue = j < 2 || i < 2 ? 0x7adcc4 : j < 5 ? 0x3fb5bc : 0x3496c1;
      point(water, shore(i, j), hue, 0.93 + wiggle(0.08));
    }
    if (j) join(water, k - 29, k, 29, false);
  }
  for (let j = 0; j < 41; j++) {
    const x = 36.014 + random() * 3.33,
      z = 18.086 + random() * 1.336,
      l = 0.029 + random() * 0.117;
    face(j % 3 ? ice : pearl, [
      [x - l, 0.076, z],
      [x, 0.076, z + 0.023],
      [x + l, 0.076, z],
      [x + l * 0.4, 0.076, z - 0.016],
    ]);
  }
  for (let j = 0; j < 15; j++) {
    const x = 35.636 + j * 0.274,
      z = 17.746 + wiggle(0.061);
    boulder(x, z - 0.084, 0.117 + random() * 0.086);
    if (j % 3 === 0) shrub(x, 0, z - 0.23, 0.169, 0.202, pollen);
  }

  // Group the edge canopy on the cartridge's blocked tree rows, keeping the
  // strip behind the south fence short for the X Speed and Route 110.
  for (const [x, z, s] of [
    [23.02, 0.24, 0.86],
    [25.68, 0.19, 0.763],
    [28.59, 0.119, 0.933],
    [31.44, 0.38, 0.817],
    [34.21, 0.09, 0.931],
    [37.12, 0.07, 0.833],
    [39.16, 1.18, 0.821],
    [39.17, 4.547, 0.577],
    [0.376, 16.553, 0.809],
    [2.96, 17.862, 0.789],
    [5.043, 18.378, 0.607],
    [1.645, 19.132, 0.853],
    [4.094, 19.127, 0.827],
    [25.581, 18.956, 0.541],
    [35.23, 16.539, 0.43],
  ])
    tree(x, z, s);
  function drift(x, z, rx, rz, n, colors) {
    for (let k = 0; k < n; k++) {
      const a = random() * tau,
        t = sqrt(random());
      const u = x + t * rx * cos(a),
        v = z + t * rz * sin(a);
      flower(u, v, pick(colors));
      if (k % 3 === 0)
        for (let j = 0; j < 5; j++)
          leaf(u, 0, v, a + j * 2.4, 0.112 + random() * 0.082, 0.104 + wiggle(0.061), pick(foliage));
    }
  }
  for (let z = 0; z < map.height; z++)
    for (let x = 0; x < map.width; x++) {
      const t = map.tile(x, z);
      if (t === 4) drift(x, z, 0.51, 0.381, 17, random() < 0.5 ? coral : pollen);
      if (!map.solid(x, z)) continue;
      if ([1, 0xe, 0x16, 0xc6, 0xc7].includes(t)) {
        const h = z > 16 ? 0.404 : 0.589;
        shrub(
          x + wiggle(0.094),
          0,
          z + wiggle(0.093),
          0.474 + wiggle(0.08),
          h + wiggle(0.146),
          random() < 0.42 ? pollen : null,
        );
        if (t === 1 || random() < 0.44) boulder(x + wiggle(0.269), z + 0.169, 0.189 + random() * 0.216);
      }
    }
  for (const [x, z, r, d, n, colors] of [
    [2.37, 4.7, 1.43, 0.344, 27, coral],
    [5.671, 5.093, 0.975, 0.349, 16, pollen],
    [10.289, 5.125, 0.63, 0.362, 14, coral],
    [12.351, 4.779, 0.74, 0.327, 11, pollen],
    [13.042, 2.507, 0.541, 1.81, 28, pollen],
    [19.496, 3.033, 0.312, 1.536, 21, coral],
    [20.204, 5.318, 0.613, 0.468, 12, pollen],
    [24.871, 5.748, 0.865, 0.351, 12, coral],
    [26.157, 4.838, 0.409, 0.207, 9, pollen],
    [32.344, 4.807, 0.397, 0.209, 8, coral],
    [37.991, 5.793, 0.788, 0.355, 18, pollen],
    [38.938, 6.531, 0.377, 0.33, 9, coral],
    [1.156, 11.28, 0.733, 1.037, 21, coral],
    [3.591, 13.475, 1.07, 0.315, 17, pollen],
    [5.7, 13.635, 0.847, 0.286, 11, coral],
    [10.381, 13.881, 0.868, 0.244, 18, pollen],
    [7.087, 17.236, 0.563, 0.439, 14, pollen],
    [10.39, 17.5, 1.479, 0.323, 19, coral],
    [13.66, 16.751, 0.262, 0.759, 11, pollen],
    [15.881, 12.388, 1.134, 0.168, 14, coral],
    [21.39, 17.467, 1.972, 0.344, 24, coral],
    [24.786, 17.426, 0.921, 0.372, 18, pollen],
    [26.213, 13.873, 0.505, 0.469, 11, coral],
    [30.401, 12.756, 0.337, 1.217, 17, pollen],
    [31.652, 17.493, 1.022, 0.277, 18, coral],
    [34.877, 15.316, 0.648, 0.372, 16, pollen],
    [36.793, 15.854, 1.135, 0.353, 19, coral],
    [35.211, 18.785, 0.337, 0.464, 13, pollen],
  ])
    drift(x, z, r, d, n, colors);

  // Loose chips in the wheel ruts. Give the stones a dark heel and a
  // sun-facing edge without baking an additional layer over the terrain.
  for (const { x, z, l, u, v, r } of lanes) {
    for (let j = 0; j < l * 3.8; j++) {
      const along = random() * l,
        side = wiggle(r * 0.74);
      const a = x + along * u - side * v,
        b = z + along * v + side * u;
      if (a < -0.22 || a > 39.22 || b < -0.22 || b > 19.22) continue;
      if (hypot(a - 16, b - 8.42) < 1.62 || hypot(a - 28.5, b - 15.46) < 1.28) continue;
      for (let i = 0; i < 5; i++) {
        const px = a + wiggle(0.208),
          pz = b + wiggle(0.185),
          size = 0.019 + random() ** 3 * 0.09;
        const g = patch(px, pz),
          c = pick([0xf2c384, 0xf8d896, 0xe1aa6a, 0xdfae75]);
        const k = point(g, [px, 0.014, pz], c, 1.14);
        for (let m = 0; m < 6; m++) {
          const t = (m * PI) / 3,
            s = size * (1 + wiggle(0.24));
          point(g, [px + s * cos(t), 0.004, pz - 0.596 * s * sin(t)], c, 0.79 + 0.18 * cos(t));
          g.faces.push(k, k + 1 + m, k + 1 + ((m + 1) % 6));
        }
      }
    }
  }

  const material = new T.MeshLambertMaterial({ vertexColors: true });
  for (const { positions, colors, faces } of patches.values()) {
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    geo.setIndex(faces);
    geo.computeVertexNormals();
    const mesh = new T.Mesh(geo, material);
    mesh.castShadow = mesh.receiveShadow = true;
    root.add(mesh);
  }
}
