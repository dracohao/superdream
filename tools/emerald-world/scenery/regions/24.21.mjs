// Mt. Pyre — the pilgrims' switchbacks. Both objects are live, flag-controlled
// pickups (Max Potion and Skill Swap). The two background events are offerings
// hidden in the gold stones, not signboards.
export const name = "Mt. Pyre";
export const actors = {};

export default function exterior({ T, root, map, random, path }) {
  const { sin, cos, PI, floor, round, abs, min, max, hypot, sqrt, exp } = Math;
  const { width, height, tile, solid } = map;
  const tau = PI * 2,
    smooth = T.MathUtils.smoothstep;
  const range = (lo, hi) => lo + (hi - lo) * random();
  const jitter = (r) => range(-r, r);
  const pick = (values) => values[floor(random() * values.length)];
  const clamp = (x) => max(0, min(1, x));
  const colors = new Map();
  function paint(c) {
    if (c.isColor) return c;
    if (!colors.has(c)) colors.set(c, new T.Color(c));
    return colors.get(c);
  }
  const mix = (a, b, t) => paint(a).clone().lerp(paint(b), clamp(t));
  const ink = 0x252039,
    plum = 0x533446,
    cedar = 0x884732,
    bark = 0x563139;
  const lacquer = 0xce3526,
    silk = 0xff5533,
    wine = 0x8a2034;
  const bronze = 0x985331,
    gilt = 0xf4ac44,
    ivory = 0xffe5a3,
    paper = 0xfff4d0;
  const patina = 0x398882,
    teal = 0x194a56,
    slate = 0x41465e;

  // One indexed mesh per neighbourhood. All surfaces are opaque, including
  // the shadows in the cliff cuts and the backlit edges of the cloud sea.
  const chunks = new Map();
  let g;
  function at(x, z, material = 0) {
    const key = [floor((x + 0.5) / 5), floor((z + 0.5) / 5), material].join();
    if (!chunks.has(key)) chunks.set(key, { p: [], c: [], i: [], material });
    g = chunks.get(key);
  }
  function point(x, y, z, c, light = 1) {
    const tint = paint(c);
    g.c.push(tint.r * light, tint.g * light, tint.b * light);
    return g.p.push(x, y, z) / 3 - 1;
  }
  function face(a, b, c, d) {
    g.i.push(a, b, c, a, c, d);
  }
  function join(a, b, n) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      face(a + i, b + i, b + j, a + j);
    }
  }
  function cap(a, center, n, bottom = false) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      if (bottom) g.i.push(a + i, a + j, center);
      else g.i.push(a + i, center, a + j);
    }
  }
  // Profiling the collars separately keeps a crisp edge on metal inlay.
  function turn(x, y, z, profile, n = 8, angle = PI / n, stretch = 1) {
    let last;
    for (const [h, r, c] of profile) {
      const start = g.p.length / 3;
      for (let i = 0; i < n; ++i) {
        const a = angle + (i * tau) / n;
        point(x + r * cos(a), y + h, z + r * stretch * sin(a), c, 0.94 + 0.06 * cos(3 * a));
      }
      if (last === undefined) cap(start, point(x, y + h, z, c), n, true);
      else join(last, start, n);
      last = start;
    }
    const [h, , c] = profile.at(-1);
    cap(last, point(x, y + h, z, c), n);
  }
  function limb(nodes, color, sides = 6) {
    const line = nodes.map(([x, y, z]) => new T.Vector3(x, y, z));
    let across = new T.Vector3(0, 0, 1);
    for (let k = 0; k < line.length; ++k) {
      const axis = (line[k + 1] ?? line[k])
        .clone()
        .sub(line[k - 1] ?? line[k])
        .normalize();
      if (abs(axis.dot(across)) > 0.96) across.set(1, 0, 0);
      const up = across.cross(axis).normalize();
      across = axis.clone().cross(up);
      const [x, y, z, r, c = color] = nodes[k],
        a = g.p.length / 3;
      for (let i = 0; i < sides; ++i) {
        const t = (i * tau) / sides,
          u = r * cos(t),
          v = r * sin(t);
        point(
          x + u * across.x + v * up.x,
          y + u * across.y + v * up.y,
          z + u * across.z + v * up.z,
          c,
          0.86 + 0.14 * cos(t * 3 + 0.16 * k),
        );
      }
      if (k) join(a - sides, a, sides);
      if (k === 0 || k === line.length - 1) cap(a, point(x, y, z, c), sides, !k);
    }
  }
  // A chipped octagonal footprint with a rolled lip. Used for horizontal
  // masonry, from individual treads to the foot of a memorial.
  function slab(x, y, z, w, h, d, c, bevel = 0.04, lean = 0) {
    const b = min(w * 0.19, d * 0.26, bevel),
      a = w * 0.5,
      f = d * 0.5;
    const shape = [
      [a, -f + b],
      [a, f - b],
      [a - b, f],
      [-a + b, f],
      [-a, f - b],
      [-a, -f + b],
      [-a + b, -f],
      [a - b, -f],
    ];
    const first = g.p.length / 3;
    for (const [dy, s, k] of [
      [0, 0, 0.51],
      [h * 0.7, 0, 0.79],
      [h, b * 0.63, 1.06],
    ]) {
      const base = g.p.length / 3;
      for (const [u, v] of shape)
        point(x + u * (1 - s / a) + (lean * dy) / h, y + dy, z + v * (1 - s / f), c, k);
      if (base > first) join(base - 8, base, 8);
    }
    cap(first + 16, point(x + lean, y + h, z, c, 1.12), 8);
  }
  // Irregular ovals with pigment turning from cool reflected light to a
  // narrow sun-facing crest. Cover, foliage and mist share this silhouette.
  function tuft(x, y, z, rx, ry, rz, shade, sun, n = 7, lean = 0, noise = 0.09) {
    const phase = random() * tau,
      start = g.p.length / 3;
    for (const [dy, r, k] of [
      [-0.59, 0.74, 0],
      [0.04, 1, 0.32],
      [0.69, 0.72, 0.82],
    ]) {
      const base = g.p.length / 3;
      for (let i = 0; i < n; ++i) {
        const a = phase + (tau * i) / n,
          u = cos(a),
          v = sin(a);
        const s = r * (1 + noise * sin(3 * a + phase) + jitter(noise * 0.48));
        point(
          x + rx * (s * u + dy * lean),
          y + ry * (dy + jitter(noise)),
          z + rz * s * v,
          mix(shade, sun, k + 0.11 * u + jitter(noise)),
        );
      }
      if (base > start) join(base - n, base, n);
    }
    cap(start, point(x - lean * rx, y - ry, z, shade, 0.77), n, true);
    cap(start + 2 * n, point(x + lean * rx, y + ry, z, sun, 1.04), n);
  }

  // Several mountain-top tiles on the TM spur have exactly the same tile
  // ID as the impassable mountain. Trace from the door using collision.
  const cells = new Set(),
    queue = [map.warps.find((w) => w.to === "24.15")];
  const key = (x, z) => z * width + x;
  const walk = (x, z) => x >= 0 && x < width && cells.has(key(x, z));
  for (const { x, z } of queue) {
    if (x < 0 || z < 0 || x >= width || z >= height || solid(x, z) || walk(x, z)) continue;
    cells.add(key(x, z));
    queue.push({ x: x + 1, z }, { x: x - 1, z }, { x, z: z + 1 }, { x, z: z - 1 });
  }
  const grave = (x, z) =>
    x >= 0 && z >= 0 && x < width && z < height && (tile(x, z) === 0x324 || tile(x, z) === 0x325);
  // Continue the summit stair into the cloud behind the pair of north warps.
  const opening = (x, z) => walk(x, z) || (z < 10 && abs(x - 19.5) < 1);
  const near = (x, z) => opening(x, z) || grave(x, z);
  function clearance(x, z) {
    const X = round(x),
      Z = round(z),
      inside = near(X, Z);
    let distance = 3,
      ceiling = 5.2;
    for (let v = Z - 5; v <= Z + 3; ++v)
      for (let u = X - 3; u <= X + 3; ++u) {
        const clear = near(u, v);
        const dx = max(0, abs(x - u) - 0.34),
          dz = max(0, abs(z - v) - 0.34);
        if (clear !== inside) distance = min(distance, sqrt(dx * dx + dz * dz) - 0.16);
        // Low on the camera side. This also protects the two collectible
        // sightlines after the compiler has taken them out of map.events.
        if (clear && z > v + 0.18) ceiling = min(ceiling, 0.08 + 0.74 * (z - v) + 2.1 * max(0, dx - 0.19));
      }
    return [inside ? -distance : distance, ceiling];
  }
  const swell = (x, z) =>
    0.52 * sin(1.86 * x + sin(1.7 * z)) + 0.3 * cos(2.81 * z - x) + 0.18 * sin(5.5 * x + 3 * z);
  const stairs = [
    // centre, north edge, south edge, width
    [28, 37.5, 41.5, 3],
    [14.5, 37.5, 38.5, 2],
    [9.5, 28.5, 33.5, 2],
    [25, 20.5, 23.5, 3],
    [26.5, 17.5, 18.5, 2],
    [19.5, 14.5, 16.5, 2],
  ];
  // Keep a little flat shelf under every lantern instead of sinking its
  // foot into whatever fracture happens to run through the station.
  const lamps = [
    // x, z, plinth height, scale
    [8.23, 42.18, 0.295, 0.95],
    [11.77, 42.18, 0.295, 0.95],
    [26.12, 41.16, 0.42, 1.06],
    [29.85, 41.16, 0.42, 1.06],
    [30.04, 39.08, 0.184, 0.54],
    [8.11, 33.03, 0.37, 0.97],
    [10.91, 33.03, 0.37, 0.97],
    [8.01, 30.72, 0.38, 0.79],
    [11.02, 30.68, 0.38, 0.79],
    [23.11, 23.09, 0.29, 0.851],
    [26.94, 23.11, 0.29, 0.851],
    [18.08, 16.15, 0.19, 0.603],
    [20.93, 16.12, 0.19, 0.603],
    [8.16, 8.33, 0.39, 0.86],
    [17.89, 6.31, 1.77, 0.89],
    [21.1, 6.31, 1.77, 0.89],
  ];
  function recess(x, z) {
    let cut = 1;
    for (const [u, v] of lamps) {
      if (abs(u - x) < 1.24 && abs(v - z) < 1.24) cut = min(cut, smooth(hypot(u - x, v - z), 0.47, 1.24));
    }
    if (z < 10.68 && z > 7.55)
      cut = min(cut, smooth(max(abs(x - 19.5) - 1.83, abs(z - 9.16) - 0.74), 0, 0.77));
    return cut;
  }
  function shelf(x, z, d, limit) {
    if (d < -0.08) return 0;
    const wave = swell(x, z),
      wide = smooth(d, 0.38, 3.2);
    const broken = 0.056 * swell(x * 3, z * 2);
    const wall = smooth(d + broken, -0.046, 0.46 + 0.08 * wave);
    let h = 1.49 + 0.5 * wave + 0.29 * swell(2 * x, z) + wide * (1.24 + 0.78 * sin(x * 0.51 + z * 0.76));
    // The long walls rise to the north. Let stems and silver grass catch
    // the light on the lower shelf, and lose the outer flanks into cloud.
    h *= 1 - 0.74 * smooth(d, 2.05, 3.48);
    h *= 1 - 0.75 * smooth(max(-z, 3 - x, x - 34, z - 47), 0, 4);
    if (abs(x - 10) < 1.52 && z > 40.3 && z < 42.5)
      h *= smooth(max(abs(x - 10) - 0.61, z - 42.42, 41.25 - z), 0, 0.61);
    if (z < 10 && abs(x - 19.5) < 4) h += 1.25 * smooth(10 - z, 0, 5);
    // Rock needles pierce the upper fog under the two distant pines.
    if (z < 4.6)
      h += 2.72 * (1 - smooth(min(hypot(x - 22.88, z - 2.29), hypot(x - 17.01, z + 0.39)), 0.48, 1.85));
    return recess(x, z) * wall * min(h, limit * (0.76 + wave * 0.105));
  }
  // The approach ends at z=45.5. Cut the turf back behind the stone
  // outcrops so their downhill faces show, with a notch below the grotto.
  function falloff(x, z) {
    if (z < 45.5 || x <= 5 || x >= 17) return 0;
    const lip = 46.21 + 0.22 * sin(2.56 * x) + 0.14 * swell(x, z) + 0.38 * cos(x - 7);
    return 0.87 * smooth(z, lip, lip + 0.82) * smooth(min(x - 5, 17 - x), 0, 1.86);
  }
  function level(x, z) {
    return 0.016 + shelf(x, z, ...clearance(x, z));
  }
  // The outdoor brush still supplies field lighting, the underlay and live
  // tall-grass patches. Paint a continuous skin so earth and stone can meet
  // without a seam, and suppress default short grass under the crags.
  // Leave green pockets in the ochre underpainting at the three encounter
  // meadows. The brush derives blade colours from this same path mask.
  for (const [z, r] of [
    [9, 10.45],
    [28.5, 5.96],
    [40.5, 1.97],
    [49, 3.45],
  ])
    path(
      [
        [-2, z],
        [width + 2, z],
      ],
      r,
    );
  for (const [z, left, right] of [
    [21, 8.01, 16.03],
    [36.5, 13.1, 22.23],
    [44.1, 18.45, 27.56],
  ]) {
    path(
      [
        [0, z],
        [left - 4, z],
      ],
      4,
    );
    path(
      [
        [right + 4, z],
        [width, z],
      ],
      4,
    );
  }
  path(
    [
      [13.6, 38.36],
      [16.36, 38.36],
    ],
    0.528,
  );
  const tracks = [];
  function trail(r, nodes) {
    for (let i = 1; i < nodes.length; ++i) {
      const [x, z] = nodes[i - 1],
        a = nodes[i][0] - x,
        b = nodes[i][1] - z;
      tracks.push([x, z, a, b, 1 / (a * a + b * b), r]);
    }
  }
  trail(0.68, [
    [10, 41.9],
    [10.05, 43.54],
    [10.81, 44.3],
    [14.2, 44.64],
    [18.5, 44.29],
    [21, 44.54],
    [26, 44.55],
    [27.81, 43.96],
    [28, 42.7],
    [28, 37.24],
    [27.44, 36.55],
    [24.55, 36.34],
    [21, 36.79],
    [17, 36.17],
    [12, 35.86],
    [9.6, 35.18],
    [9.5, 33.45],
    [9.5, 28.28],
    [10.36, 27.47],
    [14.3, 27.33],
    [18.5, 27.74],
    [21.7, 27.44],
    [24.64, 26.24],
    [25.04, 24.5],
    [25, 20.41],
    [24.21, 19.64],
    [22, 19.52],
    [19.94, 18.84],
    [19.5, 17.7],
    [19.5, 9.86],
  ]);
  trail(0.39, [
    [14.5, 36.36],
    [14.52, 38.65],
    [15.78, 39.59],
    [18.66, 40],
  ]);
  trail(0.36, [
    [25, 19.6],
    [26.41, 19.12],
    [26.53, 16.69],
    [27.2, 15.38],
  ]);
  trail(0.39, [
    [19.91, 18.49],
    [16.2, 18.31],
    [12, 18.59],
    [8.74, 18.14],
    [7.08, 16.85],
    [7.01, 12.58],
    [8.8, 11.88],
    [9.04, 9.09],
  ]);
  trail(0.32, [
    [10.56, 18.42],
    [10.66, 21.13],
    [12.3, 22.08],
    [15.37, 22.35],
  ]);
  function road(x, z) {
    let d = 4;
    for (const [u, v, a, b, len, r] of tracks) {
      const t = clamp(((x - u) * a + (z - v) * b) * len);
      d = min(d, hypot(x - u - a * t, z - v - b * t) - r);
    }
    return d + 0.106 * swell(x * 2, z * 2) + 0.053 * cos(11 * x + 9 * z) + 0.027 * sin(x * 23 - z * 14);
  }
  function ground(x, z, d) {
    const u = round(x),
      v = round(z),
      t = v < 0 ? 1 : tile(u, v);
    const noise = 0.58 * swell(x, z) + 0.32 * swell(x * 3, z * 3) + 0.1 * sin(x * 21 - z * 23);
    const fog = smooth(28 - z, 1, 10);
    const grass = mix(0x488c4c, 0xbfda59, 0.58 + noise * 0.57);
    grass.lerp(paint(0x4baf8a), fog * (0.43 + 0.27 * noise));
    if (t === 13) grass.lerp(paint(0x60993e), 0.61);
    const onStone = t >= 0x1d8 && t <= 0x1e2;
    const lane = road(x, z);
    const wear = t === 13 ? 0 : 1 - smooth(lane, -0.14, 0.16);
    let tint = grass.lerp(mix(0xd5955e, 0xffdb90, 0.59 + noise * 0.6), wear);
    if (onStone) tint.lerp(paint(0xd5bd8b), 0.46);
    if (t === 0x71) tint.lerp(paint(0xbb896b), 0.8);
    if (grave(u, v)) tint.lerp(paint(0x3b6054), 0.75);
    tint.lerp(paint(0x244c49), 0.7 * smooth(d, -0.52, 0.05));
    return tint.multiplyScalar(0.94 + 0.1 * noise + jitter(0.055) - 0.14 * exp(-lane * lane * 54));
  }
  function surface(x, z) {
    const [d, limit] = clearance(x, z);
    const cut = falloff(x, z);
    const h = shelf(x, z, d, limit) * (1 - cut);
    let tint;
    if (d < 0.04) tint = ground(x, z, d);
    else {
      const grain = swell(2 * x, z) + 0.32 * swell(x * 4, z * 3);
      const strata = sin(12 * h + grain * 1.7 + 2 * x + z);
      const rock = mix(0x493746, 0xb98062, 0.42 + 0.28 * grain + 0.16 * strata);
      const moss = mix(0x265550, 0x9eba4a, 0.42 + 0.5 * swell(x, z) + 0.16 * grain);
      tint = rock.lerp(moss, 0.93 * smooth(d + 0.08 * grain, 0.18, 0.61));
      tint.lerp(paint(0x252337), 0.46 * (1 - smooth(h, 0, 0.38)));
      tint.lerp(paint(0x7797a5), smooth(d, 1.75, 3) * 0.54);
      if (cut) tint.lerp(mix(0x392c47, 0x355a67, 0.46 + 0.41 * grain), cut);
    }
    const y = 0.016 + h + (d < 0 ? 0.003 * swell(x * 2, z * 2) : 0);
    return [x, y, z, tint];
  }
  // Cache each irregular sample once on chunk boundaries.
  const density = 5;
  function samples(lo, begin, end, hi) {
    const values = [];
    for (let k = lo; k < hi; ++k) {
      const count = k < begin || k >= end ? 1 : density;
      for (let i = 0; i < count; i++) values.push(k + i / count);
    }
    return values;
  }
  const east = samples(-10, 5, 33, 48),
    south = samples(-13, 6, 48, 59);
  const rows = south.map((z) => east.map((x) => surface(x + jitter(0.048), z + jitter(0.048))));
  for (let j = 0; j < rows.length - 1; j += 5 * density)
    for (let i = 0; i < rows[0].length - 1; i += 5 * density) {
      const end = min(i + 5 * density, rows[0].length - 1),
        stride = end - i + 1;
      at((east[i] + east[end]) * 0.5, (south[j] + south[min(j + 5 * density, rows.length - 1)]) * 0.5);
      for (let v = j; v <= min(j + 5 * density, rows.length - 1); ++v)
        for (let u = i; u <= end; ++u) {
          const n = point(...rows[v][u]);
          if (u > i && v > j) face(n - stride - 1, n - 1, n, n - stride);
        }
    }

  // Battered faces of the outcrop. A common fracture plane carries all the
  // way through each block; a pale band breaks away under the mossy veneer.
  function crag(x, y, z, rx, h, rz, moss, n = 7) {
    const phi = random() * tau,
      skew = jitter(0.21),
      offset = jitter(0.09);
    const ash = mix(0x87534b, 0xc4936d, random());
    const warm = mix(ash, 0xe4b882, 0.55);
    const capColor = moss ? pick([0x89ad45, 0x729d4b, 0x598948, 0x91b453]) : warm;
    const sides = Array.from({ length: n }, (_, i) => {
      const t = (tau * i) / n + phi + jitter(0.104),
        k = range(0.86, 1.07);
      return [cos(t) * k, sin(t) * k, jitter(0.081), range(0.74, 1.1)];
    });
    const rings = [
      [0, 0.88, 0x362739],
      [0.32, 1, mix(ash, plum, 0.43)],
      [0.64, 0.96, ash],
      [0.71, 0.92, mix(warm, ash, 0.26)],
      [0.75, 0.92, mix(ash, plum, 0.3)],
      [0.89, 0.84, moss ? 0x405d41 : ash],
      [0.97, 0.67, capColor],
    ];
    let last;
    const bands =
      h < 0.29 ? [rings[0], rings[6]] : h < 0.71 ? [rings[0], rings[1], rings[5], rings[6]] : rings;
    for (const [v, r, hue] of bands) {
      const start = g.p.length / 3;
      for (const [u, w, dy, k] of sides) {
        point(
          x + rx * (u * r + v * skew),
          y + h * (v + 0.88 * v * dy),
          z + rz * (w * r + offset * v),
          hue,
          k * (0.92 + 0.12 * u),
        );
      }
      if (last !== undefined) join(last, start, n);
      last = start;
    }
    cap(last, point(x + rx * skew, y + h * 1.07, z + offset * rz, capColor, 1.06), n);
  }
  function chip(x, y, z, r, h, tint) {
    const start = g.p.length / 3,
      phase = random() * tau;
    for (let k = 0; k < 6; ++k) {
      const a = (tau * k) / 6 + phase,
        s = r * range(0.74, 1.17);
      point(x + cos(a) * s, y, z + sin(a) * s * 0.68, tint, 0.75 - 0.24 * sin(a));
    }
    cap(start, point(x + r * 0.14, y + h, z - r * 0.18, tint, 1.25), 6);
  }
  // Individual folded leaves with an arched midrib and a sunlit edge.
  function leaf(x, y, z, dx, dy, dz, w, low, high, bow = 0.06) {
    const length = hypot(dx, dz) || 1;
    const u = (-dz * w) / length,
      v = (dx * w) / length;
    const tint = mix(low, high, 0.49);
    const a = point(x, y, z, low);
    point(x + dx * 0.46 - u, y + dy * 0.57 + bow, z + dz * 0.46 - v, tint, 0.87);
    point(x + dx * 0.46, y + dy * 0.57 + bow + 0.48 * w, z + dz * 0.46, tint, 1.13);
    point(x + dx * 0.46 + u, y + dy * 0.57 + bow, z + dz * 0.46 + v, tint);
    point(x + dx, y + dy, z + dz, high);
    g.i.push(a, a + 2, a + 1, a + 1, a + 2, a + 4, a, a + 3, a + 2, a + 2, a + 3, a + 4);
  }
  function fern(x, y, z, s) {
    const bright = pick([0xb7d445, 0x90ce58, 0x58b86a, 0xbfdc67]);
    for (let i = 0; i < 10; ++i) {
      const t = i * 2.4 + random() * 0.45,
        l = s * range(0.47, 1);
      leaf(
        x,
        y,
        z,
        (cos(t) + 0.22) * l,
        s * 0.7 - l * 0.54,
        sin(t) * l,
        0.135 * l,
        0x184e3a,
        bright,
        l * 0.38,
      );
    }
  }
  function reeds(x, y, z, s, plumes) {
    const green = pick([0x8fbe39, 0xa1cd4f, 0xc1cf62, 0xeaaf44]);
    for (let i = 0; i < 10; ++i) {
      const a = i * 2.4,
        h = s * range(0.28, 0.78),
        w = range(0.021, 0.044) * s;
      const side = s * (0.36 - (h / s) * 0.26),
        u = cos(a) * side,
        v = sin(a) * side;
      leaf(x + u * 0.36, y, z + v * 0.36, h * 0.4 + u, h, v - h * 0.09, w, 0x386337, green, 0.11 * s);
    }
    for (let i = 0; i < plumes; ++i) {
      const h = s * range(0.6, 1.04),
        u = x + jitter(s * 0.15),
        v = z + jitter(s * 0.17),
        a = range(0.23, 0.52);
      const tip = u + h * a,
        end = v - 0.12 * h;
      limb(
        [
          [u, y, v, 0.014 * s, 0x667736],
          [u + 0.09 * h, y + 0.56 * h, v - 0.03 * h, 0.011 * s],
          [tip, y + h, end, 0.008 * s],
        ],
        0xe2b555,
        4,
      );
      const cream = pick([0xffefc6, 0xffda86, 0xfffae5]);
      for (let k = -1; k <= 1; ++k) {
        const b = h * (0.33 + 0.057 * k),
          w = s * (k === 0 ? 0.048 : 0.027);
        leaf(
          tip - 0.071 * h,
          y + 0.92 * h,
          end,
          b,
          b * (0.85 + 0.34 * k),
          0.083 * k * s - 0.051 * s,
          w,
          0xca8344,
          cream,
          0.055 * s,
        );
      }
    }
  }
  function blossoms(x, y, z, s, c) {
    for (let j = 0; j < 5; ++j) {
      const r = s * range(0.2, 0.96),
        a = 2.4 * j + 0.4;
      const u = x + cos(a) * r,
        v = z + sin(a) * r * 0.76,
        h = s * range(0.37, 0.81),
        w = s * range(0.17, 0.3);
      leaf(u - 0.09 * s, y, v, w * 0.47, h, 0.018, 0.013, 0x376634, 0x8ead42, 0);
      for (let i = 0; i < 5; ++i) {
        const t = (tau * i) / 5 + j;
        leaf(u, y + h, v, cos(t) * w, w * range(0.28, 0.67), sin(t) * w, 0.4 * w, 0xf58331, c, 0.006);
      }
      chip(u, y + h + 0.014, v, 0.29 * w, 0.021, 0xffd44d);
    }
  }
  const flowers = [0xffb737, 0xff7c56, 0xffe6ac, 0xff707d];
  const gravel = [0xaf6d55, 0xffd78b, 0xf4b86a, 0xcc905c, 0xffecb4];
  const throat = (x, z) => abs(x - 10) < 1.45 && z >= 40.8 && z < 42.6;
  const edge = (x, z) => near(x + 1, z) || near(x - 1, z) || near(x, z - 1) || near(x, z + 1);
  for (let z = 1; z < height - 1; ++z)
    for (let x = 1; x < width - 1; ++x) {
      const id = tile(x, z);
      at(x, z);
      if (walk(x, z)) {
        const step = id === 0xaf || id === 0xcf || id === 0xa7 || id >= 0x328;
        const inside = id === 13;
        if (step) continue;
        for (let j = 0; j < 18; ++j) {
          const u = x + jitter(0.49),
            v = z + jitter(0.49),
            d = road(u, v);
          if (!inside && d < 0.09 && (random() < 0.1 || d > -0.26)) {
            const r = range(0.018, 0.097) * (d < -0.26 ? 0.63 : 1);
            chip(u, 0.017, v, r, 0.005 + 0.107 * r, pick(gravel));
          } else if (!inside && d > 0.064 && random() < 0.78 && id !== 0x71) {
            const s = range(0.06, 0.22) * (0.86 + 0.4 * swell(u * 2, v));
            for (let k = 0; k < 5; ++k) {
              const a = k * 2.4 + u,
                h = s * range(0.5, 1);
              const b = point(u - 0.019, 0.011, v, 0x3b732e);
              point(u + 0.019, 0.011, v + 0.014, 0x4c752c);
              point(
                u + (0.4 + 0.68 * cos(a)) * h,
                0.02 + h,
                v + 0.58 * sin(a) * h,
                pick([0x91c846, 0xcede5e, 0x89be42, 0xb5d74e]),
              );
              g.i.push(b, b + 1, b + 2);
            }
          }
        }
        if (id === 4) {
          fern(x - 0.05, 0, z, 0.32);
          blossoms(x, 0.04, z, 0.34, pick(flowers));
          blossoms(x + 0.2, 0.02, z + 0.14, 0.26, 0xfff6bf);
        }
        if (inside && random() < 0.51) reeds(x + jitter(0.21), 0.01, z + jitter(0.29), range(0.37, 0.54), 2);
        continue;
      }
      if (near(x, z) || throat(x, z) || (z <= 10 && abs(x - 19.5) < 1.8)) continue;
      const rim = edge(x, z);
      if (!rim && random() > 0.245) continue;
      const across = rim && (near(x, z + 1) || near(x, z - 1));
      const along = rim && (near(x + 1, z) || near(x - 1, z));
      const u = x + jitter(along ? 0.045 : 0.217),
        v = z + jitter(across ? 0.045 : 0.218);
      const [d, limit] = clearance(u, v);
      if (d > 2.8) continue;
      const h = level(u, v),
        cut = recess(u, v);
      const top = min(limit * 0.82, h * range(0.93, 1.19) + 0.056);
      // Long, tilted beds alternate with much smaller fans of scree. Only
      // stretch a bed along an unbroken edge, never across a corner or stair.
      const room = (a, b) => !near(a, b) && recess(a, b) > 0.7;
      const radius = min(0.55, d + 0.068);
      const rx = across && !along && room(x - 1, z) && room(x + 1, z) ? range(0.82, 1.37) : radius;
      const rz = along && !across && room(x, z - 1) && room(x, z + 1) ? range(0.72, 1.22) : radius;
      const moss = random() < 0.69;
      if (cut > 0.39 && top > 0.15) {
        const steps = top > 1.37 ? 3 : top > 0.73 ? 2 : 1;
        for (let i = 0; i < steps; i++) {
          const t = i / steps,
            r = 1.14 - 0.27 * t;
          const a = u + jitter(0.12) * rx,
            b = v + jitter(0.115) * rz;
          crag(a, top * t - 0.083, b, rx * r, top / steps + 0.091, rz * r, i === steps - 1 && moss, 7);
          if (i === steps - 1 || !rim || random() > 0.73) continue;
          const w = (top * (i + 1)) / steps;
          for (let k = 0; k < 2; ++k) {
            const m = a + jitter(0.23) * rx + (along ? (near(x + 1, z) ? 1 : -1) * rx * 0.68 : 0);
            const n = b + jitter(0.19) * rz + (across ? (near(x, z + 1) ? 1 : -1) * rz * 0.69 : 0);
            crag(
              m,
              w * 0.54,
              n,
              range(0.17, 0.34),
              w * range(0.36, 0.54),
              range(0.18, 0.34),
              random() < 0.41,
              6,
            );
            if (k) fern(m, w * 0.91, n, range(0.17, 0.335));
          }
        }
        if (moss || !rim) {
          const a = u + jitter(0.15),
            b = v + jitter(0.13);
          const s = max(0.24, min(range(0.53, 1.33), 0.21 + limit - top));
          if (random() < 0.68) reeds(a, top * 0.92, b, s, 2 + floor(random() * 3));
          else fern(a, top * 0.92, b, s * 0.62);
          for (let k = 0; k < 3; ++k) {
            const p = a + jitter(0.41) * rx,
              q = b + jitter(0.45) * rz,
              r = range(0.112, 0.28);
            tuft(p, top * 0.974, q, r, 0.58 * r, r * 0.76, 0x195342, pick([0x8ab63b, 0x70a245, 0xa1c34a]), 6);
            if (k === 2 && random() < 0.51) blossoms(p, top * 0.996, q, r * 0.87, pick(flowers));
          }
        }
      }
      if (rim) {
        // Deep green undergrowth softens the foot of the fractured wall.
        for (const [a, b] of [
          [-1, 0],
          [1, 0],
          [0, -1],
          [0, 1],
        ]) {
          if (!walk(x + a, z + b) || throat(x + a, z + b)) continue;
          const x0 = x + a * 0.54,
            z0 = z + b * 0.54;
          for (let k = 0; k < 3; k++) {
            const m = x0 + b * jitter(0.5) + a * jitter(0.063),
              n = z0 + a * jitter(0.5) + b * jitter(0.063);
            const r = range(0.067, 0.198);
            crag(m, -0.018, n, r, range(0.5, 1.28) * r, r * 0.82, k === 0, 5);
          }
          const m = x0 + b * jitter(0.34),
            n = z0 + a * jitter(0.34);
          if (random() < 0.68) fern(m, 0, n, range(0.19, 0.4));
          if (random() < 0.33) blossoms(m, 0.02, n, 0.206, pick(flowers));
          if (random() < 0.42) reeds(m, 0.01, n, range(0.28, 0.59), random() < 0.4 ? 3 : 0);
        }
      }
    }

  // Worn sandstone steps. The runtime keeps both feet and live objects on
  // y=0. Put the rise in the cheeks, the bevel and the shaded riser, keeping
  // the centre of each flight just above the path.
  function flight(cx, north, south, w, beyond = false) {
    const count = round((south - north) * 2.35);
    const step = (south - north) / count;
    for (let i = 0; i < count; ++i) {
      const z = south - (i + 0.5) * step,
        t = (i + 0.5) / count;
      const rise = beyond ? t * 2.86 : 0;
      at(cx, z);
      const rock = mix(0x9a826e, 0xe4c695, 0.61 + t * 0.26 + jitter(0.12));
      const width = w - 0.08 + jitter(0.05),
        h = 0.054 + 0.012 * t + jitter(0.003);
      const split = i % 3 !== 1 && w >= 2.5;
      const cut = split ? width * range(0.34, 0.68) : width;
      slab(
        cx,
        0.009 + rise - (beyond ? 0.16 : 0),
        z,
        width + 0.02,
        beyond ? 0.189 : 0.021,
        step + 0.017,
        0x644b49,
      );
      for (const [x, l] of split
        ? [
            [cx + (cut - width) * 0.5, cut],
            [cx + cut * 0.5, width - cut],
          ]
        : [[cx, cut]]) {
        slab(x, rise + 0.023, z - 0.014, l - 0.015, h - 0.023, step - 0.04, rock, 0.048);
        slab(x, rise + h - 0.014, z + step * 0.5 - 0.061, l - 0.072, 0.017, 0.058, 0xf4cf95, 0.025);
        for (let j = 0; j < 3; ++j) {
          const u = x + jitter(l * 0.39),
            v = z + jitter(step * 0.28);
          chip(u, rise + h + 0.001, v, range(0.02, 0.077), 0.004, j ? 0xe4c598 : 0xac8c70);
        }
      }
      for (const s of [-1, 1]) {
        const x = cx + s * (w * 0.5 + 0.063);
        const tall = beyond ? 0.24 : 0.118 + 0.112 * t;
        slab(x, rise - 0.01, z, 0.24, tall, step - 0.006, slate);
        slab(x, rise + tall - 0.027, z, 0.26, 0.067, step - 0.01, i % 3 === 1 ? 0xb99975 : 0xd9b885);
        if (i % 4 === 1) chip(x, rise + tall + 0.04, z, 0.067, 0.027, 0xffba42);
      }
    }
  }
  for (const stair of stairs) flight(...stair);
  flight(19.5, 1.5, 9.5, 2, true);

  // A thin, wind-folded strip of dyed silk, golden selvedge and a forked
  // fly. Both the paper charms and the reed plumes blow up the east slope.
  function streamer(x, y, z, l, w, phase = 0, c = silk) {
    const n = 12,
      base = g.p.length / 3;
    for (let i = 0; i <= n; ++i) {
      const t = i / n,
        a = phase + t * 7.7;
      const k = sin(t * PI * 0.5),
        dy = -0.22 * sin(t * PI * 0.77) + k * 0.066 * sin(a);
      const width = w * (0.62 + 0.38 * k),
        twist = sin(a * 0.72) * 0.9;
      const hue = mix(wine, c, 0.65 + 0.31 * cos(a - 0.72));
      for (const s of [-1, 0, 1]) {
        const u = s === 0 && i === n ? -0.102 * l : 0;
        point(
          x + l * t + u,
          y + dy * l + s * width * cos(twist),
          z + k * (0.11 * sin(a) + 0.16) * l + s * width * sin(twist),
          i === n - 2 || !i ? gilt : s === 1 ? mix(hue, 0xffb966, 0.35) : hue,
        );
      }
      const j = base + i * 3;
      if (i) {
        face(j - 3, j, j + 1, j - 2);
        face(j - 2, j + 1, j + 2, j - 1);
      }
    }
  }
  function shide(x, y, z, s) {
    let last;
    for (const [u, v] of [
      [0, 0],
      [0.035, -0.155],
      [-0.069, -0.153],
      [0.01, -0.307],
      [-0.096, -0.292],
      [0.04, -0.509],
    ]) {
      const a = point(x + u * s, y + v * s, z - v * s * 0.24, paper);
      point(x + (u + 0.103) * s, y + (v + 0.03) * s, z - v * s * 0.24, v < -0.29 ? ivory : paper);
      if (last !== undefined) face(last, last + 1, a + 1, a);
      last = a;
    }
  }
  // Plaited rice-straw ropes and folded white paper. Use two spiral strands
  // so the braid holds its silhouette even seen obliquely from below.
  function blessing(x, y, z, r, sag, s) {
    for (const side of [-1, 1]) {
      const strand = [];
      for (let i = 0; i <= 60; i++) {
        const u = i / 30 - 1,
          a = u * PI * 13;
        strand.push([
          x + u * r,
          y - sag * (1 - u * u) + side * 0.029 * s * cos(a),
          z + side * 0.029 * s * sin(a),
          0.041 * s,
          i % 3 ? gilt : ivory,
        ]);
      }
      limb(strand, gilt, 5);
    }
    for (const m of [-0.73, -0.3, 0.3, 0.73])
      shide(x + m * r, y - sag * (1 - m * m), z + 0.032, s * (1 - abs(m) * 0.31));
    for (const m of [-0.91, 0, 0.91]) {
      const u = x + m * r,
        h = y - sag * (1 - m * m);
      turn(
        u,
        h,
        z,
        [
          [-0.226 * s, 0.073 * s, bronze],
          [-0.2 * s, 0.081 * s, gilt],
          [-0.14 * s, 0.052 * s, ivory],
          [-0.068 * s, 0.025 * s, bronze],
          [0.048 * s, 0.046 * s, silk],
        ],
        7,
      );
      tuft(u, h - 0.23 * s, z, 0.023 * s, 0.036 * s, 0.023 * s, bronze, gilt, 5);
    }
  }
  function lantern(x, y, z, s) {
    at(x, z);
    const form = (rows) =>
      turn(
        x,
        y,
        z,
        rows.map(([h, r, c]) => [h * s, r * s, c]),
        8,
      );
    form([
      [-0.28, 0.34, ink],
      [0.065, 0.345, slate],
      [0.13, 0.31, 0x998678],
      [0.16, 0.206, slate],
      [0.22, 0.177, teal],
      [0.49, 0.126, slate],
      [0.57, 0.172, 0x99765d],
      [0.61, 0.255, bronze],
      [0.66, 0.314, teal],
      [0.71, 0.294, gilt],
      [0.748, 0.214, bronze],
    ]);
    form([
      [0.743, 0.21, 0xf26b21],
      [0.83, 0.222, paint(0xff9d25).clone().multiplyScalar(1.51)],
      [0.97, 0.224, paint(0xffcc54).clone().multiplyScalar(2.22)],
      [1.073, 0.215, 0xffc23f],
      [1.117, 0.21, 0xfb7020],
    ]);
    for (let i = 0; i < 8; i++) {
      const a = ((i + 0.5) * tau) / 8,
        dx = 0.217 * s * cos(a),
        dz = 0.217 * s * sin(a);
      limb(
        [
          [x + dx, y + 0.74 * s, z + dz, 0.019 * s],
          [x + dx, y + 1.117 * s, z + dz, 0.021 * s],
        ],
        bark,
        4,
      );
    }
    form([
      [1.093, 0.237, bronze],
      [1.129, 0.32, ink],
      [1.165, 0.413, teal],
      [1.195, 0.393, patina],
      [1.23, 0.264, teal],
      [1.345, 0.119, 0x36857a],
      [1.391, 0.117, gilt],
      [1.441, 0.067, bronze],
      [1.507, 0.083, gilt],
      [1.59, 0.012, ivory],
    ]);
    for (let i = 0; i < 8; i++) {
      const a = ((i + 0.5) * tau) / 8;
      const rib = [
        [0.118, 1.344],
        [0.264, 1.24],
        [0.397, 1.202],
        [0.437, 1.263],
      ];
      limb(
        rib.map(([r, h]) => [x + cos(a) * s * r, y + h * s, z + sin(a) * s * r, 0.015 * s]),
        i % 2 ? gilt : patina,
        4,
      );
    }
  }
  // The paired memorials are gold (324) and moon silver (325). Recessed
  // tablets, rounded shoulders and a raised disc on each face.
  function memorial(x, z, gold) {
    at(x, z);
    const stone = gold ? 0xc47440 : 0x788794,
      edge = gold ? 0xffc664 : 0xd9dfcd;
    const dark = gold ? 0x814437 : 0x3c505b,
      s = gold ? 0.94 : 1.05;
    slab(x, 0, z, 0.79, 0.119, 0.645, dark, 0.09);
    slab(x, 0.099, z, 0.73, 0.097, 0.57, edge, 0.092);
    slab(x, 0.177, z, 0.623, 0.087, 0.499, stone, 0.078);
    turn(
      x,
      0.219,
      z,
      [
        [0, 0.292, dark],
        [0.083, 0.3, stone],
        [0.37 * s, 0.3, stone],
        [0.476 * s, 0.247, edge],
        [0.526 * s, 0.123, edge],
      ],
      10,
      0,
      0.59,
    );
    slab(x, 0.293, z + 0.15, 0.302, 0.287, 0.069, dark, 0.029);
    tuft(x, 0.46, z + 0.195, 0.098, 0.102, 0.023, bronze, gold ? ivory : 0x8de4ce, 10);
    slab(x, 0.279, z + 0.169, 0.42, 0.049, 0.132, edge);
    for (let i = 0; i < 3; i++) {
      const u = x - 0.114 + 0.114 * i;
      tuft(u, 0.228, z + 0.236, 0.052, 0.048, 0.049, 0xbb5234, i === 1 ? 0xff9745 : paper, 5);
    }
    fern(x + 0.262, 0.043, z + 0.153, 0.196);
    if (gold) blossoms(x - 0.24, 0.02, z + 0.251, 0.149, 0xffd986);
  }
  for (let z = 0; z < height; ++z)
    for (let x = 0; x < width; ++x) {
      if (grave(x, z)) memorial(x, z, tile(x, z) === 0x324);
    }
  for (const [x, z, y, s] of lamps) {
    at(x, z);
    slab(x, 0, z, 0.89, y, 0.88, slate, 0.13);
    slab(x, y - 0.067, z, 0.861, 0.104, 0.83, 0xb4956f, 0.12);
    lantern(x, y, z, s);
    if (y < 0.5) {
      fern(x - 0.24, 0.04, z + 0.313, 0.246);
      blossoms(x + 0.24, 0.035, z + 0.303, 0.213, 0xff8a45);
    }
  }

  // A paired sun and moon, repeated over the cave keystone and under the
  // eaves of the gate at the top of the path.
  function medallion(x, y, z, s) {
    tuft(x, y, z, s, s, 0.29 * s, bronze, gilt, 16);
    tuft(x, y, z + 0.12 * s, 0.87 * s, 0.87 * s, 0.24 * s, ink, teal, 16);
    for (const side of [-1, 1]) {
      const tone = side < 0 ? 0x70dcd3 : 0xff8840;
      const arc = [];
      for (let j = 0; j <= 10; j++) {
        const a = (PI * j) / 10 - 0.68;
        arc.push([
          x + side * 0.624 * s * cos(a),
          y + side * 0.624 * s * sin(a),
          z + 0.34 * s,
          s * (0.113 - 0.008 * j),
        ]);
      }
      limb(arc, tone);
      tuft(
        x + side * 0.34 * s,
        y - side * 0.129 * s,
        z + 0.361 * s,
        0.225 * s,
        0.216 * s,
        0.117 * s,
        tone,
        ivory,
      );
    }
  }
  function grotto(x, z) {
    at(x, z);
    // Set the throat just behind the trigger so the avatar can actually
    // occupy the entire tile. The darker rings recede into the mountain.
    const rim = (t, r) => [x + cos(t) * r, 0.864 + sin(t) * r * 0.96];
    const rings = [
      [0.87, z - 0.238, 0x432c3d],
      [0.789, z - 0.36, 0x241f36],
      [0.684, z - 0.517, 0x17172b],
    ];
    for (let j = 0; j < rings.length; ++j) {
      const [r, depth, hue] = rings[j],
        a = g.p.length / 3;
      point(x + r, 0, depth, hue);
      for (let k = 0; k <= 14; k++) point(...rim((k * PI) / 14, r), depth, hue);
      point(x - r, 0, depth, hue);
      if (j) for (let i = a; i < a + 16; ++i) face(i - 17, i - 16, i + 1, i);
      if (j === 2) cap(a, point(x, 0.63, z - 0.63, 0x100e25), 17, true);
    }
    for (const side of [-1, 1]) {
      const u = x + side * 1.028;
      for (let k = 0; k < 3; ++k)
        slab(
          u,
          0.294 * k,
          z - 0.3,
          range(0.445, 0.54),
          0.314,
          0.75,
          k === 0 ? slate : 0xa47963,
          0.076,
          jitter(0.05),
        );
      crag(x + side * 1.49, -0.02, z - 0.51, 0.55, 1.41, 0.62, true);
      fern(x + side * 1.24, 0.06, z + 0.14, 0.54);
      blossoms(x + side * 1.34, 0.04, z + 0.24, 0.32, 0xff9444);
    }
    for (let j = 0; j < 11; j++) {
      const start = g.p.length / 3,
        key = j === 5;
      const hue = key ? 0xe9b25e : pick([0xb38b75, 0x9b7363, 0xd1a476]);
      const front = z + 0.082 + jitter(0.058) + (key ? 0.119 : 0);
      // Expose the individual crowns above the cut bank. A recessed
      // course of blue stone runs across their backs under the moss.
      const rise = [0.03, 0.045, 0.012, 0.036, 0.021, 0.186, 0.027, 0.014, 0.039, 0.031, 0.024][j];
      const stone = key ? gilt : mix(hue, slate, 0.32);
      for (const [depth, dr, c] of [
        [z - 0.716, 0, 0x847273],
        [z - 0.39, 0.018, 0x607473],
        [z - 0.32, 0, stone],
        [front - 0.09, 0, stone],
        [front, 0.052, hue],
      ]) {
        const b = g.p.length / 3;
        for (const [a, outer] of [
          [j, false],
          [j, true],
          [j + 1, true],
          [j + 1, false],
        ]) {
          const chip = outer && (j === 3 || j === 7) && a === j ? dr * 0.8 : 0;
          const angle = (PI * a) / 11 + (a === j ? 1 : -1) * (0.008 + dr * 0.56 + chip);
          const r = outer ? 1.27 + rise - dr - chip : 0.79 + dr;
          point(...rim(angle, r), depth, c, outer ? 1.17 : 0.74);
        }
        if (b > start) join(b - 4, b, 4);
      }
      face(start + 16, start + 17, start + 18, start + 19);
    }
    medallion(x, 1.883, z + 0.186, 0.24);
    blessing(x, 1.642, z + 0.142, 1.29, 0.205, 0.75);
    for (const side of [-1, 1]) {
      for (let k = 0; k < 6; k++) {
        const a = range(0.24, 1.33),
          [u, h] = rim(a, 1.246);
        tuft(x + (u - x) * side, h, z - 0.214, 0.31, 0.136, 0.357, 0x2f6044, 0x8cb64a);
      }
      streamer(x + side * 1.22, 1.66, z + 0.167, side * 0.876, 0.075, 0.7);
    }
    for (let j = 0; j < 4; j++)
      slab(x, 0.017, z + 0.083 + j * 0.371, 1.64 + j * 0.113, 0.031, 0.352, j === 0 ? slate : 0xc49b78);
  }
  grotto(10, 41.744);

  // Twin canted columns, lacquered crosspieces, a swept copper ridge and
  // flying ends. The entire lintel is north of *both* summit warp cells.
  function gate(x, y, z) {
    at(x, z);
    for (const side of [-1, 1]) {
      const u = x + 1.567 * side;
      turn(
        u,
        0,
        z,
        [
          [-0.06, 0.408, slate],
          [y + 0.09, 0.437, teal],
          [y + 0.167, 0.388, 0xb6997b],
          [y + 0.29, 0.34, slate],
          [y + 0.53, 0.281, ink],
          [y + 0.591, 0.3, gilt],
        ],
        10,
      );
      const col = [
        [0.56, 0.246, wine],
        [0.71, 0.221, lacquer],
        [2.5, 0.187, 0xe54727],
        [3.42, 0.212, lacquer],
      ];
      limb(
        col.map(([h, r, c]) => [u - side * 0.034 * h, y + h, z, r, c]),
        silk,
        12,
      );
      for (const h of [0.74, 2.63, 3.13])
        turn(u - side * 0.034 * h, y + h, z, [
          [-0.086, 0.23, wine],
          [-0.05, 0.227, gilt],
          [0, 0.231, bronze],
          [0.013, 0.234, ivory],
          [0.052, 0.219, wine],
        ]);
      slab(u - side * 0.117, y + 3.22, z, 0.59, 0.158, 0.58, bronze);
      slab(u - side * 0.117, y + 3.334, z, 0.71, 0.112, 0.7, lacquer);
      for (const h of [2.75, 3.06]) streamer(u, y + h, z + 0.115, side * range(1.61, 2.32), 0.092, h + 0.5);
      tuft(u, y + 2.914, z + 0.18, 0.15, 0.116, 0.12, wine, silk);
      for (let i = 0; i < 4; i++) shide(u + 0.138 * i * side, y + 2.67 + 0.049 * i, z + 0.109, 0.91);
    }
    slab(x, y + 2.53, z, 4.29, 0.23, 0.243, lacquer);
    slab(x, y + 2.741, z, 4.35, 0.063, 0.288, bronze);
    slab(x, y + 2.68, z, 0.76, 0.947, 0.357, wine);
    function eave(half, center, thickness, depth, tint, bend) {
      let last;
      for (let i = -12; i <= 12; i++) {
        const t = i / 12,
          u = x + half * t;
        const base = g.p.length / 3;
        for (const [dy, dz, k] of [
          [0, 0, 0.49],
          [0.33, 0.94, 0.72],
          [0.64, 1, 0.93],
          [1, 0.73, 1.13],
          [1, -0.73, 1],
          [0.42, -1, 0.8],
        ]) {
          point(u, y + center + t * t * t * t * bend + dy * thickness, z + dz * depth, tint, k);
        }
        if (last !== undefined) join(last, base, 6);
        if (abs(i) === 12) cap(base, point(u, y + center + bend + 0.54 * thickness, z, tint), 6, i < 0);
        last = base;
      }
    }
    eave(2.38, 3.36, 0.224, 0.33, lacquer, 0.246);
    eave(2.56, 3.552, 0.077, 0.405, gilt, 0.333);
    eave(2.64, 3.608, 0.265, 0.466, teal, 0.386);
    eave(2.58, 3.822, 0.107, 0.219, patina, 0.38);
    // Rolled copper ridge with a broken green glaze at the bends.
    limb(
      Array.from({ length: 25 }, (_, i) => {
        const t = i / 12 - 1;
        return [
          x + 2.54 * t,
          y + 3.932 + 0.38 * t ** 4,
          z,
          0.058,
          mix(bronze, gilt, 0.58 + 0.34 * cos(t * 8)),
        ];
      }),
      gilt,
      8,
    );
    for (const s of [-1, 1]) {
      // Return each ridge end in a small rising scroll.
      const curl = [
        [2.07, 4.004, 0.055],
        [2.28, 4.147, 0.116],
        [2.49, 4.262, 0.123],
        [2.601, 4.403, 0.099],
        [2.632, 4.602, 0.086],
        [2.526, 4.71, 0.066],
        [2.41, 4.682, 0.047],
        [2.39, 4.586, 0.019],
      ];
      for (const [d, k, c] of [
        [0, 1, teal],
        [0.94, 0.26, gilt],
      ])
        limb(
          curl.map(([u, h, r]) => [x + s * u, y + h, z + r * d, r * k]),
          c,
          8,
        );
    }
    for (const side of [-1, 1]) {
      for (let i = 1; i <= 10; i++) {
        const t = i / 10;
        tuft(x + side * t * 2.49, y + 3.694 + 0.316 * t ** 4, z + 0.433, 0.087, 0.081, 0.057, teal, patina);
      }
      turn(x + side * 2.472, y + 4.084, z, [
        [0, 0.15, teal],
        [0.117, 0.097, gilt],
        [0.193, 0.034, ivory],
      ]);
    }
    medallion(x, y + 3.079, z + 0.252, 0.453);
    blessing(x, y + 2.522, z + 0.215, 1.54, 0.4, 1.07);
  }
  gate(19.5, 0.264, 8.966);

  // Wind-pruned pines. The first crook turns into the wind, then the crown
  // runs east in horizontal fans. Keep the far boughs open under each pad.
  function pine(x, z, s, ribbon = false, red = false, base = level(x, z)) {
    at(x, z);
    const y = base - 0.096,
      roll = jitter(0.19);
    const low = z > 49,
      sprays = low ? 3 : 5;
    const p = (u, h, v, r, c) => [x + s * u, y + s * h, z + s * (v + roll * u), s * r, c];
    const shade = red ? 0x792f43 : low ? 0x255163 : 0x134540;
    const mid = red ? 0xd54c36 : low ? 0x327561 : pick([0x358444, 0x438c43, 0x207658]);
    const tips = red ? 0xff9d52 : pick(low ? [0x80bf92, 0xb4d668, 0x76c3ae] : [0xa6cb48, 0x8dbf49, 0xc1d743]);
    for (let i = 0; i < 5; i++) {
      const a = i * 2.4 + roll,
        u = cos(a),
        v = sin(a);
      limb(
        [p(-0.04, 0.47, 0, 0.129), p(0.275 * u, 0.11, 0.26 * v, 0.112), p(0.58 * u, -0.064, 0.48 * v, 0.023)],
        bark,
        5,
      );
    }
    limb(
      [
        p(0, -0.33, 0, 0.192),
        p(0, 0.22, 0, 0.184),
        p(-0.11, 0.56, 0.02, 0.145),
        p(0.036, 0.907, 0.044, 0.124),
        p(0.355, 1.217, 0.052, 0.101),
        p(0.383, 1.502, 0.031, 0.071),
        p(0.747, 1.79, 0, 0.038),
        p(0.866, 1.963, 0.03, 0.012),
      ],
      bark,
      8,
    );
    if (ribbon) {
      turn(x - 0.067 * s, y + 0.67 * s, z + 0.022 * s, [
        [-0.082 * s, 0.159 * s, wine],
        [-0.072 * s, 0.16 * s, gilt],
        [0.04 * s, 0.159 * s, silk],
        [0.071 * s, 0.158 * s, bronze],
      ]);
      for (const k of [0, 1])
        streamer(x - 0.061 * s, y + 0.667 * s, z + 0.142 * s, s * (1.26 + 0.41 * k), s * 0.061, 3.4 * k);
      shide(x - 0.087 * s, y + 0.625 * s, z + 0.156 * s, s * 0.63);
    }
    const pads = [
      [-0.56, 1.194, 0.12, 0.62],
      [0.934, 1.231, 0.196, 0.667],
      [0.12, 1.589, -0.405, 0.697],
      [1.35, 1.62, -0.113, 0.727],
      [0.29, 1.701, 0.377, 0.515],
      [0.829, 1.989, 0.031, 0.73],
    ];
    for (const [a, h, v, r] of pads) {
      const u = a + jitter(0.126),
        top = h + jitter(0.112),
        b = v + jitter(0.105);
      const start = h < 1.4 ? 0.054 : h < 1.8 ? 0.329 : 0.63;
      const j = (u - start) * 0.55 + start;
      limb(
        [
          p(start, h - 0.437, 0, 0.069),
          p(j, h - 0.273, b * 0.39, 0.055, cedar),
          p(u - 0.137, top - 0.177, b, 0.038),
          p(u + 0.118, top, b, 0.022),
        ],
        bark,
        5,
      );
      limb([p(j, h - 0.26, b * 0.39, 0.042), p(j + 0.196, top - 0.07, b + 0.164, 0.02)], bark, 5);
      const [X, Y, Z] = p(u, top, b, 0);
      tuft(X, Y, Z, s * r, 0.357 * s * r, 0.67 * s * r, shade, mid, 9, 0.13, 0.153);
      const hue = mix(mid, tips, 0.26 + 0.56 * (h - 1));
      for (let k = 0; k < sprays; k++) {
        const phi = k * 2.4 + roll,
          d = s * r * range(0.41, 0.84);
        const A = X + d * cos(phi),
          B = Y + s * r * (0.175 + jitter(0.124)),
          C = Z + d * 0.584 * sin(phi);
        const radius = range(0.28, 0.54) * s * r;
        tuft(A, B, C, radius, radius * 0.63, radius * 0.8, mix(shade, mid, 0.29), hue, 6, 0.21, 0.168);
        for (let q = 0; q < sprays; q++) {
          const t = q * 2.4,
            dx = cos(t),
            dz = sin(t);
          const l = radius * range(0.47, 1.06);
          leaf(
            A + dx * radius * 0.48,
            B + radius * 0.26,
            C + dz * radius * 0.38,
            l * (dx + 0.47),
            l * range(0.01, 0.43),
            l * 0.69 * dz,
            0.26 * l,
            mid,
            mix(hue, tips, random() * 0.85),
            l * 0.17,
          );
        }
      }
    }
  }
  for (const args of [
    [3.62, 40.3, 1.53],
    [6.64, 41.7, 1.19, true],
    [2.4, 44.8, 1.58],
    [13.32, 42.42, 0.665, true],
    [21.63, 42.82, 0.577],
    [23.43, 40.02, 0.71, true, true],
    [31.38, 40.27, 1.14, true],
    [32.81, 42.84, 1.53],
    [34.7, 37.9, 2.1],
    [4.43, 34.07, 1.99],
    [5.26, 34.13, 0.852, true, true],
    [12.06, 33.29, 0.937, true],
    [18.72, 33.41, 1.03],
    [23.64, 33.82, 1.12, true],
    [28.39, 33.22, 0.87, false, true],
    [33.26, 32.31, 1.87],
    [2.27, 27.71, 2.09],
    [4.31, 25.1, 1.16, true],
    [7.89, 23.93, 0.762],
    [14.47, 25.98, 0.464, true],
    [20.16, 24.14, 0.847, true, true],
    [32.19, 24.21, 1.12, true],
    [32.16, 23.33, 1.83],
    [34.1, 26.56, 1.76],
    [2.15, 20.15, 1.92],
    [4.18, 16.89, 0.91, true],
    [10.92, 15.74, 1.12, true],
    [22.66, 16.94, 0.595, true],
    [31.94, 15.35, 1.65, true],
    [34.48, 12.4, 1.87],
    [2.8, 10.63, 1.81],
    [4.87, 11.49, 0.829, false, true],
    [6.52, 7.07, 1.36, true],
    [10.82, 7.46, 1.07],
    [12.81, 9.41, 1.04, true, true],
    [15.18, 6.63, 1.05, true],
    [21.92, 7.22, 0.876, true],
    [25.17, 9.46, 1.21, true],
    [29.73, 7.69, 1.47],
    [12.7, 3.58, 1.35],
    [22.88, 2.29, 1.34],
    [17.01, -0.39, 1.37],
  ])
    pine(...args);

  // On the high pass the sun trigger gives way to the fog trigger. Longer
  // wisps thread the gaps between islands of stone above that line.
  function cloud(x, y, z, r) {
    at(x, z);
    const base = 0x869cbc,
      rim = 0xfff8df;
    tuft(x, y, z, 1.89 * r, 0.35 * r, 0.869 * r, base, 0xc5e1e3, 12, 0.37, 0.093);
    for (let i = 0; i < 8; ++i) {
      const a = 2.4 * i,
        d = i < 6 ? range(0.51, 1.26) : 0.14,
        k = range(0.42, 0.86) * r;
      const h = r * (0.62 - 0.3 * d);
      tuft(
        x + cos(a) * d * r,
        y + h * 0.34,
        z + sin(a) * r * d * 0.43,
        k,
        h,
        k * 0.82,
        0x97b9d3,
        mix(0xc8ebee, rim, random() * 0.82),
        10,
        0.23,
      );
    }
    for (let i = 0; i < 3; ++i) {
      const u = x + range(-0.87, 0.81) * r;
      tuft(
        u,
        y + jitter(0.21) * r,
        z + range(0.48, 0.99) * r,
        r * range(0.7, 1.42),
        r * range(0.026, 0.066),
        0.15 * r,
        0xaccde1,
        0xfff9e9,
        8,
        0.38,
      );
    }
  }
  for (let i = -3; i <= 10; ++i) {
    const x = i * 5.1;
    cloud(x, 1.14 + jitter(0.36), -10, range(3.5, 5.7));
    cloud(x, 1.67 + jitter(0.48), -3, range(2.83, 4.16));
    // Leave room for the smaller banks curling into the lower pass.
    const pass = i >= 1 && i <= 3,
      r = pass ? 0.55 : i === 0 ? 0.57 : 1;
    cloud(x, pass ? 0.15 : 0.58, (pass ? 57.1 : 51) + jitter(0.65), range(3.17, 4.33) * r);
  }
  for (let i = 0; i <= 11; i++) {
    cloud(-4 + jitter(1.57), 0.89 + jitter(0.59), i * 4.21, range(2.48, 4.2));
    cloud(40 + jitter(1.47), 0.96 + jitter(0.44), i * 4.21, range(2.81, 4.44));
  }
  for (const p of [
    [6, 3.1, 2, 3.47],
    [18.54, 3.04, 1.55, 2.63],
    [24.64, 2.46, 2.51, 2.79],
    [31.1, 2.42, 4.83, 2.72],
    [14, 1.55, 4.78, 1.51],
    [19.32, 2.53, 3.83, 1.42],
    [26.86, 1.77, 7.09, 1.45],
    [1.76, 2.23, 13.9, 1.83],
    [11.94, 1.93, 10.36, 0.93],
    [33.93, 2.13, 9.8, 2.43],
    [34.62, 1.57, 19.07, 2.01],
    [3.19, 1.83, 22.13, 1.88],
    [4.94, 1.06, 19.48, 0.87],
    [32.63, 1.53, 21.95, 1.28],
    [18.28, 1.13, 24.97, 0.76],
    [34.55, 1.87, 29.57, 2.78],
    [0.76, 2.32, 31.21, 2.07],
    [3.18, 2.06, 38.31, 1.59],
    [35.72, 2.12, 41.6, 2.21],
    [30.75, 0.88, 47.88, 1.77],
    [4.27, 0.71, 47.67, 1.22],
    [17.26, 0.86, 48.91, 1.92],
  ])
    cloud(...p);

  // At the two broadest exposed shelves, the procession passes lines of
  // votive cloths below the cliff rather than a railing across the path.
  function prayerLine(x, z, r, h) {
    at(x, z);
    for (const side of [-1, 1]) {
      const a = x + side * r;
      turn(a, 0, z, [
        [-0.044, 0.121, ink],
        [0.11, 0.133, slate],
        [0.25, 0.101, bronze],
        [0.31, 0.091, gilt],
        [0.35, 0.069, bark],
        [h, 0.067, cedar],
        [h + 0.053, 0.104, wine],
        [h + 0.09, 0.093, gilt],
        [h + 0.16, 0.05, bronze],
        [h + 0.24, 0.011, ivory],
      ]);
      fern(a, 0.02, z + 0.04, 0.278);
    }
    const drop = (t) => h - 0.34 * (1 - t * t);
    const cord = [];
    for (let j = -12; j <= 12; j++) cord.push([x + (r * j) / 12, drop(j / 12), z + 0.046, 0.022]);
    limb(cord, gilt, 5);
    for (let j = -4; j <= 4; j++) {
      const t = j * 0.22,
        u = x + r * t,
        y = drop(t);
      if (j % 2) {
        shide(u, y, z + 0.082, 0.65);
      } else {
        tuft(u, y, z + 0.069, 0.057, 0.054, 0.047, wine, silk, 5);
        streamer(u, y, z + 0.081, 0.68 + jitter(0.097), 0.067, j * 0.78);
        streamer(u, y - 0.044, z + 0.077, 0.435, 0.041, j * 0.78 + 2);
      }
    }
  }
  prayerLine(16.13, 43.555, 2.02, 1.62);
  prayerLine(15.91, 26.585, 2.23, 1.53);
  prayerLine(26.38, 35.564, 1.63, 1.31);

  // Broken flagstone fans at the pale composite landing tiles. Short
  // irregular lengths and a grass seam where a slab has worked loose.
  for (let z = 10; z <= 44; z++)
    for (let x = 7; x <= 30; x++) {
      const id = tile(x, z);
      if (id < 0x1d8 || id > 0x1e2 || (z === 43 && x <= 11)) continue;
      at(x, z);
      const center = id === 0x1d9 || id === 0x1e1;
      const n = center ? 3 : 2;
      for (let k = 0; k < n; ++k) {
        const u = x + jitter(0.27),
          v = z + (k - (n - 1) * 0.5) * 0.303 + jitter(0.063);
        const r = range(0.144, 0.274),
          angle = jitter(0.353),
          start = g.p.length / 3;
        const tint = pick([0xd3ad7c, 0xe2c68d, 0xb99572, 0xe7c799]);
        const shape = [];
        for (let j = 0; j < 8; j++) {
          const a = (tau * j) / 8 + angle,
            d = r * range(0.75, 1.1);
          shape.push([d * cos(a), d * sin(a) * 0.637]);
        }
        for (const [h, f, light] of [
          [0.012, 1, 0.47],
          [0.036, 0.887, 1],
        ]) {
          for (const [dx, dz] of shape)
            point(u + dx * f, h + dx * 0.018, v + dz * f, tint, light * (1 - dz * 0.62));
        }
        join(start, start + 8, 8);
        cap(start + 8, point(u, 0.04, v, tint, 1.04), 8);
      }
    }
  for (let k = 0; k < 3; k++) {
    at(19.5, 10);
    slab(19.5, 0.012, 10.34 - k * 0.34, 1.909, 0.033, 0.312, 0xc8a575, 0.046);
  }

  // Scalloped drifts of silver grass, flowering azaleas and broad leaves
  // frame the views over the downhill edge. Plant in pockets, leaving bare
  // stone between them and openings to look through to the next terrace.
  for (const [x, z, r] of [
    [6.33, 43.37, 0.84],
    [8.61, 46.78, 0.59],
    [13.25, 46.96, 0.78],
    [22.44, 47.3, 1.07],
    [27.9, 47.22, 0.76],
    [30.91, 44.95, 0.67],
    [32.11, 41.86, 1.01],
    [18.91, 41.82, 0.52],
    [6.22, 37.33, 0.87],
    [12.02, 37.2, 0.49],
    [16.18, 33.1, 0.96],
    [24.32, 34.28, 0.67],
    [29.94, 34.19, 0.98],
    [20.01, 31.43, 0.71],
    [23.67, 31.61, 0.963],
    [28.12, 30.04, 0.88],
    [29.05, 26.24, 0.812],
    [5.76, 28.6, 0.67],
    [12.2, 29.94, 0.576],
    [16.41, 30.04, 0.68],
    [10.54, 24.31, 0.62],
    [20.12, 22.92, 0.84],
    [28.73, 22.1, 0.75],
    [31.09, 17.68, 0.76],
    [17.16, 15.03, 0.411],
    [23.85, 16.59, 0.59],
    [5.44, 16.81, 0.714],
    [12.37, 13.33, 0.63],
    [13.04, 10.41, 0.692],
    [24.66, 10.1, 0.478],
    [30.56, 10.37, 0.987],
    [10.97, 7.74, 0.79],
  ]) {
    at(x, z);
    const flower = pick([0xff8f66, 0xffbd47, 0xff8591, 0xfff1c7]);
    for (let i = 0; i < 11; i++) {
      const a = 2.4 * i,
        u = x + cos(a) * r * random() * 1.41,
        v = z + sin(a) * r * random() * 0.85;
      const bed = level(u, v),
        [d, limit] = clearance(u, v),
        s = r * range(0.26, 0.63);
      if (d < 0.316 || bed + s > limit || recess(u, v) < 0.55) continue;
      const cut = falloff(u, v),
        y = bed - (bed - 0.016) * cut;
      tuft(u, y - 0.035, v, s, s * 0.536, s * 0.81, 0x1c5a46, pick([0x5fac43, 0x83b633, 0x468d45]), 7);
      if (i % 3 === 1) reeds(u, y - 0.02, v, cut ? min(s * 2.1, 0.69 * (v - 45.4 - y)) : s * 2.1, 4);
      else if (i % 3 === 2) fern(u, y + 0.038, v, s);
      else blossoms(u, y + 0.295 * s, v, s * 0.79, flower);
    }
  }

  for (const [x, z] of [
    [22.88, 2.29],
    [17.01, -0.39],
  ]) {
    at(x, z);
    const h = level(x, z);
    crag(x, 0, z, 1.29, h * 0.975, 1.08, true, 9);
    for (let k = 0; k < 4; k++) {
      const u = x + 0.87 * cos(k * 1.7),
        v = z + 0.81 * sin(k * 1.7);
      crag(u, 0, v, 0.694, h * range(0.62, 0.87), 0.6, k % 2 === 0);
    }
  }

  // South of the path the rock splits into two shoulders. Keep this
  // planting independent of the field brush's seeded meadow scatter.
  let seed = 47591;
  random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const [x, z, w, d, h] of [
    [6.48, 46.89, 0.95, 0.96, 1.58],
    [7.66, 46.94, 1.01, 0.72, 1.04],
    [8.38, 46.88, 0.88, 0.6, 1.01],
    [9.24, 46.56, 0.84, 0.48, 0.73],
    [10.14, 46.47, 0.63, 0.49, 0.61],
    [11.23, 46.61, 1.19, 0.52, 0.78],
    [12, 46.82, 0.74, 0.65, 0.86],
    [13.04, 47.03, 1.16, 0.57, 1.14],
    [14.43, 46.83, 1.31, 0.51, 0.96],
    [15.37, 47.04, 0.81, 0.55, 1.16],
    [7.65, 47.69, 1.08, 0.88, 1.32],
    [8.64, 47.28, 0.82, 0.55, 0.68],
    [9.34, 47.04, 0.44, 0.57, 0.48],
    [10.6, 46.91, 0.68, 0.39, 0.41],
    [11.72, 47.22, 0.91, 0.48, 0.58],
    [12.6, 47.38, 0.81, 0.64, 0.92],
    [13.94, 47.56, 1.09, 0.86, 1.32],
    [14.81, 47.41, 0.67, 0.76, 0.67],
  ]) {
    at(x, z);
    crag(x, -0.05, z, w, h + 0.05, d, h > 0.71, 9);
    for (const side of [-1, 1]) {
      const u = x + w * side * 0.5,
        v = z + d * range(0.62, 0.96),
        r = range(0.23, 0.48) * w;
      crag(u, 0, v, r, h * range(0.34, 0.79), d * range(0.31, 0.55), side > 0, 6);
    }
    if (h > 0.7) {
      const u = x + jitter(w * 0.38),
        v = z + 0.28 * d;
      for (let k = 0; k < 4; k++) {
        const r = range(0.11, 0.31);
        tuft(u + jitter(0.37), h - 0.034, v + jitter(0.17), r, 0.57 * r, 0.76 * r, 0x164543, 0x83ae3a);
      }
      if (x < 9 || x > 11.6) reeds(u, h, v, min(0.46, (v - 45.45 - h) * 0.68), 3);
      if (random() < 0.57) blossoms(u + 0.16, h + 0.062, v + 0.05, 0.246, pick(flowers));
      fern(u - 0.21, h - 0.046, v + 0.02, 0.347);
    }
  }

  // The sea of mist runs behind the buttresses, rising in alternating
  // swells. Follow the wind with thin, brighter crests between the rolls.
  function drift(x, z) {
    return 0.54 + 0.11 * sin(2.85 * z - 0.95 * x + sin(x * 1.57)) + 0.048 * swell(x, z);
  }
  // As on the summit, material 1 lets the mist receive pine shadows
  // without casting a solid shadow of its own.
  at(10.5, 51, 1);
  const stride = 38;
  for (let j = 0; j <= 28; j++)
    for (let i = 0; i < stride; i++) {
      const x = 2.85 + i * 0.38,
        z = 46.96 + j * 0.38;
      const h = drift(x, z),
        edge = smooth(min(x - 2.85, 16.91 - x, z - 46.96, 57.6 - z), 0, 1.07);
      const a = point(x, h * edge, z, mix(0x6678b4, 0x9cd0ea, (h - 0.43) * 3.8));
      if (i && j) face(a - stride - 1, a - 1, a, a - stride);
    }
  function curl(x, y, z, w, h, d, light) {
    const start = g.p.length / 3,
      n = z > 50 || h < 0.18 ? 7 : 10,
      phase = random() * tau;
    const dawn = mix(0xb8e3fb, 0xffeee3, light);
    const underside = mix(0x627db8, 0x87b2d9, random());
    for (const [v, r] of [
      [-0.53, 0.73],
      [0, 1],
      [0.57, 0.88],
      [0.91, 0.52],
    ]) {
      const a = g.p.length / 3;
      for (let i = 0; i < n; i++) {
        const theta = (tau * i) / n,
          u = cos(theta),
          b = sin(theta);
        const k = r * (1 + 0.082 * sin(3 * theta + phase));
        const c = mix(underside, dawn, smooth(v + 0.28 * u - 0.21 * b, -0.12, 1.12));
        point(
          x + w * (k * u + 0.19 * v),
          y + v * h,
          z + d * (k * b + 0.27 * u * u + 0.13 * sin(phase) * u),
          c,
        );
      }
      if (a > start) join(a - n, a, n);
    }
    cap(start + 3 * n, point(x + w * 0.21, y + h, z, dawn), n);
  }
  function billow(x, z, r) {
    at(x, z, 1);
    const y = drift(x, z),
      light = range(0.16, 0.91);
    curl(x, y, z, 1.69 * r, 0.29 * r, 0.86 * r, 0.12);
    for (const [u, v, k] of [
      [-1, 0.18, 0.59],
      [-0.54, -0.21, 0.8],
      [0.24, 0, 1],
      [1, 0.06, 0.64],
    ]) {
      const h = range(0.38, 0.68) * r * k;
      curl(x + u * r, y + 0.13 * r, z + v * r, 0.93 * k * r, h, 0.59 * r * k, light);
    }
    for (const side of [-1, 1]) {
      const u = x + side * r * 0.64,
        v = z + range(0.46, 0.78) * r;
      curl(u, y + 0.2 * r, v, r * range(1, 1.76), 0.097 * r, 0.148 * r, 0.36);
    }
  }
  for (const bank of [
    [6.4, 48.4, 1.25],
    [8.21, 48.96, 0.89],
    [9.12, 48.35, 0.67],
    [10.27, 47.88, 0.53],
    [11.48, 48.41, 0.78],
    [12.47, 48.99, 0.51],
    [14.43, 48.78, 1.25],
    [16.16, 48.21, 0.77],
    [5.92, 50.58, 1.32],
    [8.63, 50.25, 0.72],
    [10.14, 49.79, 0.91],
    [11.69, 50.56, 1.13],
    [13.92, 50.37, 0.94],
    [15.67, 50.83, 1.05],
    [6.39, 52.6, 1.14],
    [8.02, 52.09, 1.16],
    [10.07, 51.76, 0.61],
    [11.61, 52.53, 0.95],
    [13.76, 52.14, 1.22],
    [15.4, 53.4, 1.06],
    [8.33, 54.24, 1.13],
    [10.62, 53.71, 1.19],
    [12.55, 54.64, 1.28],
    [6.9, 55.76, 1.5],
    [9.84, 55.71, 1.3],
    [13.65, 56.13, 1.47],
    [4.12, 49.72, 1.13],
    [4.46, 51.82, 1.36],
    [4.27, 54.28, 1.46],
  ])
    billow(...bank);

  // The near pair grow out of cracks on the rim. The lower crowns and
  // their stone spurs show through openings in the fog.
  at(6.52, 48.2);
  crag(6.52, 0, 48.2, 0.72, 1.32, 0.66, true);
  pine(6.52, 48.2, 0.73, false, false, 1.27);
  at(12.93, 48.36);
  crag(12.93, 0, 48.36, 0.68, 1.12, 0.55, true);
  pine(12.93, 48.36, 0.68, true, false, 1.12);
  for (const [x, z, h, s] of [
    [7.22, 49.43, 1.42, 0.85],
    [12.02, 50.14, 1.19, 0.71],
    [14.2, 49.57, 1.13, 0.61],
    [8.87, 51.39, 1.07, 0.67],
    [12.81, 52.7, 1.62, 1.07],
    [7.42, 53.66, 1.43, 1.07],
  ]) {
    at(x, z);
    crag(x, 0, z, 0.79 * s, h, 0.68 * s, true, 9);
    crag(x - 0.48 * s, 0, z + 0.27 * s, 0.51 * s, 0.83 * h, 0.47 * s, false);
    pine(x, z, s, false, false, h * 0.96);
  }

  // Smaller split beds step down into the notch. Leaves spill out
  // of the seams and hang over the stone.
  for (const [x, z, w, h, d] of [
    [8.29, 47.36, 0.47, 0.87, 0.41],
    [8.95, 47.28, 0.64, 0.62, 0.47],
    [9.56, 46.97, 0.43, 0.76, 0.35],
    [10.02, 46.46, 0.56, 0.81, 0.42],
    [10.39, 46.71, 0.53, 0.58, 0.4],
    [10.93, 47.04, 0.58, 0.64, 0.37],
    [11.7, 47.19, 0.45, 0.69, 0.38],
    [12.33, 47.68, 0.66, 0.86, 0.49],
    [14.25, 47.94, 0.72, 1.12, 0.55],
  ]) {
    at(x, z);
    crag(x, 0, z, w, h, d, true, 8);
    const side = pick([-1, 1]);
    for (let i = 0; i < 3; i++) {
      const u = x + w * (side * 0.41 + jitter(0.34)),
        v = z + d * (0.58 + jitter(0.23));
      const r = range(0.085, 0.168);
      tuft(u, h, v, r, 0.82 * r, r, 0x16504a, pick([0x89b749, 0x71ad58, 0xb4c953]), 6);
      if (!i) {
        const length = range(0.16, 0.4);
        for (let k = 0; k < 6; k++) {
          const t = k / 5,
            dx = (k % 2 ? -1 : 1) * (0.091 - 0.035 * t);
          leaf(u, h - length * t, v + d * 0.47 * sqrt(t), dx, -0.11, 0.067, 0.048, 0x1c5046, 0x80b54d, 0.025);
        }
      }
    }
    for (let i = 0; i < 4; i++)
      chip(x + jitter(w * 0.36), 1.04 * h, z + jitter(d * 0.31), range(0.042, 0.094), 0.028, 0xb4b958);
  }
  at(8.46, 46.83);
  reeds(8.02, 0.96, 47.12, 0.41, 4);
  blossoms(8.48, 1, 46.99, 0.23, 0xff8758);
  fern(9.98, 0.802, 46.63, 0.22);
  at(11.74, 46.9);
  reeds(11.74, 0.77, 46.9, 0.49, 3);
  blossoms(11.18, 0.803, 46.82, 0.25, 0xffaf48);

  for (const [x, y, z] of [
    [7.22, 1.42, 49.43],
    [12.93, 1.12, 48.36],
    [12.81, 1.62, 52.7],
  ]) {
    at(x, z);
    fern(x + 0.24, y - 0.04, z + 0.23, 0.32);
    for (let k = 0; k < 6; k++) {
      const a = 0.36 + k * 0.41,
        u = x + 0.53 * cos(a),
        v = z + 0.42 * sin(a);
      tuft(u, y - 0.096, v, 0.16, 0.172, 0.17, 0x175248, 0x82b255, 6);
    }
  }
  // Narrow veils catch the light where the wind splits around a spur.
  for (const [x, y, z, w] of [
    [8.1, 1.04, 49.85, 1.28],
    [11.78, 1.17, 48.97, 1.09],
    [10.04, 1.06, 50.24, 1.37],
    [12.66, 1.26, 50.69, 0.93],
    [9.14, 1.07, 51.81, 1.34],
    [11.62, 1.28, 53.26, 1.59],
  ]) {
    at(x, z, 1);
    curl(x, y, z, w, 0.065, 0.14, 0.31);
    curl(x - 0.26 * w, y + 0.045, z - 0.055, 0.48 * w, 0.142, 0.157, 0.58);
  }

  const material = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.89 });
  for (const { p, c, i, material: kind } of chunks.values()) {
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    geo.setAttribute("color", new T.Float32BufferAttribute(c, 3));
    geo.setIndex(i);
    geo.computeVertexNormals();
    const mesh = new T.Mesh(geo, material);
    mesh.userData.fieldMaterial = kind;
    mesh.castShadow = kind === 0;
    mesh.receiveShadow = true;
    root.add(mesh);
  }
}
