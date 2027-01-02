// Sootopolis • the white city inside the crater
export const name = "Sootopolis City";

// Human fallbacks only. The ROM owns visibility, movement and changes of
// costume. In particular, don't substitute townspeople for 222 / 221 / 207.
export const actors = {
  1: 8,
  2: 4,
  3: 1,
  4: 3,
  5: 3,
  6: 2,
  7: 8,
  8: 7,
  9: 0,
  10: 0,
  11: 0, // Groudon, Kyogre, Rayquaza
  12: 8,
  13: 1,
  14: 2,
  15: 3,
  16: 8,
  17: 2,
  18: 8,
};

// Water, beach and banks are drawn by shoreline.mjs.
// A steep flooded bowl. Keep the pale marble apron right to the waterline.
export const shore = { kind: "lake", depth: 1.36, meadow: false };

export default function sootopolis(brush, shoreline) {
  const { T, root, map, random, flower, buildings = [] } = brush;
  const { width, height, tile, solid } = map;
  const { PI, sin, cos, floor, round, hypot, min, max, abs, sqrt } = Math;
  const { lerp, clamp, smoothstep: smooth } = T.MathUtils;
  const circle = PI * 2,
    sides = [-1, 1];
  const range = (a, b) => lerp(a, b, random());
  const jitter = (a) => range(-a, a);
  const pick = (a) => a[floor(random() * a.length)];
  const salt = 0xfff8e4,
    pearl = 0xffedcd,
    wheat = 0xe9be8d,
    ochre = 0xbc8258;
  const ink = 0x182645,
    slate = 0x48506b,
    cobalt = 0x154ca6,
    lapis = 0x132f72;
  const azure = 0x2689cf,
    reef = 0x10687e,
    pool = 0x1eb7bf,
    foam = 0x98f4e1;
  const bronze = 0x995431,
    gold = 0xfba72d,
    sun = 0xffdc76,
    clay = 0xd9673e;
  const fir = 0x155249,
    jade = 0x26834e,
    lime = 0x99c83e,
    leaf = 0x54a042;
  const rose = 0xea3264,
    ruby = 0xb01d54,
    coral = 0xff7157;
  const hues = new Map();
  function color(c) {
    if (c.isColor) return c;
    if (!hues.has(c)) hues.set(c, new T.Color(c));
    return hues.get(c);
  }
  const mix = (a, b, t) => color(a).clone().lerp(color(b), t);
  const scale = (a, f) => color(a).clone().multiplyScalar(f);

  // Indexed geometry grouped at the field compiler's five-tile granularity.
  // Soil and paving receive the ground pass. The lake uses the surf pass.
  const patches = new Map();
  let batch;
  function at(x, z, kind = 0) {
    const key = [floor((x + 0.5) / 5), floor((z + 0.5) / 5), kind].join();
    if (!patches.has(key)) patches.set(key, { kind, p: [], c: [], i: [] });
    batch = patches.get(key);
  }
  const next = () => batch.p.length / 3;
  function v(x, y, z, c, l = 1) {
    const { r, g, b } = color(c);
    batch.c.push(r * l, g * l, b * l);
    return batch.p.push(x, y, z) / 3 - 1;
  }
  const tri = (a, b, c) => batch.i.push(a, b, c);
  const quad = (a, b, c, d) => batch.i.push(a, b, c, a, c, d);
  function bridge(a, b, n) {
    for (let j = 0; j < n; j++) {
      const k = (j + 1) % n;
      quad(a + j, b + j, b + k, a + k);
    }
  }
  function lid(a, n, reverse = false) {
    for (let j = 1; j < n - 1; j++) {
      if (reverse) tri(a, a + j, a + j + 1);
      else tri(a, a + j + 1, a + j);
    }
  }
  function finish() {
    const mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
    for (const { kind, p, c, i } of patches.values()) {
      if (!i.length) continue;
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
      g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
      g.setIndex(i);
      g.computeVertexNormals();
      const mesh = new T.Mesh(g, mat);
      mesh.name = kind ? "Sootopolis • walks" : "Sootopolis • caldera";
      mesh.userData.fieldMaterial = kind;
      mesh.castShadow = !kind;
      mesh.receiveShadow = true;
      root.add(mesh);
    }
    patches.clear();
  }

  // Turned ceramic, column and calyx profiles, bottom to top. Rough rings
  // share their fractures up the sides of each lump of limestone or foliage.
  function turn(x, y, z, rx, rz, rows, n = 12, rough = 0) {
    const base = next(),
      phase = rough ? x * 7 + z * 12 + y * 4 : 0;
    for (const [h, r, c, l = 1] of rows) {
      const a = next();
      for (let j = 0; j < n; j++) {
        const t = (circle * j) / n + phase;
        const f = rough * (0.77 * cos(3 * t + phase) + 0.53 * sin(5 * t - h + phase));
        v(
          x + rx * r * cos(t) * (1 + f) + rough * h * sin(phase),
          y + h * (1 + rough * 0.61 * sin(2 * t + phase)),
          z + rz * r * sin(t) * (1 + f),
          c,
          l * (1 + f),
        );
      }
      if (a !== base) bridge(a - n, a, n);
      else if (y + h > 0) lid(a, n, true);
    }
    lid(next() - n, n);
  }
  function bud(x, y, z, r, c, h = r, d = r, n = 7) {
    const a = v(x, y - h, z, c, 0.36);
    for (let k = 0; k < 2; k++)
      for (let j = 0; j < n; j++) {
        const t = ((j + k * 0.23) * circle) / n + x * 17 + y * 4;
        const f = (k ? 0.78 : 1) * (1 + 0.094 * sin(3 * t + z));
        v(x + r * f * cos(t), y + h * (k ? 0.58 : -0.24), z + d * f * sin(t), c, f * (k ? 1.38 : 0.74));
      }
    const b = v(x, y + h, z, c, 1.22);
    bridge(a + 1, a + 1 + n, n);
    for (let j = 0; j < n; j++) {
      const k = (j + 1) % n;
      tri(a, a + 1 + j, a + 1 + k);
      tri(b, b - n + k, b - n + j);
    }
  }
  function block(x, y, z, w, h, d, c, r = 0.045) {
    const base = next(),
      b = min(w * 0.32, d * 0.32, r),
      e = min(h * 0.33, b * 0.56);
    for (const [dy, f, l] of [
      [-h / 2, e, 0.48],
      [e - h / 2, 0, 0.81],
      [h / 2 - e, 0, 1],
      [h / 2, e, 1.06],
    ]) {
      const a = next(),
        u = w / 2 - f,
        t = d / 2 - f,
        k = b - f * 0.6;
      for (const [dx, dz] of [
        [u, t - k],
        [u - k, t],
        [k - u, t],
        [-u, t - k],
        [-u, k - t],
        [k - u, -t],
        [u - k, -t],
        [u, k - t],
      ])
        v(x + dx, y + dy, z + dz, c, l);
      if (a !== base) bridge(a - 8, a, 8);
      else if (y + dy > 0) lid(a, 8, true);
    }
    lid(next() - 8, 8);
  }
  function stem(A, B, r, c, end = r, n = 6) {
    const [x, y, z] = A,
      dx = B[0] - x,
      dy = B[1] - y,
      dz = B[2] - z;
    const len = hypot(dx, dy, dz),
      span = hypot(dx, dz);
    const u = span ? dz / span : 1,
      w = span ? -dx / span : 0,
      base = next();
    for (const j of [0, 1]) {
      for (let k = 0; k < n; k++) {
        const a = (k * circle) / n,
          f = j ? end : r,
          s = (-f * sin(a)) / len;
        v(
          x + j * dx + f * cos(a) * u + dy * w * s,
          y + j * dy + (dz * u - dx * w) * s,
          z + j * dz + f * cos(a) * w - dy * u * s,
          c,
          0.81 + 0.19 * j,
        );
      }
    }
    bridge(base, base + n, n);
    lid(base + n, n);
  }
  // A tapered inlay, either in the paving or on a south-facing facade.
  function jewel(x, y, z, w, h, c, front = false) {
    const a = v(x, y + h * (front ? 1 : 0), z - h * (front ? 0 : 1), c, 1.19);
    v(x - w, y, z, c, 0.83);
    v(x, y - h * (front ? 1 : 0), z + h * (front ? 0 : 1), c, 0.7);
    v(x + w, y, z, c);
    quad(a, a + 1, a + 2, a + 3);
  }
  function ring(x, y, z, r, w, c, n = 44, front = false) {
    const a = next();
    for (let j = 0; j < n; j++) {
      const t = (circle * j) / n;
      for (const l of [r - w, r])
        v(x + l * cos(t), y + (front ? l * sin(t) : 0), z - (front ? 0 : l * sin(t)), c);
      const b = a + j * 2,
        k = a + ((j + 1) % n) * 2;
      quad(b, b + 1, k + 1, k);
    }
  }
  function coin(x, y, z, r, c, n = 24, depth = 0.034) {
    const a = next();
    for (const [f, b, l] of [
      [0.93, 0, 0.57],
      [1, depth * 0.65, 0.94],
      [0.92, depth, 1.1],
    ]) {
      const k = next();
      for (let i = 0; i < n; i++) {
        const t = (i * circle) / n;
        v(x + f * r * cos(t), y - f * r * sin(t), z + b, c, l);
      }
      if (k > a) bridge(k - n, k, n);
    }
    lid(a + 2 * n, n);
  }
  // Curved strip on the water or in a mosaic, pulled to points at both ends.
  function stroke(x, y, z, l, w, a, bend, c, n = 6) {
    const b = next(),
      u = cos(a),
      d = sin(a);
    for (let j = 0; j <= n; j++) {
      const s = (2 * j) / n - 1,
        f = bend * (s * s - 0.3);
      for (const side of sides) {
        const t = f + w * side * (0.08 + 0.92 * (1 - s * s));
        v(x + u * s * l - d * t, y, z + d * s * l + u * t, c, 0.82 + 0.18 * (1 - s * s));
      }
      const k = b + 2 * j;
      if (j) quad(k - 2, k - 1, k + 1, k);
    }
  }

  const inside = (x, z) => x >= 0 && z >= 0 && x < width && z < height;
  // 0x282..4 is surfable, even immediately behind the gym. The dark water
  // edge tiles around 0x28e aren't themselves dive tiles.
  const wet =
    map.water ??
    ((x, z) => {
      const t = tile(x, z);
      return (
        t === 0x279 ||
        t === 0x269 ||
        t === 0x98 ||
        t === 0x9a ||
        (t >= 0xb0 && t <= 0xcc && t !== 0xbe && t !== 0xbf) ||
        (t >= 0x282 && t <= 0x287) ||
        (t >= 0x28d && t <= 0x28f)
      );
    });
  const lake = (x, z) => inside(x, z) && wet(x, z);
  const grass = (x, z) => inside(x, z) && tile(x, z) === 1 && (x < 24 || x >= 40);
  const steps = (t) => t === 0x244 || t === 0x245;
  const grove = (t) => (t >= 0x1d4 && t <= 0x1e7) || t === 0x2de || t === 0x2df;
  const railing = (t) =>
    (t >= 0x240 && t <= 0x247 && !steps(t)) ||
    t === 0x24e ||
    t === 0x254 ||
    t === 0x255 ||
    (t >= 0x25c && t <= 0x25f) ||
    t === 0x256;
  function cliff(x, z) {
    if (!inside(x, z)) return true;
    const t = tile(x, z);
    return (
      solid(x, z) &&
      !grove(t) &&
      (t >= 0x2cd ||
        (t >= 0x69 && t <= 0xa0) ||
        t === 0xbf ||
        t === 0x269 ||
        t === 0x239 ||
        t === 0x260 ||
        t === 0x26e ||
        t === 0x26f)
    );
  }
  // Signed distances sampled at tile centres. Interpolation rounds the
  // elbows, while narrow landings and single-file passages stay intact.
  function field(test, radius) {
    const stride = width + 2 * radius,
      rows = height + 2 * radius;
    const grid = new Float32Array(stride * rows);
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < stride; i++) {
        const x = i - radius,
          z = j - radius,
          value = test(x, z);
        let d = radius * radius;
        for (let b = 1 - radius; b < radius; b++)
          for (let a = 1 - radius; a < radius; a++) {
            const k = a * a + b * b;
            if (k < d && test(x + a, z + b) !== value) d = k;
          }
        grid[i + j * stride] = (sqrt(d) - 0.5) * (value ? 1 : -1);
      }
    return (x, z) => {
      const u = clamp(x + radius, 0, stride - 1.001),
        t = clamp(z + radius, 0, rows - 1.001);
      const k = floor(t) * stride + floor(u);
      return lerp(
        lerp(grid[k], grid[k + 1], u % 1),
        lerp(grid[k + stride], grid[k + stride + 1], u % 1),
        t % 1,
      );
    };
  }
  const scarp = field(cliff, 5);
  const bank = field(lake, 9);
  const meadow = field(grass, 3);
  const dive = field((x, z) => inside(x, z) && tile(x, z) === 0x28e, 3);
  const clear = field((x, z) => inside(x, z) && !solid(x, z), 3);
  const wash = (x, z) =>
    0.38 * sin(x * 1.63 + z * 2.18) * cos(x * 2.3 - z * 0.91) +
    0.3 * cos(4.7 * z - 1.31 * x + sin(2 * x)) +
    0.17 * cos(x * 6 + z * 9) +
    0.146 * sin(x * 13 - z * 7);
  function relief(x, z) {
    const l = scarp(x, z),
      f = wash(x, z);
    const a = l + 0.072 * sin(x * 3 + z * 2.1) + 0.068 * f;
    if (a <= 0) return 0;
    // Subhorizontal shelves cut through a steeper, older cone. Keep the
    // lip low in front of a path, even on the high north rim.
    const rim = max(-x, x - width, -z, z - height, 0);
    const low = smooth(a, 0, 0.38),
      top = smooth(a, 0.74, 1.36);
    const neck = 0.5 + 0.5 * cos(x * 1.45 - z * 1.24 + f);
    const h =
      (0.73 + 0.28 * neck + 0.19 * f) * low +
      (0.85 + 0.4 * neck + 0.23 * f) * top +
      (1.21 + 0.42 * sin(z * 1.26 + x) + 0.25 * f) * smooth(a, 1.6, 2.28) +
      (2.57 + 0.91 * cos(0.88 * x - z * 0.27) + 0.39 * f) * smooth(a, 2.37, 4.58);
    const front = smooth(clear(x, z - 0.91), -0.79, 0.32);
    const fore = smooth(z, 45, 52);
    const shore = 1 - smooth(bank(x, z), -0.34, 0);
    return (
      shore * h * (1 - 0.41 * front) * (1 - 0.54 * fore) +
      smooth(rim, 3, 9) * (2.7 + 1.7 * sin(0.64 * x + 0.53 * z))
    );
  }
  // The lower gardens follow Kiri's grove, Steven's landing and the
  // approach to the Center. The upper walks are bare shell limestone.
  const lanes = [
    [8, 43.6, 12.6, 44.34, 0.6],
    [12.6, 44.34, 14.9, 41.57, 0.86],
    [14.9, 41.57, 17.9, 41.46, 0.8],
    [14.9, 41.57, 16.93, 38.15, 0.63],
    [16.93, 38.15, 20.13, 36.4, 0.76],
    [20.13, 36.4, 22.9, 36.7, 0.65],
    [43.4, 36, 43, 39.95, 0.83],
    [43, 39.95, 41.8, 42.55, 0.65],
    [43, 39.95, 46.27, 41.96, 0.64],
    [46.27, 41.96, 49.9, 42.43, 0.7],
    [46.27, 41.96, 46.8, 45.66, 0.6],
    [43, 39.3, 39.8, 38.5, 0.55],
  ];
  function road(x, z) {
    let d = 8;
    for (const [a, b, u, t, w] of lanes) {
      const dx = u - a,
        dz = t - b,
        f = clamp(((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz), 0, 1);
      d = min(d, hypot(x - a - f * dx, z - b - f * dz) - w);
    }
    return d + 0.1 * wash(1.3 * x, 1.5 * z) + 0.044 * sin(9 * z + x * 7);
  }
  function marble(x, z, h) {
    const f = wash(x, z),
      l = scarp(x, z);
    if (h > 0.006) {
      // Broad beds of shell rock, with a thin iron-rich break that winds
      // through the terraces. The lowest courses pick up the lake colour.
      const bed = h + 0.21 * sin(0.62 * x + 0.28 * z) + 0.13 * cos(0.87 * z - 0.35 * x) + 0.057 * f;
      const seam = 0.5 + 0.5 * cos(5.8 * bed);
      const face = smooth(l % 1, 0.05, 0.52);
      const chalk = smooth(h, 0.02, 0.69) * (0.52 + 0.31 * face + 0.13 * f);
      const c = mix(0x53577b, 0xfff9e9, clamp(chalk + 0.12 * seam, 0, 1));
      c.lerp(color(0xbb7561), 0.42 * smooth(seam, 0.69, 0.99) * (1 - 0.57 * face));
      c.lerp(color(0x267d91), 0.61 * smooth(bank(x, z), -2.2, -0.32) * (1 - smooth(h, 0.3, 1.32)));
      return c.multiplyScalar(0.86 + 0.13 * face + 0.06 * f + 0.048 * cos(12 * bed));
    }
    const plaza = abs(x - 30.5) < 4.4 && z > 28 && z < 37;
    const foot = smooth(clear(x, z), -0.38, 0.74);
    const c = mix(0xdecaaf, 0xfff9e9, 0.59 + 0.4 * f);
    if (plaza) c.lerp(color(0xc5e4ec), 0.63 + 0.12 * f);
    const lawn = smooth(meadow(x, z) + f * 0.34, -0.53, 0.11);
    if (lawn > 0) {
      const d = road(x, z),
        m = mix(0x438c48, 0xaed548, 0.57 + 0.46 * f);
      m.lerp(mix(0xe5ab68, 0xffdb95, 0.5 + 0.46 * f), 1 - smooth(d, -0.17, 0.15));
      c.lerp(m, lawn);
    }
    const sacred = 1 - smooth(hypot((x - 31) * 0.67, z - 18), 1.5, 5.9);
    c.lerp(color(0x699cb0), sacred * (0.29 + 0.17 * cos(z * 0.96 + x * 0.69)));
    c.lerp(color(0x646282), 0.37 * (1 - foot) + 0.25 * smooth(l, -0.64, 0.12));
    return c.multiplyScalar(0.93 + 0.081 * f + 0.036 * cos(13 * x - 19 * z) + 0.04 * foot);
  }

  // Long refractions of white walls, glimpses of blue tile and bright
  // caustics across the shelf. The centre stays quiet across both weather
  // sequences (28,44) ↔ (34,44), with the descent at (31,41).
  function waterColor(x, z) {
    const f = wash(x * 0.82, z * 1.16);
    const glint =
      0.52 * sin(16 * z + x * 1.85 + f * 4) + 0.31 * cos(26 * z - 3 * x) + 0.17 * sin(14 * x + 21 * z);
    const d = bank(x, z) + 0.17 * f + 0.062 * glint;
    const delta = dive(x, z) + 0.082 * glint + 0.041 * f;
    const c = mix(0x102b7e, 0x1463bd, 0.42 + 0.36 * f + 0.18 * sin(0.67 * x - 0.25 * z + f));
    c.lerp(color(0x0a97ce), 1 - smooth(d + 0.45 * f, 1.62, 6.7));
    c.lerp(color(0x2ad0cb), 1 - smooth(d + 0.25 * f, 0.18, 2.14));
    c.lerp(color(0x0a2466), 0.93 * smooth(delta, -0.14, 0.12));
    c.lerp(color(0x041342), 0.76 * smooth(delta, 0.05, 1.03));
    const crest = 1 - smooth(abs(delta + 0.14), 0, 0.4);
    c.lerp(color(0x32dcdf), crest * (0.48 + 0.29 * glint));
    const mirrorX = x - 30.61 + 0.52 * glint + 0.27 * f;
    const island = 1 - smooth(abs(mirrorX), 3.21, 4.28);
    const skyMirror = island * smooth(z, 36.45, 36.67) * (1 - smooth(z + glint * 0.43, 36.55, 41.3));
    const flicker = smooth(glint + 0.26 * f, -0.58, 0.93);
    c.lerp(color(0x96e0ed), skyMirror * (0.12 + 0.45 * flicker) * (1 - smooth(z, 37.6, 39)));
    c.lerp(color(lapis), skyMirror * smooth(z, 37.3, 38.33) * (0.83 - 0.44 * flicker));
    // Broken reflections of the flanking lanterns, tall central cupola and
    // gilt finial, foreshortened beyond the white apron of the sanctuary.
    const domeY = z - 38.36 + 0.26 * glint + 0.19 * f;
    const mirror = min(hypot(mirrorX * 0.63, domeY * 0.56), hypot((abs(mirrorX) - 2.37) * 1.38, domeY));
    const shape = (1 - smooth(mirror, 0.72, 1.14)) * smooth(z, 36.98, 38.41);
    c.lerp(color(0x123891), shape * (0.74 - 0.39 * flicker));
    const rib = abs(sin((mirrorX * 3.68) / (1 - 0.21 * clamp(domeY, 0, 2))));
    c.lerp(color(0x8fdddd), shape * 0.34 * flicker * (1 - smooth(rib, 0.1, 0.66)));
    if (z > 39 && z < 40.8)
      c.lerp(color(0xffcd73), 0.44 * flicker * (1 - smooth(abs(mirrorX) + abs(z - 40) * 0.31, 0.02, 0.27)));
    c.lerp(color(0xc8ffea), (0.065 + 0.52 * flicker) * (1 - smooth(d, -0.08, 0.97)));
    return c.multiplyScalar((0.94 + 0.14 * glint + 0.083 * f) * (0.57 + 0.43 * smooth(d, -0.02, 0.29)));
  }
  function lakeTile(x, z) {
    const n = 8,
      ids = (batch.water ??= new Map());
    for (let j = 0; j <= n; j++)
      for (let i = 0; i <= n; i++) {
        const u = x - 0.5 + i / n,
          t = z - 0.5 + j / n;
        const k = x * n + i + 512 * (z * n + j);
        if (!ids.has(k)) ids.set(k, v(u, -0.046, t, waterColor(u, t)));
        if (j && i) quad(ids.get(k - 513), ids.get(k - 1), ids.get(k), ids.get(k - 512));
      }
    for (const [dx, dz] of [
      [1, 0],
      [0, 1],
      [-1, 0],
      [0, -1],
    ]) {
      if (lake(x + dx, z + dz)) continue;
      const u = x + dx * 0.5,
        t = z + dz * 0.5;
      // A submerged return along every dry cut, including the inside corners.
      for (const side of sides) {
        v(u - side * dz * 0.5, -0.16, t + side * dx * 0.5, 0x185992);
        v(u - side * dz * 0.5, 0.001, t + side * dx * 0.5, 0x7eaaa6);
      }
      const k = next();
      quad(k - 4, k - 2, k - 1, k - 3);
      for (let j = 0; j < 4; j++) {
        const s = jitter(0.37),
          l = range(0.037, 0.184);
        stroke(
          u - s * dz - l * dx,
          -0.029,
          t + s * dx - l * dz,
          range(0.064, 0.245),
          range(0.014, 0.04),
          Math.atan2(dx, -dz),
          jitter(0.07),
          pick([0x87faeb, 0xd4fff6, 0x62e3de]),
        );
      }
    }
    for (let i = 0; i < 4; i++) {
      const u = x + jitter(0.4),
        t = z + jitter(0.44),
        d = bank(u, t);
      const edge = abs(dive(u, t)) < 0.49;
      if (random() > 0.41 + 0.23 * sin(0.58 * x + 2 * z) && !edge) continue;
      const f = random(),
        a = 0.13 * sin(5 * t - u),
        l = range(0.086, 0.42);
      const c = waterColor(u, t).lerp(color(0x8ef9ff), range(0.046, 0.17) * (edge ? 2.3 : 1));
      stroke(u, -0.031, t, l, range(0.009, 0.032), a, jitter(0.044), c);
      if (f > 0.79) stroke(u + 0.09, -0.024, t + 0.076, l * 0.5, 0.012, a, 0.013, edge ? foam : 0x5ad9ea);
      if (f > 0.968 && d > 0.43) {
        jewel(u, -0.018, t, 0.119, 0.024, 0xbdffff);
        jewel(u, -0.014, t, 0.026, 0.155, 0xe6ffff);
      }
    }
  }

  function ground() {
    // Switch materials at the actual rock toe. Switching in whole tiles
    // would leave rectangular patches of shade across the marble.
    const n = 4,
      points = new Map();
    function point(i, j) {
      const id = i + j * 512;
      if (!points.has(id)) {
        const u = i / n - 0.5,
          t = j / n - 0.5;
        const coast =
          bank(u, t) > -0.51 &&
          sides.some((a) => sides.some((b) => lake(round(u + 0.001 * a), round(t + 0.001 * b))));
        const h = coast ? 0 : relief(u, t);
        // The bank sinks into the lake along the rounded shore.
        points.set(id, { id, u, t, h: coast ? shoreline.ground.bank(u, t) : h, c: marble(u, t, h) });
      }
      return points.get(id);
    }
    function vertex({ id, u, t, h, c }) {
      const ids = (batch.ground ??= new Map());
      if (!ids.has(id)) ids.set(id, v(u, h, t, c));
      return ids.get(id);
    }
    for (let z = -11; z < height + 8; z++)
      for (let x = -10; x < width + 10; x++) {
        if (lake(x, z)) {
          at(x, z);
          lakeTile(x, z);
          continue;
        }
        for (let j = 0; j < n; j++)
          for (let i = 0; i < n; i++) {
            const u = x * n + i,
              t = z * n + j;
            const a = point(u, t),
              b = point(u, t + 1),
              c = point(u + 1, t + 1),
              d = point(u + 1, t);
            at(x, z, max(a.h, b.h, c.h, d.h) > 0.004 ? 0 : 1);
            quad(vertex(a), vertex(b), vertex(c), vertex(d));
          }
      }
  }

  // Broken, chamfered flakes and long sun-bleached strata. Scatter in
  // drifts near obstructions, leaving the middle of a walk light and clean.
  function flake(x, y, z, w, d, h, c, n = 7) {
    const a = next(),
      phase = x * 6 - z * 3;
    for (let j = 0; j < n; j++) {
      const t = (j * circle) / n + phase,
        f = range(0.8, 1.13);
      v(x + w * f * cos(t), y, z + d * f * sin(t), c, 0.61);
    }
    const b = v(x, y + h, z, c, 1.21);
    for (let j = 0; j < n; j++) tri(b, a + ((j + 1) % n), a + j);
  }
  function rock(x, y, z, r, h, d) {
    const k = range(0.9, 1.09);
    const split = 0.48 + 0.13 * sin(3 * x - 1.7 * z);
    const wetFoot = smooth(bank(x, z), -1.5, 0.1);
    turn(
      x,
      y,
      z,
      r,
      d,
      [
        [-0.48 * h, 1, slate, 0.67],
        [0.24 * h, 1, mix(0x88778b, reef, wetFoot), k],
        [split * h, 0.81, mix(0xad7970, 0x4d9698, wetFoot), k],
        [(split + 0.09) * h, 0.98, 0xf1bc85, k],
        [0.9 * h, 0.88, 0xffebcc, k],
        [h, 0.62, 0xfff9ef, k],
      ],
      8,
      0.136,
    );
  }
  // Pointed fleshy leaves with a lit fold along the midrib.
  function rosette(x, y, z, r, n = 9) {
    const phase = random() * circle;
    for (let j = 0; j < n; j++) {
      const t = phase + j * 2.4,
        u = cos(t),
        d = sin(t),
        w = r * range(0.097, 0.21);
      const h = r * (0.26 + j / n) * range(0.7, 1.21),
        l = r * range(0.7, 1.1) * (1 - (0.67 * j) / n);
      const c = pick([0x72b140, 0x298f66, 0x94c856, 0x58be73]);
      const a = v(x, y, z, fir);
      v(x + u * l * 0.46 - d * w, y + h * 0.63, z + d * l * 0.46 + u * w, c, 0.72);
      v(x + u * l * 0.46 + d * w, y + h * 0.63, z + d * l * 0.46 - u * w, c, 0.97);
      v(x + u * l * 0.61, y + h * 0.78, z + d * l * 0.61, c, 1.08);
      v(x + l * u, y + h, z + l * d, mix(c, sun, 0.24));
      tri(a, a + 1, a + 3);
      tri(a + 3, a + 1, a + 4);
      tri(a, a + 3, a + 2);
      tri(a + 3, a + 4, a + 2);
    }
  }
  function cluster(x, y, z, r, petals) {
    for (let i = 0; i < 6; i++) {
      const a = i * 2.4,
        k = r * (i / 6) ** 0.5;
      const u = x + k * cos(a),
        t = z + k * sin(a) * 0.76,
        h = y + r * (0.16 - (0.37 * i) / 6);
      const c = i < 2 ? lime : i < 4 ? leaf : jade;
      bud(u, h, t, r * range(0.4, 0.7), c, r * 0.45, r * 0.47, 6);
      if (!petals || i === 2) continue;
      const b = r * range(0.18, 0.35);
      bud(u, h + r * 0.32, t + 0.13 * r, b, i % 2 ? petals : mix(petals, pearl, 0.23), b * 0.9, b, 5);
      if (i % 2) bud(u + b, h + r * 0.44, t, b * 0.73, petals, b * 0.6, b * 0.73, 5);
    }
  }
  function trailing(x, y, z, r, petals) {
    cluster(x, y, z, r, petals);
    for (let j = 0; j < 3; j++) {
      let u = x + (j - 1) * r * 0.43;
      const n = 3 + floor(random() * 5);
      for (let i = 0; i < n; i++) {
        const t = z + r * (0.87 + 0.12 * sin(2 * i));
        const h = y - r * (0.22 + 0.29 * i),
          w = r * (0.34 - (0.16 * i) / n);
        if (h < 0.08) break;
        u += r * jitter(0.19);
        bud(u, h, t, w, i % 2 ? jade : leaf, w * 1.24, w * 0.72, 5);
        if (i % 3 === 0) bud(u + 0.052, h + 0.03, t + 0.035, w * 0.74, petals, w * 0.89, w * 0.6, 5);
      }
    }
  }
  function cypress(x, y, z, h) {
    const r = h * range(0.12, 0.18);
    stem([x, y - 0.08, z], [x, y + h * 0.5, z], r * 0.26, bronze, r * 0.16);
    turn(
      x,
      y,
      z,
      r,
      r,
      [
        [h * 0.13, 0.42, fir, 0.51],
        [h * 0.26, 0.93, fir],
        [h * 0.48, 1, jade],
        [h * 0.77, 0.66, leaf],
        [h, 0.067, lime],
      ],
      9,
      0.069,
    );
    for (let i = 0; i < 14; i++) {
      const t = i * 2.4,
        f = i / 16,
        w = r * (0.61 - 0.28 * f),
        k = r * (0.69 - 0.4 * f);
      bud(
        x + k * cos(t),
        y + h * (0.31 + 0.68 * f),
        z + k * sin(t),
        w,
        mix(fir, lime, f * f * 0.78 + 0.04),
        h * 0.139,
        w,
        6,
      );
    }
  }
  // Five compact orange trees beside the lake. A forked trunk, shaded
  // foliage lobes and folded leaf fans keep a crown inside its garden.
  function citrus(x, z, size) {
    at(x, z);
    const h = size * 3.74;
    turn(
      x,
      0,
      z,
      0.143,
      0.148,
      [
        [0, 1.28, 0x52353a],
        [0.29, 0.76, bronze],
        [h * 0.47, 0.69, 0x784137],
        [h * 0.71, 0.28, ochre],
      ],
      8,
      0.081,
    );
    for (let i = 0; i < 13; i++) {
      const a = 2.4 * i,
        f = i / 13,
        r = size * (1.16 - 0.5 * f),
        l = r * (0.84 - 0.37 * f);
      const u = x + l * cos(a),
        w = z + l * sin(a),
        y = h * (0.531 + 0.392 * f) + jitter(0.062);
      if (i < 6) stem([x, h * 0.293, z], [u, y, w], 0.072, 0x6b4335, 0.038);
      const c = mix(fir, lime, 0.04 + 0.63 * f * f);
      bud(u, y, w, r, c, r * 0.764, r, 9);
      for (let j = 0; j < 18; j++) {
        const b = a + j * 2.4,
          p = 0.24 + j * 0.093;
        const dx = cos(b),
          dz = sin(b),
          q = r * sin(p) * 0.92;
        const px = u + q * dx,
          pz = w + q * dz,
          py = y + 0.69 * r * cos(p);
        const tint = mix(c, j % 3 ? leaf : lime, range(0.17, 0.69));
        for (const d of [-0.58, 0.58]) {
          const e = cos(b + d),
            g = sin(b + d),
            length = r * range(0.37, 0.68);
          const width = r * 0.153,
            rise = r * (0.24 - 0.31 * sin(p) + jitter(0.23));
          const k = v(px, py, pz, c, 0.79);
          v(
            px + length * 0.43 * e - width * g,
            py + rise * 0.53,
            pz + length * 0.43 * g + width * e,
            tint,
            0.76,
          );
          v(px + length * 0.43 * e + width * g, py + rise * 0.53, pz + length * 0.43 * g - width * e, tint);
          v(px + length * 0.5 * e, py + rise * 0.53 + 0.068, pz + length * 0.5 * g, tint, 1.21);
          v(px + length * e, py + rise, pz + length * g, mix(tint, lime, 0.52));
          tri(k, k + 1, k + 3);
          tri(k + 1, k + 4, k + 3);
          tri(k + 3, k + 4, k + 2);
          tri(k + 3, k + 2, k);
        }
        if (j === 16 || (j === 13 && i % 2))
          bud(px + 0.124 * dx, py - 0.081, pz + 0.124 * dz, 0.087, i % 3 ? gold : coral, 0.1, 0.087, 7);
      }
    }
  }
  function verge(x, z) {
    const t = tile(x, z),
      h = relief(x, z);
    if (cliff(x, z)) {
      // A thin, partly submerged reef closes only the blocked water.
      if (lake(x, z)) {
        for (let j = 0; j < 3; j++) {
          const u = x + jitter(j ? 0.29 : 0.065),
            w = z + jitter(j ? 0.27 : 0.065);
          rock(u, -0.08, w, range(0.22, 0.36), range(j ? 0.19 : 0.423, 0.57), range(0.21, 0.35));
        }
        return;
      }
      if (h > 0.4 && (scarp(x, z) < 1.9 || random() < 0.19)) {
        const r = range(0.22, 0.5);
        if (random() < 0.68) rock(x, h - 0.24, z, r, range(0.29, 0.57), r * 0.74);
        if (random() < 0.19) rosette(x + 0.082, h + 0.08, z + 0.15, r * 0.84);
        if (scarp(x, z + 1) < 0 && random() < 0.18)
          trailing(x, h + 0.025, z + 0.12, r * 0.73, pick([rose, coral, pearl]));
      }
      return;
    }
    if (solid(x, z) || wet(x, z) || steps(t)) return;
    const lawn = grass(x, z),
      island = z >= 32 && z <= 36 && x >= 27 && x <= 34;
    if (lawn) {
      at(x, z, 1);
      for (let i = 0; i < 43; i++) {
        const u = x + jitter(0.48),
          w = z + jitter(0.48),
          d = road(u, w),
          f = wash(u, w);
        if (d < 0.085 + f * 0.13 || meadow(u, w) < -0.05) continue;
        const r = range(0.06, 0.17) * (1 + 0.42 * f);
        for (let j = 0; j < 4; j++) {
          const a = 2.4 * j + random(),
            l = r * range(0.47, 0.91),
            dx = sin(a) * l,
            dz = cos(a) * l;
          const k = v(u - 0.19 * dz, 0.003, w + 0.19 * dx, 0x488033);
          v(u + 0.19 * dz, 0.003, w - 0.19 * dx, 0x5c9231);
          v(u + dx * 0.71 + 0.02, l, w + dz * 0.71, pick([0x8ac741, 0xd6df69, 0xbace54]));
          tri(k, k + 1, k + 2);
        }
        if (i < 5 && f > -0.07 && d > 0.26 && hypot(u - x, w - z) > 0.21)
          flower(u, w, pick([pearl, salt, coral, sun]));
      }
    }
    if (island || (z >= 16 && z <= 20 && abs(x - 31) < 2)) return;
    at(x, z, 1);
    for (let j = 0; j < 6; j++) {
      const u = x + jitter(0.445),
        w = z + jitter(0.44),
        f = clear(u, w);
      if ((f > 0.52 && random() < 0.67) || bank(u, w) > -0.11) continue;
      const r = range(0.045, 0.192) * (0.8 + 0.27 * sin(u * 2 + w));
      flake(
        u,
        0.004,
        w,
        r,
        r * range(0.42, 0.72),
        0.018,
        lawn ? pick([wheat, 0xedba7a, 0xffd68a]) : pick([pearl, wheat, 0xd7c2b1, 0xfff9e1]),
      );
    }
  }

  // Succulents and creeping bougainvillea root in cracks, following the
  // exposed sides of a ledge. Leave the foot of stair flights open.
  function pocket(x, z, dx, dz) {
    const t = tile(x + dx, z + dz);
    if (steps(t) || t === 0x221 || grove(t)) return;
    const onLake = lake(x + dx, z + dz);
    const u = x + dx * 0.38,
      w = z + dz * 0.38,
      f = wash(x * 0.49, z * 0.47);
    if (onLake) {
      for (let j = 0; j < 3; j++) {
        const r = range(0.11, 0.27),
          a = u - dz * jitter(0.37),
          b = w + dx * jitter(0.37);
        rock(a, -0.043, b, r, r * range(0.91, 2.08), r * 0.86);
        if (j === 0)
          stroke(a + 0.19 * dx, -0.021, b + 0.19 * dz, 0.283, 0.019, Math.atan2(dx, -dz), -0.092, foam);
      }
    }
    if (random() > 0.48 + 0.39 * f) return;
    const petals = pick([rose, rose, coral, salt, ruby]);
    const count = 4 + floor(4 * random());
    for (let i = 0; i < count; i++) {
      const a = (i / count - 0.5) * 0.88,
        r = range(0.113, 0.269);
      const k = 0.19 * sin(6 * a + z * 3) - 0.05;
      const px = u - a * dz + k * dx,
        pz = w + a * dx + k * dz;
      const h = relief(px, pz);
      // Embed the darker leaf mass into the rock. Front leaves fall
      // over it into the light, with warm bracts at the ends of stems.
      bud(px, h + 0.017, pz, r, i % 2 ? fir : jade, r * 1.02, r, 5);
      for (let j = 0; j < 7; j++) {
        const b = j * 2.4 + i,
          l = r * range(0.51, 1.13),
          s = l * cos(b),
          q = l * sin(b);
        const y = h + 0.024 + r * range(0.49, 1.13);
        const c = pick([0x63ac38, 0x91ca42, 0x279447, 0x37ab78]);
        const n = v(px, h, pz, fir);
        v(px + s * 0.5 - q * 0.34, y - r * 0.06, pz + q * 0.5 + s * 0.34, c, 0.72);
        v(px + s, y + r * 0.013, pz + q, c, 1.26);
        v(px + s * 0.5 + q * 0.33, y, pz + q * 0.5 - s * 0.33, c);
        quad(n, n + 1, n + 2, n + 3);
        if (j < 2 && i % 3) {
          const g = v(px + s * 0.72, y + 0.081, pz + q * 0.72, i % 2 ? petals : mix(petals, salt, 0.21));
          for (let m = 0; m < 5; m++) {
            const angle = (m * circle) / 5 + b;
            v(px + s * 0.72 + 0.066 * cos(angle), y + 0.026, pz + q * 0.72 + 0.066 * sin(angle), petals);
          }
          for (let m = 0; m < 5; m++) tri(g, g + 1 + ((m + 1) % 5), g + 1 + m);
        }
      }
    }
  }

  // Stairs read as courses of ivory nosing with cool risers. Their shallow
  // sawtooth stays inside the boot height of the level field skeleton.
  function flight(x, z) {
    const w = tile(x + 1, z) === 0x245 ? 2 : 1,
      u = x + (w - 1) * 0.5;
    at(u, z, 1);
    for (let i = 0; i < 4; i++) {
      const t = z - 0.375 + i * 0.25,
        h = 0.048 - 0.007 * i;
      block(u, 0.009, t, w - 0.061, h * 2, 0.249, 0x797b96, 0.022);
      block(u, h + 0.011, t - 0.019, w - 0.064, 0.038, 0.224, i % 2 ? salt : pearl, 0.02);
      for (const s of sides) jewel(u + s * (w * 0.5 - 0.127), h + 0.033, t, 0.043, 0.068, azure);
    }
    at(u, z);
    for (const s of sides) {
      const dx = u + s * (w * 0.5 - 0.052);
      block(dx, 0.068, z, 0.097, 0.149, 0.995, wheat);
      block(dx, 0.147, z, 0.093, 0.046, 0.986, pearl);
    }
  }
  function rail(x, z, t) {
    const xRun = railing(tile(x - 1, z)) || railing(tile(x + 1, z));
    const zRun = railing(tile(x, z - 1)) || railing(tile(x, z + 1));
    const column = (t !== 0x241 && t !== 0x25e) || (x + z) % 3 === 0;
    at(x, z);
    for (const d of [0, 1]) {
      if (d ? !zRun : !xRun) continue;
      const before = railing(tile(x - 1 + d, z - d)),
        after = railing(tile(x + 1 - d, z + d));
      const l = 0.5 * (Number(before) + Number(after)),
        offset = 0.25 * (Number(after) - Number(before));
      const u = x + offset * (1 - d),
        w = z + offset * d;
      block(u, 0.11, w, d ? 0.265 : l, 0.25, d ? l : 0.265, 0xd7af89);
      block(u, 0.531, w, d ? 0.173 : l, 0.116, d ? l : 0.173, 0xf4d4a4);
      block(u, 0.613, w, d ? 0.214 : l, 0.079, d ? l : 0.214, salt);
      for (const s of sides) {
        if (s < 0 ? !before : !after) continue;
        turn(
          x + s * 0.305 * (1 - d),
          0.21,
          z + s * 0.305 * d,
          0.079,
          0.079,
          [
            [0, 1, pearl],
            [0.15, 0.56, wheat],
            [0.28, 1, salt],
          ],
          6,
        );
      }
    }
    if (column) {
      block(x, 0.32, z, 0.298, 0.69, 0.298, pearl);
      block(x, 0.642, z, 0.362, 0.107, 0.362, cobalt);
      block(x, 0.731, z, 0.378, 0.104, 0.378, salt);
      if (t === 0x246 || t === 0x247) bud(x, 0.842, z, 0.112, gold);
    } else if (random() < 0.27) cluster(x, 0.31, z + 0.167, 0.19, pick([coral, rose]));
  }

  // The cupolas are built in overlapping courses of glazed fish-scale tile.
  // Each tile has a dark return, curved lip and a lifted highlight. Alternate
  // half a course around the drum, shrinking the count towards the gold cap.
  function dome(x, y, z, r, h, base = cobalt, light = azure, grand = false) {
    const n = grand ? 48 : r > 0.9 ? 32 : 20;
    const dark = mix(base, ink, 0.64);
    turn(
      x,
      y,
      z,
      r,
      r,
      [
        [-0.21, 0.91, dark],
        [-0.18, 1.025, pearl],
        [-0.096, 1.032, salt],
        [-0.091, 1.015, gold],
        [-0.051, 1.01, bronze],
        [-0.046, 1.005, dark],
        [0.014, 1, dark],
      ],
      n,
    );
    const rows = grand ? 10 : r > 0.9 ? 7 : 5;
    for (let i = 0; i < rows; i++) {
      const t0 = (1.49 * i) / rows,
        t1 = (1.49 * (i + 1)) / rows;
      const count = max(6, round((grand ? 18 : r > 0.9 ? 12 : 8) * cos(t0)) * 2);
      for (let k = 0; k < count; k++) {
        const p = ((k + 0.5 * (i % 2)) * circle) / count;
        const key = 0.46 + 0.28 * cos(p - 0.64) + 0.16 * sin(t1 * 2) + jitter(0.117);
        const hue = mix(base, light, clamp(key * key, 0, 1));
        if (grand) {
          // A scalloped turquoise band under the gold cage.
          const wave = i === 2 + (k % 2) || i === 8;
          hue.lerp(color(wave ? pool : lapis), wave ? 0.76 : 0.39);
        }
        const a = next();
        for (const [angle, offset, f] of [
          [t0, -0.005, 0.36],
          [t0, 0.012, 0.85],
          [t0 + 0.034, 0.012, 1.16],
          [t1 + 0.026, 0, 1],
        ]) {
          const m = next();
          for (let j = 0; j < 3; j++) {
            const theta = p + (j * PI) / count;
            const t = angle - (j === 1 && angle <= t0 + 0.034 && i > 0 ? 0.034 : 0);
            const radius = r * (cos(t) + offset);
            v(
              x + radius * cos(theta),
              y + h * sin(t),
              z + radius * sin(theta),
              hue,
              f * (j === 1 ? 1 : 0.86),
            );
          }
          if (m !== a) for (let j = 0; j < 2; j++) quad(m - 3 + j, m + j, m + 1 + j, m - 2 + j);
        }
      }
    }
    // Raised meridians lead down to the tear-shaped inlays around the eave.
    const ribs = grand ? 12 : 8;
    for (let k = 0; k < ribs; k++) {
      const p = (circle * k) / ribs,
        l = grand ? 0.022 : 0.016,
        a = next();
      for (let j = 0; j <= 10; j++) {
        const t = j * 0.146;
        for (const s of [-1, 0, 1]) {
          const theta = p + (s * l) / max(0.38, cos(t)),
            f = s === 0 ? 1.044 : 1.014;
          v(
            x + r * f * cos(t) * cos(theta),
            y + h * f * sin(t),
            z + r * f * cos(t) * sin(theta),
            grand ? (s === 0 ? sun : gold) : s === 0 ? mix(light, foam, 0.41) : light,
          );
        }
        const m = a + j * 3;
        if (j) for (let d = 0; d < 2; d++) quad(m + d - 3, m + d, m + d + 1, m + d - 2);
      }
      if (grand) bud(x + r * cos(p), y + 0.035, z + r * sin(p), 0.07, sun, 0.132, 0.07);
    }
    const u = r * 0.124;
    turn(
      x,
      y + h,
      z,
      u,
      u,
      [
        [-u * 0.48, 1.44, bronze],
        [0, 1.52, gold],
        [u * 0.32, 1.26, sun],
        [u * 0.59, 0.48, bronze],
        [u * 1.94, 0.23, gold],
      ],
      12,
    );
    bud(x, y + h + u * 1.42, z, u * 0.66, sun, u * 0.87, u * 0.66, 9);
    if (grand) {
      turn(
        x,
        y + h + u * 2,
        z,
        u,
        u,
        [
          [0, 0.49, bronze],
          [0.09, 0.64, gold],
          [0.39, 0.11, sun],
        ],
        10,
      );
      bud(x, y + h + 0.346, z, 0.121, pool, 0.165, 0.121);
    }
  }

  // Spring line at y, opening down to bottom. Sweep a moulding or a pane
  // around the same arch so that even the small fanlights sit in reveal.
  function arch(x, y, z, bottom, r, profile, n = 14) {
    const stride = n + 3;
    for (let k = 0; k < profile.length; k++) {
      const [off, d, c, l = 1] = profile[k],
        a = next(),
        q = r + off;
      v(x + q, bottom, z + d, c, l * 0.68);
      for (let j = 0; j <= n; j++) {
        const t = (PI * j) / n;
        v(x + q * cos(t), y + q * sin(t), z + d, c, l * (0.94 + 0.08 * sin(t)));
      }
      v(x - q, bottom, z + d, c, l * 0.68);
      if (k) for (let j = 0; j < stride - 1; j++) quad(a - stride + j, a - stride + j + 1, a + j + 1, a + j);
      if (profile.length === 1) lid(a, stride, true);
    }
  }
  function frame(x, y, z, bottom, r, w, c) {
    arch(x, y, z, bottom, r, [
      [w, 0, c, 0.53],
      [w, 0.051, c, 0.95],
      [w * 0.81, 0.079, c, 1.07],
      [0.018, 0.079, c],
      [0, 0.053, c, 0.7],
      [0, 0.007, ink],
    ]);
  }
  function column(x, z, y, h, r) {
    turn(
      x,
      y,
      z,
      r,
      r,
      [
        [0, 1.19, ochre],
        [0.059, 1.28, wheat],
        [0.126, 1.24, pearl],
        [0.17, 0.95, cobalt],
        [0.211, 0.9, gold],
        [0.27, 0.79, pearl],
        [h - 0.245, 0.66, 0xffedce],
        [h - 0.204, 0.98, wheat],
        [h - 0.165, 1.096, pearl],
        [h - 0.109, 1, azure],
        [h - 0.074, 1.22, gold],
        [h, 1.27, pearl],
      ],
      10,
    );
  }
  function lamp(x, y, z) {
    stem([x, y + 0.19, z - 0.19], [x, y + 0.28, z], 0.029, bronze);
    turn(
      x,
      y,
      z,
      0.109,
      0.109,
      [
        [-0.201, 0.29, bronze],
        [-0.164, 1, bronze],
        [-0.12, 0.9, gold],
        [0.086, 1.11, 0xffef9a],
        [0.117, 1.24, ink],
        [0.195, 0.51, bronze],
        [0.23, 0.24, sun],
      ],
      6,
    );
    for (const s of sides)
      stem(
        [x + s * 0.068, y - 0.125, z + 0.059],
        [x + s * 0.081, y + 0.123, z + 0.061],
        0.012,
        bronze,
        0.011,
        4,
      );
  }
  function door(x, z, c, publicDoor = false) {
    const y = 1.31,
      r = publicDoor ? 0.553 : 0.453,
      edge = publicDoor ? gold : wheat;
    arch(x, y, z, 0.05, r + 0.026, [[0, 0.018, ink]]);
    frame(x, y, z, 0.047, r, 0.145, pearl);
    arch(x, y, z + 0.025, 0.083, r - 0.052, [[0, 0, c]]);
    arch(x, y, z + 0.031, y - 0.078, r - 0.086, [[0, 0, 0xffd97a]]);
    for (let i = 1; i <= 5; i++) {
      const a = (i * PI) / 6;
      stem(
        [x, y - 0.044, z + 0.049],
        [x + (r - 0.064) * cos(a), y + (r - 0.064) * sin(a), z + 0.048],
        0.019,
        edge,
        0.014,
        5,
      );
    }
    block(x, y - 0.063, z + 0.051, 2 * r - 0.071, 0.077, 0.054, edge);
    for (const s of sides) {
      const a = x + s * (r * 0.5 - 0.028);
      for (let i = 0; i < 2; i++) {
        const u = a + (i - 0.5) * r * 0.38;
        block(u, 0.664, z + 0.046, r * 0.34, 1.031, 0.047, mix(c, azure, i ? 0.22 : 0.096), 0.023);
      }
      block(a, 0.341, z + 0.087, r * 0.81, 0.326, 0.046, mix(c, ink, 0.37), 0.034);
      jewel(a, 0.339, z + 0.116, r * 0.24, 0.123, edge, true);
      block(a, 0.89, z + 0.08, r * 0.716, 0.523, 0.049, publicDoor ? 0x84d8df : mix(c, ink, 0.27));
      if (publicDoor) block(a, 0.96, z + 0.111, r * 0.718, 0.035, 0.032, salt);
      coin(x + 0.097 * s, 0.76, z + 0.113, 0.049, sun, 10);
    }
    block(x, 0.048, z + 0.239, 2 * r + 0.463, 0.101, 0.434, wheat);
    block(x, 0.103, z + 0.214, 2 * r + 0.396, 0.059, 0.39, salt);
    block(x, 0.027, z + 0.524, 2 * r + 0.512, 0.054, 0.192, pearl);
    for (const s of sides) block(x + s * (r + 0.071), 0.182, z + 0.054, 0.178, 0.29, 0.189, wheat);
    jewel(x, y + r + 0.041, z + 0.091, 0.063, 0.1, cobalt, true);
  }
  function window(x, y, z, w, h, c = pool, shutters = false) {
    const r = w * 0.5,
      spring = y + h - r;
    arch(x, spring, z, y, r, [[0, 0.012, ink]], 10);
    frame(x, spring, z, y, r, 0.068, pearl);
    arch(x, spring - 0.012, z, y + 0.039, r - 0.033, [[0, 0.024, c]], 10);
    arch(x, spring - 0.019, z, spring - 0.184, r - 0.044, [[0, 0.032, mix(c, ink, 0.58)]], 10);
    block(x, y + h * 0.48, z + 0.049, 0.032, h * 0.886, 0.039, pearl);
    block(x, spring - 0.145, z + 0.053, w, 0.038, 0.045, pearl);
    block(x, y, z + 0.056, w + 0.205, 0.093, 0.207, salt);
    if (shutters)
      for (const s of sides) {
        const u = x + s * (r + 0.123);
        block(u, (y + spring) / 2, z + 0.019, 0.12, h - r, 0.082, lapis);
        for (let i = 0; i < 5; i++)
          block(u, y + (0.09 + 0.174 * i) * (h - r), z + 0.067, 0.106, 0.057, 0.037, azure);
      }
  }
  function urn(x, y, z, r, petals) {
    turn(
      x,
      y,
      z,
      r,
      r,
      [
        [0, 0.53, bronze],
        [r * 0.28, 0.63, clay],
        [r * 1.03, 1, clay],
        [r * 1.25, 0.86, wheat],
        [r * 1.41, 0.82, clay],
        [r * 1.44, 0.94, bronze],
        [r * 1.61, 0.95, clay],
        [r * 1.64, 0.72, 0x4b3844],
      ],
      10,
    );
    rosette(x, y + r * 1.44, z, r * 1.38);
    if (petals) cluster(x, y + r * 2.08, z, r * 0.96, petals);
  }
  // Both cartridge house tilesets include closed, window-only houses.
  // Use the roof anchors for those, and reserve doors for real warps.
  function villa(x, z, live, white, index) {
    at(x, z);
    const rear = solid(x, z - 3),
      depth = rear ? 2.95 : 2.04;
    const center = z + 0.076 - depth * 0.5,
      r = rear ? 1.238 : 0.94;
    const h = 2.054 + 0.086 * (index % 3),
      wall = white ? salt : 0xffe7c2;
    const trim = white ? cobalt : reef,
      bloom = pick([rose, coral, ruby]);
    block(x, h * 0.5, center, 2.712, h, depth, wall, 0.238);
    block(x, 0.173, center, 2.784, 0.386, depth + 0.061, 0xd6a579, 0.145);
    block(x, 0.389, center, 2.79, 0.09, depth + 0.074, trim, 0.043);
    block(x, h - 0.121, center, 2.76, 0.15, depth + 0.049, trim);
    block(x, h, center, 2.917, 0.17, depth + 0.127, pearl, 0.097);
    block(x, h + 0.107, center, 2.858, 0.103, depth + 0.121, salt);
    if (rear) {
      // Foundation at the three solid roof tiles. The eastern pair with
      // passable roof rows has a shallower footprint and no rear plinth.
      block(x, 0.164, z - 2.992, 2.83, 0.369, 0.798, 0xdfc297, 0.145);
      for (const s of sides) rosette(x + 0.784 * s, 0.322, z - 3.121, 0.289);
    }
    // A raised square lantern and a circular drum soften the transition.
    turn(
      x,
      h + 0.122,
      center,
      r,
      r,
      [
        [-0.047, 0.978, 0xbb895f],
        [0.12, 0.969, pearl],
        [0.275, 0.941, salt],
        [0.316, 1, trim],
      ],
      24,
    );
    dome(
      x,
      h + 0.438,
      center,
      r,
      r * (white ? 0.84 : 0.72),
      white ? cobalt : 0x104792,
      white ? 0x248fdf : 0x18a5c6,
    );
    for (const s of sides) {
      const u = x + s * 1.215;
      turn(
        u,
        h + 0.14,
        center + depth * 0.411,
        0.108,
        0.108,
        [
          [0, 1, wheat],
          [0.12, 0.87, salt],
          [0.157, 0.6, trim],
        ],
        8,
      );
      // Narrow louvred side windows face the stair lanes.
      for (const dz of [-0.43, 0.42]) {
        block(x + s * 1.356, 1.17, center + dz, 0.059, 0.86, 0.46, lapis);
        block(x + s * 1.388, 1.19, center + dz, 0.041, 0.741, 0.365, pool);
        for (let i = 0; i < 4; i++)
          block(x + s * 1.41, 1.07 + i * 0.15, center + dz, 0.039, 0.052, 0.389, trim);
        block(x + s * 1.39, 0.73, center + dz, 0.16, 0.085, 0.56, salt);
      }
      const a = x + s * 0.925;
      window(a, 0.744, z + 0.081, 0.394, 0.856, index % 3 ? pool : 0xffbf52);
      block(a, 0.65, z + 0.166, 0.555, 0.17, 0.264, clay);
      cluster(a, 0.762, z + 0.26, 0.22, bloom);
    }
    if (live) {
      door(x, z + 0.11, index % 3 ? lapis : 0x97402e);
      lamp(x - 0.601, 1.585, z + 0.285);
      urn(x + 1.045, 0, z + 0.28, 0.143, bloom);
      if (index === 8) {
        // Paired leaf and acorn medallions on the Seedot & Lotad house.
        for (const s of sides) {
          coin(x + s * 0.9, 1.784, z + 0.126, 0.131, bronze, 14);
          coin(x + s * 0.9, 1.784, z + 0.162, 0.095, s === 1 ? lime : gold, 12);
          jewel(x + s * 0.9, 1.784, z + 0.201, 0.046, 0.073, fir, true);
        }
      }
    } else {
      window(x, 0.66, z + 0.08, 0.76, 1.085, 0xffc357, true);
      block(x, 0.372, z + 0.23, 1.366, 0.24, 0.38, trim);
      for (const j of [-1, 0, 1]) cluster(x + 0.419 * j, 0.538, z + 0.28, 0.264, bloom);
    }
    if (index % 3 !== 1) {
      const s = index % 2 ? 1 : -1;
      trailing(x + 1.057 * s, h + 0.138, z + 0.044, 0.312, bloom);
      cluster(x + 0.75 * s, h + 0.142, z + 0.07, 0.207, bloom);
    }
    if (index % 3 === 1) {
      // A little shuttered wind catcher on the limewashed roof terrace.
      const a = x + 1.026,
        t = center + 0.777;
      block(a, h + 0.349, t, 0.453, 0.431, 0.469, wall);
      for (let j = 0; j < 3; j++) block(a, h + 0.271 + j * 0.084, t + 0.232, 0.287, 0.047, 0.032, trim);
      block(a, h + 0.58, t, 0.542, 0.095, 0.553, trim);
      block(a, h + 0.655, t, 0.47, 0.095, 0.482, pearl);
      bud(a, h + 0.751, t, 0.094, gold);
    } else {
      for (let i = 0; i < 11; i++)
        jewel(x + (i - 5) * 0.215, h - 0.11, z + 0.111, 0.065, 0.047, i % 2 ? sun : foam, true);
    }
  }

  // Cut enamel lettering, laid along the actual sign spans.
  const strokes = {
    M: [
      [
        [0, 1],
        [0, 0],
        [0.5, 0.64],
        [1, 0],
        [1, 1],
      ],
    ],
    A: [
      [
        [0, 1],
        [0.5, 0],
        [1, 1],
      ],
      [
        [0.22, 0.64],
        [0.78, 0.64],
      ],
    ],
    R: [
      [
        [0, 1],
        [0, 0],
        [0.87, 0],
        [1, 0.22],
        [0.87, 0.51],
        [0, 0.51],
      ],
      [
        [0.46, 0.51],
        [1, 1],
      ],
    ],
    T: [
      [
        [0, 0],
        [1, 0],
      ],
      [
        [0.5, 0],
        [0.5, 1],
      ],
    ],
    G: [
      [
        [1, 0],
        [0.22, 0],
        [0, 0.2],
        [0, 0.8],
        [0.22, 1],
        [1, 1],
        [1, 0.53],
        [0.59, 0.53],
      ],
    ],
    Y: [
      [
        [0, 0],
        [0.5, 0.52],
        [1, 0],
      ],
      [
        [0.5, 0.52],
        [0.5, 1],
      ],
    ],
  };
  function letters(text, x, y, z, h, c) {
    Array.from(text).forEach((ch, j) => {
      const u = x + (j - (text.length - 1) * 0.5) * h * 1.057;
      const xy = ([a, b]) => [u + h * (a - 0.5) * 0.684, y + h * (0.5 - b), z];
      for (const line of strokes[ch])
        for (let i = 1; i < line.length; i++) stem(xy(line[i - 1]), xy(line[i]), h * 0.091, c, h * 0.091, 6);
    });
  }
  // Bevel the enamel into the same batch as its mounting plate.
  function heart(x, y, z, r, face, edge) {
    const shape = new T.Shape();
    shape.moveTo(0, 0.42);
    shape.bezierCurveTo(-0.44, 1.14, -1.36, 0.52, -0.74, -0.21);
    shape.quadraticCurveTo(-0.49, -0.53, 0, -0.91);
    shape.quadraticCurveTo(0.49, -0.53, 0.74, -0.21);
    shape.bezierCurveTo(1.36, 0.52, 0.44, 1.14, 0, 0.42);
    const rim = shape.getPoints(6).slice(0, -1);
    const a = v(x, y, z + r * 0.24, face, 1.12);
    for (const p of rim) {
      v(x + p.x * r, y + p.y * r, z, edge);
      v(x + p.x * r * 0.91, y + p.y * r * 0.91, z + r * 0.16, face, 0.96 + 0.16 * p.y);
    }
    for (let i = 0; i < rim.length; i++) {
      const b = a + 1 + 2 * i,
        c = a + 1 + 2 * ((i + 1) % rim.length);
      quad(b, c, c + 1, b + 1);
      tri(a, b + 1, c + 1);
    }
    bud(x - r * 0.5, y + r * 0.48, z + r * 0.2, r * 0.152, 0xffffff, r * 0.072, r * 0.043);
  }
  function drop(x, y, z, r) {
    const a = v(x, y, z + 0.11 * r, 0x97ffff);
    for (let j = 0; j < 20; j++) {
      const t = (j * circle) / 20;
      v(
        x + r * cos(t) * (0.72 - 0.3 * sin(t)),
        y + r * (sin(t) + 0.33 * max(0, sin(t)) ** 6),
        z,
        j < 10 ? pool : azure,
      );
    }
    for (let j = 0; j < 20; j++) tri(a, a + 1 + j, a + 1 + ((j + 1) % 20));
    jewel(x - 0.24 * r, y + 0.216 * r, z + 0.143 * r, r * 0.134, r * 0.268, salt, true);
  }
  function shop(x, z, center) {
    at(x, z);
    const u = x + 0.5,
      w = z - 1.254;
    const enamel = center ? 0xea392e : azure,
      shade = center ? 0x8c2541 : lapis;
    const light = center ? 0xff8044 : 0x46d8ed;
    block(u, 1.15, w, 3.876, 2.32, 2.718, salt, 0.283);
    block(u, 0.188, w, 3.934, 0.417, 2.783, shade, 0.164);
    block(u, 0.423, w, 3.953, 0.109, 2.798, enamel);
    block(u, 2.104, w, 3.941, 0.244, 2.81, shade, 0.102);
    block(u, 2.246, w, 4.07, 0.18, 2.888, pearl, 0.135);
    block(u, 2.376, w, 4.076, 0.157, 2.96, enamel, 0.121);
    block(u, 2.485, w, 3.893, 0.123, 2.84, salt);
    dome(x, 2.69, w, 1.257, 0.979, enamel, light);
    // Open roof terrace and a slim ventilation lantern beside the cupola.
    const dx = x + 1.817;
    turn(
      dx,
      2.5,
      w - 0.38,
      0.398,
      0.398,
      [
        [0, 1.14, ochre],
        [0.23, 1, salt],
        [0.29, 1.04, enamel],
        [0.34, 0.91, shade],
        [0.626, 0.9, shade],
        [0.73, 1, pearl],
      ],
      14,
    );
    for (let i = 0; i < 6; i++) {
      const t = (i * circle) / 6;
      column(dx + 0.32 * cos(t), w - 0.38 + 0.32 * sin(t), 2.782, 0.54, 0.062);
    }
    dome(dx, 3.323, w - 0.38, 0.463, 0.406, cobalt, azure);
    for (const d of [-1, 1]) {
      const a = u + d * 1.863;
      window(a - d * 0.091, 0.642, z + 0.045, 0.37, 1.193, pool);
      column(a, z + 0.179, 0.07, 1.97, 0.111);
      lamp(a, 1.411, z + 0.39);
      urn(a, 0.02, z + 0.348, 0.138, center ? rose : sun);
    }
    door(x, z + 0.157, shade, true);
    const shopfront = x + 1.504;
    for (const a of [x + 1.045, x + 1.722]) window(a, 0.574, z + 0.115, 0.53, 1.089, 0x75dce7);
    block(shopfront, 1.677, z + 0.227, 1.783, 0.487, 0.15, shade, 0.069);
    block(shopfront, 1.674, z + 0.298, 1.698, 0.42, 0.068, enamel);
    if (!center) letters("MART", shopfront, 1.691, z + 0.358, 0.294, salt);
    else
      for (const d of [-1, 1]) {
        const a = shopfront + d * 0.42;
        heart(a, 1.663, z + 0.331, 0.193, salt, gold);
      }
    for (let j = 0; j < 11; j++) {
      const a = shopfront + (j - 5) * 0.162;
      const c = j % 2 ? salt : enamel;
      const k = v(a - 0.081, 2.175, z + 0.159, c);
      v(a - 0.081, 1.951, z + 0.567, c);
      v(a + 0.081, 1.951, z + 0.567, c);
      v(a + 0.081, 2.175, z + 0.159, c);
      quad(k, k + 1, k + 2, k + 3);
      bud(a, 1.943, z + 0.568, 0.084, c, 0.088, 0.047, 6);
    }
    block(x, 2.122, z + 0.306, 1.437, 0.123, 0.518, enamel, 0.061);
    if (center) {
      coin(x, 2.566, z + 0.338, 0.477, ink, 32, 0.073);
      coin(x, 2.566, z + 0.411, 0.438, gold, 32, 0.045);
      coin(x, 2.566, z + 0.456, 0.385, salt, 32);
      heart(x, 2.566, z + 0.489, 0.323, 0xea392e, ruby);
    } else {
      coin(x, 2.562, z + 0.31, 0.45, shade, 28, 0.072);
      coin(x, 2.562, z + 0.386, 0.391, pearl, 28);
      block(x, 2.504, z + 0.44, 0.438, 0.325, 0.077, cobalt);
      block(x, 2.502, z + 0.481, 0.373, 0.275, 0.066, azure);
      for (const s of sides) block(x + s * 0.092, 2.702, z + 0.438, 0.041, 0.161, 0.04, bronze);
      block(x, 2.78, z + 0.442, 0.204, 0.044, 0.049, bronze);
      jewel(x, 2.5, z + 0.52, 0.081, 0.101, sun, true);
    }
    trailing(x - 1.04, 2.489, z + 0.082, 0.283, center ? rose : coral);
  }

  function gym(x, z) {
    at(x, z);
    const start = next();
    // The door is half a tile east of the main foundation's centre.
    // The two outside aisles end one row north of the portico.
    const u = x - 0.5,
      w = z - 1.957;
    block(u, 1.106, w, 5.81, 2.253, 2.84, pearl, 0.293);
    block(u, 0.206, w, 5.902, 0.457, 2.932, lapis, 0.261);
    block(u, 0.473, w, 5.896, 0.114, 2.942, gold);
    block(u, 2.239, w, 5.994, 0.283, 2.968, lapis, 0.128);
    block(u, 2.376, w, 6.045, 0.131, 3.018, salt, 0.094);
    block(u, 2.46, w, 5.986, 0.087, 2.963, gold);
    block(u, 2.501, w, 5.882, 0.047, 2.826, salt);
    for (const s of sides) {
      // Water-facing guard stones and a blue-and-gold mosaic at each corner.
      block(u + s * 2.82, 2.55, w, 0.125, 0.139, 2.614, cobalt);
      block(u + s * 2.82, 2.638, w, 0.161, 0.062, 2.65, pearl);
      for (const dir of sides) {
        const a = u + s * 2.226,
          b = w + dir * 1.018;
        ring(a, 2.532, b, 0.293, 0.042, cobalt, 18);
        jewel(a, 2.538, b, 0.144, 0.216, pool);
        jewel(a, 2.541, b, 0.193, 0.085, gold);
      }
    }
    block(u, 2.539, w - 1.304, 5.612, 0.078, 0.13, lapis);
    for (const s of sides) {
      const a = u + s * 2.238;
      window(a, 0.605, z - 0.511, 0.826, 1.454, 0x4dd7d3);
      for (const j of sides) column(a + j * 0.535, z - 0.502, 0.042, 2.161, 0.14);
      turn(
        a,
        2.49,
        w,
        0.628,
        0.662,
        [
          [0, 1.08, wheat],
          [0.16, 1.022, salt],
          [0.46, 1, pearl],
          [0.53, 1, lapis],
        ],
        16,
      );
      for (let i = 0; i < 10; i++) {
        const t = (i * circle) / 10;
        stem(
          [a + 0.59 * cos(t), 2.599, w + 0.63 * sin(t)],
          [a + 0.59 * cos(t), 2.93, w + 0.63 * sin(t)],
          0.047,
          cobalt,
        );
      }
      dome(a, 3.14, w, 0.726, 0.632, reef, pool);
      for (let j = 0; j < 3; j++) window(u + s * 1.04 + j * 0.25, 0.795, z - 0.54, 0.219, 0.969, azure);
      trailing(a + 0.34 * s, 2.481, z - 0.789, 0.261, rose);
    }
    turn(
      u,
      2.48,
      w,
      1.538,
      1.467,
      [
        [0, 1.06, lapis],
        [0.125, 1.06, pool],
        [0.19, 1.025, gold],
        [0.27, 1, pearl],
        [0.736, 0.984, salt],
        [0.83, 1, gold],
      ],
      36,
    );
    for (let i = 0; i < 24; i++) {
      const t = (circle * i) / 24;
      stem(
        [u + 1.529 * cos(t), 2.74, w + 1.45 * sin(t)],
        [u + 1.508 * cos(t), 3.214, w + 1.437 * sin(t)],
        0.086,
        i % 2 ? cobalt : reef,
        0.083,
        8,
      );
    }
    dome(u, 3.478, w, 1.587, 1.416, cobalt, azure, true);
    // Twin gold pilasters, scalloped fanlight and a water drop.
    block(x, 1.196, z - 0.353, 2.719, 2.429, 1.06, salt, 0.162);
    block(x, 0.129, z - 0.231, 2.843, 0.283, 0.938, wheat, 0.092);
    for (const s of sides) {
      column(x + s * 1.073, z + 0.192, 0.085, 2.371, 0.229);
      lamp(x + s * 0.823, 1.47, z + 0.357);
      urn(x + s * 1.31, 0, z + 0.2, 0.144, coral);
    }
    door(x, z + 0.187, cobalt, true);
    frame(x, 1.319, z + 0.265, 0.178, 0.75, 0.108, gold);
    block(x, 2.381, z - 0.159, 2.936, 0.173, 1.181, lapis, 0.084);
    block(x, 2.487, z - 0.164, 3.031, 0.12, 1.223, gold);
    block(x, 2.583, z - 0.159, 2.967, 0.097, 1.194, pearl);
    for (const s of sides)
      for (let j = 0; j < 3; j++)
        jewel(x + s * (0.83 + j * 0.211), 2.378, z + 0.447, 0.069, 0.071, sun, true);
    arch(x, 2.543, z + 0.013, 2.49, 0.684, [[0, 0.114, lapis]]);
    frame(x, 2.543, z + 0.129, 2.475, 0.604, 0.128, pearl);
    coin(x, 2.898, z + 0.261, 0.489, gold, 32, 0.073);
    coin(x, 2.898, z + 0.337, 0.421, lapis, 32, 0.066);
    drop(x, 2.865, z + 0.41, 0.315);
    block(x, 2.301, z + 0.476, 1.429, 0.462, 0.131, lapis, 0.065);
    letters("GYM", x, 2.299, z + 0.567, 0.327, sun);
    // Step the upper storey towards the portico. The channel just behind
    // the sanctuary is fully navigable, including row 28 under the dome.
    for (let i = start * 3; i < batch.p.length; i += 3) {
      const h = batch.p[i + 1],
        back = z - batch.p[i + 2];
      if (back < 0.46) continue;
      const cut = 0.74 * smooth(h, 0.1, 2.12) + 0.91 * smooth(h, 2.49, 3.46);
      batch.p[i + 2] += cut * min(1, (back - 0.46) / 2.86);
    }
  }

  function notice(x, z, gymSign) {
    at(x, z);
    block(x, 0.411, z, 0.179, 0.86, 0.19, bronze);
    block(x, 0.123, z, 0.469, 0.264, 0.358, wheat);
    block(x, 0.768, z, 0.961, 0.586, 0.179, lapis);
    block(x, 0.773, z + 0.09, 0.867, 0.491, 0.071, pearl);
    block(x, 0.719, z + 0.13, 0.604, 0.047, 0.035, reef);
    block(x, 0.629, z + 0.13, 0.432, 0.037, 0.033, ochre);
    block(x, 1.069, z, 1.026, 0.114, 0.299, cobalt);
    coin(x, 1.014, z + 0.153, 0.183, gold, 16);
    coin(x, 1.014, z + 0.19, 0.156, lapis, 16);
    if (gymSign) drop(x, 1.006, z + 0.231, 0.117);
    else jewel(x, 1.009, z + 0.235, 0.085, 0.124, foam, true);
    rosette(x - 0.256, 0, z + 0.109, 0.181);
  }

  function origin(x, z) {
    at(x, z);
    // Two fractured shelves on the south face between the stair cuts.
    // Sink both returns into the existing ridge, stopping short of the
    // flower pockets at its toe and the landing on the terrace above.
    for (const [left, right, reach] of [
      [-5.44, -2.74, 0.42],
      [-1.63, 1.94, 0.33],
    ]) {
      for (let j = 0; j <= 20; j++) {
        const t = j / 20,
          u = x + lerp(left, right, t),
          w = z - 4.41 + 0.086 * sin(4 * u);
        const h = relief(u, w),
          f = 0.17 + 0.83 * sin(PI * t) ** 0.67;
        const lip = reach * f * (1 + 0.13 * cos(7 * u)),
          b = next();
        for (const [dz, dy, c] of [
          [-0.32, 0.11, slate],
          [0.35, 0.31, wheat],
          [0.88, 0.21, salt],
          [1, 0.12, pearl],
          [0.74, -0.06, ochre],
          [0.84, -0.17, wheat],
          [0.63, -0.32, 0xaf9088],
          [-0.18, -0.45, slate],
        ]) {
          const k = v(u, h + dy * f - 0.14 * (1 - f), w + dz * lip, c, 0.94 + 0.075 * sin(u * 5.4));
          if (j && k > b) quad(k - 9, k - 8, k, k - 1);
        }
      }
    }
    // The cave warp itself is a walkable tile. Recess the dark throat
    // beyond its north edge. The expert and Wallace share (31,18).
    rock(x, -0.02, z - 1.04, 0.916, 1.31, 0.336);
    arch(x, 0.89, z - 0.579, -0.035, 0.896, [[0, 0, 0x10192f]]);
    frame(x, 0.91, z - 0.54, 0, 0.823, 0.235, 0x526080);
    frame(x, 0.96, z - 0.438, 0, 1.086, 0.182, 0xb69079);
    for (const s of sides) {
      for (let j = 0; j < 4; j++) {
        const a = x + s * (1.016 + 0.304 * j);
        rock(a, -0.072, z - 0.077 - 0.146 * j, 0.431, 0.83 + 1.07 * sin(1 + j * 0.67), 0.51);
      }
      for (let j = 0; j < 3; j++) {
        rock(x + s * 1.986, 0, z + j, 0.461, 1.65 - 0.45 * j, 0.58);
        rosette(x + s * 2.15, 0.01, z + 0.48 + j, 0.319);
      }
      trailing(x + s * 1.534, 1.816, z + 0.092, 0.324, coral);
      for (let i = 0; i < 4; i++) {
        const a = x + s * (0.61 + 0.059 * i);
        turn(
          a,
          0,
          z - 0.329,
          0.082,
          0.107,
          [
            [0, 1, reef],
            [0.378 + 0.119 * i, 0.7, pool],
            [0.56 + 0.129 * i, 0.091, foam],
          ],
          5,
          0.08,
        );
      }
      // The four blocked tiles on the processional approach.
      for (let i = 0; i < 2; i++) {
        const a = x + s,
          w = z + 3 + i,
          h = i ? 0.697 : 0.94;
        block(a, 0.099, w, 0.669, 0.215, 0.66, 0x747486);
        block(a, 0.268, w, 0.54, 0.18, 0.52, wheat);
        turn(
          a,
          0.321,
          w,
          0.224,
          0.224,
          [
            [0, 1.19, slate],
            [0.087, 1.18, gold],
            [0.167, 1, 0x495371],
            [h - 0.116, 0.899, reef],
            [h - 0.062, 1.152, gold],
            [h, 1.247, slate],
          ],
          8,
        );
        turn(
          a,
          0.321 + h,
          w,
          0.153,
          0.153,
          [
            [0, 1, reef],
            [0.146, 1.12, pool],
            [0.349, 0.19, foam],
          ],
          6,
        );
        jewel(a, 0.348 + h * 0.5, w + 0.221, 0.086, 0.159, sun, true);
        rosette(a + s * 0.25, 0, w + 0.086, 0.192);
      }
    }
    // A sea-glass reveal inside the rough outer arch. Return the glaze
    // into the opening so the rim reads edge-on from the upper terraces.
    arch(
      x,
      0.91,
      z - 0.51,
      0,
      0.803,
      [
        [0.197, 0, slate],
        [0.192, 0.236, reef],
        [0.161, 0.29, gold],
        [0.125, 0.306, sun],
        [0.101, 0.301, reef],
        [0.043, 0.289, pool],
        [0.014, 0.251, foam],
        [0, 0.213, reef],
        [0, 0, ink],
      ],
      22,
    );
    // Individual wedge stones around the irregular volcanic opening.
    for (let i = 0; i < 11; i++) {
      const a = (PI * (i + 0.5)) / 11;
      const u = x + 1.128 * cos(a),
        y = 0.913 + 1.128 * sin(a);
      // Taper the blocks toward the spring and cant their crowns outward.
      const key = i === 5,
        start = next();
      for (const [d, inset, c] of [
        [-0.72, 0, slate],
        [-0.035, 0, ochre],
        [0.039, 0.035, key ? sun : pearl],
      ]) {
        const b = next();
        for (const side of sides)
          for (const outer of [false, true]) {
            const t = a + side * (PI / 22 - 0.005 - inset * 0.48);
            const r = outer ? (key ? 1.59 : 1.41 + 0.066 * cos(i * 3)) - inset : 0.963 + inset;
            v(x + r * cos(t), 0.913 + r * sin(t), z + d, c, outer ? 1.08 : 0.76);
          }
        if (b !== start)
          for (const [j, k] of [
            [0, 1],
            [1, 3],
            [3, 2],
            [2, 0],
          ])
            quad(b - 4 + j, b - 4 + k, b + k, b + j);
      }
      quad(start, start + 2, start + 3, start + 1);
      quad(start + 8, start + 9, start + 11, start + 10);
      if (i > 1 && i < 9 && !key) {
        const tip = v(u, y, z + 0.079, i % 2 ? pool : sun);
        for (const [dx, dy] of [
          [0.079, 0],
          [0, 0.131],
          [-0.079, 0],
          [0, -0.131],
        ])
          v(u + dx, y + dy, z + 0.031, i % 2 ? lapis : bronze);
        for (let j = 0; j < 4; j++) tri(tip, tip + 1 + j, tip + 1 + ((j + 1) % 4));
      }
    }
    coin(x, 2.207, z + 0.016, 0.287, bronze);
    coin(x, 2.207, z + 0.047, 0.248, reef);
    jewel(x, 2.207, z + 0.085, 0.119, 0.195, foam, true);
    at(x, z + 2, 1);
    for (let i = 0; i < 5; i++)
      block(x, 0.022, z + i * 0.257, 1.165, 0.052, 0.239, mix(0x2b425f, 0x9dbbb6, i / 4));
    for (const s of sides) {
      block(x + s * 0.403, 0.013, z + 3.576, 0.051, 0.019, 4.546, reef);
      for (let i = 0; i < 14; i++)
        jewel(x + s * 0.403, 0.028, z + 1.443 + i * 0.324, 0.054, 0.09, i % 2 ? sun : azure);
    }
    medallion(x, z + 5.68, 0.718);
  }

  // An eight-pointed compass in hand-set glass tesserae. Separate the
  // coloured strokes slightly so they survive quantisation in the pack.
  function medallion(x, z, r) {
    ring(x, 0.009, z, r, 0.028, reef, 64);
    ring(x, 0.01, z, r * 0.81, 0.025, gold, 64);
    ring(x, 0.012, z, r * 0.39, 0.031, cobalt);
    for (let i = 0; i < 40; i++) {
      const a = (i * circle) / 40;
      jewel(
        x + r * 0.901 * cos(a),
        0.014,
        z + r * 0.901 * sin(a),
        r * 0.056,
        r * 0.063,
        i % 5 ? (i % 2 ? azure : pool) : gold,
      );
    }
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 4,
        u = r * cos(a),
        w = r * sin(a),
        l = i % 2 ? 0.579 : 0.762;
      const b = v(x + u * 0.143, 0.016, z + w * 0.143, reef);
      v(x + u * 0.34 - w * 0.113, 0.016, z + w * 0.34 + u * 0.113, pool);
      v(x + u * l, 0.016, z + w * l, cobalt);
      v(x + u * 0.34 + w * 0.113, 0.016, z + w * 0.34 - u * 0.113, i % 2 ? pool : azure);
      quad(b, b + 1, b + 2, b + 3);
    }
    ring(x, 0.024, z, r * 0.193, r * 0.084, lapis, 24);
    jewel(x, 0.027, z, r * 0.117, r * 0.117, gold);
  }
  function quay() {
    at(31, 34, 1);
    medallion(30.81, 34.57, 1.433);
    for (const s of sides) {
      for (let j = 0; j < 7; j++) {
        const x = 30.5 + s * (1.978 + j * 0.184);
        stroke(
          x,
          0.014,
          34.612,
          0.432,
          0.054,
          PI / 2,
          s * 0.149,
          [cobalt, azure, pool, gold, pool, azure, cobalt][j],
        );
      }
    }
  }
  function gardens() {
    // Ornamental cypress and natural canopies rooted in the blocked
    // double-width copses. Keep the front of the Kiri and Steven paths low.
    for (const [x, z, size] of [
      [8.55, 40.46, 0.421],
      [10.41, 40.6, 0.493],
      [14.51, 45.97, 0.441],
      [51.51, 42.99, 0.459],
      [50.04, 45.38, 0.527],
    ])
      citrus(x, z, size);
    for (const [x, z, h] of [
      [17.32, 35.99, 1.91],
      [18.02, 36.36, 1.56],
      [10.83, 42.58, 1.49],
      [14.11, 47.27, 1.72],
      [15.03, 47.49, 1.36],
      [51.78, 46.15, 1.84],
      [49.34, 46.59, 1.43],
    ]) {
      at(x, z);
      cypress(x, 0, z, h);
    }
    for (let z = 0; z < height; z++)
      for (let x = 0; x < width; x++) {
        const t = tile(x, z);
        at(x, z);
        if (solid(x, z) && grove(t)) {
          for (const s of sides) {
            const u = x + s * 0.203,
              w = z + jitter(0.21);
            cluster(u, 0.28, w, 0.379, pick([rose, coral, pearl, null]));
            rosette(u, 0.008, w + 0.15, 0.306);
          }
        } else if (t === 0x262 || t === 0x263) {
          block(x, 0.238, z, 0.81, 0.498, 0.922, pearl, 0.132);
          block(x, 0.491, z, 0.852, 0.121, 0.954, cobalt);
          block(x, 0.573, z, 0.872, 0.092, 0.963, salt);
          urn(x, 0.628, z, 0.195, rose);
        } else if (railing(t)) rail(x, z, t);
        else if (t === 0x244) flight(x, z);
        else verge(x, z);
      }
    for (const [x, z] of [
      [12, 7],
      [6, 18],
      [14, 24],
      [36, 8],
      [38, 22],
      [41, 24],
      [46, 17],
      [55, 23],
      [5, 34],
      [40, 15],
      [1, 28],
      [56, 34],
      [22, 15],
    ]) {
      if (!cliff(x, z)) continue;
      at(x, z);
      cypress(x, relief(x, z) - 0.11, z, range(1.24, 2.01));
    }
    for (let z = 1; z < height - 1; z++)
      for (let x = 1; x < width - 1; x++) {
        if (!cliff(x, z) || lake(x, z)) continue;
        at(x, z);
        for (const [dx, dz] of [
          [0, 1],
          [1, 0],
          [-1, 0],
        ]) {
          if (!solid(x + dx, z + dz)) pocket(x, z, dx, dz);
        }
      }
  }

  // This outdoor map supplies the entire surface, including its own turf.
  // The compiler also calls terrain() after the artist callback.
  let built = false;
  function terrain() {
    if (built) return;
    built = true;
    ground();
    gardens();
    quay();
    for (const { x, z, to } of map.warps) {
      buildings.push([x, z]);
      if (to === "15.0") gym(x, z);
      else if (to === "15.2" || to === "15.4") shop(x, z, to === "15.2");
      else if (to === "24.37") origin(x, z);
      else villa(x, z, true, tile(x, z) === 0x21e, Number(to.split(".")[1]) - 4);
    }
    for (let z = 2; z < height - 2; z++)
      for (let x = 1; x < width - 1; x++) {
        const t = tile(x, z);
        if ((t !== 0x20a && t !== 0x20e) || map.warps.some((w) => w.x === x && w.z === z + 2)) continue;
        buildings.push([x, z + 2]);
        villa(x, z + 2, false, t === 0x20e, x + z);
      }
    for (const { x, z } of map.signs) {
      const t = tile(x, z);
      if (t === 3 || t === 0x131) notice(x, z, t === 0x131);
    }
    finish();
  }
  if (brush.terrain) brush.terrain = terrain;
  terrain();
}
