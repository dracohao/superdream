// Rustboro • the stone city on the western cliffs
export const name = "Rustboro City";
// The scientists share Birch's coat. Event 12 is the X Defend pickup, not a villager.
export const actors = {
  1: 4,
  2: 2,
  3: 3,
  4: 1,
  5: 3,
  6: 2,
  7: 3,
  8: 1,
  9: 8,
  10: 2,
  11: 8,
  13: 2,
  14: 7,
  15: 8,
  16: 3,
};

// Water, beach and banks are drawn by shoreline.mjs.
export const shore = { kind: "cliff" };

export default function rustboro({ T, root, map, random, tree, path, flower, boulder }, shoreline) {
  const { PI, sin, cos, hypot, floor, min, max, abs, sqrt } = Math;
  const tau = PI * 2,
    pick = (a) => a[floor(random() * a.length)];
  const jitter = (r) => (2 * random() - 1) * r;
  const ink = 0x293746,
    bronze = 0x674132,
    chestnut = 0x994e30,
    oak = 0xc87b44;
  const gold = 0xeaae47,
    brass = 0xb87936,
    straw = 0xffda79,
    ivory = 0xffebbd;
  const cream = 0xf9d59a,
    sandstone = 0xd29869,
    rust = 0xce5235,
    wine = 0x893538;
  const teal = 0x267573,
    petrol = 0x23495a,
    sky = 0x9bddd3,
    jade = 0x46ae92;
  const pinks = [0xff6469, 0xff9073, 0xffc493, 0xffefd1];
  const yellows = [0xffad29, 0xffd14e, 0xfff4c5];

  // Keep the compiler's five-tile culling granularity. Share verts within curved
  // surfaces, split them at architectural creases and pigment changes.
  const groups = new Map(),
    pigments = new Map();
  function batch(x, z) {
    const key = floor((x + 0.5) / 5) + 32 * floor((z + 0.5) / 5);
    if (!groups.has(key)) groups.set(key, { p: [], c: [], i: [] });
    return groups.get(key);
  }
  function paint(c) {
    if (c.isColor) return c;
    if (!pigments.has(c)) pigments.set(c, new T.Color(c));
    return pigments.get(c);
  }
  const shade = (c, t) => paint(c).clone().multiplyScalar(t);
  function point(g, [x, y, z], c, light = 1) {
    const rgb = paint(c);
    g.c.push(rgb.r * light, rgb.g * light, rgb.b * light);
    return g.p.push(x, y, z) / 3 - 1;
  }
  function face(c, vertices, light) {
    const g = batch(vertices[0][0], vertices[0][2]),
      start = g.p.length / 3;
    for (let j = 0; j < vertices.length; j++) {
      point(g, vertices[j], c, light?.[j]);
      if (j > 1) g.i.push(start, start + j - 1, start + j);
    }
  }
  function stitch(g, a, b, count, closed = true) {
    for (let j = 0; j < count - (closed ? 0 : 1); j++) {
      const k = (j + 1) % count;
      g.i.push(a + j, b + j, b + k, a + j, b + k, a + k);
    }
  }
  // Lathed stonework, lanterns and medallions. A profile is (height,radius,light).
  function turn(c, x, y, z, profile, n = 12, front = false) {
    const g = batch(x, z);
    let prior, cap;
    for (const [h, r, lum] of profile) {
      const base = g.p.length / 3;
      cap = [];
      for (let j = 0; j < n; j++) {
        const a = ((j + 0.5) * tau) / n,
          u = r * cos(a),
          v = r * sin(a);
        const p = front ? [x + u, y - v, z + h] : [x + u, y + h, z + v];
        point(g, p, c, lum);
        cap.push(p);
      }
      if (prior !== undefined) stitch(g, prior, base, n);
      prior = base;
    }
    face(c, cap.reverse());
  }
  function coin(c, x, y, z, r, depth = 0.05, n = 24) {
    turn(
      c,
      x,
      y,
      z,
      [
        [-depth, r, 0.56],
        [-depth * 0.35, r],
        [0, r * 0.94, 1.15],
      ],
      n,
      true,
    );
  }
  function beam(c, a, b, r, end = r, n = 6) {
    const [x, y, z] = a,
      dx = b[0] - x,
      dy = b[1] - y,
      dz = b[2] - z;
    const d = hypot(dx, dy, dz),
      f = hypot(dx, dz);
    const u = f ? dz / f : 1,
      v = f ? -dx / f : 0;
    const g = batch(x, z),
      start = g.p.length / 3;
    for (const p of [a, b]) {
      for (let i = 0; i < n; i++) {
        const angle = ((i + 0.5) * tau) / n,
          R = p === a ? r : end;
        const U = R * cos(angle),
          V = (R * sin(angle)) / d;
        point(g, [p[0] + u * U - dy * v * V, p[1] - f * V, p[2] + v * U + dy * u * V], c);
      }
    }
    stitch(g, start, start + n, n);
  }
  function block(c, x, y, z, w, h, d, cut = 0) {
    const l = x - w / 2,
      r = x + w / 2,
      f = z + d / 2,
      b = z - d / 2;
    const k = min(cut, w * 0.45, d * 0.45);
    const ring = k
      ? [
          [l + k, b],
          [r - k, b],
          [r, b + k],
          [r, f - k],
          [r - k, f],
          [l + k, f],
          [l, f - k],
          [l, b + k],
        ]
      : [
          [l, b],
          [r, b],
          [r, f],
          [l, f],
        ];
    const top = ring.map(([u, v]) => [u, y + h / 2, v]);
    const bottom = ring.map(([u, v]) => [u, y - h / 2, v]);
    for (let j = 0; j < ring.length; j++) {
      const s = (j + 1) % ring.length;
      face(c, [bottom[j], top[j], top[s], bottom[s]], [0.67, 1, 1, 0.67]);
    }
    face(c, top.reverse());
    if (y > h / 2 + 0.1) face(shade(c, 0.52), bottom);
  }
  function band(c, x, y, z, r, width, n = 48) {
    const g = batch(x, z),
      start = g.p.length / 3;
    for (const radius of [r, r - width])
      for (let i = 0; i < n; i++) {
        const a = ((i + 0.5) * tau) / n;
        point(g, [x + cos(a) * radius, y, z + sin(a) * radius], c);
      }
    stitch(g, start, start + n, n);
  }
  function paving(c, l, t, r, b, y) {
    // Split long mortar beds and runners on chunk boundaries. Otherwise a
    // single road strip keeps distant facades in the frustum with it.
    const edge = (u) => 5 * (floor((u + 0.5) / 5) + 1) - 0.5;
    for (let x = l; x < r; x = edge(x))
      for (let z = t; z < b; z = edge(z)) {
        const X = min(r, edge(x)),
          Z = min(b, edge(z));
        face(c, [
          [x, y, z],
          [x, y, Z],
          [X, y, Z],
          [X, y, z],
        ]);
      }
  }

  // Tile edges of the paved precinct. The pocket behind the school, the item
  // path outside the railings and the green approaches stay open to grass.
  const precinct = [
    [6.5, 7.5, 36.5, 25.5],
    [18.5, 6.95, 23.5, 7.5],
    [6.5, 25.5, 24.5, 30.5],
    [34.5, 25.5, 36.5, 30.5],
    [27.5, 25.5, 32.5, 28.45],
    [6.5, 30.5, 36.5, 40.5],
    [2, 40.5, 36.5, 50.5],
    [2, 50.5, 31.5, 54.3],
    [11.5, 54.3, 19.5, 56.52],
  ];
  // A two-brick herringbone bond rotated 45 degrees. Clip each stone where
  // the paving stops, so even the tiny garden can keep its living ground.
  function clip(poly, axis, value, side) {
    const out = [];
    let a = poly.at(-1);
    for (const b of poly) {
      const da = (a[axis] - value) * side,
        db = (b[axis] - value) * side;
      if (da * db < 0) out.push(a.map((u, i) => u + ((b[i] - u) * da) / (da - db)));
      if (db >= 0) out.push(b);
      a = b;
    }
    return out;
  }
  for (const [l, t, r, b] of precinct) {
    const rows = Math.ceil(b - t);
    for (let j = 0; j < rows; j++) {
      const z = t + ((j + 0.5) * (b - t)) / rows;
      path(
        [
          [l + 0.36, z],
          [r - 0.36, z],
        ],
        0.73,
      );
    }
    paving(0xad8363, l, t, r, b, 0.007);
    const pitch = 0.257;
    for (let u = floor((l + t) / 2 / pitch) - 2; u < (r + b) / 2 / pitch + 1; u++) {
      for (let v = floor((t - r) / 2 / pitch) - 2; v < (b - l) / 2 / pitch + 1; v++) {
        const bond = (u - v) & 3;
        if (bond !== 0 && bond !== 3) continue;
        const x = (u - v) * pitch,
          z = (u + v) * pitch;
        const a = (bond ? 1 : 2) * pitch,
          h = 3 * pitch - a;
        if (x + a <= l || x - h >= r || z >= b || z + a + h <= t) continue;
        let poly = [
          [x, z + 0.012],
          [x - h + 0.012, z + h],
          [x + a - h, z + a + h - 0.012],
          [x + a - 0.012, z + a],
        ];
        if (x - h < l) poly = clip(poly, 0, l, 1);
        if (x + a > r) poly = clip(poly, 0, r, -1);
        if (z < t) poly = clip(poly, 1, t, 1);
        if (z + a + h > b) poly = clip(poly, 1, b, -1);
        if (
          poly.length < 3 ||
          poly.some(([x, z], i) => {
            const [u, v] = poly[(i + 1) % poly.length];
            return hypot(x - u, z - v) < 0.002;
          })
        )
          continue;
        // Soft contact at the feet of walls, lamp posts and planters. Sample
        // the collision boundary per corner so the shade crosses mortar joints.
        const m = 0.98 + jitter(0.063) + 0.045 * cos(x * 2 + sin(z * 4)) + 0.05 * sin(x - z * 1.3);
        face(
          pick([0xe1bd95, 0xe4c59d, 0xe8cca7, 0xeac599, 0xe2b890]),
          poly.map(([x, z]) => [x, 0.011, z]),
          poly.map(([X, Z], i) => {
            let dist = 1.32;
            for (let dx = -1; dx <= 1; dx++)
              for (let dz = -1; dz <= 1; dz++) {
                const u = Math.round(X) + dx,
                  v = Math.round(Z) + dz;
                if (map.solid(u, v)) dist = min(dist, hypot(X - u, Z - v));
              }
            const ao = T.MathUtils.smoothstep(dist, 0.25, 1.23);
            return m * (i === 0 ? 0.92 : 1) * (0.56 + 0.44 * ao);
          }),
        );
      }
    }
  }

  // Blue-grey limestone, narrow brass runners, wind roses at changes of direction.
  function avenue(x, z, end, across) {
    const length = end - (across ? x : z);
    function strip(c, a, b, left, right, y) {
      if (across) paving(c, x + a, z + left, x + b, z + right, y);
      else paving(c, x + left, z + a, x + right, z + b, y);
    }
    const y = across ? 0.024 : 0.016;
    strip(0x6b938f, 0, length, -1, 1, y);
    for (let start = 0; start < length; start += 0.64) {
      const stop = min(length, start + 0.63);
      strip(pick([0x96c2c4, 0xa6ceca, 0xa0c9cd, 0x9fc9c6]), start, stop, -0.81, 0.81, y + 0.003);
    }
    for (const side of [-1, 1]) {
      for (const [k, w, c] of [
        [0.955, 0.084, 0xfbd692],
        [0.87, 0.023, 0xfbe3a2],
        [0.74, 0.029, 0x679697],
      ]) {
        strip(c, 0, length, side * k - w / 2, side * k + w / 2, y + 0.006);
      }
    }
  }
  avenue(20.5, 9.5, 47.5, false);
  avenue(15.5, 47.5, 56.55, false);
  for (const [x, z, end] of [
    [20.5, 9.5, 36.5],
    [18, 21.5, 35.4],
    [7.55, 40.5, 20.5],
    [15.5, 47.5, 28.5],
  ]) {
    avenue(x, z, end, true);
  }
  function rose(x, z, r, floral = false) {
    for (const [f, c, w] of [
      [1, petrol, 0.042],
      [0.958, gold, 0.061],
      [0.897, teal, 0.081],
      [0.816, 0xd3cfac, 0.176],
      [0.64, 0xb49d72, 0.026],
      [0.614, 0xd3cfac, 0.579],
    ]) {
      band(c, x, 0.034, z, r * f, r * w);
    }
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 4,
        p = (u, v = 0) => [x + r * (u * cos(a) - v * sin(a)), 0.042, z + r * (u * sin(a) + v * cos(a))];
      if (floral) {
        const tip = p(0.571);
        face(i % 2 ? teal : petrol, [p(0.087), p(0.369, 0.119), tip, p(0.369, -0.119)]);
        face(cream, [p(0.682, -0.056), p(0.682, 0.056), p(0.745)]);
        continue;
      }
      const tip = p(i % 2 ? 0.54 : 0.77);
      face(teal, [p(0), p(0.17, 0.112), tip]);
      face(petrol, [p(0), tip, p(0.17, -0.112)]);
    }
    band(gold, x, 0.045, z, r * 0.13, r * 0.125, 12);
  }
  for (const [x, z] of [
    [20.5, 9.5],
    [20.5, 21.5],
    [20.5, 40.5],
    [20.5, 47.5],
    [15.5, 47.5],
  ])
    rose(x, z, 1.29);
  for (const [x, z] of [
    [8.42, 40.5],
    [34.48, 21.5],
    [27.6, 47.5],
  ])
    rose(x, z, 1.03, true);
  path(
    [
      [15.5, 56],
      [15.8, 57.6],
      [15.95, 60],
    ],
    0.91,
  );
  path(
    [
      [20.5, 7.5],
      [21, 4.3],
      [21, -0.6],
    ],
    0.94,
  );
  path(
    [
      [36, 9.5],
      [39.9, 9.8],
    ],
    0.96,
  );
  path(
    [
      [30, 28],
      [30.3, 29.4],
      [32.4, 30.9],
    ],
    0.61,
  );

  // Cool shaded cores, warm leaf tips. Fold the outer leaves along the midrib
  // so their silhouette survives even where the wall behind them is in shade.
  function leaf(x, y, z, a, r, c, slope) {
    const g = batch(x, z),
      u = r * cos(a),
      v = r * sin(a);
    const k = point(g, [x, y, z], c, 0.45);
    point(g, [x + 0.45 * u - 0.27 * v, y + slope * r * 0.65, z + 0.45 * v + 0.27 * u], c, 0.88);
    point(g, [x + u, y + slope * r, z + v], c, 1.35);
    point(g, [x + 0.45 * u + 0.27 * v, y + slope * r * 0.65, z + 0.45 * v - 0.27 * u], c, 0.79);
    point(g, [x + 0.48 * u, y + slope * r * 0.65 + 0.13 * r, z + 0.48 * v], c, 1.09);
    g.i.push(k, k + 1, k + 4, k + 1, k + 2, k + 4, k + 2, k + 3, k + 4, k + 3, k, k + 4);
  }
  function blossom(x, y, z, r, c) {
    const g = batch(x, z),
      k = point(g, [x, y, z], 0xfca126);
    for (let i = 0; i < 10; i++) {
      const a = (i * tau) / 10,
        l = i % 2 ? 0.48 : 1;
      const u = r * l * cos(a),
        v = r * l * sin(a);
      point(g, [x + u, y + 0.68 * v + r * 0.24, z - 0.73 * v + r * 0.13], c, i % 2 ? 0.77 : 1.24);
      g.i.push(k, k + 1 + i, k + 1 + ((i + 1) % 10));
    }
  }
  function bush(x, y, z, r, h, flowers, depth = r) {
    const g = batch(x, z),
      phase = random() * tau;
    const colors = [0x184c4b, 0x23704f, 0x519944, 0x91bd39];
    const surface = (a, v) => {
      const lobe = 1 + 0.12 * cos(4 * a + phase) + 0.06 * sin(7 * a - v * 4);
      const f = lobe * sqrt(1 - v * v);
      return [x + r * f * cos(a), y + h * (v + 0.46 * (lobe - 1)), z + depth * f * sin(a)];
    };
    for (let i = 0; i < 4; i++) {
      const k = g.p.length / 3;
      for (let j = 0; j < 9; j++) {
        const a = (j * tau) / 9;
        point(g, surface(a, [-0.97, -0.23, 0.56, 0.94][i]), colors[i], 0.85 + 0.16 * cos(a) + jitter(0.16));
      }
      if (i) stitch(g, k - 9, k, 9);
    }
    const last = g.p.length / 3 - 9;
    for (let j = 1; j < 8; j++) g.i.push(last, last + j + 1, last + j);
    for (let i = 0; i < 20; i++) {
      const a = phase + i * 2.4,
        v = i * 0.057 - 0.16;
      const [X, Y, Z] = surface(a, v);
      leaf(
        x + 0.84 * (X - x),
        Y - 0.13 * h,
        z + 0.84 * (Z - z),
        a + jitter(0.78),
        r * (0.31 + random() * 0.31),
        v > 0.6 ? pick([0x8fbd37, 0xb5d843, 0x75ab36]) : pick([0x498e38, 0x639e37, 0x2d7c4f]),
        0.55 + jitter(0.51),
      );
      if (flowers && i % 4 === 3) blossom(X, Y + h * 0.09, Z, r * (0.14 + random() * 0.12), pick(flowers));
    }
  }
  function planter(x, y, z, w, palette) {
    block(bronze, x, y, z, w, 0.21, 0.33, 0.052);
    block(oak, x, y + 0.072, z, w + 0.055, 0.077, 0.38, 0.055);
    block(gold, x, y - 0.061, z + 0.17, w - 0.085, 0.026, 0.018);
    for (let i = 0; i < 3; i++)
      bush(x + (i - 1) * w * 0.302, y + 0.2 + jitter(0.04), z, w * 0.21, 0.162, palette, 0.18);
  }
  function ivy(x, y, z, length, palette) {
    for (let j = 0; j < 3; j++) {
      const a = jitter(0.2);
      for (let i = 0; i < length * (j === 1 ? 10 : 6); i++) {
        const u = x + (j - 1) * 0.19 + a + i * 0.009 * sin(i),
          v = y - 0.09 * i,
          w = z + random() * 0.058;
        leaf(
          u,
          v,
          w,
          (i % 2 ? 2.67 : 0.49) + jitter(0.28),
          0.144 + jitter(0.051),
          pick([0x3a814a, 0x8db934, 0x428b41, 0x5ca445]),
          -0.65,
        );
        if (i % 5 === 1 && palette) blossom(u, v, w + 0.104, 0.081, pick(palette));
      }
    }
  }

  // Palladian fanlights and deeply inset windows. The arch is extruded all
  // the way back to the reveal, with a warm sill and a cooler glass gradient.
  function arch(c, x, y, z, w, h, depth, glass = false) {
    const rx = w * 0.5,
      ry = min(h * 0.37, rx);
    const edge = [
      [-rx, 0],
      [rx, 0],
    ];
    for (let i = 0; i <= 12; i++) edge.push([rx * cos((i * PI) / 12), h - ry + ry * sin((i * PI) / 12)]);
    const g = batch(x, z),
      k = g.p.length / 3;
    for (const [u, v] of edge) {
      const col = glass
        ? paint(c)
            .clone()
            .lerp(paint(petrol), 0.87 * (v / h) ** 1.65)
        : c;
      point(g, [x + u, y + v, z], col, glass ? 1 : 0.77 + (0.23 * v) / h);
    }
    for (let i = 2; i < edge.length; i++) g.i.push(k, k + i - 1, k + i);
    if (depth)
      for (let i = 0; i < edge.length; i++) {
        const [u, v] = edge[i],
          [s, t] = edge[(i + 1) % edge.length];
        face(
          c,
          [
            [x + u, y + v, z - depth],
            [x + s, y + t, z - depth],
            [x + s, y + t, z],
            [x + u, y + v, z],
          ],
          [0.48, 0.48, 0.87, 0.87],
        );
      }
  }
  function windowBay(x, y, z, w, h, trim, flowers, glow = false) {
    arch(trim, x, y, z + 0.045, w, h, 0.092);
    arch(ink, x, y + 0.058, z + 0.063, w - 0.119, h - 0.119, 0);
    const l = w * 0.5 - 0.119;
    arch(glow ? 0xffdb84 : sky, x, y + 0.104, z + 0.07, l * 2, h - 0.211, 0, true);
    const pane = (u, v) => [x + u * l, y + v * h, z + 0.077];
    face(glow ? 0xffedac : 0xc4eaea, [pane(-1, 0.29), pane(0.74, 0.64), pane(0.45, 0.735), pane(-1, 0.45)]);
    block(ivory, x, y + h * 0.48, z + 0.094, 0.042, h * 0.79, 0.044);
    block(cream, x, y + h * 0.59, z + 0.095, 2 * l + 0.049, 0.046, 0.047);
    block(cream, x, y, z + 0.09, w + 0.077, 0.083, 0.21, 0.039);
    block(ivory, x, y + h - 0.032, z + 0.074, 0.108, 0.128, 0.097, 0.019);
    if (flowers) planter(x, y - 0.06, z + 0.215, w + 0.027, flowers);
  }
  function door(x, z, c, wide = false) {
    const w = wide ? 1.84 : 1.04;
    arch(bronze, x, 0.03, z, w + 0.38, 2.17, 0.25);
    arch(cream, x, 0.04, z + 0.033, w + 0.283, 2.115, 0);
    arch(ink, x, 0.04, z + 0.046, w + 0.109, 2.008, 0);
    arch(c, x, 0.045, z + 0.056, w, 1.959, 0, true);
    for (const s of [-1, 1]) {
      const X = x + w * 0.25 * s;
      block(c, X, 0.834, z + 0.073, w * 0.47, 1.538, 0.059, 0.014);
      block(bronze, X, 0.413, z + 0.11, w * 0.39, 0.536, 0.045);
      block(shade(c, 0.93), X, 0.414, z + 0.139, w * 0.31, 0.439, 0.028);
      block(gold, X, 1.148, z + 0.116, w * 0.39, 0.712, 0.044);
      block(petrol, X, 1.148, z + 0.14, w * 0.34, 0.656, 0.028);
      block(sky, X, 1.299, z + 0.154, w * 0.286, 0.27, 0.012);
      block(0x579d9e, X, 0.989, z + 0.154, w * 0.286, 0.25, 0.012);
      beam(straw, [x + s * 0.088, 0.772, z + 0.18], [x + s * 0.088, 1.012, z + 0.18], 0.031);
      block(sandstone, x + s * (w * 0.5 + 0.13), 0.23, z + 0.05, 0.19, 0.39, 0.26, 0.044);
    }
    block(cream, x, 0.054, z + 0.255, w + 0.51, 0.087, 0.52, 0.108);
    block(brass, x, 0.076, z + 0.483, w + 0.248, 0.038, 0.058);
    coin(gold, x, 1.83, z + 0.141, 0.106);
  }

  // Swept pantiles. Each row curls over the next. The quieter north slope
  // reaches down to the rear hedge, preserving the view from the adjacent lane.
  function roof(x, z, w, back, y, rise, depth, c, wall) {
    const g = batch(x, z),
      ridge = z - depth,
      half = w * 0.5;
    const height = (u, t) => y + rise * (1 - t) ** 1.42 + 0.094 * t * u ** 6;
    const cols = Math.round(w / 0.34),
      rows = Math.ceil(depth / 0.302);
    const shades = Array.from({ length: cols }, () => shade(c, 0.98 + jitter(0.115)));
    for (let i = 0; i < rows; i++) {
      const count = 4 * cols + 1;
      let prior;
      for (const [offset, lift, light] of [
        [0, 0, 0.65],
        [0.83, 0.041, 1],
        [1, 0.047, 1.2],
        [1, -0.027, 0.62],
      ]) {
        const t = (i + offset) / rows,
          k = g.p.length / 3;
        for (let j = 0; j < count; j++) {
          const u = (j / (count - 1)) * 2 - 1,
            wave = 0.5 - 0.5 * cos((j * PI) / 2);
          point(
            g,
            [x + u * half, height(u, t) + lift + 0.061 * wave, ridge + t * depth + 0.018 * wave],
            shades[min(cols - 1, floor(j / 4))],
            light * (0.84 + 0.22 * wave),
          );
        }
        if (prior !== undefined) stitch(g, prior, k, count, false);
        prior = k;
      }
    }
    // The alley elevations are visible from both adjacent streets. Close the
    // gables with plaster, sloped fascia boards and recessed side casements.
    const run = ridge - back,
      pitch = (y + rise - 1.08) / run;
    for (const side of [-1, 1]) {
      const u = x + side * (half - 0.042);
      for (let j = 0; j < rows; j++) {
        const a = j / rows,
          b = (j + 1) / rows;
        const A = [u, height(1, a), ridge + depth * a],
          B = [u, height(1, b), ridge + depth * b];
        beam(bronze, A, B, 0.089);
        const edge = [A, B, [u, y - 0.14, B[2]], [u, y - 0.14, A[2]]];
        face(wall, side === 1 ? edge : edge.reverse());
      }
      const X = x + side * (half - 0.165);
      const ends = [
        [X, 1.08, back],
        [X, y + rise, ridge],
        [X, 1.08, ridge],
      ];
      face(wall, side === 1 ? ends : ends.reverse(), [0.73, 0.97, 0.81]);
      face(bronze, [
        [u, y + rise, ridge],
        [X, y + rise, ridge],
        [X, 1.08, ridge],
        [u, y - 0.136, ridge],
      ]);
      beam(bronze, [u, 1.08, back], [u, y + rise, ridge], 0.076);
      beam(cream, [X, 1.04, back + 0.11], [X, y + rise - 0.154, ridge], 0.063);
      block(sandstone, X, 1.073, (back + ridge) / 2, 0.119, 0.104, run);
      for (let t = 0.59; t < run; t += 1.08) {
        const v = ridge - t;
        for (let h = 1.246; h + 1.149 < y + rise - (t + 0.406) * pitch; h += 1.47) {
          block(bronze, X, h + 0.543, v, 0.078, 1.055, 0.69, 0.028);
          block(petrol, X + side * 0.047, h + 0.541, v, 0.048, 0.944, 0.571);
          block(sky, X + side * 0.065, h + 0.701, v, 0.049, 0.544, 0.513);
          block(cream, X + side * 0.088, h + 0.54, v, 0.048, 0.929, 0.043);
          block(ivory, X + side * 0.078, h + 0.667, v, 0.069, 0.044, 0.625);
          block(cream, X, h, v, 0.246, 0.09, 0.83, 0.047);
          if (h < 1.3) bush(X + side * 0.108, h + 0.134, v, 0.176, 0.178, pinks, 0.299);
        }
      }
    }
    // Low, overlapping tile courses on the reverse slope.
    const courses = Math.ceil(run / 0.414);
    for (let j = 0; j < courses; j++) {
      const k = g.p.length / 3;
      for (const [t, lift, light] of [
        [0, 0, 0.59],
        [0, 0.052, 1.04],
        [1, 0.009, 0.78],
      ]) {
        const f = (j + t) / courses;
        for (let i = 0; i <= 2 * cols; i++) {
          const wave = i % 2;
          point(
            g,
            [x + w * (i / (2 * cols) - 0.5), 1.08 + run * pitch * f + lift + 0.04 * wave, back + run * f],
            shades[min(cols - 1, floor(i / 2))],
            light * (0.84 + 0.159 * wave),
          );
        }
      }
      const n = 2 * cols + 1;
      stitch(g, k, k + n, n, false);
      stitch(g, k + n, k + 2 * n, n, false);
    }
    beam(
      shade(c, 0.74),
      [x - half, y + rise + 0.046, ridge],
      [x + half, y + rise + 0.046, ridge],
      0.113,
      0.113,
      10,
    );
    for (let i = 0; i <= cols; i++) {
      const X = x + w * (i / cols - 0.5);
      beam(c, [X - 0.027, y + rise + 0.046, ridge], [X + 0.027, y + rise + 0.046, ridge], 0.121, 0.121, 10);
    }
    block(bronze, x, y - 0.108, z - 0.192, w - 0.046, 0.286, 0.39, 0.085);
    block(oak, x, y - 0.086, z - 0.006, w - 0.12, 0.058, 0.044);
    for (let i = 0; i < cols; i += 2)
      block(bronze, x + w * ((i + 0.5) / cols - 0.5), y - 0.293, z - 0.254, 0.104, 0.19, 0.329, 0.028);
  }

  function masonry(x, z, w, back, h, c, trim, ridge, peak) {
    // A low garden wall at the back, deep window bays and alternating quoins.
    const d = z - back;
    block(c, x, 0.539, z - d / 2, w, 1.082, d, 0.131);
    const upperDepth = z - ridge + ((ridge - back) * (peak - h)) / (peak - 1.08);
    block(c, x, (h + 1.03) / 2, z - upperDepth / 2, w, h - 1.024, upperDepth, 0.131);
    block(trim, x, 0.213, z - d / 2, w + 0.064, 0.387, d + 0.071, 0.138);
    block(cream, x, 0.451, z - d / 2, w + 0.107, 0.104, d + 0.117, 0.13);
    block(cream, x, h - 0.28, z - 0.039, w + 0.123, 0.123, 0.31, 0.058);
    for (const s of [-1, 1]) {
      for (let j = 0; j < (h - 0.6) / 0.31; j++) {
        const wide = j % 2 === 0;
        block(
          j % 3 ? cream : ivory,
          x + s * (w / 2 - 0.102),
          0.65 + 0.31 * j,
          z - 0.108,
          wide ? 0.368 : 0.291,
          0.289,
          wide ? 0.323 : 0.42,
          0.034,
        );
      }
      for (let j = 0; j < d - 0.87; j += 0.96) {
        block(trim, x + s * w * 0.5, 0.71, back + 0.52 + j, 0.064, 0.373, 0.53);
        for (let i = -1; i <= 1; i++)
          block(petrol, x + s * (w * 0.5 + 0.039), 0.72, back + 0.52 + j + i * 0.139, 0.056, 0.235, 0.076);
      }
    }
    for (let j = 0; j < floor(w); j++) {
      const X = x + ((j + 0.5) * w) / floor(w) - w / 2;
      bush(X, 0.28, back + 0.074, 0.49, 0.36, j % 3 ? null : yellows, 0.34);
    }
  }
  function chimney(x, y, z) {
    block(chestnut, x, y - 0.29, z, 0.43, 1.38, 0.498, 0.046);
    for (let j = 0; j < 5; j++) block(sandstone, x, y + 0.22 - j * 0.178, z, 0.44, 0.023, 0.51, 0.043);
    block(cream, x, y + 0.37, z, 0.59, 0.144, 0.628, 0.055);
    block(ink, x, y + 0.448, z, 0.402, 0.031, 0.432);
    for (const s of [-1, 1])
      turn(
        rust,
        x + s * 0.125,
        y + 0.429,
        z,
        [
          [0, 0.119],
          [0.18, 0.087],
          [0.21, 0.112],
          [0.266, 0.112],
        ],
        8,
      );
  }
  // A hanging scalloped valance with alternating canvas panels.
  function canopy(x, y, z, w, c, n) {
    for (let j = 0; j < n; j++) {
      const l = x - w / 2 + (w * j) / n,
        r = l + w / n,
        tint = j % 2 ? ivory : c;
      const g = batch(x, z),
        k = g.p.length / 3;
      for (const [u, v, t] of [
        [0, 0, 0.67],
        [0.26, -0.041, 1],
        [0.43, -0.12, 1.07],
        [0.52, -0.26, 1],
        [0.52, -0.326, 0.89],
      ]) {
        for (const X of [l, r]) point(g, [X, y + v, z + u], tint, t);
      }
      for (let i = 0; i < 4; i++) stitch(g, k + 2 * i, k + 2 * i + 2, 2, false);
      const curve = Array.from({ length: 7 }, (_, i) => [
        (l + r) * 0.5 - (r - l) * 0.5 * cos((i * PI) / 6),
        y - 0.326 - 0.094 * sin((i * PI) / 6),
        z + 0.52,
      ]);
      face(tint, curve);
    }
  }
  const slate = 0x477a88,
    ochre = 0xd1743c;
  function home(x, z, width, back, h, walls, tiles, bays, doorX, upper = 0) {
    const front = z + 0.084,
      w = width - 0.29,
      tall = upper > 0;
    const rise = tall ? 1.013 : 0.83,
      depth = tall ? 1.156 : 1.21;
    masonry(x, front, w, back, h, walls, sandstone, z + 0.43 - depth, h + rise);
    roof(x, z + 0.43, width + 0.187, back, h, rise, depth, tiles, walls);
    const palette = tiles === rust || tiles === ochre ? yellows : pinks;
    for (const offset of bays) {
      windowBay(x + offset, 0.78, front, 1.023, 1.287, bronze, palette);
    }
    for (let row = 0; row < upper; row++) {
      const y = 2.283 + row * 1.594;
      block(sandstone, x, y, front, w + 0.066, 0.186, 0.217, 0.072);
      block(cream, x, y + 0.038, front + 0.053, w + 0.099, 0.063, 0.253, 0.037);
      const n = floor(width / 1.44);
      for (let j = 0; j < n; j++) {
        const X = x + width * ((j + 0.5) / n - 0.5) * 0.9;
        windowBay(X, y + 0.308, front, 0.847, 1.101, cream, j % 2 === row ? pinks : null, j % 3 === 1);
        if (!row && j % 2) canopy(X, y + 1.46, front, 1.056, tiles, 5);
      }
    }
    if (doorX !== null) {
      door(doorX, front + 0.154, tiles === slate ? chestnut : teal);
      if (z !== 38) canopy(doorX, 2.25, front + 0.04, 1.72, tiles, 7);
    }
    if (z === 38) {
      // Cutter's house • timber roundel, crossed axe and a stack of firewood.
      coin(bronze, 9, 2.462, z + 0.515, 0.427);
      coin(cream, 9, 2.462, z + 0.55, 0.361);
      beam(chestnut, [8.829, 2.24, z + 0.582], [9.122, 2.72, z + 0.582], 0.036);
      face(slate, [
        [9, 2.548, z + 0.619],
        [9.26, 2.411, z + 0.619],
        [9.33, 2.607, z + 0.619],
        [9.099, 2.697, z + 0.619],
      ]);
      for (let j = 0; j < 6; j++) {
        const lx = 10.34 + (j % 3) * 0.344;
        const ly = 0.179 + floor(j / 3) * 0.311;
        coin(bronze, lx, ly, z + 0.47, 0.178, 0.344, 10);
        coin(cream, lx, ly, z + 0.485, 0.137, 0.026, 10);
        coin(oak, lx, ly, z + 0.5, 0.071, 0.019, 10);
      }
    }
    if (z !== 46 || doorX !== null) chimney(x + width * 0.31, h + (upper === 1 ? 0.619 : 0.82), z - 0.467);
    for (const s of [-1, 1]) {
      ivy(x + s * (w / 2 - 0.346), h - 0.136, z + 0.287, 1.11 + random() * 0.93, palette);
      if (z !== 38 || s < 0) bush(x + s * (w / 2 - 0.27), 0.26, z + 0.274, 0.385, 0.314, palette, 0.185);
    }
  }
  home(33, 19, 5, 15.73, 2.624, 0xe7c598, slate, [-1.32, 1.32], 33);
  home(30, 28, 5, 24.8, 2.66, 0xf3d099, teal, [-1.32, 1.32], 30);
  home(9, 38, 5, 34.78, 2.72, 0xf3bf84, ochre, [-1.33, 1.33], 9);
  home(26.5, 46, 6, 42.74, 2.692, 0xf4bf79, rust, [-2, 1.11, 2.136], 26);
  home(13, 30, 9, 25.71, 4.04, 0xf9ce91, rust, [-3.36, -2.03, 2.03, 3.36], 13, 1);
  home(6, 51, 7, 43.68, 5.66, 0xf0b689, slate, [-2.51, 0.719, 2.325], 5, 2);
  home(32.5, 46, 4, 39.78, 4.08, 0xffd69f, ochre, [-0.877, 0.877], null, 1);

  function letters(text, x, y, z, h, c) {
    // Small enamel shop lettering built out of strokes at the facade.
    const strokes = {
      G: [[1, 1, 0, 1, 0, 0, 1, 0, 1, 0.5, 0.54, 0.5]],
      Y: [
        [0, 1, 0.5, 0.55, 1, 1],
        [0.5, 0.55, 0.5, 0],
      ],
      M: [[0, 0, 0, 1, 0.5, 0.42, 1, 1, 1, 0]],
      A: [
        [0, 0, 0.48, 1, 1, 0],
        [0.2, 0.38, 0.78, 0.38],
      ],
      R: [
        [0, 0, 0, 1, 0.85, 1, 1, 0.85, 1, 0.57, 0.82, 0.43, 0, 0.43],
        [0.46, 0.43, 1, 0],
      ],
      T: [
        [0, 1, 1, 1],
        [0.5, 1, 0.5, 0],
      ],
      D: [[0, 0, 0, 1, 0.66, 1, 1, 0.74, 1, 0.26, 0.66, 0, 0, 0]],
    };
    for (let i = 0; i < text.length; i++) {
      const X = x + h * (i - (text.length - 1) * 0.5);
      for (const line of strokes[text[i]]) {
        const p = (j) => [X + h * (line[j] - 0.5) * 0.681, y + h * (line[j + 1] - 0.5), z];
        for (let j = 2; j < line.length; j += 2) beam(c, p(j - 2), p(j), h * 0.109);
      }
    }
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
  function satchel(x, y, z, r) {
    for (const side of [-1, 1])
      block(teal, x + side * 0.29 * r, y + 0.31 * r, z, 0.115 * r, 0.42 * r, 0.1 * r);
    block(teal, x, y + 0.51 * r, z, 0.69 * r, 0.11 * r, 0.1 * r);
    block(teal, x, y - 0.14 * r, z + 0.045 * r, 1.1 * r, 0.76 * r, 0.14 * r, 0.06 * r);
    block(gold, x, y + 0.015 * r, z + 0.13 * r, 0.99 * r, 0.105 * r, 0.06 * r);
    coin(ivory, x, y - 0.035 * r, z + 0.19 * r, 0.103 * r, 0.08 * r, 12);
  }
  function crest(x, y, z, r, tint, kind) {
    coin(ink, x, y, z, r, 0.152);
    coin(gold, x, y, z + 0.019, 0.91 * r, 0.028);
    coin(ivory, x, y, z + 0.032, 0.815 * r, 0.02);
    if (kind === "clinic") heart(x, y, z + 0.033, 0.67 * r, tint);
    else if (kind === "MART") satchel(x, y, z + 0.033, r);
    else {
      // Match the stone gym and its waymark with a faceted gem.
      const d = 0.67 * r,
        f = z + 0.034;
      const corners = [
        [x - d, y, f],
        [x, y - d, f],
        [x + d, y, f],
        [x, y + d, f],
      ];
      for (let j = 0; j < 4; j++)
        face(tint, [[x, y, f + 0.21 * r], corners[j], corners[(j + 1) % 4]], [1.25, 0.72, 1]);
    }
  }
  function clinicOrMart(z, c, dark, kind) {
    const x = 16.5;
    masonry(x, z + 0.021, 3.753, z - 2.3, 2.387, ivory, dark, z - 0.31, 2.63);
    // The enamel hood has a shallow barrel vault with raised radial seams.
    block(dark, x, 2.081, z - 0.284, 4.021, 0.328, 1.357, 0.225);
    block(c, x, 2.285, z - 0.28, 4.104, 0.377, 1.422, 0.287);
    block(ivory, x, 2.286, z - 0.28, 4.13, 0.064, 1.443, 0.295);
    const g = batch(x, z),
      count = 37;
    const curve = (u, t) => [
      x + u * (1.909 - 0.193 * t),
      1.082 + (1.321 + 0.593 * sqrt(max(0, 1 - u * u))) * (1 - t ** 1.66),
      z + 0.243 - 2.565 * t,
    ];
    for (let j = 0; j <= 10; j++) {
      const k = g.p.length / 3;
      for (let i = 0; i < count; i++) point(g, curve(1 - i / 18, j / 10), c, i % 3 === 0 ? 0.81 : 1.11);
      if (j) stitch(g, k - count, k, count, false);
    }
    face(
      c,
      Array.from({ length: count }, (_, i) => curve(1 - i / 18, 0)),
    );
    for (const s of [-1, 1])
      for (let j = 0; j < 10; j++) {
        const A = curve(s, j / 10),
          B = curve(s, (j + 1) / 10);
        const side = [B, A, [A[0], 1.043, A[2]], [B[0], 1.043, B[2]]];
        face(dark, s < 0 ? side : side.reverse());
        beam(c, A, B, 0.056);
      }
    for (let i = -5; i <= 5; i++)
      for (let j = 0; j < 7; j++) beam(c, curve(i / 6, j / 7), curve(i / 6, (j + 1) / 7), 0.042);
    for (const X of [15.057, 16.962, 17.533, 18.073]) {
      block(dark, X, 1.173, z + 0.062, 0.536, 1.458, 0.12, 0.048);
      block(sky, X, 1.173, z + 0.124, 0.438, 1.26, 0.046);
      block(ivory, X, 1.425, z + 0.152, 0.455, 0.05, 0.041);
    }
    door(16, z + 0.217, dark);
    canopy(17.498, 2.034, z + 0.066, 1.804, c, 9);
    block(dark, 17.5, 0.943, z + 0.224, 1.731, 0.653, 0.188, 0.081);
    block(ivory, 17.5, 0.943, z + 0.331, 1.626, 0.543, 0.101, 0.047);
    if (kind === "clinic") heart(17.5, 0.958, z + 0.382, 0.25, c);
    else letters("MART", 17.5, 0.944, z + 0.389, 0.315, c);
    crest(16, 2.45, z + 0.539, 0.557, c, kind);
    bush(15, 0.27, z + 0.284, 0.388, 0.28, kind === "clinic" ? pinks : yellows, 0.198);
  }
  clinicOrMart(38, 0xe83e39, 0x953341, "clinic");
  clinicOrMart(45, 0x298ecd, 0x24507a, "MART");

  // School • bracketed clock belfry, copper cupola and two curved book pages.
  function dome(x, y, z, r, h, c, n) {
    const shell = (a, t) => [x + r * cos(a) * cos(t), y + h * sin(t), z + r * sin(a) * cos(t)];
    // Glazed gores, darker at the spring line. The scalloped copper
    // skirt and the broken bands of reflected sky share the glass surface.
    if (c === jade) {
      for (let i = 0; i < n; i++) {
        const pane = (u, t) => shell(((i + u) * tau) / n, t);
        const edge = (u, j) =>
          [
            0,
            0.32 - 0.16 * sin(PI * u),
            0.371 - 0.16 * sin(PI * u),
            0.52,
            0.66 + 0.12 * u,
            0.79 + 0.12 * u,
            1.14,
            1.36,
            1.496,
          ][j];
        const glass = [0x22858a, 0x38aa9c, 0x329c99, 0x268e90][i % 4];
        for (let k = 0; k < 4; k++) {
          const a = k / 4,
            b = (k + 1) / 4;
          for (let j = 0; j < 8; j++) {
            const pointAt = (u, l) => pane(u, edge(u, l));
            const glint = j === 4 && (i === 2 || i === 4 || i === 5) && k !== 3;
            const color = j === 0 ? petrol : j === 1 ? gold : glint ? 0x95dfc9 : glass;
            const light = (u, l) => 0.67 + 0.054 * l + 0.13 * sin(u * PI);
            face(
              color,
              [pointAt(a, j), pointAt(a, j + 1), pointAt(b, j + 1), pointAt(b, j)],
              [light(a, j), light(a, j + 1), light(b, j + 1), light(b, j)],
            );
          }
        }
      }
      face(
        brass,
        Array.from({ length: 4 * n }, (_, i) => shell((-i * tau) / (4 * n), 1.496)),
      );
    } else {
      turn(
        c,
        x,
        y,
        z,
        Array.from({ length: 9 }, (_, i) => [h * sin(i * 0.187), r * cos(i * 0.187), 0.69 + 0.057 * i]),
        n * 2,
      );
    }
    for (let i = 0; i < n; i++) {
      const a = (i * tau) / n;
      for (let j = 0; j < 7; j++) beam(brass, shell(a, j * 0.215), shell(a, (j + 1) * 0.215), r * 0.026);
    }
    turn(
      gold,
      x,
      y + h,
      z,
      [
        [-0.11, 0.106],
        [0.015, 0.126],
        [0.105, 0.086],
        [0.282, 0.021],
      ],
      10,
    );
  }
  function school() {
    masonry(27, 34.065, 6.739, 30.67, 2.707, 0xffc173, chestnut, 33.175, 3.547);
    roof(27, 34.414, 7.157, 30.67, 2.677, 0.87, 1.239, teal, 0xffc173);
    for (const s of [-1, 1]) {
      for (const dx of [1.507, 2.626]) windowBay(27 + s * dx, 0.73, 34.064, 0.986, 1.417, bronze, pinks);
      ivy(27 + s * 3.086, 2.513, 34.262, 1.119, yellows);
      block(chestnut, 27 + s * 0.927, 1.16, 34.203, 0.174, 2.32, 0.407, 0.046);
    }
    door(27, 34.201, chestnut);
    block(teal, 27, 2.323, 34.264, 2.393, 0.247, 0.681, 0.094);
    block(gold, 27, 2.415, 34.281, 2.447, 0.071, 0.701, 0.074);
    block(cream, 27, 3.245, 33.972, 1.435, 1.787, 1.209, 0.162);
    block(teal, 27, 4.098, 33.97, 1.63, 0.175, 1.497, 0.192);
    dome(27, 4.137, 33.97, 0.741, 0.617, teal, 8);
    coin(bronze, 27, 3.492, 34.613, 0.492);
    coin(gold, 27, 3.492, 34.651, 0.444);
    coin(ivory, 27, 3.492, 34.672, 0.394, 0.028);
    const hand = (a, l) => [27 + cos(a) * l, 3.492 + sin(a) * l, 34.695];
    for (let i = 0; i < 12; i++) beam(bronze, hand((i * PI) / 6, 0.299), hand((i * PI) / 6, 0.358), 0.019);
    for (const a of [0.673, 2.54]) beam(ink, hand(a, 0), hand(a, a < 1 ? 0.286 : 0.211), 0.029);
    coin(rust, 27, 3.492, 34.731, 0.052);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 8; i++) {
        const page = (t, d) => [
          27 + s * 0.468 * t,
          2.534 + 0.092 * sin(t * 2.7) + d,
          34.644 + 0.03 * sin(t * PI),
        ];
        const p = [page(i / 8, 0), page((i + 1) / 8, 0), page((i + 1) / 8, 0.282), page(i / 8, 0.282)];
        face(s < 0 ? ivory : straw, s < 0 ? p.reverse() : p);
        beam(bronze, page(i / 8, 0), page((i + 1) / 8, 0), 0.033);
      }
    }
  }
  school();

  // The rock gym's projecting entrance occupies only the three tiles in
  // front of the main hall. Leave the strip along its north wall walkable.
  function gym() {
    masonry(26.5, 18.296, 5.745, 15.682, 2.571, 0xdf9863, 0x93553f, 17.659, 3.485);
    roof(26.5, 18.53, 6.084, 15.682, 2.612, 0.873, 0.871, ochre, 0xdf9863);
    for (const x of [24.52, 25.302, 28.784]) {
      windowBay(x, 0.998, 18.3, 0.681, 1.105, petrol, null);
      for (let i = 0; i < 3; i++) boulder(x + jitter(0.221), 18.268, 0.26 + 0.18 * random());
    }
    block(petrol, 27, 1.114, 18.49, 2.609, 2.236, 0.877, 0.148);
    for (const s of [-1, 1]) {
      const x = 27 + s * 1.134;
      turn(
        sandstone,
        x,
        0,
        18.92,
        [
          [0, 0.34],
          [0.34, 0.341],
          [0.49, 0.281],
          [0.52, 0.219],
          [1.89, 0.189],
          [2.12, 0.279],
        ],
        8,
      );
      for (const h of [0.34, 0.677, 1.812, 2.029])
        turn(
          bronze,
          x,
          h,
          18.92,
          [
            [0, 0.279],
            [0.075, 0.265],
          ],
          8,
        );
      for (let k = 0; k < 3; k++) {
        const X = x + jitter(0.205),
          z = 19.123 + jitter(0.106);
        turn(
          k === 1 ? gold : 0xbd6850,
          X,
          0.046,
          z,
          [
            [0, 0.116],
            [0.326, 0.184],
            [0.508 + random() * 0.35, 0.023],
          ],
          5,
        );
      }
    }
    door(27, 19.059, 0x367385);
    block(bronze, 27, 2.235, 18.895, 3.093, 0.298, 1.041, 0.143);
    block(gold, 27, 2.372, 18.895, 3.169, 0.071, 1.104, 0.134);
    block(wine, 27, 2.718, 19.031, 2.674, 0.785, 0.789, 0.162);
    block(ivory, 27, 2.718, 19.432, 2.48, 0.606, 0.117, 0.058);
    letters("GYM", 27, 2.725, 19.511, 0.412, wine);
    for (const s of [-1, 1]) coin(gold, 27 + s * 0.957, 2.725, 19.511, 0.119);
    crest(27, 3.428, 19.283, 0.406, rust);
    ivy(24.142, 2.37, 18.477, 1.06, yellows);
  }
  gym();

  // Devon • a lantern of ribbed turquoise glass flanked by two masonry wings.
  // The paired working doorways are set back behind both open warp cells.
  function devon() {
    const X = 11.5;
    masonry(X, 14.209, 9.724, 6.663, 4.741, 0xf3c181, 0x975844, 12.087, 5.886);
    roof(X, 14.438, 9.935, 6.663, 4.732, 1.154, 2.351, slate, 0xf3c181);
    for (const s of [-1, 1]) {
      const mid = X + s * 3.481;
      for (let row = 0; row <= 1; row++) {
        for (let i = -1; i <= 1; i++)
          windowBay(
            mid + i * 0.959,
            0.786 + row * 1.946,
            14.217,
            0.799,
            1.544,
            row ? cream : bronze,
            row && i === 0 ? pinks : null,
            i === 0,
          );
      }
      block(bronze, mid, 2.469, 14.34, 2.998, 0.235, 0.404, 0.039);
      block(cream, mid, 2.575, 14.34, 3.034, 0.125, 0.456, 0.069);
      for (let j = 0; j < 9; j++)
        beam(
          petrol,
          [mid + j * 0.326 - 1.304, 2.629, 14.508],
          [mid + j * 0.326 - 1.304, 2.966, 14.508],
          0.029,
        );
      block(gold, mid, 2.982, 14.51, 2.776, 0.067, 0.079);
      planter(mid, 0.594, 14.308, 2.338, s === 1 ? pinks : yellows);
      ivy(mid + s * 1.099, 4.497, 14.467, 2.21, pinks);
      chimney(mid + s * 0.49, 5.22, 12.766);
    }
    block(sandstone, X, 2.654, 13.143, 3.912, 5.296, 2.643, 0.184);
    for (const y of [2.563, 4.819, 5.223]) {
      block(bronze, X, y, 13.328, 4.178, 0.226, 2.653, 0.194);
      block(ivory, X, y + 0.108, 13.347, 4.281, 0.101, 2.703, 0.186);
    }
    for (const s of [-1, 1])
      for (const dx of [1.28, 1.828]) {
        const x = X + s * dx;
        for (const base of [0, 2.682]) {
          const h = base === 0 ? 2.504 : 2.108;
          turn(
            cream,
            x,
            base,
            14.491,
            [
              [0, 0.216],
              [0.211, 0.217],
              [0.27, 0.152],
              [h - 0.41, 0.124],
              [h - 0.244, 0.157],
              [h - 0.139, 0.219],
              [h, 0.22],
            ],
            10,
          );
          for (const t of [0.247, h - 0.285])
            turn(
              brass,
              x,
              base + t,
              14.491,
              [
                [0, 0.166],
                [0.087, 0.175],
              ],
              10,
            );
        }
      }
    door(X, 14.517, petrol, true);
    for (const x of [10.79, 11.5, 12.21]) windowBay(x, 2.98, 14.469, 0.687, 1.559, bronze, null, true);
    turn(
      petrol,
      X,
      5.238,
      12.87,
      [
        [0, 1.885],
        [0.247, 1.804],
        [0.363, 1.683],
      ],
      24,
    );
    dome(X, 5.562, 12.87, 1.686, 1.45, jade, 12);
    for (let i = 0; i < 14; i++) {
      const a = (i * tau) / 14;
      beam(
        gold,
        [X + 0.586 * cos(a), 5.044 + 0.586 * sin(a), 14.773],
        [X + 0.812 * cos(a), 5.044 + 0.812 * sin(a), 14.773],
        0.102,
      );
    }
    coin(bronze, X, 5.044, 14.842, 0.692, 0.384);
    coin(straw, X, 5.044, 14.899, 0.609, 0.085);
    coin(teal, X, 5.044, 14.937, 0.507, 0.067);
    letters("D", X, 5.044, 14.981, 0.569, ivory);
    // A fan of dressed stone between the paired threshold and the
    // wind rose. The inlay ends short of both lamp bases.
    for (let row = 0; row < 3; row++) {
      const count = 7 + row * 2;
      const stone = (k, t) => {
        const a = (k / count - 0.5) * 2.6,
          r = 0.15 + (row + t) * 0.407;
        return [X + 1.46 * r * sin(a), 0.023, 15.061 + r * cos(a)];
      };
      for (let i = 0; i < count; i++) {
        const c = i === floor(count / 2) ? ivory : (i + row) % 2 ? 0xe6ba84 : 0xf1d3a3;
        face(
          c,
          [stone(i + 0.025, 0), stone(i + 0.025, 0.94), stone(i + 0.975, 0.94), stone(i + 0.975, 0)],
          [0.85, 1, 1, 0.85],
        );
      }
    }
    rose(X, 18.192, 1.72);
  }
  devon();

  function fountain() {
    const x = 28,
      z = 39;
    const at = (a, r, y) => [x + cos(a) * r, y, z + sin(a) * r];
    for (const [r, w, c] of [
      [2.06, 0.069, teal],
      [1.948, 0.041, gold],
      [1.76, 0.227, 0xa1c4b2],
      [1.535, 0.051, petrol],
    ]) {
      band(c, x, 0.022, z, r, w, 32);
    }
    for (let i = 0; i < 32; i++) {
      const a = (i * PI) / 16;
      face(i % 2 ? petrol : ivory, [
        at(a, 1.576, 0.029),
        at(a + 0.071, 1.64, 0.029),
        at(a, 1.735, 0.029),
        at(a - 0.071, 1.64, 0.029),
      ]);
    }
    // Eight pairs of sea-green and ochre tesserae echo the jets.
    // Leave the warm herringbone visible between the broad points.
    for (let i = 0; i < 8; i++) {
      const a = ((i + 0.5) * PI) / 4;
      const tile = (u, r) => at(a + u, r, 0.021);
      const root = tile(0, 2.081),
        tip = tile(0, 2.76);
      face(0x70a8a1, [root, tile(0.117, 2.29), tip], [0.74, 1, 1.22]);
      face(0xa8cbc0, [root, tip, tile(-0.117, 2.29)], [0.86, 1.16, 1]);
      for (const s of [-1, 1]) {
        const p = [tile(s * 0.069, 2.082), tile(s * 0.23, 2.116), tile(s * 0.212, 2.423)];
        face(0xe3a453, s > 0 ? p : p.reverse());
      }
    }
    // The clipped corners keep the whole basin inside its 3x3 collision island.
    turn(
      sandstone,
      x,
      0,
      z,
      [
        [0.01, 1.521],
        [0.123, 1.521],
        [0.169, 1.46],
      ],
      8,
    );
    turn(
      cream,
      x,
      0.13,
      z,
      [
        [0, 1.429],
        [0.138, 1.411],
        [0.179, 1.287],
      ],
      8,
    );
    turn(
      teal,
      x,
      0.284,
      z,
      [
        [0, 1.25],
        [0.197, 1.333],
      ],
      8,
    );
    turn(
      cream,
      x,
      0.449,
      z,
      [
        [0, 1.366],
        [0.087, 1.436],
        [0.164, 1.392],
        [0.167, 1.236],
      ],
      8,
    );
    turn(
      0x3ebfb8,
      x,
      0.598,
      z,
      [
        [0, 1.205],
        [0.026, 1.223],
      ],
      8,
    );
    for (const r of [0.54, 0.615, 1.034, 1.151]) band(sky, x, 0.635, z, r, 0.018, 40);
    for (let i = 0; i < 8; i++) {
      const a = ((i + 0.5) * PI) / 4,
        [u, , v] = at(a, 1.324, 0);
      turn(
        gold,
        u,
        0.599,
        v,
        [
          [0, 0.088],
          [0.083, 0.073],
          [0.128, 0.03],
        ],
        8,
      );
      const jet = (t) => at(a, 0.227 + 0.636 * t, 1.266 + 0.433 * t - 1.056 * t * t);
      for (let j = 0; j < 12; j++)
        beam(j % 3 ? 0x86e4dd : 0xd2fcdf, jet(j / 12), jet((j + 1) / 12), 0.043 - j * 0.001);
      const [X, , Z] = jet(1);
      band(0xc4fbe2, X, 0.643, Z, 0.144, 0.033, 12);
      for (let j = 0; j < 6; j++) {
        const h = 0.62 + random() * 0.181;
        const p = [X + jitter(0.14), h, Z + jitter(0.14)];
        beam(ivory, p, [p[0] + 0.018, h + 0.037, p[2]], 0.029, 0.009);
      }
    }
    turn(
      brass,
      x,
      0.603,
      z,
      [
        [0, 0.434],
        [0.127, 0.354],
        [0.193, 0.215],
        [0.368, 0.188],
        [0.48, 0.327],
      ],
      16,
    );
    turn(
      cream,
      x,
      1.059,
      z,
      [
        [0, 0.281],
        [0.103, 0.439],
        [0.181, 0.452],
        [0.228, 0.387],
      ],
      16,
    );
    // A fluted catch cup under the spout. Each lip falls between jets.
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 4;
      for (const s of [-1, 1]) {
        const edge = at(a + s * 0.36, 0.395, 1.269),
          tip = at(a, 0.49, 1.436);
        const foot = at(a, 0.392, 1.186),
          fold = at(a, 0.488, 1.324);
        const outer = [fold, tip, edge, foot],
          inner = [edge, tip, at(a, 0.261, 1.284)];
        face(s === 1 ? gold : brass, s === 1 ? outer : outer.reverse());
        face(straw, s === 1 ? inner : inner.reverse());
      }
    }
    turn(
      0x52c8c3,
      x,
      1.275,
      z,
      [
        [0, 0.379],
        [0.077, 0.242],
        [0.149, 0.098],
        [0.387, 0.052],
        [0.48, 0.013],
      ],
      14,
    );
  }
  fountain();

  function lamp(x, z) {
    const s = x === 19 || x === 8 || x === 9 || (x === 14 && z === 55) ? -1 : 1;
    const X = x + 0.414 * s;
    turn(
      petrol,
      x,
      0,
      z,
      [
        [0.024, 0.192],
        [0.184, 0.18],
        [0.308, 0.118],
        [0.391, 0.076],
        [1.68, 0.048],
        [1.777, 0.086],
      ],
      8,
    );
    for (const h of [0.18, 0.41, 1.578])
      turn(
        gold,
        x,
        h,
        z,
        [
          [0, h > 0.2 ? 0.084 : 0.151],
          [0.074, h > 0.2 ? 0.086 : 0.142],
        ],
        8,
      );
    for (let i = 0; i < 6; i++) {
      const p = (j) => [x + s * 0.414 * (1 - cos((j * PI) / 12)), 1.669 + 0.241 * sin((j * PI) / 12), z];
      beam(petrol, p(i), p(i + 1), 0.049);
    }
    turn(
      ink,
      X,
      1.849,
      z,
      [
        [0, 0.107],
        [0.074, 0.197],
        [0.136, 0.189],
      ],
      6,
    );
    turn(
      0xffdb79,
      X,
      1.979,
      z,
      [
        [0, 0.15],
        [0.29, 0.214, 1.37],
        [0.371, 0.219],
      ],
      6,
    );
    turn(
      petrol,
      X,
      2.313,
      z,
      [
        [0, 0.291],
        [0.092, 0.272],
        [0.224, 0.079],
        [0.318, 0.031],
      ],
      6,
    );
    for (let j = 0; j < 6; j++) {
      const a = ((j + 0.5) * PI) / 3;
      beam(
        bronze,
        [X + cos(a) * 0.162, 1.971, z + sin(a) * 0.162],
        [X + cos(a) * 0.231, 2.335, z + sin(a) * 0.231],
        0.018,
      );
    }
    turn(
      gold,
      X,
      2.554,
      z,
      [
        [0, 0.06],
        [0.059, 0.087],
        [0.113, 0.049],
      ],
      8,
    );
    for (const dx of [-0.251, 0.251]) bush(x + dx, 0.194, z + 0.034, 0.216, 0.194, z % 2 ? pinks : yellows);
  }
  for (let z = 0; z < map.height; z++)
    for (let x = 0; x < map.width; x++) {
      if (map.tile(x, z) === 0x21a) lamp(x, z);
    }
  for (const { x, z } of map.signs) {
    if (x >= 17 && x <= 18 && (z === 38 || z === 45)) continue;
    const plaque = x === 23 ? wine : x === 12 ? chestnut : petrol;
    turn(
      bronze,
      x,
      0,
      z,
      [
        [0, 0.13],
        [0.161, 0.133],
        [0.212, 0.087],
        [0.697, 0.071],
      ],
      8,
    );
    block(bronze, x, 0.782, z, 1.047, 0.635, 0.179, 0.067);
    block(ivory, x, 0.786, z + 0.093, 0.972, 0.545, 0.064, 0.031);
    block(plaque, x, 1.093, z, 1.147, 0.107, 0.326, 0.052);
    for (let j = 0; j < 3; j++)
      block(
        j === 0 ? plaque : oak,
        x + 0.163,
        0.888 - j * 0.109,
        z + 0.139,
        j === 1 ? 0.488 : 0.379,
        j === 0 ? 0.052 : 0.033,
        0.019,
      );
    coin(plaque, x - 0.259, 0.787, z + 0.154, 0.179);
    if (x === 17) letters("D", x - 0.26, 0.79, z + 0.165, 0.176, ivory);
    else if (x === 23) crest(x - 0.259, 0.787, z + 0.171, 0.141, rust);
    else {
      const a = x - 0.259,
        b = z + 0.169;
      face(gold, [
        [a - 0.118, 0.788, b],
        [a, 0.67, b],
        [a + 0.118, 0.788, b],
        [a, 0.906, b],
      ]);
    }
    bush(x - 0.308, 0.115, z + 0.037, 0.224, 0.149, pinks);
    bush(x + 0.264, 0.133, z - 0.032, 0.19, 0.196, yellows);
  }

  // Iron railings on a limestone plinth. Trace the runs, including both
  // sides of Devon's court and the gap by the school garden.
  const piers = new Set();
  function railing(x, z, X, Z) {
    const length = hypot(X - x, Z - z),
      dx = (X - x) / length,
      dz = (Z - z) / length;
    function rail(c, start, size, y, h, w) {
      block(
        c,
        x + dx * (start + size * 0.5),
        y,
        z + dz * (start + size * 0.5),
        dx * size + dz * w,
        h,
        dz * size + dx * w,
      );
    }
    for (let j = 0; j < length; j++) {
      const a = x + dx * j,
        b = z + dz * j;
      rail(sandstone, j, 1, 0.161, 0.322, 0.318);
      rail(cream, j, 0.995, 0.329, 0.087, 0.396);
      rail(petrol, j, 1, 0.901, 0.065, 0.097);
      rail(brass, j, 1, 0.948, 0.037, 0.112);
      for (const t of [0.166, 0.5, 0.834]) {
        const u = a + dx * t,
          v = b + dz * t;
        beam(teal, [u, 0.363, v], [u, 0.901, v], 0.033, 0.033, 5);
        if (t === 0.5)
          turn(
            gold,
            u,
            0.534,
            v,
            [
              [0, 0.026],
              [0.106, 0.109],
              [0.213, 0.023],
            ],
            4,
          );
      }
      if (random() < 0.54) {
        const u = a + dx * 0.49 + jitter(0.093),
          v = b + dz * 0.49 + jitter(0.093);
        bush(u, 0.206, v, 0.354, 0.244 + random() * 0.25, j % 3 ? pinks : yellows);
        if (j % 3 === 0) bush(u - 0.244, 0.162, v + 0.044, 0.233, 0.211);
      }
    }
    for (let j = 0; j <= length; j++) {
      if (j % 3 && j !== length) continue;
      const u = x + dx * j,
        v = z + dz * j,
        key = u + v * map.width;
      if (piers.has(key)) continue;
      piers.add(key);
      block(cream, u, 0.473, v, 0.337, 0.953, 0.348, 0.04);
      block(petrol, u, 0.977, v, 0.418, 0.116, 0.426, 0.052);
      turn(
        gold,
        u,
        1.024,
        v,
        [
          [0, 0.131],
          [0.069, 0.098],
          [0.102, 0.036],
        ],
        8,
      );
    }
  }
  for (const run of [
    [24, 7, 36, 7],
    [24, 13, 36, 13],
    [24, 13, 24, 15],
    [36, 13, 36, 50],
    [31, 50, 36, 50],
    [31, 50, 31, 54],
    [20, 54, 31, 54],
    [20, 54, 20, 59],
    [20, 59, 32, 59],
    [24, 25, 28, 25],
    [32, 25, 36, 25],
    [24, 25, 24, 30],
    [34, 31, 36, 31],
    [6, 8, 6, 40],
    [17, 8, 17, 19],
    [16, 19, 17, 19],
    [6, 23, 17, 23],
    [2, 40, 6, 40],
    [2, 40, 2, 54],
    [2, 54, 11, 54],
    [11, 54, 11, 59],
    [6, 59, 11, 59],
  ])
    railing(...run);

  // Wind-scoured coast. Vary both the cliff line and the depth tint of the
  // water. The beach rocks and the top of the bluff follow the actual ledge.
  const shore = [
    [10, -0.5],
    [10, 4.36],
    [6, 4.496],
    [5, 6],
    [5, 17],
    [4, 18],
    [4, 22],
    [3, 23],
    [3, 26],
    [2, 27],
    [2, 29],
    [1, 30],
    [1, 33],
    [-0.5, 33.59],
  ];
  function waterline(i, t) {
    const [x, z] = shore[i],
      [u, v] = shore[i + 1];
    const f = sin(PI * t) * 0.094 * cos(t * 17 + i);
    return [x + (u - x) * t + f, z + (v - z) * t + f * min(0.595, (v - z) / 3)];
  }
  path(shore, 1.13);
  for (let z = 0; z <= 32; z += 2) {
    let x = 0;
    while (map.tile(x, z) === 0x170 || [0x150, 0x151, 0x158, 0x159].includes(map.tile(x, z))) x++;
    path(
      [
        [-12, z],
        [x - 0.15, z],
      ],
      1.23,
    );
  }
  for (let i = 0; i < shore.length - 1; i++) {
    const [x, z] = shore[i],
      [u, v] = shore[i + 1],
      length = hypot(u - x, v - z);
    const count = Math.ceil(length * 3.3);
    for (let j = 0; j < count; j++) {
      const [X, Z] = waterline(i, j / count),
        [U, V] = waterline(i, (j + 1) / count);
      if (j % 2 === 0 && map.solid(Math.round(X), Math.round(Z)) && X > 0) {
        const a = Math.round(X),
          b = Math.round(Z);
        const h = 0.365 + random() * 0.389;
        const u = 0.62 * X + 0.38 * a,
          v = 0.62 * Z + 0.38 * b;
        shoreline.rock({
          x: u + jitter(0.18),
          z: v + jitter(0.2),
          h: h * (1.1 + random() * 0.9),
          r: 0.42 + random() * 0.26,
          warm: 0.35,
          cap: 0.9,
        });
        if (random() < 0.47) bush(u, h + 0.073, v, 0.31, 0.314, yellows);
      }
    }
  }
  for (const [x, z] of [
    [0.5, 0.5],
    [5.5, 1.5],
    [2.5, 6.5],
    [0.5, 11.5],
  ]) {
    shoreline.rock({ x, z, h: 1.9, r: 0.8, y: -0.35, cap: x > 2 ? 0.8 : 0 });
    for (let k = 0; k < 4; k++)
      shoreline.rock({
        x: x + jitter(0.8),
        z: z + jitter(0.8),
        h: 0.7 + random() * 0.5,
        r: 0.3 + random() * 0.2,
        y: -0.25,
      });
  }

  // Reserve full branch meshes for the big trees. Fill narrow boundaries
  // with lower, interlocking crowns, including the path to the pickup.
  for (const [x, z, s] of [
    [12.74, 2.57, 1.14],
    [16.22, 3.19, 0.91],
    [25.41, 1.5, 0.85],
    [28.36, 4.29, 1.14],
    [32.24, 2.74, 1.32],
    [36.11, 4.82, 1.03],
    [38.53, 1.041, 0.9],
    [4.7, 28.96, 0.75],
    [3.77, 35.41, 0.863],
    [0.754, 39.67, 0.895],
    [0.737, 43.18, 0.729],
    [0.31, 47.59, 0.879],
    [0.44, 51.91, 0.898],
    [0.25, 57.916, 0.767],
    [38.692, 53.99, 0.708],
    [36.569, 57.802, 0.94],
  ])
    tree(x, z, s);
  for (let z = 0; z < map.height; z++)
    for (let x = 0; x < map.width; x++) {
      const t = map.tile(x, z);
      if (t === 4) {
        for (let j = 0; j < 23; j++)
          flower(x + jitter(0.459), z + jitter(0.456), pick(j % 3 ? pinks : yellows));
      }
      if (!map.solid(x, z) || t < 0x1d4 || t > 0x1f3 || ((x === 26 || x === 27) && (z === 27 || z === 28)))
        continue;
      const low = z >= 51 || (z >= 13 && x >= 37) || (z >= 32 && x < 2);
      const edge =
        !map.solid(x - 1, z) || !map.solid(x + 1, z) || !map.solid(x, z + 1) || !map.solid(x, z - 1);
      const r = (edge ? 0.438 : 0.528) + random() * (edge ? 0.064 : 0.166);
      const h = low ? 0.411 + random() * 0.29 : r * (0.93 + random() * 0.61);
      const X = x + jitter(edge ? 0.046 : 0.126),
        Z = z + jitter(edge ? 0.046 : 0.126);
      bush(X, h * 0.593, Z, r, h, random() < 0.26 ? (z % 2 ? pinks : yellows) : null);
      if (!low && random() < 0.64) bush(X - 0.093, h * 1.234, Z - 0.072, r * 0.767, h * 0.841);
    }
  // Small twisted garden tree behind the school. Its arching top stays below
  // the player's head ray when walking between it and the rail.
  boulder(26.18, 27.421, 0.491);
  beam(bronze, [26.5, 0, 27.6], [26.324, 1.075, 27.592], 0.158, 0.09);
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4,
      x = 26.46 + cos(a) * 0.548,
      z = 27.657 + sin(a) * 0.397,
      h = 1.058 + random() * 0.365;
    beam(chestnut, [26.383, 0.696, 27.595], [x, h, z], 0.083, 0.043);
    bush(x, h, z, 0.547, 0.455, i % 2 ? pinks : null);
  }
  bush(26.547, 1.759, 27.801, 0.596, 0.375, pinks);
  for (let j = 0; j < 6; j++) bush(25.85 + j * 0.282, 0.231, 28.21, 0.32, 0.294, yellows);
  // Petal drifts and small rosettes at the approaches and along the verges.
  for (const [x, z, w, d] of [
    [13.2, 57.42, 1.225, 0.419],
    [18.632, 57.48, 1.216, 0.664],
    [19.32, 4.704, 0.526, 1.883],
    [23.181, 4.801, 0.627, 1.583],
    [38.119, 8.026, 1.189, 0.438],
    [37.541, 12.124, 0.871, 0.41],
    [33.919, 51.45, 1.793, 0.326],
    [7.787, 6.271, 1.871, 0.462],
  ]) {
    for (let i = 0; i < 77; i++) {
      const a = random() * tau,
        r = sqrt(random());
      flower(x + r * w * cos(a), z + r * d * sin(a), pick(i % 3 ? pinks : yellows));
    }
  }
  for (const { x, z } of [...map.warps, ...map.signs])
    for (let j = 0; j < 36; j++) {
      const u = x + jitter(1.55),
        v = z + 0.457 + random() ** 2 * 1.733,
        w = 0.019 + random() * 0.043;
      face(pick([0xeb9966, 0xf6d286, 0xf9e5b1, 0xdf9a68]), [
        [u - w, 0.037, v],
        [u, 0.039, v + w * 0.61],
        [u + w, 0.041, v - 0.01],
        [u, 0.037, v - w * 0.5],
      ]);
    }

  // A continuous column of solid tiles runs down the east side. The narrower
  // crowns here preserve visibility in the indentations between the trees.
  for (let z = 15; z <= 49; z += 2.35 + random() * 0.87) {
    const h = 1.74 + random() * 1.23,
      x = 38 + jitter(0.078);
    beam(bronze, [x, 0.086, z], [x, h * 0.811, z], 0.154, 0.081);
    for (let j = 0; j < 5; j++) {
      const r = 0.524 - 0.025 * j * j;
      bush(x + j * 0.026, h * (0.387 + 0.123 * j), z + 0.088 * sin(j), r, h * 0.211, null, r * 1.29);
    }
  }
  // Stone breaks into turf at the gates and behind the school. Keep these
  // little fans low enough to walk through, even on the one-tile side path.
  for (const [x, z, w, d] of [
    [13.27, 56.66, 1.63, 0.24],
    [18.34, 56.68, 1.218, 0.295],
    [37.091, 10.721, 0.671, 1.816],
    [33.189, 29.844, 1.143, 0.597],
    [26.026, 29.469, 1.47, 0.516],
    [19.197, 6.848, 0.894, 0.348],
    [22.962, 6.818, 0.844, 0.264],
    [34.883, 51.391, 1.425, 0.187],
  ]) {
    for (let j = 0; j < 28; j++) {
      const u = x + jitter(w),
        v = z + jitter(d);
      for (let i = 0; i < 5; i++)
        leaf(
          u,
          0.012,
          v,
          i * 2.4 + jitter(0.52),
          0.077 + random() * 0.152,
          pick([0x88b342, 0x699943, 0x458c3a, 0xb0c752]),
          0.49 + random() * 0.69,
        );
    }
  }
  // Trailing flowers spilling over the shaded ends of the stone railings.
  for (const [x, z] of [
    [5.217, 54],
    [9.587, 54],
    [21.292, 54],
    [24.079, 54],
    [28.59, 54],
    [7.157, 23],
    [10.649, 23],
    [14.686, 23],
    [25.45, 13],
    [29.457, 13],
    [34.069, 13],
    [26.162, 7],
    [32.896, 7],
    [35.41, 7],
    [26.237, 25],
  ]) {
    for (let j = -2; j <= 2; j++) {
      const X = x + j * 0.291,
        y = 0.689 + random() * 0.19;
      bush(X, y, z, 0.244, 0.27, pinks, 0.194);
      if (j % 2) ivy(X, y, z + 0.165, 0.537, yellows);
    }
  }
  const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  for (const { p, c, i } of groups.values()) {
    const geometry = new T.BufferGeometry();
    geometry.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    geometry.setAttribute("color", new T.Float32BufferAttribute(c, 3));
    geometry.setIndex(i);
    geometry.computeVertexNormals();
    root.add(new T.Mesh(geometry, material));
  }
}
