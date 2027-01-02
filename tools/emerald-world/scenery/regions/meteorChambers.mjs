// Inner chambers. Adapted from the 24.0 caldera mesh and mineral palette.
// Keep the main falls independent of changes to these four rooms.
export default function meteorFalls({ T, root, map, random }) {
  const { PI, floor, round, sin, cos, sqrt, abs, min, max, hypot, exp } = Math;
  const { width, height, tile, solid, warps } = map;
  const tau = PI * 2,
    smooth = T.MathUtils.smoothstep;
  const sat = (t) => max(0, min(1, t));
  const range = (a, b) => a + (b - a) * random();
  const angle = () => tau * random();
  const pick = (a) => a[floor(random() * a.length)];
  const sq = (x) => x * x;
  const bell = (t) => exp(-t * t);
  const hash = (x, z) => {
    const a = sin(71.13 * x + 177.79 * z + 3.7) * 43758.5453;
    return a - floor(a);
  };
  const pigments = new Map();
  function paint(c) {
    if (c.isColor) return c;
    if (!pigments.has(c)) pigments.set(c, new T.Color(c));
    return pigments.get(c);
  }
  const mix = (a, b, k) => paint(a).clone().lerp(paint(b), sat(k));
  const add = (a, b, k) => a.add(paint(b).clone().multiplyScalar(k));
  const ink = 0x191830,
    plum = 0x452944,
    wine = 0x78414a,
    red = 0xad5734;
  const amber = 0xe68a37,
    honey = 0xffbc51,
    butter = 0xffe59a,
    gold = 0xffd366;
  const trench = 0x183164,
    ice = 0xc1ffff;
  const milk = 0xfff8d7;

  // The compiler culls in five-tile blocks. Keep continuous faces indexed
  // within each block and give the walking surface the contact-shadow pass.
  const patches = new Map();
  let p;
  function at(x, z, kind = 0) {
    const key = [floor((x + 0.5) / 5), floor((z + 0.5) / 5), kind].join();
    if (!patches.has(key)) patches.set(key, { xyz: [], rgb: [], idx: [], shared: new Map(), kind });
    p = patches.get(key);
  }
  const count = () => p.xyz.length / 3;
  function point(x, y, z, tint, k = 1) {
    const c = paint(tint);
    p.rgb.push(k * c.r, k * c.g, k * c.b);
    return p.xyz.push(x, y, z) / 3 - 1;
  }
  function quad(a, b, c, d) {
    p.idx.push(a, b, c, a, c, d);
  }
  function belt(a, b, n) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      quad(a + i, b + i, b + j, a + j);
    }
  }
  function cap(a, n, tip) {
    for (let i = 0; i < n; i++) p.idx.push(a + i, tip, a + ((i + 1) % n));
  }
  // Inclined, weathered extrusions. A sharp shoulder catches the key,
  // while the foot picks up violet from the seams between neighbouring slabs.
  function rock(x, y, z, w, h, d, base, top = base, turn = 0, n = 8, ore = false) {
    const phase = angle(),
      lean = range(-0.16, 0.16),
      tilt = range(-0.12, 0.12);
    const c = cos(turn),
      s = sin(turn);
    const levels =
      h < 0.12
        ? [
            [1, -0.17, 0.5],
            [0.73, 0.74, 1],
          ]
        : [
            [0.91, -0.25, 0.37],
            [1, 0.29, 0.67],
            [0.84, 0.78, 0.87],
            [0.59, 0.94, 1],
          ];
    // A tilted mineral lens in the two large stones breaking the pool.
    // Cut the lip inside the old shoulder and taper the vein round the back.
    if (ore) levels.splice(2, 0, [0.91, 0.49, 0.64], [0.94, 0.54, 1], [0.92, 0.59, 0.78]);
    let last;
    for (const [radius, t, k] of levels) {
      const row = count();
      for (let i = 0; i < n; i++) {
        const a = (tau * i) / n;
        const f = 0.095 * sin(3 * a + phase) + 0.062 * sin(5 * a - phase);
        const r = radius + f;
        const u = w * (r * cos(a) + t * lean),
          v = d * r * sin(a);
        const lens = ore && t > 0.3 && t < 0.7;
        const rise = lens ? 0.096 * cos(a + phase) + 0.036 * sin(2 * a) : 0;
        let color = t > 0.65 ? top : base;
        if (lens)
          color = mix(base, t === 0.54 ? honey : wine, smooth(sin(a + turn) + 0.4 * cos(3 * a), -0.24, 0.9));
        point(
          x + c * u - s * v,
          y + h * (t + rise + radius * tilt * cos(a) + 0.35 * f),
          z + c * v + s * u,
          color,
          k + 0.6 * f,
        );
      }
      if (last !== undefined) belt(last, row, n);
      last = row;
    }
    cap(last, n, point(x + lean * w * c, y + h, z + lean * w * s, top, 1.05));
  }
  function ribbon(nodes, tint, k = 1) {
    // Polylines carry a half width at each knot. Keep even the tips
    // wider than a position unit in the packed field mesh (1/768 tile).
    let prev;
    for (let j = 0; j < nodes.length; j++) {
      const [x, y, z, w] = nodes[j],
        a = nodes[max(0, j - 1)],
        b = nodes[min(nodes.length - 1, j + 1)];
      const dx = b[0] - a[0],
        dz = b[2] - a[2],
        s = max(0.0015, w) / hypot(dx, dz);
      const i = point(x - dz * s, y, z + dx * s, tint, k);
      point(x + dz * s, y, z - dx * s, tint, k);
      if (j) quad(prev, i, i + 1, prev + 1);
      prev = i;
    }
  }
  function spark(x, y, z, r, tint, tilt = 0.65) {
    const a = count();
    for (let j = 0; j < 8; j++) {
      const t = (j * PI) / 4,
        l = r * (j % 2 ? 0.22 : j % 4 ? 1.33 : 1);
      point(x + cos(t) * l, y - sin(t) * l * tilt, z + sin(t) * l * (1 - tilt * 0.56), tint, 1.35);
    }
    cap(a, 8, point(x, y + 0.01, z, milk, 2.3));
  }

  const inside = (x, z) => x >= 0 && z >= 0 && x < width && z < height;
  const jump = (t) => t >= 0x25d && t <= 0x25f;

  const room = map.number;
  const exits = warps.filter((w) => tile(w.x, w.z) === 0x207);
  const exitPath = (x, z) => exits.some((w) => x === w.x && z > w.z && z <= w.z + 2);
  const reef = (x, z) => inside(x, z) && tile(x, z) < 0x200 && solid(x, z);
  const wet = (x, z) => inside(x, z) && (map.water(x, z) || reef(x, z));
  // Isolated blocks in Steven's chamber are weathered free-standing stacks.
  const stacks =
    room === 107
      ? [
          [12, 10],
          [14, 9],
          [16, 8],
        ]
      : [];
  const stack = (x, z) => stacks.some(([a, b]) => a === x && b === z);
  const open = (x, z) =>
    stack(x, z) || exitPath(x, z) || (inside(x, z) && (!solid(x, z) || jump(tile(x, z)) || reef(x, z)));
  const stairs = [],
    blocks = [];
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      if (tile(x, z) === 0x202) stairs.push([x, z]);
      if (tile(x, z) === 0x20e || tile(x, z) === 0x20f) blocks.push([x, z]);
    }
  // The shoulders of the cave taper down toward the camera. Measure from
  // the entire open side of the rim, including the item and jump approaches.
  function limit(x, z) {
    let high = 5;
    for (let j = floor(z) + 2; j >= z - 5; j--)
      for (let i = round(x) - 2; i <= round(x) + 2; i++) {
        if (!open(i, j)) continue;
        // Let the side slope continue past the last open tile without
        // snapping up at the end of every row. Keep the near crest low.
        const across = max(0, abs(x - i) - 0.43);
        const rise = 0.91 * max(0, z - j - 0.38) + 2.45 * across + 3.45 * max(0, j - z);
        high = min(high, 0.14 + rise);
      }
    return high;
  }
  function distance(x, z, test, r = 2) {
    let d = r * r;
    for (let i = round(x) - r; i <= round(x) + r; i++)
      for (let j = round(z) - r; j <= round(z) + r; j++) {
        if (!test(i, j)) continue;
        d = min(d, sq(max(abs(x - i) - 0.5, 0)) + sq(max(abs(z - j) - 0.5, 0)));
      }
    return sqrt(d);
  }

  const wall = (x, z) => !open(x, z);
  const land = (x, z) => !wet(x, z) || reef(x, z);
  const skylights = {
    1: [
      [13, 2, 2],
      [9, 8, 1.5],
      [6.7, 12, 1.5],
      [15, 10, 1.2],
      [20, 14, 1.6],
      [13, 17, 1.4],
      [8, 20, 1.4],
      [17, 21, 2.2],
      [21, 24, 1.8],
      [13, 28, 1.8],
    ],
    107: [
      [19, 3.2, 1.2],
      [18, 7, 1.4],
      [12, 10, 2.3],
      [17, 15, 1.6],
      [23, 19, 1.3],
      [16, 22, 2.1],
      [4, 18, 1.2],
      [8, 25, 1.6],
      [12, 28, 1.5],
    ],
    2: [
      [17, 4, 1.4],
      [6, 6, 1.6],
      [7, 12, 1.2],
      [17, 16, 1.7],
      [8, 19, 2.5],
      [13, 21, 1.8],
      [4, 24, 1.8],
      [12, 26, 1.4],
      [19, 35, 1.2],
    ],
    3: [
      [5, 3, 1.7],
      [3.5, 4, 0.8],
      [5, 14, 1.1],
    ],
  }[room];
  function light(col, x, y, z) {
    let glow = 0;
    for (const [u, v, r] of skylights) {
      const b = (z - v + 0.33 * y) / r,
        a = (x - u - 0.74 * y) / r + 0.39 * b;
      if (abs(a) > 2 || abs(b) > 2) continue;
      glow += bell(b * 0.82) * bell(a * 1.12);
    }
    for (const w of exits) glow += 0.53 * bell((x - w.x) * 1.12) * bell((z - w.z - 0.45) * 0.78);
    if (glow > 0) add(col, 0xffdeb6, glow * (0.045 + 0.09 * col.r));
    return col;
  }
  const routes = [];
  function route(w, ...nodes) {
    for (let i = 1; i < nodes.length; i++) {
      const [u, v] = nodes[i - 1],
        dx = nodes[i][0] - u,
        dz = nodes[i][1] - v;
      routes.push([u, v, dx, dz, 1 / (dx * dx + dz * dz), w]);
    }
  }

  if (room === 1) {
    route(0.64, [10, 29], [12, 28.4], [16, 28], [18.4, 25], [18, 21], [14, 19], [13, 16]);
    route(
      0.53,
      [21, 23],
      [18, 22],
      [22, 19],
      [20, 15],
      [16, 8],
      [16, 3],
      [13, 2],
      [9, 3],
      [9, 11],
      [7, 13.4],
      [4, 14],
    );
    route(0.52, [7, 20], [9, 18], [10, 16], [13, 16]);
  } else if (room === 107) {
    route(
      0.61,
      [10, 29],
      [11, 27],
      [14, 27],
      [16, 25],
      [15.3, 22],
      [17.6, 19],
      [17.6, 15],
      [16, 13],
      [16, 10],
      [18.9, 7.4],
      [19, 3],
    );
    route(0.47, [16, 10], [13, 11], [11, 9], [12, 7]);
    route(0.48, [11, 27], [9, 25], [6, 25], [6, 18], [4, 18]);
    route(0.46, [15, 22], [18, 23], [22, 20], [23, 16]);
  } else if (room === 2) {
    route(0.71, [3, 23], [6, 21], [8, 19], [7, 14], [7, 11], [8, 9], [6, 8], [5, 6]);
    route(0.61, [5, 6], [3.7, 9], [4, 15], [5, 19], [8, 19], [12, 20], [15, 19], [18, 15]);
    route(0.59, [8, 19], [8, 24], [9, 25], [13, 24], [14, 21]);
    route(0.48, [17, 3], [18, 5], [20, 6]);
    route(0.63, [20, 36], [19, 34]);
  } else {
    route(0.47, [5, 3], [4.6, 4.5]);
    route(0.68, [5, 15], [5.3, 13.5]);
  }
  function groundColor(x, z) {
    let worn = 3;
    for (const [u, v, dx, dz, inv, width] of routes) {
      const t = sat(((x - u) * dx + (z - v) * dz) * inv);
      worn = min(worn, (sq(x - u - dx * t) + sq(z - v - dz * t)) / sq(width));
    }
    const drift =
      sin(0.86 * x + 0.57 * z + 0.6 * cos(0.93 * z)) +
      0.46 * cos(1.63 * x - z) +
      0.19 * sin(3.31 * x + 1.79 * z + sin(z * 2.5)) +
      0.09 * cos(4.37 * z - x * 2.81);
    const edge = distance(x, z, wall),
      shore = distance(x, z, wet);
    const dust = mix(room === 107 ? 0x80585a : 0x88645e, 0xc69572, 0.49 + 0.18 * drift);
    dust.lerp(paint(0xd8af86), 0.41 * (1 - smooth(worn + 0.09 * drift, 0, 1.85)));
    dust.lerp(paint(0x624958), 0.55 * bell(edge * 1.65));
    dust.lerp(paint(0x58717a), 0.48 * bell(shore * 2.5));
    for (const [u, v] of stacks) dust.multiplyScalar(1 - 0.78 * bell(1.76 * hypot(x - u + 0.08, z - v)));
    for (const [u, v] of blocks) {
      if (abs(x - u) + abs(z - v) < 1.3)
        dust.multiplyScalar(1 - 0.65 * bell(1.65 * hypot(x - u + 0.1, z - v)));
    }
    // Cool fill under the east escarpment softens the field shadow.
    let shadow = 0;
    for (let k = 1; k <= 14; k++) {
      const u = x + 0.4 * k,
        v = z + 0.106 * k;
      if (wall(round(u), round(v))) shadow = max(shadow, smooth(min(limit(u, v), 2.8) - 0.247 * k, -0.2, 1));
    }
    dust.multiplyScalar(1 + 0.24 * shadow);
    dust.b *= 1 + 0.16 * shadow;
    // The far end of a descending passage disappears under the vault.
    for (const w of exits)
      if (z > w.z + 0.6 && abs(x - w.x) < 0.72) dust.lerp(paint(ink), smooth(z - w.z, 0.6, 2.15));
    return light(dust.multiplyScalar(0.64 + 0.36 * smooth(edge, 0, 0.55)), x, 0, z);
  }

  function poolColor(x, z) {
    const edge = distance(x, z, land);
    const chop = 0.21 * sin(5 * x + 7 * z + sin(x * 7)) + 0.12 * sin(x * 8 - z * 13) + 0.22 * hash(x, z);
    const color = mix(trench, 0x137eae, 0.47 + chop + 0.22 * cos(x * 2 + z));
    color.lerp(paint(0x27c7be), 0.84 * bell((edge - 0.36) * 1.54));
    color.lerp(paint(0x163856), 0.8 * bell(edge * 7));
    // Broken turquoise shallows follow the bank on the water mesh itself.
    const shoal = 0.5 + 0.29 * sin(x * 1.81 - z * 2.6) + 0.21 * cos(x * 4.7 + z * 2.13);
    color.lerp(paint(0x84fbd8), 0.63 * shoal * bell((edge - 0.24 - 0.19 * shoal) * 6));
    return color;
  }
  // A common set of knots for rock, sand and water. Round only the exposed
  // corners. Both banks of every narrow stair keep their full separation.
  const cuts = 5,
    knots = new Map();
  function knot(i, j) {
    const key = i + j * 1024;
    if (knots.has(key)) return knots.get(key);
    const u = i / cuts - 0.5,
      v = j / cuts - 0.5;
    let x =
      u + 0.093 * sin(v * 1.86 + u * 0.73) + 0.044 * sin(3 * u + v * 2.67) + 0.024 * cos(v * 7.1 - u * 4);
    let z =
      v + 0.087 * cos(u * 1.48 - v * 0.85) + 0.039 * cos(3.41 * u - 3.08 * v) + 0.018 * sin(v * 11 + u * 8);
    if (!(i % cuts || j % cuts)) {
      const a = i / cuts,
        b = j / cuts;
      const nw = +open(a - 1, b - 1),
        ne = +open(a, b - 1),
        sw = +open(a - 1, b),
        se = +open(a, b);
      // Pull projecting corners back into the rock and fill tight recesses.
      const bend = [0, 1, 0, -1, 0][nw + ne + sw + se];
      x += 0.118 * bend * (ne + se - nw - sw);
      z += 0.118 * bend * (sw + se - nw - ne);
    }
    const node = { x, z, key };
    knots.set(key, node);
    return node;
  }
  function ridge(q) {
    if (q.h !== undefined) return q.h;
    const { x, z } = q;
    const swell = 0.59 * sin(0.85 * x + z * 0.72) + 0.41 * cos(x * 1.37 - z * 0.31);
    const inner = distance(x, z, open);
    q.h = min(limit(x, z), 1.49 + 0.58 * swell + inner * 1.53);
    const color = mix(0x795059, 0xb68060, 0.47 + 0.32 * swell);
    color.lerp(paint(0x503956), 0.83 * smooth(q.h, 0.35, 2.57));
    const rim = min(x + 1.5, z + 1.5, width + 0.5 - x, height + 0.5 - z);
    const taper = smooth(rim, 0.23, 2.6 + 0.38 * sin(x * 1.1 + z * 0.89));
    q.night = max(smooth(inner + 0.49 * q.h, 0.49, 1.82), 1 - smooth(rim, 0.33, 0.99));
    color.lerp(vaultColor(x, z), q.night);
    q.color = color.multiplyScalar(0.86 + 0.04 * sin(x + z)).lerp(paint(0x171631), 1 - taper);
    q.h = -0.55 + (q.h + 0.55) * taper;
    return q.h;
  }
  const tide = (x, z) => -0.089 + 0.009 * sin(x * 4 + z * 11) + 0.005 * cos(x * 7 - z * 5);
  function groundVertex(q, type) {
    const key = q.key * 3 + type;
    if (p.shared.has(key)) return p.shared.get(key);
    const { x, z } = q;
    let index;
    if (type === 2) {
      index = point(x, ridge(q), z, q.color);
      if (q.night > 0.08) (p.sky ??= []).push([index, q.night]);
    } else if (type === 1) index = point(x, tide(x, z), z, poolColor(x, z));
    else
      index = point(
        x,
        -0.011 + 0.004 * sin(x * 4 + z * 3) + 0.004 * cos(z * 6 - x * 2),
        z,
        groundColor(x, z),
      );
    p.shared.set(key, index);
    return index;
  }
  function surface(x, z, type) {
    at(x, z, type === 0 ? 1 : 0);
    for (let i = x * cuts; i < (x + 1) * cuts; i++)
      for (let j = z * cuts; j < (z + 1) * cuts; j++) {
        const a = groundVertex(knot(i, j), type),
          b = groundVertex(knot(i, j + 1), type);
        const c = groundVertex(knot(i + 1, j + 1), type),
          d = groundVertex(knot(i + 1, j), type);
        if (hash(i, j) < 0.5) quad(a, b, c, d);
        else quad(b, c, d, a);
      }
  }
  const sides = [
    [0, -1],
    [1, 0],
    [0, 1],
    [-1, 0],
  ];
  const strata = [
    [-0.15, 0, 0x37283e],
    [0.14, 0.05, 0x694654],
    [0.56, 0.066, 0x976257],
    [0.84, 0.037, 0xad795e],
    [1, 0, 0x865863],
  ];
  const banks = [
    [-0.185, 0.02, ink],
    [-0.095, 0.046, 0x298a89],
    [-0.058, 0.024, wine],
    [-0.016, 0, 0x987362],
  ];
  function outcrop(x, z, dx, dz, bank) {
    at(x, z);
    const rows = bank ? banks : strata;
    const first = count();
    for (let i = 0; i <= cuts; i++) {
      const q = knot(
        (x + 0.5 + dx * 0.5) * cuts - (i - cuts * 0.5) * dz,
        (z + 0.5 + dz * 0.5) * cuts + (i - cuts * 0.5) * dx,
      );
      const u = q.x,
        v = q.z,
        h = bank ? 0 : ridge(q);
      // Keep the shoulder continuous across tile seams. Its slope rolls
      // from a shallow ramp into a steeper face along each long exposure.
      const fold = sin(0.97 * u + 0.65 * v + 0.51 * sin(2 * v - u));
      const grain = cos(2.13 * u - v * 1.42);
      const bounce = bank ? 0 : 0.52 * bell(distance(u, v, wet) * 1.55);
      const end = i === 0 ? -1 : i === cuts ? 1 : 0;
      const corner = end && (!open(x - end * dz, z + end * dx) || open(x + dx - end * dz, z + dz + end * dx));
      for (let j = 0; j < rows.length; j++) {
        const [t, r, hue] = rows[j];
        const y = bank || j === 0 ? t : h * (t + 0.105 * sin(t * PI) * fold);
        const d = corner ? 0 : r * (1 + 0.46 * fold + 0.24 * grain);
        const c = paint(hue).clone();
        if (!bank) {
          c.lerp(paint(0x473557), 0.72 * smooth(y, 0.65, 2.1));
          c.lerp(paint(0x397385), bounce * bell(y * 1.8));
          c.lerp(q.color, smooth(t, 0.64, 1));
          light(c, u, y, v);
        }
        const k = point(u - d * dx, y, v - d * dz, c, 0.91 + 0.075 * grain);
        if (i && j) quad(k - 1 - rows.length, k - 1, k, k - rows.length);
      }
    }
    // Bridge the last few millimetres where the bank meets the sand.
    if (bank)
      for (let i = 0; i < cuts; i++) {
        const a = first + (i + 1) * rows.length - 1,
          b = a + rows.length;
        const u = p.xyz[a * 3],
          v = p.xyz[a * 3 + 2],
          s = p.xyz[b * 3],
          t = p.xyz[b * 3 + 2];
        quad(
          a,
          b,
          point(s + 0.04 * dx, 0.001, t + 0.04 * dz, 0x99785f),
          point(u + 0.04 * dx, 0.001, v + 0.04 * dz, 0x99785f),
        );
      }
  }
  for (let z = -1; z <= height; z++)
    for (let x = -1; x <= width; x++) {
      if (!open(x, z)) {
        surface(x, z, 2);
        continue;
      }
      const water = wet(x, z);
      surface(x, z, water ? 1 : 0);
      for (const [dx, dz] of sides) {
        const u = x + dx,
          v = z + dz;
        if (wall(u, v)) {
          outcrop(x, z, dx, dz, false);
        } else if (water && !wet(u, v)) outcrop(x, z, dx, dz, true);
      }
    }

  // The cutaway vault recedes from red basalt into midnight-blue glass.
  function vaultColor(x, z) {
    const band = bell(2.2 * sin(0.55 * x + 0.79 * z + 0.54 * sin(z * 0.86)) + 0.47 * sin(2 * x + z));
    const bloom = 0.24 + 0.18 * sin(0.92 * x - z * 0.54) + 0.16 * sin(x * 0.42 + z * 0.26) + 0.48 * band;
    return mix(0x10102b, 0x413476, bloom).lerp(paint(0x23528c), 0.32 * band);
  }
  // Only the outside of the cutaway needs a backing. These sparse,
  // low relief patches can be culled in groups larger than the scenery.
  const backdrop = (x, z) => at(10 * floor(x / 10) + 5, 10 * floor(z / 10) + 5);
  for (let x = -17; x < width + 17; x++)
    for (let z = -17; z < height + 17; z++) {
      if (x >= 0 && z >= 0 && x < width && z < height) continue;
      backdrop(x, z);
      const dot = (u, v) => {
        const outside = max(-1.5 - u, -1.5 - v, u - width - 0.5, v - height - 0.5);
        return point(u, -0.49, v, mix(0x171631, vaultColor(u, v), smooth(outside, 0, 3)));
      };
      quad(dot(x - 0.5, z - 0.5), dot(x - 0.5, z + 0.5), dot(x + 0.5, z + 0.5), dot(x + 0.5, z - 0.5));
    }
  function starlight(x, y, z, r) {
    const tint = pick([0xb2bdff, 0xf5ddaa, 0x81edff, 0xe5c9ff]);
    if (r > 0.048) spark(x, y, z, r, tint, 0.38);
    else {
      const a = point(x - r, y, z, tint, 1.6);
      point(x, y, z + r, tint, 1.8);
      point(x + r, y, z, tint, 1.2);
      point(x, y, z - r, tint, 2);
      quad(a, a + 1, a + 2, a + 3);
    }
  }
  for (let i = 0; i < 1550; i++) {
    const x = range(-12, width + 12),
      z = range(-13, height + 12);
    if (x >= -1.6 && x <= width + 0.6 && z >= -1.6 && z <= height + 0.6) continue;
    backdrop(x, z);
    starlight(x, -0.47, z, 0.013 + 0.101 * random() ** 6);
  }
  for (const q of knots.values()) {
    if (!(q.night > 0.55) || q.h < 0.47 || hash(q.x, q.z) > 0.046) continue;
    at(q.x, q.z);
    starlight(q.x, q.h + 0.034, q.z, 0.018 + 0.104 * random() ** 5);
  }

  // Reflected bars of skylight on the lake.
  function ripple(x, y, z, w, d, start, sweep, size, c, k = 1) {
    const nodes = [];
    for (let j = 0; j <= 10; j++) {
      const t = j / 10,
        a = start + t * sweep;
      nodes.push([x + w * cos(a), y, z + d * sin(a), size * (0.07 + sin(PI * t))]);
    }
    ribbon(nodes, c, k);
  }

  for (let i = 0; i < width * height * 1.35; i++) {
    const x = range(0.5, width - 1.5),
      z = range(0.5, height - 1.5);
    if (land(round(x), round(z))) continue;
    at(x, z);
    const length = min(distance(x, z, land, 1) * 0.84, range(0.1, 0.54));
    if (length < 0.09) continue;
    const tone = pick([0x339ebb, 0x65eee0, 0x1387aa, 0x67d8ee, 0xfdd892]);
    const bend = range(-0.065, 0.065);
    const size = range(0.009, 0.026);
    ribbon(
      [
        [x - length, -0.069, z + bend, 0.001],
        [x - length * 0.28, -0.066, z, size],
        [x + length * 0.4, -0.065, z + bend * 0.32, size * 0.8],
        [x + length, -0.067, z + 0.03, 0.001],
      ],
      tone,
    );
    if (random() < 0.34) {
      ribbon(
        [
          [x - 0.22 * length, -0.068, z + 0.083, 0.002],
          [x + 0.36 * length, -0.067, z + 0.079, 0.014],
          [x + 0.77 * length, -0.067, z + 0.085, 0.002],
        ],
        ice,
      );
    }
    if (random() < 0.038) spark(x, -0.046, z, range(0.032, 0.084), milk);
  }
  function ledge(left, right, z) {
    // One rounded lip and one shaded face per jump. Tuck both ends
    // beneath the walking surface so adjacent landings stay clear.
    const len = right - left,
      n = 5 * len;
    const levels = [
      [-0.55, -0.029, 0xa57a65],
      [-0.31, 0.043, 0xb3876e],
      [-0.16, 0.114, 0xc39978],
      [-0.098, 0.093, 0x95695d],
      [0.067, 0.01, 0x614659],
      [0.23, -0.031, 0x54374b],
    ];
    at((left + right) / 2, z);
    const pitch = levels.length;
    for (let i = 0; i <= n; i++) {
      const x = left + (len * i) / n;
      const side = min(i, n - i) / 5;
      const end = smooth(side, 0, 0.38);
      const wave = sin(1.34 * x + 0.87 * z) + 0.38 * cos(2.93 * x - z);
      const bow = 0.15 * sin((i * PI) / n) * sin(0.74 * z + x * 0.59) - 0.12 * bell(side * 3.9);
      const plane = sin(3.72 * x - z + 0.6 * wave) + 0.46 * cos(6.28 * x + z);
      const depth = 0.83 + 0.23 * wave + 0.19 * plane;
      const sand = groundColor(x, z + bow - 0.37);
      for (let j = 0; j < pitch; j++) {
        const [d, y, c] = levels[j];
        const v = z + bow + d * (0.89 + 0.11 * depth) + 0.077 * wave + 0.041 * plane;
        const h = -0.031 * (1 - end) + end * y * depth;
        const face = mix(sand, c, smooth(j, 0, 2) * (0.57 + 0.43 * end));
        const b = point(x, h, v, face, 0.96 + 0.066 * wave + 0.048 * plane);
        if (i && j) quad(b - pitch - 1, b - pitch, b, b - 1);
      }
    }
  }
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      if (!jump(tile(x, z))) continue;
      const left = x - 0.5;
      while (x < width && jump(tile(x, z))) x++;
      ledge(left, x - 0.5, z);
    }
  // Soft octagonal tread, with a separate narrow sun-facing arris.
  function tread(x, y, z, w, d, h, c, turn = 0) {
    const a = cos(turn),
      b = sin(turn);
    const outline = [
      [-0.86, -1],
      [0.85, -1],
      [1, -0.63],
      [1, 0.66],
      [0.89, 1],
      [-0.82, 1],
      [-1, 0.57],
      [-1, -0.68],
    ];
    let last;
    for (const [r, t, k] of [
      [1, -1, 0.38],
      [1, -0.28, 0.66],
      [0.93, 0, 1],
    ]) {
      const row = count();
      for (const [u, v] of outline)
        point(
          x + r * (u * w * a - v * d * b),
          y + h * t,
          z + r * (u * w * b + v * d * a),
          c,
          k * (1 - 0.075 * v + 0.047 * u),
        );
      if (last !== undefined) belt(last, row, 8);
      last = row;
    }
    cap(last, 8, point(x, y + 0.002, z, c));
  }
  for (const [x, z] of stairs) {
    at(x, z);
    const continuous = tile(x, z - 1) === 0x202;
    for (let i = 0; i < 4; i++) {
      const v = z - 0.38 + 0.25 * i,
        h = 0.016 + 0.009 * (3 - i);
      tread(x, h, v, 0.462, 0.123, 0.102, pick([0xb67b5c, 0xaf7457, 0xbd865f]), range(-0.028, 0.028));
      ribbon(
        [
          [x - 0.39, h + 0.007, v + 0.081, 0.006],
          [x - 0.12, h + 0.009, v + 0.076, 0.018],
          [x + 0.39, h + 0.007, v + 0.081, 0.008],
        ],
        0xe8bb84,
      );
      for (const s of [-1, 1]) {
        const y = range(0.081, 0.148) + (i === 0 && !continuous ? 0.053 : 0);
        rock(x + s * 0.49, -0.042, v, 0.112, y + 0.064, 0.181, wine, 0xe19a53, 0.07 * s, 6);
      }
    }
  }
  for (const [x, z] of blocks) {
    at(x, z);
    const t = tile(x, z);
    rock(x - 0.01, -0.047, z + 0.045, 0.466, 0.35, 0.414, plum, red, -0.24);
    rock(x - 0.092, 0.043, z - 0.04, 0.404, t === 0x21f ? 0.75 : 0.56, 0.32, wine, 0xce7739, 0.31);
    rock(x + 0.247, 0.044, z + 0.12, 0.264, 0.36, 0.24, 0x663442, 0xea9e52, -0.49);
    rock(x - 0.31, 0.008, z + 0.23, 0.21, 0.22, 0.175, plum, amber, 0.21);
  }

  function rod(a, b, r, c, n = 8, end = r) {
    const dir = new T.Vector3().subVectors(new T.Vector3(...b), new T.Vector3(...a)).normalize();
    const u = (abs(dir.y) > 0.91 ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 1, 0)).cross(dir).normalize();
    const v = u.clone().cross(dir);
    const start = count();
    for (const [node, radius] of [
      [a, r],
      [b, end],
    ]) {
      for (let j = 0; j < n; j++) {
        const t = (tau * j) / n,
          a = radius * cos(t),
          b = radius * sin(t);
        const dy = u.y * a + v.y * b;
        point(
          node[0] + u.x * a + v.x * b,
          node[1] + dy,
          node[2] + u.z * a + v.z * b,
          c,
          0.88 + (0.28 * dy) / radius,
        );
      }
    }
    belt(start, start + n, n);
    cap(start + n, n, point(...b, c));
    const bottom = point(...a, c, 0.72);
    for (let j = 0; j < n; j++) p.idx.push(start + j, start + ((j + 1) % n), bottom);
  }
  function organ(x, z, w, h, y = 0, shade = false) {
    const sides = 9,
      phase = angle(),
      lean = range(-0.22, 0.22);
    const levels = [
      [-0.17, 1.24, plum],
      [0.14, 1.15, 0x805156],
      [0.28, 0.81, 0x9f6558],
      [0.82, 0.72, 0xc38b69],
      [1, 0.47, 0xe5b989],
    ];
    let last;
    for (const [t, r, c] of levels) {
      const row = count();
      for (let i = 0; i < sides; i++) {
        const a = (tau * i) / sides,
          age = hash(i, phase),
          d = w * r * (0.8 + 0.32 * age);
        const u = x + d * cos(a) + lean * t * w,
          v = z + d * sin(a) * 0.84 - 0.28 * w * t;
        const b = y + h * (t + 0.055 * sin(a * 3 + phase) + 0.03 * cos(6 * a - phase));
        const tint = mix(
          c,
          shade ? 0x3b2948 : 0x704352,
          (shade ? 0.42 : 0.14) + 0.31 * sq(sin(3 * a + phase)) + 0.22 * smooth(b, 1.9, 3.32),
        );
        point(u, b, v, tint, 0.76 + 0.31 * age);
      }
      if (last !== undefined) belt(last, row, sides);
      last = row;
    }
    cap(last, sides, point(x + lean * w, y + h, z - 0.24 * w, shade ? wine : 0xd0a581, 0.81));
  }
  function mouth(x, z) {
    at(x, z);
    const v = z - 0.32,
      segments = 16;
    const back = (a, r, t) => [
      x + r * 0.69 * cos(a),
      -0.032 + r * 1.49 * sin(a) ** 0.68,
      v + t + 0.38 * r * sq(cos(a)),
    ];
    const center = point(x, 0.06, v - 0.04, 0x100e22);
    const profiles = [
      [0.48, -0.026, 0x0e0e21],
      [0.93, 0.001, 0x1a1227],
      [1, 0.031, plum],
      [1.06, 0.084, 0xd07232],
      [1.12, 0.112, 0xffd573],
      [1.18, 0.095, amber],
      [1.29, 0.012, wine],
      [1.43, -0.21, red],
    ];
    let last;
    for (const [r, t, c] of profiles) {
      const row = count();
      for (let i = 0; i <= segments; i++) {
        const a = (PI * i) / segments,
          k = hash(i, x);
        const pos = back(a, r * (0.96 + 0.07 * k), t + 0.024 * k);
        const id = point(...pos, c, 0.78 + 0.38 * k);
        if (i) {
          if (last === undefined) p.idx.push(center, id - 1, id);
          else quad(last + i - 1, id - 1, id, last + i);
        }
      }
      last = row;
    }
    for (const side of [-1, 1]) {
      organ(x + side * 0.88, v + 0.76, 0.26, 1.56, 0, true);
      organ(x + side * 0.71, v + 0.81, 0.166, 1.22);
      rock(x + side * 0.76, -0.04, v + 0.89, 0.327, 0.41, 0.22, wine, amber, angle());
    }
    for (let i = 0; i < 3; i++)
      tread(
        x,
        0.018 - i * 0.009,
        v + 0.08 + i * 0.197,
        0.57 - i * 0.037,
        0.109,
        0.064,
        [0x432842, 0x8b5044, 0xc17a43][i],
        0.02 * sin(i),
      );
  }
  // Copper rungs curve over the lip and vanish down a basalt well.
  function shaft(x, z) {
    at(x, z);
    const center = point(x, 0.002, z, 0x090921),
      n = 18;
    let last;
    for (const [r, h, c] of [
      [0.3, 0.004, ink],
      [0.39, 0.021, plum],
      [0.442, 0.097, 0xa75737],
      [0.513, 0.117, honey],
      [0.572, 0.046, red],
      [0.642, -0.02, wine],
    ]) {
      const row = count();
      for (let j = 0; j < n; j++) {
        const a = (tau * j) / n,
          d = r * (1 + 0.03 * sin(3 * a));
        const i = point(x + d * cos(a), h, z + 0.9 * d * sin(a), c, 0.8 + 0.2 * cos(a * 6));
        if (last !== undefined) {
          const m = (j + 1) % n;
          quad(i, last + j, last + m, row + m);
        }
      }
      if (last === undefined) cap(row, n, center);
      last = row;
    }
    for (const side of [-1, 1]) {
      const u = x + 0.21 * side;
      const rail = [
        [u, 0.039, z - 0.1],
        [u, 0.31, z - 0.321],
        [u, 0.363, z - 0.43],
        [u, 0.287, z - 0.526],
        [u, 0.033, z - 0.55],
      ];
      for (let i = 1; i < rail.length; i++) rod(rail[i - 1], rail[i], 0.036, gold);
      rod([u, 0.052, z + 0.23], [u, 0.03, z - 0.14], 0.027, 0xa36639);
    }
    for (let j = 0; j < 5; j++) {
      const v = z - 0.28 + 0.119 * j;
      const h = [0.25, 0.107, 0.063, 0.054, 0.049][j];
      rod([x - 0.215, h, v], [x + 0.215, h, v], 0.026, j < 2 ? butter : 0xca8042);
    }
  }
  for (const w of warps) {
    const { x, z } = w,
      id = tile(x, z);

    if (id === 0x20c) {
      // Rails against the north rock face lead back up to the upper chamber.
      at(x, z);
      for (const side of [-1, 1]) {
        const u = x + side * 0.29;
        rod([u, 0, z - 0.19], [u, 1.69, z - 0.38], 0.053, 0x994533);
        for (const y of [0.14, 1.53])
          rod([u, y, z - 0.19 - y * 0.11], [u, y + 0.083, z - 0.2 - y * 0.11], 0.061, gold);
      }
      for (let i = 0; i < 7; i++) {
        const y = 0.12 + 0.218 * i,
          v = z - 0.16 - y * 0.11;
        rod([x - 0.31, y, v], [x + 0.31, y, v], 0.044, i % 2 ? honey : 0xe29642);
      }
    } else if (id === 0x20d) shaft(x, z);
    else if (id === 0x24e) mouth(x, z);
    else {
      at(x, z + 1);
      for (const s of [-1, 1]) {
        organ(x + s * 0.92, z + 0.96, 0.33, 0.94);
        rock(x + s * 0.796, -0.04, z + 0.55, 0.29, 0.4, 0.28, red, honey, -s * 0.29);
        organ(x + s * 0.64, z + 1.59, 0.197, 0.75);
      }
      for (let i = 0; i < 7; i++) {
        const v = z + 0.34 + i * 0.284;
        const sun = mix(0xd17634, ink, smooth(i, 0, 6));
        tread(x, 0.012, v, 0.544, 0.155, 0.07, sun);
      }
      // Paired golden nosings at the playable edge.
      for (const v of [z + 0.21, z + 0.49])
        ribbon(
          [
            [x - 0.43, 0.025, v, 0.012],
            [x, 0.026, v + 0.02, 0.024],
            [x + 0.43, 0.025, v, 0.013],
          ],
          butter,
        );
    }
  }
  // Broken pieces of columnar lava along the banks. The facet heights
  // vary together across the split, giving the talus a common grain.
  function basalt(x, y, z, w, h, d, turn, base, crown) {
    const a = cos(turn),
      b = sin(turn),
      n = 7,
      lean = range(-0.24, 0.24),
      pitch = range(-0.17, 0.15);
    const cut = range(-0.25, 0.25),
      phase = angle();
    const bottom = count();
    for (const [e, r, k] of [
      [-0.39, 0.82, 0.46],
      [0.34, 1, 0.77],
      [0.88, 0.84, 0.9],
      [1, 0.61, 1],
    ]) {
      const row = count();
      for (let j = 0; j < n; j++) {
        const t = (tau * j) / n + phase;
        const R = r * (0.85 + 0.28 * hash(j, phase));
        const u = R * cos(t),
          v = R * sin(t);
        const lx = w * (u + lean * e),
          lz = d * (v + pitch * e);
        point(
          x + lx * a - lz * b,
          y + h * (e + cut * u + 0.09 * v),
          z + lx * b + lz * a,
          e > 0.89 ? crown : base,
          k * (0.87 + 0.16 * cos(3 * t)),
        );
      }
      if (row > bottom) belt(row - n, row, n);
    }
    cap(
      bottom + 3 * n,
      n,
      point(x + lean * w * a - pitch * d * b, y + h, z + lean * w * b + pitch * d * a, crown),
    );
  }
  // Pointed quartz clusters with distinct prism normals, cool inclusions
  // and an almost white reflection on just one face.
  const aquamarine = [0x194766, 0x16bfb2, 0x80ffe5, 0xd1fffb];
  const citrine = [0x903232, 0xff8917, 0xffd53b, 0xfffaab];
  const violet = [0x412b82, 0x7060e9, 0xcfa5ff, 0xffdbff];
  function prism(x, y, z, r, h, u, v, palette) {
    const phase = angle();
    for (let i = 0; i < 5; i++) {
      const a = phase + (tau * i) / 5,
        b = a + tau / 5;
      const k = 0.5 + 0.5 * sq(cos(a - 0.61));
      const first = count();
      for (const [t, s, c] of [
        [0, 0.81, 0],
        [0.22, 1, 1],
        [0.72, 0.93, 2],
      ]) {
        for (const q of [a, b])
          point(
            x + r * s * cos(q) + u * t,
            y + h * t,
            z + r * s * sin(q) + v * t,
            palette[c],
            k * (q === a ? 0.74 : 1.19),
          );
        const j = count() - 2;
        if (j > first) quad(j - 2, j, j + 1, j - 1);
      }
      const tip = point(x + u, y + h, z + v, palette[3], 1.61);
      p.idx.push(first + 4, tip, first + 5);
    }
  }
  function vein(x, y, z, size, palette) {
    at(x, z);
    basalt(x, y - 0.04, z, 0.43 * size, 0.24 * size, 0.33 * size, angle(), plum, palette[0]);
    for (let i = -2; i <= 2; i++) {
      const h = size * (i === 0 ? 1 : range(0.34, 0.73));
      const u = x + i * 0.106 * size,
        v = z + (abs(i) === 1 ? 0.127 : -0.061) * size;
      prism(
        u,
        y,
        v,
        size * (i === 0 ? 0.125 : 0.094),
        h,
        (0.13 * i - 0.12) * size,
        range(-0.09, 0.09) * size,
        palette,
      );
    }
  }
  for (const [x, z] of stacks) {
    at(x, z);
    const tilt = sin(x + z * 3);
    rock(x, -0.07, z, 0.54, 0.39, 0.44, plum, red, angle(), 8, true);
    basalt(x - 0.08, 0.09, z - 0.03, 0.34, 0.49, 0.35, 0.28, wine, amber);
    for (let i = 0; i < 4; i++) {
      const a = i * 1.55 + tilt;
      basalt(x + 0.38 * cos(a), 0, z + 0.35 * sin(a), 0.18, 0.14 + 0.19 * hash(x, i), 0.17, a, plum, red);
    }
    organ(x + 0.19, z - 0.11, 0.185, range(0.7, 1.14));
  }

  // Low drowned spurs split the western pool. The whole footprint of each
  // solid reef remains above the tide, with the largest stones at its spine.
  if (room === 1) {
    for (let z = 21; z <= 26; z++)
      for (let x = 4; x <= 12; x++) {
        if (!reef(x, z)) continue;
        at(x, z);
        const rise = 0.28 + 0.34 * sq(cos(x * 1.53 + z * 0.87));
        const top = mix(0x396082, 0x887066, hash(x, z));
        rock(x, -0.148, z, 0.73, rise + 0.12, 0.69, 0x21375b, top, 0.21, 9, true);
        const joint = hash(z, x);
        if (joint > 0.33)
          basalt(
            x + 0.27 * sin(x + z),
            0.012,
            z - 0.19,
            0.28 + 0.34 * joint,
            rise * (0.91 + 0.54 * joint),
            0.34,
            0.39,
            0x41384f,
            mix(top, 0xb96544, joint * 0.66),
          );
        for (const [dx, dz] of sides) {
          if (!wet(x + dx, z + dz) || reef(x + dx, z + dz)) continue;
          const u = x + 0.47 * dx,
            v = z + 0.47 * dz;
          rock(u, -0.12, v, 0.28, 0.29, 0.23, 0x193758, 0x38717b, angle());
          const a = Math.atan2(dz, dx);
          ripple(u, -0.06, v, 0.37, 0.32, a - 1, 1.8, 0.017, 0x86eee6);
        }
      }
  }

  // Fans of fluted calcite. Each entry gives the root, spread, highest
  // flute and orientation of a fan along one of the exposed fractures.
  const fans = {
    1: [
      [9, 1.55, 1, 2.8],
      [17.9, 1.55, 1.3, 3.1],
      [24.46, 14, 0.85, 3, -1.45],
      [3.6, 28, 0.83, 2.46, 1.38],
    ],
    107: [
      [16.43, 6.56, 1.17, 3.46],
      [18.53, 16.7, 1.09, 3.19, 1.48],
      [8, 24.54, 1.28, 3.48],
    ],
    2: [
      [3.5, 5.57, 0.77, 2.62],
      [10.57, 10, 0.96, 2.5, 1.44],
      [12.92, 4.55, 0.85, 3.2],
      [24.43, 23.9, 1.25, 3.24, 1.54],
      [15.55, 29, 1.09, 2.6, 1.5],
    ],
    3: [[3.27, 2.56, 0.88, 3.23]],
  }[room];
  for (const [x, z, w, h, a = 0] of fans) {
    at(x, z);
    const n = w > 0.83 ? 6 : 4;
    for (let i = 0; i < n; i++) {
      const t = (i / (n - 1)) * 2 - 1;
      const drift = 0.11 * sin(4 * t + x + z);
      const u = x + 0.8 * w * t * cos(a) - drift * sin(a),
        v = z + 0.8 * w * t * sin(a) + drift * cos(a);
      const r = (w * range(1.03, 1.48)) / n;
      const rise = min(h * range(0.72, 1.13) * (1 - 0.24 * t * t), limit(u, v) + 0.82);
      organ(u, v, r, rise, -0.08, i === 0);
    }
  }

  // Facets mark the turns in the dry cleft and catch reflected blue along
  // the flooded walls. Avoid the trainer lines and the pickup on the beach.
  const seams = {
    1: [
      [11, 1.64, 1.12, violet],
      [19.43, 4, 0.85, citrine],
      [8.46, 10, 0.68, citrine],
      [18, 12.23, 0.58, violet],
      [25.52, 18, 0.98, violet],
      [10.53, 20.7, 0.8, citrine],
      [11.45, 22.36, 1.16, aquamarine],
      [6.38, 25, 0.84, citrine],
      [22.41, 24.87, 0.91, aquamarine],
    ],
    107: [
      [18.48, 4.43, 0.56, violet],
      [19.54, 2.58, 0.79, aquamarine],
      [14.83, 6.57, 1.08, violet],
      [12, 10, 1.07, citrine],
      [16, 8, 0.92, aquamarine],
      [17.46, 10.84, 1.04, violet],
      [18.46, 15.7, 1.2, violet],
      [16.54, 18.6, 0.73, aquamarine],
      [13.53, 22.5, 1.07, violet],
      [21, 19.53, 0.82, citrine],
      [3.4, 16.6, 0.94, aquamarine],
      [9.46, 24.6, 0.73, violet],
      [11.47, 26, 0.72, citrine],
      [13.42, 28.7, 0.87, violet],
    ],
    2: [
      [6.8, 5.61, 0.84, citrine],
      [4.52, 11, 0.81, violet],
      [10.58, 12.5, 1.12, aquamarine],
      [7.07, 24.55, 0.56, citrine],
      [13.51, 17.61, 0.83, aquamarine],
      [19.44, 16.53, 0.91, violet],
      [11.3, 4.62, 0.82, violet],
      [23.41, 6.73, 0.94, aquamarine],
      [20.46, 13.25, 0.71, citrine],
      [17.45, 22, 1.03, aquamarine],
      [22.58, 26.8, 1.16, violet],
      [15.57, 30, 0.81, citrine],
      [22.45, 34, 1.09, aquamarine],
      [2.53, 21, 0.67, violet],
    ],
    3: [
      [7.43, 3.28, 1.19, violet],
      [2.61, 7, 1.29, aquamarine],
      [7.42, 9.23, 0.99, citrine],
      [2.57, 11.35, 0.73, violet],
      [7.35, 14.23, 0.75, aquamarine],
    ],
  }[room];
  for (const [x, z, r, palette] of seams) {
    const y = reef(round(x), round(z)) ? 0.46 : stack(round(x), round(z)) ? 0.49 : 0.11;
    at(x, z);
    basalt(x, -0.057, z, r * 0.49, y + 0.15, r * 0.36, 0.37, plum, 0x915044);
    vein(x, y, z, r, palette);
  }

  // Reflections on the open water.
  for (let z = 1; z < height - 1; z++)
    for (let x = 1; x < width - 1; x++) {
      if (!wet(x, z) || solid(x, z)) continue;
      at(x, z);
      if (random() < 0.39 && distance(x, z, land, 1) > 0.43) {
        const start = angle(),
          u = x + 0.47 * sin(start),
          v = z + 0.31 * cos(2 * start);
        for (let n = 0; n < 3; n++)
          ripple(
            u,
            -0.071,
            v,
            0.31 + 0.071 * n,
            0.135 + 0.046 * n,
            start + n * 0.39,
            range(0.91, 2.07),
            range(0.008, 0.016),
            n === 1 ? 0x65ddda : 0x3cb8c3,
          );
      }
    }

  const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  for (const { xyz, rgb, idx, kind, sky } of patches.values()) {
    if (!idx.length) continue;
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    // Blend high crests into the sky. A grazing rim highlight on the back
    // of a cut cliff would otherwise trace a bright seam across the stars.
    if (sky) {
      const n = g.attributes.normal,
        up = new T.Vector3(0, 1, 0),
        dir = new T.Vector3();
      for (const [i, t] of sky) {
        dir.fromBufferAttribute(n, i).lerp(up, t).normalize();
        n.setXYZ(i, dir.x, dir.y, dir.z);
      }
    }
    const mesh = new T.Mesh(g, material);
    mesh.userData.fieldMaterial = kind;
    mesh.castShadow = kind === 0;
    mesh.receiveShadow = true;
    root.add(mesh);
  }
}
