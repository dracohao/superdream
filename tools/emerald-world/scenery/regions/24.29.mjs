// Seafloor Cavern, Room 2 • The tide bells
export const name = "Seafloor Cavern";
export const indoor = true;

// PropCatalog follows gfx 87 even between tile centres. Zero suppresses the
// townsfolk fallback. The compiler owns both breakable rocks (6 and 7).
export const actors = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 8: 0 };

export default function tideBells({ T, root, map, random }) {
  const { abs, cos, sin, PI, min, max, exp, hypot, floor, round, sqrt } = Math;
  const tau = PI * 2,
    smooth = T.MathUtils.smoothstep;
  const range = (a, b) => a + (b - a) * random();
  const jitter = (a) => range(-a, a);
  const pick = (choices) => choices[floor(random() * choices.length)];
  const sq = (x) => x * x;
  const clamp = (x) => min(1, max(0, x));
  const ink = 0x161934,
    plum = 0x453150,
    wine = 0x844361,
    slate = 0x454263;
  const deep = 0x133e56,
    tide = 0x177177,
    jade = 0x26aea2,
    ice = 0x80ffea;
  const rose = 0xff6c63,
    amber = 0xffb345,
    nacre = 0xffedb4,
    pearl = 0xfffede;
  const colors = new Map();
  function pigment(c) {
    if (c.isColor) return c;
    if (!colors.has(c)) colors.set(c, new T.Color(c));
    return colors.get(c);
  }
  const mix = (a, b, t) => pigment(a).clone().lerp(pigment(b), clamp(t));

  // Share vertices through the rolled edges, and keep each formation intact
  // across the five-tile culling cells. The polished bed receives foot shadows.
  const batches = new Map();
  let mesh;
  function use(x, z, kind = 0) {
    const key = [floor((x + 0.5) / 5), floor((z + 0.5) / 5), kind].join();
    if (!batches.has(key)) batches.set(key, { p: [], c: [], i: [], kind });
    mesh = batches.get(key);
  }
  function pt(x, y, z, c, k = 1) {
    const tint = pigment(c);
    mesh.c.push(tint.r * k, tint.g * k, tint.b * k);
    return mesh.p.push(x, y, z) / 3 - 1;
  }
  function quad(a, b, c, d) {
    mesh.i.push(a, b, d, b, c, d);
  }
  function join(a, b, n) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      quad(a + i, b + i, b + j, a + j);
    }
  }
  function cap(a, n, p) {
    for (let i = 0; i < n; i++) mesh.i.push(a + i, p, a + ((i + 1) % n));
  }

  // The two tidal passages have sea-glass trim, the other two have amber.
  const passages = map.warps.map(({ x, z }) => ({
    x,
    z,
    vault: map.tile(x, z) === 0x306,
    warm: x === 4 || x === 11,
  }));
  const north = passages.filter((w) => w.vault);
  const south = passages.filter((w) => !w.vault);
  // Signed Euclidean distance to the actual corners of the puzzle. Paint the
  // two kinds of thresholds right through the collision edge into their cuts.
  function edge(x, z) {
    const u = round(x),
      v = round(z),
      blocked = map.solid(u, v);
    let d = 4;
    for (let j = v - 2; j <= v + 2; ++j)
      for (let i = u - 2; i <= u + 2; ++i) {
        if (map.solid(i, j) === blocked) continue;
        d = min(d, sq(max(0, abs(i - x) - 0.5)) + sq(max(0, abs(j - z) - 0.5)));
      }
    return (blocked ? -1 : 1) * sqrt(d);
  }
  // Remaining headroom under a ray from the indoor lens to the lane behind
  // a crest. Front edges are ankle high. Back walls can grow much taller.
  function skyline(x, z) {
    let limit = 4;
    for (let v = floor(z); v > z - 3; --v)
      for (let u = round(x) - 1; u <= round(x) + 1; ++u) {
        if (map.solid(u, v) || !map.solid(u, v + 1)) continue;
        limit = min(limit, 0.07 + 1.09 * max(0, z - v) + 7 * max(0, abs(u - x) - 0.45));
      }
    return limit;
  }

  // Positions on the undercut faces. Keep the reflected streak, the drip
  // rings and the coloured bounce registered to the clapper of each shell.
  // x, z, attachment height, length, warm/cool, sideways tilt.
  const bells = [
    [4.22, 1.099, 2.07, 1.15, 1, -0.16],
    [4.85, 1.17, 1.84, 0.69, 0, 0.21],
    [7.49, 2.1, 1.94, 0.73, 0, -0.27],
    [8.43, 2.042, 2.14, 1.45, 1, 0.06],
    [9.31, 2.13, 1.97, 0.91, 1, 0.24],
    [9.99, 2.16, 1.8, 0.59, 0, 0.12],
    [12.17, 1.21, 1.9, 0.86, 0, 0.14],
    [13.02, 2.11, 2.13, 1.16, 1, 0.19],
    [5.42, 5.17, 1.1, 0.75, 0, -0.19],
    [6.04, 5.17, 0.98, 0.5, 1, 0.24],
    [8.55, 6.08, 1.68, 1.12, 1, -0.04],
    [9.13, 6.03, 1.36, 0.67, 0, 0.14],
    [11.83, 5.15, 1.16, 0.77, 0, -0.14],
    [12.25, 5.22, 1.02, 0.53, 0, 0.12],
    [1.942, 5.81, 1.72, 1.06, 1, 0.11],
    [2.061, 6.5, 1.39, 0.79, 0, 0.13],
    [2.04, 8.45, 1.6, 1.07, 1, 0.18],
    [2.09, 9.23, 1.48, 0.65, 0, 0.16],
    [14.07, 3.53, 1.72, 1.06, 0, -0.1],
    [14.06, 4.28, 1.59, 0.71, 1, -0.16],
  ];
  function light(c, x, y, z) {
    for (const [u, v, h, l, warm] of bells) {
      if (abs(x - u) > 1.6 || abs(z - v) > 1.6) continue;
      const e = (sq(x - u) + sq(z - v) + sq(y - h + 0.76 * l)) / (0.19 + 0.27 * l * l);
      const k = exp(-e) * l;
      c.r += k * (warm ? 0.48 : 0.025);
      c.g += k * (warm ? 0.16 : 0.39);
      c.b += k * (warm ? 0.057 : 0.43);
    }
    return c;
  }

  // A film over walking-height limestone. Mineral streaks follow long bends
  // across the floor. The edges stain green where water stands in the joints.
  function limestone(x, z, d) {
    const swell = 0.19 * sin(x * 2.5 + z * 1.1) + 0.15 * cos(z * 3.8 - x * 0.6);
    const vein = z + 0.21 * x + swell + 0.033 * cos(9 * x - 3 * z);
    const flow = sin(vein * 6.2) + 0.38 * sin(vein * 14 + 2 * sin(x * 0.86));
    const ripple = sin(vein * 28 + 0.9 * sin(x * 5 + z));
    const grit = sin(16 * x + 5 * z) * cos(z * 17 - x * 9);
    const wet = 1 - smooth(d + 0.125 * flow + 0.036 * ripple + 0.06 * cos(x * 3 - z * 2), -0.075, 0.54);
    const shoal = 0.47 + 0.154 * flow + 0.046 * ripple + 0.056 * grit;
    const c = mix(0xb2664d, 0xffce83, shoal);
    c.lerp(mix(0x235c68, 0x6acfb5, 0.5 + 0.27 * flow), wet * 0.92);
    c.lerp(pigment(deep), 1 - smooth(d, -0.18, 0.11));
    c.lerp(pigment(ink), 1 - smooth(d, -0.62, -0.11));
    c.multiplyScalar((0.61 + 0.39 * smooth(d, -0.06, 0.4)) * (0.94 + 0.06 * grit + jitter(0.024)));
    // Bands of warm light between the three eroded piers.
    const beam = x + 0.56 * z + 0.09 * sin(5 * z);
    const caustic = sin(7 * x - 4 * z + flow) + sin(10 * z + 3 * x + swell * 6);
    const sun =
      (0.35 + 0.31 * cos(beam * 1.92) + 0.23 * cos(beam * 5.76 + 1.2)) *
      (0.73 + 0.27 * sin(z * 2 - x)) *
      smooth(d, -0.2, 0.39);
    c.r += sun * 0.34;
    c.g += sun * 0.23;
    c.b += sun * 0.095;
    c.lerp(pigment(0xffefc3), 0.23 * exp(-sq(caustic * 4.2)) * smooth(d, -0.16, 0.18));
    // Thin pools under the three bell piers. Follow the toe, washing
    // out to dry chalk before the centre of the adjoining push lanes.
    for (const [u, v, w] of [
      [5.5, 5.43, 0.86],
      [8.54, 6.39, 0.96],
      [11.57, 5.37, 0.81],
    ]) {
      const r = hypot((x - u) / w, (z - v + 0.046 * flow) / 0.46) + 0.054 * ripple;
      if (r > 1.28) continue;
      const film = mix(0x10435b, 0x2fbab0, smooth(r, 0.38, 1));
      film.lerp(pigment(0x95f4d3), 0.58 * exp(-sq((r - 1) * 11)));
      c.lerp(film, 0.91 * smooth(d, -0.14, 0.07) * (1 - smooth(r, 1, 1.28)));
    }
    for (const [u, v, h, l, warm, lean] of bells) {
      const b = (z - v) / l;
      if (b < 0 || b > 2 || abs(x - u) > 1) continue;
      const a = (x - u - lean * l * 0.38 + 0.08 * sin(20 * z) + 0.03 * sin(51 * z)) / l;
      const k = exp(-sq(a * 3.8) - sq((b - 0.73) * 1.95)) * (0.26 + 0.63 * sq(cos(29 * z + flow)));
      c.lerp(pigment(warm ? 0xffbc64 : ice), k);
    }
    for (const w of passages) {
      const a = x - w.x,
        b = (z - w.z) * (w.vault ? 1 : -1);
      if (abs(a) > 1.38 || abs(b) > 2) continue;
      const k = exp(-sq(a * 1.8) - sq((b + 0.22) * 1.21));
      c.lerp(pigment(w.warm ? nacre : ice), k * 0.76);
      c.multiplyScalar(1 + 0.28 * k);
    }
    return light(c, x, 0, z);
  }

  // Staggered samples with a shared edge at each compiler cell. No static
  // shadows at the starting positions of the movable or breakable rocks.
  function bed() {
    const samples = new Map(),
      rate = 12;
    function sample(i, j) {
      const key = i + 512 * j;
      if (!samples.has(key)) {
        const x = (i + jitter(0.28) + 0.27 * (j & 1)) / rate;
        const z = (j + jitter(0.27)) / rate;
        const d = edge(x, z);
        let h = 0;
        for (const w of south) {
          if (abs(x - w.x) < 0.84 && z > w.z + 0.46) h = -min(0.98, (z - w.z - 0.46) * 0.95);
        }
        samples.set(key, { x, z, d, h, ids: new Map() });
      }
      return samples.get(key);
    }
    function vertex(p) {
      if (!p.c) p.c = limestone(p.x, p.z, p.d);
      if (!p.ids.has(mesh)) p.ids.set(mesh, pt(p.x, p.h, p.z, p.c));
      return p.ids.get(mesh);
    }
    for (let j = 0; j < map.height * rate; j++) {
      for (let i = rate; i < (map.width - 2) * rate; i++) {
        const a = sample(i, j);
        if (a.d < -0.97) continue;
        const b = sample(i + 1, j),
          c = sample(i + 1, j + 1),
          d = sample(i, j + 1);
        use(i / rate, j / rate, 1);
        if (j & 1) quad(vertex(a), vertex(d), vertex(c), vertex(b));
        else quad(vertex(b), vertex(a), vertex(d), vertex(c));
      }
    }
  }
  bed();

  // Tidal erosion cuts a deep violet recess under a lip of greener stone.
  // Each rim is a closed, rounded fracture line with independent elevations.
  // Different frequencies for the joints and bedding avoid straight courses.
  function reef(cx, cz, peak, corners, cut = 0.18, cool = 0.5) {
    use(cx, cz);
    const phase = random() * tau,
      outline = [];
    const curve = new T.CatmullRomCurve3(
      corners.map(([x, z, h]) => new T.Vector3(x, h, z)),
      true,
      "catmullrom",
      0.21,
    );
    for (let j = 0; j < corners.length; j++) {
      const count = max(3, round(curve.points[j].distanceTo(curve.points[(j + 1) % corners.length]) / 0.145));
      for (let i = 0; i < count; i++) outline.push(curve.getPoint((j + i / count) / corners.length));
    }
    const n = outline.length;
    const sea = mix(0x655072, 0x307b80, cool);
    const dry = mix(0xac6c71, 0x5da88e, cool);
    // Height, radial scale and exposed mineral.
    const strata = [
      [-0.12, 0.969, ink],
      [0.01, 1, deep],
      [0.077, 0.985, tide],
      [0.116, 0.963, 0x57b7a2],
      [0.135, 0.947, 0x354763],
      [0.187, 0.895, ink],
      [0.32, 0.939, slate],
      [0.37, 0.93, 0x775371],
      [0.399, 0.905, plum],
      [0.428, 0.882, ink],
      [0.48, 0.911, 0x493552],
      [0.63, 0.87, 0x392c4d],
      [0.735, 0.899, ink],
      [0.78, 0.933, 0x724562],
      [0.796, 0.954, 0xc97964],
      [0.823, 0.97, 0x53405e],
      [0.854, 0.987, sea],
      [0.91, 0.981, sea],
      [0.966, 0.923, dry],
      [0.987, 0.855, dry],
      [1, 0.806, sea],
      [1.01, 0.68, 0x30657a],
      [0.98, 0.45, 0x345268],
      [0.95, 0.24, 0x283b52],
    ];
    let prev;
    for (const [t, r, col] of strata) {
      const row = mesh.p.length / 3;
      for (let i = 0; i < n; i++) {
        const p = outline[i],
          a = (i * tau) / n + phase,
          b = a + 0.057 * t;
        const f = sin(4 * b + 0.3 * sin(a * 9)) + 0.54 * sin(9 * b + 1.5) + 0.28 * cos(21 * b);
        const crack = exp(-sq(5 * sin(6 * b + 0.86 * sin(3 * b)))) + 0.56 * exp(-sq(6 * cos(b * 11)));
        const carving = cut * smooth(t, 0.13, 0.46) * (1 - smooth(t, 0.655, 0.87));
        const relief = smooth(t, -0.05, 0.33);
        const q =
          r -
          carving +
          smooth(r, 0.17, 0.97) *
            (0.011 * sin(6 * a) +
              0.008 * f +
              relief * (0.023 * f + 0.013 * sin(25 * b + 7 * t) - 0.062 * crack));
        const x = cx + (p.x - cx) * q,
          z = cz + (p.z - cz) * q;
        const height = peak + (p.y - peak) * smooth(r, 0.13, 0.97);
        const fold = sin(a * 3 + phase) + 0.42 * cos(10 * a + 0.63) + 0.27 * sin(a * 17 - t * 3);
        const y =
          t < 0
            ? -0.15
            : min(
                skyline(x, z),
                t * height + smooth(r, 0.23, 0.79) * (0.042 * fold * t + 0.012 * sin(a * 13) * relief),
              );
        const glow = 0.48 + 0.34 * sin(a * 4 + phase) + 0.23 * cos(11 * b) + 0.12 * f;
        const c = mix(col, t < 0.4 ? 0x11787b : t < 0.91 ? wine : 0x31817a, 0.25 * glow);
        c.multiplyScalar((0.83 + 0.12 * f + 0.2 * glow) * (1 - 0.36 * crack) * (0.84 + 0.16 * relief));
        // Cambers in the reef expose a rusty seam under the blue cap.
        const seam = smooth(sin(3 * x + 1.4 * z) + 0.65 * cos(6 * z - x), -0.7, 1.2) * (1 - 0.83 * crack);
        if (t === 0.37) c.lerp(pigment(0x61c6b6), 0.58 * seam);
        if (t === 0.428) c.lerp(pigment(ink), 0.86);
        if (t === 0.796) c.lerp(pigment(0xffb56e), 0.81 * seam);
        if (t === 0.854) c.lerp(pigment(ink), 0.7 * seam);
        if (t === 0.91) c.lerp(pigment(0x242444), 0.8 * seam);
        if (t === 0.966) c.lerp(pigment(cool > 0.5 ? 0x80ddbe : 0xf6b47e), 0.83 * seam);
        if (t === 1) c.lerp(pigment(ink), 0.63 * seam);
        if (t > 0.81) {
          const fleck = sin(9 * x + z * 3) * cos(8 * z - x * 4) + 0.4 * cos(z * 23 + x * 12);
          c.lerp(pigment(deep), 0.77 * (1 - smooth(r, 0.4, 0.93)));
          c.multiplyScalar(0.83 + 0.24 * fleck);
        }
        if (t < 0.97) light(c, x, y, z).multiplyScalar(0.82);
        pt(x, y, z, c);
      }
      if (prev !== undefined) join(prev, row, n);
      prev = row;
    }
    cap(prev, n, pt(cx, min(skyline(cx, cz), peak * 0.94), cz, deep));
  }

  // Three isolated piers divide the four one-wide Strength lanes. Their
  // long axes tip away from the camera at the back and flare over the bells.
  reef(
    5.51,
    4.61,
    1.26,
    [
      [4.64, 3.65, 0.59],
      [5.39, 3.555, 0.62],
      [6.21, 3.58, 0.64],
      [6.443, 4.14, 0.9],
      [6.39, 5.22, 1.17],
      [5.86, 5.48, 1.22],
      [5.01, 5.43, 1.32],
      [4.56, 4.95, 1.18],
      [4.55, 4.19, 0.83],
    ],
    0.24,
    0.76,
  );
  reef(
    8.51,
    5.05,
    1.56,
    [
      [7.65, 3.69, 0.58],
      [8.24, 3.52, 0.58],
      [9.24, 3.63, 0.62],
      [9.49, 4.31, 1.05],
      [9.43, 5.28, 1.46],
      [9.46, 6.22, 1.68],
      [8.79, 6.47, 1.92],
      [8.05, 6.43, 1.84],
      [7.57, 6.14, 1.64],
      [7.53, 5.14, 1.49],
      [7.64, 4.51, 1.22],
    ],
    0.29,
    0.26,
  );
  reef(
    11.54,
    4.54,
    1.32,
    [
      [10.69, 3.64, 0.52],
      [11.26, 3.54, 0.57],
      [12.32, 3.65, 0.73],
      [12.46, 4.4, 1.03],
      [12.355, 5.25, 1.29],
      [11.83, 5.47, 1.35],
      [11.16, 5.42, 1.27],
      [10.54, 5.12, 1.03],
      [10.6, 4.21, 0.88],
    ],
    0.25,
    0.61,
  );

  // The north cliff is split twice, all the way down to the chalk floor.
  reef(
    8.64,
    0.01,
    2.91,
    [
      [6.45, -1.15, 1.46],
      [7.95, -1.83, 1.73],
      [9.45, -1.44, 2.33],
      [10.7, -0.88, 2.11],
      [10.45, 0.59, 2.34],
      [10.435, 2.19, 2.09],
      [9.54, 2.48, 2.33],
      [8.23, 2.398, 2.5],
      [7.43, 2.46, 2.29],
      [6.59, 2.31, 2.18],
      [6.54, 0.64, 2.48],
    ],
    0.13,
    0.36,
  );
  reef(
    3.57,
    0.13,
    2.76,
    [
      [1.53, -0.35, 1.71],
      [3.27, -1.31, 2.36],
      [5.68, -1.12, 1.92],
      [5.49, 0.12, 2.34],
      [5.39, 1.4, 2.16],
      [4.02, 1.46, 2.41],
      [2.33, 1.75, 1.92],
      [1.16, 1.38, 1.49],
    ],
    0.16,
    0.71,
  );
  reef(
    13.43,
    0.11,
    2.89,
    [
      [11.4, -1.01, 1.82],
      [12.7, -1.53, 1.54],
      [14.65, -0.85, 2.74],
      [16.02, 0.4, 2.22],
      [15.23, 2.73, 2.34],
      [13.81, 2.48, 2.14],
      [12.57, 2.36, 2.54],
      [12.49, 1.52, 2.25],
      [11.59, 1.43, 2.13],
      [11.52, 0.48, 2.46],
    ],
    0.14,
    0.36,
  );

  reef(
    1.74,
    3.28,
    2.35,
    [
      [0.6, 1.15, 1.27],
      [2.46, 0.46, 1.87],
      [3.42, 1.32, 2.13],
      [3.45, 2.35, 1.68],
      [3.4, 3.37, 1.68],
      [3.458, 4.65, 1.95],
      [3.4, 5.43, 1.42],
      [2.36, 5.42, 1.69],
      [1.34, 6.28, 1.9],
      [-0.01, 5.16, 1.63],
      [-0.07, 3.35, 1.22],
    ],
    0.12,
    0.49,
  );
  reef(
    0.99,
    7.74,
    2.27,
    [
      [-0.35, 5.41, 1.28],
      [1.43, 4.36, 1.93],
      [2.38, 5.34, 2.15],
      [2.46, 6.56, 1.84],
      [2.42, 7.76, 1.81],
      [2.45, 9.24, 1.92],
      [2.35, 10.66, 1.12],
      [1.33, 11.29, 1.03],
      [0.05, 10.09, 1.31],
      [-0.3, 8.46, 1.88],
      [-0.7, 7.32, 1.42],
    ],
    0.2,
    0.62,
  );
  reef(
    15.28,
    4.66,
    2.38,
    [
      [13.6, 2.09, 1.93],
      [14.84, 0.86, 1.76],
      [16.39, 1.97, 1.83],
      [16.91, 3.48, 2.11],
      [16.63, 5.26, 1.47],
      [16.87, 6.52, 1.58],
      [15.44, 7.75, 1.21],
      [13.73, 7.3, 1.45],
      [13.55, 6.24, 1.26],
      [13.59, 5.08, 1.65],
      [13.55, 3.49, 2.03],
    ],
    0.23,
    0.77,
  );

  // Broken low rim on the viewer's side. Leave a channel in front of
  // each south-arrow warp, plus the little dry pocket at (5..6,10).
  reef(
    13.65,
    7.96,
    1.09,
    [
      [11.69, 6.62, 0.43],
      [12.52, 6.56, 0.46],
      [13.68, 6.57, 0.58],
      [15.35, 7.26, 1.21],
      [15.92, 8.61, 0.9],
      [14.1, 9.45, 0.61],
      [12.75, 9.49, 1.14],
      [11.51, 8.75, 0.93],
      [11.56, 7.42, 0.56],
    ],
    0.08,
    0.41,
  );
  reef(
    11.41,
    8.4,
    0.81,
    [
      [10.64, 7.63, 0.38],
      [11.44, 7.52, 0.48],
      [12.17, 7.77, 0.59],
      [12.3, 9.11, 0.85],
      [11.39, 9.27, 0.71],
      [10.7, 8.88, 0.63],
    ],
    0.05,
    0.32,
  );
  reef(
    7.98,
    8.79,
    1.23,
    [
      [6.57, 7.67, 0.43],
      [7.47, 7.554, 0.41],
      [8.34, 7.57, 0.49],
      [9.35, 7.54, 0.39],
      [9.33, 8.63, 0.67],
      [8.47, 9.84, 1.42],
      [7.02, 10.44, 1.14],
      [6.56, 9.52, 1.2],
    ],
    0.08,
    0.56,
  );
  reef(
    5.74,
    8.53,
    1.07,
    [
      [4.61, 7.67, 0.45],
      [5.31, 7.55, 0.51],
      [6.39, 7.56, 0.38],
      [7.11, 7.73, 0.41],
      [7.21, 8.74, 0.72],
      [6.53, 9.42, 1.21],
      [5.24, 9.43, 1.31],
      [4.61, 9.36, 1.18],
    ],
    0.12,
    0.69,
  );
  reef(
    6.49,
    11.35,
    0.89,
    [
      [4.75, 10.56, 0.43],
      [5.81, 10.57, 0.42],
      [6.5, 10.5, 0.47],
      [7.49, 10.09, 1.01],
      [8.35, 10.52, 1.12],
      [8.03, 11.8, 0.61],
      [6.9, 12.39, 0.53],
      [5.5, 12.36, 0.72],
      [4.68, 11.77, 0.55],
    ],
    0.1,
    0.45,
  );
  reef(
    2.27,
    11.14,
    0.82,
    [
      [0.96, 10.35, 1.1],
      [2.52, 10.55, 0.68],
      [3.38, 10.61, 0.41],
      [3.34, 11.79, 0.6],
      [2.41, 12.27, 0.65],
      [1.39, 11.85, 0.49],
      [0.32, 11.14, 0.81],
    ],
    0.12,
    0.54,
  );
  if (map.solid(3, 8))
    reef(
      2.77,
      8.07,
      0.83,
      [
        [2.04, 7.62, 0.58],
        [2.91, 7.56, 0.43],
        [3.4, 7.64, 0.39],
        [3.43, 8.32, 0.65],
        [2.77, 8.47, 0.79],
        [2.05, 8.36, 1.02],
      ],
      0.09,
      0.64,
    );

  // Bent tube of rock with a fluted lip. Grow the lining back into darkness,
  // keeping the front of the vault behind the landing tile.
  for (const { x, z, warm } of north) {
    use(x, z);
    const gloss = warm ? nacre : ice;
    const rings = [
      [-1.6, 0.65, 1.5, ink],
      [-1.19, 0.69, 1.52, deep],
      [-0.93, 0.66, 1.6, ink],
      [-0.79, 0.641, 1.57, tide],
      [-0.63, 0.681, 1.59, gloss],
      [-0.59, 0.71, 1.65, slate],
      [-0.48, 0.734, 1.7, wine],
      [-0.41, 0.8, 1.76, 0xcc8061],
      [-0.39, 0.84, 1.83, nacre],
      [-0.415, 0.92, 1.89, 0xb48076],
      [-0.51, 1.07, 2.07, slate],
      [-0.43, 1.14, 2.15, tide],
      [-0.57, 1.3, 2.31, 0x7aa688],
      [-1.17, 1.42, 2.45, slate],
      [-2.09, 1.57, 1.39, ink],
    ];
    const n = 40;
    let prev;
    for (const [v, w, h, c] of rings) {
      const start = mesh.p.length / 3;
      for (let i = 0; i <= n; i++) {
        const a = (PI * i) / n,
          t = sin(a);
        const f = sin(a * 7 + x) * 0.041 + sin(a * 13) * 0.024;
        const q = cos(16 * a) * 0.5 + 0.5;
        pt(
          x - (w + f) * cos(a) + t * 0.061 * sin(x),
          -0.16 + (h + 0.32 + f) * t ** 0.73,
          z + v - 0.055 * t + 0.033 * q + 0.032 * sin(a * 5),
          c,
          0.66 + 0.33 * q + 0.21 * t,
        );
        if (prev !== undefined && i) quad(prev + i - 1, prev + i, start + i, start + i - 1);
      }
      if (prev === undefined) {
        const base = pt(x, -0.22, z - 1.72, ink, 0.23);
        for (let i = 0; i < n; i++) mesh.i.push(start + i, base, start + i + 1);
      }
      prev = start;
    }
    // Successive bands of reflected sky vanish into the tunnel.
    let back;
    for (const [v, y, c] of [
      [-1.74, -0.02, ink],
      [-1.1, 0.001, deep],
      [-0.87, 0.007, tide],
      [-0.77, 0.009, gloss],
      [-0.69, 0.012, tide],
      [-0.51, 0.016, deep],
      [-0.36, 0.01, gloss],
      [-0.29, -0.01, gloss],
    ]) {
      const first = mesh.p.length / 3;
      for (let j = -6; j <= 6; j++) {
        pt(x + j * 0.121, y, z + v - 0.002 * j * j, c, 1.05 - j * j * 0.022);
        const k = j + 6;
        if (back !== undefined && k) quad(back + k - 1, first + k - 1, first + k, back + k);
      }
      back = first;
    }
  }

  // Low, curved and progressively submerged steps cut into the floor. Keep
  // the full tile at the top flush for arrivals from rooms 1 and 4.
  for (const { x, z, warm } of south) {
    use(x, z);
    const glow = warm ? nacre : ice;
    let back;
    for (let i = 0; i < 6; i++) {
      const start = 0.39 + i * 0.19;
      for (const [v, h, c] of [
        [0, 0, deep],
        [0.11, 0.009, tide],
        [0.16, 0.012, glow],
        [0.182, -0.01, glow],
        [0.19, -0.05, slate],
        [0.19, -0.136, deep],
      ]) {
        const first = mesh.p.length / 3;
        for (let j = -9; j <= 9; j++) {
          const u = j / 9;
          pt(
            x + u * 0.68,
            0.011 - i * 0.144 + h,
            z + start + v + 0.11 * (1 - u * u),
            c,
            (1 - 0.86 * u * u) * (1.33 - 0.22 * i),
          );
          const k = j + 9;
          if (back !== undefined && k) quad(back + k - 1, first + k - 1, first + k, back + k);
        }
        back = first;
      }
    }
  }

  // Eroded plates of basalt, flecks of wet shingle and the ledges from
  // which bells actually hang. Long axes break across the larger bedding.
  function stone(x, y, z, w, h, d, angle, base, top, n = 9) {
    const seed = random() * tau;
    const tilt = 0.17 * sin(seed),
      seam = sin(seed * 3) > 0.19 && h > 0.27;
    let prev;
    for (const [v, r, f] of [
      [-0.34, 0.79, 0],
      [0.14, 0.94, 0.08],
      [0.32, 0.99, 0.42],
      [0.39, 0.96, 0.24],
      [0.67, 1, 0.38],
      [0.9, 0.88, 0.91],
      [1, 0.6, 1],
    ]) {
      const row = mesh.p.length / 3;
      for (let i = 0; i < n; i++) {
        const a = (tau * i) / n;
        const radius = r * (1 + 0.079 * cos(3 * a + seed) + 0.082 * sin(5 * a - 2 * seed));
        const u = radius * cos(a),
          q = radius * sin(a);
        const px = x + w * u * cos(angle) - d * q * sin(angle);
        const pz = z + w * u * sin(angle) + d * q * cos(angle);
        const py = y + h * (v + tilt * u + 0.063 * cos(4 * a + seed));
        const c = mix(base, top, f);
        if (seam && v === 0.32) c.lerp(pigment(0x7bbdb1), 0.45);
        if (h > 0.36 && (v === 0.67 || v === 0.9)) {
          const vein = smooth(cos(2 * a + seed) + 0.48 * sin(5 * a), -0.55, 1.18);
          c.lerp(pigment(seam ? 0xe39975 : 0x74cbb1), vein * (v === 0.67 ? 0.19 : 0.72));
        }
        if (v >= 0.9) {
          const moss = sin(px * 4 + pz * 3) + 0.7 * cos(pz * 5 - px) + 0.36 * sin(px * 16);
          c.lerp(pigment(0x36947a), smooth(moss, -0.1, 1.6) * 0.81);
          if (v === 0.9 && seam) c.lerp(pigment(0xc79d72), 0.4 * smooth(moss, -1, 1));
        }
        const chips = 0.09 * cos(5 * a - seed) + 0.11 * sin(14 * px + 11 * pz);
        pt(px, py, pz, c, 0.82 + 0.23 * cos(3 * a + seed) + 0.09 * q + chips);
      }
      if (prev !== undefined) join(prev, row, n);
      prev = row;
    }
    cap(prev, n, pt(x, y + h * 1.05, z, top));
  }

  // Outcrops above the high water mark, with softer seams of serpentine.
  // Each runs across the crest, so no two piers have the same silhouette.
  const outcrops = [
    [3.7, 0.12, 2.16, 1.65, 0.95, 0.85, -0.14],
    [7.77, 0.26, 2.28, 1.2, 1.22, 1.06, 0.22],
    [9.4, 0.31, 2.19, 1.21, 0.82, 0.91, -0.21],
    [13.63, 0.17, 2.19, 1.83, 1.31, 1.1, 0.06],
    [1.96, 2.73, 1.75, 1.61, 0.85, 1.09, 1.4],
    [1.36, 4.81, 1.45, 1.31, 0.89, 1.07, 0.54],
    [0.87, 6.58, 1.69, 1.12, 1.27, 0.86, 1.7],
    [1.02, 8.58, 1.78, 1.55, 0.8, 0.98, 1.79],
    [15.3, 3.13, 1.69, 1.58, 1.12, 1.24, 1.21],
    [15.11, 5.43, 1.54, 1.6, 0.84, 0.94, 1.46],
    [5.57, 4.75, 1.04, 0.69, 0.44, 0.56, -0.26],
    [8.56, 5.37, 1.38, 0.84, 0.71, 0.66, 1.14],
    [11.5, 4.68, 1.08, 0.79, 0.46, 0.52, 0.34],
    [5.85, 8.97, 0.81, 0.99, 0.64, 0.56, 0.13],
    [8.13, 8.8, 0.78, 1.1, 0.53, 0.65, -0.68],
    [11.61, 8.6, 0.5, 0.86, 0.62, 0.6, 0.4],
    [7.45, 10.3, 0.67, 0.91, 0.66, 0.62, 1.14],
    [13.75, 8.26, 0.81, 1.41, 0.68, 0.74, 0.17],
    [2.17, 11.04, 0.59, 0.78, 0.41, 0.67, 0.64],
    [6.26, 11.4, 0.68, 0.88, 0.27, 0.51, 0.12],
  ];
  for (const [x, z, y, w, h, d, a] of outcrops) {
    use(x, z);
    const hue = pick([0x47516e, 0x545c80, 0x37767b, 0x82618a, 0x464579]);
    for (let i = 0; i < 9; ++i) {
      const t = (i * tau) / 9;
      const f = i === 0 ? 0.87 : range(0.31, 0.64);
      const u = i === 0 ? 0 : cos(t) * w * 0.7,
        v = i === 0 ? 0 : sin(t) * d * 0.68;
      const px = x + u * cos(a) - v * sin(a),
        pz = z + u * sin(a) + v * cos(a);
      const height = min(y + h * f, skyline(px, pz) - 0.35 * f);
      if (height < y - 0.17) continue;
      const size = min(f, (-edge(px, pz) * 1.09) / max(w, d));
      if (size < 0.13) continue;
      stone(
        px,
        y - 0.26,
        pz,
        w * size,
        height - y + 0.28,
        d * size,
        a + jitter(0.4),
        ink,
        mix(hue, pick([slate, 0x1e998a, 0x845369]), random() * 0.71),
      );
    }
  }

  // Hollow, pleated nacre. Start under the skirt, roll the lip over and
  // close up at the hinge. Each rib twists a little as it meets the stem.
  function bell(x, y, z, l, warm, lean) {
    const lip = warm ? 0xffac35 : 0x66efd5;
    const body = warm ? 0xff8054 : 0x38b9dc;
    const seam = warm ? 0xb13256 : 0x315091;
    const bright = warm ? 0xfffac2 : 0xc3fff6;
    const count = l > 0.85 ? 10 : 8,
      n = count * 4;
    const phase = random() * tau;
    let prev;
    for (const [v, r, c, shine] of [
      [0.48, 0.06, seam, 0.68],
      [0.67, 0.24, body, 0.84],
      [0.728, 0.288, pearl, 1.86],
      [0.685, 0.304, lip, 1.46],
      [0.654, 0.28, seam, 1],
      [0.63, 0.272, bright, 1.47],
      [0.59, 0.245, body, 1.32],
      [0.49, 0.219, body, 1.37],
      [0.41, 0.207, lip, 1.36],
      [0.28, 0.166, bright, 1.37],
      [0.195, 0.084, seam, 1],
      [0.16, 0.093, lip, 1.43],
      [0.124, 0.064, bright, 1.55],
      [0.015, 0.053, body, 1.16],
      [-0.06, 0.127, plum, 1],
    ]) {
      const row = mesh.p.length / 3;
      for (let i = 0; i < n; i++) {
        const a = (i * tau) / n + phase + v * 0.38,
          flute = cos((i * PI) / 2);
        const w = r * (1 + 0.107 * flute + 0.032 * sin(3 * a));
        const u = v + 0.036 * flute * smooth(v, 0.47, 0.71) + 0.058 * sin(a) * r;
        const glint = sq(max(0, cos(a * 3 - phase))) * smooth(v, 0.16, 0.41);
        const tint = mix(c, bright, 0.36 * glint + 0.28 * flute);
        pt(
          x + l * (w * cos(a) + lean * u),
          y - l * u,
          z + l * (w * 0.64 * sin(a) + v * 0.054),
          tint,
          min(2.46, shine * (1 + 0.27 * flute + 0.18 * sin(a))),
        );
      }
      if (prev !== undefined) join(prev, row, n);
      prev = row;
    }
    // The free pearl is drawn out into a transparent-looking crystal point.
    const q = x + l * lean * 0.78,
      v = z + l * 0.145;
    prev = undefined;
    for (const [h, r, c] of [
      [1.194, 0.009, bright],
      [1.073, 0.092, lip],
      [1.0, 0.089, pearl],
      [0.942, 0.045, body],
      [0.91, 0.024, bright],
      [0.53, 0.03, lip],
    ]) {
      const row = mesh.p.length / 3;
      for (let i = 0; i < 8; i++) {
        const a = (i * PI) / 4;
        pt(q + l * r * cos(a), y - l * h, v + l * r * sin(a), c, i % 3 === 0 ? 2.36 : 1.24);
      }
      if (prev !== undefined) join(prev, row, 8);
      prev = row;
    }
  }
  for (const [x, z, h, l, warm, lean] of bells) {
    const side = x < 2.5 ? 1 : x > 13.5 ? -1 : 0;
    const u = x + side * 0.1,
      v = z + (side ? 0.06 : 0.101);
    use(u, v);
    stone(
      u - side * 0.17,
      h - 0.039,
      v - (side ? 0.03 : 0.16),
      l * 0.31,
      l * 0.182,
      l * 0.24,
      lean,
      plum,
      mix(tide, 0xb78379, warm * 0.6),
    );
    bell(u, h, v, l, warm, lean);
  }

  // Pigment laid in thin curved strokes just clear of the chalk. Taper
  // both ends in plan so that broken wavelets read even from overhead.
  function stroke(sample, n, width, col, y = 0.008) {
    let last = sample(0),
      head = pt(last[0], y, last[1], col);
    for (let i = 1; i < n; i++) {
      const t = i / n,
        here = sample(t),
        next = sample((i + 1) / n);
      const dx = next[0] - last[0],
        dz = next[1] - last[1];
      const w = (width * sqrt(sin(t * PI))) / max(0.0001, hypot(dx, dz));
      const a = pt(here[0] - w * dz, y, here[1] + w * dx, col, 0.83 + 0.19 * sin(t * PI));
      const b = pt(here[0] + w * dz, y, here[1] - w * dx, col);
      if (i === 1) mesh.i.push(head, a, b);
      else quad(a - 2, a, b, b - 2);
      last = here;
    }
    const end = sample(1),
      tail = pt(end[0], y, end[1], col);
    mesh.i.push(tail - 2, tail, tail - 1);
  }
  function wave(x, z, rx, rz, phase, span, width, c, h) {
    stroke(
      (t) => [x + rx * cos(phase + t * span), z + rz * sin(phase + t * span)],
      max(5, round(span * 9)),
      width,
      c,
      h,
    );
  }
  // Individual eddies where drips fall into the polished hollows. Continue
  // the warm and cold reflections as broken strips beyond the ripple.
  for (const [x, z, , l, warm, lean] of bells) {
    const side = x < 2.5 ? 1 : x > 13.5 ? -1 : 0;
    const u = x + lean * l * 0.78 + side * 0.37,
      v = z + (side ? 0.14 : 0.49);
    use(u, v, 1);
    const glow = warm ? 0xffe08c : ice;
    wave(u, v, 0.31 * l, 0.186 * l, -0.5, 3.9, 0.015, glow, 0.012);
    wave(u, v, 0.52 * l, 0.307 * l, 0.46, 2.3, 0.009, 0x89eed6, 0.01);
    wave(u, v, 0.41 * l, 0.24 * l, -0.76, 1.49, 0.009, nacre, 0.012);
    for (let j = 0; j < 13 * l; ++j) {
      const w = range(0.04, 0.19) * (1 - j * 0.044);
      const a = u + jitter(0.115),
        b = v + 0.038 * j + jitter(0.011);
      stroke(
        (t) => [a + (t - 0.5) * w * 2, b + 0.01 * sin(4 * t)],
        4,
        range(0.007, 0.019),
        pick([glow, pearl, warm ? amber : jade]),
        0.015,
      );
    }
  }
  // Scour lines curve around the feet of the piers and merge out on the bar.
  for (const [x, z, rx, rz, phase, span] of [
    [5.63, 4.85, 1.53, 1.07, 0.23, 2.86],
    [8.48, 5.32, 1.45, 1.64, 0.54, 2.52],
    [11.44, 4.78, 1.53, 1.19, 0.42, 2.31],
    [3.06, 8.46, 1.09, 1.44, -1.21, 1.63],
    [4.91, 1.18, 1.74, 1.17, 0.24, 2.27],
    [11.47, 1.75, 1.83, 1.14, 0.66, 2.17],
    [6.96, 8.07, 2.61, 0.92, 3.47, 2.38],
    [13.51, 5.13, 1.14, 2.25, 1.56, 1.74],
  ]) {
    use(x, z, 1);
    for (let j = 0; j < 13; j++) {
      const off = range(-0.18, 0.35);
      const len = range(0.21, 0.88);
      const start = phase + random() * (span - len);
      wave(
        x,
        z,
        rx + off,
        rz + off * 0.8,
        start,
        len,
        range(0.004, 0.014),
        pick([0x976453, 0xe8ac73, 0xffdd8b, 0xffffca, 0x8fc3a3]),
        0.005,
      );
    }
  }
  // Backlit scales and tiny rolled chips. Concentrate them against the bank,
  // where a current would drop them. Leave the wheel tracks almost bare.
  for (let i = 0; i < 420; i++) {
    const cx = range(2.5, 13.5),
      cz = range(1.47, 10.52);
    if (edge(cx, cz) < -0.04 || map.warps.some((w) => hypot(cx - w.x, cz - w.z) < 0.65)) continue;
    use(cx, cz, 1);
    const seed = range(-0.48, 0.48);
    for (let j = 0; j < 7; j++) {
      const x = cx + jitter(0.34),
        z = cz + jitter(0.22);
      const d = edge(x, z);
      if (d < 0.01 || random() > 0.086 + 0.91 * exp(-sq(d * 4.63))) continue;
      const r = range(0.016, 0.07) * (d > 0.25 ? 0.58 : 1);
      const c =
        d > 0.22
          ? pick([0xe1a066, 0xa15f54, nacre])
          : pick([0x316e77, 0x5b6369, 0x324b63, 0xc9a481, 0xffdea4]);
      const row = mesh.p.length / 3;
      for (let k = 0; k < 6; k++) {
        const a = (k * tau) / 6;
        const u = r * cos(a),
          v = r * range(0.37, 0.76) * sin(a);
        pt(x + u, 0.003, z + v + seed * u, c, 0.51 + 0.31 * cos(a + 0.73));
      }
      cap(row, 6, pt(x + 0.23 * r, 0.009 + 0.18 * r, z - 0.12 * r, c, 1.31));
    }
  }

  // Sample the finished ledges once for planting. Interpolate in the same
  // triangles as the mesh so a coral foot never floats over a folded seam.
  const ledges = [...batches.values()].filter((b) => b.kind === 0).map((b) => ({ p: b.p, i: b.i.slice() }));
  function ledge(x, z) {
    let h = 0;
    for (const { p, i } of ledges) {
      for (let k = 0; k < i.length; k += 3) {
        const a = i[k] * 3,
          b = i[k + 1] * 3,
          c = i[k + 2] * 3;
        if (
          x < min(p[a], p[b], p[c]) ||
          x > max(p[a], p[b], p[c]) ||
          z < min(p[a + 2], p[b + 2], p[c + 2]) ||
          z > max(p[a + 2], p[b + 2], p[c + 2])
        )
          continue;
        const dx = x - p[a],
          dz = z - p[a + 2];
        const u = p[b] - p[a],
          v = p[b + 2] - p[a + 2],
          w = p[c] - p[a],
          q = p[c + 2] - p[a + 2];
        const det = u * q - v * w;
        if (abs(det) < 1e-7) continue;
        const s = (dx * q - dz * w) / det,
          t = (u * dz - v * dx) / det;
        if (s >= 0 && t >= 0 && s + t <= 1) h = max(h, (1 - s - t) * p[a + 1] + s * p[b + 1] + t * p[c + 1]);
      }
    }
    return h;
  }

  // Twisted kelp blades, folded along a light-catching spine. New growth
  // at the lip is golden green, the old fronds have dark, blue-green feet.
  function fronds(x, y, z, size, count) {
    const tip = pick([0xc9ef65, 0x8ad957, 0x5be0a5, 0xf4d261]);
    for (let j = 0; j < count; j++) {
      const a = (tau * j) / count + jitter(0.19),
        bend = jitter(1.1);
      const length = size * range(0.57, 1.27),
        w = length * range(0.089, 0.177);
      const reach = range(0.34, 0.77);
      const hue = mix(tip, jade, random() * 0.7);
      let last;
      for (let i = 0; i < 4; i++) {
        const t = i / 4,
          theta = a + bend * t;
        const r = length * reach * t ** 1.21;
        const width = w * (0.16 + 0.84 * sin(t * PI));
        const first = mesh.p.length / 3;
        const c = i < 2 ? mix(deep, tide, i) : mix(jade, hue, (t - 0.42) * 2.4);
        for (let k = -1; k <= 1; k++) {
          const f = r + (k === 0 ? width * 0.44 : 0);
          pt(
            x + f * cos(theta) + k * width * sin(theta),
            y + length * (t - 0.18 + 0.16 * sin(t * PI) - reach * 0.57 * t * t),
            z + f * sin(theta) - k * width * cos(theta),
            c,
            k === 0 ? 1.38 : 0.74,
          );
        }
        if (i) {
          quad(last, first, first + 1, last + 1);
          quad(last + 1, first + 1, first + 2, last + 2);
        }
        last = first;
      }
      const end = pt(
        x + length * reach * cos(a + bend),
        y + length * (0.82 - 0.57 * reach),
        z + length * reach * sin(a + bend),
        hue,
        1.31,
      );
      mesh.i.push(last, end, last + 1, last + 1, end, last + 2);
    }
  }

  // Fans of golden tube sponges with a shadowed throat and rolled lip.
  function cups(x, y, z, size, count) {
    for (let j = 0; j < count; j++) {
      const a = j * 2.4,
        r = size * sqrt(j) * 0.24,
        h = size * range(0.6, 1.34);
      const u = x + r * cos(a),
        v = z + r * sin(a);
      const radius = size * range(0.112, 0.21);
      let last;
      for (const [level, w, c] of [
        [-0.36, 0.53, wine],
        [0.6, 0.96, rose],
        [0.93, 1.03, amber],
        [1, 0.86, nacre],
        [0.98, 0.62, amber],
        [0.73, 0.55, wine],
      ]) {
        const row = mesh.p.length / 3;
        for (let i = 0; i < 7; i++) {
          const t = (tau * i) / 7;
          pt(
            u + 0.19 * h * level * cos(a) + radius * w * cos(t),
            y + h * level,
            v + 0.19 * h * level * sin(a) + radius * w * sin(t),
            c,
            1 + 0.21 * cos(t),
          );
        }
        if (last !== undefined) join(last, row, 7);
        last = row;
      }
      cap(last, 7, pt(u, y + h * 0.62, v, ink));
    }
  }

  // Branches grow in a fan with paired, upward-reaching fork tips.
  function coral(x, y, z, s, yaw) {
    function branch(nodes) {
      let last;
      for (const [a, b, r, c] of nodes) {
        const row = mesh.p.length / 3;
        for (let j = 0; j < 6; j++) {
          const t = (j * tau) / 6;
          pt(
            x + s * (a * cos(yaw) + r * cos(t)),
            y + s * b,
            z + s * (a * sin(yaw) - b * 0.34 + r * sin(t)),
            c,
            1 + 0.2 * cos(t),
          );
        }
        if (last !== undefined) join(last, row, 6);
        last = row;
      }
      cap(
        last,
        6,
        pt(mesh.p[last * 3] - s * 0.025, mesh.p[last * 3 + 1] + s * 0.034, mesh.p[last * 3 + 2], nacre),
      );
    }
    branch([
      [0, -0.22, 0.115, plum],
      [-0.07, 0.26, 0.084, wine],
      [0.09, 0.53, 0.067, rose],
      [-0.04, 0.76, 0.056, rose],
      [0.08, 0.99, 0.029, 0xffcca0],
    ]);
    for (const sign of [-1, 1]) {
      const lift = jitter(0.08);
      branch([
        [-0.05, 0.12, 0.07, wine],
        [sign * 0.31, 0.32, 0.078, 0xe43d59],
        [sign * 0.32, 0.48, 0.061, rose],
        [sign * 0.49, 0.64 + lift, 0.053, rose],
        [sign * 0.51, 0.79 + lift, 0.026, 0xffc587],
      ]);
      branch([
        [sign * 0.334, 0.46, 0.048, rose],
        [sign * 0.22, 0.62, 0.043, rose],
        [sign * 0.255, 0.82 + lift, 0.026, 0xffc587],
      ]);
      branch([
        [sign * 0.21, 0.26, 0.053, wine],
        [sign * 0.58, 0.39, 0.052, rose],
        [sign * 0.68, 0.57 + lift, 0.03, 0xffbb8a],
      ]);
    }
  }

  // Prism roots disappear into the rock, with the pale colour concentrated
  // at the far faces. Vary the cut and lean of every shard in a spray.
  function spray(x, y, z, s, warm = false) {
    for (let i = 0; i < 6; ++i) {
      const a = i * 2.4 + 0.36;
      const l = i ? s * range(0.37, 0.82) : s;
      const r = l * range(0.13, 0.23),
        spread = i ? 0.39 : 0;
      const tip = warm ? 0xffdb80 : ice;
      const mid = warm ? 0xff7554 : 0x1acdcc;
      const u = x + s * spread * cos(a) * 0.65,
        v = z + s * spread * sin(a) * 0.65;
      let last;
      for (const [level, w, c] of [
        [-0.27, 0.54, plum],
        [0.21, 1, warm ? wine : deep],
        [0.66, 0.86, mid],
        [0.79, 0.63, tip],
      ]) {
        const row = mesh.p.length / 3;
        for (let j = 0; j < 6; j++) {
          const t = a + (j * PI) / 3;
          pt(
            u + l * level * spread * cos(a) + r * w * cos(t),
            y + l * (level + 0.056 * sin(t)),
            v + l * level * spread * sin(a) + r * w * sin(t),
            c,
            [0.51, 1.63, 0.79, 1.2, 0.37, 1.17][j],
          );
        }
        if (last !== undefined) join(last, row, 6);
        last = row;
      }
      cap(last, 6, pt(u + l * spread * cos(a), y + l, v + l * spread * sin(a), pearl, 1.82));
    }
  }

  // Set the broad, colourful fans against dark rock. Smaller colonies
  // live on the cut edges, always outside the sliding footprint of a rock.
  const gardens = [
    [2.29, 0.53, 1.07, coral],
    [3.11, 0.76, 0.68, spray],
    [4.77, 0.35, 0.59, coral],
    [5.19, 0.57, 0.42, spray],
    [6.89, 0.41, 0.59, spray],
    [7.8, 1.25, 0.79, coral],
    [9.23, 0.63, 1.13, spray],
    [9.78, 1.28, 0.55, coral],
    [10.02, 1.63, 0.34, cups],
    [11.96, 0.46, 0.51, coral],
    [12.58, 0.63, 0.74, spray],
    [14.04, 1.07, 0.94, coral],
    [15.36, 2.77, 1.24, spray],
    [14.59, 3.89, 0.72, coral],
    [15.11, 5.64, 0.81, coral],
    [14.57, 6.29, 0.63, spray],
    [15.65, 7.21, 0.47, cups],
    [3.02, 2.16, 0.51, cups],
    [2.54, 3.41, 0.74, spray],
    [1.54, 4.64, 1.16, coral],
    [2.59, 4.79, 0.48, cups],
    [1.34, 6.08, 0.61, spray],
    [0.93, 7.38, 0.91, coral],
    [1.56, 8.18, 0.56, spray],
    [1.38, 9.58, 0.78, coral],
    [2.95, 8.01, 0.22, cups],
    [5.18, 4.53, 0.49, spray],
    [5.79, 4.86, 0.25, cups],
    [8.19, 5.12, 0.44, coral],
    [8.74, 5.46, 0.45, spray],
    [8.26, 5.78, 0.22, cups],
    [11.71, 4.57, 0.43, coral],
    [11.17, 4.8, 0.29, spray],
    [12.01, 4.91, 0.19, cups],
    [5.24, 8.78, 0.35, spray],
    [6.22, 8.91, 0.39, coral],
    [7.55, 9.11, 0.68, spray],
    [8.39, 9.14, 0.44, cups],
    [9.11, 8.26, 0.41, spray],
    [10.96, 8.43, 0.41, spray],
    [11.58, 8.57, 0.26, cups],
    [12.31, 8.04, 0.5, coral],
    [13.74, 8.24, 0.61, spray],
    [14.61, 8.29, 0.29, cups],
    [6.59, 11.54, 0.36, coral],
    [5.01, 11.34, 0.36, spray],
    [3, 11.24, 0.33, spray],
    [2.17, 11.21, 0.31, cups],
  ];
  for (const [x, z, s, grow] of gardens) {
    const y = ledge(x, z);
    use(x, z);
    if (grow === spray) spray(x, y - 0.035, z, s, z > 10.5);
    else if (grow === cups) cups(x, y - 0.035, z, s, 5);
    else coral(x, y - 0.035, z, s, jitter(0.68));
    const f = min(0.64, s * 0.8);
    for (let j = -1; j <= 1; j += 2) {
      const u = x + 0.44 * s * j,
        v = z + 0.17 * s;
      if (edge(u, v) < -0.19) fronds(u, ledge(u, v) - 0.035, v, f, 8);
    }
  }

  // A scallop fossil marks each passage. Its fan opens above the two
  // vaults and lies almost flush with the worn tread of the southern cuts.
  for (const { x, z, vault, warm } of passages) {
    const hue = warm ? rose : jade,
      accent = warm ? nacre : ice;
    const base = warm ? wine : deep;
    use(x, z, vault ? 0 : 1);
    const n = 36;
    const pivot = pt(x, vault ? 2.005 : 0.013, z + (vault ? -0.374 : 0.321), accent);
    let prev;
    for (const [r, c, k] of [
      [0.11, base, 1],
      [0.29, hue, 1],
      [0.56, accent, 0.87],
      [0.66, hue, 0.92],
      [0.83, hue, 1],
      [0.91, accent, 1.35],
      [1, base, 1],
    ]) {
      const row = mesh.p.length / 3;
      for (let j = 0; j <= n; j++) {
        const a = (j / n - 0.5) * 2.23,
          ridge = cos((j * PI) / 2);
        const shell = r * (1 - 0.053 * ridge);
        const u = shell * sin(a),
          v = shell * cos(a);
        const f = 0.27 * sin(PI * r) + 0.11 * ridge * r;
        if (vault)
          pt(x + u * 0.6, 2.005 + v * 0.64, z - 0.374 - 0.23 * v + 0.29 * f, c, k * (1 - 0.28 * ridge));
        else pt(x + u * 0.39, 0.013 + 0.021 * f, z + 0.321 - v * 0.53, c, k * (1 - 0.23 * ridge));
        if (j === 0) continue;
        if (prev === undefined) mesh.i.push(pivot, row + j, row + j - 1);
        else quad(prev + j - 1, prev + j, row + j, row + j - 1);
      }
      prev = row;
    }
    use(x, z);
    if (vault) {
      for (const s of [-1, 1]) {
        stone(x + s * 0.51, 2.02, z - 0.56, 0.27, 0.23, 0.23, s * 0.33, slate, tide);
        fronds(x + s * 0.51, 2.17, z - 0.52, 0.34, 8);
        for (let i = 0; i < 4; ++i)
          stone(
            x + s * (0.5 + 0.046 * i),
            1.83 - 0.122 * i,
            z - 0.46,
            0.109,
            0.169,
            0.108,
            s * 0.23,
            base,
            i === 1 ? accent : hue,
            7,
          );
      }
      stone(x, 1.96, z - 0.361, 0.129, 0.185, 0.128, 0.3, base, accent, 11);
    } else {
      // Stone cheeks darken and drop below the lip in the same cadence
      // as the treads. No obstruction on the east-west approach.
      for (const s of [-1, 1]) {
        for (let i = 0; i < 5; i++) {
          const u = x + s * (0.63 + 0.024 * i),
            v = z + 0.784 + 0.172 * i;
          stone(
            u,
            -0.236 - i * 0.071,
            v,
            0.17 + 0.025 * i,
            0.46 - i * 0.046,
            0.245,
            s * 0.3,
            ink,
            mix(tide, slate, i / 4),
            8,
          );
        }
        stone(x + s * 0.59, 0.11, z + 0.73, 0.108, 0.14, 0.141, 0.5, base, accent);
      }
    }
  }

  // Low fans and scattered chips soften the joins between the submarine
  // terraces. Test every clump against the neighbouring free tile first.
  for (const [x, z, s] of [
    [2.42, 1.46, 0.55],
    [3.78, 0.91, 0.52],
    [5.07, 1.23, 0.27],
    [6.93, 1.57, 0.59],
    [7.92, 1.76, 0.49],
    [9.07, 1.81, 0.51],
    [10.12, 0.68, 0.39],
    [12.04, 0.96, 0.34],
    [13.43, 1.56, 0.69],
    [14.8, 1.51, 0.52],
    [14.5, 2.68, 0.62],
    [14.97, 4.9, 0.65],
    [15.7, 5.51, 0.49],
    [15.1, 7.19, 0.65],
    [13.17, 7.82, 0.53],
    [13.86, 8.84, 0.61],
    [11.45, 8.8, 0.38],
    [8.57, 9.31, 0.53],
    [7.83, 10.04, 0.65],
    [7.15, 11.14, 0.51],
    [5.7, 11.54, 0.36],
    [5.55, 9.11, 0.32],
    [2.4, 11.73, 0.46],
    [1.43, 10.63, 0.56],
    [0.86, 9.04, 0.57],
    [1.87, 7.14, 0.54],
    [1.32, 5.12, 0.53],
    [2.02, 3.43, 0.69],
    [2.51, 2.25, 0.46],
    [5.49, 4.96, 0.25],
    [8.45, 5.9, 0.28],
    [11.5, 5.03, 0.22],
  ]) {
    use(x, z);
    for (let j = 0; j < 6; ++j) {
      const u = x + jitter(s * 0.68),
        v = z + jitter(s * 0.52);
      const k = min(s * range(0.56, 1.24), -edge(u, v) * 1.05);
      if (k < 0.09) continue;
      const y = ledge(u, v);
      if (y < 0.16 || y + k * 0.75 > skyline(u, v) + 0.24) continue;
      if (j === 0 || j === 4) fronds(u, y - 0.025, v, k, 9);
      else {
        const r = k * range(0.17, 0.39);
        stone(
          u,
          y - r * 0.36,
          v,
          r,
          r * 0.89,
          r * 0.84,
          random() * tau,
          deep,
          pick([0x24ad87, 0x80bd68, 0x278882, 0x497670, 0x998485]),
          6,
        );
      }
    }
  }

  // Brine pearls and isolated pinpoints of spray between the pendent shells.
  // The highlights are modelled, including the tiny facets at their tips.
  function glint(x, y, z, r, c) {
    const face = pt(x, y, z + r * 0.12, pearl, 2.35);
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 4,
        length = i % 2 ? r * 0.18 : r;
      pt(x + length * cos(a), y + length * sin(a), z - length * sin(a) * 0.58, c, 1.81);
    }
    for (let i = 0; i < 8; i++) mesh.i.push(face, face + i + 1, face + 1 + ((i + 1) % 8));
  }
  for (const [x, z, h, l, warm] of bells) {
    use(x, z);
    if (l < 0.71 || x < 2.5 || x > 13.5) continue;
    for (let j = 0; j < 7; j++) {
      const px = x + pick([-1, 1]) * l * range(0.28, 0.44);
      const py = h - l * range(0.37, 0.99),
        pz = z + range(0.08, 0.3);
      if (edge(px, pz) > -0.04) continue;
      glint(px, py, pz, j === 0 ? 0.058 : range(0.011, 0.029), warm ? nacre : ice);
    }
  }
  for (const [x, z] of [
    [4.6, 2.12],
    [6.26, 5.93],
    [8.76, 6.88],
    [11.72, 5.96],
    [2.96, 6.26],
    [10.98, 2.12],
    [13.27, 4.29],
    [3.93, 9.71],
  ]) {
    use(x, z, 1);
    stroke((t) => [x + 0.13 * (2 * t - 1), z], 4, 0.013, pearl, 0.019);
    stroke((t) => [x + 0.033 * (2 * t - 1), z + 0.078 * (2 * t - 1)], 4, 0.014, pearl, 0.02);
  }

  const surface = new T.MeshStandardMaterial({ vertexColors: true });
  for (const { p, c, i, kind } of batches.values()) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
    g.setIndex(i);
    g.computeVertexNormals();
    const part = new T.Mesh(g, surface);
    part.userData.fieldMaterial = kind;
    root.add(part);
  }
}
