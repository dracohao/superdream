// Route 124. The swimmers, Roy's tube and all three shard balls are live objects.
export const name = "Route 124";
export const actors = {
  1: 2, // Spencer
  2: 3, // Roland
  3: 7, // Jenny
  4: 1, // Grace
  5: 2, // Chad
  9: 7, // Lila
  10: 8, // Roy
  11: 3, // Declan
  12: 1, // Isabella
};

// Trial: the sea and beaches come from shoreline.mjs, the reefs stay as they were.
export const shore = {
  kind: "beach",
  beyond: (x, z) => (z < 0 && x >= 0 && x < 80 ? true : undefined),
  sand: (map) => (x, z) =>
    [0, 0x17, 0x21].includes(map.behavior(x, z)) && !map.solid(x, z) && !map.water(x, z),
};

export default function route124(brush, coast) {
  const { T, root, map, random } = brush;
  const { width, height, tile, solid } = map;
  const { PI, sin, cos, abs, min, max, floor, round, hypot, sqrt } = Math;
  const tau = 2 * PI,
    smooth = T.MathUtils.smoothstep;
  const range = (a, b) => a + (b - a) * random();
  const jitter = (r) => range(-r, r);
  const pick = (a) => a[floor(random() * a.length)];
  const pigments = new Map();
  function color(c) {
    if (c.isColor) return c;
    if (!pigments.has(c)) pigments.set(c, new T.Color(c));
    return pigments.get(c);
  }
  const mix = (a, b, t) => color(a).clone().lerp(color(b), t);

  // The whole outdoor floor, including the apron, is ocean or emerged reef.
  // Don't scatter the meadow on the tops of stacks or through the wet sand.
  if (brush.terrain) brush.terrain = () => {};
  const door = map.warps.find((w) => w.to === "33.0");
  brush.buildings?.push([door.x, door.z]);

  // Keep the same five-tile culling units as the field pack. Material zero
  // lets the field vertex shader displace the cyan surface around a surfer.
  const cells = new Map();
  let cell;
  function at(x, z, kind = 0) {
    const key = floor((x + 0.5) / 5) + 64 * floor((z + 0.5) / 5) + 4096 * kind;
    if (!cells.has(key)) cells.set(key, { p: [], c: [], i: [], kind });
    cell = cells.get(key);
  }
  function point(x, y, z, c, k = 1) {
    const rgb = color(c);
    cell.c.push(k * rgb.r, k * rgb.g, k * rgb.b);
    return cell.p.push(x, y, z) / 3 - 1;
  }
  const tri = (a, b, c) => cell.i.push(a, b, c);
  const quad = (a, b, c, d) => cell.i.push(a, b, c, a, c, d);
  function band(a, b, n) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      quad(a + i, b + i, b + j, a + j);
    }
  }
  function cap(a, n, mid) {
    for (let i = 0; i < n; i++) tri(a + i, mid, a + ((i + 1) % n));
  }
  function fleck(x, y, z, w, d, angle, c) {
    const u = cos(angle),
      v = sin(angle);
    const q = point(x - u * w, y, z - v * w, c, 0.82);
    point(x - v * d - 0.22 * u * w, y, z + u * d - 0.22 * v * w, c);
    point(x + u * w, y, z + v * w, c, 0.89);
    point(x + v * d + 0.15 * u * w, y, z - u * d + 0.15 * v * w, c, 1.09);
    quad(q, q + 1, q + 2, q + 3);
  }

  const SEA = 0,
    DEEP = 1,
    SAND = 2,
    REEF = 3,
    HEADLAND = 4;
  const land = new Uint8Array(width * height);
  const stacks = [];
  const inside = (x, z) => x >= 0 && z >= 0 && x < width && z < height;
  const zone = (x, z) => (inside(x, z) ? land[x + z * width] : SEA);
  // Both rough-water metatiles have behaviour 12. The pale outer returns
  // of the beaches still have 15, as do the solid north faces of cliffs.
  const surf = new Set([
    0x170, 0x1a3, 0x1a4, 0x1ad, 0x1af, 0x1b5, 0x1b7, 0x1bd, 0x1be, 0x1bf, 0x213, 0x221, 0x222,
  ]);
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      const t = tile(x, z);
      let type = HEADLAND;
      if (t === 0x14e || t === 0x14f) type = DEEP;
      else if (t === 0x150 || t === 0x151 || t === 0x158 || t === 0x159 || t === 0x168 || t === 0x169) {
        type = REEF;
        if (t === 0x150 || t === 0x168) stacks.push([x + 0.5, z + 0.5]);
      } else if (!solid(x, z) && surf.has(t)) type = SEA;
      else if (
        t === 0x124 ||
        (t >= 0x186 && t <= 0x1ae) ||
        (abs(x - door.x) <= 3 && z >= door.z - 3 && z <= door.z)
      )
        type = SAND;
      land[x + z * width] = type;
    }

  // Distances to the two kinds of shore drive the shelf colour, local
  // chop, foam and planting. Interpolate across cell centres, including
  // a little space outside the navigable rectangle for the open horizon.
  const pad = 8,
    stride = width + pad * 2;
  function distanceField(test, margin = 0) {
    const d = new Float32Array(stride * (height + pad * 2)).fill(49);
    for (let z = -margin; z < height + margin; z++)
      for (let x = -margin; x < width + margin; x++) {
        if (!test(zone(x, z), x, z)) continue;
        for (let j = -6; j <= 6; j++)
          for (let i = -6; i <= 6; i++) {
            const k = x + i + pad + (z + j + pad) * stride;
            d[k] = min(d[k], i * i + j * j);
          }
      }
    for (let i = 0; i < d.length; i++) d[i] = sqrt(d[i]) - 0.5;
    return (x, z) => {
      const i = floor(x),
        j = floor(z);
      if (i <= -pad || j <= -pad || i >= width + pad - 1 || j >= height + pad - 1) return 6.5;
      const k = i + pad + (j + pad) * stride,
        u = x - i,
        v = z - j;
      return (
        (1 - v) * ((1 - u) * d[k] + u * d[k + 1]) + v * ((1 - u) * d[k + stride] + u * d[k + stride + 1])
      );
    };
  }
  const shore = distanceField((t) => t >= SAND);
  const beach = distanceField((t) => t === SAND);
  const water = distanceField((t) => t <= DEEP);
  const pool = distanceField((t) => t === DEEP);
  const rock = distanceField((t, x, z) => t === HEADLAND && solid(x, z));
  const bluff = distanceField((t) => t === HEADLAND);
  const bank = distanceField((t) => t !== HEADLAND, 1);
  const meadow = distanceField((t, x, z) => t === SAND && tile(x, z) === 0x124);

  // Walk exposed edges once around each shoal, keeping land to the right
  // at diagonal touches. Subdivision rounds each step without smoothing
  // away the narrow water between two islands.
  function outlines(type) {
    const lines = [],
      edges = new Map();
    function edge(x, z, dx, dz) {
      const k = z * (width + 1) + x;
      if (!edges.has(k)) edges.set(k, []);
      edges.get(k).push([dx, dz]);
    }
    for (let z = 0; z < height; z++)
      for (let x = 0; x < width; x++) {
        if (zone(x, z) !== type) continue;
        if (zone(x, z - 1) !== type) edge(x, z, 1, 0);
        if (zone(x + 1, z) !== type) edge(x + 1, z, 0, 1);
        if (zone(x, z + 1) !== type) edge(x + 1, z + 1, -1, 0);
        if (zone(x - 1, z) !== type) edge(x, z + 1, 0, -1);
      }
    while (edges.size) {
      const first = edges.keys().next().value;
      let x = first % (width + 1),
        z = floor(first / (width + 1)),
        k = first;
      let dx = 0,
        dz = 0,
        line = [];
      do {
        line.push([x - 0.5, z - 0.5]);
        const options = edges.get(k);
        const turn = options.findIndex(([u, v]) => u === -dz && v === dx);
        const step = options.splice(max(0, turn), 1)[0];
        dx = step[0];
        dz = step[1];
        if (!options.length) edges.delete(k);
        x += dx;
        z += dz;
        k = x + z * (width + 1);
      } while (k !== first);
      for (let pass = 0; pass < 2; pass++) {
        const fine = [];
        for (let i = 0; i < line.length; i++) {
          const [a, b] = line[i],
            [u, v] = line[(i + 1) % line.length];
          for (const t of [0.25, 0.75]) fine.push([a + (u - a) * t, b + (v - b) * t]);
        }
        line = fine;
      }
      lines.push(
        line.map(([x, z], i) => {
          const [a, b] = line[(i + line.length - 1) % line.length],
            [u, v] = line[(i + 1) % line.length];
          const len = hypot(u - a, v - b),
            nx = (v - b) / len,
            nz = (a - u) / len;
          const ripple = 0.046 * sin(5 * x + 3 * z) + 0.029 * cos(z * 7 - x * 4);
          return [x + nx * ripple, z + nz * ripple, nx, nz];
        }),
      );
    }
    return lines;
  }

  const swell = (x, z) =>
    0.46 * sin(2.64 * z + 0.98 * x + 1.3 * sin(0.71 * x - 0.25 * z)) +
    0.31 * cos(4.38 * z + 1.45 * x + sin(1.54 * x + z)) +
    0.21 * sin(8.22 * z - 1.7 * x);
  function tide(x, z) {
    return -0.014 + 0.009 * swell(x, z);
  }
  function sea(x, z) {
    const d = shore(x, z),
      wave = swell(x, z);
    const drift =
      0.47 * sin(0.46 * x + 0.31 * z + sin(0.63 * z)) +
      0.29 * cos(0.93 * z - 0.25 * x) +
      0.19 * cos(1.44 * x + 1.16 * z + wave);
    const grain = cos(x * 5.9 + z * 6.8) * sin(z * 9.2 - x * 4.8);
    const shelf = d + drift * 1.37 + 0.48 * wave + 0.11 * grain;
    const blue = mix(
      0x114da4,
      0x0c96d6,
      smooth(0.62 * drift + 0.26 * wave + 0.31 * cos(0.27 * x - 0.16 * z), -0.88, 0.62),
    );
    blue
      .lerp(color(0x16b3d5), 0.81 * (1 - smooth(shelf, 0.5, 5.7)))
      .lerp(color(0x27d9c6), 1 - smooth(shelf, -0.52, 2.6))
      .lerp(color(0x0d5c79), 0.88 * (1 - smooth(d + 0.09 * wave, 0, 0.75)))
      .lerp(color(0x88efd9), 1 - smooth(beach(x, z) + 0.15 * wave, 0.03, 1.64))
      .lerp(color(0x29aed2), 0.68 * (1 - smooth(pool(x, z), 0.12, 1.43)));
    return blue.multiplyScalar(0.96 + 0.12 * wave + 0.064 * grain + 0.09 * drift);
  }
  // Drop the apron below the neighbouring packs on all connected edges.
  // All shared edges have identical samples even in the sparse outer sea.
  for (let Z = 0; Z < 0; Z += 5)
    for (let X = -25; X < width + 25; X += 5) {
      const nx = X < 0 || X >= width ? 5 : 16;
      const nz = Z < -10 || Z >= height ? 5 : 16;
      if (Z < -10 || X < 0 || X >= width || Z >= height) at(floor(X / 15) * 15 + 7, floor(Z / 15) * 15 + 7);
      else at(X + 2, Z + 2);
      for (let j = 0; j <= nz; j++)
        for (let i = 0; i <= nx; i++) {
          const interior = i && i < nx && j && j < nz;
          const x = X - 0.5 + (5 * (i + (interior ? jitter(0.23) : 0))) / nx;
          const z = Z - 0.5 + (5 * (j + (interior ? jitter(0.23) : 0))) / nz;
          const drop = max(0, -0.5 - x, x - width + 0.5, z - height + 0.5);
          const y = tide(x, z) - 0.055 * smooth(drop, 0, 0.62);
          const q = point(x, y, z, sea(x, z));
          if (i && j) quad(q - nx - 2, q - 1, q, q - nx - 1);
        }
    }

  // The lip of a blue hole is a broken shelf. Each layer follows the
  // actual dive contour, including the tiny western and long eastern pools.
  // Maintain the surface at swimming height all the way over the drop.
  for (const line of outlines(DEEP)) {
    const n = line.length;
    const cx = line.reduce((v, p) => v + p[0], 0) / n;
    const cz = line.reduce((v, p) => v + p[1], 0) / n;
    const rx = round(max(...line.map(([x]) => abs(x - cx))) * 2) * 0.48;
    const rz = round(max(...line.map(([, z]) => abs(z - cz))) * 2) * 0.48;
    at(cx, cz);
    const phase = range(0, tau);
    function lip(i, r) {
      const t = (tau * i) / n;
      const [x, z] = line[i % n];
      const curl = (1 - r) * 0.48,
        u = x - cx,
        v = z - cz;
      // Hold the dark edge outside the last dive centre, inside the
      // diagonal surf cells. Shape the deeper shelves more freely.
      const rim = 0.18 + 0.82 / hypot(u / rx, v / rz) + 0.028 * sin(5 * t + phase) + 0.017 * cos(9 * t);
      const f = r * rim + min(1 - r, r) * (0.089 * sin(7 * t + phase) + 0.14 * cos(3 * t + phase));
      return [cx + f * (u - v * curl), cz + f * (v + u * curl)];
    }
    let last;
    for (const [r, hue] of [
      [1.15, null],
      [1.032, 0x42dfeb],
      [0.99, 0x147cae],
      [0.94, 0x0f599f],
      [0.8, 0x164785],
      [0.765, 0x157fc0],
      [0.704, 0x124296],
      [0.61, 0x133881],
      [0.52, 0x123176],
      [0.48, 0x1659aa],
      [0.414, 0x0b2767],
      [0.21, 0x132058],
    ]) {
      const start = cell.p.length / 3;
      for (let i = 0; i < n; i++) {
        const [x, z] = lip(i, r),
          a = (tau * i) / n;
        const dapples = 0.5 + 0.24 * sin(a * 5 + phase) + 0.19 * cos(a * 11 - 8 * r) + 0.065 * sin(i * 2.4);
        const c = hue ? mix(hue, 0x0a214f, 0.68 * dapples) : sea(x, z);
        point(x, 0.002, z, c, hue ? 0.72 + 0.51 * (1 - dapples) + jitter(0.09) : 1);
      }
      if (last !== undefined) band(last, start, n);
      last = start;
    }
    cap(last, n, point(cx, 0.002, cz, 0x091745));
    for (let i = 0; i < n; i++) {
      const [x, z] = lip(i, 1.02 + jitter(0.047)),
        [u, v] = lip(i + 1, 1.02);
      if (random() < 0.57)
        fleck(
          x,
          0.018,
          z,
          range(0.055, 0.18),
          range(0.012, 0.038),
          Math.atan2(v - z, u - x),
          pick([0x53cee1, 0xa7f9fd, 0x40b1d2]),
        );
    }
    // Pairs of rising air trails. Open white crescents, darker lower rim.
    for (const side of [-1, 1]) {
      const angle = phase + side * 1.8;
      for (let i = 0; i < 8; i++) {
        const x = cx + side * 0.44 * cos(angle) + jitter(0.21),
          z = cz + 0.5 * sin(angle) + jitter(0.28);
        const r = i === 0 ? 0.094 : range(0.012, 0.056);
        const q = cell.p.length / 3;
        for (let j = 0; j <= 7; j++) {
          const a = j * 0.71 - 0.29;
          const c = mix(0x2786b8, 0xadffee, max(0, cos(a + 0.76)));
          for (const k of [1, 0.72]) point(x + k * r * cos(a), 0.02, z + 0.88 * k * r * sin(a), c);
          if (j) quad(q + 2 * j - 2, q + 2 * j - 1, q + 2 * j + 1, q + 2 * j);
        }
      }
    }
    // Scattered caustic slivers drift across the shaft, leaving the
    // saturated dark centre readable from the far side of the screen.
    for (let j = 0; j < 13; j++) {
      const [x, z] = lip(floor(random() * n), range(0.39, 0.86));
      fleck(
        x,
        0.013,
        z,
        range(0.046, 0.26),
        range(0.009, 0.027),
        0.26 + jitter(0.08),
        pick([0x1c76b9, 0x2a6bb0, 0x3689bc]),
      );
    }
  }

  // Refracted plates, branching stag coral and the light leaking through
  // them. Keep their value close to the water, well below the white surf.
  function plates(x, z, w, hue) {
    const wash = sea(x, z);
    const shade = mix(wash, 0x07426c, 0.54),
      rim = mix(wash, hue, 0.42);
    for (let j = 0; j < 6; j++) {
      const r = w * range(0.23, 0.62),
        u = x + jitter(w * 0.83),
        v = z + jitter(w * 0.6);
      const a = range(0, tau),
        q = cell.p.length / 3;
      const col = mix(wash, hue, range(0.12, 0.34));
      for (let i = 0; i < 8; i++) {
        const t = a + (tau * i) / 8,
          b = range(0.75, 1.2) * r;
        const X = u + b * cos(t),
          Z = v + b * 0.74 * sin(t);
        point(X, -0.001 + j * 0.0015, Z, shade);
        point(X * 0.75 + u * 0.25 + 0.025, 0.0004 + j * 0.0015, Z * 0.75 + v * 0.25 - 0.021, rim);
      }
      const mid = point(u, 0.001 + j * 0.0015, v, col);
      for (let i = 0; i < 8; i++) {
        const s = q + 2 * i,
          t = q + 2 * ((i + 1) % 8);
        quad(s, s + 1, t + 1, t);
        tri(s + 1, mid, t + 1);
      }
    }
    for (let j = 0; j < 5; j++) {
      const t = j * 1.33 + 0.62 * x,
        r = w * range(0.46, 1.17);
      const u = x + r * cos(t),
        v = z + r * sin(t);
      fleck(x + 0.54 * r * cos(t), 0.011, z + 0.54 * r * sin(t), r * 0.58, 0.043, t, rim);
      for (const s of [-1, 1]) {
        const a = t + 0.74 * s,
          b = r * 0.38;
        fleck(u + 0.45 * b * cos(a), 0.012, v + 0.45 * b * sin(a), 0.56 * b, 0.033, a, rim);
        fleck(u + b * cos(a), 0.013, v + b * sin(a), 0.059, 0.037, a, mix(rim, wash, 0.26));
      }
    }
  }
  for (let i = 0; i < 0; i++) {
    const x = range(0.7, width - 1),
      z = range(0.7, height - 1);
    if (shore(x, z) < 0.37 || shore(x, z) > 2.62 || pool(x, z) < 1.26) continue;
    at(x, z);
    plates(x, z, range(0.32, 0.79), pick([0xafe8ae, 0x53b89d, 0x368fb5, 0xe1c49b, 0xfb8f80]));
  }

  // Profile across a curling whitecap. Make one long, dark upwind trough
  // and a much thinner sunward edge, then tear the lip into spindrift.
  function breaker(x, z, r, angle, size) {
    const u = cos(angle),
      v = sin(angle),
      phase = random() * tau;
    const base = sea(x, z),
      trough = mix(base, 0x063975, 0.57);
    const n = 8 + floor(r * 5);
    for (let j = 0; j <= n; j++) {
      const t = j / n,
        a = (t * 2 - 1) * r,
        k = sin(PI * t);
      const b = size * (0.129 * sin(4 * t + phase) + 0.044 * sin(12 * t + phase) + 0.021 * sin(43 * t));
      const h = 0.006 + 0.073 * k * size * (1 + 0.24 * sin(t * 11 + phase));
      const crest = 0.5 + 0.31 * cos(t * 16 + phase) + 0.18 * sin(t * 43 + phase);
      const foam = mix(base, 0xd7ffff, smooth(k * (0.4 + crest), 0.04, 0.6));
      const X = x + u * a - v * b,
        Z = z + v * a + u * b;
      const q = point(X + v * h * 3.1, -0.007, Z - u * h * 3.1, base);
      point(X + v * h * 1.63, 0.007 + h * 0.36, Z - u * h * 1.63, mix(base, 0x35c1e2, k * 0.78));
      point(X + v * h * 0.49, 0.007 + h * 0.85, Z - u * h * 0.49, mix(base, 0x52dce9, k));
      point(X, 0.007 + h, Z, foam);
      const lip = h * (0.35 + 0.85 * crest);
      point(X - v * lip, 0.008 + h * 0.92, Z + u * lip, foam, 1.09);
      point(X - v * (lip + 0.15 * h), 0.007 + h * 0.41, Z + u * (lip + 0.15 * h), trough);
      point(X - v * (lip + 1.24 * h), 0.001, Z + u * (lip + 1.24 * h), base);
      if (j) for (let i = 0; i < 6; i++) quad(q - 7 + i, q - 6 + i, q + 1 + i, q + i);
    }
    for (let j = 0; j < 6; j++) {
      const a = jitter(0.84) * r,
        b = jitter(0.27) * size;
      fleck(
        x + u * a - v * b,
        range(0.047, 0.103),
        z + v * a + u * b,
        range(0.016, 0.094) * size,
        range(0.012, 0.039),
        angle,
        pick([0x88e5ee, 0xe3fffe, 0x53cee3]),
      );
    }
  }
  for (let j = 0; j < 0; j++) {
    const x = range(0.35, width - 1),
      z = range(-15, height - 1);
    if (shore(x, z) < 0.29 || pool(x, z) < 0.67) continue;
    const a = 0.23 + 0.14 * sin(x * 0.29 - z * 0.34) + jitter(0.077);
    at(x, z);
    if (shore(x, z) > 1.32 && pool(x, z) > 1.23 && random() < 0.31)
      breaker(x, z, range(0.39, 1.31), a, range(0.52, 1.24));
    const c = sea(x, z);
    for (let k = 0; k < 7; k++) {
      const u = jitter(0.86),
        v = jitter(0.46);
      const X = x + u,
        Z = z + v + u * a;
      const glint = k === 0 && random() < 0.41;
      const hue = glint ? 0xd5ffff : mix(c, k % 4 ? 0xa6fffb : 0x0e5493, range(0.089, 0.39));
      const r = glint ? range(0.055, 0.133) : range(0.06, 0.32);
      fleck(X, range(0.009, 0.021), Z, r, range(0.009, 0.039), a + jitter(0.13), hue);
      if (glint) fleck(X, 0.023, Z, r * 0.73, 0.017, a + 1.46, hue);
    }
  }

  // Emerged rock has a cool, eroded foot and a bleached ledge under a
  // thin green cap. The enclosed patches of rock floor are left low.
  function ridge(x, z) {
    const w = 0.55 * sin(2.56 * x - 0.82 * z) + 0.32 * sin(5 * z + 1.87 * x) + 0.13 * cos(11 * x + 7 * z);
    const slope = smooth(-rock(x, z) + 0.119 * w, -0.06, 0.34);
    const mass = 0.62 + 0.39 * smooth(bank(x, z), 0.15, 1.6) + 0.18 * sin(0.88 * x + 0.62 * z);
    return 0.027 + slope * (mass + 0.19 * w);
  }
  function cliff(x, z) {
    const y = ridge(x, z),
      d = bank(x, z);
    const streak = 0.068 * sin(x * 4.2 + z * 2.7) + 0.042 * cos(z * 6.6 - x * 2);
    const h = y + streak,
      inner = smooth(d, 0.08, 0.62);
    const c = mix(0x275868, 0x936b56, smooth(h, 0.05, 0.35))
      .lerp(color(0xe7ae73), smooth(h, 0.32, 0.66))
      .lerp(color(0x658b46), smooth(h + 0.36 * inner, 0.6, 0.99))
      .lerp(color(0x97bb45), smooth(h, 1, 1.47))
      .lerp(color(0x76a748), inner * (1 - smooth(y, 0.04, 0.33)));
    const edge = min(x + 0.5, z + 0.5, width - 0.5 - x, height - 0.5 - z);
    const ground = y - 0.13 * (1 - smooth(d, -0.47, -0.03));
    point(
      x,
      -0.095 + (ground + 0.095) * smooth(edge, 0.06, 0.27),
      z,
      c,
      0.94 + streak + 0.08 * sin(17 * x + 9 * z),
    );
  }
  // Windblown grass on the heart of the crossing island, softening at
  // the sand road down to the second Surf launch (62,44).
  function dune(x, z) {
    const lane = min(abs(z - 40 - 0.29 * cos(x * 1.3)), hypot(x - 61.78, max(0, 40 - z)));
    const path = x < 66 ? smooth(lane, 0.36, 1.1) : smooth(hypot(x - 70, z - 48.4), 1, 1.8);
    const curl = 0.11 * sin(x * 4.4 + z * 3.7) + 0.09 * cos(x * 6.8 - z * 2.67);
    return path * (1 - smooth(meadow(x, z) + curl, -0.08, 0.93));
  }
  function strand(x, z) {
    const w = 0.36 * cos(x * 2.3 + z * 2.79) + 0.36 * sin(3.2 * z - 0.95 * x) + 0.28 * cos(6.1 * x - 4.9 * z);
    const d = water(x, z) - beach(x, z) + 0.13 * w,
      grass = dune(x, z);
    const c = mix(0x996454, 0xeeb776, smooth(d, -0.22, 0.48))
      .lerp(color(0xffdc97), smooth(d, 0.26, 1.22))
      .lerp(mix(0x71a748, 0xb2ce55, 0.58 + 0.38 * w), grass);
    const porch = hypot(max(0, abs(x - door.x - 0.5) - 1.93), max(0, abs(z - door.z + 1) - 1.34));
    point(
      x,
      0.017 + 0.006 * w - 0.089 * (1 - smooth(d, -0.45, 0.18)),
      z,
      c,
      (0.92 + 0.11 * w + 0.052 * sin(22 * x + 7 * z)) * (0.48 + 0.52 * smooth(porch, 0, 0.54)),
    );
  }
  // Reuse samples inside each draw. The lattice is perturbed in world
  // space so each adjoining patch has the same torn and scalloped edge.
  function relief(test, density, paint, kind) {
    for (let Z = 0; Z < height; Z += 5)
      for (let X = 0; X < width; X += 5) {
        const samples = new Map();
        function vertex(i, j) {
          const k = i + 1024 * j;
          if (samples.has(k)) return samples.get(k);
          const x = (i + 0.22 * sin(i * 72 + j * 1.47)) / density - 0.5;
          const z = (j + 0.22 * cos(i * 2.28 - j * 26)) / density - 0.5;
          const index = cell.p.length / 3;
          paint(x, z);
          samples.set(k, index);
          return index;
        }
        for (let z = Z; z < Z + 5; z++)
          for (let x = X; x < X + 5; x++) {
            if (test(x, z) > 1.02) continue;
            at(x, z, kind);
            for (let j = z * density; j < (z + 1) * density; j++) {
              for (let i = x * density; i < (x + 1) * density; i++) {
                quad(vertex(i, j), vertex(i, j + 1), vertex(i + 1, j + 1), vertex(i + 1, j));
              }
            }
          }
      }
  }
  relief(bluff, 5, cliff, 0);

  // Broken lace along the strand and around the volcanic shelves. Each
  // end tapers into loose pearls of foam instead of a continuous outline.
  function wash(line, type) {
    const n = line.length;
    for (let j = 0; j < n; j++) {
      const [x, z, nx, nz] = line[j];
      if (!inside(x + 0.52, z + 0.52) || zone(round(x + 0.32 * nx), round(z + 0.32 * nz)) > DEEP) continue;
      const [u, v, ax, az] = line[(j + 1) % n];
      const sand = type === SAND;
      at(x, z);
      const p = (sand ? 0.096 : 0.052) + 0.061 * sin(j * 0.77) + jitter(0.024);
      const q = (sand ? 0.12 : 0.07) + 0.063 * cos(j * 0.77) + jitter(0.03);
      const c = mix(0x58d6d8, 0xf1fff5, range(0.32, 0.98));
      if (random() < 0.88) {
        const a = point(x + nx * p, 0.023, z + nz * p, c);
        point(x + nx * (p + 0.078), 0.022, z + nz * (p + 0.078), 0x93f0e0);
        point(u + ax * (q + 0.066), 0.025, v + az * (q + 0.066), c);
        point(u + ax * q, 0.025, v + az * q, c);
        quad(a, a + 3, a + 2, a + 1);
      }
      const d = p + range(0.09, 0.27);
      fleck(x + nx * d, 0.025, z + nz * d, range(0.027, 0.139), range(0.013, 0.051), Math.atan2(nx, -nz), c);
    }
  }

  // Rounded but split basalt and limestone. Slumped crowns, projecting
  // bedding planes, tilted seams and pockets of moss vary with exposure.
  function stone(x, y, z, w, h, d, a, c, moss = false, n = 8) {
    const phase = random() * tau,
      slant = jitter(0.18),
      u = cos(a),
      v = sin(a);
    const foot = mix(c, 0x183849, 0.65),
      lit = mix(c, 0xffdf9e, 0.34);
    const top = moss ? pick([0x91b840, 0x739e3e, 0x92ad41]) : lit;
    const rings =
      h > 0.48
        ? [
            [-0.19, 0.86, foot],
            [0.29, 1, foot],
            [0.49, 0.93, c],
            [0.54, 0.84, mix(c, 0x5a4750, 0.41)],
            [0.61, 0.91, c],
            [0.88, 0.74, lit],
            [1, 0.51, top],
          ]
        : [
            [-0.3, 0.82, foot],
            [0.38, 1, c],
            [0.82, 0.77, c],
            [1, 0.38, top],
          ];
    const profile = [];
    for (let i = 0; i < n; i++) {
      const t = (tau * (i + jitter(0.127))) / n;
      const r = range(0.88, 1.09);
      profile.push([cos(t) * r, sin(t) * r, 0.081 * cos(t * 2 + phase) + slant * cos(t), range(0.81, 1.11)]);
    }
    let last;
    for (const [level, r, tint] of rings) {
      const base = cell.p.length / 3;
      for (const [dx, dz, tilt, k] of profile) {
        const X = w * (r * dx + level * 0.17),
          Z = d * r * dz;
        point(x + u * X - v * Z, y + h * (level + tilt * max(0, level)), z + v * X + u * Z, tint, k);
      }
      if (last !== undefined) band(last, base, n);
      last = base;
    }
    cap(last, n, point(x + 0.1 * w * u, y + h * 1.045, z + 0.1 * w * v, top));
  }

  // A tapered round stem between two points, also used for brasswork.
  const vec = (x, y, z) => new T.Vector3(x, y, z);
  function stem(p, q, r, s, c, tint = c, n = 6) {
    const start = vec(...p),
      axis = vec(...q)
        .sub(start)
        .normalize();
    const U = vec(0, 0, 1);
    if (abs(axis.z) > 0.9) U.set(0, 1, 0);
    U.cross(axis).normalize();
    const V = U.clone().cross(axis);
    const base = cell.p.length / 3;
    for (const [pos, size, col] of [
      [p, r, c],
      [q, s, tint],
    ]) {
      for (let i = 0; i < n; i++) {
        const a = (tau * i) / n,
          u = size * cos(a),
          v = size * sin(a);
        point(pos[0] + U.x * u + V.x * v, pos[1] + U.y * u + V.y * v, pos[2] + U.z * u + V.z * v, col);
      }
    }
    band(base, base + n, n);
    cap(base + n, n, point(...q, tint));
  }

  // Fold each leaf around a curved midrib. Wider pandanus clumps at the
  // waterline give way to split fronds on the sheltered island crowns.
  function rosette(x, y, z, r, flower = false, petal = 0xff5843) {
    const gold = random() < 0.46;
    const c = gold ? 0xbacc42 : 0x78c043;
    for (let i = 0; i < 11; i++) {
      const a = 2.4 * i + jitter(0.27),
        u = cos(a),
        v = sin(a);
      const len = r * range(0.61, 1.05) * (1 - i * 0.045);
      const h = r * (0.19 + i * 0.066) * range(0.74, 1.12);
      const w = r * range(0.1, 0.22);
      const q = point(x, y, z, 0x124845);
      const X = x + u * len * 0.47,
        Y = y + h * 0.86 + 0.13 * r,
        Z = z + v * len * 0.47;
      point(X - v * w, Y - 0.09 * r, Z + u * w, 0x28834c);
      point(X, Y, Z, mix(0x499e43, c, i / 15));
      point(X + v * w, Y - 0.09 * r, Z - u * w, 0x4b953f);
      point(x + len * u, y + h, z + len * v, c);
      tri(q, q + 1, q + 2);
      tri(q, q + 2, q + 3);
      tri(q + 1, q + 4, q + 2);
      tri(q + 2, q + 4, q + 3);
    }
    if (!flower) return;
    for (let j = 0; j < 3; j++) {
      const a = j * 2.21,
        X = x + cos(a) * r * 0.37,
        Z = z + sin(a) * r * 0.37,
        Y = y + r * range(0.64, 0.98);
      stem([x, y, z], [X, Y, Z], 0.014, 0.009, 0x2f8248, 0x8fb943, 4);
      const k = point(X, Y, Z, 0xffb62a);
      for (let i = 0; i < 5; i++) {
        const t = (tau * i) / 5,
          u = cos(t) * r * 0.23,
          v = sin(t) * r * 0.23;
        const q = point(X + u * 0.56 - v * 0.45, Y + r * 0.08, Z + v * 0.56 + u * 0.45, petal, 0.85);
        point(X + u, Y + r * 0.15, Z + v, mix(petal, 0xffdc93, 0.28));
        point(X + u * 0.56 + v * 0.45, Y + r * 0.08, Z + v * 0.56 - u * 0.45, petal);
        quad(k, q, q + 1, q + 2);
      }
    }
  }
  function palm(x, y, z, size, lean) {
    const trunk = (t) => [
      x + lean * (1.5 * t - 0.5 * t * t),
      y + size * (1.92 * t - 0.076),
      z + 0.16 * sin(PI * t),
    ];
    for (let i = 0; i < 11; i++) {
      const r = (i === 0 ? 0.19 : 0.118 - i * 0.0035) * size;
      stem(
        trunk(i / 11),
        trunk((i + 1) / 11),
        r,
        r * 0.79,
        i < 9 ? 0x845239 : 0x468146,
        i < 8 ? 0xd89a5d : 0x94b846,
        8,
      );
    }
    const [X, Y, Z] = trunk(1);
    for (let j = 0; j < 12; j++) {
      const a = j * 2.399 + jitter(0.24),
        u = cos(a),
        v = sin(a);
      const l = size * range(1.16, 1.68) * (1 - 0.028 * j);
      const lift = (0.48 + 0.058 * j) * size,
        bend = range(0.54, 0.97) * size;
      const c = pick([0x207954, 0x379749, 0x348546, 0x59a237]);
      const tip = pick([0x92c53d, 0xc9d445, 0x83c24c]);
      function frond(t, w, k) {
        const b = t * t * 0.22 * lean;
        return point(
          X + u * l * t - v * w + b,
          Y + lift * sin(2.12 * t) - bend * t * t - 0.54 * abs(w),
          Z + v * l * t + u * w,
          mix(c, tip, t),
          k,
        );
      }
      for (let i = 0; i < 9; i++) {
        const s = i / 9,
          t = (i + 1) / 9;
        const w = size * (0.023 + 0.218 * sin(PI * (s + 0.055))) * range(0.83, 1.15);
        const q = frond(s, 0, 1.18);
        frond(t, 0, 1.12);
        for (const side of [-1, 1]) {
          const k = side > 0 ? 0.95 : 0.72;
          const e = frond(s + 0.11, w * side, k);
          frond(t + 0.087, w * side * 0.9, k * 1.15);
          if (side < 0) quad(q, q + 1, e + 1, e);
          else quad(q, e, e + 1, q + 1);
        }
      }
    }
    for (const [u, v] of [
      [0.08, 0.09],
      [-0.1, 0.12],
      [0.07, -0.1],
    ])
      stone(X + u, Y - 0.21, Z + v, 0.12, 0.19, 0.115, 0, 0xd28e32, false, 6);
    rosette(x, y, z, size * 0.53, true);
  }

  const slate = [0x687780, 0x827876, 0x916e5b, 0x706969, 0x967865];
  const ochre = [0xb28766, 0xc99567, 0xa67e68, 0xb59a78];
  // The isolated 2x2 reefs can be approached from any direction. Keep a
  // low, wide silhouette here, especially just below Declan and Roland.
  for (const [x, z] of stacks) {
    const a = range(0, tau),
      h = range(0.55, 1.15);
    coast.rock({ x: x + 0.16 * cos(a), z: z + 0.16 * sin(a), h, r: 0.74, cap: random() < 0.4 ? 1 : 0 });
    for (let j = 0; j < 4; j++) {
      const t = a + (j * tau) / 4 + jitter(0.4),
        r = range(0.55, 0.72),
        w = range(0.2, 0.4);
      coast.rock({ x: x + r * cos(t), z: z + r * sin(t), h: w * range(0.8, 1.5), r: w });
    }
  }

  // Angular spurs cross the softer cliff surface. Bias the highest parts
  // towards the interior, keeping a sightline over every north shore.
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      if (zone(x, z) !== HEADLAND || !solid(x, z)) continue;
      at(x, z);
      const exposed = zone(x, z - 1) <= DEEP;
      const inner = bank(x, z) > 0.61;
      const h = ridge(x, z),
        size = inner ? 0.61 : 0.49;
      if (random() < 0.59) {
        const w = size * range(0.68, 1.03);
        const y = range(0.15, 0.36) * h;
        const H = max(0.31, h - y + range(-0.17, exposed ? 0.09 : inner ? 0.63 : 0.36));
        const cap = random() < 0.64;
        if (inner)
          stone(
            x + jitter(0.13),
            y,
            z + jitter(0.12),
            w,
            H,
            w * range(0.68, 1),
            range(0, tau),
            pick(ochre),
            cap,
          );
        else coast.rock({ x: x + jitter(0.13), z: z + jitter(0.12), h: y + H, r: w, cap: cap ? 1 : 0 });
      }
      if (random() < (exposed ? 0.17 : 0.46))
        rosette(x, h - 0.072, z, range(0.22, exposed ? 0.37 : 0.62), random() < 0.36);
      if (inner) continue;
      for (const [u, v] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        if (zone(x + u, z + v) > DEEP || !inside(x + u, z + v)) continue;
        for (let i = 0; i < 2; i++) {
          const d = range(0.3, 0.47),
            k = (i - 0.5) * 0.51 + jitter(0.11),
            w = range(0.19, 0.38);
          coast.rock({ x: x + u * d + v * k, z: z + v * d - u * k, h: range(0.19, 0.51), r: w });
        }
      }
    }
  // Lean in pairs over the water on the lee sides of the headlands.
  for (const [x, z, s, lean] of [
    [4, 10, 1.18, -0.6],
    [7, 15, 0.88, 0.44],
    [27, 10, 0.8, -0.53],
    [34, 14, 1.19, -0.41],
    [36, 15, 0.76, 0.32],
    [39, 12, 1.08, 0.61],
    [53, 11, 1.13, -0.61],
    [55, 13, 0.71, -0.44],
    [65, 4, 0.88, 0.41],
    [47, 20, 0.85, -0.63],
    [49, 21, 1.24, 0.55],
    [53, 22, 0.91, 0.61],
    [67, 28, 0.81, -0.46],
    [69, 30, 1.09, -0.51],
    [72, 34, 0.85, 0.26],
    [75, 39, 1.27, -0.38],
    [78, 40, 0.86, 0.53],
    [7, 36, 0.89, -0.47],
    [10, 38, 1.23, 0.52],
    [14, 39, 0.75, 0.22],
    [16, 53, 0.74, -0.53],
    [23, 53, 0.81, 0.41],
    [30, 49, 1.13, -0.63],
    [34, 50, 0.81, 0.39],
    [37, 52, 1.03, 0.54],
    [41, 65, 0.97, -0.54],
    [43, 68, 0.81, 0.56],
    [24, 64, 0.77, 0.29],
    [22, 72, 1.16, -0.52],
    [25, 73, 0.77, 0.4],
    [34, 75, 0.91, 0.15],
    [10, 77, 1.24, 0.51],
    [5, 78, 0.9, -0.32],
  ]) {
    if (zone(x, z) !== HEADLAND || !solid(x, z)) continue;
    at(x, z);
    palm(x, ridge(x, z) - 0.09, z, s, lean);
  }

  function shell(x, z, r, a, star) {
    const tint = star ? pick([0xfe8244, 0xe95d36]) : pick([0xffefd2, 0xffb394, 0xffdcaa]);
    const n = star ? 10 : 14,
      k = point(x, 0.045, z, tint, 1.13);
    for (let j = 0; j <= n; j++) {
      const t = a + ((star ? tau : 2.03) * j) / n;
      const l = r * (star && j % 2 ? 0.36 : 1);
      const y = star ? 0.026 : 0.036 + 0.009 * (j % 2);
      const q = point(x + l * cos(t), y, z + l * sin(t), tint, j % 2 ? 0.73 : 1.1);
      if (j) tri(k, q, q - 1);
    }
    if (star) fleck(x, 0.049, z, 0.024, 0.019, a, 0xffcf71);
  }
  function oats(x, z, r) {
    for (let j = 0; j < 8; j++) {
      const a = j * 2.4,
        u = cos(a),
        v = sin(a),
        h = r * range(0.48, 1.13);
      const w = r * range(0.088, 0.21),
        t = h * 0.76;
      const q = point(x - w * v, 0.015, z + w * u, 0x538644);
      point(x + w * v, 0.015, z - w * u, 0x367346);
      point(x + t * u + 0.021, 0.012 + h, z + t * v, pick([0xdcdb51, 0xbfd84e, 0x8ac044]));
      tri(q, q + 1, q + 2);
    }
  }
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      if (zone(x, z) !== SAND || solid(x, z)) continue;
      at(x, z);
      for (let j = 0; j < 24; j++) {
        const u = x + jitter(0.49),
          v = z + jitter(0.49),
          g = dune(u, v);
        const d = water(u, v);
        if (d < 0.09) continue;
        if (g > 0.32 && random() < g * 0.69) {
          oats(u, v, range(0.056, 0.168));
        } else if (j < 12) {
          const w = range(0.012, 0.066);
          fleck(u, 0.025, v, w, 0.63 * w, random() * PI, pick([0xd69968, 0xffdda0, 0xffe4ad, 0xe8b174]));
        }
        if (d < 0.65 && random() < 0.034) {
          const w = range(0.039, 0.115);
          stone(u, 0.013, v, w, w * 0.37, w * 0.72, j, pick([0xe2ab77, 0xb28060, 0xe9d095]), false, 5);
        }
      }
      if (random() < 0.19 && dune(x, z) < 0.25)
        shell(x + jitter(0.34), z + jitter(0.3), range(0.082, 0.186), random() * tau, random() < 0.42);
    }
  // Flowering sea purslane just inside the dune margins. Leave the
  // crossing, doorstep and each of the three collectible sites open.
  for (const [x, z] of [
    [57.6, 39.18],
    [59, 38.8],
    [61.83, 39.09],
    [62.7, 41.84],
    [60.7, 43.06],
    [58.13, 42.38],
    [57.52, 41.84],
    [68.1, 47.47],
    [74.19, 48.05],
  ]) {
    at(x, z);
    for (let j = 0; j < 4; j++)
      rosette(x + jitter(0.32), 0.012, z + jitter(0.23), range(0.12, 0.21), j % 2 === 0);
  }

  // The Diving Treasure Hunter's house. The four roof tiles along the
  // back are walkable. Keep the eaves tight and set the lantern forward.
  function cottage() {
    const X = door.x,
      Z = door.z;
    const pine = 0x673c31,
      teak = 0xa65e37,
      honey = 0xdd9054,
      gold = 0xffbc50;
    const cream = 0xffe5ac,
      ivory = 0xfff3ca,
      ink = 0x213451,
      blue = 0x14647a,
      teal = 0x1a9897;
    const tileRed = 0xb54032,
      shade = 0x782e35;
    const shards = [0xf03e38, 0x1eacfa, 0xfcb420, 0x2bd382];
    at(X, Z);
    // Pull in the rear slope over the north wall so the player stays
    // visible walking behind the house even at the front of row 45.
    const p = (x, y, z, c, k = 1) => point(X + x, y, Z + z + 0.36 * smooth(-z, 1.16, 2.43), c, k);
    const rod = (a, b, r, c, n = 7) =>
      stem([X + a[0], a[1], Z + a[2]], [X + b[0], b[1], Z + b[2]], r, r, c, c, n);
    // Painted joinery with a narrow bevel to catch the sun.
    function trim(x, y, z, w, h, d, c, r = 0.018) {
      const b = min(r, w * 0.23, h * 0.23, d * 0.23);
      let prev;
      for (const [dy, f, k] of [
        [-h / 2, b, 0.58],
        [-h / 2 + b, 0, 0.85],
        [h / 2 - b, 0, 1],
        [h / 2, b, 1.12],
      ]) {
        const a = w * 0.5 - f,
          e = d * 0.5 - f,
          q = cell.p.length / 3;
        for (const [u, v] of [
          [-a + b, -e],
          [a - b, -e],
          [a, -e + b],
          [a, e - b],
          [a - b, e],
          [-a + b, e],
          [-a, e - b],
          [-a, -e + b],
        ])
          p(x + u, y + dy, z + v, c, k);
        if (prev !== undefined) band(prev, q, 8);
        prev = q;
      }
      cap(prev, 8, p(x, y + h / 2, z, c, 1.12));
    }
    function hoop(x, y, z, r, t, c, n = 24) {
      const q = cell.p.length / 3;
      for (let i = 0; i < n; i++)
        for (let j = 0; j < 6; j++) {
          const a = (tau * i) / n,
            b = (tau * j) / 6,
            R = r + t * cos(b);
          p(x + R * cos(a), y + R * sin(a), z + t * sin(b), c, 0.85 + 0.15 * sin(b));
        }
      for (let i = 0; i < n; i++) band(q + i * 6, q + ((i + 1) % n) * 6, 6);
    }
    // Faceted crown glass with deep lower panes and a sliver of reflected sky.
    function glass(x, y, z, w, h) {
      trim(x, y, z, w + 0.074, h + 0.07, 0.071, ink);
      const q = p(x - w / 2, y - h / 2, z + 0.039, 0x46bcb7);
      p(x + w / 2, y - h / 2, z + 0.039, 0x80ded1);
      p(x + w / 2, y + h / 2, z + 0.039, 0x176083);
      p(x - w / 2, y + h / 2, z + 0.039, 0x18466c);
      quad(q, q + 1, q + 2, q + 3);
      for (const [side, sz] of [
        [-0.21, 0.053],
        [-0.035, 0.018],
      ]) {
        const u = x + side * w;
        const a = p(u - 0.22 * w, y - h * 0.33, z + 0.044, 0x58d1d0);
        p(u - 0.22 * w + sz, y - h * 0.33, z + 0.044, 0x98eddb);
        p(u + 0.22 * w + sz, y + h * 0.42, z + 0.044, 0xdbfff5);
        p(u + 0.22 * w, y + h * 0.42, z + 0.044, 0x98eced);
        quad(a, a + 1, a + 2, a + 3);
      }
      trim(x, y + 0.093, z + 0.053, w + 0.048, 0.039, 0.04, cream);
      trim(x, y, z + 0.054, 0.037, h + 0.067, 0.05, cream);
    }
    function gem(x, y, z, w, h, c) {
      const k = p(x, y, z + w * 0.54, c, 1.27);
      for (const [dx, dy, l] of [
        [0, h, 1.5],
        [-w, 0, 0.48],
        [0, -h, 0.74],
        [w, 0, 1.06],
      ])
        p(x + dx, y + dy, z, c, l);
      for (let i = 0; i < 4; i++) tri(k, k + 1 + i, k + 1 + ((i + 1) % 4));
    }
    trim(0.5, 0.144, -1.078, 3.94, 0.34, 2.79, 0x755343, 0.087);
    trim(0.5, 1.116, -1.097, 3.78, 1.91, 2.59, cream, 0.063);
    trim(0.5, 0.45, -1.081, 3.82, 0.35, 2.64, blue);
    trim(0.5, 0.627, -1.081, 3.89, 0.084, 2.72, teal);
    for (let i = 0; i < 6; i++) {
      trim(0.5, 0.766 + i * 0.192, -1.097, 3.808, 0.055, 2.627, 0xf4ca8b);
    }
    for (const x of [-1.34, 2.34]) {
      for (const z of [0.19, -2.34]) {
        trim(x, 1.11, z, 0.167, 1.93, 0.16, teak);
        for (const y of [0.32, 0.68, 1.83]) trim(x, y, z, 0.195, 0.086, 0.186, honey);
      }
      // Shuttered side lights and their top-hinged awnings.
      const u = x < 0 ? -1 : 1;
      for (const z of [-1.64, -0.53]) {
        trim(x + 0.079 * u, 1.18, z, 0.092, 0.98, 0.78, pine);
        trim(x + 0.129 * u, 1.18, z, 0.055, 0.84, 0.68, blue);
        for (let j = 0; j < 6; j++) trim(x + 0.183 * u, 0.828 + 0.131 * j, z, 0.075, 0.083, 0.67, teal);
        trim(x + 0.109 * u, 1.7, z, 0.28, 0.096, 0.89, ivory);
      }
    }
    trim(0.5, 1.933, -1.068, 3.97, 0.175, 2.816, pine);
    trim(0.5, 2.052, -1.055, 4.128, 0.11, 2.981, honey);
    trim(0.5, 2.096, -1.06, 4.19, 0.067, 3.01, cream);
    for (let i = 0; i < 11; i++) trim(-1.35 + i * 0.37, 1.872, 0.314, 0.103, 0.19, 0.209, teak);
    // Steep at the ridge, curving out into broad scalloped eaves.
    function roof(side, u, t, dy, c) {
      const x = 0.5 + u * (1.84 + 0.31 * t);
      const y = 3.272 - 1.36 * t + 0.213 * t * t + 0.108 * u * u * t * t;
      const z = -1.113 + side * t * (side > 0 ? 1.625 : 1.425);
      return p(x, y + dy, z, c);
    }
    for (const side of [-1, 1]) {
      const face = (a, b, c, d) => (side > 0 ? quad(a, b, c, d) : quad(d, c, b, a));
      for (let j = 0; j <= 8; j++)
        for (let i = 0; i <= 16; i++) {
          const q = roof(side, i / 8 - 1, j / 8, -0.047, shade);
          if (i && j) face(q - 18, q - 1, q, q - 17);
        }
      for (let row = 0; row < 8; row++) {
        const count = 15,
          offset = (row % 2) * 0.5;
        for (let i = 0; i < count + offset; i++) {
          const a = max(0, (i - offset) / count),
            b = min(1, (i + 1 - offset) / count);
          const clay = pick([0xd84c32, 0xdb5933, 0xc94831, 0xe76a3a, 0xd0522c]);
          const c = mix(clay, 0x912c3c, 0.31 * (1 - row / 8) + 0.09 * sin(i * 0.74 + row * 0.36));
          for (let j = 0; j < 4; j++)
            for (let k = 0; k < 5; k++) {
              const t = k / 4,
                curl = sin(t * PI);
              const u = 2 * (a + (b - a) * t) - 1;
              const v = (row + [0, 0.681, 0.92 + 0.15 * curl, 0.93 + 0.15 * curl][j]) / 8;
              const h = [-0.007, 0.021, 0.039, -0.027][j] + curl * 0.026;
              const q = roof(side, u, v, h, [shade, c, mix(c, 0xffac59, 0.21), tileRed][j]);
              if (k && j) face(q - 6, q - 1, q, q - 5);
            }
        }
      }
      for (const sign of [-1, 1]) {
        for (let j = 0; j <= 12; j++) {
          const t = j / 12;
          const q = roof(side, sign, t, -0.108, teak);
          roof(side, sign * 1.006, t, -0.013, cream);
          roof(side, sign * 0.992, t, 0.06, tileRed);
          roof(side, sign * 0.957, t, 0.053, 0xf7924d);
          if (j)
            for (let k = 0; k < 3; k++) {
              if (sign * side > 0) quad(q + k - 4, q + k, q + k + 1, q + k - 3);
              else quad(q + k - 3, q + k + 1, q + k, q + k - 4);
            }
        }
      }
    }
    for (const s of [-1, 1]) {
      const k = p(0.5 + 1.82 * s, 3.27, -1.113, cream);
      p(0.5 + 1.82 * s, 2, -2.386, honey);
      p(0.5 + 1.82 * s, 2, 0.264, honey);
      if (s > 0) tri(k, k + 2, k + 1);
      else tri(k, k + 1, k + 2);
      for (let j = -2; j <= 2; j++)
        trim(0.5 + s * 1.843, 2.365, -1.113 + j * 0.137, 0.057, 0.46 - 0.097 * abs(j), 0.091, blue);
    }
    rod([-1.39, 3.292, -1.113], [2.38, 3.292, -1.113], 0.093, tileRed, 12);
    for (let i = 0; i < 13; i++) {
      const x = -1.34 + i * 0.303;
      rod([x, 3.29, -1.113], [x + 0.044, 3.29, -1.113], 0.101, 0xf49250, 12);
    }
    // A shell-shaped roof light over the sea-glass bay. Sweep the panes
    // up the pitch from one hinge, sinking the rolled rim into the tiles.
    const ribs = 7,
      steps = ribs * 4;
    const hinge = roof(1, 0.85 / 2.1, 0.84, 0.125, gold);
    const pin = roof(1, 0.85 / 2.1, 0.84, -0.04, pine);
    const feet = [pin, pin];
    let last;
    for (const [r, lift, tint] of [
      [0.06, 0.13, gold],
      [0.19, 0.18, ivory],
      [0.24, 0.17, blue],
      [0.56, 0.2, 0x199eac],
      [0.87, 0.12, 0x8ae8cf],
      [0.91, 0.126, ink],
      [0.945, 0.15, ivory],
      [1, 0.125, gold],
      [1, -0.04, pine],
    ]) {
      const start = cell.p.length / 3;
      for (let i = 0; i <= steps; i++) {
        const a = 2.26 * (i / steps - 0.5),
          flute = sin((PI * (i % 4)) / 4);
        const reach = r * (0.85 + 0.063 * flute - 0.18 * a * a);
        const t = 0.84 - (reach * cos(a)) / 1.86;
        const u = (0.85 + reach * sin(a)) / (1.84 + 0.31 * t);
        const brass = i % 4 === 0 && r >= 0.24 && r <= 0.91;
        roof(1, u, t, lift + 0.052 * flute * r, brass ? gold : tint);
      }
      for (let i = 0; i < steps; i++) {
        if (last === undefined) tri(hinge, start + i + 1, start + i);
        else quad(last + i, last + i + 1, start + i + 1, start + i);
      }
      // Connect each exposed side to a skirt buried in the clay.
      if (lift > 0)
        for (const side of [0, 1]) {
          const i = side * steps,
            edge = start + i,
            prior = last === undefined ? hinge : last + i;
          const [x, y, z] = cell.p.slice(3 * edge, 3 * edge + 3);
          const foot = point(x, y - lift - 0.04, z, pine);
          if (side) quad(prior, feet[side], foot, edge);
          else quad(prior, edge, foot, feet[side]);
          feet[side] = foot;
        }
      last = start;
    }
    // Octagonal lookout lantern, patinated copper cap and swallowtail.
    const lx = -0.74,
      lz = -0.83;
    let prev;
    for (const [h, r, c] of [
      [2.68, 0.504, pine],
      [3.29, 0.491, teak],
      [3.34, 0.534, gold],
      [3.41, 0.48, ink],
      [3.44, 0.432, 0x246783],
      [3.86, 0.432, 0x9bf8e4],
      [3.89, 0.549, ink],
      [3.954, 0.58, 0x298987],
      [4.085, 0.36, teal],
      [4.22, 0.18, blue],
      [4.289, 0.049, gold],
    ]) {
      const q = cell.p.length / 3;
      for (let j = 0; j < 8; j++) {
        const a = (tau * (j + 0.5)) / 8;
        p(lx + r * cos(a), h, lz + r * sin(a), c, 0.87 + 0.21 * cos(a));
      }
      if (prev !== undefined) band(prev, q, 8);
      prev = q;
    }
    for (let i = 0; i < 8; i++) {
      const a = (tau * (i + 0.5)) / 8,
        x = lx + 0.439 * cos(a),
        z = lz + 0.439 * sin(a);
      rod([x, 3.394, z], [x, 3.888, z], 0.029, cream);
    }
    // Raised copper seams run from the finial to the drip edge.
    for (let i = 0; i < 8; i++) {
      const a = (tau * (i + 0.5)) / 8;
      const seam = (r, h) => [lx + r * cos(a), h, lz + r * sin(a)];
      rod(seam(0.048, 4.28), seam(0.36, 4.088), 0.018, gold, 5);
      rod(seam(0.36, 4.088), seam(0.578, 3.953), 0.021, 0xf2ae62, 5);
    }
    rod([lx, 4.2, lz], [lx, 4.94, lz], 0.031, gold);
    for (let i = 0; i <= 9; i++) {
      const t = i / 9,
        x = lx + t * 0.945,
        y = 4.878 - 0.103 * sin(3.52 * t),
        z = lz + 0.144 * sin(6 * t);
      const c = i === 2 || i === 3 ? ivory : 0xf14738;
      const q = p(x, y, z, c);
      p(x - 0.19 * t * t, y - 0.14, z - 0.037, c, 0.88);
      p(x, y - 0.28, z, c);
      if (i) {
        quad(q - 3, q - 2, q + 1, q);
        quad(q - 2, q - 1, q + 2, q + 1);
      }
    }

    // Arched marine-blue door, brass porthole, knocker and two stone treads.
    trim(0, 0.063, 0.388, 1.31, 0.111, 0.466, 0xc98956, 0.037);
    trim(0, 0.108, 0.327, 1.18, 0.083, 0.393, cream, 0.023);
    trim(0, 0.785, 0.273, 1.107, 1.335, 0.212, pine, 0.035);
    for (let j = 0; j <= 20; j++) {
      const a = (PI * j) / 20;
      const q = p(0.558 * cos(a), 1.439 + 0.429 * sin(a), 0.377, pine);
      p(0.451 * cos(a), 1.439 + 0.326 * sin(a), 0.443, honey);
      p(0.417 * cos(a), 1.439 + 0.283 * sin(a), 0.428, ink);
      if (j) {
        quad(q - 3, q, q + 1, q - 2);
        quad(q - 2, q + 1, q + 2, q - 1);
      }
    }
    for (let i = 0; i < 7; i++) {
      const x = (i - 3) * 0.119,
        h = 1.586 - 0.175 * (x / 0.389) ** 2;
      trim(x, 0.134 + h / 2, 0.395, 0.121, h, 0.074, i % 2 ? blue : 0x14647e, 0.011);
    }
    for (const s of [-1, 1]) {
      trim(s * 0.501, 0.788, 0.392, 0.09, 1.39, 0.093, honey);
      trim(s * 0.496, 0.245, 0.39, 0.155, 0.245, 0.145, teak);
    }
    rod([0, 1.268, 0.419], [0, 1.268, 0.467], 0.207, 0x88ebdf, 24);
    hoop(0, 1.268, 0.479, 0.212, 0.041, gold);
    rod([-0.194, 1.268, 0.475], [0.194, 1.268, 0.475], 0.014, teak);
    rod([0, 1.07, 0.475], [0, 1.47, 0.475], 0.014, teak);
    hoop(0.25, 0.743, 0.507, 0.079, 0.017, gold, 14);
    rod([0.25, 0.816, 0.424], [0.25, 0.816, 0.509], 0.043, gold);
    for (const y of [0.29, 0.94]) trim(-0.292, y, 0.449, 0.267, 0.069, 0.047, ink);
    trim(-0.976, 1.254, 0.283, 0.555, 0.868, 0.141, teak);
    glass(-0.976, 1.254, 0.361, 0.414, 0.708);
    // The bay is a cabinet of sea glass. Individual coloured pieces sit
    // on the sill, with a rolled canvas sunshade above the leaded panes.
    trim(1.427, 1.187, 0.255, 1.593, 1.222, 0.219, pine, 0.043);
    trim(1.427, 1.15, 0.348, 1.492, 1.1, 0.107, cream, 0.031);
    for (let i = 0; i < 3; i++) glass(0.965 + i * 0.462, 1.18, 0.408, 0.396, 0.886);
    trim(1.427, 0.654, 0.375, 1.645, 0.129, 0.253, honey);
    for (let j = 0; j < 9; j++) {
      const x = 0.647 + j * 0.174,
        c = j % 2 ? ivory : teal;
      const q = p(x, 1.852, 0.254, c);
      p(x, 1.671, 0.547, c);
      p(x + 0.175, 1.671, 0.547, c);
      p(x + 0.175, 1.852, 0.254, c);
      quad(q, q + 1, q + 2, q + 3);
      trim(x + 0.087, 1.642, 0.547, 0.177, 0.115, 0.054, c, 0.021);
    }
    for (let i = 0; i < 7; i++) {
      const x = 0.872 + i * 0.183,
        h = range(0.069, 0.151);
      gem(x, 0.716 + h, 0.49, 0.078, h, shards[i % 4]);
    }
    // A small enamel plaque above the arch and two warm hanging lamps.
    trim(0, 1.94, 0.457, 0.929, 0.203, 0.111, blue, 0.049);
    for (let i = 0; i < 4; i++) gem(-0.273 + 0.182 * i, 1.951, 0.522, 0.076, 0.084, shards[i]);
    for (const x of [-0.618, 0.616]) {
      rod([x, 1.766, 0.268], [x, 1.766, 0.55], 0.029, pine);
      rod([x, 1.613, 0.534], [x, 1.776, 0.534], 0.024, pine);
      stem([X + x, 1.366, Z + 0.534], [X + x, 1.603, Z + 0.534], 0.073, 0.09, 0xff9634, 0xffec72, 8);
      stem([X + x, 1.596, Z + 0.534], [X + x, 1.669, Z + 0.534], 0.126, 0.042, blue, teal, 8);
      rod([x, 1.336, 0.534], [x, 1.384, 0.534], 0.084, ink, 8);
    }
    for (const x of [-1.131, 1.995]) {
      stem([X + x, 0.02, Z + 0.337], [X + x, 0.354, Z + 0.337], 0.162, 0.231, 0x823835, 0xe37742, 10);
      rod([x, 0.317, 0.337], [x, 0.378, 0.337], 0.251, honey, 10);
      rosette(X + x, 0.369, Z + 0.337, 0.347, true);
    }
    // The only BG event is the board beside the east corner.
    const sign = map.signs[0],
      dx = sign.x - X,
      dz = sign.z - Z;
    at(sign.x, sign.z);
    trim(dx, 0.518, dz, 0.145, 1.041, 0.155, pine);
    trim(dx, 0.812, dz, 0.899, 0.574, 0.125, teak, 0.044);
    trim(dx, 0.805, dz + 0.062, 0.827, 0.47, 0.069, cream, 0.024);
    trim(dx, 1.137, dz, 0.99, 0.113, 0.266, blue, 0.04);
    for (let i = 0; i < 4; i++) gem(dx - 0.265 + i * 0.178, 0.883, dz + 0.106, 0.079, 0.103, shards[i]);
    trim(dx, 0.725, dz + 0.107, 0.594, 0.033, 0.018, teak);
    trim(dx, 0.652, dz + 0.107, 0.438, 0.03, 0.019, teak);
    rosette(sign.x + 0.186, 0.014, sign.z, 0.221, true);
  }
  cottage();

  // Light on the shallows. Use the same distorted ripples under and
  // between the plate colonies, breaking the arcs where the water deepens.
  for (let i = 0; i < 0; i++) {
    const x = range(0.6, width - 1.2),
      z = range(0.6, height - 1.2);
    const d = shore(x, z);
    if (d < 0.38 || d > 3.3 || pool(x, z) < 0.67) continue;
    at(x, z);
    const a = range(0, tau),
      r = range(0.17, 0.48);
    const tint = mix(sea(x, z), 0xaeffe0, range(0.17, 0.43));
    for (let j = 0; j < 4; j++) {
      const X = x + r * 0.88 * cos(a + j * 1.57),
        Z = z + r * 0.72 * sin(a + j * 1.57);
      const radius = r * range(0.57, 1.17),
        axis = range(0, tau);
      for (let k = 0; k < 8; k++) {
        const t = axis + 0.597 * k,
          u = cos(t),
          v = sin(t);
        const h = radius * (1 + 0.167 * sin(3 * t + x) + 0.11 * cos(5 * t + z));
        const w = 0.006 + 0.025 * abs(sin(t * 2 + z)) ** 4;
        const q = point(X + u * h, 0.014, Z + v * h * 0.72, tint);
        point(X + u * (h - w), 0.014, Z + v * (h - w) * 0.72, tint, 0.89);
        if (k) quad(q - 2, q - 1, q + 1, q);
      }
    }
  }

  // Bands of wind shear break up the long open reach east of Lilycove.
  // Short, fine backlit edges sit against the darker faces of each swell.
  for (let i = 0; i < 0; i++) {
    const x = range(-0.1, width - 0.67),
      z = range(-11, height - 0.71);
    if (shore(x, z) < 0.41 || pool(x, z) < 0.45) continue;
    at(x, z);
    const a = 0.225 + 0.18 * sin(0.34 * x - 0.21 * z),
      u = cos(a),
      v = sin(a);
    const r = range(0.24, 1.11),
      phase = range(0, tau);
    const base = sea(x, z),
      light = mix(base, 0x95f6ff, range(0.073, 0.22));
    const shade = mix(base, 0x0d417e, range(0.12, 0.36));
    for (let j = 0; j <= 6; j++) {
      const t = j / 6,
        b = (t - 0.5) * 2 * r,
        w = 0.089 * sin(t * PI) + 0.007;
      const bend = r * (0.093 * sin(t * 6.9 + phase) + 0.055 * cos(t * 11.24));
      const X = x + u * b - v * bend,
        Z = z + v * b + u * bend;
      const q = point(X + v * w, 0.003, Z - u * w, light);
      point(X, 0.004, Z, shade);
      point(X - v * w * 0.67, 0.003, Z + u * w * 0.67, base);
      if (j) {
        quad(q - 3, q - 2, q + 1, q);
        quad(q - 2, q - 1, q + 2, q + 1);
      }
    }
  }
  // Tiny flowers and ground cover in the sheltered hollows behind the
  // rock rim. Keep the flat, enclosed rock floor below ankle height.
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      if (zone(x, z) !== HEADLAND || solid(x, z)) continue;
      at(x, z);
      for (let i = 0; i < 7; i++) {
        const u = x + jitter(0.38),
          v = z + jitter(0.38);
        if (rock(u, v) < 0.26 || sin(0.94 * u + 2.1 * v) + cos(2.9 * u - 0.7 * v) < -0.6) continue;
        if (i === 0) rosette(u, 0.022, v, 0.194, true);
        else oats(u, v, range(0.077, 0.16));
      }
    }

  // Give the three shard beaches distinct blooms along the high-water
  // line. Their centres stay clear even after the item flags change.
  for (const [tint, patches] of [
    [
      0xff4435,
      [
        [26.15, 11.41],
        [27.02, 11.84],
        [29.14, 11.85],
      ],
    ],
    [
      0x4885ff,
      [
        [29.24, 52.49],
        [29.63, 52.31],
        [30.08, 53.96],
      ],
    ],
    [
      0xffbc18,
      [
        [56.34, 9.15],
        [56.13, 9.76],
        [56.14, 12.14],
        [57.13, 13.61],
        [58.45, 8.48],
      ],
    ],
  ]) {
    for (const [x, z] of patches) {
      at(x, z);
      for (let i = 0; i < 5; i++) {
        const u = x + jitter(0.23),
          v = z + jitter(0.18);
        if (water(u, v) > 0.16) rosette(u, 0.014, v, range(0.135, 0.213), i % 2 === 0, tint);
      }
    }
  }
  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, side: T.DoubleSide });
  for (const { p, c, i, kind } of cells.values()) {
    if (!i.length) continue;
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
    g.setIndex(i);
    g.computeVertexNormals();
    const mesh = new T.Mesh(g, material);
    mesh.name = kind ? "Route 124 • coral sand" : "Route 124 • sea and islands";
    mesh.userData.fieldMaterial = kind;
    mesh.castShadow = kind === 0;
    mesh.receiveShadow = true;
    root.add(mesh);
  }
}
