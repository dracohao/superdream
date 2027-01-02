// Cave of Origin • the fossil gallery. Wallace is on the floor below.
export const name = "Cave of Origin · 1F";
export const indoor = true;
export const actors = {};

export default function gallery({ T, root, map, random }) {
  const { sin, cos, PI, abs, min, max, floor, round, hypot, exp, sqrt } = Math;
  const { width, height, solid, warps } = map;
  const mouth = warps.find((w) => w.to === "24.37");
  const shaft = warps.find((w) => w.to === "24.42");
  const tau = 2 * PI,
    sides = [-1, 1],
    smooth = T.MathUtils.smoothstep;
  const range = (a, b) => a + random() * (b - a);
  const jitter = (r) => range(-r, r);
  const pick = (a) => a[floor(random() * a.length)];
  const series = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));
  const sq = (t) => t * t;
  const bell = (t) => exp(-t * t);
  const v3 = (x, y, z) => new T.Vector3(x, y, z);
  const sineWash = (x, z) =>
    0.48 * sin(1.93 * x + sin(2.7 * z)) + 0.33 * sin(3.1 * z - x * 0.7) + 0.19 * cos(5.7 * x + 3 * z);
  const palette = new Map();
  function ink(c) {
    if (c.isColor) return c;
    if (!palette.has(c)) palette.set(c, new T.Color(c));
    return palette.get(c);
  }
  const mix = (a, b, t) => ink(a).clone().lerp(ink(b), t);
  const umber = 0x49273a,
    wine = 0x773944;
  const dusk = 0x301e35,
    basalt = 0x50344a,
    marl = 0xc68869,
    ivory = 0xffe2a3;
  const bronze = 0x9f5029,
    gold = 0xffb746,
    jade = 0x08695f,
    foam = 0x84ffce;

  const points = [],
    colors = [],
    indices = [];
  function vertex(x, y, z, c, k = 1) {
    const hue = ink(c);
    colors.push(hue.r * k, hue.g * k, hue.b * k);
    return points.push(x, y, z) / 3 - 1;
  }
  const put = (v, c, k) => vertex(v.x, v.y, v.z, c, k);
  const quad = (a, b, c, d) => indices.push(a, b, c, a, c, d);
  // Rings advance from +X towards +Z. The same winding works for the
  // changing frames along the vertebrae and for courses of bedrock.
  function join(a, b, n) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      quad(a + i, b + i, b + j, a + j);
    }
  }
  function cap(a, center, n, reverse = false) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      if (reverse) indices.push(a + i, a + j, center);
      else indices.push(a + i, center, a + j);
    }
  }

  // Parallel transport keeps the ridges on a curving rib from spinning
  // around its axis. 'section' returns width, depth, pigment and exposure.
  function sweep(path, section, n = 8, axis = v3(1, 0, 0), closed = false) {
    let last, start;
    const count = path.length;
    for (let i = 0; i < count; i++) {
      const p = path[i];
      const t = path[closed ? (i + 1) % count : min(i + 1, count - 1)]
        .clone()
        .sub(path[closed ? (i + count - 1) % count : max(i - 1, 0)])
        .normalize();
      if (abs(t.dot(axis)) > 0.995) axis = abs(t.y) > 0.9 ? v3(0, 0, 1) : v3(0, 1, 0);
      const side = axis.clone().cross(t).normalize();
      axis = t.clone().cross(side);
      const [w, h, c, light = 1] = section(i / (count - 1), i);
      const a = points.length / 3;
      for (let j = 0; j < n; j++) {
        const phi = (tau * j) / n,
          u = cos(phi),
          v = sin(phi);
        const q = p
          .clone()
          .addScaledVector(axis, w * u)
          .addScaledVector(side, h * v);
        const sky = 0.79 + 0.21 * (axis.y * u + side.y * v) + 0.07 * cos(3 * phi);
        put(q, c, light * sky);
      }
      if (i) join(last, a, n);
      else {
        start = a;
        if (!closed) cap(a, put(p, c, 0.63 * light), n, true);
      }
      last = a;
      if (i === count - 1 && !closed) cap(a, put(p, c, light), n);
    }
    if (closed) join(last, start, n);
  }
  function arc(knots, steps, section, n, axis) {
    sweep(new T.CatmullRomCurve3(knots).getPoints(steps), section, n, axis);
  }
  function rod(a, b, radius, pigment, n = 7) {
    sweep([a, b], () => [radius, radius, pigment], n);
  }

  const walk = (x, z) => x >= 0 && z >= 0 && x < width && z < height && !solid(x, z);
  const cells = [],
    nearBank = [];
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      if (!walk(x, z)) continue;
      cells.push([x, z]);
      if (!walk(x, z + 1)) nearBank.push([x, z]);
    }
  // Signed distance to the union of open squares, in tiles.
  function margin(x, z) {
    const u = round(x),
      v = round(z),
      open = walk(u, v);
    let d = 16;
    for (let j = v - 4; j <= v + 4; j++)
      for (let i = u - 4; i <= u + 4; i++) {
        if (walk(i, j) !== open) d = min(d, sq(max(0, abs(x - i) - 0.5)) + sq(max(0, abs(z - j) - 0.5)));
      }
    return (open ? 1 : -1) * sqrt(d);
  }
  // Clip the near lip against the indoor camera's rays. The spine can
  // rise to full height again a few tiles behind that leading edge.
  function headroom(x, z) {
    let h = 4;
    if (z < 4.81 && abs(x - shaft.x) < 2.45) {
      const shoulder = smooth(abs(x - shaft.x), 1.64, 2.45);
      h = min(h, max(0.13, -0.075 + (shaft.z - z) * 1.12) + shoulder * 2);
    }
    for (const [u, v] of nearBank) {
      const d = z - v;
      if (d < 0 || d > 3.7 || abs(x - u) > 2) continue;
      h = min(h, max(0.18, (d - 0.16) * 1.23) + 3.4 * max(0, abs(x - u) - 0.43));
    }
    return h;
  }
  const nearMouth = (x, z) => abs(x - mouth.x) < 0.88 && z > mouth.z - 0.6;
  const nearShaft = (x, z) => hypot(x - shaft.x, z - shaft.z) < 1.18;
  const worn = new T.CatmullRomCurve3(
    [
      [11, 17.65],
      [10.76, 16.24],
      [8.55, 15.68],
      [6.38, 14.78],
      [5.94, 12.09],
      [6.32, 9.12],
      [7.67, 7.45],
      [10.62, 6.33],
      [13.05, 5.99],
      [14, 5],
    ].map(([x, z]) => v3(x, 0, z)),
  ).getSpacedPoints(90);
  function footpath(x, z) {
    let d = 9;
    for (const p of worn) d = min(d, sq(x - p.x) + sq(z - p.z));
    return sqrt(d);
  }

  // Mineral lamps get a small pool of reflected colour in the surrounding
  // stone. Apply it to the finished vertices, including the inside of bones.
  const lamps = [];
  function lamp(x, y, z, r, c, k) {
    lamps.push({ x, y, z, fall: 1 / (r * r), c: ink(c).clone().multiplyScalar(k) });
  }
  lamp(mouth.x, 0.22, mouth.z + 0.89, 1.53, 0xff9c37, 0.39);
  lamp(shaft.x, 0.06, shaft.z, 0.88, 0x2cffe3, 0.27);
  lamp(shaft.x, 1.53, shaft.z - 0.9, 1.17, 0x19ffc4, 0.37);

  // A continuous, jittered triangulation of the floor. Leave a real
  // opening on the ladder tile, with a straight edge for the coping.
  const grid = new Map(),
    resolution = 7;
  function sand(i, j) {
    const key = i + j * resolution * (width + 1);
    if (grid.has(key)) return grid.get(key);
    let x = i / resolution - 0.5,
      z = j / resolution - 0.5;
    const hole = abs(x - shaft.x) <= 0.501 && abs(z - shaft.z) <= 0.501;
    if (!hole) {
      x += jitter(0.044);
      z += jitter(0.044);
    }
    const edge = margin(x, z),
      big = sineWash(0.81 * x, z * 0.7);
    const fleck = sineWash(4 * x + big, 5 * z),
      fine = jitter(0.09);
    const spill = bell((x - 15.4) * 0.56) * bell((z - 15.31) * 1.04);
    const d = footpath(x, z) + 0.16 * big + 0.085 * fleck;
    const dust = max(1 - smooth(d, 0.27, 1.17), spill * 0.62);
    const rock = mix(0x86474a, 0xd78155, 0.44 + 0.32 * big + 0.16 * fleck);
    const c = mix(rock, 0xf4b970, dust * (0.81 + 0.14 * big + 0.065 * fleck));
    c.lerp(ink(0x4a293e), 0.77 * (1 - smooth(edge, -0.05, 0.57)));
    c.lerp(ink(0x487568), 0.57 * bell((x - 14) * 0.63) * bell((z - 5) * 0.79));
    const y = hole ? 0 : -0.009 + 0.008 * big + 0.004 * fleck;
    const a = vertex(x, y, z, c, (0.97 + fine + 0.13 * fleck) * (0.54 + 0.46 * smooth(edge, 0, 0.2)));
    grid.set(key, a);
    return a;
  }
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      if ((x === shaft.x && z === shaft.z) || margin(x, z) < -1) continue;
      for (let j = z * resolution; j < (z + 1) * resolution; j++)
        for (let i = x * resolution; i < (x + 1) * resolution; i++) {
          const a = sand(i, j),
            b = sand(i, j + 1),
            c = sand(i + 1, j + 1),
            d = sand(i + 1, j);
          if (random() < 0.5) quad(a, b, c, d);
          else quad(b, c, d, a);
        }
    }

  // Water-cut escarpment. Follow the contour in a single continuous
  // direction so the iron and calcite seams turn every inside corner.
  const edges = new Map(),
    key = (x, z) => 2 * x + 128 * z;
  for (const [x, z] of cells) {
    for (const [u, v] of [
      [1, 0],
      [0, 1],
      [-1, 0],
      [0, -1],
    ]) {
      if (walk(x + v, z - u)) continue;
      const a = x + (v - u) * 0.5,
        b = z - (u + v) * 0.5;
      edges.set(key(a, b), { a, b, u, v });
    }
  }
  const border = [];
  let edge = edges.values().next().value;
  while (edge) {
    const { a, b, u, v } = edge;
    edges.delete(key(a, b));
    for (let i = 0; i < 5; i++) border.push([a + (u * i) / 5, b + (v * i) / 5]);
    edge = edges.get(key(a + u, b + v));
  }
  const count = border.length;
  function shore(i) {
    const at = (d) => border[(count + i + d) % count];
    return [0, 1].map((k) => 0.46 * at(0)[k] + 0.21 * (at(1)[k] + at(-1)[k]) + 0.06 * (at(2)[k] + at(-2)[k]));
  }
  function bedding(i) {
    const [x, z] = shore(i),
      [a, b] = shore(i - 1),
      [c, d] = shore(i + 1);
    const length = hypot(c - a, d - b),
      nx = (d - b) / length,
      nz = (a - c) / length;
    const wash = sineWash(x, z),
      ridge = sineWash(2.38 * x, 1.74 * z);
    const cleft = smooth(ridge, 0.37, 0.84);
    const offset = 0.084 * ridge + jitter(0.028) + 0.08 * cleft;
    const fold = 0.086 * sin(x * 1.76 + z * 1.3) + 0.048 * wash + 0.025 * ridge;
    const h =
      1.34 +
      0.42 * wash +
      0.16 * ridge -
      0.29 * cleft +
      jitter(0.06) +
      smooth(8 - z, 0, 3) * 0.38 +
      0.76 * bell((x - 14) * 0.75) * bell(z - 4.5);
    const exposed = 0.94 + jitter(0.09) - 0.37 * cleft;
    const shale = mix(basalt, wine, 0.51 + 0.46 * wash);
    const clay = mix(0x834656, 0xc46640, 0.48 + 0.45 * sin(0.9 * x + 2 * z + ridge * 0.32));
    const lip = mix(marl, 0xed9652, 0.5 + 0.46 * wash);
    const vein = mix(0x9c443d, ivory, smooth(wash + 0.28 * ridge, -0.32, 0.64));
    const split = 0.013 + 0.029 * smooth(wash + ridge, -0.19, 0.87);
    // The rust bed breaks across the grain. Pull its exposed edges
    // back into the bank, keeping the sole and the worn lane fixed.
    const weather =
      smooth(hypot(x - mouth.x, z - mouth.z), 2, 3) * smooth(hypot(x - shaft.x, z - shaft.z), 1.6, 2.6);
    const joint = weather * smooth(sin(4 * x - 2 * z + wash) + 0.67 * cos(5 * z + x), 0.31, 1.53);
    const splitDepth = 0.13 * joint + 0.081 * cleft * weather;
    const rows = [
      [-0.05, -0.06, dusk, 0.54],
      [0.045, -0.075, shale, 0.86],
      [0.16 + fold * 0.61, -0.036, clay, 0.95],
      [0.21 + fold * 0.55, 0.023, lip, 0.89],
      [0.24 + fold * 0.52, 0.135 + splitDepth, umber, 0.48],
      [0.29 + fold * 0.5, 0.018, shale, 0.8],
      [0.47 + fold, 0.043, clay, 0.96],
      [0.482 + fold, 0.034, vein, 1.09],
      [0.482 + fold + split, 0.036, vein, 1],
      [0.531 + fold + cleft * 0.028, 0.051, lip, 1],
      [0.566 + fold, 0.087, clay, 0.88],
      [0.62 + fold * 0.46, 0.15, shale, 0.68],
      [0.67 + fold * 0.35, 0.217 + splitDepth, umber, 0.39],
      [0.705 + fold * 0.33, 0.083, shale, 0.9],
      [0.85 - fold * 0.47, 0.136, clay, 1],
      [0.945, 0.175 + splitDepth, lip, 0.93],
      [1, 0.265 + splitDepth, lip, 1.08],
      [0.98, 0.48, clay, 0.93],
      [0.83, 0.7, shale, 0.8],
      [0.51, 0.89, basalt, 0.68],
      [-0.09, 1, dusk, 0.35],
    ];
    const start = points.length / 3;
    for (const [t, l, c, k] of rows) {
      const r = l + offset * (0.87 - 0.28 * cos(t * tau));
      const u = x + nx * r,
        v = z + nz * r;
      const cut = v > 17.3 ? smooth(abs(u - mouth.x), 0.91, 1.41) : 1;
      const height = h * t * (1 - 0.14 * joint * smooth(t, 0.74, 1));
      const y = t < 0 ? -0.12 : min(height, headroom(u, v) * (0.56 + 0.44 * t)) * cut - 0.09 * (1 - cut);
      const splitFace = smooth(t, 0.29, 0.84) * joint;
      const key = max(0, 0.76 * nx - 0.64 * nz);
      vertex(u, y, v, c, k * exposed * (0.79 + 0.51 * key) * (1 - 0.65 * splitFace));
    }
    return { start, n: rows.length };
  }
  const rim = series(count, bedding);
  rim.forEach(({ start: a, n }, i) => {
    const b = rim[(i + 1) % count].start;
    for (let j = 1; j < n; j++) quad(a + j - 1, b + j - 1, b + j, a + j);
  });

  // The beds are fractured into tilted, scalloped plates. Small fragments
  // omit the inner seam, but share the same weathered top and dark roots.
  function slab(x, y, z, rx, rz, h, c, yaw = 0, large = false) {
    const n = large ? (rx > 1.05 ? 12 : 9) : 6,
      phase = range(0, tau);
    const tilt = jitter(0.13),
      pitch = jitter(0.1);
    const slope = 0.94 + 0.054 * cos(phase);
    const outline = series(n, (i) => {
      const a = ((i + jitter(0.17)) * tau) / n;
      const r = range(0.89, 1.07) + 0.09 * sin(3 * a + phase);
      const u = cos(a) * r,
        v = sin(a) * r;
      return [
        rx * u * cos(yaw) - rz * v * sin(yaw),
        rx * u * sin(yaw) + rz * v * cos(yaw),
        tilt * u + pitch * v + jitter(0.052),
        range(0.74, 1.07),
      ];
    });
    const profile = !large
      ? [
          [0, 1, 0.48],
          [0.7, 0.85, 0.91],
          [1, 0.55, 1.12],
        ]
      : rx > 1.05
        ? [
            [0, 1, 0.34],
            [0.37, 0.93, 0.63],
            [0.49, 0.86, 0.98],
            [0.52, 0.73, 0.42],
            [0.57, 0.8, 0.62],
            [0.74, 0.79, 0.88],
            [0.79, 0.77, 1.2],
            [0.83, 0.74, 0.9],
            [0.96, 0.65, 1.04],
            [1, 0.41, 0.91],
          ]
        : [
            [0, 1, 0.27],
            [0.62, 0.93, 0.6],
            [0.81, 0.9, 0.84],
            [0.95, 0.68, 1.11],
            [1, 0.41, 0.91],
          ];
    let prev;
    for (const [t, r, k] of profile) {
      const base = points.length / 3;
      for (const [u, v, s, l] of outline) {
        const X = x + r * u,
          Z = z + r * v;
        let Y = y + h * (t + s * min(1, 2 * t));
        if (large) Y = min(Y, headroom(X, Z) * slope * (0.49 + 0.51 * t));
        vertex(X, Y, Z, c, l * k);
      }
      if (prev !== undefined) join(prev, base, n);
      prev = base;
    }
    cap(prev, vertex(x, large ? min(headroom(x, z) * slope, y + h) : y + h, z, c, 0.91), n);
  }

  // Three receding folds of volcanic stone. Deep, cooler values behind
  // the bone bed give the cutaway a dark edge even at portrait aspect.
  const base = points.length / 3;
  for (const [x, z] of [
    [-5, -5],
    [-5, 27],
    [27, 27],
    [27, -5],
  ])
    vertex(x, -1.05, z, 0x100d20);
  quad(base, base + 1, base + 2, base + 3);
  for (let j = 0; j < 3; j++) {
    const spacing = [2.6, 1.95, 1.14][j];
    for (let b = -1; b < height + 2; b += spacing)
      for (let a = -1; a < width + 2; a += spacing) {
        const x = a + jitter(spacing * 0.36),
          z = b + jitter(spacing * 0.36);
        const d = -margin(x, z);
        if (d < [2.6, 1.52, 0.73][j] || d > [5, 3.3, 1.9][j]) continue;
        if (z > 17 && abs(x - 11) < 1.32 + spacing * 0.64 && z < 21.3) continue;
        const middle = x > 7 && x < 18 && z > 7 && z < 14;
        const r = min(d * 0.79, spacing * range(0.87, 1.29));
        const h = middle ? range(0.89, 1.55) : min(3.64, 0.77 + d * 0.59 + jitter(0.63));
        const shade = mix(0x281932, 0x714050, 1 - smooth(d, 0.6, 3.83));
        slab(x, -0.16, z, r, r * range(0.59, 1.04), h, shade, jitter(0.9), true);
      }
  }
  // The projecting shelf carries the skull. Its broken edge overhangs
  // the shorter beds along the south face of the peninsula.
  for (const [x, z, rx, rz, h, angle] of [
    [9.3, 11.51, 1.57, 1.9, 1.51, -0.35],
    [10.9, 12.93, 1.34, 1.41, 1.58, 0.61],
    [12.73, 12.85, 1.67, 1.54, 1.63, -0.24],
    [13.23, 10.77, 2.35, 1.89, 1.51, -0.52],
    [15.46, 10.62, 2.84, 1.88, 1.68, -0.25],
    [17.48, 10.27, 1.42, 2.58, 1.5, 0.1],
    [3.08, 10.45, 1.47, 2.59, 2.13, 0.02],
    [3.94, 8.85, 0.69, 1.01, 1.51, 0.33],
    [7.22, 4.33, 1.64, 1.14, 2.42, 0.13],
    [10.13, 3.59, 1.94, 0.93, 2.51, -0.1],
    [13.82, 3.05, 2.33, 1.47, 3.1, 0],
    [16.08, 3.49, 1.6, 0.95, 2.59, 0.13],
    [18.58, 14.63, 0.98, 1.34, 1.76, 0.29],
    [15.98, 12.24, 1.63, 1.34, 1.49, 0.08],
  ])
    slab(x, -0.15, z, rx, rz, h, 0x744052, angle, true);

  // An exposed marine skeleton curls around the peninsula. Honey-coloured
  // dentine gives way to the dark iron oxide of the enclosing rock.
  const fossilStart = points.length;
  const bone = 0xffdfab,
    enamel = 0xfff1c8,
    fossil = 0xb6754b;
  function rib(knots, width, steps = 11, taper = 0.07, flat = 0.8) {
    arc(
      knots,
      steps,
      (t) => {
        const root = bell((t - 0.09) * 9);
        const r = width * (0.88 + 0.36 * root + 0.12 * sin(PI * t) - (1 - taper) * 0.88 * t ** 2.1);
        const c = mix(fossil, bone, smooth(t, 0, 0.3));
        c.lerp(ink(fossil), 0.57 * smooth(t, 0.57, 0.98));
        return [r, r * flat, c, 0.89 + 0.18 * sin(t * PI) - 0.3 * bell((t - 0.185) * 30)];
      },
      9,
    );
  }
  function joint(a, b, w, h = w, c = bone) {
    const axis = b.clone().sub(a);
    const bulge = [0.64, 1, 1.03, 0.8, 0.79, 0.99, 0.97, 0.68];
    sweep(
      series(8, (i) => a.clone().addScaledVector(axis, i / 7)),
      (t, i) => [
        w * bulge[i],
        h * bulge[i],
        mix(fossil, c, 0.48 + 0.51 * sin(t * PI)),
        0.83 + 0.24 * bulge[i],
      ],
      9,
    );
  }
  const spine = new T.CatmullRomCurve3(
    [
      [11.64, 2.09, 11.32],
      [12.93, 2.03, 10.51],
      [14.62, 2.13, 10.25],
      [16.42, 1.86, 10.46],
      [17.85, 1.52, 11.42],
      [18.67, 1.12, 12.1],
    ].map((p) => v3(...p)),
  );
  for (let i = 0; i < 12; i++) {
    const t = (i + 0.5) / 12,
      p = spine.getPointAt(t),
      f = spine.getTangentAt(t);
    const side = v3(-f.z, 0, f.x).normalize(),
      size = 1 - 0.44 * t * t;
    const local = (u, y, z) =>
      p
        .clone()
        .addScaledVector(side, u * size)
        .addScaledVector(f, z)
        .add(v3(0, y * size, 0));
    joint(local(0, 0, -0.29), local(0, 0, 0.29), 0.36 * size, 0.3 * size);
    rib([local(0, 0.19, -0.11), local(0, 0.46, 0.12), local(0, 0.53, 0.24)], 0.135 * size, 6, 0.38);
    // The tail of the spine disappears into the east bank.
    if (i >= 9) continue;
    for (const s of sides) {
      const k = (0.88 + 1.03 * sin(PI * t)) * (s < 0 ? 0.92 : 1);
      const len = (s === 1 && i === 3) || (s === -1 && i === 6) ? 0.65 : 1;
      const a = local(s * 0.2, 0.03, -0.11);
      joint(a, local(s * 0.59, 0.16, -0.04), size * 0.165);
      rib(
        [
          local(s * 0.46, 0.08, -0.13),
          local(s * 0.56 * k, 0.38, 0.06),
          local(s * 0.93 * k, 0.21, 0.32),
          local(s * 1.18 * k * len, -0.14, 0.49),
          local(s * 1.28 * k * len, -1.72, 0.63),
        ],
        0.164 * size,
        13,
        0.28,
        0.69,
      );
    }
  }

  // The skull is open between the mandibles, the cheek arches and the
  // rostrum. Two dished, oblique orbits sit below its swept-back brows.
  const head = (u, y, f) => v3(11.27 + 0.76 * u - 0.65 * f, 2.03 + y, 11.76 + 0.65 * u + 0.76 * f);
  const skull = (coords) => coords.map((p) => head(...p));
  sweep(
    skull([
      [0, -0.15, -1.05],
      [0, -0.01, -0.76],
      [0, 0.12, -0.41],
      [0, 0.17, -0.1],
      [0, 0.11, 0.41],
      [0, 0.03, 0.88],
      [0, -0.07, 1.44],
      [0, -0.1, 1.9],
      [0, -0.18, 2.12],
    ]),
    (t, i) => [
      [0.27, 0.65, 0.74, 0.47, 0.45, 0.54, 0.43, 0.38, 0.25][i],
      [0.28, 0.49, 0.62, 0.7, 0.58, 0.36, 0.29, 0.28, 0.18][i],
      mix(fossil, bone, 0.44 + 0.56 * sin(t * PI)),
    ],
    12,
    v3(0.76, 0, 0.65),
  );
  rib(
    skull([
      [0, 0.38, -0.7],
      [0, 0.84, -0.39],
      [0, 0.87, 0.01],
      [0, 0.54, 0.73],
      [0, 0.15, 1.75],
    ]),
    0.175,
    16,
    0.14,
    1.05,
  );
  for (const s of sides) {
    const axis = v3(0.76 * 0.62 * s, 0.785, 0.65 * 0.62 * s);
    const orbit = (p, r, elevation = 0) =>
      head(
        s * (0.696 + 0.317 * cos(p) * r + 0.62 * elevation),
        0.348 - 0.251 * cos(p) * r - 0.113 * sin(p) * r + 0.785 * elevation,
        0.086 + 0.55 * sin(p) * r,
      );
    const n = 24;
    let prev;
    for (const [r, h, c] of [
      [1.17, -0.105, fossil],
      [1.04, 0.064, ivory],
      [0.88, 0.1, enamel],
      [0.77, 0.062, marl],
      [0.72, -0.07, umber],
      [0.48, -0.235, dusk],
    ]) {
      const row = points.length / 3;
      for (let j = 0; j < n; j++) put(orbit((s * j * tau) / n, r, h), c, 1 - 0.23 * cos((j * tau) / n));
      if (prev !== undefined) join(prev, row, n);
      prev = row;
    }
    cap(prev, put(orbit(0, 0, -0.3), 0x201426), n);
    // Supraorbital rim and horn cores, with mineralised breaks.
    sweep(
      series(15, (i) => orbit(-0.44 + i * 0.224 + PI, 1.03 + 0.063 * sin(i * 0.82), 0.065)),
      (t) => [0.118 - 0.065 * t, 0.135 - 0.063 * t, bone],
      8,
      axis,
    );
    rib(
      skull([
        [s * 0.39, 0.36, -0.2],
        [s * 0.65, 0.68, -0.57],
        [s * 1.02, 0.87, -1.07],
        [s * 1.14, 0.91, -1.69],
        [s * 1.03, 1, -2.06],
      ]),
      0.237,
      17,
      s < 0 ? 0.05 : 0.26,
    );
    rib(
      skull([
        [s * 0.37, -0.07, -0.79],
        [s * 0.88, 0.05, -0.41],
        [s * 1.13, -0.06, 0.25],
        [s * 0.92, -0.07, 0.57],
        [s * 0.41, 0.01, 0.86],
      ]),
      0.181,
      15,
      0.49,
    );
    rib(
      skull([
        [s * 0.7, -0.13, -0.49],
        [s * 0.86, -0.46, 0.16],
        [s * 0.57, -0.64, 0.85],
        [s * 0.4, -0.63, 1.67],
        [s * 0.08, -0.62, 2.08],
      ]),
      0.194,
      15,
      0.7,
      0.75,
    );
    rib(
      skull([
        [s * 0.66, -0.03, 0.41],
        [s * 0.47, -0.09, 0.99],
        [s * 0.38, -0.16, 1.72],
        [s * 0.1, -0.23, 2.09],
      ]),
      0.125,
      11,
      0.64,
    );
    for (let j = 0; j < 7; j++) {
      if (s === 1 && j === 4) continue;
      const f = 0.61 + j * 0.211,
        x = s * (0.691 - 0.191 * f),
        y = -0.175 - 0.07 * f;
      const h = j === 1 || j === 5 ? 0.335 : range(0.17, 0.27);
      rib(
        skull([
          [x, y, f],
          [x * 1.04, y - h * 0.53, f + 0.012],
          [x * 0.97, y - h, f - 0.045],
        ]),
        0.087,
        5,
        0.08,
      );
    }
    const nostril = skull([
      [s * 0.208, 0.198, 1.28],
      [s * 0.224, 0.215, 1.48],
      [s * 0.14, 0.176, 1.77],
    ]);
    arc(nostril, 6, (t) => [0.021 + 0.068 * sin(PI * t), 0.044, umber], 7);
  }

  const fossilEnd = points.length;

  // A radial frame for fossils and stone carving on sloping rock faces.
  function plane(origin, normal, across) {
    const N = normal.clone().normalize(),
      V = across.clone().cross(N).normalize();
    const U = N.clone().cross(V);
    const at = (u, v, h = 0) =>
      origin.clone().addScaledVector(U, u).addScaledVector(V, v).addScaledVector(N, h);
    const polar = (a, r, h = 0) => at(r * cos(a), r * sin(a), h);
    function disc(rows, n = 40) {
      let prev;
      for (const [r, h, c] of rows) {
        if (!r) {
          cap(prev, put(at(0, 0, h), c), n);
          break;
        }
        const row = points.length / 3;
        for (let i = 0; i < n; i++) put(polar((tau * i) / n, r, h), c);
        if (prev !== undefined) join(prev, row, n);
        prev = row;
      }
    }
    function hoop(r, h, w, c, n = 40, from = 0, to = tau) {
      const loop = to - from === tau;
      sweep(
        series(loop ? n : n + 1, (i) => polar(from + ((to - from) * i) / n, r, h)),
        () => [w, w, c],
        6,
        N,
        loop,
      );
    }
    return { at, polar, disc, hoop, N };
  }

  // Coiled shells weathering out of the west bank. Chambers expand on a
  // logarithmic spiral, with raised septa cutting across the pearly nacre.
  function ammonite(x, y, z, r, normal, phase) {
    const { polar, disc, N } = plane(v3(x, y, z), normal, v3(1, 0, 0));
    disc(
      [
        [r * 0.91, -0.43 * r, basalt],
        [r * 0.91, -0.11 * r, umber],
        [0.69 * r, 0, fossil],
        [0, 0.04 * r, bronze],
      ],
      25,
    );
    const size = (t) => r * 0.75 * exp((t - 1) * 3);
    const shell = (t, w = 1, h = 0) => polar(phase + tau * t * 2.43, size(t) * w, size(t) * (0.17 + h));
    sweep(
      series(109, (i) => shell(i / 108)),
      (t) => {
        const k = size(t),
          band = cos(t * 44 * tau);
        return [k * 0.37, k * 0.566, mix(0xb36339, ivory, 0.56 + 0.34 * band), 0.87 + 0.15 * sin(17 * t)];
      },
      10,
      N,
    );
    for (let i = 0; i < 43; i++) {
      const t = (i + 1) / 44,
        d = size(t);
      if (d < 0.089) continue; // Below the packed resolution at the centre.
      sweep(
        series(8, (j) => {
          const a = 0.26 + (2.56 * j) / 7;
          return shell(t - 0.005 * sin(a), 1 + 0.56 * cos(a), 0.39 * sin(a));
        }),
        (q) => [0.036 * d, 0.041 * d, mix(fossil, enamel, sin(q * PI))],
        5,
      );
    }
  }
  ammonite(3.77, 2.04, 10.97, 1, v3(0.58, 1, 0.17), 0.77);
  ammonite(3.85, 1.84, 12.44, 0.46, v3(0.91, 1, 0.28), 1.01);
  ammonite(15.84, 1.34, 13.09, 0.75, v3(0.12, 0.91, 0.93), 2.44);

  // Quarried basalt around the two crossings. Radiused corners and a
  // narrow bright arris keep the risers legible under the field shadows.
  function course(x, z, rx, rz, profile) {
    const corner = min(0.105, rx * 0.42, rz * 0.42);
    const ring = [
      [rx, -rz + corner],
      [rx, rz - corner],
      [rx - corner, rz],
      [-rx + corner, rz],
      [-rx, rz - corner],
      [-rx, -rz + corner],
      [-rx + corner, -rz],
      [rx - corner, -rz],
    ];
    let prev;
    for (const [y, dr, c] of profile) {
      const row = points.length / 3;
      for (const [u, v] of ring) vertex(x + u + Math.sign(u) * dr, y, z + v + Math.sign(v) * dr, c);
      if (prev !== undefined) join(prev, row, 8);
      prev = row;
    }
    const [h, , pigment] = profile.at(-1);
    cap(prev, vertex(x, h, z, pigment), 8);
  }
  const up = v3(0, 1, 0),
    east = v3(1, 0, 0);
  const stepLight = 0xffca75;
  function descent({ x, z }) {
    course(x, z, 0.5, 0.5, [
      [-0.085, 0.126, umber],
      [0.026, 0.118, basalt],
      [0.056, 0.082, 0xc98042],
      [0.062, 0.064, stepLight],
      [0.061, 0.018, bronze],
      [0.042, -0.014, ivory],
      [-0.008, -0.038, 0x4a5d53],
      [-0.2, -0.039, 0x12363c],
      [-0.88, -0.039, 0x081325],
    ]);
    const rail = (s, t) => v3(x + s * 0.288, 0.195 - t * 0.96, z - 0.323 + t * 0.29);
    for (const s of sides) {
      rod(rail(s, 0), rail(s, 1), 0.055, 0xe6a45a, 9);
      for (const t of [0, 0.132, 0.376, 0.62]) rod(rail(s, t), rail(s, t + 0.053), 0.066, gold, 9);
    }
    for (let j = 0; j < 4; j++) {
      const t = 0.115 + 0.237 * j;
      rod(rail(-1, t), rail(1, t), 0.045, mix(stepLight, 0x3d6e65, j * 0.27), 8);
    }
    const seal = plane(v3(x, 0.012, z), up, east);
    for (let j = 0; j < 8; j++) {
      const a = (j * PI) / 8;
      seal.hoop(0.94, 0, 0.027, bronze, 6, a + 0.034, a + 0.36);
      seal.hoop(0.904, 0.006, 0.013, stepLight, 6, a + 0.028, a + 0.362);
      if (j % 2) continue;
      const k = a + 0.39;
      const rhombus = [
        [k, 0.96],
        [k - 0.064, 1.04],
        [k, 1.16],
        [k + 0.064, 1.04],
      ];
      const q = points.length / 3;
      for (const [phi, r] of rhombus) put(seal.polar(phi, r), bronze);
      cap(q, put(seal.polar(k, 1.04, 0.027), gold), 4);
    }

    // A concentric shell and sunburst carved into the rock immediately
    // behind the ladder. Tilt the relief upward towards the high camera.
    const sun = plane(v3(x, 1.62, z - 0.91), v3(0, 0.65, 0.76), east);
    const inlay = 0x154148;
    sun.disc([
      [1.01, -0.73, basalt],
      [1.052, -0.14, umber],
      [0.986, -0.04, bronze],
      [0.95, 0, gold],
      [0.82, 0.028, bronze],
      [0.79, 0.012, inlay],
      [0.58, 0.031, jade],
      [0.54, 0.061, bronze],
      [0.48, 0.088, ivory],
      [0.43, 0.09, bronze],
      [0.41, 0.04, inlay],
      [0.31, 0.078, jade],
      [0, 0.09, 0x14b28a],
    ]);
    sun.hoop(0.78, 0.043, 0.021, gold);
    sun.hoop(0.94, 0.043, 0.026, ivory);
    for (let i = 0; i < 24; i++) {
      const a = (tau * i) / 24,
        k = i % 3 === 0;
      const row = points.length / 3;
      for (const [d, r] of [
        [0, 0.58],
        [-0.071, 0.66],
        [0, k ? 0.925 : 0.753],
        [0.071, 0.66],
      ])
        put(sun.polar(a + d, r, 0.039), k ? gold : 0x48988a);
      cap(row, put(sun.polar(a, 0.678, 0.107), k ? ivory : foam), 4);
    }
    // A cut stone, with a high crown and a cool reflected lower facet.
    const row = points.length / 3;
    for (const [u, v] of [
      [0, -0.405],
      [0.27, -0.03],
      [0.174, 0.215],
      [0, 0.363],
      [-0.174, 0.215],
      [-0.27, -0.03],
    ])
      put(sun.at(u, v, 0.113), v > 0 ? jade : 0x42f2b1);
    cap(row, put(sun.at(-0.062, -0.086, 0.345), 0x99ffcd, 1.46), 6);
    for (const s of sides) {
      const post = (u, y, d) => v3(x + s * u, y, z + d);
      rib(
        [
          post(1.18, 0.26, -0.9),
          post(1.42, 1.21, -0.94),
          post(1.26, 2.04, -1.12),
          post(0.93, 2.61, -1.26),
          post(0.46, 2.95, -1.46),
        ],
        0.221,
        19,
        0.06,
      );
      rib(
        [post(1.4, 0.35, -0.87), post(1.71, 1.26, -0.79), post(1.75, 1.91, -1.02), post(1.62, 2.41, -1.35)],
        0.14,
        14,
        0.13,
      );
      for (let j = 0; j < 3; j++) {
        const y = 0.97 + 0.14 * j,
          u = 1.41 + 0.015 * j;
        rod(post(u, y, -0.94), post(u, y + 0.069, -0.95), 0.25, j === 1 ? jade : gold, 12);
      }
    }
  }
  descent(shaft);

  // The lower crossing is a south-arrow warp. A cut in the foreground
  // ridge, a sunlit sill and two low jambs leave the landing visible.
  function entrance({ x, z }) {
    for (let i = 0; i < 7; i++) {
      const h = 0.022 + min(i, 3) * 0.069;
      const c = mix(0xffc675, 0x4d2e40, smooth(i, 1, 6));
      course(x, z + 0.418 + i * 0.311, 0.628 - i * 0.017, 0.171, [
        [-0.128, 0, dusk],
        [h - 0.036, 0, bronze],
        [h - 0.005, -0.018, mix(ivory, c, i / 7)],
        [h, -0.035, c],
      ]);
    }
    for (const s of sides) {
      const X = x + s * 0.862;
      const h = 0.39 + (s === 1 ? 0.07 : 0);
      slab(X, -0.08, z + 0.87, 0.329, 0.45, h + 0.08, 0xad5950, 0.23);
      slab(X + s * 0.31, -0.11, z + 1.69, 0.53, 0.61, 0.85, 0x884046, 0.43, true);
      course(X, z + 0.87, 0.228, 0.26, [
        [0.206, 0, wine],
        [h, 0.012, bronze],
        [h + 0.047, -0.038, ivory],
      ]);
      rib(
        [
          v3(X, h, z + 0.87),
          v3(X + s * 0.073, h + 0.28, z + 1.03),
          v3(X + s * 0.041, h + 0.44, z + 1.31),
          v3(X - s * 0.097, h + 0.52, z + 1.58),
        ],
        0.124,
        10,
      );
      for (let j = 0; j < 2; j++) {
        const d = z + 0.133 - j * 0.211;
        const p = points.length / 3;
        vertex(x, 0.012, d - 0.036, umber);
        vertex(x + s * 0.388, 0.012, d - 0.216, bronze);
        vertex(x + s * 0.388, 0.012, d - 0.086, bronze);
        vertex(x, 0.012, d + 0.119, umber);
        if (s < 0) quad(p, p + 1, p + 2, p + 3);
        else quad(p + 3, p + 2, p + 1, p);
        const b = points.length / 3;
        vertex(x, 0.019, d, ivory);
        vertex(x + s * 0.34, 0.019, d - 0.17, gold);
        vertex(x + s * 0.34, 0.019, d - 0.102, gold);
        vertex(x, 0.019, d + 0.086, ivory);
        if (s < 0) quad(b, b + 1, b + 2, b + 3);
        else quad(b + 3, b + 2, b + 1, b);
      }
    }
  }
  entrance(mouth);
  for (const s of sides) {
    slab(11 + s * 2, -0.23, 19.94, 1.62, 1.36, 1.39, basalt, s * 0.42, true);
    slab(11 + s * 0.98, -0.31, 20.97, 1.22, 1.43, 1.39, dusk, s * 0.13, true);
  }

  // A prism has its own plane normals and a light band under the cut
  // termination. The small secondaries fan away from the parent point.
  const seaGlass = [0x0e4857, 0x0bb691, 0x62ffbf, 0xd7fff2, 0x20ffcb];
  const amber = [0x9b3334, 0xf16a1a, 0xffce43, 0xfff3aa, 0xff8017];
  function prism(x, y, z, h, r, dx, dz, [root, mid, tip, fire]) {
    const a = range(0, tau),
      peak = v3(x + dx, h + y, z + dz);
    function station(i, t, w) {
      const b = a + (i * PI) / 3;
      return v3(x + dx * t + r * w * cos(b), y + h * t, z + dz * t + r * w * sin(b));
    }
    for (let i = 0; i < 6; i++) {
      const k = range(0.71, 1.34);
      const b = points.length / 3;
      for (const j of [i, i + 1]) {
        const t = 0.71 + 0.05 * sin((j * PI) / 3);
        put(station(j, 0, 0.79), root, 0.63);
        put(station(j, 0.22, 0.99), mid, k * 0.59);
        put(station(j, t, 1), j === i ? mid : tip, k);
        put(station(j, 0.78, 1), tip, k * 1.23);
      }
      for (let j = 0; j < 3; j++) quad(b + j, b + j + 1, b + j + 5, b + j + 4);
      const p = put(station(i, 0.78, 1), i % 3 === 0 ? fire : tip, k);
      put(peak, fire, 1.45);
      put(station(i + 1, 0.78, 1), mid, k * 1.3);
      indices.push(p, p + 1, p + 2);
    }
  }
  function bloom(x, y, z, s, hue) {
    const n = s > 0.65 ? 9 : 6;
    lamp(x, y + 0.42 * s, z, 0.35 + 0.6 * s, hue[4], 0.18 + 0.123 * s);
    for (let i = 0; i < n; i++) {
      const a = i * 2.4,
        t = i / n,
        d = t * s * 0.34;
      const r = range(0.097, 0.161) * (1 - t * 0.5) * s;
      const h = (i ? range(0.66, 1.03) : 1.13) * (1 - 0.77 * t) * s;
      const u = x + d * cos(a),
        v = z + d * sin(a);
      const dx = s * (0.12 + 0.28 * t) * cos(a),
        dz = s * (0.12 + 0.28 * t) * sin(a);
      const rise = min(h, headroom(u + dx, v + dz) - y + 0.08 * s);
      if (rise > 0) prism(u, y - 0.12 * s, v, rise, r, dx, dz, hue);
    }
  }
  // Mineral colour follows the route. Cool growth is sparse at the
  // south sill, then gathers in much larger fans around the descent.
  const pockets = [
    [7.22, 0.57, 17.98, 0.54, amber],
    [14.82, 0.53, 18.03, 0.46, amber],
    [10.07, 0.31, 17.97, 0.29, amber],
    [11.98, 0.27, 18.04, 0.32, amber],
    [16.79, 1.08, 12.94, 0.75, amber],
    [17.44, 0.08, 14.64, 0.47, amber],
    [14.9, 0.06, 13.67, 0.34, amber],
    [13.49, 1.54, 13.01, 0.77, amber],
    [12.97, 1.42, 13.34, 0.41, amber],
    [10.62, 0.02, 14.45, 0.29, seaGlass],
    [8.46, 1.08, 12.47, 0.77, seaGlass],
    [8.81, 1.19, 12.97, 0.41, seaGlass],
    [7.56, 0.04, 13.14, 0.4, seaGlass],
    [5.33, 0.25, 16.34, 0.46, amber],
    [4.5, 0.05, 14.43, 0.42, amber],
    [4.05, 1.61, 13.66, 0.78, amber],
    [4.15, 1.63, 9.71, 0.63, seaGlass],
    [4.44, 0.07, 9.16, 0.51, seaGlass],
    [5.21, 0.15, 6.37, 0.68, seaGlass],
    [6.37, 1.56, 4.95, 1.04, seaGlass],
    [6.86, 1.49, 5.11, 0.45, seaGlass],
    [8.69, 0.01, 8.82, 0.31, seaGlass],
    [8.98, 1.36, 10.02, 0.66, amber],
    [9.11, 0.06, 4.43, 0.49, seaGlass],
    [10.42, 2.04, 4.075, 0.91, seaGlass],
    [11.36, 0.05, 4.49, 0.42, seaGlass],
    [11.68, 1.55, 4.13, 0.72, seaGlass],
    [12.73, 0.08, 4.5, 0.42, seaGlass],
    [15.3, 0.08, 4.49, 0.52, seaGlass],
    [16.36, 0.06, 4.34, 0.72, seaGlass],
    [16.94, 1.54, 4.35, 1.07, seaGlass],
    [15.94, 1.62, 3.79, 0.64, seaGlass],
    [14.88, 0.34, 7.06, 0.35, seaGlass],
    [11.23, 1.16, 8.89, 0.57, seaGlass],
  ];
  for (const [x, y, z, r, c] of pockets) {
    if (y > 0.38) slab(x, -0.08, z, 0.48 * r, 0.46 * r, y + 0.14, 0x604358, jitter(0.5), true);
    bloom(x, y, z, r, c);
  }

  // Talus fans interrupt the silhouette of the parallel beds. Break
  // the broad crown up too, so ribs and jaw emerge out of the deposit.
  for (const [u, v, rx, rz, n] of [
    [9.45, 11.42, 1.58, 1.68, 19],
    [11.75, 12.31, 1.8, 1.29, 18],
    [14.48, 11.75, 2.4, 1.09, 19],
    [14.75, 9.28, 3.41, 1.35, 24],
    [17.36, 11.54, 1.19, 1.86, 18],
    [7.85, 4.21, 2.53, 0.96, 15],
    [12.68, 3.03, 2.8, 1.34, 21],
    [3.41, 11.07, 0.86, 3.36, 16],
    [7.89, 18.79, 1.63, 0.94, 11],
    [14.08, 18.78, 1.76, 0.92, 11],
  ]) {
    for (let i = 0; i < n; i++) {
      const a = i * 2.4,
        d = sqrt(random());
      const x = u + rx * cos(a) * d,
        z = v + rz * sin(a) * d;
      const r = min(-margin(x, z) * 0.77, range(0.21, 0.82));
      if (r < 0.13 || nearMouth(x, z)) continue;
      const k = z < 5 ? 1.75 : 1.12;
      const h = min(headroom(x, z), range(k, k + 0.69));
      const c = pick([basalt, 0x684156, 0x98474a, 0x914447, 0x633649]);
      slab(x, -0.13, z, r, r * range(0.53, 1.12), h + 0.11, c, jitter(0.8), true);
    }
  }

  // Tiny round-fronded colonies share the damp fissures with the quartz.
  // Each blade folds over a centre vein, from shaded blue to warm lime.
  function rosette(x, y, z, r) {
    const n = 8,
      turn = range(0, tau);
    const warm = random() < 0.36;
    for (let i = 0; i < n; i++) {
      const a = i * 2.4 + turn,
        t = i / n;
      const u = cos(a),
        v = sin(a),
        l = range(0.72, 1.23) * r;
      const h = (0.33 + 0.57 * t) * l,
        w = range(0.11, 0.235) * l,
        d = l * (1 - 0.74 * t);
      const mid = warm ? 0x98a13d : 0x238164,
        tip = warm ? 0xffda4b : 0x97de69;
      const p = points.length / 3;
      function leaf(f, b, g, c) {
        vertex(x + u * f * d - v * b * w, y + g * h, z + v * f * d + u * b * w, c);
      }
      leaf(0, 0, 0, 0x143640);
      leaf(0.48, -1, 0.66, mid);
      leaf(0.4, 0, 0.81, tip);
      leaf(0.48, 1, 0.66, mid);
      leaf(0.82, -0.61, 0.9, mid);
      leaf(0.82, 0.61, 0.9, tip);
      leaf(1, 0, 1, tip);
      indices.push(
        p,
        p + 2,
        p + 1,
        p,
        p + 3,
        p + 2,
        p + 1,
        p + 2,
        p + 4,
        p + 2,
        p + 3,
        p + 5,
        p + 2,
        p + 5,
        p + 6,
        p + 4,
        p + 2,
        p + 6,
      );
    }
  }
  for (const [x, y, z, s] of pockets) {
    for (let i = 0; i < 5; i++) {
      const a = range(0, tau),
        d = range(0.21, 0.59) * s;
      const u = x + d * cos(a),
        v = z + d * sin(a);
      if (nearShaft(u, v) || nearMouth(u, v) || margin(u, v) > 0.068) continue;
      const r = min(range(0.13, 0.29) * (0.66 + 0.53 * s), 0.146 - margin(u, v));
      slab(u, y - r * 0.65 - 0.046, v, r, r * 0.83, r * 0.81, pick([0x416143, 0x55643e, 0x325049]), a);
      if (random() < 0.68) rosette(u, y - 0.047, v, r * 1.28);
    }
  }
  for (let i = 0; i < count; i++) {
    const [x, z] = shore(i);
    if (nearMouth(x, z) || nearShaft(x, z)) continue;
    const slope = sineWash(0.91 * x, z);
    if (random() > 0.54 + 0.35 * slope) continue;
    const r = 0.071 + 0.295 * random() ** 1.56;
    const h = min(headroom(x, z), r * range(0.67, 1.79));
    const c = pick([0x783341, 0x965043, 0xa65943, 0x723648, 0x5a394a]);
    const w = min(r, 0.174);
    slab(x, -0.052, z, w, w * range(0.59, 1.07), h, c, jitter(PI));
    if (r > 0.19 && slope > 0.18 && random() < 0.66) rosette(x, h * 0.62, z, w * 0.88);
  }

  // Broken hairlines in the hardpan. Each crack has a narrow catchlight
  // on one side, and dies away before crossing the worn centre of the path.
  function fracture(x, z, a, n, w) {
    let prev;
    for (let i = 0; i <= n; i++) {
      if (nearMouth(x, z) || nearShaft(x, z) || footpath(x, z) < 0.4 || margin(x, z) < -0.06) return;
      const b = points.length / 3,
        r = max(0.0035, w * (1 - (0.92 * i) / n));
      for (const [l, c] of [
        [-1, 0x8c4841],
        [0.17, 0x713640],
        [0.9, 0xe49b60],
      ])
        vertex(x - sin(a) * l * r, 0.006, z + cos(a) * l * r, c);
      if (i) {
        quad(prev, prev + 1, b + 1, b);
        quad(prev + 1, prev + 2, b + 2, b + 1);
      }
      if (i === 2 && n > 4) fracture(x, z, a + pick(sides) * 1.1, 3, w * 0.71);
      prev = b;
      const d = range(0.09, 0.26);
      a += jitter(0.83);
      x += d * cos(a);
      z += d * sin(a);
    }
  }
  for (let i = 0; i < 58; i++) {
    const [x, z] = pick(cells);
    fracture(x + jitter(0.4), z + jitter(0.4), range(0, tau), floor(range(3, 8)), range(0.012, 0.033));
  }

  // Painted, flaked grit in short drifts along the two sides of the
  // path. The occasional larger chip breaks through as a bevelled stone.
  function flake(x, z, r, c, a) {
    const ratio = range(0.43, 0.89),
      shade = range(0.82, 1.06);
    const row = points.length / 3;
    for (let j = 0; j < 6; j++) {
      const u = range(0.73, 1.22) * r * cos((j * PI) / 3),
        v = r * ratio * sin((j * PI) / 3);
      const dx = u * cos(a) - v * sin(a),
        dz = v * cos(a) + u * sin(a);
      vertex(x + dx, 0.003 + jitter(0.001), z + dz, c, shade * (0.77 + (0.22 * dx) / r - (0.14 * dz) / r));
    }
    cap(row, vertex(x + 0.1 * r, 0.006 + 0.077 * r, z - 0.14 * r, c, shade * 1.19), 6);
  }
  const sandstones = [0xb6664b, 0xd68a59, 0xf2bf80, 0xc07652, 0xeaa86e];
  const gravel = [0x7c3f45, 0x8b4444, 0xb46346, 0xd5895c, 0x773943];
  for (let i = 0; i < 285; i++) {
    const [u, v] = pick(cells),
      x = u + jitter(0.48),
      z = v + jitter(0.48);
    const a = range(0, tau),
      d = footpath(x, z),
      deep = d < 0.5;
    if (deep && random() < 0.49) continue;
    const count = deep ? 4 : 8,
      scale = range(0.036, 0.154) * (deep ? 0.65 : 1);
    for (let j = 0; j < count; j++) {
      const w = jitter(0.45),
        h = jitter(0.24);
      const X = x + w * cos(a) - h * sin(a),
        Z = z + h * cos(a) + w * sin(a);
      const edge = margin(X, Z);
      if (edge < 0.024 || nearMouth(X, Z) || nearShaft(X, Z)) continue;
      const r = scale * (0.26 + random() ** 2),
        c = pick(edge < 0.45 ? gravel : sandstones);
      if (edge < 0.36 && r > 0.073) slab(X, -0.026, Z, r, r * 0.76, r * 0.55, c, a);
      else flake(X, Z, r, c, a + jitter(0.47));
    }
  }
  for (let i = 0; i < count; i++) {
    const [x, z] = shore(i);
    if (nearMouth(x, z) || nearShaft(x, z)) continue;
    for (let j = 0; j < 4; j++) {
      const u = x + jitter(0.43),
        v = z + jitter(0.43),
        edge = margin(u, v);
      if (edge < 0.02 || edge > 0.43 || nearShaft(u, v) || nearMouth(u, v)) continue;
      const r = 0.029 + 0.129 * random() ** 2;
      if (r > 0.08) slab(u, -0.032, v, r, r * 0.78, 0.03 + r * 0.57, pick(gravel), range(0, tau));
      else flake(u, v, r, pick(gravel), range(0, tau));
    }
  }

  // Estimate skylight across two scales of crevice in the static relief.
  // Taps use the height of nearby stone, so an overhanging rib shades its
  // own bed without a baked texture or a second layer of shadow geometry.
  const density = 12,
    padding = 8 * density;
  const stride = width * density + 2 * padding;
  const heights = new Float32Array(stride * (height * density + 2 * padding)).fill(-2);
  const sample = (x, z) => round(density * x + padding) + stride * round(density * z + padding);
  for (let i = 0; i < points.length; i += 3) {
    const k = sample(points[i], points[i + 2]);
    heights[k] = max(heights[k], points[i + 1]);
  }
  const taps = series(36, (i) => {
    const r = i < 12 ? 1.73 : 3.25 + i * 0.112,
      a = i * 2.39996;
    return [round(r * cos(a)) + stride * round(r * sin(a)), density / r, i < 12 ? 0.047 : 0.019];
  });
  for (let i = 0; i < points.length; i += 3) {
    const x = points[i],
      y = points[i + 1],
      z = points[i + 2],
      k = sample(x, z);
    let ao = 0;
    for (const [offset, scale, weight] of taps)
      ao += weight * smooth((heights[k + offset] - y) * scale, 0.16, 1.43);
    const shade = (1 - 0.84 * ao) * (1 - 0.79 * smooth(-margin(x, z), 1.65, 4));
    colors[i] *= shade;
    colors[i + 1] *= shade;
    colors[i + 2] *= 0.18 + 0.82 * shade;
  }

  // Add only a little bounced light in deep occlusion, and preserve the
  // dark lines between layers instead of bleaching whole chunks of wall.
  for (let i = 0; i < points.length; i += 3) {
    const x = points[i],
      y = points[i + 1],
      z = points[i + 2];
    for (const l of lamps) {
      const d = (sq(x - l.x) + sq(z - l.z) + sq(y - l.y)) * l.fall;
      if (d > 4.6) continue;
      const k = (0.42 + 0.58 * min(1, colors[i] * 2 + colors[i + 1] * 4)) * exp(-d);
      colors[i] += l.c.r * k;
      colors[i + 1] += l.c.g * k;
      colors[i + 2] += l.c.b * k;
    }
  }

  // Match the compiler's five-tile culling cells. Calculate normals on
  // the continuous relief first so chunk boundaries leave no shading seam.
  const relief = new T.BufferGeometry();
  relief.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  relief.setIndex(indices);
  relief.computeVertexNormals();
  const normals = relief.attributes.normal.array;
  // Iron staining collects on the underside of each bone. Raking
  // light across the brow fades to a cooler, buried tail.
  for (let i = fossilStart; i < fossilEnd; i += 3) {
    const x = points[i],
      z = points[i + 2];
    const rake = max(0, 0.68 * normals[i + 1] - 0.71 * normals[i] + 0.18 * normals[i + 2]);
    const beam = bell((x + 0.63 * z - 18.9) / 2.23);
    const patina = 0.59 + 0.37 * rake + 0.17 * sineWash(1.74 * x, 1.32 * z);
    colors[i] *= patina + 0.57 * beam * rake;
    colors[i + 1] *= 0.87 * patina + 0.69 * beam * rake + 0.09;
    colors[i + 2] *= 0.76 * patina + 0.72 * beam * rake + 0.27;
  }
  const bins = new Map(),
    material = new T.MeshLambertMaterial({
      vertexColors: true,
      side: T.DoubleSide,
    });
  function cell(a, b, c) {
    const mid = (points[a] + points[b] + points[c]) / 3;
    return min(4, max(0, floor((mid + 0.5) / 5)));
  }
  for (let i = 0; i < indices.length; i += 3) {
    const a = 3 * indices[i],
      b = 3 * indices[i + 1],
      c = 3 * indices[i + 2];
    const key = cell(a, b, c) + 5 * cell(a + 2, b + 2, c + 2);
    if (!bins.has(key)) bins.set(key, { ids: new Map(), p: [], n: [], c: [], faces: [] });
    const bin = bins.get(key);
    for (const j of [a, b, c]) {
      if (!bin.ids.has(j)) {
        bin.ids.set(j, bin.ids.size);
        bin.p.push(points[j], points[j + 1], points[j + 2]);
        bin.n.push(normals[j], normals[j + 1], normals[j + 2]);
        bin.c.push(colors[j], colors[j + 1], colors[j + 2]);
      }
      bin.faces.push(bin.ids.get(j));
    }
  }
  for (const { p, n, c, faces } of bins.values()) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    g.setAttribute("normal", new T.Float32BufferAttribute(n, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
    g.setIndex(faces);
    root.add(new T.Mesh(g, material));
  }
}
