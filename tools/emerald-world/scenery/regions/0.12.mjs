// Lavaridge • red tuff, the outdoor bath and Flannery's hall.
export const name = "Lavaridge Town";
// Experts, sand bather, twin, two bathers, the two rival states, egg woman.
// The cartridge owns positions and visibility, including the shop-door reveal.
export const actors = { 1: 4, 2: 8, 3: 2, 4: 1, 5: 4, 6: 7, 7: 1, 8: 1, 9: 7 };

export default function lavaridge({ T, root, map, random, tree, path, flower, serviceIcon, buildings = [] }) {
  const { PI, sin, cos, abs, min, max, floor, hypot, sqrt, exp } = Math;
  const tau = 2 * PI,
    sides = [-1, 1];
  const range = (a, b) => a + random() * (b - a);
  const pick = (a) => a[floor(random() * a.length)];
  const smooth = T.MathUtils.smoothstep;
  const ink = 0x283047,
    coal = 0x422c37,
    bark = 0x733837,
    chestnut = 0x9e4a32;
  const cedar = 0xc8703e,
    pine = 0xe19a50,
    reed = 0xe7b865,
    brass = 0xf5a438;
  const gold = 0xffda67,
    ivory = 0xfff5cf,
    butter = 0xffdf99,
    cloud = 0xfffcf3;
  const garnet = 0x97263b,
    red = 0xe83d32,
    flame = 0xff7331,
    blush = 0xf6937a;
  const slate = 0x244759,
    teal = 0x206663,
    jade = 0x329d80,
    mint = 0x90dfc1;
  const glass = 0x72cbd4,
    sky = 0x68b4d7;
  const greens = [0x246345, 0x398341, 0x609d37, 0x83bc45, 0xaacd46];
  const blooms = [0xff6946, 0xff9a79, 0xffbb33, 0xfff5b5];

  // Index locally, at the same granularity as the field renderer. The ground
  // pass gets the foot shadows and pigment variation of the surrounding turf.
  const cells = new Map(),
    colors = new Map();
  function pigment(c) {
    if (c.isColor) return c;
    if (!colors.has(c)) colors.set(c, new T.Color(c));
    return colors.get(c);
  }
  const mix = (a, b, k) => pigment(a).clone().lerp(pigment(b), k);
  let cell;
  function at(x, z, material = 0) {
    const key = [floor((x + 0.5) / 5), floor((z + 0.5) / 5), material].join();
    if (!cells.has(key)) cells.set(key, { p: [], c: [], i: [], material });
    cell = cells.get(key);
  }
  function vertex(x, y, z, color, light = 1) {
    const { r, g, b } = pigment(color);
    cell.c.push(r * light, g * light, b * light);
    return cell.p.push(x, y, z) / 3 - 1;
  }
  const tri = (a, b, c) => cell.i.push(a, b, c);
  const quad = (a, b, c, d) => cell.i.push(a, b, c, a, c, d);
  function join(a, b, n) {
    for (let i = 0; i < n; ++i) {
      const j = (i + 1) % n;
      quad(a + i, b + i, b + j, a + j);
    }
  }
  function cap(a, n, top = true) {
    for (let i = 2; i < n; ++i)
      if (top) tri(a, a + i, a + i - 1);
      else tri(a, a + i - 1, a + i);
  }
  // Chamfer both ends of a timber. Give each broad face its own normal.
  function board(x, y, z, w, h, d, c, bevel = 0.026) {
    const a = w / 2,
      b = d / 2,
      r = min(bevel, a * 0.56, b * 0.56, h * 0.34);
    function ring(s, v, k) {
      const i = vertex(x - a + s, v, z - b + s, c, k);
      vertex(x + a - s, v, z - b + s, c, k);
      vertex(x + a - s, v, z + b - s, c, k);
      vertex(x - a + s, v, z + b - s, c, k);
      return i;
    }
    const lo = y - h / 2,
      hi = y + h / 2;
    const bottom = ring(r, lo, 0.51),
      foot = ring(0, lo + r, 0.67);
    cap(bottom, 4, false);
    join(bottom, foot, 4);
    const corners = [
      [x - a, z - b],
      [x + a, z - b],
      [x + a, z + b],
      [x - a, z + b],
    ];
    for (let j = 0; j < 4; j++) {
      const [u, v] = corners[j],
        [s, t] = corners[(j + 1) % 4];
      const i = vertex(u, lo + r, v, c, 0.72);
      vertex(u, hi - r, v, c, 1);
      vertex(s, hi - r, t, c, 1);
      vertex(s, lo + r, t, c, 0.72);
      quad(i, i + 1, i + 2, i + 3);
    }
    const lip = ring(0, hi - r, 1.06),
      top = ring(r, hi, 1.13);
    join(lip, top, 4);
    cap(top, 4);
  }
  // Turned wood, ceramics and medallions. Sections are [height,radius,light].
  function turn(x, y, z, c, sections, n = 10, front = false) {
    let prev;
    for (const [h, r, k] of sections) {
      const base = cell.p.length / 3;
      for (let j = 0; j < n; j++) {
        const a = (j * tau) / n,
          u = r * cos(a),
          v = r * sin(a);
        if (front) vertex(x + u, y - v, z + h, c, k);
        else vertex(x + u, y + h, z + v, c, k);
      }
      if (prev === undefined) cap(base, n, false);
      else join(prev, base, n);
      prev = base;
    }
    cap(prev, n);
  }
  function disc(x, y, z, r, c, d = 0.055) {
    turn(
      x,
      y,
      z,
      c,
      [
        [-d, r, 0.55],
        [-0.014, r, 1],
        [0, r * 0.93, 1.13],
      ],
      24,
      true,
    );
  }
  // Carry a perpendicular frame along each bent rail, ridge or curling plume.
  function pipe(points, radius, color, n = 6) {
    const p = points.map((q) => new T.Vector3(...q));
    const axis = new T.Vector3(1, 0, 0),
      start = cell.p.length / 3;
    for (let j = 0; j < p.length; j++) {
      const t = p[min(j + 1, p.length - 1)]
        .clone()
        .sub(p[max(j - 1, 0)])
        .normalize();
      if (abs(axis.dot(t)) > 0.98) axis.set(0, 1, 0);
      axis.addScaledVector(t, -axis.dot(t)).normalize();
      const across = axis.clone().cross(t);
      const r = Array.isArray(radius) ? radius[j] : radius;
      const c = Array.isArray(color) ? color[j] : color;
      const base = cell.p.length / 3;
      for (let k = 0; k < n; k++) {
        const a = (tau * k) / n;
        const v = p[j]
          .clone()
          .addScaledVector(axis, r * cos(a))
          .addScaledVector(across, r * sin(a));
        vertex(v.x, v.y, v.z, c, 0.91 + (0.15 * (v.y - p[j].y)) / r);
      }
      if (j) join(base - n, base, n);
    }
    cap(start, n, false);
    cap(start + n * (p.length - 1), n);
  }
  const rod = (a, b, r, c, n) => pipe([a, b], r, c, n);

  // Offset, broken rings keep the rock strata and their mineral caps uneven.
  function stone(x, y, z, w, h, d, c, moss = false, n = 8, spring = false) {
    const angle = range(0, tau),
      lean = range(-0.17, 0.17);
    const rim = Array.from({ length: n }, (_, i) => {
      const a = angle + (i * tau) / n,
        r = range(0.87, 1.12);
      return [cos(a) * r, sin(a) * r, range(0.83, 1.11)];
    });
    // A scalloped calcite tide line, part of the stone itself. Keep the
    // submerged foot dark and let the dry shoulder catch the sky.
    const profile = spring
      ? [
          [-0.26, 0.88, 0.42],
          [0.16, 1, 0.64],
          [0.23, 1.015, 1],
          [0.29, 1, 0.78],
          [0.69, 0.91, 0.88],
          [0.88, 0.77, 1],
          [1, 0.53, 1.13],
        ]
      : [
          [-0.26, 0.88, 0.42],
          [0.32, 1, 0.69],
          [0.81, 0.79, 0.95],
          [1, 0.53, 1.13],
        ];
    let prev;
    for (const [v, r, l] of profile) {
      const base = cell.p.length / 3;
      for (const [u, q, k] of rim) {
        let tint = moss && v > 0.8 ? (v === 1 ? 0x8ab947 : 0x467541) : c;
        let height = h * v * k;
        if (spring) {
          const seam = sin(4 * x + z + 3 * u - 2 * q);
          if (v > 0 && v < 0.3) height = 0.123 + 0.024 * seam + (v - 0.23) * 0.54;
          const wet = smooth((4.5 - x) * u + (4 - z) * q, -0.54, 1.12);
          if (v < 0.23) tint = 0x204250;
          else if (v === 0.23) tint = mix(0x548e88, 0xffdfac, 0.48 + 0.46 * seam);
          else if (v === 0.29) tint = 0x334050;
          else if (!moss) tint = mix(c, 0xb6a5a0, (v - 0.65) * (0.72 + 0.54 * seam));
          if (v <= 0.29) tint = mix(c, tint, wet);
        }
        vertex(
          x + w * (u * r + lean * v),
          y + height,
          z + d * (q * r + 0.09 * v),
          tint,
          l * (0.96 - 0.12 * q),
        );
      }
      if (prev !== undefined) join(prev, base, n);
      prev = base;
    }
    const top = vertex(x + w * lean, y + h * 1.03, z, moss ? 0x9ebf48 : c, 1.14);
    for (let i = 0; i < n; i++) tri(top, prev + ((i + 1) % n), prev + i);
  }
  function leaves(x, y, z, r, n = 10, autumn = false) {
    for (let j = 0; j < n; j++) {
      const a = j * 2.4 + range(-0.35, 0.35),
        u = cos(a),
        v = sin(a);
      const l = r * range(0.54, 1.04),
        h = r * range(0.45, 1.06),
        w = l * range(0.13, 0.29);
      const tint = autumn ? pick([flame, red, brass, 0xf3982d]) : pick(greens);
      const base = vertex(x, y, z, tint, 0.26);
      vertex(x + u * l * 0.43 - v * w, y + h * 0.72, z + v * l * 0.43 + u * w, tint, 0.76);
      vertex(x + u * l * 0.5, y + h * 0.97, z + v * l * 0.5, tint, 1.04);
      vertex(x + u * l * 0.43 + v * w, y + h * 0.74, z + v * l * 0.43 - u * w, tint, 0.85);
      vertex(x + u * l, y + h * range(0.37, 1.05), z + v * l, mix(tint, gold, 0.18), 1.04);
      tri(base, base + 1, base + 2);
      tri(base, base + 2, base + 3);
      tri(base + 1, base + 4, base + 2);
      tri(base + 2, base + 4, base + 3);
    }
  }
  function garden(x, z, rx, rz, count, tint) {
    for (let i = 0; i < count; i++) {
      const a = i * 2.4,
        r = sqrt(random()),
        u = x + cos(a) * rx * r,
        v = z + sin(a) * rz * r;
      if (i % 3 === 0) {
        at(u, v);
        leaves(u, 0, v, range(0.12, 0.29), 8);
      }
      flower(u, v, random() < 0.74 ? tint : pick(blooms));
    }
  }
  function lantern(x, y, z, s) {
    turn(
      x,
      y,
      z,
      red,
      [
        [-0.31 * s, 0.12 * s, 0.62],
        [-0.21 * s, 0.21 * s, 0.96],
        [0, 0.235 * s, 1.25],
        [0.2 * s, 0.21 * s, 1],
        [0.31 * s, 0.12 * s, 0.58],
      ],
      12,
    );
    for (const k of sides) {
      turn(x, y + 0.31 * k * s, z, ink, [
        [-0.047 * s, 0.15 * s, 0.6],
        [0.045 * s, 0.15 * s, 1],
      ]);
      turn(
        x,
        y + 0.17 * k * s,
        z,
        brass,
        [
          [-0.015 * s, 0.228 * s, 0.8],
          [0.015 * s, 0.228 * s, 1.22],
        ],
        12,
      );
    }
    disc(x, y, z + 0.24 * s, 0.096 * s, butter, 0.038 * s);
    rod([x, y - 0.34 * s, z], [x, y - 0.53 * s, z], [0.023 * s, 0.048 * s], brass);
  }
  // A tapered brush stroke on the ground or on a vertical sign face.
  function arc(x, y, z, w, d, start, length, thick, c, front = false) {
    const count = max(6, Math.ceil(length * 6));
    for (let i = 0; i <= count; i++) {
      const a = start + (length * i) / count,
        b = cell.p.length / 3;
      for (const s of sides) {
        const f = s * thick * (0.1 + 0.9 * sin((PI * i) / count)),
          u = (w + f) * cos(a),
          v = (d + f) * sin(a);
        if (front) vertex(x + u, y + v, z, c);
        else vertex(x + u, y, z + v, c);
      }
      if (i) {
        if (front) quad(b - 2, b - 1, b + 1, b);
        else quad(b - 2, b, b + 1, b - 1);
      }
    }
  }

  // Keep the two-tile Route 112 entry centred on rows 9 and 10. Side
  // trails narrow as they wear out in the lawn below the main junction.
  function trail(points, radius) {
    path(points, radius);
    for (let i = 1; i < points.length; i++) {
      const [x, z] = points[i - 1],
        [u, v] = points[i],
        len = hypot(u - x, v - z);
      for (let j = 0; j < len * 10; j++) {
        const t = random(),
          f = (pick(sides) * range(0.72, 1.07) * radius) / len;
        const a = x + (u - x) * t - (v - z) * f,
          b = z + (v - z) * t + (u - x) * f;
        if (a > 19.42 || b < 6 || map.solid(Math.round(a), Math.round(b))) continue;
        at(a, b, 1);
        const r = range(0.022, 0.111);
        stone(a, 0.002, b, r, r * 0.2, r * 0.69, pick([0xbf885c, 0xffdc98, 0xe3a869, 0xfcd29b]), false, 5);
      }
    }
  }
  trail(
    [
      [20, 9.5],
      [16, 9.5],
      [12, 9.57],
      [9.58, 9.43],
    ],
    0.95,
  );
  trail(
    [
      [15, 5.5],
      [15.54, 7.45],
      [15.6, 9.6],
    ],
    0.88,
  );
  trail(
    [
      [9, 6.35],
      [9.39, 7.84],
      [9.58, 9.43],
    ],
    0.91,
  );
  trail(
    [
      [9.65, 9.31],
      [8.95, 11.25],
      [9.25, 14.31],
      [8.69, 16.5],
    ],
    0.66,
  );
  trail(
    [
      [9.36, 9.56],
      [7.71, 9.12],
      [5.8, 8.46],
    ],
    0.6,
  );
  trail(
    [
      [5, 15.43],
      [5.04, 16.37],
      [6.9, 16.71],
      [9.22, 16.48],
      [11.8, 16.67],
      [12, 15.42],
    ],
    0.66,
  );
  trail(
    [
      [11.7, 16.71],
      [13.79, 17.24],
      [15.81, 16.54],
      [16, 15.35],
    ],
    0.49,
  );
  // Suppress stray grass through the bath, veranda, sand and thresholds.
  path(
    [
      [3.44, 4.25],
      [5.72, 4.25],
    ],
    2.36,
  );
  path(
    [
      [5, 1.34],
      [9.16, 1.34],
    ],
    1.16,
  );
  path(
    [
      [3.25, 7.08],
      [3.25, 8.79],
      [4.97, 8.8],
      [5.16, 7.35],
    ],
    1.77,
  );
  path(
    [
      [2.2, 6.9],
      [2.2, 9.42],
      [5.47, 9.42],
    ],
    0.95,
  );
  for (const { x, z } of map.warps) {
    if (z === 2) continue;
    buildings.push([x, z]);
    path(
      [
        [x - 0.87, z - 0.47],
        [x + 1.85, z - 0.47],
      ],
      0.86,
    );
  }

  // Exposed red volcanic strata on the uphill sides. A second bench recedes
  // into the forest. The downhill rim stays low enough to see row 18.
  function crag(x, z, w, d, h) {
    at(x, z);
    const lean = range(-0.14, 0.14),
      twist = range(0, 0.45);
    const n = 9,
      profile = Array.from({ length: n }, (_, i) => {
        const a = (tau * i) / n + twist,
          r = range(0.94, 1.08);
        return [cos(a) * r, sin(a) * r, range(-0.06, 0.06), range(0.79, 1.08)];
      });
    let prior;
    const clay = pick([0xb3593d, 0xbd6343, 0x9c4b3b, 0xb3674c]);
    for (const [t, r, c] of [
      [-0.17, 1, coal],
      [0.13, 1, 0x763c3a],
      [0.47, 0.92, clay],
      [0.5, 0.96, 0xd08051],
      [0.79, 0.89, clay],
      [0.9, 0.94, 0xd38154],
      [1, 0.72, 0xeaa46d],
    ]) {
      const base = cell.p.length / 3;
      for (const [u, v, j, k] of profile)
        vertex(x + w * (r * u + lean * t), h * (t + j), z + d * (r * v - 0.08 * t), c, k);
      if (prior !== undefined) join(prior, base, n);
      prior = base;
    }
    cap(prior, n);
    for (let j = 0; j < 3; j++)
      leaves(x + range(-0.48, 0.48) * w, h * 0.94, z + range(-0.44, 0.44) * d, range(0.32, 0.74));
    if (random() < 0.54) {
      const a = x + 0.46 * w,
        b = z + 0.57 * d;
      for (let i = 0; i < 6; i++)
        leaves(a + 0.06 * cos(i), h * (0.96 - i * 0.06), b + 0.05 * i, 0.29 - i * 0.021, 7);
    }
  }
  for (let j = 0; j < 16; j++) {
    const x = -4 + 1.57 * j;
    crag(x, -3.7, 1.66, 1.7, range(3.1, 4.54));
    if (j % 2 === 0) tree(x, -5.23 + range(-0.58, 0.58), range(1.29, 1.66));
  }
  for (let x = -2; x < 19.4; x += 1.24) {
    const z = x > 3.19 && x < 10.7 ? -0.65 : 0.28;
    crag(x, z, 1.06, 1.11, range(1.72, 2.64));
    if (x < 3 || x > 10.6) stone(x, 0, 1.14, 0.87, 0.48, 0.44, 0x9f6046, true);
    if (random() < 0.39) tree(x, -2.11, range(0.94, 1.23));
  }
  for (let z = 1; z < 20; z += 1.31) {
    crag(-2.38, z, 1.92, 1.45, range(2.4, 3.75));
    crag(0.04, z, 1.18, 1.1, range(1.52, 2.31));
    if (z < 17) {
      stone(1.08, 0, z, 0.43, range(0.22, 0.62), 0.84, 0xba7456, true);
      leaves(1.19, 0.06, z + 0.49, 0.43, 14, z > 11);
    }
    if (floor(z) % 3 === 1) tree(-1.83, z, range(0.86, 1.19));
  }
  for (let x = 1.8; x < 20; x += 0.66) {
    const z = x < 2.7 ? 17.4 : x < 3.6 ? 18.32 : 19.1;
    at(x, z);
    stone(x, 0, z, range(0.49, 0.78), range(0.26, 0.54), 0.52, 0xba7053, random() < 0.49);
    leaves(x, 0.04, z + 0.14, range(0.41, 0.72), 12, random() < 0.13);
    stone(x, 0.02, z + 0.76, 0.81, 0.21, 1.46, 0xd29461);
  }
  for (let x = -2; x < 20; x += 2.96) tree(x, 22.64 + range(-0.3, 0.53), range(0.9, 1.22));

  // The opening between these stands includes the walkable shoulder of
  // Route 112. No trunk or boundary stones on the through tiles.
  for (const [x, z, s] of [
    [18.72, 1.12, 1.16],
    [19, 3.14, 0.91],
    [18.66, 5.18, 0.691],
    [12.56, 5.59, 0.74],
    [19.18, 14.81, 0.79],
    [18.966, 16.82, 0.742],
    [18.49, 18.67, 0.68],
  ]) {
    tree(x, z, s);
    at(x, z);
    for (let i = 0; i < 8; i++) {
      const a = (i * tau) / 8,
        u = x + 0.49 * s * cos(a),
        v = z + 0.46 * s * sin(a);
      stone(u, 0, v, 0.24, range(0.11, 0.29), 0.21, 0x7b6258, i % 3 === 0);
      leaves(u, 0.07, v, range(0.22, 0.45));
    }
  }
  for (const [x, z, rx, rz, n, c] of [
    [12.57, 4.21, 0.78, 0.31, 26, 0xff8354],
    [12.47, 6.99, 1.01, 0.44, 34, 0xff9e42],
    [14, 6, 0.37, 0.31, 15, blush],
    [18.56, 6.19, 0.86, 0.31, 27, ivory],
    [7.52, 7.42, 0.47, 0.39, 19, 0xffb72d],
    [7.42, 10.59, 0.98, 0.44, 27, blush],
    [10.95, 11.57, 0.76, 0.42, 19, 0xffa43c],
    [17.51, 11.7, 1.11, 0.39, 32, ivory],
    [2.73, 15.62, 0.85, 0.54, 33, 0xff9335],
    [3.9, 17.68, 0.49, 0.73, 23, ivory],
    [7.47, 18.34, 1.09, 0.33, 37, 0xff894a],
    [11.68, 18.19, 0.68, 0.32, 17, 0xffc434],
    [14.34, 16, 0.63, 0.32, 16, ivory],
    [17.76, 16.63, 0.54, 0.78, 24, 0xff9a68],
    [16.61, 18.53, 1.57, 0.33, 28, 0xffce44],
    [18.13, 8.17, 0.65, 0.23, 14, 0xffb842],
  ])
    garden(x, z, rx, rz, n, c);

  // The sand baths south of the pool are passable, including the two
  // mounds on columns 3 and 5. Shade the hollows into the sand itself.
  for (const x of [3, 5]) {
    at(x, 8.59, 1);
    const center = vertex(x, 0.047, 8.59, 0xf7c875);
    let prev;
    for (const [r, y, c] of [
      [0.49, 0.068, 0xffda87],
      [0.76, 0.089, 0xffdf87],
      [0.87, 0.055, 0xeabe63],
      [1, 0.018, 0xcc924b],
      [1.1, 0.004, 0xe3b572],
    ]) {
      const base = cell.p.length / 3;
      for (let i = 0; i < 24; i++) {
        const a = (i * tau) / 24,
          s = r * (1 + 0.046 * cos(3 * a + x) + 0.03 * sin(7 * a));
        vertex(x + 0.46 * s * cos(a), y, 8.59 + 0.64 * s * sin(a), c, 1 + 0.06 * cos(a));
      }
      if (prev === undefined) {
        for (let i = 0; i < 24; i++) tri(center, base + ((i + 1) % 24), base + i);
      } else join(base, prev, 24);
      prev = base;
    }
    arc(x, 0.073, 8.59, 0.32, 0.39, 0.6, 2.51, 0.017, ivory);
  }
  for (let j = 0; j < 134; j++) {
    const x = range(1.67, 6.11),
      z = range(6.47, 10.01);
    at(x, z, 1);
    const r = range(0.015, 0.054);
    stone(x, 0.008, z, r, 0.014, r * 0.67, pick([0xffedac, 0xe39c56, 0xffde88]), false, 5);
  }

  // The outdoor bath can only be entered through the rear Center warp and
  // the notch in the north rim. Leave the hidden Ice Heal at (4,5) unmarked.
  at(4.5, 4, 1);
  const nx = 46,
    nz = 34;
  for (let j = 0; j <= nz; j++)
    for (let i = 0; i <= nx; i++) {
      const x = 2.11 + (4.78 * i) / nx,
        z = 2.06 + (3.88 * j) / nz;
      const u = x - 4.5,
        v = z - 4;
      const edge = max(abs(u) - 1.63, abs(v) - 1.16, (abs(u) + abs(v) - 2.9) * 0.7);
      const wave =
        0.43 * sin(6 * x - 7 * z + sin(6 * z)) + 0.28 * cos(14 * z + 5 * x) + 0.24 * sin(17 * z - 4 * x);
      const plume = exp(-1.8 * ((u + 1.62) ** 2 + (v + 0.64 - 0.25 * sin(3 * u)) ** 2));
      const depth = mix(0x076880, 0x63ddc4, 0.49 + 0.27 * cos(1.3 * x + 1.7 * z) + wave * 0.19);
      depth.lerp(pigment(0xd4ffdf), 0.84 * plume + 0.15 * smooth(wave, 0.38, 0.9));
      const shade = mix(depth, 0x175366, smooth(edge + 0.09 * wave, -0.09, 0.66));
      const k = vertex(x, 0.094 + 0.009 * wave, z, shade, 1 + 0.12 * wave);
      if (i && j) quad(k - nx - 2, k - 1, k, k - nx - 1);
    }
  for (let i = 0; i < 56; i++) {
    const x = range(2.58, 6.45),
      z = range(2.55, 5.49);
    const r = range(0.09, 0.37);
    arc(
      x,
      0.108,
      z,
      r,
      r * 0.45,
      range(0, tau),
      range(0.52, 2.21),
      range(0.009, 0.023),
      pick([0x9af8db, 0x77d7cc, 0x42b9bc, 0x97eee7, 0xbaf5e1]),
    );
  }
  for (const [x, z, s] of [
    [2.84, 3.43, 0.54],
    [5.8, 3.01, 0.38],
    [5.87, 4.86, 0.51],
    [3.38, 4.86, 0.33],
  ]) {
    for (let i = 0; i < 3; i++) {
      const r = (s * (i + 1)) / 3;
      arc(x, 0.112, z, r, r * 0.72, i * 2.13, 4.88 - i * 0.67, 0.022 - i * 0.004, i ? 0xc8fff3 : cloud);
      for (let j = 0; j < 3; j++) {
        const a = range(0, tau),
          b = range(0.016, 0.052);
        stone(x + r * cos(a), 0.108, z + 0.74 * r * sin(a), b, b * 0.62, b, 0xc1fff1, false, 5);
      }
    }
  }
  function rimRock(x, z, w, d, h) {
    at(x, z);
    const basalt = pick([0x525566, 0x625968, 0x716269, 0x766058, 0x8c7360]);
    stone(x, 0, z, w, h, d, basalt, random() < 0.24, 8, true);
    for (let i = 0; i < 3; i++) {
      const a = range(0, tau),
        u = x + 0.84 * w * cos(a),
        v = z + 0.85 * d * sin(a);
      stone(u, 0, v, 0.164, h * range(0.24, 0.52), 0.133, 0x92847c, false, 6);
      if (i === 0) leaves(u, 0.12, v, 0.21);
    }
  }
  for (let i = 0; i <= 7; i++) {
    const x = 2 + (i * 5) / 7;
    rimRock(x, 6, 0.53, 0.414, range(0.32, 0.54));
    if (i < 5 || i === 7) rimRock(x, 2, 0.55, 0.424, range(0.42, 0.69));
  }
  for (const x of [2, 7])
    for (let j = 1; j <= 5; j++)
      rimRock(x + range(-0.07, 0.07), 2 + j * 0.663, 0.416, 0.54, range(0.44, 0.79));

  // Indigo privacy cloth on the solid north bank, west of the stairs.
  // Cut the wave border into the same folded surface as the dyed panels.
  at(3.42, 2);
  for (const x of [2.16, 4.32]) {
    turn(
      x,
      0,
      1.89,
      bark,
      [
        [0, 0.104],
        [1.76, 0.079],
        [1.83, 0.105],
      ],
      8,
    );
    turn(
      x,
      1.81,
      1.89,
      brass,
      [
        [0, 0.113],
        [0.064, 0.11],
        [0.12, 0.047],
      ],
      8,
    );
    for (const y of [0.78, 1.56])
      turn(
        x,
        y,
        1.89,
        reed,
        [
          [-0.04, 0.096],
          [0.04, 0.096],
        ],
        8,
      );
  }
  rod([1.94, 1.69, 1.96], [4.54, 1.69, 1.96], 0.068, cedar, 9);
  for (let j = 0; j < 3; j++) {
    const x = 2.58 + j * 0.66;
    let prev;
    for (let i = 0; i <= 16; i++) {
      const t = i / 16,
        u = x + 0.641 * (t - 0.5),
        fold = sin(t * tau * 2 + 0.74 * j);
      const hem = 0.78 + 0.044 * cos(t * tau) + 0.048 * sin(5 * u);
      const wave = 1.171 + 0.119 * cos(5 * u) + 0.033 * sin(11 * u);
      const base = cell.p.length / 3;
      for (const [y, c] of [
        [hem, slate],
        [hem + 0.033, teal],
        [wave - 0.08, 0x21465f],
        [wave - 0.044, mint],
        [wave - 0.021, teal],
        [wave, teal],
        [wave + 0.032, ivory],
        [wave + 0.058, 0x295979],
        [1.54, 0x183959],
        [1.683, 0x32748a],
      ]) {
        const billow = (1.69 - y) * (0.085 + 0.056 * fold);
        vertex(u, y, 1.985 + billow, c, 0.87 + 0.17 * cos(t * tau * 2 + 0.74 * j));
      }
      if (i) for (let k = 0; k < 9; k++) quad(prev + k, base + k, base + k + 1, prev + k + 1);
      prev = base;
    }
  }

  // Split bamboo flume, iron ferrules, an arcing pour and its white splash.
  at(2.63, 3);
  for (const z of [3.03, 3.46]) {
    rod([1.94, 0.12, z], [2.04, 1.31, z], 0.079, 0x947a39, 9);
    for (const y of [0.69, 0.94, 1.09, 1.26])
      turn(2.02, y, z, coal, [
        [-0.028, 0.09],
        [0.027, 0.09],
      ]);
  }
  const feed = (x) => [x, 1.21 - 0.12 * x, 3.17 + 0.055 * x];
  rod(feed(1.04), feed(2.52), 0.145, 0xb2b649, 12);
  for (const x of [1.51, 1.95, 2.09, 2.31, 2.47])
    rod(feed(x), feed(x + 0.058), 0.158, x < 2.25 ? bark : reed, 12);
  rod(feed(2.5), feed(2.536), 0.111, slate, 12);
  const pour = Array.from({ length: 12 }, (_, i) => {
    const t = i / 11;
    return [2.524 + 0.275 * t, 0.907 - 0.822 * t * t, 3.31 + 0.079 * t];
  });
  pipe(
    pour,
    pour.map((_, i) => 0.077 + 0.023 * sin(i * 0.57)),
    0x80eedb,
    9,
  );
  pipe(
    pour.map(([x, y, z]) => [x + 0.033, y + 0.016, z + 0.069]),
    0.018,
    cloud,
    5,
  );
  for (let i = 0; i < 21; i++) {
    const a = range(0, tau),
      r = range(0.034, 0.24),
      w = range(0.022, 0.068);
    stone(2.8 + r * cos(a), 0.11 + random() ** 4 * 0.19, 3.39 + r * sin(a), w, w * 1.09, w, ivory, false, 6);
  }

  // Tapered curls use the field's untextured wind displacement. Concentrate
  // the steam beside the vents, away from the two live bathers and stair.
  function steam(x, z, s, phase) {
    at(x, z, 2);
    for (let k = 0; k < 2; k++) {
      const pts = [],
        radii = [],
        tints = [];
      for (let i = 0; i <= 16; i++) {
        const t = i / 16,
          a = t * 7.62 + phase + 0.52 * k;
        pts.push([
          x + s * (0.155 * sin(a) + 0.21 * t - 0.14 * k),
          0.115 + s * (0.03 + 1.29 * t) * (1 - 0.34 * k),
          z + s * (0.087 * cos(a) + 0.12 * k - 0.19 * t),
        ]);
        radii.push(s * (0.008 + (0.063 - 0.027 * k) * sin(PI * t) ** 0.74));
        tints.push(mix(0x87e1dc, 0xfffcec, smooth(t, 0, 0.65)));
      }
      pipe(pts, radii, tints, 7);
    }
  }
  steam(2.83, 4.26, 1.01, -0.4);
  steam(4.18, 2.57, 0.74, 2.9);
  steam(6.17, 3.7, 1.08, 1.1);
  steam(5.73, 5.06, 0.52, 3.9);

  // Cedar landing north of the water, with a low rail along the cliff.
  at(7, 1);
  board(7.07, 0.002, 1.04, 5.02, 0.062, 1.03, bark);
  for (let i = 0; i < 20; i++) {
    const x = 4.706 + i * 0.249;
    board(x, 0.046, 1.04, 0.24, 0.06, 1.01, pick([pine, reed, 0xdf9954, 0xf0b969]), 0.012);
    for (const z of [0.66, 1.41])
      turn(
        x,
        0.078,
        z,
        bark,
        [
          [0, 0.017],
          [0.01, 0.017],
        ],
        5,
      );
  }
  for (const x of [6, 9]) {
    at(x, 2);
    board(x, 0.014, 1.998, 1, 0.086, 1.08, bark);
    for (let j = 0; j < 5; j++)
      board(x, 0.071, 1.607 + 0.198 * j, 1.01, 0.066, 0.19, j % 2 ? pine : reed, 0.018);
    for (const s of sides) {
      const u = x + s * 0.53;
      rod([u, 0.12, 1.58], [u, 0.12, 2.4], 0.065, chestnut);
      for (const z of [1.62, 2.34]) {
        turn(u, 0, z, bark, [
          [0, 0.074],
          [0.44, 0.074],
          [0.48, 0.098],
        ]);
        turn(u, 0.47, z, brass, [
          [0, 0.098],
          [0.065, 0.082],
          [0.089, 0.037],
        ]);
      }
    }
  }
  at(7.4, 1);
  for (const y of [0.34, 0.72]) rod([4.41, y, 0.52], [9.7, y, 0.52], 0.067, chestnut, 8);
  for (let j = 0; j <= 5; j++) {
    const x = 4.51 + j * 1.01;
    turn(x, 0, 0.53, bark, [
      [0, 0.085],
      [0.82, 0.085],
      [0.88, 0.118],
    ]);
    if (j % 2 === 1) lantern(x, 1.15, 0.55, 0.78);
    else
      turn(x, 0.86, 0.53, reed, [
        [0, 0.12],
        [0.08, 0.085],
      ]);
  }
  for (const x of [7.45, 8.03]) {
    stone(x, 0, 2.02, 0.49, 0.61, 0.49, 0x795346, true);
    leaves(x, 0.39, 2.1, 0.51, 15);
  }
  // A southbound threshold can be read from above, even with the player
  // standing directly in front of the normally invisible back of the door.
  for (const s of sides) rod([9 + s * 0.31, 0.127, 1.82], [9, 0.127, 2.11], 0.047, ivory);
  board(9, 0.24, 2.49, 1.18, 0.53, 0.18, teal);
  board(9, 0.543, 2.49, 1.29, 0.095, 0.26, cedar);
  for (let i = -2; i <= 2; i++) board(9 + i * 0.212, 0.176, 2.383, 0.192, 0.32, 0.046, i % 2 ? slate : jade);

  // Raised brass lettering is legible at field scale without an atlas.
  const letters = {
    I: [
      [
        [0.06, 1],
        [0.7, 1],
      ],
      [
        [0.38, 1],
        [0.38, 0],
      ],
      [
        [0.06, 0],
        [0.7, 0],
      ],
    ],
    D: [
      [
        [0, 0],
        [0, 1],
        [0.47, 1],
        [0.76, 0.72],
        [0.76, 0.28],
        [0.47, 0],
        [0, 0],
      ],
    ],
    S: [
      [
        [0.74, 0.86],
        [0.59, 1],
        [0.15, 1],
        [0, 0.85],
        [0, 0.66],
        [0.15, 0.51],
        [0.59, 0.51],
        [0.74, 0.35],
        [0.74, 0.15],
        [0.59, 0],
        [0.15, 0],
        [0, 0.14],
      ],
    ],
    H: [
      [
        [0, 0],
        [0, 1],
      ],
      [
        [0.76, 0],
        [0.76, 1],
      ],
      [
        [0, 0.51],
        [0.76, 0.51],
      ],
    ],
    O: [
      [
        [0.19, 1],
        [0.57, 1],
        [0.76, 0.81],
        [0.76, 0.19],
        [0.57, 0],
        [0.19, 0],
        [0, 0.19],
        [0, 0.81],
        [0.19, 1],
      ],
    ],
    G: [
      [
        [0.76, 0.8],
        [0.61, 1],
        [0.18, 1],
        [0, 0.82],
        [0, 0.18],
        [0.18, 0],
        [0.74, 0],
        [0.74, 0.45],
        [0.38, 0.45],
      ],
    ],
    Y: [
      [
        [0, 1],
        [0.38, 0.52],
        [0.76, 1],
      ],
      [
        [0.38, 0.52],
        [0.38, 0],
      ],
    ],
    M: [
      [
        [0, 0],
        [0, 1],
        [0.38, 0.48],
        [0.76, 1],
        [0.76, 0],
      ],
    ],
    A: [
      [
        [0, 0],
        [0.33, 1],
        [0.43, 1],
        [0.76, 0],
      ],
      [
        [0.16, 0.39],
        [0.61, 0.39],
      ],
    ],
    P: [
      [
        [0, 0],
        [0, 1],
        [0.56, 1],
        [0.74, 0.85],
        [0.74, 0.62],
        [0.56, 0.45],
        [0, 0.45],
      ],
    ],
  };
  function label(word, x, y, z, size, c) {
    for (let i = 0; i < word.length; i++) {
      const u = x + size * ((i - (word.length - 1) * 0.5) * 1.17 - 0.38);
      for (const stroke of letters[word[i]])
        pipe(
          stroke.map(([a, b]) => [u + size * a, y + size * (b - 0.5), z]),
          size * 0.112,
          c,
          7,
        );
    }
  }
  // Cloisonné inserts. Each outline runs counterclockwise around an
  // off-centre boss so the facets pick up different amounts of sunlight.
  function inlay(x, y, z, s, c, outline, mid = [0, 0]) {
    const core = vertex(x + s * mid[0], y + s * mid[1], z + s * 0.14, c, 1.3);
    for (const [u, v] of outline) vertex(x + s * u, y + s * v, z, c, 0.93 + 0.19 * v);
    for (let j = 0; j < outline.length; j++) tri(core, core + 1 + j, core + 1 + ((j + 1) % outline.length));
  }
  const blaze = [
    [0, -0.9],
    [0.48, -0.74],
    [0.74, -0.28],
    [0.7, 0.14],
    [0.44, 0.56],
    [0.4, 0.11],
    [0.21, 0.35],
    [0.07, 0.82],
    [-0.24, 1.05],
    [-0.18, 0.6],
    [-0.47, 0.11],
    [-0.53, 0.35],
    [-0.75, -0.16],
    [-0.61, -0.56],
    [-0.38, -0.81],
  ];
  function crest(x, y, z, r, kind) {
    const base = kind === "herb" ? teal : kind === "steam" ? 0x288992 : garnet;
    disc(x, y, z, r, coal, 0.14);
    disc(x, y, z + 0.023, r * 0.92, brass);
    disc(x, y, z + 0.042, r * 0.81, base);
    if (kind === "fire") {
      inlay(x, y, z + 0.065, r * 0.729, flame, blaze, [0, -0.29]);
      inlay(x, y - r * 0.197, z + 0.148 * r + 0.071, r * 0.45, gold, blaze, [0, -0.29]);
      inlay(x, y - r * 0.366, z + 0.239 * r + 0.071, r * 0.21, ivory, [
        [0, -1],
        [0.68, -0.33],
        [0.1, 1],
        [-0.63, -0.3],
      ]);
    } else if (kind === "herb") {
      for (const k of sides) {
        const Y = y + k * r * 0.08;
        pipe(
          [
            [x, y - 0.59 * r, z + 0.066],
            [x, Y - r * 0.15, z + 0.076],
            [x + k * r * 0.48, Y + r * 0.41, z + 0.076],
          ],
          0.04 * r,
          butter,
        );
        inlay(x + k * r * 0.316, Y + r * 0.139, z + 0.086, r, mint, [
          [-0.316 * k, -0.32],
          [0.014, -0.17],
          [0.2, 0.04],
          [0.254 * k, 0.399],
          [-0.16, 0.122],
          [-0.23, -0.1],
        ]);
      }
    } else {
      arc(x, y - 0.26 * r, z + 0.068, 0.56 * r, 0.26 * r, PI, PI, 0.068 * r, ivory, true);
      for (const k of [-1, 0, 1])
        pipe(
          Array.from({ length: 8 }, (_, i) => [
            x + r * (0.306 * k + 0.048 * sin(i * 0.87)),
            y + r * (i * 0.092 - 0.17),
            z + 0.074,
          ]),
          r * 0.05,
          cloud,
        );
    }
  }
  // Wooden infill, shoji bays and recessed paired doors share the same
  // sill level. Keep the centre of the shop warp open for the rival.
  function windowBay(x, y, z, w, h, tint, trim) {
    board(x, y, z, w + 0.12, h + 0.1, 0.134, trim);
    board(x, y, z + 0.073, w, h, 0.068, ink);
    board(x, y, z + 0.108, w - 0.081, h - 0.09, 0.049, tint);
    board(x, y + h * 0.251, z + 0.14, w - 0.084, h * 0.39, 0.027, mix(tint, slate, 0.6));
    for (const s of sides) board(x + s * w * 0.16, y, z + 0.168, 0.036, h, 0.05, ivory);
    board(x, y + h * 0.048, z + 0.162, w, 0.05, 0.05, butter);
    board(x, y - h * 0.54, z + 0.079, w + 0.19, 0.095, 0.3, pine);
    board(x, y + h * 0.556, z + 0.061, w + 0.18, 0.115, 0.253, trim);
  }
  function threshold(x, warpZ, c, trim, w = 1.07) {
    const z = warpZ - 0.481;
    board(x, 0.022, warpZ + 0.037, w + 0.37, 0.082, 1.073, 0xb2795c);
    for (let i = 0; i < 6; i++)
      board(x, 0.084, warpZ - 0.344 + i * 0.158, w + 0.245, 0.064, 0.15, i % 2 ? pine : 0xf4ce93);
    board(x, 1.035, z, w + 0.19, 2.04, 0.175, trim);
    board(x, 0.988, z + 0.085, w, 1.852, 0.117, ink);
    for (const k of sides) {
      const u = x + k * w * 0.238;
      board(u, 1.009, z + 0.135, w * 0.448, 1.738, 0.073, c);
      board(u, 1.387, z + 0.181, w * 0.366, 0.731, 0.035, slate);
      board(u, 1.383, z + 0.207, w * 0.318, 0.619, 0.034, butter);
      board(u, 1.552, z + 0.234, w * 0.316, 0.267, 0.038, ivory);
      board(u, 1.419, z + 0.253, 0.045, 0.674, 0.046, trim);
      board(u, 0.514, z + 0.175, w * 0.32, 0.464, 0.039, mix(c, ink, 0.31));
      inlay(u, 0.524, z + 0.218, 0.096, brass, [
        [0, -1],
        [0.85, 0],
        [0, 1],
        [-0.85, 0],
      ]);
      rod([x + k * 0.088, 0.761, z + 0.237], [x + k * 0.088, 1.066, z + 0.237], 0.028, gold);
    }
    board(x, 1.976, z + 0.11, w + 0.33, 0.158, 0.331, trim);
    board(x, 1.929, z + 0.29, w + 0.203, 0.046, 0.041, brass);
  }
  function boxGarden(x, y, z, w, c) {
    board(x, y, z, w, 0.208, 0.347, bark);
    board(x, y + 0.089, z, w + 0.053, 0.081, 0.399, cedar);
    for (let k = 0; k < 8; k++) {
      const u = x + (w * (k - 3.5)) / 8,
        v = z + range(-0.09, 0.081);
      leaves(u, y + 0.106, v, range(0.13, 0.22), 7);
      const r = range(0.045, 0.08);
      stone(u, y + 0.26, v + 0.063, r, r * 0.83, r, k % 3 ? c : ivory, false, 6);
    }
  }

  // Barrel ends are a series of fluted courses. Each glazed pan has a
  // separate rolled lip, a light crown and a dark rebate beneath the next.
  function tileRoof(x, y, z, w, front, back, rise, curl, colors, trim) {
    const cols = Math.round(w / 0.246),
      eave = w * 0.5;
    const point = (u, t, side, dy = 0) => [
      x + u * (eave - 0.16 * rise * (1 - t)),
      y + rise * (1 - t) ** 1.52 + curl * u ** 4 * (0.43 + 0.57 * t * t) + dy,
      z + side * t * (side > 0 ? front : back),
    ];
    for (const side of sides) {
      const rows = Math.ceil((side > 0 ? front : back) / 0.238);
      for (let i = 0; i < cols; i++) {
        const u = (j) => ((i + j) * 2) / cols - 1;
        for (let j = 0; j < rows; j++) {
          const tint = pick(colors);
          const start = cell.p.length / 3;
          for (const [v, dy, k] of [
            [0, 0, 0.69],
            [1, 0.031, 1],
            [1, -0.029, 0.55],
          ]) {
            for (const [l, h] of [
              [0, 0],
              [0.5, 0.023],
              [1, 0],
            ])
              vertex(...point(u(l), (j + v) / rows, side, dy + h), tint, k + (0.09 * h) / 0.023);
          }
          for (let k = 0; k < 2; k++)
            for (let l = 0; l < 2; l++) {
              const b = start + 3 * k + l;
              if (side === 1) quad(b, b + 3, b + 4, b + 1);
              else quad(b, b + 1, b + 4, b + 3);
            }
        }
        const rib = Array.from({ length: rows + 1 }, (_, j) => point(u(0), j / rows, side, 0.024));
        pipe(rib, 0.031, colors[1], 5);
      }
      for (const k of sides) {
        const rail = [];
        for (let i = 0; i <= rows; i++) {
          const p = point(k, i / rows, side);
          rail.push(p);
          const b = vertex(...p, trim);
          vertex(p[0], y - 0.19, p[2], bark, 0.52);
          if (i) {
            if (k === side) quad(b - 2, b, b + 1, b - 1);
            else quad(b - 2, b - 1, b + 1, b);
          }
        }
        pipe(rail, 0.069, trim, 8);
        pipe(
          rail.map(([a, b, d]) => [a, b + 0.056, d]),
          0.027,
          brass,
        );
      }
      const fascia = Array.from({ length: cols + 1 }, (_, i) => point((i * 2) / cols - 1, 1, side, -0.062));
      pipe(fascia, 0.101, coal, 8);
      pipe(
        fascia.map(([a, b, d]) => [a, b - 0.018, d + 0.086 * side]),
        0.042,
        trim,
      );
      for (let i = 0; i < cols; i++) {
        const [a, b, d] = point(((i + 0.5) * 2) / cols - 1, 1, side);
        rod(
          [a, b - 0.031, d - 0.108 * side],
          [a, b - 0.031, d + 0.048 * side],
          0.074,
          colors[i % colors.length],
          8,
        );
      }
    }
    const ridge = Array.from({ length: cols + 1 }, (_, i) => point((i * 2) / cols - 1, 0, 1, 0.05));
    pipe(ridge, 0.129, trim, 10);
    for (let j = 0; j < cols; j += 2) rod(ridge[j], ridge[min(j + 1, cols)], 0.141, colors[0], 10);
    for (const k of sides) {
      const [a, b, d] = point(k, 0, 1, 0.054);
      turn(
        a,
        b,
        d,
        brass,
        [
          [-0.141, 0.091],
          [0.097, 0.115],
          [0.19, 0.059],
          [0.227, 0.012],
        ],
        10,
      );
    }
  }

  function gym() {
    at(4.5, 13.52);
    // Set the rear beam in from the lot edge. The camera looks across
    // this slope from the passable row of roof metatiles at z=11.
    board(4.5, 0.181, 12.968, 5.83, 0.406, 2.77, 0x68414a, 0.081);
    board(4.5, 1.16, 13.261, 5.68, 1.97, 2.09, 0xf5cc87, 0.082);
    board(4.5, 0.516, 13.16, 5.76, 0.38, 2.33, slate, 0.06);
    board(4.5, 1.974, 13.295, 5.79, 0.236, 2.14, bark, 0.067);
    for (let i = 0; i < 15; i++) {
      const x = 1.84 + i * 0.38;
      board(x, 0.249, 14.35, 0.364, i % 2 ? 0.439 : 0.394, 0.189, pick([0xaa6850, 0x9a6053, 0xb37855]));
      board(x, 1.981, 14.45, 0.126, 0.179, 0.46, cedar);
    }
    for (const x of [1.84, 3.61, 6.34, 7.19]) {
      board(x, 1.16, 14.34, 0.18, 1.98, 0.227, chestnut);
      board(x, 1.818, 14.44, 0.28, 0.16, 0.29, brass);
    }
    windowBay(2.72, 1.193, 14.373, 1.38, 0.99, glass, bark);
    windowBay(6.773, 1.19, 14.37, 0.642, 0.98, glass, bark);
    for (const x of [2.01, 2.81, 3.51, 6.97]) {
      leaves(x, 0.083, 14.54, 0.37, 14, true);
      stone(x, 0, 14.407, 0.27, 0.271, 0.211, 0x745354);
    }
    // The main roof rises beyond a shallow terrace along the back.
    board(4.5, 0.846, 12.08, 5.64, 0.949, 0.59, chestnut);
    for (let i = 0; i < 17; i++) board(1.88 + i * 0.326, 0.91, 11.985, 0.121, 1.04, 0.33, cedar);
    tileRoof(
      4.5,
      2.164,
      13.336,
      6.011,
      1.363,
      1.132,
      1.133,
      0.263,
      [0xd66029, 0xf9a435, 0xe78024, 0xf09326, 0xf69e31],
      garnet,
    );
    // Two narrow flues with copper cowls and flame-shaped tips.
    for (const x of [2.22, 6.98]) {
      turn(x, 3.21, 13.31, slate, [
        [-0.32, 0.253],
        [0.231, 0.246],
        [0.303, 0.191],
        [0.42, 0.19],
      ]);
      turn(x, 3.62, 13.31, brass, [
        [-0.07, 0.25],
        [0, 0.29],
        [0.145, 0.104],
        [0.16, 0.043],
      ]);
      pipe(
        [
          [x, 3.76, 13.31],
          [x - 0.037, 3.87, 13.31],
          [x + 0.06, 4.04, 13.31],
        ],
        [0.064, 0.091, 0.009],
        flame,
        8,
      );
    }
    at(5, 15);
    board(5, 1.217, 14.319, 2.474, 2.435, 0.366, slate, 0.062);
    threshold(5, 15, 0xae3732, coal, 1.227);
    for (const k of sides) {
      const x = 5 + k * 0.966;
      board(x, 1.089, 14.756, 0.506, 2.184, 0.77, teal, 0.054);
      turn(
        x,
        0,
        15.223,
        chestnut,
        [
          [0, 0.22],
          [0.34, 0.217],
          [0.44, 0.168],
          [1.84, 0.168],
          [2.08, 0.239],
        ],
        12,
      );
      for (const h of [0.284, 0.474, 1.761, 1.881, 2.056])
        turn(
          x,
          h,
          15.223,
          brass,
          [
            [-0.046, 0.197],
            [0, 0.224],
            [0.046, 0.208],
          ],
          12,
        );
      turn(
        x,
        0,
        15.223,
        ink,
        [
          [-0.03, 0.26],
          [0.16, 0.26],
          [0.254, 0.229],
        ],
        8,
      );
      turn(
        x,
        2.029,
        15.223,
        red,
        [
          [0, 0.25],
          [0.11, 0.298],
          [0.194, 0.34],
        ],
        8,
      );
      rod([x, 2.041, 15.28], [x + k * 0.351, 2.06, 15.291], 0.075, bark);
      rod([x + k * 0.331, 2.07, 15.293], [x + k * 0.331, 1.61, 15.302], 0.029, brass);
      lantern(x + k * 0.331, 1.422, 15.31, 0.814);
    }
    // Swept secondary gable with a cutout silhouette against the gold pans.
    board(5, 2.301, 14.798, 2.884, 0.515, 1.043, garnet, 0.076);
    for (const k of sides) {
      const nodes = [];
      for (let i = 0; i <= 12; i++) {
        const t = i / 12;
        const x = 5 + k * t * 1.706,
          y = 2.591 + 0.909 * (1 - t) ** 1.63 + 0.204 * t ** 5;
        const b = vertex(x, y, 15.396, red);
        vertex(x, y - 0.149, 15.396, garnet, 0.63);
        vertex(x, 2.431, 15.396, garnet, 0.92);
        vertex(x, y, 14.272, red, 0.79);
        if (i) {
          if (k === 1) {
            quad(b - 4, b - 3, b + 1, b);
            quad(b - 3, b - 2, b + 2, b + 1);
            quad(b - 4, b, b + 3, b - 1);
          } else {
            quad(b - 4, b, b + 1, b - 3);
            quad(b - 3, b + 1, b + 2, b - 2);
            quad(b - 4, b - 1, b + 3, b);
          }
        }
        nodes.push([x, y, 15.4]);
      }
      for (let i = 0; i < nodes.length; i += 2) {
        const [x, y] = nodes[i];
        rod([x, y, 14.293], [x, y, 15.42], 0.049, chestnut);
      }
      pipe(nodes, 0.099, coal, 8);
      pipe(
        nodes.map(([x, y, z]) => [x, y + 0.01, z + 0.087]),
        0.046,
        brass,
        7,
      );
    }
    board(5, 2.391, 15.351, 2.257, 0.716, 0.239, brass, 0.065);
    board(5, 2.391, 15.493, 2.128, 0.608, 0.12, ink, 0.043);
    label("GYM", 5, 2.391, 15.574, 0.389, ivory);
    for (const x of [4.135, 5.865]) disc(x, 2.393, 15.592, 0.074, gold);
    crest(5, 3.263, 15.532, 0.584, "fire");
    // A worn radial sun at the end of the approach, below the live actors.
    at(5, 16, 1);
    for (let i = 0; i < 14; i++) {
      const a = (tau * i) / 14;
      arc(5, 0.019, 16.226, 0.685, 0.467, a, 0.397, 0.067, i % 2 ? 0xda8350 : 0xffdf98);
    }
  }
  gym();

  function cottage(x, herb) {
    const u = x + 0.5,
      z = 15;
    at(u, z - 1);
    // Cut a doorway through the plinth too. During the post-Gym scene
    // event 8 actually stands on the Herb Shop warp before stepping out.
    const plaster = herb ? 0xffdfab : 0xf3b671;
    board(u, 0.19, 13.649, 3.821, 0.42, 1.676, 0x8f594a, 0.082);
    board(u, 1.099, 13.731, 3.729, 1.871, 1.442, plaster, 0.067);
    for (const [a, w] of [
      [x - 1.034, 0.656],
      [x + 1.519, 1.684],
    ]) {
      board(a, 0.19, 14.85, w, 0.42, 0.897, 0x8f594a, 0.061);
      board(a, 1.099, 14.832, w, 1.871, 0.792, plaster, 0.039);
      for (const h of [0.49, 1.87]) board(a, h, 14.852, w + 0.022, 0.146, 0.852, bark);
    }
    for (const dx of [-1.767, -1.321, 0.234, 1.737]) {
      board(u + dx, 1.025, 15.246, 0.133, 1.962, 0.133, chestnut);
      board(u + dx, 0.312, 15.253, 0.168, 0.241, 0.199, coal);
    }
    for (const s of sides) {
      board(u + s * 1.861, 1.059, 14.141, 0.087, 1.881, 0.163, bark);
      board(u + s * 1.861, 1.059, 13.127, 0.091, 1.881, 0.163, bark);
    }
    // Low stone water table on the back of each house.
    for (let i = 0; i < 9; i++) {
      const p = u - 1.676 + i * 0.42;
      stone(p, 0.012, 12.989, 0.293, 0.4, 0.327, 0x897969, i % 4 === 0);
      if (i % 3 === 1) leaves(p, 0.21, 12.868, 0.258);
    }
    threshold(x, z, herb ? jade : 0xc43833, bark, 0.983);
    windowBay(u + 0.953, 1.213, 15.278, 1.012, 0.906, herb ? glass : sky, bark);
    boxGarden(u + 0.96, 0.496, 15.424, 1.129, herb ? 0xbfa1f8 : 0xff8768);
    tileRoof(
      u,
      2.21,
      14.272,
      3.966,
      1.073,
      1.109,
      0.944,
      0.132,
      herb
        ? [0x9c313c, 0xec6040, 0xdb4234, 0xc74330, 0xd55239]
        : [0xae3834, 0xff8552, 0xe65334, 0xd24c32, 0xec6839],
      bark,
    );
    const chimney = herb ? x + 1.62 : x - 0.644;
    turn(
      chimney,
      2.69,
      14.022,
      0xad5243,
      [
        [-0.39, 0.224],
        [0.436, 0.184],
        [0.52, 0.216],
        [0.594, 0.237],
      ],
      8,
    );
    turn(
      chimney,
      3.26,
      14.022,
      coal,
      [
        [0, 0.248],
        [0.079, 0.247],
        [0.103, 0.176],
      ],
      8,
    );
    if (herb) {
      // A scalloped linen shade, notched leaf seal and bunches of herbs.
      for (let j = 0; j < 10; j++) {
        const a = x + (j - 4.5) * 0.187;
        const c = j % 2 ? jade : 0xa0da93;
        const b = vertex(a - 0.094, 2.529, 15.125, c, 0.66);
        vertex(a - 0.094, 2.22, 15.602, c, 1.12);
        vertex(a + 0.094, 2.22, 15.602, c, 1.12);
        vertex(a + 0.094, 2.529, 15.125, c, 0.66);
        quad(b, b + 1, b + 2, b + 3);
        const end = vertex(a, 2.227, 15.602, c);
        for (let k = 0; k <= 8; k++) {
          const t = (PI * k) / 8;
          const p = vertex(a - 0.094 * cos(t), 2.219 - 0.135 * sin(t), 15.604, c, 0.79);
          if (k) tri(end, p - 1, p);
        }
      }
      crest(x, 2.609, 15.482, 0.393, "herb");
      for (let j = 0; j < 3; j++) {
        const a = 13.109 + j * 0.252;
        rod([a, 2.029, 15.514], [a, 1.854, 15.513], 0.016, reed);
        for (let k = 0; k < 4; k++) {
          const tip = [a + range(-0.092, 0.092), range(1.51, 1.654), 15.53 + range(-0.06, 0.056)];
          rod([a, 1.875, 15.525], tip, [0.018, 0.052], pick(greens));
        }
      }
    } else {
      rod([x - 0.766, 2.024, 15.468], [x - 0.766, 1.607, 15.468], 0.025, coal);
      lantern(x - 0.766, 1.476, 15.493, 0.744);
      for (let j = 0; j < 4; j++) {
        const a = x + (j - 1.5) * 0.299;
        board(a, 1.927, 15.218, 0.287, 0.367, 0.056, j % 2 ? garnet : 0xcc3839);
        inlay(a, 1.915, 15.263, 0.083, butter, [
          [0, -1],
          [0.86, 0],
          [0, 1],
          [-0.86, 0],
        ]);
      }
    }
  }
  cottage(12, true);
  cottage(16, false);

  // The services share a curved enamel roof. The slightly raised centre
  // bay, round skylight and split vermilion canopy mark the bath house.
  function service(x, z, clinic) {
    const u = x + 0.5,
      mid = z - 1.13;
    const trim = clinic ? garnet : 0x1b5781;
    const glaze = clinic ? 0xe63834 : 0x258fc6;
    const light = clinic ? 0xff6542 : 0x38b5e0;
    at(u, mid);
    board(u, 0.18, z - 1.51, 3.898, 0.391, 1.946, trim, 0.079);
    board(u, 1.083, z - 1.51, 3.781, 1.89, 1.906, ivory, 0.073);
    board(u, 0.41, z - 1.51, 3.837, 0.224, 1.979, trim);
    for (const [a, w] of [
      [x - 1.02, 0.759],
      [x + 1.514, 1.759],
    ]) {
      board(a, 0.18, z - 0.206, w + 0.051, 0.391, 0.866, trim, 0.043);
      board(a, 1.083, z - 0.206, w, 1.89, 0.809, ivory, 0.038);
      board(a, 0.41, z - 0.206, w + 0.036, 0.224, 0.905, trim);
    }
    board(u, 1.966, mid, 3.933, 0.229, 2.787, slate, 0.081);
    for (const s of sides) {
      board(u + s * 1.794, 1.184, z + 0.19, 0.149, 1.525, 0.166, glaze);
      for (let i = 0; i < 3; i++) {
        const a = u + s * 1.895,
          b = mid + (i - 1) * 0.806;
        board(a, 1.181, b, 0.084, 1.034, 0.656, slate);
        board(a + s * 0.042, 1.178, b, 0.055, 0.896, 0.521, glass);
        board(a + s * 0.068, 1.223, b, 0.052, 0.062, 0.575, ivory);
      }
    }
    threshold(x, z, slate, trim);
    windowBay(x - 0.998, 1.167, z + 0.223, 0.549, 1.051, glass, slate);
    for (const dx of [0.94, 1.675]) windowBay(x + dx, 1.126, z + 0.213, 0.564, 0.936, glass, slate);
    boxGarden(x + 1.32, 0.486, z + 0.36, 1.58, clinic ? blush : gold);
    // The two sign metatiles on each facade form a single enamel plaque.
    board(x + 1.345, 1.63, z + 0.463, 1.677, 0.61, 0.145, trim, 0.067);
    board(x + 1.345, 1.63, z + 0.546, 1.552, 0.493, 0.093, ivory, 0.041);
    const word = clinic ? "AID" : "SHOP";
    label(word, x + 1.345, 1.637, z + 0.614, clinic ? 0.319 : 0.264, trim);
    for (let j = 0; j < 11; j++) {
      const a = x + 0.526 + j * 0.164;
      board(a, 1.971, z + 0.429, 0.165, 0.132, 0.611, j % 2 ? ivory : glaze);
    }
    board(x, 2.036, z + 0.037, 1.432, 0.219, 0.743, trim, 0.069);
    board(x, 2.139, z + 0.101, 1.493, 0.147, 0.779, glaze, 0.059);

    const lift = (a) => (clinic ? 0.412 * exp(-1.86 * (a + 0.47) ** 2) : 0.106 * (1 - (a / 2) ** 2));
    const shell = (a, t) => [u + a, 2.074 + lift(a) * sin(t) + 0.791 * sin(t), mid + 1.564 * cos(t)];
    for (let j = 0; j < 17; j++) {
      const a = -2.015 + (j * 4.03) / 17,
        b = a + 4.03 / 17;
      const rib = [];
      for (let i = 0; i <= 16; i++) {
        const t = (PI * i) / 16;
        const l = shell(a, t),
          r = shell(b, t);
        const tint = j % 3 ? glaze : mix(glaze, light, 0.38);
        const q = vertex(...l, tint, 0.88 + 0.12 * sin(t));
        vertex(...r, tint, 0.98 + 0.11 * sin(t));
        if (i) quad(q - 2, q - 1, q + 1, q);
        rib.push(l);
      }
      if (j) pipe(rib, 0.029, light, 6);
    }
    for (const s of sides) {
      const edge = [];
      for (let i = 0; i <= 16; i++) {
        const p = shell(s * 2.016, (i * PI) / 16);
        const b = vertex(...p, trim, 1);
        vertex(p[0], 1.943, p[2], trim, 0.72);
        if (i) {
          if (s === 1) quad(b - 2, b - 1, b + 1, b);
          else quad(b - 2, b, b + 1, b - 1);
        }
        edge.push(p);
      }
      pipe(edge, 0.067, ivory, 8);
      pipe(
        edge.map(([a, b, c]) => [a + s * 0.054, b - 0.03, c]),
        0.048,
        glaze,
        7,
      );
    }
    for (const k of sides) {
      const v = mid + k * 1.544;
      board(u, 2.117, v, 4.052, 0.213, 0.146, trim, 0.062);
      board(u, 2.207, v + 0.049 * k, 4.037, 0.063, 0.121, ivory);
    }
    disc(x, 2.636, z + 0.537, 0.487, trim, 0.15);
    disc(x, 2.636, z + 0.566, 0.444, brass);
    disc(x, 2.636, z + 0.59, 0.393, ivory);
    serviceIcon(x, 2.636, z + 0.609, 0.33, clinic);
    if (clinic) {
      turn(
        x,
        3.211,
        mid,
        trim,
        [
          [-0.25, 0.6],
          [0.057, 0.546],
          [0.132, 0.48],
        ],
        24,
      );
      turn(
        x,
        3.326,
        mid,
        ivory,
        [
          [0, 0.475],
          [0.058, 0.459],
          [0.074, 0.43],
        ],
        24,
      );
      turn(
        x,
        3.394,
        mid,
        glass,
        [
          [0, 0.403],
          [0.057, 0.348],
          [0.096, 0.221],
        ],
        24,
      );
      for (const k of sides) {
        const a = x + k * 1.16;
        turn(
          a,
          2.839,
          mid,
          trim,
          [
            [-0.203, 0.194],
            [0.153, 0.19],
            [0.203, 0.162],
          ],
          12,
        );
        turn(
          a,
          3,
          mid,
          light,
          [
            [0, 0.23],
            [0.085, 0.199],
            [0.159, 0.049],
          ],
          12,
        );
      }
    } else {
      board(u, 2.961, mid, 1.983, 0.19, 0.893, trim, 0.076);
      for (let j = 0; j < 7; j++)
        board(u + (j - 3) * 0.262, 3.064, mid, 0.227, 0.099, 0.744, j % 2 ? glass : sky, 0.031);
    }
  }
  service(9, 6, true);
  service(15, 5, false);

  // Three freestanding carved signs. Place them at the exact interaction
  // points, with no extra boards at the bath or across the rival's path.
  function marker(x, z, kind) {
    at(x, z);
    const gym = kind === "fire";
    const h = gym ? 1.13 : kind === "steam" ? 0.706 : 0.836;
    for (const s of sides) {
      const u = x + s * 0.326;
      turn(u, 0, z, bark, [
        [0, 0.067],
        [h + 0.204, 0.067],
        [h + 0.283, 0.09],
      ]);
      stone(u, 0, z, 0.143, 0.174, 0.151, 0x7e6554);
    }
    board(x, h, z, 0.937, 0.725, 0.156, bark, 0.061);
    board(x, h, z + 0.081, 0.856, 0.653, 0.072, butter);
    crest(x, h, z + 0.147, 0.3, kind);
    for (const s of sides) {
      const end = [x + s * 0.56, h + 0.392, z + 0.183];
      rod([x, h + 0.534, z + 0.183], end, 0.062, kind === "herb" ? teal : garnet, 8);
      rod(end, [end[0], end[1], z - 0.161], 0.068, cedar);
    }
    board(x, h + 0.402, z, 1.014, 0.116, 0.354, chestnut);
    leaves(x - 0.25, 0.056, z + 0.021, 0.224);
    leaves(x + 0.24, 0.046, z + 0.012, 0.163, 8, true);
  }
  marker(13, 8.096, "steam");
  marker(7, 15, "fire");
  marker(14, 16, "herb");

  // A lean-to joins the low return threshold to the back wall of the
  // Center. Its roof stops south of the sightline from the landing.
  at(9.5, 3);
  board(9.51, 0.37, 3.168, 3.68, 0.76, 1.286, 0x975640, 0.08);
  for (let i = 0; i < 17; i++) {
    const x = 7.772 + i * 0.216;
    board(x, 0.778, 3.179, 0.208, 0.093, 1.279, i % 2 ? cedar : pine);
  }
  for (const x of [7.82, 8.477, 9.532, 11.26]) {
    turn(x, 0.626, 2.777, bark, [
      [0, 0.086],
      [0.46, 0.086],
      [0.495, 0.123],
    ]);
    turn(x, 1.122, 2.777, brass, [
      [0, 0.127],
      [0.074, 0.109],
      [0.12, 0.026],
    ]);
  }
  for (const [a, b] of [
    [7.755, 8.48],
    [9.55, 11.334],
  ]) {
    rod([a, 1.046, 2.78], [b, 1.046, 2.78], 0.059, bark);
    for (let x = a + 0.086; x < b; x += 0.178) rod([x, 0.82, 2.78], [x, 1.041, 2.78], 0.042, reed);
  }
  for (const [x, z, w] of [
    [3.97, 1.081, 0.48],
    [9.993, 1.093, 0.514],
    [10.36, 1.934, 0.714],
    [11.43, 2, 0.778],
    [12.38, 2.493, 0.911],
    [13.336, 2.602, 0.871],
    [18.224, 2.72, 0.821],
  ]) {
    at(x, z);
    stone(x, 0, z, w, 0.834, 0.861, 0x916052, true);
    leaves(x, 0.655, z, 0.586, 17);
  }
  at(15.5, 2);
  for (let j = 0; j < 9; j++) {
    const x = 13.79 + j * 0.44;
    stone(x, 0, 2.121, 0.344, 0.43, 0.5, 0xae7354, true);
    leaves(x, 0.28, 2.32, 0.478, 12);
  }

  // Japanese maple trained over the western rocks. Its canopy is broken
  // into sprays of red and apricot on a visible forked trunk.
  at(1.5, 5);
  const fork = [1.31, 1.13, 5.224];
  pipe(
    [[1.19, 0, 5.64], [1.14, 0.56, 5.479], fork, [1.184, 1.61, 5.091], [1.67, 2.307, 4.89]],
    [0.216, 0.168, 0.133, 0.092, 0.051],
    bark,
    8,
  );
  for (const [x, y, z, r] of [
    [0.54, 2.15, 5.326, 0.757],
    [1.222, 2.49, 5.189, 0.854],
    [1.802, 2.31, 4.827, 0.736],
    [2.072, 1.979, 5.555, 0.53],
    [1.513, 1.859, 5.923, 0.63],
  ]) {
    pipe([fork, [(x + 1.2) * 0.5, y - 0.431, z + 0.1], [x, y, z]], [0.078, 0.06, 0.024], bark);
    for (let j = 0; j < 10; j++) {
      const a = j * 2.4,
        t = sqrt(j / 10),
        dx = x + r * t * cos(a),
        dz = z + r * t * sin(a);
      const h = y + r * (0.26 - 0.47 * t + range(-0.09, 0.09)),
        b = r * range(0.27, 0.5);
      stone(dx, h - 0.123, dz, b, 0.22, b * 0.83, pick([0xad3432, 0xf04c21, 0xdb3526]), false, 7);
      leaves(dx, h, dz, b * 1.17, 12, true);
    }
  }
  // Glints collect in broken curves around the darker mineral line.
  at(4, 4, 1);
  for (let j = 0; j < 28; j++) {
    const x = range(2.827, 6.193),
      z = range(2.61, 5.42),
      w = range(0.092, 0.29);
    for (let k = 0; k < 3; k++) {
      const a = x + range(-0.122, 0.122),
        b = z + 0.064 * k;
      arc(
        a,
        0.109 + 0.003 * k,
        b,
        w * (1 - k * 0.18),
        0.037,
        range(0, 1.4),
        range(1.28, 3.26),
        range(0.009, 0.019),
        k === 1 ? 0xbbffff : 0x71e1d3,
      );
    }
  }
  // Ferns, azaleas and little parcels of gravel bind the foundations and
  // banks to the meadow. Leave the twin's full north/south path unobstructed.
  function azalea(x, z, r, c) {
    at(x, z);
    stone(x, 0, z, r, 0.58 * r, r * 0.8, 0x417233);
    for (let j = 0; j < 11; j++) {
      const t = sqrt(j / 11),
        a = j * 2.4;
      const u = x + r * t * cos(a),
        v = z + 0.8 * r * t * sin(a),
        y = r * (0.68 - 0.41 * t);
      leaves(u, y * 0.71, v, r * 0.467, 7);
      const size = r * range(0.078, 0.162);
      if (j % 3 !== 1)
        stone(u, y + 0.176 * r, v, size, size * 0.94, size, j % 3 ? c : mix(c, ivory, 0.34), false, 6);
    }
  }
  for (const [x, z, r, c] of [
    [2.125, 2.465, 0.446, blush],
    [3.264, 1.857, 0.556, red],
    [4.02, 1.78, 0.444, blush],
    [6.93, 5.88, 0.457, blush],
    [1.67, 6.508, 0.431, red],
    [1.327, 8.786, 0.427, flame],
    [1.558, 10.472, 0.487, red],
    [3.965, 11.826, 0.368, flame],
    [6.581, 11.696, 0.367, gold],
    [7.328, 13.73, 0.391, flame],
    [10.992, 13.769, 0.333, blush],
    [11.381, 15.113, 0.273, blush],
    [14.16, 15.348, 0.28, ivory],
    [12.049, 6.161, 0.44, red],
    [13.07, 6.162, 0.425, blush],
    [18.415, 5.852, 0.423, blush],
    [19.105, 5.912, 0.395, red],
    [18.925, 14.796, 0.38, blush],
    [18.373, 17.392, 0.54, red],
    [17.283, 19.095, 0.481, flame],
    [12.124, 19.134, 0.542, red],
    [4.521, 19.016, 0.515, blush],
    [2.373, 17.044, 0.509, red],
  ])
    azalea(x, z, r, c);
  // Clinging vines follow the cliff seams in irregular hanging clusters.
  for (const [x, y, z] of [
    [1.149, 1.832, 2.21],
    [1.025, 1.653, 7.59],
    [1.03, 1.695, 10.05],
    [1.083, 1.745, 15.62],
    [3.021, 1.902, 1.165],
    [5.071, 1.965, 0.179],
    [7.714, 1.751, 0.255],
    [10.47, 1.745, 0.487],
    [14.689, 1.632, 1.162],
    [17.866, 1.873, 1.158],
  ]) {
    at(x, z);
    for (let k = 0; k < 3; k++) {
      const n = k === 1 ? 8 : 5;
      for (let i = 0; i < n; i++) {
        const t = 0.212 * (k - 1) + 0.044 * sin(3 * i);
        leaves(x + (x < 2 ? 0.037 * i : t), y - 0.14 * i, z + (x < 2 ? t : 0.044 * i), 0.304 - 0.023 * i, 8);
      }
    }
  }

  const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  for (const { p, c, i, material: kind } of cells.values()) {
    if (!i.length) continue;
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
    g.setIndex(i);
    g.computeVertexNormals();
    const mesh = new T.Mesh(g, material);
    mesh.name = ["Lavaridge • village", "Lavaridge • mineral ground", "Lavaridge • steam"][kind];
    mesh.userData.fieldMaterial = kind;
    root.add(mesh);
  }
}
