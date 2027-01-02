// Granite Cave • the last chamber off 1F
export const name = "Granite Cave • Steven’s Room";
export const indoor = true;
// LOCALID_GRANITE_CAVE_STEVEN. The field owns gfx 134, movement and the hide flag.
export const actors = { 1: 8 };

export default function alcove({ T, root, map, random }) {
  const { PI, sin, cos, abs, min, max, hypot, exp, floor, round } = Math;
  const tau = PI * 2;
  const between = (a, b) => a + (b - a) * random();
  const pick = (list) => list[floor(random() * list.length)];
  const clamp = (x) => max(0, min(1, x));
  const smooth = (a, b, x) => T.MathUtils.smoothstep(x, a, b);
  const mix = (a, b, t) => a + (b - a) * t;
  const paint = new Map();
  function tint(c) {
    if (c.isColor) return c;
    if (!paint.has(c)) paint.set(c, new T.Color(c));
    return paint.get(c);
  }
  const wash = (a, b, t) => tint(a).clone().lerp(tint(b), clamp(t));
  const pos = [],
    rgb = [],
    indices = [];
  function vertex(x, y, z, c, k = 1) {
    const color = tint(c);
    rgb.push(k * color.r, k * color.g, k * color.b);
    return pos.push(x, y, z) / 3 - 1;
  }
  function strip(a, b, n, loop = true) {
    for (let i = 0; i < (loop ? n : n - 1); ++i) {
      const j = (i + 1) % n;
      indices.push(a + i, b + i, b + j, a + i, b + j, a + j);
    }
  }
  function crown(a, n, center) {
    for (let i = 0; i < n; ++i) indices.push(a + i, center, a + ((i + 1) % n));
  }

  const steven = map.events.find((e) => e.id === 1);
  const gate = map.warps[0];
  const open = (x, z) => !map.solid(round(x), round(z));
  const rocks = [];
  for (let z = 0; z < map.height; z++)
    for (let x = 0; x < map.width; x++) {
      const id = map.tile(x, z);
      if (id === 0x202 || id === 0x203) rocks.push({ x, z, high: id === 0x202 });
    }

  // Worn granite. Light leaks across the sill, then pools on a patch of
  // warm silt around the handoff. Keep the walking surface at boot height.
  const cool = 0x469fa3,
    umber = 0x633e42;
  function ground(x, z) {
    const dx = x - steven.x,
      dz = z - steven.z + 0.42;
    const fleck = sin(x * 17 + z * 7) * sin(13 * z - 9 * x);
    const tide = sin(3.1 * z + 1.8 * x + 0.6 * sin(4 * x)) + sin(5 * z - 3 * x) * 0.36;
    const path = exp(-((x - gate.x + 0.12 * sin(3 * z)) ** 2) * 0.9);
    const pool = exp(-0.33 * dx * dx - 0.42 * dz * dz);
    let shadow = 1;
    for (let v = round(z) - 1; v <= round(z) + 1; ++v) {
      for (let u = round(x) - 1; u <= round(x) + 1; ++u) {
        if (!map.solid(u, v) || (u === gate.x && v < gate.z)) continue;
        const d = hypot(max(0, abs(x - u) - 0.39), max(0, abs(z - v) - 0.39));
        shadow = min(shadow, smooth(0, 0.85, d));
      }
    }
    const fold = sin(8.2 * z - 4.5 * x + tide + 0.45 * sin(x * 4));
    const dry = 0.18 * tide + 0.069 * fleck + 0.38 * path + 0.64 * pool + 0.13 * shadow + 0.052 * fold;
    let c = wash(0x995750, 0xedbb82, dry);
    c = wash(0x452939, c, 0.2 + 0.8 * shadow);
    const mineralStain =
      exp(-1.15 * ((x - 3.6) ** 2 + (z - 6.64) ** 2)) +
      exp(-1.36 * ((x - 9.5) ** 2 + (z - 6.53) ** 2)) +
      0.6 * exp(-((x - 10) ** 2 + (z - 8) ** 2));
    c = wash(c, cool, mineralStain * 0.91);
    c = wash(0x19142f, c, smooth(1.41, 3.96, z));
    return c.multiplyScalar((0.96 + 0.05 * fleck + between(-0.055, 0.055)) * (0.6 + 0.4 * shadow));
  }
  const cols = 61,
    rows = 79;
  const grid = [];
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      const x = 3 + i * 0.135 + between(-0.035, 0.035),
        z = 0.55 + j * 0.135 + between(-0.035, 0.035);
      const pigment = ground(x, z);
      // Tuck only a short skirt under each wall. Keep the tunnel floor
      // running back to the dark end of the passage.
      if ((j < 18 && (i < 20 || i > 40)) || (j < 40 && i > 46) || (j < 31 && i < 6)) continue;
      const k = j * cols + i;
      const a = (grid[k] = vertex(x, 0, z, pigment));
      const b = grid[k - 1],
        c = grid[k - cols - 1],
        d = grid[k - cols];
      if (i && j && b !== undefined && c !== undefined && d !== undefined) indices.push(c, b, a, c, a, d);
    }

  const groundEnd = indices.length;

  // A broken elliptical profile works for the larger tors and for small
  // loose spalls. A separate strike and dip keeps adjacent faces distinct.
  function stone(x, y, z, w, h, d, color, top = color, turn = 0, n = 8) {
    const phase = random() * tau,
      u = cos(turn),
      v = sin(turn);
    const slope = between(-0.2, 0.2),
      lean = between(-0.21, 0.21);
    const jamb = z < 3.6 && x > 4.8 && x < 9 && w > 0.36;
    const band = w > 0.46 && sin(4 * x + z * 2) > 0.08;
    const seam = sin(5 * x + 4 * z) > 0.36 ? 0x89b6a5 : 0xf1b976;
    const layers =
      h < 0.09
        ? [
            [1, -0.19, 0.39],
            [0.72, 0.84, 1],
          ]
        : [
            [0.85, -0.97, 0.22],
            [1, 0.19, 0.48],
            ...(w > 0.26 ? [[0.89, 0.55, 0.67]] : []),
            ...(band
              ? [
                  [0.86, 0.61, 0.59],
                  [0.855, 0.66, 0.91],
                  [0.85, 0.71, 1.15],
                  [0.84, 0.73, 0.8],
                ]
              : []),
            [0.8, 0.81, 0.92],
            [0.64, 0.95, 1],
          ];
    for (const [r, t, l] of layers) {
      const a = pos.length / 3;
      for (let i = 0; i < n; i++) {
        const q = (tau * i) / n + phase * 0.25;
        const facet = sin(3 * q + phase) + 0.48 * cos(5 * q - phase);
        const radius = r * (1 + 0.106 * facet);
        const X = w * (radius * cos(q) + t * lean),
          Z = d * radius * sin(q);
        const pinch = t === 0.71 || t === 0.66 ? 0.021 * sin(2 * q + phase) * (t === 0.71 ? 1 : -1) : 0;
        const Y = h * (t + pinch + r * (slope * cos(q) + 0.095 * facet));
        let c = t > 0.9 || (t > 0.75 && facet > 0.25) ? top : color;
        if (t === 0.66 || t === 0.71) c = wash(color, seam, 0.41 + 0.45 * cos(q + phase));
        if (jamb && band) {
          // Follow the dip of the rock around the entrance.
          if (t === 0.55) c = 0x43314a;
          if (t === 0.61) c = 0x235461;
          if (t === 0.66) c = 0x3a958d;
          if (t === 0.71) c = 0xfbc580;
          if (t === 0.73) c = 0x714149;
        }
        vertex(x + X * u - Z * v, y + Y, z + Z * u + X * v, c, l * (1 + 0.17 * facet));
      }
      if (t > 0) strip(a - n, a, n);
    }
    crown(pos.length / 3 - n, n, vertex(x + w * lean * u, y + h, z + w * lean * v, top, 1.04));
  }

  // Inner foot, first shelf and crest of the three nested cliff lines.
  // The south bank is cut low, even on the step up west of the player.
  // From the left jamb around the room to the right jamb, looking north.
  const shore = [
    //  foot x,z   shelf x,z,h        crest x,z,h
    [6.34, 2.39, 6.04, 1.76, 2.51, 5.54, 0.04, 3.18],
    [6.29, 3.3, 5.88, 2.53, 2.21, 4.66, 0.76, 3.58],
    [5.54, 3.46, 5.13, 2.88, 1.78, 3.46, 0.93, 3.11],
    [4.68, 3.51, 4.16, 2.94, 1.52, 2.2, 1.11, 3.36],
    [4.45, 3.87, 3.79, 3.63, 1.76, 1.45, 1.84, 2.95],
    [4.46, 4.84, 3.62, 4.49, 1.18, 1.16, 3.39, 3.42],
    [4.29, 5.42, 3.4, 4.9, 1.55, 0.98, 4.51, 2.71],
    [3.58, 5.58, 2.91, 5.19, 1.22, 0.57, 5.34, 3.26],
    [3.45, 6.38, 2.6, 6.13, 0.72, 0.46, 6.44, 2.7],
    [3.52, 7.4, 2.5, 7.53, 0.83, 0.68, 7.93, 2.42],
    [3.55, 8.37, 2.73, 8.68, 0.63, 0.37, 9.65, 2.08],
    [4.07, 8.54, 3.43, 9.32, 0.44, 1.23, 10.74, 1.68],
    [5.26, 8.6, 4.76, 9.27, 0.39, 2.59, 11.47, 1.32],
    [5.48, 9.03, 4.83, 9.95, 0.54, 3.75, 12.45, 0.91],
    [5.43, 10.19, 4.94, 10.82, 0.46, 4.89, 12.82, 0.73],
    [5.85, 10.51, 5.62, 11.25, 0.31, 5.71, 12.68, 0.76],
    [7.27, 10.54, 7.13, 11.38, 0.27, 7.1, 12.93, 0.58],
    [8.49, 10.55, 8.37, 11.27, 0.44, 8.41, 12.68, 0.5],
    [10.21, 10.53, 10.58, 11.13, 0.34, 10.41, 12.79, 0.74],
    [10.53, 10.18, 11.2, 10.52, 0.62, 12.16, 12.07, 1.38],
    [10.58, 9.46, 11.52, 9.7, 0.82, 12.98, 10.46, 1.73],
    [10.51, 8.42, 11.22, 8.49, 1.17, 13.18, 8.52, 2.36],
    [10.55, 7.49, 11.37, 7.34, 1.4, 13.48, 7.01, 2.55],
    [10.32, 6.57, 10.91, 6.06, 1.08, 13.04, 5.58, 2.86],
    [9.09, 6.54, 9.83, 5.84, 0.92, 12.64, 4.65, 3.44],
    [8.54, 6.18, 9.24, 5.63, 1.38, 12.94, 3.39, 3.17],
    [8.59, 5.32, 9.39, 4.89, 1.59, 12.32, 2.09, 3.58],
    [8.53, 4.19, 9.13, 3.7, 1.65, 11.48, 1.17, 2.86],
    [8.36, 3.54, 8.96, 2.98, 1.25, 10.42, 0.82, 3.06],
    [7.73, 3.4, 8.16, 2.75, 1.81, 9.17, 0.77, 3.43],
    [7.67, 2.39, 7.88, 1.75, 2.41, 8.54, 0.05, 3.04],
  ];
  const ridge = [];
  shore.forEach((p, i) => {
    if (!i) return;
    const prev = shore[i - 1];
    const count = Math.ceil(hypot(p[0] - prev[0], p[1] - prev[1]) * 3.65);
    const last = i === shore.length - 1;
    for (let j = 0; j < count + (last ? 1 : 0); j++) {
      const t = j === 0 || j === count ? j / count : (j + between(-0.24, 0.24)) / count;
      const [x, z, X, Z, h, u, v, H] = p.map((a, k) => mix(prev[k], a, t));
      const groove = j === count ? 0.1 : between(-1, 1);
      const grain = j === count ? 0 : between(-1, 1);
      ridge.push({ x, z, X, Z, h, u, v, H, groove, grain });
    }
  });
  const n = ridge.length;

  // Folded bands, some barely exposed. Narrow quartz stringers open into
  // thicker seams under the two principal outcrops.
  function wall(tier, profile) {
    profile.forEach(([run, rise, swatch, k], layer) => {
      const a = pos.length / 3;
      ridge.forEach(({ x, z, X, Z, h, u, v, H, groove, grain }, i) => {
        const ripple = sin(i * 0.47 + 0.8 * tier) + 0.4 * cos(i * 0.83);
        const vein = 0.5 + 0.5 * sin(0.21 * i + tier + 0.69 * ripple);
        const r = run === 1 || (tier && !layer) ? run : run + (0.048 + 0.069 * run) * groove + 0.031 * ripple;
        let c = swatch;
        if (c === null) c = wash(tier ? 0x574358 : 0x905c49, tier ? 0x91806e : 0xf9ce80, vein ** 3);
        const t =
          rise === 1 || (tier && !layer) ? rise : rise + 0.037 * grain + 0.056 * ripple + 0.05 * groove;
        let px = mix(x, X, r),
          pz = mix(z, Z, r),
          py = h * t;
        if (tier === 1) {
          px = mix(X, u, r);
          pz = mix(Z, v, r);
          py = mix(h, H, t);
        } else if (tier === 2) {
          px = u + (u - 7) * 0.177 * r;
          pz = v + (v - 6.5) * 0.159 * r;
          py = mix(H, -1.25, rise + 0.08 * sin(rise * PI) * ripple);
        }
        const depth = 1 + 0.18 * grain + 0.164 * groove + 0.056 * ripple;
        vertex(px, py, pz, c, k * depth);
      });
      if (layer) strip(a - n, a, n, false);
    });
  }
  wall(0, [
    [0.06, -0.38, 0x2f2134, 0.42],
    [0.02, 0.09, 0x51313a, 0.63],
    [0.13, 0.3, 0x915347, 0.78],
    [0.29, 0.39, 0xb07455, 0.9],
    [0.33, 0.413, null, 1.07],
    [0.37, 0.475, 0x633e42, 0.74],
    [0.32, 0.62, 0x804744, 0.84],
    [0.43, 0.87, 0xaa6850, 0.87],
    [0.69, 0.988, 0xca8962, 1],
    [1, 1, 0x926057, 0.78],
  ]);
  wall(1, [
    [0, 0, 0x4a2c3a, 0.4],
    [0.1, 0.085, 0x69404a, 0.73],
    [0.23, 0.29, 0x815155, 0.94],
    [0.34, 0.335, 0x875551, 0.82],
    [0.39, 0.36, null, 1],
    [0.44, 0.42, 0x472f43, 0.63],
    [0.49, 0.56, 0x634459, 0.75],
    [0.54, 0.68, 0x654353, 0.83],
    [0.55, 0.704, 0x916562, 0.85],
    [0.61, 0.83, 0x795057, 0.94],
    [0.78, 0.976, 0x9e6860, 0.87],
    [0.87, 0.992, 0x63374c, 0.82],
    [0.9, 0.996, null, 0.71],
    [1, 1, 0x493648, 0.85],
  ]);
  wall(2, [
    [0, 0, 0x483449, 0.76],
    [0.25, 0.01, 0x352b42, 0.72],
    [0.53, 0.15, 0x2b2337, 0.76],
    [0.6, 0.26, 0x382642, 0.83],
    [0.64, 0.29, 0x705053, 0.85],
    [0.69, 0.33, 0x30314a, 0.9],
    [0.73, 0.51, 0x201b32, 0.56],
    [0.87, 0.58, 0x503348, 0.65],
    [0.94, 0.72, 0x221c35, 0.7],
    [0.82, 1, 0x10152a, 0.45],
  ]);

  // The north opening continues behind the two jambs. Roll the cut lip
  // back through the rock into a much cooler, narrowing throat.
  const mouth = [
    [-0.74, -0.2],
    [-0.7, 0.19],
    [-0.76, 0.74],
    [-0.66, 1.18],
    [-0.73, 1.43],
    [-0.49, 1.89],
    [-0.16, 2.12],
    [0.19, 2.21],
    [0.54, 1.94],
    [0.63, 1.58],
    [0.75, 1.23],
    [0.68, 0.72],
    [0.76, 0.34],
    [0.76, -0.19],
  ];
  const arch = [
    [0.73, 0.79, -2.32, 0x110f22],
    [0.9, 0.89, -1.69, 0x22203a],
    [0.83, 0.92, -1.39, 0x322b45],
    [0.89, 0.93, -1.18, 0x422b3a],
    [0.97, 1, -0.71, 0x664042],
    [1, 1, -0.46, 0x312038],
    [1.24, 1.09, -0.26, 0x488985],
    [1.32, 1.11, -0.24, 0xffcf84],
    [1.59, 1.28, -0.28, 0x945041],
    [1.68, 1.36, -0.68, 0xb47657],
    [1.83, 1.37, -1.23, 0x83505a],
    [2.26, 1.43, -1.69, 0x3b2942],
    [2.73, 1.56, -2.55, 0x734658],
    [2.91, 1.61, -3.06, 0x513447],
    [2.95, 1.59, -3.48, 0x30243b],
    [2.9, -0.18, -3.61, 0x131329],
  ];
  const end = vertex(gate.x, -0.18, gate.z - 2.47, 0x100d20);
  arch.forEach(([w, h, d, c], j) => {
    const a = pos.length / 3;
    mouth.forEach(([x, y], i) => {
      const wave = cos(2.6 * i + 0.52 * j);
      vertex(gate.x + x * w, y * h, gate.z + d - 0.15 + 0.092 * wave + 0.16 * abs(x), c, 0.9 + 0.19 * wave);
      if (!j && i) indices.push(end, a + i, a + i - 1);
    });
    if (j) strip(a, a - mouth.length, mouth.length, false);
  });

  const rose = 0x7c4145,
    peach = 0xc57f58,
    dusk = 0x473550;
  // Buttresses jut across the folds and break up the long ledges.
  const tors = [
    [3.61, 1.62, 2.47, 1.21, 1.02, 0.79],
    [4.07, 0.57, 3.41, 0.61, 0.82, 0.58],
    [5.34, 0.64, 3.05, 0.77, 1, 0.43],
    [5.62, 1.73, 2.69, 0.68, 0.54, 0.46],
    [6.06, 0.38, 3, 0.43, 0.85, 0.49],
    [6.09, 1.24, 2.93, 0.38, 0.56, 0.4],
    [7.98, 0.39, 3.15, 0.42, 0.59, 0.32],
    [8.1, 1.11, 2.82, 0.59, 0.79, 0.47],
    [8.78, 1.5, 2.35, 0.92, 0.72, 0.68],
    [9.17, 0.35, 4.16, 0.62, 0.92, 0.94],
    [9.8, 1.47, 4.69, 0.88, 0.73, 0.61],
    [9.09, 0.35, 5.72, 0.61, 0.52, 0.71],
    [10.55, 0.31, 6.07, 0.79, 0.68, 0.46],
    [11.68, 1.17, 6.17, 0.97, 0.82, 0.85],
    [11.29, 0.39, 7.06, 0.72, 0.83, 0.64],
    [10.96, 0.32, 8.73, 0.44, 0.46, 0.62],
    [11.62, 0.83, 9.29, 0.78, 0.82, 0.96],
    [11.21, 0.14, 10.31, 0.76, 0.48, 0.64],
    [10.22, 0.17, 11.11, 0.79, 0.28, 0.54],
    [8.17, 0.14, 11.16, 0.95, 0.34, 0.53],
    [5.29, 0.21, 10.98, 0.76, 0.34, 0.59],
    [5.06, 0.12, 9.57, 0.43, 0.28, 0.75],
    [3.63, 0.22, 9.21, 0.79, 0.38, 0.67],
    [3.01, 0.2, 8.22, 0.58, 0.48, 0.73],
    [2.38, 0.88, 7.43, 0.69, 0.77, 0.88],
    [2.99, 0.16, 6.65, 0.49, 0.43, 0.84],
    [2.82, 0.54, 5.54, 0.72, 0.78, 0.58],
    [3.99, 0.27, 4.89, 0.51, 0.59, 0.65],
    [3.19, 1.33, 4.17, 0.76, 0.91, 0.85],
  ];
  for (const p of tors) stone(...p, rose, peach, between(-0.32, 0.32));
  for (let i = 0; i < ridge.length; i += 3) {
    const { u, v, H, X, Z, h } = ridge[i];
    const r = between(0.42, 1.1);
    stone(
      u,
      H * 0.84,
      v,
      v > 10 ? r * 1.02 : r,
      r * (v > 10 ? 0.34 : 0.84),
      v > 10 ? r * 0.52 : 0.76 * r,
      0x30243a,
      0x59394c,
      random() * (v > 10 ? 0.54 : tau),
    );
    const t = between(0.18, 0.66);
    stone(
      mix(X, u, t),
      mix(h, H, t) * 0.97,
      mix(Z, v, t),
      0.79 * r,
      r * (v > 10 ? 0.23 : 0.64),
      0.59 * r,
      dusk,
      0x895152,
      random() * tau,
    );
  }
  stone(6.79, 2.92, 0.13, 1.64, 0.63, 0.98, 0x482e43, 0x734655, 0.1, 11);
  stone(7.73, 2.74, 0.72, 1.03, 0.64, 0.89, dusk, 0x8b5954);
  stone(6.19, 2.62, 1.39, 0.85, 0.61, 0.62, rose, peach);
  stone(7.87, 2.33, 1.82, 0.68, 0.55, 0.53, rose, peach, -0.36);

  for (const { x, z, high } of rocks) {
    // The fourth pile sits on the raised southwest shelf.
    const y = z === 11 ? 0.56 : 0;
    stone(x + 0.07, y + 0.077, z - 0.05, 0.38, high ? 0.47 : 0.36, 0.38, umber, 0xce915f, -0.16, 9);
    stone(x - 0.21, y + 0.064, z + 0.18, 0.234, 0.215, 0.21, 0x7a4843, 0xcf9162, 0.27);
    stone(x + 0.278, y + 0.028, z + 0.187, 0.136, 0.152, 0.153, rose, peach);
  }

  // Seat the growths on the actual broken rock, including the lip of
  // the arch. Sample only the bedrock so one spray can't lift the next.
  const bed = indices.length,
    rockEnd = pos.length;
  const cells = new Map();
  for (let i = groundEnd; i < bed; i += 3) {
    const a = indices[i] * 3,
      b = indices[i + 1] * 3,
      c = indices[i + 2] * 3;
    const left = floor(3 * min(pos[a], pos[b], pos[c]));
    const right = floor(3 * max(pos[a], pos[b], pos[c]));
    const top = floor(3 * min(pos[a + 2], pos[b + 2], pos[c + 2]));
    const bottom = floor(3 * max(pos[a + 2], pos[b + 2], pos[c + 2]));
    for (let u = left; u <= right; u++)
      for (let v = top; v <= bottom; v++) {
        const key = u + v * 64;
        if (!cells.has(key)) cells.set(key, []);
        cells.get(key).push(i);
      }
  }
  function height(x, z) {
    let y = 0;
    for (const i of cells.get(floor(x * 3) + 64 * floor(z * 3)) ?? []) {
      const a = 3 * indices[i],
        b = 3 * indices[i + 1],
        c = 3 * indices[i + 2];
      if (x < min(pos[a], pos[b], pos[c]) || x > max(pos[a], pos[b], pos[c])) continue;
      const u = pos[b] - pos[a],
        v = pos[b + 2] - pos[a + 2],
        p = pos[c] - pos[a],
        q = pos[c + 2] - pos[a + 2];
      const X = x - pos[a],
        Z = z - pos[a + 2],
        d = u * q - v * p;
      if (abs(d) < 1e-7) continue;
      const l = (X * q - Z * p) / d,
        m = (Z * u - X * v) / d;
      if (l >= 0 && m >= 0 && l + m <= 1)
        y = max(y, pos[a + 1] * (1 - l - m) + pos[b + 1] * l + pos[c + 1] * m);
    }
    return y;
  }

  // Beryl, smoky violet quartz and the much smaller honey-coloured points
  // growing out of the same seams. Facets have independent normals.
  const beryl = [0x20376b, 0x108aa7, 0x35eddb, 0xc2ffed];
  const quartz = [0x402060, 0x5147b6, 0x87b7ff, 0xf1eaff];
  const honey = [0x943538, 0xf97a23, 0xffca53, 0xfff9b2];
  function point(p, c, l = 1) {
    return vertex(p.x, p.y, p.z, c, l);
  }
  function flash(p, r) {
    const a = vertex(p.x, p.y + 0.014, p.z + 0.018, 0xfffeed, 2.4);
    for (let i = 0; i < 8; i++) {
      const q = (i * PI) / 4,
        d = i % 2 ? r * 0.19 : r;
      vertex(
        p.x + d * 0.68 * cos(q),
        p.y + 0.014 + d * 0.75 * sin(q),
        p.z + 0.018 - d * 0.64 * sin(q),
        0xfffbe8,
        1.79,
      );
      indices.push(a, a + 1 + i, a + 1 + ((i + 1) % 8));
    }
  }
  // The western beryl grew in two pulses. Trace the buried termination
  // across the six faces, then cut a narrow polished bevel along each edge.
  // All bands share edges with the body, including at the bevel returns.
  function phantom(base, axis, rot, r, tip) {
    const corners = [];
    for (let i = 0; i < 6; i++) {
      const q = 0.43 + (i * tau) / 6;
      const v = new T.Vector3(1.28 * r * cos(q), 0, r * sin(q)).applyQuaternion(rot);
      const foot = base.clone().addScaledVector(v, 0.74);
      const shoulder = base
        .clone()
        .addScaledVector(axis, 0.73 + 0.065 * cos(2 * q))
        .add(v);
      corners.push({ foot, shoulder, fold: [-0.55, 1, -0.39, -0.68, 0.13, -0.52][i] });
    }
    const bands = [
      [0, 0, 0x242049],
      [0.29, 0, 0x24438a],
      [0.42, 1, 0x166497],
      [0.46, 1, 0x5ae3d9],
      [0.48, 1, 0x164869],
      [0.62, 1, 0x127b92],
      [0.67, 1, 0xffe6a3],
      [0.69, 1, 0x218f99],
      [0.83, 0.4, 0x20caba],
      [1, 0, 0x87ffea],
    ];
    const cut = [];
    corners.forEach((a, i) => {
      const b = corners[(i + 1) % 6];
      for (const u of [0.046, 0.954])
        cut.push({
          foot: a.foot.clone().lerp(b.foot, u),
          shoulder: a.shoulder.clone().lerp(b.shoulder, u),
          fold: mix(a.fold, b.fold, u),
        });
    });
    cut.forEach((a, i) => {
      const b = cut[(i + 1) % cut.length],
        bevel = i % 2 === 1;
      const light = bevel ? 1.32 : [0.46, 1.04, 0.54, 0.77, 0.42, 0.98][i / 2];
      let prev;
      for (const [t, amount, c] of bands) {
        const row = pos.length / 3;
        for (const edge of [a, b]) {
          const p = edge.foot.clone().lerp(edge.shoulder, t + 0.174 * amount * edge.fold);
          point(p, bevel ? wash(c, 0xc1fff9, 0.45 * t) : c, light * (edge === a ? 0.74 : 1.16));
        }
        if (prev !== undefined) strip(prev, row, 2, false);
        prev = row;
      }
      const k = point(a.shoulder, bevel ? 0xffffff : 0x50e5dc, light);
      point(tip, 0xfff7de, 1.55);
      point(b.shoulder, 0xc2fff7, light * 1.38);
      indices.push(k, k + 1, k + 2);
    });
    flash(tip, 0.16);
  }
  function prism(base, dx, h, dz, r, palette, glint = false) {
    const [ink, deep, gem, ice] = palette;
    const axis = new T.Vector3(dx, h, dz);
    const rot = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), axis.clone().normalize());
    const phase = between(0, tau);
    const tip = base.clone().add(axis);
    tip.x += r * 0.18;
    if (glint === "phantom") return phantom(base, axis, rot, r, tip);
    const foot = [],
      shoulder = [];
    for (let i = 0; i < 6; i++) {
      const q = phase + (i * tau) / 6;
      const v = new T.Vector3(cos(q) * r, 0, sin(q) * r).applyQuaternion(rot);
      foot.push(base.clone().addScaledVector(v, 0.9));
      shoulder.push(
        base
          .clone()
          .addScaledVector(axis, 0.71 + 0.066 * sin(q + phase))
          .add(v),
      );
    }
    for (let i = 0; i < 6; i++) {
      const j = (i + 1) % 6,
        a = foot[i],
        b = foot[j],
        c = shoulder[i],
        d = shoulder[j];
      const glow = [0.87, 0.36, 1.08, 0.51, 0.75, 0.46][i];
      const k = point(a, ink, 0.73);
      const wall = wash(deep, gem, glow * 0.78);
      if (r > 0.095) {
        // Two staggered inclusions inside the long faces.
        point(a.clone().lerp(c, 0.24), deep, 0.73 * glow);
        point(b.clone().lerp(d, 0.52), gem, 0.72 * glow);
        point(b, ink, 0.85);
        point(c, wall, 1.21);
        point(d, wall, 0.77);
        indices.push(k, k + 1, k + 2, k, k + 2, k + 3, k + 1, k + 4, k + 5, k + 1, k + 5, k + 2);
        if (i % 2 === 0) {
          const edge = c.clone().lerp(d, 0.045);
          const lift = c.clone().sub(base).add(d).sub(base);
          lift.addScaledVector(axis, -1.42).normalize().multiplyScalar(0.004);
          const l = point(a.clone().lerp(c, 0.15).add(lift), gem);
          point(c.clone().add(lift), ice, 1.81);
          point(edge.add(lift), ice, 1.46);
          indices.push(l, l + 1, l + 2);
        }
      } else {
        point(c, wall, 1.28);
        point(d, wall);
        point(b, deep, 0.54);
        indices.push(k, k + 1, k + 2, k, k + 2, k + 3);
      }
      const cap = point(c, wash(gem, ice, glow * 0.72), 1.28);
      point(tip, ice, 1.36);
      point(d, glow > 0.7 ? ice : deep, 1.48 * glow);
      indices.push(cap, cap + 1, cap + 2);
    }
    if (glint) flash(tip, min(0.16, 0.62 * r));
  }
  const glowCenters = [];
  function cluster(x, z, s, lean, palette, glint = false) {
    const y = height(x, z);
    glowCenters.push({ x, y, z, s, palette });
    stone(
      x,
      y - 0.19 * s,
      z,
      0.35 * s,
      0.245 * s,
      0.32 * s,
      wash(0x4b374b, palette[1], 0.31),
      palette[1],
      0,
      9,
    );
    const origin = new T.Vector3(x, y - 0.14 * s, z);
    prism(origin, lean * s, 1.26 * s, -0.21 * s, 0.217 * s, palette, glint);
    const p = between(0, tau);
    for (let i = 0; i < 9; i++) {
      const q = p + 2.4 * i,
        a = cos(q),
        b = sin(q);
      const length = s * between(0.72, 1.03) * (1 - 0.077 * i) * (b > 0.52 ? 0.74 : 1);
      const foot = origin.clone().add(new T.Vector3(0.15 * a, 0.04, 0.15 * b).multiplyScalar(s));
      const k = i < 3 ? 0.64 : 0.92;
      // Keep the long points growing into the banks above the narrow turns.
      const X = x < 3.5 && a > 0 ? 0.52 * a : a;
      const Z = b > 0 ? (z < 6.5 ? 0.28 : 0.57) * b : b;
      prism(
        foot,
        (k * X + 0.5 * lean) * length,
        (1 - 0.16 * b) * length,
        k * Z * length,
        length * between(0.136, 0.216),
        i === 2 && palette === beryl ? quartz : palette,
      );
    }
  }
  cluster(2.97, 6.68, 1.62, -0.06, beryl, "phantom");
  cluster(2.6, 7.62, 0.78, -0.44, quartz);
  cluster(3.31, 5.86, 0.36, 0.33, beryl);
  cluster(9.72, 5.93, 1.26, 0.27, beryl, true);
  cluster(10.48, 6.28, 0.64, 0.34, quartz);
  cluster(9.03, 5.77, 0.48, -0.18, beryl);
  cluster(11.04, 8.42, 0.67, 0.25, beryl);
  cluster(10.23, 8.06, 0.31, 0.24, beryl);
  cluster(5.09, 5.08, 0.32, -0.28, honey);
  cluster(4.19, 3.42, 0.73, -0.4, honey, true);
  cluster(8.37, 3.08, 0.52, 0.32, beryl);
  cluster(6.04, 2.49, 0.4, -0.24, beryl);
  cluster(4.07, 9.36, 0.48, -0.5, beryl);
  cluster(7.17, 10.11, 0.19, 0.4, honey);
  cluster(10.54, 11.21, 0.61, 0.25, honey);
  cluster(2.02, 10.18, 0.61, -0.26, honey);
  cluster(12.25, 4.2, 0.54, 0.48, honey);

  // Shallow fractures in the floor. The two faces of a seam catch different
  // colours, fading back into intact granite before they reach the actors.
  function seam(nodes, width, color, edge, y) {
    for (let j = 0; j < nodes.length; j++) {
      const [x, z, size] = nodes[j];
      const a = nodes[max(j - 1, 0)],
        b = nodes[min(j + 1, nodes.length - 1)];
      const dx = b[0] - a[0],
        dz = b[1] - a[1],
        s = (width * size) / hypot(dx, dz);
      const k = vertex(x + dz * s, y, z - dx * s, color, 0.73);
      vertex(x, y + 0.002, z, color);
      vertex(x - dz * s * 0.78, y, z + dx * s * 0.78, edge);
      if (j) strip(k, k - 3, 3, false);
    }
  }
  const faults = [
    [
      [3.24, 6.44],
      [3.76, 6.64],
      [4.27, 6.59],
      [4.95, 6.27],
      [5.28, 6.31],
      [5.84, 6.21],
      [6.25, 5.91],
    ],
    [
      [3.38, 7.23],
      [3.94, 7.31],
      [4.28, 7.15],
      [4.92, 6.59],
      [5.37, 6.42],
    ],
    [
      [5.62, 8.97],
      [6.03, 9.18],
      [6.52, 9.25],
      [7.46, 9.09],
      [8, 9.21],
      [8.52, 9.13],
      [8.91, 8.85],
    ],
    [
      [7.94, 9.95],
      [8.47, 9.65],
      [9.17, 9.47],
      [9.59, 9.19],
      [10.02, 8.69],
      [10.19, 7.97],
    ],
    [
      [7.71, 5.43],
      [7.96, 6.08],
      [8.31, 6.38],
      [8.9, 6.57],
      [9.36, 6.9],
      [9.86, 6.97],
      [10.44, 7.25],
    ],
    [
      [8.09, 6.33],
      [8.22, 6.64],
      [8.77, 7.02],
      [9.27, 7.14],
      [9.68, 7.59],
      [9.96, 7.74],
    ],
    [
      [4.55, 3.86],
      [5.15, 3.97],
      [5.55, 4.25],
      [5.88, 4.38],
      [6.16, 4.8],
    ],
  ];
  for (const [i, trace] of faults.entries()) {
    const nodes = [];
    for (let j = 0; j < trace.length - 1; j++) {
      const [x, z] = trace[j],
        [X, Z] = trace[j + 1];
      for (let k = 0; k < 4; k++)
        nodes.push([
          mix(x, X, k / 4) + between(-0.038, 0.038),
          mix(z, Z, k / 4) + between(-0.044, 0.044),
          j + k ? between(0.26, 1.1) : 0.03,
        ]);
    }
    nodes.push([...trace.at(-1), 0.02]);
    const teal = i === 0 || i === 4;
    seam(nodes, 0.034, teal ? 0x738578 : 0xab7358, teal ? 0x9dc7a1 : 0xe9bd83, 0.001);
    const side = nodes.slice(2, -3).map(([x, z, s]) => [x - 0.044, z + 0.089 + 0.047 * sin(4 * x), s]);
    seam(side, 0.015, 0x924e43, 0xf3cc8d, 0.005);
  }

  // Broad, flush flakes at the threshold. Tiny angular chips concentrate
  // along the outside of the walk, leaving the middle of the scene quiet.
  const threshold = [
    [7.02, 2.63, 0.66, 0.23, 0x4f3741],
    [6.87, 3.13, 0.43, 0.22, 0x946258],
    [7.42, 3.19, 0.18, 0.15, 0x987365],
    [7.14, 3.54, 0.4, 0.21, 0xab735c],
    [6.56, 3.76, 0.27, 0.19, 0x9c6854],
    [6.86, 4.08, 0.41, 0.234, 0xc38759],
    [7.51, 4.04, 0.24, 0.18, 0xab775d],
    [7.43, 4.46, 0.32, 0.174, 0xdba16a],
  ];
  for (const [x, z, w, d, c] of threshold) stone(x, 0, z, w, 0.014, d, c, c, between(-0.17, 0.17), 8);
  const chips = [0x96594d, 0xb47351, 0xf1c182, 0xc78b66, 0xd69a60];
  function flake(x, y, z, r, turn, c) {
    const a = cos(turn) * r,
      b = sin(turn) * r,
      s = between(0.25, 0.69);
    const k = vertex(x - a, y, z - b, c, 0.79);
    vertex(x - 0.28 * a + b * s, y + 0.006, z - 0.28 * b - a * s, c, 1.06);
    vertex(x + a, y, z + b, c, 1.04);
    vertex(x + 0.38 * a - b * s, y, z + 0.38 * b + a * s, c, 0.62);
    indices.push(k, k + 2, k + 1, k, k + 3, k + 2);
  }
  for (let i = 0; i < 181; i++) {
    const X = between(3.44, 10.55),
      Z = between(3.51, 10.54);
    if (!open(X, Z) || hypot(X - steven.x, Z - steven.z + 0.55) < 1.22) continue;
    const outer = !open(X - 0.57, Z) || !open(X + 0.57, Z) || !open(X, Z - 0.57) || !open(X, Z + 0.57);
    if (!outer && random() < 0.46) continue;
    const phase = between(-0.83, 0.54),
      c = pick(chips);
    if (outer && random() < 0.72) {
      const r = between(0.073, 0.211);
      stone(X, -0.002, Z, r, 0.008 + r * 0.04, 0.74 * r, umber, c, phase, 7);
    }
    for (let j = 0, count = between(4, 11); j < count; j++) {
      const x = X + between(-0.29, 0.29),
        z = Z + between(-0.23, 0.23);
      if (!open(x, z)) continue;
      const r = between(0.021, 0.083) * (outer ? 1 : 0.79);
      flake(x, 0.002 + random() * 0.006, z, r, phase + between(-0.26, 0.26), j % 3 ? pick(chips) : c);
    }
  }
  for (const [u, v] of [
    ...rocks.map(({ x, z }) => [x, z]),
    [3.43, 6.64],
    [9.67, 6.5],
    [4.72, 8.53],
    [10.42, 9.18],
  ]) {
    for (let i = 0; i < 24; i++) {
      const a = random() * tau,
        R = between(0.33, 0.77);
      const x = u + R * cos(a),
        z = v + R * sin(a);
      if (!open(x, z)) continue;
      const r = between(0.028, 0.14) * (1.64 - R);
      const c = R < 0.43 ? rose : pick(chips);
      stone(x, -0.003, z, r, r * 0.12, 0.63 * r, c, c, random() * tau, 6);
    }
  }

  // Darken tight clefts and bounce light from the coloured crystal beds
  // into the neighbouring rock. These are baked pigments, not point lights.
  for (let i = 0; i < rockEnd; i += 3) {
    const x = pos[i],
      y = pos[i + 1],
      z = pos[i + 2];
    let shade = 0;
    for (let j = 0; j < 12; j++) {
      const q = (j * tau) / 12,
        d = j % 2 ? 0.33 : 0.79;
      shade += clamp((height(x + d * cos(q), z + d * sin(q)) - y) / d - 0.31);
    }
    const rim = smooth(4.45, 7.63, hypot(x - 7, (z - 6.65) * 1.14));
    const ao = (1 - 0.059 * shade) * (1 - rim * 0.52);
    rgb[i] *= ao;
    rgb[i + 1] *= ao;
    rgb[i + 2] *= ao + 0.115 * rim;
    for (const g of glowCenters) {
      const d = ((x - g.x) ** 2 + (z - g.z) ** 2 + (y - g.y - 0.12) ** 2) / (0.63 * g.s * g.s);
      if (d > 3) continue;
      const f = 0.27 * exp(-1.42 * d);
      const c = tint(g.palette[2]);
      rgb[i] += f * c.r;
      rgb[i + 1] += f * c.g;
      rgb[i + 2] += f * c.b;
    }
  }

  // Small colonies in the damp seams. Folded leaves open out of pillows
  // of moss. On the higher shelves the outer stems trail over the edge.
  const moss = 0x637f30,
    shade = 0x244d39,
    lime = 0xadd34f;
  function leaf(x, y, z, a, r, h, w, arch, c, tip) {
    const u = cos(a),
      v = sin(a);
    const side = (t, s, l, col, b) =>
      vertex(x + r * u * t + w * v * s, y + h * t + l, z + r * v * t - w * u * s, col, b);
    const k = side(0, 0, 0, shade, 0.61);
    side(0.46, -1, arch, c, 1.07);
    side(0.41, 0, arch + w * 0.57, c, 1.24);
    side(0.46, 1, arch, c, 0.82);
    side(0.77, -0.69, 0.68 * arch, tip, 0.84);
    side(0.77, 0.69, 0.68 * arch, c, 1.08);
    side(1, 0, 0, tip, 1.14);
    indices.push(
      k,
      k + 1,
      k + 2,
      k,
      k + 2,
      k + 3,
      k + 1,
      k + 4,
      k + 2,
      k + 2,
      k + 5,
      k + 3,
      k + 4,
      k + 6,
      k + 2,
      k + 2,
      k + 6,
      k + 5,
    );
  }
  function fern(x, y, z, a, s) {
    const u = cos(a),
      v = sin(a);
    for (let i = 0; i <= 7; i++) {
      const t = i / 7,
        X = x + s * t * u,
        Y = y + s * t * (1.47 - 1.18 * t),
        Z = z + s * t * v;
      const w = s * (0.017 - 0.012 * t),
        k = vertex(X + w * v, Y, Z - w * u, lime);
      vertex(X - w * v, Y, Z + w * u, moss);
      if (i) indices.push(k - 2, k, k - 1, k, k + 1, k - 1);
      if (i === 0) continue;
      const r = s * (0.25 - 0.182 * t * t);
      for (const side of [-1, 1])
        leaf(
          X,
          Y,
          Z,
          a + side * (1.18 - 0.64 * t),
          r,
          r * (0.86 - 1.02 * t),
          0.29 * r,
          0.18 * r,
          i % 2 ? 0x498338 : 0x669f32,
          lime,
        );
    }
  }
  function caps(x, y, z, s) {
    for (const [dx, dz, r] of [
      [0, 0, 0.142],
      [0.151, 0.11, 0.094],
      [-0.138, 0.18, 0.071],
    ]) {
      const X = x + dx * s,
        Z = z + dz * s,
        R = r * s;
      const n = 8;
      const rings = [
        [0.26, -1.3, 0x916050],
        [0.21, 1.19, 0xffda90],
        [1, 1.22, 0xffcb61],
        [0.92, 1.46, 0xdc5327],
        [0.64, 1.78, 0xff8533],
      ];
      for (const [radius, h, c] of rings) {
        const k = pos.length / 3;
        for (let i = 0; i < n; i++) {
          const q = (tau * i) / n;
          vertex(
            X + R * (radius * cos(q) - 0.11 * h),
            y + R * (h + 0.16 * radius * sin(q)),
            Z + R * radius * sin(q),
            c,
            0.92 + 0.17 * cos(q),
          );
        }
        if (h > 0) strip(k - n, k, n);
      }
      crown(pos.length / 3 - n, n, vertex(X - 0.21 * R, y + R * 1.91, Z, 0xffbe50));
    }
  }
  function garden(x, z, s, kind) {
    const y = height(x, z),
      a = random() * tau;
    stone(x, y - 0.076 * s, z, 0.329 * s, 0.148 * s, 0.241 * s, shade, moss, a, 9);
    for (let i = 0; i < 11; i++) {
      const q = a + 2.4 * i,
        r = s * between(0.13, 0.48);
      const X = x + r * cos(q),
        Z = z + r * 0.81 * sin(q),
        Y = height(X, Z);
      if (abs(Y - y) > 0.43 || open(X, Z)) continue;
      const w = between(0.054, 0.178) * s;
      stone(X, Y - 0.024 * s, Z, w, w * 0.52, 0.82 * w, shade, i % 3 ? 0x789234 : 0x3c663f, q, 6);
    }
    for (let i = 0; i < 11; i++) {
      const q = a + i * 2.4,
        r = between(0.19, 0.46) * s,
        t = i / 11;
      leaf(
        x,
        y + 0.007 * s,
        z,
        q,
        r * (1 - 0.67 * t),
        r * (0.23 + 0.95 * t),
        r * 0.174,
        r * 0.26,
        i % 2 ? 0x3e913d : 0x5d9a28,
        i % 3 ? lime : 0x72bd48,
      );
    }
    if (kind === "fern")
      for (let i = 0; i < 4; i++) fern(x, y + 0.06 * s, z, a + i * 2.4, between(0.43, 0.78) * s);
    if (kind === "caps") caps(x, y + 0.035 * s, z, s);
  }
  for (const p of [
    [3.44, 2.52, 1.34, "fern"],
    [4.9, 2.86, 0.77],
    [5.58, 3.01, 0.67, "caps"],
    [6.15, 1.67, 0.67],
    [7.79, 1.89, 0.69],
    [8.94, 2.69, 1.14, "fern"],
    [9.28, 3.51, 0.84],
    [10.28, 4.76, 0.78, "caps"],
    [11.78, 5.83, 1.12, "fern"],
    [11.05, 6.92, 0.65],
    [11.24, 7.48, 0.55],
    [11.02, 9.29, 0.91, "caps"],
    [10.77, 10.12, 0.73],
    [9.78, 11.45, 0.78],
    [7.77, 11.34, 0.94, "fern"],
    [6.44, 11.06, 0.6],
    [5.16, 9.65, 0.63],
    [4.52, 9.12, 0.72, "caps"],
    [3.16, 8.3, 0.77, "fern"],
    [2.29, 7.04, 0.59],
    [3.61, 5.23, 0.98, "caps"],
    [3.12, 4.59, 0.93, "fern"],
    [3.95, 4.03, 0.61],
    [1.61, 5.61, 0.88],
    [1.87, 9.14, 0.64],
    [12.54, 8.19, 1.12],
  ])
    garden(...p);

  function cascade(x, z, reach, drop, tilt) {
    const start = height(x, z);
    let y = start;
    for (let i = 0; i <= 12; i++) {
      const t = i / 12,
        bend = 1 - (1 - t) ** 3;
      const X = x + tilt * bend + 0.038 * sin(t * 8),
        Z = z + reach * bend;
      const Y = max(start - drop * t * t, min(start + 0.08, height(X, Z)));
      y = max(y - 0.16, Y);
      const w = 0.014 - 0.009 * t;
      const k = vertex(X - w, y + 0.024, Z + 0.014, 0x4d842f);
      vertex(X + w, y + 0.024, Z + 0.014, lime);
      if (i) indices.push(k - 2, k, k + 1, k - 2, k + 1, k - 1);
      if (i > 0) {
        const r = between(0.11, 0.18) * (1 - 0.46 * t);
        leaf(
          X,
          y + 0.02,
          Z + 0.014,
          i % 2 ? 0.41 : 2.73,
          r,
          -r,
          0.47 * r,
          0.041,
          0x549231,
          i % 3 ? 0x9abe37 : 0xd2db4b,
        );
      }
    }
  }
  cascade(3.37, 2.73, 0.81, 1.08, 0.04);
  cascade(3.64, 2.72, 0.67, 0.71, 0.16);
  cascade(5.49, 3, 0.54, 0.58, 0.08);
  cascade(8.89, 2.76, 0.84, 0.92, -0.24);
  cascade(9.14, 2.85, 0.83, 0.66, 0.01);
  cascade(11.55, 5.93, 0.76, 1.14, -0.37);
  cascade(11.76, 5.96, 0.69, 0.73, -0.23);
  cascade(3.3, 5.04, 0.54, 0.52, -0.15);

  // Small flashes of feldspar and mica on the granite. Follow the slope of
  // the host triangle so the pale edge only shows on the exposed surface.
  const vec = (i) => new T.Vector3().fromArray(pos, 3 * indices[i]);
  for (let i = groundEnd; i < bed; i += 3) {
    const a = vec(i),
      u = vec(i + 1).sub(a),
      v = vec(i + 2).sub(a);
    const normal = u.clone().cross(v),
      area = normal.length();
    if (area < 0.047 || normal.y < 0.13 * area || random() > 0.165) continue;
    const p = a.addScaledVector(u, 0.33).addScaledVector(v, 0.33);
    if (p.y < 0.14 || p.y < height(p.x, p.z) - 0.011 || p.z > 12.55) continue;
    normal.normalize();
    const along = new T.Vector3(normal.y, -normal.x, 0).normalize();
    const down = along.clone().cross(normal);
    const warm = sin(p.x * 4 + p.z * 2) > 0;
    for (let j = 0, count = 1 + floor(random() ** 2 * 3); j < count; j++) {
      const l = min(0.095, area * 0.46) * between(0.42, 1);
      const r = l * between(0.27, 0.62);
      const center = p
        .clone()
        .addScaledVector(normal, 0.008)
        .addScaledVector(down, r * (j - 1) * 2.1)
        .addScaledVector(along, l * sin(j * 5));
      const edge = warm ? 0xbe805b : 0x98766a;
      const k = point(center.clone().addScaledVector(along, -l), edge, 0.79);
      point(center.clone().addScaledVector(down, -r), j ? edge : 0xe3ac70);
      point(center.clone().addScaledVector(along, l), edge);
      point(center.clone().addScaledVector(down, 0.78 * r), 0x643a42);
      indices.push(k, k + 2, k + 1, k, k + 3, k + 2);
    }
  }

  const g = new T.BufferGeometry();
  g.setIndex(indices);
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
  g.computeVertexNormals();
  const mesh = new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }));
  mesh.name = name;
  root.add(mesh);
}
