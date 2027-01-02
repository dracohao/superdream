// Mt. Pyre • the Hall of Returning Light
export const name = "Mt. Pyre 1F";
export const indoor = true;
// Cleanse Tag woman, Pokéfan F, Man. The field supplies their live graphics and poses.
export const actors = { 1: 4, 2: 7, 3: 2 };

export default function mtPyre({ T, root, map, random }) {
  const { PI, sin, cos, exp, hypot, abs, floor, round, min, max } = Math;
  const tau = 2 * PI,
    sides = [-1, 1];
  const between = (a, b) => a + (b - a) * random();
  const pick = (a) => a[floor(a.length * random())];
  const series = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  const clamp = (x) => min(1, max(0, x));
  const falloff = (d) => exp(-d * d);
  const smooth = T.MathUtils.smoothstep;
  const ink = 0x22233d,
    plum = 0x4a3854,
    dusk = 0x535477,
    slate = 0x74789a;
  const jade = 0x225164,
    lagoon = 0x308584,
    patina = 0x6fc5ad;
  const cedar = 0x713139,
    lacquer = 0xbd4333,
    coral = 0xf3623f,
    bark = 0x402539;
  const brass = 0xae6034,
    gold = 0xf7b84d,
    honey = 0xffdf83,
    rice = 0xfff4ca;
  const paints = new Map();
  function color(c) {
    if (c.isColor) return c;
    if (!paints.has(c)) paints.set(c, new T.Color(c));
    return paints.get(c);
  }
  const mix = (a, b, t) => color(a).clone().lerp(color(b), clamp(t));
  const tint = (a, k) => color(a).clone().multiplyScalar(k);
  const ice = tint(0x83faff, 2.35),
    white = tint(0xf2ffff, 2.38);

  // The archive packs vertex colours in linear light. Pool small details by
  // location so an offering and the stele behind it cull as a unit.
  const cells = new Map();
  let P, C, I;
  function cell(x, z) {
    const key = floor((x + 0.5) / 5) + "," + floor((z + 0.5) / 5);
    if (!cells.has(key)) cells.set(key, [[], [], []]);
    const batch = cells.get(key);
    P = batch[0];
    C = batch[1];
    I = batch[2];
  }
  function v(x, y, z, c, k = 1) {
    const p = color(c);
    C.push(p.r * k, p.g * k, p.b * k);
    return P.push(x, y, z) / 3 - 1;
  }
  function quad(a, b, c, d) {
    I.push(a, b, d, d, b, c);
  }
  function strip(a, b, n, closed = true) {
    for (let i = 0; i < n - (closed ? 0 : 1); i++) {
      const j = (i + 1) % n;
      quad(a + i, b + i, b + j, a + j);
    }
  }
  function cap(a, n, center) {
    for (let i = 0; i < n; i++) I.push(a + i, center, a + ((i + 1) % n));
  }

  // Turned profiles. Each course can move sideways, flare, or overhang.
  // Thin chamfers keep the full-width planes out of the corner normals.
  function lathe(x, z, rows, n = 10, ratio = 1, phase = 0) {
    let prev;
    for (const [y, r, c, dx = 0, dz = 0] of rows) {
      if (!r) {
        cap(prev, n, v(x + dx, y, z + dz, c));
        return;
      }
      const a = P.length / 3;
      for (let i = 0; i < n; i++) {
        const t = (tau * i) / n + phase;
        v(x + dx + r * cos(t), y, z + dz + r * ratio * sin(t), c, 0.94 + 0.06 * cos(t - 0.76));
      }
      if (prev !== undefined) strip(prev, a, n);
      prev = a;
    }
  }
  function bud(x, y, z, r, h, c, n = 7, ratio = 1) {
    lathe(
      x,
      z,
      [
        [y - h, 0.19 * r, tint(c, 0.43)],
        [y - 0.23 * h, r, tint(c, 0.81)],
        [y + 0.58 * h, r * 0.8, c],
        [y + h, 0, tint(c, 1.21)],
      ],
      n,
      ratio,
    );
  }
  function block(x, z, w, d, cut, rows) {
    let prev;
    for (const [y, inset, c] of rows) {
      const a = P.length / 3,
        u = w * 0.5 - inset,
        t = d * 0.5 - inset;
      const r = min(u * 0.82, t * 0.82, max(0.002, cut - 0.54 * inset));
      for (const s of [1, -1]) {
        v(x + u * s, y, z + (t - r) * s, c, 1.02);
        v(x + (u - r) * s, y, z + t * s, c);
        v(x - (u - r) * s, y, z + t * s, c, 0.94);
        v(x - u * s, y, z + (t - r) * s, c, 0.89);
      }
      if (prev !== undefined) strip(prev, a, 8);
      prev = a;
    }
    const [h, , c] = rows.at(-1);
    cap(prev, 8, v(x, h, z, c));
  }
  function slab(x, y, z, w, h, d, c, b = min(w, h, d) * 0.19, cut = b * 1.6) {
    block(x, z, w, d, cut, [
      [y, b, tint(c, 0.48)],
      [y + b, 0, tint(c, 0.74)],
      [y + h - b, 0, c],
      [y + h, b, tint(c, 1.14)],
    ]);
  }
  // Parallel-transport the cross section along curved rails, eaves and cords.
  function line(points, r, c, n = 6) {
    let u, prev;
    for (let i = 0; i < points.length; i++) {
      const p = points[i],
        a = points[max(i - 1, 0)],
        b = points[min(i + 1, points.length - 1)];
      const tangent = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
      if (!u) u = abs(tangent.y) > 0.92 ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 1, 0);
      const w = u.clone().cross(tangent).normalize();
      u = tangent.clone().cross(w);
      const base = P.length / 3;
      for (let j = 0; j < n; j++) {
        const f = (j * tau) / n,
          radius = p[3] ?? r,
          l = radius * cos(f),
          m = radius * sin(f);
        v(
          p[0] + l * u.x + m * w.x,
          p[1] + l * u.y + m * w.y,
          p[2] + l * u.z + m * w.z,
          p[4] ?? c,
          0.89 + 0.11 * cos(f),
        );
      }
      if (i) strip(prev, base, n);
      prev = base;
    }
  }
  // Vertical relief with a softly rolled edge, read from the south.
  function seal(x, y, z, w, h, c, n = 14, bulge = 0.012) {
    const a = P.length / 3;
    for (let j = 0; j < n; j++) {
      const t = (j * tau) / n;
      v(x + w * cos(t), y + h * sin(t), z, c, 0.84 + 0.16 * sin(t));
    }
    const k = v(x, y, z + bulge, c, 1.16);
    for (let j = 0; j < n; j++) I.push(a + j, a + ((j + 1) % n), k);
  }

  const graves = [];
  const marker = (x, z) => map.tile(x, z) === 0x2ee || map.tile(x, z) === 0x326;
  for (let z = 0; z < map.height; z++)
    for (let x = 0; x < map.width; x++) if (map.solid(x, z) && marker(x, z)) graves.push([x, z]);
  const stair = map.warps.find((w) => w.to === "24.16" && map.tile(w.x, w.z) === 0x2bc);
  const exits = map.warps.filter((w) => map.tile(w.x, w.z) === 0x206);
  const court = 17.5;
  // The 2F hole returns onto ordinary paving at (20,9). Only the north
  // threshold rises. The two south-facing carpets each span two warps.
  const lamps = [];
  function flame(x, y, z, r) {
    const drift = between(-0.47, 0.47) * r;
    lathe(
      x,
      z,
      [
        [y, r * 0.48, 0x246aff],
        [y + 0.78 * r, r, 0x40caff],
        [y + r * 1.58, r * 0.72, ice, drift],
        [y + r * 2.31, r * 0.4, ice, drift * 0.5],
        [y + 3.54 * r, 0, white, -drift],
      ],
      8,
    );
    seal(x, y + 1.13 * r, z + 0.87 * r, 0.54 * r, 0.97 * r, white, 8, r * 0.21);
    lamps.push([x, y + r, z, r]);
  }
  function votive(x, y, z, h, r) {
    lathe(
      x,
      z,
      [
        [y, 0.84 * r, plum],
        [y + 0.027, 1.33 * r, brass],
        [y + 0.047, 1.35 * r, gold],
        [y + 0.05, 0.87 * r, 0x7581b2],
        [y + h, 0.86 * r, 0xccffff],
        [y + h + 0.012, 0, ice],
      ],
      8,
    );
    flame(x, y + h + 0.01, z, 0.78 * r);
  }
  // Curled blades and petals have a dark root, raised midrib and a
  // thin sunlit tip. Their inclination changes with each whorl.
  function leaf(x, y, z, a, l, h, width, from, to, bow) {
    const dx = cos(a),
      dz = sin(a),
      m = mix(from, to, 0.54);
    const k = v(x, y, z, from, 0.64);
    v(x + 0.48 * l * dx + width * dz, y + 0.46 * h + bow * 0.7, z + 0.48 * l * dz - width * dx, m, 0.94);
    v(x + 0.53 * l * dx, y + 0.57 * h + bow + 0.34 * width, z + 0.53 * l * dz, m, 1.21);
    v(x + 0.47 * l * dx - width * dz, y + 0.42 * h + bow * 0.8, z + 0.47 * l * dz + width * dx, m, 0.83);
    v(x + l * dx, y + h, z + l * dz, to, 1.08);
    I.push(k, k + 2, k + 1, k, k + 3, k + 2, k + 1, k + 2, k + 4, k + 2, k + 3, k + 4);
  }
  function rosette(x, y, z, r, n = 10) {
    const a = random() * tau;
    for (let j = 0; j < n; j++) {
      const t = j / n,
        s = r * between(0.8, 1.12);
      leaf(
        x,
        y,
        z,
        a + j * 2.4,
        s * (1 - 0.64 * t),
        s * (0.14 + t * 0.9),
        s * 0.173,
        0x165453,
        pick([0x9fbf45, 0x63b85e, 0xd0db65, 0x57ba89]),
        s * 0.26,
      );
    }
  }
  function blossom(x, y, z, r, c) {
    const phase = random() * tau;
    for (let i = 0; i < 8; i++) {
      const l = i < 5 ? r : r * 0.64;
      leaf(
        x,
        y,
        z,
        phase + (i * tau) / (i < 5 ? 5 : 3),
        l,
        r * (i < 5 ? 0.38 : 0.75),
        l * 0.45,
        c,
        mix(c, rice, 0.54),
        -l * 0.075,
      );
    }
    bud(x, y + 0.45 * r, z, r * 0.33, r * 0.36, gold, 5);
  }
  function flowers(x, y, z, h, c) {
    lathe(
      x,
      z,
      [
        [y, 0.078, jade],
        [y + 0.046, 0.106, lagoon],
        [y + 0.12, 0.085, patina],
        [y + 0.148, 0.049, jade],
        [y + 0.166, 0.069, gold],
        [y + 0.176, 0, brass],
      ],
      9,
    );
    rosette(x, y + 0.14, z, 0.154, 6);
    for (const s of [-1, 1, 0]) {
      const end = [x + s * 0.115, y + h - abs(s) * 0.079, z + (s === 0 ? -0.026 : 0.029)];
      line([[x, y + 0.16, z], end], 0.008, 0x7a9f46, 4);
      blossom(...end, s === 0 ? 0.096 : 0.078, s < 0 ? rice : c);
    }
  }
  function offering(x, y, z) {
    lathe(
      x,
      z,
      [
        [y, 0.084, cedar],
        [y + 0.043, 0.077, brass],
        [y + 0.074, 0.163, coral],
        [y + 0.095, 0.177, gold],
        [y + 0.104, 0, bark],
      ],
      10,
      0.69,
    );
    for (const s of sides) bud(x + 0.064 * s, y + 0.156, z, 0.062, 0.06, s === 1 ? 0xffbb36 : 0xe94636);
    bud(x, y + 0.215, z - 0.017, 0.06, 0.061, 0xff9031);
    leaf(x, y + 0.268, z, -0.2, 0.095, 0.036, 0.035, lagoon, 0xb8d546, 0.019);
  }

  // A sanded granite tablet with a continuous arched or shouldered crown.
  // Sweep its outline from the back to the gilded face, leaving room on
  // the south lip of the plinth for the family's offerings.
  function tablet(x, z, h, w, kind, stone, high) {
    const profile = [
      [-1, 0],
      [1, 0],
    ];
    if (kind === 0) {
      for (let j = 0; j <= 8; j++) profile.push([cos((j * PI) / 8), h - 0.21 * (1 - sin((j * PI) / 8))]);
    } else if (kind === 1) {
      profile.push(
        [1, h - 0.13],
        [0.86, h - 0.059],
        [0.43, h - 0.027],
        [0, h],
        [-0.43, h - 0.027],
        [-0.86, h - 0.059],
        [-1, h - 0.13],
      );
    } else {
      profile.push(
        [1, h - 0.102],
        [0.81, h - 0.03],
        [0.58, h],
        [-0.58, h],
        [-0.81, h - 0.03],
        [-1, h - 0.102],
      );
    }
    const n = profile.length;
    let prev;
    for (const [depth, inset, c] of [
      [-0.16, 0.048, stone],
      [-0.11, 0, stone],
      [0.086, 0, stone],
      [0.14, 0.039, high],
      [0.144, 0.065, high],
      [0.132, 0.086, tint(stone, 0.63)],
    ]) {
      const a = P.length / 3;
      for (const [u, b] of profile) {
        const t = b / h,
          q = u * (w - inset);
        v(x + q, 0.239 + b + (1 - 2 * t) * inset, z + depth, c, (0.52 + 0.53 * t) * (0.96 + 0.073 * u));
      }
      if (prev !== undefined) strip(a, prev, n);
      else {
        const back = v(x, 0.239 + h * 0.5, z + depth, stone, 0.76);
        cap(a, n, back);
      }
      prev = a;
    }
    const mid = v(x, 0.239 + h * 0.5, z + 0.133, stone, 0.77);
    for (let i = 0; i < n; i++) I.push(prev + i, prev + ((i + 1) % n), mid);
    const cy = 0.239 + h * 0.64,
      r = min(h * 0.173, 0.114);
    if (kind === 0) {
      seal(x, cy, z + 0.14, r, r, brass, 12);
      seal(x, cy, z + 0.144, r * 0.92, r * 0.92, honey, 12);
      seal(x, cy, z + 0.149, r * 0.71, r * 0.71, jade, 12);
      seal(x, cy, z + 0.158, r * 0.42, r * 0.48, patina, 4);
    } else if (kind === 1) {
      // A plum blossom picked out in gold leaf.
      for (let i = 0; i < 5; i++) {
        const a = (i * tau) / 5 + PI / 2;
        seal(x + r * 0.63 * cos(a), cy + r * 0.63 * sin(a), z + 0.139, r * 0.37, r * 0.391, honey, 6);
      }
      seal(x, cy, z + 0.15, r * 0.31, r * 0.31, coral, 7);
    } else {
      seal(x, cy, z + 0.14, r * 0.84, r * 1.21, gold, 4);
      seal(x, cy, z + 0.148, r * 0.63, r * 0.923, plum, 4);
      seal(x, cy, z + 0.156, r * 0.29, r * 0.571, rice, 4);
      for (const s of sides) seal(x + s * r * 0.966, cy, z + 0.14, 0.017, 0.029, honey, 5);
    }
    for (let i = 0; i < 3; i++) {
      const t = 0.239 + h * 0.31 - 0.042 * i;
      if (t > 0.333) seal(x, t, z + 0.137, between(0.048, 0.094), 0.009, ink, 6, 0.004);
    }
    // A red votive cord is only tied to some of the older stones.
    if (h > 0.73 && kind !== 0) {
      const y = 0.239 + h * 0.488;
      line(
        [
          [x - w, y, z],
          [x - w + 0.019, y, z + 0.135],
          [x, y - 0.083, z + 0.166],
          [x + w - 0.019, y, z + 0.135],
          [x + w, y, z],
        ],
        0.021,
        coral,
        5,
      );
      const u = x - 0.125;
      seal(u, y - 0.039, z + 0.18, 0.033, 0.036, gold, 7);
      const a = v(u - 0.033, y - 0.068, z + 0.173, rice);
      v(u - 0.054, y - 0.233, z + 0.191, 0xffb97d);
      v(u + 0.013, y - 0.204, z + 0.197, rice);
      v(u + 0.033, y - 0.068, z + 0.173, rice);
      quad(a, a + 1, a + 2, a + 3);
    }
  }
  for (const [x, z] of graves) {
    cell(x, z);
    const front = !marker(x, z + 1),
      back = !marker(x, z - 1);
    const h = back ? between(0.48, 0.63) : between(0.67, 0.915);
    const stone = pick([0x9290a6, 0x8188a1, 0x76879b, 0x9a92a2, 0x708197]);
    const high = mix(stone, 0xfff5e4, 0.51);
    const w = between(0.26, 0.316),
      u = x + between(-0.027, 0.027);
    block(x, z, 0.89, 0.87, 0.104, [
      [0.001, 0.021, ink],
      [0.054, 0, dusk],
      [0.103, 0.016, slate],
      [0.146, 0.067, high],
      [0.153, 0.078, stone],
    ]);
    block(x, z - 0.038, 0.765, 0.725, 0.073, [
      [0.144, 0.017, plum],
      [0.184, 0, stone],
      [0.221, 0.006, stone],
      [0.253, 0.044, high],
    ]);
    tablet(u, z - 0.127, h, w, floor(random() * 3), stone, high);
    const side = pick(sides),
      p = z + 0.193;
    if (front || random() < 0.44) {
      votive(x + 0.252 * side, 0.249, p, between(0.108, 0.199), 0.057);
      if (random() < 0.27) votive(x + 0.12 * side, 0.249, p + 0.016, 0.108, 0.043);
    }
    if (random() < (front ? 0.68 : 0.36))
      flowers(
        x - 0.149 * side,
        0.249,
        p - 0.012,
        between(0.346, 0.462),
        pick([0xff8462, 0xfa5276, 0xec99e7, rice]),
      );
    else if (random() < 0.76) offering(x - 0.1 * side, 0.249, p);
    else blossom(x - 0.14 * side, 0.257, p, 0.135, 0xff849a);
    if (random() < 0.75) {
      const a = x + 0.339 * side;
      rosette(a, 0.109, z - 0.23, between(0.124, 0.19), 7);
      for (let j = 0; j < 5; j++) {
        const b = a + between(-0.068, 0.065) * side,
          r = between(0.049, 0.093),
          h = between(0.024, 0.056);
        const c = pick([0x538844, 0x92b34a, 0x6a9841]);
        lathe(
          b,
          z - 0.23 + j * 0.108,
          [
            [0.107, r, tint(c, 0.45)],
            [0.156, r * 0.88, c],
            [0.151 + h, 0, c],
          ],
          5,
        );
      }
    }
  }

  // Limestone flags. A soft penumbra falls across the aisle from the tall
  // north light, broken by the ribs of the glass and the rows of stones.
  function pavement(x, z) {
    const spine = x - court + 0.09 * (z - 10);
    const edge = min(abs(x - 17.5), 4);
    const hall = 0.63 * falloff(spine / 1.93) * falloff((z - 8) / 7);
    const bars = 0.12 * cos(spine * 5.38) + 0.085 * cos(spine * 9 + 0.24 * z);
    const pool = falloff((z - 10) / 1.74) * falloff(spine / 2.26);
    const west = falloff((x - 4.3) / 3.4) * falloff((z - 5.58) / 1.56);
    const door = falloff((z - 18.3) / 2.4) * falloff((x - court) / 1.26);
    const fleck = sin(12 * x + cos(8 * z)) * sin(19 * z - 7 * x);
    const wash = 0.5 + 0.19 * sin(3.27 * z + 2.1 * x) + 0.12 * cos(5.9 * x - 3.22 * z) + 0.09 * fleck;
    const c = mix(0x656484, 0x9c96a9, wash);
    c.lerp(color(0xf4cf99), clamp(hall * (0.8 + bars) + west * 0.64 + door * 0.88 + pool * 0.24));
    c.lerp(color(0x5b586f), 0.38 * smooth(z, 12.4, 13) * smooth(edge, 0.41, 1));
    let contact = 1.36;
    for (let i = round(x) - 1; i <= round(x) + 1; i++)
      for (let j = round(z) - 1; j <= round(z) + 1; j++) {
        if (i < 0 || i >= map.width || j < 0 || j >= map.height || map.solid(i, j))
          contact = min(contact, hypot(max(0, abs(i - x) - 0.419), max(0, abs(j - z) - 0.415)));
      }
    const shaft = falloff((x - 10.71 + 0.115 * (z - 4.5)) / 0.983) * falloff((z - 4.75) / 2.36);
    c.lerp(color(0x94c3dd), 0.39 * shaft);
    c.lerp(color(0x302a4d), 0.83 * falloff(contact / 0.21) + 0.13 * falloff(contact / 0.58));
    return c.multiplyScalar(
      0.936 + 0.086 * fleck + 0.28 * pool + 0.24 * west + 0.127 * door + hall * bars + 0.31 * shaft,
    );
  }
  function flags(x0, z0, x1, z1, rows) {
    let lo = z0;
    for (let i = 0; i < rows; i++) {
      const hi = i === rows - 1 ? z1 : z0 + ((z1 - z0) * (i + between(0.87, 1.13))) / rows;
      let left = x0;
      while (left < x1) {
        let right = left + between(0.98, 1.73);
        if (left === x0 && i % 2) right -= 0.5;
        if (right > x1 - 0.54) right = x1;
        cell((left + right) / 2, (lo + hi) / 2);
        const nx = Math.ceil((right - left) * 5),
          nz = Math.ceil((hi - lo) * 5);
        const start = P.length / 3,
          light = between(0.922, 1.052);
        const joint = between(0.014, 0.029);
        for (let j = 0; j <= nz; j++)
          for (let k = 0; k <= nx; k++) {
            const u = left + ((right - left) * k) / nx,
              t = lo + ((hi - lo) * j) / nz;
            const border = j === 0 || k === 0 || j === nz || k === nx;
            const a = k === 0 ? 1 : k === nx ? -1 : 0,
              b = j === 0 ? 1 : j === nz ? -1 : 0;
            const d = joint * (a && b ? 1.78 : 1);
            const x = u + (a ? a * d : between(-0.043, 0.043)),
              z = t + (b ? b * d : between(-0.043, 0.043));
            const index = v(x, -0.004, z, pavement(x, z), light * (border ? 1.02 : 1));
            if (j && k) quad(index - nx - 2, index - 1, index, index - nx - 1);
          }
        // Sloping edges meet exactly on a shared grout line, even at a T joint.
        const border = [];
        for (let k = 0; k < nx; k++) border.push([k, k / nx, 0]);
        for (let j = 0; j < nz; j++) border.push([nx + j * (nx + 1), 1, j / nz]);
        for (let k = nx; k > 0; k--) border.push([nz * (nx + 1) + k, k / nx, 1]);
        for (let j = nz; j > 0; j--) border.push([j * (nx + 1), 0, j / nz]);
        const rim = P.length / 3;
        for (const [, a, b] of border)
          v(
            left + a * (right - left),
            -0.016,
            lo + b * (hi - lo),
            pavement(left + a * (right - left), lo + b * (hi - lo)),
            0.55,
          );
        for (let k = 0; k < border.length; k++) {
          const j = (k + 1) % border.length;
          quad(rim + k, start + border[k][0], start + border[j][0], rim + j);
        }
        left = right;
      }
      lo = hi;
    }
  }
  flags(8.5, 1.5, 21.5, 12.5, 14);
  flags(2.5, 4.5, 8.5, 6.5, 3);
  flags(16.5, 12.5, 18.5, 18.5, 8);
  flags(stair.x - 0.872, 0.5, stair.x + 0.872, 1.5, 1);

  // Flush cloisonné lotus under the skylight, with the two orb colours
  // interlocking at the centre. No step at the inlaid border.
  function ring(x, y, z, r, inner, c, d = c, n = 64) {
    const a = P.length / 3;
    for (const s of [r, inner])
      for (let i = 0; i < n; i++) {
        const t = (i * tau) / n;
        v(x + s * cos(t), y, z + s * sin(t), s === r ? c : d, 0.93 + 0.07 * sin(3 * t));
      }
    strip(a, a + n, n);
  }
  function lotus(x, z) {
    cell(x, z);
    const y = 0.002;
    ring(x, y, z, 1.416, 1.389, brass, gold);
    ring(x, y, z, 1.321, 1.241, jade, lagoon);
    ring(x, y, z, 1.241, 1.214, gold, honey);
    ring(x, y, z, 0.55, 0.48, gold, brass);
    ring(x, y, z, 0.48, 0.428, jade, patina);
    ring(x, y, z, 0.39, 0.038, 0x52b9b4, jade);
    ring(x, y + 0.003, z, 0.328, 0.295, rice, gold);
    for (let j = 0; j < 16; j++) {
      const t = (j * PI) / 8,
        dx = cos(t),
        dz = sin(t);
      const a = P.length / 3;
      for (const [s, w, c] of [
        [0.57, 0.021, gold],
        [0.786, 0.13, brass],
        [0.93, 0.124, gold],
        [j % 2 ? 1.068 : 1.18, 0.005, honey],
      ]) {
        for (const k of [-1, 0, 1])
          v(
            x + dx * s - k * w * dz,
            y,
            z + dz * s + k * w * dx,
            k ? c : j % 2 ? 0x798699 : lagoon,
            k < 0 ? 0.81 : 1.1,
          );
      }
      for (let i = 0; i < 3; i++) strip(a + 3 * i + 3, a + 3 * i, 3, false);
      const u = x + 1.279 * dx,
        b = z + 1.279 * dz;
      bud(u, y + 0.007, b, 0.041, 0.012, honey, 5);
    }
    for (const s of sides) {
      const a = v(x + 0.269 * s, y + 0.005, z, s > 0 ? 0xed6751 : 0x49cdeb);
      for (let j = 1; j < 14; j++) {
        const t = (PI * j) / 14;
        const u = x + 0.269 * cos(t) * s;
        v(u, y + 0.005, z + 0.267 * sin(t) * s, s > 0 ? 0xed6751 : 0x49cdeb);
        v(u, y + 0.005, z + 0.077 * sin(t * 2) * s, s > 0 ? 0xfdb865 : 0x7982d8);
      }
      const end = v(x - 0.269 * s, y + 0.005, z, s > 0 ? 0xed6751 : 0x49cdeb);
      I.push(a, a + 2, a + 1, end, end - 2, end - 1);
      for (let i = a + 1; i < end - 2; i += 2) quad(i, i + 1, i + 3, i + 2);
    }
  }
  lotus(court, 10.04);
  function trim(x, z, w, d, c, y = 0.003) {
    const a = v(x - w * 0.5, y, z - d * 0.5, c, 0.79);
    v(x - w * 0.5, y, z + d * 0.5, c);
    v(x + w * 0.5, y, z + d * 0.5, c, 1.14);
    v(x + w * 0.5, y, z - d * 0.5, c);
    quad(a, a + 1, a + 2, a + 3);
  }
  for (const s of sides) {
    cell(court + s, 15);
    trim(court + s * 0.81, 15.19, 0.093, 5.4, jade);
    trim(court + s * 0.734, 15.19, 0.023, 5.4, gold);
    cell(6, 5.5);
    trim(5.5, 5.5 + s * 0.832, 6, 0.092, jade);
    trim(5.5, 5.5 + s * 0.758, 6, 0.024, gold);
  }
  function carpet(x, z) {
    cell(x, z);
    block(x, z, 1.962, 0.974, 0.072, [
      [0.007, 0, bark],
      [0.019, 0.023, 0xa62636],
      [0.023, 0.042, gold],
      [0.024, 0.073, honey],
      [0.025, 0.089, 0xc92e32],
      [0.026, 0.19, 0xe3412c],
    ]);
    for (const s of sides) {
      for (let i = 0; i < 3; i++) {
        const u = x + s * (0.465 + 0.14 * i);
        const a = v(u, 0.031, z + 0.102, honey);
        v(u + 0.066, 0.031, z, brass);
        v(u, 0.031, z - 0.102, rice);
        v(u - 0.066, 0.031, z, gold);
        quad(a, a + 1, a + 2, a + 3);
      }
      // Two woven tips point outwards, in the actual warp direction.
      for (const b of [-0.035, 0.129]) {
        const a = v(x, 0.031, z + b + 0.12, rice);
        v(x + 0.315 * s, 0.031, z + b - 0.065, honey);
        v(x + 0.315 * s, 0.031, z + b - 0.138, gold);
        v(x, 0.031, z + b + 0.016, honey);
        if (s > 0) quad(a, a + 1, a + 2, a + 3);
        else quad(a, a + 3, a + 2, a + 1);
      }
    }
    for (const s of sides)
      for (const k of [-1, 1]) trim(x + s * 0.744, z + 0.31 * k, 0.171, 0.028, honey, 0.029);
    // Continue past the warp into daylight, below the soles. The open
    // camera edge of each exit has neither a lintel nor a foreground prop.
    for (let j = 0; j < 6; j++) {
      const t = j / 5,
        h = -0.012 - j * 0.174,
        p = z + 0.667 + j * 0.325;
      const c = mix(0xf3d4ad, 0x535582, t);
      block(x, p, 2.02, 0.346, 0.046, [
        [h - 0.226, 0.026, ink],
        [h - 0.058, 0.021, tint(c, 0.51)],
        [h - 0.043, 0, c],
        [h, 0.027, c],
      ]);
      trim(x, p + 0.089, 1.926, 0.026, mix(0xd39265, dusk, t), h + 0.006);
      for (const s of sides) {
        slab(x + 1.129 * s, h - 0.378, p, 0.255, 0.473, 0.368, mix(0x858599, ink, t), 0.034);
        trim(x + s * 0.832, p - 0.037, 0.048, 0.174, mix(brass, dusk, t), h + 0.006);
      }
    }
    for (const s of sides) {
      const u = x + 1.125 * s,
        p = z + 2.334;
      line(
        [
          [u, 0.175, z + 0.539],
          [u, -0.747, p],
        ],
        0.139,
        slate,
        8,
      );
      line(
        [
          [u, 0.29, z + 0.522],
          [u, -0.629, p],
        ],
        0.043,
        gold,
      );
      slab(u, -1.342, p, 0.391, 0.804, 0.39, plum, 0.052);
      slab(u, -0.663, p, 0.438, 0.143, 0.437, 0xb6a5a5, 0.037);
      votive(u, -0.516, p, 0.236, 0.108);
    }
  }
  for (const e of exits) carpet(e.x + 0.5, e.z);

  // Cambered tile roofs, edged in copper. The last few tiles lift on
  // each side, exposing the painted undersides of the rafters.
  function roof(x, y, z, w, depth) {
    const count = 2 * round(w / 0.43);
    function point(u, t) {
      return [
        x + w * 0.5 * u * (1 - 0.133 * t),
        y + 0.097 * t + 0.369 * t * t + (0.12 + w * 0.019) * u ** 4 * (1 - 0.43 * t),
        z - depth * t,
      ];
    }
    for (let j = 0; j < count; j++) {
      const u = (j * 2) / count - 1;
      const a = P.length / 3,
        enamel = pick([0x31516a, 0x386179, 0x32556a, 0x3c6779]);
      for (let k = 0; k <= 4; k++) {
        for (let m = 0; m < 3; m++) {
          const p = point(u + m / count, k / 4);
          v(p[0], p[1] - (m === 1 ? 0.043 : 0), p[2], enamel, (m === 1 ? 0.74 : 1.02) * (1 - k * 0.097));
        }
        if (k) strip(a + k * 3, a + (k - 1) * 3, 3, false);
      }
      const p = point(u, 0);
      line(
        series(5, (k) => point(u, k / 4)),
        0.034,
        0x729899,
        5,
      );
      seal(p[0], p[1] - 0.021, z + 0.023, 0.057, 0.057, brass, 8, 0.032);
      seal(p[0], p[1] - 0.02, z + 0.048, 0.034, 0.034, honey, 7);
    }
    for (const [h, r, c] of [
      [-0.159, 0.115, cedar],
      [-0.086, 0.066, gold],
      [0, 0.065, jade],
    ]) {
      line(
        series(count + 1, (j) => [
          x + w * (j / count - 0.5),
          point((2 * j) / count - 1, 0)[1] + h,
          z - 0.056,
        ]),
        r,
        c,
      );
    }
    line(
      series(count + 1, (j) => point((j * 2) / count - 1, 1)),
      0.111,
      jade,
      8,
    );
    for (const s of sides) {
      const p = point(s, 0);
      line(
        [
          point(s, 1),
          point(s, 0.5),
          p,
          [p[0] + s * 0.109, p[1] + 0.135, z + 0.034, 0.036],
          [p[0] + s * 0.119, p[1] + 0.234, z + 0.043, 0.009],
        ],
        0.071,
        gold,
        7,
      );
    }
  }
  function pillar(x, z, h) {
    cell(x, z);
    slab(x, -0.335, z, 0.596, 0.615, 0.59, dusk, 0.066);
    lathe(
      x,
      z,
      [
        [0.195, 0.291, ink],
        [0.289, 0.302, slate],
        [0.432, 0.244, 0xb7b1ad],
        [0.449, 0.253, plum],
        [0.497, 0.232, brass],
        [0.539, 0.21, gold],
        [0.569, 0.187, bark],
        [0.72, 0.189, cedar],
        [h * 0.62, 0.167, lacquer],
        [h - 0.576, 0.185, cedar],
        [h - 0.518, 0.225, gold],
        [h - 0.452, 0.232, brass],
        [h - 0.389, 0.225, bark],
        [h - 0.28, 0.287, lacquer],
        [h - 0.253, 0, cedar],
      ],
      12,
    );
    slab(x, h - 0.321, z, 0.664, 0.231, 0.585, bark, 0.043);
    for (const s of sides) {
      line(
        [
          [x + s * 0.12, h - 0.628, z],
          [x + s * 0.27, h - 0.419, z],
          [x + s * 0.5, h - 0.228, z],
        ],
        0.074,
        lacquer,
      );
      bud(x + s * 0.217, h - 0.238, z + 0.276, 0.06, 0.068, gold);
    }
  }
  function bell(x, y, z, size) {
    const r = size;
    lathe(
      x,
      z,
      [
        [y - r * 0.59, r * 0.8, brass],
        [y - r * 0.45, r * 0.89, honey],
        [y - r * 0.22, r * 0.59, brass],
        [y + r * 0.47, r * 0.5, gold],
        [y + r * 0.74, 0, honey],
      ],
      9,
    );
    bud(x, y - 0.67 * r, z, r * 0.27, r * 0.27, gold);
    line(
      [
        [x, y - r * 0.82, z],
        [x, y - 1.54 * r, z, 0.185 * r],
        [x + 0.19 * r, y - 2.47 * r, z + 0.036, 0.42 * r],
      ],
      0.012,
      coral,
      6,
    );
  }
  function festoon(x, z, y, w, drop) {
    const point = (t) => [x + t * w * 0.5, y - drop * (1 - t * t), z + 0.09 * (1 - t * t)];
    const cord = series(27, (j) => point(j / 13 - 1));
    line(cord, 0.043, brass);
    line(
      cord.map(([x, y, z]) => [x, y + 0.022, z + 0.022]),
      0.023,
      honey,
      5,
    );
    for (const t of [-0.72, -0.36, 0.36, 0.72]) {
      const [a, b, c] = point(t);
      bud(a, b, c, 0.055, 0.067, lacquer);
      const p = P.length / 3;
      for (const [dx, dy] of [
        [0, 0],
        [-0.049, -0.116],
        [0.056, -0.126],
        [-0.012, -0.242],
        [0.058, -0.268],
        [0.003, -0.39],
      ]) {
        for (const s of sides) v(a + 0.052 * s + dx, b + dy, c + 0.022 - 0.128 * dy, rice, 1 + dy * 0.43);
      }
      for (let i = 0; i < 5; i++) strip(p + 2 * i, p + 2 * i + 2, 2, false);
    }
    bell(...point(0), 0.109);
  }
  // The skylight is built up in separate layers of coloured glass, chased
  // metal and timber. A smaller companion light overlooks the outside stair.
  const glass = new Map();
  function lightwell(x, z, w, h) {
    cell(x, z);
    const r = w * 0.5,
      mid = h * 0.526,
      ry = h * 0.426,
      rx = r * 0.765,
      morning = x !== court;
    slab(x, -0.69, z - 0.66, w + 0.115, h + 0.734, 0.88, ink, 0.096);
    const offset = P.length / 3;
    for (let i = 0; i <= 12; i++)
      for (let j = 0; j <= 24; j++) {
        const u = j / 12 - 1,
          t = i / 12;
        const edge = clamp((abs(u) - 0.65) / 0.35);
        const sky = mix(morning ? 0xffb575 : 0xb4f2f9, morning ? 0xca7285 : 0x237ba3, smooth(t, 0.38, 0.77));
        sky.lerp(color(0x303e80), smooth(t, 0.72, 1));
        sky.lerp(color(0x288092), edge * 0.82);
        const k = v(x + u * r, h * t, z - 0.191, sky, 1.06 + falloff(u * 2.6) * 0.76);
        if (i && j) quad(k - 26, k - 25, k, k - 1);
      }
    // Long panes of amber and sea glass radiate from the lunar bezel.
    // Keep the lower half unbroken where the lotus crosses the ridges.
    if (!morning)
      for (let i = 0; i < 11; i++) {
        const a = (i * PI) / 10;
        const pane = (t, r, c) => v(x + rx * r * cos(t), h * 0.596 + ry * r * sin(t), z - 0.187, c);
        const k = pane(a, 0.29, 0xffde92);
        pane(a - 0.087, 0.379, 0x6fcecb);
        pane(a, i % 2 ? 0.53 : 0.716, 0xace8ed);
        pane(a + 0.087, 0.379, 0x518aaa);
        quad(k, k + 1, k + 2, k + 3);
      }
    // The two windows show the peak in dawn and moonlight.
    for (const [a, c] of [
      [0.307, morning ? brass : lagoon],
      [0.286, morning ? gold : patina],
      [0.245, morning ? tint(0xffe896, 1.82) : white],
    ])
      seal(x, h * 0.596, z - 0.144 - a * 0.127, rx * a, ry * a, c, 36, 0.002);
    for (let j = 0; j < 3; j++) {
      const stride = j ? 2 : 3;
      for (let k = 0; k <= 52; k++) {
        const u = k / 26 - 1;
        const peak = morning
          ? 0.19 * falloff((u - 0.31) / 0.27) + 0.13 * falloff((u + 0.17) / 0.34)
          : 0.12 * falloff((u - 0.36) / 0.23) + 0.21 * falloff((u + 0.18) / 0.23);
        const altitude = 0.308 + peak - 0.067 * j + 0.054 * cos(14 * u - 2 * j) + 0.011 * sin(39 * u + j);
        const p = x + u * r,
          q = z - 0.137 + j * 0.033;
        const b = v(p, 0.32, q, 0x93d7c4);
        if (!j) {
          const snow = 0.008 + smooth(altitude, 0.33, 0.49) * (0.047 + 0.024 * cos(k * 2.32));
          v(p, h * (altitude - snow), q, 0x48779a);
        }
        v(p, h * altitude, q, [0xffefcc, 0x358c9e, 0x235b79][j], 1.14);
        if (k) for (let i = b; i < b + stride - 1; i++) quad(i - stride, i, i + 1, i + 1 - stride);
      }
      for (let k = 0; k < 4; k++)
        seal(
          x + between(-0.72, 0.72) * r,
          h * between(0.23, 0.42),
          z - 0.118 + 0.033 * j,
          between(0.086, 0.245) * r,
          0.026,
          tint(0xe1ffff, 1.49),
          12,
          0.007,
        );
    }
    glass.set(P, [offset, P.length / 3]);
    for (const s of sides)
      for (const t of [0.74, 0.837, 0.932]) {
        slab(x + s * r * t, 0.17, z - 0.01, 0.077, h - 0.23, 0.095, t > 0.8 ? cedar : brass, 0.015);
      }
    for (let k = 1; k < 8; k++)
      for (const s of sides)
        slab(x + s * r * 0.873, (k * h) / 8, z + 0.028, r * 0.244, 0.051, 0.072, bark, 0.012);
    for (const [radius, depth, thick, c] of [
      [1.022, 0, 0.096, bark],
      [0.984, 0.05, 0.061, coral],
      [0.942, 0.065, 0.028, honey],
      [0.826, 0.034, 0.033, brass],
    ]) {
      line(
        series(65, (j) => [
          x + rx * radius * cos((tau * j) / 64),
          mid + ry * radius * sin((tau * j) / 64),
          z + depth,
        ]),
        thick,
        c,
        8,
      );
    }
    for (let j = 0; j < 32; j++) {
      const t = (j * PI) / 16;
      const p = (b) => [x + rx * b * cos(t), mid + ry * b * sin(t), z + 0.058];
      line([p(0.82), p(0.942)], j % 4 === 0 ? 0.032 : 0.019, brass, 5);
      if (!(j % 4)) bud(...p(0.887), 0.088, 0.112, j % 8 === 0 ? coral : ice, 8);
    }
    // Lotus tracery. Each petal runs down to a single socket on the sill.
    for (const s of sides)
      for (let j = 0; j < 3; j++) {
        line(
          series(17, (k) => {
            const t = k / 16;
            const u = 0.178 * sin(t * PI) * (j + 1) + 0.163 * j * t;
            return [x + s * rx * u, mid + ry * (-0.844 + t * (0.784 - 0.087 * j)), z + 0.03];
          }),
          0.026,
          brass,
        );
        if (j)
          line(
            [
              [x + s * 0.058, mid - ry * 0.844, z + 0.06],
              [x + s * rx * 0.115 * j, mid - ry * 0.48, z + 0.065],
              [x + s * rx * 0.163 * j, mid - ry * (0.06 + 0.087 * j), z + 0.06],
            ],
            0.029,
            gold,
          );
      }
    for (const [y, d, c] of [
      [-0.58, 0.87, dusk],
      [0.23, 0.105, brass],
      [0.31, 0.18, cedar],
      [0.47, 0.068, gold],
    ])
      slab(x, y, z - 0.045, w, d, 0.63, c, 0.019);
    for (const s of sides) {
      pillar(x + s * r, z + 0.027, h);
      for (let i = 0; i < 3; i++) {
        const u = x + s * (r - 0.52 - i * 0.236);
        votive(u, 0.535, z + 0.1, 0.172 + (2 - i) * 0.071, 0.072);
      }
    }
    cell(x, z);
    roof(x, h, z + 0.55, w + 0.83, 1.62);
  }
  lightwell(court, 1.059, 8, 5.6);
  lightwell(5.5, 4.093, 5.59, 3.83);

  // 2F. The steps begin *behind* the warp, between a pair of stone cheeks.
  // Successively darker treads carry the eye into the upper storey.
  function ascent(x, z) {
    cell(x, z);
    slab(x, -0.4, z - 3.04, 4.92, 4.17, 0.4, 0x171930, 0.071);
    for (let j = 0; j < 10; j++) {
      const p = z - 0.545 - 0.246 * j,
        h = 0.171 * j;
      const c = mix(0xdad1bc, 0x242341, j * 0.113);
      slab(x, h - 0.19, p, 1.66, 0.213, 0.275, c, 0.026);
      slab(x, h - 0.041, p + 0.117, 1.61, 0.05, 0.055, mix(honey, plum, j * 0.122), 0.011);
    }
    for (const s of sides) {
      slab(x + s * 1.658, -0.61, z - 1.157, 1.668, 4.183, 3.055, plum, 0.112);
      for (let i = 0; i < 7; i++) {
        const a = x + s * (0.881 + i * 0.231);
        slab(a, 0.354, z + 0.39, 0.151, 2.666, 0.13, i % 2 === 0 ? cedar : jade, 0.031);
        slab(a, 0.611, z + 0.462, 0.032, 2.17, 0.04, i % 2 === 0 ? gold : lagoon, 0.006);
      }
      slab(x + s * 1.67, 0.06, z + 0.291, 1.64, 0.453, 0.371, slate, 0.06);
      pillar(x + 1.17 * s, z + 0.15, 3.42);
      cell(x, z);
      line(
        [
          [x + 0.831 * s, 0.14, z + 0.291],
          [x + 0.831 * s, 0.55, z - 0.44],
          [x + 0.831 * s, 1.94, z - 2.46],
        ],
        0.104,
        slate,
        8,
      );
      slab(x + 1.64 * s, 2.95, z + 0.182, 1.69, 0.38, 0.47, cedar, 0.062);
      rosette(x + 1.87 * s, 0.503, z + 0.388, 0.277);
      const post = x + 0.732 * s;
      slab(post, -0.096, z + 0.227, 0.313, 0.497, 0.393, jade, 0.047);
      slab(post, 0.37, z + 0.227, 0.361, 0.124, 0.453, gold, 0.027);
      votive(post, 0.484, z + 0.276, 0.297, 0.116);
    }
    slab(x, 2.932, z + 0.128, 4.95, 0.577, 0.482, bark, 0.066);
    slab(x, 3.05, z + 0.319, 4.95, 0.312, 0.18, lacquer, 0.045);
    roof(x, 3.599, z + 0.721, 5.21, 2.946);
    festoon(x, z + 0.334, 3.083, 2.376, 0.254);
    for (const [r, c] of [
      [0.335, bark],
      [0.295, gold],
      [0.26, jade],
      [0.146, honey],
      [0.096, ice],
    ])
      seal(x, 3.166, z + 0.59 - r * 0.39, r, r, c, 16, 0.014);
  }
  ascent(stair.x, stair.z);

  // Cutaway masonry. Caps on the south side stay below an ankle, even on
  // the lip immediately in front of the narrow western passage.
  function skirt(x, z, w, d) {
    cell(x, z);
    block(x, z, w, d, 0.19, [
      [-1.55, 0.318, 0x11152e],
      [-1.15, 0.096, 0x24203b],
      [-0.588, 0.094, ink],
      [-0.509, 0, jade],
      [-0.348, 0, plum],
      [-0.218, 0.056, 0x68637b],
      [-0.032, 0.021, dusk],
    ]);
  }
  skirt(15, 7.008, 13.09, 11.091);
  skirt(5.552, 5.5, 6.184, 2.089);
  skirt(court, 15.4, 2.075, 6.194);
  function edge(x, z, dx, dz, high) {
    const len = hypot(dx, dz),
      n = Math.ceil(len / 1.36);
    for (let i = 0; i < n; i++) {
      const a = x + (dx * (i + 0.5)) / n,
        b = z + (dz * (i + 0.5)) / n;
      cell(a, b);
      const w = dx ? len / n + 0.009 : 0.316,
        d = dz ? len / n + 0.009 : 0.316;
      const h = high ? 0.325 : 0.084;
      slab(a, -1.025, b, w, 1 + h, d, plum, 0.048, 0.059);
      slab(a, h - 0.147, b, w + 0.032, 0.145, d + 0.032, 0x696787, 0.032);
      slab(a, h - 0.022, b, w + 0.043, 0.065, d + 0.043, 0xb0acb4, 0.014);
      if (high) {
        slab(a, 0.398, b, 0.13, 0.21, d, jade, 0.021);
        slab(a, 0.593, b, 0.196, 0.093, d + 0.014, brass, 0.021);
        slab(a, 0.674, b, 0.21, 0.064, d + 0.022, gold, 0.016);
        for (const s of sides)
          lathe(
            a,
            b + s * d * 0.25,
            [
              [0.382, 0.076, brass],
              [0.482, 0.057, lacquer],
              [0.636, 0.061, cedar],
            ],
            7,
          );
      }
    }
  }
  edge(8.326, 1.35, 0, 3.176, true);
  edge(2.311, 4.42, 0, 2.142, true);
  edge(8.325, 6.54, 0, 6.07, true);
  edge(21.69, 1.268, 0, 11.346, true);
  edge(4.59, 6.691, 3.93, 0, false);
  edge(8.21, 12.68, 8.26, 0, false);
  edge(18.525, 12.68, 3.29, 0, false);

  // Lantern houses. Concave hip roofs rise at the four corners. Openings
  // glow through stone stiles, with a split flame visible in the front.
  function lantern(x, y, z, s) {
    cell(x, z);
    const h = (t) => y + s * t;
    slab(x, h(-0.18), z, 0.76 * s, 0.352 * s, 0.76 * s, dusk, 0.057 * s);
    lathe(
      x,
      z,
      [
        [h(0.102), s * 0.367, ink],
        [h(0.21), s * 0.364, slate],
        [h(0.287), s * 0.212, 0xb3ada8],
        [h(0.339), s * 0.221, dusk],
        [h(0.412), s * 0.164, plum],
        [h(0.82), s * 0.144, slate],
        [h(0.873), s * 0.236, jade],
        [h(0.934), s * 0.282, brass],
      ],
      8,
      1,
      PI / 8,
    );
    slab(x, h(0.912), z, 0.715 * s, 0.145 * s, 0.715 * s, 0x77869b, 0.027 * s);
    slab(x, h(1.036), z, 0.571 * s, 0.064 * s, 0.567 * s, gold, 0.013 * s);
    slab(x, h(1.093), z - 0.078 * s, 0.398 * s, 0.435 * s, 0.24 * s, ice, 0.041 * s);
    for (const a of sides)
      for (const b of sides)
        slab(
          x + a * 0.219 * s,
          h(1.078),
          z + b * 0.209 * s,
          0.078 * s,
          0.529 * s,
          0.078 * s,
          0x293853,
          0.014 * s,
        );
    flame(x, h(1.08), z + s * 0.148, s * 0.119);
    slab(x, h(1.511), z, 0.615 * s, 0.123 * s, 0.61 * s, brass, 0.022 * s);
    let prev;
    for (const [t, r, lift, c] of [
      [1.57, 0.524, 0.114, jade],
      [1.633, 0.529, 0.112, patina],
      [1.683, 0.436, 0.068, 0x48788a],
      [1.773, 0.323, 0.045, 0x28455f],
      [1.952, 0.157, 0.016, 0x435877],
      [1.965, 0.087, 0, 0x80a0a5],
    ]) {
      const a = P.length / 3;
      for (let j = 0; j < 16; j++) {
        const u = cos((j * PI) / 8),
          b = sin((j * PI) / 8),
          w = (r * s) / max(abs(u), abs(b));
        v(x + w * u, h(t + lift * (2 * u * b) ** 4), z + w * b, c, 0.92 + 0.08 * u);
      }
      if (prev !== undefined) strip(prev, a, 16);
      prev = a;
    }
    lathe(
      x,
      z,
      [
        [h(1.95), s * 0.129, brass],
        [h(2.024), s * 0.097, gold],
        [h(2.117), s * 0.142, brass],
        [h(2.227), s * 0.083, gold],
        [h(2.345), 0, honey],
      ],
      9,
    );
  }

  function stone(x, y, z, r, h, c) {
    const n = 7,
      phase = tau * random();
    const shape = series(n, () => between(0.83, 1.14)),
      lean = between(-0.23, 0.23);
    let prev;
    for (const [t, w, l] of [
      [-0.84, 0.839, 0.23],
      [0.47, 1, 0.55],
      [0.933, 0.682, 1.04],
    ]) {
      const a = P.length / 3;
      for (let i = 0; i < n; i++) {
        const ang = phase + (i * tau) / n,
          k = r * w * shape[i];
        v(
          x + cos(ang) * k + t * r * lean,
          y + h * (t + between(-0.077, 0.068)),
          z + sin(ang) * k * 0.791,
          c,
          l * between(0.82, 1.13),
        );
      }
      if (prev !== undefined) strip(prev, a, n);
      prev = a;
    }
    cap(prev, n, v(x + r * lean, y + h, z, c, 1.16));
  }
  function garden(x, y, z, size) {
    cell(x, z);
    stone(x, y - 0.384 * size, z, size * 1.086, 0.473 * size, pick([0x384157, 0x324355, 0x35534f]));
    const phase = tau * random();
    for (let j = 0; j < 4; j++) {
      const a = j * 2.4 + phase,
        d = size * between(0.42, 0.78);
      const u = x + d * cos(a),
        t = z + 0.814 * d * sin(a);
      rosette(u, y - 0.042 * size, t, size * between(0.339, 0.662), 6);
      if (j === 1 && random() < 0.81)
        blossom(u, y + 0.123 * size, t, size * 0.177, pick([coral, 0xe58dde, rice]));
    }
    rosette(x, y, z, size * between(0.583, 0.931), 9);
  }
  // Two quiet pools set below the bridge. Irregular broken reflections
  // continue all the way to the dark stone lip around each one.
  function pool(side) {
    const x = court + side * 2.69,
      z = 15.617;
    cell(x, z);
    const nx = 18,
      nz = 31,
      a = P.length / 3;
    for (let j = 0; j <= nz; j++)
      for (let i = 0; i <= nx; i++) {
        const d = i / nx,
          t = j / nz;
        const u = court + side * (0.995 + d * (3.5 - 0.56 * (2 * t - 1) ** 4 + 0.12 * sin(17 * t)));
        const b = 12.438 + (6.51 + 0.29 * sin(d * 5)) * t;
        const dist = min(d, 1 - d, t, 1 - t);
        const ripple = sin(5 * u + 21 * b) * sin(12 * b - 2 * u);
        const c = mix(0x121d3a, 0x237381, smooth(dist, 0, 0.37) * (0.82 + 0.17 * ripple));
        const glow = (falloff((b - 13.36) * 1.22) + falloff((b - 17.65) * 1.22)) * falloff((d - 0.27) * 3);
        const k = v(u, -0.392 + 0.01 * ripple, b, c.lerp(color(0x4399b5), glow * 0.83));
        if (i && j) {
          if (side === 1) quad(k - nx - 2, k - 1, k, k - nx - 1);
          else quad(k - nx - 2, k - nx - 1, k, k - 1);
        }
      }
    for (let i = 0; i < 77; i++) {
      const u = x + between(-1.14, 1.153),
        b = z + between(-2.78, 2.862);
      trim(
        u,
        b,
        between(0.063, 0.5),
        between(0.009, 0.029),
        pick([0x407786, 0x709c9e, 0x6495a6, 0x93dbd0]),
        -0.372,
      );
    }
    for (let i = 0; i < 7; i++) {
      const u = x + side * between(-0.62, 0.775),
        b = z + between(-2.48, 2.523),
        r = between(0.138, 0.298);
      const start = P.length / 3;
      for (let j = 0; j <= 10; j++) {
        const t = j * 0.571 + i * 4.5;
        v(u + r * cos(t), -0.342 + 0.017 * cos(t * 3), b + r * sin(t), 0x63a266, 0.934 + 0.139 * sin(t));
      }
      const k = v(u, -0.366, b, 0x236551);
      for (let j = 0; j < 10; j++) I.push(start + j, k, start + j + 1);
      if (i < 3) blossom(u, -0.331, b, r * 0.75, i === 0 ? rice : 0xff8c9d);
    }
    for (let j = 0; j < 10; j++) {
      const b = 12.94 + j * 0.649;
      garden(x + side * between(1.21, 1.625), between(-0.48, -0.21), b, between(0.48, 0.738));
    }
    for (let j = 0; j < 4; j++) garden(x + side * (0.79 - j * 0.513), -0.382, 18.957, 0.46);
  }
  for (const s of sides) {
    pool(s);
    const x = court + s * 1.316;
    cell(x, 15.55);
    slab(x, -0.7, 15.531, 0.45, 0.837, 6.176, dusk, 0.059);
    for (let k = 0; k < 9; k++) {
      const b = 14.064 + k * 0.379,
        h = 0.612 + 0.15 * sin((k * PI) / 8);
      slab(x, 0.133, b, 0.117, h - 0.159, 0.117, cedar, 0.019);
      slab(x, h - 0.222, b, 0.143, 0.069, 0.143, gold, 0.013);
    }
    for (const [offset, r, c] of [
      [-0.244, 0.047, cedar],
      [-0.032, 0.092, lacquer],
      [0.026, 0.05, coral],
    ]) {
      line(
        series(16, (i) => [x, 0.617 + 0.15 * sin((i * PI) / 15) + offset, 13.786 + i * 0.256]),
        r,
        c,
        8,
      );
    }
    for (const z of [13.719, 17.747]) {
      slab(x, -0.526, z, 0.786, 0.711, 0.786, slate, 0.068);
      lantern(x, 0.172, z, z < 15 ? 0.794 : 0.918);
      garden(x + s * 0.624, -0.226, z, 0.517);
    }
    garden(x, -0.084, 18.54, 0.441);
    garden(x + s * 0.217, -0.036, 12.865, 0.477);
  }
  for (const [x, z, s] of [
    [2.194, 5.636, 0.813],
    [5.233, 7.233, 0.548],
    [8.144, 8.253, 0.736],
    [8.112, 11.41, 0.779],
    [21.949, 5.36, 0.83],
    [21.958, 10.778, 0.836],
    [15.919, 12.99, 0.53],
    [19.168, 12.99, 0.53],
  ]) {
    garden(x, -0.065, z, 0.551);
    lantern(x, -0.009, z, s);
  }
  for (const [x, z, dx, dz, n] of [
    [8.232, 12.995, 0.709, 0, 11],
    [19.035, 12.967, 0.734, 0, 5],
    [22.153, 1.612, 0, 0.711, 16],
    [7.891, 6.934, 0, 0.736, 9],
    [5.246, 6.982, 0.674, 0, 4],
    [2.127, 3.65, 0, 0.689, 4],
    [8.053, 1.51, 0, 0.719, 4],
  ]) {
    for (let i = 0; i < n; i++)
      garden(x + dx * i, between(-0.267, -0.049), z + dz * i, between(0.403, 0.573));
  }

  // Wisteria trails down the sheltered ends of the eaves. Keep it high
  // above the old woman's position at the east end of the gallery.
  function vine(x, y, z, side) {
    cell(x, z);
    const bough = series(10, (i) => [
      x + side * i * 0.216,
      y + 0.16 * cos(i * 0.74),
      z + 0.101 * sin(i * 0.844),
      0.044 * (1 - i * 0.078),
    ]);
    line(bough, 0.043, bark);
    for (let i = 0; i < 9; i++) {
      const [u, h, b] = bough[i],
        l = between(0.36, 1.126) * (1 - i * 0.047);
      for (let j = 0; j < 7; j++) {
        const t = j / 7;
        leaf(
          u,
          h,
          b,
          j * 2.4,
          0.25,
          between(-0.23, 0.16),
          0.085,
          0x214d48,
          pick([0x70a43b, 0xb8cf53, 0x499963]),
          0.09,
        );
        if (i % 3 !== 1)
          bud(
            u + 0.049 * sin(j * 2.3),
            h - t * l,
            b + 0.061 * cos(j * 2.3),
            0.108 * (1 - t * 0.67),
            l * 0.169,
            mix(0x9568bc, 0xffc7ed, t),
            5,
          );
      }
    }
  }
  for (const s of sides) {
    vine(court + 3.98 * s, 5.371, 1.674, -s);
    vine(5.5 + 2.75 * s, 3.636, 4.63, -s);
  }
  // Petal drifts gather against the plinths, with just a few strays in
  // the open corridors. No pattern is drawn at an actor's feet.
  for (let i = 0; i < 82; i++) {
    const [x, z] = pick(graves);
    const a = random() * tau;
    for (let j = 0; j < 6; j++) {
      const u = x + 0.643 * cos(a) + between(-0.427, 0.427);
      const b = z + 0.643 * sin(a) + between(-0.279, 0.279);
      if (u < 2.54 || b < 1.65 || b > 12.453 || u > 21.45 || map.solid(round(u), round(b))) continue;
      if (hypot(u - court, b - 10.04) < 1.43) continue;
      cell(u, b);
      leaf(
        u,
        0.004,
        b,
        random() * tau,
        between(0.043, 0.103),
        0.008,
        0.025,
        pick([0xe96579, 0xca6896, 0xf0a969]),
        pick([0xffbdc4, 0xffdf98, rice]),
        0.009,
      );
    }
  }
  // Amber dust suspended in the shaft, with a blue spark or two rising
  // off the votives. The lights themselves travel as vertex irradiance.
  function glint(x, y, z, r, c) {
    const a = v(x, y, z + 0.007, white);
    for (let i = 0; i < 8; i++) {
      const l = (i % 2 ? 0.22 : 1) * r;
      v(x + l * cos((i * PI) / 4), y + 1.23 * l * sin((i * PI) / 4), z - 0.64 * l * sin((i * PI) / 4), c);
      I.push(a, a + 1 + i, a + 1 + ((i + 1) % 8));
    }
  }
  for (let j = 0; j < 70; j++) {
    const x = court + between(-1.82, 1.82),
      z = between(2.2, 11.89);
    const y = between(0.479, 3.27);
    // Nest the sparks between the sightlines up each lane, outside
    // the Pokéfan's silhouette when spoken to from the south.
    if (abs(x - round(x)) < 0.305 || (abs(x - 17) < 0.68 && z > 7.5)) continue;
    cell(x, z);
    glint(x, y, z, between(0.011, 0.036), j % 2 ? honey : rice);
  }
  for (const [x, y, z, r] of lamps) {
    // Keep the sparks on the descending stair in the carpet's draw.
    cell(x, min(z, map.height - 1));
    for (let j = 0; j < 2; j++)
      glint(x + between(-1, 1) * r * 1.41, y + r * between(3.18, 6.72), z, r * between(0.211, 0.42), ice);
  }

  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.81, side: T.DoubleSide });
  for (const [key, [positions, colors, indices]] of cells) {
    if (!indices.length) continue;
    for (const [x, y, z, r] of lamps) {
      const radius = r * 10.5,
        inv = 1 / (radius * radius);
      for (let j = 0; j < positions.length; j += 3) {
        const dx = positions[j] - x;
        if (abs(dx) >= radius) continue;
        const dy = positions[j + 1] - y,
          dz = positions[j + 2] - z;
        const d = (dx * dx + dy * dy + dz * dz) * inv;
        if (d >= 1) continue;
        const f = (1 - d) ** 3 / (1 + 16 * d);
        colors[j] += 0.093 * f;
        colors[j + 1] += 0.686 * f;
        colors[j + 2] += 1.64 * f;
      }
    }
    const geometry = new T.BufferGeometry();
    geometry.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    // Frosted glass faces away from the key. Bake the transmitted
    // colours against the sky fill so the leadwork can cast shadows
    // on the sill without breaking up the luminous sky behind it.
    if (glass.has(positions)) {
      const [start, end] = glass.get(positions);
      const { normal, color } = geometry.attributes;
      for (let i = start; i < end; i++) {
        normal.setXYZ(i, -0.384, 0, 0.92334);
        color.setXYZ(i, color.getX(i) * 1.96, color.getY(i) * 1.74, color.getZ(i) * 1.12);
      }
    }
    const mesh = new T.Mesh(geometry, material);
    mesh.name = "Mt. Pyre " + key;
    mesh.castShadow = mesh.receiveShadow = true;
    root.add(mesh);
  }
}
