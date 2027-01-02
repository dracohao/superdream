// Seafloor Cavern, third chamber. The player enters beneath the jump shelf.
export const name = "Seafloor Cavern";
export const indoor = true;
// PropCatalog follows the seven Strength poses (graphic 87). Shelly and
// Grunt 5 use graphics 118 and 117, with the corresponding town fallbacks.
export const actors = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0, 8: 7, 9: 3 };

export default function seafloor({ T, root, map, random }) {
  const { width, height, solid, tile, warps } = map;
  const { PI, cos, sin, floor, round, abs, max, min, exp, hypot, sqrt } = Math;
  const { smoothstep: smooth, lerp } = T.MathUtils;
  const tau = 2 * PI;
  const range = (a, b) => lerp(a, b, random());
  const jitter = (a) => range(-a, a);
  const pick = (a) => a[floor(random() * a.length)];
  const sat = (t) => min(1, max(0, t));
  const bell = (x) => exp(-x * x);
  const paints = new Map();
  function paint(c) {
    if (c.isColor) return c;
    if (!paints.has(c)) paints.set(c, new T.Color(c));
    return paints.get(c);
  }
  const mix = (a, b, k) => paint(a).clone().lerp(paint(b), sat(k));
  const ink = 0x131328,
    trench = 0x17263d,
    shale = 0x38324a,
    plum = 0x613f51;
  const copper = 0xaa5d49,
    apricot = 0xea9559,
    honey = 0xffc668,
    shell = 0xffedba;
  const kelp = 0x155255,
    jade = 0x218e80,
    surf = 0x60d9bd,
    salt = 0xbfffe1;
  const open = (x, z) => x >= 0 && z >= 0 && x < width && z < height && !solid(x, z);
  const north = warps.find((w) => tile(w.x, w.z) === 0x306);
  const drops = warps.filter((w) => tile(w.x, w.z) === 0x207);

  // Share vertices around each contour and across folds. Partition into
  // the compiler's five-tile batches after finding the continuous normals.
  const xyz = [],
    rgb = [],
    faces = [];
  const count = () => xyz.length / 3;
  function pt(x, y, z, c, l = 1) {
    const tint = paint(c);
    rgb.push(l * tint.r, l * tint.g, l * tint.b);
    return xyz.push(x, y, z) / 3 - 1;
  }
  function quad(a, b, c, d) {
    faces.push(a, b, d, b, c, d);
  }
  function join(a, b, n, closed = true) {
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const j = (i + 1) % n;
      quad(a + i, b + i, b + j, a + j);
    }
  }
  function lid(a, n, p) {
    for (let i = 0; i < n; i++) faces.push(a + i, p, a + ((i + 1) % n));
  }

  // The tide left a pale serpentine strip of shell sand between the two
  // channels. Broaden into a single apron in the trainer sightline.
  const runs = [];
  function path(r, ...points) {
    for (let i = 1; i < points.length; i++) {
      const [x, z] = points[i - 1],
        [u, v] = points[i],
        dx = u - x,
        dz = v - z;
      runs.push([x, z, dx, dz, 1 / (dx * dx + dz * dz), r]);
    }
  }
  path(
    0.75,
    [4, 15.7],
    [4.33, 14.64],
    [5.81, 14.13],
    [6.29, 13.22],
    [6, 11.5],
    [6.34, 9.14],
    [5.97, 6.6],
    [6.64, 4.82],
    [7.92, 3.38],
    [8, 1],
  );
  path(0.6, [6.11, 11.83], [8.45, 11.94], [9.21, 12.47], [9, 13.6]);
  path(
    0.86,
    [5.42, 4.87],
    [8.24, 4.63],
    [10.83, 5.29],
    [12.1, 6.53],
    [11.92, 9.38],
    [12.27, 11.88],
    [11.3, 12.34],
    [9.53, 12],
  );
  path(0.62, [2.92, 11.7], [4.49, 11.31], [6, 11.71]);
  function wear(x, z) {
    let d = 3;
    for (const [a, b, u, v, f, r] of runs) {
      const t = sat(((x - a) * u + (z - b) * v) * f);
      d = min(d, hypot(x - a - u * t, z - b - v * t) - r);
    }
    return d;
  }
  function edge(x, z, inside = true) {
    let d = 2;
    for (let j = round(z) - 2; j <= round(z) + 2; j++)
      for (let i = round(x) - 2; i <= round(x) + 2; i++)
        if (open(i, j) !== inside) d = min(d, hypot(max(0, abs(x - i) - 0.5), max(0, abs(z - j) - 0.5)));
    return d;
  }
  function silt(x, z) {
    // Continue the dry upper bank up to the one-way lip.
    const d = z > 12 && z < 13.03 && x < 5.38 ? min(1, x - 1.5) : edge(x, z);
    const current = sin(1.72 * x + 2.13 * z) + 0.77 * sin(3.47 * x - 1.84 * z);
    const ripple = sin(12 * z + 4.1 * x + 1.65 * current) + 0.55 * cos(19 * x - 17 * z);
    const wearMask = 1 - smooth(wear(x, z) + 0.119 * current + 0.05 * ripple, -0.24, 0.43);
    const wash = 0.12 * current + 0.053 * ripple + jitter(0.047);
    const c = mix(0x8f4350, 0xe9945f, 0.32 + 0.54 * wearMask + wash);
    c.lerp(paint(0xffcd86), sat(0.55 * wearMask + 0.076 + wash));
    c.lerp(paint(0x315869), 0.87 * (1 - smooth(d + 0.05 * ripple, 0, 0.69)));
    c.lerp(paint(0x251930), 0.81 * (1 - smooth(d, -0.08, 0.25)));
    // Golden light broken into fans by a fissure, with cool reflected
    // caustics coming in the opposite direction at each tunnel mouth.
    const ray = x + 0.57 * z + 0.067 * current;
    const glow =
      (0.51 * bell((ray - 9.35) / 0.88) + 0.26 * bell((ray - 10.53) / 0.24)) * bell((z - 4.42) / 2.15) +
      (0.48 * bell((ray - 12.4) / 0.58) + 0.2 * bell((ray - 11.35) / 0.2)) * bell((z - 11.3) / 2.32);
    c.r += glow;
    c.g += glow * 0.72;
    c.b += glow * 0.31;
    for (const w of warps) {
      const v = (z - w.z) * (w === north ? 1 : -1);
      const u = x - w.x + 0.13 * v;
      const light = bell(u / (0.61 + 0.23 * max(0, v))) * bell((v - 0.23) / 1.09);
      c.lerp(paint(0x35d6cc), light * (0.87 + 0.077 * ripple));
    }
    return c;
  }
  // Flat at the boot plane, including all seven movable object origins.
  // Tuck the fringes under the cliff toes but stop at the two downslopes.
  const lattice = new Map(),
    cells = new Set(),
    density = 8;
  function sample(i, j) {
    const id = i + 256 * j;
    if (!lattice.has(id)) {
      const x = (i + jitter(0.27)) / density;
      const lip = drops.some((w) => abs(x - w.x) < 0.94 && j === (w.z + 0.5) * density);
      const z = (j + (lip ? 0 : jitter(0.27))) / density;
      lattice.set(id, pt(x, 0, z, silt(x, z)));
    }
    return lattice.get(id);
  }
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++)
      if (open(x, z)) {
        const pad = density / 2 + 2;
        for (let j = z * density - pad; j < z * density + pad; j++)
          for (let i = x * density - pad; i < x * density + pad; i++) {
            if (
              cells.has(i + j * 256) ||
              drops.some((w) => abs(i / density - w.x) < 0.95 && j / density >= w.z + 0.5)
            )
              continue;
            cells.add(i + j * 256);
            const a = sample(i, j),
              b = sample(i, j + 1),
              c = sample(i + 1, j + 1),
              d = sample(i + 1, j);
            if (random() < 0.5) quad(a, b, c, d);
            else quad(b, c, d, a);
          }
      }
  // Tapered strokes on horizontal surfaces, following the local flow.
  function sweep(x, y, z, rx, rz, a, b, w, c, turn = 0, n = 9) {
    const start = count();
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        q = lerp(a, b, t),
        r = w * (0.13 + 0.87 * sin(PI * t));
      for (const sign of [-1, 1]) {
        const u = (rx + sign * r) * cos(q),
          v = (rz + sign * r) * sin(q);
        pt(x + u * cos(turn) - v * sin(turn), y, z + v * cos(turn) + u * sin(turn), c, 0.76 + 0.36 * t);
      }
      const k = start + 2 * i;
      if (i) quad(k - 2, k, k + 1, k - 1);
    }
  }
  function flake(x, y, z, r, d, a, c) {
    const start = count();
    for (let i = 0; i < 6; i++) {
      const q = (tau * i) / 6,
        u = r * cos(q) * range(0.82, 1.15),
        v = d * sin(q);
      pt(x + u * cos(a) - v * sin(a), y, z + u * sin(a) + v * cos(a), c, 0.79 + 0.18 * cos(q));
    }
    lid(start, 6, pt(x, y + 0.003, z, c, 1.15));
  }
  for (let i = 0; i < 252; i++) {
    const x = range(1.6, 13.4),
      z = range(1.65, 15.35);
    if (!open(round(x), round(z)) || warps.some((w) => hypot(x - w.x, z - w.z) < 0.7)) continue;
    const a = 0.37 * sin(1.4 * x + 1.2 * z) + 0.23;
    if (random() < 0.28 && edge(x, z) > 0.31) {
      const r = range(0.27, 0.51);
      for (let j = 0; j < 3; j++)
        sweep(
          x,
          0.004,
          z - 0.11 * j,
          r - 0.035 * j,
          0.146,
          range(0.13, 0.9),
          range(1.95, 2.95),
          range(0.006, 0.016),
          j === 1 ? 0xfab97d : 0xc77d62,
          a,
          6,
        );
    }
    for (let j = 0; j < 5; j++) {
      const u = x + jitter(0.29),
        v = z + jitter(0.2);
      const r = 0.017 + 0.106 * random() ** 3;
      const pearly = random() < 0.18;
      const c = pearly ? shell : pick([0xd38b65, 0xb46951, 0x94505a, 0xf2b071, 0xd5885a]);
      flake(u, range(0.005, 0.009), v, r, r * range(0.32, 0.71), a + jitter(0.27), c);
    }
  }
  const groundEnd = faces.length;

  // Low, wind-sheared clinker and small nodules on the high-water line.
  function stone(x, y, z, rx, h, rz, base, top, turn = 0, n = 8) {
    const roll = jitter(0.15),
      pitch = jitter(0.1),
      phase = range(0, tau);
    const tall = h > 0.135;
    const profile = tall
      ? [
          [-0.23, 0.78, 0.02],
          [0.19, 1, 0.26],
          [0.74, 0.89, 0.69],
          [0.92, 0.65, 1],
        ]
      : [
          [-0.287, 1, 0.121],
          [0.691, 0.754, 1],
        ];
    let last;
    for (const [t, size, v] of profile) {
      const row = count(),
        tint = mix(base, top, v);
      for (let i = 0; i < n; i++) {
        const q = (i * tau) / n,
          f = 0.077 * sin(3 * q + phase) + 0.057 * cos(5 * q - phase) + jitter(0.026);
        const u = rx * ((size + f) * cos(q) + roll * t),
          w = rz * (size + f) * sin(q);
        pt(
          x + u * cos(turn) - w * sin(turn),
          y + h * (t + pitch * cos(q) + 0.27 * f),
          z + u * sin(turn) + w * cos(turn),
          tint,
          0.72 + 0.25 * v + f + 0.09 * cos(q),
        );
      }
      if (last !== undefined) join(last, row, n);
      last = row;
    }
    lid(last, n, pt(x + roll * rx * cos(turn), y + h, z + roll * rx * sin(turn), top, 1.08));
  }

  // A colony has a dark cushion, scalloped yellow-green lobes and small
  // fruiting cups. The tapered leaves of the larger sea fans fold lengthwise.
  function lichen(x, y, z, s) {
    const tip = pick([0xd8eb41, 0xf4df42, 0xb8f455]);
    stone(x, y - 0.043 * s, z, 0.235 * s, 0.112 * s, 0.162 * s, kelp, 0x70b539, jitter(0.4), 9);
    for (let i = 0; i < 8; i++) {
      const a = (tau * i) / 8,
        r = range(0.044, 0.105) * s,
        h = range(0.062, 0.125) * s;
      const u = x + 0.18 * s * cos(a),
        v = z + 0.11 * s * sin(a);
      stone(u, y + 0.002 * s, v, r, h, r * 0.92, 0x39743f, mix(0x7dcc35, tip, random()), a, 6);
      if (i % 3 === 0)
        stone(u + 0.013 * s, y + h - 0.012 * s, v, 0.029 * s, 0.04 * s, 0.029 * s, 0xe07715, 0xfff277, 0, 5);
    }
  }
  function spray(x, y, z, h, warm = false) {
    for (let i = 0; i < 9; i++) {
      const q = 2.4 * i + jitter(0.31),
        l = range(0.65, 1.14) * h,
        bow = range(0.22, 0.85),
        w = range(0.04, 0.118) * l;
      const mid = warm ? 0xe75a42 : pick([jade, 0x32aaa2, 0x63b83e]),
        end = warm ? 0xffac5b : 0xe2f564;
      for (let j = 0; j <= 5; j++) {
        const t = j / 5,
          c = t < 0.6 ? mix(warm ? plum : kelp, mid, t / 0.6) : mix(mid, end, (t - 0.6) * 2.3);
        const a = q + t * 0.42,
          r = l * bow * t ** 1.5;
        for (const k of [-1, 0, 1]) {
          const offset = k * w * (0.07 + 0.93 * sin(PI * t) ** 0.65);
          const rise = l * (t - 0.54 * bow * t * t * t) + (k === 0 ? 0.36 * w : 0);
          pt(
            x + r * cos(a) - offset * sin(a),
            y + rise,
            z + r * sin(a) + offset * cos(a),
            c,
            k === 0 ? 1.17 : 0.8,
          );
        }
        const p = count() - 3;
        if (j) {
          quad(p - 3, p - 2, p + 1, p);
          quad(p - 2, p - 1, p + 2, p + 1);
        }
      }
    }
  }
  // Porous, flared barnacle shells. The dark aperture is recessed.
  function cups(x, y, z, s) {
    for (let j = 0; j < 5; j++) {
      const q = j * 2.4,
        r = s * range(0.04, 0.081),
        h = r * range(1.12, 1.69);
      const u = x + s * 0.068 * sqrt(j) * cos(q),
        v = z + s * 0.066 * sqrt(j) * sin(q);
      const start = count();
      for (const [t, b, c] of [
        [-0.64, 1.14, plum],
        [0.52, 0.89, 0xedac7e],
        [1, 0.72, shell],
        [0.97, 0.43, honey],
        [0.46, 0.37, plum],
      ]) {
        const row = count();
        for (let i = 0; i < 7; i++) {
          const a = (tau * i) / 7;
          pt(
            u + r * (b * cos(a) + 0.29 * t * cos(q)),
            y + t * h + jitter(0.079) * r,
            v + r * (b * sin(a) + 0.29 * t * sin(q)),
            c,
            i % 2 ? 0.81 : 1.1,
          );
        }
        if (row > start) join(row - 7, row, 7);
      }
      lid(start + 28, 7, pt(u, y + 0.27 * h, v, ink));
    }
  }
  // Vermilion branching corals with pale growing ends. Forks share
  // attachment nodes, so silhouettes hold up from above and from the side.
  function coral(x, y, z, s, a) {
    function twig(u, v, w, r, angle, length, depth) {
      const dx = length * sin(angle),
        dy = length * cos(angle),
        dz = length * jitter(0.47);
      const bend = jitter(0.44),
        start = count();
      for (const t of [0, 0.52, 1]) {
        const k = r * (1 - 0.27 * t),
          off = t * (1 - t) * length * bend;
        const c = depth === 0 ? mix(0xed513c, 0xffc376, t * t) : mix(0x9e2242, 0xff5d39, v + t * dy);
        for (let i = 0; i < 6; i++) {
          const q = (i * tau) / 6;
          const f = u + t * dx + off + k * cos(q) * cos(angle),
            b = w + t * dz + k * sin(q);
          pt(
            x + s * (f * cos(a) - b * sin(a)),
            y + s * (v + t * dy - k * cos(q) * sin(angle)),
            z + s * (b * cos(a) + f * sin(a)),
            c,
            0.84 + 0.19 * cos(q),
          );
        }
      }
      join(start, start + 6, 6);
      join(start + 6, start + 12, 6);
      const f = u + dx,
        b = w + dz;
      lid(
        start + 12,
        6,
        pt(
          x + s * (f * cos(a) - b * sin(a)),
          y + s * (v + dy + 0.02),
          z + s * (b * cos(a) + f * sin(a)),
          depth ? 0xf76242 : shell,
        ),
      );
      if (depth)
        for (const sign of [-1, 1])
          twig(
            f,
            v + dy,
            b,
            r * 0.7,
            0.61 * angle + sign * range(0.28, 0.93),
            length * range(0.66, 0.93),
            depth - 1,
          );
    }
    for (const k of [-1, 0, 1]) twig(0, 0, 0, 0.061, k * 0.94, 0.36, 2);
  }

  // The cut follows the cartridge's half-tile boundaries. Keep the
  // foreground banks low, especially at Shelly's feet and the NE switchback.
  // Each knot gives x, z and crest height. Normals point into the passage.
  const west = [
    [3.34, 15.5, 0.35],
    [1.5, 15.5, 0.38],
    [1.5, 13.63, 1.56],
    [1.5, 10.4, 2.54],
    [1.5, 9.5, 2.14],
    [4.5, 9.5, 1.84],
    [4.5, 7.35, 2.16],
    [4.5, 4.5, 1.83],
    [5.5, 4.5, 2.26],
    [5.5, 1.5, 2.68],
    [7.31, 1.5, 2.58],
  ];
  const east = [
    [8.69, 1.5, 2.58],
    [10.5, 1.5, 2.31],
    [10.5, 3.5, 1.63],
    [11.5, 3.5, 1.8],
    [11.5, 4.5, 1.4],
    [12.5, 4.5, 1.52],
    [12.5, 5.5, 1.29],
    [13.5, 5.5, 1.44],
    [13.5, 7.14, 0.803],
    [13.5, 9.6, 1.16],
    [13.5, 12.31, 0.75],
    [13.5, 13.5, 0.31],
    [9.66, 13.5, 0.37],
  ];
  const south = [
    [8.34, 13.5, 0.32],
    [6.5, 13.5, 0.33],
    [6.5, 15.5, 0.37],
    [4.66, 15.5, 0.38],
  ];
  const island = [
    [7.5, 5.5, 0.29],
    [7.5, 7.32, 0.94],
    [7.5, 9.52, 1.3],
    [7.5, 10.5, 1.29],
    [10.5, 10.5, 1.17],
    [10.5, 8.57, 0.811],
    [10.5, 7.3, 0.89],
    [10.5, 5.5, 0.29],
    [7.5, 5.5, 0.29],
  ];
  const walls = [];
  function cliff(knots, loop = false) {
    const ends = [0],
      tangent = [];
    for (let i = 1; i < knots.length; i++) {
      const dx = knots[i][0] - knots[i - 1][0],
        dz = knots[i][1] - knots[i - 1][1],
        l = hypot(dx, dz);
      ends.push(ends.at(-1) + l);
      tangent.push([dx / l, dz / l]);
    }
    const length = ends.at(-1);
    const dirs = knots.map((_, i) => {
      const a = tangent[i - 1] ?? (loop ? tangent.at(-1) : tangent[0]);
      const b = tangent[i] ?? (loop ? tangent[0] : tangent.at(-1));
      const k = 1 / (1 + a[0] * b[0] + a[1] * b[1]);
      return [-(a[1] + b[1]) * k, (a[0] + b[0]) * k];
    });
    function section(d) {
      let i = 0;
      while (i < ends.length - 2 && ends[i + 1] < d) i++;
      const t = sat((d - ends[i]) / (ends[i + 1] - ends[i]));
      const [x, z, h] = knots[i].map((v, k) => lerp(v, knots[i + 1][k], t));
      const [dx, dz] = tangent[i];
      const before = 1 - smooth(d - ends[i], 0, 0.48),
        after = 1 - smooth(ends[i + 1] - d, 0, 0.48);
      const nx = lerp(lerp(-dz, dirs[i][0], before), dirs[i + 1][0], after);
      const nz = lerp(lerp(dx, dirs[i][1], before), dirs[i + 1][1], after);
      const k = sin(3.81 * x + 2.91 * z) + 0.63 * cos(5.32 * x - 5.74 * z);
      const y = h * (1 + 0.07 * k + 0.064 * sin(1.52 * x + 1.14 * z));
      return { x, z, y, nx, nz, k };
    }
    // A split in the basalt meanders from one bed to the next. Recess
    // both sides into the cleft, exposing a thin chipped lip on one bank.
    const columns = [];
    let from = 0,
      f = 0;
    while (from < length - 0.01) {
      let to = from + range(0.57, 1.44);
      if (length - to < 0.54) to = length;
      if (!from) columns.push([0, 0, 0, 0]);
      const m = Math.ceil((to - from) / 0.16);
      for (let j = 1; j < m; j++) columns.push([lerp(from, to, j / m), 0, 0, 0]);
      f += range(2, 6);
      if (to === length) columns.push([to, 0, 0, 0]);
      else
        columns.push(
          [to - 0.072, 0.19, 1, f],
          [to - 0.018, 0.77, 0, f],
          [to, 0.99, 0, f],
          [to + 0.029, 0.55, 0, f],
          [to + 0.078, 0.05, 0, f],
        );
      from = to;
    }
    const n = columns.length;
    // Fraction of local height, projection from the cut, mineral pigment.
    // The paired narrow bands are dried brine. Their height is nearly
    // constant in world space until the roof itself falls below the stain.
    const layers = [
      [-0.15, -0.055, ink],
      [0.026, 0.037, trench],
      [0.13, -0.002, kelp],
      [0.186, -0.056, 0x329990],
      [0.211, -0.046, 0xa5edd7],
      [0.226, -0.058, 0x346875],
      [0.26, -0.063, 0x517184],
      [0.278, -0.038, 0xfffdd0],
      [0.313, -0.057, 0x85cdb7],
      [0.341, -0.069, 0x655264],
      [0.46, -0.011, 0x825058],
      [0.48, -0.031, plum],
      [0.51, -0.134, 0x282139],
      [0.54, -0.064, 0x724150],
      [0.66, 0.009, 0x99534e],
      [0.81, -0.029, 0xc97b58],
      [0.862, -0.074, 0x945359],
      [0.9, -0.052, 0xce8054],
      [0.982, -0.14, 0xeda76d],
      [1, -0.254, 0xb97459],
      [0.94, -0.41, plum],
      [0.62, -0.46, trench],
      [-0.24, -0.48, ink],
    ];
    walls.push({ base: count(), n, columns, section });
    for (let j = 0; j < layers.length; j++) {
      const row = count(),
        [t, offset, pigment] = layers[j];
      for (const [s, crack, lip, phase] of columns) {
        const twist = phase ? 0.044 * sin(10 * t + phase) + 0.022 * cos(23 * t - phase) : 0;
        const { x, z, y, nx, nz, k } = section(s + twist);
        const wave = sin(2.9 * x + 3.57 * z) + 0.55 * sin(8.1 * x - 9.35 * z);
        const brine = j >= 3 && j <= 9;
        const h = brine
          ? t * min(1.94, y * 1.125) + min(0.066, 0.063 * y) * wave + 0.012 * sin(27 * x + 29 * z + j * 0.19)
          : t * y + min(0.06, 0.045 * y) * wave * sin(PI * t);
        const depth =
          offset -
          0.064 +
          0.022 * k +
          0.018 * wave * sin(t * 9) -
          crack * (0.12 + 0.041 * sin(18 * t + phase));
        const tint = brine
          ? mix(pigment, 0x335061, 0.225 + 0.28 * sin(7 * x - 5 * z) + 0.16 * k)
          : mix(pigment, 0x2d3a58, 0.24 + 0.18 * sin(x * 1.61 + z * 0.86) + 0.09 * k);
        // Ironstone breaks through the clay in sloping, discontinuous beds.
        const iron = smooth(sin(2 * x + 1.37 * z) + 0.42 * wave, -0.72, 1.12);
        if (j === 14 || j === 17) tint.lerp(paint(j === 14 ? 0xdd7846 : 0xffc37e), iron * 0.71);
        if (j === 16) tint.lerp(paint(plum), 0.84);
        if (j === 18) tint.lerp(paint(0xffdf9a), 0.46 * iron);
        tint.lerp(paint(ink), 0.93 * crack);
        const l = 0.92 + 0.24 * lip + 0.094 * k + 0.064 * wave + 0.084 * sin(11 * x + 15 * z + j * 0.53);
        pt(x + depth * nx, h, z + depth * nz, tint, l);
      }
      if (j) join(row, row - n, n, false);
    }
    // Shadowed cap rock breaks into diminishing outcrops away from the cut.
    // A few chipped stones at the foot catch the same reflected colour.
    for (let d = 0.13; d < length; d += range(0.26, 0.65)) {
      const { x, z, y, nx, nz } = section(d);
      const r = range(0.053, 0.152);
      stone(
        x - 0.147 * nx,
        0,
        z - 0.147 * nz,
        r,
        r * range(0.67, 1.41),
        r * 0.81,
        plum,
        pick([0x668886, 0x967063, 0xb66f52, 0x445269]),
        d,
        7,
      );
      if (random() < 0.23) cups(x - 0.098 * nx, r * 0.41, z - 0.098 * nz, 0.6);
      if (random() < 0.18 && y > 0.92) spray(x - 0.259 * nx, 0.022, z - 0.259 * nz, range(0.226, 0.311));
      if (y > 0.46 && random() < 0.31) lichen(x - 0.317 * nx, y * 0.955, z - 0.317 * nz, range(0.59, 1.26));
    }
    if (loop) return;
    for (let layer = 0; layer < 2; layer++) {
      for (let d = 0.19; d < length; d += range(0.53, 1.08)) {
        const { x, z, y, nx, nz } = section(d);
        const setback = layer ? 1.42 : 0.776;
        const u = x - setback * nx,
          v = z - setback * nz;
        const r = min(range(0.61, 0.88), d + 0.19, length - d + 0.19, edge(u, v, false) * 0.82);
        if (r < 0.152) continue;
        const h = min(y * range(0.78, 1.16), 0.39 + max(0, v - 13.5) * 0.51 + (v < 13.4 ? 3 : 0));
        const tint = layer ? pick([0x24273e, 0x28243a, 0x33283d]) : pick([0x553b50, 0x864755, 0x44374e]);
        stone(u, -0.1, v, r, h * (layer ? 0.8 : 1), r * 0.97, ink, tint, d, 9);
      }
    }
  }
  cliff(west);
  cliff(east);
  cliff(south);
  cliff(island, true);

  // Stranded basalt "hulls". The lens pinches into a high prow and a
  // shorter stern. Bend the strata up along the gunwales, then turn the
  // broken rim back into a hollow lined with green copper salts.
  function hull(x, y, z, l, w, h, angle, hero = false, poolCut = false) {
    const n = hero ? 52 : 32,
      c = cos(angle),
      s = sin(angle);
    const local = (u, v) => [x + c * l * u - s * w * v, z + s * l * u + c * w * v];
    const shape = [];
    for (let i = 0; i < n; i++) {
      const q = (tau * i) / n,
        u = cos(q),
        v = sin(q) * (0.133 + 0.867 * abs(sin(q)));
      const chip = 0.051 * sin(5 * q + 0.3) + 0.025 * cos(11 * q) + jitter(0.018);
      const crest =
        0.652 + 0.287 * u * u + 0.191 * u + 0.073 * v + chip - (hero ? 0.175 : 0) * min(u, 0) ** 4;
      shape.push([u, v, chip, crest]);
    }
    const profile = [
      [0.58, -0.42, ink],
      [0.71, -0.06, trench],
      [0.76, 0.17, kelp],
      [0.83, 0.32, 0x539190],
      [0.843, 0.367, salt],
      [0.861, 0.404, plum],
      [0.9, 0.6, 0x985355],
      [0.895, 0.63, 0x44283b],
      [0.944, 0.68, copper],
      [0.973, 0.79, 0xe58a52],
      [0.959, 0.83, 0x874448],
      [1, 0.895, 0x9b5351],
      [0.99, 0.97, apricot],
      [0.936, 1, honey],
      [0.86, 0.96, 0xbd7049],
    ];
    if (hero || poolCut) profile.push([0.794, 0.82, plum], [0.765, 0.7, kelp], [0.72, 0.55, surf]);
    else profile.push([0.68, 0.875, 0x8f4e4e], [0.53, 0.92, 0x913d40], [0.38, 1, 0xd57148]);
    for (let j = 0; j < profile.length; j++) {
      const row = count(),
        [r, t, color] = profile[j];
      for (const [u, v, f, crest] of shape) {
        const [a, b] = local(u * (r + f * 0.31), v * (r + f * 0.92));
        const level =
          hero || poolCut
            ? j === 17
              ? 0.346
              : lerp(t * crest, 0.385, j > 14 ? (j - 14) * 0.24 : 0)
            : t * crest + 0.104 * max(0, j - 14) * (1 - u * u);
        const grain = smooth(sin(5 * u + v + angle) + 0.57 * cos(9 * v - 2 * u), -0.81, 1.12);
        const rock = mix(color, plum, j === 10 || j === 14 ? 0.79 : 0);
        if (j === 8 || j === 12) rock.lerp(paint(shell), grain * (j === 8 ? 0.39 : 0.68));
        if (j === 15 && (hero || poolCut)) rock.lerp(paint(0x16324b), 0.83);
        if (j === 16 && (hero || poolCut)) rock.lerp(paint(0x239f92), grain * 0.83);
        pt(a, y + level * h, b, rock, 0.89 + 0.89 * f + 0.13 * sin(12 * u + 2 * v) + 0.11 * v);
      }
      if (j) join(row - n, row, n);
    }
    if (hero || poolCut) {
      const pool = y + 0.346 * h;
      for (const [r, color] of [
        [0.694, 0x17787b],
        [0.656, 0x6cedca],
        [0.57, 0x20b7ac],
        [0.5, 0x137792],
        [0.39, 0x105077],
        [0.31, 0x113456],
        [0.22, 0x102d4b],
      ]) {
        const row = count();
        for (const [u, v, f] of shape) {
          const [a, b] = local(u * r, v * (r + f * 0.7));
          // The bright shelf narrows on the deep side. Break the
          // reflection of the opening into ribbons across the water.
          const crest = sin(7 * u + 3 * v + angle) + 0.43 * cos(17 * u - v);
          const water = mix(color, 0xb3ffde, r === 0.656 ? smooth(crest, -0.37, 1.3) : 0);
          const beam = b - z + 0.42 * (a - x) + 0.052 * sin(15 * a);
          water.lerp(
            paint(0x5cded8),
            0.55 * bell((beam + 0.42) / 0.136) + 0.23 * bell((beam + 0.18) / 0.059),
          );
          pt(a, pool, b, water, 0.91 + 0.21 * v + 0.16 * crest);
        }
        join(row - n, row, n);
      }
      lid(count() - n, n, pt(x, pool, z, 0x123754));
      if (hero) {
        const [cx, cz] = local(0.045, 0.015);
        sweep(cx, pool + 0.011, cz, 0.293, 0.15, 0.15, 2.47, 0.014, salt);
        sweep(cx, pool + 0.012, cz, 0.41, 0.21, 1.05, 3.5, 0.009, surf);
        sweep(cx, pool + 0.01, cz, 0.211, 0.104, 3.54, 5.94, 0.01, 0x99fff1);
      }
      for (let i = 0; i < 7; i++) {
        const q = range(0, tau);
        sweep(
          x,
          pool + 0.006,
          z,
          l * (0.25 + i * 0.048),
          w * (0.19 + i * 0.049),
          q,
          q + range(0.22, 1.2),
          0.009 * w + 0.003,
          i % 3 === 0 ? salt : surf,
          angle,
        );
      }
    } else lid(count() - n, n, pt(x, y + h, z, 0xbc6046));
    // Keep each patch anchored to an actual vertex on the folded rim.
    const perches = hero
      ? [1, 4, 5, 6, 10, 17, 19, 20, 31, 32, 36, 45, 46, 49]
      : [1, 3, 4, 9, 11, 20, 24, 26];
    for (const i of perches) {
      const [u, v, f, crest] = shape[i];
      const [a, b] = local(u * (0.919 + f * 0.31), v * (0.919 + f * 0.92));
      const top = y + h * crest - 0.058,
        scale = (hero ? 1 : 0.72) * range(0.8, 1.38);
      if (i % 5 === 0) cups(a, top, b, scale);
      else lichen(a, top, b, scale);
    }
  }
  stone(9, 0.05, 8.07, 1.344, 0.552, 2.094, ink, plum, 0.006, 16);
  hull(8.884, 0.247, 8.047, 2.24, 1.058, 1.828, 1.64, true);
  hull(2.92, 1.68, 8.54, 1.5, 0.728, 1.181, 0.179, false, true);
  hull(3.59, 1.45, 5.86, 1.66, 0.705, 1.47, 1.28);
  hull(12.41, 1.22, 3.02, 1.64, 0.733, 1.14, 0.66);
  hull(0.809, 0.67, 14.61, 1.335, 0.54, 0.94, 1.44);
  hull(11.91, 0.11, 14.38, 1.72, 0.66, 0.71, -0.12);
  hull(6.01, 0.12, 16.37, 1.3, 0.54, 0.79, 0.32);
  hull(14.355, 0.955, 9.37, 1.48, 0.694, 0.811, 1.48, false, true);
  const gardens = [
    [8.19, 1.27, 9.58, 0.82, -0.42],
    [9.71, 1.22, 6.96, 0.64, 0.51],
    [3.91, 1.92, 9.18, 0.82, 0.07],
    [4.12, 1.94, 6.73, 0.812, 1.29],
    [5.23, 2.18, 3.69, 0.77, 0.86],
    [10.32, 2.17, 1.29, 0.84, 0.27],
    [12.96, 1.27, 4.99, 0.705, 0.38],
    [13.867, 0.71, 7.15, 0.72, 1.84],
    [13.965, 1.02, 10.9, 0.82, 1.4],
    [11.24, 0.38, 14.07, 0.52, -0.32],
    [1.07, 1.5, 13.28, 0.88, 1.63],
    [6.12, 0.32, 15.85, 0.39, -0.42],
  ];
  for (const [x, y, z, s, a] of gardens) {
    coral(x, y, z, s, a);
    spray(x - 0.09, y, z + 0.05, s * 0.76);
  }

  // Room 8 is a standing door. Splay the mouth toward the field camera
  // and bury the back in rings of progressively cooler, darker rock.
  function tunnel({ x, z }) {
    const n = 35;
    const vault = [
      [-1.05, 0.44, 1.28, 0x102439],
      [-0.84, 0.56, 1.43, 0x124c63],
      [-0.69, 0.55, 1.52, trench],
      [-0.45, 0.6, 1.67, 0x1f6d75],
      [-0.36, 0.598, 1.74, 0x1c424e],
      [-0.15, 0.68, 1.92, 0x297a76],
      [0.074, 0.69, 1.953, 0x64dcb9],
      [0.158, 0.733, 1.994, 0xe1d897],
      [0.19, 0.795, 2.12, 0xee9750],
      [0.129, 0.843, 2.144, plum],
      [0.135, 1.04, 2.31, copper],
      [0.099, 1.21, 2.52, apricot],
      [-0.14, 1.35, 2.67, 0xb2664c],
      [-0.8, 1.51, 2.76, 0x593b53],
      [-1.47, 1.64, 2.26, trench],
    ];
    const start = count();
    for (const [v, r, h, c] of vault) {
      const row = count();
      for (let i = 0; i < n; i++) {
        const a = (i * PI) / (n - 1),
          u = cos(a),
          k = sin(a) ** 0.71;
        const f = 0.043 * cos(13 * a) + 0.048 * sin(7 * a) + jitter(0.015);
        const depth = z + v + 0.252 * (1 - k) + f - 0.14 * k;
        pt(
          x + (r + f * 0.5) * u * (1 + 0.12 * k),
          -0.068 + (h + 0.224 + 0.53 * f) * k,
          depth,
          c,
          0.88 + f * 2 + 0.11 * sin(5 * a),
        );
      }
      if (row !== start) join(row - n, row, n, false);
    }
    const center = pt(x, -0.19, z - 1.37, 0x0c1027);
    for (let i = 0; i < n - 1; i++) faces.push(start + i, start + i + 1, center);
    for (const side of [-1, 1]) {
      stone(x + side * 0.969, -0.05, z + 0.123, 0.325, 1.61, 0.38, kelp, copper, 0.15, 9);
      stone(x + side * 0.858, -0.024, z + 0.338, 0.212, 0.703, 0.153, kelp, 0x69b18d, -0.22, 8);
      lichen(x + side * 0.94, 1.441, z + 0.3, 1.24);
      cups(x + side * 0.883, 0.618, z + 0.346, 0.915);
      spray(x + side * 0.802, 0.041, z + 0.287, 0.266);
      coral(x + side * 1.17, 2.21, z + 0.013, 0.79, 0.17);
      for (let i = 0; i < 4; i++) {
        const u = side * (0.355 + i * 0.159);
        stone(x + u, 2.183 - 0.4 * u * u, z - 0.036, 0.163, 0.623, 0.202, plum, copper, 0, 7);
      }
      lichen(x + side * 0.72, 2.43, z + 0.02, 1.19);
    }
    // Round, dark teeth recessed into the arch, clear of the door plane.
    for (const u of [-0.58, -0.449, -0.23, 0.328, 0.47, 0.598]) {
      const high = 2.259 - 0.712 * u * u,
        r = range(0.062, 0.094);
      stone(x + u, high - 2.45 * r, z - 0.273, r, 3.74 * r, r * 1.27, jade, plum, 0.1, 6);
    }
    stone(x, 2.49, z - 0.603, 0.847, 0.581, 0.612, plum, 0x97504a, -0.06, 10);
    lichen(x + 0.218, 2.971, z - 0.34, 1.45);
    const startFloor = count();
    for (const [v, c] of [
      [-1.5, ink],
      [-0.59, trench],
      [-0.26, 0x177a89],
      [0.089, 0x5debd2],
      [0.37, 0x6cd2b8],
      [0.62, 0x77b9ac],
    ]) {
      const row = count();
      for (const u of [-0.7, -0.45, 0, 0.45, 0.7])
        pt(x + u, lerp(0.009, -0.003, smooth(v, 0.37, 0.62)), z + v - 0.21 * u * u, c, 1.07 - abs(u) * 0.99);
      if (row !== startFloor) join(row - 5, row, 5, false);
    }
  }
  tunnel(north);

  // South-arrow warps go THROUGH the near cut. Carve down after the
  // last standing tile, leaving its centre at y=0. Broken calcite lips
  // and the ripples curling around them carry the eye into the dark.
  function descent({ x, z }) {
    const start = count(),
      n = 13;
    for (let i = 0; i < 7; i++) {
      const v = 0.467 + 0.235 * i,
        h = -0.014 - i * 0.134,
        r = 0.675 - i * 0.027;
      for (const [dv, dh, tint] of [
        [0, 0, 0xa3ddc2],
        [0.059, 0, jade],
        [0.215, -0.045, 0x224966],
        [0.229, -0.127, trench],
      ]) {
        const row = count();
        for (let j = 0; j < n; j++) {
          const q = (2 * j) / (n - 1) - 1;
          const u = q * r,
            m = 1 - 0.43 * abs(q);
          pt(
            x + u,
            h + dh + 0.009 * sin(q * 6 + i),
            z + v + dv + 0.105 * (1 - q * q) * (i === 0 ? smooth(dv, 0, 0.19) : 1),
            mix(tint, ink, smooth(i, 0, 6)),
            m,
          );
        }
        if (row > start) join(row - n, row, n, false);
      }
    }
    for (const side of [-1, 1]) {
      for (let i = 0; i < 7; i++) {
        const u = side * (0.827 + 0.059 * sin(i * 3.1) - i * 0.019),
          v = 0.791 + 0.236 * i;
        const top = 0.29 + sin(i * 0.59) * 0.23;
        stone(
          x + u,
          -0.94,
          z + v,
          0.274,
          top + 0.94,
          0.313,
          ink,
          mix(0xb16754, trench, i / 6),
          side * 0.23,
          8,
        );
        if (i === 1) {
          cups(x + u, top - 0.105, z + v, 1.1);
          lichen(x + u + 0.061 * side, top - 0.08, z + v + 0.21, 0.94);
        }
      }
      spray(x + side * 0.876, 0.018, z + 0.759, 0.298, true);
      stone(x + side * 0.795, 0.016, z + 0.69, 0.203, 0.304, 0.177, kelp, 0x629781);
    }
    for (let i = 0; i < 3; i++)
      sweep(
        x,
        0.011,
        z - 0.073 + i * 0.153,
        0.479 - i * 0.052,
        0.235,
        0.25,
        PI - 0.25,
        0.035 - i * 0.005,
        i === 1 ? shell : salt,
        0,
        14,
      );
  }
  for (const w of drops) descent(w);

  // 0x251 and its rounded 0x24d end are MB_JUMP_SOUTH. Leave the
  // landing and the walk around the east tip open. Use one eroded sill.
  const jump = (x, z) => [0x251, 0x24d].includes(tile(x, z));
  const lipZ = 13,
    xs = Array.from({ length: width }, (_, x) => x).filter((x) => jump(x, lipZ));
  const left = xs[0] - 0.51,
    right = xs.at(-1) + 0.47;
  const sill = count(),
    steps = 41;
  for (const [v, h, c] of [
    [-0.491, -0.031, plum],
    [-0.412, 0.052, 0xa9614e],
    [-0.229, 0.162, 0xd99259],
    [0.03, 0.247, 0xde955e],
    [0.094, 0.259, 0xffdf90],
    [0.149, 0.224, 0xc07750],
    [0.14, 0.186, plum],
    [0.172, 0.154, kelp],
    [0.221, 0.119, 0x618d85],
    [0.331, -0.021, ink],
  ]) {
    const row = count();
    for (let i = 0; i < steps; i++) {
      const t = i / (steps - 1),
        end = smooth(t, 0.91, 1);
      const f = 0.031 * sin(t * 17) + 0.043 * cos(29 * t) + 0.027 * cos(68 * t);
      const cut = bell((t - 0.226) / 0.014) + bell((t - 0.567) / 0.026) + bell((t - 0.837) / 0.017);
      const u = lerp(left, right, t) - (0.14 + abs(v) * 0.27) * end;
      pt(
        u,
        h * (1 - 0.37 * end - 0.18 * cut) + f * 0.31,
        lipZ + v + f - 0.072 * end - 0.035 * cut,
        c,
        1 + f * 2.3 + 0.07 * sin(t * 51) - 0.57 * cut,
      );
    }
    if (row > sill) join(row - steps, row, steps, false);
  }
  stone(5.239, 0, 12.96, 0.249, 0.246, 0.369, kelp, apricot, 0.26);
  for (let i = 0; i < 13; i++) {
    const x = range(left, right - 0.19);
    stone(x, 0, 13.231, 0.178, range(0.08, 0.173), 0.125, trench, pick([jade, plum, 0xc58162]), 0.15, 7);
  }

  // Put flaking salt and forked hairline fractures on the face itself.
  // Sample the same triangles as the cut so a streak bends over every lip.
  for (const { base, n, columns, section } of walls) {
    function trace(u, v, offset) {
      const i = floor(u),
        j = floor(v),
        s = u - i,
        t = v - j;
      const a = base + i + j * n;
      const { nx, nz } = section(lerp(columns[i][0], columns[i + 1][0], s));
      const p = t > s ? [a, a + n, a + n + 1] : [a, a + 1, a + n + 1];
      const coord = (k) =>
        xyz[3 * p[0] + k] * (1 - max(t, s)) + xyz[3 * p[1] + k] * abs(t - s) + xyz[3 * p[2] + k] * min(t, s);
      return [coord(0) + offset * nx, coord(1), coord(2) + offset * nz];
    }
    for (let i = 2; i < n - 2; i++) {
      const [u, crack] = columns[i];
      const { y } = section(u);
      if (y < 0.61) continue;
      if (!crack && columns[i + 1][0] - u > 0.107 && random() < 0.72) {
        for (let k = 0; k < 4; k++) {
          const s = i + range(0.13, 0.88),
            t = range(6.63, 8.79);
          const w = range(0.033, 0.099),
            d = range(0.21, 0.59);
          const a = pt(...trace(s - w, t, 0.009), surf);
          pt(...trace(s, t + d, 0.01), shell);
          pt(...trace(s + w, t, 0.009), salt, 1.27);
          pt(...trace(s, t - d, 0.01), jade);
          quad(a, a + 3, a + 2, a + 1);
        }
        if (random() < 0.34) {
          const s = i + range(0.23, 0.77);
          const a = pt(...trace(s - 0.09, 7, 0.014), salt);
          pt(...trace(s + 0.12, 7, 0.014), salt);
          pt(...trace(s + 0.062, 6, 0.014), surf);
          pt(...trace(s - 0.034, 6, 0.014), surf);
          pt(...trace(s + 0.04, range(4.32, 5.57), 0.012), 0x539f94);
          quad(a, a + 3, a + 2, a + 1);
          faces.push(a + 3, a + 4, a + 2);
        }
      }
      if (crack !== 0 || columns[i - 1][1] || columns[i + 1][1] || random() > 0.135) continue;
      let s = i,
        previous;
      const start = pick([12, 16, 19]),
        end = start === 19 ? 14 : 9;
      for (let j = start; j >= end; j--) {
        const w = 0.015 + (0.097 * (j - end)) / (start - end);
        const a = pt(...trace(s - w, j, 0.011), ink);
        pt(...trace(s + w, j, 0.011), plum);
        if (previous !== undefined) quad(previous, a, a + 1, previous + 1);
        previous = a;
        if (j === start - 2) {
          const side = pt(...trace(s + 0.62, j - 0.52, 0.014), plum);
          pt(...trace(s + 0.63, j - 0.67, 0.014), ink);
          pt(...trace(s + 1.13, j - 1.12, 0.013), plum);
          faces.push(a, side, side + 1, side, side + 2, side + 1);
        }
        s = i + jitter(0.527);
      }
    }
  }

  // Seams of pale calcite break the keystone into smaller, inclined plates.
  for (const [u, v, h, r] of [
    [-0.51, -0.058, 2.49, 0.305],
    [-0.267, -0.097, 2.62, 0.244],
    [0.066, -0.137, 2.611, 0.292],
    [0.394, -0.096, 2.45, 0.282],
    [0.657, -0.101, 2.53, 0.248],
  ]) {
    stone(north.x + u, h, north.z + v, r, 0.371, r * 1.28, plum, apricot, 2 * u, 8);
  }
  cups(7.462, 2.812, 0.99, 0.976);
  coral(7.622, 2.757, 0.671, 0.628, 0.096);
  spray(8.419, 2.675, 0.914, 0.62);
  for (let i = 0; i < 3; i++)
    sweep(
      north.x,
      0.015,
      north.z + 0.231 + 0.122 * i,
      0.55 - 0.03 * i,
      0.124,
      0.046,
      3.053,
      i === 1 ? 0.026 : 0.012,
      i === 1 ? salt : surf,
    );

  // Small strata tongues soften the long, straight edges of the cuts.
  // Grey barnacles accumulate on the sheltered sides of orange fans.
  for (const [x, y, z, r] of [
    [1.16, 0.79, 14.7, 0.334],
    [1.232, 1.61, 12.13, 0.364],
    [1.36, 1.81, 10.31, 0.354],
    [1.969, 1.994, 9.221, 0.401],
    [4.007, 1.46, 8.91, 0.36],
    [4.08, 1.714, 5.083, 0.431],
    [5.009, 2.04, 3.29, 0.478],
    [6.37, 2.134, 1.167, 0.4],
    [9.608, 2.194, 1.27, 0.381],
    [11.153, 1.16, 2.57, 0.41],
    [12.782, 1.073, 4.68, 0.33],
    [13.897, 0.623, 6.67, 0.372],
    [14.032, 0.647, 11.69, 0.341],
    [12.666, 0.165, 13.923, 0.357],
    [10.27, 0.122, 13.834, 0.33],
    [7.239, 0.137, 13.979, 0.376],
    [5.562, 0.108, 15.907, 0.331],
    [2.571, 0.119, 15.881, 0.293],
    [8.147, 0.687, 8.91, 0.508],
    [8.447, 0.88, 9.86, 0.419],
    [9.938, 0.769, 7.312, 0.427],
  ]) {
    const v = min(r, edge(x, z, false) * 0.79);
    if (v < 0.13) continue;
    stone(x, y - 0.39, z, v, 0.64, v * 0.92, plum, pick([copper, 0xb56d53, 0x734150]), range(0, tau));
    if (random() < 0.59) cups(x, y + 0.191, z, v * 2.54);
    else lichen(x, y + 0.174, z, v * 2.67);
  }

  // Ribbed scallop impressions, red sea stars and scattered chips of
  // nacre. All are flush enough for a moving Strength rock to pass over.
  function scallop(x, z, r, q) {
    const first = count();
    for (const [size, h, c] of [
      [0.12, 0.012, plum],
      [0.46, 0.022, 0xf59164],
      [0.85, 0.019, shell],
      [1, 0.011, 0xe9815b],
    ]) {
      const row = count();
      for (let i = 0; i < 19; i++) {
        const a = q - 0.96 + (i * 1.92) / 18,
          k = size * r * (i % 2 ? 0.975 : 1.071);
        pt(x + k * cos(a), h + (i % 2 ? 0 : 0.004), z + k * sin(a), c, i % 2 ? 0.71 : 1.13);
      }
      if (row > first) join(row, row - 19, 19, false);
    }
  }
  function star(x, z, r, q) {
    const first = count();
    for (const [s, h, c] of [
      [1, 0.009, 0x933949],
      [0.84, 0.016, 0xf0522a],
      [0.53, 0.021, 0xff8748],
    ]) {
      const row = count();
      for (let i = 0; i < 20; i++) {
        const a = q + (tau * i) / 20,
          scale = s * r * [1, 0.462, 0.332, 0.439][i % 4] * (1 + 0.12 * cos(a));
        pt(x + scale * cos(a), h, z + scale * sin(a), c, 1 + 0.16 * cos(a));
      }
      if (row > first) join(row - 20, row, 20);
    }
    lid(first + 40, 20, pt(x, 0.026, z, 0xffb749));
    for (let i = 0; i < 5; i++) {
      const a = q + (tau * i) / 5;
      flake(x + 0.39 * r * cos(a), 0.024, z + 0.39 * r * sin(a), r * 0.127, r * 0.053, a, shell);
    }
  }
  for (const [x, z, r] of [
    [2.24, 10.42, 0.19],
    [3.136, 14.75, 0.145],
    [6.11, 15.098, 0.176],
    [4.94, 7.812, 0.165],
    [7.13, 6.53, 0.122],
    [6.01, 2.63, 0.192],
    [10.046, 3.135, 0.137],
    [10.294, 11.196, 0.174],
    [13.081, 12.844, 0.133],
    [11.763, 5.084, 0.157],
  ]) {
    star(x, z, r, range(0, tau));
    scallop(x + 0.199, z + 0.132, r * 0.77, 0.92);
    scallop(x - 0.22, z + 0.17, r * 0.66, -2.1);
  }
  for (let i = 0; i < 198; i++) {
    const x = range(1.56, 13.47),
      z = range(1.63, 15.39);
    const d = edge(x, z);
    if (d < 0.124 || d > 0.624 || drops.some((w) => hypot(x - w.x, z - w.z) < 0.741)) continue;
    const r = range(0.036, 0.128),
      a = range(0, tau);
    flake(x - 0.012, 0.009, z, r * 1.16, r * 0.74, a, 0x573f52);
    flake(x, 0.013, z, r, r * 0.648, a, pick([0xb4846b, 0xbe775c, 0x767373, 0x64465b]));
    flake(x + 0.46 * r, 0.017, z, r * 0.26, r * 0.14, a, 0xe3aa69);
    if (random() < 0.26) scallop(x + 0.081, z - 0.064, r * 1.164, a);
  }

  // Short projecting shelves under the fans bridge the spaces between
  // the rim of each pool and the fractured cap rock beside it.
  for (const [x, y, z, s, a] of gardens) {
    const r = min(0.337 * s, edge(x, z, false) * 0.67);
    stone(x - 0.034, y - 0.536 * s, z + 0.017, r, 0.59 * s, r * 0.88, plum, 0x876158, a, 8);
  }

  const source = new T.BufferGeometry();
  source.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
  source.setIndex(faces);
  source.computeVertexNormals();
  const normals = source.attributes.normal.array;
  const batches = new Map();
  for (let i = 0; i < faces.length; i += 3) {
    const a = faces[i] * 3,
      b = faces[i + 1] * 3,
      c = faces[i + 2] * 3;
    // Border fragments travel with the last occupied block.
    const cell = (k) =>
      max(0, min(k === 0 ? 2 : 3, floor(((xyz[a + k] + xyz[b + k] + xyz[c + k]) / 3 + 0.5) / 5)));
    const kind = i < groundEnd ? 1 : 0,
      key = [cell(0), cell(2), kind].join();
    if (!batches.has(key)) batches.set(key, { kind, p: [], n: [], c: [], ids: [], remap: new Map() });
    const chunk = batches.get(key);
    for (const idx of [a, b, c]) {
      if (!chunk.remap.has(idx)) {
        chunk.remap.set(idx, chunk.p.length / 3);
        for (let j = idx; j < idx + 3; j++) {
          chunk.p.push(xyz[j]);
          chunk.n.push(normals[j]);
          chunk.c.push(rgb[j]);
        }
      }
      chunk.ids.push(chunk.remap.get(idx));
    }
  }
  const material = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.91 });
  for (const { kind, p, n, c, ids } of batches.values()) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    g.setAttribute("normal", new T.Float32BufferAttribute(n, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
    g.setIndex(ids);
    const mesh = new T.Mesh(g, material);
    mesh.userData.fieldMaterial = kind;
    mesh.castShadow = !kind;
    mesh.receiveShadow = true;
    root.add(mesh);
  }
}
