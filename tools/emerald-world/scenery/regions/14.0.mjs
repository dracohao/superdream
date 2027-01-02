// Mossdeep • the twin observatories
export const name = "Mossdeep City Gym";
export const indoor = true;

// Town fallbacks only. Graphic 224 travels around the dials with the trainers.
// Zero leaves it to the live object renderer, without a human stand-in.
export const actors = {
  1: 3,
  2: 3,
  3: 3,
  4: 1,
  5: 1,
  6: 3,
  7: 1,
  8: 8,
  9: 1,
  10: 0,
  11: 0,
  12: 0,
  13: 0,
  14: 0,
  15: 0,
  16: 0,
  17: 2,
  18: 4,
  19: 0,
  20: 0,
  21: 0,
  22: 0,
  23: 0,
  24: 0,
  25: 2,
  26: 0,
  27: 1,
  28: 4,
  29: 0,
  30: 0,
  31: 0,
  32: 3,
  33: 0,
  34: 0,
  35: 0,
  36: 0,
};

export default function mossdeep({ T, root, map, random }) {
  const { sin, cos, PI, abs, hypot, min, max, floor, exp, sqrt } = Math;
  const tau = 2 * PI,
    sides = [-1, 1],
    up = [0, 1, 0];
  const range = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  const between = (a, b) => a + random() * (b - a);
  const sq = (x) => x * x;
  const smooth = T.MathUtils.smoothstep;
  const ink = 0x100e20,
    onyx = 0x222038,
    plum = 0x452441,
    lapis = 0x333866;
  const bronze = 0x753831,
    copper = 0xbe6036,
    brass = 0xe39245,
    gilt = 0xffc363;
  const honey = 0xffdb8a,
    pearl = 0xffefc7,
    rose = 0xe65558,
    wine = 0x862944;
  const pine = 0x113849,
    peacock = 0x14636c,
    jade = 0x20a897,
    aqua = 0x7be9d5;
  const palette = new Map();
  function paint(c) {
    if (c.isColor) return c;
    if (!palette.has(c)) palette.set(c, new T.Color(c));
    return palette.get(c);
  }
  const mix = (a, b, t) => paint(a).clone().lerp(paint(b), t);
  const tint = (c, k) => paint(c).clone().multiplyScalar(k);
  const lit = (c) => tint(c, 1.87);
  const ice = lit(0x9bffff),
    ember = lit(0xffb343),
    sun = lit(0xffec97);

  // Draw in the XZ plane. Tip the same metalwork up onto a wall or swivel
  // it about a spindle. Keep the buffers local to the compiler's culling bins.
  const bins = new Map();
  const point = new T.Vector3(),
    normal = new T.Vector3();
  let frame = new T.Matrix4(),
    batch;
  function useBatch(key) {
    if (!bins.has(key)) bins.set(key, { p: [], n: [], c: [], index: [] });
    batch = bins.get(key);
  }
  function select(x, z) {
    point.set(x, 0, z).applyMatrix4(frame);
    useBatch([floor((point.x + 0.5) / 5), floor((point.z + 0.5) / 5)].join(","));
  }
  function at(x, y, z, fn, turn = 0, tilt = 0, roll = 0, scale = 1) {
    const parent = frame,
      previous = batch;
    const m = new T.Matrix4().makeRotationFromEuler(new T.Euler(tilt, -turn, roll, "YXZ"));
    if (scale !== 1) m.scale(new T.Vector3(scale, scale, scale));
    frame = parent.clone().multiply(m.setPosition(x, y, z));
    if (!batch) select(0, 0);
    fn();
    frame = parent;
    batch = previous;
  }
  function vertex(x, y, z, n, c) {
    const i = batch.p.length / 3;
    point.set(x, y, z).applyMatrix4(frame).toArray(batch.p, batch.p.length);
    normal.fromArray(n).transformDirection(frame).toArray(batch.n, batch.n.length);
    paint(c).toArray(batch.c, batch.c.length);
    return i;
  }
  function stitch(a, b, closed = true) {
    const count = max(a.length, b.length);
    for (let i = 0; i < count - (closed ? 0 : 1); i++) {
      const j = (i + 1) % count;
      if (a.length > 1) batch.index.push(a[i], b[i % b.length], a[j]);
      if (b.length > 1) batch.index.push(b[i], b[j], a[j % a.length]);
    }
  }
  function face(p, c) {
    const a = new T.Vector3(...p[0]);
    const n = new T.Vector3(...p[1])
      .sub(a)
      .cross(new T.Vector3(...p[2]).sub(a))
      .normalize()
      .toArray();
    const first = batch.p.length / 3;
    p.forEach(([x, y, z], i) => {
      vertex(x, y, z, n, Array.isArray(c) ? c[i] : c);
      if (i >= 2) batch.index.push(first, first + i - 1, first + i);
    });
  }
  function inlay(loop, y, c) {
    const triangles = T.ShapeUtils.triangulateShape(
      loop.map(([x, z]) => new T.Vector2(x, z)),
      [],
    );
    const start = batch.p.length / 3;
    for (const [x, z] of loop) vertex(x, y, z, up, typeof c === "function" ? c(x, z) : c);
    for (const [i, j, k] of triangles) batch.index.push(start + i, start + k, start + j);
  }
  const rect = (w, d) =>
    [
      [-w, -d],
      [w, -d],
      [w, d],
      [-w, d],
    ].map(([x, z]) => [x / 2, z / 2]);
  const circle = (n) => range(n, (i) => [0, 0, cos((i * tau) / n), sin((i * tau) / n)]);
  const circles = new Map();
  // Round a traced footprint including inside turns. Each arc keeps its
  // outward normal so successive ledges follow the very same contour.
  function round(loop, r, steps = 4) {
    const curve = [];
    const dir = (a, b) => Math.sign(b - a);
    loop.forEach(([x, z], i) => {
      const [a, b] = loop[(i + loop.length - 1) % loop.length],
        [d, e] = loop[(i + 1) % loop.length];
      const u = dir(a, x),
        v = dir(b, z),
        s = dir(x, d),
        t = dir(z, e),
        cross = u * t - v * s;
      if (!cross) return;
      for (let j = 0; j <= steps; j++) {
        const angle = (j * PI) / (2 * steps),
          h = cos(angle),
          k = sin(angle);
        const nx = v * h + t * k,
          nz = -u * h - s * k;
        curve.push([x + r * (s - u + cross * nx), z + r * (t - v + cross * nz), nx, nz]);
      }
    });
    return curve;
  }
  // Each row gives height, radial offset, then the pigment of the bevel
  // arriving at that row. Split normals at metal seams, share along arcs.
  function mould(curve, rows, cap) {
    for (let j = 1; j < rows.length; j++) {
      const [y, r] = rows[j - 1],
        [h, s, c, edge = c] = rows[j];
      const row = (v, d, col) =>
        curve.map(([x, z, nx, nz]) =>
          vertex(x + nx * d, v, z + nz * d, [nx * (h - y), r - s, nz * (h - y)], col),
        );
      stitch(row(y, r, c), row(h, s, edge));
    }
    if (cap) {
      const [y, r] = rows.at(-1);
      inlay(
        curve.map(([x, z, nx, nz]) => [x + nx * r, z + nz * r]),
        y,
        cap,
      );
    }
  }
  function turn(rows, n = 16, cap) {
    if (!circles.has(n)) circles.set(n, circle(n));
    mould(circles.get(n), rows, cap);
  }
  function slab(w, d, r, rows, c) {
    mould(round(rect(w, d), r, 3), rows, c);
  }
  function ring(y, r, width, c, n = 32, from = 0, span = tau, inside = c) {
    const full = span === tau;
    const row = (d, color) =>
      range(d === 0 ? 1 : n + (full ? 0 : 1), (i) => {
        const a = from + (span * i) / n;
        return vertex(cos(a) * d, y, sin(a) * d, up, color);
      });
    stitch(row(r, c), row(r - width, inside), full);
  }
  const disk = (y, r, c, n = 24, center = c) => ring(y, r, r, c, n, 0, tau, center);
  function star(x, y, z, w, h, c, count = 4, ratio = 0.33, angle = 0) {
    const o = vertex(x, y, z, up, c);
    const rim = range(count * 2, (i) => {
      const a = angle + (i * PI) / count,
        r = i % 2 ? ratio : 1;
      return vertex(x + w * r * cos(a), y, z + h * r * sin(a), up, c);
    });
    stitch(rim, [o]);
  }
  // Hand-painted glints survive the packer's untextured field material.
  function globe(x, y, z, r, c, n = 12, stretch = 1, clouds) {
    const steps = Math.ceil(n * 0.65);
    let prev;
    for (let j = 0; j <= steps; j++) {
      const a = PI * (j / steps - 0.5),
        v = sin(a);
      const row = range(j === 0 || j === steps ? 1 : n, (i) => {
        const u = cos(a) * cos((tau * i) / n),
          w = cos(a) * sin((tau * i) / n);
        const spec = max(0, 0.44 * u + 0.82 * v + 0.36 * w);
        const dye = tint(clouds ? clouds(u, v, w) : c, 0.42 + 0.38 * (v + 1) + 0.18 * w);
        dye.add(tint(pearl, 0.65 * spec ** 18));
        dye.r = min(2.5, dye.r);
        dye.g = min(2.5, dye.g);
        dye.b = min(2.5, dye.b);
        return vertex(x + r * u, y + stretch * r * v, z + r * w, [u, v / stretch, w], dye);
      });
      if (prev) stitch(prev, row);
      prev = row;
    }
  }
  function rod(p, q, r, c, s = r, n = 8) {
    const a = new T.Vector3(...p),
      b = new T.Vector3(...q);
    const axis = b.clone().sub(a).normalize();
    const u = new T.Vector3(...(abs(axis.y) < 0.9 ? up : [1, 0, 0])).cross(axis).normalize();
    const v = u.clone().cross(axis);
    const row = (o, radius) =>
      range(n, (i) => {
        const d = u
          .clone()
          .multiplyScalar(cos((tau * i) / n))
          .addScaledVector(v, sin((tau * i) / n));
        return vertex(o.x + d.x * radius, o.y + d.y * radius, o.z + d.z * radius, d.toArray(), c);
      });
    stitch(row(a, r), row(b, s));
  }

  // Keep the walkable northern overhang of each entrance sculpture. The
  // two isolated 20e wall crowns have no neighbour, warp or coord script.
  // Include the six short barriers and the leaders' solid dais in the deck.
  const deck = (x, z) => {
    if (x < 0 || z < 0 || x >= map.width || z >= map.height) return false;
    const a = map.tile(x, z);
    return (
      (!map.solid(x, z) && a !== 0x20e) ||
      a === 0x20c ||
      a === 0x214 ||
      (a >= 0x218 && a <= 0x21b) ||
      a === 0x220 ||
      a === 0x223
    );
  };
  const wheels = [
    [0xffdc17, 0x87601a, 0xfff980],
    [0x368cff, 0x213680, 0x87ceff],
    [0x31e183, 0x085344, 0x89ffae],
    [0xd751fc, 0x742387, 0xffa9fa],
    [0xff483c, 0x8d1835, 0xff9480],
  ];
  const edges = new Map(),
    cells = [],
    lights = [];
  for (let z = 0; z < map.height; z++)
    for (let x = 0; x < map.width; x++) {
      if (!deck(x, z)) continue;
      const tile = map.tile(x, z);
      cells.push([x, z, tile]);
      for (const [u, v] of [
        [0, -1],
        [1, 0],
        [0, 1],
        [-1, 0],
      ]) {
        if (deck(x + u, z + v)) continue;
        const a = x + 0.5 * (u + v),
          b = z + 0.5 * (v - u);
        edges.set(a + "," + b, [a - v, b + u]);
      }
      if (tile >= 0x250 && (tile & 7) >= 4) lights.push([x, z, wheels[(tile - 0x250) >> 3][0], 0.42]);
      if (tile === 0x214 || tile === 0x20c) lights.push([x, z, brass, 0.22]);
      if ((tile >= 0x210 && tile <= 0x213) || tile === 0x225) lights.push([x, z, 0x36e8fa, 0.43]);
    }
  // Pool the reflected colours of the transoms and lamps in streaks
  // stretched toward the viewer, over a continuous cut of veined stone.
  function marble(x, z) {
    const w = sin(2.7 * x - 1.7 * z) + 0.42 * cos(6 * z + x);
    const seam = sin(5 * x + 2.3 * z + 1.4 * w + 0.25 * sin(x * 13 + z * 4));
    const vein = exp(-sq(seam * 11));
    const polish = exp(-sq(2.2 * sin(0.91 * x + 0.39 * z + 0.07 * w)));
    const c = mix(0x111126, 0x3b4061, 0.19 + 0.08 * w + 0.57 * polish + 0.13 * seam);
    c.add(tint(0x73669b, 0.16 * vein));
    for (const [a, b, dye, k] of lights) {
      const dx = x - a,
        dz = z - b;
      if (abs(dx) > 1.6 || abs(dz) > 2.3) continue;
      const reflection = exp(-sq((dx - 0.06 * w) * 4) - sq(dz - 0.14) * 1.8) * 0.38;
      c.add(tint(dye, k * (exp(-3.5 * (dx * dx + dz * dz)) + reflection)));
    }
    return c;
  }
  function floorTile(x, z) {
    select(x, z);
    const res = 8;
    let prev;
    for (let i = 0; i <= res; i++) {
      const row = range(res + 1, (j) => {
        let u = j / res - 0.5,
          v = i / res - 0.5;
        const a = Math.sign(u),
          b = Math.sign(v);
        const endX = !deck(x + a, z),
          endZ = !deck(x, z + b);
        if (endX && endZ && abs(u) > 0.25 && abs(v) > 0.25) {
          const d = 0.25 / max(0.25, hypot(abs(u) - 0.25, abs(v) - 0.25));
          u = a * (0.25 + (abs(u) - 0.25) * d);
          v = b * (0.25 + (abs(v) - 0.25) * d);
        }
        const edge = min(endX ? 0.5 - abs(u) : 1, endZ ? 0.5 - abs(v) : 1);
        const c = marble(x + u, z + v).multiplyScalar(0.61 + 0.39 * smooth(edge, 0, 0.24));
        if (endZ && b < 0) c.add(tint(0xff9354, 0.07 * exp(-sq((v + 0.24) * 3)) * sq(cos((x + u) * 4))));
        return vertex(x + u, -0.006, z + v, up, c);
      });
      if (prev) stitch(prev, row, false);
      prev = row;
    }
    batch = undefined;
  }
  for (const [x, z] of cells) floorTile(x, z);
  // Trace whole islands, so the cutaway edge turns corners without a
  // repeating one-tile fascia. The brass lip hides the edge of the stone.
  while (edges.size) {
    const loop = [];
    let key = edges.keys().next().value;
    do {
      loop.push(key.split(",").map(Number));
      const next = edges.get(key);
      edges.delete(key);
      key = next.join(",");
    } while (edges.has(key));
    const curve = round(loop, 0.25, 5);
    const rows = [
      [-1.29, -0.18, ink],
      [-0.81, -0.068, onyx],
      [-0.733, -0.025, bronze],
      [-0.67, -0.025, brass],
      [-0.59, -0.063, bronze],
      [-0.34, -0.063, pine],
      [-0.317, -0.058, jade],
      [-0.27, -0.027, ink],
      [-0.213, 0.014, bronze],
      [-0.146, 0.014, copper],
      [-0.111, 0.014, gilt],
      [-0.046, 0.014, onyx],
      [0.009, -0.022, brass],
      [0.013, -0.049, honey],
      [0.009, -0.073, bronze],
      [0.008, -0.094, peacock],
      [0.008, -0.12, ice],
      [0.008, -0.144, peacock],
      [-0.009, -0.174, ink],
    ];
    const rim = (x, z, nx, nz) =>
      rows.map(([h, d, c], j) => {
        const [y0, d0] = rows[max(0, j - 1)],
          [y1, d1] = rows[min(rows.length - 1, j + 1)];
        return vertex(x + nx * d, h, z + nz * d, [nx * (y1 - y0), d0 - d1, nz * (y1 - y0)], c);
      });
    for (let i = 0; i < curve.length; i++) {
      const [x, z, nx, nz] = curve[i],
        [u, v, nu, nv] = curve[(i + 1) % curve.length];
      select((x + u) / 2, (z + v) / 2);
      // Rows run bottom to top, so traverse this strip in reverse.
      stitch(rim(u, v, nu, nv), rim(x, z, nx, nz), false);
    }
    batch = undefined;
  }

  // Gilded lines of light bend through the landings. Keep their centre
  // clear wherever they terminate at a switch or the rim of a transporter.
  function ribbon(points, y, width, c) {
    const path = new T.CatmullRomCurve3(points.map(([x, z]) => new T.Vector3(x, 0, z)));
    const n = Math.ceil(path.getLength() * 7);
    let prev;
    for (let i = 0; i <= n; i++) {
      const { x, z } = path.getPoint(i / n),
        d = path.getTangent(i / n);
      const row = sides.map((k) => vertex(x - k * width * d.z, y, z + k * width * d.x, up, c));
      if (prev) stitch(row, prev, false);
      prev = row;
    }
  }
  function filament(...points) {
    select(...points[floor(points.length / 2)]);
    ribbon(points, -0.003, 0.072, 0x205465);
    ribbon(points, 0, 0.034, jade);
    ribbon(points, 0.003, 0.014, ice);
    for (const [x, z] of points.slice(1, -1)) {
      star(x, 0.006, z, 0.127, 0.127, gilt);
      star(x, 0.009, z, 0.069, 0.069, sun);
    }
    batch = undefined;
  }
  filament(
    [6.5, 34.9],
    [6.5, 33.6],
    [6.48, 32.4],
    [5.9, 31.3],
    [4.5, 31.13],
    [3, 31.15],
    [1.38, 31.25],
    [1, 32.54],
  );
  filament([3, 31.15], [3, 30.35]);
  filament([6.48, 32.4], [7, 31.46], [7, 30.42]);
  filament([1, 22.57], [1.13, 22.04], [1.93, 21.9], [2, 21.35]);
  filament([2, 20.65], [2.31, 20.1], [3.56, 20]);
  filament([5.59, 20], [6.8, 20], [7.9, 19.88], [8, 18.26]);
  filament([7.41, 18], [8, 18.26], [8.59, 18]);
  filament([8, 11.56], [8, 11], [8, 10.35]);
  filament([4, 8], [4, 6.68], [4, 4.54], [4.63, 4.09], [6, 4.06], [7.65, 4.09], [8, 4.52], [8, 5.64]);
  filament([11, 4.6], [11, 4], [11, 3.43]);
  filament([20.44, 24], [21.6, 24], [22.63, 24]);
  filament([23, 20.38], [23, 20.66]);
  filament([23, 21.35], [23, 22.5], [23, 23.64]);
  filament(
    [23.45, 25.96],
    [23.89, 26.7],
    [24, 28.52],
    [24, 30.61],
    [23.44, 31.43],
    [22.4, 32.45],
    [21.5, 33.4],
    [20.6, 34],
    [18.1, 34],
    [15.36, 34],
  );
  filament([11.41, 35], [12, 34.97], [12.89, 34.13], [13, 33.05], [13, 32.4]);
  filament([21, 9.57], [21, 8.97], [21, 7.47], [21, 6.44]);

  function seal(id, y, r, c) {
    if (id === 0) star(0, y, 0, r, r, c, 8, 0.63);
    if (id === 1)
      inlay(
        [
          [0, -r],
          [r * 0.76, 0],
          [0, r],
          [-r * 0.76, 0],
        ],
        y,
        c,
      );
    if (id === 2) star(0, y, 0, r, r, c, 3, 0.6, -PI / 2);
    if (id === 3) star(0, y, 0, r, r, c, 4, 0.45);
    if (id === 4) star(0, y, 0, r, r, c, 5, 0.52, -PI / 2);
  }
  function switchKey(id) {
    const [color, dark, light] = wheels[id];
    slab(
      0.88,
      0.88,
      0.191,
      [
        [-0.012, 0],
        [0.009, -0.015, bronze],
        [0.018, -0.053, gilt],
        [0.018, -0.085, ink],
        [0.036, -0.104, dark],
        [0.055, -0.137, lit(color)],
        [0.055, -0.158, light],
      ],
      color,
    );
    inlay(round(rect(0.54, 0.54), 0.069), 0.058, (x, z) => mix(color, lit(light), 0.44 - z * 1.35));
    seal(id, 0.062, 0.212, dark);
    seal(id, 0.066, 0.129, lit(0xfff3cd));
    for (const s of sides)
      for (const t of sides) {
        star(s * 0.353, 0.023, t * 0.353, 0.044, 0.044, sun);
      }
  }
  function arrow(id, dir) {
    const [color, dark, light] = wheels[id];
    // Quarter-cell arrows in ROM order: east, south, west, north.
    const head = [
      [-0.064, -0.254],
      [0.275, 0],
      [-0.064, 0.254],
      [-0.064, 0.122],
      [-0.14, 0.122],
      [-0.14, -0.122],
      [-0.064, -0.122],
    ];
    at(
      0,
      0,
      0,
      () => {
        inlay(
          head.map(([x, z]) => [x * 1.17, z * 1.16]),
          0.018,
          lit(light),
        );
        inlay(head, 0.022, (x, z) => mix(color, lit(color), 0.6 + 1.6 * x - 1.17 * z));
        for (const x of [-0.294, -0.216]) {
          const w = x < -0.27 ? 0.109 : 0.152;
          inlay(
            [
              [x, -w],
              [x + 0.049, -w],
              [x + 0.049, w],
              [x, w],
            ],
            0.022,
            x < -0.27 ? color : lit(light),
          );
        }
        inlay(
          [
            [0.12, -0.08],
            [0.216, 0],
            [0.12, 0.08],
            [0.155, 0],
          ],
          0.025,
          dark,
        );
      },
      (dir * PI) / 2,
    );
  }
  function dial(id) {
    const [color, dark, light] = wheels[id];
    slab(
      1.848,
      1.848,
      0.22,
      [
        [-0.012, 0],
        [0.004, -0.023, brass],
        [0.006, -0.046, gilt],
        [0.006, -0.073, dark],
        [0.007, -0.102, lit(color)],
        [0.008, -0.125, dark],
      ],
      mix(ink, dark, 0.21),
    );
    // A dished metal race inside the square enamel. Keep the existing
    // coloured quadrants, arrow silhouettes and central seal above it.
    turn(
      [
        [0.008, 0.778],
        [0.012, 0.744, bronze, honey],
        [0.009, 0.594, mix(ink, dark, 0.29), dark],
        [0.012, 0.564, bronze, gilt],
        [0.008, 0.548, dark],
      ],
      32,
    );
    for (let i = 0; i < 4; i++) {
      const a = (i * PI) / 2;
      ring(0.013, 0.752, 0.028, light, 9, a + 0.14, PI / 2 - 0.28);
      ring(0.013, 0.576, 0.016, color, 9, a + 0.14, PI / 2 - 0.28);
      at(
        0,
        0,
        0,
        () => {
          inlay(
            [
              [0.135, 0],
              [0.672, -0.022],
              [0.819, 0],
              [0.672, 0.022],
            ],
            0.014,
            brass,
          );
          star(0.675, 0.016, 0, 0.07, 0.042, lit(light));
        },
        a,
      );
    }
    turn(
      [
        [0.006, 0.21],
        [0.026, 0.178, brass],
        [0.03, 0.145, gilt],
        [0.03, 0.128, dark],
      ],
      16,
      ink,
    );
    seal(id, 0.034, 0.113, lit(color));
  }
  for (const [x, z, tile] of cells) {
    if (tile < 0x250 || tile > 0x274) continue;
    const id = (tile - 0x250) >> 3,
      dir = tile & 7;
    if (dir === 1) at(x + 0.5, 0, z + 0.5, () => dial(id));
    at(x, 0, z, () => (dir >= 4 ? switchKey(id) : arrow(id, dir)));
  }

  // Each adjacent pair of internal warp events is reciprocal. A different
  // silhouette on each pair also distinguishes the two doors at (7,18)
  // and (9,18). The split heart belongs to the last room.
  function emblem(id, y, r, c) {
    if (id === 0) {
      const crescent = range(21, (i) => {
        const a = 0.37 * PI + (i * 1.26 * PI) / 20;
        return [r * cos(a), r * sin(a)];
      });
      const x0 = r * cos(0.37 * PI),
        z0 = r * sin(0.37 * PI);
      inlay(
        crescent.concat(
          range(13, (i) => {
            const a = (PI * (i + 1)) / 14;
            return [x0 - 0.7 * r * sin(a), -z0 * cos(a)];
          }),
        ),
        y,
        c,
      );
      star(0.54 * r, y, 0.05 * r, 0.35 * r, 0.44 * r, c);
    } else if (id === 1) {
      star(0, y, 0, r, r, c, 8, 0.59);
    } else if (id === 2) {
      disk(y, r * 0.677, c, 18);
      at(
        0,
        0,
        0,
        () =>
          inlay(
            [
              [-r * 1.21, 0],
              [0, -r * 0.24],
              [r * 1.21, 0],
              [0, r * 0.24],
            ],
            y + 0.003,
            c,
          ),
        -0.45,
      );
    } else if (id === 3) {
      star(0, y, 0, r, r, c, 4, 0.49);
    } else if (id === 4) {
      for (const s of sides) star(0.437 * r * s, y, 0.26 * r * s, 0.51 * r, 0.694 * r, c);
    } else if (id === 5) {
      for (const s of sides)
        inlay(
          [
            [0.07, -0.485],
            [0.42, -0.78],
            [0.78, -0.71],
            [1, -0.34],
            [0.89, 0.07],
            [0.07, 0.888],
          ].map(([x, z]) => [x * r * s, z * r]),
          y,
          c,
        );
    } else {
      for (const s of sides)
        inlay(
          [
            [-0.9, -0.24],
            [0, 0.18],
            [0.9, -0.24],
            [0.9, 0.1],
            [0, 0.58],
            [-0.9, 0.1],
          ].map(([x, z]) => [x * r, (z + s * 0.42) * r]),
          y,
          c,
        );
    }
  }
  function portal(id, arrival = false) {
    const bright = arrival ? honey : ice,
      dim = arrival ? bronze : 0x175280;
    turn(
      [
        [-0.016, 0.477],
        [0.014, 0.458, bronze],
        [0.028, 0.428, brass],
        [0.028, 0.409, honey],
        [0.029, 0.384, ink],
        [0.036, 0.353, dim],
        [0.036, 0.31, bright],
        [0.02, 0.289, peacock],
      ],
      32,
    );
    disk(0.021, 0.291, dim, 32, arrival ? brass : lit(0x70ffff));
    ring(0.025, 0.263, 0.025, bright);
    disk(0.029, 0.222, arrival ? bronze : lit(0xd4ffff));
    emblem(id, 0.034, 0.175, arrival ? honey : 0x132857);
    for (let i = 0; i < 4; i++)
      at(
        0,
        0,
        0,
        () => {
          inlay(
            [
              [0.297, 0],
              [0.395, -0.061],
              [0.468, 0],
              [0.395, 0.061],
            ],
            0.038,
            gilt,
          );
          star(0.384, 0.042, 0, 0.046, 0.036, pearl);
          ring(0.04, 0.395, 0.024, bright, 6, 0.27, 1.03);
        },
        (i * PI) / 2,
      );
  }
  for (const [i, { x, z }] of map.warps.entries()) {
    if (i >= 2) at(x, 0, z, () => portal(floor((i - 2) / 2)));
  }
  // WarpToEntrance is a coord event at (21,6). Its destination (7,30)
  // is a receiving plate only, so leave the bright blue ring off it.
  at(21, 0, 6, () => portal(6));
  at(7, 0, 30, () => portal(6, true));

  // The two sculptures at the door are the permanent, readable inscriptions.
  // Their crests sit back over the plinth, clear of the interaction squares.
  function lotus(x, y, z, r, h, c) {
    const vertices = [
      [x - r, y, z],
      [x, y + h * 0.63, z + r * 0.4],
      [x + r, y, z],
      [x, y + h, z - r * 0.28],
    ];
    face([vertices[0], vertices[1], vertices[3]], [c, gilt, honey]);
    face([vertices[1], vertices[2], vertices[3]], [brass, c, pearl]);
  }
  function crown(y, r, petals = 8) {
    for (let j = 0; j < petals; j++)
      at(
        0,
        y,
        0,
        () => {
          lotus(0, 0, r * 0.86, (r * PI) / petals, r * 0.73, j % 2 ? copper : brass);
        },
        (tau * j) / petals,
      );
  }
  function inscription() {
    slab(
      0.859,
      0.822,
      0.14,
      [
        [-0.016, 0],
        [0.058, 0, bronze],
        [0.1, -0.049, brass],
        [0.125, -0.075, honey],
      ],
      onyx,
    );
    slab(
      0.695,
      0.641,
      0.09,
      [
        [0.123, 0],
        [0.39, -0.056, pine],
        [0.453, 0.004, bronze],
        [0.498, 0.004, gilt],
      ],
      peacock,
    );
    at(
      0,
      0.276,
      0.312,
      () => {
        slab(
          0.49,
          0.216,
          0.053,
          [
            [-0.032, 0],
            [0.007, 0, bronze],
            [0.022, -0.019, honey],
          ],
          gilt,
        );
        for (let i = 0; i < 3; i++)
          at(0, 0.026, (i - 1) * 0.042, () => inlay(rect([0.21, 0.347, 0.29][i], 0.017), 0, bronze));
      },
      0,
      1.4,
    );
    turn(
      [
        [0.48, 0.224],
        [0.58, 0.26, copper],
        [0.61, 0.278, gilt],
      ],
      16,
      peacock,
    );
    crown(0.59, 0.266);
    globe(0, 0.812, 0, 0.246, 0x53beae, 14);
    at(
      0,
      0.84,
      0,
      () => {
        turn(
          [
            [-0.036, 0.366],
            [-0.018, 0.387, brass],
            [0.027, 0.387, gilt],
            [0.043, 0.36, honey],
            [0.043, 0.318, brass],
            [0.015, 0.307, bronze],
            [-0.036, 0.307, bronze],
          ],
          26,
        );
        globe(-0.352, 0, 0, 0.07, pearl, 8);
      },
      0,
      0.39,
      0.43,
    );
    for (const s of sides)
      at(s * 0.216, 0.608, 0, () => {
        for (let i = 0; i < 3; i++) {
          const u = (0.144 - i * 0.029) * s;
          const p = [0, i * 0.044, 0],
            a = [u, 0.122 + i * 0.099, -0.056],
            b = [u * 1.06, 0.238 + i * 0.136, -0.126];
          face([p, a, b], [brass, pearl, gilt]);
          face([p, b, [u * 0.46, 0.216 + i * 0.1, 0.045]], [copper, gilt, honey]);
        }
      });
    at(
      0,
      0.816,
      0.248,
      () => {
        disk(0, 0.11, bronze, 12);
        disk(0.008, 0.089, gilt, 12);
        star(0, 0.014, 0, 0.061, 0.074, pearl);
      },
      0,
      1.23,
    );
  }
  for (const { x, z } of map.signs) at(x, 0, z, inscription);

  // Low versions of the lantern columns mark the six solid freestanding
  // obstacles. Their lights leave the tiles immediately north visible.
  function lantern() {
    slab(
      0.86,
      0.86,
      0.122,
      [
        [-0.012, 0],
        [0.034, -0.023, copper],
        [0.063, -0.057, gilt],
      ],
      onyx,
    );
    turn(
      [
        [0.045, 0.383],
        [0.102, 0.406, pine],
        [0.155, 0.406, jade],
        [0.205, 0.33, peacock],
        [0.244, 0.321, brass],
        [0.26, 0.286, honey],
      ],
      8,
      bronze,
    );
    disk(0.264, 0.274, pine, 12);
    crown(0.244, 0.247);
    globe(0, 0.463, 0, 0.206, ember, 12, 1.07);
    globe(0, 0.673, 0, 0.05, pearl, 8);
  }
  for (const [x, z, tile] of cells) if (tile === 0x214) at(x, 0, z, lantern);

  function border(w, d, r, y, c, fill) {
    const curve = round(rect(w, d), r);
    mould(
      curve,
      [
        [y, 0],
        [y, -0.036, c],
        [y, -0.066, fill],
        [y, -0.081, c],
      ],
      fill,
    );
  }
  // A marquetry sky chart opens out between the two inscriptions. Use
  // fine, muted brass for decoration so the route is the brightest line.
  at(6.5, 0, 34.208, () => {
    for (const s of sides) {
      const a = s < 0 ? PI + 0.285 : -PI / 2 + 0.121;
      for (const r of [2.358, 2.255, 1.407]) ring(-0.002, r, 0.017, 0x9d6053, 26, a, 1.165);
      for (let j = 0; j < 14; j++) {
        const t = a + (j * 1.165) / 13;
        ring(-0.001, 2.345, j % 3 ? 0.043 : 0.077, brass, 1, t - 0.004, 0.008);
      }
      at(1.334 * s, 0, -1.299, () => {
        // Flush enamel below the chart marks, clear of the scale ticks.
        turn(
          [
            [-0.007, 0.374],
            [0.003, 0.349, bronze, gilt],
            [-0.003, 0.315, copper, pine],
          ],
          24,
        );
        disk(-0.003, 0.315, ink, 24, s < 0 ? peacock : plum);
        emblem(s < 0 ? 0 : 1, 0.001, 0.236, 0xda9457);
        for (let i = 0; i < 8; i++) {
          const theta = (i * PI) / 4;
          star(0.417 * cos(theta), 0, 0.417 * sin(theta), 0.034, 0.034, honey);
        }
      });
    }
  });
  at(6.5, 0, 34.78, () => {
    border(1.86, 1.386, 0.176, 0.009, gilt, wine);
    const cloth = round(rect(1.63, 1.15), 0.107);
    inlay(cloth, 0.012, (x, z) => mix(0xaf2643, 0xfe6246, 0.7 + 0.26 * cos(3 * x) * cos(z * 5)));
    for (const s of sides)
      for (let j = -2; j <= 2; j++) star(s * 0.666, 0.014, j * 0.207, 0.049, 0.079, honey);
    emblem(6, 0.017, 0.411, bronze);
    emblem(6, 0.02, 0.358, lit(honey));
    for (let j = -10; j <= 10; j++) {
      const x = j * 0.081;
      face(
        [
          [x - 0.026, 0.012, 0.662],
          [x - 0.026, -0.045, 0.746],
          [x + 0.026, -0.045, 0.746],
          [x + 0.026, 0.012, 0.662],
        ],
        j % 2 ? brass : rose,
      );
    }
  });
  // A single double-width brocade with a clear sightline to both twins.
  // The two back cells are occupied. Nothing projects up through the four
  // front cells, even where the metatiles show a step in perspective.
  at(23.5, 0, 8, () => {
    border(3.87, 2.86, 0.28, 0.004, brass, lapis);
    border(3.66, 2.67, 0.23, 0.008, 0x6edadf, 0x214883);
    for (const s of sides)
      for (let i = -2; i <= 2; i++) {
        star(s * 1.388, 0.012, i * 0.491, 0.136, 0.18, honey);
        star(s * 1.388, 0.017, i * 0.491, 0.079, 0.112, 0x69c9ea);
      }
    border(2.18, 2.628, 0.185, 0.011, gilt, wine);
    inlay(round(rect(1.938, 2.396), 0.15), 0.015, (x, z) =>
      mix(0x902647, rose, 0.49 + 0.45 * cos(z + x * 2)),
    );
    // Paired palmettes woven into the corners outside the heart roundel.
    for (const s of sides)
      for (const t of sides) {
        const stitchPoint = (x, z) => [s * x, 0.019, t * z];
        const root = stitchPoint(0.862, 1.082);
        for (const [x, z, w] of [
          [0.209, 1.032, 0.057],
          [0.596, 0.787, 0.091],
          [0.872, 0.396, 0.059],
        ]) {
          const tip = stitchPoint(x, z);
          const u = 0.44 * 0.862 + 0.56 * x,
            v = 0.44 * 1.082 + 0.56 * z;
          const dx = s * t * w * (1.082 - z),
            dz = s * t * w * (x - 0.862);
          face([root, stitchPoint(u + dx, v + dz), tip], [wine, brass, honey]);
          face([root, tip, stitchPoint(u - dx, v - dz)], [copper, honey, 0xff9070]);
        }
      }
    for (let j = 0; j < 2; j++) {
      ring(0.019, 0.84 - j * 0.073, 0.02, 0xff9c6f, 44);
      ring(0.019, 0.51 - j * 0.058, 0.018, 0xffb273, 36);
    }
    for (let j = 0; j < 16; j++) {
      const a = (j * PI) / 8;
      at(0, 0, 0, () => star(0.65, 0.021, 0, 0.093, j % 2 ? 0.022 : 0.048, honey), a);
    }
    emblem(5, 0.021, 0.379, honey);
    emblem(5, 0.025, 0.287, 0xff826a);
  });

  // Deep frames for the stained glass. Glass goes from a hot horizon
  // to lapis, with separate ribs casting thin shadows onto it.
  function column(h, r, lamp) {
    const R = r;
    turn(
      [
        [-0.7, R * 0.8],
        [-0.085, R, bronze],
        [0.052, R * 1.05, brass],
        [0.132, R * 1.05, gilt],
        [0.22, R * 0.83, bronze],
        [0.261, R * 0.83, copper],
        [0.32, R * 0.72, honey],
        [h - 0.29, R * 0.655, pine, peacock],
        [h - 0.233, R * 0.81, brass],
        [h - 0.201, R * 0.81, gilt],
        [h - 0.127, R, bronze],
        [h - 0.051, R * 1.08, copper],
        [h, R * 0.92, honey],
      ],
      12,
      brass,
    );
    for (let j = -1; j <= 1; j++)
      at(
        0,
        0,
        0,
        () => {
          rod([0, 0.311, R * 0.7], [0, h - 0.274, R * 0.655], 0.018, brass, 0.014, 5);
        },
        j * 0.87,
      );
    if (lamp) {
      crown(h, R * 0.86, 6);
      globe(0, h + R * 0.73, 0, R * 0.78, ember, 10, 1.14);
      globe(0, h + R * 1.72, 0, R * 0.19, gilt, 6, 1.24);
    } else globe(0, h + 0.018, 0, R * 0.64, jade, 10, 0.48);
  }
  function panel(w, h, hue, emblems) {
    const r = min(0.5, w * 0.29, h * 0.33);
    slab(
      w,
      h,
      r,
      [
        [-0.389, -0.096],
        [-0.303, 0.006, bronze],
        [-0.17, 0.006, plum, bronze],
        [-0.096, -0.043, brass],
        [-0.064, -0.085, honey],
        [-0.064, -0.131, peacock, pine],
        [-0.026, -0.151, bronze],
        [0, -0.182, gilt],
      ],
      pine,
    );
    const iw = w - 0.443,
      ih = h - 0.419;
    const glass = round(rect(iw, ih), min(iw * 0.49, 0.294));
    inlay(glass, 0.008, (x, z) => mix(hue, 0x121938, smooth(-z, -ih * 0.61, ih * 0.31)));
    const n = range(17, (i) => i / 16);
    // The panel is divided by a shallow arc of coloured glass.
    const arc = n.map((u) => [(u - 0.5) * iw * 0.94, ih * (0.22 - 0.56 * sin(u * PI))]);
    const glassBottom = [...arc, [iw * 0.399, ih * 0.403], [-iw * 0.399, ih * 0.403]];
    inlay(glassBottom, 0.015, (x, z) => mix(hue, 0xff9e58, 0.56 * smooth(z, 0, ih * 0.416)));
    ribbon(arc, 0.021, 0.019, gilt);
    if (w > 1.5 && w < 2.5 && ih > 0.61) {
      // Cut the sunrise into broad facets, alternating peach and blue
      // glass behind the existing copper leading.
      for (let j = 0; j < 16; j++) {
        const [x, z] = arc[j],
          [u, v] = arc[j + 1];
        const rim = mix(hue, j % 4 < 2 ? 0xf39983 : 0x637db9, 0.38);
        face(
          [
            [0, 0.018, 0.39 * ih],
            [u, 0.018, v],
            [x, 0.018, z],
          ],
          [honey, rim, tint(rim, 0.64)],
        );
      }
      for (let j = 2; j <= 14; j += 2) {
        const [x, z] = arc[j];
        inlay(
          [
            [-0.024, 0.39 * ih],
            [x - 0.009, z],
            [x + 0.009, z],
            [0.024, 0.39 * ih],
          ],
          0.024,
          copper,
        );
      }
      ring(0.027, 0.255, 0.255, brass, 20, PI, tau / 2);
      ring(0.03, 0.171, 0.171, sun, 18, PI, tau / 2);
    }
    for (let j = 0; j < 12; j++) {
      const x = between(-0.38, 0.38) * iw,
        z = between(-0.37, 0.1) * ih;
      if (abs(x) < 0.29 || iw < 0.89) continue;
      const s = between(0.016, 0.048);
      star(x, 0.024, z, s, s * 1.37, honey);
    }
    for (const [x, id] of emblems)
      at(x, 0.028, 0, () => {
        const radius = min(0.43, iw * 0.57, ih * 0.448);
        disk(0.002, radius, bronze, 26);
        ring(0.01, radius * 0.94, 0.033, gilt, 28);
        disk(0.019, radius * 0.84, 0x21275b, 26, 0x15597b);
        ring(0.025, radius * 0.734, 0.014, aqua, 28);
        emblem(id, 0.03, radius * 0.551, sun);
      });
  }
  function bay(a, b, z, height, hue = peacock, emblems = [], lamps = 0) {
    const w = b - a + 1,
      x = (a + b) * 0.5;
    at(x, 0, z - 0.817, () => {
      slab(
        w,
        0.599,
        0.137,
        [
          [-1.1, -0.073],
          [-0.27, 0, onyx],
          [-0.124, 0.027, copper],
          [0.075, 0.027, bronze],
          [0.135, -0.021, gilt],
          [0.259, -0.021, plum],
          [0.321, -0.067, brass],
        ],
        copper,
      );
      at(0, (height + 0.229) * 0.5, 0.085, () => panel(w - 0.035, height - 0.069, hue, emblems), 0, PI / 2);
      for (const s of sides)
        at(s * (w * 0.5 - 0.115), 0, 0.013, () =>
          column(height - 0.114, w === 1 ? 0.115 : 0.155, lamps === 2 || lamps === s),
        );
    });
  }
  // Short north walls on the real steps of the room. Colour changes with
  // the mechanism in each gallery. Keep the two long side passages open.
  bay(3, 3, 28, 2.11, 0x9c3753, [[0, 0]]);
  bay(1, 2, 29, 1.42, 0xd15a37, [], -1);
  bay(4, 5, 29, 1.42, 0xd15a37, [], 1);
  bay(7, 7, 30, 1.36, peacock, [[0, 6]]);
  bay(6, 6, 31, 1.06, peacock);
  bay(8, 9, 32, 1.12, peacock);
  bay(1, 1, 21, 1.29, peacock);
  bay(2, 6, 20, 1.84, 0xa44253, [], 2);
  bay(
    7,
    9,
    18,
    2.034,
    peacock,
    [
      [-1, 1],
      [1, 2],
    ],
    2,
  );
  bay(6, 6, 3, 1.86, wine);
  bay(4, 5, 4, 1.52, 0x4360bc, [], -1);
  bay(7, 8, 4, 1.52, 0x4360bc, [], 1);
  bay(11, 11, 3, 2.09, wine, [[0, 4]]);
  bay(12, 12, 5, 1.184, wine);
  bay(9, 10, 8, 1.28, 0x4267a9);
  bay(23, 23, 20, 2.17, 0x8f346f, [[0, 2]]);
  bay(21, 22, 22, 1.412, 0x9146a6, [], -1);
  bay(24, 25, 22, 1.412, 0x9146a6, [], 1);
  bay(20, 20, 24, 1.29, 0x87388d);
  bay(11, 12, 33, 1.467, peacock, [], -1);
  bay(13, 13, 32, 2.107, 0x18a48b, [[0, 5]]);
  bay(15, 20, 34, 1.74, 0x248f88, [], 2);
  bay(21, 21, 33, 1.383, peacock);
  bay(22, 22, 32, 1.383, peacock);
  bay(23, 23, 31, 1.383, peacock, [], 1);
  bay(21, 21, 6, 1.864, 0x4558ae, [[0, 6]]);

  // Cast brass armillaries. The meridian carries the spindles, the tilted
  // ecliptic carries the planets. All rings have inner walls and thickness.
  function hoop(radius, halfWidth, halfDepth, n = 48) {
    const a = radius + halfWidth,
      b = radius - halfWidth,
      h = halfDepth;
    turn(
      [
        [-h, a],
        [0.49 * h, a, copper, gilt],
        [h, a - halfWidth * 0.34, honey],
        [h, b + halfWidth * 0.26, brass],
        [h * 0.6, b, gilt],
        [-h, b, bronze],
        [-h, a, copper],
      ],
      n,
    );
  }
  function brassBand(radius, width, n) {
    turn(
      [
        [-width, radius],
        [width, radius, bronze, gilt],
        [width, radius - width, honey],
        [-width, radius - width, brass],
        [-width, radius, bronze],
      ],
      n,
    );
  }
  function planet(radius, c, ringed = false) {
    if (radius < 0.35) globe(0, 0, 0, radius, c, 16);
    else {
      // Follow the inclination of each planet with broad mineral bands.
      const pole = mix(c, 0x211947, 0.81),
        cream = mix(c, pearl, 0.68);
      globe(0, 0, 0, radius, c, 16, 1, (u, v, w) => {
        const lat = 0.66 * v - 0.75 * w + 0.115 * u * w + 0.049 * sin(5 * u + 2 * w);
        const base = mix(c, pole, smooth(abs(lat), 0.32, 0.96));
        return base
          .lerp(paint(cream), 0.87 * exp(-sq((lat - 0.23) * 7)) + 0.46 * exp(-sq((lat + 0.43) * 10)))
          .multiplyScalar(1 - 0.46 * exp(-sq((lat + 0.11) * 9)));
      });
    }
    if (ringed) {
      brassBand(radius * 1.47, 0.022, 28);
      ring(0, radius * 1.42, radius * 0.2, pearl, 28, 0, tau, brass);
      ring(0, radius * 1.681, 0.014, honey, 32);
    }
  }
  function orrery(size, leader = false) {
    at(
      0,
      0,
      0,
      () => {
        turn(
          [
            [-0.8, 0.702],
            [-0.222, 0.82, pine],
            [-0.068, 0.858, bronze],
            [0.052, 0.779, brass],
            [0.139, 0.72, gilt],
            [0.197, 0.711, bronze],
            [0.348, 0.468, peacock],
            [0.379, 0.437, gilt],
            [0.469, 0.311, copper],
          ],
          32,
          bronze,
        );
        crown(0.322, 0.427, 12);
        rod([0, 0.36, 0], [0, 1.384, 0], 0.113, brass, 0.084);
        // The clock face leans back toward the indoor camera. The black
        // recess and the rear half of the cage stay visible through the front.
        at(
          0,
          1.544,
          0,
          () => {
            at(0, -0.141, 0, () => {
              ring(-0.102, 1.179, 0.295, 0x142146, 56, 0x285069);
              disk(-0.102, 0.884, 0x285069, 56, 0x562044);
              ring(-0.095, 1.15, 0.021, peacock, 56);
              ring(-0.095, 0.892, 0.012, 0x985453, 48);
              for (let i = 0; i < 49; i++) {
                const a = between(0, tau),
                  r = between(0.378, 1.076);
                const w = between(0.01, 0.032);
                star(r * cos(a), -0.076, r * sin(a), w, w * 1.35, i % 3 ? aqua : honey);
              }
            });
            hoop(1.224, 0.072, 0.095, 64);
            brassBand(1.334, 0.016, 64);
            for (let j = 0; j < 48; j++)
              at(
                0,
                0,
                0,
                () => {
                  if (j % 6 === 0) {
                    globe(1.229, 0.105, 0, 0.053, j % 12 ? jade : rose, 8);
                    star(1.326, 0.032, 0, 0.117, 0.059, honey);
                  } else {
                    inlay(
                      [
                        [1.175, -0.011],
                        [1.175, 0.011],
                        [1.268, 0.012],
                        [1.268, -0.012],
                      ],
                      0.098,
                      bronze,
                    );
                  }
                },
                (tau * j) / 48,
              );
            for (const s of sides) {
              rod([0, 0.135, s * 1.239], [0, 0.135, s * 1.383], 0.059, brass);
              globe(0, 0.14, s * 1.384, 0.082, gilt, 10);
              rod([0, 0.136, s * 0.17], [0, 0.136, s * 1.209], 0.036, gilt);
            }
            // Concentric gears at the hub, with an enameled corona.
            disk(0.181, 0.493, bronze, 36);
            ring(0.186, 0.476, 0.034, gilt);
            for (let j = 0; j < 24; j++)
              at(
                0,
                0,
                0,
                () => {
                  const len = j % 2 ? 0.537 : 0.663;
                  face(
                    [
                      [0.363, 0.208, 0.061],
                      [len, 0.219, 0],
                      [0.363, 0.208, -0.061],
                    ],
                    [rose, honey, brass],
                  );
                },
                (tau * j) / 24,
              );
            globe(0, 0.207, 0, 0.398, 0xff812b, 20);
            at(0, 0.396, 0, () => {
              disk(0.215, 0.294, 0xffbe41, 32, sun);
              ring(0.219, 0.287, 0.016, pearl);
              if (leader) {
                emblem(5, 0.222, 0.222, wine);
                emblem(5, 0.226, 0.166, 0xff6372);
              } else star(0, 0.223, 0, 0.221, 0.22, sun, 8, 0.49);
            });
            at(
              0,
              0.237,
              0,
              () => {
                brassBand(0.791, 0.021, 44);
                at(-0.791, 0, 0, () => planet(0.152, rose), 0, 0.29, 0.19);
                at(0.791, 0, 0, () => planet(0.092, pearl));
              },
              0.936,
              0.327,
            );
            at(
              0,
              0.338,
              0,
              () => {
                hoop(1.066, 0.028, 0.022, 56);
                at(1.066, 0, 0, () => planet(0.212, 0x27b9c4, true), -0.283, 0.167);
                at(-1.066, 0, 0, () => planet(0.138, 0x799dff));
                for (const s of sides) globe(0, 0, 1.063 * s, 0.041, pearl, 8);
              },
              -0.398,
              0.57,
            );
            // A fine front bow passes in front of the equator.
            at(
              0,
              0.243,
              0,
              () => {
                brassBand(0.932, 0.018, 44);
                globe(0.479, 0, -0.799, 0.068, honey, 10);
              },
              -0.836,
              1.094,
            );
          },
          0,
          1.013,
        );
      },
      0,
      0,
      0,
      size,
    );
  }
  at(23.5, 0, 5.522, () => {
    slab(
      4.042,
      1.898,
      0.534,
      [
        [-1.04, -0.198],
        [-0.313, -0.046, pine],
        [-0.25, 0, brass],
        [-0.072, 0, bronze],
        [-0.017, -0.046, gilt],
        [0.004, -0.098, peacock],
      ],
      onyx,
    );
    for (const s of sides) {
      // Folded fan buttresses on either side of the zodiac.
      for (let j = 0; j < 5; j++)
        at(s * (1.04 + j * 0.188), 0, -0.484 + j * 0.123, () => {
          const h = 1.273 + sin(j * 0.854) * 0.57;
          turn(
            [
              [-0.103, 0.191],
              [h - 0.244, 0.173, plum, peacock],
              [h - 0.176, 0.178, brass],
              [h - 0.125, 0.178, gilt],
              [h - 0.03, 0.092, copper],
            ],
            8,
            gilt,
          );
          globe(0, h - 0.018, 0, 0.064, sun, 8);
        });
      at(s * 1.674, 0, 0.546, () => column(1.616, 0.237, true));
    }
    orrery(1.188, true);
  });
  // The receiving plate sits next to a model of the leaders' instrument.
  at(8.918, 0, 29.844, () => orrery(0.826));
  function celestialGlobe(x, y, z, c, ringed) {
    at(x, y, z, () => {
      turn(
        [
          [-0.992, 0.214],
          [-0.804, 0.227, bronze],
          [-0.69, 0.298, gilt],
          [-0.637, 0.295, copper],
        ],
        16,
        pine,
      );
      rod([0, -0.89, 0], [0, -0.41, 0], 0.118, brass, 0.062);
      at(
        0,
        0,
        0,
        () => {
          hoop(0.681, 0.048, 0.049, 40);
          brassBand(0.788, 0.014, 44);
          for (let j = 0; j < 12; j++) {
            const a = (tau * j) / 12;
            star(0.777 * cos(a), 0.02, 0.777 * sin(a), 0.049, 0.069, honey);
          }
          rod([0, 0, -0.75], [0, 0, 0.75], 0.036, gilt);
          for (const s of sides) globe(0, 0, s * 0.746, 0.061, gilt, 8);
          at(0, 0, 0, () => planet(0.431, c, ringed), 0, -0.794, 0.25);
          if (!ringed) {
            at(0, 0.434, 0, () => {
              disk(0, 0.331, 0x191844, 32, lapis);
              emblem(0, 0.014, 0.279, sun);
            });
          }
        },
        ringed ? 0.263 : 0,
        1.051,
      );
    });
  }
  celestialGlobe(6, 2.143, 1.664, 0x4d89df, false);
  celestialGlobe(23, 2.434, 18.565, 0xc971e9, true);

  // The long windows are engraved with the changing phases of the moon.
  // One brass pin per phase and one suspended, fully modelled planet above.
  function gallery(x, z, width, color) {
    at(x, 0, z - 0.696, () => {
      at(
        0,
        0.916,
        0,
        () => {
          for (let j = -3; j <= 3; j++)
            at(
              width * 0.117 * j,
              0.046,
              0.011,
              () => {
                const r = 0.138 - Math.abs(j) * 0.01;
                // Return the collet through the glass, leaving a fine rolled lip.
                turn(
                  [
                    [-0.108, r + 0.036],
                    [-0.007, r + 0.032, pine, bronze],
                    [0.009, r, brass, honey],
                  ],
                  18,
                );
                disk(0.009, r, 0x191636, 18, 0x445b9b);
                if (abs(j) === 3) star(0, 0.013, 0, 0.05, 0.067, pearl);
                else {
                  let prev;
                  for (let i = 0; i <= 12; i++) {
                    const a = (PI * i) / 12,
                      u = r * sin(a),
                      v = -r * cos(a);
                    const row = [vertex(-u, 0.013, v, up, sun)];
                    if (i > 0 && i < 12) row.push(vertex(u * cos((PI * j) / 3), 0.013, v, up, sun));
                    if (prev) stitch(prev, row, false);
                    prev = row;
                  }
                }
              },
              j > 0 ? PI : 0,
            );
        },
        0,
        PI / 2,
      );
      for (const s of sides) {
        const a = [s * width * 0.42, 1.54, -0.28],
          b = [s * width * 0.251, 1.721, -0.328],
          c = [0, 1.72, -0.354];
        rod(a, b, 0.074, brass, 0.043);
        rod(b, c, 0.044, brass);
        globe(...b, 0.112, peacock, 10);
      }
      rod([0, 1.523, -0.34], [0, 2.093, -0.34], 0.06, gilt, 0.034);
      at(0, 2.088, -0.34, () => planet(0.379, color, true), 0, 0.196, -0.344);
    });
  }
  gallery(4, 20, 5, 0xe96742);
  gallery(17.5, 34, 6, 0x4acdaf);

  // Split leaves with a folded midrib, a pale underside and a warm light
  // catching the tips. Foliage grows from the wall caps and hanging cups,
  // never out of a switch or a movable object.
  function frond(length, rise, width, bow, dye) {
    let prev;
    const twist = between(-0.28, 0.28);
    for (let j = 0; j <= 5; j++) {
      const t = j / 5,
        v = sin(PI * t),
        w = width * v ** 0.72;
      const y = t * rise + v * bow,
        curl = twist * t;
      const slope = (rise + PI * cos(PI * t) * bow) / length;
      const base = mix(pine, dye, t * (2 - t));
      const row = (j === 0 || j === 5 ? [0] : [-1, 0, 1]).map((side) => {
        const fold = abs(side) * 0.35 + side * curl;
        const c = side === 0 ? mix(base, 0xb9e463, 0.22 * t) : tint(base, 0.47 + 0.24 * side + 0.19 * t);
        return vertex(length * t, y - w * fold, w * side, [-slope, 1, side * 0.48 + curl], c);
      });
      if (prev) stitch(row, prev, false);
      prev = row;
    }
  }
  function lily(x, y, z, r) {
    at(
      x,
      y,
      z,
      () => {
        const tip = random() > 0.34 ? 0xff8b7d : 0xffdc87;
        for (let j = 0; j < 6; j++)
          at(
            0,
            0,
            0,
            () => {
              const a = [0, 0, 0],
                b = [r * 0.61, r * 0.19, -r * 0.334],
                d = [r * 0.61, r * 0.19, r * 0.334];
              const e = [r, r * 0.422, 0];
              face([a, d, e, b], [wine, tip, pearl, rose]);
            },
            (j * tau) / 6,
          );
        globe(0, r * 0.323, 0, r * 0.338, ember, 6, 1.15);
      },
      0,
      0.324,
    );
  }
  function garden(size = 1) {
    at(
      0,
      0,
      0,
      () => {
        for (let j = 0; j < 18; j++) {
          const t = j / 18;
          const leaf = [0x218b74, 0x45ba86, 0x89bc46, 0x47c490, 0x32a69b][j % 5];
          at(
            0,
            0,
            0,
            () =>
              frond(
                between(0.403, 0.601) * (1 - 0.59 * t),
                -0.211 + t * 0.832,
                between(0.07, 0.124),
                between(0.095, 0.22),
                leaf,
              ),
            j * 2.398 + random() * 0.26,
          );
        }
        for (let j = 0; j < 3; j++) {
          const x = (j - 1) * 0.185,
            h = between(0.285, 0.511);
          rod([0, 0.05, 0], [x, h, 0.183], 0.016, 0x9aac37, 0.011, 4);
          lily(x, h, 0.183, between(0.091, 0.149));
        }
      },
      random() * 0.528 - 0.264,
      0,
      0,
      size,
    );
  }
  function urn(x, z, h = 0.57, s = 1) {
    // Two brackets return each hanging flowerpot to the nearest deck.
    let d = Infinity,
      dx,
      dz;
    for (const [a, b] of cells)
      if (hypot(a - x, b - z) < d) {
        d = hypot(a - x, b - z);
        dx = a - x;
        dz = b - z;
      }
    at(x, h, z, () => {
      rod([0, -h - 0.231, 0], [dx * 0.72, -h - 0.52, dz * 0.72], 0.083, brass, 0.079);
      rod([0, -h - 0.166, 0], [dx * 0.72, -h - 0.166, dz * 0.72], 0.057, copper);
      turn(
        [
          [-h - 0.62, 0.139],
          [-h - 0.18, 0.166, pine],
          [-h - 0.09, 0.214, brass],
          [-0.36, 0.195, bronze],
          [-0.207, 0.308, peacock],
          [-0.134, 0.332, jade],
          [-0.11, 0.341, gilt],
          [-0.043, 0.309, copper],
          [0, 0.351, brass],
        ],
        12,
        pine,
      );
      garden(s);
    });
  }
  for (const [x, z, h, s] of [
    [0.06, 28.835, 0.63, 1.31],
    [6.09, 28.817, 0.761, 1.11],
    [9.969, 31.648, 0.72, 1.34],
    [0.052, 21.603, 0.61, 1.137],
    [6.563, 21.132, 0.58, 1.122],
    [9.933, 17.936, 0.761, 1.28],
    [3.115, 4.071, 0.514, 1.187],
    [8.925, 3.698, 0.732, 1.109],
    [12.95, 5.584, 0.616, 1.097],
    [9.532, 6.076, 0.719, 1.13],
    [20.077, 21.799, 0.628, 1.18],
    [25.931, 21.947, 0.647, 1.26],
    [21.016, 26.027, 0.502, 1.014],
    [25.017, 27.814, 0.651, 1.272],
    [15.958, 32.736, 0.813, 1.38],
    [20.175, 32.196, 0.881, 1.15],
    [20.037, 5.891, 0.733, 1.164],
    [26.033, 6.674, 0.713, 1.213],
  ])
    urn(x, z, h, s);
  for (const s of sides)
    at(23.5 + s * 1.511, 0, 7.467, () => {
      slab(
        0.814,
        1.773,
        0.286,
        [
          [0.021, 0],
          [0.116, -0.058, bronze],
          [0.193, -0.049, gilt],
          [0.405, -0.018, peacock],
          [0.464, 0, jade],
          [0.505, -0.033, honey],
          [0.504, -0.08, bronze],
        ],
        pine,
      );
      for (let i = -1; i <= 1; i++) at(0, 0.479, 0.475 * i, () => garden(i === 0 ? 1 : 0.799));
      at(0, 0.513, 0.704, () => {
        turn(
          [
            [0, 0.163],
            [0.084, 0.174, gilt],
            [0.117, 0.159, brass],
          ],
          10,
          bronze,
        );
        globe(0, 0.216, 0, 0.133, ember, 10);
      });
    });

  // A little articulated telescope watches the outer edge of the bridge.
  // Counterweights and a yoke keep the instrument visibly supported.
  function telescope(x, z, scale, yaw) {
    at(
      x,
      0,
      z,
      () => {
        turn(
          [
            [-1.18, 0.432],
            [-0.36, 0.509, pine],
            [-0.29, 0.596, gilt],
            [-0.144, 0.612, bronze],
            [-0.05, 0.587, brass],
            [0.017, 0.521, honey],
          ],
          24,
          peacock,
        );
        ring(0.021, 0.418, 0.018, aqua);
        for (let i = 0; i < 3; i++)
          at(
            0,
            0,
            0,
            () => {
              rod([0.424, 0.032, 0], [0.104, 0.866, 0], 0.042, copper, 0.078);
              globe(0.424, 0.041, 0, 0.077, gilt, 8);
            },
            (i * tau) / 3,
          );
        turn(
          [
            [0.705, 0.114],
            [0.814, 0.229, brass],
            [0.92, 0.211, gilt],
            [0.994, 0.148, pine],
          ],
          12,
          bronze,
        );
        for (const s of sides) {
          rod([0, 0.911, 0.11 * s], [0, 1.374, 0.279 * s], 0.064, brass);
          globe(0, 1.389, 0.269 * s, 0.109, peacock, 10);
          globe(0, 1.389, 0.357 * s, 0.053, gilt, 8);
        }
        at(
          0,
          1.39,
          0,
          () => {
            turn(
              [
                [-0.986, 0.071],
                [-0.889, 0.071, bronze],
                [-0.856, 0.098, gilt],
                [-0.685, 0.098, pine],
                [-0.617, 0.16, copper],
                [-0.593, 0.179, honey],
                [-0.22, 0.19, peacock],
                [-0.19, 0.224, gilt],
                [0.16, 0.224, bronze],
                [0.205, 0.25, honey],
                [0.668, 0.283, peacock, jade],
                [0.72, 0.319, brass],
                [0.808, 0.32, copper],
                [0.832, 0.297, honey],
                [0.838, 0.269, bronze],
              ],
              20,
              pine,
            );
            globe(0, 0.832, 0, 0.259, 0x66dbea, 16, 0.286);
            for (let i = 0; i < 6; i++) {
              const a = (i * PI) / 3;
              rod(
                [0.25 * cos(a), 0.218, 0.25 * sin(a)],
                [0.279 * cos(a), 0.68, 0.279 * sin(a)],
                0.015,
                brass,
              );
            }
          },
          0,
          0,
          1.153,
        );
      },
      yaw,
      0,
      0,
      scale,
    );
  }
  telescope(21.94, 29.457, 1.14, -0.378);
  telescope(1.265, 27.502, 0.887, 0.211);
  // Suspended power lines sag below the lip. The green switch is operated
  // from the far gallery, across a full tile of impassable space.
  at(14, 0, 34, () => {
    for (const s of sides) {
      const cable = range(13, (j) => [(j - 6) * 0.1, -0.203 - 0.36 * sin((PI * j) / 12), s * 0.117]);
      for (let j = 1; j < cable.length; j++) rod(cable[j - 1], cable[j], 0.028, bronze, 0.028, 6);
      for (let j = 2; j < 12; j += 2) globe(...cable[j], 0.046, j === 6 ? lit(0x38ff96) : brass, 8);
    }
  });
  // Scalloped brass pendants at the ends of the cutaway ledges.
  for (const [x, z, w] of [
    [6.039, 35, 5.34],
    [23.512, 9, 3.414],
    [4.453, 8, 1.384],
    [10.41, 9, 2.31],
    [3.49, 22, 3.04],
    [17.957, 34, 5.011],
  ]) {
    at(x, -0.313, z + 0.5, () => {
      for (const s of sides)
        at(s * (w * 0.5 - 0.213), 0, 0, () => {
          at(
            0,
            0,
            0,
            () => {
              const shield = [
                [-0.127, -0.174],
                [0.127, -0.174],
                [0.109, 0.05],
                [0, 0.232],
                [-0.109, 0.05],
              ];
              inlay(shield, 0.024, brass);
              inlay(
                shield.map(([u, v]) => [u * 0.788, v * 0.799]),
                0.029,
                bronze,
              );
              star(0, 0.034, 0, 0.066, 0.134, honey);
            },
            0,
            PI / 2,
          );
          globe(0, -0.244, 0, 0.067, jade, 8, 1.314);
        });
    });
  }
  // Copper ties bridge the otherwise exposed joints of the stepped walls.
  for (const [x, z, y, span] of [
    [2.368, 27.88, 1.323, 0.91],
    [3.632, 27.88, 1.323, 0.91],
    [5.368, 2.799, 1.404, 0.788],
    [6.632, 2.799, 1.404, 0.788],
    [11.629, 3.558, 1.092, 1.697],
    [12.369, 31.83, 1.277, 0.96],
    [22.368, 20.323, 1.358, 1.939],
    [23.632, 20.323, 1.358, 1.939],
    [6.368, 18.389, 1.582, 1.742],
    [21.632, 5.834, 1.31, 0.92],
  ])
    at(x, 0, z, () => {
      slab(
        0.31,
        span + 0.115,
        0.136,
        [
          [-0.668, 0],
          [0.19, 0, bronze],
          [0.266, -0.036, brass],
          [y - 0.179, -0.036, peacock],
          [y - 0.134, 0.006, bronze],
          [y - 0.056, 0.006, copper],
          [y, -0.016, gilt],
        ],
        pine,
      );
      at(0, y, -0.13, () => garden(0.514));
    });

  // Stars below the parapets. Low-contrast, broken orbits keep empty
  // space distinct from the continuous, much brighter walkable lines.
  // Leave negative space to the renderer's indoor backdrop and its
  // contact shadows. A solid sky floor would pick up the outdoor fog.
  // Batch the much wider star fields separately, so their large bounds
  // don't keep the brass instruments in the frustum from other rooms.
  useBatch("star field");
  for (const [x, z, r] of [
    [23.5, 7.93, 4.1],
    [5.5, 32.461, 6.57],
    [8, 6, 6.127],
    [5.331, 21, 5.103],
    [23, 23, 4.318],
    [17.4, 34, 3.459],
  ]) {
    at(x, -1.493, z, () => {
      for (let i = 0; i < 279; i++) {
        const d = sqrt(random()) * (r + 6),
          t = tau * random();
        const a = d * cos(t),
          b = d * sin(t);
        const w = 0.013 + 0.026 * random() ** 3;
        if (i % 14 === 0) star(a, 0.049, b, w * 1.94, w * 3.13, i % 3 ? 0xa998e2 : 0x6dc5de);
        else
          inlay(
            [
              [a - w, b],
              [a, b - w],
              [a + w, b],
              [a, b + w],
            ],
            -0.051,
            i % 4 ? 0x8478b4 : 0xfdbf75,
          );
      }
      for (let i = 0; i < 9; i++) {
        const a = (tau * i) / 9;
        ring(0, r, 0.024, 0x544076, 10, a, 0.638);
        ring(0, r + 0.146, 0.017, 0x413967, 10, a + 0.17, 0.418);
        const u = (r - 0.012) * cos(a - 0.032),
          v = (r - 0.012) * sin(a - 0.032);
        star(u, 0.01, v, 0.092, 0.138, 0xc68975);
      }
    });
  }

  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.56 });
  for (const [key, b] of bins) {
    const geo = new T.BufferGeometry();
    for (const [name, array] of [
      ["position", b.p],
      ["normal", b.n],
      ["color", b.c],
    ])
      geo.setAttribute(name, new T.Float32BufferAttribute(array, 3));
    geo.setIndex(b.index);
    const mesh = new T.Mesh(geo, material);
    mesh.name = "Observatory " + key;
    mesh.castShadow = mesh.receiveShadow = true;
    root.add(mesh);
  }
}
