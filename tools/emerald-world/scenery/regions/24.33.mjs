// Seafloor Cavern, Room 6. The four still pockets are the steering points.
export const name = "Seafloor Cavern · Room 6";
export const indoor = true;
export const actors = {};

export default function seafloor({ T, root, map, random }) {
  const { sin, cos, PI, abs, hypot, min, max, exp, floor, round, sqrt } = Math;
  const tau = PI * 2,
    smooth = T.MathUtils.smoothstep;
  const sat = (v) => min(1, max(0, v));
  const range = (a, b) => a + (b - a) * random();
  const pick = (a) => a[floor(random() * a.length)];
  const angle = () => tau * random();
  const bell = (x) => exp(-x * x);
  const pigments = new Map();
  function paint(c) {
    if (c.isColor) return c;
    if (!pigments.has(c)) pigments.set(c, new T.Color(c));
    return pigments.get(c);
  }
  const mix = (a, b, t) => paint(a).clone().lerp(paint(b), sat(t));
  const pearl = 0xd2ffff,
    froth = 0x8bffed,
    mint = 0x42e1cb;
  const ink = 0x100f26,
    violet = 0x312544,
    shale = 0x58516c;
  const ochre = 0xcd7652,
    honey = 0xffbf64,
    butter = 0xffeba2;

  // Index locally so the packer's five-tile culling still works. Water and
  // its highlights share kind 0 and the blue-green Surf displacement pass.
  const batches = new Map();
  let batch;
  function start(x, z, kind = 0) {
    const key = [floor((x + 0.5) / 5), floor((z + 0.5) / 5), kind].join();
    if (!batches.has(key)) batches.set(key, { pos: [], rgb: [], idx: [], kind });
    batch = batches.get(key);
  }
  const count = () => batch.pos.length / 3;
  function point(x, y, z, c, light = 1) {
    c = paint(c);
    batch.rgb.push(c.r * light, c.g * light, c.b * light);
    return batch.pos.push(x, y, z) / 3 - 1;
  }
  function quad(a, b, c, d) {
    batch.idx.push(a, b, c, a, c, d);
  }
  function belt(a, b, n) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      quad(a + i, b + i, b + j, a + j);
    }
  }
  function lid(a, n, tip) {
    for (let i = 0; i < n; i++) batch.idx.push(a + i, tip, a + ((i + 1) % n));
  }
  // Short painted strokes, tapering to both ends.
  function stroke(n, radius, color, sample, strength = 1) {
    const nodes = Array.from({ length: n + 1 }, (_, i) => sample(i / n));
    for (let i = 0; i <= n; i++) {
      const [x, y, z, size = 1] = nodes[i];
      const a = nodes[max(0, i - 1)],
        b = nodes[min(n, i + 1)];
      const u = b[0] - a[0],
        v = b[2] - a[2];
      const taper = sin(PI * (i / n)) ** 0.67;
      const w = max(0.003, radius * size * taper) / max(0.001, hypot(u, v));
      const k = point(x - v * w, y, z + u * w, color, strength);
      point(x + v * w, y, z - u * w, color, strength);
      if (i) quad(k - 2, k, k + 1, k - 1);
    }
  }
  function drop(x, y, z, r, c, stretch = 1, h = 0.52, gain = 1) {
    const a = count();
    for (let i = 0; i < 5; i++) {
      const t = (i * tau) / 5;
      point(x + r * cos(t), y, z + r * stretch * sin(t), c, gain * 0.81);
    }
    lid(a, 5, point(x + 0.14 * r, y + h * r, z, c, gain * 1.3));
  }
  function glint(x, y, z, r, color, gain = 1.8) {
    const a = count();
    for (let i = 0; i < 8; i++) {
      const t = (i * PI) / 4,
        d = r * (i % 2 ? 0.19 : i % 4 ? 1.33 : 1);
      point(x + d * cos(t), y - d * sin(t) * 0.29, z + d * sin(t) * 0.72, color, gain);
    }
    lid(a, 8, point(x, y + 0.01, z, color, gain * 1.3));
  }

  // Positive distances face the pool. The two beaches wrap around their
  // actual dry tiles, including the two walkable 27e tiles beside Room 2.
  function box(x, z, w, d, r) {
    const a = abs(x) - w + r,
      b = abs(z) - d + r;
    return hypot(max(a, 0), max(b, 0)) + min(0, max(a, b)) - r;
  }
  const shoal = (x, z) => 0.054 * sin(4 * x + 3 * z) + 0.037 * cos(8 * z - 5 * x);
  const beach = (x, z) =>
    min(box(x - 3, z - 3, 2.48, 2.49, 0.46), box(x - 11, z - 21, 1.49, 1.5, 0.34)) + shoal(x, z);
  const island = (x, z) => max(box(x - 14, z - 6.5, 3.51, 2, 1.38), -box(x - 14, z - 8.73, 0.53, 1.25, 0.22));
  function wall(x, z) {
    return min(
      -box(x - 11.5, z - 11, 10, 9.5, 0.48),
      box(x - 9, z - 21, 1.49, 1.5, 0.37),
      box(x - 14, z - 21, 1.51, 1.5, 0.38),
      box(x - 20, z - 21, 3.48, 1.53, 0.34),
      box(x - 21, z - 20, 2.51, 1.49, 0.58),
      island(x, z),
    );
  }
  const tide = (x, z) =>
    -0.064 + 0.008 * sin(5 * x + 3 * z) + 0.006 * cos(8 * z - 2 * x) + 0.003 * sin(12 * x - 9 * z);

  // Read flow from the secondary tileset. A current owns the outgoing
  // tangent. At a confluence the straight run keeps its spine and the
  // tributary curves into it. Never join adjacent parallel lanes.
  const directions = {
    0x283: [0, -1],
    0x284: [1, 0],
    0x28b: [-1, 0],
    0x28c: [0, 1],
  };
  const flow = (x, z) => directions[map.tile(x, z)];
  const currents = [],
    samples = new Map();
  for (let z = 1; z < map.height - 1; z++)
    for (let x = 1; x < map.width - 1; x++) {
      const out = flow(x, z);
      if (!out) continue;
      const [u, v] = out;
      const feeds = Object.values(directions).filter((d) => flow(x - d[0], z - d[1]) === d);
      const from = feeds.includes(out) ? out : (feeds[0] ?? out);
      const next = flow(x + u, z + v);
      const joins = next && next !== out && flow(x + u - next[0], z + v - next[1]) === next;
      const bend = from !== out;
      function center(t) {
        // Rounded quarter turns keep the outgoing whitecap pointed along the
        // real movement vector, even on two back-to-back single-tile bends.
        let a = t * u,
          b = t * v;
        if (bend && t < 0.39) {
          const incoming = t < -0.39 ? t : -((0.39 - t) ** 2) / 1.56;
          const outgoing = t - incoming;
          a = from[0] * incoming + u * outgoing;
          b = from[1] * incoming + v * outgoing;
        }
        if (joins && t > 0.32) {
          const f = (t - 0.32) ** 2 * 0.7;
          a += next[0] * f;
          b += next[1] * f;
        }
        const X = x + a,
          Z = z + b;
        return [
          X + 0.095 * sin(1.77 * Z + 0.28 * X) + 0.033 * cos(3.3 * Z + X),
          Z + 0.098 * cos(1.46 * X - 0.42 * Z) + 0.032 * sin(3.8 * X - Z),
        ];
      }
      function bank(t, offset) {
        const [X, Z] = center(t);
        const a = center(t - 0.01),
          b = center(t + 0.01);
        // Inside a turn the streamlines bunch up before the banks can fold.
        if (bend && offset * (from[0] * v - from[1] * u) > 0)
          offset *= 0.43 + 0.57 * smooth(abs(t), 0.06, 0.49);
        const dx = b[0] - a[0],
          dz = b[1] - a[1],
          f = offset / hypot(dx, dz);
        return [X - dz * f, Z + dx * f];
      }
      const lo = feeds.length ? -0.5 : -0.31,
        hi = joins ? 0.85 : next ? 0.5 : 0.32;
      currents.push({ x, z, u, v, bank, center, lo, hi, bend, joins });
      const knots = [];
      for (let i = 0; i <= 6; i++) knots.push(center(lo + ((hi - lo) * i) / 6));
      samples.set(x + map.width * z, knots);
    }
  function stream(x, z) {
    let d = 2;
    const k = round(x) + map.width * round(z);
    for (let j = -1; j <= 1; j++)
      for (let i = -1; i <= 1; i++) {
        const knots = samples.get(k + j * map.width + i);
        if (knots) for (const [a, b] of knots) d = min(d, (x - a) ** 2 + (z - b) ** 2);
      }
    return sqrt(d);
  }
  // Reflected roof, submerged shelves and shafts of turquoise light. The
  // dark shear either side of each channel separates even close neighbours.
  function ocean(x, z) {
    const d = stream(x, z),
      edge = wall(x, z),
      sand = beach(x, z);
    const wave = sin(2.2 * x - 2.6 * z + sin(z * 3)) * cos(4.5 * z - x);
    const chop = cos(12 * z + 5 * x) * sin(8 * x - 6 * z);
    const light = 0.42 + 0.22 * sin(0.76 * x + z) + 0.19 * cos(x * 1.4 - z * 0.6) + 0.11 * wave;
    const band = d + 0.03 * wave + 0.024 * chop;
    const c = mix(0x132556, 0x157ea9, light);
    c.lerp(paint(0x28acb6), 0.68 * bell((edge - 0.51 + wave * 0.1) * 1.8));
    c.lerp(paint(0x47d5bd), 0.87 * bell(sand * 1.26));
    c.lerp(paint(0x101439), 0.78 * (1 - smooth(edge, -0.12, 0.52)));
    c.lerp(paint(0x101840), 0.73 * bell((band - 0.51) * 7));
    c.lerp(
      paint(0x111c4b),
      0.54 * smooth(d, 0.62, 1.34) * smooth(edge, 0.53, 1.62) * smooth(sand, 0.4, 1.61),
    );
    c.lerp(mix(0x1186b1, 0x1bd6c7, 0.45 + light * 0.4 + wave * 0.17), 0.94 * (1 - smooth(band, 0.16, 0.47)));
    c.lerp(paint(0x0a467d), 0.74 * bell(d * 6));
    const shade = smooth(x, 17.8, 20.4) * (1 - smooth(band, 0.1, 0.56));
    return c.multiplyScalar(0.92 + 0.1 * chop + 0.09 * wave + 0.13 * sin(z * 0.65 - x * 0.81) + 0.36 * shade);
  }
  // Shared, slightly staggered samples across the whole lagoon. Clip the
  // hidden interior of the outcrop and carry the water under the stone foot.
  const density = 7;
  for (let sz = 0; sz < map.height; sz += 5)
    for (let sx = 0; sx < map.width; sx += 5) {
      start(sx, sz);
      const firstX = max(0, sx - 1),
        lastX = min(sx + 4, 22);
      const firstZ = max(0, sz - 1),
        lastZ = min(sz + 4, 21);
      const stride = (lastX - firstX) * density + 1;
      const indices = [];
      function knot(i, j) {
        const k = j * stride + i;
        if (indices[k] === undefined) {
          const a = firstX + i / density,
            b = firstZ + j / density;
          const x = a + 0.027 * sin(14 * a + 33 * b),
            z = b + 0.029 * cos(29 * a - 13 * b);
          indices[k] = point(x, tide(x, z), z, ocean(x, z));
        }
        return indices[k];
      }
      for (let j = 0; j < (lastZ - firstZ) * density; j++)
        for (let i = 0; i < stride - 1; i++) {
          const x = firstX + (i + 0.5) / density,
            z = firstZ + (j + 0.5) / density;
          if (wall(x, z) < -0.44 || beach(x, z) < -0.37) continue;
          quad(knot(i, j), knot(i, j + 1), knot(i + 1, j + 1), knot(i + 1, j));
        }
    }

  // A breaking wave has a long green back, a narrow white roll, a hooked
  // lip and a blue hollow beneath it. Its prow points downstream. Keeping
  // the far ends feathered leaves room for the Surf mount's own bow wave.
  function breaker(x, z, u, v, w, size) {
    const phase = angle(),
      tilt = range(-0.06, 0.06);
    const crest = (t) => {
      const s = (t + 0.04 * sin(phase)) ** 2;
      const back = 0.84 * sqrt(s + 0.006) + 0.16 * s + 0.18 * s * s;
      const a = w * (0.42 - back + t * tilt + 0.037 * sin(8 * t + phase));
      return [x + a * u - w * t * v, z + a * v + w * t * u];
    };
    const profile = [
      [-0.61, 0.009, 0x136392],
      [-0.32, 0.034, mint],
      [-0.155, 0.071, froth],
      [0.054, 0.092, pearl],
      [0.113, 0.049, 0xa6fff3],
      [0.21, 0.008, 0x06376a],
    ];
    const n = profile.length;
    for (let i = -6; i <= 6; i++) {
      const t = i / 6;
      const [a, b] = crest(t);
      const k = count(),
        f = 1 - 0.93 * t ** 2;
      const ripple = 0.94 + 0.11 * sin(t * 14 + phase);
      for (const [d, h, color] of profile) {
        const q = d * w * f * ripple;
        const X = a + u * q,
          Z = b + v * q;
        point(X, tide(X, Z) + 0.008 + size * h * f * ripple, Z, color, (0.56 + 0.78 * f) * ripple);
      }
      if (i > -6) for (let j = k; j < k + n - 1; j++) quad(j - n, j, j + 1, j + 1 - n);
    }
    for (const s of [-1, 1]) {
      const [a, b] = crest(s * 0.85);
      for (let j = 0; j < 5; j++) {
        const d = range(-0.22, 0.11),
          q = range(-0.086, 0.064);
        const X = a + u * d - v * q,
          Z = b + v * d + u * q;
        drop(
          X,
          tide(X, Z) + range(0.015, 0.065),
          Z,
          range(0.011, 0.045),
          j % 2 ? pearl : froth,
          range(0.68, 1.24),
          0.81,
        );
      }
    }
  }
  for (const { x, z, u, v, bank, center, lo, hi, bend, joins } of currents) {
    start(x, z);
    const [a, b] = center(bend ? 0.21 : range(-0.076, 0.138));
    const w = range(0.258, 0.351);
    breaker(a, b, u, v, w, range(0.82, 1.21));
    for (const side of [-1, 1]) {
      // Broken threads run all the way around the outer radius of a bend.
      for (let j = 0; j < 3; j++) {
        const offset = side * (j * 0.105 + range(0.16, 0.235));
        const phase = angle(),
          from = lo + range(0, 0.26),
          to = hi - range(0.01, 0.26);
        stroke(
          bend || joins ? 9 : 6,
          range(0.012, 0.037),
          [0x36bdbb, 0x238cac, 0x63d6d4][j],
          (t) => {
            const [X, Z] = bank(from + (to - from) * t, offset + 0.029 * sin(6 * t + phase));
            return [X, tide(X, Z) + 0.012 + j * 0.005, Z, 0.92 + 0.32 * cos(7 * t + phase)];
          },
          range(0.68, 1.13),
        );
      }
      if (bend || joins || random() < 0.32) {
        const q = side * range(0.29, 0.39);
        const [X, Z] = bank(range(-0.36, -0.14), q);
        for (let j = 0; j < 6; j++) {
          const A = X + range(-0.127, 0.128),
            B = Z + range(-0.12, 0.12);
          drop(
            A,
            tide(A, B) + range(0.023, 0.088),
            B,
            range(0.014, 0.048),
            pick([froth, 0x46dace, pearl]),
            0.84,
            range(0.4, 1.4),
          );
        }
      }
    }
  }

  function arc(x, z, w, d, phase, sweep, radius, c, lift = 0.014, curl = 0) {
    stroke(max(5, round(abs(sweep) * 3)), radius, c, (t) => {
      const a = phase + sweep * t,
        scale = 1 - t * curl;
      const u = x + w * scale * cos(a),
        v = z + d * scale * sin(a);
      return [u, tide(u, v) + lift, v, 1 + 0.21 * sin(4 * a)];
    });
  }
  // Back-eddies peel away on the lee side. Keep all still stops clear.
  for (const [x, z, size, spin] of [
    [7.16, 4.06, 0.55, 1],
    [9.13, 7.52, 0.48, -1],
    [18.82, 4.36, 0.66, -1],
    [3.18, 9.36, 0.48, 1],
    [5.21, 11.85, 0.42, -1],
    [7.08, 17.96, 0.53, 1],
    [9.35, 13.77, 0.59, 1],
    [12.99, 15.31, 0.39, -1],
    [12.89, 11.1, 0.49, 1],
    [17.7, 13.08, 0.68, -1],
    [17.88, 18.16, 0.58, 1],
    [15.24, 9.64, 0.43, 1],
    [20.03, 16.54, 0.59, -1],
    [4.74, 18.33, 0.42, 1],
  ]) {
    start(x, z);
    const a = angle();
    arc(x, z, size, size * 0.79, a, spin * 6.4, 0.051, 0x198fb0, 0.011, 0.68);
    arc(x, z, size, size * 0.79, a + spin * 0.42, spin * 5.1, 0.022, 0x63e1d3, 0.023, 0.69);
    arc(x, z, size * 0.75, size * 0.6, a - spin, spin * 3, 0.014, 0x43bad0, 0.019, 0.69);
    for (let j = 0; j < 7; j++) {
      const t = a + spin * range(-0.78, 1.4),
        r = range(0.76, 1.15) * size;
      const u = x + cos(t) * r,
        v = z + sin(t) * r * 0.79;
      drop(u, tide(u, v) + 0.019, v, range(0.014, 0.042), j % 3 ? mint : pearl);
    }
  }
  // Bands of broken reflections across the quiet water.
  for (let i = 0; i < 1200; i++) {
    const x = range(1.5, 21.5),
      z = range(1.5, 20.5);
    if (stream(x, z) < 0.58 || wall(x, z) < 0.07 || beach(x, z) < 0.08) continue;
    const bright = sin(1.64 * x + z) + cos(3.6 * x - 2.23 * z) > 1.04;
    const w = range(0.112, 0.34);
    start(x, z);
    const c = bright ? 0x58cfce : pick([0x257da8, 0x298eb6, 0x23467a]);
    arc(x, z, w, w * range(0.17, 0.61), range(0.12, 0.93), range(1.2, 2.74), range(0.009, 0.032), c);
    if (bright) {
      drop(x + w, tide(x + w, z) + 0.016, z, 0.04, mint, 0.48);
      if (random() < 0.21) glint(x, tide(x, z) + 0.036, z, range(0.045, 0.098), pearl);
    }
  }

  const north = map.warps.find((p) => p.to === "24.30");
  const south = map.warps.find((p) => p.to === "24.29");
  const returnCave = map.warps.find((p) => p.to === "24.27");
  // A shallow shelf rolls below the water at both landings. A darker wet
  // line, warmed crushed shells and the deep green of the wrack define it.
  function sandHeight(x, z) {
    const d = beach(x, z);
    return -0.004 + 0.005 * sin(4 * x - z) * cos(3 * z + x) - 0.18 * smooth(d, -0.14, 0.17);
  }
  function landing(x, z, w, h) {
    start(x, z, 1);
    const step = 9,
      n = w * step;
    for (let j = 0; j <= h * step; j++)
      for (let i = 0; i <= n; i++) {
        const a = x + (i + range(-0.21, 0.21)) / step - w * 0.5;
        const b = z + (j + range(-0.21, 0.21)) / step - h * 0.5;
        const d = beach(a, b);
        const light = 0.44 + 0.21 * sin(3 * a + 2 * b) + 0.13 * cos(7 * b - 3 * a) + range(-0.18, 0.18);
        const c = mix(0xc57855, 0xffd081, light);
        const shade =
          z < 10
            ? min(a - 1.48, b - 1.35 + bell((a - north.x) * 2))
            : min(1.64 - abs(a - south.x), 21.79 - b);
        c.lerp(paint(0x734860), 0.78 * (1 - smooth(shade, -0.23, 0.69)));
        c.lerp(paint(0x8b6955), 0.83 * smooth(d, -0.26, -0.06));
        c.lerp(paint(0x3aa99f), smooth(d, -0.08, 0.11));
        if (z < 10) c.lerp(paint(ink), 1 - smooth(b, 0.62, 1.58));
        const dip = z > 10 ? smooth(b, 21.37, 21.74) : 0;
        const k = point(a, sandHeight(a, b) - 0.17 * dip, b, c.lerp(paint(ink), dip));
        if (i && j) quad(k - n - 2, k - 1, k, k - n - 1);
      }
    start(x, z);
    for (let i = 0; i < 9 * w * h; i++) {
      const a = x + range(-0.5, 0.5) * w,
        b = z + range(-0.5, 0.5) * h;
      if (beach(a, b) > -0.17 || map.solid(round(a), round(b))) continue;
      const r = range(0.023, 0.117) * (random() < 0.74 ? 0.52 : 1);
      const h0 = sandHeight(a, b);
      drop(a, h0 + 0.003, b, r * 1.09, 0xaa6249, 0.68, 0.07);
      drop(
        a + 0.09 * r,
        h0 + 0.009,
        b - 0.14 * r,
        r,
        pick([0xe38d59, 0xf7c27e, 0xffda8e, butter]),
        0.54,
        0.13,
      );
    }
  }
  landing(3, 3, 6, 6);
  landing(11, 21, 4, 4);
  function wash(x, z, u, v, len) {
    start(x, z);
    for (let i = 0; i < 2; i++) {
      stroke(round(12 * len), i ? 0.023 : 0.062, i ? pearl : 0x81edce, (t) => {
        const a = x + u * len * t,
          b = z + v * len * t;
        const d = 0.056 + 0.073 * i + 0.018 * sin(t * 45) - beach(a, b);
        return [a + v * d, -0.029 + i * 0.011, b - u * d, 0.82 + 0.36 * sin(t * 29)];
      });
    }
    for (let i = 0; i < 14 * len; i++) {
      const t = random() * len,
        w = range(0.03, 0.29);
      drop(
        x + u * t + v * w,
        range(-0.046, -0.018),
        z + v * t - u * w,
        range(0.01, 0.049),
        pick([mint, froth, pearl]),
      );
    }
  }
  wash(5.48, 1.55, 0, 1, 3.75);
  wash(5.34, 5.49, -1, 0, 3.75);
  wash(9.53, 19.5, 1, 0, 2.94);

  // Shaded rock below the outcrops closes the chamber between the columns.
  // Corners recede into the indoor vignette, with no rectangular floor edge.
  function foundation(cx, cz, w, h) {
    const n = 2 * w,
      m = 2 * h;
    const knots = [];
    function vertex(i, j) {
      const key = j * (n + 1) + i;
      if (knots[key] !== undefined) return knots[key];
      const a = i / n - 0.5,
        b = j / m - 0.5;
      const x = cx + a * (w - 1.3 * b * b - 0.44 * sin(j * 0.6));
      const z = cz + b * (h - 1.4 * a * a + 0.59 * sin(i * 0.4));
      const d = wall(x, z);
      const rise = smooth(-d, 0.07, 0.7) * 0.46 * smooth(beach(x, z), -0.28, 0.04);
      const y = -0.194 + rise * (0.89 + 0.14 * cos(4 * x - z));
      knots[key] = point(x, y, z, mix(0x171328, 0x22445c, bell((d + 0.03) * 2.8)));
      return knots[key];
    }
    start(cx, cz);
    for (let j = 0; j < m; j++)
      for (let i = 0; i < n; i++) {
        if (wall(cx + (i + 0.5) / 2 - w / 2, cz + (j + 0.5) / 2 - h / 2) > 0.56) continue;
        quad(vertex(i, j), vertex(i, j + 1), vertex(i + 1, j + 1), vertex(i + 1, j));
      }
  }
  foundation(11.5, 11, 25, 24);

  // Broken volcanic flutes. The cuts tilt together through the bedding,
  // then roll out over a blue undercut. A thin warm seam catches the key.
  const flutes = [
    [0.89, -0.13, 0.33],
    [1, 0.12, 0.66],
    [0.9, 0.32, 0.72],
    [0.96, 0.39, 0.89],
    [0.96, 0.48, 0.94],
    [0.78, 0.54, 0.45],
    [0.94, 0.59, 0.63],
    [0.87, 0.79, 0.88],
    [0.81, 0.875, 1.18],
    [0.74, 0.91, 0.79],
    [0.635, 0.965, 1.11],
    [0.47, 1, 0.95],
  ];
  const rubble = [
    [0.89, -0.16, 0.36],
    [1, 0.27, 0.76],
    [0.84, 0.76, 1],
    [0.6, 0.94, 1],
  ];
  const chips = [
    [0.94, -0.09, 0.51],
    [0.88, 0.56, 0.85],
    [0.6, 0.94, 1],
  ];
  function stone(x, y, z, w, h, d, base, top, yaw = 0, tall = false) {
    const phase = angle(),
      skew = range(-0.18, 0.18),
      lean = range(-0.13, 0.13);
    const c = cos(yaw),
      s = sin(yaw),
      n = tall ? 10 : w < 0.26 ? 6 : 8;
    const cut = range(-0.17, 0.17),
      layers = tall ? flutes : w < 0.26 ? chips : rubble;
    const lichen = tall && base !== ink && h > 0.53 && sin(x * 3.76 + z * 1.52) > 0.16;
    const moss = mix(0x28635e, 0x78a542, 0.42 + 0.39 * sin(x * 0.64 + z * 2.9));
    if (lichen) top = mix(top, moss, 0.84);
    let prev;
    for (const [r, t, gain] of layers) {
      const row = count();
      for (let i = 0; i < n; i++) {
        const a = (i * tau) / n;
        const vein = 0.128 * sin(3 * a + phase) + 0.083 * cos(4 * a - phase + 2 * t);
        const X = w * (r * (1 + vein) * cos(a) + t * skew);
        const Z = d * (r * (1 + vein) * sin(a) + t * lean);
        const Y = h * (t + r * (cut * cos(a) + 0.046 * sin(2 * a + phase) + 0.29 * vein));
        const color = mix(base, top, smooth(t + 0.125 * cos(a + phase), lichen ? 0.64 : 0.29, 0.98));
        if (tall && t === 0.875 && base !== ink) color.lerp(paint(0xfab77b), 0.14);
        if (tall && base !== ink && y < 0) {
          // Turquoise reflected in the scallops below the rust-coloured crown.
          const fold = 0.5 + 0.5 * cos(3 * a + phase + 0.62 * t);
          const waterline = bell((y + Y - 0.14) / 0.36);
          color.lerp(paint(0x171b43), (0.26 + 0.57 * fold ** 3) * (1 - smooth(t, 0.49, 0.93)));
          color.lerp(paint(0x24b7b1), waterline * (0.17 + 0.48 * fold));
          if (t === 0.39) color.lerp(paint(0x79dfcf), 0.49 * (1 - fold) ** 2);
          if (t === 0.875) color.lerp(paint(0xffcb85), 0.42 * fold ** 3);
        }
        if (lichen && t > 0.91) color.multiplyScalar(0.91 + 0.28 * sin(a * 3 + t + phase));
        point(x + X * c - Z * s, y + Y, z + Z * c + X * s, color, gain * (0.93 + vein * 0.84));
      }
      if (prev !== undefined) belt(prev, row, n);
      prev = row;
    }
    lid(prev, n, point(x + w * skew * c - d * lean * s, y + h * 1.015, z + d * lean * c + w * skew * s, top));
  }

  // Coves face right along each run. A high, dark second tier weaves in
  // and out of the rim. The south lip stays below the player's sightline.
  const gardens = [];
  function cliff(x, z, X, Z, peak, flooded = true) {
    const len = hypot(X - x, Z - z);
    const u = (X - x) / len,
      v = (Z - z) / len,
      yaw = Math.atan2(v, u);
    const at = (s, t) => [x + u * s - v * t, z + v * s + u * t];
    const rear = peak > 1.45;
    const low = !rear && u < 0;
    const count = max(1, round(len / (rear ? 1.49 : 1.07)));
    for (let i = 0; i < count; i++) {
      const t = ((i + 0.5) * len) / count;
      const [a, b] = at(t, range(-1.69, -1.37));
      const h = peak * (0.88 + 0.25 * sin(1.2 * t + x) + range(-0.13, 0.37));
      start(a, b);
      const tint = mix(0x171531, 0x503959, random() * 0.68);
      if (rear || low)
        stone(a, -0.15, b, ((rear ? 1.17 : 0.73) * len) / count, h + 0.28, 1.17, ink, tint, yaw, rear);
      if (rear && random() < 0.59) {
        const [c, d] = at(t - 0.33, -1.46);
        stone(c, h * 0.54, d, 0.57, h * range(0.39, 0.87), 0.44, 0x211e37, 0x37304c, yaw);
      }
    }
    let s = 0;
    while (s < len - 0.05) {
      const r = min(len - s, range(0.69, 1.64));
      const t = s + r / 2;
      s += r;
      const [a, b] = at(t, (rear ? -0.57 : -0.69) + 0.075 * sin(t * 3 + z));
      const h = peak * (0.74 + 0.17 * cos(t * 1.49 + x) + range(-0.18, 0.15)) * (rear ? 1 : 0.73);
      const warm = 0.5 + 0.34 * sin(a * 0.99 - b * 0.63) + range(-0.15, 0.15);
      const cap = mix(0x4b5276, 0xb16d61, warm);
      const cold = mix(0x2e294c, 0x23647b, flooded ? 0.64 : 0.09);
      start(a, b);
      stone(a, -0.17, b, (rear ? 0.24 : 0.081) + 0.58 * r, h + 0.26, 0.66, cold, cap, yaw, true);
      if (r > 0.83 && random() < 0.6) {
        const [c, d] = at(t, -0.49);
        gardens.push([c, d, h - 0.006, range(0.49, 0.91)]);
      }
      for (let i = 0; i < r * 3; i++) {
        const [c, d] = at(t + range(-0.5, 0.5) * r, range(-0.32, -0.042) - (rear ? 0 : 0.12));
        const w = range(0.135, 0.4);
        const y = min(h * 0.69, w * range(0.91, 2.37));
        stone(
          c,
          -0.13,
          d,
          w * 1.3,
          y + 0.08,
          min(0.27, w),
          0x233355,
          mix(0x385e70, shale, random()),
          yaw + range(-0.35, 0.35),
        );
        if (random() < 0.24) gardens.push([c, d, y - 0.09, range(0.27, 0.46)]);
      }
    }
    for (let i = 0; i < len * 3.6; i++) {
      const [a, b] = at(range(0.05, len - 0.05), range(0.038, 0.27));
      start(a, b);
      const r = range(0.067, 0.18);
      stone(
        a,
        -0.105,
        b,
        1.24 * r,
        r * range(0.76, 1.55),
        0.81 * r,
        0x23304c,
        flooded ? pick([0x35818a, 0x48697a, 0x4b9590]) : ochre,
        yaw,
      );
      if (!flooded) continue;
      const w = range(0.136, 0.46);
      stroke(
        6,
        range(0.012, 0.031),
        pick([0x40bebe, mint, 0x9feee3]),
        (f) => {
          const d = 0.06 + 0.093 * sin(PI * f);
          const X = a + (2 * f - 1) * w * u - v * d;
          const Z = b + (2 * f - 1) * w * v + u * d;
          return [X, tide(X, Z) + 0.018, Z];
        },
        range(0.53, 0.97),
      );
    }
  }
  cliff(1.5, 1.52, 2.84, 1.52, 2.68, false);
  cliff(5.18, 1.53, 6.13, 1.53, 2.41, false);
  cliff(6.13, 1.53, 21.53, 1.53, 2.88);
  cliff(21.5, 1.47, 21.5, 18.73, 2.31);
  cliff(21.56, 18.48, 18.63, 18.48, 0.88);
  cliff(18.51, 18.77, 18.51, 19.45, 0.58);
  cliff(18.54, 19.48, 16.62, 19.48, 0.89);
  cliff(16.54, 19.77, 16.54, 20.6, 0.51);
  cliff(16.61, 20.5, 15.39, 20.5, 0.56);
  cliff(15.47, 20.52, 15.47, 19.77, 0.58);
  cliff(15.45, 19.5, 12.66, 19.5, 0.58);
  cliff(9.4, 19.52, 7.51, 19.52, 0.72);
  cliff(7.54, 19.77, 7.54, 20.54, 0.57);
  cliff(7.66, 20.49, 1.45, 20.49, 0.84);
  cliff(1.49, 20.53, 1.49, 5.64, 2.42);
  cliff(1.49, 5.64, 1.49, 1.45, 2.47, false);

  // A staggered basalt crown on the central stack. Viewed from the north
  // lane, each successive tier stays below the line from camera to rider.
  for (const [x, z, w, d, h, tint] of [
    [12.33, 5.34, 0.83, 0.76, 0.55, shale],
    [13.53, 5.39, 1.18, 0.85, 0.73, 0x4a6170],
    [15.51, 5.37, 1.13, 0.82, 0.68, 0x484967],
    [14.47, 5.74, 0.87, 0.91, 1.27, 0x816071],
    [11.35, 6.46, 0.82, 0.82, 1.08, 0x98655e],
    [16.68, 6.46, 0.81, 0.82, 1.12, 0x586184],
    [12.39, 6.48, 1.06, 0.94, 1.91, 0xa76860],
    [15.54, 6.53, 1.36, 1.13, 2.03, shale],
    [14.03, 6.26, 1.29, 0.68, 2.18, 0x80506a],
    [11.5, 7.5, 0.95, 0.95, 1.87, 0x866071],
    [16.52, 7.46, 0.9, 1.13, 1.78, 0xa27266],
    [12.13, 7.84, 0.76, 0.75, 1.15, 0xb57963],
    [15.87, 7.81, 0.86, 0.64, 1.31, 0x656186],
  ]) {
    start(x, z);
    stone(x, -0.16, z, w, h + 0.16, d, 0x23596e, tint, range(-0.19, 0.19), true);
    // Set plantings back from the north shelf so a portrait camera can
    // see the lane immediately behind its two rounded corners.
    gardens.push([x, z < 6.7 ? z + 0.17 : z, h - 0.067, range(0.47, 0.9)]);
  }
  for (let j = 0; j < 122; j++) {
    const a = angle(),
      x = 14 + 3.43 * Math.sign(cos(a)) * sqrt(abs(cos(a)));
    const corner = smooth(abs(x - 14), 2.24, 2.74);
    const z = 6.51 + (sin(a) < 0 ? 1.93 - 0.94 * corner : 2) * Math.sign(sin(a)) * sqrt(abs(sin(a)));
    if (abs(x - 14) < 0.86 && z > 7) continue;
    const r = range(0.092, 0.364) * (sin(a) < 0 ? 0.66 : 1);
    const X = x - 0.38 * cos(a) * r,
      Z = z - 0.45 * sin(a) * r;
    start(x, z);
    stone(X, -0.12, Z, r, range(0.85, 2.38) * r, r * 0.76, violet, pick([0x388486, 0x435474, 0x39898b]), a);
    if (random() < 0.41) arc(X, Z, r * 1.46, r, a - 0.98, 2, 0.021, pick([mint, froth, 0x44b4c8]));
  }

  // Two north-facing approaches: a sandy walk-through and the flooded
  // return tunnel. Recess the vault behind the warp centre so the trainer
  // can be seen right up to the transfer. Wind rows from left to right.
  function grotto({ x, z }, flooded) {
    start(x, z);
    const floor = flooded ? -0.093 : -0.018;
    const warm = flooded ? 0x7cebc9 : honey;
    const steps = 18;
    const rings = [
      [0.54, 1.48, -1.33, 0x070821],
      [0.59, 1.62, -0.84, 0x151129],
      [0.63, 1.75, -0.44, 0x281834],
      [0.72, 1.91, -0.31, 0x564267],
      [0.84, 2.01, -0.33, flooded ? 0x65848a : 0xa67469],
      [1.06, 2.26, -0.48, flooded ? 0x775571 : 0x92605a],
      [1.28, 2.42, -0.74, shale],
      [1.41, 2.33, -1.42, violet],
    ];
    for (const [i, [w, h, depth, c]] of rings.entries()) {
      const row = count();
      for (let j = 0; j <= steps; j++) {
        const t = (PI * j) / steps;
        const r = 1 + 0.042 * cos(6 * t + x) + 0.029 * sin(9 * t + depth);
        const a = x - w * cos(t) * r;
        const y = floor + h * sin(t) ** 0.72 * r;
        const b = z + depth - 0.13 * sin(t) + 0.049 * sin(5 * t);
        const tint = mix(c, warm, (0.05 + 0.07 * sin(t * 5)) * smooth(depth, -0.76, -0.3));
        point(a, y, b, tint, 0.67 + 0.34 * sin(t) + 0.11 * cos(t * 9));
        if (!j) continue;
        const k = row + j;
        if (i) quad(k - steps - 2, k - steps - 1, k, k - 1);
      }
      if (!i) {
        const tip = point(x, floor + 0.25, z - 1.53, flooded ? 0x113850 : 0x331634);
        for (let j = 0; j < steps; j++) batch.idx.push(row + j, tip, row + j + 1);
        batch.idx.push(row + steps, tip, row);
      }
    }
    for (const side of [-1, 1]) {
      const a = x + side * 1.19;
      stone(a, -0.18, z - 0.38, 0.687, 2.2, 0.78, 0x363554, 0xa5695c, side * 0.13, true);
      stone(
        x + side * 0.97,
        -0.137,
        z + 0.041,
        0.43,
        0.82,
        0.47,
        0x234257,
        flooded ? 0x4ea1a2 : ochre,
        side * 0.15,
        true,
      );
      gardens.push([a, z - 0.32, 1.96, 0.65], [x + side, z + 0.06, 0.625, 0.37]);
    }
    stone(x + 0.06, 1.98, z - 0.83, 1.18, 0.61, 0.61, 0x3e3352, 0xb87256, 0.03, true);
    gardens.push([x, z - 0.8, 2.52, 0.74]);
    if (flooded) {
      for (let i = 0; i < 4; i++)
        arc(x, z - 0.15, 0.46 + 0.067 * i, 0.127 + 0.097 * i, 0.16, 2.76, 0.022, i % 2 ? 0x2eb5be : 0x57eee4);
    }
  }
  grotto(north, false);
  grotto(returnCave, true);

  // Cutaway view of the low, descending passage back to Room 2.
  start(south.x, south.z);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const a = south.x + side * (2.08 - 0.08 * i - 0.38 * (i === 3)),
        z = south.z - 0.65 + 0.73 * i;
      const h = i === 3 ? 0.47 : 1.03 + 0.26 * sin(i + side);
      stone(a, -0.16, z, 0.56, h, 0.73, violet, i === 3 ? 0x473454 : 0x97616a, range(-0.2, 0.2), true);
      gardens.push([a, z, h - 0.213, 0.41]);
    }
  }
  for (let j = 0; j < 4; j++) {
    const z = south.z + 0.49 + j * 0.264;
    stone(
      south.x,
      -0.13,
      z,
      0.88,
      0.168 - j * 0.027,
      0.203,
      ink,
      [0xeaac68, 0xb17159, 0x684356, 0x291f3d][j],
    );
  }

  // Short upturned sheets of spindrift on the outside of tight turns,
  // with detached beads arcing back down into the tail of the next wave.
  for (const { x, z, bank, bend, joins } of currents) {
    if (!bend && !joins && random() > 0.23) continue;
    start(x, z);
    const L = bank(-0.34, 0),
      R = bank(0.34, 0),
      M = bank(0, 0);
    const cross = (M[0] - L[0]) * (R[1] - M[1]) - (M[1] - L[1]) * (R[0] - M[0]);
    const side = cross > 0 ? -1 : 1;
    const h = bend ? range(0.106, 0.155) : range(0.078, 0.117);
    for (let i = 0; i <= 9; i++) {
      const t = i / 9,
        f = sin(t * PI) ** 0.75,
        r = 0.32 + 0.028 * sin(8 * t);
      const a = -0.39 + 0.68 * t;
      const base = count();
      for (const [s, y, c] of [
        [-0.068, 0, 0x24aabd],
        [0.012, 0.73, 0x54e6da],
        [0.054, 1, pearl],
        [0.077, 0.43, mint],
      ]) {
        const [u, v] = bank(a + y * f * 0.086, side * (r + s * (0.18 + 0.82 * f)));
        point(u, tide(u, v) + 0.019 + f * y * h, v, c, 0.72 + 0.51 * f);
      }
      if (i)
        for (let k = base; k < base + 3; k++) {
          if (side < 0) quad(k - 4, k, k + 1, k - 3);
          else quad(k - 3, k + 1, k, k - 4);
        }
    }
    for (let i = 0; i < 9; i++) {
      const t = range(-0.3, 0.38);
      const [u, v] = bank(t, side * range(0.32, 0.49));
      drop(
        u,
        tide(u, v) + 0.03 + h * bell(t * 6) * range(0.82, 1.25),
        v,
        range(0.011, 0.034),
        i % 3 ? pearl : froth,
        1,
        1.25,
        1.19,
      );
    }
  }

  // High fluted rock left by the tide, small calcite spears and branching
  // fans use the same tapered sections. Vary the axis as the tips grow.
  function spur(x, y, z, dx, h, dz, r, base, cap, crystal = false) {
    const n = crystal ? 5 : 7,
      phase = angle();
    const levels = crystal
      ? [
          [0, 1],
          [0.66, 0.85],
          [0.78, 0.71],
        ]
      : [
          [0, 1],
          [0.25, 0.8],
          [0.38, 0.57],
          [0.45, 0.61],
          [0.72, 0.29],
        ];
    let last;
    for (const [t, w] of levels) {
      const a = count();
      for (let i = 0; i < n; i++) {
        const th = (i * tau) / n + phase;
        const k = w * r * (1 + 0.14 * cos(th * 3 - t));
        const c = mix(base, cap, t ** 1.33);
        const gain = 0.51 + 0.62 * t + (crystal ? 0.34 : 0.15) * cos(th * 2);
        point(x + k * cos(th) + dx * t, y + h * (t + 0.04 * sin(th)), z + k * sin(th) + dz * t, c, gain);
      }
      if (last !== undefined) {
        if (h > 0) belt(last, a, n);
        else belt(a, last, n);
      }
      last = a;
    }
    const tip = point(x + dx, y + h, z + dz, cap, crystal ? 1.71 : 1);
    for (let i = 0; i < n; i++) {
      const a = last + i,
        b = last + ((i + 1) % n);
      if (h > 0) batch.idx.push(a, tip, b);
      else batch.idx.push(b, tip, a);
    }
  }
  start(4, 0.2);
  stone(4, -0.2, -0.97, 1.96, 3.12, 1.31, ink, 0x473053, 0.04, true);
  stone(0.88, -0.2, 0.87, 0.92, 2.13, 1, ink, 0x603c56, 0.13, true);
  for (const [x, z, h, w] of [
    [0.53, 2, 2.66, 0.48],
    [0.41, 7.86, 3.21, 0.94],
    [1.08, 9, 2.11, 0.4],
    [0.33, 15.62, 3.58, 0.79],
    [0.9, 18.69, 2.08, 0.41],
    [2.46, 0.52, 3.73, 0.79],
    [6.75, 0.57, 3.13, 0.61],
    [10.7, 0.36, 4.34, 0.89],
    [11.97, 0.65, 3.41, 0.55],
    [16.7, 0.35, 3.04, 0.62],
    [20.9, 0.18, 4.17, 0.87],
    [22.3, 3.77, 3.48, 0.74],
    [22.02, 6.47, 2.31, 0.55],
    [22.87, 9.61, 4.02, 0.91],
    [22.04, 14.4, 2.24, 0.53],
    [22.46, 15.21, 3.15, 0.64],
    [2.62, 21.89, 1.36, 0.63],
    [7.67, 21.58, 1.71, 0.67],
    [15.4, 21.65, 1.73, 0.68],
    [19.49, 20.41, 1.67, 0.64],
    [21.83, 20.33, 2.02, 0.66],
  ]) {
    start(x, z);
    for (let i = -1; i <= 1; i++) {
      const f = i ? range(0.55, 0.91) : 1;
      spur(
        x + 0.71 * i * w,
        -0.16,
        z + range(-0.18, 0.18),
        range(-0.17, 0.17),
        h * f,
        range(-0.18, 0.17),
        w * f,
        0x211a35,
        i ? 0x69526c : 0xaa6b62,
      );
    }
  }
  for (const { x, z } of [north, returnCave]) {
    start(x, z);
    for (let i = -4; i <= 4; i++) {
      const a = i * 0.151;
      const b = z - 0.376 - 0.041 * cos(i);
      const y = 2.19 - 0.58 * a * a;
      spur(
        x + a,
        y,
        b,
        0.05 * sin(i),
        -range(0.35, 0.67),
        0.057,
        range(0.099, 0.176),
        0x70425b,
        i % 2 ? 0x7aac94 : 0x4d867f,
      );
    }
  }

  // Hinged blades with a folded midrib, a cupped light-catching edge and
  // a different lean on each shoot. The ochre tips cluster near the vents.
  function blade(x, y, z, a, reach, h, w, curl, shadow, light) {
    const u = cos(a),
      v = sin(a);
    for (let i = 0; i < 3; i++) {
      const t = i / 3,
        s = t * t,
        k = count();
      const dx = reach * (0.59 * t + 0.41 * s),
        bend = curl * t * s;
      const r = w * [0.23, 0.93, 0.78][i];
      const c = mix(shadow, light, t);
      for (let j = -1; j <= 1; j++) {
        const f = bend + j * r;
        point(
          x + dx * u - v * f,
          y + h * (1.89 * t - 1.06 * s) + (j ? 0 : r * 0.4),
          z + dx * v + u * f,
          c,
          j === 0 ? 1.19 : j < 0 ? 0.69 : 0.92,
        );
      }
      if (i) for (let j = k; j < k + 2; j++) quad(j - 3, j - 2, j + 1, j);
    }
    const tip = point(x + reach * u - v * curl, y + 0.83 * h, z + reach * v + u * curl, light, 1.28);
    batch.idx.push(tip - 3, tip - 2, tip, tip - 2, tip - 1, tip);
  }
  function tuft(x, y, z, size, warm) {
    const phase = angle();
    for (let i = 0; i < 8; i++) {
      const f = size * (i % 2 ? 0.74 : 1);
      blade(
        x,
        y,
        z,
        phase + i * 2.4,
        range(0.22, 0.58) * f,
        range(0.33, 0.87) * f,
        range(0.081, 0.16) * f,
        range(-0.13, 0.13) * f,
        warm ? 0x863249 : 0x10465b,
        warm ? pick([0xff9254, 0xffcf59, 0xf4624e]) : pick([0x64d085, 0xb0cb52, 0x3fc19a, 0x88cf66]),
      );
    }
  }
  for (const [x, z, y, size] of gardens) {
    start(x, z);
    const s = (z < 6.7 && z > 4 && x > 10 && x < 18) || z > 18 ? size * 0.76 : size * 1.15;
    stone(
      x,
      y - 0.21 * s,
      z,
      s * 0.71,
      0.415 * s,
      0.41 * s,
      0x123d49,
      pick([0x488454, 0x71a44c, 0x40845d]),
      angle(),
    );
    tuft(x, y + 0.047 * s, z, s, random() < 0.17);
    for (let j = 0; j < 6; j++) {
      const a = angle(),
        d = range(0.18, 0.43) * s;
      drop(
        x + cos(a) * d,
        y + 0.205 * s,
        z + 0.73 * sin(a) * d,
        range(0.044, 0.137) * s,
        pick([0x88ae4f, 0x61a347, 0xb8c545]),
        0.89,
        0.74,
      );
    }
  }

  // Clusters of aragonite rise at a rake from the fissures. Give the
  // flooded arch an aquamarine crown, the dry exit a honey-coloured one.
  function vein(x, y, z, s, amber = false) {
    start(x, z);
    const foot = amber ? 0xa54843 : 0x173565;
    const tip = amber ? 0xffde69 : 0x74fff4;
    stone(x, y - 0.28 * s, z, 0.43 * s, 0.39 * s, 0.33 * s, violet, foot, 0.4);
    for (let i = -2; i <= 2; i++) {
      const h = (1.12 - 0.27 * abs(i)) * s * range(0.85, 1.17);
      const a = x + i * s * 0.106,
        b = z + s * range(-0.16, 0.16);
      const u = (0.128 * i - 0.084) * s,
        v = range(-0.083, 0.133) * s;
      spur(a, y - 0.086 * s, b, u, h, v, 0.163 * h, foot, tip, true);
      if (i === 0 || (i === 2 && s > 0.68))
        glint(a + u + 0.023, y + h - 0.16 * s, b + v + 0.051, 0.097 * h, amber ? butter : pearl);
    }
  }
  for (const p of [
    [13.6, 2.48, 7.24, 1.04],
    [14.38, 2.44, 7.25, 0.59],
    [11.29, 1.82, 7.49, 0.57],
    [16.82, 1.56, 7.05, 0.77],
    [12.95, 0.64, 8.25, 0.49],
    [14.96, 0.64, 8.25, 0.56],
    [4.31, 2.52, 0.15, 0.81, true],
    [3.04, 0.6, 1.22, 0.49, true],
    [5.04, 0.56, 1.23, 0.55, true],
    [1.5, 0.06, 4.67, 0.49],
    [8.78, 0.93, 20.51, 0.62, true],
    [13.02, 1.03, 20.62, 0.72, true],
    [2.79, 0.62, 21.49, 0.93],
    [18.94, 0.68, 20.56, 0.91],
    [1.24, 0.14, 8.6, 0.71],
    [1.34, 0.08, 13.74, 0.58],
    [1.34, 0.15, 18.61, 0.89],
    [7.61, 0.17, 1.36, 0.54],
    [15.44, 0.21, 1.31, 0.85],
    [20.69, 0.05, 1.44, 0.66],
    [21.59, 0.14, 6.1, 0.68],
    [21.66, 0.11, 12.49, 0.82],
    [21.62, 0.09, 17.33, 0.52],
  ])
    vein(...p);

  // Little colonies of rose tube sponges. A rolled gold rim surrounds
  // each hollow mouth, with darker rust where the tubes share a foot.
  function sponges(x, y, z, s) {
    start(x, z);
    stone(x, y - 0.088, z, 0.32 * s, 0.19 * s, 0.23 * s, 0x44304c, 0x99404c, 0.17);
    for (let i = 0; i < 6; i++) {
      const a = i * 2.4,
        r = s * range(0.052, 0.096);
      const w = i === 0 ? 0 : s * range(0.123, 0.23);
      const h = s * (i === 0 ? 0.47 : range(0.18, 0.396));
      const dx = w * cos(a),
        dz = w * sin(a);
      let prev;
      for (const [f, d, color] of [
        [-0.16, 0.78, 0x742e57],
        [0.73, 1, 0xff6744],
        [0.97, 1.18, 0xffa137],
        [1, 0.72, 0xffdf72],
        [0.74, 0.52, 0x971f4b],
      ]) {
        const row = count();
        for (let j = 0; j < 6; j++) {
          const t = (tau * j) / 6;
          point(
            x + dx * (0.65 + f * 0.6) + r * d * cos(t),
            y + h * f - 0.17 * r * sin(t),
            z + dz * (0.65 + f * 0.6) + r * d * sin(t),
            color,
            0.99 + f * 0.24,
          );
        }
        if (prev !== undefined) belt(prev, row, 6);
        prev = row;
      }
      lid(prev, 6, point(x + dx, y + 0.6 * h, z + dz, 0x401633));
    }
    tuft(x, y - 0.036, z, s * 0.56, false);
  }
  for (const p of [
    [10.78, 0.05, 7.85, 0.83],
    [11.6, 0.11, 8.43, 0.94],
    [12.42, 0.12, 8.52, 0.58],
    [15.5, 0.08, 8.53, 0.82],
    [16.54, 0.16, 8.45, 0.97],
    [17.32, 0.2, 6.5, 0.73],
    [2.48, 0.03, 1.61, 1.15],
    [1.61, 0.06, 3.85, 0.73],
    [5.47, 0.04, 1.61, 0.74],
    [9.33, 0.08, 20.55, 0.78],
    [12.66, 0.04, 21.27, 0.72],
    [1.52, 0.12, 6.12, 0.82],
    [1.49, 0.058, 9.4, 1.08],
    [1.55, 0.072, 15.29, 0.91],
    [8.51, 0.1, 1.58, 0.91],
    [11.34, 0.08, 1.53, 0.72],
    [16.12, 0.11, 1.47, 1.16],
    [20.11, 0.13, 1.44, 0.81],
    [21.51, 0.05, 5.71, 0.74],
    [21.52, 0.09, 10.76, 0.97],
    [21.55, 0.13, 15.97, 0.78],
    [19.35, 0.11, 18.65, 0.82],
    [5.5, 0.06, 20.6, 0.89],
  ])
    sponges(...p);

  // Fronds hang over the lintels, stopping short of the openings.
  for (const { x, z } of [north, returnCave]) {
    start(x, z);
    for (const side of [-1, 1]) {
      for (let j = 0; j < 3; j++) {
        const a = x + side * (0.67 + 0.262 * j),
          b = z + (j ? 0.13 : -0.12);
        const y = j ? 1.92 : 2.39,
          len = range(0.68, 1.28);
        stone(a, y - 0.12, b - 0.17, 0.26, 0.24, 0.29, 0x254b52, 0x519847, 0.38);
        let stem;
        for (let k = 0; k < 10; k++) {
          const t = k / 10,
            w = 0.172 - 0.093 * t;
          const X = a + 0.073 * sin(6 * t + j),
            Z = b + 0.051 * sin(t * 5);
          const p = point(X - 0.017, y - len * t, Z, 0x41624d);
          point(X + 0.017, y - len * t, Z, 0x658648);
          if (k) quad(stem, p, p + 1, stem + 1);
          stem = p;
          blade(
            X,
            y - len * t,
            Z,
            k % 2 ? 0.33 : 2.84,
            w,
            -w,
            w * 0.47,
            0.025,
            0x13544e,
            k % 3 ? 0x68b643 : 0xbdd746,
          );
          if (k % 3 === 1) drop(X, y - len * t, Z + 0.051, 0.047, honey, 1, 1.63, 1.32);
        }
      }
    }
  }

  // The south cut is an open throat between two dark spurs. Let
  // shell-coloured nosings descend into shadow beyond the warp.
  start(11, 22);
  for (const side of [-1, 1]) {
    stone(11 + side * 1.13, -0.17, 22.42, 0.5, 0.57, 0.74, ink, 0x55415d, side * 0.36, true);
    tuft(11 + side * 1.03, 0.23, 22.26, 0.46, false);
    stone(11 + side * 2.52, -0.15, 22.11, 0.91, 0.97, 0.98, ink, 0x52314d, 0.42, true);
  }
  for (let k = 0; k < 4; k++) {
    const z = 21.48 + 0.264 * k,
      y = 0.044 - k * 0.027;
    stroke(8, 0.022, [honey, ochre, 0x8b5363, 0x523049][k], (t) => [
      10.37 + t * 1.26,
      y - 0.016 * abs(t * 2 - 1),
      z - 0.03 * sin(t * PI),
    ]);
  }
  // Small five-armed tide stars and shell chips caught just above the foam.
  for (const [x, z, size] of [
    [2.44, 5.13, 0.19],
    [2.88, 5.22, 0.113],
    [5.24, 3.37, 0.136],
    [10.06, 19.79, 0.141],
    [12.16, 20.88, 0.119],
  ]) {
    start(x, z);
    const a = count(),
      spin = angle(),
      y = sandHeight(x, z);
    for (let i = 0; i < 10; i++) {
      const t = spin + (i * PI) / 5,
        r = size * (i % 2 ? 0.45 : 1);
      point(x + r * cos(t), y + 0.014, z + r * sin(t), i % 2 ? 0xc64747 : 0xf96637);
    }
    lid(a, 10, point(x, y + 0.052, z, 0xffbe57));
    drop(x, y + 0.046, z, 0.026, butter);
  }

  // Seepage follows the wall in strings of drops. Each one disturbs a
  // small patch of slack water, well clear of the travel lanes.
  for (const [x, z, h] of [
    [1.86, 7.76, 1.04],
    [1.82, 16.78, 0.73],
    [9.57, 1.82, 1.09],
    [17.26, 1.84, 0.82],
    [21.16, 8.27, 0.77],
    [21.21, 14.67, 1.15],
    [11.16, 8.73, 0.74],
    [16.09, 8.81, 0.91],
  ]) {
    start(x, z);
    for (let i = 0; i < 3; i++) {
      const y = h * (0.24 + 0.3 * i) + range(-0.08, 0.08);
      const a = x + 0.037 * sin(i * 2.1);
      spur(a, y, z, 0, range(0.041, 0.133), 0, 0.024, 0x409cbb, pearl, true);
      drop(a, y, z, 0.024, froth, 1, 0.77, 1.31);
      arc(
        x,
        z,
        0.12 + i * 0.118,
        0.083 + i * 0.102,
        angle(),
        range(2.84, 5.33),
        0.014,
        i === 0 ? pearl : i === 1 ? mint : 0x459cb9,
        0.027 - 0.006 * i,
      );
    }
    for (let j = 0; j < 9; j++) {
      const t = angle(),
        d = range(0.02, 0.147);
      drop(x + cos(t) * d, -0.04 + 0.09 * bell(d * 15), z + d * sin(t), 0.023, froth, 1, 1.47);
    }
  }

  // Broken silhouettes where the cutaway recedes, especially beyond the
  // low foreground shelves. Keep the last ledges in blue-black half light.
  for (let i = 0; i < 82; i++) {
    const x = range(-0.34, 23.41),
      front = i % 2;
    if (front && abs(x - 11) < 1.9) continue;
    const z = front ? range(21.5, 22.85) : range(-0.87, -0.18);
    start(max(0, x), max(0, z));
    const r = range(0.43, 1.12),
      h = front ? range(0.49, 1.16) : range(1.68, 3.25);
    const depth = !front && abs(x - north.x) < 1.86 ? min(r, 0.45) : r;
    stone(
      x,
      -0.2,
      z,
      r,
      h,
      depth * range(0.67, 1.23),
      0x0e0f25,
      mix(0x1a1932, 0x38274b, random()),
      range(-0.42, 0.42),
    );
  }
  for (const side of [-1, 1]) {
    for (let j = 0; j < 9; j++) {
      const x = south.x + side * range(1.49, 1.71),
        z = 19.76 + 0.236 * j;
      start(x, z);
      stone(
        x,
        -0.134,
        z,
        0.24,
        range(0.21, 0.48),
        0.286,
        violet,
        pick([0xbd725b, 0x884f57, 0xbb8759]),
        angle(),
      );
    }
  }

  // Tint the actual rock on either side of each opening with the bounce
  // from the crystals. Keep the tunnel recess and the rider lane dark.
  for (const { pos, rgb } of batches.values()) {
    for (let i = 0; i < pos.length; i += 3) {
      const x = pos[i],
        y = pos[i + 1],
        z = pos[i + 2];
      if (y < 0.09) continue;
      const wet =
        bell((abs(x - returnCave.x) - 0.91) * 2.8) * bell((z - returnCave.z) * 2.9) * bell((y - 0.87) * 1.92);
      const dry =
        bell((abs(x - north.x) - 0.99) * 2.76) * bell((z - north.z) * 2.38) * bell((y - 0.88) * 1.88);
      const landing =
        bell((abs(x - south.x) - 2.02) * 2.09) * bell((z - south.z + 0.44) * 1.97) * bell((y - 1) * 1.76);
      rgb[i] += 0.24 * (dry + landing);
      rgb[i + 1] += 0.135 * wet + 0.079 * (dry + landing);
      rgb[i + 2] += 0.116 * wet;
    }
  }
  const mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  for (const { pos, rgb, idx, kind } of batches.values()) {
    if (!idx.length) continue;
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const mesh = new T.Mesh(geo, mat);
    mesh.userData.fieldMaterial = kind;
    mesh.castShadow = kind === 0;
    mesh.receiveShadow = true;
    root.add(mesh);
  }
}
