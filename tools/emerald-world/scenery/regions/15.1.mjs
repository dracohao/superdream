// The gallery under the Sootopolis ballroom
export const name = "Sootopolis City Gym B1F";
export const indoor = true;

// The field supplies the actual trainer graphics, facing and battle state.
// Andrea & Connie / Brianna, Bridget, Tiffany, Bethany, Crissy & Olivia / Daphne & Annika
export const actors = {
  1: 1,
  2: 7,
  3: 4,
  4: 7,
  5: 7,
  6: 4,
  7: 1,
  8: 7,
  9: 4,
  10: 4,
};

export default function gallery({ T, root, map, random }) {
  const { PI, abs, floor, cos, sin, exp, hypot, min, max, round } = Math;
  const tau = 2 * PI,
    sides = [-1, 1];
  const range = (a, b) => a + (b - a) * random();
  const sample = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));
  const pick = (a) => a[floor(random() * a.length)];
  const bell = (t) => exp(-t * t);
  const smooth = T.MathUtils.smoothstep;
  const palette = new Map();
  function paint(c) {
    if (c.isColor) return c;
    if (!palette.has(c)) palette.set(c, new T.Color(c));
    return palette.get(c);
  }
  const tint = (c, k) => paint(c).clone().multiplyScalar(k);
  const mix = (a, b, t) =>
    paint(a)
      .clone()
      .lerp(paint(b), min(1, max(0, t)));
  const abyss = 0x0d112b,
    ink = 0x171937,
    indigo = 0x243063,
    lapis = 0x3557a6;
  const deep = 0x123956,
    tide = 0x167498,
    blue = 0x2bafca,
    ice = 0x8aebf5;
  const foam = 0xd9fffb,
    snow = 0xf4fbff,
    brass = 0xb06438,
    bronze = 0x613238;
  const gold = 0xffbb53,
    cream = 0xffe9aa,
    coral = 0xf46252,
    ruby = 0xac264b;
  const glow = tint(0xffeabb, 2.25),
    glint = tint(0xbaffff, 1.88);

  // The archive groups meshes by the centre of their bounds. Keep local
  // detailing with its parent and split the long surfaces into cullable bays.
  const bins = new Map();
  let batch;
  function at(x, z, material = 0) {
    const key = [floor((x + 0.5) / 5), floor((z + 0.5) / 5), material].join(",");
    if (!bins.has(key)) bins.set(key, { material, p: [], c: [], index: [] });
    batch = bins.get(key);
  }
  function point(x, y, z, color, light = 1) {
    const c = paint(color);
    batch.c.push(c.r * light, c.g * light, c.b * light);
    return batch.p.push(x, y, z) / 3 - 1;
  }
  const tri = (a, b, c) => batch.index.push(a, b, c);
  const quad = (a, b, c, d) => batch.index.push(a, b, c, a, c, d);
  function join(a, b, closed = true) {
    const n = max(a.length, b.length);
    for (let i = 0; i < n - (closed ? 0 : 1); i++) {
      const j = (i + 1) % n;
      if (a.length > 1) tri(a[i], b[i % b.length], a[j]);
      if (b.length > 1) tri(b[i], b[j], a[j % a.length]);
    }
  }

  // Profile rows run from foot to crown, with optional elliptical and
  // off-axis sections. Collapse the pole to one vertex, including in the pack.
  function turn(x, z, rows, n = 10, shape) {
    let last;
    for (const [k, [y, r, c, depth = r, dx = 0, dz = 0]] of rows.entries()) {
      const row = sample(r ? n : 1, (j) => {
        const a = (j * tau) / n;
        const [scale, rise, light] = shape && r ? shape(a, k, j) : [1, 0, 1];
        return point(x + dx + r * cos(a) * scale, y + rise, z + dz + depth * sin(a) * scale, c, light);
      });
      if (last) join(last, row);
      last = row;
    }
  }
  function bead(x, y, z, rx, ry, rz, c, n = 8) {
    if (rx < 0.065) {
      turn(
        x,
        z,
        [
          [y - ry, 0, tint(c, 0.66)],
          [y, rx, c, rz],
          [y + ry, 0, tint(c, 1.18)],
        ],
        5,
      );
      return;
    }
    turn(
      x,
      z,
      [
        [y - ry, 0, tint(c, 0.46)],
        [y - 0.54 * ry, 0.83 * rx, tint(c, 0.7), 0.83 * rz],
        [y + 0.25 * ry, rx, c, rz],
        [y + 0.79 * ry, 0.64 * rx, tint(c, 1.14), 0.64 * rz],
        [y + ry, 0, tint(c, 1.22)],
      ],
      n,
    );
  }

  // Variable-width filaments. Carry the binormal along the curve so a
  // hanging cord can turn into a hook without twisting the cross-section.
  function strand(nodes, radius, color, n = 6) {
    const line = nodes.map((p) => new T.Vector3(...p));
    let axis, last;
    for (const [i, p] of line.entries()) {
      const tangent = (line[i + 1] || p)
        .clone()
        .sub(line[i - 1] || p)
        .normalize();
      if (!axis) axis = abs(tangent.z) > 0.9 ? new T.Vector3(0, 1, 0) : new T.Vector3(0, 0, 1);
      const side = axis.clone().cross(tangent).normalize();
      axis = tangent.clone().cross(side);
      const r = nodes[i][3] ?? radius;
      const row = sample(r ? n : 1, (j) => {
        const a = (tau * j) / n;
        const v = p
          .clone()
          .addScaledVector(side, r * cos(a))
          .addScaledVector(axis, -r * sin(a));
        return point(v.x, v.y, v.z, nodes[i][4] ?? color);
      });
      if (last) join(last, row);
      last = row;
    }
  }
  function fill(loop, project, reverse = false) {
    const faces = T.ShapeUtils.triangulateShape(
      loop.map(([x, y]) => new T.Vector2(x, y)),
      [],
    );
    const vi = loop.map(([x, y]) => project(x, y));
    for (const [i, j, k] of faces) tri(vi[i], vi[reverse ? k : j], vi[reverse ? j : k]);
  }
  function tile(loop, y, c) {
    fill(loop, (x, z) => point(x, y, z, c), true);
  }
  function band(x, y, z, rx, rz, w, c, start = 0, arc = tau, n = 48) {
    const ring = (offset) =>
      sample(n + (arc === tau ? 0 : 1), (i) => {
        const a = start + (arc * i) / n;
        return point(x + (rx - offset) * cos(a), y, z + (rz - offset) * sin(a), c);
      });
    join(ring(0), ring(w), arc === tau);
  }
  function diamond(x, y, z, w, d, c) {
    tile(
      [
        [x - w, z],
        [x, z - d],
        [x + w, z],
        [x, z + d],
      ],
      y,
      c,
    );
  }

  // The six slide cells have MB_SLIDE_SOUTH. The extra clear cell behind
  // the ladder belongs to its approach. Keep the three fall zones and
  // the return landing on the same plane as all ten live trainers.
  const ladder = map.warps[0],
    mid = (map.width - 1) / 2;
  const halls = [],
    slides = [];
  for (let z = 0; z < map.height; z++) {
    const cells = sample(map.width, (x) => x).filter((x) => !map.solid(x, z) && map.tile(x, z) !== 0x20c);
    if (!cells.length) continue;
    const list = map.tile(mid, z) === 0x20f ? slides : halls;
    const left = cells[0] - 0.5,
      right = cells.at(-1) + 0.5;
    const prev = list.at(-1);
    if (prev && prev.l === left && prev.r === right && prev.b === z - 0.5) prev.b++;
    else list.push({ l: left, r: right, a: z - 0.5, b: z + 0.5 });
  }

  // Daylight refracts into a broad fan and two narrow spectral bands at
  // each break in the ballroom ice. Sample in world space across materials.
  const lights = [
    [2.64, 7.18, 0.92],
    [7.58, 6.67, 0.84],
    [12.91, 8.05, 1.03],
    [4.41, 13.4, 0.83],
    [9.5, 12.95, 1.21],
    [13.99, 14.23, 0.84],
    [5.09, 17.65, 1.05],
    [7.96, 18.15, 0.78],
    [11.36, 18.18, 1.3],
    [5.79, 23.16, 1.08],
    [9.46, 24.18, 0.74],
  ];
  function shaft(x, y, z) {
    let light = 0;
    for (const [u, v, w] of lights) {
      const dz = z - v + 0.33 * y;
      if (abs(dz) > 4) continue;
      const d = (x - u - 0.44 * y + 0.24 * dz) / w;
      if (abs(d) > 3) continue;
      light +=
        (0.55 * bell(d / 0.84) + 0.44 * bell((d + 0.26) / 0.22) + 0.24 * bell((d - 0.73) / 0.13)) *
        bell(dz / 1.65);
    }
    return light;
  }
  const marble = (x, z) =>
    sin(1.93 * x + 0.77 * z + sin(z * 1.8)) * 0.46 +
    0.29 * cos(4.5 * z - 3.24 * x) +
    0.15 * sin(x * 9.8 + z * 12.4) +
    0.1 * cos(21 * x - 13 * z);
  function ground(x, z, { l, r, a, b }) {
    const d = min(x - l, r - x, z - a, b - z);
    const caustic = sin(x * 4 + cos(z * 5) + z * 3.7) + 0.7 * sin(z * 6.7 - x * 2.6 + cos(4 * x));
    const hue = 0.46 + 0.3 * marble(x, z) + 0.14 * cos(0.85 * x + 0.73 * z);
    const c = mix(0x2d629b, 0x60adc9, hue);
    c.lerp(paint(0xb5fffb), 0.86 * shaft(x, 0, z) + 0.13 * bell((caustic - 0.22) * 4));
    c.lerp(paint(0x224170), 0.85 * (1 - smooth(d, 0.02, 0.54)));
    const lamp = bell(hypot((x - ladder.x) * 0.84, z - ladder.z + 0.31));
    return c.lerp(paint(0xffc581), 0.85 * lamp).multiplyScalar(range(0.94, 1.04));
  }
  // Shared edge vertices, irregular interior. Continuous gradients even
  // in the tiny polished slivers exposed between the brass inlays.
  function surface(l, r, a, b, h, n, m, color) {
    let last;
    for (let i = 0; i <= m; i++) {
      const strip = sample(n + 1, (j) => {
        const x = l + ((r - l) * (j + (j && j < n && i && i < m ? range(-0.29, 0.29) : 0))) / n;
        const z = a + ((b - a) * (i + (j && j < n && i && i < m ? range(-0.27, 0.27) : 0))) / m;
        return point(x, h, z, color(x, z));
      });
      if (last) join(last, strip, false);
      last = strip;
    }
  }
  function stroke(pts, y, width, c) {
    const edge = (side) =>
      pts.map(([x, z, k = 1], i) => {
        const a = pts[max(0, i - 1)],
          b = pts[min(pts.length - 1, i + 1)];
        const dx = b[0] - a[0],
          dz = b[1] - a[1];
        const t = (side * width * k) / hypot(dx, dz);
        return point(x - t * dz, y, z + t * dx, c);
      });
    join(edge(-1), edge(1), false);
  }

  // A scalloped stone apron, open at every slide and at the ladder recess.
  // Profile distances increase inwards, along the right of the directed edge.
  function coping(x, z, u, v) {
    const len = hypot(u - x, v - z),
      dx = (u - x) / len,
      dz = (v - z) / len;
    at((x + u) / 2, (z + v) / 2);
    const p = (t, d, y, c, k) => point(x + t * dx - d * dz, y, z + t * dz + d * dx, c, k);
    let last;
    const n = Math.ceil(len * 3);
    for (const [d, y, c] of [
      [0.07, -1.36, abyss],
      [0.04, -0.56, deep],
      [-0.01, -0.44, tide],
      [-0.04, -0.29, indigo],
      [-0.04, -0.145, lapis],
      [-0.08, -0.112, brass],
      [-0.08, -0.062, gold],
      [-0.055, -0.014, cream],
      [-0.01, 0.015, foam],
      [0.01, 0.006, ice],
    ]) {
      const row = sample(n + 1, (i) => p((len * i) / n, d, y, c, 0.94 + 0.13 * sin(i * 2)));
      if (last) join(last, row, false);
      last = row;
    }
    at((x + u) / 2, (z + v) / 2, 6);
    for (const [d, w, c] of [
      [0.003, 0.156, deep],
      [0.033, 0.023, gold],
      [0.14, 0.032, cream],
      [0.182, 0.017, tide],
    ]) {
      const inset = d > 0.12 ? d : 0;
      const y = d === 0.003 ? 0.002 : 0.005;
      quad(p(inset, d, y, c), p(inset, d + w, y, c), p(len - inset, d + w, y, c), p(len - inset, d, y, c));
    }
    const count = round(len / 1.06);
    for (let i = 0; i < count; i++) {
      const t = ((i + 0.5) * len) / count;
      diamond(x + t * dx - 0.094 * dz, 0.008, z + t * dz + 0.094 * dx, 0.058, 0.056, ice);
    }
  }

  // Cloisonné in the ice. The chambers have different seals so a fall
  // from upstairs is legible even when only the central few tiles are in view.
  function seal(x, z, r, id) {
    const enamel = 0x23538a,
      edge = 0xefd294,
      pale = 0xb3f3ee;
    const ring = (y, k, w, c) => band(x, y, z, k * r, k * r, w * r, c);
    ring(0.002, 0.985, 0.17, enamel);
    ring(0.004, 0.975, 0.019, edge);
    ring(0.004, 0.86, 0.024, pale);
    ring(0.004, 0.788, 0.014, deep);
    for (let i = 0; i < 24; i++) {
      const a = (tau * i) / 24;
      const dx = cos(a) * r,
        dz = sin(a) * r;
      const dot = i % 3 ? 0.018 : 0.044;
      diamond(x + dx * 0.912, 0.006, z + dz * 0.912, r * dot, r * dot, i % 3 ? blue : cream);
    }
    function piece(loop, c, h = 0.006) {
      tile(
        loop.map(([u, v]) => [x + r * u, z + r * v]),
        h,
        c,
      );
    }
    if (id === 0) {
      // Rain badge, with a wave curling out into each wing of the gallery.
      for (const [k, c, h] of [
        [1, deep, 0.004],
        [0.92, edge, 0.006],
        [0.84, 0x147ea5, 0.008],
      ]) {
        piece(
          sample(48, (i) => {
            const a = (tau * i) / 48;
            return [k * 0.56 * sin(a) * (0.84 - 0.4 * cos(a)), k * (-0.695 * cos(a))];
          }),
          c,
          h,
        );
      }
      piece(
        [
          [-0.04, -0.43],
          [-0.08, -0.15],
          [-0.26, 0.19],
          [-0.27, 0.32],
          [-0.2, 0.43],
          [-0.35, 0.33],
          [-0.36, 0.14],
          [-0.24, -0.06],
        ],
        foam,
        0.01,
      );
      piece(
        [
          [-0.02, 0.48],
          [0.19, 0.32],
          [0.3, 0.1],
          [0.32, 0.27],
          [0.24, 0.43],
          [0.08, 0.51],
        ],
        ice,
        0.01,
      );
    } else if (id === 1) {
      // Two little koi circling the duelling line between Daphne and Annika.
      for (const s of sides) {
        const fish = [
          [-0.6, 0.2],
          [-0.54, 0.04],
          [-0.56, -0.18],
          [-0.43, -0.44],
          [-0.16, -0.61],
          [0.07, -0.63],
          [0.22, -0.53],
          [0.2, -0.41],
          [0.02, -0.25],
          [-0.19, -0.24],
          [-0.07, -0.1],
          [-0.27, -0.15],
          [-0.33, -0.25],
          [-0.47, -0.12],
          [-0.49, 0.03],
          [-0.41, 0.19],
          [-0.51, 0.14],
        ];
        piece(
          fish.map(([u, v]) => [u * s, v * s]),
          s > 0 ? pale : enamel,
        );
        diamond(x + 0.071 * s * r, 0.009, z - 0.47 * s * r, 0.052, 0.048, s > 0 ? deep : cream);
      }
    } else if (id === 2) {
      // A fan shell.
      for (let i = -3; i <= 3; i++) {
        const p = (a, t) => [sin(a) * t, 0.42 - cos(a) * t];
        const a = i * 0.328,
          len = 1.02 - abs(i) * 0.067;
        piece(
          [p(a, 0.07), p(a - 0.145, len * 0.93), p(a, len), p(a + 0.145, len * 0.93)],
          i % 2 ? pale : enamel,
        );
      }
      diamond(x, 0.008, z + r * 0.47, 0.13, 0.12, edge);
    } else {
      for (let i = 0; i < 8; i++) {
        const a = (tau * i) / 8;
        const p = (d, w) => [d * cos(a) - w * sin(a), d * sin(a) + w * cos(a)];
        piece([p(0.1, 0), p(0.26, -0.118), p(i % 2 ? 0.54 : 0.74, 0), p(0.26, 0.118)], i % 2 ? pale : enamel);
        piece([p(0.1, 0), p(0.26, 0.107), p(i % 2 ? 0.54 : 0.74, 0)], edge, 0.009);
      }
    }
  }
  function breakers(x, z, sign, len, h) {
    // A tapered strand running the length of each wing, then doubling
    // back on itself. Companion strokes break away into pearls.
    const wave = sample(46, (i) => {
      const t = i / 45;
      return [x + sign * len * t, z + h * 0.42 * sin(t * tau - 0.94), 0.07 + sin(PI * t) ** 0.8];
    });
    stroke(wave, 0.003, 0.124, 0x2c7698);
    stroke(
      wave.map(([x, z, k]) => [x, z - 0.058, k]),
      0.005,
      0.024,
      cream,
    );
    for (const s of sides) {
      const curl = sample(34, (i) => {
        const t = i / 33,
          d = (1 - t * 0.92) * h * 0.57,
          a = t * 7.45;
        return [
          x + sign * (len * (s === 1 ? 0.32 : 0.81) + d * sin(a)),
          z + s * (0.035 * h - d * cos(a)),
          0.1 + 0.87 * sin(t * PI),
        ];
      });
      stroke(curl, 0.007, 0.055, ice);
      const [a, b] = curl.at(-1);
      diamond(a, 0.009, b, 0.078, 0.107, cream);
    }
  }
  for (const [i, hall] of halls.entries()) {
    const { l, r, a, b } = hall,
      z = (a + b) / 2;
    at(mid, z, 6);
    surface(l, r, a, b, 0, (r - l) * 7, (b - a) * 7, (x, z) => ground(x, z, hall));
    // Flecks of nacre in the stone, clustered at the margins.
    for (let j = 0; j < (r - l) * 24; j++) {
      const x = range(l + 0.28, r - 0.28),
        v = range(a + 0.31, b - 0.31);
      if (abs(x - mid) < 1.43) continue;
      const k = range(0.012, 0.055);
      diamond(
        x,
        0.0018,
        v,
        k * 1.53,
        k * 0.64,
        mix(ground(x, v, hall), random() < 0.58 ? foam : indigo, 0.31),
      );
    }
    seal(mid, z, [1.42, 1.11, 1.1, 1.31][i], i);
    if (i !== 2)
      for (const s of sides) {
        const start = [1.52, 1.21, 0, 1.4][i];
        breakers(mid + s * start, z, s, r - mid - start - 0.34, i === 0 ? 1.32 : 0.95);
      }
    coping(l, b, l, a);
    coping(r, a, r, b);
    if (i === 0) coping(l, a, r, a);
    else {
      coping(l, a, mid - 0.5, a);
      coping(mid + 0.5, a, i === 3 ? ladder.x - 0.5 : r, a);
    }
    if (i === 3) coping(r, b, l, b);
    else {
      coping(mid - 0.5, b, l, b);
      coping(r, b, mid + 0.5, b);
    }
  }

  // The slides are flush with both lips. Cold ribs, a broken white edge
  // and three gilded arrowheads read as running south, even in a still frame.
  for (const { l, r, a, b } of slides) {
    at(mid, a, 6);
    surface(l, r, a, b, 0, 16, 23, (x, z) => {
      const d = abs(x - mid),
        striation = sin(41 * x + 0.62 * sin(6 * z));
      return mix(0x087db3, ice, 0.23 + 0.19 * striation + 0.27 * bell(d * 5) + 0.2 * marble(x, z));
    });
    for (const s of sides) {
      const x = mid + s * 0.443;
      for (let j = 0; j < 12; j++) {
        const X = mid + s * range(0.12, 0.465),
          Z = range(a, b - 0.38);
        diamond(X, 0.002, Z + 0.19, range(0.007, 0.023), range(0.06, 0.19), mix(blue, foam, random()));
      }
      at(x, a);
      turn(
        x,
        (a + b) / 2,
        [
          [-1, 0.08, deep, 1.35],
          [-0.19, 0.096, tide, 1.32],
          [0, 0.083, blue, 1.23],
          [0.08, 0.062, ice, 1.09],
          [0.091, 0, foam],
        ],
        12,
      );
      strand(
        [
          [x, 0.08, a],
          [x, 0.11, a + 0.41],
          [x, 0.11, b - 0.4],
          [x, 0.07, b],
        ],
        0.024,
        foam,
      );
      for (let j = 0; j < 13; j++) {
        const z = range(a, b),
          w = range(0.02, 0.078);
        bead(x + s * 0.024, 0.05, z, w, w * 0.84, w * 1.5, j % 2 ? ice : snow, 5);
      }
    }
    at(mid, a, 6);
    for (const t of [0.33, 0.96, 1.59]) {
      for (const [d, y, c] of [
        [0.05, 0.004, 0x145284],
        [0, 0.006, foam],
        [-0.04, 0.008, cream],
      ]) {
        const z = a + t + d;
        tile(
          [
            [mid - 0.301, z - 0.17],
            [mid, z - 0.02],
            [mid + 0.301, z - 0.17],
            [mid + 0.259, z - 0.035],
            [mid, z + 0.15],
            [mid - 0.259, z - 0.035],
          ],
          y,
          c,
        );
      }
    }
  }

  // Deep water in the slots below the floor. Soft dark contact at the
  // footings, broken ribbons of reflected skylight in open water.
  const edges = [...halls, ...slides];
  function shore(x, z) {
    let d = 100;
    for (const { l, r, a, b } of edges) {
      d = min(d, hypot(max(l - x, x - r, 0), max(a - z, z - b, 0)));
    }
    return d;
  }
  function water(x, z) {
    const d = shore(x, z);
    const sheen = shaft(x, -0.72, z);
    const r = marble(x * 0.78, z * 1.67);
    const light = (0.33 + 0.18 * r + 0.53 * sheen + 0.31 * bell((d - 0.49) * 3.6)) * smooth(d, 0.03, 0.32);
    return mix(0x101435, mix(0x10477d, 0x1499b7, 0.55 + 0.36 * r), light).lerp(
      paint(0x65eaec),
      0.45 * sheen * smooth(d, 0.09, 0.4),
    );
  }
  for (let iz = 0; iz < 7; iz++)
    for (let ix = -1; ix < 4; ix++) {
      const x = ix * 5 - 0.5,
        z = iz * 5 - 0.5;
      at(x + 2.5, z + 2.5, 6);
      const resolution = ix < 0 || iz === 0 || iz === 6 || ix === 3 ? 7 : 16;
      surface(x, x + 5, z, z + 5, -0.72, resolution, resolution, water);
      for (let j = 0; j < 52; j++) {
        const X = x + random() * 5,
          Z = z + random() * 5;
        const d = shore(X, Z);
        if (d < 0.21 || d > 4.4) continue;
        const w = range(0.043, 0.33);
        diamond(X, -0.71, Z, w, range(0.006, 0.028), mix(water(X, Z), ice, range(0.06, 0.62)));
      }
    }

  // Cold volcanic tuff. A single radial footprint carries the column's
  // long flutes through all strata, but the ice overhangs its broken lip.
  function rock(x, z, w, d, top, frost = false, distant = false) {
    at(x, z, distant ? 6 : 0);
    const n = distant ? 7 : w > 1 ? 11 : 8;
    const p = sample(n, () => range(0.82, 1.11));
    const hue = range(0.04, 0.84);
    const base = mix(0x151838, 0x253d71, hue);
    const edge = mix(0x324678, 0x458cb5, hue);
    const h = top + 0.72,
      dx = w * range(-0.16, 0.16);
    const glaze = mix(0x4275b8, 0x54d9d5, hue);
    const levels = [
      [-1.45, 1, abyss, 1],
      [-0.66, 0.98, tide, 1],
      [top - 0.49 * h, 0.88, base, 0.92],
      [top - 0.26 * h, 0.97, base, 0.95],
      [top - 0.18 * h, 0.98, mix(edge, indigo, 0.5), 0.95],
      [top - 0.055 * h, 0.83, frost ? glaze : edge, 0.84],
      [top, 0.6, frost ? mix(glaze, ice, 0.58) : edge, 0.61],
      [top + 0.017, 0, frost ? foam : mix(edge, base, 0.27), 0],
    ];
    const lift = sample(n, () => range(-0.09, 0.05) * h);
    turn(
      x,
      z,
      levels.map(([y, r, c, q], k) => [y, r * w, c, q * d, (dx * k) / 7]),
      n,
      (a, k, j) => {
        const t = k / 7;
        const light = shaft(x + w * cos(a), levels[k][0], z + d * sin(a));
        const shade = distant ? 0.24 + 0.23 * t + 0.22 * cos(a * 3) : 0.67 + 0.35 * t + 0.18 * sin(4 * a);
        return [p[j] + 0.04 * sin(7 * a + k * 0.42), lift[j] * t, shade + light * 1.32];
      },
    );
  }

  // The distant perimeter is a broken cliff, with the strata getting
  // progressively lower towards the viewing side of each wider chamber.
  const rim = [
    [-3, 9.7, 4.1],
    [5, 9.45, 3.35],
    [9, 9.33, 3.8],
    [12.2, 7.64, 2.27],
    [15.1, 7.22, 3.22],
    [17.6, 6.26, 2.36],
    [21.6, 6.64, 3.52],
    [24.6, 7.02, 2.84],
    [29.6, 6.8, 0.6],
    [33.4, 6.4, 0.14],
  ];
  for (const s of sides) {
    let last;
    for (let k = 1; k < rim.length; k++) {
      const [a, u, h] = rim[k - 1],
        [b, v, g] = rim[k];
      const n = Math.ceil((b - a) * 1.75);
      for (let j = 0; j <= n; j++) {
        if (k > 1 && !j) continue;
        const t = j / n,
          z = a + (b - a) * t,
          x = mid + s * (u + (v - u) * t + range(-0.34, 0.34));
        const y = h + (g - h) * t,
          light = range(0.61, 1.04);
        at(x, z, 6);
        const column = [
          [-0.46, -1.16, deep],
          [0, y * 0.31, indigo],
          [0.3, y * 0.75, 0x182b5e],
          [1.52, y + 0.79, 0x131a3c],
          [4.7, y + 1.24, abyss],
          [13, y + 1.58, 0x08091a],
        ].map(([offset, Y, c]) => [x + offset * s, Y, z, c, light]);
        if (last) {
          const row = column.map((p) => point(...p)),
            prev = last.map((p) => point(...p));
          if (s > 0) join(prev, row, false);
          else join(row, prev, false);
        }
        last = column;
        if (j % 2 === 1) {
          rock(x - 0.38 * s, z, range(0.94, 1.42), range(1, 1.49), y * range(0.46, 0.81));
          rock(
            x - 1.29 * s,
            z + 0.48,
            range(0.43, 0.89),
            range(0.58, 1.18),
            y * range(0.1, 0.35),
            random() < 0.28,
          );
        }
      }
    }
  }
  for (let x = -2; x <= 18; x += 1.34) {
    rock(x, -0.84, 1.86, 1.45, range(3.6, 5.2));
    rock(x + range(-0.61, 0.7), 1.45, 1.35, 1.45, range(1.4, 3.32), true);
  }
  for (const s of sides)
    for (const [u, z, h, w, d] of [
      [7.69, 6.58, 1.18, 1.07, 1.1],
      [7.43, 8.73, 0.67, 0.82, 1.13],
      [5.78, 11.89, 1.16, 1.01, 1],
      [5.96, 13.76, 1.17, 1.38, 1.06],
      [3.45, 16.12, 0.32, 1.21, 0.7],
      [3.92, 17.21, 0.76, 1.19, 0.92],
      [4.19, 18.34, 0.67, 1.44, 0.81],
      [4.53, 20.72, 0.66, 0.83, 1.27],
      [4.61, 23.03, 0.76, 0.91, 1.21],
      [4.9, 25.55, 0.26, 1.21, 1.28],
      [5.28, 26.41, 0.04, 1.57, 1.14],
      [3.27, 28.12, -0.23, 1.82, 1.04],
    ])
      rock(mid + s * u, z, w, d, h, random() > 0.55);

  // Faceted, asymmetric crystals with luminous internal fractures.
  function crystal(x, y, z, w, h, lean) {
    const n = 5,
      a = range(0, tau);
    const corner = (j, t, r) => [
      x + lean * t + w * r * cos(a + (j * tau) / n),
      y + h * t,
      z + 0.78 * w * r * sin(a + (j * tau) / n) + 0.09 * h * t,
    ];
    for (let i = 0; i < n; i++) {
      const side = [0.56, 0.84, 1.15, 0.68, 1.07][i];
      const level = (j) => 0.73 + 0.12 * cos((4 * PI * j) / n + a);
      const face = (j, t, r, c) => point(...corner(j, t, r), c, side);
      const v = i + 1;
      const a0 = face(i, 0, 0.8, deep),
        a1 = face(v, 0, 0.8, tide);
      const b0 = face(i, 0.37, 1.02, blue),
        b1 = face(v, 0.37, 1.02, 0x4481cd);
      const c0 = face(i, level(i), 0.8, foam),
        c1 = face(v, level(v), 0.8, ice);
      quad(a0, b0, b1, a1);
      quad(b0, c0, c1, b1);
      tri(face(i, level(i), 0.8, ice), face(i, 1, 0, glint), face(v, level(v), 0.8, snow));
    }
  }
  function bloom(x, y, z, r) {
    const warm = random() > 0.29,
      base = warm ? ruby : 0x5845ad,
      tip = warm ? 0xff8761 : 0xff98e3;
    for (let i = 0; i < 10; i++) {
      const a = i * 2.4,
        d = i < 6 ? r : r * 0.57,
        h = i < 6 ? r * 0.47 : r * 0.83;
      const v = (t, w, k, c) =>
        point(x + d * cos(a) * t - r * sin(a) * w, y + h * k, z + d * sin(a) * t + r * cos(a) * w, c);
      const foot = v(0, 0, 0, base),
        peak = v(1, 0, 1, mix(tip, cream, 0.39));
      const l = v(0.61, -0.29, 0.39, tip),
        spine = v(0.65, 0, 0.27, mix(base, tip, 0.34)),
        b = v(0.61, 0.29, 0.39, tip);
      quad(foot, l, peak, spine);
      quad(foot, spine, peak, b);
    }
    bead(x, y + r * 0.55, z, r * 0.28, r * 0.24, r * 0.28, gold, 6);
  }
  function garden(x, y, z, r) {
    at(x, z);
    bead(x, y - 0.035, z, r, 0.22 * r, r * 0.66, 0x17405c);
    for (let i = 0; i < 18; i++) {
      const a = i * 2.4,
        h = range(0.32, 1.12) * r,
        len = range(0.4, 1.16) * r;
      const c = pick([0x49ca9d, 0x50c5cb, 0x89dda0, 0x228f9b, 0x60a5d0]);
      const v = (t, w, rise, color) =>
        point(
          x + len * cos(a) * t - r * sin(a) * w,
          y + h * rise,
          z + len * sin(a) * t + r * cos(a) * w,
          color,
        );
      const root = v(0.12, 0, -0.19, indigo),
        end = v(1, 0, 0.66, mix(c, foam, 0.35));
      const spine = v(0.62, 0, 0.77, c),
        left = v(0.54, -0.19, 0.57, tint(c, 0.53)),
        right = v(0.57, 0.19, 0.46, tint(c, 0.77));
      quad(root, left, end, spine);
      quad(root, spine, end, right);
    }
    for (let i = 0; i < 3; i++) {
      const d = (i - 1) * r * 0.51;
      bloom(x + d, y + r * range(0.44, 0.65), z + r * range(-0.02, 0.47), r * range(0.25, 0.44));
    }
  }
  for (const s of sides) {
    for (const [u, z, y, r, h] of [
      [7.86, 7.58, 0.33, 0.27, 2.02],
      [5.93, 13.14, 0.54, 0.32, 1.98],
      [3.61, 17.33, 0.63, 0.22, 1.34],
      [4.88, 23.2, 0.61, 0.32, 2.14],
      [4.45, 26.02, 0.13, 0.25, 0.82],
      [2.61, 27.97, -0.43, 0.15, 0.73],
      [5.43, 4.1, 0.04, 0.26, 1.48],
    ]) {
      at(mid + s * u, z);
      for (let j = -2; j <= 2; j++)
        crystal(
          mid + s * (u + j * r),
          y - 0.31,
          z + range(-0.26, 0.28),
          r * range(0.72, 1.03),
          h * (1.13 - 0.25 * abs(j)) * range(0.77, 1.27),
          s * j * r * 0.84,
        );
    }
    for (const [u, y, z, r] of [
      [7.11, 0.57, 5.74, 0.47],
      [7.29, 0.57, 8.83, 0.69],
      [5.59, 1.07, 12.14, 0.56],
      [5.37, 0.56, 14.33, 0.56],
      [2.85, 0.11, 16.27, 0.63],
      [3.12, 0.27, 18.23, 0.61],
      [4.25, 0.49, 20.91, 0.53],
      [4.32, 0.45, 24.09, 0.65],
      [4.27, 0.17, 26.25, 0.62],
      [3.48, -0.17, 27.96, 0.43],
    ])
      garden(mid + u * s, y, z, r);
  }

  // Shattered plates and the broken reflection around each. Keep distant
  // floes lower in chroma than the traversable frost above them.
  for (let i = 0; i < 285; i++) {
    const x = range(0.37, 15.63),
      z = range(6, 29),
      d = shore(x, z);
    if (d < 0.38 || d > 4 || abs(x - mid) > 7.4) continue;
    const r = min(d * 0.65, range(0.08, 0.41));
    at(x, z);
    const k = sample(7, () => range(0.67, 1.15));
    turn(
      x,
      z,
      [
        [-0.756, r, deep, r * 0.65],
        [-0.642, r, blue, r * 0.65],
        [-0.61, r * 0.91, ice, r * 0.6],
        [-0.597, 0, 0x77ccd9],
      ],
      7,
      (a, i, j) => [k[j], 0.024 * sin(a), 0.78 + 0.15 * cos(a)],
    );
    at(x, z, 6);
    band(x, -0.705, z, r * 1.32, r * 0.86, 0.017, blue, random() * tau, range(1.2, 4), 10);
  }

  // Turned bronze footings and salt-stained fluting below a cap of ice.
  // Shorter stumps mark the broken bays in front of the player.
  function piling(x, z, r, h) {
    at(x, z);
    const foot = min(h * 0.26, 0.42),
      cap = h - r * 0.86,
      n = r < 0.34 ? 10 : 16;
    turn(
      x,
      z,
      [
        [-1.24, r, abyss],
        [-0.55, r * 1.13, deep],
        [-0.33, r * 1.17, blue],
        [-0.07, r * 1.02, deep],
        [foot * 0.43, r, indigo],
        [foot * 0.58, r * 1.04, brass],
        [foot * 0.74, r * 1.04, gold],
        [foot * 0.96, r * 0.79, cream],
        [foot, r * 0.75, bronze],
        [foot + 0.075, r * 0.71, deep],
        [(foot + cap) / 2, r * 0.68, mix(0x6196aa, 0xe7d6ba, 0.49 + 0.38 * sin(z + x))],
        [cap - 0.07, r * 0.73, 0xc1dedc],
        [cap, r * 0.78, deep],
        [cap + 0.04, r * 0.88, brass],
        [h - r * 0.65, r * 0.99, gold],
        [h - r * 0.53, r, cream],
        [h - r * 0.51, r * 1.1, lapis],
        [h - r * 0.19, r * 1.14, tide],
      ],
      n,
      (a, k, j) => [k >= 9 && k <= 11 && j % 2 ? 0.885 : 1, 0, k >= 9 && k <= 11 && j % 2 ? 0.47 : 1],
    );
    const drift = sample(17, () => range(0.04, 0.28));
    // The melt front cuts across each capital at a different angle.
    // Tint the exposed lenses, leaving a curling bank of chalk-white snow.
    const bearing = x * 1.7 + z * 0.81;
    const lens = mix(0x426bb1, 0x158eaf, 0.5 + 0.5 * cos(bearing));
    const layers = [
      [-0.4 * r, 1.08, 1.33, lapis],
      [-0.23 * r, 1.21, 0.78, lens],
      [-0.09 * r, 1.16, 0.35, ice],
      [0.023, 0.91, 0.14, foam],
    ];
    if (r > 0.34) layers.push([0.032, 0.76, 0.1, ice]);
    layers.push([0.055, 0.52, 0, snow]);
    let last;
    for (const [k, [rise, width, fall, c]] of layers.entries()) {
      const row = sample(n, (j) => {
        const a = (j * tau) / n,
          t = a + bearing;
        const snowline = smooth(cos(t) + 0.32 * sin(3 * t + z), -0.65, 0.63);
        const scallop = r > 0.34 && k === 5 ? 0.11 * sin(3 * t) + 0.045 * cos(5 * t + z) : 0;
        const radius = r * (width + scallop) * (1 + 0.04 * sin(3 * a + z));
        const y = h + rise - r * drift[j] * fall + (k === 5 ? 0.078 * r * (snowline - 1) : 0);
        const glass = k === 2 ? blue : k === 3 ? lens : k === 4 ? 0x56cded : ice;
        const pigment = k < 2 ? c : mix(glass, c, snowline);
        return point(
          x + radius * cos(a),
          y,
          z + radius * sin(a),
          pigment,
          0.91 + 0.12 * cos(a) + 0.09 * sin(4 * t),
        );
      });
      if (last) join(last, row);
      last = row;
    }
    join(last, [point(x, h + 0.05, z, foam)]);
    for (let j = 0; j < 11; j++) {
      const a = ((j + random() * 0.57) * tau) / 11,
        q = r * 1.1,
        d = range(0.26, 1.48) * r;
      const X = x + cos(a) * q,
        Z = z + sin(a) * q;
      turn(
        X,
        Z,
        [
          [h - d - r * 0.34, 0, glint],
          [h - r * 0.31 - d * 0.39, r * 0.102, blue],
          [h - 0.24 * r, r * 0.19, ice],
          [h - 0.12 * r, 0, foam],
        ],
        5,
      );
    }
    if (h > 1.65) {
      for (let j = 0; j < 8; j++) {
        const a = (tau * (j + 0.5)) / 8,
          X = x + r * 0.739 * cos(a),
          Z = z + r * 0.739 * sin(a);
        const start = cap - range(0.01, 0.18),
          end = range(foot + 0.25, start - 0.14);
        strand(
          [
            [X, cap + 0.04, Z, r * 0.136],
            [X, start, Z, r * 0.083],
            [X, end, Z, 0, ice],
          ],
          0,
          blue,
          5,
        );
      }
      turn(
        x,
        z,
        [
          [foot + 0.07, r * 0.77, brass],
          [foot + 0.12, r * 0.79, gold],
          [foot + 0.15, r * 0.735, cream],
        ],
        16,
      );
    }
    at(x, z, 6);
    band(x, -0.703, z, r * 1.4, r * 1.4, 0.026, ice, 0.1, 2.81, 13);
  }
  function lantern(x, y, z, k) {
    at(x, z);
    const row = (t, r, c) => [y + t * k, r * k, c];
    turn(
      x,
      z,
      [
        row(-0.58, 0, bronze),
        row(-0.38, 0.145, brass),
        row(-0.29, 0.22, gold),
        row(-0.24, 0.23, cream),
        row(-0.19, 0.195, coral),
        row(-0.13, 0.251, gold),
        row(0.03, 0.254, glow),
        row(0.19, 0.178, glow),
        row(0.235, 0.19, gold),
        row(0.255, 0.245, bronze),
        row(0.305, 0.23, brass),
        row(0.42, 0.093, gold),
        row(0.49, 0, cream),
      ],
      8,
    );
    for (const s of sides) {
      strand(
        [
          [x + s * k * 0.18, y - 0.25 * k, z],
          [x + s * k * 0.283, y, z],
          [x + s * k * 0.19, y + 0.28 * k, z],
        ],
        0.022 * k,
        brass,
        5,
      );
    }
    bead(x, y - 0.485 * k, z, 0.078 * k, 0.134 * k, 0.078 * k, glow, 6);
  }
  for (const s of sides) {
    for (const [u, z, r, h] of [
      [6.31, 4.31, 0.51, 3.81],
      [2.095, 4.32, 0.43, 4.05],
      [7.32, 8.86, 0.47, 2.77],
      [5.43, 12.31, 0.47, 2.23],
      [5.52, 14.43, 0.39, 1.77],
      [2.46, 16.98, 0.45, 1.55],
      [2.58, 19.08, 0.46, 2.62],
      [4.41, 22.58, 0.48, 2.69],
      [4.24, 25.01, 0.43, 1.51],
    ]) {
      piling(mid + s * u, z, r, h);
      if (h > 2.05) {
        const x = mid + s * u,
          y = h - 0.38;
        strand(
          [
            [x, y - 0.21, z + r * 0.68],
            [x, y + 0.045, z + r * 1.44],
            [x, y, z + r * 1.82],
            [x, y - 0.424, z + r * 1.82],
          ],
          0.037,
          gold,
        );
        lantern(x, y - 0.675, z + r * 1.82, 0.69);
      }
    }
    for (const { a, b } of slides) {
      piling(mid + 0.875 * s, a + 0.4, 0.303, 0.57);
      piling(mid + 0.923 * s, b - 0.41, 0.326, 1.06);
      lantern(mid + 0.923 * s, 1.39, b - 0.41, 0.62);
    }
    // The old gallery chain descends into the chasms on either side.
    for (const [z, u, w, h] of [
      [9.81, 1.02, 6.95, 0.51],
      [14.81, 1.04, 4.86, 0.51],
      [19.84, 1.07, 2.36, 0.46],
    ]) {
      const n = round((w - u) / 1.93);
      const post = (i) => mid + s * (u + ((w - u) * i) / n);
      for (let i = 0; i <= n; i++) {
        const x = post(i);
        if (i > 0) piling(x, z + 0.13, 0.202, h);
        if (!i) continue;
        const cord = sample(13, (j) => {
          const t = j / 12;
          return [post(i - 1) * (1 - t) + x * t, h - 0.17 - 0.305 * 4 * t * (1 - t), z + 0.13];
        });
        strand(cord, 0.024, brass, 5);
        for (const j of [3, 6, 9]) bead(...cord[j], 0.053, 0.074, 0.053, j === 6 ? glow : gold, 6);
      }
    }
  }

  // Reverse-painted enamels set into tilted ovals. The master looks back
  // towards his pupil. All brush shapes sit inside the stepped frame.
  function cameo(x, y, z, r, who) {
    at(x, z);
    const juan = who === "Juan",
      wallace = who === "Wallace",
      dir = wallace ? 1 : -1;
    const angle = 0.56,
      C = cos(angle),
      S = sin(angle);
    function loc(u, v, d) {
      return [x + r * u, y + r * (v * C + d * S), z + r * (d * C - v * S)];
    }
    const aspect = 1.135;
    const arch = (a, w, d) => loc(cos(a) * w, sin(a) * w * aspect, d);
    const sky = juan ? 0x314693 : wallace ? 0x026f87 : 0x633583;
    const dusk = juan ? 0xb33c64 : wallace ? 0x16cbbe : 0xcc5c7f;
    // Convex gilt mouldings and a blue-black reveal around the enamel.
    let last;
    for (const [w, d, c] of [
      [1.19, -0.44, indigo],
      [1.226, -0.14, deep],
      [1.198, -0.022, brass],
      [1.165, 0.086, gold],
      [1.123, 0.12, cream],
      [1.094, 0.082, bronze],
      [1.08, 0.068, ink],
      [1.045, 0.075, deep],
      [1.026, 0.102, gold],
      [1.008, 0.103, cream],
      [0.987, 0.024, bronze],
      [0.979, 0, sky],
      [0.65, 0, dusk],
      [0, 0, cream],
    ]) {
      const row = sample(w ? 56 : 1, (j) => {
        const a = (j * tau) / 56;
        return point(...arch(a, w, d), c, 0.88 + 0.18 * sin(a - 0.41) + 0.025 * cos(23 * a));
      });
      // Here positive angular travel is counterclockwise on the wall.
      if (last) join(row, last);
      last = row;
    }
    for (let i = 0; i < 28; i++) {
      const a = (tau * i) / 28;
      bead(...arch(a, 1.065, 0.085), r * 0.024, r * 0.031, r * 0.03, i % 7 ? gold : glint, 5);
    }
    // Inset radial rays and a halo behind the silhouette.
    const panel = (loop, d, c) => fill(loop, (u, v) => point(...loc(u * dir, v, d), c), dir < 0);
    for (let i = 0; i < 30; i++) {
      const a = (tau * i) / 30;
      panel(
        [
          [0, 0.07],
          [0.97 * cos(a - 0.042), 1.09 * sin(a - 0.042)],
          [0.97 * cos(a + 0.04), 1.09 * sin(a + 0.04)],
        ],
        0.003,
        mix(sky, dusk, 0.34),
      );
    }
    const ellipse = (u, v, w, h, n = 24) =>
      sample(n, (i) => [u + w * cos((i * tau) / n), v + h * sin((i * tau) / n)]);
    panel(ellipse(0, 0.131, 0.665, 0.68, 40), 0.006, cream);
    panel(ellipse(0, 0.131, 0.643, 0.656, 40), 0.009, juan ? 0xf09d55 : 0xffc774);
    for (const [u, v, w] of [
      [-0.76, 0.31, 0.05],
      [0.74, 0.36, 0.067],
      [0.78, -0.08, 0.033],
      [-0.68, 0.56, 0.027],
    ]) {
      panel(
        [
          [u - w, v],
          [u - 0.22 * w, v + w * 0.26],
          [u, v + 1.6 * w],
          [u + 0.23 * w, v + w * 0.26],
          [u + w, v],
          [u + w * 0.23, v - w * 0.26],
          [u, v - w * 1.6],
          [u - 0.23 * w, v - w * 0.26],
        ],
        0.012,
        glow,
      );
    }
    let depth = 0.014;
    const cut = (c, ...loop) => panel(loop, (depth += 0.003), c);
    const plum = 0x2b203d,
      umber = 0x8f4247,
      peach = 0xffc292,
      shade = 0xdf785b;
    const satin = 0xdfeaff,
      white = 0xfff5d9,
      raven = 0x292449;
    const coat = juan ? 0x345bb6 : wallace ? 0x5573de : 0x302945;
    const hair = juan ? raven : wallace ? 0x326ada : 0x779cc7;
    // Embroidered lapels, shoulder line and cravats.
    cut(
      plum,
      [-0.74, -0.7],
      [-0.66, -0.48],
      [-0.23, -0.23],
      [-0.22, -0.035],
      [0.172, -0.08],
      [0.205, -0.32],
      [0.53, -0.45],
      [0.705, -0.754],
      [0.49, -0.954],
      [0.2, -1.064],
      [-0.204, -1.063],
      [-0.51, -0.944],
    );
    cut(
      coat,
      [-0.707, -0.69],
      [-0.632, -0.518],
      [-0.213, -0.29],
      [0.158, -0.36],
      [0.48, -0.482],
      [0.665, -0.741],
      [0.484, -0.92],
      [0.18, -1.05],
      [-0.165, -1.05],
      [-0.46, -0.94],
    );
    cut(shade, [-0.192, -0.08], [0.138, -0.19], [0.162, -0.404], [0.282, -0.61], [-0.156, -0.41]);
    if (wallace) {
      cut(
        satin,
        [-0.757, -0.66],
        [-0.671, -0.35],
        [-0.56, -0.139],
        [-0.116, -0.33],
        [0.062, -0.476],
        [-0.497, -0.592],
        [-0.56, -0.86],
      );
      cut(white, [-0.74, -0.58], [-0.56, -0.139], [-0.27, -0.24], [-0.58, -0.357]);
      cut(
        0x353564,
        [-0.2, -0.272],
        [0.12, -0.412],
        [0.21, -0.363],
        [0.302, -0.657],
        [0.096, -0.555],
        [-0.27, -0.612],
      );
      cut(0xe19dfb, [-0.432, -0.425], [0.062, -0.56], [0.28, -0.911], [0.024, -0.684]);
      cut(white, [0.268, -0.399], [0.57, -0.478], [0.663, -0.734], [0.386, -0.908]);
      cut(ice, [0.068, -0.44], [0.17, -0.537], [0.069, -0.659], [-0.049, -0.521]);
    } else if (juan) {
      cut(raven, [-0.19, -0.28], [0.22, -0.37], [0.5, -0.552], [0.34, -1], [-0.115, -1.05]);
      cut(
        0x6899ee,
        [-0.55, -0.43],
        [-0.4, -0.144],
        [-0.137, -0.268],
        [0.104, -0.616],
        [-0.244, -0.478],
        [-0.27, -0.731],
      );
      cut(0xb060a9, [-0.058, -0.41], [0.194, -0.337], [0.299, -0.481], [0.14, -0.574]);
      cut(
        satin,
        [0.14, -0.462],
        [0.29, -0.453],
        [0.532, -0.754],
        [0.38, -0.73],
        [0.325, -0.943],
        [0.182, -0.798],
        [-0.077, -0.857],
        [-0.023, -0.697],
        [-0.166, -0.674],
      );
      cut(white, [0.169, -0.506], [0.093, -0.774], [0.237, -0.684], [0.294, -0.787], [0.307, -0.561]);
      cut(gold, [0.053, -0.407], [0.166, -0.465], [0.114, -0.56], [0.017, -0.51]);
      cut(cream, [-0.571, -0.636], [-0.42, -0.736], [-0.492, -0.747], [-0.409, -0.893], [-0.532, -0.802]);
    } else {
      cut(
        0xab50b7,
        [-0.57, -0.405],
        [-0.344, -0.231],
        [-0.076, -0.516],
        [-0.31, -0.482],
        [0.056, -0.966],
        [-0.464, -0.582],
        [-0.294, -0.558],
      );
      cut(0xa54da1, [0.356, -0.411], [0.521, -0.549], [0.385, -0.605], [0.414, -0.674], [0.25, -0.93]);
      cut(satin, [-0.208, -0.221], [0.116, -0.409], [0.288, -0.365], [0.343, -0.524], [0.143, -0.82]);
      cut(0xba244a, [-0.034, -0.408], [0.187, -0.439], [0.262, -0.577], [0.068, -0.87], [-0.024, -0.616]);
      cut(coral, [-0.018, -0.431], [0.186, -0.45], [0.07, -0.53]);
      cut(ice, [-0.734, -0.686], [-0.561, -0.58], [-0.49, -0.698], [-0.684, -0.773]);
    }

    // A single clean profile, with separately cut brow, iris and mouth.
    cut(
      plum,
      [-0.34, -0.052],
      [-0.492, 0.22],
      [-0.29, 0.582],
      [0.347, 0.62],
      [0.438, 0.39],
      [0.42, 0.237],
      [0.525, 0.088],
      [0.443, 0.039],
      [0.445, -0.038],
      [0.415, -0.161],
      [0.34, -0.242],
      [0.087, -0.206],
      [-0.114, -0.137],
    );
    cut(
      peach,
      [-0.307, 0.003],
      [-0.332, 0.345],
      [0.034, 0.56],
      [0.34, 0.511],
      [0.405, 0.375],
      [0.382, 0.216],
      [0.484, 0.101],
      [0.406, 0.077],
      [0.398, -0.085],
      [0.336, -0.199],
      [0.105, -0.169],
      [-0.175, -0.024],
    );
    cut(
      shade,
      [-0.295, 0.316],
      [-0.058, 0.389],
      [-0.087, 0.028],
      [0.081, -0.139],
      [-0.075, -0.084],
      [-0.219, 0.017],
    );
    cut(umber, [0.383, 0.093], [0.482, 0.099], [0.406, 0.046]);
    cut(umber, [0.403, -0.026], [0.244, 0.002], [0.298, -0.045], [0.403, -0.05]);
    cut(white, [0.059, 0.252], [0.335, 0.188], [0.272, 0.094], [0.168, 0.112]);
    cut(plum, ...ellipse(0.262, 0.166, 0.056, 0.079, 12));
    cut(white, ...ellipse(0.277, 0.195, 0.019, 0.024, 8));
    cut(plum, [0.029, 0.26], [0.144, 0.268], [0.356, 0.181], [0.264, 0.173], [0.152, 0.214]);
    cut(juan ? satin : plum, [0.022, 0.335], [0.055, 0.392], [0.323, 0.264], [0.379, 0.28], [0.297, 0.218]);
    cut(peach, ...ellipse(-0.232, 0.112, 0.09, 0.112, 13));
    cut(shade, [-0.274, 0.139], [-0.223, 0.167], [-0.191, 0.09], [-0.22, 0.055]);
    if (juan) {
      cut(
        raven,
        [-0.388, -0.12],
        [-0.568, 0.274],
        [-0.5, 0.559],
        [-0.34, 0.702],
        [0.012, 0.79],
        [0.338, 0.745],
        [0.506, 0.631],
        [0.393, 0.46],
        [0.075, 0.524],
        [-0.141, 0.432],
        [-0.219, 0.189],
        [-0.313, 0.225],
        [-0.335, 0.069],
        [-0.286, -0.046],
      );
      cut(
        0x555686,
        [-0.487, 0.435],
        [-0.339, 0.646],
        [0.108, 0.739],
        [0.382, 0.634],
        [0.086, 0.621],
        [-0.211, 0.558],
      );
      cut(
        satin,
        [-0.18, 0.228],
        [-0.359, 0.354],
        [-0.658, 0.585],
        [-0.743, 0.836],
        [-0.49, 0.673],
        [-0.583, 0.925],
        [-0.374, 0.792],
        [-0.157, 0.465],
        [0.345, 0.493],
        [-0.023, 0.35],
        [-0.138, 0.099],
      );
      cut(white, [-0.68, 0.767], [-0.42, 0.516], [-0.171, 0.448], [-0.407, 0.571]);
      cut(
        0x5e5278,
        [0.45, 0.034],
        [0.253, 0.037],
        [-0.008, -0.055],
        [-0.236, 0.048],
        [-0.135, -0.12],
        [0.074, -0.14],
        [0.428, -0.015],
        [0.582, -0.064],
        [0.526, 0.019],
      );
      cut(
        satin,
        [0.42, 0.066],
        [0.255, 0.081],
        [0.036, -0.01],
        [-0.123, 0.022],
        [-0.193, 0.086],
        [-0.128, -0.05],
        [0.013, -0.087],
        [0.229, -0.022],
        [0.397, 0.012],
        [0.551, -0.016],
        [0.493, 0.051],
      );
    } else if (wallace) {
      cut(
        deep,
        [-0.29, -0.077],
        [-0.405, 0.043],
        [-0.39, 0.208],
        [-0.183, 0.373],
        [-0.036, 0.359],
        [-0.176, 0.281],
        [-0.165, 0.065],
      );
      cut(
        hair,
        [-0.131, 0.396],
        [-0.298, 0.122],
        [-0.35, -0.081],
        [-0.54, -0.21],
        [-0.749, -0.081],
        [-0.846, -0.21],
        [-0.842, -0.011],
        [-0.731, 0.014],
        [-0.536, -0.112],
        [-0.489, 0.207],
        [-0.403, 0.523],
        [0.33, 0.626],
        [0.469, 0.396],
        [0.503, 0.144],
        [0.622, 0.012],
        [0.472, 0.073],
        [0.294, 0.46],
      );
      cut(
        blue,
        [-0.666, -0.071],
        [-0.51, -0.139],
        [-0.421, 0.232],
        [-0.242, 0.407],
        [-0.38, 0.157],
        [-0.415, -0.082],
        [-0.548, -0.165],
      );
      cut(
        plum,
        [-0.594, 0.203],
        [-0.579, 0.449],
        [-0.423, 0.701],
        [-0.169, 0.841],
        [0.121, 0.861],
        [0.399, 0.673],
        [0.547, 0.351],
        [0.517, 0.188],
        [0.345, 0.459],
        [0.075, 0.537],
        [-0.262, 0.431],
        [-0.541, 0.119],
      );
      cut(
        satin,
        [-0.565, 0.204],
        [-0.539, 0.432],
        [-0.391, 0.69],
        [-0.155, 0.812],
        [0.114, 0.811],
        [0.384, 0.643],
        [0.501, 0.304],
        [0.349, 0.49],
        [0.048, 0.588],
        [-0.247, 0.468],
      );
      cut(
        white,
        [-0.509, 0.429],
        [-0.251, 0.737],
        [0.03, 0.783],
        [0.258, 0.645],
        [0.016, 0.682],
        [-0.28, 0.571],
      );
    } else {
      cut(
        0x334363,
        [-0.198, -0.054],
        [-0.618, -0.136],
        [-0.51, 0.012],
        [-0.75, -0.021],
        [-0.5, 0.361],
        [-0.228, 0.667],
        [-0.044, 0.798],
        [0.197, 0.824],
        [0.108, 0.701],
        [0.468, 0.546],
        [0.646, 0.231],
        [0.543, 0.245],
        [0.523, -0.119],
        [0.302, 0.316],
        [0.054, 0.414],
        [-0.084, 0.172],
        [-0.101, 0.02],
      );
      cut(
        hair,
        [-0.311, -0.036],
        [-0.53, -0.08],
        [-0.35, 0.17],
        [-0.658, 0.029],
        [-0.421, 0.383],
        [-0.117, 0.724],
        [0.113, 0.782],
        [0.054, 0.658],
        [0.42, 0.528],
        [0.593, 0.291],
        [0.479, 0.36],
        [0.517, 0.006],
        [0.318, 0.36],
        [0.082, 0.516],
        [-0.092, 0.313],
        [-0.152, 0.014],
        [-0.249, 0.239],
      );
      cut(0xc4e0fa, [-0.495, 0.195], [-0.313, 0.509], [-0.054, 0.719], [0.057, 0.746], [-0.232, 0.409]);
      cut(satin, [-0.022, 0.576], [0.119, 0.678], [0.485, 0.376], [0.238, 0.467]);
      cut(0xb4d7ee, [-0.085, 0.628], [0.132, 0.543], [-0.027, 0.342], [-0.25, 0.175]);
    }
    // Shell crest and pendant. The frame is deep enough to catch the key.
    for (let i = -3; i <= 3; i++) {
      const a = 0.29 * i;
      strand(
        [
          loc(0, 1.292, 0.095),
          loc(0.175 * sin(a), 1.31 + 0.202 * cos(a), 0.099),
          [...loc(0.298 * sin(a), 1.305 + 0.313 * cos(a), 0.096), 0],
        ],
        0.054 * r,
        i % 2 ? gold : cream,
        6,
      );
    }
    bead(...loc(0, 1.34, 0.164), r * 0.099, r * 0.125, r * 0.096, ice);
    bead(...loc(0, -1.294, 0.131), r * 0.12, r * 0.14, r * 0.11, gold);
    bead(...loc(0, -1.275, 0.188), r * 0.074, r * 0.078, r * 0.081, glint);
  }
  cameo(3.86, 1.83, 4.08, 1.16, "Wallace");
  cameo(8, 2.045, 3.98, 1.39, "Juan");
  cameo(12.14, 1.83, 4.08, 1.16, "Steven");

  // Return to the ballroom. The ladder's footplate is the warp. Its
  // rails run back along the flanks of 20c, only rising clear of that cell.
  function ascent({ x, z }) {
    const a = z - 1.5;
    at(x, z, 6);
    surface(x - 0.5, x + 0.5, a, z - 0.5, 0, 6, 7, (u, v) =>
      mix(brass, cream, 0.36 + 0.32 * cos((u - x) * 4)),
    );
    coping(x - 0.5, z - 0.5, x - 0.5, a);
    coping(x - 0.5, a, x + 0.5, a);
    coping(x + 0.5, a, x + 0.5, z - 0.5);
    at(x, z, 6);
    tile(
      sample(8, (i) => [x + 0.546 * cos(((i + 0.5) * PI) / 4), z + 0.546 * sin(((i + 0.5) * PI) / 4)]),
      0.008,
      bronze,
    );
    band(x, 0.011, z, 0.497, 0.497, 0.059, gold);
    band(x, 0.013, z, 0.451, 0.451, 0.025, glow);
    for (const t of [-0.118, 0.108]) {
      tile(
        [
          [x - 0.292, z + t + 0.101],
          [x, z + t - 0.121],
          [x + 0.292, z + t + 0.101],
          [x + 0.19, z + t + 0.159],
          [x, z + t + 0.032],
          [x - 0.19, z + t + 0.159],
        ],
        0.015,
        glow,
      );
    }
    for (let i = 0; i < 4; i++) {
      const Z = a + 0.19 + i * 0.206;
      tile(
        [
          [x - 0.412, Z - 0.046],
          [x + 0.412, Z - 0.046],
          [x + 0.412, Z + 0.046],
          [x - 0.412, Z + 0.046],
        ],
        0.018,
        bronze,
      );
    }
    at(x, a);
    const frame = (w, Z) => [
      [x - w, -0.64, Z],
      ...sample(21, (i) => {
        const t = (PI * i) / 20;
        return [x - w * cos(t), 1.66 + w * sin(t), Z];
      }),
      [x + w, -0.64, Z],
    ];
    const face = frame(0.713, a - 0.32);
    const center = point(x, 1.22, a - 0.32, glow);
    const path = face.map(([u, v, w]) => point(u, v, w, v < 0 ? ruby : v > 2 ? glow : coral));
    join(path, [center]);
    strand(frame(0.795, a - 0.393), 0.24, indigo, 10);
    strand(frame(0.76, a - 0.173), 0.107, brass, 8);
    strand(frame(0.731, a - 0.091), 0.062, gold, 8);
    strand(frame(0.635, a - 0.125), 0.042, glow);
    for (const s of sides) {
      const u = x + s * 0.416;
      strand(
        [
          [u, 0.015, z - 0.45],
          [u, 0.016, a + 0.11],
          [u, 0.085, a - 0.047],
          [u, 1.84, a - 0.065],
          [u, 2.048, a - 0.124],
          [u, 2.107, a - 0.219],
        ],
        0.062,
        bronze,
        8,
      );
      strand(
        [
          [u + 0.013, 0.045, z - 0.435],
          [u + 0.013, 0.05, a + 0.07],
          [u + 0.013, 0.109, a - 0.014],
          [u + 0.013, 1.907, a - 0.006],
          [u + 0.013, 2.017, a - 0.069],
        ],
        0.027,
        gold,
      );
      for (const Y of [0.15, 0.96, 1.85]) {
        bead(u, Y, a - 0.034, 0.086, 0.088, 0.076, gold);
      }
      piling(x + s * 0.823, a + 0.271, 0.251, 1.426);
      lantern(x + s * 0.823, 1.819, a + 0.271, 0.762);
    }
    at(x, a);
    for (let j = 0; j <= 7; j++) {
      const Y = 0.143 + j * 0.248;
      strand(
        [
          [x - 0.396, Y, a - 0.074],
          [x + 0.396, Y, a - 0.074],
        ],
        0.064,
        bronze,
        8,
      );
      strand(
        [
          [x - 0.396, Y + 0.024, a - 0.031],
          [x + 0.396, Y + 0.024, a - 0.031],
        ],
        0.037,
        cream,
        6,
      );
    }
    for (let j = -3; j <= 3; j++) {
      const t = j * 0.357;
      const X = x + 0.774 * sin(t),
        Y = 1.66 + 0.774 * cos(t);
      bead(X, Y, a - 0.034, 0.086, 0.095, 0.086, j === 0 ? glow : ice);
    }
  }
  ascent(ladder);

  // Backlit water behind the portrait rail. The shafts widen where they
  // hit the vapour, and split again in the icy surface of the gallery.
  at(mid, 2.5, 6);
  let last;
  for (let j = 0; j <= 16; j++) {
    const y = -1 + j * 0.403;
    const row = sample(181, (i) => {
      const x = -1 + 0.1 * i,
        z = 2.57 + 0.18 * sin(0.84 * x) - y * 0.34;
      const d = x - y * 0.43 + 0.013 * sin(8 * x + y);
      const light =
        bell((d - 3.6) / 0.24) +
        bell((d - 7.79) / 0.41) +
        bell((d - 10.68) / 0.27) +
        0.45 * bell((d - 1.32) / 0.38) +
        0.7 * bell((d - 12.94) / 0.18);
      const k = smooth(y, -1, 5.4);
      const c = mix(0x0e1846, 0x0877ad, 0.68 * k ** 2 + 0.139 * sin(2 * d));
      const prism =
        0.24 * bell((d - 4.21) / 0.106) + 0.39 * bell((d - 7.04) / 0.13) + 0.42 * bell((d - 11.62) / 0.09);
      return point(x, y, z, c.lerp(paint(ice), (0.18 + 0.67 * k) * (light + prism)));
    });
    if (last) join(row, last, false);
    last = row;
  }
  for (const s of sides) {
    for (const u of [0, 4.18]) {
      const X = mid + s * u;
      for (let i = 0; i < 2; i++) {
        const cord = sample(29, (j) => {
          const t = j / 28;
          return [
            X + s * (0.07 + 1.94 * t),
            4.19 - 0.56 * t - (0.36 + i * 0.34) * sin(t * PI),
            2.89 + 1.32 * t + 0.13 * i,
          ];
        });
        at(X + s, 3.46);
        strand(cord, i ? 0.021 : 0.036, i ? gold : brass);
        for (let j = 3; j < 27; j += 3) bead(...cord[j], 0.048, 0.071, 0.052, j % 2 ? cream : glow, 6);
      }
    }
  }
  // Keep glints above the pools and clear of both the vertical drop
  // and the line from the indoor lens to a trainer on the floor.
  for (const [x, z, w] of lights) {
    at(x, z, 6);
    for (let j = 0; j < 29; j++) {
      const t = random(),
        y = 0.27 + 3.6 * t;
      const X = x + y * 0.44 + w * range(-0.67, 0.67),
        Z = z - 0.33 * y + range(-0.71, 0.71);
      const d = range(0.008, 0.029);
      const c = pick([ice, foam, glint, cream]);
      if (!map.solid(round(X), round(Z)) || !map.solid(round(X), round(Z - 0.67 * y))) continue;
      const top = j % 6 ? d * 1.6 : d * 5.5;
      const p = (u, v) => point(X + u + v * 0.44, y + v, Z - v * 0.33, c);
      quad(p(0, top), p(-d, 0), p(0, -top), p(d, 0));
    }
  }

  // Brass fan spandrels round off the cut stone. Leave open the spot
  // where the last landing turns up to the stair.
  function corner(x, z, s, t, k) {
    at(x, z, 6);
    const p = (u, v) => [x + s * k * u, z + t * k * v];
    const arc = sample(16, (i) => {
      const a = (PI * i) / 30;
      return p(1 - 0.88 * cos(a), 1 - 0.88 * sin(a));
    });
    tile([p(0.12, 0.12), ...arc], 0.01, deep);
    stroke(arc, 0.012, 0.018, cream);
    for (let i = 0; i < 5; i++) {
      const a = i * 0.32 + 0.142,
        r = 0.476 - abs(i - 2) * 0.072;
      const tip = (h, w) => p(0.132 + r * h * cos(a) - w * sin(a), 0.132 + r * h * sin(a) + w * cos(a));
      tile([tip(0.09, 0), tip(0.74, -0.036), tip(1, 0), tip(0.74, 0.036)], 0.014, i % 2 ? ice : gold);
    }
    at(x, z);
    bead(x, 0.017, z, 0.139, 0.083, 0.139, brass);
    bead(x, 0.068, z, 0.084, 0.082, 0.084, ice);
  }
  for (const [i, { l, r, a, b }] of halls.entries()) {
    for (const s of sides)
      for (const t of sides) {
        if (i === 3 && s === -1 && t === 1) continue;
        corner(s > 0 ? l : r, t > 0 ? a : b, s, t, i === 2 ? 0.78 : 0.97);
      }
    // Wind-scoured wisps of rime gather on the colder, shadowed lips.
    for (let j = 0; j < round((r - l) * 1.35); j++) {
      const t = pick(sides),
        X = range(l + 0.42, r - 0.42),
        Z = t > 0 ? a : b;
      if (abs(X - mid) < 0.97 || (i === 3 && t === 1 && X > 9.93)) continue;
      at(X, Z);
      const extent = range(0.094, 0.42);
      for (let n = 0; n < 6; n++) {
        const w = extent * range(0.14, 0.44);
        const x = X + extent * range(-0.76, 0.76);
        turn(
          x,
          Z + range(-0.057, 0.012) * t,
          [
            [-0.065, w, blue, w * 0.52],
            [0.024, w * 0.93, ice, w * 0.59],
            [0.038 + w * 0.18, 0, foam],
          ],
          6,
        );
      }
      if (j % 3 === 1) crystal(X, -0.29, Z - t * 0.057, 0.068, 0.345, range(-0.1, 0.1));
    }
  }

  // A trail of travelling reflections under each break in the ice.
  // The longer lines dissolve into broken shards either side of the caustic.
  for (const [x, z, w] of lights) {
    const hall = halls.find(({ l, r, a, b }) => x > l && x < r && z > a && z < b);
    if (!hall) continue;
    const { l, r, a, b } = hall;
    at(x, z, 6);
    for (let i = 0; i < 46; i++) {
      const Z = range(a + 0.31, b - 0.31);
      const X = x + w * range(-0.83, 0.87) - 0.24 * (Z - z);
      if (X < l + 0.49 || X > r - 0.49 || abs(X - mid) < 1.46) continue;
      const len = range(0.025, 0.265),
        h = range(0.005, 0.029);
      const c = mix(ground(X, Z, hall), foam, range(0.17, 0.72));
      tile(
        [
          [X - len, Z + h],
          [X - len * 0.4, Z - h],
          [X + len, Z - h],
          [X + 0.05 * len, Z + h * 1.25],
        ],
        0.0026,
        c,
      );
    }
  }

  // The heavy oval frames seat in two curved arms of a shared bronze
  // bracket. The webs below them descend to wave-worn stone plinths.
  for (const x of [3.86, 8, 12.14]) {
    const z = x === mid ? 4.74 : 4.62,
      w = x === mid ? 1.31 : 1.14;
    at(x, z);
    turn(
      x,
      z,
      [
        [-1, 0.94 * w, ink, 0.65],
        [-0.52, 0.91 * w, tide, 0.6],
        [-0.33, 0.82 * w, deep, 0.5],
        [-0.23, 0.96 * w, brass, 0.52],
        [-0.16, w, gold, 0.55],
        [-0.098, 0.96 * w, cream, 0.55],
        [-0.093, 0.92 * w, deep, 0.51],
        [0.13, 0.74 * w, indigo, 0.4],
        [0.24, 0.75 * w, blue, 0.403],
        [0.31, 0.86 * w, brass, 0.443],
        [0.376, 0.86 * w, gold, 0.443],
        [0.396, 0.82 * w, cream, 0.43],
        [0.398, 0, deep],
      ],
      22,
    );
    for (const s of sides) {
      strand(
        [
          [x + 0.22 * s, 0.29, z, 0.18],
          [x + 0.51 * s, 0.49, z - 0.02, 0.14],
          [x + w * 0.67 * s, 0.64, z - 0.13, 0.13],
          [x + w * 0.84 * s, 0.91, z - 0.22, 0.098],
          [x + w * 0.884 * s, 1.27, z - 0.38, 0.054],
        ],
        0,
        brass,
        8,
      );
      strand(
        [
          [x, 0.021, z + 0.474],
          [x + 0.17 * s, 0.107, z + 0.433],
          [x + 0.32 * s, 0.08, z + 0.404],
          [x + 0.411 * s, 0.121, z + 0.383],
          [x + 0.5 * s, 0.194, z + 0.363, 0],
        ],
        0.026,
        gold,
        6,
      );
      const u = x + s * w * 0.9;
      garden(u, -0.128, z + 0.17, 0.42);
      for (let i = 0; i < 3; i++)
        crystal(u + s * 0.16 * i, -0.418, z - 0.13, 0.107, 0.84 - 0.164 * i, s * (0.13 + i * 0.066));
    }
    bead(x, 0.079, z + 0.463, 0.095, 0.077, 0.062, glow);
  }

  // The field format is opaque. Put the shafts on the actual recessed
  // faces behind the ice, broadening the light at the foot of each window.
  // A high, chipped lip casts the upper opening into silhouette.
  function skylight(x, z, w, h, s) {
    const position = (u, t) => [
      x + s * w * (u + 0.74 * t),
      -0.39 + h * t,
      z - 1.33 * t - 0.51 * u * u - 0.072 * sin(8 * u + 1.9 * t),
    ];
    at(x, z, 6);
    let prev;
    for (let i = 0; i <= 14; i++) {
      const t = i / 14;
      const row = sample(41, (j) => {
        const u = j * 0.05 - 1;
        const ray = (p, d) => bell((u - p) / ((1.29 - 0.54 * t) * d));
        const beams =
          ray(-0.24, 0.122) + 0.63 * ray(-0.48, 0.044) + 0.66 * ray(0.144, 0.064) + 0.32 * ray(0.41, 0.145);
        const lip = smooth(t, 0.32, 1),
          base = bell((t - 0.27) / 0.19);
        const c = mix(0x111637, 0x1159a2, (1 - u * u) * (0.66 + 0.26 * base + 0.1 * sin(23 * u)));
        c.lerp(paint(0x42cdff), (0.23 + 0.37 * t) * ray(-0.1, 0.54));
        c.lerp(paint(0xd3ffff), min(1, (0.34 + 0.64 * lip + 0.14 * base) * beams));
        c.multiplyScalar(0.8 + 0.59 * lip + 0.21 * base);
        return point(...position(u, t), c);
      });
      if (prev) {
        if (s === 1) join(row, prev, false);
        else join(prev, row, false);
      }
      prev = row;
    }
    for (let i = 0; i < 34; i++) {
      const t = range(0.2, 0.91),
        u = range(-0.76, 0.7);
      const [X, Y, Z] = position(u, t),
        r = range(0.009, 0.029);
      const c = i % 3 ? foam : glint;
      const p = (a, b) => point(X + r * (a + s * 0.37 * b), Y + b * r, Z + 0.15 - r * 0.25 * b, c);
      quad(p(0, 2), p(-1, 0), p(0, -2), p(1, 0));
    }
    at(x, z);
    const [X, Y, Z] = position(0, 1);
    for (const side of sides) {
      const foot = position(side * 0.91, 0);
      const rows = [
        [-0.28, 0.45, abyss],
        [0.04, 0.35, lapis],
        [0.27, 0.305, deep],
        [0.48, 0.204, indigo],
        [0.7, 0.256, deep],
        [0.81, 0.177, indigo],
        [0.96, 0.299, lapis],
        [1.04, 0.35, 0x376b9c],
        [1.086, 0.29, tide],
        [1.12, 0, indigo],
      ];
      turn(
        foot[0],
        foot[2],
        rows.map(([t, r, c]) => {
          const [u, v, q] = position(side * 0.91, t);
          return [v, r * w, c, r * 2.6, u - foot[0], q - foot[2] + 0.24];
        }),
        9,
        (a, k, j) => [1 + 0.11 * sin(j * 5.3 + k), 0.087 * sin(a * 4), 0.73 + 0.32 * cos(a * 3)],
      );
    }
    turn(
      X,
      Z - 0.376,
      [
        [Y - 0.423, w * 0.84, indigo, 0.39],
        [Y - 0.292, w * 0.88, tide, 0.625],
        [Y - 0.17, w * 0.97, 0x24427b, 0.683],
        [Y - 0.071, w * 1.03, indigo, 0.787],
        [Y + 0.16, w * 0.89, 0x284781, 0.74],
        [Y + 0.235, w * 0.51, 0x315881, 0.644],
        [Y + 0.33, 0, indigo],
      ],
      13,
      (a, k, j) => [1 + 0.056 * cos(4 * a), 0.133 * sin(j * 2.21), 0.94 + 0.14 * cos(a)],
    );
    for (let i = 0; i < 15; i++) {
      const u = (i - 7) * 0.115,
        q = range(0.062, 0.141),
        d = range(0.18, 0.76);
      const v = Z + 0.297 - 0.34 * u * u;
      turn(
        X + w * u,
        v,
        [
          [Y - d - 0.175, 0, glint],
          [Y - 0.234, q * 0.62, blue],
          [Y - 0.156, q, ice],
          [Y - 0.078, 0, snow],
        ],
        5,
      );
    }
    for (let i = 0; i < 9; i++) {
      const u = (i - 4) * 0.22,
        [X, Y, Z] = position(u, 0.236),
        r = range(0.11, 0.28);
      crystal(X, -0.42, Z + 0.19, r, 0.59 + abs(u) * range(0.24, 0.64), s * 0.27 * u);
    }
  }
  for (const s of sides) {
    skylight(mid + 7.97 * s, 7.74, 1.15, 3.71, s);
    skylight(mid + 5.93 * s, 13.81, 1.14, 2.92, s);
    skylight(mid + 3.88 * s, 18.37, 1.33, 2.96, s);
    skylight(mid + 5.24 * s, 24.81, 1.31, 3.99, s);
  }

  // The phone's tall frustum sees past the cornice. Continue the ceiling
  // into the rock, then break the overhang into curtains of mineral ice.
  for (let x = -12; x < 28; x += 5) {
    at(x + 2, -6, 6);
    surface(x, x + 5, -18, 1.14, 3.26, 5, 8, (X, Z) =>
      mix(abyss, 0x183565, (0.54 + 0.22 * marble(X, Z)) * smooth(Z, -16, 0)),
    );
  }
  for (let j = 0; j <= 20; j++) {
    const x = j - 2,
      h = range(5.39, 5.87);
    at(x, 0);
    turn(
      x,
      0.19,
      [
        [4.62, 0.81, indigo, 0.45],
        [4.85, 1.05, deep, 0.91],
        [5.11, 0.97, tide, 1.18],
        [h - 0.21, 0.87, lapis, 1.19],
        [h, 0.75, indigo, 1.04],
        [h + 0.13, 0, 0x1f4a80],
      ],
      9,
      (a, i, k) => [1 + 0.096 * sin(a * 3), 0.097 * cos(k * 4 + j), 0.82 + 0.18 * cos(2 * a)],
    );
    for (let i = 0; i < 6; i++) {
      const q = range(0.069, 0.189),
        d = range(0.31, 1.23);
      const X = x + (i - 2.5) * 0.18;
      turn(
        X,
        1.29 + 0.107 * sin(3 * X),
        [
          [5 - d, 0, glint],
          [4.96 - 0.4 * d, 0.72 * q, blue],
          [5.08, q, 0x73d3ef],
          [5.198, q * 0.89, ice],
          [5.246, 0, tide],
        ],
        5,
      );
    }
    if (j % 3 === 0) rock(x, -2.14, 2.42, 2.26, range(5.19, 6.7));
  }
  for (const s of sides) {
    for (let k = 0; k < 13; k++) {
      const x = mid + s * (k < 5 ? 11.47 : 10.13),
        z = k * 2.48;
      rock(x, z, range(1.47, 2.34), range(1.73, 2.92), range(2.94, 4.18), false, true);
      rock(x + 2 * s, z + 1, range(1.87, 3.06), range(2.18, 3.22), range(4.24, 5.48), false, true);
    }
    rock(mid + s * 4.45, 30.62, 2.29, 1.77, 0.19);
    rock(mid + s * 2.32, 31.42, 1.71, 2.47, -0.032);
    rock(mid + s * 0.76, 30.96, 0.87, 0.93, -0.27);
    for (let j = 0; j < 8; j++) {
      const x = mid + s * (1.74 + j * 0.23);
      at(x, 30.91);
      crystal(x, -0.38, 30.63 + 0.32 * sin(j), range(0.16, 0.34), range(0.54, 1.38), s * (j - 4) * 0.158);
    }
  }

  // Red fan corals cling to the blue stone, with pale polyps only on
  // the newest growth. Keep the silhouette low on the pool between halls.
  function seaFan(x, y, z, r) {
    at(x, z);
    const fork = (a, b, u, v, width) => {
      const tip = [x + u * r, y + v * r, z + 0.086 * r * sin(u * 6)];
      strand(
        [
          [x + a * r, y + b * r, z + 0.086 * r * sin(a * 6), width * r, ruby],
          [
            x + (0.62 * a + 0.38 * u) * r,
            y + (0.89 * b + 0.11 * v) * r,
            z + 0.03 * r,
            width * 0.86 * r,
            coral,
          ],
          [...tip, width * 0.37 * r, 0xff957b],
        ],
        0,
        coral,
        5,
      );
      bead(...tip, 0.048 * r, 0.063 * r, 0.048 * r, cream, 5);
    };
    for (let j = -2; j <= 2; j++) {
      const u = j * 0.283,
        v = range(0.71, 1.016) - abs(j) * 0.072;
      fork(0, -0.18, u, v, 0.102);
      fork(0.78 * u, 0.46 * v, u + range(0.084, 0.17), v * 0.83, 0.056);
      fork(0.55 * u, 0.24 * v, u - range(0.099, 0.148), v * 0.66, 0.055);
    }
  }
  for (const s of sides) {
    for (const [u, z, y, r] of [
      [7.38, 7.92, 0.91, 0.83],
      [5.28, 13.77, 1.03, 0.81],
      [3.11, 17.86, 0.71, 0.79],
      [4.52, 24.62, 0.58, 0.91],
      [2.19, 28.58, -0.24, 0.5],
    ]) {
      const x = mid + s * u;
      seaFan(x, y, z, r);
      garden(x, y - 0.17, z + 0.097, r * 0.75);
    }
    // The stone over the light wells carries rosettes of sea lavender.
    for (const [u, z, h] of [
      [8.84, 6.41, 3.58],
      [6.78, 12.48, 2.79],
      [4.86, 17.04, 2.83],
      [6.21, 23.48, 3.86],
    ]) {
      const x = mid + s * (u - 0.44);
      garden(x, h - 0.035, z - 0.166, 0.487);
      for (let k = 0; k < 6; k++) {
        const X = x + s * range(-0.17, 0.6),
          a = range(0.11, 0.39);
        crystal(X, h - 0.23, z - 0.21, 0.081, a + 0.29, range(-0.07, 0.11));
      }
    }
    for (const [u, z] of [
      [0, 2.89],
      [4.18, 2.89],
    ]) {
      const x = mid + s * u;
      at(x, z);
      strand(
        [
          [x, 4.19, z],
          [x + s * 0.175, 4.46, z - 0.19],
          [x + s * 0.41, 4.83, 1.02],
        ],
        0.029,
        brass,
      );
      if (u || s > 0) bead(x, 4.19, z, 0.096, 0.13, 0.081, gold);
    }
  }

  const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  for (const { p, c, index, material: kind } of bins.values()) {
    if (!index.length) continue;
    const geometry = new T.BufferGeometry();
    geometry.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    geometry.setAttribute("color", new T.Float32BufferAttribute(c, 3));
    geometry.setIndex(index);
    geometry.computeVertexNormals();
    const mesh = new T.Mesh(geometry, material);
    mesh.name = kind === 6 ? "Reflected ballroom light" : "Tide gallery";
    mesh.userData.fieldMaterial = kind;
    mesh.castShadow = kind === 0;
    mesh.receiveShadow = true;
    root.add(mesh);
  }
}
