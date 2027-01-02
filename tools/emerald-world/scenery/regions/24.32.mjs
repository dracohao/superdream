// Seafloor Cavern, between the two mouths of Room 4 and the return to Room 1.
export const name = "Seafloor Cavern • Room 5";
export const indoor = true;
// Strength uses the live graphic 87 poses. 4 and 5 belong to the removable
// Rock Smash prop pass. Neither the rocks nor their shadows belong in the floor.
export const actors = { 1: 0, 2: 0, 3: 0, 6: 0 };

export default function seafloor({ T, root, map, random }) {
  const { sin, cos, PI, min, max, abs, hypot, sqrt, exp, round, floor, ceil } = Math;
  const { smoothstep: smooth, lerp } = T.MathUtils;
  const { width, height, warps, solid, tile } = map;
  const tau = 2 * PI;
  const clamp = (t) => max(0, min(1, t));
  const sq = (t) => t * t;
  const bell = (t) => exp(-t * t);
  const between = (a, b) => lerp(a, b, random());
  const jitter = (r) => between(-r, r);
  const pick = (a) => a[floor(a.length * random())];
  const pigments = new Map();
  function ink(c) {
    if (c.isColor) return c;
    if (!pigments.has(c)) pigments.set(c, new T.Color(c));
    return pigments.get(c);
  }
  const dye = (c, f) => ink(c).clone().multiplyScalar(f);
  const mix = (a, b, t) => ink(a).clone().lerp(ink(b), clamp(t));
  const deep = 0x101932,
    indigo = 0x253456,
    slate = 0x3e6176,
    tide = 0x257b85;
  const sea = 0x52b6b0,
    celadon = 0x93d8c6,
    milk = 0xd6f1d3,
    ivory = 0xffe5b1;
  const amber = 0xffb451,
    rust = 0xba6146,
    coral = 0xf5754c;

  // Build in tile space. Shared indices keep the pale glaze continuous over
  // rounded edges. Split for the field renderer only after computing normals.
  const pos = [],
    rgb = [],
    indices = [];
  function point(x, y, z, c, k = 1) {
    const v = ink(c);
    rgb.push(v.r * k, v.g * k, v.b * k);
    return pos.push(x, y, z) / 3 - 1;
  }
  function quad(a, b, c, d) {
    indices.push(a, b, d, b, c, d);
  }
  function belt(a, b, n, closed = true) {
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const j = (i + 1) % n;
      quad(a + i, b + i, b + j, a + j);
    }
  }
  function cap(a, n, tip) {
    for (let i = 0; i < n; i++) indices.push(a + i, tip, a + ((i + 1) % n));
  }

  const north = warps.find((w) => tile(w.x, w.z) === 0x306);
  const south = warps.filter((w) => tile(w.x, w.z) === 0x207);
  const valid = (x, z) => x >= 0 && z >= 0 && x < width && z < height;
  const open = (x, z) => valid(x, z) && !solid(x, z);
  // Continue the cut just far enough for the stairs behind each threshold.
  // All three actual warp centres are at the same elevation as the puzzle.
  const passage = (x, z) =>
    open(x, z) ||
    (x === north.x && z < north.z && z >= north.z - 2) ||
    south.some((w) => x === w.x && z > w.z && z <= w.z + 2);
  const basin = (x, z) => valid(x, z) && tile(x, z) >= 0x280 && tile(x, z) <= 0x293;

  // Signed distance to the union of the actual tile footprints, positive in
  // bedrock. It drives both tread colour and the distribution of loose debris.
  function distance(x, z, inside, limit = 2) {
    const u = round(x),
      v = round(z),
      wet = inside(u, v);
    let d = limit * limit;
    for (let j = v - limit; j <= v + limit; j++)
      for (let i = u - limit; i <= u + limit; i++) {
        if (inside(i, j) !== wet) d = min(d, sq(max(0, abs(x - i) - 0.5)) + sq(max(0, abs(z - j) - 0.5)));
      }
    return (wet ? -1 : 1) * sqrt(d);
  }
  // Cut away the camera side only. In particular, keep the narrow column
  // below (3,13) and both sides of the little elbow at (13,9) in view.
  const lips = [];
  for (let j = 0; j < height; j++)
    for (let i = 0; i < width; i++) {
      if (!open(i, j) || open(i, j + 1)) continue;
      const left = i;
      while (open(i + 1, j) && !open(i + 1, j + 1)) i++;
      lips.push([left, i, j]);
    }
  function clearance(x, z) {
    let h = 3.6;
    for (const [left, right, j] of lips) {
      const v = z - j,
        side = max(left - x, x - right);
      if (v < -0.35 || v > 4 || side > 1.6) continue;
      h = min(h, 0.24 + 0.91 * max(0, v - 0.5) + 4.6 * max(0, 0.44 - v) + 3.3 * max(0, side - 0.39));
    }
    return h;
  }
  const warpZone = (x, z) =>
    warps.some((w) => abs(x - w.x) < 1.13 && (w === north ? w.z - z : z - w.z) > -0.57);
  function crest(x, z) {
    const rise = 1.28 + 0.32 * sin(1.12 * x + 0.61 * z) + 0.24 * cos(2.35 * z - 1.96 * x);
    return min(clearance(x, z), rise + 0.14 * sin(4.3 * x + 3.6 * z));
  }

  // Coarse sediment fans feed into fine, apricot sand. Very shallow folds
  // reflect the old tide, with a cool wet skirt down the sides of the cut.
  function sand(x, z, d) {
    const drift = sin(2.5 * z - 0.71 * x) + 0.72 * sin(x * 3.67 + 1.31 * z);
    const roll = sin(6.45 * z - 2.4 * x + drift * 1.37 + 0.4 * sin(7 * x));
    const fleck = cos(14 * x + 11 * z) * sin(23 * z - 7 * x);
    const run = d + 0.075 * drift + 0.056 * roll + 0.018 * fleck;
    const silt = mix(0x366272, 0xc2866b, 0.52 + 0.22 * drift + 0.19 * roll);
    const dry = mix(0xd48756, 0xffd992, 0.49 + 0.18 * drift + 0.11 * roll + 0.08 * fleck);
    const c = mix(silt, dry, smooth(run, 0.04, 0.69));
    c.lerp(ink(0x373655), 0.78 * (1 - smooth(d, -0.07, 0.21)));
    c.multiplyScalar(0.93 + 0.06 * fleck + 0.07 * roll + 0.05 * drift);
    for (const w of warps) {
      const depth = (w === north ? 1 : -1) * (z - w.z),
        u = x - w.x + 0.25 * depth;
      const light =
        bell(depth / 1.33) *
        (0.74 * bell(u / 0.69) + 0.31 * bell((u - 0.69) / 0.095) + 0.16 * bell((u + 0.55) / 0.14));
      c.add(dye(w === north ? 0x8aece9 : 0xffcc75, light));
    }
    return c;
  }

  // These are the three elevated, inaccessible pools in the cave tileset.
  // A rolled rim of precipitate hides the dark undercut around the water.
  const level = 0.54;
  function bed(x, z) {
    const d = distance(x, z, passage),
      wet = -distance(x, z, basin);
    const swell = sin(2.1 * x + 1.5 * z) + 0.79 * cos(2.9 * z - 1.45 * x);
    const ripple = sin(6.6 * x - 3.4 * z + 0.8 * swell) + 0.49 * cos(10.2 * z + 7 * x);
    const grit = sin(19 * x - 8 * z) * cos(14 * z + 3 * x);
    let y = 0,
      c;
    if (d < 0.035) {
      c = sand(x, z, -d);
      for (const w of south) {
        const v = z - w.z;
        if (abs(x - w.x) < 0.59 && v > 0.3 && v < 2.6) {
          y = -0.06 - 0.41 * min(1.7, v - 0.3);
          c = mix(slate, deep, v);
        }
      }
      if (z < north.z - 0.38 && abs(x - north.x) < 0.6) c = ink(deep);
    } else {
      const depth = d + 0.071 * ripple + 0.054 * swell;
      const roll = 0.17 * swell + 0.074 * ripple + 0.024 * grit;
      const outer = smooth(depth, 0.43, 1.82);
      y = min(
        clearance(x, z),
        lerp(0.72 * crest(x, z), 1.07 + roll, outer) * smooth(d, 0.038, 0.46) + 0.14 * outer * roll,
      );
      c = mix(slate, tide, 0.43 + 0.27 * swell + 0.18 * ripple);
      c.lerp(ink(celadon), 0.49 * bell((depth - 0.36) / 0.26));
      c.lerp(ink(indigo), 0.48 * outer);
      c.lerp(ink(deep), 0.84 * smooth(d, 1, 3.3));
      c.multiplyScalar(0.72 + 0.12 * swell + 0.079 * ripple + 0.068 * grit);
      if (wet > -0.58) {
        const r = wet + 0.066 * swell + 0.049 * ripple;
        const blend = smooth(r, -0.51, -0.026);
        y = lerp(y, level + (0.31 + 0.064 * ripple + 0.075 * swell) * (1 - smooth(r, 0.01, 0.32)), blend);
        const edge = mix(tide, celadon, 0.6 + 0.24 * swell + 0.15 * ripple);
        edge.lerp(ink(milk), 0.84 * bell((r - 0.13) / 0.09));
        c.lerp(edge, blend);
        if (r > 0.19) {
          const wave = sin(x * 8.1 + z * 4.9 + swell) + 0.83 * sin(z * 9 - 3 * x + 0.91 * ripple);
          // Deep spring eyes beneath the widest ripples. The submerged
          // calcite lip breaks on the side facing the shallow shelf.
          const eye = min(hypot((x - 15.2) * 0.77, z - 2.45), hypot((x - 17.48) * 0.84, z - 15.83));
          const shelf = eye + 0.069 * swell + 0.033 * ripple;
          const blue = mix(0x13346e, 0x0bc3b8, 0.12 + 0.84 * bell((r - 0.42) / 0.36) + 0.09 * swell);
          blue.lerp(ink(0x102355), 0.74 * (1 - smooth(shelf, 0.11, 0.83)));
          blue.lerp(ink(0x48dec5), 0.57 * bell((shelf - 0.76) / 0.14) * smooth(r, 0.41, 0.79));
          blue.add(dye(0x96ffee, 0.105 * bell(wave * 3.2) + 0.53 * bell((r - 0.36) / 0.083)));
          c.lerp(blue, smooth(r, 0.19, 0.34));
        }
      }
    }
    return point(x, y, z, c);
  }

  // Slightly irregular triangulation, tapering out into the dark behind the
  // back wall. No relief under the moving props, bicycle or walking poses.
  const density = 6,
    cols = (width + 2) * density,
    rows = (height + 3) * density;
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= cols; i++) {
      const x = (i + jitter(0.22)) / density - 1.5,
        z = (j + jitter(0.22)) / density - 2.5;
      const a = bed(x, z),
        b = a - cols - 1;
      if (i && j) {
        if (random() < 0.5) quad(b - 1, a - 1, a, b);
        else quad(a - 1, a, b, b - 1);
      }
    }

  // Trace one continuous wall with the floor on the right. Rounding the
  // bends before extruding the layers preserves one-tile push lanes.
  const edges = new Map();
  function side(x, z, u, v) {
    edges.set(x + 64 * z, [x, z, u, v]);
  }
  for (let z = -1; z <= height; z++)
    for (let x = 0; x < width; x++) {
      if (!passage(x, z)) continue;
      if (!passage(x, z - 1)) side(x, z, 1, 0);
      if (!passage(x + 1, z)) side(x + 1, z, 0, 1);
      if (!passage(x, z + 1)) side(x + 1, z + 1, -1, 0);
      if (!passage(x - 1, z)) side(x, z + 1, 0, -1);
    }
  const trace = [];
  let edge = edges.values().next().value;
  while (edge) {
    const [x, z, u, v] = edge;
    edges.delete(x + 64 * z);
    for (let i = 0; i < 9; i++) trace.push([x - 0.5 + (i * u) / 9, z - 0.5 + (i * v) / 9]);
    edge = edges.get(x + u + 64 * (z + v));
  }
  const n = trace.length;
  function curve(i, k) {
    let x = 0;
    for (let j = -3; j <= 3; j++) x += (4 - abs(j)) * trace[(i + j + n) % n][k];
    return x / 16;
  }
  const bank = trace.map((_, i) => {
    const x = curve(i, 0),
      z = curve(i, 1);
    const u = curve(i + 1, 0) - curve(i - 1, 0),
      v = curve(i + 1, 1) - curve(i - 1, 1);
    const l = hypot(u, v),
      nx = v / l,
      nz = -u / l;
    const wave = sin(x * 2.8 + z * 2.4) + 0.58 * cos(x * 4.5 - z * 6.1);
    const flute = cos(12 * x - 9 * z + 0.88 * wave) + 0.48 * sin(17 * z + 22 * x);
    const mouth = south.some((w) => abs(w.x - x) < 0.63 && z - w.z > 0.43);
    const high = mouth ? 0.26 : crest(x + 0.09 * nx, z + 0.09 * nz);
    return { x, z, nx, nz, wave, flute, high, mouth };
  });
  // A dark shale plinth under a slumped coat of flowstone. The fine bright
  // lines double back on themselves as they run over the older beds.
  const strata = [
    // height, setback, colour, exposure to vertical fluting
    [-0.22, 0.015, deep, 0.1],
    [0.027, -0.027, indigo, 0.15],
    [0.109, -0.046, slate, 0.24],
    [0.15, -0.017, 0x619094, 0.25],
    [0.167, 0.031, 0x304263, 0.4],
    [0.218, 0.025, 0x2c405d, 0.54],
    [0.347, 0.002, 0x447478, 0.83],
    [0.395, -0.014, 0x88b9a9, 0.87],
    [0.423, 0.067, 0xc5d8b6, 0.9],
    [0.443, 0.09, 0x33566b, 0.92],
    [0.508, 0.093, tide, 1],
    [0.63, 0.066, sea, 1],
    [0.683, 0.052, celadon, 1],
    [0.705, 0.059, milk, 1],
    [0.738, 0.099, 0x69b8ae, 1],
    [0.836, 0.085, 0x549da3, 0.93],
    [0.93, 0.067, 0x80caba, 0.82],
    [0.982, 0.118, celadon, 0.7],
    [1, 0.174, milk, 0.63],
    [0.965, 0.235, 0x77b3aa, 0.58],
    [0.858, 0.284, tide, 0.38],
    [0.19, 0.35, indigo, 0.05],
  ];
  for (let k = 0; k < strata.length; k++) {
    const [t, r, color, f] = strata[k],
      base = pos.length / 3;
    for (const { x, z, nx, nz, wave, flute, high, mouth } of bank) {
      const bend = sin(4.7 * z + 3.82 * x + 2 * t + wave);
      const offset = 0.079 + r + f * (0.027 * wave + 0.034 * flute + 0.012 * bend);
      const fold = (0.061 * wave + 0.042 * bend + 0.011 * flute) * sin(PI * t);
      let y = high * (t + fold);
      if (mouth) y -= 0.8 * (1 - smooth(t, 0, 0.86));
      const l =
        (0.82 + 0.114 * wave - 0.087 * flute + 0.078 * bend) *
        (1 - 0.43 * bell((x - north.x) / 0.6) * smooth(north.z - z, 0.28, 1));
      // Irregular ribbons of amber calcite through the green flowstone.
      const seam = sin(1.47 * x + 0.95 * z + 0.52 * wave) + 0.43 * bend;
      const glaze = mix(color, 0x15264c, 0.64 * (1 - smooth(t, 0.22, 0.68)));
      glaze.lerp(ink(0x48c6bb), 0.46 * bell((t - 0.15) / 0.055) * smooth(flute, -1, 0.68));
      glaze.lerp(
        ink(0xffca89),
        smooth(seam, 0.17, 1.28) * (0.78 * bell((t - 0.705) / 0.05) + 0.54 * bell((t - 0.98) / 0.09)),
      );
      point(x + nx * offset, y, z + nz * offset, glaze, l);
    }
    if (k) belt(base, base - n, n);
  }

  // Waterworn shale with an oblique break across its crown. Use the same
  // profile for thin loose plates and the great rafts above the tide line.
  function shale(x, y, z, w, h, d, turn, shade, top, n = 9) {
    const ca = cos(turn),
      sa = sin(turn),
      phase = between(0, tau);
    const lean = jitter(0.16),
      skirt = between(0.57, 0.83);
    const rings = [
      [-0.23, 0.85, shade, 0.49],
      [0.29, 1, shade, 0.73],
      [skirt, 0.962, shade, 0.96],
      [0.91, 0.866, top, 1],
      [1, 0.52, top, 1.05],
    ];
    const count = w < 0.104 ? 2 : w < 0.21 ? 3 : rings.length;
    let last;
    for (let k = 0; k < count; k++) {
      const [t, r, c, light] = rings[count === 2 ? k * 3 : count === 3 ? k * 2 : k];
      const a = pos.length / 3;
      for (let i = 0; i < n; i++) {
        const q = (i * tau) / n;
        const f = r * (0.94 + 0.092 * cos(3 * q + phase) + 0.06 * sin(5 * q - 0.72 * phase));
        const u = w * (f * cos(q) + lean * t),
          v = d * f * sin(q);
        const dip = 0.092 * sin(q + phase) + 0.045 * cos(3 * q - phase + t);
        point(
          x + ca * u - sa * v,
          y + h * (t + dip),
          z + sa * u + ca * v,
          c,
          light * (0.94 + 0.09 * sin(q * 3 - phase) + 0.11 * cos(q + turn)),
        );
      }
      if (k) belt(last, a, n);
      last = a;
    }
    cap(last, n, point(x + ca * w * lean, y + 1.018 * h, z + sa * w * lean, top));
  }

  // Calcite organ pipes. Narrow flutes fall from one ledge onto the next;
  // the undersides pick up the blue of the pools. Some form low rimstone
  // dams and others stand well above the cap of the principal wall.
  function column(x, y, z, w, d, h, tilt, turn, crown, spire = false) {
    const first = indices.length;
    const n = w < 0.18 ? 7 : w < 0.32 ? 10 : 16,
      petals = floor(n / 3);
    const profile = spire
      ? [
          [-0.09, 1, indigo],
          [0.08, 0.98, tide],
          [0.22, 0.69, sea],
          [0.34, 0.53, celadon],
          [0.69, 0.36, sea],
          [0.86, 0.23, celadon],
          [0.965, 0.14, crown],
        ]
      : [
          [-0.14, 0.8, indigo],
          [0.11, 1, slate],
          [0.23, 0.94, tide],
          [0.32, 0.9, sea],
          [0.39, 0.74, celadon],
          [0.415, 0.71, milk],
          [0.45, 0.72, tide],
          [0.56, 0.79, sea],
          [0.77, 0.77, celadon],
          [0.86, 0.72, sea],
          [0.957, 0.63, crown],
          [1, 0.43, crown],
        ];
    const phase = between(0, tau),
      ca = cos(turn),
      sa = sin(turn);
    let last;
    for (const [t, r, c] of profile) {
      const a = pos.length / 3;
      for (let i = 0; i < n; i++) {
        const q = (tau * i) / n,
          lobe = sin(q * petals + phase + 0.74 * t);
        const bulge = cos(q * 3 + phase) + 0.39 * cos(q * 5 - 0.8);
        const R = r * (0.95 + 0.126 * lobe + 0.09 * bulge);
        const u = w * (R * cos(q) + t * tilt),
          v = d * R * sin(q);
        const l = 0.74 + 0.19 * lobe + 0.077 * bulge + 0.09 * cos(q + turn) + 0.075 * t;
        point(
          x + u * ca - v * sa,
          y + h * (t + (0.054 * bulge + 0.043 * lobe) * r),
          z + v * ca + u * sa,
          c,
          l,
        );
      }
      if (last !== undefined) belt(last, a, n);
      last = a;
    }
    cap(last, n, point(x + tilt * ca * w, y + 1.027 * h, z + tilt * sa * w, crown));
    if (h < 0)
      for (let i = first; i < indices.length; i += 3)
        [indices[i], indices[i + 1]] = [indices[i + 1], indices[i]];
  }
  function chimney(x, z, size, h, turn) {
    const count = round(2 + size * 4);
    for (let i = 0; i < count; i++) {
      const q = turn + 2.4 * i,
        w = size * (i ? between(0.19, 0.39) : 0.62);
      const u = x + (i ? 0.58 * size * cos(q) : 0),
        v = z + (i ? 0.54 * size * sin(q) : 0);
      if (distance(u, v, passage, 1) < 1.17 * w) continue;
      const H = min(clearance(u, v) * 0.91, h * (i ? between(0.49, 0.91) : 1));
      column(
        u,
        0.028,
        v,
        w,
        w * between(0.68, 0.96),
        H,
        jitter(0.28),
        q,
        pick([celadon, milk, 0xb4e2c3]),
        i > 1 && i % 2 === 0,
      );
    }
  }

  // The broken middle ridge frames both solutions without putting a
  // stationary, boulder-sized shape beside a movable one.
  for (const [x, z, r, h, q] of [
    [2.19, 0.62, 1.03, 2.69, 0.5],
    [5.42, 0.42, 1.02, 2.59, -0.28],
    [6.67, 0.68, 0.65, 2.08, 1.2],
    [9.38, 0.29, 1.18, 2.96, 0.4],
    [10.49, 3.68, 0.84, 2.19, 0.33],
    [6.65, 5.99, 0.71, 1.87, 1.6],
    [1.63, 8.4, 1.08, 2.48, -0.56],
    [4.26, 8.52, 0.72, 1.97, 0.33],
    [9.92, 12.45, 1.26, 2.43, 0.2],
    [6.86, 14.31, 0.83, 2.2, 0.6],
    [1.66, 15.2, 0.98, 2.36, -0.22],
    [11.35, 5.42, 1.17, 2.67, 0.69],
    [13.64, 5.89, 0.7, 1.92, -0.13],
    [15.1, 8.83, 0.78, 1.82, 2.4],
    [17.46, 8.7, 1.14, 2.47, 1.73],
    [18.87, 11.4, 0.8, 1.94, -0.8],
    [13.11, 3.6, 1.03, 2.45, 0.53],
    [12.1, 16.64, 1.12, 2.23, -0.74],
  ])
    chimney(x, z, r, h, q);

  // Outcrops bed parallel to the cut. Bury the foot of the lowest shelf,
  // then vary the setback and the tilt of the fracture for each lamina.
  function roomForShelf(x, z, w, d, q) {
    for (let i = 0; i < 16; i++) {
      const u = 1.23 * w * cos((i * tau) / 16),
        v = 1.17 * d * sin((i * tau) / 16);
      if (distance(x + u * cos(q) - v * sin(q), z + v * cos(q) + u * sin(q), passage, 1) < -0.056)
        return false;
    }
    return true;
  }
  for (let i = 0; i < n; i += floor(between(5, 12))) {
    const { x, z, nx, nz, high } = bank[i];
    if (warpZone(x, z)) continue;
    const q = Math.atan2(nx, -nz) + jitter(0.22);
    const w = between(0.47, 0.93),
      d = between(0.25, 0.47);
    const u = x + d * 1.16 * nx,
      v = z + d * 1.16 * nz;
    const h = min(high * between(0.84, 1.19), clearance(u, v));
    if (h < 0.26 || !roomForShelf(u, v, w, d, q)) continue;
    const blue = pick([slate, 0x336774, 0x356178, 0x295369]);
    const glaze = pick([0x80b5ac, 0x529799, 0x628c98, celadon]);
    shale(u, 0, v, w, 0.76 * h, d, q, indigo, blue);
    shale(u, 0.57 * h, v, w * 1.05, 0.32 * h, d * 1.046, q, blue, glaze);
    if (random() < 0.58) shale(u, 0.836 * h, v, w * 0.81, 0.17 * h, d * 0.94, q - 0.13, tide, glaze);
  }

  // A tread is one cleaved flag with a shadowed riser, two mineral seams
  // and a worn nose. Chip the edge at different points on each step.
  function step(x, y, z, w, d, k, warm) {
    const scar = between(-0.79, 0.79),
      phase = between(0, tau);
    const face = warm ? 0x83545b : slate;
    const lip = warm ? 0xffd083 : milk;
    const top = warm ? 0xc28d70 : 0x76a4a1;
    const sections = [
      [-0.17, -0.03, deep],
      [-0.091, -0.016, indigo],
      [-0.068, 0.004, face],
      [-0.043, 0.008, face],
      [-0.033, 0.012, lip],
      [-0.012, 0.007, top],
      [0, -0.023, lip],
      [0.001, -0.052, top],
      [0.002, -d * 0.68, top],
      [0, -d - 0.045, face],
    ];
    let last;
    for (const [dy, dz, c] of sections) {
      const a = pos.length / 3;
      for (let i = 0; i <= 16; i++) {
        const r = (i - 8) / 8,
          cut = bell((r - scar) / 0.073);
        const bow = 0.016 * sin(6 * r + phase) + 0.011 * sin(12 * r + phase) - 0.042 * cut;
        const end = abs(r) ** 6;
        const intensity = 0.86 + 0.13 * sin(5 * r + phase + 3 * dz) - 0.29 * cut - 0.41 * end;
        point(
          x + w * r,
          y + dy - 0.017 * cut - 0.022 * end + 0.006 * sin(8 * r + phase),
          z + dz + bow - 0.034 * end,
          mix(deep, c, k),
          intensity,
        );
      }
      if (last !== undefined) belt(a, last, 17, false);
      last = a;
    }
  }
  for (const w of south) {
    for (let j = 0; j < 8; j++) {
      step(
        w.x,
        -0.061 - 0.085 * j,
        w.z + 0.595 + 0.224 * j,
        0.634 - 0.008 * j,
        0.224,
        1 - smooth(j, 2, 8),
        true,
      );
    }
    // Two sandstone cheeks catch the light above descending slate. The
    // inner edges stay outside the sweep of an actor on the threshold.
    for (const side of [-1, 1]) {
      for (let j = 0; j < 5; j++) {
        const x = w.x + side * (0.75 + 0.021 * j),
          z = w.z + 0.886 + 0.345 * j;
        const h = 0.265 + 0.067 * j + 0.042 * sin(j * 5 + side);
        shale(x, -0.17, z, 0.36, h + 0.1, 0.23, 1.52, indigo, tide);
        shale(x, h - 0.12, z, 0.32, 0.14, 0.205, 1.52, slate, j < 2 ? ivory : celadon);
      }
      column(w.x + 0.78 * side, 0, w.z + 0.83, 0.206, 0.213, 0.62, 0.12 * side, 0, milk, true);
      column(w.x + 0.98 * side, 0, w.z + 0.763, 0.15, 0.16, 0.375, -0.18 * side, 0, ivory, true);
    }
  }
  for (let j = 0; j < 6; j++)
    step(north.x, 0.078 + 0.111 * j, north.z - 0.391 - 0.226 * j, 0.655, 0.226, 1 - smooth(j, 1, 6), false);

  // Carve a horseshoe through the north wall. Sweep the lining forward
  // from the throat, roll it out over the lintel and back into the roof.
  // The vault recedes overhead so the leading steps remain visible.
  {
    const { x, z } = north,
      m = 42;
    let last;
    for (const [radius, h, push, c] of [
      [0.48, 1.28, -1.73, deep],
      [0.55, 1.43, -1.19, 0x182541],
      [0.67, 1.58, -0.54, indigo],
      [0.708, 1.67, -0.211, 0x316779],
      [0.754, 1.75, -0.135, sea],
      [0.795, 1.82, -0.122, milk],
      [0.824, 1.89, -0.083, 0x668f91],
      [0.915, 1.94, -0.091, slate],
      [1.013, 2.057, -0.035, tide],
      [1.135, 2.24, -0.059, celadon],
      [1.21, 2.37, -0.12, 0xb5e4c8],
      [1.29, 2.41, -0.28, sea],
      [1.414, 2.35, -0.509, tide],
      [1.48, 1.93, -0.94, slate],
      [1.54, 0.66, -1.71, indigo],
    ]) {
      const a = pos.length / 3;
      for (let i = 0; i <= m; i++) {
        const q = PI * (i / m - 0.5),
          u = sin(q),
          v = cos(q);
        const slit = sin(q * 13 + 0.4 * h) + 0.65 * sin(q * 29 - 0.36 * h);
        const lobe = 0.084 * sin(6 * q + h) + 0.048 * slit;
        const R = radius + lobe * 0.54;
        const Y = -0.16 + (h + 0.16) * v ** 0.73 + 0.054 * slit * v;
        point(
          x + R * u - 0.073 * v,
          Y,
          z + push - 0.459 * v + 0.069 * slit + 0.31 * u * u,
          c,
          (0.81 + 0.11 * slit + 0.16 * v + 0.081 * u) * (1 - 0.31 * bell((u + 0.37) / 0.11)),
        );
      }
      if (last === undefined) {
        const back = point(x, 0.46, z - 1.78, deep);
        for (let i = 0; i < m; i++) indices.push(back, a + i + 1, a + i);
      } else belt(a, last, m + 1, false);
      last = a;
    }
    for (const s of [-1, 1]) {
      column(x + s * 0.988, -0.02, z + 0.08, 0.388, 0.396, s < 0 ? 1.95 : 1.69, 0.13 * s, 0, milk);
      column(x + s * 1.32, 0, z + 0.07, 0.31, 0.364, 1.34, -0.24 * s, 0.1, celadon);
      column(x + s * 0.872, 0, z + 0.235, 0.193, 0.209, 0.972, -0.23 * s, 0, milk, true);
      shale(x + s * 1.07, 0.032, z + 0.19, 0.46, 0.247, 0.29, 0.03, slate, celadon);
    }
    for (let i = 0; i < 15; i++) {
      const q = between(-0.72, 0.72),
        r = between(0.036, 0.093);
      const y = 1.82 * cos(q) ** 0.73 + 0.09;
      column(
        x + 0.81 * sin(q),
        y,
        z - 0.56 + 0.48 * sq(sin(q)),
        r,
        r,
        -between(0.21, 0.46),
        jitter(0.36),
        0,
        milk,
        true,
      );
    }
  }

  // The flood split at the central buttress. Draw the receding wash as
  // broken pairs of ribbons, with little runs of shell grit on the inside
  // of each curve. All of the inlaid marks are flush with the sand.
  function flake(x, y, z, w, d, q, c) {
    const a = pos.length / 3,
      ca = cos(q),
      sa = sin(q);
    for (let i = 0; i < 6; i++) {
      const t = (tau * i) / 6,
        u = w * cos(t) * between(0.74, 1.14),
        v = d * sin(t) * between(0.68, 1.17);
      point(x + u * ca - v * sa, y, z + u * sa + v * ca, c, 0.85 + 0.24 * cos(t + q));
    }
    cap(a, 6, point(x + w * ca * 0.23, y + 0.005, z + w * sa * 0.23, c, 1.1));
  }
  const washLines = [
    [
      [2.62, 2.77],
      [3.31, 2.01],
      [4, 1.75],
      [5.2, 1.93],
      [5.88, 1.8],
      [7.17, 1.91],
    ],
    [
      [4.44, 3.31],
      [5.69, 3.04],
      [6.55, 3.23],
      [7.33, 3.9],
      [7.8, 4.73],
      [8.02, 5.65],
    ],
    [
      [7.61, 2.06],
      [8.59, 2.33],
      [9.06, 3.16],
      [9.17, 4.12],
      [8.98, 5.32],
      [9.44, 6.38],
    ],
    [
      [7.72, 6.17],
      [8.07, 6.94],
      [7.69, 7.76],
      [6.83, 7.92],
      [6.18, 7.86],
      [5.74, 8.64],
    ],
    [
      [5.79, 10.78],
      [6.79, 10.55],
      [7.71, 9.48],
      [8.28, 8.87],
      [9.68, 8.25],
      [10.8, 8.36],
    ],
    [
      [9.58, 6.48],
      [10.26, 6.98],
      [11.6, 6.89],
      [12.73, 6.79],
      [13.31, 7.36],
    ],
    [
      [12.13, 7.76],
      [12.7, 8.71],
      [13.09, 9.6],
      [13.96, 10.16],
      [15.22, 9.99],
      [16.5, 9.8],
    ],
    [
      [14.65, 12.25],
      [13.77, 11.97],
      [13.37, 11.72],
      [12.85, 10.73],
    ],
    [
      [15.35, 11.95],
      [16.27, 11.63],
      [16.88, 10.57],
      [17.32, 10.17],
    ],
    [
      [16.23, 12.39],
      [16.98, 12.04],
      [17.31, 11.26],
    ],
    [
      [2.81, 10.22],
      [3.62, 9.92],
      [4.69, 10.02],
      [5.65, 9.8],
      [6.24, 8.95],
    ],
    [
      [6.85, 11.29],
      [5.68, 11.1],
      [4.72, 11.39],
      [4.06, 12.2],
      [3.9, 13.06],
      [3.36, 13.63],
    ],
    [
      [2.73, 12.19],
      [3.1, 12.82],
      [2.81, 14.12],
      [2.97, 15.86],
      [3.68, 16.52],
      [4.46, 16.47],
    ],
    [
      [3.06, 17.31],
      [4.25, 17.06],
      [5.73, 17.18],
      [6.67, 17.05],
    ],
    [
      [4.22, 15.77],
      [5.28, 16.15],
      [6.24, 16.01],
      [7.2, 15.84],
      [8.17, 16.06],
    ],
    [
      [7.1, 16.65],
      [8.3, 16.85],
      [9.05, 16.55],
      [9.3, 15.95],
    ],
  ];
  for (const line of washLines) {
    const spline = new T.CatmullRomCurve3(line.map(([x, z]) => new T.Vector3(x, 0, z)));
    const samples = spline.getSpacedPoints(ceil(spline.getLength() * 11));
    const phase = random() * tau;
    for (let k = 0; k < 2; k++) {
      let last;
      for (let i = 0; i < samples.length; i++) {
        const { x, z } = samples[i],
          a = samples[max(0, i - 1)],
          b = samples[min(i + 1, samples.length - 1)];
        const q = Math.atan2(b.z - a.z, b.x - a.x);
        const shift = k * (0.104 + 0.038 * sin(0.36 * i)) + 0.012 * sin(i * 1.3 + phase);
        const u = x - sin(q) * shift,
          v = z + cos(q) * shift;
        const d = -distance(u, v, passage, 1);
        const f = sin((PI * (i + 0.5)) / samples.length) ** 0.48;
        const w = f * (k ? 0.017 : 0.041) * (0.77 + 0.38 * cos(0.47 * i + phase) + jitter(0.146));
        if (d < 0.08 || (k && sin(0.28 * i + phase) < -0.42)) {
          last = undefined;
          continue;
        }
        const p = pos.length / 3,
          c = sand(u, v, d);
        for (const [s, h, tone] of [
          [-1, 0.003, c],
          [-0.32, 0.005, mix(c, 0x804449, 0.53)],
          [0.17, 0.006, mix(c, ivory, 0.68)],
          [1, 0.003, c],
        ]) {
          point(u - sin(q) * w * s, h + 0.002 * k, v + cos(q) * w * s, tone);
        }
        if (last !== undefined) belt(p, last, 4, false);
        last = p;
        if (!k && random() < 0.37) {
          const r = between(0.012, 0.06),
            m = between(0.04, 0.17);
          flake(
            u + sin(q) * m,
            0.01,
            v - cos(q) * m,
            r,
            0.45 * r,
            q + jitter(0.35),
            pick([0xc88b69, 0xe6a36d, 0xffe3a8, 0xaf7561]),
          );
        }
      }
    }
  }
  // Small schools of flat spalls in the interior. Exposed plates are
  // confined to the margins, even after the six live events have moved.
  const chips = [0xac7462, 0xc58360, 0xf1bd81, 0xffdc97, 0xe7a265, 0xa77158];
  for (let j = 0; j < height; j++)
    for (let i = 0; i < width; i++) {
      if (!open(i, j)) continue;
      for (let k = 0; k < 4; k++) {
        const u = i + jitter(0.48),
          v = j + jitter(0.48),
          q = 0.28 * sin(2 * u + v) + jitter(0.59);
        const d = -distance(u, v, open, 1);
        if (d > 0.36 && random() < 0.59) continue;
        const r = (0.045 + 0.116 * random() ** 2) * (d > 0.35 ? 0.69 : 1);
        for (let l = 0; l < 4; l++) {
          const x = u + jitter(0.21),
            z = v + jitter(0.14);
          if (distance(x, z, open, 1) > -0.038) continue;
          const w = l ? r * between(0.14, 0.58) : r;
          const c = pick(chips);
          flake(x, 0.004 + l * 0.002, z, w, w * between(0.31, 0.72), q + jitter(0.27), c);
        }
      }
    }
  const rubbleStart = pos.length;
  for (let i = 0; i < n; i += floor(between(2, 7))) {
    const { x, z, nx, nz } = bank[i];
    if (warpZone(x, z)) continue;
    const q = Math.atan2(nx, -nz),
      reach = between(0.073, 0.22);
    for (let j = 0; j < 4; j++) {
      const offset = j ? between(0.07, reach * 1.87) : 0.072;
      const along = jitter(0.197);
      const u = x - nx * offset - nz * along,
        v = z - nz * offset + nx * along;
      const edge = -distance(u, v, passage, 1);
      if (edge < 0.006 || edge > 0.37) continue;
      const w = j ? between(0.027, 0.104) : between(0.087, 0.214);
      const h = min(w * between(0.34, 0.77), max(0.014, 0.093 - 0.74 * edge));
      const hue = pick([slate, 0x78978c, 0x568482, 0xa87564, 0xcb9165, 0x938071]);
      shale(
        u,
        -0.007,
        v,
        w,
        h,
        0.64 * w,
        q + jitter(0.54),
        mix(indigo, hue, 0.39),
        mix(hue, ivory, random() * 0.44),
        6,
      );
    }
  }
  // Bury the inward-facing tips under the moving boulder's lower bevel.
  for (let i = rubbleStart; i < pos.length; i += 3) {
    const d = distance(pos[i], pos[i + 2], open, 1);
    if (pos[i + 1] > 0) pos[i + 1] *= 0.25 + 0.75 * smooth(d, -0.079, 0.022);
  }

  // Split shelves rising out of the darker cap rock. Reduce the saturation
  // as the strata disappear into the roof. Keep all three basins intact.
  for (let z = -2.2; z < height + 0.6; z += 0.94)
    for (let x = -1.25; x < width + 0.5; x += 1.02) {
      const u = x + jitter(0.33),
        v = z + jitter(0.34);
      const d = distance(u, v, passage),
        water = distance(u, v, basin);
      if (d < 0.72 || water < -0.065 || warpZone(u, v)) continue;
      const w = min(between(0.74, 1.29), 0.731 * d, 0.4 + water * 0.82),
        b = w * between(0.42, 0.77);
      const q = -0.31 + 0.36 * cos(u * 0.8 + v * 0.39) + jitter(0.22);
      const h = min(clearance(u, v) * 0.86, between(1.02, 1.62) + 0.25 * cos(1.51 * u - 0.93 * v));
      const crown = mix(0x609c96, 0x1c3357, 0.17 + 0.26 * d + jitter(0.36));
      const face = mix(0x376476, 0x141d3d, 0.29 * d + jitter(0.25));
      const phase = random() * tau,
        dip = jitter(0.21);
      const layers = [
        [0.23, 1, deep],
        [0.77, 0.94, face],
        [0.88, 0.95, mix(face, crown, 0.36)],
        [0.939, 0.86, crown],
        [1.013, 0.47, mix(crown, slate, 0.46)],
      ];
      let last;
      for (const [t, r, c] of layers) {
        const start = pos.length / 3;
        for (let i = 0; i < 8; i++) {
          const a = (tau * i) / 8,
            cut = 0.16 * sin(3 * a + phase) + 0.088 * cos(5 * a - phase);
          const bx = w * (cos(a) * r * (1 + cut) + 0.16 * (t - 1));
          const bz = b * sin(a) * r * (1 + cut);
          const tilt = bx * dip + 0.065 * sin(3 * a + phase) + 0.089 * cos(a + phase);
          point(
            u + bx * cos(q) - bz * sin(q),
            (t + tilt * r) * h,
            v + bx * sin(q) + bz * cos(q),
            mix(
              c,
              0x88d9cc,
              0.37 *
                bell((water - 0.21) / 0.68) *
                bell((t - 0.939) / 0.033) *
                (0.5 + 0.5 * cos(3 * a + phase)),
            ),
            0.8 + 0.24 * cos(a + q) + 0.18 * sin(2 * a + phase),
          );
        }
        if (last !== undefined) belt(last, start, 8);
        last = start;
      }
      cap(last, 8, point(u, h, v, crown, 0.86));
    }
  // Crown of the northern siphon, where the passage disappears through
  // the back wall. The two lower piers stand clear of the vault opening.
  for (const s of [-1, 1]) {
    const x = north.x + s * 0.83;
    shale(x, 0.44, north.z - 1.92, 1.23, 1.76, 0.91, s * 0.19, indigo, slate, 12);
    shale(x, 1.97, north.z - 1.89, 1.17, 0.47, 0.81, s * 0.19, slate, tide, 12);
    if (s < 0) chimney(x - 0.5, north.z - 1.77, 0.91, 3.54, 0.64);
  }

  // Thin water glints. The flat centres take the reflected light and the
  // arcs stop before the raised rim; the terraces never become a surf lane.
  function ripples(x, z, w, q) {
    for (let j = 0; j < 3; j++) {
      const r = w * (0.5 + 0.31 * j);
      const a = q + PI * (j % 2),
        count = 15;
      let last;
      for (let i = 0; i <= count; i++) {
        const t = i / count,
          angle = a + (t - 0.5) * 2.83;
        const u = x + r * cos(angle),
          v = z + 0.56 * r * sin(angle);
        if (distance(u, v, basin, 1) > -0.49) {
          last = undefined;
          continue;
        }
        const s = (0.016 + 0.019 * w) * sin(PI * (0.018 + 0.964 * t)) ** 0.73;
        const p = point(u, level + 0.009 + 0.003 * j, v, 0x62e1dc);
        point(u + s * cos(angle), level + 0.012 + 0.003 * j, v + 0.83 * s * sin(angle), 0xcaffee);
        if (last !== undefined) quad(last, p, p + 1, last + 1);
        last = p;
      }
    }
  }
  for (const [x, z, w, q] of [
    [1.29, 5.4, 0.53, 0.85],
    [15.2, 2.45, 0.76, 1.3],
    [17.35, 4.79, 0.41, 0.34],
    [17.48, 15.83, 0.89, 1.67],
    [15.54, 17, 0.61, -1.42],
  ])
    ripples(x, z, w, q);
  for (let i = 0; i < 260; i++) {
    const x = random() * width,
      z = random() * height;
    if (distance(x, z, basin, 1) > -0.52) continue;
    for (let j = 0; j < 5; j++) {
      const w = between(0.028, 0.194);
      flake(
        x + jitter(0.29),
        level + 0.006,
        z + jitter(0.21),
        w,
        0.011 + jitter(0.005),
        -0.13 + jitter(0.12),
        pick([0x55cccf, 0xa2f5dc, 0x2fb1cd]),
      );
    }
  }

  // Find the surface beneath each colony before adding any of them. Sample
  // the actual upper triangle so even a small frond roots in the stone.
  const faces = new Map();
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i] * 3,
      b = indices[i + 1] * 3,
      c = indices[i + 2] * 3;
    const x = pos[a],
      z = pos[a + 2],
      u = pos[b],
      v = pos[b + 2],
      s = pos[c],
      t = pos[c + 2];
    if ((u - x) * (t - z) >= (s - x) * (v - z) || max(pos[a + 1], pos[b + 1], pos[c + 1]) < 0.08) continue;
    for (let r = floor(min(z, v, t)); r <= floor(max(z, v, t)); r++)
      for (let j = floor(min(x, u, s)); j <= floor(max(x, u, s)); j++) {
        const key = j + r * 64;
        if (!faces.has(key)) faces.set(key, []);
        faces.get(key).push(i);
      }
  }
  function surface(x, z) {
    let y = 0;
    for (const i of faces.get(floor(x) + 64 * floor(z)) ?? []) {
      const a = indices[i] * 3,
        b = indices[i + 1] * 3,
        c = indices[i + 2] * 3;
      const u = pos[b] - pos[a],
        v = pos[b + 2] - pos[a + 2],
        s = pos[c] - pos[a],
        t = pos[c + 2] - pos[a + 2];
      const dx = x - pos[a],
        dz = z - pos[a + 2],
        den = u * t - v * s;
      const p = (dx * t - dz * s) / den,
        q = (dz * u - dx * v) / den;
      if (p >= 0 && q >= 0 && p + q <= 1)
        y = max(y, (1 - p - q) * pos[a + 1] + p * pos[b + 1] + q * pos[c + 1]);
    }
    return y;
  }

  // Ribbed shells weathering out of the reef. Incline the spiral plane
  // towards the camera, then roll each whorl out into a flared opening.
  function ammonite(x, z, r, yaw, lean, turn) {
    const y = surface(x, z) + 0.23 * r;
    const ca = cos(yaw),
      sa = sin(yaw),
      ct = cos(lean),
      st = sin(lean);
    const m = 10,
      sweep = 4.54 * PI;
    let last;
    function shellPoint(a, b, h, c, k) {
      const v = ct * h - st * b;
      return point(x + a * ca + v * sa, y + ct * b + st * h, z - a * sa + v * ca, c, k);
    }
    const end = 122;
    for (let i = 0; i <= end + 3; i++) {
      const t = min(end, i) / end;
      const angle = turn + sweep * (t - 1),
        A = cos(angle),
        B = sin(angle);
      const R = 0.718 * r * exp(0.173 * sweep * (t - 1)),
        rib = 0.5 + 0.5 * cos(i * PI * 0.5);
      const outer = R * 0.49 * (1 + 0.068 * rib + 0.112 * smooth(t, 0.94, 1));
      const roll = i <= end ? outer : outer * [0.91, 0.71, 0.39][i - end - 1];
      const recess = i <= end ? 0 : outer * [0.036, -0.14, -0.32][i - end - 1];
      const a = pos.length / 3;
      for (let j = 0; j < m; j++) {
        const q = (tau * j) / m,
          b = R + roll * cos(q);
        const k = 0.66 + 0.29 * rib + 0.14 * sin(q);
        const tone = mix(0xb05b3e, 0xffd58e, 0.39 + (0.38 * R) / r + 0.28 * cos(q));
        tone.lerp(ink(ivory), 0.52 * bell((cos(q) - 0.31) / 0.21));
        if (i >= end - 1) tone.copy(ink([ivory, ivory, amber, rust, indigo][i - end + 1]));
        shellPoint(b * A - recess * B, b * B + recess * A, 0.92 * roll * sin(q), tone, k);
      }
      if (last !== undefined) belt(last, a, m);
      last = a;
    }
    const f = 0.718 * r;
    const center = shellPoint(
      f * (cos(turn) + 0.19 * sin(turn)),
      f * (sin(turn) - 0.19 * cos(turn)),
      0,
      deep,
      1,
    );
    for (let i = 0; i < m; i++) indices.push(last + i, last + ((i + 1) % m), center);
  }
  ammonite(5.88, 1.12, 0.56, 0.14, 0.48, 1.04);
  ammonite(11.81, 6.15, 0.69, -0.23, 0.59, 2.52);
  ammonite(4.4, 9.13, 0.58, 0.16, 0.47, 0.78);
  ammonite(8.24, 15.12, 0.43, -0.29, 0.62, 2.05);

  // Branching fans, folded ribbon kelp and the small gold cups rooted
  // in the seams above the high-water stain.
  function fan(x, y, z, h, yaw) {
    const ca = cos(yaw),
      sa = sin(yaw);
    function shoot(u, v, lean, length, w, depth) {
      let last;
      const side = lean + jitter(0.39);
      const segments = depth ? 3 : 2;
      for (let j = 0; j <= segments; j++) {
        const t = j / segments;
        const dx = u + length * (lean * t + (side - lean) * t * t * 0.5);
        const a = pos.length / 3,
          r = w * (1.04 - 0.35 * t);
        const shade = mix(0x8e3450, coral, 0.29 + 0.68 * v + 0.39 * length * t);
        if (j === segments && !depth) shade.copy(ink(0xffbc67));
        for (let i = 0; i < 5; i++) {
          const q = (tau * i) / 5,
            b = dx + r * cos(q),
            f = 0.083 * sin(dx * 7) + r * sin(q);
          point(
            x + h * (b * ca - f * sa),
            y + h * (v + length * t),
            z + h * (b * sa + f * ca),
            shade,
            0.87 + 0.24 * cos(q),
          );
        }
        if (last !== undefined) belt(last, a, 5);
        last = a;
      }
      const end = u + length * (lean + side) * 0.5,
        top = v + length;
      const px = x + h * (end * ca - 0.083 * sin(end * 7) * sa),
        pz = z + h * (end * sa + 0.083 * sin(end * 7) * ca);
      cap(last, 5, point(px, y + h * (top + 0.68 * w), pz, depth ? coral : ivory));
      if (!depth) return;
      for (const s of [-1, 1]) {
        shoot(
          end,
          top - 0.44 * w,
          side * 0.57 + s * between(0.38, 0.96),
          length * between(0.64, 0.88),
          w * 0.71,
          depth - 1,
        );
      }
    }
    shoot(0, 0, jitter(0.24), 0.355, 0.082, 3);
    for (const s of [-1, 1]) shoot(0, 0.113, s * 1.37, 0.25, 0.064, 2);
  }

  function kelp(x, y, z, h, q) {
    const ca = cos(q),
      sa = sin(q);
    const tip = pick([0x73d29d, 0xb5dd78, 0x9ae1a3, 0x6ac8b5]);
    const reach = min(between(0.39, 0.91), (0.88 * distance(x, z, passage, 1)) / h),
      curl = jitter(0.33);
    let last;
    for (let i = 0; i <= 5; i++) {
      const t = i / 5,
        a = pos.length / 3;
      const w = h * (0.016 + 0.174 * sin(PI * t) ** 0.7);
      const u = h * reach * t * t,
        v = curl * h * sin(PI * t);
      for (const s of [-1, 0, 1]) {
        const b = u + (s === 0 ? -0.41 * w : 0),
          f = v + s * w;
        point(
          x + b * ca - f * sa,
          y + h * (t - 0.42 * reach * t ** 4),
          z + b * sa + f * ca,
          mix(0x124862, tip, t * t),
          s === 0 ? 1.05 : 0.71,
        );
      }
      if (last !== undefined) belt(a, last, 3, false);
      last = a;
    }
  }
  function cup(x, y, z, h, w, q) {
    let last;
    for (const [t, r, c] of [
      [0, 0.81, rust],
      [0.72, 1, coral],
      [1, 1.17, amber],
      [1.03, 0.76, ivory],
      [0.78, 0.63, 0x9a4651],
    ]) {
      const a = pos.length / 3;
      for (let j = 0; j < 7; j++) {
        const k = (tau * j) / 7;
        point(
          x + t * h * 0.29 * cos(q) + r * w * cos(k),
          y + h * t - 0.27 * r * w * sin(k),
          z + t * h * 0.29 * sin(q) + r * w * sin(k),
          c,
          0.89 + 0.17 * sin(k),
        );
      }
      if (last !== undefined) belt(last, a, 7);
      last = a;
    }
    cap(last, 7, point(x + h * 0.2 * cos(q), y + 0.67 * h, z + h * 0.2 * sin(q), indigo));
  }
  function reef(x, z, h, q, red) {
    const y = surface(x, z);
    if (y < 0.13) return;
    if (red) fan(x, y - 0.063, z, h, q);
    for (let i = 0; i < 11; i++) {
      const a = 2.4 * i,
        f = between(0.09, 0.36) * h;
      const u = x + f * cos(a),
        v = z + f * sin(a);
      if (distance(u, v, passage, 1) < 0.17) continue;
      const b = surface(u, v);
      if (b < 0.11) continue;
      const l = h * between(0.53, 0.98);
      kelp(u, b - 0.05, v, l, a + jitter(0.34));
      if (i % 2 === 0) cup(u, b - 0.031, v, l * 0.45, h * between(0.056, 0.091), a);
    }
  }
  for (const [x, z, s, q, red] of [
    [2.42, 1.14, 0.86, 0.42, 1],
    [3.1, 0.27, 0.57, -0.21, 0],
    [5.34, 1.16, 0.6, -0.27, 0],
    [7.18, 0.75, 0.82, -0.23, 1],
    [9.34, 0.8, 0.76, 0.38, 0],
    [9.92, 2.81, 0.72, -0.45, 1],
    [5.38, 4.54, 0.53, 0.03, 0],
    [6.73, 5.7, 0.72, 0.39, 1],
    [8.24, 9.91, 0.54, 0.07, 0],
    [2.26, 8.99, 0.82, 0.26, 1],
    [3.89, 9.15, 0.6, -0.32, 0],
    [5.62, 7.54, 0.75, -0.46, 1],
    [10.53, 5.94, 0.77, 0.37, 0],
    [12.74, 5.96, 0.69, -0.29, 1],
    [14.25, 7.93, 0.54, -0.42, 0],
    [15.27, 9.08, 0.8, 0.41, 0],
    [16.92, 8.95, 0.89, -0.15, 1],
    [18.29, 10.9, 0.68, -0.4, 0],
    [16.42, 13.31, 0.55, 0.24, 0],
    [13.41, 13.75, 0.61, -0.28, 1],
    [11.79, 10.94, 0.9, 0.51, 1],
    [9.49, 11.34, 0.59, 0.1, 0],
    [6.45, 13.67, 0.72, 0.54, 1],
    [5.36, 14.96, 0.6, -0.22, 0],
    [2.06, 13.19, 0.57, 0.61, 0],
    [1.79, 15.08, 0.8, 0.56, 1],
    [8.94, 14.99, 0.68, 0.27, 0],
    [10.36, 16, 0.76, -0.43, 1],
    [5.57, 18.48, 0.57, -0.33, 0],
    [8.53, 18.41, 0.59, 0.03, 1],
    [13.78, 3.86, 0.83, 0.47, 1],
    [15.02, 4.75, 0.67, 0.37, 0],
    [12.26, 16.84, 0.78, -0.17, 0],
  ])
    reef(x, z, s, q, red);

  // Show the last unbroken flags at the two drops. Their bevels are below
  // shoe height. Fold the calcite back over the walls of the stairwell.
  for (const w of south) {
    let prev;
    for (const [v, y, c] of [
      [0.443, -0.098, indigo],
      [0.436, -0.02, 0xab6a57],
      [0.42, 0.008, ivory],
      [0.376, 0.013, 0xe5b674],
      [0.276, 0.009, 0xe9b574],
      [0.154, 0.003, 0xd7975d],
    ]) {
      const a = pos.length / 3;
      for (let i = -10; i <= 10; i++) {
        const t = i / 10;
        const line = 0.022 * sin(8 * t) + 0.017 * cos(23 * t) + 0.077 * t * t;
        const crack = bell((t - 0.39) / 0.09) + bell((t + 0.59) / 0.08);
        point(
          w.x + 0.56 * t,
          y - 0.009 * crack,
          w.z + v + line - 0.032 * crack,
          c,
          1 - 0.56 * crack - 0.37 * t * t,
        );
      }
      if (prev !== undefined) belt(a, prev, 21, false);
      prev = a;
    }
    for (const s of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const x = w.x + s * (0.773 + 0.047 * i),
          z = w.z + 0.979 + 0.416 * i;
        const h = 0.45 + 0.118 * i;
        shale(x, -0.031, z, 0.45, h, 0.256, 1.52, indigo, slate);
        shale(x, h - 0.054, z, 0.39, 0.118, 0.221, 1.49, tide, i ? celadon : ivory);
      }
    }
  }
  // Broken fans of nacre in the lee of the steps and the big fault bends.
  function scallop(x, z, r, q) {
    const hinge = point(x, 0.003, z, rust);
    let last;
    for (let k = 0; k < 3; k++) {
      const t = [0.62, 0.978, 1][k],
        a = pos.length / 3;
      for (let i = 0; i <= 16; i++) {
        const b = (i - 8) * 0.129,
          f = 1 - 0.16 * (i / 8 - 1) ** 2;
        const radius = r * t * f * (i % 2 ? 0.94 : 1);
        const h = r * (0.142 * sin(PI * t) + 0.047 * (i % 2 === 0) * t) * f;
        point(
          x + radius * cos(q + b),
          0.006 + h,
          z + radius * sin(q + b),
          [0xffbb88, ivory, 0xc48970][k],
          i % 2 ? 0.66 : 1.02,
        );
      }
      if (k) belt(a, last, 17, false);
      else for (let i = 0; i < 16; i++) indices.push(hinge, a + i + 1, a + i);
      last = a;
    }
  }
  for (const [x, z, q] of [
    [3.16, 3.17, 0.34],
    [8.91, 1.76, 0.93],
    [7.88, 5.32, 1.18],
    [6.42, 8.09, -0.27],
    [10.39, 6.89, 2.24],
    [16.53, 10.04, -1.11],
    [14.27, 12.15, 2.51],
    [2.86, 10.35, 0.4],
    [5.57, 11.22, -0.51],
    [4.24, 16.03, 0.38],
    [8.35, 16.97, 1.07],
  ]) {
    scallop(x, z, 0.163, q);
    scallop(x + 0.183, z - 0.084, 0.113, q + 1.21);
  }

  // A second, receding fold across the crown of the arch. Keep its centre
  // broken so the opening reads against shadow, even in the tall phone view.
  for (let i = 0; i < 12; i++) {
    const t = i / 11,
      u = north.x - 1.52 + 3.03 * t;
    const v = north.z - 1.48 + 0.19 * cos(7.6 * t);
    const h = 0.81 + 0.27 * cos(9 * t) + 0.27 * sin(6 * t) + jitter(0.14);
    column(u, 1.81, v, 0.27, 0.36, h, 0.28 * cos(6 * t), 0.36, pick([sea, tide, celadon]), i % 3 === 2);
  }

  // Thin flint and malachite seams, with quartz points caught in the
  // cleavages. Lay each fleck along the local slope of the upper surface.
  for (let j = 0; j < 640; j++) {
    const x = between(-0.72, width),
      z = between(-0.43, height);
    if (distance(x, z, passage, 1) < 0.47 || distance(x, z, basin, 1) < 0.02) continue;
    const q = -0.25 + 0.49 * sin(z * 1.41 - x * 0.7) + jitter(0.46);
    const c = pick([0x678f9b, 0x32687b, 0x36737a, 0x152847, 0x80b4aa]);
    for (let i = 0; i < 3; i++) {
      const u = x + jitter(0.17),
        v = z + jitter(0.092),
        y = surface(u, v);
      const w = between(0.039, 0.21),
        d = w * between(0.09, 0.24);
      const dx = surface(u + w * cos(q), v + w * sin(q)) - y;
      const dz = surface(u - d * sin(q), v + d * cos(q)) - y;
      if (y < 0.2 || abs(dx) > 0.68 * w || abs(dz) > d) continue;
      if (abs(surface(u - w * cos(q), v - w * sin(q)) - y + dx) > 0.024) continue;
      const a = pos.length / 3;
      for (const [s, t] of [
        [-1, 0],
        [-0.28, 1],
        [0.85, 0.45],
        [1, 0],
        [0.18, -1],
      ]) {
        point(
          u + s * w * cos(q) - t * d * sin(q),
          y + 0.009 + dx * s + dz * t,
          v + s * w * sin(q) + t * d * cos(q),
          c,
          0.65 + 0.3 * s,
        );
      }
      for (let k = 1; k < 4; k++) indices.push(a, a + k, a + k + 1);
    }
  }

  // Continue the dark shale across the foot of the eastern cut where
  // the tunnel passes under the lip of the pool.
  for (const w of south) {
    if (!basin(w.x + 1, w.z + 2)) continue;
    shale(w.x - 0.1, 0.26, w.z + 2.83, 0.98, 0.88, 0.445, 0.12, indigo, 0x2e516a, 12);
    for (const s of [-1, 1]) {
      const x = w.x + 0.68 * s,
        z = w.z + 3.07 - 0.16 * s;
      shale(x, 0, z, 0.82, 1 - 0.08 * s, 0.39, 0.24 - 0.19 * s, indigo, slate, 11);
      shale(x, 0.88 - 0.08 * s, z, 0.78, 0.23, 0.37, 0.19 - 0.22 * s, tide, 0x619495, 11);
      shale(w.x + 0.88 * s, 0.32, w.z + 2.49, 0.66, 0.71, 0.31, 1.26 * s, indigo, 0x467785);
      column(w.x + 0.96 * s, 0.68, w.z + 2.79, 0.21, 0.19, 0.75, 0.34 * s, 0, celadon, true);
    }
  }

  // A broad occlusion wash under the rim and in the crevices of the reef,
  // independent of the narrow real-time shadows. Exclude all live poses.
  const heights = new Map();
  function heightAt(x, z) {
    const i = round(x * 6),
      j = round(z * 6),
      key = i + 256 * j;
    if (!heights.has(key)) heights.set(key, surface(i / 6, j / 6));
    return heights.get(key);
  }
  const poolLight = ink(0x46e5de),
    sunlight = ink(0xffad53);
  for (let i = 0; i < pos.length; i += 3) {
    const x = pos[i],
      y = pos[i + 1],
      z = pos[i + 2];
    let shade = 0;
    for (const [u, v] of [
      [0.33, 0],
      [-0.33, 0],
      [0, 0.33],
      [0, -0.33],
      [0.5, 0.5],
      [-0.5, -0.5],
      [0.5, -0.5],
      [-0.5, 0.5],
    ])
      shade += smooth(heightAt(x + u, z + v) - y, 0.04, 0.98);
    const border = min(x + 1.43, width + 0.41 - x, z + 2.42, height + 0.35 - z);
    const fade = 0.09 + 0.91 * smooth(border, -0.14, 2.27);
    const occlusion = 1 - 0.075 * shade;
    const streak =
      sin(3.84 * x + 6.77 * z + 2.93 * y + 0.88 * cos(4 * x - z)) + 0.42 * sin(14 * z + 0.48 * x);
    const stria = 1 + 0.096 * streak + 0.114 * bell((streak - 0.35) * 8);
    const water = distance(x, z, basin, 1);
    const cool = 0.153 * bell((water - 0.22) / 0.54) * bell((y - level) / 0.68);
    let warm = 0;
    for (const w of south) {
      const d = z - w.z,
        v = x - w.x;
      warm += bell(v / 0.82) * (0.22 * bell(d / 0.69) + 0.19 * bell((d - 0.66) / 0.76));
    }
    const k = fade * occlusion * lerp(1, stria, smooth(y, 0.055, 0.6));
    rgb[i] = k * (rgb[i] + poolLight.r * cool + sunlight.r * warm);
    rgb[i + 1] = k * (rgb[i + 1] + poolLight.g * cool + sunlight.g * warm);
    rgb[i + 2] = k * (rgb[i + 2] + poolLight.b * cool + sunlight.b * warm);
  }

  // Share the lighting across chunk boundaries. Emit small indexed meshes
  // aligned with the compiler's five-tile culling units.
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  const normal = g.attributes.normal.array;
  const chunks = new Map();
  function cell(i, k) {
    const p = indices[i] * 3 + k,
      q = indices[i + 1] * 3 + k,
      r = indices[i + 2] * 3 + k;
    return max(0, min(3, floor(((pos[p] + pos[q] + pos[r]) / 3 + 0.5) / 5)));
  }
  for (let i = 0; i < indices.length; i += 3) {
    const id = cell(i, 0) + 4 * cell(i, 2);
    if (!chunks.has(id)) chunks.set(id, { ids: new Map(), p: [], n: [], c: [], ix: [] });
    const b = chunks.get(id);
    for (let j = i; j < i + 3; j++) {
      const u = indices[j],
        k = 3 * u;
      if (!b.ids.has(u)) {
        b.ids.set(u, b.ids.size);
        b.p.push(pos[k], pos[k + 1], pos[k + 2]);
        b.n.push(normal[k], normal[k + 1], normal[k + 2]);
        b.c.push(rgb[k], rgb[k + 1], rgb[k + 2]);
      }
      b.ix.push(b.ids.get(u));
    }
  }
  const material = new T.MeshLambertMaterial({ vertexColors: true });
  for (const b of chunks.values()) {
    const geometry = new T.BufferGeometry();
    for (const [key, values] of [
      ["position", b.p],
      ["normal", b.n],
      ["color", b.c],
    ])
      geometry.setAttribute(key, new T.Float32BufferAttribute(values, 3));
    geometry.setIndex(b.ix);
    root.add(new T.Mesh(geometry, material));
  }
}
