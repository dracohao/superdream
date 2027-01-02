// Underwater Route 129, the cobalt barrens. Urchins have grazed the reef back
// to pink coralline crust and bleached antler coral. Two sunlit basins, two
// possible Marine Cave mouths, and an old whale fall on the southern shelf.
export const name = "Underwater Route 129";
export const actors = {};

export default function route129(brush) {
  const { T, root, map, random } = brush;
  const { width, height, warps } = map;
  const { PI, sin, cos, abs, max, min, floor, round, hypot, sqrt, atan2, sign } = Math;
  const { lerp, clamp, smoothstep: smooth } = T.MathUtils;
  const tau = 2 * PI;
  const rand = (a, b) => lerp(a, b, random());
  const pick = (xs) => xs[floor(random() * xs.length)];

  // The seafloor below replaces the compiler's meadow and its grass apron.
  if (brush.terrain) brush.terrain = () => {};

  const lattice = Float32Array.from({ length: 8192 }, () => random() * 2 - 1);
  const fade = (t) => t * t * (3 - 2 * t);
  // Smooth value noise, about -.8 to .8.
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

  // Five-tile culling cells. Sand (kind 1) takes the field's fine grain and
  // casts no shadow; everything else goes through the sculpted material.
  const palette = new Map(),
    cells = new Map();
  function tint(c) {
    if (c.isColor) return c;
    if (!palette.has(c)) palette.set(c, new T.Color(c));
    return palette.get(c);
  }
  const mix = (a, b, t) => tint(a).clone().lerp(tint(b), t);
  let mesh;
  function cell(x, z, kind = 0) {
    const key = [floor((x + 0.5) / 5), floor((z + 0.5) / 5), kind].join();
    if (!cells.has(key)) cells.set(key, { kind, p: [], c: [], i: [], n: [] });
    return (mesh = cells.get(key));
  }
  const count = () => mesh.p.length / 3;
  function vertex(x, y, z, color, gain = 1) {
    const { r, g, b } = tint(color);
    mesh.c.push(gain * r, gain * g, gain * b);
    return mesh.p.push(x, y, z) / 3 - 1;
  }
  const tri = (a, b, c) => mesh.i.push(a, b, c);
  const quad = (a, b, c, d) => mesh.i.push(a, b, c, a, c, d);
  // Rings run from +x towards +z, listed bottom to top.
  function join(lo, hi, n) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      quad(lo + i, hi + i, hi + j, lo + j);
    }
  }
  function cap(ring, center, n) {
    for (let i = 0; i < n; i++) tri(ring + i, center, ring + ((i + 1) % n));
  }
  // A swept tube with its own frame: ribs, antlers, stalks and spines.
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
      const k = (0.7 * e[3]) / l;
      cap(
        start + (nodes.length - 1) * n,
        vertex(
          e[0] + k * (e[0] - f[0]),
          e[1] + k * (e[1] - f[1]),
          e[2] + k * (e[2] - f[2]),
          e[4],
          (e[5] ?? 1) * 1.1,
        ),
        n,
      );
    }
  }

  // ---- Collision ---------------------------------------------------------
  const swim = (x, z) => x >= 0 && z >= 0 && x < width && z < height && !map.solid(x, z);
  const lanes = [];
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      if (swim(x, z)) lanes.push([x, z]);
    }
  // Rounded distance to the edge of the swimmable floor, positive on rock.
  function shore(x, z, radius = 4) {
    const i = round(x),
      j = round(z),
      open = swim(i, j);
    let d = radius * radius;
    for (let v = j - radius; v <= j + radius; v++)
      for (let u = i - radius; u <= i + radius; u++) {
        if (open === swim(u, v)) continue;
        const dx = max(0, abs(u - x) - 0.5),
          dz = max(0, abs(v - z) - 0.5);
        d = min(d, dx * dx + dz * dz);
      }
    d = sqrt(d);
    return open ? -d : d;
  }
  // The warp cells themselves are open floor; measure from the cliff behind.
  const doors = warps.map(({ x, z }) => ({ x, z }));
  const mouth = (x, z) => min(...doors.map((w) => hypot((x - w.x) * 0.86, z - w.z + 0.3)));
  // Highest relief that keeps every swimmer north of it in the field camera.
  function clearance(x, z, r = 0, pad = 0.7) {
    for (let j = floor(z); j > z - 8; j--)
      for (let i = Math.ceil(x - r - pad); i <= x + r + pad; i++) {
        if (swim(i, j)) return max(0.1, 0.87 * (z - j - r) - 0.1);
      }
    return 7;
  }
  // The fog closes at thirteen tiles. Stop building a little beyond it.
  const reach = new Map();
  function seen(x, z) {
    const k = round(x) + 512 * round(z);
    if (!reach.has(k))
      reach.set(
        k,
        lanes.some(([i, j]) => abs(x - i) <= 14 && z - j >= -16 && z - j <= 9),
      );
    return reach.get(k);
  }

  // The two pale patches are the only places to surface.
  const windows = [
    [16.5, 15.5, 2.15],
    [42.5, 20.5, 2.15],
  ];
  const sunlit = (x, z) =>
    max(
      ...windows.map(
        ([u, v, r]) => 1 - smooth(hypot(x - u, z - v) + 0.22 * noise(x * 1.3, z * 1.3), r - 0.8, r + 0.75),
      ),
    );

  // ---- Palette -----------------------------------------------------------
  // Only plants are ordered green > blue > red: that mask makes them sway.
  const ink = 0x070b24,
    abyss = 0x121a52,
    navy = 0x1f2f86,
    cobalt = 0x2f58d8;
  const azure = 0x5d8df2,
    frost = 0xb9ccff,
    pink = 0xe77fb4;
  const bone = 0xfff1dc,
    gold = 0xffb02e,
    ember = 0xff6a2b;

  // The silt runs in under each arch, past the edge of the door tile.
  const sill = (x, z) =>
    max(
      ...doors.map(
        (w) =>
          (1 - smooth(abs(x - w.x), 1.15, 1.5)) * smooth(z - w.z, -2.6, -2.2) * (1 - smooth(z - w.z, 0.5, 1)),
      ),
    );
  const whale = (x, z) => x > 9.4 && x < 22.6 && z > 19.7 && z < 24;
  const throat = (x, z) => doors.some((w) => abs(x - w.x) < 1.5 && z < w.z + 0.6 && z > w.z - 2.6);
  // Daylight dies quickly behind the sill of either cave.
  const gloom = (x, z) =>
    max(
      ...doors.map(
        (w) =>
          (1 - smooth(abs(x - w.x), 0.95, 1.7)) *
          (1 - smooth(z - w.z, -0.35, 0.55)) *
          smooth(z - w.z, -3.4, -2.6),
      ),
    );

  // ---- Floor and shelves -------------------------------------------------
  // Long ripples comb the silt around the windows, with real low relief.
  function ripple(x, z) {
    const drift = noise(x * 0.31, z * 0.31) * 5 + 0.5 * noise(x * 1.1, z * 1.1);
    return 0.5 + 0.5 * sin(9.8 * z + 3.4 * x + drift * 1.5);
  }
  function sand(x, z, d) {
    d = min(d, -0.95 * sill(x, z));
    const broad = noise(x * 0.42, z * 0.47),
      fine = noise(x * 2.3, z * 2.7);
    const open = smooth(-d + 0.22 * fine + 0.3 * broad, 0.02, 1.25);
    const crest = ripple(x, z) ** 3;
    const light = sunlit(x, z);
    const c = mix(0x3a4a9c, 0x93a8dc, open);
    c.lerp(tint(0xe6d9d6), open * clamp(0.5 + 0.55 * broad, 0, 1));
    c.lerp(tint(0xfff2cf), light * 0.86);
    c.lerp(tint(0xffffff), crest * open * 0.34);
    // Grazed coralline crust breaks through where the silt is thin.
    c.lerp(tint(0xc77ab0), smooth(noise(x * 0.9 + 40, z * 0.9), 0.2, 0.62) * (1 - open) * 0.8);
    c.lerp(tint(ink), gloom(x, z) * 0.96);
    return c.multiplyScalar(
      (0.62 + 0.38 * max(gloom(x, z), smooth(-d, 0, 0.55))) *
        (0.94 + 0.16 * broad + 0.1 * fine + 0.3 * light - 0.12 * (1 - crest) * open),
    );
  }
  // Coral heads packed into the crust: distance to the nearest two centres.
  function heads(x, z) {
    let a = 9,
      b = 9;
    const i = floor(x),
      j = floor(z);
    for (let v = j - 1; v <= j + 1; v++)
      for (let u = i - 1; u <= i + 1; u++) {
        const k = (u * 197 + v * 3301) & 8191;
        const d = hypot(x - u - 0.5 - 0.42 * lattice[k], z - v - 0.5 - 0.42 * lattice[(k + 57) & 8191]);
        if (d < a) {
          b = a;
          a = d;
        } else if (d < b) b = d;
      }
    return [a, b - a];
  }
  // One height lattice for all of the rock, so benches, seams and normals
  // carry straight through the culling cells.
  const Q = 8,
    X0 = -2,
    Z0 = -13,
    NX = 64 * Q + 1,
    NZ = 47 * Q + 1;
  const relief = new Float32Array(NX * NZ),
    inland = new Float32Array(NX * NZ).fill(-1);
  const cleft = new Float32Array(NX * NZ);
  {
    let roof = new Float32Array(NX * NZ);
    for (let j = 0; j < NZ; j++)
      for (let i = 0; i < NX; i++) {
        const x = X0 - 0.5 + i / Q,
          z = Z0 - 0.5 + j / Q;
        roof[j * NX + i] = seen(x, z) ? min(4.2, clearance(x, z)) : 4.2;
      }
    // Soften jumps between neighbouring columns of the camera wedge.
    for (const step of [1, NX]) {
      const next = roof.slice();
      for (let k = 5 * step; k < roof.length - 5 * step; k++) {
        let sum = 0,
          low = 9;
        for (let q = -5; q <= 5; q++) {
          sum += roof[k + q * step];
          low = min(low, roof[k + q * step]);
        }
        next[k] = min(roof[k], 0.5 * low + (0.5 * sum) / 11);
      }
      roof = next;
    }
    for (let j = 0; j < NZ; j++)
      for (let i = 0; i < NX; i++) {
        const x = X0 - 0.5 + i / Q,
          z = Z0 - 0.5 + j / Q,
          k = j * NX + i;
        if (!seen(x, z) && !swim(round(x), round(z))) continue;
        const d = max(0, shore(x, z, 5));
        inland[k] = d;
        if (!d) continue;
        const n = noise(x * 0.37, z * 0.37),
          m = noise(x * 1.25, z * 1.25);
        const [near, gap] = heads(x * 1.45 + 0.4 * m, z * 1.45);
        const [, chip] = heads(x * 3.3, z * 3.3 + n);
        cleft[k] = smooth(gap, 0.02, 0.26) * (0.72 + 0.28 * smooth(chip, 0.02, 0.3));
        const high = roof[k] < 4 ? 0.72 * roof[k] : 3.6;
        const raw = min(high, 0.24 + 0.7 * d + 0.9 * n * smooth(d, 0.2, 2) + 0.22 * m);
        const step = 0.68,
          f = raw / step - floor(raw / step);
        let h = step * (floor(raw / step) + smooth(f, 0.42, 0.86));
        h += (0.2 * (1 - near * near) * cleft[k] + 0.05 * smooth(chip, 0, 0.3) - 0.06) * smooth(d, 0.1, 0.6);
        if (whale(x, z))
          h = lerp(h, 0.16 + 0.06 * m, smooth(min(x - 9.4, 22.6 - x, z - 19.7, (24 - z) * 0.6), 0, 0.7));
        if (throat(x, z)) h = 0;
        relief[k] = max(0.0, h) * smooth(d, 0, 0.36);
      }
  }
  const at = (x, z) =>
    clamp(round((z - Z0 + 0.5) * Q), 1, NZ - 2) * NX + clamp(round((x - X0 + 0.5) * Q), 1, NX - 2);
  const ground = (x, z) => relief[at(x, z)];
  function plain(id, nx, ny, nz) {
    const l = hypot(nx, ny, nz);
    mesh.n[id] = [nx / l, ny / l, nz / l];
    return id;
  }
  for (let z = Z0; z < 34; z++)
    for (let x = X0; x < 62; x++) {
      const wet = swim(x, z),
        row = [];
      if (!wet && !seen(x, z)) continue;
      cell(x, z, wet ? 1 : 0);
      const n = wet ? 11 : Q;
      for (let j = 0; j <= n; j++)
        for (let i = 0; i <= n; i++) {
          const u = x - 0.5 + i / n,
            v = z - 0.5 + j / n;
          let id;
          if (wet) {
            const d = shore(u, v, 3),
              e = 0.03,
              fall = 0.024 * smooth(-d, 0.12, 0.7);
            const h = ripple(u, v);
            id = plain(
              vertex(u, fall * h, v, sand(u, v, d)),
              (fall * (h - ripple(u + e, v))) / e,
              1,
              (fall * (h - ripple(u, v + e))) / e,
            );
          } else {
            const k = at(u, v),
              h = relief[k],
              d = max(0, inland[k]);
            const sx = ((relief[k - 1] - relief[k + 1]) * Q) / 2,
              sz = ((relief[k - NX] - relief[k + NX]) * Q) / 2;
            const flat = 1 / hypot(sx, 1, sz);
            const c = mix(0x1c2766, 0x4a63b8, smooth(flat, 0.45, 0.95));
            const patch = noise(u * 0.8 + 9, v * 0.8 - 4, h * 1.1) + 0.35 * noise(u * 3.1, v * 3.1, h * 4);
            const strata = 1 - 0.42 * (1 - flat) * (0.5 + 0.5 * cos(h * 17 + 5 * noise(u * 0.9, v * 0.9)));
            c.lerp(tint(0xd98fc0), 0.8 * smooth(patch, 0.1, 0.34) * smooth(flat, 0.4, 0.85));
            c.lerp(tint(0xc4cdf0), 0.75 * smooth(-patch, 0.08, 0.4) * smooth(flat, 0.72, 0.97));
            c.lerp(
              tint(0xf0b46a),
              0.6 * smooth(noise(u * 1.3 - 30, v * 1.3, h * 1.7), 0.34, 0.55) * flat ** 2,
            );
            // Fine blue marl in the hollow, with islands of crust at its edges.
            const basin = hypot((u - 15.7) / 6.6, (v - 21.35) / 1.58);
            c.lerp(tint(0x26316b), 0.84 * (1 - smooth(basin + 0.27 * patch, 0.55, 1.15)));
            c.lerp(tint(ink), 0.97 * gloom(u, v));
            const lit =
              strata *
              (0.36 + 0.64 * cleft[k]) *
              (0.7 + 0.3 * smooth(d, 0, 0.6)) *
              (0.95 + 0.34 * noise(u * 4, v * 4, h * 5));
            const silt = sill(u, v);
            if (silt) c.lerp(sand(u, v, 0), silt);
            id = plain(vertex(u, h, v, c, lerp(lit, 1, silt)), sx, 1, sz);
          }
          row.push(id);
          if (i && j) {
            const k = j * (n + 1) + i;
            quad(row[k - n - 2], row[k - 1], id, row[k - n - 1]);
          }
        }
    }

  // ---- Undercut bommies --------------------------------------------------
  // Stacked ledges of dead reef. Each one swells to a crusted shoulder over
  // a dark undercut, and deep surge grooves run down through the stack.
  const perches = [];
  function bommie(x, z, r, h, { ledges = 3, lean = 0, tip = 0.5, deep = false } = {}) {
    if (!deep) h = min(h, clearance(x, z, r * 0.8));
    if (h < 0.24) return;
    ledges = max(1, min(ledges, round(h / 0.5)));
    cell(x, z);
    const n = deep ? 16 : r > 0.8 ? 30 : 20,
      seed = rand(0, 60),
      turn = rand(0, tau);
    const grooves = pick([2, 3, 5]),
      oval = rand(0.72, 1.15),
      skew = rand(0, PI);
    const bands = [
      [0, 0.84, ink, 1],
      [0.2, 0.82, abyss, 1],
      [0.46, 0.92, navy, 1.05],
      [0.7, 1.03, cobalt, 1.05],
      [0.88, 1, azure, 1.05],
      [1, 0.86, frost, 0.9],
    ];
    const base = count();
    let rings = 0,
      topR = r,
      ox = 0,
      oz = 0;
    const put = (y, s, c, gain, warp) => {
      for (let i = 0; i < n; i++) {
        const a = turn + (tau * i) / n,
          ca = cos(a),
          sa = sin(a);
        const groove = -0.17 * max(0, cos(a * grooves + seed + y * 0.7)) ** 8;
        // Treads climb and drop around the rock instead of closing into rings.
        const slip =
          warp * (0.55 * noise(ca * 1.1 + seed + 9, sa * 1.1) + 0.16 * noise(ca * 3 + seed, sa * 3 + 5));
        const yy = max(-0.05, y + slip);
        let w =
          s *
          (1 +
            0.5 * noise(ca * 1.05 + seed, sa * 1.05, yy * 0.8 + seed) +
            0.2 * noise(ca * 2.7 + seed, sa * 2.7 + 7, yy * 2.1) +
            0.09 * noise(ca * 7, sa * 7 + seed, yy * 5) +
            groove);
        const e = w * (cos(a - skew) ** 2 * (oval - 1) + 1);
        let u, v;
        w = e;
        // Never let a ledge lean out over the swimmable floor.
        for (let k = 0; k < 8; k++, w *= 0.84) {
          u = x + w * ca + ox + lean * yy;
          v = z + w * sa + oz;
          if (deep || shore(u, v, 2) > -0.1) break;
        }
        const yv = deep ? yy : min(yy, clearance(u, v, 0, 0.25));
        const blotch = noise(u * 1.7 + seed, v * 1.7, yy * 1.7) + 0.3 * noise(u * 5, v * 5, yy * 5);
        const shade = tint(c).clone();
        if (c === azure || c === frost || c === cobalt) {
          shade.lerp(
            tint(blotch > 0 ? pink : c === frost ? 0xe9e4f2 : 0x3b56b4),
            smooth(abs(blotch), 0.06, 0.34) * 0.8,
          );
        }
        vertex(
          u,
          yv + 0.05 * r * noise(ca * 5 + seed, sa * 5, 5 * yy),
          v,
          shade,
          gain * (0.86 + 0.5 * noise(u * 4.1, v * 4.1, yy * 4)) * (1 + 2.2 * groove),
        );
      }
      if (rings) join(base + (rings - 1) * n, base + rings * n, n);
      rings++;
    };
    let y0 = 0;
    for (let k = 0; k < ledges; k++) {
      const env = r * lerp(1, tip, ledges > 1 ? k / (ledges - 1) : 0) * rand(0.82, 1.12);
      const y1 = k === ledges - 1 ? h : (h * (k + 1 + rand(-0.3, 0.3))) / ledges;
      if (k) {
        ox += r * rand(-0.17, 0.17);
        oz -= r * rand(0, 0.16);
      }
      for (const [t, s, c, gain] of bands) {
        if (deep && t === 0.2) continue;
        put(
          lerp(y0, y1, t) - (k ? 0 : 0.06 * (1 - t)),
          env * s,
          c,
          gain,
          min(0.5, h * 0.3) * (k ? 1 : t) * (k === ledges - 1 ? 1 - t * 0.75 : 1),
        );
      }
      topR = env;
      y0 = y1;
    }
    put(h + 0.02 * r, topR * 0.5, frost, 0.86, 0);
    const cx = x + ox + lean * h,
      cz = z + oz;
    cap(base + (rings - 1) * n, vertex(cx, h + 0.05 * r, cz, 0xa8b8f0, 0.9), n);
    if (!deep) perches.push({ x: cx, y: h, z: cz, r: topR, base: r });
  }

  // ---- Life --------------------------------------------------------------
  // Long-spined urchins: needle fans, five white dots and an orange eye.
  function urchin(x, y, z, r, tiltX = 0, tiltZ = 0) {
    cell(x, z);
    const n = 9,
      base = count(),
      hue = pick([0x3f6dff, 0x5a4bff, 0x2f8bff, 0x7a4dff]);
    for (const [s, h, c] of [
      [0.82, 0.1, ink],
      [1, 0.42, 0x111a52],
      [0.7, 0.8, 0x1c2b80],
    ]) {
      for (let i = 0; i < n; i++)
        vertex(x + r * s * cos((tau * i) / n), y + r * h, z + r * s * sin((tau * i) / n), c);
    }
    join(base, base + n, n);
    join(base + n, base + 2 * n, n);
    cap(base + 2 * n, vertex(x, y + 0.98 * r, z, 0x1c2b80), n);
    const spines = 46;
    for (let i = 0; i < spines; i++) {
      const h = 1 - (1.12 * (i + 0.5)) / spines,
        a = i * 2.39996 + rand(-0.16, 0.16);
      const s = sqrt(max(0, 1 - h * h));
      const dx = s * cos(a) + tiltX,
        dy = max(0.02, h) + 0.06,
        dz = s * sin(a) + tiltZ;
      const l = r * rand(1.9, 3.5) * (0.78 + 0.22 * s),
        w = r * 0.085;
      const px = x + dx * r * 0.8,
        py = y + r * (0.42 + 0.5 * h),
        pz = z + dz * r * 0.8;
      const k = count();
      vertex(px - w * sin(a), py, pz + w * cos(a), 0x141b5c);
      vertex(px + w * sin(a), py, pz - w * cos(a), 0x141b5c, 1.4);
      vertex(px, py + w * 1.5, pz, hue, 0.7);
      const tip = vertex(px + dx * l, py + dy * l, pz + dz * l, i % 5 ? hue : 0xdfe6ff, 1.9);
      tri(k, tip, k + 1);
      tri(k + 1, tip, k + 2);
      tri(k + 2, tip, k);
    }
    const eye = count();
    for (let i = 0; i < 6; i++)
      vertex(x + r * 0.24 * cos((tau * i) / 6), y + 1.02 * r, z + r * 0.24 * sin((tau * i) / 6), ember, 2.1);
    cap(eye, vertex(x, y + 1.16 * r, z, 0xffd27a, 2.2), 6);
  }

  // Bleached antler coral. Dead ivory with living cobalt tips.
  const antlers = [
    [0xc7b8c9, bone, 0x4f8dff],
    [0xb9aecb, 0xfff6ea, 0x8f6bff],
    [0xd2b3a6, 0xffeccb, 0x3fa0ff],
  ];
  function antler(x, y, z, s, hue = pick(antlers), stems = 6) {
    cell(x, z);
    function grow(px, py, pz, a, up, l, r, level) {
      const bend = rand(-0.35, 0.35),
        c = level === 2 ? hue[0] : hue[1];
      const mx = px + l * 0.5 * cos(a) * cos(up),
        my = py + l * 0.5 * sin(up),
        mz = pz + l * 0.5 * sin(a) * cos(up);
      const e = up + rand(0.1, 0.4),
        b = a + bend;
      const qx = mx + l * 0.5 * cos(b) * cos(e),
        qy = my + l * 0.5 * sin(e),
        qz = mz + l * 0.5 * sin(b) * cos(e);
      tube(
        [
          [px, py, pz, r, c, level === 2 ? 0.62 : 0.9],
          [mx, my, mz, r * 0.86, hue[1], 1.05],
          [qx, qy, qz, r * 0.62, level ? hue[1] : hue[2], level ? 1.25 : 1.75],
        ],
        level ? 5 : 4,
      );
      if (!level) return;
      const kids = level === 2 ? 3 : 2;
      for (let i = 0; i < kids; i++) {
        const f = i ? rand(0.35, 0.8) : 1;
        grow(
          lerp(mx, qx, f),
          lerp(my, qy, f),
          lerp(mz, qz, f),
          b + (i - (kids - 1) / 2) * rand(0.75, 1.15),
          clamp(e + rand(-0.35, 0.25), 0.25, 1.45),
          l * rand(0.56, 0.8),
          r * 0.68,
          level - 1,
        );
      }
    }
    const turn = rand(0, tau);
    for (let i = 0; i < stems; i++) {
      const a = turn + i * 2.4,
        k = 0.12 * s * sqrt(i);
      grow(
        x + k * cos(a),
        y - 0.05 * s,
        z + k * sin(a),
        a,
        rand(0.55, 1.2),
        s * rand(0.36, 0.5),
        0.062 * s,
        2,
      );
    }
  }
  function rubble(x, z, y = 0.012) {
    const a = rand(0, tau),
      l = rand(0.09, 0.24),
      r = rand(0.014, 0.028),
      c = pick([bone, 0xe9d8d8, 0xcdbfd8]);
    const dx = l * cos(a),
      dz = l * sin(a);
    tube(
      [
        [x - dx, y, z - dz, r, c, 0.8],
        [x + 0.1 * dz, y + r, z - 0.1 * dx, r, c, 1.05],
        [x + dx, y + 0.4 * r, z + dz, r * 0.6, c, 1.1],
      ],
      4,
    );
    if (random() < 0.55)
      tube(
        [
          [x, y + r * 0.5, z, r * 0.8, c],
          [x - 0.6 * dz + 0.3 * dx, y + 1.6 * r, z + 0.6 * dx + 0.3 * dz, r * 0.5, c, 1.15],
        ],
        4,
      );
  }

  // Table coral: a flaring stalk and a wide plate covered in short fingers.
  const tables = [
    [0x33407e, 0x6d9bff, 0xe6efff],
    [0x5a3560, 0xf08bbd, 0xffe3ee],
    [0x6a3b36, 0xffa35c, 0xffe9bd],
  ];
  function table(x, y, z, r, hue = pick(tables), rise = 0.5) {
    cell(x, z);
    const n = 26,
      turn = rand(0, tau),
      tx = rand(-0.1, 0.1),
      tz = rand(0.04, 0.16),
      base = count();
    const edge = Array.from(
      { length: n },
      (_, i) =>
        1 +
        0.2 * noise(3 + cos((tau * i) / n) * 1.7 + turn, sin((tau * i) / n) * 1.7) +
        (i % 2 ? 0.035 : -0.035),
    );
    [
      [0.2, -rise, hue[0], 0.7],
      [0.13, -0.45 * rise, hue[0], 0.75],
      [0.34, -0.12, hue[0], 0.62],
      [0.94, -0.012, hue[0], 0.95],
      [1, 0.022, hue[2], 1.6],
      [0.93, 0.052, hue[1], 1.15],
      [0.8, 0.046, hue[1], 0.82],
      [0.6, 0.034, hue[1], 1],
      [0.36, 0.024, hue[1], 0.78],
    ].forEach(([s, h, c, gain], j) => {
      for (let i = 0; i < n; i++) {
        const a = turn + (tau * i) / n,
          w = r * s * (s > 0.5 ? edge[i] : 1),
          u = w * cos(a),
          v = w * sin(a);
        const lobe = s > 0.5 ? edge[i] - 0.1 : 1;
        vertex(x + u, y + h * (j < 3 ? 1 : r) + (j > 2 ? tx * u - tz * v : 0), z + 0.88 * v, c, gain * lobe);
      }
      if (j) join(base + (j - 1) * n, base + j * n, n);
    });
    cap(base + 8 * n, vertex(x, y - 0.01, z, hue[1], 0.62), n);
    const buds = round(30 + 190 * r * r);
    for (let i = 0; i < buds; i++) {
      const a = i * 2.4 + turn,
        w = r * 0.92 * sqrt((i + 0.5) / buds),
        u = w * cos(a),
        v = w * sin(a);
      const g = rand(0.018, 0.031),
        h = rand(0.035, 0.072),
        k = count();
      const py = y + 0.03 * r + tx * u - tz * v;
      for (let q = 0; q < 4; q++)
        vertex(
          x + u + g * cos((q * PI) / 2),
          py - 0.01,
          z + 0.88 * v + g * sin((q * PI) / 2),
          mix(hue[0], hue[1], 0.55 + (0.45 * w) / r),
          0.95,
        );
      cap(
        k,
        vertex(x + u * 1.02, py + h, z + 0.9 * v, mix(hue[1], hue[2], 0.12 + 0.4 * (w / r) ** 3), 1.12),
        4,
      );
    }
  }

  // Brain coral: the folds are modelled, so caustics slide over real ridges.
  function brain(x, y, z, r, hue = [0x7d3a24, 0xffb638]) {
    cell(x, z);
    const n = 40,
      m = 13,
      base = count(),
      seed = rand(0, 50);
    for (let j = 0; j < m; j++)
      for (let i = 0; i < n; i++) {
        const e = -0.2 + (1.68 * j) / m,
          a = (tau * i) / n;
        const nx = cos(e) * cos(a),
          ny = sin(e),
          nz = cos(e) * sin(a);
        const field =
          noise(nx * 2.1 + seed, nz * 2.1, ny * 2.1) * 15 + noise(nx * 4 + seed, nz * 4, ny * 4) * 5;
        const fold = smooth(sin(field), -0.35, 0.5);
        const w = r * (0.93 + 0.1 * fold) * (1 + 0.1 * noise(nx + seed, nz, ny));
        vertex(
          x + w * nx,
          y + 0.78 * w * ny,
          z + w * nz,
          mix(hue[0], hue[1], 0.22 + 0.78 * fold),
          (0.78 + 0.5 * ny) * (0.75 + 0.5 * fold),
        );
      }
    for (let j = 1; j < m; j++) join(base + (j - 1) * n, base + j * n, n);
    cap(base + (m - 1) * n, vertex(x, y + 0.8 * r, z, hue[1], 1.1), n);
  }

  // Barrel sponges: ribbed outside, hollow, with a paler scalloped lip.
  function barrel(x, y, z, r, h, hue = [0x18246e, 0x3b6bff, 0xaed0ff], lean = 0) {
    cell(x, z);
    const n = r > 0.2 ? 28 : r > 0.1 ? 16 : 10,
      base = count(),
      turn = rand(0, tau);
    [
      [0.62, 0, 0, 0.8],
      [0.9, 0.28, 1, 0.62],
      [1.04, 0.6, 1, 0.9],
      [0.94, 0.9, 1, 1.15],
      [0.98, 1, 2, 1.4],
      [0.78, 0.985, 2, 1.15],
      [0.66, 0.8, 0, 1],
      [0.5, 0.34, 0, 0.32],
    ].forEach(([s, t, c, gain], j) => {
      for (let i = 0; i < n; i++) {
        const a = turn + (tau * i) / n,
          rib = j < 5 ? (i % 2 ? 0.06 : -0.06) : 0;
        const w = r * s * (1 + rib + 0.07 * sin(3 * a + turn));
        vertex(
          x + w * cos(a) + lean * t * h,
          y + h * t + (j === 4 || j === 5 ? 0.06 * r * cos(4 * a) : 0),
          z + w * sin(a),
          hue[c],
          gain * (1 + 4 * rib),
        );
      }
      if (j) join(base + (j - 1) * n, base + j * n, n);
    });
    cap(base + 7 * n, vertex(x + lean * 0.3 * h, y + 0.3 * h, z, ink, 0.6), n);
  }
  function sponges(x, y, z, s, hue) {
    const violet = [0x2a1660, 0x8a4dff, 0xe0c2ff],
      blue = [0x18246e, 0x3b6bff, 0xaed0ff];
    const c = hue ?? pick([violet, blue]);
    for (let i = 0, k = floor(rand(4, 8)); i < k; i++) {
      const a = i * 2.4,
        w = 0.13 * s * sqrt(i) * 1.6;
      if (shore(x + w * cos(a), z + w * sin(a), 2) < -0.24) continue;
      barrel(
        x + w * cos(a),
        y - 0.03,
        z + w * sin(a),
        s * rand(0.07, 0.12),
        s * rand(0.3, 0.86),
        c,
        0.3 * cos(a),
      );
    }
  }

  // Feather stars: ten curling arms with combed edges, perched in the current.
  function crinoid(
    x,
    y,
    z,
    s,
    hue = pick([
      [0x8f1f2e, 0xff4a2c, 0xffc13d],
      [0x8a4a10, 0xffb02e, 0xfff0a8],
    ]),
  ) {
    cell(x, z);
    const turn = rand(0, tau),
      arms = 13;
    for (let i = 0; i < arms; i++) {
      const a = turn + (tau * i) / arms,
        lift = i % 2 ? 1.2 : 0.72,
        l = s * rand(0.8, 1.1),
        ca = cos(a),
        sa = sin(a);
      const steps = 11;
      for (let j = 0; j <= steps; j++) {
        const t = j / steps,
          w = l * (t - 0.3 * t ** 3) * 0.8,
          h = l * lift * sin(t * 2.1) * 0.7 + 0.05 * s;
        const b = s * 0.17 * sin(PI * min(1, t * 0.93 + 0.07)) * (j % 2 ? 1 : 0.42);
        const c = mix(hue[0], hue[1], t * 1.4 > 1 ? 1 : t * 1.4);
        const px = x + w * ca,
          pz = z + w * sa,
          k = vertex(px - b * sa, y + h + 0.35 * b, pz + b * ca, hue[2], 1.7);
        vertex(px, y + h, pz, c, 1.3);
        vertex(px + b * sa, y + h + 0.35 * b, pz - b * ca, hue[2], 1.45);
        if (j) {
          quad(k - 3, k, k + 1, k - 2);
          quad(k - 2, k + 1, k + 2, k - 1);
        }
      }
    }
  }

  // The last giant kelp: floats at every leaf base, blades combing one way.
  function kelp(x, z, h, y = 0, away = 0) {
    cell(x, z);
    const phase = rand(0, tau),
      set = pick([
        [0x0f7a52, 0x2fd68c, 0xa4ffc4],
        [0x0c6f56, 0x22c79a, 0x86ffd0],
        [0x1a7f45, 0x54dc7e, 0xc0ffb0],
      ]);
    const stem = (t) => [
      x + 0.13 * h * sin(t * 2.6 + phase) * t,
      y + h * t,
      z + 0.09 * h * cos(t * 3.1 + phase) * t + away * t,
    ];
    tube(
      Array.from({ length: 9 }, (_, j) => [
        ...stem(j / 8),
        0.02 * (1.2 - (0.7 * j) / 8),
        set[0],
        0.8 + (0.5 * j) / 8,
      ]),
      5,
    );
    const leaves = round(h * 15);
    for (let i = 0; i < leaves; i++) {
      const t = 0.1 + (0.9 * (i + 0.4)) / leaves,
        [px, py, pz] = stem(t);
      const a = i * 2.4 + phase + 0.4 * sin(i) - 0.55 * sin(i * 2.4 + phase - 0.5),
        l = (0.3 + 0.34 * sin(PI * min(1, t * 1.05))) * rand(0.75, 1.25) * min(1.1, 0.5 + 0.28 * h);
      const ca = cos(a),
        sa = sin(a),
        w = 0.012 + l * 0.082,
        up = rand(0.7, 1.35) + 0.5 * t;
      tube(
        [
          [px, py, pz, 0.01, set[1]],
          [px + 0.04 * ca, py + 0.025, pz + 0.04 * sa, 0.023, set[2], 1.05],
          [px + 0.075 * ca, py + 0.05, pz + 0.075 * sa, 0.009, set[1]],
        ],
        5,
      );
      const n = 6;
      for (let j = 0; j <= n; j++) {
        const f = j / n,
          d = 0.07 + l * (f - 0.16 * f * f),
          b = w * sin(PI * (0.09 + 0.88 * f)) ** 0.6 * (1 - 0.25 * f);
        const q = py + 0.05 + l * (up * f - 0.8 * f * f) + 0.03 * sin(7 * f + i),
          wave = 0.28 * b * sin(8 * f + i);
        const c = f < 0.5 ? mix(set[0], set[1], 2 * f) : mix(set[1], set[2], 2 * f - 1),
          g = 0.82 + 0.55 * f * t + 0.12 * t;
        const k = vertex(px + d * ca - b * sa, q + wave, pz + d * sa + b * ca, c, g);
        vertex(px + d * ca, q - 0.3 * b, pz + d * sa, c, g * 1.3);
        vertex(px + d * ca + b * sa, q - wave, pz + d * sa - b * ca, c, g * 0.82);
        if (j) {
          quad(k - 3, k, k + 1, k - 2);
          quad(k - 2, k + 1, k + 2, k - 1);
        }
      }
    }
  }
  function sprig(x, z, s, y = 0) {
    cell(x, z);
    const turn = rand(0, tau),
      c = pick([0x1fa877, 0x2fbd7a, 0x25b590]);
    for (let i = 0; i < 6; i++) {
      const a = turn + i * 2.4,
        l = s * rand(0.6, 1.1),
        w = l * 0.1,
        ca = cos(a),
        sa = sin(a),
        k = count();
      for (let j = 0; j < 3; j++) {
        const t = j / 3,
          d = 0.03 + 0.34 * l * t * (1 + t),
          b = w * (1 - 0.35 * t * t);
        vertex(x + d * ca - b * sa, y + l * t, z + d * sa + b * ca, mix(0x0c5a45, c, t * 1.5), 0.9);
        vertex(x + d * ca + b * sa, y + l * t, z + d * sa - b * ca, mix(0x0c5a45, c, t * 1.5), 0.75);
        if (j) quad(k + 2 * j - 2, k + 2 * j, k + 2 * j + 1, k + 2 * j - 1);
      }
      tri(k + 4, vertex(x + 0.72 * l * ca, y + l * 0.94, z + 0.72 * l * sa, 0x9affc0, 1.25), k + 5);
    }
  }

  // Blue Linckia stars, five long soft fingers.
  function star(x, z, r, y = 0.02) {
    cell(x, z);
    const turn = rand(0, tau),
      c = pick([0x3d63ff, 0x3d63ff, 0xff7a35]);
    for (let i = 0; i < 5; i++) {
      const a = turn + (tau * i) / 5,
        b = a + rand(-0.35, 0.35);
      tube(
        [
          [x, y + 0.02, z, r * 0.3, c, 1.2],
          [x + 0.5 * r * cos(a), y + 0.02, z + 0.5 * r * sin(a), r * 0.2, c, 1.5],
          [
            x + 0.8 * r * cos(a) + 0.2 * r * cos(b),
            y,
            z + 0.8 * r * sin(a) + 0.2 * r * sin(b),
            r * 0.11,
            c,
            1.9,
          ],
        ],
        6,
      );
    }
  }
  function pebble(x, y, z, r, c) {
    const n = 7,
      base = count(),
      t = rand(0, tau),
      q = rand(0.6, 0.9);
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
  // Open crescents read as bubbles without any blending.
  function bubbles(x, y, z, s, k) {
    cell(x, z, 1);
    const p = rand(0, tau);
    for (let i = 0; i < k; i++) {
      const t = ((i + random()) / k) * 3.4 * s,
        r = rand(0.022, 0.075) * s;
      const u = x + 0.16 * t + 0.1 * sin(p + 3 * t),
        v = z + 0.08 * sin(2 * t + p);
      for (const a of [0, PI]) {
        const first = count();
        for (let j = 0; j <= 6; j++) {
          const e = a + 0.05 + (2.5 * j) / 6;
          for (const f of [1, 0.87 - 0.15 * sin((PI * j) / 6)]) {
            vertex(
              u + r * f * cos(e),
              y + t + 0.77 * r * f * sin(e),
              v - 0.64 * r * f * sin(e),
              a ? 0x7f9dff : 0xf2f7ff,
              a ? 1 : 1.8,
            );
          }
          const b = first + 2 * j;
          if (j) quad(b - 2, b, b + 1, b - 1);
        }
      }
    }
  }

  // ---- Marine Cave mouths ------------------------------------------------
  // Surf-worn throats under a heavy brow. The first is a tall cleft, the
  // second a low, broad overhang; both recede to black behind the door tile.
  function grotto({ x, z }, tall) {
    cell(x, z);
    const W = tall ? 1 : 1.24,
      H = tall ? 2.5 : 1.86,
      n = 37,
      base = count(),
      seed = rand(0, 40);
    const layers = [
      [0.6, -1.55, ink, 0.5],
      [0.74, -1.2, 0x0c1240, 0.7],
      [0.86, -0.78, 0x16206a, 0.9],
      [0.95, -0.36, 0x2a3fb2, 1],
      [0.985, -0.02, 0x5b86ff, 1.5],
      [1.06, 0.16, frost, 1.5],
      [1.2, 0.2, pink, 1.05],
      [1.3, 0.13, 0x4a70e0, 1],
      [1.42, -0.05, cobalt, 1.05],
      [1.54, -0.12, 0x3b57c4, 1],
      [1.68, -0.36, navy, 1.1],
      [1.95, -1.05, abyss, 1.2],
      [2.2, -1.9, abyss, 1],
    ];
    layers.forEach(([s, dz, c, gain], j) => {
      for (let i = 0; i < n; i++) {
        const a = (PI * i) / (n - 1),
          ca = cos(a),
          sa = sin(a);
        const lobes =
          1 + 0.1 * noise(ca * 2.2 + seed, sa * 2.2, 1.4) + 0.045 * cos(a * 14 + s * 5) * smooth(j, 2, 5);
        const px = x + W * s * lobes * sign(ca) * abs(ca) ** 0.8,
          py = H * (0.55 + 0.45 * s) * lobes * sa ** 0.72 - 0.06;
        const rib = 0.5 + 0.5 * cos(a * 14 + s * 5),
          rough = smooth(j, 5, 7);
        const blot = noise(px * 1.6 + seed, py * 1.6, s * 2) + 0.3 * noise(px * 5, py * 5, s * 6);
        const skin = tint(c).clone();
        if (j > 5) skin.lerp(tint(blot > 0 ? 0xd98fc0 : 0x9fb2ec), smooth(abs(blot), 0.06, 0.36) * 0.75);
        // Fluted mineral flowstone. The pink outer crust breaks over
        // narrow porcelain ridges, longer on the high northern arch.
        const flute = (0.5 + 0.5 * cos(a * (tall ? 22 : 16) + 1.6 * blot)) ** 2;
        const fold = smooth(j, 3, 5) * (1 - smooth(j, 8, 11)) * sa;
        skin.lerp(tint(tall ? 0x9ee4ff : 0xffb9ab), fold * flute);
        vertex(
          px + 0.16 * rough * noise(py * 3 + seed, s * 4, px),
          py + 0.22 * rough * noise(px * 2.4, s * 4 + seed),
          z +
            dz +
            fold * (0.015 + 0.21 * flute) -
            0.1 * sa +
            (0.12 + 0.3 * rough) * noise(ca * 4 + seed, sa * 4, s * 3),
          skin,
          gain * (0.78 + 0.38 * rib) * (1 + 0.5 * rough * noise(px * 4, py * 4, seed)),
        );
      }
      if (j)
        for (let i = 1; i < n; i++) {
          const a = base + (j - 1) * n + i,
            b = base + j * n + i;
          quad(a - 1, b - 1, b, a);
        }
    });
    const back = vertex(x, 0.8, z - 1.7, ink, 0.3);
    for (let i = 1; i < n; i++) tri(back, base + i - 1, base + i);
    // Hanging lances of mineral, and orange cup corals under the brow.
    for (let i = 5; i < n - 5; i++) {
      const a = (PI * i) / (n - 1),
        px = x + W * sign(cos(a)) * abs(cos(a)) ** 0.8 * 0.97,
        py = H * sin(a) ** 0.72 - 0.1;
      if (i % 2) {
        const l = rand(0.14, 0.4) * (tall ? 1.2 : 0.85);
        tube(
          [
            [px, py + 0.1, z - 0.1, 0.075, 0x5b86ff, 0.9],
            [px, py - l * 0.5, z - 0.08, 0.038, 0x86aaff, 1.3],
            [px + 0.01, py - l, z - 0.07, 0.008, 0xe6eeff, 2],
          ],
          6,
        );
      }
    }
    for (const side of [-1, 1])
      for (let i = 0; i < 11; i++) {
        const a = PI / 2 + side * rand(0.42, 1.32),
          s = rand(1.05, 1.3);
        const px = x + W * s * sign(cos(a)) * abs(cos(a)) ** 0.8,
          py = H * (0.55 + 0.45 * s) * sin(a) ** 0.72 - 0.06;
        const r = rand(0.05, 0.1);
        tube(
          [
            [px, py, z + 0.02, r * 0.6, 0xa8321c, 0.9],
            [px * 0.99 + x * 0.01, py + 0.03, z + 0.2, r * 0.9, ember, 1.4],
            [px * 0.98 + x * 0.02, py + 0.04, z + 0.27, r, gold, 2.1],
          ],
          8,
          false,
        );
        const k = count();
        for (let q = 0; q < 8; q++)
          vertex(
            px * 0.98 + x * 0.02 + r * cos((tau * q) / 8),
            py + 0.04 - r * sin((tau * q) / 8),
            z + 0.265,
            0xffc552,
            2.2,
          );
        cap(k, vertex(px, py + 0.03, z + 0.2, 0x7c1f12, 0.8), 8);
      }
  }
  doors.forEach((w, i) => grotto(w, i === 0));
  // Fallen blocks brace the jambs, a hand's breadth clear of the approach.
  doors.forEach(({ x, z }, i) => {
    const w = i ? 1.62 : 1.38;
    for (const s of [-1, 1]) {
      bommie(x + s * w, z + 0.02, 0.42, rand(0.5, 0.75), { ledges: 1, tip: 0.8 });
      bommie(x + s * (w + 0.6), z + 0.08, 0.36, rand(0.35, 0.5), { ledges: 1, tip: 0.8 });
      antler(x + s * (w + 0.1), i ? 1.5 : 1.9, z + 0.02, 0.5);
    }
  });
  // Shoulders of the brow, kept back from the approach tile.
  for (const [i, dx, dz, r, h, lean] of [
    [0, -2.35, -0.75, 1.02, 3.1, 0.04],
    [0, 2.4, -0.8, 1, 2.75, -0.05],
    [0, -1.3, -3.25, 1.25, 4.6, 0.03],
    [0, 1.2, -3.35, 1.3, 5.2, -0.02],
    [0, -3.7, -1.9, 1.2, 3.6, 0],
    [0, 3.9, -1.7, 1.15, 3.4, 0],
    [1, -2.45, -0.55, 0.95, 1.95, 0.04],
    [1, 2.6, -0.55, 0.95, 2.2, -0.05],
    [1, -1.2, -3, 1.1, 3.1, 0],
    [1, 1.45, -3.05, 1.1, 3.3, 0],
  ])
    bommie(doors[i].x + dx, doors[i].z + dz, r, h, { ledges: 4, lean, tip: 0.55 });

  // ---- Reef placement ----------------------------------------------------
  // Hand-set pieces reserve their own footing before the rocks are cast.
  const crown = [
    [27.1, 7.15, 1, 0],
    [25.7, 9.2, 0.78, 1],
    [23.75, 11.3, 1.05, 0],
    [21.4, 13.35, 0.7, 2],
  ];
  const vases = [
    [11.35, 13.6, 0.4, 0.95, 0],
    [12.35, 12.55, 0.3, 0.7, 1],
    [21.9, 16.5, 0.3, 0.5, 0],
    [10.9, 17.7, 0.36, 0.8, 0],
    [40.35, 16.5, 0.4, 1, 0],
    [46, 18.3, 0.4, 0.95, 1],
    [46.1, 21, 0.34, 0.72, 0],
    [45.75, 17.1, 0.28, 0.7, 0],
  ];
  const taken = doors.map((w) => [w.x, w.z - 0.6, 2.1]);
  for (const [x, z, r] of [...crown, ...vases]) taken.push([x, z, r * 1.05]);
  function settle(x, z, spread, deep) {
    if (!seen(x, z) || (!deep && mouth(x, z) < 2.7) || whale(x, z)) return;
    const d = shore(x, z, 6);
    const front = clearance(x, z) < 7;
    if (deep ? d < 2.4 || front : d < 0.3 || d > 2.4) return;
    const r = deep ? rand(1.1, 2.2) : min(d + 0.06, rand(0.4, front ? 0.72 : 1.4));
    if (taken.some(([u, v, s]) => (x - u) ** 2 + (z - v) ** 2 < (spread * (s + r)) ** 2)) return;
    taken.push([x, z, r]);
    const cluster = 1 + 0.55 * noise(x * 0.33 + 20, z * 0.33);
    bommie(
      x,
      z,
      r,
      min(clearance(x, z, r * 0.8), (0.75 + (deep ? 0.62 : 0.95) * d) * cluster * rand(0.75, 1.4)),
      { ledges: floor(rand(2, 5)), tip: rand(0.42, 0.8), lean: rand(-0.08, 0.08), deep: deep && d > 5 },
    );
  }
  for (let k = 0; k < 9; k++)
    for (const [x, z] of lanes) settle(x + rand(-2.4, 2.4), z + rand(-2.4, 2.4), 0.78);
  for (let k = 0; k < 2600; k++) settle(rand(-2, 60), rand(-12, 33), 0.92, true);

  // ---- Dressing on the ledges -------------------------------------------
  perches.forEach(({ x, y, z, r }) => {
    if (r < 0.2) return;
    const free = clearance(x, z, r) - y,
      k = random();
    const ring = (n, f) => {
      if (free < 0.22) return;
      for (let i = 0; i < n; i++) {
        const a = i * 2.4 + x,
          w = r * rand(0.15, 0.72);
        f(x + w * cos(a), y + 0.015, z + w * sin(a) * 0.8);
      }
    };
    if (free > 0.5 && k < 0.3) antler(x, y, z, min(1.15, r * 1.25), undefined, r > 0.5 ? 7 : 4);
    else if (free > 0.4 && k < 0.46) {
      const s = min(1.3, r * 1.35);
      if (free < 0.5 + 0.5 * s) return;
      table(x, y + 0.34, z, s, undefined, 0.4);
      if (s > 0.8 && free > 1.4) table(x + 0.4 * s, y + 0.68, z - 0.25 * s, s * 0.55, undefined, 0.5);
    } else if (free > 0.3 && k < 0.6 && r > 0.28)
      brain(
        x,
        y,
        z,
        min(0.34, r * 0.6),
        pick([
          [0x7d3a24, 0xffb638],
          [0x5a2a5e, 0xff86b8],
          [0x27337e, 0x86aaff],
        ]),
      );
    else if (free > 0.5 && k < 0.72) sponges(x, y, z, min(1.2, r * 1.4));
    if (k > 0.55 || k < 0.1) ring(r > 0.5 ? 4 : 2, (u, w, v) => urchin(u, w, v, rand(0.055, 0.1)));
    if (free > 0.5 && random() < 0.14) crinoid(x + 0.5 * r, y + 0.04, z + 0.35 * r, rand(0.3, 0.46));
  });

  // The foot of every wall: scree, urchin fronts, sprigs and lone survivors.
  for (const [x, z] of lanes)
    for (const [dx, dz] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      if (swim(x + dx, z + dz)) continue;
      const front = noise(x * 0.29 + 60, z * 0.29);
      const place = (w, t) => [x + dx * w + dz * t, z + dz * w - dx * t];
      cell(x, z);
      for (let i = 0; i < 9; i++) {
        const [u, v] = place(rand(0.3, 0.62), rand(-0.55, 0.55));
        if (mouth(u, v) < 1.5) continue;
        pebble(u, 0.01, v, rand(0.03, 0.14), pick([navy, cobalt, 0x6f86d8, 0xc874ac, 0xa9b7e8]));
      }
      for (let i = 0; i < 3; i++) {
        const [u, v] = place(rand(0.12, 0.46), rand(-0.5, 0.5));
        if (mouth(u, v) > 1.5) rubble(u, v);
      }
      if (front > -0.05)
        for (let i = 0, k = floor(rand(1, 4)); i < k; i++) {
          const [u, v] = place(rand(0.34, 0.6), rand(-0.5, 0.5));
          if (mouth(u, v) > 1.7) urchin(u, 0.02, v, rand(0.055, 0.105));
        }
      if (front < -0.02 && random() < 0.55) {
        const [u, v] = place(rand(0.4, 0.52), rand(-0.4, 0.4));
        if (mouth(u, v) > 1.8) {
          if (dz <= 0 && random() < 0.6) sponges(u, 0, v, rand(0.55, 0.95));
          else sprig(u, v, rand(0.2, 0.34));
        }
      }
      if (random() < 0.3) {
        const [u, v] = place(rand(0.2, 0.5), rand(-0.5, 0.5));
        if (mouth(u, v) > 1.5) sprig(u, v, rand(0.16, 0.3));
      }
    }
  // Kelp survives only where the walls shelter it, north and east of a lane.
  for (const [x, z, k, h] of [
    [23.45, 3.62, 3, 2.3],
    [29.5, 3.3, 4, 2.6],
    [22, 6.85, 3, 2.1],
    [18.4, 10.6, 4, 2.5],
    [14.6, 12.5, 3, 2.2],
    [11.2, 15.2, 4, 2.7],
    [30.25, 8, 3, 2.4],
    [28.6, 21.6, 3, 2.1],
    [36.6, 21.45, 3, 2],
    [39.4, 18.1, 3, 2.2],
    [44.6, 16.5, 4, 2.6],
    [46, 19.4, 3, 2.4],
    [41.4, 16.45, 3, 2.3],
  ])
    for (let i = 0; i < k; i++)
      kelp(x + rand(-0.42, 0.42), z + rand(-0.22, 0.12), h * rand(0.62, 1.05), 0, -0.12);

  // Seat a plate just above the highest rock under its rim.
  function seat(x, z, r, y = 0.3) {
    for (let a = 0; a < tau; a += 0.5)
      for (const f of [0.5, 1]) y = max(y, ground(x + f * r * cos(a), z + f * r * sin(a)) + 0.1);
    return y;
  }
  // Low cover over the grazed shelves, densest beside the swimmable floor.
  for (let k = 0; k < 5200; k++) {
    const x = rand(4, 58),
      z = rand(-6, 31);
    if (!seen(x, z)) continue;
    const south = clearance(x, z) < 7,
      d = shore(x, z, 7);
    if (
      d < 0.45 ||
      d > (south ? 6.9 : 4.6) ||
      random() > (south ? 2.6 : 1.25) / (d + 0.5) ||
      mouth(x, z) < 2.4 ||
      whale(x, z)
    )
      continue;
    if (taken.some(([u, v, s]) => (x - u) ** 2 + (z - v) ** 2 < (s * 0.8) ** 2)) continue;
    taken.push([x, z, 0.24]);
    const y = ground(x, z),
      room = clearance(x, z, 0.3) - y,
      belt = noise(x * 0.4 + 80, z * 0.4),
      q = random();
    if (abs(ground(x + 0.2, z) - ground(x - 0.2, z)) + abs(ground(x, z + 0.2) - ground(x, z - 0.2)) > 0.5)
      continue;
    if (belt > 0.16) q < 0.6 ? urchin(x, y, z, rand(0.05, 0.1)) : rubble(x, z, y + 0.02);
    else if (belt > -0.08) {
      if (q < 0.3 && room > 0.4) antler(x, y, z, rand(0.35, 0.72), undefined, 4);
      else if (q < 0.5)
        brain(
          x,
          y - 0.04,
          z,
          rand(0.12, 0.27),
          pick([
            [0x7d3a24, 0xffb638],
            [0x5a2a5e, 0xff86b8],
            [0x8a2f1c, 0xff8a4a],
          ]),
        );
      else {
        cell(x, z);
        for (let i = 0; i < 5; i++) rubble(x + rand(-0.3, 0.3), z + rand(-0.3, 0.3), y + rand(0.01, 0.07));
      }
    } else if (q < 0.22 && room > 0.45) {
      const r = rand(0.26, 0.52),
        top = seat(x, z, r, y + 0.16);
      if (top < y + room - 0.05) table(x, top, z, r, undefined, top - y + 0.05);
    } else if (q < 0.4 && room > 0.5) sponges(x, y, z, rand(0.4, 0.8));
    else if (q < 0.75) sprig(x, z, rand(0.18, 0.36), y);
    else {
      cell(x, z);
      for (let i = 0; i < 4; i++) {
        const u = x + rand(-0.25, 0.25),
          v = z + rand(-0.25, 0.25);
        pebble(u, ground(u, v), v, rand(0.04, 0.13), pick([cobalt, 0x8fa4e8, 0xd488bd]));
      }
    }
  }

  // ---- The dividing spur -------------------------------------------------
  // A broken colonnade of table corals crowns the ridge between the lanes.
  for (const [x, z, r, k] of crown) {
    const y = seat(x, z, r);
    if (y < clearance(x, z, r * 0.92) - 0.06) {
      table(x, y, z, r, tables[k], y);
      table(x - 0.62 * r, y * 0.66, z + 0.32 * r, r * 0.62, tables[k], y * 0.66);
    }
  }

  // ---- Whale fall --------------------------------------------------------
  // Wailord sound above this route. One lies here, its ribs over the shelf.
  {
    const spine = (t) => [
      lerp(13.7, 21.7, t),
      0.5 - 0.3 * t + 0.12 * sin(t * 5),
      20.95 - 0.34 * sin(t * 3.3),
    ];
    const stain = (g) => mix(bone, 0x9da6dc, g);
    const segments = 21;
    for (let i = 0; i < segments; i++) {
      const t = i / (segments - 1),
        [x, y, z] = spine(t),
        r = 0.17 * (1 - 0.62 * t) * (i % 2 ? 1.05 : 0.95);
      cell(x, z);
      const c = stain(0.15 + 0.4 * abs(noise(i * 0.7, 3)));
      tube(
        [
          [x - 0.13, y, z, r * 0.8, c, 0.7],
          [x - 0.1, y, z, r * 1.12, c, 1.15],
          [x, y, z, r * 0.86, c, 0.85],
          [x + 0.1, y, z, r * 1.12, c, 1.15],
          [x + 0.13, y, z, r * 0.75, c, 0.7],
        ],
        9,
      );
      // Expose the narrower mineralised discs between the centra.
      if (i) {
        const [u, v, w] = spine((i - 1) / (segments - 1));
        tube(
          [
            [u + 0.08, v, w, r * 0.68, bone],
            [x - 0.2, (y + v) / 2, (z + w) / 2, r * 0.56, 0xad88a3],
            [x - 0.08, y, z, r * 0.69, bone],
          ],
          7,
        );
      }
      const up = 0.36 - 0.2 * t;
      tube(
        [
          [x, y + r * 0.5, z, r * 0.5, c, 0.9],
          [x + 0.07, y + r + up * 0.6, z, r * 0.36, c, 1.15],
          [x + 0.13, y + r + up, z - 0.02, r * 0.2, 0xfffaf0, 1.4],
        ],
        5,
      );
      if (t > 0.52)
        for (const s of [-1, 1])
          tube(
            [
              [x, y, z, r * 0.4, c],
              [x + 0.1, y - 0.02, z + s * (0.44 - 0.34 * t), r * 0.22, c, 1.2],
            ],
            5,
          );
    }
    for (let i = 1; i < 11; i++)
      for (const s of [-1, 1]) {
        // One pair has fallen flat; the others keep a broken rhythm.
        const t = (0.5 * i) / 11,
          [x, y, z] = spine(t),
          big = sin(PI * (0.2 + (0.68 * i) / 11));
        const w = 0.82 * big * rand(0.92, 1.06),
          h = 0.52 * big,
          cut = (i === 4 && s > 0) || (i === 8 && s < 0) ? 0.5 : 1;
        cell(x, z);
        const nodes = [],
          c = stain(rand(0.05, 0.3));
        for (let j = 0; j <= 9; j++) {
          const f = (cut * j) / 9,
            a = f * 2.75;
          const px = x + 0.42 * f * f + 0.06 * sin(a),
            py = max(0.02, y + h * sin(min(a, 1.75) * 0.9 + 0.25) * (1 - 0.1 * f) - max(0, f - 0.42) * 1.62),
            pz = z + s * (0.1 + w * sin(min(1.62, a * 0.86)) - 0.26 * max(0, f - 0.62));
          nodes.push([px, py, pz, 0.062 * (1 - 0.52 * f), c, 0.78 + 0.5 * sin(a)]);
        }
        tube(nodes, 7);
      }
    // Skull: a long flattened rostrum, heavy brow and hollow orbit.
    cell(12.3, 21);
    const n = 28,
      base = count();
    const key = [
      [10.35, 0.03, 0.04, 0.03],
      [10.62, 0.09, 0.17, 0.1],
      [11.1, 0.17, 0.28, 0.15],
      [11.7, 0.26, 0.37, 0.22],
      [12.2, 0.36, 0.47, 0.31],
      [12.55, 0.46, 0.72, 0.42],
      [12.95, 0.54, 0.84, 0.52],
      [13.3, 0.55, 0.68, 0.5],
      [13.6, 0.52, 0.34, 0.32],
      [13.72, 0.5, 0.1, 0.1],
    ];
    const loft = [];
    for (let j = 0; j < key.length - 1; j++)
      for (let q = 0; q < 4; q++) loft.push(key[j].map((v, k) => lerp(v, key[j + 1][k], q / 4)));
    loft.push(key.at(-1));
    loft.forEach(([x, y, w, h], j) => {
      for (let i = 0; i < n; i++) {
        const a = (tau * i) / n,
          ca = cos(a),
          sa = sin(a),
          side = abs(sa);
        // Sunken cheeks, a raised nasal keel and a deep socket each side.
        const orbit = hypot((x - 12.8) / 0.3, (ca - 0.62) / 0.34);
        const socket = 1 - smooth(orbit, 0.6, 1.05);
        const cheek = 1 - smooth(hypot((x - 12.1) / 0.5, (ca - 0.5) / 0.45), 0.2, 1);
        const suture =
          (1 - smooth(abs(side - 0.42 - 0.05 * sin(x * 9)), 0.02, 0.11)) *
          smooth(ca, 0, 0.3) *
          (1 - smooth(x, 12.3, 12.6));
        const nose =
          (1 - smooth(hypot((x - 12.32) / 0.2, (side - 0.24) / 0.16), 0.5, 1)) * smooth(ca, 0, 0.4);
        // A bone-white orbital rim and a rusty band of mineral staining
        // follow the socket, fading out under the cheekbone.
        const brow = (1 - smooth(abs(orbit - 1.13), 0.04, 0.46)) * smooth(ca, 0.23, 0.75);
        const shrink = 1 + 0.14 * brow - 0.42 * socket - 0.1 * cheek - 0.07 * suture - 0.16 * nose;
        const v = 20.98 + w * shrink * sign(sa) * side ** 0.85;
        const q = max(
          -0.02,
          y + h * shrink * ca * (1 + 0.1 * (1 - smooth(side, 0, 0.3)) * smooth(ca, 0, 0.5)),
        );
        const c = mix(
          stain(0.08 + 0.34 * smooth(noise(x * 2.3, a * 1.6), -0.1, 0.5)),
          0x141a48,
          max(socket, nose * 0.95, suture * 0.5, cheek * 0.22),
        );
        c.lerp(tint(0xd98fc0), 0.6 * smooth(noise(x * 1.7 + 30, a * 1.4), 0.22, 0.5) * (1 - socket));
        c.lerp(tint(0xb96451), 0.58 * (1 - smooth(abs(orbit - 1.6), 0.07, 0.54)));
        c.lerp(tint(bone), brow);
        vertex(x, q, v, c, 0.76 + 0.46 * brow + 0.34 * ca + 0.07 * noise(x * 11, a * 4));
      }
      // Sections advance along +x, with ca up and sa to the south.
      if (j)
        for (let i = 0; i < n; i++) {
          const a = base + (j - 1) * n + i,
            b = a + n,
            k = ((i + 1) % n) - i;
          quad(a, a + k, b + k, b);
        }
    });
    for (const s of [-1, 1]) {
      const nodes = [];
      for (let j = 0; j <= 10; j++) {
        const t = j / 10;
        nodes.push([
          lerp(13.1, 10.05, t),
          0.1 + 0.06 * sin(t * PI),
          21 + s * (0.86 * sin(PI * (0.34 + 0.56 * t)) + 0.06),
          0.095 * (1 - 0.45 * t),
          stain(0.12),
          0.95 + 0.2 * t,
        ]);
      }
      tube(nodes, 8);
    }
    // Bone-eating fans, urchins and a feather star have claimed it.
    for (const t of [0.08, 0.23, 0.41, 0.63, 0.8]) {
      const [x, y, z] = spine(t);
      urchin(x + 0.1, max(0.05, y - 0.32), z + rand(0.35, 0.7), rand(0.07, 0.1));
    }
    for (const [x, z] of [
      [11.2, 21.85],
      [13.6, 22],
      [15.2, 22.05],
      [17.6, 21.9],
      [19.4, 21.5],
      [20.9, 21.35],
      [18.7, 20.3],
      [11.1, 20.2],
    ])
      urchin(x, ground(x, z), z, rand(0.07, 0.12));
    crinoid(13.42, 0.96, 20.75, 0.4, [0x8f1f2e, 0xff4a2c, 0xffc13d]);
    crinoid(18.05, 0.62, 20.85, 0.3);
    antler(20.3, 0.3, 21.9, 0.8);
    brain(10.4, 0.35, 21.9, 0.4);
    antler(9.5, 0.5, 20.6, 0.9);
  }

  // ---- The windows -------------------------------------------------------
  // Great barrels stand back from the light on the solid side of the shore.
  for (const [x, z, r, h, c] of vases) {
    if (swim(round(x), round(z))) continue;
    const k = c ? [0x2a1660, 0x8a4dff, 0xe0c2ff] : [0x18246e, 0x3b6bff, 0xaed0ff];
    const y = ground(x, z);
    barrel(x, y - 0.1, z, r, min(h, max(0.35, clearance(x, z, r) - y)), k);
  }

  // ---- Loose sand life and suspended silt --------------------------------
  for (const [x, z] of lanes) {
    if (mouth(x, z) < 1.4) continue;
    const d = -shore(x, z),
      edge = d < 0.9;
    cell(x, z, 1);
    for (let i = 0, k = edge ? 9 : 4; i < k; i++) {
      const u = x + rand(-0.5, 0.5),
        v = z + rand(-0.5, 0.5),
        r = rand(0.012, 0.035),
        a = rand(0, tau),
        b = count();
      const c = pick([bone, 0xd99ac4, 0x5b78d6, 0xffd9a0, 0x31448f]);
      for (let q = 0; q < 5; q++)
        vertex(u + r * cos(a + (q * tau) / 5), 0.014, v + 0.7 * r * sin(a + (q * tau) / 5), c, 0.7);
      cap(b, vertex(u, 0.02 + 0.4 * r, v, c, 1.2), 5);
    }
    if (random() < (edge ? 0.3 : 0.13)) {
      cell(x, z);
      rubble(x + rand(-0.4, 0.4), z + rand(-0.4, 0.4), 0.022);
    }
    if (random() < 0.045) star(x + rand(-0.3, 0.3), z + rand(-0.3, 0.3), rand(0.14, 0.23));
    cell(x, z, 1);
    // Marine snow thickens inside the two shafts of open sunlight.
    for (let i = 0, k = 2 + round(7 * sunlit(x, z)); i < k; i++) {
      const y = rand(0.2, 3.7),
        u = x + rand(-0.6, 0.6) + 0.3 * y,
        v = z + rand(-0.5, 0.5) - 0.15 * y,
        r = rand(0.006, 0.019),
        b = count();
      const g = rand(0.7, 1.8);
      vertex(u - r, y, v, 0x9db8ff, g);
      vertex(u, y - 0.68 * r, v + 0.66 * r, 0xc8d9ff, g);
      vertex(u + r, y, v, 0x9db8ff, g);
      vertex(u, y + 0.88 * r, v - 0.78 * r, 0xffffff, g);
      quad(b, b + 1, b + 2, b + 3);
    }
  }
  for (const [x, y, z, s, k] of [
    [24.1, 0.3, 3.3, 0.95, 13],
    [28.05, 0.2, 3.35, 0.8, 9],
    [30.4, 0.2, 21.4, 0.8, 10],
    [13.05, 0.9, 20.9, 0.7, 8],
    [11.4, 0.9, 13.6, 0.9, 12],
    [40.4, 0.8, 16.5, 0.9, 11],
    [22.9, 0.5, 12.2, 0.7, 8],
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
    // The seabed's own normals come from its height field, not the mesh cut.
    n.forEach((v, k) => g.attributes.normal.setXYZ(k, ...v));
    const m = new T.Mesh(g, material);
    m.userData.fieldMaterial = kind;
    m.castShadow = !kind;
    m.receiveShadow = true;
    root.add(m);
  }
}
