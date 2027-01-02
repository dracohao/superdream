// Route 105 • The western reefs, Island Cave and the long sound off Dewford.
export const name = "Route 105";
// The Iron on the southern spit (5) belongs to the live item renderer.
export const actors = { 1: 3, 2: 3, 3: 1, 4: 7, 6: 2, 7: 8, 8: 2 };

// Water, beach and banks are drawn by shoreline.mjs.
export const shore = { kind: "beach", bank: () => () => false };

export default function route105(brush) {
  const { T, root, map, random } = brush;
  const { PI, sin, cos, abs, min, max, sqrt, hypot, floor, round } = Math;
  const tau = PI * 2,
    smooth = T.MathUtils.smoothstep;
  const range = (a, b) => a + random() * (b - a);
  const jitter = (a) => range(-a, a);
  const pick = (a) => a[floor(random() * a.length)];
  const pigments = new Map();
  function color(c) {
    if (c.isColor) return c;
    if (!pigments.has(c)) pigments.set(c, new T.Color(c));
    return pigments.get(c);
  }
  const mix = (a, b, t) => color(a).clone().lerp(color(b), t);

  // Keep the compiler's spatial culling, including on the open sea.
  const cells = new Map();
  const key = (x, z) => floor((x + 0.5) / 5) + 32 * floor((z + 0.5) / 5);
  let cell;
  function at(x, z) {
    const k = key(x, z);
    if (!cells.has(k)) cells.set(k, { p: [], c: [], i: [], tops: [] });
    cell = cells.get(k);
  }
  function point(x, y, z, c, light = 1) {
    const { r, g, b } = color(c);
    cell.c.push(r * light, g * light, b * light);
    return cell.p.push(x, y, z) / 3 - 1;
  }
  const quad = (a, b, c, d) => cell.i.push(a, b, c, a, c, d);
  function stitch(a, b, n) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      quad(a + i, b + i, b + j, a + j);
    }
  }
  function seal(a, n, center) {
    for (let j = 0; j < n; j++) cell.i.push(a + j, center, a + ((j + 1) % n));
  }
  const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  function flush(label) {
    for (const { p, c, i, tops } of cells.values()) {
      if (!i.length) continue;
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
      g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
      g.setIndex(i);
      g.computeVertexNormals();
      // Long triangles between the ledges share the weathered plateau's
      // upward normal. Keep the cut faces and stone ribs sharply lit.
      for (const a of tops) g.attributes.normal.setXYZ(a, 0, 1, 0);
      const mesh = new T.Mesh(g, material);
      mesh.name = label;
      mesh.castShadow = mesh.receiveShadow = true;
      root.add(mesh);
    }
    cells.clear();
  }

  // On this tileset most of the light beach edging is still ocean. Trace the
  // *land* side of that edge, including the small recesses between the palms.
  const dry = new Set([0x11c, 0x124, 0x13d, 0x13e, 0x239, 0x23a, 0x243, 0xa7]);
  const sand = (x, z) =>
    dry.has(map.tile(x, z)) || (z >= 18 && z <= 20 && x >= 7 && x <= 11 && map.solid(x, z));
  const reef = [0x150, 0x152, 0x175];
  const rocks = [];
  const grove = [];
  for (let z = 0; z < map.height; z++)
    for (let x = 0; x < map.width; x++) {
      const t = map.tile(x, z);
      if (reef.includes(t)) rocks.push([x + 0.5, z + 0.5, t === 0x175]);
      if (t === 0x243 || t === 0x23a) grove.push([x, z, t === 0x23a]);
    }
  const ridge = (x, z) => {
    if (x < 29 || x >= map.width || z < 0 || z >= map.height) return false;
    const t = map.tile(x, z);
    // The 0x071 tiles are the enclosed mountain tops inside the cliff rim.
    return (
      t === 0x71 ||
      (map.solid(x, z) &&
        (t < 0x150 || (t >= 0x172 && t <= 0x174) || (t >= 0x17a && t <= 0x17c) || t >= 0x182))
    );
  };

  // Clockwise boundary loops. Cut corners twice so the tide curls around
  // points of land instead of tracing individual tile steps.
  function outlines(inside) {
    const next = new Map(),
      loops = [];
    function edge(a, b) {
      if (!next.has(a)) next.set(a, []);
      next.get(a).push(b);
    }
    for (let z = 0; z < map.height; z++)
      for (let x = 0; x < map.width; x++) {
        if (!inside(x, z)) continue;
        const k = x + 64 * z;
        if (!inside(x, z - 1)) edge(k, k + 1);
        if (!inside(x + 1, z)) edge(k + 1, k + 65);
        if (!inside(x, z + 1)) edge(k + 65, k + 64);
        if (!inside(x - 1, z)) edge(k + 64, k);
      }
    while (next.size) {
      const first = next.keys().next().value;
      let k = first,
        line = [],
        step = 0;
      do {
        line.push([(k % 64) - 0.5, floor(k / 64) - 0.5]);
        // Two of the eastern spurs touch only at a corner. Turn right there
        // to keep each rim on its own side of the water.
        const choices = next.get(k);
        const right = abs(step) === 1 ? step * 64 : -step / 64;
        const to = choices.splice(max(0, choices.indexOf(k + right)), 1)[0];
        if (!choices.length) next.delete(k);
        step = to - k;
        k = to;
      } while (k !== first);
      for (let pass = 0; pass < 2; pass++) {
        line = line.flatMap(([x, z], j) => {
          const [u, v] = line[(j + 1) % line.length];
          return [
            [0.75 * x + 0.25 * u, 0.75 * z + 0.25 * v],
            [0.25 * x + 0.75 * u, 0.25 * z + 0.75 * v],
          ];
        });
      }
      loops.push(
        line.map(([x, z], j) => {
          const [u, v] = line[(j + 1) % line.length],
            [a, b] = line[(j + line.length - 1) % line.length];
          const len = hypot(u - a, v - b),
            nx = (v - b) / len,
            nz = (a - u) / len;
          const r = 0.047 * sin(4.2 * x + 3.7 * z) + 0.032 * cos(7.8 * x - 5.3 * z);
          return { x: x + r * nx, z: z + r * nz, nx, nz };
        }),
      );
    }
    return loops;
  }
  const beaches = outlines(sand),
    cliffs = outlines(ridge);

  // A depth field shared by the bottom pigment, the curl of the swash and
  // the refracted light. Cull distant edges before sampling each patch.
  const bins = new Map();
  function register(x, z, r, kind, feature) {
    for (let u = floor((x - r + 0.5) / 5); u <= floor((x + r + 0.5) / 5); u++)
      for (let v = floor((z - r + 0.5) / 5); v <= floor((z + r + 0.5) / 5); v++) {
        const k = u + v * 32;
        if (!bins.has(k)) bins.set(k, { beach: [], stone: [], palm: [] });
        bins.get(k)[kind].push(feature);
      }
  }
  for (const coast of beaches) for (const p of coast) register(p.x, p.z, 3.6, "beach", p);
  for (const coast of cliffs) for (const p of coast) register(p.x, p.z, 4, "stone", [p.x, p.z]);
  for (const r of rocks) register(r[0], r[1], 5, "stone", r);
  for (const t of grove) register(t[0], t[1], 1.6, "palm", t);
  function depths(x, z) {
    const bin = bins.get(key(x, z));
    let beach = 4,
      rock = 5,
      shade = 2;
    if (bin) {
      let nearest = 16,
        side = 1;
      for (const p of bin.beach) {
        const dx = x - p.x,
          dz = z - p.z,
          d = dx * dx + dz * dz;
        if (d < nearest) {
          nearest = d;
          side = dx * p.nx + dz * p.nz;
        }
      }
      beach = nearest < 0.1 ? side : sqrt(nearest) * (side < 0 ? -1 : 1);
      for (const r of bin.stone) {
        const dx = x - r[0],
          dz = z - r[1],
          d = dx * dx + dz * dz;
        if (d < (rock + 1) ** 2) rock = min(rock, sqrt(d) - (r.length === 3 ? 0.88 : 0));
      }
      for (const [u, v] of bin.palm) shade = min(shade, hypot(x - u, z - v));
    }
    return { beach, rock, shade };
  }
  const wave = (x, z) =>
    0.47 * sin(x * 2 + sin(z * 2.2) + z * 0.7) + 0.34 * cos(z * 4.1 + x * 0.82) + 0.19 * sin(z * 10 + x * 2);
  function north(x) {
    // Match the last cross-section of Briney's cove in Route 104.
    const w = wave(x, 79.5);
    const shelf = min(hypot(max(0, x - 31), 2.62 + max(0, 31 - x) * 0.23) - 0.065 * w, abs(x - 6.1));
    return mix(0x2056a0, 0x269bc4, smooth(x * 0.41 + w + 0.5 * sin(79.5 * 0.76), -2, 6.8))
      .lerp(color(0x36c3c1), 1 - smooth(shelf + w * 0.4, 0.27, 4))
      .multiplyScalar(1 + 0.108 * w);
  }
  function pigment(x, z, { beach, rock, shade }) {
    const w = wave(x, z);
    const bend = x - 21.4 + 1.68 * sin(z * 0.23) + 0.94 * cos(z * 0.48 + x * 0.17);
    const swell =
      sin(x * 0.54 + sin(z * 0.54) + w * 0.6) +
      0.67 * cos(z * 0.72 + x * 0.39) +
      0.42 * cos(z * 2.2 + x * 0.72);
    const depth = abs(bend) + 1.2 * swell;
    const c = mix(0x2054a2, 0x209dce, smooth(depth, -2, 7));
    c.lerp(color(0x1974b7), smooth(depth, 8, 14) * 0.71);
    c.lerp(color(0x24bec8), 1 - smooth(min(rock, beach) + 0.39 * swell, 0.58, 4));
    c.lerp(color(0x55dccc), 1 - smooth(rock + 0.17 * w, 0.14, 1.59));
    c.lerp(color(0x176389), 1 - smooth(rock, -0.12, 0.47));
    c.lerp(color(0xa3ecd0), 1 - smooth(beach + 0.22 * w, 0.01, 1.57));
    c.lerp(color(0xe6aa70), 1 - smooth(beach, -0.18, 0.12));
    c.lerp(color(0xffdb92), 1 - smooth(beach + 0.091 * w, -0.8, -0.15));
    c.lerp(color(0xa35d45), 0.53 * (1 - smooth(shade, 0.11, 1.03)));
    const cave = hypot(max(0, abs(x - 9) - 1.97), max(0, z - 20.07, 18 - z));
    c.lerp(color(0x754850), 0.78 * (1 - smooth(cave, 0.1, 0.98)));
    c.multiplyScalar(1 + 0.09 * w + 0.046 * swell);
    if (z < 2 && x < 31) c.lerp(north(x), 1 - smooth(z, -0.5, 1.94));
    return c;
  }

  // Flat, tapered touches of reflected sky, plus long crests with a painted
  // underside. All open water detail fits below the vessel's gunwale.
  function fleck(x, y, z, w, d, c, angle = 0) {
    const u = cos(angle),
      v = sin(angle);
    const a = point(x - u * w, y, z - v * w, c, 0.79);
    point(x - v * d, y, z + u * d, c);
    point(x + u * w, y, z + v * w, c, 0.9);
    point(x + v * d, y, z - u * d, c);
    quad(a, a + 1, a + 2, a + 3);
  }
  function stroke(x, y, z, angle, len, bow, width, c, edge, n = 5) {
    const u = cos(angle),
      v = sin(angle);
    for (let j = 0; j <= n; j++) {
      const t = j / n,
        r = sin(PI * t),
        a = (t - 0.5) * len;
      const b = bow * r + 0.09 * bow * sin(t * PI * 3),
        w = max(0.002, width * r);
      const j0 = point(x + u * a - v * (b - w), y, z + v * a + u * (b - w), edge);
      point(x + u * a - v * (b + w), y + w * 0.08, z + v * a + u * (b + w), c);
      if (j) quad(j0 - 2, j0 - 1, j0 + 1, j0);
    }
  }
  // Tide-worn stones. The same fractures run through every layer, with
  // a dark undercut, bands of salt and a sun-bleached slant to the crown.
  const slate = [0x1b445e, 0x304d69, 0x527388, 0x91adac, 0x617f92, 0xb9c9b6];
  const ochre = [0x294b5a, 0x653e4b, 0xa3604c, 0xe59361, 0xb97150, 0xf9bf7e];
  const basalt = [0x243e56, 0x583f50, 0x86554f, 0xc38969, 0x995e4d, 0xe3a671];
  function crag(x, y, z, w, h, d, palette, n = 10, pool = false) {
    const phase = range(0, tau),
      lean = jitter(0.24),
      tilt = pool ? 0 : jitter(0.19);
    const taper = pool ? 0.74 : range(0.24, 0.68),
      crown = range(0.87, 1.13);
    const shape = [];
    for (let i = 0; i < n; i++) {
      const a = phase + (tau * (i + jitter(0.17))) / n,
        r = range(0.8, 1.12);
      shape.push([r * cos(a), r * sin(a), jitter(0.092), range(0.69, 1.08)]);
    }
    let start;
    const belt = range(0.33, 0.56),
      belly = range(0.77, 0.93);
    for (const [k, s, l] of [
      [0, 1, 0],
      [0.145, 0.96, 1],
      [belt, belly, 2],
      [belt + 0.047, belly - 0.065, 3],
      [belt + 0.061, belly - 0.129, 1],
      [belt + 0.085, belly - 0.082, 2],
      [0.82, (belly + taper) * 0.52, 4],
      [0.942, taper, 5],
    ]) {
      start = cell.p.length / 3;
      for (const [u, v, q, t] of shape) {
        const rise = k * (crown + u * tilt) + q * min(1, k * 4);
        point(
          x + w * (u * s + lean * k),
          y + h * rise,
          z + d * (v * s + 0.089 * k),
          palette[l],
          t * (0.94 + 0.1 * sin(12 * u + phase)),
        );
      }
      if (k) stitch(start - n, start, n);
    }
    const a = x + w * lean,
      b = z + 0.089 * d,
      top = y + h * crown;
    if (pool) {
      // Salt pans are scooped into the softer side, off centre from the
      // bevel. The outer lip keeps its silhouette while the basin narrows.
      const sx = w * (0.89 + 0.16 * cos(phase)),
        sz = d * (0.79 + 0.22 * sin(phase));
      const px = a - 0.19 * lean,
        pz = b + 0.045 * cos(phase);
      for (const [r, k, c] of [
        [0.51, 0.94, 0x97ad99],
        [0.41, 0.83, 0x34596c],
        [0.39, 0.817, 0x46c4bf],
      ]) {
        for (const [u, v] of shape) point(px + sx * u * r, y + h * k * crown, pz + sz * v * r, c);
        stitch(start, start + n, n);
        start += n;
      }
      seal(start, n, point(px, y + h * 0.827 * crown, pz, 0x22839a));
      fleck(px, y + h * 0.84 * crown, pz, sx * 0.184, 0.027, 0xc8fff5);
    } else seal(start, n, point(a, top, b, palette[5]));
    return [a, top, b];
  }
  function pebble(x, y, z, w, h, d, c, n = 6) {
    const a = cell.p.length / 3,
      t = range(0, tau);
    for (const [k, r] of [
      [0, 1],
      [0.72, 0.76],
    ]) {
      for (let i = 0; i < n; i++) {
        const b = t + (tau * i) / n,
          s = r * range(0.88, 1.12);
        point(x + w * (s * cos(b) + 0.16 * k), y + h * k, z + d * s * sin(b), c, 0.51 + 0.58 * k);
      }
    }
    stitch(a, a + n, n);
    seal(a + n, n, point(x + w * 0.14, y + h, z, c, 1.11));
  }
  const headlands = [];
  for (const [x, z, tall] of rocks) {
    at(x, z);
    const seam = z < 1 || z > 78;
    const w = range(0.83, 0.956),
      d = range(0.76, 0.93) * (seam ? 0.84 : 1);
    const h = tall ? range(0.96, 1.48) : range(0.4, 0.81);
    const c = tall ? (random() < 0.6 ? ochre : basalt) : slate;
    const pool = !tall && random() < 0.27;
    const crown = crag(x, -0.031, z, w, h, d, c, 10, pool);
    if (!pool && random() < (tall ? 0.41 : 0.24)) headlands.push([...crown, tall ? 0.31 : 0.22]);
    const a = range(0, tau);
    for (let j = 0; j < 5; j++) {
      const t = a + j * 1.27,
        u = x + 0.78 * w * cos(t),
        v = z + 0.84 * d * sin(t);
      const r = range(0.134, 0.296);
      if (j === 0 || (j === 1 && random() < 0.57)) crag(u, 0, v, 0.39, h * range(0.49, 0.86), 0.35, c, 7);
      else pebble(u, 0.014, v, r, r * range(0.72, 1.53), r * 0.83, c[j === 1 ? 1 : 2]);
    }
    // White barnacles and little pools of salt left on the low reefs.
    if (!tall && random() < 0.57) {
      const t = a + 1.27;
      for (let j = 0; j < 5; j++) {
        const u = x + cos(t + j * 0.11) * w * 0.8,
          v = z + sin(t + j * 0.11) * d * 0.8;
        pebble(u, 0.049, v, 0.071, 0.087, 0.067, pick([0xffe0a7, 0xcfd9cb, 0x83b3ac]), 5);
      }
    }
  }

  // Keep the tall wall continuous around both sides of the eastern ridge.
  // Scalloped shelves have a second, higher spine along the broad sections.
  // Descend towards the north-facing toes of the cliffs so the pilot
  // remains visible when passing just behind them.
  const toes = [
    [31.5, 6.5],
    [33.6, 14.5],
    [33.5, 21.5],
    [31.4, 26.5],
    [30.5, 35.5],
    [32.6, 52.5],
    [31.6, 59.5],
  ];
  function height(x, z) {
    let h =
      z < 7 && x > 32
        ? 1.48
        : 1.96 + 0.36 * sin(z * 0.7) + 0.23 * cos(x * 2.4 + z * 0.73) + 0.18 * sin(z * 2.67 - x * 0.62);
    for (const [u, v] of toes) {
      const d = hypot(max(0, abs(x - u) - 1.06), z - v);
      h = min(h, 1.04 + 0.78 * d);
    }
    return h;
  }

  // Long, narrow caps can span several visibility buckets. Bisect their
  // long edges before batching, retaining the exact boundary vertices.
  function lid(a, b, c) {
    const len = (p, q) => (p[0] - q[0]) ** 2 + (p[2] - q[2]) ** 2;
    const ab = len(a, b),
      bc = len(b, c),
      ca = len(c, a);
    if (max(ab, bc, ca) > 16) {
      if (bc > ab && bc >= ca) return lid(b, c, a);
      if (ca > ab && ca > bc) return lid(c, a, b);
      const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, a[3], (a[4] + b[4]) / 2];
      lid(a, mid, c);
      lid(mid, b, c);
      return;
    }
    at((a[0] + b[0] + c[0]) / 3, (a[2] + b[2] + c[2]) / 3);
    const p = point(...a),
      q = point(...b),
      r = point(...c);
    cell.i.push(p, q, r);
    cell.tops.push(p, q, r);
  }
  for (const coast of cliffs) {
    const n = coast.length;
    const rim = coast.map(({ x, z, nx, nz }) => {
      const h = height(x, z),
        tilt = 0.09 * sin(z * 2.36 + x * 1.71);
      const split = 0.041 * cos(x * 6.7 - z * 5.7) + 0.054 * sin(x * 3.6 + z * 4.2);
      const col = range(0.78, 1.06);
      const line = [];
      for (const [rise, inset, c] of [
        [-0.04, 0.014, 0x214f66],
        [0.12, 0.142, 0x583846],
        [0.24, 0.08, 0x8b5150],
        [0.36, 0.092, 0xa56552],
        [0.39, 0.12, 0xe49364],
        [0.43, 0.23, 0x75414a],
        [0.63, 0.185, 0xaa644e],
        [0.76, 0.155, 0xb57455],
        [0.88, 0.21, 0xe09665],
        [0.97, 0.314, 0xf3b877],
        [1, 0.445, 0xf6cf8a],
      ]) {
        const s = inset + split * (1 - rise);
        const y = h * (rise + tilt * sin(PI * rise));
        line.push([x - nx * s, y, z - nz * s, c, col * (0.95 + 0.07 * cos(z + x * 4 + rise))]);
      }
      return line;
    });
    for (let j = 0; j < n; j++) {
      const { x, z, nx, nz } = coast[j];
      at(x, z);
      const a = rim[j],
        b = rim[(j + 1) % n];
      for (let k = 0; k < a.length; k++) {
        const i = point(...a[k]);
        point(...b[k]);
        if (k) quad(i - 2, i, i + 1, i - 1);
      }
      if (j % 6 === 0 && z > 0.33) {
        const w = range(0.34, 0.53),
          h = height(x, z) * range(0.34, 0.93);
        crag(x - 0.17 * nx, -0.038, z - 0.17 * nz, w, h, w * 0.89, random() < 0.5 ? ochre : basalt, 8);
      } else if (j % 3 === 0 && z > 0.21) {
        const r = range(0.13, 0.31);
        pebble(x + 0.08 * nx, 0.022, z + 0.08 * nz, r, r * 1.42, r * 0.85, 0x8f6056);
      }
    }
    const cap = rim.map((a) => a.at(-1));
    const faces = T.ShapeUtils.triangulateShape(
      cap.map(([x, , z]) => new T.Vector2(x, z)),
      [],
    );
    for (const [a, b, c] of faces) lid(cap[a], cap[c], cap[b]);
  }
  for (const [x, z, w, h, d] of [
    [31, 11.1, 1.19, 2.86, 2.38],
    [30.16, 15.23, 1.24, 2.52, 2.06],
    [33, 26.8, 1.31, 2.91, 2.29],
    [32.54, 30.23, 1.98, 3.27, 2.44],
    [33.05, 33.56, 1.88, 3.66, 2.79],
    [32.98, 36.22, 1.96, 3.26, 2.59],
    [32, 39.42, 1.85, 3.6, 2.78],
    [32.31, 42.5, 1.51, 2.83, 2.64],
    [31.52, 63.29, 1.67, 3.21, 2.14],
    [31.55, 65.91, 1.59, 3.05, 2.13],
    [31, 68.53, 1.24, 2.64, 2.12],
  ]) {
    at(x, z);
    const crown = crag(x, 0.21, z, w, h, d, ochre, 13);
    headlands.push([...crown, 0.72]);
  }

  // Folded, recurved leaves catch the warm key along the rib. The broad
  // palm fronds split into fingers and hang away from the ocean wind.
  const lime = 0xb8d745,
    jade = 0x278454,
    pine = 0x185950,
    fern = 0x68ac38;
  function leaf(x, y, z, a, len, lift, w, arch, c) {
    const u = cos(a),
      v = sin(a);
    const root = point(x, y, z, c, 0.32);
    const row = (t, width, k) => {
      const h = y + t * lift + arch * sin(t * PI),
        b = x + t * len * u,
        d = z + t * len * v;
      point(b + v * width, h - w * 0.38, d - u * width, c, k * 0.81);
      point(b, h, d, c, k * 1.16);
      point(b - v * width, h - w * 0.31, d + u * width, c, k);
    };
    row(0.38, w, 0.79);
    row(0.72, 0.73 * w, 1.04);
    const tip = point(x + u * len, y + lift, z + v * len, c, 1.23);
    cell.i.push(root, root + 2, root + 1, root, root + 3, root + 2);
    for (let j = root + 1; j <= root + 2; j++) quad(j, j + 1, j + 4, j + 3);
    cell.i.push(tip - 3, tip - 2, tip, tip - 2, tip - 1, tip);
  }
  function spray(x, y, z, s, count = 9) {
    const a = range(0, tau);
    for (let j = 0; j < count; j++) {
      const k = j / count,
        c = k < 0.4 ? pick([pine, jade]) : pick([fern, 0x8cc442, lime]);
      leaf(
        x,
        y,
        z,
        a + 2.4 * j,
        s * range(0.57, 1.04) * (1 - 0.43 * k),
        s * (k * 0.68 + 0.19),
        s * range(0.102, 0.22),
        s * range(0.16, 0.37),
        c,
      );
    }
  }
  function flowers(x, y, z, s) {
    const c = pick([0xff5b39, 0xffba27, 0xfff7d2, 0xff8062]);
    for (let j = 0; j < 4; j++) {
      const u = x + s * jitter(0.6),
        v = z + s * jitter(0.51),
        h = y + s * range(0.35, 0.7);
      const r = 0.18 * s;
      const stem = point(u - r * 0.13, y, v, 0x32693d);
      point(u + r * 0.13, y, v, 0x32693d);
      point(u, h, v, fern);
      cell.i.push(stem, stem + 1, stem + 2);
      for (let k = 0; k < 5; k++) {
        const a = (k * tau) / 5 + j;
        const p = point(u, h, v, 0xffac29);
        for (const f of [-0.65, 0, 0.65]) {
          const w = r * (f ? 0.63 : 1);
          point(u + cos(a + f) * w, h + r * (f ? 0.22 : 0.46), v + sin(a + f) * w, c, 1.21);
        }
        quad(p, p + 3, p + 2, p + 1);
      }
      pebble(u, h, v, r * 0.39, r * 0.53, r * 0.39, 0xffd044, 5);
    }
  }
  function shrub(x, y, z, s, bloom = false) {
    pebble(x, y, z, s, 0.77 * s, 0.89 * s, pine, 9);
    for (let j = 0; j < 9; j++) {
      const a = 2.4 * j,
        r = (1 - j * 0.096) * s * 0.73;
      const u = x + cos(a) * r,
        v = z + sin(a) * r,
        h = y + j * 0.066 * s;
      const size = s * range(0.37, 0.56);
      const c = mix(0x146854, 0x96c939, j * 0.11);
      pebble(u, h, v, size, size * 0.81, size * 0.91, c, 7);
      for (let i = 0; i < 3; i++) {
        leaf(
          u,
          h + 0.56 * size,
          v,
          a + jitter(1.7),
          size * 0.81,
          size * range(0.12, 0.42),
          0.25 * size,
          0.27 * size,
          mix(c, lime, range(0.08, 0.39)),
        );
      }
    }
    if (bloom) flowers(x + 0.13 * s, y + 0.66 * s, z + 0.45 * s, 0.58 * s);
  }
  function palm(x, y, z, h, span, lean) {
    at(x, z);
    const dx = lean * h,
      dz = jitter(0.105) * h;
    const stem = (t) => [x + dx * t * (1.53 - 0.53 * t), y + h * t, z + dz * t * t];
    let a;
    for (let i = 0; i <= 11; i++) {
      for (const lip of [0, 0.027]) {
        const t = i / 11 + lip,
          [u, b, v] = stem(t);
        const r = span * (0.11 - 0.055 * t + (i === 0 ? 0.048 : 0) + (lip ? 0.011 : 0));
        a = cell.p.length / 3;
        for (let j = 0; j < 8; j++) {
          const f = (tau * j) / 8;
          point(
            u + r * cos(f),
            b + 0.09 * r * sin(f),
            v + r * sin(f),
            lip ? 0xd59a52 : 0x815038,
            0.7 + t * 0.39,
          );
        }
        if (i || lip) stitch(a - 8, a, 8);
      }
    }
    const [u, b, v] = stem(1);
    for (let j = 0; j < 11; j++) {
      const t = j / 10,
        f = 2.4 * j + jitter(0.3),
        r = span * range(0.73, 1.08) * (1 - 0.34 * t);
      const c = mix(0x126f52, 0x9bc936, t),
        w = range(0.141, 0.203) * span;
      const arch = span * range(0.24, 0.47),
        rise = (t - 0.59) * 0.97 * span;
      const start = cell.p.length / 3;
      for (let i = 0; i <= 12; i++) {
        const q = i / 12,
          d = r * q,
          s = sin(PI * q);
        const xx = u + cos(f) * d - 0.16 * span * q * q,
          zz = v + sin(f) * d;
        const yy = b + s * arch + q * rise;
        const width = w * (0.055 + s ** 0.67);
        for (const side of [-1, 0, 1]) {
          const cut = side && (i + side + 2) % 3 === 0;
          const edge = width * side * (cut ? 0.36 : 1);
          const back = abs(edge) * 0.63;
          point(
            xx - sin(f) * edge + cos(f) * back,
            yy - abs(edge) * (0.63 + 0.56 * q),
            zz + cos(f) * edge + sin(f) * back,
            mix(c, lime, 0.32 * q),
            (side === 0 ? 1.27 : side < 0 ? 0.85 : 0.98) * (0.61 + 0.58 * q),
          );
        }
        if (i)
          for (let k = 0; k < 2; k++) {
            const p = start + 3 * i + k;
            quad(p - 3, p - 2, p + 1, p);
          }
      }
    }
    for (let i = 0; i < 5; i++) {
      const f = (i * tau) / 5;
      pebble(
        u + 0.117 * span * cos(f),
        b - 0.19 * span,
        v + 0.117 * span * sin(f),
        0.089 * span,
        0.146 * span,
        0.093 * span,
        i % 2 ? 0xc07e36 : 0x835032,
      );
    }
    spray(x, y, z, span * 0.36);
  }

  // The high headland below Petalburg Woods fades to a wind-pruned ridge.
  for (let j = 0; j < 9; j++) {
    for (let i = 0; i < 9; i++) {
      const x = 31 + i,
        z = j;
      if (!ridge(x, z)) continue;
      at(x, z);
      const h = height(x, z);
      const edge = !ridge(x - 1, z) || !ridge(x, z + 1) || !ridge(x + 1, z) || !ridge(x, z - 1);
      shrub(
        x + jitter(0.1),
        h - 0.32,
        z + jitter(0.11),
        edge ? range(0.44, 0.57) : range(0.72, 1.06),
        random() < 0.24,
      );
    }
  }
  for (const [x, z, s] of [
    [32.7, 0.69, 1.18],
    [35, 1.42, 1.67],
    [37.32, 0.4, 1.28],
    [39, 2.34, 1.47],
    [34.9, 3.7, 1.26],
    [37.16, 4.51, 1.44],
    [38.8, 6.6, 1.33],
  ]) {
    at(x, z);
    shrub(x, 1.75, z, s);
    shrub(x - 0.26, 1.75 + s * 0.47, z - 0.08, s * 0.76);
  }
  for (const coast of cliffs) {
    for (let j = 2; j < coast.length; j += 3) {
      const { x, z, nx, nz } = coast[j];
      if (z < 8 || sin(x * 0.83 + z * 1.6) + 0.57 * cos(z * 0.75) < -0.44) continue;
      at(x, z);
      const h = height(x, z),
        u = x - nx * 0.42,
        v = z - nz * 0.42;
      const r = range(0.33, 0.65) * (0.5 + 0.5 * smooth(h, 1.05, 1.85));
      pebble(u, h - 0.21, v, r, 0.288, r * 0.91, pick([0x729637, 0x5f8537, 0xafaa55]), 8);
      spray(u, h + 0.028, v, r, 7);
      if (j % 4 === 0) flowers(u, h + 0.09, v, r * 0.79);
    }
  }
  for (const [x, y, z, s] of headlands) {
    at(x, z);
    pebble(x, y - s * 0.32, z, s * 0.79, s * 0.4, s * 0.71, 0x66833b, 9);
    spray(x, y, z, s);
    if (s > 0.4) {
      shrub(x + 0.14, y - 0.17, z - 0.09, s * 0.74, true);
      spray(x - 0.32, y - 0.29, z + 0.4, s * 0.72);
    }
  }
  for (const [x, z, h, s, lean] of [
    [31.13, 11.32, 1.1, 1.1, -0.14],
    [33.03, 33.4, 1.67, 1.32, 0.23],
    [32.38, 39.2, 1.83, 1.27, -0.19],
    [31.5, 65.12, 1.82, 1.42, -0.24],
  ]) {
    palm(x, height(x, z) - 0.51, z, h + 1.72, s, lean);
  }

  // Each blocked coastal tree tile gets roots and a skirt. Group the taller
  // crowns so the beach patrol, the narrow western lane and the Iron stay visible.
  const palms = [
    [14, 43, 2.09, 1.04, -0.13],
    [15, 45, 2.93, 1.26, -0.09],
    [14, 47, 2.45, 1.12, -0.06],
    [13, 49, 2.15, 0.89, 0.37],
    [16, 49, 2.58, 1.07, -0.29],
    [14, 51, 3.14, 1.32, 0.07],
    [16, 51, 1.99, 0.93, -0.22],
    [13, 53, 2.5, 1.19, -0.13],
    [14, 55, 2.83, 1.31, 0.195],
    [4, 52, 2.68, 1.14, 0.08],
    [5, 53, 2.23, 0.92, 0.24],
    [5, 55, 1.96, 0.76, 0.06],
    [6, 57, 2.43, 1.04, 0.21],
    [5, 59, 1.62, 0.71, 0.12],
    [6, 72, 2.28, 1.18, -0.13],
    [7, 73, 2.07, 0.91, -0.19],
    [6, 75, 2.61, 1.14, -0.051],
    [7, 77, 2.06, 0.91, 0.07],
  ];
  for (const [x, z, short] of grove) {
    at(x, z);
    const s = short ? 0.49 : range(0.49, 0.65);
    shrub(x, 0.01, z, s, random() < 0.58);
    for (let j = 0; j < 5; j++) {
      const a = j * 2.4 + jitter(0.37),
        u = x + 0.47 * cos(a),
        v = z + 0.47 * sin(a);
      spray(u, 0.023, v, range(0.19, 0.35), 6);
      if (random() < 0.22) flowers(u, 0.064, v, 0.23);
    }
  }
  for (const [x, z, h, s, lean] of palms) palm(x, 0.016, z, h, s, lean);

  // Island Cave. Recess the back wall north of the actual warp and leave the
  // approach from the south clear. The six standing stones in the lagoon
  // are already accounted for by the taller reef tiles.
  const door = map.warps[0];
  function islandCave(x, z) {
    at(x, z - 1);
    // The sea has exposed a cooler seam under the honey-coloured cap.
    const schist = [0x233951, 0x354758, 0x52687a, 0xc1d3b7, 0x668d92, 0xb3c9b0];
    const granite = [0x24374b, 0x513e4d, 0x885451, 0xe39d6c, 0x9a6656, 0xefbb82];
    const crown = crag(x, 0, z - 1.56, 2.04, 2.89, 1.15, granite, 14);
    crag(x - 0.19, 0, z - 2.41, 1.36, 2.02, 1.01, basalt);
    shrub(crown[0], crown[1] - 0.29, crown[2], 0.56);
    for (const s of [-1, 1]) {
      const a = crag(x + s * 1.46, 0, z - 1.09, 1.06, s < 0 ? 2.52 : 2.82, 1.28, ochre);
      shrub(a[0], a[1] - 0.23, a[2], 0.55, true);
      crag(x + s * 1.97, 0, z - 0.47, 0.66, 1.76, 0.86, schist);
      crag(x + s * 1.6, 0, z - 0.08, 0.69, 1.4, 0.54, granite);
      shrub(x + s * 1.97, 0.056, z + 0.18, 0.51, true);
      for (let j = 0; j < 5; j++) {
        const u = x + s * range(1.04, 1.94),
          v = z + range(0.22, 0.47);
        const r = range(0.16, 0.31);
        pebble(u, 0.017, v, r, r * 0.92, r * 0.71, 0xb47758);
        spray(u, 0.08, v, r);
      }
    }

    // Broken vault. Profile from the left jamb around to the right jamb.
    const arch = [
      [-0.68, 0],
      [-0.71, 0.61],
      [-0.65, 1.46],
      [-0.47, 1.9],
      [-0.22, 2.16],
      [0.21, 2.16],
      [0.54, 1.84],
      [0.69, 1.4],
      [0.66, 0.56],
      [0.68, 0],
    ];
    const vault = arch.map(([u, v], i) => {
      const f = PI * max(0, min(1, (i - 2) / 5));
      return [u, v, -cos(f), sin(f)];
    });
    const center = point(x, 0.82, z - 0.29, 0x0b1528);
    for (let i = 0; i < vault.length; i++) {
      const [u, v] = vault[i];
      const p = point(x + u, v, z - 0.29, v > 0.1 ? 0x17172e : 0x373244);
      if (i) cell.i.push(center, p, p - 1);
    }
    cell.i.push(center, center + 1, center + vault.length);
    // Share the cut at each joint. Chamfer back into the seam on both
    // stones so daylight cannot leak through the sides of the vault.
    const cuts = vault.slice(1).map(() => [range(0.37, 0.57), range(0.32, 0.45)]);
    cuts.push(cuts[0]);
    for (let i = 0; i < vault.length - 1; i++) {
      const [u, v, a, b] = vault[i],
        [w, h, d, e] = vault[i + 1];
      let prev;
      for (const f of [0, 0.065, 0.935, 1]) {
        const bevel = f === 0 || f === 1;
        const [k, t] = cuts[i].map((m, j) => m + (cuts[i + 1][j] - m) * f);
        const front = t - (bevel ? 0.05 : 0);
        const start = cell.p.length / 3;
        for (const [r, depth, c] of [
          [0, -0.29, 0x13142c],
          [0, 0.07, 0x35283b],
          [0.074, 0.19, 0x634451],
          [0.13, front, 0xda935e],
          [k - 0.06, front - 0.019, 0xffce87],
          [k, front - 0.055, 0xf2b375],
          [k + 0.13, 0.13, 0xbd7956],
          [k + 0.23, -0.89, 0x774b45],
        ]) {
          point(
            x + u + (w - u) * f + (a + (d - a) * f) * r,
            v + (h - v) * f + (b + (e - b) * f) * r,
            z + depth,
            c,
            bevel ? 0.45 : 0.97,
          );
        }
        if (prev !== undefined)
          for (let j = 0; j < 7; j++) quad(prev + j, start + j, start + j + 1, prev + j + 1);
        prev = start;
      }
    }
    // The lintel bridges the arch stones. A cross of amber inclusions
    // catches the light in seven shallow sockets in its salt-blue face.
    function inset(x0, y0, z0, w, h, depth, c, n) {
      const p = cell.p.length / 3;
      for (const r of [1, 0.78])
        for (let j = 0; j < n; j++) {
          const a = (j * tau) / n + PI * 0.5;
          point(x0 + w * r * cos(a), y0 + h * r * sin(a), z0 + (r === 1 ? 0 : depth), c, r === 1 ? 0.58 : 1);
        }
      for (let j = 0; j < n; j++) {
        const a = p + j,
          b = p + ((j + 1) % n);
        quad(a, b, b + n, a + n);
        if (j >= 2) cell.i.push(p + n, a + n - 1, a + n);
      }
    }
    crag(x, 2.38, z - 0.45, 1.38, 0.84, 0.81, schist, 11);
    inset(x, 2.79, z + 0.31, 0.824, 0.577, 0.142, 0xd48b49, 8);
    inset(x, 2.79, z + 0.452, 0.68, 0.475, 0.053, 0x245566, 8);
    for (const [u, v] of [
      [-2, 0],
      [-1, 0],
      [0, 0],
      [1, 0],
      [2, 0],
      [0, -1],
      [0, 1],
    ]) {
      const j = x + u * 0.183,
        h = 2.79 + v * 0.193;
      inset(j, h, z + 0.501, 0.086, 0.094, 0.019, 0x2b3446, 9);
      inset(j, h, z + 0.522, 0.06, 0.066, 0.018, 0xffcc53, 9);
    }
    for (const s of [-1, 1]) {
      spray(x + s * 0.94, 2.39, z - 0.06, 0.38);
      spray(x + s * 1.71, 1.26, z + 0.07, 0.37);
      // Samphire spills over the shoulders, longer on the sheltered side.
      // Run the stem back into the stone behind the rosette.
      const stem = (t) => [
        x + s * (0.93 + 0.54 * t + 0.06 * sin(7 * t)),
        2.51 - t * (s < 0 ? 0.76 : 1.13),
        z - 0.16 + 0.68 * min(1, t * 4) + 0.06 * sin(5 * t),
      ];
      for (let i = 0; i <= 8; i++) {
        const [u, h, v] = stem(i / 8);
        const p = point(u - 0.026, h, v, pine);
        point(u + 0.026, h, v, fern);
        if (i) quad(p - 2, p, p + 1, p - 1);
        const dir = i % 2 ? s : -s;
        leaf(
          u,
          h,
          v,
          1.57 - dir * 1.07,
          0.31 - 0.014 * i,
          -0.23 - i * 0.012,
          0.105,
          0.098,
          i % 3 === 0 ? fern : jade,
        );
      }
    }
    for (let i = 0; i < 3; i++) {
      const u = z - 0.29 + i * 0.26;
      const a = point(x - 0.75, 0.037, u, 0x3f3544);
      point(x - 0.75, 0.037, u + 0.26, 0x785453);
      point(x + 0.75, 0.037, u + 0.26, 0x735053);
      point(x + 0.75, 0.037, u, 0x42354b);
      quad(a, a + 1, a + 2, a + 3);
    }
    for (let i = -2; i <= 2; i++) {
      pebble(x + i * 0.29, 0.034, z + 0.496, 0.173, 0.039, 0.16, 0xc39069);
    }
  }
  islandCave(door.x, door.z);

  // Small details at foot scale. Cast shells have a fluted lip and a
  // warm shadow beneath it. The two background events are buried treasure.
  function shell(x, z, r, t) {
    const c = pick([0xfff6cc, 0xf9b698, 0xffe4a9]);
    fleck(x + 0.41 * r * cos(t), 0.038, z + 0.41 * r * sin(t), r * 0.73, r * 0.69, 0xd89266, t);
    const p = point(x, 0.043, z, 0xde805a);
    for (let j = 0; j <= 12; j++) {
      const angle = t + (j - 6) * 0.17,
        w = r * (1 - abs(j - 6) * 0.036);
      const u = cos(angle) * w,
        v = sin(angle) * w;
      point(x + u * 0.62, 0.045 + r * (j % 2 ? 0.19 : 0.33), z + 0.62 * v, c, j % 2 ? 0.75 : 1);
      const b = point(x + u, 0.044 + r * 0.08, z + v * jitter(0.024) + v, 0xfff4cb);
      if (j) {
        cell.i.push(p, b - 1, b - 3);
        quad(b - 3, b - 1, b, b - 2);
      }
    }
  }
  function star(x, z, r, t) {
    const c = pick([0xff7740, 0xef6242, 0xf49245]);
    for (let j = 0; j < 5; j++) {
      const a = t + (j * tau) / 5,
        u = r * cos(a),
        v = r * sin(a);
      fleck(x + 0.36 * u, 0.038, z + 0.41 * v, r * 0.59, 0.22 * r, 0xcf8260, a);
      leaf(x, 0.047, z, a, r, 0.003, r * 0.19, r * 0.13, c);
      pebble(x + 0.33 * u, 0.046 + 0.11 * r, z + 0.33 * v, 0.058 * r, 0.035 * r, 0.058 * r, 0xffdc89, 5);
    }
    pebble(x, 0.044, z, r * 0.27, r * 0.18, r * 0.27, c);
  }
  for (let i = 0; i < map.height; i++)
    for (let j = 0; j < 19; j++) {
      if (!sand(j, i) || map.solid(j, i)) continue;
      at(j, i);
      for (let k = 0; k < 21; k++) {
        const x = j + jitter(0.49),
          z = i + jitter(0.49),
          d = depths(x, z);
        if (d.beach > -0.072 || (abs(x - door.x) < 0.79 && z < door.z + 0.69)) continue;
        const c = pick([0xf1ba76, 0xe8ab67, 0xffeab5, 0xf6c98e]);
        const s = range(0.022, 0.113);
        if (k % 5 === 0 && d.beach > -0.34) {
          pebble(x, 0.017, z, s, s * 0.37, s * 0.63, c, 5);
        } else fleck(x, 0.035, z, s, s * 0.32, c, jitter(0.37));
        if (k === 0 && d.beach < -0.22 && hypot(x - 8, z - 73) > 0.68) {
          if (random() < 0.23) star(x, z, range(0.11, 0.183), range(0, tau));
          else shell(x, z, range(0.096, 0.191), range(0, tau));
        }
      }
    }
  for (const [x, z] of [
    [15, 68],
    [5, 56],
  ]) {
    at(x, z);
    for (let i = 0; i < 4; i++) {
      const a = (i * tau) / 4 + 0.41;
      fleck(x + 0.21 * cos(a), 0.037, z + 0.21 * sin(a), 0.051, 0.024, 0xffedb8, a);
    }
  }

  // Patches of branching fire coral hide in the lee of the blue reefs.
  // Keep the tips inside the rock footprint and tint the roots with seawater.
  function coral(x, z, h, angle) {
    const c = pick([0xf07253, 0xec8d50, 0xe85e59]);
    const u = cos(angle),
      v = sin(angle);
    const knot = (side, rise, r) => {
      const p = cell.p.length / 3;
      for (let j = 0; j < 5; j++) {
        const a = (j * tau) / 5;
        point(
          x + h * (u * side + r * cos(a)),
          0.019 + h * rise,
          z + h * (v * side + r * sin(a)),
          mix(0x397078, c, smooth(rise, 0.01, 0.72)),
          0.82 + 0.26 * rise,
        );
      }
      return p;
    };
    for (let i = -2; i <= 2; i++) {
      const w = i * 0.23,
        k = range(0.82, 1.18) - 0.15 * abs(i);
      const a = knot(w * 0.37, 0, 0.15),
        b = knot(w, 0.41 * k, 0.125);
      const d = knot(1.29 * w, 0.89 * k, 0.107),
        e = knot(1.31 * w, k, 0.063);
      stitch(a, b, 5);
      stitch(b, d, 5);
      stitch(d, e, 5);
      seal(e, 5, point(x + u * w * h * 1.31, 0.019 + h * (k + 0.029), z + v * w * h * 1.31, 0xffd090));
    }
  }
  for (const [x, z, tall] of rocks) {
    if (tall || random() < 0.62 || z > 78) continue;
    at(x, z);
    const s = x < 22 ? 1 : -1;
    const u = x + s * 0.74,
      v = z + range(0.32, 0.68);
    coral(u, v, range(0.31, 0.57), range(0.74, 1.44) * s);
    for (let j = 0; j < 9; j++) {
      const a = j * 2.4,
        r = range(0.14, 0.29);
      leaf(
        u + jitter(0.18),
        0.012,
        v + jitter(0.08),
        a,
        r,
        r * range(0.31, 1.07),
        r * 0.18,
        0.09,
        pick([0x1b7380, 0x209585, 0x5db997]),
      );
    }
  }

  // Detached spalls make the submerged corners of each two-tile reef read
  // as impassable, even where the stack leans away from them.
  for (const [x, z, tall] of rocks) {
    at(x, z);
    for (const dx of [-1, 1])
      for (const dz of [-1, 1]) {
        const u = x + dx * range(0.48, 0.635),
          v = z + dz * range(0.48, 0.613);
        const r = range(0.22, 0.35),
          c = tall ? basalt : slate;
        pebble(u, 0.012, v, r, range(0.21, 0.43), r * 0.91, c[pick([1, 2, 4])], 7);
        if (random() < 0.38) {
          pebble(u + dx * 0.19, 0.019, v + dz * 0.14, 0.104, 0.119, 0.085, c[3]);
        }
      }
  }
  at(9, 18);
  for (const s of [-1, 1]) {
    crag(9 + s * 0.93, 0, 17.37, 0.63, 1.17, 0.63, s < 0 ? ochre : basalt, 8);
    crag(9 + s * 1.86, 0, 18.33, 0.5, 1.21, 0.72, basalt, 8);
  }

  // Ragged green lips and trailing seaside succulents grow out of cracks
  // in the wider ledges. Follow the changing outward normal of each wall.
  for (const coast of cliffs)
    for (let j = 1; j < coast.length; j += 4) {
      const { x, z, nx, nz } = coast[j],
        h = height(x, z);
      if (z < 8 || h < 1.68 || nz < -0.58) continue;
      at(x, z);
      const moss = sin(z * 1.76 + x) + 0.7 * cos(z * 3.4 - x) > -0.39;
      for (let k = 0; k < 5; k++) {
        const f = range(0.19, 0.6),
          t = range(-0.41, 0.41);
        const u = x - nx * f + nz * t,
          v = z - nz * f - nx * t,
          r = range(0.16, 0.37);
        const c = moss ? pick([0x618838, 0x9dac3d, 0x719638]) : pick([0xd9955c, 0x99554c, 0xe4ad73]);
        pebble(u, h - 0.29, v, r, 0.22 + r * 0.6, 0.81 * r, c);
        if (moss && k % 2 === 0) spray(u, h - 0.017, v, 0.29, 6);
      }
      if (moss) {
        const a = Math.atan2(nz, nx);
        const l = range(0.4, 0.97);
        for (let i = 0; i < 8; i++) {
          const t = i / 8,
            f = 0.24 * (1 - t) ** 3 - 0.14 * sin(PI * t);
          const dx = 0.056 * cos(6 * t);
          const u = x - nx * f + nz * dx,
            v = z - nz * f - nx * dx;
          leaf(
            u,
            h - 0.048 - l * t,
            v,
            a + (i % 2 ? 1 : -1) * 0.93,
            0.158,
            -0.181,
            0.089,
            0.039,
            mix(0x82b93d, 0x197052, t),
          );
        }
      }
    }

  flush("Route 105 • Island Cave and the reef passage");
  // This outdoor brush is local to Route 105. Supply its terrain pass so
  // the compiler doesn't lay a coplanar meadow under the sea at y=0.
  if (brush.terrain) brush.terrain = () => {};
}
