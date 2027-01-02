// Route 130 — the mirage above the trade winds
export const name = "Route 130";
export const actors = {
  1: 3, // Rodney
  2: 7, // Katie
  // 3 is the live, flag-controlled Liechi tree.
  4: 2, // Santiago
};

// Water, beach and banks are drawn by shoreline.mjs.
export const shore = {
  kind: "beach",
  firm: () => () => true,
  sand: (map) => (x, z) => !map.water(x, z),
  bank: () => () => false,
};

export default function route130(brush, lay) {
  const { T, root, map, random } = brush;
  const { width, height, tile, solid } = map;
  const { min, max, abs, round, floor, sqrt, hypot, cos, sin, PI } = Math;
  const { clamp, lerp, smoothstep: smooth } = T.MathUtils;
  const tau = 2 * PI;
  const range = (a, b) => lerp(a, b, random());
  const jitter = (s) => range(-s, s);
  const pick = (a) => a[floor(random() * a.length)];
  const palette = new Map();
  function paint(c) {
    if (c.isColor) return c;
    if (!palette.has(c)) palette.set(c, new T.Color(c));
    return palette.get(c);
  }
  const mix = (a, b, t) => paint(a).clone().lerp(paint(b), t);
  const foam = 0xd9fff8,
    mint = 0x86f6e3,
    pearl = 0xffefba;

  // This is one continuous seabed, including the field apron. Leave the
  // regional outdoor lens, Surf displacement and streamed links in place.
  if (brush.terrain) brush.terrain = () => {};
  const batches = new Map();
  let part;
  function use(x, z, size = 5) {
    const key = [floor((x + 0.5) / size), floor((z + 0.5) / size), size].join();
    if (!batches.has(key)) batches.set(key, { p: [], c: [], i: [] });
    part = batches.get(key);
  }
  const next = () => part.p.length / 3;
  function vertex(x, y, z, tint, gain = 1) {
    const { r, g, b } = paint(tint);
    part.c.push(r * gain, g * gain, b * gain);
    return part.p.push(x, y, z) / 3 - 1;
  }
  const tri = (a, b, c) => part.i.push(a, b, c);
  const quad = (a, b, c, d) => part.i.push(a, b, c, a, c, d);
  function band(lo, hi, n) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      quad(lo + i, hi + i, hi + j, lo + j);
    }
  }
  function cap(start, center, n, down = false) {
    for (let i = 0; i < n; i++) {
      const j = start + ((i + 1) % n);
      if (down) tri(center, start + i, j);
      else tri(center, j, start + i);
    }
  }

  const grains = Float32Array.from({ length: 4096 }, () => 2 * random() - 1);
  function noise(x, z) {
    const i = floor(x),
      j = floor(z),
      k = i + 117 * j;
    const u = smooth(x - i, 0, 1),
      v = smooth(z - j, 0, 1);
    return lerp(
      lerp(grains[k & 4095], grains[(k + 1) & 4095], u),
      lerp(grains[(k + 117) & 4095], grains[(k + 118) & 4095], u),
      v,
    );
  }

  // No Dive metatiles in this stretch. The three unblocked mountain-top
  // IDs are encircled by cliff walls. Don't turn them into tiny Surf pools.
  // Use the incoming layout for Mirage Island, never the berry's visibility.
  const mirage = tile(52, 9) === 0x10c;
  const skyZ = mirage ? -5.6 : 13.72;
  const inside = (x, z) => x >= 0 && z >= 0 && x < width && z < height;
  const cliff = (x, z) => {
    if (!inside(x, z)) return false;
    const t = tile(x, z);
    return (solid(x, z) && t !== 0x10c) || t === 0x71 || t === 0x6c || t === 0xbe;
  };
  const sand = (t) => (t >= 0x18d && t <= 0x19f) || (t >= 0x1a5 && t <= 0x1a7) || t === 0x124;
  const land = (x, z) =>
    mirage &&
    inside(x, z) &&
    !cliff(x, z) &&
    (tile(x, z) < 0x170 || sand(tile(x, z)) || tile(x, z) === 0x204);
  const lawn = (x, z) => land(x, z) && !sand(tile(x, z));

  // The visible ledges, water colours and lace along the tide line all
  // sample the same signed distance, in tiles. Keep single-cell cuts open.
  function distance(mask) {
    const values = new Float32Array(width * height);
    for (let z = 0; z < height; z++)
      for (let x = 0; x < width; x++) {
        const hit = mask(x, z);
        let d = 49;
        for (let j = max(0, z - 7); j <= min(height - 1, z + 7); j++)
          for (let i = max(0, x - 7); i <= min(width - 1, x + 7); i++) {
            const r = (x - i) ** 2 + (z - j) ** 2;
            if (r < d && mask(i, j) !== hit) d = r;
          }
        values[x + z * width] = (hit ? 1 : -1) * (sqrt(d) - 0.5);
      }
    return (x, z) => {
      const u = clamp(x, 0, width - 1),
        v = clamp(z, 0, height - 1);
      const i = min(width - 2, floor(u)),
        j = min(height - 2, floor(v)),
        k = i + width * j;
      const a = lerp(values[k], values[k + 1], u - i);
      const b = lerp(values[k + width], values[k + width + 1], u - i);
      return lerp(a, b, v - j) - hypot(x - u, z - v);
    };
  }
  const ridge = distance(cliff);
  const strand = mirage ? distance(land) : () => -7;
  const garden = mirage ? distance(lawn) : () => -7;

  // Find the playable side of each wall. An islet in front of a swimmer
  // needs a much lower profile than one behind the same swimmer.
  const passage = new Set();
  // Katie's channel and the three-tile cove entered only from Route 129.
  const queue = [
    [7, 21],
    [79, 30],
  ];
  while (queue.length) {
    const [x, z] = queue.pop(),
      k = x + z * width;
    if (!inside(x, z) || passage.has(k) || cliff(x, z)) continue;
    passage.add(k);
    queue.push([x + 1, z], [x - 1, z], [x, z + 1], [x, z - 1]);
  }
  function headroom(x, z, radius) {
    for (let j = round(z); j >= max(0, z - 7); j--) {
      for (let i = round(x - radius); i <= round(x + radius); i++) {
        if (inside(i, j) && passage.has(i + width * j)) return max(0.36, 0.25 + 0.94 * (z - j - radius));
      }
    }
    return 8;
  }

  // Tapered strokes with a fuller belly to leeward.
  function fleck(x, y, z, r, w, angle, c) {
    const u = cos(angle),
      v = sin(angle),
      k = next();
    vertex(x - u * r, y, z - v * r, c, 0.82);
    vertex(x - v * w, y + 0.002, z + u * w, c);
    vertex(x + u * r, y, z + v * r, c);
    vertex(x + 0.27 * r * u + 0.71 * v * w, y, z + 0.27 * r * v - 0.71 * u * w, c, 0.94);
    quad(k, k + 1, k + 2, k + 3);
  }
  function arc(x, y, z, rx, rz, a, span, w, c, segments = 12) {
    for (let j = 0; j <= segments; j++) {
      const t = j / segments,
        f = a + span * t;
      const r = w * (0.075 + sin(t * PI)) * (0.81 + 0.19 * sin(13 * t));
      const k = vertex(x + (rx - r) * cos(f), y, z + (rz - r) * sin(f), c, 0.82);
      vertex(x + (rx + r) * cos(f), y + 0.002, z + (rz + r) * sin(f), c);
      if (j) quad(k - 2, k, k + 1, k - 1);
    }
  }

  // Low eroded shapes, also used for sponges, leaf cushions and cloud tufts.
  function cushion(x, y, z, rx, h, rz, base, tip, n = 7) {
    const a = range(0, tau),
      start = next();
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < n; i++) {
        const f = a + (tau * i) / n,
          r = (j ? 0.69 : 1) * range(0.89, 1.07);
        vertex(
          x + rx * r * cos(f),
          y + h * (j * 0.68 + jitter(0.103)),
          z + rz * r * sin(f),
          j ? tip : base,
          range(0.79, 1.04),
        );
      }
    band(start, start + n, n);
    cap(start + n, vertex(x + 0.09 * rx, y + h, z, tip, 1.12), n);
    cap(start, vertex(x, y - 0.51 * h, z, base, 0.7), n, true);
  }

  // A taper perpendicular to its axis, including horizontal coral fingers.
  function stem(a, b, r, s, base, tip, n = 5, closed = true) {
    const axis = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
    const u = new T.Vector3(abs(axis.x) < 0.85 ? 1 : 0, 0, abs(axis.x) < 0.85 ? 0 : 1);
    const v = u.clone().cross(axis).normalize();
    u.crossVectors(axis, v);
    const start = next();
    for (const [p, w, c] of [
      [a, r, base],
      [b, s, tip],
    ])
      for (let j = 0; j < n; j++) {
        const f = (tau * j) / n,
          m = w * cos(f),
          l = w * sin(f);
        vertex(p[0] + u.x * m + v.x * l, p[1] + u.y * m + v.y * l, p[2] + u.z * m + v.z * l, c);
      }
    band(start, start + n, n);
    if (closed) for (let j = 1; j < n - 1; j++) tri(start + n, start + n + j + 1, start + n + j);
  }

  const granite = [
    [0x35455e, 0x866b6c, 0xd69e81, 0xffd696],
    [0x24415a, 0x705d65, 0xc48d73, 0xf5bd88],
    [0x2b485a, 0x686975, 0xb29286, 0xefd6aa],
    [0x30465e, 0x7e7374, 0xc89b79, 0xf1c692],
  ];
  const turf = [0x204d53, 0x23654e, 0x539835, 0xb9d946];
  const lilac = [0x273e62, 0x635d84, 0x93809a, 0xd8b0a2];

  // Tilt the cleavage plane through the whole tor. The narrow pale bed
  // follows that rake around every face, disappearing into the next rock.
  function tor(x, y, z, rx, h, rz, colors, angle = 0, vein = false) {
    const [foot, shade, face, sun] = colors;
    const n = h > 1.4 ? 10 : 8;
    const sides = [],
      c = cos(angle),
      s = sin(angle),
      start = range(-0.29, 0.29);
    const dx = jitter(0.28),
      dz = jitter(0.23),
      tilt = jitter(0.167),
      cut = jitter(0.12);
    const power = 0.53 + 0.31 * random();
    const chisel = (v) => Math.sign(v) * abs(v) ** power;
    for (let i = 0; i < n; i++) {
      const a = start + ((i + jitter(0.146)) * tau) / n,
        r = range(0.8, 1.08);
      const u = rx * r * chisel(cos(a)),
        v = rz * r * chisel(sin(a));
      sides.push([
        u * c - v * s,
        u * s + v * c,
        tilt * cos(a) + cut * sin(a) + jitter(0.051),
        range(0.69, 1.09),
      ]);
    }
    const top = range(0.37, 0.72);
    const profile = [
      [0, 0.89, foot],
      [0.28, 1, shade],
    ];
    if (vein)
      profile.push([0.46, 0.985, face], [0.484, 1.001, sun], [0.528, 1.005, sun], [0.545, 0.998, shade]);
    if (h > 0.51) profile.push([0.76, 0.88, face]);
    profile.push([0.945, top, sun]);
    const first = next();
    for (const [v, r, c] of profile) {
      const k = next();
      for (const [u, w, slope, light] of sides)
        vertex(x + u * r + dx * v * rx, y + h * v * (1 + slope), z + w * r + dz * v * rz, c, light);
      if (k !== first) band(k - n, k, n);
    }
    const crown = [x + dx * rx, y + h, z + dz * rz];
    cap(next() - n, vertex(...crown, sun, 1.08), n);
    // Small quartz scales follow the actual slope and facets of the
    // stone. Thin cracks run out across the lip of the bigger ledges.
    if (rx > 0.68 && colors !== turf) {
      const p = part.p;
      const topRing = first + (profile.length - 1) * n;
      const on = (a, b, d, t, f) =>
        [0, 1, 2].map((i) => lerp(lerp(p[3 * a + i], p[3 * b + i], f), p[3 * d + i], t));
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        const a = topRing + i,
          b = topRing + j;
        const t = 0.5 + 0.5 * sin(i * 45 + x * 32 + z * 18);
        for (let m = 0; m < 3; m++) {
          const f = 0.48 + 0.31 * cos(i * 13 + m * 17 + z),
            u = 0.12 + 0.47 * t;
          const q = on(a, b, topRing + n, u + 0.08 * m, f);
          const l = 0.061 * rx * (1.19 - 0.23 * m);
          fleck(q[0], q[1] + 0.009, q[2], l, l * 0.48, 0.31, t < 0.46 ? face : pearl);
        }
        if (t < 0.58 || h < 0.84) continue;
        const mark = (k, l, c) => {
          const q = on(a, b, a - n, k, l);
          return vertex(q[0] + 0.011 * (q[0] - x), q[1], q[2] + 0.011 * (q[2] - z), c);
        };
        const k = mark(0.02, 0.13, shade);
        mark(0.53, 0.34, shade);
        mark(0.42, 0.21, shade);
        mark(0.94, 0.59, face);
        tri(k, k + 2, k + 1);
        tri(k + 1, k + 2, k + 3);
      }
    }
    return crown;
  }

  // Folded, outward curling rosette. Dark copper sheaths among the green
  // leaves pick up the red from the neighbouring banks of branching coral.
  function rosette(x, y, z, r, bloom = false) {
    const phase = range(0, tau);
    for (let j = 0; j < 9; j++) {
      const f = phase + j * 2.4,
        u = cos(f),
        v = sin(f);
      const l = range(0.59, 1.01) * r * (1 - j * 0.054),
        w = range(0.12, 0.24) * r;
      const h = r * (0.35 + 0.065 * j) * range(0.83, 1.31);
      const blade = pick([0x389944, 0x8bc733, 0x419b5c, 0x6ab642]);
      const k = vertex(x, y, z, 0x145348);
      for (const side of [-1, 1])
        vertex(x + u * l * 0.41 - side * w * v, y + h * 0.74, z + v * l * 0.41 + side * w * u, blade);
      vertex(x + u * l * 0.52, y + h * 0.89, z + v * l * 0.52, blade, 1.22);
      vertex(x + u * l, y + h * (j < 4 ? 0.7 : 1.07), z + v * l, pick([0xc4df4d, 0xffe797, 0x8dda5c]));
      tri(k, k + 3, k + 1);
      tri(k, k + 2, k + 3);
      tri(k + 1, k + 3, k + 4);
      tri(k + 3, k + 2, k + 4);
    }
    if (bloom) {
      for (let i = 0; i < 3; i++) {
        const f = phase + i * 2.1,
          u = x + r * 0.19 * cos(f),
          v = z + r * 0.19 * sin(f);
        const h = y + r * range(0.85, 1.31);
        stem([x, y, z], [u, h, v], 0.084 * r, 0.136 * r, 0xbd2440, 0xff5b26);
        cushion(u, h, v, 0.14 * r, 0.206 * r, 0.14 * r, 0xff7022, 0xffcd36, 5);
      }
    }
  }

  // Leaning, ringed trunks with a crown of split, pleated fronds. Each
  // outer leaflet droops independently away from its bright midrib.
  function palm(x, y, z, h, lean) {
    const base = [x, y - 0.06, z],
      s = h * 0.055;
    let from = base;
    for (let i = 1; i <= 7; i++) {
      const t = i / 7,
        to = [x + lean * h * t * (1.67 - 0.67 * t), y + h * t, z - h * 0.073 * sin(t * 3.9)];
      stem(from, to, s * (1.69 - 0.74 * t), s * (1.27 - 0.63 * t), 0x70403a, 0xe6a358, 7);
      from = to;
    }
    const [u, v, w] = from;
    const phase = range(0, tau);
    for (let leaf = 0; leaf < 11; leaf++) {
      const a = phase + leaf * 2.4,
        dx = cos(a),
        dz = sin(a);
      const len = range(0.63, 0.92) * h * (1 - 0.019 * leaf),
        breadth = len * range(0.185, 0.246);
      const rise = h * (0.14 + 0.025 * leaf),
        hang = h * (0.29 - 0.053 * leaf);
      const green = pick([0x2f8f45, 0x4baf32, 0x679f26, 0x168357, 0x93bf33]);
      const tint = (t) => mix(0x135041, green, min(1, 2.4 * t)).lerp(paint(0xc5db41), t * t * 0.82);
      const blade = (t, b, shade) => {
        const d = len * t;
        const drop = abs(b) * 0.69;
        return vertex(
          u + dx * d - dz * b,
          v + rise * sin(2.86 * t) - hang * t * t - drop,
          w + dz * d + dx * b,
          tint(t),
          shade,
        );
      };
      let spine = blade(0, 0, 0.61);
      for (let j = 0; j < 7; j++) {
        const t = j / 7,
          tip = blade(t + 1 / 7, 0, 1.21);
        for (const side of [-1, 1]) {
          const b = side * breadth * range(0.83, 1.13),
            shade = side < 0 ? 0.93 : 0.64;
          const e = blade(t + 0.065, b * sin(PI * (t + 0.043)), shade);
          const f = blade(t + 0.193, b * sin(PI * (t + 0.14)), shade * 1.18);
          if (side < 0) quad(spine, tip, f, e);
          else quad(spine, e, f, tip);
        }
        spine = tip;
      }
    }
    for (let i = 0; i < 5; i++) {
      const a = (i * tau) / 5;
      cushion(
        u + 1.36 * s * cos(a),
        v - 1.42 * s,
        w + 1.36 * s * sin(a),
        s,
        1.46 * s,
        s,
        0x7e3925,
        0xffb028,
        5,
      );
    }
  }

  // Elk-horn colonies grow in fans, fork in the direction of the current
  // and have small ivory growing tips. Lower tiers bear plate corals.
  const reefs = [
    [0x9d3054, 0xf34945, 0xff9664, 0xffecd0],
    [0x97314d, 0xed5226, 0xffaf27, 0xfff1a0],
    [0x653c81, 0xb35498, 0xff85af, 0xffe6da],
  ];
  function antler(x, y, z, s, colors, angle) {
    const [root, body, edge, white] = colors;
    const u = cos(angle),
      v = sin(angle);
    const branch = (l, h, d) => [x + s * (u * l - v * d), y + s * h, z + s * (v * l + u * d)];
    const foot = [x, y - 0.08 * s, z],
      base = branch(0.02, 0.21, 0);
    const n = s > 0.95 ? 5 : 4;
    stem(foot, base, s * 0.164, s * 0.128, root, body, n, false);
    for (let i = -2; i <= 2; i++) {
      const d = jitter(0.14),
        side = i > 0 ? 1 : -1;
      const l = i * range(0.211, 0.257),
        h = 0.66 - abs(i) * 0.114 + jitter(0.071);
      const elbow = branch(l, h, d);
      stem(base, elbow, 0.093 * s, 0.064 * s, body, edge, n, false);
      for (let j = 0; j < 2; j++) {
        const b = l + side * (j ? 0.19 : -0.066),
          a = h + range(0.14, 0.31) - j * 0.113;
        const joint = branch(b, a, d + jitter(0.067));
        const end = branch(b + side * 0.03, a + range(0.076, 0.172), d + 0.016);
        stem(elbow, joint, 0.07 * s, 0.054 * s, body, edge, n, false);
        stem(joint, end, 0.057 * s, 0.04 * s, edge, white, n);
      }
    }
  }
  function plate(x, y, z, r, hue) {
    const n = r > 0.43 ? 10 : 7,
      phase = range(0, tau);
    const k = next();
    for (const [d, h, c] of [
      [0.38, -0.24, hue[0]],
      [1, 0.15, hue[3]],
      [0.85, 0.104, hue[1]],
    ]) {
      const start = next();
      for (let j = 0; j < n; j++) {
        const a = (tau * j) / n,
          w = d * r * (1 + 0.099 * cos(5 * a + phase) + 0.13 * sin(3 * a - phase));
        vertex(
          x + w * cos(a),
          y + r * (h + 0.14 * cos(a + phase) + 0.073 * sin(4 * a)),
          z + w * 0.76 * sin(a),
          c,
          j % 2 ? 0.84 : 1,
        );
      }
      if (start !== k) band(start - n, start, n);
    }
    cap(k + 2 * n, vertex(x, y - 0.036 * r, z, hue[0]), n);
  }
  function sponge(x, y, z, s) {
    for (let i = 0; i < 3; i++) {
      const a = (tau * i) / 3,
        r = range(0.12, 0.178) * s,
        h = range(0.51, 0.96) * s;
      const k = next(),
        n = 6;
      for (const [l, t, c] of [
        [0.78, 0, 0x632867],
        [1, 1, 0xff877c],
        [0.68, 1.02, pearl],
        [0.44, 0.68, 0x762b42],
      ]) {
        for (let j = 0; j < n; j++) {
          const u = (tau * j) / n,
            w = (0.11 + 0.156 * t) * s;
          vertex(x + w * cos(a) + l * r * cos(u), y + t * h, z + w * sin(a) + l * r * sin(u), c);
        }
      }
      for (let j = 0; j < 3; j++) band(k + j * n, k + j * n + n, n);
      cap(k + 3 * n, vertex(x + 0.21 * s * cos(a), y + 0.63 * h, z + 0.21 * s * sin(a), 0x572041), n);
    }
  }

  // Fold each blade over a raised rib. The long falls carry a few
  // overlapping coral bracts tucked into the leaf axils.
  function vine(x, y, z, len) {
    let a = [x, y, z];
    const n = Math.ceil(len / 0.2);
    for (let i = 1; i <= n; i++) {
      const t = i / n,
        side = i % 2 ? 1 : -1;
      const r = (0.31 - 0.19 * t) * (1 + 0.21 * sin(3 * x + 5 * i));
      const b = [x - 0.23 * t + 0.049 * sin(6 * t), y - len * t, z + 0.088 * sin(4 * t)];
      stem(a, b, 0.021, 0.014, 0x28513f, 0x69a737, 4);
      const [u, h, v] = a;
      const k = vertex(u, h, v, 0x145043);
      vertex(u + side * r * 0.32, h - 0.69 * r, v + 0.35 * r, 0x268353);
      vertex(u + side * r * 0.63, h - 0.32 * r, v + 0.61 * r, 0x98cb43);
      vertex(u + side * r * 0.79, h + 0.08 * r, v + 0.28 * r, 0x58a53b);
      vertex(u + side * r * 1.16, h - 0.73 * r, v + 0.78 * r, side > 0 ? 0xd5e858 : 0x9eca36);
      for (const j of [1, 2]) {
        if (side > 0) quad(k, k + j, k + 4, k + j + 1);
        else quad(k, k + j + 1, k + 4, k + j);
      }
      if (len > 1.27 && sin(3 * x) > 0 && i >= 2 && i <= 4) {
        const d = 0.16 - 0.019 * i;
        const bud = [u - side * d * 0.45, h - 0.096, v + 0.14];
        stem(a, bud, d * 0.32, d, 0x9d2545, 0xff5032, 5, false);
        stem(bud, [bud[0] - side * 0.064, h - 0.26, v + 0.23], d, 0.024, 0xff6530, 0xffdc69, 5);
      }
      a = b;
    }
  }

  // Two granite abutments and a tapering stone bridge on the eastern
  // massif. The aperture is high above a continuous, impassable ledge.
  function arch() {
    use(71, 11);
    for (const side of [-1, 1]) {
      const x = 71 + side * 2.17;
      tor(x, 0.13, 11, 1.57, 2.54, 1.46, granite[1], side * 0.29, true);
      tor(x + side * 0.83, 0.16, 11.63, 1.08, 1.93, 1.2, granite[2], -0.22);
    }
    let last;
    for (let i = 0; i <= 16; i++) {
      const t = (i - 8) / 8,
        x = 71 + t * 2.65,
        z = 11 + 0.31 * sin(t * 2.6);
      const h = 4.05 - 0.76 * t * t - 0.23 * t + jitter(0.107);
      const low = 3.09 - 1.79 * t * t - 0.27 * t + jitter(0.067);
      const w = 0.66 + 0.35 * t * t + jitter(0.09);
      const k = next();
      for (const [s, r, c] of [
        [-0.85, 0, 0x594556],
        [0.73, 0.08, 0x895c5e],
        [1, 0.41, 0xcb8365],
        [1, 0.49, 0xffc889],
        [0.95, 0.64, 0xb5806d],
        [0.79, 0.94, 0xffd59a],
        [0.62, 1, 0xaba84b],
        [-0.67, 1, 0x99be3f],
        [-1, 0.76, 0xad7965],
      ]) {
        vertex(x, lerp(low, h, r), z + w * s, c, range(0.79, 1.07));
      }
      if (i)
        for (let j = 0; j < 9; j++) {
          const b = (j + 1) % 9;
          quad(last + j, k + j, k + b, last + b);
        }
      if (i === 0 || i === 16) {
        for (let j = 1; j < 8; j++) {
          if (i) tri(k, k + j + 1, k + j);
          else tri(k, k + j, k + j + 1);
        }
      }
      if (i % 2 === 0) rosette(x, h - 0.11, z + 0.31, range(0.28, 0.56), i % 6 === 0);
      if (i % 3 === 1) {
        stem([x, h - 0.09, z + 0.53 * w], [x, h - 0.134, z + w], 0.045, 0.023, 0x528630, 0x28513f, 4);
        vine(x, h - 0.134, z + w, range(0.89, 1.82));
      }
      last = k;
    }
    palm(69.58, 3.67, 10.8, 1.93, -0.42);
    palm(72.23, 3.58, 11.43, 1.47, 0.58);
  }

  // Major masses first, then pack smaller eroded blocks around them at
  // diminishing radii. No one-to-one correspondence of stones to tiles.
  const ledges = [];
  function block(x, z, r, h) {
    lay.rock({ x, z, h: 1.2 * h, r: 0.82 * r, warm: 0.3, cap: h > 0.7 && random() < 0.5 ? 0.9 : 0 });
    return [x, 0.9 * h, z];
  }
  function islands() {
    const placed = [];
    function reserve(x, z, r) {
      placed.push({ x, z, r });
    }
    arch();
    for (let i = -1; i <= 1; i++) reserve(71 + 2.3 * i, 11, 1.38);
    for (const [x, z, r, h, lean] of [
      [7.45, 9.22, 2.19, 3.46, -0.31],
      [10.39, 9.53, 1.62, 2.18, 0.54],
      [5.25, 9.51, 1.33, 1.61, 0],
      [8.7, 11.13, 1.06, 1.44, 0],
      [16.85, 12.1, 1.28, 1.86, -0.42],
      [22.16, 10.15, 1.32, 2.58, 0],
      [34.78, 15.4, 1.38, 2.06, -0.48],
      [36.49, 16.12, 1.15, 1.38, 0],
      [48.96, 18.94, 1.71, 1.93, 0.47],
      [46.71, 19.32, 1.08, 1.21, 0],
      [57.54, 15.42, 1.44, 2.39, -0.33],
      [59.04, 15.77, 0.99, 1.57, 0],
      [66.41, 10.91, 1.51, 2.5, -0.48],
      [75.22, 11.29, 1.35, 2.09, 0.37],
      [1.52, 29.8, 1.28, 1.09, 0],
      [27.1, 33.52, 1.33, 1.34, 0],
      [56.44, 36.49, 1.87, 1.42, 0],
      [72.34, 30.31, 1.99, 1.67, 0],
    ]) {
      if (ridge(x, z) < 0.53 || (mirage && x > 24 && x < 61 && z < 32)) continue;
      use(x, z);
      const a = jitter(0.34),
        p = tor(x, -0.02, z, r, h + 0.12, 0.85 * r, pick(granite), a, true);
      reserve(x, z, r);
      tor(p[0], p[1] - 0.24, p[2], r * 0.73, 0.39, r * 0.63, turf, a);
      for (let j = 0; j < 9; j++) {
        const t = (tau * j) / 9,
          u = p[0] + 0.49 * r * cos(t),
          v = p[2] + 0.46 * r * sin(t);
        const s = range(0.18, 0.43) * r;
        cushion(u, p[1] - 0.011, v, s, s * 0.57, s * 0.83, 0x276444, pick([0x63a93c, 0x8bc535, 0xc0d44c]));
        if (j % 2) rosette(u, p[1] + 0.052, v, s * 0.83, j === 3);
        if (j === 1 || j === 3) vine(u, p[1] + 0.05, v + 0.22 * r, 0.44 * h);
      }
      if (lean) {
        palm(p[0], p[1] + 0.075, p[2], 1.26 * r, lean);
        if (r > 1.65) palm(p[0] - 0.45, p[1], p[2] + 0.28, r * 0.86, -lean * 1.81);
      }
    }

    for (const radius of [1.12, 0.72, 0.42]) {
      for (let i = 0; i < (radius > 0.5 ? 4400 : 8800); i++) {
        const x = range(-0.38, width - 0.62),
          z = range(mirage ? 1 : 6, height - 0.51);
        const r = radius * range(0.79, 1.17);
        if (
          ridge(x, z) < r * 0.81 ||
          x - r < -0.51 ||
          x + r > width - 0.49 ||
          (abs(x - 71) < 1.22 && abs(z - 11) < 2.43) ||
          placed.some((p) => hypot(p.x - x, p.z - z) < (p.r + r) * 0.758)
        )
          continue;
        reserve(x, z, r);
        use(x, z);
        const room = headroom(x, z, r);
        const h = min(room, r * range(0.57, 1.44) + 0.17);
        const lush = z < 21 && random() < 0.42 && room > h + 0.36;
        const p = block(x, z, r, h);
        if (lush) {
          rosette(p[0], p[1] + 0.024, p[2], r * 0.79, random() < 0.5);
        } else if (r > 0.39 && room > h + 0.23 && random() < 0.44) {
          rosette(...p, min(room - h, r * 0.46), false);
        } else if (random() < 0.4) {
          cushion(...p, r * 0.29, r * 0.137, r * 0.24, 0x936a57, pick([0xf9c48f, 0xe6c596, 0xfce2b2]), 5);
        } else if (r > 0.32) ledges.push([...p, r]);
      }
    }

    // Intertidal life occupies the first ledge in from the waterline.
    // Low foreground banks leave even the one-square inlets readable.
    for (let j = 0; j < 5000; j++) {
      const x = range(0.03, width - 1.03),
        z = range(6.3, height - 0.63);
      const d = ridge(x, z);
      if (d < 0.051 || d > 0.439 || strand(x, z) > -0.79) continue;
      use(x, z);
      const r = range(0.103, 0.33);
      const y = 0.01;
      const s = min(headroom(x, z, 0.38) - y, range(0.39, 0.79));
      const warm = noise(x * 0.32, z * 0.29);
      if (s > 0.37 && d > 0.24 && warm > -0.08 && random() < 0.19) {
        if (warm > 0.41) sponge(x, y, z, s);
        else antler(x, y, z, s, pick(reefs), jitter(0.73));
      } else if (d > 0.16 && random() < 0.14) {
        const c = pick(reefs);
        plate(x, y + 0.118, z, r * 1.26, c);
        plate(x + 0.58 * r, y + 0.193, z + 0.18 * r, r * 0.84, c);
      }
    }
  }

  function star(x, y, z, r) {
    const a = random() * tau,
      k = next();
    for (let i = 0; i < 10; i++) {
      const f = a + (i * PI) / 5,
        d = r * (i % 2 ? 0.42 : 1);
      vertex(x + d * cos(f), y + (i % 2 ? 0.018 : -0.027), z + d * sin(f), i % 2 ? 0xe03627 : 0xff902b);
    }
    cap(k, vertex(x, y + r * 0.31, z, 0xffbb42), 10);
    for (let i = 0; i < 5; i++) {
      const f = a + (i * tau) / 5;
      cushion(
        x + 0.34 * r * cos(f),
        y + r * 0.23,
        z + 0.34 * r * sin(f),
        r * 0.066,
        r * 0.054,
        r * 0.066,
        0xffdc5f,
        pearl,
        4,
      );
    }
  }

  function plantLedges() {
    for (const [x, y, z, r] of ledges) {
      const room = headroom(x, z, r * 0.77) - y;
      const t = tile(round(x), round(z));
      use(x, z);
      if (mirage && (t === 0xc6 || t === 0x16)) {
        // Dense tree islands beside the high meadow. Keep their south
        // faces tiered down towards the trail to the berry patch.
        const s = min(room * 0.87, 1.18 * r);
        if (s < 0.16) continue;
        cushion(x, y, z, r * 0.94, s, r * 0.88, 0x185343, 0x82bd40);
        rosette(x, y + s * 0.81, z, r * 0.54, true);
      } else if (y < 0.91 && room > 0.46 && random() < 0.55) {
        const s = min(room * 0.86, r * 1.42, 0.81);
        antler(x, y, z, s, pick(reefs), jitter(0.62));
        plate(x - 0.29 * r, y + 0.078, z + 0.19 * r, s * 0.44, pick(reefs));
      } else if (room > 0.36 && z < 22) {
        const s = min(0.71, room, r) * 0.76;
        cushion(x, y - 0.06, z, s, s * 0.48, s * 0.89, 0x1d6255, 0x95bc40);
        rosette(x, y + s * 0.18, z, s * 0.94, true);
        rosette(x + s * 0.51, y, z + 0.13, s * 0.59);
      } else if (room > 0.08 && r > 0.41 && random() < 0.48) {
        star(x, y + 0.017, z, r * 0.37);
      }
    }
  }

  function coralChain() {
    // Only on the far side of the cartridge's continuous reef. Silhouettes
    // rise in steps, then disappear behind the next granite headland.
    for (const [x, z, r] of [
      [2.5, 6.4, 1.65],
      [11.4, 3.4, 2.31],
      [16.9, 5.9, 1.13],
      [22.1, 4, 2.22],
      [26.5, 6.86, 1.26],
      [30.2, 5.53, 2.16],
      [35, 8.87, 1.46],
      [48, 8.21, 1.42],
      [51.5, 9.37, 1.68],
      [54.69, 7.78, 1.17],
      [58.2, 6.1, 2.5],
      [63.17, 4.38, 1.36],
      [77.23, 5.35, 1.81],
      [9.34, 35.67, 1.32],
      [19.2, 39.23, 1.73],
      [25.22, 38.45, 1.43],
      [34.13, 39.42, 1.13],
      [46.9, 39.86, 1.18],
      [63.1, 37.79, 1.73],
      [69.17, 35.9, 1.92],
      [75.52, 37.26, 1.56],
    ]) {
      if (mirage && x > 23 && x < 62 && z < 20) continue;
      use(x, z);
      const hue = pick(reefs);
      for (let j = 0; j < 3; j++) {
        const u = x + (j - 1) * r * 0.71,
          v = z + jitter(0.39);
        const s = r * (j === 1 ? 1 : range(0.41, 0.65));
        lay.rock({ x: u, z: v, h: 0.62 * s, r: 0.8 * s, warm: 0.2 });
        for (let k = 0; k < 3; k++) {
          const a = range(0.26, 2.91);
          plate(u + 0.73 * s * cos(a), 0.27 * s, v + 0.52 * s * sin(a), s * range(0.23, 0.53), hue);
        }
        antler(u, 0.24 * s, v, range(0.84, 1.56) * s, hue, jitter(0.64));
        if (j === 1) sponge(u + 0.49 * s, 0.32 * s, v + 0.25 * s, s * 0.72);
      }
    }
  }

  // Suspended crag, with an undercut lip, hanging splinters and a cushion
  // of wind-pruned foliage. The tip of every shard clears the water.
  function hanging(x, y, z, rx, h, rz) {
    const n = 13,
      phase = range(0, tau);
    const k = next();
    for (const [t, r, c] of [
      [0, 0.13, 0x555175],
      [0.35, 0.46, 0x3d4566],
      [0.54, 0.78, 0x686182],
      [0.62, 0.81, 0x997e89],
      [0.69, 0.77, 0x634f64],
      [0.83, 0.99, 0xb8806f],
      [0.94, 1, 0xffc782],
      [1, 0.91, 0xe2c178],
    ]) {
      const ring = next();
      for (let i = 0; i < n; i++) {
        const a = (tau * i) / n,
          w = r * (1 + 0.099 * cos(3 * a + phase) + 0.073 * sin(5 * a - phase));
        vertex(
          x + rx * (w * cos(a) - 0.31 * (1 - t)),
          y + h * (t + 0.067 * sin(3 * a + phase) * sin(t * PI)),
          z + rz * (w * sin(a) + 0.12 * (1 - t)),
          c,
          0.81 + 0.21 * sin(a * 5 + phase),
        );
      }
      if (ring !== k) band(ring - n, ring, n);
    }
    cap(k, vertex(x - rx * 0.31, y - 0.046 * h, z + 0.13 * rz, 0x716684), n, true);
    cap(next() - n, vertex(x, y + h + 0.034, z, 0xc5cf59), n);
    tor(x, y + h - 0.15, z, rx * 0.946, 0.374, rz * 0.97, turf);
  }
  function cataract(x, z, y, r) {
    // Carry the brook across the shelf before it accelerates over the lip.
    // The outer strands drift apart, revealing a denser blue curtain within.
    const endZ = z + 0.69;
    for (let j = 0; j <= 16; j++) {
      const f = j / 16,
        t = max(0, (f - 0.25) / 0.75),
        q = t * t;
      const h = y - 0.033 * f - (y - 0.033) * q;
      const v = z - 1.47 * max(0, 1 - 4 * f) + 0.66 * t;
      const k = next();
      const tint = mix(0x1f9fd4, 0x62e8ef, smooth(t, 0.33, 0.93));
      for (let i = -2; i <= 2; i++) {
        vertex(
          x - 0.18 * q + i * r * (0.53 - 0.11 * sin(PI * t)),
          h - 0.009 * i * i,
          v - 0.045 * cos(i * 4 + t * 2.6),
          tint,
          1 + 0.13 * i,
        );
      }
      if (j) for (let i = k; i < k + 4; i++) quad(i - 5, i, i + 1, i - 4);
    }
    for (let i = -3; i <= 3; i++) {
      const w = r * range(0.087, 0.221),
        shift = i * r * 0.266,
        drift = jitter(0.16);
      const color = pick([0x2bcde3, 0x63f0f3, 0x80dffd, 0xbfffff]);
      for (let j = 0; j <= 16; j++) {
        const f = j / 16,
          t = max(0, (f - 0.25) / 0.75),
          q = t * t;
        const l = w * (1 - 0.51 * sin(PI * t) + 0.24 * sin(5.3 * i + 8 * t));
        const u = x + shift * (1 - 0.13 * sin(PI * t) + 0.18 * q) + drift * q - 0.17 * q;
        const v = z - 1.19 * max(0, 1 - 4 * f) + 0.72 * t + 0.057 * sin(i * 4.7 + t * 3);
        const h = y * (1 - q) + 0.016 + 0.033 * sin(f * PI * 3);
        const c = mix(color, foam, 0.35 + 0.34 * cos(14 * t + i * 2.7) + 0.27 * t);
        c.lerp(paint(0x35addd), 0.57 * sin(t * PI));
        const k = vertex(u - l, h, v, c, 0.8);
        vertex(u, h + 0.006, v + 0.043, c, 1.19);
        vertex(u + l, h, v, c);
        if (j) {
          quad(k - 3, k, k + 1, k - 2);
          quad(k - 2, k + 1, k + 2, k - 1);
        }
      }
    }
    for (let j = 0; j < 25; j++) {
      const v = z + range(-0.57, 0.16),
        u = x + jitter(r);
      const s = range(0.047, 0.122);
      cushion(u, y + jitter(0.045), v, s, s * 0.87, s, 0x8ce9f2, foam, 5);
      const t = random();
      fleck(u + jitter(0.28), 0.056 + t * 3.54, endZ - 0.42 * t + jitter(0.19), s * 0.34, 0.028, 0, foam);
    }
    for (let i = 0; i < 8; i++) {
      const s = i * 0.137 + r * 0.89;
      arc(
        x - 0.11,
        0.03 + i * 0.002,
        endZ,
        s,
        s * 0.64,
        i * 2.4,
        range(2, 4.89),
        range(0.033, 0.079),
        i % 3 ? mint : foam,
      );
    }
    for (let i = 0; i < 64; i++) {
      const t = random(),
        a = range(0, tau);
      const u = x - 0.12 + cos(a) * t,
        v = endZ + 0.49 * sin(a) * t;
      const s = range(0.062, 0.231) * (1 - 0.66 * t);
      cushion(u, 0.06 + range(0.013, 0.49) * sin(PI * t), v, s, s * 1.39, s, 0x6fe2ef, foam, 5);
    }
  }
  function mountain() {
    const x = 41.68,
      z = skyZ;
    use(x, z);
    hanging(x, 1.31, z, 4.39, 2.19, 2.25);
    for (const [u, v, r, h] of [
      [-4.91, -0.44, 0.61, 0.96],
      [-3.8, 0.89, 0.52, 1.06],
      [-0.12, 1, 0.95, 1.86],
      [2.16, 0.1, 1.24, 1.44],
      [4.61, -1.11, 0.73, 1.37],
      [5.6, -0.37, 0.29, 0.61],
    ]) {
      hanging(x + u, 2.83 - h, z + v, r, h, r * 0.69);
    }
    // Asymmetric granite teeth and small sunlit shelves silhouetted
    // against the open sea. Leave a notch between the two high summits.
    for (const [u, v, r, h] of [
      [-2.63, -0.46, 1.29, 1.19],
      [-1.24, -0.74, 1.41, 3.32],
      [0.03, -0.93, 0.93, 1.99],
      [1.39, -0.46, 1.06, 2.44],
      [2.42, -0.31, 0.76, 1.34],
      [-1.69, 0.39, 1.09, 1.58],
      [0.73, 0.52, 0.81, 0.99],
    ]) {
      const p = tor(x + u, 3.41, z + v, r, h, r * 0.85, pick([granite[2], lilac]), jitter(0.38), true);
      tor(p[0], p[1] - 0.16, p[2], r * 0.71, 0.33, r * 0.61, turf);
      for (let j = 0; j < 3; j++) {
        const w = range(0.26, 0.51) * r;
        cushion(
          p[0] + jitter(0.39 * r),
          p[1] + 0.044,
          p[2] + jitter(0.24 * r),
          w,
          0.59 * w,
          w * 0.84,
          0x2f6944,
          pick([0xb5d647, 0x86ba39, 0xe9d745]),
        );
      }
    }
    // Broken buttresses, vines and bright pockets of ginger on the
    // windward side, silhouetted against the cooler rock in the notch.
    for (const [u, v, r, h] of [
      [-2.51, 0.36, 0.52, 1.94],
      [-1.39, 0.69, 0.41, 2.29],
      [-0.66, 0.51, 0.49, 1.64],
      [-0.23, 0.24, 0.44, 1.07],
      [1.81, 0.41, 0.5, 1.66],
      [2.17, 0.52, 0.47, 1.02],
    ]) {
      const p = tor(x + u, 3.53, z + v, r, h, 0.91 * r, granite[2], -0.38);
      rosette(...p, r * 0.85, true);
      vine(p[0], p[1], p[2] + r * 0.61, h * 0.67);
    }
    for (let i = 0; i < 34; i++) {
      const a = (tau * i) / 34,
        u = x + 3.86 * cos(a),
        v = z + 2.04 * sin(a);
      if (sin(a) > 0 && (abs(u - x - 1.67) < 0.81 || abs(u - x + 1.82) < 0.61)) continue;
      const s = range(0.27, 0.68);
      cushion(u, 3.52, v, s, s * 0.76, s * 0.75, 0x25644c, pick([0x52a54c, 0xc1d943, 0x93c737]));
      rosette(u, 3.63, v, s * 0.84, i % 4 === 1);
      if (i < 17 && i % 3) vine(u, 3.53, v + 0.27, range(0.65, 1.67));
    }
    palm(x - 3.18, 3.56, z + 0.03, 1.74, -0.53);
    palm(x + 2.91, 3.44, z + 0.66, 1.39, 0.46);
    cataract(x + 1.67, z + 2.29, 3.83, 0.55);
    cataract(x - 1.82, z + 2.37, 3.83, 0.31);
    for (const [u, h, v, r] of [
      [-4.26, 3.22, -0.89, 1.2],
      [3.7, 4.55, -1.19, 1.32],
      [0.49, 5.18, 0.84, 0.56],
    ]) {
      for (let i = -4; i <= 4; i++) {
        const s = r * (1.08 - 0.19 * abs(i)) * range(0.61, 1.13);
        cushion(
          x + u + i * 0.46 * r,
          h + jitter(0.073),
          z + v + jitter(0.13),
          s,
          0.42 * s,
          0.51 * s,
          0x90c5dc,
          0xfff9e8,
          8,
        );
      }
    }
  }

  // The cartridge substitutes a second layout on a Mirage Island day.
  // Only build its shell banks, grass, stair and garden when those cells
  // exist. The ordinary crossing remains open across the entire sandbar.
  function secretShore() {
    // C6 and 16 are the crowns and front row of two otherwise impassable
    // groves. Leave the single-tile track on the east side of the forest.
    for (const [x, z, h, lean] of [
      [35.08, 8.41, 1.57, 0.19],
      [33.8, 9.18, 1.21, 0.27],
      [43.67, 13.82, 2.04, -0.26],
      [45.38, 14.51, 1.86, 0.28],
      [47.07, 14.43, 1.28, -0.37],
    ]) {
      use(x, z);
      const r = h * 0.52;
      tor(x, 0.146, z, r, h * 0.51, r * 0.9, turf);
      palm(x, h * 0.51, z, h * 0.74, lean);
      for (let i = 0; i < 13; i++) {
        const a = (i * tau) / 13,
          s = range(0.29, 0.56) * min(1, r);
        const u = x + cos(a) * r * 0.71,
          v = z + sin(a) * r * 0.68;
        const y = h * 0.49 + jitter(0.17);
        cushion(u, y, v, s, 0.78 * s, 0.89 * s, 0x24644d, pick([0x9aca3c, 0xbadf46, 0x62b040]));
        if (i % 2) rosette(u, y + 0.24, v, 0.49, i % 3 === 0);
      }
    }
    for (let z = 0; z < height; z++)
      for (let x = 0; x < width; x++) {
        if (!land(x, z)) continue;
        use(x, z);
        const t = tile(x, z);
        if (t === 0x204) {
          if (tile(x - 1, z) === t) continue;
          for (let j = 0; j < 4; j++) {
            const v = z - 0.36 + 0.25 * j;
            const n = next();
            for (const [r, h, c] of [
              [1.024, 0.029, 0x975946],
              [0.97, 0.063, 0xffca77],
              [0.91, 0.073, 0xffeab6],
            ]) {
              const k = next();
              for (const [u, w] of [
                [-1, -0.69],
                [-0.89, -1],
                [0.86, -1],
                [1, -0.7],
                [1, 0.63],
                [0.93, 1],
                [-0.83, 1],
                [-1, 0.76],
              ]) {
                vertex(x + 0.5 + r * u, h, v + 0.144 * w * r, c, range(0.86, 1.04));
              }
              if (k !== n) band(k - 8, k, 8);
            }
            cap(n + 16, vertex(x + 0.5, 0.076, v, 0xf1af6e), 8);
            fleck(x + 0.48, 0.078, v + 0.071, 0.89, 0.034, 0.01, pearl);
            for (const side of [-1, 1])
              cushion(x + 0.5 + side * 1.023, 0.065, v, 0.153, 0.172, 0.157, 0x935c56, 0xffd68b, 5);
          }
          continue;
        }
        if (t === 0x10c) {
          // Leave the plot bare for the live berry prop, including after harvest.
          for (let i = 0; i < 21; i++) {
            const a = (tau * i) / 21;
            cushion(x + 0.484 * cos(a), 0.032, z + 0.47 * sin(a), 0.085, 0.057, 0.078, 0xb07b4b, pearl, 6);
          }
          const k = next();
          for (let i = 0; i < 21; i++) {
            const a = (tau * i) / 21;
            vertex(x + 0.48 * cos(a), 0.028, z + 0.47 * sin(a), 0x91532c);
          }
          cap(k, vertex(x, 0.04, z, 0x5e3c2e), 21);
          continue;
        }
        const tall = t === 13;
        for (let j = 0; j < (tall ? 23 : 11); j++) {
          const u = x + jitter(0.5),
            v = z + jitter(0.5);
          if (sand(t)) {
            const r = range(0.023, 0.12);
            fleck(u, 0.027, v, r, 0.51 * r, jitter(0.58), pick([0xffe4a1, 0xfff8cd, 0xd9ac7e]));
            if (j === 1 && random() < 0.42) cushion(u, 0.025, v, 0.083, 0.057, 0.069, 0xb2735e, 0xffe9c8);
            if (j === 2 && random() < 0.078) star(u, 0.044, v, range(0.13, 0.211));
          } else if (tall || random() < 0.47) {
            const s = tall ? range(0.28, 0.45) : range(0.067, 0.146);
            for (let i = 0; i < 4; i++) {
              const a = i * 2.4 + jitter(0.72),
                dx = 0.44 * s * cos(a),
                dz = 0.44 * s * sin(a);
              const k = vertex(u - 0.043, 0.018, v, 0x366335);
              vertex(u + 0.043, 0.018, v, 0x366335);
              vertex(u + 0.43 * dx - 0.03, 0.02 + s * 0.64, v + 0.34 * dz, 0x78bf39);
              vertex(u + 0.43 * dx + 0.03, 0.02 + s * 0.64, v + 0.34 * dz, 0x78bf39);
              vertex(u + dx, 0.02 + s, v + dz, pick([0xa6d547, 0xd5e34d, 0xffdf68]));
              quad(k, k + 1, k + 3, k + 2);
              tri(k + 2, k + 3, k + 4);
            }
          } else if (j === 0 && hypot(u - 52, v - 9) > 1.19 && garden(u, v) < 0.87) {
            rosette(u, 0.016, v, 0.17, true);
            if (random() < 0.47)
              for (let a = 0; a < 4; a++)
                rosette(u + jitter(0.36), 0.021, v + jitter(0.24), 0.122, a % 2 === 1);
          }
        }
      }
  }

  islands();
  coralChain();
  mountain();
  plantLedges();
  if (mirage) {
    secretShore();
  }

  const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  for (const { p, c, i } of batches.values()) {
    if (!i.length) continue;
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
    g.setIndex(i);
    g.computeVertexNormals();
    const mesh = new T.Mesh(g, material);
    mesh.name = "Route 130 · Mirage reef";
    mesh.castShadow = mesh.receiveShadow = true;
    root.add(mesh);
  }
}
