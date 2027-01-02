// Magma Hideout • the drilling gallery and the caldera under Mt. Chimney.
export const name = "Magma Hideout 4F";
export const indoor = true;
// 119 (three grunts and Tabitha), 196 (Maxie). Events 1 and 7 alternate
// graphics 198/206 at the very same position. Neither gets a human stand-in.
// The compiler hands #8, the Max Revive, to the live pickup renderer.
export const actors = { 1: 0, 2: 3, 3: 3, 4: 3, 5: 2, 6: 8, 7: 0 };

export default function caldera({ T, root, map, random }) {
  const { sin, cos, PI, exp, sqrt, abs, min, max, floor, round, hypot } = Math;
  const { lerp, smoothstep: smooth } = T.MathUtils;
  const tau = PI * 2,
    sides = [-1, 1];
  const rand = (a, b) => lerp(a, b, random());
  const pick = (a) => a[floor(a.length * random())];
  const clamp = (x) => min(1, max(0, x));
  const sq = (x) => x * x;
  const grain = Float32Array.from({ length: 8192 }, () => random() - 0.5);
  function noise(x, z) {
    const i = floor(x),
      j = floor(z),
      k = i + 137 * j;
    const u = smooth(x - i, 0, 1),
      v = smooth(z - j, 0, 1);
    return lerp(
      lerp(grain[k & 8191], grain[(k + 1) & 8191], u),
      lerp(grain[(k + 137) & 8191], grain[(k + 138) & 8191], u),
      v,
    );
  }
  const swatches = new Map();
  function dye(c) {
    if (c.isColor) return c;
    if (!swatches.has(c)) swatches.set(c, new T.Color(c));
    return swatches.get(c);
  }
  const mix = (a, b, k) => dye(a).clone().lerp(dye(b), clamp(k));
  const tint = (a, k) => dye(a).clone().multiplyScalar(k);
  const night = 0x171327,
    glass = 0x38304b,
    shale = 0x53405a,
    rust = 0x813a3a;
  const coal = 0x211925,
    iron = 0x454456,
    steel = 0x898ba4,
    silver = 0xe1e3db;
  const wine = 0x61152b,
    red = 0xbe2034,
    scarlet = 0xf64836,
    cream = 0xffdfaa;
  const brass = 0xbd652e,
    gold = 0xffae3e,
    fire = tint(0xff5310, 1.91);
  const amber = tint(0xffb13d, 1.89),
    white = tint(0xffe193, 1.63);

  // Keep seams smooth until the very last step, then split into the field
  // renderer's five-tile culling cells. Use the same warm diffuse response
  // on cliff and trail, including where the sun can't reach the player.
  const pos = [],
    rgb = [],
    faces = [];
  function pt(x, y, z, c, k = 1) {
    const p = dye(c);
    rgb.push(p.r * k, p.g * k, p.b * k);
    return pos.push(x, y, z) / 3 - 1;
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
  function cap(a, n, m) {
    for (let i = 0; i < n; i++) faces.push(a + i, m, a + ((i + 1) % n));
  }
  function finish() {
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    geo.setIndex(faces);
    geo.computeVertexNormals();
    const normals = geo.attributes.normal.array;
    // The falling stream throws a high, narrow reflection on the cleft.
    for (let i = 0; i < pos.length; i += 3) {
      const dx = 16.12 - pos[i],
        dy = 1.02 - pos[i + 1],
        dz = 9.71 - pos[i + 2];
      const d = sq(dx) + sq(dy) + sq(dz);
      if (d > 12) continue;
      const f = clamp((dx * normals[i] + dy * normals[i + 1] + dz * normals[i + 2]) / sqrt(0.04 + d));
      const glow = (0.067 + 0.56 * f) * exp(-0.48 * d);
      rgb[i] += glow;
      rgb[i + 1] += 0.22 * glow;
      rgb[i + 2] += 0.027 * glow;
    }
    const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.83 });
    const patches = new Map();
    for (let i = 0; i < faces.length; i += 3) {
      const x = pos[3 * faces[i]],
        z = pos[3 * faces[i] + 2];
      const key = floor((x + 0.5) / 5) + 64 * floor((z + 0.5) / 5);
      if (!patches.has(key)) patches.set(key, { p: [], n: [], c: [], f: [], lookup: new Map() });
      const b = patches.get(key);
      for (let j = i; j < i + 3; j++) {
        const id = faces[j],
          k = id * 3;
        if (!b.lookup.has(id)) {
          b.lookup.set(id, b.p.length / 3);
          b.p.push(pos[k], pos[k + 1], pos[k + 2]);
          b.n.push(normals[k], normals[k + 1], normals[k + 2]);
          b.c.push(rgb[k], rgb[k + 1], rgb[k + 2]);
        }
        b.f.push(b.lookup.get(id));
      }
    }
    for (const b of patches.values()) {
      const g = new T.BufferGeometry();
      for (const [key, a] of [
        ["position", b.p],
        ["color", b.c],
        ["normal", b.n],
      ])
        g.setAttribute(key, new T.Float32BufferAttribute(a, 3));
      g.setIndex(b.f);
      const mesh = new T.Mesh(g, mat);
      mesh.name = "Caldera";
      root.add(mesh);
    }
  }

  // The cartridge has disconnected, unflagged metatiles on top of the
  // cliffs. Only the component reached from the warps is a walking surface.
  const { width, height, warps, tile, solid } = map;
  const cells = new Set(warps.map((w) => w.z * width + w.x));
  for (const id of cells) {
    const x = id % width,
      z = floor(id / width);
    for (const [u, v] of [
      [x - 1, z],
      [x + 1, z],
      [x, z - 1],
      [x, z + 1],
    ]) {
      if (u >= 0 && u < width && v >= 0 && v < height && !solid(u, v)) cells.add(u + v * width);
    }
  }
  const gate = warps.find((w) => tile(w.x, w.z) === 0x25e);
  const exit = warps.find((w) => tile(w.x, w.z) === 0x208);
  const equipment = [],
    cut = new Set(cells);
  let probe, stairs;
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      const id = tile(x, z);
      if (id === 0x2af && !stairs) stairs = [x + 0.5, z - 0.5];
      if (id === 0x364) probe = [x, z];
      // Two rows of the same equipment use different background tiles.
      if ([0x36d, 0x384, 0x382, 0x386, 0x365, 0x392].includes(id)) {
        const drill = id === 0x365 || id === 0x392;
        equipment.push({ x: x + 0.5, z: z + (drill ? 0.5 : 1), id, drill });
      }
      if (id >= 0x35c && id <= 0x3a9) cut.add(x + z * width);
    }
  for (let j = -1; j <= 1; j++) {
    cut.add(gate.x + j + (gate.z - 1) * width);
    cut.add(gate.x + j + gate.z * width);
    cut.add(exit.x + j + (exit.z + 1) * width);
  }

  // Trace the lava edge through the diagonal shore metatiles. In particular
  // the usable west shelf ends at 12,19 and the passage below Maxie is only
  // one tile across. Negative distances lie inside the molten pool.
  const rim = [
    [16, 9.16],
    [17.1, 9.78],
    [18.16, 9.98],
    [18.95, 10.81],
    [19.53, 11.85],
    [19.91, 12.6],
    [20.67, 13.36],
    [21.36, 13.91],
    [22.06, 15.26],
    [22, 16.08],
    [21.39, 17.1],
    [21.62, 18.08],
    [21.24, 19.32],
    [19.49, 19.39],
    [19.31, 20.38],
    [17.96, 20.5],
    [16.58, 20.35],
    [14.59, 20.51],
    [14.24, 19.68],
    [13.3, 19.39],
    [12.49, 18.4],
    [11.67, 17.53],
    [11.31, 17.37],
    [11.01, 16.32],
    [11.27, 14.9],
    [12.04, 14.08],
    [12.44, 12.96],
    [13.12, 12.17],
    [13.45, 10.96],
    [14.31, 10.23],
  ];
  function shore(x, z) {
    if (x < 7 || z < 5 || x > 26 || z > 25) return 5;
    let d = 25,
      inside = false,
      last = rim.at(-1);
    for (const p of rim) {
      const u = p[0] - last[0],
        v = p[1] - last[1],
        a = x - last[0],
        b = z - last[1];
      const k = clamp((u * a + v * b) / (u * u + v * v));
      d = min(d, sq(a - k * u) + sq(b - k * v));
      if (p[1] > z !== last[1] > z && a < (u * b) / v) inside = !inside;
      last = p;
    }
    return (inside ? -1 : 1) * sqrt(d);
  }

  // Distance to the cut, with a separate ceiling for the near side of a
  // ridge. Recover full-height rock as soon as it clears the camera ray.
  const banks = [],
    border = new Set();
  for (const k of cut) {
    for (const p of [k + 1, k - 1, k + width, k - width])
      if (!cut.has(p)) {
        border.add(k);
        border.add(p);
      }
  }
  for (const k of border) banks.push([k % width, floor(k / width), cut.has(k), cells.has(k)]);
  const local = new Map();
  function relief(x, z, lake) {
    const i = floor(x),
      j = floor(z),
      key = i + 128 * j;
    if (!local.has(key))
      local.set(
        key,
        banks.filter(([u, v]) => abs(i + 0.5 - u) < 7 && abs(j + 0.5 - v) < 7),
      );
    let d = 36,
      ceiling = 5;
    const open = cut.has(round(x) + round(z) * width);
    for (const [u, v, carved, path] of local.get(key)) {
      const dx = max(0, abs(x - u) - 0.5),
        dz = z - v;
      if (open !== carved) d = min(d, dx * dx + sq(max(0, abs(dz) - 0.5)));
      if (dz > 0.33 && path) ceiling = min(ceiling, 0.14 + 1.09 * (dz - 0.33) + 2.2 * dx);
    }
    return [min(lake, open ? -sqrt(d) : sqrt(d)), ceiling];
  }
  const vents = [
    // x, z, height, outward normal (east, south), width
    [43.38, 8.92, 1.58, 1, 0, 0.51],
    [46.97, 12.66, 1.34, -1, 0, 0.6],
    [38.39, 18.79, 1.72, 1, 0, 0.53],
    [33.59, 18.24, 1.9, -1, 0, 1.06],
    [24.33, 11.36, 1.15, 1, 0, 0.62],
    [19.1, 4.39, 1.71, 0, 1, 0.98],
    [5.99, 5.37, 1.26, 0, 1, 0.46],
    [3.38, 12.32, 1.83, 1, 0, 1.29],
    [6.65, 16.47, 1.42, -1, 0, 0.91],
    [11.18, 15.1, 1.86, 1, 0, 1.13],
    [16.17, 9.1, 2.42, 0, 1, 1.36],
    [20.4, 13.02, 1.55, -1, 0, 0.85],
    [49.63, 17.2, 1.54, -1, 0, 0.85],
    [30.37, 21.32, 0.99, 1, 0, 0.72],
    [25.65, 7.52, 1.49, -1, 0, 0.66],
    [44.09, 7.27, 0.94, 0, 1, 0.55],
    [39.13, 16.47, 1.43, 0, 1, 0.72],
    [22.41, 3.35, 1.14, 0, 1, 0.68],
    [30.72, 12.68, 1.21, -1, 0, 0.57],
    [29.38, 16.45, 1.58, 1, 0, 0.72],
  ];
  function heat(x, z) {
    let strength = 0;
    for (const [a, b, s] of vents) {
      if (abs(x - a) > 2 * s || abs(z - b) > 2 * s) continue;
      strength += exp((-1.83 * (sq(x - a) + sq(z - b))) / (s * s));
    }
    return strength;
  }
  function firelight(c, h) {
    c.r += h;
    c.g += h * (0.074 + 0.083 * clamp(h));
    c.b += h * 0.009;
    return c;
  }
  function wallColor(x, y, z, d, lake, energy) {
    const fold = noise(0.73 * x + 0.24 * y, 0.79 * z - 0.39 * y);
    const c = mix(night, glass, 0.34 + 0.7 * fold + 0.12 * y);
    c.lerp(dye(shale), clamp(0.18 + fold + 0.1 * y) * 0.52);
    c.multiplyScalar(0.49 + 0.46 * smooth(y, 0, 1.4) + 0.37 * noise(x * 3, z * 3));
    const h = energy * (0.65 + 0.35 * cos(4 * y + fold)) * exp(-0.41 * y);
    const edge = exp(-max(lake, 0) * 0.94 - max(y, 0) * 0.85);
    return firelight(c, (0.5 * edge + 0.55 * h + 0.052 * exp(-abs(d) * 1.5)) * (0.91 + fold));
  }
  // Each braid follows an actual passage, including the turn into the
  // pickup recess and the narrow catwalk back out of the basin.
  const routes = [
    [
      [46, 7],
      [45.45, 12],
      [45.83, 16.87],
      [43, 18.1],
      [42, 19.9],
      [40, 20],
      [37.5, 22.7],
      [34.08, 22.35],
      [32.25, 21.7],
      [31.35, 17.6],
      [30.3, 14.49],
      [29.17, 13.02],
      [26.01, 12.48],
      [24.86, 9.37],
      [22.04, 5.72],
      [17.4, 5.61],
      [13.4, 5.26],
      [8.89, 6.65],
      [7.87, 8.89],
      [5.82, 10.1],
      [4.98, 13.16],
      [5.54, 18.18],
      [7.14, 20.02],
      [10.11, 20.35],
      [13.06, 20.96],
      [17.84, 21.05],
      [20, 21],
    ],
    [
      [5.82, 10.1],
      [4.26, 9.19],
      [3.61, 7.23],
    ],
    [
      [10.11, 20.35],
      [10.66, 23.8],
    ],
    [
      [45.83, 16.87],
      [48.67, 16.05],
    ],
    [
      [44.6, 17.51],
      [42.64, 16.3],
    ],
  ];
  function lane(x, z) {
    let d = 9;
    for (const line of routes)
      for (let i = 1; i < line.length; i++) {
        const [a, b] = line[i - 1],
          u = line[i][0] - a,
          v = line[i][1] - b;
        const k = clamp(((x - a) * u + (z - b) * v) / (u * u + v * v));
        d = min(d, sq(x - a - k * u) + sq(z - b - k * v));
      }
    return sqrt(d);
  }
  function floorColor(x, z, d, lake, energy) {
    const grit = noise(x * 4, z * 5),
      soft = noise(0.86 * x, 0.93 * z),
      worn = lane(x, z) + 0.26 * grit + 0.45 * soft;
    const c = mix(0x713c47, 0xca7151, 0.55 + 0.62 * soft + 0.32 * grit);
    c.lerp(dye(0xf5aa67), (0.63 + 0.19 * soft) * (1 - smooth(worn, 0.06, 1.34)));
    c.multiplyScalar(0.89 + 0.27 * grit + 0.29 * soft);
    let ao = 1;
    for (const m of equipment) {
      const dx = abs(x - m.x) - 0.89,
        dz = abs(z - m.z) - (m.drill ? 0.83 : 1.39);
      if (dx < 1.3 && dz < 1.3) ao = min(ao, 0.16 + 0.84 * smooth(max(dx, dz), -0.04, 0.67));
    }
    c.multiplyScalar(ao * (0.5 + 0.5 * smooth(-d, 0, 0.66)));
    return firelight(c, 0.31 * energy + 0.81 * exp(-max(lake, 0) * 2.14));
  }

  // Jittered, continuous bedrock. Let the floor roll down into the lake,
  // so even the small overhangs have a lit underside instead of a decal.
  const step = 4,
    span = (width + 6) * step + 1;
  const surface = [];
  for (let j = 0; j <= (height + 8) * step; j++)
    for (let i = 0; i < span; i++) {
      const x = i / step - 3 + rand(-0.078, 0.078),
        z = j / step - 5 + rand(-0.078, 0.078);
      const lake = shore(x, z),
        [d, ceiling] = relief(x, z, lake);
      const energy = heat(x, z);
      const rough = noise(0.64 * x, 0.73 * z),
        chip = noise(3.3 * x, 3.51 * z);
      const foot = d + 0.09 * chip + 0.054 * rough;
      const lip = smooth(0.034 - lake, 0, 0.35);
      const heightScale = 1.81 + 1.34 * rough + 0.56 * chip + 0.58 * sin(0.52 * x - 0.82 * z);
      const shaft =
        smooth(z - exit.z, 0.46, 0.68) *
        (1 - smooth(abs(x - exit.x), 0.77, 1.14)) *
        (1 - smooth(z - exit.z, 1.31, 1.7));
      const shelf = smooth(z, 17.33, 18.63) * (1 - smooth(lake, 0.2, 0.93));
      const cutback = ceiling * (0.87 + 0.19 * rough + 0.14 * chip);
      const y =
        min(
          cutback,
          (1 - 0.92 * shelf) * heightScale * smooth(foot, 0.009, 0.89) + 0.63 * smooth(d, 0.86, 2.65),
        ) -
        0.01 +
        0.009 * chip -
        0.57 * lip -
        0.79 * shaft;
      const stone = wallColor(x, y, z, d, lake, energy).multiplyScalar(1 - 0.8 * smooth(d, 2.2, 4.9));
      const ground = d < 0.32 && lake > -0.26;
      const c = ground ? floorColor(x, z, d, lake, energy).lerp(stone, smooth(foot, -0.14, 0.25)) : stone;
      surface.push(pt(x, y, z, c));
      if (i === 0 || j === 0) continue;
      const k = surface.length - 1;
      const a = surface[k - span - 1],
        b = surface[k - 1],
        e = surface[k],
        f = surface[k - span];
      if (lake < -0.85) continue;
      if (random() < 0.5) quad(a, b, e, f);
      else quad(b, e, f, a);
    }

  // Broken columnar basalt. A shear displaces the cap, a fracture runs
  // obliquely across it, and only the faces looking into a vent get a rim.
  function basalt(x, z, r, h, base, d, lake, energy) {
    const n = pick([5, 6, 6, 7]),
      phase = random() * tau,
      slope = rand(-0.23, 0.23);
    const ex = rand(-0.19, 0.19),
      ez = rand(-0.13, 0.13),
      depth = rand(0.78, 1.17);
    const color = wallColor(x, h, z, d, lake, energy).multiplyScalar(rand(0.54, 1.09));
    const reflected = clamp(0.64 * energy + 0.74 * exp(-max(0, lake) * 1.19));
    const seam = rand(0.31, 0.7),
      cracked = reflected > 0.14 && random() < 0.58 && h - base > 0.56;
    const inset = rand(0.51, 0.84);
    const rings = [
      [0, 1.06, 0.32],
      [seam - 0.048, 1, 0.64],
    ];
    if (cracked) rings.push([seam - 0.013, 0.91, 0.45], [seam, 0.93, 1], [seam + 0.023, 1, 0.55]);
    else if (d < 1.6 && h > 1.28 && phase < 3.2) rings.push([seam, 0.95, 0.31], [seam + 0.038, 1.03, 1.4]);
    rings.push([0.89, 0.91, 1.1], [1, inset, 1.28]);
    const edge = [];
    for (let j = 0; j < n; j++) {
      const a = phase + ((j + rand(-0.23, 0.23)) * tau) / n;
      const u = cos(a) * rand(0.78, 1.12),
        v = sin(a) * depth * rand(0.8, 1.1);
      const f = clamp(0.4 + 0.6 * v + rand(-0.42, 0.36));
      edge.push([u, v, slope * u + rand(-0.125, 0.09), f, rand(0.6, 1.35)]);
    }
    let last;
    for (const [t, w, k] of rings) {
      const start = pos.length / 3;
      for (const [u, v, dy, f, gain] of edge) {
        const cap = t === 1;
        const c = tint(color, k * gain);
        if (cap) c.lerp(dye(0x907897), 0.115 * gain);
        if (t === 0.89 && gain > 1.16) c.lerp(dye(0xb48688), 0.13);
        const light = reflected * f;
        firelight(c, light * (t === seam ? 2.07 : cap ? 0.34 : 0.78 * (1 - t)) + 0.03 * f);
        if (t === seam) c.g += light * 0.28;
        pt(x + r * (w * u + ex * t), lerp(base, h, t) + dy * r * t, z + r * (w * v + ez * t), c);
      }
      if (last !== undefined) join(last, start, n);
      last = start;
    }
    cap(last, n, pt(x + ex * r, h + r * 0.024, z + ez * r, color, 1.41));
  }
  for (let j = -3; j < height + 2; j++)
    for (let i = -2; i < width; i++) {
      const x = i + rand(-0.46, 0.46) + sin(j * 1.74) * 0.31,
        z = j + rand(-0.43, 0.43);
      const lake = shore(x, z),
        [d, ceiling] = relief(x, z, lake);
      if (d < 0.26 || d > 3.45 || (d > 2 && random() < 0.44)) continue;
      if (abs(x - gate.x) < 1.49 && abs(z - gate.z) < 1.3) continue;
      const r = min(0.13 + d * 0.94, rand(0.59, 1.04)),
        energy = heat(x, z);
      const back = lake < 2.15 && z < 16;
      const peak = rand(1.34, 2.69) + 0.84 * noise(0.54 * x, 0.44 * z) + 0.71 * min(d, 1.65);
      const h = min(max(0.13, ceiling - r * 0.89), peak * (back ? 1.25 : 1) * smooth(d, 0.04, 0.81));
      basalt(x, z, r, h, -0.27, d, lake, energy);
      if (random() < 0.63 && h > 1) {
        const u = x + rand(-0.83, 0.83) * r,
          v = z + rand(-0.72, 0.72) * r;
        const l = shore(u, v),
          [s, top] = relief(u, v, l);
        if (s > 0.15)
          basalt(
            u,
            v,
            min(s + 0.05, r * rand(0.37, 0.64)),
            min(top - 0.24, h * rand(0.58, 1.16)),
            -0.13,
            s,
            l,
            heat(u, v),
          );
      }
    }

  // Loose scoria, flakes of pyrite and split shale collect at the wall
  // foot. Low chips in the track lie almost flush with the surface.
  function shard(x, y, z, r, h, c, aspect = 1) {
    const a = random() * tau,
      n = r < 0.058 ? 3 : 5,
      first = pos.length / 3;
    for (let i = 0; i < n; i++) {
      const t = a + (i * tau) / n,
        s = rand(0.71, 1.1) * r;
      pt(x + cos(t) * s, y, z + sin(t) * s * aspect, c, rand(0.45, 0.91));
    }
    cap(first, n, pt(x + r * 0.17, y + h, z - 0.19 * r, c, 1.35));
  }
  for (const k of cells) {
    const i = k % width,
      j = floor(k / width);
    if (tile(i, j) === 0x2af || (abs(i - gate.x) < 2 && j <= 8) || (abs(i - exit.x) < 1.5 && j === 21))
      continue;
    for (let m = 0; m < 6; m++) {
      const x = i + rand(-0.5, 0.5),
        z = j + rand(-0.5, 0.5);
      const lake = shore(x, z),
        [d] = relief(x, z, lake);
      if (lake < 0.09) continue;
      const edge = d > -0.24 || lake < 0.33;
      if (edge && abs(x - round(x)) < 0.34 && abs(z - round(z)) < 0.34) continue;
      const sand = floorColor(x, z, d, lake, heat(x, z));
      const r = edge ? rand(0.068, 0.23) : rand(0.017, 0.098);
      const h = edge ? r * rand(0.44, 1.42) : 0.014;
      const c = edge ? mix(glass, rust, random()) : tint(sand, rand(0.59, 1.35));
      shard(x, edge ? -0.029 : -0.005, z, r, h, c, rand(0.45, 0.99));
      for (let a = 0; a < 3; a++) {
        const u = x + rand(-2, 2) * r,
          v = z + rand(-1.7, 1.7) * r;
        shard(u, -0.006, v, r * rand(0.18, 0.49), 0.012 + h * 0.19, random() < 0.18 ? 0xffc887 : c, 0.62);
      }
    }
  }

  // A molten lake below the lip, with two currents curling around the
  // sleeping place. Narrow yellow strands flow through darker red ropes.
  const focus = map.events.find((e) => e.id === 1);
  const gx = focus.x,
    gz = focus.z;
  function current(x, z) {
    const dx = x - gx,
      dz = z - gz,
      a = Math.atan2(dz, dx);
    return (
      hypot(dx, dz) +
      0.24 * sin(3 * a + 0.27 * dz) +
      0.13 * sin(2.62 * dx + 0.75 * dz) +
      0.09 * noise(3 * x, 3 * z)
    );
  }
  const lakeMesh = new Map();
  function melt(i, j) {
    const k = i + j * 256;
    if (lakeMesh.has(k)) return lakeMesh.get(k);
    const x = 10 + (i + rand(-0.31, 0.31)) * 0.14,
      z = 8.5 + (j + rand(-0.31, 0.31)) * 0.14;
    const d = current(x, z),
      l = shore(x, z),
      curl = sin(6.8 * d + 0.72 * z + 2 * noise(0.86 * x, 0.87 * z));
    const eddy = noise(0.7 * x + 0.26 * curl, 1.19 * z) + 0.52 * noise(x * 2, z * 2);
    const hot = clamp(0.41 + eddy + 0.19 * curl + 0.38 * exp(-sq(l * 4)) + 0.29 * exp(-sq((d - 1.52) * 2.3)));
    const c = mix(0x8a1227, 0xff3706, smooth(hot, 0, 0.48));
    c.lerp(dye(0xff9b0e), sq(smooth(hot, 0.34, 1)));
    const id = pt(x, -0.28 + 0.023 * curl + 0.037 * eddy, z, c, 0.86 + hot * 0.96);
    lakeMesh.set(k, id);
    return id;
  }
  for (let j = 0; j < 92; j++)
    for (let i = 0; i < 94; i++) {
      if (shore(10 + (i + 0.5) * 0.14, 8.5 + (j + 0.5) * 0.14) > 0.21) continue;
      quad(melt(i, j), melt(i, j + 1), melt(i + 1, j + 1), melt(i + 1, j));
    }

  // Lava rafts have a luminous broken edge beneath a flaky dark crust.
  // The larger crown at the event origin is split into radial plates.
  function crust(points, x, z, y, r) {
    const n = points.length;
    let last;
    for (const [s, h, c] of [
      [1.07, -0.345, 0xe82907],
      [1, -0.208, fire],
      [0.95, -0.175, rust],
      [0.9, y - 0.034, 0x401f32],
      [0.73, y, 0x311e32],
    ]) {
      const start = pos.length / 3;
      for (const [u, v, f] of points)
        pt(lerp(x, u, s), h + r * f * 0.034, lerp(z, v, s), c, rand(0.66, 1.21));
      if (last !== undefined) join(last, start, n);
      last = start;
    }
    cap(last, n, pt(x, y + 0.013, z, 0x51405a, 0.61));
  }
  const nr = 13,
    crown = [];
  for (let i = 0; i < nr; i++) {
    const a = (tau * (i + 0.26 * sin(i * 2.57))) / nr,
      r = rand(0.98, 1.59);
    crown.push([gx + r * cos(a), gz + r * sin(a) * 0.81, random()]);
  }
  for (let i = 0; i < nr; i++) {
    const [x, z, f] = crown[i],
      [u, v, g] = crown[(i + 1) % nr];
    const a = rand(0.34, 0.6),
      b = rand(0.28, 0.67);
    const points = [
      [x, z, f],
      [(x + u) * 0.51 - 0.02 * gx, (z + v) * 0.51 - 0.02 * gz, g],
      [u, v, g],
      [lerp(gx, u, b), lerp(gz, v, b), 0.5],
      [lerp(gx, x, a), lerp(gz, z, a), 0.5],
    ];
    crust(points, gx + (x + u - 2 * gx) * 0.37, gz + (z + v - 2 * gz) * 0.37, rand(-0.122, -0.03), 1.58);
  }
  crust(
    crown.map(([u, v, f]) => [lerp(gx, u, 0.52), lerp(gz, v, 0.52), f]),
    gx,
    gz,
    -0.018,
    0.36,
  );
  for (let j = 0; j < 156; j++) {
    const x = rand(11, 22),
      z = rand(9.4, 20.2),
      d = hypot(x - gx, z - gz),
      l = shore(x, z);
    if (d < 1.82 || l > -0.08 || (l < -0.97 && random() < 0.64)) continue;
    const r = rand(0.12, 0.67),
      a = Math.atan2(z - gz, x - gx),
      p = [];
    for (let i = 0; i < 7; i++) {
      const t = (tau * i) / 7,
        u = cos(t) * r * rand(0.62, 1.13),
        v = sin(t) * r * 0.49;
      p.push([x + u * sin(a) + v * cos(a), z - u * cos(a) + v * sin(a), rand(-1, 1)]);
    }
    crust(p, x, z, rand(-0.134, -0.083), r);
  }

  // Curved incandescent filaments break up the reflection, thinning out
  // between the floating plates. Small tongues curl off the feeder vents.
  function filament(x, z, r, aspect, a, length, w, y, c) {
    const count = max(6, Math.ceil(length * r * 9));
    let last;
    for (let j = 0; j <= count; j++) {
      const t = j / count,
        u = a + t * length,
        s = 0.02 + 0.98 * sin(t * PI);
      const rad = r + 0.042 * sin(3 * u + r) + 0.034 * cos(8 * u + a);
      const start = pos.length / 3;
      for (const k of [-1, 0, 1]) {
        const b = rad + k * w * s;
        pt(x + cos(u) * b, y - 0.009 * abs(k) + 0.007 * sin(5 * u), z + sin(u) * b * aspect, k ? fire : c);
      }
      if (j) for (let k = 0; k < 2; k++) quad(last + k, start + k, start + k + 1, last + k + 1);
      last = start;
    }
  }
  for (let i = 0; i < 100; i++) {
    const a = random() * tau,
      r = rand(1.27, 5.15),
      length = rand(0.18, 1.7) / r;
    if ([a, a + length * 0.5, a + length].some((t) => shore(gx + r * cos(t), gz + 0.84 * r * sin(t)) > -0.24))
      continue;
    filament(
      gx,
      gz,
      r,
      0.84,
      a,
      length,
      rand(0.016, 0.072),
      rand(-0.219, -0.182),
      random() < 0.25 ? white : amber,
    );
  }
  function sparks(x, z, size, spread = 0.49) {
    for (let i = 0; i < 17; i++) {
      const h = random() ** 2 * size,
        r = rand(0.009, 0.042) * (1 - (0.51 * h) / size);
      const u = x + spread * (rand(-1, 1) + 0.34 * sin(5 * h)),
        v = z + rand(-spread, spread);
      const a = pt(u - r, h, v, fire),
        b = pt(u, h - 0.054, v, red);
      const c = pt(u + r, h, v, amber),
        d = pt(u + r, h + r * 2.5, v, white);
      quad(a, b, c, d);
    }
  }
  for (const [x, z] of [
    [12.28, 15.36],
    [18.96, 18.19],
    [16.13, 10.83],
    [20.79, 16.04],
    [14.61, 13.13],
  ]) {
    for (let j = 0; j < 3; j++) filament(x, z, 0.18 + 0.19 * j, 0.8, j * 2, 4.7, 0.045, -0.19, amber);
    for (let j = 0; j < 7; j++) {
      const r = rand(0.027, 0.145);
      shard(x + rand(-0.32, 0.32), -0.25, z + rand(-0.27, 0.27), r, r * 1.74, amber);
    }
    sparks(x, z, 1.6);
  }

  // Enamel over pressed steel. All the machines use the same clipped
  // corners, folded edges, brass washers and dark gasket below the lid.
  function panel(x, y, z, w, h, d, c, b = 0.06) {
    const u = w * 0.5,
      v = d * 0.5,
      r = min(u * 0.68, v * 0.68, b);
    // At badge scale a single bevel is enough. Keep the full edge roll
    // for the larger, silhouette-defining pieces of bodywork.
    const fine = min(u, v) < 0.064 && h < 0.18;
    const shape = fine
      ? [
          [-u, -v],
          [u, -v],
          [u, v],
          [-u, v],
        ]
      : [
          [-u, -v + r],
          [-u + r, -v],
          [u - r, -v],
          [u, -v + r],
          [u, v - r],
          [u - r, v],
          [-u + r, v],
          [-u, v - r],
        ];
    const n = shape.length;
    const top = y + 0.5 * h,
      lip = min(r * 0.53, h * 0.32);
    const first = pos.length / 3;
    for (const [height, inset, gain] of [
      [y - 0.5 * h, 0, 0.47],
      [top - lip, 0, 0.88],
      [top, lip, 1.12],
    ]) {
      for (const [a, b] of shape) pt(x + a * (1 - inset / u), height, z + b * (1 - inset / v), c, gain);
    }
    join(first, first + n, n);
    join(first + n, first + 2 * n, n);
    cap(first + 2 * n, n, pt(x, top, z, c));
  }
  // A profile can turn on the vertical axis or on the spindle of a drill.
  function turn(x, y, z, rows, n = 12, axis = 0) {
    const vertex = (r, a, t, c, k) =>
      axis === 0
        ? pt(x + r * cos(a), y + t, z + r * sin(a), c, k)
        : pt(x + axis * r * cos(a), y - r * sin(a), z + axis * t, c, k);
    let last;
    for (const [t, r, c, gain = 1] of rows) {
      const start = pos.length / 3;
      for (let j = 0; j < n; j++) vertex(r, (j * tau) / n, t, c, gain);
      if (last !== undefined) join(last, start, n);
      last = start;
    }
    const [t, , c] = rows.at(-1);
    cap(last, n, vertex(0, 0, t, c, 1));
  }
  function tube(c, r, points, steps = points.length * 2, n = 6) {
    const curve = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
    const pipe = new T.TubeGeometry(curve, steps, r, n, false);
    const attr = pipe.attributes.position,
      first = pos.length / 3;
    for (let j = 0; j <= steps; j++)
      for (let i = 0; i < n; i++) {
        const k = j * (n + 1) + i;
        pt(attr.getX(k), attr.getY(k), attr.getZ(k), c, 0.83 + 0.17 * pipe.attributes.normal.getY(k));
      }
    for (let j = 0; j < steps; j++) join(first + j * n, first + (j + 1) * n, n);
  }
  function lamp(x, y, z, r) {
    turn(
      x,
      y,
      z,
      [
        [0, r, coal],
        [r * 0.19, r, brass],
        [r * 0.32, 0.79 * r, gold],
        [r * 1.61, r * 0.78, amber],
        [r * 1.86, r * 0.61, white],
        [r * 1.93, 0.64 * r, red],
        [r * 2, r * 0.47, brass],
      ],
      8,
    );
  }
  // The peak insignia is laid in the enamel with a narrow bare-metal keyline.
  function peak(x, y, z, r) {
    const v = (u, w, c) => pt(x + r * u, y, z + r * w, c);
    for (const s of sides) {
      const c = s > 0 ? silver : cream;
      const a = v(s * 0.99, 0.65, c),
        b = v(s * 0.56, -0.66, c),
        d = v(0, -0.11, c);
      const e = v(0, 0.4, c),
        f = v(s * 0.43, -0.04, c),
        g = v(s * 0.59, 0.65, c);
      if (s > 0) faces.push(a, b, g, b, f, g, b, d, f, f, d, e);
      else faces.push(a, g, b, b, g, f, b, f, d, f, e, d);
    }
  }
  function turbine(x, y, z, r) {
    turn(
      x,
      y,
      z,
      [
        [0, r, wine],
        [0.071, r, red],
        [0.095, r * 0.91, cream],
        [0.097, r * 0.8, iron],
        [0.082, r * 0.75, night],
      ],
      16,
    );
    for (let i = 0; i < 9; i++) {
      const a = (tau * i) / 9;
      const blade = (k, s, h, c) => pt(x + r * k * cos(a + s), y + h, z + r * k * sin(a + s), c);
      quad(
        blade(0.19, 0, 0.117, steel),
        blade(0.26, 0.48, 0.118, silver),
        blade(0.75, 0.73, 0.142, steel),
        blade(0.69, 0.26, 0.093, iron),
      );
    }
    turn(
      x,
      y,
      z,
      [
        [0.09, r * 0.28, iron],
        [0.136, r * 0.28, brass],
        [0.158, r * 0.19, gold],
      ],
      9,
    );
  }
  function screen(x, y, z, w) {
    panel(x, y, z, w, 0.26, 0.34, iron);
    panel(x, y + 0.131, z, w * 0.89, 0.026, 0.255, night);
    panel(x - w * 0.19, y + 0.152, z, w * 0.42, 0.024, 0.194, 0x207575);
    for (let i = 0; i < 4; i++) {
      const bar = 0.058 + 0.086 * sq(sin(3.86 * i + 0.9));
      panel(x + w * (i * 0.088 - 0.32), y + 0.17, z + 0.08 - bar * 0.5, w * 0.047, 0.013, bar, 0x7bffdf);
    }
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < 3; i++) {
        const c = i === 2 && j ? amber : j ? steel : cream;
        panel(x + w * (0.09 + 0.114 * i), y + 0.158, z + 0.053 - j * 0.11, w * 0.082, 0.044, 0.072, c);
      }
  }
  const cabinetHeight = (z) => (z > 20 ? 0.97 : 1.64);
  function plant(x, z, fan) {
    // The three banks on the near lip are sunk into the bedrock. Leave
    // the path and the tiles behind the machinery visible over their roofs.
    const h = cabinetHeight(z);
    panel(x, 0.14, z, 1.84, 0.35, 2.79, coal, 0.23);
    panel(x, 0.28, z, 1.82, 0.14, 2.68, brass, 0.16);
    panel(x, 0.5 * h + 0.12, z - 0.11, 1.72, h - 0.24, 2.38, fan ? iron : wine, 0.22);
    for (const s of sides) {
      const u = x + s * 0.785;
      panel(u, h * 0.53, z - 0.09, 0.286, h * 0.99, 2.46, red, 0.12);
      for (const v of [-0.92, 0.81]) {
        panel(u, h * 0.87, z + v, 0.31, h * 0.34, 0.29, cream);
        turn(
          u,
          h * 1.04,
          z + v,
          [
            [0, 0.078, coal],
            [0.03, 0.067, steel],
          ],
          6,
        );
      }
      panel(u, 0.54, z + 1.14, 0.25, 0.65, 0.28, iron);
      for (let j = 0; j < 3; j++) panel(u, 0.51 + j * 0.094, z + 1.281, 0.166, 0.041, 0.034, brass);
      tube(coal, 0.061, [
        [u, 0.42, z + 1.1],
        [u + s * 0.084, 0.36, z + 1.25],
        [x + s * 0.53, 0.15, z + 1.39],
        [x + s * 0.41, 0.24, z + 1.22],
      ]);
    }
    panel(x, h - 0.06, z - 0.23, 1.51, 0.24, 2.08, wine, 0.17);
    if (fan) {
      panel(x, h + 0.056, z - 0.29, 1.43, 0.158, 1.94, 0xc38e56, 0.17);
      panel(x, h + 0.133, z - 0.29, 1.29, 0.082, 1.74, cream, 0.16);
      turbine(x, h + 0.17, z - 0.44, 0.59);
      for (let j = 0; j < 4; j++) panel(x, h + 0.177, z + 0.24 + j * 0.081, 0.74, 0.037, 0.038, iron);
      screen(x, h * 0.67, z + 1.146, 1.19);
      panel(x, h * 0.38, z + 1.09, 1.07, 0.27, 0.19, coal);
      for (let j = 0; j < 7; j++) panel(x - 0.428 + j * 0.143, h * 0.38, z + 1.2, 0.047, 0.155, 0.034, steel);
    } else {
      panel(x, h + 0.085, z - 0.125, 1.45, 0.24, 2.16, red, 0.21);
      panel(x, h + 0.173, z - 0.125, 1.27, 0.091, 1.88, scarlet, 0.18);
      peak(x, h + 0.224, z - 0.073, 0.41);
      for (const s of sides) {
        panel(x + 0.32 * s, h * 0.56, z + 1.067, 0.608, h * 0.75, 0.203, 0xd8a766, 0.074);
        for (let j = 0; j < 5; j++)
          panel(x + 0.32 * s, h * (0.39 + 0.09 * j), z + 1.171, 0.4, h * 0.044, 0.05, coal);
        for (const v of [-0.93, 0.73]) {
          panel(x + s * 0.39, h + 0.216, z + v, 0.46, 0.041, 0.19, iron);
          for (let j = -1; j <= 1; j++)
            panel(x + s * 0.39 + j * 0.12, h + 0.244, z + v, 0.063, 0.03, 0.157, cream);
        }
      }
    }
  }
  function crawler(x, z, facing) {
    const f = facing ? 1 : -1;
    // Independent tracks with inset rollers, raised cleats and headlamps.
    for (const s of sides) {
      const u = x + s * 0.666;
      panel(u, 0.257, z, 0.515, 0.47, 1.54, night, 0.174);
      for (let i = -3; i <= 3; i++) panel(u, 0.491, z + i * 0.192, 0.49, 0.062, 0.103, iron);
      for (const v of sides) {
        turn(
          u,
          0.254,
          z + v * 0.729,
          [
            [0, 0.17, coal],
            [0.062, 0.155, iron],
            [0.071, 0.093, steel],
            [0.089, 0.061, coal],
          ],
          9,
          v,
        );
        panel(u, 0.54, z + v * 0.62, 0.5, 0.203, 0.292, red, 0.054);
        panel(u, 0.551, z + v * 0.766, 0.248, 0.089, 0.043, f * v > 0 ? amber : scarlet);
      }
      panel(u, 0.57, z, 0.537, 0.132, 1.107, 0xa5a5b3, 0.14);
      panel(u, 0.635, z, 0.334, 0.071, 0.724, iron, 0.063);
      for (let i = -2; i <= 2; i++) panel(u, 0.67, z + 0.132 * i, 0.27, 0.035, 0.049, steel);
    }
    panel(x, 0.458, z - 0.132 * f, 1.194, 0.505, 1.13, wine, 0.23);
    panel(x, 0.668, z - 0.21 * f, 1.006, 0.467, 1.04, red, 0.21);
    panel(x, 0.879, z - 0.27 * f, 0.8, 0.16, 0.964, 0xcd3c38, 0.16);
    for (const s of sides) {
      const u = x + s * 0.395;
      tube(silver, 0.074, [
        [u, 0.619, z - f * 0.79],
        [u, 0.921, z - f * 0.67],
        [u, 0.96, z - f * 0.17],
        [u, 0.795, z + 0.19 * f],
      ]);
      panel(x + s * 0.316, 0.593, z - 0.75 * f, 0.111, 0.293, 0.082, brass);
    }
    for (let i = 0; i < 4; i++) panel(x, 0.962, z + f * (i * 0.104 - 0.61), 0.396, 0.031, 0.063, night);
    if (facing) {
      turn(
        x,
        0.555,
        z,
        [
          [0.04, 0.405, iron],
          [0.144, 0.394, silver],
          [0.18, 0.37, iron],
          [0.272, 0.356, steel],
          [0.292, 0.33, night],
          [0.32, 0.3, iron],
          [0.941, 0.022, silver],
        ],
        14,
        1,
      );
      const helix = [];
      for (let i = 0; i <= 36; i++) {
        const a = (i * tau) / 12,
          r = 0.309 - (0.268 * i) / 36;
        helix.push([x + r * cos(a), 0.555 + r * sin(a), z + 0.306 + i * 0.0166]);
      }
      tube(silver, 0.038, helix, 48, 6);
    } else {
      turbine(x, 0.935, z + 0.382, 0.323);
      panel(x, 0.518, z + 0.781, 0.515, 0.33, 0.092, coal);
      for (let i = -1; i <= 1; i++) panel(x, 0.52 + 0.078 * i, z + 0.832, 0.466, 0.034, 0.04, steel);
      for (const s of sides) {
        const u = x + s * 0.412;
        turn(
          u,
          0.694,
          z + 0.556,
          [
            [0, 0.12, iron],
            [0.25, 0.106, steel],
            [0.31, 0.117, silver],
            [0.317, 0.076, night],
          ],
          8,
        );
      }
    }
  }
  for (const { x, z, id, drill } of equipment) {
    if (drill) crawler(x, z, id === 0x392);
    else plant(x, z, id === 0x382 || id === 0x386);
  }
  {
    const [x, z] = probe;
    panel(x, 0.095, z - 0.352, 0.9, 0.23, 1.53, iron, 0.12);
    panel(x, 0.421, z, 0.795, 0.614, 0.71, wine, 0.126);
    panel(x, 0.683, z, 0.849, 0.103, 0.724, brass);
    screen(x, 0.84, z, 0.883);
    turn(x, 0.168, z - 0.76, [
      [0, 0.359, iron],
      [0.214, 0.33, red],
      [0.315, 0.247, brass],
      [0.836, 0.183, cream],
      [0.914, 0.297, iron],
      [1.006, 0.325, brass],
      [1.06, 0.284, gold],
      [1.08, 0.235, amber],
      [1.276, 0.17, white],
      [1.333, 0.088, cream],
    ]);
    for (const s of sides) {
      const u = x + s * 0.31;
      tube(scarlet, 0.042, [
        [u, 0.48, z],
        [u + s * 0.077, 0.292, z - 0.576],
        [u, 0.421, z - 0.834],
        [x, 0.786, z - 0.826],
      ]);
    }
    for (let j = 0; j < 4; j++)
      panel(x - 0.228 + j * 0.152, 0.42, z + 0.361, 0.071, 0.211, 0.029, j === 3 ? amber : steel);
  }

  function chevron(x, y, z, s, w, c) {
    for (const q of sides) {
      const a = pt(x, y, z + 0.16 * s, c),
        b = pt(x + q * w, y, z - 0.068 * s, c);
      const d = pt(x + q * w, y, z - 0.166 * s, c),
        e = pt(x, y, z + 0.054 * s, c);
      if (s * q > 0) quad(a, b, d, e);
      else quad(e, d, b, a);
    }
  }
  // Recessed pressure door to 3F/1R. The tunnel and the entire lintel
  // sit north of the tile center, clear of a trainer arriving from 3F.
  {
    const { x, z } = gate;
    const profile = [
      [-1, 0],
      [-1, 1.2],
      [-0.85, 1.61],
      [-0.5, 1.9],
      [0, 2.01],
      [0.5, 1.9],
      [0.85, 1.61],
      [1, 1.2],
      [1, 0],
    ];
    let last;
    for (const [k, d, c] of [
      [1.43, -0.91, coal],
      [1.44, -0.47, iron],
      [1.38, -0.364, wine],
      [1.33, -0.341, red],
      [1.26, -0.305, scarlet],
      [1.22, -0.306, red],
      [1.18, -0.34, brass],
      [1.145, -0.31, gold],
      [1.12, -0.305, iron],
      [1, -0.382, coal],
      [1, -0.618, 0x241324],
      [0.94, -1.17, 0x070510],
    ]) {
      const start = pos.length / 3;
      for (const [u, v] of profile) pt(x + k * u * 0.87, v * (0.43 + 0.57 * k) - 0.03, z + d, c);
      if (last !== undefined)
        for (let j = 0; j < profile.length - 1; j++) quad(last + j, start + j, start + j + 1, last + j + 1);
      last = start;
    }
    const center = pt(x, 0.58, z - 1.175, 0x080414);
    for (let i = 0; i < 8; i++) faces.push(last + i, center, last + i + 1);
    faces.push(last + 8, center, last);
    for (const s of sides) {
      const u = x + s * 1.082;
      panel(u, 0.24, z - 0.47, 0.622, 0.536, 0.933, iron, 0.14);
      panel(u, 0.467, z - 0.467, 0.661, 0.104, 0.86, brass);
      panel(u, 1.027, z - 0.396, 0.467, 1.082, 0.497, wine, 0.124);
      panel(u, 1.007, z - 0.133, 0.246, 0.924, 0.12, coal);
      for (let j = 0; j < 3; j++)
        panel(u, 0.764 + 0.232 * j, z - 0.067, 0.14, 0.165, 0.042, j === 2 ? white : amber);
      tube(steel, 0.047, [
        [u, 0.676, z - 0.267],
        [u + s * 0.213, 0.813, z - 0.311],
        [u + s * 0.253, 1.28, z - 0.38],
        [u + s * 0.108, 1.686, z - 0.457],
      ]);
      for (const j of [1, 2, 3]) {
        const [a, b] = profile[j];
        turn(
          x - a * s * 1.099,
          b * 1.147,
          z - 0.331,
          [
            [0, 0.061, night],
            [0.073, 0.049, steel],
          ],
          6,
          1,
        );
      }
    }
    panel(x, 2.237, z - 0.583, 0.733, 0.352, 0.501, wine, 0.115);
    for (const s of sides)
      tube(
        cream,
        0.045,
        [
          [x + s * 0.26, 2.121, z - 0.308],
          [x + s * 0.14, 2.344, z - 0.308],
          [x, 2.219, z - 0.308],
        ],
        4,
      );
    panel(x, -0.035, z - 0.122, 1.687, 0.107, 1.27, iron);
    for (let i = 0; i < 3; i++) panel(x, 0.015, z - 0.245 - i * 0.24, 1.61, 0.026, 0.136, coal);
    chevron(x, 0.029, z + 0.194, -1, 0.46, amber);
  }

  // Paired steel stair treads (2af). A shallow sawtooth preserves the
  // boot plane on both tracks. All risers and handrails stay outside it.
  {
    const [x, z] = stairs;
    panel(x, -0.093, z + 2, 2, 0.183, 4, night);
    for (const s of sides) {
      const u = x + s * 1.027;
      panel(u, 0.052, z + 2, 0.137, 0.19, 4.04, wine);
      for (let j = 0; j < 5; j++) {
        const v = z + 0.123 + j * 0.93;
        panel(u, 0.237, v, 0.144, 0.515, 0.156, iron);
        panel(u, 0.341, v, 0.155, 0.126, 0.169, red);
        if (!(j % 2)) lamp(u, 0.471, v, 0.091);
      }
      for (const h of [0.274, 0.489])
        tube(
          h > 0.3 ? scarlet : steel,
          h > 0.3 ? 0.048 : 0.027,
          [
            [u, 0.106, z],
            [u, h, z + 0.232],
            [u, h, z + 3.78],
            [u, 0.106, z + 4],
          ],
          12,
        );
    }
    for (let j = 0; j < 12; j++) {
      const v = z + (j + 0.5) / 3;
      panel(x, -0.023, v, 1.919, 0.071, 0.302, j % 2 ? iron : 0x353243);
      for (const s of sides) {
        const u = x + s * 0.488;
        panel(u, 0.005, v + 0.079, 0.829, 0.036, 0.114, brass);
        panel(u, 0.024, v + 0.117, 0.788, 0.009, 0.039, gold);
        for (let i = -2; i <= 2; i++) {
          const a = u + i * 0.151;
          quad(
            pt(a - 0.026, 0.017, v, steel),
            pt(a + 0.017, 0.017, v, steel),
            pt(a + 0.026, 0.017, v - 0.115, iron),
            pt(a - 0.017, 0.017, v - 0.115, iron),
          );
        }
      }
    }
  }

  // The second warp faces south. The light sill and steps disappearing
  // under the rock are visible even from the one-tile approach at Maxie.
  {
    const { x, z } = exit;
    panel(x, -0.035, z + 0.062, 1.066, 0.106, 1.02, iron);
    for (let j = 0; j < 2; j++) chevron(x, 0.029, z - 0.14 + j * 0.311, 1, 0.371, j ? white : gold);
    for (let j = 0; j < 6; j++) {
      const v = z + 0.62 + j * 0.139,
        h = 0.026 - j * 0.103;
      panel(x, h - 0.069, v, 1.28, 0.131, 0.156, tint(steel, 1 - j * 0.166));
      panel(x, h, v - 0.048, 1.17, 0.026, 0.039, tint(cream, 1 - j * 0.17));
    }
    for (const s of sides) {
      const u = x + 0.767 * s;
      panel(u, -0.171, z + 1, 0.257, 0.812, 1.15, iron);
      panel(u, 0.246, z + 1, 0.294, 0.116, 1.14, red);
      panel(u, 0.193, z + 0.7, 0.34, 0.449, 0.404, wine);
      lamp(u, 0.413, z + 0.7, 0.142);
      for (let j = 0; j < 3; j++) panel(u, 0.312, z + 0.984 + j * 0.203, 0.231, 0.069, 0.104, brass);
    }
    panel(x, -0.015, z + 1.562, 1.478, 0.31, 0.273, coal);
    panel(x, 0.127, z + 1.552, 1.47, 0.077, 0.281, red);
  }

  // The seams open at the foot of the cliff. Build both lips of the
  // fracture and a recessed, incandescent core following the same break.
  for (const [x, z, h, nx, nz, r] of vents) {
    const feeder = shore(x, z) < 0.53;
    const out = (u, v) => [x + u * nz + v * nx, z - u * nx + v * nz];
    const section = [
      [-1, -0.46, night],
      [-0.64, -0.158, glass],
      [-0.34, 0.082, rust],
      [-0.213, 0.115, 0xf24918],
      [-0.139, 0.056, fire],
      [-0.029, 0.044, amber],
      [0.065, 0.048, white],
      [0.12, 0.065, fire],
      [0.154, 0.103, 0xe65319],
      [0.32, 0.08, rust],
      [0.62, -0.19, 0x642f40],
      [1, -0.49, night],
    ];
    let seam = 0;
    const path = [];
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      seam = seam * 0.44 + 0.071 * sin(i * 1.79 + z) + rand(-0.129, 0.129);
      path.push([seam, lerp(feeder ? -0.34 : -0.09, h, t), -0.42 * t * t, rand(0.43, 1.19) * (1 - t * 0.99)]);
    }
    const first = pos.length / 3,
      n = section.length;
    for (let i = 0; i < path.length; i++) {
      const [u, y, d, w] = path[i];
      for (const [s, v, c] of section) {
        const end = smooth(i, 7, 10);
        const [a, b] = out(
          r * (u + s * max(w, abs(s) * (0.94 - (0.54 * i) / 10))),
          d + v + rand(-0.017, 0.017) - 0.14 * end,
        );
        pt(a, y + abs(s) * (rand(-0.07, 0.07) - 0.22 * end), b, c, rand(0.77, 1.16));
      }
      if (i) {
        const a = first + (i - 1) * n;
        for (let j = 0; j < n - 1; j++) quad(a + j, a + j + 1, a + j + n + 1, a + j + n);
      }
    }
    // Return the fractured face into the stone where the cliff steps
    // back. This also closes the silhouette when viewed along the vein.
    const [backX, backZ] = out(0, -0.61);
    const back = pt(backX, 0.39 * h, backZ, night);
    for (let i = 0; i < path.length - 1; i++) {
      const k = first + i * n;
      faces.push(k, k + n, back, k + n - 1, back, k + 2 * n - 1);
    }
    const last = first + (path.length - 1) * n;
    for (let j = 0; j < n - 1; j++) faces.push(last + j, last + j + 1, back);
    // Fingers of melt and small splinters cooling in the apron.
    for (const s of sides)
      for (let i = 0; i < 5; i++) {
        const k = rand(0.29, 0.88),
          [u, v] = out(k * s * r, rand(-0.11, 0.055));
        const a = rand(0.063, 0.14) * r;
        basalt(u, v, a, rand(0.12, 0.51) * h, -0.09, 0.04, 0.42, 0.55);
      }
    const [u, v] = out(0, 0.071);
    sparks(u, v, h * 0.87, feeder ? 0.45 : 0.124);
    if (feeder) {
      filament(u, v, 0.461, 0.88, 0.4, 4.52, 0.048, -0.17, white);
      filament(u, v, 0.572, 0.94, 0.3, 3.88, 0.037, -0.173, amber);
    } else {
      // Very low branching root cracks, tapering into the cooled trail.
      for (const side of sides) {
        let last,
          drift = 0;
        for (let i = 0; i <= 8; i++) {
          const t = i / 8,
            k = 1.02 - t,
            w = rand(0.032, 0.081) * k;
          drift += rand(-0.09, 0.09);
          const start = pos.length / 3;
          for (let j = -3; j <= 3; j++) {
            const [a, b] = out(side * r * (0.097 + 0.86 * t) + drift, 0.024 + 0.51 * t + j * w * 0.62);
            const c = [amber, fire, rust, coal][abs(j)];
            pt(a, 0.008 - abs(j) * 0.002, b, c, k + 0.13);
          }
          if (i)
            for (let j = 0; j < 6; j++) {
              if (side === 1) quad(last + j, last + j + 1, start + j + 1, start + j);
              else quad(last + j, start + j, start + j + 1, last + j + 1);
            }
          last = start;
        }
      }
    }
  }

  // Spalled clinker follows the lava line. Keep the south lip low enough
  // for Maxie's feet and leave the mouth of the north vent exposed.
  for (let i = 0; i < rim.length; i++) {
    const [x, z] = rim[i],
      [u, v] = rim[(i + 1) % rim.length];
    const length = hypot(u - x, v - z),
      dx = (u - x) / length,
      dz = (v - z) / length;
    for (let s = rand(0, 0.18); s < length; s += rand(0.083, 0.21)) {
      const inset = rand(0.016, 0.19);
      const a = x + dx * s - dz * inset,
        b = z + dz * s + dx * inset;
      if ((abs(a - 16) < 0.57 && b < 10) || (abs(a - probe[0]) < 0.5 && abs(b - probe[1]) < 0.88)) continue;
      const band = sin(a * 4.17 + b * 3.5) + noise(a * 1.12, b * 1.37);
      if (band < -0.58 || random() < 0.15) continue;
      const size = rand(0.075, 0.247),
        h = rand(-0.06, 0.053) + 0.052 * band;
      const c = mix(0x562538, 0xac4127, random());
      const shape = [];
      for (let j = 0; j < 6; j++) {
        const t = (tau * j) / 6,
          q = cos(t) * size * rand(0.86, 1.19),
          p = sin(t) * size * 0.61;
        shape.push([a + dx * q - dz * p, b + dz * q + dx * p]);
      }
      let last;
      for (const [k, y, color] of [
        [1.1, -0.314, fire],
        [1, -0.104, 0xe64a1a],
        [0.78, h, c],
      ]) {
        const start = pos.length / 3;
        for (const [px, pz] of shape) pt(lerp(a, px, k), y + rand(-0.023, 0.022), lerp(b, pz, k), color);
        if (last !== undefined) join(last, start, shape.length);
        last = start;
      }
      cap(last, shape.length, pt(a, h + 0.032, b, mix(glass, rust, 0.51)));
    }
  }

  // A narrow run of fresh melt turns over the basalt sill and spreads
  // into the head of the pool. Fluted ridges catch the brighter streaks.
  const flow = [
    [16.16, 1.43, 8.94, 0.12],
    [16.11, 1.28, 9.14, 0.15],
    [16.07, 1.11, 9.25, 0.23],
    [16.17, 0.91, 9.32, 0.2],
    [16.21, 0.67, 9.34, 0.22],
    [16.21, 0.41, 9.38, 0.21],
    [16.18, 0.22, 9.46, 0.28],
    [16.12, 0.12, 9.62, 0.34],
    [16.05, -0.13, 9.8, 0.41],
    [16.02, -0.21, 9.99, 0.54],
    [15.93, -0.26, 10.27, 0.71],
    [15.89, -0.32, 10.45, 0.75],
  ];
  const colors = [rust, 0xe7300c, amber, fire, 0xfd5507, white, amber, fire, 0xe92308, rust];
  for (let i = 0; i < flow.length; i++) {
    const [x, y, z, w] = flow[i],
      n = colors.length,
      start = pos.length / 3;
    for (let j = 0; j < n; j++) {
      const t = (2 * j) / (n - 1) - 1;
      pt(
        x + t * w,
        y - 0.083 * t * t,
        z - 0.18 * t * t + 0.018 * sin(0.72 * i + j * 1.4),
        colors[j],
        rand(0.84, 1.14),
      );
      if (j && i) quad(start + j - n - 1, start + j - 1, start + j, start + j - n);
    }
  }
  for (const s of sides)
    for (let j = 0; j < 5; j++) {
      const x = 16 + s * (0.36 + j * 0.13),
        z = 9.2 + 0.12 * j;
      basalt(x, z, rand(0.17, 0.31), rand(0.36, 1.17), -0.3, 0.22, 0.06, 1.21);
    }

  // Service lines hug the back of each paired generator, entering separate
  // brass glands. The insulated return is lower than the supply.
  for (const { x, z, id } of equipment) {
    if (id !== 0x382 && id !== 0x386) continue;
    const mate = equipment.find((m) => !m.drill && abs(m.x - x) === 2 && abs(m.z - z) <= 1);
    if (!mate) continue;
    const s = Math.sign(mate.x - x),
      h = cabinetHeight(z);
    for (const j of [-1, 1]) {
      const a = x + s * 0.54,
        b = mate.x - s * 0.51,
        v = z - 1.03 + j * 0.092,
        u = mate.z - 1.03 + j * 0.092;
      for (const [p, q] of [
        [a, v],
        [b, u],
      ])
        turn(
          p,
          h + 0.114,
          q,
          [
            [0, 0.085, coal],
            [0.135, 0.084, brass],
            [0.16, 0.071, iron],
          ],
          7,
        );
      tube(
        j > 0 ? coal : wine,
        0.053,
        [
          [a, h + 0.259, v],
          [a + 0.07 * s, h + 0.353, v],
          [(a + b) * 0.5, h + 0.392 + j * 0.037, (u + v) * 0.5],
          [b - 0.07 * s, h + 0.361, u],
          [b, h + 0.259, u],
        ],
        10,
      );
    }
  }

  // Two fans of columnar basalt frame the feeder. The seams dip together
  // across neighbouring shafts, but the broken crowns step independently.
  for (const [x, z, r, h, lean] of [
    [13.32, 11.71, 0.45, 2.36, -0.34],
    [13.94, 11.23, 0.48, 2.93, -0.38],
    [14.54, 10.67, 0.43, 1.77, -0.24],
    [15.14, 10.12, 0.31, 1.26, -0.18],
    [14.37, 11.38, 0.27, 1.29, -0.16],
    [13.52, 12.24, 0.32, 1.07, -0.19],
    [17.21, 10.12, 0.39, 1.68, 0.22],
    [17.83, 10.41, 0.51, 2.58, 0.43],
    [18.53, 10.91, 0.42, 2.14, 0.31],
    [18.04, 11.02, 0.29, 1.27, 0.17],
    [19.03, 11.87, 0.38, 1.09, 0.18],
  ]) {
    const seam = 0.51 + 0.13 * sin(x * 2.3 + z);
    const angle = x * 1.4 + z,
      slope = 0.51 * sin(3 * x + z);
    const rind = mix(shale, 0xbc7957, 0.17 + 0.16 * sin(4 * z));
    let last;
    for (const [t, w, c] of [
      [0, 1.23, rust],
      [0.22, 1, coal],
      [seam - 0.055, 0.97, glass],
      [seam, 0.86, night],
      [seam + 0.031, 1, 0x865056],
      [0.91, 0.94, glass],
      [0.98, 0.83, rind],
      [1, 0.68, shale],
    ]) {
      const start = pos.length / 3;
      for (let j = 0; j < 6; j++) {
        const a = angle + (j * tau) / 6,
          u = cos(a),
          v = sin(a);
        const width = r * w * (1 + 0.14 * sin(4 * a + z));
        const px = x + t * lean + width * (u + 0.16 * v),
          pz = z + width * v - 0.07 * t;
        const ceiling = relief(px, pz, shore(px, pz))[1];
        const y = min(ceiling, lerp(-0.61, h, t) + r * t * (slope * u - 0.29 * v + 0.16 * sin(3 * a)));
        const face = clamp(0.46 + 0.38 * v - 0.45 * u * Math.sign(lean));
        const color = tint(c, 0.68 + 0.34 * cos(2 * a) + 0.32 * face);
        const heat = face * (0.92 * exp(-1.5 * max(0, y)) + (t === seam ? 0.76 : 0));
        pt(px, y, pz, firelight(color, heat));
      }
      if (last !== undefined) join(last, start, 6);
      last = start;
    }
    const u = x + lean,
      v = z - 0.07;
    cap(last, 6, pt(u, min(h + 0.018, relief(u, v, shore(u, v))[1]), v, glass));
  }

  finish();
}
