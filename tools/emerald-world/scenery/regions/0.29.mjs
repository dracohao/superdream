import { aside } from "../ledgeLand.mjs";
// Route 114 • The ash beds, the fishing bridge and the climb to Meteor Falls.
export const name = "Route 114";

// Local object numbers, including the Roar pair. The live graphics table
// takes precedence over these town fallbacks. Harvests, smash rocks and
// pickups belong entirely to the cartridge-driven prop pass.
export const actors = {
  3: 2,
  4: 2,
  5: 3,
  6: 1,
  7: 8,
  12: 8,
  13: 3,
  14: 2,
  15: 2,
  16: 2,
  17: 8,
  22: 1,
  23: 1,
  24: 7,
  25: 4,
  27: 2,
};

// Water, beach and banks are drawn by shoreline.mjs.
export const shore = { kind: "river" };

export default function route114({ T, root, map, random, tree, path, house, sign, flower }, coast) {
  const { sin, cos, PI, abs, sqrt, floor, round, min, max, hypot } = Math;
  const tau = 2 * PI,
    { tile, solid, width, height } = map;
  const clamp = (x) => min(1, max(0, x));
  const smooth = (x, a, b) => T.MathUtils.smoothstep(x, a, b);
  const range = (a, b) => a + (b - a) * random();
  const jitter = (r) => range(-r, r);
  const pick = (a) => a[floor(random() * a.length)];
  const ink = 0x34283c,
    trunk = 0x693834,
    cedar = 0xa85a38,
    ochre = 0xe19a4d;
  const brass = 0xf5b54a,
    ivory = 0xffedb6,
    teal = 0x237678,
    pine = 0x194653;
  const moss = 0x638a3a,
    mint = 0xb7d557;
  const pigments = new Map();
  function color(c) {
    if (c.isColor) return c;
    if (!pigments.has(c)) pigments.set(c, new T.Color(c));
    return pigments.get(c);
  }
  const mix = (a, b, t) => color(a).clone().lerp(color(b), clamp(t));
  const light = (c, k) => color(c).clone().multiplyScalar(k);

  // One indexed surface per visibility cell. Keep whole plants and bridge
  // fittings together, and share the edges of the larger landforms.
  const patches = new Map();
  let patch;
  function at(x, z) {
    const key = floor((x + 0.5) / 5) + 64 * floor((z + 0.5) / 5);
    if (!patches.has(key)) patches.set(key, { pos: [], rgb: [], index: [], shared: new Map() });
    patch = patches.get(key);
  }
  function v(x, y, z, c, l = 1) {
    const p = color(c);
    patch.rgb.push(p.r * l, p.g * l, p.b * l);
    return patch.pos.push(x, y, z) / 3 - 1;
  }
  const tri = (a, b, c) => patch.index.push(a, b, c);
  const quad = (a, b, c, d) => patch.index.push(a, b, c, a, c, d);
  function join(lower, upper) {
    for (let i = 0; i < lower.length; i++) {
      const j = (i + 1) % lower.length;
      quad(lower[i], upper[i], upper[j], lower[j]);
    }
  }
  function cap(ring, center) {
    for (let i = 0; i < ring.length; i++) tri(ring[i], center, ring[(i + 1) % ring.length]);
  }
  // Tapered limbs, bindings and cables. Carry the frame through bends.
  function stem(points, radii, c, sides = 6) {
    const pts = points.map((p) => new T.Vector3(...p));
    let axis = new T.Vector3(0, 0, 1),
      last;
    pts.forEach((p, i) => {
      const t = pts[min(i + 1, pts.length - 1)]
        .clone()
        .sub(pts[max(0, i - 1)])
        .normalize();
      if (abs(axis.dot(t)) > 0.97) axis.set(1, 0, 0);
      const u = new T.Vector3().crossVectors(t, axis).normalize();
      axis = new T.Vector3().crossVectors(u, t);
      const r = radii[i] ?? radii;
      const ring = Array.from({ length: sides }, (_, k) => {
        const a = (tau * k) / sides;
        const q = p
          .clone()
          .addScaledVector(u, r * cos(a))
          .addScaledVector(axis, r * sin(a));
        return v(q.x, q.y, q.z, c, 0.88 + 0.12 * sin(a));
      });
      if (last) join(last, ring);
      else cap([...ring].reverse(), v(p.x, p.y, p.z, c));
      last = ring;
    });
    const p = pts.at(-1);
    cap(last, v(p.x, p.y, p.z, c, 1.2));
  }
  // Split-edge boards, quoins and cut flags with a narrow bevel.
  function slab(x, y, z, w, h, d, c, bevel = 0.027, angle = 0, finish = null) {
    const b = min(bevel, w * 0.21, d * 0.21, h * 0.44),
      ca = cos(angle),
      sa = sin(angle);
    const ring = (shrink, dy, l) => {
      const a = w * 0.5 - shrink,
        e = d * 0.5 - shrink,
        r = b - shrink * 0.54;
      return [
        [a - r, e],
        [-a + r, e],
        [-a, e - r],
        [-a, -e + r],
        [-a + r, -e],
        [a - r, -e],
        [a, -e + r],
        [a, e - r],
      ].map(([u, k]) => {
        const X = x + ca * u - sa * k;
        return v(X, y + dy, z + sa * u + ca * k, finish ? finish(X) : c, l);
      });
    };
    const lip = ring(0, h * 0.5 - b, 0.83),
      face = ring(b, h * 0.5, 1.09);
    join(ring(0, -h * 0.5, 0.48), lip);
    join(lip, face);
    cap(face, v(x, y + h * 0.5, z, finish ? finish(x) : c));
  }
  // Unequal lobes with a consistent fracture from foot to crown.
  function lump(x, y, z, w, h, d, c, n = 7, lean = 0, rough = 0.14) {
    const a = random() * tau;
    const rim = Array.from({ length: n }, (_, i) => {
      const t = a + ((i + jitter(0.13)) * tau) / n,
        k = 1 + jitter(rough);
      return [k * cos(t), k * sin(t), jitter(0.07), 1 + jitter(0.13)];
    });
    let prev;
    for (const [e, r, l] of [
      [0.03, 0.74, 0.39],
      [0.41, 1, 0.73],
      [0.85, 0.76, 1.03],
    ]) {
      const next = rim.map(([u, t, b, light]) =>
        v(x + w * u * r + lean * e, y + h * (e + b), z + d * t * r, c, light * l),
      );
      if (prev) join(prev, next);
      prev = next;
    }
    cap(prev, v(x + lean, y + h, z, c, 1.2));
  }
  function flake(x, y, z, r, d, c, lift = 0.008, angle = 0) {
    const k = v(x, y + lift, z, c, 1.15),
      a = cos(angle),
      b = sin(angle);
    const ring = [];
    for (let i = 0; i < 5; i++) {
      const u = cos((i * tau) / 5) * r,
        t = sin((i * tau) / 5) * d;
      ring.push(v(x + u * a - t * b, y, z + u * b + t * a, c, 0.77 + 0.21 * cos((i * tau) / 5)));
    }
    cap(ring, k);
  }
  function leaf(x, y, z, a, r, h, w, c, bend = 0.04) {
    const ca = cos(a),
      sa = sin(a);
    const p = (u, dy, s, l) => v(x + r * u * ca - w * s * sa, y + dy, z + r * u * sa + w * s * ca, c, l);
    const base = p(0, 0, 0, 0.42),
      tip = p(1, h, 0, 1.35);
    const l = p(0.46, h * 0.59 + bend, 1, 0.82),
      b = p(0.46, h * 0.59 + bend, -1, 0.99);
    const m = p(0.49, h * 0.59 + bend + w * 0.34, 0, 1.15);
    quad(base, l, tip, m);
    quad(base, m, tip, b);
  }
  function tuft(x, y, z, s, hue, count = 9) {
    for (let i = 0; i < count; i++) {
      const t = range(0.15, 0.97);
      leaf(
        x,
        y,
        z,
        2.4 * i + random(),
        s * t,
        s * (1 - 0.8 * t),
        s * range(0.061, 0.16),
        light(hue, range(0.68, 1.22)),
        s * 0.24,
      );
    }
  }

  const wet = (x, z) => {
    const id = tile(x, z);
    return (
      (id >= 0x150 && id <= 0x19a) ||
      id === 0x2cc ||
      id === 0x2cd ||
      [0x2c, 0x34, 0x3c, 0xbb, 0xb3, 0xbc, 0xb9, 0x28b, 0x293, 0x2c0, 0x2c1, 0x2c8, 0x2c9].includes(id)
    );
  };
  const stair = (x, z) => tile(x, z) === 0xaf || tile(x, z) === 0xcf;
  function rock(x, z) {
    const id = tile(x, z);
    return (id >= 0x220 && id <= 0x265 && id !== 0x223) || id === 0x208 || stair(x, z);
  }
  const terra = (x, z) => map.warps.some((w) => w.x === x && w.z === z && w.to === "24.104");
  function wall(x, z) {
    const id = tile(x, z);
    return solid(x, z) && !terra(x, z) && (rock(x, z) || [0x268, 0x269, 0x270, 0x278].includes(id));
  }
  const island = (x, z) => x >= 10 && x <= 13 && z >= 25 && z <= 28;
  // Suppress field tufts under the ash, water and sandstone via the brush's
  // road mask. The island, lake meadow and tall encounter grass stay live.
  const ashLand = (x, z) => z < 33 && !island(x, z) && !(x === 7 && z >= 30);
  const bare = (x, z) => rock(x, z) || wet(x, z) || ashLand(x, z);
  path(
    [
      [-1, 11],
      [width, 11],
    ],
    13.71,
  );
  path(
    [
      [-1, 70],
      [width, 70],
    ],
    12.71,
  );
  // Between the two broad strokes, follow each bay and switchback.
  for (let z = 25; z <= 57; z++)
    for (let x = 0; x < width; x++)
      if (bare(x, z)) {
        const start = x;
        while (x + 1 < width && bare(x + 1, z)) x++;
        path(
          [
            [start, z],
            [x, z],
          ],
          0.91,
        );
      }
  path(
    [
      [20.46, 33],
      [20.53, 35],
      [20.18, 37.8],
      [19.6, 40.43],
    ],
    0.84,
  );
  path(
    [
      [20.6, 37.4],
      [22.9, 37.4],
      [24.26, 38.9],
      [26.84, 38.5],
      [27, 36],
    ],
    0.55,
  );
  path(
    [
      [25.1, 39],
      [26.3, 42.6],
      [25.24, 45.4],
      [25.15, 47.9],
      [24.3, 50.7],
      [23.52, 52.2],
    ],
    0.47,
  );
  path(
    [
      [20.6, 46.3],
      [20.5, 47.6],
      [18.18, 48.12],
    ],
    0.53,
  );
  path(
    [
      [31.5, 42.22],
      [31.6, 45.8],
    ],
    0.77,
  );

  // Distance from the inside of a tile union to its actual shoreline or
  // cliff foot. The second scale drives broad reflected colour on the lake.
  function inset(x, z, inside, r) {
    let d = r * r;
    for (let j = round(z) - r; j <= round(z) + r; j++)
      for (let i = round(x) - r; i <= round(x) + r; i++) {
        const a = max(0, abs(x - i) - 0.5),
          b = max(0, abs(z - j) - 0.5),
          k = a * a + b * b;
        if (k < d && !inside(i, j)) d = k;
      }
    return sqrt(d);
  }
  // All four corners of a water tile meet their neighbours at the same
  // displaced point, including at the toe of the falls and under the pier.
  const waterY = (x, z) => 0.038 + 0.004 * sin(z * 6 + x) + 0.003 * cos(z * 3 - x * 3);
  const tracks = [
    [40, 9.96, 30.4, 10.1],
    [29.48, 5, 29.56, 11.5],
    [29.56, 11.5, 20.54, 11.61],
    [20.54, 11.61, 20.45, 21],
  ];
  function ash(x, z) {
    let d = 40;
    for (const [a, b, u, t] of tracks) {
      const i = u - a,
        j = t - b,
        k = clamp(((x - a) * i + (z - b) * j) / (i * i + j * j));
      d = min(d, hypot(x - a - i * k, z - b - j * k));
    }
    const fleck = sin(x * 3.7 + z * 5) * cos(z * 3.44 - x * 2) + 0.44 * sin(x * 8.4 - z * 9);
    const patch = sin(z * 0.89 - x * 0.45) * cos(x * 1.69 + z);
    const c = mix(0xa06762, 0xd4a77a, 0.48 + 0.36 * patch + 0.177 * fleck);
    c.lerp(color(0xeeb971), 1 - smooth(d + 0.083 * fleck, 0.72, 1.08));
    const shade = max(0, 1 - hypot(max(0, abs(x - 29.7) - 1.86), max(0, abs(z - 3.7) - 1.48)) / 0.7);
    return [0.017, c.multiplyScalar((1 + 0.064 * fleck + 0.055 * patch) * (1 - 0.5 * shade))];
  }
  function scree(x, z) {
    const dust = sin(x * 2 + z * 2.58 + 0.7 * cos(4 * x)) * cos(z * 2.2 - x * 0.32);
    const shelf = sin(z * 9.1 + x * 1.12 + 1.8 * sin(0.92 * x + z * 0.57));
    const high = smooth(z, 59, 63) * smooth(x, 10, 14) * (1 - smooth(x, 25, 27));
    const c = mix(0xba8566, 0xe2b47c, 0.58 + 0.32 * dust + 0.11 * shelf);
    c.lerp(color(0xf2cd87), high * 0.37);
    const edge = inset(x, z, (a, b) => !wall(a, b), 2);
    c.lerp(color(0x714a50), 0.74 * (1 - smooth(edge, 0, 0.69)));
    return [0.017 + 0.004 * dust, c.multiplyScalar(0.987 + 0.058 * shelf + 0.045 * sin(z * 17 - x * 5))];
  }
  // A coarse, irregular shared lattice carries brush colour. More samples
  // on the small water channels and ash paths than on the upland shelves.
  function wash(x, z, N, sample) {
    const key = sample.name + "/";
    function point(i, j) {
      const k = key + (i + 512 * j);
      if (patch.shared.has(k)) return patch.shared.get(k);
      const u = i / N - 0.5 + (0.16 / N) * sin(i * 42.7 + j * 13.95);
      const t = j / N - 0.5 + (0.16 / N) * sin(j * 53.1 - i * 7.6);
      const [y, c] = sample(u, t),
        id = v(u, y, t, c);
      patch.shared.set(k, id);
      return id;
    }
    for (let j = z * N; j < (z + 1) * N; j++)
      for (let i = x * N; i < (x + 1) * N; i++)
        quad(point(i, j), point(i, j + 1), point(i + 1, j + 1), point(i + 1, j));
  }

  // Trace edges with the interior on the left. Adjacent cells agree
  // on each turning point even when the archive splits the strip in two.
  const directions = [
    [-1, 0],
    [0, 1],
    [1, 0],
    [0, -1],
  ];
  function border(x, z, inside, fn) {
    for (const [u, t] of directions)
      if (!inside(x + u, z + t)) fn(x + u * 0.5 - t * 0.5, z + t * 0.5 + u * 0.5, t, -u, u, t);
  }
  function normal(x, z, inside) {
    let a = 0,
      b = 0;
    for (const [u, t] of directions) {
      if (!inside(round(x + 0.13 * u + 0.007), round(z + 0.13 * t + 0.007))) {
        a += u;
        b += t;
      }
    }
    // At lattice corners look at all four touching cells.
    if (abs(x - round(x)) > 0.49 && abs(z - round(z)) > 0.49) {
      a = b = 0;
      for (const i of [-1, 1])
        for (const j of [-1, 1])
          if (!inside(round(x + 0.1 * i), round(z + 0.1 * j))) {
            a += i;
            b += j;
          }
    }
    return [Math.sign(a), Math.sign(b)];
  }
  function wake(x, z, rx, rz, a, length, c, w) {
    let p, q;
    for (let k = 0; k <= 8; k++) {
      const u = k / 8,
        t = a + length * u,
        s = w * (0.125 + sin(PI * u));
      const X = x + cos(t) * rx,
        Z = z + sin(t) * rz,
        y = waterY(X, Z) + 0.017;
      const l = v(X, y, Z, c, 0.88 + 0.22 * sin(u * PI)),
        r = v(X + cos(t) * s, y, Z + sin(t) * s, c);
      if (k) quad(p, l, r, q);
      p = l;
      q = r;
    }
  }
  function lilies(x, z) {
    at(x, z);
    wake(x, z, 0.61, 0.31, 0.2, 2.4, 0x9fe6cf, 0.024);
    for (let j = 0; j < 6; j++) {
      const a = j * 2.4,
        r = j ? range(0.24, 0.54) : 0,
        s = j ? range(0.08, 0.17) : 0.21;
      const X = x + cos(a) * r,
        Z = z + sin(a) * r * 0.71;
      const k = v(X, 0.056, Z, 0x23695c),
        col = pick([0x72bb55, 0x3f9d5c, 0x9dbb44]);
      let last;
      for (let i = 0; i <= 10; i++) {
        const t = a + i * 0.576;
        const b = v(X + s * cos(t), 0.069 + 0.01 * cos(i * 4), Z + s * 0.86 * sin(t), col, 1 + 0.17 * cos(t));
        if (i) tri(k, b, last);
        last = b;
      }
    }
    for (let i = 0; i < 12; i++) {
      const a = i * 2.4,
        h = i < 7 ? 0.084 : 0.137;
      leaf(x, 0.067, z, a, i < 7 ? 0.163 : 0.086, h, 0.046, i < 7 ? 0xff99a1 : 0xffedcd, 0.009);
    }
    lump(x, 0.08, z, 0.063, 0.131, 0.067, brass);
  }
  function rush(x, z, s) {
    at(x, z);
    tuft(x, 0.036, z, s, 0x749536, 16);
    for (let j = 0; j < 4; j++) {
      const a = x + jitter(0.12),
        b = z + jitter(0.15),
        h = s * range(0.8, 1.3);
      stem(
        [
          [a, 0.04, b],
          [a + 0.044, h, b],
          [a + 0.07, h + 0.23 * s, b],
        ],
        [0.016, 0.011, 0.006],
        moss,
        4,
      );
      stem(
        [
          [a + 0.04, h - 0.06 * s, b],
          [a + 0.066, h + 0.15 * s, b],
        ],
        0.034,
        0x993f2a,
        6,
      );
    }
  }
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      at(x, z);
      if (wet(x, z)) {
        // shoreline.mjs lays the water.
      } else if (rock(x, z)) {
        if (!wall(x, z)) wash(x, z, 4, scree);
      } else if (ashLand(x, z) && !wall(x, z)) {
        wash(x, z, 5, ash);
        if (!solid(x, z))
          for (let i = 0; i < 9; i++) {
            const r = range(0.013, 0.072);
            flake(
              x + jitter(0.47),
              0.023,
              z + jitter(0.49),
              r,
              r * 0.61,
              pick([0xf6d29e, 0x996055, 0xd28858, 0xc09a78]),
              0.008,
              jitter(0.68),
            );
          }
      }
    }
  for (const p of [
    [9.9, 7.4],
    [11.83, 9],
    [26.56, 8],
    [17.86, 14.7],
    [24.25, 15.5],
    [26.6, 18.4],
    [13.8, 18.8],
    [10, 21.85],
    [14.54, 26.3],
    [8.6, 29.7],
    [16.3, 32.5],
    [24.9, 22.3],
    [28.66, 24.1],
    [31.58, 29.61],
    [26.25, 31.5],
    [23.61, 30.98],
  ])
    lilies(...p);
  for (const p of [
    [9.65, 4.77],
    [12.33, 15.85],
    [17.29, 13.01],
    [24.28, 9.88],
    [27.21, 14.01],
    [23.8, 19.22],
    [29.54, 22.7],
    [8.05, 22.4],
    [15.48, 20.8],
    [10.6, 24.53],
    [13.56, 28.3],
    [7.88, 30.26],
    [15.41, 33.27],
    [17.5, 33.35],
    [24.1, 32.38],
    [31.5, 32.25],
    [32.34, 28.36],
  ])
    rush(...p, range(0.32, 0.64));
  for (const [x, z] of [
    [1.5, 17.5],
    [5.5, 16.5],
    [7.5, 17.5],
  ]) {
    at(x, z);
    for (let i = 0; i < 5; i++) {
      const a = i * 2.4,
        r = i === 0 ? 0.63 : range(0.21, 0.46);
      const u = x + (i ? 0.57 : 0) * cos(a),
        t = z + (i ? 0.49 : 0) * sin(a);
      coast.rock({ x: u, z: t, h: r * range(1, 1.8), r });
    }
  }

  for (let z = 16; z <= 18; z++)
    for (let x = 1; x <= 8; x++) {
      if (!solid(x, z) || !wet(x, z)) continue;
      at(x, z);
      coast.rock({ x, z, h: 0.55, r: 0.45, cap: random() < 0.4 ? 0.8 : 0 });
      tuft(x, 0.369, z, 0.265, 0xabc54d);
    }

  // Fast water on the four-wide Waterfall lane. The chute stays close to
  // the Surf plane, with shoulders of curling water and a broken spray line.
  for (let i = 0; i < 36; i++) {
    const x = 8.5 + i / 9;
    at(x, 11.5);
    let last;
    for (const [z, y, c] of [
      [9.26, 0.047, 0x6acfcf],
      [9.57, 0.092, 0xe1ffff],
      [9.84, 0.137, 0x77e7f4],
      [10.2, 0.093, 0x2ca4d1],
      [10.69, 0.077, 0x218abd],
      [11.33, 0.068, 0x25abca],
      [11.81, 0.063, 0x53c5e1],
      [12.4, 0.086, 0xc0f7fc],
      [12.65, 0.16, 0xfafffa],
      [12.85, 0.081, 0x84e1df],
      [13.52, 0.043, 0x39b7bd],
    ]) {
      const next = [x, x + 1 / 9].map((a) => {
        const surge = 0.04 * sin(a * 13 + z * 1.64) + 0.02 * cos(25 * a - z);
        const crest = 1 - smooth(min(a - 8.5, 12.5 - a), 0, 0.78);
        // A few continuous white races braid down the chute. Both strips
        // sample the same bend and pigment at their shared edge.
        const flow = a + 0.084 * sin(2 * z + a * 3) + 0.04 * cos(4 * z - a);
        const race = smooth(sin(7 * flow) + 0.6 * cos(13 * flow), 0.63, 1.52);
        const swell = sin((PI * (z - 9.26)) / 4.26) ** 2;
        const tint = mix(c, 0xd5fff9, race * (0.29 + 0.48 * swell));
        const bend = 0.11 * sin(5 * a) + 0.062 * cos(8 * a + z);
        return v(
          a,
          y + surge * 0.4 + (0.84 * crest + 0.027 * race) * swell,
          z + surge + bend,
          tint,
          1 + 0.09 * sin(19 * a + z),
        );
      });
      if (last) quad(last[0], next[0], next[1], last[1]);
      last = next;
    }
    const curl = 0.5 + 0.5 * sin(x * 5);
    lump(
      x,
      0.045,
      12.61 + 0.21 * curl + jitter(0.12),
      0.085 + 0.103 * curl,
      range(0.1, 0.26) * (0.67 + 0.63 * curl),
      0.11 + 0.096 * curl,
      mix(0x8bdfef, 0xf6fffa, curl),
      5,
    );
    for (let j = 0; j < 3; j++) {
      const a = x + jitter(0.12),
        z = 12.74 + jitter(0.55);
      flake(a, range(0.063, 0.129), z, 0.024, range(0.08, 0.34), 0xf2ffff, 0.014);
    }
  }

  // Bridge across the lake. Sleepers sit outside the walk surface. Leave a
  // casting gap in the hand line on the west at Claude's exact tile.
  // Octagonal fishing lamps on the four tall end posts. The old brass
  // buttons seat the amber glass. Turn the corners of the cap upwards.
  function landingLamp(x, h, z) {
    let prev;
    for (const [y, r, c, curl] of [
      [0.038, 0.114, pine, 0],
      [0.088, 0.197, teal, 0],
      [0.126, 0.195, brass, 0],
      [0.15, 0.144, cedar, 0],
      [0.22, 0.168, 0xffad39, 0],
      [0.416, 0.16, ivory, 0],
      [0.462, 0.132, ochre, 0],
      [0.475, 0.26, pine, 0.041],
      [0.508, 0.265, ochre, 0.041],
      [0.532, 0.238, 0x44aba1, 0.04],
      [0.596, 0.119, teal, 0],
      [0.678, 0.056, pine, 0],
      [0.707, 0.067, brass, 0],
      [0.784, 0.018, ivory, 0],
    ]) {
      const ring = Array.from({ length: 8 }, (_, i) => {
        const a = (i * PI) / 4;
        return v(x + r * cos(a), h + y + curl * (i % 2), z + r * sin(a), c, 0.96 - 0.19 * cos(a));
      });
      if (prev) join(prev, ring);
      prev = ring;
    }
    cap(prev, v(x, h + 0.79, z, brass));
    for (const u of [-0.12, 0.12])
      for (const t of [-0.12, 0.12])
        stem(
          [
            [x + u, h + 0.115, z + t],
            [x + u, h + 0.51, z + t],
          ],
          0.021,
          trunk,
          4,
        );
  }
  const planks = [0xcb8350, 0xbc7046, 0xd68d51, 0xd79a60, 0xb76942, 0xc27b49];
  for (let i = 0; i < 40; i++) {
    const z = 20.5 + (i + 0.5) * 0.333,
      tone = pick(planks);
    at(20.5, z);
    slab(20.5, 0.046, z, 4.12 + jitter(0.052), 0.073, 0.343, trunk, 0.015);
    const joint = 20.5 + jitter(1.24);
    for (const [a, b] of [
      [18.48, joint],
      [joint, 22.52],
    ]) {
      // Silver the grain at the wet ends, leaving a honey-coloured tread.
      const wood = light(tone, range(0.94, 1.06));
      const finish = (x) =>
        mix(wood, 0x805350, smooth(abs(x - 20.5), 1.27, 2.04) * (0.56 + 0.12 * sin(z * 3.7)));
      slab((a + b) / 2, 0.071, z, b - a - 0.012, 0.055, 0.316, wood, 0.017, 0, finish);
      for (let j = 0; j < 4; j++) {
        const x = range(a + 0.32, b - 0.32);
        flake(
          x,
          0.101,
          z + jitter(0.107),
          min(0.46, (b - a) * 0.31) * range(0.4, 1),
          0.012,
          mix(tone, j % 2 ? ivory : trunk, 0.35),
          0.003,
          jitter(0.031),
        );
      }
    }
    for (const x of [18.79, 22.21]) flake(x, 0.104, z, 0.034, 0.034, 0x543936);
  }
  for (const z of [20.47, 33.84]) {
    at(20.5, z);
    slab(20.5, 0.048, z, 4.14, 0.108, 0.231, 0x985534);
    for (let x = 19; x <= 22; x++) slab(x, 0.033, z + (z < 27 ? -0.24 : 0.24), 0.976, 0.075, 0.341, 0xda9863);
  }
  for (const side of [-1, 1]) {
    const x = 20.5 + side * 1.965;
    for (let i = 0; i <= 6; i++) {
      const z = 20.64 + 2.18 * i;
      at(x, z);
      const h = i === 0 || i === 6 ? 0.94 : 0.655;
      stem(
        [
          [x, -0.02, z],
          [x, h, z],
        ],
        [0.15, 0.101],
        trunk,
        9,
      );
      for (const [y, r, c] of [
        [0.21, 0.145, cedar],
        [h - 0.146, 0.122, ochre],
        [h - 0.085, 0.12, brass],
        [h, 0.14, teal],
      ])
        stem(
          [
            [x, y - 0.031, z],
            [x, y + 0.02, z],
          ],
          r,
          c,
          9,
        );
      lump(x, h + 0.013, z, 0.126, 0.089, 0.126, brass, 8);
      if (i === 0 || i === 6) landingLamp(x, h, z);
      if (i === 6) break;
      slab(x, 0.115, z + 1.09, 0.126, 0.134, 2.19, cedar, 0.019);
      if (i === 2 && side < 0) continue;
      const line = [];
      for (let k = 0; k <= 8; k++) line.push([x, 0.534 - 0.158 * sin((PI * k) / 8), z + (2.18 * k) / 8]);
      stem(line, 0.032, 0xe5ad68);
      for (let k = 0; k < 3; k++) {
        const b = z + 0.764 + 0.312 * k;
        const c = [teal, 0xf19835, 0xc84534][k];
        const tie = (d) => v(x, 0.534 - 0.158 * sin((PI * (b + d - z)) / 2.18), b + d, c);
        tri(tie(-0.124), v(x + 0.105 * side, 0.207, b + 0.051, c, 0.72), tie(0.124));
      }
    }
  }

  // Sandstone terraces. A contour is shared by the cap and all exposed
  // strata. Recess alternate seams, offset the bedding planes and soften
  // the lip where a south wall would cover an actor on the north side.
  const ridge = new Map();
  function crown(i, j) {
    const key = i + 512 * j;
    if (ridge.has(key)) return ridge.get(key);
    const a = i / 3 - 0.5,
      b = j / 3 - 0.5,
      [u, t] = normal(a, b, wall);
    const cut = 0.047 * sin(4.71 * a + 3.06 * b) + 0.034 * cos(9.1 * b - 2.23 * a);
    const grain = 0.044 * sin(i * 27 + j * 19);
    const q = 0.165 + cut;
    const x = a - u * q + grain,
      z = b - t * q + 0.042 * sin(i * 12 - j * 37);
    const depth = inset(x, z, wall, 4);
    const north = b < 19,
      wave = 0.5 + 0.31 * sin(a * 0.82 + b * 0.4) + 0.19 * cos(b * 1.78 - a * 0.77);
    const high = 1.08 + 0.64 * wave + 0.32 * sin(0.34 * a - 0.74 * b) + (north ? 0.46 : 0.18);
    let h = high + 0.79 * depth + 0.094 * sin(x * 4 + 3 * z) + grain;
    for (let dz = 1; dz <= 3; dz++)
      for (let dx = -1; dx <= 1; dx++) {
        const X = round(a) + dx,
          Z = round(b) - dz;
        if (!wall(X, Z) && (!solid(X, Z) || tile(X, Z) === 3)) {
          const edge = b - Z + 0.6 * abs(a - X);
          h = min(h, 0.21 + 0.56 * edge + 0.14 * wave);
        }
      }
    // Keep the low event at the second eastern climb readable before
    // reaching it. The cliff is directly between the rock and the eye.
    if (b > 69 && b < 72.9 && abs(a - 22) < 1.58) h = min(h, 0.24 + 0.7 * (b - 69) + 0.55 * abs(a - 22));
    if (abs(a - 8) < 1.72 && abs(b - 62) < 1.01) h = max(h, 2.83 + wave * 0.45);
    for (const w of map.warps)
      if (w.to === "24.104" && abs(w.x - a) < 1.51 && abs(w.z - 1 - b) < 0.86) h = max(h, 2.37 + 0.28 * wave);
    const c = mix(north ? 0xa55938 : 0xb36c51, north ? 0xe09a4e : 0xe7b77b, wave + 0.16 * sin(x * 3.5 + z));
    c.lerp(color(0x967037), 0.55 * smooth(depth, 0.3, 2.5));
    const p = { x, z, h, u, t, cut, c, grain };
    ridge.set(key, p);
    return p;
  }
  function mesa(x, z) {
    const top = (i, j) => {
      const key = i + j * 512;
      if (!patch.shared.has(key)) {
        const p = crown(i, j);
        patch.shared.set(key, v(p.x, p.h, p.z, p.c, 1 + 1.32 * p.grain));
      }
      return patch.shared.get(key);
    };
    const X = x * 3,
      Z = z * 3;
    for (let i = X; i < X + 3; i++)
      for (let j = Z; j < Z + 3; j++) quad(top(i, j), top(i, j + 1), top(i + 1, j + 1), top(i + 1, j));
    border(x, z, wall, (x0, z0, dx, dz, u, t) => {
      let last;
      const north = z < 19;
      for (let k = 0; k <= 3; k++) {
        const a = x0 + (dx * k) / 3,
          b = z0 + (dz * k) / 3;
        const p = crown(round((a + 0.5) * 3), round((b + 0.5) * 3));
        const shift = 0.044 * sin(b * 3 + a * 1.4) + 0.017 * cos(a * 3.1 - 4 * b);
        const ocher = north ? 0xb3502f : 0xb86b50;
        const row = [
          [-0.055, 0.268, 0x473044],
          [0.121, 0.209, 0x77454a],
          [0.32, 0.162, ocher],
          [0.39, 0.084, 0xe4905b],
          [0.412, 0.069, 0x754046],
          [0.47, 0.143, 0x914441],
          [0.72, 0.16, north ? 0xca6034 : 0xcf8860],
          [0.749, 0.125, 0x9b513d],
          [0.83, 0.152, 0xe6ab6d],
          [0.917, 0.127, p.c],
          [1, 0, light(p.c, 1.15)],
        ].map(([s, r, c]) => {
          const e = s > 0 && s < 1 ? shift : 0;
          const off = r * (1 + 0.42 * sin(7 * a + 5 * b + s * 2) + 0.7 * p.cut);
          return v(p.x + p.u * off, (s + e) * p.h, p.z + p.t * off, c, 1 + 2.45 * p.grain);
        });
        if (last) for (let j = 1; j < row.length; j++) quad(last[j - 1], row[j - 1], row[j], last[j]);
        last = row;
      }
      if (t === 1 && (terra(x, z + 1) || tile(x, z + 1) === 0x261 || tile(x, z) === 0x208)) return;
      if (!stair(x + u, z + t) && !terra(x + u, z + t) && tile(x + u, z + t) !== 0x261) {
        // Broken ledges collect fragments eroded from the cap.
        const r = range(0.16, 0.36);
        for (let k = 0; k < 4; k++) {
          const a = x + 0.374 * u + jitter(0.39) * dx,
            b = z + 0.374 * t + jitter(0.39) * dz;
          const s = k ? r * range(0.24, 0.66) : r;
          const c = pick([0xa05f47, 0x935749, 0xcf8853, 0xd8a369]);
          lump(a, -0.031, b, s, range(0.8, 1.65) * s, s * 0.87, c, 6);
          if (k === 1 && random() < 0.46)
            tuft(a, 0.085, b, range(0.22, 0.45), pick([moss, 0xdda536, 0xb15031]));
        }
      }
    });
    const p = crown(X + 1, Z + 1);
    if (random() < 0.42 && tile(x, z) !== 0x208 && !(x === 22 && z === 70)) {
      const s = range(0.21, 0.47);
      lump(p.x, p.h - 0.21, p.z, s, 0.27 + s * 0.79, s * 0.91, light(p.c, range(0.79, 1.11)), 6);
      if (random() < 0.52) tuft(p.x, p.h + 0.12, p.z, s * 1.06, pick([moss, 0xcb6935, 0xd8ab43]));
    }
  }
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      at(x, z);
      if (wall(x, z)) mesa(x, z);
      if (!rock(x, z) || solid(x, z) || stair(x, z)) continue;
      const near = inset(x, z, (a, b) => !wall(a, b), 2);
      for (let j = 0; j < 7; j++) {
        const a = x + jitter(0.49),
          b = z + jitter(0.49),
          r = range(0.019, 0.099);
        flake(
          a,
          0.023,
          b,
          r * 1.3,
          r * 0.63,
          pick([0xd48d58, 0xeecc8c, 0xab694b, 0xba7c5d]),
          0.014,
          jitter(0.45),
        );
      }
      if (near < 0.98 || random() < 0.21) {
        const a = x + jitter(0.36),
          b = z + jitter(0.36);
        for (let j = 0; j < 4; j++) {
          const r = range(0.042, 0.208);
          lump(
            a + jitter(0.22),
            0.003,
            b + jitter(0.18),
            r,
            r * 0.31,
            r * 0.58,
            pick([0xe3ad70, 0xb47052, 0x895653, 0xffda93]),
            5,
          );
        }
      }
    }

  // Ascending north. The soles of field actors use y=0 even at elevations
  // 4, 5 and 7. Keep the pitch shallow underfoot, and carry the rise up
  // the flanking stringers. The notch below Terra Cave is only one wide.
  function steps(x, z, n) {
    const mid = x + (n - 1) / 2;
    at(mid, z);
    for (let k = 0; k < 5; k++) {
      const a = z + 0.481 - k * 0.218,
        h = 0.056 + 0.029 * k;
      slab(mid, h * 0.5, a, n + 0.029, h, 0.226, 0x704850);
      slab(mid, h - 0.016, a, n - 0.012, 0.046, 0.196, k % 2 ? 0xd9b48a : 0xe8c195, 0.016);
      slab(mid, h + 0.005, a + 0.071, n - 0.11, 0.019, 0.033, 0xffdfa3, 0.006);
      for (let j = 0; j < 3; j++)
        flake(mid + jitter(0.33 * n), h + 0.009, a + jitter(0.053), 0.043, 0.014, 0xb67b61, 0.006);
    }
    for (const s of [-1, 1]) {
      const a = mid + s * (n * 0.5 - 0.054);
      for (let k = 0; k < 4; k++) {
        const h = 0.225 + k * 0.113,
          b = z + 0.45 - 0.301 * k;
        slab(a, h * 0.44, b, 0.26, h, 0.316, 0x9b5e48, 0.052);
        slab(a, h - 0.029, b, 0.283, 0.094, 0.338, 0xe3aa72, 0.035);
      }
      for (const d of [-1, 1]) {
        const b = z + d * 0.472,
          h = d === 1 ? 0.602 : 1.01;
        stem(
          [
            [a, 0.1, b],
            [a, h, b],
          ],
          [0.097, 0.072],
          trunk,
          8,
        );
        for (const [dy, r, c] of [
          [-0.18, 0.088, ochre],
          [-0.055, 0.109, teal],
          [0, 0.102, brass],
        ])
          stem(
            [
              [a, h + dy - 0.043, b],
              [a, h + dy + 0.016, b],
            ],
            r,
            c,
            8,
          );
        lump(a, h + 0.005, b, 0.101, 0.081, 0.101, ivory, 7);
      }
      stem(
        [
          [a, 0.513, z + 0.469],
          [a, 0.917, z - 0.47],
        ],
        0.05,
        cedar,
        8,
      );
      stem(
        [
          [a, 0.534, z + 0.469],
          [a, 0.943, z - 0.47],
        ],
        0.027,
        ochre,
      );
      tuft(a + 0.062 * s, 0.06, z + 0.54, 0.29, pick([moss, 0xd19431]));
    }
  }
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) if (tile(x, z) === 0xaf) steps(x, z, tile(x + 1, z) === 0xcf ? 2 : 1);

  // The smaller jump banks have open ends and exposed roots. They should
  // read as one-way ledges, distinctly lower than the mountain terraces.
  function ledge(x, z) {
    const isLedge = (a, b) => tile(a, b) >= 0x32c && tile(a, b) <= 0x343;
    const e = tile(x, z);
    const alongX = [0x339, 0x338, 0x33a, 0x331, 0x330, 0x33d].includes(e);
    const dir = e === 0x33c || e === 0x330 || e === 0x343 ? -1 : 1;
    const d = alongX ? 1 : 0,
      f = 1 - d;
    for (let i = 0; i < 3; i++) {
      const a = x + d * (i - 1) * 0.333,
        b = z + f * (i - 1) * 0.333,
        h = range(0.29, 0.415);
      const r = range(0.255, 0.335);
      lump(a, -0.047, b, d ? r : 0.328, h + 0.072, f ? r : 0.322, pick([0x914f39, 0xb5713c, 0x8a5b43]), 7);
      lump(
        a - 0.061 * f * dir,
        h - 0.064,
        b - 0.051 * d,
        d ? r : 0.33,
        0.158,
        f ? r : 0.28,
        pick([moss, 0x8eac3a, 0x799b32]),
        7,
      );
      if (random() < 0.49) tuft(a, h + 0.012, b, 0.205, 0x96bc43);
    }
    if (isLedge(x + f * dir, z + d)) {
      lump(x + 0.33 * f * dir, 0.016, z + 0.33 * d, 0.32, 0.39, 0.32, 0x956040);
      tuft(x + 0.33 * f * dir, 0.354, z + 0.33 * d, 0.267, mint);
    }
  }
  for (let z = 34; z < 54; z++)
    for (let x = 13; x < 33; x++) {
      at(x, z);
      const id = tile(x, z);
      if (id >= 0x32c && id <= 0x343) aside([patches], () => ledge(x, z));
    }
  for (const [x, z, r] of [
    [27, 20, 0.465],
    [15, 42, 0.48],
    [20, 57, 0.473],
    [29, 47, 0.46],
  ]) {
    at(x, z);
    lump(x, -0.061, z, r, r * 1.62, r * 0.86, 0x957662, 8, 0.08);
    lump(x + 0.09, r * 1.06, z, r * 0.67, r * 0.55, r * 0.48, 0xc4a474, 7);
    tuft(x - 0.24, 0.04, z + 0.24, 0.29, moss);
  }

  // Autumn maples. Each bough ends in several overlapping, scalloped fans
  // with a wine-coloured underside and sprays of folded leaves in the sun.
  const scarlet = [0x6b283d, 0xbc3630, 0xec5224, 0xff9d35];
  const amber = [0x853835, 0xdb5e1c, 0xf69c1c, 0xffda53];
  const pear = [0x415333, 0x89982f, 0xc7bb2b, 0xffdb50];
  const fern = [0x174b48, 0x31704a, 0x6fa636, 0xbcd54c];
  function spray(x, y, z, r, palette) {
    const [dark, mid, body, tip] = palette,
      n = 10;
    const phase = random() * tau;
    const edge = Array.from({ length: n }, (_, i) => {
      const a = phase + (tau * i) / n,
        f = range(0.77, 1.17);
      return [f * cos(a), f * sin(a), jitter(0.16), random()];
    });
    let last;
    for (const [h, s, c] of [
      [-0.57, 0.28, dark],
      [-0.28, 0.92, mid],
      [0.04, 1, body],
      [0.38, 0.68, tip],
    ]) {
      const row = edge.map(([a, b, e, l]) =>
        v(x + a * s * r, y + (h + e) * r, z + b * s * r, c, 0.69 + 0.36 * l + 0.17 * a),
      );
      if (last) join(last, row);
      else cap([...row].reverse(), v(x, y - r * 0.63, z, dark));
      last = row;
    }
    cap(last, v(x + 0.08 * r, y + 0.58 * r, z, tip, 1.16));
    for (let i = 0; i < 17; i++) {
      const a = i * 2.4 + phase,
        t = i < 9 ? 0.78 : range(0.23, 0.74);
      const u = x + r * cos(a) * t,
        b = z + r * sin(a) * t,
        h = y + r * (0.58 - t * 0.7 + jitter(0.13));
      const c = mix(body, t > 0.73 ? mid : tip, random());
      for (const side of [-1, 1])
        leaf(
          u,
          h,
          b,
          a + side * 0.44,
          r * range(0.28, 0.58),
          r * jitter(0.26),
          r * 0.133,
          light(c, range(0.78, 1.3)),
          0.13 * r,
        );
    }
  }
  function fallen(x, y, z, s, c) {
    const a = random() * tau;
    for (let i = -1; i <= 1; i++)
      leaf(x, y, z, a + 0.94 * i, s * (1 - 0.34 * abs(i)), range(0.009, 0.034), 0.27 * s, c, 0.006);
  }
  function maple(x, y, z, s, palette, twin = false) {
    at(x, z);
    const phase = random() * tau;
    for (let i = 0; i < 7; i++) {
      const a = phase + i * 2.4,
        u = s * cos(a),
        b = s * sin(a);
      stem(
        [
          [x, 0.59 * s + y, z],
          [x + u * 0.24, y + 0.139 * s, z + 0.22 * b],
          [x + 0.49 * u, y - 0.029, z + 0.42 * b],
        ],
        [0.123 * s, 0.105 * s, 0.026 * s],
        trunk,
        5,
      );
    }
    stem(
      [
        [x, y - 0.145, z],
        [x - 0.083 * s, y + 0.67 * s, z],
        [x + 0.106 * s, y + 1.32 * s, z - 0.061 * s],
        [x - 0.145 * s, y + 2.03 * s, z],
      ],
      [0.267 * s, 0.193 * s, 0.148 * s, 0.059 * s],
      0x683035,
      9,
    );
    const lift = y < 0.08 ? max(0, 2.04 - s * 1.27) + (twin ? 0.29 : 0) : 0;
    for (let i = 0; i < 8; i++) {
      const a = phase + i * 2.39,
        r = s * range(0.67, 0.96) * (1 - 0.064 * i);
      const u = r * cos(a),
        b = r * sin(a),
        h = lift + s * (1.45 + 0.127 * i + jitter(0.11));
      stem(
        [
          [x, y + 0.91 * s, z],
          [x + u * 0.71, y + h - 0.24 * s, z + b * 0.66],
          [x + u, y + h, z + b],
        ],
        [0.108 * s, 0.061 * s, 0.018 * s],
        i % 2 ? 0x853934 : trunk,
      );
      spray(x + u, y + h, z + b, range(0.594, 0.83) * s, palette);
    }
    spray(x, y + lift + 2.61 * s, z, s * 0.73, palette);
    if (!twin && y < 0.1) {
      for (let i = 0; i < 14; i++) {
        const a = i * 2.4,
          r = range(0.23, 1.68) * s,
          b = x + r * cos(a),
          d = z + r * sin(a);
        if (!wet(round(b), round(d))) fallen(b, 0.027, d, range(0.066, 0.145), pick(palette.slice(1)));
      }
    }
  }
  // Let the forest follow the clipped edge of the shelf above the lake.
  // The thin peninsula beside Kai and the Energy Powder stays low.
  const grove = [];
  for (const [x, z, s, c] of [
    [1.3, 2.5, 1.42, amber],
    [3.1, 0.7, 1.32, scarlet],
    [6.4, 0.1, 1.26, pear],
    [9.45, 0.05, 1.38, scarlet],
    [13.5, 0.26, 1.1, amber],
    [4.9, 13.4, 1.04, amber],
    [14.65, 14.48, 0.76, pear],
    [17.9, 18.22, 0.68, scarlet],
    [2.34, 21.02, 1.12, amber],
    [5.6, 21.71, 1.1, scarlet],
    [32.7, 3.29, 1.02, amber],
    [35.66, 3.22, 1.19, scarlet],
    [38.67, 3.26, 1.07, pear],
    [30.16, 17.25, 0.71, amber],
    [33.74, 18.37, 1.01, scarlet],
    [37.71, 17.23, 1.03, amber],
    [34.54, 21.48, 1.33, amber],
    [38.6, 22, 1.26, pear],
    [31.84, 24.47, 1.03, scarlet],
    [35.34, 25.32, 1, scarlet],
    [35.7, 29, 1.26, amber],
    [34.1, 33, 0.99, scarlet],
  ]) {
    const y = wall(round(x), round(z)) ? crown(round((x + 0.5) * 3), round((z + 0.5) * 3)).h - 0.12 : 0;
    maple(x, y, z, s, c);
    grove.push([x, z]);
  }
  for (let z = 0; z <= 26; z++)
    for (let x = 0; x < width; x++) {
      const id = tile(x, z);
      if (
        !solid(x, z) ||
        ![0x206, 0x20e, 0x20f, 0x26b, 0x26c, 0x273, 0x274, 0x2c2, 0x2c3, 0x2ca, 0x2cb, 0x2ce, 0x2cf].includes(
          id,
        )
      )
        continue;
      at(x, z);
      const near = grove.reduce((d, [i, j]) => min(d, hypot(i - x, j - z)), 9);
      if (near > 2.1 && z !== 1 && inset(x, z, solid, 2) > 1.26) {
        tree(x + jitter(0.12), z + jitter(0.14), range(0.62, 0.73));
        grove.push([x, z]);
      }
      const c = pick([fern, pear, amber, fern]);
      lump(x, 0.002, z, 0.651, range(0.52, 0.83), 0.59, c[1], 8);
      for (let j = 0; j < 3; j++) {
        const a = x + jitter(0.234),
          b = z + jitter(0.234);
        tuft(a, 0.19, b, range(0.34, 0.59), pick(c.slice(1)), 10);
        if (j === 0 || (near > 1.5 && j === 1)) spray(a, range(0.55, 0.85), b, range(0.37, 0.59), c);
      }
    }
  // Carry the canopy above the north rim beyond the high field camera.
  for (let i = 0; i < 17; i++) tree(0.26 + i * 2.44, -3.45 + jitter(0.35), range(1.06, 1.52));
  for (const [x, z] of [
    [16, 0],
    [22, 0],
    [23, 0],
    [24, 0],
    [22, 1],
    [23, 1],
    [3, 6],
  ]) {
    at(x, z);
    lump(x, -0.14, z, 0.601, 0.998, 0.564, 0x97604a);
    tuft(x, 0.68, z, 0.474, 0x879b39);
  }
  // The two adjacent Secret Power interactions share one island tree.
  // Its roots frame two separate knots on the front of the trunks.
  for (const [x, s] of [
    [11, -1],
    [12, 1],
  ]) {
    maple(x, 0, 27, 1.14, s < 0 ? scarlet : amber, true);
    stem(
      [
        [x, 0.35, 27.2],
        [x, 0.88, 27.256],
        [x + 0.15 * s, 1.45, 27.1],
      ],
      [0.217, 0.239, 0.146],
      0x874336,
      9,
    );
    for (const [r, z, c] of [
      [0.183, 27.431, ochre],
      [0.137, 27.477, ink],
    ])
      stem(
        [
          [x, 0.742, z - 0.06],
          [x, 0.742, z],
        ],
        r,
        c,
        10,
      );
  }
  for (const [x, z] of [
    [10.15, 27.05],
    [12.13, 28.03],
    [13.09, 26.98],
    [11.64, 25.51],
    [18.6, 33.84],
    [16.06, 38.49],
    [24.92, 40.45],
    [27.86, 43.78],
    [26.27, 37.44],
    [29.06, 37.61],
    [16, 46.8],
    [23.47, 47.63],
    [21.65, 13.13],
    [28.32, 8.1],
  ]) {
    at(x, z);
    for (let i = 0; i < 32; i++) {
      const a = x + jitter(0.56),
        b = z + jitter(0.33);
      if (wet(round(a), round(b))) continue;
      tuft(a, 0.018, b, range(0.106, 0.23), pick([0x6fa938, moss, 0x4e8535]), 5);
      flower(a, b, pick([0xff795c, 0xffb42b, 0xffe18a, 0xfff4de]));
    }
  }
  // Low foliage on the flanks leaves the trainers' sight lines open.
  for (const [x, z, s, c] of [
    [5, 24, 1, amber],
    [5, 32, 1.08, pear],
    [8, 36, 1.19, scarlet],
    [8, 40, 0.86, amber],
    [35, 40, 1.37, amber],
    [35, 45, 1, scarlet],
    [36, 51, 1.13, pear],
    [32, 49, 0.84, amber],
    [9, 45, 0.87, scarlet],
    [4, 53, 1.14, amber],
    [10, 55, 0.96, scarlet],
    [17, 54, 0.69, amber],
    [20, 62, 0.72, scarlet],
    [23, 62, 0.53, pear],
    [33, 61, 0.91, scarlet],
    [35, 69, 1.38, amber],
    [6, 61, 0.95, scarlet],
    [4, 65, 1.3, amber],
    [6, 71, 0.87, pear],
    [16, 67, 0.78, amber],
    [16, 73, 0.94, scarlet],
    [27, 67, 0.73, pear],
    [22, 74, 0.74, amber],
    [33, 75, 0.85, scarlet],
  ]) {
    if (!wall(x, z)) continue;
    const p = crown(x * 3 + 1, z * 3 + 1);
    maple(p.x, p.h - 0.18, p.z, s, c);
  }

  // Chambered ammonites, carved in relief. The same shell turns up on
  // the collector's bracket sign and in the ochre cuts below the lake.
  function shell(x, y, z, s) {
    const coil = [],
      r = [];
    const small = s < 0.18,
      N = small ? 14 : 40;
    for (let i = 0; i <= N; i++) {
      const t = small ? 0.32 + (0.68 * i) / N : i / N,
        a = t * PI * 3.88 - 0.91,
        k = s * (0.053 + 0.71 * t * t);
      const u = x + k * cos(a),
        b = y + k * sin(a);
      coil.push([u, b, z + 0.034 * s]);
      r.push(k * 0.315 + 0.016 * s);
      if (!small && i > 20 && !(i % 2)) {
        const d = 0.26 * k;
        stem(
          [
            [u - d * cos(a + 0.32), b - d * sin(a + 0.32), z + 0.207 * k],
            [u, b, z + 0.424 * k],
            [u + d * cos(a - 0.31), b + d * sin(a - 0.31), z + 0.21 * k],
          ],
          [0.038 * s, 0.051 * s, 0.029 * s],
          ivory,
          5,
        );
      }
    }
    stem(coil, r, 0xe2a45d, small ? 5 : 8);
  }
  function disc(x, y, z, r, depth, c) {
    stem(
      [
        [x, y, z - depth],
        [x, y, z],
      ],
      r,
      c,
      20,
    );
  }
  // The ash farm has no solid fences. Thin ridges of soil and cotyledons
  // leave every furrow traversable on the way to Fallarbor.
  for (const x of [33.5, 37.5])
    for (const z of [6.5, 12.5]) {
      at(x, z);
      for (let i = 0; i < 7; i++) {
        const b = z + (i - 3) * 0.525;
        let last;
        for (let j = 0; j <= 14; j++) {
          const u = x + (j - 7) * 0.251;
          const fade = min(1, j * 0.69, (14 - j) * 0.69);
          const row = [
            [-0.298, 0.017, 0xa17467],
            [-0.214, 0.033, 0x73494b],
            [-0.071, 0.078, 0x966055],
            [0.081, 0.082, 0xa56d58],
            [0.252, 0.029, 0x68444d],
            [0.292, 0.017, 0x8b5654],
          ].map(([d, h, c]) =>
            v(
              u + jitter(0.036),
              0.016 + fade * (h - 0.016 + jitter(0.012)),
              b + d + jitter(0.034),
              c,
              range(0.83, 1.13),
            ),
          );
          if (last) for (let k = 1; k < row.length; k++) quad(last[k - 1], last[k], row[k], row[k - 1]);
          last = row;
        }
        for (let j = 0; j < 9; j++) {
          const a = x + (j - 4) * 0.367 + jitter(0.085),
            t = b + jitter(0.061);
          if (random() < 0.58 - 0.21 * cos(j * 2.5 - i)) {
            const h = range(0.09, 0.26);
            const c = pick([mint, 0x84bb41, 0x6eaf38]);
            for (let k = 0; k < 4; k++)
              leaf(a, 0.068, t, j + k * 2.4, h * 0.67, h * range(0.56, 1.15), h * 0.28, c, h * 0.27);
          } else flake(a, 0.088, t, 0.072, 0.041, 0x70473f);
        }
      }
    }
  for (let i = 0; i < 5; i++) {
    at(31.5, 42 + i);
    const z = 42 + i;
    for (let j = 0; j < 7; j++) {
      const x = 30.92 + j * 0.183;
      lump(x, -0.031, z, 0.14, range(0.071, 0.1), 0.666, 0x885045, 7);
    }
  }
  // Seedheads in the lee of the ridges. Drifts soften both sides of the
  // path without suggesting encounter grass on volcanic soil.
  for (const [x, z, rx, rz] of [
    [7.89, 7.21, 0.7, 1.43],
    [16.25, 6.13, 1.46, 0.41],
    [23.36, 6.96, 0.86, 1.09],
    [27.72, 6.48, 0.77, 0.42],
    [31.48, 8.24, 0.36, 0.91],
    [30.94, 10.83, 0.54, 0.27],
    [33.22, 15.52, 2.73, 0.53],
    [29.1, 13.81, 1.62, 0.61],
    [31.62, 14.39, 1.04, 0.67],
    [22.66, 13.35, 1.5, 0.63],
    [18.93, 10.28, 0.58, 0.34],
    [15.09, 16.24, 1.38, 0.56],
    [19.06, 17.04, 0.62, 0.22],
    [22.36, 19.4, 0.47, 0.96],
    [24.12, 20.06, 1.16, 0.41],
    [29.29, 18.89, 0.63, 1.19],
    [17.13, 20.55, 0.98, 0.37],
    [8.13, 14.32, 0.53, 0.83],
  ]) {
    at(x, z);
    for (let i = 0; i < 100 * rx * rz; i++) {
      const a = i * 2.4,
        r = sqrt(random()),
        u = x + rx * r * cos(a),
        b = z + rz * r * sin(a);
      if (wet(round(u), round(b)) || solid(round(u), round(b))) continue;
      const c = pick([0xbc792f, 0x928038, 0x85963f, 0xb6a344]);
      const h = range(0.126, 0.298) * (1.12 - 0.48 * r);
      tuft(u, 0.014, b, h, c, 6);
      if (random() < 0.15) {
        const t = h * 1.23;
        stem(
          [
            [u, 0.017, b],
            [u + 0.085, t, b],
          ],
          0.008,
          moss,
          4,
        );
        stem(
          [
            [u + 0.085, t - 0.012, b],
            [u + 0.146, t + 0.095, b],
          ],
          [0.031, 0.006],
          0xffda79,
          5,
        );
      }
      if (random() < 0.25) flower(u, b, pick([0xffda65, 0xff9c46, 0xffeed3]));
    }
  }

  function porch(x, z) {
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 4; j++)
        slab(
          x + (j - 1.5) * 0.394,
          0.031,
          z + 0.31 + i * 0.292,
          0.382,
          0.073,
          0.279,
          pick([0xf0c486, 0xc0805b, 0xe6ad79]),
          0.034,
          jitter(0.03),
        );
  }
  function collector(x, z) {
    // A copper bracket supports a gilded shell on the fossil workshop.
    // Narrow storage lean-to over the easternmost solid column. Its
    // stepped copper drip edge joins the lower part of the clay roof.
    const a = x + 1.81;
    for (let i = 0; i < 4; i++) {
      const X = x - 1 + i;
      lump(X, -0.037, z - 3, 0.611, 1.36, 0.533, 0xa85c3d, 7);
      tuft(X, 1.12, z - 3, 0.445, pick([moss, 0xd2b32c]));
    }
    for (let i = 0; i < 3; i++) {
      slab(x + 2, 0.57, z - 2.12 + i * 0.692, 0.812, 1.14, 0.72, 0x774239);
      for (let j = 0; j < 5; j++) {
        const u = x + 2.12 + j * 0.05;
        slab(u, 1.147 + j * 0.035, z - 2.12 + i * 0.692, 0.394, 0.11, 0.77, 0x378685);
      }
    }
    stem(
      [
        [a, 0.033, z + 0.23],
        [a, 2.04, z + 0.23],
      ],
      [0.086, 0.075],
      trunk,
      8,
    );
    stem(
      [
        [a - 0.71, 1.96, z + 0.23],
        [a + 0.48, 1.96, z + 0.23],
      ],
      0.06,
      cedar,
    );
    stem(
      [
        [a, 1.64, z + 0.23],
        [a + 0.33, 1.96, z + 0.23],
      ],
      0.044,
      ochre,
    );
    for (const d of [-0.19, 0.19])
      stem(
        [
          [a + d, 1.95, z + 0.27],
          [a + d, 1.56, z + 0.3],
        ],
        0.024,
        brass,
      );
    disc(a, 1.41, z + 0.31, 0.416, 0.113, brass);
    disc(a, 1.41, z + 0.335, 0.364, 0.036, pine);
    shell(a, 1.43, z + 0.36, 0.367);
    for (const [dx, h] of [
      [-0.46, 0.38],
      [0.36, 0.56],
    ]) {
      const u = a + dx;
      slab(u, h * 0.5, z + 0.195, 0.43, h, 0.45, 0x985536);
      for (const dy of [0.034, h - 0.033]) slab(u, dy, z + 0.195, 0.465, 0.066, 0.489, ochre);
      for (const s of [-1, 1]) slab(u + s * 0.176, h * 0.5, z + 0.43, 0.039, h, 0.034, trunk);
      lump(u, h, z + 0.209, 0.21, 0.239, 0.18, 0xb38d70);
      shell(u, h + 0.112, z + 0.384, 0.106);
    }
    stem(
      [
        [x - 1, 0.04, z + 0.37],
        [x - 0.74, 1.13, z + 0.23],
      ],
      0.037,
      cedar,
    );
    stem(
      [
        [x - 1.08, 0.925, z + 0.282],
        [x - 0.769, 1.059, z + 0.267],
        [x - 0.453, 1.056, z + 0.26],
      ],
      [0.009, 0.071, 0.014],
      0x384454,
    );
  }
  function lanette(x, z) {
    // A small enamel receiving dish above the west roof and a cable that
    // runs back to the relay box under the eave.
    // A glazed sunroom fills the east end of the five-tile foundation.
    const e = x + 1.68;
    slab(e, 0.309, z - 1.144, 1.402, 0.61, 2.974, 0x9f664c, 0.056);
    slab(e, 1.063, z - 1.144, 1.357, 1.043, 2.902, pine);
    for (let i = 0; i < 4; i++) {
      const u = e + (i - 1.5) * 0.315;
      slab(u, 1.12, z + 0.318, 0.271, 0.789, 0.067, 0x60afbb);
      slab(u, 1.318, z + 0.358, 0.262, 0.337, 0.028, 0x367c93);
      slab(u, 1.134, z + 0.372, 0.314, 0.029, 0.037, ivory);
      if (i < 3) slab(u + 0.157, 1.104, z + 0.372, 0.043, 0.91, 0.048, ochre);
    }
    for (let i = 0; i < 6; i++) {
      const b = z + 0.085 - 0.49 * i;
      slab(e + 0.684, 1.096, b, 0.041, 0.78, 0.431, 0x468499);
      slab(e + 0.707, 1.15, b, 0.039, 0.035, 0.487, ochre);
      for (let k = 0; k < 5; k++) {
        const u = e + 0.632 - k * 0.285;
        slab(u, 1.62 + 0.117 * k, b, 0.314, 0.134, 0.502, k % 2 ? 0x258589 : 0x3b9596);
        slab(u, 1.697 + 0.117 * k, b + 0.226, 0.318, 0.052, 0.052, 0x1b555d);
      }
    }
    for (const s of [-1, 1]) slab(e + s * 0.655, 0.888, z + 0.347, 0.091, 1.655, 0.115, cedar);
    slab(e, 0.619, z + 0.387, 1.489, 0.14, 0.137, ochre);
    const a = x - 1.96,
      b = z - 1.11;
    stem(
      [
        [a, 2.01, b],
        [a, 3.93, b],
      ],
      0.054,
      pine,
    );
    stem(
      [
        [a, 3.68, b],
        [a - 0.39, 3.37, b + 0.06],
        [a - 0.58, 2.3, b + 0.54],
        [a - 0.41, 1.8, z + 0.13],
      ],
      0.021,
      ink,
    );
    slab(a - 0.37, 1.64, z + 0.178, 0.275, 0.386, 0.172, teal);
    for (let k = 0; k < 3; k++) slab(a - 0.368, 1.542 + k * 0.08, z + 0.264, 0.157, 0.032, 0.024, ivory);
    let last;
    for (const [r, h, c] of [
      [0.06, 0, teal],
      [0.31, 0.054, 0x4a9596],
      [0.48, 0.17, ivory],
      [0.499, 0.213, 0xa4e6dd],
      [0.45, 0.213, teal],
      [0.264, 0.093, 0x86ced7],
      [0.038, 0.051, 0xe0f0df],
    ]) {
      const row = [];
      for (let i = 0; i < 20; i++) {
        const u = r * cos((tau * i) / 20),
          d = r * sin((tau * i) / 20);
        row.push(v(a + 0.8 * u - 0.6 * h, 3.85 + 0.6 * u + 0.8 * h, b + d, c));
      }
      if (last) join(last, row);
      last = row;
    }
    stem(
      [
        [a, 3.85, b],
        [a - 0.276, 4.218, b],
      ],
      0.027,
      pine,
    );
    lump(a - 0.28, 4.16, b, 0.08, 0.123, 0.082, brass);
    for (const u of [x - 1.79, x + 0.78, x + 1.58]) {
      const t = z + 0.244;
      stem(
        [
          [u, 0.035, t],
          [u, 0.363, t],
        ],
        [0.148, 0.214],
        0xba5037,
        9,
      );
      stem(
        [
          [u, 0.304, t],
          [u, 0.383, t],
        ],
        0.239,
        ochre,
        9,
      );
      tuft(u, 0.332, t, 0.402, moss, 16);
      for (let j = 0; j < 12; j++)
        lump(
          u + jitter(0.16),
          0.553 + jitter(0.091),
          t + jitter(0.136),
          0.066,
          0.103,
          0.065,
          pick([0xffb252, 0xff6855, 0xfffcd6]),
          5,
        );
    }
  }
  for (const { x, z, to } of map.warps)
    if (to === "20.0" || to === "20.2") {
      at(x, z);
      house(x, z, "home");
      porch(x, z);
      if (to === "20.0") collector(x, z);
      else lanette(x, z);
    }

  function portal(x, z, open) {
    at(x, z);
    // Recessed vault with the threshold exactly at the warp. Terra Cave
    // has two possible sites. Mark those as still-sealed split rock.
    const r = open ? 1.035 : 0.77,
      h = open ? 1.17 : 1.04;
    const arch = [
      [-r, 0.008],
      [-r * 0.982, h * 0.57],
    ];
    for (let i = 0; i <= 14; i++) {
      const a = PI - (i * PI) / 14;
      arch.push([r * cos(a) * (1 + 0.054 * sin(5 * a)), h + r * sin(a)]);
    }
    arch.push([r * 0.961, h * 0.54], [r, 0.008]);
    const center = v(x, 0.002, z - 0.39, open ? 0x13132b : 0x512f39);
    let last;
    const courses = open
      ? [
          [0.68, -0.332, 0x15182e],
          [0.76, -0.253, 0x272442],
          [0.84, -0.134, 0x303258],
          [0.9, -0.05, 0x4b435d],
          [0.94, 0.039, 0x6b5465],
          [1.12, 0.173, 0xa06454],
          [1.25, 0.121, 0xd38857],
          [1.45, -0.16, 0xc78359],
          [1.6, -0.63, 0xa26047],
        ]
      : [
          [0.59, -0.281, 0x532c38],
          [0.72, -0.174, 0x623f42],
          [0.98, 0.012, 0x9b5d42],
          [1.18, 0.058, 0xc08353],
          [1.37, -0.255, 0xa25337],
          [1.5, -0.71, 0xb96944],
        ];
    for (const [s, d, c] of courses) {
      const row = arch.map(([a, b], i) =>
        v(x + s * a, b * s, z + d + 0.029 * sin(i * 4), c, 1 + 0.158 * cos(i * 2.8)),
      );
      for (let i = 1; i < row.length; i++)
        if (last) quad(last[i - 1], row[i - 1], row[i], last[i]);
        else tri(center, row[i], row[i - 1]);
      last = row;
    }
    if (!open) {
      for (const s of [-1, 1]) {
        lump(x + s * 0.304, -0.087, z - 0.313, 0.395, 1.578, 0.284, 0xb06b4b, 7, s * 0.031);
        lump(x + s * 0.306, 1.14, z - 0.293, 0.428, 0.61, 0.315, 0xcb824c, 6);
      }
      stem(
        [
          [x + 0.02, 0.16, z - 0.041],
          [x - 0.066, 0.59, z - 0.027],
          [x + 0.09, 0.82, z - 0.04],
          [x - 0.047, 1.28, z - 0.017],
          [x + 0.02, 1.61, z - 0.009],
        ],
        [0.023, 0.055, 0.044, 0.056, 0.019],
        0x54333a,
      );
      return;
    }
    for (const s of [-1, 1]) {
      for (let j = 0; j < 4; j++) {
        const a = x + s * (1.153 - 0.044 * j);
        lump(
          a,
          0.447 * j - 0.079,
          z + 0.198,
          0.373,
          0.711,
          0.412,
          pick([0xb57966, 0x885966, 0xb27156]),
          7,
          -0.039 * s,
        );
      }
      for (let j = 0; j < 3; j++) {
        const a = x + s * (0.88 + 0.169 * j),
          b = z + 0.532 + jitter(0.068);
        const len = range(0.26, 0.59);
        stem(
          [
            [a, 0.055, b],
            [a + 0.077 * s, len, b],
            [a + 0.11 * s, len + 0.127, b],
          ],
          [0.094, 0.076, 0.005],
          j === 1 ? 0x51a6ad : 0x8fe2d5,
          5,
        );
      }
      tuft(x + s * 1.26, 0.123, z + 0.482, 0.454, 0x66954e);
    }
    for (let i = 0; i < 5; i++) {
      const a = x + (i - 2) * 0.403;
      lump(a, 2.064 - 0.113 * abs(2 - i), z - 0.013, 0.385, 0.697, 0.405, 0xc68055, 7, 0.075);
    }
    // A faceted, blue-green meteor set in the keystone.
    disc(x, 2.281, z + 0.382, 0.302, 0.093, 0x694344);
    for (let i = 0; i < 8; i++) {
      const p = (j) =>
        v(
          x + 0.212 * cos((j * PI) / 4),
          2.289 + 0.237 * sin((j * PI) / 4),
          z + 0.386,
          j % 2 ? 0x3a849a : 0x307283,
        );
      tri(p(i), p(i + 1), v(x + 0.045, 2.352, z + 0.527, 0xb7ffdf));
    }
    for (let j = 0; j < 5; j++) {
      const c = mix(0x443651, 0xba8563, j / 4);
      slab(x, 0.029, z - 0.299 + 0.237 * j, 1.72 - 0.048 * j, 0.066, 0.262, c, 0.02);
    }
  }
  for (const { x, z, to } of map.warps) if (to === "24.0" || to === "24.104") portal(x, z, to === "24.0");

  for (const { x, z } of map.signs) {
    const id = tile(x, z);
    if (id === 3) sign(x, z);
    if (id !== 0x208) continue;
    // Small, roughly square blind pockets identify the brown cave bases.
    at(x, z);
    lump(x, -0.052, z + 0.18, 0.466, 1.44, 0.354, 0xae6a45, 7);
    slab(x, 0.62, z + 0.524, 0.589, 0.685, 0.169, 0x804239, 0.078);
    slab(x, 0.608, z + 0.612, 0.458, 0.534, 0.056, 0x493243, 0.027);
    for (const s of [-1, 1]) lump(x + s * 0.327, 0.148, z + 0.482, 0.139, 0.792, 0.138, 0xe3995b, 6);
    lump(x, 0.87, z + 0.443, 0.46, 0.192, 0.236, 0xdd9657);
    tuft(x - 0.27, 0.058, z + 0.592, 0.234, 0xc2b738);
  }
  for (const [x, z, r] of [
    [13, 47, 0.41],
    [18, 48, 0.26],
    [27, 53, 0.44],
    [30, 56, 0.28],
    [23, 64, 0.5],
    [14, 66, 0.32],
    [21, 70, 0.4],
    [10, 68, 0.25],
    [29, 69, 0.28],
    [7.9, 32, 0.21],
    [28.98, 10.72, 0.361],
  ]) {
    at(x, z);
    // Eroded fragments in the trail, flush enough to walk across.
    for (let j = 0; j < 17; j++) {
      const t = j * 0.53,
        s = r * (0.14 + 0.045 * j);
      flake(
        x + s * cos(t),
        0.027,
        z + s * sin(t),
        s * 0.29,
        s * 0.225,
        pick([0xffda92, 0xf7c68b, 0xb26f4a]),
        0.012,
        t,
      );
    }
  }
  for (const [x, z] of [
    [6, 32],
    [33, 37],
    [10, 43],
    [13, 48],
    [16, 53],
    [23, 56],
    [27, 61],
    [17, 66],
    [27, 70],
    [11, 66],
  ]) {
    if (!wall(x, z)) continue;
    at(x, z);
    const s = range(0.26, 0.43);
    lump(x, -0.035, z + 0.215, s * 1.52, s * 3.53, s * 0.93, 0x8c5149, 8);
    disc(x, 1.62 * s, z + 0.495, s * 1.16, 0.133, 0x98593e);
    shell(x, 1.61 * s, z + 0.53, s);
  }
  for (let i = 0; i < 235; i++) {
    const a = i * 2.4,
      r = range(0.16, 1.73);
    const [cx, cz] = pick([
      [29, 7],
      [31, 10],
      [20.54, 12],
      [20, 18.61],
      [21.9, 23],
      [19.97, 29],
      [19, 32],
      [21.13, 34.75],
      [26.9, 38.11],
      [15.2, 48.23],
      [29.28, 58],
      [25.05, 68],
      [8, 65.53],
    ]);
    const x = cx + r * cos(a),
      z = cz + r * sin(a);
    at(x, z);
    const y = wet(round(x), round(z)) ? (abs(x - 20.5) < 2 ? 0.112 : 0.067) : 0.033;
    fallen(x, y, z, range(0.069, 0.151), pick([0xcd4524, 0xe89027, 0xdf6622, 0xfab82b]));
  }
  // Thin soil in a fracture supports stonecrop and tall, red seed spikes.
  // Root these in the actual cap vertices so the clumps sit on the rock
  // even when the terrace tapers down in front of a trainer.
  function stonecrop(x, y, z, s) {
    const c = pick([0x708a34, 0xc97e27, 0x89972e, 0x4c8443]);
    for (let j = 0; j < 6; j++) {
      const a = j * 2.4,
        t = s * range(0.19, 0.46);
      const u = x + t * cos(a),
        b = z + t * sin(a);
      lump(u, y - 0.171 * s, b, s * 0.395, s * 0.42, s * 0.372, light(c, range(0.65, 1)), 6);
      tuft(u, y + 0.12 * s, b, range(0.43, 0.86) * s, c, 7);
    }
    for (let j = 0; j < 3; j++) {
      const u = x + jitter(0.16),
        b = z + jitter(0.1),
        h = range(0.64, 1) * s;
      stem(
        [
          [u, y, b],
          [u + 0.061, y + h, b],
        ],
        0.012,
        moss,
        4,
      );
      stem(
        [
          [u + 0.046, y + h * 0.68, b],
          [u + 0.091, y + 1.135 * h, b],
        ],
        [0.074 * s, 0.015],
        j === 1 ? brass : 0xe55626,
        5,
      );
    }
  }
  for (const [x, z, s] of [
    [5, 6, 0.84],
    [6, 8, 0.57],
    [13, 9, 0.58],
    [20, 9, 0.73],
    [20, 6, 0.78],
    [23, 5, 0.71],
    [27, 5, 0.72],
    [6, 28, 1],
    [5, 33, 0.94],
    [11, 35, 0.61],
    [14, 40, 0.68],
    [14, 43, 0.53],
    [22, 38, 0.54],
    [24, 41, 0.71],
    [33, 35, 0.96],
    [33, 40, 0.73],
    [33, 45, 0.67],
    [31, 48, 0.91],
    [28, 49, 0.57],
    [28, 53, 0.75],
    [32, 55, 0.71],
    [33, 59, 0.73],
    [33, 63, 0.81],
    [32, 65, 0.93],
    [31, 70, 0.69],
    [31, 73, 0.8],
    [24, 54, 0.87],
    [20, 49, 0.57],
    [13, 51, 0.91],
    [16, 54, 0.81],
    [18, 56, 0.62],
    [17, 61, 0.58],
    [21, 61, 0.62],
    [24, 62, 0.48],
    [26, 61, 0.47],
    [27, 58, 0.42],
    [27, 63, 0.64],
    [26, 66, 0.78],
    [27, 68, 0.41],
    [27, 71, 0.57],
    [23, 71, 0.55],
    [20, 67, 0.62],
    [17, 69, 0.73],
    [21, 66, 0.4],
    [16, 69, 0.78],
    [15, 72, 0.75],
    [12, 67, 0.51],
    [11, 65, 0.5],
    [7, 68, 0.67],
    [7, 70, 0.65],
    [6, 65, 0.61],
    [7, 63, 0.62],
    [10, 63, 0.82],
    [9, 62, 0.78],
    [11, 61, 0.52],
    [13, 58, 0.73],
    [10, 55, 0.86],
    [7, 52, 0.89],
    [4, 49, 0.84],
    [8, 47, 0.64],
    [11, 46, 0.68],
    [11, 42, 0.73],
  ]) {
    if (!wall(x, z)) continue;
    at(x, z);
    const p = crown(x * 3 + 1, z * 3 + 2);
    stonecrop(p.x, p.h - 0.078, p.z, s);
  }
  for (const [x, z, s] of [
    [6.42, 63.47, 0.58],
    [9.46, 63.51, 0.49],
    [12.6, 69.43, 0.38],
    [15.39, 67.37, 0.35],
    [23.58, 69.19, 0.38],
    [27.49, 71.53, 0.34],
    [26.63, 57.1, 0.32],
    [31.57, 55.14, 0.41],
    [13.52, 48.61, 0.42],
    [23.6, 56.3, 0.49],
    [27.14, 62.49, 0.39],
    [12.67, 65.19, 0.43],
    [30.51, 65.74, 0.42],
    [5.45, 50.54, 0.41],
  ]) {
    at(x, z);
    stonecrop(x, 0.026, z, s);
  }
  const material = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.91 });
  for (const [key, { pos, rgb, index }] of patches) {
    if (!index.length) continue;
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
    g.setIndex(index);
    g.computeVertexNormals();
    const mesh = new T.Mesh(g, material);
    mesh.name = "Route 114 • " + key;
    root.add(mesh);
  }
}
