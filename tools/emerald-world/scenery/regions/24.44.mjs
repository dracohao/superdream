// Victory Road • the two crossings in the dark
export const name = "Victory Road B1F";
export const indoor = true;

// PropCatalog follows the eight gfx 87 poses, including fractional pushes.
// Leave 59 and 86 to the flag-controlled pass. Only the trainers need rigs.
export const actors = {
  1: 0,
  2: 0,
  3: 0,
  4: 0,
  5: 0,
  6: 0,
  7: 0,
  13: 0,
  14: 2,
  15: 4,
  16: 7, // Samuel, Shannon, Michelle
  20: 2,
  21: 4, // Mitchell, Halle
};

export default function victoryRoad({ T, root, map, random }) {
  const { width, height, tile, solid, warps } = map;
  const { sin, cos, PI, floor, round, min, max, abs, exp, hypot, sqrt } = Math;
  const { smoothstep: smooth, lerp } = T.MathUtils;
  const tau = PI * 2;
  const range = (a, b) => lerp(a, b, random());
  const jitter = (r) => range(-r, r);
  const pick = (a) => a[floor(random() * a.length)];
  const seq = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  const sat = (a) => max(0, min(1, a));
  const sq = (a) => a * a;
  const noise = Float32Array.from({ length: 4096 }, () => random() - 0.5);
  function grain(x, z) {
    const a = floor(x),
      b = floor(z),
      k = a + 131 * b;
    const u = smooth(x - a, 0, 1),
      v = smooth(z - b, 0, 1);
    return lerp(
      lerp(noise[k & 4095], noise[(k + 1) & 4095], u),
      lerp(noise[(k + 131) & 4095], noise[(k + 132) & 4095], u),
      v,
    );
  }

  const palette = new Map();
  function paint(c) {
    if (c.isColor) return c;
    if (!palette.has(c)) palette.set(c, new T.Color(c));
    return palette.get(c);
  }
  const mix = (a, b, t) => paint(a).clone().lerp(paint(b), sat(t));
  const tint = (c, k) => paint(c).clone().multiplyScalar(k);
  const ink = 0x111329,
    plum = 0x39273e,
    shale = 0x343657,
    steel = 0x596781;
  const bronze = 0x71383b,
    brass = 0xdb8340,
    gold = 0xffc65b,
    pearl = 0xffefb4;
  const pine = 0x144050,
    jade = 0x1d948c,
    mint = 0x66ffd6,
    ice = 0xd4ffea;

  // Compute normals across bin boundaries. The compiler can then cull a
  // distant chamber without changing the light on a shared fracture.
  const pos = [],
    rgb = [],
    ix = [];
  const ground = 6; // field grain and live sole shadows
  let groundEnd;
  function pt(x, y, z, c, k = 1) {
    const v = paint(c);
    rgb.push(v.r * k, v.g * k, v.b * k);
    return pos.push(x, y, z) / 3 - 1;
  }
  function quad(a, b, c, d) {
    ix.push(a, b, d, b, c, d);
  }
  function strip(a, b, closed = true) {
    for (let i = 0; i < a.length - (closed ? 0 : 1); i++) {
      const j = (i + 1) % a.length;
      quad(a[i], b[i], b[j], a[j]);
    }
  }
  function cap(r, center) {
    r.forEach((id, i) => ix.push(id, center, r[(i + 1) % r.length]));
  }
  // Around +Y, the perimeter goes east, south, west, north.
  function turn(x, z, n, phase, profile) {
    let prev;
    for (const [y, r, c, k = 1] of profile) {
      const row = seq(n, (i) =>
        pt(x + r * cos(phase + (i * tau) / n), y, z + r * sin(phase + (i * tau) / n), c, k),
      );
      if (prev) strip(prev, row);
      prev = row;
    }
    const [y, , c, k = 1] = profile.at(-1);
    cap(prev, pt(x, y, z, c, k));
  }
  function rod(a, b, r, c, n = 7, end = r) {
    const axis = new T.Vector3().subVectors(new T.Vector3(...b), new T.Vector3(...a)).normalize();
    const u = new T.Vector3(abs(axis.y) < 0.9 ? 0 : 1, abs(axis.y) < 0.9 ? 1 : 0, 0).cross(axis).normalize();
    const v = u.clone().cross(axis);
    const rim = ([x, y, z], radius, k) =>
      seq(n, (i) => {
        const f = radius * cos((tau * i) / n),
          g = radius * sin((tau * i) / n);
        return pt(x + u.x * f + v.x * g, y + u.y * f + v.y * g, z + u.z * f + v.z * g, c, k);
      });
    const lo = rim(a, r, 0.83),
      hi = rim(b, end, 1.08);
    strip(lo, hi);
    cap(hi, pt(...b, c, 1.1));
    cap(lo.reverse(), pt(...a, c, 0.72));
  }
  function chip(x, y, z, w, h, d, c, angle = 0, n = 6) {
    const u = cos(angle),
      v = sin(angle);
    const outline = seq(n, (i) => {
      const a = (tau * i) / n + jitter(0.15),
        f = w * cos(a) * range(0.82, 1.11),
        g = d * sin(a);
      return [u * f - v * g, v * f + u * g, range(0.72, 1.13)];
    });
    const rim = (r, t, k) => outline.map(([a, b, s]) => pt(x + a * r, y + h * t * s, z + b * r, c, k * s));
    const lo = rim(0.97, -0.18, 0.38),
      hi = rim(0.81, 0.56, 0.92);
    strip(lo, hi);
    cap(hi, pt(x + 0.11 * w, y + h, z - 0.07 * d, c, 1.12));
  }

  const inside = (x, z) => x >= 0 && x < width && z >= 0 && z < height;
  const id = (x, z) => (inside(x, z) ? tile(x, z) : -1);
  const drop = (t) => t === 0x350 || t === 0x238 || t === 0x352;
  const crag = (t) => t === 0x202 || t === 0x266;
  const deck = (t) => (t >= 0x2bb && t <= 0x2bd) || (t >= 0x2c3 && t <= 0x2c5);
  // The six uncollided 211s on the far side of the eastern wall have
  // no entry. Follow every ladder, including the isolated Psychic gallery.
  const cells = warps.map(({ x, z }) => [x, z]);
  const seen = new Set(cells.map(([x, z]) => x + width * z));
  const axes = [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
  ];
  for (const [x, z] of cells)
    for (const [a, b] of axes) {
      const u = x + a,
        v = z + b,
        k = u + v * width;
      if (inside(u, v) && !seen.has(k) && (!solid(u, v) || drop(id(u, v)) || crag(id(u, v)))) {
        cells.push([u, v]);
        seen.add(k);
      }
    }
  const cut = (x, z) => inside(x, z) && seen.has(x + width * z);
  const high = (x, z) => cut(x, z) && [0x209, 0x211, 0x223, 0x266].includes(id(x, z));
  const upper = warps.filter((w) => id(w.x, w.z) === 0x216);
  const shaft = (x, z) => id(x, z) === 0x205;
  const stair = (x, z) => id(x, z) === 0x204;
  const bridge = (x, z) => deck(id(x, z));
  // Negative inside the galleries. Same metric for the shadow skirt, moss
  // line and the rock cut. Mobile objects never contribute to this distance.
  function distance(x, z, limit = 2) {
    const a = round(x),
      b = round(z),
      open = cut(a, b);
    let d = limit * limit;
    for (let j = b - limit; j <= b + limit; j++)
      for (let i = a - limit; i <= a + limit; i++) {
        if (cut(i, j) === open) continue;
        d = min(d, sq(max(0, abs(x - i) - 0.5)) + sq(max(0, abs(z - j) - 0.5)));
      }
    return (open ? -1 : 1) * sqrt(d);
  }
  // Lower only the foreground rim. Reserve a cone to the indoor camera
  // from every foot position, including the one-tile slots between walls.
  function headroom(x, z) {
    let h = 3.2;
    for (let j = round(z) - 3; j <= round(z); j++) {
      for (let i = round(x) - 1; i <= round(x) + 1; i++) {
        if (!cut(i, j)) continue;
        const side = max(0, abs(x - i) - 0.42),
          dz = z - j;
        h = min(h, 0.27 + 1.04 * max(0, dz - 0.49) + 3.1 * side + 3.1 * max(0, 0.43 - dz));
      }
    }
    return h;
  }

  // Broken survey columns mark the bays of the two viaducts. Short stumps
  // alternate with tall split shafts in the side chambers.
  const pillars = [
    [6, 3, 1.85],
    [10, 2, 2.23],
    [3, 6, 1.45],
    [6, 9, 1.08],
    [10, 12, 1.22],
    [14, 9, 1.82],
    [16, 4, 2.15],
    [22, 3, 1.67],
    [27, 4, 2.22],
    [20, 10, 0.93],
    [22, 10, 0.89],
    [31, 10, 0.93],
    [33, 10, 0.86],
    [31, 3, 1.48],
    [37, 5, 1.86],
    [40, 2, 1.65],
    [44, 2, 2.08],
    [39, 12, 2.33],
    [31, 17, 0.84],
    [33, 17, 0.85],
    [40, 22, 1.77],
    [43, 24, 1.94],
    [35, 25, 1.73],
    [32, 24, 2.35],
    [28, 25, 1.63],
    [28, 18, 2.05],
    [19, 21, 1.88],
    [23, 20, 2.18],
    [17, 24, 1.83],
    [13, 23, 1.35],
    [6, 22, 1.24],
    [7, 25, 2.16],
    [2, 24, 1.72],
    [2, 18, 1.52],
    [10, 15, 1.41],
    [13, 15, 1.38],
    [18, 15, 1.51],
    [25, 17, 0.9],
  ];
  const vents = [
    [5.8, 6.37],
    [10.56, 8.6],
    [3.47, 9.7],
    [12.8, 4.45],
    [14.48, 11.55],
    [19.4, 3.52],
    [23.57, 6.95],
    [27.87, 10.5],
    [29.8, 7.45],
    [35.2, 3.51],
    [34.44, 8.25],
    [40.52, 5.1],
    [43.65, 6.4],
    [37.7, 10.47],
    [30.52, 15.9],
    [39.42, 19.3],
    [34.53, 22.4],
    [33.83, 25.4],
    [43.45, 26.8],
    [29.7, 18.45],
    [19.6, 11.48],
    [12.3, 12.45],
    [4.6, 16.49],
    [2.57, 20.5],
    [8, 26.42],
    [13.43, 19.6],
    [16.52, 22.66],
    [19.9, 24.42],
    [23.43, 24.3],
    [6.4, 23.48],
    [9.3, 2.47],
    [40.1, 13.9],
    [17.3, 15.4],
  ];
  // Pigment only. Field.metal applies the ROM's moving HM05 mask last,
  // including to the brightest facets, before and after Flash.
  function spill(x, z, c, k = 1) {
    for (const [u, v] of vents) {
      const d = sq(x - u) + sq(z - v);
      if (d < 3.6) c.add(tint(0x29f5d9, k * (0.35 * exp(-d * 4) + 0.086 * exp(-d * 1.27))));
    }
    for (const w of warps) {
      const d = sq(x - w.x) + sq(z - w.z + 0.17);
      if (d < 4) c.add(tint(0xff9b2b, k * 0.58 * exp(-d * 1.17)));
    }
    return c;
  }
  function floorColor(x, z) {
    const u = round(x),
      v = round(z),
      d = -distance(x, z);
    const ripple = grain(x * 0.8, z * 1.1),
      fleck = grain(6 * x + 2 * ripple, 8 * z);
    const grainline = sin(5 * z - 2 * x + 4 * ripple + fleck) * sin(3 * x + 2 * z);
    const edge = smooth(d + 0.11 * fleck + 0.07 * ripple, 0, 0.65);
    const shelf = high(u, v) || (x > 40 && z < 11);
    const c = mix(
      shelf ? 0x76536a : 0x784158,
      shelf ? 0xffc889 : 0xf9ae70,
      0.45 + 0.39 * ripple + 0.21 * fleck + 0.083 * grainline + 0.23 * smooth(d, 0.45, 1.23),
    );
    c.lerp(paint(0x462942), 0.88 * (1 - edge));
    c.multiplyScalar((0.88 + 0.14 * fleck) * (0.55 + 0.45 * edge));
    if (bridge(u, v)) c.lerp(paint(ink), 0.75);
    if (drop(id(u, v))) c.multiplyScalar(0.63);
    for (let j = v - 1; j <= v + 1; j++)
      for (let i = u - 1; i <= u + 1; i++) {
        if (crag(id(i, j))) c.multiplyScalar(0.39 + 0.61 * smooth(hypot(x - i, z - j), 0.32, 0.77));
      }
    return spill(x, z, c);
  }
  const floorPoints = new Map();
  const res = 5;
  function paving(i, j) {
    const k = i + 512 * j;
    if (floorPoints.has(k)) return floorPoints.get(k);
    const x = i / res - 0.5 + (i % res ? jitter(0.052) : 0);
    const z = j / res - 0.5 + (j % res ? jitter(0.052) : 0);
    const p = pt(x, 0, z, floorColor(x, z));
    floorPoints.set(k, p);
    return p;
  }
  for (const [x, z] of cells) {
    if (shaft(x, z)) continue;
    for (let j = z * res; j < (z + 1) * res; j++)
      for (let i = x * res; i < (x + 1) * res; i++)
        quad(paving(i, j), paving(i, j + 1), paving(i + 1, j + 1), paving(i + 1, j));
  }

  // Half-buried fragments of flagging. Use a scatter in world space,
  // leaving long scuffs and banks of little chips on either side of a push.
  for (let i = 0; i < width * height * 3; i++) {
    const x = range(2, 45),
      z = range(0.5, 28),
      a = round(x),
      b = round(z);
    if (!cut(a, b) || ![0x201, 0x211, 0x209, 0x223].includes(id(a, b))) continue;
    const d = -distance(x, z);
    const seam = grain(x * 1.4, z * 1.8);
    if (d < 0.06 || (seam < -0.12 && d > 0.31)) continue;
    const w = min(range(0.078, 0.34), 0.12 + d * 0.46, 0.48 - abs(x - a) + 0.06);
    const h = w * range(0.32, 0.76),
      angle = jitter(0.51);
    const c = tint(floorColor(x, z), range(0.81, 1.17));
    const shape = seq(7, (j) => {
      const t = (tau * j) / 7 + jitter(0.17),
        u = w * cos(t) * range(0.74, 1.1),
        v = h * sin(t);
      return [u * cos(angle) - v * sin(angle), v * cos(angle) + u * sin(angle)];
    });
    const edge = (r, y, k) => shape.map(([u, v]) => pt(x + u * r, y, z + v * r, c, k + (0.11 * v) / h));
    const low = edge(1, 0.002, 0.62),
      top = edge(0.87, 0.008, 1);
    strip(low, top);
    cap(top, pt(x, 0.012, z, c, 1.06));
  }
  // Burnished skid marks, deliberately continuous through the starting
  // positions so they still read correctly when the boulders have moved.
  function scuff(x, z, u, v) {
    const l = hypot(u, v);
    for (const side of [-1, 1])
      for (let i = 0; i < l * 4; i++) {
        const t = random(),
          s = side * (0.215 + jitter(0.043)),
          len = range(0.035, 0.24) / l;
        const a = x + u * t - (v * s) / l,
          b = z + v * t + (u * s) / l;
        const c = floorColor(a, b),
          k = range(0.64, 1.24);
        ix.push(
          pt(a - u * len, 0.014, b - v * len, c, k),
          pt(a - (v * 0.013) / l, 0.014, b + (u * 0.013) / l, c, k),
          pt(a + u * len, 0.014, b + v * len, c, 1),
        );
      }
  }
  scuff(3.33, 7, 5.35, 0);
  scuff(4.36, 10, 5.94, 0);
  scuff(20, 4.5, 0, 1.55);
  scuff(21, 3.31, 0, 1.81);
  scuff(35, 5.12, 0, 2.42);
  scuff(33.27, 4, 1.97, 0);
  scuff(20, 25.18, 0, 1.97);
  scuff(21, 25, 1.26, 0);

  // Four octagonal mouths with a dark shaft under the actual warp cell.
  // Leave the centre rung just below the soles of a returning player.
  function well(x, z) {
    const lip = [
      [0.5, 0.31],
      [0.31, 0.5],
      [-0.31, 0.5],
      [-0.5, 0.31],
      [-0.5, -0.31],
      [-0.31, -0.5],
      [0.31, -0.5],
      [0.5, -0.31],
    ];
    function rim(r, y, c) {
      return lip.map(([a, b], i) => pt(x + a * r, y, z + b * r, c, 1 + 0.13 * sin(i * 4)));
    }
    const outer = rim(1, 0, bronze);
    for (let i = 0; i < 8; i += 2) {
      const j = (i + 1) % 8;
      ix.push(
        outer[i],
        outer[j],
        pt(x + lip[i][0], 0, z + lip[j][1], floorColor(x + lip[i][0], z + lip[j][1])),
      );
    }
    let previous = outer;
    for (const [r, y, c] of [
      [0.95, 0.026, plum],
      [0.9, 0.058, brass],
      [0.85, 0.057, pearl],
      [0.82, 0.043, bronze],
      [0.74, 0.043, pine],
      [0.7, 0.059, gold],
      [0.67, 0.038, brass],
      [0.67, -0.081, bronze],
      [0.64, -0.26, ink],
      [0.61, -0.72, 0x050616],
    ]) {
      const next = rim(r, y, c);
      strip(previous, next);
      previous = next;
    }
    cap(previous, pt(x, -0.72, z, ink, 0.15));
  }
  // Profile strips run across the tread, then advance south. The steps
  // gain apparent depth through the shadow under each chipped bullnose.
  function tread(x, z, w, profile, n = 6) {
    let prev;
    const wear = seq(n + 1, () => [range(0.83, 1.08), jitter(0.009)]);
    for (const [d, y, c] of profile) {
      const row = wear.map(([k, dz], i) =>
        pt(x + w * ((2 * i) / n - 1), y, z + d + dz, c, k * (0.72 + 0.28 * sin((PI * i) / n))),
      );
      if (prev) strip(prev, row, false);
      prev = row;
    }
  }
  function flight(x, z) {
    for (let j = 0; j < 9; j++) {
      const b = z - 0.5 + (j * 2) / 9,
        h = 0.063 - 0.003 * j;
      const c = mix(0xc4754d, 0xffcb80, range(0.27, 0.78));
      tread(x, b, 0.487, [
        [0, 0.005, plum],
        [0.048, h - 0.006, c],
        [0.142, h, c],
        [0.167, h + 0.003, pearl],
        [0.182, h - 0.006, brass],
        [0.197, 0.018, bronze],
        [0.222, 0.004, plum],
      ]);
    }
  }
  // Both two-wide decks cross a two-wide elevation-15 slot. Carry the
  // lower path through the open slats. No overhead polygons, tall rails or
  // risers on the four shared cells in either crossing.
  const spans = [];
  for (const [x, z] of cells) {
    if (shaft(x, z)) well(x, z);
    if (stair(x, z) && !stair(x, z - 1)) flight(x, z);
    if (!bridge(x, z) || bridge(x - 1, z) || bridge(x, z - 1)) continue;
    let end = x;
    while (bridge(end + 1, z)) end++;
    spans.push([x, z, end]);
    for (let i = x; i < end; i++) {
      const cutaway = bridge(i - 1, z) && bridge(i + 2, z);
      for (let j = 0; j < 4; j++) {
        const a = i - 0.5 + (j + 0.5) * 0.25;
        const timber = mix(0x8c4840, 0xf2a258, random() * 0.77);
        const w = cutaway ? 0.088 : 0.117;
        const height = range(0.028, 0.042);
        let prev;
        const fiber = seq(10, () => range(0.82, 1.13));
        for (const [s, y, k] of [
          [-1, 0.004, 0.33],
          [-0.85, height, 0.93],
          [0.06, height + 0.004, 0.88],
          [0.72, height, 1.21],
          [1, 0.004, 0.43],
        ]) {
          const row = fiber.map((f, r) =>
            pt(
              a + w * s + jitter(0.003),
              y,
              z - 0.48 + (1.96 * r) / 9,
              timber,
              f * k * (r === 0 || r === 9 ? 0.55 : 1),
            ),
          );
          if (prev) strip(row, prev, false);
          prev = row;
        }
      }
    }
  }
  groundEnd = ix.length;

  // Derive the entire retaining lip from the west-jump metatiles (0x39).
  // Tall cut face to the west, ramp to the east. The V marks are inlaid
  // below the jump arc and repeat only along legal takeoffs.
  function escarpment(x, z) {
    let len = 1;
    while (drop(id(x, z + len))) len++;
    const n = len * 5;
    const pitch = seq(n + 1, (i) => [z - 0.49 + (i * (len - 0.02)) / n, jitter(0.028), range(0.9, 1.05)]);
    let prev;
    for (const [u, y, c] of [
      [-0.47, 0.006, plum],
      [-0.39, 0.04, bronze],
      [-0.354, 0.169, bronze],
      [-0.313, 0.197, brass],
      [-0.286, 0.204, pearl],
      [-0.232, 0.2, gold],
      [-0.198, 0.176, bronze],
      [-0.141, 0.16, 0x974a3c],
      [0.148, 0.082, 0xca7648],
      [0.455, 0.005, 0x8f4744],
    ]) {
      const row = pitch.map(([b, j, k]) => pt(x + u + j, y * k, b, c, k));
      if (prev) strip(row, prev, false);
      prev = row;
    }
    for (let i = 0; i < len; i++) {
      for (const [a, c] of [
        [0.11, bronze],
        [0.04, pearl],
      ]) {
        const row = (f) =>
          [-1, 0, 1].map((s) => {
            const dx = a + 0.136 * abs(s) - 0.147 + f;
            return pt(x + dx, 0.19 - 0.268 * (dx + 0.11), z + i + s * 0.218, c);
          });
        strip(row(0.057), row(0), false);
      }
      for (let j = 0; j < 3; j++)
        chip(x - 0.365, 0.012, z + i + (j - 1) * 0.31, 0.095, 0.086, 0.176, 0x8c494a, 0.04);
    }
  }
  for (const [x, z] of cells) if (id(x, z) === 0x350) escarpment(x, z);

  // Fractured basalt. A low continuous backing keeps the deep crevices
  // closed. Each polygon above it is cut to the near faces of the gallery.
  const base = new Map();
  function bed(i, j) {
    const k = i + j * 512;
    if (base.has(k)) return base.get(k);
    const x = i * 0.5 - 0.5,
      z = j * 0.5 - 0.5,
      d = max(0, distance(x, z, 3));
    const h = min(headroom(x, z) * 0.61, 0.115 + d * 0.32 + 0.06 * sin(x * 3 + z * 1.3));
    const p = pt(x, h, z, mix(0x2a1e3b, ink, smooth(d, 0, 2.5)), 1 - 0.72 * smooth(d, 1.8, 3.7));
    base.set(k, p);
    return p;
  }
  for (let z = -3; z < height + 3; z++)
    for (let x = -3; x < width + 3; x++) {
      if (cut(x, z)) continue;
      for (let j = 2 * z; j < 2 * z + 2; j++)
        for (let i = 2 * x; i < 2 * x + 2; i++)
          quad(bed(i, j), bed(i, j + 1), bed(i + 1, j + 1), bed(i + 1, j));
      for (const [u, v] of axes)
        if (cut(x + u, z + v)) {
          const top = [],
            foot = [];
          for (let i = -1; i <= 1; i++) {
            const a = 2 * x + 1 + u - i * v,
              b = 2 * z + 1 + v + i * u;
            top.push(bed(a, b));
            foot.push(pt(a * 0.5 - 0.5, -0.05, b * 0.5 - 0.5, ink));
          }
          strip(foot, top, false);
        }
    }
  // Half planes of neighbour bisectors and the nearest point on each
  // walkable square. Keep the footprint convex even at an inside corner.
  function clip(r, dx, dz, d) {
    const next = [];
    for (let i = 0; i < r.length; i++) {
      const a = r[i],
        b = r[(i + 1) % r.length];
      const f = a[0] * dx + a[1] * dz - d,
        g = b[0] * dx + b[1] * dz - d;
      if (f <= 0) next.push(a);
      if (f > 0 !== g > 0) next.push([lerp(a[0], b[0], f / (f - g)), lerp(a[1], b[1], f / (f - g))]);
    }
    return next;
  }
  const sites = [];
  const sockets = pillars.map(([x, z]) => [x, z, 0.49]);
  for (const { x, z } of upper) sockets.push([x, z - 1, 0.54]);
  const nearSocket = (x, z) => sockets.some(([u, v, r]) => hypot(x - u, z - v) < r + 0.09);
  function seed(x, z) {
    const d = distance(x, z, 3);
    if (d < 0.12 || d > 3.45 || nearSocket(x, z)) return;
    sites.push([x, z, d]);
  }
  for (let j = -3; j <= height + 3; j++)
    for (let i = -3; i <= width + 3; i++) {
      seed(i + 0.24 * (j % 2) + jitter(0.44), j + jitter(0.42));
    }
  // Small joints on the exposed edge; deep in the rock the slabs fuse.
  for (const [x, z] of cells)
    for (const [u, v] of axes) {
      if (cut(x + u, z + v)) continue;
      const a = x + u * 0.79 + jitter(0.134),
        b = z + v * 0.79 + jitter(0.134);
      if (!sites.some(([i, j]) => sq(a - i) + sq(b - j) < 0.44)) seed(a, b);
    }
  function outline(x, z) {
    let r = [
      [-1.22, -1.2],
      [1.22, -1.2],
      [1.22, 1.2],
      [-1.22, 1.2],
    ];
    for (const [u, v] of sites) {
      const a = u - x,
        b = v - z,
        d = a * a + b * b;
      if (d > 0 && d < 10) r = clip(r, a, b, d * 0.5);
    }
    for (let j = round(z) - 2; j <= round(z) + 2; j++)
      for (let i = round(x) - 2; i <= round(x) + 2; i++) {
        if (!cut(i, j)) continue;
        const a = i - x,
          b = j - z;
        const u = a - min(0.5, max(-0.5, a)),
          v = b - min(0.5, max(-0.5, b));
        r = clip(r, u, v, u * u + v * v);
      }
    for (const [u, v, radius] of sockets) {
      const a = u - x,
        b = v - z,
        d = hypot(a, b);
      if (d < 2) r = clip(r, a, b, d * (d - radius));
    }
    // Collapse slivers before beveling. No hairline triangles after packing.
    for (let j = r.length - 1; j >= 0 && r.length > 3; j--) {
      const a = r[j],
        b = r[(j + 1) % r.length];
      if (hypot(a[0] - b[0], a[1] - b[1]) < 0.067) r.splice(j, 1);
    }
    return r;
  }

  function basalt(x, z, d) {
    const rim = outline(x, z);
    const far = d > 1.91,
      layer = grain(x * 0.64, z * 0.84),
      tilt = jitter(0.34);
    const dark = 1 - 0.93 * smooth(d, 0.79, 3.25);
    const talus = range(0.78, 1.54) + 0.52 * d + 0.33 * layer;
    const crown = mix(0x474064, 0x667f91, 0.44 + layer + 0.24 * sin(z * 3 + x));
    const stone = mix(0x342743, 0x565272, 0.4 + layer);
    const ore = d < 1.47 && vents.some(([u, v]) => sq(u - x) + sq(v - z) < 1.01);
    const a = range(0.27, 0.68),
      k = range(0.74, 1.09) * dark;
    const heights = rim.map(([u, v]) =>
      min(talus + tilt * u + 0.23 * v + jitter(0.12), headroom(x + u * 0.82, z + v * 0.82)),
    );
    const mean = heights.reduce((sum, h) => sum + h, 0) / rim.length;
    const top = min(mean + 0.065, headroom(x, z));
    const profile = far
      ? [
          [1, 0, ink],
          [0.96, 0.83, shale],
          [0.79, 1, stone],
        ]
      : [
          [1, 0, ink],
          [0.995, 0.19, 0x362643],
          [0.934, a, stone],
          [0.93, a + 0.036, ore ? jade : 0x67506a],
          [0.88, a + 0.072, ore ? pine : shale],
          [0.92, 0.854, stone],
          [0.88, 0.927, crown],
          [0.76, 1, crown],
        ];
    let prev;
    const tone = rim.map(([u, v]) => range(0.87, 1.12) + 0.12 * u + 0.12 * v);
    const rings = profile.map(([r, f, c], j) => {
      const row = rim.map(([u, v], i) => {
        const px = x + u * r,
          pz = z + v * r,
          py = j === 0 ? -0.021 : heights[i] * f;
        // Copper stain bleeds down the cleavage at the two crossings.
        // Let it peter out along the actual facets rather than each tile.
        const seam =
          ore &&
          j >= 2 &&
          j <= 5 &&
          spans.some(([l, b, r]) => px > l - 2 && px < r + 2 && abs(pz - b - 0.5) < 3);
        const dye = seam
          ? mix(c, j === 3 ? mint : pine, (0.48 + 0.42 * sin(px * 3 - pz * 2 + layer)) * (j === 5 ? 0.44 : 1))
          : c;
        const light = far ? c : spill(px, pz, paint(dye).clone(), 0.26 + 0.55 * f);
        return pt(px, py, pz, light, k * tone[i] * (j === profile.length - 1 ? 1.13 : 1));
      });
      if (prev) strip(prev, row);
      prev = row;
      return row;
    });
    const peak = pt(x, top, z, far ? stone : spill(x, z, crown.clone(), 0.82), k);
    cap(prev, peak);
    if (far || (random() > 0.14 && !ore)) return;

    // A ribbon crosses the actual bevel rings and splits on the crown.
    // Its thin hot core sits between two wider bands of mineral stain.
    const f = pick(rim.map((_, i) => i)),
      g = (f + 1) % rim.length;
    const extent = hypot(rim[f][0] - rim[g][0], rim[f][1] - rim[g][1]);
    if (extent < 0.23) return;
    const colors = ore ? [pine, tint(mint, 1.36), jade] : [plum, 0xc18d67, bronze];
    let previous;
    for (let j = 1; j <= rings.length; j++) {
      const t = 0.5 + 0.135 * sin(j * 1.72 + x * 5) + jitter(0.062);
      const row = rings[min(j, rings.length - 1)],
        h = j === rings.length ? 0.78 : 0;
      const w = (j === 1 ? 0.001 : range(0.016, 0.052)) / extent;
      const next = colors.map((c, i) => {
        const b = t + (i - 1) * w;
        const coord = (q) => lerp(lerp(pos[3 * row[f] + q], pos[3 * row[g] + q], b), pos[3 * peak + q], h);
        return pt(x + (coord(0) - x) * 1.017, coord(1) + 0.009, z + (coord(2) - z) * 1.017, c, k);
      });
      if (previous) strip(previous, next, false);
      previous = next;
    }
  }
  for (const site of sites) basalt(...site);

  // Octagonal quarry pillars with fluted drums, a chased collar and a
  // sheared-off crown. A recessed sunstone is set into the intact faces.
  function jewel(x, y, z, r, c) {
    const top = pt(x, y + r * 1.38, z, c, 1.4),
      bottom = pt(x, y - r * 1.38, z, c, 0.75);
    const west = pt(x - r, y, z, c, 0.64),
      east = pt(x + r, y, z, c, 1.15);
    const center = pt(x, y, z + r * 0.48, c, 1.78);
    ix.push(west, center, top, top, center, east, east, center, bottom, bottom, center, west);
  }
  function column(x, z, size) {
    const h = min(size, headroom(x, z) - 0.055);
    const p = PI / 8;
    turn(x, z, 8, p, [
      [-0.04, 0.535, ink],
      [0.15, 0.53, plum],
      [0.19, 0.49, steel],
      [0.22, 0.458, 0x957268],
      [0.265, 0.456, bronze],
      [0.304, 0.437, brass],
      [0.331, 0.432, gold],
      [0.364, 0.376, pine],
    ]);
    const shift = jitter(0.67);
    const broken = seq(8, (i) =>
      min(
        headroom(x + 0.33 * cos(p + (i * PI) / 4), z + 0.33 * sin(p + (i * PI) / 4)),
        h * (0.94 + 0.084 * cos(i * 0.785 + shift) + jitter(0.078)),
      ),
    );
    let prev;
    const flutes = seq(24, (i) => p + (PI / 4) * (floor(i / 3) + [0, 0.27, 0.73][i % 3]));
    for (const [r, f, c] of [
      [0.355, 0, ink],
      [0.363, 0.16, shale],
      [0.331, 0.9, steel],
      [0.309, 1, 0xbf9978],
    ]) {
      const row = flutes.map((t, i) => {
        const radius = i % 3 ? r * 0.85 : r;
        const y = lerp(0.317, broken[floor(i / 3)], f);
        return pt(x + radius * cos(t), y, z + radius * sin(t), c, i % 3 ? 0.67 : 1.08);
      });
      if (prev) strip(prev, row);
      prev = row;
    }
    cap(prev, pt(x, h * 0.797, z, shale));
    const neck = 0.35 + (h - 0.35) * 0.36;
    turn(x, z, 8, p, [
      [neck - 0.086, 0.352, ink],
      [neck - 0.061, 0.385, brass],
      [neck - 0.042, 0.386, gold],
      [neck - 0.034, 0.372, pine],
      [neck + 0.042, 0.373, 0x246266],
      [neck + 0.052, 0.387, gold],
      [neck + 0.074, 0.382, brass],
      [neck + 0.108, 0.342, plum],
    ]);
    for (const s of [-1, 1]) {
      rod([x, neck - 0.067, z + 0.368], [x + s * 0.129, neck + 0.027, z + 0.363], 0.017, gold, 5);
      if (h > 1.1) {
        const t = neck + 0.176;
        rod(
          [x + s * 0.243, t + 0.079, z + 0.269],
          [x + s * 0.084, t - 0.041, z + 0.343],
          0.026,
          brass,
          5,
          0.014,
        );
      }
    }
    jewel(x, neck + 0.024, z + 0.377, 0.054, mint);
    if (h > 1.25) {
      const x1 = x + range(-0.095, 0.086);
      chip(x1, h * 0.893, z - 0.073, 0.21, 0.208, 0.17, steel, shift, 7);
      chip(x1 + 0.124, h * 0.866, z + 0.122, 0.087, 0.147, 0.062, jade, shift);
    }
  }
  for (const p of pillars) column(...p);

  // Fixed obstructions use the local dark stone with upright cleavage,
  // distinct from both the round Strength rocks and the orange breakables.
  for (const [x, z] of cells)
    if (crag(id(x, z))) {
      chip(x, 0.014, z, 0.448, 0.46, 0.41, shale, 0.15, 9);
      chip(x - 0.06, 0.198, z - 0.09, 0.318, 0.471, 0.28, steel, -0.45, 7);
      chip(x + 0.21, 0.017, z + 0.16, 0.164, 0.29, 0.19, pine);
      chip(x - 0.263, 0.025, z + 0.23, 0.12, 0.17, 0.094, 0x897781);
    }

  // Small colonies of blade crystals feed the cold seams. The tapered
  // facets share a root but lean apart like an opened fan.
  function crystal(x, y, z, r, h, dx, dz) {
    const n = 5,
      angle = range(0, tau);
    let last;
    for (const [t, w, c] of [
      [0, 0.69, pine],
      [0.22, 1, 0x18958d],
      [0.79, 0.84, mint],
    ]) {
      const row = seq(n, (i) => {
        const a = angle + (i * tau) / n;
        return pt(
          x + t * dx + r * w * cos(a),
          y + t * h,
          z + t * dz + r * w * sin(a),
          c,
          i % 2 ? 0.64 : 1.25,
        );
      });
      if (last) strip(last, row);
      last = row;
    }
    cap(last, pt(x + dx, y + h, z + dz, ice, 1.56));
  }
  function fern(x, y, z, s) {
    const phase = random() * tau;
    for (let i = 0; i < 7; i++) {
      const a = phase + i * 2.4,
        u = cos(a) * s,
        v = sin(a) * s;
      const w = range(0.12, 0.25),
        f = range(0.51, 1.04),
        h = range(0.52, 1.1);
      const blade = pick([0x359665, 0x53ad69, 0x3fc492, 0x549c84]);
      const base = pt(x, y, z, pine);
      const mid = pt(x + u * f * 0.48, y + h * s * 0.86, z + v * f * 0.48, blade);
      const left = pt(x + u * f * 0.54 + v * w, y + h * s * 0.6, z + v * f * 0.54 - u * w, blade, 0.75);
      const right = pt(x + u * f * 0.54 - v * w, y + h * s * 0.6, z + v * f * 0.54 + u * w, blade, 1.1);
      const tip = pt(x + u * f, y + h * s * range(0.55, 1.1), z + v * f, 0xb0d65f);
      ix.push(base, right, mid, base, mid, left, left, mid, tip, mid, right, tip);
    }
  }
  for (const [x, z] of vents) {
    const h = min(headroom(x, z), range(0.49, 0.85));
    for (let i = -2; i <= 2; i++) {
      const a = i * 0.075,
        t = h * (1 - 0.21 * abs(i)) * range(0.85, 1.07);
      crystal(x + a, 0.016, z + jitter(0.085), range(0.049, 0.082), t, a * 1.2, jitter(0.094));
    }
    fern(x - 0.21, 0.042, z + 0.065, 0.213);
    fern(x + 0.24, 0.039, z + 0.04, 0.147);
  }
  // Fallen plates, splinters of pyrite, moss cushions and waxcaps. Cluster
  // by the rock cut rather than dropping one prop into every tile corner.
  for (let j = 0; j < 2500; j++) {
    const x = range(2, 45),
      z = range(0.55, 28);
    const a = round(x),
      b = round(z);
    if (!cut(a, b) || drop(id(a, b)) || bridge(a, b) || stair(a, b) || shaft(a, b)) continue;
    const d = -distance(x, z, 1);
    if (d > 0.187 || d < 0.017) continue;
    const wet = grain(x * 0.7, z * 0.9) > 0.014;
    const size = range(0.044, 0.156);
    const pigment = wet ? pick([0x2b6861, 0x4c864e, 0x275157]) : pick([shale, 0x725066, 0x925542]);
    chip(x, 0.004, z, size, size * 0.64, size * 0.78, pigment, random() * tau);
    for (let i = 0; i < 3; i++) {
      const r = size * range(0.16, 0.48);
      chip(
        x + jitter(size * 1.53),
        0.004,
        z + jitter(size),
        r,
        r * 0.54,
        r * 0.67,
        i ? pigment : brass,
        random() * tau,
        5,
      );
    }
    if (wet && random() < 0.47) fern(x, 0.02, z, range(0.092, 0.224));
    else if (wet && random() < 0.46) {
      for (let i = 0; i < 3; i++) {
        const u = x + i * 0.075 - 0.06,
          v = z + jitter(0.055),
          h = range(0.083, 0.22);
        turn(u, v, 6, 0, [
          [0.002, 0.021, bronze],
          [h, 0.016, pearl],
          [h + 0.009, 0.067, brass],
          [h + 0.024, 0.053, 0xff7240],
          [h + 0.041, 0.025, gold],
        ]);
      }
    }
  }

  // Brass-tipped guard stones stop short of the shared slots. Pick out
  // the north edges of the high galleries where 209 forbids ascent.
  function post(x, z, h) {
    turn(x, z, 7, 0, [
      [0.013, 0.087, plum],
      [0.084, 0.088, brass],
      [0.114, 0.067, bronze],
      [h - 0.073, 0.058, pine],
      [h - 0.061, 0.079, gold],
      [h - 0.033, 0.077, brass],
      [h, 0.055, pearl],
    ]);
  }
  for (const [l, z, r] of spans) {
    for (const s of [-1, 1])
      for (const side of [-1, 1]) {
        const a = side < 0 ? l - 0.41 : r - 0.59,
          b = side < 0 ? l + 1.395 : r + 1.39;
        const v = z + 0.5 + s * 0.92,
          h = s === 1 ? 0.246 : 0.406;
        const level = (t) => h - 0.044 - 0.078 * sin(t * PI);
        for (let i = 0; i < 5; i++) {
          const t = i / 5,
            f = (i + 1) / 5;
          rod([lerp(a, b, t), level(t), v], [lerp(a, b, f), level(f), v], 0.029, brass, 5);
        }
        rod([a, 0.081, v], [b, 0.081, v], 0.054, bronze, 6);
        for (const x of [a, b]) post(x, v, h + 0.036);
        // Riveted bowstring truss on the high side only. All braces
        // terminate on the surveyed posts, clear of the crossing slot.
        if (s < 0) {
          const mid = (a + b) / 2;
          for (const sign of [-1, 1]) {
            const end = sign < 0 ? a : b;
            const knee = lerp(end, mid, 0.62);
            rod([end, 0.31, v], [knee, 0.095, v], 0.042, pine, 5, 0.028);
            rod([knee, 0.095, v], [mid, level(0.5), v], 0.027, gold, 5);
            rod([end, 0.09, v], [lerp(end, mid, 0.39), level(0.195), v], 0.023, brass, 5);
            rod([knee, 0.096, v - 0.04], [knee, 0.096, v + 0.061], 0.047, brass, 6);
          }
          turn(mid, v, 6, 0, [
            [0.05, 0.074, bronze],
            [0.142, 0.094, brass],
            [0.23, 0.089, pine],
            [0.298, 0.103, gold],
            [0.337, 0.066, bronze],
          ]);
          jewel(mid, 0.213, v + 0.068, 0.075, mint);
        }
        // Let the studded binding continue over the stone approach.
        // Keep the top below the original rivet heads.
        const binding = (x) =>
          [
            [-0.082, -0.018, bronze],
            [-0.082, 0.035, bronze],
            [-0.065, 0.048, brass],
            [-0.049, 0.046, pine],
            [0.049, 0.046, pine],
            [0.065, 0.048, gold],
            [0.082, 0.035, bronze],
            [0.082, -0.018, bronze],
          ].map(([d, y, c]) => pt(x, y, v - s * 0.13 + d, c));
        const west = binding(a),
          east = binding(b);
        strip(west, east, false);
        cap(west, pt(a, 0.018, v - s * 0.13, bronze));
        cap(east.reverse(), pt(b, 0.018, v - s * 0.13, bronze));
        for (let i = 0; i < 4; i++) {
          const x = lerp(a, b, (i + 0.5) / 4);
          turn(x, v - s * 0.13, 6, 0, [
            [0.023, 0.041, bronze],
            [0.056, 0.034, gold],
          ]);
        }
      }
  }
  for (const [x, z] of cells) {
    if (high(x, z) && !cut(x, z - 1) && id(x, z) === 0x209) {
      for (let i = -1; i <= 1; i++) chip(x + 0.33 * i, 0.028, z - 0.461, 0.206, 0.15, 0.126, 0x906567, 0.07);
    }
    if (!stair(x, z) || stair(x, z - 1)) continue;
    for (const s of [-1, 1]) {
      const a = x + s * 0.517;
      for (let j = 0; j < 5; j++) {
        chip(a, 0.032, z - 0.312 + j * 0.4, 0.118, 0.236 - 0.027 * j, 0.24, 0x9a6254, 0, 7);
      }
      post(a, z - 0.407, 0.39);
      post(a, z + 1.362, 0.238);
    }
  }

  // Amber cage lamp and chisel-cut ladder stiles. At an ascent the rear
  // support is aligned with 20f, a full tile north of the 216 threshold.
  function lamp(x, y, z) {
    turn(x, z, 8, PI / 8, [
      [y, 0.057, bronze],
      [y + 0.031, 0.104, brass],
      [y + 0.064, 0.11, gold],
      [y + 0.083, 0.084, 0xff6c19],
      [y + 0.178, 0.078, tint(0xffde55, 1.85)],
      [y + 0.254, 0.082, tint(pearl, 1.6)],
      [y + 0.271, 0.114, bronze],
      [y + 0.292, 0.125, gold],
      [y + 0.342, 0.075, pine],
      [y + 0.377, 0.028, brass],
    ]);
    for (const s of [-1, 1])
      rod([x + s * 0.075, y + 0.058, z + 0.05], [x + s * 0.072, y + 0.278, z + 0.049], 0.012, bronze, 5);
  }
  function rung(x, y, z, r) {
    const w = 0.34;
    rod([x - w, y, z], [x + w, y, z], r, 0xd78946, 8);
    rod([x - 0.186, y + 0.009, z], [x + 0.186, y + 0.009, z], r * 0.97, 0xffdc81, 7);
    for (const side of [-1, 1]) {
      const a = x + side * 0.296;
      rod([a - 0.033, y, z], [a + 0.033, y, z], r * 1.31, bronze, 7);
      rod([a, y, z + r * 0.67], [a, y, z + r * 1.54], r * 0.56, gold, 6);
    }
  }
  for (const { x, z } of warps) {
    if (shaft(x, z)) {
      for (const s of [-1, 1]) {
        const u = x + s * 0.291;
        rod([u, -0.68, z - 0.285], [u, 0.128, z - 0.157], 0.038, bronze);
        rod([u, 0.104, z - 0.161], [u, 0.197, z - 0.223], 0.043, gold);
        rod([u, 0.197, z - 0.223], [u, 0.188, z - 0.34], 0.043, gold);
        rod([u, 0.188, z - 0.34], [u, 0.038, z - 0.367], 0.044, brass);
      }
      for (let i = 0; i < 4; i++) rung(x, 0.013 - i * 0.168, z - 0.109 - i * 0.036, 0.027);
      for (const s of [-1, 1]) {
        jewel(x + s * 0.38, 0.104, z + 0.075, 0.041, mint);
        turn(x + s * 0.38, z + 0.039, 7, 0, [
          [0.044, 0.058, bronze],
          [0.097, 0.054, brass],
        ]);
      }
    } else {
      const top = min(1.89, headroom(x, z - 1) + 0.11);
      const t = (y) => z - 0.458 - 0.146 * y;
      // Socket in the cliff and twin shoulders with a luminous keystone.
      const shape = [
        [-0.47, -0.454],
        [0.47, -0.454],
        [0.516, -0.306],
        [0.488, 0.204],
        [0.346, 0.288],
        [-0.346, 0.288],
        [-0.488, 0.204],
        [-0.516, -0.306],
      ];
      const rim = (r, y, c) => shape.map(([a, b]) => pt(x + a * r, y, z - 1 + b * r, c));
      let prev = rim(1, -0.015, ink);
      for (const [r, f, c] of [
        [1, 0.24, plum],
        [0.99, 0.76, pine],
        [0.951, 0.84, steel],
        [0.945, 0.88, brass],
        [0.9, 0.902, gold],
        [0.847, 1, shale],
      ]) {
        const row = rim(r, f * top, c);
        strip(prev, row);
        prev = row;
      }
      cap(prev, pt(x, top + 0.053, z - 1.064, steel));
      for (const s of [-1, 1]) {
        const a = x + s * 0.303;
        rod([a, 0, t(0)], [a, top, t(top)], 0.064, 0x814538, 8);
        for (const y of [0.063, top * 0.36, top - 0.117])
          rod([a, y, t(y)], [a, y + 0.096, t(y + 0.096)], 0.072, gold, 8);
        if (top > 1.35 || s === 1) {
          const u = x + s * 0.454;
          rod([a, top * 0.62, t(top * 0.62)], [u, top * 0.62, t(top * 0.62)], 0.035, bronze);
          lamp(u, top * 0.62, t(top * 0.62));
        }
      }
      const count = max(4, round(top / 0.222));
      for (let i = 0; i < count; i++) {
        const y = 0.124 + (i * (top - 0.18)) / (count - 1);
        rung(x, y, t(y) + 0.047, 0.041);
      }
      for (const s of [-1, 1]) {
        rod([x + s * 0.39, 0.027, z - 0.409], [x + s * 0.39, 0.027, z + 0.196], 0.035, brass, 6);
        turn(x + s * 0.39, z + 0.196, 8, 0, [
          [0.01, 0.069, bronze],
          [0.059, 0.05, gold],
        ]);
      }
    }
  }

  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geometry.setIndex(ix);
  geometry.computeVertexNormals();
  const normals = geometry.attributes.normal.array;
  const parts = new Map();
  for (let i = 0; i < ix.length; i += 3) {
    const a = ix[i] * 3,
      b = ix[i + 1] * 3,
      c = ix[i + 2] * 3;
    const bx = floor((pos[a] + pos[b] + pos[c] + 1.5) / 15);
    const bz = floor((pos[a + 2] + pos[b + 2] + pos[c + 2] + 1.5) / 15);
    const kind = i < groundEnd ? ground : 0;
    const key = bx + 64 * bz + 1024 * kind;
    if (!parts.has(key)) parts.set(key, { kind, p: [], n: [], c: [], indices: [], lookup: new Map() });
    const part = parts.get(key);
    for (let j = i; j < i + 3; j++) {
      const index = ix[j];
      if (!part.lookup.has(index)) {
        part.lookup.set(index, part.p.length / 3);
        for (let k = index * 3; k < index * 3 + 3; k++) {
          part.p.push(pos[k]);
          part.n.push(normals[k]);
          part.c.push(rgb[k]);
        }
      }
      part.indices.push(part.lookup.get(index));
    }
  }
  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.86 });
  for (const { kind, p, n, c, indices } of parts.values()) {
    const g = new T.BufferGeometry();
    for (const [name, data] of [
      ["position", p],
      ["normal", n],
      ["color", c],
    ])
      g.setAttribute(name, new T.Float32BufferAttribute(data, 3));
    g.setIndex(indices);
    const mesh = new T.Mesh(g, material);
    mesh.name = kind === ground ? "Worn limestone and timber" : "Basalt and sunstone";
    mesh.userData.fieldMaterial = kind;
    root.add(mesh);
  }
}
