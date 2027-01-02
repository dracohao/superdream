// Slateport. Dock, the two engineers and Mr. Briney (including his hide flag)
// are live cartridge objects. The working drawings follow the hull in the bay.
export const name = "Stern’s Shipyard 1F";
export const indoor = true;
export const actors = { 1: 2, 2: 8, 3: 8, 4: 2 };

export default function shipyard({ T, root, map, random }) {
  const { sin, cos, PI, hypot, abs, min, max, exp, floor } = Math;
  const tau = PI * 2,
    half = PI / 2,
    both = [-1, 1];
  const range = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  const pick = (list) => list[floor(random() * list.length)];
  const ink = 0x203346,
    midnight = 0x162e3b,
    ocean = 0x145169,
    petrol = 0x156767;
  const enamel = 0x169995,
    tide = 0x53c9b3,
    glass = 0xade8cd,
    sky = 0x67cde2;
  const cream = 0xffedbe,
    ivory = 0xfff8e2,
    lemon = 0xffdf79,
    gold = 0xffb32c;
  const ochre = 0xd88023,
    orange = 0xff7326,
    vermilion = 0xe4482a,
    oxide = 0xa5332a;
  const iron = 0x3b5666,
    steel = 0x7996a1,
    chrome = 0xc6e0db,
    bronze = 0x9c532b;
  const walnut = 0x62383a,
    oak = 0xb36335,
    honey = 0xeb9b4d,
    cane = 0xffcb76;
  const stock = new Map();
  function color(c) {
    if (c.isColor) return c;
    if (!stock.has(c)) stock.set(c, new T.Color(c));
    return stock.get(c);
  }
  const dye = (c, k) => color(c).clone().multiplyScalar(k);

  // Keep the lots spatially local for the region compiler's five-tile batches.
  const paint = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.81 });
  let points = [],
    normals = [],
    colors = [],
    indices = [];
  function finish(label) {
    const g = new T.BufferGeometry();
    for (const [key, values] of [
      ["position", points],
      ["normal", normals],
      ["color", colors],
    ])
      g.setAttribute(key, new T.Float32BufferAttribute(values, 3));
    g.setIndex(indices);
    const m = new T.Mesh(g, paint);
    m.name = label;
    m.castShadow = m.receiveShadow = true;
    root.add(m);
    points = [];
    normals = [];
    colors = [];
    indices = [];
  }
  let frame = new T.Matrix4();
  const p = new T.Vector3(),
    n = new T.Vector3(),
    v = new T.Vector3();
  function local(matrix, draw) {
    const outer = frame;
    frame = outer.clone().multiply(matrix);
    draw();
    frame = outer;
  }
  function at(x, y, z, draw, yaw = 0, pitch = 0, roll = 0) {
    local(
      new T.Matrix4().makeRotationFromEuler(new T.Euler(pitch, yaw, roll, "YXZ")).setPosition(x, y, z),
      draw,
    );
  }
  // Small illustrations are drawn flat on their local x,z plane, top to north.
  const front = (x, y, z, draw, lean = 0) => at(x, y, z, draw, 0, half - lean);
  function vertex(pos, normal, pigment, lum = 1) {
    const i = points.length / 3,
      c = color(pigment);
    p.fromArray(pos).applyMatrix4(frame);
    n.fromArray(normal).transformDirection(frame);
    points.push(p.x, p.y, p.z);
    normals.push(n.x, n.y, n.z);
    const f = lum * (0.94 + 0.06 * n.y);
    colors.push(c.r * f, c.g * f, c.b * (0.15 + 0.85 * f));
    return i;
  }
  function face(loop, c) {
    const a = new T.Vector3(...loop[0]);
    const normal = v.fromArray(loop[1]).sub(a).cross(n.fromArray(loop[2]).sub(a)).normalize().toArray();
    const base = points.length / 3;
    loop.forEach((pt, i) => {
      vertex(pt, normal, Array.isArray(c) ? c[i] : c);
      if (i > 1) indices.push(base, base + i - 1, base + i);
    });
  }
  function join(a, b) {
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length;
      indices.push(a[i], b[i], b[j], a[i], b[j], a[j]);
    }
  }
  function rect(x, y, z, w, d, c) {
    const l = x - w / 2,
      r = x + w / 2,
      a = z - d / 2,
      b = z + d / 2;
    face(
      [
        [l, y, b],
        [r, y, b],
        [r, y, a],
        [l, y, a],
      ],
      c,
    );
  }
  function line(path, y, width, c) {
    for (let i = 1; i < path.length; i++) {
      const [x, z] = path[i - 1],
        [u, w] = path[i];
      const t = (width * 0.5) / hypot(u - x, w - z),
        a = (u - x) * t,
        b = (w - z) * t;
      face(
        [
          [x - b, y, z + a],
          [u - b, y, w + a],
          [u + b, y, w - a],
          [x + b, y, z - a],
        ],
        c,
      );
    }
  }
  function spot(x, y, z, r, c, steps = 12, depth = r) {
    face(
      range(steps, (i) => [x + r * cos((tau * i) / steps), y, z - depth * sin((tau * i) / steps)]),
      c,
    );
  }
  function circle(x, y, z, r, w, c, steps = 24, start = 0, span = tau) {
    let last;
    for (let i = 0; i <= steps; i++) {
      const a = start + (span * i) / steps;
      const row = [r - w / 2, r + w / 2].map((t) =>
        vertex([x + t * cos(a), y, z + t * sin(a)], [0, 1, 0], c),
      );
      if (last) indices.push(last[0], row[0], row[1], last[0], row[1], last[1]);
      last = row;
    }
  }

  // Milled hardwood and folded sheet metal. A small lit bevel sits above
  // a shaded skirt. Keep the flat faces independent of the rounded edges.
  function block(x, y, z, w, h, d, c, radius = 0) {
    const a = w / 2,
      b = d / 2,
      lo = y - h / 2,
      hi = y + h / 2;
    const r = min(radius, a * 0.94, b * 0.94);
    if (!r) {
      const corners = [
        [x - a, z - b],
        [x + a, z - b],
        [x + a, z + b],
        [x - a, z + b],
      ];
      const shadow = dye(c, 0.7);
      corners.forEach(([u, v], i) => {
        const [s, t] = corners[(i + 1) % 4];
        face(
          [
            [u, lo, v],
            [u, hi, v],
            [s, hi, t],
            [s, lo, t],
          ],
          [shadow, c, c, shadow],
        );
      });
      rect(x, hi, z, w, d, c);
      face(
        [
          [x - a, lo, z - b],
          [x + a, lo, z - b],
          [x + a, lo, z + b],
          [x - a, lo, z + b],
        ],
        shadow,
      );
      return;
    }
    const k = r >= 0.09 ? 4 : r >= 0.05 ? 3 : 2;
    const lip = min(r * 0.58, h * 0.32);
    const corners = range(k * 4, (i) => {
      const q = floor(i / k),
        t = half * (q + (i % k) / (k - 1));
      return [x + (q === 0 || q === 3 ? a - r : r - a), z + (q < 2 ? b - r : r - b), cos(t), sin(t)];
    });
    const loop = (t, rad) => corners.map(([u, v, dx, dz]) => [u + rad * dx, t, v + rad * dz]);
    const row = (t, rad, slope, f) =>
      loop(t, rad).map((pt, i) => vertex(pt, [corners[i][2], slope, corners[i][3]], c, f));
    const bottom = row(lo, r, 0, 0.6),
      shoulder = row(hi - lip, r, 0.08, 0.98),
      rim = row(hi, r - lip, 1.24, 1.16);
    join(bottom, shoulder);
    join(shoulder, rim);
    face(loop(hi, r - lip).reverse(), c);
    face(loop(lo, r), dye(c, 0.56));
  }
  // Surface of revolution. Each band carries its own paint and edge normals.
  function lathe(x, y, z, profile, count = 12) {
    const dirs = range(count, (i) => [cos((tau * i) / count), sin((tau * i) / count)]);
    for (let i = 1; i < profile.length; i++) {
      const [a, r] = profile[i - 1],
        [b, s, c] = profile[i];
      const ring = (u, t, f) =>
        dirs.map(([dx, dz]) =>
          vertex(
            [x + dx * t, y + u, z + dz * t],
            [dx * (b - a), r - s, dz * (b - a)],
            typeof c === "function" ? c(dx, dz) : c,
            f,
          ),
        );
      join(ring(a, r, 0.86), ring(b, s, 1.04));
    }
    const [bot, r] = profile[0],
      [top, s, c] = profile.at(-1);
    face(
      dirs.map(([u, v]) => [x + r * u, y + bot, z + r * v]),
      dye(profile[1][2], 0.62),
    );
    spot(x, y + top, z, s, c, count);
  }
  function drum(x, y, z, r, h, c, count = 12) {
    lathe(
      x,
      y,
      z,
      [
        [-h / 2, r],
        [h / 2, r, c],
      ],
      count,
    );
  }
  function along(a, b, draw) {
    const axis = new T.Vector3(...b).sub(new T.Vector3(...a)),
      length = axis.length();
    const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), axis.normalize());
    local(new T.Matrix4().makeRotationFromQuaternion(q).setPosition(...a), () => draw(length));
  }
  function rod(a, b, r, c, count = 8) {
    along(a, b, (h) => drum(0, h / 2, 0, r, h, c, count));
  }
  function bar(a, b, w, c, d = w) {
    along(a, b, (h) => block(0, h / 2, 0, w, h, d, c));
  }
  function sweep(path, r, c, steps = path.length * 3, closed = false, sides = 7) {
    const curve = new T.CatmullRomCurve3(
      path.map((a) => new T.Vector3(...a)),
      closed,
    );
    const tube = new T.TubeGeometry(curve, steps, r, sides, closed);
    const base = points.length / 3,
      { position, normal } = tube.attributes;
    for (let i = 0; i < position.count; i++)
      vertex(p.fromBufferAttribute(position, i).toArray(), n.fromBufferAttribute(normal, i).toArray(), c);
    for (const i of tube.index.array) indices.push(base + i);
  }
  function hoop(x, y, z, r, t, c, steps = 20) {
    sweep(
      range(8, (i) => [x + r * cos((i * PI) / 4), y, z + r * sin((i * PI) / 4)]),
      t,
      c,
      steps,
      true,
    );
  }
  function bolt(x, y, z, r = 0.045, c = chrome) {
    drum(x, y, z, r, 0.025, c, 6);
  }
  function anchor(x, y, z, s, c) {
    const stroke = (pts) =>
      line(
        pts.map(([u, v]) => [x + u * s, z + v * s]),
        y,
        0.088 * s,
        c,
      );
    circle(x, y, z - 0.35 * s, 0.114 * s, 0.067 * s, c, 14);
    stroke([
      [0, -0.25],
      [0, 0.42],
    ]);
    stroke([
      [-0.237, -0.14],
      [0.237, -0.14],
    ]);
    for (const a of both) {
      stroke([
        [0, 0.42],
        [0.21 * a, 0.336],
        [0.36 * a, 0.165],
      ]);
      stroke([
        [0.21 * a, 0.19],
        [0.36 * a, 0.14],
        [0.387 * a, 0.28],
      ]);
    }
  }

  // In the office the light falls across honey-coloured planks. In the bay
  // the same wash runs across steel plates, fading under the stocks and ribs.
  const { width, height } = map;
  const south = height - 0.5,
    east = width - 0.5;
  function ground(x, z, c) {
    let d = min(x + 0.5, east - x, south - z);
    for (let i = floor(x) - 1; i <= floor(x) + 2; i++)
      for (let j = floor(z) - 1; j <= floor(z) + 2; j++)
        if (i >= 0 && i < width && j >= 0 && j < height && map.solid(i, j))
          d = min(d, hypot(max(0, abs(x - i) - 0.38), max(0, abs(z - j) - 0.38)));
    const occlusion = 1 - 0.51 * exp(-d * d * 3.2) - 0.14 * exp(-d * d * 0.34);
    const ripple = 0.04 * sin(4 * x + 1.8 * z) * cos(3.2 * z - x) + 0.017 * sin(16 * z + x * 9);
    const beam = max(0, cos(x * 1.59 - z * 0.79 + 0.35)) ** 3;
    const warm = 0.13 * beam + 0.16 * exp(-((z - 10.6) ** 2) * 0.18);
    const paint = color(c);
    return new T.Color(
      paint.r * (0.98 + warm * 1.4 + ripple) * occlusion,
      paint.g * (0.93 + warm + ripple) * occlusion,
      paint.b * (0.99 + warm * 0.23 + ripple) * (0.2 + 0.8 * occlusion),
    );
  }
  function sheet(x, z, w, d, c, pitch) {
    const a = Math.ceil(w / pitch),
      b = Math.ceil(d / pitch);
    for (let j = 0; j <= b; j++) {
      for (let i = 0; i <= a; i++) {
        const u = x + (w * i) / a,
          t = z + (d * j) / b;
        const k = vertex([u, 0, t], [0, 1, 0], ground(u, t, c));
        if (i && j) indices.push(k - a - 2, k - 1, k, k - a - 2, k, k - a - 1);
      }
    }
  }
  block(10, -0.32, 7, width + 0.22, 0.6, height + 0.19, ink, 0.16);
  block(10, -0.56, 7, width + 0.12, 0.26, height + 0.1, midnight, 0.15);
  block(10, -0.234, south + 0.11, width, 0.082, 0.045, bronze);
  for (const s of both) {
    const x = 10 + s * (width / 2 + 0.09);
    block(x, 0.125, 7, 0.24, 0.45, height + 0.24, iron, 0.07);
    block(x, 0.35, 7, 0.26, 0.086, height + 0.25, oak, 0.038);
    block(x - s * 0.079, 0.395, 7, 0.036, 0.014, height + 0.11, cane);
    for (let z = 2; z < height; z += 3) block(x, 0.21, z, 0.31, 0.42, 0.18, bronze, 0.03);
  }
  for (const [a, b] of [
    [-0.5, 1.5],
    [3.5, east],
  ]) {
    block((a + b) / 2, 0.052, south + 0.06, b - a, 0.175, 0.19, iron, 0.035);
    block((a + b) / 2, 0.141, south + 0.06, b - a, 0.035, 0.165, b < 2 ? honey : steel);
  }
  for (let i = 0; i < width; i++) bolt(i, 0.165, south + 0.06, 0.035, cane);
  finish("Cutaway • riveted foundation and gunwales");

  rect(2.5, -0.014, 7, 6, height, walnut);
  for (let row = 0; row < 40; row++) {
    const z = -0.5 + row * 0.375;
    let x = -0.5;
    while (x < 5.5) {
      let end = min(5.5, x + (x === -0.5 ? 0.8 + random() * 2.4 : 2.45 + random() * 1.9));
      if (end > 5.03) end = 5.5;
      const c = pick([0xeab474, 0xe4ac68, 0xd89a5f, 0xe8b77c, 0xe4ab6a, 0xe3a666]);
      sheet(x + 0.006, z + 0.006, end - x - 0.012, 0.363, c, 0.38);
      rect((x + end) / 2, 0.002, z + 0.018, end - x - 0.036, 0.02, ground((x + end) / 2, z, dye(c, 1.19)));
      if (z > 1.3) {
        for (let i = 0; i < 3; i++) {
          const w = (end - x) * (0.09 + 0.22 * random()),
            u = x + 0.1 + random() * (end - x - 0.2 - w);
          const t = z + 0.067 + random() * 0.228,
            r = 0.009 + 0.014 * random();
          face(
            [
              [u, 0.003, t],
              [u + w * 0.29, 0.003, t + r],
              [u + w, 0.003, t - 0.008],
              [u + w * 0.5, 0.003, t - 0.008 - r * 0.47],
            ],
            ground(u, t, dye(c, i === 1 ? 1.15 : 0.81)),
          );
        }
        if (x > 0) for (const a of [0.08, 0.29]) spot(x + 0.065, 0.003, z + a, 0.019, ground(x, z, oak), 6);
      }
      x = end;
    }
    if (row === 13 || row === 26 || row === 39) finish("Draft loft • waxed maple");
  }
  // The five red stool tiles are traversable, including Dock's own tile.
  // Flush swivel sockets preserve the small circles and the walking space.
  for (let z = 0; z < height; z++)
    for (let x = 0; x < 6; x++) {
      if (map.tile(x, z) !== 0x21d) continue;
      spot(x, 0.006, z, 0.345, walnut, 24);
      circle(x, 0.009, z, 0.297, 0.047, honey);
      spot(x, 0.009, z, 0.257, oxide, 20);
      circle(x, 0.012, z, 0.215, 0.028, vermilion, 20);
      for (let i = 0; i < 4; i++)
        spot(x + 0.293 * cos(half * i), 0.013, z + 0.293 * sin(half * i), 0.025, cream, 6);
    }
  const doors = map.warps.filter((w) => w.to === "0.1");
  const entry = (doors[0].x + doors[1].x) / 2;
  for (const [i, c] of [walnut, gold, oxide, vermilion].entries())
    block(entry, 0.005 + i * 0.005, 13.94, 2.03 - i * 0.106, 0.009, 1.086 - i * 0.082, c, 0.044);
  anchor(entry, 0.029, 13.92, 0.766, cream);
  for (const s of both)
    for (const z of [13.82, 14.016])
      line(
        [
          [entry + s * 0.39, z],
          [entry + s * 0.58, z + 0.12],
          [entry + s * 0.77, z],
        ],
        0.028,
        0.058,
        lemon,
      );
  block(entry, -0.04, 14.53, 2, 0.113, 0.18, bronze, 0.022);
  for (let i = 0; i < 3; i++) rect(entry, 0.02, 14.477 + i * 0.051, 1.93, 0.021, cane);
  finish("Street doors • vermilion coir and brass threshold");

  rect(13, -0.014, 7, 15, height, 0x385861);
  for (let row = 0; row < 11; row++) {
    let x = 5.5;
    const z = -0.5 + row * 1.4,
      d = min(south - z, 1.4);
    while (x < east) {
      let end = min(east, x + (x === 5.5 && row % 2 ? 1.36 : 2.76));
      if (end > east - 0.67) end = east;
      const w = end - x,
        c = pick([0x70a29b, 0x77aaa0, 0x73a99f, 0x78a6a1, 0x7ba9a2]);
      sheet(x + 0.008, z + 0.008, w - 0.016, d - 0.016, c, 0.32);
      for (const dx of [0.08, w - 0.08])
        for (const dz of [0.087, d - 0.087])
          spot(x + dx, 0.003, z + dz, 0.028, ground(x + dx, z + dz, 0x476f72), 6);
      // Broken scuffs, short scars and patches of old paint.
      for (let i = 0; i < 9; i++) {
        const u = x + 0.13 + random() * (w - 0.41),
          v = z + 0.1 + random() * (d - 0.23),
          k = 0.025 + 0.126 * random() ** 2;
        face(
          [
            [u, 0.003, v],
            [u + 0.037, 0.003, v + 0.022],
            [u + k, 0.003, v + 0.008],
            [u + k * 0.68, 0.003, v - 0.012],
          ],
          ground(u, v, dye(c, i % 3 ? 1.14 : 0.75)),
        );
      }
      x = end;
    }
    if (row === 3 || row === 7 || row === 10) finish("Wet-polished steel • fitting hall");
  }
  // Pale apron under the travelling hoists. The round alignment marks are
  // paint, including the winch line that crosses Briney's wandering area.
  for (const s of both) {
    const x = 12.5 + s * 2.89;
    rect(x, 0.008, 11.64, 0.073, 4.06, cream);
    rect(x + s * 0.105, 0.008, 11.64, 0.044, 4.06, ochre);
    for (let j = 0; j < 13; j++) {
      const z = 9.82 + j * 0.302;
      rect(x - s * 0.136, 0.008, z, j % 3 ? 0.12 : 0.23, 0.041, cream);
    }
    for (let j = 0; j < 6; j++) {
      const z = 5.44 + j * 0.42;
      line(
        [
          [12.5 + s * 2.06, z],
          [12.5 + s * 2.33, z + 0.19],
        ],
        0.007,
        0.096,
        gold,
      );
    }
    circle(12.5, 0.009, 11.5, 1.48, 0.051, cream, 26, s === 1 ? -1.22 : PI - 1.22, 2.44);
    circle(12.5, 0.009, 11.5, 1.59, 0.024, lemon, 23, s === 1 ? -0.95 : PI - 0.95, 1.9);
  }
  for (let i = 0; i < 11; i++) rect(10.02 + 0.495 * i, 0.01, 13.67, 0.323, 0.085, cream);
  for (let i = 0; i < 7; i++) rect(12.5, 0.01, 10.1 + i * 0.48, 0.038, 0.265, cream);
  for (const x of [8.26, 16.88])
    for (const z of [3.06, 9.5, 13.36]) {
      block(x, 0.003, z, 0.78, 0.015, 0.34, iron, 0.04);
      for (let i = 0; i < 9; i++) rect(x - 0.32 + 0.08 * i, 0.014, z, 0.04, 0.254, midnight);
      rect(x, 0.014, z + 0.14, 0.667, 0.014, chrome);
    }
  rect(5.98, 0.012, 9.5, 0.82, 1.995, iron);
  for (let j = 0; j < 10; j++) rect(5.98, 0.016, 8.6 + j * 0.2, 0.72, 0.066, steel);
  for (const x of [5.57, 6.4]) rect(x, 0.017, 9.5, 0.046, 1.99, gold);
  finish("Transfer plate, drains and keel alignment marks");

  // A yard gauge, with a real rim, enamel scale and a red overpressure arc.
  function gauge(x, y, z, r, lean = 0.48, needle = -0.93) {
    front(
      x,
      y,
      z,
      () => {
        lathe(
          0,
          0,
          0,
          [
            [-r * 0.27, r],
            [0.018, r, ink],
            [0.053, r * 0.93, gold],
            [0.059, r * 0.8, bronze],
          ],
          20,
        );
        spot(0, 0.062, 0, 0.79 * r, ivory, 20);
        circle(0, 0.067, 0, 0.624 * r, 0.115 * r, vermilion, 6, -0.94, 1.19);
        for (let i = 0; i < 8; i++) {
          const a = 3.54 + i * 0.54;
          line(
            [0.49, 0.69].map((k) => [r * k * cos(a), r * k * sin(a)]),
            0.069,
            r * 0.067,
            ink,
          );
        }
        line(
          [
            [0, 0],
            [r * 0.62 * cos(needle), r * 0.62 * sin(needle)],
          ],
          0.073,
          r * 0.105,
          oxide,
        );
        spot(0, 0.076, 0, 0.147 * r, ink, 9);
      },
      lean,
    );
  }
  function valve(x, y, z, r, lean = 0.4) {
    front(
      x,
      y,
      z,
      () => {
        drum(0, -0.065, 0, r * 0.24, 0.213, bronze);
        for (let i = 0; i < 3; i++) {
          const a = (i * PI) / 3;
          rod([-cos(a) * r, 0.019, -sin(a) * r], [cos(a) * r, 0.019, sin(a) * r], 0.091 * r, vermilion, 6);
        }
        hoop(0, 0.018, 0, r, 0.16 * r, vermilion);
        bolt(0, 0.053, 0, 0.246 * r, gold);
      },
      lean,
    );
  }

  // The four-wide bed contracts to two tiles at row 8. Start the taper
  // BEFORE the corner so the crew can work right up against the bow.
  const stations = [
    // distance south, half beam, keel, sheer
    [4.39, 1.23, 0.48, 1.34],
    [4.53, 1.49, 0.46, 1.43],
    [4.83, 1.68, 0.43, 1.53],
    [5.29, 1.78, 0.39, 1.58],
    [5.9, 1.765, 0.36, 1.55],
    [6.28, 1.68, 0.36, 1.54],
    [6.68, 1.49, 0.375, 1.55],
    [7.03, 1.26, 0.415, 1.61],
    [7.43, 0.922, 0.49, 1.68],
    [7.82, 0.81, 0.58, 1.73],
    [8.26, 0.682, 0.702, 1.82],
    [8.7, 0.477, 0.89, 1.91],
    [9.04, 0.246, 1.16, 1.99],
    [9.29, 0.049, 1.526, 2.055],
  ];
  at(12.5, 0, 0, () => {
    for (const [z, w, d] of [
      [5.49, 3.91, 3.87],
      [8.41, 1.949, 1.99],
    ]) {
      block(0, 0.065, z, w, 0.122, d, iron, 0.125);
      block(0, 0.145, z, w - 0.104, 0.08, d - 0.12, steel, 0.095);
      block(0, 0.193, z, w - 0.233, 0.034, d - 0.26, ink, 0.09);
    }
    for (const s of both) {
      block(0.51 * s, 0.24, 6.77, 0.118, 0.127, 4.9, bronze);
      rect(0.51 * s, 0.305, 6.77, 0.06, 4.78, cane);
      for (let i = 0; i < 7; i++) {
        const z = 4.77 + i * 0.66,
          x = (i < 4 ? 1.81 : 0.85) * s;
        bolt(x, 0.19, z, 0.063, chrome);
      }
    }
    for (const [z, w, h] of [
      [4.91, 1.774, 0.89],
      [6.32, 1.68, 0.8],
      [7.93, 0.81, 0.91],
      [8.85, 0.7, 1.26],
    ]) {
      block(0, 0.305, z, 2 * w, 0.21, 0.19, ochre, 0.035);
      for (const s of both) {
        bar([s * (w - 0.061), 0.38, z], [s * w, h, z], 0.141, gold, 0.16);
        rod([s * w * 0.45, 0.38, z], [s * w, h - 0.12, z], 0.062, orange);
        block(s * w, h, z, 0.145, 0.24, 0.277, bronze, 0.03);
        block(s * (w - 0.055), h + 0.11, z, 0.14, 0.077, 0.29, walnut, 0.025);
        bolt(w * s, h + 0.129, z, 0.045, chrome);
      }
    }
    // Loft both the painted outside and the dark inner well around the keel.
    // Cross-sections, stem and frame heads all share a single set of offsets.
    function hull([z, w, b, t], a, k, s) {
      return [s * w * a, b + (t - b) * k, z];
    }
    const skin = [
      [0.036, 0],
      [0.31, 0.075, oxide],
      [0.59, 0.207, vermilion],
      [0.786, 0.38, vermilion],
      [0.834, 0.443, cream],
      [0.91, 0.55, ocean],
      [0.98, 0.803, enamel],
      [1, 0.883, ivory],
      [1.006, 0.947, ivory],
      [1.014, 0.964, bronze],
      [1.014, 1, gold],
      [0.927, 1, cane],
      [0.925, 0.926, oak],
      [0.85, 0.61, petrol],
      [0.65, 0.387, ocean],
      [0.033, 0.18, ink],
    ];
    for (const s of both) {
      for (let j = 1; j < skin.length; j++) {
        const [a, k] = skin[j - 1],
          [u, v, c] = skin[j];
        for (let i = 1; i < stations.length; i++) {
          const l = stations[i - 1],
            r = stations[i];
          const pts = [hull(l, a, k, s), hull(l, u, v, s), hull(r, u, v, s), hull(r, a, k, s)];
          face(s === 1 ? pts : pts.reverse(), dye(c, 0.84 + 0.17 * sin(0.28 * i) + 0.08 * k));
        }
      }
      sweep(
        stations.map((st) => hull(st, 1.003, 0.795, s)),
        0.027,
        cream,
        28,
      );
      sweep(
        stations.map((st) => hull(st, 0.956, 1.01, s)),
        0.039,
        honey,
        26,
      );
      for (const i of [2, 3, 4, 5, 6, 7, 8, 9, 10, 11]) {
        const st = stations[i];
        const [x, y, z] = hull(st, 0.956, 0.69, s);
        const dx = s * (i < 6 ? 0.099 : 0.065),
          dz = i < 6 ? 0 : 0.07;
        rod([x - dx, y, z - dz], [x + dx, y, z + dz], i % 2 ? 0.046 : 0.084, gold, 10);
        if (i % 2 === 0) rod([x + dx, y, z + dz], [x + 1.12 * dx, y, z + 1.12 * dz], 0.056, midnight);
      }
    }
    block(0, 0.975, 4.398, 2.465, 0.812, 0.084, petrol, 0.035);
    block(0, 1.348, 4.39, 2.493, 0.093, 0.13, honey, 0.04);
    sweep(
      stations.map(([z, , b]) => [0, b + 0.055, z]),
      0.09,
      bronze,
      26,
    );
    sweep(
      stations.slice(4).map(([z, , b, t]) => [0, b + 0.208 * (t - b), z]),
      0.108,
      oak,
      22,
    );
    for (const st of stations.slice(5, 13)) {
      const path = [];
      for (const s of both) {
        const rib = [
          [0.036, 0.21],
          [0.41, 0.305],
          [0.72, 0.51],
          [0.876, 0.727],
          [0.907, 1.055],
        ].map(([a, k]) => hull(st, a, k, s));
        if (s < 0) path.push(...rib.reverse());
        else path.push(...rib);
        const [x, y, z] = hull(st, 0.907, 1.055, s);
        bolt(x, y, z, 0.069, cream);
      }
      sweep(path, 0.066, st[0] < 8 ? 0xe6984e : 0xcc773c, 16, false, 8);
      // Bronze floors straddle the keelson where the two futtocks meet.
      const [z, w, b, t] = st;
      if (z > 6.7 && z < 8.9) {
        const y = b + 0.21 * (t - b),
          span = min(0.26, 0.42 * w);
        block(0, y + 0.078, z, span * 2, 0.09, 0.156, 0x557b71, 0.03);
        for (const side of both) bolt(side * (span - 0.059), y + 0.13, z, 0.033, cane);
      }
    }
    // The unfinished foredeck exposes the keelson and steam-bent oak ribs.
    for (let i = 0; i < 9; i++) {
      const z = 4.625 + i * 0.235;
      const w = [2.78, 2.92, 3.12, 3.15, 3.16, 3.13, 3.04, 2.83, 2.68][i];
      block(0, 1.406, z, w, 0.084, 0.223, i % 2 ? honey : 0xd5843e, 0.015);
      for (const s of both) bolt((w / 2 - 0.09) * s, 1.455, z, 0.03, bronze);
    }
    for (const s of both) {
      const a = [s * 1.24, 1.62, 7.005],
        b = [s * 0.91, 1.72, 7.38];
      rod(a, b, 0.059, ivory);
      for (const u of [a, b]) rod(u, [u[0], u[1] + 0.18, u[2]], 0.043, bronze);
      rod([a[0], a[1] + 0.18, a[2]], [b[0], b[1] + 0.18, b[2]], 0.041, gold);
    }
    rod([0, 1.23, 9.08], [0, 2.068, 9.254], 0.093, bronze, 10);
    drum(0, 2.075, 9.254, 0.101, 0.05, gold);
    front(
      0,
      1.826,
      9.386,
      () => {
        drum(0, 0, 0, 0.293, 0.092, ocean, 20);
        circle(0, 0.05, 0, 0.269, 0.035, gold);
        anchor(0, 0.054, 0, 0.455, ivory);
      },
      0.68,
    );
  });
  finish("Dry dock • stocks, copper shoe, clinker hull and open ribs");

  // Pressure test. The pump is still bolted to its travelling engine skid.
  at(12.5, 1.448, 5.62, () => {
    block(0, 0.061, 0, 2.46, 0.14, 1.726, iron, 0.11);
    block(0, 0.144, 0, 2.337, 0.095, 1.63, chrome, 0.08);
    // Sea-glass enamel fades to deep green at the rolled shoulders.
    const jacket = (dx, dz) =>
      color(0x116364)
        .clone()
        .lerp(color(tide), max(0, -dz))
        .lerp(color(glass), 0.72 * max(0, -0.5 * dx - 0.866 * dz) ** 26);
    front(0, 0.79, 0, () => {
      lathe(
        0,
        0,
        0,
        [
          [-0.86, 0.38],
          [-0.76, 0.55, ocean],
          [-0.62, 0.615, petrol],
          [0.539, 0.615, jacket],
          [0.65, 0.599, enamel],
          [0.715, 0.569, iron],
          [0.737, 0.493, cream],
          [0.788, 0.47, petrol],
        ],
        24,
      );
      for (const t of [-0.592, 0.385, 0.681]) drum(0, t, 0, 0.647, 0.079, t > 0.6 ? gold : cream, 24);
      for (let i = 0; i < 12; i++)
        bolt(0.535 * cos((i * tau) / 12), 0.755, 0.535 * sin((i * tau) / 12), 0.044, chrome);
    });
    gauge(0, 0.79, 0.818, 0.425, 0.18, -0.58);
    for (const s of both) {
      // Tie rods bed into square lugs on both retaining bands.
      const u = s * 0.433;
      rod([u, 1.226, -0.59], [u, 1.226, 0.385], 0.028, 0xc17c3b);
      for (const z of [-0.592, 0.385]) {
        block(u, 1.235, z, 0.135, 0.131, 0.133, petrol, 0.022);
        bolt(u, 1.31, z, 0.048, gold);
      }
      const x = 0.894 * s;
      lathe(
        x,
        0.19,
        0.078,
        [
          [0, 0.25],
          [0.153, 0.27, iron],
          [0.19, 0.243, chrome],
          [0.575, 0.243, vermilion],
          [0.625, 0.259, oxide],
          [0.696, 0.26, cream],
          [0.99, 0.119, chrome],
          [1.069, 0.202, bronze],
          [1.147, 0.202, gold],
          [1.18, 0.142, lemon],
        ],
        16,
      );
      for (let i = 0; i < 4; i++) drum(x, 0.438 + i * 0.081, 0.078, 0.252, 0.025, orange);
      sweep(
        [
          [x, 1.321, 0.08],
          [x, 1.391, -0.21],
          [s * 0.744, 1.334, -0.415],
          [s * 0.426, 1.097, -0.414],
        ],
        0.063,
        bronze,
      );
      sweep(
        [
          [x, 0.59, 0.213],
          [x, 0.611, 0.56],
          [s * 0.852, 0.421, 0.719],
          [s * 0.58, 0.267, 0.719],
        ],
        0.057,
        ochre,
      );
      // Compression unions on the return lines and flanged skid ports.
      rod([x, 0.61, 0.41], [x, 0.61, 0.505], 0.086, petrol, 6);
      rod([x, 0.61, 0.413], [x, 0.61, 0.44], 0.09, gold, 8);
      lathe(
        s * 0.58,
        0.183,
        0.719,
        [
          [0, 0.114],
          [0.054, 0.114, iron],
          [0.061, 0.084, chrome],
          [0.115, 0.084, bronze],
          [0.139, 0.067, gold],
        ],
        8,
      );
      for (const t of [-0.541, 0.592]) bolt(s * 1.089, 0.194, t, 0.061, ink);
    }
    valve(0, 1.618, -0.158, 0.263, 1.14);
    drum(0, 1.473, -0.274, 0.079, 0.189, bronze);
  });
  finish("Marine hydraulics • sea-glass accumulator and twin rams");
  // Lofting office. A sheer plan and a plan view of the same vessel, on
  // Prussian blue paper. All the lines follow the tilt of the trestle top.
  function drawing(w, d) {
    const white = 0xd7f6ec,
      pen = 0x75c5e2;
    const trace = (path, thick = 0.014, c = white, y = 0.014) =>
      line(
        path.map(([x, z]) => [x * w, z * d]),
        y,
        thick,
        c,
      );
    rect(0, 0, 0, w, d, 0x18548a);
    rect(0, 0.002, 0, w - 0.042, d - 0.042, 0x23679c);
    for (const s of both) {
      rect(0, 0.005, s * (d * 0.5 - 0.048), w - 0.09, 0.012, pen);
      rect(s * (w * 0.5 - 0.048), 0.005, 0, 0.012, d - 0.09, pen);
    }
    for (let i = 0; i < 10; i++) rect(w * (0.077 * i - 0.35), 0.006, -0.032 * d, 0.006, d * 0.67, 0x438bb0);
    for (const t of [-0.163, 0.178]) rect(0, 0.006, t * d, w * 0.81, 0.008, pen);
    trace(
      [
        [-0.37, -0.213],
        [0.19, -0.213],
        [0.365, -0.27],
        [0.269, -0.113],
        [0.198, -0.089],
        [-0.281, -0.089],
        [-0.37, -0.213],
      ],
      0.021,
    );
    trace([
      [-0.241, -0.219],
      [-0.241, -0.317],
      [-0.158, -0.317],
      [-0.158, -0.361],
      [0.003, -0.361],
      [0.049, -0.216],
    ]);
    trace(
      [
        [-0.343, -0.176],
        [0.135, -0.176],
        [0.33, -0.222],
      ],
      0.012,
      pen,
    );
    trace(
      [
        [-0.396, -0.056],
        [0.375, -0.056],
      ],
      0.009,
      pen,
    );
    for (const s of both) {
      const curve = stations.map(([z, b]) => [-0.347 + (z - 4.39) * 0.144, 0.178 + s * b * 0.072]);
      trace(curve, 0.017);
      trace([[-0.347, 0.178], curve[0]]);
    }
    for (const [z, b] of stations.slice(2, 12))
      rect(w * (-0.347 + (z - 4.39) * 0.144), 0.012, d * 0.178, 0.011, b * d * 0.128, pen);
    circle(-w * 0.158, 0.016, d * 0.178, d * 0.092, 0.018, white, 14);
    for (let j = 0; j < 3; j++) rect(w * 0.29, 0.018, d * (0.337 + j * 0.026), 0.244 - j * 0.04, 0.01, white);
  }
  function cup(x, y, z, c) {
    lathe(
      x,
      y,
      z,
      [
        [0, 0.083],
        [0.174, 0.094, c],
        [0.184, 0.091, ivory],
      ],
      12,
    );
    spot(x, y + 0.186, z, 0.072, walnut);
    sweep(
      [
        [x + 0.065, y + 0.14, z],
        [x + 0.144, y + 0.138, z],
        [x + 0.14, y + 0.071, z],
        [x + 0.064, y + 0.058, z],
      ],
      0.017,
      c,
      9,
    );
  }
  function angleLamp(x, y, z) {
    const a = [x, y + 0.046, z],
      b = [x - 0.09, y + 0.39, z - 0.093],
      t = [x + 0.294, y + 0.607, z];
    drum(x, y + 0.025, z, 0.135, 0.05, petrol, 16);
    for (const pt of [a, b, t]) rod([pt[0], pt[1], pt[2] - 0.045], [pt[0], pt[1], pt[2] + 0.045], 0.05, gold);
    for (const i of both) {
      const shift = ([u, v, w]) => [u + 0.026 * i, v, w];
      rod(shift(a), shift(b), 0.016, iron);
      rod(shift(b), shift(t), 0.016, petrol);
    }
    along(t, [x + 0.452, y + 0.421, z + 0.069], (h) => {
      lathe(
        0,
        0,
        0,
        [
          [0, 0.055],
          [0.046, 0.068, bronze],
          [0.084, 0.1, enamel],
          [h - 0.045, 0.164, petrol],
          [h, 0.182, gold],
          [h + 0.012, 0.152, lemon],
        ],
        16,
      );
    });
  }
  function blueprintRoll(x, y, z, len) {
    at(
      x,
      y,
      z,
      () => {
        drum(0, 0, 0, 0.067, len, cream);
        for (const a of both) {
          drum(0, a * len * 0.298, 0, 0.071, 0.042, vermilion);
          drum(0, a * len * 0.5, 0, 0.039, 0.012, bronze);
        }
      },
      0.097,
      0,
      half,
    );
  }
  at(4.5, 0, 6.5, () => {
    for (const s of both) {
      const x = 0.706 * s;
      block(x, 0.078, 0, 0.18, 0.144, 1.624, walnut, 0.044);
      for (const w of both) {
        bar([x, 0.107, 0.704 * w], [x, 0.793, 0.432 * w], 0.137, oak);
        rod([x - 0.11, 0.53, 0.532 * w], [x + 0.11, 0.53, 0.532 * w], 0.05, gold);
      }
      bar([x, 0.183, -0.641], [x, 0.747, 0.438], 0.072, bronze);
      bar([x, 0.183, 0.641], [x, 0.747, -0.438], 0.072, bronze);
    }
    block(0, 0.263, 0, 1.45, 0.137, 0.104, honey);
    at(
      0,
      0.863,
      0,
      () => {
        block(0, -0.077, 0, 1.921, 0.137, 1.857, oak, 0.052);
        block(0, 0.009, 0, 1.936, 0.063, 1.88, cane, 0.045);
        block(0, 0.059, 0.886, 1.931, 0.061, 0.083, bronze, 0.024);
        at(0.084, 0.049, 0.033, () => drawing(1.478, 1.282), -0.048);
        // T-square, bronze dividers, pencil and steel clips.
        block(-0.623, 0.099, 0.103, 0.066, 0.035, 1.316, lemon, 0.011);
        block(-0.623, 0.105, 0.756, 0.456, 0.054, 0.077, walnut, 0.012);
        for (let i = 0; i < 11; i++) rect(-0.645, 0.121, 0.65 - i * 0.107, 0.023, 0.01, bronze);
        for (const s of both) rod([0.594, 0.092, 0.11], [0.55 + s * 0.11, 0.092, 0.48], 0.02, gold, 6);
        bolt(0.594, 0.109, 0.11, 0.044, iron);
        rod([-0.225, 0.103, 0.756], [0.244, 0.103, 0.714], 0.024, orange, 6);
        rod([0.243, 0.103, 0.714], [0.291, 0.103, 0.709], 0.017, ink, 6);
        for (const x of [-0.407, 0.608]) block(x, 0.075, -0.61, 0.129, 0.031, 0.05, iron, 0.013);
        blueprintRoll(0.018, 0.135, -0.75, 1.028);
        cup(0.788, 0.052, -0.77, vermilion);
        angleLamp(-0.796, 0.049, -0.69);
      },
      0,
      0.176,
    );
  });
  finish("Dock’s trestle • ship lines, square, dividers and task lamp");

  function leaves(x, y, z, r) {
    lathe(x, y, z, [
      [0, r * 0.67],
      [r * 1.16, r * 0.914, oxide],
      [r * 1.27, r, orange],
      [r * 1.43, r, cream],
    ]);
    spot(x, y + r * 1.44, z, r * 0.875, walnut);
    for (let i = 0; i < 14; i++) {
      const a = i * 2.4,
        k = i % 3,
        len = r * (1.29 + 0.44 * random() - 0.26 * k);
      const h = r * (0.47 + 0.758 * k + random() * 0.355);
      const c = pick([0x23795c, 0x64af43, 0x9cc83c, 0x34a66b, 0x71bf59]);
      at(
        x,
        y + r * 1.44,
        z,
        () => {
          const base = [0, 0, 0],
            tip = [len, h * 0.68, 0],
            mid = [len * 0.52, h, 0];
          for (const s of both) {
            const edge = [len * 0.52, h * 0.79, r * 0.36 * s];
            const l = s === 1 ? [base, edge, mid] : [base, mid, edge];
            const t = s === 1 ? [mid, edge, tip] : [mid, tip, edge];
            face(l, [petrol, c, c]);
            face(t, [c, c, dye(c, 1.34)]);
            face(l.reverse(), petrol);
            face(t.reverse(), c);
          }
        },
        a,
      );
    }
  }
  function journal(x, y, z, c, a = 0) {
    at(
      x,
      y,
      z,
      () => {
        block(0, 0.059, 0, 0.321, 0.098, 0.392, cream);
        for (const t of [0.012, 0.111]) block(0, t, 0, 0.341, 0.021, 0.414, c, 0.015);
        block(-0.163, 0.059, 0, 0.033, 0.119, 0.406, c, 0.013);
        rect(0, 0.124, -0.07, 0.166, 0.066, cane);
      },
      a,
    );
  }
  function consoleDesk(z, i) {
    at(0.5, 0, z, () => {
      for (const x of [-0.812, 0.812]) {
        block(x, 0.397, 0, 0.108, 0.766, 0.753, petrol, 0.034);
        block(x, 0.103, 0, 0.154, 0.182, 0.807, iron, 0.033);
        block(x, 0.653, 0, 0.146, 0.19, 0.769, enamel, 0.018);
      }
      block(0, 0.556, -0.28, 1.612, 0.246, 0.093, oak);
      block(0, 0.792, 0, 1.91, 0.135, 0.935, oak, 0.063);
      block(0, 0.871, 0, 1.938, 0.074, 0.959, honey, 0.045);
      for (let j = 0; j < 2; j++) rect(0, 0.91, -0.148 + j * 0.305, 1.84, 0.011, oak);
      // Curved case, inset phosphor, tilt stand and a stepped keyboard.
      const x = -0.447;
      block(x, 0.942, -0.147, 0.58, 0.077, 0.438, iron, 0.038);
      block(x, 1.185, -0.199, 0.627, 0.479, 0.425, cream, 0.082);
      front(
        x,
        1.197,
        -0.017,
        () => {
          block(0, 0.015, 0, 0.674, 0.139, 0.522, 0xffe9ac, 0.066);
          block(0, 0.087, -0.025, 0.573, 0.034, 0.372, iron, 0.049);
          block(0, 0.11, -0.025, 0.514, 0.025, 0.323, ocean, 0.04);
          if (i === 0) {
            line(
              [
                [-0.207, -0.07],
                [0.188, -0.07],
                [0.067, 0.032],
                [-0.124, 0.032],
                [-0.207, -0.07],
              ],
              0.127,
              0.022,
              glass,
            );
            rect(-0.071, 0.128, -0.123, 0.125, 0.054, tide);
          } else if (i === 1) {
            for (let j = 0; j < 5; j++)
              rect(0.05, 0.127, j * 0.043 - 0.133, 0.314 - 0.038 * (j % 3), 0.019, glass);
            rect(-0.17, 0.127, -0.061, 0.062, 0.133, sky);
          } else {
            circle(-0.062, 0.127, -0.025, 0.128, 0.016, tide, 17);
            line(
              [
                [-0.067, -0.023],
                [0.037, -0.11],
              ],
              0.128,
              0.021,
              glass,
            );
            for (const a of [-0.096, -0.025, 0.046]) rect(0.141, 0.127, a, 0.087, 0.021, lemon);
          }
          spot(0.216, 0.09, 0.204, 0.023, enamel, 8);
          rect(-0.13, 0.09, 0.203, 0.197, 0.018, bronze);
        },
        0.255,
      );
      block(x, 0.947, 0.303, 0.64, 0.069, 0.237, cream, 0.027);
      for (let j = 0; j < 3; j++)
        for (let k = 0; k < 8; k++)
          rect(
            x - 0.247 + k * 0.071,
            0.985,
            0.234 + j * 0.062,
            0.056,
            0.044,
            j === 2 && k > 1 && k < 6 ? steel : iron,
          );
      if (i === 0) {
        leaves(0.656, 0.91, -0.171, 0.176);
        journal(0.28, 0.914, 0.126, vermilion, -0.141);
      } else if (i === 1) {
        journal(0.527, 0.914, -0.144, petrol, 0.064);
        journal(0.49, 1.037, -0.166, oxide, -0.07);
        cup(0.202, 0.912, 0.217, ivory);
        rod([0.445, 0.945, 0.227], [0.836, 0.945, 0.314], 0.025, gold);
      } else {
        at(0.433, 0.916, 0.066, () => drawing(0.723, 0.516), 0.092);
        blueprintRoll(0.458, 1.007, -0.283, 0.676);
        blueprintRoll(0.378, 0.991, 0.343, 0.602);
      }
    });
    finish(["Loft • hull design", "Loft • manifests", "Loft • soundings"][i]);
  }
  [5, 8, 11].forEach(consoleDesk);

  // A finished mail steamer on the display cabinet beside the stairs.
  at(0.5, 0, 2, () => {
    block(0, 0.094, 0, 1.81, 0.182, 0.764, walnut, 0.045);
    block(0, 0.484, 0, 1.887, 0.69, 0.847, enamel, 0.057);
    for (const s of both) {
      block(0.455 * s, 0.487, 0.421, 0.831, 0.54, 0.052, petrol, 0.022);
      block(0.455 * s, 0.502, 0.456, 0.724, 0.353, 0.049, oak, 0.031);
      block(0.455 * s, 0.51, 0.498, 0.341, 0.102, 0.035, gold, 0.014);
    }
    block(0, 0.857, 0, 1.959, 0.144, 0.925, honey, 0.055);
    block(0, 0.967, 0, 1.642, 0.1, 0.62, walnut, 0.043);
    for (const s of both) rod([0.412 * s, 0.988, 0], [0.412 * s, 1.183, 0], 0.039, gold);
    // Tiered rails, twin funnels and tiny pennant.
    for (const [y, w, d, c] of [
      [1.155, 1.13, 0.348, oxide],
      [1.237, 1.349, 0.393, ocean],
      [1.304, 1.523, 0.428, cream],
    ])
      block(0, y, 0, w, 0.081, d, c, 0.172);
    block(-0.053, 1.433, 0, 0.858, 0.203, 0.337, ivory, 0.059);
    for (let i = 0; i < 6; i++) block(-0.379 + i * 0.129, 1.437, 0.168, 0.086, 0.081, 0.027, ocean, 0.013);
    block(-0.049, 1.541, 0, 0.964, 0.035, 0.375, gold, 0.016);
    for (const x of [-0.27, 0.021]) {
      drum(x, 1.658, 0, 0.081, 0.227, vermilion);
      drum(x, 1.772, 0, 0.089, 0.058, ink);
    }
    rod([0.443, 1.337, 0], [0.443, 1.953, 0], 0.019, bronze);
    face(
      [
        [0.442, 1.784, 0],
        [0.442, 1.948, 0],
        [0.135, 1.88, 0],
      ],
      vermilion,
    );
  });
  finish("Display cabinet • mail steamer");

  // Recess the first riser behind the landing. Actors occupy the centre
  // of the warp tile at floor level on the return from upstairs.
  const stair = map.warps.find((w) => w.to === "9.1");
  function northWall(x, w, c) {
    block(x, 1.512, 0.181, w, 3.084, 1.339, c, 0.075);
    block(x, 0.497, 0.906, w, 0.997, 0.178, petrol, 0.023);
    block(x, 0.124, 1.007, w, 0.194, 0.089, iron, 0.02);
    block(x, 1.011, 0.967, w, 0.12, 0.283, honey, 0.025);
    block(x, 2.881, 0.886, w, 0.144, 0.159, oak, 0.023);
    block(x, 3.063, 0.18, w + 0.051, 0.195, 1.411, iron, 0.06);
    block(x, 3.163, 0.633, w, 0.032, 0.135, chrome);
    for (let i = 0; i < w - 0.6; i += 0.638)
      block(x - w / 2 + i + 0.327, 0.5, 0.997, 0.042, 0.789, 0.02, enamel);
  }
  northWall(0.797, 2.594, cream);
  northWall(4.969, 2.126, cream);
  northWall(13.24, 14.52, 0x98c8ba);
  // The cut roof exposes the bundled supply and return mains over the
  // machine hall. Strap the two pipes to the same beams as the crane.
  for (const [x, w] of [
    [0.799, 2.415],
    [4.966, 1.955],
  ]) {
    block(x, 3.167, 0.018, w, 0.062, 0.796, petrol, 0.042);
    for (const s of both) {
      block(x + s * (w / 2 - 0.094), 3.196, 0.021, 0.125, 0.068, 1.143, steel, 0.017);
      for (const z of [-0.408, 0.444]) bolt(x + s * (w / 2 - 0.094), 3.242, z, 0.036, ink);
    }
  }
  for (const [z, r, c] of [
    [-0.188, 0.104, bronze],
    [0.181, 0.073, enamel],
  ]) {
    const y = 3.153 + r;
    rod([6.262, y, z], [20.021, y, z], r, c, 12);
    for (const x of [6.274, 8.718, 11.047, 13.417, 16.573, 19.988])
      rod([x - 0.052, y, z], [x + 0.052, y, z], r + 0.022, c === bronze ? ochre : chrome, 10);
    for (const s of both) {
      const x = s < 0 ? 6.266 : 20.017;
      const elbow = range(5, (i) => {
        const a = (i * PI) / 8;
        return [x + s * 0.212 * sin(a), y - 0.212 * (1 - cos(a)), z];
      });
      sweep(elbow, r, c, 8, false, 10);
    }
  }
  for (const x of [7.144, 10.816, 14.692, 18.411]) {
    block(x, 3.29, 0, 0.145, 0.24, 0.892, iron, 0.024);
    block(x, 3.424, 0, 0.154, 0.064, 0.945, steel, 0.023);
    for (const s of both) bolt(x, 3.461, s * 0.368, 0.045, ink);
  }
  finish("North wall • exposed water mains");

  // Deep sills and clear coastal light. The glass has a baked seascape,
  // with the mullions and sunshades standing proud of the coloured panes.
  function harbour(x, w, count, sail) {
    front(x, 1.98, 0.878, () => {
      block(0, 0, 0, w, 0.111, 1.618, ink, 0.055);
      const u = w / 2 - 0.09;
      face(
        [
          [-u, 0.065, 0.18],
          [u, 0.065, 0.18],
          [u, 0.065, -0.693],
          [-u, 0.065, -0.693],
        ],
        [0xfff7c7, 0xfff7c7, 0x5ac8f0, 0x64c0ea],
      );
      face(
        [
          [-u, 0.065, 0.689],
          [u, 0.065, 0.689],
          [u, 0.065, 0.166],
          [-u, 0.065, 0.166],
        ],
        [0x2e96b0, 0x51c4c4, 0x78dece, 0x8de4d5],
      );
      if (sail) spot(u * 0.713, 0.073, -0.284, 0.222, dye(0xfff9c3, 1.44), 24);
      for (let j = 0; j < count; j++) {
        const a = -u + 0.45 + (j * (2 * u - 0.77)) / count,
          b = -0.31 + 0.243 * sin(j * 13.76 + x);
        spot(a, 0.076, b, 0.303, ivory, 12, 0.049);
        spot(a + 0.073, 0.076, b - 0.039, 0.118, ivory, 12, 0.102);
        spot(a - 0.063, 0.076, b - 0.028, 0.083, ivory, 10, 0.066);
      }
      for (let i = 0; i < 18; i++) {
        const a = (random() - 0.5) * (2 * u - 0.34),
          z = 0.2 + random() * 0.441;
        rect(a, 0.077, z, 0.068 + random() * 0.238, 0.017, i % 2 ? glass : cream);
      }
      // A dark headland and a pair of white sails on the horizon.
      for (const s of both) {
        const shore = [
          [s * u, 0.081, 0.202],
          [s * (u - 0.56), 0.081, 0.202],
          [s * (u - 0.26), 0.081, 0.071],
          [s * u, 0.081, 0.018],
        ];
        face(s < 0 ? shore : shore.reverse(), 0x459b98);
      }
      if (sail)
        at(-u * 0.283, 0.081, 0, () => {
          face(
            [
              [-0.264, 0.01, 0.282],
              [-0.192, 0.01, 0.37],
              [0.182, 0.01, 0.37],
              [0.249, 0.01, 0.282],
            ],
            oxide,
          );
          face(
            [
              [-0.163, 0.01, 0.261],
              [0.022, 0.01, 0.261],
              [0.022, 0.01, -0.126],
            ],
            ivory,
          );
          face(
            [
              [0.051, 0.01, 0.261],
              [0.203, 0.01, 0.261],
              [0.051, 0.01, 0.011],
            ],
            lemon,
          );
        });
      for (let i = 0; i <= count; i++)
        block((i / count - 0.5) * (w - 0.107), 0.144, 0, 0.094, 0.168, 1.546, cream, 0.024);
      block(0, 0.123, -0.648, w, 0.145, 0.078, cream, 0.02);
      block(0, 0.133, 0.656, w, 0.176, 0.103, cream, 0.02);
      block(0, 0.178, 0.798, w + 0.114, 0.43, 0.129, honey, 0.033);
    });
  }
  harbour(0.77, 2.182, 2, false);
  harbour(13.845, 4.923, 4, true);
  harbour(18.532, 3.087, 3, false);
  finish("North lights • Slateport harbour");

  at(stair.x, 0, stair.z, () => {
    block(0, 1.421, -1.442, 1.973, 2.876, 0.117, midnight);
    for (let i = 0; i < 8; i++) {
      const z = -0.47 - i * 0.122,
        h = 0.165 * (i + 1);
      block(0, h / 2, z, 1.532, h, 0.122, petrol);
      block(0, h + 0.03, z, 1.565, 0.064, 0.13, i === 0 ? gold : cane, 0.017);
      rect(0, h + 0.066, z + 0.04, 1.451, 0.026, cream);
    }
    for (const s of both) {
      block(s * 0.947, 1.358, -0.881, 0.379, 2.734, 1.181, oak, 0.048);
      block(s * 0.892, 0.543, -0.039, 0.25, 1.076, 0.914, enamel, 0.048);
      rod([s * 0.817, 0.821, 0.341], [s * 0.817, 2.16, -1.272], 0.067, gold);
      for (let i = 0; i < 3; i++) {
        const z = 0.323 - 0.642 * i;
        rod([s * 0.817, 0.1, z], [s * 0.817, 0.859 + 0.531 * i, z], 0.044, bronze);
      }
      block(s * 0.884, 0.545, 0.329, 0.284, 1.109, 0.258, iron, 0.043);
      block(s * 0.884, 1.114, 0.329, 0.317, 0.12, 0.307, gold, 0.048);
    }
    // Floor number is on the upper landing, clear of the returning player.
    front(0, 2.155, -1.367, () => {
      block(0, 0.01, 0, 1.383, 0.092, 0.727, petrol, 0.044);
      for (const pts of [
        [
          [-0.595, 0.04],
          [-0.449, -0.15],
          [-0.304, 0.04],
        ],
        [
          [-0.449, -0.134],
          [-0.449, 0.193],
        ],
        [
          [-0.159, -0.126],
          [-0.111, -0.184],
          [0.016, -0.184],
          [0.068, -0.127],
          [0.068, -0.064],
          [-0.144, 0.173],
          [0.103, 0.173],
        ],
        [
          [0.262, 0.198],
          [0.262, -0.179],
          [0.528, -0.179],
        ],
        [
          [0.262, -0.016],
          [0.469, -0.016],
        ],
      ])
        line(pts, 0.061, 0.057, cream);
    });
    for (const t of [0.127, 0.387])
      line(
        [
          [-0.24, t],
          [0, t - 0.18],
          [0.24, t],
        ],
        0.014,
        0.074,
        cream,
      );
  });
  leaves(5.014, 0.002, 1.218, 0.336);
  finish("Companionway to 2F");

  function column(x, z, h) {
    block(x, h * 0.491, z, 0.553, h * 0.982, 0.614, iron, 0.048);
    block(x, h * 0.465, z + 0.313, 0.341, h * 0.669, 0.032, steel, 0.014);
    for (const s of both) block(x + s * 0.249, h * 0.499, z + 0.31, 0.081, h * 0.959, 0.097, chrome, 0.022);
    block(x, 0.167, z, 0.704, 0.354, 0.759, petrol, 0.052);
    block(x, 0.376, z, 0.681, 0.087, 0.737, gold, 0.024);
    block(x, h - 0.121, z, 0.727, 0.234, 0.784, enamel, 0.046);
    block(x, h + 0.027, z, 0.706, 0.083, 0.73, chrome, 0.025);
    for (const s of both) {
      bolt(x + s * 0.25, h + 0.077, z - 0.245, 0.04, iron);
      bolt(x + s * 0.25, h + 0.077, z + 0.245, 0.04, iron);
    }
  }
  // Waist-high cutaway of the divider, leaving the two-tile opening at
  // rows 9 and 10 completely unobstructed. Copper service lines face the yard.
  for (const [a, b, h] of [
    [-0.5, 8.444, 1.148],
    [10.55, 14.485, 0.78],
  ]) {
    const z = (a + b) / 2,
      d = b - a;
    block(6, h / 2, z, 0.442, h, d, 0x73aba5, 0.043);
    block(6, 0.107, z, 0.57, 0.215, d, petrol, 0.041);
    block(6, h, z, 0.538, 0.181, d, iron, 0.048);
    block(6, h + 0.123, z, 0.562, 0.079, d, honey, 0.027);
    rect(6.125, h + 0.166, z, 0.034, d - 0.04, cream);
    for (const y of [0.313, 0.534]) {
      rod([6.295, y, a + 0.33], [6.295, y, b - 0.334], 0.066, bronze);
      for (let j = a + 0.832; j < b - 0.48; j += 1.23) rod([6.295, y, j], [6.295, y, j + 0.095], 0.086, gold);
    }
    for (let t = a + 0.897; t < b - 0.67; t += 1.297) {
      block(5.736, h / 2, t, 0.146, h, 0.114, cream, 0.023);
      rect(6, h + 0.168, t, 0.502, 0.061, bronze);
    }
  }
  column(6, 0.76, 3.093);
  column(6, 4.014, 1.777);
  column(6, 8.016, 1.39);
  column(6, 10.987, 0.89);
  column(6, 14.064, 1.154);
  finish("Loft partition • service lines and cutaway jambs");

  // Low backstop. The whole row behind this beam is a playable aisle.
  block(10.613, 0.424, 4, 8.354, 0.831, 0.517, iron, 0.045);
  block(10.613, 0.841, 4, 8.425, 0.104, 0.661, steel, 0.024);
  rect(10.61, 0.901, 4, 8.128, 0.104, lemon);
  for (let i = 0; i < 8; i++) {
    const x = 7.048 + i;
    block(x, 0.44, 4.263, 0.857, 0.524, 0.047, petrol, 0.021);
    for (const s of both) {
      bolt(x + s * 0.332, 0.91, 4.193, 0.041, ink);
      bolt(x + s * 0.332, 0.91, 3.807, 0.041, ink);
    }
  }
  column(15, 4.052, 1.152);
  column(15, 5.02, 1.624);
  block(15, 0.167, 4.54, 0.566, 0.315, 0.52, petrol);
  finish("Machine bed • low backstop and east standard");

  // East end of the runway crane. The cable blocks and hooks stay entirely
  // over the rear ledge. The crane never crosses the player's camera.
  function hook(x, y) {
    const z = 1.261;
    block(x, 3.175, z, 0.621, 0.214, 0.42, iron, 0.039);
    for (const s of both) {
      rod([x + s * 0.163, 3.321, z - 0.176], [x + s * 0.163, 3.321, z + 0.176], 0.123, bronze, 12);
      rod([x + s * 0.145, 3.12, z], [x + s * 0.145, y + 0.15, z], 0.034, ink);
    }
    block(x, y + 0.115, z, 0.449, 0.517, 0.259, ochre, 0.084);
    front(x, y + 0.162, z + 0.103, () => {
      drum(0, 0.016, 0, 0.222, 0.084, gold, 16);
      circle(0, 0.061, 0, 0.155, 0.021, bronze, 16);
      bolt(0, 0.084, 0, 0.079, ink);
      for (const s of both) bolt(s * 0.154, 0.046, 0.241, 0.03, iron);
    });
    drum(x, y - 0.163, z, 0.092, 0.16, iron);
    sweep(
      [
        [x, y - 0.229, z],
        [x + 0.018, y - 0.3, z],
        [x + 0.184, y - 0.465, z],
        [x + 0.116, y - 0.624, z],
        [x - 0.109, y - 0.612, z],
        [x - 0.189, y - 0.434, z],
      ],
      0.063,
      vermilion,
      17,
    );
    rod([x - 0.191, y - 0.44, z], [x - 0.187, y - 0.361, z], 0.062, gold);
  }
  block(18.29, 3.175, 1.054, 4.55, 0.2, 0.57, ochre, 0.043);
  for (let i = 0; i < 11; i++) {
    const x = 16.22 + i * 0.411;
    line(
      [
        [x, 1.299],
        [x + 0.184, 0.809],
      ],
      3.282,
      0.169,
      ink,
    );
  }
  hook(17, 1.886);
  hook(20, 2.326);
  for (const x of [7.056, 16.59, 20.269]) {
    block(x, 1.502, 0.942, 0.229, 2.985, 0.255, iron, 0.025);
    block(x, 1.616, 1.093, 0.096, 2.443, 0.069, chrome);
  }
  front(5.025, 2.024, 0.923, () => {
    drum(0, 0, 0, 0.445, 0.144, bronze, 24);
    circle(0, 0.074, 0, 0.405, 0.052, gold);
    spot(0, 0.078, 0, 0.371, ivory, 24);
    for (let i = 0; i < 12; i++)
      line(
        [0.276, 0.342].map((r) => [r * cos((i * PI) / 6), r * sin((i * PI) / 6)]),
        0.082,
        0.025,
        petrol,
      );
    line(
      [
        [-0.17, -0.102],
        [0, 0],
        [0.203, -0.177],
      ],
      0.089,
      0.041,
      ink,
    );
    spot(0, 0.095, 0, 0.051, vermilion);
  });
  finish("Travelling crane • lifting blocks and brass clock");

  function vents(x, y, z, w, count) {
    for (let i = 0; i < count; i++) {
      const v = y + i * 0.09;
      block(x, v, z, w, 0.043, 0.028, ink, 0.01);
      block(x, v + 0.024, z + 0.018, w + 0.028, 0.024, 0.039, chrome);
    }
  }
  function switchBank(x, y, z, count) {
    for (let i = 0; i < count; i++) {
      const u = x + i * 0.147;
      block(u, y, z, 0.095, 0.192, 0.03, midnight, 0.012);
      block(
        u,
        y + (i % 3 === 0 ? 0.037 : -0.039),
        z + 0.028,
        0.072,
        0.084,
        0.053,
        i % 3 === 0 ? vermilion : cream,
        0.014,
      );
    }
  }
  at(9, 0, 1.037, () => {
    for (let i = -1; i < 2; i++) {
      const c = [enamel, chrome, ochre][i + 1];
      block(i, 0.113, 0, 0.967, 0.233, 0.848, iron, 0.04);
      block(i, 1.031, 0, 0.968, 1.69, 0.788, c, 0.069);
      block(i, 1.891, 0, 0.966, 0.069, 0.849, cream, 0.034);
      block(i, 0.991, 0.387, 0.847, 1.397, 0.057, iron, 0.022);
      for (const s of both) bolt(i + s * 0.391, 1.936, 0.282, 0.038, bronze);
      if (i < 1) {
        block(i, 1.175, 0.421, 0.756, 0.916, 0.059, c, 0.028);
        if (i === -1) {
          for (const a of both) gauge(i + a * 0.186, 1.368, 0.473, 0.154, 0.16, -1.44 + a * 0.613);
          switchBank(i - 0.287, 0.926, 0.473, 5);
        } else {
          block(i, 1.307, 0.467, 0.613, 0.389, 0.035, ink, 0.032);
          front(i, 1.307, 0.493, () => {
            line(
              [
                [-0.26, 0],
                [-0.132, 0],
                [-0.089, -0.091],
                [0.029, 0.123],
                [0.091, -0.067],
                [0.144, 0],
                [0.267, 0],
              ],
              0.012,
              0.024,
              tide,
            );
          });
          for (let j = 0; j < 4; j++)
            rod(
              [i - 0.23 + j * 0.152, 0.936, 0.45],
              [i - 0.23 + j * 0.152, 0.936, 0.519],
              0.046,
              [gold, vermilion, tide, gold][j],
            );
        }
        vents(i, 0.398, 0.435, 0.558, 3);
      } else {
        for (let j = 0; j < 3; j++) {
          block(i, 0.564 + j * 0.435, 0.422, 0.746, 0.377, 0.111, j === 1 ? vermilion : gold, 0.036);
          block(i, 0.636 + j * 0.435, 0.499, 0.318, 0.042, 0.073, iron, 0.011);
          block(i, 0.506 + j * 0.435, 0.479, 0.173, 0.052, 0.01, ivory);
        }
      }
    }
  });
  finish("Switchgear • metering, load trace and tool drawers");

  // The pressure station extends up to the technician's toe line at z=6.5.
  at(9.496, 0, 5.435, () => {
    block(0, 0.104, 0, 1.934, 0.212, 1.946, iron, 0.098);
    block(0, 0.262, 0, 1.811, 0.134, 1.786, steel, 0.051);
    lathe(
      -0.346,
      0.323,
      -0.247,
      [
        [0, 0.476],
        [0.107, 0.529, iron],
        [0.168, 0.498, cream],
        [0.994, 0.494, enamel],
        [1.055, 0.52, petrol],
        [1.119, 0.516, cream],
        [1.241, 0.437, tide],
        [1.311, 0.298, tide],
        [1.342, 0.141, glass],
      ],
      20,
    );
    drum(-0.346, 1.698, -0.247, 0.164, 0.086, bronze);
    valve(-0.346, 1.843, -0.247, 0.226, 1.3);
    for (const h of [0.679, 1.193]) drum(-0.346, h, -0.247, 0.501, 0.038, gold, 20);
    for (const [i, x] of [0.268, 0.626].entries()) {
      const t = i * 0.163;
      sweep(
        [
          [x, 0.392, -0.414],
          [x, 1.039 + t, -0.414],
          [x, 1.243 + t, -0.334],
          [x, 1.255 + t, 0.072],
          [x, 1.127, 0.44],
        ],
        0.102,
        i ? bronze : vermilion,
        14,
        false,
        9,
      );
      drum(x, 0.697, -0.414, 0.131, 0.148, chrome);
    }
    block(0.423, 0.659, 0.554, 0.915, 0.73, 0.667, petrol, 0.087);
    front(
      0.423,
      1.064,
      0.579,
      () => {
        block(0, 0, 0, 0.919, 0.138, 0.714, gold, 0.051);
        block(0, 0.079, 0, 0.84, 0.034, 0.62, iron, 0.032);
        for (const s of both) gauge(s * 0.193, 0.111, -0.137, 0.151, half, -1.2 + s * 0.45);
        for (let i = 0; i < 4; i++) {
          const x = -0.294 + 0.192 * i;
          drum(x, 0.137, 0.149, 0.075, 0.08, midnight);
          drum(x, 0.191, 0.149, 0.062, 0.045, [vermilion, lemon, tide, vermilion][i]);
        }
      },
      0.881,
    );
    vents(0.434, 0.451, 0.894, 0.579, 4);
    block(-0.489, 0.603, 0.547, 0.752, 0.603, 0.642, cream, 0.064);
    vents(-0.489, 0.395, 0.874, 0.534, 5);
    sweep(
      [
        [-0.595, 1.155, -0.03],
        [-0.602, 1.314, 0.345],
        [-0.578, 1.246, 0.561],
        [-0.533, 0.862, 0.642],
      ],
      0.094,
      chrome,
      16,
      false,
      10,
    );
    sweep(
      [
        [0.66, 0.557, -0.568],
        [0.976, 0.693, -0.568],
        [1.427, 0.73, -0.464],
        [1.526, 1.573, -0.41],
        [1.85, 1.78, -0.377],
      ],
      0.068,
      ink,
      18,
    );
  });
  finish("Scientist’s station • hydraulic pack, pressure gauges and controls");

  function spanner(x, y, z, a, len) {
    at(
      x,
      y,
      z,
      () => {
        const r = len * 0.144;
        block(0, r * 0.32, 0, r * 0.74, r * 0.466, len * 0.809, chrome, r * 0.25);
        rect(0, r * 0.57, 0, r * 0.354, len * 0.614, steel);
        for (const s of both) {
          const t = len * 0.419 * s;
          drum(0, r * 0.325, t, r, r * 0.54, chrome);
          spot(0, r * 0.61, t, r * 0.598, ink, 6);
        }
      },
      a,
    );
  }
  function mallet(x, y, z, a) {
    at(
      x,
      y,
      z,
      () => {
        rod([0, 0.056, 0.302], [0, 0.056, -0.21], 0.042, oak);
        rod([0, 0.056, 0.298], [0, 0.056, 0.107], 0.055, vermilion);
        block(0, 0.081, -0.201, 0.327, 0.146, 0.123, iron, 0.022);
        for (const s of both) block(s * 0.164, 0.081, -0.201, 0.049, 0.153, 0.142, chrome, 0.014);
      },
      a,
    );
  }
  // Socket drawers and hand tools on the back of the press.
  at(7.972, 0, 4.967, () => {
    block(0, 0.443, 0, 0.921, 0.875, 0.893, iron, 0.052);
    for (let i = 0; i < 3; i++) {
      block(0, 0.209 + i * 0.232, 0.441, 0.803, 0.198, 0.039, vermilion, 0.018);
      block(0, 0.237 + i * 0.232, 0.479, 0.379, 0.059, 0.064, chrome, 0.017);
    }
    block(0, 0.919, 0, 0.954, 0.136, 0.943, honey, 0.037);
    block(0, 1.468, -0.363, 0.962, 1.127, 0.116, walnut, 0.043);
    front(
      0,
      1.516,
      -0.296,
      () => {
        block(0, 0, 0, 0.876, 0.056, 0.916, bronze, 0.017);
        for (let i = 0; i < 4; i++) {
          const u = i * 0.208 - 0.312;
          rod([u, 0.011, -0.34], [u, 0.126, -0.34], 0.031, gold);
          if (i === 0) mallet(u, 0.036, -0.052, 0);
          else spanner(u, 0.036, -0.036 + 0.052 * (i - 1), 0, 0.64 - 0.114 * (i - 1));
        }
      },
      0.043,
    );
    spanner(-0.234, 0.994, 0.153, 0.131, 0.459);
    for (const k of [-1, 0, 1]) bolt(0.148 + k * 0.097, 1.008, 0.089, 0.045, iron);
    cup(0.201, 0.989, -0.11, cream);
  });
  at(7, 0, 5.524, () => {
    block(0, 0.094, 0, 0.86, 0.18, 1.831, iron, 0.049);
    drum(0, 0.24, 0.25, 0.38, 0.151, ochre);
    lathe(
      0,
      0.255,
      0.257,
      [
        [0, 0.299],
        [0.157, 0.323, bronze],
        [0.64, 0.298, vermilion],
        [0.702, 0.332, oxide],
        [0.771, 0.327, gold],
        [1.131, 0.148, chrome],
        [1.213, 0.206, iron],
      ],
      16,
    );
    for (const s of both) {
      const x = s * 0.319;
      block(x, 0.839, -0.163, 0.114, 1.505, 0.17, ochre, 0.016);
      for (let i = 0; i < 3; i++)
        bar([x, 0.314 + i * 0.366, -0.263], [-x, 0.68 + i * 0.366, -0.263], 0.068, gold);
    }
    block(0, 1.541, -0.167, 0.808, 0.143, 0.298, vermilion, 0.034);
    block(0, 1.487, 0.256, 0.464, 0.116, 0.347, iron, 0.033);
    valve(0, 0.777, 0.554, 0.206, 0.214);
    sweep(
      [
        [0, 1.546, -0.172],
        [0, 1.743, -0.407],
        [0, 1.667, -0.623],
        [0, 0.161, -0.714],
      ],
      0.046,
      ink,
    );
  });
  finish("Fitters’ bench and bottle press");

  // Only the feet of the red lifting towers (0x257) block travel. Their
  // tops in the cartridge project over up to three rows of open floor.
  function jack(x, z, h) {
    at(x, 0, z, () => {
      block(0, 0.071, 0, 0.911, 0.147, 0.911, ink, 0.089);
      block(0, 0.188, 0, 0.788, 0.106, 0.782, ochre, 0.046);
      drum(0, 0.39, 0, 0.283, 0.449, enamel, 16);
      drum(0, 0.636, 0, 0.32, 0.101, bronze, 16);
      drum(0, 0.727, 0, 0.229, 0.128, chrome, 16);
      drum(0, (h + 0.72) / 2, 0, 0.116, h - 0.72, steel);
      for (const s of both) {
        for (const u of both) {
          block(0.309 * s, h / 2 + 0.086, 0.232 * u, 0.084, h - 0.241, 0.087, vermilion, 0.016);
          bolt(0.333 * s, 0.245, 0.333 * u, 0.041, chrome);
        }
        bar([-0.304 * s, 0.284, 0.238 * s], [0.304 * s, h - 0.086, 0.238 * s], 0.074, orange);
        bar([0.31 * s, 0.277, -0.251], [0.31 * s, h - 0.049, 0.251], 0.065, oxide);
      }
      block(0, h - 0.044, 0, 0.81, 0.134, 0.664, gold, 0.046);
      block(0, h + 0.07, 0, 0.712, 0.119, 0.565, iron, 0.037);
      for (const s of both) {
        bar([0.178 * s, h + 0.112, 0], [0.295 * s, h + 0.229, 0], 0.123, chrome, 0.553);
        rect(s * 0.28, h + 0.264, 0, 0.076, 0.488, lemon);
      }
      for (let i = 0; i < 4; i++) block(-0.273 + i * 0.181, h - 0.041, 0.333, 0.086, 0.102, 0.013, ink);
      gauge(0, 0.47, 0.277, 0.123, 0.37, -1.65);
    });
  }
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) if (map.tile(x, z) === 0x257) jack(x, z, x === 10 ? 1.19 : 0.943);
  finish("Forward lifting jacks • stepped steel saddles");

  // Cargo stock follows the actual stepped piles of steel. Each rolled
  // I-section has two distinct flanges, a web and exposed cut ends.
  function beams(x, lo, hi, layers) {
    const d = hi - lo + 0.864,
      z = (lo + hi) / 2;
    for (const s of both) block(x, 0.061, z + s * d * 0.321, 0.949, 0.123, 0.169, walnut, 0.02);
    let h = 0.119;
    for (let j = 0; j < layers; j++) {
      for (const s of both) {
        const u = x + 0.203 * s,
          end = d - 0.037 * j - 0.021 * (s + 1);
        const c = pick([0xb85037, 0x914333, 0xdb743f, 0xbf5d37]);
        block(u, h + 0.144, z, 0.085, 0.193, end, oxide);
        block(u, h + 0.037, z, 0.406, 0.068, end, c);
        block(u, h + 0.253, z, 0.406, 0.075, end, c, 0.014);
        rect(u - 0.163, h + 0.294, z, 0.018, end - 0.06, 0xff9653);
        for (let i = 0; i < 4; i++) {
          const t = z + (random() - 0.5) * (end - 0.237);
          rect(
            u + (random() - 0.5) * 0.246,
            h + 0.295,
            t,
            0.016 + 0.013 * random(),
            0.052 + 0.104 * random(),
            i === 1 ? orange : oxide,
          );
        }
        block(u, h + 0.251, z + end / 2, 0.275, 0.03, 0.012, honey);
      }
      h += 0.298;
    }
    for (const s of both) {
      const t = z + s * d * 0.32;
      block(x, h * 0.5, t, 0.91, h + 0.035, 0.098, iron, 0.019);
      rect(x, h + 0.021, t, 0.862, 0.048, chrome);
      block(x, h + 0.036, t, 0.178, 0.056, 0.134, bronze, 0.02);
    }
    return h + 0.026;
  }
  function rope(x, y, z, r) {
    const loop = range(65, (i) => {
      const a = (i * tau) / 16,
        k = r * (0.277 + (0.72 * i) / 64);
      return [x + k * cos(a), y + r * 0.13, z + 0.915 * k * sin(a)];
    });
    sweep(
      [...loop, [x + r * 0.946, y + 0.044, z + r * 0.787], [x + r * 0.453, y + 0.042, z + r * 1.57]],
      r * 0.105,
      cane,
      72,
      false,
      6,
    );
  }
  function toolCaddy(x, y, z, a) {
    at(
      x,
      y,
      z,
      () => {
        block(0, 0.095, 0, 0.721, 0.184, 0.391, oxide, 0.042);
        block(0, 0.193, 0, 0.756, 0.083, 0.417, vermilion, 0.032);
        block(0, 0.237, 0, 0.643, 0.013, 0.337, ink);
        for (const s of both) block(0.315 * s, 0.298, 0, 0.049, 0.274, 0.198, vermilion, 0.023);
        rod([-0.336, 0.408, 0], [0.336, 0.408, 0], 0.048, honey);
        spanner(-0.033, 0.248, 0.061, 1.43, 0.417);
        rod([-0.253, 0.267, -0.119], [0.225, 0.267, -0.086], 0.034, gold);
      },
      a,
    );
  }
  // The north ends step down by column. An 0x21f can also be just the
  // overhead part of a pile, so group only consecutive solid sections.
  const stockTile = (x, z) => map.solid(x, z) && [0x21f, 0x227, 0x22f, 0x237].includes(map.tile(x, z));
  for (const x of [7, 8, 9, 18, 19, 20]) {
    for (let z = 0; z < height; z++) {
      if (!stockTile(x, z)) continue;
      let end = z;
      while (end + 1 < height && stockTile(x, end + 1)) end++;
      const layers = x === 9 ? 1 : x === 20 || x === 7 ? 3 : 2;
      const top = beams(x, z, end, layers);
      const mid = (z + end) / 2;
      if (x === 7 || (x === 20 && z < 7)) rope(x, top, mid - 0.207, 0.324);
      if (x === 8 || (x === 19 && z > 7)) toolCaddy(x, top, mid, -0.155);
      if (x === 18 || (x === 19 && z < 7)) mallet(x, top, mid, -0.733);
      if (x === 20 && z > 7) {
        spanner(x, top, mid, 0.194, 0.712);
        spanner(x + 0.261, top, mid, 0.23, 0.516);
      }
      z = end;
    }
    if (x === 9 || x === 20) finish("Red oxide stock • bundled sections and fitters’ gear");
  }

  // A faded compass rose under the crane gives the clear east bay a centre
  // without adding an obstacle in the second scientist's patrol.
  at(17.629, 0, 8.143, () => {
    const faded = 0xb8c79f,
      shade = 0x508887;
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 4,
        h = i % 2 ? 0.667 : 0.97;
      at(
        0,
        0.009,
        0,
        () => {
          face(
            [
              [0, 0, -h],
              [0, 0, -0.163],
              [0.118, 0, -0.222],
            ],
            i === 0 ? 0xc57546 : faded,
          );
          face(
            [
              [0, 0, -h],
              [-0.118, 0, -0.222],
              [0, 0, -0.163],
            ],
            shade,
          );
        },
        a,
      );
      circle(0, 0.008, 0, 1.087, 0.035, faded, 8, a + 0.039, 0.697);
      circle(0, 0.008, 0, 0.792, 0.031, shade, 7, a + 0.156, 0.479);
      for (let j = 0; j < 4; j++) {
        const t = a + (tau * j) / 32;
        line(
          [0.981, j === 0 ? 1.18 : 1.044].map((r) => [r * cos(t), r * sin(t)]),
          0.012,
          0.031,
          faded,
        );
      }
    }
    spot(0, 0.012, 0, 0.146, shade, 16);
    circle(0, 0.015, 0, 0.118, 0.039, 0xe7c270, 16);
  });
  for (const [x, z, w] of [
    [18.958, 10.365, 2.86],
    [19.46, 6.691, 1.82],
    [8.023, 11.716, 2.794],
  ]) {
    const c = 0xd8af51;
    for (let i = 0; i < floor(w / 0.309); i++) {
      const a = x - w * 0.5 + i * 0.309;
      line(
        [
          [a, z],
          [a + 0.141, z - 0.131],
        ],
        0.008,
        0.088,
        c,
      );
    }
  }
  finish("East bay • painted compass and loading limits");

  // Short sections of the outside rail survive the cutaway. Belayed rope,
  // rubbing strips and lifebuoys live on the rail itself, outside the lanes.
  function rail(x, z, d, s) {
    at(x, 0, z, () => {
      for (const u of [-d / 2, 0, d / 2]) {
        drum(0, 0.631, u, 0.075, 0.601, petrol, 10);
        drum(0, 0.412, u, 0.11, 0.07, bronze);
        drum(0, 0.951, u, 0.094, 0.073, gold);
      }
      rod([0, 0.93, -d / 2], [0, 0.93, d / 2], 0.054, honey);
      for (const a of both)
        sweep(
          [
            [0, 0.724, 0],
            [0, 0.615, d * 0.25 * a],
            [0, 0.724, d * 0.5 * a],
          ],
          0.036,
          cane,
          9,
        );
      at(
        -0.207 * s,
        0.69,
        0,
        () => {
          front(
            0,
            0,
            0,
            () => {
              hoop(0, 0, 0, 0.331, 0.099, vermilion, 32);
              for (let j = 0; j < 4; j++) {
                const a = j * half + 0.606;
                sweep(
                  range(4, (i) => [0.331 * cos(a + i * 0.126), 0, 0.331 * sin(a + i * 0.126)]),
                  0.104,
                  ivory,
                  4,
                  false,
                  8,
                );
              }
              hoop(0, -0.033, 0, 0.448, 0.018, cane, 28);
            },
            0.409,
          );
        },
        -1.342 * s,
      );
    });
  }
  rail(-0.598, 12.95, 2.306, 1);
  rail(east + 0.097, 8.773, 3.683, -1);
  for (const z of [3.36, 6.516, 9.524]) {
    for (const k of both) {
      drum(-0.6, 0.479, z + k * 0.436, 0.071, 0.267, bronze);
      drum(-0.6, 0.641, z + k * 0.436, 0.101, 0.067, gold);
    }
    sweep(
      [
        [-0.6, 0.6, z - 0.433],
        [-0.6, 0.447, z],
        [-0.6, 0.6, z + 0.433],
      ],
      0.038,
      cane,
      8,
    );
  }
  finish("Quayside rails • coir rope and life rings");
}
