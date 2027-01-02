import { aside } from "../ledgeLand.mjs";
// Route 118 • the fishing banks between Mauville and the rain forest
export const name = "Route 118";

// The reporters have three mutually exclusive pairs of local IDs. The live
// prop system owns the three Sitrus plots, the Cut tree and the Hyper Potion.
export const actors = {
  4: 8,
  5: 7,
  6: 2,
  7: 1,
  8: 7,
  9: 2,
  10: 7,
  11: 2,
  13: 2,
  14: 4,
  15: 2,
  16: 8,
  17: 2,
  18: 8,
  19: 8,
  21: 3,
};

// Water, beach and banks are drawn by shoreline.mjs.
// Woods, not sea, close the view to the north.
export const shore = { kind: "beach", beyond: (x, z) => (z < 0 ? false : undefined) };

export default function route118(brush, lay) {
  const { T, root, map, random, tree, flower, sign } = brush;
  const { sin, cos, PI, min, max, abs, hypot, floor, round, sqrt, exp } = Math;
  const { lerp, clamp, smoothstep: smooth } = T.MathUtils;
  const tau = PI * 2,
    sides = [-1, 1];
  const range = (a, b) => lerp(a, b, random());
  const jitter = (d) => range(-d, d);
  const pick = (a) => a[floor(random() * a.length)];
  const paint = new Map();
  function color(c) {
    if (c.isColor) return c;
    if (!paint.has(c)) paint.set(c, new T.Color(c));
    return paint.get(c);
  }
  const mix = (a, b, t) => color(a).clone().lerp(color(b), t);
  const cream = 0xffedbb,
    ember = 0xf1633e,
    gold = 0xffb338,
    jade = 0x197872;
  const ink = 0x234859,
    umber = 0x673b32,
    cedar = 0xbb6940,
    rope = 0xf8c578;
  const foam = 0xf3fffc,
    ice = 0xacf6ee,
    lagoon = 0x2fc5c1;

  // Keep meshes local to the compiler's culling cells. Field material 1
  // receives the same shadows, foot contacts and grain as the town ground.
  const patches = new Map();
  let part;
  function at(x, z, ground = false) {
    const key = floor((x + 0.5) / 5) + 64 * floor((z + 0.5) / 5) + (ground ? 4096 : 0);
    if (!patches.has(key)) patches.set(key, { p: [], c: [], i: [], ground });
    part = patches.get(key);
  }
  const next = () => part.p.length / 3;
  function v(x, y, z, c, k = 1) {
    const { r, g, b } = color(c);
    part.c.push(r * k, g * k, b * k);
    return part.p.push(x, y, z) / 3 - 1;
  }
  const tri = (a, b, c) => part.i.push(a, b, c);
  const quad = (a, b, c, d) => part.i.push(a, b, c, a, c, d);
  function join(a, b, n) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      quad(a + i, b + i, b + j, a + j);
    }
  }
  function cap(start, n) {
    for (let i = 2; i < n; i++) tri(start, start + i, start + i - 1);
  }
  function finish() {
    const mat = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.88 });
    for (const { p, c, i, ground } of patches.values()) {
      if (!i.length) continue;
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
      g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
      g.setIndex(i);
      g.computeVertexNormals();
      const m = new T.Mesh(g, mat);
      m.userData.fieldMaterial = ground ? 1 : 0;
      m.receiveShadow = true;
      m.castShadow = !ground;
      root.add(m);
    }
    patches.clear();
  }

  // Profiles run from the foot to the crown. Lateral offsets let the
  // growth rings follow a bent trunk or the eroded flank of a stack.
  function loft(x, y, z, r, d, rows, n = 9, shape = null) {
    let prev;
    for (const [h, k, c, dx = 0, dz = 0] of rows) {
      const first = next();
      for (let i = 0; i < n; i++) {
        const a = (tau * i) / n,
          s = k * (shape ? shape(a, h) : 1);
        v(x + dx + r * s * cos(a), y + h, z + dz + d * s * sin(a), c);
      }
      if (prev !== undefined) join(prev, first, n);
      prev = first;
    }
    cap(prev, n);
  }
  function pebble(x, y, z, r, h, d, c, n = 7) {
    loft(
      x,
      y,
      z,
      r,
      d,
      [
        [0, 0.9, mix(c, ink, 0.42)],
        [0.46 * h, 1, c],
        [h, 0.54, mix(c, cream, 0.14), 0.11 * r],
      ],
      n,
    );
  }
  function pipe(points, r, c, n = 6) {
    let across, last;
    for (let j = 0; j < points.length; j++) {
      const [x, y, z, w = 1] = points[j];
      const dir = new T.Vector3()
        .fromArray(points[min(j + 1, points.length - 1)])
        .sub(new T.Vector3().fromArray(points[max(j - 1, 0)]))
        .normalize();
      across ??= new T.Vector3(abs(dir.y) > 0.9 ? 1 : 0, abs(dir.y) > 0.9 ? 0 : 1, 0);
      const side = new T.Vector3().crossVectors(across, dir).normalize();
      across.crossVectors(dir, side).normalize();
      const k = next();
      for (let i = 0; i < n; i++) {
        const a = (tau * i) / n,
          u = cos(a) * w * r,
          b = sin(a) * w * r;
        v(x + u * across.x + b * side.x, y + u * across.y + b * side.y, z + u * across.z + b * side.z, c);
      }
      if (j) join(last, k, n);
      else for (let i = 2; i < n; i++) tri(k, k + i - 1, k + i);
      last = k;
    }
    cap(last, n);
  }
  function dab(x, y, z, r, d, a, c, n = 6) {
    const k = next(),
      u = cos(a),
      w = sin(a);
    for (let i = 0; i < n; i++) {
      const b = (tau * i) / n,
        p = r * cos(b),
        q = d * sin(b);
      v(x + u * p - w * q, y, z + w * p + u * q, c);
    }
    cap(k, n);
  }
  // Smooth tile-centred control points, then sample at equal arc length
  // so the lace on an inside bend has the same scale as on the open beach.
  function line(points, step) {
    const curve = new T.CatmullRomCurve3(points.map(([x, z]) => new T.Vector3(x, 0, z)));
    curve.arcLengthDivisions = points.length * 32;
    return curve.getSpacedPoints(Math.ceil(curve.getLength() / step));
  }
  const banks = [
    [
      [22.1, -15],
      [21.42, -4],
      [21.54, 1.8],
      [21.32, 2.4],
      [19.76, 2.75],
      [19.4, 4.01],
      [19.6, 6.18],
      [19.47, 7.27],
      [17.78, 7.78],
      [17.46, 8.55],
      [17.58, 10.12],
      [17.35, 11.34],
      [15.84, 11.71],
      [15.48, 12.42],
      [15.55, 13.91],
      [15.12, 14.52],
      [12.95, 14.59],
      [12.3, 15.43],
      [10.4, 15.62],
      [8, 15.43],
      [4.45, 15.42],
      [3.51, 15.89],
      [3.27, 17.41],
      [1.9, 17.59],
      [-0.5, 17.74],
      [-14, 17.8],
    ],
    [
      [25.88, -15],
      [26.77, -4],
      [26.49, 1.94],
      [26.72, 2.52],
      [27.51, 2.9],
      [27.62, 4.31],
      [27.47, 6.68],
      [27.52, 8.9],
      [27.78, 9.38],
      [30.15, 9.67],
      [30.55, 10.35],
      [30.4, 12.57],
      [30.69, 13.33],
      [33.13, 13.63],
      [33.84, 14.42],
      [38.2, 14.41],
      [38.78, 15.41],
      [41.51, 15.54],
      [44.29, 15.42],
      [47.61, 15.51],
      [48.41, 15.91],
      [48.83, 17.27],
      [54.99, 17.51],
      [55.77, 17.99],
      [56.51, 19.35],
      [57.93, 21.1],
      [61, 22.6],
      [65, 27],
      [67, 33],
    ],
  ].map((points, i) => {
    const path = line(points, 0.113);
    return path.map(({ x, z }, j) => {
      const p = path[max(0, j - 1)],
        q = path[min(path.length - 1, j + 1)];
      const s = (i ? -1 : 1) / hypot(q.x - p.x, q.z - p.z);
      return { x, z, u: (q.z - p.z) * s, w: (p.x - q.x) * s, t: j * 0.113 + 23 * i };
    });
  });

  // Evaluate the coast in a small neighbourhood. Positive distance is
  // seaward. The same worn boundary drives the shallows, foam and wrack.
  const near = new Map();
  for (const bank of banks)
    for (let i = 0; i < bank.length; i += 2) {
      const p = bank[i],
        cx = floor(p.x / 4),
        cz = floor(p.z / 4);
      for (let j = cz - 2; j <= cz + 2; j++)
        for (let k = cx - 2; k <= cx + 2; k++) {
          const id = j * 64 + k;
          if (!near.has(id)) near.set(id, []);
          near.get(id).push(p);
        }
    }
  const scallop = (t) =>
    0.104 * sin(t * 2.13) +
    0.045 * sin(t * 5.14) +
    0.082 * abs(sin(4.81 * t + 0.4 * sin(3 * t))) +
    0.024 * cos(19 * t);
  function tide(x, z) {
    let best = Infinity,
      edge;
    for (const p of near.get(floor(z / 4) * 64 + floor(x / 4)) ?? []) {
      const d = (p.x - x) ** 2 + (p.z - z) ** 2;
      if (d < best) {
        best = d;
        edge = p;
      }
    }
    if (!edge) return -15;
    const { x: a, z: b, u, w, t } = edge;
    const d = (x - a) * u + (z - b) * w;
    return (d < 0 ? -1 : 1) * sqrt(best) - scallop(t) * exp(-best * 1.8);
  }

  // The dark pairs are solid, two tiles wide. The narrow gaps in the
  // south reef and both mainland approaches stay on the Surf plane.
  const reef = [];
  const grassy = (t) => t === 0xd || t === 0x25;
  const wood = (t) => [0x16, 0x17, 0xc6, 0xc7, 0xce].includes(t);
  const lip = (t) =>
    [0x85, 0x86, 0x87, 0x8e, 0x107, 0x201, 0x2bb, 0xfe, 0xff, 0xd5, 0xd6, 0x6e, 0x6f].includes(t);
  const cell = (x, z) => map.tile(clamp(x, 0, map.width - 1), clamp(z, 0, map.height - 1));
  for (let z = 0; z < map.height; z++)
    for (let x = 0; x < map.width; x++)
      if ([0x150, 0x152, 0x154].includes(cell(x, z))) reef.push([x + 0.5, z + 0.5]);
  function field(x, z, match) {
    const i = floor(x),
      j = floor(z);
    const a = x - i,
      b = z - j;
    return lerp(
      lerp(+match(cell(i, j)), +match(cell(i + 1, j)), a),
      lerp(+match(cell(i, j + 1)), +match(cell(i + 1, j + 1)), a),
      b,
    );
  }
  const sand = (t) =>
    (t >= 0x123 && t <= 0x125) ||
    (t >= 0x12b && t <= 0x12d) ||
    (t >= 0x145 && t <= 0x146) ||
    (t >= 0x150 && t <= 0x170) ||
    t === 0x26a ||
    t === 0xe2;
  const tracks = [
    [
      [-4, 8.53],
      [1.57, 8.53],
      [4.18, 8.21],
      [6, 8.07],
      [9, 8.41],
      [12.4, 9.42],
      [14, 10.2],
    ],
    [
      [36, 6.33],
      [37.8, 6.65],
      [40.1, 7],
      [45, 7.14],
      [50.8, 6.86],
      [53, 7.07],
    ],
    [
      [41, 14.16],
      [43.28, 12.03],
      [45.48, 10.95],
      [47.1, 10.33],
      [49.86, 10.3],
    ],
    [
      [56, 10.32],
      [58.34, 10.43],
      [61.04, 11.01],
      [64.13, 11.61],
      [67, 11.24],
    ],
    [
      [72, 10.42],
      [76.26, 10.65],
      [79.5, 10.97],
      [82, 10.83],
    ],
    [
      [58, -5],
      [58, 4.3],
      [58.34, 7.4],
      [58.13, 10.26],
    ],
  ];
  function trail(x, z) {
    let d = 10;
    for (let i = 0; i < tracks.length; i++) {
      const a = tracks[i];
      if (x < a[0][0] - 3 || x > a.at(-1)[0] + 3) continue;
      for (let j = 1; j < a.length; j++) {
        const [u, w] = a[j - 1],
          dx = a[j][0] - u,
          dz = a[j][1] - w;
        const t = clamp(((x - u) * dx + (z - w) * dz) / (dx * dx + dz * dz), 0, 1);
        const r =
          i === 5
            ? lerp(1.42, 0.89, smooth(z, 3, 7))
            : i === 0
              ? lerp(1.04, 0.62, smooth(x, 0, 5))
              : i === 1
                ? 0.36
                : 0.59;
        d = min(d, hypot(x - u - t * dx, z - w - t * dz) - r);
      }
    }
    return d + 0.091 * cos(6.73 * x + 5.94 * z) + 0.065 * sin(14 * z - 4 * x);
  }
  const stain = (x, z) =>
    0.5 +
    0.21 * sin(2.36 * x + z) * cos(2.7 * z - x) +
    0.14 * sin(4 * z + 1.57 * x + sin(3 * x - z)) +
    0.091 * sin(7.67 * x - 7.03 * z + 1.65 * sin(x * 3.7 + z * 4.6));
  function beach(x, z, d) {
    if (x > 50 || (x > 33 && z < 5.5)) return 0;
    const s = field(x, z, sand) + 0.11 * sin(8 * x + 4 * z) + 0.05 * cos(x * 15 - 6 * z);
    return max(smooth(s, 0.16, 0.8), smooth(d, -0.88, -0.24));
  }
  function groundColor(x, z) {
    const d = tide(x, z),
      mottling = stain(x, z);
    const depth = d + 0.21 * sin(2 * x + z) + 0.09 * sin(x - 5 * z);
    if (d > -0.14) {
      let wave = mix(0xa2ebd2, lagoon, smooth(depth, -0.02, 1.21));
      wave
        .lerp(color(0x1d9eca), smooth(depth, 0.72, 2.84))
        .lerp(color(0x245fac), smooth(depth, 1.97, 5.56) * 0.86);
      let shoal = 5;
      for (const [a, b] of reef) {
        if (abs(x - a) > 2.5 || abs(z - b) > 2.5) continue;
        shoal = min(shoal, (x - a) ** 2 + (z - b) ** 2);
      }
      wave
        .lerp(color(0x3dc5b3), 0.58 * (1 - smooth(shoal, 0.43, 3.54)))
        .lerp(color(0x164b69), 0.94 * (1 - smooth(shoal, 0.44, 1.48)));
      const glint = sin(5 * z + 2 * x + sin(z * 2.27 - x)) + 0.52 * sin(z * 11 - x * 2.1);
      return wave
        .lerp(color(0xf1c583), 1 - smooth(d, -0.14, 0.024))
        .multiplyScalar(0.895 + 0.17 * mottling + 0.05 * glint + 0.057 * cos(7 * x + 12 * z));
    }
    const high = field(x, z, grassy),
      leaf = field(x, z, wood);
    const lane = 1 - smooth(trail(x, z), -0.16, 0.18);
    const sandy = beach(x, z, d);
    const tone = mix(0x73ad4e, 0xb0d850, mottling)
      .lerp(color(0x508735), 0.85 * high)
      .lerp(color(0xedb875), lane * (1 - high))
      .lerp(color(0x356e4c), leaf * 0.94);
    const dune = mix(0xeeba77, 0xffe2a0, mottling).lerp(color(0xcf9258), smooth(d, -0.62, -0.13));
    const shade = field(x, z, (t) => lip(t) || t === 0xe2 || t === 0xe0 || t === 0x3b1);
    return tone.lerp(dune, sandy).multiplyScalar((0.95 + 0.09 * stain(x * 3, z * 3)) * (1 - 0.34 * shade));
  }
  function ground() {
    // Exact y=0 through all of the playable surf, with no submerged grass.
    // Use coarser falloff beyond the map. Drop under the adjoining packs.
    for (let z = -15; z < 30; z += 5)
      for (let x = -15; x < 95; x += 5) {
        const outside = x < 0 || x >= map.width || z < 0 || z >= map.height;
        const n = outside ? 10 : 35;
        at(x, z, true);
        for (let j = 0; j <= n; j++)
          for (let i = 0; i <= n; i++) {
            const a = x - 0.5 + (5 * i) / n,
              b = z - 0.5 + (5 * j) / n;
            const y = -0.043 * clamp(max(-a - 0.5, a - 79.5, -b - 0.5, b - 19.5) * 2, 0, 1);
            const k = v(a, y, b, groundColor(a, b));
            if (i && j) quad(k - n - 2, k - 1, k, k - n - 1);
          }
      }
  }

  // A folded midrib with drooping, split margins. Each successive pair
  // of leaflets fans further from the stem before turning down at the tip.
  function frond(x, y, z, a, l, rise, fall, width, c, cut) {
    const u = cos(a),
      w = sin(a),
      curl = jitter(0.13) * l;
    const dark = mix(0x113e40, c, 0.29),
      sun = mix(c, 0xc6e254, 0.59);
    const bands = cut ? 8 : 3;
    function point(s, b, r, tint) {
      const d = l * s,
        e = curl * s * s + b;
      return v(x + u * d - w * e, y + s * (rise - fall * s) - r, z + w * d + u * e, tint);
    }
    let base = point(0, 0, 0, dark);
    for (let i = 1; i <= bands; i++) {
      const t = i / bands,
        q = (i - 1) / bands;
      const tone = mix(dark, c, smooth(t, 0, 0.51)).lerp(sun, 0.69 * t * t);
      const end = point(t, 0, 0, mix(tone, sun, 0.36));
      for (const side of sides) {
        const shade = side < 0 ? tone : mix(tone, 0x174a39, 0.235);
        function edge(s, f) {
          const k = width * sin(PI * s) ** 0.68 * f;
          const shift = cut ? 0.091 * sin(PI * s) : 0;
          return point(s + shift, k * side, k * (cut ? 0.52 : 0.39), shade);
        }
        const start = i === 1 ? base : edge(q, cut ? 0.62 : 1);
        const tip = i === bands ? end : edge(t, cut ? range(0.86, 1.12) : 1);
        if (side > 0) {
          if (start !== base) tri(base, start, tip);
          if (tip !== end) tri(base, tip, end);
        } else {
          if (start !== base) tri(base, tip, start);
          if (tip !== end) tri(base, end, tip);
        }
      }
      base = end;
    }
  }
  function rosette(x, y, z, s, n = 8) {
    const a = tau * random();
    for (let i = 0; i < n; i++) {
      const l = s * range(0.76, 1.17),
        up = i % 3 === 0;
      frond(
        x,
        y,
        z,
        a + i * 2.4,
        up ? l * 0.55 : l,
        l * (up ? 2.52 : 1.97),
        l * 1.47,
        l * 0.21,
        pick([0x287458, 0x389643, 0x7fb334, 0x529342]),
      );
    }
  }
  function blossom(x, y, z, r, c) {
    const angle = tau * random();
    const center = v(x, y, z, mix(c, 0xaf3c1e, 0.52));
    for (let i = 0; i < 5; i++) {
      const a = angle + (i * tau) / 5;
      const petal = (b, l, h, t) =>
        v(x + cos(b) * l * r, y + h * r - 0.45 * sin(b) * l * r, z + sin(b) * l * r, t);
      const p = petal(a - 0.53, 0.69, 0.34, c);
      petal(a - 0.22, 1, 0.53, c);
      petal(a + 0.29, 0.98, 0.44, mix(c, cream, 0.35));
      petal(a + 0.58, 0.68, 0.22, c);
      tri(center, p + 1, p);
      tri(center, p + 2, p + 1);
      tri(center, p + 3, p + 2);
    }
    pebble(x, y, z + 0.09 * r, r * 0.23, r * 0.59, r * 0.23, gold, 5);
  }
  function palm(x, z, h, dx, dz) {
    at(x, z);
    const r = 0.071 + 0.031 * h,
      rings = [];
    const lean = (t) => t * (1.72 - 0.72 * t);
    for (let j = 0, n = Math.ceil(h * 4); j < n; j++) {
      const t = j / n,
        s = (j + 0.8) / n,
        d = 1.17 - 0.43 * t + (j === 0 ? 0.51 : 0);
      rings.push([h * t, d, mix(umber, cedar, t * 0.65), dx * lean(t), dz * lean(t)]);
      rings.push([h * s, d + 0.048, mix(0xb7774b, 0xe6b46f, t), dx * lean(s), dz * lean(s)]);
    }
    rings.push([h, 0.94, 0x8fa33b, dx, dz]);
    loft(x, 0, z, r, r, rings, 9, (a) => 1 + 0.049 * sin(4 * a));
    const X = x + dx,
      Z = z + dz,
      start = tau * random(),
      size = h * 0.36 + 0.29;
    for (let j = 0; j < 14; j++) {
      const s = j / 14,
        l = size * range(0.93, 1.21) * (1 - s * 0.42),
        a = start + j * 2.4;
      frond(
        X,
        h - 0.15 + s * 0.2,
        Z,
        a,
        l,
        l * range(1.01, 1.34) + s * 0.26,
        l * (1.74 - 1.41 * s),
        l * range(0.177, 0.236),
        mix(0x147358, 0x99c92f, s),
        true,
      );
    }
    for (let i = 0; i < 5; i++) {
      const a = start + (i * tau) / 5,
        d = r * 1.13;
      pebble(
        X + d * cos(a),
        h - d * 2.44 + jitter(0.036),
        Z + d * sin(a),
        d * 0.81,
        d * 1.85,
        d * 0.8,
        i % 2 ? 0xd59438 : 0x969e31,
        8,
      );
    }
    rosette(x, 0, z, 0.47);
    for (let j = 0; j < 4; j++) {
      const a = tau * random();
      blossom(x + 0.28 * cos(a), 0.23, z + 0.28 * sin(a), 0.104, j % 2 ? ember : gold);
    }
  }

  // Ledges are jumping lips. Keep these low enough to see the Cut gap,
  // the east trainer lane and the three Steven trigger cells above the sand.
  function lipRun(points) {
    const trace = line(points, 0.19);
    let prev;
    for (let j = 0; j < trace.length; j++) {
      const { x, z } = trace[j],
        p = trace[max(j - 1, 0)],
        q = trace[min(j + 1, trace.length - 1)];
      const l = hypot(q.x - p.x, q.z - p.z),
        u = (p.z - q.z) / l,
        w = (q.x - p.x) / l;
      const h =
        (0.27 + 0.04 * cos(j * 0.82) + jitter(0.014)) * (j === 0 || j === trace.length - 1 ? 0.32 : 1);
      const r = 0.032 * sin(j * 1.26) + jitter(0.026);
      const row = [
        [-0.34, 0.002, 0x759739],
        [-0.17, h * 0.82, 0x87ba40],
        [0.008, h, 0xb9ce54],
        [0.052, h * 0.82, 0x675338],
        [0.094, h * 0.7, 0xaf6444],
        [0.124, h * 0.47, 0xd89052],
        [0.145, h * 0.28, 0x944939],
        [0.21, h * 0.14, 0x854537],
        [0.285, -0.004, 0x714435],
      ];
      const points = row.map(([d, y, c]) => [x + u * (d + r), y, z + w * (d + r), c, range(0.83, 1.12)]);
      if (prev) {
        at(x, z);
        const a = next();
        for (const sample of prev) v(...sample);
        for (const sample of points) v(...sample);
        for (let i = a; i < a + row.length - 1; i++) quad(i, i + 1, i + 1 + row.length, i + row.length);
        if (random() < 0.47) {
          const s = range(0.055, 0.147);
          pebble(
            x + u * 0.218,
            0.002,
            z + w * 0.218,
            s,
            s * 0.65,
            s * 0.8,
            pick([0xcc874e, 0x9e6243, 0xe6a75f]),
          );
        }
        if (random() < 0.27) rosette(x - u * 0.18, h * 0.68, z - w * 0.18, range(0.104, 0.224), 5);
      }
      prev = points;
    }
  }
  // Warm wind-cut sandstone. Paired shelves with a thin recessed band
  // separate the ochre cap from the cooler iron-rich foot of each crag.
  const shelves = [];
  function stack(x, z, r, d, h, moss = false) {
    at(x, z);
    const a = tau * random(),
      lean = jitter(0.14) * r;
    const face = pick([0xca7d52, 0xb97155, 0xc67754, 0xae6551]);
    const rim = mix(face, 0xffdb8b, 0.46);
    const top = moss ? 0x95be46 : 0xe9a967;
    const cut = (t) => 1 + 0.053 * sin(3 * t + a) + 0.046 * sin(5 * t - a) + 0.049 * cos(8 * t + a);
    const start = next();
    loft(
      x,
      0,
      z,
      r,
      d,
      [
        [-0.041, 0.96, 0x603b41],
        [h * 0.126, 1.03, 0x79423d],
        [h * 0.31, 0.917, face, lean * 0.36],
        [h * 0.353, 0.874, 0x814636, lean * 0.44],
        [h * 0.385, 0.93, 0x98503f, lean * 0.44],
        [h * 0.56, 0.87, face, lean * 0.51],
        [h * 0.69, 0.79, rim, lean * 0.63],
        [h * 0.718, 0.783, 0x974f43, lean * 0.65],
        [h * 0.755, 0.82, face, lean * 0.68],
        [h * 0.868, 0.74, rim, lean * 0.88],
        [h * 0.922, 0.628, moss ? 0x637e37 : rim, lean],
        [h * 0.974, 0.58, top, lean],
        [h, 0.41, mix(top, cream, 0.19), lean],
      ],
      16,
      (t, y) => cut(t + 0.153 * y),
    );
    // Deflect strata together, so the iron seams follow the bedding and
    // the cap slopes away from the lip. Retain the face for hanging vines.
    const rows = [];
    for (let j = 0; j < 13; j++) {
      const row = [];
      for (let i = 0; i < 16; i++) {
        const k = 3 * (start + 16 * j + i),
          t = (tau * i) / 16;
        const lift = 0.053 * sin(2 * t + a) + 0.019 * cos(5 * t + 2 * a);
        part.p[k + 1] += h * lift * min(1, j * 0.42) * (j > 10 ? 0.32 : 1);
        const f = 0.89 + 0.082 * sin(3 * t + a) + 0.077 * sin(7 * t + 0.21 * j);
        for (let q = 0; q < 3; q++) part.c[k + q] *= f;
        row.push(part.p.slice(k, k + 3));
      }
      rows.push(row);
    }
    shelves.push({ x, z, r, d, h, moss, rows });
    for (let i = 0; i < 10; i++) {
      const t = a + i * 2.4,
        s = range(0.082, 0.236) * min(d, r),
        b = 0.91 * cut(t);
      const height = min(0.29, s * range(0.62, 1.52));
      const X = x + cos(t) * r * b,
        Z = z + sin(t) * d * b;
      if (!map.signs.some((p) => abs(X - p.x) < 0.49 && abs(Z - p.z) < 0.44))
        pebble(X, 0, Z, s, height, s * 0.83, face);
    }
    if (moss)
      for (let i = 0; i < 7; i++) {
        const t = a + 2.4 * i;
        rosette(x + lean + 0.466 * r * cos(t), h * 0.967, z + 0.465 * d * sin(t), range(0.14, 0.33), 6);
      }
  }
  function crags() {
    // The long northern walls fold inwards in steps around the three-tile
    // Route 119 trail. End the projecting spurs on the last blocked cells.
    const walls = [
      [9.5, 1.01, 4.04, 4.31, 3.54],
      [42.04, 1.69, 3.74, 3.31, 3.21],
      [50.01, 0.12, 5.95, 2.54, 3.71],
      [65.04, 0.44, 4.6, 3.82, 3.2],
      [73.51, 0.7, 6.22, 3.7, 3.91],
      [69.71, 2.27, 3.11, 3.29, 3.29],
      [73.41, 4.53, 3.16, 2.17, 2.96],
    ];
    for (const args of walls) stack(...args, true);
    for (const [x, z, r, d, h] of [
      [6.91, 3.37, 1.39, 2.83, 2.79],
      [8.52, 3.62, 1.54, 1.93, 3.11],
      [11.26, 3.63, 1.99, 2.23, 2.97],
      [12.73, 2.08, 1.034, 3.36, 2.48],
      [7.07, 5.63, 1.48, 0.89, 1.84],
      [11.21, 5.53, 1.73, 0.97, 1.98],
      [40.13, 3.33, 1.55, 2.48, 2.68],
      [43.55, 3.62, 1.95, 2.07, 3.04],
      [44.72, 3.62, 1.01, 2.38, 2.43],
      [40.15, 5.67, 1.48, 0.83, 1.74],
      [43.98, 5.54, 1.49, 0.94, 2.04],
      [46.48, 1.73, 1.87, 1.52, 2.56],
      [49.03, 1.69, 1.68, 0.962, 2.09],
      [51.74, 1.38, 1.61, 1.34, 2.6],
      [54.39, 1.22, 1.28, 1.54, 2.37],
      [62.23, 2.54, 1.72, 2.03, 2.68],
      [64.66, 2.47, 1.59, 2.18, 2.29],
      [67.64, 3.11, 2.01, 2.49, 2.72],
      [69.12, 4.72, 1.58, 1.84, 2.22],
      [71.29, 5.78, 0.92, 1.64, 1.98],
      [73.3, 6.18, 1.64, 1.39, 2.13],
      [75.42, 5.28, 1.12, 1.76, 2.28],
      [77.02, 3.31, 1.33, 2.19, 2.3],
      [79.04, 2.59, 1.37, 1.97, 2.15],
      [18.13, 6.09, 1.46, 1.39, 1.98],
      [29.28, 3.86, 1.3, 1.27, 1.94],
      [47.06, 12.79, 1.52, 1.081, 1.73],
    ])
      stack(x, z, r, d, h, random() < 0.45);
    // Further faces behind the playable crest, stopping at the north link.
    for (let x = 5; x < 39; x += 3.99) stack(x, -4.74, range(2.57, 3.45), 4.01, range(3, 5.3), true);
    for (const { x, z } of map.warps) arch(x, z, true);
    for (const { x, z } of map.signs) {
      const t = cell(x, z);
      if (t === 0x1a0) arch(x, z, false);
      if (t === 3) {
        sign(x, z);
        at(x, z);
        for (const s of sides) {
          rosette(x + s * 0.29, 0, z + 0.04, 0.283);
          blossom(x + s * 0.3, 0.176, z + 0.12, 0.096, s < 0 ? gold : cream);
        }
      }
    }
  }

  // Terra Cave only opens in particular weather. Frame the warp with an
  // overhang and a deep cleft, leaving the center and south approach clear.
  // Secret Power spots have a much smaller fractured, inset red stone.
  function arch(x, z, terra) {
    at(x, z);
    const r = terra ? 0.596 : 0.326,
      h = terra ? 1.93 : 0.956,
      front = terra ? 0.069 : 0.184;
    const back = terra ? -0.375 : 0.072;
    const segments = 14;
    const profile = (t, s) => [x + sin(t) * r * s, h * (max(0, cos(t)) * 0.39 + 0.61) * s];
    const inside = v(x, 0.42 * h, z + back - 0.052, terra ? 0x251f30 : 0x522b30);
    const bottom = v(x, 0, z + back, 0x633736);
    let last;
    for (let j = 0; j <= segments; j++) {
      const t = PI * (j / segments - 0.5);
      const [a, y] = profile(t, 1);
      const p = v(a, y, z + back, terra ? 0x342036 : 0x603032);
      v(a, y, z + front, 0x764036);
      if (j) {
        tri(inside, p, last);
        quad(p, p + 1, last + 1, last);
      }
      if (j === 0 || j === segments) {
        const q = v(a, 0, z + back, 0x532f33);
        v(a, 0, z + front, 0x884639);
        quad(p, p + 1, q + 1, q);
        tri(inside, p, q);
        tri(inside, q, bottom);
      }
      last = p;
    }
    for (const s of sides) {
      const scale = terra ? 0.46 : 0.29;
      loft(
        x + s * (r + scale * 0.76),
        0,
        z - 0.065,
        scale,
        0.48,
        [
          [-0.02, 1.02, 0x6b3735],
          [0.17 * h, 1.13, 0x9d503b],
          [0.34 * h, 0.92, 0xe39353],
          [0.41 * h, 0.86, 0x843d35],
          [0.59 * h, 1.03, 0xc36c42],
          [0.83 * h, 0.83, 0xe89f57],
          [0.98 * h, 0.59, 0xf0bb71, -s * 0.064],
        ],
        9,
      );
      rosette(x + s * (r + 0.28), 0.006, z + 0.27, terra ? 0.32 : 0.18);
    }
    for (let i = -3; i <= 3; i++) {
      const t = i * 0.41,
        [a, y] = profile(t, 1.08);
      const w = i === 0 ? 1.16 : 1;
      const c = i === 0 ? 0xf9bb64 : pick([0xc86d41, 0xe2844e, 0xcd7646]);
      loft(
        a,
        y - 0.093 * h,
        z - 0.057,
        0.42 * r * w,
        terra ? 0.489 : 0.338,
        [
          [0, 0.77, 0x894331],
          [0.081 * h, 1, c],
          [0.173 * h, 0.88, mix(c, cream, 0.26)],
          [0.224 * h, 0.63, 0xf2bc6d],
        ],
        8,
      );
    }
    if (terra) {
      for (let i = 0; i < 8; i++) {
        const p = x + jitter(0.81);
        rosette(p, h * 1.24 - 0.23 * abs(p - x), z - 0.018, range(0.13, 0.25), 6);
      }
      for (let i = 0; i < 18; i++)
        dab(
          x + jitter(0.52),
          0.008,
          z + range(-0.25, 0.59),
          range(0.024, 0.121),
          0.039,
          jitter(0.7),
          pick([0x925039, 0xc68151, 0xeab965]),
        );
    } else {
      // The starburst cracks distinguish the interactable seam from loose scree.
      for (let i = 0; i < 6; i++) {
        const a = (i * tau) / 6;
        pipe(
          [
            [x, 0.426, z + 0.096],
            [x + 0.146 * cos(a + 0.28), 0.426 + 0.187 * sin(a + 0.28), z + 0.129],
            [x + 0.312 * cos(a), 0.426 + 0.35 * sin(a), z + 0.157, 0.27],
          ],
          0.025,
          0xd07841,
          5,
        );
      }
    }
  }
  function twins() {
    tree(46.56, 3.49, 0.865);
    for (const s of sides) {
      const x = 46.5 + s * 0.5;
      at(x, 5);
      loft(
        x,
        0,
        4.82,
        0.423,
        0.472,
        [
          [0, 1.27, 0x5b342d],
          [0.42, 1, 0x80432f],
          [0.95, 0.93, 0xa96936],
          [1.41, 0.71, 0x78412e, -s * 0.174, -0.19],
          [2.056, 0.58, 0x694231, -s * 0.42, -0.67],
        ],
        12,
        (a) => 1 + 0.095 * cos(6 * a),
      );
      for (let j = -1; j < 2; j++)
        pipe(
          [
            [x, 0.72, 4.97],
            [x + j * 0.25, 0.218, 5.123],
            [x + j * 0.45, 0.013, 5.43, 0.23],
          ],
          0.134,
          0xae6737,
        );
      // Paired trunk hollows on the two independently addressable trees.
      for (let i = 0; i < 2; i++) {
        const r = i ? 0.199 : 0.253;
        const c = v(x, 0.8, 5.352 + i * 0.017, i ? 0x392227 : 0xd69048);
        for (let j = 0; j < 14; j++) {
          const a = (tau * j) / 14;
          v(x + cos(a) * r, 0.76 + sin(a) * r * 1.33, 5.381 + i * 0.016, i ? 0x603328 : 0xab6136);
        }
        for (let j = 0; j < 14; j++) tri(c, c + j + 1, c + ((j + 1) % 14) + 1);
      }
      for (let i = 0; i < 5; i++)
        rosette(x + jitter(0.34), 1.37 + jitter(0.11), 5 + jitter(0.14), range(0.34, 0.52));
      rosette(x + s * 0.234, 0.01, 5.33, 0.311);
    }
  }
  function bankside() {
    for (const p of [
      [
        [5, -0.52],
        [5.04, 1.46],
        [5, 4.34],
      ],
      [
        [5, 8.74],
        [5.05, 10.27],
        [4.99, 13.76],
        [4.61, 14.1],
        [4.04, 14.1],
      ],
      [
        [9, 10.73],
        [9.04, 12.26],
        [8.87, 13.94],
        [7.85, 14.96],
        [6.15, 15.03],
        [4.13, 15.06],
      ],
      [
        [20, -0.5],
        [19.99, 1.66],
        [19.15, 2.51],
        [18.88, 3.88],
        [16.31, 4.11],
        [14.2, 6.17],
      ],
      [
        [29, -0.5],
        [29, 1.83],
        [30.94, 2.13],
        [31, 4.59],
        [32.03, 5.36],
        [32.22, 6.92],
        [34.85, 7.14],
        [35.04, 9.54],
        [36.09, 10.69],
        [37.49, 11.94],
        [39.13, 12.064],
        [42.29, 12.01],
      ],
      [
        [39 - 0.32, 8],
        [43, 8.02],
        [47, 8.01],
        [51.71, 7.981],
        [55.31, 8.01],
      ],
      [
        [59.67, 8],
        [63.03, 8.01],
        [67.86, 8],
        [72, 8.018],
        [76.29, 8],
      ],
      [
        [49, 12.69],
        [49, 16.7],
        [50.22, 17.06],
        [55.79, 17.07],
        [57.1, 18.34],
        [57.24, 20.33],
      ],
    ])
      aside([patches], () => lipRun(p));
    for (let z = 0; z < map.height; z++)
      for (let x = 0; x < map.width; x++) {
        if (![0xe2, 0xe0, 0x3b1].includes(cell(x, z))) continue;
        at(x, z);
        const a = tau * random();
        const h = range(0.46, 0.68);
        loft(
          x,
          0,
          z,
          0.437,
          0.374,
          [
            [-0.02, 1, 0x864539],
            [h * 0.26, 1.11, 0xb76242],
            [h * 0.72, 0.92, 0xcf885a, 0.042],
            [h, 0.54, 0xf6c384, 0.131],
          ],
          9,
          (t) => 1 + 0.14 * cos(3 * t + a),
        );
        for (let j = 0; j < 4; j++) {
          const t = a + j * 2.36;
          pebble(x + 0.358 * cos(t), 0, z + 0.29 * sin(t), 0.127, 0.157, 0.115, 0xd59161);
        }
      }
  }
  function groves() {
    for (const p of [
      [0.62, 2.36, 0.94],
      [2.75, 1.28, 1],
      [3.68, 3.12, 0.54],
      [0.84, 4.15, 0.56],
      [14.84, 0.57, 0.89],
      [17.19, 1.35, 0.88],
      [14.71, 3.24, 0.65],
      [31.46, 0.45, 0.81],
      [33.89, 1.68, 0.88],
      [36.42, 0.77, 1.02],
      [38, 2.54, 0.736],
      [35.65, 3.03, 0.62],
      [49.2, 3.4, 0.54],
      [51.67, 3.051, 0.577],
      [53.86, 2.97, 0.51],
      [55.79, 1.06, 0.365],
      [60.33, 1.57, 0.369],
      [78.87, 7.64, 0.543],
      [1.51, 12.775, 0.369],
      [3.42, 12.71, 0.334],
      [7.68, 14, 0.379],
      [50.95, 14.06, 0.443],
      [52.81, 14.87, 0.48],
      [55.1, 15.71, 0.471],
    ])
      tree(...p);
    for (let j = 0; j < 3; j++)
      for (let x = 58; x < 80; x += 2.48)
        tree(max(59.25, x + jitter(0.38)), 16.31 + j * 2.68 + jitter(0.24), 0.47 + 0.204 * j + jitter(0.046));
    for (let x = 0.5; x < 39; x += 2.48) {
      if ((x > 5 && x < 14) || (x > 19 && x < 30)) continue;
      tree(x, -1.69 + jitter(0.48), range(0.86, 1.3));
    }
    for (const p of [
      [1.45, 5.06, 2.81, -0.51, 0.16],
      [4.16, 3.92, 3.48, 0.56, -0.06],
      [14.04, 4.96, 2.57, -0.33, 0.07],
      [15.59, 3.51, 3.21, 0.59, 0.19],
      [18.34, 2.35, 3.38, 0.39, -0.22],
      [19.28, 0.75, 2.41, 0.5, -0.14],
      [30.16, 1.03, 3.47, -0.91, -0.18],
      [32.5, 3.69, 3.18, -0.54, 0.16],
      [33.17, 5.62, 2.62, -0.62, -0.32],
      [38.17, 4.06, 2.85, 0.52, -0.21],
      [36.33, 8.86, 1.98, -0.29, 0.31],
      [50.11, 13.63, 2.07, 0.45, 0.25],
      [51.02, 15.94, 2.83, -0.73, 0.19],
      [53.39, 16.4, 2.69, -0.28, 0.12],
      [57.4, 16.18, 2.52, 0.56, 0.35],
      [59.14, 19.24, 3.45, -0.63, 0.08],
      [62.46, 16.56, 2.76, -0.56, 0.22],
      [73.25, 16.69, 2.53, 0.8, 0.11],
      [76.81, 14.75, 1.97, 0.37, 0.19],
      [55.93, 3.12, 2.79, -0.19, -0.07],
      [60.01, 3.47, 2.45, 0.46, 0.25],
      [78.27, 7.18, 2.23, 0.56, -0.16],
    ])
      palm(...p);
    for (let z = 0; z < map.height; z++)
      for (let x = 0; x < map.width; x++) {
        if (!wood(cell(x, z))) continue;
        const fringe =
          !wood(cell(x, z + 1)) || !wood(cell(x, z - 1)) || !wood(cell(x + 1, z)) || !wood(cell(x - 1, z));
        if (!fringe && random() < 0.52) continue;
        at(x, z);
        for (let i = 0; i < (fringe ? 4 : 2); i++) {
          const a = x + jitter(0.33),
            b = z + jitter(0.31);
          const r = range(0.29, 0.523) * (x === 37 && z === 9 ? 0.74 : 1);
          rosette(a, 0, b, r, 7);
          if (random() < 0.38)
            blossom(a, 0.56 * r, b + 0.11, range(0.084, 0.139), pick([ember, cream, gold, 0xff8467]));
        }
      }
    twins();
  }

  // Rounded planks with bevels on both faces, also used as weatherboards
  // on the back of the yellow, doorless Mauville waterfront workshop.
  function timber(x, y, z, w, h, d, c, b = 0.03) {
    const r = min(w * 0.26, d * 0.26, b),
      a = w * 0.5 - r,
      l = d * 0.5 - r;
    const e = min(h * 0.3, r * 0.74);
    let base;
    for (const [dy, s, f] of [
      [-h * 0.5, r * 0.4, 0.53],
      [h * 0.5 - e, r, 0.82],
      [h * 0.5, r * 0.61, 1],
    ]) {
      const k = next();
      for (let j = 0; j < 4; j++)
        for (let t = 0; t < 2; t++) {
          const angle = (PI * (j + t)) / 2;
          v(
            x + (j === 1 || j === 2 ? -a : a) + s * cos(angle),
            y + dy,
            z + (j > 1 ? -l : l) + s * sin(angle),
            c,
            f,
          );
        }
      if (base !== undefined) join(base, k, 8);
      base = k;
    }
    cap(base, 8);
  }
  function loop(x, y, z, r, w, c, vertical = false) {
    const n = 24,
      k = next();
    for (let i = 0; i < n; i++) {
      const a = (tau * i) / n;
      for (let j = 0; j < 7; j++) {
        const b = (tau * j) / 7,
          R = r + w * cos(b),
          p = R * sin(a),
          q = w * sin(b);
        v(
          x + R * cos(a),
          y + (vertical ? p : q),
          z + (vertical ? -q : p),
          Array.isArray(c) ? c[floor(i / 2) % c.length] : c,
        );
      }
    }
    for (let i = 0; i < n; i++) join(k + ((i + 1) % n) * 7, k + i * 7, 7);
  }
  function post(x, z, h) {
    loft(
      x,
      0,
      z,
      0.081,
      0.081,
      [
        [-0.036, 1.27, ink],
        [0.098, 1.13, umber],
        [0.117, 1.12, cedar],
        [h - 0.145, 1, 0xd6945a],
        [h - 0.14, 1.09, jade],
        [h - 0.091, 1.08, jade],
        [h - 0.086, 1.07, cream],
        [h - 0.045, 1.08, cream],
        [h - 0.041, 1.08, jade],
        [h, 1.02, jade],
        [h + 0.014, 0.88, 0x55ad99],
      ],
      10,
    );
    for (let j = 0; j < 3; j++) loop(x, h - 0.169 - j * 0.031, z, 0.084, 0.018, rope);
    dab(x, h + 0.019, z, 0.029, 0.029, 0, 0x785239, 8);
  }
  // All three timber aprons lie flush on dry cells. The player can fish
  // from the end or step directly out onto the ocean in any surfable lane.
  function landing(x, z, w, l, west = false) {
    at(x, z);
    const local = (a, b) => (west ? [x - b, z + a] : [x + a, z + b]);
    const board = (a, y, b, W, H, D, c, r) => {
      const [u, v] = local(a, b);
      timber(u, y, v, west ? D : W, H, west ? W : D, c, r);
    };
    for (const side of sides) board(side * w * 0.349, 0.017, 0, 0.118, 0.044, l, umber);
    board(0, 0.012, 0, w * 0.955, 0.026, l - 0.056, 0x694238);
    const count = round(l / 0.217),
      step = l / count;
    for (let j = 0; j < count; j++) {
      const b = step * (j + 0.5) - l * 0.5,
        y = range(0.048, 0.058),
        shift = jitter(0.024);
      const c = pick([0xd99154, 0xc67a45, 0xe5a566, 0xd78650, 0xe19a58]);
      board(shift, y - 0.016, b, w + jitter(0.058), 0.032, step - 0.009, c, 0.035);
      for (const side of sides) {
        const [u, v] = local(w * 0.349 * side, b);
        dab(u, y + 0.004, v, 0.024, 0.024, 0, 0x644339, 7);
        dab(u + 0.003, y + 0.007, v, 0.013, 0.015, 0, 0x99a290, 6);
      }
      for (let i = 0; i < 7; i++) {
        const [u, v] = local(jitter(w * 0.34), b + jitter(step * 0.343));
        dab(
          u,
          y + 0.004,
          v,
          range(0.056, 0.257),
          range(0.004, 0.012),
          west ? PI / 2 : 0,
          mix(c, i % 2 ? umber : cream, 0.239),
        );
      }
      if (random() < 0.47) {
        const [u, v] = local(jitter(w * 0.29), b);
        dab(u, y + 0.006, v, 0.104, 0.038, west ? PI / 2 : 0, mix(cedar, rope, 0.3), 9);
        dab(u, y + 0.009, v, 0.048, 0.023, west ? PI / 2 : 0, cedar, 7);
      }
    }
    for (const side of sides) {
      const a = side * (w * 0.5 - 0.087);
      const [X, Z] = local(a, l * 0.5 - 0.112),
        [u, b] = local(a, -l * 0.5 + 0.112);
      post(X, Z, 0.497);
      post(u, b, 0.364);
      // Drop the line to the planks between the two corner posts so the
      // middle of the edge is clear for a lateral step or a Surf landing.
      if (side === 1) {
        const cord = [];
        for (let i = 0; i <= 12; i++) {
          const t = i / 12;
          cord.push([lerp(u, X, t), 0.078 + 0.091 * (1 - t) ** 10 + 0.207 * t ** 10, lerp(b, Z, t)]);
        }
        pipe(cord, 0.024, rope);
        for (let j = 0; j < 4; j++) {
          const [p, y, q] = cord[2 * j + 3];
          pebble(p, y - 0.03, q, 0.044, 0.067, 0.044, j % 2 ? cream : ember, 7);
        }
      }
    }
    const [u, b] = local(-w * 0.5 + 0.289, -l * 0.5 + 0.312);
    for (let i = 0; i < 4; i++)
      loop(u + 0.007 * i, 0.079 + 0.011 * i, b, 0.146 - 0.028 * i, 0.018, i === 3 ? 0xe4aa61 : rope);
  }
  function docks() {
    landing(14.413, 13.512, 2.045, 1.814);
    landing(28.594, 8.433, 2.05, 2.086, true);
    landing(39.548, 14.505, 2.079, 1.89);
    // The Good Rod spit. A tide staff is pegged into the rock just north
    // of the fisherman. Its pennant streams away from his line of sight.
    at(28, 7);
    const x = 27.693,
      z = 6.99;
    pipe(
      [
        [x, 0.17, z],
        [x, 2.08, z],
      ],
      0.046,
      umber,
      9,
    );
    for (let j = 0; j < 7; j++)
      pipe(
        [
          [x, 0.67 + j * 0.126, z],
          [x, 0.714 + j * 0.126, z],
        ],
        0.051,
        j % 2 ? gold : cream,
        8,
      );
    pebble(x, 2.04, z, 0.076, 0.122, 0.076, gold, 9);
    for (let j = 0; j < 12; j++) {
      const k = next();
      for (const i of [j, j + 1]) {
        const t = i / 12;
        const a = x - 0.81 * t,
          b = z + 0.111 * sin(t * 8.1),
          y = 1.914 + 0.061 * sin(5 * t);
        const c = j === 2 || j === 3 ? cream : ember;
        v(a, y, b, c);
        v(a, y - 0.41 * (1 - 0.98 * t), b, c, 0.81);
      }
      quad(k, k + 1, k + 3, k + 2);
    }
    // Woven fishing creel and a pair of corks beside Barny's landing.
    at(38.77, 14);
    const a = 39.495,
      b = 13.425;
    const rows = [
      [0, 0.85, umber],
      [0.09, 1, cedar],
    ];
    for (let i = 0; i < 9; i++) rows.push([0.104 + i * 0.025, 1 - i * 0.017, i % 2 ? 0xaa6239 : 0xe3a35b]);
    rows.push([0.322, 0.903, rope], [0.341, 0.733, 0x793d28], [0.32, 0.633, 0x4a3332]);
    loft(a, 0, b, 0.218, 0.164, rows, 14);
    const handle = [];
    for (let j = 0; j <= 10; j++)
      handle.push([a + 0.189 * cos((PI * j) / 10), 0.29 + 0.194 * sin((PI * j) / 10), b]);
    pipe(handle, 0.019, umber);
    for (const s of sides) {
      pebble(a + s * 0.064, 0.31, b + 0.013, 0.054, 0.095, 0.05, cream);
      pebble(a + s * 0.064, 0.377, b + 0.013, 0.046, 0.057, 0.047, s < 0 ? ember : jade);
    }
  }

  function workshop() {
    at(1.53, 16.26);
    const X = 1.51,
      Z = 16.27,
      wall = 0xffc855,
      trim = 0x9e4442,
      pine = 0x277971;
    timber(X, 0.115, Z, 3.933, 0.259, 2.89, 0x65404a, 0.087);
    timber(X, 0.856, Z, 3.813, 1.382, 2.794, wall, 0.136);
    for (let j = 0; j < 7; j++) {
      timber(X, 0.347 + j * 0.165, 17.669, 3.741, 0.176, 0.096, j % 2 ? 0xf7b448 : wall);
      for (const s of sides)
        timber(X + 1.89 * s, 0.347 + j * 0.165, Z, 0.09, 0.179, 2.759, j % 2 ? wall : 0xf7b448);
    }
    for (const side of sides)
      for (const end of sides) {
        const a = X + side * 1.778,
          b = Z + end * 1.332;
        timber(a, 0.763, b, 0.205, 1.524, 0.199, trim, 0.053);
        timber(a, 0.27, b, 0.232, 0.15, 0.244, cream);
        timber(a, 0.14, b, 0.244, 0.073, 0.256, pine);
      }
    // Curved coral pantiles, ridge caps and a deep shadow under the fascia.
    timber(X, 1.456, Z, 4.023, 0.215, 3.064, umber, 0.082);
    for (const side of sides) {
      timber(X, 1.495, Z + 1.522 * side, 4.029, 0.16, 0.112, trim);
      timber(X, 1.509, Z + 1.554 * side, 4.012, 0.052, 0.086, cream);
      // Dark clay bedding closes the underside of the overlapping courses.
      const bed = next();
      for (const u of sides) {
        v(X + 1.976 * u, 2.365, Z, 0x983d37);
        v(X + 1.976 * u, 1.554, Z + 1.588 * side, 0x772f32);
      }
      quad(bed, bed + 1, bed + 3, bed + 2);
      for (let j = 0; j < 19; j++) {
        const x = X + (j - 9) * 0.208,
          c = pick([0xc85445, 0xe3684e, 0xde5444, 0xd94c49]);
        for (let row = 0; row < 4; row++) {
          const k = next();
          for (let t = 0; t <= 4; t++)
            for (let i = 0; i <= 5; i++) {
              const u = i / 5,
                b = (row + t * 0.265) / 4;
              v(
                x + (u - 0.5) * 0.212,
                2.41 - 0.811 * b + 0.035 * sin(PI * b) + 0.064 * sin(u * PI) - (0.028 * t) / 4,
                Z + 1.588 * side * b,
                c,
                0.72 + 0.279 * sin(u * PI) + 0.043 * row,
              );
              if (i && t) {
                const q = k + t * 6 + i;
                if (side > 0) quad(q - 7, q - 1, q, q - 6);
                else quad(q - 7, q - 6, q, q - 1);
              }
            }
        }
      }
      const end = X + 1.974 * side;
      const k = v(end, 1.47, Z - 1.528, trim);
      v(end, 2.399, Z, 0xf9ad4e);
      v(end, 1.47, Z + 1.528, trim);
      tri(k, k + 1, k + 2);
      for (const s of sides)
        pipe(
          [
            [end, 1.56, Z + 1.598 * s],
            [end, 2.397, Z],
          ],
          0.073,
          trim,
          8,
        );
    }
    for (let j = 0; j < 14; j++)
      pipe(
        [
          [X - 1.99 + j * 0.283, 2.411, Z],
          [X - 1.684 + j * 0.283, 2.411, Z],
        ],
        0.104,
        j % 2 ? 0xcc4944 : ember,
        10,
      );
    // A little lookout set into the seaward pitch. The round light sits
    // between the ridge and eave, with a copper hood folded over the cheeks.
    const eye = X + 0.64,
      front = Z + 1.08;
    timber(eye, 2.176, front - 0.437, 1.026, 0.759, 0.91, trim, 0.055);
    timber(eye, 2.243, front, 0.946, 0.601, 0.09, cream);
    for (const s of sides) {
      const k = next();
      for (const b of [front - 0.928, front + 0.142]) {
        v(eye, 2.944, b, 0x65c5ae);
        v(eye + s * 0.36, 2.68, b, jade);
        v(eye + s * 0.636, 2.525, b, pine);
      }
      for (let i = k; i < k + 2; i++) quad(i, i + 1, i + 4, i + 3);
      for (const b of [front - 0.886, front + 0.012]) {
        const g = v(eye, 2.944, b, wall);
        v(eye + s * 0.36, 2.68, b, wall);
        v(eye + s * 0.636, 2.525, b, wall);
        v(eye, 2.525, b, wall);
        quad(g, g + 1, g + 2, g + 3);
      }
      // The side boards tuck into the copper overhang.
      const cheek = next();
      for (const b of [front - 0.89, front + 0.014]) {
        v(eye + s * 0.5, 2.544, b, trim);
        v(eye + s * 0.5, 2.609, b, cedar);
      }
      quad(cheek, cheek + 1, cheek + 3, cheek + 2);
      pipe(
        [
          [eye, 2.94, front + 0.141],
          [eye + s * 0.36, 2.68, front + 0.141],
          [eye + s * 0.636, 2.525, front + 0.141],
        ],
        0.041,
        cream,
      );
      pipe(
        [
          [eye + s * 0.625, 2.53, front - 0.928],
          [eye + s * 0.625, 2.53, front + 0.14],
        ],
        0.052,
        pine,
      );
    }
    pipe(
      [
        [eye, 2.94, front - 0.928],
        [eye, 2.94, front + 0.174],
      ],
      0.048,
      gold,
      8,
    );
    pipe(
      [
        [eye, 2.407, front - 0.018],
        [eye, 2.407, front + 0.08],
      ],
      0.257,
      ink,
      20,
    );
    pipe(
      [
        [eye, 2.407, front + 0.072],
        [eye, 2.407, front + 0.089],
      ],
      0.211,
      0x397e96,
      20,
    );
    loop(eye, 2.407, front + 0.084, 0.249, 0.043, gold, true);
    for (const s of sides) {
      pipe(
        [
          [eye, 2.407, front + 0.086],
          [eye + s * 0.216, 2.407, front + 0.086],
        ],
        0.017,
        cream,
      );
    }
    pipe(
      [
        [eye, 2.185, front + 0.086],
        [eye, 2.63, front + 0.086],
      ],
      0.017,
      cream,
    );
    for (const x of [0.389, 2.244]) {
      timber(x, 0.876, 17.737, 0.935, 0.955, 0.145, trim, 0.064);
      timber(x, 0.896, 17.778, 0.84, 0.849, 0.105, cream);
      timber(x, 0.896, 17.828, 0.722, 0.747, 0.062, ink);
      for (const s of sides)
        for (const j of sides)
          timber(x + s * 0.17, 0.904 + j * 0.179, 17.861, 0.286, 0.319, 0.042, j === 1 ? 0x87d6d5 : 0x4595ae);
      timber(x, 0.431, 17.834, 1.045, 0.091, 0.287, pine);
      timber(x, 1.335, 17.816, 1.076, 0.077, 0.239, cream);
      // Striped sailcloth with a dipped, scalloped hem.
      for (let i = 0; i < 7; i++) {
        const k = next(),
          c = i % 2 ? cream : jade;
        for (const [b, y, f, dip = 0] of [
          [17.79, 1.444, 0.73],
          [17.989, 1.391, 1],
          [18.188, 1.266, 1],
          [18.193, 1.194, 0.74, 0.041],
        ]) {
          for (let j = 0; j < 3; j++) v(x + (i - 3.5 + j * 0.5) * 0.16, y - (j === 1 ? dip : 0), b, c, f);
        }
        for (let j = k; j < k + 9; j += 3) for (let t = j; t < j + 2; t++) quad(t, t + 3, t + 4, t + 1);
      }
    }
    // Striped life ring and low fenders along the wet foundation.
    loop(1.311, 0.903, 17.889, 0.284, 0.074, [ember, ember, cream], true);
    for (let j = 0; j < 5; j++) {
      const x = -0.206 + j * 0.86;
      post(x, 18.032, 0.434);
    }
  }

  function grass(x, z, tall, tint) {
    const h = tall ? range(0.298, 0.481) : range(0.074, 0.182);
    const shade = mix(0x173f3b, tint, tall ? 0.091 : 0.186);
    const sun = mix(tint, 0xcbdf58, tall ? 0.21 : 0.113);
    const rotation = random() * tau,
      lean = 0.144 * sin(x * 3 + z);
    for (let j = 0; j < (tall ? 4 : 3); j++) {
      const a = rotation + j * 2.399,
        u = cos(a),
        w = sin(a);
      const k = h * range(0.64, 1.22),
        r = tall ? 0.041 : 0.029;
      const d = k * range(0.35, 0.73),
        p = 0.74 * d * u,
        b = 0.74 * d * w;
      const c = range(0.83, 1.29);
      const i = v(x - w * r, -0.003, z + u * r, shade);
      v(x + w * r, -0.003, z - u * r, shade);
      if (tall) {
        const mid = mix(shade, tint, 0.457);
        v(x + 0.27 * p - w * r * 0.76, k * 0.55, z + 0.27 * b + u * r * 0.76, mid, c);
        v(x + 0.27 * p + w * r * 0.76, k * 0.55, z + 0.27 * b - u * r * 0.76, mid, c);
        v(x + p + lean, k, z + b, sun, c);
        quad(i, i + 2, i + 3, i + 1);
        tri(i + 2, i + 4, i + 3);
      } else {
        v(x + p, k, z + b, sun, c);
        tri(i, i + 2, i + 1);
      }
    }
  }
  function meadow() {
    for (let j = 0; j < map.height; j++)
      for (let i = 0; i < map.width; i++) {
        const tile = map.tile(i, j),
          tall = grassy(tile);
        if (map.solid(i, j) && !lip(tile) && !wood(tile)) continue;
        if ((i < 4 && j >= 14) || (i >= 35 && i <= 37 && j === 5)) continue;
        if (tide(i, j) > 1 || beach(i, j, -3) > 0.923) continue;
        at(i, j, true);
        const count = tall ? 48 : wood(tile) ? 12 : 36;
        for (let f = 0; f < count; f++) {
          const x = i + jitter(0.5),
            z = j + jitter(0.5),
            s = stain(x, z);
          if (tall) {
            const sunPatch =
              0.5 + 0.33 * sin(2.11 * x + 0.46 * z) * cos(1.67 * z - 0.38 * x) + 0.17 * cos(3 * x + 2 * z);
            grass(x, z, true, mix(0x118249, 0xa5cd34, 0.58 * sunPatch + 0.42 * s));
            continue;
          }
          if (tide(x, z) > -0.47 || beach(x, z, -2) > 0.62 || trail(x, z) < jitter(0.182)) continue;
          if (s < 0.33 && random() < 0.38) continue;
          grass(x, z, false, mix(0x6dae38, 0xc0d74e, s));
        }
      }
    // High grass also occupies the partly tree-covered 0x025 cells.
    // Keep collectible and cuttable event origins free of permanent props.
    for (const [x, z, rx, rz, count, c] of [
      [1.7, 6.68, 1.62, 0.44, 37, cream],
      [3.65, 9.66, 1.11, 0.66, 56, gold],
      [4.48, 6.31, 1.29, 0.59, 38, 0xff977b],
      [6.71, 10.76, 0.59, 0.96, 36, cream],
      [8.31, 9.74, 0.975, 0.49, 36, 0xffac47],
      [10.26, 7.18, 1.18, 0.416, 20, gold],
      [11.55, 10.78, 0.78, 0.631, 24, cream],
      [32.91, 5.22, 0.372, 0.6, 14, gold],
      [37.19, 7.13, 0.6, 0.571, 19, cream],
      [39.69, 6.93, 0.76, 0.315, 15, 0xffae34],
      [41.37, 9.37, 2.16, 0.76, 44, 0xff9674],
      [48.62, 6.37, 1.34, 0.574, 25, cream],
      [47.16, 11.33, 1.38, 0.656, 36, gold],
      [57.55, 12.37, 1.08, 0.58, 23, cream],
      [60.31, 12.04, 1.73, 0.69, 41, 0xffab34],
      [66.59, 12.48, 0.77, 0.78, 24, cream],
      [68.41, 7.18, 1.02, 0.23, 13, 0xff9c7e],
      [73.97, 11.76, 1.93, 0.38, 32, 0xff9775],
      [77.61, 9.52, 1.06, 0.524, 37, gold],
      [78.48, 11.81, 1.59, 0.35, 27, cream],
    ]) {
      for (let i = 0; i < count; i++) {
        const a = random() * tau,
          r = sqrt(random()),
          u = x + cos(a) * rx * r,
          w = z + sin(a) * rz * r;
        if (
          map.solid(round(u), round(w)) ||
          grassy(cell(round(u), round(w))) ||
          trail(u, w) < -0.062 ||
          hypot(u - 69, w - 7) < 0.51 ||
          hypot(u - 38, w - 8) < 0.49
        )
          continue;
        flower(u, w, i % 4 === 0 ? 0xfffbd6 : c);
      }
    }
    // Fine gravel gathers in patches along the outside of the footpaths.
    for (let i = 0; i < 1868; i++) {
      const x = range(-0.37, 79.37),
        z = range(-0.39, 13.37);
      const edge = trail(x, z);
      if (edge > -0.032 || field(x, z, grassy) > 0.43 || tide(x, z) > -0.91) continue;
      at(x, z, true);
      for (let j = 0; j < 6; j++) {
        const u = x + jitter(0.32),
          w = z + jitter(0.29),
          r = range(0.018, 0.086);
        if (trail(u, w) > 0.024) continue;
        dab(
          u,
          range(0.004, 0.009),
          w,
          r,
          r * range(0.41, 0.83),
          jitter(1.29),
          pick([0xe5a766, 0xc98e55, 0xffda8f, 0xe6ad66, 0xf2c584]),
          6,
        );
      }
    }
  }

  function shell(x, z, r, a) {
    const hue = pick([0xff926f, 0xffc1a0, 0xf4ebc9, 0xffad68]);
    dab(x, 0.004, z, r * 1.01, r * 0.69, a, 0xcb8b5b, 8);
    const tip = v(x - 0.69 * r * cos(a), 0.011, z - 0.69 * r * sin(a), 0xc47a50);
    for (let j = 0; j <= 12; j++) {
      const t = a + 1.94 * (j / 12 - 0.5),
        s = sin((PI * j) / 12);
      const p = x - 0.69 * r * cos(a),
        q = z - 0.69 * r * sin(a);
      const k = v(
        p + 0.99 * r * cos(t),
        0.016 + r * s * (j % 2 ? 0.34 : 0.49),
        q + 0.99 * r * sin(t),
        j % 2 ? hue : cream,
      );
      v(p + 1.48 * r * cos(t), 0.012 + 0.008 * (j % 2), q + 1.48 * r * sin(t), j % 2 ? hue : 0xffebc5);
      if (j) {
        tri(tip, k, k - 2);
        quad(k - 2, k, k + 1, k - 1);
      }
    }
  }
  function star(x, z, r) {
    const angle = random() * tau;
    const k = v(x, r * 0.345, z, 0xffb243);
    for (let i = 0; i < 10; i++) {
      const a = angle + (i * PI) / 5,
        d = r * (i % 2 ? 0.39 : 1);
      v(x + d * cos(a), i % 2 ? 0.022 : 0.009, z + d * sin(a), i % 2 ? 0xd95832 : 0xff883c);
    }
    for (let i = 0; i < 10; i++) tri(k, k + ((i + 1) % 10) + 1, k + i + 1);
    for (let i = 0; i < 5; i++) {
      const a = angle + (i * tau) / 5;
      dab(x + 0.33 * r * cos(a), r * 0.258, z + 0.33 * r * sin(a), r * 0.074, r * 0.074, 0, cream, 5);
    }
  }
  function wrack() {
    for (let i = 0; i < 1600; i++) {
      const x = range(8.9, 48.73),
        z = range(0, 15.84),
        d = tide(x, z);
      if (d > -0.23 || beach(x, z, d) < 0.71 || map.solid(round(x), round(z))) continue;
      at(x, z, true);
      const count = range(2, 9);
      for (let j = 0; j < count; j++) {
        const u = x + jitter(0.322),
          w = z + jitter(0.248),
          r = range(0.016, 0.092);
        if (tide(u, w) > -0.15) continue;
        dab(
          u,
          range(0.003, 0.009),
          w,
          r,
          r * range(0.33, 0.77),
          jitter(0.64),
          pick([0xf8d282, 0xe6ab68, 0xf2c082, 0xeeb676, 0xffe7ac]),
        );
      }
      if (i % 8 === 0) shell(x, z, range(0.063, 0.114), tau * random());
      if (i % 13 === 0 && d < -0.656) {
        for (let j = 0; j < 6; j++) {
          const r = range(0.024, 0.087);
          pebble(
            x + jitter(0.164),
            0,
            z + jitter(0.118),
            r,
            r * 0.53,
            r * 0.65,
            pick([0xe59d56, 0xffd181, 0xc8855c]),
            5,
          );
        }
      }
    }
    for (const [x, z, r] of [
      [12.46, 12.86, 0.152],
      [16.95, 10.26, 0.19],
      [11.56, 15.09, 0.139],
      [31.16, 11.62, 0.184],
      [36.62, 13.86, 0.205],
      [43.73, 14.95, 0.17],
      [30.35, 7.34, 0.128],
    ]) {
      at(x, z, true);
      star(x, z, r);
    }
    // Strands of sea purslane with occasional pale pink morning glories.
    for (const [x, z, len, a] of [
      [10.13, 14.38, 1.14, 0.31],
      [10.68, 12.63, 1.63, -1.13],
      [12.83, 8.76, 1.53, -0.76],
      [14.96, 7.03, 1.27, -0.43],
      [17.27, 7.81, 1.21, 0.08],
      [30.74, 6.73, 1.98, 0.43],
      [35.07, 9.78, 1.77, 1.11],
      [36.96, 12.36, 2.32, 0.543],
      [40.51, 12.57, 2.36, 0.03],
      [45.94, 13.71, 1.44, -0.85],
      [48.21, 14.85, 1.04, -0.481],
    ]) {
      at(x, z);
      for (let j = 0; j < 17 * len; j++) {
        const t = jitter(len * 0.5),
          e = jitter(0.16) + 0.087 * sin(9 * t);
        const u = x + t * cos(a) - e * sin(a),
          w = z + t * sin(a) + e * cos(a);
        if (tide(u, w) > -0.584) continue;
        const gap = hypot(u - round(u), w - round(w));
        const r = range(0.085, 0.211) * lerp(0.42, 1, smooth(gap, 0.137, 0.32));
        rosette(u, 0.006, w, r, 5);
        if (random() < 0.18) blossom(u, r * 0.62, w, 0.078, random() < 0.44 ? cream : 0xff917b);
      }
    }
  }

  function hangingGardens() {
    // Sample the actual flanks of the stacks so veins and runners stay
    // against the stone as the face changes pitch between the shelves.
    for (const { x, z, r, d, h, moss, rows } of shelves) {
      if (z < -3) continue;
      at(x, z);
      function face(t, j, push = 0) {
        const i = floor(t),
          u = t - i;
        const a = rows[j][i],
          b = rows[j][i + 1];
        const q = (t * tau) / 16;
        return [
          lerp(a[0], b[0], u) + push * cos(q),
          lerp(a[1], b[1], u),
          lerp(a[2], b[2], u) + push * sin(q),
        ];
      }
      for (let j = 0; j < 5 * r; j++) {
        const i = range(0.38, 7.6),
          k = pick([1, 4, 5, 8, 9]);
        const t = range(0.26, 0.91),
          s = range(0.024, 0.131);
        const a = face(i, k, 0.012),
          b = face(i, k + 1, 0.012);
        const X = lerp(a[0], b[0], t),
          Y = lerp(a[1], b[1], t),
          Z = lerp(a[2], b[2], t);
        if (map.warps.some((p) => abs(p.x - X) < 0.8 && Z > p.z - 0.46)) continue;
        pebble(X, Y, Z, s, s * 0.49, s * 0.57, k === 1 ? 0x9a5540 : 0xe3955e, 5);
      }
      for (let j = 0; j < r * 1.54; j++) {
        const t = range(1, 7);
        const trace = [];
        const h0 = pick([4, 7, 10]);
        for (let k = h0; k > h0 - 4; k--) {
          const [X, Y, Z] = face(t + 0.053 * sin(k * 2), k, 0.009);
          trace.push([X, Y, Z, k === h0 || k === h0 - 3 ? 0.16 : 1]);
        }
        pipe(trace, 0.018, 0x954f3a, 5);
      }
      for (let i = 0; i < (moss ? 4 : 2); i++) {
        const t = range(0.76, 7.35);
        const [X, Y, Z] = face(t, 11);
        if (map.warps.some((p) => abs(p.x - X) < 0.73 && Z > p.z - 0.69)) continue;
        rosette(X, Y - 0.03, Z, range(0.17, 0.35));
        const runner = [];
        const low = pick([5, 6, 8]);
        for (let j = 11; j >= low; j--) {
          const [a, b, c] = face(t + 0.093 * sin(1.13 * j), j, 0.041);
          runner.push([a, b, c]);
          for (const side of sides) {
            const angle = PI * (side === 1 ? 0.146 : 0.874) + jitter(0.279);
            const l = range(0.087, 0.193) * (j === low ? 0.66 : 1);
            frond(a, b, c, angle, l, 0.017, l * 1.049, l * 0.42, j % 2 ? 0x558c2f : 0x92ba42);
          }
          if (j === low + 1 && random() < 0.46)
            blossom(a, b, c + 0.062, 0.083, random() < 0.5 ? gold : cream);
        }
        pipe(runner, 0.013, 0x466536, 5);
      }
      // Patchy crown cover and warm sunlit shale on the flat cap.
      for (let j = 0; j < 5.8 * r * d; j++) {
        const angle = tau * random(),
          f = 0.337 * sqrt(random());
        const X = rows[12][4][0] + r * cos(angle) * f,
          Z = z + d * sin(angle) * f;
        const R = range(0.037, 0.13);
        if (moss && j % 3 === 0) rosette(X, h * 0.951, Z, range(0.19, 0.36), 6);
        else pebble(X, h * 0.977, Z, R, h * 0.047, R * 0.7, moss ? 0xa6bd49 : 0xe6a064, 6);
      }
    }
    // The retaining wall wraps the impassable strip of shallows along
    // Mauville. The water lane immediately south remains open into town.
    for (let i = 0; i < 13; i++) {
      const x = i < 9 ? i * 0.474 : 4.102,
        z = i < 9 ? 18.024 : 17.87 - 0.54 * (i - 9);
      at(x, z);
      const h = range(0.224, 0.372);
      pebble(x, -0.021, z, range(0.311, 0.399), h, 0.315, pick([0x6c8490, 0x537986, 0x748da0]));
      pebble(x + jitter(0.178), 0.002, z + 0.212, 0.138, 0.136, 0.144, 0x598e90);
      at(x, z, true);
      dab(x, 0.014, z + 0.267, 0.31, 0.073, 0, 0x8ed8c8, 8);
      dab(x, 0.019, z + 0.287, 0.221, 0.03, 0.036, foam);
    }
  }

  function verge() {
    // Fans of ginger at the toes of the cliffs. Keep the open face of the
    // hollow, including the tile used to examine it, free of tall plants.
    for (const [x, z, w] of [
      [6.45, 6.13, 0.53],
      [7.65, 6.22, 0.48],
      [10.49, 6.25, 0.47],
      [12.15, 6.13, 0.43],
      [16.99, 6.69, 0.41],
      [18.56, 7.16, 0.54],
      [29.98, 5.21, 0.48],
      [30.87, 4.78, 0.31],
      [39.52, 6.06, 0.51],
      [40.8, 6.24, 0.42],
      [43.27, 6.15, 0.39],
      [44.81, 6.24, 0.46],
      [46.04, 13.45, 0.28],
      [47.93, 13.51, 0.29],
      [48.51, 13.13, 0.33],
      [61.34, 4.11, 0.56],
      [63.42, 4.31, 0.89],
      [65.77, 4.27, 0.34],
      [66.14, 5.91, 0.24],
      [68.38, 6.13, 0.53],
      [70.71, 6.89, 0.43],
      [72.6, 7.27, 0.82],
      [74.26, 7.21, 0.65],
      [75.61, 6.99, 0.48],
      [76.59, 5.83, 0.51],
      [77.48, 5.36, 0.56],
      [79.02, 4.96, 0.7],
    ]) {
      at(x, z);
      for (let j = 0; j < 10 * w + 1; j++) {
        const a = x + jitter(w),
          b = z + jitter(0.153),
          r = range(0.146, 0.343);
        rosette(a, 0, b, r, 6);
        if (j % 3 === 0) blossom(a, 0.623 * r, b + 0.021, 0.082, j % 2 ? 0xff8748 : cream);
      }
    }
    // The two visible gaps in the upper shelf are at Cut and at the
    // junction. Broken stones and clover soften the exposed ends.
    for (const [x, z] of [
      [5, 8.87],
      [9, 10.83],
      [39, 8],
      [55, 8],
      [60, 8],
      [76, 8],
      [42, 12],
      [49, 13],
    ]) {
      at(x, z);
      for (let i = 0; i < 8; i++) {
        const a = x + jitter(0.394),
          b = z + jitter(0.25);
        const r = range(0.104, 0.208);
        pebble(a, 0, b, r, r * range(0.66, 1.08), 0.77 * r, 0xc78145);
        rosette(a, 0.062, b - 0.042, range(0.137, 0.193), 5);
      }
    }
    for (let z = 0; z < map.height; z++)
      for (let x = 0; x < map.width; x++) {
        if (!grassy(map.tile(x, z))) continue;
        at(x, z, true);
        for (let i = 0; i < 4; i++) {
          const a = x + jitter(0.437),
            b = z + jitter(0.439);
          const r = range(0.27, 0.412);
          const p = v(a, 0.172, b, 0x46873c);
          v(a + 0.037, 0.18, b, 0x76a844);
          v(a + 0.091, r + 0.182, b + 0.041, 0xe7d970);
          tri(p, p + 1, p + 2);
          for (let j = 0; j < 4; j++) {
            const X = a + 0.07 + 0.009 * j,
              Y = 0.105 + r + 0.026 * j;
            const k = v(X, Y, b + 0.04, 0x96b741);
            v(X + 0.016, Y + 0.049, b + 0.04, 0xeee48c);
            v(X + (j % 2 ? 0.053 : -0.035), Y + 0.064, b + 0.05, 0xe6dc6c);
            tri(k, k + 1, k + 2);
          }
        }
      }
  }

  // The whole outdoor surface is authored here. Make the compiler's terrain
  // call idempotent so its default meadow cannot intersect the y=0 ocean.
  function terrain() {
    if (!patches.size) return;
    ground();
    finish();
  }
  for (const p of reef)
    lay.stack({
      x: p[0],
      z: p[1],
      h: range(0.75, 1.5),
      r: range(0.72, 0.9),
      warm: 0.12,
      cap: random() < 0.35 ? 0.9 : 0,
    });
  crags();
  bankside();
  groves();
  docks();
  workshop();
  meadow();
  wrack();
  hangingGardens();
  verge();
  if (brush.terrain) brush.terrain = terrain;
  terrain();
}
