// Underwater Route 105. A shell garden in two drowned channels. The northern
// Marine Cave opens through a scallop, the southern one through a turban
// shell, and a pufferfish has combed a nest into each sunlit dive window.
export const name = "Underwater Route 105";
export const actors = {};

export default function shellGarden(brush) {
  const { T, root, map, random } = brush;
  const { width, height, solid, tile, warps } = map;
  const { PI, abs, cos, sin, floor, round, min, max, exp, hypot, sqrt, atan2 } = Math;
  const { smoothstep: smooth, lerp } = T.MathUtils;
  const tau = 2 * PI;
  const range = (a, b) => lerp(a, b, random());
  const jitter = (r) => (2 * random() - 1) * r;
  const pick = (list) => list[floor(list.length * random())];
  const [north, south] = warps;
  // Keep the outdoor lens but not the compiler's meadow.
  if (brush.terrain) brush.terrain = () => {};

  // ---------------------------------------------------------------- colour
  const pigments = new Map();
  function rgb(c) {
    if (c.isColor) return c;
    if (!pigments.has(c)) pigments.set(c, new T.Color(c));
    return pigments.get(c);
  }
  const mix = (a, b, t) =>
    rgb(a)
      .clone()
      .lerp(rgb(b), min(1, max(0, t)));
  // DiveLight absorbs red within a few tiles. Shells and corals carry extra
  // so that they still read as ivory, coral and gold at the bottom.
  const warmed = new Map();
  function warm(c, k = 1) {
    const id = c + "/" + k;
    if (!warmed.has(id))
      warmed.set(
        id,
        rgb(c)
          .clone()
          .multiply(new T.Color(2.15 * k, 1.16 * k, 0.9 * k)),
      );
    return warmed.get(id);
  }
  function ramp(stops, t) {
    for (let i = 1; i < stops.length; i++)
      if (t <= stops[i][0])
        return mix(stops[i - 1][1], stops[i][1], (t - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0]));
    return rgb(stops[stops.length - 1][1]);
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

  // ---------------------------------------------------------------- meshes
  // One mesh per culling square. The bed only receives shadows.
  const chunks = new Map();
  let mesh,
    leaf = false;
  const stack = [new T.Matrix4()];
  const V = new T.Vector3();
  function select(x, z, bed = false) {
    const key = 2 * (floor((x + 0.5) / 5) + 64 * floor((z + 0.5) / 5)) + Number(bed);
    if (!chunks.has(key)) chunks.set(key, { bed, p: [], c: [], i: [], seen: new Map(), leaves: [] });
    mesh = chunks.get(key);
  }
  const count = () => mesh.p.length / 3;
  function point(x, y, z, tint, light = 1) {
    let { r, g, b } = rgb(tint);
    r = min(2.5, r * light);
    g = min(2.5, g * light);
    b = min(2.5, b * light);
    // Green over blue over red marks foliage for the current. Everything
    // rigid stays outside that range, everything soft stays inside it.
    if (leaf) {
      g = max(g, 0.004);
      b = min(b, g * 0.9);
      r = min(r, b * 0.86);
    } else if (g > b && b > r) b = g;
    mesh.c.push(r, g, b);
    V.set(x, y, z).applyMatrix4(stack[stack.length - 1]);
    return mesh.p.push(V.x, V.y, V.z) / 3 - 1;
  }
  const tri = (a, b, c) => mesh.i.push(a, b, c);
  const quad = (a, b, c, d) => mesh.i.push(a, b, c, a, c, d);
  const euler = new T.Euler(),
    turn = new T.Quaternion();
  function at(x, y, z, [yaw = 0, pitch = 0, roll = 0], size, draw) {
    const m = new T.Matrix4().compose(
      new T.Vector3(x, y, z),
      turn.setFromEuler(euler.set(pitch, yaw, roll, "YXZ")),
      typeof size === "number" ? new T.Vector3(size, size, size) : new T.Vector3(...size),
    );
    stack.push(stack[stack.length - 1].clone().multiply(m));
    draw();
    stack.pop();
  }
  // A sheet sampled over u and v. Its faces turn away from a given point,
  // so the normals stay correct however the piece is mirrored or posed.
  function sheet(nu, nv, sample, { loop = false, away = [0, 0, 0], cap = false } = {}) {
    const start = count(),
      first = mesh.i.length,
      cols = loop ? nu : nu + 1;
    for (let j = 0; j <= nv; j++) for (let i = 0; i < cols; i++) point(...sample(i / nu, j / nv, i, j));
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        const a = start + j * cols + i,
          b = start + j * cols + ((i + 1) % cols);
        if ((i + j) & 1) quad(a, b, b + cols, a + cols);
        else quad(b, b + cols, a + cols, a);
      }
    if (cap) {
      const s = sample(0, 1, 0, nv),
        row = start + nv * cols;
      let x = 0,
        y = 0,
        z = 0;
      for (let i = 0; i < cols; i++) {
        const p = sample(i / nu, 1, i, nv);
        x += p[0] / cols;
        y += p[1] / cols;
        z += p[2] / cols;
      }
      const mid = point(x, y + (cap === true ? 0 : cap), z, s[3], (s[4] ?? 1) * 1.04);
      for (let i = 0; i < cols; i++) tri(row + i, row + ((i + 1) % cols), mid);
    }
    face(first, away);
    return start;
  }
  function face(first, away) {
    V.set(...away).applyMatrix4(stack[stack.length - 1]);
    const { p, i: idx } = mesh,
      { x, y, z } = V;
    let sum = 0;
    for (let k = first; k < idx.length; k += 3) {
      const a = 3 * idx[k],
        b = 3 * idx[k + 1],
        c = 3 * idx[k + 2];
      const ux = p[b] - p[a],
        uy = p[b + 1] - p[a + 1],
        uz = p[b + 2] - p[a + 2];
      const vx = p[c] - p[a],
        vy = p[c + 1] - p[a + 1],
        vz = p[c + 2] - p[a + 2];
      sum +=
        (uy * vz - uz * vy) * (p[a] - x) +
        (uz * vx - ux * vz) * (p[a + 1] - y) +
        (ux * vy - uy * vx) * (p[a + 2] - z);
    }
    if (sum < 0) for (let k = first; k < idx.length; k += 3) [idx[k], idx[k + 1]] = [idx[k + 1], idx[k]];
  }
  // A tapering tube through a list of [x, y, z, radius, colour, light].
  function tube(nodes, n = 6, tip = true) {
    let last;
    const a = new T.Vector3(),
      b = new T.Vector3(),
      t = new T.Vector3(),
      first = mesh.i.length;
    nodes.forEach(([x, y, z, r, c, l = 1], k) => {
      const p = nodes[max(0, k - 1)],
        q = nodes[min(nodes.length - 1, k + 1)];
      t.set(q[0] - p[0], q[1] - p[1], q[2] - p[2]).normalize();
      a.set(abs(t.y) > 0.9 ? 1 : 0, abs(t.y) > 0.9 ? 0 : 1, 0)
        .cross(t)
        .normalize();
      b.crossVectors(t, a);
      const row = count();
      for (let i = 0; i < n; i++) {
        const u = r * cos((tau * i) / n),
          v = r * sin((tau * i) / n);
        point(x + a.x * u + b.x * v, y + a.y * u + b.y * v, z + a.z * u + b.z * v, c, l);
      }
      if (last !== undefined)
        for (let i = 0; i < n; i++) {
          const j = (i + 1) % n;
          quad(last + i, last + j, row + j, row + i);
        }
      last = row;
    });
    if (tip) {
      const [x, y, z, r, c, l = 1] = nodes[nodes.length - 1];
      const end = point(x + t.x * r, y + t.y * r, z + t.z * r, c, l * 1.1);
      for (let i = 0; i < n; i++) tri(last + i, last + ((i + 1) % n), end);
    }
    return first;
  }

  // ------------------------------------------------------------- the relief
  const open = (x, z) => x >= 0 && z >= 0 && x < width && z < height && !solid(x, z);
  const lanes = [];
  for (let z = 0; z < height; z++) for (let x = 0; x < width; x++) if (open(x, z)) lanes.push([x, z]);
  // Signed distance to the footprint, negative in the water.
  function shore(x, z) {
    const a = round(x),
      b = round(z),
      water = open(a, b);
    let d = 36;
    const reach = water ? 4 : 6;
    for (let j = b - reach; j <= b + reach; j++) {
      const dz = max(0, abs(z - j) - 0.5) ** 2;
      if (dz >= d) continue;
      for (let i = a - reach; i <= a + reach; i++)
        if (open(i, j) !== water) d = min(d, dz + max(0, abs(x - i) - 0.5) ** 2);
    }
    return water ? -sqrt(d) : sqrt(d);
  }
  // Anything standing south of a lane has to pass under the camera ray.
  function clearance(x, z, radius = 0) {
    for (let j = floor(z + 0.5 + radius); j > z - 8; j--)
      for (let i = round(x - 0.55 - radius); i <= round(x + 0.55 + radius); i++)
        if (open(i, j)) return max(0.2, 0.1 + 0.8 * (z - j - radius));
    return 7.5;
  }
  // The key light is low in the east. Notches in that bank throw long
  // pools of sun across the channel between the standing rocks.
  function daylight(x, z) {
    const gate = smooth(noise(0.21 * x + 3.1, 0.34 * z + 1.7), -0.42, 0.12);
    for (let s = 0.5; s < 7; s += 0.5)
      if (open(round(x - 0.967 * s), round(z - 0.257 * s))) return lerp(9, 0.3 + 0.42 * s, gate);
    return 9;
  }
  const doors = [
    [north.x, north.z, 1.5],
    [south.x, south.z, 1.45],
  ];
  function doorway(x, z) {
    let k = 1;
    for (const [u, v, w] of doors)
      k = min(k, smooth(max(abs(x - u) - 0.72, abs(z - v + 1) - 1.55), 0, w * 0.35));
    return k;
  }
  // The cartridge scatters three-tiered knolls over the southern shelf.
  const knolls = [];
  for (let z = 34; z < height; z++)
    for (let x = 0; x < width - 3; x++)
      if (
        tile(x, z) === 0x21d &&
        tile(x + 1, z) === 0x21b &&
        tile(x + 2, z) === 0x21b &&
        tile(x + 3, z) === 0x21f
      )
        knolls.push({ x: x + 1.5, z: z + 0.6 });
  function knoll(x, z) {
    let h = 0;
    for (const k of knolls) {
      const dx = (x - k.x) / 2.9,
        dz = (z - k.z) / 1.75;
      const r = hypot(dx, dz) * (1 + 0.13 * noise(1.1 * x, 1.1 * z));
      if (r > 1) continue;
      h = max(
        h,
        0.5 * smooth(1 - r, 0, 0.13) + 0.48 * smooth(1 - r, 0.33, 0.46) + 0.45 * smooth(1 - r, 0.62, 0.77),
      );
    }
    return h;
  }
  function relief(x, z, d = shore(x, z)) {
    if (d <= 0) return 0;
    const slow = noise(0.43 * x, 0.43 * z),
      flute = noise(1.7 * x, 1.7 * z);
    const fine = noise(4.3 * x, 4.3 * z);
    // The foot of the bank wanders behind the hard collision edge.
    const cut = d - 0.17 - 0.16 * flute - 0.1 * slow;
    let h = 0.09 * smooth(d, 0, 0.3) + (0.46 + 0.14 * slow) * smooth(cut, 0, 0.3);
    h += (0.44 + 0.2 * slow + 0.1 * flute) * smooth(cut, 0.56, 0.95);
    const land = smooth(z, 33.5, 36.5);
    // Spur and groove. The long north-south stripes of the cartridge are
    // the ridges a swell cuts into a reef front.
    const spur = 0.5 + 0.5 * sin(PI * (x + 0.36 * sin(0.31 * z) + 0.5 * slow));
    const back =
      (0.52 + 0.34 * slow) * smooth(cut, 1.25, 1.8) +
      (0.6 + 0.95 * spur + 0.6 * noise(0.27 * x, 0.19 * z)) * smooth(cut, 2.1, 3.7);
    h += back * (1 - 0.62 * land) + knoll(x, z) * land * smooth(cut, 0.6, 1.8);
    h += 0.055 * fine * smooth(cut, 0, 0.4);
    return max(0.02 * smooth(d, 0, 0.2), min(h, 0.86 * clearance(x, z), daylight(x, z)) * doorway(x, z));
  }

  // The two pale 4 x 4 windows in the trench floor.
  const nests = [
    [10.5, 29.5, 0xffe4ac],
    [20.5, 54.5, 0xbaf6e7],
  ];
  function nest(x, z) {
    for (const [u, v, tint] of nests) {
      const dx = x - u,
        dz = z - v,
        r = hypot(dx, dz);
      if (r < 3) return { r, a: atan2(dz, dx), tint };
    }
    return { r: 9, a: 0 };
  }
  // A white-spotted puffer ploughs the bed into rays: two dozen ridges
  // round a finely crossed centre. Relief stays under the swim datum.
  function furrow({ r, a }) {
    if (r > 2.4) return 0;
    const ray = cos(24 * a + 0.5 * sin(3 * a));
    const outer = smooth(r, 0.82, 1.04) * (1 - smooth(r, 1.86, 2.16));
    const inner = 1 - smooth(r, 0.62, 0.8);
    const maze = sin(9.4 * r * cos(a) + 1.6 * sin(8 * r * sin(a))) * cos(9 * r * sin(a));
    return (
      outer * (0.5 + 0.5 * ray) +
      0.36 * inner * maze -
      0.4 * exp(-(((r - 0.83) / 0.09) ** 2)) -
      0.3 * exp(-(((r - 2.2) / 0.12) ** 2))
    );
  }

  function sand(x, z, d) {
    const grit = noise(6.1 * x, 5.7 * z),
      drift = noise(0.8 * x, 0.9 * z);
    const curl = noise(2.1 * x + 0.4 * drift, 2.6 * z);
    const n = nest(x, z),
      glow = 1 - smooth(n.r + 0.1 * curl, 1.9, 2.75);
    const ripple = 0.5 + 0.5 * cos(10.2 * z + 2.6 * x + 2.1 * sin(1.3 * x - z) + 0.9 * drift + 0.5 * curl);
    const beam = (0.5 + 0.5 * sin(1.44 * (0.77 * x + 0.49 * z) + 0.47 * cos(0.41 * x - 0.89 * z))) ** 2;
    const c = mix(0x4d8fa6, 0xf0cf9e, smooth(0.62 + 0.4 * drift + 0.2 * curl + 0.1 * grit, 0.1, 0.95));
    // Pink shell hash gathers in windrows on the outside of every bend.
    c.lerp(rgb(0xf29a86), 0.42 * smooth(curl + 0.5 * drift - 0.5 * abs(d + 0.7), 0.05, 0.6));
    // Cool shell flour collects in the troughs around each nest.
    if (glow > 0) {
      const wash = smooth(n.r + 0.11 * curl, 1.38, 2.25);
      const crest = smooth(furrow(n), -0.28, 0.8);
      c.lerp(mix(0x5597af, n.tint, (0.32 + 0.68 * crest) * (1 - 0.72 * wash)), glow);
    }
    c.lerp(rgb(0x27375c), 0.62 * (1 - smooth(-d + 0.14 * grit + 0.34 * curl + 0.16 * drift, -0.06, 0.62)));
    for (const [u, v] of doors)
      c.lerp(rgb(0x0d1a42), 0.93 * (1 - smooth(hypot(x - u, 0.8 * (z - v + 0.35)), 0.3, 1.25)));
    // Carry the colour of the throat along its exposed inner floor.
    const inside = (1 - smooth(abs(x - north.x), 0.58, 0.91)) * smooth(north.z - z, 0.47, 0.91);
    c.lerp(rgb(0x080f33), inside * (1 - smooth(north.z - z, 2, 2.5)));
    let light = 0.78 + 0.26 * beam + 0.13 * drift + 0.08 * grit;
    light += (1 - glow) * (0.1 + 0.2 * beam) * (ripple ** 3 - 0.25);
    if (n.r < 2.4) light *= 0.87 + 0.42 * furrow(n);
    return c.multiplyScalar(light).multiply(new T.Color(1.35, 1.02, 0.94));
  }
  function limestone(x, z, d, y) {
    const p = noise(1.6 * x, 1.6 * z),
      q = noise(0.5 * x, 0.5 * z),
      f = noise(5 * x, 5 * z);
    const c = mix(0x232650, 0x4f7f98, smooth(y, 0.05, 0.75));
    c.lerp(rgb(0x84bec0), 0.66 * smooth(y + 0.25 * p, 0.5, 1.7));
    c.lerp(rgb(0xbc779a), 0.59 * smooth(q + 0.24 * f, 0.18, 0.8) * smooth(y, 0.2, 0.7));
    c.lerp(rgb(0x1d3a63), 0.66 * smooth(d, 2.6, 5));
    const bed = cos(17 * y + 1.4 * p + 0.6 * x),
      pock = noise(9 * x, 9 * z);
    c.lerp(rgb(0xffe7c6), 0.31 * smooth(pock + 0.4 * p, 0.45, 0.8));
    c.lerp(rgb(0x2f3f6d), 0.5 * smooth(-pock - 0.3 * f, 0.35, 0.75));
    return c.multiplyScalar(0.84 + 0.16 * p + 0.09 * f + 0.12 * bed).multiply(new T.Color(1.5, 1.04, 1));
  }

  // The whole bed uses the ground material, which keeps the painted sand and
  // the bank in one tone. Rocks and reef life throw the shadows.
  // Fine sand, medium banks and coarse country behind them. A coarse tile
  // borrows the edge samples of its finer neighbour, so no seams open.
  const cells = [],
    density = new Map(),
    wide = width + 48;
  const id = (x, z) => x + 16 + wide * (z + 20);
  for (let z = -14; z < height; z++)
    for (let x = -12; x < width; x++) {
      let near = 99;
      for (const [u, v] of lanes) near = min(near, max(abs(u - x), (v > z ? 0.82 : 1.5) * abs(v - z)));
      if (near > 14) continue;
      const d = shore(x, z),
        combed = min(...nests.map(([u, v]) => hypot(u - x, v - z))) < 2.6;
      const n = combed ? 16 : d < 0 ? 8 : d < 1.2 ? 8 : d < 2.6 ? 4 : 2;
      cells.push({ x, z, d, n, near });
      density.set(id(x, z), n);
    }
  for (const { x, z, d, n } of cells) {
    select(x, z, true);
    function sample(i, j) {
      const u = x - 0.5 + i / n,
        v = z - 0.5 + j / n,
        key = round((u + 20) * 32) + 4096 * round((v + 20) * 32);
      if (mesh.seen.has(key)) return mesh.seen.get(key);
      const depth = shore(u, v),
        y = relief(u, v, depth);
      const k =
        depth > 0
          ? point(u, y, v, mix(sand(u, v, -0.02), limestone(u, v, depth, y), smooth(y, 0.03, 0.26)))
          : point(u, 0.034 * furrow(nest(u, v)), v, sand(u, v, depth));
      mesh.seen.set(key, k);
      return k;
    }
    const k = id(x, z);
    // Neighbours may be up to four times finer.
    const step = (m) => min(8, max(1, (density.get(m) ?? 0) / n));
    const w = step(k - 1),
      e = step(k + 1),
      t = step(k - wide),
      s = step(k + wide);
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const l = i === 0 ? w : 1,
          r = i === n - 1 ? e : 1;
        const u = j === 0 ? t : 1,
          b = j === n - 1 ? s : 1;
        if (l * r * u * b === 1) {
          const a = sample(i, j),
            f = sample(i, j + 1),
            g = sample(i + 1, j + 1),
            h = sample(i + 1, j);
          if ((i + j) & 1) quad(a, f, g, h);
          else quad(f, g, h, a);
          continue;
        }
        const ring = [];
        for (let q = 0; q < l; q++) ring.push(sample(i, j + q / l));
        for (let q = 0; q < b; q++) ring.push(sample(i + q / b, j + 1));
        for (let q = 0; q < r; q++) ring.push(sample(i + 1, j + 1 - q / r));
        for (let q = 0; q < u; q++) ring.push(sample(i + 1 - q / u, j));
        const mid = sample(i + 0.5, j + 0.5);
        ring.forEach((p, q) => tri(p, ring[(q + 1) % ring.length], mid));
      }
  }
  // The portrait lens sees well past the modelled reef. Sink a plain dark
  // slope under and beyond it, without waves or plants.
  for (let z = -56; z < height + 12; z += 12)
    for (let x = -36; x < width + 36; x += 12) {
      select(x + 6, z + 6, true);
      const a = point(x, -0.75, z, 0x14305a);
      point(x, -0.75, z + 12, 0x14305a);
      point(x + 12, -0.75, z + 12, 0x14305a);
      point(x + 12, -0.75, z, 0x14305a);
      quad(a, a + 1, a + 2, a + 3);
    }

  // ------------------------------------------------------------------ rocks
  // Undercut, bedded boulders. The same beds run through their paint.
  function rock(x, y, z, w, h, d, { far = false, tone = random(), lean = 0 } = {}) {
    const seed = random() * 90,
      yaw = random() * tau;
    const big = w > 0.5,
      nu = far ? (big ? 13 : 7) : big ? 30 : w > 0.24 ? 17 : 11,
      nv = far ? (big ? 9 : 4) : big ? 20 : w > 0.24 ? 11 : 6;
    const crown = far ? mix(0x33557c, 0x6f8aa0, tone) : mix(0x76a0aa, 0xf0d3ac, tone);
    const foot = 0x20234c;
    sheet(
      nu,
      nv,
      (u, v) => {
        const a = u * tau,
          t = v * 0.94;
        const lump = noise(seed + 1.5 * cos(a) + 1.1 * t, seed + 1.5 * sin(a) + 2.1 * t);
        const chip = noise(seed + 4 * cos(a), seed + 4 * sin(a) + 6 * t);
        const bed = sin(17 * t + seed + 1.9 * lump);
        const pit = noise(seed + 9 * cos(a) + 5 * t, seed + 9 * sin(a) + 11 * t);
        const r =
          (0.8 + 0.2 * sin(PI * min(1, t * 1.25)) - 0.62 * max(0, t - 0.55) ** 1.6 * 2.1) *
          (1 + 0.26 * lump + 0.12 * chip + 0.075 * bed * (1 - 0.6 * t) + 0.035 * pit);
        const lift = -0.34 + 1.34 * (1 - (1 - t) ** 1.35) + 0.08 * lump * t;
        const c = mix(foot, crown, smooth(t + 0.14 * lump, 0.05, 0.74));
        c.lerp(rgb(0xc2628a), far ? 0 : 0.66 * smooth(chip + 0.5 * lump, 0.18, 0.7) * smooth(t, 0.3, 0.7));
        return [
          w * r * cos(a + yaw) + lean * t,
          h * lift,
          d * r * sin(a + yaw),
          c.multiply(new T.Color(1.4, 1.03, 1)),
          0.84 + 0.24 * lump + 0.17 * bed + 0.2 * chip + 0.16 * pit,
        ];
      },
      { loop: true, away: [0, 0.2 * h, 0], cap: 0.03 * h },
    );
  }
  const boulder = (x, y, z, ...rest) => at(x, y, z, [], 1, () => rock(x, y, z, ...rest));

  // ----------------------------------------------------------------- shells
  const coral = [0x9c2f45, 0xff7457, 0xffc49b],
    apricot = [0xa9542b, 0xffa04f, 0xffe3ab];
  const rose = [0x83305f, 0xf5739b, 0xffc9cb],
    ivory = [0xa98060, 0xf6d9ab, 0xfff3d8];
  const plum = [0x3f2a6b, 0xa06bd0, 0xf0cdf0],
    honey = [0x7f4a1a, 0xf3b03c, 0xffeaa6];
  const slate = [0x2c3b6b, 0x6f8fc8, 0xdbe6ff];
  const shellTints = [coral, apricot, rose, ivory, plum, honey, ivory, coral];
  // A ribbed scallop, hinge at the origin and fan along +y, domed to +z.
  function scallop(tint, { ribs = 11, detail = 2, bands = 5 } = {}) {
    const [deep, body, pale] = tint,
      nv = detail > 1 ? 9 : detail === 1 ? 6 : 4,
      nu = ribs * (detail > 1 ? 4 : 2);
    const span = 1.13;
    const form = (u, t, shell) => {
      const a = (2 * u - 1) * span,
        rib = cos(ribs * tau * u),
        s = t ** 0.86;
      const r = (0.07 + 0.93 * s) * (1 - 0.1 * abs(a / span) ** 3) * (1 + 0.026 * rib * t);
      const dome = 0.3 * sin(PI * min(1, 0.06 + 0.8 * s)) * cos(a * 0.92) ** 0.6;
      return [
        r * sin(a),
        r * cos(a),
        dome + (0.035 * rib * smooth(t, 0, 0.5) + 0.012 * sin(bands * tau * t)) * (1 - shell),
      ];
    };
    const paint = (t, rib) => {
      const ring = smooth(sin(bands * tau * t + 0.5), -0.2, 0.7);
      return warm(0xffffff)
        .clone()
        .multiply(mix(mix(deep, body, 0.35 + 0.65 * t), pale, 0.62 * ring * t + 0.5 * smooth(t, 0.86, 1)))
        .multiplyScalar(0.82 + 0.24 * rib);
    };
    sheet(nu, nv, (u, v) => [...form(u, v, 0), paint(v, cos(ribs * tau * u))], { away: [0, 0.5, -3] });
    if (detail > 1)
      sheet(
        ribs * 2,
        5,
        (u, v) => {
          const p = form(u, v, 1);
          return [p[0], p[1], p[2] - 0.03 * (1 - v ** 6), warm(0xffe9dc), 0.6 + 0.4 * v];
        },
        { away: [0, 0.5, 4] },
      );
    // The two ears either side of the hinge.
    if (detail > 0)
      sheet(
        4,
        1,
        (u, v) => [
          (2 * u - 1) * (0.31 - 0.08 * v),
          -0.03 + 0.17 * v,
          0.03 + 0.05 * v * (1 - abs(2 * u - 1)),
          warm(body),
          0.7 + 0.35 * v,
        ],
        { away: [0, 0, -3] },
      );
  }
  // A coiled shell in the usual view: axis up, aperture on the right, facing
  // +z. The spire rises to the origin. `open` is the size of the last whorl.
  function coil({
    turns,
    k,
    R,
    H,
    A,
    tall = 1,
    steps = 18,
    ring = 10,
    knobs = 0,
    tint,
    lip = 1.16,
    band = 3,
    end = 0,
    gateway = false,
  }) {
    const [deep, body, pale] = tint,
      n = round(turns * steps);
    const section = (phi, b, flare = 1) => {
      const s = exp(k * phi),
        knob = knobs ? max(0, cos(knobs * phi)) ** 3 * exp(-(((b - 1) / 0.42) ** 2)) : 0;
      const groove = 0.03 * cos(9 * b) + 0.02 * cos(knobs ? 14 * phi : 22 * phi);
      const r = A * flare * (1 + 0.28 * knob + groove);
      const rad = s * (R + r * cos(b));
      return [rad * cos(phi), s * (-H + tall * r * sin(b)), rad * sin(phi)];
    };
    // Section angles run from the outer shoulder over the top.
    sheet(
      ring,
      n,
      (u, v) => {
        const phi = tau * turns * (v - 1) + end,
          b = u * tau;
        const t = v,
          stripe = smooth(sin(band * 2 * b + 0.4 * sin(5 * phi)), 0.1, 0.8);
        const flame = smooth(sin(7 * phi + 2.2 * cos(b)), 0.05, 0.75);
        const c = mix(mix(pale, body, 0.35 + 0.5 * t), deep, 0.5 * flame * (0.4 + 0.6 * t) + 0.24 * stripe);
        if (gateway) {
          // Broken chestnut flames cross a pale spiral belt on the shoulder.
          const shoulder = sin(b + 0.13 * sin(3 * phi));
          const fleck = smooth(cos(9 * phi - 3 * shoulder), -0.25, 0.72);
          c.lerp(rgb(0x892854), 0.78 * fleck * smooth(shoulder, -0.6, 0.42));
          c.lerp(rgb(0xffedb5), 0.86 * (1 - smooth(abs(shoulder - 0.46), 0.04, 0.21)));
          c.lerp(rgb(0x783053), 0.55 * smooth(-cos(b), 0.12, 0.65));
        }
        const seam = 1 - 0.45 * smooth(-cos(b), 0.35, 0.95);
        return [
          ...section(phi, b),
          warm(0xffffff).clone().multiply(c),
          (0.74 + 0.34 * max(0, sin(b))) * seam * (0.92 + 0.12 * cos(knobs ? 14 * phi : 22 * phi)),
        ];
      },
      { loop: true, away: [0, -H * 0.6, 0] },
    );
    // Rolled lip and nacre throat, darkening as it curls out of sight.
    const rings = [
      [0, 1, pale, 1.1],
      [0.05, lip, 0xfff5e4, 1.2],
      [0.09, lip * 1.01, 0xfff1dc, 1.25],
      [0.09, lip * 0.93, 0xffd2bd, 1.1],
      [0.03, 0.89, 0xff9f96, 0.95],
      [-0.08, 0.83, 0xb85a7c, 0.7],
      [-0.2, 0.74, 0x35265e, 0.5],
      [-0.29, 0.58, 0x0b1030, 0.5],
      [-0.33, 0, 0x060922, 0.5],
    ];
    sheet(
      ring * 2,
      rings.length - 1,
      (u, v, i, j) => {
        const [phi, w, c, l] = rings[j];
        if (!gateway) return [...section(phi + end, u * tau, w), warm(c), l];
        const glaze =
          j >= 2 && j <= 5
            ? mix(c, 0x77cbe2, (0.45 + 0.32 * sin(3 * tau * u + j * 0.6)) * (j === 2 ? 0.35 : 1))
            : rgb(c);
        return [...section(phi + end, u * tau, w), warm(0xffffff).clone().multiply(glaze), l];
      },
      { loop: true, away: [R, -H, -0.4 * A - 5 * R] },
    );
  }
  const turban = (tint) =>
    coil({ turns: 3, k: 0.1, R: 0.42, H: 0.92, A: 0.44, tall: 1.05, tint, steps: 12, ring: 9, knobs: 0 });
  const whelk = (tint) =>
    coil({ turns: 4, k: 0.088, R: 0.3, H: 1.35, A: 0.34, tall: 1.5, tint, steps: 12, ring: 8, knobs: 2 });
  const auger = (tint) =>
    coil({ turns: 6, k: 0.045, R: 0.19, H: 1.75, A: 0.21, tall: 1.12, tint, steps: 9, ring: 7, band: 1 });
  // Empty shells lying in the sand, spire on its side.
  function litter(x, z, size, tint, y = 0) {
    const kind = random(),
      yaw = random() * tau;
    if (kind < 0.62)
      at(x, y + 0.012, z, [yaw, 0, 0], size, () =>
        at(0, 0, 0, [0, -PI / 2 + 0.16, 0], [1, 1, 0.92], () =>
          scallop(tint, { ribs: size > 0.2 ? 9 : 7, detail: size > 0.2 ? 1 : 0, bands: pick([3, 4, 5]) }),
        ),
      );
    else if (kind < 0.85) at(x, y + size * 0.18, z, [yaw, 0, 1.36], size * 0.62, () => auger(tint));
    else
      at(x, y + size * 0.3, z, [yaw, 0.3, 1.1], size * 0.72, () => (random() < 0.5 ? whelk : turban)(tint));
  }

  // Tridacna. Two deeply folded valves with a painted mantle rolled over
  // the gape. Long axis x, gape up.
  const mantles = [
    [0x101f8c, 0x2a63ff, 0x9fd4ff, 0xffd45a],
    [0x3a1178, 0x9a3df0, 0xf2a8ff, 0x7fc6ff],
    [0x0f3f9c, 0x2fa3f2, 0xe2f6ff, 0xff7fb0],
    [0x6b2410, 0xe8772b, 0xffd98a, 0x4f8dff],
  ];
  function clam(size, mantle, gape = 0.3) {
    const [dark, mid, lit, spot] = mantle,
      folds = 5;
    const wave = (u) => cos(folds * PI * u) * (1 - 0.35 * u * u);
    const lipX = (u) => 1.02 * sin(1.34 * u) * 1.04,
      lipY = (u) => 0.66 * (1 - 0.42 * u * u) + 0.09 * wave(u);
    const lipZ = (u) => gape * (1 - 0.72 * u * u) + 0.02 + 0.105 * wave(u);
    for (const side of [-1, 1])
      for (const inner of [0, 1])
        sheet(
          40,
          9,
          (q, v) => {
            const u = 2 * q - 1,
              w = wave(u),
              s = sin(v * PI * 0.5);
            const belly = sin(PI * min(1, v * 0.86 + 0.1)) * 0.34 * (1 - 0.6 * u * u);
            const scute = 0.034 * max(0, sin(v * 19)) * smooth(v, 0.1, 0.4) * (0.5 + 0.5 * w);
            const z =
              lerp(0.03, lipZ(u) * side * side, v ** 1.4) + belly + (0.075 * w * v + scute) * (1 - inner);
            const c = mix(mix(0x5c5072, 0xe2b98c, v), 0xfff2dc, 0.6 * smooth(v, 0.72, 1) + 0.24 * max(0, w));
            return [
              lipX(u) * (0.36 + 0.64 * s),
              lipY(u) * v - 0.06,
              side * (z - 0.035 * inner * (1 - v ** 8)),
              warm(0xffffff).clone().multiply(c),
              (0.72 + 0.26 * w * v + 0.16 * sin(v * 19) * v) * (inner ? 0.55 : 1),
            ];
          },
          { away: inner ? [0, 0.6, side * 6] : [0, 0.3, 0] },
        );
    // Mantle: a swollen, ruffled ribbon each side of the siphon slit.
    for (const side of [-1, 1])
      sheet(
        56,
        8,
        (q, v) => {
          const u = 2 * q - 1,
            e = u * 0.95,
            w = wave(e),
            ruff = sin(23 * u + side) * smooth(v, 0.4, 1);
          const out = lipZ(e) * (0.06 + 1.12 * v) + 0.03 * ruff;
          const y =
            lipY(e) -
            0.17 +
            0.17 * sin(PI * min(1, 0.12 + v * 0.78)) +
            0.05 * v +
            0.022 * ruff -
            0.09 * smooth(v, 0.88, 1);
          const cell = sin(31 * u + 5 * v) * sin(13 * v + 3 * sin(9 * u));
          const c = mix(
            mix(dark, mid, smooth(v, 0.05, 0.5)),
            lit,
            0.75 * smooth(cell, 0.35, 0.8) * smooth(v, 0.15, 0.4),
          );
          c.lerp(rgb(spot), smooth(v, 0.8, 0.9) * (0.4 + 0.6 * smooth(sin(46 * u), 0.1, 0.6)));
          c.multiply(new T.Color(1.9, 1.2, 1.2));
          return [lipX(e) * 0.97, y, side * out, c, 0.9 + 0.35 * smooth(cell, 0, 0.8)];
        },
        { away: [0, -4, 0] },
      );
    // Two siphons, and the pale edge of the slit.
    for (const u of [-0.32, 0.36])
      sheet(
        9,
        3,
        (a, v) => {
          const r = [0.03, 0.07, 0.085, 0.05][round(v * 3)],
            y = lipY(0) - 0.12 + [-0.06, 0.02, 0.1, 0.12][round(v * 3)];
          return [
            u + r * cos(a * tau),
            y,
            r * 0.7 * sin(a * tau),
            rgb(v < 0.3 ? 0x070820 : v < 0.8 ? mid : lit),
            1.3,
          ];
        },
        { loop: true, away: [u, lipY(0) - 0.4, 0] },
      );
  }
  function giant(x, y, z, size, yaw, mantle, tilt = 0.32) {
    select(x, z);
    at(x, y, z, [yaw, tilt, 0], size, () => clam(size, mantle));
  }
  // Closed oysters pile on every hard edge and weld into crusts.
  function oysters(x, y, z, size, n, tints = [ivory, slate, rose]) {
    for (let i = 0; i < n; i++) {
      const a = random() * tau,
        r = size * 1.1 * sqrt(i / n),
        s = size * range(0.42, 0.85);
      at(
        x + r * cos(a),
        y + 0.1 * s + size * 0.3 * (1 - r / size / 1.2),
        z + r * sin(a),
        [a, range(0.2, 1.1), jitter(0.5)],
        s,
        () =>
          sheet(
            9,
            3,
            (u, v) => {
              const t = u * tau,
                k = (1 - v) * (0.52 + 0.12 * cos(t) + 0.07 * sin(5 * t + i) + 0.04 * cos(9 * t));
              return [
                k * cos(t) * 1.25,
                0.24 * sin(v * PI * 0.5) + 0.05 * sin(5 * t) * (1 - v),
                k * sin(t),
                warm(0xffffff)
                  .clone()
                  .multiply(
                    mix(tints[i % tints.length][0], tints[i % tints.length][2], v * 0.8 + 0.1 * cos(3 * t)),
                  ),
                0.7 + 0.4 * v,
              ];
            },
            { loop: true, away: [0, -2, 0] },
          ),
      );
    }
  }
  function pearl(x, y, z, r) {
    at(x, y, z, [], r, () =>
      sheet(
        12,
        8,
        (u, v) => {
          const a = u * tau,
            b = PI * v;
          return [sin(b) * cos(a), cos(b), sin(b) * sin(a), mix(0xd9b6e0, 0xfffaf2, 0.5 + 0.5 * cos(b)), 1.7];
        },
        { loop: true },
      ),
    );
  }

  // ------------------------------------------------------------ soft garden
  const jade = [0x0a4b35, 0x13af67, 0x8affb0],
    lime = [0x14522c, 0x3fc85a, 0xaaffb0];
  const mint = [0x0a5b46, 0x1fd49a, 0xa6ffd8],
    pine = [0x07301f, 0x0a6b4d, 0x2fb57c];
  const greens = [jade, lime, mint, jade];
  function green(draw) {
    const start = count();
    leaf = true;
    draw();
    leaf = false;
    mesh.leaves.push([start, count()]);
  }
  // Strap kelp: long pleated ribbons with ruffled margins, folding over
  // near the tip. A pale midrib separates a lit and a shaded half.
  function strap(x, y, z, a, h, reach, w, palette, steps, k = 1) {
    const phase = random() * tau,
      twist = jitter(1.9),
      sway = 0.09 * h;
    let last;
    for (let j = 0; j <= steps; j++) {
      const t = j / steps,
        b = a + PI / 2 + twist * t + 0.35 * sin(5 * t + phase);
      const r = reach * (0.3 * t + 0.7 * t ** 2.2),
        wave = sway * sin(5.5 * t + phase) * t;
      const rise = y + h * (t - 0.2 * smooth(t, 0.6, 1) ** 2 * min(1, (1.8 * reach) / h));
      const s = w * (0.3 + 0.85 * sin(PI * t ** 0.8) ** 0.8) * (1 - 0.95 * smooth(t, 0.86, 1)),
        row = count();
      const c = t < 0.5 ? mix(palette[0], palette[1], t / 0.5) : mix(palette[1], palette[2], (t - 0.5) / 0.5);
      const u = x + r * cos(a) - wave * sin(a),
        v = z + r * sin(a) + wave * cos(a);
      for (const side of [-1, 0, 1]) {
        const ruff = side * 0.55 * s * sin(2.4 * j + phase + side);
        point(
          u + side * s * cos(b),
          rise + (side ? ruff : 0.3 * s),
          v + side * s * sin(b),
          c,
          k * (side ? 0.88 + 0.16 * side : 1.32),
        );
      }
      if (j) {
        quad(last, last + 1, row + 1, row);
        quad(last + 1, last + 2, row + 2, row + 1);
      }
      last = row;
    }
  }
  function kelp(x, y, z, h, spread, palette, n) {
    const phase = random() * tau;
    green(() => {
      for (let i = 0; i < n; i++) {
        const f = (i + 0.6) / n,
          a = phase + 2.4 * i,
          o = 0.05 + 0.1 * (1 - f);
        strap(
          x + o * cos(a),
          y,
          z + o * sin(a),
          a,
          h * (0.34 + 0.66 * f) * range(0.86, 1.08),
          spread * (1.35 - 0.85 * f),
          (0.036 + 0.027 * h) * range(0.8, 1.2),
          palette,
          h > 1.1 ? 10 : 6,
          0.66 + 0.44 * f,
        );
      }
    });
  }
  function grass(x, y, z, h, palette, n) {
    const phase = random() * tau;
    green(() => {
      for (let i = 0; i < n; i++) {
        const a = phase + 2.4 * i,
          l = h * range(0.55, 1.05),
          w = 0.022 + 0.05 * h,
          r = l * range(0.2, 0.62);
        const s = count(),
          dx = cos(a),
          dz = sin(a),
          o = 0.09 * sqrt(i / n);
        for (const [t, k] of [
          [0, 0.8],
          [0.5, 1],
        ])
          for (const e of [-1, 1])
            point(
              x + dx * (o + r * t * t) - dz * w * k * e,
              y + l * t,
              z + dz * (o + r * t * t) + dx * w * k * e,
              palette[t ? 1 : 0],
              e > 0 ? 1.1 : 0.72,
            );
        quad(s, s + 2, s + 3, s + 1);
        tri(s + 2, point(x + dx * (o + r), y + l, z + dz * (o + r), palette[2]), s + 3);
      }
    });
  }
  // Bubble-tip anemone. Column, disc and tentacles all ride the current.
  function anemone(x, y, z, r, palette = mint) {
    green(() => {
      const n = r > 0.19 ? 24 : 17;
      for (let i = 0; i < n; i++) {
        const f = sqrt((i + 0.5) / n),
          a = i * 2.4,
          l = r * range(0.75, 1.1),
          out = r * f;
        const nodes = [];
        for (const t of [0, 0.4, 0.75, 1]) {
          const w = r * [0.1, 0.075, 0.075, 0.125][nodes.length];
          nodes.push([
            x + cos(a) * (0.6 * out + 0.75 * out * t),
            y + r * 0.35 + l * (t - 0.42 * f * t * t),
            z + sin(a) * (0.6 * out + 0.75 * out * t),
            w,
            t < 0.8 ? mix(palette[0], palette[1], 0.25 + t) : palette[2],
            0.8 + 0.4 * t,
          ]);
        }
        tube(nodes, 4);
      }
      sheet(
        12,
        2,
        (u, v) => [
          x + r * (0.62 + 0.25 * v) * cos(u * tau),
          y - 0.05 + v * r * 0.45,
          z + r * (0.62 + 0.25 * v) * sin(u * tau),
          palette[0],
          0.7 + v * 0.7,
        ],
        { loop: true, away: [x, y, z], cap: true },
      );
    });
  }
  // Gorgonian lattice in one plane, turned broadside to the lens.
  function fan(x, y, z, h, tint) {
    const [deep, body, pale] = tint.map((c) => warm(c));
    at(x, y, z, [jitter(0.5), -0.12, jitter(0.12)], h, () => {
      (function branch(u, v, a, len, r, level) {
        const b = a + jitter(0.16),
          x1 = u + sin(b) * len,
          y1 = v + cos(b) * len,
          bow = 0.12 * sin(3 * u + 2 * v);
        tube(
          [
            [u, v, bow, r, level > 4 ? deep : body, 0.9],
            [(u + x1) / 2 + 0.05 * len, (v + y1) / 2, bow, r * 0.86, body],
            [x1, y1, 0.12 * sin(3 * x1 + 2 * y1), r * 0.72, level < 2 ? pale : body, 1.05],
          ],
          4,
          level === 0,
        );
        if (!level) return;
        const s = level > 4 ? 0.52 : 0.4;
        branch(x1, y1, a + s * range(0.7, 1.2), len * range(0.72, 0.9), r * 0.7, level - 1);
        branch(x1, y1, a - s * range(0.7, 1.2), len * range(0.72, 0.9), r * 0.7, level - 1);
      })(0, -0.04, 0, 0.27, 0.036, 5);
    });
  }
  // Plate coral. Overlapping shelves with ruffled, pale growing edges.
  function plates(x, y, z, r, tint, n) {
    const [deep, body, pale] = tint;
    for (let k = 0; k < n; k++) {
      const s = r * (1 - 0.22 * k),
        h = r * (0.34 + 0.4 * k),
        a0 = k * 2.1 + x,
        seed = 9 * k + z;
      at(x + 0.24 * r * cos(a0) * k, y, z + 0.2 * r * sin(a0) * k, [a0, 0.12, 0], 1, () => {
        const form = (u, v) => {
          const a = u * tau,
            ruff = 0.09 * sin(4 * a + seed) + 0.045 * sin(9 * a + 2 * seed);
          const w = s * v * (1 + ruff * v);
          return [w * cos(a), h + s * (0.2 * v * v + 0.13 * ruff * 6 * v ** 3 * 0.4), w * 0.86 * sin(a), a];
        };
        sheet(
          38,
          5,
          (u, v) => {
            const [px, py, pz, a] = form(u, v),
              rib = cos(26 * a) * v;
            return [
              px,
              py + 0.012 * s * rib,
              pz,
              warm(0xffffff)
                .clone()
                .multiply(mix(mix(deep, body, 0.45 + v * 0.5), pale, smooth(v, 0.82, 1))),
              0.8 + 0.13 * rib + 0.14 * cos(19 * v),
            ];
          },
          { loop: true, away: [0, -9, 0] },
        );
        sheet(
          38,
          2,
          (u, v) => {
            const [px, py, pz] = form(u, 0.13 + 0.87 * v);
            return [px, py - 0.05 * s - 0.55 * h * (1 - v) ** 3, pz, warm(deep), 0.45 + 0.35 * v];
          },
          { loop: true, away: [0, 9, 0] },
        );
      });
    }
  }
  // Brain coral with real meandering valleys.
  function brain(x, y, z, r, tint) {
    const [deep, body, pale] = tint,
      seed = random() * 40,
      big = r > 0.34;
    at(x, y, z, [random() * tau], [r, r * 0.82, r * 0.94], () =>
      sheet(
        big ? 44 : 26,
        big ? 17 : 10,
        (u, v) => {
          const a = u * tau,
            b = 0.02 + v * 1.72,
            px = sin(b) * cos(a),
            pz = sin(b) * sin(a),
            py = cos(b);
          const m =
            sin(8.5 * px + 2.4 * sin(5 * pz + seed) + seed) * 0.6 +
            sin(9 * pz + 2.1 * sin(6 * px - seed) + 4 * py) * 0.6;
          const g = smooth(abs(m), 0.05, 0.42),
            k = 0.93 + 0.08 * g;
          return [
            px * k,
            py * k,
            pz * k,
            warm(0xffffff)
              .clone()
              .multiply(mix(deep, mix(body, pale, 0.45 * py), g)),
            0.7 + 0.35 * g,
          ];
        },
        { loop: true, away: [0, -0.1, 0] },
      ),
    );
  }
  // Pipe sponges with rolled rims and dark throats.
  function sponges(x, y, z, h, tint, n) {
    const [deep, body, pale] = tint;
    for (let i = 0; i < n; i++) {
      const a = i * 2.4 + x,
        l = h * range(0.5, 1.05),
        r = h * range(0.1, 0.15),
        o = 0.2 * h * sqrt(i);
      at(x + o * cos(a), y - 0.05, z + o * sin(a), [a, 0, -0.22], 1, () =>
        sheet(
          10,
          7,
          (u, v, _, j) => {
            const t = u * tau,
              [q, w, c, k] = [
                [0, 0.72, deep, 0.6],
                [0.35, 0.92, body, 0.8],
                [0.7, 0.96, body, 1],
                [0.93, 1.16, pale, 1.1],
                [1, 1.05, 0xffffff, 1.1],
                [0.97, 0.72, pale, 0.9],
                [0.8, 0.6, deep, 0.5],
                [0.5, 0.4, 0x100a24, 0.3],
              ][j];
            const s = r * w * (1 + 0.07 * cos(5 * t + 5 * q));
            return [
              s * cos(t),
              l * q,
              s * sin(t),
              warm(0xffffff).clone().multiply(rgb(c)),
              k * (1 + 0.1 * cos(5 * t + 5 * q)),
            ];
          },
          { loop: true, away: [0, l * 0.3, 0] },
        ),
      );
    }
  }
  function urchin(x, y, z, r, tint) {
    const [deep, , pale] = tint;
    boulderless(x, y + r * 0.36, z, r * 0.44, deep);
    for (let i = 0; i < 46; i++) {
      const e = 1 - (i + 0.5) / 40,
        b = Math.acos(max(-0.3, e)),
        a = i * 2.4,
        l = r * range(0.8, 1.05);
      const dx = sin(b) * cos(a),
        dy = cos(b),
        dz = sin(b) * sin(a);
      tube(
        [
          [x + dx * r * 0.36, y + r * 0.36 + dy * r * 0.36, z + dz * r * 0.36, r * 0.05, warm(deep)],
          [x + dx * l, max(0.01, y + r * 0.36 + dy * l), z + dz * l, r * 0.012, warm(pale), 1.1],
        ],
        3,
      );
    }
  }
  function boulderless(x, y, z, r, c) {
    sheet(
      10,
      6,
      (u, v) => {
        const a = u * tau,
          b = v * PI;
        return [
          x + r * sin(b) * cos(a),
          y + r * cos(b) * 0.8,
          z + r * sin(b) * sin(a),
          warm(c),
          0.7 + 0.3 * cos(b),
        ];
      },
      { loop: true, away: [x, y, z] },
    );
  }
  // Five arms with a beaded ridge and a soft arch, not a cut-out star.
  function star(x, y, z, r, tint, yaw = random() * tau) {
    const [deep, body, pale] = tint;
    at(x, y, z, [yaw, 0, 0], r, () =>
      sheet(
        40,
        6,
        (u, v) => {
          const a = u * tau,
            arm = (0.5 + 0.5 * cos(5 * a)) ** 1.5,
            w = v * (0.3 + 0.7 * arm);
          const ridge = (0.5 + 0.5 * cos(5 * a)) ** 5,
            bead = max(0, sin(26 * v));
          return [
            w * cos(a + 0.13 * v * v),
            0.03 + 0.2 * (1 - v ** 2.2) * (0.6 + 0.4 * ridge) + 0.02 * bead * ridge,
            w * sin(a + 0.13 * v * v),
            warm(0xffffff)
              .clone()
              .multiply(mix(mix(body, deep, 0.7 * v * (1 - ridge)), pale, 0.7 * ridge * bead)),
            0.85 + 0.25 * ridge,
          ];
        },
        { loop: true, away: [0, -4, 0] },
      ),
    );
  }
  // Blue-green chromis. Their real colour falls inside the foliage mask, so
  // a school holds station in the current and parts around the swimmer.
  function school(x, y, z, n, yaw, wide = 0.9) {
    for (let i = 0; i < n; i++) {
      const a = i * 2.4,
        r = wide * sqrt((i + 0.4) / n),
        s = range(0.13, 0.2);
      at(
        x + 1.3 * r * cos(a),
        min(1.72, max(0.42, y + jitter(0.34))),
        z + 0.75 * r * sin(a),
        [yaw + jitter(0.3), 0, jitter(0.16)],
        s,
        () =>
          green(() => {
            sheet(
              8,
              7,
              (u, v) => {
                const b = u * tau,
                  t = v,
                  girth = sin(PI * min(1, 0.04 + t * 0.93)) ** 0.75 * (1 - 0.35 * t);
                const c = mix(
                  mix(0x9fffd0, 0x2fc493, 0.5 + 0.5 * sin(b)),
                  0x0f5b46,
                  0.6 * smooth(sin(b), 0.55, 1),
                );
                return [
                  1 - 2 * t,
                  0.44 * girth * sin(b),
                  0.17 * girth * cos(b),
                  c,
                  1.5 + 0.5 * smooth(-sin(b), -0.2, 0.7),
                ];
              },
              { loop: true, away: [0.1, 0, 0] },
            );
            // Forked tail, dorsal and anal fins, and a dark eye on each flank.
            const fin = (pts, l) => {
              const s0 = count();
              for (const [u, v, w = 0] of pts) point(u, v, w, 0x49d6a4, l);
              for (let j = 1; j < pts.length - 1; j++) tri(s0, s0 + j, s0 + j + 1);
            };
            fin(
              [
                [-0.82, 0],
                [-1.5, 0.46],
                [-1.18, 0],
                [-1.5, -0.46],
              ],
              1.1,
            );
            fin(
              [
                [0.35, 0.38],
                [-0.1, 0.66],
                [-0.62, 0.5],
                [-0.66, 0.16],
              ],
              0.9,
            );
            fin(
              [
                [0.02, -0.36],
                [-0.4, -0.58],
                [-0.68, -0.2],
              ],
              0.9,
            );
            for (const side of [-1, 1]) {
              const e = count();
              point(0.7, 0.07, side * 0.15, 0x04150f);
              for (let j = 0; j < 6; j++)
                point(
                  0.7 + 0.085 * cos((j * tau) / 6),
                  0.07 + 0.085 * sin((j * tau) / 6),
                  side * 0.125,
                  0x04150f,
                );
              for (let j = 0; j < 6; j++) tri(e, e + 1 + j, e + 1 + ((j + 1) % 6));
            }
          }),
      );
    }
  }
  function bubbles(x, y, z, n) {
    const phase = random() * tau;
    for (let i = 0; i < n; i++) {
      const h = y + 0.2 * i + jitter(0.08),
        r = range(0.018, 0.05) * (1 + 0.05 * i);
      const u = x + 0.11 * sin(3 * h + phase) + jitter(0.05),
        v = z + 0.08 * cos(3 * h);
      // Bright meniscus above, thin cool rim below; the middle stays clear.
      for (const [a0, a1, w, c] of [
        [0.2, 2.2, 0.32, 0xffffff],
        [3.2, 6, 0.14, 0x9fe4ff],
      ]) {
        const s = count();
        for (let j = 0; j <= 6; j++) {
          const a = lerp(a0, a1, j / 6),
            k = 1 - w * sin((PI * j) / 6);
          for (const q of [1, k])
            point(u + r * q * cos(a), h + 0.72 * r * q * sin(a), v - 0.7 * r * q * sin(a), c, 1.5);
          if (j) quad(s + 2 * j - 2, s + 2 * j - 1, s + 2 * j + 1, s + 2 * j);
        }
      }
    }
  }
  function snow(x, z, n) {
    for (let i = 0; i < n; i++) {
      const y = range(0.2, 3.6),
        r = range(0.006, 0.017),
        u = x + jitter(0.5),
        v = z + jitter(0.5);
      const a = point(u - r, y, v, 0xbfeaff, 1.2);
      point(u, y - 0.7 * r, v + 0.8 * r, 0xbfeaff, 1.2);
      point(u + r, y, v, 0xffffff, 1.6);
      point(u, y + r, v - 0.8 * r, 0xfff3cf, 2);
      quad(a, a + 1, a + 2, a + 3);
    }
  }

  // ------------------------------------------------- the two cave mouths
  // North: the cave opens in the hollow of an immense scallop. Its ribs
  // spring from the doorway and break over it in a fluted canopy.
  function scallopGate({ x, z }) {
    select(x, z);
    const ribs = 17,
      span = 2.23;
    const arch = (a, w, h) => [
      w * sin(a) * (1 - 0.1 * max(0, -cos(a))),
      0.62 * h + h * 0.98 * cos(a) * (cos(a) > 0 ? 1 : 1.2),
    ];
    const flare = (u, v, back = 0) => {
      const a = (2 * u - 1) * span,
        rib = cos(ribs * tau * u),
        t = v;
      const s = 0.74 + 1.95 * t ** 0.9 + 0.155 * rib * t * t,
        tall = 0.98 + 1.72 * t ** 0.92 + 0.16 * rib * t * t;
      const [px, py] = arch(a, s, tall);
      const lift = max(0, cos(a));
      const fz = -0.72 + 0.62 * t + 0.5 * t * t * lift + 0.07 * rib * smooth(t, 0.02, 0.4) - 0.16 * back;
      return [px, max(-0.12, py), fz];
    };
    at(x, 0, z + 0.06, [], 1, () => {
      sheet(
        ribs * 10,
        18,
        (u, v) => {
          const rib = cos(ribs * tau * u),
            ring = smooth(sin(6.2 * tau * v ** 1.2 + 0.4), 0, 0.8);
          const c = ramp(
            [
              [0, 0x7a2d58],
              [0.14, 0xe0526c],
              [0.42, 0xff8a69],
              [0.74, 0xffc795],
              [0.93, 0xfff0d2],
              [1, 0xfff8ea],
            ],
            v,
          );
          // Rose growth checks break across the flutes below a porcelain edge.
          const band = v + 0.032 * rib + 0.045 * sin(3 * tau * u + 0.7);
          c.lerp(rgb(0xb52658), 0.72 * (1 - smooth(abs(band - 0.76), 0.025, 0.102)));
          c.lerp(rgb(0xffefbc), 0.56 * ring * v + 0.24 * smooth(rib, 0.52, 1));
          c.lerp(rgb(0x77336a), 0.53 * smooth(-rib, 0.35, 1) * (1 - v));
          return [...flare(u, v), warm(0xffffff).clone().multiply(c), 0.76 + 0.26 * rib + 0.12 * v];
        },
        { away: [0, 1.2, -9] },
      );
      // Thick rolled lip and the barnacled back of the valve.
      sheet(
        ribs * 10,
        7,
        (u, v) => {
          const p = flare(u, 1),
            q = min(1, v * 1.7),
            a = (2 * u - 1) * span,
            r = 1 + 0.07 * sin(PI * q) - 0.36 * max(0, v - 0.4);
          const c = mix(0xfff6e2, mix(0xb592b3, 0x505297, smooth(v, 0.5, 1)), smooth(v, 0.16, 0.6));
          return [
            p[0] * r,
            p[1] * (r + 0.02 * v),
            p[2] - 0.16 * q - 1.05 * max(0, v - 0.35),
            warm(0xffffff).clone().multiply(c),
            0.9 + 0.16 * cos(ribs * tau * u) + 0.05 * sin(a * 9),
          ];
        },
        { away: [0, 1.4, -0.9] },
      );
      // Throat of the cave, three receding steps of dark water.
      sheet(
        30,
        5,
        (u, v, _, j) => {
          const a = (2 * u - 1) * span,
            k = [1, 0.95, 0.93, 0.88, 0.8, 0][j];
          const [px, py] = arch(a, 0.74 * k, 0.98 * k);
          return [
            px,
            j === 5 ? 0.4 : max(-0.1, py),
            -0.72 - [0, 0.2, 0.5, 0.9, 1.3, 1.4][j],
            [0x7a2d58, 0x2a1c4c, 0x1a2c5c, 0x0e1a42, 0x060b26, 0x040718][j],
            1,
          ];
        },
        { away: [0, 0.8, 9] },
      );
      // Pearls caught in the roots of the ribs, and a growth of oysters.
      for (const [u, v, r] of [
        [0.19, 0.2, 0.075],
        [0.3, 0.13, 0.05],
        [0.72, 0.16, 0.085],
        [0.8, 0.25, 0.055],
        [0.5, 0.1, 0.06],
      ]) {
        const p = flare(round(u * ribs + 0.5) / ribs - 0.5 / ribs, v);
        pearl(p[0], p[1], p[2] + r * 0.4, r);
      }
    });
    for (const side of [-1, 1]) {
      const u = x + side * 2.95;
      boulder(u, -0.1, z - 0.42, 0.78, 1.7, 0.72, { tone: 0.75 });
      boulder(x + side * 3.9, 0, z - 1.1, 0.95, 2.9, 0.9, { tone: 0.55, lean: 0.2 * side });
      boulder(x + side * 2.1, 0.8, z - 1.75, 1, 3, 0.8, { tone: 0.7 });
      kelp(x + side * 3.5, 0.5, z - 0.35, 2.3, 0.6, side < 0 ? jade : mint, 17);
      kelp(x + side * 4.7, relief(x + side * 4.7, z - 1.1) - 0.1, z - 1.1, 2.7, 0.7, pine, 15);
      oysters(u - side * 0.1, 1.42, z - 0.2, 0.28, 8);
      bubbles(x + side * 0.78, 0.4, z + 0.25, 9);
    }
    boulder(x, 2.6, z - 1.7, 1.7, 2, 1, { tone: 0.6 });
    plates(x - 1.1, 3.95, z - 1.35, 0.72, apricot, 3);
    fan(x + 1.2, 3.9, z - 1.25, 1.25, rose);
    brain(x + 0.2, 4.45, z - 1.3, 0.42, honey);
    sponges(x - 2.75, 0.1, z + 0.28, 0.72, plum, 4);
  }
  // South: a turban shell the size of a cottage has sunk into the knoll.
  // Swimmers enter by its aperture, the whorls climb away to the left.
  function turbanGate({ x, z }) {
    select(x - 1, z - 1);
    const R = 1.1,
      H = 2.35,
      A = 1.1,
      k = 0.122,
      end = 0.5,
      q = exp(k * end);
    at(x - 0.04, 0.88, z - 0.2, [0.2, -0.08, 0.36], 1 / q, () =>
      at(-q * R * cos(end), q * H, -q * R * sin(end), [], 1, () =>
        coil({
          turns: 4,
          k,
          R,
          H,
          A,
          tall: 1.14,
          steps: 48,
          ring: 34,
          knobs: 1.75,
          lip: 1.15,
          band: 2,
          end,
          gateway: true,
          tint: [0x9b3e4a, 0xf2a06d, 0xffedcb],
        }),
      ),
    );
    // It lies in the scoop its own weight made in the shell gravel.
    for (const [u, v, w, h] of [
      [-1.5, -0.5, 0.75, 0.55],
      [-2.3, -0.7, 0.8, 0.8],
      [-2.2, -1.7, 1.1, 1.1],
    ])
      boulder(x + u, 0, z + v, w, h, w * 0.75, { tone: 0.85 });
    // Drifts, oysters and gardens bed the old shell into the hill.
    boulder(x + 1.95, -0.1, z - 0.62, 0.72, 1.15, 0.6, { tone: 0.8 });
    boulder(x + 2.35, 0, z - 1.55, 0.86, 1.6, 0.8, { tone: 0.6 });
    boulder(x - 3.25, -0.05, z - 0.72, 0.8, 1.25, 0.66, { tone: 0.7 });
    boulder(x - 3.9, 0, z - 1.9, 1.1, 2.3, 0.9, { tone: 0.5 });
    kelp(x + 2.55, 0.5, z - 0.95, 2.1, 0.55, mint, 16);
    kelp(x - 3.95, 0.5, z - 0.85, 2.3, 0.62, jade, 16);
    kelp(x - 3.4, 0.3, z - 2.9, 3.6, 0.9, pine, 17);
    oysters(x + 1.72, 0.82, z - 0.3, 0.27, 9);
    oysters(x - 2.25, 0.14, z - 0.12, 0.26, 7);
    plates(x - 3.05, 0.95, z - 0.55, 0.5, rose, 3);
    fan(x + 1.95, 0.9, z - 0.85, 1.35, coral);
    anemone(x + 1.45, 0.1, z - 0.02, 0.2, lime);
    bubbles(x + 0.75, 0.5, z + 0.3, 9);
  }
  scallopGate(north);
  turbanGate(south);

  // ----------------------------------------------------------- composition
  // Hand-set groups on the bends. Each hero shell gets clear ground.
  const taken = [
    [north.x, north.z - 1, 3.9],
    [south.x - 0.8, south.z - 1.2, 3.6],
  ];
  const free = (x, z, r = 0) => taken.every(([u, v, w]) => hypot(u - x, v - z) > w + r);
  function perch(x, z) {
    select(x, z);
    return relief(x, z);
  }
  function setpiece(x, z, kind, size, yaw, tint) {
    const y = perch(x, z);
    taken.push([x, z, size * 0.85]);
    if (kind === "clam") {
      boulder(x, y - 0.28 * size, z, size * 0.9, 0.42 * size, size * 0.68, { tone: 0.6 });
      giant(x, y + 0.03 * size, z, size, yaw, tint);
      grass(x - size, y - 0.02, z + 0.3, 0.42, lime, 7);
    } else if (kind === "scallop") {
      at(x, y - 0.1 * size, z, [yaw, -0.34, jitter(0.2)], size, () => scallop(tint, { ribs: 13, detail: 2 }));
      oysters(x + 0.4 * size, y, z + 0.22, 0.2, 5);
    } else if (kind === "whelk" || kind === "turban") {
      at(x, y + 0.34 * size, z, [yaw, 0.12, 0.95], size, () =>
        at(0.1, 0.55, 0, [], 1, () =>
          kind === "whelk"
            ? coil({
                turns: 5,
                k: 0.088,
                R: 0.3,
                H: 1.35,
                A: 0.34,
                tall: 1.5,
                tint,
                steps: 28,
                ring: 18,
                knobs: 1.5,
              })
            : coil({
                turns: 4,
                k: 0.1,
                R: 0.42,
                H: 0.92,
                A: 0.44,
                tall: 1.05,
                tint,
                steps: 28,
                ring: 18,
                knobs: 0,
              }),
        ),
      );
    } else if (kind === "auger")
      at(x, y + 1.55 * size, z, [yaw, -0.2, 0.18], size, () =>
        coil({
          turns: 8,
          k: 0.045,
          R: 0.19,
          H: 1.75,
          A: 0.21,
          tall: 1.12,
          tint,
          steps: 18,
          ring: 12,
          band: 1,
        }),
      );
    if (kind !== "clam") grass(x + 0.42 * size, y - 0.03, z + 0.2, 0.36, pick(greens), 7);
  }
  const [azure, violet, sky, amber] = mantles;
  for (const p of [
    // North channel, from the scallop down to the broad basin.
    [9.35, 6.7, "clam", 0.78, 0.9, violet],
    [14.9, 7.6, "scallop", 0.86, -0.5, apricot],
    [9.1, 9.35, "whelk", 0.62, 2.7, coral],
    [15.65, 9.6, "clam", 0.7, -0.6, azure],
    [6.1, 12.35, "scallop", 0.92, 0.5, rose],
    [13.2, 13.1, "turban", 0.62, -0.4, honey],
    [3.3, 14.6, "clam", 0.95, 0.75, sky],
    [11.8, 16, "auger", 0.66, 0.2, ivory],
    [3.6, 17.1, "auger", 0.7, 0.9, coral],
    [10.3, 18.6, "clam", 0.72, -0.85, amber],
    [4.9, 20.9, "scallop", 0.85, 0.7, ivory],
    [11.6, 20.4, "scallop", 0.7, -0.3, plum],
    [5.1, 24.1, "clam", 0.86, 1, azure],
    [11.8, 23.3, "whelk", 0.66, 0.1, apricot],
    [13.7, 24.4, "clam", 0.8, 0.1, violet],
    [5.2, 27.3, "turban", 0.62, 0.5, rose],
    [16, 27.2, "scallop", 0.9, -0.5, coral],
    [16.6, 29.4, "clam", 0.84, -0.3, sky],
    [6.1, 31, "clam", 0.92, 0.9, amber],
    [19.8, 31.6, "auger", 0.72, -0.5, honey],
    // South channel, from the skylit nest down to the turban shell.
    [18.4, 50.6, "clam", 0.9, 0.25, azure],
    [22.9, 50.5, "scallop", 0.95, -0.2, coral],
    [16.4, 53.2, "whelk", 0.7, 0.4, ivory],
    [24.8, 53.4, "clam", 0.82, -0.9, violet],
    [16.6, 55.6, "scallop", 0.8, 0.6, apricot],
    [24.7, 57, "auger", 0.7, -0.3, coral],
    [18.7, 58.3, "clam", 0.76, 0.6, sky],
    [24.7, 60.2, "scallop", 0.85, -0.6, rose],
    [20.8, 60.1, "turban", 0.56, 0.5, honey],
    [19.5, 62.6, "clam", 0.74, 0.9, amber],
    [24.6, 63, "whelk", 0.64, 2.6, plum],
    [23.5, 66.2, "clam", 0.86, -1, azure],
    [13.6, 68.2, "scallop", 0.6, 0.6, honey],
    [23.4, 68.9, "auger", 0.6, -0.4, ivory],
  ])
    setpiece(...p);

  // Smaller colonies run together along the ledges. A slow field decides
  // what a stretch is made of, so that neighbours share a character.
  const tones = [coral, rose, honey, plum, apricot];
  function ledge({ x, z, d }) {
    for (let i = 0; i < (d < 1.1 ? 4 : 2); i++) {
      const u = x + jitter(0.5),
        v = z + jitter(0.5),
        e = shore(u, v);
      if (e < 0.16 || !free(u, v, 0.12)) continue;
      const y = perch(u, v),
        room = min(clearance(u, v, 0.25), daylight(u, v) + 0.5) - y;
      const field = noise(0.37 * u + 5, 0.37 * v),
        tint = tones[floor(2.49 * (1 + noise(0.23 * u, 0.23 * v + 8)))];
      const roll = random(),
        side = clearance(u, v, 0.4) - y;
      if (roll < 0.2) {
        const w = min(range(0.26, 0.6), e + 0.1),
          h = min(room, range(0.35, 1.05));
        if (h < 0.2) continue;
        boulder(u, y - 0.12, v, w, h, w * range(0.75, 1), { tone: range(0.25, 1) });
        if (h > 0.4 && random() < 0.6) oysters(u, y + 0.7 * h, v + 0.1, 0.19, 5);
        taken.push([u, v, w * 0.7]);
      } else if (roll < 0.42 && side > 0.55) {
        const h = min(side, range(1, 2.5) * (0.8 + 0.4 * field));
        kelp(u, y - 0.05, v, max(0.5, h), 0.3 + 0.14 * h, field > 0 ? pick(greens) : pine, h > 1.2 ? 15 : 9);
      } else if (roll < 0.5 && room > 0.5) {
        fan(u, y - 0.04, v, min(room, range(0.7, 1.3)), tint);
        taken.push([u, v, 0.3]);
      } else if (roll < 0.58 && room > 0.4) {
        plates(u, y - 0.06, v, min(0.5, 0.6 * room), tint, 3);
        taken.push([u, v, 0.42]);
      } else if (roll < 0.64) {
        brain(u, y - 0.02, v, min(range(0.18, 0.44), max(0.14, room)), pick([honey, rose, coral]));
        taken.push([u, v, 0.36]);
      } else if (roll < 0.7 && room > 0.35) sponges(u, y, v, min(room, range(0.34, 0.74)), tint, 4);
      else if (roll < 0.76) anemone(u, y, v, range(0.13, 0.24), pick([mint, lime]));
      else if (roll < 0.83) oysters(u, y, v, range(0.18, 0.3), 7);
      else if (roll < 0.87) urchin(u, y, v, range(0.13, 0.22), pick([plum, slate]));
      else if (roll < 0.9) star(u, y + 0.03, v, range(0.16, 0.26), pick([coral, honey, plum]));
      else grass(u, y - 0.03, v, min(max(0.18, side), range(0.25, 0.6)), pick(greens), 9);
    }
  }
  // The toe of the bank: seagrass, cobbles and stranded shells.
  function toe(x, z) {
    for (let i = 0; i < 7; i++) {
      const u = x + jitter(0.5),
        v = z + jitter(0.5),
        e = shore(u, v);
      if (e < -0.24 || !free(u, v, -0.4) || doors.some(([a, b]) => hypot(a - u, b - v) < 1.1)) continue;
      select(u, v);
      const y = relief(u, v),
        t = random();
      if (t < 0.55)
        grass(u, y - 0.02, v, min(range(0.16, 0.44), clearance(u, v) - y + 0.14), pick(greens), 7);
      else if (t < 0.8)
        boulder(u, y - 0.03, v, range(0.06, 0.17), range(0.06, 0.18), range(0.06, 0.15), {
          far: true,
          tone: 1,
        });
      else litter(u, v, range(0.1, 0.2), pick(shellTints), y);
    }
  }
  // Out of reach: standing stacks and pale kelp fade into the distance.
  function beyond({ x, z, d, near }) {
    const u = x + jitter(0.4),
      v = z + jitter(0.4);
    if (!free(u, v, 0.3)) return;
    const y = perch(u, v),
      room = min(clearance(u, v, 0.6) - y, daylight(u, v) + 1);
    const t = random(),
      far = near > 7;
    if (t < 0.13 && room > 0.8) {
      const h = min(room, range(1, far ? 4.4 : 2.7)),
        w = range(0.5, 1.15);
      boulder(u, y - 0.3, v, w, h, w * range(0.7, 1), { far, tone: range(0, 0.7), lean: jitter(0.3) });
    } else if (t < 0.3 && room > 0.8)
      kelp(u, y - 0.1, v, min(room, range(1.6, 3.4)), 0.7, far ? pine : pick([pine, jade]), far ? 6 : 13);
    else if (t < 0.36 && !far) plates(u, y - 0.05, v, range(0.4, 0.8), pick(tones), 3);
    else if (t < 0.4 && !far) fan(u, y - 0.05, v, min(room, range(1, 1.8)), pick(tones));
    else if (t < 0.44 && !far) brain(u, y, v, range(0.3, 0.6), pick([honey, rose]));
    // Low country in front of the lens gets a carpet instead of towers.
    if (near > (clearance(x, z) < 5 ? 6 : 4)) return;
    for (let i = 0; i < 3; i++) {
      const a = x + jitter(0.5),
        b = z + jitter(0.5),
        roll = random();
      if (!free(a, b, 0.1)) continue;
      const g = perch(a, b),
        top = max(0.16, clearance(a, b, 0.2) - g);
      if (roll < 0.34) grass(a, g - 0.03, b, min(top, range(0.3, 0.75)), pick([pine, jade, lime]), 9);
      else if (roll < 0.5)
        boulder(a, g - 0.06, b, range(0.14, 0.4), min(top, range(0.16, 0.5)), range(0.14, 0.36), {
          tone: random(),
        });
      else if (roll < 0.58) brain(a, g, b, range(0.13, 0.27), pick([honey, rose, coral]));
      else if (roll < 0.66) anemone(a, g, b, range(0.14, 0.23), pick([mint, lime]));
      else if (roll < 0.74) oysters(a, g, b, range(0.18, 0.3), 6);
      else if (roll < 0.86) litter(a, b, range(0.16, 0.3), pick(shellTints), g);
      else star(a, g + 0.02, b, range(0.14, 0.24), pick([coral, honey, plum]));
    }
  }
  // Crown the knolls that can be seen over the southern shelf.
  knolls.forEach((k, i) => {
    const near = cells.find((c) => c.x === round(k.x) && c.z === round(k.z));
    if (!near || near.near > 9 || !free(k.x, k.z, 1)) return;
    const y = perch(k.x, k.z),
      room = clearance(k.x, k.z, 0.5) - y;
    if (room < 0.7) return;
    taken.push([k.x, k.z, 0.9]);
    if (i % 3 === 0) giant(k.x, y - 0.03, k.z, 0.95, jitter(0.7), mantles[i % 4]);
    else if (i % 3 === 1)
      at(k.x, y - 0.08, k.z, [jitter(0.5), -0.3, 0], min(1.3, room), () =>
        scallop(pick(shellTints), { ribs: 13 }),
      );
    else plates(k.x, y - 0.05, k.z, 0.85, pick(tones), 3);
  });
  for (const c of cells) {
    if (c.d <= 0 || c.x < -9) continue;
    if (c.d < 2.3) ledge(c);
    else beyond(c);
    if (c.d < 1.1) toe(c.x, c.z);
  }
  // ------------------------------------------------------------- the floor
  // Shell hash settles in crescents. Large pieces stay off the swim line.
  for (const [x, z] of lanes) {
    select(x, z);
    snow(x, z, 3);
    if (doors.some(([a, b]) => hypot(a - x, b - z) < 1.2)) continue;
    const n = nest(x, z),
      edge = shore(x, z) > -0.75;
    if (n.r < 2.3) continue;
    const drift = noise(0.6 * x + 2, 0.6 * z);
    const pieces = round((edge ? 3.4 : 1.2) + 2 * drift);
    for (let i = 0; i < pieces; i++) {
      const u = x + jitter(0.5),
        v = z + jitter(0.5);
      if (nest(u, v).r > 2.35) litter(u, v, range(0.06, 0.13) * (edge ? 1.35 : 1), pick(shellTints));
    }
    // Broken fragments, a few to each hollow of the ripples.
    for (let i = 0; i < 7 + 9 * max(0, drift); i++) {
      const u = x + jitter(0.5),
        v = z + jitter(0.5),
        r = range(0.012, 0.034),
        a = random() * tau;
      if (nest(u, v).r < 2.3) continue;
      const s = count(),
        c = warm(pick([0xffe9cc, 0xf7b79a, 0xf28f8a, 0xe9d0b0, 0x9b8fae]));
      for (let j = 0; j < 5; j++)
        point(u + r * cos(a + j * 1.257) * (1 + 0.4 * (j & 1)), 0.004, v + r * sin(a + j * 1.257), c, 0.7);
      const mid = point(u, 0.006 + 0.4 * r, v, c, 1.1);
      for (let j = 0; j < 5; j++) tri(s + ((j + 1) % 5), s + j, mid);
    }
    if (edge && random() < 0.16)
      star(x + jitter(0.34), 0, z + jitter(0.34), range(0.13, 0.22), pick([coral, apricot, honey]));
    if (edge && random() < 0.09) bubbles(x + jitter(0.4), 0.1, z + jitter(0.4), 6);
  }
  // The puffer lines his ridges with fragments and leaves one whole shell.
  for (const [x, z] of nests) {
    for (let i = 0; i < 24; i++) {
      const a = (i * tau) / 24 - (0.5 * sin((3 * i * tau) / 24)) / 24;
      for (const r of [1.12, 1.4, 1.68, 1.9]) {
        const u = x + (r + jitter(0.07)) * cos(a),
          v = z + (r + jitter(0.07)) * sin(a);
        if (random() < 0.3) continue;
        select(u, v);
        at(u, 0.03, v, [random() * tau, -PI / 2 + 0.1, 0], range(0.035, 0.066), () =>
          scallop(pick([ivory, ivory, apricot, ivory]), { ribs: 5, detail: 0, bands: 2 }),
        );
      }
    }
    select(x, z);
    at(x + 0.1, 0.055, z - 0.08, [0.5, 0, 1.2], 0.12, () => turban(honey));
  }
  // Schools hang over the ledges, never where the swimmer passes.
  for (const [x, z, y, n, yaw] of [
    [9.3, 8, 1.35, 13, -0.4],
    [15.9, 11.2, 1.3, 11, 2.7],
    [3.2, 12.6, 1.4, 12, 0.3],
    [11.9, 19.4, 1.3, 14, 2.9],
    [4.5, 22.6, 1.35, 13, 0.2],
    [14.6, 23.4, 1.4, 15, -2.8],
    [17.3, 28.4, 1.3, 11, 2.5],
    [5.6, 29.4, 1.35, 13, 0.4],
    [20.6, 49.6, 1.4, 16, -0.2],
    [25.4, 55.2, 1.35, 13, 2.9],
    [16.3, 57.6, 1.35, 13, 0.3],
    [18.9, 61.2, 1.3, 11, 0.6],
    [25, 61.8, 1.35, 12, 2.8],
    [23.7, 67.6, 1.3, 10, 2.6],
  ]) {
    select(x, z);
    school(x, y, z, n, yaw);
  }

  // ---------------------------------------------------------------- output
  const paint = new T.MeshBasicMaterial({ vertexColors: true });
  for (const { bed, p, c, i, leaves } of chunks.values()) {
    if (!i.length) continue;
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
    g.setIndex(i);
    g.computeVertexNormals();
    // Thin fronds scatter the light from above through either face.
    const n = g.attributes.normal;
    for (const [from, to] of leaves)
      for (let j = from; j < to; j++) {
        V.set(n.getX(j), abs(n.getY(j)) + 0.45, n.getZ(j)).normalize();
        n.setXYZ(j, V.x, V.y, V.z);
      }
    const m = new T.Mesh(g, paint);
    if (bed) m.userData.fieldMaterial = 1;
    root.add(m);
  }
}
