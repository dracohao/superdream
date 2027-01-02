// Seafloor Cavern, Room 7 — a flooded basalt pipe between two sand spits.
export const name = "Seafloor Cavern Room 7";
export const indoor = true;
export const actors = {};

export default function room7({ T, root, map, random }) {
  const { width, height, tile, solid, warps } = map;
  const { PI, sin, cos, abs, min, max, round, floor, hypot, exp } = Math;
  const { smoothstep: smooth, clamp, lerp } = T.MathUtils;
  const tau = PI * 2;
  const range = (a, b) => lerp(a, b, random());
  const jitter = (a) => range(-a, a);
  const pick = (list) => list[floor(random() * list.length)];
  const bell = (t) => exp(-t * t);
  const north = warps.find((w) => w.to === "24.30");
  const south = warps.find((w) => w.to === "24.29");

  // Mesh boundaries follow the streamer's culling cells. Only the beaches
  // need the town floor material. Surf displaces the blue vertices of kind 0.
  const patches = new Map(),
    pigments = new Map();
  let g;
  function patch(x, z, kind = 0) {
    const key = [floor((x + 0.5) / 5), floor((z + 0.5) / 5), kind].join();
    if (!patches.has(key)) patches.set(key, { p: [], c: [], i: [], kind, grid: new Map() });
    g = patches.get(key);
  }
  function ink(c) {
    if (c.isColor) return c;
    if (!pigments.has(c)) pigments.set(c, new T.Color(c));
    return pigments.get(c);
  }
  const mix = (a, b, t) => ink(a).clone().lerp(ink(b), t);
  function point(x, y, z, c, k = 1) {
    const v = ink(c);
    g.c.push(v.r * k, v.g * k, v.b * k);
    return g.p.push(x, y, z) / 3 - 1;
  }
  function quad(a, b, c, d) {
    g.i.push(a, b, c, a, c, d);
  }
  function join(a, b, n) {
    for (let j = 0; j < n; j++) {
      const k = (j + 1) % n;
      quad(a + j, b + j, b + k, a + k);
    }
  }
  function lid(a, b, n) {
    for (let j = 0; j < n; j++) g.i.push(a + j, b, a + ((j + 1) % n));
  }

  // Behaviour bytes 0x50..0x53, read through the map's two tilesets. Even
  // the scalloped shore metatiles (0x15) are open Surf cells in this room.
  const vectors = new Map([
    [0x284, [1, 0]],
    [0x28b, [-1, 0]],
    [0x283, [0, -1]],
    [0x28c, [0, 1]],
  ]);
  const open = (x, z) => x >= 0 && x < width && z >= 0 && z < height && !solid(x, z);
  const wet = (x, z) => open(x, z) && (tile(x, z) < 0x200 || vectors.has(tile(x, z)));
  const pools = [],
    beaches = [],
    flows = new Map(),
    edges = [];
  const key = (x, z) => x + z * width;
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      if (!open(x, z)) continue;
      const water = wet(x, z);
      if (water) pools.push([x, z]);
      else beaches.push([x, z]);
      const dir = vectors.get(tile(x, z));
      if (dir) flows.set(key(x, z), { x, z, dx: dir[0], dz: dir[1] });
      for (const [dx, dz] of vectors.values()) {
        const a = x + dx,
          b = z + dz;
        if (!open(a, b) || (water && !wet(a, b))) edges.push({ x, z, dx, dz, water, shore: open(a, b) });
      }
    }

  // Carry the straight run through a confluence and let the tributary
  // dissipate against its flank.
  for (const f of flows.values()) {
    const next = flows.get(key(f.x + f.dx, f.z + f.dz));
    f.next = next;
    if (next && (!next.prev || (f.dx === next.dx && f.dz === next.dz))) next.prev = f;
  }
  for (const f of flows.values()) {
    f.ax = f.prev?.dx ?? f.dx;
    f.az = f.prev?.dz ?? f.dz;
    f.bend = f.az !== f.dz;
    f.merge = f.next && f.next.prev !== f;
  }

  // Sweep a quadratic from the centre of one tile edge to the next.
  // The control point is the tile centre. Width, phase and lateral drift
  // are world-space so two halves of a turn meet without a seam.
  function stream(f, t, r = 0) {
    const { x, z, dx, dz, ax, az } = f;
    const s = 1 - t;
    let u = x + 0.5 * (dx * t * t - ax * s * s),
      v = z + 0.5 * (dz * t * t - az * s * s);
    let a = ax * s + dx * t,
      b = az * s + dz * t;
    const len = hypot(a, b);
    a /= len;
    b /= len;
    const wave = 0.046 * sin(u * 2.06 + v * 1.93) + 0.029 * cos(v * 3.7 - u * 2.8);
    r = r * (1 + 0.072 * cos(u * 3.53 - v * 2.6)) + wave;
    return [u - b * r, v + a * r];
  }
  function distance(x, z, inside) {
    let d = 2.6;
    for (let v = round(z) - 3; v <= round(z) + 3; v++)
      for (let u = round(x) - 3; u <= round(x) + 3; u++)
        if (!inside(u, v)) d = min(d, hypot(max(0, abs(x - u) - 0.5), max(0, abs(z - v) - 0.5)));
    return d;
  }
  // Eddies in the still water reveal a warm fault in the seabed. The
  // opposing cold pools line up with beds of tourmaline on the walls.
  const hot = [
    [8, 10.5, 1.36],
    [13.66, 13.7, 1.24],
    [14.42, 20.85, 1.47],
    [17.1, 4.57, 1.4],
    [20.6, 9, 1.72],
    [1.18, 16.86, 1.9],
    [10.1, 23.8, 1.4],
  ];
  const cold = [
    [2, 4, 1.5],
    [9.4, 2.4, 1.14],
    [14.4, 3.6, 1.15],
    [20.66, 6, 1.4],
    [1.5, 10.9, 1.19],
    [20.58, 14.2, 1.55],
    [2.26, 19.28, 0.83],
    [20.7, 21.9, 1.6],
    [6.8, 23.77, 1.1],
    [13.56, 23.82, 0.9],
    [4.89, 1.1, 0.91],
  ];
  function gleam(x, z, sources) {
    let v = 0;
    for (const [a, b, r] of sources) v += exp(-((x - a) ** 2 + (z - b) ** 2) / (r * r));
    return v;
  }
  function flowDistance(x, z) {
    let d = 1.36;
    for (let v = round(z) - 1; v <= round(z) + 1; v++)
      for (let u = round(x) - 1; u <= round(x) + 1; u++) {
        const f = flows.get(key(u, v));
        if (!f) continue;
        // Project onto the straight channel or its rounded elbow.
        const t = clamp(0.5 + ((x - u) * (f.ax + f.dx) + (z - v) * (f.az + f.dz)) * (f.bend ? 1 : 0.5), 0, 1);
        const [a, b] = stream(f, t);
        const stop = (!f.prev && t === 0) || (!f.next && t === 1);
        const gap = hypot(x - a, z - b);
        d = min(d, stop ? gap * 1.64 : gap);
      }
    return d;
  }
  const milk = 0xd5fffa,
    mint = 0x73f5e1,
    surf = 0x28cdd6,
    deep = 0x103568;
  const swell = (x, z) =>
    sin(3 * x + 5 * z + cos(x * 3.7)) * 0.47 + cos(z * 10.4 - x * 2.6) * 0.3 + sin(7 * x + z * 15) * 0.23;
  function sea(x, z) {
    const d = distance(x, z, wet),
      s = flowDistance(x, z),
      chop = swell(x, z);
    const shade = 0.42 + 0.22 * sin(x * 1.18 + sin(z * 0.97)) + 0.17 * cos(z * 2.28 - x * 0.73) + 0.16 * chop;
    const c = mix(0x111e4b, 0x116497, clamp(shade, 0, 1));
    c.lerp(ink(0x4a3769), gleam(x, z, hot) * 0.78);
    c.lerp(ink(0x159eab), 0.77 * bell((d - 0.48 + 0.09 * chop) * 1.46));
    c.lerp(ink(0x47e5c1), 0.56 * gleam(x, z, cold));
    c.lerp(ink(0x122653), 0.84 * bell(d * 6));
    c.lerp(ink(0x102d60), 0.72 * bell((s - 0.48 + 0.07 * chop) * 6));
    c.lerp(ink(0x1397bf), (0.89 + 0.11 * chop) * bell(s * 2.65));
    c.lerp(ink(0x4ff5d9), (0.36 + 0.16 * chop) * bell((s - 0.18) * 7.1));
    return c.multiplyScalar(1 + 0.123 * chop + 0.07 * cos(x * 13.1 - z * 9.2));
  }
  function beach(x, z) {
    const n = swell(x, z),
      d = distance(x, z, open),
      dry = distance(x, z, (a, b) => !wet(a, b));
    const lane = z < 10 ? north.x + 0.54 * sin(z - 1) : south.x + 0.13 * (23 - z) + 0.34 * sin(23 - z);
    const w = bell((x - lane + 0.12 * n) * 1.25);
    const c = mix(0xb66b57, 0xffcb80, 0.44 + 0.39 * w + 0.12 * n);
    c.lerp(ink(0x49344c), 1 - smooth(d + 0.05 * n, -0.23, 0.96));
    c.lerp(ink(0x854750), 0.63 * bell(dry * 3.7));
    c.lerp(ink(0x64ab99), gleam(x, z, cold) * 0.44);
    return c.multiplyScalar(1 + 0.09 * n + 0.12 * sin(11 * x - 17 * z) * cos(7 * x + 5 * z));
  }

  // Share displaced shoreline knots between the sand, dark wet lip and
  // lagoon. Leave the centres of both one-cell-wide spits at foot level.
  const steps = 6,
    knots = new Map();
  function knot(i, j) {
    const id = i + j * 512;
    if (knots.has(id)) return knots.get(id);
    const a = i / steps - 0.5,
      b = j / steps - 0.5;
    let x = a + 0.043 * sin(3 * a + 2 * b) + 0.018 * cos(b * 9 - 2 * a) + jitter(0.022);
    let z = b + 0.037 * cos(a * 3 - b * 3) + 0.016 * sin(7 * a + 4 * b) + jitter(0.022);
    if (!(i % steps || j % steps)) {
      const u = i / steps,
        v = j / steps;
      const nw = +wet(u - 1, v - 1),
        ne = +wet(u, v - 1),
        sw = +wet(u - 1, v),
        se = +wet(u, v);
      if ((nw + ne + sw + se) % 2) {
        x += 0.072 * (ne + se - nw - sw);
        z += 0.072 * (sw + se - nw - ne);
      }
    }
    const p = { x, z, id };
    knots.set(id, p);
    return p;
  }
  function waterY(x, z) {
    return 0.017 + 0.005 * swell(x, z) - 0.062 * (1 - smooth(distance(x, z, wet), 0.02, 0.36));
  }
  function surface(x, z, water) {
    patch(x, z, water ? 0 : 1);
    let prev = [];
    for (let j = 0; j <= steps; j++) {
      const row = [];
      for (let i = 0; i <= steps; i++) {
        const { x: u, z: v, id } = knot(steps * x + i, steps * z + j);
        if (!g.grid.has(id))
          g.grid.set(id, water ? point(u, waterY(u, v), v, sea(u, v)) : point(u, 0, v, beach(u, v)));
        row.push(g.grid.get(id));
        if (i && j) quad(prev[i - 1], row[i - 1], row[i], prev[i]);
      }
      prev = row;
    }
  }
  for (const [x, z] of pools) surface(x, z, true);
  for (const [x, z] of beaches) surface(x, z, false);

  // A dark foot below the jointed prisms, including the two isolated
  // rocks at (6,23) and (8,23). This also seals the narrow shore reveals.
  for (const { x, z, dx, dz, water, shore } of edges) {
    if (x === south.x && z === south.z && dz === 1) continue;
    patch(x, z);
    for (let j = 0; j <= steps; j++) {
      const { x: a, z: b } = knot(
        (x + 0.5 + dx * 0.5) * steps - dz * (j - steps / 2),
        (z + 0.5 + dz * 0.5) * steps + dx * (j - steps / 2),
      );
      const q = point(a, shore ? 0 : water ? waterY(a, b) : 0, b, shore ? 0xe9a66f : 0x322238);
      point(a, shore ? waterY(a, b) : -0.27, b, shore ? 0x644053 : 0x191731);
      if (j) quad(q - 2, q - 1, q + 1, q);
    }
  }
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      if (open(x, z) || (x === south.x && z > south.z)) continue;
      patch(x, z);
      const q = g.p.length / 3;
      for (const [a, b] of [
        [-1, -1],
        [-1, 1],
        [1, 1],
        [1, -1],
      ]) {
        const u = open(x + a, z) || open(x + a, z + b) ? 0.65 : 0.5;
        const v = open(x, z + b) || open(x + a, z + b) ? 0.65 : 0.5;
        point(x + a * u, -0.245, z + b * v, 0x100e23);
      }
      quad(q, q + 1, q + 2, q + 3);
    }

  // Strokes taper at both ends. The different heights separate skeins of
  // foam, refracted light and glints under the pack's 1/768 quantization.
  function stroke(n, fn) {
    let last;
    for (let i = 0; i <= n; i++) {
      const [x, y, z, r, c] = fn(i / n);
      const next = fn(min(1, (i + 0.1) / n)),
        back = fn(max(0, (i - 0.1) / n));
      const dx = next[0] - back[0],
        dz = next[2] - back[2],
        k = r / hypot(dx, dz);
      const a = point(x - k * dz, y, z + k * dx, c);
      point(x + k * dz, y, z - k * dx, c);
      if (i) quad(last, a, a + 1, last + 1);
      last = a;
    }
  }
  function fleck(x, y, z, w, d, c, q = 0) {
    const a = cos(q),
      b = sin(q);
    const j = point(x - a * w, y, z - b * w, c, 0.72);
    point(x - b * d, y, z + a * d, c);
    point(x + a * w, y, z + b * w, c, 0.88);
    point(x + b * d, y, z - a * d, c);
    quad(j, j + 1, j + 2, j + 3);
  }
  // Small rising sparks are bipyramids. Keep the light on the tip even
  // when the surrounding stone is completely in shadow.
  function mote(x, y, z, r, c, h = r * 1.28) {
    const a = point(x, y - h, z, c, 0.45);
    point(x - r, y, z, c);
    point(x, y, z - r, c, 0.87);
    point(x + r, y, z, c, 1.3);
    point(x, y, z + r, c, 1.12);
    const b = point(x, y + h, z, milk, 1.6);
    lid(a + 1, b, 4);
    for (let i = 0; i < 4; i++) g.i.push(a, a + 1 + i, a + 1 + ((i + 1) % 4));
  }

  // Thin, broken hexagonal caustics drift across the shallows. Leave
  // negative space in the middle of the pools, especially at the turns.
  for (const [x, z] of pools) {
    for (let i = 0; i < 3; i++) {
      const u = x + jitter(0.48),
        v = z + jitter(0.48),
        s = flowDistance(u, v);
      if (s < 0.51 || distance(u, v, wet) < 0.21) continue;
      patch(x, z);
      const base = sea(u, v),
        p = swell(u, v) + jitter(0.45);
      if (s > 0.65 && i === 0 && random() < 0.63) {
        const phi = range(0, tau),
          c = mix(base, surf, range(0.19, 0.47));
        for (let k = 0; k < 3; k++) {
          const b = phi + (k * tau) / 3 + jitter(0.22),
            r = range(0.21, 0.42);
          const dx = r * cos(b),
            dz = r * sin(b) * 0.78;
          stroke(4, (t) => {
            const h = 0.17 * sin(t * PI);
            return [
              u + t * dx - h * dz,
              0.027,
              v + t * dz + h * dx,
              0.003 + 0.015 * (1 - t) ** 2,
              mix(c, base, t * 0.76),
            ];
          });
        }
      }
      if (p < -0.04) continue;
      const w = range(0.045, 0.224),
        q = 0.106 * sin(v * 2 + u);
      const c = p > 0.86 ? mix(mint, milk, random()) : mix(base, 0x69cddd, range(0.13, 0.52));
      fleck(u, 0.032, v, w, range(0.012, 0.032), c, q);
      if (p > 0.6) fleck(u + 0.61 * w, 0.034, v + 0.069, w * 0.55, 0.015, c, -q);
    }
  }

  // Eroded vents glimpsed through the blue. The edges are refracted into
  // overlapping volcanic scales, with small amber shards at their centres.
  for (const [u, v, r] of hot.slice(0, 4)) {
    patch(u, v);
    const a = range(-0.56, 0.56),
      ca = cos(a),
      sa = sin(a);
    const bed = (x, z) => [u + r * (ca * x - sa * z), v + r * (sa * x + ca * z)];
    for (let i = 0; i < 34; i++) {
      const w = range(0.05, 0.25),
        s = jitter(0.69),
        b = range(-0.28, 0.28) + 0.086 * sin(9 * s);
      const [x, z] = bed(s, b);
      if (flowDistance(x, z) < 0.5) continue;
      const c = mix(0x122654, 0x435589, random());
      fleck(x, 0.025 + random() * 0.006, z, w, 0.58 * w, c, a + jitter(0.37));
    }
    for (let i = 0; i < 12; i++) {
      const x = i / 10 - 0.55,
        z = 0.071 * sin(x * 10) + 0.043 * cos(x * 31);
      const [a, b] = bed(x, z),
        [c, d] = bed(x + 0.085, 0.071 * sin(x * 10 + 0.85) + 0.043 * cos(x * 31 + 2.635));
      if (flowDistance(a, b) < 0.52) continue;
      const k = bell(x * 3.1);
      const glow = mix(0x593862, 0xf88246, k * 0.76);
      fleck(a, 0.034, b, 0.126, 0.078, glow);
      fleck(
        (a + c) * 0.5,
        0.039,
        (b + d) * 0.5,
        hypot(c - a, d - b) * 0.61,
        0.011 + 0.017 * k,
        mix(glow, 0xffcc6b, k),
        Math.atan2(d - b, c - a),
      );
      if (i % 2 === 0) {
        const px = a + jitter(0.16),
          pz = b + jitter(0.14);
        mote(px, range(0.12, 0.394), pz, range(0.012, 0.027), 0xffbc69);
        fleck(px, 0.037, pz, 0.058, 0.013, 0xf59067);
      }
    }
  }

  // The lee of a breaker is a long translucent blue slope. Its short
  // face turns under the white lip. Pull each wing upstream to make the
  // outgoing direction legible, including a one-cell jet and sharp elbows.
  function breaker(f) {
    const { x, z, dx, dz, bend } = f,
      q = Math.atan2(dz, dx);
    const big = cos(x * 2.2 + z * 2.6 + sin(z + x)) > 0.12;
    const span = bend ? 0.306 : big ? 0.406 : 0.321;
    const centre = (f.merge ? 0.52 : bend ? 0.831 : 0.706) + jitter(bend ? 0.033 : 0.148);
    const sway = jitter(0.064),
      slant = jitter(0.103),
      height = range(0.047, 0.081);
    const phase = range(0, tau),
      n = 12;
    for (let i = 0; i <= n; i++) {
      const s = (i * 2) / n - 1,
        taper = 1 - abs(s) ** 2;
      const trail = abs(s) ** (1.84 + 0.51 * cos(phase)) * (bend ? 0.324 : 0.47 + 0.11 * sin(phase));
      const fray = sin(s * 10 + phase) * 0.032 + cos(s * 19 - phase) * 0.019;
      const t = centre - trail + slant * s + fray,
        r = s * span + sway + 0.026 * sin(phase + 3 * s);
      const foam = 0.063 + 0.057 * sin(s * 5 + phase) + 0.045 * cos(s * 9 + phase);
      const top = height * taper * (0.89 + 0.16 * cos(phase + 13 * s));
      const start = g.p.length / 3;
      function section(delta, h, c) {
        const at = t + delta * (0.147 + 0.853 * taper);
        let [a, b] = stream(f, at, r);
        if (bend) {
          // The head of a curling wave has already changed course.
          a = lerp(a, x + dx * (at - 0.5) - dz * r, 0.65);
          b = lerp(b, z + dz * (at - 0.5) + dx * r, 0.65);
        }
        point(a, 0.03 + h, b, c);
      }
      section(-0.39, 0.001, 0x1599b5);
      section(-0.22, top * 0.47, 0x35d9cc);
      section(-0.088 - foam * 0.55, top * 0.8, mix(0x5adeda, mint, taper));
      section(-0.03 - foam * 0.34, top, mix(0x76ede9, milk, 0.48 + 0.51 * taper));
      section(0.031, top * 0.91 + 0.003, 0xbbfff5);
      section(0.083, top * 0.15, 0x26a6c5);
      section(0.133, 0.001, 0x18679a);
      if (i) for (let j = start; j < start + 6; j++) quad(j - 7, j, j + 1, j - 6);
    }
    // Runnels of white water cling to one side of the curl.
    for (let j = 0; j < (big ? 2 : 1); j++) {
      const side = j === 0 ? 1 : -1,
        start = jitter(0.084),
        rr = range(0.18, bend ? 0.251 : 0.31) * side;
      stroke(6, (t) => {
        const [a, b] = stream(f, start + 0.5 * t, rr * (1.14 - 0.57 * t) + sway);
        return [a, 0.049 + 0.014 * t, b, 0.003 + 0.022 * sin(PI * t), mix(0x36b6cb, milk, t)];
      });
    }
    for (let j = 0; j < (big ? 10 : 6); j++) {
      const s = jitter(0.94),
        r = s * span + sway;
      const t = centre - 0.45 * abs(s) ** 1.45 + range(-0.24, 0.138);
      const [a, b] = stream(f, t, r);
      const size = range(0.013, 0.042);
      if (j === 1 && big) mote(a, 0.126, b, size * 0.74, milk);
      else fleck(a, 0.056 + 0.048 * (1 - s * s) + jitter(0.012), b, size * 1.57, size, milk, q);
    }
  }

  for (const f of flows.values()) {
    patch(f.x, f.z);
    for (const side of [-1, 1]) {
      // Continue the long bank lines around bends. Rake the ends out
      // into isolated strands at the entry, junction and tailwater.
      const start = f.prev ? 0 : 0.047,
        end = f.next && !f.merge ? 1 : 0.933;
      for (let j = 0; j < 2; j++) {
        const offset = j === 0 ? 0.405 : 0.32;
        stroke(f.bend ? 8 : 5, (t) => {
          const k = lerp(start, end, t);
          const r = offset - (f.bend ? 0.066 * sin(PI * t) : 0);
          const [a, b] = stream(f, k, r * side);
          const w = 0.52 + 0.29 * sin(3.5 * a + 3.7 * b) + 0.17 * cos(9 * a - 6 * b);
          const fade = min(f.prev ? 1 : t * 1.6, f.next && !f.merge ? 1 : (1 - t) * 1.6);
          return [
            a,
            0.033 + j * 0.002,
            b,
            0.003 + fade * w * (j ? 0.02 : 0.04),
            j ? mix(0x1aacbd, 0x8bf2e6, w * w) : mix(deep, 0x1ba4c6, w),
          ];
        });
      }
    }
    breaker(f);
  }

  // Columnar basalt in three cooling layers. The oxide at the fracture is
  // brightest in the east. The lowest ledge catches green light off the sea.
  const summits = [];
  const basalt = [0x463658, 0x453c5d, 0x614159, 0x373554, 0x493e62, 0x574262];
  const cap = [0x945966, 0x8b6574, 0x77607d, 0xb77767, 0x5f5575];
  const talus = [0x796174, 0x553f56, 0x927076, 0x655875, 0x74556b];
  const glow = 0xff752b,
    fire = 0xffce63;
  function stone(x, y, z, w, h, d, base, top, q = 0, split = false) {
    const n = split || h > 0.3 ? 7 : 5,
      ca = cos(q),
      sa = sin(q),
      phase = range(0, tau);
    const sx = jitter(0.113),
      sz = jitter(0.102),
      dx = jitter(0.14),
      dz = jitter(0.16);
    const hotLight = split ? gleam(x, z, hot) : 0,
      aqua = split ? gleam(x, z, cold) : 0;
    const fault = range(0.36, 0.62),
      flare = hotLight > 0.35 && random() < 0.54;
    // A tilted bed of blue schist breaks through behind the tourmaline.
    // Keep the toe fixed and fold only the upper faces into the crest.
    const fold = split && z < 2.4 && x > 12.7 && x < 18.8 ? bell((x - 14.8) / 2.23) : 0;
    const slope = split ? 0.16 : 0.12;
    const ring = [];
    for (let i = 0; i < n; i++) {
      const a = phase + (tau * i) / n + jitter(0.13),
        r = range(0.84, 1.14);
      const u = r * cos(a),
        v = r * sin(a);
      ring.push([
        u * w * ca - v * d * sa,
        v * d * ca + u * w * sa,
        dx * u + dz * v + jitter(0.036),
        range(0.74, 1.16),
      ]);
    }
    const wetRock = mix(base, 0x156883, 0.5 + 0.35 * aqua);
    const seam = flare ? mix(0x96313f, glow, 0.86) : mix(0x241934, 0x194361, aqua * 0.8);
    const layers = split
      ? [
          [0, 1.06, 0x16132f, 0.48],
          [0.16, 1.02, wetRock, 0.76],
          [fault - 0.032, 0.922, base, 0.94],
          [fault, 0.864, seam, flare ? 1.24 : 0.6],
          [fault + 0.026, 0.933, base, 0.66],
          [0.86, 0.88, base, 1.04],
          [0.966, 0.8, top, 1.1],
          [1, 0.66, top, 0.86],
        ]
      : [
          [0, 1, base, 0.46],
          [0.62, 0.91, base, 0.92],
          [0.93, 0.67, top, 1.04],
        ];
    const start = g.p.length / 3;
    for (let j = 0; j < layers.length; j++) {
      const [t, r, c, k] = layers[j],
        b = g.p.length / 3;
      for (const [u, v, tilt, br] of ring) {
        const a = x + r * u + w * sx * t,
          b = z + r * v + d * sz * t;
        const val = ink(c)
          .clone()
          .multiplyScalar(k * br);
        if (split) {
          const face = 0.66 + 0.28 * sin(6 * u + 3 * v + t);
          val.add(
            ink(0xff5019)
              .clone()
              .multiplyScalar(0.44 * hotLight * face * (1 - t)),
          );
          val.add(
            ink(0x24ffc2)
              .clone()
              .multiplyScalar(0.31 * aqua * face * (1.12 - t)),
          );
        }
        if (fold) {
          const rake = fold * t * t;
          const vein = j === 3 ? 1 : 0;
          const polish = 0.51 + 0.43 * cos(4 * u - 2 * v + x);
          val.lerp(ink(0x254064), fold * 0.59);
          val.lerp(ink(0x63c2bd), fold * polish * (vein * 0.87 + (j === 6 ? 0.39 : 0)));
          const notch = j === 3 ? 0.16 * fold : 0;
          point(
            a - 0.36 * rake - notch * u,
            y + h * t * (1 + tilt) + rake * (0.79 - 0.46 * u),
            b - notch * v,
            val,
          );
        } else point(a, y + h * t * (1 + tilt), b, val);
      }
      if (j) join(b - n, b, n);
    }
    const a = g.p.length / 3 - n;
    lid(
      a,
      point(
        x + sx * w - 0.36 * fold,
        y + h * (1 + slope * 0.41) + 0.79 * fold,
        z + sz * d,
        fold ? mix(top, 0x36557a, fold) : top,
        0.95,
      ),
      n,
    );
    if (!split) return;
    summits.push({ x, z, w: min(w, d), q, cap: g.p.slice(a * 3) });
    // Break the longest flat facets with tapering vertical flutes.
    for (let i = 0; i < n; i++) {
      if (random() > 0.41) continue;
      const k = (i + 1) % n;
      const p = start + 4 * n + i,
        l = start + 4 * n + k;
      const t = range(0.16, 0.73),
        v = range(0.51, 0.97);
      const cut = (t, s, c) => {
        const f = (j) =>
          lerp(
            lerp(g.p[p * 3 + j], g.p[l * 3 + j], t),
            lerp(g.p[(p + n) * 3 + j], g.p[(l + n) * 3 + j], t),
            s,
          );
        point(x + (f(0) - x) * 1.014, f(1), z + (f(2) - z) * 1.014, c);
      };
      const b = g.p.length / 3;
      cut(t, 0.03, seam);
      cut(t - 0.057, v, base);
      cut(t + 0.047, v, top);
      g.i.push(b, b + 1, b + 2);
    }
  }

  // Each polyline is the foot of one shelf. Depth builds away from the
  // actual collision edge. Front shelves drop to keep the camera's sightline
  // over the southernmost row, the two beaches and the mouth of the stair.
  function ridge(line, radius, rise, outer = false) {
    let phase = range(0, tau);
    for (let i = 1; i < line.length; i++) {
      const [x, z] = line[i - 1],
        [u, v] = line[i],
        len = hypot(u - x, v - z);
      const count = max(1, round(len / (radius * 1.46)));
      for (let j = 0; j < count + (i === line.length - 1 ? 1 : 0); j++) {
        const t = (j + (j && j !== count ? jitter(0.21) : 0)) / count;
        const a = lerp(x, u, t) + jitter(radius * 0.106),
          b = lerp(z, v, t) + jitter(radius * 0.119);
        const r = radius * range(0.88, 1.21),
          d = radius * range(0.92, 1.14);
        phase += range(0.39, 1.23);
        const high = rise * (0.82 + 0.17 * cos(phase) + 0.11 * cos(phase * 2.7) + jitter(0.15));
        const front = b > 23.45;
        const h = front ? min(high, 0.28 + max(0, b - 23.8) * 0.84) : high;
        const crown = outer ? mix(pick(cap), 0x221c3a, 0.79) : pick(cap);
        patch(a, b);
        stone(a, -0.26, b, r, h + 0.26, d, outer ? 0x28223d : pick(basalt), crown, jitter(0.54), h > 0.55);
      }
    }
  }
  // Deep joints and the three high fans behind the northern vault.
  ridge(
    [
      [0.02, 24],
      [-0.45, 18],
      [0.02, 12],
      [-0.57, 6],
      [-0.18, 0],
      [2.19, -0.45],
      [3.5, -0.47],
    ],
    0.85,
    3.09,
    true,
  );
  ridge(
    [
      [6.64, -0.44],
      [10.1, -0.35],
      [13, 0.56],
      [16, -0.23],
      [21.1, 0.36],
      [22.3, 4.4],
      [22.4, 9.7],
      [22.8, 13.1],
      [22.3, 18.1],
      [22.44, 24.32],
    ],
    0.97,
    3.4,
    true,
  );
  ridge(
    [
      [11.99, 1.05],
      [14.6, 1.66],
      [16.2, 1.23],
      [19.7, 1.98],
      [21.02, 1.57],
    ],
    0.86,
    2.94,
  );
  ridge(
    [
      [0.98, 18.9],
      [0.88, 14.2],
      [1.01, 9.39],
      [0.88, 6.81],
      [1.02, 1.22],
      [3.73, 1.02],
    ],
    0.584,
    1.58,
  );
  ridge(
    [
      [6.23, 0.99],
      [9.61, 0.94],
      [11.96, 1.13],
      [12.07, 2.83],
      [15.2, 3],
      [18.16, 2.91],
      [21.07, 2.99],
    ],
    0.599,
    1.78,
  );
  ridge(
    [
      [21.196, 3.68],
      [21.236, 9.72],
      [21.116, 15.74],
      [21.266, 22.95],
    ],
    0.68,
    1.96,
  );
  ridge(
    [
      [1.15, 19.16],
      [1.02, 22.97],
    ],
    0.61,
    1.41,
  );
  ridge(
    [
      [1.95, 19.13],
      [1.92, 21.23],
    ],
    0.55,
    1.04,
  );
  ridge(
    [
      [0.7, 24.56],
      [1.87, 24.5],
    ],
    0.69,
    0.79,
    true,
  );
  ridge(
    [
      [4.31, 24.59],
      [9.75, 24.51],
      [14.08, 24.48],
      [20.53, 24.62],
      [22.42, 24.41],
    ],
    0.71,
    0.89,
    true,
  );
  ridge(
    [
      [4.16, 23.92],
      [7.3, 23.91],
      [11.29, 23.88],
      [16.82, 23.88],
      [21.76, 23.92],
    ],
    0.49,
    0.34,
  );
  for (const x of [6, 8]) {
    patch(x, 23);
    stone(x, -0.08, 23, 0.483, x === 6 ? 0.562 : 0.64, 0.447, 0x533956, 0xa05e58, -0.27, true);
    stone(x - 0.23, -0.05, 22.84, 0.195, 0.27, 0.217, 0x645371, 0xc18767);
  }

  // Breakers bouncing off the wall and a continuous low basalt toe. Run
  // the returning wavelets along the shore too, leaving clear launch sites.
  for (const { x, z, dx, dz, water, shore } of edges) {
    if (!water) continue;
    patch(x, z);
    const a = x + dx * 0.5,
      b = z + dz * 0.5;
    const wave = (t, off) => [a - dz * t - dx * off, b + dx * t - dz * off];
    if (!shore) {
      const u = a + dx * 0.287 - dz * jitter(0.18),
        v = b + dz * 0.257 + dx * jitter(0.19);
      const h = dz === 1 ? range(0.19, 0.31) : range(0.32, 0.9);
      stone(
        u,
        -0.118,
        v,
        0.414,
        h + 0.118,
        range(0.56, z === 23 ? 0.652 : 0.85),
        pick(basalt),
        pick(talus),
        Math.atan2(dz, dx),
        h > 0.5,
      );
      for (let j = 0; j < 4; j++) {
        const [xx, zz] = wave(jitter(0.5), range(-0.09, 0.093));
        const r = range(0.068, 0.194);
        stone(
          xx,
          -0.072,
          zz,
          r,
          r * 1.35,
          r * 0.843,
          0x20405c,
          pick([0x387581, 0x505a79, 0x926b7b]),
          jitter(1),
        );
      }
    }
    const k = range(0, tau);
    for (let j = 0; j < 2; j++) {
      const s = range(-0.58, -0.12),
        l = range(0.28, 0.76);
      const d = shore ? 0.092 : 0.27;
      const [u, v] = wave(s, d);
      const shade = sea(u, v);
      stroke(7, (t) => {
        const f = sin(PI * t),
          r = d + j * 0.152 + 0.048 * sin(k + 6 * t) + 0.023 * cos(15 * t + k);
        const [u, v] = wave(s + l * t, r);
        return [
          u,
          0.032 + 0.011 * f,
          v,
          0.004 + f * (0.017 + 0.008 * sin(14 * t + k)),
          mix(shade, j ? mint : milk, f * (j ? 0.42 : 0.86)),
        ];
      });
    }
    for (let j = 0; j < 7; j++) {
      const [u, v] = wave(jitter(0.49), range(0.08, shore ? 0.26 : 0.45));
      fleck(u, 0.04, v, range(0.014, 0.053), 0.017, pick([mint, milk, surf]), jitter(1));
    }
  }

  // A north-facing warp buried in the far wall. The mouth stays north
  // of the warp cell, including the overhanging lip of the broken arch.
  {
    const { x, z } = north;
    patch(x, z);
    const n = 14,
      start = g.p.length / 3;
    const vault = [
      [-0.51, 1.46, 2.95, 0x58354d],
      [-0.39, 1.23, 2.71, 0x955367],
      [-0.46, 0.926, 2.33, 0xb97c67],
      [-0.57, 0.799, 2.23, 0x68374b],
      [-0.79, 0.85, 2.23, 0x3c263e],
      [-1.21, 0.81, 2.07, 0x261732],
      [-1.28, 0.714, 1.94, 0x8a393f],
      [-1.59, 0.726, 1.9, 0x391d37],
      [-2.97, 0.58, 1.56, 0x140f27],
    ];
    for (let i = 0; i <= n; i++) {
      const a = (PI * i) / n,
        r = 1 + jitter(0.063);
      const b = g.p.length / 3;
      for (const [v, w, h, c] of vault) {
        const px = x + cos(a) * w * r,
          py = -0.2 + sin(a) ** 0.71 * h * r;
        point(px, py, z + v + jitter(0.044), c, range(0.78, 1.11));
      }
      if (i)
        for (let j = b; j < b + vault.length - 1; j++) quad(j - vault.length, j, j + 1, j + 1 - vault.length);
    }
    const count = vault.length;
    const end = point(x, 0.48, z - 3.12, 0x38192e);
    for (let i = 1; i <= n; i++) g.i.push(end, start + i * count - 1, start + (i + 1) * count - 1);
    for (let j = 0; j <= 9; j++) {
      const v = j / 9;
      const b = g.p.length / 3;
      for (const u of [-1, -0.58, 0, 0.58, 1]) {
        const light = (1 - abs(u)) ** 1.3 * 0.64 * bell((v - 0.119) * 5.7);
        point(x + u * (1 - v * 0.29), 0.006 - 0.17 * v, z - 0.34 - 2.7 * v, mix(0x110f25, 0xfa813c, light));
      }
      if (j) for (let i = b; i < b + 4; i++) quad(i - 5, i - 4, i + 1, i);
    }
    // Thin, worn ledges vanish into the tunnel above the reflected light.
    for (let j = 0; j < 4; j++) {
      const v = 0.51 + j * 0.247;
      stroke(7, (t) => {
        const k = t * 2 - 1;
        return [
          x + k * (0.63 - j * 0.05),
          0.011 - 0.063 * (v - 0.34),
          z - v - 0.066 * (1 - k * k),
          0.014 + 0.054 * (1 - k * k),
          mix(0x4b2733, 0xfd9845, (1 - abs(k)) * (1 - j * 0.28)),
        ];
      });
    }
    for (const side of [-1, 1]) {
      stone(x + side * 1.27, -0.18, z - 0.52, 0.51, 2.59, 0.55, 0x492e45, 0xb67360, jitter(0.34), true);
      stone(x + side * 1.04, -0.11, z - 0.09, 0.43, 1.37, 0.47, 0x593545, 0xa85b53, side * 0.24, true);
      stone(x + side * 0.84, -0.08, z + 0.258, 0.292, 0.442, 0.29, 0x583449, 0xf39b59);
      for (let j = 0; j < 14; j++) {
        const u = x + side * range(0.14, 0.78),
          v = z - range(0.35, 1.62);
        mote(u, range(0.086, 1.47), v, range(0.008, 0.025), fire);
      }
    }
    for (let i = 0; i < 5; i++) {
      const u = x + (i - 2) * 0.416;
      stone(
        u,
        1.976 - 0.186 * abs(i - 2),
        z - 0.816,
        0.347,
        0.93 + jitter(0.22),
        0.506,
        0x483042,
        pick(cap),
        jitter(0.31),
        true,
      );
    }
  }

  // The south arrow leads over a cut in the sill. No rail, pillar or
  // descending step touches the adjacent walkable cells at (2,23), (4,23).
  {
    const { x, z } = south;
    patch(x, z);
    stone(x - 1.04, -0.21, z - 1.04, 0.568, 0.926, 0.563, 0x604058, 0xbb8069, 0.5, true);
    for (const side of [-1, 1]) {
      stone(x + side * 0.997, -0.28, z + 1.02, 0.486, 0.798, 0.55, 0x4d334e, 0x9e5960, -0.17, true);
      stone(x + side * 0.846, -0.46, z + 1.52, 0.337, 0.89, 0.488, 0x312541, 0x82545c, 0.32, true);
    }
    for (let i = 0; i < 8; i++) {
      const y = i === 0 ? 0.009 : 0.014 - 0.112 * i,
        v = z + 0.25 + i * 0.237;
      const b = g.p.length / 3;
      const c = mix(0xb76c53, 0x1b1435, smooth(i, 0, 6));
      for (let j = 0; j <= 6; j++) {
        const u = j / 3 - 1,
          p = x + u * 0.653,
          edge = 1 - 0.73 * u * u,
          lip = v + 0.24 + 0.071 * (1 - abs(u)) + 0.019 * sin(j * 3 + i);
        point(p, y, i ? v - 0.024 : v + 0.073 * u * u, i ? c : 0xd8955d, i ? 0.48 * edge : 1 - 0.35 * u * u);
        point(p, y + 0.007, lip - 0.042, c, 1.36 * edge);
        point(p, y, lip, mix(c, fire, exp(-0.32 * i)), edge);
        point(p, y - 0.16, lip + 0.015, c, 0.26 * edge);
        if (j) for (let k = b + 4 * j; k < b + 4 * j + 3; k++) quad(k - 4, k - 3, k + 1, k);
      }
    }
  }

  // Worn bars in the sand lead into the two throats. The shallows are
  // packed with smooth, buff shell fragments and wet chips of basalt.
  for (const { x, z } of warps) {
    patch(x, z);
    const s = z === north.z ? -1 : 1;
    for (let i = 0; i < 3; i++) {
      stroke(7, (t) => {
        const k = t * 2 - 1;
        return [
          x + k * (0.38 + 0.053 * i),
          0.014,
          z + s * (0.171 - 0.27 * i - 0.095 * abs(k)),
          0.01 + 0.035 * (1 - k * k),
          mix(0xffda81, 0xd88851, k * k),
        ];
      });
    }
  }
  for (const [x, z] of beaches) {
    patch(x, z);
    for (let i = 0; i < 29; i++) {
      const a = x + jitter(0.475),
        b = z + jitter(0.475);
      if (warps.some((w) => abs(a - w.x) < 0.48 && abs(b - w.z) < 0.5)) continue;
      const d = distance(a, b, open),
        coast = distance(a, b, (u, v) => !wet(u, v));
      const edge = min(d, coast),
        c = beach(a, b);
      if (edge > 0.253 || random() < 0.54) {
        const s = range(0.023, 0.119);
        const pigment = mix(c, random() < 0.47 ? 0x853847 : 0xffea9b, range(0.18, 0.66));
        fleck(a, 0.006, b, s, range(0.012, 0.032), pigment, jitter(0.37));
        if (i % 4 === 0) fleck(a + s, 0.007, b + 0.043, s * 0.59, 0.012, pigment);
      } else {
        const r = range(0.019, 0.077) + 0.106 * bell(d * 7.4);
        const tint = pick([0xeeae6b, 0xf9c884, 0xbc7657, 0x91616a, 0xa85f52]);
        stone(a, -0.022, b, r, 0.029 + 0.32 * r, r * 0.736, 0x7e484d, tint, jitter(0.72));
      }
    }
  }

  // Calcite teeth hang from the broken ceiling. Their younger, clearer
  // tips repeat in the tiny crystals suspended over the warm springs.
  const aqua = [0x19335b, 0x087e9b, 0x25eccd, 0xe0fff1];
  const ice = [0x232651, 0x3754ae, 0x4ac5ff, 0xe2ffff];
  const amber = [0x691d3c, 0xd44122, 0xff9727, 0xfff69c];
  function shard(x, y, z, dx, h, dz, r, palette, free = false) {
    const n = 5,
      phase = range(0, tau);
    const [base, low, light, tip] = palette;
    function corner(i, t, w, c, k) {
      const a = phase + (i * tau) / n;
      return point(x + t * dx + r * w * cos(a), y + h * t, z + t * dz + r * w * sin(a), c, k);
    }
    for (let i = 0; i < n; i++) {
      const a = h > 0 ? i : i + 1,
        b = h > 0 ? i + 1 : i;
      const k = [0.51, 1.22, 0.73, 1.34, 0.96][i];
      const start = g.p.length / 3;
      corner(a, free ? 0.32 : 0, free ? 1 : 0.69, free ? light : base, k * 0.84);
      corner(b, free ? 0.32 : 0, free ? 1 : 0.69, free ? light : low, k * 0.88);
      corner(a, 0.74, 0.84, light, k * 1.18);
      corner(b, 0.74, 0.84, i % 2 ? light : tip, k);
      corner(a, 1, 0, tip, 1.59);
      quad(start, start + 2, start + 3, start + 1);
      g.i.push(start + 2, start + 4, start + 3);
      if (free) g.i.push(start, start + 1, corner(a, 0, 0, low, 0.88));
    }
  }
  function star(x, y, z, s, c) {
    for (const [a, b] of [
      [1, 0],
      [0, 1],
    ]) {
      const k = point(x - s * a, y - s * b * 0.67, z + s * b * 0.74, c, 0.71);
      point(x - 0.187 * s * b, y + 0.135 * s * a, z - 0.135 * s * a, milk, 1.85);
      point(x + s * a, y + s * b * 0.67, z - s * b * 0.74, c, 0.71);
      point(x + 0.187 * s * b, y - 0.135 * s * a, z + 0.135 * s * a, milk, 1.85);
      quad(k, k + 3, k + 2, k + 1);
    }
  }
  function vein(x, y, z, r, scheme, hang = false) {
    patch(x, z);
    const count = r > 0.64 ? 11 : 7,
      s = hang ? -1 : 1;
    // Spread along the rock face, leaving the narrow Surf lanes open.
    const side = x < 1.7 || x > 20.38;
    const reachX = side ? 0.48 : 1,
      reachZ = side ? 1 : 0.46;
    const a = range(0, tau);
    for (let i = 0; i < count; i++) {
      const t = i / count,
        q = a + i * 2.4;
      const offset = r * t * 0.42,
        w = r * range(0.099, 0.194) * (1 - 0.54 * t);
      const length = r * (1 - 0.72 * t) * range(0.69, 1.12),
        lean = r * (0.1 + 0.29 * t);
      const u = x + reachX * offset * cos(q),
        v = z + reachZ * offset * sin(q);
      const dx = reachX * lean * cos(q),
        dz = reachZ * lean * sin(q);
      const tint = i % 4 === 1 && scheme === aqua ? ice : scheme;
      shard(u, y, v, dx, s * length, dz, w, tint);
      if (i === 0 || i === 4) star(u + dx, y + s * length, v + dz, 0.072 + 0.044 * r, tint[2]);
    }
    for (let i = 0; i < 10; i++) {
      const u = x + jitter(0.52 * r) * reachX,
        v = z + jitter(0.44 * r) * reachZ;
      const h = y + s * range(0.25, 1.4) * r;
      mote(u, h, v, range(0.008, 0.027), scheme[2]);
    }
  }
  // Triangular groups set at different levels, so their silhouettes
  // read both against the recesses and in front of the sunlit caps.
  for (const [x, y, z, r, scheme, hang] of [
    [1.08, 0.34, 3.21, 1.02, aqua],
    [1.1, 1.29, 2.74, 0.93, ice],
    [3.98, 0.32, 1.38, 0.74, amber],
    [5.97, 0.28, 1.35, 0.559, amber],
    [5.27, 2.32, 0.45, 0.579, aqua, true],
    [4.58, 2.24, 0.475, 0.33, ice, true],
    [8.97, 1.13, 1.014, 1.12, aqua],
    [9.56, 0.16, 1.3, 0.683, aqua],
    [12.07, 0.31, 2.64, 0.67, ice],
    [13.7, 0.93, 3.188, 1.28, aqua],
    [14.39, 0.42, 3.38, 0.67, aqua],
    [14.5, 1.37, 3.08, 0.92, ice],
    [16.81, 0.49, 3.395, 0.75, amber],
    [17.19, 1.06, 3.23, 0.51, amber],
    [20.92, 0.38, 5.49, 1.11, aqua],
    [20.64, 0.19, 6.24, 0.49, ice],
    [20.85, 0.49, 9.14, 1.29, amber],
    [20.67, 0.18, 9.68, 0.55, amber],
    [1.14, 0.32, 10.16, 1.17, aqua],
    [1.34, 0.21, 11.24, 0.66, ice],
    [0.92, 1.21, 10.85, 1.39, ice],
    [1.23, 0.29, 16.81, 1.17, amber],
    [1.14, 0.22, 17.44, 0.74, amber],
    [21.02, 0.45, 14.24, 1.26, aqua],
    [20.55, 0.12, 14.92, 0.614, aqua],
    [21.04, 1.33, 13.66, 1.26, ice],
    [20.91, 0.24, 21.4, 1.16, ice],
    [20.67, 0.263, 22.13, 0.76, aqua],
    [1.54, 0.51, 18.95, 1.14, ice],
    [2.117, 0.367, 19.31, 0.74, aqua],
    [1.98, 0.13, 22.18, 0.61, amber],
    [2.12, 0.31, 23.89, 0.405, amber],
    [3.91, 0.23, 23.9, 0.365, amber],
    [6.35, 0.33, 23.52, 0.458, aqua],
    [8.17, 0.46, 23.12, 0.461, ice],
    [10.31, 0.19, 23.91, 0.37, amber],
    [13.24, 0.19, 23.78, 0.398, aqua],
    [13.74, 0.16, 23.84, 0.27, aqua],
  ])
    vein(x, y, z, r, scheme, hang);

  // The submerged geodes in the gaps between runs. These are bright
  // slivers in the water film, always below the rider and the bow wake.
  for (const [x, z, r] of [
    [3, 5.02, 0.78],
    [10.8, 4.74, 1.13],
    [6.22, 11.18, 0.59],
    [14.36, 9, 0.55],
    [6.72, 16.68, 0.78],
    [11.78, 16.62, 0.87],
    [18.68, 20.85, 1.09],
    [10.51, 22.16, 0.78],
    [19.84, 12.11, 0.77],
    [6.26, 20.09, 0.611],
  ]) {
    patch(x, z);
    for (let j = 0; j < 17; j++) {
      const a = j * 2.399 + z,
        size = r * range(0.29, 0.87);
      const u = x + cos(a) * size,
        v = z + sin(a) * size * 0.61;
      if (flowDistance(u, v) < 0.49 || distance(u, v, wet) < 0.26) continue;
      const q = Math.atan2(v - z, u - x),
        w = range(0.047, 0.123) * r;
      const c = mix(0x143069, 0x1ac5bb, random() * 0.63);
      const k = point(lerp(x, u, 0.156), 0.025, lerp(z, v, 0.156), deep);
      const px = lerp(x, u, 0.62),
        pz = lerp(z, v, 0.62);
      point(px - w * sin(q), 0.029, pz + w * cos(q), c, 0.61);
      point(u, 0.032, v, mix(c, 0x48b6bc, 0.29));
      point(px + w * sin(q), 0.029, pz - w * cos(q), c);
      point(px + 0.034 * sin(a * 7), 0.034, pz, c, 1.03);
      for (let j = 0; j < 4; j++) g.i.push(k + j, k + ((j + 1) % 4), k + 4);
    }
    for (let i = 0; i < 8; i++) {
      const u = x + jitter(r * 0.49),
        v = z + jitter(r * 0.31);
      const d = range(0.012, 0.043);
      const h = range(0.058, 0.32);
      shard(u, h, v, 0.65 * d, d * 3.36, 0.53 * d, d, i % 3 ? aqua : ice, true);
      fleck(u, 0.041, v, d * 1.38, 0.015, surf);
      if (!i) star(u, h + d * 3.39, v, 0.076, mint);
    }
  }

  // A second, slower layer of spindrift. Tangles of fine foam peel off
  // the outer banks and curl back into the quiet water between the runs.
  for (const f of flows.values()) {
    const { x, z, dx, dz } = f;
    patch(x, z);
    const turn = f.ax * dz - f.az * dx;
    const side = turn ? -turn : sin(x * 2.42 + z * 3.12) > 0 ? 1 : -1;
    const phase = range(0, tau),
      ripple = range(0.028, 0.086);
    for (let j = 0; j < 2; j++) {
      const s = j ? -side : side,
        t0 = range(0.02, 0.37),
        length = range(0.45, 0.97) - t0;
      const radius = j ? 0.375 : 0.433;
      stroke(7, (t) => {
        const k = sin(PI * t);
        const r = radius + ripple * sin(t * 5 + phase) * (j ? 0.66 : 1);
        const [a, b] = stream(f, t0 + length * t, s * r * (s === turn ? 0.58 : 1));
        return [a, 0.041 + 0.009 * k, b, 0.003 + 0.014 * k, mix(0x199fb9, j ? mint : milk, k * k * 0.84)];
      });
    }
    // Fragment a lip in places, leaving the dark trough in front intact.
    const s = range(0.11, 0.29) * side,
      st = range(0.23, 0.44);
    const [x0, z0] = stream(f, st, s);
    for (let i = 0; i < 6; i++) {
      const t = i * 0.2,
        r = range(0.011, 0.033) * (1 - 0.36 * t);
      const [a, b] = stream(f, st - 0.273 * t, s + side * 0.09 * t + jitter(0.062));
      fleck(
        a,
        0.051 + 0.026 * (1 - t),
        b,
        r * 1.73,
        r,
        pick([mint, milk, 0x9bf6e6]),
        Math.atan2(dz, dx) + jitter(0.33),
      );
    }
    if (random() < 0.51) mote(x0, 0.126, z0, 0.017, milk);
    if (!f.bend && !f.merge && random() < 0.38) {
      const [cx, cz] = stream(f, 0.57, 0.526 * side);
      if (distance(cx, cz, wet) < 0.32 || flowDistance(cx, cz) < 0.389) continue;
      const r = range(0.091, 0.173);
      stroke(11, (t) => {
        const a = t * 5.37,
          u = sin(a) * r * (1 - t * 0.78),
          v = cos(a) * r * (1 - t * 0.78) * side;
        return [
          cx + dx * u - dz * v,
          0.044,
          cz + dz * u + dx * v,
          0.003 + 0.018 * sin(PI * t),
          mix(0x23abc8, mint, t),
        ];
      });
    }
  }
  // Preserve the four landing pools, above all the small still eye at
  // (16,15), with ripples on the surface instead of another whitecap.
  const landings = new Set();
  for (const f of flows.values()) {
    if (f.next) continue;
    const x = f.x + f.dx,
      z = f.z + f.dz;
    if (!wet(x, z) || landings.has(key(x, z))) continue;
    landings.add(key(x, z));
    patch(x, z);
    for (let j = 0; j < 5; j++) {
      const angle = j * 2.32,
        rad = 0.141 + 0.062 * j;
      stroke(9, (t) => {
        const a = angle + t * 2.82,
          w = sin(PI * t);
        return [
          x + rad * cos(a),
          0.038,
          z + rad * 0.84 * sin(a),
          0.003 + 0.013 * w,
          mix(0x13779c, mint, w * 0.68),
        ];
      });
    }
    for (let j = 0; j < 9; j++) {
      const a = tau * random(),
        r = range(0.164, 0.44);
      fleck(x + r * cos(a), 0.043, z + r * 0.84 * sin(a), range(0.017, 0.048), 0.015, mint);
    }
  }

  // Slim, fluted chimneys grow in the cracks between the broad prisms.
  // Pitch their crests out of phase so there is no level line at the rim.
  function chimney(x, z, h, r, lean) {
    patch(x, z);
    const phase = range(0, tau),
      dx = jitter(0.48) * r,
      dz = jitter(0.48) * r;
    const hue = pick(basalt),
      rim = pick(cap),
      n = 6;
    for (const [t, k, color] of [
      [0, 1.12, 0x26203e],
      [0.53, 0.86, hue],
      [0.61, 0.69, 0x332640],
      [0.64, 0.75, hue],
      [0.9, 0.34, rim],
      [1, 0.105, rim],
    ]) {
      const a = g.p.length / 3;
      for (let j = 0; j < n; j++) {
        const q = phase + (tau * j) / n,
          w = k * r * (1 + 0.13 * cos(q * 3 + 2));
        const edge = lean && t >= 0.61 ? mix(color, 0x70b9c8, (0.36 + 0.32 * cos(q)) * t) : color;
        point(
          x + t * (dx + lean) + w * cos(q),
          -0.2 + h * t,
          z + t * dz + w * sin(q),
          edge,
          0.82 + 0.27 * sin(q * 2),
        );
      }
      if (t) join(a - n, a, n);
    }
    lid(g.p.length / 3 - n, point(x + dx + lean, h - 0.177, z + dz, rim), n);
  }
  for (const [x, z, h, fan] of [
    [0.19, 5.33, 3.8],
    [0.07, 12.9, 3.6],
    [0.4, 18.2, 3.89],
    [0.63, 22.74, 3.2],
    [2.89, 0.05, 3.56],
    [7.41, -0.078, 4.08],
    [11.5, 0.14, 3.21],
    [15.68, 1.6, 5.72, true],
    [19.76, 1.57, 4.21],
    [21.92, 6.83, 3.9],
    [22.1, 11.95, 3.78],
    [21.89, 17.43, 3.94],
    [22.04, 21.37, 3.7],
  ]) {
    for (let i = 0; i < 4; i++) {
      const a = i * 2.4 + x;
      const rise = fan ? [h, 4.98, 4.36, 3.82][i] : h * (1 - i * 0.124);
      chimney(
        x + 0.191 * i * cos(a),
        z + 0.183 * i * sin(a),
        rise,
        range(0.212, 0.389) * (fan ? 1.28 : 1),
        fan ? [0.39, -0.42, 0.67, -0.22][i] : 0,
      );
    }
  }
  // Barycentric placement embeds each chip in the tilted cap triangle.
  for (const { x, z, w, q, cap } of summits) {
    if (random() < 0.52) continue;
    patch(x, z);
    const hue = pick(talus),
      size = range(0.128, 0.348) * w,
      count = 2 + floor(random() * 4);
    const centre = cap.length - 3,
      a = 3 * floor((random() * centre) / 3),
      b = (a + 3) % centre;
    const edge = range(0.13, 0.74);
    for (let j = 0; j < count; j++) {
      const r = size / (1 + j * 0.48),
        t = j * 2.4 + q,
        u = j === 0 ? 0.39 : range(0.17, 0.89);
      const h = clamp(edge + 0.43 * cos(t), 0, 1);
      const p = (k) => lerp(cap[centre + k], lerp(cap[a + k], cap[b + k], h), u);
      stone(
        p(0),
        p(1) - 0.53 * r,
        p(2),
        r,
        r * range(0.96, 1.55),
        r * range(0.55, 0.94),
        pick(basalt),
        hue,
        t,
      );
    }
  }

  // Ribbon weed grows from damp joints in the rock. A raised midrib
  // and curled tips catch the warm key light above the blue waterline.
  function fronds(x, y, z, size) {
    patch(x, z);
    const n = size > 0.47 ? 11 : 7;
    const side = x < 1.8 || x > 20.4 || x === 2.26;
    for (let i = 0; i < n; i++) {
      const a = i * 2.4 + x,
        dx = cos(a),
        dz = sin(a),
        len = size * range(0.55, 1.17);
      const w = len * range(0.079, 0.149),
        bow = range(0.07, 0.54),
        phase = range(0, tau);
      const tip = pick([0x9ccc53, 0x50da98, 0x5bbd76, 0xffcc5e]);
      for (let j = 0; j <= 5; j++) {
        const t = j / 5,
          b = g.p.length / 3;
        const k = len * (0.11 + t * (0.19 + bow)),
          v = 0.108 * len * t * sin(6 * t + phase);
        const u = x + (k * dx - v * dz) * (side ? 0.29 : 1),
          p = z + (k * dz + v * dx) * (side ? 1 : 0.284);
        const h = y + len * (t - bow * t ** 3),
          r = 0.004 + w * sin(t * PI) ** 0.68;
        const c = mix(0x0d464b, tip, t * t),
          lean = 0.6 * cos(t * 4 + phase);
        point(u - dz * r, h + r * lean, p + dx * r, c, 0.63);
        point(u, h + 0.48 * r, p, c, 1.13);
        point(u + dz * r, h - r * lean, p - dx * r, c, 0.91);
        if (j) {
          quad(b - 3, b, b + 1, b - 2);
          quad(b - 2, b + 1, b + 2, b - 1);
        }
      }
    }
  }
  // Branching red sea fans with pale budding ends at the edge of the wash.
  function fan(x, y, z, s) {
    patch(x, z);
    function fork(x, y, z, q, len, r, level) {
      const a = x + sin(q) * len,
        b = y + cos(q) * len,
        v = z + jitter(0.13) * len;
      const u = r * cos(q),
        h = -r * sin(q);
      const c = [0xffcc78, 0xff7047, 0xda3950, 0x873050];
      const k = point(x - u, y - h, z, c[level]);
      point(x + u, y + h, z, c[level], 0.79);
      point(a + u * 0.73, b + h * 0.73, v, c[level - 1]);
      point(a - u * 0.73, b - h * 0.73, v, c[level - 1]);
      quad(k, k + 1, k + 2, k + 3);
      if (level === 1) mote(a, b, v, 0.027 * s, 0xffbb65);
      else
        for (const sign of [-1, 1])
          fork(a, b, v, q * 0.59 + sign * range(0.35, 0.77), len * range(0.62, 0.84), r * 0.68, level - 1);
    }
    for (const q of [-0.96, 0, 0.96]) fork(x, y, z, q, s * range(0.29, 0.47), s * 0.047, 3);
  }
  for (const [x, y, z, r] of [
    [1.532, 0, 2.05, 0.498],
    [2.31, 0, 1.431, 0.62],
    [2.86, 0, 1.48, 0.456],
    [3.98, 0, 1.48, 0.319],
    [6.05, 0, 1.48, 0.49],
    [7.82, 0, 1.44, 0.83],
    [8.29, 0, 1.506, 0.52],
    [9.78, 0, 1.514, 0.31],
    [11.5, 0, 1.61, 0.367],
    [12.88, 0.14, 3.41, 0.63],
    [15, 0.31, 3.34, 0.62],
    [19.26, 0.25, 3.4, 0.732],
    [1.48, 0.12, 5.57, 0.57],
    [1.51, 0.16, 9.1, 0.43],
    [1.31, 0.18, 13.38, 0.61],
    [1.35, 0.18, 17.56, 0.47],
    [2.26, 0.14, 20.11, 0.417],
    [1.57, 0, 22.83, 0.43],
    [2.23, 0, 22.46, 0.32],
    [4.64, 0, 23.47, 0.31],
    [5.82, 0, 22.83, 0.42],
    [7.83, 0, 22.93, 0.48],
    [20.52, 0.13, 4.24, 0.47],
    [20.67, 0.19, 10.4, 0.667],
    [20.57, 0.16, 15.66, 0.49],
    [20.61, 0.21, 20.78, 0.76],
  ])
    fronds(x, y, z, r);
  for (const [x, y, z, r] of [
    [2.56, 0, 1.54, 0.618],
    [7.51, 0, 1.59, 0.79],
    [10.84, 0, 1.45, 0.455],
    [2.14, 0, 22.49, 0.391],
    [5.94, 0.11, 22.81, 0.418],
    [13.2, 0.29, 3.41, 0.63],
    [18.87, 0.18, 3.51, 0.61],
    [20.63, 0.13, 7.23, 0.56],
    [20.66, 0.17, 15.2, 0.51],
    [1.49, 0.15, 12.53, 0.44],
  ])
    fan(x, y, z, r);

  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: T.DoubleSide });
  for (const { p, c, i, kind } of patches.values()) {
    const geometry = new T.BufferGeometry();
    geometry.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    geometry.setAttribute("color", new T.Float32BufferAttribute(c, 3));
    geometry.setIndex(i);
    geometry.computeVertexNormals();
    const mesh = new T.Mesh(geometry, material);
    mesh.userData.fieldMaterial = kind;
    mesh.name = kind ? "Tide-worn sand" : "Basalt and crosscurrents";
    root.add(mesh);
  }
}
