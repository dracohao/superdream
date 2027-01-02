// Mt. Chimney • station, switchbacks and the two lips of the caldera
export const name = "Mt. Chimney";

// The field supplies the live graphics and hide flags. 6 and 9 alternate at
// the gate. The ten Poochyena use the small town rig as a pack fallback.
export const actors = {
  1: 8,
  2: 2,
  3: 2,
  4: 3,
  5: 3,
  6: 3,
  7: 3,
  8: 3,
  9: 4,
  10: 3,
  11: 3,
  12: 3,
  13: 3,
  14: 3,
  15: 3,
  16: 3,
  17: 3,
  18: 3,
  19: 3,
  20: 3,
  21: 3,
  22: 3,
  23: 3,
  24: 3,
  25: 4,
  26: 7,
  27: 7,
  28: 7,
  29: 7,
  30: 2,
};

export default function chimney({ T, root, map, random, path }) {
  const { sin, cos, PI, max, min, floor, round, abs, exp, hypot, sqrt } = Math;
  const tau = 2 * PI,
    smooth = T.MathUtils.smoothstep;
  const range = (a, b) => a + (b - a) * random();
  const jitter = (n) => range(-n, n);
  const pick = (a) => a[floor(random() * a.length)];
  const clamp = (x) => min(1, max(0, x));
  const colors = new Map();
  function paint(c) {
    if (c.isColor) return c;
    if (!colors.has(c)) colors.set(c, new T.Color(c));
    return colors.get(c);
  }
  const mix = (a, b, k) => paint(a).clone().lerp(paint(b), clamp(k));
  const ink = 0x273043,
    plum = 0x623844,
    iron = 0x394461,
    slate = 0x52718a;
  const brass = 0xd18437,
    gold = 0xffb735,
    ivory = 0xffe8b2,
    vermilion = 0xd53826;
  const teal = 0x14656e,
    patina = 0x27969a,
    glass = 0x8ce4db,
    timber = 0x854435;

  // Indexed strips, kept local to the five-tile streaming cells.
  const bins = new Map();
  let g;
  function at(x, z, material = 0) {
    const key = floor((x + 0.5) / 5) + 64 * floor((z + 0.5) / 5) + 4096 * material;
    if (!bins.has(key)) bins.set(key, { p: [], c: [], i: [], material });
    g = bins.get(key);
  }
  function vertex(x, y, z, c, k = 1) {
    const color = paint(c);
    g.c.push(color.r * k, color.g * k, color.b * k);
    return g.p.push(x, y, z) / 3 - 1;
  }
  function quad(a, b, c, d) {
    g.i.push(a, b, c, a, c, d);
  }
  function join(a, b, n) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      quad(a + i, b + i, b + j, a + j);
    }
  }
  function cap(a, n, center, reverse = false) {
    for (let i = 0; i < n; i++) {
      const b = a + ((i + 1) % n);
      if (reverse) g.i.push(a + i, b, center);
      else g.i.push(a + i, center, b);
    }
  }

  // A carried frame also works on the near-vertical tangents of the drips.
  function sweep(nodes, r, c, n = 7, loop = false) {
    const p = nodes.map(([x, y, z]) => new T.Vector3(x, y, z));
    const m = p.length,
      first = g.p.length / 3;
    let u = new T.Vector3(1, 0, 0);
    for (let i = 0; i < m; i++) {
      const a = p[i - 1] ?? (loop ? p[m - 1] : p[0]);
      const b = p[i + 1] ?? (loop ? p[0] : p[m - 1]);
      const axis = b.clone().sub(a).normalize();
      if (abs(axis.dot(u)) > 0.98) u.set(0, abs(axis.y) < 0.9 ? 1 : 0, abs(axis.y) < 0.9 ? 0 : 1);
      const v = u.cross(axis).normalize();
      u = axis.clone().cross(v);
      const [x, y, z, radius = r, hue = c] = nodes[i];
      const k = g.p.length / 3;
      for (let j = 0; j < n; j++) {
        const t = (tau * j) / n,
          h = radius * cos(t),
          l = radius * sin(t);
        vertex(
          x + h * u.x + l * v.x,
          y + h * u.y + l * v.y,
          z + h * u.z + l * v.z,
          hue,
          0.91 + 0.09 * cos(2 * t),
        );
      }
      if (i) join(k - n, k, n);
    }
    if (loop) join(first + (m - 1) * n, first, n);
    else {
      cap(first, n, vertex(...p[0].toArray(), nodes[0][4] ?? c), true);
      cap(first + (m - 1) * n, n, vertex(...p[m - 1].toArray(), nodes[m - 1][4] ?? c));
    }
  }
  function hoop(x, y, z, r, w, c, tilt = 0, n = 24) {
    const ring = [];
    for (let i = 0; i < n; i++) {
      const q = (tau * i) / n;
      ring.push([x + r * cos(q), y + r * sin(q) * cos(tilt), z + r * sin(q) * sin(tilt)]);
    }
    sweep(ring, w, c, 7, true);
  }
  function roundel(x, y, z, r, h, c, n = 12) {
    sweep(
      [
        [x, y - h * 0.5, z],
        [x, y + h * 0.5, z],
      ],
      r,
      c,
      n,
    );
  }
  function plate(x, y, z, r, d, c, n = 16) {
    sweep(
      [
        [x, y, z - d * 0.5],
        [x, y, z + d * 0.5],
      ],
      r,
      c,
      n,
    );
  }
  // Chamfer all twelve edges. The height argument is centered on the part.
  function block(x, y, z, w, h, d, c, r = 0.035) {
    r = min(w * 0.22, d * 0.22, h * 0.37, r);
    const base = g.p.length / 3;
    for (const [v, k, l] of [
      [-h / 2, r, 0.58],
      [-h / 2 + r, 0, 0.77],
      [h / 2 - r, 0, 0.92],
      [h / 2, r, 1.06],
    ]) {
      const u = w * 0.5 - k,
        f = d * 0.5 - k,
        b = r * 0.83;
      for (const [dx, dz] of [
        [-u + b, -f],
        [u - b, -f],
        [u, -f + b],
        [u, f - b],
        [u - b, f],
        [-u + b, f],
        [-u, f - b],
        [-u, -f + b],
      ])
        vertex(x + dx, y + v, z + dz, c, l);
    }
    for (let i = 0; i < 3; i++) join(base + 8 * i, base + 8 * i + 8, 8);
    cap(base, 8, vertex(x, y - h / 2, z, c, 0.58), true);
    cap(base + 24, 8, vertex(x, y + h / 2, z, c, 1.06));
  }

  // Hard joint lines in the basalt run through the bevels, with warm light
  // reflected into the lower faces closest to the melt.
  function rock(x, y, z, w, h, d, c, top = c, n = 8, heat = 0) {
    const phase = range(0, tau),
      tilt = jitter(0.17),
      lean = jitter(0.23);
    const layers =
      h < 0.12
        ? [
            [0, 1, 0.6],
            [0.85, 0.72, 1],
          ]
        : [
            [-0.28, 0.87, 0.41],
            [0.17, 1, 0.64],
            [0.64, 0.91, 0.79],
            [0.88, 0.79, 0.96],
            [0.98, 0.56, 1],
          ];
    let last;
    for (const [t, r, k] of layers) {
      const a = g.p.length / 3;
      const base = t > 0.84 ? top : c;
      const tint = heat ? mix(base, 0xff4a12, heat * (1 - clamp(t * 1.7))) : base;
      for (let i = 0; i < n; i++) {
        const q = (tau * i) / n + phase;
        const grain = sin(3 * q - phase) + 0.5 * cos(5 * q + phase);
        const R = r * (1 + 0.11 * grain);
        vertex(
          x + w * (R * cos(q) + lean * t),
          y + h * (t + r * (tilt * cos(q) + 0.06 * grain)),
          z + d * (R * sin(q) + 0.09 * t),
          tint,
          k * (0.98 + 0.11 * grain),
        );
      }
      if (last !== undefined) join(last, a, n);
      last = a;
    }
    cap(last, n, vertex(x + lean * w, y + h, z + 0.07 * d, top, 1.08));
  }

  // Only cells connected to the station and pass form the walkable surface.
  // Several tree crowns, cliff caps and cable overlays also have clear bits.
  const key = (x, z) => z * map.width + x;
  const floorCells = new Set(),
    queue = map.warps.slice();
  const neighbors = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ];
  for (const { x, z } of queue) {
    if (map.solid(x, z) || floorCells.has(key(x, z))) continue;
    floorCells.add(key(x, z));
    for (const [u, v] of neighbors) queue.push({ x: x + u, z: z + v });
  }
  const walk = (x, z) => x >= 0 && x < map.width && floorCells.has(key(x, z));
  const melt = (x, z) => [0x2bd, 0x21b, 0x21c, 0x21d].includes(map.tile(x, z));
  const [machine, routeSign] = map.signs;
  const stairs = [];
  for (let z = 0; z < map.height; z++)
    for (let x = 0; x < map.width; x++) if (map.tile(x, z) === 0x2af) stairs.push([x, z]);

  // Keep the outdoor camera, shadows and default subsoil. The entire summit
  // is ash-covered, so suppress the brush's meadow blades even under rocks.
  path(
    [
      [19.5, -2],
      [19.5, 49],
    ],
    22,
  );
  const tracks = [];
  function trail(nodes, r) {
    for (let i = 1; i < nodes.length; i++) {
      const [x, z] = nodes[i - 1],
        u = nodes[i][0] - x,
        v = nodes[i][1] - z;
      tracks.push([x, z, u, v, 1 / (u * u + v * v), r]);
    }
  }
  trail(
    [
      [17.5, 36],
      [17.8, 37.3],
      [20.5, 38.2],
      [20.5, 42],
    ],
    0.89,
  );
  trail(
    [
      [20, 38],
      [22.4, 36.3],
      [25.4, 35.6],
      [26, 34],
      [26, 30.5],
    ],
    0.82,
  );
  trail(
    [
      [26, 31],
      [26, 27],
      [25.3, 25.8],
      [21, 25.4],
      [20, 25],
      [20, 23.5],
      [20.8, 23],
      [24.5, 23],
      [25, 22.5],
      [25, 21.4],
    ],
    0.49,
  );
  trail(
    [
      [25, 22],
      [24, 20.6],
      [20.6, 18.2],
      [17, 17.3],
      [14.6, 17.7],
      [11.2, 16.1],
      [10.6, 13.1],
      [10, 11],
      [10, 8],
      [10.9, 7],
      [14, 6.6],
    ],
    0.83,
  );
  trail(
    [
      [24, 20.4],
      [27.3, 18.1],
      [29.2, 15.2],
      [29.5, 12.2],
      [30.4, 9],
      [30, 5.7],
    ],
    0.77,
  );
  trail(
    [
      [10.5, 7.7],
      [8.2, 8.4],
    ],
    0.52,
  );
  function road(x, z) {
    let dist = 5;
    for (const [a, b, u, v, f, r] of tracks) {
      const t = clamp(((x - a) * u + (z - b) * v) * f);
      dist = min(dist, hypot(x - a - u * t, z - b - v * t) - r);
    }
    return dist + 0.09 * sin(4 * x + 2 * z) + 0.064 * cos(7 * z - 3 * x) + 0.036 * sin(17 * x + z * 9);
  }
  function shore(x, z) {
    // Signed distance to rounded corners of the actual molten metatiles.
    if (x < 12 || x > 27 || z > 13 || z < -2) return 2;
    const X = round(x),
      Z = round(z),
      inside = melt(X, Z);
    let d = 2;
    for (let u = X - 2; u <= X + 2; u++)
      for (let v = Z - 2; v <= Z + 2; v++)
        if (inside !== melt(u, v))
          d = min(d, hypot(max(0, abs(x - u) - 0.34), max(0, abs(z - v) - 0.34)) - 0.16);
    return (
      (inside ? -d : d) +
      0.11 * sin(x * 3.4 + 2 * z) +
      0.08 * sin(z * 5.3 - x * 2.9) +
      0.04 * cos(x * 13 + z * 9)
    );
  }
  // A lower sill on the camera side of every walkable ledge preserves
  // visibility across the one-cell switchbacks and the west lookout.
  function clearance(x, z) {
    let d = 3,
      ceiling = 5;
    const X = round(x),
      Z = round(z),
      inside = walk(X, Z);
    for (let u = X - 3; u <= X + 3; u++)
      for (let v = Z - 4; v <= Z + 3; v++) {
        if (inside) {
          if (!walk(u, v)) {
            const dx = max(0, abs(x - u) - 0.47),
              dz = max(0, abs(z - v) - 0.47);
            d = min(d, sqrt(dx * dx + dz * dz));
          }
          continue;
        }
        if (!walk(u, v)) continue;
        const dx = max(0, abs(x - u) - 0.31),
          dz = max(0, abs(z - v) - 0.31);
        d = min(d, sqrt(dx * dx + dz * dz) - 0.19);
        if (z > v + 0.3) ceiling = min(ceiling, 0.15 + 0.64 * (z - v) + max(0, dx - 0.17) * 1.8);
      }
    return [inside ? -d : d, ceiling];
  }
  const court = (x, z) =>
    x > 12.5 &&
    x < 30.52 &&
    z > 30.54 &&
    z < 41.48 &&
    (x < 21.55 || z > 32.51) &&
    (x < 28.6 || z > 31.51) &&
    (z < 39.53 || (x > 17.48 && x < 23.51));
  const swell = (x, z) =>
    sin(x * 1.28 + sin(z * 1.6)) * 0.5 + 0.29 * cos(z * 2.7 - x) + 0.21 * sin(5 * x + 3 * z);
  function relief(x, z, d, ceiling, s) {
    if (court(x, z) || d < -0.08 || s < -0.22) return 0;
    if (hypot(x - 33, z - 40.45) < 1.45) return 0;
    if (x > 24.4 && x < 28.9 && z > 4.6 && z < 9.6) return 0;
    if (x > 10.77 && x < 14.79 && z > 7.28 && z < 8.57) return 0;
    if (z > 40.3 && abs(x - 20.5) < 1.36) return 0;
    const edge = smooth(d + 0.055 * swell(2 * x, 2 * z), -0.052, 0.47);
    const wide = smooth(d, 0.5, 3);
    let h = 0.46 + 0.24 * swell(x, z) + 0.28 * wide;
    if (z < 15) h += 0.53 + 0.46 * swell(x * 0.47, z * 0.51) + wide * 0.8;
    if (z < 11 && x > 14 && x < 26) h *= 0.41;
    if (z > 21 && z < 33) h = 0.37 + 0.11 * swell(x, z) + 0.5 * wide;
    if (z > 31) h *= 0.59;
    if (x < 9 && z > 13 && z < 16) h *= 0.6;
    h *= 1 - smooth(max(-z, 4 - x, x - 35), 1, 4);
    return min(ceiling * 0.7, edge * max(0.16, h) * smooth(s, -0.21, 0.55));
  }
  function height(x, z) {
    const [d, ceiling] = clearance(x, z);
    return relief(x, z, d, ceiling, shore(x, z));
  }

  // The hot channels curl around three vents. Carry the same ripple out
  // through the half-frozen meniscus so there is no perfectly level red disc.
  const vents = [
    [17.6, 5.02, 1.13],
    [21.65, 7.83, 0.78],
    [22.9, 2.04, 0.68],
  ];
  function lava(x, z, s) {
    let ring = 0,
      source = 0;
    for (const [u, v, r] of vents) {
      const t = hypot(x - u, z - v) / r;
      source = max(source, 1 - smooth(t, 0.1, 1.45));
      ring += cos(10.7 * t + 0.52 * sin(6 * x + 2 * z)) * exp(-0.88 * t);
    }
    const curl = sin(z * 2.3 + x * 0.82 + 1.27 * sin(x * 1.9 - z * 0.58));
    const flow = swell(x + curl * 0.4, z) + 0.67 * curl + 0.36 * swell(3 * x, 3 * z);
    const line = abs(sin(5.4 * flow + 1.6 * z + 0.7 * sin(4 * x)));
    const k = clamp(0.33 + 0.32 * flow + 0.83 * ring + 0.43 * source);
    const edge = 1 - smooth(abs(s + 0.08), 0.02, 0.38);
    let c = mix(0x991532, 0xff4511, k * 2);
    c.lerp(paint(0xffa319), clamp(1.8 * k - 0.61 + 0.47 * edge));
    c.lerp(paint(0xffee72), clamp((0.82 - line) * (0.81 * source + 0.58 * k) + max(0, k - 0.77) * 2));
    c.r *= 1.3 + 0.69 * k;
    return [c, 0.112 + 0.026 * flow + 0.042 * ring];
  }
  function sample(x, z) {
    const s = shore(x, z);
    if (s < -0.15) return lava(x, z, s);
    const [d, ceiling] = clearance(x, z);
    const h = relief(x, z, d, ceiling, s);
    const field = swell(x, z),
      grain = swell(3.2 * x, 3 * z),
      wave = 0.65 * field + 0.35 * grain;
    const trail = d < 0.6 ? road(x, z) : 5;
    const ash = 0.5 + 0.28 * field + 0.29 * cos(z * 1.14 - x * 0.92 + 0.61 * field) + 0.17 * grain;
    const moss = smooth(z, 23, 39) * smooth(field + 0.38 * cos(x - z * 0.52), 0.23, 1.07);
    let c = mix(0x895058, 0xdda07a, ash);
    c.lerp(paint(0x88954e), moss * 0.82);
    c.lerp(mix(0xcf8254, 0xffcd86, 0.56 + 0.41 * wave), 1 - smooth(trail, -0.21, 0.25));
    c.multiplyScalar(1 - 0.14 * exp(-48 * trail * trail));
    const rim = smooth(d, -0.41, 0.22);
    c.lerp(mix(0x432e43, 0x9e5146, 0.44 + 0.38 * wave), rim);
    c.lerp(mix(0x865053, 0xd88a63, ash), smooth(h, 0.19, 0.83) * 0.85);
    // Windrows of cool ash collect across the apron, thinning out on
    // the worn tread and against the molten edge of the crater.
    const wind = z * 3.7 - x * 0.91 + 0.9 * sin(x * 0.88 + z * 0.7) + 0.31 * field;
    const drift = smooth(0.64 * cos(wind) + 0.27 * sin(wind * 2) + 0.4 * field, -0.62, 0.94);
    c.lerp(
      mix(0x645670, 0xe8c1a6, drift),
      0.62 * smooth(trail, -0.1, 0.63) * smooth(s, 0.55, 1.55) * (1 - smooth(z, 21, 31)),
    );
    if (z > 31 && z < 40) {
      const wall = hypot(max(0, abs(x - 17) - 2.55), max(0, abs(z - 34.7) - 1.51));
      c.multiplyScalar(0.48 + 0.52 * smooth(wall, 0.03, 0.72));
    }
    if (z < 0 || x < 5 || x > 34) c.lerp(paint(0x595479), 0.66 * smooth(max(-z, 5 - x, x - 34), 0, 8));
    c.multiplyScalar(0.95 + 0.14 * grain + 0.06 * field + jitter(0.08));
    let y = 0.014 + h + 0.014 * smooth(d, -0.21, 0.4) * (1 + grain);
    if (s < 0.85) {
      const [hot, level] = lava(x, z, s),
        k = smooth(s, -0.15, 0.12);
      c.lerp(paint(0x3c2638), 1 - smooth(s, 0.04, 0.81));
      c.lerp(paint(0xfb3c11), 0.38 * (1 - smooth(s, 0.06, 0.45)));
      c.lerp(hot, 1 - k);
      y = max(y, (level + 0.05 * k) * (1 - smooth(s, 0.11, 0.53)));
    }
    const apron = max(-z, 4 - x, x - 35);
    if (apron > 0)
      c.lerp(mix(0x55445b, 0x997583, 0.5 + 0.43 * swell(x * 0.26, z * 0.24)), smooth(apron, 0, 3));
    return [c, y];
  }
  // Use shared, jittered samples at cell seams, including transitions
  // from the densely painted crater to the distant, blue outer peaks.
  function knots(segments) {
    const a = [];
    for (const [from, to, n] of segments) for (let j = 0; j < (to - from) * n; j++) a.push(from + j / n);
    a.push(segments.at(-1)[1]);
    return a;
  }
  const xs = knots([
    [-19, 3, 0.5],
    [3, 12, 5],
    [12, 26, 7],
    [26, 35, 5],
    [35, 57, 0.5],
  ]);
  const zs = knots([
    [-48, -2, 17 / 46],
    [-2, 12, 7],
    [12, 43, 5],
    [43, 55, 0.5],
  ]);
  let previous = [];
  for (let j = 0; j < zs.length; j++) {
    const row = [];
    for (let i = 0; i < xs.length; i++) {
      const x = xs[i] + jitter(0.032),
        z = zs[j] + jitter(0.032);
      const [c, y] = sample(x, z);
      row.push([x, y, z, c, new Map()]);
      if (!i || !j) continue;
      const hot = x > 12.5 && x < 26.7 && z < 12 && z > -2;
      // The distant apron carries only a few triangles per ridge.
      const far = x < 0 || z < -4 || x > 40 || z > 47;
      at(far ? floor(x / 12) * 12 + 6 : x, far ? floor(z / 12) * 12 + 6 : z, hot ? 0 : 1);
      const id = ([u, h, v, t, bins]) => {
        if (!bins.has(g)) bins.set(g, vertex(u, h, v, t));
        return bins.get(g);
      };
      const a = id(previous[i - 1]),
        b = id(row[i - 1]),
        f = id(row[i]),
        e = id(previous[i]);
      if (random() < 0.5) quad(a, b, f, e);
      else quad(b, f, e, a);
    }
    previous = row;
  }

  // The brittle plates curl up at a glowing edge. Shorter dark inclusions
  // trail downstream from the large plates like islands breaking apart.
  for (let i = 0; i < 245; i++) {
    const x = range(14, 25),
      z = range(-0.4, 10.6),
      s = shore(x, z);
    if (s > -0.1 || vents.some(([u, v, r]) => hypot(u - x, v - z) < 0.85 * r)) continue;
    at(x, z);
    const w = min(0.61, -s + 0.07) * range(0.13, 0.9),
      d = w * range(0.39, 0.87);
    const h = range(0.064, 0.18);
    rock(x, 0.104, z, w, h, d, 0x731c2a, pick([0x3b2a3a, 0x582437, 0x98242a]), 7, 0.79);
    if (w > 0.28) rock(x + w, 0.122, z + d * 0.9, w * 0.32, 0.085, d * 0.4, 0xa5211e, 0x462339, 6, 0.8);
  }
  // Frozen jets of lava, hollow and fluted. Each lobe leans away from
  // its vent; hot glass shows through the gaps between the black folds.
  for (const [x, z, r] of vents) {
    at(x, z);
    for (let j = 0; j < 15; j++) {
      const a = (tau * j) / 15,
        u = cos(a) * r,
        v = sin(a) * r;
      const h = r * (0.63 + 0.56 * (1 - sin(a)) + 0.22 * sin(4 * a) + jitter(0.25));
      const lip = range(0.38, 0.74),
        hot = j % 4 === 1;
      const stream = [];
      for (const [k, t, w, c] of [
        [0.86, 0, 0.27, 0xff7b0a],
        [0.53, 0.17, 0.24, 0xb53522],
        [0.34, 0.48, 0.16, 0x522139],
        [0.35, 0.8, 0.115, 0x352033],
        [lip * 0.8, 0.96, 0.095, 0x48253a],
        [lip, 1, 0.055, 0x763445],
        [lip + 0.09, 0.94, 0.031, 0xff6225],
      ]) {
        const tint = hot ? mix(0xffd637, 0xff5013, t) : c;
        stream.push([x + u * k, 0.087 + h * t, z + v * k, r * w * (hot ? 0.69 : 1), tint]);
      }
      sweep(stream, 0, ink, 7);
      if (j % 3 === 0) {
        rock(
          x + u * (lip + 0.12),
          h * 0.78,
          z + v * (lip + 0.12),
          0.067 * r,
          0.14 * r,
          0.058 * r,
          0xfb3614,
          0xffb32a,
          6,
        );
        rock(x + u * 0.73, 0.05, z + v * 0.73, 0.29 * r, 0.37 * r, 0.24 * r, 0x582038, 0x35273b, 7, 0.82);
      }
    }
    for (let i = 0; i < 23; i++) {
      const a = range(0, tau),
        t = range(0.29, 1.43) * r,
        w = range(0.017, 0.057) * r;
      rock(x + cos(a) * t, range(0.31, 2.26) * r, z + sin(a) * t, w, w * 1.7, w, 0xff8b0e, 0xffef69, 5, 0.52);
    }
  }
  // Long, narrow molten eddies lead the eye back to the vents.
  for (let i = 0; i < 96; i++) {
    const x = range(14, 25),
      z = range(0.1, 10.7);
    if (shore(x, z) > -0.43) continue;
    at(x, z);
    const a = sin(z * 2 + x) * 0.72,
      r = range(0.08, 0.34);
    const nodes = [];
    for (let j = -2; j <= 2; j++) {
      const u = x + r * j * 0.5,
        v = z + a * r * j * 0.5 + 0.07 * j * j * r;
      nodes.push([u, lava(u, v, shore(u, v))[1] + 0.011, v, 0.005 + 0.019 * (1 - (j * j) / 4)]);
    }
    sweep(nodes, 0.017, i % 3 ? 0xffc22a : 0xffec86, 4);
  }

  // Wind-cut shelves. Keep each buttress on its side of the collision
  // boundary, varying the profile and the length of each bed independently.
  const scoria = [0x683844, 0x723944, 0x8a4541, 0x874644, 0x563849];
  const tuff = [0xc87753, 0xda9160, 0xb06552, 0xab5751, 0xe49e70];
  function crag(x, z, w, d, h, hot = false) {
    at(x, z);
    const foot = height(x, z);
    h = max(h, foot + 0.11);
    const c = pick(scoria),
      rim = hot ? 0x673445 : pick(tuff);
    const n = 8,
      start = g.p.length / 3;
    const phase = range(0, tau),
      tilt = jitter(0.13),
      stretch = jitter(0.14);
    const mineral = mix(c, rim, range(0.27, 0.62));
    // Erode the upper beds along a slant, leaving a recessed seam
    // and a chipped, uneven break through the ash crust.
    const wear = smooth(w, 0.23, 0.88) * smooth(clearance(x, z)[0], 1.14, 1.69) * (1 - smooth(z, 20, 30));
    const coast = shore(x, z);
    const deposit = smooth(coast, 0.65, 2) * (0.54 + 0.24 * sin(phase + x) + 0.19 * cos(z));
    const dip = 0.22 * cos(phase * 3);
    const ash = mix(rim, hot ? 0x49384c : 0xeac4a9, wear * deposit);
    ash.lerp(paint(0x613948), wear * (1 - smooth(coast, 0.58, 1.88)) * 0.86);
    const layers = [
      [0, 1.09, c, 0.46],
      [0.26, 1, c, 0.81],
      [0.37, 0.987, mineral, 0.93],
      [0.425, 0.926, rim, 0.95],
      [0.458, 0.89, c, 0.44],
      [0.5, 0.99, c, 0.59],
      [0.72, 0.97, mineral, 0.93],
      [0.79, 0.89, mineral, 0.89],
      [0.84, 0.84, c, 0.73],
      [0.902, 0.853, rim, 0.98],
      [1, 0.66, rim, 1.08],
    ];
    for (const [t, r, clr, k] of layers) {
      if (h < 0.59 && [0.37, 0.458, 0.79, 0.84].includes(t)) continue;
      const a = g.p.length / 3;
      for (let i = 0; i < n; i++) {
        const q = (tau * i) / n + 0.15 * phase,
          grain = sin(3 * q + phase) + 0.56 * sin(5 * q - phase);
        const split = sin(q * 3 - phase + 1.4 * t);
        const R =
          r *
          (1 +
            0.109 * grain +
            0.054 * cos(8 * t + q) +
            wear * (0.12 * split - 0.12 * exp(-120 * (t - 0.48) ** 2)));
        const y =
          h * (t + r * (tilt * cos(q) + 0.082 * grain)) -
          0.12 * (1 - t) +
          wear * t * (dip * cos(q) * w + 0.12 * split);
        const tint = hot ? mix(clr, 0xff591b, 0.87 * (1 - smooth(t, 0, 0.73))) : clr;
        const bed = mix(tint, hot ? 0x31263d : 0x49394e, wear * (t < 0.5 ? 0.52 : 0.26));
        if (t >= 0.902) bed.lerp(ash, wear * (t === 1 ? 0.95 : 0.14) * (1 - 0.42 * split));
        vertex(
          x + w * (R * cos(q) + t * (stretch + wear * dip)),
          y,
          z + d * (R * sin(q) - 0.1 * t),
          bed,
          k * (0.99 + 0.142 * grain + 0.088 * sin(q * 5 + phase + 3 * t)),
        );
      }
      if (a > start) join(a - n, a, n);
    }
    cap(g.p.length / 3 - n, n, vertex(x + (stretch + wear * dip) * w, h * 1.06, z - 0.12 * d, ash, 1.13));
  }
  for (let z = 0; z < 39; z++)
    for (let x = 3; x <= 36; x++) {
      if (walk(x, z) || court(x, z) || melt(x, z)) continue;
      const id = map.tile(x, z);
      const [d, limit] = clearance(x, z);
      const edge = neighbors.some(([u, v]) => walk(x + u, z + v));
      const bank = [0x274, 0x278, 0x27a, 0x27b, 0x27c, 0x268, 0x269, 0x26a, 0x27e].includes(id);
      const hot = shore(x, z) < 0.76;
      if ((id >= 0x2c4 && id <= 0x2cd) || (!edge && !bank && !hot && random() > 0.23)) continue;
      if ((x === 14 && z === 6) || (x === 28 && z === 35) || (x === 13 && z >= 31)) continue;
      if ((x >= 24 && x <= 28 && z >= 5 && z <= 9) || (x >= 11 && x <= 14 && z === 8)) continue;
      const step = z > 21 && z < 33;
      const rise = step ? range(0.46, 0.77) : range(0.76, 1.56);
      const size = min(d * 0.91, step ? 0.71 : 1.07);
      let h = min(limit * 0.83, rise + 0.63 * (d - 0.5) + 0.48 * swell(x, z));
      if (z < 11 && x > 14 && x < 28) h *= 0.54;
      if (x < 9 && z > 13 && z < 16) h *= 0.65;
      if (z > 31) h = min(1, h);
      crag(x + jitter(0.07), z + jitter(0.055), size * range(0.89, 1.13), size * range(0.86, 1.1), h, hot);
      if (edge || hot) {
        const u = x + jitter(0.33),
          v = z + jitter(0.33);
        const [dist, cap] = clearance(u, v);
        const s = min(dist + 0.076, range(0.17, 0.35));
        if (s > 0.11) crag(u, v, s, s * 0.86, min(cap * 0.76, h * 0.71), hot);
      }
    }
  // Fluted basalt fans on the far wall and the two outer shoulders.
  // Neighbouring columns share a dipping fracture plane. The exposed
  // edges are rusty, with a broken mantle of pale ash on the lee side.
  function wall(x, z, q, span, rise, lean, phase) {
    const a = cos(q),
      b = sin(q);
    for (let j = -5; j <= 5; j++) {
      const t = j / 5,
        d = t * span,
        bow = 0.48 * cos(3 * t) + 0.19 * sin(j * 4 + phase);
      const u = x + d * a - b * bow,
        v = z + d * b + a * bow;
      const w = span * (0.143 + 0.025 * sin(7 * j + phase));
      const h = rise * (0.43 + 0.47 * cos(t * 1.53) + 0.14 * sin(2.46 * j + phase) + 0.08 * cos(5 * t));
      at(u, v);
      const n = 7,
        start = g.p.length / 3;
      for (const [level, r, c] of [
        [-0.09, 1.56, 0x38283e],
        [0.42, 1.09, 0x49344a],
        [0.58, 1.03, 0x865052],
        [0.61, 0.94, 0x412f44],
        [0.65, 1.02, 0x673947],
        [0.91, 0.94, 0x945451],
        [0.98, 0.86, 0xc97956],
        [1, 0.71, 0xe7ae82],
      ]) {
        const k = g.p.length / 3;
        for (let i = 0; i < n; i++) {
          const angle = (tau * i) / n + 0.13 * sin(j + phase);
          const flute = sin(3 * angle + phase + j);
          const dx = w * r * cos(angle),
            dz = w * r * (1.33 + 0.19 * flute) * sin(angle);
          const y = h * level + level * (0.39 * dx - 0.31 * dz + 0.09 * flute);
          vertex(
            u + a * (dx + level * lean) - b * dz,
            y,
            v + b * (dx + level * lean) + a * dz,
            level === 1 && flute > 0 ? 0xffd7a1 : c,
            0.87 + 0.22 * flute + 0.1 * cos(j),
          );
        }
        if (k > start) join(k - n, k, n);
      }
      cap(g.p.length / 3 - n, n, vertex(u + a * lean, h + 0.03, v + b * lean, 0xf7c798));
    }
  }
  wall(18.5, -1.67, 0.04, 4.62, 5.38, -0.72, 0.5);
  wall(24.36, -1.35, 0.38, 2.93, 3.76, 0.32, 2);
  wall(4.77, 9.6, 1.32, 3.3, 4.61, -0.51, 1);
  wall(35.14, 13.74, 1.88, 3.73, 4.88, -0.68, 3);

  // A continuous scalloped sill separates the molten surface from the
  // pale cinder beds, including the peninsula under the instrument.
  for (let i = 0; i < 1100; i++) {
    const x = range(13.4, 25.7),
      z = range(-0.42, 11.25),
      s = shore(x, z);
    if (abs(s) > 0.22 || clearance(x, z)[0] < 0.32) continue;
    at(x, z);
    const w = range(0.11, 0.45);
    rock(x, 0.053, z, w, range(0.19, 0.56), w * 0.87, pick(scoria), 0x522c3b, 7, 0.78);
  }
  // Laid-down rope lava at the head of the amphitheatre. Narrow streaks
  // of copper oxide follow the folds down to the foot of each fan.
  for (const [x, z, r] of [
    [14.9, 10.3, 0.88],
    [19.6, 12.76, 1.4],
    [22.19, 13.1, 0.74],
    [25.7, 9.88, 0.89],
    [8.3, 5.4, 0.77],
    [32.9, 13.4, 0.85],
  ]) {
    at(x, z);
    const h = max(height(x, z) + 0.28, r * 1.29);
    for (let j = -5; j <= 5; j++) {
      const u = j * 0.186 * r,
        k = 1 - 0.38 * abs(j / 5),
        w = range(0.099, 0.178) * r;
      const f = h * k * range(0.87, 1.1);
      const nodes = [];
      for (const [t, y, b] of [
        [-0.42, 0.04, 0.36],
        [-0.28, 0.75, 0.91],
        [0, 1, 1],
        [0.19, 0.94, 1.15],
        [0.34, 0.75, 0.91],
        [0.52, 0.3, 1.06],
        [0.71, 0.1, 1.13],
        [0.85, 0.055, 0.48],
      ]) {
        const v = x + u * (1 + 0.29 * t) + 0.12 * r * sin(5 * t + j * 0.45);
        const a = z + t * r * k;
        const c = j % 4 === 1 ? mix(0xb23f28, 0xff8d24, y) : mix(0x432a41, 0x9d5554, y * 0.7);
        nodes.push([v, min(f * y, clearance(v, a)[1] * 0.79), a, w * b, c]);
      }
      sweep(nodes, w, ink, 7);
    }
  }

  // Flattened, fractured shingle at the road edges and scattered pumice
  // inclusions in the tread. The pale crown breaks out of a darker socket.
  for (let i = 0; i < 5700; i++) {
    const x = range(5.5, 33.5),
      z = range(4.2, 41.8);
    const d = road(x, z);
    if (!walk(round(x), round(z)) || random() > (d < -0.23 ? 0.36 : 0.85)) continue;
    if (map.tile(round(x), round(z)) === 0x2af || z > 40.5 || (x > 10.6 && x < 14.6 && z < 7.6)) continue;
    const pathStone = d < 0.1;
    const r = range(0.024, 0.076) + random() ** 3 * (pathStone ? 0.057 : 0.146);
    const a = pick(
      pathStone
        ? [0xffce86, 0xe39a61, 0xf8b972, 0xcc815a]
        : [0x885456, 0xc77c62, 0xe3a97b, 0xa66759, 0xffbf74],
    );
    at(x, z, 1);
    const base = g.p.length / 3;
    for (let j = 0; j < 6; j++) {
      const t = (tau * j) / 6,
        l = range(0.74, 1.17) * r;
      vertex(x + l * (cos(t) + 0.28 * sin(t)), 0.019, z + l * 0.63 * sin(t), a, 0.68);
    }
    cap(base, 6, vertex(x + 0.17 * r, 0.024 + 0.09 * r, z - 0.14 * r, a, 1.34));
  }

  // Folded leaves fan out from a shadowed center. The topmost fronds
  // catch sulphur yellow, even on the red and blue-green rosettes.
  function frond(x, y, z, a, l, h, w, bend, c, tip) {
    const dx = cos(a),
      dz = sin(a);
    const p = (t, u, v, hue, k) =>
      vertex(x + l * t * dx + u * w * dz, y + h * t + v, z + l * t * dz - u * w * dx, hue, k);
    const i = p(0, 0, 0, c, 0.34);
    p(0.44, -1, bend, c, 0.7);
    p(0.43, 0, bend + w * 0.48, c, 1.17);
    p(0.44, 1, bend, c, 0.86);
    p(0.78, -0.62, bend * 0.6, tip, 0.84);
    p(0.78, 0, bend * 0.6 + w * 0.33, tip, 1.07);
    p(0.78, 0.62, bend * 0.6, tip, 0.91);
    p(1, 0, 0, tip, 1.2);
    g.i.push(
      i,
      i + 1,
      i + 2,
      i,
      i + 2,
      i + 3,
      i + 1,
      i + 4,
      i + 2,
      i + 2,
      i + 4,
      i + 5,
      i + 2,
      i + 5,
      i + 3,
      i + 3,
      i + 5,
      i + 6,
      i + 4,
      i + 7,
      i + 5,
      i + 5,
      i + 7,
      i + 6,
    );
  }
  function rosette(x, y, z, r, red) {
    const c = red ? 0x863b43 : pick([0x2f6051, 0x436347, 0x538335, 0x2f745c]);
    const tip = red ? 0xff832d : pick([0xa8bd43, 0xdecd52, 0xb1c952, 0xf3ac36]);
    for (let j = 0; j < 10; j++) {
      const k = j / 10;
      frond(
        x,
        y,
        z,
        j * 2.4 + x,
        r * (1 - 0.76 * k),
        r * (0.17 + 0.92 * k),
        r * (0.24 - 0.1 * k),
        r * 0.19,
        c,
        tip,
      );
    }
    if (red)
      for (let i = 0; i < 3; i++)
        rock(x + jitter(0.1), y + 0.64 * r, z + jitter(0.1), 0.053, 0.135, 0.053, 0xff5d22, 0xffdb4a, 5);
  }
  for (let i = 0; i < 1170; i++) {
    const x = range(5, 34),
      z = range(3, 42),
      [d] = clearance(x, z);
    if (d < 0.026 || d > 1.07 || shore(x, z) < 0.77 || road(x, z) < 0.16 || swell(x, z) < -0.28) continue;
    if (stairs.some(([u, v]) => abs(u - x) < 0.82 && abs(v - z) < 0.82)) continue;
    if (x > 27.3 && x < 29 && z > 4.5 && z < 9.5) continue;
    if (
      (z > 30 && x > 12.8 && x < 29.3 && z < 36.45) ||
      (x > 10.6 && x < 15.3 && z < 8.1) ||
      (z > 40.37 && abs(x - 20.5) < 1.58)
    )
      continue;
    at(x, z);
    const y = height(x, z),
      r = min(range(0.18, 0.41), 0.133 + 0.66 * d);
    rock(x, y, z, r * 1.2, r * 0.46, r * 0.82, pick(scoria), pick(tuff), 7);
    if (random() < 0.75) rosette(x, y + 0.06, z, r, random() < 0.23);
    for (let k = 0; k < 3; k++) {
      const u = x + jitter(0.19),
        v = z + jitter(0.174),
        w = range(0.04, 0.133);
      rock(u, height(u, v), v, w, w * 0.93, w * 0.87, 0x523743, pick(tuff), 6);
    }
  }

  // Capped rail stanchions and sagging rope. The lower cable follows the
  // upper one round corners. Short rails leave both ends of each flight open.
  function railing(nodes, h, rail, posts = teal) {
    for (let i = 0; i < nodes.length; i++) {
      const [x, z] = nodes[i];
      at(x, z);
      roundel(x, 0.103, z, 0.118, 0.2, iron, 8);
      roundel(x, h / 2, z, 0.069, h, posts, 8);
      roundel(x, h - 0.12, z, 0.081, 0.061, ivory, 8);
      roundel(x, h, z, 0.094, 0.09, brass, 8);
      roundel(x, h + 0.056, z, 0.072, 0.04, gold, 8);
      if (!i) continue;
      const [u, v] = nodes[i - 1];
      for (const k of [0.51, 0.95]) {
        const a = [];
        for (let j = 0; j <= 5; j++) {
          const t = j / 5;
          a.push([u + (x - u) * t, h * (k - 0.108 * sin(PI * t)), v + (z - v) * t]);
        }
        sweep(a, k > 0.6 ? 0.038 : 0.022, k > 0.6 ? rail : iron, 6);
      }
    }
  }
  function treads(x, z, w, pass = false) {
    at(x, z);
    block(x, 0.025, z, w, 0.036, 0.99, ink);
    for (let j = 0; j < 5; j++) {
      const v = z - 0.394 + j * 0.197;
      block(x, 0.051, v, w - 0.084, 0.037, 0.182, j % 2 ? slate : 0x73959f, 0.012);
      block(x, 0.065, v + 0.071, w - 0.09, 0.024, 0.043, j === 0 || j === 4 ? ivory : gold, 0.008);
      for (const side of [-1, 1])
        roundel(x + side * (w * 0.5 - 0.113), 0.074, v - 0.022, 0.023, 0.014, iron, 6);
    }
    for (const s of [-1, 1]) {
      const u = x + s * (w / 2 + 0.031);
      block(u, 0.097, z, 0.087, 0.18, 1.02, iron);
      railing(
        [
          [u, z - 0.47],
          [u, z + 0.47],
        ],
        pass ? 0.61 : 0.48,
        gold,
      );
    }
  }
  for (const [x, z] of stairs) treads(x, z, 0.97);
  for (let j = 0; j < 3; j++) treads(20.5, 41 + j, 1.93, true);

  // The two-tile spur carries a bolted observation deck. Only the socket
  // and its gimbals are static; the cartridge owns the meteorite state.
  {
    const { x, z } = machine;
    at(x, z);
    block(x - 1.92, 0.018, z + 0.52, 4.76, 0.033, 1.91, ink);
    for (let j = 0; j < 19; j++) {
      const u = x - 4.15 + j * 0.247;
      block(u, 0.041, z + 0.52, 0.23, 0.025, 1.86, pick([0xa96343, 0xb6734e, 0xca8154, 0x965338]), 0.009);
      for (const t of [-0.28, 1.32]) roundel(u, 0.059, z + t, 0.023, 0.014, iron, 6);
    }
    for (const t of [-0.43, 1.47]) {
      block(x - 1.88, 0.067, z + t, 4.8, 0.093, 0.111, iron);
      block(x - 1.88, 0.116, z + t, 4.74, 0.025, 0.033, gold);
    }
    railing(
      [
        [9.85, 5.55],
        [11.29, 5.55],
        [12.77, 5.55],
        [14.43, 5.55],
        [14.56, 6.53],
        [14.56, 7.46],
      ],
      0.7,
      ivory,
    );
    railing(
      [
        [10.99, 7.52],
        [12.63, 7.52],
        [14.56, 7.46],
      ],
      0.45,
      brass,
    );
    // Drain grilles under the inspection pedestal, feed pipes on its
    // blind side and a bank of enamel controls facing the interaction tile.
    for (let i = 0; i < 2; i++) {
      block(x - 0.25, 0.061, z + 0.77 + i * 0.29, 1.31, 0.025, 0.236, iron);
      for (let j = 0; j < 13; j++)
        block(x - 0.815 + 0.094 * j, 0.079, z + 0.77 + i * 0.29, 0.047, 0.018, 0.201, slate);
    }
    block(x, 0.147, z, 0.984, 0.19, 0.811, ink, 0.077);
    block(x, 0.252, z, 0.941, 0.082, 0.772, brass);
    block(x, 0.459, z, 0.858, 0.371, 0.679, 0x486097, 0.076);
    block(x, 0.593, z, 0.909, 0.152, 0.77, 0xaac9d6);
    block(x, 0.701, z, 0.847, 0.112, 0.701, teal, 0.05);
    for (const k of [-1, 1]) {
      block(x + 0.345 * k, 0.471, z + 0.36, 0.106, 0.39, 0.073, ivory);
      sweep(
        [
          [x + 0.33 * k, 0.24, z + 0.06],
          [x + 0.45 * k, 0.42, z + 0.08],
          [x + 0.49 * k, 0.83, z],
          [x + 0.42 * k, 1.09, z - 0.034],
        ],
        0.052,
        brass,
        8,
      );
      plate(x + 0.411 * k, 1.096, z, 0.099, 0.216, ink);
      plate(x + 0.411 * k, 1.096, z + 0.116, 0.056, 0.044, gold);
    }
    block(x, 0.439, z + 0.359, 0.53, 0.249, 0.099, ink);
    for (let j = 0; j < 3; j++)
      plate(x + (j - 1) * 0.144, 0.44, z + 0.422, 0.048, 0.044, [glass, gold, vermilion][j], 9);
    roundel(x, 0.795, z, 0.325, 0.117, iron, 18);
    roundel(x, 0.878, z, 0.291, 0.053, glass, 20);
    roundel(x, 0.908, z, 0.22, 0.048, ink, 20);
    hoop(x, 1.111, z, 0.438, 0.062, 0x387cb6, 0.17);
    hoop(x, 1.111, z, 0.371, 0.024, glass, 0.17);
    hoop(x, 1.121, z, 0.337, 0.048, 0x8fbdd6, 1.04);
    for (let j = 0; j < 12; j++) {
      const a = (j * tau) / 12;
      plate(
        x + 0.424 * cos(a),
        1.111 + 0.424 * sin(a),
        z + 0.073 * sin(a) + 0.062,
        0.027,
        0.035,
        j % 3 ? ivory : gold,
        7,
      );
    }
    for (let i = -1; i <= 1; i++) {
      const u = x - 1.05 + 0.153 * i;
      sweep(
        [
          [u, 0.072, z - 0.311],
          [u, 0.155, z - 0.347],
          [u, 0.2, z - 0.386],
          [x, 0.217, z - 0.377],
          [x + 0.3, 0.46, z - 0.315],
        ],
        0.036,
        i === 0 ? vermilion : ink,
        6,
      );
    }
  }
  // East lip: the teams face one another across a four-wide path. Put
  // the telescope and warning lamps one step outside their sight lines.
  railing(
    [
      [28.42, 4.85],
      [28.42, 6.16],
      [28.42, 7.71],
      [28.42, 9.16],
    ],
    0.83,
    ivory,
  );
  {
    const x = 28.29,
      z = 7.06;
    at(x, z);
    const y = height(x, z);
    roundel(x, y + 0.32, z, 0.084, 0.67, ink);
    roundel(x, y + 0.627, z, 0.145, 0.167, brass);
    sweep(
      [
        [x + 0.19, y + 0.74, z + 0.1, 0.13],
        [x - 0.52, y + 0.94, z - 0.09, 0.225],
      ],
      0.16,
      teal,
      14,
    );
    sweep(
      [
        [x - 0.49, y + 0.93, z - 0.08],
        [x - 0.59, y + 0.96, z - 0.11],
      ],
      0.238,
      gold,
      14,
    );
    sweep(
      [
        [x - 0.59, y + 0.96, z - 0.11],
        [x - 0.609, y + 0.966, z - 0.116],
      ],
      0.194,
      glass,
      14,
    );
    sweep(
      [
        [x + 0.18, y + 0.74, z + 0.1],
        [x + 0.32, y + 0.7, z + 0.14],
      ],
      0.094,
      ink,
      10,
    );
  }

  // Fencing turns inward on both sides of the gate. End posts are clear
  // of the two guards, their opponents and the later cookie seller.
  function fence(x, z, u, v) {
    const count = Math.ceil(hypot(u - x, v - z) / 1.24);
    for (let i = 0; i <= count; i++) {
      const a = x + ((u - x) * i) / count,
        b = z + ((v - z) * i) / count;
      at(a, b);
      block(a, 0.318, b, 0.157, 0.64, 0.157, teal);
      block(a, 0.094, b, 0.237, 0.19, 0.237, iron);
      block(a, 0.612, b, 0.208, 0.154, 0.208, ivory);
      block(a, 0.712, b, 0.179, 0.073, 0.179, brass);
      if (!i) continue;
      for (const y of [0.258, 0.505])
        block(
          a - (u - x) / count / 2,
          y,
          b - (v - z) / count / 2,
          abs(u - x) / count + 0.076,
          0.109,
          abs(v - z) / count + 0.076,
          y > 0.33 ? 0x87bbba : teal,
        );
    }
  }
  fence(13, 31, 21.2, 31);
  fence(13, 31, 13, 39);
  fence(13, 39, 18, 39);
  fence(18, 39, 18, 40);
  fence(23, 40, 23, 39);
  fence(23, 39, 28.28, 39);
  {
    const { x, z } = routeSign;
    at(x, z);
    for (const s of [-1, 1]) {
      block(x + s * 0.302, 0.413, z, 0.096, 0.829, 0.117, timber);
      block(x + s * 0.302, 0.105, z, 0.156, 0.199, 0.172, iron);
    }
    block(x, 0.795, z, 1.09, 0.676, 0.153, teal, 0.07);
    block(x, 0.789, z + 0.078, 0.959, 0.539, 0.057, ivory);
    block(x, 1.11, z, 1.138, 0.076, 0.201, vermilion);
    block(x, 1.159, z, 0.989, 0.033, 0.179, 0xff9547);
    // Summit and pass pictograms with tiny opposing direction arrows.
    for (const [u, v] of [
      [-0.19, 0.747],
      [-0.02, 0.809],
    ]) {
      const r = v - 0.663;
      sweep(
        [
          [x + u - r, v - 0.029, z + 0.132],
          [x + u, v + r * 0.83, z + 0.132],
          [x + u + r, v - 0.029, z + 0.132],
        ],
        0.035,
        plum,
        6,
      );
    }
    for (const s of [-1, 1]) {
      const v = 0.791 + 0.113 * s,
        u = x + 0.269;
      sweep(
        [
          [u, v - 0.066 * s, z + 0.137],
          [u, v + 0.066 * s, z + 0.137],
        ],
        0.026,
        teal,
      );
      sweep(
        [
          [u - 0.062, v, z + 0.137],
          [u, v + 0.068 * s, z + 0.137],
          [u + 0.062, v, z + 0.137],
        ],
        0.024,
        teal,
      );
    }
    for (const s of [-1, 1])
      for (let i = 0; i < 3; i++)
        rosette(x + 0.38 * s + jitter(0.08), 0.018, z + jitter(0.16), 0.19, i === 0);
  }

  // Cable station. The door recess spans both warps. The rear eave is
  // cut low enough to see the strip of playable ground behind the shed.
  const door = (map.warps[0].x + map.warps[1].x) / 2;
  function wheel(x, y, z, r) {
    plate(x, y, z, r, 0.094, ink, 22);
    hoop(x, y, z + 0.06, r * 0.88, r * 0.088, brass);
    for (let j = 0; j < 8; j++) {
      const t = (tau * j) / 8;
      sweep(
        [
          [x, y, z + 0.066],
          [x + r * 0.82 * cos(t), y + r * 0.82 * sin(t), z + 0.066],
        ],
        r * 0.052,
        slate,
        5,
      );
    }
    plate(x, y, z + 0.11, r * 0.26, 0.154, patina);
    plate(x, y, z + 0.197, r * 0.104, 0.05, ivory, 8);
  }
  function lamp(x, y, z) {
    block(x, y, z, 0.2, 0.37, 0.204, iron);
    block(x, y, z + 0.069, 0.188, 0.251, 0.156, 0xffcc5b);
    block(x, y + 0.183, z, 0.271, 0.078, 0.265, brass);
    block(x, y + 0.088, z + 0.147, 0.137, 0.034, 0.019, ivory);
  }
  {
    at(17, 35);
    const x = 16.96;
    block(x, 1.034, 34.79, 4.96, 2.08, 1.398, 0xffdca0, 0.14);
    block(x, 0.245, 34.55, 5.04, 0.468, 2.048, teal, 0.088);
    block(x, 0.516, 34.54, 5.08, 0.084, 2.054, brass);
    block(x, 1.935, 34.817, 5.06, 0.286, 1.463, teal);
    block(x, 0.417, 33.621, 4.39, 0.844, 1.229, plum, 0.11);
    for (const u of [14.648, 16.219, 18.79, 19.313]) {
      block(u, 1.023, 35.565, 0.168, 2.056, 0.181, teal);
      block(u, 0.267, 35.641, 0.233, 0.399, 0.136, iron);
      block(u, 1.775, 35.632, 0.263, 0.163, 0.163, brass);
    }
    // A shaded pair of sliding doors, brass kick plates and transom.
    block(door, 0.956, 35.546, 2.222, 1.91, 0.135, ink, 0.061);
    for (const s of [-1, 1]) {
      const u = door + s * 0.497;
      block(u, 0.888, 35.623, 0.975, 1.744, 0.105, teal, 0.052);
      block(u, 0.444, 35.68, 0.812, 0.462, 0.042, patina);
      block(u, 0.128, 35.686, 0.921, 0.091, 0.061, brass);
      block(u, 1.201, 35.677, 0.81, 0.82, 0.055, ivory);
      block(u, 1.203, 35.715, 0.71, 0.728, 0.036, glass);
      block(u, 1.367, 35.739, 0.688, 0.371, 0.022, 0x3c859e);
      block(u, 1.188, 35.726, 0.716, 0.047, 0.044, ivory);
      block(u, 0.842, 35.726, 0.054, 1.543, 0.044, ivory);
      block(door + s * 0.113, 0.861, 35.708, 0.061, 0.357, 0.075, gold);
      lamp(door + s * 1.234, 1.261, 35.762);
    }
    block(door, 0.026, 36.119, 2.107, 0.047, 0.77, iron);
    for (let i = 0; i < 11; i++) block(door + (i - 5) * 0.177, 0.055, 36.161, 0.153, 0.035, 0.608, slate);
    block(door, 0.059, 36.481, 2.09, 0.037, 0.053, gold);
    block(door, 2.019, 35.843, 2.653, 0.124, 0.472, ink, 0.053);
    block(door, 2.098, 35.852, 2.633, 0.106, 0.524, teal, 0.049);
    for (let j = 0; j < 15; j++)
      block(door + 0.167 * (j - 7), 2.013, 36.117, 0.155, 0.132, 0.099, j % 2 ? 0xffd66a : ivory);
    // Exposed drive wheel and its little oil-line return.
    block(15.415, 1.174, 35.532, 1.26, 1.255, 0.144, timber);
    block(15.415, 1.161, 35.623, 1.136, 1.095, 0.082, iron);
    wheel(15.404, 1.186, 35.715, 0.494);
    for (const s of [-1, 1]) {
      sweep(
        [
          [15.418 + s * 0.525, 0.074, 35.913],
          [15.418 + s * 0.525, 0.57, 35.913],
          [15.418 + s * 0.388, 0.734, 35.913],
          [15.418 + s * 0.34, 1.08, 35.756],
        ],
        0.054,
        brass,
      );
      block(15.418 + s * 0.525, 0.24, 35.909, 0.164, 0.107, 0.174, teal);
    }
    // Vaulted copper standing-seam roof. Each rib continues over the
    // curved front fascia and is anchored into the low lean-to behind it.
    const roof = (u, t) => [
      x + u * (2.18 + 0.536 * min(1, t * 2)),
      0.576 + 1.598 * min(1, t * 2.04) + (0.179 + 0.661 * (1 - u * u)) * min(1, t * 1.71) - 0.175 * t,
      33.157 + t * 2.894,
    ];
    const sections = [0, 0.187, 0.333, 0.451, 0.523, 0.803, 0.956, 1];
    const front = [];
    for (let j = 0; j <= 24; j++) {
      const u = (j - 12) / 12,
        p = roof(u, 1);
      front.push(p);
      if (j === 0) continue;
      const a = (j - 13) / 12;
      let last;
      for (const t of sections) {
        const c = j % 4 === 2 ? 0xe97426 : j % 3 ? 0xf4872b : 0xf69837;
        const k = vertex(...roof(a, t), c, 0.82 + 0.17 * t);
        vertex(...roof(u, t), c, 1.02 + 0.07 * t);
        if (last !== undefined) quad(last, k, k + 1, last + 1);
        last = k;
      }
      const b = front[j - 1];
      const k = vertex(b[0], 1.946, b[2] - 0.028, teal, 0.6);
      vertex(p[0], 1.946, p[2] - 0.028, teal, 0.6);
      vertex(p[0], p[1] - 0.028, p[2] - 0.028, patina);
      vertex(b[0], b[1] - 0.028, b[2] - 0.028, patina);
      quad(k, k + 1, k + 2, k + 3);
      if (j % 2 === 1)
        sweep(
          sections.map((t) => roof(a, t)),
          0.035,
          0xb44923,
          7,
        );
    }
    for (const s of [-1, 1]) {
      sweep(
        sections.map((t) => roof(s, t)),
        0.091,
        teal,
        10,
      );
      sweep(
        sections.map((t) => roof(s * 0.954, t)),
        0.046,
        ivory,
        7,
      );
      sweep(
        [
          [x + s * 2.705, 2.204, 35.84],
          [x + s * 2.626, 1.908, 35.579],
          [x + s * 2.506, 1.804, 35.513],
          [x + s * 2.506, 0.056, 35.513],
        ],
        0.074,
        teal,
      );
    }
    sweep(front, 0.097, plum, 8);
    sweep(
      front.map(([a, b, c]) => [a, b + 0.038, c + 0.052]),
      0.055,
      gold,
      8,
    );
    sweep(
      front.map(([a, b, c]) => [a, b - 0.147, c]),
      0.04,
      ivory,
      7,
    );
    // Ridge ventilator and louvres.
    block(x - 0.209, 2.889, 35.126, 1.782, 0.241, 0.698, teal, 0.078);
    for (let j = 0; j < 8; j++) block(x - 0.88 + 0.192 * j, 3.026, 35.126, 0.111, 0.058, 0.563, 0x7fcdca);
    for (const s of [-1, 1]) block(x - 0.209, 3.038, 35.126 + s * 0.311, 1.81, 0.083, 0.072, ivory);
    // Cable-car roundel with an enamel cabin suspended below the grip.
    plate(door, 2.434, 36.105, 0.491, 0.186, ink, 32);
    plate(door, 2.434, 36.216, 0.429, 0.069, ivory, 32);
    sweep(
      [
        [door - 0.269, 2.636, 36.268],
        [door + 0.253, 2.711, 36.268],
      ],
      0.025,
      teal,
      6,
    );
    block(door, 2.591, 36.265, 0.076, 0.172, 0.044, teal);
    block(door, 2.349, 36.265, 0.528, 0.343, 0.058, vermilion, 0.066);
    for (const s of [-1, 1]) block(door + 0.112 * s, 2.392, 36.306, 0.183, 0.124, 0.04, ink);
    for (const u of [14.57, 19.39]) {
      block(u, 0.176, 36.078, 0.682, 0.305, 0.608, timber, 0.062);
      block(u, 0.306, 36.078, 0.722, 0.076, 0.644, brass);
      for (let j = 0; j < 4; j++)
        rosette(u + jitter(0.202), 0.299, 36.113 + jitter(0.144), range(0.194, 0.336), j % 2 === 0);
    }
  }

  // The support's feet sit on 264. A split frame leaves a window for
  // players passing behind it. The two ropes dip together between wheels.
  {
    at(28, 35);
    block(28, 0.177, 35, 0.913, 0.352, 0.784, iron, 0.075);
    block(28, 0.34, 35, 0.945, 0.102, 0.811, brass);
    for (const s of [-1, 1]) {
      const u = 28 + s * 0.329;
      block(u, 1.174, 35, 0.149, 1.812, 0.326, teal);
      for (const y of [0.511, 1.98]) block(u, y, 35, 0.191, 0.114, 0.35, ivory);
      for (const z of [34.67, 35.366]) {
        sweep(
          [
            [u, 0.38, z],
            [u, 1.21, 35],
            [u, 1.85, 35],
            [u, 2.124, 35.453],
          ],
          0.061,
          patina,
        );
        roundel(u, 0.401, z, 0.095, 0.092, ink, 8);
      }
    }
    const ropes = [35.609, 35.795];
    for (const v of ropes) {
      block(28, 2.117, v, 1.263, 0.153, 0.139, teal);
      for (let i = -1; i <= 1; i++) wheel(28 + i * 0.348, 2.294, v, 0.163);
    }
    for (const s of [-1, 1]) {
      sweep(
        [
          [28 + s * 0.329, 1.91, 35],
          [28 + s * 0.329, 2.142, 35.749],
          [28 + s * 0.329, 2.536, 35.749],
        ],
        0.053,
        teal,
      );
      block(28 + s * 0.329, 2.081, 35.42, 0.177, 0.148, 0.957, iron);
    }
    block(28, 2.526, 35.769, 1.482, 0.094, 0.39, vermilion);
    block(28, 2.577, 35.769, 1.315, 0.057, 0.354, gold);
    roundel(28.439, 2.672, 35.815, 0.1, 0.137, ink, 9);
    roundel(28.439, 2.781, 35.815, 0.088, 0.127, 0xff601a, 9);
    at(19.4, 35.6);
    block(19.4, 2.38, 35.61, 0.736, 0.179, 0.63, teal);
    wheel(19.489, 2.499, 35.758, 0.195);
    for (const z of ropes) {
      at(23.5, 35);
      const wire = [];
      for (let i = 0; i <= 16; i++) {
        const t = i / 16;
        wire.push([19.38 + t * 8.62, 2.549 - 0.11 * t - 0.077 * sin(PI * t), z]);
      }
      sweep(wire, 0.019, ink, 5);
      for (let i = 0; i < 3; i++) {
        at(30.5 + 5 * i, 38 + 4.75 * i);
        sweep(
          [
            [28 + i * 5, 2.439 - 0.092 * i, z + i * 4.75],
            [33 + i * 5, 2.439 - 0.092 * (i + 1), z + 4.75 * (i + 1)],
          ],
          0.019,
          ink,
          5,
        );
      }
    }
    at(33, 40);
    const start = g.p.length;
    // Returning cabin over the falling east flank, a little beyond the fence.
    for (const s of [-1, 1]) {
      wheel(34 + s * 0.175, 2.484, 38.499 + s * 0.087, 0.109);
      sweep(
        [
          [34 + s * 0.32, 1.785, 38.36],
          [34 + s * 0.06, 2.189, 38.36],
          [34 + s * 0.17, 2.49, 38.36 + s * 0.09],
        ],
        0.047,
        ink,
      );
    }
    block(34, 1.111, 38.357, 1.436, 1.275, 1.102, vermilion, 0.203);
    block(34, 1.337, 38.357, 1.492, 0.639, 1.165, ink, 0.128);
    block(34, 1.032, 38.357, 1.513, 0.091, 1.16, ivory);
    block(34, 1.737, 38.357, 1.604, 0.19, 1.268, gold, 0.081);
    block(34, 0.582, 38.357, 1.291, 0.205, 1.081, plum, 0.081);
    for (let i = -1; i <= 1; i++) {
      block(34 + 0.447 * i, 1.367, 38.928, 0.373, 0.439, 0.072, glass);
      block(34 + 0.447 * i, 1.452, 38.971, 0.356, 0.253, 0.018, 0x4993ac);
    }
    for (const s of [-1, 1]) {
      block(34 + s * 0.729, 1.367, 38.357, 0.071, 0.448, 0.885, 0x6bb6ba);
      block(34 + s * 0.386, 0.803, 38.917, 0.163, 0.073, 0.062, ivory);
    }
    plate(34, 0.809, 38.945, 0.135, 0.08, ivory);
    plate(34, 0.809, 38.991, 0.068, 0.03, teal);
    const turn = 0.34;
    for (let i = start; i < g.p.length; i += 3) {
      const dx = g.p[i] - 34,
        dz = g.p[i + 2] - 38.357;
      g.p[i] = 33 + dx * cos(turn) - dz * sin(turn);
      g.p[i + 2] = 40.45 + dx * sin(turn) + dz * cos(turn);
    }
  }

  // Silver-tipped mountain firs. Overlapping skirts are lobed in pairs
  // with a line of ash along the upward-facing side of each spray.
  function fir(x, z, r, h) {
    at(x, z);
    const y = height(x, z) - 0.06;
    const cold = random(),
      base = mix(0x13494b, 0x245358, cold);
    const mid = mix(0x36805a, 0x487c76, cold),
      tip = mix(0xa7bd61, 0xb6c4ae, cold);
    const phase = range(0, tau),
      n = x < 9 || x > 32 || z > 43 ? 12 : 18;
    const stem = height(x, z) + 0.43 * h;
    sweep(
      [
        [x, y, z, r * 0.186],
        [x + 0.048, stem, z, r * 0.086],
      ],
      0.1,
      timber,
      7,
    );
    for (let i = 0; i < 4; i++) {
      const w = r * (1 - 0.169 * i),
        top = y + h * (0.62 + 0.132 * i),
        dx = 0.118 * i * r;
      let last;
      for (const [t, k, c, l] of [
        [0, 0.27, base, 0.31],
        [0.11, 1, base, 0.78],
        [0.19, 0.94, mid, 0.91],
        [0.32, 0.693, tip, 0.99],
        [0.75, 0.338, mid, 1.02],
      ]) {
        const a = g.p.length / 3;
        for (let j = 0; j < n; j++) {
          const q = (tau * j) / n + phase + i * 0.773;
          const lobe = 0.12 * cos(3 * q) + 0.048 * sin(5 * q) + (j % 2 ? 0.03 : -0.171);
          const R = w * k * (1 + lobe);
          vertex(
            x + dx + cos(q) * R,
            top - h * 0.437 * (1 - t + k * lobe * 0.52),
            z + sin(q) * R,
            c,
            l * (0.9 + 0.13 * sin(q * 4)),
          );
        }
        if (last !== undefined) join(last, a, n);
        else cap(a, n, vertex(x + dx, top - h * 0.465, z, base, 0.38), true);
        last = a;
      }
      cap(last, n, vertex(x + dx + 0.086 * r, top, z, tip, 1.22));
      for (let j = 0; j < 9; j++) {
        const a = ((j * 2 + 1) * tau) / 18 + phase + i * 0.773;
        frond(
          x + dx,
          top - h * 0.083,
          z,
          a,
          w * range(0.94, 1.19),
          -h * range(0.25, 0.359),
          w * 0.178,
          0.034 * h,
          mid,
          tip,
        );
      }
    }
    for (let i = 0; i < 4; i++) {
      const a = i * 1.58 + phase;
      rosette(x + r * 0.48 * cos(a), y + 0.04, z + r * 0.48 * sin(a), r * 0.407, i === 0);
    }
  }
  // 2cc and 2cd are the root tiles. Thin the dense rows down the pass
  // into groups, leaving daylight between the trees at the stair opening.
  const planted = [];
  for (let z = 27; z < map.height; z++)
    for (let x = 0; x < map.width; x++) {
      const id = map.tile(x, z);
      if ((id !== 0x2cc && id !== 0x2cd) || (z >= 41 && abs(x - 20.5) < 1.55)) continue;
      if (planted.some(([a, b]) => hypot(x - a, z - b) < 1.36) && z !== 38) continue;
      if (x > 31 && x < 37 && z > 35 && z < 43) continue;
      planted.push([x, z]);
      const [d, cap] = clearance(x, z);
      const inner = z === 38 && x >= 14 && x <= 29;
      const r = inner ? 0.516 : min(0.97, 0.197 + d * 0.753);
      fir(x + jitter(0.065), z + jitter(0.082), r, inner ? 1.34 : min(cap * 0.81, r * range(2.29, 3.58)));
    }
  for (let j = 0; j < 61; j++) {
    const x = range(6, 35),
      z = range(39.71, 44.85);
    if (abs(x - 20.5) < 2.39 || walk(round(x), round(z)) || (x > 18 && x < 23 && z < 42)) continue;
    at(x, z);
    const r = range(0.26, 0.61);
    rock(x, height(x, z), z, r, r * 0.66, r * 0.78, iron, 0x758759, 7);
    rosette(x, height(x, z) + r * 0.44, z, r * 0.95, j % 5 === 0);
  }

  // Mineral traces in the crater apron. The cooled tongues are almost
  // flush with the path; broken light edges show where the crust split.
  function trace(x, z, dir, len, width, c) {
    at(x, z, 1);
    let last;
    const dx = cos(dir),
      dz = sin(dir),
      phase = range(0, tau);
    for (let j = 0; j <= 9; j++) {
      const t = j / 9;
      const a = (t - 0.5) * len,
        b = width * (1.33 * sin(t * 5 + phase) + jitter(0.36));
      const u = x + a * dx - b * dz,
        v = z + a * dz + b * dx;
      const w = width * (0.04 + sin(PI * t)) * range(0.63, 1.23);
      const y = 0.023 + 0.004 * sin(t * PI);
      const i = vertex(u - w * dz, y, v + w * dx, c, 0.63);
      vertex(u, y + 0.005, v, c, 0.89);
      vertex(u + w * dz, y, v - w * dx, c, 1.13);
      if (last !== undefined) {
        quad(last, i, i + 1, last + 1);
        quad(last + 1, i + 1, i + 2, last + 2);
      }
      last = i;
    }
  }
  for (const [x, z, dir, length] of [
    [20.3, 16.72, 0.21, 3.6],
    [25.1, 18.6, -0.97, 2.56],
    [21.2, 20.48, 0.36, 3.21],
    [16.25, 18.54, 0.19, 2.2],
    [29.6, 13.51, -0.55, 2.36],
    [30.63, 8.1, 1.69, 2.07],
    [9.1, 8.39, -0.38, 1.72],
    [22.02, 26.14, -0.08, 2.57],
    [24.31, 30.41, -0.12, 1.72],
    [12.9, 16.75, 0.09, 1.82],
  ]) {
    for (let i = 0; i < 8; i++) {
      const offset = jitter(0.58);
      trace(
        x + offset * sin(dir),
        z - offset * cos(dir),
        dir + jitter(0.18),
        length * range(0.23, 1),
        range(0.017, 0.066),
        pick([0xae6046, 0xc6754a, 0xe6a968, 0xffc474]),
      );
    }
  }

  // Pockets of fireweed and wind-combed bunchgrass root in cracks at
  // the edge of the trail. Keep the active trainer lanes down to stubble.
  function tuft(x, y, z, r, c, tip) {
    for (let i = 0; i < 9; i++) {
      const a = 2.4 * i,
        l = r * range(0.35, 1.12),
        h = r * range(0.31, 1.12);
      const dx = cos(a) * l,
        dz = sin(a) * l,
        w = 0.112 * r;
      const k = vertex(x - w * sin(a), y, z + w * cos(a), c, 0.46);
      vertex(x + w * sin(a), y, z - w * cos(a), c, 0.68);
      vertex(x + 0.38 * dx - 0.7 * w * sin(a), y + 0.62 * h, z + 0.38 * dz + 0.7 * w * cos(a), c, 0.88);
      vertex(x + 0.38 * dx + 0.7 * w * sin(a), y + 0.62 * h, z + 0.38 * dz - 0.7 * w * cos(a), tip, 0.91);
      vertex(x + dx + 0.3 * h, y + h, z + dz, tip, 1.19);
      g.i.push(k, k + 2, k + 1, k + 1, k + 2, k + 3, k + 2, k + 4, k + 3);
    }
  }
  function fireweed(x, y, z, r) {
    const bloom = pick([0xff5e2b, 0xff9031, 0xffcf44, 0xffedbd]);
    for (let i = 0; i < 4; i++) {
      const a = i * 2.4,
        u = x + cos(a) * r * 0.46,
        v = z + sin(a) * r * 0.46,
        h = y + r * range(0.8, 1.51);
      sweep(
        [
          [x, y, z],
          [u, h, v],
        ],
        0.012,
        0x598342,
        4,
      );
      for (let j = 0; j < 5; j++) {
        const q = (j * tau) / 5,
          dx = cos(q) * 0.068,
          dz = sin(q) * 0.068;
        const p = vertex(u, h, v, 0xf1991d, 0.85);
        vertex(u + dx * 0.73 - dz * 0.53, h + 0.026, v + dz * 0.73 + dx * 0.53, bloom);
        vertex(u + dx, h + 0.044, v + dz, bloom, 1.14);
        vertex(u + dx * 0.73 + dz * 0.53, h + 0.026, v + dz * 0.73 - dx * 0.53, bloom);
        quad(p, p + 1, p + 2, p + 3);
      }
    }
  }
  for (let i = 0; i < 5600; i++) {
    const x = range(6, 34),
      z = range(4, 41);
    const [d] = clearance(x, z);
    if (d < -0.43 || d > 0.19 || road(x, z) < 0.02 || shore(x, z) < 0.86) continue;
    if ((x > 9.36 && x < 14.97 && z < 7.94) || (x > 12.5 && x < 20.34 && z > 31 && z < 36.58)) continue;
    if (stairs.some(([u, v]) => abs(u - x) < 0.7 && abs(v - z) < 0.89) || (z > 39.6 && abs(x - 20.5) < 1.74))
      continue;
    at(x, z);
    const y = height(x, z) + 0.008,
      green = swell(x * 0.7, z * 0.84) > 0.06;
    const size = min(range(0.154, 0.377), 0.196 + 0.47 * d);
    if (size < 0.07) continue;
    const c = green ? 0x507f38 : 0xbb5a2a,
      tip = green ? 0xc5d852 : 0xffbd46;
    tuft(x, y, z, size, c, tip);
    if (random() < 0.26 && d > -0.088) fireweed(x, y, z, size * 1.34);
    if (random() < 0.49) tuft(x + 0.17, y, z + 0.04, size * 0.66, c, tip);
  }
  // Smaller, low clusters out in the open, where wind has carried the seed.
  for (let i = 0; i < 1700; i++) {
    const x = range(6, 33),
      z = range(5, 40);
    if (!walk(round(x), round(z)) || road(x, z) < 0.18 || swell(x, z) < 0.15) continue;
    if ((x > 9.26 && x < 15 && z < 8.13) || (x > 12.5 && x < 20.34 && z > 31 && z < 36.58)) continue;
    if (map.events.some((p) => hypot(p.x - x, p.z - z) < 0.57)) continue;
    at(x, z);
    const a = range(0, tau);
    for (let j = 0; j < 4; j++) {
      const r = range(0.051, 0.115);
      tuft(x + r * j * cos(a), 0.015, z + r * j * sin(a), r, 0x998040, j % 3 ? 0xdec55c : 0xff9c38);
    }
  }

  // Broken incandescent streaks around the lips of each cone. Long
  // trajectories end in the pool, short ones cool to little glass beads.
  for (const [x, z, r] of vents) {
    at(x, z);
    for (let j = 0; j < 11; j++) {
      const a = j * 2.4,
        u = r * cos(a),
        v = r * sin(a);
      const arc = [],
        h = range(0.84, 1.61) * r,
        extent = range(0.97, 1.68);
      for (let k = 0; k <= 12; k++) {
        const t = k / 12,
          d = 0.12 + t * extent,
          y = 0.13 + 4 * t * (1 - t) * h;
        const color = mix(0xff4515, 0xffd22c, 1 - smooth(t, 0.21, 0.62));
        color.r *= 1.66;
        const p = [x + u * d, y, z + v * d];
        if (k < 6 + (j % 5)) arc.push([...p, r * (0.074 - 0.065 * t), color]);
        else if (k < 12 && k % 2) rock(...p, 0.027 * r, 0.052 * r, 0.027 * r, 0xff4209, 0xffc331, 5);
      }
      sweep(arc, 0.025, vermilion, 5);
    }
    for (let j = 0; j < 12; j++) {
      const a = j * 0.55,
        w = range(0.16, 0.42),
        d = r * range(0.92, 1.49);
      const arc = [];
      for (let k = 0; k <= 6; k++) {
        const t = a + (w * k) / 6,
          u = x + cos(t) * d,
          v = z + sin(t) * d;
        const y = lava(u, v, shore(u, v))[1] + 0.014;
        arc.push([u, y, v, 0.006 + 0.026 * sin((PI * k) / 6)]);
      }
      sweep(arc, 0.024, 0xffe455, 5);
    }
  }

  // In portrait the camera looks well past the north edge. The far
  // ridges rise from the ash haze in overlapping, wind-cut silhouettes.
  function rangeLine(z, h, base, light, frequency) {
    let last;
    const profile = [
      [0, 2.8, 0.43],
      [0.37, 2.04, 0.67],
      [0.69, 0.92, 0.86],
      [0.85, 0.46, 1],
      [1, 0, 1.23],
    ];
    for (let j = 0; j <= 114; j++) {
      const x = j * 0.65 - 17,
        p = frequency * x;
      const peak =
        0.68 + 0.17 * sin(0.71 * p) + 0.124 * cos(p * 1.41) + 0.067 * sin(p * 3.13) + jitter(0.059);
      const ridge = z + 1.06 * sin(p * 0.65) + jitter(0.29);
      const row = profile.map(([t, d, k]) => [
        x + 0.66 * t + 0.15 * cos(p * 4 + t),
        h * peak * t - 0.13 * (1 - t),
        ridge + d + sin(p * 2) * 0.38 * (1 - t),
        mix(base, light, smooth(t, 0.22, 0.98)),
        k * (0.87 + 0.17 * sin(p * 4.61) + 0.08 * sin(3.29 * p + t)),
      ]);
      if (last) {
        at(floor(x / 10) * 10 + 5, z);
        const a = g.p.length / 3;
        for (const point of last) vertex(...point);
        for (const point of row) vertex(...point);
        for (let i = a; i < a + 4; i++) quad(i, i + 5, i + 6, i + 1);
      }
      last = row;
    }
  }
  rangeLine(-16, 10.7, 0x766081, 0xffc38b, 0.63);
  rangeLine(-9.1, 6.63, 0x493c60, 0xcc8279, 0.92);
  rangeLine(-5.6, 4.07, 0x56394f, 0xd97652, 1.34);
  for (let j = 0; j < 52; j++) {
    const x = j * 0.99 - 6,
      z = range(-4.24, -1.75),
      w = range(0.73, 1.85);
    crag(x, z, w, range(0.84, 1.62), range(1.17, 3.24));
  }
  // Carry broken ledges round the sides. Use wider masses here so the
  // darker bands recede behind the slender pipes of the inner wall.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 34; i++) {
      const x = 19.5 + side * range(17.42, 20.4),
        z = i * 1.16 - 2;
      const w = range(0.88, 1.97),
        h = range(1.31, 3.2);
      crag(x, z, w, w * range(0.71, 1.33), h);
      at(x + side * 2.68, z);
      rock(x + side * 2.68, 0.02, z, 2.54, h * 0.72, w * 1.53, 0x494058, 0x88505a);
      for (let j = 0; j < 4; j++) {
        const u = x + side * range(-1.11, 1.14),
          v = z + jitter(0.78);
        const a = range(0.4, 0.98);
        rock(u, 0.04, v, a, h * range(0.72, 1.34), a * 0.89, 0x6b3646, pick(tuff));
      }
    }
  }
  for (let i = 0; i < 30; i++) {
    const x = range(24.79, 28.19),
      z = range(5, 9.09),
      r = range(0.088, 0.42);
    at(x, z);
    rock(x, 0.017, z, r, r * 0.59, r * 0.71, 0x682538, 0x773842, 6, 0.56);
  }

  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.83, side: T.DoubleSide });
  for (const { p, c, i, material: kind } of bins.values()) {
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    geo.setAttribute("color", new T.Float32BufferAttribute(c, 3));
    geo.setIndex(i);
    geo.computeVertexNormals();
    const mesh = new T.Mesh(geo, material);
    mesh.userData.fieldMaterial = kind;
    root.add(mesh);
  }
}
