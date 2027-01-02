// Dewford Town • a lee shore on the passage from Route 106 to Route 107.
export const name = "Dewford Town";
// Briney keeps his cottage rig. Object 4 (gfx 88) belongs to the moving overlay.
export const actors = { 1: 4, 2: 2, 3: 2, 4: 0, 5: 3 };

// Water, beach and banks are drawn by shoreline.mjs.
export const shore = {
  kind: "beach",
  keep: (x, z) => Math.hypot(x - 5.79, z - 11.14) < 1,
  bank: () => () => false,
  sand: (map) => (x, z) => !map.solid(x, z) && !map.water(x, z),
};

export default function dewford(brush, lay) {
  const { T, root, map, random, buildings } = brush;
  const { sin, cos, PI, abs, min, max, floor, hypot, exp } = Math;
  const tau = PI * 2;
  const range = (a, b) => a + (b - a) * random();
  const pick = (a) => a[floor(random() * a.length)];
  const smooth = T.MathUtils.smoothstep;
  const clamp = (x) => max(0, min(1, x));
  const ink = 0x273445,
    tar = 0x482f34,
    bark = 0x764437,
    cedar = 0xb9683c;
  const oak = 0xd38c4a,
    cane = 0xf6bc69,
    brass = 0xeaa643,
    pearl = 0xfff0c9;
  const marine = 0x194758,
    tide = 0x177581,
    jade = 0x39b5a4,
    rust = 0xc44334;
  const poppy = 0xf05c42,
    glass = 0x83d9db,
    chalk = 0xfff9df;

  // Keep detail in local, indexed batches. Field material 1 receives the
  // renderer's ground light, contacts and grain without casting onto itself.
  const colors = new Map(),
    cells = new Map();
  function pigment(c) {
    if (c.isColor) return c;
    if (!colors.has(c)) colors.set(c, new T.Color(c));
    return colors.get(c);
  }
  const mix = (a, b, t) => pigment(a).clone().lerp(pigment(b), t);
  const shade = (c, k) => pigment(c).clone().multiplyScalar(k);
  let cell;
  function at(x, z, ground = false) {
    const key = [floor((x + 0.5) / 5), floor((z + 0.5) / 5), +ground].join();
    if (!cells.has(key)) cells.set(key, { p: [], c: [], i: [], ground });
    cell = cells.get(key);
  }
  const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  function finish() {
    for (const { p, c, i, ground } of cells.values()) {
      if (!i.length) continue;
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
      g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
      g.setIndex(i);
      g.computeVertexNormals();
      const m = new T.Mesh(g, material);
      m.name = ground ? "Dewford • tide and strand" : "Dewford • village";
      if (ground) m.userData.fieldMaterial = 1;
      root.add(m);
    }
    cells.clear();
  }
  function pt(x, y, z, c, k = 1) {
    const { r, g, b } = pigment(c);
    cell.c.push(r * k, g * k, b * k);
    return cell.p.push(x, y, z) / 3 - 1;
  }
  const tri = (a, b, c) => cell.i.push(a, b, c);
  const quad = (a, b, c, d) => cell.i.push(a, b, c, a, c, d);
  function join(a, b, n) {
    for (let j = 0; j < n; j++) {
      const k = (j + 1) % n;
      quad(a + j, b + j, b + k, a + k);
    }
  }
  function lid(a, n, top = true) {
    for (let j = 2; j < n; j++) top ? tri(a, a + j, a + j - 1) : tri(a, a + j - 1, a + j);
  }
  // Bevels have separate top and side loops so that the middle of a wide
  // board stays flat in raking light. Bottom faces are generally buried.
  function board(x, y, z, w, h, d, c, r = 0.022) {
    const a = w / 2,
      b = d / 2,
      s = min(a * 0.65, b * 0.65, r),
      e = min(h * 0.38, r);
    const ring = (u, v, t, k) => {
      const i = pt(x - u, t, z - v, c, k);
      pt(x + u, t, z - v, c, k);
      pt(x + u, t, z + v, c, k);
      pt(x - u, t, z + v, c, k);
      return i;
    };
    const low = ring(a - s, b - s, y - h / 2, 0.48);
    const side = ring(a, b, y - h / 2 + e, 0.74);
    const rim = ring(a, b, y + h / 2 - e, 0.9);
    const high = ring(a - s, b - s, y + h / 2, 1.09);
    lid(low, 4, false);
    join(low, side, 4);
    join(side, rim, 4);
    join(rim, high, 4);
    lid(high, 4);
  }
  // Parallel-transport a cross section along bent trunks, rope and trim.
  function pipe(nodes, r, c, n = 7, closed = false) {
    const p = nodes.map((a) => new T.Vector3(...a)),
      count = p.length;
    const up = new T.Vector3(1, 0, 0),
      start = cell.p.length / 3;
    for (let j = 0; j < count; j++) {
      const t = p[closed ? (j + 1) % count : min(j + 1, count - 1)]
        .clone()
        .sub(p[closed ? (j + count - 1) % count : max(0, j - 1)])
        .normalize();
      if (abs(t.dot(up)) > 0.96) up.set(0, 1, 0);
      up.addScaledVector(t, -up.dot(t)).normalize();
      const v = up.clone().cross(t),
        a = cell.p.length / 3;
      const radius = Array.isArray(r) ? r[j] : r;
      for (let k = 0; k < n; k++) {
        const b = (tau * k) / n;
        const q = p[j]
          .clone()
          .addScaledVector(up, radius * cos(b))
          .addScaledVector(v, radius * sin(b));
        pt(q.x, q.y, q.z, Array.isArray(c) ? c[j] : c, 0.92 + 0.08 * cos(b));
      }
      if (j) join(a - n, a, n);
    }
    if (closed) join(start + (count - 1) * n, start, n);
    else {
      lid(start, n, false);
      lid(start + (count - 1) * n, n);
    }
  }
  const rod = (a, b, r, c, n) => pipe([a, b], r, c, n);
  function hoop(x, y, z, r, w, c, flat = false, n = 20) {
    pipe(
      Array.from({ length: n }, (_, j) => {
        const a = (j * tau) / n,
          v = r * sin(a);
        return [x + r * cos(a), y + (flat ? 0 : v), z + (flat ? v : 0)];
      }),
      w,
      c,
      6,
      true,
    );
  }
  function disc(x, y, z, r, d, c, n = 20) {
    rod([x, y, z - d * 0.5], [x, y, z + d * 0.5], r, c, n);
  }
  // Vary the radius of successive painted sections together to keep the
  // fractures in stone, the rims of pots and the belts on pilings aligned.
  function loft(x, y, z, w, h, d, profile, n = 8, rough = 0) {
    let start;
    for (const [t, s, c, k = 1] of profile) {
      const a = cell.p.length / 3;
      for (let j = 0; j < n; j++) {
        const b = (tau * j) / n + 0.17,
          f = sin(3 * b + x * 18 + z) + 0.55 * cos(5 * b + z * 16 + 0.5 * t);
        const r = s * (1 + rough * f);
        pt(
          x + w * (r * cos(b) + rough * t),
          y + h * (t + rough * 0.36 * s * f),
          z + d * r * sin(b),
          c,
          k * (1 + 0.053 * f),
        );
      }
      if (start !== undefined) join(start, a, n);
      else lid(a, n, false);
      start = a;
    }
    lid(start, n);
  }
  function fruit(x, y, z, w, h, d, c, n = 6) {
    loft(
      x,
      y,
      z,
      w,
      h,
      d,
      [
        [-1, 0.24, c, 0.45],
        [-0.2, 1, c, 0.8],
        [0.62, 0.8, c],
        [1, 0.24, c, 1.1],
      ],
      n,
    );
  }
  const curve = (nodes) => new T.CatmullRomCurve3(nodes.map(([x, z]) => new T.Vector3(x, 0, z)));
  function distance(x, z, nodes) {
    let best = Infinity;
    for (let i = 1; i < nodes.length; i++) {
      const [u, v] = nodes[i - 1],
        a = nodes[i][0] - u,
        b = nodes[i][1] - v;
      const t = clamp(((x - u) * a + (z - v) * b) / (a * a + b * b));
      best = min(best, (x - u - a * t) ** 2 + (z - v - b * t) ** 2);
    }
    return Math.sqrt(best);
  }

  // Low-water marks. 125 is Surf water; the 11c row on the east is sand.
  // The north channel lines up with x=71,72 on 106. Leave z=8,9 open all
  // the way east to 107. The inlet continues under the six pier tiles.
  const west = [
    [10.68, -0.5],
    [10.76, 0.65],
    [10.54, 2.5],
    [10.77, 4.38],
    [10.57, 5.91],
    [10.72, 7.25],
    [10.57, 8.52],
    [10.7, 10.25],
    [11.22, 10.62],
  ];
  const south = [
    [11.22, 10.62],
    [12.04, 10.69],
    [13.15, 10.54],
    [13.74, 10.42],
    [14.32, 9.77],
    [15.1, 9.63],
    [16.6, 9.79],
    [18.3, 9.57],
    [19.5, 9.67],
  ];
  const reef = [
    [12.97, -0.5],
    [12.98, 1.6],
    [12.99, 4.5],
    [13.06, 5.73],
    [13.46, 6.19],
    [15.31, 6.22],
    [16.01, 6.42],
    [16.34, 6.81],
    [17.43, 6.96],
    [19.5, 7],
  ];
  function along(nodes, t, axis) {
    for (let j = 1; j < nodes.length; j++) {
      const a = nodes[j - 1],
        b = nodes[j];
      if (t <= b[axis])
        return a[1 - axis] + (b[1 - axis] - a[1 - axis]) * clamp((t - a[axis]) / (b[axis] - a[axis]));
    }
    return nodes.at(-1)[1 - axis];
  }
  const swell = (x, z) =>
    0.48 * sin(2.9 * z + 1.3 * x + sin(3 * x)) + 0.32 * cos(5.4 * z - x * 0.85) + 0.2 * sin(z * 11 + x * 3.5);
  const beach = (x, z) => min(x - along(west, z, 1), along(south, x, 0) - z) + 0.055 * swell(x, z);
  const cliff = (x, z) => max(along(reef, z, 1) - x, z - along(reef, x, 0));
  const buildingsOnSand = [
    // center x, front z, width, depth
    [3, 3.31, 4.83, 2.76],
    [2.5, 10.32, 3.85, 2.77],
    [8.5, 8.32, 3.83, 2.77],
    [17.5, 14.32, 3.79, 2.76],
    [7.5, 16.31, 5.8, 2.77],
    [8, 17.34, 2.62, 1.08],
  ];
  for (const { x, z } of map.warps) buildings?.push([x, z]);
  const lanes = [
    [
      [3, 3.55],
      [3.4, 4.96],
      [5.52, 5.54],
      [7.22, 3.38],
      [7.94, -1],
    ],
    [
      [5.52, 5.54],
      [5.83, 8.51],
      [5.34, 10.81],
      [3.94, 11.73],
      [2.05, 11.36],
      [2, 10.37],
    ],
    [
      [5.42, 10.9],
      [7.34, 10.51],
      [8.18, 9.56],
      [8.04, 8.26],
    ],
    [
      [8.18, 9.56],
      [9.46, 9.11],
      [11.03, 9.04],
    ],
    [
      [5.36, 10.78],
      [4.04, 13.18],
      [3.8, 15.97],
      [4.9, 17.5],
      [6.31, 18.18],
      [8.14, 18.09],
    ],
    [
      [8.04, 17.39],
      [8.14, 18.09],
      [10.54, 17.94],
      [12.22, 16.47],
      [12.35, 14.14],
      [11.75, 11.42],
    ],
    [
      [12.32, 14.56],
      [14.15, 15.19],
      [16.05, 15.54],
      [17.07, 15.12],
      [17, 14.28],
    ],
    [
      [5.25, 11.33],
      [8.46, 12.09],
      [10.51, 12.18],
      [12.22, 12.04],
      [14.65, 11.18],
    ],
  ];
  const walk = (x, z) => min(...lanes.map((line) => distance(x, z, line)));
  const gardens = [
    [0.75, 10.24, 0.4],
    [4.21, 10.23, 0.52],
    [4.12, 7.92, 0.48],
    [6.81, 8.07, 0.56],
    [7.13, 5.99, 0.41],
    [10.04, 8.09, 0.35],
    [5.11, 3.12, 0.46],
    [0.88, 3.17, 0.59],
    [5.02, 16.26, 0.58],
    [5.62, 13.82, 0.65],
    [9.76, 13.97, 0.71],
    [10.51, 16.41, 0.48],
    [15.97, 14.08, 0.61],
    [18.45, 15.08, 0.49],
    [13.17, 18.24, 0.45],
    [15.03, 17.93, 0.41],
  ];
  const grove = (x, z) =>
    min(
      x + 0.41 - 0.43 * sin(z * 1.57),
      z < 5.5 ? x - 0.43 : 12,
      18.99 - z + 0.46 * cos(x * 0.91),
      x - z * 0.65 + 9.04,
      28.9 - x * 0.64 - z,
      hypot(x - 9.65, z - 5.23) - 0.7,
      hypot(x - 18.98, z - 16.47) - 0.78,
      ...gardens.map(([u, v, r]) => hypot(x - u, z - v) - r),
    );
  function surface(x, z) {
    const v = swell(x, z),
      b = beach(x, z),
      a = cliff(x, z);
    const dust =
      0.42 * sin(1.93 * x + v) * cos(1.39 * z - 0.7 * x) +
      0.23 * cos(3.1 * x + z * 3.06) +
      0.23 * v +
      0.12 * cos(19 * x - 14 * z);
    if (b > -0.24 && a > -0.21) {
      const depth = min(b, a),
        blue = smooth(depth + 0.34 * v, 0.12, 1.64);
      const c = mix(0x36d8cb, 0x1268b4, blue);
      c.lerp(pigment(0x158dd5), 0.38 + 0.29 * sin(x * 1.6 - z * 0.79 + v * 0.72));
      c.lerp(pigment(0x9cf4d0), 1 - smooth(b + 0.06 * v, 0.02, 0.82));
      c.lerp(pigment(0xd09a62), 1 - smooth(b, -0.22, 0.04));
      c.lerp(pigment(0x144562), 0.82 * (1 - smooth(a, -0.06, 0.62)));
      const pier = max(abs(x - 12) - 1.4, abs(z - 9.42) - 0.85);
      c.lerp(pigment(0x193e5c), 0.8 * (1 - smooth(pier, -0.23, 0.46)));
      return c.multiplyScalar(0.96 + 0.15 * v + 0.13 * dust);
    }
    if (a <= -0.21) return mix(0x52843b, 0x217257, 0.5 + dust * 0.46);
    const worn = walk(x, z) + 0.24 * dust;
    const rim = grove(x, z) + 0.39 * dust + 0.1 * sin(11 * x + 6 * z);
    const c = mix(0xe3a66a, 0xffdd99, smooth(worn, 0.16, 1.12));
    c.lerp(pigment(0xc68e52), 0.26 * exp(-((worn - 0.74) ** 2) * 14));
    c.lerp(pigment(0xd09a62), 1 - smooth(-b, 0.21, 0.58));
    c.lerp(pigment(0x9cbe48), 1 - smooth(rim, 0.02, 0.83));
    c.lerp(pigment(0x3e8b47), 1 - smooth(rim, -0.65, 0.12));
    let shadow = 1;
    for (const [u, v, w, d] of buildingsOnSand) {
      const h = hypot(max(0, abs(x - u) - w * 0.5), max(0, z - v, v - d - z));
      shadow = min(shadow, 0.44 + 0.56 * smooth(h, 0.04, 0.79));
    }
    for (const s of map.signs) shadow = min(shadow, 0.58 + 0.42 * smooth(hypot(x - s.x, z - s.z), 0, 0.54));
    return c.multiplyScalar(shadow * (0.946 + 0.159 * dust + 0.041 * sin(8 * x + 7 * z)));
  }
  function groundPatch(x, z, w, d, n, m, y, paint) {
    for (let j = 0; j <= m; j++)
      for (let i = 0; i <= n; i++) {
        const u = x + (w * (i + (i && i < n ? range(-0.25, 0.25) : 0))) / n;
        const v = z + (d * (j + (j && j < m ? range(-0.25, 0.25) : 0))) / m;
        const q = pt(u, y, v, paint(u, v));
        // The shore draws the water.
        if (i && j && !(x > -1 && x < 19 && z > -1 && z < 19 && beach(u, v) > -0.45 && cliff(u, v) > -0.3))
          quad(q - n - 2, q - 1, q, q - n - 1);
      }
  }
  for (let x = -0.5; x < 19.5; x += 5)
    for (let z = -0.5; z < 19.5; z += 5) {
      at(x + 2.5, z + 2.5, true);
      groundPatch(x, z, 5, 5, 36, 36, 0, surface);
    }

  // Use this map's outdoor terrain pass for the distance apron. The stock
  // meadow would place a second opaque floor at y=0 and gravel *above* the
  // channel. Connected banks sit below any streamed neighbour's own ground.
  function horizon() {
    const sandbar = [
      [10.68, 0.5],
      [10.59, 1.38],
      [8.69, 2.64],
      [8.33, 4.57],
      [5.68, 5.76],
      [5.16, 7.06],
      [0.13, 7.69],
      [-2.07, 9.36],
      [-15.5, 10.8],
    ];
    function offshore(x, z) {
      const v = swell(x, z),
        ripple = 0.068 * v + 0.054 * sin(x * 4 + z * 5);
      // Seen from the end of the jetty the northern beach bends west
      // twice. Keep the shoal on the correct side of the channel.
      const north = z <= -0.5;
      const d = north
        ? min(x - along(sandbar, -z, 1), 12.97 + 0.59 * (-z - 0.5) - x)
        : min(z - 7 + 0.73 * max(0, x - 24), 9.67 - z + 0.58 * max(0, x - 24));
      const sea = d + ripple;
      const open = north ? smooth(-z, 6.4, 10.5) : smooth(x, 24.5, 28);
      const c = mix(0x64dfd0, 0x116abf, smooth(sea + 0.23 * v, 0, 1.61));
      c.lerp(pigment(0xe7fff0), 1 - smooth(abs(sea - 0.081), 0, 0.21));
      if (sea < 0) {
        const sand = north ? x < 12.8 : z > 9;
        c.lerp(pigment(sand ? 0xffd691 : 0x518947), smooth(-sea, 0, 0.39));
        if (north && x < 3)
          c.lerp(pigment(0x529241), smooth(2.7 - x, 0.18, 1.01) * (1 - smooth(-z, 1.3, 3.3)));
      }
      return c.lerp(pigment(0x227dbd), open).multiplyScalar(1 + 0.127 * v + 0.05 * sin(9 * z + 2 * x));
    }
    for (const [x, z, w, d] of [
      [-15.5, -0.5, 15, 20],
      [-15.5, 19.5, 35, 15],
      [-15.5, -20.5, 15, 20],
      [-0.5, -20.5, 20, 20],
      [19.5, -20.5, 15, 20],
      [19.5, -0.5, 15, 20],
      [19.5, 19.5, 15, 15],
    ]) {
      const north = z < -0.5,
        east = x > 19;
      at(x + w / 2, z + d / 2, true);
      const n = north && x === -0.5 ? 109 : 32,
        m = east && z === -0.5 ? 109 : north ? 63 : 32;
      groundPatch(x, z, w, d, n, m, north || east ? -0.046 : 0, (u, v) => {
        if (north || east) {
          const c = offshore(u, v);
          const gap = max(-0.5 - v, u - 19.5);
          if (gap < 1.11 && u >= -0.5 && v <= 19.5) {
            c.lerp(surface(min(u, 19.5), max(v, -0.5)), 1 - smooth(gap, 0, 1.11));
          }
          return c;
        }
        const edge = max(-0.5 - u, v - 19.5);
        const c = mix(0x24765a, 0x86b63e, 0.5 + 0.46 * swell(u, v));
        return edge >= 1.3 ? c : c.lerp(surface(max(-0.5, u), min(19.5, v)), 1 - smooth(edge, 0, 1.3));
      });
    }
    finish();
  }
  if (brush.terrain) brush.terrain = horizon;

  // The wooded headland is inaccessible from the water. Stack tilted slabs
  // on the landward side of the 17a / 182 / 079 wall, never in the channel.
  const headland = curve(reef);
  for (let j = 0; j <= 22; j++) {
    const t = j / 22,
      p = headland.getPointAt(t),
      f = headland.getTangentAt(t);
    const x = min(19.16, p.x + 0.38 * f.z),
      z = max(-0.13, p.z - 0.38 * f.x);
    at(x, z);
    const h = range(0.83, 1.25);
    const [a, b] = lay.hug(x, z, -0.12 + range(-0.16, 0.12));
    lay.rock({ x: a, z: b, h: h * range(0.55, 1.15), r: range(0.34, 0.6), warm: 0.55 });
    if (j > 0 && j < 22) {
      const u = x - 0.34 * f.z,
        v = z + 0.34 * f.x;
      lay.rock({ x: u, z: v, h: range(0.3, 0.6), r: range(0.2, 0.34), warm: 0.55 });
      for (let k = 0; k < 5; k++) {
        const a = range(0, tau);
        fruit(
          u + 0.17 * cos(a),
          range(0.052, 0.16),
          v + 0.16 * sin(a),
          0.04,
          0.051,
          0.035,
          pick([pearl, 0xdc9872, 0xc7ceb4]),
          5,
        );
      }
    }
  }
  for (let z = 0; z < map.height; z++)
    for (let x = 0; x < map.width; x++) {
      if (map.tile(x, z) !== 0xe2) continue;
      at(x, z);
      lay.rock({ x: x - 0.038, z, h: 0.75, r: 0.42, warm: 0.35 });
      lay.rock({ x: x + 0.26, z: z + 0.24, h: 0.28, r: 0.18, warm: 0.35 });
    }

  // Cross-laid sun-bleached planks, split grain, plugged nails and tarred
  // piles. Leave the whole north side between the end posts for boarding.
  function buoy(x, y, z, r) {
    hoop(x, y, z, r, r * 0.31, pearl, false, 32);
    for (let k = 0; k < 4; k++) {
      const line = [];
      for (let i = -2; i <= 2; i++) {
        const a = (k * PI) / 2 + i * 0.164;
        line.push([x + r * cos(a), y + r * sin(a), z]);
      }
      pipe(line, r * 0.334, poppy, 8);
    }
  }
  function cord(a, b, sag, r, c) {
    const points = [];
    for (let j = 0; j <= 10; j++) {
      const t = j / 10;
      points.push([
        a[0] + (b[0] - a[0]) * t,
        a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t),
        a[2] + (b[2] - a[2]) * t,
      ]);
    }
    pipe(points, r, c, 6);
  }
  function fleck(x, y, z, w, d, c, slant = 0) {
    const q = pt(x - w, y, z - slant, c, 0.78);
    pt(x - w * 0.17, y, z + d, c);
    pt(x + w, y, z + slant, c, 0.9);
    pt(x + w * 0.23, y, z - d, c);
    quad(q, q + 1, q + 2, q + 3);
  }
  function pier() {
    at(12, 9, true);
    board(11.94, 0.007, 9.41, 2.87, 0.02, 1.64, tar);
    for (let i = 0; i < 12; i++) {
      const x = 10.624 + 0.239 * i,
        len = range(1.66, 1.76);
      const c = pick([0xc48552, 0xd1975f, 0xdeb16e, 0xbb8051, 0xcd966a, 0xdca36b]);
      board(x, 0.036, 9.41, 0.231, 0.056, len, c, 0.014);
      for (let k = 0; k < 9; k++) {
        const z = range(8.82, 10.01),
          d = range(0.043, 0.253);
        fleck(
          x + range(-0.093, 0.093),
          0.067,
          z,
          range(0.004, 0.014),
          d,
          shade(c, random() < 0.5 ? 0.69 : 1.33),
          0.024,
        );
      }
      for (const z of [8.73, 10.09])
        for (const dx of [-0.061, 0.061]) fleck(x + dx, 0.07, z, 0.019, 0.021, ink);
    }
    at(12, 9.6);
    board(11.99, 0.036, 10.274, 2.88, 0.069, 0.077, bark);
    board(13.396, 0.031, 9.42, 0.064, 0.068, 1.74, cedar);
    function pile(x, z, h) {
      loft(
        x,
        -0.08,
        z,
        0.093,
        h + 0.08,
        0.093,
        [
          [0, 1, ink],
          [0.32, 1.1, bark],
          [0.66, 0.96, cedar],
          [0.74, 1.13, marine],
          [0.86, 1.13, marine],
          [0.88, 1.03, oak],
          [1, 0.89, cane],
        ],
        10,
        0.045,
      );
      for (let i = 0; i < 3; i++)
        hoop(x, h * 0.55 + i * 0.03, z, 0.102, 0.018, i === 1 ? 0xd59452 : 0xf0c683, true, 10);
      hoop(x, h + 0.003, z, 0.051, 0.007, cedar, true, 10);
    }
    for (const x of [10.77, 13.3]) pile(x, 8.684, 0.34);
    for (const x of [10.79, 12.12, 13.32]) pile(x, 10.234, 0.54);
    for (const [x, u] of [
      [10.79, 12.12],
      [12.12, 13.32],
    ]) {
      cord([x, 0.39, 10.24], [u, 0.39, 10.24], 0.187, 0.022, cane);
      cord([x, 0.36, 10.24], [u, 0.36, 10.24], 0.19, 0.012, bark);
    }
    buoy(12.72, 0.244, 10.31, 0.195);
    for (let k = 0; k < 4; k++)
      hoop(11.21, 0.073 + k * 0.019, 9.985, 0.114 + k * 0.013, 0.015, cane, true, 14);
    pipe(
      [
        [11.24, 0.087, 9.96],
        [11.46, 0.07, 9.97],
        [11.64, 0.07, 10.07],
        [11.8, 0.073, 10.01],
        [12.08, 0.15, 10.22],
        [12.12, 0.32, 10.24],
      ],
      0.015,
      0xd7a868,
      5,
    );
    for (const x of [11.26, 12.79]) {
      board(x, 0.084, 8.675, 0.192, 0.057, 0.091, marine);
      rod([x - 0.118, 0.147, 8.675], [x + 0.118, 0.147, 8.675], 0.026, ink);
      for (const side of [-1, 1])
        rod([x + side * 0.04, 0.099, 8.675], [x + side * 0.065, 0.15, 8.675], 0.022, ink);
    }
  }
  pier();

  // A shadowed edge and a thin bevel of sun on the leading face of each tile.
  function panel(a, b, c, d, color, k = [1, 1, 1, 1]) {
    quad(pt(...a, color, k[0]), pt(...b, color, k[1]), pt(...c, color, k[2]), pt(...d, color, k[3]));
  }
  function lantern(x, y, z) {
    rod([x, y + 0.17, z - 0.23], [x, y + 0.17, z], 0.029, tar);
    loft(
      x,
      y,
      z,
      0.089,
      0.154,
      0.089,
      [
        [-1, 0.32, tar],
        [-0.8, 1, brass],
        [-0.61, 0.81, 0xffb238],
        [0.23, 0.92, 0xfff296],
        [0.56, 1.23, marine],
        [0.98, 0.36, marine],
      ],
      8,
    );
    for (const s of [-1, 1])
      rod([x + s * 0.068, y - 0.108, z + 0.055], [x + s * 0.073, y + 0.062, z + 0.055], 0.009, bark, 5);
  }
  function bell(x, y, z, r) {
    loft(
      x,
      y,
      z,
      r,
      r,
      r,
      [
        [0, 1, bark],
        [0.16, 1.07, cane],
        [0.34, 0.8, brass],
        [0.82, 0.6, 0xd48732],
        [1, 0.44, brass],
        [1.21, 0.14, cane],
      ],
      14,
    );
    fruit(x, y - 0.035, z, r * 0.23, r * 0.26, r * 0.23, brass);
  }
  function pennants(a, b) {
    cord(a, b, 0.26, 0.015, tar);
    for (let j = 1; j < 10; j++) {
      const t = j / 10,
        x = a[0] + (b[0] - a[0]) * t,
        y = a[1] - 1.04 * t * (1 - t),
        z = a[2];
      const c = [poppy, cane, jade, pearl][j % 4];
      const i = pt(x - 0.101, y + 0.014 - 0.11 * (t - 0.5), z, c, 0.74);
      pt(x + 0.046, y - 0.23, z + 0.084, c);
      pt(x + 0.103, y + 0.014 + 0.11 * (t - 0.5), z, c, 0.88);
      pt(x, y - 0.06, z + 0.059, c, 1.17);
      tri(i, i + 1, i + 3);
      tri(i + 3, i + 1, i + 2);
      tri(i, i + 3, i + 2);
    }
  }
  function shutter(x, y, z, w, c) {
    board(x, y, z, w, 0.875, 0.062, marine);
    for (let i = -3; i <= 3; i++) {
      const b = y + i * 0.103;
      panel(
        [x - w * 0.43, b - 0.052, z + 0.067],
        [x + w * 0.43, b - 0.052, z + 0.067],
        [x + w * 0.43, b + 0.043, z + 0.036],
        [x - w * 0.43, b + 0.043, z + 0.036],
        c,
        [1.18, 1.1, 0.6, 0.63],
      );
    }
  }
  function windowBay(x, y, z, w, h, trim = pearl) {
    board(x, y, z, w + 0.125, h + 0.133, 0.09, bark);
    board(x, y, z + 0.052, w + 0.068, h + 0.071, 0.054, trim);
    board(x, y, z + 0.08, w, h, 0.05, marine);
    const a = x - w * 0.445,
      b = x + w * 0.445,
      u = y - h * 0.431,
      v = y + h * 0.431;
    panel(
      [a, u, z + 0.108],
      [b, u, z + 0.108],
      [b, v, z + 0.108],
      [a, v, z + 0.108],
      glass,
      [1.19, 1.12, 0.31, 0.22],
    );
    for (const [s, t] of [
      [0.11, 0.13],
      [0.61, 0.072],
    ]) {
      const l = a + (b - a) * s;
      panel(
        [l, y - 0.16 * h, z + 0.114],
        [l + w * t, y - 0.16 * h, z + 0.114],
        [l + w * (t + 0.177), v, z + 0.114],
        [l + w * 0.177, v, z + 0.114],
        0xc6f2e7,
        [0.49, 0.55, 0.71, 0.79],
      );
    }
    board(x, y, z + 0.124, 0.045, h, 0.047, trim, 0.01);
    board(x, y + h * 0.11, z + 0.123, w, 0.04, 0.047, trim, 0.01);
    board(x, y - h * 0.54, z + 0.104, w + 0.19, 0.089, 0.24, trim);
  }
  function entry(x, z, c, hall = false) {
    board(x, 0.888, z, 1.116, 1.817, 0.14, tar, 0.04);
    board(x, 0.871, z + 0.081, 0.961, 1.679, 0.063, ink);
    for (let j = 0; j < 6; j++) {
      const a = x + (j - 2.5) * 0.143;
      board(a, 0.857, z + 0.122, 0.138, 1.524, 0.05, shade(c, range(0.78, 1.08)), 0.008);
      for (let k = 0; k < 3; k++) {
        const y = range(0.25, 0.93),
          dx = range(-0.047, 0.047);
        const p = pt(a + dx, y, z + 0.148, cedar);
        pt(a + dx + 0.014, y + 0.023, z + 0.149, c);
        pt(a + dx + 0.005, y + range(0.09, 0.35), z + 0.148, cane);
        tri(p, p + 1, p + 2);
      }
    }
    for (const side of [-1, 1]) {
      board(x + side * 0.517, 0.91, z + 0.111, 0.11, 1.814, 0.105, oak);
      for (const y of [0.32, 1.41]) {
        board(x + side * 0.349, y, z + 0.163, 0.211, 0.072, 0.031, marine);
        fruit(x + side * 0.299, y, z + 0.19, 0.018, 0.018, 0.018, cane);
      }
      if (side === 1 || hall)
        fruit(x + side * (hall ? 0.098 : 0.316), 0.755, z + 0.205, 0.048, 0.052, 0.063, brass);
    }
    if (hall) board(x, 0.871, z + 0.152, 0.031, 1.6, 0.038, bark);
    for (const y of [0.19, 0.599, 1.587]) board(x, y, z + 0.163, 0.93, 0.076, 0.053, hall ? oak : cane);
    disc(x, 1.139, z + 0.176, 0.231, 0.068, marine);
    disc(x, 1.139, z + 0.218, 0.178, 0.031, glass);
    hoop(x, 1.139, z + 0.23, 0.197, 0.023, brass);
    for (const d of [-1, 1])
      rod(
        [x - 0.124, 1.139 + d * 0.124, z + 0.24],
        [x + 0.124, 1.139 - d * 0.124, z + 0.24],
        0.012,
        pearl,
        5,
      );
    board(x, 1.739, z + 0.117, 1.222, 0.127, 0.237, bark);
    board(x, 1.808, z + 0.124, 1.32, 0.067, 0.279, cane);
  }

  function tiledRoof(x, z, width, palette) {
    const y = 1.956,
      peak = y + 1.096,
      half = width / 2;
    // The break in pitch at the bottom kicks the eave up away from the door.
    const height = (t) => peak - 1.38 * t + 0.282 * t * t;
    board(x, y - 0.049, z, width, 0.201, 3.035, tar, 0.043);
    for (const s of [-1, 1]) {
      const u = x + s * (half - 0.071);
      const a = pt(u, y, z - 1.491, cedar, 0.61);
      pt(u, peak, z, oak);
      pt(u, y, z + 1.491, cedar, 0.58);
      s === 1 ? tri(a, a + 1, a + 2) : tri(a, a + 2, a + 1);
      for (let j = -2; j <= 2; j++) {
        const v = z + 0.335 * j;
        board(u + s * 0.018, y + 0.064, v, 0.094, 0.17, 0.101, cane);
      }
      for (const f of [-1, 1]) {
        const rail = [];
        for (let k = 0; k <= 6; k++) rail.push([u, height(k / 6) + 0.092, z + f * k * 0.255]);
        pipe(rail, 0.072, palette[0], 9);
      }
    }
    for (const s of [-1, 1]) {
      const n = Math.round(width / 0.31),
        step = width / n;
      board(x, y - 0.02, z + s * 1.522, width, 0.14, 0.119, palette[0]);
      board(x, y - 0.076, z + s * 1.552, width - 0.02, 0.047, 0.111, cane);
      for (let i = 0; i < 6; i++) {
        const t = i / 6,
          end = (i + 1) / 6;
        for (let j = 0; j < n; j++) {
          const u = x - half + j * step;
          const c = mix(pick(palette.slice(1)), 0x97d9d8, range(0.038, 0.161));
          const a = cell.p.length / 3;
          for (let row = 0; row < 3; row++)
            for (let k = 0; k < 5; k++) {
              const f = k * 0.25,
                crown = sin(PI * f),
                d = row === 0 ? t : end;
              const h = [0.034, 0.091, 0.011][row] + crown * 0.074;
              const v = z + s * (d * 1.53 + (row ? 0.021 : 0) + 0.022 * crown);
              pt(u + f * step, height(d) + h, v, c, [0.59, 1.18, 0.43][row] * (0.69 + crown * 0.42));
            }
          for (let q = a; q < a + 10; q++)
            if ((q - a) % 5 !== 4) {
              if (s === 1) quad(q, q + 5, q + 6, q + 1);
              else quad(q, q + 1, q + 6, q + 5);
            }
          // Small chips in the glaze and pale, worn lips on the pan tiles.
          if (s === 1 && (j * 13 + i * 7) % 5 !== 0) {
            const q = a + 6 + ((j + i) % 2);
            const lip = (k) => cell.p.slice(k * 3, k * 3 + 3);
            const p = lip(q),
              b = lip(q + 1);
            const weather = (i * 3 + j * 7) % 11 === 0;
            const start = pt(p[0], p[1], p[2] + 0.004, c, 1.44);
            pt(b[0], b[1], b[2] + 0.004, c, 1.21);
            pt(b[0] - 0.041, b[1] - (weather ? 0.041 : 0.012), b[2] + 0.005, weather ? cane : 0x76adbc);
            tri(start, start + 2, start + 1);
          }
        }
      }
    }
    const segments = Math.round(width / 0.43);
    for (let j = 0; j < segments; j++) {
      const u = x - half + (width * j) / segments;
      rod(
        [u, peak + 0.061, z],
        [u + width / segments, peak + 0.061, z],
        [0.115, 0.093],
        palette[1 + (j % 2)],
        10,
      );
    }
    for (const s of [-1, 1]) fruit(x + s * (half - 0.045), peak + 0.102, z, 0.105, 0.158, 0.113, brass);
  }
  function belfry(x, z) {
    board(x, 2.872, z, 0.751, 0.561, 0.709, marine, 0.045);
    board(x, 3.16, z, 0.899, 0.16, 0.845, marine, 0.074);
    for (const s of [-1, 1])
      for (const t of [-1, 1]) board(x + 0.32 * s, 3.51, z + 0.294 * t, 0.089, 0.65, 0.089, oak);
    bell(x, 3.326, z, 0.23);
    board(x, 3.819, z, 0.908, 0.099, 0.846, cane);
    loft(
      x,
      3.834,
      z,
      0.645,
      0.446,
      0.645,
      [
        [0, 1, marine],
        [0.22, 0.927, tide],
        [0.48, 0.557, jade],
        [1, 0.119, tide],
      ],
      8,
    );
    fruit(x, 4.32, z, 0.091, 0.12, 0.091, brass);
    rod([x, 4.22, z], [x, 4.939, z], 0.023, brass);
    fruit(x, 4.975, z, 0.052, 0.062, 0.052, brass);
    for (let k = 0; k <= 8; k++) {
      const t = k / 8,
        v = z + 0.086 * sin(t * 7),
        y = 4.91 - 0.14 * t + 0.054 * sin(6 * t);
      const a = pt(x - t * 0.87, y, v, k < 3 ? cane : poppy);
      pt(x - t * 0.87, y - (1 - t * 0.89) * 0.351, v + 0.019, k < 3 ? pearl : rust);
      if (k) quad(a - 2, a, a + 1, a - 1);
    }
  }
  function dormer(x, z) {
    // Rounded sea-glass attic light under a copper eyebrow.
    const y = 2.618;
    board(x, y - 0.172, z - 0.188, 0.785, 0.44, 0.469, cedar, 0.054);
    disc(x, y, z - 0.073, 0.381, 0.294, oak);
    disc(x, y, z + 0.087, 0.314, 0.047, pearl);
    disc(x, y, z + 0.125, 0.262, 0.061, marine);
    disc(x, y, z + 0.165, 0.209, 0.034, glass);
    hoop(x, y, z + 0.183, 0.227, 0.024, brass);
    board(x, y, z + 0.192, 0.04, 0.452, 0.042, pearl);
    board(x, y, z + 0.192, 0.437, 0.041, 0.041, pearl);
    for (let i = 0; i <= 12; i++) {
      const a = (PI * i) / 12;
      const u = x + 0.425 * cos(a),
        h = y + 0.422 * sin(a);
      const q = pt(u, h, z - 0.581, marine);
      pt(u, h, z + 0.19, tide);
      if (i) quad(q - 2, q, q + 1, q - 1);
    }
    pipe(
      Array.from({ length: 13 }, (_, i) => [
        x + 0.425 * cos((PI * i) / 12),
        y + 0.422 * sin((PI * i) / 12),
        z + 0.197,
      ]),
      0.052,
      cane,
      8,
    );
    board(x, y - 0.319, z + 0.071, 0.921, 0.086, 0.291, marine);
  }
  function cottage(x, z, door, hall = false) {
    at(x, z);
    const start = cell.p.length;
    const w = hall ? 4.768 : 3.77,
      front = z + 0.158,
      rear = z - 2.445;
    const sea = x > 15,
      trim = sea ? 0x258d88 : 0x347698;
    board(x, 0.993, z - 1.136, w, 1.916, 2.602, 0xffe7bc, 0.078);
    board(x, 0.136, z - 1.139, w + 0.079, 0.256, 2.683, bark, 0.046);
    // Lime-washed lap siding, warm salt stains below the sills.
    for (let k = 0; k < 8; k++) {
      const y = 0.343 + 0.193 * k;
      board(x, y, front, w - 0.066, 0.19, 0.079, mix(0xdbaf7d, 0xffefc9, clamp(k * 0.33)), 0.011);
    }
    for (let j = 0; j < Math.round(w / 0.298); j++) {
      const n = Math.round(w / 0.298);
      board(
        x + w * ((j + 0.5) / n - 0.5),
        0.18,
        front + 0.059,
        w / n - 0.01,
        range(0.198, 0.278),
        0.162,
        pick([0x926556, 0xb08065, 0xc19070]),
        0.025,
      );
    }
    for (const s of [-1, 1]) {
      const u = x + s * (w / 2 - 0.094);
      for (const v of [rear + 0.06, front]) {
        board(u, 0.984, v, 0.201, 1.927, 0.217, cedar);
        board(u, 0.24, v, 0.251, 0.444, 0.27, marine, 0.033);
        for (const y of [0.463, 1.686]) board(u, y, v, 0.236, 0.085, 0.244, cane);
      }
      board(x + s * (w * 0.5 - 0.02), 0.437, z - 1.123, 0.132, 0.146, 2.581, oak);
      for (let j = 0; j < 6; j++)
        board(x + s * w * 0.5, 1.223, z - 1.78 + j * 0.231, 0.047, 0.79, 0.178, j % 3 === 0 ? trim : marine);
      board(x + s * w * 0.5, 1.191, z - 1.197, 0.075, 0.046, 1.427, cane);
      rod([u, 1.32, front + 0.089], [u - s * 0.456, 1.819, front + 0.089], 0.052, cedar, 6);
    }
    board(x, 1.824, front + 0.033, w, 0.123, 0.224, cedar);
    entry(door, z + 0.187, sea ? 0x279095 : hall ? 0xd48239 : oak, hall);
    lantern(door - 0.743, 1.403, front + 0.259);
    for (const u of hall ? [x - 1.348, x + 1.348] : [x + 0.79]) {
      const width = hall ? 0.82 : 1;
      windowBay(u, 1.13, front + 0.061, width, 0.804);
      for (const s of [-1, 1]) shutter(u + s * (width / 2 + 0.202), 1.13, front + 0.142, 0.252, trim);
      planter(u, 0.511, front + 0.221, width + 0.12, sea);
    }
    tiledRoof(
      x,
      z - 0.99,
      hall ? 4.99 : sea ? 3.948 : 4.024,
      sea ? [marine, 0x287695, 0x298ba5, 0x339ca5] : [marine, 0x275981, 0x3776a2, 0x448ab1],
    );
    if (hall) {
      belfry(x, z - 0.763);
      for (const s of [-1, 1]) {
        for (const d of [0.14, 2.19]) {
          const u = x + s * d;
          rod([u, 1.988, z + 0.429], [u, 2.074, z + 0.682], 0.027, brass);
        }
        pennants([x + s * 0.14, 2.074, z + 0.682], [x + s * 2.19, 2.074, z + 0.682]);
      }
      board(1.489, 0.48, 0.09, 1.774, 0.884, 0.691, cedar, 0.07);
      board(1.489, 0.949, 0.09, 1.847, 0.125, 0.721, trim);
      for (let j = 0; j < 7; j++) shrub(0.78 + 0.238 * j, 1, 0.093, 0.42);
    } else if (sea) {
      for (let j = 0; j < 5; j++) {
        const x0 = x + 1.079,
          v = z - 1.257,
          y = 3.041 + 0.133 * j;
        const w = j % 2 ? 0.143 : 0.237;
        board(x0 - w / 2, y, v, 0.422 - w, 0.128, 0.391, j % 2 ? cedar : 0xc57653);
        board(x0 + (0.422 - w) / 2, y, v, w - 0.008, 0.128, 0.391, j % 2 ? 0xc56d4f : 0xb05e3e);
      }
      board(x + 1.079, 3.678, z - 1.257, 0.53, 0.131, 0.487, pearl);
      board(x + 1.079, 3.748, z - 1.257, 0.307, 0.023, 0.287, ink);
      // A pair of painted surfboards tucked against the seaward shutter.
      for (const s of [-1, 1]) {
        const u = x - 1.39 + 0.156 * s;
        const h = s > 0 ? 1.19 : 1.482;
        loft(
          u,
          0.016,
          z + 0.399,
          0.152,
          h,
          0.076,
          [
            [0, 0.38, pearl],
            [0.17, 0.87, trim],
            [0.62, 1, s > 0 ? poppy : jade],
            [0.684, 0.988, pearl],
            [0.751, 0.917, cane],
            [0.858, 0.69, pearl],
            [1, 0.087, trim],
          ],
          9,
        );
      }
    } else {
      dormer(door, z - 0.169);
      buoy(7.109, 0.674, z + 0.35, 0.224);
      for (let j = 0; j < 5; j++) {
        const u = 9.8 + j * 0.131,
          y = 0.348 + 0.043 * cos(2 * j);
        cord([u - 0.033, 1.84, z + 0.38], [u, 1.84 - y, z + 0.431], 0.05, 0.01, oak);
        fruit(u, 1.84 - y, z + 0.431, 0.059, 0.087, 0.063, [poppy, pearl, jade][j % 3]);
      }
    }
    setback(start, z, false);
  }

  // The rear roof tiles in the cartridge overhang walkable cells. Shorten
  // the rear pitch, rolling the clinic canopy down away from the camera.
  function setback(start, z, clinic) {
    for (let i = start; i < cell.p.length; i += 3) {
      const t = clamp((z - cell.p[i + 2] - 1) / 1.51);
      cell.p[i + 2] += (clinic ? 0.602 : 0.52) * t;
      cell.p[i + 1] -= (clinic ? 0.891 : 0.179) * t * t * smooth(cell.p[i + 1], 0.4, 2.68);
    }
  }

  // Standing-seam roofs. Cross sections run across the clinic, then turn a
  // quarter turn on the longer training hall to keep its back eave low.
  function vault(x, z, span, length, rise, clinic) {
    const base = 1.9,
      face = clinic ? 0xb02e3f : marine,
      edge = clinic ? 0xe34039 : 0xd6832e;
    const pos = (u, y, v) => (clinic ? [x + u, y, z + v] : [x - v, y, z + u]);
    const sample = (i, v, h = 0) => {
      const a = (i / 16 - 0.5) * 2.72;
      return pos(span * 0.51 * sin(a), base + (rise * (cos(a) - 0.2)) / 0.8 + h, v);
    };
    const n = clinic ? 8 : 15,
      len = length / n;
    for (let j = 0; j < n; j++) {
      const l = j * len - length / 2;
      const c = pick(
        clinic ? [0xd5303b, 0xde3739, 0xe6453b, 0xf2523c] : [0xd98026, 0xeea330, 0xf7b239, 0xe59729],
      );
      for (let i = 0; i <= 16; i++) {
        const k = 1 - 0.21 * (abs(i - 8) / 8) ** 2;
        const a = pt(...sample(i, l), c, k * 0.83);
        pt(...sample(i, l + len), c, k * 1.07);
        if (i) quad(a - 2, a - 1, a + 1, a);
      }
      pipe(
        Array.from({ length: 17 }, (_, i) => sample(i, l, 0.012)),
        0.025,
        j % 4 === 0 ? cane : shade(edge, 1.22),
        6,
      );
    }
    for (const s of [-1, 1]) {
      const v = (s * length) / 2;
      const a = pt(...pos(0, base, v), face);
      for (let i = 0; i <= 16; i++) {
        const q = pt(...sample(i, v), face, 1.29 - abs(i - 8) * 0.065);
        if (i) s === 1 ? tri(a, q, q - 1) : tri(a, q - 1, q);
      }
      for (const [offset, r, c] of [
        [0.016, 0.085, face],
        [0.086, 0.042, clinic ? pearl : cane],
      ]) {
        pipe(
          Array.from({ length: 17 }, (_, i) => sample(i, v + s * offset)),
          r,
          c,
          8,
        );
      }
      rod(
        pos(0.49 * span * s, base, -length * 0.506),
        pos(0.49 * span * s, base, length * 0.506),
        0.08,
        face,
        10,
      );
    }
  }
  function letters(word, x, y, z, h, c) {
    // Each stroke is a separate cast strip raised off its enamel backing.
    const strokes = {
      G: [
        [
          [0.68, 0.82],
          [0.51, 1],
          [0.16, 1],
          [0, 0.82],
          [0, 0.18],
          [0.16, 0],
          [0.68, 0],
          [0.68, 0.457],
          [0.347, 0.457],
        ],
      ],
      Y: [
        [
          [0, 1],
          [0.34, 0.54],
          [0.68, 1],
        ],
        [
          [0.34, 0.54],
          [0.34, 0],
        ],
      ],
      M: [
        [
          [0, 0],
          [0, 1],
          [0.34, 0.47],
          [0.68, 1],
          [0.68, 0],
        ],
      ],
    };
    for (let i = 0; i < word.length; i++)
      for (const line of strokes[word[i]]) {
        pipe(
          line.map(([u, v]) => [
            x + h * ((i - (word.length - 1) * 0.5) * 1.06 + u - 0.34),
            y + h * (v - 0.5),
            z,
          ]),
          h * 0.094,
          c,
          7,
        );
      }
  }
  function heart(x, y, z, r) {
    const shape = new T.Shape();
    shape.moveTo(0, 0.42);
    shape.bezierCurveTo(-0.44, 1.14, -1.36, 0.52, -0.74, -0.21);
    shape.quadraticCurveTo(-0.49, -0.53, 0, -0.91);
    shape.quadraticCurveTo(0.49, -0.53, 0.74, -0.21);
    shape.bezierCurveTo(1.36, 0.52, 0.44, 1.14, 0, 0.42);
    // Roll the dark enamel edge up to a convex, coral face.
    const peak = pt(x, y, z + 0.21 * r, 0xff5648);
    let edge, face;
    for (const { x: u, y: v } of shape.getPoints(6)) {
      const a = pt(x + r * u, y + r * v, z, 0x9d2840);
      const b = pt(x + 0.9 * r * u, y + 0.9 * r * v, z + 0.14 * r, 0xf03642, 1 + 0.32 * v);
      if (edge !== undefined) {
        quad(edge, a, b, face);
        tri(peak, face, b);
      }
      edge = a;
      face = b;
    }
    fruit(x - 0.49 * r, y + 0.46 * r, z + 0.17 * r, 0.158 * r, 0.073 * r, 0.05 * r, chalk);
  }
  function clinicEmblem(x, y, z, r) {
    disc(x, y, z, r, 0.092, ink, 32);
    disc(x, y, z + 0.053, 0.91 * r, 0.04, brass, 32);
    disc(x, y, z + 0.077, 0.8 * r, 0.03, pearl, 32);
    heart(x, y, z + 0.091, 0.67 * r);
  }
  function knuckle(x, y, z, r) {
    disc(x, y, z, r, 0.078, marine, 24);
    hoop(x, y, z + 0.05, r * 0.905, r * 0.084, brass, false, 24);
    board(x, y - r * 0.16, z + 0.073, r * 0.91, r * 0.57, 0.072, poppy, 0.032);
    for (let i = 0; i < 4; i++) {
      const h = [0.42, 0.59, 0.53, 0.36][i];
      board(
        x + (i - 1.5) * r * 0.24,
        y + r * 0.23,
        z + 0.089,
        0.238 * r,
        h * r,
        0.079,
        i % 2 ? cane : pearl,
        0.025,
      );
    }
    board(x - 0.405 * r, y - 0.056 * r, z + 0.146, 0.45 * r, 0.32 * r, 0.056, cane);
    board(x, y - 0.502 * r, z + 0.095, 0.82 * r, 0.185 * r, 0.057, pearl);
  }
  function glassDoors(x, z, c) {
    board(x, 0.938, z, 1.26, 1.873, 0.17, pearl, 0.06);
    board(x, 0.904, z + 0.083, 1.104, 1.762, 0.134, ink, 0.038);
    for (const s of [-1, 1]) {
      const u = x + 0.251 * s;
      board(u, 0.896, z + 0.157, 0.471, 1.593, 0.044, 0x356b86, 0.011);
      panel(
        [u - 0.19, 0.217, z + 0.182],
        [u + 0.19, 0.217, z + 0.182],
        [u + 0.19, 1.627, z + 0.182],
        [u - 0.19, 1.627, z + 0.182],
        glass,
        [1.11, 1.17, 0.41, 0.31],
      );
      panel(
        [u - 0.19, 0.317, z + 0.185],
        [u - 0.077, 0.317, z + 0.185],
        [u + 0.19, 1.297, z + 0.185],
        [u + 0.065, 1.297, z + 0.185],
        0xbbede8,
        [0.79, 0.93, 0.62, 0.63],
      );
      for (const y of [0.179, 1.22, 1.31])
        board(u, y, z + 0.191, 0.449, y > 1 ? 0.038 : 0.126, 0.025, y > 1 ? pearl : c);
      rod([x + 0.116 * s, 0.683, z + 0.215], [x + 0.116 * s, 1.046, z + 0.215], 0.024, brass, 8);
    }
    board(x, 1.83, z + 0.139, 1.525, 0.142, 0.444, c, 0.05);
    board(x, 1.788, z + 0.334, 1.413, 0.054, 0.066, pearl);
    for (let k = 0; k < 4; k++) board(x + (k - 1.5) * 0.321, 0.037, z + 0.307, 0.318, 0.061, 0.493, 0xdfaa72);
  }
  function facility(x, z, w, clinic) {
    at(x, z);
    const start = cell.p.length;
    const trim = clinic ? 0xad3243 : marine,
      paint = clinic ? 0xf3e2c3 : 0xffda93;
    const front = z + 0.163;
    board(x, 0.982, z - 1.122, w, 1.868, 2.574, paint, 0.127);
    board(x, 0.212, z - 1.115, w + 0.064, 0.417, 2.63, trim, 0.071);
    board(x, 0.458, z - 1.115, w + 0.084, 0.118, 2.649, cane, 0.039);
    for (const s of [-1, 1]) {
      for (const v of [-2.26, 0.071])
        board(x + s * (w * 0.5 - 0.134), 1.134, z + v, 0.24, 1.638, 0.239, pearl, 0.061);
      for (let k = 0; k < 4; k++) {
        const u = x + s * (w * 0.5 - 0.012),
          b = z - 1.942 + k * 0.55;
        board(u, 1.177, b, 0.097, 0.936, 0.463, marine);
        board(u + s * 0.052, 1.139, b, 0.069, 0.774, 0.393, 0x54aac5);
        board(u + s * 0.086, 1.231, b, 0.056, 0.06, 0.414, pearl);
      }
    }
    board(x, 1.835, z - 1.04, w + 0.188, 0.238, 2.918, trim, 0.082);
    board(x, 1.788, z - 1.04, w + 0.209, 0.057, 2.943, pearl);
    if (clinic) {
      vault(x, z - 1.028, 3.978, 2.981, 1.164, true);
      // Inset vent with white enamel piping and a glazed ridge.
      board(x, 3.033, z - 0.986, 1.483, 0.177, 1.306, 0x9f3040, 0.087);
      board(x, 3.102, z - 0.986, 1.379, 0.142, 1.219, pearl, 0.061);
      for (let j = -2; j <= 2; j++) {
        board(x + 0.236 * j, 3.165, z - 0.986, 0.224, 0.071, 1.018, marine, 0.029);
        board(x + 0.236 * j, 3.188, z - 0.986, 0.192, 0.085, 0.961, j % 2 ? 0x6fb6c6 : glass, 0.036);
      }
      for (const s of [-1, 1])
        for (let j = 0; j < 4; j++) {
          const u = x + 1.285 * s,
            v = z - 1.391 + j * 0.214;
          rod([u - 0.19 * s, 2.876, v], [u + 0.184 * s, 2.58, v], 0.043, 0x993144, 6);
          rod([u - 0.19 * s, 2.919, v], [u + 0.184 * s, 2.623, v], 0.036, 0xf57758, 6);
        }
      glassDoors(2, z + 0.236, rust);
      windowBay(1.117, 1.104, front + 0.011, 0.42, 1.032);
      windowBay(3.445, 1.146, front + 0.011, 1.241, 0.974);
      // Both Center sign cells share this one wall-mounted panel.
      board(3.466, 0.977, front + 0.235, 1.476, 0.62, 0.103, 0xf7eaca, 0.045);
      board(3.466, 0.977, front + 0.29, 1.399, 0.521, 0.044, pearl);
      heart(3.466, 0.99, front + 0.312, 0.254);
      for (const u of [2.889, 4.144]) fruit(u, 0.977, front + 0.326, 0.035, 0.035, 0.026, brass);
      for (let j = 0; j < 9; j++) {
        const a = 2.735 + j * 0.166,
          b = a + 0.164,
          c = j % 2 ? pearl : poppy;
        panel([a, 1.585, z + 0.628], [b, 1.585, z + 0.628], [b, 1.787, z + 0.352], [a, 1.787, z + 0.352], c);
        board(a + 0.082, 1.561, z + 0.612, 0.163, 0.118, 0.069, c, 0.031);
      }
      planter(3.5, 0.438, z + 0.407, 1.46, true);
      clinicEmblem(2, 2.311, z + 0.547, 0.503);
      lantern(1.228, 1.43, z + 0.491);
    } else {
      vault(x, z - 1.012, 2.991, 5.969, 1.038, false);
      board(x, 2.92, z - 1.044, 4.49, 0.148, 0.872, marine, 0.073);
      board(x, 2.997, z - 1.021, 4.33, 0.094, 0.795, cane, 0.046);
      for (let j = -6; j <= 6; j++) {
        const u = x + j * 0.313;
        board(u, 3.044, z - 1.021, 0.292, 0.081, 0.669, tide, 0.039);
        panel(
          [u - 0.119, 3.094, z - 0.734],
          [u + 0.119, 3.094, z - 0.734],
          [u + 0.119, 3.094, z - 1.308],
          [u - 0.119, 3.094, z - 1.308],
          glass,
          [1.1, 0.97, 0.33, 0.51],
        );
      }
      for (const s of [-1, 1])
        for (let k = 0; k < 2; k++) {
          const u = x + (2.17 + 0.182 * k) * s;
          pipe(
            Array.from({ length: 17 }, (_, i) => {
              const a = (i / 16 - 0.5) * 2.72;
              return [u, 1.955 + (1.038 * (cos(a) - 0.2)) / 0.8, z - 1.012 + 1.527 * sin(a)];
            }),
            k ? 0.034 : 0.058,
            k ? pearl : tide,
            7,
          );
        }
      // Set the glazed entrance one tile proud of the main hall. Keep the
      // recessed corners at (6,17) and (10,17) open on both sides.
      board(8, 1.101, z + 0.616, 2.545, 2.14, 1.249, marine, 0.138);
      board(8, 1.267, z + 0.708, 2.468, 1.898, 1.167, tide, 0.112);
      for (const u of [6.978, 9.022]) {
        board(u, 1.096, z + 1.268, 0.231, 2.137, 0.291, pearl, 0.046);
        for (const y of [0.192, 1.75, 1.89]) board(u, y, z + 1.268, 0.254, 0.091, 0.314, brass);
      }
      for (const [u, w] of [
        [5.676, 1.446],
        [9.946, 0.593],
      ]) {
        windowBay(u, 1.114, front + 0.033, w, 1.044, cane);
        planter(u, 0.452, front + 0.23, w + 0.126, false);
      }
      board(8, 2.182, z + 0.628, 2.837, 0.23, 1.884, marine, 0.083);
      board(8, 2.276, z + 0.643, 2.871, 0.12, 1.906, cane, 0.059);
      board(8, 2.365, z + 0.736, 2.622, 0.12, 1.712, 0xd57525);
      for (let i = -5; i <= 5; i++)
        board(8 + i * 0.235, 2.446, z + 0.736, 0.203, 0.074, 1.707, 0xf4a837, 0.033);
      glassDoors(8, z + 1.269, tide);
      board(8, 2.384, z + 1.557, 2.588, 0.653, 0.194, ink, 0.075);
      board(8, 2.384, z + 1.652, 2.461, 0.575, 0.086, tide, 0.039);
      letters("GYM", 8.31, 2.393, z + 1.718, 0.37, pearl);
      knuckle(7.284, 2.384, z + 1.703, 0.346);
      for (const u of [6.969, 9.045]) lantern(u, 1.38, z + 1.614);
      // Patinated copper crest with a pair of curling breakers.
      for (const s of [-1, 1]) {
        const nodes = [
          [0.08, 2.41],
          [0.45, 2.59],
          [0.71, 2.94],
          [1, 3.053],
          [1.217, 2.913],
          [1.233, 2.714],
          [1.092, 2.641],
          [0.991, 2.735],
          [1.062, 2.806],
        ];
        pipe(
          nodes.map(([u, y]) => [8 + u * s, y, z + 0.817]),
          [0.111, 0.177, 0.139, 0.12, 0.084, 0.081, 0.058, 0.044, 0.024],
          [marine, tide, jade, glass, pearl, pearl, pearl, cane, cane],
          9,
        );
      }
      fruit(8, 2.832, z + 0.807, 0.237, 0.237, 0.163, brass, 12);
    }
    setback(start, z, clinic);
  }

  // Broad, folded foliage in three strata, with lighter tips and dark axils.
  function leaf(x, y, z, a, length, h, width, c) {
    const u = cos(a),
      v = sin(a);
    const vertex = (t, s, l, k) =>
      pt(x + length * t * u - width * s * v, y + h * t + l, z + length * t * v + width * s * u, c, k);
    const q = vertex(0, 0, 0, 0.29);
    for (const t of [0.44, 0.76]) {
      const bow = length * (t < 0.5 ? 0.36 : 0.286),
        w = t < 0.5 ? 1 : 0.77;
      vertex(t, -w, bow * 0.79, 0.45 + t * 0.48);
      vertex(t, 0, bow + width * 0.31, 0.78 + t * 0.44);
      vertex(t, w, bow * 0.91, 0.53 + t * 0.51);
    }
    vertex(1, 0.16, 0, 1.16);
    tri(q, q + 2, q + 1);
    tri(q, q + 3, q + 2);
    quad(q + 1, q + 2, q + 5, q + 4);
    quad(q + 2, q + 3, q + 6, q + 5);
    tri(q + 4, q + 5, q + 7);
    tri(q + 5, q + 6, q + 7);
  }
  function shrub(x, y, z, s, n = 10) {
    const a = random() * tau;
    for (let j = 0; j < n; j++) {
      const f = j / n;
      leaf(
        x,
        y,
        z,
        a + j * 2.399,
        s * (0.98 - 0.52 * f) * range(0.68, 1.13),
        s * (0.12 + f * 0.96),
        s * range(0.119, 0.223),
        pick([0x156c51, 0x268451, 0x4f9c39, 0x8cbd38, 0x9dcf47]),
      );
    }
  }
  function hibiscus(x, y, z, r, c) {
    for (let j = 0; j < 5; j++) {
      const a = (tau * j) / 5 + z * 3,
        u = cos(a),
        v = sin(a);
      const p = (t, w, k) =>
        pt(
          x + r * (u * t - v * w),
          y + r * (0.39 * t + 0.57 * (v * t + u * w)),
          z + r * (0.81 * (v * t + u * w) - 0.24 * t),
          c,
          k,
        );
      const q = p(0, 0, 0.39);
      p(0.53, 0.486, 0.86);
      p(0.91, 0.252, 1.12);
      p(0.924, -0.223, 1.17);
      p(0.49, -0.42, 0.98);
      tri(q, q + 1, q + 2);
      tri(q, q + 2, q + 3);
      tri(q, q + 3, q + 4);
    }
    fruit(x, y + 0.041, z + 0.035, r * 0.256, r * 0.29, r * 0.212, 0xffbc24, 5);
  }
  function planter(x, y, z, w, coral) {
    board(x, y, z, w, 0.185, 0.227, 0x9f5035, 0.038);
    board(x, y + 0.08, z, w + 0.064, 0.075, 0.268, 0xd77d42);
    board(x, y + 0.124, z, w - 0.052, 0.024, 0.217, tar);
    for (let j = 0; j < Math.ceil(w * 7); j++) {
      const u = x + ((j + 0.45) / Math.ceil(w * 7) - 0.5) * w;
      shrub(u, y + 0.094, z, range(0.131, 0.229), 6);
      hibiscus(
        u,
        y + range(0.223, 0.322),
        z + range(0.031, 0.147),
        range(0.069, 0.119),
        pick(coral ? [0xff6953, 0xff9270, 0xffeea9] : [0xffba24, 0xfff9cb, 0xff734b, 0xfa5081]),
      );
    }
  }
  cottage(3, 3, 3, true);
  cottage(8.5, 8, 8);
  cottage(17.5, 14, 17);
  facility(2.5, 10, 3.789, true);
  facility(7.5, 16, 5.741, false);

  // Low reading faces keep the house doors visible from the signs.
  function notice(x, z) {
    at(x, z);
    const gym = x === 11,
      hall = x === 2,
      c = gym ? marine : hall ? 0x295778 : tide;
    for (const s of [-1, 1]) {
      rod([x + 0.306 * s, 0, z], [x + 0.306 * s, 0.884, z], [0.067, 0.053], bark, 8);
      for (let j = 0; j < 3; j++) hoop(x + 0.306 * s, 0.248 + 0.031 * j, z, 0.061, 0.014, cane, true, 8);
      shrub(x + 0.334 * s, 0, z + 0.036, 0.165);
    }
    board(x, 0.688, z, 0.929, 0.562, 0.161, bark, 0.036);
    board(x, 0.692, z + 0.085, 0.858, 0.494, 0.067, pearl);
    board(x, 0.995, z, 1.023, 0.113, 0.285, c, 0.046);
    board(x, 0.934, z + 0.055, 0.989, 0.039, 0.187, brass);
    if (gym) {
      knuckle(x, 0.691, z + 0.142, 0.196);
    } else {
      if (hall) bell(x - 0.216, 0.611, z + 0.155, 0.131);
      else {
        disc(x - 0.219, 0.76, z + 0.14, 0.121, 0.042, 0xff9542);
        for (const h of [0.641, 0.572])
          pipe(
            [
              [x - 0.378, h, z + 0.178],
              [x - 0.276, h + 0.027, z + 0.178],
              [x - 0.197, h, z + 0.178],
              [x - 0.08, h + 0.031, z + 0.178],
            ],
            0.018,
            tide,
            6,
          );
      }
      for (const [y, w] of [
        [0.788, 0.33],
        [0.686, 0.358],
        [0.595, 0.22],
      ])
        board(x + 0.182, y, z + 0.136, w, 0.043, 0.03, c, 0.01);
    }
  }
  for (const { x, z } of map.signs) if (z !== 10 || x === 10) notice(x, z);

  // A leaf spine describes the bend; pairs of leaflets twist down off it.
  function frond(x, y, z, angle, length, up, c) {
    const u = cos(angle),
      v = sin(angle),
      drift = range(-0.14, 0.14);
    function rib(t, side = 0, drop = 0) {
      const s = side + drift * t * t;
      return [
        x + length * (u * t - v * s),
        y + length * (up * t + 0.97 * t * (1 - t) - drop),
        z + length * (v * t + u * s),
      ];
    }
    pipe(
      Array.from({ length: 7 }, (_, j) => rib(j / 6)),
      [0.037, 0.033, 0.029, 0.023, 0.016, 0.011, 0.004],
      0x95b746,
      5,
    );
    for (const side of [-1, 1])
      for (let j = 0; j < 10; j++) {
        const t = j * 0.089 + 0.017,
          w = (0.12 + 0.104 * sin(PI * t)) * (1 - t ** 3) * range(0.77, 1.1);
        const l = range(0.105, 0.19),
          fall = w * range(0.58, 1.24);
        const a = pt(...rib(t), c, 0.51 + 0.37 * t);
        pt(...rib(t + 0.104), c, 0.9 + 0.27 * t);
        pt(...rib(t + l * 0.52, side * w * 0.69, 0.029), c, 0.65 + 0.31 * t);
        pt(...rib(t + l * 0.63 + 0.078, side * w * 0.6, 0.021), c, 1.03 + 0.18 * t);
        pt(...rib(t + l, side * w, fall), c, 0.81 + 0.24 * t);
        if (side === 1) {
          quad(a, a + 2, a + 3, a + 1);
          tri(a + 2, a + 4, a + 3);
        } else {
          quad(a, a + 1, a + 3, a + 2);
          tri(a + 2, a + 3, a + 4);
        }
      }
  }
  function palm(x, z, h, lean, s) {
    at(x, z);
    const bend = (t) => [x + lean * (t * t - 0.21 * sin(PI * t)), h * t, z - 0.31 * t * t];
    const points = [],
      radii = [],
      bands = [];
    for (let j = 0; j <= 13; j++) {
      const t = j / 13,
        r = s * (0.083 + 0.046 * (1 - t) + 0.086 * exp(-j * 1.21));
      points.push(bend(t), bend(t + 0.018), bend(t + 0.029));
      radii.push(r * 0.96, r * 1.09, r);
      bands.push(bark, 0xd99856, j < 9 ? 0xb87441 : 0x99934b);
    }
    pipe(points, radii, bands, 9);
    const [u, y, v] = bend(1);
    for (let j = 0; j < 13; j++) {
      const a = j * 2.4 + x;
      const c = j < 4 ? pick([0x156545, 0x21854b, 0x2b8241]) : pick([0x5ba837, 0x9cca42, 0x7cba35, 0x40a653]);
      frond(u, y, v, a, s * (j < 9 ? range(1.22, 1.79) : range(0.78, 1.25)), j * 0.071 - 0.42, c);
    }
    for (let j = 0; j < 6; j++) {
      const a = (tau * j) / 6;
      fruit(
        u + 0.143 * cos(a),
        y - 0.14 + (j % 2) * 0.104,
        v + 0.137 * sin(a),
        0.119,
        0.158,
        0.118,
        j % 2 ? 0x987240 : 0xc39126,
        7,
      );
    }
    shrub(x, 0, z, s * 0.53, 14);
  }
  for (const p of [
    [-0.08, 1.61, 3.73, -0.21, 0.86],
    [-1.26, 6.71, 3.12, -0.28, 0.77],
    [-1.74, 12.71, 4.3, -0.51, 1.02],
    [0.04, 16.51, 2.44, -1.37, 0.69],
    [14.26, 2.13, 4.37, 0.62, 1.02],
    [14.59, 5.06, 3.29, 0.11, 0.9],
    [17.31, 5.8, 3.82, 0.61, 1.04],
    [18.78, 2.16, 4.72, -0.48, 1.16],
    [19.11, 16.29, 2.64, -0.179, 0.6],
    [17.34, 19.8, 1.89, 1.13, 0.62],
    [1.31, 21.81, 2.75, -0.67, 0.88],
    [12.36, 23.77, 3.05, 0.93, 0.85],
  ])
    palm(...p);

  // Layered sea almonds. Small offset crowns carry the silhouette at the
  // edge of the field, with individual sprays only on the light-facing rim.
  function almond(x, z, s) {
    at(x, z);
    const fork = [x - 0.14 * s, 1.31 * s, z];
    pipe(
      [[x, -0.06, z], [x, 0.37 * s, z], fork, [x + 0.12 * s, 2.53 * s, z]],
      [0.34 * s, 0.213 * s, 0.148 * s, 0.071 * s],
      [tar, bark, cedar, oak],
      8,
    );
    for (let j = 0; j < 8; j++) {
      const a = 2.399 * j + x,
        k = s * (j === 7 ? 0 : 1.15 - 0.07 * j);
      const u = x + k * cos(a),
        v = z + k * sin(a),
        y = s * (1.79 + 0.197 * j);
      rod(fork, [u, y, v], [s * 0.115, 0.053 * s], bark, 6);
      const light = pick([0x89b636, 0x9eca45, 0x65b141, 0x91be36]);
      loft(
        u,
        y,
        v,
        s * 0.99,
        s * 0.74,
        s * 0.95,
        [
          [-1, 0.34, 0x194947],
          [-0.62, 0.86, 0x216249],
          [-0.14, 1, 0x378448],
          [0.43, 0.93, 0x5e9f37],
          [0.8, 0.69, light],
          [1, 0.28, light],
        ],
        9,
        0.122,
      );
      for (let m = 0; m < 12; m++) {
        const t = m * 2.397,
          l = m % 2 ? 0.72 : 0.53;
        const b = u + s * l * cos(t),
          d = v + s * l * sin(t);
        leaf(
          b,
          y + s * (0.83 - l * 0.71),
          d,
          t + 0.32,
          s * range(0.36, 0.61),
          s * range(-0.24, 0.24),
          0.193 * s,
          m % 2 ? 0x62a040 : light,
        );
      }
    }
  }
  for (const p of [
    [15.4, 1.02, 0.92],
    [17.63, 1.63, 1.05],
    [15.92, 3.87, 0.89],
    [18.27, 4.65, 0.84],
    [-2.71, 1.41, 0.91],
    [-2.83, 3.38, 1.02],
    [-3.12, 8.56, 1.12],
    [-3.21, 11.91, 1.18],
    [-2.78, 15.97, 1.07],
    [-1.79, 18.17, 0.83],
    [0.32, 19.89, 0.57],
    [18.54, 20.81, 0.51],
  ])
    almond(...p);
  for (let j = 0; j < 8; j++) almond(-1 + 2.82 * j, 23.89 + range(-0.4, 0.4), range(0.65, 0.87));
  // Low pandanus and hibiscus close the unconnected edges. The tall trees
  // sit further back, beyond the camera ray from the last passable row.
  for (const southBank of [false, true])
    for (let i = 0; i < 58; i++) {
      const l = i * 0.344 - 0.28,
        r = range(0.51, 0.97);
      const x = southBank ? l : -1.19 + 0.231 * sin(l * 2);
      const z = southBank ? 20.37 + 0.202 * sin(l * 1.72) : l + 0.95 * (1 - smooth(l, 0, 4));
      at(x, z);
      const level = range(0.31, 0.72),
        reach = southBank ? 0.4 : -0.4;
      loft(
        x + (southBank ? 0 : reach),
        -0.04,
        z + (southBank ? reach : 0),
        r,
        level,
        r,
        [
          [0, 1, 0x1c5541],
          [0.54, 0.96, 0x36783b],
          [0.9, 0.77, 0x68a838],
          [1, 0.47, 0x91bc36],
        ],
        7,
        0.167,
      );
      shrub(x, level * 0.53, z, r * 0.76, 9);
      if (sin(1.8 * l + x) > 0.053) {
        for (let j = 0; j < 3; j++)
          hibiscus(
            x + range(-0.23, 0.23),
            level * 0.81 + r * 0.319,
            z + range(-0.22, 0.22),
            range(0.082, 0.151),
            pick([0xff7653, 0xff5139, 0xffdb78, 0xfff2b9]),
          );
      }
      if (i % 2 === 0) {
        const u = southBank ? x : x - 1.17,
          v = southBank ? z + 1.25 : z;
        loft(
          u,
          0,
          v,
          1.05,
          range(0.71, 1.32),
          1.13,
          [
            [0, 1, 0x1c5541],
            [0.58, 0.96, 0x28753f],
            [0.85, 0.75, 0x63a234],
            [1, 0.43, 0x97c53e],
          ],
          8,
          0.151,
        );
        shrub(u, 0.82, v, 0.794, 9);
      }
    }
  for (const [x, z, r] of gardens) {
    at(x, z);
    for (let j = 0; j < 14; j++) {
      const a = (tau * j) / 14;
      const u = x + cos(a) * r * range(0.64, 1.26),
        v = z + sin(a) * r * range(0.63, 1.25);
      if (beach(u, v) > -0.11) continue;
      const s = range(0.105, 0.23);
      shrub(u, 0, v, s, 6);
      if (j % 3 === 0) hibiscus(u, s * 0.804, v, 0.092, pick([poppy, 0xffab39, pearl]));
    }
  }
  for (let z = 0; z < 20; z++)
    for (let x = 0; x < 20; x++) {
      const id = map.tile(x, z);
      if (![0x23a, 0x243, 0x212, 0x218].includes(id)) continue;
      at(x, z);
      const high = x >= 13 && z < 7;
      const s = high ? range(0.74, 1.15) : range(0.41, 0.67);
      if (high) lay.rock({ x, z, h: range(0.9, 1.6), r: 0.74, warm: 0.5, cap: 0.8 });
      shrub(x, high ? 0.56 : 0, z, s, 14);
      for (let i = 0; i < 4; i++) {
        const a = (tau * i) / 4 + x,
          u = x + 0.361 * cos(a),
          v = z + 0.367 * sin(a),
          y = high ? 0.74 : 0;
        shrub(u, y, v, s * 0.63, 8);
        if (random() < 0.46) hibiscus(u, y + 0.387 * s, v, 0.116, pick([0xff5442, 0xffedb6, 0xff9333]));
      }
    }
  // Vines spilling down the cliff between the vertical stone seams.
  for (let i = 1; i < 25; i++) {
    const t = i / 25,
      p = headland.getPointAt(t),
      f = headland.getTangentAt(t);
    const x = p.x + 0.261 * f.z,
      z = p.z - 0.261 * f.x;
    at(x, z);
    shrub(x, 0.85, z, range(0.43, 0.77), 13);
    if (random() < 0.61)
      for (let j = 0; j < 6; j++) {
        const a = x - 0.28 * f.z + 0.044 * sin(1.97 * j),
          b = z + 0.28 * f.x + 0.044 * cos(1.97 * j);
        leaf(a, 0.967 - j * 0.098, b, j * 3.14 + 0.56, 0.132, -0.147, 0.071, j % 2 ? 0x86c746 : 0x529641);
      }
  }

  // Shell grit follows the worn margin. Leave the broad sunlit centre of
  // each path quiet, with occasional coral stars nearer the strand.
  function shell(x, z, r, star) {
    const c = star ? 0xf07549 : pick([0xffeec9, 0xffc7a2, 0xffe0a0]);
    const a = random() * tau;
    if (star) {
      const q = pt(x, 0.049, z, c, 1.3);
      for (let j = 0; j < 10; j++) {
        const t = (tau * j) / 10 + a,
          l = r * (j % 2 ? 0.384 : 1);
        pt(x + l * cos(t), 0.009, z + l * sin(t), c, j % 2 ? 0.61 : 1);
        tri(q, q + 1 + ((j + 1) % 10), q + j + 1);
      }
    } else {
      const q = pt(x, 0.012, z, 0xc79065);
      for (let j = 0; j <= 12; j++) {
        const t = a + (j - 6) * 0.194;
        const i = pt(
          x + r * 0.61 * cos(t),
          j % 2 ? 0.062 : 0.041,
          z + r * 0.61 * sin(t),
          c,
          j % 2 ? 1.16 : 0.87,
        );
        pt(x + r * cos(t), 0.012, z + r * sin(t), c);
        if (j) {
          tri(q, i, i - 2);
          quad(i - 2, i, i + 1, i - 1);
        }
      }
    }
  }
  for (let i = 0; i < 2100; i++) {
    const x = range(-0.45, 19.43),
      z = range(-0.42, 19.43);
    if (beach(x, z) > -0.236) continue;
    const d = walk(x, z),
      rim = grove(x, z);
    if (d < 0.44 && random() < 0.78) continue;
    const green = rim + 0.29 * swell(x, z) < 0.637;
    if (green) {
      at(x, z);
      shrub(x, 0, z, range(0.067, 0.255), 6);
      if (random() < 0.08) brush.flower(x, z, pick([0xffe4bf, 0xffae32, 0xff8060]));
    } else {
      at(x, z, true);
      for (let j = 0; j < 3; j++) {
        const u = x + range(-0.109, 0.109),
          v = z + range(-0.103, 0.103);
        const r = 0.011 + 0.058 * random() ** 3;
        fleck(u, 0.004, v, r, 0.57 * r, pick([0xd29858, 0xffedb7, 0xf7c981, 0xffdea0]), 0.24 * r);
      }
      if (random() < 0.029 && (d > 0.74 || x > 10)) shell(x, z, range(0.076, 0.143), random() < 0.27);
      if (abs(d - 0.79) < 0.203 && random() < 0.34) {
        const r = range(0.034, 0.105);
        loft(
          x,
          -0.006,
          z,
          r,
          0.029,
          0.67 * r,
          [
            [0, 1, 0xc68558],
            [0.79, 0.81, 0xe7ae73],
            [1, 0.51, 0xf9d494],
          ],
          6,
          0.095,
        );
      }
    }
  }
  for (const { x, z } of map.warps) {
    at(x, z, true);
    for (let i = 0; i < 3; i++) {
      const u = x + range(-0.14, 0.14),
        v = z + 0.633 + i * 0.239;
      loft(
        u,
        0.001,
        v,
        0.56 - i * 0.069,
        0.032,
        0.16,
        [
          [0, 1, 0xb87a56],
          [0.64, 0.96, 0xd9a268],
          [1, 0.88, 0xffda95],
        ],
        9,
        0.073,
      );
    }
  }
  // Broken coral paving, mostly reclaimed by the sand. Follow the bends of
  // the paths, with only a few pieces still visible on the outer turns.
  for (const line of lanes) {
    const trail = curve(line);
    for (let j = 0; j < trail.getLength() * 3; j++) {
      if (random() < 0.52) continue;
      const t = random(),
        p = trail.getPointAt(t),
        f = trail.getTangentAt(t);
      const side = pick([-1, 1]);
      for (let k = 0; k < 3; k++) {
        const d = side * range(0.33, 0.73),
          a = range(-0.36, 0.36);
        const x = p.x + d * f.z + a * f.x,
          z = p.z - d * f.x + a * f.z;
        if (z < -0.33 || beach(x, z) > -0.42 || grove(x, z) < 0.37 || hypot(x - 5.79, z - 11.14) < 1.04)
          continue;
        at(x, z, true);
        const r = range(0.059, 0.181);
        loft(
          x,
          0.003,
          z,
          r,
          range(0.009, 0.021),
          r * 0.67,
          [
            [0, 1, 0xc78959],
            [0.67, 0.94, 0xe3ac68],
            [1, 0.82, pick([0xffdb95, 0xf1c487, 0xedb479])],
          ],
          7,
          0.123,
        );
      }
    }
  }
  // A worn compass rose at the fork, inlaid flush with the sand.
  function compass(x, z) {
    at(x, z, true);
    const stone = [0xd5915f, 0xe9b578, 0xefc78a, 0xf3d193, 0xf8dd9e];
    // Just above the beach, which lies at .012.
    const polar = (a, r, y) => [x + r * sin(a), y + 0.021, z - r * cos(a)];
    for (let j = 0; j < 32; j++) {
      if ([3, 14, 15, 26].includes(j)) continue;
      const a = (tau * (j - 0.45)) / 32,
        b = (tau * (j + 0.45)) / 32;
      const d = range(0.856, 0.933),
        r = range(0.718, 0.793);
      panel(
        polar(a, r, 0.012),
        polar(b, r, 0.013),
        polar(b, d, 0.012),
        polar(a, d, 0.015),
        j % 4 ? pick(stone) : 0x8b9f83,
        [0.81, 1, 1.12, 0.93],
      );
    }
    for (let j = 0; j < 8; j++) {
      const a = (j * PI) / 4,
        r = j % 2 ? 0.438 : 0.729;
      const q = pt(x, 0.039, z, 0xb87443);
      pt(...polar(a - PI / 8, 0.206, 0.014), j % 2 ? 0xe6b369 : 0x6f9994);
      pt(...polar(a, r, 0.016), j === 0 ? poppy : j % 2 ? 0xffcd75 : 0x80aaa1);
      pt(...polar(a + PI / 8, 0.206, 0.015), 0xffedb8);
      tri(q, q + 2, q + 1);
      tri(q, q + 3, q + 2);
    }
    loft(
      x,
      0.039,
      z,
      0.158,
      0.011,
      0.158,
      [
        [0, 1, 0x8c6846],
        [0.5, 0.87, 0xdb9046],
        [1, 0.72, 0xffdc86],
      ],
      12,
    );
  }
  compass(5.79, 11.14);

  // Tidelines left by the last set of waves. Scoured streaks run parallel
  // to the beach, then taper into clusters of shell fragments.
  for (const coast of [west, south]) {
    const line = curve(coast);
    for (let j = 0; j < 87; j++) {
      const t = range(0.06, 0.94),
        p = line.getPointAt(t),
        v = line.getTangentAt(t);
      const d = range(0.21, 0.96);
      const x = p.x - v.z * d,
        z = p.z + v.x * d;
      if (beach(x, z) > -0.18 || z < -0.26 || x > 19.26 || grove(x, z) < 0.18) continue;
      at(x, z, true);
      const w = range(0.07, 0.221),
        col = pick([0xf5ce8a, 0xffdfa2, 0xe0aa6c]);
      const q = pt(x - v.x * w, 0.006, z - v.z * w, col, 0.94);
      pt(x - v.z * 0.021, 0.006, z + v.x * 0.021, col);
      pt(x + v.x * w, 0.006, z + v.z * w, col, 0.97);
      pt(x + v.z * 0.013, 0.006, z - v.x * 0.013, col);
      quad(q, q + 1, q + 2, q + 3);
    }
  }
  finish();
  if (!brush.terrain) horizon();
}
