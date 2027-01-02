// Underwater Route 125. The reef steps down in long terraces, and turquoise
// ribbon corals follow every rim like piping. Two silt basins hold the dive
// windows and a Marine Cave mouth each; in the east the shelf ends in the deep.
export const name = "Underwater Route 125";
export const actors = {};

export default function route125(brush) {
  const { T, root, map, random } = brush;
  const { width, height, warps } = map;
  const { PI, sin, cos, abs, max, min, floor, ceil, round, hypot, sqrt, sign } = Math;
  const { lerp, clamp, smoothstep: smooth } = T.MathUtils;
  const tau = 2 * PI;
  const rand = (a, b) => lerp(a, b, random());
  const pick = (xs) => xs[floor(random() * xs.length)];

  // This seabed replaces the compiler's meadow and its grass apron.
  if (brush.terrain) brush.terrain = () => {};

  const lattice = Float32Array.from({ length: 8192 }, () => random() * 2 - 1);
  const fade = (t) => t * t * (3 - 2 * t);
  function noise(x, z, y = 0) {
    const i = floor(x),
      j = floor(z),
      k = floor(y);
    const a = fade(x - i),
      b = fade(z - j),
      c = fade(y - k);
    let sum = 0;
    for (let n = 0; n < 8; n++) {
      const u = n & 1,
        v = (n >> 1) & 1,
        w = n >> 2;
      sum +=
        (u ? a : 1 - a) *
        (v ? b : 1 - b) *
        (w ? c : 1 - c) *
        lattice[((i + u) * 73 + (j + v) * 1031 + (k + w) * 2927) & 8191];
    }
    return sum;
  }

  // ---- Mesh cells --------------------------------------------------------
  // Five-tile culling squares. Kind 1 is silt: grained, and casts no shadow.
  const palette = new Map(),
    cells = new Map();
  function tint(c) {
    if (c.isColor) return c;
    if (!palette.has(c)) palette.set(c, new T.Color(c));
    return palette.get(c);
  }
  const mix = (a, b, t) =>
    tint(a)
      .clone()
      .lerp(tint(b), clamp(t, 0, 1));
  let mesh,
    leafy = false;
  function cell(x, z, kind = 0) {
    const key = [floor((x + 0.5) / 5), floor((z + 0.5) / 5), kind].join();
    if (!cells.has(key)) cells.set(key, { kind, p: [], c: [], i: [], n: [] });
    return (mesh = cells.get(key));
  }
  const count = () => mesh.p.length / 3;
  // Green > blue > red is the current's sway mask. Only plants may wear it.
  function vertex(x, y, z, color, gain = 1) {
    let { r, g, b } = tint(color);
    if (!leafy && g > b && b > r) b = g * 1.03;
    // Seawater swallows red first. Pay some of it back at the source.
    if (r > g) r *= 1 + 1.1 * clamp(1 - (g + b) / (2 * r), 0, 0.8);
    mesh.c.push(gain * r, gain * g, gain * b);
    return mesh.p.push(x, y, z) / 3 - 1;
  }
  const tri = (a, b, c) => mesh.i.push(a, b, c);
  const quad = (a, b, c, d) => mesh.i.push(a, b, c, a, c, d);
  function join(lo, hi, n) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      quad(lo + i, hi + i, hi + j, lo + j);
    }
  }
  function cap(ring, center, n) {
    for (let i = 0; i < n; i++) tri(ring + i, center, ring + ((i + 1) % n));
  }
  // Rows of equal length, each running up the outer face.
  function skin(rows) {
    for (let s = 1; s < rows.length; s++)
      for (let t = 1; t < rows[s].length; t++) {
        quad(rows[s - 1][t - 1], rows[s][t - 1], rows[s][t], rows[s - 1][t]);
      }
  }
  function tube(nodes, n = 5, closed = true) {
    const start = count();
    for (let j = 0; j < nodes.length; j++) {
      const [x, y, z, r, c, gain = 1] = nodes[j];
      const p = nodes[max(0, j - 1)],
        q = nodes[min(nodes.length - 1, j + 1)];
      let dx = q[0] - p[0],
        dy = q[1] - p[1],
        dz = q[2] - p[2];
      const l = hypot(dx, dy, dz) || 1;
      dx /= l;
      dy /= l;
      dz /= l;
      let ux = dy,
        uy = -dx,
        uz = 0;
      if (abs(dy) < 0.3 && abs(dx) < 0.3) {
        ux = -dz;
        uy = 0;
        uz = dx;
      }
      if (ux < 0) {
        ux = -ux;
        uy = -uy;
        uz = -uz;
      }
      const m = hypot(ux, uy, uz) || 1;
      ux /= m;
      uy /= m;
      uz /= m;
      const vx = uy * dz - uz * dy,
        vy = uz * dx - ux * dz,
        vz = ux * dy - uy * dx;
      for (let i = 0; i < n; i++) {
        const a = (tau * i) / n,
          s = r * cos(a),
          t = r * sin(a);
        vertex(x + ux * s + vx * t, y + uy * s + vy * t, z + uz * s + vz * t, c, gain);
      }
      if (j) join(start + (j - 1) * n, start + j * n, n);
    }
    if (closed) {
      const e = nodes.at(-1),
        f = nodes.at(-2),
        l = hypot(e[0] - f[0], e[1] - f[1], e[2] - f[2]) || 1;
      const k = (0.6 * e[3]) / l;
      cap(
        start + (nodes.length - 1) * n,
        vertex(
          e[0] + k * (e[0] - f[0]),
          e[1] + k * (e[1] - f[1]),
          e[2] + k * (e[2] - f[2]),
          e[4],
          (e[5] ?? 1) * 1.08,
        ),
        n,
      );
    }
  }

  // ---- Where the swimmer can go ------------------------------------------
  // Flood from the cave doors. The open cells beyond the eastern wall are the
  // cartridge's filler for deep water, so they become a drop-off instead.
  const doors = warps.map(({ x, z }) => ({ x, z }));
  const open = new Set();
  {
    const queue = doors.map((w) => [w.x, w.z]);
    while (queue.length) {
      const [x, z] = queue.pop(),
        k = x + 256 * z;
      if (x < 0 || z < 0 || x >= width || z >= height || map.solid(x, z) || open.has(k)) continue;
      open.add(k);
      queue.push([x + 1, z], [x - 1, z], [x, z + 1], [x, z - 1]);
    }
  }
  const swim = (x, z) => open.has(x + 256 * z);
  const lanes = [...open].map((k) => [k & 255, k >> 8]);
  // The walls carry straight past the doors; each throat is carved later.
  const floorTiles = lanes.filter(([x, z]) => !doors.some((w) => w.x === x && w.z === z));
  const mouth = (x, z) => min(...doors.map((w) => hypot((x - w.x) * 0.9, z - w.z)));
  const throat = (x, z, pad = 0) =>
    doors.some((w) => abs(x - w.x) < 1.02 + pad && z < w.z + 0.75 && z > w.z - 1.02 - pad);
  // Highest relief that keeps every swimmer behind it in the field camera.
  function clearance(x, z, r = 0, pad = 0.6) {
    for (let j = floor(z); j > z - 8; j--)
      for (let i = ceil(x - r - pad); i <= x + r + pad; i++) {
        if (swim(i, j)) return max(0.08, 0.86 * (z - j - r) - 0.12);
      }
    return 7;
  }
  const reach = new Map();
  function near(x, z) {
    const k = round(x) + 512 * round(z);
    if (!reach.has(k)) {
      let d = 99;
      for (const [i, j] of lanes) d = min(d, max(abs(x - i), z < j ? (j - z) * 0.84 : (z - j) * 1.5));
      reach.set(k, d);
    }
    return reach.get(k);
  }
  // The drop-off lies lower, so the lens reaches further across it.
  const seen = (x, z) => near(x, z) < (x > 63 ? 21 : 13.8);
  const islands = [
    [52.5, 26.5],
    [55.5, 28.5],
  ];
  const windows = [
    [8.5, 17.5],
    [53.5, 19.5],
  ];
  const isle = (x, z) => islands.some(([u, v]) => abs(x - u) < 1.02 && abs(z - v) < 1.02);

  // ---- Terraced height field ---------------------------------------------
  const Q = 10,
    X0 = -9,
    Z0 = -5,
    NX = 92 * Q + 1,
    NZ = 48 * Q + 1;
  const xs = (i) => X0 - 0.5 + i / Q,
    zs = (j) => Z0 - 0.5 + j / Q;
  const at = (x, z) =>
    clamp(round((z - Z0 + 0.5) * Q), 1, NZ - 2) * NX + clamp(round((x - X0 + 0.5) * Q), 1, NX - 2);
  function sample(f, x, z) {
    const u = clamp((x - X0 + 0.5) * Q, 0, NX - 1.01),
      v = clamp((z - Z0 + 0.5) * Q, 0, NZ - 1.01);
    const i = floor(u),
      j = floor(v),
      a = u - i,
      b = v - j,
      k = j * NX + i;
    return (f[k] * (1 - a) + f[k + 1] * a) * (1 - b) + (f[k + NX] * (1 - a) + f[k + NX + 1] * a) * b;
  }
  function blur(f, r) {
    for (const step of [1, NX]) {
      const next = f.slice();
      for (let k = r * step; k < f.length - r * step; k++) {
        let sum = 0;
        for (let q = -r; q <= r; q++) sum += f[k + q * step];
        next[k] = sum / (2 * r + 1);
      }
      f = next;
    }
    return f;
  }
  const dist = new Float32Array(NX * NZ);
  const nearby = new Map();
  for (let j = 0; j < NZ; j++)
    for (let i = 0; i < NX; i++) {
      const x = xs(i),
        z = zs(j),
        u = round(x),
        v = round(z);
      const inside = swim(u, v) && !doors.some((w) => w.x === u && w.z === v);
      let d = 99;
      if (inside) {
        d = 2.5;
        for (let q = v - 3; q <= v + 3; q++)
          for (let p = u - 3; p <= u + 3; p++) {
            if (swim(p, q) && !doors.some((w) => w.x === p && w.z === q)) continue;
            d = min(d, hypot(max(0, abs(p - x) - 0.5), max(0, abs(q - z) - 0.5)));
          }
        dist[j * NX + i] = -d;
        continue;
      }
      const key = u + 512 * v;
      if (!nearby.has(key)) {
        let m = 99;
        for (const [p, q] of floorTiles) m = min(m, hypot(p - u, q - v));
        nearby.set(
          key,
          floorTiles.filter(([p, q]) => hypot(p - u, q - v) < m + 1.6),
        );
      }
      for (const [p, q] of nearby.get(key))
        d = min(d, hypot(max(0, abs(p - x) - 0.5), max(0, abs(q - z) - 0.5)));
      dist[j * NX + i] = d;
    }
  const soft = blur(blur(dist, 4), 3);
  const north = new Float32Array(NX * NZ),
    step = new Float32Array(NX * NZ),
    relief = new Float32Array(NX * NZ);
  for (let k = NX; k < NX * (NZ - 1); k++)
    north[k] = smooth(((soft[k - NX] - soft[k + NX]) * Q) / 2, 0.1, 0.75);
  const face = blur(north, 6);
  let roof = new Float32Array(NX * NZ);
  for (let j = 0; j < NZ; j++)
    for (let i = 0; i < NX; i++) roof[j * NX + i] = seen(xs(i), zs(j)) ? min(6, clearance(xs(i), zs(j))) : 6;
  for (const s of [1, NX]) {
    const next = roof.slice();
    for (let k = 4 * s; k < roof.length - 4 * s; k++) {
      let sum = 0,
        low = 9;
      for (let q = -4; q <= 4; q++) {
        sum += roof[k + q * s];
        low = min(low, roof[k + q * s]);
      }
      next[k] = min(roof[k], 0.5 * low + (0.5 * sum) / 9);
    }
    roof = next;
  }
  // Rims follow the shore, wandering more freely the further back they are.
  const levels = [0.42, 1.65, 2.95, 4.4, 6.1, 8.1, 10.4];
  const riseN = [1.18, 0.78, 0.7, 0.72, 0.7, 0.7, 0.6],
    riseS = [0.44, 0.4, 0.46, 0.5, 0.55, 0.6, 0.5];
  const brink = (x, z) => x - 65.6 - 1.1 * noise(z * 0.3, 7) - 0.3 * noise(z * 1.2, 3);
  for (let j = 0; j < NZ; j++)
    for (let i = 0; i < NX; i++) {
      const k = j * NX + i,
        x = xs(i),
        z = zs(j),
        d = dist[k];
      step[k] =
        lerp(d, soft[k], smooth(d, 0.3, 1.1)) +
        0.62 * noise(x * 0.42, z * 0.42) * smooth(d, 0.6, 2.4) +
        0.16 * noise(x * 1.3, z * 1.3) * smooth(d, 0.3, 1.2) -
        (d > 0 ? 0.26 * smooth(noise(x * 0.85 - 17, z * 0.85), -0.3, 0.4) : 0);
      let h = 0;
      if (d > 0 && !isle(x, z)) {
        levels.forEach((l, q) => {
          h +=
            lerp(riseS[q], riseN[q], face[k]) *
            smooth(step[k], l - 0.07, l + 0.07) *
            (1 + 0.24 * noise(x * 0.5 + 11 * q, z * 0.5));
        });
        const c = roof[k];
        h = min(h, c < 5 ? 0.8 * c : 9);
        h +=
          (0.09 * noise(x * 0.9 + 5, z * 0.9) + 0.05 * noise(x * 2.6, z * 2.6) + 0.03 * noise(x * 6, z * 6)) *
          smooth(d, 0.45, 1.2);
        const e = brink(x, z);
        if (e > 0)
          h -= 4.6 * (1 - Math.exp(-e * 0.75)) + 0.35 * smooth(e, 0.3, 3) * noise(x * 0.5, z * 0.5) * 3;
      }
      if (throat(x, z)) h = 0;
      relief[k] = max(-9, h);
    }
  const ground = (x, z) => sample(relief, x, z);
  const inland = (x, z) => sample(dist, x, z);

  // ---- Colour ------------------------------------------------------------
  const ink = 0x0a0a2a,
    plum = 0x35205c,
    mauve = 0x6a4a92,
    lilac = 0xa98cc4,
    shell = 0xf3dccb;
  const rose = 0xd9628c,
    cream = 0xfff0cf,
    gold = 0xffb53a,
    ember = 0xff6e32,
    deep = 0x0d2a55;
  // Base, body, frill, lip.
  const turquoise = [0x066a86, 0x06c3cd, 0x3ff4f0, 0xfff0a0];
  const lagoon = [0x083a72, 0x0c7fc0, 0x39c4f2, 0xe9fbff];
  const peach = [0x6e2450, 0xe0567c, 0xff9a86, 0xfff0c8];
  const amber = [0x7a2c12, 0xff8a2a, 0xffc04a, 0xfff6c8];
  const iris = [0x2a1c70, 0x6a48d2, 0xa58cff, 0xd8fbff];
  function hueAt(x, z) {
    const v = noise(x * 0.21 + 40, z * 0.21) + rand(-0.22, 0.22);
    return v > 0.34 ? peach : v < -0.5 ? iris : v < -0.3 ? lagoon : turquoise;
  }
  const gloom = (x, z) =>
    max(
      ...doors.map(
        (w) =>
          (1 - smooth(abs(x - w.x), 0.8, 1.35)) *
          (1 - smooth(z - w.z, -0.5, 0.6)) *
          smooth(z - w.z, -1.35, -1.1),
      ),
    );
  const sunlit = (x, z) =>
    max(
      ...windows.map(([u, v]) => 1 - smooth(hypot(x - u, z - v) + 0.25 * noise(x * 1.2, z * 1.2), 1.5, 2.6)),
    );
  // Silt lies in slow braided ribbons, combed around the dive windows.
  function braid(x, z) {
    const w = 2.3 * noise(x * 0.24, z * 0.3) + 0.5 * noise(x * 0.8, z * 0.8);
    return 0.5 + 0.5 * sin(7.4 * z + 2.1 * x + 3.1 * w);
  }
  function silt(x, z, d) {
    const broad = noise(x * 0.4, z * 0.45),
      fine = noise(x * 3.1, z * 3.3),
      light = sunlit(x, z);
    const shoreward = smooth(-d + 0.2 * fine, -0.1, 1.15),
      crest = braid(x, z) ** 3;
    const c = mix(0x6f7fb0, 0xd9cfc4, shoreward);
    c.lerp(tint(0x74b9c4), 0.5 * smooth(broad, 0.05, 0.5));
    // Chalk banks and a blue-green tongue of fine silt curl through each pool.
    const east = x > (windows[0][0] + windows[1][0]) / 2;
    const [cx, cz] = windows[east ? 1 : 0];
    const bend = z - cz + (east ? -0.42 : 0.36) * (x - cx) + 0.58 * broad;
    const curl = smooth(abs(bend + 0.48 * sin(x * 1.5 + broad)), 0.25, 1.8);
    c.lerp(tint(east ? 0x4898b5 : 0x488eab), 0.64 * curl * shoreward);
    c.lerp(tint(east ? 0xffe4b2 : 0xc1fff4), light * (0.9 - 0.38 * curl));
    c.lerp(tint(cream), 0.38 * crest * shoreward);
    c.lerp(tint(ink), 0.95 * gloom(x, z));
    return c.multiplyScalar(
      0.5 +
        0.24 * shoreward +
        0.3 * light +
        0.1 * fine +
        0.17 * crest -
        0.3 * (1 - smooth(abs(d), 0, 0.5)) * smooth(d, -0.6, 0.2),
    );
  }
  function rock(x, z, h, flat) {
    const patch = noise(x * 0.8 + 9, z * 0.8 - 4, h),
      grit = noise(x * 4.3, z * 4.3, h * 4);
    const c = mix(plum, 0x7d64a8, smooth(flat, 0.5, 0.97));
    c.lerp(tint(0x95aec9), 0.52 * smooth(patch + 0.3 * grit, 0.02, 0.5) * flat);
    c.lerp(tint(rose), 0.52 * smooth(noise(x * 0.9 - 31, z * 0.9, h) + 0.3 * grit, 0.16, 0.42) * flat);
    c.lerp(tint(0x159fb4), 0.6 * smooth(noise(x * 0.7 + 71, z * 0.7, h) + 0.35 * grit, 0.2, 0.48));
    if (h < -0.2) c.lerp(tint(deep), smooth(-h, 0.2, 3));
    c.lerp(tint(ink), 0.97 * gloom(x, z));
    return c.multiplyScalar(0.76 + 0.26 * grit + 0.1 * noise(x * 9, z * 9));
  }

  for (let z = Z0; z < 43; z++)
    for (let x = X0; x < 82; x++) {
      if (!seen(x, z)) continue;
      const n = near(x, z) > 9 ? 5 : 10,
        stride = Q / n,
        ids = [new Map(), new Map()];
      const i0 = (x - X0) * Q,
        j0 = (z - Z0) * Q;
      const spot = (kind, i, j) => {
        const key = i + 11 * j;
        if (ids[kind].has(key)) return ids[kind].get(key);
        const k = min(NZ - 1, j0 + j * stride) * NX + min(NX - 1, i0 + i * stride),
          u = x - 0.5 + i / n,
          v = z - 0.5 + j / n;
        const h = relief[k],
          d = dist[k],
          a = max(k - 1, 0),
          b = min(k + 1, NX * NZ - 1),
          e = max(0, k - NX),
          f = min(NX * NZ - 1, k + NX);
        let sx = ((relief[a] - relief[b]) * Q) / 2,
          sz = ((relief[e] - relief[f]) * Q) / 2,
          id;
        const flat = 1 / hypot(sx, 1, sz);
        if (kind) {
          const amp = 0.024 * smooth(-d, 0.1, 0.6),
            here = braid(u, v);
          sx = (amp * (here - braid(u + 0.03, v))) / 0.03;
          sz = (amp * (here - braid(u, v + 0.03))) / 0.03;
          id = vertex(u, h + amp * here, v, silt(u, v, d));
        } else id = vertex(u, h, v, rock(u, v, h, flat), 0.55 + 0.45 * smooth(d, 0.4, 1.1));
        const l = hypot(sx, 1, sz);
        mesh.n[id] = [sx / l, 1 / l, sz / l];
        ids[kind].set(key, id);
        return id;
      };
      for (let j = 0; j < n; j++)
        for (let i = 0; i < n; i++) {
          const k = (j0 + j * stride) * NX + i0 + i * stride;
          const kind =
            dist[k] < 0.34 ||
            isle(xs(i0 + i * stride), zs(j0 + j * stride)) ||
            throat(xs(i0 + i * stride), zs(j0 + j * stride))
              ? 1
              : 0;
          cell(x, z, kind);
          quad(spot(kind, i, j), spot(kind, i, j + 1), spot(kind, i + 1, j + 1), spot(kind, i + 1, j));
        }
    }

  // ---- Rims --------------------------------------------------------------
  // March the stepped field once per level, then chain and resample the cuts.
  function contours(f, level, stride = 2) {
    const links = new Map(),
      points = new Map();
    const edge = (a, b) => {
      const key = min(a, b) * 2 + (abs(a - b) === stride ? 0 : 1);
      if (!points.has(key)) {
        const t = clamp((level - f[a]) / (f[b] - f[a]), 0.02, 0.98);
        points.set(key, [lerp(xs(a % NX), xs(b % NX), t), lerp(zs(floor(a / NX)), zs(floor(b / NX)), t)]);
      }
      return key;
    };
    const link = (a, b) => {
      for (const [p, q] of [
        [a, b],
        [b, a],
      ])
        links.set(p, [...(links.get(p) ?? []), q]);
    };
    for (let j = 0; j + stride < NZ; j += stride)
      for (let i = 0; i + stride < NX; i += stride) {
        const c = [j * NX + i, j * NX + i + stride, (j + stride) * NX + i + stride, (j + stride) * NX + i];
        const cuts = [];
        for (let q = 0; q < 4; q++)
          if (f[c[q]] > level !== f[c[(q + 1) % 4]] > level) cuts.push(edge(c[q], c[(q + 1) % 4]));
        for (let q = 0; q + 1 < cuts.length; q += 2) link(cuts[q], cuts[q + 1]);
      }
    const lines = [],
      used = new Set();
    const walk = (from) => {
      const line = [];
      for (let k = from; k !== undefined && !used.has(k); k = links.get(k).find((q) => !used.has(q))) {
        used.add(k);
        line.push(points.get(k));
      }
      return line;
    };
    for (const pass of [1, 2])
      for (const [k, next] of links)
        if (!used.has(k) && next.length === pass) {
          const line = walk(k);
          if (pass === 2 && line.length > 8) line.push(line[0]);
          lines.push(line);
        }
    return lines.filter((l) => l.length > 6);
  }
  function resample(line, gap, passes = 3) {
    for (let q = 0; q < passes; q++)
      line = line.map((p, i) =>
        i && i < line.length - 1
          ? [
              (line[i - 1][0] + 2 * p[0] + line[i + 1][0]) / 4,
              (line[i - 1][1] + 2 * p[1] + line[i + 1][1]) / 4,
            ]
          : p,
      );
    const out = [line[0]];
    let left = gap;
    for (let i = 1; i < line.length; i++) {
      let [x, z] = line[i - 1],
        l = hypot(line[i][0] - x, line[i][1] - z);
      while (l > left) {
        x = lerp(x, line[i][0], left / l);
        z = lerp(z, line[i][1], left / l);
        out.push([x, z]);
        l -= left;
        left = gap;
      }
      left -= l;
    }
    return out;
  }
  function frame(line, i, span = 3) {
    const a = line[max(0, i - span)],
      b = line[min(line.length - 1, i + span)];
    const l = hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
  }
  // A cliff between two treads: splayed foot, scooped waist, swollen lip.
  const profile = [
    [0.2, -0.02, ink, 0.5],
    [0.13, 0.12, 0x24164a, 0.7],
    [0.04, 0.32, plum, 0.85],
    [0.02, 0.5, mauve, 0.9],
    [0.1, 0.68, 0x5a3f8c, 1],
    [0.21, 0.84, lilac, 1],
    [0.25, 0.94, shell, 1.05],
    [0.2, 1.01, shell, 1],
    [0.05, 1.035, lilac, 0.95],
    [-0.2, 0.97, mauve, 0.8],
  ];
  const rims = [];
  levels.forEach((level, q) => {
    for (const raw of contours(step, level)) {
      let line = resample(raw, 0.085, 4);
      if (line.length < 12) continue;
      const mid = floor(line.length / 2),
        [a, b] = frame(line, mid),
        [mx, mz] = line[mid];
      if (sample(step, mx + 0.2 * a, mz + 0.2 * b) > sample(step, mx - 0.2 * a, mz - 0.2 * b)) line.reverse();
      let rows = [],
        run = [],
        last;
      const flush = () => {
        if (rows.length > 1) skin(rows);
        if (run.length > 10) rims.push({ q, line: run });
        rows = [];
        run = [];
      };
      line.forEach(([x, z], i) => {
        const [nx, nz] = frame(line, i),
          bad = !seen(x, z) || throat(x, z, 0.12) || isle(x, z) || brink(x, z) > -0.25;
        if (bad) {
          flush();
          last = undefined;
          return;
        }
        // The haze hides every other station out here.
        if (i % 2 && near(x, z) > 7.5) {
          run.push([x, z]);
          return;
        }
        const top = ground(x - nx * 0.24, z - nz * 0.24),
          foot = ground(x + nx * 0.24, z + nz * 0.24);
        const g = [floor((x + 0.5) / 5), floor((z + 0.5) / 5)].join();
        // Rounded buttresses with sharp creases between them.
        const s = i * 0.085,
          swell = 2.9 * s + 2.2 * noise(s * 0.55 + 31, q);
        const lobe = sqrt(abs(sin(swell))) * (0.7 + 0.5 * noise(floor(swell / PI) * 3.7 + 9, q)),
          rib = lobe * 1.5 - 0.75 + 0.5 * noise(s * 3.1 + 17 * q, 3);
        const sag = 0.16 * noise(s * 0.9 + 50, q) + 0.07 * noise(s * 3.3, q + 9);
        const row = () =>
          profile.map(([o, t, c, gain], j) => {
            const wave =
              0.13 * rib * (0.45 + 0.55 * smooth(t, 0.3, 0.8)) +
              0.15 * noise(s * 1.3, t * 2.6, q + 4) * smooth(t, 0.05, 0.3);
            const reachOut = min(o + (j && j < 9 ? wave : 0), q ? 9 : 0.3),
              y = lerp(foot, top, t) + (j > 1 && j < 8 ? sag * (top - foot) * (t < 0.8 ? 1 : 0.35) : 0);
            const px = x + nx * reachOut,
              pz = z + nz * reachOut,
              blot = noise(px * 1.6, pz * 1.6, y * 2.4 + 9),
              grit = noise(px * 5, pz * 5, y * 7);
            const shade = tint(c).clone();
            if (j > 1)
              shade.lerp(
                tint(blot > 0 ? rose : 0x1893ad),
                0.85 * smooth(abs(blot) + 0.55 * grit, 0.13, 0.27),
              );
            return vertex(
              px,
              y + (j > 4 && j < 9 ? 0.07 * rib : 0),
              pz,
              shade,
              gain * (0.42 + 0.66 * smooth(lobe, 0.15, 0.85)) * (1 + 0.75 * grit),
            );
          });
        if (last !== undefined && last !== g) {
          rows.push(row());
          skin(rows);
          rows = [];
        }
        cell(x, z);
        last = g;
        rows.push(row());
        run.push([x, z]);
      });
      flush();
    }
  });

  // ---- Ribbon coral ------------------------------------------------------
  // A thin upright sheet with a flaring frill, closed over a rounded lip.
  const sheet = [
    [1, 0, 0],
    [1, 0.42, 0.6],
    [1, 0.76, 1.6],
    [1, 0.94, 2.5],
    [0.55, 1, 3],
    [-0.55, 1, 3],
    [-1, 0.92, 2.3],
    [-1, 0.5, 0.7],
    [-1, 0, 0],
  ];
  function ribbon(
    line,
    high,
    { hue = turquoise, y, lean = 0.1, ruffle = 1, taper = 0.5, rise = 1, guard = true } = {},
  ) {
    if (line.length < 5) return;
    const phase = rand(0, 60),
      pitch = rand(8.5, 11),
      middle = line[line.length >> 1];
    cell(middle[0], middle[1]);
    const rows = [];
    let s = 0;
    // Bed the sheet on a smooth line, and duck gradually under the camera.
    const ease = (f, r) =>
      f.map((_, i) => {
        let sum = 0,
          k = 0;
        for (let q = max(0, i - r); q <= min(f.length - 1, i + r); q++, k++) sum += f[q];
        return sum / k;
      });
    const bed = ease(
      line.map(([x, z]) => y ?? ground(x, z)),
      3,
    );
    const room =
      guard &&
      ease(
        line
          .map(([x, z], i) => max(0.05, min(sample(roof, x, z) + 0.06, clearance(x, z, 0, 0.1)) - bed[i]))
          .map((_, i, f) => min(...f.slice(max(0, i - 5), i + 6))),
        5,
      );
    line.forEach(([x, z], i) => {
      if (i) s += hypot(x - line[i - 1][0], z - line[i - 1][1]);
      const [nx, nz] = frame(line, i, 1);
      const end = (min(i, line.length - 1 - i) / (line.length - 1)) * 2;
      let h = high * (0.12 + 0.88 * smooth(end, 0, taper) ** 0.7) * (1 + 0.3 * noise(s * 1.5 + phase, 5));
      const base = bed[i];
      if (guard) h = min(h, room[i]);
      const f = sin((pitch * s) / (0.5 + 0.5 * min(1.3, high * 1.6)) + phase + 1.6 * noise(s * 1.7, phase));
      const g = sin(2.3 * pitch * s + phase * 2);
      // The rim bleaches in broad patches, strongest on the turned-out folds.
      const enamel = smooth(0.55 * f + noise(x * 1.6, z * 1.6, phase), -0.65, 0.78);
      rows.push(
        sheet.map(([side, t, c]) => {
          const push =
            h * (lean * t + ruffle * (0.17 * f * t ** 1.7 + 0.045 * g * t ** 3)) +
            side * (0.03 - 0.012 * t) * min(1, 0.5 + high);
          const k = floor(c),
            body = c >= 3 ? tint(hue[3]) : mix(hue[k], hue[k + 1], c - k);
          const fold = 0.5 + 0.5 * f * side;
          return vertex(
            x + nx * push,
            base -
              0.05 * rise +
              h * t * rise * (1 + 0.06 * g * t) +
              (rise < 1 ? 0.16 * h * f * t * t : 0) +
              (rise < 1 ? -0.014 * side : abs(side) < 1 ? 0.012 : 0),
            z + nz * push,
            body,
            (0.62 + 0.5 * t) * lerp(1, 0.74 + 0.41 * enamel, t) * (0.78 + 0.34 * fold) * (c >= 3 ? 1.12 : 1),
          );
        }),
      );
    });
    skin(rows);
  }
  // Tighten the end of a path into a scroll.
  function scroll(line, turn, r0 = 0.3, turns = 1.35) {
    const n = line.length,
      a = line[n - 4] ?? line[0],
      b = line[n - 1];
    let dir = Math.atan2(b[1] - a[1], b[0] - a[0]),
      [x, z] = b;
    const steps = round((turns * tau * r0 * 0.6) / 0.045);
    for (let i = 0; i < steps; i++) {
      const r = r0 * (1 - (0.74 * i) / steps);
      dir += (turn * 0.045) / r;
      x += 0.045 * cos(dir);
      z += 0.045 * sin(dir);
      line.push([x, z]);
    }
    return line;
  }
  // Whorl: one long ribbon wound into a ruffled rose.
  function whorl(x, z, r, high, { y, hue = turquoise, guard = true } = {}) {
    const turns = r > 0.3 ? 2.6 : 1.8,
      line = [],
      hand = random() < 0.5 ? -1 : 1,
      start = rand(0, tau);
    for (let a = 0; a < turns * tau;) {
      const w = r * (0.1 + 0.9 * (a / (turns * tau)) ** 0.8);
      line.push([x + w * cos(start + hand * a), z + 0.94 * w * sin(start + hand * a)]);
      a += min(0.5, (near(x, z) > 8 ? 0.12 : 0.066) / w);
    }
    ribbon(line, high, { y: y ?? ground(x, z), hue, lean: -0.34 * hand, ruffle: 0.85, taper: 0.35, guard });
  }

  // ---- Reef companions ---------------------------------------------------
  // Tiered pinnacles speak the same language as the terraces.
  function pinnacle(x, z, r, h, tiers, { y = 0, hue = turquoise, guard = true, far = false } = {}) {
    cell(x, z);
    const n = far ? 28 : 56,
      base = count(),
      seed = rand(0, 50);
    let rings = 0,
      y0 = y - 0.08,
      w = r;
    const decks = [];
    for (let q = 0; q < tiers; q++) {
      const y1 = y + h * ((q + 1) / tiers) ** 0.9,
        next = r * (1 - (0.62 * (q + 1)) / tiers);
      for (const [o, t, c, gain] of profile.slice(q ? 1 : 0, 9)) {
        for (let i = 0; i < n; i++) {
          const a = (tau * i) / n,
            ca = cos(a),
            sa = sin(a),
            yy = lerp(y0, y1, t);
          const but = sqrt(
            abs(sin(a * (far ? 2 : 2.5 + (q & 1)) + seed + q + noise(ca * 2, sa * 2, q + seed))),
          );
          const lobe =
            0.92 +
            0.26 * noise(ca * 1.2 + seed, sa * 1.2, q * 0.7) +
            0.12 * noise(ca * 3 + seed, sa * 3, yy * 2) +
            0.17 * (but - 0.7) * smooth(t, 0, 0.6);
          let e = (w * 0.82 + o * (far ? 1.5 : 0.8) * min(1, r)) * lobe;
          if (guard) for (let k = 0; k < 9 && inland(x + e * ca, z + e * sa) < 0.03; k++) e *= 0.9;
          const px = x + e * ca,
            pz = z + e * sa,
            blot = noise(px * 1.4 + seed, pz * 1.4, yy * 1.6),
            grit = noise(px * 5, pz * 5, yy * 6);
          const shade = tint(c)
            .clone()
            .lerp(
              tint(blot > 0 ? rose : 0x1893ad),
              0.85 * smooth(abs(blot) + 0.55 * grit, 0.12, 0.27) * smooth(t, 0.1, 0.4),
            );
          vertex(
            px,
            yy + 0.06 * (but - 0.7) * smooth(t, 0.6, 0.9),
            pz,
            shade,
            gain * (0.4 + 0.5 * but) * (1 + 0.75 * grit),
          );
        }
        if (rings) join(base + (rings - 1) * n, base + rings * n, n);
        rings++;
      }
      decks.push({ y: y1, r: w });
      y0 = y1;
      w = next;
    }
    cap(base + (rings - 1) * n, vertex(x, y0 + 0.02, z, 0x7d64a8, 0.7), n);
    decks.forEach((d, q) => {
      for (let k = 0, m = far ? 1 : 2; k < m; k++) {
        const a0 = rand(0, tau),
          sweep = rand(1.5, 2.9),
          e = d.r * 0.84,
          line = [];
        for (let a = 0; a < sweep; a += 0.05 / e) {
          const f = 1 + 0.1 * sin(5 * a + seed);
          line.push([x + e * f * cos(a0 - a), z + e * f * sin(a0 - a)]);
        }
        if (line.every(([u, v]) => !guard || inland(u, v) > 0.06))
          ribbon(line, min(0.5, 0.26 + 0.2 * r) * (far ? 1.5 : 1), { hue, y: d.y, lean: 0.2, guard });
      }
    });
    return decks.at(-1);
  }
  // Long blades of ribbon weed, twisting as they rise.
  const weeds = [
    [0x0a5a48, 0x1fae7a, 0xa8f8b8],
    [0x0b5f55, 0x28c795, 0xc4ffcf],
    [0x1a6a3c, 0x5cc866, 0xe0ffb0],
  ];
  function weed(x, z, high, blades, y = ground(x, z)) {
    cell(x, z);
    leafy = true;
    const set = pick(weeds);
    for (let b = 0; b < blades; b++) {
      const a = b * 2.4 + rand(-0.3, 0.3),
        o = 0.045 * sqrt(b),
        l = high * rand(0.55, 1.05),
        w = rand(0.028, 0.046) * (0.7 + 0.3 * high),
        n = max(5, round(l * 7));
      const px = x + o * cos(a),
        pz = z + o * sin(a),
        curl = rand(1.4, 3.2),
        p = rand(0, tau),
        first = count();
      for (let j = 0; j <= n; j++) {
        const t = j / n,
          bend = l * (0.24 * t * t + 0.07 * sin(p + 5 * t) * t),
          yaw = a + PI / 2 + curl * t,
          b0 = w * min(1, 0.5 + 2 * t) * (1 - t ** 5) + 0.003;
        const cx = px + bend * (0.5 * cos(a) + 0.5),
          cz = pz + bend * (0.5 * sin(a) - 0.25),
          cy = y - 0.02 + l * t * (1 - 0.1 * t);
        const c = t < 0.55 ? mix(set[0], set[1], t / 0.55) : mix(set[1], set[2], (t - 0.55) / 0.45);
        vertex(cx - b0 * cos(yaw), cy, cz - b0 * sin(yaw), c, 0.75 + 0.5 * t);
        vertex(cx, cy + 0.3 * b0, cz, c, 1.05 + 0.6 * t);
        vertex(cx + b0 * cos(yaw), cy, cz + b0 * sin(yaw), c, 0.65 + 0.5 * t);
        if (j)
          for (const k of [0, 1])
            quad(first + 3 * j - 3 + k, first + 3 * j + k, first + 3 * j + k + 1, first + 3 * j - 2 + k);
      }
    }
    leafy = false;
  }
  // Sea whips all lean down-current, thickly dotted with pale polyps.
  function whips(
    x,
    z,
    high,
    k,
    c = pick([
      [0x7a1450, 0xff5f9c, 0xffe0d0],
      [0x8c2a14, 0xff8a3c, 0xffeeb8],
    ]),
    y = ground(x, z),
  ) {
    cell(x, z);
    for (let i = 0; i < k; i++) {
      const a = i * 2.4,
        o = 0.05 * sqrt(i),
        l = high * rand(0.6, 1.05),
        px = x + o * cos(a),
        pz = z + o * sin(a),
        n = round(6 + 7 * l),
        nodes = [];
      const sx = 0.3 * cos(a) + 0.34,
        sz = 0.3 * sin(a) - 0.16,
        w = rand(0, tau);
      for (let j = 0; j <= n; j++) {
        const t = j / n,
          b = l * (0.62 * t * t + 0.03 * sin(w + 7 * t));
        nodes.push([
          px + sx * b,
          y - 0.03 + l * t * (1 - 0.12 * t),
          pz + sz * b,
          0.02 * (1.15 - 0.5 * t) * (j % 2 ? 1.25 : 0.85),
          j === n ? c[2] : mix(c[0], c[1], t * 1.6),
          j % 2 ? 1.35 : 0.85,
        ]);
      }
      tube(nodes, 5);
    }
  }
  // Stubby pillar coral: rounded thumbs with bleached crowns.
  function thumbs(
    x,
    z,
    s,
    k,
    c = pick([
      [0x9a3f36, 0xffa05c, 0xfff2c4],
      [0x8a3566, 0xff86a6, 0xfff0e4],
      [0x4a3aa0, 0x9a86f4, 0xe8f4ff],
    ]),
    y = ground(x, z),
  ) {
    cell(x, z);
    for (let i = 0; i < k; i++) {
      const a = i * 2.4 + 0.4,
        o = 0.115 * s * sqrt(i),
        l = s * rand(0.26, 0.6) * (1 - (0.3 * i) / k),
        r = s * rand(0.05, 0.078);
      const px = x + o * cos(a),
        pz = z + o * sin(a),
        tx = 0.3 * cos(a) * sqrt(i / k),
        tz = 0.3 * sin(a) * sqrt(i / k);
      tube(
        [
          [0, 0.9, c[0], 0.75],
          [0.35, 0.88, c[1], 0.85],
          [0.66, 1.06, c[1], 1.05],
          [0.86, 0.96, c[1], 1.2],
          [0.97, 0.6, c[2], 1.2],
        ].map(([t, w, q, g]) => [px + tx * l * t, y - 0.03 + l * t, pz + tz * l * t, r * w, q, g]),
        8,
      );
    }
  }
  // Giant clam: two scalloped valves around an electric mantle.
  function clam(x, z, r, turn = rand(-0.5, 0.5), y = ground(x, z)) {
    cell(x, z);
    const ct = cos(turn),
      st = sin(turn),
      put = (u, h, v, c, g) => vertex(x + u * ct - v * st, y + h, z + u * st + v * ct, c, g);
    const mantle = pick([
        [0x0d5bd8, 0x26e4ff],
        [0x4a22c8, 0x5fd8ff],
        [0x0a86a8, 0x7af6f0],
      ]),
      n = 40;
    for (const s of [-1, 1]) {
      const rows = [];
      for (let i = 0; i <= n; i++) {
        const u = (2 * i) / n - 1,
          fold = cos(u * PI * 4.5),
          oval = sqrt(max(0, 1 - u ** 4 * 0.96)),
          gape = r * (0.13 + 0.15 * fold) * oval;
        const row = [
          [0.06, -0.04, 0xa98f9e, 0.7],
          [0.62, 0.16, 0xc9b3ae, 0.85],
          [0.86, 0.38, shell, 0.95],
          [0.8, 0.6, 0xfff3e2, 1.1],
          [0.66, 0.72, 0xfffaf0, 1.25],
        ].map(([o, h, c, g], j) =>
          put(
            r * u * (1 - 0.02 * j),
            r * h * (0.35 + 0.65 * oval) * (1 + 0.08 * fold),
            s * r * (o * oval * (0.72 + (j ? 0.12 * fold : 0))),
            c,
            g * (0.86 + 0.2 * fold) * (j % 2 ? 0.92 : 1.06),
          ),
        );
        const top = r * 0.7 * (0.35 + 0.65 * oval) * (1 + 0.08 * fold),
          edge = r * 0.48 * oval * (1 + 0.16 * fold);
        const spot = i % 3 ? 1 : 1.7;
        row.push(
          put(r * u * 0.94, top + 0.02, s * lerp(edge, gape, 0.15), mantle[1], 1.1 * spot),
          put(r * u * 0.92, top + 0.05 * r, s * lerp(edge, gape, 0.5), mantle[0], 1.3),
          put(r * u * 0.9, top - 0.01, s * lerp(edge, gape, 0.85), mantle[1], 1.5 * spot),
          put(r * u * 0.86, top - 0.16 * r, s * gape * 0.5, mantle[0], 0.5),
          put(r * u * 0.8, top - 0.3 * r, 0, ink, 0.7),
        );
        rows.push(s > 0 ? row : row);
      }
      if (s < 0) rows.reverse();
      skin(rows);
    }
  }
  // Button polyps carpet the treads in little daisies.
  function buttons(x, z, spread, k, y) {
    cell(x, z);
    const [disc, eye] = pick([
      [0xff7f9e, 0xfff0a0],
      [0xffb04a, 0x7a2f6a],
      [0x31b9dc, 0xfff3b0],
      [0xb49bff, 0xffd76a],
    ]);
    k = ceil(k * 0.5);
    for (let i = 0; i < k; i++) {
      const a = i * 2.4 + rand(-0.3, 0.3),
        o = spread * sqrt((i + 0.3) / k) * 1.1,
        u = x + o * cos(a),
        v = z + o * sin(a),
        r = rand(0.05, 0.092),
        h = y ?? ground(u, v);
      const sx = (ground(u + 0.06, v) - ground(u - 0.06, v)) / 0.12,
        sz = (ground(u, v + 0.06) - ground(u, v - 0.06)) / 0.12;
      if (y === undefined && hypot(sx, sz) > 0.7) continue;
      const n = 12,
        base = count(),
        turn = rand(0, tau);
      for (const [w, up, c, g] of [
        [0.62, -0.02, plum, 1],
        [0.98, 0.3, disc, 0.8],
        [0.5, 0.5, disc, 1.2],
        [0.36, 0.46, eye, 1.25],
      ])
        for (let q = 0; q < n; q++) {
          const e = r * w * (w > 0.9 ? (q % 2 ? 1.18 : 0.82) : 1),
            du = e * cos(turn + (tau * q) / n),
            dv = e * sin(turn + (tau * q) / n);
          vertex(
            u + du,
            h + r * up + (y === undefined ? sx * du + sz * dv : 0),
            v + dv,
            c,
            g * (w > 0.9 && q % 2 ? 1.6 : 1),
          );
        }
      for (let q = 0; q < 3; q++) join(base + q * n, base + (q + 1) * n, n);
      cap(base + 3 * n, vertex(u, h + 0.3 * r, v, eye, 0.5), n);
    }
  }
  function pebble(x, y, z, r, c) {
    const n = 7,
      base = count(),
      t = rand(0, tau),
      q = rand(0.6, 0.95);
    for (const [s, h, g] of [
      [0.9, -0.2, 0.5],
      [1, 0.25, 0.85],
      [0.62, 0.62, 1.05],
    ]) {
      for (let i = 0; i < n; i++) {
        const a = t + (tau * i) / n;
        vertex(x + r * s * cos(a), y + r * h * q, z + r * s * q * sin(a), c, g);
      }
    }
    join(base, base + n, n);
    join(base + n, base + 2 * n, n);
    cap(base + 2 * n, vertex(x, y + 0.74 * r * q, z, c, 1.12), n);
  }
  // Fluted scallop shells and five-fingered stars on the silt.
  function scallop(x, z, r) {
    cell(x, z);
    const turn = rand(0, tau),
      c = pick([
        [0xff9d7a, 0xfff0d8],
        [0xf07fa6, 0xffeef0],
        [0xffd08a, 0xfffbe8],
      ]),
      hub = vertex(x - 0.5 * r * cos(turn), 0.02, z - 0.5 * r * sin(turn), c[0]);
    let last;
    for (let i = 0; i <= 14; i++) {
      const a = turn + (i / 14 - 0.5) * 2.5,
        w = r * (1.35 - 0.35 * (i / 7 - 1) ** 2),
        g = i % 2 ? 1.2 : 0.8;
      const p = [
        [0.55, 0.06 + 0.012 * (i % 2), 0],
        [0.85, 0.045 + 0.014 * (i % 2), 0.5],
        [1, 0.012, 1],
      ].map(([s, h, m]) =>
        vertex(
          x - 0.5 * r * cos(turn) + w * s * cos(a),
          h * r * 7,
          z - 0.5 * r * sin(turn) + w * s * sin(a),
          mix(c[0], c[1], m),
          g,
        ),
      );
      if (last) {
        tri(hub, p[0], last[0]);
        quad(last[0], p[0], p[1], last[1]);
        quad(last[1], p[1], p[2], last[2]);
      }
      last = p;
    }
  }
  function star(x, z, r) {
    cell(x, z);
    const turn = rand(0, tau),
      c = pick([ember, 0xff4f7a, gold]);
    for (let i = 0; i < 5; i++) {
      const a = turn + (tau * i) / 5,
        b = a + rand(-0.35, 0.35);
      tube(
        [
          [x, 0.035, z, r * 0.32, c, 0.9],
          [x + 0.5 * r * cos(a), 0.03, z + 0.5 * r * sin(a), r * 0.2, c, 1.15],
          [
            x + 0.82 * r * cos(a) + 0.2 * r * cos(b),
            0.02,
            z + 0.82 * r * sin(a) + 0.2 * r * sin(b),
            r * 0.09,
            c,
            1.5,
          ],
        ],
        6,
      );
    }
  }
  function bubbles(x, y, z, s, k) {
    cell(x, z, 1);
    const p = rand(0, tau);
    for (let i = 0; i < k; i++) {
      const t = ((i + random()) / k) * 3.2 * s,
        r = rand(0.02, 0.066) * s,
        u = x + 0.16 * t + 0.1 * sin(p + 3 * t),
        v = z + 0.08 * sin(2 * t + p);
      for (const a of [0, PI]) {
        const first = count();
        for (let j = 0; j <= 6; j++) {
          const e = a + 0.05 + (2.5 * j) / 6;
          for (const f of [1, 0.87 - 0.15 * sin((PI * j) / 6)])
            vertex(
              u + r * f * cos(e),
              y + t + 0.77 * r * f * sin(e),
              v - 0.64 * r * f * sin(e),
              a ? 0x7fb9ff : 0xf2fbff,
              a ? 1 : 1.8,
            );
          const b = first + 2 * j;
          if (j) quad(b - 2, b, b + 1, b - 1);
        }
      }
    }
  }

  // ---- Marine Cave mouths ------------------------------------------------
  // A dark throat inside three ruffled collars of ribbon coral. The western
  // mouth is a tall arch, the eastern one a low wide smile.
  function grotto({ x, z }, tall) {
    cell(x, z);
    const W = tall ? 0.92 : 1.08,
      H = tall ? 2 : 1.62,
      n = 171,
      seed = rand(0, 40),
      hue = tall ? turquoise : peach;
    const arch = (a, s, dz, c, gain, ruffle = 0, raise = 0) => {
      const ca = cos(a),
        sa = sin(a),
        f = sin(a * 15 + seed + 2.2 * noise(a * 2.4, seed)),
        lobe = 1 + 0.05 * noise(ca * 2 + seed, sa * 2, 1) + ruffle * 0.05 * f * (1 - 0.35 * sa);
      return vertex(
        x + W * s * lobe * sign(ca) * abs(ca) ** 0.78,
        max(-0.05, H * (1 + (s - 1) * 0.62) * lobe * abs(sa) ** 0.7 + raise - 0.05),
        z + dz + ruffle * 0.1 * f,
        c,
        gain * (1 + 0.3 * ruffle * f) * (ruffle ? 1 + 0.07 * cos(a * 48) : 1),
      );
    };
    const loft = (layers, collar = false) => {
      const rows = [];
      for (let i = 0; i < n; i++) {
        const a = (PI * i) / (n - 1);
        rows.push(
          layers.map(([s, dz, c, gain, ruffle, wild = 0]) => {
            const blot = noise(cos(a) * 3 * s + seed, sin(a) * 3 * s, dz * 2),
              shade = tint(c).clone();
            if (collar) {
              // Taller flutes on the west arch, broad paired lobes in the east.
              // Keep the hinge and the inner opening fixed.
              const crown = sin(a) ** 2;
              const petal = 0.5 + 0.5 * cos((tall ? 10 : 6) * a + 0.65 * sin(5 * a) + seed);
              const crest = smooth(ruffle, 0.3, 1.4);
              const fan = crown * smooth(crown, 0.22, 0.45) * crest * (0.07 + 0.19 * petal);
              // Spread the shoulders, easing back to the original crown height.
              const spread = fan * (1 - smooth(crown, 0.55, 0.9));
              const edge = tall ? 0xffdf83 : 0xffba83;
              shade.lerp(tint(edge), crest * (0.15 + 0.57 * petal));
              shade.lerp(tint(tall ? 0x143479 : 0x831953), (1 - crest) * 0.46);
              return arch(
                a,
                s + spread,
                dz + fan * 0.59,
                shade,
                gain * (0.87 + 0.18 * petal),
                ruffle,
                H * spread * 0.23,
              );
            }
            if (wild)
              shade.lerp(
                tint(blot > 0 ? rose : 0x1893ad),
                0.7 * smooth(abs(blot) + 0.4 * noise(a * 9, s * 9), 0.13, 0.3),
              );
            // Recess the brow under the frills without moving the back wall.
            const grain = noise(a * 4, s * 5 + seed);
            const relief =
              dz < -0.4 ? 0.3 * grain + 0.1 * sqrt(abs(sin(a * 6 + seed))) : 0.14 * grain - 0.13 * sin(a);
            return arch(
              a,
              s + wild * 0.13 * noise(a * 7 + seed, s * 6),
              dz + wild * relief,
              shade,
              gain * (1 + wild * (0.7 * noise(a * 14, s * 14) - 0.5 + 0.7 * sqrt(abs(sin(a * 6 + seed))))),
              ruffle,
            );
          }),
        );
      }
      skin(rows.reverse());
    };
    // Throat and rocky brow.
    loft(
      [
        [0.5, -1.62, ink, 0.2],
        [0.68, -1.3, ink, 0.5],
        [0.84, -0.9, 0x140f3a, 0.7],
        [0.93, -0.45, 0x2a1b56, 0.85],
        [0.99, 0.02, plum, 1.05],
        [1.05, 0.24, lilac, 1.1, 0.3, 0.3],
        [1.14, 0.3, shell, 1, 0.3, 0.5],
        [1.24, 0.2, mauve, 1, 0, 1],
        [1.38, 0.02, 0x7d64a8, 1, 0, 1],
        [1.46, -0.3, mauve, 0.9, 0, 1],
        [1.4, -0.8, plum, 0.9, 0, 1],
        [1.2, -1.5, plum, 0.8, 0, 1],
      ].map((l) => [...l.slice(0, 4), l[4] ?? 0, l[5] ?? 0]),
    );
    const back = [];
    for (let i = 0; i < n; i += 5) back.push(arch((PI * i) / (n - 1), 0.52, -1.6, ink, 0.15));
    const hub = vertex(x, 0.6, z - 1.7, ink, 0.1);
    for (let i = 1; i < back.length; i++) tri(hub, back[i - 1], back[i]);
    // Collars. Each is a sheet with thickness, frilled hardest at its lip.
    for (const [s, dz, size, h, m] of [
      [1.07, 0.2, 0.3, hue, 1],
      [1.22, 0.06, 0.36, tall ? lagoon : amber, 1.1],
      [1.36, -0.2, 0.42, hue, 1.1],
    ])
      loft(
        [
          [s - 0.02, dz - 0.1, h[0], 0.7, 0],
          [s + 0.03, dz + size * 0.35, h[1], 0.85, 0.35],
          [s + 0.1, dz + size * 0.75, h[2], 1, 0.9 * m],
          [s + 0.17, dz + size, h[2], 1.15, 1.35 * m],
          [s + 0.2, dz + size * 1.02, h[3], 1.3, 1.45 * m],
          [s + 0.22, dz + size * 0.96, h[3], 1.2, 1.4 * m],
          [s + 0.2, dz + size * 0.7, h[1], 0.9, 0.9 * m],
          [s + 0.12, dz + size * 0.2, h[0], 0.75, 0.3],
          [s + 0.06, dz - 0.16, h[0], 0.5, 0],
        ],
        true,
      );
    // Sun corals glow under the brow.
    for (const side of [-1, 1])
      for (let i = 0; i < 9; i++) {
        const a = PI / 2 + side * rand(0.75, 1.4),
          s = rand(0.95, 1.02),
          ca = cos(a),
          px = x + W * s * sign(ca) * abs(ca) ** 0.78,
          py = H * s * sin(a) ** 0.7 - 0.08,
          r = rand(0.045, 0.085);
        tube(
          [
            [px, py, z + 0.16, r * 0.6, 0xa8321c, 0.9],
            [px - 0.02 * side, py + 0.01, z + 0.3, r * 0.9, ember, 1.3],
            [px - 0.03 * side, py + 0.02, z + 0.37, r, gold, 1.9],
          ],
          9,
          false,
        );
        const k = count();
        for (let q = 0; q < 9; q++)
          vertex(
            px - 0.03 * side + r * cos((tau * q) / 9),
            py + 0.02 + r * sin((tau * q) / 9),
            z + 0.365,
            0xffd05e,
            1.9,
          );
        const e = vertex(px - 0.02 * side, py + 0.01, z + 0.3, 0x7c1f12, 0.8);
        for (let q = 0; q < 9; q++) tri(k + q, k + ((q + 1) % 9), e);
      }
  }
  doors.forEach((w, i) => grotto(w, i === 0));
  // Buttresses seat the collars in the terrace on either side.
  const taken = doors.map((w) => [w.x, w.z - 0.4, 1.9]);
  const claim = (x, z, r, pack = 1) => {
    if (taken.some(([u, v, s]) => (x - u) ** 2 + (z - v) ** 2 < (pack * (s + r)) ** 2)) return false;
    taken.push([x, z, r]);
    return true;
  };
  for (const [i, dx, dz, r, h, tiers] of [
    [0, 0.05, -2.65, 1.02, 2.95, 3],
    [1, 0, -2.6, 1.05, 2.5, 3],
    [0, -2.15, -0.95, 0.62, 2.1, 3],
    [0, 2.1, -1, 0.6, 1.8, 3],
    [0, -1.75, -2.7, 0.9, 3.5, 4],
    [0, 1.85, -2.8, 0.95, 4, 4],
    [1, -2.3, -0.95, 0.6, 1.6, 2],
    [1, 2.35, -0.95, 0.62, 1.9, 3],
    [1, -1.8, -2.6, 0.9, 2.9, 3],
    [1, 1.75, -2.8, 0.95, 3.5, 4],
  ]) {
    const x = doors[i].x + dx,
      z = doors[i].z + dz;
    pinnacle(x, z, r, h, tiers, { hue: pick([turquoise, lagoon, iris]) });
    taken.push([x, z, r]);
  }
  // The two loose rocks in the eastern channel.
  islands.forEach(([x, z], i) => {
    const top = pinnacle(x, z, 0.98, 0.72, 2, { hue: i ? peach : turquoise });
    whorl(x, z - 0.06, 0.36, 0.42, { y: top.y, hue: i ? turquoise : lagoon });
    for (const [dx, dz] of [
      [-0.66, 0.6],
      [0.7, 0.56],
    ])
      thumbs(x + dx, z + dz, 0.5, 5, undefined, 0);
  });

  // ---- Planting the rims -------------------------------------------------
  const footing = (x, z) =>
    abs(ground(x + 0.16, z) - ground(x - 0.16, z)) + abs(ground(x, z + 0.16) - ground(x, z - 0.16));
  for (const { q, line } of rims) {
    // Outermost row: long runs that nearly touch, their ends rolled up.
    for (let i = floor(rand(0, 12)); i < line.length - 14;) {
      const n = min(line.length - i, round(rand(14, 50))),
        part = line.slice(i, i + n);
      i += n + round(rand(2, q ? 16 : 11));
      const inset = rand(0.05, 0.16),
        path = resample(
          part.map(([x, z], k) => {
            const [nx, nz] = frame(part, k);
            return [x - nx * (inset + 0.05 * sin(k * 0.21)), z - nz * (inset + 0.05 * sin(k * 0.21))];
          }),
          near(...part[0]) > 8 ? 0.14 : 0.074,
          2,
        );
      if (path.length < 10 || path.some(([x, z]) => throat(x, z, 0.75))) continue;
      const [mx, mz] = path[path.length >> 1],
        far = near(mx, mz),
        hue = hueAt(mx, mz);
      const high = rand(0.3, 0.56) * (q > 2 ? 1.35 : 1) * (far > 8 ? 1.2 : 1),
        room = clearance(mx, mz) - ground(mx, mz);
      if (random() < 0.5 && room > 0.4) {
        const [nx, nz] = frame(path, path.length - 2),
          end = path.at(-1),
          before = path.length;
        scroll(path, random() < 0.5 ? 1 : -1, rand(0.18, 0.3));
        // Rolled ends stay on their own tread.
        const level = ground(end[0], end[1]);
        const bad = path.findIndex(([x, z], k) => k > before && abs(ground(x, z) - level) > 0.16);
        if (bad > 0) path.length = bad;
      }
      ribbon(path, high, { hue, lean: rand(0.05, 0.3) });
      claim(mx, mz, 0.22);
    }
    // Crusts and small sponges stud the lip between the ribbons.
    for (let i = 3; i < line.length - 3; i += round(rand(1, 4))) {
      const [x, z] = line[i],
        [nx, nz] = frame(line, i),
        o = rand(-0.16, 0.2),
        u = x + nx * o,
        v = z + nz * o;
      if (throat(u, v, 0.3) || near(x, z) > 8.5) continue;
      cell(u, v);
      pebble(
        u,
        ground(x - nx * 0.24, z - nz * 0.24) + 0.02 - 0.05 * max(0, o),
        v,
        rand(0.02, 0.075),
        pick([rose, shell, gold, 0x20b9cf, 0x8d6bd8, ember, lilac]),
      );
    }
    // Brackets: little shelves growing straight out of the cliff.
    for (let i = floor(rand(4, 20)); i < line.length - 12; i += round(rand(12, 40))) {
      const n = round(rand(5, 11)),
        [x, z] = line[i],
        [nx, nz] = frame(line, i);
      const top = ground(x - nx * 0.24, z - nz * 0.24),
        foot = ground(x + nx * 0.24, z + nz * 0.24);
      if (top - foot < 0.5 || nz < 0.3 || throat(x, z, 0.6)) continue;
      const hue = random() < 0.5 ? peach : random() < 0.6 ? amber : hueAt(x, z);
      for (let k = 0, m = 1 + floor(rand(0, 3)); k < m; k++) {
        const o = i + round(rand(-4, 4)),
          y = lerp(foot, top, clamp(0.3 + 0.22 * k + rand(-0.06, 0.06), 0, 0.84));
        const part = line.slice(max(0, o - (n >> 1)), o + (n >> 1) + 1).map(([u, v], q, l) => {
          const [a, b] = frame(line, clamp(o - (n >> 1) + q, 0, line.length - 1)),
            e = 0.1 + 0.07 * sin((PI * q) / (l.length - 1));
          return [u + a * e, v + b * e];
        });
        ribbon(resample(part, 0.045, 1), rand(0.24, 0.4), {
          hue,
          y,
          lean: 1.05,
          rise: 0.3,
          ruffle: 0.3,
          taper: 1,
          guard: false,
        });
      }
    }
    // Whorls, thumbs, whips and weed stand behind the rim.
    for (let i = 5; i < line.length - 5; i += round(rand(5, 13))) {
      const [x, z] = line[i],
        [nx, nz] = frame(line, i),
        o = rand(0.42, 0.92),
        u = x - nx * o,
        v = z - nz * o;
      if (!seen(u, v) || throat(u, v, 0.9) || footing(u, v) > 0.22 || brink(u, v) > -0.4) continue;
      const room = clearance(u, v, 0.15) - ground(u, v),
        k = random(),
        far = near(u, v) > 8.5;
      if (room < 0.16) continue;
      const r = min(rand(0.16, 0.42), 0.3 + room * 0.2);
      if (!claim(u, v, r * 0.9, 0.9)) continue;
      if (k < 0.33) whorl(u, v, r, min(room, rand(0.75, 1.1) * r + 0.1), { hue: hueAt(u, v) });
      else if (k < 0.5) thumbs(u, v, min(1.15, room * 1.3), far ? 6 : 11);
      else if (k < 0.6 && room > 0.55) whips(u, v, min(room * 0.95, rand(0.7, 1.5)), far ? 6 : 11);
      else if (k < 0.72 && room > 0.4) weed(u, v, min(room, rand(0.5, 1.4)), far ? 6 : 11);
      else if (k < 0.8 && r > 0.22) clam(u, v, min(0.34, r));
      else buttons(u, v, rand(0.18, 0.36), far ? 6 : 17);
    }
  }
  // Tread cover: more buttons, pebbles and short weed, thinning with distance.
  for (let k = 0; k < 5200; k++) {
    const x = rand(-6, 66),
      z = rand(-3, 42),
      d = inland(x, z),
      far = near(x, z);
    if (
      far > 11 ||
      d < 0.7 ||
      random() > 1.5 / (1 + 0.3 * d) ||
      throat(x, z, 0.8) ||
      isle(x, z) ||
      footing(x, z) > 0.2 ||
      brink(x, z) > -0.3
    )
      continue;
    if (!claim(x, z, 0.15, 0.9)) continue;
    const q = random(),
      room = clearance(x, z, 0.1) - ground(x, z),
      mat = noise(x * 0.5 + 80, z * 0.5);
    if (mat > 0.12) buttons(x, z, rand(0.14, 0.28), far > 7 ? 5 : 11);
    else if (q < 0.3 && room > 0.2) weed(x, z, min(room, rand(0.18, 0.5)), 6);
    else if (q < 0.5 && room > 0.2) thumbs(x, z, min(rand(0.35, 0.7), room * 1.4), 6);
    else if (q < 0.66 && room > 0.25)
      whorl(x, z, rand(0.12, 0.22), min(room, rand(0.14, 0.3)), { hue: hueAt(x, z) });
    else {
      cell(x, z);
      for (let i = 0; i < 6; i++) {
        const u = x + rand(-0.24, 0.24),
          v = z + rand(-0.24, 0.24);
        pebble(u, ground(u, v), v, rand(0.025, 0.09), pick([mauve, lilac, shell, rose, 0x2b93b4]));
      }
    }
  }
  // Layered silhouettes: tiered stacks well behind the basins.
  for (let k = 0; k < 900; k++) {
    const x = rand(-7, 64),
      z = rand(-4, 27),
      d = inland(x, z);
    if (d < 3.6 || !seen(x, z) || clearance(x, z, 1.2) < 7 || brink(x, z) > -1.4) continue;
    const r = rand(0.7, 1.35);
    if (taken.some(([u, v, s]) => s > 0.5 && (x - u) ** 2 + (z - v) ** 2 < (1.5 * (s + r)) ** 2)) continue;
    taken.push([x, z, r]);
    const y = ground(x, z),
      top = pinnacle(x, z, r, rand(1.4, 3.4) * sqrt(r), floor(rand(3, 6)), {
        y: y - 0.1,
        hue: hueAt(x, z),
        guard: false,
        far: true,
      });
    if (random() < 0.55) whorl(x, z, r * 0.5, r * 0.6, { y: top.y, hue: hueAt(x, z), guard: false });
    else whips(x, z, rand(0.9, 1.7), 9, undefined, top.y);
  }

  // ---- The foot of the walls ---------------------------------------------
  for (const [x, z] of floorTiles)
    for (const [dx, dz] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      if (swim(x + dx, z + dz)) continue;
      const place = (w, t) => [x + dx * w + dz * t, z + dz * w - dx * t];
      cell(x, z);
      for (let i = 0; i < 10; i++) {
        const [u, v] = place(rand(0.36, 0.66), rand(-0.55, 0.55));
        if (!throat(u, v, 0.2))
          pebble(
            u,
            0.01,
            v,
            rand(0.022, 0.1) * (random() < 0.1 ? 1.5 : 1),
            pick([mauve, 0x8b74b4, lilac, shell, rose, 0x2b93b4]),
          );
      }
      const [u, v] = place(rand(0.5, 0.6), rand(-0.42, 0.42)),
        q = random(),
        tallEnough = dz < 1;
      if (throat(u, v, 0.5)) continue;
      if (q < 0.3) weed(u, v, tallEnough ? rand(0.35, 0.9) : rand(0.2, 0.34), 8, 0);
      else if (q < 0.46) thumbs(u, v, tallEnough ? rand(0.45, 0.8) : 0.42, 7, undefined, 0);
      else if (q < 0.56) whorl(u, v, 0.17, 0.24, { y: 0, hue: hueAt(u, v), guard: false });
      else if (q < 0.72) buttons(u, v, 0.2, 9, 0.012);
    }

  // ---- Loose silt life and suspended snow --------------------------------
  for (const [x, z] of lanes) {
    if (mouth(x, z) < 1.2) continue;
    const edge = inland(x, z) > -0.9,
      light = sunlit(x, z);
    cell(x, z, 1);
    for (let i = 0, k = edge ? 9 : 4; i < k; i++) {
      const u = x + rand(-0.5, 0.5),
        v = z + rand(-0.5, 0.5),
        r = rand(0.01, 0.03),
        a = rand(0, tau),
        b = count();
      const c = pick([cream, 0xe58fb0, 0x3fb7cc, 0xffd9a0, 0x6d5a9a]);
      for (let q = 0; q < 5; q++)
        vertex(u + r * cos(a + (q * tau) / 5), 0.016, v + 0.7 * r * sin(a + (q * tau) / 5), c, 0.7);
      cap(b, vertex(u, 0.024 + 0.4 * r, v, c, 1.15), 5);
    }
    if (random() < (edge ? 0.22 : 0.08))
      scallop(x + rand(-0.35, 0.35), z + rand(-0.35, 0.35), rand(0.07, 0.12));
    if (random() < 0.04) star(x + rand(-0.3, 0.3), z + rand(-0.3, 0.3), rand(0.13, 0.2));
    cell(x, z, 1);
    for (let i = 0, k = 3 + round(7 * light); i < k; i++) {
      const y = rand(0.2, 3.6),
        u = x + rand(-0.6, 0.6) + 0.3 * y,
        v = z + rand(-0.5, 0.5) - 0.15 * y,
        r = rand(0.006, 0.018),
        b = count(),
        g = rand(0.7, 1.8);
      vertex(u - r, y, v, 0x9ddcff, g);
      vertex(u, y - 0.68 * r, v + 0.66 * r, 0xc8f0ff, g);
      vertex(u + r, y, v, 0x9ddcff, g);
      vertex(u, y + 0.88 * r, v - 0.78 * r, 0xffffff, g);
      quad(b, b + 1, b + 2, b + 3);
    }
  }
  for (const [x, y, z, s, k] of [
    [12.4, 0.5, 10.9, 0.9, 12],
    [18.7, 0.5, 9.9, 0.8, 9],
    [23.4, 0.3, 10.4, 0.7, 8],
    [5.3, 0.3, 14.6, 0.8, 9],
    [52.5, 0.9, 26.4, 0.7, 9],
    [50.4, 0.4, 20.6, 0.9, 11],
    [57.6, 0.3, 23.8, 0.8, 9],
    [48.6, 0.4, 29.9, 0.8, 9],
  ])
    bubbles(x, y, z, s, k);

  const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  for (const { kind, p, c, i, n } of cells.values()) {
    if (!i.length) continue;
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
    g.setIndex(i);
    g.computeVertexNormals();
    n.forEach((v, k) => g.attributes.normal.setXYZ(k, ...v));
    const m = new T.Mesh(g, material);
    m.userData.fieldMaterial = kind;
    m.castShadow = !kind;
    m.receiveShadow = true;
    root.add(m);
  }
}
