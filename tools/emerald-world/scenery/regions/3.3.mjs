// Dewford • the tide hall. The gym's light lives in its paper lanterns.
// Their pools are painted into the boards, coping and raked sand together.
export const name = "Dewford Town Gym";
export const indoor = true;
export const actors = { 1: 2, 2: 3, 3: 1, 4: 7, 5: 8, 6: 3, 7: 1, 8: 2 };

export default function dewford({ T, root, map, random }) {
  const { PI, sin, cos, floor, min, max, abs, round, sqrt, hypot, exp } = Math;
  const tau = PI * 2,
    sides = [-1, 1],
    up = [0, 1, 0],
    south = [0, 0, 1];
  const range = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  const choose = (a) => a[floor(random() * a.length)];
  const clamp = (a) => min(1, max(0, a));
  const { width, height, solid, warps } = map;
  const gate = (warps[0].x + warps[1].x) / 2,
    exit = warps[0].z;
  const ink = 0x172039,
    slate = 0x36445b,
    ash = 0x72828c;
  const tea = 0x462437,
    cedar = 0x843b2f,
    lacquer = 0xc94b2a,
    poppy = 0xf16b33;
  const bronze = 0xad5a2f,
    gold = 0xf9af45,
    straw = 0xffdb85,
    pearl = 0xfff2c4;
  const sea = 0x134155,
    jade = 0x168481,
    surf = 0x5acdb1,
    foam = 0xc4f3d9;
  const pigments = new Map();
  function color(c) {
    if (c.isColor) return c;
    if (!pigments.has(c)) pigments.set(c, new T.Color(c));
    return pigments.get(c);
  }
  const shade = (c, k) => color(c).clone().multiplyScalar(k);
  const mix = (a, b, t) => color(a).clone().lerp(color(b), t);

  // Use the compiler's five-tile culling cells. Hard edges split normals,
  // while continuous sections (lathe work, sand, boards) share vertices.
  const bins = new Map();
  function bin(x, z) {
    const id = floor((x + 0.5) / 5) + 16 * floor((z + 0.5) / 5);
    if (!bins.has(id)) bins.set(id, { p: [], n: [], c: [], i: [] });
    return bins.get(id);
  }
  function vertex(b, p, n, c) {
    const index = b.p.length / 3;
    b.p.push(...p);
    b.n.push(...n);
    color(c).toArray(b.c, b.c.length);
    return index;
  }
  const u = new T.Vector3(),
    v = new T.Vector3();
  function face(points, tint, normal) {
    const [a, p, q] = points,
      b = bin(a[0], a[2]);
    if (!normal) {
      u.set(p[0] - a[0], p[1] - a[1], p[2] - a[2]);
      v.set(q[0] - a[0], q[1] - a[1], q[2] - a[2]);
      normal = u.cross(v).normalize().toArray();
    }
    const first = b.p.length / 3;
    points.forEach((point, i) => {
      vertex(b, point, normal, Array.isArray(tint) ? tint[i] : tint);
      if (i >= 2) b.i.push(first, first + i - 1, first + i);
    });
  }
  const flat = (x, y, z) => [x, y, z];
  const wall =
    (x, y, z, scale = 1) =>
    (a, h, b) => [x + a * scale, y - b * scale, z + h * scale];
  const rect = (x, z, w, d) => [
    [x - w / 2, z - d / 2],
    [x + w / 2, z - d / 2],
    [x + w / 2, z + d / 2],
    [x - w / 2, z + d / 2],
  ];
  function polygon(points, h, c, frame = flat) {
    const pts = points.map(([x, z]) => frame(x, h, z));
    const b = bin(pts[0][0], pts[0][2]),
      start = b.p.length / 3;
    const o = frame(0, 0, 0),
      n = new T.Vector3(...frame(0, 1, 0))
        .sub(new T.Vector3(...o))
        .normalize()
        .toArray();
    for (const p of pts) vertex(b, p, n, c);
    const tris = T.ShapeUtils.triangulateShape(
      points.map((p) => new T.Vector2(...p)),
      [],
    );
    for (const [i, j, k] of tris) b.i.push(start + i, start + k, start + j);
  }
  // A cut corner, a sloping shoulder and an inset top on the small joinery.
  function plank(x, y, z, w, h, d, c, bevel = 0.036, frame = flat) {
    const r = min(bevel, w * 0.26, d * 0.26),
      lip = min(r * 0.62, h * 0.38);
    const ring = (s, height) => {
      const a = w / 2 - s,
        b = d / 2 - s,
        cut = r - s * 0.55;
      return [
        [-a + cut, -b],
        [a - cut, -b],
        [a, -b + cut],
        [a, b - cut],
        [a - cut, b],
        [-a + cut, b],
        [-a, b - cut],
        [-a, -b + cut],
      ].map(([i, j]) => frame(x + i, height, z + j));
    };
    const base = ring(0, y - h / 2),
      edge = ring(0, y + h / 2 - lip),
      top = ring(lip, y + h / 2);
    const low = shade(c, 0.61),
      light = shade(c, 1.17);
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8;
      face([base[i], edge[i], edge[j], base[j]], [low, c, c, low]);
      face([edge[i], top[i], top[j], edge[j]], light);
    }
    face(top.reverse(), c);
  }
  // Sweep an axial profile between two points. Radius and pigment vary
  // independently along the axis, e.g. the warm belly of a paper lantern.
  function spindle(a, p, rows, count = 8, capped = true) {
    const b = bin(a[0], a[2]),
      axis = new T.Vector3(...p).sub(new T.Vector3(...a));
    const length = axis.length();
    axis.normalize();
    const right = new T.Vector3(...(abs(axis.x) > 0.9 ? south : [1, 0, 0]));
    const back = right.clone().cross(axis).normalize();
    right.crossVectors(axis, back);
    const dirs = range(count, (i) =>
      right
        .clone()
        .multiplyScalar(cos((i * tau) / count))
        .addScaledVector(back, sin((i * tau) / count)),
    );
    const rings = rows.map(([t, r]) =>
      dirs.map((dir) => [
        a[0] + (p[0] - a[0]) * t + r * dir.x,
        a[1] + (p[1] - a[1]) * t + r * dir.y,
        a[2] + (p[2] - a[2]) * t + r * dir.z,
      ]),
    );
    for (let i = 1; i < rows.length; i++) {
      const [t, r, c] = rows[i],
        [s, q] = rows[i - 1];
      const start = b.p.length / 3;
      dirs.forEach((dir, j) => {
        const n = dir
          .clone()
          .multiplyScalar((t - s) * length)
          .addScaledVector(axis, q - r)
          .normalize()
          .toArray();
        vertex(b, rings[i - 1][j], n, rows[i][3] ?? c);
        vertex(b, rings[i][j], n, c);
        const k = start + 2 * j,
          l = start + 2 * ((j + 1) % count);
        b.i.push(k, k + 1, l + 1, k, l + 1, l);
      });
    }
    if (capped) {
      face(rings[0], rows[0][2] ?? rows[1][2], axis.clone().negate().toArray());
      face(rings.at(-1).reverse(), rows.at(-1)[2], axis.toArray());
    }
  }
  const post = (x, y, z, rows, n) => spindle([x, y, z], [x, y + 1, z], rows, n);
  const rod = (a, p, r, c, n = 7, r2 = r) =>
    spindle(
      a,
      p,
      [
        [0, r],
        [1, r2, c],
      ],
      n,
    );
  function disc(frame, x, z, h, r, c, n = 28, depth = r) {
    face(
      range(n, (i) => frame(x + r * cos((tau * i) / n), h, z - depth * sin((tau * i) / n))),
      c,
    );
  }
  function arc(frame, x, z, h, r, width, c, start = 0, end = tau, n = 32) {
    const center = frame(x, h, z),
      b = bin(center[0], center[2]),
      first = b.p.length / 3;
    const o = frame(0, 0, 0),
      normal = new T.Vector3(...frame(0, 1, 0))
        .sub(new T.Vector3(...o))
        .normalize()
        .toArray();
    for (let i = 0; i <= n; i++) {
      const a = start + ((end - start) * i) / n;
      for (const d of [r - width, r]) vertex(b, frame(x + d * cos(a), h, z + d * sin(a)), normal, c);
      const j = first + i * 2;
      if (i) b.i.push(j - 2, j, j + 1, j - 2, j + 1, j - 1);
    }
  }

  const sandY = 0.29;
  // Keep lamp stems on the dry side of the kerb. Wider light around the
  // two ends of the hall gives the eye time to adapt on leaving the maze.
  const lamps = [
    [3.96, 26.18],
    [7.04, 26.18],
    [1.03, 21.74],
    [8.83, 23.13],
    [13.1, 24.65],
    [7.02, 18.34],
    [12.08, 16.38],
    [6.18, 15.76],
    [3.08, 17.34],
    [1.07, 12.32],
    [5.53, 9.76],
    [8.12, 11.91],
    [10.42, 9.36],
    [13.95, 13.29],
    [15.04, 16.9],
    [15.05, 9.52],
    [14.5, 7.19],
    [11.98, 4.02],
    [6.84, 6.53],
    [9, 2.93],
    [15.99, 2.98],
  ];
  function light(x, z) {
    let t =
      1.35 * exp(-0.135 * (x - 3.74) ** 2 - 0.212 * (z - 3.96) ** 2) +
      0.87 * exp(-0.157 * (x - gate) ** 2 - 0.149 * (z - 25) ** 2);
    for (const [a, b] of lamps) {
      const d = (a - x) ** 2 + (b - z) ** 2;
      if (d < 12) t += 0.96 * exp(-d * 0.71) + 0.25 * exp(-d * 0.28);
    }
    return min(1.25, t);
  }
  // Distance to the nearest tile of the opposite kind. The falloff goes
  // around inside corners, and the open side of the double warp has no sill.
  function distance(x, z, bed) {
    let d = 1;
    for (let j = round(z) - 1; j <= round(z) + 1; j++) {
      for (let i = round(x) - 1; i <= round(x) + 1; i++) {
        if (j > exit || solid(i, j) === bed) continue;
        d = min(d, max(0, abs(i - x) - 0.5) ** 2 + max(0, abs(j - z) - 0.5) ** 2);
      }
    }
    return sqrt(d);
  }
  function timber(x, z) {
    const edge = distance(x, z, false),
      t = light(x, z);
    // Plum heartwood in the bends, honey-coloured sapwood near the paper.
    const c = mix(0x593e56, 0xf8aa57, min(1, t ** 1.46));
    const fleck = sin(z * 9 + x) * sin(x * 5 + z * 36);
    return c.multiplyScalar(
      (0.44 + 0.56 * clamp(edge * 2.75)) * (0.89 + 0.1 * cos(x * 2 + z * 1.7) + 0.072 * fleck + 0.1 * t),
    );
  }

  // Only the exposed runs of floor get fitted boards. Stagger the scarf
  // joints and taper little lens-shaped cuts of lighter latewood along them.
  for (let z = 0; z < height; z++) {
    for (let x = 0; x < width; x++) {
      if (solid(x, z)) continue;
      const left = x - 0.5;
      while (!solid(x + 1, z)) x++;
      const right = x + 0.5;
      face(
        rect((left + right) / 2, z, right - left, 1)
          .reverse()
          .map(([a, b]) => [a, -0.009, b]),
        0x3d2331,
      );
      for (let row = 0; row < 4; row++) {
        const lo = z - 0.5 + row * 0.25 + 0.004,
          hi = lo + 0.242;
        let a = left;
        while (a < right) {
          const stop = a + 1.7 + random() * 2.25 - (a === left ? 1.27 : 0);
          const end = stop > right - 0.31 ? right : stop;
          const b = bin((a + end) * 0.5, z),
            k = b.p.length / 3;
          const value = 0.81 + random() * 0.32,
            count = Math.ceil((end - a) * 3);
          for (let i = 0; i <= count; i++) {
            const u = a + 0.004 + ((end - a - 0.008) * i) / count;
            for (const v of [lo, hi])
              vertex(b, [u, 0, v], up, shade(timber(u, v), value * (v === lo ? 0.86 : 1.1)));
            const j = k + 2 * i;
            if (i) b.i.push(j - 2, j - 1, j, j, j - 1, j + 1);
          }
          for (let m = 0; m < (end - a) * 1.36; m++) {
            const w = min((end - a) * 0.36, 0.084 + random() * 0.41),
              h = 0.004 + random() * 0.011;
            const u = a + w + random() * (end - a - 2 * w),
              v = lo + 0.03 + random() * 0.175;
            const c = shade(timber(u, v), value * (m % 2 ? 0.63 : 1.39));
            face(
              [
                [u - w, 0.002, v],
                [u + w * 0.2, 0.002, v + h],
                [u + w, 0.002, v - 0.006],
                [u, 0.002, v - h],
              ],
              [shade(timber(u - w, v), value), c, shade(timber(u + w, v), value), c],
              up,
            );
          }
          a = end;
        }
      }
    }
  }

  // Trace only solid-to-floor edges. The southern opening produces one
  // open contour, the islands enclosed by the passage produce closed ones.
  const edges = new Map(),
    directions = [
      [0, -1],
      [1, 0],
      [0, 1],
      [-1, 0],
    ];
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      if (!solid(x, z)) continue;
      const corners = rect(x, z, 1, 1);
      directions.forEach(([dx, dz], i) => {
        if (!solid(x + dx, z + dz)) edges.set(String(corners[i]), corners[(i + 1) % 4]);
      });
    }
  // [inset, height, colour]. Roll the outer bead around both convex and
  // concave elbows. Nothing rises higher than a walking trainer's knee.
  const profile = [
    [-0.034, -0.028, ink],
    [-0.043, 0.075, tea],
    [-0.029, 0.105, bronze],
    [-0.022, 0.26, cedar],
    [-0.037, 0.306, tea],
    [-0.065, 0.336, sea],
    [-0.065, 0.408, sea],
    [-0.041, 0.456, jade],
    [-0.009, 0.468, 0x63b597],
    [0.009, 0.468, straw],
    [0.026, 0.468, bronze],
    [0.091, 0.45, sea],
    [0.124, 0.413, 0x112e42],
    [0.124, 0.274, ink],
  ];
  function rim(a, b) {
    const section = ([x, z, nx, nz]) => {
      const l = 0.34 + 0.69 * light(x, z) + 0.057 * cos(4 * x + 3 * z);
      return profile.map(([d, y, c]) => [[x + d * nx, y, z + d * nz], shade(c, l)]);
    };
    const f = section(a),
      g = section(b);
    for (let i = 1; i < profile.length; i++) {
      face([f[i - 1][0], f[i][0], g[i][0], g[i - 1][0]], [f[i - 1][1], f[i][1], g[i][1], g[i - 1][1]]);
    }
  }
  for (const [key, [x, z]] of edges) {
    const [a, b] = key.split(",").map(Number),
      dx = x - a,
      dz = z - b;
    const middle = (x, z, u, v) => [x + u * 0.5, z + v * 0.5, -v, u];
    let last = middle(a, b, dx, dz);
    if (b === exit + 0.5) rim([a, b, -dz, dx], last);
    const next = edges.get(String([x, z]));
    if (!next) {
      rim(last, [x, z, -dz, dx]);
      continue;
    }
    const ex = next[0] - x,
      ez = next[1] - z,
      turn = dx * ez - dz * ex;
    if (turn) {
      const r = 0.16,
        cx = x + r * (ex - dx),
        cz = z + r * (ez - dz);
      for (let j = 0; j <= 3; j++) {
        const t = (j * PI) / 6,
          nx = -dz * cos(t) - ez * sin(t),
          nz = dx * cos(t) + ex * sin(t);
        const p = [cx - turn * r * nx, cz - turn * r * nz, nx, nz];
        rim(last, p);
        last = p;
      }
    }
    rim(last, middle(x, z, ex, ez));
  }

  // Larger islands and the direction in which the rake was drawn around
  // them. Fine sand grades from cool blue in the hollows to peach by firelight.
  const islands = [
    [1.68, 24.3, 0.68, 0.86],
    [10.28, 24.19, 0.78, 0.82],
    [15.56, 24.62, 0.85, 0.81],
    [4.67, 19.28, 1.04, 0.72],
    [9.69, 17.26, 0.49, 1.56],
    [14.31, 15.13, 0.79, 1.2],
    [14.43, 10.79, 0.62, 0.87],
    [6.57, 10.48, 0.62, 1.06],
    [4.19, 12.43, 0.47, 1.11],
    [2.92, 7.62, 0.68, 0.7],
    [9.37, 6.92, 0.58, 0.76],
    [8.23, 3.22, 0.62, 0.78],
    [13.51, 2.49, 0.68, 1.09],
    [16.65, 6.14, 0.42, 1.33],
  ];
  function sand(x, z) {
    const t = light(x, z),
      d = distance(x, z, true);
    let k = 0.36 + 0.102 * sin(x * 2.3 + z) * cos(z * 2.37 - x * 0.73) + 0.052 * sin(6.4 * x - z * 5.1);
    for (const [a, b, r] of islands) k *= 1 - 0.84 * exp(-((x - a) ** 2 + (z - b) ** 2) / (1.26 * r * r));
    for (const [a, b] of lamps) k *= 1 - 0.88 * exp(-((x - a) ** 2 + (z - b) ** 2) * 7);
    return shade(mix(0x4e6088, 0xffbc69, clamp(t ** 1.42 * 0.84)), k * (0.26 + 0.74 * clamp(d * 2.9)));
  }
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      if (!solid(x, z)) continue;
      const b = bin(x, z);
      for (let j = 0; j <= 3; j++)
        for (let i = 0; i <= 3; i++) {
          const a = x - 0.5 + i / 3,
            d = z - 0.5 + j / 3;
          const k = vertex(b, [a, sandY, d], up, sand(a, d));
          if (i && j) b.i.push(k - 5, k - 1, k, k - 5, k, k - 4);
        }
    }
  function furrow(x, z, r, stretch, k) {
    const count = Math.ceil(26 * r);
    const b = bin(x, z);
    let prev;
    for (let j = 0; j <= count; j++) {
      const a = (tau * j) / count,
        dx = cos(a),
        dz = sin(a);
      const w = r + 0.043 * sin(3 * a + x) + 0.026 * sin(5 * a + z);
      const u = x + w * dx,
        v = z + w * dz * stretch;
      if (
        !solid(round(u), round(v)) ||
        distance(u, v, true) < 0.214 ||
        u < -0.28 ||
        v < 0.02 ||
        u > width - 0.72 ||
        v > height - 0.8
      ) {
        prev = undefined;
        continue;
      }
      const c = sand(u, v),
        first = b.p.length / 3;
      for (const s of [-1, 0, 1]) {
        const normal = s ? [dx * s * 0.22, 0.9755, dz * s * 0.22] : up;
        vertex(
          b,
          [u + s * 0.05 * dx, sandY + (s ? 0.002 : 0.022), v + s * 0.05 * dz * stretch],
          normal,
          shade(c, s ? 0.69 : 1.39 + 0.07 * k),
        );
      }
      if (prev !== undefined) {
        for (let i = 0; i < 2; i++) {
          const l = prev + i,
            m = first + i;
          b.i.push(l, m, m + 1, l, m + 1, l + 1);
        }
      }
      prev = first;
    }
  }
  islands.forEach(([x, z, r, t]) => {
    for (let j = 0; j < (r > 0.67 ? 6 : 4); j++) furrow(x, z, r + 0.068 + j * 0.154, t, j % 2);
  });

  // A light-catching ridge on every leaf, with a dark throat where it
  // joins the stem. The same fold is used at two scales in moss and bamboo.
  const greens = [0x46a057, 0x96c83f, 0x298267, 0x66ac48, 0xabe253];
  function leaf(x, y, z, a, length, rise, width, c) {
    const point = (t, h, w) => [
      x + length * t * cos(a) - width * w * sin(a),
      y + rise * t + length * h,
      z + length * t * sin(a) + width * w * cos(a),
    ];
    const base = [x, y, z],
      m = point(0.44, 0.264, 0),
      tip = point(1, 0, 0);
    const l = point(0.4, 0.12, 1),
      r = point(0.5, 0.141, -1);
    const throat = shade(c, 0.19),
      sun = mix(c, 0xffea70, 0.19);
    face([base, l, m], [throat, c, sun]);
    face([l, tip, m], [c, sun, c]);
    face([base, m, r], [throat, c, shade(c, 0.54)]);
    face([m, tip, r], [c, sun, shade(c, 0.57)]);
  }
  function tuft(x, y, z, r, n = 9) {
    const a = random() * tau;
    for (let j = 0; j < n; j++) {
      const k = 0.53 + random() * 0.48;
      leaf(x, y, z, a + 2.4 * j, r * k, r * (1.11 - k * 0.95 + random() * 0.31), r * 0.159, choose(greens));
    }
  }
  function stone(x, y, z, w, h, d, c, rough = 0.19, n = 8) {
    const seed = random() * tau;
    const ring = (height, r) =>
      range(n, (i) => {
        const a = seed + (i * tau) / n;
        const k = r * (1 + rough * (0.73 * cos(3 * a + seed) + 0.46 * sin(4 * a + height)));
        return [
          x + w * (k * cos(a) + 0.18 * rough * height),
          y + h * (height + rough * 0.32 * sin(a * 2 + seed)),
          z + d * k * sin(a),
        ];
      });
    const base = ring(-0.09, 0.84),
      shoulder = ring(0.52, 1),
      top = ring(0.92, 0.63);
    const lo = shade(c, 0.27),
      mid = shade(c, 0.85),
      hi = shade(c, 1.28);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      face([base[i], shoulder[i], shoulder[j], base[j]], [lo, mid, c, lo]);
      face([shoulder[i], top[i], top[j], shoulder[j]], [mid, hi, hi, c]);
    }
    const b = bin(x, z),
      center = vertex(b, [x, y + h, z], up, hi);
    for (let i = 0; i < n; i++) {
      vertex(b, top[i], up, hi);
      b.i.push(center, center + 1 + ((i + 1) % n), center + 1 + i);
    }
  }
  function garden(x, z, r, t) {
    const base = sandY - 0.013;
    stone(x, base, z, r * 0.93, r * 0.42, r * 0.82 * t, 0x284c4a);
    stone(
      x - r * 0.16,
      base + r * 0.18,
      z - 0.05,
      r * 0.55,
      r * (0.64 + random() * 0.5),
      r * 0.48 * t,
      choose([slate, 0x55647a, 0x53566a]),
    );
    stone(x + r * 0.45, base, z + r * 0.24 * t, r * 0.46, r * 0.49, r * 0.32 * t, ash);
    for (let j = 0; j < 8; j++) {
      const a = j * 2.4,
        u = x + 0.66 * r * cos(a),
        v = z + 0.64 * r * sin(a) * t;
      if (distance(u, v, true) < 0.25) continue;
      if (j % 2 === 0) tuft(u, base + r * 0.21, v, min(0.4, r * 0.53));
      else
        stone(
          u,
          base + r * 0.112,
          v,
          r * 0.31,
          r * 0.34,
          r * 0.29,
          choose([0x518343, 0x36684a, 0x809f39]),
          0.18,
          6,
        );
    }
    for (let j = 0; j < 14; j++) {
      const a = random() * tau,
        w = 0.04 + 0.085 * random() ** 2;
      const u = x + cos(a) * (r + 0.14),
        v = z + sin(a) * (r + 0.14) * t;
      if (solid(round(u), round(v)) && distance(u, v, true) > 0.2)
        stone(u, sandY - 0.008, v, w, w * 0.64, w * 0.79, choose([ash, slate, 0x65566a]), 0.12, 5);
    }
  }
  for (const island of islands) garden(...island);

  const butter = shade(0xffd964, 1.82),
    fire = shade(0xff8824, 1.41);
  function lantern(x, y, z, s = 1) {
    const body = (rows, n) =>
      post(
        x,
        y,
        z,
        rows.map(([h, r, ...c]) => [h * s, r * s, ...c]),
        n,
      );
    body(
      [
        [0, 0.232],
        [0.098, 0.235, slate],
        [0.152, 0.161, ash],
        [0.27, 0.115, sea],
        [0.314, 0.199, bronze],
        [0.358, 0.206, ink],
        [0.392, 0.159, gold],
      ],
      8,
    );
    body(
      [
        [0.39, 0.134],
        [0.46, 0.211, fire, lacquer],
        [0.575, 0.239, butter, fire],
        [0.74, 0.239, butter],
        [0.861, 0.211, fire, butter],
        [0.916, 0.132, poppy, fire],
      ],
      12,
    );
    for (const h of [0.529, 0.783]) {
      body(
        [
          [h, 0.233],
          [h + 0.014, 0.234, 0xd97226],
        ],
        12,
      );
    }
    // Folded copper hips. Lift the four corners above the bindings and
    // carry a narrow line of exposed brass under the sea-green glaze.
    const roof = (r, h, lift) =>
      range(8, (i) => {
        const a = (i * PI) / 4,
          d = s * (r + (i % 2 ? lift : 0));
        return [x + d * cos(a), y + s * (h + (i % 2 ? lift * 0.68 : 0)), z + d * sin(a)];
      });
    const lip = roof(0.253, 0.945, 0.056),
      hem = roof(0.253, 0.969, 0.056);
    const bend = roof(0.167, 1.009, 0.029),
      neck = roof(0.082, 1.137, 0);
    const underside = [x, y + s * 0.944, z];
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8;
      const panel = (a, b, c) => face([a[i], b[i], b[j], a[j]], c);
      face([underside, lip[i], lip[j]], tea);
      panel(lip, hem, [bronze, gold, straw, bronze]);
      panel(hem, bend, i % 2 ? [jade, sea, sea, surf] : [surf, sea, sea, jade]);
      panel(bend, neck, i % 2 ? [sea, jade, surf, jade] : [jade, surf, jade, sea]);
      if (i % 2) {
        const a = (i * PI) / 4;
        const pin = (r, h) => [x + cos(a) * s * r, y + s * h, z + sin(a) * s * r];
        const elbow = pin(0.257, 0.472);
        rod(pin(0.186, 0.33), elbow, s * 0.016, bronze, 4);
        rod(elbow, pin(0.265, 0.99), s * 0.016, bronze, 4);
      }
    }
    body(
      [
        [0.906, 0.152],
        [0.957, 0.186, tea],
      ],
      8,
    );
    body(
      [
        [1.13, 0.084],
        [1.16, 0.093, bronze],
        [1.193, 0.064, gold],
        [1.24, 0.014, straw],
      ],
      8,
    );
  }
  for (const [x, z] of lamps) lantern(x, sandY - 0.012, z, z > 26 ? 1.15 : 0.91);

  // Bamboo internodes get paler at the top, with the sheath remaining at
  // each joint. Fans of narrow paired leaves turn away from the culm.
  function grove(x, z, h, spread = 0.38) {
    for (let i = 0; i < 5; i++) {
      const a = 2.4 * i,
        dx = spread * cos(a),
        dz = spread * sin(a) * 0.76;
      const length = h * (1 - i * 0.105),
        r = 0.056 + random() * 0.038;
      const axis = (f) => [x + dx * (0.58 + f * 0.63), sandY + length * f, z + dz * (0.58 + f * 0.63)];
      const n = Math.ceil(length / 0.54);
      const c = choose([0x639c43, 0x8aaf38, 0x3f8852, 0x4d984b]);
      for (let j = 0; j < n; j++) {
        const k = 0.32 + (0.73 * j) / n;
        spindle(
          axis(j / n),
          axis((j + 1) / n),
          [
            [0, r],
            [0.883, r * 0.91, shade(c, k + 0.25), shade(c, k)],
            [0.955, r * 1.12, 0x20484d],
            [1, r, 0xb7cc54],
          ],
          6,
          false,
        );
      }
      const tip = axis(1);
      post(
        ...tip,
        [
          [0, r],
          [0.013, r, 0xd1cb58],
          [0.015, 0.73 * r, 0x264342],
        ],
        6,
      );
      for (const s of sides) {
        const p = axis(s === -1 ? (n - 1) / n : 1),
          b = a + s * 0.83;
        const q = [p[0] + 0.196 * cos(b), p[1] + 0.14, p[2] + 0.196 * sin(b)];
        rod(p, q, 0.022, c, 5, 0.012);
        for (let j = -2; j <= 2; j++) {
          leaf(...q, b + j * 0.57, 0.23 + random() * 0.25, 0.11 - 0.26 * random(), 0.068, choose(greens));
        }
      }
    }
    for (let i = 0; i < 5; i++) tuft(x + spread * cos(2.4 * i), sandY, z + 0.22 * sin(2.4 * i), 0.33);
  }
  for (const args of [
    [0.21, 23.14, 2],
    [16.8, 22.42, 2.22],
    [9.17, 25.24, 1.25],
    [3.14, 19.74, 1.41, 0.31],
    [6.49, 17.46, 1.33],
    [0.09, 13.61, 2.13],
    [7.43, 9.96, 1.22],
    [14.24, 16.33, 1.42, 0.3],
    [16.89, 7.6, 2.19],
    [11.93, 2, 2.41],
    [8.03, 1.62, 2.9],
    [0.25, 2.51, 2.84],
  ])
    grove(...args);

  function blossom(x, y, z, r, c) {
    for (let j = 0; j < 5; j++) {
      const a = (tau * j) / 5;
      const p = (u, v, h) => {
        const t = u * sin(a) + v * cos(a);
        return [x + r * (u * cos(a) - v * sin(a)), y + r * (h - 0.62 * t), z + r * (0.81 * t + 0.48 * h)];
      };
      face(
        [p(0, 0, 0), p(0.64, 0.44, 0.25), p(1, 0, 0.38), p(0.64, -0.44, 0.25)],
        [bronze, c, mix(c, pearl, 0.5), c],
      );
    }
    face(
      range(7, (i) => [
        x + r * 0.285 * cos((i * tau) / 7),
        y + r * (0.23 + 0.21 * sin((i * tau) / 7)),
        z + r * (0.14 - 0.21 * sin((i * tau) / 7)),
      ]),
      butter,
    );
  }
  function azalea(x, z, r, c) {
    stone(x, sandY - 0.018, z, r, r * 0.64, r * 0.82, 0x206450, 0.23, 7);
    for (let i = 0; i < 13; i++) {
      const a = 2.4 * i,
        d = 0.74 * random();
      const p = [x + r * d * cos(a), sandY + r * (0.56 - 0.2 * d), z + r * d * sin(a)];
      leaf(...p, a, r * 0.57, r * 0.17, r * 0.24, choose(greens));
      if (i % 2) blossom(p[0], p[1] + r * 0.22, p[2] + r * 0.12, r * (0.16 + 0.14 * random()), c);
    }
  }
  for (const [x, z, r] of [
    [2.77, 23.99, 0.38],
    [0.93, 22.8, 0.38],
    [8.9, 24.25, 0.46],
    [10.81, 25, 0.42],
    [14.4, 24, 0.42],
    [2.08, 19.42, 0.4],
    [5.97, 20.07, 0.5],
    [10.08, 16, 0.29],
    [12.48, 18.04, 0.295],
    [13.61, 14.4, 0.34],
    [14.97, 8.32, 0.37],
    [4.05, 11.45, 0.32],
    [6.03, 9.25, 0.33],
    [3.75, 8.08, 0.42],
    [10.8, 6.71, 0.4],
    [8.76, 4, 0.36],
    [14.06, 3.27, 0.32],
    [1.964, 3.05, 0.365],
    [5.29, 3.07, 0.37],
    [6.09, 2.76, 0.38],
  ])
    azalea(x, z, r, choose([0xf15238, 0xef4163, 0xffb433, 0xff8763]));

  // The striking posts have a bound straw pad above the knot. Belt tails
  // turn over one another, then taper toward the floor.
  function makiwara(x, z, s = 1) {
    const y = sandY;
    post(
      x,
      y,
      z,
      [
        [0, 0.306],
        [0.102, 0.292, slate],
        [0.167, 0.21, ash],
        [0.197, 0.19, tea],
        [0.24, 0.156, bronze],
        [0.64 * s, 0.118, cedar],
        [0.79 * s, 0.145, lacquer],
        [1.49 * s, 0.122, cedar],
        [1.54 * s, 0.089, 0xed9b58],
      ],
      8,
    );
    for (let j = 0; j < 6; j++) {
      const t = s * (0.805 + j * 0.106);
      post(
        x,
        y,
        z,
        [
          [t, 0.163],
          [t + 0.032 * s, 0.195, 0xbb7537],
          [t + 0.09 * s, 0.196, 0xf0bc64],
          [t + 0.111 * s, 0.16, straw],
        ],
        9,
      );
    }
    const badge = wall(x, y + 1.127 * s, z + 0.199);
    disc(badge, 0, 0, 0, 0.147, lacquer, 14);
    disc(badge, 0, 0, 0.004, 0.086, straw, 14);
    disc(badge, 0, 0, 0.009, 0.05, tea, 12);
    stone(x, y + 0.645 * s, z + 0.156, 0.11, 0.13, 0.073, poppy, 0.1, 7);
    for (const sign of sides) {
      const p = (u, h, d) => [x + sign * u, y + h * s, z + d];
      face(
        [p(0.02, 0.728, 0.178), p(0.27, 0.573, 0.25), p(0.26, 0.431, 0.24), p(0.036, 0.611, 0.169)],
        lacquer,
      );
      face(
        [
          p(0.27, 0.573, 0.25),
          p(0.365, 0.249, 0.22),
          p(0.342, 0.27, 0.211),
          p(0.289, 0.251, 0.208),
          p(0.26, 0.431, 0.24),
        ],
        poppy,
      );
    }
  }
  for (const a of [
    [9.86, 23.18, 0.79],
    [11.06, 23.39, 0.89],
    [0.96, 18.69, 0.91],
    [3.92, 15.14, 0.8],
    [7.01, 12.01, 0.96],
    [11.02, 10.61, 0.96],
    [14.17, 8.11, 0.92],
    [13.8, 4.63, 1.08],
  ])
    makiwara(...a);

  // The southern fascia steps down beyond both warp centres. The stair
  // cheeks never project into the two-tile-wide opening.
  const middle = (width - 1) / 2,
    end = exit + 0.5;
  plank(middle, -0.334, exit / 2, width, 0.62, height, ink, 0.078);
  for (const s of sides) {
    const west = s < 0 ? -0.5 : gate + 1,
      east = s < 0 ? gate - 1 : width - 0.5;
    const x = (west + east) / 2,
      w = east - west;
    plank(x, 0.112, end - 0.061, w, 0.646, 0.257, tea, 0.032);
    plank(x, 0.016, end + 0.078, w, 0.073, 0.072, bronze, 0.014);
    plank(x, 0.326, end - 0.055, w, 0.149, 0.353, cedar);
    plank(x, 0.4, end - 0.055, w, 0.041, 0.297, 0xe69241, 0.019);
    const a = gate + s * 1.16;
    plank(a, 0.017, end + 0.246, 0.322, 0.66, 1.199, sea);
    plank(a, 0.325, end + 0.246, 0.338, 0.147, 1.216, cedar);
    plank(a, 0.408, end + 0.246, 0.309, 0.045, 1.201, gold);
    post(
      a,
      0.42,
      end + 0.65,
      [
        [0, 0.111],
        [0.088, 0.135, bronze],
        [0.164, 0.104, gold],
        [0.203, 0.037, straw],
      ],
      8,
    );
  }

  for (let i = 0; i < 3; i++) {
    const z = end + 0.137 + 0.27 * i,
      y = -0.082 - i * 0.114;
    plank(gate, y, z, 1.999, 0.155, 0.312, i === 0 ? cedar : slate, 0.029);
    plank(gate, y + 0.074, z + 0.092, 1.971, 0.026, 0.096, i === 0 ? gold : ash, 0.01);
  }

  // Sawn ends, mortised rails and pitched copper flashing. Gaps between
  // slats leave the side galleries open to light from the east.
  for (const s of sides) {
    const x = middle + s * (width * 0.5 - 0.148);
    plank(x, 0.13, exit / 2, 0.32, 0.82, height, tea);
    plank(x, 0.503, exit / 2, 0.371, 0.118, height, cedar);
    for (const h of [0.69, 0.96]) {
      plank(x, h, 12.92, 0.141, 0.132, 26.5, h > 0.8 ? cedar : sea);
    }
    for (let i = 0; i <= 9; i++) {
      const z = 0.24 + i * 2.91;
      const h = i === 0 ? 2.85 : 1.11;
      plank(x, h / 2, z, 0.338, h, 0.343, cedar, 0.046);
      plank(x, h, z, 0.368, 0.135, 0.37, bronze);
      plank(x, h + 0.088, z, 0.382, 0.105, 0.38, sea);
      post(
        x,
        h + 0.135,
        z,
        [
          [0, 0.148],
          [0.056, 0.126, jade],
          [0.085, 0.054, straw],
        ],
        6,
      );
      if (i === 9) break;
      for (let j = 1; j <= 5; j++) {
        const u = z + 0.485 * j;
        rod([x, 0.512, u], [x, 0.958, u], 0.035, 0x996137, 5);
      }
    }
    for (let i = 0; i < 11; i++) {
      const z = 0.8 + i * 2.33,
        a = x - s * 0.31;
      if (lamps.some(([u, v]) => hypot(a - u, z - v) < 0.56)) continue;
      tuft(a, sandY, z, 0.284);
      stone(a, sandY, z + 0.221, 0.181, 0.289, 0.235, sea, 0.18, 6);
    }
  }

  // Embroidered fist, fingers, thumb and tied cuff. Used as a small
  // seal on the practice standards and full size on the leader's mat.
  function fist(frame, h, c) {
    for (let i = 0; i < 4; i++) {
      const x = -0.47 + i * 0.295,
        z = [-0.49, -0.61, -0.56, -0.435][i];
      const bottom = i === 0 ? -0.207 : -0.069 + 0.028 * i;
      polygon(
        [
          [x - 0.13, z + 0.059],
          [x - 0.074, z],
          [x + 0.075, z],
          [x + 0.127, z + 0.062],
          [x + 0.127, bottom - 0.046],
          [x + 0.074, bottom],
          [x - 0.071, bottom],
          [x - 0.13, bottom - 0.053],
        ],
        h,
        c,
        frame,
      );
    }
    polygon(
      [
        [-0.62, -0.143],
        [-0.313, -0.15],
        [-0.313, -0.042],
        [-0.049, -0.032],
        [-0.125, 0.139],
        [-0.39, 0.124],
        [-0.39, 0.183],
        [-0.071, 0.218],
        [0.071, 0.012],
        [0.556, 0.048],
        [0.539, 0.26],
        [0.28, 0.496],
        [-0.316, 0.461],
        [-0.62, 0.182],
      ],
      h,
      c,
      frame,
    );
    polygon(
      [
        [-0.362, 0.526],
        [0.333, 0.565],
        [0.315, 0.747],
        [-0.383, 0.698],
      ],
      h,
      c,
      frame,
    );
  }
  function mat(x, z, w, d, c, edge) {
    const layer = (inset, h, col) =>
      face(
        rect(x, z, w - 2 * inset, d - 2 * inset)
          .reverse()
          .map(([u, v]) => [u, h, v]),
        col,
        up,
      );
    layer(0, 0.0035, ink);
    layer(0.042, 0.005, edge);
    layer(0.075, 0.0065, c);
    layer(0.123, 0.008, straw);
    const dye = [shade(c, 0.68), shade(c, 1.16), shade(c, 1.08), shade(c, 0.78)];
    layer(0.143, 0.0095, dye);
    for (const s of sides)
      for (const t of sides) {
        const a = x + s * (w / 2 - 0.109),
          b = z + t * (d / 2 - 0.109);
        face(
          [
            [a - 0.09, 0.012, b],
            [a, 0.012, b + 0.09],
            [a + 0.09, 0.012, b],
            [a, 0.012, b - 0.09],
          ],
          gold,
          up,
        );
      }
    for (const s of sides) {
      const a = x + s * (w * 0.5 - 0.096);
      for (let j = 0; j < (d - 0.4) * 6; j++) {
        const b = z - d / 2 + 0.215 + j / 6;
        face(
          [
            [a - 0.014, 0.011, b],
            [a + 0.012, 0.011, b + 0.049],
            [a + 0.012, 0.011, b + 0.014],
          ],
          straw,
          up,
        );
      }
    }
  }
  mat(gate, 25.44, 1.837, 4.058, 0xab3025, gold);
  // Woven echo of the north gallery. One curling breaker cuts across
  // the low sun, leaving the original double arrow clear at the threshold.
  const weave = (u, h, v) => [gate + u, h, 24.69 + v];
  disc(weave, 0.19, -0.114, 0.012, 0.397, 0xf48c38, 36);
  disc(weave, 0.19, -0.114, 0.014, 0.334, straw, 36);
  polygon(
    [
      [-0.75, 0.22],
      [-0.57, 0.13],
      [-0.41, -0.15],
      [-0.29, -0.33],
      [-0.14, -0.42],
      [0.02, -0.43],
      [0.14, -0.36],
      [0.19, -0.24],
      [0.09, -0.29],
      [-0.016, -0.25],
      [-0.071, -0.14],
      [-0.04, -0.019],
      [0.096, 0.09],
      [0.38, 0.154],
      [0.75, 0.11],
      [0.75, 0.286],
      [0.38, 0.424],
      [-0.03, 0.49],
      [-0.47, 0.428],
      [-0.75, 0.339],
    ],
    0.016,
    0x173d50,
    weave,
  );
  polygon(
    [
      [-0.749, 0.229],
      [-0.546, 0.118],
      [-0.332, -0.217],
      [-0.209, -0.289],
      [-0.29, -0.105],
      [-0.266, 0.067],
      [-0.127, 0.216],
      [0.084, 0.306],
      [0.421, 0.327],
      [0.031, 0.391],
      [-0.419, 0.36],
      [-0.749, 0.306],
    ],
    0.018,
    jade,
    weave,
  );
  polygon(
    [
      [-0.624, 0.125],
      [-0.486, -0.052],
      [-0.373, -0.29],
      [-0.246, -0.41],
      [-0.065, -0.474],
      [0.085, -0.444],
      [0.19, -0.346],
      [0.212, -0.206],
      [0.134, -0.279],
      [0.044, -0.264],
      [0.079, -0.344],
      [-0.058, -0.361],
      [-0.194, -0.302],
      [-0.356, -0.121],
      [-0.333, -0.214],
      [-0.468, 0.013],
    ],
    0.02,
    pearl,
    weave,
  );
  for (const [u, v, r] of [
    [-0.36, -0.357, 0.045],
    [-0.223, -0.499, 0.027],
    [0.256, -0.32, 0.022],
    [0.16, -0.13, 0.038],
  ])
    disc(weave, u, v, 0.022, r, pearl, 8);
  for (const [u, v, r] of [
    [0.32, 0.208, 0.19],
    [0.267, 0.26, 0.113],
    [-0.1, 0.556, 0.38],
    [0.04, 0.624, 0.21],
  ])
    face(
      [
        weave(u - r, 0.021, v),
        weave(u, 0.021, v + 0.019),
        weave(u + r, 0.021, v),
        weave(u, 0.021, v - 0.017),
      ],
      gold,
      up,
    );
  for (const z of [25.91, 26.12]) {
    face(
      rect(gate, z, 1.593, 0.038)
        .reverse()
        .map(([x, d]) => [x, 0.012, d]),
      gold,
      up,
    );
  }
  for (const z of [26.591, 26.937]) {
    polygon(
      [
        [-0.477, -0.19],
        [0, 0.029],
        [0.477, -0.19],
        [0.477, -0.019],
        [0, 0.229],
        [-0.477, -0.019],
      ].map(([x, t]) => [gate + x, z + t]),
      0.013,
      pearl,
    );
  }
  for (const s of sides) {
    const x = gate + 1.5 * s;
    // These northern halves of the statue events are walkable.
    disc(flat, x, 23, 0.006, 0.343, tea);
    arc(flat, x, 23, 0.009, 0.293, 0.032, gold);
    fist((a, h, b) => [x + 0.28 * a, h, 23 + 0.28 * b], 0.012, straw);
  }
  mat(3.5, 4.5, 1.974, 3.892, 0x175062, gold);
  disc(flat, 3.5, 5.348, 0.011, 0.761, 0x922e29, 48);
  arc(flat, 3.5, 5.348, 0.0125, 0.764, 0.059, gold, 0, tau, 48);
  arc(flat, 3.5, 5.348, 0.0135, 0.657, 0.017, straw, 0, tau, 48);
  fist((a, h, b) => [3.5 + a * 0.736, h, 5.348 + b * 0.736], 0.015, pearl);
  for (const s of sides) {
    const x = 3.5 + s * 1.57;
    mat(x, 5.45, 0.943, 1.724, 0xdb9b4e, sea);
    for (let i = 0; i < 11; i++) {
      const z = 4.808 + i * 0.127;
      face(
        rect(x, z, 0.63, 0.016)
          .reverse()
          .map(([a, b]) => [a, 0.012, b]),
        0xc18043,
        up,
      );
    }
  }

  // Guardian lions on the two impassable halves. Crouched haunches,
  // forepaws and coiled locks are carved separately from the paired jaws.
  function guardian(x, z, s) {
    const celadon = 0x56a79c,
      pale = 0x95d6b4,
      dark = 0x205168;
    plank(x, 0.531, z, 0.852, 0.303, 0.854, slate, 0.081);
    plank(x, 0.405, z, 0.858, 0.064, 0.861, bronze, 0.054);
    plank(x, 0.691, z, 0.895, 0.128, 0.872, celadon, 0.092);
    plank(x, 0.76, z, 0.816, 0.076, 0.788, gold);
    const plaque = wall(x, 0.559, z + 0.431);
    plank(0, 0.012, 0, 0.522, 0.044, 0.194, gold, 0.028, plaque);
    plank(0, 0.041, 0, 0.471, 0.022, 0.162, tea, 0.017, plaque);
    for (let i = -2; i <= 2; i++) {
      face(
        rect(i * 0.072, 0, 0.028, i % 2 ? 0.066 : 0.093)
          .reverse()
          .map(([a, b]) => plaque(a, 0.055, b)),
        straw,
        south,
      );
    }
    const body = (dx, y, dz, w, h, d, c) => stone(x + dx, y, z + dz, w, h, d, c, 0.045, 9);
    body(0, 0.785, -0.059, 0.279, 0.437, 0.254, dark);
    for (const t of sides) {
      body(0.217 * t, 0.79, -0.087, 0.128, 0.234, 0.21, celadon);
      body(0.132 * t, 0.804, 0.122, 0.079, 0.354, 0.103, pale);
      body(0.127 * t, 0.795, 0.21, 0.112, 0.111, 0.107, celadon);
      for (let j = -1; j <= 1; j++) body(0.13 * t + 0.054 * j, 0.794, 0.273, 0.034, 0.064, 0.058, pale);
    }
    body(0, 1.028, 0.043, 0.275, 0.126, 0.238, lacquer);
    body(0, 1.02, 0.288, 0.048, 0.095, 0.044, gold);
    body(0, 1.099, 0.016, 0.288, 0.445, 0.245, celadon);
    const front = wall(x, 1.32, z + 0.274);
    for (const t of sides) {
      const a = 0.215 * t;
      body(a, 1.399, 0.01, 0.109, 0.17, 0.117, dark);
      body(a, 1.442, 0.068, 0.076, 0.105, 0.083, gold);
      for (let j = 0; j < 3; j++) {
        const b = a * (j === 1 ? 1.24 : 1),
          y = 1.095 + 0.135 * j;
        body(b, y, 0.091, 0.112, 0.17, 0.109, dark);
        arc(front, b, 1.235 - y, -0.078, 0.076, 0.024, celadon, 0.16, 5.6, 12);
      }
      body(t * 0.113, 1.293, 0.215, 0.085, 0.088, 0.047, ink);
      body(t * 0.104, 1.31, 0.253, 0.034, 0.054, 0.019, butter);
      body(t * 0.122, 1.371, 0.18, 0.118, 0.081, 0.084, pale);
    }
    body(0, 1.096, 0.207, 0.169, 0.115, 0.138, celadon);
    body(0, 1.17, 0.224, 0.153, s < 0 ? 0.07 : 0.032, 0.127, tea);
    for (const t of sides) body(t * 0.071, 1.207, 0.255, 0.112, 0.092, 0.115, pale);
    body(0, 1.253, 0.314, 0.076, 0.071, 0.061, dark);
    body(0, 1.455, 0.085, 0.124, 0.16, 0.134, dark);
    arc(front, 0, -0.22, -0.053, 0.079, 0.025, gold, 0, 5.58, 12);
  }
  for (const { x, z } of map.signs) if (solid(x, z)) guardian(x, z, Math.sign(x - gate));

  // North gallery. Amber paper behind the lattice, deep eaves, and a
  // continuous row of green glazed pantiles, lifted at both gable ends.
  function eave(x, y, z, w, rise) {
    const lift = (u) => rise * ((2 * u) / w) ** 4;
    const count = Math.ceil(w / 0.285),
      pitch = w / count;
    for (let i = 0; i < count; i++) {
      const a = -w / 2 + i * pitch,
        b = a + pitch,
        mid = (a + b) * 0.5;
      for (const [lo, hi, c] of [
        [-0.263, -0.157, cedar],
        [-0.157, -0.12, gold],
        [-0.12, 0.014, sea],
      ]) {
        face(
          [
            [x + a, y + lift(a) + lo, z],
            [x + b, y + lift(b) + lo, z],
            [x + b, y + lift(b) + hi, z],
            [x + a, y + lift(a) + hi, z],
          ],
          c,
        );
      }
      const c = choose([0x21616c, 0x237973, 0x2a7f7d, 0x245e70]);
      for (let j = 0; j < 3; j++) {
        const at = (u, top) => [x + u, y + lift(u) + 0.088 * j + 0.117 * top, z - 0.372 * j - 0.398 * top];
        face([at(a, 0), at(b, 0), at(b, 1), at(a, 1)], [jade, c, sea, sea]);
        rod(at(mid, 0), at(mid, 1), 0.082, c, 7, 0.061);
        if (!j && i % 2 === 0) disc(wall(...at(mid, 0)), 0, 0, 0.029, 0.04, gold, 8);
      }
    }
    for (const s of sides) {
      const a = x + s * w * 0.5;
      rod([a, y + rise, z + 0.06], [a, y + rise + 0.369, z - 1.116], 0.122, sea, 8);
      post(
        a,
        y + rise,
        z,
        [
          [0, 0.114],
          [0.046, 0.124, bronze],
          [0.157, 0.086, gold],
          [0.248, 0.012, straw],
        ],
        8,
      );
    }
  }
  function column(x, z, h, r) {
    post(
      x,
      0.276,
      z,
      [
        [0, r * 1.51],
        [0.19, r * 1.52, slate],
        [0.269, r * 1.26, ash],
        [0.328, r * 1.24, bronze],
        [0.481, r * 1.21, sea],
        [0.526, r * 1.18, gold],
        [h - 0.84, r, lacquer, cedar],
        [h - 0.77, r * 1.09, gold],
        [h - 0.66, r * 1.06, sea],
        [h - 0.55, r * 1.29, lacquer],
        [h - 0.432, r * 1.48, bronze],
      ],
      10,
    );
    plank(x, h - 0.164, z, r * 3.25, 0.173, r * 2.93, lacquer);
    plank(x, h - 0.042, z, r * 4.07, 0.125, r * 3.23, tea);
  }
  plank(middle, 1.323, 0.063, width, 2.82, 0.576, tea);
  for (let j = 0; j < 8; j++) {
    const x = -0.5 + 2.25 * (j + 0.5);
    const c = j % 3 === 0 ? 0xffb655 : 0xdc6f43;
    face(
      [
        [x - 1.08, 0.65, 0.363],
        [x + 1.08, 0.65, 0.363],
        [x + 1.08, 2.48, 0.363],
        [x - 1.08, 2.48, 0.363],
      ],
      [bronze, bronze, c, c],
    );
    for (let i = -2; i <= 2; i++) plank(x + i * 0.359, 1.6, 0.401, 0.038, 1.934, 0.058, cedar, 0.007);
    for (const y of [0.85, 1.13, 1.94, 2.19]) plank(x, y, 0.41, 2.14, 0.051, 0.073, tea, 0.008);
    column(x - 1.12, 0.481, 2.58, 0.119);
  }
  for (const y of [0.543, 2.458]) plank(middle, y, 0.511, width, 0.254, 0.3, cedar, 0.046);
  eave(middle, 2.846, 0.813, width, 0.228);

  // A relief of the Dewford break. The separate banks of foam stand proud
  // of the sky panel so they pick up the field light at grazing angles.
  const stage = 3.5;
  const relief = (x, h, y) => [stage + x, y, 1.55 + h];
  const mural = (points, h, c) =>
    polygon(
      points.map(([x, y]) => [x, -y]),
      h,
      c,
      wall(stage, 0, 1.55),
    );
  plank(stage, 1.861, 1.361, 6.6, 3.18, 0.348, tea, 0.067);
  for (const y of [0.48, 0.697, 3.216]) plank(stage, y, 1.621, 6.75, 0.135, 0.32, cedar, 0.042);
  for (const y of [0.756, 3.131]) plank(stage, y, 1.786, 6.8, 0.048, 0.054, gold, 0.01);
  for (const [lo, hi, c, d] of [
    [0.719, 1.772, 0xac4c41, 0xf26e3a],
    [1.772, 2.462, 0xf26e3a, 0xffb64f],
    [2.462, 3.18, 0xffb64f, 0x963757],
  ]) {
    face(
      [relief(-2.42, 0, lo), relief(2.42, 0, lo), relief(2.42, 0, hi), relief(-2.42, 0, hi)],
      [c, c, d, d],
    );
  }
  const sunset = wall(stage, 2.034, 1.55);
  disc(sunset, 0, 0, 0.013, 1.054, 0xec5325, 48);
  arc(sunset, 0, 0, 0.028, 1.016, 0.041, gold, 0, tau, 48);
  disc(sunset, 0, 0, 0.037, 0.897, butter, 48);
  for (let j = 0; j < 7; j++) {
    const a = -1.74 + random() * 3.4,
      y = 2.23 + random() * 0.685;
    if (abs(a) < 0.91) continue;
    const w = 0.32 + random() * 0.48;
    mural(
      [
        [a - w, y],
        [a - w * 0.22, y + 0.025],
        [a + w, y],
        [a + 0.083, y - 0.046],
      ],
      0.047,
      straw,
    );
  }
  for (const [x, y, k] of [
    [-0.36, 2.482, 0.152],
    [0.087, 2.32, 0.116],
    [-0.585, 2.215, 0.089],
  ]) {
    mural(
      [
        [-1, 0.31],
        [-0.42, 0.32],
        [0, 0.017],
        [0.478, 0.535],
        [1, 0.6],
        [0.438, 0.36],
        [0.067, -0.26],
        [-0.5, 0.144],
      ].map(([a, b]) => [x + a * k, y + b * k]),
      0.054,
      sea,
    );
  }
  mural(
    [
      [-2.33, 0.646],
      [-2.33, 1.646],
      [-1.812, 1.511],
      [-1.237, 1.788],
      [-0.601, 1.38],
      [0.144, 1.568],
      [0.605, 1.441],
      [1.238, 1.841],
      [2.33, 1.55],
      [2.33, 0.646],
    ],
    0.067,
    0x964251,
  );
  mural(
    [
      [-2.34, 0.72],
      [-2.34, 1.32],
      [2.34, 1.32],
      [2.34, 0.72],
    ],
    0.076,
    sea,
  );
  for (let j = 0; j < 7; j++) {
    const y = 1.27 - 0.062 * j,
      r = 0.41 - 0.03 * j;
    mural(
      [
        [-r, y],
        [0, y + 0.021],
        [r, y],
        [0.046, y - 0.02],
      ],
      0.087,
      j % 2 ? gold : straw,
    );
  }
  function breaker(sign, scale, depth) {
    const point = ([x, y]) => [sign * (2.35 - (2.35 - x) * scale), 0.745 + (y - 0.745) * scale];
    const paint = (curve, d, c) => mural(curve.map(point), depth + d, c);
    const curl = [
      [2.35, 1.441],
      [2, 1.68],
      [1.693, 1.992],
      [1.451, 2.182],
      [1.178, 2.249],
      [0.952, 2.179],
      [0.769, 2.033],
      [0.694, 1.864],
      [0.751, 1.692],
      [0.934, 1.632],
      [1.024, 1.721],
    ];
    paint(
      [
        ...curl,
        [1.178, 1.676],
        [1.244, 1.552],
        [1.091, 1.301],
        [0.72, 1.103],
        [0.206, 0.916],
        [-0.41, 0.748],
        [2.35, 0.748],
      ],
      0,
      0x164461,
    );
    paint(
      [
        [2.35, 1.312],
        [1.94, 1.61],
        [1.59, 1.965],
        [1.27, 2.088],
        [0.97, 2.007],
        [1.268, 1.922],
        [1.423, 1.684],
        [1.323, 1.377],
        [0.96, 1.064],
        [0.077, 0.766],
        [0.712, 0.783],
        [1.422, 1.106],
        [1.787, 1.463],
        [2.35, 1.115],
      ],
      0.012,
      jade,
    );
    paint(
      [
        [2.35, 1.037],
        [1.964, 1.303],
        [1.839, 1.126],
        [1.489, 0.924],
        [1.03, 0.745],
        [2.35, 0.745],
      ],
      0.018,
      surf,
    );
    for (let j = 0; j < 3; j++) {
      const x = 1.79 - 0.153 * j,
        y = 1.562 - 0.047 * j;
      paint(
        [
          [x, y],
          [x - 0.126, y - 0.23],
          [x - 0.358, y - 0.411],
          [x - 0.81, y - 0.588],
          [x - 0.337, y - 0.362],
          [x - 0.158, y - 0.161],
        ],
        0.021,
        foam,
      );
    }
    paint(
      [
        ...curl,
        [0.932, 1.856],
        [1.012, 1.97],
        [1.247, 2.023],
        [1.451, 1.94],
        [1.645, 1.875],
        [1.885, 1.662],
        [2.35, 1.32],
      ],
      0.027,
      foam,
    );
    curl.forEach(([x, y], i) => {
      const [a, b] = point([x, y]),
        r = i % 3 === 1 ? 0.086 : 0.119;
      disc(wall(stage + a, b, 1.55), 0, 0, depth + 0.032, r * scale, pearl, 12);
      if (i > 1 && i < 8) {
        const u = a - sign * random() * 0.28;
        disc(wall(stage + u, b + 0.17 + random() * 0.19, 1.55), 0, 0, depth + 0.04, r * 0.29, foam, 8);
      }
    });
  }
  breaker(1, 0.87, 0.107);
  breaker(-1, 1, 0.163);

  for (const s of sides) {
    const x = stage + s * 2.346;
    column(x, 1.802, 3.428, 0.195);
    column(stage + s * 3.267, 1.5, 3.413, 0.147);
    post(x, sandY, 2.188, [
      [0, 0.307],
      [0.113, 0.289, sea],
      [0.15, 0.261, bronze],
    ]);
    lantern(x, 0.43, 2.188, 1.09);
    const frame = wall(stage + s * 2.845, 2.136, 1.619);
    polygon(
      [
        [-0.366, -0.98],
        [0.366, -0.98],
        [0.366, 1.159],
        [0, 0.983],
        [-0.366, 1.159],
      ],
      0,
      sea,
      frame,
    );
    for (const t of sides) polygon(rect(t * 0.309, 0, 0.023, 2.092), 0.009, gold, frame);
    arc(frame, 0, 0, 0.01, 0.291, 0.026, gold);
    fist(wall(stage + s * 2.845, 2.136, 1.63, 0.305), 0.013, pearl);
    for (const y of [0.637, 0.754]) {
      polygon(
        [
          [-0.307, y],
          [0, y + 0.115],
          [0.307, y],
          [0.307, y + 0.047],
          [0, y + 0.171],
          [-0.307, y + 0.047],
        ],
        0.013,
        jade,
        frame,
      );
    }
  }
  eave(stage, 3.667, 2.121, 7.218, 0.348);

  // Braided rope slung below the eaves, with alternating paper folds.
  const rope = (x) => [stage + x, 3.071 + 0.067 * x * x, 1.99];
  for (let j = 0; j < 28; j++) {
    rod(rope((j - 14) * 0.168), rope((j - 13) * 0.168), 0.052, j % 2 ? gold : straw, 7, 0.064);
  }
  for (let i = -2; i <= 2; i++) {
    const [x, y, z] = rope(i * 0.765);
    for (let j = 0; j < 3; j++) {
      const t = j % 2 ? -0.07 : 0.07,
        a = x - t * 0.5,
        b = y - j * 0.095;
      face(
        [
          [a - 0.062, b, z],
          [a + t - 0.062, b - 0.112, z + 0.036],
          [a + t + 0.062, b - 0.112, z + 0.036],
          [a + 0.062, b, z],
        ],
        j === 1 ? 0xe8b479 : pearl,
      );
    }
  }

  // The sea breeze has trained the perimeter pines toward the doorway.
  // Long horizontal boughs carry banks of short, upward turning needles.
  function pine(x, z, s, k) {
    const p = (u, h, v) => [x + s * k * u, sandY + k * h, z + k * v];
    function limb(from, to, r, w) {
      rod(p(...from), p(...to), r * k, 0x583640, 7, w * k);
    }
    function pad(a, h, b, r) {
      const [x, y, z] = p(a, h, b);
      const c = choose([0x337551, 0x216551, 0x2b7a4d]);
      stone(x, y, z, k * r, k * r * 0.57, k * r * 0.75, c, 0.16);
      for (let i = 0; i < 8; i++) {
        const t = i * 2.4,
          d = i === 0 ? 0 : r * k * 0.67;
        const u = x + cos(t) * d,
          v = z + sin(t) * d * 0.67,
          j = y + k * r * (i === 0 ? 0.41 : 0.176);
        stone(
          u,
          j,
          v,
          k * r * 0.481,
          k * r * 0.384,
          k * r * 0.39,
          choose([0x398842, 0x629e39, 0x408850]),
          0.17,
          6,
        );
        for (let m = 0; m < 3; m++)
          leaf(
            u,
            j + k * r * 0.24,
            v,
            t + m * 1.6,
            r * k * 0.53,
            r * k * 0.28,
            r * k * 0.157,
            choose(greens),
          );
      }
    }
    const a = [0, 0, 0],
      b = [-0.223, 0.417, 0.063],
      c = [0.304, 0.84, 0];
    const d = [0.127, 1.204, -0.096],
      e = [0.483, 1.539, 0.026];
    limb(a, b, 0.218, 0.162);
    limb(b, c, 0.157, 0.123);
    limb(c, d, 0.13, 0.087);
    limb(d, e, 0.087, 0.061);
    for (const [origin, u, h, v, r] of [
      [c, 0.994, 0.97, 0.108, 0.561],
      [b, -0.64, 0.811, -0.153, 0.485],
      [d, -0.406, 1.371, 0.21, 0.449],
      [e, 0.536, 1.632, -0.05, 0.71],
    ]) {
      const elbow = [(u + origin[0]) * 0.5, h - 0.23, v];
      limb(origin, elbow, 0.083, 0.056);
      limb(elbow, [u, h + 0.128, v], 0.058, 0.038);
      pad(u, h, v, r);
    }
    stone(x, sandY, z, 0.55 * k, 0.293 * k, 0.426 * k, 0x447148);
    for (const t of sides) tuft(x + t * k * 0.34, sandY + 0.086, z + 0.16, 0.39 * k);
  }
  pine(1.431, 26.26, 1, 1.08);
  pine(15.56, 26.14, -1, 1.03);
  pine(6.12, 19.896, -1, 0.834);
  pine(14.35, 20.91, 1, 0.827);
  pine(6.21, 7.03, -1, 0.703);
  pine(9.66, 1.64, 1, 1.06);

  // The leader keeps a pair of striped longboards against the shoji.
  // A crowned deck and a pinched tail distinguish them from the wall panels.
  function board(x, z, lean, c) {
    const frame = (a, h, d) => [
      x + a * cos(lean) + h * sin(lean),
      0.349 + h * cos(lean) - a * sin(lean),
      z + d - 0.171 * h,
    ];
    const shape = [
      [0, 0.132],
      [0.114, 0.215],
      [0.647, 0.283],
      [1.516, 0.305],
      [1.961, 0.269],
      [2.269, 0.167],
      [2.402, 0.079],
      [2.436, 0.036],
    ];
    for (let j = 1; j < shape.length; j++) {
      const [a, r] = shape[j - 1],
        [b, t] = shape[j];
      for (const s of sides) {
        const band = (u, v, d, e, col) => {
          const strip = [
            frame(r * u * s, a, d),
            frame(r * v * s, a, e),
            frame(t * v * s, b, e),
            frame(t * u * s, b, d),
          ];
          face(s > 0 ? strip : strip.reverse(), col);
        };
        band(0, 0.057, 0.108, 0.108, gold);
        band(0.057, 0.721, 0.108, 0.081, j === 3 ? c : pearl);
        band(0.721, 0.843, 0.081, 0.056, straw);
        band(0.843, 1, 0.056, 0, c);
        band(1, 0.92, 0, -0.068, sea);
      }
    }
    for (const y of [0.47, 0.563, 1.777]) {
      const a = 0.224,
        t = y > 1 ? jade : c;
      face(
        [
          frame(-a, y, 0.117),
          frame(a, y + 0.1, 0.117),
          frame(a, y + 0.154, 0.117),
          frame(-a, y + 0.054, 0.117),
        ],
        t,
      );
    }
    const [a, b, d] = frame(0, 1.04, 0.13);
    arc(wall(a, b, d), 0, 0, 0, 0.177, 0.024, pearl, 0, tau, 22);
    fist(wall(a, b, d + 0.01, 0.17), 0, pearl);
  }
  for (const x of [14.91, 16.43]) {
    plank(x, 0.699, 1.135, 0.118, 0.839, 0.25, cedar);
    plank(x, 1.062, 1.119, 0.189, 0.094, 0.298, gold);
  }
  plank(15.672, 0.342, 1.29, 1.752, 0.129, 0.428, sea);
  plank(15.672, 0.742, 1.131, 1.671, 0.131, 0.103, cedar);
  board(15.288, 1.464, -0.097, lacquer);
  board(16.018, 1.517, 0.108, jade);

  // Long rake strokes turn where the narrow beds end. Broken, tapered
  // grains and little fallen sprays soften the long runs of fitted timber.
  for (const [x, z, length, bearing] of [
    [3.76, 21.124, 3.87, 0],
    [9.49, 19.919, 1.874, PI / 2],
    [10.443, 12.218, 1.93, PI / 2],
    [6.509, 16.724, 1.247, 0],
    [1.656, 6.824, 1.123, 0],
    [8.47, 7.156, 1.399, 0],
    [13.47, 11.325, 1.163, PI / 2],
    [10.702, 26.439, 4.284, 0],
    [3.082, 25.468, 0.978, 0],
  ]) {
    const b = bin(x, z);
    for (let j = -2; j <= 2; j++) {
      let prev;
      for (let i = 0; i <= 14; i++) {
        const angle = (i * PI) / 14;
        const d = length * (i / 14 - 0.5),
          a = 0.114 * j + 0.079 * sin(angle * 2 + z);
        const u = x + cos(bearing) * d - sin(bearing) * a,
          v = z + sin(bearing) * d + cos(bearing) * a;
        if (!solid(round(u), round(v)) || distance(u, v, true) < 0.18) {
          prev = undefined;
          continue;
        }
        const k = b.p.length / 3,
          c = sand(u, v);
        for (const t of [-1, 0, 1]) {
          vertex(
            b,
            [
              u - sin(bearing) * t * 0.047,
              sandY + 0.002 + (t ? 0 : 0.016) * sin(angle),
              v + cos(bearing) * t * 0.047,
            ],
            up,
            shade(c, 1 + (t ? -0.31 : 0.37) * sin(angle)),
          );
        }
        if (prev !== undefined)
          for (let m = 0; m < 2; m++) {
            const a = prev + m,
              l = k + m;
            b.i.push(a, a + 1, l + 1, a, l + 1, l);
          }
        prev = k;
      }
    }
  }

  for (let j = 0; j < 3100; j++) {
    const x = random() * width - 0.5,
      z = random() * (height - 2) + 1.19;
    if (!solid(round(x), round(z)) || distance(x, z, true) < 0.153) continue;
    const k = 0.008 + random() ** 3 * 0.035,
      c = sand(x, z);
    face(
      [
        [x - k, sandY + 0.003, z],
        [x, sandY + 0.003, z + k * 0.67],
        [x + k, sandY + 0.003, z - k * 0.25],
      ],
      shade(c, random() < 0.35 ? 0.35 : 1.75),
      up,
    );
  }
  for (const [x, z] of [
    [6.49, 4.87],
    [1.82, 9.84],
    [4.916, 15.822],
    [12.287, 13.762],
    [8.21, 21.916],
    [14.7, 22.028],
    [2.452, 22.17],
    [4.051, 24.98],
    [7.23, 25.12],
  ]) {
    for (let j = 0; j < 12; j++) {
      const u = x + random() - 0.5,
        v = z + random() * 0.914 - 0.45;
      if (solid(round(u), round(v)) || distance(u, v, false) < 0.086) continue;
      const a = random() * tau,
        r = 0.034 + random() * 0.052;
      const p = (d, h, w) => [u + r * (d * cos(a) - w * sin(a)), h, v + r * (w * cos(a) + d * sin(a))];
      face(
        [p(-1, 0.005, 0), p(0.12, 0.009, 0.51), p(1, 0.022, 0), p(0.16, 0.009, -0.51)],
        [cedar, choose([poppy, gold]), straw, bronze],
      );
    }
  }

  // Indigo cloth below the plinth. Carry it under the whole viewport,
  // including the area behind the controls. Two widths keep the packed
  // coordinates in range without enlarging any of the hall's culling cells.
  const span = [...range(40, (i) => i / 3), 15, 18, 24, 45];
  // [z, jade thread weight]. The double border bows around the steps.
  const rows = [
    [-30.5],
    [-8.5],
    [-2.5],
    ...range(height / 2 + 1, (j) => [2 * j - 0.5]),
    [end + 0.8],
    [end + 1.4],
    [end + 1.46, 0.24],
    [end + 1.52],
    [end + 1.61],
    [end + 1.64, 0.16],
    [end + 1.67],
    [end + 2.5],
    [end + 4],
    [end + 7],
    [end + 12],
    [end + 20],
  ];
  for (const s of sides) {
    const xs = span.map((d) => middle + s * d),
      stride = xs.length;
    if (s < 0) xs.reverse();
    const b = bin((xs[0] + xs.at(-1)) / 2, exit / 2);
    for (const [j, [z, thread = 0]] of rows.entries())
      for (const [i, x] of xs.entries()) {
        const bow = exp(-0.19 * (x - gate) ** 2);
        const v = z + clamp(z - end) * (0.52 * bow + 0.08 * sin(x * 1.2));
        const d = max(0, abs(x - middle) - width / 2, -0.5 - v, v - end - 0.8 * bow);
        const fold = 0.12 * cos(x * 1.47 + sin(v * 0.83)) + 0.06 * sin(x * 4.1 + v * 2.3);
        const c = mix(ink, 0x293954, (1 - exp(-d * 1.42)) * exp(-d * 0.16));
        c.lerp(color(jade), thread);
        const k = vertex(b, [x, -0.65, v], up, shade(c, 0.85 + fold));
        if (i && j) b.i.push(k - stride - 1, k - 1, k, k - stride - 1, k, k - stride);
      }
  }

  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, side: T.DoubleSide });
  for (const { p, n, c, i } of bins.values()) {
    const g = new T.BufferGeometry();
    for (const [attribute, values] of [
      ["position", p],
      ["normal", n],
      ["color", c],
    ])
      g.setAttribute(attribute, new T.Float32BufferAttribute(values, 3));
    g.setIndex(i);
    const mesh = new T.Mesh(g, material);
    mesh.castShadow = mesh.receiveShadow = true;
    root.add(mesh);
  }
}
