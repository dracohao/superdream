// Route 126. The drowned rim of Sootopolis and three outlying dive pools.
export const name = "Underwater Route 126";
export const actors = {};

export default function caldera(brush) {
  const { T, root, map, random } = brush;
  const { width, height, solid, tile, signs } = map;
  const { x: gateX, z: gateZ } = map.warps[0];
  const { PI, abs, cos, sin, floor, round, min, max, exp, hypot, sqrt } = Math;
  const { smoothstep: smooth, lerp } = T.MathUtils;
  const tau = 2 * PI;
  const range = (a, b) => lerp(a, b, random());
  const jitter = (r) => (2 * random() - 1) * r;
  const pick = (list) => list[floor(list.length * random())];
  const sq = (x) => x * x;
  // Use the outdoor lens and streamed neighbours, without a meadow underneath.
  if (brush.terrain) brush.terrain = () => {};

  const pigments = new Map();
  function rgb(c) {
    if (c.isColor) return c;
    if (!pigments.has(c)) pigments.set(c, new T.Color(c));
    return pigments.get(c);
  }
  const mix = (a, b, t) => rgb(a).clone().lerp(rgb(b), t);
  // Keep blue-to-ivory transitions out of the current's foliage mask.
  function mineral(c) {
    if (c.g > c.b && c.b > c.r) c.b = c.g;
    return c;
  }
  const grain = Float32Array.from({ length: 4096 }, () => jitter(1));
  function noise(x, z) {
    const i = floor(x),
      j = floor(z),
      k = i + j * 157;
    const u = smooth(x - i, 0, 1),
      v = smooth(z - j, 0, 1);
    return lerp(
      lerp(grain[k & 4095], grain[(k + 1) & 4095], u),
      lerp(grain[(k + 157) & 4095], grain[(k + 158) & 4095], u),
      v,
    );
  }

  // Keep the terrain that only receives shadows separate from the reef.
  // The compiler culls and packs these on five-tile boundaries.
  const chunks = new Map();
  let mesh;
  function select(x, z, bed = false) {
    const key = 2 * (floor((x + 0.5) / 5) + 64 * floor((z + 0.5) / 5)) + Number(bed);
    if (!chunks.has(key)) chunks.set(key, { bed, p: [], c: [], i: [], samples: new Map(), leaves: [] });
    mesh = chunks.get(key);
  }
  const count = () => mesh.p.length / 3;
  function point(x, y, z, tint, strength = 1) {
    const { r, g, b } = rgb(tint);
    mesh.c.push(r * strength, g * strength, b * strength);
    return mesh.p.push(x, y, z) / 3 - 1;
  }
  const tri = (a, b, c) => mesh.i.push(a, b, c);
  const quad = (a, b, c, d) => mesh.i.push(a, b, c, a, c, d);
  function join(low, high, n) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      quad(low + i, high + i, high + j, low + j);
    }
  }
  function lid(start, n, peak) {
    for (let i = 0; i < n; i++) tri(start + i, peak, start + ((i + 1) % n));
  }

  const open = (x, z) => x >= 0 && z >= 0 && x < width && z < height && !solid(x, z);
  const mouth = (x, z) => hypot(x - gateX, z - gateZ + 0.42);
  const rim = (x, z) => 1 - smooth(hypot((x - 43.2) * 0.84, z - 48.5), 16.6, 21);
  // The sun comes from the east. Cut a saddle that lets some light reach
  // the western waist of the trail between the tall limestone outcrops.
  const saddle = (x, z) =>
    smooth(x, 19, 22) * (1 - smooth(x, 29, 34)) * smooth(z, 37, 45) * (1 - smooth(z, 54, 61));
  // A south-facing wall can rise well above the rider, a foreground one
  // has to fit *under* the camera ray. Include the lateral framing bias.
  function clearance(x, z, radius = 0) {
    for (let j = floor(z + 0.5); j > z - 8; j--)
      for (let i = round(x - 0.7 - radius); i <= round(x + 0.7 + radius); i++)
        if (open(i, j)) return max(0.22, 0.13 + 0.8 * (z - j - radius));
    return 7.2;
  }
  // Signed distance to the actual footprint. The recess behind the warp
  // is covered by the return of the arch, not another swim lane.
  function shore(x, z) {
    const a = round(x),
      b = round(z),
      water = open(a, b);
    let d = 3.5 ** 2;
    for (let j = b - 4; j <= b + 4; j++) {
      const dz = sq(max(0, abs(z - j) - 0.5));
      if (dz >= d) continue;
      for (let i = a - 4; i <= a + 4; i++) {
        if (open(i, j) === water) continue;
        d = min(d, dz + sq(max(0, abs(x - i) - 0.5)));
      }
    }
    return water ? -sqrt(d) : sqrt(d);
  }
  function cliff(x, z, d = shore(x, z)) {
    if (d <= 0) return 0;
    const white = rim(x, z);
    const flute = noise(1.65 * x, 1.65 * z),
      fold = noise(0.58 * x, 0.58 * z);
    const cut = d * (1 + 0.19 * flute + 0.12 * fold);
    let h = (0.59 + 0.24 * fold + 0.16 * flute) * smooth(cut, 0, 0.42);
    h += (0.44 + 0.28 * white + 0.18 * flute) * smooth(cut, 0.5, 0.87);
    h += (0.63 + 0.81 * white + 0.6 * fold) * smooth(cut, 0.99, 1.94);
    h += (0.45 + 1.15 * white + 0.94 * noise(x * 0.31, z * 0.31)) * smooth(cut, 2.1, 3.56);
    const cove = max(abs(x - gateX) - 0.97, abs(z - gateZ + 1.05) - 1.02);
    return min(h * (1 - 0.65 * saddle(x, z)), 0.83 * clearance(x, z)) * smooth(cove, 0, 0.66);
  }
  function limestone(x, z, d, y) {
    const p = noise(x * 1.63, z * 1.63),
      q = noise(x * 0.51, z * 0.51);
    const band = cos(12.2 * y - 1.1 * x + 0.7 * z + 1.7 * p);
    const crest = smooth(y, 0.1, 1.1);
    const chalk = rim(x, z) * (0.77 + 0.22 * q);
    const c = mix(0x241e45, 0x5889a0, crest);
    c.lerp(rgb(0xffdea4), chalk * smooth(y, 0.43, 1.7));
    c.lerp(rgb(0x162953), smooth(d, 1.68, 3.51) * 0.86);
    return mineral(c).multiplyScalar(0.8 + 0.22 * p + 0.18 * q + 0.15 * band + 0.12 * max(0, band) ** 5);
  }

  // 201 / 281 are the two seaweed behaviours. The pale dive windows
  // (216) grade into deeper blue under the roof of the outer passages.
  function sandType(x, z) {
    if (!open(x, z)) return 0;
    const id = tile(x, z);
    if (id === 0x201 || id === 0x281) return id === 0x201 ? 0.38 : 0.18;
    return id === 0x216 || id === 0x2b0 ? 1 : 0.57;
  }
  function sediment(x, z) {
    const i = floor(x),
      j = floor(z),
      u = smooth(x - i, 0.05, 0.95),
      v = smooth(z - j, 0.05, 0.95);
    return lerp(
      lerp(sandType(i, j), sandType(i + 1, j), u),
      lerp(sandType(i, j + 1), sandType(i + 1, j + 1), u),
      v,
    );
  }
  // The shaft axis is shared with DiveLight. Paint the broad pools and
  // short ripples in the silt. The fine refracted lattice moves over them.
  function sunlight(x, z) {
    const u = 0.77 * x + 0.49 * z,
      v = 0.41 * x - 0.89 * z;
    return (0.5 + 0.5 * sin(1.44 * u + 0.47 * cos(v) + 0.26 * sin(2.34 * v))) ** 2;
  }
  function sand(x, z, d) {
    const drift = noise(0.81 * x, 0.9 * z),
      grit = noise(5.1 * x, 5.9 * z);
    const curl = noise(2.2 * x + 0.37 * drift, 2.7 * z);
    const s = sediment(x + 0.16 * curl, z + 0.14 * drift) + 0.065 * grit + 0.12 * drift + 0.08 * curl;
    const beam = sunlight(x, z);
    const comb = 0.5 + 0.5 * cos(10.7 * z + 3.1 * x + 2 * sin(1.34 * x - z) + 1.1 * drift + 0.42 * curl);
    const c = mix(0x1e4468, 0x45ab9d, smooth(s, 0.13, 0.52));
    c.lerp(rgb(0xffd286), smooth(s, 0.48, 0.93));
    c.lerp(rgb(0xfff1c0), smooth(s, 0.94, 1.29));
    c.lerp(rgb(0x233052), 0.88 * (1 - smooth(-d + 0.053 * grit, 0.01, 0.84)));
    // Small scours, including the Blue Shard in the covered southwest
    // pocket. There are no signposts or permanent pickup models here.
    for (const p of signs) {
      const r = hypot(x - p.x, 1.26 * (z - p.z)) + 0.028 * curl;
      c.lerp(rgb(0xffce7b), 0.39 * (1 - smooth(r, 0.27, 0.66)));
      c.lerp(rgb(0x553758), 0.92 * (1 - smooth(r, 0.1, 0.34)));
    }
    const tunnel = hypot(x - gateX, (z - gateZ + 0.65) * 0.76);
    c.lerp(rgb(0x32d6e6), 1 - smooth(tunnel, 0.34, 1.76));
    c.lerp(rgb(0x11153d), 1 - smooth(tunnel, 0.25, 1.01));
    const light =
      0.67 +
      0.31 * beam +
      0.15 * drift +
      0.065 * grit +
      (0.13 + 0.23 * beam) * comb ** 4 +
      0.12 * sin(4.31 * x - 3.92 * z + drift) * curl;
    return c.multiplyScalar(light * (1 + 0.22 * smooth(s, 0.7, 1.1)));
  }

  // Refine only the swimmable bottom and first two wave-cut benches.
  // Each coarse boundary shares the intermediate samples of its finer
  // neighbour, including at material and archive chunk boundaries.
  const terrain = [];
  const density = new Map();
  const stride = width + 32;
  for (let z = 0; z < height + 5; z++)
    for (let x = -7; x < width; x++) {
      const d = shore(x, z);
      const n = d < 0 ? 8 : d < 1.1 ? 4 : d < 2.48 ? 2 : 1;
      terrain.push({ x, z, d, n });
      density.set(x + stride * z, n);
    }
  for (const { x, z, d, n } of terrain) {
    select(x, z, d < 0);
    function sample(i, j) {
      const u = x - 0.5 + i / n,
        v = z - 0.5 + j / n,
        id = (u + v * stride * 16) * 16;
      if (mesh.samples.has(id)) return mesh.samples.get(id);
      const depth = shore(u, v),
        y = cliff(u, v, depth);
      const tint = depth > 0 ? limestone(u, v, depth, y) : sand(u, v, depth);
      const index = point(u, y, v, tint);
      mesh.samples.set(id, index);
      return index;
    }
    const k = x + stride * z;
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const a = sample(i, j),
          b = sample(i, j + 1),
          c = sample(i + 1, j + 1),
          e = sample(i + 1, j);
        const l = i === 0 && density.get(k - 1) > n;
        const r = i === n - 1 && density.get(k + 1) > n;
        const t = j === 0 && density.get(k - stride) > n;
        const s = j === n - 1 && density.get(k + stride) > n;
        if (l || r || t || s) {
          const edge = [a];
          if (l) edge.push(sample(i, j + 0.5));
          edge.push(b);
          if (s) edge.push(sample(i + 0.5, j + 1));
          edge.push(c);
          if (r) edge.push(sample(i + 1, j + 0.5));
          edge.push(e);
          if (t) edge.push(sample(i + 0.5, j));
          lidEdge(edge, sample(i + 0.5, j + 0.5));
        } else if ((i + j) & 1) quad(a, b, c, e);
        else quad(b, c, e, a);
      }
  }
  function lidEdge(edge, mid) {
    for (let k = 0; k < edge.length; k++) tri(edge[k], edge[(k + 1) % edge.length], mid);
  }
  // Underlap the north and east neighbours below their floors. The high
  // portrait view can see many tiles beyond the little northern pool.
  for (let z = -55; z < height + 12; z += 16)
    for (let x = -31; x < width + 31; x += 16) {
      if (z >= 0 && x >= -7 && x + 16 < width && z + 16 < height + 5) continue;
      select(x + 8, z + 8, true);
      const a = point(x, -0.7, z, 0x122651);
      point(x, -0.7, z + 16, 0x122651);
      point(x + 16, -0.7, z + 16, 0x122651);
      point(x + 16, -0.7, z, 0x122651);
      quad(a, a + 1, a + 2, a + 3);
    }

  // The same flutes run through the water-cut notch, the overhang and
  // its bevel. On the inner ring the fresh fracture is almost ivory.
  const ledges = [
    [-0.39, 0.85, 0.08],
    [0.11, 1, 0.29],
    [0.4, 0.93, 0.57],
    [0.51, 0.8, 0.31],
    [0.61, 1, 0.72],
    [0.74, 0.96, 0.8],
    [0.81, 0.91, 0.69],
    [0.92, 0.86, 0.98],
    [1, 0.59, 1],
  ];
  const stack = [
    [-0.33, 1, 0.05],
    [0.23, 0.91, 0.22],
    [0.68, 0.76, 0.57],
    [0.82, 0.83, 0.8],
    [0.98, 0.51, 1],
  ];
  const rubble = [
    [-0.45, 0.91, 0.09],
    [0.38, 1, 0.51],
    [0.9, 0.65, 1],
  ];
  function crag(x, y, z, w, h, depth, white, profile = ledges, n = 9) {
    const angle = range(0, tau),
      tilt = jitter(0.22);
    const base = mix(0x171938, 0x544969, white);
    const surface = mineral(mix(pick([0x497294, 0x47738a, 0x676b96]), 0xffe6b8, white));
    const light = range(0.77, 1.18);
    let last;
    for (const [v, r, t] of profile) {
      const row = count(),
        shade = mineral(mix(base, surface, t * t));
      for (let i = 0; i < n; i++) {
        const a = angle + (i * tau) / n;
        const flute = 0.112 * sin(3 * a + v * 0.65) + 0.072 * cos(5 * a - angle) + 0.041 * sin(10 * a);
        const k = r * (1 + flute);
        const lip = 0.057 * sin(2 * a + 0.42 * v) + 0.085 * cos(a + angle) + flute * 0.18;
        // Bury the skirt on the downslope side of each outcrop.
        const rise = y + h * (v + lip);
        const foot = v < 0 ? min(rise, max(-0.08, y - 1.45)) : rise;
        point(
          x + w * (k * cos(a) + tilt * v),
          foot,
          z + depth * k * sin(a),
          shade,
          light * (1 + flute + 0.078 * cos(7 * a)),
        );
      }
      if (last !== undefined) join(last, row, n);
      last = row;
    }
    lid(last, n, point(x + tilt * w, y + h * 1.025, z, surface, light * 1.08));
  }
  function chip(x, y, z, w, h, c) {
    const a = range(0, tau),
      r = range(0.47, 0.92),
      start = count();
    for (let i = 0; i < 5; i++) {
      const t = a + (i * tau) / 5;
      point(x + w * cos(t), y, z + w * r * sin(t), c, 0.51 + 0.19 * cos(t));
    }
    lid(start, 5, point(x + 0.21 * w, y + h, z, c, 1.36));
  }

  // Every blade, including its midrib and rolled edges, retains G > B > R
  // after the packer's sqrt quantization. Only the foliage rides the current.
  const jade = [0x0a4b35, 0x13af67, 0x74ff9c];
  const lime = [0x115231, 0x3ac854, 0x97ffab];
  const mint = [0x095c45, 0x1fd99e, 0x96ffd2];
  const pine = [0x07291f, 0x086248, 0x26a76b];
  const greens = [jade, lime, jade, mint];
  function plant(x, y, z, h, spread, palette, blades, steps) {
    const start = count(),
      phase = random() * tau;
    for (let i = 0; i < blades; i++) {
      const a = phase + i * 2.4 + jitter(0.31),
        dx = cos(a),
        dz = sin(a);
      const f = (i + 0.5) / blades,
        tall = steps > 3;
      const length = h * (0.42 + 0.58 * f) * range(0.87, 1.08);
      const reach = spread * (1.17 - 0.81 * f);
      const width = min(0.186, h * range(0.086, 0.16));
      const twist = jitter(1.72),
        wave = phase + a * 0.71;
      const origin = point(x + 0.051 * dx, y, z + 0.051 * dz, palette[0]);
      let last;
      for (let j = 1; j <= steps; j++) {
        const t = j / (steps + 1),
          arc = sin(PI * t);
        const angle = a + t * twist + 0.53 * sin(6 * t + wave);
        const w = width * (0.25 + 0.82 * arc) * (1 + 0.16 * sin(18 * t + wave));
        const u = x + reach * dx * t * t + h * t * (0.108 + (tall ? 0.12 * sin(6 * t + wave) : 0));
        const v = z + reach * dz * t * t - h * t * 0.052;
        const rise = y + length * (t + (0.25 - 0.21 * f) * arc);
        const color =
          t < 0.56 ? mix(palette[0], palette[1], 1.78 * t) : mix(palette[1], palette[2], 2.26 * (t - 0.56));
        const row = count();
        for (const side of [-1, 0, 1]) {
          const fold = side ? 0 : w * 0.34;
          point(
            u - w * side * sin(angle) + fold * cos(angle),
            rise + fold + side * w * 0.23 * sin(8 * t + wave),
            v + w * side * cos(angle) + fold * sin(angle),
            color,
            (0.73 + 0.26 * f) * (side === 0 ? 1.33 : 0.8 + 0.16 * side),
          );
        }
        if (j === 1) {
          tri(origin, row, row + 1);
          tri(origin, row + 1, row + 2);
        } else {
          quad(last, row, row + 1, last + 1);
          quad(last + 1, row + 1, row + 2, last + 2);
        }
        last = row;
      }
      const tip = point(
        x + dx * reach + h * (0.108 + (tall ? 0.12 * sin(6 + wave) : 0)),
        y + length,
        z + dz * reach - h * 0.052,
        palette[2],
      );
      tri(last, tip, last + 1);
      tri(last + 1, tip, last + 2);
    }
    mesh.leaves.push([start, count()]);
  }
  // Short, separate blades allow a swimmer to part the encounter beds.
  function tuft(x, y, z, h, palette, n) {
    const first = count(),
      angle = random() * tau;
    for (let i = 0; i < n; i++) {
      const a = angle + 2.4 * i,
        dx = cos(a),
        dz = sin(a);
      const w = h * range(0.066, 0.153),
        l = h * range(0.56, 1.03);
      const r = range(0.21, 0.73) * h,
        j = count();
      for (const t of [0.06, 0.47]) {
        for (const s of [-w, w])
          point(
            x + r * dx * t - dz * s,
            y + (t - 0.06) * 1.74 * l,
            z + r * dz * t + dx * s,
            palette[t === 0.06 ? 0 : 1],
            s > 0 ? 1 : 0.63,
          );
      }
      quad(j, j + 2, j + 3, j + 1);
      tri(j + 2, point(x + r * dx + h * 0.15, y + l, z + r * dz, palette[2]), j + 3);
    }
    mesh.leaves.push([first, count()]);
  }

  // Warm pigment compensates for the short red transmission distance.
  const persimmon = [0x8c2047, 0xff4638, 0xffb269];
  const marigold = [0xaa4622, 0xff8f1f, 0xffdf69];
  const azalea = [0x712461, 0xff5291, 0xffb4b7];
  const violet = [0x392378, 0xa657db, 0xfface9];
  function colony(x, z) {
    if (x < 15 && z > 60) return violet;
    if (x < 15) return azalea;
    if (z < 10) return marigold;
    const patch = sin(0.41 * x + 0.19 * z) + 0.8 * noise(x * 0.37, z * 0.37);
    return patch < -0.64 ? azalea : patch < 0.32 ? persimmon : marigold;
  }
  function enamel(c, light = 1) {
    return rgb(c)
      .clone()
      .multiply(new T.Color(2.06 * light, 1.12 * light, 0.88 * light));
  }

  // Staghorn fans branch in a broad plane, then send smaller offshoots
  // towards the viewer. Tapered, upturned branch tips catch the light.
  function antler(x, y, z, h, colors, shoulder = 0) {
    // Face the broad red fan along its ledge at the tight diagonal bend.
    const yaw = jitter(0.57) * (x === 58 && z === 63 ? 0.45 : 1);
    const dx = cos(yaw),
      dz = sin(yaw);
    const base = enamel(colors[0]),
      skin = enamel(colors[1]),
      tip = enamel(colors[2]);
    // Turn the two gate colonies away from the opening. The older boughs
    // spread low, then turn sharply up into ivory-tipped paddles.
    const lip = shoulder ? enamel(0xffebac) : mix(tip, enamel(0xffde99), 0.28);
    const spread = shoulder ? 1.18 : 1;
    const across = (a, b, t) => x + h * (a * dx - b * dz + shoulder * 0.18 * t);
    const tips = shoulder || h > 1.45 ? [0, 0.48, 0.83, 1] : [0, 0.55, 1];
    function fork(u, v, w, angle, length, r, level) {
      const lean = sin(angle) * length,
        front = jitter(0.33) * length;
      const reach = (t) => u + spread * lean * t * (1.86 - 0.86 * t);
      let last;
      for (const t of level ? [0, 0.55, 1] : tips) {
        const row = count(),
          height = v + t * length;
        const sw = r * (shoulder ? 1.24 : 1) * (level ? 1 - 0.32 * t : 0.91 + 0.45 * sin(PI * t) - 0.16 * t);
        const a = reach(t),
          b = w + front * t;
        const color = level ? mix(base, skin, min(1, height * 1.54)) : mix(skin, lip, smooth(t, 0.35, 1));
        for (let i = 0; i < 5; i++) {
          const k = (tau * i) / 5;
          point(
            across(a, b, height) + h * sw * cos(k),
            y + h * height,
            z + h * (a * dz + b * dx + sw * sin(k)),
            color,
            0.91 + 0.15 * cos(k),
          );
        }
        if (t) join(last, row, 5);
        last = row;
      }
      const a = reach(1),
        b = w + front;
      if (!level) {
        lid(
          last,
          5,
          point(across(a, b, v + length), y + h * (v + length + 0.016), z + h * (a * dz + b * dx), lip),
        );
        return;
      }
      const side = random() < 0.5 ? 1 : -1;
      fork(
        a,
        v + length - 0.012,
        b,
        angle * 0.42 + jitter(0.31),
        length * range(0.68, 0.94),
        r * 0.73,
        level - 1,
      );
      fork(
        reach(0.55),
        v + 0.55 * length,
        w + 0.55 * front,
        angle * 0.6 + side * range(0.67, 1.35),
        length * range(0.64, 0.89),
        r * 0.61,
        level - 1,
      );
      if (level > 1)
        fork(
          a,
          v + length - 0.018,
          b,
          angle * 0.41 - side * range(0.64, 1.2),
          length * 0.74,
          r * 0.66,
          level - 1,
        );
    }
    fork(0, 0, 0, jitter(0.4), 0.36, 0.08, 3);
  }
  // Whorls of plating coral. Each polyp shelf curls up, folds under
  // and pinches back into a dark orange throat.
  function cups(x, y, z, r, colors, n) {
    const angle = random() * tau;
    for (let k = 0; k < n; k++) {
      const a = angle + k * 2.4,
        f = (k + 0.5) / n,
        w = r * (0.56 + 0.43 * f);
      const u = x + 0.57 * r * cos(a),
        v = z + 0.51 * r * sin(a);
      const base = y + r * f * 0.56,
        lobes = w > 0.23 ? 13 : 9;
      let last;
      for (const [size, height, tint, gain] of [
        [0.14, -0.63, 0, 0.48],
        [0.97, 0.31, 1, 0.79],
        [1, 0.49, 2, 1],
        [0.74, 0.38, 1, 1],
        [0.22, 0.13, 0, 0.68],
      ]) {
        const start = count(),
          c = enamel(colors[tint], gain);
        for (let i = 0; i < lobes; i++) {
          const t = (tau * i) / lobes;
          const fold = cos(4 * t + a) + 0.66 * sin(3 * t);
          const s = size * w * (1 + 0.123 * fold);
          point(
            u + s * cos(t),
            base + w * height + s * (0.18 * fold + 0.26 * cos(t - a)),
            v + s * sin(t),
            c,
            0.89 + 0.09 * fold,
          );
        }
        if (last !== undefined) join(last, start, lobes);
        last = start;
      }
      lid(last, lobes, point(u, base, v, colors[0], 0.53));
    }
  }

  // Scallops have a raised hinge, radiating flutes and a pale broken lip.
  function valve(x, z, r, tint, angle) {
    const hinge = point(x, 0.009, z, tint, 0.54);
    for (const f of [0.38, 0.84, 1]) {
      for (let j = -8; j <= 8; j++) {
        const a = angle + j * 0.141,
          rib = j & 1;
        const d = r * f * (1 - 0.039 * rib - 0.19 * sq(j / 8));
        const h = r * (0.02 + (0.36 - 0.06 * rib) * sin(2.84 * f)) * (1 - 0.77 * sq(j / 8));
        const i = point(
          x + d * cos(a),
          0.007 + h,
          z + d * sin(a),
          f === 1 ? 0xffedb6 : tint,
          1.26 - 0.43 * rib,
        );
        if (j === -8) continue;
        if (f === 0.38) tri(hinge, i, i - 1);
        else quad(i - 18, i - 17, i, i - 1);
      }
    }
  }
  function star(x, z, r) {
    const a = range(0, tau),
      c = enamel(0xff7143);
    const center = point(x, 0.21 * r, z, 0xffc165);
    for (let i = 0; i < 5; i++) {
      const b = a + (i * tau) / 5;
      const p = (t, l, h, tint) => point(x + l * r * cos(b + t), 0.006 + r * h, z + l * r * sin(b + t), tint);
      const left = p(-PI / 5, 0.36, 0, 0xbc4644),
        right = p(PI / 5, 0.36, 0, 0xbc4644);
      const ridge = p(0.06, 0.48, 0.166, c),
        end = p(0.16, 1, 0, c);
      tri(center, right, ridge);
      tri(center, ridge, left);
      tri(left, ridge, end);
      tri(ridge, right, end);
      chip(x + 0.48 * r * cos(b), 0.149 * r, z + 0.48 * r * sin(b), 0.075 * r, 0.063 * r, 0xffdfa2);
    }
  }
  // Negative space inside the bubble is actual scenery. Two crescents
  // (cool lower rim, white key) face up towards the game camera.
  function bubbles(x, y, z, n) {
    const phase = range(0, tau);
    for (let j = 0; j < n; j++) {
      const h = 0.12 + j * 0.24 + jitter(0.091),
        r = range(0.031, 0.084);
      const u = x + 0.09 * h + 0.104 * sin(h * 4 + phase) + jitter(0.061),
        v = z + 0.093 * cos(4 * h);
      for (const side of [-1, 1]) {
        const start = count(),
          color = side > 0 ? 0xf6ffff : 0x80dffe;
        for (let i = 0; i <= 7; i++) {
          const t = i / 7,
            a = side * PI * 0.5 + 0.56 + (t - 0.5) * (side > 0 ? 2.29 : 2.94);
          for (const w of [1, 0.88 - 0.21 * sin(PI * t)]) {
            const lift = r * w * sin(a);
            const k = point(u + r * w * cos(a), y + h + 0.73 * lift, v - 0.69 * lift, color, 1 + sin(PI * t));
            if (k - start >= 2 && w === 1) quad(k - 2, k, k + 1, k - 1);
          }
        }
      }
    }
  }
  function plankton(x, z) {
    // A column of suspended flecks follows each refracted shaft, with
    // grains at several heights and different cross-sections to the sun.
    for (let j = 0, n = floor(1.3 + 3.6 * sunlight(x, z)); j < n; j++) {
      const y = range(0.23, 3.85),
        r = range(0.008, 0.024);
      const u = x + 0.52 * y + jitter(0.44),
        v = z - 0.27 * y + jitter(0.47);
      const a = point(u - r, y, v, 0x76afce);
      point(u, y - 0.62 * r, v + 0.8 * r, 0x7acbf1);
      point(u + r, y, v, 0xf5ffff, 1.38);
      point(u, y + 0.97 * r, v - 0.83 * r, 0xfff4be, 1.9);
      quad(a, a + 1, a + 2, a + 3);
    }
  }

  // Ammonites in cross section. Raised nacre winds through the chamber
  // walls and leaves a scalloped outer whorl buried in the stone.
  function fossil(x, y, z, r, hand) {
    const first = mesh.i.length;
    function shell(a, radial, h, c, k) {
      const v = r * radial * sin(a);
      return point(
        x + hand * r * radial * cos(a),
        y + v * 0.85 + h * r * 0.53,
        z - v * 0.53 + h * r * 0.85,
        c,
        k,
      );
    }
    const origin = shell(0, 0, 0.2, 0xc08158, 1);
    const n = 52;
    let last;
    for (const [radial, h, c] of [
      [0.48, 0.19, 0xe4a96d],
      [0.9, 0.13, 0xffdd9f],
      [1, -0.03, 0xf4c388],
      [1, -0.46, 0x8d6357],
    ]) {
      const row = count();
      for (let i = 0; i < n; i++) {
        const rib = i & 1;
        shell((tau * i) / n, radial + 0.024 * rib, h + 0.052 * rib, c, 0.74 + 0.45 * rib);
      }
      if (last !== undefined) join(last, row, n);
      else for (let i = 0; i < n; i++) tri(origin, row + i, row + ((i + 1) % n));
      last = row;
    }
    for (let i = 0; i <= 72; i++) {
      const a = i * 0.194,
        d = 0.048 * exp(0.21 * a),
        row = count();
      for (const side of [-1, 0, 1])
        shell(a, d + side * (0.016 + 0.08 * d), side ? 0.177 : 0.254, side ? 0x915646 : 0xffefb2, 1.15);
      if (i) {
        quad(row - 3, row, row + 1, row - 2);
        quad(row - 2, row + 1, row + 2, row - 1);
      }
    }
    if (hand < 0) {
      const idx = mesh.i;
      for (let j = first; j < idx.length; j += 3) [idx[j], idx[j + 1]] = [idx[j + 1], idx[j]];
    }
  }
  // The warp is a single tile. The jambs pinch in at the bed and flare
  // open above the rider. Several receding throats give it real depth
  // even when approaching from the east along z=66.
  function grotto(x, z) {
    select(x, z);
    const n = 30;
    let last;
    const deep = point(x, 0.54, z - 1.93, 0x070e2d);
    for (const [w, h, d, c] of [
      [0.54, 1.43, -1.89, 0x060d2e],
      [0.67, 1.67, -1.41, 0x193775],
      [0.72, 1.8, -0.98, 0x3661a0],
      [0.84, 2.12, -0.91, 0x172248],
      [1, 2.25, -0.45, 0x1290c4],
      [1.12, 2.38, -0.145, 0x72efff],
      [1.18, 2.5, -0.087, 0x42668b],
      [1.38, 2.69, 0.06, 0xffdea3],
      [1.62, 2.82, -0.12, 0xffedc9],
      [1.89, 3.02, -0.4, 0xc49f80],
      [2.11, 3.35, -0.38, 0xffedc8],
      [2.22, 3.61, -0.92, 0xd7cdaf],
      [2.37, 3.82, -2.18, 0x7792a1],
    ]) {
      const row = count();
      for (let i = 0; i <= n; i++) {
        const a = PI * (i / n - 0.5),
          f = cos(a);
        const flute = 0.49 * sin(9 * a + 0.6 * d) + 0.33 * cos(14 * a) + 0.18 * sin(23 * a + 2 * d);
        const scale = 1 + 0.057 * flute;
        const u = w * sin(a) * (0.64 + 0.52 * sqrt(f)) * scale;
        const lift = h * f ** 0.79 * scale;
        const k = point(
          x + u - 0.071 * f,
          lift - 0.09,
          z + d + 0.093 * flute - 0.12 * f,
          c,
          (0.94 + 0.22 * flute) * (0.47 + 0.64 * sqrt(f)),
        );
        if (!i) continue;
        if (last === undefined) tri(deep, k, k - 1);
        else quad(last + i - 1, last + i, k, k - 1);
      }
      last = row;
    }
    for (const side of [-1, 1]) {
      const u = x + side * 1.67;
      crag(u, -0.17, z - 0.39, 0.73, 2.74, 0.81, 0.89);
      crag(x + side * 2.54, 0.13, z - 1.03, 1.04, 4.01, 0.92, 1, ledges, 12);
      crag(x + side * 3.51, 0.08, z - 0.58, 0.88, 2.51, 0.73, 0.87);
      crag(x + side * 1.23, -0.15, z + 0.19, 0.5, 0.73, 0.4, 0.64);
      fossil(x + side * 1.77, 1.56, z + 0.37, 0.47, side);
      plant(x + side * 2.36, 0.34, z + 0.16, 1.98, 0.42, mint, 7, 6);
      plant(x + side * 1.17, 0.06, z + 0.37, 0.54, 0.36, lime, 6, 3);
      plant(x + side * 2.57, 3.92, z - 0.79, 1.41, 0.81, pine, 7, 6);
      antler(x + side * 3.4, 2.06, z + 0.055, side < 0 ? 1.56 : 1.31, marigold, side);
      cups(u, 0.61, z + 0.18, 0.35, marigold, 5);
      cups(x + side * 3.33, 0.94, z + 0.052, 0.37, azalea, 4);
      bubbles(x + side * 0.97, 0.34, z + 0.28, side === 1 ? 7 : 5);
    }
    crag(x - 0.53, 2.8, z - 1.93, 1.57, 1.72, 0.99, 0.87, stack, 12);
    crag(x + 0.81, 2.74, z - 1.86, 1.07, 1.37, 1, 0.73);
    plant(x + 0.66, 3.32, z - 0.84, 1.18, 0.67, jade, 9, 4);
    cups(x - 0.4, 3.45, z - 0.69, 0.41, persimmon, 4);
    star(x + 1.67, z + 1.69, 0.24);
    valve(x - 0.92, z + 1.25, 0.34, 0xff9870, -0.39);
  }
  grotto(gateX, gateZ);

  // Larger colonies anchor the turns. The gold fans line the approach
  // from (65,62), rose fans frame the pearl pocket, and the last branch
  // in the covered southwest passage turns violet.
  const gardens = [
    [60, 60, 1.57, marigold],
    [69, 60, 1.14, azalea],
    [58, 63, 1.68, persimmon],
    [54, 64, 1.31, marigold],
    [50, 65, 1.04, persimmon],
    [39, 64, 1.45, marigold],
    [32, 63, 1.78, azalea],
    [25, 58, 1.1, marigold],
    [13, 48, 1.55, persimmon],
    [23, 46, 1.34, azalea],
    [18, 35, 1.28, marigold],
    [15, 35, 1.16, azalea],
    [7, 37, 1.47, azalea],
    [28, 26, 1.31, persimmon],
    [39, 26, 1.27, persimmon],
    [46, 24, 1.66, marigold],
    [67, 32, 1.48, azalea],
    [71, 43, 1.13, persimmon],
    [64, 50, 1.64, marigold],
    [61, 16, 1.28, azalea],
    [42, 16, 1.13, marigold],
    [35, 14, 1.38, persimmon],
    [24, 13, 1.31, marigold],
    [29, 13, 1.11, persimmon],
    [16, 24, 1.31, azalea],
    [12, 1, 1.29, marigold],
    [21, 1, 1.39, marigold],
    [30, 2, 1.26, persimmon],
    [9, 65, 1.47, violet],
    [7, 74, 1.17, violet],
    [9, 75, 1.09, violet],
  ];
  for (const [x, z, h, colors] of gardens) {
    const y = cliff(x, z);
    select(x, z);
    crag(x, y - 0.27, z, 0.65, 0.74, 0.56, 0.53);
    antler(x, y + 0.32, z, h, colors);
    cups(x - 0.15, y + 0.09, z + 0.25, 0.25, colors === marigold ? persimmon : marigold, 4);
    plant(x + 0.28, y - 0.075, z + 0.32, h * 0.71, 0.47, mint, 5, 4);
    bubbles(x - 0.52, y + 0.42, z + 0.28, 5);
  }
  function reef(x, z, d) {
    const u = x + jitter(0.19),
      v = z + jitter(0.19);
    if (mouth(u, v) < 3.81 || gardens.some(([a, b]) => sq(a - u) + sq(b - v) < 0.58)) return;
    const y = cliff(u, v),
      chalk = rim(u, v),
      light = 1 - 0.59 * saddle(u, v);
    const bright = min(1, 0.18 + 0.76 * chalk + jitter(0.14));
    const pool = 0.5 + 0.5 * noise(u * 0.47, v * 0.47);
    select(x, z);
    if (d > 1) {
      // Broken ranks of pinnacles behind the reef, taller on the inner
      // side of the ring. Keep the dark ravines between outcrops visible.
      const far = d >= 3.5;
      if (far && random() > 0.22) return;
      if (random() < 0.38 + 0.28 * chalk) {
        const w = min(d * 0.79, range(0.66, 1.54));
        const h = min(clearance(u, v, w) - y, (0.75 + pool + chalk * 0.7) * range(0.66, 1.79) * light);
        if (h > 0.19)
          crag(
            u,
            y - 0.55,
            v,
            w,
            h + 0.4,
            w * range(0.68, 1),
            bright * (far ? 0.16 : 0.81),
            stack,
            far ? 6 : 9,
          );
      } else if (random() < pool + 0.1) {
        const h = min(clearance(u, v, 0.68) - y, range(1.87, 3.65) * light);
        if (h > 0.59) plant(u, y - 0.32, v, h, 0.76, far || pool < 0.67 ? pine : jade, 4, 5);
      }
      return;
    }

    // Alternating buttresses, soft beds and low tidepools break the
    // staircase of the collision edge. Small satellites join each foot.
    const room = clearance(u, v, 0.39) - y;
    const height = min(room, (range(0.31, 0.95) + chalk * 0.46) * light);
    const w = min(range(0.42, 0.66), shore(u, v) * 0.79 + 0.084);
    const rock = random() < 0.64 + 0.28 * chalk;
    if (rock)
      crag(u, y - 0.37, v, w, max(0.31, height + 0.34), w * 0.86, bright, height > 0.4 ? ledges : rubble, 8);
    const perch = y + (rock ? max(0, height * 0.72) : 0);
    const reach = clearance(u, v, 0.46) - perch;
    const p = pick(greens);
    if (reach > 0.49 && random() < 0.32 + 0.57 * pool) {
      const h = min(reach, (range(0.93, 2.08) + pool * 0.41) * light);
      plant(u, perch - 0.13, v, h, min(0.61, h * 0.43), p, 6, h > 1.18 ? 6 : 3);
    } else if (reach > 0.23 && random() < 0.46) {
      cups(u, perch - 0.026, v, min(0.35, reach * 0.84), colony(x, z), 3);
    }
    for (let i = 0; i < 3; i++) {
      const a = random() * tau,
        px = u + 0.48 * cos(a),
        pz = v + 0.48 * sin(a);
      const gap = shore(px, pz);
      if (gap < -0.065) continue;
      const b = cliff(px, pz, gap);
      const h = min(clearance(px, pz, 0.17) - b, range(0.29, 0.68), 0.34 + max(0, gap));
      if (i === 0) {
        const r = range(0.15, 0.31);
        crag(px, b - 0.11, pz, r, r * 1.19, r * 0.85, bright, rubble, 6);
      } else if (h > 0.15) {
        if (i === 1 && h > 0.37 && random() < 0.22) cups(px, b - 0.026, pz, 0.194, colony(x, z), 3);
        else tuft(px, b - 0.046, pz, h, p, 6);
      }
    }
  }
  for (const { x, z, d } of terrain) if (d > 0) reef(x, z, d);

  // Sifted shell fragments mark the small hollows where the current
  // collects things. Do not disturb the centre of any interaction tile.
  for (const { x, z } of signs) {
    select(x, z);
    const a = range(0, tau);
    for (let i = 0; i < 14; i++) {
      const t = a + i * 0.39,
        r = range(0.252, 0.326);
      chip(
        x + r * cos(t),
        0.002,
        z + r * 0.8 * sin(t),
        range(0.026, 0.061),
        range(0.012, 0.044),
        pick([0xb87862, 0xffecaf, 0xf8c784, 0xffdac4]),
      );
    }
    valve(x - 0.23, z + 0.105, 0.22, 0xffa672, 2.58);
  }
  for (const { x, z, d } of terrain) {
    if (d >= 0) continue;
    select(x, z);
    plankton(x, z);
    if (mouth(x, z) < 1.39 || signs.some((p) => p.x === x && p.z === z)) continue;
    const edge = d > -0.84,
      id = tile(x, z);
    const grass = id === 0x201 || id === 0x281;
    const patch = noise(x * 0.66, z * 0.66);
    if (grass || edge) {
      const shoots = (grass ? 5 : 1) + (edge ? 4 : 0);
      for (let i = 0; i < shoots; i++) {
        const u = x + jitter(0.49),
          v = z + jitter(0.49),
          shoreward = shore(u, v) > -0.23;
        if (shoreward) {
          const h = range(0.19, 0.36);
          if (i & 1) tuft(u, -0.014, v, h, pick(greens), 5);
          else plant(u, -0.018, v, h, 0.25, pick(greens), 4, 2);
        } else if (grass) {
          const h = range(0.138, 0.298) + 0.052 * patch;
          tuft(u, -0.012, v, h, id === 0x281 ? pine : pick(greens), 4);
        }
      }
    }
    if (random() < (edge ? 0.7 : 0.28) + 0.16 * patch) {
      const u = x + jitter(0.33),
        v = z + jitter(0.33);
      const c = pick([0x94847e, 0xc19269, 0xc0ab89, 0x69888e]);
      for (let i = 0; i < 5; i++) {
        const w = 0.021 + random() ** 3 * 0.096;
        chip(u + jitter(0.26), 0.002, v + jitter(0.14), w, 0.33 * w, i === 0 ? 0xffe3a2 : c);
      }
      if (!grass && random() < 0.29)
        valve(u, v, range(0.17, 0.31), pick([0xec8374, 0xffba70, 0xf1b698]), random() * tau);
      else if (!grass && random() < 0.094) star(u, v, range(0.14, 0.26));
    }
    if (edge && random() < 0.063) bubbles(x + jitter(0.3), 0.07, z + jitter(0.3), 4);
  }

  // Feather kelp. Pinnae curl alternately around a single arched rib.
  // Their attachment points move with the rib in the current shader.
  function plume(x, y, z, h, bow, palette) {
    const phase = random() * tau,
      first = count(),
      rows = 11;
    let last;
    for (let j = 0; j <= rows; j++) {
      const t = j / rows,
        w = 0.029 * h * (1 - 0.76 * t);
      const a = x + t * (bow + h * 0.096 * sin(t * 6 + phase)),
        b = z - 0.12 * h * t * t;
      const top = y + 0.86 * h * t;
      const c =
        t < 0.64 ? mix(palette[0], palette[1], t * 1.56) : mix(palette[1], palette[2], (t - 0.64) * 2.77);
      const rib = count();
      for (let k = 0; k < 3; k++) point(a + w * cos((k * tau) / 3), top, b + w * sin((k * tau) / 3), c, 1.22);
      if (j) join(last, rib, 3);
      last = rib;
      if (j < 2) continue;
      const side = j % 2 ? 1 : -1;
      const reach = h * (0.068 + 0.202 * sin(PI * t)) * range(0.8, 1.1);
      const tip = h * range(0.094, 0.16),
        roll = 0.86 * sin(t * 9 + phase);
      const joint = point(a, top, b, c, 0.68);
      for (let k = 1; k <= 3; k++) {
        const f = k * 0.25,
          d = sin(PI * f),
          size = h * d * 0.047;
        const mid = count();
        for (const s of [-1, 0, 1])
          point(
            a + side * reach * f,
            top + tip * (f * f + 0.18 * d) + size * (s * roll + 0.32 * (1 - abs(s))),
            b + roll * f * reach * 0.54 + size * s,
            c,
            s ? 0.78 + 0.26 * s : 1.43,
          );
        if (k === 1) {
          tri(joint, mid, mid + 1);
          tri(joint, mid + 1, mid + 2);
        } else {
          quad(mid - 3, mid, mid + 1, mid - 2);
          quad(mid - 2, mid + 1, mid + 2, mid - 1);
        }
      }
      const end = point(a + side * reach, top + tip, b + roll * reach * 0.54, palette[2]);
      tri(end - 3, end, end - 2);
      tri(end - 2, end, end - 1);
    }
    lid(last, 3, point(x + bow, y + h, z - h * 0.11, palette[2]));
    mesh.leaves.push([first, count()]);
  }
  // Tube sponges in the cracks between terraces, with a rolled rim
  // around the dark inset of each chimney.
  function pipes(x, y, z, h, colors) {
    const phase = random() * tau;
    for (let j = 0; j < 5; j++) {
      const a = j * 2.4 + phase,
        size = h * range(0.58, 1.13),
        w = size * range(0.115, 0.192);
      const lean = j === 0 ? 0.08 : h * range(0.25, 0.4);
      let last;
      for (const [f, r, k] of [
        [-0.3, 0.89, 0],
        [0.57, 1, 1],
        [0.91, 0.92, 1],
        [1, 1.13, 2],
        [0.99, 0.7, 2],
        [0.76, 0.61, 0],
      ]) {
        const u = x + lean * cos(a) * (0.42 + 0.58 * f),
          v = z + lean * sin(a) * (0.42 + 0.58 * f);
        const start = count(),
          c = enamel(colors[k], k ? 1 : 0.28);
        for (let i = 0; i < 7; i++) {
          const b = (i * tau) / 7;
          point(
            u + w * r * cos(b),
            y + size * f + w * 0.19 * cos(b + a),
            v + w * r * sin(b),
            c,
            0.88 + 0.12 * cos(b),
          );
        }
        if (last !== undefined) join(last, start, 7);
        last = start;
      }
      lid(last, 7, point(x + lean * cos(a), y + 0.69 * size, z + lean * sin(a), 0x311939));
    }
  }

  for (const s of [-1, 1]) {
    const x = gateX + s * 2.54;
    select(x, gateZ);
    crag(x, 0.02, gateZ - 0.06, 0.83, 0.79, 0.53, 0.52, ledges);
    plume(x + s * 0.16, 0.54, gateZ + 0.42, s === 1 ? 1.87 : 2.17, s * 0.12, lime);
    plume(x + s * 0.57, 0.21, gateZ + 0.39, 1.48, -s * 0.38, jade);
    pipes(x + s * 0.98, 0.18, gateZ + 0.26, 0.6, s === 1 ? marigold : persimmon);
    pipes(gateX + s * 1.17, 0.38, gateZ + 0.28, 0.39, marigold);
    plant(gateX + s * 1.58, 0.009, gateZ + 0.48, 0.48, 0.15, lime, 8, 4);
    plant(x - s * 0.88, 2.3, gateZ - 0.51, 1.54, 0.56, jade, 7, 5);
    cups(x - s * 0.39, 2.48, gateZ - 0.16, 0.43, s === 1 ? persimmon : azalea, 5);
    bubbles(x + s * 0.38, 1.52, gateZ + 0.32, 6);
  }
  // Reeds emerge in groups along the sun-facing lip. Gaps between
  // stands reveal the strata behind. Leave the foreground rim low.
  for (const { x, z, d } of terrain) {
    if (d !== 0.5 || mouth(x, z) < 4.4) continue;
    const front = open(x, z + 1),
      side = Number(open(x + 1, z)) - Number(open(x - 1, z));
    if (!front && !side) continue;
    const u = x + (front ? jitter(0.16) : 0.24 * side);
    const v = z + (front ? 0.24 : jitter(0.14));
    const h = cliff(u, v),
      room = clearance(u, v, 0.45) - h;
    if (room < 0.74 || random() > 0.35 + 0.26 * noise(u * 0.56, v * 0.56)) continue;
    select(x, z);
    if (front && room > 1.4 && random() < 0.66) {
      const size = min(room, range(1.32, 2.16));
      plume(u, h - 0.12, v, size, jitter(0.46), pick(greens));
      plume(u + 0.16, h - 0.13, v, size * 0.76, -0.42, jade);
    } else {
      pipes(u, h - 0.08, v, range(0.38, 0.71), x < 12 && z > 60 ? violet : colony(x, z));
    }
    plant(u, h - 0.13, v, 0.62, 0.31, pick(greens), 6, 3);
  }

  // Broken ribbons of small anemone-like shoots where sediment meets
  // the chalk. Keep all of their tall growth on the blocked bank.
  for (const { x, z, d } of terrain) {
    if (d !== 0.5 || mouth(x, z) < 1.03) continue;
    const side = open(x + 1, z) ? 1 : open(x - 1, z) ? -1 : 0;
    const front = Number(open(x, z + 1));
    if (!front && !side) continue;
    if (noise(0.61 * x, 0.84 * z) < -0.31 && mouth(x, z) > 4) continue;
    select(x, z);
    const u = x + (front ? jitter(0.31) : side * 0.404);
    const v = z + (front ? 0.435 : jitter(0.31));
    const palette = pick([lime, jade, mint]);
    const size = range(0.39, 0.68);
    plant(u, -0.025, v, size, 0.186, palette, 6, 3);
    tuft(u + 0.19 * front, -0.012, v + 0.13 * side, 0.32, palette, 6);
    if (random() < 0.23) pipes(u, 0.012, v, size * 0.56, pick([marigold, persimmon]));
  }

  // Separate scarps at the shoulders carry the two tall sea fans.
  for (const side of [-1, 1]) {
    const x = gateX + side * 3.4;
    select(x, gateZ);
    crag(x, 1.52, gateZ - 0.13, 0.54, 0.72, 0.43, 0.79, ledges);
    plant(x + side * 0.28, 1.94, gateZ - 0.016, 0.69, 0.25, mint, 7, 4);
  }

  const finish = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide });
  for (const { bed, p, c, i, leaves } of chunks.values()) {
    if (!i.length) continue;
    const geometry = new T.BufferGeometry();
    geometry.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    geometry.setAttribute("color", new T.Float32BufferAttribute(c, 3));
    geometry.setIndex(i);
    geometry.computeVertexNormals();
    const normal = geometry.attributes.normal;
    // Forward-scattering blades receive some skylight on either face.
    for (const [start, end] of leaves)
      for (let j = start; j < end; j++) {
        const x = normal.getX(j),
          y = abs(normal.getY(j)) + 0.48,
          z = normal.getZ(j);
        const k = 1 / hypot(x, y, z);
        normal.setXYZ(j, x * k, y * k, z * k);
      }
    const object = new T.Mesh(geometry, finish);
    object.name = bed ? "Caldera · shell sand" : "Caldera · limestone gardens";
    if (bed) object.userData.fieldMaterial = 1;
    root.add(object);
  }
}
