// Cave of Origin • the spring beneath Sootopolis
export const name = "Cave of Origin B1F";
export const indoor = true;
// Local 1 uses graphic 133 and the cartridge's Wallace hide flag.
export const actors = { 1: 8 };

export default function spring({ T, root, map, random }) {
  const { PI, sin, cos, abs, min, max, exp, hypot, floor, round, atan2 } = Math;
  const tau = 2 * PI,
    range = (a, b) => a + random() * (b - a);
  const pick = (list) => list[floor(random() * list.length)];
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = T.MathUtils.smoothstep;
  const bell = (x) => exp(-x * x);
  const paints = new Map();
  function color(c) {
    if (c.isColor) return c;
    if (!paints.has(c)) paints.set(c, new T.Color(c));
    return paints.get(c);
  }
  const mix = (a, b, t) =>
    color(a)
      .clone()
      .lerp(color(b), max(0, min(1, t)));
  const lit = (a, t) => color(a).clone().multiplyScalar(t);
  const dark = 0x17152f,
    plum = 0x432e4a,
    shale = 0x645064,
    clay = 0xac7362;
  const salt = 0xffdfa0,
    ochre = 0xb86532,
    gold = 0xffba56,
    bronze = 0x874132;
  const jade = 0x166561,
    moss = 0x559051,
    lime = 0xb2d95d;
  const amber = lit(0xffab38, 2.32),
    pearl = lit(0xffedab, 2.23);
  const glow = lit(0x63ffed, 2.14),
    aqua = 0x31e9d7,
    sea = 0x135372;
  const rose = 0xed476c,
    pink = 0xffa998;

  // Shared vertices give the bevels a soft roll into the cut faces.
  const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  const pos = [],
    rgb = [],
    faces = [];
  const next = () => pos.length / 3;
  function pt(x, y, z, c, k = 1) {
    const p = color(c);
    rgb.push(p.r * k, p.g * k, p.b * k);
    return pos.push(x, y, z) / 3 - 1;
  }
  const tri = (a, b, c) => faces.push(a, b, c);
  const quad = (a, b, c, d) => faces.push(a, b, d, b, c, d);
  function join(a, b, n, closed = true) {
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const j = (i + 1) % n;
      quad(a + i, b + i, b + j, a + j);
    }
  }
  function cap(a, b, n) {
    for (let i = 0; i < n; i++) tri(a + i, b, a + ((i + 1) % n));
  }
  function finish(label) {
    if (!faces.length) return;
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
    g.setIndex(faces);
    g.computeVertexNormals();
    const mesh = new T.Mesh(g, material);
    mesh.name = label;
    root.add(mesh);
    pos.length = rgb.length = faces.length = 0;
  }

  // A turned profile, in order from the foot up to the lip.
  function turn(x, z, rows, n = 16, angle = 0) {
    let last;
    for (const [y, r, c, k] of rows) {
      const start = next();
      for (let j = 0; j < n; j++) {
        const a = angle + (tau * j) / n;
        pt(x + r * cos(a), y, z + r * sin(a), c, k);
      }
      if (last !== undefined) join(last, start, n);
      last = start;
    }
    const [y, , c, k] = rows.at(-1);
    cap(last, pt(x, y, z, c, k), n);
  }
  function bead(x, y, z, r, h, c, n = 6) {
    const b = pt(x, y - h, z, c, 0.52),
      a = next();
    for (let i = 0; i < n; i++) pt(x + r * cos((tau * i) / n), y, z + r * sin((tau * i) / n), c);
    const top = pt(x, y + h, z, c, 1.08);
    for (let i = 0; i < n; i++) tri(b, a + i, a + ((i + 1) % n));
    cap(a, top, n);
  }

  // A swept circular section for roots, filigree, and water jets.
  function thread(path, n = 5) {
    let u;
    const p = path.map(([x, y, z]) => new T.Vector3(x, y, z));
    path.forEach(([x, y, z, r, c], i) => {
      const t = p[min(i + 1, p.length - 1)]
        .clone()
        .sub(p[max(i - 1, 0)])
        .normalize();
      if (!u) u = abs(t.y) > 0.86 ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 1, 0);
      const v = u.clone().cross(t).normalize();
      u = t.clone().cross(v);
      const start = next();
      for (let j = 0; j < n; j++) {
        const a = (tau * j) / n,
          dx = r * cos(a),
          dz = r * sin(a);
        pt(x + u.x * dx + v.x * dz, y + u.y * dx + v.y * dz, z + u.z * dx + v.z * dz, c);
      }
      if (i) join(start - n, start, n);
    });
  }

  // Individually split clasts. The talus, moss cushions and gravel use
  // the same fracture profile at different scales.
  function stone(x, y, z, w, h, d, c, top = c, angle = 0, n = 8) {
    const phase = range(0, tau),
      tilt = range(-0.19, 0.19),
      slope = range(-0.15, 0.15);
    const u = cos(angle),
      v = sin(angle),
      chunky = h > 0.14;
    const base = next();
    const profile = chunky
      ? [
          [0.88, -0.52, 0.36],
          [1, 0.26, 0.61],
          [0.83, 0.79, 0.86],
          [0.61, 0.95, 1],
        ]
      : [
          [1, -0.21, 0.47],
          [0.74, 0.82, 0.96],
        ];
    for (const [s, f, k] of profile) {
      const b = next(),
        dye = mix(c, top, ease(f, 0.12, 1));
      for (let i = 0; i < n; i++) {
        const a = (tau * i) / n,
          r = s * (1 + 0.12 * sin(phase + 3 * a) + 0.07 * cos(phase + 5 * a + f));
        const dx = cos(a) * r,
          dz = sin(a) * r;
        pt(
          x + u * w * dx - v * d * dz,
          y + h * (f + tilt * dx + slope * dz),
          z + v * w * dx + u * d * dz,
          dye,
          k * (0.94 + 0.08 * sin(phase + 7 * a)),
        );
      }
      if (b > base) join(b - n, b, n);
    }
    cap(next() - n, pt(x, y + h, z, top), n);
  }

  const gate = map.warps[0],
    wallace = map.events.find((e) => e.id === 1);
  const stones = [];
  for (let z = 0; z < map.height; z++)
    for (let x = 0; x < map.width; x++) if (map.tile(x, z) === 0x330) stones.push({ x, z });
  const { x: cx, z: cz } = stones[4]; // middle of the nine, in cartridge scan order
  const water = -0.41;

  // 31b is used on BOTH elevations. Trace the lower pocket from its
  // central stone up to the cliff faces and the 324 lip under Wallace.
  // The lip is walkable. Only the pocket is below the walking plane.
  const basin = new Set([cz * map.width + cx]);
  for (const cell of basin) {
    for (const i of [cell - 1, cell + 1, cell - map.width, cell + map.width]) {
      const id = map.tile(i % map.width, floor(i / map.width));
      if (id === 0x31b || id === 0x330) basin.add(i);
    }
  }
  const walk = (x, z) => !map.solid(round(x), round(z)) && !basin.has(round(z) * map.width + round(x));
  // Both shores are star-shaped about the spring. Round only the corners
  // of the cartridge contour, keeping even the one-tile galleries clear.
  const N = 240;
  const samples = Array.from({ length: N }, (_, i) => {
    const a = (tau * i) / N;
    let lo = 8,
      hi = 0;
    for (let r = 2.5; r < 8.5; r += 0.015) {
      if (walk(cx + r * cos(a), cz + r * sin(a))) {
        lo = min(r, lo);
        hi = r;
      }
    }
    return { lo, hi };
  });
  const shore = samples.map((_, i) => {
    const a = (tau * i) / N,
      u = cos(a),
      v = sin(a);
    let lo = 0,
      hi = 0;
    for (let j = -4; j <= 4; j++) {
      const p = samples[(i + j + N) % N],
        k = (5 - abs(j)) / 25;
      lo += p.lo * k;
      hi += p.hi * k;
    }
    const noise = 0.048 * sin(15 * a) + 0.031 * cos(29 * a);
    const lip = lo + 0.04 + noise;
    const lake = lip - 0.19 - 0.53 * (1 - ease(v, 0.24, 0.8)) + 0.041 * sin(23 * a);
    return { a, u, v, lip, lake, edge: hi + 0.14 + noise };
  });
  const shoreAt = (a) => shore[(round((a * N) / tau) + N) % N];
  const north = (x, z) => bell((x - gate.x) / 0.84) * ease(gate.z + 0.95 - z, 0, 1);
  const dais = (x, z) => bell((x - wallace.x) / 2.3) * bell((z - wallace.z - 0.38) / 0.95);
  function ground(x, z, t) {
    const wear = sin(x * 3.8 - z * 2 + 0.54 * sin(z * 5)) + sin(z * 4.3 + x * 1.6);
    const flake = sin(13 * x + 8 * z) * cos(17 * z - 11 * x);
    const k = t + 0.046 * wear + 0.022 * flake;
    const lane = bell((k - 0.48) / 0.36);
    let c = mix(0x694455, 0xd69564, 0.12 + 0.68 * lane + 0.1 * wear);
    c = mix(c, 0xf6c783, 0.21 * lane + 0.55 * dais(x, z) + 0.38 * north(x, z));
    c = mix(c, 0x466349, (0.38 + 0.24 * wear) * ease(abs(k - 0.47), 0.22, 0.49));
    c = mix(c, 0x38545b, 0.46 * ease(0.21 - k, 0, 0.23));
    c = mix(c, 0x271b36, 0.87 * ease(k, 0.72, 1));
    return lit(c, 0.91 + 0.08 * flake + 0.043 * cos(17 * z + wear + x * 4) + range(-0.06, 0.06));
  }
  const steps = 19;
  for (let j = 0; j <= steps; j++) {
    const b = next();
    for (const { u, v, lip, edge } of shore) {
      const t = 1 - (j + (j && j < steps ? range(-0.29, 0.29) : 0)) / steps;
      const r = lerp(lip, edge + 0.23, t),
        x = cx + r * u,
        z = cz + r * v;
      pt(x, 0, z, ground(x, z, t));
    }
    if (j) join(b - N, b, N);
  }
  // Rolled turf edge, fractured rock, then a wet mineral line descending
  // into the pool. The south edge stays low for the conversation.
  for (const [t, y, flute, c] of [
    [0.09, 0.018, 0.025, 0x736b4b],
    [0.27, 0.058, 0.044, 0x7f9450],
    [0.5, 0.031, 0.07, 0x616547],
    [0.65, -0.056, 0.06, 0x5b424a],
    [0.67, -0.11, 0.052, 0x35293d],
    [0.81, -0.19, 0.05, 0x554451],
    [0.9, -0.31, 0.038, 0x1c4752],
    [0.92, -0.365, 0.019, 0x42877a],
    [1, -0.39, 0.011, 0x81d7ac],
    [1.15, -0.62, 0.012, 0x103e57],
  ]) {
    const b = next();
    for (const { a, u, v, lip, lake } of shore) {
      const r = lerp(lip, lake, t) + 0.031 * sin(44 * a + t);
      const vein = 0.54 * sin(17 * a) + 0.34 * cos(29 * a + t) + 0.24 * sin(83 * a);
      pt(cx + r * u, y + flute * vein, cz + r * v, c, 0.9 + 0.31 * vein);
    }
    join(b - N, b, N);
  }
  finish("Ochre gallery and undercut shore");

  // Folded blades with an arched midrib. For flowers the margin curls up
  // and the throat is darker than the thin, backlit ends of the petals.
  function blade(x, y, z, a, len, w, h, bend, base, tip, steps = 4, cup = 0, twist = 0) {
    const u = cos(a),
      v = sin(a);
    let last = pt(x, y, z, base, 0.74);
    for (let i = 1; i < steps; i++) {
      const t = i / steps,
        f = sin(PI * t),
        b = next();
      const dye = mix(base, tip, t);
      for (let k = -1; k <= 1; k++) {
        const s = w * (twist * f + k * f ** 0.72);
        pt(
          x + u * len * t - v * s,
          y + h * t + f * (bend + abs(k) * cup),
          z + v * len * t + u * s,
          dye,
          k === 0 ? 1.13 : k > 0 ? 0.79 : 1,
        );
      }
      if (i === 1) {
        tri(last, b + 1, b);
        tri(last, b + 2, b + 1);
      } else join(b, last, 3, false);
      last = b;
    }
    const p = pt(x + u * len, y + h, z + v * len, tip);
    tri(last, last + 1, p);
    tri(last + 1, last + 2, p);
  }
  function lotus(x, y, z, r, white = false) {
    const seed = range(0, tau);
    for (let i = 0; i < 15; i++) {
      const a = seed + (i * tau) / 8 + (i > 7 ? 0.38 : 0);
      const l = i < 8 ? 1 : 0.64;
      blade(
        x,
        y,
        z,
        a,
        r * l,
        r * l * 0.34,
        r * (i < 8 ? 0.36 : 0.69),
        -0.078 * r,
        white ? 0xe59264 : 0xb71f61,
        white ? pearl : 0xffc7b4,
        5,
        0.12 * r,
      );
    }
    bead(x, y + 0.38 * r, z, 0.28 * r, 0.23 * r, amber, 8);
    for (let i = 0; i < 8; i++) {
      const a = (i * tau) / 8;
      bead(x + cos(a) * r * 0.19, y + 0.54 * r, z + sin(a) * r * 0.19, 0.053 * r, 0.084 * r, pearl, 4);
    }
  }

  // The spring drops to lapis in the middle. Streak the reflections
  // southward from the actual stone positions, broken up by short waves.
  function pool(x, z, d) {
    const wave = sin(17 * z + 4 * x + sin(6 * x)) + 0.55 * sin(43 * z - 7 * x) + 0.36 * cos(24 * x + 15 * z);
    const r = hypot(x - cx, z - cz),
      a = atan2(z - cz, x - cx);
    const curl = sin(6 * a + 2.6 * r + 0.45 * wave) + 0.41 * sin(14 * a - 3 * r);
    const deep = 0x081e52,
      blue = 0x126793;
    const k = ease(d + 0.18 * curl, 0, 2.24);
    let c = mix(0x25cbb4, blue, ease(d + 0.12 * curl, 0.09, 1.28));
    c = mix(c, deep, k * (0.91 + 0.074 * wave));
    c = mix(c, 0x0feddc, 0.78 * bell((r - 0.72) / 0.4));
    let shadow = 0,
      flare = 0,
      rim = 0;
    for (const p of stones) {
      const u = x - p.x,
        v = z - p.z,
        reach = p.z < 10 ? 1.54 : 0.88;
      if (abs(u) > 1.2 || v < -0.92 || v > reach + 0.42) continue;
      const w = hypot(u, v);
      const smear = bell((u + 0.092 * wave) / (0.29 + 0.03 * wave)) * bell((v - 0.43) / reach);
      shadow = max(shadow, 0.89 * smear);
      rim = max(rim, 0.38 * bell((w - 0.56 - 0.034 * wave) / 0.13));
      if (p.z === 7 || (p.x === cx && p.z === cz))
        flare = max(flare, smear * bell((v - reach * 0.84) / 0.39) * max(0.02, 0.56 + 0.4 * wave));
    }
    c = mix(c, 0x101f42, shadow);
    c = mix(c, aqua, rim);
    c = mix(c, 0xffbd66, 0.69 * flare);
    // Caustic lace on the shallow shelf.
    const net = cos(x * 9 + 1.6 * sin(4 * z)) + sin(13 * z + sin(8 * x)) + 0.43 * sin(14 * x - 7 * z);
    c = mix(c, 0x81ffe0, 0.24 * bell(net / 0.29) * (1 - k));
    return lit(c, (0.92 + 0.09 * wave + 0.12 * curl) * (0.41 + 0.59 * ease(d, -0.04, 0.25)));
  }
  const rings = 38;
  for (let j = 0; j < rings; j++) {
    const b = next();
    for (const { u, v, lake } of shore) {
      const r = lerp(lake + 0.055, 0.44, j / (rings - 1));
      const x = cx + u * r,
        z = cz + v * r;
      pt(x, water, z, pool(x, z, lake - r));
    }
    if (j) join(b - N, b, N);
  }
  cap(next() - N, pt(cx, water, cz, sea), N);

  // Taper each reflection to hairline ends rather than closing a circle.
  function ripple(x, z, r, a, span, w, c, y = water + 0.009) {
    const count = max(5, round(r * span * 12));
    for (let i = 0; i <= count; i++) {
      const t = i / count,
        b = a + span * t,
        k = sin(PI * t),
        p = next();
      for (const s of [1, -1]) {
        const d = r + s * (0.0018 + k * w) + 0.009 * sin(8 * b + r * 9);
        pt(x + d * cos(b), y, z + d * sin(b), c, 0.48 + 0.61 * k);
      }
      if (i) join(p, p - 2, 2, false);
    }
  }
  for (const { x, z } of stones) {
    for (let i = 0; i < 4; i++) {
      const a = range(0, tau);
      ripple(x, z, 0.47 + i * 0.084, a, range(0.8, 2.3), range(0.005, 0.014), i === 0 ? glow : 0x44c5d2);
    }
  }
  for (let i = 0; i < 165; i++) {
    const { u, v, lake } = pick(shore),
      r = range(0.52, lake - 0.12);
    const x = cx + u * r,
      z = cz + v * r,
      l = range(0.024, 0.22);
    const c = pick([0x87f4e2, 0x229aba, 0x65cee5, 0x40c9c6, glow]);
    const p = next(),
      y = water + 0.006;
    pt(x - l * 0.5, y, z, c, 0.55);
    pt(x, y, z + 0.009, c);
    pt(x + l * 0.5, y, z + 0.004, c, 0.63);
    pt(x - 0.01, y, z - 0.009, c);
    quad(p, p + 1, p + 2, p + 3);
  }
  finish("Reflections in the deep spring");

  // Crescent notches, radial pleats and a pale rolled edge on each pad.
  function pad(x, z, r, a) {
    const green = pick([0x479956, 0x67a64f, 0x258269]),
      y = water + 0.024;
    const b = next(),
      n = 16;
    for (const t of [0.98, 0.87, 0.19]) {
      const start = next();
      for (let j = 0; j <= n; j++) {
        const p = a + (j * (tau - 0.35)) / n,
          s = t * r * (1 + 0.042 * sin(5 * p));
        const fold = 0.08 * cos(3 * p) + 0.039 * (j % 2);
        pt(
          x + s * cos(p),
          y + s * (fold + (t > 0.9 ? 0.053 : 0)),
          z + s * sin(p),
          t > 0.9 ? 0xa4cc6c : green,
          j % 2 ? 0.8 : 1,
        );
      }
      if (start !== b) join(start - n - 1, start, n + 1, false);
    }
    const tip = pt(x, y, z, jade);
    for (let j = 0; j < n; j++) tri(b + 2 * (n + 1) + j, tip, b + 2 * (n + 1) + j + 1);
  }
  for (const [x, z, r, white] of [
    [6.43, 10.17, 0.24, false],
    [10.37, 11.92, 0.19, true],
    [11.81, 7.98, 0.27, false],
    [7.69, 6.25, 0.18, true],
    [8.02, 11.63, 0.15, false],
  ]) {
    for (let j = 0; j < 5; j++) {
      const a = 1.32 * j;
      pad(x + 1.34 * r * cos(a), z + 1.25 * r * sin(a), r * range(0.55, 1.02), a + 1);
    }
    lotus(x, water + 0.042, z, r, white);
  }
  // Petals collect in eddies, with a few caught on their sides.
  for (let i = 0; i < 118; i++) {
    const a = range(-1, 5.28),
      s = range(-0.32, 0.32);
    const r = 1.94 + 0.57 * sin(3 * a + 0.4) + s,
      x = cx + r * cos(a),
      z = cz + r * sin(a);
    if (stones.some((p) => hypot(p.x - x, p.z - z) < 0.49)) continue;
    const l = range(0.074, 0.167);
    blade(
      x,
      water + 0.016,
      z,
      a + 1.25 + range(-0.72, 0.72),
      l,
      l * 0.32,
      random() ** 4 * 0.055,
      -0.006,
      pick([rose, rose, 0xff8577, gold]),
      pick([pink, 0xffefd3, pearl]),
      4,
      0.014,
    );
  }
  finish("Lotuses and drifting petals");

  // Small flowering tendrils root in the joints of the masonry.
  function ivy(x, y, z, length, dx, dz, bloom) {
    const count = max(4, round(length * 9)),
      phase = range(0, tau),
      path = [];
    for (let i = 0; i <= count; i++) {
      const t = i / count,
        a = phase + t * 5,
        f = sin(PI * t);
      const px = x + t * dx + 0.059 * f * cos(a),
        pz = z + t * dz + 0.062 * f * sin(a);
      path.push([px, y - length * t, pz, 0.017 - 0.011 * t, 0x49714a]);
      const side = i % 2 ? 1 : -1,
        r = (1 - 0.58 * t) * range(0.108, 0.192);
      blade(
        px,
        y - length * t,
        pz,
        1.52 + side * 1.04 + 0.41 * sin(a),
        r,
        r * 0.47,
        -r * 0.81,
        0.024,
        jade,
        i % 3 ? 0x8fbd51 : lime,
        3,
        -0.018,
      );
      if (bloom && i > count * 0.55)
        bead(px + 0.04 * side, y - length * t - 0.026, pz + 0.054, 0.042, 0.068, i < count ? rose : pink, 5);
    }
    thread(path, 4);
  }

  // Amber light in a bronze lotus cage, repeated at the stair and spring.
  function lamp(x, y, z, s) {
    const profile = [
      [0, 0.17, bronze],
      [0.055, 0.22, gold],
      [0.1, 0.14, ochre],
      [0.14, 0.12, pearl],
      [0.38, 0.155, amber],
      [0.45, 0.122, pearl],
      [0.47, 0.213, bronze],
      [0.51, 0.22, gold],
      [0.54, 0.17, 0x426355],
      [0.63, 0.076, jade],
      [0.66, 0.048, gold],
    ];
    turn(
      x,
      z,
      profile.map(([dy, r, c]) => [y + dy * s, r * s, c]),
      10,
    );
    for (let i = 0; i < 5; i++) {
      const a = (i * tau) / 5;
      thread(
        [
          [0.08, 0.158],
          [0.23, 0.158],
          [0.39, 0.169],
          [0.47, 0.152],
        ].map(([h, r]) => [x + cos(a) * r * s, y + h * s, z + sin(a) * r * s, 0.016 * s, bronze]),
        4,
      );
      blade(x, y + 0.05 * s, z, a + 0.46, 0.236 * s, 0.085 * s, 0.164 * s, -0.042 * s, bronze, gold, 4);
    }
    bead(x, y + 0.69 * s, z, 0.057 * s, 0.091 * s, amber);
  }

  // Recess a scallop into each of the eight faces. Two raised lips catch
  // the key while the interior of the flutes stays cool with reflected light.
  function shaft(x, z, lo, hi, r, broken, phase) {
    const n = 40,
      fracture = [];
    for (let i = 0; i < n; i++) {
      const a = phase + (tau * i) / n;
      fracture.push(broken ? 0.08 * sin(a * 4) + 0.119 * cos(a) + range(-0.036, 0.036) : 0);
    }
    let last;
    for (const [t, c, inset] of [
      [0, 0x274951, 0],
      [0.045, 0x637770, 0],
      [0.11, 0xbbaa7c, 0.3],
      [0.185, 0x998267, 1],
      [0.39, 0xa07d64, 1],
      [0.62, 0xd0ae79, 1],
      [0.79, 0xdbc78e, 1],
      [0.888, 0xbc9366, 0.35],
      [0.93, 0xac855d, 0],
      [0.978, 0x64534b, 0],
      [1, 0xb49b6d, 0],
    ]) {
      const b = next();
      for (let i = 0; i < n; i++) {
        const a = phase + (tau * i) / n,
          q = i % 5;
        const curve = sin(PI * t);
        const groove = inset * [1, 0.74, 0, 0, 0.74][q];
        const stain = sin(4 * a + 4 * t) + 0.44 * cos(7 * a - 6 * t);
        const lichen = ease(stain - 0.41 * t, 0.38, 1.28);
        // Warm arrises face the font. The damp recesses retain verdigris.
        const facing = max(0, cos(a - atan2(cz - z, cx - x)));
        const shade = mix(c, 0x328479, lichen * 0.81);
        shade.lerp(color(salt), 0.33 * facing * (1 - groove) * curve);
        const radius =
          r *
          (1 - (0.14 + 0.078 * lichen) * groove - 0.056 * t + 0.022 * curve * stain + range(-0.018, 0.018));
        const y = lerp(lo, hi, t) + fracture[i] * t + 0.033 * curve * cos(a * 8);
        pt(
          x + radius * cos(a),
          y,
          z + radius * sin(a),
          shade,
          (1 - 0.69 * groove) * (0.89 + 0.47 * facing + range(-0.1, 0.1) + 0.13 * stain),
        );
      }
      if (last !== undefined) join(last, b, n);
      last = b;
    }
    if (broken) {
      // Two splits run down into the core of the exposed stone. Sink
      // their edges into the cut so the mineral veins follow the fracture.
      const cut = next();
      for (let i = 0; i < n; i++) {
        const a = phase + (tau * i) / n;
        const crack = i === 5 || i === 27;
        const y = hi + fracture[i] * 0.58 - (crack ? 0.076 : 0.014);
        pt(x + r * 0.59 * cos(a), y, z + r * 0.59 * sin(a), crack ? 0x43323d : 0xc7ad89);
      }
      join(last, cut, n);
      cap(cut, pt(x, hi - 0.052, z, 0x957856), n);
    } else cap(last, pt(x, hi - 0.014, z, 0xb49a73), n);
    // Pairs of engraved chevrons with tiny pieces of surviving enamel.
    for (let i = 0; i < 8; i++) {
      const a = phase + (i * PI) / 4,
        u = cos(a),
        v = sin(a);
      if (broken && v < 0.5) continue;
      const y = lerp(lo, hi, 0.59) + fracture[i * 5] * 0.59;
      const size = min(0.167, (hi - lo) * 0.22),
        b = next();
      for (const [dx, dy, s, c] of [
        [0, -1, 0.88, ochre],
        [-0.068, 0, 0.907, bronze],
        [0, 1, 0.88, gold],
        [0.068, 0, 0.907, ochre],
        [0, 0, 1.009, i % 3 ? jade : aqua],
      ]) {
        pt(x + r * u * s - v * dx, y + dy * size, z + r * v * s + u * dx, c);
      }
      for (let j = 0; j < 4; j++) tri(b + j, b + ((j + 1) % 4), b + 4);
    }
  }

  function pier(x, z) {
    const back = z === cz - 2,
      front = z > cz,
      center = x === cx;
    const cracked = (x < cx && z === cz) || (x > cx && front) || center;
    const h = center
      ? 0.316
      : back
        ? x < cx
          ? 1.71
          : 1.83
        : front
          ? x < cx
            ? 0.86
            : 0.68
          : x < cx
            ? 1.32
            : 1.51;
    const a = range(0, 0.42),
      r = back ? 0.316 : 0.301;
    turn(
      x,
      z,
      [
        [-0.51, 0.475, sea],
        [-0.371, 0.48, 0x266463],
        [-0.332, 0.467, 0x60c3a8],
        [-0.305, 0.434, 0x567768],
        [-0.24, 0.433, 0x748468],
        [-0.185, 0.374, 0xac9263],
        [-0.177, 0.338, 0x443542],
        [-0.135, 0.334, bronze],
        [-0.119, 0.359, gold],
        [-0.072, 0.356, ochre],
        [-0.047, 0.329, salt],
      ],
      12,
      a,
    );
    if (center && front) {
      turn(
        x,
        z,
        [
          [-0.056, 0.312, 0x67635b],
          [-0.014, 0.285, 0x82a573],
          [0.003, 0.194, jade],
          [0.006, 0.165, 0xd69444],
          [0.007, 0.131, 0x28434e],
        ],
        12,
      );
      bead(x, 0.013, z, 0.082, 0.042, aqua);
      return;
    }
    const top = cracked ? h : h - 0.215;
    shaft(x, z, -0.064, top, r, cracked, a);
    if (!cracked) {
      turn(
        x,
        z,
        [
          [h - 0.256, r * 0.94, 0x4a3441],
          [h - 0.23, 0.323, bronze],
          [h - 0.2, 0.35, gold],
          [h - 0.174, 0.354, ochre],
          [h - 0.145, 0.34, 0x5d4247],
          [h - 0.075, 0.392, 0xb38962],
          [h - 0.057, 0.407, 0xf3c27c],
          [h + 0.014, 0.405, 0xc6a171],
          [h + 0.044, 0.359, salt],
          [h + 0.052, 0.292, 0x967657],
          [h + 0.048, 0.266, jade],
          [h + 0.055, 0.231, 0x205450],
          [h + 0.065, 0.216, gold],
          [h + 0.066, 0.19, 0x724542],
        ],
        12,
        a,
      );
      for (let i = 0; i < 10; i++) {
        const p = (tau * i) / 10;
        blade(x, h + 0.068, z, p, 0.304, 0.059, 0.002, 0.027, ochre, salt, 3);
      }
      if (back) lamp(x, h + 0.079, z, 1.03);
      else bead(x, h + 0.092, z, 0.117, 0.076, glow, 8);
    }
    const vine = a + (cracked ? 2.23 : 0.45);
    for (let i = 0; i < 9; i++) {
      const p = vine + range(-0.78, 0.86),
        k = cracked ? 0.194 : 0.318;
      const y = h + (cracked ? 0.08 * cos(p) : 0.038);
      stone(
        x + k * cos(p),
        y - 0.023,
        z + k * sin(p),
        range(0.081, 0.161),
        range(0.043, 0.121),
        0.098,
        jade,
        pick([moss, lime, 0x94b854]),
        p,
        6,
      );
    }
    for (let j = 0; j < 3; j++) {
      const p = vine + 0.31 * j,
        d = cracked ? 0.281 : 0.39;
      ivy(
        x + d * cos(p),
        h + 0.021,
        z + d * sin(p),
        min(h + 0.18, range(0.29, 0.86)),
        -0.058 * cos(p),
        -0.054 * sin(p),
        j === 1,
      );
    }
  }
  for (const { x, z } of stones) {
    if (x === cx && z === cz) continue;
    pier(x, z);
    finish("Weathered pillar " + x + "," + z);
  }

  // The stepped central font. Water spills from four shell spouts into
  // broken rings below. The aureole leans back toward the upper gallery.
  turn(
    cx,
    cz,
    [
      [-0.54, 0.61, sea],
      [-0.38, 0.611, 0x31ada1],
      [-0.32, 0.55, 0x265a62],
      [-0.211, 0.537, jade],
      [-0.164, 0.489, 0x926050],
      [-0.14, 0.472, gold],
      [-0.091, 0.447, ochre],
      [-0.07, 0.387, 0x4a3044],
      [0.035, 0.37, 0xbe935a],
    ],
    20,
  );
  shaft(cx, cz, 0, 0.78, 0.39, false, 0);
  turn(
    cx,
    cz,
    [
      [0.694, 0.381, bronze],
      [0.72, 0.429, gold],
      [0.763, 0.418, 0xbb7133],
      [0.791, 0.393, 0x542c43],
      [0.831, 0.436, 0x278888],
      [0.89, 0.507, jade],
      [0.97, 0.58, bronze],
      [1, 0.586, amber],
      [1.047, 0.565, gold],
      [1.07, 0.49, 0x2b7e72],
      [1.069, 0.46, glow],
    ],
    24,
  );
  for (let j = 0; j < 4; j++) {
    const a = (tau * (j + 0.5)) / 4,
      u = cos(a),
      v = sin(a),
      path = [];
    for (let i = -2; i <= 2; i++) {
      const b = a + i * 0.147;
      blade(
        cx + 0.37 * u,
        0.778,
        cz + 0.37 * v,
        b,
        0.36 - 0.044 * abs(i),
        0.058,
        0.155,
        -0.033,
        bronze,
        gold,
        4,
        -0.035,
      );
    }
    for (let i = 0; i <= 14; i++) {
      const t = i / 14,
        r = 0.573 + t * 0.551;
      path.push([
        cx + r * u,
        0.993 + 0.12 * t - 1.52 * t * t,
        cz + r * v,
        0.049 - 0.019 * t,
        i % 4 ? 0x63dedd : glow,
      ]);
    }
    thread(path, 7);
    const [x, , z] = path.at(-1);
    for (let i = 0; i < 9; i++) {
      const b = (tau * i) / 9,
        d = range(0.027, 0.14);
      bead(x + cos(b) * d, water + range(0.011, 0.083), z + sin(b) * d, 0.024, 0.046, glow, 4);
    }
    for (let i = 0; i < 3; i++)
      ripple(x, z, 0.114 + i * 0.099, a + i, range(3.5, 5.8), 0.014, i ? 0x85e4d8 : glow, water + 0.018);
  }
  const halo = (a, r, h) => [
    cx + r * cos(a),
    1.871 + 0.74 * r * sin(a) + 0.67 * h,
    cz - 0.244 - 0.67 * r * sin(a) + 0.74 * h,
  ];
  for (const side of [-1, 1]) {
    for (const [r, w, c] of [
      [0.775, 0.049, ochre],
      [0.762, 0.024, amber],
      [0.687, 0.016, gold],
    ]) {
      const path = [];
      for (let i = 0; i <= 30; i++) {
        const t = i / 30,
          a = PI / 2 + side * (0.13 + 2.65 * t);
        path.push([...halo(a, r, c === amber ? 0.045 : 0), w * (0.48 + 0.72 * sin(PI * t)), c]);
      }
      thread(path, 6);
    }
    for (let i = 1; i < 7; i++) {
      const a = PI / 2 + side * 0.374 * i;
      const [x, y, z] = halo(a, 0.774, 0.031);
      bead(x, y, z, 0.058, 0.065, i % 2 ? gold : pearl);
    }
  }
  const [hx, hy, hz] = halo(PI / 2, 0.791, 0.018);
  bead(hx, hy, hz, 0.111, 0.194, amber, 8);
  bead(hx, hy + 0.03, hz + 0.052, 0.069, 0.111, glow);
  for (let i = 0; i < 24; i++) {
    const a = (i * PI) / 6 + (i >= 12 ? 0.23 : 0),
      outer = i < 12;
    blade(
      cx,
      1.064,
      cz,
      a,
      outer ? 0.78 : 0.514,
      outer ? 0.153 : 0.119,
      outer ? 0.25 : 0.43,
      -0.068,
      outer ? 0xa52954 : rose,
      outer ? 0xff936f : pearl,
      6,
      0.083,
      0.22,
    );
  }
  turn(
    cx,
    cz,
    [
      [1.08, 0.25, bronze],
      [1.229, 0.294, amber],
      [1.251, 0.235, pearl],
    ],
    16,
  );
  // Cabochon of sea glass with a bright core and a gilded lower rim.
  turn(
    cx,
    cz,
    [
      [1.324, 0.033, glow],
      [1.355, 0.148, 0x1dbaa8],
      [1.457, 0.262, 0x11879c],
      [1.61, 0.312, 0x17c6be],
      [1.74, 0.29, glow],
      [1.954, 0.184, 0x47efd8],
      [2.25, 0.028, pearl],
      [2.292, 0.009, glow],
    ],
    12,
  );
  bead(cx + 0.102, 1.812, cz + 0.218, 0.066, 0.102, pearl);
  bead(cx + 0.178, 1.726, cz + 0.202, 0.026, 0.031, pearl);
  finish("Spring of Origin");

  // The outer grotto rises in tilted beds, dropping away on the south
  // side of the gallery. Keep the mouth open above the return warp.
  const pathTiles = [];
  for (let z = 0; z < map.height; z++)
    for (let x = 0; x < map.width; x++) if (walk(x, z)) pathTiles.push({ x, z });
  function clearance(x, z) {
    let d = 4;
    for (const p of pathTiles) {
      const u = max(0, abs(p.x - x) - 0.5),
        v = max(0, abs(p.z - z) - 0.5);
      d = min(d, u * u + v * v);
    }
    return Math.sqrt(d);
  }
  const mouth = (x, z) => z <= gate.z && abs(x - gate.x) < 1.39;
  const rise = (a) => {
    const v = sin(a);
    return (
      (0.095 + 0.54 * ease(0.83 - v, 0, 0.74) + 0.44 * ease(0.25 - v, 0, 1.07)) *
      (1 + 0.14 * sin(9 * a) - 0.092 * cos(15 * a))
    );
  };
  const ledges = [
    [-0.175, -0.13, dark],
    [0.025, 0.039, plum],
    [0.133, 0.24, shale],
    [0.256, 0.292, 0x5c644e],
    [0.411, 0.379, 0x374348],
    [0.5, 0.489, 0x241e39],
    [0.474, 0.63, 0x493345],
    [0.431, 1.021, 0x634452],
    [0.446, 1.067, 0x957060],
    [0.457, 1.097, 0x604855],
    [0.559, 1.57, 0x775362],
    [0.65, 1.68, 0x6a7152],
    [0.98, 1.726, 0x374e49],
    [1.15, 1.77, 0x252037],
    [1.18, 2.31, 0x4b334e],
    [1.21, 2.67, 0x694555],
    [1.32, 2.76, 0x755362],
    [1.47, 2.97, 0x60435c],
    [1.71, 3.11, 0x404159],
    [1.96, 3.047, 0x23223f],
    [2.12, 3.48, 0x342445],
    [2.53, 4.03, 0x423255],
    [2.84, 4.11, 0x2a2944],
    [3.17, 3.82, dark],
    [3.33, 2.62, 0x10152a],
    [3.84, -1.77, 0x0c1426],
  ];
  let last;
  for (const [offset, y, c] of ledges) {
    const b = next();
    for (const { a, u, v, edge } of shore) {
      const relief = 0.14 * sin(13 * a + offset) + 0.074 * cos(29 * a - offset) + 0.055 * sin(51 * a);
      const r = edge + offset + relief * min(1, offset);
      const x = cx + r * u;
      let z = cz + r * v;
      if (v < 0) z -= 2.32 * (1 - ease(abs(x - gate.x), 1.26, 2.04));
      const taper = ease(v, 0.54, 0.88);
      const h = y * rise(a) + relief * min(0.62, y * 0.28) - taper * max(0, offset - 0.3) * 0.91;
      const grain = sin(28 * a + 0.14 * y) + 0.82 * cos(47 * a + 0.1 * y);
      pt(x, h, z, c, (0.78 + 0.126 * grain + 0.18 * relief) * (1 - 0.6 * taper * ease(offset, 0.3, 1.9)));
    }
    if (last !== undefined) join(b, last, N);
    last = b;
  }
  finish("Basalt amphitheatre");

  // Buttresses along the enclosing wall, split on oblique joints. The
  // exposed seam is pale quartz or a thin band of turquoise mineral.
  function crag(x, z, w, h, d, angle, far) {
    const phase = range(0, tau),
      n = pick([7, 8, 9]);
    const u = cos(angle),
      v = sin(angle);
    const face = pick(far ? [0x513b5b, 0x433853, 0x49324b] : [0x735268, 0x725462, 0x936050, 0x5c475e]);
    const line = pick([0xb88360, 0x599885, 0x98ad87]);
    const seam = range(0.29, 0.64);
    const lean = range(-0.19, 0.18),
      dip = range(-0.11, 0.12);
    const rows = [
      [-0.13, 0.88, dark],
      [0.1, 1, plum],
      [seam - 0.072, 0.94, face],
      [seam - 0.01, 0.89, 0x392e43],
      [seam, 0.916, face],
    ];
    if (!far && random() < 0.62) rows.push([seam + 0.022, 0.92, line], [seam + 0.039, 0.926, face]);
    // Split the upper course at an oblique angle. Weathering hollows
    // out the softer layer under a thin, spring-facing mineral lip.
    const fault = 0.752 + 0.022 * sin(phase + x);
    rows.push(
      [fault - 0.041, 0.856, face],
      [fault, 0.857, plum],
      [fault + 0.032, 0.85, face],
      [0.82, 0.841, face],
      [0.951, 0.773, far ? 0x52405d : 0x946960],
      [1, 0.626, far ? 0x413456 : 0x676151],
    );
    let prev;
    for (const [t, r, c] of rows) {
      const b = next();
      for (let j = 0; j < n; j++) {
        const a = (j * tau) / n,
          joint = ease(sin(a + phase) + 0.56 * cos(3 * a - phase), -0.74, 0.93);
        const cut = t === fault ? joint : 0;
        const s = (r - 0.27 * cut) * (1 + 0.13 * sin(3 * a + phase) + 0.081 * cos(4 * a - phase + t));
        const dx = w * (cos(a) * s + lean * t),
          dz = d * (sin(a) * s + 0.09 * sin(t * 3));
        const slip = 0.045 * sin(2 * a + phase) * ease(t, seam + 0.039, fault) * (1 - ease(t, 0.82, 1));
        const y = h * (t + slip + dip * cos(a) + 0.064 * sin(3 * a + phase + t));
        const key = max(0, -0.84 * cos(a + angle) + 0.54 * sin(a + angle));
        const hue = t === fault + 0.032 ? mix(face, line, 0.54 * joint) : c;
        pt(
          x + dx * u - dz * v,
          y,
          z + dx * v + dz * u,
          hue,
          (0.61 + 0.15 * sin(5 * a + phase) + 0.14 * t + 0.66 * key) * (1 - 0.56 * cut),
        );
      }
      if (prev !== undefined) join(prev, b, n);
      prev = b;
    }
    cap(prev, pt(x, h, z, far ? 0x49375b : 0x49554c), n);
  }
  for (let side = 0; side < 4; side++) {
    for (let i = 0; i < 22; i++) {
      const { a, u, v, edge } = shoreAt(((side + (i + random()) / 22) * PI) / 2);
      const far = i % 2 === 0,
        r = edge + (far ? range(1.53, 2.64) : range(0.44, 1.17));
      const x = cx + u * r,
        z = cz + v * r;
      if (v > 0.77 || mouth(x, z) || (z < gate.z && abs(x - gate.x) < 1.95)) continue;
      const w = min(clearance(x, z) * 0.9, far ? range(0.84, 1.76) : range(0.48, 1.05));
      const h = rise(a) * (far ? range(3.41, 5.15) : range(1.21, 3.05));
      if (w > 0.35) crag(x, z, w, h, w * range(0.62, 0.93), a + PI / 2, far);
    }
    finish("Jointed volcanic stone");
  }

  // Sparse clusters of sea-green prisms grow out of shadowed pockets.
  // Alternate sharp facets with opaque surfaces stained by the cluster.
  function seam(x, y, z, s) {
    for (let i = 0; i < 6; i++) {
      const a = (tau * i) / 6 + 0.4,
        h = s * (i ? range(0.33, 0.82) : 1.16);
      const r = s * range(0.083, 0.146),
        lean = s * (i ? range(0.14, 0.44) : 0.07);
      const u = cos(a),
        v = sin(a),
        b = next();
      for (const [t, c] of [
        [-0.19, 0x16324e],
        [0.19, 0x217475],
        [0.73, aqua],
        [0.79, glow],
      ]) {
        for (let j = 0; j < 5; j++) {
          const angle = (j * tau) / 5,
            reach = lean * (0.41 + t);
          pt(
            x + reach * u + r * cos(angle),
            y + t * h,
            z + reach * v + r * sin(angle),
            c,
            [0.55, 0.95, 0.72, 0.42, 1][j],
          );
        }
        if (t > 0) join(next() - 10, next() - 5, 5);
      }
      cap(b + 15, pt(x + 1.52 * lean * u, y + h, z + 1.52 * lean * v, pearl), 5);
    }
  }
  const crystals = [
    [3.04, 7.28, 0.96],
    [3.14, 11.45, 0.57],
    [4.36, 3.25, 0.73],
    [13.35, 3.1, 0.69],
    [15.02, 9.71, 0.93],
    [14.34, 13.12, 0.55],
    [6, 15.02, 0.31],
    [11.22, 15, 0.39],
  ];
  for (const [x, z, s] of crystals) {
    stone(x, 0, z, s * 0.68, s * 0.38, s * 0.53, sea, 0x3d9284);
    seam(x, s * 0.27, z, s);
    finish("Spring crystal");
  }

  // The warp is a flat threshold at (9,3). Steps start behind it, in
  // the blocked tile. Each voussoir is a separate bevelled wedge.
  const gx = gate.x,
    gz = gate.z - 0.78;
  function arch(a, b, r, R, front, back, c) {
    const start = next();
    for (const [d, f, k] of [
      [back, 0, 0.36],
      [front - 0.045, 0, 0.77],
      [front, 0.034, 1.04],
    ]) {
      const row = next();
      for (const [p, q] of [
        [a + f * 0.6, r + f],
        [a + f * 0.6, R - f],
        [b - f * 0.6, R - f],
        [b - f * 0.6, r + f],
      ]) {
        pt(gx + cos(p) * q, 1.36 + sin(p) * q, gz + d, c, k);
      }
      if (row !== start) join(row, row - 4, 4);
    }
    quad(start + 8, start + 9, start + 10, start + 11);
  }
  // A barrel-vaulted passage with a dark end, visible through the arch.
  const vault = next();
  for (const d of [0, -0.46, -1.81]) {
    const b = next();
    for (let i = 0; i <= 18; i++) {
      const a = (PI * (i - 1)) / 16;
      pt(
        gx + 0.876 * cos(a),
        i === 0 || i === 18 ? -0.05 : 1.36 + 0.876 * sin(a),
        gz + d,
        d === 0 ? 0x664050 : d > -0.9 ? 0x34203d : 0x0a0b21,
      );
    }
    if (b !== vault) join(b - 19, b, 19, false);
  }
  const end = pt(gx, 0.48, gz - 1.81, 0x0b0922);
  for (let i = 0; i < 18; i++) tri(end, vault + 38 + i, vault + 39 + i);
  for (let i = 0; i < 7; i++) {
    const b = next(),
      y = 0.122 * i,
      z = gz + 0.244 - i * 0.243;
    const c = mix(0xe09c59, 0x120e27, ease(i, -0.42, 3.24));
    for (const [dy, d, t] of [
      [-0.036, 0, 0.12],
      [0.056, 0, 0.32],
      [0.086, -0.018, 1.54],
      [0.09, -0.054, 1.12],
      [0.09, -0.25, 0.53],
    ]) {
      for (const s of [-1, -0.78, -0.42, 0, 0.42, 0.78, 1]) {
        const worn = (1 - s * s) * 0.025;
        pt(gx + 0.867 * s, y + dy - worn, z + d - worn * 2, c, t * (1 - 0.36 * s * s));
      }
      if (next() > b + 7) join(next() - 7, next() - 14, 7, false);
    }
  }
  for (let j = 0; j < 13; j++) {
    const a = (j * PI) / 13,
      b = a + PI / 13;
    arch(a, b, 0.845, 1.331, -0.02, -0.38, plum);
    arch(
      a + 0.005,
      b - 0.005,
      0.857,
      1.24 + range(-0.026, 0.065),
      range(0.071, 0.126),
      -0.16,
      pick([0xbd845f, 0xb8795a, 0x9d695a]),
    );
  }
  for (const [r, w, c] of [
    [0.87, 0.041, gold],
    [1.206, 0.053, bronze],
    [1.243, 0.024, gold],
  ]) {
    const path = [];
    for (let i = 0; i <= 32; i++) {
      const a = (PI * i) / 32;
      path.push([gx + cos(a) * r, 1.36 + sin(a) * r, gz + 0.093, w, c]);
    }
    thread(path, 7);
  }
  for (const side of [-1, 1]) {
    const x = gx + side * 1.071;
    turn(
      x,
      gz - 0.21,
      [
        [-0.1, 0.36, plum],
        [0.12, 0.36, clay],
        [0.209, 0.33, salt],
        [0.257, 0.29, ochre],
        [0.337, 0.31, gold],
        [0.366, 0.288, bronze],
        [1.16, 0.26, clay],
        [1.21, 0.305, bronze],
        [1.28, 0.355, gold],
        [1.4, 0.335, 0xb46c42],
        [1.43, 0.29, salt],
      ],
      10,
    );
    lamp(x, 0.568, gz + 0.067, 1.12);
    stone(x, 0.48, gz + 0.012, 0.317, 0.103, 0.281, bronze, gold);
    for (let i = 0; i < 5; i++) {
      const a = PI / 2 + side * (0.23 + 0.26 * i);
      bead(gx + 1.058 * cos(a), 1.36 + 1.058 * sin(a), gz + 0.127, 0.066, 0.072, i % 2 ? jade : salt);
    }
  }
  arch(1.422, 1.72, 0.781, 1.39, 0.202, -0.32, 0x3a665a);
  bead(gx, 2.424, gz + 0.209, 0.202, 0.353, gold, 8);
  bead(gx, 2.435, gz + 0.312, 0.136, 0.248, jade, 8);
  bead(gx, 2.451, gz + 0.398, 0.074, 0.165, glow, 8);
  finish("Vault and ascent to 1F");

  // A shoulder of rock closes the joint between the vault and cliff.
  const back = next();
  for (const z of [2.58, 0.18]) for (const s of [-1, 1]) pt(gx + 2.13 * s, -0.051, z, dark);
  join(back + 2, back, 2, false);
  for (const side of [-1, 1]) {
    stone(gx + side * 1.57, 0, 1.42, 0.68, 2.42, 0.96, shale, 0x795261, 0.05);
    stone(gx + side * 1.52, 0.05, 2.04, 0.39, 0.9, 0.51, plum, 0x856357);
    stone(gx + side * 1.27, 1.61, 1.61, 0.53, 0.96, 0.61, 0x4b394c, 0x604a58);
    stone(gx + side * 0.7, 2.29, 1.32, 0.91, 0.71, 0.81, plum, 0x536455);
  }
  stone(gx, 2.28, 0.88, 1.17, 1.06, 1.12, shale, 0x735765, 0.11, 11);
  finish("Stone behind the arch");

  // Irregular bevelled pieces of the old processional path. The upper
  // surface stays within a boot sole of y=0, including all ornament.
  function flag(points, h, c) {
    let x = 0,
      z = 0;
    const n = points.length;
    for (const [u, v] of points) {
      x += u / n;
      z += v / n;
    }
    const start = next();
    for (const [s, y, tone] of [
      [1.08, -0.009, 0x694045],
      [1, 0.004, 0x925344],
      [0.917, h, c],
      [0.72, h + 0.001, c],
    ]) {
      const b = next();
      for (const [u, v] of points) {
        pt(lerp(x, u, s), y, lerp(z, v, s), tone, range(0.84, 1.08) + 0.18 * (u - x));
      }
      if (start !== b) join(b - n, b, n);
    }
    cap(next() - n, pt(x, h + 0.001, z, c), n);
  }
  function daisFan(x, z, size) {
    const stonework = [0xc48256, 0xc6875b, 0xd99d66, 0xd79363, 0xd9a873];
    for (const [r, R, n] of [
      [0.06, 0.67, 5],
      [0.694, 1.252, 9],
      [1.275, 1.606, 13],
    ]) {
      for (let i = 0; i < n; i++) {
        const a = ((PI - 0.18) * i) / n + 0.09,
          b = ((PI - 0.18) * (i + 1)) / n + 0.09;
        const points = [];
        for (const [q, d] of [
          [a + 0.036, r],
          [a + 0.017, r + 0.061],
          [a + 0.013, R - 0.05],
          [a + 0.045, R],
          [(a + b) / 2, R + 0.014],
          [b - 0.036, R],
          [b - 0.012, R - 0.033],
          [b - 0.015, r + 0.04],
          [b - 0.04, r],
          [(a + b) / 2, r - 0.016],
        ]) {
          points.push([x + cos(q) * d * size, z + sin(q) * d * size]);
        }
        flag(points, range(0.011, 0.017), pick(stonework));
      }
    }
    for (const [r, w, c] of [
      [0.6, 0.017, salt],
      [1.062, 0.042, bronze],
      [1.062, 0.021, 0x408777],
      [1.177, 0.014, salt],
      [1.356, 0.019, 0x904c35],
      [1.527, 0.014, salt],
    ]) {
      const b = next();
      for (let i = 0; i <= 64; i++) {
        const a = 0.134 + ((PI - 0.268) * i) / 64;
        for (const s of [1, -1]) {
          const d = (r + s * w) * size;
          pt(x + d * cos(a), c === 0x408777 ? 0.026 : 0.022, z + d * sin(a), c, 0.97 + 0.14 * cos(9 * a));
        }
        if (i) join(next() - 2, next() - 4, 2, false);
      }
    }
    for (let i = 0; i < 9; i++) {
      const a = 0.09 + ((PI - 0.18) * (i + 0.5)) / 9;
      for (const [s, c, y] of [
        [1, bronze, 0.022],
        [0.73, i % 2 ? gold : jade, 0.024],
      ]) {
        const len = 0.178 * s * size,
          w = 0.072 * s * size;
        const dx = x + cos(a) * 0.858 * size,
          dz = z + sin(a) * 0.858 * size,
          b = next();
        pt(dx - len * cos(a), y, dz - len * sin(a), c);
        pt(dx - w * sin(a), y, dz + w * cos(a), c);
        pt(dx + len * cos(a), y, dz + len * sin(a), c);
        pt(dx + w * sin(a), y, dz - w * cos(a), c);
        quad(b, b + 1, b + 2, b + 3);
      }
    }
  }
  daisFan(wallace.x, wallace.z - 0.409, 1.12);
  daisFan(gx, gate.z - 0.515, 0.825);
  for (const side of [-1, 1]) {
    // Half-buried travertine follows the bends, broken by stretches of
    // bare earth. Avoid repeating the square rhythm of the tile layout.
    const run = [
      [1.63, 3.6, 0.23, 0.31],
      [2.15, 3.95, 0.37, 0.296],
      [2.62, 4.15, 0.289, 0.21],
      [3.05, 4.61, 0.42, 0.353],
      [3.73, 4.65, 0.337, 0.23],
      [3.81, 5.21, 0.303, 0.25],
      [4.37, 5.69, 0.38, 0.29],
      [4.69, 6.23, 0.26, 0.19],
      [4.97, 7.19, 0.193, 0.21],
      [5.02, 9.64, 0.185, 0.23],
      [4.96, 10.21, 0.274, 0.279],
      [4.77, 10.88, 0.28, 0.312],
      [4.28, 11.12, 0.231, 0.188],
      [4.38, 11.74, 0.397, 0.299],
      [3.89, 12.23, 0.353, 0.274],
      [3.41, 12.82, 0.4, 0.29],
      [2.98, 13.26, 0.302, 0.236],
      [2.38, 13.5, 0.232, 0.31],
      [2.67, 13.97, 0.264, 0.168],
      [1.92, 13.84, 0.225, 0.162],
    ];
    for (const [dx, dz, w, d] of run) {
      if (random() < 0.17) continue;
      const x = cx + dx * side + range(-0.051, 0.051),
        z = dz + range(-0.061, 0.061);
      const points = [],
        n = pick([6, 7, 8]);
      for (let j = 0; j < n; j++) {
        const a = ((j + range(-0.21, 0.21)) * tau) / n,
          r = range(0.74, 1.06);
        points.push([x + w * r * cos(a), z + d * r * sin(a) + 0.087 * side * cos(a)]);
      }
      flag(points, range(0.01, 0.02), pick([0xe1a569, 0xd49566, 0xdfae77, 0xcd8359]));
    }
  }
  for (let i = 0; i < 365; i++) {
    const { u, v, lip, edge } = pick(shore);
    const t = random() < 0.63 ? (random() < 0.5 ? 0.06 : 0.92) + range(-0.061, 0.073) : random();
    const r = lerp(lip, edge, t),
      x = cx + r * u,
      z = cz + r * v;
    if (dais(x, z) > 0.48 || north(x, z) > 0.16 || !walk(x, z)) continue;
    const s = range(0.016, 0.069);
    const hue = pick([0xffdb92, 0x9c5749, 0x905246, 0xe2a570, 0xecbb77]);
    stone(x, 0.001, z, s, 0.006 + 0.09 * s, 0.62 * s, hue, hue, range(0, tau), 5);
  }
  finish("Travertine and enamel");

  // Broad waxy leaves, thin unfolding ferns and drifts of small
  // nasturtiums. Roots are buried in stone joints rather than the lane.
  function fronds(x, y, z, s, bright) {
    const phase = range(0, tau);
    const tip = bright ? pick([lime, 0x91d94e, 0xd4da55]) : pick([0x54c08c, 0x75b855, 0x73ae58]);
    for (let i = 0; i < 9; i++) {
      const a = phase + i * 2.4;
      const h = s * range(0.57, 1.09),
        inner = i > 5;
      blade(
        x,
        y,
        z,
        a,
        (inner ? 0.4 : 0.92) * h,
        s * range(0.11, 0.206),
        inner ? h : h * 0.45,
        h * (inner ? 0.105 : 0.31),
        0x13534c,
        tip,
        h < 0.33 ? 3 : 4,
        -s * 0.081,
        range(-0.43, 0.43),
      );
    }
  }
  function fern(x, y, z, a, s) {
    const path = [];
    for (let i = 0; i <= 8; i++) {
      const t = i / 8,
        l = t * s;
      const u = x + l * cos(a),
        v = z + l * sin(a),
        h = y + s * (0.43 * sin(t * 2.68) + 0.23 * t);
      path.push([u, h, v, max(0.0024, s * (0.023 - 0.018 * t)), 0x70aa52]);
      if (!i) continue;
      const d = s * (0.062 + 0.217 * sin(t * PI) ** 0.78);
      for (const side of [-1, 1])
        blade(
          u,
          h,
          v,
          a + side * (1.25 - 0.46 * t),
          d,
          0.058 * s,
          d * 0.18,
          d * 0.16,
          jade,
          t > 0.56 ? lime : 0x8ecc52,
          3,
          -s * 0.025,
        );
    }
    thread(path, 4);
  }
  function posy(x, y, z, r, tone) {
    const h = r * 1.99,
      a = range(0, tau);
    thread(
      [
        [x, y - 0.036, z, 0.013, jade],
        [x + r * 0.3, y + h, z, 0.01, moss],
      ],
      4,
    );
    for (let i = 0; i < 5; i++)
      blade(
        x + r * 0.3,
        y + h,
        z,
        a + (tau * i) / 5,
        r,
        r * 0.42,
        r * 0.42,
        -0.09 * r,
        tone,
        tone === rose ? pink : pearl,
        3,
        r * 0.15,
      );
    bead(x + r * 0.3, y + h + 0.017, z, r * 0.29, r * 0.29, amber, 5);
  }
  function clump(x, y, z, s) {
    const c = pick([rose, rose, 0xff883a, 0xffce55, 0xffeac3]);
    for (let j = 0; j < 4; j++) {
      const a = range(0, tau);
      posy(x + cos(a) * s * 0.32, y, z + sin(a) * s * 0.42, s * range(0.14, 0.24), c);
    }
  }

  // Break the scalloped waterline with partly drowned stone. The tallest
  // reeds grow on the north and east banks, clear of both approaches.
  for (let q = 0; q < 4; q++) {
    for (let j = 0; j < 32; j++) {
      const { a, u, v, lip, lake } = shoreAt(((q + (j + random()) / 32) * PI) / 2);
      const width = lip - lake,
        r = lerp(lake, lip, range(0.25, 0.75));
      const x = cx + u * r,
        z = cz + v * r;
      if (hypot(wallace.x - x, wallace.z - z) < 0.86) continue;
      const s = min(range(0.146, 0.453), 0.083 + width * 0.56);
      const h = min(s * range(0.63, 1.27), clearance(x, z) * 0.81 + 0.021);
      const cluster = cos(7 * a + 0.51 * sin(17 * a)) + sin(12 * a);
      const top = cluster > -0.51 ? pick([0x789546, moss, 0x759254, 0x487753]) : 0x807369;
      stone(x, -0.103, z, s, h + 0.066, s * 0.74, 0x414352, top, a + PI / 2);
      if (j % 2 === 1)
        stone(x - u * s * 0.48, -0.28, z - v * s * 0.48, s * 1.14, 0.284, s * 0.83, sea, 0x446760, a);
      if (cluster < -0.28 || h < 0.071) continue;
      const size = min(0.464, h * 1.62);
      fronds(x, h - 0.077, z, size, j % 2);
      if (j % 5 === 0) fern(x, h - 0.062, z, a + 2.63, 0.56);
      if (j % 4 === 0) clump(x, h - 0.027, z, size * 1.19);
    }
    finish("Drowned stones and reeds");
  }

  // Stones on the rim and the low foreground cutaway. Broad, overlapping
  // shelves cast the soft green bank into relief against the farther rock.
  for (let q = 0; q < 4; q++) {
    for (let j = 0; j < 34; j++) {
      const { a, u, v, edge } = shoreAt(((q + (j + random()) / 34) * PI) / 2);
      const r = edge + range(0.042, 0.36),
        x = cx + u * r,
        z = cz + v * r;
      if (mouth(x, z) || (abs(x - gx) < 1.28 && z < gate.z + 0.21)) continue;
      const d = clearance(x, z),
        s = min(0.52, d * 1.11, range(0.185, 0.68));
      if (s < 0.098) continue;
      const h = min(0.239 + max(0, r - edge) * 0.59, range(0.39, 0.91) * s) * (v > 0.73 ? 0.76 : 1.27);
      const green = sin(7 * a) + cos(15 * a + 0.35) > -0.71;
      const c = green ? pick([0x859741, 0x597f44, 0x959f4e]) : pick([clay, 0x91705c]);
      stone(x, -0.028, z, s * 1.09, h, s * 0.88, 0x3c3644, c, a + PI / 2);
      if (!green) continue;
      const size = min(s * range(0.72, 1.36), v > 0.55 ? 0.244 : 0.59);
      fronds(x, h * 0.72, z, size, random() > 0.51);
      if (random() < 0.33) clump(x, h * 0.94, z, size * 1.2);
      if (j % 4 === 0) fern(x, h * 0.78, z, a + pick([2.23, 4.16]), size * 1.36);
    }
    finish("Flowering bank");
  }
  for (let i = 0; i < 32; i++) {
    const a = range(0.84, 2.33),
      { u, v, edge } = shoreAt(a);
    const r = edge + range(0.62, 2.01),
      x = cx + u * r,
      z = cz + v * r;
    const s = range(0.31, 0.98),
      h = range(0.36, 0.66),
      y = 0.14 - (r - edge) * 0.38;
    stone(x, y - h, z, s, h, s * 0.76, 0x25213d, 0x4b5e55, a + PI / 2);
    if (i % 3) fronds(x, y - 0.072, z, 0.4, 0);
  }
  finish("Lower terrace");

  // Hanging gardens trace the exposed upper shelf and the great arch.
  for (let i = 0; i < 42; i++) {
    const { u, v, a, edge } = shoreAt(PI + range(-0.39, PI + 0.39));
    const r = edge + range(0.38, 0.68),
      x = cx + r * u,
      z = cz + r * v;
    if (abs(x - gx) < 1.97) continue;
    const s = range(0.34, 0.683),
      h = rise(a) * range(1.35, 2.08);
    stone(x, h - s * 0.37, z, s, s * 0.43, s * 0.78, 0x423849, 0x547346, a + PI / 2);
    fronds(x, h - 0.043, z, s * 0.89, 0);
    if (i % 3 === 1) fern(x, h - 0.092, z, a + PI - 0.55, s);
    if (i % 2 === 1) {
      for (let k = -1; k <= 1; k++) {
        const d = k * s * 0.42;
        ivy(
          x - u * s * 0.54 + d * v,
          h + 0.01,
          z - v * s * 0.54 - d * u,
          range(0.31, 0.94),
          -0.086 * u,
          -0.086 * v,
          k === 1,
        );
      }
    }
    if (i % 10 === 0) finish("Cliff gardens");
  }
  finish("Cliff gardens");
  for (const side of [-1, 1]) {
    for (let i = 0; i <= 8; i++) {
      const t = i / 8,
        x = gx + side * (0.23 + t * 1.55),
        z = 1.91 + range(-0.15, 0.14);
      const y = 2.77 - 0.51 * t + 0.096 * cos(9 * t);
      stone(x, y - 0.092, z, 0.329, 0.213, 0.336, 0x344238, 0x709044);
      fronds(x, y + 0.04, z, range(0.236, 0.405), i < 5);
      if (i % 3 === 1) clump(x, y + 0.11, z, 0.414);
      if (i > 4) ivy(x, y + 0.02, z + 0.18, range(0.73, 1.29), 0.12 * side, 0.14, i % 2);
      else if (i % 2) ivy(x, y + 0.026, z + 0.196, 0.29, 0.091 * side, 0.05, false);
    }
    for (let j = 0; j < 3; j++) {
      const x = gx + side * (1.38 + 0.195 * j),
        z = 2.34 + range(-0.07, 0.045);
      fronds(x, 0.12, z, 0.51, j === 0);
      clump(x, 0.215, z, 0.49);
    }
  }
  finish("Overgrown arch");

  // A few pollen motes and the four-point catches of light on the water.
  // These are solid facets. No transparent surfaces or camera-facing cards.
  function glint(x, y, z, r, c) {
    const b = next();
    for (let i = 0; i < 8; i++) {
      const a = (PI * i) / 4,
        d = i % 2 ? r * 0.224 : r;
      pt(x + d * cos(a), y - d * sin(a) * 0.79, z + d * sin(a) * 0.78, c, i % 2 ? 1.06 : 0.69);
    }
    cap(b, pt(x, y + 0.014, z + 0.011, pearl), 8);
  }
  for (let i = 0; i < 54; i++) {
    const { u, v, lake } = pick(shore);
    const r = range(0.87, lake - 0.23),
      x = cx + u * r,
      z = cz + v * r;
    if (i % 3 === 0) glint(x, water + 0.066, z, range(0.032, 0.065), glow);
    else bead(x, range(0.09, 1.86), z, range(0.01, 0.022), range(0.019, 0.032), i % 2 ? pearl : amber, 4);
  }
  glint(cx + 0.125, 1.83, cz + 0.284, 0.104, glow);
  for (let j = 0; j < 21; j++) {
    const t = j / 20,
      a = t * 6.87 + 0.34;
    bead(cx + 0.993 * cos(a), 1 + t * 1.74, cz + 0.817 * sin(a), 0.013, 0.018, pearl, 4);
  }
  finish("Suspended light");

  // Bake contact shade at the scale of the stone chips and foliage. A
  // temporary height field picks up nearby overhangs without baking a
  // direction into the normals or casting a permanent shadow for Wallace.
  const bounds = new T.Box3().setFromObject(root).expandByScalar(1);
  const density = 24,
    side = Math.ceil((bounds.max.x - bounds.min.x) * density);
  const rows = Math.ceil((bounds.max.z - bounds.min.z) * density);
  const heights = new Float32Array(side * rows).fill(bounds.min.y);
  const col = (x) => (x - bounds.min.x) * density,
    row = (z) => (z - bounds.min.z) * density;
  const at = (x, z) => round(row(z)) * side + round(col(x));
  for (const { geometry: g } of root.children) {
    const p = g.attributes.position.array,
      ids = g.index.array;
    for (let i = 0; i < ids.length; i += 3) {
      const a = 3 * ids[i],
        b = 3 * ids[i + 1],
        c = 3 * ids[i + 2];
      const x = col(p[a]),
        z = row(p[a + 2]);
      const u = (p[b] - p[a]) * density,
        v = (p[b + 2] - p[a + 2]) * density;
      const w = (p[c] - p[a]) * density,
        t = (p[c + 2] - p[a + 2]) * density;
      const det = u * t - w * v;
      if (abs(det) < 0.022) continue;
      const x0 = Math.ceil(x + min(0, u, w)),
        x1 = floor(x + max(0, u, w));
      const z0 = Math.ceil(z + min(0, v, t)),
        z1 = floor(z + max(0, v, t));
      for (let j = z0; j <= z1; j++)
        for (let k = x0; k <= x1; k++) {
          const f = ((k - x) * t - (j - z) * w) / det,
            h = ((j - z) * u - (k - x) * v) / det;
          if (min(f, h, 1 - f - h) < 0) continue;
          const cell = j * side + k;
          heights[cell] = max(heights[cell], p[a + 1] * (1 - f - h) + p[b + 1] * f + p[c + 1] * h);
        }
    }
  }
  const rays = [];
  for (const step of [3, 7, 14])
    for (let i = 0; i < 10; i++) {
      const a = (tau * i) / 10 + step;
      rays.push([round(step * cos(a)) + side * round(step * sin(a)), density / step]);
    }
  // Local bounce from the honey lanterns and cool mineral seams is
  // carried through the same linear vertex colors as the town scenery.
  const lights = [
    [gx, 2.48, gz + 0.42, 1.04, 0x29f5d6, 0.92],
    [cx, 1.68, cz, 1.21, 0x26efd2, 0.47],
    ...crystals.map(([x, z, s]) => [x, 0.71 * s, z, 0.49 + s * 0.69, 0x1ad5c8, 0.39]),
  ];
  for (const sign of [-1, 1]) {
    lights.push(
      [gx + sign * 1.071, 0.81, gz + 0.21, 1.24, 0xff9a35, 0.78],
      [cx + 2 * sign, 2.06, cz - 2, 0.91, 0xff922e, 0.79],
    );
  }
  for (const { geometry: g } of root.children) {
    const { position: p, normal: n, color: c } = g.attributes;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i),
        cell = at(x, z);
      let occ = 0;
      for (const [offset, scale] of rays) {
        const h = heights[cell + offset] - y;
        occ += min(1, max(0, h * scale - 0.09));
      }
      const r = hypot(x - cx, z - cz),
        shade = occ / rays.length;
      const rim = ease(r, 5.6, 8.69);
      const deep = ease(0.18 - y, 0, 1.11) * ease(z, 14.5, 16.12);
      const pathLight = 0.9 + 0.089 * sin(2 * x + 0.51 * z + sin(3 * z)) + 0.067 * cos(3.61 * z - x);
      const light = lerp(1, pathLight, ease(r, 3.5, 5.1)) * (1 - 0.49 * rim) * (1 - 0.75 * deep);
      const ao = 1 - 0.73 * shade;
      const raw = new T.Color().fromBufferAttribute(c, i);
      const luminous = ease(max(raw.r, raw.g, raw.b), 0.69, 1.52);
      const bounced = 0.112 * bell((r - 3.32) / 1.15) * bell((y + 0.18) / 0.62);
      // The opening above the return stair lights the crown from
      // the west. Let the two low amber lamps keep the landing warm.
      const crown = bell((x - gx + 0.84) / 2.31) * bell((z - gz) / 0.84) * ease(y, 0.72, 2.89);
      const sky = crown * (0.54 + 1.54 * max(0, n.getY(i) * 0.76 - n.getX(i) * 0.65));
      const dye = new T.Color().setRGB(
        raw.r * light * ao,
        raw.g * light * ao + bounced * 0.64,
        raw.b * light * (1 - 0.51 * shade) + bounced * 0.72,
      );
      dye.r += sky * (0.012 + 0.78 * raw.r);
      dye.g += sky * (0.023 + 0.96 * raw.g);
      dye.b += sky * (0.032 + 0.58 * raw.b);
      for (const [u, h, v, radius, hue, power] of lights) {
        const dx = u - x,
          dy = h - y,
          dz = v - z;
        const d2 = (dx * dx + dy * dy + dz * dz) / (radius * radius);
        if (d2 > 3.1) continue;
        const incident = dx * n.getX(i) + dy * n.getY(i) + dz * n.getZ(i);
        const wrap = 0.34 + 0.66 * ease(incident / radius, -0.31, 0.4);
        const gain = power * exp(-1.59 * d2) * wrap;
        const k = color(hue);
        dye.r += gain * k.r * (0.22 + raw.r);
        dye.g += gain * k.g * (0.22 + raw.g);
        dye.b += gain * k.b * (0.22 + raw.b);
      }
      dye.lerp(raw, luminous);
      c.setXYZ(i, min(2.53, dye.r), min(2.53, dye.g), min(2.53, dye.b));
    }
  }
}
