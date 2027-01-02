// Victory Road, the two spillways
export const name = "Victory Road B2F";
export const indoor = true;
// Vito, Owen, Caroline, Julie, Dianne and Felix. The Full Heal (5) is a live
// prop. The two background events are buried items, with no visible signs.
export const actors = { 1: 2, 2: 3, 3: 4, 4: 7, 6: 4, 7: 2 };

export default function victoryRoad({ T, root, map, random }) {
  const { width, height, tile, solid, warps } = map;
  const { sin, cos, PI, abs, min, max, round, floor, ceil, hypot, exp, sqrt } = Math;
  const tau = PI * 2,
    smooth = T.MathUtils.smoothstep;
  const sat = (t) => max(0, min(1, t));
  const mix = (a, b, t) => a + (b - a) * t;
  const rand = (a, b) => mix(a, b, random());
  const pick = (values) => values[floor(random() * values.length)];
  const both = [-1, 1];
  const sides = [
    [0, -1],
    [1, 0],
    [0, 1],
    [-1, 0],
  ];
  const hash = (x, z) => {
    const n = sin(131.17 * x + 274.73 * z) * 31987.421;
    return n - floor(n);
  };
  function noise(x, z) {
    const a = floor(x),
      b = floor(z);
    const u = smooth(x - a, 0, 1),
      v = smooth(z - b, 0, 1);
    return mix(mix(hash(a, b), hash(a + 1, b), u), mix(hash(a, b + 1), hash(a + 1, b + 1), u), v);
  }
  const palette = new Map();
  function color(c) {
    if (c.isColor) return c;
    if (!palette.has(c)) palette.set(c, new T.Color(c));
    return palette.get(c);
  }
  const blend = (a, b, t) => color(a).clone().lerp(color(b), sat(t));
  const tint = (a, l) => color(a).clone().multiplyScalar(l);
  const ink = 0x101329,
    indigo = 0x282746,
    plum = 0x523958,
    slate = 0x495378;
  const mist = 0x91acc6,
    pool = 0x164884,
    turquoise = 0x28cacf,
    sky = 0x72ebff;
  const frost = 0xc2fff9,
    white = 0xfffce1,
    brass = 0xeb9533,
    gold = 0xffcd65;
  const iron = 0x36415b,
    bark = 0x55313a,
    oak = 0xb66132,
    fern = 0x319381;

  // The compiler uses the centre of a mesh to pick its five-tile draw cell.
  // Keep each continuous prop together, sharing indices within its rings.
  const batches = new Map();
  let batch;
  function at(x, z, material = 0) {
    const key = [floor((x + 0.5) / 5), floor((z + 0.5) / 5), material].join();
    if (!batches.has(key)) batches.set(key, { xyz: [], rgb: [], indices: [], shared: new Map(), material });
    batch = batches.get(key);
  }
  const count = () => batch.xyz.length / 3;
  function point(x, y, z, c, k = 1) {
    const p = color(c);
    batch.rgb.push(p.r * k, p.g * k, p.b * k);
    return batch.xyz.push(x, y, z) / 3 - 1;
  }
  function quad(a, b, c, d) {
    batch.indices.push(a, b, d, b, c, d);
  }
  function belt(a, b, n) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      quad(a + i, b + i, b + j, a + j);
    }
  }
  function cap(row, n, centre, down = false) {
    for (let i = 0; i < n; i++) {
      const a = row + i,
        b = row + ((i + 1) % n);
      if (down) batch.indices.push(b, centre, a);
      else batch.indices.push(a, centre, b);
    }
  }
  // A tapered paint stroke on a horizontal surface. Use short segments so
  // even the finest lines follow the native waterfall displacement.
  function stroke(nodes, c, k = 1) {
    let prev;
    for (let i = 0; i < nodes.length; i++) {
      const [x, y, z, r, dye = c] = nodes[i];
      const a = nodes[max(0, i - 1)],
        b = nodes[min(nodes.length - 1, i + 1)];
      const u = b[0] - a[0],
        v = b[2] - a[2],
        w = max(0.002, r) / hypot(u, v);
      const row = point(x - v * w, y, z + u * w, dye, k);
      point(x + v * w, y, z - u * w, dye, k);
      if (i) quad(prev, row, row + 1, prev + 1);
      prev = row;
    }
  }
  function arc(x, y, z, w, d, start, run, weight, c, n = 9) {
    const line = [];
    for (let i = 0; i <= n; i++) {
      const t = start + (run * i) / n;
      line.push([x + w * cos(t), y, z + d * sin(t), weight * sin((PI * i) / n)]);
    }
    stroke(line, c);
  }

  // The ordinary cave floor (211) is also used for solid walls. Conversely,
  // the Surf fringe, spillway and white tails are all open elevation 1.
  const waterIDs = new Set([
    0x178, 0x179, 0x180, 0x181, 0x189, 0x190, 0x192, 0x198, 0x19a, 0x27b, 0xbb, 0xb3, 0xbc, 0xb9, 0x374,
    0x375, 0x376,
  ]);
  const open = (x, z) => x >= 0 && x < width && z >= 0 && z < height && !solid(x, z);
  const wet = (x, z) => open(x, z) && waterIDs.has(tile(x, z));
  const deck = (id) => (id >= 0x2bb && id <= 0x2bd) || (id >= 0x2c3 && id <= 0x2c5);
  const step = (id) => id === 0x204;
  const walkway = (x, z) => open(x, z) && !wet(x, z);
  const falls = [],
    edges = [],
    banks = [],
    dry = [],
    water = [],
    stairs = [];
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      if (!open(x, z)) continue;
      const id = tile(x, z),
        lake = wet(x, z);
      if (id === 0xb3) falls.push([x, z - 1, z + 3]);
      if (step(id) && !step(tile(x, z - 1))) stairs.push([x, z]);
      (lake ? water : dry).push([x, z]);
      for (const [dx, dz] of sides) {
        if (!open(x + dx, z + dz)) edges.push([x, z, dx, dz, lake]);
        else if (lake && !wet(x + dx, z + dz)) banks.push([x, z, dx, dz]);
      }
    }
  // Physical distance to a tile boundary, not to the centre of the tile.
  // Interpolate light across several rows, including the tight landings.
  function proximity(x, z, test) {
    let distance = 2.5;
    for (let j = round(z) - 2; j <= round(z) + 2; j++)
      for (let i = round(x) - 2; i <= round(x) + 2; i++) {
        if (!test(i, j)) continue;
        const dx = max(0, abs(x - i) - 0.5),
          dz = max(0, abs(z - j) - 0.5);
        distance = min(distance, dx * dx + dz * dz);
      }
    return sqrt(distance);
  }
  const blocked = (x, z) => !open(x, z);
  // The worn middle of the trail forks toward both ladders, the stairs and
  // the two landings. Intersections fade into one another in world space.
  const tracks = [];
  function trail(radius, ...nodes) {
    for (let i = 1; i < nodes.length; i++) {
      const [x, z] = nodes[i - 1],
        [u, v] = nodes[i];
      tracks.push([x, z, u - x, v - z, radius]);
    }
  }
  trail(0.92, [30, 25], [31.9, 25.45], [33.85, 24], [34, 20.6], [34, 17]);
  trail(0.66, [32.5, 25.45], [35.7, 24.8], [37.4, 25.87], [40, 26], [40, 22.1], [42.8, 21.5]);
  trail(0.96, [43, 2], [43.55, 5.8], [42.8, 9.6], [42.15, 14.4], [41.8, 18.6], [42.1, 19.6]);
  trail(0.79, [43.9, 7.6], [40.8, 6.85], [38.4, 4.4], [34.4, 4.69], [33.66, 7.9], [34, 9.4], [34, 13.2]);
  trail(0.6, [37, 2.15], [36.6, 4], [36.4, 4.7]);
  trail(0.92, [5, 26], [8.5, 25.35], [11.5, 25.02], [13.96, 23.9], [14, 17.9]);
  trail(0.9, [4.3, 6], [5.7, 8.35], [3.7, 9.1], [1.64, 10.2], [1.51, 16.72], [2.5, 18.89], [8.75, 19.46]);
  trail(0.96, [8.5, 19.55], [18.72, 19.5], [22.85, 20.27], [25.48, 19.76], [29.6, 18.6], [41.8, 18.59]);
  trail(0.7, [14, 7.98], [16.25, 7.25], [20.6, 7.23], [24, 8]);
  trail(0.73, [19, 12], [19, 13.35]);
  function tread(x, z) {
    let d = 3;
    for (const [u, v, a, b, r] of tracks) {
      const s = x - u,
        t = z - v,
        k = sat((s * a + t * b) / (a * a + b * b));
      d = min(d, ((s - a * k) ** 2 + (t - b * k) ** 2) / (r * r));
    }
    return 1 - smooth(d + 0.38 * sin(x * 2.3 + z) * cos(z * 3.56 - x), 0.04, 2.4);
  }
  // Pools of lamplight, with a second colour from the wet rock faces.
  const lamps = warps.map(({ x, z }) => [x + (x === 43 ? 0.73 : -0.72), z - 0.33]);
  const spans = [
    [8.5, 18.5, 18.5, 14],
    [29.5, 38.5, 17.5, 34],
  ];
  for (const [l, r, z] of spans) lamps.push([l + 0.12, z + 0.06], [r - 0.12, z + 0.06]);
  for (const [x, z] of stairs) lamps.push([x - 0.74, z - 0.13]);
  function glow(x, z) {
    let power = 0;
    for (const [u, v] of lamps) power = max(power, 1.32 / ((x - u) ** 2 + (z - v) ** 2 + 1.1));
    return sat(power - 0.08);
  }
  function soil(x, z) {
    const wall = proximity(x, z, blocked),
      water = proximity(x, z, wet);
    const shade = smooth(wall, 0, 1.16),
      coast = 1 - smooth(water, 0.02, 1.4);
    const wash = noise(1.4 * x + 0.73 * z, 1.95 * z),
      mark = noise(5.4 * x, 6.3 * z + wash);
    const path = tread(x, z) * (0.47 + 0.53 * shade);
    const a = blend(0x664858, 0x987067, 0.31 * shade + 0.5 * wash);
    a.lerp(blend(0xba7656, 0xf0bd7c, wash), path * 0.92);
    a.lerp(color(0x486082), coast * (0.64 - 0.31 * path));
    a.lerp(color(0x302845), 0.66 * (1 - shade));
    a.lerp(color(0xfba545), 0.72 * glow(x, z));
    a.multiplyScalar(0.72 + 0.23 * wash + 0.24 * mark + 0.085 * sin(19 * x + 7 * z));
    return a;
  }
  const surface = (x, z) => -0.05 + 0.009 * sin(4.9 * x + 8.1 * z) * cos(6 * z - 3 * x);
  function sapphire(x, z) {
    const edge = proximity(x, z, (i, j) => !wet(i, j));
    const bend = noise(0.51 * x + 1.12 * z, z * 0.85);
    const stripe = noise(1.65 * x, 4.9 * z + 2 * bend);
    const water = blend(0x112963, 0x0863ad, 0.27 + 0.57 * bend + 0.18 * stripe);
    water.lerp(color(0x0caeb8), (1 - smooth(edge + stripe * 0.22, 0.05, 1.17)) * 0.87);
    water.lerp(color(0x58e5cf), 0.54 * (1 - smooth(edge, 0, 0.28)));
    water.multiplyScalar(0.71 + 0.31 * stripe + 0.17 * noise(6 * x, 13 * z));
    for (const [mid, top, end] of falls) {
      const u = x - mid,
        v = z - top;
      const jet =
        (1 - smooth(abs(u), 1.33, 1.68)) * smooth(v, -1.18, 0.22) * (1 - smooth(z, end - 0.14, end + 0.57));
      const threads = sin(11 * u + 0.56 * sin(2 * v + 5 * u)) + 0.58 * cos(19 * u - v);
      water.lerp(blend(0x0f81ce, 0x6cefea, 0.52 + 0.22 * threads + 0.09 * v), jet);
      const lip = exp(-((v - 0.24) ** 2) * 11);
      const churn = exp(-((z - end + 0.11) ** 2) * 2.48 - (u / 1.8) ** 4);
      water.lerp(color(frost), sat(0.56 * lip * jet + (0.23 + 0.61 * stripe) * churn));
    }
    return water;
  }

  // A single set of wandering knots for all the banks. Round the corners
  // of protruding rock and erode the outside of bends a little further.
  const div = 5,
    stride = width * div + 1;
  function knot(i, j) {
    let x = i / div - 0.5,
      z = j / div - 0.5;
    const u = round(i / div),
      v = round(j / div);
    const du = abs(i / div - u),
      dv = abs(j / div - v);
    if (du < 0.46 && dv < 0.46) {
      const w = (1 - du * 2) * (1 - dv * 2);
      for (const test of [open, wet]) {
        const a = +test(u - 1, v - 1),
          b = +test(u, v - 1),
          c = +test(u - 1, v),
          d = +test(u, v);
        if ((a + b + c + d) % 2 === 1) {
          const r = w * (test === open ? 0.084 : 0.066);
          x += (b + d - a - c) * r;
          z += (c + d - a - b) * r;
        }
      }
    }
    return [
      x + 0.038 * sin(3.4 * z + x) + 0.054 * (hash(i, j) - 0.5),
      z + 0.036 * cos(x * 4.1 - z) + 0.055 * (hash(j, -i) - 0.5),
    ];
  }
  function field(x, z, lake) {
    // Ground pass 6 receives the actor contacts. Only pass 0 gets Surf's
    // local displacement, which also follows the blue surface markings.
    at(x, z, lake ? 0 : 6);
    const rows = [];
    const id = tile(x, z);
    for (let k = 0; k <= div; k++)
      for (let h = 0; h <= div; h++) {
        const i = x * div + h,
          j = z * div + k,
          key = i + j * stride;
        if (!batch.shared.has(key)) {
          const [u, v] = knot(i, j);
          const y = lake ? surface(u, v) : -0.011 + 0.006 * sin(u * 4 + v * 8);
          const under = deck(id) || step(id);
          const c = lake ? sapphire(u, v) : under ? indigo : soil(u, v);
          batch.shared.set(key, point(u, under ? -0.064 : y, v, c));
        }
        const p = rows.push(batch.shared.get(key)) - 1;
        if (h && k) quad(rows[p - div - 2], rows[p - 1], rows[p], rows[p - div - 1]);
      }
  }
  for (const [x, z] of dry) field(x, z, false);
  for (const [x, z] of water) field(x, z, true);
  // Close the cut edges with layered, damp shale. The lower rings are
  // tucked under the surface so nothing opens when the wake passes.
  function lip(x, z, dx, dz, lake, beach) {
    at(x, z, 6);
    const levels = beach
      ? [
          [-0.19, 0.024, 0x123350],
          [-0.052, 0.012, 0x216079],
          [-0.013, -0.008, 0x97b798],
        ]
      : [
          [-0.62, 0, ink],
          [-0.2, 0.017, indigo],
          [lake ? -0.041 : -0.009, -0.011, 0x554a6b],
        ];
    let prev;
    for (let i = 0; i <= div; i++) {
      const t = i - div * 0.5;
      const [u, v] = knot((x + 0.5 + dx * 0.5) * div - dz * t, (z + 0.5 + dz * 0.5) * div + dx * t);
      const row = count();
      for (const [y, r, c] of levels) point(u + r * dx, y, v + r * dz, c, 0.82 + 0.23 * noise(6 * u, 6 * v));
      if (i) for (let j = 0; j < levels.length - 1; j++) quad(prev + j, prev + j + 1, row + j + 1, row + j);
      prev = row;
    }
  }
  for (const edge of edges) lip(...edge, false);
  for (const [x, z, dx, dz] of banks) lip(x + dx, z + dz, -dx, -dz, false, true);

  // Rock breaks on two planes. A common strike through the stacked slabs,
  // a slightly dipped bedding plane and a clipped, brighter upper bevel.
  function shale(x, y, z, w, h, d, base, top, angle = 0, thin = false) {
    const u = cos(angle),
      v = sin(angle),
      cut = rand(0.39, 0.73),
      lean = rand(-0.12, 0.12);
    const polygon = [
      [1, -cut],
      [0.94, cut],
      [cut, 0.96],
      [-0.48, 1],
      [-1, 0.43],
      [-0.95, -0.56],
      [-cut, -1],
      [0.62, -0.94],
    ];
    const pitch = rand(-0.13, 0.13),
      dip = rand(-0.11, 0.11);
    const pts = polygon.map(([a, b]) => {
      const f = rand(0.89, 1.045);
      return [a * f, b * f, a * pitch + b * dip, rand(0.76, 1.05)];
    });
    const levels = thin
      ? [
          [-0.17, 1, base],
          [0.76, 0.86, top],
        ]
      : [
          [-0.18, 0.98, tint(base, 0.49)],
          [0.53, 1, base],
          [0.86, 0.9, top],
          [0.99, 0.73, tint(top, 0.87)],
        ];
    let last;
    for (const [t, r, c] of levels) {
      const row = count();
      for (const [a, b, shift, k] of pts) {
        const l = (a * r + lean * t) * w,
          m = b * r * d;
        point(x + l * u - m * v, y + h * (t + shift * r), z + l * v + m * u, c, k);
      }
      if (last !== undefined) belt(last, row, 8);
      last = row;
    }
    cap(last, 8, point(x + lean * w * u, y + h, z + lean * w * v, top));
  }
  function chip(x, y, z, w, h, d, c, turn = 0) {
    const u = cos(turn),
      v = sin(turn),
      base = count();
    for (let i = 0; i < 6; i++) {
      const a = (i * tau) / 6,
        l = w * cos(a),
        m = d * sin(a);
      point(x + l * u - m * v, y, z + l * v + m * u, c, 0.52 + 0.21 * sin(a));
    }
    cap(base, 6, point(x + 0.12 * w, y + h, z, c, 1.18));
  }

  // Cutaway at the near lip. Measure headroom back towards playable ground,
  // including the yawed view over each cascade and the narrow west gallery.
  function headroom(x, z) {
    let h = 4.8;
    for (let j = floor(z); j >= max(0, floor(z) - 5); j--) {
      for (let i = round(x) - 2; i <= round(x) + 2; i++) {
        if (!open(i, j)) continue;
        const side = abs(x - i),
          front = z - j;
        if (side < 0.79 + 0.35 * front)
          h = min(h, 0.26 + max(0, front - 0.6) * 0.9 + max(0, side - 0.69) * 0.69);
      }
    }
    return h;
  }
  const nearLadder = (x, z) => warps.some((w) => abs(x - w.x) < 0.83 && z <= w.z && z > w.z - 1.6);
  const reef = (x, z) => tile(x, z) >= 0x150 && tile(x, z) <= 0x15b;
  const ledge = (x, z) => z === 20 && x >= 40 && x <= 44;
  const flank = (x, z) => falls.some(([u, v, end]) => abs(x - u) < 2.88 && z > v - 0.55 && z < end);
  // A continuous, nearly black recess behind the lit strata. The far banks
  // disappear into this shade beyond the reach of the field light.
  for (let z = -8; z < height + 7; z += 4)
    for (let x = -8; x < width + 7; x += 4) {
      at(x + 2, z + 2);
      let last;
      for (let j = 0; j <= 4; j++) {
        const row = count();
        for (let i = 0; i <= 4; i++) {
          const a = x + i,
            b = z + j;
          point(a, -0.58, b, blend(0x0b1025, 0x262245, noise(a * 0.37, b * 0.51)));
          if (j && i) quad(last + i - 1, row + i - 1, row + i, last + i);
        }
        last = row;
      }
    }
  for (let z = -4; z <= height + 3; z++)
    for (let x = -4; x <= width + 3; x++) {
      if (open(x, z) || sides.some(([u, v]) => open(x + u, z + v))) continue;
      const dist = proximity(x, z, open);
      if (dist < 1.21 || random() > 0.42) continue;
      const h = min(headroom(x, z), rand(0.73, 3.42)) + 0.36;
      at(x, z);
      shale(
        x,
        -0.48,
        z,
        rand(0.74, 1.27),
        h,
        rand(0.69, 1.1),
        ink,
        blend(0x181b38, 0x3e3652, random() * 0.74),
        rand(-0.38, 0.31),
      );
    }
  // Fluted calcite, pendant in irregular groups under overhanging shelves.
  // The reflected blue climbs the thin ends and dies out under the cornice.
  function icicle(x, y, z, r, length, light) {
    let last;
    const lean = rand(-0.34, 0.34) * r;
    const phase = random();
    for (const [f, w, c] of [
      [0.9, 0.13, light],
      [0.49, 0.44, slate],
      [0.16, 0.87, indigo],
      [-0.12, 1.25, plum],
    ]) {
      const row = count();
      for (let j = 0; j < 7; j++) {
        const a = phase + (tau * j) / 7,
          k = 0.92 + 0.12 * cos(a * 3);
        point(
          x + w * r * k * cos(a) + lean * f,
          y - f * length,
          z + w * r * k * sin(a),
          c,
          0.88 + 0.28 * cos(2 * a) + 0.19 * sin(3 * a),
        );
      }
      if (last === undefined) cap(row, 7, point(x + lean, y - length, z, light, 1.35), true);
      else belt(last, row, 7);
      last = row;
    }
  }
  function canopy(x, z, y, w, d, wetWall) {
    const tip = wetWall ? 0x63cacf : 0x9f8098;
    const n = ceil(w * 5);
    for (let i = 0; i < n; i++) {
      const u = x + ((i + random() * 0.49) / n - 0.52) * w * 1.64;
      const r = rand(0.085, 0.19),
        l = min(y - 0.24, rand(0.37, 1.39));
      icicle(u, y + 0.08, z + d * rand(0.67, 0.87), r, l, tip);
    }
    shale(x, y, z, w, 0.48, d, indigo, 0x393951, rand(-0.045, 0.045));
    shale(x - 0.047, y + 0.32, z - 0.06, w * 1.08, 0.38, d * 0.94, ink, 0x242342, -0.04);
  }

  // Stitch runs along the *collision* boundary, then fracture each into
  // different widths. Never draw a line of identical rocks per metatile.
  const edgeSet = new Set(edges.map((e) => e.slice(0, 4).join()));
  for (const [x, z, dx, dz] of edges) {
    const tx = abs(dz),
      tz = abs(dx);
    const has = (i) => edgeSet.has([x + tx * i, z + tz * i, dx, dz].join());
    if (has(-1)) continue;
    let length = 1;
    while (has(length)) length++;
    let start = -0.5;
    while (start < length - 0.51) {
      const span = length - 0.5 - start;
      const size = span < 2.17 ? span : min(span - 0.78, rand(0.86, 2.38));
      const t = start + size * 0.5;
      start += size;
      const a = x + tx * t,
        b = z + tz * t,
        u = round(a) + dx,
        v = round(b) + dz;
      if (reef(u, v) || ledge(u, v)) continue;
      const damp = wet(round(a), round(b)) || proximity(u, v, wet) < 1.4;
      const cross = flank(u, v);
      const narrow = open(u + dx, v + dz);
      const w = size * 0.52,
        d = narrow ? 0.449 : rand(0.48, 0.63);
      const cx = a + dx * (0.44 + d),
        cz = b + dz * (0.44 + d);
      const turn = (tz * PI) / 2 + rand(-0.068, 0.068);
      const ceiling = min(
        headroom(cx, cz),
        headroom(cx - tx * w * 0.68, cz - tz * w * 0.68),
        headroom(cx + tx * w * 0.68, cz + tz * w * 0.68),
      );
      const stop =
        dz === 1
          ? rand(0.19, 0.47)
          : cross
            ? rand(0.64, 1.26)
            : dz === -1
              ? rand(1.51, 2.73)
              : rand(0.82, 2.22);
      const h = min(ceiling, stop);
      const value = noise(0.47 * a, 0.61 * b);
      const body = blend(0x332744, 0x675064, value);
      const face = blend(body, damp ? 0x34798f : 0xa96d55, damp ? 0.58 : 0.36);
      const rim = blend(damp ? 0x5689a4 : 0x946b73, mist, 0.19 * value);
      const warm = glow(cx, cz);
      rim.lerp(color(brass), 0.47 * warm);
      at(cx, cz);
      // Offset the footing and the next two shelves. Recesses between
      // the ledges carry strong violet occlusion, the teeth a wet glint.
      const courses = h < 0.66 ? 1 : h < 1.43 ? 2 : 3;
      let y = -0.31;
      for (let k = 0; k < courses; k++) {
        const rise = ((h - y) / (courses - k)) * (k === courses - 1 ? 1 : rand(0.72, 1.15));
        const back = k * 0.059,
          stretch = rand(0.94, 1.09);
        shale(
          cx + dx * back,
          y,
          cz + dz * back,
          w * stretch,
          rise * 1.07,
          d,
          k === 0 ? face : body,
          k === courses - 1 ? rim : blend(face, rim, 0.38),
          turn,
        );
        if (rise > 0.51 && random() < 0.66)
          shale(
            cx + dx * (back - 0.033),
            y + rise * 0.6,
            cz + dz * (back - 0.033),
            w * 0.96,
            rand(0.054, 0.134),
            d * 1.06,
            indigo,
            blend(face, rim, 0.84),
            turn,
            true,
          );
        y += rise;
      }
      if (
        dz === -1 &&
        !nearLadder(cx, cz) &&
        !cross &&
        !narrow &&
        ceiling > h + 0.69 &&
        h > 1.38 &&
        (damp || random() < 0.57)
      )
        canopy(cx, cz - 0.03, h - 0.19, w, d + 0.16, damp);
      if (h > 1 && size > 1 && random() < 0.73)
        shale(
          cx + 0.09 * tx,
          h - 0.17,
          cz + 0.09 * tz,
          w * 0.69,
          min(0.58, ceiling - h + 0.26),
          d * 0.73,
          indigo,
          blend(rim, slate, 0.72),
          turn - 0.14,
        );
    }
  }
  // Flowstone beside the little landing between the falls. Broad
  // overlapping lobes neck down into a scalloped lip at the waterline.
  for (const [x, z, w, h, lean] of [
    [17.24, 11.28, 0.42, 0.53, -0.08],
    [17.53, 11.33, 0.26, 0.38, -0.02],
    [19.96, 11.32, 0.32, 1.36, 0.09],
    [20.38, 11.34, 0.46, 1.77, -0.14],
    [20.78, 11.33, 0.32, 1.07, -0.12],
  ]) {
    at(x, z);
    for (const [f, r, c] of [
      [-0.32, 1.12, indigo],
      [0.11, 1.18, 0x237790],
      [0.21, 1.06, sky],
      [0.26, 0.91, 0x398599],
      [0.57, 0.93, 0x386784],
      [0.71, 1.06, 0x699abb],
      [0.76, 0.98, 0x94cbcb],
      [0.8, 0.94, slate],
      [0.95, 0.81, slate],
      [1, 0.48, indigo],
    ]) {
      const row = count();
      for (let j = 0; j <= 12; j++) {
        const a = (PI * j) / 12,
          k = sin(5 * a + x * 3);
        const d = (0.252 + 0.16 * w) * r * (1 + 0.16 * k);
        point(
          x + w * r * cos(a) + lean * f,
          h * (f + 0.048 * k + 0.044 * cos(a)),
          z + d * sin(a) - 0.27 * f ** 6,
          c,
          0.83 + 0.27 * k + 0.12 * cos(a),
        );
      }
      if (f > 0) for (let i = row; i < row + 12; i++) quad(i - 13, i, i + 1, i - 12);
    }
  }

  // Each pair of drowned monoliths occupies a 2x2 group of blocked reef
  // cells. The single navigable column just west of them leads to ladder 3.
  for (const [x, z] of [
    [22.5, 12.5],
    [23.5, 14.5],
  ]) {
    at(x, z);
    shale(x, -0.21, z, 0.982, 0.52, 0.95, 0x134162, 0x387f90, 0.055);
    shale(x - 0.03, 0.21, z, 0.9, 0.36, 0.79, indigo, 0x427084, -0.092);
    shale(x + 0.04, 0.46, z, 0.71, 0.4, 0.63, indigo, 0x6491a1, 0.057);
    shale(x + 0.16, 0.73, z - 0.19, 0.47, z < 14 ? 1.03 : 0.52, 0.39, plum, 0x63789b, -0.17);
    for (let i = 0; i < 9; i++) {
      const a = (i * tau) / 9,
        r = rand(0.13, 0.31);
      shale(
        x + 0.91 * cos(a),
        -0.14,
        z + 0.89 * sin(a),
        r,
        rand(0.19, 0.36),
        r * 0.7,
        0x20546e,
        0x59aab1,
        a,
        true,
      );
    }
  }

  // Surface reflections break up in arcs around drips. In the deep water,
  // interlocking crescents form a second, quieter layer below the glints.
  const nearJet = (x, z) => falls.some(([u, v, b]) => abs(x - u) < 1.62 && z > v - 0.45 && z < b + 0.61);
  for (const [x, z] of water) {
    at(x, z);
    if (nearJet(x, z)) continue;
    const edge = proximity(x, z, (i, j) => !wet(i, j));
    const count = edge > 0.8 ? 3 : 2;
    for (let i = 0; i < count; i++) {
      const u = x + rand(-0.34, 0.34),
        v = z + rand(-0.33, 0.33);
      const r = rand(0.12, 0.37);
      const c = blend(pool, 0x39bfef, 0.16 + 0.38 * noise(2 * u, 4 * v));
      arc(u, -0.033, v, r, r * rand(0.31, 0.58), random() * tau, rand(1.01, 3.01), rand(0.008, 0.023), c, 6);
    }
    if (random() < 0.29) {
      const u = x + rand(-0.21, 0.21),
        v = z + rand(-0.21, 0.21);
      for (let j = 0; j < 3; j++) {
        const a = u + rand(-0.17, 0.17),
          b = v + 0.081 * j,
          w = rand(0.06, 0.22);
        stroke(
          [
            [a - w, -0.025, b, 0],
            [a, -0.019, b - 0.024, rand(0.011, 0.036)],
            [a + w, -0.026, b, 0],
          ],
          j === 1 ? sky : 0x41b4df,
        );
      }
    }
    if (random() < 0.08) {
      arc(x, -0.021, z, 0.37, 0.22, 0.15, 4.7, 0.014, 0x6cdeef);
      arc(x, -0.023, z, 0.22, 0.126, 3, 5.2, 0.019, sky);
      chip(x, -0.023, z, 0.046, 0.074, 0.04, frost);
    }
  }
  for (const [x, z, dx, dz] of banks) {
    at(x, z);
    const a = x + 0.42 * dx,
      b = z + 0.42 * dz;
    for (let j = 0; j < 4; j++) {
      const t = rand(-0.43, 0.43),
        w = rand(0.068, 0.18);
      chip(
        a + dz * t,
        -0.069,
        b + dx * t,
        w,
        rand(0.056, 0.108),
        w * 0.57,
        pick([0x368396, 0x75b9ae, 0x9fae99]),
        (dx * PI) / 2,
      );
    }
    const line = [];
    for (let i = -3; i <= 3; i++) {
      const t = i * 0.158,
        d = 0.31 + 0.042 * sin(6 * a + 3 * b + i);
      line.push([x + dx * d + dz * t, -0.021, z + dz * d + dx * t, 0.016 * (1 - abs(i) / 3)]);
    }
    stroke(line, 0x70ddde);
  }

  // Waterfall.c reads these exact two spans. Waterfall.h bends *all* the
  // regional vertices, so keep the channel on the rider's plane and use
  // short chords over the sill, the accelerating sheet and the boil.
  for (const [mid, top, end] of falls) {
    at(mid, top + 2);
    for (let i = -14; i <= 14; i++) {
      const x = mid + i * 0.1 + rand(-0.028, 0.028);
      const drift = rand(-0.063, 0.063),
        t = rand(0, tau);
      const begin = rand(-0.66, 0.6),
        finish = rand(2.94, 4.13);
      const r = rand(0.013, 0.052),
        y = rand(-0.014, 0.006);
      const line = [];
      for (let j = 0; j <= 20; j++) {
        const f = j / 20,
          z = mix(begin, finish, f),
          w = sin(PI * f);
        const a = x + drift * f + 0.029 * sin(z * 2.9 + t);
        const thread = blend(i % 3 ? 0x5bddec : 0x208bd8, frost, 0.22 + 0.23 * cos(z * 3 + t) + 0.45 * f);
        line.push([a, y + 0.012 * sin(5 * z + t), z + top, r * w * (1 + 0.54 * sin(7 * z + t)), thread]);
      }
      stroke(line);
    }
    for (let i = 0; i < 20; i++) {
      const u = mid + rand(-1.36, 1.36),
        v = top + rand(0.12, 3.62);
      const w = rand(0.07, 0.32);
      stroke(
        [
          [u, 0.011, v - w, 0],
          [u + 0.02, 0.022, v, 0.018],
          [u - 0.01, 0.018, v + w, 0],
        ],
        frost,
        1.24,
      );
    }
    for (let j = 0; j < 4; j++) {
      const line = [];
      for (let i = -18; i <= 18; i++) {
        const a = i / 18,
          curl = 0.051 * sin(i * 0.81 + j) + 0.031 * sin(i * 1.6 - j);
        line.push([
          mid + 1.48 * a,
          0.013 + j * 0.011,
          top + 0.14 + j * 0.094 + 0.106 * (1 - a * a) + curl,
          0.028 * abs(cos(i * 0.97 + j)),
        ]);
      }
      stroke(line, j % 2 ? sky : frost, 1.25);
    }
    for (const s of both) {
      for (let j = 0; j < 7; j++) {
        const x = mid + s * rand(1.6, 1.84),
          z = top + 0.43 + 0.51 * j;
        const h = rand(0.22, 0.47);
        shale(x, -0.12, z, 0.25, h, 0.45, 0x215176, 0x55a7b2, 0.09);
        shale(x + s * 0.07, h - 0.17, z - 0.05, 0.21, h * 0.39, 0.34, 0x27577b, 0x85ccc9, -0.12, true);
      }
      // A narrow plume at either shoulder leaves all three lines through
      // the central fan open, even as the climbing camera turns sideways.
      for (let i = 0; i < 14; i++) {
        const u = mid + s * rand(1.23, 1.54),
          z = end + rand(-0.47, 0.18);
        const r = rand(0.053, 0.14);
        shale(u, -0.084, z, r, rand(0.14, 0.34), r * 1.37, 0x3cb2e7, frost, 0, true);
      }
      for (let i = 0; i < 10; i++) {
        const y = rand(0.13, 0.51);
        chip(mid + s * rand(1.23, 1.55), y, end + rand(-0.41, 0.27), 0.03, 0.073, 0.04, frost);
      }
    }
    for (let i = 0; i < 36; i++) {
      const x = mid + rand(-1.46, 1.46),
        z = end + rand(-0.31, 0.28);
      const r = rand(0.06, 0.21);
      arc(
        x,
        0.014 + 0.012 * random(),
        z,
        r * 1.3,
        r,
        random() * tau,
        rand(2, 5.5),
        rand(0.022, 0.054),
        frost,
        7,
      );
      chip(x, 0.028, z, 0.034, rand(0.019, 0.062), 0.067, sky);
    }
    for (let j = 0; j < 4; j++)
      arc(
        mid,
        -0.024 + j * 0.008,
        end - 0.19,
        1.39 + 0.24 * j,
        0.61 + j * 0.23,
        0.27,
        2.62,
        0.019,
        blend(frost, turquoise, 0.23 * j),
        22,
      );
  }

  // Split cedar, beaten metal and laid rope. Section radii may change at
  // every joint, so the collars cast their own thin band of shadow.
  function spindle(x, z, profile, n = 10) {
    let prev;
    for (const [y, r, c, k = 1] of profile) {
      const row = count();
      for (let i = 0; i < n; i++) {
        const t = (tau * i) / n;
        point(x + r * cos(t), y, z + r * sin(t), c, k * (0.89 + 0.18 * cos(t - 0.39)));
      }
      if (prev !== undefined) belt(prev, row, n);
      prev = row;
    }
    const [y, , c, k = 1] = profile[profile.length - 1];
    cap(prev, n, point(x, y + 0.003, z, c, k));
  }
  function beam(a, b, r, c, n = 7) {
    const axis = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
    const d = abs(axis.y) > 0.9 ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 1, 0);
    const m = d.cross(axis).normalize(),
      u = axis.clone().cross(m);
    const row = count();
    for (const p of [a, b])
      for (let i = 0; i < n; i++) {
        const t = (tau * i) / n,
          j = cos(t) * r,
          k = sin(t) * r;
        point(
          p[0] + u.x * j + m.x * k,
          p[1] + u.y * j + m.y * k,
          p[2] + u.z * j + m.z * k,
          c,
          0.86 + 0.16 * cos(t),
        );
      }
    belt(row, row + n, n);
    cap(row, n, point(...a, c), true);
    cap(row + n, n, point(...b, c));
  }
  function lantern(x, y, z, r = 1) {
    const glow = tint(0xffc34b, 1.92),
      wick = tint(0xfff89a, 2.38);
    const rows = [
      [0, 0.12, iron],
      [0.051, 0.18, bark],
      [0.083, 0.17, brass],
      [0.11, 0.135, 0xff6b22],
      [0.18, 0.151, glow],
      [0.362, 0.144, wick],
      [0.408, 0.125, glow],
      [0.415, 0.173, brass],
      [0.448, 0.191, iron],
      [0.56, 0.079, 0x90473a],
      [0.58, 0.052, gold],
      [0.62, 0.033, brass],
    ];
    spindle(
      x,
      z,
      rows.map(([h, w, c]) => [y + h * r, w * r, c]),
      10,
    );
    for (let i = 0; i < 4; i++) {
      const t = (tau * i) / 4 + 0.63,
        u = x + 0.149 * r * cos(t),
        v = z + 0.149 * r * sin(t);
      beam([u, y + 0.078 * r, v], [u, y + 0.427 * r, v], 0.014 * r, 0x823d27, 5);
    }
  }
  function ladder(x, z) {
    at(x, z);
    const left = x === 43 ? 1 : -1;
    const tall = tile(x, z) === 0x217 ? 2.52 : 2.29;
    // Deep slot in the wall behind the ladder, with a chipped stone sill.
    // All rails are behind the warp centre and the step off to either side.
    shale(x, -0.15, z - 0.72, 0.56, tall, 0.248, ink, 0x30243d);
    shale(x, tall - 0.32, z - 0.84, 0.84, 0.42, 0.46, 0x322033, 0x66536a);
    for (const s of both) {
      for (let j = 0; j < 4; j++) {
        const h = 0.5 * j;
        shale(
          x + 0.565 * s,
          h - 0.12,
          z - 0.605,
          0.16,
          0.63,
          0.245,
          0x512c37,
          j % 2 ? 0xa15639 : 0xc28049,
          rand(-0.08, 0.08),
        );
      }
      const u = x + s * 0.347;
      beam([u, -0.054, z - 0.298], [u, tall, z - 0.431], 0.072, oak, 9);
      beam([u + 0.023, 0.04, z - 0.235], [u + 0.023, tall - 0.11, z - 0.357], 0.014, 0xf19c4a);
      for (const h of [0.12, 0.51, tall - 0.44, tall - 0.12]) {
        const v = z - 0.295 - (0.132 * h) / tall;
        spindle(
          u,
          v,
          [
            [h - 0.056, 0.079, bark],
            [h - 0.034, 0.086, brass],
            [h + 0.043, 0.082, gold],
            [h + 0.064, 0.074, bark],
          ],
          8,
        );
      }
    }
    for (let i = 0; i < 8; i++) {
      const f = (i + 0.83) / 8.55,
        h = f * tall,
        v = z - 0.264 - f * 0.128;
      beam([x - 0.381, h, v], [x + 0.381, h, v], 0.055, 0xe49647, 8);
      for (const s of both)
        beam([x + s * 0.343, h, v + 0.018], [x + s * 0.343, h, v + 0.072], 0.022, iron, 6);
    }
    const u = x + 0.73 * left;
    shale(u, -0.061, z - 0.41, 0.222, 0.73, 0.21, bark, 0xa96949);
    lantern(u, 0.615, z - 0.332);
    // Radiating chips in the worn approach, flush with the exit tile.
    for (let i = 0; i < 9; i++) {
      const t = ((i + 0.5) * PI) / 9;
      chip(
        x + 0.63 * cos(t),
        -0.029,
        z - 0.176 + 0.58 * sin(t),
        0.13,
        0.063,
        0.076,
        pick([0xb56d49, 0xf1bf72, 0xd8874e]),
        t + PI / 2,
      );
    }
  }
  for (const { x, z } of warps) ladder(x, z);

  // Both 0x2bc/0x2c4 crossings carry two paths on the cartridge. The field
  // has one contact plane, so bring the central planks down to the path.
  // Split the parapets around the full three-tile north/south aperture.
  function plank(x, z, w, d, y, c) {
    const row = count();
    const corners = [
      [1, -0.93],
      [0.97, 0.93],
      [0.77, 1],
      [-0.66, 0.98],
      [-1, 0.94],
      [-0.97, -0.89],
      [-0.73, -1],
      [0.75, -0.99],
    ];
    for (const [a, b] of corners) point(x + w * a, -0.078, z + b * d, bark, 0.52);
    for (const [a, b] of corners) point(x + w * a, y - 0.026, z + b * d, oak, 0.81);
    for (const [a, b] of corners) point(x + w * a * 0.88, y, z + b * d * 0.989, c, 0.83 - 0.11 * abs(b));
    belt(row, row + 8, 8);
    belt(row + 8, row + 16, 8);
    cap(row + 16, 8, point(x, y + 0.009, z, c, 1.14));
  }
  for (const [l, r, north, under] of spans) {
    const z = north + 1;
    const pieces = ceil((r - l) * 3.42),
      size = (r - l) / pieces;
    for (let i = 0; i < pieces; i++) {
      const x = l + (i + 0.5) * size,
        y = rand(0.008, 0.021);
      const cross = 1 - smooth(abs(x - under), 1.22, 1.75);
      at(x, z, 6);
      const plankColor = blend(pick([0xb4633b, 0xc77537, 0xd48743, 0xe7a960]), 0x875047, cross * 0.62);
      plank(x, z, size * 0.49, rand(0.904, 0.976), y, plankColor);
      for (let j = 0; j < 2; j++) {
        const a = x + rand(-0.087, 0.085),
          b = z + rand(-0.23, 0.24);
        stroke(
          [
            [a, y + 0.01, b - 0.54, 0],
            [a + 0.021, y + 0.019, b, 0.009],
            [a - 0.025, y + 0.013, b + 0.52, 0],
          ],
          tint(plankColor, j ? 0.73 : 1.36),
        );
      }
      for (const s of both) chip(x, y - 0.004, z + s * 0.709, 0.026, 0.031, 0.032, iron);
    }
    for (const s of both) {
      const v = z + s * 0.925;
      for (const [a, b] of [
        [l + 0.12, under - 1.61],
        [under + 1.61, r - 0.12],
      ]) {
        const n = ceil((b - a) / 1.63);
        for (let j = 0; j <= n; j++) {
          const x = mix(a, b, j / n);
          at(x, v);
          spindle(
            x,
            v,
            [
              [-0.37, 0.126, iron],
              [0.04, 0.115, bark],
              [0.084, 0.139, iron],
              [0.12, 0.119, brass],
              [0.15, 0.099, oak],
              [0.392, 0.102, 0xb04d25],
              [0.413, 0.118, brass],
              [0.49, 0.118, 0xe6bd7c],
              [0.507, 0.114, bark],
              [0.616, 0.116, iron],
              [0.649, 0.092, brass],
              [0.667, 0.059, gold],
            ],
            8,
          );
          if (s < 0 && (abs(x - l - 0.12) < 0.01 || abs(x - r + 0.12) < 0.01)) lantern(x, 0.6, v, 0.74);
          if (j === n) break;
          const length = (b - a) / n;
          beam([x, -0.035, v], [x + length, -0.035, v], 0.086, bark);
          // A short bound eye at the shore end of the cable. Follow
          // the first rope chord, keeping the loose span light and open.
          if (j === 0 || j === n - 1) {
            const sign = j === 0 ? 1 : -1,
              end = sign > 0 ? x : x + length;
            const eye = (t) => [end + (sign * t * length) / 6, 0.481 - 0.095 * t, v];
            beam(eye(0.42), eye(0.98), 0.049, 0x17555a, 8);
            beam(eye(0.86), eye(0.95), 0.055, gold, 8);
          }
          for (let k = 0; k < 6; k++) {
            const rope = (t) => [x + length * t, 0.481 - 0.19 * sin(t * PI), v];
            beam(rope(k / 6), rope((k + 1) / 6), 0.032, 0xf4ba6c, 6);
          }
        }
      }
      // A pair of flush stone abutments lead the eye through the shadow.
      for (let i = -1; i <= 1; i++) {
        at(under + i, v, 6);
        shale(under + i, -0.06, v + 0.15 * s, 0.492, 0.088, 0.164, plum, 0x957b75, 0, true);
      }
    }
  }

  // Two flights of cleft slate and a south-only jump on the eastern shelf.
  // The dark riser is on the south edge of each pale, worn nosing.
  for (const [x, z] of stairs) {
    at(x, z, 6);
    for (let i = 0; i < 10; i++) {
      const v = z - 0.346 + 0.3 * i;
      shale(x, -0.076, v, 0.507, 0.101, 0.165, indigo, i % 3 === 1 ? 0xbb9180 : 0xa49088, 0.012, true);
      stroke(
        [
          [x - 0.39, 0.029, v + 0.084, 0],
          [x - 0.08, 0.037, v + 0.096, 0.019],
          [x + 0.32, 0.026, v + 0.072, 0],
        ],
        0xf4c985,
      );
    }
    at(x, z);
    for (const s of both)
      for (let i = 0; i < 5; i++)
        shale(x + 0.528 * s, -0.074, z - 0.19 + 0.6 * i, 0.113, 0.19, 0.316, slate, 0x8d7483, 0.04);
    shale(x - 0.74, 0.029, z - 0.13, 0.19, 0.62, 0.23, plum, brass);
    lantern(x - 0.74, 0.557, z - 0.13, 0.86);
  }
  for (let i = 0; i < 9; i++) {
    const x = 39.79 + i * 0.55;
    at(x, 20);
    shale(x, -0.17, 19.93, 0.346, 0.36, 0.48, 0x602f3d, 0xcc8555, 0.034);
    shale(x, -0.046, 19.68, 0.337, 0.27, 0.23, 0x8e4c39, 0xe3ae6c, -0.02, true);
    chip(x, -0.093, 20.34, 0.24, 0.13, 0.092, 0x805b65);
  }

  // Gem pockets on the fault lines. Split vertices on the long facets for
  // alternating dark and bright internal reflections, with a pale cut tip.
  function crystal(x, y, z, r, h, a, lean, warm) {
    const colors = warm
      ? [0x963646, 0xe45828, 0xff9144, 0xffcf59, 0xfffaad]
      : [0x203079, 0x1b6fbb, 0x18c8ce, 0x65ffe9, 0xdafff4];
    const dx = cos(a) * lean,
      dz = sin(a) * lean;
    const tip = point(x + dx, y + h, z + dz, colors[4], 1.83);
    const start = a + 0.39;
    for (let i = 0; i < 5; i++) {
      const c = colors[[2, 1, 3, 2, 1][i]];
      const row = count();
      for (let j = i; j <= i + 1; j++) {
        const t = start + (j * tau) / 5,
          f = 0.72 + 0.082 * cos(2 * t);
        point(x + r * 0.74 * cos(t), y, z + r * 0.74 * sin(t), colors[0]);
        point(x + dx * f + r * cos(t), y + h * f, z + dz * f + r * sin(t), c, j === i ? 1.32 : 0.87);
      }
      quad(row, row + 1, row + 3, row + 2);
      batch.indices.push(row + 1, tip, row + 3);
    }
  }
  function pocket(x, y, z, size, warm) {
    at(x, z);
    shale(x, y - 0.091, z, 0.32 * size, 0.19, 0.24 * size, slate, warm ? 0xda7941 : 0x2b8da0, 0, true);
    const n = 5 + floor(size);
    for (let i = 0; i < n; i++) {
      const a = i * 2.4,
        f = i / n;
      const h = size * (1.08 - 0.89 * f) * rand(0.73, 1.1);
      crystal(
        x + 0.19 * f * size * cos(a),
        y,
        z + 0.15 * f * size * sin(a),
        0.14 * size * (1 - 0.57 * f),
        h,
        a,
        size * rand(0.08, 0.3),
        warm,
      );
    }
  }
  pocket(22.38, 0.76, 12.83, 1.05, false);
  pocket(23.22, 0.64, 14.74, 0.77, true);
  // Blue-green, folded fronds and ochre waxcaps among the seep stones.
  function rosette(x, y, z, r) {
    for (let j = 0; j < 9; j++) {
      const a = j * 2.4,
        f = rand(0.7, 1.16),
        l = r * f * (0.8 - 0.046 * j);
      const dx = cos(a),
        dz = sin(a),
        w = r * 0.148,
        h = r * (0.38 + 0.071 * j);
      const dye = pick([0x31836e, 0x338e5d, 0x319783, 0x65b74e]);
      const base = point(x, y, z, 0x133751);
      const u = x + dx * l * 0.49,
        v = z + dz * l * 0.49;
      const mid = point(u, y + 0.82 * h, v, dye, 1.12);
      const left = point(u - w * dz, y + h * 0.59, v + w * dx, dye, 0.64);
      const right = point(u + w * dz, y + h * 0.59, v - w * dx, dye, 0.81);
      const end = point(x + dx * l, y + h, z + dz * l, j % 3 ? 0x86cc64 : 0xc4da53);
      batch.indices.push(base, left, mid, mid, left, end, base, mid, right, mid, end, right);
    }
  }
  function caps(x, y, z, s) {
    for (let i = 0; i < 3; i++) {
      const u = x + s * 0.117 * i,
        v = z + s * 0.14 * sin(i * 7);
      const h = s * [0.29, 0.186, 0.146][i],
        r = h * 0.41;
      spindle(
        u,
        v,
        [
          [y, 0.29 * r, bark],
          [y + h * 0.73, 0.18 * r, 0xffdea1],
          [y + h * 0.76, r, 0xffc757],
          [y + h * 0.86, 0.91 * r, 0xf07526],
          [y + h, 0.48 * r, 0xffbb40],
        ],
        7,
      );
    }
  }
  for (const [x, z, dx, dz, lake] of edges) {
    const u = x + dx,
      v = z + dz;
    if (ledge(u, v) || reef(u, v) || nearLadder(u, v) || deck(tile(x, z)) || step(tile(x, z))) continue;
    if (warps.some((w) => hypot(w.x - x, w.z - z) < 1.1)) continue;
    at(x, z);
    const a = x + dx * 0.475,
      b = z + dz * 0.475,
      damp = lake || proximity(x, z, wet) < 1;
    const f = noise(0.67 * a, 0.7 * b);
    const low = dz === 1 || open(u + dx, v + dz);
    const chasm = flank(u, v);
    if (random() > 0.14) {
      const n = 1 + floor(f * 4);
      for (let j = 0; j < n; j++) {
        const t = rand(-0.47, 0.47),
          p = rand(-0.033, 0.087),
          r = rand(0.073, 0.243);
        const X = a + t * dz + dx * p,
          Z = b + t * dx + dz * p;
        const moss = damp && random() < 0.41;
        shale(
          X,
          lake ? -0.115 : -0.055,
          Z,
          r,
          rand(0.72, 1.53) * r + 0.052,
          r * 0.68,
          damp ? 0x253253 : plum,
          moss ? 0x429674 : pick([slate, 0x806378, 0x777a8f, 0x826070]),
          (dx * PI) / 2 + rand(-0.32, 0.32),
          true,
        );
      }
    }
    if (chasm) continue;
    const X = a + dx * 0.048,
      Z = b + dz * 0.048;
    if (!low && random() < 0.135 && f > 0.22)
      pocket(X, lake ? -0.02 : 0.045, Z, rand(0.41, 0.94), !damp && random() < 0.66);
    else if (random() < (damp ? 0.39 : 0.18) && f > 0.26)
      rosette(X, lake ? -0.037 : 0.035, Z, rand(0.28, low ? 0.45 : 0.68));
    else if (!lake && random() < 0.143)
      caps(a - 0.1 * dx - 0.107, 0.026, b - 0.094 * dz - 0.03, rand(0.65, 1.11));
    if (lake && f > 0.4) {
      const r = rand(0.26, 0.5);
      arc(a, -0.021, b, r, r * 0.61, Math.atan2(-dz, -dx) - 1.26, 2.56, 0.013, 0x77f8ef);
    }
  }

  // Worn flats, tiny chipped facets and embedded gravel. Leave the main
  // footprints and the live Full Heal clear of larger pieces.
  for (const [x, z] of dry) {
    const id = tile(x, z);
    if (deck(id) || step(id) || id === 0x216 || id === 0x217) continue;
    at(x, z, 6);
    const s = tread(x, z),
      wash = noise(x * 0.62, z * 0.83);
    const chips = [0xf4c780, 0xe5a26e, 0xc78357, 0x995749];
    const bed = [0x725370, 0x664861, 0x9c7573, 0x64465d];
    if (random() < 0.44 && s < 0.65) {
      const t = rand(0.12, 0.32);
      shale(x, -0.031, z, t, 0.047, t * 0.56, plum, pick(bed), rand(-0.69, 0.69), true);
    }
    for (let j = 0; j < 2 + wash * 7; j++) {
      const a = x + rand(-0.464, 0.464),
        b = z + rand(-0.464, 0.464),
        r = rand(0.026, 0.106) * (1 - 0.33 * s);
      const hue = blend(pick(bed), pick(chips), s);
      chip(a, -0.019, b, r, 0.021 + 0.19 * r, r * rand(0.43, 0.84), hue, rand(-0.64, 0.44));
    }
    if (wash > 0.58 && random() > 0.45) {
      const u = x + rand(-0.22, 0.22),
        v = z + rand(-0.18, 0.18);
      stroke(
        [
          [u - 0.22, 0.002, v - 0.067, 0],
          [u - 0.094, 0.004, v, 0.012],
          [u + 0.063, 0.004, v - 0.026, 0.008],
          [u + 0.18, 0.003, v + 0.04, 0],
        ],
        s > 0.5 ? 0xab6846 : plum,
      );
    }
  }

  const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  for (const { xyz, rgb, indices, material: kind } of batches.values()) {
    if (!indices.length) continue;
    const geometry = new T.BufferGeometry();
    geometry.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
    geometry.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    const mesh = new T.Mesh(geometry, material);
    mesh.name = kind === 6 ? "Victory Road • trail and trestles" : "Victory Road • sapphire vault";
    mesh.userData.fieldMaterial = kind;
    mesh.castShadow = kind === 0;
    mesh.receiveShadow = true;
    root.add(mesh);
  }
}
