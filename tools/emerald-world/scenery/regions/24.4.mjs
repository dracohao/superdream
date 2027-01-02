// Rusturf Tunnel. The two halves of the cutting meet under the roof fall.
export const name = "Rusturf Tunnel";
export const indoor = true;
// 3 and 4 are live pickups. Don't substitute townspeople for the two
// Rock Smash objects or Peeko, or bake them into the post-rescue passage.
export const actors = { 1: 8, 2: 0, 5: 8, 6: 3, 7: 0, 8: 0, 9: 2, 10: 4 };

export default function rusturf({ T, root, map, random }) {
  const { sin, cos, PI, abs, max, min, floor, round, exp, hypot, atan2 } = Math;
  const tau = PI * 2,
    smooth = T.MathUtils.smoothstep;
  const range = (lo, hi) => lo + (hi - lo) * random();
  const angle = () => random() * tau;
  const pick = (list) => list[floor(random() * list.length)];
  const saturate = (x) => min(1, max(0, x));
  const sq = (x) => x * x;
  const noise = (x, z) => {
    const a = sin(x * 123.45 + z * 78.23) * 43758.5453;
    return a - floor(a) - 0.5;
  };
  const pigments = new Map();
  function paint(c) {
    if (c.isColor) return c;
    if (!pigments.has(c)) pigments.set(c, new T.Color(c));
    return pigments.get(c);
  }
  const mix = (a, b, t) => paint(a).clone().lerp(paint(b), t);
  const ink = 0x211c36,
    umber = 0x53333a,
    sienna = 0x935044,
    ochre = 0xc57747;
  const sandstone = 0xe29756,
    toast = 0xffc575,
    cream = 0xffedaf;
  const malachite = 0x1b6861,
    moss = 0x5c963f,
    leafGreen = 0x98c94a;

  // Group indexed surfaces by the field compiler's five-tile culling cells.
  // The soil uses the receiving pass so the traveller keeps a contact shadow.
  const patches = new Map();
  let patch;
  function at(x, z, kind = 0) {
    const id = [floor((x + 0.5) / 5), floor((z + 0.5) / 5), kind].join();
    if (!patches.has(id)) patches.set(id, { pos: [], rgb: [], ix: [], shared: new Map(), kind });
    patch = patches.get(id);
  }
  function point(x, y, z, hue, k = 1) {
    const c = paint(hue);
    patch.rgb.push(c.r * k, c.g * k, c.b * k);
    return patch.pos.push(x, y, z) / 3 - 1;
  }
  function quad(a, b, c, d) {
    patch.ix.push(a, b, d, b, c, d);
  }
  function join(a, b, n) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      quad(a + i, b + i, b + j, a + j);
    }
  }
  function cap(k, n, p) {
    for (let i = 0; i < n; i++) patch.ix.push(k + i, p, k + ((i + 1) % n));
  }

  // Project a torn opening in the ceiling down through the cut. Successive
  // bands of sun land on the crest, the strata, talus and soil in one space.
  // The inclined paths through the air are picked out in dust below.
  const shafts = [
    [5.53, 8.02, 1.13, 1.73],
    [5.08, 1.68, 0.73, 1.14],
    [13.14, 4.25, 1.22, 1.52],
    [23.74, 4.46, 1.16, 1.74],
    [30.47, 7.14, 0.96, 1.64],
    [24.44, 14.43, 1.17, 1.65],
    [18.84, 16.38, 0.74, 1.31],
  ];
  const lamps = [
    [3.01, 6.5],
    [9.98, 3.46],
    [18.42, 3.46],
    [22.08, 3.46],
    [27.44, 6.88],
    [28.16, 12.41],
    [21.43, 14.35],
  ];
  const seams = [
    [3.18, 3.32],
    [6.83, 6.55],
    [11.43, 3.53],
    [16.86, 3.557],
    [20.25, 3.56],
    [26.78, 3.554],
    [29.24, 2.515],
    [33.68, 8.31],
    [31.87, 11.62],
    [23.22, 12.55],
    [26.52, 16.48],
    [17.26, 17.44],
    [20.76, 19.27],
  ];
  function sun(x, y, z) {
    let f = 0;
    for (const [u, v, w, d] of shafts) {
      const b = (z + 0.39 * y - v) / d,
        a = (x - 0.84 * y - u) / w + 0.36 * b;
      if (abs(b) > 1.6 || abs(a) > 1.65) continue;
      const cut = 1 - smooth(abs(b + 0.08 * sin(8 * a)), 0.33, 1.47);
      f +=
        cut *
        (0.72 * exp(-sq((a + 0.145) / 0.36)) +
          0.47 * exp(-sq((a - 0.45) / 0.128)) +
          0.27 * exp(-sq((a + 0.79) / 0.088)) +
          0.22 * exp(-sq(a / 1.05)));
    }
    return f;
  }
  function spill(x, z, sources) {
    let f = 0;
    for (const [u, v] of sources) {
      const d = sq(u - x) + sq(v - z);
      if (d < 3.4) f += exp(-2.2 * d);
    }
    return f;
  }
  function lit(x, y, z, c, k = 1) {
    const col = paint(c).clone().multiplyScalar(k);
    const s = sun(x, y, z);
    if (s > 0) {
      const glow = s * (1 + 0.99 * smooth(y, 0.17, 0.96));
      col.r += glow * (0.236 + 0.72 * col.r);
      col.g += glow * (0.157 + 0.61 * col.g);
      col.b += glow * (0.05 + 0.26 * col.b);
    }
    return point(x, y, z, col);
  }

  // A seam of walked ochre through the dust. The short spurs land exactly
  // on the three stair mouths and the two side chambers with pickups.
  const tracks = [];
  function walk(r, ...points) {
    for (let i = 1; i < points.length; i++) {
      const [x, z] = points[i - 1],
        a = points[i][0] - x,
        b = points[i][1] - z;
      tracks.push([x, z, a, b, 1 / (a * a + b * b), r]);
    }
  }
  walk(
    0.76,
    [4, 12],
    [4, 9.75],
    [4.34, 8.34],
    [4, 6],
    [4.37, 4.93],
    [5.61, 4.39],
    [8, 4.54],
    [11.1, 4.39],
    [14, 4.58],
    [17, 4.52],
    [20.2, 4.4],
    [24.05, 4.55],
    [27.6, 4.5],
    [28.98, 4.94],
    [29.87, 6.64],
    [29.45, 8.44],
    [29, 10],
    [29.53, 12.38],
    [29, 14.42],
    [29, 18],
  );
  walk(0.46, [8, 4.44], [8, 2.3], [7.3, 1.63], [4.57, 1.76], [3.21, 1.16]);
  walk(0.41, [28.83, 4.86], [29.45, 3.34], [30, 2.1]);
  walk(
    0.61,
    [31.9, 13.41],
    [30.8, 13.78],
    [29, 14.42],
    [27.06, 14.99],
    [24.39, 14.47],
    [22.03, 14.91],
    [20.64, 15.97],
    [19.1, 16.54],
    [18.18, 18.39],
    [18, 21.92],
  );
  function wear(x, z) {
    let d = 3;
    for (const [u, v, a, b, inv, r] of tracks) {
      const t = saturate(((x - u) * a + (z - v) * b) * inv);
      d = min(d, (sq(x - u - a * t) + sq(z - v - b * t)) / (r * r));
    }
    return 1 - smooth(d + 0.21 * sin(6 * z + x * 2) + 0.28 * sin(z * 8 - x * 5), 0.06, 1.78);
  }
  const { warps } = map;
  // 203/204 are freestanding stones. 205/206 also form the lip of the
  // eastern alcove. Carry the path a little way under each south cutaway.
  const rocks = [],
    stairs = [],
    cardinal = [
      [0, -1],
      [1, 0],
      [0, 1],
      [-1, 0],
    ];
  function opening(x, z) {
    return warps.some((w) => x === w.x && z > w.z && z <= w.z + 2);
  }
  function loose(x, z) {
    const id = map.tile(x, z);
    return (
      id === 0x203 ||
      id === 0x204 ||
      ((id === 0x205 || id === 0x206) && cardinal.some(([a, b]) => !map.solid(x + a, z + b)))
    );
  }
  const open = (x, z) => !map.solid(x, z) || loose(x, z) || opening(x, z);
  function margin(x, z) {
    let d = 2.25;
    for (let i = round(x) - 1; i <= round(x) + 1; i++)
      for (let j = round(z) - 1; j <= round(z) + 1; j++) {
        if (!map.solid(i, j) || opening(i, j)) continue;
        d = min(d, sq(max(abs(x - i) - 0.5, 0)) + sq(max(abs(z - j) - 0.5, 0)));
      }
    return Math.sqrt(d);
  }
  function soil(x, z) {
    const broad = sin(2.5 * x + 1.6 * z) + 0.6 * cos(3.5 * z - x * 1.1);
    const strokes = sin(9 * x + 3 * z) * cos(17 * z - 6 * x) + 0.49 * cos(21 * x + 9 * z);
    const n = noise(x, z),
      t = wear(x, z);
    const edge = 1 - smooth(margin(x, z) + 0.049 * strokes, 0.008, 0.54);
    const c = mix(0x824c46, 0xd59555, t * 0.78 + 0.06 * broad + 0.06 * strokes);
    c.lerp(paint(0x37243a), 0.94 * edge);
    c.multiplyScalar(0.91 + 0.082 * broad + 0.07 * strokes + 0.142 * n);
    const s = sun(x, 0, z);
    c.lerp(paint(0xffd788), s * 0.75);
    c.multiplyScalar(1 + 0.61 * s);
    const light = spill(x, z, lamps),
      cool = spill(x, z, seams);
    c.r += light * 0.36;
    c.g += light * 0.084 + cool * 0.13;
    c.b += cool * 0.14;
    // Warm penumbra in the two sockets left by the breakable rocks.
    for (const v of [4, 5]) {
      const d = hypot((x - 24) * 1.04, z - v) + 0.048 * strokes;
      c.multiplyScalar(1 - 0.48 * (1 - smooth(d, 0.18, 0.49)));
    }
    for (const w of warps) {
      const dx = abs(x - w.x),
        dz = z - w.z;
      if (dx > 2 || dz < -2.6 || dz > 3) continue;
      const light = (1 - smooth(dx + 0.04 * strokes, 0.31, 1.16)) * smooth(dz, -2.45, 0.64);
      c.lerp(paint(0xffed98), light).multiplyScalar(1 + 0.54 * light);
      c.multiplyScalar(1 - 0.94 * smooth(dz, 1, 2.48));
    }
    return c;
  }
  // Jitter interior samples only. Neighbouring cells use identical boundary
  // positions and colour even after conversion to the 1/768 field lattice.
  function floorTile(x, z) {
    at(x, z, 6);
    const n = 9,
      row = [];
    for (let j = 0; j <= n; j++)
      for (let i = 0; i <= n; i++) {
        const key = x * n + i + 1024 * (z * n + j);
        let k = patch.shared.get(key);
        if (k === undefined) {
          const a = x * n + i,
            b = z * n + j;
          const u = (a + (i === 0 || i === n ? 0 : 0.65 * noise(a, b))) / n - 0.5;
          const v = (b + (j === 0 || j === n ? 0 : 0.65 * noise(b, -a))) / n - 0.5;
          k = point(u, -0.004, v, soil(u, v));
          patch.shared.set(key, k);
        }
        if (i && j) {
          const a = row[j * (n + 1) + i - n - 2],
            b = row[j * (n + 1) + i - n - 1],
            c = row[row.length - 1];
          if (noise(x * n + i, z * n + j) > 0) quad(a, c, k, b);
          else quad(b, a, c, k);
        }
        row.push(k);
      }
  }

  // Lower south banks according to the walkable *north* footprint. This
  // also cuts down the entire back of the one-tile ridge at the item shelf.
  function height(x, z) {
    let h = 2.78 + 0.35 * sin(1.83 * x + 0.54 * z) + 0.27 * cos(2.33 * z - x) + 0.17 * sin(4.15 * x + z);
    for (let u = round(x) - 2; u <= round(x) + 2; u++)
      for (let v = floor(z); v >= z - 4; v--) {
        if (map.solid(u, v)) continue;
        const dx = max(0, abs(u - x) - 0.67),
          dz = max(0, z - v - 0.5);
        h = min(h, 0.27 + 0.72 * dz + dx * (1.04 + 0.34 * dx) + 0.051 * cos(6.3 * x - z));
      }
    for (const w of warps) {
      const dx = abs(w.x - x),
        dz = z - w.z;
      if (dz > -0.7 && dx < 2.1) h = min(h, 0.24 + max(0, dx - 0.53) * 1.27 + 0.21 * abs(dz - 0.45));
    }
    return h;
  }
  // Clockwise around a solid island, viewed from above. Adjacent cliff
  // strips share the very same corner profile, including inside elbows.
  function outward(x, z) {
    let a = 0,
      b = 0;
    for (const i of [-1, 1])
      for (const j of [-1, 1]) {
        if (!open(round(x + 0.012 * i), round(z + 0.012 * j))) continue;
        a += i;
        b += j;
      }
    const m = hypot(a, b) || 1;
    return [a / m, b / m];
  }
  const bands = [
    // Height, ledge projection, oxidised stone, fresh split stone.
    [-0.075, 0.057, 0x362135, 0x211c35],
    [0.062, 0.095, 0x78423b, 0x463447],
    [0.19, 0.014, 0xa4593e, 0x634255],
    [0.25, -0.066, 0x69373b, 0x392942],
    [0.29, 0.03, 0xbe734a, 0x865766],
    [0.39, 0.045, 0xd48954, 0x916066],
    [0.43, 0.012, 0x85443d, 0x563950],
    [0.53, -0.064, 0x66333b, 0x352940],
    [0.65, -0.09, 0x9f5447, 0x56394e],
    [0.71, -0.042, 0xef9f61, 0xb47265],
    [0.75, -0.032, 0xbf6445, 0x865061],
    [0.9, -0.109, 0x844044, 0x4d394f],
    [1, -0.2, 0x573340, 0x332941],
  ];
  // Pick strokes in the exposed faces between the props. Each scoop
  // narrows towards the toe, with pale fresh fracture on one cheek.
  // [centre, height, half width, half height, rake]
  const workings = [
    [
      3.5,
      [
        [10.65, 1.29, 0.34, 0.57, 0.41],
        [11.05, 1.18, 0.25, 0.47, 0.33],
        [11.54, 1.42, 0.29, 0.39, 0.19],
        [14.79, 1.52, 0.46, 0.67, -0.46],
        [15.29, 1.37, 0.28, 0.56, -0.35],
        [17.63, 1.08, 0.33, 0.49, 0.32],
        [19.04, 1.07, 0.32, 0.54, 0.45],
        [19.45, 1.21, 0.23, 0.41, 0.36],
        [20.09, 1.28, 0.38, 0.49, -0.24],
        [23.36, 1.21, 0.43, 0.66, 0.37],
        [23.94, 1.43, 0.33, 0.5, 0.23],
        [24.56, 0.98, 0.31, 0.41, 0.48],
      ],
    ],
    [
      12.5,
      [
        [24.54, 1.46, 0.34, 0.63, -0.28],
        [25.84, 1.17, 0.32, 0.47, 0.43],
        [26.28, 1.29, 0.26, 0.49, 0.36],
        [27.42, 1.28, 0.41, 0.54, -0.42],
      ],
    ],
  ];
  function section(x, z) {
    const key = "w" + x + "," + z;
    if (patch.shared.has(key)) return patch.shared.get(key);
    const [a, b] = outward(x, z);
    const h = height(x, z),
      p = sin(2.4 * x - 1.6 * z),
      q = cos(x * 4.64 + z * 3.69);
    const split = sin(3.3 * x + 2.18 * z + 0.59 * cos(6 * x - z)) + cos(8.3 * x - 5 * z) * 0.42;
    const cold = saturate(0.56 - 0.38 * p - 0.24 * cos(z + x * 0.87));
    const crack = smooth(split, 0.59, 1.27);
    const glint = noise(x, z);
    const strokes = b === 1 && workings.find(([row]) => z === row)?.[1];
    const start = patch.pos.length / 3;
    for (let i = 0; i < bands.length; i++) {
      const [t, lip, warm, blue] = bands[i];
      const shift = sin(x * 3.3 + z * 2.4 + t) * 0.049 + q * 0.034;
      let d = i ? lip * (0.61 + 0.39 * min(h, 1)) + shift - 0.093 * crack + 0.032 * glint : 0.094;
      const striation = sin(PI * t) * (0.066 * p + 0.032 * q + 0.042 * cos(1.18 * x - z + 3 * t));
      const y = i ? h * (t + striation + 0.016 * glint) - 0.035 * crack * t : -0.013;
      const c = mix(warm, blue, cold);
      if (strokes && i > 1 && i < bands.length - 1) {
        for (const [cx, cy, w, r, rake] of strokes) {
          const along = (y - cy) / r,
            across = (x - cx - rake * (y - cy)) / w;
          const bite = 1 - abs(across) - along * along;
          if (bite <= 0) continue;
          d -= 0.127 * bite;
          c.lerp(paint(across < 0 ? 0x503348 : 0xffbc78), 0.84 * smooth(bite, 0, 0.59));
        }
      }
      const u = x + a * d,
        v = z + b * d;
      const l = spill(u, v, lamps) * exp(-sq((y - 1.06) / 0.77));
      const r = spill(u, v, seams) * exp(-sq((y - 0.41) / 0.53));
      c.r += l * 0.67;
      c.g += l * 0.19 + r * 0.18;
      c.b += r * 0.15;
      lit(u, y, v, c, (0.9 + 0.13 * q + 0.17 * glint - 0.43 * crack) * (0.8 + 0.2 * smooth(h, 0.25, 1.7)));
    }
    patch.shared.set(key, start);
    return start;
  }
  function cliffTile(x, z) {
    // Keep the sparse off-map rock in a single ring of perimeter batches.
    at(max(-4, min(x, map.width + 3)), max(-4, z));
    const border = [];
    for (const [a, b] of cardinal) {
      const face = open(x + a, z + b),
        n = face ? 9 : 1;
      let last;
      for (let i = 0; i <= n; i++) {
        const u = round((x + 0.5 * a) * 18 - b * ((2 * i) / n - 1) * 9) / 18;
        const v = round((z + 0.5 * b) * 18 + a * ((2 * i) / n - 1) * 9) / 18;
        const [nx, nz] = outward(u, v);
        if (face || nx || nz) {
          const k = section(u, v);
          if (face && i)
            for (let j = 1; j < bands.length; j++) {
              quad(last + j - 1, last + j, k + j, k + j - 1);
            }
          if (i < n) border.push(k + bands.length - 1);
          last = k;
        } else if (i < n) border.push(crown(u, v));
      }
    }
    const center = crown(x + 0.44 * noise(x, z), z + 0.44 * noise(z, x));
    for (let i = 0; i < border.length; i++) patch.ix.push(border[i], center, border[(i + 1) % border.length]);
  }
  // Blocky bedding erodes into a much cooler, quieter silhouette at depth.
  function crown(x, z) {
    const ridge = sin(x * 2.32 + z * 1.03 + 0.62 * cos(2.34 * z - x)) * 0.5 + 0.5;
    const h = height(x, z);
    const rim = smooth(h, 1, 2.68);
    const c = mix(0x161632, 0x3e3049, 0.28 + 0.49 * ridge + 0.31 * noise(x, z));
    // Fan the outer rings out under the lens at the map edges. Even a
    // portrait view from the north pickup sees stone behind the chamber.
    const u = x + min(0, x + 2.5) + max(0, x - map.width - 1.5);
    const v = z + 0.89 * min(0, z + 2.5);
    return point(u, h * (0.81 + 0.17 * ridge + 0.13 * noise(x, z)), v, c, 1 - 0.49 * rim);
  }

  for (let z = -10; z < map.height + 3; z++)
    for (let x = -7; x < map.width + 7; x++) {
      if (open(x, z)) {
        floorTile(x, z);
        if (loose(x, z)) rocks.push([x, z]);
        if (map.tile(x, z) === 0x21f) stairs.push([x, z]);
      } else cliffTile(x, z);
    }

  // A block is hewn on a skewed cleavage plane. Keep the cuts aligned
  // through all the rings so the little bands wrap around the ends.
  function block(x, y, z, w, h, d, base, top, yaw = 0, lean = 0, n = 8, vein = false, hewn = false) {
    const a = cos(yaw),
      b = sin(yaw),
      phase = angle();
    const bevel = range(0.09, 0.23),
      tip = range(0.54, 0.83);
    const corners = [];
    for (let i = 0; i < n; i++) {
      const q = (tau * (i + 0.5 + range(-0.17, 0.17))) / n;
      const bend = sin(3 * q + phase) * 0.089 + cos(2 * q - phase) * 0.062;
      const shape = (v) => Math.sign(v) * abs(v) ** 0.74 * (1 + bend);
      corners.push([shape(cos(q)), shape(sin(q)), bend, range(0.66, 1.07)]);
    }
    // A pick has knocked slivers off the projecting ribs as well. Split
    // only the forward facet, keeping the foot and the cap intact.
    const front = hewn ? corners.findIndex((c, i) => c[0] >= 0 && corners[i + 1]?.[0] < 0) : -1;
    if (hewn) n += 3;
    const layers = vein
      ? [
          [-0.21, 0.92, 0.29, base],
          [0.28, 1, 0.73, base],
          [0.48, 0.94, 0.96, base],
          [0.515, 0.93, 1.04, toast],
          [0.57, 0.915, 0.93, sandstone],
          [0.6, 0.91, 0.59, base],
          [1 - bevel, tip + 0.16, 0.99, base],
          [1, tip, 1, top],
        ]
      : h < 0.14
        ? [
            [-0.34, 1, 0.58, base],
            [0.73, 0.93, 0.79, base],
            [1, tip, 1, top],
          ]
        : [
            [-0.23, 0.89, 0.38, base],
            [0.18, 1, 0.62, base],
            [1 - bevel, tip + 0.16, 1, base],
            [1, tip, 1, top],
          ];
    let start;
    for (const [t, r, k, c] of layers) {
      const first = patch.pos.length / 3;
      const ring = hewn ? corners.slice() : corners;
      if (hewn) {
        const cuts = [-0.16, 0, 0.12].map((offset) => {
          const f = 0.5 + offset + 0.38 * (t - 0.5);
          const cut = corners[front].map((v, j) => v + (corners[front + 1][j] - v) * f);
          return [...cut, offset];
        });
        ring.splice(front + 1, 0, ...cuts);
      }
      for (const [u, v, ripple, tint, chip] of ring) {
        const bite = chip !== undefined ? max(0, 1 - sq((t - 0.57) * 2.7)) : 0;
        const dx = w * (u * r + lean * t),
          dz = d * (v * r - 0.066 * t) - (chip === 0 ? 0.061 * bite : 0);
        const level = t + r * (ripple * 0.52 + 0.13 * (u * cos(phase) + v * sin(phase)));
        const facet = bite && chip >= 0 ? mix(c, chip === 0 ? umber : toast, 0.69 * bite) : c;
        lit(x + a * dx - b * dz, y + h * level, z + b * dx + a * dz, facet, k * tint);
      }
      if (start !== undefined) join(start, first, n);
      start = first;
    }
    cap(start, n, lit(x + w * lean * a, y + h * 1.027, z + w * lean * b, top, 1.08));
  }
  // Thin flakes embedded in the soil. Separate the chipped rim from the
  // broad, warm face, even for stones only a few centimetres across.
  function flake(x, y, z, w, h, d, c, yaw = 0) {
    const a = cos(yaw),
      b = sin(yaw),
      n = 6,
      k = patch.pos.length / 3;
    for (let i = 0; i < n; i++) {
      const t = ((i + range(-0.17, 0.17)) * tau) / n;
      const u = w * cos(t) * range(0.76, 1.12),
        v = d * sin(t) * range(0.81, 1.12);
      const dx = a * u - b * v,
        dz = b * u + a * v;
      lit(x + dx, y - 0.032 * h - 0.006, z + dz, c, 0.47);
      lit(x + 0.8 * dx, y + h * range(0.54, 1.01), z + 0.8 * dz, c, range(0.77, 1.04));
    }
    const tip = lit(x, y + h, z, c, 1.13);
    for (let i = 0; i < n; i++) {
      const f = k + i * 2,
        g = k + ((i + 1) % n) * 2;
      quad(f, f + 1, g + 1, g);
      patch.ix.push(f + 1, tip, g + 1);
    }
  }

  // Wedges of slate between the exposed crest and the dark roof cut.
  // Draw these in long, broken drifts rather than one pillar per metatile.
  const edges = [];
  for (let z = 0; z < map.height; z++)
    for (let x = 0; x < map.width; x++) {
      if (!open(x, z)) continue;
      for (const [a, b] of cardinal) if (!open(x + a, z + b)) edges.push([x + 0.5 * a, z + 0.5 * b, a, b]);
    }
  for (const [x, z, a, b] of edges) {
    const q = atan2(a, -b),
      side = !b,
      back = b < 0;
    const h = height(x, z);
    const nearGate = warps.some((w) => abs(x - w.x) < 1.01 && z > w.z - 0.1);
    const landing = stairs.some(([u, v]) => abs(x - u) < 0.75 && abs(z - v) < 0.59);
    const corner = [-1, 1].some((s) => open(round(x + a * 0.5 - b * s), round(z + b * 0.5 + a * s)));
    const offset = corner ? 0 : range(-0.16, 0.16);
    const u = x - b * offset,
      v = z + a * offset;
    at(u, v);
    if (!nearGate && !landing) {
      // The projecting feet and broken ribs share the bedrock colour.
      const hewn = back && ((z === 3.5 && x >= 10 && x <= 26) || (z === 12.5 && x >= 24 && x <= 28));
      const body = pick([0x81454a, 0x743f43, 0x955046, 0x624054]);
      const lid = pick([0xc37b59, 0xca8260, 0xa26459, 0xba6b51]);
      const size = corner ? 0.322 : range(0.32, 0.61);
      const rise = min(h * range(0.26, 0.76), side ? 0.97 : 1.78);
      block(
        u + a * 0.22,
        -0.028,
        v + b * 0.22,
        size,
        rise,
        range(0.265, 0.376),
        body,
        lid,
        q,
        range(-0.22, 0.22),
        7,
        rise > 0.73,
        hewn && rise > 0.73,
      );
      if (!corner && (back || side) && h > 1.45 && random() < 0.55) {
        const crown = pick([0x713949, 0x60394b, 0x784944]);
        block(
          u + a * 0.395,
          -0.08,
          v + b * 0.395,
          range(0.34, 0.57),
          h * range(0.87, 1.21),
          range(0.356, 0.486),
          body,
          crown,
          q,
          range(-0.37, 0.37),
          8,
          true,
          hewn,
        );
      }
      if (random() < 0.78) {
        const t = range(-0.32, 0.32);
        block(
          x + a * 0.05 - b * t,
          -0.025,
          z + b * 0.05 + a * t,
          range(0.14, 0.34),
          min(0.26, h * 0.45),
          range(0.115, 0.193),
          body,
          lid,
          q,
          0.14,
          7,
        );
      }
    }
    if (!nearGate && !corner && !landing && random() < 0.69) {
      const t = range(-0.16, 0.16),
        shift = range(0.49, 0.76);
      const i = x + shift * a - b * t,
        j = z + shift * b + a * t;
      if (!open(round(x + 1.5 * a), round(z + 1.5 * b))) {
        const k = height(i, j);
        block(
          i,
          0.31 * k,
          j,
          range(0.43, 0.86),
          k * range(0.69, 0.91),
          range(0.33, 0.476),
          0x33233c,
          pick([0x60354b, 0x453047, 0x52304c, 0x583643]),
          q + range(-0.19, 0.19),
          range(-0.17, 0.17),
        );
      }
    }
    const count = range(2, 5);
    for (let j = 0; j < count; j++) {
      const l = range(-0.49, 0.49),
        off = range(0.046, 0.23),
        w = range(0.035, 0.113);
      const i = x - b * l - a * off,
        k = z + a * l - b * off;
      flake(
        i,
        0,
        k,
        w,
        w * range(0.31, 0.89),
        w * range(0.5, 0.93),
        pick([0x91483a, 0xb56947, 0x866562, 0xcb8550]),
        q + range(-0.45, 0.45),
      );
    }
  }

  for (const [x, z] of rocks) {
    at(x, z);
    const h = min(height(x, z), map.tile(x, z) === 0x203 ? 1.04 : 0.74);
    const q = angle();
    block(x - 0.03, -0.01, z, 0.414, h, 0.408, 0x864544, 0xd98e5a, q, 0.23, 7, h > 0.8);
    block(x + 0.24, 0.01, z + 0.25, 0.23, 0.53 * h, 0.2, 0x724048, 0xb9694b, 0.47, 0.08, 7);
    block(x - 0.31, 0.01, z + 0.1, 0.15, 0.69 * h, 0.26, 0x915347, 0xc38057, -0.52, 0.26, 6);
    for (let j = 0; j < 9; j++) {
      const q = angle();
      flake(x + 0.43 * cos(q), 0, z + 0.43 * sin(q), range(0.05, 0.14), range(0.045, 0.094), 0.09, ochre, q);
    }
  }
  for (let z = 0; z < map.height; z++)
    for (let x = 0; x < map.width; x++) {
      if (map.solid(x, z)) continue;
      at(x, z);
      for (let i = 0; i < 9; i++) {
        const u = x + range(-0.5, 0.5),
          v = z + range(-0.5, 0.5),
          t = wear(u, v);
        const glint = sin(3 * u - 4 * v) + cos(6 * u + v);
        if (random() < 0.28 + 0.39 * t - 0.12 * glint || map.tile(x, z) === 0x21f) continue;
        const q = 0.16 * sin(u + v) + range(-0.37, 0.37);
        const w = range(0.028, 0.125) * (1.19 - 0.46 * t);
        const hue = pick(
          t > 0.49 ? [0xd8944b, 0xffc071, 0xe7a563, 0xb97a53] : [0x9e5945, 0xd18046, 0x985954, 0xd99765],
        );
        flake(u, 0, v, w, 0.009 + 0.106 * w, w * range(0.3, 0.76), hue, q);
        if (w > 0.095) flake(u - 0.13, 0, v + 0.074, 0.045, 0.011, 0.03, hue, q);
      }
    }

  // Three short sills in the cartridge ledges. Shallow beveled, split
  // treads suggest the climb without raising the field actor off its plane.
  function tread(x, z, w, d, h, c) {
    const corners = [
      [-1, -0.53],
      [-0.87, -1],
      [0.78, -1],
      [1, -0.61],
      [0.97, 0.5],
      [0.88, 0.96],
      [0.23, 1],
      [-0.62, 0.91],
      [-0.93, 0.74],
      [-1, 0.11],
    ];
    const n = corners.length,
      k = patch.pos.length / 3;
    for (const [t, r, hue] of [
      [-0.6, 1, umber],
      [0.62, 0.984, sienna],
      [1, 0.923, c],
    ]) {
      for (const [a, b] of corners)
        lit(x + w * r * a, t * h, z + d * r * b, hue, b > 0.88 ? 1.12 : 0.89 + 0.09 * a);
    }
    join(k, k + n, n);
    join(k + n, k + 2 * n, n);
    cap(k + 2 * n, n, lit(x, h * 1.04, z, c, 1.08));
  }
  for (const [x, z] of stairs) {
    at(x, z);
    for (let i = 0; i < 4; i++) {
      const v = z - 0.43 + i * 0.291;
      tread(x + range(-0.019, 0.019), v, 0.457, 0.145, 0.053 - i * 0.009, i % 2 ? 0xdf995d : 0xf4bd7e);
    }
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++)
        block(
          x + 0.574 * side,
          -0.01,
          z - 0.33 + i * 0.32,
          0.142,
          0.38 - 0.076 * i,
          0.216,
          0x714043,
          0xd89359,
          0.15 * side,
          0.11,
          7,
        );
    }
  }

  // The fracture runs through both scripted Rock Smash positions. The
  // permanent talus fans out from the two sides of the cut. Only fractured
  // flakes, low enough to walk over, remain on the two event squares.
  at(24, 4);
  for (const [x, z, w, h, d, q, lean] of [
    [23.36, 3.09, 0.68, 2.39, 0.49, -0.21, 0.29],
    [24.13, 3.04, 0.58, 3.19, 0.55, 0.04, -0.68],
    [24.89, 3.19, 0.56, 2.63, 0.38, -0.28, 0.36],
    [23.67, 3.39, 0.43, 0.84, 0.29, 0.06, -0.52],
    [24.43, 3.34, 0.58, 1.16, 0.33, -0.07, 0.4],
    [24.02, 3.51, 0.35, 0.47, 0.168, 0.06, -0.5],
    [23.22, 5.77, 0.47, 0.44, 0.32, -0.18, -0.24],
    [24.09, 5.84, 0.75, 0.55, 0.41, 0.17, 0.12],
    [24.69, 5.63, 0.39, 0.28, 0.23, 0.18, -0.31],
    [23.85, 5.48, 0.34, 0.24, 0.139, 0.1, -0.17],
  ])
    block(x, -0.022, z, w, h, d, 0x9b4540, 0xdf8547, q, lean, 7, h > 0.41);
  for (const { x, z, gfx } of map.events) {
    if (gfx !== 86) continue;
    at(x, z);
    const q = angle(),
      a = cos(q),
      b = sin(q),
      cx = x + range(-0.048, 0.048),
      cz = z + range(-0.05, 0.05);
    const cuts = [
      [
        [-35, -9],
        [-22, -29],
        [4, -35],
        [12, -22],
        [0, -7],
        [-14, -1],
      ],
      [
        [8, -34],
        [24, -30],
        [34, -15],
        [21, -5],
        [15, -23],
      ],
      [
        [-36, -6],
        [-17, 1],
        [-19, 19],
        [-33, 12],
      ],
      [
        [-13, 2],
        [0, -4],
        [11, 8],
        [3, 26],
        [-14, 20],
      ],
      [
        [3, -6],
        [14, -19],
        [19, -2],
        [12, 5],
      ],
      [
        [15, 7],
        [33, -11],
        [38, 6],
        [23, 21],
        [10, 24],
      ],
      [
        [-25, 19],
        [-8, 26],
        [4, 30],
        [-13, 36],
      ],
      [
        [9, 28],
        [24, 25],
        [17, 34],
      ],
    ];
    for (const outline of cuts) {
      const n = outline.length,
        k = patch.pos.length / 3;
      const u = outline.reduce((s, p) => s + p[0], 0) / n,
        v = outline.reduce((s, p) => s + p[1], 0) / n;
      const tilt = range(-0.04, 0.04),
        size = range(0.93, 1.02),
        h = range(0.034, 0.061);
      const hue = pick([0xb65535, 0x93312c, 0xcd8351, 0x9b4336]);
      const draw = (i, j, y, c, t) => lit(cx + 0.01 * (i * a - j * b), y, cz + 0.01 * (i * b + j * a), c, t);
      for (const r of [size, 0.8])
        for (const [i, j] of outline) {
          const high = r < size,
            y = high ? h * 0.9 + tilt * (i - u) * 0.01 : -0.007;
          draw(u + (i - u) * r, v + (j - v) * r, y, high ? hue : umber, high ? 0.9 + 0.024 * (i - u) : 0.47);
        }
      join(k, k + n, n);
      cap(k + n, n, draw(u, v, h, hue, 1.08));
    }
    for (let j = 0; j < 31; j++) {
      const a = angle(),
        r = range(0.3, 0.71),
        w = range(0.039, 0.118);
      const u = x + r * 1.12 * cos(a),
        v = z + r * 0.91 * sin(a);
      flake(
        u,
        0,
        v,
        w,
        w * (0.26 + 0.9 * smooth(abs(v - 4.5), 0.7, 1)),
        0.67 * w,
        pick([0xfda047, 0x9d4a36, 0xc76638, 0xe99647]),
        a,
      );
    }
  }

  // Keep hardware, twigs and wire out of the rock-face refinement pass.
  for (const group of patches.values()) group.rockEnd = group.ix.length;

  // Swept sections for tapering roots, lantern wire and rivets.
  function stem(nodes, c, n = 5) {
    let u = new T.Vector3(1, 0, 0);
    for (let j = 0; j < nodes.length; j++) {
      const [x, y, z, r] = nodes[j];
      const a = nodes[max(0, j - 1)],
        b = nodes[min(nodes.length - 1, j + 1)];
      const axis = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
      if (abs(axis.dot(u)) > 0.97) u.set(0, 0, 1);
      if (abs(axis.dot(u)) > 0.97) u.set(0, 1, 0);
      const v = u.clone().cross(axis).normalize();
      u = axis.clone().cross(v);
      const k = patch.pos.length / 3;
      for (let i = 0; i < n; i++) {
        const q = (tau * i) / n,
          f = r * cos(q),
          g = r * sin(q);
        point(
          x + u.x * f + v.x * g,
          y + u.y * f + v.y * g,
          z + u.z * f + v.z * g,
          c,
          0.86 + 0.21 * sin(q + 0.71),
        );
      }
      if (j) join(k - n, k, n);
      if (j === nodes.length - 1) cap(k, n, point(x, y, z, c, 1.11));
    }
  }
  const iron = 0x233443,
    copper = 0xb76336,
    brass = 0xffae42;
  // Hewn pit props, with bevels, split grain, end checks and riveted straps.
  function timber(x, y, z, u, v, r, hue, broken = false) {
    const len = hypot(u - x, v - y),
      a = (u - x) / len,
      b = (v - y) / len;
    const outline = [
      [-1, -0.74],
      [-0.74, -1],
      [0.77, -1],
      [1, -0.72],
      [1, 0.79],
      [0.81, 1],
      [0.31, 1],
      [0.26, 0.89],
      [0.2, 1],
      [-0.47, 1],
      [-0.82, 1],
      [-1, 0.79],
    ];
    const n = outline.length;
    const split = outline.map(() => (broken ? range(-1.05, 1.04) : 0));
    const grain = outline.map((_, i) => (i === 7 ? 0.29 : range(0.72, 1.14)));
    const first = patch.pos.length / 3;
    const steps = Math.ceil(len / 0.23);
    for (let j = 0; j <= steps; j++) {
      const t = j / steps;
      for (let i = 0; i < n; i++) {
        const [p, q] = outline[i];
        const across = r * (p + 0.05 * sin(t * PI * 2)),
          along = t * len + (t === 1 ? r * split[i] : 0);
        lit(
          x + along * a + across * b,
          y + along * b - across * a,
          z + q * r,
          broken && t === 1 ? toast : i === 10 ? sandstone : i === 9 ? ochre : hue,
          grain[i] * (0.76 + 0.24 * t) * (0.94 + 0.13 * sin(9 * t + 4 * p + z)),
        );
      }
    }
    for (let j = 0; j < steps; j++) join(first + n * j, first + n * (j + 1), n);
    cap(first + steps * n, n, point(u, v, z, broken ? sandstone : copper));
    const foot = point(x, y, z, umber);
    for (let i = 0; i < n; i++) patch.ix.push(first + i, first + ((i + 1) % n), foot);
    for (const t of [0.16, 0.79]) {
      const i = x + (u - x) * t,
        j = y + (v - y) * t;
      const k = patch.pos.length / 3;
      for (const [length, width, c] of [
        [-0.41, 1.02, ink],
        [-0.32, 1.09, 0x637278],
        [0.33, 1.09, iron],
        [0.4, 1.01, copper],
      ]) {
        for (const l of [0, 1, 2, 3, 4, 5, 10, 11]) {
          const [p, q] = outline[l];
          point(
            i + r * (a * length + b * p * width),
            j + r * (b * length - a * p * width),
            z + q * r * width,
            c,
          );
        }
      }
      for (let l = 0; l < 3; l++) join(k + l * 8, k + (l + 1) * 8, 8);
      stem(
        [
          [i, j, z + r, 0.034],
          [i, j, z + r + 0.036, 0.026],
        ],
        brass,
        6,
      );
    }
  }
  function lantern(x, y, z, s = 1) {
    const rings = [
      [0, 0.126, iron],
      [0.032, 0.168, copper],
      [0.064, 0.163, brass],
      [0.091, 0.119, iron],
      [0.119, 0.115, 0xff8120],
      [0.255, 0.141, 0xffff9b],
      [0.392, 0.096, 0xffb42a],
      [0.398, 0.177, iron],
      [0.43, 0.198, brass],
      [0.453, 0.19, 0x256162],
      [0.535, 0.081, 0x338885],
      [0.578, 0.068, iron],
      [0.603, 0.042, brass],
    ];
    const n = 10;
    for (const [j, [h, r, c]] of rings.entries()) {
      const k = patch.pos.length / 3;
      for (let i = 0; i < n; i++) {
        const q = (tau * (i + 0.5)) / n;
        point(x + s * r * cos(q), y + h * s, z + s * r * sin(q), c, j >= 4 && j <= 6 ? 2.44 : 1);
      }
      if (j) join(k - n, k, n);
      if (j === rings.length - 1) cap(k, n, point(x, y + 0.62 * s, z, brass));
    }
    for (let i = 0; i < 4; i++) {
      const q = PI * 0.25 + i * PI * 0.5;
      stem(
        [
          [0.124, 0.081],
          [0.149, 0.255],
          [0.109, 0.408],
        ].map(([r, h]) => [x + s * r * cos(q), y + s * h, z + s * r * sin(q), 0.0135 * s]),
        iron,
        4,
      );
    }
    stem(
      Array.from({ length: 8 }, (_, i) => {
        const a = (i / 7) * PI;
        return [x + 0.084 * s * cos(a), y + s * (0.534 + 0.157 * sin(a)), z, 0.013 * s];
      }),
      copper,
      4,
    );
  }
  function crib(l, r, z, h, broken = false) {
    at((l + r) / 2, z);
    const dz = z + 0.077;
    for (const sign of [1, -1]) {
      const x = sign > 0 ? l : r,
        u = x + sign * 0.118;
      const y = h - (broken && sign === -1 ? 0.49 : 0);
      block(x, 0.004, z, 0.26, 0.31, 0.221, 0x51414b, 0xb67353, 0.03, 0, 7);
      timber(x, 0.076, z + 0.056, u, y, 0.136, 0x934324);
      timber(u - 0.042 * sign, y - 0.81, dz, u + sign * 0.68, y - 0.011, 0.088, 0xbd652e);
      if (broken)
        timber(
          u - 0.36 * sign,
          y,
          dz,
          u + sign * 1.25,
          y - (sign === 1 ? 0.16 : 0.42),
          0.151,
          0xb75c2c,
          true,
        );
    }
    if (!broken) timber(l - 0.22, h, dz, r + 0.23, h - 0.046, 0.153, 0x934024);
  }
  crib(9.98, 12.28, 3.413, 2.21);
  crib(18.42, 20.86, 3.407, 2.04);
  crib(22.08, 26.06, 3.404, 2.35, true);
  crib(25.1, 28.16, 12.37, 2.02);
  for (const [x, z] of lamps) {
    at(x, z);
    if (x < 4 || z === 6.88 || z === 14.35) {
      const h = x < 4 ? 0.38 : 0.71;
      block(x, -0.017, z, 0.239, h, 0.216, 0x624251, 0xbb704c, 0.16, 0.099, 7);
      lantern(x, h, z, 0.87);
    } else {
      const v = z + 0.102;
      stem(
        [
          [x, 1.61, z, 0.026],
          [x, 1.61, v, 0.028],
          [x, 1.43, v, 0.02],
        ],
        iron,
      );
      lantern(x, 0.882, v, 0.84);
    }
  }

  // The southern warp marks are walkable. Light comes *out* toward the
  // player between two broken jambs. The sill straddles only the warp tile.
  for (const { x, z, to } of warps) {
    at(x, z);
    const town = to === "0.14";
    for (const s of [-1, 1]) {
      const u = x + s * 0.794;
      block(u, -0.015, z + 0.78, 0.314, 0.492, 0.426, 0x624149, 0xe68d51, 0.18 * s, -0.12 * s);
      block(u, 0.312, z + 0.79, 0.24, 0.286, 0.362, 0x995037, 0xfab16a, -0.12 * s);
      block(x + s * 1.26, -0.03, z + 0.99, 0.377, 0.46, 0.44, 0x854749, 0xb5bc5b, -0.34 * s);
      lantern(u, 0.575, z + 0.83, 0.741);
      for (let j = 0; j < 4; j++) {
        const v = z + 0.91 + j * 0.39;
        block(
          x + s * range(0.71, 0.86),
          -0.014,
          v,
          0.3,
          0.32 + j * 0.07,
          0.33,
          0x655244,
          town ? 0x9fbc46 : 0xe5883c,
          s * 0.23,
          0.1,
        );
      }
    }
    for (let j = 0; j < 5; j++) {
      const hue = [0xf9b970, 0xffd379, 0xffe599, 0xfff4b4, 0xffef9c][j];
      tread(x, z - 0.27 + j * 0.29, 0.48, 0.145, 0.024 + j * 0.006, hue);
    }
    for (const s of [-1, 1]) {
      for (let j = 0; j < 3; j++) {
        const t = j * 0.23;
        flake(x + (0.12 + t) * s, 0.001, z - 0.719 - t * 0.59, 0.146, 0.018, 0.072, sandstone, -s * 0.63);
      }
    }
  }

  // Milky calcite growing from green copper seams. Each termination has
  // its own sloping faces, a blue internal shadow and a narrow bright edge.
  function crystal(x, y, z, h, r, lean, yaw) {
    const a = cos(yaw),
      b = sin(yaw),
      phase = angle();
    const hues = [0x189698, 0x58e4db, 0x26a6a5, 0x2d9faf, 0x86e8e6, 0x2097aa];
    const rings = [
      [0, 1.07],
      [0.21, 1.03],
      [0.7, 0.96],
      [0.81, 0.91],
    ];
    const tip = point(x + h * lean * a, y + h, z + h * lean * b, 0xebffed, 1.69);
    for (let i = 0; i < 6; i++) {
      const hue = hues[i],
        k = patch.pos.length / 3;
      for (const [j, [t, w]] of rings.entries()) {
        for (let l = i; l <= i + 1; l++) {
          const q = (l * tau) / 6 + phase,
            v = t + 0.05 * t * sin(2 * q);
          const c = j === 0 ? 0x19465b : j === 3 ? mix(hue, 0xabffed, 0.54) : hue;
          point(
            x + r * w * cos(q) + h * lean * a * v,
            y + h * v,
            z + r * w * sin(q) + h * lean * b * v,
            c,
            [0.58, 0.86, 1.16, 1.42][j],
          );
        }
        if (j) quad(k + 2 * j - 2, k + 2 * j, k + 2 * j + 1, k + 2 * j - 1);
      }
      patch.ix.push(k + 6, tip, k + 7);
    }
  }
  function outcrop(x, y, z, s) {
    at(x, z);
    block(x, y - 0.023, z, s * 0.33, s * 0.25, s * 0.214, 0x283449, malachite, 0.14, 0.12, 7);
    for (const [u, v, h, w, lean, q] of [
      [0, -0.02, 0.85, 0.121, 0.14, 2.13],
      [-0.141, 0, 0.61, 0.092, 0.54, 2.81],
      [0.103, 0.028, 0.54, 0.087, 0.47, 0.37],
      [-0.05, 0.032, 0.37, 0.079, 0.19, 2.35],
      [0.201, 0.096, 0.27, 0.078, 0.33, 0.53],
    ])
      crystal(
        x + s * u,
        y,
        z + s * v * 0.58,
        h * s * range(0.85, 1.19),
        w * s,
        lean,
        q * 0.83 + 0.47 * (q > 1 ? 1 : -1),
      );
    for (let i = 0; i < 8; i++) {
      const a = angle(),
        r = range(0.21, 0.39) * s;
      flake(
        x + r * cos(a),
        y,
        z + 0.39 * r * sin(a),
        0.067 * s,
        0.11 * s,
        0.071 * s,
        pick([0x32676e, 0x219997, 0x52bbaa]),
        a,
      );
    }
  }
  for (const [i, [x, z]] of seams.entries()) {
    const s = [0.74, 0.86, 0.79, 1.05, 0.76, 0.92, 0.69, 0.72, 0.66, 0.83, 0.57, 0.81, 0.69][i];
    outcrop(x, 0.003, z, s);
  }

  // Copper caps in moist pockets of the tunnel. The rolled lip is cream,
  // with darker gills beneath it and flecks set into the top of the cap.
  function mushroom(x, y, z, s) {
    const n = 8,
      c = pick([0xf35329, 0xff8622, 0xf6422b]);
    const phase = angle();
    const rings = [
      [-0.046, 0.071, 0x865243],
      [0.164, 0.035, 0xffe19c],
      [0.231, 0.055, cream],
      [0.249, 0.132, 0xf38e3d],
      [0.27, 0.165, cream],
      [0.295, 0.164, c],
      [0.365, 0.114, c],
      [0.398, 0.043, 0xffad49],
    ];
    for (const [j, [t, r, hue]] of rings.entries()) {
      const k = patch.pos.length / 3;
      for (let i = 0; i < n; i++) {
        const q = (i * tau) / n,
          w = r * s * (1 + 0.094 * sin(q * 3 + phase));
        point(
          x + w * cos(q) + 0.12 * s * t,
          y + s * t + 0.23 * w * cos(q + phase),
          z + w * sin(q),
          hue,
          j > 3 ? 1.27 : 0.97,
        );
      }
      if (j) join(k - n, k, n);
      if (j === rings.length - 1) cap(k, n, point(x + 0.05 * s, y + 0.403 * s, z, toast));
    }
  }
  function leaf(x, y, z, q, len, rise, width, arch, c, tip) {
    const a = cos(q),
      b = sin(q);
    const p = (t, w, h, tint, l) =>
      lit(x + len * a * t - width * b * w, y + rise * t + h, z + len * b * t + width * a * w, tint, l);
    const k = p(0, 0, 0, c, 0.42);
    p(0.36, -1, 0.83 * arch, c, 0.87);
    p(0.44, 0, arch + 0.54 * width, c, 1.32);
    p(0.38, 1, 0.86 * arch, c, 0.71);
    p(0.73, -0.77, arch * 0.72, tip, 0.84);
    p(0.78, 0, arch * 0.76 + width * 0.37, tip, 1.12);
    p(0.73, 0.71, arch * 0.69, tip, 0.81);
    p(1, 0.066, 0, tip, 1.16);
    patch.ix.push(
      k,
      k + 2,
      k + 1,
      k,
      k + 3,
      k + 2,
      k + 1,
      k + 2,
      k + 4,
      k + 2,
      k + 5,
      k + 4,
      k + 2,
      k + 3,
      k + 5,
      k + 3,
      k + 6,
      k + 5,
      k + 4,
      k + 5,
      k + 7,
      k + 5,
      k + 6,
      k + 7,
    );
  }
  function tuft(x, y, z, s, n = 10) {
    const p = angle(),
      bright = sin(2.15 * x + z * 3.1) > 0;
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n,
        q = p + i * 2.4,
        r = s * range(0.75, 1.08);
      leaf(
        x,
        y,
        z,
        q,
        r * (0.97 - 0.63 * t),
        r * (0.91 * t - 0.12),
        r * (0.123 + 0.095 * t),
        r * (0.32 - 0.23 * t),
        bright ? 0x498634 : 0x137269,
        bright ? 0xd6df46 : 0x81cf62,
      );
    }
  }
  function fern(x, y, z, s) {
    const p = angle();
    for (let i = 0; i < 5; i++) {
      const q = p + i * 2.4,
        a = cos(q),
        b = sin(q),
        r = s * range(0.8, 1.13);
      const bow = (t) => [
        x + a * r * t,
        y + r * (0.08 * t + 1.75 * t * (1 - t)),
        z + b * r * t,
        r * (0.019 - 0.012 * t),
      ];
      const midrib = [0, 0.27, 0.55, 0.81, 1].map(bow);
      for (const node of midrib) node[3] = max(node[3], 0.004);
      stem(midrib, leafGreen, 4);
      for (const side of [-1, 1])
        for (let j = 1; j <= 5; j++) {
          const t = j * 0.16,
            [u, h, v] = bow(t);
          const w = r * (0.203 + 0.062 * sin(6 * t));
          leaf(
            u,
            h,
            v,
            q + side * (1.11 - 0.53 * t),
            w,
            w * (0.79 - 1.44 * t),
            w * 0.264,
            w * 0.17,
            i % 2 ? 0x22875d : moss,
            0xc9e33c,
          );
        }
    }
  }

  // Moss follows damp patches and the little cups worn into the stones,
  // leaving stretches of bare, dry cut between colonies.
  for (const [x, z, a, b] of edges) {
    if (stairs.some(([u, v]) => abs(x - u) < 0.67 && abs(z - v) < 0.62)) continue;
    const damp = sin(x * 1.83 + z * 0.75) + cos(x * 1.09 - z * 2.39) + sun(x, 0, z);
    const outside = warps.some((w) => abs(x - w.x) < 1.85 && z > w.z + 0.1);
    const side = atan2(a, -b);
    at(x, z);
    if (damp > -0.2 || outside) {
      const s = outside ? 1.11 : range(0.62, 1.06);
      const t = range(-0.28, 0.28);
      const u = x - b * t,
        v = z + a * t;
      block(
        u + a * 0.086,
        -0.036,
        v + b * 0.086,
        0.38 * s,
        0.237 * s,
        0.215 * s,
        0x19564b,
        damp > 0.91 ? moss : 0x388145,
        side,
        0.08,
        7,
      );
      for (let j = 0; j < 3; j++) {
        const offset = range(-0.36, 0.36),
          r = s * range(0.136, 0.305);
        tuft(x - b * offset - a * 0.032, 0.027, z + a * offset - b * 0.032, r, 8);
      }
      if (damp > 1.13 || outside) tuft(u + a * 0.082, 0.13 * s, v + b * 0.082, 0.34 * s);
    } else if (random() < 0.44) {
      const s = range(0.55, 0.87);
      mushroom(x - 0.048 * a, 0, z - 0.048 * b, s);
      mushroom(x - b * 0.148 - 0.072 * a, 0, z + a * 0.148 - 0.072 * b, 0.67 * s);
    }
  }
  // Curtains of roots hung over a ledge. Let them dip back into the
  // exposed face rather than suspending a sheet in front of an actor.
  function creeper(x, z, width, length) {
    at(x, z);
    const h = height(x, z);
    const top = h * 0.99;
    const arc = [];
    for (let j = 0; j <= 10; j++) {
      const t = j / 10,
        u = x + (t - 0.5) * width;
      arc.push([
        u,
        min(height(u, z) - 0.18, top - length * 0.4 * sin(t * PI) + 0.13 * cos(t * 5)),
        z - 0.27 + 0.32 * sin(PI * t),
        0.043 + 0.016 * cos(t * 5.77),
      ]);
    }
    stem(arc, 0x693938, 6);
    for (let i = 2; i < 10; i += 2) {
      const [u, y, v] = arc[i],
        n = 5 + floor(6 * random());
      const size = length * range(0.32, 0.79),
        phase = angle();
      const trail = [];
      for (let j = 0; j <= n; j++) {
        const t = j / n,
          ox = u + 0.075 * sin(5 * t + phase),
          oy = y - size * t,
          oz = v + 0.055 * sin(t * 3);
        trail.push([ox, oy, oz, 0.024 - 0.014 * t]);
        const s = j % 2 ? 1 : -1;
        const r = (0.23 - 0.105 * t) * range(0.74, 1.23);
        leaf(
          ox,
          oy,
          oz,
          s * 1.32 + 1.5,
          r,
          -r * 0.64,
          r * 0.46,
          r * 0.43,
          0x27613e,
          j % 3 ? leafGreen : 0x61be66,
        );
      }
      stem(trail, 0x45552e, 4);
      tuft(u, y, v - 0.067, 0.269);
    }
  }
  for (const [x, z, w, l] of [
    [4.74, 0.5, 2.47, 1.68],
    [7.36, 0.5, 1.49, 1.24],
    [10.87, 3.5, 1.73, 1.27],
    [14.83, 3.5, 2.05, 1.36],
    [21.17, 3.5, 1.53, 1.28],
    [26.56, 3.5, 1.31, 1.82],
    [29.67, 1.5, 1.22, 1.39],
    [24.13, 12.5, 1.78, 1.91],
    [27.75, 12.5, 1.31, 1.41],
    [19.69, 14.5, 2.42, 1.59],
  ])
    creeper(x, z, w, l);

  // Small gardens pick out each approach. Golden petals at the two Route
  // 116 mouths and pink wildflowers on the Verdanturf side.
  for (const { x, z, to } of warps) {
    at(x, z);
    for (const s of [-1, 1]) {
      const u = x + s * 1.33,
        v = z + 0.83;
      fern(u, 0.34, v, 0.526);
      for (let i = 0; i < 6; i++) {
        const t = angle(),
          dx = u + 0.36 * cos(t),
          dz = v + 0.213 * sin(t),
          y = range(0.51, 0.77);
        const hue = to === "0.14" ? pick([0xff6583, 0xffabc5]) : pick([0xffb320, cream]);
        stem(
          [
            [u, 0.261, v, 0.015],
            [dx, y, dz, 0.009],
          ],
          moss,
          4,
        );
        for (let j = 0; j < 5; j++) leaf(dx, y, dz, (j * tau) / 5, 0.098, 0.042, 0.048, 0.01, hue, cream);
        flake(dx, y + 0.012, dz, 0.046, 0.043, 0.047, 0xffc123);
      }
    }
  }
  for (const [x, z, s] of [
    [2.43, 8.71, 0.284],
    [3.42, 3.43, 0.27],
    [7.29, 2.57, 0.27],
    [12.94, 3.41, 0.317],
    [15.21, 3.49, 0.285],
    [21.4, 3.44, 0.36],
    [27.41, 8.12, 0.31],
    [32.96, 7.41, 0.233],
    [27.39, 12.38, 0.29],
    [23.55, 12.46, 0.3],
    [19.71, 14.45, 0.31],
    [17.42, 17.35, 0.32],
    [20.58, 18.66, 0.29],
  ]) {
    at(x, z);
    fern(x, 0.11, z, s);
  }

  // Across the cutaway the raised crest is seen from above. A second
  // course of broken blue shale and little hanging gardens interrupts the
  // lip, thinning to a few points of reflected light deeper into the seam.
  for (const [x, z, w] of [
    [4.6, 6, 2.41],
    [10.3, 6.15, 3.6],
    [15.7, 6.2, 3.1],
    [20.17, 6.04, 3.95],
    [25.86, 6.12, 2.04],
    [30.43, 10, 1.64],
    [23.6, 17.21, 2.56],
    [26.73, 17.17, 1.72],
    [31.04, 17.17, 1.42],
    [19.84, 21, 1.4],
  ]) {
    at(x, z);
    for (let j = 0; j < w * 3; j++) {
      const u = x + range(-w * 0.5, w * 0.5),
        v = z + range(-0.126, 0.27);
      if (open(round(u), round(v)) || stairs.some(([a, b]) => abs(u - a) < 0.83 && abs(v - b) < 1)) continue;
      const h = height(u, v);
      const r = range(0.145, 0.394);
      block(
        u,
        h * 0.62,
        v,
        r,
        0.51 * h,
        0.72 * r,
        pick([ink, 0x33334a, 0x413545]),
        pick([0x624150, 0x705258, 0x3a4f54]),
        range(-0.6, 0.6),
        0.14,
        6,
      );
      if (j % 2 === 0) tuft(u, h * 0.98, v, 0.243, 8);
      if (j % 5 === 0) mushroom(u, h * 0.96, v, 0.57);
    }
  }
  for (const [x, z, s] of [
    [8.56, 8.84, 0.86],
    [10.2, 6.38, 0.69],
    [16.25, 6.24, 0.64],
    [21.06, 6.31, 0.94],
    [26.34, 6.23, 0.49],
    [27.14, 9.33, 0.91],
    [30.64, 10.09, 0.58],
    [24.74, 17.28, 0.82],
    [22.43, 17.89, 0.71],
    [19.75, 21.27, 0.54],
  ]) {
    outcrop(x, height(x, z) * 0.87, z, s);
  }

  // Bake the light scattered in the humid air onto the relief. The field
  // pack has opaque vertices only. A view ray rises .72 tiles south per
  // metre, while a shaft goes .39 north and .84 east. Their intersection
  // gives the altitude of the illuminated mist in front of this surface.
  // This leaves the lane free of billboards, even at the lowest ceiling.
  const slope = 0.72,
    depth = slope + 0.39,
    drift = 0.84 / depth;
  function mist(x, y, z) {
    let gold = 0;
    for (const [u, v, w] of shafts) {
      const t = (v - z + slope * y) / depth;
      if (t < y - 0.54 || t > 5.84) continue;
      const a = (x - u - 0.84 * t) / w;
      if (abs(a) > 1.54) continue;
      const fade = smooth(t - y, -0.54, 0.45) * smooth(t, -0.3, 1.12) * (1 - smooth(t, 3.57, 5.84));
      gold +=
        fade *
        (0.32 * exp(-sq((a + 0.145) / 0.22)) +
          0.19 * exp(-sq((a - 0.45) / 0.115)) +
          0.113 * exp(-sq((a + 0.79) / 0.074)) +
          0.095 * exp(-sq(a / 0.85)));
    }
    return gold;
  }
  function scatter({ pos, rgb, ix, kind, rockEnd = 0 }) {
    // Refine only long edges that cross a beam. Decide per edge, so
    // adjoining triangles get the same subdivision at a chunk boundary.
    const cuts = new Map(),
      faces = [];
    function span(i, j) {
      const a = 3 * i,
        b = 3 * j;
      const x = pos[a],
        y = pos[a + 1],
        z = pos[a + 2];
      const dz = pos[b + 2] - z - slope * (pos[b + 1] - y);
      const width = abs(pos[b] - x + drift * dz);
      if (width < 0.181) return 0;
      for (const [u, v, w] of shafts) {
        const t = (v - z + slope * y - 0.5 * dz) / depth;
        if (t < min(y, pos[b + 1]) - 0.54 - abs(dz) || t > 5.84 + abs(dz)) continue;
        if (abs(0.5 * (pos[b] + x) - u - 0.84 * t) < w * 1.04 + width * 0.5) return width;
      }
      return 0;
    }
    function split(a, b, c) {
      const l = span(a, b),
        m = span(b, c),
        n = span(c, a);
      if (!(l || m || n)) {
        faces.push(a, b, c);
        return;
      }
      if (m > l && m >= n) [a, b, c] = [b, c, a];
      else if (n > l && n > m) [a, b, c] = [c, a, b];
      const key = min(a, b) * 65536 + max(a, b);
      let p = cuts.get(key);
      if (p === undefined) {
        p = pos.length / 3;
        cuts.set(key, p);
        for (let j = 0; j < 3; j++) {
          pos.push(0.5 * (pos[3 * a + j] + pos[3 * b + j]));
          rgb.push(0.5 * (rgb[3 * a + j] + rgb[3 * b + j]));
        }
      }
      split(a, p, c);
      split(p, b, c);
    }
    if (!kind) {
      for (let i = 0; i < rockEnd; i += 3) split(ix[i], ix[i + 1], ix[i + 2]);
      for (let i = rockEnd; i < ix.length; i++) faces.push(ix[i]);
    }
    for (let i = 0; i < pos.length; i += 3) {
      const g = mist(pos[i], pos[i + 1], pos[i + 2]);
      rgb[i] = min(2.48, rgb[i] + g * 1.35);
      rgb[i + 1] = min(2.48, rgb[i + 1] + g * 0.95);
      rgb[i + 2] = min(2.48, rgb[i + 2] + g * 0.44);
    }
    return kind ? ix : faces;
  }

  // Fallen spalls lie in fans on the dark shoulders of the cut. Keep a
  // full rock thickness between the back of the fan and the next chamber.
  for (const [x, z, a, b] of edges) {
    if (random() > 0.41) continue;
    const q = atan2(a, -b) + range(-0.42, 0.42);
    const ox = x + a * 1.59,
      oz = z + b * 1.59;
    let solid = true;
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) {
        if (open(round(ox) + i, round(oz) + j)) solid = false;
      }
    if (!solid) continue;
    at(ox, oz);
    const tint = pick([0x48415c, 0x564458, 0x423752, 0x403055]);
    for (let i = 0; i < 6; i++) {
      const w = range(0.22, 0.66),
        t = range(-0.6, 0.6),
        u = range(-0.27, 0.48);
      const xx = ox - b * t + a * u,
        zz = oz + a * t + b * u,
        h = height(xx, zz);
      block(
        xx,
        0.54 * h,
        zz,
        w,
        h * range(0.47, 0.68),
        w * range(0.57, 0.89),
        0x231e39,
        tint,
        q + range(-0.3, 0.3),
        range(-0.26, 0.26),
        7,
      );
    }
  }

  // Tiny terraces of orange shelf fungi climbing the shaded eastern
  // faces. Form the scalloped rim from concentric bands of living colour.
  function bracket(x, y, z, r, q) {
    const a = cos(q),
      b = sin(q),
      n = 10,
      phase = angle();
    const layers = [
      [0.12, -0.23, 0x9a492d],
      [0.96, -0.06, 0xffc673],
      [1, 0, cream],
      [0.92, 0.066, 0xe08738],
      [0.76, 0.102, 0xed5a29],
      [0.35, 0.18, 0x982e29],
    ];
    for (const [j, [w, h, c]] of layers.entries()) {
      const k = patch.pos.length / 3;
      for (let i = 0; i < n; i++) {
        const t = (i * tau) / n,
          lip = sin(4 * t + phase) * 0.064,
          u = r * w * (0.37 + 0.61 * cos(t) + lip),
          v = r * w * sin(t);
        point(x + u * a - v * b, y + r * (h + w * lip), z + u * b + v * a, c, 1 + 0.23 * cos(t));
      }
      if (j) join(k - n, k, n);
      if (j === layers.length - 1) cap(k, n, point(x, y + 0.15 * r, z, umber));
    }
  }
  for (const [x, z, q, h] of [
    [2.49, 1.64, 0, 1.18],
    [2.48, 7.59, 0, 1.36],
    [7.49, 8.43, PI, 1.82],
    [6.24, 3.49, 1.57, 0.68],
    [15.95, 3.47, 1.57, 1.19],
    [19.74, 3.46, 1.57, 0.92],
    [31.49, 5.33, PI, 1.41],
    [33.5, 8.86, PI, 1.52],
    [27.49, 8.32, 0, 1.59],
    [32.49, 13.25, PI, 1.44],
    [23.94, 12.47, 1.57, 1.23],
    [17.49, 16.41, 0, 0.94],
    [20.5, 18.98, PI, 1.42],
  ]) {
    at(x, z);
    for (let i = 0; i < 5; i++) {
      const t = sin(i * 4) * 0.154;
      bracket(x - t * sin(q), h - i * 0.155, z + t * cos(q), range(0.137, 0.218), q + 0.16 * cos(i));
    }
  }

  // Backlit flecks suspended in the same shafts as the painted falloff.
  // Use closed, tapered grains. No camera-facing quads or alpha pass.
  for (const [x, z, w] of shafts) {
    for (let j = 0; j < 94; j++) {
      const h = range(0.14, 3.52);
      const u = x + h * 0.84 + w * (pick([-0.13, -0.13, -0.13, 0.45, -0.79]) + range(-0.25, 0.25));
      const v = z - 0.39 * h + range(-0.62, 0.62);
      if (max(abs(round(u) - u), abs(round(v) - v)) < 0.34) continue;
      if (map.solid(round(u), round(v)) && height(u, v) > h + 0.25) continue;
      at(u, v);
      const r = range(0.008, 0.023),
        c = j % 3 ? 0xffcf5c : 0xfff4ad;
      const k = point(u - r, h, v, c, 1.73);
      point(u, h, v - r, c, 1.17);
      point(u + r, h, v, c, 2.05);
      point(u, h, v + r, c, 2.28);
      cap(k, 4, point(u + 0.22 * r, h + r * 1.47, v, cream, 2.33));
      const p = point(u - 0.22 * r, h - r * 1.47, v, c, 1.39);
      for (let i = 0; i < 4; i++) patch.ix.push(k + i, k + ((i + 1) % 4), p);
    }
  }

  const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  for (const group of patches.values()) {
    const { pos, rgb, ix, kind } = group;
    if (!ix.length) continue;
    const indices = scatter(group);
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    g.computeBoundingBox();
    const mesh = new T.Mesh(g, material);
    mesh.name = kind === 6 ? "Rusturf · worn ochre" : "Rusturf · hanging wall";
    mesh.userData.fieldMaterial = kind;
    mesh.castShadow = kind === 0;
    mesh.receiveShadow = true;
    root.add(mesh);
  }
}
