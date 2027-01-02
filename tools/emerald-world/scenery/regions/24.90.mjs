// Magma Hideout, drill store. The field supplies Grunt10 (gfx 119) and
// ItemPPMax (gfx 59) independently, including both disappearance flags.
export const name = "Magma Hideout · 3F 2R";
export const indoor = true;
export const actors = { 1: 2 };

export default function drillStore({ T, root, map, random }) {
  const { abs, cos, sin, min, max, floor, round, hypot, exp, PI } = Math;
  const tau = 2 * PI,
    smooth = T.MathUtils.smoothstep;
  const range = (a, b) => a + (b - a) * random();
  const pick = (a) => a[floor(random() * a.length)];
  const clamp = (a) => max(0, min(a, 1));
  const ink = 0x211e32,
    shadow = 0x372739,
    iron = 0x464254,
    steel = 0x797f93;
  const nickel = 0xafb9c2,
    glint = 0xe4ede3,
    porcelain = 0xe5c996,
    linen = 0xffedbf;
  const oxblood = 0x762032,
    red = 0xc52c34,
    scarlet = 0xf45339,
    coral = 0xff8360;
  const bronze = 0x945239,
    brass = 0xe79644,
    gold = 0xffca61;
  const pigment = new Map();
  function color(c) {
    if (c.isColor) return c;
    if (!pigment.has(c)) pigment.set(c, new T.Color(c));
    return pigment.get(c);
  }
  const tint = (c, k) => color(c).clone().multiplyScalar(k);
  const mix = (a, b, t) => color(a).clone().lerp(color(b), clamp(t));
  const amber = tint(0xffa824, 1.95),
    hot = tint(0xffe085, 1.96),
    aqua = tint(0x70ffeb, 1.55);

  // Sections are wound clockwise on the map. Share the vertices along
  // each rolled edge, split at steps in the casting or a change of paint.
  const xyz = [],
    rgb = [],
    tris = [];
  function point(x, y, z, c, k = 1) {
    const p = color(c);
    rgb.push(k * p.r, k * p.g, k * p.b);
    return xyz.push(x, y, z) / 3 - 1;
  }
  function quad(a, b, c, d) {
    tris.push(a, b, d, b, c, d);
  }
  function join(a, b, n) {
    for (let i = 0; i < n; ++i) {
      const j = (i + 1) % n;
      quad(a + i, b + i, b + j, a + j);
    }
  }
  function cap(a, n, o, reverse = false) {
    for (let i = 0; i < n; ++i) {
      const j = (i + 1) % n;
      tris.push(a + (reverse ? j : i), o, a + (reverse ? i : j));
    }
  }
  // Turned profiles. Local height follows the shaft, including the
  // horizontal drill spindles and both ends of the heat exchanger.
  function turn(x, y, z, axis, profile, n = 12, bottom = false, top = true) {
    const put = (u, h, v, c, k) =>
      axis === "x"
        ? point(x + h, y - u, z + v, c, k)
        : axis === "z"
          ? point(x + u, y - v, z + h, c, k)
          : point(x + u, y + h, z + v, c, k);
    let last;
    for (const [h, r, c] of profile) {
      const ring = xyz.length / 3;
      for (let i = 0; i < n; i++) {
        const a = (tau * (i + 0.5)) / n;
        const gleam = axis === "y" ? cos(a + 0.48) : cos(a + (axis === "x" ? 2.61 : 1.02));
        const sheen = 0.83 + 0.17 * gleam + 0.43 * max(0, gleam) ** 14;
        put(r * cos(a), h, r * sin(a), c, sheen);
      }
      if (last !== undefined) join(last, ring, n);
      else if (bottom) cap(ring, n, put(0, h, 0, c, 1), true);
      last = ring;
    }
    const [h, , c] = profile.at(-1);
    if (top) cap(last, n, put(0, h, 0, c, 1));
  }
  function hub(x, y, z, r, h, c, n = 10) {
    turn(
      x,
      y,
      z,
      "y",
      [
        [0, r, tint(c, 0.56)],
        [h * 0.75, r, c],
        [h, r * 0.83, c],
      ],
      n,
    );
  }
  function rim(x, y, z, w, d, cut, c, k) {
    const a = xyz.length / 3,
      u = w / 2,
      v = d / 2,
      f = min(u * 0.88, v * 0.88, cut);
    for (const [dx, dz] of [
      [u, -v + f],
      [u, v - f],
      [u - f, v],
      [-u + f, v],
      [-u, v - f],
      [-u, -v + f],
      [-u + f, -v],
      [u - f, -v],
    ])
      point(x + dx, y, z + dz, c, k);
    return a;
  }
  function casing(x, y, z, w, h, d, c, cut = 0.09, bevel = 0.035) {
    // Tiny switches and grille vanes only need a crease at the lip.
    if (max(w, h, d) < 0.52 && min(w, h, d) < 0.08) {
      const base = xyz.length / 3;
      for (const t of [0, 1])
        for (const [a, b] of [
          [1, -1],
          [1, 1],
          [-1, 1],
          [-1, -1],
        ])
          point(x + a * w * (t ? 0.466 : 0.5), y + t * h, z + b * d * (t ? 0.466 : 0.5), c, t ? 1.15 : 0.62);
      join(base, base + 4, 4);
      quad(base + 4, base + 7, base + 6, base + 5);
      return;
    }
    const b = min(w * 0.18, d * 0.18, h * 0.36, bevel);
    let a = rim(x, y, z, w, d, cut, c, 0.46);
    if (h > 0.15) {
      const s = rim(x, y + h * 0.38, z, w, d, cut, c, 0.73);
      join(a, s, 8);
      a = s;
    }
    const m = rim(x, y + h - b, z, w, d, cut, c, 0.9);
    const t = rim(x, y + h, z, w - 2 * b, d - 2 * b, cut * 0.72, c, 1.23);
    join(a, m, 8);
    join(m, t, 8);
    cap(t, 8, point(x, y + h, z, c, 0.79));
  }
  function pipe(points, r, c, steps, n = 9) {
    const curve = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
    const { normals, binormals } = curve.computeFrenetFrames(steps, false);
    const v = new T.Vector3();
    for (let i = 0; i <= steps; i++) {
      const p = curve.getPointAt(i / steps),
        a = xyz.length / 3;
      for (let j = 0; j < n; j++) {
        const q = (tau * j) / n;
        v.copy(p)
          .addScaledVector(normals[i], r * cos(q))
          .addScaledVector(binormals[i], -r * sin(q));
        const high = (v.y - p.y) / r;
        point(v.x, v.y, v.z, c, 0.82 + 0.32 * high + 0.41 * max(0, high) ** 8);
      }
      if (i) join(a - n, a, n);
    }
  }
  function collar(x, y, z, axis, r, c = brass) {
    turn(
      x,
      y,
      z,
      axis,
      [
        [-0.42 * r, 1.11 * r, iron],
        [-0.29 * r, 1.26 * r, c],
        [0.18 * r, 1.26 * r, c],
        [0.28 * r, 1.21 * r, porcelain],
        [0.36 * r, r, bronze],
      ],
      10,
      true,
      false,
    );
  }
  function warning(x, y, z, w) {
    casing(x, y, z, w, 0.024, 0.172, iron, 0.034, 0.011);
    for (let i = -2; i <= 2; i++) {
      const a = xyz.length / 3;
      for (const [u, v] of [
        [-0.075, -0.066],
        [-0.146, 0.066],
        [-0.054, 0.066],
        [0.017, -0.066],
      ])
        point(x + w * (u + 0.175 * i + 0.064), y + 0.029, z + v, gold);
      quad(a, a + 1, a + 2, a + 3);
    }
  }

  // The tunnel mouth is a south-arrow warp. 32d and 313 are detached
  // patches on the roof, outside the continuous walkable floor.
  const exit = map.warps[0];
  function open(x, z) {
    const a = round(x),
      b = round(z);
    return (
      a >= 0 &&
      b >= 0 &&
      a < map.width &&
      b < map.height &&
      !map.solid(a, b) &&
      map.tile(a, b) !== 0x32d &&
      map.tile(a, b) !== 0x313
    );
  }
  const rectangles = [];
  function bank(x, z, w, d) {
    rectangles.push([x, z, w / 2, d / 2]);
  }
  bank(13, 7, 7, 3);
  bank(13.5, 10, 6, 3);
  bank(4.5, 7, 4, 3);
  bank(3.5, 9.5, 2, 2);
  bank(5.5, 10.5, 2, 2);
  bank(12.5, 1.5, 12, 2);
  bank(8.5, 3.5, 4, 2);
  bank(17.5, 3.5, 2, 2);
  bank(20.5, 6, 2, 7);
  function clearance(x, z) {
    let d = 2.1;
    for (const [u, v, w, h] of rectangles) d = min(d, hypot(max(0, abs(x - u) - w), max(0, abs(z - v) - h)));
    return d;
  }
  function segment(x, z, a, b, u, v) {
    const dx = u - a,
      dz = v - b;
    const t = clamp(((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz));
    return hypot(x - a - t * dx, z - b - t * dz);
  }
  const aisle = [
    [12, 16],
    [12, 13.3],
    [8.35, 12.62],
    [8.16, 10.6],
    [8.58, 5.1],
    [11.44, 4.52],
    [15.45, 4.26],
    [17.99, 5.38],
    [18.08, 9.54],
    [16.45, 11.96],
    [14.72, 12.92],
    [12, 13.3],
  ];
  // Pumice dust worn to peach along the inside circuit. Blue-black
  // occlusion pools underneath the skids; flecks echo the ROM's 310/311.
  function dust(x, z) {
    let d = min(segment(x, z, 8.32, 9.12, 5.16, 9.01), segment(x, z, 8.35, 12.62, 3.7, 11.85));
    for (let i = 1; i < aisle.length; i++) d = min(d, segment(x, z, ...aisle[i - 1], ...aisle[i]));
    const wash =
      0.47 * sin(1.8 * x + z * 2.4) + 0.31 * cos(3.91 * z - x * 0.74) + 0.22 * sin(4.3 * x - z * 4.4);
    const streak = sin(z * 11 + 2.53 * x + wash * 3) * cos(8.17 * x + z);
    const wear = 1 - smooth(d + 0.21 * wash, 0.06, 1.47);
    const c = mix(
      0x984e40,
      0xf0ad79,
      0.26 + 0.51 * wear + 0.24 * wash + 0.081 * streak + range(-0.055, 0.055),
    );
    const edge = clearance(x, z);
    return c.lerp(color(0x422035), 0.73 * exp(-max(0, edge - 0.02) * 3.65));
  }
  // One continuous colour field, with a little horizontal jitter to break
  // up interpolation. Keep the surface at boot height even under the props.
  const floorNodes = new Map();
  function floorPoint(i, j) {
    const key = i + j * 128;
    if (!floorNodes.has(key)) {
      const x = (i + (i % 4 ? range(-0.32, 0.32) : 0)) * 0.25 - 0.5;
      const z = (j + (j % 4 ? range(-0.32, 0.32) : 0)) * 0.25 - 0.5;
      floorNodes.set(key, point(x, -0.006, z, dust(x, z)));
    }
    return floorNodes.get(key);
  }
  for (let z = 1; z <= exit.z; z++)
    for (let x = 2; x <= 21; x++) {
      if (!open(x, z) && clearance(x, z) > 0.01) continue;
      for (let j = 4 * z; j < 4 * z + 4; j++)
        for (let i = 4 * x; i < 4 * x + 4; i++)
          quad(floorPoint(i, j), floorPoint(i, j + 1), floorPoint(i + 1, j + 1), floorPoint(i + 1, j));
    }
  function chip(x, y, z, r, h, d, c) {
    const a = range(0, tau),
      n = 6,
      base = xyz.length / 3;
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < n; i++) {
        const f = a + (i * tau) / n,
          k = range(0.83, 1.14) * (j ? 0.72 : 1);
        const u = k * r * cos(f),
          v = k * d * sin(f);
        point(x + u + 0.25 * v, y + (j ? 0.76 * h : 0), z + v, c, j ? 1 : 0.43);
      }
    join(base, base + n, n);
    cap(base + n, n, point(x + 0.08 * r, y + h, z, c, 1.19));
  }
  for (let i = 0; i < 440; i++) {
    const x = range(2.6, 19.4),
      z = range(2.6, 15.46);
    if (!open(x, z) || (z > 14.5 && abs(x - exit.x) < 1)) continue;
    const edge = clearance(x, z);
    const r = range(0.035, 0.126) * (edge < 0.4 ? 1.25 : 0.81);
    const c = pick([0xbb7053, 0xf3bc81, 0x975348, 0xda8b5d, 0xeead73]);
    for (let j = 0; j < 3; j++) {
      const u = x + range(-0.19, 0.19),
        v = z + range(-0.12, 0.12),
        s = r / (1 + j * 0.54);
      if (open(u, v)) chip(u, -0.017, v, s, 0.02 + s * 0.16, s * range(0.39, 0.85), c);
    }
  }
  for (let z = 0; z < map.height; z++)
    for (let x = 0; x < map.width; x++) {
      if (![0x310, 0x311].includes(map.tile(x, z))) continue;
      chip(x, -0.013, z, 0.125, 0.039, 0.073, porcelain);
      chip(x + 0.15, -0.011, z + 0.09, 0.061, 0.028, 0.041, linen);
      chip(x - 0.13, -0.014, z - 0.02, 0.042, 0.024, 0.046, brass);
    }

  // Inner edge of the excavated shelf, clockwise from the stair. At
  // corners the buttresses fill the return between adjoining ledges.
  const lip = [
    [11.4, 15.57, 0.28],
    [7.48, 15.55, 0.36],
    [7.44, 14.53, 0.39],
    [6.51, 14.52, 0.46],
    [6.43, 13.55, 0.45],
    [4.5, 13.53, 0.4],
    [4.44, 12.57, 0.36],
    [2.44, 12.5, 0.58],
    [2.47, 10.15, 1.85],
    [2.44, 7.95, 2.41],
    [2.5, 5.44, 2.26],
    [6.47, 5.46, 2.92],
    [6.46, 0.43, 2.62],
    [9.48, 0.45, 3.14],
    [13.75, 0.4, 2.38],
    [18.56, 0.46, 2.95],
    [18.57, 3.49, 1.82],
    [19.51, 3.46, 1.65],
    [19.59, 2.49, 1.82],
    [21.55, 2.46, 2.15],
    [21.51, 6.83, 2.34],
    [21.49, 9.51, 0.79],
    [19.5, 9.55, 0.59],
    [19.47, 10.5, 0.58],
    [18.54, 10.58, 0.52],
    [18.45, 11.52, 0.48],
    [17.51, 11.62, 0.48],
    [17.46, 12.56, 0.44],
    [16.53, 12.58, 0.42],
    [16.48, 13.5, 0.37],
    [15.55, 13.56, 0.39],
    [15.52, 14.5, 0.41],
    [14.53, 14.56, 0.39],
    [14.48, 15.51, 0.35],
    [12.6, 15.56, 0.25],
  ];
  const plum = 0x502636,
    basalt = 0x332437,
    rust = 0x994135;
  function portal(x, z) {
    return abs(x - exit.x) < 0.77 && z > exit.z + 0.29;
  }
  function distance(x, z) {
    let d = 9;
    for (let i = 1; i < lip.length; i++) {
      const [a, b] = lip[i - 1],
        [u, v] = lip[i];
      d = min(d, segment(x, z, a, b, u, v));
    }
    return d;
  }
  // A broken shell of slag over a continuous, hotter melt. Most fractures
  // have frozen over; only those near the three feeders shine through.
  const seams = [
    [
      [-0.9, 7],
      [1.11, 8.9],
      [0.48, 11.7],
      [2.11, 13.84],
      [4.41, 14.33],
      [6.41, 16.1],
      [9.32, 16.43],
      [10.85, 17.71],
    ],
    [
      [13.04, 18.48],
      [14.08, 16.61],
      [16.47, 15.26],
      [17.32, 13.74],
      [19.88, 12.04],
      [21.34, 10.53],
      [23.15, 10.19],
      [24.32, 7.87],
    ],
    [
      [1.28, 5.49],
      [3.15, 4.49],
      [5.17, 3.82],
      [5.32, 1.16],
      [6.67, -0.93],
      [11.31, -1.35],
      [15.92, -0.55],
      [18.81, -1.48],
      [20.25, 1.31],
      [22.98, 2.63],
      [23.32, 6.01],
    ],
  ];
  function heat(x, z) {
    let d = 4;
    for (const s of seams) for (let i = 1; i < s.length; i++) d = min(d, segment(x, z, ...s[i - 1], ...s[i]));
    return 1 - smooth(d + 0.18 * sin(4 * z - 1.7 * x) + 0.11 * sin(5.9 * x + z), 0.01, 1.19);
  }
  for (const id of floorNodes.values()) {
    const i = 3 * id,
      x = xyz[i],
      z = xyz[i + 2],
      d = distance(x, z);
    const occlusion = 0.71 * exp(-4.3 * d),
      bounce = 0.109 * heat(x, z) * exp(-1.5 * d);
    rgb[i] = rgb[i] * (1 - occlusion) + bounce;
    rgb[i + 1] = rgb[i + 1] * (1 - occlusion) + 0.12 * bounce;
    rgb[i + 2] *= 1 - 0.67 * occlusion;
  }
  const seeds = [],
    cracks = [];
  for (let z = -4; z < 21; z += 0.93)
    for (let x = -4; x < 28; x += 1.21) seeds.push([x + range(-0.57, 0.57), z + range(-0.43, 0.43)]);
  for (let i = 0; i < 150; i++) {
    const s = pick(seams),
      [x, z] = pick(s);
    seeds.push([x + range(-1.28, 1.28), z + range(-1.16, 1.16)]);
  }
  for (const seed of seeds) {
    const [x, z] = seed,
      d = distance(x, z);
    if (d > range(3.34, 4.32) || open(x, z) || clearance(x, z) < 0.05 || portal(x, z)) continue;
    let cell = [
      [-2, -2],
      [2, -2],
      [2, 2],
      [-2, 2],
    ];
    // Intersect the half planes of the near neighbours. The same edge
    // becomes the inner wall of a fissure on each of its two sides.
    function clip(u, v, m) {
      if (!cell.length) return;
      const out = [];
      let [a, b] = cell.at(-1),
        q = a * u + b * v - m;
      for (const [i, j] of cell) {
        const w = i * u + j * v - m;
        if (q < 0 !== w < 0) out.push([a + ((i - a) * q) / (q - w), b + ((j - b) * q) / (q - w)]);
        if (w < 0) out.push([i, j]);
        a = i;
        b = j;
        q = w;
      }
      cell = out;
    }
    for (const other of seeds) {
      if (other === seed) continue;
      const u = other[0] - x,
        v = other[1] - z,
        m = (u * u + v * v) * 0.5;
      if (m <= 3.5) clip(u, v, m);
    }
    // Shear off any corner which would project over an inside turn of
    // the aisle. Preserve a continuous shaft for the descending steps.
    for (let b = round(z) - 2; b <= round(z) + 2; b++)
      for (let a = round(x) - 2; a <= round(x) + 2; a++) {
        if (!open(a, b)) continue;
        const u = a - x,
          v = b - z;
        if (abs(u) > abs(v)) clip(Math.sign(u), 0, abs(u) - 0.5);
        else clip(0, Math.sign(v), abs(v) - 0.5);
      }
    if (z >= exit.z + 0.29) clip(Math.sign(exit.x - x), 0, abs(exit.x - x) - 0.63);
    cell = cell.filter(
      ([u, v], i, p) => hypot(u - p[(i + 1) % p.length][0], v - p[(i + 1) % p.length][1]) > 0.018,
    );
    if (cell.length < 3) continue;
    const heatHere = heat(x, z),
      edge = smooth(d, 1.6, 4);
    const h = range(0.096, 0.347) - 0.17 * edge - 0.055 * heatHere;
    const top = mix(pick([0x552a3a, 0x784044, 0x493041, 0x6b3240]), ink, edge * 0.86);
    const lean = range(-0.18, 0.23);
    const corners = cell.map(([u, v]) => {
      const f = heat(x + u, z + v),
        t = f * (1 - edge);
      const rise = max(h + lean * u + 0.052 * v, 0.018 - 0.11 * edge);
      const glow = mix(tint(0xff4205, 1.94), hot, f * f);
      return { u, v, t, rise, glow };
    });
    let last;
    for (let j = 0; j < 6; j++) {
      const row = xyz.length / 3;
      for (const { u, v, t, rise, glow } of corners) {
        const k = [1.014, 1, 0.96 - 0.103 * t, 0.91 - 0.128 * t, 0.86 - 0.124 * t, 0.702 - 0.101 * t][j];
        const y = [-0.43, -0.119 - 0.16 * edge, -0.079 - 0.152 * edge, rise - 0.088, rise - 0.046, rise][j];
        const c =
          j === 0
            ? ink
            : j === 1
              ? mix(ink, glow, t)
              : j === 2
                ? mix(basalt, tint(0xff5709, 2.1), t)
                : j === 3
                  ? mix(basalt, 0xef4519, t * 0.81)
                  : j === 4
                    ? mix(basalt, 0xd63d25, t * 0.52)
                    : mix(top, 0xe86635, t * 0.22);
        point(x + k * u, y, z + k * v, c);
      }
      if (last !== undefined) join(last, row, cell.length);
      last = row;
    }
    cap(last, cell.length, point(x, h + 0.023, z, top));
    for (let i = 0; i < corners.length; i++) {
      const a = corners[i],
        b = corners[(i + 1) % corners.length];
      if (a.t + b.t > 1 && a.u < b.u && hypot(a.u - b.u, a.v - b.v) > 0.22 && d > 0.58)
        cracks.push([x + a.u, z + a.v, x + b.u, z + b.v]);
    }
  }
  // The bed is below the undercut. Stop it under the stairs. It also
  // closes the small gaps where large talus stones interrupt a seam.
  const bed = new Map();
  function bedPoint(x, z) {
    const key = x + z * 50;
    if (!bed.has(key)) bed.set(key, point(x, -0.184, z, mix(ink, amber, heat(x, z))));
    return bed.get(key);
  }
  for (let z = -2; z < 19; z++)
    for (let x = -2; x < 25; x++) {
      const d = distance(x + 0.5, z + 0.5);
      if (d < 2.95 && !portal(x + 0.5, z + 0.5) && !open(x + 0.5, z + 0.5))
        quad(bedPoint(x, z), bedPoint(x, z + 1), bedPoint(x + 1, z + 1), bedPoint(x + 1, z));
    }

  // Chilled basalt: different shears on the top and bottom facets, a
  // thin orange reflected edge, then a cool cap of accumulated ash.
  function outcrop(x, z, r, h, depth, angle, shade) {
    const n = 6 + floor(random() * 3),
      foot = -0.24;
    const skew = range(-0.17, 0.2),
      tilt = range(-0.18, 0.17);
    const profile = Array.from({ length: n }, (_, i) => {
      const a = (tau * i) / n + range(-0.14, 0.14);
      const w = range(0.81, 1.18),
        u = w * r * cos(a),
        v = w * depth * sin(a);
      const slope = min(1, (2.2 * r) / h);
      return [
        u * cos(angle) - v * sin(angle),
        u * sin(angle) + v * cos(angle),
        1 + slope * (range(-0.13, 0.08) + tilt * cos(a)),
      ];
    });
    const f = heat(x, z),
      c = mix(shade, 0xea5027, 0.19 * f);
    const rind = mix(c, 0x9b7888, 0.12 + 0.11 * cos(x * 1.7 + z));
    const lipLight = mix(rind, 0xff883d, 0.32 * f);
    let last;
    for (const [k, l, paint] of [
      [0.93, 0, basalt],
      [1.06, 0.29, mix(plum, 0xec4624, 0.36 * f)],
      [0.97, 0.73, c],
      [0.81, 0.93, lipLight],
      [0.69, 1, rind],
    ]) {
      const row = xyz.length / 3;
      for (const [u, v, w] of profile)
        point(x + u * k + l * r * skew, foot + (h - foot) * l * w, z + v * k, paint, 0.9 + (0.19 * u) / r);
      if (last !== undefined) join(last, row, n);
      last = row;
    }
    cap(last, n, point(x + skew * r, h + 0.025, z, shade, 1.16));
  }
  const wall = [];
  for (let i = 1; i < lip.length; i++) {
    const [x, z, h] = lip[i - 1],
      [u, v, g] = lip[i],
      l = hypot(u - x, v - z);
    const steps = Math.ceil(l * 3.9),
      nx = (v - z) / l,
      nz = (x - u) / l;
    for (let j = 0; j < steps; j++) {
      const f = j / steps;
      wall.push([x + (u - x) * f, z + (v - z) * f, h + (g - h) * f, nx, nz]);
      if (j % 3 !== 1 && steps > 2) continue;
      const center = (j + 0.5) / steps;
      const a = x + (u - x) * center + nx * 0.5,
        b = z + (v - z) * center + nz * 0.5;
      if (portal(a, b)) continue;
      const high = h + (g - h) * f;
      const side = min(range(0.44, 0.79), 0.78 * (0.13 + l * min(center, 1 - center)));
      outcrop(
        a,
        b,
        side,
        high * range(0.68, 1.17),
        range(0.36, 0.49),
        Math.atan2(nx, -nz),
        pick([plum, rust, 0x7f3942, 0x713441]),
      );
    }
  }
  wall.push([...lip.at(-1), 0, 1]);
  let prev;
  for (const [x, z, h, nx, nz] of wall) {
    const start = xyz.length / 3,
      w = range(-0.08, 0.038),
      r = h * range(0.84, 1.11);
    for (const [s, t, c] of [
      [-0.09, -0.26, ink],
      [-0.12, 0.04, plum],
      [-0.075, 0.17, rust],
      [0.065, 0.35, 0x743139],
      [0.017, 0.39, plum],
      [0.06, 0.67, 0xa34b37],
      [0.12, 0.79, 0xbb593a],
      [0.25, 0.83, rust],
      [0.19, 0.85, plum],
      [0.26, 1, 0x9c4a42],
      [0.49, 1.02, 0x72303b],
      [0.78, -0.23, ink],
    ]) {
      point(x + (s + w) * nx, t < 0 ? t : r * t, z + (s + w) * nz, c, range(0.84, 1.12));
    }
    if (prev !== undefined)
      for (let j = 0; j < 11; j++) quad(prev + j, start + j, start + j + 1, prev + j + 1);
    prev = start;
    if (random() < 0.54 && !portal(x, z)) {
      const f = range(-0.076, 0.044);
      chip(
        x - f * nx,
        -0.04,
        z - f * nz,
        range(0.074, 0.179),
        range(0.09, 0.18),
        range(0.06, 0.14),
        pick([rust, plum, bronze]),
      );
    }
  }
  // Turn the sand under the rocks. This fills the narrow reveals at
  // the inside corners without extending a level path into the slag.
  for (let i = 1; i < wall.length; i++) {
    const a = xyz.length / 3;
    for (const [x, z, , nx, nz] of [wall[i - 1], wall[i]]) {
      point(x - 0.29 * nx, -0.026, z - 0.29 * nz, plum);
      point(x + 0.29 * nx, -0.095, z + 0.29 * nz, basalt);
    }
    quad(a, a + 2, a + 3, a + 1);
  }
  for (const [x, z, s, h] of [
    [0.7, 7, 1, 2],
    [4.77, 3.4, 1.1, 3.5],
    [7, -1, 1.4, 3.7],
    [12, -1.23, 1, 3.1],
    [17.6, -1, 1.26, 3.82],
    [20.15, 0.57, 0.84, 2.62],
    [23.5, 5.7, 1.18, 2.52],
    [22.7, 10.9, 0.95, 1.04],
    [19.4, 14, 0.91, 1.09],
    [16.83, 16.68, 1, 0.74],
    [5, 16, 0.81, 0.96],
    [1.1, 12.87, 0.92, 1.35],
  ]) {
    for (let i = -2; i <= 2; i++) {
      const r = s * range(0.38, 0.74);
      outcrop(
        x + i * s * 0.52,
        z + range(-0.59, 0.49),
        r,
        h * (1 - abs(i) * 0.26) * range(0.84, 1.17),
        r * 0.92,
        range(0, PI),
        pick([basalt, 0x66313c, 0x46283c, 0x683840]),
      );
    }
  }
  // Stringers of still-liquid glass, with small black rafts of slag.
  // Keep them down in the cracks, below the lip of the floor.
  for (const [a, b, u, v] of cracks) {
    const x = (a + u) / 2,
      z = (b + v) / 2;
    if (portal(x, z) || distance(x, z) < 0.37 || open(x, z)) continue;
    const w = range(0.012, 0.037),
      t = range(0, tau),
      len = hypot(u - a, v - b);
    const dx = (v - b) / len,
      dz = (a - u) / len;
    const count = 4 + floor(len * 7);
    for (let i = 0; i <= count; i++) {
      const k = i / count,
        wave = sin(k * PI),
        off = sin(t + 7 * k) * w * 0.6;
      const h = -0.091 + wave * (0.116 + 0.021 * sin(t + 13 * k));
      const row = xyz.length / 3;
      for (let j = -1; j <= 1; j++) {
        const f = off + w * (0.13 + wave) * j;
        point(a + k * (u - a) + dx * f, h - abs(j) * 0.038, b + k * (v - b) + dz * f, j ? amber : hot);
      }
      if (i) for (let j = 0; j < 2; j++) quad(row - 3 + j, row + j, row + j + 1, row - 2 + j);
    }
    if (random() < 0.49)
      chip(x, -0.095, z, range(0.066, 0.165), range(0.112, 0.21), range(0.043, 0.122), basalt);
  }
  // Splintered sills along the low cut. A few higher shoulders break
  // the regular steps in the excavation, leaving the exit lights clear.
  for (const [x, z, s] of [
    [2.37, 11.96, 0.78],
    [3.89, 12.86, 0.64],
    [5.44, 13.84, 0.88],
    [7.04, 14.94, 0.67],
    [8.58, 15.85, 0.72],
    [10.41, 15.92, 0.56],
    [13.58, 15.94, 0.67],
    [15.17, 14.82, 0.78],
    [16.07, 13.83, 0.61],
    [17.18, 12.8, 0.57],
    [18.89, 11.03, 0.79],
  ]) {
    for (let i = 0; i < 6; i++) {
      const u = x + range(-0.46, 0.46) * s,
        v = z + range(-0.12, 0.29) * s;
      const r = min(distance(u, v) * 0.62, range(0.14, 0.36) * s);
      if (r < 0.084 || open(u, v)) continue;
      outcrop(
        u,
        v,
        r,
        range(0.32, 0.78) * s,
        r * range(0.54, 0.94),
        range(-0.5, 0.5),
        pick([0x8c4241, 0x643344, 0x5e343e, 0x9b4634]),
      );
    }
  }

  // Both types of machine ride the same split carriage. The two drilled
  // sockets are visible on the tread even where the auger has been removed.
  function carriage(x, z) {
    casing(x, 0.012, z, 1.78, 0.22, 1.43, ink, 0.21);
    for (const s of [-1, 1]) {
      const u = x + s * 0.662;
      casing(u, -0.02, z, 0.532, 0.33, 1.8, iron, 0.13);
      casing(u, 0.28, z - 0.04, 0.49, 0.15, 1.65, steel, 0.1);
      casing(u, 0.41, z - 0.12, 0.446, 0.186, 1.35, red, 0.13, 0.062);
      casing(u, 0.578, z - 0.135, 0.214, 0.036, 0.72, oxblood, 0.063);
      for (let i = 0; i < 4; i++) casing(u, 0.603, z - 0.36 + i * 0.152, 0.18, 0.021, 0.058, iron, 0.018);
      casing(u, 0.422, z + 0.61, 0.366, 0.031, 0.105, iron, 0.034);
      casing(u, 0.447, z + 0.614, 0.239, 0.027, 0.073, amber, 0.022);
      for (const v of [-0.75, 0.722]) hub(u, 0.418, z + v, 0.068, 0.039, nickel, 6);
      casing(u, 0.126, z + 0.894, 0.295, 0.061, 0.043, shadow, 0.02);
    }
  }
  function drill(x, z) {
    carriage(x, z);
    const spindle = xyz.length;
    // Barrel, clutched collar, and cast cheek plates.
    turn(
      x,
      0.72,
      z,
      "z",
      [
        [-0.84, 0.32, steel],
        [-0.72, 0.458, nickel],
        [-0.47, 0.46, glint],
        [-0.42, 0.473, red],
        [-0.17, 0.471, red],
        [-0.12, 0.452, nickel],
        [0.034, 0.43, nickel],
        [0.114, 0.381, iron],
        [0.166, 0.305, ink],
      ],
      16,
      true,
    );
    turn(
      x,
      0.72,
      z,
      "z",
      [
        [0.129, 0.295, bronze],
        [0.175, 0.324, brass],
        [0.219, 0.326, gold],
        [0.257, 0.277, iron],
      ],
      14,
    );
    casing(x, 1.113, z - 0.407, 0.415, 0.075, 0.617, steel, 0.112);
    casing(x, 1.18, z - 0.407, 0.32, 0.028, 0.52, ink, 0.09);
    for (let i = 0; i < 4; i++) casing(x, 1.201, z - 0.575 + 0.117 * i, 0.264, 0.026, 0.051, nickel, 0.018);
    // Two continuous, tapering helical lands with a dark flute between
    // each pair. The tips stop short of the next walkable row.
    const n = 12,
      shaft = xyz.length / 3;
    for (let i = 0; i <= 25; i++) {
      const f = i / 25,
        r = 0.278 * (1 - f * 0.926);
      for (let j = 0; j < n; j++) {
        const a = tau * (j / n + f * 1.55),
          k = j % 6;
        const R = r * [0.77, 0.74, 1, 1.1, 1.068, 0.9][k];
        point(
          x + R * cos(a),
          0.72 - R * sin(a),
          z + 0.234 + 0.716 * f,
          [iron, steel, nickel, glint, nickel, steel][k],
        );
      }
      if (i) join(shaft + (i - 1) * n, shaft + i * n, n);
    }
    cap(shaft + 25 * n, n, point(x, 0.72, z + 0.977, glint));
    for (const s of [-1, 1]) {
      pipe(
        [
          [x + s * 0.641, 0.485, z + 0.258],
          [x + s * 0.551, 0.685, z + 0.282],
          [x + s * 0.437, 0.764, z + 0.154],
          [x + s * 0.348, 0.758, z - 0.084],
        ],
        0.046,
        brass,
        7,
        6,
      );
    }
    // The chuck on the staggered carriage is parked low and forward.
    // Its tip stays within the skid and the rear clears the pickup.
    if (x === 5.5 && z === 10.5) {
      for (let i = spindle; i < xyz.length; i += 3) {
        xyz[i + 1] *= 0.824;
        xyz[i + 2] = z + 0.977 + (xyz[i + 2] - z - 0.977) * 0.825;
      }
    }
  }
  function impeller(x, y, z, r, phase) {
    turn(
      x,
      y,
      z,
      "y",
      [
        [0, r, iron],
        [0.049, r * 1.025, steel],
        [0.091, r * 0.963, porcelain],
        [0.091, r * 0.842, brass],
        [0.032, r * 0.805, ink],
      ],
      16,
    );
    // Each swept blade rolls into the next one's shadow.
    for (let j = 0; j < 9; j++) {
      const a = (tau * j) / 9 + phase,
        b = xyz.length / 3;
      for (const [u, v, h, c] of [
        [0.233, 0, 0.039, steel],
        [0.769, 0.24, 0.039, iron],
        [0.79, 0.635, 0.081, nickel],
        [0.25, 0.39, 0.081, glint],
      ])
        point(x + r * u * cos(a + v), y + h, z + r * u * sin(a + v), c);
      quad(b, b + 3, b + 2, b + 1);
    }
    hub(x, y + 0.04, z, r * 0.28, 0.087, red);
    hub(x, y + 0.12, z, r * 0.127, 0.03, gold, 6);
    if (r > 0.48) {
      turn(
        x,
        y,
        z,
        "y",
        [
          [0.081, 0.709 * r, iron],
          [0.11, 0.706 * r, steel],
          [0.12, 0.673 * r, nickel],
          [0.085, 0.659 * r, iron],
        ],
        16,
        false,
        false,
      );
    }
  }
  function blower(x, z) {
    carriage(x, z);
    turn(
      x,
      0.205,
      z - 0.08,
      "y",
      [
        [0, 0.577, iron],
        [0.27, 0.618, steel],
        [0.37, 0.602, red],
        [0.509, 0.545, scarlet],
        [0.55, 0.53, nickel],
        [0.752, 0.508, glint],
        [0.814, 0.462, nickel],
      ],
      14,
    );
    impeller(x, 1.017, z - 0.08, 0.434, range(0, PI));
    casing(x, 0.25, z + 0.517, 0.655, 0.497, 0.425, steel, 0.111, 0.066);
    casing(x, 0.359, z + 0.727, 0.438, 0.263, 0.053, ink, 0.019);
    for (let i = 0; i < 3; i++) casing(x, 0.387 + 0.087 * i, z + 0.757, 0.39, 0.031, 0.031, nickel, 0.01);
    casing(x, 0.721, z + 0.54, 0.29, 0.04, 0.174, iron, 0.044);
    casing(x, 0.758, z + 0.54, 0.178, 0.022, 0.066, amber, 0.021);
  }
  // Top left metatile of each pair. The west pair is staggered by
  // one tile, leaving the single-tile niche at (5,9) for the pickup.
  for (let z = 0; z < map.height; z++)
    for (let x = 0; x < map.width; x++) {
      switch (map.tile(x, z)) {
        case 0x358:
        case 0x392:
          drill(x + 0.5, z + 0.5);
          break;
        case 0x35a:
        case 0x394:
          blower(x + 0.5, z + 0.5);
          break;
      }
    }

  // Stamped enamel crest, with an inverted crater in the sill.
  function crest(x, y, z, w) {
    const shape = [
      [-0.5, 0, 0.01],
      [-0.31, 0, 0.62],
      [-0.153, 0, 0.405],
      [-0.081, 0.183, 0.337],
      [0, 0.207, 0.3],
      [0.081, 0.183, 0.337],
      [0.153, 0, 0.405],
      [0.31, 0, 0.62],
      [0.5, 0, 0.01],
    ];
    for (const [offset, c] of [
      [0, oxblood],
      [0.009, linen],
    ]) {
      const a = xyz.length / 3;
      for (const [u, b, t] of shape) {
        for (const h of [b, t]) {
          const v = w * (h - 0.31) + offset * 2;
          point(x + u * w, y + offset, z - v, c);
        }
      }
      for (let i = 0; i < shape.length - 1; i++) {
        const j = a + i * 2;
        quad(j, j + 2, j + 3, j + 1);
      }
    }
  }
  function consoleFace(x, y, z) {
    casing(x, y, z, 1.16, 0.69, 0.249, iron, 0.077);
    casing(x, y + 0.093, z + 0.123, 0.975, 0.505, 0.072, steel, 0.036);
    casing(x - 0.127, y + 0.261, z + 0.156, 0.582, 0.293, 0.063, ink, 0.028);
    casing(x - 0.127, y + 0.304, z + 0.186, 0.49, 0.204, 0.027, 0x158786, 0.012);
    for (let j = 0; j < 6; j++) {
      const h = [0.036, 0.091, 0.064, 0.137, 0.1, 0.048][j];
      casing(x - 0.303 + j * 0.07, y + 0.334, z + 0.202, 0.046, h, 0.021, aqua, 0.006);
    }
    for (let i = 0; i < 3; i++) {
      casing(x + 0.313, y + 0.292 + i * 0.099, z + 0.177, 0.17, 0.052, 0.041, [gold, red, aqua][i], 0.014);
      casing(
        x - 0.326 + i * 0.287,
        y + 0.125,
        z + 0.166,
        0.205,
        0.071,
        0.102,
        [linen, porcelain, scarlet][i],
        0.018,
      );
    }
    casing(x, y + 0.61, z + 0.024, 1.13, 0.115, 0.371, red, 0.064);
    casing(x, y + 0.681, z + 0.19, 0.826, 0.043, 0.06, coral, 0.017);
  }
  function radiator(x, z) {
    casing(x, -0.026, z, 1.91, 0.254, 2.74, iron, 0.21);
    casing(x, 0.184, z, 1.85, 1.01, 2.49, red, 0.255, 0.097);
    casing(x, 0.96, z - 0.1, 1.893, 0.408, 2.407, porcelain, 0.23, 0.102);
    casing(x, 1.336, z - 0.275, 1.57, 0.055, 1.566, oxblood, 0.323);
    casing(x, 1.38, z - 0.275, 1.48, 0.044, 1.484, red, 0.296);
    impeller(x, 1.41, z - 0.275, 0.624, range(0, PI));
    warning(x, 1.37, z + 0.748, 0.881);
    for (const s of [-1, 1]) {
      casing(x + s * 0.73, 0.017, z + 1.093, 0.216, 0.588, 0.43, steel, 0.061);
      hub(x + s * 0.661, 1.346, z + 0.811, 0.087, 0.049, brass, 6);
      pipe(
        [
          [x + s * 0.83, 0.18, z - 0.78],
          [x + s * 0.91, 0.74, z - 0.78],
          [x + s * 0.907, 1.362, z - 0.78],
          [x + s * 0.559, 1.445, z - 0.78],
        ],
        0.074,
        bronze,
        9,
        7,
      );
    }
    consoleFace(x, 0.384, z + 1.224);
  }
  function locker(x, z) {
    casing(x, 0.003, z, 1.86, 0.234, 2.788, iron, 0.136);
    casing(x, 0.223, z, 1.9, 0.932, 2.569, 0xd1ad79, 0.166, 0.069);
    casing(x, 1.09, z - 0.036, 1.927, 0.19, 2.62, porcelain, 0.175, 0.078);
    for (const s of [-1, 1]) {
      const u = x + s * 0.416;
      casing(u, 0.223, z + 1.275, 0.792, 0.83, 0.108, bronze, 0.041);
      casing(u, 0.251, z + 1.314, 0.743, 0.771, 0.097, porcelain, 0.059);
      for (const h of [0.349, 0.462, 0.575, 0.866, 0.936])
        casing(u, h, z + 1.367, 0.447, 0.04, 0.027, iron, 0.012);
      casing(x + s * 0.146, 0.613, z + 1.37, 0.072, 0.216, 0.063, iron, 0.02);
      casing(x + s * 0.751, 1.272, z - 0.054, 0.119, 0.066, 2.235, red, 0.046);
      for (const dz of [-0.893, 0.893]) hub(x + s * 0.751, 1.336, z + dz, 0.066, 0.043, steel, 6);
    }
    for (const dz of [-0.874, 0.801])
      for (let j = -2; j <= 2; j++) casing(x + 0.223 * j, 1.275, z + dz, 0.137, 0.031, 0.265, bronze, 0.05);
    casing(x, 1.27, z - 0.05, 1.163, 0.031, 1.04, bronze, 0.179);
    casing(x, 1.298, z - 0.05, 1.09, 0.019, 0.986, red, 0.172);
    crest(x, 1.319, z - 0.05, 0.765);
  }
  radiator(3.5, 7);
  radiator(5.5, 7);
  radiator(11.5, 10);
  locker(13.5, 10);
  locker(15.5, 10);
  locker(20.5, 4);

  // The long exchanger occupies 368..37e. Set its drum forward of
  // the back plinth to leave the northern aisle in view. A bundle of
  // return lines drops into the three service units on the south side.
  casing(13, -0.02, 7, 6.839, 0.299, 2.87, ink, 0.35);
  casing(13, 0.257, 7.165, 6.734, 0.756, 2.375, oxblood, 0.22, 0.084);
  casing(13.82, 0.312, 8.26, 4.604, 1.034, 0.321, iron, 0.099);
  for (let i = 0; i < 13; i++) {
    const x = 11.98 + i * 0.315;
    casing(x, 0.359, 8.399, 0.131, 0.934, 0.142, steel, 0.041);
    casing(x, 0.48, 8.469, 0.041, 0.665, 0.026, brass, 0.011);
  }
  // Ivory drum and the two red torispherical end caps.
  turn(
    13,
    1.23,
    7.087,
    "x",
    [
      [-3.407, 0.364, oxblood],
      [-3.326, 0.69, red],
      [-3.157, 0.878, scarlet],
      [-2.98, 0.929, red],
      [-2.88, 0.927, iron],
      [-2.78, 0.897, porcelain],
      [2.78, 0.897, linen],
      [2.88, 0.927, iron],
      [2.98, 0.929, red],
      [3.157, 0.878, scarlet],
      [3.326, 0.69, red],
      [3.407, 0.364, oxblood],
    ],
    24,
    true,
  );
  for (const u of [10.42, 11.68, 12.25, 14.93, 15.68]) {
    turn(
      u,
      1.23,
      7.087,
      "x",
      [
        [-0.09, 0.897, iron],
        [-0.066, 0.949, bronze],
        [-0.032, 0.964, brass],
        [0.033, 0.964, porcelain],
        [0.073, 0.94, bronze],
        [0.092, 0.897, iron],
      ],
      18,
      false,
      false,
    );
    casing(u, 0.18, 6.099, 0.251, 0.62, 0.423, iron, 0.079);
  }
  for (const x of [10.01, 16]) {
    casing(x, 0.17, 7.947, 0.658, 1.174, 0.885, porcelain, 0.121, 0.092);
    for (let h = 0; h < 4; h++) casing(x, 0.404 + h * 0.131, 8.38, 0.375, 0.054, 0.039, iron, 0.019);
  }
  for (const [x, u] of [
    [11.5, 11.628],
    [13.5, 13.2],
    [15.5, 15.2],
  ]) {
    pipe(
      [
        [u, 1.37, 7.78],
        [u, 1.547, 8.057],
        [u, 1.58, 8.389],
        [(u + x) / 2, 1.53, 8.569],
        [x, 1.409, 8.61],
        [x, 1.114, 8.633],
      ],
      0.102,
      red,
      12,
    );
    collar(u, 1.575, 8.197, "z", 0.102);
  }
  casing(13.59, 2.015, 7.079, 2.352, 0.148, 0.976, oxblood, 0.175, 0.074);
  casing(13.59, 2.139, 7.079, 2.178, 0.052, 0.853, red, 0.136);
  crest(13.59, 2.195, 7.08, 1.128);
  for (const s of [-1, 1])
    for (const t of [-1, 1]) hub(13.59 + s * 0.93, 2.176, 7.08 + t * 0.296, 0.048, 0.035, brass, 6);
  // Bypass line curves around the crest and into the regulator.
  pipe(
    [
      [11.05, 1.54, 6.276],
      [11.34, 1.719, 6.272],
      [12.41, 1.714, 6.301],
      [15.16, 1.716, 6.301],
      [15.827, 1.731, 6.379],
      [16.124, 1.59, 6.613],
      [16.142, 1.442, 7.41],
    ],
    0.112,
    red,
    26,
    10,
  );
  for (const u of [11.891, 12.38, 14.65, 15.32]) collar(u, 1.717, 6.3, "x", 0.112);
  turn(
    13.573,
    1.806,
    7.778,
    "x",
    [
      [-1.163, 0.104, bronze],
      [-1.034, 0.122, iron],
      [-0.98, 0.097, brass],
      [0.98, 0.097, brass],
      [1.034, 0.122, iron],
      [1.163, 0.104, bronze],
    ],
    12,
    true,
  );
  for (const x of [12.75, 13.57, 14.39]) collar(x, 1.806, 7.778, "x", 0.097, red);
  // A recessed sight glass surrounds the brass line. The two end unions
  // bite into the drum and a louvred guard stands proud of the hot glass.
  turn(
    13.573,
    1.702,
    7.663,
    "x",
    [
      [-1.16, 0.242, bronze],
      [-1.09, 0.292, iron],
      [-0.94, 0.29, ink],
      [0.94, 0.29, ink],
      [1.09, 0.292, iron],
      [1.16, 0.242, bronze],
    ],
    14,
    true,
  );
  turn(
    13.573,
    1.806,
    7.778,
    "x",
    [
      [-1.17, 0.153, ink],
      [-1.08, 0.225, iron],
      [-0.99, 0.23, brass],
      [-0.91, 0.194, bronze],
      [-0.88, 0.178, scarlet],
      [-0.59, 0.174, amber],
      [0.39, 0.174, hot],
      [0.88, 0.178, amber],
      [0.91, 0.194, bronze],
      [0.99, 0.23, brass],
      [1.08, 0.225, iron],
      [1.17, 0.153, ink],
    ],
    12,
    true,
  );
  for (const x of [12.84, 13.13, 13.42, 13.71, 14, 14.29])
    turn(
      x,
      1.806,
      7.778,
      "x",
      [
        [-0.045, 0.176, ink],
        [-0.036, 0.216, iron],
        [0.021, 0.216, steel],
        [0.045, 0.178, ink],
      ],
      10,
      false,
      false,
    );
  // Bent pressure takeoff over the east saddle, with a stepped packing nut.
  pipe(
    [
      [15.29, 1.89, 7.44],
      [15.29, 2.32, 7.44],
      [15.48, 2.46, 7.44],
      [15.94, 2.43, 7.47],
      [16.12, 2.23, 7.53],
      [16.12, 1.66, 7.48],
    ],
    0.091,
    bronze,
    16,
  );
  turn(
    15.29,
    1.94,
    7.44,
    "y",
    [
      [0, 0.245, ink],
      [0.17, 0.243, iron],
      [0.19, 0.203, brass],
      [0.26, 0.195, brass],
      [0.29, 0.14, oxblood],
    ],
    8,
  );
  collar(15.76, 2.45, 7.45, "x", 0.091);
  // Pressure regulator projecting out of the left saddle.
  casing(11, 0.186, 7.846, 1.34, 1.159, 1.068, red, 0.13, 0.073);
  consoleFace(11, 0.491, 8.337);
  turn(
    11,
    1.174,
    7.198,
    "y",
    [
      [0, 0.534, iron],
      [0.73, 0.701, red],
      [0.882, 0.811, oxblood],
      [0.948, 0.811, brass],
      [1.038, 0.737, porcelain],
      [1.065, 0.598, steel],
      [1.069, 0.54, iron],
    ],
    16,
  );
  impeller(11, 2.238, 7.198, 0.501, 0.4);
  for (let i = 0; i < 8; i++) {
    const a = (tau * i) / 8;
    hub(11 + cos(a) * 0.654, 2.195, 7.198 + sin(a) * 0.654, 0.057, 0.06, iron, 6);
  }
  function gauge(x, y, z, r) {
    turn(
      x,
      y,
      z,
      "z",
      [
        [0, r, iron],
        [0.1, r, brass],
        [0.136, r * 0.884, gold],
        [0.144, r * 0.776, linen],
      ],
      16,
      true,
    );
    for (let i = -3; i <= 3; i++) {
      const a = i * 0.621;
      turn(
        x + sin(a) * r * 0.614,
        y + cos(a) * r * 0.614,
        z + 0.142,
        "z",
        [
          [0, r * 0.07, iron],
          [0.014, r * 0.068, i > 1 ? red : iron],
        ],
        6,
      );
    }
    const b = point(x - 0.05, y + 0.022, z + 0.165, red);
    point(x + 0.036, y - 0.049, z + 0.165, red);
    point(x + r * 0.489, y + r * 0.316, z + 0.165, scarlet);
    tris.push(b, b + 1, b + 2);
    turn(
      x,
      y,
      z + 0.15,
      "z",
      [
        [0, r * 0.144, iron],
        [0.034, r * 0.13, iron],
      ],
      8,
    );
  }
  gauge(11, 1.655, 7.985, 0.32);
  for (const [z, y, r, c] of [
    [5.833, 0.49, 0.131, red],
    [6.062, 0.864, 0.112, bronze],
  ]) {
    pipe(
      [
        [9.898, 0.081, z],
        [9.932, y, z],
        [10.49, y, z],
        [15.61, y, z],
        [16.073, y, z],
        [16.101, 0.061, z],
      ],
      r,
      c,
      26,
    );
    for (const x of [10.79, 12.3, 14.04, 15.36]) collar(x, y, z, "x", r);
  }

  // Paired insulated mains on the north wall. Return elbows are bedded
  // in the rock instead of leading across the trainer's line of sight.
  for (const [y, r, c] of [
    [1.47, 0.122, bronze],
    [1.918, 0.178, red],
  ]) {
    pipe(
      [
        [6.21, 0.36, 0.422],
        [6.212, y - 0.435, 0.416],
        [6.55, y, 0.438],
        [7.81, y, 0.46],
        [17.53, y, 0.46],
        [18.438, y, 0.43],
        [18.78, y - 0.41, 0.415],
        [18.801, 0.35, 0.43],
      ],
      r,
      c,
      30,
      12,
    );
    for (const x of [7.28, 9.04, 11.43, 12.16, 14.53, 16.66, 17.48]) collar(x, y, 0.46, "x", r);
  }
  for (const x of [8.252, 13.336, 15.768]) {
    casing(x, 1.165, 0.289, 0.193, 1.123, 0.436, iron, 0.074);
    gauge(x, 1.825, 0.558, 0.245);
  }
  function valve(x, y, z) {
    turn(
      x,
      y,
      z,
      "y",
      [
        [0, 0.202, iron],
        [0.159, 0.249, bronze],
        [0.232, 0.245, brass],
        [0.255, 0.147, iron],
        [0.409, 0.124, nickel],
      ],
      12,
    );
    for (let i = 0; i < 5; i++) {
      const a = (tau * i) / 5;
      pipe(
        [
          [x, y + 0.415, z],
          [x + cos(a) * 0.398, y + 0.495, z + sin(a) * 0.398],
        ],
        0.042,
        brass,
        1,
        6,
      );
    }
    turn(
      x,
      y,
      z,
      "y",
      [
        [0.422, 0.395, oxblood],
        [0.457, 0.453, red],
        [0.523, 0.448, scarlet],
        [0.564, 0.4, coral],
        [0.531, 0.343, scarlet],
        [0.453, 0.341, red],
        [0.422, 0.395, oxblood],
      ],
      20,
      false,
      false,
    );
    hub(x, y + 0.391, z, 0.143, 0.13, red);
    hub(x, y + 0.508, z, 0.075, 0.061, linen, 6);
  }
  for (const [x, s, start, end] of [
    [2.46, 1, 5.758, 10.874],
    [21.52, -1, 2.967, 9.172],
  ]) {
    const a = x - 0.32 * s;
    pipe(
      [
        [a, 0.081, start],
        [a, 1.59, start],
        [x, 2.354, start + 0.373],
        [x, 2.435, start + 1.08],
        [x, 2.374, end - 1.66],
        [a, 2.17, end - 0.586],
        [a, 1.727, end],
        [a, 0.078, end],
      ],
      0.185,
      red,
      32,
      12,
    );
    pipe(
      [
        [x, 0.23, start],
        [x, 1.56, start],
        [x + s * 0.139, 1.806, start + 0.76],
        [x + s * 0.107, 1.774, end - 1],
        [x, 1.54, end - 0.2],
        [x, 0.217, end],
      ],
      0.087,
      brass,
      22,
    );
    for (const z of [start + 1.018, start + 1.99, end - 1.667]) collar(x, 2.41, z, "z", 0.186);
    collar(a, 1.478, end, "y", 0.186);
    valve(x, 2.423, start + 1.512);
  }
  // Crenellated retaining cheeks frame the white southern threshold.
  // Only the continuation *past* the warp descends below field height.
  const { x: ex, z: ez } = exit;
  casing(ex, -0.125, ez, 1.147, 0.133, 0.932, iron, 0.099);
  casing(ex, -0.086, ez, 1.016, 0.104, 0.806, steel, 0.086);
  for (const s of [-1, 1]) {
    for (const t of [-1, 1]) hub(ex + s * 0.411, 0.015, ez + t * 0.312, 0.035, 0.014, brass, 6);
    for (const dz of [-0.206, 0.047]) {
      const a = xyz.length / 3;
      for (const [u, v] of [
        [0, 0],
        [0.307, -0.149],
        [0.307, -0.016],
        [0, 0.147],
      ])
        point(ex + s * u, 0.026, ez + dz + v, hot);
      if (s > 0) quad(a, a + 3, a + 2, a + 1);
      else quad(a, a + 1, a + 2, a + 3);
    }
    casing(ex + s * 0.72, -0.79, ez + 1.532, 0.304, 1.024, 2.092, oxblood, 0.111);
    casing(ex + s * 0.72, 0.195, ez + 1.531, 0.278, 0.08, 2.02, scarlet, 0.056);
    for (let j = 0; j < 4; j++) {
      const z = ez + 0.591 + 0.584 * j,
        x = ex + s * 0.721;
      casing(x, -0.064, z, 0.361, 0.462, 0.356, iron, 0.072);
      casing(x, 0.351, z, 0.388, 0.102, 0.385, red, 0.065);
      casing(x, 0.445, z, 0.289, 0.046, 0.236, oxblood, 0.041);
      casing(x, 0.482, z, 0.242, 0.04, 0.153, j ? brass : hot, 0.04);
    }
    pipe(
      [
        [ex + s * 0.863, 0.045, ez + 0.57],
        [ex + s * 0.941, 0.235, ez + 0.802],
        [ex + s * 0.937, 0.237, ez + 2],
        [ex + s * 0.876, 0.102, ez + 2.35],
      ],
      0.067,
      brass,
      12,
    );
  }
  for (let i = 0; i < 8; i++) {
    const z = ez + 0.605 + i * 0.242,
      y = -0.083 * i;
    casing(ex, y - 0.188, z, 1.181, 0.18, 0.27, tint(steel, 1.13 - i * 0.14), 0.049, 0.017);
    casing(
      ex,
      y - 0.027,
      z + 0.099,
      1.131,
      0.029,
      0.046,
      tint(i === 0 ? linen : brass, 1 - i * 0.123),
      0.012,
    );
  }

  // Finish once before partitioning: normals and colour agree exactly at
  // the compiler's five-tile culling boundaries, including the lava bed.
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
  g.setIndex(tris);
  g.computeVertexNormals();
  const normals = g.attributes.normal.array,
    cells = new Map();
  // Warm the enamel, guard and hose bends facing the sight glass.
  for (let i = 0; i < xyz.length; i += 3) {
    const x = xyz[i],
      y = xyz[i + 1],
      z = xyz[i + 2];
    const dx = max(12.69, min(14.45, x)) - x,
      dy = 1.806 - y,
      dz = 7.778 - z;
    const d = dx * dx + dy * dy + dz * dz;
    if (d > 1.6) continue;
    const f = clamp((dx * normals[i] + dy * normals[i + 1] + dz * normals[i + 2]) / Math.sqrt(0.01 + d));
    const glow = (0.12 + 0.68 * f) * exp(-3.64 * d);
    rgb[i] += glow;
    rgb[i + 1] += 0.29 * glow;
    rgb[i + 2] += 0.04 * glow;
  }
  for (let i = 0; i < tris.length; i += 3) {
    const a = 3 * tris[i],
      b = 3 * tris[i + 1],
      c = 3 * tris[i + 2];
    // Keep outlying chips with the nearest section of the perimeter.
    const x = max(0, min(4, floor((xyz[a] + xyz[b] + xyz[c] + 1.5) / 15)));
    const z = max(0, min(3, floor((xyz[a + 2] + xyz[b + 2] + xyz[c + 2] + 1.5) / 15)));
    const key = x + z * 32;
    if (!cells.has(key)) cells.set(key, { points: [], normals: [], colors: [], indices: [], ids: new Map() });
    const batch = cells.get(key);
    for (let j = i; j < i + 3; j++) {
      const id = tris[j];
      if (!batch.ids.has(id)) {
        batch.ids.set(id, batch.points.length / 3);
        for (let k = 3 * id; k < 3 * id + 3; k++) {
          batch.points.push(xyz[k]);
          batch.normals.push(normals[k]);
          batch.colors.push(rgb[k]);
        }
      }
      batch.indices.push(batch.ids.get(id));
    }
  }
  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.76 });
  for (const cell of cells.values()) {
    const geometry = new T.BufferGeometry();
    for (const [name, a] of [
      ["position", cell.points],
      ["normal", cell.normals],
      ["color", cell.colors],
    ])
      geometry.setAttribute(name, new T.Float32BufferAttribute(a, 3));
    geometry.setIndex(cell.indices);
    const mesh = new T.Mesh(geometry, material);
    mesh.castShadow = mesh.receiveShadow = true;
    root.add(mesh);
  }
}
