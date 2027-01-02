// Seafloor Cavern, Room 8. All twelve EventScript_StrengthBoulder objects
// follow their live graphic 87 poses. Zero suppresses the human fallback.
export const name = "Seafloor Cavern";
export const indoor = true;
export const actors = {
  1: 0,
  2: 0,
  3: 0,
  4: 0,
  5: 0,
  6: 0,
  7: 0,
  8: 0,
  9: 0,
  10: 0,
  11: 0,
  12: 0,
};

export default function seafloorVault({ T, root, map, random }) {
  const { sin, cos, PI, exp, min, max, abs, hypot, floor, round } = Math;
  const tau = PI * 2,
    smooth = T.MathUtils.smoothstep;
  const range = (a, b) => a + (b - a) * random();
  const jitter = (r) => range(-r, r);
  const pick = (a) => a[floor(a.length * random())];
  const sq = (x) => x * x;
  const clamp = (x) => min(1, max(0, x));
  const colors = new Map();
  function paint(c) {
    if (c.isColor) return c;
    if (!colors.has(c)) colors.set(c, new T.Color(c));
    return colors.get(c);
  }
  const mix = (a, b, t) => paint(a).clone().lerp(paint(b), clamp(t));
  const tint = (c, k) => paint(c).clone().multiplyScalar(k);
  const black = 0x09081a,
    basalt = 0x191629,
    glass = 0x262539,
    blue = 0x465676;
  const plum = 0x562536,
    rust = 0x9c3d31,
    ember = 0xee3c19,
    honey = 0xffac54;
  const pearl = 0xffdda2,
    shale = 0x76505a,
    salt = 0x95cdca,
    verdigris = 0x347881;
  const hot = tint(0xff4210, 2.42),
    flame = tint(0xff983a, 2.38);
  const north = map.warps.find((w) => map.tile(w.x, w.z) === 0x306);
  const south = map.warps.find((w) => map.tile(w.x, w.z) === 0x207);
  const cx = north.x;

  // Accumulate indexed patches. Each batch shares normals around its folds
  // but keeps a sharp break at a fracture or the edge of a flake.
  let p = [],
    rgb = [],
    ix = [];
  const material = new T.MeshLambertMaterial({ vertexColors: true });
  function pt(x, y, z, c, k = 1) {
    const color = paint(c);
    rgb.push(color.r * k, color.g * k, color.b * k);
    return p.push(x, y, z) / 3 - 1;
  }
  function strip(a, b, n, closed = false, flip = false) {
    if (flip) [a, b] = [b, a];
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const j = (i + 1) % n;
      ix.push(a + i, b + i, a + j, a + j, b + i, b + j);
    }
  }
  function cap(a, n, center, flip = false) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      if (flip) ix.push(a + j, center, a + i);
      else ix.push(a + i, center, a + j);
    }
  }
  const lights = [];
  function vent(x, y, z, r, power) {
    lights.push({ x, y, z, r2: r * r, power });
  }
  function finish(label) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    g.setIndex(ix);
    g.computeVertexNormals();
    // Short-range bounce from the actual open seams. Weight the underside
    // of each shelf, leaving cool streaks of skylight on its upper planes.
    const normal = g.attributes.normal.array;
    for (let i = 0; i < p.length; i += 3) {
      let k = 0;
      for (const l of lights) {
        const dx = l.x - p[i],
          dy = l.y - p[i + 1],
          dz = l.z - p[i + 2];
        const d = dx * dx + dy * dy + dz * dz;
        if (d >= l.r2) continue;
        const facing = dx * normal[i] + dy * normal[i + 1] + dz * normal[i + 2];
        k +=
          (l.power * sq(1 - d / l.r2) * (0.35 + 0.65 * clamp(facing / Math.sqrt(0.025 + d)))) / (1 + 3 * d);
      }
      rgb[i] = min(2.52, rgb[i] + k);
      rgb[i + 1] = min(2.52, rgb[i + 1] + 0.059 * k);
      rgb[i + 2] = min(2.52, rgb[i + 2] + 0.018 * k);
    }
    g.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
    const mesh = new T.Mesh(g, material);
    mesh.name = label;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    root.add(mesh);
    p = [];
    rgb = [];
    ix = [];
  }

  // A blunt joint with a chipped shoulder and an oblique break through it.
  // The shear is applied to the whole section, including the cap.
  function rock(x, y, z, w, h, d, c, lean = 0, slope = 0, n = 7) {
    const phase = random() * tau,
      dip = jitter(0.18);
    const ring = Array.from({ length: n }, (_, i) => {
      const q = phase + (tau * (i + jitter(0.13))) / n,
        r = range(0.87, 1.09);
      return [r * cos(q), r * sin(q), range(0.63, 1.2), jitter(0.06)];
    });
    const rows =
      h > 0.47
        ? [
            [0, 0.94, 0.24],
            [0.37, 1, 0.55],
            [0.41, 0.93, 0.24],
            [0.84, 0.96, 0.88],
            [0.96, 0.79, 1.34],
          ]
        : [
            [0, 0.88, 0.39],
            [0.56, 1, 0.85],
            [0.92, 0.69, 1.23],
          ];
    let last;
    for (const [t, r, k] of rows) {
      const a = p.length / 3;
      for (const [u, v, l, chip] of ring) {
        const s = t + chip + t * (slope * u + dip * v);
        const edge = t === 0.96 ? mix(c, blue, clamp(0.4 + u * 0.51)) : c;
        pt(x + w * r * u + lean * t, y + h * s, z + d * r * v, edge, k * l);
      }
      if (last !== undefined) strip(last, a, n, true);
      last = a;
    }
    cap(last, n, pt(x + lean, y + h, z, c, 0.71));
  }
  function chip(x, y, z, w, h, d, c, q = 0) {
    const a = p.length / 3;
    for (let i = 0; i < 5; i++) {
      const t = (tau * i) / 5 + jitter(0.21),
        u = w * cos(t),
        v = d * sin(t);
      pt(x + u * cos(q) - v * sin(q), y, z + v * cos(q) + u * sin(q), c, range(0.34, 0.8));
    }
    cap(a, 5, pt(x + w * 0.17, y + h, z - d * 0.17, c, 1.41));
  }

  // The two isolated, elevation-zero 2f1 caps at (2,2) and (8,2) aren't
  // part of the puzzle. The three jump cells have a separate, raised lip.
  function walk(x, z) {
    return !map.solid(x, z) && map.tile(x, z) !== 0x2f1;
  }
  function edge(x, z) {
    let d = 2;
    for (let v = round(z) - 2; v <= round(z) + 2; v++)
      for (let u = round(x) - 2; u <= round(x) + 2; u++) {
        if (walk(u, v)) continue;
        d = min(d, hypot(max(abs(x - u) - 0.5, 0), max(abs(z - v) - 0.5, 0)));
      }
    return d;
  }
  const pores = Float32Array.from({ length: 4096 }, () => jitter(1));
  function noise(x, z) {
    const i = floor(x),
      j = floor(z),
      k = i + 71 * j;
    const a = smooth(x - i, 0, 1),
      b = smooth(z - j, 0, 1);
    const row = (t) => (1 - a) * pores[t & 4095] + a * pores[(t + 1) & 4095];
    return (1 - b) * row(k) + b * row(k + 71);
  }
  // Rose tuff abraded by the tide. Two paths of pale silt bend round
  // the jump, merging under the puzzle without marking any starting pose.
  function sand(x, z) {
    const u = x - cx,
      d = edge(x, z);
    const a = noise(1.23 * x, 0.84 * z),
      b = noise(4.6 * x + a, 5 * z),
      dust = noise(16 * x, 20 * z);
    const fork = 1.96 * exp(-sq(sq((z - 10) / 1.99)));
    const wear = abs(abs(u + 0.14 * a) - fork);
    const path = exp(-sq(wear / (0.49 + 1.28 * smooth(9 - z, 0, 2))));
    const wave = hypot(0.89 * u, z - 5.7) + 0.14 * a + 0.038 * b;
    const grain = 0.18 * a + 0.093 * b + 0.034 * dust + 0.044 * cos(17 * wave) + 0.03 * cos(35 * wave);
    const base = mix(0x744354, 0xcd7853, 0.39 + grain + 0.51 * path);
    const c = mix(base, 0xffbe78, 0.28 * path + grain * 0.62);
    const contact = smooth(d + 0.058 * b, 0, 0.62);
    c.lerp(paint(0x271a32), 0.83 * (1 - contact));
    c.multiplyScalar((0.86 + 0.07 * b + 0.073 * a + 0.04 * dust) * (0.84 + 0.16 * smooth(d, 0, 1.4)));
    const throat = exp(-sq(u / 0.63) - sq((z - 1.97) / 0.64));
    c.r += throat * 0.69;
    c.g += throat * 0.07;
    return c;
  }
  for (let j = 0; j <= 112; j++) {
    const a = p.length / 3;
    for (let i = 0; i <= 54; i++) {
      const x = 2.3 + (i + jitter(0.25)) * 0.1,
        z = 1.4 + (j + jitter(0.25)) * 0.1;
      pt(x, 0, z, sand(x, z));
    }
    if (j) strip(a - 55, a, 55);
  }
  // Carved, tapering edges with a second sunlit bank. Long arcs are
  // broken up where their fill has been worn away.
  function scratch(points, width, c, y = 0.005) {
    let last;
    for (let i = 0; i < points.length; i++) {
      const [x, z] = points[i],
        left = points[max(0, i - 1)],
        right = points[min(i + 1, points.length - 1)];
      const q = Math.atan2(right[1] - left[1], right[0] - left[0]);
      const w = width * (0.15 + 0.85 * sin((PI * i) / (points.length - 1)));
      const a = pt(x - w * sin(q), y, z + w * cos(q), c, 0.61);
      pt(x + w * sin(q), y, z - w * cos(q), c, 1.22);
      if (i) strip(last, a, 2);
      last = a;
    }
  }
  for (let i = 0; i < 138; i++) {
    const x = range(2.56, 7.44),
      z = range(2.68, 12.38),
      d = edge(x, z);
    if (d < 0.11) continue;
    const q = Math.atan2(z - 5.7, (x - cx) * 0.78) + PI / 2 + jitter(0.36);
    const base = sand(x, z);
    const l = min(range(0.112, 0.435), d);
    for (let j = 0; j < 2; j++) {
      const arc = [];
      for (let m = -3; m <= 3; m++) {
        const u = (m * l) / 3,
          v = 0.15 * u * u + jitter(0.012) + j * 0.047;
        arc.push([x + u * cos(q) - v * sin(q), z + u * sin(q) + v * cos(q)]);
      }
      scratch(arc, range(0.008, 0.019), j ? mix(base, pearl, 0.136) : tint(base, 0.69));
    }
  }
  for (let i = 0; i < 235; i++) {
    const x = range(2.42, 7.58),
      z = range(2.52, 12.5),
      d = edge(x, z);
    if (d < 0.055 || (d > 0.6 && random() < 0.58)) continue;
    const base = sand(x, z),
      q = range(-0.76, 0.46);
    for (let j = 0; j < 5; j++) {
      const u = x + jitter(0.196),
        v = z + jitter(0.143),
        r = range(0.018, 0.107) / (1 + 0.4 * j);
      const c = mix(base, random() < 0.55 ? plum : pearl, range(0.09, 0.38));
      chip(u, 0.007, v, r, 0.006, r * range(0.36, 0.81), c, q);
    }
  }
  for (const [x, z, q] of [
    [2.49, 4.94, 0.53],
    [7.52, 8.97, -2.53],
    [3.52, 9.87, -2.08],
    [6.32, 12.44, -2.14],
    [7.52, 5.31, 2.41],
    [3.43, 3.27, 1.14],
    [2.51, 11.67, -0.31],
  ]) {
    let u = x,
      v = z;
    const line = [[x, z]];
    for (let j = 0; j < 7; j++) {
      const a = q + jitter(0.91);
      u += 0.19 * cos(a);
      v += 0.19 * sin(a);
      line.push([u, v]);
      if (j === 2 || j === 4) {
        const t = q + (j === 2 ? 1.23 : -1.08);
        scratch(
          [
            [u, v],
            [u + 0.17 * cos(t), v + 0.17 * sin(t)],
            [u + 0.28 * cos(t + 0.34), v + 0.28 * sin(t + 0.34)],
          ],
          0.014,
          shale,
          0.009,
        );
      }
    }
    scratch(line, 0.019, 0x522937, 0.01);
  }
  vent(cx, 0.13, north.z - 0.6, 2.1, 1.15);
  for (const side of [-1, 1]) {
    for (const z of [3.9, 6.7, 9.2, 11.95]) vent(cx + side * 2.93, 0.21, z + side * 0.31, 1.54, 0.49);
  }
  finish("Tide-polished puzzle floor");

  // MB_JUMP_SOUTH. The back slope rises from the approach to a sheared
  // south face. Leave both side lanes and all three landings unobstructed.
  const ledge = south.z - 2;
  function crest(x) {
    const u = x - cx;
    return [
      0.3 + 0.028 * sin(7 * u) + 0.024 * cos(tau * (u + 0.12)),
      ledge + 0.062 * cos(tau * u) + 0.032 * sin(9 * u),
    ];
  }
  const cuts = [-1.48, -0.81, -0.31, 0.45, 1.16, 1.48];
  for (let j = 1; j < cuts.length; j++) {
    const n = 9;
    let last;
    for (const [v, h, color] of [
      [-0.46, -0.08, shale],
      [-0.35, 0.22, 0xa4674e],
      [-0.19, 0.73, 0xc07449],
      [-0.075, 0.95, 0xd28c52],
      [-0.018, 1, 0xf9bb70],
      [0.017, 0.91, 0xa95439],
      [0.004, 0.71, plum],
      [0.049, 0.68, 0x804150],
      [0.091, 0.44, glass],
      [0.166, 0.33, basalt],
      [0.26, 0.26, shale],
      [0.41, -0.08, black],
    ]) {
      const a = p.length / 3;
      for (let i = 0; i < n; i++) {
        const t = i / (n - 1),
          x = cx + cuts[j - 1] * (1 - t) + cuts[j] * t;
        const [height, z] = crest(x);
        const crack = i === 0 || i === n - 1;
        pt(x, (h - (crack ? 0.14 : 0)) * height, z + v, color, crack ? 0.39 : range(0.84, 1.11));
      }
      if (last !== undefined) strip(last, a, n);
      last = a;
    }
  }
  for (let x = cx - 1; x <= cx + 1; x++) {
    const [y, z] = crest(x);
    for (const side of [-1, 1]) {
      const a = pt(x, y + 0.024, z + 0.021, pearl);
      pt(x, y + 0.017, z - 0.052, honey);
      pt(x + 0.22 * side, crest(x + 0.22 * side)[0] * 0.82 + 0.034, crest(x + 0.22 * side)[1] - 0.173, pearl);
      if (side < 0) ix.push(a, a + 1, a + 2);
      else ix.push(a + 2, a + 1, a);
    }
    for (let i = 0; i < 13; i++) {
      const r = range(0.046, 0.172);
      rock(
        x + jitter(0.316),
        -0.018,
        z + range(0.125, 0.24),
        r,
        r * range(0.34, 0.91),
        r * 0.86,
        pick([shale, plum, glass]),
      );
    }
  }
  for (const s of [-1, 1]) rock(cx + s * 1.364, -0.04, ledge, 0.11, 0.28, 0.35, shale);

  // The 207 arrow warp breaks the foreground rim. Narrow basalt treads
  // descend out of sight, with two bands of pale shell at the last footing.
  const sx = south.x,
    sz = south.z;
  for (let j = 0; j < 7; j++) {
    const v = sz + 0.45 + j * 0.217,
      y = -0.006 - j * 0.111,
      w = 0.61 + 0.034 * j;
    let last;
    for (const [dz, h, c] of [
      [-0.02, 0, glass],
      [0.15, 0, blue],
      [0.18, -0.006, 0x95a5ad],
      [0.211, -0.034, glass],
      [0.216, -0.126, black],
    ]) {
      const a = p.length / 3;
      for (let i = -4; i <= 4; i++)
        pt(
          sx + i * w * 0.25,
          y + h,
          v + dz + 0.024 * cos(1.57 * i + j),
          c,
          (1 - 0.113 * j) * range(0.68, 1.06),
        );
      if (last !== undefined) strip(last, a, 9);
      last = a;
    }
  }
  for (const dz of [0.025, 0.248]) {
    for (const s of [-1, 1]) {
      const a = pt(sx, 0.021, sz + dz + 0.145, pearl, 1.64);
      pt(sx, 0.021, sz + dz + 0.046, honey);
      pt(sx + s * 0.323, 0.02, sz + dz - 0.156, salt, 1.2);
      pt(sx + s * 0.278, 0.02, sz + dz - 0.047, pearl, 1.16);
      if (s === 1) ix.push(a, a + 3, a + 1, a + 3, a + 2, a + 1);
      else ix.push(a, a + 1, a + 3, a + 3, a + 1, a + 2);
    }
  }
  finish("Broken jump shelf and Room 3 descent");

  // Profile from walking edge to rift, at each turn of the stepped walls.
  // Each station specifies the inner and outer edges and the local height.
  const rim = [
    [0.58, 1.16, 1.68, 0.21, 1.9],
    [0.58, 2.29, 1.84, 1.04, 1.31],
    [0.72, 2.41, 2.13, 1.36, 1.21],
    [1.56, 2.41, 2.41, 1.74, 1.03],
    [1.59, 2.63, 2.59, 2.13, 0.92],
    [1.59, 3.35, 2.71, 2.5, 0.75],
    [1.74, 3.41, 3.06, 2.86, 0.83],
    [2.57, 3.41, 3.36, 3.21, 0.97],
    [2.61, 3.63, 3.6, 3.53, 0.91],
    [2.59, 4.83, 3.74, 4.88, 0.67],
    [2.59, 6.08, 3.37, 6.27, 0.81],
    [2.59, 7.97, 3.94, 7.88, 1.12],
    [2.59, 9.63, 3.39, 9.68, 0.68],
    [2.59, 10.66, 3.54, 10.89, 0.81],
    [2.59, 12.43, 3.72, 12.72, 0.63],
    [2.53, 12.63, 3.26, 13.34, 0.37],
    [1.58, 12.61, 1.95, 13.61, 0.33],
    [0.71, 12.61, 1.08, 13.57, 0.28],
    [0.55, 12.67, 1.06, 13.66, 0.27],
    [0.61, 13.84, 1.37, 14.13, 0.18],
  ];
  function bank(side) {
    const knots = [];
    for (let i = 1; i < rim.length; i++) {
      const a = rim[i - 1],
        b = rim[i];
      const n = Math.ceil(max(hypot(b[0] - a[0], b[1] - a[1]), hypot(b[2] - a[2], b[3] - a[3])) / 0.238);
      for (let j = 0; j < n; j++) {
        const t = (j + jitter(0.21)) / n;
        const [u, v, w, z, h] = a.map((x, k) => x + (b[k] - x) * t);
        const cleave = random() < 0.163;
        knots.push({
          u,
          v,
          w,
          z,
          h: h * (1 + 0.16 * sin(v * 3 + side) + jitter(0.124)),
          split: jitter(0.048),
          grain: cleave ? 0.37 : range(0.79, 1.12),
          cleave,
        });
      }
    }
    let last;
    // Two tilted bedding planes, a red-lit undercut and a fine blue seam.
    for (const [t, h, c] of [
      [0.04, -0.43, black],
      [0.002, 0.034, plum],
      [0.008, 0.107, 0x673041],
      [0.014, 0.142, hot],
      [0.025, 0.18, 0x821b33],
      [0.036, 0.235, basalt],
      [0.08, 0.44, glass],
      [0.113, 0.494, blue],
      [0.208, 0.523, 0x262136],
      [0.227, 0.573, black],
      [0.21, 0.654, basalt],
      [0.23, 0.78, glass],
      [0.265, 0.84, 0x384971],
      [0.294, 0.857, 0x76879b],
      [0.321, 0.881, 0x2d3453],
      [0.414, 0.972, blue],
      [0.534, 1, glass],
      [0.86, 0.82, basalt],
      [0.96, 0.43, plum],
      [1, -0.28, black],
      [0.93, -1.73, black],
    ]) {
      const a = p.length / 3;
      for (const { u, v, w, z, h: height, split, grain, cleave } of knots) {
        const f = t + split * 0.59 + (cleave ? 0.058 : 0);
        const r = u + (w - u) * f,
          s = v + (z - v) * f;
        const ripple =
          (0.063 * sin(v * 4.4 - u + h) + split - (cleave ? 0.106 : 0)) * (1 - 0.8 * smooth(v, 12.7, 13.7));
        const y = h * (height + split) + clamp(h * 2) * max(-height * 0.26, ripple);
        const k = clamp(0.26 + 0.85 * noise(2 * s, side * 3.8 + r) + 0.43 * sin(4 * s));
        const col =
          c === hot ? mix(plum, hot, k) : h === 0.857 ? mix(glass, c, 0.5 + 0.46 * sin(2.6 * v)) : c;
        pt(cx + side * r, y, s, col, grain * range(0.78, 1.12));
      }
      if (last !== undefined) strip(last, a, knots.length, false, side === 1);
      last = a;
    }
    for (const { u, v, w, z, h } of knots) {
      if (v < 3.55 || v > 12.42) continue;
      if (random() < 0.52) {
        const r = range(0.13, 0.346);
        rock(
          cx + side * (u + r * 0.76),
          -0.061,
          v,
          r,
          h * range(0.38, 0.93),
          r * 1.25,
          pick([basalt, glass, 0x3e344d]),
          side * r * 0.54,
          jitter(0.19),
        );
      }
      if (random() < 0.43)
        rock(
          cx + side * (w - 0.21),
          h * 0.38,
          z,
          0.44,
          h * range(0.52, 1.19),
          0.39,
          glass,
          side * 0.14,
          jitter(0.28),
        );
      for (let i = 0; i < 4; i++) {
        const r = range(0.027, 0.11);
        chip(
          cx + side * range(2.507 + r, 2.637),
          0.002,
          v + jitter(0.18),
          r,
          r * 1.19,
          r * 1.62,
          pick([rust, shale, blue]),
        );
      }
    }
  }
  bank(-1);
  bank(1);
  finish("Salt line in the basalt");

  // Broken, swept ribs of the roof. The inner arris catches light rising
  // through the clefts. Across the crown the same strata turn blue-black.
  function rib(nodes, side = 1, heat = 1, broken = false) {
    const facets = [
      [-1, -0.3, plum],
      [-1.03, 0.34, 0x983843],
      [-0.85, 0.66, rust],
      [-0.72, 0.78, 0x51263a],
      [-0.37, 0.85, black],
      [-0.26, 1, glass],
      [-0.05, 1.026, 0x536387],
      [0.02, 0.916, basalt],
      [0.19, 0.96, 0x36334d],
      [0.63, 0.81, glass],
      [0.76, 0.74, blue],
      [0.84, 0.56, 0x363852],
      [1, 0.24, basalt],
      [0.91, -0.36, glass],
      [0.55, -0.93, black],
      [-0.46, -1, black],
    ];
    // On the snapped vault, expose a folded copper seam between two
    // existing flutes. Its width dies away toward the springing.
    const n = facets.length + (broken ? 6 : 0);
    let last;
    for (let j = 0; j < nodes.length; j++) {
      const [u, y, z, w, d, light = 1] = nodes[j];
      const left = nodes[max(0, j - 1)],
        right = nodes[min(nodes.length - 1, j + 1)];
      const q = Math.atan2(right[1] - left[1], right[0] - left[0]);
      const a = p.length / 3;
      const fold = smooth(y, 0.42, 2.71);
      const glow = clamp(0.38 + 0.58 * sin(4.7 * u + 1.9 * y + side) + 0.28 * cos(3.1 * z));
      const facet = (offset, front, hue, k) =>
        pt(cx + side * (u - offset * sin(q)), y + offset * cos(q), z + d * front, hue, k);
      for (const [r, s, c] of facets) {
        let t = w * (r + jitter(0.042));
        const col =
          r === -0.85
            ? mix(plum, hot, heat * glow)
            : r < -0.7
              ? mix(black, c, heat)
              : r === -0.05
                ? mix(blue, 0x7995a2, glow * 0.68)
                : c;
        const depth = s + jitter(0.066),
          value = light * range(0.72, 1.15);
        if (broken && r === -0.05) {
          const width = 0.023 + fold * (0.064 + 0.042 * sin(3 * y + u));
          facet(-0.21 * w, 1.046, glass, 0.76 * value);
          facet(-0.192 * w, 1.073, mix(blue, verdigris, fold), 0.81 * value);
          facet((-0.192 + width) * w, 1.084, mix(verdigris, salt, fold * (0.21 + 0.68 * glow)), 0.97 * value);
          facet((-0.178 + width) * w, 1.004, black, 0.69 * value);
          t = -0.036 * w;
        }
        if (broken && r === 0.63) {
          const shoulder = 0.32 + 0.09 * cos(4 * y + side);
          facet(0.24 * w, 0.91, basalt, value);
          facet(0.42 * w, 0.96 + shoulder * fold, mix(glass, 0x69728d, fold * shoulder * 1.8), value);
        }
        if (broken && r >= 0.76) t += w * fold * (0.16 + 0.15 * sin(y * 3.4 + side));
        facet(t, depth, col, value);
      }
      if (j) strip(last, a, n, true, side < 0);
      else cap(a, n, pt(cx + side * u, y, z, black), side === 1);
      if (j === nodes.length - 1) cap(a, n, pt(cx + side * u, y, z, glass), side < 0);
      last = a;
    }
  }
  // Tapered lava pendants and the few teeth left on each snapped rib.
  function tooth(x, y, z, dx, h, r, color, tip) {
    const n = 6,
      phase = random() * tau;
    let last;
    for (const [t, k] of [
      [0, 1],
      [0.26, 0.78],
      [0.34, 0.81],
      [0.74, 0.33],
    ]) {
      const a = p.length / 3;
      for (let i = 0; i < n; i++) {
        const q = phase + (i * tau) / n,
          v = k * r * range(0.83, 1.13);
        pt(x + dx * t + v * cos(q), y + h * t, z + v * sin(q), mix(color, tip, t * t), range(0.69, 1.17));
      }
      if (last !== undefined) strip(last, a, n, true, h < 0);
      last = a;
    }
    cap(last, n, pt(x + dx, y + h, z, tip), h < 0);
  }

  // A short tunnel actually recedes behind the 306 warp. Keep the stone
  // above it north of the arrival footprint, even at the arch's widest rib.
  const gate = north.z;
  const span = [
    [-0.87, -0.47, 1.31, 0.45, 0.42],
    [-0.91, 0.38, 1.29, 0.35, 0.43],
    [-0.88, 0.86, 1.29, 0.32, 0.41],
    [-0.74, 1.32, 1.25, 0.32, 0.37],
    [-0.59, 1.52, 1.23, 0.32, 0.39],
    [-0.53, 1.61, 1.24, 0.29, 0.34, 0.43],
    [-0.4, 1.69, 1.22, 0.32, 0.38],
    [-0.17, 1.83, 1.19, 0.35, 0.38],
    [0.16, 1.89, 1.22, 0.33, 0.37],
    [0.43, 1.72, 1.23, 0.34, 0.39],
    [0.63, 1.51, 1.25, 0.41, 0.39],
    [0.69, 1.37, 1.26, 0.34, 0.33, 0.52],
    [0.82, 1.16, 1.27, 0.36, 0.38],
    [0.94, 0.68, 1.26, 0.37, 0.46],
    [0.97, 0.22, 1.29, 0.42, 0.48],
    [0.99, -0.39, 1.27, 0.42, 0.46],
  ];
  let last;
  for (const [z, y, w, c] of [
    [-1, 1.96, 0.99, black],
    [-1, 0.42, 0.99, black],
    [-0.83, -0.03, 0.98, 0x230e20],
    [-0.26, -0.016, 0.92, 0x341327],
    [0.64, -0.01, 0.9, 0x4a192b],
    [1.43, 0.001, 0.82, 0x792438],
  ]) {
    const a = p.length / 3;
    for (let j = -8; j <= 8; j++) pt(cx + (j * w) / 8, y, z, c, 0.4 + 0.61 * sq(j / 8));
    if (last !== undefined) strip(last, a, 17);
    last = a;
  }
  rib(span.map(([u, y, z, ...v]) => [u, y, z - 0.158, ...v]));
  for (let i = 1; i <= 2; i++) {
    rib(
      span.map(([u, y, z, w, d]) => [
        u * (1 - 0.091 * i),
        y - 0.14 * i,
        z - 0.73 * i,
        w * 0.89,
        d,
        0.61 - 0.21 * i,
      ]),
      1,
      0.73,
    );
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 8; i++) {
      const u = range(0.15, 0.77),
        v = range(0.77, 1.47),
        r = range(0.063, 0.16);
      tooth(
        cx + s * u,
        1.8 - 0.43 * u,
        v,
        -s * 0.086,
        -range(0.24, 0.58),
        r,
        glass,
        i % 3 === 0 ? rust : plum,
      );
    }
    rock(cx + s * 0.975, -0.04, 1.98, 0.42, 1.39, 0.49, basalt, 0.13 * s, 0.21 * s);
    rock(cx + s * 0.874, -0.12, 2.24, 0.304, 0.73, 0.236, glass, 0.094 * s, 0.17 * s);
    vent(cx + s * 0.562, 0.33, gate - 0.64, 0.94, 0.88);
    vent(cx + s * 0.62, 0.16, gate + 0.21, 0.85, 0.49);
    for (let j = 0; j < 5; j++) {
      const r = range(0.07, 0.138);
      const x = cx + s * (0.659 + j * 0.064);
      tooth(x, 0.01, 2.16 + jitter(0.16), s * range(0, 0.092), range(0.18, 0.49), r, plum, ember);
    }
  }
  for (let j = 0; j < 15; j++) {
    const z = range(0.39, 2.68),
      x = cx + jitter(0.4),
      r = range(0.028, 0.18);
    scratch(
      [
        [x - r, z + 0.027],
        [x, z],
        [x + r, z + 0.01],
      ],
      range(0.008, 0.025),
      j % 3 ? rust : hot,
      0.014,
    );
  }
  finish("Room 9 · throat of the vault");

  // Below the room the roof has collapsed into two long, branching
  // fractures. Incandescent cores sit deep inside the rind, occasionally
  // showing through narrow cracks between tilted rafts of cold crust.
  function fault(side, z) {
    return 4.39 + 0.29 * sin(1.84 * z + side) + 0.48 * noise(side * 6.4, z * 1.49) + 0.49 * cos(0.56 * z);
  }
  function heat(side, z) {
    return 0.14 + 0.86 * sq(cos(0.89 * z + 0.68 * side + 0.46 * sin(2.41 * z)));
  }
  for (const side of [-1, 1]) {
    for (let j = 0; j < 55; j++) {
      const z = 0.31 * j - 1.4;
      vent(cx + side * fault(side, z), -0.14, z, 1.93, 0.56 * heat(side, z));
    }
  }
  for (const side of [-1, 1]) {
    const trace = [];
    for (let j = 0; j <= 135; j++) {
      const z = -1.41 + 0.137 * j + jitter(0.038);
      const u = fault(side, z),
        k = heat(side, z);
      trace.push({ z, u, k, width: (0.86 + jitter(0.114)) * (0.58 + 0.47 * k), dy: jitter(0.048) });
    }
    let last;
    for (const [w, h, c] of [
      [-1.8, -1.21, black],
      [-1, -0.55, black],
      [-0.74, -0.36, plum],
      [-0.46, -0.34, rust],
      [-0.25, -0.36, ember],
      [-0.08, -0.31, hot],
      [0.06, -0.296, flame],
      [0.24, -0.32, hot],
      [0.41, -0.26, ember],
      [0.69, -0.12, 0x7c2133],
      [0.92, 0.36, 0x3e1b35],
      [1.21, 0.67, basalt],
      [1.57, 0.71, glass],
      [2.11, -0.07, black],
      [2.69, -1.44, black],
    ]) {
      // The lip of the cooled crust breaks the normals of the hot face.
      if (w === 1.57) {
        const first = p.length / 3;
        for (let i = 0; i < trace.length; i++) {
          const k = (last + i) * 3;
          pt(p[k], p[k + 1], p[k + 2], glass, 0.56);
        }
        last = first;
      }
      const a = p.length / 3;
      for (const { z, u, width, k, dy } of trace) {
        const r = u + w * (w < 0 ? min((u - 2.71) / 1.8, width) : width);
        const l = 0.67 * k + 0.33 * random();
        pt(cx + side * r, h + dy * (w > 1 ? 0.24 : 1), z, c, l);
      }
      if (last !== undefined) strip(last, a, trace.length, false, side > 0);
      last = a;
    }
    for (let j = 0; j < 46; j++) {
      const z = j * 0.362 - 0.79 + jitter(0.17),
        u = fault(side, z),
        k = heat(side, z);
      const w = range(0.154, 0.58);
      rock(
        cx + side * (u + jitter(0.47)),
        -0.57,
        z,
        w,
        0.41 + range(0.1, 0.43) * (1 - k),
        w * 1.29,
        basalt,
        side * 0.114,
      );
      for (let i = 0; i < 3; i++) {
        const y = range(0.14, 1.24),
          r = range(0.007, 0.025);
        if (random() < k) {
          const x = cx + side * (u + jitter(0.36));
          tooth(x, y, z + jitter(0.31), jitter(0.005), r * range(1.8, 3.6), r, pick([hot, flame]), honey);
        }
      }
    }
    finish(side < 0 ? "Western vents" : "Eastern vents");
  }

  // Tall plates of columnar basalt. Keep the knuckles and the salt
  // band continuous around each column but split normals at the joints.
  function plate(x, y, z, w, h, d, lean, dip, c = glass) {
    const phase = range(0, 1.2),
      n = 6,
      bias = range(-0.17, 0.02);
    const corners = Array.from({ length: n }, (_, j) => {
      const q = phase + (tau * (j + jitter(0.105))) / n;
      return [cos(q) * range(0.8, 1.19), sin(q) * range(0.83, 1.18), jitter(0.035)];
    });
    const seam = range(0.49, 0.72);
    // Spalled edges take a sea-green polish. The hottest stratum peeks
    // through gaps in the caps of the lower gallery.
    const a = noise(x * 1.7, z * 1.3);
    const rind = mix(blue, 0x589b9d, clamp(0.18 + 0.81 * a));
    const vein = mix(0x49344b, hot, smooth(a, 0.24, 0.95));
    const rows = [
      [0, 1.04, black],
      [seam - 0.085, 1.08, c],
      [seam, 1.05, black],
      [seam + 0.028, 0.94, vein],
      [seam + 0.049, 0.972, basalt],
      [0.91, 0.86, c],
      [0.957, 0.83, rind],
      [1, 0.65, c],
    ];
    const top = [];
    for (let i = 0; i < n; i++) {
      const l = range(0.5, 1.09);
      let last;
      for (const [t, r, color] of rows) {
        const a = p.length / 3;
        for (const j of [i, (i + 1) % n]) {
          const [u, v, s] = corners[j];
          const k = t * (1 + s + dip * u + bias * v);
          pt(x + w * r * u + lean * t, y + h * k, z + d * r * v, color, l * (1 + 0.16 * v));
        }
        if (last !== undefined) strip(last, a, 2);
        last = a;
      }
      top.push(last);
    }
    const center = pt(x + lean, y + h * 1.014, z, c, 0.52);
    for (const a of top) ix.push(a, center, a + 1);
  }

  // The cracked springing of the great vault hasn't fallen as one piece.
  // One side curls over the entrance, the other is sheared off much lower.
  for (const s of [-1, 1]) {
    vent(cx + s * 2.79, 0.67, 1.21, 2.85, 1.24);
    vent(cx + s * 1.28, 2.32, 0.26, 1.38, 0.55);
    for (let i = 0; i < 12; i++) {
      const u = 1.25 + 0.266 * i;
      const w = range(0.31, 0.74),
        h = range(1.95, 3.66);
      plate(cx + s * u, -0.94, range(-0.64, 0.62), w, h, 0.85, s * range(-0.58, 0.2), s * jitter(0.18));
    }
    const west = [
      [3.68, -1, 1.44, 1.1, 0.9],
      [3.47, 0.51, 1.59, 0.93, 0.95],
      [3.31, 1.06, 1.5, 0.79, 0.9],
      [3.17, 1.7, 1.44, 0.88, 0.73],
      [3.06, 1.83, 1.34, 0.756, 0.71, 0.5],
      [2.84, 2.29, 1.29, 0.86, 0.74],
      [2.18, 2.94, 1.14, 0.72, 0.59],
      [1.99, 3.03, 1.16, 0.65, 0.51, 0.49],
      [1.39, 3.36, 1.04, 0.68, 0.54],
      [0.84, 3.44, 0.91, 0.55, 0.41],
      [0.73, 3.43, 0.97, 0.39, 0.39, 0.69],
    ];
    const east = [
      [3.57, -1, 1.13, 1.16, 1],
      [3.31, 0.52, 1.48, 0.98, 0.8],
      [3.24, 0.86, 1.58, 0.92, 0.81],
      [3.12, 1.19, 1.69, 0.94, 0.82],
      [2.88, 1.68, 1.53, 0.79, 0.83],
      [2.78, 1.79, 1.47, 0.69, 0.72, 0.4],
      [2.71, 1.95, 1.49, 0.83, 0.84],
      [2.18, 2.56, 1.36, 0.65, 0.61],
      [2.07, 2.78, 1.28, 0.59, 0.61, 0.73],
    ];
    const broken = s < 0 ? west : east;
    rib(
      broken.map(([u, ...node]) => [-u, ...node]),
      -s,
      1,
      true,
    );
    for (let j = 4; j < broken.length; j++) {
      const [u, y, z, w, d] = broken[j];
      const r = range(0.086, 0.242);
      tooth(
        cx + s * (u - 0.45 * w),
        y - 0.34 * w,
        z + 0.48 * d,
        -s * r * 0.76,
        -range(0.38, 0.87),
        r,
        basalt,
        rust,
      );
      if (j % 2)
        rock(cx + s * (u + 0.14), y + 0.13 * w, z + 0.19, w * 0.64, w * 0.9, d * 0.63, glass, -s * 0.18);
    }
    for (let j = 0; j < 6; j++) {
      const u = 1.48 + 0.32 * j;
      plate(
        cx + s * u,
        -0.48,
        1.53 + 0.195 * j,
        0.36,
        range(1.76, 2.53),
        0.584,
        -s * 0.28,
        s * range(0.06, 0.29),
      );
    }
    for (const [u, z, y, w, h] of [
      [1.53, 2.05, 0.41, 0.28, 0.88],
      [2.15, 2.37, 0.35, 0.298, 1.22],
      [2.38, 2.86, 0.43, 0.32, 0.79],
      [3.02, 3.24, 0.28, 0.31, 0.87],
    ]) {
      tooth(cx + s * u, y, z, s * w, h, w, basalt, blue);
    }
  }
  finish("Split crown");

  // A second tier of sunken rock, set back far enough for the eastern
  // light to reach the centre stones. Alternate tall fins with low saddles.
  for (const side of [-1, 1]) {
    for (let j = 0; j < 28; j++) {
      const z = -2 + 0.7 * j + jitter(0.29);
      const u = fault(side, z) + range(0.84, 1.51) + (side > 0 ? 0.46 : 0);
      const saddle = 0.56 + 0.44 * cos(z * 1.13 + side);
      const h = 1.07 + saddle * range(0.4, 1.04) + (side < 0 ? 0.7 : 0);
      const w = range(0.54, 1.12);
      plate(
        cx + side * u,
        -0.89,
        z,
        w,
        h + 0.68,
        w * 1.34,
        side * (0.66 - saddle),
        side * jitter(0.19),
        pick([glass, glass, basalt]),
      );
      for (let j = 0; j < 3; j++) {
        const r = range(0.16, 0.55);
        rock(
          cx + side * (u - range(0.16, 0.91)),
          -0.54,
          z + jitter(0.42),
          r,
          range(0.59, 1.32),
          r * 1.71,
          basalt,
          side * 0.21,
        );
      }
    }
    for (const [u, z, h, w] of [
      [6.43, 1.03, 4.52, 1.31],
      [6.89, 4.86, 3.81, 1.51],
      [6.34, 9.67, 3.22, 1.13],
      [6.14, 13.15, 3.84, 1.41],
    ]) {
      const y = h * (side < 0 ? 1.24 : 0.67);
      const v = z + jitter(0.91);
      const base = u + (side > 0 ? 1.07 : 0.39);
      rib(
        [
          [-base, -1, v, w, 1.49],
          [-base, y * 0.42, v - 0.24, 0.93 * w, 1.36],
          [-base + 0.22, y * 0.61, v - 0.36, 0.79 * w, 1.07],
          [-base + 0.48, y * 0.75, v - 0.46, 0.68 * w, 0.94, 0.42],
          [-base + 0.91, y * 0.87, v - 0.59, 0.694 * w, 0.88],
          [-base + 1.81, y, v - 0.73, 0.58 * w, 0.66, 0.73],
        ],
        -side,
        0.71,
      );
      for (let j = 0; j < 6; j++) {
        const r = range(0.075, 0.246),
          t = range(0.28, 1.76);
        tooth(
          cx + side * (base - t),
          y * (0.68 + t * 0.14),
          v - 0.232,
          -side * 0.26,
          -range(0.59, 1.3),
          r,
          basalt,
          plum,
        );
      }
    }
    for (let j = 0; j < 20; j++) {
      const z = -5 + 1.27 * j + jitter(0.48);
      plate(
        cx + side * range(7.41, 9.86),
        -1.73,
        z,
        range(1.37, 2.44),
        range(3.17, side > 0 ? 5.18 : 6.14),
        range(1.54, 2.42),
        side * jitter(1.18),
        jitter(0.18),
        basalt,
      );
    }
    finish(side < 0 ? "Overhanging west gallery" : "Shattered east gallery");
  }

  // Dark sea of rubble above and below the cutaway. The narrow rift
  // behind the missing roof throws silhouettes up between the two ends.
  for (let j = 0; j <= 37; j++) {
    const a = p.length / 3;
    for (let i = 0; i <= 36; i++) {
      const x = cx + i - 18 + jitter(0.31),
        z = j - 14 + jitter(0.31);
      const f = noise(x * 0.53, z * 0.69),
        back = smooth(-z, 2, 11),
        side = smooth(abs(x - cx), 7, 14);
      const y = -1.59 + 0.41 * f + (6 + 2.1 * f) * max(back, side);
      pt(x, y, z, mix(black, glass, 0.35 + 0.3 * f), range(0.38, 0.81));
    }
    if (j) strip(a - 37, a, 37);
  }
  for (let i = -11; i <= 11; i++) {
    const x = cx + i * 0.61 + jitter(0.32),
      z = range(-3.62, -1.44);
    const h = range(2.37, 4.34) + abs(i) * 0.193;
    const width = range(0.39, 1.08);
    plate(x, -1.56, z, width, h, width * 1.19, jitter(0.78), jitter(0.135), basalt);
    tooth(x - 0.24, h * 0.34, z - 0.93, jitter(0.6), range(1.74, 4.26), width, basalt, black);
  }
  for (const s of [-1, 1]) {
    vent(cx + s * 0.69, 0.39, 14.08, 1.49, 0.42);
    for (let j = 0; j < 27; j++) {
      const z = range(13.52, 16.84),
        u = range(1.14, 3.71);
      const r = min(u - 0.79, range(0.34, 1.12));
      rock(
        cx + s * u,
        -1.54,
        max(z, 12.67 + 1.14 * r),
        r,
        range(1.26, 1.88),
        r,
        basalt,
        s * 0.11,
        jitter(0.21),
      );
    }
    for (let j = 0; j < 10; j++) {
      const v = 12.86 + 0.15 * j,
        w = range(0.16, 0.44);
      rock(
        sx + s * (0.62 + w),
        -0.62,
        max(v, 12.61 + 1.6 * w),
        w,
        range(0.72, 1.11),
        w * 1.53,
        pick([basalt, glass]),
        s * 0.079,
      );
    }
  }
  finish("Drowned pinnacles and scree");

  // The high-water mark is a shell bed. Give each ammonite a real whorl,
  // a shadow under the rolled edge and regularly narrowing septa.
  function fossil(x, y, z, size, tilt, turn) {
    const up = cos(tilt),
      front = sin(tilt);
    function place(u, h, v, c, l = 1) {
      return pt(x + size * u, y + size * (h * up - v * front), z + size * (v * up + h * front), c, l);
    }
    const n = 14,
      boundary = [];
    for (let j = 0; j < n; j++) {
      const t = (tau * j) / n,
        r = range(0.97, 1.21);
      boundary.push([r * cos(t), r * sin(t), jitter(0.05)]);
    }
    let last;
    for (const [w, h, c] of [
      [1.09, -0.94, black],
      [1.11, -0.29, basalt],
      [1.05, -0.17, blue],
      [1, -0.124, 0x536376],
      [0.83, -0.07, 0x383244],
    ]) {
      const a = p.length / 3;
      for (const [u, v, dh] of boundary) place(w * u, h + dh, v * w, c, range(0.6, 1.08));
      if (last !== undefined) strip(last, a, n, true);
      last = a;
    }
    cap(last, n, place(0, -0.05, 0, black));
    last = undefined;
    // Stop where the next ridge would merge into the last after packing.
    for (let i = 0; i <= 138; i++) {
      const t = i * 0.097,
        r = 0.64 * exp(-0.176 * t),
        a = p.length / 3;
      if (r * size < 0.039) break;
      const chamber = sin(20 * t - (1.6 * t * t) / (1 + 0.5 * t));
      for (const [k, h, c] of [
        [-0.53, -0.09, plum],
        [-0.446, 0.14, 0x986152],
        [-0.32, 0.27, 0xce885c],
        [0, 0.36, 0xffca85],
        [0.23, 0.31, 0xe6a56f],
        [0.41, 0.22, 0xb26a50],
        [0.48, 0.09, pearl],
        [0.52, -0.14, plum],
      ]) {
        const q = turn + t + 0.21 * k * k;
        const s = r * (1 + k);
        const ridge = 1 - 0.59 * smooth(chamber, 0.19, 1);
        place(s * cos(q), -0.046 + r * h * (0.74 + 0.26 * ridge), s * sin(q), c, ridge * 0.94);
      }
      if (i) strip(last, a, 8);
      last = a;
    }
  }
  // A tilted chunk of the shell layer has jammed between the vault ribs.
  rock(cx + 0.09, 1.58, 0.36, 1.22, 1.22, 1, basalt, 0.25, -0.18);
  plate(cx + 0.26, 1.73, -0.34, 0.77, 1.78, 0.79, 0.48, -0.28);
  fossil(cx + 0.091, 2.568, 1.282, 0.529, 0.78, 0.36);
  fossil(1.812, 1.06, 8.51, 0.529, 0.36, 2.42);
  fossil(8.314, 1.163, 5.19, 0.473, 0.43, -0.7);
  fossil(1.834, 0.94, 11.55, 0.338, 0.32, 1.37);
  fossil(8.36, 0.884, 11.61, 0.625, 0.41, -0.48);
  fossil(7.868, 1.07, 12.29, 0.264, 0.35, 1.38);

  // Colonies of little vent chimneys along the ledges. The flared lips
  // surround actual recesses, with pale mineral deposits at the cool end.
  function chimneys(x, y, z, r, count, warm) {
    rock(x, y - r * 0.86, z, r * 0.94, r, r, basalt);
    for (let j = 0; j < count; j++) {
      const q = j * 2.39,
        u = Math.sqrt(j / count);
      const a = x + r * u * cos(q) * 0.78,
        b = z + r * u * sin(q) * 0.78;
      const h = r * range(0.83, 1.63) * (1.31 - u * 0.67),
        w = r * range(0.145, 0.252);
      const lip = warm ? pick([honey, hot, flame]) : pick([salt, 0x65e0cd, 0x7db8c8]);
      const stem = warm ? 0xaa3030 : verdigris;
      let last;
      for (const [t, k, c] of [
        [-0.56, 1.48, basalt],
        [0.67, 0.76, stem],
        [0.91, 0.96, lip],
        [1.02, 0.72, lip],
        [0.89, 0.52, plum],
        [0.61, 0.3, black],
      ]) {
        const start = p.length / 3;
        for (let i = 0; i < 6; i++) {
          const angle = q + (i * tau) / 6;
          pt(
            a + u * w * t * cos(q) + w * k * cos(angle),
            y + h * t + w * 0.22 * cos(angle - q),
            b + u * w * t * sin(q) + w * k * sin(angle),
            c,
            0.88 + 0.22 * sin(angle),
          );
        }
        if (last !== undefined) strip(last, start, 6, true);
        last = start;
      }
      cap(last, 6, pt(a + u * w * 0.61 * cos(q), y + h * 0.599, b + u * w * 0.61 * sin(q), black));
    }
  }

  // Red coral fans grow in the lee of the torn edges. Sweep a tapering
  // stem through each fork in its own inclined plane.
  function fan(x, y, z, r, yaw) {
    const dx = cos(yaw),
      dz = sin(yaw);
    const coral = [0x892736, 0xe83829, 0xff7239, 0xffcc72];
    function sprig(u, v, q, length, w, order) {
      const bend = jitter(0.46);
      let last;
      for (let j = 0; j <= 4; j++) {
        const a = p.length / 3,
          tilt = q + (bend * j) / 4,
          s = sin(tilt),
          c = cos(tilt);
        const radius = 1.31 * w * (1 - (0.61 * j) / 4);
        for (let i = 0; i < 5; i++) {
          const angle = (tau * i) / 5,
            h = radius * cos(angle),
            b = radius * sin(angle);
          const f = u + h * c;
          pt(
            x + r * (f * dx - b * dz),
            y + r * (v - h * s),
            z + r * (f * dz + b * dx - 0.21 * v),
            mix(coral[order], coral[min(3, order + 1)], j / 4),
            0.88 + 0.27 * cos(angle),
          );
        }
        if (j) strip(last, a, 5, true);
        last = a;
        if (order < 2 && (j === 2 || j === 4)) {
          const sign = j === 2 ? -1 : 1;
          sprig(u, v, tilt + sign * range(0.51, 1.13), length * range(0.51, 0.83), w * 0.61, order + 1);
          if (order === 0) sprig(u, v, tilt - sign * 0.65, length * 0.62, w * 0.58, order + 1);
        }
        if (j < 4) {
          u += s * length * 0.25;
          v += c * length * 0.25;
        }
      }
      cap(last, 5, pt(x + r * u * dx, y + r * (v + w * 0.28), z + r * (u * dz - 0.21 * v), coral[order + 1]));
    }
    sprig(0, -0.25, jitter(0.27), 0.83, 0.078, 0);
  }
  for (const [x, y, z, r, angle] of [
    [1.82, 0.81, 4.42, 0.7, -0.39],
    [1.724, 1.02, 8.1, 0.613, 0.28],
    [1.98, 0.67, 12.15, 0.63, 0.1],
    [8.28, 1.13, 7.27, 0.57, -0.58],
    [8.58, 0.89, 10.78, 0.84, 0.28],
    [7.52, 0.39, 12.9, 0.35, 0.43],
    [3.21, 1.42, 2.1, 0.56, 0.26],
    [6.828, 1.63, 1.594, 0.49, -0.31],
    [-0.98, 0.96, 6.74, 0.89, 0.26],
    [10.14, 1.28, 3.78, 0.84, -0.46],
  ]) {
    fan(x, y, z, r, angle);
  }
  for (const [x, y, z, r, count, warm] of [
    [2.02, 0.82, 4.71, 0.25, 8],
    [2.08, 0.63, 5.03, 0.15, 5],
    [1.669, 0.76, 6.11, 0.26, 6, true],
    [2.032, 0.838, 7.91, 0.23, 6],
    [1.93, 0.814, 9.21, 0.254, 8],
    [2.21, 0.676, 9.49, 0.116, 3],
    [1.97, 0.72, 11.94, 0.23, 6],
    [2.53, 0.23, 12.91, 0.18, 5, true],
    [3.77, 0.25, 12.87, 0.227, 6],
    [7.956, 0.73, 4.6, 0.23, 6],
    [8.06, 0.84, 5.64, 0.248, 6],
    [8.087, 0.71, 5.94, 0.129, 3],
    [8.205, 0.82, 7.5, 0.27, 7, true],
    [7.91, 0.86, 8.94, 0.24, 7],
    [8.09, 0.64, 9.25, 0.14, 5],
    [7.901, 1.03, 11.04, 0.19, 6],
    [7.983, 0.91, 12.06, 0.17, 4, true],
    [6.13, 0.28, 12.817, 0.23, 6],
    [2.483, 0.97, 3.13, 0.19, 6],
    [3.611, 1.367, 2.28, 0.195, 6],
    [6.361, 1.57, 2.06, 0.21, 8],
    [7.334, 0.923, 3.1, 0.19, 5, true],
    [4.49, 2.2, 1.52, 0.162, 4],
    [5.586, 2.09, 1.35, 0.154, 4],
  ])
    chimneys(x, y, z, r, count, warm);
  finish("Ammonite bed, red fans and smokers");

  // Thin scales of glass break away at the crest. Use the actual crest
  // height to anchor each small outcrop between the glowing fissures.
  function splinters(x, y, z, r, side) {
    for (let i = 0; i < 8; i++) {
      const w = r * range(0.09, 0.28),
        h = r * range(0.39, 1.26);
      const u = x + jitter(0.43 * r),
        v = z + jitter(0.67 * r),
        lean = side * min(w, 0.39 * h) * range(-0.86, 0.83);
      const c = pick([blue, glass, 0x385572, 0x657999, basalt]);
      const a = p.length / 3;
      for (let j = 0; j < 5; j++) {
        const t = (j * tau) / 5;
        pt(u + w * cos(t), y - r * 0.37, v + w * sin(t), black);
      }
      for (let j = 0; j < 5; j++) {
        const t = (j * tau) / 5;
        pt(
          u + lean + w * 0.72 * cos(t),
          y + 0.56 * h + 0.11 * h * cos(t),
          v + w * 0.61 * sin(t),
          j === 0 ? mix(c, salt, 0.26) : c,
          j === 2 ? 0.34 : 1,
        );
      }
      strip(a, a + 5, 5, true);
      // A fresh break at the point has its own hard facets.
      const tip = pt(u + 1.72 * lean + w * 0.1, y + h, v, c, 1.6);
      for (let j = 0; j < 5; j++) {
        const k = 3 * (a + 5 + j);
        pt(p[k], p[k + 1], p[k + 2], c, 1.17);
      }
      cap(tip + 1, 5, tip);
    }
  }
  for (const [x, y, z, r] of [
    [1.76, 0.95, 3.62, 0.33],
    [1.82, 0.79, 5.13, 0.24],
    [1.953, 0.63, 6.45, 0.32],
    [1.581, 0.98, 7.51, 0.26],
    [1.875, 0.68, 9.62, 0.24],
    [1.93, 0.68, 11.24, 0.31],
    [2.31, 0.34, 12.83, 0.32],
    [3.49, 0.23, 12.86, 0.24],
    [6.486, 0.264, 12.93, 0.28],
    [7.778, 0.272, 12.88, 0.33],
    [8.24, 0.76, 10.42, 0.47],
    [7.976, 0.74, 9.36, 0.22],
    [8.204, 0.951, 8.14, 0.29],
    [8.09, 0.84, 6.68, 0.22],
    [8.111, 0.63, 4.41, 0.28],
    [8.53, 1.17, 3.87, 0.46],
    [2.73, 1.06, 2.74, 0.381],
    [3.56, 1.38, 1.82, 0.33],
    [4.26, 2.14, 1.156, 0.29],
    [5.674, 2.32, 1.256, 0.261],
    [6.44, 1.4, 1.93, 0.351],
    [7.415, 1.03, 2.91, 0.33],
  ])
    splinters(x, y, z, r, x > cx ? 1 : -1);

  // The return stair disappears into a narrower, darker continuation
  // of the chasm. Foreground teeth stay well below the camera rays.
  for (const s of [-1, 1]) {
    for (let i = 0; i < 14; i++) {
      const u = 0.7 + i * 0.382,
        v = 14.71 + 0.31 * u + jitter(0.36);
      const r = range(0.37, 0.86);
      plate(cx + s * u, -1.61, v, r, range(0.97, 1.97), r * 1.39, s * 0.34, s * jitter(0.13), basalt);
      if (i % 3 === 0) vent(cx + s * u, -0.22, v + 0.41, 1.56, 0.52);
    }
    for (let i = 0; i < 16; i++) {
      const u = 0.43 + i * 0.48,
        v = 17.55 + 0.69 * sin(u * 1.59) + jitter(0.31);
      plate(cx + s * u, -1.9, v, 0.61, range(1.26, 2.57), 1.1, s * 0.41, s * 0.25, black);
    }
  }
  finish("Obsidian splinters and lower cleft");
}
