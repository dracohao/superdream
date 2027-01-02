// East gallery. The field owns local 1 (gfx 59), the flagged Escape Rope
// at (9,19). In particular the empty alcove must survive a return visit.
export const name = "Magma Hideout • 3F East";
export const indoor = true;
export const actors = {};

export default function eastGallery({ T, root, map, random }) {
  const { sin, cos, PI, exp, abs, floor, round, min, max, hypot } = Math;
  const tau = 2 * PI;
  const range = (a, b) => a + (b - a) * random();
  const wobble = (a) => range(-a, a);
  const pick = (a) => a[floor(a.length * random())];
  const clamp = (t) => max(0, min(t, 1));
  const smooth = (a, b, t) => T.MathUtils.smoothstep(t, a, b);
  const mix = (a, b, t) => a + (b - a) * t;
  const pigment = new Map();
  function ink(c) {
    if (c.isColor) return c;
    if (!pigment.has(c)) pigment.set(c, new T.Color(c));
    return pigment.get(c);
  }
  const wash = (a, b, t) => ink(a).clone().lerp(ink(b), clamp(t));
  const fire = new T.Color(2.18, 0.21, 0.012);
  const amber = new T.Color(2.34, 0.69, 0.067);
  const hot = new T.Color(2.34, 1.31, 0.39);
  const basalt = 0x392538,
    ash = 0x654653,
    wine = 0x612335,
    rust = 0x994039;
  const iron = 0x283043,
    steel = 0x566078,
    silver = 0xa5b5c1,
    pearl = 0xf1e1bc;
  const red = 0xb52130,
    vermilion = 0xf0462e,
    brass = 0xc16b32,
    gold = 0xffb34d;
  const gate = map.warps.find((w) => w.to === "24.93");
  const exit = map.warps.find((w) => w.to === "24.91");
  const stairs = [];
  let pump;
  for (let z = 0; z < map.height; z++)
    for (let x = 0; x < map.width; x++) {
      const tile = map.tile(x, z);
      if (tile === 0x2af) stairs.push({ x, z });
      if (tile === 0x365) pump = { x: x + 0.5, z: z + 0.5 };
    }

  // Batch in the same five-tile neighbourhoods culled by the field camera.
  const parts = new Map();
  let g;
  function at(x, z) {
    const key = floor((x + 0.5) / 5) + 64 * floor((z + 0.5) / 5);
    if (!parts.has(key)) parts.set(key, { p: [], c: [], i: [] });
    g = parts.get(key);
  }
  function v(x, y, z, c, k = 1) {
    const tint = ink(c);
    g.c.push(tint.r * k, tint.g * k, tint.b * k);
    return g.p.push(x, y, z) / 3 - 1;
  }
  function quad(a, b, c, d) {
    g.i.push(a, b, c, a, c, d);
  }
  function stitch(a, b, n, loop = true) {
    for (let i = 0; i < (loop ? n : n - 1); i++) {
      const j = (i + 1) % n;
      quad(a + i, b + i, b + j, a + j);
    }
  }
  function cap(a, n, center, flip = false) {
    for (let i = 0; i < n; i++) {
      const b = a + ((i + 1) % n);
      if (flip) g.i.push(a + i, b, center);
      else g.i.push(a + i, center, b);
    }
  }

  // Turned collars, end caps and rolled shoulders. Radius is independent
  // of the axis so a single profile can wrap vertical and horizontal pipes.
  function turn(x, y, z, rows, n = 12, axis = "y") {
    const point = (u, h, w, c, k) =>
      axis === "y"
        ? v(x + u, y + h, z + w, c, k)
        : axis === "z"
          ? v(x + u, y - w, z + h, c, k)
          : v(x + h, y - u, z + w, c, k);
    for (const [i, [h, r, c, k = 1]] of rows.entries()) {
      const start = g.p.length / 3;
      for (let j = 0; j < n; j++) {
        const a = ((j + 0.5) * tau) / n;
        point(r * cos(a), h, r * sin(a), c, k * (0.94 + 0.06 * cos(3 * a + 0.4)));
      }
      if (i) stitch(start - n, start, n);
      if (i === rows.length - 1) cap(start, n, point(0, h, 0, c, k));
    }
  }
  function casing(x, y, z, w, h, d, color, lip = color, cut = 0.08) {
    const u = w / 2,
      l = d / 2,
      c = min(cut, 0.75 * u, 0.75 * l),
      r = min(0.045, c * 0.58, h * 0.24);
    for (const [t, b, k, col] of [
      [0, r, 0.49, color],
      [r, 0, 0.76, color],
      [h - r, 0, 1, color],
      [h, r, 1, lip],
    ]) {
      const a = g.p.length / 3,
        X = u - b,
        Z = l - b,
        f = c - 0.52 * b;
      for (const [dx, dz] of [
        [X, -Z + f],
        [X, Z - f],
        [X - f, Z],
        [-X + f, Z],
        [-X, Z - f],
        [-X, -Z + f],
        [-X + f, -Z],
        [X - f, -Z],
      ])
        v(x + dx, y + t, z + dz, col, k);
      if (t) stitch(a - 8, a, 8);
    }
    cap(g.p.length / 3 - 8, 8, v(x, y + h, z, lip));
  }
  function pipe(points, r, c, n = 8, loop = false) {
    const nodes = points.map((p) => new T.Vector3(...p));
    let u = new T.Vector3(1, 0, 0);
    const first = g.p.length / 3;
    for (const [i, p] of nodes.entries()) {
      const prev = nodes[i - 1] ?? (loop ? nodes.at(-1) : p);
      const next = nodes[i + 1] ?? (loop ? nodes[0] : p);
      const t = next.clone().sub(prev).normalize();
      if (abs(t.dot(u)) > 0.97) u.set(0, abs(t.y) > 0.9 ? 0 : 1, abs(t.y) > 0.9 ? 1 : 0);
      const s = u.clone().cross(t).normalize();
      u = t.clone().cross(s);
      const a = g.p.length / 3;
      for (let j = 0; j < n; j++) {
        const angle = (tau * j) / n;
        const q = p
          .clone()
          .addScaledVector(u, r * cos(angle))
          .addScaledVector(s, r * sin(angle));
        v(q.x, q.y, q.z, c, 0.9 + 0.1 * cos(2 * angle));
      }
      if (i) stitch(a - n, a, n);
    }
    const last = g.p.length / 3 - n;
    if (loop) stitch(last, first, n);
    else {
      cap(first, n, v(...points[0], c), true);
      cap(last, n, v(...points.at(-1), c));
    }
  }

  // A lobed fracture profile. Some outcrops split along a second vein,
  // leaving a dark undercut and a narrow line of sun on the broken rim.
  function rock(x, y, z, w, h, d, base, top, angle = 0, layered = false, n = 8) {
    const phase = random() * tau,
      lean = wobble(0.22),
      tilt = wobble(0.17);
    const seam = wash(top, 0xf29455, random() * 0.52);
    const rows =
      h < 0.09
        ? [
            [-0.29, 1, base, 0.63],
            [0.72, 0.82, top, 0.9],
          ]
        : [
            [-0.54, 0.81, basalt, 0.42],
            [0.14, 1, base, 0.64],
            ...(layered
              ? [
                  [0.39, 0.96, base, 0.9],
                  [0.49, 0.88, seam, 0.94],
                  [0.51, 0.77, base, 0.56],
                  [0.59, 0.86, base, 0.91],
                ]
              : []),
            [0.76, 0.83, base, 1],
            [0.93, 0.63, top, 1],
          ];
    for (const [l, [t, r, c, k]] of rows.entries()) {
      const a = g.p.length / 3;
      for (let i = 0; i < n; i++) {
        const b = (tau * i) / n + phase,
          f = 0.102 * sin(3 * b + phase) + 0.046 * cos(5 * b - 0.6 * phase);
        const X = w * (r * (1 + f) * cos(b) + lean * t),
          Z = d * r * (1 + f) * sin(b);
        const Y = h * (t + r * (tilt * cos(b) + 0.68 * f + 0.045 * sin(b * 2 + t)));
        v(
          x + X * cos(angle) - Z * sin(angle),
          y + Y,
          z + X * sin(angle) + Z * cos(angle),
          c,
          k * (1 + 1.28 * f),
        );
      }
      if (l) stitch(a - n, a, n);
    }
    cap(g.p.length / 3 - n, n, v(x + lean * w * cos(angle), y + h, z + lean * w * sin(angle), top, 1.04));
  }

  // Wind polished tuff. The joints in the walking surface follow the flow
  // of the rock, while the wear follows the two crossings and the item spur.
  const machine = (x, z) => abs(x - pump.x) < 1 && abs(z - pump.z) < 1;
  const open = (x, z) => !map.solid(round(x), round(z));
  const pool = (x, z) => z >= 17 && z <= 21 && x >= 9 && x <= 22 && map.solid(x, z) && !machine(x, z);
  function edge(x, z) {
    let wall = 1.3,
      heat = 1.3;
    for (let j = round(z) - 1; j <= round(z) + 1; j++)
      for (let i = round(x) - 1; i <= round(x) + 1; i++) {
        if (!map.solid(i, j)) continue;
        const gap = hypot(max(0, abs(x - i) - 0.46), max(0, abs(z - j) - 0.46));
        if (pool(i, j)) heat = min(heat, gap);
        else wall = min(wall, gap);
      }
    return [wall, heat];
  }
  function dust(x, z) {
    const [wall, heat] = edge(x, z);
    const a = sin(2.4 * z + x * 1.7 + 0.7 * cos(x * 3 - z)),
      b = cos(8 * z - 4 * x + 1.3 * a);
    const s = sin(21 * z + 7 * x + 2 * b) * cos(x * 13 - z * 6);
    const dx = x - gate.x + 0.12 * sin(3 * z) + 0.42 * smooth(16, 18, z);
    const travel =
      exp(-1.13 * dx * dx) +
      0.48 * exp(-2 * (z - 21) ** 2) +
      0.6 * exp(-1.6 * ((x - 9) ** 2 + (z - 19.4) ** 2));
    const vein = 0.13 * a + 0.073 * b + 0.076 * s + 0.093 * sin(31 * x + 29 * z);
    let c = wash(0x855056, 0xedd098, 0.32 + 0.56 * travel + 0.73 * vein);
    c = wash(0x423144, c, 0.07 + 0.93 * smooth(0.01, 0.57, wall + 0.048 * b));
    c = wash(c, 0xc55738, 0.8 * (1 - smooth(0.03, 0.47, heat)));
    c = wash(c, 0x261825, 1 - smooth(-0.83, 1.92, z));
    return c.multiplyScalar(0.99 + 0.07 * s + 0.042 * b);
  }
  // The bank uses these same displacements, including at the inside corners.
  const warp = (x, z) => [
    x + 0.05 * sin(6 * z + x) + 0.025 * sin(11 * z + 5 * x),
    z + 0.044 * cos(4 * x - z) + 0.027 * sin(12 * x + 4 * z),
  ];
  const unit = 6;
  for (let z = 0; z <= 21; z++)
    for (let x = 8; x <= 23; x++) {
      if (z < 16 && abs(x - 16) > min(7, 3 + z * 0.55)) continue;
      if ((z === 16 && x > 20) || (z > 16 && !open(x, z) && !machine(x, z))) continue;
      at(x, z);
      // A buried tile only needs the rim under the adjoining landings.
      const buried = map.solid(x, z);
      const border = [];
      for (let j = 0; j <= unit; j++)
        for (let i = 0; i <= unit; i++) {
          if (buried && i && j && i < unit && j < unit) continue;
          const [u, w] = warp(x - 0.5 + i / unit, z - 0.5 + j / unit);
          const t = v(u, 0, w, dust(u, w));
          if (buried) {
            const slot = j === 0 ? i : i === unit ? unit + j : j === unit ? 3 * unit - i : 4 * unit - j;
            border[slot] = t;
          } else if (i && j) quad(t - unit - 2, t - 1, t, t - unit - 1);
        }
      if (buried) {
        const center = v(x, 0, z, basalt);
        for (let i = 0; i < border.length; i++) g.i.push(border[i], center, border[(i + 1) % border.length]);
      }
    }

  // The two folds of the chamber flare at different rates. The small
  // reversals at rows 11 and 13 leave the cartridge's offset pockets open.
  const west = [
    [14.63, -2.7],
    [14.59, 0.5],
    [15.18, 1.68],
    [15.42, 2.65],
    [14.52, 3.66],
    [14.44, 4.6],
    [13.56, 5.54],
    [13.45, 6.6],
    [12.52, 7.62],
    [12.42, 8.63],
    [11.54, 9.58],
    [11.44, 10.5],
    [11.39, 12.27],
    [10.73, 12.47],
    [9.46, 12.52],
    [9.39, 14.42],
    [8.52, 15.57],
    [8.46, 16.5],
    [8.67, 17.84],
    [8.43, 18.62],
    [8.48, 20.75],
    [8.41, 21.8],
    [8.14, 22.54],
  ];
  const east = [
    [17.46, -2.7],
    [17.48, 0.56],
    [16.82, 1.55],
    [16.58, 2.65],
    [17.51, 3.64],
    [17.57, 4.53],
    [18.47, 5.63],
    [18.58, 6.52],
    [19.5, 7.64],
    [19.6, 8.62],
    [20.42, 9.41],
    [20.68, 10.06],
    [21.58, 10.66],
    [21.54, 12.44],
    [22.8, 13.55],
    [23.03, 15.4],
    [22.61, 17.47],
    [22.66, 20.41],
    [22.84, 21.8],
    [23.14, 22.54],
  ];
  function wallX(profile, z) {
    const i = profile.findIndex((p) => p[1] > z);
    if (i <= 0) return profile[i === 0 ? 0 : profile.length - 1][0];
    const [x, a] = profile[i - 1],
      [u, b] = profile[i];
    return mix(x, u, (z - a) / (b - a));
  }
  for (const side of [-1, 1]) {
    const profile = side < 0 ? west : east;
    // Long tide marks on the hot inner face, glass-black on the back.
    for (let run = 0; run < 6; run++) {
      const begin = -2.7 + run * 4.21;
      at(wallX(profile, begin + 2) + side * 2, begin + 2);
      let last;
      for (let i = 0; i <= 29; i++) {
        const z = begin + (4.21 * i) / 29,
          x = wallX(profile, z);
        const phase = 1.92 * z + side * 1.47,
          wave = sin(phase) + 0.37 * cos(z * 6.7);
        const groove = sin(z * 9.8 + side * 4 + 0.9 * wave) + 0.54 * cos(z * 17);
        const near = 1 - 0.37 * smooth(16, 22, z);
        const h = (1.34 + 0.203 * wave + 0.065 * groove + 0.48 * (1 - smooth(1, 6, z))) * near;
        const heat = side < 0 ? smooth(15, 17, z) * (1 - smooth(17.6, 18.9, z)) : smooth(13, 16, z);
        const seam = wash(0x705062, 0xde975e, (0.5 + 0.5 * cos(phase * 0.75 + groove * 0.28)) ** 4);
        const start = g.p.length / 3;
        const section = [
          [-0.18, -0.89, 0x3b1927],
          [-0.06, -0.33, wash(0x4e2232, fire, heat * 0.69)],
          [0.01, 0.025, wash(basalt, 0xef5020, heat * 0.69)],
          [0.12, 0.18, 0x803642],
          [0.19, 0.36, 0x754052],
          [0.28, 0.43, seam],
          [0.31, 0.456, 0x5e2936],
          [0.27, 0.56, 0x7d3437],
          [0.36, 0.81, 0x684053],
          [0.48, 0.92, 0x9c6160],
          [0.67, 0.97, 0x865058],
          [0.96, 1, 0x683344],
          [1.11, 0.96, 0x492839],
          [1.15, 1.33, 0x753343],
          [1.3, 1.5, 0x744a53],
          [1.57, 1.61, 0x593c50],
          [1.96, 1.6, 0x583047],
          [2.34, 1.78, 0x452435],
          [2.65, 2.02, 0x48334a],
          [3.35, 2.11, 0x4a2b42],
          [4.2, 1.86, 0x281e33],
          [4.62, 1.6, 0x231c31],
          [4.85, 1.17, 0x201b2f],
          [4.89, 0.62, 0x1f192d],
          [4.98, -0.52, 0x17132b],
        ];
        for (const [d, r, c] of section) {
          const k = smooth(0, 0.6, d),
            dx = d + (0.045 + 0.056 * k) * groove + 0.126 * k * sin(phase + d * 2);
          const outer = smooth(2.1, 4.32, d);
          const y =
            r < 0 ? r : r * mix(h, 1.34 * near, outer) + k * (0.079 * sin(4.6 * z + d * 3) + 0.028 * groove);
          v(
            x + side * mix(dx, d + 0.08 * wave, outer),
            y,
            z,
            c,
            (0.86 + 0.124 * groove + 0.078 * wave) * (1 - 0.55 * smooth(1.65, 3.92, d)),
          );
        }
        if (i) {
          if (side < 0) stitch(start, last, section.length, false);
          else stitch(last, start, section.length, false);
        }
        last = start;
      }
    }
    // Split columns, stepping out of the strata in overlapping fans.
    for (let rank = 0; rank < 3; rank++) {
      for (let z = -2 + random(); z < 22.4; z += range(0.61, 1.27) * (1 + rank * 0.24)) {
        const w = range(0.42, 0.83) + 0.17 * rank,
          d = w * range(0.69, 1.3);
        const x = wallX(profile, z) + side * (0.31 + w * 0.81 + 1.24 * rank);
        const height = (range(1.05, 2.3) + rank * 0.8) * (1 - 0.43 * smooth(15.6, 22, z));
        at(x, z);
        const glass = 0.5 + 0.5 * cos(z * 0.93 + side * rank + 0.43 * x);
        const base = wash(
          pick([0x864042, 0x693745, 0x7b3538, 0x462b43]),
          0x25233c,
          0.27 + 0.23 * rank + 0.32 * glass,
        );
        rock(
          x,
          0.1,
          z,
          w,
          height,
          d,
          base,
          wash(base, wash(0xd28262, 0x767599, glass), range(0.2, 0.73) / (rank + 1)),
          wobble(0.44),
          rank !== 2,
          8,
        );
        if (rank === 0)
          for (let i = 0; i < 4; i++) {
            const r = range(0.11, 0.34),
              u = z + wobble(0.56);
            rock(
              wallX(profile, u) + side * (r * 0.65 + 0.05),
              -0.045,
              u,
              r,
              range(0.18, 0.69),
              r * 1.24,
              0x663645,
              0xaf6956,
              wobble(0.36),
              false,
              6,
            );
          }
      }
    }
  }

  // Cooling joints exposed in three broken fans behind the pipe runs.
  // Each shaft tapers into an oblique fracture with a thin polished lip.
  for (const [side, z0, height] of [
    [-1, 4.6, 2.73],
    [1, 10.9, 3.08],
    [-1, 15.7, 2.29],
  ]) {
    for (const [along, depth, r, rise] of [
      [-1.02, 1.06, 0.47, 0.73],
      [-0.43, 1.21, 0.54, 0.93],
      [0.28, 1.37, 0.6, 1],
      [0.96, 1.18, 0.39, 0.78],
      [0.62, 0.65, 0.41, 0.65],
      [-0.12, 0.58, 0.36, 0.73],
    ]) {
      const z = z0 + along,
        x = wallX(side < 0 ? west : east, z) + side * depth;
      at(x, z);
      const h = height * rise,
        phase = z * 0.51;
      for (const [t, width, c] of [
        [0, 1.16, 0x271b30],
        [0.65, 1, 0x392c46],
        [0.93, 0.96, 0x51415c],
        [0.97, 0.89, 0x96869a],
        [1, 0.74, 0x635a76],
      ]) {
        const a = g.p.length / 3;
        for (let i = 0; i < 6; i++) {
          const angle = phase + (i * tau) / 6,
            u = cos(angle),
            w = sin(angle);
          v(
            x + r * (u * width + side * t * 0.36),
            t ? t * (h + r * (0.31 * u - 0.18 * w)) : -0.54,
            z + r * (width * w + t * along * 0.51),
            c,
            0.88 + 0.32 * sin(2 * angle) + 0.18 * w,
          );
        }
        if (t) stitch(a - 6, a, 6);
        if (t === 1) cap(a, 6, v(x + r * side * 0.36, h, z + r * along * 0.51, 0x584c68));
      }
    }
  }

  // Split two neighbouring sections apart with a jagged, recessed hot
  // joint. The narrow strip is fused to both sides even over an undercut.
  function fissure(a, b, n, seed) {
    let prev = a;
    for (const [s, depth, tint] of [
      [-0.19, 0.004, 0x541e2b],
      [-0.117, 0.016, fire],
      [0, 0.03, amber],
      [0.122, 0.012, fire],
      [0.191, 0.003, 0x67222c],
    ]) {
      const start = g.p.length / 3;
      for (let j = 0; j < n; j++) {
        const i = 3 * (a + j),
          l = 3 * (b + j);
        const t = 0.5 + 0.197 * sin(j * 1.8 + seed) + s * (0.78 + 0.54 * cos(j * 2.4 + seed));
        const u = mix(g.p[i], g.p[l], t),
          y = mix(g.p[i + 1], g.p[l + 1], t),
          w = mix(g.p[i + 2], g.p[l + 2], t);
        const glow = smooth(1, 4, j) * (1 - smooth(9, 12, j));
        const front = smooth(4, 7, j);
        v(u, y - depth * (1 - front), w - depth * front, wash(0x472137, tint, glow));
      }
      stitch(start, prev, n, false);
      prev = start;
    }
    stitch(b, prev, n, false);
  }
  // Each crossing has a rolled basalt sill on either side. The rear talus
  // drops away quickly so the next landing is visible over the near lip.
  function sill(left, right, z, side) {
    const count = Math.ceil((right - left) * 7);
    at((left + right) * 0.5, z);
    let old;
    for (let i = 0; i <= count; i++) {
      const x = mix(left, right, i / count);
      const t = abs(x - 16) - 0.44,
        wave = sin(x * 4 + z * 5) + 0.51 * cos(7 * x - z);
      const flute = sin(13 * x + 0.6 * wave + z) + 0.41 * cos(x * 19 - z);
      const rise = smooth(0, 0.55, t);
      const height = 0.25 + rise * (0.247 + 0.102 * wave + 0.079 * flute + 0.067 * cos(4 * z + 0.84 * t));
      const cut = round(count * (0.53 + 0.25 * sin(2 * z + side)));
      const heat = exp(-((i - cut) ** 2) * 0.068);
      const coal = wash(0x79323b, fire, 0.88 * heat * (0.71 + 0.29 * sin(6 * x + z)));
      const patina = clamp(0.24 + 0.28 * wave + 0.27 * sin(5 * z + side) + 0.33 * heat);
      const crown = wash(0xce916b, 0x593951, patina);
      const cooled = 0.5 + 0.5 * sin(x * 1.48 + 0.82 * z + 0.32 * wave);
      const surface = [
        [-0.6, -0.13, 0x532337],
        [-0.44, 0.09, 0x763636],
        [-0.31, 0.65, 0x9c473d],
        [-0.17, 0.91, 0xb25b42],
        [-0.04, 1, crown],
        [0.13, 0.94, crown],
        [0.23, 0.81, 0x903b37],
        [0.234, 0.62, 0x56233a],
        [0.241, 0.53, coal],
        [0.32, 0.46, 0x9d4437],
        [0.377, 0.28, 0x803338],
        [0.44, 0.018, 0x492130],
        [0.59, -0.13, 0x351b2b],
      ];
      const a = g.p.length / 3;
      for (const [d, r, c] of surface) {
        const dx = rise * 0.028 * sin(12 * d + x * 2);
        const dz = 0.043 * flute + 0.058 * wave + 0.016 * sin(8 * d + x * 5);
        const slate = wash(0x282037, 0x767189, r ** 4);
        v(
          x + dx,
          r * height,
          z + d + dz,
          wash(c, slate, (0.24 + 0.58 * cooled) * (1 - heat)),
          0.89 + 0.103 * flute + 0.06 * wave,
        );
      }
      if (i === cut && count > 13) fissure(old, a, surface.length, z);
      else if (i) stitch(a, old, surface.length, false);
      old = a;
    }
    for (let x = left + 0.2; x < right - 0.11; x += range(0.27, 0.68)) {
      const r = range(0.13, 0.35);
      if (abs(x - 16) < 0.58 + r) continue;
      const h = range(0.28, 0.62);
      rock(
        x,
        0.045,
        z + range(-0.11, 0.24),
        r,
        h,
        r * range(0.65, 1.1),
        0x84363c,
        0xc6714b,
        wobble(0.25),
        random() < 0.36,
        7,
      );
    }
  }
  for (const { z } of stairs) {
    sill(z === 13 ? 10.59 : wallX(west, z) - 0.73, 15.56, z, -1);
    sill(16.44, z === 11 ? 20.39 : wallX(east, z) + 0.58, z, 1);
  }
  // The pinched ends of the two blind galleries bend back one tile.
  for (const [x, z, w, h, d] of [
    [20.66, 10.03, 1.07, 0.78, 0.51],
    [20.04, 10.18, 0.47, 0.54, 0.37],
    [20.09, 10.9, 0.36, 0.55, 0.49],
    [11.04, 12.14, 0.51, 0.77, 0.65],
    [11.08, 12.94, 0.52, 0.55, 0.48],
    [21.36, 14.01, 1.26, 0.98, 0.65],
    [20.19, 14.19, 0.61, 0.62, 0.53],
    [22.44, 14.54, 1.1, 1.33, 0.64],
    [21.58, 15.13, 0.87, 0.81, 0.55],
  ]) {
    at(x, z);
    rock(x, -0.03, z, w, h, d, 0x803336, 0xcd704e, 0.08, true, 10);
  }

  // Cut sections through the lower lava tubes. The charcoal skin turns
  // incandescent at the edge and curls under the melt.
  function bank(points) {
    const line = [];
    for (let j = 1; j < points.length; j++) {
      const [x, z] = points[j - 1],
        [u, w] = points[j],
        n = unit * hypot(u - x, w - z);
      for (let i = 0; i < n; i++) line.push(warp(mix(x, u, i / n), mix(z, w, i / n)));
    }
    line.push(warp(...points.at(-1)));
    let prev;
    for (const [i, [x, z]] of line.entries()) {
      const [X, Z] = line[max(0, i - 1)],
        [U, W] = line[min(line.length - 1, i + 1)];
      const len = hypot(U - X, W - Z),
        dx = (Z - W) / len,
        dz = (U - X) / len;
      const f = sin(x * 7 + z * 9) + 0.48 * cos(x * 13 - z * 17);
      const rows = [
        [0, 0, dust(x, z)],
        [0.045, -0.036, 0xa54d3b],
        [0.071, -0.088, 0x71303a],
        [0.032, -0.16, 0x4c2235],
        [0.055, -0.26, 0xa92c1c],
        [0.112, -0.355, fire],
        [0.19, -0.64, amber],
      ];
      const a = g.p.length / 3;
      for (const [d, h, c] of rows) {
        const r = d * (1 + 0.41 * f);
        v(x + r * dx, h * (1 + 0.083 * f), z + r * dz, c, d === 0 ? 1 : 0.87 + 0.14 * f);
      }
      if (i) stitch(a, prev, rows.length, false);
      prev = a;
    }
  }
  at(11.5, 18.5);
  bank([
    [8.5, 16.5],
    [14.5, 16.5],
    [14.5, 20.5],
    [9.5, 20.5],
    [9.5, 18.5],
    [8.5, 18.5],
  ]);
  at(19, 18);
  bank([
    [19.5, 21.5],
    [19.5, 18.5],
    [16.5, 18.5],
    [16.5, 16.5],
    [20.5, 16.5],
    [20.5, 15.5],
  ]);

  function melt(x, z) {
    const curl = sin(2.84 * x + 1.95 * z) + 0.69 * cos(3.7 * z - 1.42 * x);
    const fold = sin(5.7 * z - 2.1 * x + 2 * curl) + 0.42 * sin(9.5 * x + 5.6 * z + curl);
    const eddy = sin(10.3 * hypot(x - 12.45, z - 18.5) + 1.6 * curl);
    const y = -0.405 + 0.026 * curl + 0.016 * fold + 0.011 * eddy;
    const t = clamp(0.41 + 0.25 * curl + 0.22 * fold + 0.14 * eddy);
    const c = wash(0x831423, fire, smooth(0.02, 0.79, t));
    return [y, c.lerp(amber, 0.69 * t ** 3)];
  }
  for (const [X, Z, w, d] of [
    [8, 16, 7, 5],
    [16, 15, 4, 4],
    [20, 15, 3.5, 4],
    [19, 19, 4.5, 3.5],
  ]) {
    at(X + w / 2, Z + d / 2);
    const cols = w * 8 + 1;
    for (let j = 0; j <= d * 8; j++)
      for (let i = 0; i < cols; i++) {
        const x = X + i / 8,
          z = Z + j / 8;
        const [y, c] = melt(x, z),
          a = v(x, y, z, c);
        if (i && j) quad(a - cols - 1, a - 1, a, a - cols);
      }
  }
  // Detached rafts. Each one has a bright rolled edge, a torn face,
  // then a buckled plate of basalt with a dark, matte centre.
  function raft(x, z, w, d, angle) {
    const a = random() * tau,
      n = 11,
      h = range(0.06, 0.13);
    const rows = [
      [1.21, -0.045, fire],
      [1.14, 0.007, amber],
      [1.04, 0.028, fire],
      [0.99, 0.04, 0x96212a],
      [0.88, h, 0x342137],
      [0.43, h * 1.1, 0x433049],
    ];
    for (const [l, [r, y, c]] of rows.entries()) {
      const p = g.p.length / 3;
      for (let j = 0; j < n; j++) {
        const t = (tau * j) / n,
          f = 0.18 * cos(3 * t + a) + 0.138 * sin(5 * t - 0.5 * a);
        const u = w * (1 + f) * r * cos(t),
          b = d * (1 + f) * r * sin(t);
        const X = x + u * cos(angle) - b * sin(angle),
          Z = z + u * sin(angle) + b * cos(angle);
        const hotSide = smooth(-0.61, 0.87, sin(3 * t - a) + 0.31 * cos(t));
        const color = l === 1 ? wash(fire, c, hotSide) : l > 3 ? wash(c, 0x9b3732, 0.26 * hotSide) : c;
        v(X, melt(X, Z)[0] + y * (1 + f), Z, color, 0.89 + 0.51 * f);
      }
      if (l) stitch(p - n, p, n);
    }
    cap(g.p.length / 3 - n, n, v(x, melt(x, z)[0] + 1.14 * h, z, 0x302238));
  }
  for (const [x, z, w, d, a] of [
    [9.44, 17.1, 0.54, 0.25, 0.21],
    [10.12, 17.5, 0.32, 0.17, 0.71],
    [9.58, 18.21, 0.78, 0.23, -0.37],
    [10.48, 19.44, 0.67, 0.36, -0.74],
    [10.18, 19.01, 0.38, 0.18, -0.68],
    [11.21, 19.71, 0.53, 0.23, -0.57],
    [12.13, 17.26, 0.88, 0.28, 0.24],
    [11.41, 17.5, 0.31, 0.16, 0.46],
    [13.42, 17.22, 0.44, 0.31, -0.4],
    [13.71, 18.27, 0.34, 0.65, 0.07],
    [13.19, 18.09, 0.19, 0.37, -0.34],
    [13.78, 19.44, 0.54, 0.24, -0.93],
    [12.71, 19.9, 0.49, 0.23, -0.23],
    [17.14, 17.56, 0.34, 0.49, -0.35],
    [18.3, 17.87, 0.66, 0.2, 0.09],
    [18.92, 17.32, 0.48, 0.3, 0.38],
    [19.73, 17.36, 0.19, 0.41, 0.55],
    [20.86, 16.82, 0.25, 0.54, 0.38],
    [21.57, 16.02, 0.44, 0.24, 0.05],
    [22.11, 17.19, 0.37, 0.73, 0.3],
    [21.5, 17.52, 0.21, 0.36, 0.38],
    [20.58, 18.33, 0.71, 0.32, -0.57],
    [21.89, 19.29, 0.56, 0.34, -0.46],
    [21.29, 19.12, 0.32, 0.15, -0.42],
    [20.01, 19.75, 0.41, 0.68, -0.14],
    [20.72, 20.76, 0.3, 0.62, -0.79],
    [21.73, 21.15, 0.58, 0.26, 0.16],
  ]) {
    at(x, z);
    raft(x, z, w, d, a);
  }
  for (const [x, z, r, angle] of [
    [11.85, 18.48, 0.65, 0.4],
    [12.54, 18.72, 0.36, 2.2],
    [13.16, 19.4, 0.22, 0.16],
    [10.96, 17.79, 0.43, 2.99],
    [18.03, 17.31, 0.53, 3.62],
    [20.39, 17.66, 0.67, 2.78],
    [21.21, 19.88, 0.59, -0.16],
    [21.54, 18.15, 0.31, 1.1],
  ]) {
    at(x, z);
    for (let band = 0; band < 3; band++)
      for (let j = 0; j <= 16; j++) {
        const t = j / 16,
          f = sin(t * PI),
          a = angle + t * (3.77 + 0.81 * sin(x * 7 + band)) + band * 0.83,
          p = g.p.length / 3;
        const b = r * (0.38 + 0.25 * band + 0.48 * t + 0.093 * sin(3 * a + x));
        for (let k = -1; k <= 1; k++) {
          const radius = b + k * (0.004 + 0.061 * f);
          const u = x + radius * cos(a),
            w = z + 0.69 * radius * sin(a);
          const core = band === 1 ? hot : amber;
          v(u, melt(u, w)[0] + 0.004 + (0.038 - 0.019 * abs(k)) * f, w, k ? fire : wash(fire, core, f));
        }
        if (j) stitch(p - 3, p, 3, false);
      }
    for (let j = 0; j < 3; j++) {
      const u = x + wobble(0.24),
        w = z + wobble(0.18),
        s = range(0.036, 0.108);
      rock(u, melt(u, w)[0], w, s, 0.83 * s, s, amber, hot, 0, false, 7);
    }
  }

  // Spalled rock along the banks, grading down to flecks in the trail.
  for (let i = 0; i < 1400; i++) {
    const x = range(8.52, 21.46),
      z = range(1.5, 21.48);
    if (
      !open(x, z) ||
      map.tile(round(x), round(z)) === 0x2af ||
      (abs(x - 16) < 0.64 && z > 20.4) ||
      (abs(x - 9) < 0.39 && abs(z - 19) < 0.43)
    )
      continue;
    const [wall, heat] = edge(x, z),
      distance = min(wall, heat);
    const r = range(0.043, 0.156) * (0.37 + 0.8 * (1 - smooth(0, 0.24, distance)));
    if (distance > 0.22 && random() < 0.62) continue;
    at(x, z);
    const hue = pick([0xe4a171, 0xffc38a, 0xb06751, 0x994639]);
    rock(x, 0.002, z, r, r * range(0.18, 0.47), r * range(0.4, 0.91), 0x924133, hue, wobble(0.68), false, 6);
    if (heat < 0.16 && random() < 0.77)
      rock(x, -0.035, z, r * 1.46, r * 1.04, r, basalt, 0x9a483a, wobble(0.41), false, 6);
  }

  function bolt(x, y, z, r = 0.043, axis = "y") {
    turn(
      x,
      y,
      z,
      [
        [0, r, iron],
        [0.022, r, silver],
        [0.031, r * 0.73, pearl],
      ],
      6,
      axis,
    );
  }
  function beacon(x, y, z, r, h) {
    turn(
      x,
      y,
      z,
      [
        [0, r * 1.2, iron],
        [0.065, r * 1.2, steel],
        [0.085, r, brass],
        [0.105, r * 0.86, amber],
        [h * 0.73, r * 0.86, hot],
        [h * 0.8, r, amber],
        [h * 0.82, 1.1 * r, iron],
        [h * 0.94, 1.13 * r, red],
        [h, 0.74 * r, vermilion],
      ],
      10,
    );
    for (let j = 0; j < 4; j++) {
      const a = ((j + 0.5) * PI) / 2;
      pipe(
        [
          [x + r * cos(a), y + 0.06, z + r * sin(a)],
          [x + r * cos(a), y + h * 0.9, z + r * sin(a)],
        ],
        r * 0.105,
        iron,
        5,
      );
    }
  }

  // Low brass traction treads on paired enamel stringers. Rise is almost
  // entirely on the abutments: the field rig has no vertical stair motion.
  for (const { x, z } of stairs) {
    at(x, z);
    casing(x, -0.058, z, 1.13, 0.065, 1.03, iron, iron);
    for (let i = -1; i <= 1; i++) {
      const y = 0.013 - 0.009 * i,
        w = z + i * 0.329;
      casing(x, y - 0.019, w, 0.885, 0.034, 0.283, steel, i === 1 ? 0x6b5260 : 0x66728a, 0.036);
      casing(x, y + 0.014, w + 0.088, 0.814, 0.012, 0.063, gold, 0xffcd71, 0.022);
      for (const side of [-1, 1]) {
        casing(x + 0.349 * side, y + 0.014, w - 0.048, 0.09, 0.01, 0.061, iron, silver, 0.016);
      }
    }
    for (const side of [-1, 1]) {
      const u = x + side * 0.5;
      casing(u, -0.035, z, 0.176, 0.244, 1.11, iron, steel, 0.064);
      casing(u, 0.117, z - 0.04, 0.149, 0.157, 0.92, wine, red, 0.041);
      casing(u, 0.227, z - 0.21, 0.086, 0.062, 0.433, red, vermilion, 0.026);
      for (const f of [-1, 1]) {
        casing(u, 0.085, z + 0.408 * f, 0.195, 0.198, 0.19, steel, silver, 0.043);
        bolt(u, 0.279, z + 0.408 * f);
      }
      if (z % 4 === 3) {
        casing(x + side * 0.653, 0.04, z + 0.25, 0.213, 0.27, 0.257, iron, steel, 0.039);
        beacon(x + side * 0.653, 0.28, z + 0.25, 0.084, 0.29);
      }
    }
  }

  // North adit. Following the outline into the throat keeps the opening
  // recessed as the camera moves right up to the non-animated door.
  {
    const x = gate.x,
      z = gate.z - 1.09;
    at(x, z);
    const outline = [
      [-0.74, -0.12],
      [-0.74, 1.32],
      [-0.68, 1.56],
      [-0.36, 1.95],
      [-0.21, 2.03],
      [0.21, 2.03],
      [0.36, 1.95],
      [0.68, 1.56],
      [0.74, 1.32],
      [0.74, -0.12],
    ];
    const hood = [
      [0.81, -2.48, 0x130e21],
      [0.87, -1.78, 0x231528],
      [0.98, -1.34, iron],
      [0.94, -1.22, steel],
      [0.91, -1.12, 0x312131],
      [0.94, -0.71, 0x542137],
      [1, -0.6, brass],
      [1.04, -0.54, gold],
      [1.09, -0.54, iron],
      [1.1, -0.49, wine],
      [1.22, -0.46, red],
      [1.29, -0.52, vermilion],
      [1.34, -0.69, iron],
      [1.41, -0.85, steel],
      [1.57, -1.04, 0x652c35],
      [1.61, -1.49, 0x88403a],
      [1.56, -1.95, 0x582937],
      [1.48, -2.12, 0x2b1e32],
      [1.19, -2.38, 0x1f1728],
    ];
    const back = v(x, 0.61, z - 2.54, 0x0d0b18);
    for (const [j, [scale, d, c]] of hood.entries()) {
      const start = g.p.length / 3;
      for (const [u, y] of outline) v(x + u * scale, y * scale, z + d, c);
      if (j) stitch(start, start - outline.length, outline.length, false);
      else
        for (let i = 0; i < outline.length; i++)
          g.i.push(back, start + ((i + 1) % outline.length), start + i);
    }
    const floorStart = g.p.length / 3;
    for (const [d, c] of [
      [-2.57, 0x110e23],
      [1.88, 0x291a29],
    ]) {
      v(x - 1.68, -0.014, z + d, c);
      v(x + 1.68, -0.014, z + d, c);
    }
    stitch(floorStart, floorStart + 2, 2, false);
    for (const s of [-1, 1]) {
      const X = x + s * 0.889;
      casing(X, -0.036, z - 0.47, 0.492, 0.4, 0.73, iron, steel);
      casing(X, 0.355, z - 0.489, 0.405, 1.07, 0.545, wine, vermilion);
      casing(X, 0.445, z - 0.192, 0.268, 0.858, 0.153, iron, steel);
      casing(X, 0.536, z - 0.106, 0.105, 0.664, 0.046, amber, hot);
      for (const y of [0.359, 1.343]) {
        casing(X, y, z - 0.405, 0.486, 0.134, 0.558, 0x5a3843, brass);
        bolt(X, y + 0.068, z - 0.134, 0.051, "z");
      }
      pipe(
        [
          [x + s * 0.819, 1.43, z - 0.379],
          [x + s * 0.736, 1.701, z - 0.379],
          [x + s * 0.365, 2.1, z - 0.379],
          [x + s * 0.19, 2.2, z - 0.379],
        ],
        0.056,
        gold,
      );
      for (let i = 0; i < 3; i++) bolt(x + s * (0.882 - 0.131 * i), 1.72 + 0.149 * i, z - 0.43, 0.055, "z");
      const u = x + s * 1.18;
      rock(x + s * 0.993, -0.1, gate.z, 0.477, 0.81, 0.74, 0x653140, 0xbd5845, 0.02, true);
      casing(x + s * 0.967, -0.05, gate.z - 0.67, 0.78, 0.283, 0.92, iron, steel);
      turn(
        u,
        -0.05,
        z + 0.128,
        [
          [0, 0.267, iron],
          [0.27, 0.253, steel],
          [0.34, 0.205, red],
          [1.23, 0.205, red],
          [1.32, 0.249, iron],
          [1.38, 0.251, silver],
          [1.51, 0.19, steel],
        ],
        10,
      );
      beacon(u, 1.45, z + 0.128, 0.167, 0.52);
      pipe(
        [
          [u, 1.3, z + 0.11],
          [u + s * 0.24, 1.42, z + 0.03],
          [u + s * 0.28, 2.12, z - 0.23],
          [u + s * 0.37, 2.29, z - 0.54],
          [u + s * 1.74, 2.39, z - 1.07],
        ],
        0.106,
        brass,
        9,
      );
      for (const [dx, h] of [
        [0.34, 2.71],
        [0.86, 2.32],
        [1.42, 2.43],
        [1.93, 2.7],
      ])
        rock(x + s * dx, h, z - 1.44, 0.61, range(0.43, 1.02), 0.84, ash, rust, s * 0.34, true, 7);
      for (let i = 0; i < 4; i++)
        rock(
          x + s * (0.35 + i * 0.59),
          2.64,
          z - 1.98,
          0.86,
          range(0.6, 1.16),
          0.78,
          basalt,
          0x6d3541,
          s * 0.41,
          true,
        );
    }
    casing(x, 2.112, z - 0.55, 1.39, 0.557, 0.46, iron, steel, 0.12);
    casing(x, 2.133, z - 0.357, 1.226, 0.464, 0.156, wine, red, 0.072);
    // Cast summit mark, with a cut-out at the centre.
    const summit = (u, y) => v(x + u, y, z - 0.268, hot);
    for (const side of [-1, 1]) {
      for (const contour of [
        [
          [0.396, 2.208],
          [0.175, 2.546],
          [0.098, 2.464],
          [0.24, 2.208],
        ],
        [
          [0.175, 2.546],
          [0, 2.407],
          [0, 2.287],
          [0.098, 2.464],
        ],
      ]) {
        const row = contour.map(([u, y]) => summit(u * side, y));
        quad(...(side > 0 ? row : row.reverse()));
      }
      bolt(x + 0.5 * side, 2.365, z - 0.29, 0.048, "z");
    }
    g.i.push(summit(-0.091, 2.204), summit(0.091, 2.204), summit(0, 2.303));
    casing(x, -0.032, gate.z + 0.028, 1.35, 0.046, 0.41, iron, steel);
    for (const d of [-0.09, 0.11]) casing(x, 0.012, gate.z + d, 1.13, 0.013, 0.042, brass, gold);
  }

  // An open cutaway at the south arrow warp, looking down into 4F.
  {
    const { x, z } = exit;
    at(x, z);
    for (let i = 0; i < 5; i++) {
      const y = -0.146 * i,
        w = z + 0.562 + 0.266 * i;
      casing(x, y - 0.23, w, 1.904, 0.238, 0.292, iron, i === 0 ? pearl : steel, 0.05);
      casing(x, y + 0.004, w + 0.072, 1.53, 0.015, 0.058, brass, i === 0 ? hot : silver);
    }
    casing(x, -0.062, z + 0.071, 1.397, 0.074, 0.793, iron, steel);
    for (const s of [-1, 1]) {
      for (const d of [-0.18, 0.08]) {
        const a = g.p.length / 3;
        for (const [u, b] of [
          [0, 0.153],
          [0.386, -0.02],
          [0.386, 0.094],
          [0, 0.283],
        ])
          v(x + s * u, 0.018, z + b + d, d < 0 ? gold : hot);
        if (s < 0) quad(a, a + 1, a + 2, a + 3);
        else quad(a, a + 3, a + 2, a + 1);
      }
      const u = x + 1.039 * s;
      casing(u, -0.65, z + 0.984, 0.326, 0.823, 1.18, iron, red);
      casing(u, -0.15, z + 0.684, 0.394, 0.46, 0.44, wine, vermilion);
      beacon(u, 0.291, z + 0.684, 0.126, 0.334);
      pipe(
        [
          [u, 0.12, z + 0.7],
          [u, 0.341, z + 0.94],
          [u, 0.337, z + 1.28],
          [u, 0.18, z + 1.53],
          [u, -0.3, z + 1.64],
        ],
        0.046,
        brass,
      );
    }
    for (const side of [-1, 1]) {
      at(x + side * 4, z + 1);
      let prev;
      for (let i = 0; i <= 53; i++) {
        const u = x + side * (0.92 + i * 0.16),
          a = g.p.length / 3;
        const f = sin(3 * u) + 0.62 * cos(7 * u) + 0.39 * sin(15 * u);
        const scorch = side > 0 ? smooth(19, 20, u) : 0;
        const lip = 1 - smooth(20, 20.67, u);
        const profile = [
          [0.301, -0.83, basalt],
          [0.355, -0.29, wash(0x7d3742, fire, scorch * 0.7)],
          [0.45, -0.019, 0x72323a],
          [0.574, 0.119 * lip, 0xa8553f],
          [0.76, 0.271 * lip, 0xb35945],
          [0.9, 0.206 * lip, 0x7c4241],
          [1.16, 0.135 * lip, 0x643341],
          [1.26, 0.042 * lip, 0x5a3141],
          [1.34, -0.023, 0x793540],
          [1.39, -0.094, 0x402138],
          [1.57, -0.158, 0x5c3040],
          [1.69, -0.33, 0x261b30],
          [1.94, -0.44, 0x38243a],
          [2.12, -0.81, 0x211728],
        ];
        for (const [d, h, c] of profile) {
          const k = smooth(0.48, 0.93, d) * (1 - smooth(1, 1.55, d));
          v(u, h + 0.058 * f * k * lip, z + d + 0.05 * f + 0.032 * sin(5 * u + d * 4), c, 0.81 + 0.128 * f);
        }
        if (i) {
          if (side === 1) stitch(a, prev, profile.length, false);
          else stitch(prev, a, profile.length, false);
        }
        prev = a;
      }
      for (let i = 0; i < 19; i++) {
        const X = x + side * range(1.43, side < 0 ? 7.97 : 4.24);
        rock(
          X,
          0.11,
          z + range(0.74, 1.15),
          range(0.21, 0.51),
          range(0.1, 0.37),
          range(0.19, 0.41),
          0x623240,
          0xa55542,
          wobble(0.3),
          false,
          7,
        );
      }
    }
  }

  // The four machine metatiles at the bottom of the east run. Pale cast
  // housing, a louvred hot face, and two armoured return lines over the pool.
  {
    const { x, z } = pump;
    at(x, z);
    casing(x, -0.05, z, 1.92, 0.19, 1.78, iron, steel, 0.24);
    for (const s of [-1, 1]) {
      const u = x + 0.703 * s;
      casing(u, 0.066, z, 0.528, 0.345, 1.812, steel, silver, 0.127);
      casing(u, 0.37, z - 0.068, 0.475, 0.368, 1.49, iron, steel, 0.124);
      casing(u, 0.701, z - 0.076, 0.407, 0.16, 1.28, red, vermilion, 0.096);
      for (const a of [-1, 1]) {
        const w = z + 0.47 * a;
        casing(u, 0.808, w, 0.465, 0.12, 0.14, steel, silver, 0.042);
        bolt(u, 0.926, w, 0.054);
      }
      for (let i = -1; i <= 1; i++) casing(u, 0.86, z + 0.145 * i, 0.26, 0.021, 0.061, iron, iron, 0.026);
      casing(u, 0.435, z + 0.681, 0.286, 0.16, 0.048, brass, amber, 0.024);
      for (const a of [-1, 1]) bolt(u + 0.127 * a, 0.411, z + 0.787, 0.048);
      const pipeZ = z + 0.353 * s;
      pipe(
        [
          [x + 0.756, 0.552, pipeZ],
          [x + 1.115, 0.552, pipeZ],
          [x + 1.26, 0.51, pipeZ],
          [x + 1.364, 0.341, pipeZ],
          [x + 1.57, 0.17, pipeZ],
          [x + 1.72, 0.13, pipeZ],
          [x + 3.35, 0.13, pipeZ],
          [x + 3.62, 0.22, pipeZ],
          [x + 3.87, 0.452, pipeZ],
          [x + 4.02, 0.797, pipeZ],
          [x + 4.41, 0.91, pipeZ],
        ],
        0.133,
        s < 0 ? brass : red,
        10,
      );
      for (const b of [1, 1.93, 3.17])
        turn(
          x + b,
          b === 1 ? 0.552 : 0.13,
          pipeZ,
          [
            [-0.092, 0.155, iron],
            [-0.07, 0.18, steel],
            [-0.032, 0.18, silver],
            [0.031, 0.16, iron],
            [0.065, 0.183, brass],
            [0.094, 0.156, gold],
          ],
          10,
          "x",
        );
    }
    turn(
      x,
      0,
      z,
      [
        [0.112, 0.71, iron],
        [0.225, 0.714, steel],
        [0.3, 0.655, silver],
        [0.326, 0.592, wine],
        [0.445, 0.596, red],
        [0.47, 0.576, iron],
        [0.897, 0.576, iron],
        [0.914, 0.61, brass],
        [0.957, 0.637, steel],
        [1.062, 0.643, silver],
        [1.191, 0.568, pearl],
        [1.252, 0.454, 0xfff1de],
        [1.25, 0.381, silver],
        [1.21, 0.35, steel],
        [1.165, 0.348, iron],
      ],
      24,
    );
    for (let j = 0; j < 5; j++) {
      const t = j * 0.087;
      turn(
        x,
        0.498 + t,
        z,
        [
          [0, 0.592, steel],
          [0.021, 0.614, silver],
          [0.048, 0.61, steel],
          [0.057, 0.584, iron],
        ],
        20,
      );
    }
    for (const s of [-1, 1]) {
      casing(x + 0.418 * s, 0.423, z + 0.42, 0.108, 0.53, 0.153, red, vermilion, 0.038);
      casing(x + 0.418 * s, 0.526, z + 0.509, 0.052, 0.315, 0.044, amber, hot, 0.012);
    }
    for (let j = 0; j < 10; j++) {
      const a = (j * tau) / 10;
      bolt(x + 0.455 * cos(a), 1.233, z + 0.455 * sin(a), 0.034);
      const p = g.p.length / 3;
      for (const [r, b, h, c] of [
        [0.085, 0.1, 1.194, steel],
        [0.34, 0.4, 1.186, steel],
        [0.307, 0.856, 1.217, silver],
        [0.094, 0.63, 1.239, 0xbccad0],
      ])
        v(x + r * cos(a + b), h, z + r * sin(a + b), c);
      quad(p, p + 3, p + 2, p + 1);
    }
    turn(
      x,
      1.15,
      z,
      [
        [0.02, 0.13, iron],
        [0.09, 0.134, red],
        [0.13, 0.109, vermilion],
        [0.14, 0.071, iron],
        [0.157, 0.059, amber],
      ],
      10,
    );
    turn(
      x,
      0.25,
      z + 0.689,
      [
        [0, 0.118, iron],
        [0.025, 0.125, brass],
        [0.06, 0.104, steel],
        [0.082, 0.073, amber],
      ],
      12,
      "z",
    );
  }

  // Feed and return. Short runs are lost inside the wall where the rock
  // doubles back; the projecting flanges sit over solid cartridge cells.
  function valve(x, z, y) {
    at(x, z);
    turn(
      x,
      0,
      z,
      [
        [0, 0.35, iron],
        [0.17, 0.33, steel],
        [0.23, 0.25, brass],
        [y - 0.28, 0.25, red],
        [y - 0.24, 0.335, iron],
        [y - 0.18, 0.346, silver],
        [y + 0.19, 0.319, red],
        [y + 0.26, 0.298, vermilion],
        [y + 0.3, 0.235, steel],
        [y + 0.36, 0.169, iron],
      ],
      12,
    );
    turn(
      x,
      y,
      z,
      [
        [0.13, 0.27, wine],
        [0.292, 0.297, steel],
        [0.324, 0.25, brass],
        [0.39, 0.128, iron],
        [0.49, 0.101, steel],
      ],
      12,
      "z",
    );
    const rim = [];
    for (let j = 0; j < 18; j++) {
      const a = (tau * j) / 18,
        u = cos(a),
        h = sin(a);
      rim.push([x + 0.278 * u, y + 0.278 * h, z + 0.469]);
      if (j % 3 === 0)
        pipe(
          [
            [x, y, z + 0.465],
            [x + 0.27 * u, y + 0.27 * h, z + 0.468],
          ],
          0.028,
          gold,
          5,
        );
    }
    pipe(rim, 0.052, vermilion, 7, true);
    turn(
      x,
      y,
      z + 0.438,
      [
        [0, 0.103, iron],
        [0.081, 0.11, brass],
        [0.108, 0.078, gold],
      ],
      8,
      "z",
    );
    bolt(x, y, z + 0.544, 0.046, "z");
    beacon(x, y + 0.352, z, 0.115, 0.36);
  }
  function line(nodes, collars, side) {
    at(nodes[1][0], nodes[1][2]);
    pipe(nodes, 0.108, red, 9);
    pipe(
      nodes.map(([x, y, z]) => [x - 0.036 * side, y + 0.194, z]),
      0.055,
      brass,
      7,
    );
    for (const [x, y, z] of collars) {
      turn(
        x,
        y,
        z,
        [
          [-0.086, 0.13, iron],
          [-0.055, 0.148, silver],
          [-0.031, 0.152, steel],
          [0.034, 0.15, iron],
          [0.056, 0.155, brass],
          [0.084, 0.131, gold],
        ],
        10,
        "z",
      );
      turn(
        x - 0.036 * side,
        y + 0.194,
        z,
        [
          [-0.058, 0.084, iron],
          [0.038, 0.079, steel],
          [0.057, 0.069, silver],
        ],
        8,
        "z",
      );
    }
  }
  line(
    [
      [17.28, 1.53, 1.44],
      [16.92, 1.27, 1.99],
      [16.77, 1.15, 2.26],
      [16.77, 1.15, 2.75],
      [16.97, 1.01, 3.02],
      [17.46, 0.78, 3.33],
      [17.68, 0.76, 3.7],
      [17.68, 0.76, 4.51],
      [17.86, 0.74, 4.82],
      [18.42, 0.76, 5.31],
      [18.61, 0.85, 5.61],
      [18.61, 0.85, 6.36],
      [18.81, 0.85, 6.69],
      [19.36, 0.85, 7.14],
      [19.58, 0.85, 7.53],
      [19.58, 0.85, 8.48],
      [19.43, 1, 8.83],
    ],
    [
      [16.77, 1.15, 2.55],
      [17.68, 0.76, 4.11],
      [18.61, 0.85, 6],
      [19.58, 0.85, 8.05],
    ],
    1,
  );
  valve(19.4, 8.98, 1.07);
  line(
    [
      [12.25, 0.83, 7.13],
      [12.39, 0.91, 7.66],
      [12.39, 0.91, 8.61],
      [12.23, 0.91, 8.9],
      [11.69, 0.96, 9.31],
      [11.43, 0.98, 9.72],
      [11.43, 0.98, 10.59],
      [11.72, 0.98, 10.91],
    ],
    [
      [12.39, 0.91, 8.11],
      [11.43, 0.98, 10.1],
    ],
    -1,
  );
  valve(11.71, 11.03, 1.02);
  line(
    [
      [11.71, 0.83, 11.19],
      [11.45, 0.83, 11.53],
      [11.31, 0.83, 12],
      [11.03, 0.76, 12.2],
      [9.73, 0.76, 12.2],
      [9.42, 0.68, 12.34],
      [9.31, 0.62, 12.67],
      [9.31, 0.62, 14.2],
      [9.19, 0.65, 14.55],
      [8.63, 0.79, 15.26],
      [8.45, 0.81, 15.61],
      [8.45, 0.81, 16.55],
      [8.57, 0.67, 16.91],
      [8.88, 0.59, 17.22],
    ],
    [
      [9.31, 0.62, 13.35],
      [8.45, 0.81, 16.22],
    ],
    -1,
  );
  at(8.91, 17.43);
  turn(
    8.91,
    0,
    17.43,
    [
      [-0.53, 0.314, iron],
      [-0.295, 0.354, red],
      [-0.2, 0.32, brass],
      [0.15, 0.237, iron],
      [0.337, 0.268, steel],
      [0.381, 0.247, red],
      [0.69, 0.236, red],
      [0.741, 0.289, iron],
      [0.823, 0.269, silver],
      [0.86, 0.193, steel],
    ],
    12,
  );
  beacon(8.91, 0.847, 17.43, 0.115, 0.33);
  for (let j = 0; j < 6; j++) {
    const a = (tau * j) / 6;
    bolt(8.91 + 0.217 * cos(a), 0.83, 17.43 + 0.217 * sin(a), 0.028);
  }

  // Mineral runs widen into black tongues as they enter the east pool.
  // The hot core sits between two rolled, cooling edges.
  at(21.6, 15.6);
  for (const [x, w, z, h] of [
    [21.05, 0.19, 15.47, 0.66],
    [21.49, 0.113, 15.48, 0.71],
    [22.23, 0.244, 15.24, 0.91],
  ]) {
    const rows = [
      [-0.44, 1, 0.62],
      [-0.198, 0.94, 0.89],
      [-0.036, 0.763, 1],
      [0.024, 0.53, 0.87],
      [0.046, 0.29, 0.89],
      [0.136, 0.082, 1],
      [0.171, -0.082, 1.22],
      [0.255, -0.315, 1.41],
      [0.52, -0.433, 1.83],
    ];
    rock(x, -0.47, z - 0.16, w * 2.1, 0.786, 0.37, 0x792636, basalt, 0, false, 8);
    for (const [j, [d, t, k]] of rows.entries()) {
      const p = g.p.length / 3;
      for (let l = -4; l <= 4; l++) {
        const f = abs(l) / 4,
          wave = sin(15 * x + 0.86 * j + 0.3 * l);
        const c = abs(l) > 1 ? wash(0xa42f28, basalt, f) : l === 0 ? amber : fire;
        const y = t > 0 ? t * h : t * 1.22;
        v(
          x + w * ((l * k) / 4 + 0.26 * wave),
          y + 0.014 * wave,
          z + d + 0.082 * (1 - f) + 0.018 * wave,
          wash(c, fire, smooth(0.1, 0.4, d)),
          0.91 + 0.09 * wave,
        );
      }
      if (j) stitch(p - 9, p, 9, false);
    }
  }

  // Heat checking in the tuff. Small tapered branches stop short of the
  // metal and lip, with a narrow light-facing edge on the longer chips.
  function hairline(x, z, angle, w, n, branch) {
    let prev;
    for (let i = 0; i <= n; i++) {
      const side = sin(angle),
        f = cos(angle);
      const [wall, heat] = edge(x, z);
      if (
        !open(x, z) ||
        wall < 0.07 ||
        heat < 0.099 ||
        map.tile(round(x), round(z)) === 0x2af ||
        (abs(x - 16) < 0.74 && z > 20.35)
      ) {
        if (i === 1) {
          g.p.length = prev * 3;
          g.c.length = prev * 3;
        }
        break;
      }
      const r = (1 - i / (n + 1)) * w,
        a = g.p.length / 3;
      const color = dust(x, z);
      v(x - side * r, 0.004, z + f * r, wash(color, 0x893e34, 0.54));
      v(x, 0.004, z, wash(color, 0x562235, 0.68));
      v(x + side * r, 0.004, z - f * r, wash(color, 0xffcc83, 0.42));
      if (i) stitch(prev, a, 3, false);
      prev = a;
      if (branch && i === 2) hairline(x, z, angle + 1.27, w * 0.7, 3, false);
      const b = range(0.048, 0.152);
      x += f * b;
      z += side * b;
      angle += wobble(0.86);
    }
  }
  for (let i = 0; i < 80; i++) {
    const x = range(8.85, 21.17),
      z = pick([4, 6, 8, 10, 12, 14, 16, 19, 20, 21]) + wobble(0.38);
    if (!open(x, z)) continue;
    at(x, z);
    hairline(x, z, range(0, tau), range(0.012, 0.026), 7, true);
  }

  // Clusters of glassy scoria, sulphur and ember flakes pick up the pale
  // inclusions in the Lavaridge stone. Leave the exposed shelf ends clear.
  for (const [x, z, size] of [
    [14.65, 2.99, 0.64],
    [17.84, 4.43, 0.69],
    [13.68, 5.32, 0.56],
    [17.7, 6.97, 0.59],
    [13.51, 7.06, 0.51],
    [15.04, 8.98, 0.41],
    [18, 9.12, 0.48],
    [12.56, 11.04, 0.62],
    [20.16, 10.19, 0.54],
    [11.11, 13.19, 0.68],
    [17.79, 12.88, 0.52],
    [18.71, 14.91, 0.61],
    [13.36, 15, 0.56],
    [8.41, 18.41, 0.52],
    [8.29, 20.12, 0.64],
    [22.69, 17.2, 0.79],
    [14.46, 19.79, 0.27],
    [16.51, 17.19, 0.23],
    [12.48, 21.8, 0.42],
    [19.41, 21.93, 0.4],
  ]) {
    at(x, z);
    const y = z < 16 ? 0.29 : z > 21 ? 0.16 : x > 10 ? -0.27 : 0;
    for (let i = 0; i < 10; i++) {
      const s = range(0.12, 0.4) * size,
        u = x + wobble(size * 0.64),
        w = z + wobble(0.19);
      const vein = i % 4 === 0;
      const height = range(0.18, 0.84) * size;
      rock(
        u,
        y - 0.09,
        w,
        s,
        height + (y < 0 ? 0.18 : 0),
        s * 0.92,
        vein ? 0x9d4328 : basalt,
        vein ? 0xffb34b : pick([0x94484a, 0x745268, 0x573d55]),
        wobble(0.64),
        false,
        6,
      );
    }
  }
  // Tiny chips in suspension above the two hot zones. The brightest
  // fragments sit low; higher ones have cooled to dull red.
  for (let j = 0; j < 67; j++) {
    const x = range(9.4, 22.43),
      z = range(16.68, 20.38);
    if (!pool(round(x), round(z))) continue;
    const h = random() ** 2 * 1.18,
      r = range(0.009, 0.028);
    at(x, z);
    const y = -0.19 + h;
    const a = v(x + 0.017, y + r * 1.94, z, amber);
    v(x + r, y, z, hot);
    v(x - r, y, z, hot);
    v(x - 0.013, y - r * 1.97, z, wash(hot, fire, h));
    quad(a, a + 2, a + 3, a + 1);
  }

  // Seal the joints behind the two lintel supports. The camera can
  // see down between the arch and the fluted side walls in portrait.
  at(gate.x, gate.z);
  for (const s of [-1, 1]) {
    rock(gate.x + 1.52 * s, -0.17, gate.z - 2.33, 0.72, 2.65, 1.12, 0x492638, 0x743540, s * 0.2, true, 9);
  }
  // Return the wavy foreground edge under the low cutaway, including
  // where the machine feet meet the stone.
  at(14, 21);
  for (let i = 0; i <= 11 * unit; i++) {
    const [x, z] = warp(8.5 + i / unit, 21.5),
      a = g.p.length / 3;
    v(x, 0, z, dust(x, z));
    v(x, -0.143, z + 0.187, basalt);
    if (i) stitch(a, a - 2, 2, false);
  }

  // A few shorter columns break the silhouette of the outermost fold.
  for (const [wall, side] of [
    [west, -1],
    [east, 1],
  ]) {
    for (const z of [1.8, 4.7, 7.27, 10.24, 13.37, 16.48, 19.45]) {
      const h = 1 - 0.4 * smooth(15, 21, z);
      for (let i = 0; i < 6; i++) {
        const w = z + wobble(1.3),
          u = wallX(wall, w) + side * range(2.18, 3.75);
        const r = range(0.25, 0.59);
        at(u, w);
        rock(
          u,
          h * 1.7,
          w,
          r,
          h * range(0.83, 1.66),
          r * 1.1,
          0x4f2c40,
          pick([0x8f4645, 0x874240, 0x673248]),
          wobble(0.41),
          false,
          6,
        );
      }
    }
  }

  const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  for (const part of parts.values()) {
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(part.p, 3));
    geo.setAttribute("color", new T.Float32BufferAttribute(part.c, 3));
    geo.setIndex(part.i);
    geo.computeVertexNormals();
    const mesh = new T.Mesh(geo, material);
    mesh.name = name;
    root.add(mesh);
  }
}
