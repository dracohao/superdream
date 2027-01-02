// The flooded berth under Seafloor Cavern, viewed from the Route 128 cleft.
export const name = "Underwater · Seafloor Cavern";
export const indoor = true;
// All four CheckStolenSub objects are invisible targets sharing one save flag.
// Zero suppresses the town rig fallback even though their graphic is 100.
export const actors = { 1: 0, 2: 0, 3: 0, 4: 0 };

export default function berth({ T, root, map, random }) {
  const { PI, cos, sin, abs, min, max, floor, round, exp, hypot, pow } = Math;
  const tau = PI * 2;
  const range = (a, b) => a + (b - a) * random();
  const angle = () => random() * tau;
  const pick = (a) => a[floor(random() * a.length)];
  const sq = (t) => t * t;
  const bell = (t) => exp(-t * t);
  const sat = (t) => min(1, max(t, 0));
  const smooth = T.MathUtils.smoothstep;
  const { x: exit, z: south } = map.warps[0];
  const left = map.events[0].x - 0.5,
    right = map.events[3].x + 0.5;
  const center = (left + right) / 2,
    lip = map.events[0].z + 0.5;
  const pigments = new Map();
  function paint(c) {
    if (c.isColor) return c;
    if (!pigments.has(c)) pigments.set(c, new T.Color(c));
    return pigments.get(c);
  }
  const mix = (a, b, t) => paint(a).clone().lerp(paint(b), sat(t));
  const glow = (c, k) => paint(c).clone().multiplyScalar(k);
  const ink = 0x121839,
    slate = 0x34446b,
    jade = 0x2986a1,
    mint = 0x96fdf8;
  const rust = 0x733548,
    brass = 0xf39a3c,
    cream = 0xffebaf,
    peach = 0xff7052;

  // The whole chamber fits the field lens. Keep the seabed and suspended
  // highlights in the non-shadow-casting ground pass, solids in the key pass.
  const stone = [[], [], []],
    sand = [[], [], []],
    blades = [[], [], []],
    motes = [[], [], []];
  let batch = stone;
  const count = () => batch[0].length / 3;
  function point(x, y, z, tint, light = 1) {
    const c = paint(tint);
    // Field.metal selects flexible vertices by their packed G > B > R.
    // Equalize turquoise highlights on hard edges before quantization.
    const b = batch !== blades && c.g > c.b && c.b > c.r ? c.g : c.b;
    batch[1].push(c.r * light, c.g * light, b * light);
    return batch[0].push(x, y, z) / 3 - 1;
  }
  function quad(a, b, c, d) {
    batch[2].push(a, b, c, a, c, d);
  }
  function join(lo, hi, n) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      quad(lo + i, hi + i, hi + j, lo + j);
    }
  }
  function cap(row, n, tip, reverse = false) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      if (reverse) batch[2].push(row + i, row + j, tip);
      else batch[2].push(row + i, tip, row + j);
    }
  }
  // Transport the ring frame along chain links and coral branches.
  function tube(nodes, n = 5) {
    const line = nodes.map(([x, y, z]) => new T.Vector3(x, y, z));
    let axis = new T.Vector3(0, 0, 1);
    for (let i = 0; i < nodes.length; i++) {
      const [x, y, z, r, c] = nodes[i],
        row = count();
      const t = (line[i + 1] || line[i])
        .clone()
        .sub(line[i - 1] || line[i])
        .normalize();
      if (abs(axis.dot(t)) > 0.98) axis.set(1, 0, 0);
      const v = axis.clone().cross(t).normalize();
      axis = t.clone().cross(v);
      for (let j = 0; j < n; j++) {
        const a = (tau * j) / n,
          u = r * cos(a),
          w = r * sin(a);
        point(
          x + axis.x * u + v.x * w,
          y + axis.y * u + v.y * w,
          z + axis.z * u + v.z * w,
          c,
          0.93 + 0.07 * cos(3 * a),
        );
      }
      if (i) join(row - n, row, n);
      if (i === nodes.length - 1 || (!i && n > 5)) cap(row, n, point(x, y, z, c), !i);
    }
  }

  // Trace the actual shelf, including the single-tile west pocket. Distance
  // from the solid tile edges controls the washed sand and gravel density.
  const rims = [];
  for (let z = 0; z < map.height; z++)
    for (let x = 0; x < map.width; x++) {
      if (map.solid(x, z)) continue;
      for (const [u, v] of [
        [0, 1],
        [0, -1],
        [-1, 0],
        [1, 0],
      ]) {
        if (map.solid(x + u, z + v)) rims.push([x + u * 0.5, z + v * 0.5, abs(v) * 0.5, abs(u) * 0.5]);
      }
    }
  function shore(x, z) {
    let d = 10;
    for (const [u, v, w, h] of rims) d = min(d, sq(max(0, abs(x - u) - w)) + sq(max(0, abs(z - v) - h)));
    return Math.sqrt(d);
  }
  // Slits in the roof. Project the same broken light across the talus,
  // silt and suspended dust. The animated caustic layer comes from DiveLight.
  function shaft(x, y, z) {
    const u = x - 0.52 * y + 0.48 * (z + 0.27 * y);
    const ray = (d) => 0.68 * bell(d / 0.52) + 0.34 * bell((d - 0.62) / 0.12) + 0.2 * bell((d + 0.81) / 0.19);
    return ray(u - 8.36) + 0.69 * ray(u - 11.58) + 0.38 * ray(u - 4.31);
  }
  function lace(x, z) {
    const a = x * 5.2 + 0.87 * sin(z * 4.6 - 0.6 * x),
      b = z * 6.4 + 0.91 * cos(x * 3.3 + z);
    const u = cos(a),
      v = cos(0.53 * a + 0.91 * b),
      w = cos(0.51 * a - 0.87 * b + 0.82);
    const edge = min(abs(u - v), abs(v - w), abs(w - u));
    return bell(edge * 5.3) * smooth(max(u, v, w), 0.19, 1);
  }
  function bed(x, z) {
    const a = x - exit;
    // Only descend beyond the warp and the back wall. The whole swim
    // apron, including all four submarine interaction approaches, is level.
    return (
      -smooth(z, south + 0.54, south + 3.34) * (2.1 + 1.2 * bell(a / 1.1)) -
      3.6 * (1 - smooth(z, -0.68, 2.55))
    );
  }
  function limestone(x, z) {
    const beam = shaft(x, 0, z);
    const patch = sin(3.1 * x + 1.57 * z) * cos(z * 3.27 - x * 0.5) + 0.35 * sin(10 * x - 8.3 * z);
    const warp = bell((x - exit) / 0.57) * smooth(z, south - 0.46, south + 0.6);
    const open =
      x >= 0 && z >= 0 && x < map.width - 0.5 && z < map.height - 0.5 && !map.solid(round(x), round(z));
    const d = (open ? 1 : -1) * shore(x, z) + 0.081 * patch + 0.52 * warp;
    const sill = smooth(x, left - 0.28, left + 0.13) * (1 - smooth(x, right - 0.13, right + 0.28));
    const base = mix(0x203857, 0x4293a3, smooth(d, -0.73, 0.09));
    const c = base.lerp(paint(0xffce87), smooth(d, -0.04, 1.04) * (0.77 + 0.12 * patch));
    const pool = sill * (1 - smooth(z, lip - 0.58, lip + 0.13));
    // The dock cuts into blue water. Let the split roof light catch the
    // far side of the cut and carry down the apron in two unequal strokes.
    c.lerp(paint(0x104467), pool * 0.96);
    c.multiplyScalar(1 - 0.52 * pool);
    c.add(glow(0x30cddd, pool * beam * 0.32 * (1 - smooth(z, lip - 0.97, lip))));
    c.lerp(paint(0x53efe9), warp * 0.88);
    const wave = sin(17 * z + 1.6 * sin(2 * x + 0.57 * z) + 0.7 * patch + 3 * x);
    c.multiplyScalar(
      (0.67 + 0.077 * patch + 0.34 * beam + 0.045 * wave + 0.081 * pow(max(0, wave), 5)) *
        range(0.945, 1.055),
    );
    c.add(glow(0x97f5f9, (beam * 0.23 + (0.052 + 0.24 * beam) * lace(x, z)) * smooth(d, -0.72, 0.34)));
    // Barnacle line at the shear and pools from the two amber marker lamps.
    c.add(glow(0xffd998, 0.38 * bell((z - lip + 0.09 * patch) / 0.09) * sill));
    for (const u of [left - 0.48, right + 0.48])
      c.add(glow(0xff9324, 0.93 * exp(-2.58 * (sq(x - u) + sq(z - lip + 0.34)))));
    return c.multiplyScalar(0.16 + 0.84 * smooth(z, 1.32, 3.5) * (1 - smooth(z, south + 0.64, south + 2.4)));
  }
  batch = sand;
  // Concentrate samples at the apron, then spread them into the deep rock.
  const xs = [-18, -6, -1, 0, 1],
    zs = [-34, -9, -4, -1, 0.73, 2.25];
  for (let i = 0; i <= 108; i++) xs.push(2 + i / 12);
  for (let i = 0; i <= 78; i++) zs.push(2.5 + i / 12);
  xs.push(12, 13, 15, 19, 32);
  zs.push(9.5, 10, 11, 12, 15, 24);
  for (let j = 0; j < zs.length; j++)
    for (let i = 0; i < xs.length; i++) {
      const x = xs[i] + range(-0.012, 0.012),
        z = zs[j] + range(-0.012, 0.012);
      const k = point(x, bed(x, z), z, limestone(x, z)),
        n = xs.length;
      if (i && j) quad(k - n - 1, k - 1, k, k - n);
    }
  batch = stone;

  // Jointed pillow basalt. A common fracture runs through the skirt and
  // shoulder, interrupted by a narrow seam of lighter calcite. Cut the
  // buried faces cheaply, spend the extra bevel on the exposed shelves.
  const cuts = [
    [-0.21, 0.92, 0.25],
    [0.17, 1, 0.45],
    [0.47, 0.96, 0.62],
    [0.6, 0.89, 0.61],
    [0.66, 0.95, 0.85],
    [0.8, 0.92, 0.78],
    [0.955, 0.77, 0.98],
    [1, 0.52, 1.06],
  ];
  const chips = [
    [-0.22, 0.86, 0.44],
    [0.38, 1, 0.72],
    [0.88, 0.74, 1],
  ];
  const grit = [
    [-0.18, 1, 0.51],
    [0.68, 0.76, 1],
  ];
  function rock(x, y, z, w, h, d, c = slate, yaw = 0, detail = 1) {
    const distant = h > 2.9 && abs(x - center) > 5;
    const n = detail ? (distant ? 8 : 11) : h < 0.05 || distant ? 5 : h > 0.14 ? 8 : 6;
    const phase = angle(),
      shear = range(-0.17, 0.17),
      dip = range(-0.13, 0.13);
    const ca = cos(yaw),
      sa = sin(yaw),
      light = range(0.77, 1.13);
    const crown = detail ? mix(c, 0x53bac5, range(0.055, 0.18)) : paint(c);
    const profile = detail ? cuts : h < 0.05 ? grit : chips;
    let last;
    for (const [t, r, k] of profile) {
      if (distant && (t === 0.6 || t === 0.8)) continue;
      const row = count();
      for (let i = 0; i < n; i++) {
        const a = (tau * i) / n + 0.17 * phase;
        const notch = 0.096 * cos(3 * a + phase) + 0.067 * sin(5 * a - phase) + 0.035 * sin(4 * a + t * 4);
        const u = w * ((r + notch) * cos(a) + shear * t);
        const v = d * (r + 0.77 * notch) * sin(a);
        const X = x + u * ca - v * sa,
          Z = z + v * ca + u * sa;
        const Y = y + h * (t + r * (dip * cos(a) + notch * 0.49));
        const tint = detail ? mix(ink, crown, 0.18 + 0.82 * sat(t * 1.1)) : paint(c);
        if (detail) {
          const wash =
            bell((z - 3.1) / 2.75) *
            smooth(abs(x - center), 1.8, 3.2) *
            (1 - smooth(abs(x - center), 4.1, 6.2));
          if (t === 0.66) tint.lerp(paint(0x98d1df), 0.19 + 0.32 * wash);
          if (t > 0.8) tint.lerp(paint(0xbadacc), wash * (0.18 + 0.15 * cos(a + phase)));
          if (t === 0.6) tint.multiplyScalar(0.54);
          const wet = shaft(X, Y, Z);
          tint.add(
            glow(0x5bd5fc, (0.025 + 0.17 * wet + 0.12 * lace(X - 0.52 * Y, Z + 0.27 * Y)) * sat(t + 0.2)),
          );
        }
        point(X, Y, Z, tint, k * light * (1 + 0.8 * notch + 0.14 * cos(6 * a + phase)));
      }
      if (last !== undefined) join(last, row, n);
      last = row;
    }
    cap(last, n, point(x + w * shear * ca, y + h * 1.036, z + w * shear * sa, detail ? crown : c, light));
  }

  // A sunken gallery beyond the arch. Light streaks are cut into the far
  // face, so there are no transparent sheets between the eye and the hero.
  const columns = 112;
  for (let j = 0; j <= 22; j++)
    for (let i = 0; i <= columns; i++) {
      // Carry the top of the cut past the tall phone lens from the north row.
      const x = -1 + (15 * i) / columns,
        y = -4.2 + 0.52 * j + 0.74 * max(0, j - 18);
      const z = -1.03 - 0.037 * sq(x - center) + 0.21 * cos(2.41 * x + y * 0.66) + 0.097 * sin(6 * x - y);
      const sun = x - 0.53 * y + 0.24 * z + 0.08 * sin(2.3 * x + 0.73 * y);
      const light =
        0.98 * bell((sun - 7.64) / 1.76) +
        0.53 * bell((sun - 5.32) / 0.32) +
        0.27 * bell((sun - 4.62) / 0.1) +
        0.38 * bell((sun - 8.88) / 0.15);
      const c = mix(0x0d244d, 0x16b6cf, light * 0.63);
      c.add(glow(mint, light * 0.73 * bell((y + 0.6) / 3.31)));
      const id = point(x, y, z, c, (0.9 + 0.1 * cos(5 * sun)) * (0.35 + 0.65 * bell(y / 4.55)));
      if (i && j) quad(id - columns - 2, id - columns - 1, id, id - 1);
    }
  // Stagger the far silhouettes and vary their pitch, like broken teeth.
  for (let i = 0; i < 36; i++) {
    const x = range(-5, 18),
      z = range(-1.2, 0.47);
    const top = range(-2.8, -1.23) + min(5.9, 0.27 * sq(x - center));
    rock(x, -3.72, z, range(0.3, 1.29), top + 3.72, range(0.4, 0.95), pick([ink, slate, 0x164571]), 0.32, 0);
  }
  // The roof has collapsed over the middle of the dock. A single swept
  // stone rib frames the blue shaft, well behind both rows of the berth.
  const arc = ([u, r, d]) => {
    const a = u * PI;
    return [
      center + (3.33 + r) * cos(a) - 0.46 * sin(a),
      -0.63 + (3.61 + r) * sin(a),
      1.22 + d + 0.34 * sin(3 * a - 0.61) + 0.23 * cos(a),
    ];
  };
  // Radius, forward relief, exposed stone and lime deposit. The two
  // narrow returns are chipped strata in the same continuous surface.
  const vault = [
    [-0.53, -0.39, 0.03, 0, 0.53],
    [-0.57, 0.25, 0.08, 0, 0.29],
    [-0.44, 0.49, 0.25, 0.04],
    [-0.11, 0.66, 0.23, 0.09],
    [0.04, 0.71, 0.72, 0.83],
    [0.19, 0.57, 0.17, 0.17],
    [0.23, 0.63, 0.44, 0.56],
    [0.35, 0.57, 0.29, 0.33],
    [0.56, 0.36, 0.12, 0.08],
    [0.61, 0.43, 0.61, 0.71],
    [0.76, 0.26, 0.36, 0.53],
    [0.84, -0.28, 0.09, 0.21],
    [0.53, -0.79, 0.03, 0],
    [-0.24, -0.84, 0.02, 0],
  ];
  for (let j = 0; j <= 40; j++) {
    const u = j / 40,
      fac = 0.19 * sin(31 * u) + 0.095 * cos(73 * u) + range(-0.084, 0.084);
    const first = count();
    // Keep the intrados fixed. A broken limestone crest rises on the
    // west haunch and wears down to a thin lip under the roof slit.
    const ridge =
      0.46 * bell((u - 0.69) / 0.083) - 0.29 * bell((u - 0.47) / 0.057) + 0.21 * bell((u - 0.28) / 0.046);
    const wash = (0.46 + 0.29 * sin(u * 21) + 0.21 * cos(u * 39)) * sin(u * PI);
    for (const [r, d, stoneTone, lime, reflected = 0.084] of vault) {
      const wear = smooth(r, 0.06, 0.76);
      const [x, y, z] = arc([u, r + fac + ridge * wear, d + 0.52 * fac + 0.08 * wear * sin(61 * u + 5 * r)]);
      const c = mix(ink, 0x4d9da7, stoneTone);
      c.add(glow(mint, reflected * (0.61 + shaft(x, y, z))));
      c.lerp(paint(0xd6e2ca), wash * lime);
      point(x, y, z, c, (0.83 + 0.24 * sin(u * 23) + fac) * (0.55 + 0.45 * sin(u * PI)));
    }
    if (j) join(first, first - vault.length, vault.length);
  }
  for (let i = 0; i < 20; i++) {
    const u = range(0.14, 0.86),
      [x, y, z] = arc([u, -0.39, range(-0.32, 0.24)]);
    const h = range(0.19, 0.84) * (1 - 0.46 * sin(u * PI)),
      r = h * range(0.17, 0.41);
    tube(
      [
        [x - 0.24 * h, y - h, z, 0.015, mint],
        [x - 0.09 * h, y - 0.23 * h, z, r * 0.77, 0x22597a],
        [x, y + 0.19, z, r, ink],
      ],
      6,
    );
  }

  // Inner collision edge first, then progressively darker ribs outside it.
  // Keep the southern lip below the camera's line to z=7, even at the ends.
  const shelves = [
    [1.34, 5.97, 1.08, 1.18, 1.19],
    [2.23, 4.57, 1.15, 1.55, 0.94],
    [3.31, 3.29, 1.12, 1.19, 0.91],
    [3.58, 2.17, 1.29, 2.46, 1.18],
    [4.47, 1.55, 0.83, 1.55, 1.01],
    [5.25, 1.85, 0.91, 0.52, 0.59],
    [6.54, 1.81, 1.04, 0.43, 0.69],
    [7.91, 1.73, 0.96, 0.63, 0.72],
    [8.72, 1.34, 0.83, 1.28, 1.19],
    [9.88, 2.01, 1.42, 2.81, 1.27],
    [9.84, 3.19, 1.35, 1.09, 0.88],
    [11.14, 4.82, 1.32, 1.24, 1.48],
    [10.76, 6.07, 1.05, 0.81, 1.36],
    [10.9, 7.26, 1.36, 0.65, 1.09],
    [1.88, 7.56, 1.63, 0.53, 1.06],
    [3.14, 8.23, 0.91, 0.54, 0.99],
    [4.41, 8.45, 1.18, 0.46, 0.94],
    [5.03, 8.98, 0.67, 0.68, 1.49],
    [7.47, 8.58, 1.03, 0.57, 1.16],
    [8.88, 8.55, 1.07, 0.49, 1.03],
    [9.46, 9.24, 1.52, 1.05, 1.4],
    [3.44, 9.87, 1.55, 0.98, 1.38],
  ];
  const basalt = [0x41436b, 0x314376, 0x285583, 0x32586e, 0x504873];
  for (const [x, z, w, h, d] of shelves) {
    const y = bed(x, z) - 0.34;
    rock(x, y, z, w, h - y, d, pick(basalt), range(-0.17, 0.17));
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 19; i++) {
      const z = range(-2, 11),
        x = center + s * (6.34 + 1.75 * random() - 0.033 * sq(z - 5));
      const h = min(range(1.37, 3.83) + 0.24 * (5 - z), s > 0 && z > 4 ? (x - 9.38) * 0.54 : 5);
      rock(x, -1.84, z, range(0.94, 1.84), h + 1.84, range(1, 1.92), pick(basalt), angle());
    }
    for (let i = 0; i < 50; i++) {
      const z = range(-10, 16),
        x = center + s * range(8.56, 17);
      const w = range(1.44, 3),
        h = min(range(4, 9), s > 0 && z > 3.9 ? 3.47 + (x - 10) * 0.54 : 9);
      rock(x, -3.47, z, w, h, range(1.04, 2.47), pick([ink, slate, 0x22315b]), angle(), 0);
    }
    for (let i = 0; i < 12; i++) {
      const z = range(10.3, 13),
        x = exit + s * range(1.87, 6.13);
      rock(x, -3.25, z, range(0.62, 1.68), range(3.1, 4.9), range(0.89, 1.66), pick(basalt), angle());
    }
  }
  // Individual toes on the stepped corners, with a V-shaped throat at 224.
  const toes = [
    [2.05, 6, 0.46, 0.56, 0.6],
    [2.8, 4.97, 0.59, 0.61, 0.48],
    [3.11, 4.6, 0.38, 0.43, 0.84],
    [2.99, 7.02, 0.54, 0.42, 0.46],
    [3.68, 7.97, 0.65, 0.32, 0.47],
    [4.74, 7.99, 0.71, 0.28, 0.44],
    [5.24, 8.21, 0.29, 0.36, 0.73],
    [6.91, 8.22, 0.44, 0.37, 0.71],
    [7.86, 8.03, 0.88, 0.3, 0.51],
    [9.23, 7.99, 0.8, 0.32, 0.43],
    [10.1, 7.03, 0.54, 0.41, 0.74],
    [10, 5.62, 0.49, 0.67, 1.13],
    [9.61, 4.02, 0.43, 0.42, 0.44],
    [4.06, 3.12, 0.4, 0.51, 0.77],
    [9.02, 3, 0.48, 0.57, 0.82],
  ];
  for (const [x, z, w, h, d] of toes) rock(x, -0.15, z, w, h + 0.15, d, pick(basalt), 0.06);

  // The paired lamps, their sea-worn capstans and the short retaining
  // chains are outside the four-tile hull envelope. No flag-dependent
  // geometry or shadow occupies the empty berth.
  const enamel = 0x203050,
    bronze = 0xa05c39,
    gilt = glow(0xffbf56, 1.58);
  function lathe(x, y, z, profile, n = 12) {
    let last;
    for (const [dy, r, c] of profile) {
      const row = count();
      for (let j = 0; j < n; j++) {
        const a = ((j + 0.5) * tau) / n;
        point(x + r * cos(a), y + dy, z + r * sin(a), c, 0.93 + 0.07 * sin(a * 3));
      }
      if (last !== undefined) join(last, row, n);
      last = row;
    }
    const [dy, , c] = profile.at(-1);
    cap(last, n, point(x, y + dy, z, c));
  }
  function mooring(x, z, sign) {
    const foot = 0x4b6578,
      black = 0x171836;
    lathe(x, 0, z, [
      [-0.08, 0.388, ink],
      [0.081, 0.395, slate],
      [0.137, 0.356, foot],
      [0.14, 0.265, ink],
      [0.243, 0.261, bronze],
      [0.269, 0.251, gilt],
      [0.281, 0.192, black],
      [0.58, 0.19, enamel],
      [0.606, 0.244, bronze],
      [0.675, 0.255, gilt],
      [0.71, 0.23, cream],
      [0.725, 0.202, enamel],
      [0.746, 0.17, black],
    ]);
    // Bolt heads in the base and a cleat through the neck.
    for (let j = 0; j < 6; j++) {
      const a = (j * tau) / 6;
      lathe(
        x + 0.313 * cos(a),
        0.132,
        z + 0.313 * sin(a),
        [
          [0, 0.033, ink],
          [0.035, 0.029, gilt],
        ],
        5,
      );
    }
    tube(
      [
        [-0.344, 0.056, brass],
        [-0.31, 0.072, gilt],
        [-0.24, 0.049, bronze],
        [0.24, 0.049, bronze],
        [0.31, 0.072, gilt],
        [0.344, 0.056, brass],
      ].map(([dx, r, c]) => [x + dx, 0.445 + 0.12 * abs(dx), z, r, c]),
      8,
    );
    // Fluted, hot-centered amber glass with a caged visor.
    const amber = glow(0xff8823, 2.4),
      flame = glow(0xffc85a, 2.48);
    lathe(x, 0.74, z, [
      [0, 0.151, brass],
      [0.044, 0.161, amber],
      [0.156, 0.173, flame],
      [0.277, 0.146, amber],
      [0.285, 0.202, bronze],
      [0.318, 0.21, gilt],
      [0.343, 0.192, enamel],
      [0.401, 0.135, foot],
      [0.413, 0.111, gilt],
      [0.419, 0.092, bronze],
      [0.442, 0.081, amber],
      [0.461, 0.049, flame],
    ]);
    for (let i = 0; i < 4; i++) {
      const a = i * PI * 0.5 + 0.31;
      tube(
        [
          [0.74, 0.153],
          [0.88, 0.18],
          [1.04, 0.15],
        ].map(([y, r]) => [x + r * cos(a), y, z + r * sin(a), 0.0145, bronze]),
        5,
      );
    }
    const links = 14;
    for (let k = 0; k < links; k++) {
      const t = k / (links - 1),
        roll = k % 2 ? 1.21 : -0.22,
        loop = [];
      const cx = x + sign * (-0.275 + 0.55 * t),
        cy = 0.48 + 0.97 * t - 0.86 * t * (1 - t),
        cz = z - 1.52 * t;
      const tangent = new T.Vector3(sign * 0.55, 0.11 + 1.72 * t, -1.52).normalize();
      const side = new T.Vector3(1.52, 0, sign * 0.55).normalize().applyAxisAngle(tangent, roll);
      for (let i = 0; i <= 8; i++) {
        const a = (i * tau) / 8,
          u = 0.111 * cos(a),
          v = 0.051 * sin(a);
        loop.push([
          cx + tangent.x * u + side.x * v,
          cy + tangent.y * u + side.y * v,
          cz + tangent.z * u + side.z * v,
          0.019,
          i <= 4 ? 0xffb361 : bronze,
        ]);
      }
      tube(loop, 5);
    }
  }
  mooring(left - 0.48, lip - 0.43, -1);
  mooring(right + 0.48, lip - 0.43, 1);

  // Root each colony on the folded rock. Freeze the surface before growing
  // overlapping fans so one plant can't accidentally root on its neighbour.
  const reef = new T.BufferGeometry();
  reef.setAttribute("position", new T.Float32BufferAttribute(stone[0], 3));
  reef.setIndex(stone[2]);
  const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  const substrate = new T.Mesh(reef, material);
  const probe = new T.Raycaster(new T.Vector3(), new T.Vector3(0, -1, 0));
  function perch(x, z) {
    probe.ray.origin.set(x, z < 2.5 ? 1.65 : 9, z);
    return max(bed(x, z), probe.intersectObject(substrate, false)[0]?.point.y ?? -9);
  }

  // Folded laminae: a pale keel, darker reverse, curling edges and a
  // common lean towards the exit. Even the shade at the root packs G>B>R.
  function kelp(x, z, size, leaves = 8) {
    const y = perch(x, z) - 0.055;
    const phase = angle(),
      base = 0x095749,
      mid = pick([0x14af85, 0x169875, 0x29c898]);
    for (let i = 0; i < leaves; i++) {
      const a = phase + i * 2.4,
        spread = range(0.18, 0.61),
        bend = range(-0.86, 0.86);
      const h = size * (1.24 - spread) * range(0.75, 1.21),
        w = size * range(0.06, 0.117);
      const tip = pick([0x77f5b0, 0x58f2be, 0x96ffc7]),
        ripple = angle();
      let prev;
      for (let j = 0; j <= 7; j++) {
        const t = j / 7,
          turn = a + bend * t + 0.21 * sin(5 * t + ripple),
          ca = cos(turn),
          sa = sin(turn);
        const d = size * (0.046 + spread * t ** 1.44 + 0.061 * t * sin(7 * t + ripple));
        const r = w * (0.09 + 0.92 * sin(PI * pow(t, 1.19)) ** 0.68) * (0.89 + 0.14 * sin(t * 11 + ripple));
        const c = t < 0.64 ? mix(base, mid, t / 0.64) : mix(mid, tip, (t - 0.64) / 0.36);
        const row = count();
        for (const side of [-1, 0, 1]) {
          const u = d + 0.36 * r * abs(side),
            v = r * side;
          point(
            x + u * ca - v * sa + 0.091 * size * sin(5 * t) * t,
            y + h * (t - 0.27 * spread * t ** 4) + v * 0.36 * cos(t * 6 + a),
            z + u * sa + v * ca + 0.091 * h * t * t,
            c,
            side === 0 ? 1.16 : side === 1 ? 0.69 : 0.82,
          );
        }
        if (j) for (let l = 0; l < 2; l++) quad(prev + l, prev + l + 1, row + l + 1, row + l);
        prev = row;
      }
    }
  }
  batch = blades;
  for (const [x, z, s] of [
    [1.14, 4.04, 1.61],
    [1.74, 5.51, 0.72],
    [2.04, 6.48, 0.78],
    [2.88, 5.16, 0.39],
    [3.1, 4.07, 0.78],
    [3.64, 3.64, 0.52],
    [4.13, 3.08, 0.53],
    [4.86, 1.94, 0.77],
    [5.7, 1.82, 0.69],
    [7.44, 1.86, 0.57],
    [8.18, 1.6, 1],
    [9.25, 3.35, 0.73],
    [9.52, 4.13, 0.59],
    [10.15, 5.44, 0.84],
    [10.24, 6.37, 0.68],
    [11.44, 5.87, 1.16],
    [11.67, 3.45, 1.38],
    [11.01, 7.58, 0.91],
    [9.69, 7.83, 0.44],
    [8.39, 8.4, 0.51],
    [6.91, 8.61, 0.54],
    [5.01, 8.48, 0.47],
    [3.93, 8.19, 0.4],
    [2.68, 7.51, 0.56],
    [1.38, 7.78, 0.83],
    [0.52, 8.77, 1.23],
    [3.11, 9.52, 0.91],
    [8.42, 9.9, 1.09],
  ])
    kelp(x, z, s, s > 0.6 ? 10 : 7);
  batch = stone;

  // Fire coral: each fork grows from its parent branch in a fluted fan.
  // The broad scallop follows the key, with small cream buds at the tips.
  const vermilion = [0x8e1d49, glow(0xff3432, 2.16), glow(0xff9948, 2.4)];
  const rose = [0x632b69, glow(0xff4988, 2.32), glow(0xffcc98, 2.2)];
  function coral(x, z, size, yaw, palette) {
    const y = perch(x, z) - 0.084;
    const [base, flush, tip] = palette;
    const broad = cos(yaw),
      narrow = sin(yaw);
    const bud = (u, v, w, r, c) => [
      x + size * (u * broad - w * narrow),
      y + size * v,
      z + size * (u * narrow + w * broad - 0.26 * v),
      size * r,
      c,
    ];
    const branch = (t, a) => t * (sin(a) * 0.74 + 0.09 * sin(6 * t + a));
    const arms = size > 0.77 ? 9 : 6;
    for (let i = 0; i < arms; i++) {
      const a = (i / (arms - 1) - 0.5) * 2.76 + range(-0.11, 0.11);
      const h = range(0.83, 1.15),
        s = range(-0.16, 0.16),
        v = (t) => 0.09 + t * h * (0.37 + 0.57 * cos(a));
      const joint = (t, r, c) => bud(branch(t, a), v(t), s * t, r, c);
      tube([
        bud(0, -0.03, 0, 0.064, base),
        joint(0.31, 0.05, mix(base, flush, 0.35)),
        joint(0.6, 0.039, flush),
        joint(0.85, 0.032, flush),
        joint(0.97, 0.027, tip),
        joint(1, 0.014, cream),
      ]);
      for (const t of [0.31, 0.6, 0.85]) {
        const sign = random() > 0.5 ? 1 : -1,
          u = branch(t, a),
          dy = v(t),
          length = range(0.11, 0.27);
        const dx = sign * range(0.067, 0.159),
          w = s * t + range(-0.098, 0.098);
        tube(
          [
            joint(t, 0.027, flush),
            bud(u + dx, dy + length * 0.36, w, 0.023, flush),
            bud(u + dx * 1.22, dy + length * 0.86, w, 0.018, tip),
            bud(u + dx * 1.19, dy + length, w, 0.009, cream),
          ],
          4,
        );
      }
    }
  }
  for (const [x, z, s, a, tint] of [
    [1.22, 6.22, 1.32, -0.48, rose],
    [2.52, 4.93, 1.18, 0.48, vermilion],
    [3.78, 3.12, 0.71, -0.26, rose],
    [5.13, 1.85, 0.62, 0.21, vermilion],
    [7.89, 1.99, 0.76, -0.22, rose],
    [9.72, 3.37, 1.45, -0.47, vermilion],
    [10.41, 6.12, 0.93, 0.65, rose],
    [11.9, 7.64, 1.28, -0.35, vermilion],
    [8.99, 8.63, 0.78, 0.1, vermilion],
    [3.02, 8.42, 0.74, 0.18, rose],
    [1.22, 8.8, 1.11, -0.22, vermilion],
  ])
    coral(x, z, s, a, tint);

  // Shelves of lettuce coral. The undersides curl back into the host and a
  // fine, scalloped rim catches the light around a darker, shallow bowl.
  function plate(x, y, z, r, tilt, tint) {
    const p = angle(),
      n = 12;
    const [heart, edge] = tint;
    let last;
    for (const [w, h, c] of [
      [0.29, -0.38, ink],
      [0.88, -0.052, heart],
      [1, 0.07, edge],
      [0.87, 0.069, mix(heart, edge, 0.42)],
      [0.41, 0.016, heart],
    ]) {
      const row = count();
      for (let i = 0; i < n; i++) {
        const a = (i * tau) / n,
          wave = sin(a * 5 + p),
          l = w * (1 + 0.069 * wave + 0.13 * cos(3 * a));
        const u = l * cos(a),
          v = l * sin(a);
        point(
          x + r * u,
          y + r * (h + tilt * u - 0.21 * v + 0.061 * wave * w + 0.072 * cos(2 * a) * w),
          z + 0.74 * r * v,
          c,
          0.9 + 0.17 * wave + 0.07 * u,
        );
      }
      if (last !== undefined) join(last, row, n);
      last = row;
    }
    cap(last, n, point(x, y - 0.051 * r, z, heart, 0.64));
  }
  const terracotta = [glow(0xf45539, 1.49), glow(0xffda6c, 2.27)];
  const iris = [0x833979, glow(0xff98ba, 2.01)];
  const lagoon = [0x146595, glow(0x63ecff, 1.49)];
  for (const [x, z, r, palette] of [
    [1.1, 5.62, 0.43, iris],
    [2.76, 4.94, 0.39, terracotta],
    [3.3, 3.88, 0.36, lagoon],
    [2.02, 6.13, 0.32, lagoon],
    [1.83, 7.49, 0.4, terracotta],
    [4.09, 8.26, 0.29, iris],
    [5.12, 8.99, 0.29, lagoon],
    [7.49, 8.24, 0.33, terracotta],
    [8.13, 9.14, 0.48, iris],
    [9.92, 7.86, 0.29, lagoon],
    [10.14, 5.51, 0.35, iris],
    [10.69, 4.41, 0.57, terracotta],
    [11.45, 6.91, 0.44, iris],
    [9.27, 3.48, 0.38, lagoon],
    [6.98, 2.02, 0.29, iris],
    [5.48, 2.06, 0.26, lagoon],
    [3.08, 2.91, 0.52, terracotta],
    [10.29, 2.74, 0.43, iris],
  ]) {
    const y = perch(x, z);
    for (let k = 0; k < 4; k++) {
      const u = [-0.62, 0.63, -0.15, 0.14][k],
        v = [-0.07, 0.34, 0.84, -0.15][k];
      plate(x + u * r, y + (0.07 * k - 0.14) * r, z + v * r, r * range(0.55, 0.99), -0.35 * u, palette);
    }
  }

  // Hollow trumpet sponges. Follow the lip all the way into the throat.
  function sponge(x, y, z, h, r, a) {
    const n = 8;
    let last;
    for (const [t, w, c] of [
      [0, 0.65, rust],
      [0.6, 0.83, glow(0xff7421, 1.7)],
      [0.9, 1.04, gilt],
      [1, 0.96, glow(cream, 2.32)],
      [0.98, 0.63, brass],
      [0.67, 0.47, 0x470f39],
    ]) {
      const row = count();
      for (let j = 0; j < n; j++) {
        const b = (j * tau) / n,
          s = r * w * (1 + 0.081 * cos(3 * b + a));
        point(
          x + s * cos(b) + h * 0.29 * t * t * cos(a),
          y + t * h + s * (0.23 * cos(b + a) - 0.37 * sin(b)),
          z + s * sin(b) + h * 0.29 * t * t * sin(a),
          c,
          0.85 + 0.15 * sin(3 * b),
        );
      }
      if (last !== undefined) join(last, row, n);
      last = row;
    }
    cap(last, n, point(x + 0.13 * h * cos(a), y + h * 0.53, z + 0.13 * h * sin(a), ink));
  }
  for (const [x, z, h] of [
    [2.95, 4.54, 0.62],
    [1.83, 6.35, 0.52],
    [2.89, 7.16, 0.41],
    [3.57, 8.54, 0.53],
    [4.87, 8.06, 0.39],
    [6.9, 8.23, 0.39],
    [8.62, 8.24, 0.41],
    [10.03, 6.73, 0.52],
    [10.28, 4.76, 0.72],
    [9.32, 3.71, 0.57],
    [7.67, 2.17, 0.37],
    [5.79, 2.12, 0.33],
    [1.33, 4.47, 0.68],
    [11.57, 6.06, 0.49],
    [0.64, 7.63, 0.68],
  ]) {
    const y = perch(x, z) - 0.12 * h;
    for (let j = 0; j < (x < 2 || h < 0.48 ? 3 : 6); j++) {
      const a = j * 2.4,
        d = j === 0 ? 0 : 0.27 * h;
      sponge(
        x + cos(a) * d,
        y,
        z + sin(a) * d,
        h * (j === 0 ? 1 : range(0.44, 0.9)),
        h * range(0.125, 0.21),
        a,
      );
    }
  }

  // Fingertips of the more distant reef break up the shaft in the arch.
  for (let i = 0; i < 15; i++) {
    const x = range(4, 9),
      h = range(-1.3, 0.06) + 0.21 * sq(x - center);
    const r = range(0.1, 0.46),
      z = range(-0.71, 0.19);
    tube(
      [
        [x, -3.32, z, r * 1.27, ink],
        [x - 0.14, h - 1.05, z, r, 0x203965],
        [x + 0.07, h - 0.23, z, r * 0.6, 0x146491],
        [x - 0.04, h, z, r * 0.23, 0x3a8eac],
      ],
      6,
    );
  }
  for (let i = 0; i < 33; i++) {
    const x = range(left, right),
      r = range(0.082, 0.27);
    rock(x, -0.051, 2.45 - r, r * 1.48, r * 1.04, r * 0.93, pick(basalt), 0, 0);
  }

  // Scale cues on the sand. Half-embedded grit collects in drifts, with
  // only a few pale fragments left in the fast current down the middle.
  const shell = [0xf09471, cream, 0xffc488, 0xffeece, 0x8fd2da];
  const gravel = [0x4a7497, 0x53658d, 0x617b8a, 0x97adad, 0x4fa5a9, 0xc29582];
  for (let j = 0; j < 196; j++) {
    const x = range(2.4, 9.74),
      z = range(4.46, 7.67);
    if (shore(x, z) > 0.36 && random() < 0.84) continue;
    for (let i = 0; i < 6; i++) {
      const u = x + range(-0.34, 0.34),
        v = z + range(-0.18, 0.18);
      if (map.solid(round(u), round(v)) || hypot(u - exit, v - south) < 0.46) continue;
      const rim = smooth(shore(u, v), 0.02, 0.51),
        r = (0.017 + 0.107 * random() ** 3) * (1 - 0.64 * rim);
      const tint = pick(random() < 0.32 + 0.51 * rim ? shell : gravel);
      rock(u, 0, v, r, r * 0.31, r * range(0.46, 0.92), tint, angle(), 0);
    }
  }
  // Replace the hard outline of the pocket with small shell-encrusted
  // rocks. Keep them behind the edge of the sand, even at the warp.
  for (let i = 0; i < rims.length; i++) {
    const [x, z, w] = rims[i];
    if ((z === lip && x > left && x < right) || (x === exit && z > south)) continue;
    const sign = w ? (z > 6 ? 1 : -1) : x > center ? 1 : -1;
    for (let j = 0; j < 8; j++) {
      const t = range(-0.29, 0.29),
        r = range(0.065, 0.197),
        d = sign * (r * 1.14 + 0.022);
      const u = x + (w ? t : d),
        v = z + (w ? d : t);
      if (u > left - 0.22 && u < right + 0.22 && v < lip + 0.22) continue;
      rock(u, 0, v, r, r * range(0.47, 1.27), r * 0.81, pick(gravel), angle(), 0);
    }
  }

  // Fluted cockles and ochre sea stars, nestled among the shell chips.
  function cockle(x, z, r, yaw) {
    const tip = point(x, 0.009, z, peach);
    for (let i = 0; i <= 16; i++) {
      const a = yaw + 1.08 * (i / 8 - 1),
        d = 1 - 0.29 * sq(i / 8 - 1),
        flute = i % 2;
      const k = count();
      for (const [l, h, c] of [
        [0.26, 0.14, brass],
        [0.71, 0.27, cream],
        [1, 0.035, 0xffc297],
      ]) {
        const u = r * l * d * (1 - 0.061 * flute);
        point(
          x + u * cos(a),
          0.003 + r * h * d * 0.5 * (1 - 0.49 * flute),
          z + u * sin(a),
          c,
          flute ? 0.68 : 1.51,
        );
      }
      if (i) {
        batch[2].push(tip, k, k - 3);
        quad(k - 3, k, k + 1, k - 2);
        quad(k - 2, k + 1, k + 2, k - 1);
      }
    }
  }
  for (const [x, z, r] of [
    [3.6, 6.37, 0.23],
    [4.64, 5.14, 0.17],
    [7.64, 7.05, 0.23],
    [8.8, 5.42, 0.31],
    [5.29, 7.12, 0.17],
    [7.21, 4.84, 0.19],
    [4.38, 6.99, 0.24],
  ])
    cockle(x, z, r, angle());
  function star(x, z, r) {
    const phase = angle(),
      first = count();
    for (const [s, h] of [
      [1, 0.006],
      [0.83, 0.022],
      [0.32, 0.034],
    ]) {
      const row = count();
      for (let i = 0; i < 10; i++) {
        const a = phase + (i * PI) / 5 + 0.16 * s,
          l = r * s * (i % 2 ? 0.39 : 1 + 0.1 * cos(3 * a));
        point(x + l * cos(a), h, z + l * sin(a), i % 2 ? rust : peach, s === 1 ? 1 : 2.38);
      }
      if (row !== first) join(row - 10, row, 10);
    }
    cap(first + 20, 10, point(x, 0.044, z, cream));
  }
  star(3.94, 5.87, 0.235);
  star(8.64, 6.92, 0.277);
  star(5.19, 6.74, 0.16);

  // The south-arrow tile points out through a narrow break in the reef.
  // Three swept ribs of pearly shell sand converge down the chute.
  batch = sand;
  for (let j = 0; j < 3; j++) {
    const span = 0.46 - 0.036 * j;
    for (let i = -9; i <= 9; i++) {
      const t = i / 9,
        u = exit + t * span,
        v = south + 0.36 + j * 0.204 - 0.209 * abs(t) ** 1.38;
      const w = (0.009 + 0.032 * (1 - abs(t))) * (0.9 + 0.17 * cos(i * 1.22));
      const c = mix(mint, cream, 0.62 * bell(t * 4));
      const k = point(u, bed(u, v - w) + 0.009, v - w, jade);
      point(u, bed(u, v) + 0.014, v, c, 1.93);
      point(u, bed(u, v + w) + 0.009, v + w, mint, 0.76);
      if (i > -9) {
        quad(k - 3, k - 2, k + 1, k);
        quad(k - 2, k - 1, k + 2, k + 1);
      }
    }
  }

  // Open arcs keep the water between the two lens reflections clear.
  // Orient the crescents to the pitched camera. No billboard alpha is
  // available in the field pack and the bubbles must not cast shadows.
  batch = motes;
  const pearl = glow(0xe2fcff, 2.45);
  function bubble(x, y, z, r) {
    const tilt = range(0.76, 1);
    const glint = (a, w, c) =>
      point(x + r * w * cos(a), y + 0.68 * r * w * sin(a) * tilt, z - 0.74 * r * w * sin(a) * tilt, c);
    for (const [start, length, thick, c] of [
      [0.1, 2.84, 0.23, pearl],
      [3.05, 3.24, 0.147, 0x71dfff],
    ]) {
      const n = r > 0.067 ? 9 : 6;
      for (let i = 0; i <= n; i++) {
        const t = i / n,
          a = start + length * t,
          k = count();
        glint(a, 1, mix(jade, c, sin(t * PI)));
        // Preserve the tapered ends after the packer's 1/768-tile rounding.
        glint(a, 1 - max(0.0024 / r, 0.047 + thick * pow(sin(t * PI), 0.62)), c);
        if (i) quad(k - 2, k, k + 1, k - 1);
      }
    }
    const k = glint(0.55, 0.42, pearl);
    glint(0.38, 0.74, pearl);
    glint(0.92, 0.74, pearl);
    batch[2].push(k, k + 1, k + 2);
  }
  for (const [x, z, y, h] of [
    [3.08, 4.94, 1.49, 1.61],
    [1.74, 6.77, 1.22, 1.68],
    [4.11, 2.13, 2.01, 1.9],
    [5.68, 1.24, 0.62, 1.87],
    [8.92, 3.52, 1.31, 1.86],
    [9.97, 6.52, 0.7, 1.62],
    [11.51, 5.92, 1.46, 1.27],
    [5.02, 8.87, 0.72, 1.13],
    [7.27, 8.87, 0.63, 0.87],
  ]) {
    const phase = angle();
    for (let i = 0; i < 9; i++) {
      const t = (i + random()) / 9,
        drift = 0.127 * sin(6.3 * t + phase);
      const r = range(0.023, 0.046) + (i % 4 === 2 ? 0.05 : 0);
      bubble(
        x + drift + t * 0.14 + range(-0.073, 0.073),
        y + h * t,
        z + 0.085 * sin(7 * t) + range(-0.09, 0.09),
        r,
      );
    }
  }
  function fleck(x, y, z, r, c, flare) {
    const n = flare ? 8 : 4,
      k = count();
    for (let i = 0; i < n; i++) {
      const a = (i * tau) / n,
        d = r * (flare && i % 2 ? 0.23 : 1);
      point(x + d * cos(a), y + 0.84 * d * sin(a), z - 0.71 * d * sin(a), c, 0.71);
    }
    cap(k, n, point(x, y + 0.005, z + 0.005, pearl), true);
  }
  for (let i = 0; i < 570; i++) {
    const x = range(-0.5, 13.5),
      z = range(-0.63, 10.6),
      y = range(0.23, 3.79);
    if (z > 2.4 && z < 7.78 && x > 2.39 && x < 9.61) continue;
    const beam = shaft(x, y, z);
    if (random() > 0.3 + 0.97 * beam) continue;
    const bright = random() < 0.09;
    fleck(
      x,
      y,
      z,
      bright ? range(0.032, 0.061) : range(0.009, 0.027),
      bright ? pearl : pick([0x57e2ff, 0x70d7ff, mint, cream]),
      bright,
    );
  }

  // Cropped outer gardens stay legible from the extreme west and east
  // camera positions. Larger blades here frame the smaller inner reef.
  batch = blades;
  for (const [x, z, s] of [
    [-2.14, 4.76, 1.55],
    [-1.37, 6.52, 1.73],
    [-0.13, 4.19, 1.59],
    [0.55, 6.19, 1.19],
    [-1.22, 8.57, 1.04],
    [0.49, 9.26, 1.48],
    [2.22, 9.98, 1.25],
    [4.44, 10.04, 0.95],
    [7.31, 10.29, 1.28],
    [9.71, 9.72, 1.5],
    [10.69, 7.87, 0.84],
    [12.06, 6.03, 1.22],
    [12.29, 8.13, 1.29],
    [13.61, 5.04, 1.31],
    [14.14, 7.41, 1.67],
  ])
    kelp(x, z, s, 7);
  batch = stone;
  for (const [x, z] of [
    [-1.17, 4.32],
    [0.83, 6.67],
    [-1.85, 8.16],
    [2.84, 9.81],
    [4.49, 10.44],
    [8.12, 10.14],
    [10.83, 9.18],
    [12.99, 6.72],
    [12.43, 4.53],
  ]) {
    const y = perch(x, z) + 0.052;
    for (let i = -1; i <= 1; i++)
      plate(
        x + i * 0.37,
        y - 0.08 * abs(i),
        z + 0.21 * abs(i),
        range(0.38, 0.64),
        0.24 * i,
        i ? lagoon : iris,
      );
  }
  // Broken scales on the fault and tapering colonies along its lower edge.
  // Leave the central notch open to the silhouettes at the back of the cut.
  for (const u of [0.135, 0.18, 0.218, 0.242, 0.306, 0.368, 0.4, 0.615, 0.662, 0.706, 0.74, 0.83]) {
    const [x, y, z] = arc([u, 0.27, 0.28]),
      r = range(0.21, 0.62);
    rock(
      x,
      y - r * 0.67,
      z,
      r,
      r * 1.65,
      r * 1.09,
      mix(pick(basalt), 0x9ec9cc, 0.21 + 0.16 * cos(u * 21)),
      u * PI,
    );
    const [a, b, d] = arc([u, -0.24, 0.45]);
    for (let i = 0; i < 3; i++) {
      const dx = range(-0.16, 0.16),
        h = range(0.39, 0.99);
      tube(
        [
          [a + dx - 0.14 * h, b - h, d, 0.019, mint],
          [a + dx - 0.1 * h, b - 0.73 * h, d, 0.056, jade],
          [a + dx, b - 0.21 * h, d, 0.108, 0x1c4271],
          [a + dx, b + 0.26, d - 0.14, 0.16, slate],
        ],
        6,
      );
    }
  }

  function emit(name, [p, c, i], kind = 0) {
    if (!i.length) return;
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
    g.setIndex(i);
    g.computeVertexNormals();
    const mesh = new T.Mesh(g, material);
    mesh.name = name;
    mesh.userData.fieldMaterial = kind;
    root.add(mesh);
  }
  emit("Limestone apron", sand, 6);
  emit("Vault and moorings", stone);
  emit("Ribbon kelp", blades);
  emit("Upwellings", motes, 7);
}
