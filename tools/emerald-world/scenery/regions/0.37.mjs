// Route 122 — Mt. Pyre from the water. The only event is the cave warp.
export const name = "Route 122";
export const actors = {};

// Water, beach and banks are drawn by shoreline.mjs.
export const shore = { kind: "cliff", sand: (map) => (x, z) => !map.solid(x, z) && !map.water(x, z) };

export default function route122(brush, lay) {
  const { T, map, root, random } = brush;
  const { width, height, solid, tile } = map;
  const door = map.warps.find((w) => w.to === "24.15");
  const { sin, cos, abs, PI, floor, min, max, hypot, sqrt } = Math;
  const { lerp, smoothstep: smooth } = T.MathUtils;
  const tau = 2 * PI;
  const range = (a, b) => lerp(a, b, random());
  const drift = (a) => range(-a, a);
  const pick = (a) => a[floor(random() * a.length)];
  const series = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));
  const clamp = (t) => min(1, max(0, t));
  const sides = [-1, 1];
  const palette = new Map();
  function paint(c) {
    if (c.isColor) return c;
    if (!palette.has(c)) palette.set(c, new T.Color(c));
    return palette.get(c);
  }
  const mix = (a, b, f) => paint(a).clone().lerp(paint(b), clamp(f));
  const ink = 0x252039,
    wine = 0x652637,
    cedar = 0x883f32,
    vermilion = 0xd73822;
  const gold = 0xf9b341,
    bronze = 0xad5c28,
    paper = 0xfff3cd,
    honey = 0xffdf85;
  const slate = 0x41425a,
    jade = 0x237b72,
    teal = 0x184454,
    patina = 0x66b699;
  const moss = 0x81ae3e,
    lime = 0xbcd752,
    leaf = 0x40833b,
    spruce = 0x185851;

  // Keep small details with the rock, tree or shore which carries them.
  const cells = new Map();
  let g;
  function at(x, z, ground = false) {
    const key = [floor((x + 0.5) / 5), floor((z + 0.5) / 5), +ground].join(",");
    if (!cells.has(key)) cells.set(key, { p: [], c: [], i: [], ground });
    g = cells.get(key);
  }
  function vertex(x, y, z, c, k = 1) {
    const p = paint(c);
    g.c.push(k * p.r, k * p.g, k * p.b);
    return g.p.push(x, y, z) / 3 - 1;
  }
  function quad(a, b, c, d) {
    g.i.push(a, b, d, d, b, c);
  }
  function join(a, b, n) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      quad(a + i, b + i, b + j, a + j);
    }
  }
  function cap(a, n, center, down = false) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      g.i.push(a + (down ? j : i), center, a + (down ? i : j));
    }
  }
  // Horizontal courses, from the foot of a stone to its worn upper bevel.
  function courses(x, y, z, rows, n = 8, d = 1, phase = 0) {
    let last;
    for (const [h, r, c, k = 1] of rows) {
      const start = g.p.length / 3;
      for (let j = 0; j < n; j++) {
        const a = phase + (tau * j) / n;
        vertex(x + r * cos(a), y + h, z + d * r * sin(a), c, k * (0.94 + 0.06 * cos(3 * a)));
      }
      if (last === undefined) cap(start, n, vertex(x, y + h, z, c, k), true);
      else join(last, start, n);
      last = start;
    }
    const [h, , c, k = 1] = rows.at(-1);
    cap(last, n, vertex(x, y + h, z, c, k));
  }
  function bud(x, y, z, w, h, d, c, n = 6) {
    courses(
      x,
      y,
      z,
      [
        [-0.86 * h, w * 0.49, c, 0.48],
        [0, w, c, 0.88],
        [0.81 * h, w * 0.58, c, 1.17],
      ],
      n,
      d / w,
    );
  }
  // Carry the section around bends so a twisted branch has no open joints.
  function stem(path, c, n = 6) {
    const line = path.map(([x, y, z]) => new T.Vector3(x, y, z));
    let u = new T.Vector3(0, 0, 1);
    for (let i = 0; i < line.length; i++) {
      const axis = line[min(i + 1, line.length - 1)]
        .clone()
        .sub(line[max(0, i - 1)])
        .normalize();
      if (abs(axis.dot(u)) > 0.96) u.set(1, 0, 0);
      const v = u.clone().cross(axis).normalize();
      u = axis.clone().cross(v);
      const [x, y, z, r, tint = c] = path[i],
        a = g.p.length / 3;
      for (let j = 0; j < n; j++) {
        const t = (j * tau) / n,
          w = cos(t) * r,
          h = sin(t) * r;
        vertex(
          x + w * u.x + h * v.x,
          y + w * u.y + h * v.y,
          z + w * u.z + h * v.z,
          tint,
          0.88 + 0.12 * sin(t),
        );
      }
      if (i) join(a - n, a, n);
      else cap(a, n, vertex(x, y, z, tint), true);
      if (i === line.length - 1) cap(a, n, vertex(x, y, z, tint));
    }
  }

  // Trace exposed tile edges, including the shallow but impassable north
  // shore and the notch behind the entrance. Soften the stair steps with
  // two corner cuts before sampling by arc length.
  function mountain(x, z) {
    const id = tile(x, z);
    return z < 35 && solid(x, z) && (id < 0x150 || id === 0x172 || id === 0x174 || id === 0x191);
  }
  const links = new Map(),
    north = Array(width).fill(14);
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++)
      if (mountain(x, z)) {
        north[x] = min(north[x], z - 0.5);
        for (const [u, v] of [
          [0, -1],
          [1, 0],
          [0, 1],
          [-1, 0],
        ]) {
          if (mountain(x + u, z + v)) continue;
          const a = x + 0.5 * (u + v),
            b = z + 0.5 * (v - u);
          links.set(a + b * width, [a - v, b + u]);
        }
      }
  let rim = [],
    key = links.keys().next().value;
  for (let i = 0; i < links.size; i++) {
    const [x, z] = links.get(key);
    rim.push(new T.Vector3(x, 0, z));
    key = x + z * width;
  }
  for (let j = 0; j < 2; j++)
    rim = rim.flatMap((p, i) => [0.25, 0.75].map((t) => p.clone().lerp(rim[(i + 1) % rim.length], t)));
  for (const p of rim) {
    if (abs(p.x - door.x) < 1 && p.z > door.z - 1 && p.z < door.z + 0.6) {
      p.x = door.x + (p.x - door.x) * 1.36;
      p.z -= 0.07;
    }
    if (p.z > door.z && abs(p.x - door.x) < 3) {
      // Socket the left light in the projecting, blocked corner of the cliff.
      const cut = smooth(p.z, 29.22, 29.91) * (1 - smooth(abs(p.x - 20.35), 0.38, 1.04));
      p.x -= 0.72 * cut;
      p.z -= 0.14 + 0.11 * cut;
    }
  }
  const coastline = new T.CatmullRomCurve3(rim, true);
  coastline.arcLengthDivisions = 800;
  const edge = coastline.getSpacedPoints(288).slice(0, -1);
  const reefs = [];
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      const t = tile(x, z);
      // Both variants occupy four collision squares, including the two
      // partial returns at the foot of the southern causeway.
      if (solid(x, z) && (t === 0x150 || t === 0x175 || t === 0x164))
        reefs.push({ x: x + 0.5, z: z + 0.5, low: t !== 0x175 });
    }
  const beach = [
    [19.64, 29.03],
    [25.29, 29.12],
    [25.49, 30.26],
    [24.68, 30.62],
    [24.29, 31.46],
    [22.66, 31.42],
    [19.76, 31.48],
    [19.45, 30.55],
  ];
  const spit = [
    [17.62, 39.58],
    [17.54, 38.67],
    [17.64, 36.88],
    [18.29, 36.5],
    [19.79, 36.42],
    [21.26, 36.56],
    [21.49, 37.06],
    [21.49, 39.58],
  ];
  const shore = [beach, spit, edge.filter((_, i) => i % 2 === 0).map((p) => [p.x, p.z])].flatMap((loop) =>
    loop.map(([x, z], i) => {
      const [u, v] = loop[(i + 1) % loop.length],
        a = u - x,
        b = v - z;
      return { x, z, a, b, inv: 1 / (a * a + b * b) };
    }),
  );
  // Distance to rock or sand drives both pigment and the broken line of foam.
  function depth(x, z) {
    let d = 25;
    for (const p of shore) {
      const u = x - p.x,
        v = z - p.z;
      if (abs(u) > 7 || abs(v) > 7) continue;
      const t = clamp((u * p.a + v * p.b) * p.inv);
      d = min(d, (u - t * p.a) ** 2 + (v - t * p.b) ** 2);
    }
    let r = sqrt(d);
    for (const p of reefs) {
      const dx = abs(x - p.x),
        dz = abs(z - p.z);
      if (max(dx, dz) > r + 1.2) continue;
      r = min(r, hypot(dx, dz) - 0.97 + 0.074 * cos(dx * 5 + dz * 4));
    }
    return max(0, r);
  }
  function swell(x, z) {
    return (
      0.49 * sin(3.42 * z + 0.93 * x + 1.6 * sin(0.82 * x + 0.7 * z)) +
      0.34 * cos(6.73 * z - 1.68 * x + sin(x * 3.16 + z)) +
      0.17 * sin(11.85 * z + 2.3 * x)
    );
  }
  // The sea sits at Surf level. Taper its swell to zero at tile centres,
  // and sink the distant apron under the two connected routes.
  function tide(x, z) {
    const k = 1 - (0.5 + 0.5 * cos(tau * x)) * (0.5 + 0.5 * cos(tau * z));
    const apron = smooth(max(-0.5 - z, z - height + 0.5), 0, 0.37);
    // Drop the bed under both banks. The live dismount wave can lift
    // blue vertices by nearly a tenth of a tile.
    const bank = min(
      max(abs(x - 22.48) - 2.69, abs(z - 29.73) - 0.54),
      max(abs(x - 22.09) - 2.29, abs(z - 30.59) - 0.69),
      max(abs(x - 19.5) - 1.72, abs(z - 38.22) - 1.52),
    );
    return lerp(0.021 * k * swell(x, z), -0.154, max(apron, 1 - smooth(bank, -0.15, 0.269)));
  }
  // Carry the shallow water under Route 121's pier across the join. On
  // this side its tip is at z=-1.5, with three pairs of adjoining reefs.
  const pierRocks = [
    [5.5, -1.5],
    [6.5, -3.5],
    [14.5, -3.5],
    [16.5, -2.5],
    [18.5, -1.5],
    [20.5, -1.5],
  ];
  // A tapered brush stroke, following the swell. The filtered turquoise
  // highlights and water both respond to the field's live Surf displacement.
  function wash() {}

  // Fold the edges of the leaves back from the midrib and lighten the tips.
  function spray(x, y, z, r, n = 9) {
    const phase = random() * tau;
    for (let j = 0; j < n; j++) {
      const a = phase + j * 2.4,
        u = cos(a),
        v = sin(a);
      const s = r * range(0.57, 1.18),
        h = s * range(0.46, 1.04),
        w = s * range(0.105, 0.22);
      const c = pick([0x509936, 0x88c140, 0x2c9570, 0x70ad38]);
      const b = vertex(x, y, z, spruce, 0.72);
      for (const side of [-1, 0, 1])
        vertex(
          x + s * 0.39 * u - v * w * side,
          y + h * (side ? 0.63 : 0.84),
          z + s * 0.39 * v + u * w * side,
          c,
          side === 1 ? 0.67 : 1,
        );
      const t = vertex(x + s * 0.77 * u, y + 0.86 * h, z + s * 0.77 * v, mix(c, lime, 0.45));
      g.i.push(b, b + 2, b + 1, b, b + 3, b + 2, b + 1, b + 2, t, t, b + 2, b + 3);
    }
  }
  function bloom(x, y, z, s, c) {
    for (let j = 0; j < 5; j++) {
      const a = (tau * j) / 5 + x,
        u = s * cos(a),
        v = s * sin(a);
      const b = vertex(x, y, z, 0xf2893b);
      vertex(x + u * 0.66 - v * 0.42, y + 0.34 * s, z + v * 0.66 + u * 0.42, c);
      vertex(x + u, y + 0.62 * s, z + v, c, 1.21);
      vertex(x + u * 0.66 + v * 0.42, y + 0.24 * s, z + v * 0.66 - u * 0.42, c);
      quad(b, b + 1, b + 2, b + 3);
    }
    bud(x, y + s * 0.34, z, s * 0.32, s * 0.27, s * 0.32, honey, 5);
  }
  function azalea(x, y, z, s) {
    spray(x, y, z, s, 12);
    const c = pick([0xff6b49, 0xffce42, 0xfff9d0, 0xf55063]);
    for (let j = 0; j < 5; j++) {
      const a = 2.4 * j,
        r = range(0.15, 0.51) * s;
      bloom(x + r * cos(a), y + s * range(0.49, 0.72), z + r * sin(a), s * range(0.15, 0.24), c);
    }
  }
  // Flattened, wind-sheared pads on a crooked pine. Packed dim undersides,
  // overlapping boughs and little fans of needles catching the rim light.
  function pad(x, y, z, r, h, d, shade, sun, n = 11) {
    const phase = random() * tau;
    const base = g.p.length / 3;
    for (const [v, w, f] of [
      [-0.47, 0.61, 0],
      [0.03, 1, 0.36],
      [0.63, 0.76, 0.75],
    ]) {
      const start = g.p.length / 3;
      for (let i = 0; i < n; i++) {
        const a = (tau * i) / n,
          k = w * (1 + 0.13 * sin(4 * a + phase) + drift(0.085));
        vertex(
          x + r * cos(a) * k,
          y + h * (v + 0.14 * cos(3 * a + phase) + drift(0.09)),
          z + d * k * sin(a),
          mix(shade, sun, f + 0.16 * cos(a) + drift(0.08)),
          0.75 + 0.32 * f,
        );
      }
      if (start > base) join(start - n, start, n);
    }
    cap(base, n, vertex(x, y - h * 0.66, z, shade), true);
    cap(base + 2 * n, n, vertex(x, y + h, z, sun, 1.07));
  }
  function pine(x, y, z, s, wind, red = false) {
    at(x, z);
    const bark = 0x523039;
    const p = (u, h, v, r, c) => [x + s * u * wind, y + s * h, z + s * v, s * r, c];
    stem(
      [
        p(0, -0.24, 0, 0.26, slate),
        p(-0.13, 0.45, 0, 0.172),
        p(0.19, 0.94, 0.05, 0.144),
        p(0.26, 1.28, -0.01, 0.116),
        p(0.68, 1.64, 0, 0.078),
        p(0.59, 2.13, -0.04, 0.036),
      ],
      bark,
      8,
    );
    for (let j = 0; j < 4; j++) {
      const a = (j * tau) / 4 + 0.3;
      stem(
        [
          p(-0.09, 0.4, 0, 0.09),
          p(0.26 * cos(a), 0.066, 0.26 * sin(a), 0.086),
          p(0.55 * cos(a), -0.11, 0.54 * sin(a), 0.032),
        ],
        cedar,
      );
    }
    const dark = red ? 0x762838 : 0x174459,
      bright = red ? 0xf35225 : 0x58a146;
    for (const [u, v, h, k, b] of [
      [-0.51, -0.09, 1.28, 0.69, 0.72],
      [1.07, 0.12, 1.42, 0.82, 0.99],
      [0.18, 0.56, 1.68, 0.55, 1.23],
      [0.25, -0.36, 1.96, 0.69, 1.61],
      [0.81, 0, 2.21, 0.78, 1.72],
    ]) {
      const start = b < 1.4 ? 0.15 : 0.59;
      stem(
        [p(start, b, 0, 0.078), p(lerp(start, u, 0.8), h - 0.33, v * 0.82, 0.056), p(u, h, v, 0.033)],
        bark,
      );
      const w = k * s,
        a = x + wind * u * s,
        t = y + h * s,
        q = z + v * s;
      pad(a, t, q, w, w * 0.39, w * 0.65, dark, bright, 13);
      for (let i = 0; i < 6; i++) {
        const l = (tau * i) / 6 + drift(0.24),
          m = range(0.34, 0.6) * w;
        const hi = mix(bright, red ? 0xffab32 : lime, range(0.01, 0.39));
        pad(
          a + 0.62 * w * cos(l),
          t + w * range(0.04, 0.19),
          q + 0.39 * w * sin(l),
          m,
          m * 0.55,
          m * 0.78,
          mix(dark, bright, 0.21),
          hi,
          7,
        );
      }
    }
  }
  // Crystalline shoulders alternate with soft, recessed sediment. The tilt,
  // vertical ribs and scalloped lip are continuous across changes in colour.
  function rock(x, y, z, w, h, d, c, green = false, n = 10, lean = 0) {
    at(x, z);
    const phase = random() * tau,
      slope = drift(0.087),
      pitch = drift(0.081);
    const base = g.p.length / 3;
    const profile = [
      [0, 0.93, 0x2e4257],
      [0.21, 1, 0x49526b],
      [0.58, 0.89, mix(c, slate, 0.38)],
      [0.82, 0.83, c],
      [0.93, 0.71, green ? leaf : mix(c, 0xeeb780, 0.26)],
      [1, 0.49, green ? moss : mix(c, 0xffcf95, 0.42)],
    ];
    for (const [f, r, tint] of profile) {
      const b = g.p.length / 3;
      for (let i = 0; i < n; i++) {
        const a = (tau * i) / n + phase,
          u = cos(a),
          v = sin(a);
        const groove = sin(a * 3 + phase) + 0.51 * cos(a * 5 - phase);
        const k = r * (0.998 + 0.074 * groove + 0.046 * sin(3 * a + f * 4) + 0.04 * cos(4 * a));
        const level = f + k * (slope * u + pitch * v + 0.047 * groove);
        vertex(
          x + w * (k * u + f * lean),
          y + h * level,
          z + d * v * k,
          tint,
          0.91 + 0.14 * groove + 0.06 * u + drift(0.055),
        );
      }
      if (b > base) join(b - n, b, n);
    }
    cap(base, n, vertex(x, y, z, slate), true);
    cap(
      base + n * (profile.length - 1),
      n,
      vertex(x + lean * w, y + h * 1.04, z, green ? lime : mix(c, 0xffdfb8, 0.39)),
    );
  }
  function pebble(x, y, z, r, c, h = 0.53) {
    const n = 6,
      phase = random() * tau,
      first = g.p.length / 3;
    for (let j = 0; j < 2; j++) {
      const a = g.p.length / 3;
      for (let i = 0; i < n; i++) {
        const t = phase + (tau * i) / n,
          k = r * (1 - 0.27 * j + drift(0.12));
        vertex(
          x + k * cos(t),
          y + r * h * (0.86 * j + drift(0.14)),
          z + 0.78 * k * sin(t),
          c,
          j ? 0.97 : 0.51,
        );
      }
      if (j) join(a - n, a, n);
    }
    cap(first + n, n, vertex(x, y + r * h, z, c, 1.21));
  }
  function skerries() {
    for (const p of reefs) {
      const { x, z, low } = p;
      const h = low ? range(0.53, 0.77) : range(0.73, 1.05);
      p.top = h;
      lay.stack({
        x,
        z,
        h: 1.35 * h,
        r: low ? 0.8 : 0.92,
        warm: 0.35,
        cap: low ? 0.9 : random() < 0.3 ? 0.7 : 0,
      });
    }
  }

  // The field camera looks north. Let the back of the mountain climb away
  // from the last surf square instead of putting a sheer wall across the view.
  function limit(x, z) {
    const i = floor(x);
    return 0.303 + max(0, z - lerp(north[i], north[i + 1], x - i)) * 0.702;
  }
  // The lower strata sweep right around the island. Use a common sample at
  // every split so the deep undercut stays closed across visibility cells.
  const cliff = edge.map(({ x, z }, i) => {
    const a = (tau * i) / edge.length;
    const dx = 19.6 - x,
      dz = 19.7 - z,
      d = hypot(dx, dz),
      u = dx / d,
      v = dz / d;
    const f = sin(8 * a + 0.6) + 0.49 * sin(14 * a + 2) + 0.3 * sin(23 * a);
    const ribs = sin(38 * a + 0.46 * sin(13 * a)) + 0.6 * cos(63 * a) + 0.32 * sin(92 * a);
    const cut = smooth(z, 26, 28) * (1 - smooth(abs(x - door.x), 1.14, 2.7));
    const h = lerp(2.43 + 0.58 * f + 0.18 * ribs, 3.68, cut);
    const rock = mix(0x846478, 0xbc846b, 0.51 + 0.26 * f + 0.12 * ribs);
    const face = mix(0x574b66, rock, 0.64);
    const rows = [
      [-0.125, 0, 0x233e59],
      [0.112, -0.036, 0x305169],
      [0.229, 0.064, 0x4b465d],
      [0.284, 0.157, 0x413859],
      [0.357, 0.019, face],
      [0.542, 0.036, rock],
      [0.57, 0.104, mix(rock, 0xffc68d, 0.31)],
      [0.604, 0.187, 0x5c4054],
      [0.66, 0.074, face],
      [0.779, 0.104, rock],
      [0.889, 0.213, mix(rock, 0xf2ba8c, 0.45)],
      [0.905, 0.194, 0x46583d],
      [0.956, 0.184, leaf],
      [1, 0.386, moss],
      [1.019, 0.64, mix(moss, lime, 0.71)],
      [1.025, 1.18, leaf],
    ];
    const col = rows.map(([t, r, c], j) => {
      const off =
        0.074 + r * (0.92 + 0.21 * f) + (0.045 + 0.053 * max(t, 0)) * ribs + 0.039 * sin(9 * t + a * 27);
      const X = x + u * off,
        Z = z + v * off;
      const val = t < 0 ? t : (t + 0.021 * sin(4 * t + a * 17) + 0.012 * cos(7 * t + a * 31)) * h;
      const roof = limit(X, Z);
      const Y = val * min(1, roof / h);
      return [X, Y, Z, c, 0.91 + 0.108 * ribs + 0.092 * sin(11 * a + 3 * t) + 0.042 * cos(i * 2.4 + j * 1.7)];
    });
    // Undulating scree behind the lip, especially along the shallow north
    // slope. Stop the long fan triangles well inside the central massif.
    const [X, Y, Z] = col.at(-1);
    for (const t of [0.039, 0.081, 0.121, 0.175, 0.23, 0.31, 0.42, 0.56]) {
      const m = lerp(X, 19.6, t),
        n = lerp(Z, 19.7, t);
      const k = 0.38 * cos(1.8 * m + 1.62 * n) + 0.25 * sin(3.2 * n - 1.27 * m) + 0.19 * cos(m * 4.6 + n);
      const val = lerp(Y, 2.92 + 0.31 * f, smooth(t, 0, 0.53)) + k * 0.37 * smooth(t, 0, 0.14);
      const tint = mix(spruce, moss, 0.47 + 0.47 * k + 0.29 * sin(m + n * 2));
      col.push([m, min(val, limit(m, n) * 0.79), n, tint, 0.88 + 0.17 * cos(2.4 * m - 1.47 * n)]);
    }
    return col;
  });
  function wall() {
    const n = cliff.length;
    for (let k = 0; k < n; k += 12) {
      const [x, , z] = cliff[k + 6][0];
      at(x, z);
      let prev;
      for (let j = k; j <= k + 12; j++) {
        const col = cliff[j % n],
          start = g.p.length / 3;
        for (const p of col) vertex(...p);
        if (j > k) {
          for (let i = 1; i < col.length; i++) quad(prev + i - 1, prev + i, start + i, start + i - 1);
        }
        prev = start;
      }
    }
    // Batch the buried centre separately so the coastal meshes can cull
    // without including the summit in every bounding box.
    at(19.6, 19.7);
    const center = vertex(19.6, 1.44, 19.7, leaf);
    for (const col of cliff) vertex(...col.at(-1));
    cap(center + 1, n, center);
  }

  function fringe(x, y, z, r, dx, dz) {
    for (let j = 0; j < 3; j++) {
      const k = drift(0.2),
        w = r * range(0.11, 0.23),
        h = r * range(0.32, 1.17);
      const u = x + k * dz,
        v = z - k * dx;
      const b = vertex(u - 0.04 * dx - w * dz, y, v - 0.04 * dz + w * dx, leaf);
      vertex(u + w * dz, y, v - w * dx, moss);
      vertex(u + dx * 0.1 - w * dz, y - 0.33 * h, v + dz * 0.1 + w * dx, spruce);
      vertex(u + dx * 0.1 + w * dz, y - 0.34 * h, v + dz * 0.1 - w * dx, leaf);
      vertex(u + 0.109 * dx + 0.042 * dz, y - h, v + 0.109 * dz - 0.042 * dx, spruce, 0.72);
      quad(b, b + 1, b + 3, b + 2);
      g.i.push(b + 2, b + 3, b + 4);
    }
  }
  function tideline() {
    for (let i = 0; i < edge.length; i++) {
      const [x, , z] = cliff[i][0],
        [u, y, topZ] = cliff[i][14];
      const v = topZ - 0.34 * smooth(z, 29.6, 30.6) * (1 - smooth(abs(x - 15), 0.56, 1.43));
      const back = cliff[(i + edge.length - 1) % edge.length][0];
      const a = Math.atan2(back[0] - x, z - back[2]),
        dx = cos(a),
        dz = sin(a);
      at(u, v);
      const nearGate = z > 26.97 && x > 19.2 && x < 26.1;
      if (random() < 0.73) {
        pad(
          u,
          y - 0.075,
          v,
          range(0.24, 0.43),
          range(0.12, 0.23),
          range(0.24, 0.43),
          spruce,
          pick([moss, leaf, lime]),
          7,
        );
        if (random() < 0.41) spray(u, y + 0.023, v, range(0.16, 0.41));
        if (random() < 0.14) azalea(u, y + 0.021, v, 0.37);
      }
      if (!nearGate && random() < 0.42) {
        const [X, Y, Z] = cliff[i][12];
        fringe(X + 0.055 * dx, Y + 0.041, Z + 0.055 * dz, min(0.91, y * 0.57), dx, dz);
      }
      if (nearGate) continue;
      if (i % 3 === 0) {
        const reach = range(0.19, 0.36);
        const r = min(limit(x, z), range(0.37, 1.85));
        rock(
          x - 0.438 * dx,
          -0.115,
          z - 0.438 * dz,
          reach + 0.21,
          r + 0.115,
          reach + 0.195,
          pick([0x806579, 0xac7866, 0x867181]),
          random() < 0.4,
          9,
          -dx * 0.119,
        );
        if (r > 0.6 && random() < 0.45) spray(x - 0.28 * dx, r - 0.038, z - 0.28 * dz, 0.33);
      }
      at(x, z);
      if (random() < 0.79)
        pebble(
          x + 0.046 * dx,
          -0.062,
          z + 0.046 * dz,
          range(0.124, 0.245),
          pick([slate, 0x7f6b78, 0xaba18c]),
          0.96,
        );
      if (random() < 0.7) {
        const distance = range(0.26, 0.53);
        wash(
          series(8, (j) => {
            const k = (j / 7 - 0.5) * 0.68,
              d = distance + 0.04 * sin(1.2 * j + i);
            return [x + dx * d - dz * k, z + dz * d + dx * k];
          }),
          range(0.023, 0.071),
          0xabfff0,
          0.029,
        );
      }
    }
  }
  // Separate buttresses break up the skyline. The rock beds dip together
  // within each crag but shear against their neighbours at the vertical cuts.
  function crag(x, z, w, d, h, lean, beds, green) {
    at(x, z);
    const n = 12 + 2 * floor(w * 2),
      phase = random() * tau,
      tilt = drift(0.44);
    const foot = g.p.length / 3,
      span = h / beds;
    const ochre = pick([0xb27d65, 0xbd8869, 0x987076, 0xa37471, 0xb58274]);
    const joint = series(n, (i) => {
      const a = (tau * i) / n,
        u = cos(a),
        v = sin(a),
        fissure = drift(0.088);
      const k = 1 + 0.136 * sin(3 * a + phase) + 0.107 * cos(5 * a - phase) + fissure;
      return { u, v, a, k, shade: 0.91 + 0.12 * cos(7 * a) + 1.51 * fissure };
    });
    const shelf = [];
    for (let b = 0; b < beds; b++) {
      const top = b === beds - 1,
        grass = top && green;
      const c = mix(ochre, 0x63516b, range(0.07, 0.54));
      const rows = [
        [0.015, 0.009, 0x50425d],
        [0.104, 0.035, mix(c, slate, 0.43)],
        [0.55, 0.012, c],
        [0.68, 0.01, mix(ochre, 0xffd99a, 0.17)],
        [0.714, 0.018, mix(c, 0x57384c, 0.43)],
        [0.837, 0.026, mix(c, 0xebbc94, 0.36)],
        [0.91, 0.007, grass ? leaf : ochre],
        [0.979, top ? -0.113 : -0.107, grass ? moss : mix(c, 0xf0bb8a, 0.39)],
      ];
      for (const [f, step, tint] of rows) {
        const t = (b + f) / beds,
          start = g.p.length / 3;
        for (const { u, v, a, k, shade } of joint) {
          const r = k * (1 - 0.46 * t + step + 0.044 * sin(4 * a + phase + t * 4));
          const X = x + w * r * u + lean * t,
            Z = z + d * r * v;
          const s = sin(3 * a + t + phase) + 0.65 * sin(6 * a - t * 3);
          const val = t * h + (tilt * u + 0.27 * v + 0.19 * s) * min(1, span) * (1 - 0.66 * t * t);
          const Y = min(limit(X, Z) - 0.104 * (1 + s * 0.54) * smooth(t, 0.49, 0.99), val);
          vertex(X, Y, Z, tint, shade * (0.84 + 0.15 * f + 0.05 * sin(9 * a + f * 2)));
          if (grass && f === 0.979) shelf.push([X, Y, Z, u, v]);
        }
        if (start > foot) join(start - n, start, n);
      }
    }
    const H = min(h, limit(x + lean, z));
    cap(g.p.length / 3 - n, n, vertex(x + lean, H, z, green ? lime : 0xca9c80));
    for (const [u, y, v, dx, dz] of shelf) {
      if (random() < 0.75) pad(u, y - 0.084, v, 0.45, 0.207, 0.41, spruce, pick([leaf, moss, lime]), 8);
      if (random() < 0.18) spray(u, y, v, 0.36);
      if (random() < 0.27) fringe(u + 0.12 * dx, y + 0.04, v + 0.12 * dz, 0.8, dx, dz);
    }
    return H;
  }
  function massif() {
    // Staggered ridges, with the cleft over the landing framed by two pines.
    for (const [x, z, w, d, h, lean, beds, tree] of [
      [16.8, 13.6, 4.7, 4.14, 5.8, 0.71, 3, 0],
      [24.8, 14.4, 4.92, 4.78, 5.7, -0.3, 3, 0],
      [11.55, 16.9, 4.03, 4.63, 5.6, 0.24, 3, 0],
      [28.84, 17.98, 2.66, 4.06, 4.7, -0.57, 3, 0],
      [9.1, 20.62, 2.82, 4.77, 4.09, 0.37, 2, 0.67],
      [29.36, 22.65, 1.78, 3.04, 4.18, -0.17, 2, 0.71],
      [17.34, 19.61, 6.32, 6.22, 8.29, -0.85, 4, 0],
      [24.31, 19.65, 5.22, 5.07, 7.82, 0.39, 4, 0],
      [14.32, 20.82, 3.31, 4.68, 8.01, -0.57, 4, 0.64],
      [26.69, 21.77, 3.36, 3.51, 7.25, 0.55, 3, 0.69],
      [20.26, 21.66, 5.11, 4.81, 10.61, 0.69, 5, 0],
      [18.38, 22.04, 2.7, 2.72, 9.76, -0.33, 4, 0],
      [22.47, 22.49, 2.4, 2.62, 9.02, -0.04, 3, 0],
      [12.43, 24.44, 4.34, 4.27, 6.52, -0.66, 3, 0.9],
      [17.56, 25.14, 4.12, 3.87, 6.97, -0.79, 3, 0.73],
      [24.02, 24.42, 3.95, 2.94, 6.38, 0.59, 3, 0.86],
      [28.59, 24.07, 2.47, 2.18, 4.92, 0.58, 2, -0.66],
      [10.42, 27.35, 2.05, 2.99, 4.34, -0.37, 2, 0.63],
      [13.37, 28.16, 2.88, 1.99, 4.83, 0.62, 2, -0.72],
      [17.58, 28.07, 2.6, 1.87, 4.3, 0.54, 2, 0.83],
      [20.08, 26.71, 2.77, 2.12, 5.56, -0.61, 2, 0.74],
      [22.71, 26.4, 2.43, 1.87, 4.84, 0.35, 2, 0],
      [24.66, 26.49, 1.41, 1.28, 4.11, 0.24, 2, 0.84],
    ]) {
      const y = crag(x, z, w, d, h, lean, beds, tree !== 0 || h > 9);
      if (tree) pine(x + lean, y - 0.12, z, abs(tree), x < 21 ? -1 : 1, tree < 0);
    }
  }

  // Two small pieces of dry ground. The landing is five tiles wide and
  // two deep. Across the channel the headland pinches to a two-tile lane.
  function strand(loop, x, z, south) {
    at(x, z, true);
    const curve = new T.CatmullRomCurve3(
      loop.map(([a, b]) => new T.Vector3(a, 0, b)),
      true,
      "catmullrom",
      0.24,
    );
    const n = 104,
      line = curve.getSpacedPoints(n).slice(0, n);
    const golden = 0xf1c580,
      wet = 0xc78453;
    function sand(x, z, t) {
      const grit =
        0.5 + 0.23 * sin(6.4 * x - 3.6 * z) + 0.17 * cos(4 * x + 8 * z) + 0.12 * sin(13 * x - 11 * z);
      const path = abs(x - (south ? 19.51 : 22.05) + 0.08 * sin(z * 3));
      const k = smooth(path + 0.26 * grit, south ? 0.54 : 0.85, south ? 1.27 : 1.95);
      const lawn = south
        ? smooth(z + 0.22 * grit, 36.66, 37.63) * k
        : smooth(30.57 + 0.34 * grit - z, -0.21, 0.62) * k;
      return mix(golden, 0xffdda1, grit)
        .lerp(paint(0x95c546), lawn)
        .lerp(paint(wet), smooth(t + 0.051 * grit, 0.864, 1.02))
        .multiplyScalar(
          (0.85 + 0.19 * grit + drift(0.081)) * (south ? 1 : 0.53 + 0.47 * smooth(z, 29.17, 29.94)),
        );
    }
    const center = vertex(x, 0.017, z, sand(x, z, 0));
    let prev;
    for (const t of [0.086, 0.2, 0.32, 0.44, 0.56, 0.65, 0.73, 0.79, 0.84, 0.9, 0.945, 0.98, 1, 1.02]) {
      const base = g.p.length / 3;
      for (const p of line) {
        const u = lerp(x, p.x, t),
          v = lerp(z, south ? min(39.48, p.z) : p.z, t);
        const seam = south ? smooth(v, 39.16, 39.5) : 0;
        const h = 0.02 + drift(0.004) + 0.032 * smooth(t, 0.59, 0.91) - 0.112 * smooth(t, 0.963, 1.022);
        vertex(u, h * (1 - seam), v, sand(u, v, t * (1 - seam)));
      }
      if (prev === undefined) cap(base, n, center);
      else join(base, prev, n);
      prev = base;
    }
    for (let k = 0; k < n; k += 6) {
      const { x: u, z: v } = line[k];
      if ((south && v > 38.15) || (!south && v < 29.84)) continue;
      at(u, v);
      for (let j = 0; j < 2; j++) {
        const r = 1.047 + 0.125 * j;
        wash(
          series(8, (i) => {
            const p = line[(k + i) % n],
              f = r + drift(0.013);
            return [lerp(x, p.x, f), lerp(z, p.z, f)];
          }),
          j ? 0.019 : 0.044,
          j ? 0x80e9db : 0xc7fff2,
          0.03,
        );
      }
      at(u, v, true);
      for (let i = 0; i < 7; i++) {
        const p = line[(k + i) % n],
          f = range(0.67, 0.94);
        pebble(
          lerp(x, p.x, f),
          0.027,
          lerp(z, p.z, f),
          range(0.022, 0.097),
          pick([0xae7253, 0xffe09c, 0xe69b63, 0xffedbb]),
          0.49,
        );
      }
    }
  }
  function paving(x, z, w, d) {
    at(x, z, true);
    const n = 8,
      r = random() * 0.24,
      c = pick([0xd7a370, 0xd59567, 0xe4b987, 0xe9bf8b]);
    const base = g.p.length / 3;
    const corners = series(n, (i) => {
      const t = ((i + 0.5) * tau) / n + r;
      return [
        w * T.MathUtils.clamp(1.48 * cos(t), -1, 1) * range(0.89, 1),
        d * T.MathUtils.clamp(1.42 * sin(t), -1, 1) * range(0.87, 1),
      ];
    });
    for (const [h, s, tint, f] of [
      [-0.013, 1, 0x8d5948, 0.84],
      [0.035, 0.96, c, 0.91],
      [0.047, 0.88, c, 1.08],
    ]) {
      const a = g.p.length / 3;
      for (const [u, v] of corners) vertex(x + u * s, h, z + v * s, tint, f);
      if (a > base) join(a - n, a, n);
    }
    cap(base + n * 2, n, vertex(x, 0.049, z, c, 1.02));
  }
  function landing() {
    strand(beach, 22.7, 30.4, false);
    strand(spit, 19.5, 38.48, true);
    for (const [x, z, w, d] of [
      [22, 29.1, 0.79, 0.36],
      [22, 29.63, 0.91, 0.174],
      [21.57, 30.01, 0.46, 0.22],
      [22.51, 30, 0.47, 0.21],
      [22.12, 30.45, 0.71, 0.21],
      [21.26, 30.49, 0.19, 0.16],
      [22.96, 30.43, 0.16, 0.19],
      [21.66, 30.89, 0.43, 0.19],
      [22.59, 30.96, 0.47, 0.23],
      [19.49, 37.27, 0.69, 0.21],
      [19.14, 37.69, 0.38, 0.17],
      [19.95, 37.75, 0.39, 0.24],
    ])
      paving(x, z, w, d);
    for (const s of sides) {
      for (let i = 0; i < 7; i++) {
        const x = 19.5 + s * range(1.81, 1.89),
          z = range(37.22, 38.25);
        at(x, z);
        if (i % 3) spray(x, 0.018, z, range(0.135, 0.241));
        else azalea(x, 0.019, z, 0.214);
      }
      const x = 19.5 + 1.49 * s;
      at(x, 39);
      for (let j = 0; j < 3; j++) {
        const z = 38.83 + j * 0.26;
        courses(
          x,
          -0.065,
          z,
          [
            [0, 0.46, slate],
            [0.32, 0.415, 0x756377],
            [0.47, 0.31, 0xb79a84],
          ],
          7,
          0.85,
        );
        spray(x + 0.14 * s, 0.39, z, 0.27);
      }
    }
    for (let j = 0; j < 9; j++) {
      const x = range(23.55, 25.29),
        z = 29.24 + range(0, 0.11);
      at(x, z);
      if (j % 2) azalea(x, 0, z, range(0.29, 0.46));
      else spray(x, 0, z, 0.41);
    }
  }

  // The stair on the far side of this warp runs between stone lights.
  // Repeat their gilt collars and upturned hats here at the water's edge.
  function lantern(x, y, z, s) {
    at(x, z);
    const rows = [
      [0, 0.37, slate],
      [0.11, 0.37, 0x807281],
      [0.155, 0.292, 0xc0a38a],
      [0.205, 0.265, slate],
      [0.285, 0.18, 0xb59078],
      [0.35, 0.14, 0x826676],
      [0.65, 0.136, 0xb99378],
      [0.688, 0.17, bronze],
      [0.71, 0.173, honey],
      [0.77, 0.236, 0x775e73],
      [0.84, 0.321, 0xa68a7d],
      [0.88, 0.318, ink],
      [0.91, 0.234, bronze],
      [0.94, 0.212, gold],
      [1.19, 0.21, paper, 1.79],
      [1.34, 0.23, honey, 1.68],
      [1.36, 0.32, bronze],
      [1.405, 0.389, ink],
      [1.453, 0.393, teal],
      [1.519, 0.228, 0x327070],
      [1.644, 0.097, patina],
      [1.706, 0.075, ink],
      [1.744, 0.086, gold],
      [1.83, 0.023, honey],
    ];
    courses(
      x,
      y,
      z,
      rows.map(([h, r, c, k]) => [s * h, s * r, c, k]),
      8,
      1,
      PI / 8,
    );
    for (let i = 0; i < 6; i++) {
      const a = (i * tau) / 6;
      const p = (h, r, w) => [x + s * r * cos(a), y + s * h, z + s * r * sin(a), s * w];
      stem([p(0.893, 0.217, 0.024), p(1.376, 0.238, 0.029)], cedar, 5);
      stem(
        [p(1.64, 0.064, 0.023), p(1.53, 0.21, 0.021), p(1.464, 0.382, 0.029), p(1.51, 0.437, 0.017)],
        jade,
        5,
      );
    }
  }

  // Segment the arch into individual dressed stones. Behind their bevels
  // the reveal falls through indigo into a much darker inner chamber.
  function crypt(x, z) {
    at(x, z);
    function point(i, r, d) {
      const a = (PI * (i - 4)) / 13;
      if (i < 4) return [x - r, 0.331 * i, z + d];
      if (i > 17) return [x + r, 0.331 * (21 - i), z + d];
      return [x - r * cos(a), 1.324 + r * sin(a), z + d];
    }
    // Keep the chamber lining in front of the irregular rock beds but
    // behind the threshold and the inner bevel of the arch.
    const focus = vertex(x, 0.94, z - 0.055, 0x0f1023);
    for (let i = 0; i <= 21; i++) {
      const recess = i === 0 || i === 21 ? -0.18 : -0.117;
      const b = vertex(...point(i, 0.814, recess), i < 2 || i > 19 ? 0x353453 : 0x17142b);
      if (i) g.i.push(focus, b, b - 1);
    }
    g.i.push(focus, focus + 1, focus + 22);
    for (let i = 0; i < 21; i++) {
      const keystone = i === 10;
      const col = pick([0xb79b89, 0xc79b7a, 0xc6a08a, 0xa48a82]);
      const a = keystone ? 0.096 : drift(0.026);
      const w = keystone ? 1.278 : 1.133 + drift(0.037);
      const profile = [
        [0.766, -0.201, 0x1a172c],
        [0.714, 0.174, 0x33263e],
        [0.732, 0.281 + a, 0x715468],
        [0.793, 0.361 + a, col],
        [w - 0.046, 0.362 + a, col],
        [w, 0.291 + a, 0x846570],
        [w + 0.023, -0.281, 0x523748],
      ];
      const base = g.p.length / 3;
      for (const [r, d, c] of profile) {
        const b = g.p.length / 3;
        for (const [gap, k] of [
          [0, 0.56],
          [0.074, 1.04],
          [0.926, 1],
          [1, 0.57],
        ]) {
          const inset = gap === 0 || gap === 1 ? 0.03 : 0;
          vertex(...point(i + gap, r, d - inset), c, k);
        }
        if (b > base) for (let j = 0; j < 3; j++) quad(b + j - 4, b + j - 3, b + j + 1, b + j);
      }
    }
    for (const side of sides) {
      const u = x + side * 0.683;
      stem(
        [
          [u, 0.1, z - 0.086, 0.039],
          [u, 0.841, z - 0.086, 0.044],
          [u, 1.312, z - 0.086, 0.035],
        ],
        wine,
      );
      for (const h of [0.282, 0.395, 1.13])
        stem(
          [
            [u - 0.038, h, z - 0.054, 0.018],
            [u + 0.038, h, z - 0.054, 0.018],
          ],
          gold,
        );
    }
  }

  // Plaited straw. The folded white strips hang clear of the doorway.
  function rope(x, y, z, r, s) {
    const sag = 0.198 * s;
    const height = (t) => y - sag * (1 - t * t);
    for (let k = 0; k < 3; k++) {
      const line = series(61, (i) => {
        const t = i / 30 - 1,
          a = 37 * t + (k * tau) / 3;
        return [x + t * r, height(t) + 0.028 * s * cos(a), z + 0.032 * s * sin(a), 0.033 * s];
      });
      stem(line, [0xb47232, 0xffdc75, 0xfab34a][k], 5);
    }
    for (const f of [-0.85, -0.64, -0.37, 0.37, 0.64, 0.85]) {
      const u = x + r * f,
        v = height(f);
      const l = (0.31 + 0.126 * abs(f)) * s;
      const zig = [
        [0, 0],
        [0.029, 0.29],
        [-0.047, 0.27],
        [-0.021, 0.61],
        [-0.103, 0.59],
        [-0.062, 1],
      ];
      let prev;
      for (let j = 0; j < zig.length; j++) {
        const [a, b] = zig[j];
        const start = g.p.length / 3;
        for (const side of sides)
          vertex(
            u + s * (a + 0.046 * side),
            v - l * b,
            z + s * (0.063 + 0.018 * j + 0.016 * side),
            j % 2 ? paper : 0xd9b794,
          );
        if (j) quad(prev, start, start + 1, prev + 1);
        prev = start;
      }
    }
    courses(
      x,
      height(0) - 0.226 * s,
      z,
      [
        [0, 0.094 * s, bronze],
        [0.048 * s, 0.111 * s, honey],
        [0.117 * s, 0.066 * s, gold],
        [0.228 * s, 0.027 * s, bronze],
      ],
      10,
    );
    bud(x, height(0) - 0.26 * s, z, 0.038 * s, 0.058 * s, 0.038 * s, ink);
  }
  // Swept lacquer lintels with a rolled patinated ridge. The low lintel is
  // set behind the rope, leaving a full-height sightline into the portal.
  function lintel(x, y, z, w, s, rows) {
    let last;
    for (let i = 0; i <= 32; i++) {
      const t = i / 16 - 1,
        start = g.p.length / 3;
      for (const [h, d, c, k] of rows) vertex(x + t * w, y + s * (h + 0.223 * t ** 4), z + s * d, c, k);
      if (i) join(start, last, rows.length);
      else cap(start, rows.length, vertex(x - w, y + 0.223 * s, z, slate));
      last = start;
    }
    cap(last, rows.length, vertex(x + w, y + 0.223 * s, z, slate), true);
  }
  function crest(x, y, z, s) {
    const ring = (r, a, d, c) => vertex(x + r * s * cos(a), y + r * s * sin(a), z + s * d, c);
    let prev;
    for (const [r, d, c] of [
      [0.319, 0, ink],
      [0.326, 0.066, bronze],
      [0.293, 0.099, honey],
      [0.264, 0.101, gold],
      [0.25, 0.082, teal],
      [0.183, 0.088, 0x236f74],
    ]) {
      const a = g.p.length / 3;
      for (let j = 0; j < 24; j++) ring(r, (tau * j) / 24, d, c);
      if (prev !== undefined) {
        for (let j = 0; j < 24; j++) {
          const k = (j + 1) % 24;
          quad(prev + j, prev + k, a + k, a + j);
        }
      }
      prev = a;
    }
    cap(prev, 24, vertex(x, y, z + s * 0.092, jade), true);
    for (let j = 0; j < 8; j++) {
      const a = (PI * j) / 4,
        b = ring(0.038, a, 0.136, gold);
      ring(0.148, a - 0.331, 0.135, honey);
      ring(0.229, a, 0.105, paper);
      ring(0.148, a + 0.331, 0.135, gold);
      quad(b, b + 1, b + 2, b + 3);
    }
    bud(x, y, z + s * 0.155, 0.077 * s, 0.077 * s, 0.048 * s, 0xff8248, 10);
  }
  // Rolled ridge and paired bronze wind bells on the landing gate. The
  // end caps curl back above the roof, leaving the rope clear below.
  function eaves(x, y, z, s) {
    const ridge = [];
    for (let i = -12; i <= 12; i++) {
      const t = i / 12;
      ridge.push([
        x + 1.912 * s * t,
        y + s * (2.954 + 0.223 * t ** 4),
        z,
        s * (0.074 + 0.021 * t * t),
        abs(i) === 12 ? bronze : mix(teal, jade, 0.28 + 0.23 * cos(7 * t + 0.4)),
      ]);
    }
    stem(ridge, teal, 8);
    for (const side of sides) {
      const p = (u, h, d, r, c) => [x + s * u * side, y + s * h, z + s * d, r * s, c];
      stem(
        [
          p(1.78, 3.12, 0, 0.087, teal),
          p(1.92, 3.18, 0, 0.102, bronze),
          p(1.97, 3.25, 0, 0.073, honey),
          p(1.995, 3.38, 0, 0.012, gold),
        ],
        bronze,
        8,
      );
      const u = x + s * side * 1.788,
        v = z + 0.107 * s;
      stem([p(1.788, 2.91, 0.107, 0.023), p(1.788, 2.56, 0.107, 0.019)], wine, 5);
      courses(
        u,
        y,
        v,
        [
          [2.35, 0.126, bronze],
          [2.38, 0.132, honey],
          [2.42, 0.098, bronze],
          [2.54, 0.082, gold],
          [2.58, 0.036, honey],
        ].map(([h, r, c]) => [h * s, r * s, c]),
        8,
      );
      bud(u, y + 2.337 * s, v, 0.047 * s, 0.05 * s, 0.047 * s, ink);
      stem(
        [
          p(1.788, 2.32, 0.107, 0.014, gold),
          p(1.796, 2.23, 0.12, 0.035, wine),
          p(1.842, 2.08, 0.14, 0.057, vermilion),
          p(1.881, 2.016, 0.132, 0.061, 0xff7442),
        ],
        wine,
        6,
      );
    }
  }
  function gate(x, y, z, s, entrance) {
    at(x, z);
    const w = 1.178 * s;
    for (const side of sides) {
      const u = x + side * w;
      courses(
        u,
        y,
        z,
        [
          [-0.12, 0.241, slate],
          [0.15, 0.232, 0x92737a],
          [0.206, 0.206, 0xc7a47f],
          [0.22, 0.175, ink],
          [0.34, 0.175, teal],
          [0.372, 0.179, bronze],
          [0.408, 0.176, gold],
          [0.424, 0.161, wine],
          [0.6, 0.155, vermilion],
          [1.994, 0.131, vermilion],
          [2.062, 0.136, wine],
          [2.093, 0.148, gold],
          [2.135, 0.137, bronze],
          [2.248, 0.135, vermilion],
          [2.547, 0.156, vermilion],
          [2.58, 0.23, ink],
          [2.65, 0.244, gold],
          [2.73, 0.266, cedar],
        ].map(([h, r, c]) => [h * s, r * s, c]),
        12,
      );
      bud(u, y + 2.255 * s, z + 0.162 * s, 0.061 * s, 0.061 * s, 0.031 * s, gold, 9);
      for (let j = 0; j < 4; j++)
        courses(
          u,
          y + (0.45 + j * 0.049) * s,
          z,
          [
            [0, 0.164 * s, bronze],
            [0.025 * s, 0.17 * s, j % 2 ? gold : honey],
            [0.045 * s, 0.16 * s, bronze],
          ],
          10,
        );
      if (entrance) {
        const c = side < 0 ? 0x3493c0 : 0xe43a23;
        bud(u, y + 0.913, z + 0.14, 0.109, 0.15, 0.042, bronze, 9);
        bud(u, y + 0.929, z + 0.17, 0.084, 0.119, 0.043, c, 9);
        bud(u + 0.022, y + 0.974, z + 0.207, 0.024, 0.026, 0.019, paper);
      }
    }
    stem(
      [
        [x - 1.58 * s, y + 2.327 * s, z, 0.104 * s, bronze],
        [x - 1.5 * s, y + 2.327 * s, z, 0.111 * s],
        [x + 1.5 * s, y + 2.327 * s, z, 0.111 * s],
        [x + 1.58 * s, y + 2.327 * s, z, 0.104 * s, bronze],
      ],
      vermilion,
      8,
    );
    lintel(x, y + 2.626 * s, z, 1.75 * s, s, [
      [-0.069, -0.14, wine],
      [0.077, -0.14, cedar],
      [0.077, 0.14, vermilion],
      [0.027, 0.173, vermilion],
      [-0.059, 0.144, cedar],
    ]);
    lintel(x, y + 2.792 * s, z, 1.912 * s, s, [
      [-0.094, -0.212, ink],
      [0.019, -0.224, teal],
      [0.179, 0, jade],
      [0.064, 0.192, patina],
      [0.044, 0.242, teal],
      [-0.026, 0.248, teal],
      [-0.053, 0.255, gold],
      [-0.077, 0.25, bronze],
      [-0.095, 0.21, ink],
    ]);
    if (entrance) eaves(x, y, z, s);
    rope(x, y + 2.425 * s, z + 0.132 * s, w, s);
    crest(x, y + 2.576 * s, z + 0.262 * s, 0.938 * s);
  }
  function sanctuary() {
    const { x, z } = door;
    crypt(x, z);
    gate(x, 0, z + 0.366, 1.078, true);
    for (const s of sides) {
      const u = x + 1.907 * s,
        v = z + (s < 0 ? 0.959 : 0.259);
      lantern(u, 0, v, 0.905);
      azalea(u + 0.208 * s, 0.011, v + 0.098, 0.322);
      spray(u - 0.228 * s, 0.024, v + 0.079, 0.293);
      lantern(19.5 + 3.02 * s, 0.572, 38.45, 0.674);
    }
    gate(20.94, 10.34, 21.85, 0.922, false);
  }

  function thicket() {
    // Plant in the folded shelf itself. A low skirt of juniper gives way
    // to silver grass and scattered flowers on the sunnier benches.
    for (let i = 0; i < cliff.length; i++) {
      const col = cliff[i];
      for (let j = 15; j <= 20; j++) {
        const [x, y, z] = col[j];
        if (z > 27 && x > 19 && x < 26) continue;
        if (z > 18 && j > 17) continue;
        const open = limit(x, z) - y;
        if (open < 0.062 || random() < 0.47) continue;
        at(x, z);
        const r = range(0.29, 0.72),
          h = min(open * 0.89, range(0.26, 0.79) * r);
        const shade = pick([spruce, 0x205a41, 0x256c50]);
        const sun = pick([0x57a03c, 0x729c34, 0xa4c440, 0x6cbe62]);
        if (random() < 0.24 && j > 16)
          rock(x, y - 0.37, z, r, 0.37 + h, 0.71 * r, 0x897077, random() < 0.37, 7);
        else pad(x, y - 0.084, z, r, h, r * 0.74, shade, sun, 7);
        if (random() < 0.53) {
          const s = min(open * 0.66, r * 0.47);
          spray(x, y + h * 0.69 - 0.095, z, s, 6);
          if (random() < 0.39)
            for (let k = 0; k < 3; k++)
              bloom(
                x + drift(0.103),
                y + h * 0.73 + 0.019,
                z + drift(0.113),
                range(0.048, 0.083),
                pick([0xffc341, 0xff7753, 0xffeebf]),
              );
        }
      }
    }
    // The rear faces are visible from the water. Add broken outcrops and
    // contorted trees only where there is headroom above the north rim.
    for (const [x, z, h, w, d] of [
      [9.57, 14.78, 2.45, 1.36, 1.13],
      [12.46, 12.98, 2.39, 1.62, 1.46],
      [15.26, 11.31, 2.11, 1.36, 1.41],
      [19.33, 10.54, 2.26, 1.92, 1.27],
      [22.57, 10.71, 2.47, 1.64, 1.33],
      [25.52, 11.4, 2.69, 1.24, 1.32],
      [28.08, 13.14, 2.61, 1.53, 1.16],
      [30.4, 15.42, 2.45, 1.26, 1.04],
    ]) {
      rock(x, 0.2, z, w, h - 0.2, d, 0xae7764, true, 12, 0.093);
      for (let j = 0; j < 5; j++) {
        const t = (tau * j) / 5,
          a = x + 0.34 * w * cos(t),
          b = z + 0.31 * d * sin(t);
        pad(a, h - 0.033, b, 0.351, 0.227, 0.364, spruce, pick([leaf, moss, lime]), 7);
        if (j % 3 === 1) spray(a, h + 0.1, b, 0.316);
      }
    }
    for (const [x, z, k] of [
      [11.59, 17.16, 0.51],
      [28.51, 18.84, 0.58],
      [20.65, 14.17, 0.46],
    ]) {
      const y = limit(x, z) - 1.65;
      rock(x, 0.12, z, 1.71, y, 1.24, 0x927081, true, 12);
      pine(x, y, z, k, -1);
    }
  }
  function seaGardens() {
    // Cross fractures expose cooler, freshly split faces above the
    // encrusted waterline. Pockets of thrift on the weathered, lower reefs.
    // Short trailing crests, with detaching specks along the lee side.
    {
    }
  }

  // A little flat gold lotus under the lintel, echoing the enamel rosette
  // in the hall. Set the petals into the stone so there is no raised step.
  function inlay(x, z) {
    at(x, z, true);
    for (const [r, h, c] of [
      [0.279, 0.052, 0x885340],
      [0.254, 0.054, bronze],
      [0.237, 0.056, teal],
    ]) {
      const a = g.p.length / 3;
      for (let j = 0; j < 32; j++) {
        const t = (tau * j) / 32;
        vertex(x + r * cos(t), h, z + r * sin(t), c);
      }
      cap(a, 32, vertex(x, h, z, c));
    }
    for (let j = 0; j < 8; j++) {
      const a = (tau * j) / 8;
      const p = vertex(x + 0.035 * cos(a), 0.059, z + 0.035 * sin(a), gold);
      vertex(x + 0.134 * cos(a + 0.28), 0.059, z + 0.134 * sin(a + 0.28), honey);
      vertex(x + 0.206 * cos(a), 0.059, z + 0.206 * sin(a), paper);
      vertex(x + 0.134 * cos(a - 0.28), 0.059, z + 0.134 * sin(a - 0.28), gold);
      quad(p, p + 1, p + 2, p + 3);
    }
  }
  function offerings() {
    inlay(door.x, door.z + 0.12);
    // Shell and gravel drifts on the two storm beaches. Keep the worn
    // centre of the path quiet, and break up the sand near the vegetation.
    for (const [x, z, w, d] of [
      [20.69, 30.48, 0.44, 0.39],
      [23.93, 30.11, 0.65, 0.31],
      [24.44, 30.34, 0.32, 0.16],
      [19.65, 38.9, 0.91, 0.47],
      [19.39, 37.98, 0.86, 0.32],
    ]) {
      at(x, z, true);
      for (let j = 0; j < 67; j++) {
        const r = range(0.017, 0.076),
          a = range(0, tau);
        const u = x + w * cos(a) * random(),
          v = z + d * sin(a) * random();
        const c = pick([0xca8456, 0xeb9b65, 0xffebae, 0xffdb87, 0xe2af65]);
        const b = vertex(u - r, 0.041, v, c, 0.94);
        vertex(u, 0.039, v + 0.52 * r, c, 0.77);
        vertex(u + r, 0.042, v - 0.04 * r, c);
        vertex(u + 0.16 * r, 0.038, v - 0.56 * r, c, 1.12);
        quad(b, b + 1, b + 2, b + 3);
      }
    }
    // Short curls of grass on the dry side of each lantern.
    for (const [x, z, r] of [
      [24.7, 29.538, 0.49],
      [20.7, 29.52, 0.32],
      [18.07, 38.52, 0.31],
      [20.98, 38.54, 0.34],
    ]) {
      at(x, z);
      for (let k = 0; k < 58; k++) {
        const u = x + drift(r),
          v = z + drift(0.106),
          h = range(0.078, 0.204);
        const a = random() * tau,
          w = range(0.018, 0.037),
          c = pick([lime, moss, 0x7fb44e, 0xe9ca51]);
        const b = vertex(u - w * cos(a), 0.01, v - w * sin(a), spruce);
        vertex(u + w * cos(a), 0.01, v + w * sin(a), leaf);
        vertex(u + 0.17 * h * sin(a), h * 0.71, v - 0.17 * h * cos(a), c);
        vertex(u + 0.58 * h * sin(a), h, v - 0.58 * h * cos(a), mix(c, honey, 0.32));
        g.i.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
      }
    }
    // A pair of low votive cairns on the summit. The distant stones use
    // the two colours of the orb studs on the entrance posts below.
    for (const side of sides) {
      const x = 20.935 + 1.52 * side;
      at(x, 22.37);
      for (let j = 0; j < 4; j++) {
        const r = 0.354 - j * 0.053;
        courses(
          x + drift(0.05),
          10.296 + j * 0.149,
          22.37,
          [
            [0, r * 0.75, slate],
            [0.097, r, 0x786479],
            [0.197, r * 0.66, 0xc39176],
          ],
          7,
          0.81,
          0.21 * j,
        );
      }
      bud(x, 10.974, 22.37, 0.143, 0.158, 0.143, side < 0 ? 0x288dc8 : vermilion, 10);
    }
    for (const [x, y, z] of [
      [17.4, 4.27, 28.32],
      [25.02, 4.09, 26.48],
      [13.78, 4.8, 28.07],
      [28.2, 4.89, 24.38],
    ]) {
      at(x, z);
      for (let k = 0; k < 3; k++)
        azalea(x + drift(0.44), y - 0.054, z + range(0.13, 0.38), range(0.241, 0.414));
    }
  }

  function terrain() {
    if (cells.size) return;
    skerries();
    wall();
    tideline();
    massif();
    landing();
    sanctuary();
    thicket();
    seaGardens();
    offerings();
    const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
    for (const { p, c, i, ground } of cells.values()) {
      const geometry = new T.BufferGeometry();
      geometry.setAttribute("position", new T.Float32BufferAttribute(p, 3));
      geometry.setAttribute("color", new T.Float32BufferAttribute(c, 3));
      geometry.setIndex(i);
      geometry.computeVertexNormals();
      const mesh = new T.Mesh(geometry, material);
      if (ground) mesh.userData.fieldMaterial = 1;
      root.add(mesh);
    }
  }
  // This brush owns its entire outdoor floor, including the water under
  // the reefs. Don't lay a meadow through the swell at low tide.
  if (brush.terrain) brush.terrain = terrain;
  terrain();
}
