// Route 106. The northern passage meets Route 105 at x=0..39. Dewford
// starts at (60,20), with the entrance to Briney's channel at (72,19).
export const name = "Route 106";
export const actors = { 1: 3, 2: 1, 3: 2, 4: 2 };

// Water, beach and banks are drawn by shoreline.mjs.
export const shore = { kind: "beach" };

export default function route106(brush, lay) {
  const { T, root, map, random } = brush;
  const { abs, cos, sin, hypot, floor, min, max, PI } = Math;
  const tau = 2 * PI;
  const range = (a, b) => a + random() * (b - a);
  const pick = (a) => a[floor(random() * a.length)];
  const smooth = T.MathUtils.smoothstep;
  const palette = new Map();
  function color(c) {
    if (c.isColor) return c;
    if (!palette.has(c)) palette.set(c, new T.Color(c));
    return palette.get(c);
  }
  const mix = (a, b, k) => color(a).clone().lerp(color(b), k);
  const ivory = 0xffefba,
    foam = 0xf4fff4,
    lagoon = 0x6ee3d6;
  const hibiscus = 0xfd5141,
    gold = 0xffb632,
    jade = 0x167867;

  // Index within the same five-tile patches the field renderer culls.
  // Keep pigment strokes with the ground so they receive but don't cast shadows.
  const patches = new Map();
  let patch;
  function at(x, z, ground = false) {
    // Combine distant, low-density sea patches into larger horizon pieces.
    const offMap = x < -0.5 || x >= map.width - 0.5 || z < -0.5 || z >= map.height - 0.5;
    const size = ground && offMap ? 20 : 5;
    const key = [floor((x + 0.5) / size), floor((z + 0.5) / size), size, +ground].join();
    if (!patches.has(key)) patches.set(key, { pos: [], colors: [], indices: [], ground });
    patch = patches.get(key);
  }
  const next = () => patch.pos.length / 3;
  function vertex(x, y, z, c, l = 1) {
    const { r, g, b } = color(c);
    patch.colors.push(r * l, g * l, b * l);
    return patch.pos.push(x, y, z) / 3 - 1;
  }
  const tri = (a, b, c) => patch.indices.push(a, b, c);
  const quad = (a, b, c, d) => patch.indices.push(a, b, c, a, c, d);
  function join(a, b, n) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      quad(a + i, b + i, b + j, a + j);
    }
  }

  // Eroded contours share fractures from the tideline to the upper lip.
  // Each profile gives height, radius and mineral tint, bottom to top.
  const faces = [];
  function rock(x, y, z, w, h, d, rows, n = 9, rough = 0.15, lean = 0) {
    const phase = random() * tau;
    const large = w > 0.38;
    const rim = Array.from({ length: n }, (_, i) => {
      const a = phase + (tau * (i + range(-0.16, 0.16))) / n;
      const s = range(1 - rough, 1 + rough);
      const k = large ? 1 + 0.086 * cos(a * 4 + phase) : 1;
      return [s * cos(a) * k, s * sin(a) * k, range(-0.38, 0.38) * rough, range(0.74, 1.17)];
    });
    // Pull the wet feet, pebbles and stone tips back from the turn into
    // Dewford. Both walls have a shoulder beyond the traversable tile.
    const east = x > 72.5 && x < 75 && z > 7.5;
    const north = x > 70 && z < 7.5;
    function rimPoint(px, py, pz, c, light) {
      if (east && px < 73.1) px = 73.1 + 0.36 * (px - 73.1);
      if (north && pz > 7) pz = 7 + 0.36 * (pz - 7);
      return vertex(px, py, pz, c, light);
    }
    let prev;
    for (const [v, r, c] of rows) {
      const start = next();
      for (const [u, t, dy, light] of rim) {
        const tilt = large ? 0.109 * u * cos(phase) + 0.079 * t * sin(phase) : 0;
        const scale = large ? r * (1 + 0.059 * sin(7 * u + 3 * v + phase)) : r;
        rimPoint(x + w * scale * u + lean * v, y + h * (v + (dy + tilt) * r), z + d * scale * t, c, light);
      }
      if (prev !== undefined) {
        join(prev, start, n);
        if (w > 0.71 && h > 0.64 && v >= 0.38) faces.push({ patch, prev, start, n, c });
      }
      prev = start;
    }
    const [v, , c] = rows.at(-1);
    const peak = rimPoint(x + lean, y + h * (v + 0.035), z, c, 1.07);
    for (let i = 0; i < n; i++) tri(prev + i, peak, prev + ((i + 1) % n));
  }
  function pebble(x, y, z, w, h, d, c, n = 6) {
    rock(
      x,
      y - 0.38 * h,
      z,
      w,
      h * 1.38,
      d,
      [
        [0, 0.69, mix(c, 0x312840, 0.66)],
        [0.43, 1, c],
        [0.87, 0.58, mix(c, ivory, 0.14)],
      ],
      n,
    );
  }
  // Curved stems, rope and driftwood. Parallel-transport a section along the bend.
  function stem(path, radii, c, n = 6) {
    const p = path.map((a) => new T.Vector3(...a));
    const u = new T.Vector3(1, 0, 0);
    for (let i = 0; i < p.length; i++) {
      const dir = p[min(p.length - 1, i + 1)]
        .clone()
        .sub(p[max(0, i - 1)])
        .normalize();
      if (abs(dir.dot(u)) > 0.98) u.set(0, 0, 1);
      u.addScaledVector(dir, -dir.dot(u)).normalize();
      const v = u.clone().cross(dir),
        start = next();
      for (let j = 0; j < n; j++) {
        const a = (tau * j) / n;
        const t = p[i]
          .clone()
          .addScaledVector(u, radii[i] * cos(a))
          .addScaledVector(v, radii[i] * sin(a));
        vertex(t.x, t.y, t.z, Array.isArray(c) ? c[i] : c, 0.9 + 0.1 * cos(a));
      }
      if (i) join(start - n, start, n);
      if (i === p.length - 1) for (let k = 2; k < n; k++) tri(start, start + k, start + k - 1);
    }
  }

  // The first wet sand is on 11c. The inside turns at 13d/13e round
  // towards the sea, leaving a whole walkable tile along the back of the cape.
  const strand = new T.CatmullRomCurve3(
    [
      [26.53, 32],
      [26.12, 19.4],
      [26.16, 16.93],
      [26.72, 16.02],
      [28.06, 15.55],
      [28.38, 14.62],
      [28.67, 13.33],
      [30.25, 12.79],
      [31.56, 12.11],
      [33.32, 11.61],
      [36.91, 11.72],
      [39.32, 11.49],
      [40.92, 10.76],
      [44, 10.52],
      [48.11, 10.78],
      [51.7, 10.47],
      [54.88, 10.69],
      [56.39, 11.25],
      [59.34, 11.8],
      [60.63, 12.37],
      [63.78, 12.55],
      [65.29, 12.82],
      [65.92, 13.64],
      [66.31, 14.63],
      [68.28, 14.99],
      [69, 15.84],
      [69.37, 17.49],
      [70.89, 18.42],
      [71.38, 19.5],
      [71.42, 31],
    ].map(([x, z]) => new T.Vector3(x, 0, z)),
  );
  const shore = strand.getSpacedPoints(236);
  function beach(x, z) {
    if (x < 19 || x > 79 || z < 4) return -10;
    let closest = Infinity,
      side = 1;
    for (let i = 1; i < shore.length; i++) {
      const a = shore[i - 1],
        b = shore[i];
      const dx = b.x - a.x,
        dz = b.z - a.z,
        u = x - a.x,
        v = z - a.z;
      const t = min(1, max(0, (u * dx + v * dz) / (dx * dx + dz * dz)));
      const d = (u - t * dx) ** 2 + (v - t * dz) ** 2;
      if (d < closest) {
        closest = d;
        side = dx * v < dz * u ? -1 : 1;
      }
    }
    return side * Math.sqrt(closest);
  }
  const waves = (x, z) =>
    0.43 * sin(z * 3.6 + 0.71 * x + sin(x * 1.97)) +
    0.28 * sin(x * 2.13 - z * 1.31) +
    0.2 * cos(z * 8.3 + x * 2.4) +
    0.09 * sin(15 * z - 3 * x);
  const reefs = [];
  for (let z = 0; z < map.height; z++)
    for (let x = 0; x < map.width; x++) {
      const tile = map.tile(x, z);
      if (tile === 0x150 || tile === 0x175) reefs.push({ x: x + 0.5, z: z + 0.5, r: 1, low: tile === 0x150 });
      if (tile === 0x71 && !map.solid(x, z)) reefs.push({ x, z, r: 1.52 });
    }
  // Ambient color under the low dunes, the cliff toe and the beach rocks.
  function contact(x, z) {
    let d = 2;
    for (let j = max(11, floor(z) - 1); j <= min(19, floor(z) + 2); j++)
      for (let i = max(27, floor(x) - 1); i <= min(79, floor(x) + 2); i++) {
        if (!map.solid(i, j)) continue;
        d = min(d, hypot(x - i, z - j) - (map.tile(i, j) === 0xe2 ? 0.33 : 0.51));
      }
    return smooth(d, -0.08, 0.68);
  }
  function paint(x, z) {
    const w = waves(x, z),
      d = beach(x, z) + 0.055 * w;
    const bank = max(72.86 - x, 12.75 + 0.26 * sin(x * 2.1) - z, 90.8 - x - z);
    let depth = min(-d, bank);
    for (const p of reefs) {
      if (abs(p.x - x) > 6 || abs(p.z - z) > 6) continue;
      depth = min(depth, hypot(x - p.x, z - p.z) - p.r);
    }
    const current = sin(0.48 * x + 1.37 * sin(0.4 * z) + 0.24 * z) * 0.69 + 0.31 * cos(x * 0.93 - z * 1.2);
    const shelf = depth + 0.48 * w + 0.47 * current;
    const sea = mix(0x103e97, 0x197cce, 0.55 + 0.41 * current)
      .lerp(color(0x07a9c8), 1 - smooth(shelf, 0.43, 3.86))
      .lerp(color(0x5de1d4), 1 - smooth(shelf, 0.03, 1.73))
      .lerp(color(0xb3efcf), smooth(d, -1.05, 0.04));
    sea.multiplyScalar(0.98 + 0.19 * w);
    if (d < -0.21 && bank > 0.21) return sea;
    const light = contact(x, z);
    const dry = mix(0xefbd7d, 0xffe3a1, 0.55 + 0.22 * w + 0.16 * sin(x * 1.82 + z * 2.29));
    const sand = mix(0xcd8c5b, dry, smooth(d + 0.17 * w, -0.02, 0.88)).lerp(
      color(0x997660),
      (1 - light) * 0.49,
    );
    if (z > 15 && (x < 47.5 || (x > 53 && x < 62.5) || x > 73))
      sand.lerp(color(0x77a945), (1 - light) * smooth(z + w * 0.32, 15.7, 17.65));
    if (z > 20 && x > 38 && x < 60) sand.lerp(color(0x5b933f), smooth(z, 20, 21));
    return sea.lerp(
      sand.multiplyScalar((0.53 + 0.47 * light) * (1 + 0.052 * w)),
      smooth(max(d, -bank), -0.21, 0.14),
    );
  }

  // Taper reflected sky into little brush marks and split the larger
  // flashes at the crest. No displacement along the sailing route.
  const passage = (x, z, r) =>
    (abs(x - 22) < r && z <= 8) || (abs(z - 8) < r && x >= 22 && x <= 72) || (abs(x - 72) < r && z >= 8);
  function fleck(x, y, z, w, d, c, slope = 0) {
    if (y < 0.016 && passage(x, z, 0.18 + w)) return;
    const k = vertex(x - w, y, z - slope, c, 0.79);
    vertex(x - w * 0.24, y, z + d - 0.24 * slope, c);
    vertex(x + w, y, z + slope, c, 0.87);
    vertex(x + w * 0.34, y, z - d + 0.34 * slope, c, 1.12);
    quad(k, k + 1, k + 2, k + 3);
  }
  // Folded leaves have a raised, lighter midrib and a drooping tip.
  function leaf(x, y, z, a, len, rise, w, c, arch = 0.22) {
    const u = cos(a),
      v = sin(a);
    const base = vertex(x, y, z, c, 0.31);
    const end = vertex(x + u * len, y + rise, z + v * len, mix(c, 0xe2ee65, 0.29));
    function side(t) {
      return vertex(
        x + u * len * 0.48 - v * w * t,
        y + rise * 0.59 + arch * len - abs(t) * w * 0.55,
        z + v * len * 0.48 + u * w * t,
        c,
        1.15 - 0.31 * abs(t),
      );
    }
    const l = side(1),
      m = side(0),
      r = side(-1);
    tri(base, l, m);
    tri(l, end, m);
    tri(base, m, r);
    tri(m, end, r);
  }
  function bloom(x, y, z, r, c) {
    const phase = random() * tau;
    for (let j = 0; j < 5; j++) leaf(x, y, z, phase + (j * tau) / 5, r, r * 0.36, r * 0.43, c, 0.17);
    pebble(x, y + 0.48 * r, z, r * 0.24, r * 0.29, r * 0.24, gold, 5);
  }
  function flax(x, y, z, r, count = 9, flower) {
    const phase = random() * tau;
    for (let i = 0; i < count; i++) {
      const f = (i + 0.45) / count;
      const c = mix(pick([0x126657, 0x1a8c68, 0x397c41]), pick([0xc4d842, 0x8dd34e]), f);
      leaf(
        x,
        y,
        z,
        phase + i * 2.4,
        r * (1 - 0.74 * f),
        r * (0.11 + 0.89 * f),
        r * range(0.1, 0.21),
        c,
        0.32,
      );
    }
    if (flower) bloom(x, y + 0.88 * r, z, r * 0.38, flower);
  }
  // Ragged date-palm fronds. Each pair of leaflets follows a bent spine
  // and turns down independently. Leave a few cuts deep enough to see sky.
  function frond(x, y, z, a, len, lift, c) {
    const u = cos(a),
      v = sin(a),
      bend = range(-0.17, 0.17);
    function point(t, side, spread) {
      const s = sin(PI * t);
      const f = t + 0.14 * spread,
        off = t * t * bend + 0.213 * side * spread;
      return vertex(
        x + len * (u * f - v * off),
        y + len * (0.28 * s + t * lift - 0.15 * t * t - 0.113 * spread),
        z + len * (v * f + u * off),
        mix(c, 0xcfe65c, 0.32 * t),
        (0.47 + 0.62 * s + 0.4 * t) * (side ? 0.83 + side * 0.11 : 1.14),
      );
    }
    let mid = point(0, 0, 0);
    for (let j = 0; j < 9; j++) {
      const t = j / 9,
        b = (j + 1) / 9,
        end = point(b, 0, 0);
      for (const side of [-1, 1]) {
        const s = sin(PI * (t + 0.054)) ** 0.7 * range(0.84, 1.08);
        const p = point(t + range(0.001, 0.047), side, s);
        const q = point(b - 0.004, side, s * range(0.59, 0.99));
        if (side > 0) quad(mid, p, q, end);
        else quad(mid, end, q, p);
      }
      mid = end;
    }
  }
  function palm(x, y, z, size, lean) {
    at(x, z);
    const path = [],
      radii = [],
      tint = [];
    const curve = (t) => [x + lean * t * t, y + size * t, z + 0.14 * size * sin(3.74 * t)];
    for (let j = 0; j < 9; j++) {
      const r = size * (0.063 - (0.032 * j) / 9 + (j ? 0 : 0.043));
      path.push(curve(j / 9), curve((j + 0.84) / 9), curve((j + 0.93) / 9));
      radii.push(r * 0.87, r, r * 1.13);
      tint.push(0x784236, 0xb86d44, 0xe7a564);
    }
    stem(path, radii, tint, 8);
    const [u, h, v] = curve(0.97);
    const phase = tau * random();
    for (let i = 0; i < 12; i++) {
      const a = phase + i * 2.4,
        f = i / 12;
      frond(
        u,
        h,
        v,
        a,
        size * (0.67 - 0.24 * f) * range(0.85, 1.21),
        -0.31 + 0.98 * f,
        mix(pick([0x0d625a, 0x207451]), 0x8fcf38, f * f),
      );
    }
    for (let i = 0; i < 5; i++)
      pebble(
        u + size * 0.082 * cos(i * 1.26),
        h - size * 0.033,
        v + size * 0.08 * sin(i * 1.26),
        0.054 * size,
        0.075 * size,
        0.054 * size,
        pick([0x9a502e, 0xf09931, 0xcd7134]),
      );
  }

  // Cupped table corals grow from the inner face of the high stones.
  // A scalloped ivory lip rolls back over the darker fluted underside.
  function tableCoral(u, v, x, y, z, r, angle, tint) {
    const foot = vertex(u, y - 0.21, v, 0x833856);
    const n = 19;
    for (const [radius, lift, paint] of [
      [0.43, -0.08, 0xa73d55],
      [1, 0.14, tint],
      [0.98, 0.22, 0xffebbf],
      [0.81, 0.16, tint],
      [0.32, 0.04, 0xc44848],
    ]) {
      const start = next();
      for (let i = 0; i < n; i++) {
        const a = (tau * i) / n,
          b = a + angle;
        const l = radius * (1 + 0.11 * sin(3 * a) + 0.055 * cos(7 * a));
        vertex(
          x + r * l * cos(b),
          y + r * (lift + l * (0.22 * sin(a) + 0.09 * cos(5 * a))),
          z + 0.82 * r * l * sin(b),
          paint,
          0.89 + 0.14 * cos(8 * a),
        );
        if (start === foot + 1) tri(foot, start + i, start + ((i + 1) % n));
      }
      if (start > foot + 1) join(start - n, start, n);
    }
    const heart = vertex(x, y, z, 0x9d3845);
    for (let i = 0; i < n; i++) tri(heart - n + i, heart, heart - n + ((i + 1) % n));
  }
  const basalt = [
    [0, 0.94, 0x18425e],
    [0.25, 1, 0x305575],
    [0.54, 0.81, 0x587592],
    [0.62, 0.75, 0x9ec4c1],
    [0.68, 0.68, 0x496b80],
    [0.96, 0.34, 0x899eac],
  ];
  const copper = [
    [0, 0.92, 0x27465f],
    [0.19, 1, 0x523f53],
    [0.44, 0.82, 0x94564c],
    [0.48, 0.78, 0xd79672],
    [0.53, 0.76, 0xa36459],
    [0.87, 0.59, 0xca865f],
    [1, 0.37, 0xf0c694],
  ];
  for (const { x, z, r, low } of reefs) {
    const phase = random() * tau;
    at(x, z);
    if (r > 1) {
      // Three large tide pools have isolated, non-solid centers. Form a
      // horseshoe of high stones with a low spillway on the camera side.
      for (let j = 0; j < 10; j++) {
        const a = (j * tau) / 10,
          h = 0.78 - 0.36 * sin(a) + 0.17 * sin(3 * a + phase);
        const u = x + 1.01 * cos(a),
          v = z + sin(a);
        rock(u, -0.09, v, 0.54, h, 0.56, copper, 8, 0.12, 0.11 * cos(a));
        const ledge = x === 38 ? 9 : x < 20 ? 7 : 6;
        if (j === ledge) {
          const inward = -cos(a);
          tableCoral(u, v, u + 0.37 * inward, h * 0.79, v + 0.36, 0.39, phase, 0xff7751);
          tableCoral(u, v, u + 0.52 * inward, h * 0.54, v + 0.12, 0.28, phase + 1, 0xffab53);
          if (x > 20) tableCoral(u, v, u + 0.12 * inward, h * 0.59, v + 0.47, 0.22, phase - 1, 0xef5660);
        }
        if (j > 5) flax(u, h - 0.13, v, range(0.19, 0.48));
      }
      if (x === 38) rock(x + 1.87, -0.07, z - 0.55, 0.62, 0.95, 0.74, copper);
    } else {
      const h = low ? range(0.37, 0.62) : range(0.92, 1.43);
      const u = x + 0.16 * cos(phase),
        v = z + 0.11 * sin(phase);
      lay.stack({
        x: u,
        z: v,
        h: 1.2 * h,
        r: 0.74,
        warm: low ? 0.15 : 0.4,
        cap: !low && random() < 0.46 ? 0.9 : 0,
      });
    }
    if (r > 1)
      for (let j = 0; j < 6; j++) {
        const a = phase + (tau * j) / 6,
          s = range(0.13, 0.36);
        const u = x + r * 0.76 * cos(a),
          v = z + r * 0.72 * sin(a);
        rock(u, -0.052, v, s, s * range(0.79, 1.62), s * 0.9, low ? basalt : copper, 6);
        if (j % 2)
          for (let k = 0; k < 4; k++)
            pebble(
              u + 0.74 * s * cos(k),
              0.067,
              v + 0.64 * s * sin(k),
              0.047,
              0.062,
              0.044,
              pick([ivory, 0xe7a06b, 0xf8ceb1]),
              5,
            );
      }
  }

  // Granite Cave. Low scree follows the actual collision contour, with
  // larger tilted slabs set back from the single-file north beach.
  const granite = [
    [0, 0.97, 0x573947],
    [0.14, 1, 0x79535b],
    [0.23, 0.94, 0xaa705e],
    [0.28, 0.96, 0xe1a374],
    [0.33, 0.89, 0x875455],
    [0.59, 0.88, 0xb17661],
    [0.64, 0.87, 0xe8b78a],
    [0.7, 0.78, 0x945d54],
    [0.75, 0.81, 0xcca086],
    [0.91, 0.71, 0xc68b70],
    [0.98, 0.63, 0xe2ad86],
    [1, 0.39, 0xf1c48e],
  ];
  const cliff = (x, z) => {
    const id = map.tile(x, min(19, z));
    return z >= 12 && id < 0xe2 && map.solid(x, min(z, 19));
  };
  for (let z = 12; z < 25; z++)
    for (let x = 27; x <= 50; x++) {
      if (!cliff(x, z) || (abs(x - 48) <= 1 && z >= 15)) continue;
      at(x, z);
      const north = !cliff(x, z - 1);
      const edge = north || !cliff(x + 1, z) || !cliff(x - 1, z) || !cliff(x, z + 1);
      if (!edge) continue;
      const h = north ? range(0.39, 0.68) : range(0.73, 1.33);
      rock(x, -0.06, z, 0.6, h, 0.57, granite, 8, 0.13, range(-0.08, 0.08));
      for (let i = 0; i < 4; i++) {
        const a = random() * tau,
          k = range(0.12, 0.3);
        pebble(
          x + 0.51 * cos(a),
          -0.013,
          z + 0.51 * sin(a),
          k,
          0.74 * k,
          k * 0.94,
          pick([0xd89671, 0xaa7461, 0xe3b188]),
        );
      }
    }
  // The cleft between the last two shoulders is left open for the tunnel.
  for (const [x, z, w, h, d, lean] of [
    [29.1, 20.4, 2.5, 2.11, 2.58, 0.31],
    [31.6, 18.6, 2.05, 2.92, 3.31, 0.55],
    [32.2, 15.53, 1.87, 1.97, 1.83, 0.31],
    [33.77, 17.18, 2.21, 3.32, 3.21, 0.53],
    [35.14, 15.32, 2.52, 2.39, 2.28, 0.32],
    [35.2, 19.71, 3.2, 4.16, 3.12, -0.39],
    [38.2, 16.76, 2.36, 2.96, 2.94, -0.23],
    [38.02, 14.55, 2.18, 1.6, 1.42, 0.2],
    [39.3, 15.44, 1.74, 2.69, 1.61, 0.09],
    [40.6, 14.78, 1.46, 2.24, 1.97, 0.22],
    [40.97, 16.76, 1.57, 2.52, 1.56, -0.37],
    [42.64, 14.55, 2.71, 2.57, 2.24, 0.44],
    [43.32, 15.83, 2.18, 2.27, 1.34, -0.3],
    [44.85, 13.76, 2.02, 1.85, 1.77, -0.15],
    [45.33, 15.27, 1.51, 2.99, 1.7, 0.4],
    [46.59, 13.57, 2.03, 1.81, 1.71, -0.12],
    [47.64, 14.16, 1.93, 2.56, 1.27, -0.19],
    [49.23, 13.75, 1.32, 2.17, 1.83, -0.38],
    [46.52, 15.57, 0.99, 2.33, 1.09, -0.29],
    [49.59, 15.34, 0.94, 2.41, 1.18, 0.17],
    [50.21, 14.14, 0.48, 1.38, 1.4, -0.35],
  ]) {
    at(x, z);
    const start = next();
    rock(x, -0.082, z, w, h, d, granite, 13, 0.113, lean);
    // Rake the backs of the slabs away from the camera's ray to the player.
    for (let i = start * 3; i < patch.pos.length; i += 3) {
      const p = patch.pos,
        rear = x < 32 ? 14 : x < 40 ? 12 : 11;
      if (x >= 46 && z < 15) p[i + 2] = min(14.48, p[i + 2]);
      p[i + 1] = min(p[i + 1], 0.97 * (p[i + 2] - rear));
    }
    for (let j = 0; j < 5; j++) {
      const a = range(0, PI),
        f = range(0.08, 0.35);
      const u = x + lean + w * f * cos(a),
        v = z + d * f * sin(a);
      if (h > v - (x < 40 ? 12 : 11)) continue;
      flax(u, h - 0.21, v, range(0.21, 0.53), 7, j === 1 ? hibiscus : null);
    }
  }
  for (const [x, z, h] of [
    [30, 17.7, 2.2],
    [33, 20, 4.6],
    [36, 21.43, 4.9],
    [38, 19.7, 2.88],
  ]) {
    at(x, z);
    rock(x, -0.1, z, 1.67, h * 0.54, 1.66, granite, 11);
  }

  // The roof stops north of the warp's center. Looking up from (48,17)
  // one sees the underside of the brow, a dark return and a recessed floor.
  at(48, 15);
  const lip = [
    [-0.84, -0.04],
    [-0.88, 0.54],
    [-0.77, 1.23],
    [-0.57, 1.67],
    [-0.29, 1.91],
    [0.17, 1.98],
    [0.58, 1.76],
    [0.79, 1.42],
    [0.86, 0.83],
    [0.79, 0.37],
    [0.82, -0.04],
  ];
  const opening = 0x10162a;
  const center = vertex(48, 0.58, 14.62, opening);
  let prev;
  for (const [size, depth, c] of [
    [0.81, 14.7, opening],
    [0.88, 15.18, 0x1a2338],
    [0.97, 15.51, 0x3b3546],
    [1, 15.79, 0x543748],
    [1.045, 15.87, 0x936252],
    [1.19, 15.82, 0xe8ad78],
    [1.26, 15.77, 0xc07a5a],
    [1.42, 15.39, 0xf2c085],
    [1.39, 14.57, 0xb3735a],
  ]) {
    const start = next();
    for (let i = 0; i < lip.length; i++) {
      const [x, y] = lip[i],
        k = vertex(48 + x * size, y * size, depth + 0.056 * sin(4.36 * i), c, 0.93 + 0.15 * cos(i * 2.8));
      if (!i) continue;
      if (prev === undefined) tri(center, k, k - 1);
      else quad(prev + i - 1, prev + i, k, k - 1);
    }
    if (prev === undefined) tri(center, start, start + lip.length - 1);
    prev = start;
  }
  // Split sandstone exposed along the brow. Each flake starts inside
  // the old arch and tapers back into it, leaving the opening intact.
  for (let i = 2; i < 8; i++) {
    const [ax, ay] = lip[i],
      [bx, by] = lip[i + 1];
    const ridge = [1.32, 1.23, 1.26, 1.31, 1.25, 1.31][i - 2];
    const face = [0xbf7559, 0xe39b66, 0xbf7651, 0xebac70, 0xce805a, 0xd99464][i - 2];
    const start = next();
    for (const [scale, depth, c] of [
      [1.02, 15.71, 0x61394a],
      [1.07, 15.96, 0x94534a],
      [1.14, 16.015, face],
      [ridge - 0.03, 15.88, 0xffd496],
      [ridge, 15.56, face],
    ]) {
      const cut = 0.034 * sin(i * 4 + scale * 15);
      for (const t of [0.06 + cut, 0.43 - cut, 0.96 + cut]) {
        const mid = t > 0.2 && t < 0.8;
        const r = scale + 0.038 * sin(3 * i + 4 * t);
        const k = vertex(
          48 + (ax + (bx - ax) * t) * r,
          (ay + (by - ay) * t) * r,
          depth + (mid ? 0.043 : -0.04) + 0.028 * cos(5 * i),
          c,
          mid ? 1.04 : 0.83,
        );
        if (k >= start + 3 && (k - start) % 3) quad(k - 4, k - 3, k, k - 1);
      }
    }
    for (const edge of [start, start + 2]) {
      for (let j = 1; j < 4; j++) tri(edge, edge + 3 * j, edge + 3 * j + 3);
    }
  }
  // One strand winds out of the mat and over the exposed left fracture.
  const runner = [
    [47.67, 2.58, 15.31],
    [47.75, 2.54, 15.76],
    [47.61, 2.27, 16.07],
    [47.55, 2.02, 16.13],
    [47.39, 1.86, 16.12],
    [47.34, 1.57, 16.1],
  ];
  stem(runner, [0.036, 0.033, 0.027, 0.021, 0.016, 0.008], 0x326648, 5);
  for (let i = 1; i < runner.length; i++) {
    const [x, y, z] = runner[i],
      r = 0.31 - i * 0.035;
    for (const a of [0.54, 2.71])
      leaf(x, y, z, a + 0.22 * sin(i), r, -0.13, r * 0.46, mix(0xaec93e, jade, i / 6));
  }
  // The shale ramp darkens into the tunnel. Leave the foot of the door
  // clear, with flat, half-buried treads indicating its travel direction.
  for (let j = 0; j < 6; j++) {
    const z = 14.59 + 0.359 * j;
    const k = next();
    for (const s of [-1, 1])
      vertex(48 + s * (0.73 + 0.026 * j), 0.009, z, mix(opening, 0xda9b68, (j / 5) ** 3));
    if (j) quad(k - 2, k, k + 1, k - 1);
  }
  for (let j = 0; j < 3; j++) {
    const z = 15.76 + 0.32 * j;
    rock(
      48 + 0.06 * sin(5 * j),
      0.003,
      z,
      0.73 - 0.051 * j,
      0.04,
      0.225,
      [
        [0, 1, 0x6a4e52],
        [0.67, 0.98, 0x976b58],
        [1, 0.89, mix(0x5d4a50, 0xe3b781, 0.44 * j)],
      ],
      10,
      0.062,
    );
  }
  for (const s of [-1, 1]) {
    const x = 48 + s * 1.22;
    rock(x, -0.06, 15.9, 0.49, s < 0 ? 1.72 : 1.29, 0.57, granite, 8, 0.16, s * 0.16);
    for (let j = 0; j < 5; j++) {
      const u = x + s * range(-0.28, 0.39),
        v = range(16.18, 16.5);
      const r = range(0.12, 0.25);
      pebble(u, 0.02, v, r, 0.96 * r, r * 0.82, 0xb07c68);
      flax(u, 0.05, v, range(0.15, 0.37), 7, j === 1 ? gold : null);
    }
    // Small quartz prisms in the stone catch light at either jamb.
    for (let j = 0; j < 4; j++) {
      const u = 48 + s * (0.78 + 0.082 * j);
      rock(
        u,
        0.016,
        16.05 + 0.077 * cos(j),
        0.081,
        range(0.22, 0.51),
        0.087,
        [
          [0, 1, 0x23536a],
          [0.72, 0.91, 0x62d2cc],
          [0.97, 0.14, 0xf0fff0],
        ],
        5,
        0.04,
        -0.095 * s,
      );
    }
  }
  // Hanging purslane trails over the high outer corners of the brow.
  for (let i = 0; i < 16; i++) {
    const u = range(-1.03, 1.03),
      y = 2.69 - 1.12 * u * u;
    const x = 48 + u;
    flax(x, y - 0.16, 15.32, range(0.26, 0.5), 8, i % 4 === 0 ? hibiscus : null);
    if (abs(u) < 0.47 || i % 2) continue;
    const end = y - range(0.47, 0.88);
    stem(
      [
        [x, y - 0.15, 15.26],
        [x, y - 0.04, 15.63],
        [x - 0.08, y - 0.28, 15.91],
        [x, end, 15.97],
      ],
      [0.028, 0.026, 0.021, 0.009],
      0x376f38,
    );
    for (let j = 0; j < 7; j++)
      leaf(
        x - (0.08 * j) / 7,
        end + (j * (y - 0.28 - end)) / 7,
        15.94,
        j % 2 ? 0.33 : PI - 0.33,
        0.14,
        -0.08,
        0.076,
        j % 2 ? jade : 0xa3c63e,
      );
  }

  // The headland opposite the landing. Its toe stays east of the
  // one-tile channel. The bearing marker stands on the last solid reef.
  for (const [x, z, w, h, d] of [
    [73.6, 19.55, 0.99, 0.8, 1.58],
    [75.64, 16.63, 0.89, 0.69, 1.02],
    [75.6, 19.4, 1.72, 0.74, 0.77],
    [77.21, 14.27, 0.67, 0.82, 1.17],
    [78.61, 13.7, 1.28, 0.77, 0.96],
  ]) {
    rock(x, -0.08, z, w, h, d, granite, 11, 0.095);
    flax(x, h - 0.13, z, 0.44);
  }
  at(73.68, 16.54);
  const red = 0xe54030,
    teal = 0x164056;
  const marker = (y, h, a, b, c) =>
    stem(
      [
        [73.68, y, 16.56],
        [73.68, y + h, 16.56],
      ],
      [a, b],
      c,
      10,
    );
  // Sink the pile through the reef to the submerged shelf.
  marker(-0.37, 2.41, 0.137, 0.081, 0x754636);
  marker(1.12, 0.78, 0.141, 0.11, ivory);
  for (let j = 0; j < 3; j++) {
    marker(1.14 + j * 0.276, 0.124, 0.151 - j * 0.012, 0.147 - j * 0.012, red);
    marker(1.014 + j * 0.038, 0.036, 0.153, 0.153, 0xd99955);
  }
  marker(1.93, 0.094, 0.22, 0.225, teal);
  marker(2.015, 0.254, 0.15, 0.15, 0xffc44d);
  marker(2.269, 0.152, 0.245, 0.062, red);
  for (const s of [-1, 1])
    stem(
      [
        [73.68 + s * 0.125, 2, 16.644],
        [73.68 + s * 0.125, 2.3, 16.644],
      ],
      [0.022, 0.023],
      teal,
    );
  pebble(73.68, 2.417, 16.56, 0.054, 0.073, 0.054, gold);
  // A swallowtail streamer catches the prevailing onshore wind.
  for (let j = 0; j <= 10; j++) {
    const t = j / 10;
    for (let i = 0; i <= 2; i++) {
      const k = vertex(
        73.68 + t * (0.87 - (i === 1 ? 0.23 * t : 0)),
        1.89 - i * (0.18 - 0.063 * t) + 0.08 * sin(7 * t),
        16.56 + 0.14 * sin(5 * t),
        j < 3 ? ivory : red,
        0.76 + 0.19 * cos(8 * t),
      );
      if (i && j) quad(k - 4, k - 3, k, k - 1);
    }
  }

  // Dense pandanus at the foot of the mountain and around the sheltered
  // coves. Stay low just in front of the fishing lane on row 16.
  function thicket(x, z, s) {
    at(x, z);
    rock(
      x,
      -0.052,
      z,
      0.68 * s,
      0.45 * s,
      0.61 * s,
      [
        [0, 1, 0x163f48],
        [0.61, 0.93, 0x277443],
        [1, 0.59, 0x74ad35],
      ],
      8,
    );
    for (let j = 0; j < 6; j++) {
      const a = j * 2.4,
        r = range(0.25, 0.54) * s;
      const u = x + r * cos(a),
        v = z + r * sin(a);
      flax(u, s * 0.12, v, s * range(0.32, 0.62), 9, random() < 0.28 ? pick([ivory, gold, hibiscus]) : null);
    }
    flax(x, 0.26 * s, z, s * range(0.55, 0.79), 13);
  }
  for (let z = 13; z < map.height; z++)
    for (let x = 40; x < map.width; x++) {
      const id = map.tile(x, z);
      if (id < 0x239 || !map.solid(x, z)) continue;
      const r = (x >= 54 && x < 63) || x === 46 || x >= 74 ? 0.71 : 0.96;
      thicket(x + range(-0.13, 0.13), z + range(-0.13, 0.13), r * range(0.85, 1.13));
    }
  for (let j = 0; j < 41; j++) {
    const x = range(39.2, 59.09);
    thicket(x, range(20.63, 23.1), range(0.94, 1.61));
  }
  for (const [x, y, z, h, lean] of [
    [30.17, 1.2, 20.59, 2.32, -0.17],
    [37.6, 1.08, 20.88, 3.01, 1.38],
    [41.81, 0.05, 18.26, 2.77, 0.81],
    [43.88, 0, 17.84, 2.33, -0.72],
    [45.11, 0.04, 19.3, 2.14, 0.12],
    [40.37, 0, 21.78, 3.42, -1.15],
    [45.36, 0, 23.71, 2.56, 0.49],
    [51.87, 0, 23.08, 2.12, 0.68],
    [54.28, 0.04, 19.28, 1.09, 0.42],
    [56.46, 0.02, 17.48, 0.74, 0.28],
    [58.26, 0.07, 18.94, 1.14, -0.08],
    [56.7, 0, 23.1, 2.21, -0.48],
    [74.08, 0, 19.43, 0.91, 0.06],
    [76.19, 0.29, 17.1, 0.76, -0.24],
    [78.4, 0.35, 13.65, 0.72, 0.15],
    [79.03, 0.04, 14.07, 1.06, -0.25],
    [78.15, 0.04, 19.19, 1.32, -0.33],
  ])
    palm(x, y, z, h, lean);

  // Only the Trainer Tips board is a sign. The other background events
  // are hidden items, and the Protein on the spit is a live field prop.
  at(59, 13);
  for (const x of [58.68, 59.32]) {
    stem(
      [
        [x, -0.02, 13],
        [x, 0.992, 13],
      ],
      [0.076, 0.059],
      0x7e4735,
      8,
    );
    for (const y of [0.29, 0.334, 0.378])
      stem(
        [
          [x, y, 13],
          [x, y + 0.041, 13],
        ],
        [0.082, 0.084],
        0xe5af6d,
        8,
      );
  }
  // A pitched cap and two chamfered boards on rope-bound posts.
  for (const [w, y, h, z, d, c] of [
    [0.534, 0.661, 0.293, 13, 0.072, 0x823d33],
    [0.493, 0.661, 0.249, 13.07, 0.038, 0xffe0a0],
    [0.578, 0.965, 0.047, 13, 0.116, jade],
  ]) {
    const k = next();
    for (const x of [59 - w, 59 + w])
      for (const [u, v] of [
        [-1, -0.73],
        [-0.83, -1],
        [0.83, -1],
        [1, -0.73],
        [1, 0.73],
        [0.83, 1],
        [-0.83, 1],
        [-1, 0.73],
      ])
        vertex(x, y + h * v, z + d * u, c, 0.91 + 0.17 * v);
    join(k, k + 8, 8);
    for (let i = 2; i < 8; i++) {
      tri(k, k + i - 1, k + i);
      tri(k + 8, k + 8 + i, k + 7 + i);
    }
  }
  for (const s of [-1, 1])
    for (const y of [0.484, 0.84]) pebble(59 + s * 0.414, y, 13.108, 0.026, 0.027, 0.025, 0x7e4b31);
  for (const [y, w, c] of [
    [0.766, 0.3, teal],
    [0.666, 0.24, 0xaa5939],
    [0.582, 0.19, 0xaa5939],
  ])
    stem(
      [
        [59 - w, y, 13.108],
        [59 + w, y, 13.108],
      ],
      [0.019, 0.019],
      c,
    );
  for (const [x, z] of [
    [51, 13],
    [51, 15],
    [53, 12],
    [59, 13],
  ]) {
    at(x, z);
    if (x !== 59) rock(x, -0.038, z, 0.423, range(0.48, 0.69), 0.39, granite, 8, 0.14, -0.072);
    for (let j = 0; j < 9; j++) {
      const a = range(0, tau),
        u = x + 0.41 * cos(a),
        v = z + 0.39 * sin(a);
      const r = range(0.047, 0.126);
      pebble(u, -0.006, v, r, r * 0.79, r * 0.87, pick([0x99665d, 0xcf8665, 0xf3c895]));
      if (j % 4 === 1) flax(u, 0.012, v, range(0.14, 0.27), 7);
    }
  }
  // Sun-bleached scallops with a fluted fan, and little coral stars.
  function shell(x, z, r) {
    const a = tau * random(),
      c = pick([0xfff6de, 0xffa279, 0xf17757]);
    const foot = vertex(x, 0.013, z, 0xb76e52);
    for (let i = 0; i <= 14; i++) {
      const b = a - 1.05 + i * 0.15,
        l = i % 2 ? 0.72 : 1.08;
      const k = vertex(x + 0.62 * r * cos(b), r * 0.342 * l, z + 0.62 * r * sin(b), c, l);
      vertex(x + r * l ** 0.24 * cos(b), 0.014, z + r * l ** 0.24 * sin(b), ivory, l);
      if (i) {
        tri(foot, k, k - 2);
        quad(k - 2, k, k + 1, k - 1);
      }
    }
  }
  function star(x, z, r) {
    const a = tau * random(),
      c = 0xf36343;
    for (let j = 0; j < 5; j++) {
      const b = a + (j * tau) / 5;
      leaf(x, 0.015, z, b, r, 0.004, r * 0.225, c, 0.14);
      for (const t of [0.3, 0.57])
        pebble(x + r * t * cos(b), 0.041, z + r * t * sin(b), 0.013, 0.012, 0.013, ivory, 5);
    }
    pebble(x, 0.022, z, r * 0.33, 0.048, r * 0.33, 0xff9853);
  }
  for (let j = 0; j < 1080; j++) {
    const x = range(26, 71.23),
      z = range(10.58, 19.53);
    const d = beach(x, z);
    if (d < 0.14 || map.solid(Math.round(x), Math.round(z))) continue;
    at(x, z, true);
    const c = pick([0xfff0bd, 0xd89160, 0xe3a368, 0xffe4a1]);
    for (let i = 0; i < 4; i++) {
      const u = x + range(-0.24, 0.24),
        v = z + range(-0.11, 0.11);
      const r = range(0.013, 0.074);
      fleck(u, 0.007, v, r, 0.45 * r, c, r * range(-0.64, 0.64));
    }
    if (d < 0.65 || contact(x, z) < 0.77) {
      const s = range(0.02, 0.089);
      pebble(x, -0.002, z, s, 0.42 * s, 0.73 * s, pick([0x936363, 0xdaa073, ivory]));
    }
    if (d > 0.28 && d < 1.31 && j % 7 === 1) shell(x, z, range(0.086, 0.177));
  }
  for (const [x, z, s] of [
    [29.61, 13.34, 0.161],
    [45.66, 11.24, 0.14],
    [52.26, 11.13, 0.168],
    [57.13, 12.39, 0.214],
    [63.63, 13.14, 0.185],
    [68.43, 16.15, 0.202],
    [69.66, 18.81, 0.129],
    [53.2, 17.07, 0.12],
  ]) {
    at(x, z);
    star(x, z, s);
    shell(x - 0.28, z + 0.14, 0.136);
  }

  // The exposed corners of the reef metatiles catch little slivers of
  // broken rock. Scatter the spurs towards the center of their own reef.
  for (const { x, z, r, low } of reefs) {
    if (r <= 1) continue;
    at(x, z);
    const a = r > 1 ? 1 : 0.5;
    for (const u of [-a, a])
      for (const v of [-a, a]) {
        if (!map.solid(x + u, z + v)) continue;
        const w = range(0.233, 0.369);
        const px = x + u,
          pz = z + v;
        rock(
          px,
          -0.047,
          pz,
          w,
          0.11 + w * range(0.76, 1.39),
          w * 0.84,
          low ? basalt : copper,
          7,
          0.15,
          -0.15 * u,
        );
        for (let i = 0; i < 4; i++) {
          const t = i * 2.4 + x;
          const s = range(0.034, 0.095);
          pebble(
            px + 0.93 * w * cos(t),
            0.026,
            pz + 0.87 * w * sin(t),
            s,
            s,
            0.8 * s,
            pick([0xb26d52, 0x577f8f, ivory]),
          );
        }
      }
  }
  for (const [x, z] of [
    [40, 12],
    [41, 13],
    [30, 15],
    [30, 16],
    [28, 18],
    [47, 17],
    [77, 13],
    [75, 16],
    [73, 18],
  ]) {
    at(x, z);
    rock(x, -0.04, z, 0.446, 0.47, 0.429, x > 70 ? copper : granite);
    flax(x, 0.383, z, 0.19, 6);
  }

  // Bleached branches, sea oats and short runners along the wrack line.
  // They thin out at the two fishermen and the turn towards the cave.
  for (const [x, z, angle, len] of [
    [46.71, 17.65, 0.7, 0.72],
    [52.78, 18.87, -0.22, 0.87],
    [56.12, 16.71, -0.16, 1.07],
    [61.01, 18.68, 0.61, 0.72],
    [67.69, 15.33, 0.13, 0.52],
  ]) {
    at(x, z);
    const p = (s, t, y) => [
      x + s * len * cos(angle) - t * sin(angle),
      y,
      z + s * len * sin(angle) + t * cos(angle),
    ];
    stem(
      [p(-0.48, 0.05, 0.034), p(-0.21, 0, 0.048), p(0.17, 0, 0.049), p(0.44, 0.15, 0.041)],
      [0.015, 0.052, 0.067, 0.024],
      [ivory, 0xc48a58, 0xaf7350, ivory],
      7,
    );
    stem([p(0.11, 0, 0.045), p(0.21, -0.068, 0.109), p(0.38, -0.18, 0.073)], [0.039, 0.031, 0.009], 0xe8c487);
    for (let i = 0; i < 6; i++) {
      const [u, , v] = p(range(-0.41, 0.5), range(-0.19, 0.12), 0);
      const s = range(0.032, 0.081);
      pebble(u, 0, v, s, 0.67 * s, 0.74 * s, pick([ivory, 0xe6a974, 0xb97853]));
    }
  }
  for (let j = 0; j < 264; j++) {
    const x = range(45.61, 64),
      z = range(16.66, 19.51);
    const shade = contact(x, z);
    if (shade > 0.61 || shade < 0.03 || abs(x - 48) < 0.72) continue;
    at(x, z);
    const a = random() * tau;
    for (let k = 0; k < 6; k++) {
      const u = x + 0.051 * k * cos(a),
        v = z + 0.051 * k * sin(a);
      leaf(
        u,
        0.007,
        v,
        a + (k % 2 ? 1 : -1),
        range(0.055, 0.146),
        range(0.041, 0.165),
        range(0.017, 0.044),
        pick([0x669131, 0x86b03b, 0xddbd44]),
      );
      if (k === 2 && random() < 0.29) bloom(u, 0.096, v, 0.085, pick([ivory, gold, hibiscus]));
    }
  }

  // Spars of feldspar in the broad faces. Interpolate on the finished
  // triangles so the chips follow the bevels and the cutback above the beach.
  for (const f of faces) {
    patch = f.patch;
    const point = (i) => new T.Vector3().fromArray(patch.pos, 3 * i);
    for (let i = 0; i < f.n; i++) {
      const a = point(f.start + i),
        b = point(f.start + ((i + 1) % f.n));
      const d = point(f.prev + i);
      const u = b.sub(a),
        v = d.sub(a),
        n = v.clone().cross(u);
      if (n.lengthSq() < 0.012 || n.z < -0.13 || random() < 0.43) continue;
      const offset = n.normalize().multiplyScalar(0.009);
      const mark = (s, t, c) => {
        const p = a.clone().addScaledVector(u, s).addScaledVector(v, t).add(offset);
        return vertex(p.x, p.y, p.z, c);
      };
      const tint = mix(f.c, random() < 0.41 ? 0x432b4c : ivory, range(0.25, 0.56));
      for (let k = 0; k < 4; k++) {
        const s = range(0.13, 0.57),
          t = range(0.15, 0.78 - s);
        const w = range(0.023, 0.124),
          h = range(0.019, 0.079);
        const first = mark(s - w, t, tint);
        mark(s, t + h, tint);
        mark(s + w, t, tint);
        mark(s + 0.31 * w, t - h, tint);
        quad(first, first + 1, first + 2, first + 3);
      }
    }
  }

  // Salt-tolerant mats root in the broad cracks. The roots tuck into
  // the rock, while long runners fall over the cliff in front of it.
  for (const [x, y, z, r] of [
    [31.31, 2.78, 18.17, 0.94],
    [34.41, 3.14, 17.84, 0.86],
    [36.33, 2.02, 15.34, 0.68],
    [38.3, 2.78, 17.22, 0.91],
    [41.07, 2.39, 17.05, 0.79],
    [43.47, 2.14, 16.22, 0.82],
    [45.64, 2.86, 15.62, 0.71],
    [46.28, 2.16, 15.87, 0.61],
    [47.65, 2.61, 15.15, 0.61],
    [49.75, 2.19, 15.36, 0.72],
  ]) {
    at(x, z);
    rock(x, y - 0.38, z, r, 0.57, r * 0.86, [
      [0, 1, 0x1b5149],
      [0.62, 0.96, 0x3a883e],
      [0.9, 0.78, 0x7db235],
      [1, 0.51, 0xaac941],
    ]);
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4,
        k = r * range(0.32, 0.83);
      flax(
        x + k * cos(a),
        y + 0.036,
        z + 0.86 * k * sin(a),
        range(0.22, 0.48),
        9,
        i === 2 || i === 5 ? pick([gold, ivory, hibiscus]) : null,
      );
    }
    for (let i = 0; i < 3; i++) {
      const u = x + r * (i - 1) * 0.43,
        v = z + r * 0.91;
      const h = range(0.34, 0.83);
      stem(
        [
          [u, y, v - 0.41],
          [u, y + 0.06, v - 0.05],
          [u, y - 0.16, v + 0.042],
          [u + 0.06, y - h, v + 0.074],
        ],
        [0.021, 0.018, 0.013, 0.007],
        0x318250,
        5,
      );
      for (let j = 0; j < 8; j++) {
        const t = j / 7;
        leaf(
          u + 0.06 * t,
          y - 0.11 - t * (h - 0.11),
          v + 0.042 + t * 0.032,
          j % 2 ? 0.4 : 2.72,
          0.17 - 0.07 * t,
          -0.096,
          0.074 - 0.023 * t,
          mix(0x87b832, jade, t),
        );
      }
    }
  }
  for (let i = 0; i < 22; i++) thicket(range(79.98, 84.4), range(13.56, 19.29), range(0.83, 1.29));
  palm(81.43, 0.05, 14.33, 2.25, 0.48);
  palm(82.5, 0.08, 16.38, 2.91, -1.14);

  // A mineral outcrop breaks the surface inside the tide pool where
  // the beach sheet recedes from the enclosed reef crown.
  for (const { x, z, r } of reefs) {
    if (r <= 1 || lay.cover(x, z) >= 0) continue;
    at(x, z);
    rock(x, -0.08, z, 0.33, 0.24, 0.29, copper);
  }

  // The eastern reef fringe uses ocean under 0x219 and sand under
  // 0x28e. Both have plain behavior, so the shore stops short here.
  // Curve the wet shelf into the sand without reseeding beach props.
  const shelf = [
    [0, 1, 0x473e42],
    [0.65, 0.83, 0x966750],
    [0.88, 0.65, 0xd49a67],
    [1, 0.38, 0xf2c889],
  ];
  at(76, 15);
  rock(
    76.08,
    -0.12,
    15.03,
    0.79,
    0.12,
    0.85,
    [
      [0, 1, 0x214752],
      [0.64, 0.91, 0x42615a],
      [0.89, 0.72, 0x907358],
      [1, 0.42, 0xc29469],
    ],
    14,
    0.05,
  );
  rock(76.88, -0.09, 15.92, 0.62, 0.11, 0.55, shelf, 12, 0.06);

  const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  const ground = new T.Group();
  ground.name = "Route 106 • shallows and strand";
  for (const p of patches.values()) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(p.pos, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(p.colors, 3));
    g.setIndex(p.indices);
    g.computeVertexNormals();
    const mesh = new T.Mesh(g, material);
    mesh.receiveShadow = true;
    mesh.castShadow = !p.ground;
    if (p.ground) {
      mesh.userData.fieldMaterial = 1;
      ground.add(mesh);
    } else root.add(mesh);
  }
  // Use the map-local terrain hook to avoid laying a coplanar meadow
  // under the ocean. Standalone Three previews only supply the root.
  const layShore = () => root.add(ground);
  if (brush.terrain) brush.terrain = layShore;
  else layShore();
}
