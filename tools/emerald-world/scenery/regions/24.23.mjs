// Aqua Hideout 1F • Lilycove tide lock
export const name = "Aqua Hideout · 1F";
export const indoor = true;
// HideoutEntranceGrunt1, HideoutEntranceGrunt2, Grunt1. The live gfx 117
// and all three hide flags belong to the field. The sub is on B2F.
export const actors = { 1: 3, 2: 3, 3: 3 };

export default function tideLock({ T, root, map, random }) {
  const { tile, solid, warps, width, height } = map;
  const { PI, cos, sin, floor, round, exp, hypot, min, max, abs } = Math;
  const { smoothstep: smooth, lerp } = T.MathUtils;
  const tau = PI * 2,
    signs = [-1, 1];
  const range = (a, b) => lerp(a, b, random());
  const toss = (d) => range(-d, d);
  const pick = (a) => a[floor(random() * a.length)];
  const sat = (t) => max(0, min(t, 1));
  const bell = (t) => exp(-t * t);
  const seq = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));
  const V = (x, y, z) => new T.Vector3(x, y, z);
  const palette = new Map();
  function paint(c) {
    if (c.isColor) return c;
    if (!palette.has(c)) palette.set(c, new T.Color(c));
    return palette.get(c);
  }
  const mix = (a, b, t) => paint(a).clone().lerp(paint(b), sat(t));
  const tint = (c, k) => paint(c).clone().multiplyScalar(k);
  const ink = 0x101936,
    pitch = 0x15172b,
    navy = 0x253658,
    iron = 0x374867,
    slate = 0x536887;
  const steel = 0x819bb3,
    silver = 0xb7cfdb,
    pearl = 0xffefd1,
    blue = 0x2152ac,
    azure = 0x318bcd;
  const verdigris = 0x207681,
    teal = 0x28c8bd,
    foam = 0xb2fff3,
    bronze = 0x8c4935;
  const rust = 0xbf5930,
    brass = 0xdf9137,
    gold = 0xffbf44,
    orange = 0xff7131,
    red = 0xd43436;
  const honey = tint(0xffdb76, 1.9),
    arc = tint(0x63fff9, 1.83),
    white = tint(0xfffee0, 1.8);

  // Let the compiler cull individual five-tile sections of the hall.
  // Only the deck receives the field's ground grain and contact shadows.
  const chunks = new Map();
  let part;
  function at(x, z, kind = 0) {
    const id = [floor((x + 0.5) / 5), floor((z + 0.5) / 5), kind].join();
    if (!chunks.has(id)) chunks.set(id, { xyz: [], rgb: [], idx: [], kind });
    part = chunks.get(id);
  }
  const count = () => part.xyz.length / 3;
  function point(x, y, z, c, k = 1) {
    const { r, g, b } = paint(c);
    part.rgb.push(r * k, g * k, b * k);
    return part.xyz.push(x, y, z) / 3 - 1;
  }
  function quad(a, b, c, d) {
    part.idx.push(a, b, c, a, c, d);
  }
  function belt(a, b, n) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      quad(a + i, b + i, b + j, a + j);
    }
  }
  function cap(row, n) {
    for (let i = 2; i < n; i++) part.idx.push(row, row + i, row + i - 1);
  }
  // Turned parts. Each station gives a height, radius and enamel colour.
  function turn(x, z, rows, n = 10) {
    let prev;
    for (const [y, r, c] of rows) {
      const row = count();
      for (let i = 0; i < n; i++) {
        const a = (tau * i) / n;
        point(x + r * cos(a), y, z + r * sin(a), c, 0.92 + 0.08 * sin(3 * a + 0.8));
      }
      if (prev !== undefined) belt(prev, row, n);
      prev = row;
    }
    cap(prev, n);
  }
  // Sweep round pipe, wire or cable along a centre line. Carry the radial
  // frame through elbows to keep the highlights continuous.
  function pipe(path, r, c, n = 7) {
    let radial, prev;
    for (let j = 0; j < path.length; j++) {
      const [x, y, z, w = r, hue = c] = path[j];
      const t = V(...path[min(j + 1, path.length - 1)])
        .sub(V(...path[max(0, j - 1)]))
        .normalize();
      if (!radial) radial = abs(t.x) < 0.86 ? V(1, 0, 0) : V(0, 0, 1);
      const b = radial.clone().cross(t).normalize();
      radial = t.clone().cross(b);
      const row = count();
      for (let i = 0; i < n; i++) {
        const u = w * cos((tau * i) / n),
          v = w * sin((tau * i) / n);
        point(x + u * radial.x + v * b.x, y + u * radial.y + v * b.y, z + u * radial.z + v * b.z, hue);
      }
      if (j) belt(prev, row, n);
      prev = row;
    }
    cap(prev, n);
  }
  const rod = (a, b, r, c, n = 6) => pipe([a, b], r, c, n);
  // Castings with a cut corner, dark foot, chamfer and light top face.
  function cast(x, y, z, w, h, d, c, edge = min(0.048, h * 0.28, w * 0.16, d * 0.16), top = c) {
    const r = min(min(w, d) * 0.34, edge * 1.7);
    const row = count();
    for (const [dy, e, k, col] of [
      [0, 0, 0.58, c],
      [h - edge, 0, 0.88, c],
      [h, edge, 1.06, top],
    ]) {
      const a = w * 0.5 - e,
        b = d * 0.5 - e,
        u = w * 0.5 - r,
        v = d * 0.5 - r;
      for (const [dx, dz] of [
        [a, v],
        [u, b],
        [-u, b],
        [-a, v],
        [-a, -v],
        [-u, -b],
        [u, -b],
        [a, -v],
      ])
        point(x + dx, y + dy, z + dz, col, k);
    }
    belt(row, row + 8, 8);
    belt(row + 8, row + 16, 8);
    cap(row + 16, 8);
  }
  // Stencils and broken crests. A knot carries its own half width.
  function stroke(path, c) {
    for (let i = 0; i < path.length; i++) {
      const [x, y, z, w, hue = c] = path[i];
      const a = path[max(0, i - 1)],
        b = path[min(i + 1, path.length - 1)];
      const dx = b[0] - a[0],
        dz = b[2] - a[2],
        k = w / hypot(dx, dz);
      const j = point(x - dz * k, y, z + dx * k, hue);
      point(x + dz * k, y, z - dx * k, hue);
      if (i) quad(j - 2, j, j + 1, j - 1);
    }
  }
  const line = (x, z, u, v, w, c, y = 0.004) =>
    stroke(
      [
        [x, y, z, w * 0.5],
        [u, y, v, w * 0.5],
      ],
      c,
    );
  function oval(x, y, z, w, d, c, n = 12) {
    const row = count();
    for (let i = 0; i < n; i++) point(x + w * cos((tau * i) / n), y, z + d * sin((tau * i) / n), c);
    cap(row, n);
  }
  // Slotted inspection covers. The polished edge runs along one side
  // of each slot, flush with the enamel on the sentry landing.
  function grille(x, y, z, r) {
    for (let i = -2; i <= 2; i++) {
      const d = i * 0.34,
        w = r * Math.sqrt(0.84 - d * d);
      const v = z + d * r;
      line(x - w, v, x + w, v, 0.205 * r, ink, y);
      line(
        x - w * 0.94,
        v + 0.076 * r,
        x + w * 0.94,
        v + 0.076 * r,
        0.048 * r,
        i === 1 ? foam : steel,
        y + 0.004,
      );
    }
  }

  const door = warps.find((w) => w.to === "24.24");
  const exits = warps.filter((w) => w.to === "0.5");
  const mouth = (exits[0].x + exits[1].x) / 2,
    sill = exits[0].z;
  const wetIds = new Set([
    0x170, 0x171, 0x172, 0x174, 0x178, 0x179, 0x180, 0x181, 0x189, 0x190, 0x192, 0x198, 0x19a, 0x267,
  ]);
  const wet = (x, z) => (z > sill ? x >= 12 && x <= 14 : wetIds.has(tile(x, z)));
  const lamps = [];
  function glow(x, y, z, r, c, intensity) {
    lamps.push({ x, y, z, r, c: tint(c, intensity) });
  }
  const buoys = [],
    pumps = [];
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      const id = tile(x, z);
      if (id === 0x174 || id === 0x172) buoys.push([x, z, id === 0x174 ? -1 : 1]);
      if (id === 0x288 || id === 0x253) pumps.push([x + 0.5, z + 0.5, id === 0x253]);
    }
  // Find the true bank, including the four solid corners in the water.
  // The 0x29d fingers are walkable grating at elevation 4.
  const banks = [];
  const tunnelEnd = sill + 8;
  for (let z = 0; z <= tunnelEnd; z++)
    for (let x = 1; x < width - 1; x++) {
      if (!wet(x, z)) continue;
      for (const [dx, dz] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        if (!wet(x + dx, z + dz)) banks.push([x + dx * 0.5, z + dz * 0.5, dx, dz]);
      }
    }
  function distanceToBank(x, z) {
    let d2 = 20;
    for (const [u, v, dx, dy] of banks) {
      const a = max(0, abs(u - x) - abs(dy) * 0.5),
        b = max(0, abs(v - z) - abs(dx) * 0.5);
      d2 = min(d2, a * a + b * b);
    }
    return Math.sqrt(d2);
  }

  // Tide stain, submerged sill and reflected work lights. The opaque
  // field pack stores colour in linear light. Integrate the fade to deep
  // blue here so the live surf shader can still displace the whole skin.
  const tide = (x, z) =>
    -0.047 +
    0.009 * sin(4 * x + 8 * z + 0.7 * sin(x * 2)) +
    0.005 * cos(9 * x - 11 * z) +
    0.003 * sin(16 * z + x);
  function sea(x, z) {
    const d = distanceToBank(x, z);
    const fold = 0.5 * sin(x * 2.1 + z * 4.6) + 0.28 * sin(x * 4.4 - z * 7.4) + 0.22 * cos(x * 7 + z * 16);
    const wash = 0.6 * sin(x * 1.6 + z * 0.85) + 0.4 * sin(z * 2.8 - x * 0.9);
    const run = abs(x - 13.28 - 0.17 * sin(z * 1.22) - 0.09 * fold);
    const depth = smooth(d + fold * 0.14, 0.05, 2.45);
    const shallow = mix(0x1acebd, 0x168ac0, smooth(d + 0.23 * wash, 0, 1.47));
    const trench = mix(0x123780, 0x116ab4, 0.43 + 0.32 * wash + 0.18 * fold);
    const c = mix(shallow, trench, depth);
    c.lerp(paint(0x132f74), 0.52 * bell(run / 1.16) * smooth(d, 0.32, 1.19));
    c.lerp(paint(0x15274d), 0.72 * bell(d / 0.18));
    c.lerp(paint(0x21dbd7), 0.53 * bell((z - sill - 0.52) / 1.36));
    c.multiplyScalar((0.92 + 0.16 * fold + 0.09 * wash) * (1 - 0.93 * smooth(z, sill + 0.52, sill + 5)));
    // Fan of skylight thrown across the two locks from a fissure in the roof.
    const ray = x + 0.65 * z + 0.2 * fold;
    const sun =
      bell((ray - 24) / 1.24) + 0.65 * bell((ray - 28.51) / 1.55) + 0.31 * bell((ray - 25.67) / 0.25);
    return c.add(tint(0x48ceed, sun * (0.25 + 0.09 * fold) * smooth(d, 0, 0.83)));
  }
  function deck(x, z) {
    const cut = cos(x * 1.36 + z * 0.74) + 0.5 * sin(z * 2.57 - x * 0.59);
    const wear =
      0.34 * sin(x * 4.5 + z * 2.72) + 0.23 * cos(z * 6 - x * 2.87) + 0.32 * sin(z * 0.69 + x * 0.33);
    const c = mix(0x51697b, 0x94a89a, 0.43 + 0.18 * cut + 0.16 * wear);
    const rim = min(x - 1.5, 25.5 - x, z - 1.24, 26.78 - z);
    const lane = min(abs(x - 3.71), abs(x - 23.72), abs(z - 9.92), abs(z - 3.42));
    c.lerp(paint(0xc4bb94), 0.34 * bell(lane / 1.07));
    const d = distanceToBank(x, z);
    let contact = 1;
    for (const [u, v] of pumps) {
      const a = max(0, abs(u - x) - 0.78),
        b = max(0, abs(v - z) - 0.84);
      contact = min(contact, smooth(a * a + b * b, 0, 1.27));
    }
    return c.multiplyScalar(
      (0.95 + 0.083 * wear) *
        (0.54 + 0.46 * contact) *
        (0.38 + 0.62 * smooth(rim, 0, 1.56)) *
        (0.64 + 0.36 * smooth(d, 0.21, 1.9)),
    );
  }
  function surface(x, z, water) {
    at(x, z, water ? 0 : 1);
    const steps = water ? 7 : 3,
      stride = steps + 1;
    const first = count();
    for (let i = 0; i <= steps; i++)
      for (let j = 0; j <= steps; j++) {
        const u = x - 0.5 + i / steps,
          v = z - 0.5 + j / steps;
        if (water) point(u, tide(u, v), v, sea(u, v));
        else point(u, -0.012, v, deck(u, v));
        if (i && j) {
          const a = first + (i - 1) * stride + j - 1;
          if ((i + j) % 2) quad(a, a + 1, a + 1 + stride, a + stride);
          else quad(a + 1, a + 1 + stride, a + stride, a);
        }
      }
  }
  for (let z = 0; z <= tunnelEnd; z++)
    for (let x = 1; x < width - 1; x++) {
      if (wet(x, z)) surface(x, z, true);
      else if (z <= sill + 1) surface(x, z, false);
    }
  function wave(x, z, r, start, length, w, c, aspect = 0.71) {
    at(x, z);
    stroke(
      seq(11, (i) => {
        const t = i / 10,
          a = start + t * length;
        const u = x + r * cos(a),
          v = z + r * aspect * sin(a);
        return [u, tide(u, v) + 0.019, v, w * (0.09 + 0.91 * sin(PI * t))];
      }),
      c,
    );
  }
  // Curled filaments of refracted light collect over the shallow shelves.
  for (let i = 0; i < 630; i++) {
    const x = range(6.5, 20.5),
      z = range(5.6, 29.7);
    if (!wet(round(x), round(z))) continue;
    const d = distanceToBank(x, z);
    if (d < 0.12 || random() > 0.22 + 0.78 * bell((d - 0.65) / 0.72)) continue;
    const w = range(0.009, 0.024),
      l = range(0.12, 0.57),
      a = toss(1.24);
    at(x, z);
    const c = mix(sea(x, z), 0x70fff1, range(0.08, 0.4));
    stroke(
      seq(7, (j) => {
        const t = j / 6,
          q = l * (t - 0.5);
        const u = x + q * cos(a) + 0.044 * sin(t * 5),
          v = z + q * 0.75 * sin(a) + 0.064 * sin(t * 4);
        return [u, tide(u, v) + 0.016, v, w * (0.12 + 0.88 * sin(PI * t))];
      }),
      c,
    );
  }
  for (let i = 0; i < 244; i++) {
    const x = range(6.5, 20.5),
      z = range(5.6, 29.5);
    if (!wet(round(x), round(z)) || distanceToBank(x, z) < 0.23) continue;
    const size = range(0.05, 0.34),
      c = pick([0x50deee, 0x68e8ff, 0x2dbce6, 0x98fffa]);
    at(x, z);
    stroke(
      seq(5, (j) => {
        const u = x + size * (j - 2) * 0.5,
          v = z + 0.018 * sin(j * 1.66);
        return [u, tide(u, v) + 0.019, v, [0.003, 0.014, 0.023, 0.012, 0.002][j]];
      }),
      c,
    );
    if (random() < 0.16) {
      const y = tide(x, z) + 0.036;
      line(x - 0.046, z, x + 0.046, z, 0.023, white, y);
      stroke(
        [
          [x, y, z - 0.105, 0.003],
          [x, y, z, 0.021],
          [x, y, z + 0.105, 0.003],
        ],
        foam,
      );
    }
  }

  // Water-cut basalt. Tilt the seams, interrupt them with small shelves
  // and keep the wall's seaward foot dark below the reflected green light.
  function stone(x, y, z, w, h, d, c, top, angle = 0, n = 8) {
    const a = cos(angle),
      b = sin(angle),
      tilt = toss(0.125),
      drift = toss(0.19),
      phase = toss(PI);
    const big = h > 0.59;
    const rows = big
      ? [
          [-0.14, 0.96, 0.33],
          [0.13, 1, 0.56],
          [0.54, 0.87, 0.83],
          [0.63, 0.94, 0.78],
          [0.85, 0.84, 0.96],
          [0.97, 0.61, 1],
        ]
      : [
          [-0.25, 0.9, 0.36],
          [0.34, 1, 0.74],
          [0.86, 0.77, 1],
        ];
    const foot = count();
    for (const [t, r, k] of rows) {
      const start = count();
      for (let i = 0; i < n; i++) {
        const u = (tau * i) / n;
        const f = 0.098 * cos(3 * u + phase) + 0.071 * sin(5 * u - phase) + 0.044 * sin(2 * u + 5 * t);
        const sx = w * ((r + f) * cos(u) + drift * t),
          sz = d * (r + f) * sin(u);
        const v = t + tilt * cos(u) + 0.45 * f;
        point(x + sx * a - sz * b, y + h * v, z + sx * b + sz * a, t > 0.8 ? top : c, k + 0.74 * f);
      }
      if (start !== foot) belt(start - n, start, n);
    }
    const end = count() - n,
      tip = point(x + w * drift * a, y + h, z + w * drift * b, top, 1.13);
    for (let j = 0; j < n; j++) part.idx.push(end + j, tip, end + ((j + 1) % n));
  }
  function rosette(x, y, z, size) {
    const a = toss(PI);
    for (let j = 0; j < 9; j++) {
      const u = a + 2.4 * j,
        l = range(0.41, 0.84) * size,
        r = size * (1 - j * 0.088);
      const w = size * range(0.074, 0.16);
      const dx = cos(u),
        dz = sin(u),
        foot = count();
      const lime = pick([0xbaca44, 0x78c564, 0x4ed894, 0x92d69a]);
      point(x, y, z, 0x18465d);
      for (const s of signs)
        point(x + dx * r * 0.53 - s * dz * w, y + l * 0.65, z + dz * r * 0.53 + s * dx * w, 0x2d8763);
      point(x + dx * r * 0.63, y + l * 0.87, z + dz * r * 0.63, 0x55aa59);
      point(x + dx * r, y + l * (0.66 + 0.077 * j), z + dz * r, lime);
      part.idx.push(
        foot,
        foot + 3,
        foot + 1,
        foot,
        foot + 2,
        foot + 3,
        foot + 1,
        foot + 3,
        foot + 4,
        foot + 3,
        foot + 2,
        foot + 4,
      );
    }
  }
  function garden(x, y, z, r) {
    at(x, z);
    for (let i = 0; i < 7; i++) {
      const a = range(0, tau),
        l = r * random(),
        k = range(0.22, 0.52) * r;
      stone(
        x + cos(a) * l,
        y,
        z + sin(a) * l,
        k,
        0.6 * k,
        k * 0.76,
        0x24566b,
        pick([0x437b64, 0x4c9971, 0x649056]),
        a,
        6,
      );
    }
    rosette(x, y + r * 0.18, z, r * 0.94);
    for (let i = 0; i < 5; i++) {
      const u = x + toss(r * 0.64),
        v = z + toss(r * 0.58),
        s = range(0.055, 0.127) * r;
      const h = y + range(0.32, 0.72) * r;
      rod([u, y, v], [u, h, v], s * 0.25, 0x487969, 4);
      turn(
        u,
        v,
        [
          [h - 0.5 * s, s * 0.5, bronze],
          [h, s, orange],
          [h + s * 0.77, s * 0.48, honey],
        ],
        6,
      );
    }
  }
  const rockHues = [0x3b4266, 0x424c73, 0x345779, 0x53516b, 0x4b5678];
  const ledgeHues = [0x64768e, 0x6c8090, 0x54758b, 0x887888];
  // A broken silhouette outside the cutaway. The southern flanks lower
  // beside the two exit cells so a returning rider stays visible.
  for (const s of signs) {
    const side = s < 0 ? 1.5 : 25.5;
    for (let j = 0; j < 24; j++) {
      const z = j * 1.29 - 1.2 + toss(0.19),
        x = side + s * 1.27;
      const h = 2.63 + 0.59 * sin(z * 0.83) + toss(0.39) - 0.86 * bell((z - 2) / 2.67);
      at(x, z);
      stone(x, -0.2, z, 1.16, h, range(1.04, 1.49), pick(rockHues), pick(ledgeHues), toss(0.25), 9);
      stone(x + s * 1.81, -0.27, z, 1.46, h + range(0.52, 1.83), 1.52, 0x252e4e, 0x3a4867, toss(0.3));
      stone(side + s * 0.55, -0.14, z, 0.59, range(0.45, 1.1), 1.16, 0x39425b, pick(ledgeHues));
      if (j % 3 === 1) garden(side + s * 0.22, 0.23, z, range(0.35, 0.6));
    }
    for (let j = 0; j < 10; j++) {
      const x = 13 + s * (2.78 + 1.29 * j),
        z = 28.502 + toss(0.21);
      at(x, z);
      const h = range(0.95, 1.74);
      stone(x, -0.2, z, 1.17, h, 1.32, pick(rockHues), pick(ledgeHues), toss(0.32));
      stone(x + s * 0.54, -0.29, z + 1.88, 1.34, h + 0.48, 1.52, 0x2a3551, 0x445570);
      if (j % 3 === 0) garden(x, 0.35, z - 0.94, 0.51);
    }
    for (let j = 0; j < 7; j++) {
      const x = 13 + s * (2.46 + j * 0.091),
        z = sill + 1.46 + j * 1.15;
      at(x, z);
      stone(x, -0.19, z, 0.95, 0.83 + j * 0.43, 1.09, 0x243955, 0x4a6376, toss(0.18));
      stone(x + s * 1.23, -0.3, z, 1.15, 1.51 + j * 0.45, 1.4, 0x202845, 0x364266);
    }
  }
  for (let i = 0; i < 21; i++) {
    const x = -1.3 + i * 1.51;
    at(x, -1.56);
    const h = 4.91 + sin(0.73 * x) * 0.46 + toss(0.72);
    stone(x, -0.2, -1.86, 1.68, h, 1.44, 0x323957, 0x425875, toss(0.31), 9);
    stone(x + 0.52, 2.68, -0.96, 1.24, h * 0.34, 0.83, pick(rockHues), pick(ledgeHues));
    if (i % 3 === 1) garden(x, 3.09, -0.16, 0.66);
  }

  // Rock revetments occupy the blocked cliff metatiles. Their inner
  // faces run down into the lock, with a narrow coping above the tide line.
  function bank(x, z, dx, dz) {
    at(x, z);
    const landing = dz < 0 && z === 12.5 && abs(x - 13.5) < 1;
    const face = dz < 0 && (z === 12.5 || z === 19.5);
    const rail = !!dx && (x === 6.5 || x === 20.5);
    if (landing) return;
    const stages = [
      [-0.37, -0.041, ink],
      [-0.072, -0.045, 0x236784],
      [-0.011, -0.012, 0x43868a],
      [0.056, 0.022, navy],
      [0.175, 0.074, 0x666178],
      [0.291, 0.15, 0x998880],
      [0.306, 0.3, 0xb8a287],
      [0.216, 0.46, 0x766879],
      [-0.088, 0.56, navy],
    ];
    const toe = solid(round(x + dx * 0.5), round(z + dz * 0.5));
    for (let j = 0; j <= 4; j++) {
      const t = j * 0.25 - 0.5,
        u = x - dz * t,
        v = z + dx * t;
      const f = cos(5.8 * u - 6.1 * v) + 0.47 * sin(11.7 * u + 14 * v);
      for (let k = 0; k < stages.length; k++) {
        const [y, r, c] = stages[k],
          bump = k >= 3 ? 0.041 * f : 0;
        const push = (r + bump * 0.6) * (toe ? 1 : 0.21);
        const h = (y + bump) * (face || rail ? 1 : toe ? 0.66 : 0.17);
        const i = point(u + dx * push, h, v + dz * push, c, 0.86 + 0.11 * f + 0.1 * cos(k + u * 6 - v * 5));
        if (j && k) quad(i - 1 - stages.length, i - 1, i, i - stages.length);
      }
    }
    if (face || rail) {
      for (let j = 0; j < 2; j++) {
        const t = (j - 0.5) * 0.52 + toss(0.06);
        const u = x - dz * t + dx * 0.46,
          v = z + dx * t + dz * 0.46 - (rail && (z === 16 || z === 24) ? 0.167 : 0);
        stone(
          u,
          -0.036,
          v,
          0.44,
          range(0.29, 0.56),
          0.47,
          0x54546c,
          pick([0x817887, 0x877578, 0x9d8b7a]),
          toss(0.32),
          7,
        );
      }
      if (random() < 0.24) garden(x + dx * 0.56, 0.19, z + dz * 0.56, 0.32);
    }
    if (random() < 0.8) {
      const l = range(0.23, 0.48);
      stroke(
        seq(7, (i) => {
          const t = (l * (i - 3)) / 3,
            k = -0.12 - 0.047 * sin(t * 9 + x + z);
          const u = x - dz * t + dx * k,
            v = z + dx * t + dz * k;
          return [u, tide(u, v) + 0.019, v, 0.004 + 0.017 * sin((i * PI) / 6)];
        }),
        mix(0x32d5d7, foam, random()),
      );
    }
  }
  for (const edge of banks) bank(...edge);

  // The ramp ends exactly at the seam between the surf and foot grids.
  // Fan out three shallow noses. Leave both sentry tiles free behind them.
  at(13.5, 12);
  for (let i = 0; i < 3; i++) {
    const z = 11.674 + 0.337 * i,
      h = [0.053, 0.016, -0.019][i];
    cast(13.5, -0.127, z, 2, 0.127 + h, 0.367, slate, 0.025, i ? steel : silver);
    line(12.55, z + 0.094, 14.45, z + 0.094, 0.049, i === 2 ? foam : pearl, h + 0.006);
    for (const s of signs)
      line(13.5 + s * 0.84, z - 0.133, 13.5 + s * 0.84, z + 0.114, 0.078, gold, h + 0.007);
  }
  for (let j = 0; j < 3; j++) wave(13.5, 12.45, 0.46 + 0.25 * j, 0.12, PI - 0.24, 0.016, 0x88f2ea, 0.45);

  // Floating navigation marks, moored to the blunt solid ends of the
  // gantries. Red to port, green to starboard when entering from the sea.
  function beacon(x, y, z, r, c, light) {
    turn(
      x,
      z,
      [
        [y, r * 1.19, ink],
        [y + r * 0.39, r * 1.16, steel],
        [y + r * 0.49, r, c],
        [y + r * 1.55, r * 0.92, light],
        [y + r * 1.94, r * 0.66, light],
        [y + r * 2, r, navy],
        [y + r * 2.28, r * 0.94, slate],
        [y + r * 2.4, r * 0.58, silver],
      ],
      9,
    );
    glow(x, y + r, z, r * 6, c, 0.42);
  }
  for (const [x, z, s] of buoys) {
    const c = s < 0 ? red : 0x12ac87,
      light = s < 0 ? tint(0xff5f27, 2.32) : arc;
    at(x, z);
    turn(
      x,
      z,
      [
        [-0.26, 0.2, ink],
        [-0.048, 0.356, navy],
        [0.041, 0.392, ink],
        [0.094, 0.393, steel],
        [0.143, 0.369, c],
        [0.24, 0.341, c],
        [0.252, 0.334, pearl],
        [0.357, 0.296, pearl],
        [0.366, 0.29, c],
        [0.49, 0.19, c],
        [0.523, 0.131, brass],
      ],
      14,
    );
    for (const k of signs) rod([x + k * 0.162, 0.45, z], [x + k * 0.086, 0.78, z], 0.024, ink);
    beacon(x, 0.566, z, 0.117, c, light);
    // Brass fairlead, catenary and two rope eyes.
    turn(x, z + 1.07, [
      [-0.02, 0.14, ink],
      [0.26, 0.115, bronze],
      [0.31, 0.157, brass],
      [0.35, 0.15, gold],
    ]);
    pipe(
      seq(10, (j) => {
        const t = j / 9;
        return [x + 0.083 * sin(PI * t), 0.31 - 0.08 * t - 0.298 * sin(PI * t), z + 0.265 + 0.8 * t];
      }),
      0.029,
      0xc08b51,
    );
    for (let j = 0; j < 2; j++)
      pipe(
        seq(11, (i) => [
          x + 0.084 * cos((i * tau) / 10),
          0.263 + 0.084 * sin((i * tau) / 10),
          z + 0.31 + 0.735 * j,
        ]),
        0.021,
        gold,
        5,
      );
    for (let j = 0; j < 3; j++)
      wave(x, z, 0.48 + j * 0.169, 2.78 + 0.41 * j, 3.74 - 0.51 * j, 0.018, j === 0 ? foam : 0x51d2d8, 0.89);
    for (let j = 0; j < 7; j++) {
      const v = z - 0.49 - j * 0.14,
        u = x + toss(0.11);
      const w = range(0.08, 0.26) * (1 - 0.062 * j);
      line(u - w, v, u + w, v, 0.037, mix(sea(u, v), light, 0.51 - 0.06 * j), tide(u, v) + 0.024);
    }
  }

  // Stanchions are set back into the actual rail blocks. The square
  // section at the toe casts a continuous line of shade over the deck.
  function rail(x, z, u, v, h = 0.77) {
    const n = Math.ceil(hypot(u - x, v - z) / 1.59);
    const dx = (u - x) / n,
      dz = (v - z) / n;
    for (let j = 0; j <= n; j++) {
      const a = x + dx * j,
        b = z + dz * j;
      at(a, b);
      turn(
        a,
        b,
        [
          [-0.018, 0.152, ink],
          [0.18, 0.143, slate],
          [0.217, 0.095, silver],
          [h - 0.106, 0.068, iron],
          [h - 0.077, 0.101, brass],
          [h + 0.036, 0.094, gold],
        ],
        7,
      );
      if (j === n) break;
      const r = a + dx,
        q = b + dz;
      cast((a + r) * 0.5, -0.032, (b + q) * 0.5, abs(dx) || 0.28, 0.184, abs(dz) || 0.28, navy, 0.027, steel);
      rod([a, h * 0.58, b], [r, h * 0.58, q], 0.034, slate);
      rod([a, h, b], [r, h, q], 0.057, silver, 7);
      if (j % 2 === 0) {
        const w = dx * 0.18,
          d = dz * 0.18;
        rod([a + w, h, b + d], [a + 2 * w, h, b + 2 * d], 0.065, blue);
        rod([a + 2 * w, h, b + 2 * d], [a + 2.3 * w, h, b + 2.3 * d], 0.065, pearl);
      }
    }
  }
  for (const z of [5.13, 7.92]) rail(7.99, z, 19.01, z, 0.64);
  for (const s of signs) {
    const x = s < 0 ? 5.19 : 21.81;
    const end = s < 0 ? 12.08 : 14.92;
    rail(x, 11.22, end, 11.22, 0.71);
    rail(x, 11.22, x, 16.14);
    rail(x, 18.92, x, 24.12);
    rail(13.5 + s * 5.51, 5.13, 13.5 + s * 5.51, 7.92, 0.64);
    // Striped stop boards and caged entry lights bracket the steps.
    at(end, 11.9);
    cast(end, -0.02, 11.87, 0.64, 0.38, 1.18, iron, 0.069, steel);
    cast(end, 0.35, 11.94, 0.54, 0.38, 0.61, blue, 0.067, azure);
    for (let i = 0; i < 3; i++)
      rod([end - 0.17, 0.432 + i * 0.092, 12.243], [end + 0.17, 0.432 + i * 0.092, 12.243], 0.027, ink, 5);
    beacon(end, 0.726, 11.96, 0.172, orange, honey);
    glow(end, 0.57, 12.36, 1.63, 0xffaa3d, 0.47);
    for (let j = 0; j < 9; j++) {
      const u = end + toss(0.16),
        v = 12.69 + j * 0.145,
        w = range(0.11, 0.37);
      line(u - w, v, u + w, v, 0.043, mix(sea(u, v), honey, (1 - j / 10) * 0.66), tide(u, v) + 0.021);
    }
    for (const [a, b] of [
      [8, 5.13],
      [8, 7.92],
      [5.19, 16.14],
      [5.19, 18.92],
      [5.19, 24.12],
    ]) {
      const x = 13.5 + s * (13.5 - a);
      at(x, b);
      beacon(x, b < 9 ? 0.683 : 0.811, b, 0.104, teal, arc);
    }
  }

  // Ribbed bump strips, tie posts and sacrificial rubber fenders face
  // the boat. Keep all hard edges on the masonry side of the water.
  for (const z of [12.5, 19.5])
    for (const s of signs) {
      const end = z === 12.5 ? 13.5 + s * 1.15 : s === 1 ? 15.78 : 10.22;
      const outer = 13.5 + 6.63 * s;
      at((end + outer) / 2, z);
      const y = z === 12.5 ? 0.45 : 0.382;
      cast((end + outer) / 2, y - 0.173, z - 0.52, abs(end - outer) + 0.36, 0.211, 0.36, iron, 0.061, steel);
      for (let i = 0; i < 3; i++) {
        const x = lerp(outer, end, (i + 0.31) / 2.62);
        at(x, z);
        cast(x, -0.138, z - 0.14, 0.34, y + 0.253, 0.25, ink, 0.062, slate);
        for (const j of [0, 1]) cast(x, 0.11 + j * 0.219, z - 0.124, 0.378, 0.062, 0.28, j ? gold : slate);
        // Water bounce on the rubber shoes and lower rail.
        glow(x, 0.055, z + 0.179, 1.23, 0x38cef4, 0.39);
        if (z === 12.5) {
          turn(
            x,
            z - 0.56,
            [
              [0.43, 0.105, ink],
              [0.6, 0.092, navy],
              [0.65, 0.132, steel],
              [0.674, 0.113, silver],
            ],
            8,
          );
          if (i === 1) {
            // A white-banded rescue ring on the front of each quay.
            for (let j = 0; j < 8; j++)
              pipe(
                seq(4, (k) => {
                  const a = ((j + k / 3) * PI) / 4;
                  return [x + 0.304 * cos(a), 0.581 + 0.304 * sin(a), z + 0.029];
                }),
                0.079,
                j % 2 ? pearl : orange,
                6,
              );
          }
        }
      }
    }
  // Two accessible fingers per bank. The blue I-beams and transverse
  // braces terminate at x=10/16 in the north and x=11/15 in the south.
  for (const [x, z, s] of buoys) {
    const start = s < 0 ? 5.16 : 21.84,
      end = x + s * 0.49;
    const m = (start + end) / 2,
      w = abs(start - end);
    at(m, z);
    for (const side of signs) {
      const v = z + 0.5 + side * 0.907;
      cast(m, -0.17, v, w + 0.07, 0.227, 0.2, navy, 0.033, azure);
      line(start, v, end, v, 0.067, gold, 0.062);
      for (let u = min(end, start) + 0.26; u < max(end, start); u += 0.77) {
        line(u, v - 0.08, u, v + 0.08, 0.05, ink, 0.065);
        line(u + 0.071, v - 0.08, u + 0.071, v + 0.08, 0.047, pearl, 0.066);
      }
      line(start, v - side * 0.197, end, v - side * 0.197, 0.05, steel, 0.002);
    }
    for (let i = 0; i < 3; i++) {
      const u = end + s * (0.65 + 1.08 * i);
      line(u, z - 0.12, u, z + 1.12, 0.045, iron);
      for (const t of signs) oval(u, 0.011, z + 0.5 + t * 0.5, 0.051, 0.051, silver, 6);
    }
    // Hook-shaped steel horns for the mooring rope and a coiled tail.
    at(x, z + 1);
    const u = x + s * 0.157;
    rod([u - 0.203, 0.265, z + 1.295], [u + 0.203, 0.265, z + 1.295], 0.068, iron);
    rod([u, 0.02, z + 1.295], [u, 0.26, z + 1.295], 0.076, ink);
    pipe(
      seq(40, (j) => {
        const a = j * 0.47,
          r = 0.13 + j * 0.004;
        return [x + s * 0.036 + r * cos(a), 0.047 + 0.009 * sin(a * 2), z + 1.01 + r * sin(a) * 0.81];
      }),
      0.022,
      brass,
      5,
    );
  }
  // A pair of slewing hoists straddles the inner lock. The jibs run
  // longitudinally over solid metatiles, outside the central surf lane.
  function derrick(x, z, s) {
    at(x, z);
    turn(
      x,
      z,
      [
        [-0.12, 0.424, ink],
        [0.292, 0.424, navy],
        [0.35, 0.443, slate],
        [0.43, 0.428, brass],
        [0.47, 0.356, gold],
        [0.56, 0.36, ink],
        [0.65, 0.294, blue],
        [1.28, 0.234, azure],
        [1.35, 0.315, navy],
        [1.44, 0.323, steel],
        [1.49, 0.252, silver],
      ],
      12,
    );
    for (let j = 0; j < 8; j++) {
      const a = (j * PI) / 4;
      rod(
        [x + 0.296 * cos(a), 0.55, z + 0.296 * sin(a)],
        [x + 0.228 * cos(a), 1.28, z + 0.228 * sin(a)],
        0.035,
        j % 2 ? steel : navy,
      );
    }
    const prow = z - 1.12;
    cast(x, 1.45, z + 0.03, 0.746, 0.64, 0.763, blue, 0.093, azure);
    cast(x, 1.523, z + 0.354, 0.616, 0.437, 0.267, iron);
    for (let i = 0; i < 4; i++)
      rod([x - 0.201, 1.624 + i * 0.071, z + 0.494], [x + 0.201, 1.624 + i * 0.071, z + 0.494], 0.023, ink);
    for (const t of signs) {
      const u = x + t * 0.21;
      pipe(
        [
          [u, 1.81, z + 0.13],
          [u, 2.442, z - 0.047],
          [u, 2.531, z - 0.16],
          [u, 2.557, z - 0.278],
          [u, 2.557, prow],
        ],
        0.073,
        gold,
      );
      pipe(
        [
          [u, 1.67, z],
          [u, 2.13, z - 0.427],
          [u, 2.19, z - 0.536],
          [u, 2.19, prow],
        ],
        0.066,
        brass,
      );
      for (let j = 0; j < 4; j++) {
        const a = prow + j * 0.218,
          b = a + 0.218;
        const y = 2.19 - 0.83 * max(0, b - z + 0.539);
        rod([u, j % 2 ? 2.553 : y, a], [u, j % 2 ? y : 2.553, b], 0.034, bronze, 5);
      }
      rod([u, 1.88, z + 0.315], [u, 2.74, z + 0.012], 0.043, steel);
      rod([u, 2.74, z + 0.012], [u, 2.577, prow], 0.029, navy);
    }
    cast(x, 2.15, prow, 0.628, 0.46, 0.396, navy, 0.061, blue);
    cast(x, 2.474, prow, 0.68, 0.109, 0.423, orange, 0.041, gold);
    for (let j = 1; j < 3; j++)
      rod([x - 0.233, 2.582, prow + j * 0.394], [x + 0.233, 2.582, prow + j * 0.394], 0.036, steel);
    beacon(x, 2.63, prow, 0.082, orange, honey);
    for (const t of signs) rod([x + t * 0.125, 2.23, prow], [x + t * 0.081, 1.48, prow], 0.019, ink, 5);
    turn(
      x,
      prow,
      [
        [1.25, 0.077, iron],
        [1.37, 0.148, orange],
        [1.54, 0.142, gold],
        [1.6, 0.09, brass],
      ],
      8,
    );
    hook(x, 1.29, prow, s);
  }
  function hook(x, y, z, s) {
    pipe(
      [
        [x, y, z],
        [x, y - 0.12, z],
        [x + s * 0.103, y - 0.215, z],
        [x + s * 0.112, y - 0.297, z],
        [x + s * 0.061, y - 0.388, z],
        [x - s * 0.068, y - 0.394, z],
        [x - s * 0.135, y - 0.342, z],
        [x - s * 0.156, y - 0.248, z, 0.015],
      ],
      0.049,
      steel,
    );
  }
  for (const [x, z, s] of buoys) if (z === 17) derrick(x, z + 1.99, s);

  // The pump at each two-by-two obstruction shares a pressure vessel,
  // an intake elbow wrapped in copper, and a sloping instrument chest.
  function pump(x, z, back) {
    at(x, z);
    const s = x > 15 ? -1 : 1;
    const a = x + s * 0.198,
      v = z + (back ? 1.135 : 0.127),
      h = back ? 2.58 : 1.56;
    const bend = back ? v - 0.134 : z;
    cast(x, -0.041, z + 0.126, 1.895, 0.278, back ? 2.44 : 1.714, navy, 0.076, steel);
    turn(
      a,
      v,
      [
        [0.18, 0.481, ink],
        [0.316, 0.51, iron],
        [0.39, 0.496, bronze],
        [0.44, 0.454, gold],
        [h - 0.306, 0.455, steel],
        [h - 0.23, 0.49, slate],
        [h - 0.166, 0.455, silver],
        [h - 0.052, 0.323, silver],
        [h, 0.16, pearl],
      ],
      14,
    );
    for (const y of [0.54, h - 0.451])
      turn(
        a,
        v,
        [
          [y, 0.461, navy],
          [y + 0.094, 0.465, blue],
        ],
        14,
      );
    turn(
      a,
      v,
      [
        [h - 0.026, 0.146, ink],
        [h + 0.058, 0.133, iron],
        [h + 0.077, 0.096, brass],
      ],
      8,
    );
    // A lifting bail sockets into the domed head of each quay pump.
    // Salt has stripped the paint at the grip and the two ferrules.
    if (!back) {
      const w = v - 0.05;
      pipe(
        [
          [-0.31, -0.17, bronze],
          [-0.31, 0.061, rust],
          [-0.24, 0.15, orange],
          [-0.123, 0.16, brass],
          [0.086, 0.16, silver],
          [0.232, 0.15, orange],
          [0.31, 0.069, rust],
          [0.31, -0.17, bronze],
        ].map(([dx, dy, c]) => [a + dx, h + dy, w, 0.043, c]),
        0.043,
        rust,
      );
      for (const k of signs)
        turn(
          a + 0.31 * k,
          w,
          [
            [h - 0.139, 0.082, iron],
            [h - 0.038, 0.079, brass],
            [h - 0.017, 0.063, gold],
          ],
          8,
        );
      glow(a + s * 0.444, h - 0.324, v + 0.267, 1.08, 0x53dfff, 0.46);
    }
    const u = x - 0.62 * s;
    pipe(
      [
        [u, 0.193, bend + 0.49],
        [u, h * 0.64, bend + 0.49],
        [u, h * 0.77, bend + 0.388],
        [u, h * 0.81, bend + 0.211],
        [u, h * 0.81, bend - 0.072],
        [u + s * 0.087, h * 0.81, bend - 0.18],
        [a, h * 0.81, bend - 0.18],
      ],
      0.137,
      0xb4cdd2,
      9,
    );
    for (const y of [0.36, h * 0.47, h * 0.62])
      turn(
        u,
        bend + 0.49,
        [
          [y, 0.168, bronze],
          [y + 0.061, 0.171, brass],
          [y + 0.084, 0.153, gold],
        ],
        8,
      );
    const p = z + (back ? 1.771 : 0.82);
    cast(x, 0.205, p - 0.07, 1.57, 0.596, 0.527, blue, 0.073, slate);
    cast(x, 0.692, p - 0.087, 1.6, 0.176, 0.576, steel, 0.058, silver);
    cast(x, 0.822, p - 0.112, 1.325, 0.077, 0.376, navy, 0.021, ink);
    for (let j = 0; j < 3; j++) {
      const u = x + s * (j * 0.242 - 0.49);
      turn(
        u,
        p - 0.095,
        [
          [0.893, 0.088, steel],
          [0.921, 0.083, pearl],
          [0.932, 0.071, j === 1 ? honey : arc],
        ],
        9,
      );
      line(u, p - 0.095, u + 0.044 * (j - 1), p - 0.142, 0.013, ink, 0.937);
    }
    for (let j = 0; j < 5; j++) {
      const k = x + s * (j * 0.087 + 0.135);
      line(k, p - 0.193, k, p - 0.026, 0.046, j === 4 ? orange : teal, 0.91);
    }
    for (let j = 0; j < 6; j++)
      rod([x - 0.598 + j * 0.221, 0.289, p + 0.19], [x - 0.598 + j * 0.221, 0.631, p + 0.19], 0.049, ink, 5);
    if (back) {
      pipe(
        [
          [a, h + 0.041, v],
          [a, h + 0.268, v],
          [a, 3.18, v - 0.139],
          [a, 3.29, v - 0.415],
          [a, 3.29, 0.355],
          [a, 3.41, 0.082],
          [a, 3.73, -0.439],
          [a, 3.74, -1.1],
        ],
        0.098,
        rust,
      );
      turn(
        a,
        v,
        [
          [h + 0.129, 0.133, bronze],
          [h + 0.196, 0.137, brass],
        ],
        9,
      );
      rod([a, 3.295, 0.638], [a, 3.295, 0.747], 0.128, steel, 8);
      // Blue belt and vitreous pressure dial on the visible face.
      turn(
        a,
        v,
        [
          [1.083, 0.46, navy],
          [1.16, 0.463, blue],
          [1.61, 0.463, blue],
          [1.69, 0.46, steel],
        ],
        14,
      );
      function dial(d, r, c) {
        rod([a, 1.416, v + d], [a, 1.416, v + d + 0.06], r, c, 14);
      }
      dial(0.417, 0.221, navy);
      dial(0.474, 0.176, pearl);
      rod([a, 1.416, v + 0.54], [a + 0.091 * s, 1.495, v + 0.54], 0.022, red, 5);
      glow(x, 1.46, p, 1.95, teal, 0.28);
    }
  }
  for (const p of pumps) pump(...p);

  // Conduit bundles at the staggered rock cuts. Their copper elbows
  // turn into the cliff above floor level so the near cells stay open.
  for (const [x, stop, side] of [
    [2, 8, 1],
    [3, 7, 1],
    [4, 6, 1],
    [25, 3, -1],
    [25, 12, -1],
  ]) {
    at(x, stop);
    const start = stop === 3 ? 0.47 : stop === 12 ? 8.07 : 3.38;
    cast(x, -0.091, (start + stop) / 2, 0.935, 0.54, stop - start + 0.85, iron, 0.073, slate);
    for (const k of signs) {
      const u = x + 0.208 * k;
      const inlet =
        stop === 12
          ? [
              [u, 0.07, start - 0.203],
              [u, 0.394, start - 0.203],
              [u, 0.592, start - 0.094],
              [u, 0.682, start + 0.098],
            ]
          : [
              [u, 2.82, start - 0.531],
              [u, 2.82, start - 0.168],
              [u, 2.757, start + 0.121],
              [u, 2.58, start + 0.225],
              [u, 1.09, start + 0.225],
              [u, 0.83, start + 0.351],
              [u, 0.682, start + 0.6],
            ];
      pipe(
        [
          ...inlet,
          [u, 0.682, stop - 0.04],
          [u, 0.624, stop + 0.139],
          [u, 0.431, stop + 0.238],
          [u, 0.179, stop + 0.238],
        ],
        0.174,
        k === side ? rust : 0xb24a36,
        9,
      );
      for (const p of [0.73, 0.97, stop - start - 0.264])
        rod([u, 0.682, start + p], [u, 0.682, start + p + 0.083], 0.205, steel, 9);
    }
  }

  // Back wall service cabinets and insulated buses, set into the cave.
  function bulkhead(x, u, z) {
    const w = u - x;
    at((x + u) * 0.5, z);
    cast((x + u) * 0.5, -0.19, z - 0.632, w, 3.31, 1.149, navy, 0.132, slate);
    for (const [y, r, c] of [
      [0.32, 0.117, ink],
      [2.26, 0.11, bronze],
      [2.47, 0.078, rust],
      [2.881, 0.179, steel],
    ])
      rod([x, y, z - 0.009], [u, y, z - 0.009], r, c, 8);
    const n = Math.ceil(w / 2.45);
    for (let j = 0; j < n; j++) {
      const a = x + (w * (j + 0.5)) / n;
      at(a, z);
      cast(a, 0.219, z - 0.058, w / n - 0.083, 1.92, 0.216, slate, 0.056, steel);
      cast(a, 1.18, z + 0.054, w / n - 0.356, 0.682, 0.103, iron);
      for (let i = 0; i < 4; i++)
        rod([a - 0.6, 1.31 + 0.131 * i, z + 0.11], [a + 0.6, 1.31 + 0.131 * i, z + 0.11], 0.034, steel);
      const k = x + (w * j) / n;
      cast(k, -0.1, z, 0.2, 3.32, 0.377, iron);
      if (j % 2 === 0) {
        cast(a, 2.529, z + 0.097, 1.38, 0.297, 0.36, ink);
        cast(a, 2.586, z + 0.22, 1.14, 0.148, 0.181, arc);
        glow(a, 2.48, z + 0.37, 2.65, 0x58cddd, 0.39);
      }
    }
  }
  bulkhead(5.58, 20.71, 1.224);
  bulkhead(23.32, 26.35, 1.142);
  bulkhead(1.42, 5.57, 3.348);
  at(5.38, 1.86);
  cast(5.34, -0.093, 1.77, 0.31, 3.31, 3.32, slate);
  for (const x of [8.5, 10.49, 15.45, 17.52, 19.452]) {
    at(x, 1);
    cast(x, -0.037, 1.17, 1.443, 1.174, 0.602, iron, 0.072, steel);
    cast(x, 1.014, 1.18, 1.408, 0.196, 0.685, silver);
    if (x === 10.49 || x === 15.45) {
      cast(x, 1.222, 1.31, 1.272, 0.77, 0.214, ink);
      cast(x, 1.302, 1.394, 1.106, 0.583, 0.096, verdigris);
      for (let j = 0; j < 9; j++) {
        const u = x - 0.439 + j * 0.107;
        rod(
          [u, 1.364, 1.451],
          [u, 1.466 + 0.294 * (0.5 + 0.48 * sin(j * 1.7 + x)), 1.451],
          0.027,
          j === 6 ? honey : arc,
          4,
        );
      }
      for (let j = 0; j < 6; j++) {
        const u = x - 0.45 + j * 0.183;
        turn(
          u,
          1.457,
          [
            [1.206, 0.064, iron],
            [1.247, 0.053, j % 2 ? orange : gold],
          ],
          7,
        );
      }
    } else {
      for (let j = 0; j < 3; j++) {
        cast(x, 0.102 + j * 0.282, 1.456, 1.292, 0.239, 0.121, j === 2 ? blue : slate);
        rod([x - 0.222, 0.25 + j * 0.282, 1.53], [x + 0.222, 0.25 + j * 0.282, 1.53], 0.034, silver);
      }
    }
  }
  at(24, 1);
  cast(24, 3.45, 0.943, 0.54, 0.231, 2.02, iron, 0.052, steel);
  cast(24, 3.12, 0.381, 0.35, 0.437, 0.826, blue);
  rod([24, 3.459, 1.519], [24, 2.279, 1.519], 0.039, ink);
  turn(24, 1.519, [
    [2.078, 0.107, navy],
    [2.264, 0.19, brass],
    [2.616, 0.19, gold],
    [2.733, 0.124, orange],
  ]);
  hook(24, 2.125, 1.519, 1);

  // Twin ribbed leaves pulled apart at the B1F stair. Recessed throat
  // stays one tile wide at boot height, with light falling on the sill.
  {
    const x = door.x,
      z = door.z - 0.32;
    at(x, z);
    cast(x, -0.213, z - 1.09, 3.24, 3.67, 0.83, pitch, 0.139, iron);
    cast(x, -0.044, z - 0.574, 1.552, 2.52, 0.237, 0x080e24);
    for (let i = 0; i < 5; i++) {
      const v = door.z - 0.304 + i * 0.165;
      cast(x, -0.131, v, 1.101, 0.124 + i * 0.011, 0.182, ink, 0.017, mix(ink, slate, i * 0.156));
      line(x - 0.49, v + 0.059, x + 0.49, v + 0.059, 0.025, i === 4 ? arc : steel, 0.002 + i * 0.011);
    }
    for (const s of signs) {
      const u = x + s * 1.233;
      cast(u, -0.094, z - 0.029, 0.584, 2.971, 1.168, iron, 0.124, steel);
      cast(u, -0.05, z + 0.451, 0.484, 2.504, 0.267, blue, 0.061, azure);
      cast(u, -0.061, z + 0.373, 0.638, 0.56, 0.56, slate, 0.083, steel);
      cast(x + s * 0.798, 0, z + 0.056, 0.486, 2.406, 0.437, navy);
      for (let i = 0; i < 9; i++) {
        cast(
          x + s * 0.808,
          0.036 + i * 0.247,
          z + 0.277,
          0.45,
          0.182,
          0.174,
          i < 2 ? iron : slate,
          0.041,
          silver,
        );
      }
      rod([x + s * 0.582, 0.043, z + 0.331], [x + s * 0.582, 2.241, z + 0.331], 0.054, steel);
      rod([u, 0.765, z + 0.581], [u, 2.243, z + 0.581], 0.069, arc, 8);
      pipe(
        [
          [u, 0.56, z + 0.58],
          [u, 2.18, z + 0.58],
          [x + 0.92 * s, 2.526, z + 0.58],
          [x + 0.48 * s, 2.637, z + 0.58],
          [x, 2.637, z + 0.58],
        ],
        0.098,
        steel,
        8,
      );
      for (const y of [0.549, 2.22]) cast(u, y, z + 0.538, 0.53, 0.163, 0.34, brass, 0.041, gold);
      beacon(u, 2.89, z, 0.127, orange, honey);
      glow(u, 1.342, z + 0.678, 1.606, 0x20efed, 0.48);
    }
    cast(x, 2.396, z - 0.033, 3.22, 0.656, 1.05, navy, 0.123, steel);
    cast(x, 2.517, z + 0.515, 1.632, 0.969, 0.422, blue, 0.112, azure);
    cast(x, 2.733, z + 0.72, 1.178, 0.53, 0.079, ink, 0.026);
    for (const j of [-1, 0, 1])
      cast(x, 2.963 + j * 0.143, z + 0.762, 0.966, 0.077, 0.092, j ? steel : arc, 0.019);
    for (const v of [door.z + 0.832, door.z + 1.18])
      for (const s of signs) line(x, v - 0.109, x + s * 0.36, v + 0.096, 0.114, foam, 0.008);
    glow(x, 0.415, z + 0.64, 1.832, azure, 0.38);
  }

  // Expansion joints follow the runs of the service deck. Stagger the
  // short welds and interrupt the longer runs at hatches and safety paint.
  const seam = 0x465966,
    worn = 0xa8b4a1,
    ochre = 0xffc363;
  function weld(x, z, u, v) {
    at((x + u) * 0.5, (z + v) * 0.5, 1);
    const dx = u - x,
      dz = v - z,
      l = hypot(dx, dz),
      a = dz / l,
      b = -dx / l;
    line(x, z, u, v, 0.024, seam, -0.005);
    line(x + a * 0.024, z + b * 0.024, u + a * 0.024, v + b * 0.024, 0.018, worn, -0.004);
    for (const t of [0.116, l - 0.116]) {
      const i = x - b * t + a * 0.105,
        j = z + a * t + b * 0.105;
      oval(i, -0.003, j, 0.042, 0.042, seam, 6);
      oval(i + 0.009, -0.001, j - 0.005, 0.025, 0.025, silver, 6);
    }
  }
  function grate(x, z, length, turn = false) {
    at(x, z, 1);
    const mark = (a, b, u, v, w, c, y) =>
      turn ? line(x + b, z + a, x + v, z + u, w, c, y) : line(x + a, z + b, x + u, z + v, w, c, y);
    const l = length * 0.5;
    mark(-l - 0.045, 0, l + 0.045, 0, 0.364, worn, -0.001);
    mark(-l, 0, l, 0, 0.276, navy, 0.002);
    for (let i = -l + 0.074; i < l; i += 0.108) mark(i, -0.132, i + 0.04, 0.132, 0.052, steel, 0.006);
  }
  // The dash runs wrap around the open shaft beside the patrol path.
  for (const s of signs) {
    const wall = s < 0 ? 1.62 : 25.38,
      inner = s < 0 ? 4.78 : 22.22;
    for (const [a, b] of [
      [10.88, 16.61],
      [18.52, 24.38],
    ]) {
      const x = inner + 0.146 * s;
      at(x, a, 1);
      line(x, a, x, b, 0.084, ochre, 0.002);
      line(x + s * 0.108, a, x + s * 0.108, b, 0.037, pearl, 0.001);
      for (let z = a + 0.24; z < b - 0.1; z += 0.67)
        line(x - s * 0.34, z - 0.086, x - s * 0.15, z + 0.109, 0.094, gold, 0.001);
    }
    for (const z of [10.27, 13.87, 17.59, 21.59, 25.05]) {
      const p = s > 0 && z < 12 ? wall - 0.94 : wall;
      const q = z === 17.59 || z === 25.05 ? inner - s * 0.65 : inner;
      weld(p, z, q, z);
    }
    weld(13.5 + s * 9.84, 10.24, 13.5 + s * 9.84, 16.29);
    weld(13.5 + s * 9.52, 18.54, 13.5 + s * 9.52, 24.16);
    for (const z of [11.49, 14.87, 21.917]) {
      const u = s > 0 && z < 12 ? wall - 0.99 : wall;
      grate(u - 0.371 * s, z, 1.31, true);
    }
    for (const z of [17.54, 25.51]) {
      const u = inner - s * 0.58;
      at(u, z, 1);
      line(u, z - 0.631, u, z + 0.631, 0.115, ochre, 0.002);
      for (let i = -2; i <= 2; i++)
        line(u + s * 0.18, z + i * 0.246, u + s * 0.37, z + i * 0.246 - 0.113, 0.082, pearl, 0.003);
      grate(u - s * 0.642, z, 1.32, true);
    }
    // Long wear strips alongside the rear basin, alternating blank
    // inserts with a narrow slotted drain.
    const x = 13.5 + 5.91 * s;
    at(x, 6, 1);
    line(x, 5.23, x, 7.73, 0.082, ochre);
    line(x, 5.23, x - 0.541 * s, 4.688, 0.082, ochre);
    line(x, 7.73, x - 0.589 * s, 8.312, 0.082, ochre);
    line(x - 0.589 * s, 8.312, 13.5 + s * 0.89, 8.312, 0.082, ochre);
    line(x - 0.541 * s, 4.688, 13.5 + s * 0.05, 4.688, 0.082, ochre);
    for (const z of [4.421, 8.572]) grate(13.5 + s * 3.18, z, 2.36);
    weld(x + s * 0.511, 5.137, x + s * 0.511, 8.227);
    weld(x + s * 1.49, 4.254, x + s * 1.49, 9.643);
    weld(x + s * 0.516, 6.76, s < 0 ? 4.758 : 24.236, 6.76);
    weld(x + s * 0.577, 9.654, x + s * 4.22, 9.654);
    weld(13.5 + s * 1.94, 8.434, 13.5 + s * 1.94, 10.53);
    weld(13.5 + s * 4.351, 8.4, 13.5 + s * 4.351, 10.595);
    const end = 13.5 + s * 7.71;
    at(end, 10.719, 1);
    line(13.5 + s * 0.962, 10.73, end, 10.73, 0.113, ochre);
    line(end, 10.73, end + s * 0.73, 11.46, 0.113, ochre);
    line(13.5 + s * 0.962, 10.73, 13.5 + s * 0.866, 11.458, 0.113, ochre);
    for (let j = 0; j < 4; j++) {
      const u = 13.5 + s * (1.33 + j * 0.3);
      line(u, 10.34, u + s * 0.14, 10.589, 0.12, pearl);
    }
    grate(13.5 + s * 5.72, 10.458, 1.66);
    // Small white and ochre distance ticks on the long access aisles.
    for (const z of [13, 20.32, 23.718]) {
      const u = inner + s * 0.551;
      at(u, z, 1);
      for (let i = -1; i <= 1; i++)
        line(u, z + i * 0.14, u + s * (i ? 0.238 : 0.43), z + i * 0.14, 0.074, i ? pearl : ochre);
    }
  }
  weld(7.74, 3.658, 12.941, 3.658);
  weld(14.665, 3.658, 21.313, 3.658);
  for (const x of [8.31, 11.74, 16.182, 18.82, 20.95, 23.063]) weld(x, 1.64, x, 3.617);
  for (const x of [9.65, 17.42, 19.74, 23.79]) grate(x, 1.862, 1.17);
  for (const x of [6.5, 13.5]) grate(x, 3.2, 1.47);
  for (const s of signs) {
    const x = door.x + s * 0.742;
    at(x, 2, 1);
    line(x, 1.55, x, 2.487, 0.093, gold);
    line(x, 2.487, x - s * 0.247, 2.762, 0.093, gold);
    for (let i = 0; i < 3; i++)
      line(x + s * 0.139, 1.649 + 0.307 * i, x + s * 0.436, 1.752 + 0.307 * i, 0.128, ochre);
  }
  // Flush inspection cover. Keep both
  // the two guards and the trainer's three-tile challenge lane unobstructed.
  function hatch(x, z, r) {
    at(x, z, 1);
    for (const [radius, y, c] of [
      [1, -0.004, ink],
      [0.956, 0.001, steel],
      [0.888, 0.005, brass],
      [0.858, 0.009, navy],
      [0.799, 0.013, blue],
    ])
      oval(x, y, z, r * radius, r * radius, c, 36);
    for (let j = 0; j < 12; j++) {
      const a = (j * PI) / 6;
      oval(x + r * 0.926 * cos(a), 0.009, z + r * 0.926 * sin(a), r * 0.026, r * 0.026, iron, 6);
    }
    grille(x, 0.017, z, r * 0.752);
  }
  hatch(13.5, 9.857, 1.018);

  // Scuffed anti-slip paint. Separate flecks in the traffic lanes from
  // darker oil islands and a few bright fragments of old safety lines.
  for (let i = 0; i < 730; i++) {
    const x = range(1.671, 25.334),
      z = range(1.71, 26.41);
    const u = round(x),
      v = round(z);
    if (solid(u, v) || wet(u, v) || hypot(x - 13.5, z - 9.857) < 1.18 || (v === 12 && abs(x - 13.5) < 1))
      continue;
    at(x, z, 1);
    const c = pick([0xc2bc99, 0x687875, 0x637777, 0x4d656b, 0xb4b69f]);
    for (let j = 0; j < 4; j++) {
      const a = x + toss(0.172),
        b = z + toss(0.105),
        r = range(0.023, 0.094);
      line(a, b, a + r, b + toss(0.052), range(0.013, 0.038), c, -0.007);
    }
  }

  // Compressed steel shutter doors in their pockets on either side of
  // the Lilycove opening. No overhead span across the exit camera.
  for (const s of signs) {
    const x = 13 + s * 2.161,
      z = sill + 1.316;
    at(x, z);
    cast(x, -0.153, z, 1.259, 1.191, 2.224, navy, 0.112, slate);
    cast(x, 0.274, z, 1.297, 0.243, 2.311, bronze, 0.063, brass);
    cast(x, 1.008, z, 1.14, 0.237, 2.236, iron, 0.098, steel);
    for (let j = 0; j < 7; j++) {
      const v = z - 0.883 + j * 0.292;
      cast(x, 1.207, v, 1.011, 0.174, 0.148, blue, 0.042, azure);
      cast(x - s * 0.529, 0.37, v, 0.18, 0.862, 0.147, slate, 0.042, silver);
    }
    for (const t of signs) {
      const v = z + 1.067 * t;
      cast(x, -0.074, v, 1.398, 1.421, 0.396, navy, 0.066, steel);
      cast(x, 1.292, v, 1.424, 0.156, 0.415, brass, 0.037, gold);
      for (let j = 0; j < 4; j++)
        line(x - 0.596 + j * 0.317, v - 0.159, x - 0.459 + j * 0.317, v + 0.159, 0.14, iron, 1.452);
    }
    const u = x + s * 0.087;
    turn(
      u,
      z,
      [
        [1.348, 0.553, ink],
        [1.428, 0.561, brass],
        [1.531, 0.514, gold],
        [1.551, 0.458, navy],
        [1.575, 0.397, blue],
      ],
      20,
    );
    grille(u, 1.58, z, 0.369);
    // The polished slide runs inside the shutter edge. Old enamel
    // survives under the end collars, with salt bloom at the wet end.
    const slide = x - s * 0.537;
    pipe(
      [
        [-0.92, verdigris],
        [-0.735, teal],
        [-0.623, steel],
        [-0.25, silver],
        [0.259, foam],
        [s > 0 ? 0.471 : 0.645, steel],
        [0.717, bronze],
        [0.93, rust],
      ].map(([d, c]) => [slide, 1.28, z + d, 0.061, c]),
      0.061,
      steel,
      8,
    );
    for (const d of [-0.768, 0.772]) {
      cast(slide, 1.128, z + d, 0.205, 0.227, 0.161, iron, 0.039, steel);
      turn(
        slide,
        z + d,
        [
          [1.339, 0.062, bronze],
          [1.391, 0.055, gold],
        ],
        6,
      );
    }
    const b = x - s * 0.226;
    turn(
      b,
      z - 0.94,
      [
        [1.363, 0.259, navy],
        [1.566, 0.231, steel],
        [1.627, 0.24, brass],
      ],
      9,
    );
    beacon(b, 1.615, z - 0.94, 0.134, orange, honey);
    glow(b, 1.94, z - 0.89, 2.25, orange, 0.4);
    glow(x - s * 0.641, 0.54, z + 0.24, 1.673, teal, 0.46);
    for (let j = 0; j < 4; j++) {
      const v = z + j * 0.781;
      at(x, v);
      stone(x + s * 0.791, 0.13, v, 0.54, range(0.89, 1.31), 0.82, 0x28566b, 0x508079, toss(0.27));
      garden(x + s * 0.947, 1.056, v, range(0.39, 0.61));
    }
    // A recessed line of guide lamps reads through the spray.
    for (let j = 0; j < 4; j++) {
      const v = z - 0.625 + j * 0.434,
        u = x - s * 0.633;
      rod([u, 0.512, v - 0.104], [u, 0.512, v + 0.104], 0.046, arc);
    }
  }
  at(mouth, sill);
  for (const v of [sill + 0.384, sill + 0.757]) {
    for (const s of signs)
      stroke(
        seq(6, (i) => {
          const u = mouth + s * i * 0.086,
            z = v - 0.053 * i;
          return [u, tide(u, z) + 0.028, z, 0.068 - 0.007 * i, foam];
        }),
        foam,
      );
  }

  // Beyond the switch to Lilycove the tunnel closes in again. The crown
  // is far enough south to sit below the rider in the high field camera.
  for (let j = 0; j < 3; j++) {
    const z = sill + 4.64 + j * 1.46;
    at(13, z);
    const arch = seq(19, (i) => {
      const t = (PI * i) / 18;
      return [13 - 1.943 * cos(t), 0.186 + 2.21 * sin(t), z];
    });
    pipe(arch, 0.234, navy, 9);
    pipe(
      arch.map(([x, y, v]) => [x, y, v - 0.174]),
      0.124,
      steel,
      8,
    );
    for (let i = 0; i < 7; i++) {
      const a = (PI * (i + 0.5)) / 7;
      const x = 13 - 2.09 * cos(a),
        y = 0.212 + 2.31 * sin(a);
      stone(x, y - 0.243, z, 0.754, 0.845, 0.97, 0x242d49, 0x384b63, toss(0.22), 7);
    }
  }

  // Lamps in the working aisles sit in cast guards on the rock face.
  // Their spill picks out warm edges on the copper and mineral deposits.
  for (const s of signs) {
    const x = 13.5 + s * 12.287;
    for (const z of s < 0 ? [10.04, 14.67, 19.42, 25.33] : [5.22, 13.97, 17.77, 22.32]) {
      at(x, z);
      const u = x - 0.117 * s;
      cast(x, 0.022, z, 0.511, 1.434, 0.556, navy, 0.093, blue);
      cast(x, 0.174, z, 0.546, 0.23, 0.697, bronze, 0.04, brass);
      turn(
        u,
        z,
        [
          [1.196, 0.264, ink],
          [1.358, 0.254, steel],
          [1.428, 0.193, bronze],
          [1.512, 0.211, honey],
          [1.878, 0.192, white],
          [1.954, 0.25, bronze],
          [2.031, 0.306, brass],
          [2.168, 0.192, gold],
          [2.205, 0.101, navy],
        ],
        9,
      );
      for (let j = 0; j < 5; j++) {
        const a = (tau * j) / 5,
          i = u + 0.21 * cos(a),
          k = z + 0.21 * sin(a);
        rod([i, 1.374, k], [i, 1.973, k], 0.021, bronze, 4);
      }
      glow(u - 0.13 * s, 1.63, z, 1.54, 0xff8d2d, 0.88);
      glow(u - 0.65 * s, 0.71, z, 2.188, 0xff9f36, 0.32);
    }
    for (let j = 0; j < 16; j++) {
      const z = 2.13 + j * 1.594 + toss(0.463);
      if ((s < 0 && z < 9) || (s > 0 && z > 8 && z < 13)) continue;
      const u = x + s * range(0.233, 0.407);
      at(u, z);
      const h = range(0.415, 1.44);
      stone(u, -0.19, z, 0.602, h, range(0.758, 1.23), 0x385574, 0x57938b, toss(0.133));
      garden(u - 0.117 * s, h * 0.716, z, range(0.37, 0.614));
      for (let k = 0; k < 5; k++) {
        const a = u - 0.473 * s,
          b = z + toss(0.745),
          r = range(0.089, 0.236);
        stone(
          a,
          -0.034,
          b,
          r,
          0.84 * r,
          r * 1.4,
          0x294457,
          pick([0x647170, 0x687c68, 0x428a83]),
          toss(0.72),
          6,
        );
      }
    }
    // Lower, wetter bunches where the jambs enter the stone banks.
    for (let j = 0; j < 6; j++) {
      const u = 13 + s * (3.08 + j * 1.858),
        z = 27.866 + toss(0.18);
      at(u, z);
      stone(u, 0.094, z, 0.892, 0.931, 1.022, 0x324767, 0x4b7667, toss(0.546));
      garden(u, 0.819, z - 0.253, range(0.524, 0.821));
    }
  }

  // Pressure release wheels and bracket feet break up the long runs
  // of red intake pipe. A dark recess shows between the painted spokes.
  function valve(x, y, z) {
    at(x, z);
    turn(
      x,
      z,
      [
        [y, 0.132, iron],
        [y + 0.187, 0.115, bronze],
        [y + 0.208, 0.073, brass],
      ],
      8,
    );
    pipe(
      seq(17, (i) => [x + 0.253 * cos((i * PI) / 8), y + 0.236, z + 0.253 * sin((i * PI) / 8)]),
      0.037,
      red,
      6,
    );
    for (let j = 0; j < 3; j++) {
      const a = (j * tau) / 3;
      rod([x, y + 0.18, z], [x + 0.252 * cos(a), y + 0.239, z + 0.252 * sin(a)], 0.026, brass, 5);
    }
    turn(
      x,
      z,
      [
        [y + 0.18, 0.07, navy],
        [y + 0.283, 0.067, silver],
      ],
      6,
    );
  }
  for (const [x, z] of [
    [2, 6.88],
    [3, 5.692],
    [4, 4.96],
    [25, 2.328],
    [25, 9.96],
  ]) {
    valve(x, 0.763, z);
    for (const k of signs) {
      cast(x, 0.41, z + 0.45 * k, 0.941, 0.084, 0.174, slate);
      cast(x, 0.845, z + 0.45 * k, 0.807, 0.062, 0.127, iron, 0.022, steel);
      for (const s of signs)
        rod([x + s * 0.41, 0.452, z + 0.45 * k], [x + s * 0.41, 0.879, z + 0.45 * k], 0.034, bronze, 5);
    }
  }
  // Overhead conduits turn down behind the header. Two diagonal braces
  // stand out against the dark rock rather than crossing a walkable tile.
  for (const [a, b] of [
    [1.741, 5.24],
    [5.9, 12.16],
    [14.78, 20.67],
  ]) {
    const z = a < 5 ? 2.52 : 0.445;
    at((a + b) * 0.5, z);
    for (let j = 0; j < 2; j++) {
      const v = z + 0.32 * j;
      pipe(
        [
          [a - 0.144, 2.977, v],
          [a - 0.144, 3.153, v],
          [a, 3.321, v],
          [a + 0.231, 3.348, v],
          [b - 0.241, 3.348, v],
          [b, 3.313, v],
          [b + 0.12, 3.147, v],
          [b + 0.12, 2.962, v],
        ],
        0.117,
        j ? slate : bronze,
      );
    }
    for (let x = a + 0.528; x < b; x += 1.62)
      cast(x, 3.074, z + 0.158, 0.203, 0.441, 0.793, iron, 0.047, steel);
  }
  for (const x of [2.46, 4.18, 8.36, 17.3, 19.58]) {
    const z = x < 5 ? 2.414 : 0.262;
    at(x, z);
    rod([x, 3.026, z + 0.88], [x, 3.954, z - 0.49], 0.096, navy);
    rod([x, 3.091, z + 0.895], [x, 3.516, z + 0.246], 0.114, brass);
  }
  // Blue mussel shells and salt fern colonies along the damp quay.
  for (const s of signs) {
    for (const z of [13.03, 15.88, 20.97, 23.71]) {
      const x = 13.5 + s * 7.495;
      at(x, z);
      garden(x, 0.296, z, 0.434);
      for (let j = 0; j < 8; j++) {
        const u = x - s * range(0.119, 0.354),
          v = z + toss(0.423);
        const r = range(0.041, 0.097);
        stone(u, 0.211, v, r, r * 1.49, r * 0.82, navy, pick([0x548798, 0x808b9c, 0x4d507d]), toss(1), 5);
      }
    }
  }

  // Twin guide shoes vanish into the deeper water. Ripple offsets are
  // shared across each pair of bright and shadow edges, like a refracted
  // outline. The rails are painted under the wake and carry no collision.
  for (const s of signs) {
    for (const [z, step, n] of [
      [12.686, 0.095, 16],
      [16.37, -0.086, 10],
      [19.55, 0.088, 13],
      [24.36, -0.079, 13],
    ]) {
      const x = (z > 18 ? 13 : 13.5) + s * (z > 18 ? 0.95 : 1.214);
      at(x, z);
      const strip = seq(n, (i) => {
        const v = z + step * i,
          u = x + 0.031 * cos(v * 11) + 0.024 * sin(19 * v + x);
        return [u, v, 0.36 * (1 - i / n) ** 1.5];
      });
      for (const k of signs)
        stroke(
          strip.map(([a, v, strength]) => {
            const u = a + k * 0.058;
            return [u, tide(u, v) + 0.012, v, 0.056, mix(sea(u, v), k > 0 ? 0x74e9d9 : 0x0a2353, strength)];
          }),
          teal,
        );
    }
    // Cross ripples from the hoists break their reflections into shards.
    const x = 13 + s * 3;
    at(x, 19.72);
    for (let j = 0; j < 15; j++) {
      const v = 19.644 + j * 0.096,
        u = x + toss(0.15);
      const r = range(0.105, 0.331);
      const c = mix(sea(u, v), j < 9 ? navy : gold, range(0.09, 0.28) * (1 - j / 20));
      stroke(
        [
          [u - r, tide(u - r, v) + 0.014, v, 0.005],
          [u, tide(u, v) + 0.015, v + 0.033, 0.038],
          [u + r, tide(u + r, v) + 0.014, v, 0.007],
        ],
        c,
      );
    }
  }

  // Flush nonskid treads on the four crane aprons. Keep the seams and
  // drain covers in the contact pass, below the field actors' soles.
  for (const [x, z, s] of buoys) {
    at(x + s, z, 1);
    for (let j = 0; j < 3; j++) {
      const u = x + s * (1.714 + j * 1.08);
      if (u < 5.31 || u > 21.7) continue;
      for (let k = 0; k < 4; k++) {
        const v = z + 0.062 + k * 0.291;
        for (const t of signs) line(u, v, u + 0.158 * s, v + t * 0.098, 0.038, 0x8d9d99, -0.002);
      }
    }
  }
  // Shoulder ribs over the dark end of the tunnel, soft moss in the
  // joints. The sightline out of the lock stays open above the exit.
  for (const s of signs) {
    const x = 13 + s * 0.983,
      z = sill + 4.46;
    at(x, z);
    pipe(
      [
        [x + s * 0.97, 0.31, z],
        [x + s * 0.862, 1.642, z],
        [x + s * 0.477, 2.414, z],
        [x + s * 0.163, 2.693, z],
        [x - s * 0.274, 2.87, z],
        [13, 2.97, z],
      ],
      0.143,
      iron,
    );
    pipe(
      [
        [x + s * 0.97, 0.31, z - 0.074],
        [x + s * 0.862, 1.642, z - 0.115],
        [x + s * 0.477, 2.414, z - 0.115],
        [x + s * 0.163, 2.693, z - 0.115],
        [x - s * 0.274, 2.87, z - 0.115],
        [13, 2.97, z - 0.115],
      ],
      0.067,
      brass,
    );
    garden(x + s * 0.184, 2.566, z + 0.114, 0.603);
    garden(x + s * 0.97, 1.744, z + 0.039, 0.674);
  }

  // Accumulate local lamp bounce before packing. Restrict each emitter
  // to the chunks it touches, including faces crossing a chunk boundary.
  const material = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.82 });
  for (const { xyz, rgb, idx, kind } of chunks.values()) {
    if (!idx.length) continue;
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    g.computeBoundingBox();
    const normal = g.attributes.normal.array;
    for (const { x, y, z, r, c } of lamps) {
      if (g.boundingBox.distanceToPoint(V(x, y, z)) > r) continue;
      for (let i = 0; i < xyz.length; i += 3) {
        const dx = x - xyz[i],
          dy = y - xyz[i + 1],
          dz = z - xyz[i + 2];
        const d2 = dx * dx + dy * dy + dz * dz;
        if (d2 >= r * r) continue;
        const facing = dx * normal[i] + dy * normal[i + 1] + dz * normal[i + 2];
        const k = (1 - d2 / (r * r)) ** 3 * (0.21 + (0.79 * max(0, facing)) / Math.sqrt(d2 + 0.032));
        rgb[i] += k * c.r;
        rgb[i + 1] += k * c.g;
        rgb[i + 2] += k * c.b;
      }
    }
    g.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
    const mesh = new T.Mesh(g, material);
    mesh.userData.fieldMaterial = kind;
    mesh.receiveShadow = true;
    mesh.castShadow = kind === 0;
    root.add(mesh);
  }
}
