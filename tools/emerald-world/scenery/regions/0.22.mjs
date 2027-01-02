// Route 107 • the reef passage east of Dewford
// The cartridge owns the patrols, trainer sight checks and ferry.
export const name = "Route 107";
export const actors = {
  1: 2, // Darrin
  2: 2, // Tony
  3: 7, // Denise
  4: 1, // Beth
  5: 7, // Lisa
  6: 3, // Ray
  7: 2, // Camron
};

// Water, beach and banks are drawn by shoreline.mjs.
// The beach of Dewford runs on along the south.
export const shore = {
  kind: "beach",
  bank: () => () => false,
  sand: (map) => (x, z) => !map.solid(x, z) && !map.water(x, z),
};

export default function route107(brush, lay) {
  const { T, root, map, random, tree } = brush;
  const { width, height } = map;
  const { sin, cos, PI, abs, min, max, hypot, floor, sqrt, exp } = Math;
  const tau = 2 * PI;
  const range = (a, b) => a + (b - a) * random();
  const pick = (list) => list[floor(random() * list.length)];
  const smooth = T.MathUtils.smoothstep;
  const palette = new Map();
  function color(c) {
    if (c.isColor) return c;
    if (!palette.has(c)) palette.set(c, new T.Color(c));
    return palette.get(c);
  }
  const mix = (a, b, t) => color(a).clone().lerp(color(b), t);

  // The region brush is local to this build. The sea and beach below replace
  // its meadow pass so there is only one surface at y=0, still outdoors.
  if (brush.terrain) brush.terrain = () => {};

  // Match the compiler's culling cells. The painted water and its glints
  // receive field shadows, while only the actual scenery casts them.
  const cells = new Map();
  let cell;
  function at(x, z, ground = false) {
    const key = [floor((x + 0.5) / 5), floor((z + 0.5) / 5), +ground].join(",");
    if (!cells.has(key)) cells.set(key, { ground, p: [], c: [], i: [] });
    cell = cells.get(key);
  }
  function point(x, y, z, c, k = 1) {
    const rgb = color(c);
    cell.c.push(rgb.r * k, rgb.g * k, rgb.b * k);
    return cell.p.push(x, y, z) / 3 - 1;
  }
  function quad(a, b, c, d) {
    cell.i.push(a, b, c, a, c, d);
  }
  function stitch(a, b, n) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      quad(a + i, b + i, b + j, a + j);
    }
  }

  // A sand spit below the inlet and a higher, undercut bank above it.
  // 11c/13e are sand. The small return tiles 11d/125 are still surfable.
  const spit = [
    [-22, 9.56],
    [0.5, 9.56],
    [2.5, 9.44],
    [3.97, 9.55],
    [4.42, 9.91],
    [4.56, 11.12],
    [5.46, 12.12],
    [6.45, 13.05],
    [6.66, 14.32],
    [6.49, 16.92],
    [6.7, 17.33],
    [7.46, 18.25],
    [7.51, 19.64],
    [7.12, 21],
    [6, 23],
    [2, 25],
    [-12, 28],
  ];
  const cape = [
    [-22, 6.71],
    [-0.5, 6.74],
    [1.7, 6.8],
    [4.69, 6.78],
    [5.26, 6.71],
    [5.55, 6.49],
    [7.03, 6.24],
    [7.34, 5.68],
    [7.41, 3.7],
    [9.05, 3.27],
    [9.37, 2.79],
    [9.32, 0.25],
    [9.52, -2.8],
    [8.8, -4.2],
    [7, -5.7],
    [-2, -8],
    [-22, -9],
  ];
  function distance(line, x, z, side) {
    let d2 = 1e6,
      sign = 1;
    for (let i = 1; i < line.length; i++) {
      const [u, v] = line[i - 1],
        a = line[i][0] - u,
        b = line[i][1] - v;
      const t = min(1, max(0, ((x - u) * a + (z - v) * b) / (a * a + b * b)));
      const r = (x - u - a * t) ** 2 + (z - v - b * t) ** 2;
      if (r < d2) {
        d2 = r;
        sign = ((z - v) * a - (x - u) * b) * side < 0 ? -1 : 1;
      }
    }
    return sign * sqrt(d2);
  }

  // Each reef and each solitary stack covers four solid tiles. The
  // return at the end of the beach has a different NW quarter (154).
  const rocks = [];
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      const id = map.tile(x, z);
      if (id === 0x150 || id === 0x154 || id === 0x175)
        rocks.push({ x: x + 0.5, z: z + 0.5, reef: id !== 0x175 });
    }
  // The five larger formations are irregular. Split each along its real
  // corners, including the dogleg by Tony and the saddle west of Camron.
  // Each lobe specifies centre, half widths and elevation.
  const shelves = [
    [20.98, 4.07, 1.43, 1.36, 1.86],
    [20.21, 4.61, 0.74, 0.81, 1.08],
    [42.06, 4.55, 1.52, 0.92, 1.11],
    [43.19, 3.95, 1.25, 1.38, 2.15],
    [10.22, 14.5, 1.68, 0.94, 0.88],
    [11.74, 14.84, 0.73, 1.26, 1.03],
    [30, 15.05, 1.41, 1.41, 1.12],
    [31.24, 16.31, 1.23, 1.79, 1.33],
    [48.51, 14, 1.97, 1.42, 1.11],
    [47.47, 14.51, 0.88, 0.89, 0.69],
  ];
  const shoals = [
    [9.7, 7, 3.8, 1.7],
    [17.6, 5, 3.6, 1.92],
    [20, 13.95, 4.48, 2.2],
    [26.8, 5.3, 2.9, 1.87],
    [32.7, 12.9, 3.2, 2.05],
    [37.8, 4.25, 3.1, 1.93],
    [45.3, 5.11, 2.88, 2.18],
    [49, 13.15, 4.4, 1.52],
    [56.1, 12.93, 3.6, 2.35],
  ];
  function reefDistance(x, z) {
    let d = 6;
    for (const r of rocks) {
      const dx = x - r.x,
        dz = z - r.z;
      if (abs(dx) > d + 1 || abs(dz) > d + 1) continue;
      d = min(d, sqrt(dx * dx + dz * dz) - (r.reef ? 0.78 : 0.91));
    }
    for (const [u, v, w, h] of shelves) {
      const a = (x - u) / w,
        b = (z - v) / h;
      d = min(d, (sqrt(a * a + b * b) - 1) * min(w, h));
    }
    return d;
  }
  const swell = (x, z) =>
    0.44 * sin(2.43 * z + 0.93 * x + 1.1 * sin(x * 0.86)) +
    0.32 * cos(4.7 * z - 0.83 * x + sin(x * 2.7)) +
    0.22 * sin(9.41 * z + 2.9 * x);
  function paint(x, z) {
    const sea = x > 14;
    const sand = sea ? 10 : distance(spit, x, z, -1);
    const cliff = sea ? 10 : distance(cape, x, z, 1);
    const w = swell(x, z),
      stain = sin(0.64 * x + 0.85 * z) + 0.56 * cos(1.7 * z - 0.44 * x);
    const grain = sin(x * 13 + z * 7) * cos(z * 16 - x * 4);
    if (sand < -0.06 || cliff < -0.09) {
      const d = min(sand, cliff);
      const grove = max(0, z - 12.82 + 0.31 * sin(x * 2.1)) + max(0, 6.25 - z);
      return mix(0xce8958, 0xffd78d, smooth(-d + 0.12 * w, 0.03, 0.63))
        .lerp(color(0xffe4a2), 0.24 + 0.18 * stain)
        .lerp(color(0x6a9950), 0.87 * smooth(grove + 0.32 * w, 0, 1.54))
        .multiplyScalar(0.97 + 0.078 * w + 0.067 * grain);
    }
    const d = min(reefDistance(x, z), cliff, sand + 0.42);
    let shelf = 0;
    for (const [u, v, a, b] of shoals) shelf = max(shelf, 1 - ((x - u) / a) ** 2 - ((z - v) / b) ** 2);
    // A deeper blue tongue winds down the clear shipping channel. A second,
    // finer wash lets ribbons of the sandy bottom show through the turquoise.
    const trough = abs(z - 9.18 - 1.26 * sin(0.34 * x) - 0.45 * stain);
    const shoal = d + 0.38 * w + 0.28 * stain - 1.7 * shelf;
    const seaColor = mix(
      0x154ba4,
      0x117fc2,
      smooth(0.32 * trough + 0.38 * w + 0.21 * stain + 0.36 * cos(x * 0.39 + z * 0.8), -0.58, 2.07),
    );
    seaColor
      .lerp(color(0x09a6cf), 1 - smooth(shoal, 1.5, 4.8))
      .lerp(color(0x26d5c6), 1 - smooth(shoal, -0.35, 2.43))
      .lerp(color(0x81efcf), 0.68 * smooth(shelf + 0.18 * w, 0.28, 1.1))
      .lerp(color(0x12587a), 0.89 * (1 - smooth(d + 0.05 * grain, -0.05, 0.58)))
      .lerp(color(0xa2efcb), 1 - smooth(sand + 0.06 * w, 0.06, 1.12));
    return seaColor.multiplyScalar(0.97 + 0.123 * w + 0.042 * grain + 0.034 * stain);
  }

  // Keep a shared rim at every patch boundary. Carry ocean beyond the
  // unconnected north and south edges, dip below both neighbouring maps.
  const edge = (x) => (x < -0.5 || x > width - 0.5 ? -0.051 : 0);
  function surface(X, Z) {
    // The unplayable horizon can be culled in much larger pieces.
    if (Z < -5 || Z >= height + 5 || X < 0 || X >= width)
      at(15 * floor(X / 15) + 7, 15 * floor(Z / 15) + 7, true);
    else at(X + 2, Z + 2, true);
    const nx = X < 0 || X >= width ? 5 : X < 10 ? 34 : 21;
    const nz = Z < -5 || Z >= height + 5 ? 6 : 23;
    for (let j = 0; j <= nz; j++)
      for (let i = 0; i <= nx; i++) {
        const x = X - 0.5 + (5 * (i + (i && i < nx && j && j < nz ? range(-0.22, 0.22) : 0))) / nx;
        const z = Z - 0.5 + (5 * (j + (i && i < nx && j && j < nz ? range(-0.22, 0.22) : 0))) / nz;
        const q = point(x, edge(x), z, paint(x, z));
        if (i && j) quad(q - nx - 2, q - 1, q, q - nx - 1);
      }
  }
  // Little tapered marks of different aspect ratios, from sea glitter to
  // shell chips. The long axis follows the local current or the wash line.
  function dab(x, y, z, w, h, a, c) {
    const u = cos(a),
      v = sin(a);
    const q = point(x - w * u, y, z - w * v, c, 0.78);
    point(x - 0.2 * w * u - h * v, y, z - 0.2 * w * v + h * u, c);
    point(x + w * u, y, z + w * v, c, 0.88);
    point(x + 0.26 * w * u + h * v, y, z + 0.26 * w * v - h * u, c);
    quad(q, q + 1, q + 2, q + 3);
  }
  function ripple(x, z, r, angle, light) {
    const u = cos(angle),
      v = sin(angle),
      bend = range(-0.15, 0.15) * r;
    const c = paint(x, z);
    const reflection = mix(c, 0xc4fff4, light);
    const y = range(0.006, 0.011);
    for (let j = 0; j <= 6; j++) {
      const t = j / 3 - 1,
        a = t * r,
        b = bend * t * t + 0.021 * sin(5 * t + x);
      const width = (0.025 + 0.065 * r) * (0.06 + 1 - t * t);
      const q = point(x + u * a - v * (b - width), y, z + v * a + u * (b - width), c, 0.86);
      point(x + u * a - v * b, y + 0.003, z + v * a + u * b, reflection);
      point(x + u * a - v * (b + width), y, z + v * a + u * (b + width), c, 0.96);
      if (j) {
        quad(q - 3, q - 2, q + 1, q);
        quad(q - 2, q - 1, q + 2, q + 1);
      }
    }
  }

  // Sloping strata. The same facets continue through the wet foot,
  // recessed seams and dry cap, with independent tilt and erosion per rock.
  const rust = [
    [-0.15, 0.97, 0x1b455a],
    [0.1, 1, 0x3a4a5a],
    [0.18, 0.95, 0x764448],
    [0.39, 0.79, 0xa55d4e],
    [0.42, 0.72, 0x693840],
    [0.49, 0.79, 0xda8a58],
    [0.71, 0.68, 0xa85d45],
    [0.77, 0.63, 0xd58658],
    [0.8, 0.64, 0xf6b76c],
    [0.96, 0.37, 0xdc9063],
  ];
  const basalt = [
    [-0.18, 0.93, 0x19465e],
    [0.16, 1, 0x215670],
    [0.31, 0.83, 0x356c82],
    [0.44, 0.88, 0x679c9a],
    [0.79, 0.69, 0x6589a0],
    [0.95, 0.43, 0xb2c9b6],
  ];
  const stack = [
    [-0.08, 1, 0x26465c],
    [0.1, 0.99, 0x29495f],
    [0.23, 0.92, 0x48506a],
    [0.36, 0.93, 0xa56154],
    [0.42, 0.86, 0xc27958],
    [0.49, 0.85, 0x59364a],
    [0.51, 0.9, 0xffbf76],
    [0.72, 0.86, 0xc67b51],
    [0.77, 0.79, 0x88433e],
    [0.84, 0.81, 0xe6915d],
    [0.95, 0.73, 0xf3b87e],
    [1, 0.57, 0xffcf96],
  ];
  // Foliose coral shelves curl out of the wet foot. The thin ivory
  // growth margin follows the folds, including the split in the lip.
  function plateFan(x, y, z, r, turn, hue) {
    const n = 16,
      base = cell.p.length / 3;
    for (const [reach, rise, c] of [
      [0.09, -0.24, 0x71344f],
      [0.94, 0.04, 0xbb4951],
      [1, 0.17, 0xffdf9e],
      [0.88, 0.16, hue],
      [0.58, 0.03, hue],
      [0.17, 0.07, 0x97354a],
    ]) {
      for (let j = 0; j <= n; j++) {
        const a = (j / n - 0.5) * 2.92,
          fold = sin(9 * a + turn) + 0.52 * cos(5 * a);
        const d = r * reach * (1 + 0.056 * fold - (j === 6 ? 0.24 : 0));
        const w = d * sin(a) * 1.23,
          v = d * cos(a) + 0.13 * r * reach;
        point(
          x + w * cos(turn) + v * sin(turn),
          y + r * rise + d * (0.093 * fold + 0.19 * sin(a) - 0.24),
          z + 0.76 * (v * cos(turn) - w * sin(turn)),
          c,
          0.89 + 0.14 * fold,
        );
      }
    }
    for (let k = 0; k < 5; k++)
      for (let j = 0; j < n; j++) {
        const p = base + k * (n + 1) + j;
        quad(p, p + 1, p + n + 2, p + n + 1);
      }
  }
  function crag(x, y, z, w, h, d, profile, n = 10, lean = 0, rough = 0.11) {
    const phase = range(0, tau),
      slope = range(-0.16, 0.16);
    const cut = profile === stack ? 0.73 : range(0.64, 1.12);
    const power = (u) => Math.sign(u) * abs(u) ** cut;
    const rim = Array.from({ length: n }, (_, i) => {
      const a = (tau * (i + range(-0.21, 0.21))) / n;
      const k = 1 + rough * (sin(3 * a - phase) * 0.65 + range(-0.75, 0.69));
      return [power(cos(a)) * k, power(sin(a)) * k, range(0.54, 1.21), range(-0.088, 0.075)];
    });
    // The two tall palm shelves are undercut by the surf.
    const colony =
      profile !== stack || n !== 19
        ? null
        : x === 20.98
          ? [
              [2, 0.32, 0.93],
              [3, 0.38, 0.66],
              [4, 0.43, 0.12],
            ]
          : x === 43.19
            ? [
                [5, 0.38, -0.13],
                [6, 0.24, -0.53],
              ]
            : null;
    let prev;
    for (const [t, radius, c] of profile) {
      const r = colony && t >= 0.36 && t <= 0.49 ? radius - (t === 0.36 ? 0.12 : 0.08) : radius;
      const base = cell.p.length / 3;
      for (const [u, v, light, j] of rim) {
        const k = r * (1 + 0.068 * sin(t * 7 + phase + v * 5));
        const level = t < 0 ? t : t + (slope * u + j + 0.055 * sin(3 * v + phase)) * r;
        point(
          x + w * (k * u + t * lean),
          y + h * level,
          z + d * (k * v + 0.09 * t * sin(phase)),
          c,
          light * (0.91 + 0.13 * cos(6 * u - 9 * t)),
        );
      }
      // Pick roots on the actual tilted rim, just inside the stone.
      if (colony && t === 0.36) {
        for (const [j, size, turn] of colony) {
          const p = (base + j) * 3;
          plateFan(
            cell.p[p],
            cell.p[p + 1],
            min(cell.p[p + 2] - 0.08, 5.48 - 0.93 * size),
            size,
            turn,
            j % 2 ? 0xff9662 : 0xf36264,
          );
        }
      }
      if (prev !== undefined) stitch(prev, base, n);
      prev = base;
    }
    const q = point(x + lean * w, y + h, z, profile.at(-1)[2], 0.96);
    for (let i = 0; i < n; i++) cell.i.push(q, prev + ((i + 1) % n), prev + i);
  }
  function stone(x, y, z, r, h, d, c, n = 7) {
    crag(
      x,
      y,
      z,
      r,
      h,
      d,
      [
        [0, 0.94, mix(c, 0x27374e, 0.65)],
        [0.65, 0.85, c],
        [0.97, 0.45, c],
      ],
      n,
      range(-0.2, 0.2),
    );
  }

  // Folded leaves arch out from a single rosette. Split the midrib so
  // the two sides catch the warm key at different angles.
  function leaf(x, y, z, a, l, h, w, bend, c, base = 0x125454) {
    const u = cos(a),
      v = sin(a),
      turn = range(-0.18, 0.18) * l;
    for (let j = 0; j <= 4; j++) {
      const t = j * 0.25,
        s = sin(t * PI),
        b = turn * t * t;
      const X = x + u * l * t - v * b,
        Z = z + v * l * t + u * b,
        Y = y + h * t + bend * s;
      const k = w * (0.12 + 0.88 * s ** 0.69);
      const tint = mix(base, c, 0.93 * t + 0.05);
      const q = point(X + v * k, Y - k * 0.38, Z - u * k, tint, 0.8);
      point(X, Y, Z, tint, 1.19);
      point(X - v * k, Y - k * 0.38, Z + u * k, tint, 0.88);
      if (j) {
        quad(q - 3, q - 2, q + 1, q);
        quad(q - 2, q - 1, q + 2, q + 1);
      }
    }
  }
  function tuft(x, y, z, r, c, n = 7) {
    const phase = random() * tau;
    for (let i = 0; i < n; i++) {
      const a = phase + i * 2.4;
      leaf(
        x,
        y,
        z,
        a,
        r * range(0.36, 1.11),
        r * range(0.18, 0.92),
        r * range(0.13, 0.24),
        r * range(0.19, 0.44),
        mix(c, 0xe2e951, random() * 0.24),
      );
    }
  }
  // Ochre cup sponges and pink, fluted tubes. The darker inner wall
  // tucks under the flared rim, even on the tiny ones.
  function cups(x, y, z, r, count = 6) {
    const pink = random() < 0.52;
    const c = pink ? 0xf26264 : 0xff9c2d,
      lip = pink ? 0xffba90 : 0xffdd6e;
    for (let i = 0; i < count; i++) {
      const a = i * 2.4,
        dx = cos(a),
        dz = sin(a);
      const h = range(0.68, 1.47) * r,
        w = r * range(0.17, 0.33),
        n = 7;
      const start = cell.p.length / 3;
      let row = 0;
      for (const [k, s, tint] of [
        [0, 0.73, 0x833653],
        [0.8, 0.87, c],
        [1, 1, lip],
        [0.95, 0.72, c],
        [0.69, 0.52, 0x6c3146],
      ]) {
        const b = cell.p.length / 3;
        for (let j = 0; j < n; j++) {
          const t = (tau * j) / n,
            d = r * (i ? 0.44 + 0.45 * k : 0);
          point(
            x + dx * d + w * s * cos(t),
            y + h * k + 0.12 * w * sin(t * 3),
            z + dz * d + w * s * sin(t),
            tint,
          );
        }
        if (row++) stitch(b - n, b, n);
      }
      const b = start + 4 * n;
      for (let j = 1; j < n - 1; j++) cell.i.push(b, b + j + 1, b + j);
    }
  }
  function tideGarden(x, y, z, r) {
    tuft(x, y, z, r, 0x46b571, 8);
    cups(x + 0.24 * r, y, z + 0.19 * r, r * 0.62, 5);
    for (let i = 0; i < 7; i++) {
      const a = tau * random(),
        s = r * range(0.069, 0.16);
      stone(
        x + 0.69 * r * cos(a),
        y,
        z + 0.58 * r * sin(a),
        s,
        s * 0.77,
        s,
        pick([0xe99b83, 0xffda99, 0xd3736a]),
        5,
      );
    }
  }
  for (const { x, z, reef } of rocks) {
    const w = reef ? range(0.57, 0.78) : range(0.81, 0.95);
    const d = range(0.81, 1.08) * w;
    const h = reef ? range(0.31, 0.62) : range(0.83, 1.42) * (z > 10 ? 0.76 : 1);
    const lean = range(-0.41, 0.41);
    lay.stack({
      x,
      z,
      h: 1.2 * h,
      r: 0.98 * w,
      warm: reef ? 0.12 : 0.4,
      cap: !reef && random() < 0.5 ? 0.9 : 0,
    });
    if (reef || random() < 0.46) {
      const t = range(0.34, 2.75);
      at(x, z);
      tideGarden(x + 1.02 * w * cos(t), 0.03, z + 1.05 * d * sin(t), range(0.16, 0.29));
    }
  }
  for (const [x, z, w, d, h] of shelves) {
    at(x, z);
    crag(x, 0, z, w, h, d, stack, 19, range(-0.11, 0.11), 0.071);
    for (let j = 0; j < 11; j++) {
      const t = j * 2.4,
        X = x + w * cos(t) * 0.91,
        Z = z + d * sin(t) * 0.91;
      if (!map.solid(Math.round(X), Math.round(Z))) continue;
      const s = range(0.19, 0.415);
      crag(X, -0.03, Z, s, range(0.21, 0.69) * h, s * 0.92, rust, 8, 0.11);
      if (j % 3 === 0) tideGarden(X, 0.07, Z + 0.14, 0.24);
    }
  }

  // A leeward bend low on the trunk, old leaf scars, then a full spray of
  // split fronds. The pinnae droop increasingly far from the central rib.
  function palm(x, y, z, size, lean) {
    at(x, z);
    const trunk = (t) => [
      x + size * lean * t * (1.64 - 0.64 * t),
      y + t * size * 1.62,
      z + size * 0.15 * sin(t * 2.6),
    ];
    const n = 8;
    let prev;
    for (let i = 0; i < 12; i++) {
      for (const j of [0, 0.76]) {
        const t = (i + j) / 12,
          [X, Y, Z] = trunk(t);
        const b = cell.p.length / 3,
          r = size * (0.149 - 0.071 * t + 0.066 * exp(-17 * t)) * (j ? 1.14 : 1);
        for (let k = 0; k < n; k++) {
          const a = (tau * k) / n;
          point(
            X + r * cos(a),
            Y + size * 0.019 * sin(a * 2 + i * 0.53),
            Z + r * sin(a),
            j ? 0xd59755 : 0x7c4740,
            0.86 + 0.16 * sin(a + 2 * t),
          );
        }
        if (prev !== undefined) stitch(prev, b, n);
        prev = b;
      }
    }
    const [X, Y, Z] = trunk(1);
    const phase = random() * tau;
    for (let i = 0; i < 15; i++) {
      const a = phase + i * 2.4,
        u = cos(a),
        v = sin(a),
        top = i / 14;
      const r = range(0.94, 1.56) * (1 - 0.57 * top ** 3);
      const h = range(0.56, 0.91) + 0.35 * top,
        sag = 1.04 * (1 - top) + 0.22;
      const curl = range(-0.38, 0.38),
        tilt = range(-0.4, 0.4);
      const width = range(0.18, 0.27) * r;
      const hue = mix(pick([0x0b7061, 0x1a8858, 0x327842]), 0xbcd945, top ** 1.56);
      function frond(t, s, notch) {
        const arc = sin(t * PI);
        const along = t * r,
          w = s * width * (0.06 + 0.94 * arc ** 0.56) * notch;
        const dx = along + abs(w) * 0.46,
          dz = curl * t * t + w;
        const dy = h * t * (2 - t) - sag * t * t - 0.53 * abs(w) + w * tilt;
        const pigment = mix(0x114e4d, hue, 0.17 + 0.83 * sin(2.11 * t));
        return point(
          X + size * (dx * u - dz * v),
          Y + size * dy,
          Z + size * (dx * v + dz * u),
          pigment,
          s === 0 ? 1.34 : (s === 1 ? 1 : 0.76) * (0.91 + 0.1 * notch),
        );
      }
      const count = size > 0.87 ? 13 : 9;
      for (let j = 0; j <= count; j++) {
        const t = j / count;
        const q = frond(t, -1, 1);
        frond(t, 0, 1);
        frond(t, 1, 1);
        if (j === count) break;
        const k = t + 0.37 / count;
        frond(k, -1, range(0.18, 0.87));
        frond(k, 0, 1);
        frond(k, 1, range(0.16, 0.83));
        for (const b of [q, q + 3]) {
          quad(b, b + 1, b + 4, b + 3);
          quad(b + 1, b + 2, b + 5, b + 4);
        }
      }
    }
    for (let i = 0; i < 5; i++) {
      const a = phase + i * 2.4;
      stone(
        X + size * 0.13 * cos(a),
        Y - size * range(0.14, 0.24),
        Z + size * 0.13 * sin(a),
        size * 0.105,
        size * 0.22,
        size * 0.113,
        pick([0xf69d32, 0xc27029, 0xddc53a]),
      );
    }
  }

  function bloom(x, y, z, r, c) {
    const phase = random() * tau;
    for (let j = 0; j < 5; j++) {
      const a = phase + (tau * j) / 5,
        u = cos(a) * r,
        v = sin(a) * r;
      const q = point(x, y, z, 0xd75044);
      point(x + u * 0.68 - v * 0.43, y + 0.45 * r, z + v * 0.68 + u * 0.43, c);
      point(x + u, y + 0.6 * r, z + v, c, 1.26);
      point(x + u * 0.68 + v * 0.43, y + 0.4 * r, z + v * 0.68 - u * 0.43, c);
      quad(q, q + 1, q + 2, q + 3);
    }
    stone(x, y, z, r * 0.24, r * 0.83, r * 0.24, 0xffcb2e, 5);
  }
  function thicket(x, y, z, r) {
    stone(x, y - 0.19 * r, z, r, 0.48 * r, 0.8 * r, 0x4d873d);
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4;
      const X = x + cos(a) * r * 0.66,
        Z = z + sin(a) * r * 0.61;
      tuft(X, y + 0.05 * r, Z, range(0.29, 0.51) * r, pick([0x93c33a, 0x5dae46, 0x39aa7d]), 6);
    }
    tuft(x, y + 0.18 * r, z, r * 0.73, 0x6fba4a, 9);
    const tint = pick([0xff624a, 0xff9850, 0xffebac]);
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4,
        u = cos(a),
        v = sin(a);
      bloom(x + 0.51 * r * u, y + r * range(0.41, 0.54), z + 0.45 * r * v, range(0.1, 0.185) * r, tint);
    }
  }
  // The northern shelves frame the pairs of trainers. The nearer ledges
  // have creeping plants only, leaving the approach from the north visible.
  for (const [x, z, w, d, h] of shelves) {
    at(x, z);
    const r = min(w, d);
    for (let i = 0; i < 19; i++) {
      const a = random() * tau,
        l = range(0.21, 0.61),
        s = range(0.052, 0.23);
      stone(
        x + l * w * cos(a),
        h * 0.941,
        z + l * d * sin(a),
        s,
        h * range(0.066, 0.146),
        s * 0.72,
        pick([0xffce81, 0xdb8663, 0xf2af6c, 0xcf825f]),
      );
    }
    if (r > 0.9) thicket(x - 0.19 * w, h * 0.99, z + 0.06 * d, r * 0.61);
    for (let i = 0; i < 3; i++) {
      const a = i * 2.28 + x;
      const X = x + 0.52 * w * cos(a),
        Z = z + 0.52 * d * sin(a);
      tuft(X, h * 0.91, Z, r * range(0.25, 0.43), pick([0x9bc445, 0xaabe36, 0x56ad56]));
    }
  }
  palm(20.83, 1.79, 3.96, 1.16, -0.69);
  palm(21.43, 1.68, 4.19, 0.77, 0.52);
  palm(43.29, 2.02, 3.96, 0.85, 0.31);
  palm(41.82, 1.04, 4.48, 0.62, -0.48);

  // Dewford's grove continues over the high bank. The low spit on the
  // south side of the inlet remains level with the town's sand.
  for (const [x, z, s] of [
    [0.4, 0.8, 0.96],
    [4.95, 0.2, 1.21],
    [7.37, 1.04, 0.86],
    [1.93, 3.6, 0.91],
    [4.97, 3.16, 0.97],
    [0.63, 16.05, 0.68],
    [3.36, 16.54, 0.77],
    [1.82, 19.11, 1.11],
    [4.62, 19.08, 0.82],
    [6.06, -2.52, 1.21],
  ])
    tree(x, z, s);
  // A jointed cliff follows the corner tiles up the north bank.
  for (let i = 2; i < 14; i++) {
    const [x, z] = cape[i - 1],
      dx = cape[i][0] - x,
      dz = cape[i][1] - z;
    const length = hypot(dx, dz),
      count = Math.ceil(length / 0.67);
    for (let j = 0; j < count; j++) {
      const X = x + (dx * j) / count + (0.32 * dz) / length,
        Z = z + (dz * j) / count - (0.32 * dx) / length;
      const h = range(0.64, 1.04);
      at(X, Z);
      crag(X, -0.045, Z, range(0.5, 0.68), h, range(0.47, 0.58) * (X < 1.5 ? 0.75 : 1), stack, 10);
      const u = X - (0.38 * dz) / length,
        v = Z + ((X > 5.38 ? 0.26 : 0.38) * dx) / length;
      stone(u, -0.045, v, 0.26, range(0.21, 0.52), 0.24, 0xa55846);
      if (j % 2 === 0) tuft(X, h - 0.12, Z, range(0.2, 0.38), 0x91bd40);
    }
  }
  for (const [x, z, s, l] of [
    [1.32, 4.79, 1.16, -0.36],
    [3.17, 5.06, 0.9, 0.42],
    [5.89, 4.79, 1.13, 0.65],
    [7.82, 1.22, 0.98, 0.47],
    [1.47, 15.12, 0.86, -0.34],
    [4.04, 15.54, 0.76, -0.07],
    [4.86, 17.07, 0.71, -0.24],
  ])
    palm(x, 0, z, s, l);
  for (let z = 0; z < height; z++)
    for (let x = 0; x < 9; x++) {
      if (![0x243, 0x23a].includes(map.tile(x, z)) || !map.solid(x, z)) continue;
      at(x, z);
      const r = range(0.43, 0.69);
      if (random() < 0.39) thicket(x, 0, z, r);
      else {
        stone(x, -0.04, z, r, 0.36, r * 0.86, 0x538037);
        tuft(x, 0.12, z, r * 0.94, pick([0x7ab74b, 0x9cc739, 0x34a75e]), 10);
      }
    }

  const beach = spit.slice(1, 14).reverse();
  for (let j = 0; j < 640; j++) {
    const x = range(-0.42, 7.4),
      z = range(9.64, 18.56);
    const d = -distance(spit, x, z, -1);
    if (d < 0.18 || map.solid(Math.round(x), Math.round(z))) continue;
    at(x, z, true);
    const a = range(-0.69, 0.69),
      r = range(0.019, 0.107);
    dab(x, 0.005, z, r, r * 0.48, a, pick([0xe9af70, 0xffe39a, 0xf4bf78, 0xfff6c2]));
    if (d > 1.6 || random() > 0.21) continue;
    at(x, z);
    stone(
      x,
      -0.008,
      z,
      r * 0.73,
      r * (z < 10 ? 0.16 : 0.32),
      r * 0.48,
      pick([0xe3a16c, 0xffeeaf, 0xb57952]),
      6,
    );
  }
  for (const [x, z, s, star] of [
    [0.68, 10.18, 0.17, true],
    [0.96, 10.34, 0.11],
    [3.42, 11.94, 0.13],
    [4.65, 12.67, 0.23, true],
    [5.21, 12.78, 0.12],
    [6.18, 13.63, 0.15],
    [2.83, 10.3, 0.1],
    [1.62, 12.21, 0.11],
    [3.86, 10.78, 0.112],
  ]) {
    at(x, z);
    const phase = range(0, tau);
    if (star) {
      for (let j = 0; j < 5; j++) {
        const a = phase + (j * tau) / 5;
        leaf(x, 0.035, z, a, s, -0.022, s * 0.21, 0.009, 0xff8644, 0xe24435);
        stone(x + 0.41 * s * cos(a), 0.034, z + 0.41 * s * sin(a), 0.013, 0.013, 0.013, 0xffd581, 5);
      }
    } else {
      for (let j = -3; j <= 3; j++)
        leaf(
          x,
          0.018,
          z,
          phase + j * 0.33,
          s - 0.009 * abs(j),
          0.009,
          0.024,
          0.039,
          j % 2 === 0 ? 0xffefce : 0xffbd94,
          0xb57859,
        );
    }
  }

  // The shelf below the surface is painted into the first few millimetres
  // of water. Dark fans beneath pale plate corals, refracted edges, bits of
  // sea glass, then the long sun streaks above. No opaque underwater layer.
  function plate(x, z, r, hue) {
    const wave = range(0, tau),
      count = 13;
    const water = paint(x, z),
      dark = mix(water, 0x084772, 0.52);
    const tint = mix(water, hue, 0.32);
    const y = range(0.002, 0.004);
    const q = point(x, y + 0.002, z, mix(dark, tint, 0.64));
    for (let i = 0; i < count; i++) {
      const a = (tau * i) / count;
      const w = r * (1 + 0.144 * sin(a * 4 + wave) + 0.12 * cos(a * 6 + wave));
      const u = w * cos(a),
        v = w * sin(a) * 0.77;
      point(x + u * 0.81, y + 0.002, z + v * 0.92, tint, 0.89 + 0.17 * cos(a));
      point(x + u, y, z + v, dark);
    }
    for (let i = 0; i < count; i++) {
      const a = q + 1 + i * 2,
        b = q + 1 + ((i + 1) % count) * 2;
      cell.i.push(q, b, a);
      quad(a, b, b + 1, a + 1);
    }
  }
  for (let i = 0; i < rocks.length; i++) {
    const { x, z, reef } = rocks[i];
    if (!reef && i % 3) continue;
    const a = (z < 9 ? PI / 2 : -PI / 2) + range(-1.19, 1.19);
    const X = x + cos(a) * 1.23,
      Z = z + sin(a) * 1.33;
    if (X < 7.73 || X > width - 1 || reefDistance(X, Z) < 0.12) continue;
    at(X, Z, true);
    const bright = pick([0xfc9871, 0xeed169, 0x8acc62, 0xfaacb5]);
    for (let j = 0; j < 18; j++) {
      const t = j * 2.39,
        d = 0.21 * sqrt(j);
      const u = X + d * cos(t),
        v = Z + d * 0.77 * sin(t);
      const r = range(0.058, 0.31) * (1 - j * 0.029);
      plate(u, v, r, pick([0x186c87, 0x1c8d82, bright, bright]));
      const dash = mix(paint(u, v), 0xc4f9c1, 0.29);
      dab(u + 0.31 * r, 0.008, v + 0.72 * r, r * 0.66, 0.018, range(-0.4, 0.4), dash);
    }
  }

  for (const [x, z, r] of [
    [7.16, 3.1, 0.41],
    [42.18, 3.16, 0.52],
    [41.17, 4.1, 0.54],
    [47.19, 13.16, 0.49],
    [11.19, 15.87, 0.58],
    [31.95, 17.86, 0.5],
  ]) {
    at(x, z);
    crag(x, 0, z, r, r * 1.17, r, rust);
  }
  for (const x of [0, 1, 2, 3, 4, 5]) {
    at(x, 7);
    stone(x, -0.045, 6.87, range(0.32, 0.58), range(0.23, 0.43), 0.21, 0x9a5349);
  }

  // Sea fans in the splash zone, with a shared trunk and forked antlers.
  // The forks grow upward and out into the light, pale at the fresh tips.
  function fan(x, z, r, hue) {
    at(x, z);
    const a = range(-0.66, 0.66);
    function fork(X, Y, Z, t, w, l, level) {
      const dx = sin(t) * cos(a),
        dy = cos(t),
        dz = sin(t) * sin(a);
      const u = X + dx * l,
        v = Y + dy * l,
        b = Z + dz * l;
      const shade = mix(0x8d3850, hue, 1 - level * 0.29);
      const base = cell.p.length / 3;
      for (const s of [0, 1]) {
        for (let i = 0; i < 5; i++) {
          const p = (tau * i) / 5,
            W = w * (1 - 0.27 * s);
          const f = W * cos(p),
            g = W * sin(p);
          point(
            X + dx * l * s + f * dy * cos(a) - g * sin(a),
            Y + dy * l * s - f * sin(t),
            Z + dz * l * s + f * dy * sin(a) + g * cos(a),
            !level && s ? 0xffdc95 : shade,
          );
        }
      }
      stitch(base, base + 5, 5);
      if (level) {
        for (const sign of [-1, 1])
          fork(u, v, b, t * 0.72 + sign * range(0.33, 0.91), w * 0.72, l * range(0.61, 0.92), level - 1);
      } else {
        const tip = point(u + dx * w * 0.49, v + dy * w * 0.49, b + dz * w * 0.49, 0xffedb9);
        for (let j = 0; j < 5; j++) cell.i.push(tip, base + 5 + ((j + 1) % 5), base + 5 + j);
      }
    }
    for (const side of [-1, 0, 1]) fork(x, 0.01, z, 0.94 * side, r * 0.094, r * 0.43, 3);
  }
  for (const [x, z, r] of [
    [8.87, 5.03, 0.43],
    [14.21, 5.11, 0.46],
    [18.02, 5.03, 0.34],
    [26.94, 4.13, 0.38],
    [30.07, 4.1, 0.47],
    [35.01, 4.09, 0.39],
    [49.06, 1.15, 0.42],
    [13.04, 16.11, 0.35],
    [22.05, 16.2, 0.44],
    [26.91, 18.09, 0.32],
    [37.92, 15.01, 0.44],
    [41.14, 18.02, 0.43],
    [52.08, 17.08, 0.38],
    [56.08, 16.09, 0.45],
  ]) {
    fan(x, z, r, pick([0xfd715f, 0xff9734, 0xfa5672]));
  }

  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.86 });
  for (const { p, c, i, ground } of cells.values()) {
    if (!i.length) continue;
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
    g.setIndex(i);
    g.computeVertexNormals();
    const mesh = new T.Mesh(g, material);
    mesh.name = ground ? "Reef passage • sea and strand" : "Reef passage • outcrops and grove";
    if (ground) mesh.userData.fieldMaterial = 1;
    root.add(mesh);
  }
}
