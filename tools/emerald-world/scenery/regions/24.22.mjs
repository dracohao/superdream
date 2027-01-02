// Mt. Pyre • the two empty seats
export const name = "Mt. Pyre Summit";

// Town fallbacks only. VAR_MT_PYRE_STATE brings the player to row 7 or 9.
// FLAG_HIDE_MT_PYRE_SUMMIT_{ARCHIE,MAXIE,TEAM_AQUA} control the real cast.
// Both leaders use (23,6). Neither the actors nor the two hidden items in
// the census background events have a static counterpart here.
export const actors = {
  1: 8,
  2: 2,
  3: 4, // old man, Archie, old lady
  4: 3,
  5: 3,
  6: 3,
  7: 7,
  8: 8, // four Aqua trainers, Maxie
};

export default function summit(brush) {
  const { T, root, random, map } = brush;
  const { width, height, tile, solid, warps } = map;
  const { PI, cos, sin, abs, floor, round, hypot, min, max, exp, sqrt } = Math;
  const { lerp, smoothstep: smooth } = T.MathUtils;
  const TAU = 2 * PI,
    sides = [-1, 1];
  const range = (a, b) => lerp(a, b, random());
  const toss = (d) => range(-d, d);
  const pick = (a) => a[floor(a.length * random())];
  const sat = (a) => min(1, max(0, a));
  const seq = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  const palette = new Map();
  function paint(c) {
    if (c.isColor) return c;
    if (!palette.has(c)) palette.set(c, new T.Color(c));
    return palette.get(c);
  }
  const mix = (a, b, t) => paint(a).clone().lerp(paint(b), sat(t));
  const ink = 0x263348,
    deep = 0x213c47,
    jade = 0x297869,
    patina = 0x54a897;
  const oak = 0x573340,
    rust = 0xae4b2c,
    copper = 0xca793b,
    gold = 0xffbd4d;
  const straw = 0xffdf8d,
    pearl = 0xfff4ce,
    basalt = 0x525269,
    ash = 0x989598;
  const ivory = 0xebd6ae,
    blue = 0x1876ac,
    pool = 0x41e2e9;
  const red = 0xd33129,
    apricot = 0xff8340,
    leaf = 0x549641,
    lime = 0xbaca45;

  // Geometry is local to the field compiler's five-tile culling cells.
  // Material 1 receives the meadow grain and live contact shadows.
  const batches = new Map();
  let part;
  function at(x, z, material = 0) {
    const key = [floor((x + 0.5) / 5), floor((z + 0.5) / 5), material].join();
    if (!batches.has(key)) batches.set(key, { p: [], c: [], i: [], material });
    part = batches.get(key);
  }
  const count = () => part.p.length / 3;
  function v(x, y, z, c, l = 1) {
    const { r, g, b } = paint(c);
    part.c.push(r * l, g * l, b * l);
    return part.p.push(x, y, z) / 3 - 1;
  }
  function tri(a, b, c) {
    part.i.push(a, b, c);
  }
  function quad(a, b, c, d) {
    part.i.push(a, b, c, a, c, d);
  }
  function join(a, b, n) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      quad(a + i, b + i, b + j, a + j);
    }
  }
  function cap(a, n) {
    for (let i = 2; i < n; i++) tri(a, a + i, a + i - 1);
  }
  function finish() {
    const mat = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.84 });
    for (const { p, c, i, material } of batches.values()) {
      if (!i.length) continue;
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
      g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
      g.setIndex(i);
      g.computeVertexNormals();
      const m = new T.Mesh(g, mat);
      m.userData.fieldMaterial = material;
      m.castShadow = material === 0;
      m.receiveShadow = true;
      root.add(m);
    }
    batches.clear();
  }

  // Rows are [rise, radius multiplier, pigment, lateral lean, depth lean].
  // A profile can turn back into itself, e.g. the lip and well of a seat.
  function turn(x, y, z, w, d, rows, n = 10, shape = null) {
    let prev;
    for (const [h, r, c, dx = 0, dz = 0] of rows) {
      const start = count();
      for (let i = 0; i < n; i++) {
        const a = ((i + 0.5) * TAU) / n,
          k = r * (shape ? shape(a, h) : 1);
        v(x + dx + w * k * cos(a), y + h, z + dz + d * k * sin(a), c);
      }
      if (prev !== undefined) join(prev, start, n);
      prev = start;
    }
    cap(prev, n);
  }
  // Tapered, jointed stems, chased lines and hanging cords. The local frame
  // travels along the stroke so the sections never flip over a bend.
  function stroke(points, c, n = 6) {
    const path = points.map(([x, y, z]) => new T.Vector3(x, y, z));
    let side, prev;
    for (let j = 0; j < path.length; j++) {
      const t = path[min(j + 1, path.length - 1)]
        .clone()
        .sub(path[max(0, j - 1)])
        .normalize();
      if (!side) side = abs(t.z) < 0.87 ? new T.Vector3(0, 0, 1) : new T.Vector3(1, 0, 0);
      const up = side.clone().cross(t).normalize();
      side = t.clone().cross(up);
      const start = count(),
        [x, y, z, r, col = c] = points[j];
      for (let i = 0; i < n; i++) {
        const a = (i * TAU) / n,
          u = r * cos(a),
          w = r * sin(a);
        v(x + u * side.x + w * up.x, y + u * side.y + w * up.y, z + u * side.z + w * up.z, col);
      }
      if (j) join(prev, start, n);
      prev = start;
    }
    cap(prev, n);
  }
  function ring(x, y, z, r, w, c, n = 40) {
    const a = count();
    for (let i = 0; i < n; i++) {
      const u = (TAU * i) / n;
      for (const k of [r + w, r - w]) v(x + k * cos(u), y, z + k * sin(u), c);
    }
    for (let i = 0; i < n; i++) {
      const p = a + 2 * i,
        q = a + 2 * ((i + 1) % n);
      quad(p, p + 1, q + 1, q);
    }
  }
  function fleck(x, y, z, a, w, h, c) {
    const u = cos(a),
      t = sin(a);
    const p = v(x + w * u, y, z + w * t, c);
    v(x + h * t, y, z - h * u, c, 0.96);
    v(x - w * u, y, z - w * t, c, 0.8);
    v(x - h * t, y, z + h * u, c);
    quad(p, p + 1, p + 2, p + 3);
  }

  // In the layout the apparent grass below the cliffs also has elevation
  // three. Grow the shelf from the real exit to separate those lower spurs.
  const index = (x, z) => x + z * width;
  const open = new Set(),
    queue = warps.map(({ x, z }) => [x, z]);
  for (const [x, z] of queue) {
    if (x < 0 || z < 0 || x >= width || z >= height || solid(x, z) || open.has(index(x, z))) continue;
    open.add(index(x, z));
    queue.push([x + 1, z], [x - 1, z], [x, z + 1], [x, z - 1]);
  }
  const shelf = new Set(open),
    graves = [],
    lower = [];
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      const t = tile(x, z);
      if ((t >= 0x32a && t <= 0x32e) || (x === 23 && z === 3)) shelf.add(index(x, z));
      if (t !== 0x324 && t !== 0x325) continue;
      const near = sides.some((s) => open.has(index(x + s, z)) || open.has(index(x, z + s)));
      if (near) shelf.add(index(x, z));
      const markers = near ? graves : lower;
      markers.push([x, z, t === 0x324]);
    }
  for (const { x, z } of warps) for (let j = z + 1; j <= height; j++) shelf.add(index(x, j));
  // Clearance to the actual union of squares, including diagonal corners.
  function distance(x, z, cells) {
    const u = round(x),
      w = round(z);
    let d = 2.5;
    for (let j = w - 2; j <= w + 2; j++)
      for (let i = u - 2; i <= u + 2; i++) {
        if (!cells.has(index(i, j))) continue;
        const a = max(0, abs(x - i) - 0.5),
          b = max(0, abs(z - j) - 0.5);
        d = min(d, a * a + b * b);
      }
    return sqrt(d);
  }
  const edge = (x, z) => distance(x, z, shelf);
  const walk = (x, z) => open.has(index(round(x), round(z)));
  const wash = (x, z) =>
    0.47 * sin(2.4 * x + 1.57 * z) * cos(1.73 * z - x) +
    0.23 * sin(4.6 * z - 3 * x) +
    0.14 * cos(8 * x + 9 * z);
  const ripple = (x, z) => 0.08 * sin(4 * x + 7 * z) + 0.042 * cos(12 * z - 5 * x);
  function surface(x, z, d) {
    const warp = -0.53 * max(0, z - 31.5);
    const bank = d * (1 + 0.23 * wash(x, z));
    return warp + (0.19 + 0.11 * sin(2 * x + z)) * smooth(bank, 0, 0.47) - 3.7 * smooth(bank, 0.52, 1.57);
  }
  // Where the original ledges narrow to a single row (particularly row 10)
  // the near lip must sit below the line from the boots to the camera.
  function clearance(x, z) {
    let h = 4;
    for (let j = round(z) - 4; j <= round(z); j++)
      for (let i = round(x) - 1; i <= round(x) + 1; i++) {
        if (!open.has(index(i, j))) continue;
        h = min(h, 0.13 + 0.81 * max(0, z - j - 0.26) + 2.25 * max(0, abs(x - i) - 0.35));
      }
    return h;
  }

  const lanes = [];
  function path(radius, ...nodes) {
    for (let i = 1; i < nodes.length; i++) {
      const [x, z] = nodes[i - 1],
        a = nodes[i][0] - x,
        b = nodes[i][1] - z;
      lanes.push([x, z, a, b, 1 / (a * a + b * b), radius]);
    }
  }
  path(1.32, [23, 7.7], [23, 13], [22.94, 18], [23.13, 21.9], [22.87, 26], [23, 31.5]);
  path(
    0.41,
    [9.9, 25.9],
    [10.1, 21],
    [9.36, 18.5],
    [10.39, 18.05],
    [16, 18.14],
    [23, 18],
    [29, 18.03],
    [33.34, 18.35],
    [33.38, 21.3],
    [35.84, 21.26],
  );
  path(0.33, [33.45, 21], [33, 23.83], [30.23, 23.77]);
  path(
    0.42,
    [13.5, 4.73],
    [15, 4.89],
    [15.05, 10.72],
    [16.2, 11],
    [23, 11],
    [30.82, 11.01],
    [31.09, 5.18],
    [32.64, 4.87],
  );
  path(0.38, [18, 9], [23, 9], [28, 9]);
  path(0.57, [20.82, 15.48], [23, 15.32], [25.35, 15.47]);
  function wear(x, z) {
    let d = min(2, hypot(x - 23, z - 5.25) - 2.29, hypot(x - 23, z - 29.46) - 1.62);
    for (const [u, w, a, b, k, r] of lanes) {
      const t = sat(((x - u) * a + (z - w) * b) * k);
      d = min(d, hypot(x - u - t * a, z - w - t * b) - r);
    }
    return d + ripple(x, z) + wash(x, z) * 0.19;
  }
  function pigment(x, z, d) {
    const noise = wash(x, z),
      trail = wear(x, z);
    const grass = z >= 0 && z < height - 0.5 && tile(round(x), round(z)) === 13;
    const hill = 0.46 + 0.31 * cos(x * 0.86 + z * 0.62) + 0.34 * noise;
    const moss = mix(0x438c52, 0xb8d94d, hill);
    if (grass) moss.lerp(paint(0x207555), 0.62);
    const track = mix(0xc88e53, 0xffda85, 0.51 + noise * 0.48);
    const c = mix(track, moss, smooth(trail, -0.16, 0.15));
    c.multiplyScalar(0.99 + 0.12 * noise - 0.19 * exp(-32 * trail * trail));
    // Cool hollows just under the raised seam and under masonry.
    let ao = 0;
    for (let j = round(z) - 1; j <= round(z) + 1; j++)
      for (let i = round(x) - 1; i <= round(x) + 1; i++) {
        if (j < 0 || j >= height || !solid(i, j)) continue;
        const dx = max(0, abs(i - x) - 0.38),
          dz = max(0, abs(j - z) - 0.38);
        ao = max(ao, 0.55 * exp(-8 * (dx * dx + dz * dz)));
      }
    c.lerp(paint(0x174d46), ao);
    c.lerp(paint(0x638643), smooth(d, 0.14, 0.42));
    c.lerp(paint(0x775351), smooth(d, 0.38, 0.7));
    return c.lerp(paint(0x4f526d), smooth(d, 0.74, 1.3));
  }
  function ledges() {
    // Quarter-tile samples are jittered between shared boundaries. The
    // vertical cliff rolls underneath the cloud bank outside the grass lip.
    const N = 4;
    for (let z = 0; z <= height; z++)
      for (let x = 6; x <= 40; x++) {
        if (edge(x, z) > 2.16) continue;
        at(x, z, 1);
        const start = count();
        for (let j = 0; j <= N; j++)
          for (let i = 0; i <= N; i++) {
            const inner = i % N && j % N;
            const u = x - 0.5 + i / N + (inner ? toss(0.056) : 0),
              w = z - 0.5 + j / N + (inner ? toss(0.056) : 0);
            const d = edge(u, w);
            v(u, surface(u, w, d), w, pigment(u, w, d));
            if (i && j) {
              const p = start + j * (N + 1) + i;
              quad(p, p - N - 1, p - N - 2, p - 1);
            }
          }
      }
  }

  // A falling deck of mist. The pink light is strongest east of the
  // saddle. Lowering the distant banks opens space for several ridgelines
  // even at the field camera's steepest viewing angle.
  function sea(x, z) {
    return (
      -2.64 +
      0.22 * cos(0.68 * z + 0.51 * x) +
      0.17 * sin(1.54 * z - 0.24 * x) +
      0.11 * wash(x * 0.62, z * 0.7) -
      5.4 * smooth(-z, 0.1, 18)
    );
  }
  function dawn(x, z) {
    const light = exp(-0.009 * (x - 28) ** 2);
    return mix(0xff9577, 0xffda92, 0.67 * light + 0.24 * smooth(-z, 1, 12));
  }
  function cloud(x, y, z, r, h, d) {
    const lit = dawn(x, z),
      n = 8,
      phase = range(0, TAU);
    const base = mix(0x7181c0, 0xbb98c8, random());
    const top = mix(0xfff6eb, lit, range(0.24, 0.6));
    const start = count();
    for (const [k, l] of [
      [0.69, -0.62],
      [1, -0.04],
      [0.83, 0.56],
      [0.46, 0.9],
    ]) {
      for (let i = 0; i < n; i++) {
        const a = (i * TAU) / n,
          u = cos(a),
          w = sin(a),
          p = k * (1 + 0.086 * sin(3 * a + phase));
        const sun = sat(0.5 * u - 0.26 * w + 0.38);
        const c = mix(base, top, smooth(l + 0.39 * sun, 0.04, 1.2));
        c.lerp(lit, 0.32 * sun);
        v(x + u * p * r + l * r * 0.13, y + h * (l + 0.065 * sin(2 * a + phase)), z + w * p * d, c);
      }
      if (l > -0.6) join(count() - 2 * n, count() - n, n);
    }
    const j = v(x + 0.09 * r, y + h, z, top);
    for (let i = 0; i < n; i++) tri(start + 3 * n + i, j, start + 3 * n + ((i + 1) % n));
  }
  function bank(x, y, z, r) {
    at(x, z, 1);
    cloud(x, y, z, 1.9 * r, 0.5 * r, r);
    for (let j = 0; j < 5; j++) {
      const a = ((j + 0.46) * TAU) / 5,
        k = range(0.67, 1.3) * r;
      cloud(
        x + 1.38 * cos(a) * r,
        y - 0.054 * r,
        z + 0.67 * sin(a) * r,
        k * 1.32,
        k * range(0.38, 0.76),
        k * 0.81,
      );
    }
    // Thin pointed curls break the bottom edge of each rolling mass.
    for (let s of sides) {
      const xx = x + s * 1.28 * r;
      cloud(xx, y + 0.04 * r, z + r, 1.93 * r, 0.119 * r, 0.27 * r);
    }
  }
  function peak(x, z, r, h, lean, far) {
    at(x, z, 1);
    const y = sea(x, z) - 0.94;
    const n = 22,
      phase = range(0, TAU),
      rays = [];
    const goldSide = mix(0xe76b4c, 0xffac70, far);
    const blueSide = mix(0x303e78, 0x985786, far);
    const fog = mix(0x949ace, 0xfabca9, far * 0.68);
    for (let i = 0; i < n; i++) {
      const a = (i * TAU) / n + phase,
        k = (i % 2 ? 0.73 : 1) * range(0.77, 1.23);
      const u = cos(a) * k,
        w = sin(a) * k * 0.71;
      const ridge = sin(a * 3 + x) * 0.19 + cos(a * 5 + z) * 0.16;
      const line = [];
      for (const t of [0, range(0.22, 0.37), range(0.41, 0.6), range(0.61, 0.85), range(0.86, 0.97), 1]) {
        const d = r * (1 - t) * range(0.89, 1.14) * (1 + ridge * sin(t * PI));
        const bend = (0.097 * sin(t * TAU) + 0.035 * sin(13 * t + x) * sin(PI * t)) * r;
        line.push([x + lean * t + d * u + bend, y + h * t, z + d * w + 0.12 * r * t, t]);
      }
      rays.push(line);
    }
    for (let i = 0; i < n; i++) {
      const a = rays[i],
        b = rays[(i + 1) % n];
      const light = sat(0.41 + (0.74 * (b[0][2] - a[0][2])) / (r * 0.26) + toss(0.19));
      const rock = mix(blueSide, goldSide, light);
      const summit = mix(0xd08baa, 0xffedac, light);
      const snow = mix(0xf2c2c8, 0xfff4cb, light);
      // Split the planes down the ribs. The irregular snow line continues
      // over the ridges with a thin strip of alpenglow under its lip.
      for (let j = 0; j < 5; j++) {
        const c0 = j < 3 ? rock : j === 3 ? summit : snow,
          k = count();
        const add = ([u, vv, w, t], lum) => v(u, vv, w, mix(fog, c0, smooth(t, 0.19, 0.79)), lum);
        add(a[j], i % 2 ? 0.83 : 1.12);
        add(a[j + 1], 1);
        add(b[j], i % 2 ? 1.13 : 0.8);
        if (j === 4) tri(k, k + 1, k + 2);
        else {
          add(b[j + 1], 1);
          quad(k, k + 1, k + 3, k + 2);
        }
      }
    }
  }
  function sky() {
    for (let z = -23; z < 49; z += 8)
      for (let x = -17; x < 63; x += 8) {
        // The distant apron carries only low-resolution colour gradients.
        at(16 * floor((x + 9) / 16), 16 * floor((z + 9) / 16), 1);
        const k = count();
        for (let j = 0; j <= 8; j++)
          for (let i = 0; i <= 8; i++) {
            const u = x + i,
              w = z + j,
              y = sea(u, w) + 19 * smooth(-w, 14, 21);
            const sun = smooth(-w, 0, 16);
            const pigment = mix(
              0x8795cb,
              0xc1c3e0,
              0.43 + 0.38 * sin(w * 1.47 + u * 0.39) + 0.12 * sin(u - w),
            );
            v(u, y, w, pigment.lerp(dawn(u, w), sun * 0.8));
            if (i && j) {
              const m = k + 9 * j + i;
              quad(m, m - 9, m - 10, m - 1);
            }
          }
      }
    for (let x = -5; x < 56; x += range(4.5, 7)) {
      peak(x, range(-15, -11), range(5, 8), range(4.6, 8.8), toss(2.5), 0.92);
      bank(x, -5.29, -10 + toss(0.8), range(1.9, 3.3));
    }
    for (const [x, z, r, h, lean, f] of [
      [1, -2, 6, 7, -1, 0.53],
      [6, -5, 5.5, 5.2, 0.83, 0.6],
      [11, -2, 4.4, 5, -1, 0.24],
      [16.1, -5.2, 5.2, 7.5, 1.4, 0.35],
      [20, -3.7, 3.3, 3.5, 0.37, 0.44],
      [22.9, -8.9, 5.7, 5.8, -0.7, 0.76],
      [27.9, -4.1, 4.75, 5.72, -0.9, 0.34],
      [32.4, -6.9, 6, 8.7, 1.4, 0.5],
      [37, -3.4, 5.8, 4.65, -1.8, 0.38],
      [43, -2, 4.3, 6.8, -1.7, 0.19],
      [49, -4, 6.5, 7.2, 1.65, 0.44],
      [2, 9, 4.5, 5.6, -0.5, 0.2],
      [4.3, 15, 3.8, 3.8, -0.8, 0.19],
      [2, 25, 6.2, 6.4, -1, 0.39],
      [43, 14, 4.2, 5.9, 1.3, 0.3],
      [47, 22, 6, 5.3, -1, 0.42],
      [44, 28, 4.6, 3.2, 0.8, 0.5],
      [15, 12.8, 2.5, 3.52, -0.32, 0.26],
      [31.5, 13.2, 2.65, 3.8, 0.42, 0.23],
      [14.4, 22, 3.2, 4.9, 1.1, 0.12],
      [17.4, 25.5, 2, 3.38, -0.43, 0.14],
      [29.25, 20.6, 2.24, 4.22, 0.56, 0.1],
      [30.3, 27.3, 2.4, 3.9, -0.48, 0.16],
    ])
      peak(x, z, r, h, lean, f);
    // The lower horns overlap at the saddle, breaking up conical outlines.
    for (const [x, z, r, h, lean] of [
      [14.8, -4.8, 3.97, 5.86, 0.29],
      [18.35, -4.48, 2.75, 4.71, 0.82],
      [25.8, -4.23, 2.9, 4.28, -0.55],
      [29.34, -4.98, 3.56, 5.31, -1.05],
      [35.55, -5.87, 4.2, 5.74, 0.47],
      [42.08, -1.44, 3.54, 4.92, -0.71],
      [4.5, 10.55, 3.15, 4.02, -0.52],
      [13.66, 23.43, 2.5, 3.69, 0.46],
    ]) {
      peak(x, z, r, h, lean, 0.36);
    }
    for (let z = -6; z < 40; z += 2.7)
      for (let x = -4; x < 53; x += range(3, 6.5)) {
        if (x >= 4 && x <= 44 && edge(x, z) < 1.5) continue;
        const drop = z > 22 && x > 11 && x < 35 ? 0.39 : 0;
        bank(x, sea(x, z) + 0.08 - drop, z, range(1, z > 23 ? 1.85 : 2.55));
      }
    for (const [x, z, r] of [
      [19, 0.1, 1.63],
      [23, -0.42, 1.83],
      [26.5, 0.2, 1.28],
      [12, 1.9, 1.44],
      [32, 2, 1.39],
      [38, 1.9, 1.8],
      [18, 22, 1.12],
      [27.7, 23, 1.11],
      [17.7, 28, 1.14],
      [28.5, 29, 1.34],
      [13.2, 15.2, 1.26],
      [33, 15, 1.1],
    ]) {
      bank(x, -1.26, z, r);
    }
    for (const [x, y, z, r] of [
      [17, 0.1, -3.28, 1.41],
      [21, -0.6, -2, 1.65],
      [27, 0.02, -2, 1.46],
      [32, 0.37, -4, 2.54],
      [36, -0.24, -3, 2.37],
      [43, 0.6, 0.4, 2.46],
      [14.77, -0.32, 23, 1.52],
    ]) {
      at(x, z, 1);
      cloud(x, y, z, 1.79 * r, 0.068 * r, 0.134 * r);
      cloud(x + 0.37 * r, y + 0.04 * r, z - 0.14, 0.87 * r, 0.123 * r, 0.22 * r);
      cloud(x + 0.07 * r, y + 0.09 * r, z - 0.24, 0.47 * r, 0.219 * r, 0.3 * r);
      cloud(x - 0.51 * r, y + 0.04 * r, z - 0.1, 0.39 * r, 0.133 * r, 0.19 * r);
    }
  }

  // Split volcanic stone with a sloping cap. Reuse each outline up the
  // flank so that the buff seam forks and folds with the darker strata.
  function crag(x, y, z, w, h, d, moss = false, small = false) {
    const n = small ? 6 : 9,
      phase = range(0, TAU);
    const rock = mix(0x795058, 0xbe7959, random()),
      seam = mix(0xdba269, ivory, random() * 0.62);
    const top = moss ? mix(0x649139, 0xbed445, random()) : seam;
    const dx = toss(0.24),
      dz = toss(0.16),
      tip = toss(0.14);
    const outline = seq(n, (i) => {
      const a = ((i + 0.5) * TAU) / n + phase,
        r = range(0.87, 1.15);
      return [cos(a) * r, sin(a) * r, range(-0.095, 0.095), range(0.78, 1.08)];
    });
    const rows = small
      ? [
          [-0.06, 1, rock],
          [0.68, 0.84, seam],
          [1, 0.46, top],
        ]
      : [
          [-0.09, 0.99, 0x493850],
          [0.34, 1, rock],
          [0.48, 0.89, 0x77505a],
          [0.54, 0.91, mix(seam, rock, 0.61)],
          [0.81, 0.8, rock],
          [0.92, 0.72, seam],
          [1, 0.51, top],
        ];
    for (let j = 0; j < rows.length; j++) {
      const [t, r, c] = rows[j],
        a = count();
      for (const [u, b, q, k] of outline) {
        const l = j === 0 ? 0 : j === rows.length - 1 ? 0.23 : 1;
        v(x + w * (r * u + dx * t), y + h * (t + l * q + r * tip * u), z + d * (r * b + dz * t), c, k);
      }
      if (j) join(a - n, a, n);
    }
    cap(count() - n, n);
  }
  function rim() {
    // Staggered outcrops follow the blocked cells, with low saddles between
    // them for glimpses of the mist at the sides of the causeway.
    const sites = [];
    for (let z = 0; z < 32; z++)
      for (let x = 6; x <= 40; x++) {
        if (shelf.has(index(x, z)) || !solid(x, z) || edge(x, z) > 1) continue;
        const north = walk(x, z + 1),
          south = walk(x, z - 1);
        const side = walk(x - 1, z) || walk(x + 1, z);
        if (z === 1 && abs(x - 23) < 4) continue;
        const count = north || south || side ? 2 : 1;
        for (let i = 0; i < count; i++) {
          const across = (i - 0.5 * (count - 1)) * 0.52 + toss(0.09);
          const u = x + (side ? toss(0.1) : across),
            w = z + (side ? across : toss(0.1));
          const d = edge(u, w);
          if (d < 0.19) continue;
          let rise = north ? range(0.66, 1.46) : side ? range(0.58, 1.18) : range(0.22, 0.51);
          if (side) rise *= 0.84 + 0.46 * sin(w * 1.38 + u);
          if (w > 19 && abs(u - 23) < 4.1) rise *= 1.21 + 0.42 * cos(w * 1.6 + u);
          if (z < 7 && abs(x - 23) < 6) rise *= 0.52;
          if (z === 8 && abs(x - 23) <= 5) rise = 0.28 + 0.08 * sin(u * 4);
          if (z === 17 && abs(abs(x - 23) - 3) < 2) rise = 0.29;
          if (z === 31 && abs(x - 23) <= 2) rise = 0.24;
          const h = min(max(0.27, rise), clearance(u, w) * 0.73);
          const r = min(0.87 * d + 0.13, range(0.46, 0.79));
          at(u, w);
          crag(u, -0.31, w, r * range(0.9, 1.21), h + 0.31, r, random() < 0.61);
          if (i === 0 && h > 0.52) sites.push([u, w, h]);
        }
      }
    for (const [x, z, h] of sites) {
      at(x, z);
      if (random() < 0.66) {
        const s = range(0.16, 0.33);
        rosette(x, h * 0.94, z, s, 7);
        for (let i = 0; i < 3; i++) tuft(x + toss(0.13), h * 0.94, z + toss(0.1), s * 0.89, false);
      }
      if (walk(x, z + 1) && h > 0.71 && random() < 0.54) {
        // Trailing leaves. The strands end short of the foot of the rock.
        for (let j = 0; j < 3; j++) {
          const u = x + toss(0.21),
            depth = range(0.18, h * 0.7);
          for (let i = 0; i <= 5; i++) {
            const t = i / 5;
            const w = z + 0.27 + 0.23 * t;
            blade(
              u + 0.057 * sin(5 * t),
              h - 0.04 - t * depth,
              w,
              1.57 + (i % 2 ? 1 : -1),
              0.137,
              -0.084,
              0.069,
              0x1b5741,
              mix(lime, jade, t),
            );
          }
        }
      }
    }
  }

  // Folded alpine leaves, bright tips on the upturned side.
  function blade(x, y, z, a, r, h, w, c, t) {
    const u = cos(a),
      b = sin(a);
    const k = v(x, y, z, c),
      m = mix(c, t, 0.64);
    v(x + r * 0.45 * u - b * w, y + h * 0.68, z + r * 0.45 * b + u * w, m);
    v(x + r * 0.53 * u, y + h * 0.87 + 0.024, z + r * 0.53 * b, m, 1.19);
    v(x + r * 0.45 * u + b * w, y + h * 0.64, z + r * 0.45 * b - u * w, m, 0.8);
    v(x + r * u, y + h, z + r * b, t);
    tri(k, k + 1, k + 2);
    tri(k, k + 2, k + 3);
    tri(k + 1, k + 4, k + 2);
    tri(k + 2, k + 4, k + 3);
  }
  function rosette(x, y, z, r, n) {
    const a = range(0, TAU);
    for (let j = 0; j < n; j++) {
      const t = j / n;
      blade(
        x,
        y,
        z,
        a + j * 2.4,
        r * (1 - 0.58 * t),
        r * (0.27 + 0.85 * t),
        r * 0.205,
        deep,
        mix(leaf, lime, t),
      );
    }
  }
  function tuft(x, y, z, r, tall) {
    const a = range(0, TAU);
    const base = tall ? 0x125547 : 0x477735;
    const top = mix(tall ? 0x68b443 : 0x91bc37, tall ? 0xdce752 : 0xe9db60, random());
    for (let j = 0; j < (tall ? 5 : 3); j++) {
      const u = cos(a + j * 2.4),
        b = sin(a + j * 2.4),
        k = count();
      const len = range(0.65, 1.14) * r,
        w = tall ? 0.048 : 0.024,
        d = len * range(0.37, 0.68);
      for (const s of sides) v(x + s * w * b, y, z - s * w * u, base);
      // At field scale the short shoots cover only a few pixels. Save the
      // extra fold for the longer blades and the encounter grass.
      if (!tall && len < 0.134) {
        v(x + d * u - len * 0.23, y + len, z + d * b, top);
        tri(k, k + 2, k + 1);
        continue;
      }
      const c = mix(base, top, 0.48);
      for (const s of sides)
        v(x + s * w * b * 0.74 + d * 0.32 * u, y + len * 0.57, z - s * w * u * 0.74 + d * 0.32 * b, c);
      v(x + d * u - len * 0.23, y + len, z + d * b, top);
      quad(k, k + 2, k + 3, k + 1);
      tri(k + 2, k + 4, k + 3);
    }
  }
  function blossom(x, y, z, r, c) {
    const u = x - r * 0.56;
    const k = v(x - r * 0.14, y, z, deep);
    v(x + r * 0.14, y, z, leaf);
    v(u, y + 2.6 * r, z, leaf);
    tri(k, k + 1, k + 2);
    for (let j = 0; j < 5; j++) {
      const a = (j * TAU) / 5 + x,
        dx = cos(a) * r,
        dz = sin(a) * r;
      const h = y + r * 2.54;
      const p = v(u, h + 0.022, z, gold);
      v(u + dx * 0.58 - dz * 0.39, h + 0.02, z + dz * 0.58 + dx * 0.39, c);
      v(u + dx, h + 0.04, z + dz, mix(c, pearl, 0.19));
      v(u + dx * 0.58 + dz * 0.39, h + 0.02, z + dz * 0.58 - dx * 0.39, c);
      quad(p, p + 1, p + 2, p + 3);
    }
    fleck(u, y + r * 2.56 + 0.026, z, 0, r * 0.41, r * 0.46, gold);
  }
  function patch(x, y, z, s, c) {
    rosette(x, y, z, 0.25 * s, 8);
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4,
        d = s * range(0.07, 0.29);
      blossom(x + d * cos(a), y, z + d * sin(a), range(0.049, 0.097) * s, i % 3 ? c : mix(c, pearl, 0.5));
    }
  }
  function meadow() {
    for (const p of open) {
      const x = p % width,
        z = floor(p / width),
        tall = tile(x, z) === 13;
      at(x, z, 1);
      for (let j = 0; j < (tall ? 39 : 29); j++) {
        const u = x + toss(0.495),
          w = z + toss(0.495),
          d = wear(u, w);
        if (!tall && d < range(-0.055, 0.28)) {
          if (d > -0.63 || random() < 0.21) {
            const r = range(0.019, 0.074);
            fleck(u, 0.006, w, toss(0.71), r, r * 0.59, pick([0xaf774c, 0xe09956, 0xffda95]));
          }
          continue;
        }
        const h = tall ? range(0.28, 0.47) : range(0.069, 0.177);
        tuft(u, -0.006, w, h, tall);
        if (tall && j % 5 === 0) {
          const k = v(u - 0.018, 0, w, leaf);
          v(u + 0.018, 0, w, leaf);
          v(u - 0.098, h + 0.1, w, straw);
          tri(k, k + 1, k + 2);
          for (let m = 0; m < 4; m++) {
            const y = h + 0.016 + m * 0.035;
            const b = v(u - 0.09, y, w, lime);
            v(u - 0.12, y + 0.077, w, straw);
            v(u - 0.07, y + 0.034, w, 0xffef96);
            tri(b, b + 1, b + 2);
          }
        }
      }
      if (tall) continue;
      at(x, z);
      for (let j = 0; j < 7; j++) {
        const u = x + toss(0.48),
          w = z + toss(0.48);
        if (abs(wear(u, w)) > 0.37 || z >= 30.48) continue;
        const r = range(0.033, 0.093);
        crag(u, -0.015, w, r, r * 0.5, r * 0.71, false, true);
      }
      for (let j = 0; j < 3; j++) {
        const u = x + toss(0.43),
          w = z + toss(0.43);
        if (wear(u, w) < 0.24) continue;
        if (random() < 0.23) patch(u, 0, w, range(0.61, 0.93), pick([pearl, gold, 0xf45635, 0xff8871]));
        else if (random() < 0.64) rosette(u, -0.01, w, range(0.11, 0.23), 6);
      }
    }
  }

  // A sacred straw rope with a twisted highlight, vermilion bindings,
  // folded paper and a tassel suspended from the middle of the span.
  function rope(left, right, y, z, fall, flags) {
    const n = round((right - left) * 26);
    const height = (t) => y - 4 * t * (1 - t) * fall;
    for (const s of sides) {
      stroke(
        seq(n + 1, (i) => {
          const t = i / n,
            a = i * 1.54;
          return [lerp(left, right, t), height(t) + s * 0.021 * cos(a), z + s * 0.021 * sin(a), 0.031];
        }),
        s === 1 ? 0xe6983b : straw,
        5,
      );
    }
    for (let j = 1; j <= flags; j++) {
      const t = j / (flags + 1),
        u = lerp(left, right, t),
        h = height(t);
      stroke(
        [
          [u - 0.053, h, z, 0.056],
          [u, h, z, 0.063],
          [u + 0.053, h, z, 0.056],
        ],
        red,
      );
      if (j * 2 === flags + 1) {
        turn(u, h, z, 0.087, 0.087, [
          [-0.42, 1, red],
          [-0.38, 0.99, apricot],
          [-0.17, 0.4, red],
          [-0.14, 0.57, straw],
          [-0.116, 0.84, gold],
          [-0.06, 0.47, rust],
          [0, 0.3, gold],
        ]);
      } else {
        const k = count();
        for (const [a, b, w] of [
          [0, 0, 0],
          [0.077, -0.142, 0.021],
          [-0.017, -0.128, 0.046],
          [0.053, -0.23, 0.061],
          [-0.035, -0.208, 0.082],
          [0.043, -0.359, 0.106],
        ]) {
          v(u + a - 0.041, h + b, z + w, ivory);
          v(u + a + 0.041, h + b, z + w, pearl);
          if (count() > k + 2) quad(count() - 4, count() - 2, count() - 1, count() - 3);
        }
      }
    }
  }
  function halo(x, y, z, r, thick, c, start = 0, end = TAU) {
    const n = max(7, round((end - start) * 7));
    stroke(
      seq(n + 1, (i) => {
        const a = lerp(start, end, i / n);
        return [x + r * cos(a), y + r * sin(a), z, thick];
      }),
      c,
      8,
    );
  }
  function gem(x, y, z, w, h, d, c) {
    const k = v(x - w, y, z, c, 0.86);
    v(x, y - h, z, c, 0.67);
    v(x + w, y, z, c);
    v(x, y + h, z, c, 1.23);
    v(x, y, z + d, c, 1.06);
    for (let i = 0; i < 4; i++) tri(k + i, k + ((i + 1) % 4), k + 4);
  }
  function crown() {
    // The isolated northern 32A stone carries the sun wheel. Its aperture
    // looks through to the mountains, clear of the walk behind the seats.
    at(23, 2);
    turn(
      23,
      0,
      2,
      0.48,
      0.43,
      [
        [-0.038, 1, deep],
        [0.13, 1, basalt],
        [0.17, 0.92, ivory],
        [0.23, 0.91, ash],
        [0.26, 0.76, deep],
        [0.43, 0.64, jade],
        [0.92, 0.51, patina],
        [1.09, 0.76, deep],
        [1.13, 0.78, copper],
        [1.17, 0.71, gold],
        [1.27, 0.53, ivory],
      ],
      8,
    );
    for (const s of sides) {
      stroke(
        [
          [23 + 0.28 * s, 0.28, 2.08, 0.113],
          [23 + 0.22 * s, 0.8, 2.08, 0.076],
          [23 + 0.27 * s, 1.29, 2.08, 0.104],
          [23 + 0.47 * s, 1.54, 2.03, 0.086],
          [23 + 0.58 * s, 1.94, 2.02, 0.024],
        ],
        ivory,
        8,
      );
      patch(23 + s * 0.31, 0, 2.24, 0.83, s < 0 ? red : pearl);
    }
    // Cast lotus calyx. Each leaf folds back from a gilt rib to a
    // verdigris edge. Pierce the space between the tips and the wheel.
    for (const s of sides) {
      const petal = (rows) => {
        const ridge = [];
        // Round the fold and its inlay together, retaining the sharp tip.
        const sections = [rows[0]];
        for (let i = 1; i < rows.length; i++)
          for (const t of [0.25, 0.75]) sections.push(rows[i].map((a, j) => lerp(rows[i - 1][j], a, t)));
        sections.push(rows.at(-1));
        for (const [u, h, w, depth] of sections) {
          const k = count();
          for (const [dx, dy, d, c] of [
            [-w, 0.55 * w, 0, patina],
            [0, 0, 0.62 * w, jade],
            [0.68 * w, -w, 0, deep],
            [0, 0, -0.52 * w, copper],
          ])
            v(23 + s * (u + dx), h + dy, depth + d, c);
          if (!ridge.length) cap(k, 4);
          else if (s < 0) join(k - 4, k, 4);
          else join(k, k - 4, 4);
          ridge.push([23 + s * u, h, depth + 0.62 * w, min(0.031, w * 0.38)]);
        }
        cap(count() - 4, 4);
        stroke(ridge, gold, 5);
      };
      petal([
        [0.16, 1.08, 0.107, 2],
        [0.44, 1.12, 0.139, 1.98],
        [0.81, 1.36, 0.178, 1.94],
        [1.046, 1.78, 0.13, 1.91],
        [1.095, 2.21, 0.074, 1.96],
        [1.23, 2.51, 0.009, 2],
      ]);
      petal([
        [0.22, 1.06, 0.084, 2.06],
        [0.55, 1.014, 0.127, 2.09],
        [0.92, 1.087, 0.144, 2.11],
        [1.22, 1.31, 0.111, 2.07],
        [1.46, 1.74, 0.008, 2],
      ]);
    }
    // Set the stem into the front facet of the octagonal pedestal.
    stroke(
      [
        [23, 0.41, 2.239, 0.045],
        [23, 0.71, 2.215, 0.027],
        [23, 1.1, 2.264, 0.046],
      ],
      copper,
    );
    gem(23, 0.714, 2.224, 0.125, 0.221, 0.075, gold);
    gem(23, 0.723, 2.258, 0.079, 0.15, 0.056, patina);
    const y = 1.94;
    halo(23, y, 2, 0.566, 0.105, deep);
    halo(23, y, 2.012, 0.591, 0.083, patina);
    halo(23, y, 2.086, 0.615, 0.028, gold);
    halo(23, y, 2.09, 0.504, 0.027, straw);
    for (let i = 0; i < 16; i++) {
      const a = (TAU * i) / 16,
        dx = cos(a),
        dy = sin(a);
      const k = count(),
        r = i % 4 === 0 ? 0.949 : i % 2 === 0 ? 0.835 : 0.735;
      for (const [t, w, c, d] of [
        [0.586, 0, copper, 0],
        [0.66, -0.087, straw, 0],
        [r, 0, gold, 0],
        [0.66, 0.087, copper, 0],
        [0.68, 0, pearl, 0.086],
      ]) {
        v(23 + dx * t - dy * w, y + dy * t + dx * w, 2.05 + d, c);
      }
      for (let j = 0; j < 4; j++) tri(k + j, k + ((j + 1) % 4), k + 4);
      gem(23 + 0.557 * dx, y + 0.557 * dy, 2.106, 0.029, 0.039, 0.024, i % 2 ? gold : pearl);
    }
    // Faceted pendant, suspended in the negative space.
    stroke(
      [
        [23, y + 0.5, 2, 0.021],
        [23, y + 0.216, 2, 0.017],
      ],
      gold,
    );
    gem(23, y, 2, 0.167, 0.268, 0.102, copper);
    gem(23, y + 0.036, 2.05, 0.117, 0.195, 0.096, straw);
    gem(23, y + 0.01, 2.16, 0.044, 0.088, 0.044, 0x32c9b0);
  }

  function seat(s) {
    const x = 23 + s,
      z = 3.96,
      warm = s < 0;
    const enamel = warm ? red : blue,
      bright = warm ? apricot : pool,
      shadow = warm ? 0x641e34 : 0x1a365e;
    at(x, z);
    const fluted = (a) => 1 + 0.074 * cos(8 * a);
    turn(
      x,
      0,
      z,
      0.489,
      0.471,
      [
        [-0.03, 1, ink],
        [0.14, 1, basalt],
        [0.19, 0.95, ivory],
        [0.25, 0.91, ash],
        [0.26, 0.78, deep],
        [0.289, 0.81, copper],
        [0.314, 0.82, straw],
        [0.344, 0.75, rust],
        [0.401, 0.67, deep],
        [0.93, 0.562, jade],
        [1.093, 0.745, patina],
        [1.11, 0.79, deep],
        [1.133, 0.85, gold],
        [1.145, 0.87, copper],
      ],
      16,
      fluted,
    );
    for (let j = 0; j < 8; j++) {
      const a = (TAU * j) / 8,
        u = cos(a),
        b = sin(a);
      stroke(
        [
          [x + 0.37 * u, 0.325, z + 0.357 * b, 0.063, ash],
          [x + 0.323 * u, 0.44, z + 0.322 * b, 0.06, ivory],
          [x + 0.286 * u, 0.868, z + 0.282 * b, 0.047, pearl],
          [x + 0.352 * u, 1.071, z + 0.35 * b, 0.076, ivory],
        ],
        ivory,
        7,
      );
    }
    gem(x, 0.713, z + 0.294, 0.151, 0.279, 0.082, copper);
    gem(x, 0.726, z + 0.346, 0.112, 0.226, 0.053, enamel);
    gem(x, 0.77, z + 0.389, 0.038, 0.102, 0.021, bright);
    // Concave stone socket. Run the cross section back down inside the
    // enamel band, shading concentrically all the way to the empty floor.
    const n = 40;
    for (const [y, r, c] of [
      [1.12, 0.355, ink],
      [1.19, 0.469, ivory],
      [1.261, 0.504, basalt],
      [1.303, 0.532, shadow],
      [1.391, 0.534, enamel],
      [1.424, 0.524, bright],
      [1.45, 0.494, gold],
      [1.463, 0.446, pearl],
      [1.43, 0.393, gold],
      [1.424, 0.357, shadow],
      [1.38, 0.346, enamel],
      [1.327, 0.317, shadow],
      [1.198, 0.202, ink],
      [1.157, 0.083, 0x101628],
    ]) {
      const k = count();
      for (let i = 0; i < n; i++) {
        const a = (i * TAU) / n;
        const ruffle = r > 0.42 ? 0.022 * cos(8 * a) : 0;
        v(x + r * cos(a), y - 0.257 * r * sin(a) * smooth(y, 1.1, 1.41) + ruffle, z + r * sin(a), c);
      }
      if (y !== 1.12) join(k - n, k, n);
    }
    cap(count() - n, n);
    for (let j = 0; j < 8; j++) {
      const a = (TAU * j) / 8;
      const u = x + 0.47 * cos(a),
        b = z + 0.47 * sin(a),
        h = 1.389 - 0.127 * sin(a);
      turn(
        u,
        h,
        b,
        0.051,
        0.05,
        [
          [0, 0.83, shadow],
          [0.067, 1, copper],
          [0.105, 0.81, straw],
          [0.14, 0.19, pearl],
        ],
        6,
      );
    }
    // Paired swept stone fins on the rear 32A stones, with channels of
    // cloisonné. One side rises in a flame, the other coils into a breaker.
    turn(
      x,
      0,
      3,
      0.467,
      0.42,
      [
        [-0.08, 1, basalt],
        [0.32, 0.96, ash],
        [0.74, 0.81, ivory],
        [0.886, 0.78, basalt],
        [0.966, 0.66, pearl],
        [1.045, 0.42, ivory],
      ],
      7,
    );
    for (const dir of sides) {
      const outside = dir === s,
        height = outside ? 1 : 0.86;
      const line = warm
        ? [
            [0.21, 0.61, 0.25],
            [0.28, 1.07, 0.2],
            [0.37, 1.47, 0.154],
            [0.36, 1.72, 0.137],
            [0.26, 1.955, 0.091],
            [0.285, 2.127, 0.053],
            [0.39, 2.32, 0.009],
          ]
        : [
            [0.21, 0.61, 0.25],
            [0.28, 1.07, 0.2],
            [0.371, 1.47, 0.154],
            [0.39, 1.82, 0.129],
            [0.309, 2.078, 0.113],
            [0.142, 2.18, 0.091],
            [0.019, 2.09, 0.072],
            [0.057, 1.948, 0.044],
            [0.13, 1.976, 0.008],
          ];
      const points = (depth, k, c) =>
        line.map(([u, h, r]) => [
          x + dir * u,
          h * height,
          3.43 + 0.116 * h + r * depth + 0.213 * smooth(h, 1.5, 2.16),
          r * k,
          c,
        ]);
      stroke(points(0, 1, ivory), ivory, 10);
      stroke(points(0.78, 0.57, shadow), shadow, 8);
      stroke(points(1.071, 0.386, enamel), enamel, 7);
      stroke(points(1.38, 0.118, bright), bright, 6);
      if (outside) gem(x + dir * 0.357, 1.69, 3.886, 0.077, 0.14, 0.048, gold);
    }
    patch(x + s * 0.279, 0, z + 0.29, 0.76, warm ? apricot : pearl);
    rosette(x + s * 0.27, 0, 2.88, 0.27, 8);
  }
  function shrine() {
    crown();
    for (const s of sides) seat(s);
    at(23, 4);
    turn(
      23,
      0,
      4,
      0.58,
      0.443,
      [
        [-0.04, 1, ink],
        [0.102, 1, basalt],
        [0.151, 0.958, ivory],
        [0.17, 0.9, ash],
        [0.197, 0.83, deep],
        [0.22, 0.76, patina],
      ],
      8,
    );
    turn(
      23,
      0.201,
      4,
      0.325,
      0.32,
      [
        [0, 1, copper],
        [0.064, 1, gold],
        [0.13, 0.8, ivory],
        [0.194, 0.68, basalt],
        [0.219, 0.73, straw],
        [0.248, 0.71, jade],
      ],
      12,
    );
    rope(22.16, 23.84, 1.12, 4.228, 0.229, 5);
    for (const s of sides) {
      stroke(
        [
          [23 + s * 0.91, 0.985, 4.27, 0.056],
          [23 + s * 0.8, 1.144, 4.24, 0.072],
          [23 + s * 0.73, 1.03, 4.224, 0.035],
        ],
        rust,
      );
    }
    for (const u of [-0.22, 0, 0.22]) {
      const h = 0.53 + 0.084 * cos(10 * u);
      stroke(
        [
          [23 + u, 0.404, 4, 0.046],
          [23 + u, h, 4, 0.041],
        ],
        pearl,
      );
      gem(23 + u, h + 0.045, 4, 0.032, 0.07, 0.028, apricot);
    }
  }

  // Shallow broken flags. Keep the contact surface within the sole offset
  // of the field rigs. Shade the south bevel as a riser on the three flights.
  function flag(x, y, z, w, d, c, depth = 0.06, angle = 0) {
    const a = count(),
      n = 10;
    const outline = [
      [-0.99, -0.6],
      [-0.78, -0.97],
      [toss(0.32), -1],
      [0.82, -0.96],
      [1, -0.61],
      [0.99, 0.62],
      [0.75, 0.95],
      [toss(0.34), 1],
      [-0.81, 0.97],
      [-1, 0.65],
    ];
    const cs = cos(angle),
      sn = sin(angle);
    for (const [k, h, pigment] of [
      [1, y - depth, basalt],
      [0.985, y - 0.012, 0x9d725b],
      [0.91, y, c],
    ]) {
      for (const [u, b] of outline) {
        v(x + k * (cs * w * u - sn * d * b), h, z + k * (sn * w * u + cs * d * b), pigment, range(0.9, 1.06));
      }
    }
    join(a, a + n, n);
    join(a + n, a + 2 * n, n);
    cap(a + 2 * n, n);
  }
  function seal(z, r, grand) {
    at(23, z, 1);
    const n = grand ? 24 : 16,
      h = 0.014;
    turn(
      23,
      0,
      z,
      r,
      r,
      [
        [0.004, 1, 0x81514a],
        [h, 0.979, 0xd0a174],
      ],
      n * 2,
    );
    const c = grand ? 0xedca91 : 0xe5b272;
    for (let i = 0; i < n; i++) {
      const a = (i * TAU) / n,
        b = ((i + 1) * TAU) / n;
      const u = r * range(0.799, 0.813);
      const color = mix(c, pearl, range(0.06, 0.42));
      for (let j = 0; j < 2; j++) {
        const k = count(),
          w = j ? 0.96 * r : u - 0.034;
        for (const theta of [a + 0.009, b - 0.009]) {
          for (const d of [j ? u : r * 0.44, w]) {
            const pigment = j ? mix(0x406261, patina, range(0.13, 0.54)) : color;
            v(23 + cos(theta) * d, h + 0.005, z + sin(theta) * d, pigment);
          }
        }
        quad(k, k + 2, k + 3, k + 1);
      }
      const t = (a + b) / 2;
      fleck(
        23 + 0.886 * r * cos(t),
        0.023,
        z + 0.886 * r * sin(t),
        t,
        r * 0.053,
        r * 0.032,
        i % 2 ? gold : pearl,
      );
    }
    for (const [d, w, p] of [
      [0.972, 0.009, ivory],
      [0.788, 0.013, gold],
      [0.438, 0.016, 0x9d5434],
      [0.403, 0.008, straw],
      [0.143, 0.022, jade],
    ])
      ring(23, 0.024, z, d * r, r * w, p, n * 2);
    for (let j = 0; j < 8; j++) {
      const t = (j * TAU) / 8;
      fleck(
        23 + r * 0.263 * cos(t),
        0.022,
        z + r * 0.263 * sin(t),
        t,
        r * 0.099,
        r * 0.047,
        j % 2 ? ivory : 0x9e5437,
      );
    }
  }
  function steps() {
    seal(5.18, 2.21, true);
    seal(29.58, 1.19, false);
    for (let z = 8; z <= 31; z++) {
      if (tile(22, z) !== 0xaf && !warps.some((w) => w.z === z)) continue;
      at(23, z, 1);
      for (let j = 0; j < 4; j++) {
        const w = z - 0.39 + j * 0.264;
        flag(23, 0.024 - j * 0.003, w, 1.47, 0.134, j % 2 ? 0xe5c38e : 0xdcb78c);
        for (const s of sides) {
          fleck(23 + s * 1.241, 0.03, w, 0, 0.073, 0.069, j === 0 ? jade : 0xb57242);
        }
      }
    }
    // The final flight falls away into the fog beyond all three 24.21
    // triggers. This is the only staircase below the playable ground.
    for (let i = 0; i < 16; i++) {
      const w = 31.67 + i * 0.32;
      at(23, w);
      flag(23, -0.168 * i, w, 1.483, 0.176, mix(ivory, basalt, i / 17), 0.225);
    }
    for (let z = 7.6; z < 28.25;) {
      if (abs(z - 10) < 0.89 || abs(z - 14) < 0.89 || abs(z - 17) < 0.89) {
        z += 0.25;
        continue;
      }
      at(23, z, 1);
      const x = 23 + 0.14 * sin(1.23 * z) + toss(0.087),
        w = range(0.78, 1.18),
        d = range(0.174, 0.337);
      const c = pick([0xd2a067, 0xe7bf88, 0xf0c284, 0xe8c992, 0xd8aa77]);
      const angle = toss(0.09);
      if (random() < 0.63) {
        const f = range(0.23, 0.76);
        flag(x - w * (1 - f), 0.015, z - angle * w * (1 - f), w * f - 0.012, d, c, 0.058, angle);
        flag(
          x + w * f,
          0.017,
          z + angle * w * f,
          w * (1 - f) - 0.012,
          d * 0.93,
          mix(c, ash, 0.23),
          0.06,
          angle,
        );
      } else flag(x, 0.016, z, w, d, c, 0.06, angle);
      for (let j = 0; j < 4; j++) {
        const u = x + toss(w * 0.84),
          r = range(0.041, 0.136);
        fleck(u, 0.021, z + toss(d * 0.46) + angle * (u - x), angle, r, r * 0.24, mix(c, ivory, random()));
      }
      z += d * 2 + range(0.13, 0.322);
    }
    for (const s of sides)
      for (let j = 0; j < 52; j++) {
        const w = range(7.6, 28.24);
        if (abs(w - 10) < 0.62 || abs(w - 14) < 0.62 || abs(w - 17) < 0.62) continue;
        const x = 23 + s * (1.34 + toss(0.11));
        at(x, w, 1);
        flag(
          x,
          0.019,
          w,
          range(0.069, 0.15),
          range(0.077, 0.23),
          pick([0xb68e65, 0xe5c38c, 0xc09463]),
          0.055,
          toss(0.26),
        );
      }
    for (let j = 0; j < 178; j++) {
      const z = range(3, 30.6),
        x = 23 + toss(1.66);
      if (wash(x * 0.6, z * 0.45) > 0.038) continue;
      at(x, z, 1);
      const r = range(0.023, 0.057);
      fleck(x, 0.031, z, toss(2), r, r * 0.51, pick([apricot, 0xffebbe, 0xff7264]));
    }
  }

  // The two types of votive stones in the cartridge are ochre and grey.
  // A zinc cache belongs to one of them. All are visually alike within
  // their family so neither hidden item gets a permanent pickup signal.
  function memorial(x, y, z, warm) {
    at(x, z);
    const low = warm ? 0x964133 : 0x50506c,
      middle = warm ? 0xe07532 : 0x8287a0;
    const high = warm ? 0xffbb61 : 0xc5c3bb;
    const w = range(0.384, 0.452),
      h = range(0.77, 0.926),
      d = 0.33;
    const square = (a) => 1 / Math.pow(cos(a) ** 6 + sin(a) ** 6, 1 / 6);
    turn(
      x,
      y,
      z,
      w,
      d,
      [
        [-0.04, 1, ink],
        [0.13, 1, low],
        [0.17, 0.95, high],
        [0.19, 0.8, low],
        [0.297, 0.82, middle],
        [0.337, 0.76, high],
      ],
      12,
      square,
    );
    turn(
      x,
      y,
      z - 0.036,
      w * 0.68,
      0.164,
      [
        [0.31, 1, low],
        [0.406, 0.99, middle],
        [h - 0.193, 0.94, middle],
        [h - 0.12, 0.94, high],
        [h - 0.069, 0.811, high],
        [h, 0.37, ivory],
      ],
      12,
      square,
    );
    const b = z + 0.134;
    halo(x, y + h - 0.211, b, 0.092, 0.021, low);
    gem(x, y + h - 0.211, b + 0.006, 0.062, 0.061, 0.026, warm ? straw : jade);
    for (const s of sides) {
      stroke(
        [
          [x + s * 0.176, y + h - 0.17, b, 0.015],
          [x + s * 0.176, y + h - 0.297, b, 0.014],
          [x + s * 0.11, y + h - 0.347, b, 0.012],
        ],
        low,
        5,
      );
    }
    flag(x, y + 0.33, z + 0.225, 0.183, 0.087, high);
    if (warm) {
      ring(x, y + 0.34, z + 0.23, 0.039, 0.015, gold, 9);
      turn(
        x,
        y + 0.341,
        z + 0.23,
        0.05,
        0.05,
        [
          [0, 0.85, red],
          [0.081, 1, pearl],
          [0.123, 0.65, straw],
        ],
        7,
      );
    }
    if (random() < 0.7) patch(x + pick(sides) * 0.251, y, z + 0.284, 0.69, warm ? red : pearl);
    else rosette(x, y, z + 0.336, 0.21, 7);
  }
  function cemetery() {
    for (const [x, z, warm] of graves) memorial(x, 0, z, warm);
    for (const [x, z, warm] of lower) {
      at(x, z);
      const y = -0.91 + 0.135 * sin(0.9 * x + 0.58 * z);
      turn(
        x,
        y,
        z,
        1.22,
        1.22,
        [
          [-2.27, 1.7, basalt],
          [-1.11, 1.12, 0x966975],
          [-0.49, 0.85, 0xba815c],
          [-0.156, 0.78, 0x786450],
          [0, 0.68, leaf],
        ],
        8,
        (a) => 1 + 0.127 * cos(a * 3 + z),
      );
      memorial(x, y, z, warm);
      for (let i = 0; i < 18; i++) {
        const a = i * 2.4;
        tuft(x + 0.53 * cos(a), y - 0.01, z + 0.48 * sin(a), range(0.098, 0.24), false);
      }
    }
  }

  // Wind-pruned pines. Corkscrew trunk, swept boughs, then overlapping
  // fans of needles which catch the eastern light along their top edges.
  function crownPad(x, y, z, r) {
    const n = 8,
      a = range(0, TAU);
    const mid = mix(0x176158, 0x4e9836, random());
    const light = mix(0x78b439, 0xc0d442, random());
    for (let j = 0; j < 9; j++) {
      const t = a + (TAU * j) / 8,
        d = j ? r * range(0.37, 0.67) : 0;
      const u = x + cos(t) * d,
        w = z + sin(t) * d * 0.78,
        k = j ? r * range(0.37, 0.61) : r * 0.716;
      const h = y + r * (j ? toss(0.097) : 0.136),
        p = range(0, TAU);
      const tip = mix(mid, light, range(0.35, 1));
      turn(
        u,
        h,
        w,
        k,
        k * 0.82,
        [
          [-0.27 * k, 0.58, 0x123f46],
          [-0.11 * k, 1, 0x14504a],
          [0.183 * k, 0.91, mid],
          [0.407 * k, 0.55, tip, 0.12 * k],
        ],
        n,
        (t) => 1 + 0.11 * sin(t * 3 + p),
      );
      for (let i = 0; i < 6; i++) {
        const b = (TAU * i) / 6 + p,
          dx = cos(b),
          dz = sin(b);
        const l = range(0.31, 0.76);
        const yy = h + k * (0.4 - 0.29 * l);
        const c = dx > -0.3 ? mix(tip, 0xe7ed83, random() * 0.38) : mid;
        blade(
          u + dx * l * k,
          yy,
          w + dz * l * k * 0.82,
          b,
          k * 0.59,
          k * range(0.05, 0.34),
          k * 0.18,
          mid,
          c,
        );
      }
    }
  }
  function pine(x, y, z, r, s) {
    at(x, z);
    const p = (u, h, w, b, c = oak) => [x + u * s * r, y + h * r, z + w * r, b * r, c];
    const branch = (nodes, n = 7) =>
      stroke(
        nodes.map((a) => p(...a)),
        oak,
        n,
      );
    const bark = 0x824439,
      birch = 0xac6041;
    branch(
      [
        [0, -0.49, 0, 0.335],
        [0.03, 0.21, 0, 0.26],
        [0.22, 0.71, -0.105, 0.194, bark],
        [0.05, 1.19, -0.01, 0.183, bark],
        [-0.276, 1.45, 0.08, 0.146],
        [-0.31, 1.85, 0.125, 0.126, bark],
        [-0.14, 2.16, 0.025, 0.084, birch],
        [0.22, 2.46, 0, 0.032],
      ],
      10,
    );
    for (let i = 0; i < 5; i++) {
      const a = (TAU * i) / 5,
        u = cos(a),
        b = sin(a);
      branch([
        [0.08, 0.48, 0, 0.131, bark],
        [u * 0.23, 0.163, b * 0.23, 0.106],
        [u * 0.5, -0.02, b * 0.5, 0.061],
        [u * 0.64, -0.29, b * 0.6, 0.03],
      ]);
    }
    for (const [u, h, w, d, f, dy, a, k] of [
      [0.19, 0.75, -0.11, 0.86, 0.96, -0.12, 1.17, 0.722],
      [0.098, 1.06, 0, -0.64, 1.16, -0.084, 1.36, 0.675],
      [-0.31, 1.61, 0.14, 0.45, 1.54, 0.15, 1.8, 0.82],
      [-0.31, 1.84, 0.112, -0.84, 1.81, 0.093, 2.03, 0.546],
      [-0.23, 2.05, 0.089, 0.071, 2.21, -0.23, 2.37, 0.827],
    ]) {
      const tip = d * 1.14,
        fore = w + 0.39;
      branch([
        [u, h, w, 0.113],
        [lerp(u, d, 0.46), f - 0.044, dy, 0.091, bark],
        [d, f, dy, 0.065, birch],
        [tip, a, dy, 0.043],
      ]);
      branch([
        [lerp(u, d, 0.52), f, dy, 0.069, bark],
        [0.83 * d, f + 0.124, fore, 0.05],
        [0.78 * d, a, fore, 0.025],
      ]);
      crownPad(x + tip * r * s, y + a * r, z + dy * r, k * r);
      if (a > 1.4) crownPad(x + 0.74 * d * r * s, y + (a - 0.073) * r, z + fore * r, 0.61 * k * r);
    }
    if (r > 1) {
      for (let i = 0; i < 3; i++) {
        turn(
          x + 0.17 * s * r,
          y + (0.53 + 0.071 * i) * r,
          z - 0.074 * r,
          0.228 * r,
          0.221 * r,
          [
            [0, 1, copper],
            [0.043 * r, 1.02, i === 1 ? red : straw],
            [0.072 * r, 0.943, oak],
          ],
          12,
        );
      }
    }
  }
  function grove() {
    for (const [x, z, r, s] of [
      [17.41, 2.77, 1.29, -1],
      [28.59, 3.61, 1.16, 1],
      [16.49, 7.32, 0.55, -1],
      [29.51, 7.34, 0.55, 1],
      [6.63, 4.51, 0.89, -1],
      [39.22, 5.57, 1.13, 1],
      [13.46, 21.78, 0.91, 1],
      [7.48, 23.27, 0.83, -1],
      [39.74, 22.86, 1, 1],
      [19.66, 21.35, 0.96, -1],
      [26.52, 23.63, 0.86, 1],
      [19.41, 27.72, 1.23, -1],
      [26.67, 29.11, 1.03, 1],
    ]) {
      at(x, z);
      crag(x, -2.98, z, 0.967, 3.55, 1.05, true);
      const first = part.p.length;
      pine(x, 0.44, z, r, s);
      // Keep the long boughs over the drop. Compress the lee branches
      // above each narrow path before computing their lighting normals.
      for (let j = first; j < part.p.length; j += 3) {
        const u = (part.p[j] - x) * s;
        part.p[j] = x + s * u * lerp(0.57, 1, smooth(u, -0.7, 0.07));
      }
      patch(x, 0.53, z + 0.24, 1.08, apricot);
    }
  }

  // Stone lanterns straddling the upper threshold and return staircase.
  // The eaves lift at the corners. Pins break the silhouette of the cap.
  function lantern(x, z, s, base = 0) {
    at(x, z);
    const square = (a) => 1 / Math.pow(cos(a) ** 8 + sin(a) ** 8, 1 / 8);
    const shape = (rows, w = 0.36) =>
      turn(
        x,
        base,
        z,
        w * s,
        w * s,
        rows.map(([h, r, c]) => [h * s, r, c]),
        12,
        square,
      );
    shape([
      [-0.25, 1.18, deep],
      [0.12, 1.15, basalt],
      [0.18, 1.04, ivory],
      [0.21, 0.84, ash],
      [0.266, 0.83, deep],
      [0.34, 0.54, basalt],
      [0.674, 0.39, ash],
      [0.73, 0.52, ivory],
      [0.79, 0.62, deep],
      [0.823, 1.046, ash],
      [0.882, 0.931, ivory],
      [0.924, 0.784, ink],
    ]);
    shape([
      [0.91, 0.76, copper],
      [0.98, 0.744, gold],
      [1.136, 0.72, pearl],
      [1.244, 0.75, straw],
      [1.286, 0.76, apricot],
      [1.317, 0.864, oak],
    ]);
    for (const a of sides)
      for (const b of sides) {
        const u = x + a * 0.257 * s,
          w = z + b * 0.257 * s;
        stroke(
          [
            [u, base + 0.9 * s, w, 0.045 * s],
            [u, base + 1.31 * s, w, 0.045 * s],
          ],
          oak,
          5,
        );
      }
    gem(x, base + 1.107 * s, z + 0.267 * s, 0.096 * s, 0.142 * s, 0.015 * s, rust);
    gem(x, base + 1.12 * s, z + 0.285 * s, 0.051 * s, 0.095 * s, 0.015 * s, straw);
    const n = 24;
    for (const [h, r, t, c] of [
      [1.28, 0.31, 0.02, deep],
      [1.3, 0.441, 0.092, gold],
      [1.337, 0.46, 0.1, deep],
      [1.4, 0.428, 0.1, jade],
      [1.456, 0.258, 0.03, patina],
      [1.581, 0.116, 0, jade],
    ]) {
      const k = count();
      for (let i = 0; i < n; i++) {
        const a = (i * TAU) / n,
          d = s * r * square(a);
        v(x + d * cos(a), base + s * (h + t * sin(a * 2) ** 4), z + d * sin(a), c);
      }
      if (h > 1.28) join(k - n, k, n);
    }
    turn(x, base + s * 1.57, z, 0.128 * s, 0.128 * s, [
      [0, 1, deep],
      [0.078 * s, 1, copper],
      [0.098 * s, 0.74, gold],
      [0.187 * s, 0.52, straw],
      [0.26 * s, 0.091, apricot],
    ]);
  }
  function thresholds() {
    for (const s of sides) {
      const u = 23 + 2 * s;
      lantern(u, 8.113, 0.657);
      patch(u, 0, 8.28, 0.96, pearl);
      const post = 23 + 4.41 * s;
      at(post, 8);
      turn(
        post,
        0.08,
        8.14,
        0.138,
        0.138,
        [
          [0, 1, deep],
          [0.74, 0.78, oak],
          [0.81, 0.89, red],
          [0.858, 0.94, copper],
          [0.901, 1, straw],
          [0.963, 0.63, jade],
          [1.02, 0.19, gold],
        ],
        8,
      );
      rope(min(u, post), max(u, post), 0.819, 8.14, 0.129, 5);
      patch(post, 0.16, 8.238, 1.04, apricot);
      at(u, 31);
      turn(
        u,
        -2.97,
        31.53,
        0.593,
        0.62,
        [
          [0, 1.12, deep],
          [1.89, 1, basalt],
          [2.74, 0.91, ash],
          [3, 0.84, jade],
        ],
        9,
      );
      lantern(u, 31.53, 0.812, 0.072);
      patch(u, 0, 31.22, 0.97, apricot);
      // Chamfered stone balustrade alongside the descent.
      for (let i = 0; i < 5; i++) {
        const z = 31.75 + 1.09 * i,
          y = -0.569 * i;
        const x = 23 + 1.61 * s;
        at(x, z);
        turn(
          x,
          y,
          z,
          0.202,
          0.202,
          [
            [-0.98, 0.93, deep],
            [0.27, 0.8, ash],
            [0.29, 1, ink],
            [0.37, 0.97, patina],
            [0.41, 0.81, ivory],
            [0.517, 0.44, copper],
            [0.574, 0.18, gold],
          ],
          8,
        );
        if (!i) continue;
        stroke(
          [
            [x, y + 0.257, z, 0.07],
            [x, y + 0.79, z - 1.09, 0.073],
          ],
          jade,
        );
        stroke(
          [
            [x, y + 0.3, z, 0.028],
            [x, y + 0.845, z - 1.09, 0.026],
          ],
          straw,
        );
      }
    }
  }

  function rockGardens() {
    // Broken fans of scree and alpine flowers at the foot of the rim.
    // They stop at the trail even on the two one-tile-wide traverses.
    for (const p of open) {
      const x = p % width,
        z = floor(p / width);
      if (tile(x, z) !== 1) continue;
      for (const [dx, dz] of [
        [1, 0],
        [-1, 0],
        [0, -1],
        [0, 1],
      ]) {
        if (shelf.has(index(x + dx, z + dz))) continue;
        const u = x + 0.453 * dx,
          w = z + 0.453 * dz;
        if (wear(u, w) < 0.07 || wash(u * 0.77, w * 0.63) < -0.094) continue;
        at(u, w);
        const size = range(0.09, 0.218);
        for (let i = -2; i <= 2; i++) {
          const r = size * range(0.52, 1.36) * (1 - 0.18 * abs(i)),
            b = i * 0.174;
          const a = u + b * dz - dx * toss(0.07),
            t = w + b * dx - dz * toss(0.07);
          crag(a, -0.04, t, r, r * range(0.61, 1.16), r * 0.83, i % 2 === 0, true);
          if (i % 2) rosette(a - dx * 0.1, 0, t - dz * 0.1, r * 1.39, 6);
        }
        if (size > 0.134)
          patch(u - dx * 0.047, 0.039, w - dz * 0.047, 0.883, pick([gold, apricot, 0xff4831, pearl]));
      }
    }
    for (const s of sides) {
      // A crescent of red and white flowers at the back of each overlook.
      for (let i = 0; i < 9; i++) {
        const x = 23 + s * (1.29 + 0.338 * i),
          z = 1.72 + 0.017 * i * i + toss(0.09);
        at(x, z);
        patch(x, 0, z, range(0.75, 1.26), i % 3 ? 0xff5532 : pearl);
      }
    }
    // Mist curling up into the breaks between the three flights.
    for (const [x, z, r] of [
      [16, 14.51, 1.86],
      [30.52, 14.36, 1.71],
      [12.57, 16.25, 1.6],
      [34.25, 16.71, 1.49],
      [19, 24, 1.14],
      [28.18, 26.1, 1.27],
    ]) {
      bank(x, -1.61, z, r);
    }
  }

  // Build the whole outdoor surface once. Replacing the default meadow
  // keeps the sky visible below the cliffs without changing the field lens.
  function terrain() {
    if (!batches.size) return;
    ledges();
    rim();
    meadow();
    steps();
    cemetery();
    grove();
    thresholds();
    shrine();
    rockGardens();
    finish();
  }
  sky();
  if (brush.terrain) brush.terrain = terrain;
  terrain();
}
