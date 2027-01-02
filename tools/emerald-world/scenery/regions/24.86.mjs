// The cinder galleries under Jagged Pass.
export const name = "Magma Hideout 1F";
export const indoor = true;
// Grunt1 and Grunt2 use graphic 119 when available. Rare Candy (2) is a
// flag-controlled prop. The other three slots follow live Strength poses.
export const actors = { 1: 2, 3: 2, 4: 0, 5: 0, 6: 0 };

export default function magmaHideout({ T, root, map, random }) {
  const { sin, cos, PI, min, max, abs, round, floor, hypot, exp, sqrt } = Math;
  const { tile, solid, warps, width, height } = map;
  const tau = 2 * PI,
    smooth = T.MathUtils.smoothstep;
  const range = (a, b) => a + (b - a) * random();
  const jitter = (r) => range(-r, r);
  const clamp = (v) => min(1, max(0, v));
  const sq = (v) => v * v;
  const pigment = new Map();
  function paint(c) {
    if (c.isColor) return c;
    if (!pigment.has(c)) pigment.set(c, new T.Color(c));
    return pigment.get(c);
  }
  const mix = (a, b, k) => paint(a).clone().lerp(paint(b), clamp(k));
  const tint = (c, l) => paint(c).clone().multiplyScalar(l);
  const ink = 0x181222,
    basalt = 0x342335,
    mulberry = 0x603043,
    tuff = 0x994d40;
  const russet = 0xc46847,
    sienna = 0xd68a59,
    shell = 0xffcf86;
  const steel = 0x383044,
    nickel = 0x83727a,
    brass = 0xf3a149,
    rim = 0xffdd96;
  const enamel = 0xbe2439,
    red = 0xf14535,
    wine = 0x651c34;
  const hot = tint(0xff4a0c, 2.28),
    gold = tint(0xffae36, 2.42),
    light = tint(0xffe396, 2.35);

  // Build indexed surfaces in world space. Split into the compiler's 5x5
  // draw regions only after resolving normals and spill across boundaries.
  const pos = [],
    rgb = [],
    index = [];
  const next = () => pos.length / 3;
  function pt(x, y, z, c, l = 1) {
    const p = paint(c);
    rgb.push(p.r * l, p.g * l, p.b * l);
    return pos.push(x, y, z) / 3 - 1;
  }
  const tri = (a, b, c) => index.push(a, b, c);
  const quad = (a, b, c, d) => index.push(a, b, d, b, c, d);
  function band(a, b, n) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      quad(a + i, b + i, b + j, a + j);
    }
  }
  function cap(a, b, n, reverse = false) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      if (reverse) tri(a + j, b, a + i);
      else tri(a + i, b, a + j);
    }
  }
  const lamps = [];
  function glow(x, y, z, r, power, c = 0xff791d) {
    lamps.push({ x, y, z, r, c: tint(c, power) });
  }

  // A low cutaway for every crossing, including the thin partition
  // between the Rare Candy and the shaft leading to the boulders.
  const exits = warps.filter((w) => tile(w.x, w.z) === 0x309);
  const mouths = warps.filter((w) => tile(w.x, w.z) === 0x25e);
  const equipment = (x, z) =>
    (x >= 31 && x <= 32 && z >= 26 && z <= 28) || (x >= 28 && x <= 29 && z >= 30 && z <= 32);
  function open(x, z) {
    if (x < 0 || x >= width || z < 0 || z >= height) return false;
    return (
      !solid(x, z) ||
      equipment(x, z) ||
      tile(x, z) === 0x2ea ||
      exits.some((w) => x === w.x && z > w.z && z <= w.z + 2)
    );
  }
  function distance(x, z, inside, limit = 2) {
    let d2 = limit * limit;
    const u = round(x),
      v = round(z);
    for (let j = v - limit; j <= v + limit; j++)
      for (let i = u - limit; i <= u + limit; i++) {
        if (open(i, j) === inside) continue;
        d2 = min(d2, sq(max(0, abs(x - i) - 0.5)) + sq(max(0, abs(z - j) - 0.5)));
      }
    return sqrt(d2);
  }
  function clearance(x, z) {
    let h = 4;
    for (let v = floor(z + 0.32); v >= z - 4; v--)
      for (let u = round(x) - 2; u <= round(x) + 2; u++) {
        if (!open(u, v)) continue;
        h = min(h, 0.16 + max(0, z - v - 0.38) * 0.88 + max(0, abs(x - u) - 0.37) * 1.53);
      }
    return h;
  }

  // A streak of fine ochre follows footsteps. The shelf (3a2) and the
  // cave bed (308) have very different grain but share the same foot plane.
  const tracks = [],
    vents = [];
  function stroke(list, r, points) {
    for (let i = 1; i < points.length; i++) {
      const [x, z, a = r] = points[i - 1],
        [u, v, b = r] = points[i],
        dx = u - x,
        dz = v - z;
      list.push({ x, z, dx, dz, a, b, k: 1 / (dx * dx + dz * dz) });
    }
  }
  function sample(lines, x, z) {
    let best = 9;
    for (const l of lines) {
      const dx = x - l.x,
        dz = z - l.z;
      const t = clamp((dx * l.dx + dz * l.dz) * l.k);
      best = min(best, (sq(dx - t * l.dx) + sq(dz - t * l.dz)) / sq(l.a + (l.b - l.a) * t));
    }
    return sqrt(best);
  }
  stroke(tracks, 1.07, [
    [10, 35],
    [9.96, 33.18],
    [10.62, 30.3],
    [10.54, 26.46, 0.72],
    [10.11, 23.23],
    [8.92, 22.65],
    [5.01, 22.5],
    [5.22, 20.6, 0.59],
    [4.91, 17.8, 0.49],
    [5.14, 14.68, 0.55],
    [5.9, 12.1],
    [8.2, 10.35],
    [10.96, 9.59, 1.45],
  ]);
  stroke(tracks, 0.77, [
    [10.44, 4.15],
    [10.5, 7.15],
    [11.36, 9.76],
    [15.08, 9.63],
    [18.14, 10.48, 1.19],
    [22.8, 11.18, 1.7],
    [25.67, 10.95],
    [28.19, 8.62],
    [29.25, 7.15],
  ]);
  stroke(tracks, 1.33, [
    [23.5, 11.02],
    [25.36, 13.84],
    [26.8, 16.18, 0.74],
    [26.92, 18.47],
    [28.04, 21.26, 1.74],
    [27.63, 24.49],
    [26.29, 28.12, 1.16],
    [24.74, 30.45],
    [25.06, 34.55, 0.86],
  ]);
  stroke(tracks, 0.83, [
    [28, 23],
    [30.38, 23.76],
    [31.48, 25.41],
  ]);
  stroke(tracks, 0.57, [
    [3, 20],
    [3.05, 16],
    [2.98, 10.12],
    [3.78, 8.36],
    [5.66, 6.27, 0.99],
    [7.73, 5.12],
    [8.1, 3.02],
    [9.72, 2.04],
    [12.8, 2.1],
    [13.36, 4.99],
    [15.82, 7.03],
    [20.06, 7],
    [22.64, 6.04],
    [25.24, 6],
    [27.95, 4.96],
    [30.89, 4.25],
    [31, 2.8],
  ]);
  stroke(tracks, 0.68, [
    [20, 21.7],
    [20.81, 23],
    [21.49, 23.27],
    [21.28, 25],
    [23.33, 25.75],
    [23.58, 27.76],
    [25.35, 29.48],
  ]);

  // Fissures follow the fold down both sides of the entrance, then open
  // into a broader river under the island in the centre of the map.
  const fissure = (...p) => stroke(vents, 0.49, p);
  fissure(
    [5.2, 40],
    [7.08, 36.1, 0.84],
    [5.44, 33.2, 1.08],
    [6.85, 30.5, 0.55],
    [5.76, 29.28],
    [6.4, 26.1, 1.36],
    [3.68, 25.42],
    [1.61, 22.95],
    [0.7, 18, 1.06],
  );
  fissure(
    [9.36, 38],
    [12.7, 36.16, 0.87],
    [14.14, 33.41, 1.38],
    [13.64, 30.28, 0.68],
    [14.84, 27.31, 0.88],
    [13.17, 24.61],
    [13.98, 22.53, 1.18],
    [11.21, 19.24, 0.85],
    [8.41, 18.75, 0.62],
    [6.73, 15.2, 0.78],
    [8.72, 14.32, 0.36],
  );
  fissure([15, 33], [18.15, 32.02, 0.43], [19.51, 28.7, 1.15], [16.54, 26.53, 0.18]);
  fissure([17.64, 39], [21.12, 35.38, 1], [19.86, 33.71], [21.08, 30.27, 0.85], [19.51, 28.7]);
  fissure(
    [10.56, 19.18],
    [13.84, 16.66, 1.57],
    [17.91, 15.99, 1.14],
    [19.04, 17.48],
    [22.37, 18.14, 1.44],
    [23.63, 20.39, 0.64],
    [23.36, 21.88, 0.17],
  );
  fissure([13.82, 16.8], [11.56, 14.86, 0.36], [12.84, 12.45, 0.22]);
  fissure(
    [0.57, 19.3],
    [1.68, 12.87, 0.59],
    [0.79, 9.53, 1.62],
    [2.36, 6.64, 0.48],
    [1.68, 3.88, 0.94],
    [6.02, 2.33, 0.66],
    [7.18, -0.64],
  );
  fissure(
    [12.71, -0.23],
    [15.35, 1.01, 0.96],
    [17.54, 4.96, 1.12],
    [21.13, 3.39, 0.79],
    [25.08, 3.02, 0.51],
    [26.67, 0.38, 1.19],
    [30.07, -1.72],
  );
  fissure(
    [35.93, -1],
    [35.1, 6.02, 0.67],
    [32.39, 9, 1.12],
    [31.05, 13.27, 0.92],
    [32.84, 16.43, 1.58],
    [36.47, 19.36, 1.09],
    [34.44, 22.4, 0.68],
    [35.36, 26.23, 1.22],
    [34.91, 29.88],
    [32.07, 31.75, 1.02],
    [30.41, 35.14, 0.51],
    [32.51, 38.16],
  );
  fissure([27.49, 37.05], [28.59, 34.77, 0.56], [30.26, 34.27, 0.27]);
  function heat(x, z) {
    return (
      1 - smooth(sample(vents, x + 0.21 * sin(z * 3.2 + x), z + 0.17 * sin(x * 2 - z * 2.8)), 0.42, 1.76)
    );
  }
  const grain = (x, z) =>
    0.46 * sin(x * 2.8 + z * 2.6 + sin(z * 4.24)) +
    0.34 * cos(z * 6.1 - x * 3.4) +
    0.2 * sin(x * 12 + z * 5) * cos(z * 14 - x * 3);
  function soil(x, z, d) {
    const g = grain(x, z),
      fine = grain(2.91 * x, 3.48 * z);
    const upper = tile(round(x), round(z)) < 0x300 || tile(round(x), round(z)) === 0x3a2;
    const trail = sample(tracks, x, z) + 0.18 * g + 0.13 * fine;
    const track = 1 - smooth(trail, 0.34, 1.25);
    const c = mix(
      upper ? 0x82443c : 0x753b3b,
      upper ? 0xe89b60 : 0xd37a4f,
      0.43 + 0.14 * sin(z * 1.73 - x * 0.89) + 0.24 * g + 0.121 * fine,
    );
    c.lerp(paint(upper ? 0xffc97f : 0xffb36b), track * (0.75 + 0.09 * g));
    c.lerp(paint(basalt), 0.74 * (1 - smooth(d + 0.064 * g, -0.09, 0.49)));
    return c.multiplyScalar(1 + 0.095 * g + 0.062 * fine - 0.1 * exp(-sq(6 * (trail - 0.96))));
  }
  // The ash coat rolls over the cut, so there is no horizontal sheet
  // beneath the lava. Jitter is shared across adjacent floor patches.
  const grid = new Map(),
    step = 5;
  function ash(i, j) {
    const id = i + 512 * j;
    if (grid.has(id)) return grid.get(id);
    const x = i / step - 0.5 + jitter(0.055),
      z = j / step - 0.5 + jitter(0.055);
    const inside = open(round(x), round(z));
    const d = distance(x, z, inside, 1) * (inside ? 1 : -1);
    const y = -0.007 + 0.005 * grain(x * 1.3, z * 1.4) - 0.46 * smooth(-d, 0.115, 0.42);
    const a = pt(x, y, z, soil(x, z, d), range(0.938, 1.063));
    grid.set(id, a);
    return a;
  }
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      if (!open(x, z) && distance(x, z, false, 1) > 0.83) continue;
      for (let j = z * step; j < (z + 1) * step; j++)
        for (let i = x * step; i < (x + 1) * step; i++) {
          if (!open(x, z) && distance(i / step - 0.4, j / step - 0.4, false, 1) > 0.53) continue;
          quad(ash(i, j), ash(i, j + 1), ash(i + 1, j + 1), ash(i + 1, j));
        }
    }

  // Scuffed plates, overlapping mineral flakes and slivers of mica.
  function chip(x, y, z, w, h, d, a, c, n = 6) {
    const base = next(),
      dx = cos(a),
      dz = sin(a);
    const slope = jitter(0.36);
    for (let i = 0; i < n; i++) {
      const v = (tau * i) / n,
        k = range(0.81, 1.13),
        u = w * cos(v) * k,
        b = d * sin(v) * k;
      pt(x + dx * u - dz * b, y, z + dz * u + dx * b, c, 0.39);
    }
    for (let i = 0; i < n; i++) {
      const v = (tau * i) / n,
        k = range(0.57, 0.86),
        u = w * (cos(v) * k + 0.05),
        b = d * sin(v) * k;
      pt(x + dx * u - dz * b, y + h * (0.79 + slope * cos(v)), z + dz * u + dx * b, c, range(0.84, 1.16));
    }
    band(base, base + n, n);
    cap(base + n, pt(x, y + h, z, c, 1.1), n);
  }
  function slash(x, z, a, len, w, c, h = 0.005) {
    const u = cos(a) * len,
      v = sin(a) * len;
    const dx = -sin(a) * w,
      dz = cos(a) * w;
    quad(
      pt(x - u, h, z - v, c, 0.75),
      pt(x + dx, h, z + dz, c),
      pt(x + u, h, z + v, c),
      pt(x - dx, h, z - dz, c, 0.88),
    );
  }
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      if (solid(x, z) || tile(x, z) === 0x256) continue;
      const tuft = tile(x, z) === 0x310 || tile(x, z) === 0x311 || tile(x, z) === 0x313;
      for (let j = 0; j < (tuft ? 16 : 6); j++) {
        const u = x + jitter(0.5),
          v = z + jitter(0.5),
          d = distance(u, v, true, 1);
        const w = range(0.034, 0.19) * (tuft ? 1.31 : 1),
          a = jitter(0.65) - 0.28;
        const c = soil(u, v, d),
          bright = mix(c, shell, range(0.12, 0.51));
        if (j === 0 || d < 0.17 || (tuft && j < 6)) {
          chip(
            u,
            -0.012,
            v,
            w,
            range(0.016, 0.036),
            w * range(0.37, 0.74),
            a,
            random() < 0.55 ? bright : mix(c, mulberry, 0.36),
          );
        } else {
          slash(u, v, a, w, w * 0.33, mix(c, mulberry, 0.38), 0.001);
          slash(u + 0.012, v - 0.019, a, w * 0.83, w * 0.21, bright);
        }
      }
    }
  // Paired abrasion marks on the two push lanes. Keep all resting
  // positions neutral when the boulders move or reset.
  for (const [x, z, a, len] of [
    [6.62, 22, 0.01, 2.31],
    [7.23, 23, -0.02, 2.92],
    [5, 21.73, 1.57, 1.44],
  ]) {
    for (const s of [-1, 1])
      for (let j = 0; j < 5; j++) {
        const v = s * range(0.16, 0.26),
          u = (j - 2) * len * 0.19;
        slash(
          x + u * cos(a) - v * sin(a),
          z + u * sin(a) + v * cos(a),
          a + jitter(0.04),
          len * 0.15,
          range(0.009, 0.022),
          j % 2 ? sienna : 0xa4553c,
          0.009,
        );
      }
  }
  const bedEnd = index.length;
  const firstBank = next();

  // Columnar jointing. Sites on opposite sides of each cut share a
  // bisector. This keeps the ragged lip close to the collision edge
  // without fitting a separate rectangular rock to every cartridge cell.
  const sites = [],
    bins = new Map();
  const bin = (x, z) => floor(x / 2) + 64 * floor(z / 2);
  function site(x, z, rock, edge = false) {
    const p = { x, z, rock, edge },
      k = bin(x, z);
    if (!bins.has(k)) bins.set(k, []);
    bins.get(k).push(p);
    sites.push(p);
  }
  function nearby(x, z) {
    const points = [];
    for (let j = -1; j <= 1; j++)
      for (let i = -1; i <= 1; i++) {
        const list = bins.get(bin(x, z) + i + 64 * j);
        if (list) points.push(...list);
      }
    return points;
  }
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      if (!open(x, z)) continue;
      for (const [dx, dz] of [
        [1, 0],
        [0, 1],
        [-1, 0],
        [0, -1],
      ]) {
        if (open(x + dx, z + dz)) continue;
        const n = random() < 0.49 ? 2 : 1;
        for (let j = 0; j < n; j++) {
          const t = (j + 0.5 + jitter(0.25)) / n - 0.5;
          const u = x + 0.5 * dx - t * dz,
            v = z + 0.5 * dz + t * dx;
          const k = range(0.21, 0.41),
            d = jitter(0.068);
          site(u + (k + d) * dx, v + (k + d) * dz, true, true);
          site(u - (k - d) * dx, v - (k - d) * dz, false);
        }
      }
    }
  // Wider joints inland. Also seed the open ground so columns cannot
  // span a passage where an inside corner cuts diagonally.
  for (let pass = 0; pass < 2; pass++)
    for (let i = 0; i < 5100; i++) {
      const x = range(-5, width + 4),
        z = range(-5, height + 4),
        rock = !open(round(x), round(z));
      const r = pass === 0 ? range(0.8, 1.37) : range(0.56, 0.94);
      if (nearby(x, z).some((p) => sq(p.x - x) + sq(p.z - z) < r * r)) continue;
      site(x, z, rock);
    }
  function column(p) {
    let polygon = [
      [-1.7, -1.7],
      [1.7, -1.7],
      [1.7, 1.7],
      [-1.7, 1.7],
    ];
    for (const q of nearby(p.x, p.z)) {
      if (q === p) continue;
      const u = q.x - p.x,
        v = q.z - p.z,
        d = (u * u + v * v) * 0.5;
      const clip = [];
      let a = polygon.at(-1),
        side = a[0] * u + a[1] * v - d;
      for (const b of polygon) {
        const t = b[0] * u + b[1] * v - d;
        if (side * t < 0) {
          const k = side / (side - t);
          clip.push([a[0] + k * (b[0] - a[0]), a[1] + k * (b[1] - a[1])]);
        }
        if (t <= 0) clip.push(b);
        a = b;
        side = t;
      }
      polygon = clip;
    }
    return polygon.filter(([u, v], i) => {
      const [a, b] = polygon[(i + 1) % polygon.length];
      return sq(a - u) + sq(b - v) > 0.000035;
    });
  }

  function melt(x, z) {
    const t = heat(x, z),
      g = grain(x, z);
    const c = mix(0x20131f, 0xd62612, t * 1.48);
    c.lerp(hot, smooth(t, 0.37, 0.77)).lerp(gold, smooth(t + 0.26 * g, 0.69, 1.29));
    return c;
  }
  function stack(p) {
    const { x, z, edge } = p;
    const cell = column(p),
      n = cell.length;
    if (n < 3) return;
    const depth = distance(x, z, false, 3);
    const heatHere = heat(x, z),
      flow = heatHere * smooth(depth, 0.43, 1.27);
    const back = smooth(depth, 0.96, 3);
    const g = grain(x * 0.63, z * 0.58);
    const ridge = 0.53 * sin(0.98 * x + 0.42 * z) + 0.35 * cos(1.39 * z - 0.66 * x) + 0.3 * g;
    const high = 1.42 + ridge * 0.81 + jitter(0.51) + back * 0.76;
    const h = min(clearance(x, z), max(0.31, high)) * (1 - 0.96 * flow) - 0.12 * flow;
    const radius = 1 - flow * range(0.21, 0.86);
    const color = mix(0x382335, tuff, 0.5 + 0.31 * g + 0.22 * ridge);
    color.lerp(paint(ink), 0.67 * back + 0.24 * flow);
    // Cool vitreous caps over warmer, freshly broken courses.
    const glass = smooth(cos(0.86 * x - 1.33 * z + 0.84 * g), -0.7, 0.87);
    color.lerp(paint(0x30263f), 0.17 + 0.43 * glass);
    const face = mix(color, 0x24192b, 0.61),
      crown = mix(color, 0x514561, 0.12 + 0.32 * glass);
    crown.lerp(paint(0x2e2338), 0.74 * back + 0.16 * flow);
    // The incandescent core lies below a rolled-over skin of dark glass.
    // At high heat the raft breaks up, leaving connected open channels.
    let base = next();
    const openMelt = flow > 0.81 && random() < 0.31;
    const leanX = jitter(0.19),
      leanZ = jitter(0.2);
    const wall = cell.map(([u, v]) => {
      const X = x + u,
        Z = z + v;
      const y = min(
        clearance(X, Z),
        h + min(0.22, max(0.043, h * 0.31)) * (u * leanX * 5 + v * leanZ * 5 + jitter(0.37)),
      );
      pt(X, -0.225, Z, melt(X, Z));
      return { u, v, y: max(-0.125, y), light: range(0.79, 1.15) };
    });
    if (openMelt) {
      cap(base, pt(x, -0.206, z, mix(hot, gold, random())), n);
      for (let i = 0; i < 4; i++) {
        const r = range(0.04, 0.24);
        chip(x + jitter(0.24), -0.224, z + jitter(0.26), r, 0.046, r * 0.39, -0.52, i ? gold : 0x801e1b);
      }
      return;
    }
    const ember = mix(ink, 0xc82e18, heatHere * 0.84);
    if (heatHere > 0.11) {
      for (const { u, v } of wall) {
        const r = 0.97 * radius + 0.021;
        pt(x + u * r, -0.21, z + v * r, mix(ember, hot, flow * 0.59));
      }
      band(base, base + n, n);
      base += n;
    }
    const lit = mix(0x301a2b, 0xe53e1c, heatHere * 0.73);
    // Undercut at a cooling joint, then a broad slanting fresh fracture
    // and a narrow sunlit bevel. Vary strata by outcrop, not by tile.
    const ledge = range(0.33, 0.64);
    const layers = [
      [0, 0.974, lit],
      [0.17, 1, face],
      [ledge, 0.97, color],
      [ledge + 0.04, 0.89, face],
      [ledge + 0.096, 0.994, color],
      [0.84, 0.955, color],
      [0.957, 0.85, mix(crown, sienna, (1 - back) * 0.16)],
      [1, 0.69, crown],
    ];
    for (let i = 0; i < layers.length; i++) {
      if (i >= 2 && i <= 4 && (h < 0.7 || back > 0.56)) continue;
      if (i === 1 && (h < 0.06 || back > 0.87)) continue;
      if (i === 5 && (back > 0.87 || h < 0.05)) continue;
      const [t, r, c] = layers[i];
      for (const { u, v, y, light } of wall) {
        const skew = t * min(1, h + 0.19);
        const X = x + radius * (u * r + leanX * skew * 0.61);
        const Z = z + radius * (v * r + leanZ * skew * 0.61);
        const split = smooth(u * 0.8 + v + 0.34 * g, -0.32, 0.46) * (1 - back);
        const skin = i === 6 ? mix(c, 0xc78c75, 0.32 * split) : i === 4 ? mix(c, 0xad5237, 0.48 * split) : c;
        pt(X, -0.17 + (y + 0.17) * t, Z, skin, light * (i === 3 ? 0.55 : 1));
      }
      band(base, base + n, n);
      base += n;
    }
    cap(base, pt(x + leanX * 0.32, h + 0.017, z + leanZ * 0.32, crown, range(0.71, 1.18)), n);
    if (edge && h > 0.35 && random() < 0.43) {
      const size = range(0.064, 0.142);
      chip(x, h - 0.044, z, size, 0.098, size * 0.66, jitter(1), mix(crown, sienna, 0.24));
    }
    if (flow > 0.61 && random() < 0.32) {
      for (let i = 0; i < 3; i++) {
        const s = range(0.011, 0.031);
        chip(
          x + jitter(0.25),
          range(0.13, 1.08),
          z + jitter(0.25),
          s,
          s * 1.94,
          s * 0.69,
          0,
          i ? hot : gold,
          4,
        );
      }
    }
  }
  for (const p of sites) if (p.rock) stack(p);

  // Pressure ridges and splashes at the foot of the basalt. Larger
  // spalls stay tight to the bank, particularly along the two west lanes.
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      if (!open(x, z) || solid(x, z) || tile(x, z) === 0x256) continue;
      for (const [dx, dz] of [
        [1, 0],
        [0, 1],
        [-1, 0],
        [0, -1],
      ]) {
        if (open(x + dx, z + dz)) continue;
        for (let j = 0; j < 7; j++) {
          const t = jitter(0.5),
            d = range(0.388, 0.54),
            u = x + d * dx - t * dz,
            v = z + d * dz + t * dx;
          const r = j < 2 ? range(0.109, 0.25) : range(0.039, 0.113);
          const c = mix(mulberry, russet, random());
          const size = min(r, d - 0.288);
          chip(
            u,
            -0.024,
            v,
            r,
            size * range(0.36, 1.15) + 0.025,
            size,
            dx ? PI / 2 + jitter(0.26) : jitter(0.26),
            c,
            6,
          );
        }
      }
    }

  // Splay the cut stone away from each metal jamb. Deform shared edges
  // identically so the lava under the stone stays sealed at the seams.
  for (let i = firstBank * 3; i < pos.length; i += 3) {
    // Ease back long points at inside corners and along push lanes.
    const x = round(pos[i]),
      z = round(pos[i + 2]);
    if (open(x, z)) {
      let d = 1,
        dx = 0,
        dz = 0;
      for (let v = z - 1; v <= z + 1; v++)
        for (let u = x - 1; u <= x + 1; u++) {
          if (open(u, v)) continue;
          const a = u - pos[i],
            b = v - pos[i + 2];
          const s = Math.sign(a) * max(0, abs(a) - 0.5),
            t = Math.sign(b) * max(0, abs(b) - 0.5);
          if (s * s + t * t < d) {
            d = s * s + t * t;
            dx = s;
            dz = t;
          }
        }
      const k = 0.91 * smooth(d, 0.0004, 0.037);
      pos[i] += dx * k;
      pos[i + 2] += dz * k;
    }
    for (const gate of warps) {
      const dx = pos[i] - gate.x,
        dz = pos[i + 2] - gate.z;
      if (abs(dx) >= 2.46 || abs(dz) > 2.43) continue;
      const south = tile(gate.x, gate.z) === 0x309;
      const cut = south
        ? smooth(dz, 0.09, 0.56) * (1 - smooth(dz, 1.76, 2.42))
        : smooth(dz, -2.3, -1.44) * (1 - smooth(dz, -0.61, 0.43));
      if (!south)
        pos[i + 2] -=
          0.817 * smooth(-dz, 0.95, 1.41) * (1 - smooth(-dz, 1.52, 2.43)) * (1 - smooth(abs(dx), 0.5, 1.46));
      const offset = (south ? 0.65 : 0.96) * cut * (1 - smooth(abs(dx), 0.41, 2.46));
      pos[i] += Math.sign(dx) * offset * min(1, abs(dx) * 3);
    }
  }

  // Bevelled ironwork. The local cross-section is perpendicular to its
  // shaft, including the diagonal members of the trusses.
  const vec = (x, y, z) => new T.Vector3(x, y, z);
  const ox = vec(1, 0, 0),
    oz = vec(0, 0, 1);
  function lathe(start, end, profile, n = 10, section) {
    const a = vec(...start),
      b = vec(...end),
      axis = b.clone().sub(a).normalize();
    const u = axis
      .clone()
      .cross(abs(axis.z) < 0.91 ? oz : ox)
      .normalize();
    const v = u.clone().cross(axis);
    const first = next();
    for (const [t, r, c, k = 1] of profile) {
      const center = a.clone().lerp(b, t);
      const ring = next();
      for (let i = 0; i < n; i++) {
        const s = (tau * i) / n;
        const [dx, dz] = section ? section[i] : [cos(s), sin(s)];
        const p = center
          .clone()
          .addScaledVector(u, r * dx)
          .addScaledVector(v, r * dz);
        pt(p.x, p.y, p.z, c, k);
      }
      if (ring !== first) band(ring - n, ring, n);
    }
    const last = next() - n;
    cap(first, pt(...a.toArray(), profile[0][2], 0.67), n, true);
    cap(last, pt(...b.toArray(), profile.at(-1)[2], 1.08), n);
  }
  function rod(a, b, r, c, n = 8) {
    lathe(
      a,
      b,
      [
        [0, r, c, 0.72],
        [1, r, c],
      ],
      n,
    );
  }
  function boss(x, y, z, r, c, d = 0.04, n = 8) {
    lathe(
      [x, y, z],
      [x, y, z + d],
      [
        [0, r, c, 0.56],
        [0.7, r, c],
        [1, r * 0.77, c, 1.2],
      ],
      n,
    );
  }
  function block(x, y, z, w, h, d, c, bevel = 0.037) {
    const s = w * 0.5,
      t = d * 0.5,
      k = min(bevel, s * 0.54, t * 0.54, h * 0.32);
    const section = [
      [-s + k, -t],
      [s - k, -t],
      [s, -t + k],
      [s, t - k],
      [s - k, t],
      [-s + k, t],
      [-s, t - k],
      [-s, -t + k],
    ];
    const bevelScale = 1 - min(0.29, k / min(s, t));
    lathe(
      [x, y - h * 0.5, z],
      [x, y + h * 0.5, z],
      [
        [0, bevelScale, c, 0.58],
        [k / h, 1, c, 0.72],
        [1 - k / h, 1, c],
        [1, bevelScale, c, 1.25],
      ],
      8,
      section,
    );
  }
  function lamp(x, y, z, s = 1) {
    const post = (h, r, l, c) => rod([x, y + h * s, z], [x, y + (h + l) * s, z], r * s, c, 10);
    post(0, 0.19, 0.086, steel);
    post(0.071, 0.152, 0.05, brass);
    post(0.112, 0.132, 0.27, light);
    post(0.37, 0.17, 0.058, brass);
    post(0.427, 0.194, 0.066, wine);
    post(0.49, 0.124, 0.051, enamel);
    for (const a of [0, PI / 2, PI, PI * 1.5]) {
      const u = x + 0.133 * s * cos(a),
        v = z + 0.133 * s * sin(a);
      rod([u, y + 0.09 * s, v], [u, y + 0.4 * s, v], 0.012 * s, steel, 5);
    }
    glow(x, y + 0.235 * s, z, s * 1.76, 0.54 * s);
  }
  // The split peak and central lozenge are cast metal, including the
  // small negative triangle between the two flanks.
  function crest(x, y, z, s) {
    function face(c, ...points) {
      const a = next();
      for (const [u, v] of points) pt(x + u * s, y + v * s, z, c);
      for (let i = 2; i < points.length; i++) tri(a, a + i - 1, a + i);
    }
    face(rim, [-1, -0.53], [-0.63, -0.53], [-0.18, 0.72], [-0.54, 0.72]);
    face(rim, [0.63, -0.53], [1, -0.53], [0.54, 0.72], [0.18, 0.72]);
    face(rim, [0, 0.17], [-0.32, 0.49], [-0.26, -0.09], [0, -0.3]);
    face(rim, [0, 0.17], [0, -0.3], [0.26, -0.09], [0.32, 0.49]);
    face(red, [-0.26, -0.6], [0.26, -0.6], [0, -0.23]);
  }

  // The two non-animated doors have a second, clear-bit top tile.
  // Recess the plugs behind that tile and leave both approaches open.
  function adit({ x, z, to }) {
    z -= 1.13;
    const path = [
      [-1, 0],
      [-1, 1.17],
      [-0.86, 1.59],
      [-0.51, 1.94],
      [0, 2.045],
      [0.51, 1.94],
      [0.86, 1.59],
      [1, 1.17],
      [1, 0],
    ];
    function arch([r, front, c, k = 1]) {
      const a = next();
      for (const [u, v] of path) {
        pt(x + u * r, v * min(r, 1) + (r - 1) * 0.39 * v, z + front, c, k);
      }
      return a;
    }
    // Rolled flanges wrap over the roof where the camera sees the
    // depth of the casting. Sink both returns into the outer shell.
    for (const [front, finish] of [
      [-0.69, sienna],
      [-1.04, nickel],
    ]) {
      let last;
      for (const [r, d, c] of [
        [1.39, 0.069, ink],
        [1.48, 0.069, wine],
        [1.51, 0.035, brass],
        [1.51, -0.034, finish],
        [1.47, -0.069, steel],
        [1.39, -0.069, ink],
      ]) {
        const row = arch([r, front + d, c]);
        if (last !== undefined)
          for (let i = 1; i < path.length; i++) quad(last + i - 1, last + i, row + i, row + i - 1);
        last = row;
      }
    }
    const dark = arch([1, -1.38, ink, 0.31]);
    const mid = pt(x, 0.62, z - 1.4, ink, 0.19);
    for (let i = 1; i < path.length; i++) tri(mid, dark + i, dark + i - 1);
    let prev = dark;
    for (const row of [
      [0.985, -0.66, ink, 0.46],
      [0.984, -0.49, steel],
      [1.052, -0.42, brass],
      [1.11, -0.42, wine],
      [1.14, -0.36, red],
      [1.27, -0.35, enamel],
      [1.34, -0.45, wine],
      [1.43, -0.61, steel],
      [1.42, -1.17, 0x57455a],
    ]) {
      const a = arch(row);
      for (let i = 1; i < path.length; i++) quad(prev + i - 1, prev + i, a + i, a + i - 1);
      prev = a;
    }
    for (const sign of [-1, 1]) {
      const u = x + sign * 1.085;
      block(u, 0.244, z - 0.301, 0.493, 0.49, 0.54, steel, 0.062);
      block(u, 0.433, z - 0.302, 0.52, 0.078, 0.564, brass);
      block(u, 0.846, z - 0.324, 0.32, 0.79, 0.43, enamel);
      block(u, 0.993, z - 0.089, 0.134, 0.394, 0.055, wine);
      for (const h of [0.17, 0.88, 1.11]) boss(u, h, z - (h < 0.3 ? 0.043 : 0.068), 0.048, brass);
      lamp(u, 1.23, z - 0.16, 0.91);
      for (const [a, b] of [
        [0.64, 2.048],
        [0.89, 1.78],
      ])
        boss(x + a * sign, b, z - 0.4, 0.051, rim, 0.066);
    }
    block(x, 2.255, z - 0.46, 0.84, 0.632, 0.39, steel, 0.1);
    block(x, 2.259, z - 0.249, 0.75, 0.539, 0.091, enamel, 0.057);
    crest(x, 2.242, z - 0.196, 0.32);
    block(x, -0.063, z - 0.48, 2.33, 0.165, 1.26, steel);
    block(x, -0.106, z + 0.41, 2.47, 0.156, 1.107, ink);
    block(x, -0.071, z + 0.712, 1.029, 0.166, 1.33, steel);
    for (let j = -3; j <= 3; j++) block(x + j * 0.198, 0.024, z - 0.484, 0.142, 0.019, 1, 0x5f4b53);
    // Two and three brass studs distinguish the 2F galleries.
    const n = to === "24.88" ? 2 : 3;
    for (let j = 0; j < 6; j++) block(x, 0.018, z + 0.19 + j * 0.186, 0.934, 0.025, 0.128, 0x786271);
    for (let i = 0; i < n; i++)
      block(x + (i - (n - 1) * 0.5) * 0.165, 0.028, z + 1.284, 0.114, 0.024, 0.062, gold);
    for (const s of [-1, 1]) {
      const u = x + s * 0.665;
      block(u, 0.087, z + 0.561, 0.152, 0.238, 1.082, steel);
      block(u, 0.217, z + 0.561, 0.069, 0.064, 1.045, brass);
      boss(u, 0.116, z + 1.09, 0.052, hot);
    }
  }
  for (const gate of mouths) adit(gate);

  // Cut the south wall away toward the lens and let the threshold
  // treads vanish into the tunnel.
  function sill({ x, z, to }) {
    const outside = to === "24.13";
    const color = outside ? 0xffefb3 : 0xf99c52;
    for (let i = 0; i < 7; i++) {
      const v = z + 0.08 + i * 0.31;
      block(x, 0.011 - i * 0.002, v, 1.37, 0.046, 0.302, mix(steel, ink, i * 0.16));
      block(x, 0.033 - i * 0.002, v - 0.12, 1.32, 0.028, 0.043, mix(color, 0x754240, i * 0.17));
    }
    for (const side of [-1, 1]) {
      const u = x + side * 0.822;
      block(u, 0.125, z + 1.286, 0.31, 0.299, 1.393, steel, 0.069);
      block(u, 0.294, z + 1.286, 0.146, 0.077, 1.403, outside ? brass : enamel);
      block(u, 0.273, z + 0.911, 0.46, 0.59, 0.452, wine, 0.08);
      block(u, 0.4, z + 0.911, 0.478, 0.11, 0.47, red);
      block(u, 0.562, z + 0.911, 0.486, 0.122, 0.476, steel);
      lamp(u, 0.619, z + 0.911, 0.83);
      for (let i = 0; i < 3; i++) {
        const v = z + 1.228 + i * 0.276;
        rod([u, 0.324, v], [u, 0.325, v + 0.09], 0.087, brass);
      }
    }
    block(x, 0.003, z - 0.347, 0.918, 0.046, 0.68, wine);
    for (const s of [-1, 1]) {
      block(x + s * 0.422, 0.026, z - 0.347, 0.049, 0.021, 0.588, brass);
    }
    for (let i = 0; i < 2; i++) {
      const v = z - 0.56 + i * 0.256;
      for (const s of [-1, 1]) {
        const a = pt(x, 0.043, v + 0.162, color),
          b = pt(x + s * 0.331, 0.043, v, color);
        const c = pt(x + s * 0.331, 0.043, v + 0.091, color),
          d = pt(x, 0.043, v + 0.264, color);
        if (s === 1) quad(d, c, b, a);
        else quad(a, b, c, d);
      }
    }
    glow(x, 0.17, z + 0.97, 2.46, 0.74, color);
  }
  for (const exit of exits) sill(exit);

  // Three adjacent MB_JUMP_SOUTH cells. The torn lip faces the landing,
  // just below the traveller's jump arc, with three worn brass inlays.
  for (let x = 20; x <= 22; x++) {
    if (tile(x, 24) !== 0x2ea) continue;
    const a = next(),
      n = 9;
    for (const [v, h, c] of [
      [-0.44, -0.021, tuff],
      [-0.38, 0.08, russet],
      [-0.17, 0.257, sienna],
      [-0.018, 0.31, shell],
      [0.042, 0.284, russet],
      [0.063, 0.16, mulberry],
      [0.25, 0.094, basalt],
      [0.45, -0.018, tuff],
    ]) {
      const b = next();
      for (let j = 0; j < n; j++) {
        const u = (j - 4) * 0.129;
        pt(x + u, h + sin((x + u) * 9) * 0.015, 24 + v + 0.051 * sin(6 * (x + u)), c, range(0.77, 1.04));
      }
      if (a !== b) for (let i = 0; i < n - 1; i++) quad(b + i - n, b + i, b + i + 1, b + i + 1 - n);
    }
    for (const s of [-1, 1]) {
      rod([x + s * 0.256, 0.289, 23.79], [x, 0.357, 23.987], 0.038, rim, 6);
      for (let i = 0; i < 2; i++) {
        chip(x + s * (0.19 + 0.186 * i), -0.014, 24.23, 0.211, 0.156, 0.165, jitter(0.3), mulberry);
      }
    }
  }
  // Lavaridge's two stair halves link the shelf to the lower hall.
  for (let j = 0; j < 4; j++) {
    const z = 26.62 + j * 0.25;
    block(23.5, -0.007, z, 1.977, 0.064, 0.233, 0x866063);
    block(23.5, 0.022, z + 0.088, 1.94, 0.033, 0.056, j % 2 ? sienna : shell);
    for (const x of [22.637, 24.363]) {
      block(x, 0.03, z, 0.13, 0.043, 0.244, steel);
      rod([x, 0.048, z], [x, 0.085, z], 0.039, brass, 6);
    }
  }

  // Sheaves with flanged rims, blackened grooves and a pinned centre.
  // All of the cabling is on the blocked side of the cut.
  function pulley(x, y, z, r) {
    lathe(
      [x, y, z - r * 0.44],
      [x, y, z + r * 0.44],
      [
        [0, r * 0.91, steel],
        [0.1, r, red],
        [0.19, r, enamel],
        [0.28, r * 0.78, ink],
        [0.71, r * 0.78, ink],
        [0.78, r, enamel],
        [0.91, r, red],
        [1, r * 0.89, brass],
      ],
      16,
    );
    const f = z + r * 0.426;
    boss(x, y, f, r * 0.82, steel, r * 0.125, 16);
    for (let i = 0; i < 6; i++) {
      const a = (tau * i) / 6;
      rod(
        [x, y, f + r * 0.129],
        [x + cos(a) * r * 0.753, y + sin(a) * r * 0.753, f + r * 0.129],
        0.082 * r,
        enamel,
        6,
      );
    }
    boss(x, y, f + r * 0.12, r * 0.34, brass, r * 0.27);
    boss(x, y, f + r * 0.376, r * 0.19, ink, r * 0.125, 6);
  }
  function cable(points, r, c, n = 6) {
    for (let i = 1; i < points.length; i++) rod(points[i - 1], points[i], r, c, n);
  }
  function drum(x, y, z, s) {
    const shaft = (a, b, r, c, n = 12) => rod([x + a * s, y, z], [x + b * s, y, z], r * s, c, n);
    shaft(-0.72, 0.72, 0.136, nickel);
    shaft(-0.44, 0.44, 0.304, ink);
    for (let j = -5; j <= 5; j++) shaft(0.074 * j - 0.023, 0.074 * j + 0.023, 0.322, 0x726071);
    for (const a of [-1, 1]) {
      shaft(a * 0.41, a * 0.51, 0.439, enamel, 16);
      shaft(a * 0.51, a * 0.546, 0.373, brass, 16);
      shaft(a * 0.547, a * 0.642, 0.244, steel);
      block(x + a * 0.6 * s, y - 0.23 * s, z, 0.194 * s, 0.52 * s, 0.52 * s, wine);
    }
  }
  // A fixed ore hoist on the high right bank of the Jagged Pass cut.
  // The hook hangs over the hot side of the wall, clear of the path.
  function hoist(x, z) {
    block(x, 0.737, z, 1.47, 1.55, 1.28, steel, 0.133);
    block(x, 1.41, z, 1.61, 0.229, 1.39, wine, 0.078);
    block(x, 1.56, z, 1.53, 0.105, 1.32, brass);
    block(x, 1.04, z + 0.647, 1.18, 0.493, 0.058, enamel);
    for (let j = -2; j <= 2; j++) {
      rod([x + 0.21 * j - 0.059, 0.921, z + 0.69], [x + 0.21 * j + 0.062, 1.161, z + 0.69], 0.047, ink);
    }
    // A riveted shoe ties the winch to the bank. The diagonal vents
    // above it remain exposed between the two cast corner guards.
    block(x, 0.54, z, 1.56, 0.186, 1.37, ink, 0.061);
    block(x, 0.637, z, 1.54, 0.046, 1.36, 0xa46448);
    for (const side of [-1, 1]) {
      const u = x + side * 0.65;
      block(u, 1, z + 0.618, 0.151, 0.762, 0.195, steel, 0.046);
      block(u, 1.024, z + 0.718, 0.072, 0.351, 0.036, nickel);
      for (const y of [0.759, 1.294]) boss(u, y, z + 0.706, 0.046, brass, 0.04, 6);
    }
    drum(x, 1.988, z + 0.19, 0.92);
    for (const s of [-1, 1]) {
      const v = z + 0.36 * s;
      rod([x - 0.54, 1.52, v], [x, 3.37, v], 0.099, enamel);
      rod([x + 0.55, 1.52, v], [x, 3.37, v], 0.091, enamel);
      rod([x - 0.06, 2.57, v], [x + 2.22, 3.78, v], 0.104, red);
      rod([x, 3.26, v], [x + 2.22, 3.78, v], 0.09, wine);
      for (let i = 0; i < 5; i++) {
        const a = i / 5,
          b = a + 0.2;
        const mark = (t, k) => [x + t * 2.2, 2.57 + 1.21 * t + k * 0.69 * (1 - t), v];
        rod(mark(a, i % 2), mark(b, 1 - (i % 2)), 0.053, brass, 6);
      }
      rod([x - 0.553, 1.67, v], [x + 0.539, 1.67, v], 0.055, nickel);
    }
    pulley(x, 3.31, z, 0.342);
    pulley(x + 2.2, 3.77, z, 0.317);
    cable(
      [
        [x - 0.263, 1.93, z],
        [x - 0.274, 3.31, z],
        [x - 0.15, 3.539, z],
        [x + 2.18, 4.019, z],
        [x + 2.399, 3.93, z],
        [x + 2.453, 3.77, z],
        [x + 2.453, 2.05, z],
      ],
      0.035,
      ink,
    );
    const u = x + 2.453;
    block(u, 2.003, z, 0.28, 0.394, 0.22, enamel);
    boss(u, 2.046, z + 0.102, 0.086, brass);
    cable(
      [
        [u, 1.85, z],
        [u + 0.01, 1.74, z],
        [u + 0.148, 1.623, z],
        [u + 0.169, 1.5, z],
        [u + 0.086, 1.397, z],
        [u - 0.092, 1.397, z],
        [u - 0.19, 1.542, z],
        [u - 0.18, 1.642, z],
      ],
      0.046,
      brass,
    );
    lamp(x - 0.6, 1.61, z + 0.52, 0.67);
  }
  hoist(13.89, 31.78);

  // Two distinct 2x3 obstacles in the eastern hall. A slatted cage with
  // a winding drum (36d..37e) and a round, fan-cooled drive (380..391).
  function cage(x, z) {
    block(x, 0.127, z, 1.976, 0.278, 2.886, ink, 0.088);
    for (const s of [-1, 1]) {
      const u = x + 0.797 * s;
      block(u, 1.057, z + 0.18, 0.314, 2.06, 2.395, wine, 0.077);
      block(u, 1.059, z + 1.305, 0.36, 2.02, 0.265, enamel);
      block(u, 0.278, z + 1.321, 0.39, 0.46, 0.319, steel);
      block(u, 1.108, z + 1.443, 0.113, 1.18, 0.06, steel);
      for (let j = 0; j < 4; j++) boss(u, 0.543 + 0.33 * j, z + 1.469, 0.045, brass, 0.028);
      block(u, 1.12, z - 0.98, 0.271, 2.164, 0.262, red);
      for (const h of [0.55, 1.55]) rod([u, h, z - 1.206], [u, h, z + 0.837], 0.066, brass);
      rod([u, 0.515, z - 1.206], [u, 1.58, z + 0.837], 0.097, enamel);
    }
    block(x, 0.972, z + 0.46, 1.637, 1.437, 1.486, steel);
    for (let i = -3; i <= 3; i++) {
      const u = x + 0.156 * i;
      block(u, 0.945, z + 1.192, 0.101, 1.152, 0.079, ink);
      block(u, 0.93, z + 1.235, 0.036, 1.061, 0.055, nickel);
    }
    block(x, 0.94, z + 1.24, 1.338, 0.094, 0.1, enamel);
    block(x, 1.866, z + 0.113, 1.89, 0.407, 2.483, enamel, 0.107);
    block(x, 1.73, z + 1.346, 1.416, 0.123, 0.114, brass);
    block(x, 2.085, z + 0.018, 1.68, 0.119, 2.11, steel);
    drum(x, 2.428, z - 0.212, 0.91);
    for (const a of [-1, 1]) {
      const u = x + a * 0.392;
      rod([u, 2.467, z - 0.215], [u, 2.292, z + 0.914], 0.042, ink);
      pulley(u, 2.239, z + 0.918, 0.163);
      lamp(x + a * 0.731, 2.083, z + 1.083, 0.673);
    }
    block(x, 2.137, z + 1.255, 0.65, 0.548, 0.18, wine);
    crest(x, 2.12, z + 1.351, 0.259);
  }
  function engine(x, z) {
    block(x, 0.116, z, 1.98, 0.263, 2.91, steel, 0.089);
    block(x, 0.748, z + 0.057, 1.84, 1.23, 2.454, wine, 0.15);
    block(x, 0.427, z + 0.086, 1.916, 0.24, 2.509, enamel, 0.058);
    block(x, 1.312, z, 1.93, 0.24, 2.579, nickel, 0.083);
    const v = z - 0.34;
    lathe(
      [x, 1.33, v],
      [x, 2.02, v],
      [
        [0, 0.795, steel],
        [0.21, 0.924, steel],
        [0.33, 0.909, brass],
        [0.42, 0.83, wine],
        [0.71, 0.834, enamel],
        [0.79, 0.896, red],
        [0.94, 0.882, enamel],
        [1, 0.793, brass],
      ],
      24,
    );
    rod([x, 2.015, v], [x, 2.043, v], 0.721, ink, 24);
    for (let i = 0; i < 9; i++) {
      const a = (tau * i) / 9,
        base = next();
      for (const [r, t, h] of [
        [0.148, 0, 0.11],
        [0.632, 0.23, 0.058],
        [0.667, 0.66, 0.077],
        [0.26, 0.64, 0.102],
      ]) {
        pt(x + r * cos(a + t), 2.04 + h, v + r * sin(a + t), mix(steel, nickel, h * 7));
      }
      quad(base, base + 3, base + 2, base + 1);
      const u = x + 0.784 * cos(a),
        w = v + 0.784 * sin(a);
      rod([u, 2.01, w], [u, 2.046, w], 0.046, steel, 6);
    }
    rod([x, 2.052, v], [x, 2.227, v], 0.234, enamel, 12);
    rod([x, 2.224, v], [x, 2.259, v], 0.143, brass, 8);
    for (const s of [-1, 1]) {
      const u = x + 0.786 * s;
      block(u, 0.819, z + 1.28, 0.21, 1.162, 0.222, steel);
      for (const h of [0.432, 0.975, 1.22]) boss(u, h, z + 1.393, 0.065, brass);
      cable(
        [
          [u, 0.484, z + 1.278],
          [u, 1.559, z + 1.019],
          [u - 0.142 * s, 1.649, z + 0.56],
          [u - 0.312 * s, 1.652, z + 0.14],
        ],
        0.079,
        s > 0 ? brass : red,
      );
    }
    block(x, 1.237, z + 1.08, 1.211, 0.906, 0.699, steel, 0.072);
    block(x, 1.366, z + 1.427, 1.091, 0.46, 0.097, enamel);
    for (let j = -1; j <= 1; j++) {
      const u = x + 0.319 * j;
      boss(u, 1.379, z + 1.474, 0.134, ink);
      boss(u, 1.379, z + 1.518, 0.104, j === 0 ? gold : rim, 0.024);
      rod([u, 1.369, z + 1.55], [u + 0.068 * j, 1.436, z + 1.55], 0.014, ink, 5);
    }
    for (let j = 0; j < 5; j++) block(x, 0.438 + 0.089 * j, z + 1.336, 1.118, 0.045, 0.149, nickel);
    for (let j = -2; j <= 2; j++)
      block(x + 0.167 * j, 1.707, z + 1.159, 0.099, 0.087, 0.15, [red, red, brass, hot, gold][j + 2]);
    glow(x, 1.627, z + 1.541, 1.37, 0.25);
  }
  // Both backs abut traversable tiles. Rake their housings forward so
  // even the winding drum clears the indoor camera's ray to those feet.
  for (const [make, x, z] of [
    [cage, 31.5, 27],
    [engine, 28.5, 31],
  ]) {
    const base = pos.length;
    make(x, z);
    for (let i = base; i < pos.length; i += 3) {
      pos[i + 2] += (z + 1.44 - pos[i + 2]) * 0.294 * smooth(pos[i + 1], 0.18, 1.78);
    }
  }

  // The supply run hugs the divider between the two west lanes, goes
  // over the northern ridge and ends at the winding gear. The short
  // insulators stay below the view of the shelf immediately behind them.
  function line(points, rise) {
    let last;
    for (const [x, z, h] of points) {
      rod([x, -0.142, z], [x, h, z], 0.092, wine);
      block(x, h - 0.163, z, 0.251, 0.224, 0.254, enamel);
      block(x, h - 0.038, z, 0.281, 0.064, 0.28, steel);
      lamp(x, h, z, 0.583);
      if (last) {
        const [u, v, y] = last,
          a = Math.atan2(z - v, x - u);
        for (const s of [-1, 1]) {
          const strand = [];
          for (let j = 0; j <= 8; j++) {
            const t = j / 8,
              sag = 4 * t * (1 - t) * rise;
            strand.push([
              u + t * (x - u) - 0.071 * s * sin(a),
              y + (h - y) * t - 0.074 - sag * (1 + 0.29 * s),
              v + t * (z - v) + 0.071 * s * cos(a),
            ]);
          }
          cable(strand, s > 0 ? 0.029 : 0.021, s > 0 ? ink : brass);
        }
      }
      glow(x, h * 0.38, z, 1.47, 0.235);
      last = [x, z, h];
    }
  }
  line(
    [
      [4, 9.43, 1.22],
      [4, 12.76, 1.17],
      [4, 16.47, 1.216],
      [4, 19.94, 1.139],
    ],
    0.251,
  );
  line(
    [
      [15.17, 8.19, 1.17],
      [18.68, 8.19, 1.152],
      [21.62, 8.19, 1.167],
    ],
    0.139,
  );
  line(
    [
      [6.81, 21.099, 2.33],
      [9.92, 21.158, 1.947],
    ],
    0.309,
  );
  line(
    [
      [29.04, 9.242, 1.39],
      [29.03, 12.684, 1.213],
      [29.1, 16.22, 1.36],
    ],
    0.291,
  );
  line(
    [
      [33.067, 21.17, 1.372],
      [33.082, 24.664, 1.439],
      [33.09, 27.753, 1.183],
    ],
    0.348,
  );
  line(
    [
      [9.029, 24.94, 1.19],
      [9.023, 27.642, 1.21],
    ],
    0.241,
  );

  // Folded pennants at the two guarded bends, well behind both sightlines.
  function pennant(x, z, h, a) {
    const tip = (t) => [x + t * cos(a), h, z + t * sin(a)];
    rod([x, -0.12, z], [x, h + 0.21, z], 0.059, steel);
    rod([x, h + 0.14, z], [x, h + 0.293, z], 0.083, brass);
    rod(tip(-0.18), tip(1.37), 0.039, brass);
    for (let j = 0; j < 6; j++) {
      const k = next(),
        v = [0, 0.09, 0.231, 0.833, 1.243, 1.326][j];
      for (let i = 0; i <= 12; i++) {
        const t = i / 12,
          u = t * 1.139 + 0.089;
        const w = 0.063 * sin(t * 11.6 - v * 0.39) + 0.108 * sin(t * 6.2 + v * 0.54);
        const c = j === 1 || j === 5 ? brass : i === 0 || i === 12 ? wine : enamel;
        pt(
          x + u * cos(a) - w * sin(a),
          h - v * (1 - 0.21 * abs(t * 2 - 1)) - 0.054 * sin(t * PI),
          z + u * sin(a) + w * cos(a),
          c,
          0.8 + 0.33 * cos(10 * t),
        );
      }
      if (j) for (let i = 0; i < 12; i++) quad(k + i - 13, k + i, k + i + 1, k + i - 12);
    }
    crest(x + 0.656, h - 0.632, z + 0.211, 0.394);
    for (const t of [0.14, 0.53, 0.99, 1.18]) rod(tip(t), tip(t + 0.072), 0.063, wine);
  }
  pennant(3.69, 4.314, 3.214, -0.026);
  pennant(28.803, 17.314, 3.374, -0.051);

  // Long reflected highlights in the channels. Varying width, submerged
  // tails and short return curls leave patches of quiet, darker melt.
  function eddy(x, z, a, length, w, y, c, bend) {
    const dx = cos(a),
      dz = sin(a);
    pt(x - 0.5 * length * dx, y, z - 0.5 * length * dz, c, 0.56);
    for (let i = 1; i < 5; i++) {
      const t = i / 5,
        k = next();
      const u = (t - 0.5) * length,
        f = sin(PI * t),
        v = bend * f * (0.82 + 0.18 * cos(8 * t));
      const r = w * (0.076 + f * f);
      for (const s of [-1, 1])
        pt(x + u * dx - (v + s * r) * dz, y + 0.014 * f, z + u * dz + (v + s * r) * dx, c, 0.56 + 0.44 * f);
      if (i === 1) tri(k - 1, k + 1, k);
      else quad(k - 2, k - 1, k + 1, k);
    }
    const k = pt(x + 0.5 * length * dx, y, z + 0.5 * length * dz, c, 0.56);
    tri(k - 2, k - 1, k);
  }
  for (const l of vents) {
    const a = Math.atan2(l.dz, l.dx);
    for (let i = 0; i < 4.6 / sqrt(l.k); i++) {
      const t = random(),
        v = (l.a + (l.b - l.a) * t) * jitter(0.82);
      const x = l.x + l.dx * t - v * sin(a),
        z = l.z + l.dz * t + v * cos(a);
      if (open(round(x), round(z)) || distance(x, z, false, 1) < 0.65) continue;
      const dark = random() < 0.36,
        w = range(0.018, 0.055);
      const q = a + jitter(0.32),
        len = range(0.214, 0.941),
        k = jitter(0.129);
      eddy(x, z, q, len, w, -0.199, dark ? 0xe6491a : gold, k);
      if (dark) eddy(x, z + 0.04, q, 0.62 * len, w * 0.37, -0.19, hot, k);
    }
  }

  // Tilted glassy spines and iron-rich nodules grow in small fans. No
  // vertical loose stones on the Strength course or under either trainer.
  function spire(x, z, h, w, a) {
    const side = cos(a),
      forward = sin(a);
    const bottom = next(),
      n = 5;
    for (const [v, r, c] of [
      [-0.12, 1.16, ink],
      [0.33, 1, mulberry],
      [0.73, 0.816, 0x4d334e],
      [0.791, 0.799, 0xd7532f],
      [0.87, 0.697, 0x854052],
    ]) {
      const k = next();
      for (let j = 0; j < n; j++) {
        const u = (tau * j) / n + a,
          dr = w * r;
        pt(
          x + dr * cos(u) + v * h * 0.41 * side,
          h * (v + 0.059 * cos(u)),
          z + dr * sin(u) + v * h * 0.41 * forward,
          j === 1 ? mix(c, russet, 0.29) : c,
          0.84 + 0.27 * cos(u),
        );
      }
      if (k !== bottom) band(k - n, k, n);
    }
    cap(next() - n, pt(x + h * 0.53 * side, h, z + h * 0.53 * forward, 0xff9e4e), n);
  }
  for (const [x, z, a, s] of [
    [7.22, 32.03, 3, 1.07],
    [12.79, 30.64, -0.79, 0.74],
    [11.92, 26.72, 0.18, 0.88],
    [7.98, 21.07, -1.48, 0.71],
    [6.09, 14.67, 0.35, 0.97],
    [2.124, 17.573, 2.19, 0.89],
    [6.85, 6.428, 1.54, 0.61],
    [9.05, 4.554, 2.83, 0.64],
    [12.37, 10.826, 0.91, 0.88],
    [19.38, 13.851, 1.34, 0.65],
    [22.885, 7.137, -1.41, 0.56],
    [28.878, 14.137, -0.334, 1.247],
    [33.107, 23.36, 0.15, 0.77],
    [24.11, 19.43, 2.74, 1.09],
    [24.229, 24.712, -2.88, 0.58],
    [22.056, 30.248, 2.34, 0.68],
    [27.31, 33.814, 0.15, 1.05],
    [14.22, 34.52, 0.68, 1.07],
  ]) {
    for (let j = 0; j < 8; j++) {
      const q = a + jitter(1.375),
        w = range(0.065, 0.182) * s;
      const d = range(0.021, 0.409) * s;
      const u = x - d * sin(a) * cos(q - a + 1.57),
        v = z + d * cos(a) * cos(q - a + 1.57);
      if (open(round(u), round(v))) continue;
      spire(u, v, min(clearance(u, v) + 0.146, s * range(0.492, 1.264)), w, q);
    }
    glow(x, 0.27, z, 1.126, 0.226, 0xff5715);
  }

  // Fractures branching out from the exposed edge of a lava plate.
  // Keep them flush with the playable ground. The deepest narrow seam
  // catches light where the two faces part, then cools into a hairline.
  function fracture(x, z, a, len, w, d) {
    const dx = cos(a),
      dz = sin(a),
      n = 5;
    let branch;
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        k = next(),
        span = w * (1 - 0.91 * t);
      const phase = len * jitter(0.079) * sin(PI * t);
      const u = x + dx * len * t - dz * phase;
      const v = z + dz * len * t + dx * phase;
      const edge = mix(mulberry, tuff, t);
      for (const [r, h, c] of [
        [-1.76, 0.002, tuff],
        [-0.54, 0.023, basalt],
        [-0.26, 0.012, edge],
        [0, 0.014, d > 0 ? mix(hot, tuff, t * 1.45) : mulberry],
        [0.32, 0.015, edge],
        [0.47, 0.029, russet],
        [1.42, 0.004, sienna],
      ]) {
        pt(u - r * span * dz, h, v + r * span * dx, c);
      }
      if (i) for (let j = 0; j < 6; j++) quad(k - 7 + j, k - 6 + j, k + 1 + j, k + j);
      if (i === 2) branch = [u, v];
    }
    if (d > 0) fracture(...branch, a + 0.72, len * 0.51, w * 0.62, d - 1);
  }
  for (const [x, z, a, len] of [
    [7.51, 32.182, -0.31, 1.524],
    [11.53, 28.12, 2.061, 1.182],
    [7.92, 12.49, -0.81, 1.243],
    [11.42, 10.516, -0.995, 1.844],
    [16.19, 8.49, 0.86, 1.528],
    [20.1, 13.486, -1.21, 1.565],
    [25.31, 7.535, 2.25, 1.988],
    [28.53, 12.157, 2.781, 2.243],
    [25.491, 18.617, 1.46, 1.207],
    [32.449, 22.847, 2.714, 2.087],
    [25.569, 24.093, -0.51, 1.769],
    [27.5, 31.82, 3.515, 1.452],
    [4.936, 7.589, -1.121, 1.142],
    [32.73, 5.47, -2.104, 0.936],
  ]) {
    fracture(x, z, a, len, 0.117, 1);
    glow(x, 0.106, z, 1.164, 0.217, 0xff5910);
  }

  // At full portrait FOV the upper corners see a long way past the
  // northern doors. Continue the folded caldera up to the vault, far
  // enough behind the walkable rock for its shadow to miss the routes.
  function vault(x, z, dx, dz, length, peak) {
    const n = Math.ceil(length / 0.74);
    const facets = [];
    for (let j = 0; j <= n; j++) {
      const u = (j * length) / n + jitter(0.244);
      const tilt = 0.68 * sin(0.71 * u) + 0.39 * sin(2.12 * u) + jitter(0.178);
      facets.push({ u, tilt, fold: jitter(0.57), c: mix(0x1e1931, 0x623141, random()) });
    }
    let prev;
    for (const [d, h, k] of [
      [0, -0.079, 0.22],
      [1.38, 0.22, 0.56],
      [2.03, 0.31, 0.58],
      [2.41, 0.34, 0.84],
      [2.69, 0.37, 0.34],
      [3.36, 0.56, 0.46],
      [4.41, 0.82, 0.23],
      [6.97, 1.12, 0.085],
    ]) {
      const a = next();
      for (const { u, tilt, fold, c } of facets) {
        const t = u + tilt * h + 0.11 * sin(1.8 * u + h * 5);
        const r = d + tilt * 0.61 + fold * (1 + 0.33 * sin(h * 6));
        pt(
          x + t * dx + r * dz,
          h * peak + 0.71 * tilt + 0.16 * fold,
          z + t * dz - r * dx,
          c,
          k * (0.87 + 0.26 * fold),
        );
      }
      if (prev !== undefined) {
        for (let j = 0; j < n; j++) quad(prev + j, prev + j + 1, a + j + 1, a + j);
      }
      prev = a;
    }
  }
  vault(-16, -2.62, 1, 0, width + 32, 10.1);
  vault(-2.72, height + 8, 0, -1, height + 19, 6.9);
  vault(width + 1.87, -11, 0, 1, height + 19, 5.4);

  // Amber spill is baked in linear space. Keep the outer banks cool.
  for (let i = 0; i < pos.length; i += 3) {
    const x = pos[i],
      y = pos[i + 1],
      z = pos[i + 2];
    if (y > -0.16) {
      const k = (0.022 + 0.28 * exp(-1.42 * max(0, y))) * heat(x, z);
      rgb[i] += k;
      rgb[i + 1] += k * 0.129;
    }
    for (const l of lamps) {
      if (abs(x - l.x) > l.r || abs(z - l.z) > l.r) continue;
      const d = sq(x - l.x) + sq(z - l.z) + sq(y - l.y);
      if (d >= l.r * l.r) continue;
      const t = sq(1 - d / (l.r * l.r)) / (1 + 2 * d);
      rgb[i] += l.c.r * t;
      rgb[i + 1] += l.c.g * t;
      rgb[i + 2] += l.c.b * t;
    }
    for (let j = i; j < i + 3; j++) rgb[j] = min(2.52, rgb[j]);
  }
  const surface = new T.BufferGeometry();
  surface.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  surface.setIndex(index);
  surface.computeVertexNormals();
  const normals = surface.attributes.normal.array;
  const chunks = new Map();
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i] * 3,
      b = index[i + 1] * 3,
      c = index[i + 2] * 3;
    const x = floor((pos[a] + pos[b] + pos[c] + 1.5) / 15);
    const z = floor((pos[a + 2] + pos[b + 2] + pos[c + 2] + 1.5) / 15);
    const kind = i < bedEnd ? 6 : 0;
    const key = x + 128 * z + 16384 * kind;
    if (!chunks.has(key)) chunks.set(key, { kind, p: [], n: [], c: [], ix: [], ids: new Map() });
    const g = chunks.get(key);
    for (const v of [a, b, c]) {
      if (!g.ids.has(v)) {
        g.ids.set(v, g.p.length / 3);
        g.p.push(pos[v], pos[v + 1], pos[v + 2]);
        g.n.push(normals[v], normals[v + 1], normals[v + 2]);
        g.c.push(rgb[v], rgb[v + 1], rgb[v + 2]);
      }
      g.ix.push(g.ids.get(v));
    }
  }
  const material = new T.MeshLambertMaterial({ vertexColors: true });
  for (const { kind, p, n, c, ix } of chunks.values()) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    g.setAttribute("normal", new T.Float32BufferAttribute(n, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
    g.setIndex(ix);
    const mesh = new T.Mesh(g, material);
    mesh.name = kind ? "Magma Hideout · cinder bed" : "Magma Hideout · basalt and iron";
    mesh.userData.fieldMaterial = kind;
    mesh.castShadow = !kind;
    mesh.receiveShadow = true;
    root.add(mesh);
  }
}
