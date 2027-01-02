// Verdanturf Town • the rose gardens under the Rusturf escarpment.
export const name = "Verdanturf Town";
// Man, twin at the tunnel, boy at the fence, camper by the tent.
export const actors = { 1: 2, 2: 1, 3: 3, 4: 3 };

export default function verdanturf({ T, root, map, random, tree, path, flower, buildings = [] }) {
  const { sin, cos, PI, abs, max, min, floor, round, hypot, sqrt } = Math;
  const tau = 2 * PI,
    both = [-1, 1];
  const range = (a, b) => a + (b - a) * random();
  const pick = (a) => a[floor(random() * a.length)];
  const jitter = (s) => range(-s, s);
  const points = (n, f) => Array.from({ length: n + 1 }, (_, j) => f(j / n, j));
  const umber = 0x553238,
    walnut = 0x854333,
    oak = 0xb75a32,
    honey = 0xe9984f;
  const brass = 0xffb836,
    pale = 0xffdd84,
    linen = 0xffefc6,
    chalk = 0xfff9e4;
  const ink = 0x263849,
    pine = 0x174c49,
    lagoon = 0x287575,
    mint = 0x80d2ac;
  const wine = 0x882942,
    ruby = 0xd92f50,
    silk = 0xff6271,
    apricot = 0xffa370;
  const pinks = [0xfb4760, 0xff7b86, 0xffb0a3, 0xe32f60];
  const greens = [0x30734c, 0x438544, 0x619b39, 0x85b63e];

  // Keep indices local to the field compiler's five-tile culling cells.
  const colors = new Map(),
    cells = new Map();
  function color(c) {
    if (c.isColor) return c;
    if (!colors.has(c)) colors.set(c, new T.Color(c));
    return colors.get(c);
  }
  const mix = (a, b, t) => color(a).clone().lerp(color(b), t);
  const tint = (c, k) => color(c).clone().multiplyScalar(k);
  let cell;
  function at(x, z, ground = false) {
    const key = [floor((x + 0.5) / 5), floor((z + 0.5) / 5), +ground].join();
    if (!cells.has(key)) cells.set(key, { p: [], c: [], i: [], ground });
    cell = cells.get(key);
  }
  function vertex(x, y, z, c, k = 1) {
    const v = color(c);
    cell.c.push(v.r * k, v.g * k, v.b * k);
    return cell.p.push(x, y, z) / 3 - 1;
  }
  const tri = (a, b, c) => cell.i.push(a, b, c);
  const quad = (a, b, c, d) => cell.i.push(a, b, c, a, c, d);
  function stitch(a, b, n) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      quad(a + i, b + i, b + j, a + j);
    }
  }
  function cap(start, n, top = true) {
    for (let j = 2; j < n; j++)
      top ? tri(start, start + j, start + j - 1) : tri(start, start + j - 1, start + j);
  }
  function finish() {
    const mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
    for (const [key, { p, c, i, ground }] of cells) {
      if (!i.length) continue;
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
      g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
      g.setIndex(i);
      g.computeVertexNormals();
      const m = new T.Mesh(g, mat);
      m.name = "Verdanturf " + (ground ? "paths " : "garden ") + key;
      if (ground) m.userData.fieldMaterial = 1;
      root.add(m);
    }
  }

  // Horizontal sections, with a painted underside and a lip catching the sun.
  function shape(x, y, z, outline, rows) {
    const n = outline.length;
    let last;
    for (const [dy, scale, c, k = 1, dx = 0, dz = 0] of rows) {
      const first = cell.p.length / 3;
      for (const [a, b] of outline) vertex(x + a * scale + dx, y + dy, z + b * scale + dz, c, k);
      if (last === undefined) cap(first, n, false);
      else stitch(last, first, n);
      last = first;
    }
    cap(last, n);
  }
  const oval = (w, d, n, phase = 0) =>
    Array.from({ length: n }, (_, j) => [w * cos(phase + (j * tau) / n), d * sin(phase + (j * tau) / n)]);
  function roundel(x, y, z, w, h, d, c, n = 8) {
    shape(x, y, z, oval(w, d, n), [
      [-h * 0.96, 0.39, c, 0.48],
      [-h * 0.23, 1, c, 0.82],
      [h * 0.59, 0.84, c],
      [h, 0.35, c, 1.11],
    ]);
  }
  function corners(w, d, r) {
    const u = w / 2,
      v = d / 2,
      a = u - r,
      b = v - r;
    return [
      [-a, -v],
      [a, -v],
      [u, -b],
      [u, b],
      [a, v],
      [-a, v],
      [-u, b],
      [-u, -b],
    ];
  }
  function board(x, y, z, w, h, d, c, r = 0.026) {
    const a = w / 2,
      b = d / 2,
      l = min(a * 0.52, b * 0.52, r),
      t = min(h * 0.36, r);
    const ring = (dy, inset, k) => {
      const u = a - inset,
        v = b - inset;
      const i = vertex(x - u, y + dy, z - v, c, k);
      vertex(x + u, y + dy, z - v, c, k);
      vertex(x + u, y + dy, z + v, c, k);
      vertex(x - u, y + dy, z + v, c, k);
      return i;
    };
    const i = ring(-h / 2, l, 0.51);
    ring(-h / 2 + t, 0, 0.79);
    ring(h / 2 - t, 0, 0.97);
    ring(h / 2, l, 1.12);
    cap(i, 4, false);
    stitch(i, i + 4, 4);
    stitch(i + 8, i + 12, 4);
    cap(i + 12, 4);
    // Keep the front and rear faces planar under the steep field key.
    for (const side of both) {
      const v = z + side * b;
      const j = vertex(x - side * a, y - h / 2 + t, v, c, 0.79);
      vertex(x + side * a, y - h / 2 + t, v, c, 0.79);
      vertex(x + side * a, y + h / 2 - t, v, c, 0.97);
      vertex(x - side * a, y + h / 2 - t, v, c, 0.97);
      quad(j, j + 1, j + 2, j + 3);
    }
    quad(i + 5, i + 9, i + 10, i + 6);
    quad(i + 7, i + 11, i + 8, i + 4);
  }
  // A continuous section along an arch, binding or timber. Transport the
  // first radial axis through bends so narrow trim never kinks at vertical.
  function sweep(nodes, radius, c, n = 6) {
    const p = nodes.map((q) => new T.Vector3(...q)),
      last = p.length - 1;
    const u = new T.Vector3(0, 0, 1);
    for (let j = 0; j <= last; j++) {
      const t = p[min(last, j + 1)]
        .clone()
        .sub(p[max(j - 1, 0)])
        .normalize();
      if (abs(u.dot(t)) > 0.97) u.set(1, 0, 0);
      u.addScaledVector(t, -u.dot(t)).normalize();
      const v = u.clone().cross(t),
        r = Array.isArray(radius) ? radius[j] : radius;
      const base = cell.p.length / 3;
      for (let i = 0; i < n; i++) {
        const a = (tau * (i + 0.5)) / n;
        const q = p[j]
          .clone()
          .addScaledVector(u, r * cos(a))
          .addScaledVector(v, r * sin(a));
        vertex(q.x, q.y, q.z, c, 0.91 + (0.11 * (q.y - p[j].y)) / r);
      }
      if (j) stitch(base - n, base, n);
      else cap(base, n, false);
      if (j === last) cap(base, n);
    }
  }
  const rod = (a, b, r, c, n = 6) => sweep([a, b], r, c, n);
  function disc(x, y, z, r, c, d = 0.056, n = 24) {
    const base = cell.p.length / 3;
    for (const side of both)
      for (const [u, v] of oval(r, r, n)) vertex(x + u, y + v, z - (side * d) / 2, c, side === 1 ? 0.67 : 1);
    stitch(base, base + n, n);
    cap(base, n, false);
    cap(base + n, n);
  }
  function panel(outline, z, c, k = 1) {
    const i = cell.p.length / 3;
    for (const [x, y] of outline) vertex(x, y, z, c, k);
    cap(i, outline.length, false);
  }
  // Coloured glass lantern with stepped brass caps and a crimped crown.
  function lamp(x, y, z, s) {
    const r = 0.108 * s;
    shape(x, y, z, oval(r, r, 6), [
      [-0.234 * s, 0.24, brass],
      [-0.175 * s, 1, umber],
      [-0.136 * s, 0.85, honey],
      [0.006 * s, 1.03, 0xffef92, 1.62],
      [0.13 * s, 1.18, pale, 1.5],
      [0.142 * s, 1.4, walnut],
      [0.164 * s, 1.44, pine],
      [0.25 * s, 0.47, lagoon],
      [0.28 * s, 0.22, brass],
    ]);
    for (const side of both)
      rod(
        [x + side * r * 0.72, y - 0.16 * s, z + r * 0.47],
        [x + side * r, y + 0.15 * s, z + r * 0.47],
        0.012 * s,
        umber,
        4,
      );
  }
  // Folded leaves with a warm midrib. The base stays dark even on a sunny slope.
  function leaf(x, y, z, a, len, rise, w, c) {
    const u = len * cos(a),
      v = len * sin(a),
      dx = -w * sin(a),
      dz = w * cos(a);
    const i = vertex(x, y, z, c, 0.42);
    vertex(x + 0.47 * u + dx, y + 0.62 * rise + 0.32 * w, z + 0.47 * v + dz, c, 0.92);
    vertex(x + 0.54 * u, y + 0.69 * rise + 0.85 * w, z + 0.54 * v, mix(c, 0xc2dd5c, 0.27));
    vertex(x + 0.47 * u - dx, y + 0.62 * rise + 0.36 * w, z + 0.47 * v - dz, c, 0.78);
    vertex(x + u, y + rise, z + v, c, 1.14);
    tri(i, i + 1, i + 2);
    tri(i, i + 2, i + 3);
    tri(i + 2, i + 1, i + 4);
    tri(i + 2, i + 4, i + 3);
  }
  function spray(x, y, z, s, count = 9) {
    const a = range(0, tau);
    for (let j = 0; j < count; j++) {
      const k = j / count;
      leaf(
        x,
        y,
        z,
        a + 2.4 * j,
        s * (0.93 - 0.58 * k),
        s * (range(0.05, 0.5) + 0.65 * k),
        s * range(0.14, 0.24),
        pick(greens),
      );
    }
  }
  // The garden roses face partly skywards. Unfurl two overlapping whorls
  // around a furled bud, curling the outermost tips back down.
  function rose(x, y, z, r, c, tilt = 0.83) {
    const start = random() * tau,
      a = cos(tilt),
      b = sin(tilt);
    const edge = mix(c, 0xffedd6, 0.34),
      heart = mix(c, wine, 0.49);
    function pt(t, rad, lift, col, k = 1) {
      const u = r * rad * cos(t),
        v = r * rad * sin(t);
      return vertex(x + u, y + a * v + b * r * lift, z - b * v + a * r * lift, col, k);
    }
    for (let j = 0; j < 9; j++) {
      const inner = j >= 5;
      const t = start + (inner ? (j * PI) / 2 + 0.55 : (j * tau) / 5);
      const w = inner ? 0.56 : 1,
        h = inner ? 0.5 : 0.15;
      const i = pt(t - 0.26, 0.07, -0.29, heart, 0.62);
      pt(t - 0.87, 0.71 * w, h + 0.02, c, 0.84);
      pt(t - 0.4, w, h + 0.12, c);
      pt(t + 0.18, w, h + 0.19, edge);
      pt(t + 0.89, 0.72 * w, h + 0.12, c);
      pt(t, 0.54 * w, h - 0.19, inner ? heart : c, 0.77);
      for (let k = 0; k < 5; k++) tri(i + 5, i + k, i + ((k + 1) % 5));
    }
    roundel(x, y + 0.4 * b * r, z + 0.4 * a * r, r * 0.29, r * 0.27, r * 0.28, mix(c, honey, 0.28), 5);
  }
  function garland(nodes, size, palette = pinks) {
    sweep(nodes, 0.023 * size, 0x365735, 5);
    for (const [j, [x, y, z]] of nodes.entries()) {
      for (let k = 0; k < 4; k++)
        leaf(
          x,
          y,
          z,
          range(-0.2, PI + 0.2),
          size * range(0.095, 0.22),
          size * jitter(0.17),
          0.064 * size,
          pick(greens),
        );
      if (j % 2 === 0)
        rose(x, y + 0.033 * size, z + 0.091 * size, range(0.085, 0.147) * size, pick(palette), 0.55);
    }
  }
  // Loops double back through the knot. The two fishtails twist out of
  // phase, with the binding and the lit edge in the same strip as the satin.
  function bow(x, y, z, s, c = ruby) {
    for (const side of both) {
      for (let part = 0; part < 2; part++) {
        for (let j = 0; j <= 12; j++) {
          const t = j / 12,
            wave = sin(t * PI),
            a = t * tau;
          const u = part ? 0.04 + 0.27 * t + 0.054 * sin(a) : 0.045 + 0.376 * wave;
          const v = part ? -0.03 - 0.59 * t : 0.12 * wave + 0.041 * sin(a);
          const depth = part ? 0.061 * sin(a + 0.7 * side) + 0.099 * t : 0.127 * sin(a);
          const width = part ? 0.075 + 0.042 * t : 0.046 + 0.097 * wave;
          const i = cell.p.length / 3;
          for (const k of [-1, 0, 1]) {
            const end = part && j === 12 && k === 0 ? 0.095 : 0;
            const h = k * width;
            vertex(
              x + s * side * (u + (part ? h : 0)),
              y + s * (v + (part ? h * 0.33 + end : h) + side * 0.054 * t * part),
              z + s * (depth + (k === 0 ? 0.034 : 0.003) + h * 0.41 * cos(a)),
              k === 1 ? mix(c, pale, 0.31) : c,
              0.84 + 0.21 * cos(a),
            );
          }
          if (j)
            for (let k = 0; k < 2; k++) {
              const p = i + k;
              if (side === 1) quad(p - 3, p, p + 1, p - 2);
              else quad(p - 2, p + 1, p, p - 3);
            }
        }
      }
    }
    roundel(x, y, z + 0.07 * s, 0.137 * s, 0.123 * s, 0.123 * s, c);
    disc(x, y, z + 0.185 * s, 0.059 * s, brass, 0.025 * s, 10);
  }

  function arch(x, y, z, w, h, n = 14) {
    return points(n, (t) => [x + w * cos(t * PI), y + h * sin(t * PI), z]);
  }
  function fanlight(x, base, z, width, spring, rise, frame, lower, upper) {
    const arc = arch(x, spring, z, width, rise);
    const start = vertex(x - width, base, z, lower, 0.77);
    vertex(x + width, base, z, lower, 0.77);
    for (const [u, y] of arc) vertex(u, y, z, upper, 1 - (0.38 * (y - spring)) / rise);
    cap(start, arc.length + 2, false);
    sweep([[x + width, base, z], ...arc, [x - width, base, z]], 0.052, frame, 7);
  }

  // A flared roof with alternating barrel and pan widths, slipped courses
  // and a hand-painted gradient from the tile underneath to its rolled edge.
  // A quarter turn gives the projecting gables their own smaller tiles.
  function tiles(x, y, z, span, run, rise, c, cross = false) {
    const cols = round(span / (cross ? 0.205 : 0.245)),
      rows = cross ? 4 : 6;
    function pos(side, u, v, dy = 0, offset = 0) {
      const a = u * span * 0.5;
      const depth = side < 0 && !cross ? run - 0.246 : run;
      const b = side * (v * depth + offset);
      const h = y + rise * (1 - v) ** 1.23 + 0.096 * v * u ** 6 + dy;
      return cross ? [x + b, h, z - a] : [x + a, h, z + b];
    }
    const rim = mix(c, pine, 0.4),
      dark = mix(c, ink, 0.68);
    for (const side of both) {
      // Continuous shade and a turned-up edge below the fired tiles.
      for (let j = 0; j <= rows; j++) {
        const i = cell.p.length / 3;
        for (const u of [-1, 1]) vertex(...pos(side, u, j / rows, -0.079), walnut, 0.68);
        if (j) side === 1 ? quad(i - 2, i, i + 1, i - 1) : quad(i - 1, i + 1, i, i - 2);
      }
      for (let row = 0; row < rows; row++) {
        const count = cols * 4,
          stride = count + 1;
        const k = range(0.93, 1.08);
        const pigments = Array.from({ length: cols + 1 }, () => tint(c, range(0.81, 1.15) * k));
        for (const [t, lip, lum] of [
          [0, 0.004, 0.55],
          [0.8, 0.022, 0.96],
          [1, 0.026, 1.09],
          [1, -0.033, 0.51],
        ]) {
          for (let j = 0; j <= count; j++) {
            const u = (j / count) * 2 - 1,
              v = (row + t) / rows,
              wave = 0.5 - 0.5 * cos(j * PI * 0.5);
            const i = vertex(
              ...pos(side, u, v, lip + 0.052 * wave, 0.018 * wave),
              pigments[floor(j / 4)],
              lum * (0.84 + wave * 0.23),
            );
            if (j && t) {
              if (side > 0) quad(i - stride - 1, i - 1, i, i - stride);
              else quad(i - stride, i, i - 1, i - stride - 1);
            }
          }
        }
      }
      const edge = (h, d) => points(12, (t) => pos(side, 2 * t - 1, 1, h, d));
      sweep(edge(-0.088, -0.032), 0.104, umber, 8);
      sweep(edge(-0.048, 0.035), 0.049, rim);
      sweep(edge(-0.131, 0.038), 0.029, honey);
      for (const u of [-1, 1]) {
        const outline = (dy) => points(7, (t) => pos(side, u, t, dy));
        sweep(outline(-0.065), 0.11, walnut, 8);
        sweep(outline(0.01), 0.061, honey, 7);
        sweep(outline(0.049), 0.038, mix(c, mint, 0.27));
      }
    }
    const ridge = (u, dy) => pos(1, u, 0, dy);
    rod(ridge(-1, 0.032), ridge(1, 0.032), 0.113, dark, 10);
    const barrels = round(span / 0.325);
    for (let j = 0; j < barrels; j++) {
      const u = (2 * j) / barrels - 1;
      rod(ridge(u, 0.053), ridge(u + 1.93 / barrels, 0.053), 0.121, mix(c, mint, range(0.04, 0.24)), 10);
    }
    for (const u of [-1, 1]) {
      roundel(...ridge(u, 0.059), 0.131, 0.138, 0.132, rim);
      roundel(...ridge(u, 0.197), 0.062, 0.082, 0.062, brass);
    }
  }
  function windowBox(x, y, z, w, palette) {
    shape(x, y, z, corners(w, 0.31, 0.054), [
      [-0.125, 0.84, walnut],
      [-0.08, 0.89, oak],
      [0.06, 0.96, 0xdc7942],
      [0.072, 1, walnut],
      [0.13, 1, honey],
      [0.136, 0.88, umber],
    ]);
    const count = round(7 * w);
    for (let j = 0; j < count; j++) {
      const u = x + ((j + 0.5) / count - 0.5) * w * 0.92;
      spray(u, y + 0.112, z, 0.23, 7);
      leaf(u, y + 0.15, z + 0.082, PI * 0.5 + jitter(0.45), 0.149, -range(0.06, 0.29), 0.055, pick(greens));
      rose(u, y + range(0.181, 0.272), z + jitter(0.06) + 0.037, range(0.08, 0.132), pick(palette), 0.74);
    }
  }
  function cottageWindow(x, z, c, palette) {
    board(x, 1.135, z, 0.98, 1.32, 0.096, walnut, 0.04);
    board(x, 1.13, z + 0.034, 0.885, 1.22, 0.113, linen, 0.04);
    board(x, 1.13, z + 0.1, 0.786, 1.12, 0.052, pine);
    for (const side of both) {
      const u = x + side * 0.182;
      board(u, 0.956, z + 0.135, 0.324, 0.656, 0.023, 0x76bdc7);
      board(u, 1.489, z + 0.135, 0.324, 0.323, 0.023, 0x41819a);
      panel(
        [
          [u - 0.144, 0.64],
          [u - 0.018, 0.64],
          [u + 0.148, 1.226],
          [u + 0.049, 1.226],
        ],
        z + 0.152,
        0xade4d8,
      );
      // Curtains drawn to the jambs and gathered with a gold tie.
      const edge = x + side * 0.361;
      sweep(
        [
          [edge - side * 0.078, 1.633, z + 0.163],
          [edge - side * 0.019, 1.34, z + 0.154],
          [edge - side * 0.002, 1.046, z + 0.162],
          [edge - side * 0.051, 0.675, z + 0.148],
        ],
        [0.123, 0.074, 0.031, 0.101],
        0xffd39b,
        6,
      );
      roundel(edge, 1.046, z + 0.198, 0.053, 0.046, 0.05, brass, 6);
      const v = x + side * 0.566;
      board(v, 1.134, z + 0.071, 0.176, 1.142, 0.09, c);
      for (let j = 0; j < 7; j++)
        board(v, 0.682 + 0.151 * j, z + 0.131, 0.153, 0.095, 0.044, mix(c, mint, 0.14), 0.014);
    }
    board(x, 1.115, z + 0.165, 0.042, 1.114, 0.046, linen);
    board(x, 1.311, z + 0.171, 0.764, 0.053, 0.056, linen);
    board(x, 0.538, z + 0.107, 1.11, 0.109, 0.34, honey);
    board(x, 1.817, z + 0.058, 1.18, 0.102, 0.213, oak);
    windowBox(x, 0.554, z + 0.225, 1.035, palette);
  }
  function doorstep(x, z, w) {
    board(x, 0.029, z + 0.308, w + 0.18, 0.074, 0.62, 0x976654, 0.045);
    board(x, 0.073, z + 0.271, w, 0.071, 0.526, 0xedbb82, 0.048);
    for (const side of both) board(x + side * (w / 2 - 0.087), 0.11, z + 0.255, 0.086, 0.02, 0.42, 0xffda98);
  }
  function cottageDoor(x, z, c, palette, wanda) {
    doorstep(x, z, 1.312);
    fanlight(x, 0.091, z + 0.025, 0.573, 1.406, 0.634, umber, walnut, oak);
    fanlight(x, 0.104, z + 0.105, 0.47, 1.371, 0.487, linen, c, mix(c, lagoon, 0.42));
    for (let j = -3; j <= 3; j++) {
      const h = 1.255 + 0.44 * sqrt(1 - (j / 3.54) ** 2);
      board(x + j * 0.12, 0.119 + h / 2, z + 0.113, 0.116, h, 0.064, tint(c, range(0.89, 1.16)), 0.012);
    }
    for (let j = 0; j < 2; j++) {
      const u = x + (j - 0.5) * 0.353;
      board(u, 0.511, z + 0.157, 0.316, 0.574, 0.041, mix(c, pine, 0.54));
      board(u, 0.515, z + 0.18, 0.26, 0.51, 0.048, c);
    }
    const jewel = (w, d, col) =>
      panel(
        [
          [x, 1.328 - w],
          [x + w, 1.328],
          [x, 1.328 + w],
          [x - w, 1.328],
        ],
        z + d,
        col,
      );
    jewel(0.353, 0.174, umber);
    jewel(0.306, 0.189, pale);
    jewel(0.245, 0.197, 0x326987);
    for (const side of both)
      rod(
        [x - 0.116, 1.328 + side * 0.116, z + 0.205],
        [x + 0.116, 1.328 - side * 0.116, z + 0.205],
        0.017,
        linen,
        5,
      );
    disc(x + 0.307, 0.914, z + 0.166, 0.077, walnut, 0.059, 12);
    roundel(x + 0.307, 0.914, z + 0.224, 0.058, 0.062, 0.062, brass);
    for (const side of both) {
      const u = x + side * 0.648;
      board(u, 1.026, z, 0.132, 1.989, 0.217, oak);
      board(u, 0.204, z, 0.195, 0.359, 0.262, walnut);
      board(u, 1.916, z, 0.216, 0.137, 0.32, honey);
      rod([u, 1.611, z + 0.027], [x + 0.304 * side, 2.031, z + 0.019], 0.071, walnut, 5);
    }
    // Small projecting, half-timbered gable with a deep round loft light.
    panel(
      [
        [x - 0.789, 1.88],
        [x + 0.789, 1.88],
        [x, 2.972],
      ],
      z + 0.054,
      0xffcb7b,
    );
    board(x, 1.961, z + 0.104, 1.58, 0.128, 0.153, walnut);
    tiles(x, 2.076, z - 0.342, 1.494, 0.884, 0.888, mix(c, 0x228363, 0.53), true);
    for (const [r, d, col] of [
      [0.254, 0.087, walnut],
      [0.214, 0.135, linen],
      [0.172, 0.178, 0x2d6876],
    ])
      disc(x, 2.349, z + d, r, col, 0.076, 20);
    for (const a of [0, PI / 2])
      rod(
        [x - 0.165 * cos(a), 2.349 - 0.165 * sin(a), z + 0.223],
        [x + 0.165 * cos(a), 2.349 + 0.165 * sin(a), z + 0.223],
        0.022,
        honey,
      );
    for (const side of both)
      garland(
        points(7, (t) => [
          x + side * (0.742 - 0.459 * t),
          1.607 + 0.88 * t + 0.091 * sin(t * PI),
          z + 0.197 + 0.05 * sin(t * PI),
        ]),
        0.74,
        palette,
      );
    if (wanda) bow(x, 2.067, z + 0.242, 0.55, ruby);
    else rose(x, 2.04, z + 0.228, 0.145, palette[0], 0.36);
  }

  function cottage({ x, z, to }) {
    const wanda = to === "6.6",
      west = to === "6.7";
    const cx = x + (wanda ? 0 : 0.5),
      width = wanda ? 4.78 : 3.778;
    const roof = wanda ? 0x288565 : west ? 0x308276 : 0x609440;
    const door = wanda ? 0x1b7775 : west ? 0xb53e4c : 0x316783;
    const palette = wanda ? pinks : west ? [silk, 0xffc1a4, linen] : [apricot, pale, 0xff815b];
    const back = z - 1.914,
      front = z - 0.148;
    at(cx, z - 1);
    const walls = corners(width, front - back, 0.119);
    shape(cx, 0, (back + front) / 2, walls, [
      [-0.056, 1, umber],
      [0.274, 1, 0xad7054],
      [0.334, 1.014, honey],
      [0.37, 0.99, walnut],
      [0.427, 0.989, 0xf6bc70],
      [1.69, 0.989, 0xffdc99],
      [1.912, 0.99, 0xd39162],
      [2.067, 0.99, umber],
    ]);
    // Lime-washed siding and corner timbers, just inside the collision rim.
    for (let j = 0; j < 9; j++)
      board(cx, 0.441 + j * 0.167, front - 0.01, width - 0.25, 0.035, 0.05, 0xd99158, 0.009);
    for (const side of both) {
      const u = cx + side * (width * 0.5 - 0.118);
      for (const v of [front, back]) {
        board(u, 0.991, v, 0.185, 1.985, 0.201, walnut);
        board(u, 0.245, v, 0.244, 0.407, 0.239, 0xca8758);
        board(u, 1.839, v, 0.276, 0.221, 0.279, honey);
      }
      const sx = u + side * 0.102;
      for (const v of [z - 0.789, z - 1.48]) {
        board(sx, 1.151, v, 0.104, 1.084, 0.528, oak);
        board(sx + 0.061 * side, 1.147, v, 0.064, 0.977, 0.427, 0x4f8e94);
        board(sx + 0.093 * side, 1.23, v, 0.061, 0.048, 0.427, pale);
        board(sx + 0.093 * side, 1.13, v, 0.061, 0.945, 0.045, pale);
      }
      for (let j = 0; j < 7; j++) {
        const v = z - 0.174 - 0.274 * j;
        board(sx, 0.17, v, 0.121, 0.284, 0.267, pick([0xb57a5b, 0xce9467, 0xdba57a]));
      }
      const g = [
        [-0.053, 1.877],
        [-1.01, 3.066],
        [-1.932, 1.877],
      ];
      const start = cell.p.length / 3;
      for (const [v, h] of g) vertex(sx, h, z + v, 0xf8c177);
      if (side === 1) tri(start, start + 2, start + 1);
      else tri(start, start + 1, start + 2);
      rod([sx, 1.827, z - 1.01], [sx, 3.007, z - 1.01], 0.092, oak, 4);
      board(sx, 1.89, z - 1.015, 0.092, 0.152, 1.951, walnut);
    }
    for (let j = 0; j < round(width / 0.296); j++) {
      const u = cx - width / 2 + 0.155 + j * 0.296;
      board(u, 0.167, front, 0.282, 0.285, 0.125, pick([0xb7795b, 0xe7a476, 0xd99864]));
      board(u, 1.944, front + 0.026, 0.109, 0.155, 0.352, oak);
    }
    tiles(cx, 2.061, z - 1.01, width + 0.27, 1.23, 1.046, roof);
    cottageDoor(x, z, door, palette, wanda);
    for (const u of wanda ? [x - 1.479, x + 1.479] : [x + 1.455])
      cottageWindow(u, front + 0.013, roof, palette);
    lamp(x - 0.878, 1.356, z + 0.121, 0.88);
    rod([x - 0.878, 1.609, front], [x - 0.878, 1.609, z + 0.147], 0.031, walnut);
    if (!wanda) {
      board(x - 0.934, 0.712, front + 0.081, 0.344, 0.784, 0.096, roof);
      for (const side of both)
        board(x - 0.934 + side * 0.086, 0.739, front + 0.124, 0.122, 0.667, 0.026, honey);
      windowBox(x - 0.92, 0.41, z + 0.062, 0.639, palette);
    }

    // Brick flues with flared chimney pots. Set forward of the ridge to
    // keep the rear walkable strip (overlapped by roof sprites) in view.
    const chimney = wanda ? x + 1.59 : west ? x + 1.79 : x - 0.867;
    for (let j = 0; j < 7; j++) {
      const h = 2.818 + 0.125 * j;
      board(chimney, h, z - 0.831, 0.405, 0.127, 0.374, j % 2 ? 0xac5841 : 0xce7547, 0.013);
      board(chimney + (j % 2 ? -0.052 : 0.052), h, z - 0.639, 0.017, 0.116, 0.016, 0xf6c38c);
    }
    board(chimney, 3.666, z - 0.831, 0.533, 0.137, 0.487, walnut);
    board(chimney, 3.75, z - 0.831, 0.561, 0.091, 0.503, honey);
    for (const s of both)
      shape(chimney + s * 0.125, 3.785, z - 0.831, oval(0.119, 0.119, 9), [
        [0, 0.96, walnut],
        [0.124, 0.69, oak],
        [0.186, 1, 0xe38f56],
        [0.217, 1, honey],
        [0.22, 0.71, umber],
        [0.159, 0.63, ink],
      ]);
    const vineX = wanda ? cx - width * 0.5 + 0.118 : cx + width * 0.5 - 0.093;
    garland(
      points(14, (t) => [vineX + 0.088 * sin(t * 12), 0.13 + t * 1.77, z + 0.097 + 0.036 * cos(15 * t)]),
      1,
      palette,
    );
    windowBox(vineX, 0.222, z + 0.18, 0.566, palette);
  }

  function heart(x, y, z, r) {
    const shape = new T.Shape();
    shape.moveTo(0, 0.42);
    shape.bezierCurveTo(-0.44, 1.14, -1.36, 0.52, -0.74, -0.21);
    shape.quadraticCurveTo(-0.49, -0.53, 0, -0.91);
    shape.quadraticCurveTo(0.49, -0.53, 0.74, -0.21);
    shape.bezierCurveTo(1.36, 0.52, 0.44, 1.14, 0, 0.42);
    // Roll the dark enamel edge up to a convex, coral face.
    const peak = vertex(x, y, z + 0.21 * r, 0xff5648);
    let edge, face;
    for (const { x: u, y: v } of shape.getPoints(6)) {
      const a = vertex(x + r * u, y + r * v, z, 0x9d2840);
      const b = vertex(x + 0.9 * r * u, y + 0.9 * r * v, z + 0.14 * r, 0xf03642, 1 + 0.32 * v);
      if (edge !== undefined) {
        quad(edge, a, b, face);
        tri(peak, face, b);
      }
      edge = a;
      face = b;
    }
    roundel(x - 0.49 * r, y + 0.46 * r, z + 0.17 * r, 0.158 * r, 0.073 * r, 0.05 * r, chalk);
  }
  function satchel(x, y, z) {
    sweep(
      [
        [-0.12, 0.07],
        [-0.12, 0.16],
        [-0.07, 0.22],
        [0.07, 0.22],
        [0.12, 0.16],
        [0.12, 0.07],
      ].map(([u, v]) => [x + u, y + v, z + 0.032]),
      0.032,
      0x205477,
      8,
    );
    board(x, y - 0.06, z + 0.036, 0.47, 0.31, 0.09, lagoon, 0.04);
    board(x, y + 0.024, z + 0.081, 0.46, 0.125, 0.047, 0x205477, 0.022);
    board(x, y - 0.034, z + 0.108, 0.424, 0.032, 0.026, brass);
    disc(x, y - 0.034, z + 0.128, 0.045, pale, 0.028, 12);
  }
  // Painted enamel letters on the two double-tile, north-facing signs.
  const letters = {
    M: [
      [
        [0, 0],
        [0, 1],
        [0.39, 0.42],
        [0.78, 1],
        [0.78, 0],
      ],
    ],
    A: [
      [
        [0, 0],
        [0.284, 1],
        [0.475, 1],
        [0.76, 0],
      ],
      [
        [0.133, 0.39],
        [0.633, 0.39],
      ],
    ],
    R: [
      [
        [0, 0],
        [0, 1],
        [0.467, 1],
        [0.677, 0.87],
        [0.677, 0.637],
        [0.51, 0.5],
        [0, 0.5],
      ],
      [
        [0.31, 0.5],
        [0.717, 0],
      ],
    ],
    T: [
      [
        [0, 1],
        [0.71, 1],
      ],
      [
        [0.355, 1],
        [0.355, 0],
      ],
    ],
  };
  function shopSign(x, y, z, clinic, c) {
    board(x, y, z, 1.741, 0.696, 0.154, ink, 0.061);
    board(x, y, z + 0.064, 1.686, 0.632, 0.081, brass, 0.038);
    board(x, y, z + 0.108, 1.62, 0.575, 0.061, linen);
    if (clinic) return heart(x, y + 0.02, z + 0.138, 0.284);
    const s = 0.333;
    for (const [i, letter] of [..."MART"].entries()) {
      const u = x + (i - 1.5) * 0.372 - 0.115;
      for (const stroke of letters[letter])
        sweep(
          stroke.map(([a, b]) => [u + s * a, y + s * (b - 0.5), z + 0.152]),
          0.033,
          c,
          6,
        );
    }
  }
  function shop({ x, z, to }) {
    const clinic = to === "6.4",
      cx = x + 0.5;
    const c = clinic ? 0xe7443f : 0x268ccb,
      light = clinic ? 0xff9260 : 0x65cce0;
    const edge = clinic ? 0x902f43 : 0x214e79;
    at(cx, z - 1);
    const wall = corners(3.845, 2.742, 0.264);
    shape(cx, 0, z - 1.213, wall, [
      [-0.045, 1, ink],
      [0.123, 1.02, edge],
      [0.34, 1, edge],
      [0.411, 1.012, light],
      [0.467, 0.998, 0xffd7b2],
      [1.731, 0.998, chalk],
      [2.021, 1, 0xb0836b],
      [2.078, 1.032, ink],
      [2.221, 1.033, edge],
      [2.275, 1.035, c],
      [2.336, 1.03, linen],
    ]);
    // Rounded enamel canopy. Each rib continues over the crest and down
    // the other side. Light from the long skylight breaks up the sunward face.
    const roof = corners(3.963, 3.011, 0.28);
    const sections = [
      [2.272, 1, edge],
      [2.367, 1, c],
      [2.462, 0.983, c],
      [2.611, 0.941, c],
      [2.832, 0.776, light],
      [2.935, 0.664, c],
      [2.965, 0.569, edge],
    ];
    shape(cx, 0, z - 1.203, roof, sections);
    const rows = sections.slice(1).map(([h, k]) => [1.517 * k, h + 0.014, k]);
    rows.push([0.601, 3.014, 0.523]);
    for (let j = -7; j <= 7; j++) {
      const a = j * 0.222;
      for (const side of both) {
        const ribs = rows.map(([d, h, k]) => [cx + a * k, h, z - 1.203 + side * d]);
        sweep(ribs, 0.026, mix(c, light, 0.692), 5);
        for (let k = 0; k < rows.length; k++) {
          const [d, h, t] = rows[k],
            i = cell.p.length / 3;
          const col = j % 3 ? c : mix(c, light, 0.207);
          for (const s of both)
            vertex(cx + (a + s * 0.111) * t, h, z - 1.203 + d * side, col, 0.79 + k * 0.067);
          if (k) side === 1 ? quad(i - 2, i - 1, i + 1, i) : quad(i - 1, i - 2, i, i + 1);
        }
      }
    }
    for (const side of both) board(cx, 2.266, z - 1.203 + side * 1.515, 3.427, 0.061, 0.094, linen);
    board(cx, 2.991, z - 1.203, 2.385, 0.134, 1.288, edge, 0.061);
    for (let j = -4; j <= 4; j++) {
      const u = cx + j * 0.249;
      board(u, 3.056, z - 1.203, 0.238, 0.092, 1.122, j % 2 ? 0x5fb1c3 : 0x83ccd2);
      board(u - 0.111, 3.123, z - 1.203, 0.034, 0.042, 1.121, pale);
    }
    for (const j of [0.492, 1.239]) {
      const u = cx + j + 0.01;
      board(u, 1.11, z + 0.137, 0.69, 1.36, 0.149, ink);
      for (const side of both) board(u + side * 0.145, 1.176, z + 0.226, 0.264, 1.141, 0.065, 0x7acacc);
    }
    fanlight(x - 0.944, 0.533, z + 0.169, 0.287, 1.522, 0.236, edge, 0xa3e6db, 0x4188a5);
    board(x - 0.944, 1.168, z + 0.206, 0.046, 1.152, 0.061, linen);
    board(x - 0.944, 1.371, z + 0.207, 0.576, 0.049, 0.065, linen);
    windowBox(x - 0.94, 0.454, z + 0.3, 0.711, [silk, linen]);
    windowBox(x + 1.461, 0.476, z + 0.321, 1.52, [pale, silk, linen]);
    doorstep(x, z, 1.277);
    board(x, 1.069, z + 0.178, 1.113, 2.059, 0.302, chalk, 0.073);
    board(x, 1.011, z + 0.331, 1.046, 1.914, 0.117, ink);
    for (const side of both) {
      const u = x + side * 0.233;
      board(u, 1.026, z + 0.405, 0.438, 1.794, 0.066, lagoon);
      board(u, 1.217, z + 0.437, 0.394, 1.286, 0.039, 0x408399);
      board(u, 0.966, z + 0.456, 0.382, 0.711, 0.019, 0x75c5cf);
      panel(
        [
          [u - 0.175, 0.765],
          [u - 0.175, 1.032],
          [u + 0.172, 1.61],
          [u + 0.172, 1.398],
        ],
        z + 0.473,
        0xacdde0,
      );
      board(u, 0.891, z + 0.485, 0.436, 0.092, 0.045, pale);
      board(x + side * 0.078, 0.953, z + 0.515, 0.038, 0.318, 0.059, linen);
    }
    board(x, 1.979, z + 0.286, 1.359, 0.156, 0.56, c);
    shopSign(x + 1.473, 1.371, z + 0.302, clinic, edge);
    for (let j = 0; j < 10; j++) {
      const u = x + 0.69 + 0.17 * j;
      rod([u, 2.039, z + 0.256], [u, 1.9, z + 0.49], 0.113, j % 2 ? linen : c, 4);
    }
    for (const [r, d, col] of [
      [0.531, 0.301, ink],
      [0.484, 0.363, edge],
      [0.403, 0.429, linen],
    ])
      disc(x, 2.475, z + d, r, col, 0.111, 36);
    if (clinic) heart(x, 2.475, z + 0.484, 0.354);
    else satchel(x, 2.475, z + 0.484);
    for (const side of both) {
      const u = cx + side * 1.863;
      board(u, 1.197, z - 0.149, 0.148, 1.692, 0.169, c);
      for (let i = 0; i < 3; i++) {
        const v = z - 0.591 - 0.627 * i;
        board(u + 0.053 * side, 1.17, v, 0.104, 1.376, 0.606, edge);
        board(u + 0.096 * side, 1.17, v, 0.064, 1.207, 0.516, 0x70b4c1);
        board(u + 0.134 * side, 1.346, v, 0.039, 0.058, 0.52, linen);
      }
    }
  }

  // Battle Tent. Twelve tensioned gores spread from the blue oculus to
  // scalloped hems. Each seam runs down into a gathered, weighted skirt.
  function tent({ x, z }) {
    const cz = z - 1.984;
    at(x, cz);
    const ring = oval(2.237, 2.084, 48);
    shape(x, 0, cz, ring, [
      [-0.023, 1, ink],
      [0.114, 1.02, 0x4a557c],
      [0.269, 1.021, 0x6da1b6],
      [0.347, 1.009, ink],
      [0.407, 0.99, linen],
      [1.395, 1, 0xffddae],
      [1.636, 1, 0xaf6154],
      [1.743, 1.035, ink],
      [2.018, 1.038, 0x6e99ae],
      [2.119, 1.031, linen],
    ]);
    const angle = tau / 12;
    function polar(a, r, h) {
      return [x + 2.309 * r * sin(a), h, cz + 2.114 * r * cos(a)];
    }
    const levels = [
      [0.258, 3.272],
      [0.374, 3.268],
      [0.536, 3.112],
      [0.704, 2.931],
      [0.875, 2.625],
      [0.981, 2.317],
      [1.021, 2.141],
      [1.018, 1.947],
    ];
    for (let j = -6; j < 6; j++) {
      const a = j * angle;
      const cloth = j % 2 ? 0xffeacd : 0xf45138;
      for (let k = 0; k < levels.length; k++) {
        const [r, h] = levels[k];
        for (let i = 0; i <= 8; i++) {
          const u = i / 8,
            wave = sin(u * PI),
            v = k / (levels.length - 1);
          const pos = polar(
            a + angle * (u - 0.5),
            r + 0.032 * wave,
            h + wave * (k === 7 ? -0.16 : 0.106) + 0.023 * sin(3 * u * PI),
          );
          const stripe = j % 2 ? 0xf09054 : 0xa9223c;
          const col = k === 7 ? stripe : mix(cloth, stripe, i === 1 || i === 7 ? 0.62 : 0.09);
          const l = vertex(...pos, col, (0.72 + wave * 0.35) * (1.05 - 0.12 * v));
          if (i && k) quad(l - 10, l - 1, l, l - 9);
        }
      }
      sweep(
        levels.map(([r, h]) => polar(a - 0.5 * angle, r + 0.005, h + 0.018)),
        0.033,
        honey,
      );
      sweep(
        points(10, (t) =>
          polar(
            a + angle * (t - 0.5),
            1.022 + 0.032 * sin(t * PI),
            1.948 - 0.16 * sin(t * PI) + 0.023 * sin(3 * t * PI),
          ),
        ),
        0.032,
        pale,
      );
      // Twin lines of cord sewn against each convex gore.
      for (const side of both)
        sweep(
          levels.slice(1, 7).map(([r, h]) => polar(a + side * angle * 0.386, r + 0.016, h + 0.063)),
          0.014,
          pale,
          4,
        );
      if (j === 0) continue;
      // Laced vermilion supports and rings of brass.
      sweep(
        [
          [1.003, 0.159],
          [1.029, 0.371],
          [1.009, 1.205],
          [1, 1.94],
          [0.968, 2.397],
        ].map(([r, h]) => polar(a, r, h)),
        [0.187, 0.157, 0.108, 0.172, 0.095],
        ruby,
        8,
      );
      for (const h of [0.357, 1.645]) roundel(...polar(a, 1.023, h), 0.175, 0.077, 0.168, brass);
      if (abs(j) <= 2) {
        const [u, , v] = polar(a, 1.082, 1);
        bow(u, 1.441, v, 0.907, j % 2 ? 0x207e89 : 0xce3046);
      }
    }
    // Prize pennons gathered between the supports.
    for (const side of both) {
      for (let j = 1; j < 5; j++) {
        const start = angle * j,
          sag = (t) => 1.614 - 0.271 * sin(t * PI);
        const cord = (t) => polar(side * (start + t * angle), 1.018, sag(t));
        sweep(points(9, cord), 0.024, brass, 5);
        for (let i = 1; i <= 3; i++) {
          const t = i * 0.25,
            c = i === 2 ? 0x297da5 : 0xe54052;
          const b = vertex(...cord(t - 0.109), c, 0.68);
          vertex(...cord(t + 0.109), c, 0.78);
          vertex(...polar(side * (start + t * angle), 1.048, sag(t) - (i === 2 ? 0.418 : 0.287)), c, 1.21);
          vertex(...polar(side * (start + t * angle), 1.053, sag(t) - 0.155), pale);
          for (let k = 0; k < 3; k++) {
            const m = b + k,
              n = b + ((k + 1) % 3);
            if (side > 0) tri(n, m, b + 3);
            else tri(m, n, b + 3);
          }
        }
      }
    }
    shape(x, 0, cz, oval(0.794, 0.737, 32), [
      [3.162, 1, ink],
      [3.303, 1, lagoon],
      [3.394, 0.934, 0x68c3ce],
      [3.419, 0.889, linen],
      [3.417, 0.766, pine],
      [3.369, 0.753, 0x316094],
      [3.455, 0.549, 0x73becf],
      [3.49, 0.262, 0xc4f3e5],
    ]);
    for (let j = 0; j < 8; j++) {
      const a = (j * tau) / 8;
      rod([x, 3.49, cz], polar(a, 0.277, 3.384), 0.022, pale);
    }
    rod([x, 3.411, cz], [x, 4.639, cz], 0.049, walnut);
    roundel(x, 4.636, cz, 0.105, 0.129, 0.105, brass);
    // The round marquee occupies a square collision footprint. Stake
    // the four corners inside that footprint, clear of the sign to the south.
    for (const sx of both)
      for (const sz of both) {
        const u = x + 2 * sx,
          v = z - 2 + 2 * sz;
        shape(u, 0, v, oval(0.298, 0.281, 9), [
          [-0.049, 0.752, umber],
          [0.137, 0.826, oak],
          [0.287, 1, honey],
          [0.346, 1, walnut],
          [0.355, 0.867, pine],
        ]);
        board(u, 0.583, v, 0.104, 0.852, 0.117, walnut);
        roundel(u, 1.029, v, 0.096, 0.127, 0.094, brass);
        sweep(
          [
            [u, 0.821, v],
            [u - 0.173 * sx, 1.279, v - 0.132 * sz],
            [x + 1.667 * sx, 1.971, cz + 1.549 * sz],
          ],
          0.023,
          pale,
        );
        for (let j = 0; j < 6; j++) {
          const a = (j * PI) / 3;
          const px = u + 0.162 * cos(a),
            pz = v + 0.152 * sin(a);
          spray(px, 0.334, pz, 0.222, 7);
          rose(px, 0.514 + 0.035 * cos(a), pz, 0.119, pinks[j % 4]);
        }
        bow(u, 0.844, v + 0.059, 0.518, sz > 0 ? ruby : lagoon);
      }
    // Silk pennant with a forked tip caught in the valley breeze.
    for (let j = 0; j <= 16; j++) {
      const t = j / 16,
        u = x + 1.185 * t,
        y = 4.306 + 0.085 * sin(t * tau) - 0.158 * t;
      const i = cell.p.length / 3;
      for (let k = -1; k <= 1; k++) {
        const v = k * (0.242 - 0.104 * t);
        vertex(
          u - (k === 0 ? 0.227 * t ** 6 : 0),
          y + v,
          cz + 0.16 * sin(t * 7) + v * 0.24,
          k === 1 ? pale : k === -1 ? wine : silk,
        );
      }
      if (j) {
        quad(i - 3, i, i + 1, i - 2);
        quad(i - 2, i + 1, i + 2, i - 1);
      }
    }
    // Deep glazed entrance flanked by splayed curtain folds.
    board(x, 1.05, z + 0.098, 1.982, 2.113, 0.271, ink, 0.087);
    doorstep(x, z, 1.978);
    for (const side of both) {
      const u = x + 0.318 * side;
      board(u, 0.972, z + 0.257, 0.612, 1.722, 0.108, 0x327a9e);
      board(u, 1.269, z + 0.309, 0.49, 0.953, 0.069, 0x89d4d5);
      board(u, 0.451, z + 0.316, 0.492, 0.446, 0.075, 0x3c658e);
      board(x + 0.133 * side, 0.899, z + 0.391, 0.161, 0.062, 0.124, brass);
      for (let j = 0; j < 4; j++) {
        const p = 0.689 + j * 0.125;
        sweep(
          [
            [x + side * (p + 0.1), 0.063, z + 0.181],
            [x + side * (0.86 + j * 0.047), 0.866, z + 0.293],
            [x + side * (p - 0.018), 1.521, z + 0.307],
            [x + side * (p - 0.239), 2.076, z + 0.225],
          ],
          [0.148, 0.082, 0.139, 0.183],
          j === 0 ? pale : j % 2 ? 0xee4945 : 0xff8154,
          8,
        );
      }
      roundel(x + 0.934 * side, 0.886, z + 0.328, 0.225, 0.094, 0.142, brass);
      lamp(x + side * 1.452, 1.089, z - 0.193, 1.119);
      rod([x + side * 1.452, 1.379, z - 0.521], [x + side * 1.452, 1.379, z - 0.193], 0.038, ink);
    }
    board(x, 1.936, z + 0.203, 2.258, 0.182, 0.519, ink, 0.055);
    board(x, 2.045, z + 0.219, 2.35, 0.086, 0.549, brass);
    // Triple-lobed Battle Tent enamel surrounded by a gold piping line.
    for (const [r, d, col] of [
      [0.603, 0.212, ink],
      [0.552, 0.277, brass],
      [0.498, 0.331, 0x247ba6],
    ])
      disc(x, 2.582, z + d, r, col, 0.118, 36);
    for (let j = 0; j < 3; j++) {
      const a = (tau * j) / 3,
        u = x + 0.249 * sin(a),
        v = 2.582 + 0.249 * cos(a);
      disc(u, v, z + 0.406, 0.196, linen, 0.048, 18);
      disc(u, v, z + 0.443, 0.114, 0x56b9cf, 0.036, 16);
    }
    disc(x, 2.582, z + 0.46, 0.167, linen);
    disc(x, 2.582, z + 0.499, 0.104, brass);
    for (const side of both)
      garland(
        points(8, (t) => [x + side * (1.284 + 0.742 * t), 0.166 + 0.19 * sin(t * PI), z - 0.169 - 1.035 * t]),
        1.31,
      );
  }

  // Rusturf. Ochre seams show through the eroded faces, with damp green
  // shelves at the lip. The north edge meets Route 116's south cliff.
  function crag(x, z, w, d, h) {
    at(x, z);
    const outline = oval(w, d, 11, range(0, 0.56)).map(([u, v]) => [
      u * range(0.84, 1.06),
      v * range(0.88, 1.018),
    ]);
    const stone = pick([0xae7259, 0xb5775d, 0xad7762, 0xc78359]);
    const dx = w * jitter(0.1);
    shape(x, 0, z, outline, [
      [-0.168, 1, 0x553d47],
      [h * 0.16, 0.982, 0x865559],
      [h * 0.281, 0.922, stone],
      [h * 0.331, 0.888, 0x865052],
      [h * 0.368, 0.936, 0xdd985f],
      [h * 0.55, 0.864, stone, 1, dx],
      [h * 0.657, 0.849, 0xaa6b4f, 0.81, dx],
      [h * 0.696, 0.849, 0xe5a369, 1, dx],
      [h * 0.83, 0.776, 0xc58759, 1, dx],
      [h * 0.894, 0.742, 0x456533, 1, dx],
      [h * 0.928, 0.793, 0x518735, 1, dx],
      [h, 0.621, 0x8fb745, 1, dx],
    ]);
    for (let i = 0; i < 10; i++) {
      const a = range(0.08, PI - 0.08),
        r = range(0.39, 0.642);
      const u = x + dx + r * w * cos(a),
        v = z + r * d * sin(a);
      spray(u, h - 0.056, v, range(0.148, 0.36), 8);
      if (i % 3 === 0) rose(u, h + 0.111, v, 0.102, pick([pale, apricot, linen]));
      if (i % 4 === 0) {
        const b = z + 0.664 * d * sin(a),
          fall = range(0.327, 0.576);
        garland(
          points(6, (t) => [
            x + dx + 0.68 * w * cos(a) + 0.041 * sin(t * 9),
            h - 0.058 - t * fall,
            b + 0.153 * t * d + 0.063,
          ]),
          0.717,
          [pale, linen],
        );
      }
    }
  }
  function tunnel({ x, z }) {
    for (const rock of [
      [-0.173, 2.548, 0.742, 0.919, 1.972],
      [2.057, 1.611, 0.839, 0.967, 1.635],
      [-1.43, 0.87, 2.368, 1.677, 4.541],
      [0.728, 0.77, 1.748, 1.719, 4.128],
      [2.977, 0.724, 1.576, 1.757, 4.763],
      [4.678, 0.615, 1.553, 1.913, 3.739],
      [5.724, 0.048, 1.525, 1.111, 4.096],
      [6.045, 1.411, 0.672, 1.011, 2.279],
      [6.659, 0.391, 0.712, 1.019, 3.321],
      [8.069, -0.197, 1.343, 0.626, 3.716],
      [9.698, 0.243, 1.069, 1.081, 3.261],
      [10.646, 0.344, 0.972, 0.979, 2.715],
      [12.488, -0.152, 1.537, 0.591, 3.752],
      [14.829, -0.062, 1.554, 0.591, 3.379],
      [17.167, -0.192, 1.913, 0.698, 4.146],
      [18.923, 0.104, 0.616, 1.344, 2.85],
    ])
      crag(...rock);
    at(x, z);
    // Walkable cave warp. Recess the dark throat into the wall behind
    // the tile, then line it with receding timber ribs and cut stone.
    const opening = (d, r, y, h) => [
      [x + r, -0.012, z + d],
      ...arch(x, y, z + d, r, h, 16),
      [x - r, -0.012, z + d],
    ];
    const back = opening(-0.564, 0.867, 1.361, 0.874);
    panel(back, z - 0.564, 0x140f21);
    // Progressively darker ribs recede into the shadow behind the warp.
    for (const [d, r, c] of [
      [-0.533, 0.531, 0x241f32],
      [-0.472, 0.635, 0x3b2a3a],
      [-0.308, 0.739, 0x623743],
    ]) {
      sweep(opening(d, r, 1.192 + 0.19 * r, r * 0.862), 0.057, c, 6);
      for (const side of both)
        rod([x + side * r, 1.067, z + d], [x + side * (r - 0.273), 1.618, z + d], 0.059, c, 4);
    }
    const profiles = [
      [-0.563, 0.747, 1.272, 0.721, 0x151627],
      [-0.41, 0.77, 1.325, 0.731, 0x372734],
      [0.014, 0.831, 1.369, 0.763, 0x613c43],
      [0.293, 0.911, 1.421, 0.873, 0x915943],
      [0.205, 1.176, 1.458, 1.063, 0xb57254],
      [-0.422, 1.396, 1.386, 1.508, 0xa16952],
    ];
    for (let j = 0; j < profiles.length; j++) {
      const [d, r, base, h, c] = profiles[j];
      for (const [k, p] of opening(d, r, base, h).entries()) {
        const i = vertex(...p, c);
        if (j && k) quad(i - 20, i - 19, i, i - 1);
      }
    }
    for (const [d, r, h, c] of [
      [-0.352, 0.728, 1.337, 0x493138],
      [-0.035, 0.787, 1.398, walnut],
      [0.295, 0.893, 1.439, oak],
    ])
      sweep(opening(d, r, h, r * 0.922), 0.081, c, 7);
    for (let i = 0; i < 11; i++) {
      const a = ((i + 0.5) * PI) / 11;
      const block = (r, d, k) => [x + r * cos(a + k), 1.419 + r * sin(a + k), z + d];
      const col = i === 5 ? 0xefba77 : pick([0xa36958, 0xb67b60, 0xcd8858, 0xbe8964]);
      const high = i === 5 ? 1.396 : range(1.177, 1.309);
      const j = cell.p.length / 3;
      for (const [r, d, lum] of [
        [0.909, 0.243, 0.61],
        [0.945, 0.386, 0.87],
        [high - 0.071, 0.369, 1.04],
        [high, 0.158, 0.83],
      ])
        for (const k of [-0.138, 0.138]) vertex(...block(r, d, k), col, lum);
      for (let k = 0; k < 6; k += 2) quad(j + k, j + k + 2, j + k + 3, j + k + 1);
      quad(j, j + 2, j + 4, j + 6);
      quad(j + 1, j + 7, j + 5, j + 3);
    }
    // Heavy lintel cap, with the hanging lights clear of the twin's tile.
    for (const side of both) {
      const u = x + side * 1.098;
      for (let j = 0; j < 5; j++)
        board(
          u,
          0.155 + 0.285 * j,
          z + 0.188,
          0.441,
          0.288,
          0.428,
          pick([0xbc7e5a, 0x9f6050, 0xd3986a]),
          0.047,
        );
      board(u, 1.466, z + 0.192, 0.612, 0.201, 0.512, walnut);
      board(u, 1.578, z + 0.172, 0.64, 0.09, 0.567, honey);
      lamp(u, 1.108, z + 0.441, 0.942);
      spray(u, 0.021, z + 0.369, 0.32);
    }
    for (const side of both)
      garland(
        points(10, (t) => [
          x + side * (0.242 + 1.147 * t),
          2.736 - 0.712 * t * t + 0.074 * cos(9 * t),
          z + 0.258 - 0.19 * t,
        ]),
        1.243,
        [pale, linen],
      );
    // Cool floor of the passage gives way to warm, worn threshold blocks.
    at(x, z, true);
    for (let j = 0; j < 6; j++) {
      const u = x + (j - 2.5) * 0.247;
      const i = vertex(u - 0.122, 0.012, z - 0.561, ink);
      vertex(u - 0.122, 0.019, z + 0.176, 0x9b7064);
      vertex(u + 0.122, 0.019, z + 0.176, 0xc99677);
      vertex(u + 0.122, 0.012, z - 0.561, ink);
      quad(i, i + 1, i + 2, i + 3);
    }
    for (let k = 0; k < 5; k++) {
      const c = mix(ink, 0xdf9763, 0.036 * k * k);
      board(x, 0.019, z - 0.431 + 0.193 * k, 1.138 + 0.041 * k, 0.022, 0.174, c, 0.006);
    }
  }

  function fence(x, z, endX, endZ) {
    const n = round(hypot(endX - x, endZ - z) * 1.62);
    const pos = (t, y) => [x + (endX - x) * t, y, z + (endZ - z) * t];
    at(x, z);
    for (const h of [0.237, 0.488]) rod(pos(0, h), pos(1, h), 0.078, 0xa85a3d, 4);
    for (let j = 0; j <= n; j++) {
      const [u, , v] = pos(j / n, 0),
        h = j === 0 || j === n ? 0.802 : 0.68 + 0.04 * cos(j * 3);
      shape(u, 0, v, corners(0.19, 0.19, 0.022), [
        [-0.017, 1, 0x714643],
        [0.176, 1, 0xbc7951],
        [0.2, 1, pale],
        [h - 0.111, 1, linen],
        [h - 0.098, 1.117, oak],
        [h - 0.049, 1.123, honey],
        [h, 0.59, linen],
        [h + 0.035, 0.25, pale],
      ]);
      spray(u, 0.012, v + 0.051, 0.265);
      if (j % 2 === 1) rose(u + 0.053, h * 0.384, v + 0.166, 0.115, pick(pinks));
    }
    if (z === endZ) {
      garland(
        points(27, (t) => [x + t * (endX - x), 0.519 + 0.095 * cos(t * 4 * PI), z + 0.078]),
        0.891,
      );
      for (const t of [0, 0.5, 1]) bow(x + t * (endX - x), 0.612, z + 0.209, 0.616, ruby);
    } else
      garland(
        points(15, (t) => [x - 0.065, 0.405 + 0.154 * cos(t * 4 * PI), z + t * (endZ - z)]),
        0.83,
      );
  }
  function marker({ x, z }) {
    const town = x === 14,
      cave = z === 3,
      tent = z === 8;
    const w = town ? 1.202 : 0.918,
      h = town ? 0.786 : 0.816;
    const trim = cave ? walnut : tent ? wine : pine;
    at(x, z);
    for (const s of both) {
      const u = x + s * w * 0.276;
      board(u, h * 0.42, z, 0.11, h * 0.924, 0.133, walnut);
      board(u, 0.156, z, 0.158, 0.289, 0.158, 0xd59452);
      rod([u, 0.361, z], [x + s * w * 0.46, h - 0.093, z], 0.053, oak, 5);
      spray(u, 0.014, z + 0.052, 0.219);
      rose(u, 0.15, z + 0.118, 0.094, pick(pinks));
    }
    board(x, h, z, w, 0.632, 0.153, walnut, 0.054);
    board(x, h, z + 0.064, w - 0.068, 0.572, 0.082, honey);
    board(x, h, z + 0.101, w - 0.137, 0.48, 0.046, linen);
    const u = x + w * 0.167;
    for (let j = 0; j < 3; j++)
      board(
        u - 0.018 * j,
        h + 0.096 - j * 0.093,
        z + 0.135,
        w * (0.312 - 0.051 * j),
        0.034,
        0.021,
        j ? oak : trim,
        0.008,
      );
    const emblem = x - w * 0.208;
    if (cave) {
      panel(
        [
          [emblem - 0.154, h - 0.102],
          [emblem + 0.143, h - 0.102],
          [emblem + 0.088, h + 0.03],
          [emblem, h + 0.139],
        ],
        z + 0.144,
        walnut,
      );
      disc(emblem, h - 0.064, z + 0.153, 0.063, ink, 0.022, 12);
    } else if (tent) {
      disc(emblem, h, z + 0.14, 0.169, lagoon, 0.022, 16);
      for (let j = 0; j < 3; j++)
        disc(
          emblem + 0.08 * sin((j * tau) / 3),
          h + 0.08 * cos((j * tau) / 3),
          z + 0.16,
          0.063,
          linen,
          0.023,
          10,
        );
    } else rose(emblem, h, z + 0.146, w * 0.159, ruby, 0.226);
    const top = points(8, (t) => [x + (t - 0.5) * (w + 0.089), h + 0.309 + 0.066 * sin(t * PI), z]);
    sweep(top, 0.106, trim, 8);
    sweep(
      top.map(([x, y, z]) => [x, y - 0.041, z + 0.068]),
      0.025,
      pale,
      6,
    );
    for (const side of both) disc(x + side * w * 0.404, h + 0.192, z + 0.136, 0.026, brass, 0.023, 8);
    if (town || tent) bow(x + w * 0.368, h + 0.302, z + 0.168, town ? 0.621 : 0.467, tent ? 0x23859b : ruby);
  }

  // Broken cobbles embedded in the warm track. Continue as stepping stones
  // through the lawns where the cartridge changes from lane to short grass.
  function pebble(x, z, w, d, c, h = 0.027) {
    const rim = oval(w, d, 7, range(0, 1)).map(([u, v]) => [
      u * range(0.78, 1.11) + 0.17 * v,
      v * range(0.84, 1.07),
    ]);
    shape(x, 0, z, rim, [
      [0.004, 1, c, 0.57],
      [h, 0.838, c],
    ]);
  }
  const paving = [0xf7d19a, 0xe6ac72, 0xffdd9e, 0xd99767, 0xeabb8d];
  function walk(nodes, radius, stones = false) {
    path(nodes, radius);
    for (let j = 1; j < nodes.length; j++) {
      const [x, z] = nodes[j - 1],
        [a, b] = nodes[j];
      const len = hypot(a - x, b - z),
        u = (a - x) / len,
        v = (b - z) / len;
      const n = Math.ceil(len / 0.508);
      for (let k = 0; k < n; k++) {
        const d = (len * (k + 0.5)) / n;
        const X = x + u * d,
          Z = z + v * d;
        at(X, Z, true);
        if (stones && random() < 0.922) {
          const s = jitter(0.118);
          pebble(
            X - s * v,
            Z + s * u,
            range(0.192, 0.301),
            range(0.141, 0.219),
            pick(paving),
            range(0.027, 0.043),
          );
        }
        for (const side of both) {
          if (random() < 0.352) continue;
          const L = radius * side;
          for (let i = 0; i < 5; i++) {
            const t = L + jitter(0.164),
              q = jitter(0.184),
              r = range(0.021, 0.106);
            pebble(
              X + u * q - v * t,
              Z + v * q + u * t,
              r,
              r * range(0.54, 0.93),
              pick(paving),
              0.009 + r * 0.17,
            );
          }
        }
      }
    }
  }
  function paths() {
    walk(
      [
        [3, 7.15],
        [3.12, 8.167],
        [4.964, 8.565],
        [8.147, 8.51],
        [11.92, 8.268],
        [14.394, 8.016],
        [16.107, 7.85],
      ],
      0.91,
    );
    path(
      [
        [8, 0.518],
        [8, 1.317],
      ],
      0.894,
    );
    walk(
      [
        [8, 1.295],
        [8.303, 3.439],
        [8.062, 5.401],
        [8.603, 8.471],
      ],
      0.513,
      true,
    );
    walk(
      [
        [12, 3.463],
        [12.453, 5.34],
        [12.393, 7.409],
        [11.669, 8.132],
      ],
      0.838,
    );
    walk(
      [
        [16, 3.449],
        [16.467, 5.29],
        [16.315, 7.307],
        [15.515, 8.224],
      ],
      0.826,
    );
    walk(
      [
        [16.232, 7.853],
        [17.626, 8.91],
        [19.608, 9.19],
      ],
      0.62,
    );
    walk(
      [
        [13.661, 8.207],
        [13.869, 9.635],
        [13.413, 11.632],
        [13.581, 14.268],
        [13.13, 14.968],
        [11.406, 15.24],
        [10.662, 15.015],
        [10, 14.383],
      ],
      0.854,
    );
    walk(
      [
        [13.546, 14.615],
        [14.118, 15.831],
        [15.443, 16.2],
        [16.62, 16.124],
        [17, 15.399],
      ],
      0.519,
      true,
    );
    walk(
      [
        [10.381, 14.864],
        [9.217, 15.536],
        [7.203, 15.71],
        [5.111, 16.224],
        [3.061, 16.172],
        [1.579, 15.569],
        [1, 14.49],
      ],
      0.468,
      true,
    );
    // Suppress surplus grass inside the opaque foundations.
    for (const [x, z, u, v, r] of [
      [1, 13, 2, 13, 1.057],
      [9, 13, 11, 13, 1.08],
      [17, 14, 18, 14, 1.095],
      [12, 1.886, 17.26, 1.886, 1.211],
      [2.364, 4.977, 3.644, 4.977, 1.614],
      [0, 1, 5, 1, 1.191],
    ])
      path(
        [
          [x, z],
          [u, v],
        ],
        r,
      );
  }
  // A low, flush mosaic in the fork under the village sign. Six petals
  // of salmon limestone, bordered with short, uneven terracotta voussoirs.
  function pavingRose(x, z) {
    at(x, z, true);
    function tile(rim, c, h) {
      shape(x, 0, z, rim, [
        [0.015, 1, c, 0.57],
        [h, 0.971, c],
      ]);
    }
    tile(oval(0.925, 0.925, 36), 0xc1845d, 0.022);
    for (let i = 0; i < 23; i++) {
      const a = (tau * i) / 23;
      const p = (r, j) => [r * cos(a + j), r * sin(a + j)];
      tile(
        [p(0.738, -0.122), p(0.907, -0.122), p(0.907, 0.122), p(0.738, 0.122)],
        i % 2 ? pale : 0xe9a167,
        0.038,
      );
    }
    tile(oval(0.723, 0.723, 32), 0xffdfaa, 0.029);
    for (let i = 0; i < 6; i++) {
      const a = (i * PI) / 3;
      const rim = [
        [0.138, -0.046],
        [0.381, -0.19],
        [0.601, -0.202],
        [0.691, -0.038],
        [0.614, 0.122],
        [0.489, 0.213],
        [0.263, 0.122],
      ].map(([u, v]) => [u * cos(a) - v * sin(a), u * sin(a) + v * cos(a)]);
      tile(rim, i % 2 ? 0xd57958 : 0xe69267, 0.04);
    }
    tile(oval(0.138, 0.138, 10), brass, 0.045);
  }

  function planter(x, z, w, d) {
    at(x, z);
    const rim = corners(w, d, 0.086);
    shape(x, 0, z, rim, [
      [-0.046, 0.854, umber],
      [0.084, 0.896, oak],
      [0.297, 0.964, 0xd16e45],
      [0.31, 1, walnut],
      [0.393, 1, honey],
      [0.41, 0.914, 0xffc182],
      [0.388, 0.831, umber],
    ]);
    for (const side of both) board(x, 0.199, z + side * (d * 0.45), w * 0.914, 0.056, 0.071, 0xf3aa66);
    for (let i = 0; i < round(w * d * 15); i++) {
      const u = x + jitter(w * 0.389),
        v = z + jitter(d * 0.361);
      spray(u, 0.388, v, range(0.233, 0.389), 8);
      const h = range(0.541, 0.792);
      rod([u, 0.394, v], [u, h, v], 0.014, 0x53813a, 4);
      rose(u, h, v, range(0.102, 0.163), pick([...pinks, pale, linen]), range(0.42, 1.33));
    }
    garland(
      points(round(w * 8), (t) => [x + (t - 0.5) * w * 0.876, 0.389 + 0.048 * cos(12 * t), z + d * 0.47]),
      0.88,
    );
  }
  function drift(x, z, w, d, number, palette) {
    for (let i = 0; i < number; i++) {
      const a = range(0, tau),
        r = sqrt(random()),
        u = x + r * w * cos(a),
        v = z + r * d * sin(a);
      if (map.solid(round(u), round(v))) continue;
      at(u, v);
      if (i % 4 === 0) spray(u, 0.003, v, range(0.148, 0.25), 7);
      flower(u, v, pick(palette));
    }
  }
  // Brighter flower metatiles in the short grass mark drifts of yellow
  // primroses. Tuck their stems below the ankles of moving object events.
  function primroses(x, z) {
    at(x, z);
    for (let i = 0; i < 7; i++) {
      const a = 2.4 * i,
        u = x + 0.116 * sqrt(i) * cos(a),
        v = z + 0.111 * sqrt(i) * sin(a);
      spray(u, 0, v, 0.185);
      rose(u, 0.178 + jitter(0.037), v, 0.101, pick([pale, 0xffb32f, linen]), 1.154);
    }
  }
  function hedge(x, z, r) {
    at(x, z);
    roundel(x, 0.112, z, 0.53, 0.251, 0.434, 0x255544);
    for (let j = 0; j < 7; j++) {
      const a = 2.4 * j,
        l = 0.154 * sqrt(j);
      const u = x + l * cos(a),
        v = z + l * 0.826 * sin(a),
        h = r * range(0.523, 0.826) - 0.038 * j;
      const s = range(0.208, 0.314);
      roundel(u, h * 0.671, v, s, h * 0.567, s * 0.95, pick(greens), 7);
      for (let i = 0; i < 3; i++) {
        const b = a + i * 2.4;
        spray(u + s * 0.618 * cos(b), h * 0.918, v + s * 0.62 * sin(b), 0.214, 4);
      }
      if (j % 2 === 0) rose(u, h * 1.209, v + 0.039, range(0.099, 0.146), pick(pinks));
    }
  }
  // Sword leaves, three upright standards and three drooping falls.
  // The yellow throat follows the centre fold as the outer petals roll over.
  function iris(x, y, z, h, lean, phase, c) {
    at(x, z);
    const stem = (t) => [x + lean * t * t, y + h * t, z + 0.071 * sin(t * 2 + phase)];
    sweep(points(4, stem), [0.031, 0.027, 0.021, 0.018, 0.023], 0x408265, 5);
    for (let j = 0; j < 7; j++) {
      const a = phase + j * 2.4,
        t = j / 7;
      leaf(
        ...stem(0),
        a,
        h * (0.41 - 0.34 * t),
        h * (0.31 + 0.57 * t + 0.09 * sin(j * 4)),
        0.066 * h,
        j % 2 ? 0x33846b : 0x74ac54,
      );
    }
    const [u, v, w] = stem(1),
      r = 0.214 * h;
    const light = mix(c, 0xffddfa, 0.46),
      deep = mix(c, 0x3d245f, 0.51);
    for (let j = 0; j < 6; j++) {
      const a = phase + (j * PI) / 3,
        up = j % 2,
        dx = cos(a) * r,
        dz = sin(a) * r;
      const rows = up
        ? [
            [0.05, -0.18, 0.053],
            [0.32, 0.41, 0.32],
            [0.54, 0.94, 0.443],
            [0.37, 1.23, 0.207],
          ]
        : [
            [0.035, -0.161, 0.061],
            [0.575, 0.264, 0.285],
            [0.99, 0.064, 0.501],
            [1.091, -0.26, 0.438],
            [0.969, -0.441, 0.173],
          ];
      let last;
      for (const [k, [reach, rise, width]] of rows.entries()) {
        const first = cell.p.length / 3;
        for (const f of [-1, 0, 1]) {
          const d = reach + (up ? 0.114 : 0.052) * (1 - abs(f)),
            side = f * width + 0.06 * sin(j + k);
          let col = k === 0 ? deep : k === rows.length - 1 ? light : c;
          if (up && !f && k > 0) col = mix(light, chalk, 0.29);
          if (!up && !f && k === 1) col = brass;
          vertex(
            u + dx * d - dz * side,
            v + r * (rise + (f ? 0.074 * f : 0.185)),
            w + dz * d + dx * side,
            col,
            f === 1 ? 0.91 : 1.12,
          );
        }
        if (k) for (let i = 0; i < 2; i++) quad(last + i, first + i, first + i + 1, last + i + 1);
        last = first;
      }
    }
    roundel(u, v + 0.045 * h, w, 0.048 * h, 0.093 * h, 0.048 * h, pale, 5);
  }
  function gardens() {
    fence(3.834, 12.016, 7.28, 12.016);
    fence(10.015, 1.924, 10.015, 4.17);
    planter(-0.019, 15.525, 0.733, 1.827);
    for (let x = 15; x <= 17; x++) planter(x, 18, 0.959, 0.714);

    // Tallest sprays sit inside the fence ends. Leave the garden sign
    // and the walk between the cottages clear.
    iris(4.21, 0, 11.86, 1.18, -0.19, 0.34, 0x7952bb);
    iris(4.41, 0, 11.91, 0.86, 0.16, 1.2, 0x9a79d7);
    iris(6.18, 0, 12.14, 0.94, 0.055, 2.1, 0x6f5fbe);
    iris(9.85, 0, 3.88, 1.16, -0.116, 0.88, 0x6550ad);
    iris(10.16, 0, 4.13, 0.86, 0.12, 1.85, 0x9966bd);
    iris(10.14, 0, 3.37, 0.95, 0.123, 0.13, 0xb084ce);
    iris(15.76, 0.38, 17.91, 0.97, -0.2, 1.52, 0x7057bc);
    iris(16.03, 0.38, 17.97, 0.78, 0.131, 0.38, 0x9772d2);
    iris(17.24, 0.38, 18.04, 0.85, 0.091, 2.19, 0x6951aa);

    for (let z = 0; z < map.height; z++)
      for (let x = 0; x < map.width; x++) {
        const t = map.tile(x, z);
        if (t === 0x205) drift(x, z, 0.516, 0.434, 12, [0xfff4c7, pale, 0xffd7ad, silk]);
        if (t >= 0x211 && t <= 0x216) primroses(x, z);
        if (t === 0xc7 || t === 0x2c9) hedge(x, z, range(0.587, 0.889));
      }
    hedge(6, 3, 0.733);
    for (const [x, z, s] of [
      [-1.23, 3.328, 1.146],
      [-0.657, 5.639, 0.701],
      [-0.439, 7.389, 0.483],
      [-2.79, 9.51, 0.907],
      [-2.533, 12.26, 0.813],
      [-2.227, 14.704, 0.803],
      [-1.92, 17.284, 0.692],
      [-0.212, 18.668, 0.654],
      [1.939, 19.702, 0.808],
      [4.449, 21.348, 0.96],
      [6.474, 19.61, 0.636],
      [7.866, 18.778, 0.547],
      [9.952, 18.607, 0.661],
      [11.962, 19.64, 0.687],
      [14.534, 21.293, 0.788],
      [17.004, 21.046, 0.833],
      [19.134, 18.851, 0.656],
      [19.098, 3.289, 0.49],
      [-3.371, 6.95, 1.037],
      [-2.947, 20.969, 0.994],
    ])
      tree(x, z, s);
    // Run a second, loose line of low bushes along the closed map edges.
    // The east flank is open for the transition to Route 117.
    for (let x = 0; x <= 18; x += 0.873) hedge(x, 20.132 + jitter(0.149), range(0.73, 1.04));
    for (let z = 8.77; z < 18; z += 0.827) hedge(-1 + jitter(0.072), z, range(0.734, 1.228));
    const beds = [
      [1.887, 9.536, 1.38, 0.376, 39],
      [4.49, 10.712, 1.418, 0.649, 58],
      [6.646, 4.492, 0.653, 0.562, 22],
      [6.466, 7.516, 1.012, 0.326, 18],
      [10.125, 5.055, 0.87, 0.414, 26],
      [10.281, 6.805, 0.956, 0.363, 23],
      [14.447, 4.572, 0.711, 0.481, 23],
      [18.71, 5.763, 0.539, 1.461, 47],
      [18.17, 10.317, 1.179, 0.568, 32],
      [15.287, 11.546, 0.375, 1.389, 23],
      [5.534, 13.472, 1.473, 0.488, 42],
      [2.089, 17.516, 1.12, 0.584, 32],
      [8.123, 16.839, 1.121, 0.42, 29],
      [12.633, 17.501, 0.861, 0.544, 32],
      [17.576, 17.175, 1.028, 0.429, 31],
    ];
    for (const [j, bed] of beds.entries())
      drift(...bed, j % 2 ? [linen, pale, 0xffb743] : [0xfff5d4, 0xff9589, 0xfa5978]);
    // Loose runs of pale brick and chips in the more heavily worn bends.
    for (const [x, z, w, d] of [
      [3.694, 8.38, 0.678, 0.221],
      [5.62, 8.972, 0.936, 0.241],
      [8.193, 8.397, 0.593, 0.632],
      [10.464, 7.872, 1.129, 0.271],
      [11.719, 8.556, 0.636, 0.218],
      [12.177, 5.484, 0.296, 0.934],
      [15.096, 7.714, 0.633, 0.243],
      [16.308, 5.303, 0.316, 0.684],
      [13.524, 10.389, 0.329, 0.771],
      [13.843, 12.808, 0.261, 0.883],
      [12.922, 14.69, 0.432, 0.345],
      [11.478, 15.414, 0.674, 0.267],
    ]) {
      at(x, z, true);
      const stones = [];
      for (let k = 0; k < 32; k++) {
        const a = tau * random(),
          len = sqrt(random());
        const u = x + len * w * cos(a),
          v = z + len * d * sin(a);
        const r = range(0.029, 0.17) * (1.17 - 0.66 * len);
        if (stones.some(([px, pz, s]) => hypot(px - u, 1.35 * (pz - v)) < s + r)) continue;
        stones.push([u, v, r]);
        pebble(u, v, r, r * range(0.52, 0.89), pick(paving), 0.014 + 0.094 * r);
      }
    }
    // Windfall from the roses, small enough to leave the trail legible.
    for (const [x, z] of [
      [3, 8.31],
      [8.383, 4.4],
      [13.643, 7.403],
      [13.822, 12.931],
      [10.027, 15.208],
      [4.726, 15.938],
      [16.973, 16.111],
      [1.423, 15.561],
    ]) {
      at(x, z, true);
      for (let j = 0; j < 32; j++) {
        const u = x + jitter(1.07),
          v = z + 0.214 * sin(u * 4) + jitter(0.432);
        const a = range(0, tau),
          r = range(0.029, 0.073),
          col = pick([silk, 0xffb894, 0xffdbbf, 0xe75966]);
        const i = vertex(u, 0.014, v, col, 0.68);
        for (const [p, q] of [
          [0.08, 0.43],
          [0.84, 0.58],
          [1, 0.058],
          [0.83, -0.44],
          [0.11, -0.286],
        ])
          vertex(
            u + r * (p * cos(a) - q * sin(a)),
            0.017 + 0.013 * p,
            v + r * (p * sin(a) + q * cos(a)),
            col,
          );
        cap(i, 6, false);
      }
    }
  }

  for (const door of map.warps) {
    if (door.to === "24.4") tunnel(door);
    else {
      buildings.push([door.x, door.z]);
      if (door.to === "6.0") tent(door);
      else if (door.to === "6.3" || door.to === "6.4") shop(door);
      else cottage(door);
    }
  }
  for (const sign of map.signs) if (map.tile(sign.x, sign.z) === 3) marker(sign);
  paths();
  pavingRose(13.769, 8.113);
  gardens();
  finish();
}
