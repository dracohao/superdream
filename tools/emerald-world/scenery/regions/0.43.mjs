// Route 128 • the double reef over Seafloor Cavern
export const name = "Route 128";

// Town fallbacks only. The cartridge supplies outfits, visibility and motion,
// including Steven, Archie and Maxie on the southern lip of the lagoon.
export const actors = {
  1: 3,
  2: 7,
  3: 8,
  4: 2,
  5: 8,
  6: 2,
  7: 3,
  8: 4,
  9: 7,
  10: 3,
};

// Water, beach and banks are drawn by shoreline.mjs.
export const shore = {
  kind: "beach",
  depth: 0.9,
  firm: () => () => true,
  sand: (map) => (x, z) => !map.water(x, z),
  bank: () => () => false,
};

export default function route128(brush, lay) {
  const { T, map, root, random } = brush;
  const { width, height } = map;
  const interactions = [...map.events, ...map.signs];
  const { abs, cos, floor, hypot, max, min, PI, sin, sqrt } = Math;
  const tau = 2 * PI;
  const { smoothstep: smooth, clamp, lerp } = T.MathUtils;
  const range = (a, b) => lerp(a, b, random());
  const pick = (a) => a[floor(random() * a.length)];
  const paints = new Map();
  function tint(c) {
    if (c.isColor) return c;
    if (!paints.has(c)) paints.set(c, new T.Color(c));
    return paints.get(c);
  }
  const mix = (a, b, t) => tint(a).clone().lerp(tint(b), t);
  const froth = 0xe1fff9,
    spray = 0x80efea;
  const pearl = 0xfff5da,
    honey = 0xffc455,
    poppy = 0xff583d;

  // The compiler uses each mesh's centre for culling. Keep the sea in
  // ten-tile swaths, the finer shore detail in the native five-tile bins.
  const patches = new Map();
  let part;
  function at(x, z, ground = false, size = 5) {
    const key = [floor((x + 0.5) / size), floor((z + 0.5) / size), size, +ground].join();
    if (!patches.has(key)) patches.set(key, { p: [], c: [], i: [], ground });
    part = patches.get(key);
  }
  const next = () => part.p.length / 3;
  function point(x, y, z, c, light = 1) {
    const { r, g, b } = tint(c);
    part.c.push(r * light, g * light, b * light);
    return part.p.push(x, y, z) / 3 - 1;
  }
  const tri = (a, b, c) => part.i.push(a, b, c);
  const quad = (a, b, c, d) => part.i.push(a, b, c, a, c, d);
  function join(a, b, count) {
    for (let j = 0; j < count; j++) {
      const k = (j + 1) % count;
      quad(a + j, b + j, b + k, a + k);
    }
  }

  // General + Mossdeep metatiles. Some blocked rock crowns have ocean
  // behaviour, and the isolated mountain tops have no collision bit.
  const rock = 1,
    flat = 2,
    deep = 3;
  const cells = new Uint8Array(width * height);
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      const t = map.tile(x, z);
      cells[x + width * z] =
        map.solid(x, z) || t === 0x71 || t === 0x6c || t === 0xbe
          ? rock
          : t === 0x19b || t === 0x19c || t === 0x19e || t === 0x1ae
            ? flat
            : t === 0x14e || (t >= 0x234 && t <= 0x25f)
              ? deep
              : 0;
    }
  const inside = (x, z) => x >= 0 && z >= 0 && x < width && z < height;
  const cell = (x, z) => (inside(x, z) ? cells[x + width * z] : 0);

  // Signed distances for the three tidal levels. Extend the northern
  // trench through the Route 127 seam. No false bank across the channel.
  function distanceField(kind) {
    const field = new Float32Array(cells.length);
    for (let z = 0; z < height; z++)
      for (let x = 0; x < width; x++) {
        const same = cell(x, z) === kind;
        let best = 36;
        for (let j = max(0, z - 5); j <= min(z + 5, height - 1); j++)
          for (let i = max(0, x - 5); i <= min(x + 5, width - 1); i++)
            if ((cell(i, j) === kind) !== same) best = min(best, (i - x) ** 2 + (j - z) ** 2);
        field[z * width + x] = (same ? 1 : -1) * (sqrt(best) - 0.5);
      }
    return (x, z) => {
      const u = clamp(x, 0, width - 1),
        v = clamp(z, 0, height - 1);
      const i = min(floor(u), width - 2),
        j = min(floor(v), height - 2);
      const k = j * width + i;
      return lerp(
        lerp(field[k], field[k + 1], u - i),
        lerp(field[k + width], field[k + width + 1], u - i),
        v - j,
      );
    };
  }
  const cliff = distanceField(rock),
    shelf = distanceField(flat),
    trench = distanceField(deep);
  const swell = (x, z) =>
    0.47 * sin(z * 3.76 + x * 0.86 + 1.38 * cos(x * 1.28 - z)) +
    0.31 * cos(z * 7.2 - x * 2.1 + 0.81 * sin(z + x * 3)) +
    0.22 * sin(z * 10.6 + x * 3.46 + sin(z * 2));
  const drift = (x, z) =>
    0.6 * cos(x * 0.51 - z * 0.82 + 1.8 * sin(x * 0.32 + z * 0.26)) +
    0.4 * sin(x * 1.18 + z * 1.47 + sin(z * 0.84 - x * 0.7));
  // Apply the same tidal meander to pigment and to the ribbon edges.
  const slipX = (x, z) => 0.111 * sin(z * 1.67 + x * 0.83) + 0.046 * sin(x * 4.5 - z * 3.1);
  const slipZ = (x, z) => 0.108 * cos(x * 1.62 - z * 0.71) + 0.047 * cos(x * 3 + z * 4.2);

  // Dark submarine terraces drop away from the lip. The little enclosed
  // well and the outer channel are separate Dive sites, even at low tide.
  function pigment(x, z, w, a, b, d) {
    const curl = drift(x, z);
    const shoal = max(a, b) + 0.38 * w + 0.45 * curl;
    const body = mix(0x138bd5, 0x13b2dc, 0.5 + 0.46 * curl)
      .lerp(tint(0x0dc7cc), smooth(shoal, -4.8, -1.05))
      .lerp(tint(0x65ebd6), smooth(shoal, -2, -0.17))
      .lerp(tint(0xb9f8de), smooth(b + 0.17 * w, -1.19, -0.12));
    if (d > -0.94) {
      const ledge = d + 0.13 * w + 0.11 * curl;
      const blue = mix(0x182263, 0x102e80, 0.5 + 0.48 * curl)
        .lerp(tint(0x124bad), 1 - smooth(ledge, 0.63, 2.18))
        .lerp(tint(0x165abf), 1 - smooth(ledge, 0.22, 0.79))
        .lerp(tint(0x187ccf), 1 - smooth(ledge, -0.03, 0.25));
      const well = min(hypot(x - 37.59, (z - 18.68) * 1.44), hypot(x - 38.34, (z - 29.29) * 1.27) * 0.56);
      blue.lerp(tint(0x090e43), 1 - smooth(well + 0.09 * w, 0.26, 1.65));
      body.lerp(tint(0x33cbe2), smooth(d, -0.92, -0.15)).lerp(blue, smooth(d + 0.067 * w, -0.19, 0.16));
    }
    body.multiplyScalar(0.97 + w * 0.205 + 0.09 * curl);
    if (a > -0.7) body.lerp(tint(0x155d79), smooth(a + 0.08 * w, -0.68, 0.22) * 0.91);
    if (b > -0.5) {
      const tide = b + 0.084 * w;
      const sand = mix(0xf0bf85, 0xfff9e2, 0.62 + 0.27 * curl + 0.19 * w)
        .lerp(tint(0x5fcbbb), 0.73 * (1 - smooth(tide + 0.18 * curl, 0.19, 0.69)))
        .lerp(tint(0x738e7a), 0.8 * smooth(a, -0.65, 0.1));
      sand.multiplyScalar(0.972 + 0.071 * w + 0.039 * sin(x * 13 - z * 7));
      body.lerp(tint(0x59b5ac), smooth(tide, -0.38, 0.01)).lerp(sand, smooth(tide, -0.08, 0.17));
    }
    return body;
  }

  function ledge(a, b, profile) {
    let k = next();
    for (const p of [a, b]) {
      for (const [d, y, c, l] of profile(p)) point(p.x + p.nx * d, y, p.z + p.nz * d, c, l);
      if (p === a) {
        const n = next() - k;
        for (let j = 1; j < n; j++, k++) quad(k, k + n, k + n + 1, k + 1);
      }
    }
  }

  // Lens-shaped brushstrokes taper at both ends. Crossing a bright pair
  // makes a glint, laying several end to end makes a broken swell.
  function dash(x, y, z, w, h, angle, c, l = 1) {
    const u = cos(angle),
      v = sin(angle);
    const k = point(x - u * w, y, z - v * w, c, l * 0.84);
    point(x - v * h - u * w * 0.16, y, z + u * h - v * w * 0.16, c, l);
    point(x + u * w, y, z + v * w, c, l * 0.91);
    point(x + v * h + u * w * 0.23, y, z - u * h + v * w * 0.23, c, l * 1.12);
    quad(k, k + 1, k + 2, k + 3);
  }

  // Squared-off, wave-cut blocks. The same fractures continue through
  // the tidal notch, warm middle beds and chipped upper bevel. Bias the
  // faces away from vertical just enough to carry the afternoon light.
  const chalk = [0x3b777d, 0x528d87, 0xb38974, 0xd7ac86, 0xf4d5a5, 0xfff3d3];
  const lime = [0x3f7280, 0x61928b, 0x988174, 0xc2a98f, 0xede1bd, 0xfff9e1];
  const garden = [0x345e72, 0x458584, 0x926757, 0xe4ac7a, 0x40814c, 0x86c953];
  const shale = [0x285477, 0x38787d, 0x5f7773, 0x95857a, 0xd8b591, 0xf2d7af];
  const summits = [];
  function block(x, y, z, rx, rz, h, colors, lean = 0, angle = 0) {
    const big = h > 0.43,
      wall = h > 1.14;
    const n = wall ? 14 : big ? 11 : rx > 0.36 ? 9 : 6;
    const layers = wall
      ? [
          [0, 0.98, 0],
          [0.19, 1, 1],
          [0.31, 0.83, 2],
          [0.37, 0.94, 3],
          [0.45, 0.96, 3],
          [0.5, 0.85, 2],
          [0.7, 0.81, 3],
          [0.76, 0.85, 2],
          [0.8, 0.86, 3],
          [0.89, 0.87, 3],
          [0.92, 0.89, 4],
          [1, 0.68, 5],
        ]
      : big
        ? [
            [0, 0.95, 0],
            [0.28, 1, 1],
            [0.42, 0.86, 2],
            [0.53, 0.95, 3],
            [0.84, 0.89, 4],
            [1, 0.68, 5],
          ]
        : [
            [0, 0.92, 1],
            [0.64, 1, 3],
            [1, 0.71, 5],
          ];
    const ca = cos(angle),
      sa = sin(angle),
      phase = range(0, tau);
    const exponent = 0.72 + 0.21 * sin(x * 2 - z * 3);
    const square = (t) => Math.sign(t) * abs(t) ** exponent;
    const ends = [];
    for (let i = 0; i < n; i++) {
      const a = ((i + range(-0.15, 0.15)) * tau) / n + phase,
        r = range(0.88, 1.09);
      const u = square(cos(a)) * r * rx,
        v = square(sin(a)) * r * rz;
      ends.push({
        u: ca * u - sa * v,
        v: ca * v + sa * u,
        tilt: range(-0.061, 0.061),
        light: range(0.67, 1.15),
        cut: range(-0.17, 0.083),
      });
    }
    let last;
    for (const [level, radius, band] of layers) {
      const k = next();
      for (const e of ends) {
        const r = radius + level * e.cut;
        const up = level === 1 ? 1 + e.tilt * 0.48 : level + e.tilt;
        point(
          x + e.u * r + level * lean,
          y + h * up,
          z + e.v * r,
          colors[band],
          e.light * (band === 5 ? 1.05 : 0.94),
        );
      }
      if (last !== undefined) join(last, k, n);
      last = k;
    }
    const k = point(x + lean, y + h * 1.012, z, colors[5], 1.09);
    for (let i = 0; i < n; i++) tri(k, last + ((i + 1) % n), last + i);
    if (big && colors !== shale) summits.push({ patch: part, k, n, green: colors === garden });
    return y + h;
  }

  // Closed buds, little limpets and the loose flakes on the walking shelf.
  function chip(x, y, z, r, h, c, aspect = 0.78) {
    const k = next(),
      a = range(0, tau);
    for (let j = 0; j < 6; j++) {
      const t = a + (tau * j) / 6,
        s = r * range(0.82, 1.13);
      point(x + cos(t) * s, y, z + sin(t) * s * aspect, c, 0.48);
    }
    const tip = point(x + 0.2 * r, y + h, z, c, 1.22);
    for (let j = 0; j < 6; j++) tri(tip, k + ((j + 1) % 6), k + j);
  }

  // Sweep a tapered branch between rings perpendicular to its axis.
  function stem(a, b, r, s, base, tip, n = 5) {
    const axis = new T.Vector3().subVectors(b, a).normalize();
    const side = new T.Vector3(axis.y, -axis.x, 0).normalize();
    const up = new T.Vector3().crossVectors(side, axis);
    const k = next();
    for (const p of [a, b])
      for (let i = 0; i < n; i++) {
        const t = (tau * i) / n,
          w = p === a ? r : s;
        const u = w * cos(t),
          v = w * sin(t);
        point(
          p.x + side.x * u + up.x * v,
          p.y + side.y * u + up.y * v,
          p.z + up.z * v,
          p === a ? base : tip,
          1 + 0.12 * sin(t),
        );
      }
    join(k, k + n, n);
    for (let j = 2; j < n; j++) tri(k + n, k + n + j, k + n + j - 1);
  }

  // Folded, curling sea purslane. Each blade has a central keel, an
  // ochre sun side and an inky underside down in the crevice.
  function leaf(x, y, z, a, reach, rise, arch, width, base, tip, palm = false) {
    const u = cos(a),
      v = sin(a);
    const n = palm ? 9 : 3;
    const twist = range(-0.38, 0.38);
    let last;
    for (let j = 0; j <= n; j++) {
      const t = j / n,
        w = width * (0.12 + 0.88 * sin(PI * t ** 1.17));
      const k = next();
      const along = reach * t,
        bend = twist * t * t * reach;
      const h = y + rise * t + 4 * t * (1 - t) * arch;
      const c = mix(base, tip, t ** 0.78);
      for (const s of [-1, 0, 1]) {
        const split = palm && s && j % 2 ? 0.62 : 1;
        const across = s * w * split + bend;
        const d = along - abs(s) * w * 0.37;
        point(
          x + u * d - v * across,
          h + w * (s * twist - 0.39 * abs(s)),
          z + v * d + u * across,
          c,
          s ? 0.78 + 0.16 * s : 1.16,
        );
      }
      if (j) for (let i = 0; i < 2; i++) quad(last + i, last + i + 1, k + i + 1, k + i);
      last = k;
    }
  }
  function tuft(x, y, z, s, salt = false) {
    const base = salt ? 0x124e60 : 0x225539;
    const tip = salt ? pick([0x50d9b4, 0x9edc62, 0x42bc83]) : pick([0xc5de45, 0x7eba34, 0x8acc46, 0xf0d75a]);
    const a = range(0, tau);
    for (let j = 0; j < 8; j++) {
      const k = j / 8;
      leaf(
        x,
        y - 0.026,
        z,
        a + j * 2.4,
        s * (0.9 - 0.71 * k),
        s * (k + 0.13),
        s * range(0.11, 0.36),
        s * range(0.091, 0.19),
        base,
        tip,
      );
    }
    if (random() < 0.35) {
      const color = pick([poppy, honey, pearl]);
      for (let j = 0; j < 3; j++) {
        const a = j * 2.4,
          r = 0.19 * s,
          h = s * range(0.48, 0.83);
        const u = x + r * cos(a),
          v = z + r * sin(a);
        stem(new T.Vector3(x, y, z), new T.Vector3(u, y + h, v), s * 0.028, s * 0.019, base, tip, 3);
        chip(u, y + h - 0.02, v, s * 0.152, s * 0.2, color);
      }
    }
  }

  // Trade winds bend each trunk from the foot. The older, darker fans
  // hang below the high yellow-green shoots on the crown.
  function palm(x, y, z, h, wind) {
    let p = new T.Vector3(x, y - 0.08, z);
    for (let i = 1; i <= 8; i++) {
      const t = i / 8;
      const q = new T.Vector3(x + wind * h * sin(1.78 * t), y + h * t, z + 0.096 * h * t);
      const r = h * (0.079 - 0.041 * t);
      stem(p, q, r, r * 0.86, 0x714639, 0xedb168, 7);
      p = q;
    }
    for (let i = 0; i < 14; i++) {
      const f = i / 13,
        a = i * 2.4 + wind;
      leaf(
        p.x,
        p.y,
        p.z,
        a,
        h * range(0.58, 0.89) * (1 - 0.43 * f * f + 0.32 * wind * cos(a)),
        h * (f * 0.83 - 0.37),
        h * range(0.14, 0.31),
        h * range(0.092, 0.165),
        mix(0x125754, 0x3a8e41, f),
        mix(0x4aa443, 0xe4e750, f ** 2),
        true,
      );
    }
    for (let i = 0; i < 4; i++) {
      const a = i * 2.4;
      chip(
        p.x + h * 0.093 * cos(a),
        p.y - h * 0.128,
        p.z + h * 0.093 * sin(a),
        h * 0.085,
        h * 0.148,
        i % 2 ? 0xe4962c : 0xffc042,
      );
    }
  }

  // Orange and rose elkhorn on the low ledges. Forks turn back upwards
  // from a spreading fan, with ivory growth at the ends.
  function coral(x, y, z, s) {
    const a = range(-0.9, 0.9),
      hue = pick([0xff5746, 0xf67565, 0xff8727]);
    const tip = mix(hue, pearl, 0.47);
    function node(u, v, w) {
      return new T.Vector3(x + s * (u * cos(a) - w * sin(a)), y + s * v, z + s * (u * sin(a) + w * cos(a)));
    }
    const foot = node(0, -0.04, 0),
      fork = node(0.03, 0.26, 0);
    stem(foot, fork, s * 0.149, s * 0.087, 0x933749, hue);
    for (const side of [-1, 0, 1]) {
      const w = range(-0.25, 0.25);
      const b = node(side * 0.33, range(0.47, 0.62), w);
      stem(fork, b, s * 0.092, s * 0.071, hue, hue);
      for (const j of [-1, 1]) {
        const u = side * 0.35 + j * 0.123;
        const v = range(0.68, 0.89) - 0.13 * abs(side);
        const k = node(u, v, w + 0.09 * j);
        stem(b, k, s * 0.074, s * 0.057, hue, hue);
        stem(k, node(u + 0.013, v + range(0.094, 0.25), w + 0.11 * j), s * 0.061, s * 0.032, hue, tip);
      }
    }
  }

  // Sow the actual triangles on the caps, including the sloped facets.
  // Thick grass catches a rim of gold. On bare rock the same creases
  // collect clusters of shell grit and small pink coralline colonies.
  function crags() {
    for (const { patch, k, n, green } of summits) {
      part = patch;
      const top = new T.Vector3().fromArray(part.p, k * 3);
      const pad = new T.Vector3(),
        end = new T.Vector3();
      for (let i = 0; i < n; i++) {
        pad.fromArray(part.p, 3 * (k - n + i));
        end.fromArray(part.p, 3 * (k - n + ((i + 1) % n)));
        const span = pad.distanceTo(end);
        if (green && end.z > top.z && random() < 0.24) {
          // Trailing shoots hug the sloping bevel before hanging free.
          const lip = new T.Vector3().fromArray(part.p, 3 * (k - 2 * n + i));
          for (let j = 0; j < 3; j++) {
            const h = range(0.26, 0.72);
            const a = Math.atan2(lip.z - top.z, lip.x - top.x) + 0.33 * (j - 1);
            const u = lip.x + 0.13 * cos(a),
              v = lip.z + 0.13 * sin(a);
            const start = new T.Vector3(u, lip.y + 0.038, v);
            stem(pad, start, 0.019, 0.012, 0x489843, 0x6bb638, 4);
            stem(start, new T.Vector3(u, lip.y - h, v), 0.014, 0.009, 0x5da43b, 0x18604a, 4);
            for (let b = 0; b < 5; b++) {
              leaf(
                u,
                lip.y - h * b * 0.21,
                v,
                a + (b % 2 ? 1 : -1),
                0.13,
                -0.11,
                0.044,
                0.066,
                0x226243,
                b % 2 ? 0x84ca42 : 0x4aa744,
              );
            }
          }
        }
        const count = green ? Math.ceil(6 * span) : random() < 0.3 ? 3 : 0;
        for (let j = 0; j < count; j++) {
          const p = pad
            .clone()
            .lerp(end, random())
            .lerp(top, range(0.035, green ? 0.58 : 0.32));
          if (!green) {
            const r = range(0.026, 0.102);
            chip(p.x, p.y - 0.009, p.z, r, r * 0.62, pick([pearl, 0xf1ae89, 0xc09171, 0xefcd92]));
            continue;
          }
          const h = range(0.083, 0.204),
            c = pick([0x99d93e, 0xc9e949, 0x74c440, 0x4eb45b]);
          for (let f = 0; f < 3; f++) {
            const a = f * 2.14 + random(),
              u = cos(a),
              v = sin(a);
            const m = point(p.x - v * 0.036, p.y - 0.011, p.z + u * 0.036, 0x24622f);
            point(p.x + v * 0.036, p.y - 0.011, p.z - u * 0.036, 0x408435);
            point(p.x + h * (0.53 * u + 0.24), p.y + h * range(0.57, 1.16), p.z + h * 0.56 * v, c, 1.21);
            tri(m, m + 1, m + 2);
          }
          if (random() < 0.12) chip(p.x, p.y + h * 0.41, p.z, 0.064, 0.072, pick([honey, pearl, poppy]));
        }
      }
    }
  }

  // The five skerries bracket the two entrances to the trench. Their
  // longest pale beds all dip towards the deep water in the south.
  function sentinel(x, z, side, southern) {
    at(x, z);
    block(x, -0.07, z, 1, 0.99, 0.49, shale);
    block(x, 0.24, z - 0.08, 0.93, 0.78, 0.36, lime, 0, 0.11 * side);
    const u = x - 0.31 * side,
      high = z < 19;
    const h = block(
      u,
      0.37,
      z - 0.18,
      0.56,
      0.57,
      southern ? 1.21 : high ? 0.91 : 0.52,
      high ? garden : chalk,
      -0.14 * side,
    );
    const low = block(
      x + 0.43 * side,
      0.36,
      z + 0.08,
      0.48,
      0.57,
      southern ? 0.93 : side < 0 ? 0.31 : 0.58,
      lime,
      0.08 * side,
    );
    const step = block(x + 0.16 * side, 0.19, z + 0.6, 0.54, 0.38, 0.32, chalk);
    block(x - 0.54 * side, 0.09, z + 0.61, 0.39, 0.39, 0.24, lime);
    block(x + 0.43 * side, -0.03, z + 0.86, 0.29, 0.22, 0.23, chalk);
    // A gold sea fan spreads out from the inner shoulder of the
    // southern marker, behind the lower pink forks.
    if (southern) {
      const root = new T.Vector3(x + 0.29, low - 0.08, z - 0.08);
      const fan = (a, t) =>
        new T.Vector3(
          root.x + t * (0.48 * sin(a) - 0.14),
          root.y + t * (0.27 + 0.61 * cos(a)),
          root.z + 0.13 * t * sin(3 * a),
        );
      for (let i = -2; i <= 2; i++) {
        const a = 0.49 * i,
          fork = fan(a, 0.57);
        stem(root, fork, 0.063, 0.038, 0x942e49, 0xf16729);
        for (const side of [-1, 1]) {
          const b = a + 0.14 * side,
            end = fan(b, 0.86 + 0.11 * sin(5 * b));
          stem(fork, end, 0.041, 0.024, 0xf16729, 0xffd054);
          stem(end, end.clone().add(new T.Vector3(0.027 * side, 0.1, 0)), 0.026, 0.016, 0xffd054, pearl);
        }
      }
    }
    if (high) {
      tuft(u - 0.13 * side, h, z - 0.17, 0.51);
      tuft(u + 0.05, h, z - 0.26, 0.33);
    } else coral(u - 0.12 * side, h, z - 0.19, southern ? 0.43 : 0.58);
    tuft(x + 0.52 * side, low, z + 0.09, southern ? 0.32 : 0.44, true);
    coral(x - 0.11 * side, step, z + 0.58, high ? 0.48 : 0.33);
    coral(x + 0.17 * side, step, z + 0.69, 0.28);
    for (let i = 0; i < 8; i++)
      chip(
        x + range(0.03, 0.42) * side,
        step - 0.011,
        z + range(0.52, 0.72),
        range(0.038, 0.078),
        range(0.038, 0.092),
        pick([pearl, 0xfeb783, 0x927479]),
      );
  }

  // A sea window above a continuous stone sill on the Ever Grande side.
  // The opening looks out to sea, well above the blocked coastline.
  function headland() {
    const x = 107.5,
      z = 21.02;
    at(x, z);
    block(x, -0.06, z - 0.52, 3.86, 1.97, 0.51, lime);
    block(x, 0.28, z - 0.23, 3.48, 1.44, 0.32, chalk);
    const cross = [
      [1, -0.53, 0x738a85],
      [1, 0.48, 0x71655d],
      [1.12, 0.74, 0xb1806c],
      [1.22, 0.81, 0xf3c68c],
      [1.31, 0.84, 0xfce0b3],
      [1.35, 0.79, 0xd3ae83],
      [1.49, 0.83, 0xffedc1],
      [1.58, 0.55, 0xffedc3],
      [1.57, -0.52, 0xb0c266],
      [1.29, -0.71, 0xad966a],
    ].reverse();
    let last;
    // Scalloped limestone curtains, thickest on the west jamb.
    // Subdivide the same arch sections without drawing new random cuts.
    let previous;
    for (let j = 0; j <= 18; j++) {
      const cut = range(-0.058, 0.064);
      for (const step of j ? [0.5, 1] : [1]) {
        const t = (PI * (j - 1 + step)) / 18,
          k = next();
        const split = (0.5 + 0.5 * cos(36 * t)) * (0.5 + 0.5 * sin(11 * t + 0.3));
        const notch = lerp(previous ?? cut, cut, step);
        for (const [r, depth, c] of cross) {
          const lip = (1 - smooth(r, 1, 1.4)) * smooth(depth, -0.6, 0.5);
          const v = (r + notch - 0.134 * lip * split) * (1 + 0.085 * sin(t * 3 + 0.6));
          const ochre = mix(c, 0xca7441, 0.48 * lip + 0.28 * split);
          point(
            x + 1.91 * cos(t) * v + 0.24 * sin(t),
            0.62 + (2.29 + depth * 0.095) * sin(t) * v,
            z + depth + 0.19 * sin(t * 4) + notch + 0.105 * split,
            ochre,
            0.74 + 0.16 * r + 0.2 * split,
          );
        }
        if (j) join(last, k, cross.length);
        last = k;
      }
      previous = cut;
    }
    for (const side of [-1, 1]) {
      const u = x + side * 2.59;
      const h = block(u, 0.46, z - 0.26, 1.28, 1.52, side < 0 ? 2.08 : 1.65, garden, side * 0.17);
      const v = block(u + side * 0.29, 0.26, z + 0.78, 0.88, 0.73, 1.12, lime);
      tuft(u + side * 0.32, v, z + 0.81, 0.49);
      tuft(u, h, z + 0.29, 0.71);
      if (side === 1) palm(u + 0.04, h, z + 0.69, 1.48, -0.16);
    }
    for (let j = 0; j < 9; j++) {
      const u = x + range(-1.74, 1.74);
      const h = block(u, 3.06 - 0.23 * (u - x) ** 2, z, range(0.47, 0.93), 0.62, 0.72, garden);
      tuft(u, h, z, range(0.4, 0.73));
    }
  }

  // Fill the exposed gaps under the tufts with smaller fractured ledges.
  // Their flat centres meet the roots, only the outer edges roll away.
  function footing(x, z, h, r) {
    let last;
    const n = 9,
      phase = x + z;
    for (const [level, radius, c] of [
      [0, 0.84, 0x536965],
      [0.51, 0.71, 0xaa7258],
      [0.76, 0.75, 0xe4b77f],
      [0.93, 0.64, 0x547443],
      [1, 0.55, 0x96bd52],
    ]) {
      const k = next();
      for (let i = 0; i < n; i++) {
        const a = (tau * i) / n + phase;
        const d = radius * r * (1 + 0.1 * cos(3 * a + z) + 0.06 * sin(5 * a + x));
        const dip = sin(PI * level) * (0.13 * cos(a + z) + 0.05 * sin(4 * a));
        point(x + d * cos(a), lerp(-0.06, h, level + dip), z + d * sin(a), c, 0.88 + 0.21 * cos(a));
      }
      if (last !== undefined) join(last, k, n);
      last = k;
    }
    const k = point(x, h, z, 0x557942);
    for (let i = 0; i < n; i++) tri(k, last + ((i + 1) % n), last + i);
  }

  function stack(x, z, w, d) {
    at(x, z);
    const small = min(w, d) === 1,
      mass = min(w, d) >= 3;
    const gardenTop = mass || (!small && random() < 0.3);
    const back = z < 8 || (x > 74 && z < 23) || (x < 24 && z < 27);
    const high = z < 4;
    // Both sides of the east ridge carry water. Step the back of the
    // ridge down below the camera ray from the narrow northern channel.
    const saddle = x > 90 && z < 22;
    const h = small
      ? range(0.38, 0.71)
      : mass
        ? range(1.14, high ? 2.66 : saddle ? 1.33 : 1.69)
        : range(0.63, 1.09);
    // Weathered blocks standing in sand, the big ones with turf on top.
    const n = max(1, Math.round(w / d)),
      r = min(w / n, d) * 0.5;
    for (let i = 0; i < n; i++) {
      const u = x + ((i - (n - 1) / 2) * w) / n + range(-0.12, 0.12),
        v = z + range(-0.14, 0.06) * d,
        tall = h * (i % 2 ? 0.78 : 1);
      lay.rock({ x: u, z: v, h: 1.35 * tall, r: 1.02 * r, warm: 0.4, cap: gardenTop ? 0.9 : 0 });
      if (small) continue;
      lay.rock({
        x: u + pick([-1, 1]) * r * range(0.6, 0.9),
        z: v + r * range(0.6, 0.85),
        h: tall * range(0.45, 0.8),
        r: r * range(0.35, 0.55),
        warm: 0.4,
      });
      if (gardenTop) {
        footing(u, v, 1.02 * tall, r);
        for (let j = 0; j < 3; j++)
          tuft(u + r * range(-0.35, 0.35), 1.02 * tall, v + r * range(-0.3, 0.25), range(0.3, 0.6));
      } else if (random() < 0.4) coral(u + r * range(-0.5, 0.5), 0.06, v + r * 1.02, range(0.24, 0.42));
    }
    if (mass && back && (high || w >= 4)) {
      if (n > 1) footing(x, z + 0.2, h * 0.95, 0.79);
      palm(x, h * 0.95, z + 0.2, high ? min(w * 0.42, 1.94) : 1.02, range(0.16, 0.29) * pick([-1, 1]));
    }
  }

  function cliffs() {
    const taken = new Set();
    function reserve(x, z, w, d) {
      for (let j = z; j < z + d; j++) for (let i = x; i < x + w; i++) taken.add(i + j * width);
    }
    for (const [x, z] of [
      [29, 17],
      [45, 17],
      [30, 22],
      [44, 22],
      [37, 25],
    ]) {
      reserve(x, z, 2, 2);
      sentinel(x + 0.5, z + 0.5, x < 37 ? -1 : 1, z === 25);
    }
    reserve(104, 19, 8, 4);
    headland();
    // Fit long beds first, breaking off individual low spurs at the toes.
    for (const [w, d] of [
      [5, 4],
      [4, 4],
      [5, 3],
      [3, 4],
      [4, 3],
      [3, 3],
      [3, 2],
      [2, 3],
      [2, 2],
      [2, 1],
      [1, 2],
      [1, 1],
    ]) {
      for (let z = 0; z <= height - d; z++) {
        sites: for (let x = 0; x <= width - w; x++) {
          for (let j = z; j < z + d; j++)
            for (let i = x; i < x + w; i++)
              if (cell(i, j) !== rock || taken.has(i + j * width)) continue sites;
          reserve(x, z, w, d);
          stack(x + (w - 1) * 0.5, z + (d - 1) * 0.5, w, d);
        }
      }
    }
  }

  // The three background events are hidden Heart Scales. Scatter shell
  // drifts over whole shoals and leave every interaction centre clear.
  function star(x, z, r) {
    const a = range(0, tau),
      c = pick([0xf87040, 0xf89227, 0xed584d]);
    const k = point(x, 0.064, z, honey);
    for (let i = 0; i < 10; i++) {
      const t = a + (i * PI) / 5,
        s = i % 2 ? 0.39 : 1;
      point(x + cos(t) * r * s, 0.026, z + sin(t) * r * s, c, i % 2 ? 0.71 : 1.08);
    }
    for (let i = 0; i < 10; i++) tri(k, k + 1 + ((i + 1) % 10), k + 1 + i);
  }
  function shell(x, z, s) {
    const a = range(0, tau),
      k = point(x, 0.029, z, 0xad7258);
    for (let i = 0; i <= 10; i++) {
      const t = (i - 5) * 0.24;
      const r = s * (1 - 0.22 * t * t);
      point(
        x + cos(t + a) * r * 0.64,
        i % 2 ? 0.056 : 0.074,
        z + sin(t + a) * r * 0.64,
        i % 2 ? 0xf4b17d : pearl,
      );
      point(x + cos(t + a) * r, 0.03, z + sin(t + a) * r, pearl, i % 2 ? 0.83 : 1.05);
      if (i) {
        const m = k + 1 + i * 2;
        tri(k, m, m - 2);
        quad(m - 2, m, m + 1, m - 1);
      }
    }
  }
  function sandbars() {
    for (let z = 0; z < height; z++)
      for (let x = 0; x < width; x++) {
        if (cell(x, z) !== flat) continue;
        at(x, z, true);
        for (let j = 0; j < 16; j++) {
          const u = x + range(-0.5, 0.5),
            v = z + range(-0.5, 0.5);
          if (shelf(u, v) < 0.04 || cliff(u, v) > -0.22) continue;
          const s = range(0.022, 0.102);
          dash(u, 0.025, v, s, s * 0.46, range(-0.53, 0.34), pick([pearl, 0xdbac75, 0xffe5a7]));
          if (j > 2 || interactions.some((p) => hypot(p.x - u, p.z - v) < 0.61)) continue;
          if (random() < 0.35) {
            if (random() < 0.24) star(u, v, range(0.089, 0.155));
            else shell(u, v, range(0.087, 0.16));
          } else chip(u, 0.009, v, s, range(0.029, 0.061), pick([pearl, 0xf3b77c]));
        }
      }
  }

  sandbars();
  cliffs();
  crags();

  const terrain = new T.Group();
  terrain.name = "Route 128 • sapphire trench";
  const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  for (const { p, c, i, ground } of patches.values()) {
    if (!i.length) continue;
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
    g.setIndex(i);
    g.computeVertexNormals();
    const mesh = new T.Mesh(g, material);
    mesh.receiveShadow = true;
    mesh.castShadow = !ground;
    if (ground) mesh.userData.fieldMaterial = 1;
    terrain.add(mesh);
  }
  // Own the outdoor terrain pass so grass never grows through the shoals.
  if (brush.terrain) brush.terrain = () => root.add(terrain);
  else root.add(terrain);
}
