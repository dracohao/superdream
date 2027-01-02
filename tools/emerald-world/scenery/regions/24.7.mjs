// Granite Cave • the shore gallery and the high road back from B1F
export const name = "Granite Cave · 1F";
export const indoor = true;
export const actors = { 1: 2 }; // The Escape Rope is a flag-controlled field prop.

export default function granite({ T, root, map, random }) {
  const { abs, sin, cos, exp, max, min, floor, round, hypot, PI } = Math;
  const tau = PI * 2;
  const range = (a, b) => a + (b - a) * random();
  const pick = (a) => a[floor(random() * a.length)];
  const smooth = T.MathUtils.smoothstep;
  const ink = 0x231d39,
    shale = 0x4d354b,
    wine = 0x864557;
  const copper = 0xc76c4a,
    shell = 0xffcf91;
  const swatches = new Map();
  function color(c) {
    if (c.isColor) return c;
    if (!swatches.has(c)) swatches.set(c, new T.Color(c));
    return swatches.get(c);
  }
  const blend = (a, b, t) => color(a).clone().lerp(color(b), t);
  function illuminate(c, source, energy) {
    const light = color(source);
    c.r += light.r * energy;
    c.g += light.g * energy;
    c.b += light.b * energy;
  }
  const xyz = [],
    rgb = [],
    faces = [];
  function point(x, y, z, pigment, light = 1) {
    const c = color(pigment);
    rgb.push(c.r * light, c.g * light, c.b * light);
    return xyz.push(x, y, z) / 3 - 1;
  }
  function quad(a, b, c, d) {
    faces.push(a, b, c, a, c, d);
  }
  function join(a, b, n) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      quad(a + i, b + i, b + j, a + j);
    }
  }
  function lid(a, n, center) {
    for (let i = 0; i < n; i++) faces.push(a + i, center, a + ((i + 1) % n));
  }

  const { width, height, solid, tile, warps } = map;
  const ladders = warps.filter((w) => tile(w.x, w.z) === 0x23f);
  const mouths = warps.filter((w) => tile(w.x, w.z) !== 0x23f);
  const inside = (x, z) => x >= 0 && x < width && z >= 0 && z < height;
  const walk = (x, z) => inside(x, z) && !solid(x, z);
  // Carve the return jumps even though the cartridge marks them solid.
  // Small loose rocks have a separate silhouette from the wall behind.
  const blocks = [],
    ledges = new Set([0x23b, 0x24a, 0x252, 0x246]);
  const openCells = new Set();
  const air = (x, z) => inside(x, z) && openCells.has(x + z * width);
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      const id = tile(x, z);
      const rock =
        (id === 0x202 || id === 0x203) &&
        (walk(x - 1, z) || walk(x + 1, z) || walk(x, z - 1) || walk(x, z + 1));
      if (rock) blocks.push([x, z]);
      if (walk(x, z) || rock || ledges.has(id) || mouths.some((w) => x === w.x && z === w.z + 1))
        openCells.add(x + z * width);
    }
  // Distance to the actual blocking squares, including the single-tile
  // spur beside the pickup. Positive on the path, negative in the rock.
  function clearance(x, z) {
    let d = 3;
    const X = round(x),
      Z = round(z),
      open = air(X, Z);
    for (let j = Z - 3; j <= Z + 3; j++)
      for (let i = X - 3; i <= X + 3; i++) {
        if (air(i, j) === open) continue;
        d = min(d, hypot(max(0, abs(x - i) - 0.5), max(0, abs(z - j) - 0.5)));
      }
    return open ? d : -d;
  }
  // At the indoor camera pitch the near side of a ridge needs a low,
  // rolled shoulder. Recover the full height on the far side of the path.
  function ceiling(x, z) {
    let h = 5;
    for (let j = floor(z + 1); j >= z - 4; j--)
      for (let i = round(x) - 2; i <= round(x) + 2; i++) {
        if (walk(i, j))
          h = min(h, max(0.16, (z - j - 0.19) * 1.29, (j - z) * 4.6) + 3.5 * max(0, abs(x - i) - 0.46));
      }
    return h;
  }

  // Six-sided quartz, coloured from the iron or copper in each pocket.
  // Each group lights its host stone and the sand immediately below it.
  const tide = [0x14546d, 0x19c8c2, 0xbaffeb, 0x21f6de];
  const honey = [0xa53f32, 0xff9221, 0xfff2a3, 0xffa538];
  const iris = [0x433e8f, 0x779aff, 0xffeaff, 0x819fff];
  // x, z, height at root, length, mineral, lean, optional side wall
  const veins = [
    [38.53, 8.74, 0.32, 1.37, tide, -0.23, -1],
    [34.06, 6.5, 0.26, 0.81, honey, -0.18],
    [39.51, 5.14, 0.55, 0.93, honey, -0.33, -1],
    [36.06, 2.5, 0.53, 1.56, tide, -0.26],
    [31.14, 2.5, 0.2, 0.68, honey, 0.22],
    [28.93, 6.5, 0.16, 0.69, tide, 0.31],
    [26.43, 2.5, 0.83, 1.45, iris, 0.17],
    [22.39, 5.5, 0.18, 0.72, honey, -0.27],
    [19.64, 2.5, 0.48, 1.16, tide, 0.22],
    [16.08, 8.08, 0.38, 0.83, iris, 0.18],
    [14.09, 2.5, 0.38, 0.99, honey, -0.22],
    [11.77, 8.5, 0.34, 1.08, tide, 0.22],
    [7.51, 4.32, 0.41, 1.13, iris, 0.16, 1],
    [3.09, 6.5, 0.24, 0.83, honey, 0.12],
    [2.5, 8.8, 0.25, 1.29, tide, 0.32, 1],
    [20.51, 10.06, 0.27, 0.65, honey, -0.23, -1],
  ];
  const pockets = [
    [32.94, 6.5, 0.71, 0.89, 0.61, tide],
    [23.31, 2.5, 1.03, 1.02, 0.77, honey],
    [5.47, 5.5, 0.92, 0.73, 0.63, iris],
  ];
  function scatter(c, x, y, z) {
    for (const [u, v, h, r, palette] of veins) {
      if (abs(x - u) > 2.5 || abs(z - v) > 2.5) continue;
      const d = ((u - x) ** 2 + (v - z) ** 2 + (h + 0.24 * r - y) ** 2) / (0.27 + r * r);
      if (d < 4) illuminate(c, palette[3], 0.57 * exp(-3.2 * d) + 0.118 * exp(-d));
    }
    for (const [u, v, h, w, , palette] of pockets) {
      if (abs(x - u) < 3 && abs(z - v) < 2.5)
        illuminate(c, palette[3], 0.69 * exp(-(((x - u) / w) ** 2 + (z - v) ** 2 + (h - y) ** 2) * 1.12));
    }
    return c;
  }

  // Worn lanes split at the shaft and at the hiker. Match the two
  // different sands either side of the long central rib (201 and 211).
  const lanes = [
    [
      [37, 13.6],
      [37, 11.1],
      [35.9, 9.6],
      [31.3, 8.54],
      [28.2, 7.62],
      [24.1, 6.93],
      [20.9, 7.28],
      [18.34, 8.96],
      [17, 11],
    ],
    [
      [18.3, 9],
      [17.22, 7.19],
    ],
    [
      [18.1, 10.6],
      [13.7, 10.66],
      [11.4, 9.85],
      [7.6, 8.91],
      [5, 9.9],
      [5, 11.5],
    ],
    [
      [35, 3],
      [32.9, 4.02],
      [29.4, 3.67],
      [24.47, 3.58],
      [20.8, 3.56],
      [17.44, 4.08],
      [13.7, 3.71],
      [9.14, 4.26],
      [8.43, 6.72],
      [6.14, 8.34],
      [5, 10],
    ],
    [
      [34, 3.86],
      [36.64, 4.93],
      [38.6, 5.62],
    ],
  ];
  function lane(x, z) {
    let d = 4;
    for (const line of lanes)
      for (let i = 1; i < line.length; i++) {
        const [a, b] = line[i - 1],
          u = line[i][0] - a,
          v = line[i][1] - b;
        const t = max(0, min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v)));
        d = min(d, hypot(x - a - t * u, z - b - t * v));
      }
    return d + 0.089 * sin(x * 5 + z * 3) + 0.06 * cos(z * 9 - x * 6);
  }
  function field(x, z) {
    const d = clearance(x, z);
    const wash =
      0.52 * sin(x * 2.72 - z * 3.2 + sin(x * 4)) + 0.25 * sin(9 * x + 11 * z) + 0.23 * cos(21 * x - 13 * z);
    const lower = smooth(x - 0.1 * z, 14.45, 15.3) * smooth(z, 5.32, 6.56);
    const dust = 1 - smooth(lane(x, z) + wash * 0.19, 0.28, 1.08);
    const c = blend(blend(0x955b54, 0x8a4842, lower), blend(0xeab57e, 0xe59659, lower), 0.19 + dust * 0.81);
    c.lerp(color(shale), 0.55 * (1 - smooth(d, 0.08, 0.57)));
    let l = 0.8 + 0.15 * sin(x * 1.31 + z * 2.38) + wash * 0.21;
    l *= 0.27 + 0.73 * smooth(d, -0.26, 0.43);
    for (const [a, b] of blocks) l *= 0.38 + 0.62 * smooth(hypot(x - a, z - b), 0.3, 0.79);
    c.multiplyScalar(l);
    // Warm reflected daylight fans inland from Route 106. A second,
    // colder pool picks out the stone sill leading to Steven.
    const depth = max(0, 12.75 - z),
      sun = x - 37 + depth * 0.32;
    const beam = exp(-((sun / (0.64 + 0.31 * depth)) ** 2) - 0.092 * depth * depth);
    illuminate(c, 0xffdb74, beam * (1.19 + 0.24 * cos(9 * sun - 3 * z) + wash * 0.12));
    illuminate(c, 0x71f5ec, 0.72 * exp(-((x - 5) ** 2 + (z - 10.91) ** 2 * 0.59)));
    for (const w of mouths) {
      if (z > w.z + 0.72 && abs(x - w.x) < 0.73) c.multiplyScalar(1 - smooth(z - w.z, 0.95, 1.57));
    }
    for (const w of ladders) c.multiplyScalar(0.43 + 0.57 * smooth(hypot(w.x - x, w.z - z), 0.38, 0.83));
    return scatter(c, x, 0, z);
  }
  const resolution = 6;
  const paving = new Map();
  function sand(i, j) {
    const key = i + j * 512;
    if (!paving.has(key)) {
      const x = (i + (i % resolution ? range(-0.26, 0.26) : 0)) / resolution - 0.5;
      const z = (j + (j % resolution ? range(-0.26, 0.26) : 0)) / resolution - 0.5;
      paving.set(key, point(x, range(-0.011, 0.001), z, field(x, z)));
    }
    return paving.get(key);
  }
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      if (tile(x, z) === 0x23f || clearance(x, z) < -1.1) continue;
      for (let j = z * resolution; j < (z + 1) * resolution; j++) {
        for (let i = x * resolution; i < (x + 1) * resolution; i++) {
          quad(sand(i, j), sand(i, j + 1), sand(i + 1, j + 1), sand(i + 1, j));
        }
      }
    }

  // Trace the air side of each outcrop clockwise. The profile turns as
  // a unit at the elbows, so bedding and mineral seams wrap the corners.
  const edges = new Map(),
    rockStart = faces.length;
  const key = (x, z) => 2 * x + 128 * z;
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      if (!air(x, z)) continue;
      for (const [u, v] of [
        [1, 0],
        [0, 1],
        [-1, 0],
        [0, -1],
      ]) {
        if (air(x + v, z - u)) continue;
        const a = x + (v - u) * 0.5,
          b = z - (u + v) * 0.5;
        edges.set(key(a, b), { a, b, u, v });
      }
    }

  // A joint in the granite interrupts several beds at once. Fold the
  // lighter feldspar lenses with the beds, then erode the soft seams.
  // Grain density drives the random stream used by the later crystal fans.
  // Keep the uncut shoulder for sampling, then lay the flakes on the new face.
  const uncut = new Map();
  function strata(x, z, nx, nz) {
    const phase = x * 1.36 - z * 1.93,
      fracture = sin(4.25 * x + 2.2 * z) + 0.33 * cos(7 * z - x * 3);
    const cut = smooth(fracture, 0.72, 1.24);
    const sill = mouths.some((w) => abs(w.x - x) < 0.56 && z > w.z + 1.26);
    const h = sill
      ? 0.095
      : min(
          2.03 + 0.36 * sin(phase) + 0.25 * cos(1.19 * x + 3.44 * z) - cut * 0.34,
          ceiling(x - 0.17 * nx, z - 0.17 * nz),
        ) * range(0.9, 1);
    const fold = sin(phase * 0.7 + sin(x * 1.47) + 0.65 * cos(z * 2.8)) * 0.089 + 0.024 * fracture;
    const shift = 0.046 * sin(3 * x + z * 6) + 0.044 * fracture - cut * 0.17;
    const exposure = (0.94 - 0.42 * cut + range(-0.095, 0.095)) * (0.62 + 0.38 * smooth(nz, -1, 0.45));
    const rust = 0.5 + 0.48 * cos(phase * 0.72);
    const seam = blend(0x915664, 0xffdd9b, smooth(sin(phase * 0.92 + z), -0.1, 0.86));
    const foot = blend(0x625270, wine, rust),
      core = blend(0x925466, copper, rust);
    const crown = blend(0xb27065, 0xf2a065, rust);
    const bank = smooth(-clearance(x - 0.96 * nx, z - 0.96 * nz), 0.04, 0.82);
    const stack = [
      [-0.07, 0.12, ink, 0.51],
      [0.07, 0.108, foot, 0.62],
      [0.21 + fold * 0.62, 0.044, core, 0.84],
      [0.26 + fold * 0.62, -0.071, core, 1.05],
      [0.28 + fold * 0.62, -0.105, shale, 0.83],
      [0.33 + fold, 0.012, foot, 0.94],
      [0.49 + fold, -0.016, core, 0.98],
      [0.53 + fold, -0.004, seam, 0.91],
      [0.55 + fold + 0.13 * abs(fold), -0.015, seam, 1.09],
      [0.58 + fold, -0.026, core, 1.04],
      [0.68 - fold * 0.47, -0.076, core, 1.09],
      [0.72 - fold * 0.47, -0.15, foot, 0.57],
      [0.77 - fold * 0.48, -0.044, core, 0.75],
      [0.92, -0.082, crown, 1],
      [1, -0.197, crown, 1.08],
      [0.965, -0.36, core, 0.79],
      [0.86, -0.41 - 0.32 * bank, foot, 0.7],
      [0.62, -0.43 - 0.54 * bank, shale, 0.66],
      [-0.1, -0.445 - 0.67 * bank, ink, 0.31],
    ];
    // Brine has scooped shallow saddles out of the seaward lip. Harder
    // feldspar survives on one side of each scoop as a sloping pink plane.
    const run = x + 0.68 * z + 0.23 * sin(2.7 * x - z);
    const socket = pockets.some(([u, v, , w]) => abs(z - v) < 0.6 && abs(x - u) < 1.5 * w);
    const wear = socket
      ? 0
      : smooth(h, 0.64, 1.52) * smooth(nz, -0.4, 0.7) * smooth(cos(2.14 * run), -0.76, 0.92);
    const spar = smooth(sin(2.14 * run + 0.49), 0.15, 0.94);
    const base = xyz.length / 3;
    for (const [t, offset, c, l] of stack) {
      const r = offset + shift * (0.74 - abs(t - 0.5));
      const pigment = color(c)
        .clone()
        .multiplyScalar(l * exposure);
      let u = x + r * nx,
        v = z + r * nz,
        y = t * h;
      if (wear && t >= 0.86) {
        uncut.set(xyz.length / 3, new T.Vector3(u, y, v));
        const retreat = wear * (t === 1 ? 0.105 : t === 0.92 ? 0.039 : 0.016);
        u -= nx * retreat;
        v -= nz * retreat;
        y -= h * wear * (t === 0.92 ? 0.085 : t === 1 ? 0.063 : 0.033);
        pigment.lerp(color(t === 1 ? 0xffcc99 : 0xba7073), wear * spar * (t === 1 ? 0.57 : 0.31));
      }
      point(u, y, v, scatter(pigment, u, y, v));
    }
    return base;
  }
  const toes = [];
  while (edges.size) {
    const loop = [];
    let e = edges.values().next().value;
    while (e) {
      const { a, b, u, v } = e;
      loop.push(e);
      edges.delete(key(a, b));
      e = edges.get(key(a + u, b + v));
    }
    const strip = [];
    for (let i = 0; i < loop.length; i++) {
      const { a, b, u, v } = loop[i],
        prev = loop[(i + loop.length - 1) % loop.length];
      const elbow = prev.u !== u;
      const s = elbow ? 0.113 : 0;
      strip.push(
        strata(
          a + s * (u - prev.u),
          b + s * (v - prev.v),
          elbow ? -0.68 * (v + prev.v) : -v,
          elbow ? 0.68 * (u + prev.u) : u,
        ),
      );
      for (const t of [range(0.25, 0.39), range(0.59, 0.76)]) {
        const x = a + t * u,
          z = b + t * v;
        strip.push(strata(x, z, -v, u));
        toes.push([x, z, -v, u]);
      }
    }
    const count = strip[1] - strip[0];
    for (let i = 0; i < strip.length; i++) {
      const a = strip[i],
        b = strip[(i + 1) % strip.length];
      for (let j = 1; j < count; j++) quad(a + j - 1, b + j - 1, b + j, a + j);
    }
  }

  // Split, slightly sheared blocks. The change of rake, shoulders and
  // sloping crowns keep the large faces, scree and mica flakes related.
  function stone(x, y, z, w, h, d, c, top = c, turn = 0, n = 7, erode = false) {
    const phase = random() * tau,
      shear = range(-0.25, 0.25),
      slope = range(-0.19, 0.19);
    const a = cos(turn),
      b = sin(turn);
    const big = h > 0.28;
    const layers =
      h > 1 && abs(y) < 0.05
        ? [
            [-0.19, 0.94, 0.37],
            [0.35, 1, 0.77],
            [0.46, 0.89, 1.18],
            [0.49, 0.81, 0.46],
            [0.54, 0.93, 0.64],
            [0.84, 0.86, 0.94],
            [0.927, 0.79, 1.16],
            [0.965, 0.65, 1],
          ]
        : big
          ? [
              [-0.29, 0.91, 0.49],
              [0.24, 1, 0.74],
              [0.78, 0.94, 0.86],
              [0.89, 0.85, 0.97],
              [0.97, 0.63, 1.07],
            ]
          : [
              [-0.24, 1, 0.52],
              [0.72, 0.84, 0.91],
              [0.95, 0.56, 1.08],
            ];
    const start = xyz.length / 3;
    for (const [t, r, l] of layers) {
      const first = xyz.length / 3;
      for (let i = 0; i < n; i++) {
        const q = (tau * i) / n + phase;
        const wave = 0.114 * sin(3 * q + phase) + 0.057 * cos(5 * q + 2 * phase);
        const u = w * (r * cos(q) * (1 + wave) + t * shear),
          v = d * r * sin(q) * (1 + wave);
        const X = x + u * a - v * b,
          Z = z + u * b + v * a;
        const Y = min(y + h * (t + r * (wave * 0.41 + slope * cos(q))), big ? ceiling(X, Z) : Infinity);
        const tint = t > 0.86 || t === 0.46 ? top : c;
        const shade = l * (0.94 + wave + 0.11 * cos(q + phase));
        // A broad broken shoulder, with a narrow remnant of the light
        // rind on the high side. Keep the base and apex fixed.
        if (erode && t > 0.5) {
          uncut.set(xyz.length / 3, new T.Vector3(X, Y, Z));
          const cut = smooth(cos(q + turn - 1.1 + sin(x + z)), 0.02, 0.93) * (h > 1.3 ? 0.61 : 1);
          const lip = t > 0.86 && t < 0.94;
          const inset = cut * (lip ? 0.14 : t > 0.94 ? 0.19 : 0.045);
          const U = X - inset * w * cos(q + turn),
            V = Z - inset * d * sin(q + turn);
          const H = min(Y - h * cut * (lip ? 0.135 : t > 0.94 ? 0.065 : 0.16), ceiling(U, V));
          const mineral = blend(tint, lip ? 0xffbf88 : 0x97647a, cut * (lip ? 0.19 : 0.13));
          point(U, H, V, scatter(mineral.multiplyScalar(shade), U, H, V));
        } else if (big) point(X, Y, Z, scatter(color(tint).clone().multiplyScalar(shade), X, Y, Z));
        else point(X, Y, Z, tint, shade);
      }
      if (first > start) join(first - n, first, n);
    }
    const X = x + w * shear * a,
      Z = z + w * shear * b;
    lid(xyz.length / 3 - n, n, point(X, big ? min(y + h, ceiling(X, Z)) : y + h, Z, top, 1.06));
  }
  // The cutaway falls through dark violet granite behind the last lit
  // strata. Build in banks, keeping the tall masses on the north side.
  const crags = [],
    wallEnd = faces.length;
  const shadowRock = [0x29253f, 0x372843, 0x453047, 0x312742];
  for (let z = -1; z < height + 1; z++) {
    for (let x = -1 + random(); x < width + 1; x += range(0.84, 1.64)) {
      const u = x,
        v = z + range(-0.3, 0.29),
        depth = -clearance(u, v);
      if (depth < 0.57 || depth >= 3) continue;
      const r = min(depth * 0.83, range(0.92, 1.55)),
        phase = 0.5 + 0.5 * sin(u * 1.65 + v);
      const high = v < 3 || u < 2 || u > 40;
      const h = high ? 2.05 + 1.45 * phase : 0.41 + 0.75 * phase;
      const core = pick(shadowRock);
      const glow = (high ? 0.57 : 0.36) * (1 - smooth(depth, 0.62, 2.5));
      stone(
        u,
        -0.06,
        v,
        r,
        h,
        r * range(0.76, 1.04),
        core,
        blend(core, 0xc47268, glow),
        range(-0.52, 0.52),
        7,
        r > 0.73 && h > 0.7,
      );
      if (depth > 0.94 && depth < 2.12) crags.push([u, v, h, r, core]);
    }
  }
  const granite = [0x8e5962, 0xbe775c, 0x8f5159, 0x6e5060, 0xad6752];
  for (const [x, z] of blocks) {
    stone(x - 0.06, 0, z - 0.06, 0.48, 0.72, 0.42, shale, 0xc88166, 0.49, 9, true);
    stone(x + 0.26, 0, z + 0.17, 0.25, 0.35, 0.27, 0x834455, 0xe39464, -0.37);
    stone(x - 0.26, 0, z + 0.29, 0.21, 0.28, 0.22, 0x825266, 0xbd7560);
  }
  const nearWarp = (x, z, r) => warps.some((w) => abs(w.x - x) < r && abs(w.z - z) < r);
  for (const [x, z, nx, nz] of toes) {
    if (nearWarp(x, z, 0.81) || mouths.some((w) => abs(x - w.x) < 0.66 && z > w.z)) continue;
    const p = 0.5 + 0.5 * sin(2.23 * x - 3.6 * z);
    if (random() < 0.21 + 0.51 * p) {
      const w = range(0.26, 0.62),
        d = range(0.19, 0.288);
      const h = min(range(0.34, 1.48), ceiling(x, z) * 0.94);
      stone(x - nx * 0.114, 0, z - nz * 0.114, w, h, d, pick(granite), 0xd78a69, Math.atan2(-nx, nz), 7);
    }
    if (random() < 0.46 + p * 0.37) {
      const r = range(0.063, 0.161);
      stone(
        x + 0.076 * nx,
        0,
        z + 0.076 * nz,
        r,
        r * range(0.51, 1.04),
        0.78 * r,
        pick(granite),
        pick(granite),
        random() * tau,
        6,
      );
    }
  }

  const rockEnd = faces.length;
  // A tapered round length of wood or metal with cut end grain.
  function rod(a, b, r, c, n = 8) {
    const dir = new T.Vector3().subVectors(b, a).normalize();
    const side = new T.Vector3(0, 0, 1).cross(dir).normalize();
    const up = new T.Vector3().crossVectors(side, dir);
    const start = xyz.length / 3;
    for (const center of [a, b]) {
      for (let i = 0; i < n; i++) {
        const q = (tau * i) / n;
        const p = center
          .clone()
          .addScaledVector(side, r * cos(q))
          .addScaledVector(up, r * sin(q));
        point(p.x, p.y, p.z, c, 0.9 + 0.14 * cos(3 * q + 0.4));
      }
    }
    join(start, start + n, n);
    lid(start + n, n, point(b.x, b.y, b.z, c, 1.15));
    const end = point(a.x, a.y, a.z, c, 0.84);
    for (let i = 0; i < n; i++) faces.push(start + i, start + ((i + 1) % n), end);
  }
  // Reuse the actual perimeter vertices of the omitted floor tile. A
  // chamfered stone collar turns into the dark shaft below the rungs.
  function shaft(x, z) {
    const n = 4 * resolution,
      edge = [],
      rim = [];
    for (let i = 0; i < n; i++) {
      const k = floor(i / resolution),
        t = i % resolution,
        m = resolution;
      const p = sand(x * m + [t, m, m - t, 0][k], z * m + [0, t, m, m - t][k]);
      const u = xyz[3 * p] - x,
        v = xyz[3 * p + 2] - z;
      const scale = (1 + range(-0.028, 0.028)) / (u ** 4 + v ** 4) ** 0.25;
      rim.push([u * scale, v * scale]);
      edge.push(p);
    }
    const layers = [
      [0.451, 0.029, 0x693847],
      [0.422, 0.063, 0xe9a25d],
      [0.396, 0.052, 0xa45235],
      [0.372, -0.023, 0x351831],
      [0.37, -0.25, 0x180e26],
      [0.35, -0.81, 0x0d0b1c],
    ];
    for (const [r, y, c] of layers) {
      const first = xyz.length / 3;
      for (const [u, v] of rim) point(x + r * u, y, z + r * v, c, range(0.81, 1.07));
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        quad(edge[i], first + i, first + j, edge[j]);
      }
      for (let i = 0; i < n; i++) edge[i] = first + i;
    }
    lid(edge[0], n, point(x, -0.84, z, 0x080919));
    // The first climbing rung passes under the centre of the arrival
    // tile at foot height. The handholds turn back onto the north rim.
    const local = (u, y, offset = 0) => new T.Vector3(x + u, y, z - 0.065 - 0.56 * y + offset);
    const handle = (u, y, offset = 0) => new T.Vector3(x + u, y, z - 0.343 + offset);
    const brass = 0xffb341,
      wood = 0xbb542b;
    for (const s of [-1, 1]) {
      const u = 0.3 * s;
      rod(local(u, -0.745), local(u, 0.014), 0.051, wood);
      rod(local(u, 0.014), handle(u, 0.065), 0.047, wood);
      rod(handle(u, 0.024), handle(u, 0.265), 0.046, wood);
      rod(local(u, -0.22), local(u, -0.189), 0.058, brass);
      for (const y of [0.05, 0.195, 0.24])
        rod(handle(u, y), handle(u, y + 0.032), 0.054, y === 0.05 ? 0x572d39 : brass);
      for (let j = 0; j < 3; j++)
        rod(handle(u, 0.088 + 0.029 * j), handle(u, 0.114 + 0.029 * j), 0.052, 0xffd384);
    }
    for (let j = 0; j < 5; j++) {
      const y = 0.159 - j * 0.192,
        at = j === 0 ? handle : local;
      rod(at(-0.333, y, 0.047), at(0.333, y, 0.047), 0.039, blend(0xffd56e, 0x63343c, j * 0.21));
      for (const s of [-1, 1]) rod(at(s * 0.274, y, 0.047), at(s * 0.31, y, 0.047), 0.042, 0x793a29);
    }
  }
  for (const { x, z } of ladders) shaft(x, z);

  // The two eastbound jumps take off from a shelf with a pale lip on
  // the drop side. The short crosspiece closes the north end of the slot.
  function lip(x, z, ux, uz, length) {
    let prev;
    const n = Math.ceil(length * 6);
    for (let i = 0; i <= n; i++) {
      const t = (i * length) / n;
      const lengthwise = t + (i && i < n ? range(-0.05, 0.05) : 0);
      const bow = 0.052 * sin(t * 6 + x) + range(-0.017, 0.017);
      const h = range(0.255, 0.307) * (0.71 + 0.29 * smooth(min(t, length - t), 0, 0.28));
      const k = xyz.length / 3;
      for (const [r, y, c] of [
        [-0.47, -0.05, 0x9d5c4a],
        [-0.26, 0.57, 0xc07a4b],
        [-0.076, 0.94, 0xe7a051],
        [0.002, 1, shell],
        [0.05, 0.9, 0xffbb56],
        [0.063, 0.63, 0x873e34],
        [0.125, 0.19, shale],
        [0.23, -0.06, wine],
      ]) {
        point(x + ux * lengthwise + uz * (r + bow), h * y, z + uz * lengthwise - ux * (r + bow), c);
      }
      if (i) for (let j = 1; j < 8; j++) quad(prev + j - 1, k + j - 1, k + j, prev + j);
      prev = k;
    }
  }
  for (const x of [13, 15]) {
    lip(x + 0.19, 9.08, 0, 1, 3.53);
    for (let i = 0; i < 15; i++) {
      const r = range(0.052, 0.126);
      stone(x + range(0.31, 0.44), 0, range(9.25, 12.46), r * 0.83, r * 0.77, r, wine, copper, random(), 5);
    }
  }
  lip(13.12, 9.1, 1, 0, 2.08);

  // Low, grooved thresholds disappear between the cheeks of the cut,
  // leaving the avatar fully legible while the cartridge changes maps.
  for (const { x, z, to } of mouths) {
    const outside = to === "0.21";
    const glow = outside ? 0xfff495 : 0xa9fff6;
    for (let j = 0; j < 3; j++) {
      const y = 0.023 + j * 0.016;
      const c = blend(outside ? 0xc97a3e : 0x387087, glow, 0.24 + j * 0.36);
      stone(x, y - 0.046, z + 0.24 + j * 0.29, 0.54, 0.055, 0.194, shale, c, 0, 10);
    }
    for (const side of [-1, 1]) {
      const u = side * 0.764;
      stone(x + u, 0, z + 0.66, 0.293, 0.36, 0.43, wine, outside ? 0xffba58 : 0x5fa3ae, 0.11 * side);
      stone(x + u * 1.3, 0, z + 0.9, 0.33, 0.53, 0.31, shale, outside ? 0xc9703f : 0x706283);
      for (let j = 0; j < 2; j++) {
        const v = z + 0.38 + 0.29 * j,
          y = 0.049 + 0.016 * j;
        const k = point(x, y, v + 0.066, glow, 1.65);
        point(x + side * 0.26, y, v - 0.052, glow, 1.21);
        point(x + side * 0.22, y, v - 0.117, glow, 1.22);
        point(x, y, v - 0.027, glow, 1.53);
        if (side > 0) quad(k, k + 1, k + 2, k + 3);
        else quad(k + 3, k + 2, k + 1, k);
      }
    }
  }

  // Give each crystal facet its own normal and a narrow internal colour
  // break. Carry the lit core up into a differently pitched termination.
  function crystal(x, y, z, h, r, dx, dz, palette) {
    const [base, body, tip] = palette,
      rot = random() * tau;
    const ring = (i, t, w) => {
      const q = rot + (i * PI) / 3;
      return [x + h * dx * t + r * w * cos(q), y + h * t, z + h * dz * t + r * w * sin(q)];
    };
    const apex = ring(0, 1, 0.23);
    for (let i = 0; i < 6; i++) {
      const l = [0.61, 1.18, 0.85, 1.44, 1.04, 0.72][i];
      const k = xyz.length / 3;
      for (const j of [i, i + 1]) {
        point(...ring(j, -0.22, 0.64), base, 0.62);
        point(...ring(j, 0.24, 0.98), body, l * 0.62);
        point(
          ...ring(j, 0.73 + 0.05 * sin(rot + (j * PI) / 3), 0.92),
          blend(body, tip, j === i ? 0.31 : 0.09),
          l * 1.42,
        );
      }
      quad(k, k + 1, k + 4, k + 3);
      quad(k + 1, k + 2, k + 5, k + 4);
      const a = point(...ring(i, 0.73 + 0.05 * sin(rot + (i * PI) / 3), 0.92), tip, l);
      point(...apex, tip, 2.23);
      point(...ring(i + 1, 0.73 + 0.05 * sin(rot + ((i + 1) * PI) / 3), 0.92), body, l * 1.22);
      faces.push(a, a + 1, a + 2);
    }
  }
  for (const [x, z, y, h, palette, lean, side] of veins) {
    const start = xyz.length;
    stone(x, 0, z, 0.44 * h, y + 0.12 * h, 0.32 * h, ink, palette[0], lean, 8);
    crystal(x, y, z, h, h * 0.176, lean, 0.108, palette);
    for (let i = 0; i < 8; i++) {
      const a = i * 2.4,
        s = h * range(0.26, 0.67) * (1 - i * 0.044);
      const u = cos(a),
        v = sin(a);
      crystal(
        x + h * u * 0.206,
        y - 0.061 * h,
        z + h * v * 0.163,
        s,
        s * range(0.16, 0.25),
        u * 0.56 + lean * 0.64,
        0.21 + v * 0.34,
        palette,
      );
    }
    // Spread fans along the face, with only a shallow projection into
    // the passage, even on the two narrow turns at opposite ends.
    for (let k = start; k < xyz.length; k += 3) {
      const u = xyz[k] - x,
        v = xyz[k + 2] - z;
      if (side) {
        const t = (xyz[k + 1] - y) / h;
        xyz[k] = x + side * 0.212 * Math.tanh(4 * (0.79 * v + 0.27 * u + 0.06 * t));
        xyz[k + 2] = z - side * u * 0.82 + 0.26 * v + 0.08 * t;
      } else xyz[k + 2] = z + 0.21 * Math.tanh(4.7 * (v + 0.025));
    }
  }

  // Water-worn flakes embedded just proud of the sand. Pick up the
  // underlying colour, with a dark leading edge and a plane of mica.
  function groundColor(x, z) {
    const k = paving.get(round((x + 0.5) * resolution) + 512 * round((z + 0.5) * resolution));
    return new T.Color().fromArray(rgb, 3 * k);
  }
  function chip(x, z, w, d, turn, c, h) {
    const a = cos(turn),
      b = sin(turn),
      p = random() * tau;
    const k = xyz.length / 3,
      n = w > 0.11 ? 7 : 5;
    for (let j = 0; j < n; j++) {
      const q = (j * tau) / n,
        r = 1 + 0.18 * sin(q * 3 + p);
      const u = w * cos(q) * r,
        v = d * sin(q) * r;
      point(x + u * a - v * b, 0.002, z + u * b + v * a, c, 0.52 + 0.32 * cos(q + 0.24));
    }
    lid(k, n, point(x - 0.19 * w * a, h, z - 0.19 * w * b, c, 1.37));
  }
  function drift(x, z) {
    const d = clearance(x, z);
    if (d < 0.19 || nearWarp(x, z, 0.66)) return;
    const bearing = -0.47 + 0.35 * sin(3 * x - z * 2);
    const w = range(0.084, 0.217) * min(1, 0.28 + lane(x, z) * 0.77);
    const c = groundColor(x, z);
    const l = range(0.68, 1.47);
    chip(x, z, w, w * range(0.44, 0.81), bearing, c.multiplyScalar(l), 0.013 + w * 0.13);
    for (let j = 0; j < 5; j++) {
      const u = x + range(-0.32, 0.32),
        v = z + range(-0.18, 0.18);
      const r = range(0.014, 0.064);
      if (nearWarp(u, v, 0.53) || !air(round(u), round(v))) continue;
      chip(
        u,
        v,
        r,
        r * range(0.48, 0.82),
        bearing + range(-0.54, 0.54),
        blend(c, pick([shell, 0xffb572, 0x794247]), range(0.11, 0.48)),
        0.006 + r * 0.19,
      );
    }
  }
  for (let i = 0; i < 2110; i++) {
    const x = range(2.5, 39.5),
      z = range(2.5, 12.5);
    if (!air(round(x), round(z))) continue;
    const vein = sin(x * 3 + z * 5) + 0.66 * cos(x * 5.1 - z * 4);
    if (vein + range(0, 1.5) > (lane(x, z) < 0.37 ? 1.81 : 0.89)) drift(x, z);
  }
  // Narrow branching shrinkage cracks run across, rather than along,
  // the path. A bright bevel catches light on the broken edge.
  function fault(x, z, a, r, fork = true) {
    const n = 5,
      w = range(0.015, 0.036) * r;
    let prev;
    for (let j = 0; j <= n; j++) {
      if (
        !air(round(x), round(z)) ||
        nearWarp(x, z, 0.61) ||
        mouths.some((w) => abs(x - w.x) < 0.7 && z > w.z)
      )
        return;
      const d = w * (1 - j / n),
        u = sin(a) * d,
        v = -cos(a) * d;
      const c = groundColor(x, z),
        k = point(x - u, 0.003, z - v, c, 0.73);
      point(x, 0.004, z, c, 0.27);
      point(x + 0.51 * u, 0.006, z + 0.51 * v, c, 1.56);
      if (j) {
        quad(prev, k, k + 1, prev + 1);
        quad(prev + 1, k + 1, k + 2, prev + 2);
      }
      prev = k;
      if (fork && j === 2) fault(x, z, a + 1.33, r * 0.58, false);
      const q = a + range(-0.72, 0.72);
      x += 0.19 * r * cos(q);
      z += 0.19 * r * sin(q);
    }
  }
  for (const [x, z, nx, nz] of toes) {
    if (random() < 0.17)
      fault(x + 0.17 * nx, z + 0.17 * nz, Math.atan2(nz, nx) + range(-0.91, 0.91), range(0.62, 1.54));
  }

  // Where daylight reaches in from the beach, club moss, folded leaves
  // and maidenhair runners spill down the warm rock. Deeper tufts turn
  // blue-green and cling only to seams with a little trapped moisture.
  const moss = [0x104147, 0x388345, 0xaed443];
  const fern = [0x104356, 0x16966e, 0x86df89];
  function leaf(x, y, z, q, length, h, w, bow, palette) {
    const u = cos(q),
      v = sin(q);
    const mark = (t, side, rise, c, light) =>
      point(x + t * u * length + side * w * v, y + t * h + rise, z + t * v * length - side * w * u, c, light);
    const [dark, mid, tip] = palette;
    const k = mark(0, 0, 0, dark, 0.57);
    mark(0.41, -1, bow, mid, 0.71);
    mark(0.49, 0, bow + w * 0.59, mid, 1.31);
    mark(0.4, 1, bow, mid, 0.96);
    mark(0.76, -0.68, bow * 0.64, mid, 1.08);
    mark(0.77, 0.71, bow * 0.67, tip, 0.76);
    mark(1, 0, 0, tip, 1.24);
    faces.push(
      k,
      k + 1,
      k + 2,
      k,
      k + 2,
      k + 3,
      k + 1,
      k + 4,
      k + 2,
      k + 2,
      k + 5,
      k + 3,
      k + 2,
      k + 4,
      k + 6,
      k + 2,
      k + 6,
      k + 5,
    );
  }
  function fronds(x, y, z, s, palette, n = 11) {
    const a = random() * tau;
    for (let i = 0; i < n; i++) {
      const t = i / n,
        q = a + i * 2.4,
        r = range(0.74, 1.15) * s;
      leaf(
        x,
        y,
        z,
        q,
        r * (1 - 0.7 * t),
        r * (t - 0.12),
        r * range(0.09, 0.217),
        r * (0.31 - 0.17 * t),
        palette,
      );
    }
  }
  function garden(x, y, z, s, palette) {
    const [dark, mid] = palette;
    stone(x, y - 0.055, z, s * 0.84, s * 0.31, s * 0.55, dark, mid, range(-0.4, 0.4), 9);
    for (let j = 0; j < 6; j++) {
      const q = 2.4 * j,
        r = range(0.18, 0.48) * s;
      const u = x + 0.64 * s * cos(q),
        v = z + 0.36 * s * sin(q);
      stone(u, y - 0.055, v, r, r * 0.55, r * 0.88, dark, mid, q, 6);
      if (j % 2 === 0) fronds(u, y + 0.24 * r, v, 0.6 * s, palette, 7);
    }
    fronds(x, y + 0.18 * s, z, s, palette);
  }
  for (const [x, z, y, s] of [
    [34.23, 11.51, 0.18, 0.42],
    [34.13, 10.94, 0.32, 0.39],
    [35.44, 13.08, 0.33, 0.61],
    [36.08, 12.83, 0.33, 0.49],
    [37.96, 12.89, 0.36, 0.49],
    [38.63, 12.77, 0.34, 0.61],
    [39.03, 11.82, 0.37, 0.63],
    [38.92, 10.14, 0.53, 0.45],
    [39.05, 9.76, 0.15, 0.31],
    [37.92, 7.16, 0.52, 0.4],
    [35.27, 7.33, 0.25, 0.33],
    [31.75, 6.39, 0.19, 0.32],
  ])
    garden(x, y, z, s, x < 34 || z < 9 ? fern : moss);
  // Strings of hearts catch on the broken lip of the cliff.
  for (const [x, z, h, w] of [
    [37.25, 7.5, 1.12, 0.94],
    [31.7, 6.49, 1.09, 0.8],
    [35.1, 2.49, 1.64, 0.61],
    [9.67, 3.48, 1.73, 0.72],
    [6.64, 5.49, 1.67, 0.85],
  ]) {
    for (let j = 0; j < 7; j++) {
      const u = x + w * range(-0.5, 0.5),
        len = range(0.23, 0.74) * h;
      const n = Math.ceil(len / 0.092);
      for (let i = 0; i < n; i++) {
        const a = i / n,
          size = 0.106 * (1.35 - 0.58 * a);
        leaf(
          u + 0.057 * sin(j + a * 4),
          h - len * a,
          z + 0.081 - 0.067 * (1 - a),
          i % 2 ? 0.21 : PI - 0.19,
          size * 0.89,
          -size * 1.42,
          0.63 * size,
          size * 0.25,
          j % 3 ? fern : moss,
        );
      }
      fronds(u, h - 0.094, z - 0.07, 0.187, fern, 7);
    }
  }
  // Amber shelf fungi with pale gills and a shallow dimple. A colony
  // grows in overlapping generations at the foot of each wet face.
  function waxcap(x, y, z, r, h) {
    const n = 8,
      a = range(-0.25, 0.31),
      phase = random() * tau;
    const start = xyz.length / 3;
    for (const [t, s, c] of [
      [-0.55, 0.28, 0x6d3947],
      [0.7, 0.19, 0xffb655],
      [1, 1, 0xffea96],
      [1.16, 0.94, 0xffa629],
      [1.29, 0.57, 0xff6934],
    ]) {
      const k = xyz.length / 3;
      for (let i = 0; i < n; i++) {
        const q = (i * tau) / n,
          wave = sin(q * 3 + phase),
          R = r * s * (1 + 0.085 * wave);
        point(
          x + a * h * t + R * cos(q),
          y + t * h + R * (0.101 * wave - 0.2 * sin(q)),
          z + R * sin(q),
          c,
          1 + 0.16 * wave,
        );
      }
      if (k > start) join(k - n, k, n);
    }
    lid(xyz.length / 3 - n, n, point(x + a * h, y + 1.19 * h, z, 0xaa2930));
  }
  for (const [x, z, s, side] of [
    [33.31, 6.54, 0.9],
    [31.91, 10.52, 0.78],
    [38.51, 9.53, 0.69, true],
    [23.94, 2.48, 1.1],
    [18.41, 6.54, 0.71],
    [9.54, 5.9, 0.83, true],
    [6.66, 5.52, 0.98],
    [12.79, 8.52, 0.75],
    [17.82, 12.5, 0.82],
    [36.55, 4.02, 0.79, true],
    [27.71, 5.52, 0.66],
  ]) {
    for (let i = 0; i < 6; i++) {
      const w = s * range(0.064, 0.164),
        u = i ? range(-0.34, 0.34) : 0,
        v = range(-0.04, 0.067);
      waxcap(x + (side ? -v : u), 0.019, z + (side ? u : v), w, w * (i ? 1.13 : 1.77));
    }
  }

  // Split geodes exposed in the front of a bed. An iron-stained rind,
  // two rippled agate bands, then a recessed lining of inward points.
  function geode(x, z, y, w, h, palette) {
    const n = 21;
    const section = (q, r, d) => {
      const k = r * (1 + 0.17 * sin(3 * q + x) + 0.083 * cos(6 * q));
      return [x + w * k * cos(q), y + h * k * (sin(q) + 0.37 * cos(q)), z + d];
    };
    let last;
    for (const [r, d, c] of [
      [1.17, -0.19, shale],
      [1.02, 0.105, 0x94413a],
      [0.97, 0.15, 0xed8853],
      [0.88, 0.177, shell],
      [0.835, 0.183, palette[0]],
      [0.762, 0.204, palette[1]],
      [0.728, 0.204, palette[2]],
      [0.68, 0.201, palette[0]],
      [0.46, 0.146, palette[1]],
    ]) {
      const k = xyz.length / 3;
      for (let i = 0; i < n; i++) {
        const q = (tau * i) / n;
        point(...section(q, r, d), c, 0.92 + 0.16 * sin(q * 4) + range(-0.081, 0.09));
      }
      if (last !== undefined) join(k, last, n);
      last = k;
    }
    const mid = point(x - 0.21 * w, y - 0.11 * h, z + 0.137, palette[0], 0.89);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      faces.push(last + i, last + j, mid);
      const q = (tau * i) / n;
      const t = range(0.16, 0.67),
        a = point(...section(q, 0.678, 0.191), palette[0]);
      point(...section(q + PI / n, 0.64, 0.23), palette[1], 1.41);
      point(...section(q + tau / n, 0.678, 0.19), palette[0]);
      point(...section(q + PI / n, t, 0.207), palette[2], 1.69);
      faces.push(a, a + 1, a + 3, a + 1, a + 2, a + 3, a, a + 2, a + 1);
    }
    for (let j = -2; j <= 2; j++) {
      const u = j * 0.16;
      crystal(
        x + w * u,
        y - h * (0.61 - 0.34 * u),
        z + 0.14,
        h * range(0.39, 1.16),
        0.088 * w,
        0.61 * u,
        0.021,
        palette,
      );
    }
  }
  for (const pocket of pockets) geode(...pocket);

  // Tor tops break into overlapping dark plates. Smaller, displaced
  // seams in the shadow banks continue the colour of the nearby quartz.
  for (const [x, z, h, r, c] of crags) {
    if (h > 1.9 && random() < 0.3) {
      const palette = pick([tide, iris, honey]);
      const s = min(0.83, r) * range(0.61, 1.22);
      for (let i = -2; i <= 2; i++)
        crystal(
          x + 0.147 * i * s,
          h * 0.78,
          z + 0.16,
          s * (1 - 0.22 * abs(i)),
          0.13 * s,
          0.29 * i,
          0.13,
          palette,
        );
    }
    for (let j = 0; j < 2; j++) {
      const a = j * 2.35 + x,
        t = r * range(0.23, 0.5);
      const u = x + r * 0.49 * cos(a),
        v = z + r * 0.52 * sin(a);
      const base = min(ceiling(u, v), h) - h * 0.22;
      if (base < 0.03 || clearance(u, v) > -t) continue;
      stone(u, base, v, t, h * range(0.16, 0.34), 0.67 * t, c, blend(c, 0xa56463, range(0.12, 0.45)), a, 6);
    }
  }

  // Salt and pepper inclusions lie on the actual triangulated planes.
  // Work from area so broad granite faces have the same grain as chips.
  const P = (i) => new T.Vector3().fromArray(xyz, 3 * faces[i]);
  const sample = (i) => uncut.get(faces[i]) ?? P(i);
  for (let j = rockStart; j < rockEnd; j += 3) {
    const A = sample(j),
      B = sample(j + 1),
      C = sample(j + 2);
    if (A.y < 0.075 || B.y < 0.05 || C.y < 0.05) continue;
    const normal = new T.Vector3().crossVectors(B.clone().sub(A), C.clone().sub(A));
    const area = normal.length() * 0.5;
    normal.normalize();
    if (normal.y * 0.8 + normal.z * 0.66 < 0.06 || area < 0.009) continue;
    const n = min(4, floor(area * (j < wallEnd ? 8 : 2.35) + random()));
    if (!n) continue;
    const a = P(j),
      u = P(j + 1).sub(a),
      v = P(j + 2).sub(a);
    normal.crossVectors(u, v).normalize();
    const along = new T.Vector3().crossVectors(normal, new T.Vector3(0, 1, -0.36)).normalize();
    const up = new T.Vector3().crossVectors(normal, along);
    const host = new T.Color().fromArray(rgb, 3 * faces[j]);
    for (let i = 0; i < n; i++) {
      const p = random(),
        q = random(),
        s = range(0.014, 0.063);
      const center = a
        .clone()
        .addScaledVector(u, min(p, q))
        .addScaledVector(v, 1 - max(p, q))
        .addScaledVector(normal, 0.004);
      const light = random() < 0.4 ? blend(host, shell, 0.31) : host.clone().multiplyScalar(0.39);
      const grain = (dx, dy) => {
        const at = center
          .clone()
          .addScaledVector(along, dx * s)
          .addScaledVector(up, dy * s);
        return point(at.x, at.y, at.z, light);
      };
      const k = grain(-1, -0.17);
      grain(0.44, -0.45);
      grain(1, 0.08);
      grain(-0.48, 0.49);
      quad(k, k + 1, k + 2, k + 3);
    }
  }

  // Cap the narrow spine where the two opposing shoulders meet. The
  // north edge stays low across both walking lanes of the return path.
  for (const [left, right, z] of [
    [15, 18, 6],
    [20, 27, 5],
    [29, 34, 6],
    [36, 38, 7],
  ]) {
    for (let x = left - 0.18; x < right + 0.4; x += range(0.54, 0.87)) {
      stone(x, -0.08, z, 0.62, range(0.82, 1.23), 0.371, pick(granite), 0xcc805c, range(-0.2, 0.2), 7);
    }
  }

  // Larger, isolated outgrowths landmark the bends between the two
  // galleries. Bury each fan in its own tilted plinth of split stone.
  for (const [x, z, y, s, palette] of [
    [12.58, 6.92, 1.27, 1.37, tide],
    [24.67, 9.54, 0.81, 0.91, iris],
    [33.14, 12.39, 0.81, 0.81, honey],
    [39.78, 7.78, 1.45, 1.47, tide],
    [30.23, 1.05, 2.88, 1.27, honey],
    [17.49, 1.28, 2.31, 1.55, iris],
    [6.22, 3.49, 1.95, 1.26, iris],
    [7.46, 11.82, 0.71, 0.8, tide],
  ]) {
    const bed = blend(shale, palette[0], 0.64);
    stone(x, 0, z, 0.83 * s, y + 0.16 * s, 0.56 * s, bed, palette[0], -0.19, 8);
    for (let j = -2; j <= 2; j++) {
      const q = 0.35 * j - 0.13,
        h = s * (1 - 0.18 * abs(j)) * range(0.81, 1.14);
      crystal(x + 0.172 * s * j, y - 0.07 * s, z + range(-0.21, 0.17) * s, h, h * 0.168, q, 0.18, palette);
    }
    for (let j = 0; j < 9; j++) {
      const q = (j * tau) / 9,
        r = s * range(0.17, 0.33);
      const u = x + 0.53 * s * cos(q),
        v = z + 0.36 * s * sin(q);
      stone(u, y - 0.29 * s, v, r, 0.39 * s, r * 0.83, bed, blend(bed, palette[1], 0.36), q, 6);
      if (j % 2) crystal(u, y - 0.02 * s, v, r * 1.38, r * 0.35, 0.58 * cos(q), 0.41 * sin(q), palette);
    }
  }

  // A pair of sun-bleached wedges on each lip repeat the cut stone
  // motif at the south thresholds, pointing to the east landing.
  for (const x of [13, 15])
    for (const z of [10.37, 11.64]) {
      for (const side of [-1, 1]) {
        const a = point(x + 0.155, 0.327, z, 0xffe794);
        point(x - 0.026, 0.241, z + 0.169 * side, 0xffbf52);
        point(x - 0.119, 0.216, z + 0.159 * side, 0xffdd71);
        point(x + 0.052, 0.302, z, 0xfff1ac);
        if (side < 0) quad(a, a + 1, a + 2, a + 3);
        else quad(a + 3, a + 2, a + 1, a);
      }
    }

  // Calculate shared normals before cutting the surface into the same
  // five-tile cells the field renderer culls. Fold the thin outer fringe
  // of the cutaway into the adjacent bank to save peripheral draw calls.
  const surface = new T.BufferGeometry();
  surface.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
  surface.setIndex(faces);
  surface.computeVertexNormals();
  const normal = surface.attributes.normal.array;
  const cells = new Map();
  const cols = Math.ceil(width / 5),
    rows = Math.ceil(height / 5);
  for (let i = 0; i < faces.length; i += 3) {
    const a = faces[i] * 3,
      b = faces[i + 1] * 3,
      c = faces[i + 2] * 3;
    const x = T.MathUtils.clamp(floor((xyz[a] + xyz[b] + xyz[c] + 1.5) / 15), 0, cols - 1);
    const z = T.MathUtils.clamp(floor((xyz[a + 2] + xyz[b + 2] + xyz[c + 2] + 1.5) / 15), 0, rows - 1);
    const id = x + cols * z;
    if (!cells.has(id)) cells.set(id, { position: [], normal: [], color: [], index: [], ids: new Map() });
    const cell = cells.get(id);
    for (let j = i; j < i + 3; j++) {
      const vertex = faces[j],
        k = vertex * 3;
      if (!cell.ids.has(vertex)) {
        cell.ids.set(vertex, cell.position.length / 3);
        cell.position.push(xyz[k], xyz[k + 1], xyz[k + 2]);
        cell.normal.push(normal[k], normal[k + 1], normal[k + 2]);
        cell.color.push(rgb[k], rgb[k + 1], rgb[k + 2]);
      }
      cell.index.push(cell.ids.get(vertex));
    }
  }
  const mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  for (const cell of cells.values()) {
    const g = new T.BufferGeometry();
    for (const attr of ["position", "normal", "color"])
      g.setAttribute(attr, new T.Float32BufferAttribute(cell[attr], 3));
    g.setIndex(cell.index);
    const mesh = new T.Mesh(g, mat);
    mesh.castShadow = mesh.receiveShadow = true;
    root.add(mesh);
  }
}
