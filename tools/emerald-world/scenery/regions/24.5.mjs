// The pearl lock beneath the caldera. The north wall is a relief. The
// cut through the south sill leads back to the Route 126 trench.
export const name = "Underwater Sootopolis City";
export const actors = {};

export default function caldera(brush) {
  const { T, root, random, map } = brush;
  const { width, height, warps } = map;
  const solid = (x, z) => x < 0 || z < 0 || x >= width || z >= height || map.solid(x, z);
  const { sin, cos, PI, abs, exp, sqrt, floor, round, hypot, min, max } = Math;
  const { smoothstep: smooth, lerp } = T.MathUtils;
  const tau = PI * 2,
    sides = [-1, 1];
  const range = (a, b) => lerp(a, b, random());
  const jitter = (r) => range(-r, r);
  const pick = (a) => a[floor(random() * a.length)];
  const bell = (t) => exp(-t * t);
  // Keep the same dive camera and moving light as the neighbouring reefs.
  // The compiler's land and grass pass would bury the cut below the sill.
  if (brush.terrain) brush.terrain = () => {};

  const ink = 0x101530,
    deep = 0x15295c,
    cobalt = 0x1848a1,
    lapis = 0x196cc0;
  const tide = 0x29b4d5,
    glass = 0x91f3ff,
    nacre = 0xfff7db,
    salt = 0xffe7be;
  const chalk = 0xd4b898,
    marl = 0x908281,
    patina = 0x47607d,
    violet = 0x443450;
  const bronze = 0xa5532c,
    amber = 0xff9e29,
    sun = 0xffdd78;
  const colors = new Map();
  function paint(c) {
    if (c.isColor) return c;
    if (!colors.has(c)) colors.set(c, new T.Color(c));
    return colors.get(c);
  }
  const mix = (a, b, t) => paint(a).clone().lerp(paint(b), t);

  // Light from the cracks above the gate. Carry the same slant through
  // the stone, across the sand ripples and out into the suspended silt.
  // DiveLight supplies the moving wave fronts and the passing shoal.
  const shafts = [
    [5.34, 6.67, 0.56],
    [8.91, 6.01, 1.16],
    [12.95, 7.44, 0.8],
    [7.06, 3.96, 0.63],
    [11.62, 4.15, 0.51],
    [9.64, 8.49, 0.46],
  ];
  function light(x, y, z) {
    const u = x - 0.52 * y,
      v = z + 0.27 * y;
    let sum = 0;
    for (const [cx, cz, r] of shafts) {
      const a = (u - cx + 0.48 * (v - cz)) / r,
        b = (v - cz) / 1.52;
      if (abs(a) > 2.6 || abs(b) > 2.4) continue;
      sum +=
        bell(b) *
        (0.56 * bell(a) + 0.33 * bell(3.7 * a) + 0.21 * bell(8 * (a + 0.54)) + 0.16 * bell(9 * (a - 0.44)));
    }
    return sum;
  }

  // The packer batches by the midpoint of each mesh in five-tile cells.
  const patches = new Map();
  let batch;
  function at(x, z, layer = "reef") {
    const key = [floor((x + 0.5) / 5), floor((z + 0.5) / 5), layer].join();
    if (!patches.has(key)) patches.set(key, { p: [], c: [], i: [], layer });
    batch = patches.get(key);
  }
  const next = () => batch.p.length / 3;
  function vertex(x, y, z, hue, l = 1) {
    const c = paint(hue);
    if (batch.layer !== "sand") l *= 0.89 + 0.49 * light(x, y, z);
    batch.c.push(c.r * l, c.g * l, c.b * l);
    return batch.p.push(x, y, z) / 3 - 1;
  }
  const tri = (a, b, c) => batch.i.push(a, b, c);
  const quad = (a, b, c, d) => batch.i.push(a, b, d, b, c, d);
  function join(a, b, n, closed = true) {
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const j = (i + 1) % n;
      quad(a + i, b + i, b + j, a + j);
    }
  }
  function lid(first, n, top = true) {
    for (let j = 1; j < n - 1; j++) {
      if (top) tri(first, first + j + 1, first + j);
      else tri(first, first + j, first + j + 1);
    }
  }
  function lathe(x, y, z, rx, rz, rows, n = 12, flute = 0) {
    const a = next();
    for (const [h, r, c, l = 1] of rows) {
      const b = next();
      for (let i = 0; i < n; i++) {
        const t = (tau * i) / n,
          f = i % 2 ? flute : 0;
        vertex(x + rx * r * (1 - f) * cos(t), y + h, z + rz * r * (1 - f) * sin(t), c, l * (1 - 3 * f));
      }
      if (b !== a) join(b - n, b, n);
    }
    if (y + rows[0][0] > 0) lid(a, n, false);
    lid(next() - n, n);
  }
  function bead(x, y, z, r, hue, h = r, d = r, n = 7, l = 1) {
    const a = vertex(x, y - h, z, hue, l * 0.33);
    for (let j = 0; j < 2; j++) {
      for (let i = 0; i < n; i++) {
        const t = (tau * (i + j * 0.26)) / n;
        vertex(x + 0.91 * r * cos(t), y + h * (j - 0.48), z + 0.91 * d * sin(t), hue, l * (j ? 1.04 : 0.66));
      }
    }
    join(a + 1, a + n + 1, n);
    const b = vertex(x, y + h, z, hue, l * 1.46);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      tri(a, a + 1 + i, a + 1 + j);
      tri(b, a + 1 + n + j, a + 1 + n + i);
    }
  }
  // Tapered branches and raised filigree. The guide follows the face
  // of the wall, keeping the ridge on the outside of each turn.
  function cord(points, n = 6) {
    const a = next();
    for (let j = 0; j < points.length; j++) {
      const [x, y, z, r, c, l = 1] = points[j];
      const prev = points[max(j - 1, 0)],
        end = points[min(j + 1, points.length - 1)];
      const tangent = new T.Vector3(end[0] - prev[0], end[1] - prev[1], end[2] - prev[2]).normalize();
      const u = new T.Vector3(tangent.y, -tangent.x, 0).normalize();
      const v = u.clone().cross(tangent);
      const b = next();
      for (let i = 0; i < n; i++) {
        const t = (tau * i) / n,
          s = r * cos(t),
          f = r * sin(t);
        vertex(x + u.x * s + v.x * f, y + u.y * s + v.y * f, z + v.z * f, c, l * (0.92 + 0.16 * sin(t)));
      }
      if (j) join(b - n, b, n);
    }
    lid(a, n, false);
    lid(next() - n, n);
  }

  const gate = warps.reduce((sum, w) => sum + w.x, 0) / warps.length;
  const lip = warps[0].z + 0.5;
  const open = [],
    edge = [];
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      if (!solid(x, z)) open.push([x, z]);
      else if (sides.some((s) => !solid(x + s, z) || !solid(x, z + s))) edge.push([x, z]);
    }
  // Distance to the actual tile edges, including the asymmetric pockets
  // on either side. The south channel drops only *past* the two triggers.
  function coast(x, z) {
    const land = solid(round(x), round(z));
    let d = 9;
    for (const [u, v] of land ? open : edge) {
      const dx = max(0, abs(u - x) - 0.5),
        dz = max(0, abs(v - z) - 0.5);
      d = min(d, dx * dx + dz * dz);
    }
    return (land ? -1 : 1) * sqrt(d);
  }
  function bank(x, z, d = coast(x, z)) {
    if (d >= 0) return 0;
    const swell = 0.17 * sin(2.48 * x + z) + 0.09 * cos(4 * z - 1.6 * x);
    const height = (0.49 + swell) * smooth(-d, 0, 0.41) + (0.83 + swell) * smooth(-d, 0.53, 2.5);
    const channel = 1 - smooth(abs(x - gate), 0.98, 1.28);
    const cut = min(height, (0.29 + swell * 0.45) * smooth(-d, 0, 0.36) + 0.39 * smooth(-d, 0.56, 2.2));
    return z < lip ? height : lerp(cut, -1.25 * smooth(z, lip, lip + 2.8), channel);
  }
  function sand(x, z, d) {
    const a = sin(x * 2.4 + z * 1.13) * cos(z * 2.46 - 0.8 * x);
    const b = sin(8.1 * x - 3 * z) * cos(z * 7.3 + x * 4.6);
    const grain = sin(x * 19 + z * 7) * sin(27 * z - x * 13);
    const wash = 0.5 + 0.5 * sin(1.67 * x + 1.2 * z + a * 0.69);
    const line = sin(17 * z + 4 * x + 2.6 * sin(x * 2.81 + z * 0.7) + b * 0.45);
    const window = light(x, 0, z);
    const border = smooth(d + 0.05 * b + 0.028 * grain, -0.14, 0.79);
    const c = mix(0x353052, 0x6e9da2, 0.18 + 0.72 * border + 0.09 * a);
    c.lerp(paint(0xffcf88), smooth(border + 0.17 * a + 0.15 * wash + 0.27 * window, 0.47, 1.3));
    c.lerp(paint(0xffefbf), 0.54 * window);
    const glint = max(0, line) ** 4 * (0.064 + 0.174 * window);
    const throat = smooth(z, lip - 1.03, lip + 0.61) * (1 - smooth(abs(x - gate), 0.73, 1.21));
    // Two slivers of blue reflected off the lapis jambs taper into
    // the trench. Keep the deep water between them open.
    c.lerp(paint(ink), throat);
    const slit = x - gate + 0.19 * (z - lip);
    const skim = 0.52 * bell((slit + 0.56) / 0.19) + 0.26 * bell((slit - 0.59) / 0.1);
    c.lerp(paint(tide), throat * skim * bell((z - lip) / 1.18));
    return c.multiplyScalar(
      (0.56 + 0.14 * wash + 0.07 * line + 0.051 * b + 0.051 * grain + glint + 0.61 * window) *
        (0.51 + 0.49 * smooth(d, -0.41, 0.06)),
    );
  }
  // Concentrate samples in the lit sand. All tile boundaries are sampled
  // exactly, so no triangle slopes into a passable square.
  function bottom(x0, x1, z0, z1, step, rows = step) {
    at((x0 + x1) * 0.5, (z0 + z1) * 0.5, "sand");
    const stride = (x1 - x0) * step + 1;
    for (let j = 0; j <= (z1 - z0) * rows; j++)
      for (let i = 0; i < stride; i++) {
        const x = x0 + i / step,
          z = z0 + j / rows,
          d = coast(x, z);
        const fade = max(
          smooth(z, 10.55, 13.5),
          1 - smooth(z, 3.5, 4.31),
          1 - smooth(x, 3.5, 4.35),
          smooth(x, 14.6, 15.5),
        );
        const k = vertex(x, lerp(bank(x, z, d), -1.42, fade), z, sand(x, z, d).lerp(paint(ink), fade));
        if (i && j) quad(k - stride - 1, k - 1, k, k - stride);
      }
  }
  for (const x of [4.5, 9.5]) bottom(x, x + 5, 4.5, 9.5, 12);
  for (const x of [3.5, 14.5]) bottom(x, x + 1, 4.5, 9.5, 12);
  bottom(3.5, 15.5, 3.5, 4.5, 12);
  bottom(3.5, 15.5, 9.5, 13.5, 12, 4);
  // Bed of the outer trench, below the silhouettes at the far corners of
  // the portrait view. No enclosing volume or surface plane.
  at(9, -17, "sand");
  const bed = vertex(-23, -1.36, -54, ink);
  vertex(-23, -1.36, 20, deep);
  vertex(41, -1.36, 20, deep);
  vertex(41, -1.36, -54, ink);
  quad(bed, bed + 1, bed + 2, bed + 3);

  // Split volcanic columns, with an undercut and a thin, bleached rim
  // where the caldera has sheared off in shelves.
  function crag(x, y, z, w, h, d, hue, n = 9, splitCrown = false) {
    const start = next(),
      phase = range(0, tau),
      lean = jitter(0.126);
    const face = mix(hue, deep, 0.35),
      rim = mix(hue, chalk, 0.19);
    const rows =
      n === 6
        ? [
            [0, 1, ink, 0.63],
            [0.83, 0.86, face, 0.87],
            [1, 0.68, hue, 1.1],
          ]
        : [
            [0, 0.92, ink, 0.6],
            [0.31, 1, face, 0.65],
            [0.67, 0.86, face, 1],
            [0.73, 0.93, hue, 0.87],
            [0.94, 0.81, rim, 1],
            [1, 0.63, hue, 1.18],
          ];
    for (const [t, r, c, l] of rows) {
      const row = next();
      for (let j = 0; j < n; j++) {
        const a = (tau * j) / n + phase;
        const f = r * (0.94 + 0.105 * sin(3 * a + phase) + 0.076 * cos(5 * a - t));
        // Split only the upper course behind the three sluices. The
        // stepped fracture dies out before the planted lower shelves.
        const crown = splitCrown ? smooth(t, 0.67, 1) : 0;
        const split = 0.5 + 0.5 * cos(a + phase + 0.48 * sin(x));
        const tilt = 0.074 * sin(2 * a + phase) + 0.06 * cos(a) + crown * 0.16 * split ** 4;
        const bloom = crown * (0.08 + 0.43 * split ** 3) * (0.63 + 0.36 * cos(x * 2.1));
        const mineral = t === 0.73 ? mix(c, 0x88bccc, 0.23) : bloom ? mix(c, 0xc1dad7, bloom) : c;
        vertex(
          x + w * (f * cos(a) + lean * t),
          y + h * t * (1 + tilt),
          z + d * f * sin(a),
          mineral,
          l * (0.9 + 0.12 * cos(3 * a + phase) + 0.11 * sin(a + t)),
        );
      }
      if (row > start) join(row - n, row, n);
    }
    const center = vertex(x + w * lean, y + h * 1.047, z, hue, 1.27);
    for (let j = 0; j < n; j++) tri(center, center - n + ((j + 1) % n), center - n + j);
  }
  const stones = [0x404562, 0x475673, 0x626481, 0x695572, 0x425178, 0x676781];
  for (let ring = 0; ring < 3; ring++) {
    let x = -9;
    while (x < 29) {
      const w = range(1.3, 2.78),
        z = -8 + ring * 3.64 + min(6, 0.056 * (x - 9) ** 2);
      at(x, z);
      crag(
        x,
        -1.6,
        z,
        w,
        range(4.6, 9.2) - ring * 0.88,
        w * 1.19,
        mix(0x1c2751, pick(stones), ring * 0.34),
        6,
      );
      x += w * 1.12;
    }
  }
  // The broken crown of a circular retaining wall behind the sanctuary.
  function course(radius, level, rise, count, shift, gap) {
    const da = 2.54 / count;
    for (let j = 0; j < count; j++) {
      const a = -1.27 + (j + shift) * da;
      if (gap && (abs(a) < 0.24 || random() < 0.23)) continue;
      at(9 + radius * sin(a), 12 - radius * cos(a));
      const col = mix(0x4c5378, 0xb1a491, random() * 0.53),
        first = next();
      const h = level + rise + jitter(gap ? 0.22 : 0.038);
      for (const [y, bevel, color] of [
        [level, 0.05, deep],
        [level + 0.09, 0, patina],
        [h - 0.097, 0, col],
        [h, 0.064, mix(col, salt, 0.31)],
      ]) {
        const q = next();
        for (const [s, r] of [
          [-1, 1],
          [1, 1],
          [1, -1],
          [-1, -1],
        ]) {
          const t = a + s * (da * 0.49 - bevel / radius),
            b = radius + r * (0.52 - bevel);
          vertex(9 + b * sin(t), y + 0.14 * cos(6 * t), 12 - b * cos(t), color);
        }
        if (q > first) join(q - 4, q, 4);
      }
      lid(next() - 4, 4);
    }
  }
  course(11, 1.63, 1.05, 16, 0.5);
  course(11, 2.67, 0.52, 18, 0);
  course(11, 3.17, 0.86, 19, 0.5, true);
  for (let i = 0; i < 14; i++) {
    const x = 0.32 + 1.36 * i,
      z = 2.49 + min(2.94, 0.057 * (x - 9) ** 2);
    at(x, z);
    crag(x, -1.49, z, range(1.17, 1.54), range(3.02, 4.17), 1.32, pick(stones), 9, true);
  }
  for (const s of sides)
    for (let i = 0; i < 26; i++) {
      const x = gate + s * range(7.44, 13.8),
        z = range(4.95, 14.3);
      at(x, z);
      crag(x, -1.49, z, range(0.98, 2.06), range(2.71, 5.1), 1.54, pick(stones), 6);
    }

  // Follow the little elbows of the ROM wall with a broken basalt lip.
  // Leave space for the two carved jambs at the break in the south.
  for (const [x, z] of edge) {
    if ((z === 9 && abs(x - gate) < 2) || (z === 4 && x >= 7 && x <= 11)) continue;
    at(x, z);
    const south = z >= 9 || (x === 5 && z === 8) || z === 5;
    crag(x, -0.272, z, 0.55, 0.272 + (south ? range(0.27, 0.47) : range(0.63, 1.16)), 0.55, pick(stones));
    for (let i = 0; i < 4; i++) {
      const u = x + jitter(0.44),
        v = z + jitter(0.44),
        r = min(range(0.13, 0.31), 0.085 - coast(u, v));
      crag(u, bank(u, v) * 0.56 - 0.092, v, r, r * range(1.06, 1.64), 0.86 * r, pick(stones), 7);
    }
  }
  for (const [x, z, w, h, d] of [
    [3.39, 6.16, 0.92, 2.19, 1.51],
    [3.31, 8.5, 1.12, 1.49, 1.54],
    [4.57, 9.33, 1.18, 0.87, 1],
    [14.52, 5.3, 0.99, 1.34, 1.22],
    [15.69, 6.64, 1.01, 1.84, 1.44],
    [15.86, 8.68, 1.04, 1.15, 1.46],
    [6.09, 3.91, 0.73, 1.34, 0.91],
    [12.14, 4.09, 0.72, 1.38, 0.98],
    [4.05, 4.29, 0.95, 1.9, 0.79],
  ]) {
    at(x, z);
    crag(x, -0.52, z, w, h + 0.52, d, pick(stones));
  }
  for (const s of sides)
    for (let i = 0; i < 18; i++) {
      const x = gate + s * (1.72 + i * 0.48),
        z = 10.37 + jitter(0.48);
      at(x, z);
      crag(x, -1.44, z, range(0.58, 1.18), range(1.74, 2.33), range(0.85, 1.29), pick(stones), 8);
      crag(x, -1.6, z + 2.24, range(0.9, 1.6), range(1.84, 3.23), range(1.17, 2.19), deep, 6);
    }

  // Stone and enamel in a vertical plane. Each radial profile turns
  // forward towards the swimmer. Wedges have their own bevels and soffits.
  function arc(x, y, z, a, b, rows, n, yaw = 0) {
    const start = next();
    const dx = cos(yaw),
      dz = sin(yaw);
    for (const [r, depth, color, l = 1] of rows) {
      const k = next();
      for (let j = 0; j <= n; j++) {
        const t = lerp(a, b, j / n),
          u = r * cos(t);
        vertex(x + u * dx - depth * dz, y + r * sin(t), z + u * dz + depth * dx, color, l);
      }
      if (k !== start) join(k - n - 1, k, n + 1, false);
    }
  }
  // Fragments of a much older arcade follow the curve of the outer
  // retaining wall. Leave a break above the pearl for the central light.
  for (const s of sides)
    for (let i = 0; i <= 4; i++) {
      const a = s * (0.213 + 0.182 * i);
      const x = 9 + 10.73 * sin(a),
        z = 12 - 10.73 * cos(a);
      at(x, z);
      lathe(
        x,
        2.67,
        z,
        0.29,
        0.29,
        [
          [0, 1.22, ink],
          [0.57, 1.17, patina],
          [0.64, 0.98, deep],
          [1.48, 0.84, 0x566885],
          [1.55, 1.29, patina],
          [1.68, 1.26, 0x817d85],
        ],
        8,
      );
      if (i === 4) continue;
      const t = a + s * 0.091;
      for (let j = 0; j < 7; j++) {
        if (i === (s < 0 ? 0 : 2) && j >= 2 && j <= 4) continue;
        arc(
          9 + 10.686 * sin(t),
          4.31,
          12 - 10.686 * cos(t),
          (j * PI) / 7,
          ((j + 0.985) * PI) / 7,
          [
            [0.758, -0.34, ink],
            [0.758, 0.19, deep],
            [0.82, 0.265, patina],
            [1.041, 0.25, j % 2 ? 0x596581 : 0x717489],
            [1.07, 0.159, 0x797a87],
            [1.07, -0.32, deep],
          ],
          3,
          t,
        );
      }
    }
  function arch(x, y, z, r, count) {
    arc(
      x,
      y,
      z,
      0,
      PI,
      [
        [0.92 * r, 0.06 * r, marl],
        [0.94 * r, 0.147 * r, sun],
        [0.975 * r, 0.162 * r, amber],
        [r, 0.117 * r, bronze],
        [1.012 * r, 0.04 * r, cobalt],
        [1.056 * r, 0.097 * r, lapis],
        [1.075 * r, 0.148 * r, glass],
        [1.1 * r, 0.148 * r, lapis],
        [1.12 * r, 0.079 * r, deep],
        [1.38 * r, -0.04 * r, patina],
        [1.445 * r, 0.003 * r, chalk],
        [1.445 * r, -0.35 * r, marl],
      ],
      count * 3,
    );
    for (let j = 0; j < count; j++) {
      const a = ((j + 0.027) * PI) / count,
        b = ((j + 0.973) * PI) / count;
      const key = j === (count - 1) * 0.5,
        w = key ? 1.52 : 1.395 + jitter(0.024);
      const c = key ? sun : mix(chalk, nacre, range(0.18, 0.97));
      const k = next();
      arc(
        x,
        y,
        z,
        a,
        b,
        [
          [1.115 * r, 0.022 * r, violet],
          [1.115 * r, 0.129 * r, chalk],
          [1.153 * r, 0.151 * r, c],
          [(w - 0.045) * r, 0.173 * r, c],
          [w * r, 0.134 * r, salt],
          [w * r, -0.096 * r, patina],
        ],
        3,
      );
      for (let i = 1; i < 5; i++) {
        tri(k, k + 4 * (i + 1), k + 4 * i);
        tri(k + 3, k + 3 + 4 * i, k + 3 + 4 * (i + 1));
      }
      const t = (a + b) * 0.5,
        u = x + r * 1.264 * cos(t),
        v = y + r * 1.264 * sin(t);
      if (j % 2 || key) {
        bead(u, v, z + 0.17 * r, 0.077 * r, bronze, 0.077 * r, 0.044 * r);
        bead(u, v, z + 0.188 * r, 0.058 * r, key ? glass : cobalt, 0.058 * r, 0.053 * r);
      }
    }
  }
  function pillar(x, z, y, r) {
    lathe(
      x,
      -0.04,
      z,
      r,
      r,
      [
        [0, 1.29, ink],
        [0.17, 1.33, patina],
        [0.25, 1.31, chalk],
        [0.31, 1.12, salt],
        [0.35, 1.09, bronze],
        [0.41, 1.11, amber],
        [0.46, 0.94, lapis],
      ],
      10,
    );
    lathe(
      x,
      0.36,
      z,
      r,
      r,
      [
        [0, 0.96, deep],
        [0.121, 0.91, cobalt],
        [0.182, 0.837, tide],
        [0.229, 0.823, chalk],
        [y - 0.62, 0.71, salt],
        [y - 0.52, 0.802, nacre],
        [y - 0.46, 0.82, bronze],
      ],
      20,
      0.094,
    );
    lathe(
      x,
      y - 0.135,
      z,
      r,
      r,
      [
        [0, 0.86, bronze],
        [0.055, 1, amber],
        [0.104, 1.02, sun],
        [0.154, 1.17, deep],
        [0.256, 1.26, lapis],
        [0.319, 1.31, salt],
        [0.39, 1.31, nacre],
        [0.443, 1.11, chalk],
      ],
      12,
    );
    for (let i = 0; i < 5; i++) {
      const a = (PI * (i + 0.5)) / 5;
      bead(x + r * 1.206 * cos(a), y + 0.084, z + r * 1.206 * sin(a), 0.054, amber, 0.076, 0.054, 5);
    }
  }

  // A scallop vault cut into the double leaf. The ribs meet at the pearl,
  // with a pair of scrolls sealing the seam below it. No dark door hole.
  function conch(x, y, z, r, ribs) {
    const a = next();
    for (const [h, c] of [
      [-0.085, ink],
      [0.29, deep],
      [y * 0.74, cobalt],
      [y, deep],
    ]) {
      for (let j = 0; j <= 16; j++) {
        const u = j / 8 - 1;
        vertex(x + r * u, h, z - r * (0.016 * cos(PI * j) + 0.045 * u * u), c);
      }
      if (h > 0) join(next() - 17, next() - 34, 17, false);
    }
    const centers = next() - 17;
    for (let j = 0; j <= 16; j++) vertex(x + r * (j / 8 - 1), y, z - r * 0.42, patina);
    join(centers + 17, centers, 17, false);
    for (const s of sides) {
      const k = next(),
        b = s < 0 ? a : a + 16;
      for (const h of [-0.085, y]) vertex(x + s * r, h, z - 0.42 * r, patina);
      if (s < 0) quad(b, b + 51, k + 1, k);
      else quad(b, k, k + 1, b + 51);
    }
    arc(
      x,
      y,
      z,
      0,
      PI,
      [
        [0.052 * r, -0.056 * r, ink],
        [1.02 * r, -0.06 * r, deep],
      ],
      ribs * 3,
    );
    // Each flute has a concave base, a round tongue and a bright edge.
    for (let j = 0; j < ribs; j++) {
      const start = next();
      const face = mix(lapis, 0x50e8ef, 0.12 + 0.61 * bell((j / ribs - 0.62) / 0.19));
      for (const [h, d, c] of [
        [0.066, 0.016, ink],
        [0.38, 0.103, cobalt],
        [0.74, 0.09, face],
        [0.794, 0.074, glass],
        [0.835, 0.046, lapis],
        [0.97, -0.03, deep],
      ]) {
        const k = next();
        for (let i = 0; i <= 6; i++) {
          const t = (PI * (j + i / 6)) / ribs,
            f = sin((PI * i) / 6);
          const w = r * (h + 0.079 * f * h * (h < 0.9 ? 1 : 0));
          vertex(
            x + cos(t) * w,
            y + sin(t) * w,
            z + r * (d + f * 0.053),
            i === 0 || i === 6 ? deep : c,
            0.49 + 0.79 * f,
          );
        }
        if (k !== start) join(k - 7, k, 7, false);
      }
      const t = ((j + 0.5) * PI) / ribs;
      bead(
        x + 0.897 * r * cos(t),
        y + 0.897 * r * sin(t),
        z + 0.039 * r,
        0.024 * r,
        sun,
        0.024 * r,
        0.032 * r,
        5,
      );
    }
    for (const s of sides) {
      const wave = [];
      for (let j = 0; j <= 25; j++) {
        const t = j / 25,
          a = 2.91 + t * 7.95,
          w = 0.489 - 0.441 * t;
        wave.push([
          x + s * r * (0.513 + cos(a) * w),
          y * 0.521 + r * w * 0.747 * sin(a),
          z + 0.076 * r,
          r * (0.071 - 0.048 * t),
          mix(amber, sun, t),
        ]);
      }
      cord(wave);
      for (let i = 0; i < 5; i++) {
        const t = (i * tau) / 5;
        bead(
          x + s * r * (0.513 + 0.107 * cos(t)),
          y * 0.521 + 0.107 * r * sin(t),
          z + 0.051 * r,
          0.029 * r,
          glass,
        );
      }
    }
    arc(
      x,
      y,
      z,
      0,
      tau,
      [
        [0.19 * r, 0.118 * r, deep],
        [0.24 * r, 0.185 * r, sun],
        [0.296 * r, 0.159 * r, amber],
        [0.354 * r, 0.084 * r, bronze],
        [0.373 * r, 0.008 * r, ink],
      ],
      32,
    );
    // The pearl reflects the blue soffit below and a long, warm window
    // above. Turn the highlight across its convex face into the bezel.
    const foot = vertex(x, y - 0.222 * r, z + 0.177 * r, lapis);
    for (let j = 1; j < 8; j++) {
      const a = (PI * j) / 8,
        row = next();
      for (let i = 0; i < 16; i++) {
        const t = (tau * i) / 16,
          u = sin(a) * cos(t),
          v = -cos(a),
          d = sin(a) * sin(t);
        const sheen = bell((u + 0.34 * v + 0.11) / 0.37) * smooth(d + 0.63 * v, 0, 1);
        const c = mix(0x2979aa, 0x89edff, smooth(v + 0.35 * d, -0.81, 0.54));
        c.lerp(paint(nacre), smooth(v + 0.31 * d, -0.07, 0.81));
        vertex(x + 0.222 * r * u, y + 0.222 * r * v, z + r * (0.177 + 0.169 * d), c, 0.71 + 0.73 * sheen);
      }
      if (j > 1) join(row - 16, row, 16);
    }
    const tip = vertex(x, y + 0.222 * r, z + 0.177 * r, nacre);
    for (let i = 0; i < 16; i++) {
      const j = (i + 1) % 16;
      tri(foot, foot + 1 + i, foot + 1 + j);
      tri(tip, tip - 16 + j, tip - 16 + i);
    }
    bead(x - r * 0.078, y + r * 0.151, z + 0.284 * r, r * 0.044, 0xffffff, r * 0.037, r * 0.027, 8, 2);
    // The two leaves meet over a continuous, tide-stained threshold.
    for (const s of sides) {
      const u = x + s * 0.041 * r;
      cord([
        [u, 0.15, z + 0.042 * r, 0.03 * r, bronze],
        [u, y - 0.24 * r, z + 0.042 * r, 0.022 * r, sun],
      ]);
    }
    const sill = next();
    for (const [h, d, c] of [
      [-0.11, 0.38, deep],
      [0.18, 0.38, patina],
      [0.25, 0.35, salt],
      [0.27, 0.27, chalk],
      [0.31, 0.25, amber],
      [0.33, 0.19, bronze],
      [0.33, -0.04, ink],
    ]) {
      for (const s of sides) vertex(x + s * r, h, z + d * r, c);
      if (next() > sill + 2) join(next() - 2, next() - 4, 2, false);
    }
  }
  at(9, 4);
  conch(9, 1.34, 3.91, 1.48, 13);
  arch(9, 1.34, 3.91, 1.48, 15);
  for (const s of sides) {
    pillar(9 + s * 1.786, 4.013, 1.36, 0.361);
    // Smaller blind sluices, set a course lower on the two shoulders.
    const x = 9 + s * 3.68;
    at(x, 5);
    conch(x, 0.961, 4.998, 0.683, 7);
    arch(x, 0.961, 4.998, 0.683, 9);
    for (const t of sides) pillar(x + t * 0.852, 5.09, 0.962, 0.222);
  }

  // The return gate is open to the camera. Its springers finish well
  // below the swimmer, with a matching pearl on each surviving stump.
  for (const s of sides) {
    const x = gate + s * 1.437,
      z = lip + 0.543;
    at(x, z);
    lathe(
      x,
      -0.28,
      z,
      0.392,
      0.412,
      [
        [0, 1.24, ink],
        [0.47, 1.34, patina],
        [0.59, 1.33, chalk],
        [0.67, 1.14, salt],
        [0.71, 1, bronze],
        [0.758, 1.08, sun],
        [0.803, 0.89, cobalt],
        [0.96, 0.84, lapis],
        [1.014, 0.927, amber],
        [1.077, 0.914, sun],
        [1.12, 0.69, patina],
      ],
      10,
    );
    bead(x, 0.843, z, 0.209, nacre, 0.183, 0.209, 12, 1.86);
    for (let i = 0; i < 6; i++) {
      const v = lip + 0.044 + i * 0.35,
        u = gate + s * (1.084 + 0.049 * i);
      const h = bank(u, v);
      crag(u, h - 0.43, v, 0.152, 0.55, 0.252, i % 2 ? patina : chalk, 6);
    }
  }

  // Glazed fragments of the city's compass mosaic. Sand has drifted
  // across the east side. Keep the centre of the light well bare.
  at(9, 6, "sand");
  function tessera(x, z, a, r, w, c, angle = 0.05) {
    const k = next();
    for (const [radius, h, l] of [
      [r - w, 0.006, 0.58],
      [r - w * 0.82, 0.014, 1.24],
      [r + w * 0.79, 0.014, 1],
      [r + w, 0.006, 0.52],
    ]) {
      for (const t of [a + angle, a, a - angle]) vertex(x + radius * cos(t), h, z + radius * sin(t), c, l);
      if (next() > k + 3) join(next() - 6, next() - 3, 3, false);
    }
  }
  for (let j = 0; j < 48; j++) {
    const a = (tau * j) / 48,
      drift = 0.23 + 0.28 * sin(a * 3 + 0.7) + 0.26 * cos(a - 0.21);
    if (random() < drift) continue;
    tessera(9, 6, a, 1.205 + jitter(0.009), 0.057, j % 6 ? (j % 2 ? lapis : tide) : amber, 0.059);
    if (random() > 0.25) tessera(9, 6, a, 1.311, 0.025, mix(amber, salt, random()), 0.063);
  }
  for (let j = 0; j < 8; j++) {
    const a = (j * PI) / 4,
      k = next();
    for (const [w, d, c] of [
      [0.284, 0, patina],
      [0.45, 0.124, cobalt],
      [j % 2 ? 0.683 : 0.86, 0, salt],
      [0.45, -0.124, tide],
      [0.51, 0, amber],
    ]) {
      vertex(
        9 + cos(a) * w - sin(a) * d,
        0.009 + (next() === k + 4 ? 0.009 : 0),
        6 + sin(a) * w + cos(a) * d,
        c,
      );
    }
    for (let i = 0; i < 4; i++) tri(k + i, k + ((i + 1) % 4), k + 4);
  }
  // Broken bands of lapis on the downslope. No high lintel across either
  // trigger, even when the camera follows the rider right up to the sill.
  at(gate, lip, "sand");
  for (const s of sides)
    for (let j = 0; j < 11; j++) {
      const z = lip - 0.768 + j * 0.237,
        w = 0.83 - 0.112 * smooth(z, lip, lip + 1.41);
      for (const t of [-0.106, 0, 0.106]) {
        const x = gate + s * w;
        for (const dx of [-0.068, -0.034, 0.034, 0.068]) {
          const v = z + t + 0.17 * dx * s;
          vertex(
            x + dx,
            0.016 + bank(x + dx, v),
            v,
            abs(dx) > 0.04 ? bronze : j % 3 ? lapis : sun,
            1.22 - 0.86 * smooth(z, lip, lip + 1.42),
          );
        }
        if (t > -0.1) join(next() - 8, next() - 4, 4, false);
      }
    }

  // Folded laminaria. Keep G > B > R along the whole blade, including
  // the rib, curled tip and dark root, after the packer's colour quantisation.
  function kelp(x, y, z, h, spread, count, depth = 1) {
    at(x, z, "kelp");
    const a = range(0, tau),
      n = depth < 1 ? 6 : h > 0.81 ? 9 : 5;
    for (let blade = 0; blade < count; blade++) {
      const phase = a + blade * 2.4,
        dx = cos(phase),
        dz = sin(phase);
      const size = h * range(0.63, 1.16),
        s = spread * range(0.56, 1.24);
      const twist = range(0.59, 1.97),
        curl = size * range(0.041, 0.109);
      const w = range(0.068, 0.132) * min(1.34, sqrt(size));
      const hue = pick([0x27dba1, 0x2ed0b3, 0x53ec90, 0x85efae]);
      const offset = jitter(0.12);
      for (let j = 0; j <= n; j++) {
        const t = j / n,
          angle = phase + twist * t;
        const arc = s * (0.106 + 0.94 * t * t) + t * curl * sin(6 * t + phase);
        const u = x + dx * arc + size * 0.085 * t + curl * t * sin(7 * t + x + phase * 0.29);
        const v = z + dz * arc * 0.78 + offset * t + 0.44 * curl * t * cos(8 * t + phase);
        const level = y + size * t * (1 - 0.08 * t * t);
        const span = w * (0.1 + 0.9 * sin(PI * t) ** 0.68) * (0.93 + 0.19 * cos(11 * t + phase));
        const c = mix(0x0c564a, hue, 0.04 + 0.94 * t * t);
        for (const k of [-1, 0, 1]) {
          const keel = k ? 0 : span * 0.64;
          vertex(
            u - k * sin(angle) * span + keel * cos(angle),
            level + k * span * 0.17,
            v + k * cos(angle) * span + keel * sin(angle),
            c,
            depth * (k ? 0.88 : 1.39),
          );
        }
        if (j) join(next() - 6, next() - 3, 3, false);
      }
    }
  }

  // The taller groves stand behind the lips of the walls. Break their
  // silhouettes against the next tier, with skylights between clumps.
  for (const [x, y, z, h, s] of [
    [3.35, 1.14, 5.14, 2.52, 0.54],
    [4.08, 0.65, 5.97, 1.43, 0.23],
    [3.86, 0.51, 7.26, 1.78, 0.31],
    [3.57, 0.7, 8.15, 1.82, 0.48],
    [6.29, 1.15, 4.37, 1.18, 0.26],
    [6.48, 1.88, 3.31, 1.79, 0.51],
    [11.82, 1.03, 4.28, 1.49, 0.29],
    [12.42, 1.98, 3.19, 1.94, 0.35],
    [14.03, 1.22, 4.89, 1.71, 0.34],
    [14.92, 0.87, 6.09, 1.4, 0.25],
    [15.27, 0.69, 7.62, 1.43, 0.35],
    [15.99, 0.79, 8.79, 1.98, 0.47],
    [5.62, 2.48, 2.53, 1.92, 0.66],
    [10.74, 2.96, 1.56, 1.43, 0.46],
    [14.77, 1.8, 3.81, 2.55, 0.49],
    [8.17, 2.3, 2.5, 1.63, 0.4],
  ])
    kelp(x, y - 0.25, z, h, s, 8);
  for (let j = 0; j < 32; j++) {
    const x = range(-2, 21),
      z = range(-2, 2) + min(3.7, 0.064 * (x - 9) ** 2);
    kelp(x, -1.42, z, range(5.15, 7.03), range(0.42, 0.79), 5, 0.42);
  }
  for (let j = 0; j < 104; j++) {
    const x = range(4.22, 14.77),
      z = range(4.31, 8.88),
      d = coast(x, z);
    if (d > -0.174 || d < -0.49 || (abs(x - gate) < 1.42 && z > 7) || (abs(x - 9) < 1.29 && z < 5.14))
      continue;
    const h = range(0.26, 0.76) * (z > 8 ? 0.59 : 1);
    kelp(x, bank(x, z) - 0.065, z, h, min(h * 0.46, 0.173), 6);
  }

  // Sea fans grow in a single curving plane. Each branch divides into
  // successively warmer tips, with pale polyps on the youngest growth.
  const rose = [0xa22952, 0xff4057, 0xff9356, 0xffc690];
  const peach = [0xb03542, 0xff6334, 0xffb431, 0xffeb98];
  const orchid = [0x633581, 0xba448f, 0xff7ca3, 0xffdcc8];
  function colony(x, y, z, r) {
    at(x, z);
    // Encrusting bases run back into the underlying shelf, even across
    // fissures between two outcrops.
    const h = y - min(-0.04, bank(x, z) - 0.09);
    lathe(
      x,
      y - h,
      z,
      r,
      r * 0.86,
      [
        [0, 1.16, ink],
        [h * 0.78, 1, patina],
        [h * 0.95, 0.94, 0x747591],
        [h + 0.039, 0.61, 0x988a81],
      ],
      7,
      0.045,
    );
  }
  function fan(x, y, z, h, angle, palette) {
    colony(x, y, z, 0.17 * h);
    const dx = cos(angle),
      dz = sin(angle);
    function branch(u, v, w, a, size, r, level) {
      const tilt = a + jitter(0.23);
      const b = u + 0.53 * size * sin(a),
        f = v + 0.53 * size * cos(a);
      const p = b + 0.47 * size * sin(tilt),
        q = f + 0.47 * size * cos(tilt),
        e = w + jitter(0.17) * size;
      const tone = palette[3 - level],
        tip = palette[min(3, 4 - level)];
      const point = (i, j, k, r, c) => [
        x + h * (i * dx - dz * k),
        y + h * j,
        z + h * (k * dx + i * dz),
        h * r,
        c,
        1.68,
      ];
      cord([point(u, v, w, r, tone), point(b, f, w, 0.84 * r, tone), point(p, q, e, 0.69 * r, tip)], 4);
      if (level) {
        for (const s of sides)
          branch(
            p,
            q,
            e,
            tilt * 0.69 + s * range(0.34, 0.82),
            size * range(0.64, 0.87),
            r * 0.693,
            level - 1,
          );
        if (level === 2) branch(b, f, w, tilt + (p < 0 ? -1 : 1) * 1.01, size * 0.47, r * 0.52, 0);
      } else {
        const [cx, cy, cz] = point(p, q, e, r, tip);
        bead(cx, cy, cz, h * r * 1.04, tip, h * r * 1.24, h * r, 4, 1.6);
      }
    }
    branch(0, 0, 0, 0.04, 0.378, 0.083, 3);
    for (const s of sides) branch(0, 0.157, 0.01, s * 0.97, 0.32, 0.056, 2);
  }
  // Ruffled plates with a shaded underside and a narrow, growing edge.
  function plates(x, y, z, r, palette) {
    colony(x, y, z, r * 0.52);
    const phase = range(0, tau);
    for (let i = 0; i < 4; i++) {
      const t = phase + 2.4 * i,
        w = r * (1 - 0.121 * i),
        h = y + r * (0.1 + 0.198 * i);
      const a = x + w * 0.43 * cos(t),
        b = z + w * 0.42 * sin(t),
        n = 12;
      const start = next();
      for (const [span, lift, c] of [
        [0.28, -0.44, 0],
        [0.94, -0.054, 1],
        [1, 0.027, 3],
        [0.909, 0.058, 2],
        [0.65, 0.063, 1],
        [0.28, -0.048, 0],
      ]) {
        const row = next();
        for (let j = 0; j < n; j++) {
          const angle = (j * tau) / n;
          const fold = 0.16 * sin(4 * angle + t) + 0.074 * cos(7 * angle);
          const q = span * w * (1 + 0.137 * sin(3 * angle + t));
          vertex(
            a + q * cos(angle),
            h + w * lift + q * (fold + 0.22 * cos(angle - t)),
            b + 0.81 * q * sin(angle),
            palette[c],
            1.51 + 0.15 * cos(j * 2.9),
          );
        }
        if (row !== start) join(row - n, row, n);
      }
      lid(next() - n, n);
    }
  }
  // Little clusters of hollow flared sponges.
  function sponges(x, y, z, r, palette) {
    colony(x, y, z, r * 0.92);
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4,
        w = i ? 0.58 * r : 0,
        h = r * range(0.73, 1.89),
        f = r * range(0.17, 0.289);
      const start = next(),
        n = 6;
      for (const [d, s, c, l] of [
        [-0.27, 0.71, 0, 0.5],
        [0.54, 0.81, 1, 1],
        [0.91, 1.14, 2, 1.32],
        [1, 1, 3, 1.51],
        [0.962, 0.703, 2, 1],
        [0.69, 0.54, 0, 0.18],
      ]) {
        const row = next();
        for (let j = 0; j < n; j++) {
          const t = (j * tau) / n,
            g = w * (0.74 + 0.47 * d);
          vertex(
            x + cos(a) * g + s * f * cos(t),
            y + h * d + f * 0.12 * sin(3 * t + a),
            z + sin(a) * g + s * f * sin(t),
            palette[c],
            l,
          );
        }
        if (row !== start) join(row - n, row, n);
      }
      lid(next() - n, n);
    }
  }

  // Two contrasting gardens frame the open pool. Keep the centre clear
  // on the approach from below and when diving back down from the city.
  for (const args of [
    [3.83, 1.68, 6.52, 1.39, 1.02, rose],
    [4.15, 0.71, 7.54, 0.83, 1.08, peach],
    [5.97, 1.29, 4.81, 0.81, 0.17, rose],
    [6.61, 1.61, 3.61, 1.16, 0.32, peach],
    [11.43, 0.31, 4.12, 0.74, -0.18, peach],
    [11.82, 1.19, 4.13, 1.06, -0.69, orchid],
    [13.94, 0.67, 5.4, 0.91, -0.27, rose],
    [15.36, 1.08, 7.23, 1.47, -1.02, peach],
    [15.57, 1.84, 6.29, 1.31, -0.48, rose],
    [3.62, 2.02, 5.14, 1.7, 0.65, orchid],
    [4.56, 0.66, 8.59, 0.96, 0.86, rose],
    [15.39, 0.59, 8.9, 1.21, -0.86, orchid],
    [6.35, 0.54, 9.73, 0.79, 0.16, peach],
    [12.3, 0.58, 9.75, 0.77, 0.47, rose],
    [7.44, 0.37, 9.31, 0.54, -0.23, rose],
    [11.52, 0.35, 9.24, 0.64, 0.37, peach],
  ])
    fan(...args);
  for (const args of [
    [4.06, 1.55, 6.34, 0.36, peach],
    [3.75, 1.89, 5.69, 0.53, rose],
    [4.88, 0.47, 5.1, 0.33, orchid],
    [6.24, 0.5, 4.58, 0.23, rose],
    [7.06, 1.75, 4.05, 0.24, peach],
    [11.94, 0.42, 4.82, 0.35, peach],
    [12.94, 0.32, 5.19, 0.27, rose],
    [14.36, 1.22, 6.03, 0.37, rose],
    [15.36, 0.57, 7.87, 0.54, orchid],
    [15.13, 0.73, 8.36, 0.38, rose],
    [5.02, 0.31, 8.46, 0.46, peach],
    [6.98, 0.27, 9.22, 0.36, orchid],
    [12.74, 0.32, 9.09, 0.45, peach],
    [13.44, 0.42, 9.23, 0.39, rose],
  ])
    plates(...args);
  for (const args of [
    [4.29, 0.85, 7.04, 0.28, orchid],
    [5.21, 0.18, 5.29, 0.24, peach],
    [6.89, 0.23, 4.31, 0.19, rose],
    [10.9, 0.29, 4.29, 0.246, orchid],
    [12.14, 0.36, 5.29, 0.25, peach],
    [13.84, 0.22, 6.22, 0.27, orchid],
    [14.86, 0.97, 7.93, 0.32, peach],
    [5.17, 0.15, 8.08, 0.28, rose],
    [7.92, 0.26, 8.77, 0.217, peach],
    [11.19, 0.24, 8.78, 0.19, orchid],
    [13.69, 0.22, 8.81, 0.22, rose],
  ])
    sponges(...args);

  // Colonies growing on the crumbling outside of the sill. Distribute
  // them in small families so the blue stone still reads between them.
  for (const [x, y, z, w] of [
    [2.75, 1.94, 6.54, 1.18],
    [13.37, 1.92, 4.35, 0.82],
  ]) {
    at(x, z);
    crag(x, -1.45, z, w, y + 1.45, w * 0.97, patina);
  }
  for (const [x, y, z, k] of [
    [3.5, 1.45, 8.86, 1.19],
    [4.86, 0.76, 9.59, 0.94],
    [6.88, 0.72, 10.36, 0.83],
    [12.01, 0.69, 10.8, 0.78],
    [14.09, 0.64, 10.14, 1.12],
    [15.78, 1.06, 9.47, 1.28],
    [2.78, 1.92, 6.49, 1.25],
    [16.17, 1.63, 6.69, 1.46],
    [5.91, 2.12, 3.61, 0.82],
    [13.37, 1.92, 4.42, 0.74],
  ]) {
    plates(x, y - 0.12, z, 0.32 * k, pick([peach, orchid, rose]));
    for (let j = 0; j < 3; j++) {
      const u = x + jitter(0.42),
        v = z + jitter(0.29);
      kelp(u, y - 0.52, v, range(0.82, 1.47) * k, 0.36 * k, 5);
    }
  }
  // On tall screens the eye can follow the channel out past the second
  // pair of foundations. Keep these dark and lower than the near gate.
  for (const s of sides) {
    for (let i = 0; i < 8; i++) {
      const x = gate + s * (1.88 + i * 1.44),
        z = 14.48 + jitter(0.61);
      at(x, z);
      crag(x, -1.52, z, range(1.09, 1.73), range(1.81, 3.07), 1.67, deep, 6);
      kelp(x, -1.42, z, range(3.4, 4.3), 0.72, 5, 0.49);
    }
    const x = gate + s * 1.38;
    at(x, 12);
    lathe(
      x,
      -1.41,
      12,
      0.56,
      0.61,
      [
        [0, 1.39, ink],
        [1.18, 1.16, deep],
        [1.23, 1.23, patina],
        [1.35, 1.24, deep],
        [1.61, 1.09, cobalt],
        [1.7, 1.17, bronze],
        [1.79, 1.16, marl],
        [1.81, 0.85, patina],
      ],
      10,
    );
  }
  // Pockets of shell grit settle in the lee of boulders. Each chip has
  // a buried foot and a sunlit edge like the gravel along the town path.
  function chip(x, z, r) {
    const a = range(0, tau),
      h = bank(x, z),
      k = next();
    const c = pick([0x8a8490, 0xc19776, 0xffdda6, 0xf0a069, 0x78859c, 0xe8c294]);
    for (let j = 0; j < 5; j++) {
      const t = (tau * j) / 5,
        u = r * cos(t),
        v = r * 0.63 * sin(t);
      vertex(x + u * cos(a) - v * sin(a), h - 0.004, z + u * sin(a) + v * cos(a), c, 0.42 + 0.17 * cos(t));
    }
    vertex(x + r * 0.11, h + r * 0.38, z - r * 0.03, c, 1.24);
    for (let j = 0; j < 5; j++) tri(k + j, k + 5, k + ((j + 1) % 5));
  }
  function clearSand(x, z, r) {
    return (
      coast(x, z) > r &&
      hypot(x - 9, z - 6) > 1.39 + r &&
      !(abs(x - gate) < 1.15 + r && z > 7.43) &&
      hypot(x - round(x), z - round(z)) > r + 0.05
    );
  }
  for (const [x, z] of open) {
    at(x, z, "sand");
    for (let j = 0; j < 6; j++) {
      const u = x + jitter(0.5),
        v = z + jitter(0.5);
      if (!clearSand(u, v, 0.04) || (coast(u, v) > 0.83 && random() < 0.73)) continue;
      for (let i = 0; i < 6; i++) {
        const p = u + jitter(0.22),
          q = v + jitter(0.13),
          r = 0.026 + 0.094 * random() ** 3;
        if (clearSand(p, q, r)) chip(p, q, r);
      }
    }
  }
  // Radial pleats echo the large shells above. Only a few of the casts
  // are intact, the rest are worn down to the ridges in the sand.
  function scallop(x, z, r, angle, c) {
    at(x, z, "sand");
    const start = next();
    for (const w of [0.04, 0.61, 1]) {
      const k = next();
      for (let j = 0; j <= 14; j++) {
        const t = angle + (j - 7) * 0.17,
          ridge = j % 2;
        const d = r * w * (1 + ridge * 0.098);
        vertex(
          x + d * cos(t),
          -0.004 + r * (0.34 + 0.088 * ridge) * sin(w * PI),
          z + d * sin(t),
          mix(c, salt, w * 0.61),
          ridge ? 1.54 : 0.61,
        );
      }
      if (k !== start) join(k, k - 15, 15, false);
    }
  }
  for (const [x, z, r, a, c] of [
    [5.56, 7.28, 0.19, 0.38, amber],
    [7.29, 5.31, 0.156, 1.2, 0xfa7862],
    [8.01, 7.76, 0.163, 3.81, 0xe77882],
    [11.32, 6.27, 0.192, 0.26, amber],
    [13.61, 7.68, 0.178, 2.26, 0xe75f79],
    [10.8, 5.12, 0.162, 1.27, 0xff9964],
  ])
    scallop(x, z, r, a, c);

  function seaStar(x, z, r) {
    at(x, z, "sand");
    const phase = range(0, tau),
      center = vertex(x, 0.071, z, sun);
    for (let j = 0; j < 5; j++) {
      const a = (tau * j) / 5 + phase,
        k = next();
      for (const [len, angle, h, c] of [
        [0.39, -PI / 5, 0.003, bronze],
        [1, jitter(0.146), 0.007, amber],
        [0.39, PI / 5, 0.003, bronze],
        [0.46, 0, 0.056, 0xff6326],
      ])
        vertex(x + len * r * cos(a + angle), h, z + len * r * sin(a + angle), c, 1.74);
      tri(center, k + 3, k);
      tri(k, k + 3, k + 1);
      tri(k + 1, k + 3, k + 2);
      tri(center, k + 2, k + 3);
      bead(x + 0.47 * r * cos(a), 0.055, z + 0.47 * r * sin(a), 0.014, nacre, 0.013, 0.014, 4);
    }
  }
  seaStar(6.44, 6.58, 0.308);
  seaStar(12.52, 7.41, 0.264);
  seaStar(11.45, 7.86, 0.181);

  // The live water column owns drifting plankton and the rider's breath.
  // Sparse glints outline rising gas from fissures in the two reefs.
  // Only the crescent rim is geometry, leaving the interior transparent.
  function bubble(x, y, z, r) {
    for (const [a, b, l] of [
      [0.46, 2.86, 1.6],
      [3.25, 5.8, 0.77],
    ]) {
      for (let j = 0; j <= 8; j++) {
        const t = lerp(a, b, j / 8);
        for (const w of [1, 0.91 - 0.115 * sin((j * PI) / 8)]) {
          const h = r * w * sin(t);
          vertex(x + r * w * cos(t), y + 0.73 * h, z - 0.684 * h, w === 1 ? glass : tide, l);
        }
        if (j) join(next() - 4, next() - 2, 2, false);
      }
    }
    bead(x + r * 0.36, y + r * 0.39, z - r * 0.29, r * 0.212, 0xffffff, r * 0.187, r * 0.184, 5, 2.06);
  }
  for (const [x, z, h, n] of [
    [4.62, 6.34, 0.11, 8],
    [6.34, 5.48, 0.38, 11],
    [7.14, 8.49, 0.15, 6],
    [11.64, 5.23, 0.53, 9],
    [13.82, 6.46, 0.42, 8],
    [14.47, 8.43, 0.28, 7],
    [8.12, 3.76, 2.64, 5],
    [10.84, 8.97, 0.82, 5],
  ]) {
    at(x, z, "silt");
    let y = h;
    for (let j = 0; j < n; j++) {
      y += range(0.12, 0.39);
      bubble(x + 0.13 * sin(3.4 * y) + jitter(0.097), y, z + jitter(0.081), range(0.032, 0.096));
    }
  }
  // Small suspended flakes are denser in the bright shafts. Their
  // changing parallax gives depth without opaque ribbons of light.
  for (const [x, z, r] of shafts) {
    at(x, z, "silt");
    for (let j = 0; j < 51; j++) {
      const y = range(0.12, 4.69),
        v = range(-1, 1);
      const u = x + 0.52 * y + jitter(r * 0.91) - v * 0.48,
        w = z - 0.27 * y + v;
      if (y < 2 && ((abs(u - gate) < 1 && w > 6.9) || hypot(u - round(u), w - round(w)) < 0.18)) continue;
      const size = range(0.006, 0.019),
        len = size * range(1.07, 2.49);
      const k = vertex(u - size, y, w, glass, 0.56);
      vertex(u + len * 0.45, y + len, w - 0.33 * len, nacre, 1.96);
      vertex(u + size, y, w, glass, 0.84);
      vertex(u - len * 0.45, y - len, w + 0.33 * len, tide, 0.61);
      quad(k, k + 3, k + 2, k + 1);
    }
  }

  const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  for (const { p, c, i, layer } of patches.values()) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    g.setIndex(i);
    g.computeVertexNormals();
    const normal = g.attributes.normal;
    for (let j = 0; j < normal.count; j++) {
      const k = 3 * j;
      if (layer === "kelp") {
        const x = normal.getX(j),
          y = 0.41 + abs(normal.getY(j)),
          z = normal.getZ(j);
        const len = hypot(x, y, z);
        normal.setXYZ(j, x / len, y / len, z / len);
      } else if (c[k + 1] > c[k + 2] && c[k + 2] > c[k]) {
        // Reserve DiveLight's current response for flexible fronds.
        c[k + 2] = c[k + 1];
      }
    }
    g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
    const mesh = new T.Mesh(g, material);
    mesh.name = "Pearl lock · " + layer;
    if (layer === "sand" || layer === "silt") mesh.userData.fieldMaterial = 1;
    root.add(mesh);
  }
}
