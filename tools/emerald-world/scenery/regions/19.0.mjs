// Route 112 • Lower terminus of the Mt. Chimney ropeway.
export const name = "Route 112 · Cable Car Station";
export const indoor = true;
// The attendant uses the adult town rig when her own pack is absent.
// The other event is live graphic 114. Suppress the townsperson fallback.
export const actors = { 1: 4, 2: 0 };

export default function station({ T, root, map, random }) {
  const { sin, cos, PI, abs, exp, min, max, floor, hypot } = Math;
  const tau = 2 * PI,
    half = PI / 2,
    sides = [-1, 1];
  const range = (a, b) => a + random() * (b - a);
  const pick = (a) => a[floor(random() * a.length)];
  const series = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));
  const { x: bay, z: track } = map.events.find((e) => e.gfx === 114);
  const gate = map.events.find((e) => e.id === 1);
  const exit = (map.warps[0].x + map.warps[1].x) / 2;
  const south = map.warps[0].z;
  const rail = 3.25;

  const ink = 0x202537,
    coal = 0x333348,
    soot = 0x4b495b;
  const navy = 0x183b4d,
    petrol = 0x165766,
    ocean = 0x257883,
    jade = 0x3fa18d;
  const steel = 0x587687,
    zinc = 0x90a9b0,
    silver = 0xc7d8cd;
  const bark = 0x5d3432,
    umber = 0x82412f,
    cedar = 0xb56238,
    maple = 0xda8a48;
  const copper = 0xc57036,
    brass = 0xe69b34,
    gold = 0xffc445,
    straw = 0xffde89;
  const wine = 0x832937,
    red = 0xca3228,
    flame = 0xf25830,
    cream = 0xffefbd;
  const paint = (c) => new T.Color(c);
  const tint = (c, k) => paint(c).multiplyScalar(k);
  const blend = (c, b, t) => paint(c).lerp(paint(b), t);
  const light = tint(0xffe596, 1.9),
    mint = tint(0x72ffc4, 1.5);

  // Indexed batches with independent normals on folds and turned rims.
  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 });
  const p = new T.Vector3(),
    n = new T.Vector3(),
    v = new T.Vector3(),
    color = new T.Color();
  let frame = new T.Matrix4();
  const positions = [],
    normals = [],
    colors = [],
    indices = [];
  function at(x, y, z, draw, yaw = 0, pitch = 0, roll = 0) {
    const saved = frame;
    frame = new T.Matrix4().makeRotationFromEuler(new T.Euler(pitch, yaw, roll, "YXZ"));
    frame.setPosition(x, y, z).premultiply(saved);
    draw();
    frame = saved;
  }
  function vertex(x, y, z, nx, ny, nz, c, k = 1) {
    p.set(x, y, z).applyMatrix4(frame).toArray(positions, positions.length);
    n.set(nx, ny, nz).transformDirection(frame).toArray(normals, normals.length);
    color.set(c);
    k *= 0.91 + 0.09 * n.y + 0.035 * n.z;
    colors.push(color.r * k, color.g * k, color.b * (0.13 + 0.87 * k));
    return positions.length / 3 - 1;
  }
  function finish(label) {
    const g = new T.BufferGeometry();
    for (const [key, array] of [
      ["position", positions],
      ["normal", normals],
      ["color", colors],
    ]) {
      g.setAttribute(key, new T.Float32BufferAttribute(array, 3));
      array.length = 0;
    }
    g.setIndex(indices.slice());
    indices.length = 0;
    const mesh = new T.Mesh(g, material);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.name = label;
    root.add(mesh);
  }
  function face(c, points) {
    const [a, b, d] = points;
    p.fromArray(a);
    const normal = n.fromArray(b).sub(p).cross(v.fromArray(d).sub(p)).normalize().toArray();
    const start = positions.length / 3;
    points.forEach((q, i) => {
      vertex(...q, ...normal, Array.isArray(c) ? c[i] : c);
      if (i > 1) indices.push(start, start + i - 1, start + i);
    });
  }
  // Reliefs face +Z. A quarter turn about X lays them into the concourse.
  function inlay(c, z, points) {
    const ids = points.map(([x, y]) => vertex(x, y, z, 0, 0, 1, c));
    const shape = points.map(([x, y]) => new T.Vector2(x, y));
    for (const [a, b, d] of T.ShapeUtils.triangulateShape(shape, [])) indices.push(ids[a], ids[b], ids[d]);
  }
  function put(g, c, x, y, z, w = 1, h = 1, d = 1) {
    const base = positions.length / 3;
    const { position: a, normal: b } = g.attributes;
    for (let i = 0; i < a.count; i++) {
      const u = a.getX(i),
        t = a.getY(i),
        s = a.getZ(i);
      vertex(
        x + u * w,
        y + t * h,
        z + s * d,
        b.getX(i) / w,
        b.getY(i) / h,
        b.getZ(i) / d,
        c,
        g === cube ? 0.97 + t * 0.14 : 1,
      );
    }
    for (const i of g.index.array) indices.push(base + i);
  }
  const cube = new T.BoxGeometry(),
    globe = new T.SphereGeometry(1, 10, 6);
  const dot = new T.SphereGeometry(1, 7, 4);
  const bar = (...a) => put(cube, ...a);
  const oval = (c, x, y, z, w, h = w, d = w) => put(w < 0.13 ? dot : globe, c, x, y, z, w, h, d);
  // Turn a pin, shaft or taper about its working axis. Share the seam
  // and triangulate the end faces without duplicating cap centres.
  function rod(c, r, a, b, top = r, count = 8) {
    const axis = new T.Vector3(...b).sub(new T.Vector3(...a));
    const slope = (r - top) / axis.length();
    const rot = new T.Quaternion().setFromUnitVectors(v.set(0, 1, 0), axis.normalize());
    const base = positions.length / 3;
    for (let i = 0; i < count; i++) {
      const theta = (i * tau) / count;
      v.set(sin(theta), 0, cos(theta)).applyQuaternion(rot);
      const side = n.copy(v).addScaledVector(axis, slope).toArray();
      const ax = a[0] + r * v.x,
        ay = a[1] + r * v.y,
        az = a[2] + r * v.z;
      const bx = b[0] + top * v.x,
        by = b[1] + top * v.y,
        bz = b[2] + top * v.z;
      const j = vertex(ax, ay, az, ...side, c);
      vertex(bx, by, bz, ...side, c);
      vertex(ax, ay, az, -axis.x, -axis.y, -axis.z, c);
      vertex(bx, by, bz, axis.x, axis.y, axis.z, c);
      const k = base + 4 * ((i + 1) % count);
      indices.push(j, k, k + 1, j, k + 1, j + 1);
      if (i > 0 && i < count - 1) indices.push(base + 2, k + 2, j + 2, base + 3, j + 3, k + 3);
    }
  }
  function post(c, x, y, z, r, h, top = r, count = 12) {
    rod(c, r, [x, y - h / 2, z], [x, y + h / 2, z], top, count);
  }
  function disk(c, x, y, z, r, depth, count = 18) {
    rod(c, r, [x, y, z - depth / 2], [x, y, z + depth / 2], r, count);
  }
  function tube(c, r, points, count = 12, facets = 6) {
    const path = new T.CatmullRomCurve3(points.map((q) => new T.Vector3(...q)));
    put(new T.TubeGeometry(path, count, r, facets), c, 0, 0, 0);
  }
  function ring(c, x, y, z, r, width, count = 24) {
    put(new T.TorusGeometry(r, width, 6, count), c, x, y, z);
  }
  // Cast or milled stock with clipped corners, a rolled highlight and
  // progressively darker sides at the joint below.
  function slab(c, x, y, z, w, h, d, radius = 0.06) {
    const a = w / 2,
      b = d / 2,
      t = min(radius, a * 0.82, b * 0.82);
    const bevel = min(t * 0.53, h * 0.33, 0.045);
    const loop = [
      [a - t, b],
      [a, b - t],
      [a, t - b],
      [a - t, -b],
      [t - a, -b],
      [-a, t - b],
      [-a, b - t],
      [t - a, b],
    ];
    const top = loop.map(([u, s]) =>
      vertex(x + u * (1 - bevel / a), y + h / 2, z + s * (1 - bevel / b), 0, 1, 0, c, 1.06),
    );
    const bottom = loop.map(([u, s]) => vertex(x + u, y - h / 2, z + s, 0, -1, 0, c, 0.67));
    for (let i = 1; i < 7; i++) indices.push(top[0], top[i], top[i + 1], bottom[0], bottom[i + 1], bottom[i]);
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8;
      const [u, s] = loop[i],
        [l, m] = loop[j];
      const edge = (k, dy, f) => vertex(x + loop[k][0], y + dy, z + loop[k][1], s - m, 0, l - u, c, f);
      const A = edge(i, -h / 2, 0.68),
        B = edge(j, -h / 2, 0.68);
      const C = edge(j, h / 2 - bevel, 1.12),
        D = edge(i, h / 2 - bevel, 1.12);
      indices.push(A, B, C, A, C, D, D, C, top[j], D, top[j], top[i]);
    }
  }
  function plaque(c, x, y, z, w, h, d, radius) {
    at(x, y, z, () => slab(c, 0, 0, 0, w, d, h, radius), 0, half);
  }
  function studs(x, y, z, radius, count, r, c = silver) {
    for (let i = 0; i < count; i++) {
      const a = (i * tau) / count;
      disk(c, x + radius * cos(a), y + radius * sin(a), z, r, 0.026, 6);
    }
  }
  // Short tapered strokes follow the timber, breaking before the end grain.
  function grain(x, y, z, w, d, strokes) {
    for (let i = 0; i < strokes; i++) {
      const len = w * range(0.031, 0.149),
        u = x + range(-0.31, 0.31) * w;
      const v = z + range(-0.364, 0.364) * d,
        bend = range(-0.014, 0.014);
      const c = pick([0xe59b56, 0xeeb267, 0xc4753d]);
      face(c, [
        [u, y, v + bend - 0.009],
        [u - len, y, v],
        [u, y, v + bend + 0.012],
        [u + len, y, v],
      ]);
    }
  }

  // The service ledge, haulway and two inspection wells are separate
  // elevations. Only the one-tile bridge is public north of row seven.
  slab(ink, 6, -0.99, 6.23, 13.78, 0.42, 11.69, 0.26);
  slab(bark, 6, -0.74, 6.23, 13.68, 0.14, 11.55, 0.21);
  slab(soot, 6, -0.4, 9.12, 13.56, 0.65, 5.37, 0.19);
  slab(ink, 6, -0.13, 9.12, 13.55, 0.15, 5.36, 0.17);
  slab(soot, -1, -0.407, 9.051, 0.728, 0.727, 5.174, 0.086);
  slab(navy, 6, -0.385, 1.75, 13.56, 0.66, 1.76, 0.08);
  slab(steel, 6, -0.09, 1.75, 13.56, 0.17, 1.75, 0.06);
  slab(navy, 6, -0.41, 4.03, 13.56, 0.69, 1.02, 0.07);
  slab(steel, 6, -0.07, 4.03, 13.56, 0.1, 1.02, 0.04);
  slab(ink, bay, -0.39, 5.56, 1.05, 0.74, 2.13);
  bar(steel, bay, -0.075, 5.56, 1.02, 0.12, 2.13);
  for (let x = 0; x <= 12; x++) {
    bar(soot, x, -0.5, track, 0.15, 0.24, 1.04);
    for (const s of sides) bar(zinc, x, -0.36, track + s * 0.28, 0.21, 0.05, 0.18);
  }
  for (const s of sides) {
    bar(steel, 6, -0.305, track + s * 0.28, 13.5, 0.104, 0.075);
    bar(zinc, 6, -0.249, track + s * 0.28, 13.5, 0.022, 0.117);
    // The walkway rises to the live car's sill. Leave the landing on
    // the right clear for the attendant's scripted step to (7,4).
    const z = s < 0 ? 2.18 : 4.01;
    for (let i = 0; i < 9; i++) {
      const x = (i - 4) * 1.45 + 6;
      bar(pick([0x7b939d, 0x879ea4, 0x82989e]), x, -0.038, z, 1.438, 0.071, 0.906);
      for (let j = 0; j < 4; j++) bar(steel, x + (j - 1.5) * 0.31, 0.001, z + 0.26 * s, 0.2, 0.014, 0.033);
    }
    for (const side of sides) {
      const x = 6 + side * 3.61;
      bar(ink, x, 0.005, 3 + s * 0.635, 6.04, 0.018, 0.17);
      bar(gold, x, 0.016, 3 + s * 0.635, 6.04, 0.017, 0.118);
      for (let j = 0; j < 12; j++) bar(umber, x + (j - 5.5) * 0.5, 0.027, 3 + s * 0.635, 0.041, 0.007, 0.121);
    }
  }
  for (let i = 0; i < 10; i++) {
    const z = 3.67 + i * 0.298;
    bar(i < 2 ? silver : 0xa4b4ae, bay, i === 0 ? 0.024 : -0.015, z, 1.025, 0.053, 0.289);
    for (const s of sides) bar(brass, bay + s * 0.449, i === 0 ? 0.055 : 0.018, z, 0.064, 0.012, 0.28);
    if (i > 0)
      for (const s of sides) {
        post(steel, bay + s * 0.352, 0.013, z, 0.029, 0.008, 0.029, 6);
        post(silver, bay + s * 0.352, 0.018, z, 0.018, 0.006, 0.018, 6);
      }
  }
  for (let i = 0; i < 3; i++) bar(steel, bay, 0.054, 3.6 + i * 0.067, 0.71, 0.012, 0.021);
  finish("Haulway · ledges and boarding bridge");

  // Sun-washed volcanic aggregate. The mottling and soft contact shade
  // belong to the surface, so the hall has no repeated texture or seams.
  function stone(x, z) {
    const distance = min(z - 6.43, 11.84 - z, x + 1, 12.73 - x);
    const shade =
      0.39 * exp(-max(0, distance) * 2.5) +
      0.34 * exp(-((x - 12) ** 2 * 2.2 + (z - 8.18) ** 2 * 0.62)) +
      0.18 * exp(-((x - 0.05) ** 2 * 3 + (z - 9.25) ** 2 * 0.24)) +
      0.13 * exp(-((x - 2.46) ** 2 * 0.56 + (z - 6.6) ** 2 * 1.9));
    const pool = 0.5 + 0.5 * sin(0.93 * x + z * 0.58 + 0.33 * sin(z * 1.85));
    const cloud = 0.4 * pool + 0.066 * sin(x * 2.4 - z * 3) + 0.064 * sin(5 * x + 2 * z) + 0.1 * random();
    return blend(blend(0xce9a71, 0xffdf9e, cloud), 0x633e49, shade);
  }
  const nx = 64,
    nz = 26;
  for (let j = 0; j <= nz; j++)
    for (let i = 0; i <= nx; i++) {
      // Stay inside a quarter cell to keep both triangles front-facing.
      const x = -1.04 + (i * 13.73) / nx + (i && i < nx ? range(-0.046, 0.046) : 0);
      const z = 6.49 + (j * 5.19) / nz + (j && j < nz ? range(-0.044, 0.044) : 0);
      const a = vertex(x, 0, z, 0, 1, 0, stone(x, z));
      if (i && j) indices.push(a - nx - 2, a - 1, a, a - nx - 2, a, a - nx - 1);
    }
  for (let i = 0; i < 920; i++) {
    const x = range(-0.48, 12.53),
      z = range(6.68, 11.47);
    const r = range(0.009, 0.044),
      c = blend(stone(x, z), pick([cream, straw, bark, umber]), range(0.14, 0.41));
    face(c, [
      [x - r, 0.003, z],
      [x, 0.003, z + r * 0.63],
      [x + r, 0.003, z - r * 0.12],
      [x + r * 0.36, 0.003, z - r * 0.44],
    ]);
  }
  // The lip stops on either side of the boarding lane.
  for (const s of sides) {
    const x = gate.x + s * 3.56;
    bar(petrol, x, 0.002, 6.74, 5.96, 0.015, 0.435);
    bar(gold, x, 0.013, 6.83, 5.96, 0.013, 0.124);
    for (let i = 0; i < 18; i++) {
      const u = x + (i - 8.5) * 0.33;
      face(brass, [
        [u - 0.135, 0.017, 6.59],
        [u - 0.045, 0.017, 6.73],
        [u + 0.125, 0.017, 6.73],
        [u + 0.035, 0.017, 6.59],
      ]);
    }
    // Double border, open at the two exit cells.
    const edge = exit + s * 1.08,
      outer = 6 + s * 6.32;
    for (const [q, w, c] of [
      [0, 0.11, 0x9d553b],
      [0.12, 0.034, 0x974339],
      [0.18, 0.024, cream],
    ]) {
      const u = outer - s * q;
      bar(c, (u + edge) / 2, 0.002, 11.35 - q, abs(u - edge), 0.01, w);
      bar(c, u, 0.002, 9.15 - q / 2, w, 0.01, 4.37 - q);
    }
  }
  finish("Concourse · poured cinder and ochre");

  // Brass-and-terrazzo route badge, repeated on the drinks cabinet.
  function peak(z, r, dark, bright, snow) {
    const cut = (c, d, pts) =>
      inlay(
        c,
        z + d,
        pts.map(([x, y]) => [x * r, y * r]),
      );
    cut(dark, 0, [
      [-0.94, -0.32],
      [-0.48, -0.06],
      [-0.18, 0.41],
      [0.19, 0.41],
      [0.42, 0.04],
      [0.93, -0.32],
    ]);
    cut(bright, 0.005, [
      [-0.01, 0.4],
      [0.19, 0.41],
      [0.42, 0.04],
      [0.93, -0.32],
      [0.21, -0.32],
      [0.07, 0.03],
      [-0.08, -0.09],
    ]);
    cut(snow, 0.01, [
      [-0.31, 0.2],
      [-0.18, 0.41],
      [0.19, 0.41],
      [0.32, 0.2],
      [0.15, 0.26],
      [0.04, 0.15],
      [-0.07, 0.26],
      [-0.2, 0.17],
    ]);
    cut(snow, 0.005, [
      [-0.13, 0.48],
      [-0.22, 0.63],
      [-0.14, 0.78],
      [0.13, 0.82],
      [0.29, 0.72],
      [0.01, 0.67],
      [0.11, 0.55],
      [0.03, 0.48],
    ]);
    for (const s of sides)
      cut(snow, 0.005, [
        [s * 0.39, 0.38],
        [s * 0.56, 0.61],
        [s * 0.64, 0.5],
      ]);
  }
  at(
    6.25,
    0,
    8.87,
    () => {
      // Graduated wings echo the brass fins on the dispatch clock.
      for (const s of sides) {
        for (let i = 0; i < 3; i++) {
          const x = 1.36 - i * 0.029,
            y = 0.224 - i * 0.223,
            end = 3.042 - i * 0.37;
          const stripe = (c, z, t) =>
            inlay(c, z, [
              [s * x, y + t],
              [s * end, y + t],
              [s * (end - 0.146), y - t],
              [s * x, y - t],
            ]);
          stripe(0xaa6037, 0.006, 0.073);
          stripe(i === 0 ? straw : 0xf7b768, 0.011, 0.044);
        }
        for (let i = 0; i < 3; i++) {
          const x = s * (3.223 + i * 0.291),
            y = 0.223,
            r = 0.122 - 0.025 * i;
          inlay(0xb4774d, 0.007, [
            [x - r, y],
            [x, y + r],
            [x + r, y],
            [x, y - r],
          ]);
        }
      }
      for (const [r, c, h] of [
        [1.29, umber, 0.006],
        [1.24, straw, 0.01],
        [1.19, petrol, 0.014],
        [1.02, straw, 0.018],
        [0.976, 0xd86837, 0.022],
      ])
        disk(c, 0, 0, h - 0.008, r, 0.016, 60);
      for (let i = 0; i < 32; i++)
        at(
          0,
          0,
          0,
          () => {
            const w = i % 4 === 0 ? 0.098 : 0.041;
            inlay(i % 4 === 0 ? cream : brass, 0.021, [
              [0, 1.165],
              [w, 1.099],
              [0, 1.045],
              [-w, 1.099],
            ]);
          },
          0,
          0,
          (i * tau) / 32,
        );
      peak(0.026, 0.95, navy, ocean, cream);
      for (const [i, w] of [1.59, 1.33, 0.89].entries())
        bar(straw, 0, -0.427 - i * 0.159, 0.025, w, 0.064, 0.009);
    },
    0,
    -half,
  );
  // A matched pair of south-arrow warp tiles share one woven threshold.
  at(
    exit,
    0,
    south,
    () => {
      for (const [w, h, c, z] of [
        [2.07, 1.08, wine, 0.012],
        [1.97, 1.01, red, 0.017],
        [1.87, 0.906, straw, 0.022],
        [1.79, 0.833, 0xdb4424, 0.027],
      ])
        plaque(c, 0, 0, z - 0.011, w, h, 0.022, 0.05);
      for (const s of sides) {
        for (let i = 0; i < 3; i++) bar(brass, s * (0.66 + i * 0.062), 0, 0.028, 0.018, 0.73, 0.01);
        inlay(cream, 0.035, [
          [0.48 * s, 0.156],
          [0, -0.08],
          [0, -0.26],
          [s * 0.48, 0.003],
        ]);
      }
    },
    0,
    -half,
  );
  finish("Mt. Chimney inlay · Route 112 threshold");

  // H-section gantries span the service aisle from the rear piers to
  // shoes on the forward ledge. No support rises in the car envelope.
  function girder(c, a, b, w, d) {
    const [dx, dy, dz] = b.map((v, i) => v - a[i]);
    const h = hypot(dx, dy, dz);
    at(
      (a[0] + b[0]) / 2,
      (a[1] + b[1]) / 2,
      (a[2] + b[2]) / 2,
      () => {
        bar(c, 0, 0, 0, w * 0.38, h, d * 0.78);
        for (const s of sides) bar(blend(c, zinc, 0.17), 0, 0, s * d * 0.406, w, h, d * 0.195);
      },
      Math.atan2(dx, dz),
      Math.atan2(hypot(dx, dz), dy),
    );
  }
  function chips(x, y, z, w, h) {
    for (let i = 0; i < 22; i++) {
      const u = x + range(-0.46, 0.46) * w,
        t = y + range(-0.46, 0.46) * h,
        a = range(0.01, 0.048);
      face(pick([umber, copper, zinc, steel]), [
        [u - a, t, z],
        [u, t - 0.015, z],
        [u + a, t + 0.008, z],
      ]);
    }
  }
  for (const s of sides) {
    const x = bay + s * 5;
    slab(ink, x, 0.07, 4.02, 0.88, 0.19, 0.78);
    slab(steel, x, 0.2, 4.02, 0.69, 0.13, 0.61);
    girder(petrol, [x, 0.16, 4.08], [x, 3.93, 2.73], 0.37, 0.35);
    girder(steel, [x + s * 0.25, 0.18, 1.25], [x, 3.94, 2.73], 0.36, 0.29);
    girder(navy, [x, 0.38, 4.05], [x + s * 1.31, 3.27, 2.94], 0.17, 0.2);
    girder(navy, [x, 0.42, 3.99], [x - s * 0.99, 3.22, 2.78], 0.14, 0.17);
    for (const dir of sides) {
      post(silver, x + dir * 0.246, 0.295, 4.2, 0.05, 0.075, 0.05, 6);
      rod(brass, 0.049, [x + dir * 0.253, 0.37, 4.1], [x + dir * 0.253, 2.24, 3.43]);
    }
    plaque(ocean, x, 0.62, 4.116, 0.55, 0.66, 0.105);
    chips(x, 0.62, 4.172, 0.53, 0.6);
    for (const y of [0.42, 0.79]) for (const k of sides) disk(zinc, x + k * 0.17, y, 4.176, 0.043, 0.054, 6);
    slab(navy, x, 2.99, 2.67, 1.1, 0.23, 0.66);
    plaque(petrol, x, 3.65, 2.61, 0.63, 1.27, 0.32, 0.19);
    rod(steel, 0.193, [x, 4, 2.25], [x, 4, 3.1], 0.193, 16);
    // A pair of weathered brake shoes at the ends of the run.
    plaque(wine, x + s * 0.852, 4, 3, 0.36, 0.85, 0.46, 0.12);
    plaque(red, x + s * 0.884, 4, 3.22, 0.28, 0.65, 0.088, 0.08);
    for (const t of sides) disk(silver, x + s * 0.884, 4 + t * 0.18, 3.275, 0.052, 0.057, 6);
    rod(steel, 0.093, [x + s * 0.85, 3.9, 2.86], [x + s * 0.8, 3.28, 2.86]);
    bar(navy, x, 4, 2.69, 1.81, 0.21, 0.28);
  }
  // A continuous running surface at the live hanger height, with a
  // narrow web behind it so the grip can reach the haul rope.
  bar(petrol, bay, rail + 0.043, track - 0.21, 13.46, 0.19, 0.115);
  bar(zinc, bay, rail + 0.14, track - 0.21, 13.51, 0.052, 0.19);
  bar(steel, bay, rail - 0.031, track - 0.137, 13.5, 0.05, 0.145);
  bar(ink, bay, rail - 0.027, track, 13.55, 0.083, 0.21);
  bar(silver, bay, rail + 0.019, track, 13.55, 0.04, 0.232);
  for (const s of sides) {
    const x = bay + s * 3.66;
    bar(steel, x, rail - 0.117, 2.783, 3.59, 0.213, 0.16);
    bar(navy, x, rail - 0.261, 2.805, 3.66, 0.076, 0.31);
    for (let i = 0; i < 6; i++) {
      bar(zinc, x + (i - 2.5) * 0.626, rail - 0.117, 2.88, 0.05, 0.216, 0.136);
      disk(soot, x + (i - 2.5) * 0.626, rail - 0.117, 2.955, 0.04, 0.032, 6);
    }
  }
  finish("Riveted trestles · overhead rail");

  // Each bullwheel has an open web, rolled flanges, a rope groove
  // and an axle keyed to the bracket behind it.
  function wheel(x, y, z, r) {
    at(x, y, z, () => {
      ring(ink, 0, 0, -0.084, r - 0.049, 0.097, 36);
      ring(steel, 0, 0, -0.152, r - 0.035, 0.082, 36);
      ring(wine, 0, 0, 0.016, r - 0.079, 0.083, 36);
      ring(red, 0, 0, 0.064, r - 0.064, 0.057, 36);
      ring(straw, 0, 0, 0.106, r - 0.043, 0.017, 36);
      for (let i = 0; i < 6; i++)
        at(
          0,
          0,
          0,
          () => {
            const h = r - 0.072;
            bar(wine, 0, h * 0.53, -0.033, 0.134, h, 0.13);
            inlay(flame, 0.042, [
              [-0.105, 0.127],
              [0.107, 0.127],
              [0.054, h - 0.09],
              [0.102, h],
              [-0.102, h],
              [-0.054, h - 0.09],
            ]);
            bar(red, 0, h * 0.619, 0.049, 0.043, h * 0.49, 0.023);
            disk(cream, 0, h, 0.122, 0.032, 0.034, 6);
          },
          0,
          0,
          (i * tau) / 6,
        );
      disk(navy, 0, 0, 0, 0.251, 0.268, 24);
      disk(red, 0, 0, 0.14, 0.218, 0.12, 24);
      studs(0, 0, 0.207, 0.169, 6, 0.024, cream);
      disk(brass, 0, 0, 0.213, 0.122, 0.096, 12);
      disk(silver, 0, 0, 0.267, 0.075, 0.046, 6);
    });
  }
  for (const s of sides) {
    const x = bay + s * 5;
    wheel(x, 4, 3.092, 0.704);
    // Three sprung pressure rollers per bank. The bogie pivots on the
    // upper cross pin, the small tyres just kiss the bottom rope.
    const cx = bay + s * 2.78;
    at(cx, rail, track, () => {
      bar(navy, 0, 0.438, -0.247, 1.97, 0.23, 0.122);
      // Fold the rain hood down at both ends. The return lip clears the
      // tyre crowns and the back flange seats on the bogie crosshead.
      const sections = [-1, -0.93, -0.82, -0.36, 0.36, 0.82, 0.93, 1].map((u) => {
        const end = max(0, (abs(u) - 0.82) / 0.18);
        const h = 0.79 - 0.052 * abs(u) - 0.085 * end,
          nose = 0.18 - 0.11 * end;
        return [
          [u, h - 0.09, nose],
          [u, h - 0.043, nose],
          [u, h, nose - 0.045],
          [u, h + 0.042, -0.27],
          [u, h, -0.414],
          [u, 0.541, -0.414],
          [u, 0.541, -0.196],
          [u, h - 0.09, -0.15],
        ];
      });
      const bands = [brass, jade, ocean, petrol, navy, ink, navy, ink];
      sections.forEach((row, i) => {
        if (i)
          row.forEach((q, j) => {
            const prev = sections[i - 1],
              k = (j + 1) % row.length;
            face(bands[j], [prev[j], q, row[k], prev[k]]);
          });
        if (!i || i === sections.length - 1) {
          // Split at the inside corner of the flange.
          for (const ids of [
            [0, 1, 2, 3, 7],
            [3, 4, 5, 6, 7],
          ]) {
            const end = ids.map((j) => row[j]);
            face(petrol, i ? end : end.reverse());
          }
        }
      });
      for (const t of sides) {
        rod(petrol, 0.084, [t * 0.75, 0.54, -0.27], [t * 0.93, 0.1, -0.27]);
        at(
          t * 0.71,
          0.753,
          -0.06,
          () => {
            slab(navy, 0, 0, 0, 0.158, 0.056, 0.523, 0.024);
            slab(jade, 0, 0.025, 0, 0.113, 0.042, 0.485, 0.019);
          },
          0,
          0.103,
        );
        post(brass, t * 0.71, 0.827, -0.23, 0.059, 0.075, 0.059, 6);
      }
      for (let i = -1; i <= 1; i++) {
        const u = i * 0.6;
        disk(ink, u, 0.36, 0.012, 0.253, 0.33);
        disk(steel, u, 0.36, 0.17, 0.221, 0.062);
        disk(ocean, u, 0.36, 0.206, 0.161, 0.036);
        ring(zinc, u, 0.36, 0.236, 0.191, 0.019, 16);
        disk(brass, u, 0.36, 0.253, 0.081, 0.098, 8);
        disk(cream, u, 0.36, 0.309, 0.04, 0.035, 6);
      }
      plaque(petrol, 0, 0.53, 0.266, 0.79, 0.13, 0.056);
      for (const t of sides) {
        rod(steel, 0.05, [t * 0.31, 0.54, 0.27], [t * 0.6, 0.36, 0.27]);
      }
      // Fork and compression seat over the middle roller.
      slab(petrol, 0, 0.811, -0.182, 0.45, 0.094, 0.293, 0.084);
      post(brass, 0, 0.872, -0.18, 0.143, 0.063, 0.11, 10);
      post(navy, 0, 0.926, -0.18, 0.087, 0.072, 0.087, 8);
      for (const t of sides) rod(zinc, 0.042, [t * 0.068, 0.62, 0.254], [t * 0.164, 0.841, -0.164], 0.061);
      disk(navy, 0, 0.612, 0.259, 0.123, 0.117, 12);
      disk(brass, 0, 0.612, 0.323, 0.084, 0.05, 12);
      disk(cream, 0, 0.612, 0.359, 0.047, 0.035, 6);
    });
  }
  for (const y of [rail + 0.073, 4.677]) {
    rod(ink, 0.044, [1, y, track], [11, y, track]);
    rod(zinc, 0.016, [1, y + 0.034, track + 0.018], [11, y + 0.034, track + 0.018], 0.016, 5);
  }
  finish("Twin haul sheaves and grip rollers");

  // East well. Finned traction motor, shaft coupling and reduction case.
  // The bearing at x=11 feeds the right hand sheave through a pair of belts.
  for (const x of [8.25, 9.45, 10.96]) {
    slab(steel, x, -0.34, 5.4, 0.49, 0.7, 1.65);
    slab(navy, x, 0.04, 5.4, 0.59, 0.11, 1.54);
    for (const s of sides) post(silver, x, 0.12, 5.4 + s * 0.677, 0.063, 0.082, 0.062, 6);
  }
  for (const x of [7.07, 7.34]) {
    bar(soot, x, -0.49, 5.47, 0.158, 0.13, 1.87);
    rod(copper, 0.043, [x, -0.39, 4.59], [x, -0.39, 6.46]);
  }
  bar(petrol, 9.61, -0.18, 5.4, 4.67, 0.15, 1.03);
  at(
    8.85,
    0.658,
    5.346,
    () => {
      disk(navy, 0, 0, 0, 0.498, 1.71, 24);
      disk(steel, 0, 0, 1.049, 0.161, 0.91, 12);
      for (let i = 0; i < 16; i++)
        at(
          0,
          0,
          0,
          () => {
            bar(i % 3 ? ocean : 0x388893, 0, 0.498, 0, 0.075, 0.107, 1.19);
          },
          0,
          0,
          (i * tau) / 16,
        );
      for (const s of sides) {
        disk(petrol, 0, 0, 0.695 * s, 0.557, 0.166, 24);
        disk(copper, 0, 0, 0.798 * s, 0.5, 0.057, 24);
        disk(brass, 0, 0, 0.827 * s, 0.479, 0.024, 24);
        disk(steel, 0, 0, 0.895 * s, 0.42, 0.126, 20);
        ring(zinc, 0, 0, 0.962 * s, 0.343, 0.038, 20);
        for (let i = 0; i < 10; i++)
          at(
            0,
            0,
            0,
            () => {
              bar(coal, 0, 0.264, 0.967 * s, 0.057, 0.123, 0.025);
            },
            0,
            0,
            (i * tau) / 10,
          );
      }
      oval(ocean, 0, 0, -0.96, 0.288, 0.288, 0.119);
      disk(wine, 0, 0, 1.144, 0.317, 0.237, 16);
      disk(red, 0, 0, 1.079, 0.354, 0.121, 16);
      studs(0, 0, 1.15, 0.278, 8, 0.04);
    },
    half,
  );
  slab(navy, 8.85, 1.214, 5.362, 0.765, 0.242, 0.52, 0.093);
  slab(ocean, 8.85, 1.345, 5.362, 0.811, 0.096, 0.55, 0.077);
  for (let i = -2; i <= 2; i++) bar(steel, 8.85 + i * 0.12, 1.403, 5.36, 0.035, 0.025, 0.36);
  plaque(ink, 8.85, 0.717, 5.91, 0.66, 0.221, 0.07);
  plaque(brass, 8.85, 0.717, 5.95, 0.569, 0.169, 0.024);
  for (let i = 0; i < 3; i++) bar(umber, 8.84, 0.677 + i * 0.042, 5.969, 0.38 - i * 0.063, 0.019, 0.014);
  for (const z of [5.125, 5.42]) {
    tube(copper, 0.066, [
      [8.6, 1.218, z],
      [8.18, 1.28, z],
      [7.73, 1.14, z],
      [7.53, 0.65, z],
      [7.53, 0.029, z],
      [7.29, -0.19, z],
      [7.25, -0.46, z],
    ]);
    post(brass, 7.531, 0.45, z, 0.087, 0.113);
  }
  slab(navy, 10.95, 0.484, 5.23, 1.415, 0.882, 1.234, 0.16);
  slab(steel, 10.95, 0.971, 5.23, 1.48, 0.131, 1.297, 0.136);
  for (const s of sides) {
    bar(steel, 10.95 + s * 0.543, 0.526, 5.862, 0.104, 0.765, 0.105);
    tube(ink, 0.083, [
      [11 + s * 0.316, 4.13, 2.49],
      [11 + s * 0.329, 3.94, 2.486],
      [11 + s * 0.329, 1.06, 4.786],
      [11 + s * 0.305, 0.68, 4.902],
    ]);
  }
  for (const [z, y] of [
    [2.48, 4],
    [4.825, 0.81],
  ]) {
    disk(petrol, 11, y, z, 0.316, 0.34, 20);
    ring(zinc, 11, y, z + 0.174, 0.295, 0.032);
  }
  // Inspection cover and oil sight glass.
  disk(ink, 10.95, 0.589, 5.882, 0.432, 0.126, 24);
  disk(steel, 10.95, 0.589, 5.971, 0.377, 0.11, 24);
  studs(10.95, 0.589, 6.032, 0.304, 10, 0.036);
  disk(wine, 10.95, 0.589, 6.064, 0.226, 0.119);
  disk(flame, 10.95, 0.589, 6.133, 0.166, 0.055);
  disk(brass, 10.95, 0.589, 6.169, 0.079, 0.056, 6);
  tube(copper, 0.069, [
    [11.28, 1.03, 5.21],
    [11.34, 1.29, 5.21],
    [11.73, 1.34, 5.2],
    [11.988, 1.031, 5.19],
    [12, -0.45, 5.19],
  ]);
  post(brass, 10.728, 1.161, 5.44, 0.068, 0.29);
  disk(ink, 10.728, 1.465, 5.44, 0.23, 0.15, 20);
  disk(cream, 10.728, 1.465, 5.527, 0.195, 0.033, 20);
  ring(brass, 10.728, 1.465, 5.552, 0.204, 0.022);
  for (let i = -3; i <= 3; i++)
    at(
      10.728,
      1.465,
      5.553,
      () => {
        bar(i < -1 ? red : navy, 0, 0.138, 0, 0.018, 0.059, 0.012);
      },
      0,
      0,
      i * 0.608,
    );
  rod(red, 0.015, [10.728, 1.465, 5.576], [10.816, 1.563, 5.576]);
  disk(navy, 10.728, 1.465, 5.587, 0.025, 0.022, 8);
  finish("East well · traction motor and oil gauge");

  // The enamel ticket mark is cut away on both sides, like a punched
  // stub. Cant the sign toward the field camera above the open hatch.
  function ticket() {
    plaque(umber, 0, 0, 0, 1.88, 0.774, 0.136, 0.147);
    plaque(brass, 0, 0, 0.044, 1.84, 0.735, 0.125, 0.13);
    plaque(petrol, 0, 0, 0.09, 1.774, 0.654, 0.073, 0.112);
    for (const s of sides)
      for (let i = -1; i <= 1; i++)
        bar(straw, s * 0.643, i * 0.097, 0.133, i === 0 ? 0.364 : 0.237, 0.045, 0.021);
    at(
      0,
      0,
      0.141,
      () => {
        const outline = [
          [-0.376, -0.208],
          [0.376, -0.208],
          [0.376, -0.073],
          [0.322, -0.047],
          [0.305, 0],
          [0.322, 0.047],
          [0.376, 0.073],
          [0.376, 0.208],
          [-0.376, 0.208],
          [-0.376, 0.073],
          [-0.322, 0.047],
          [-0.305, 0],
          [-0.322, -0.047],
          [-0.376, -0.073],
        ];
        inlay(straw, 0.01, outline);
        inlay(
          gold,
          0.016,
          outline.map(([x, y]) => [x * 0.91, y * 0.83]),
        );
        for (let i = -2; i <= 2; i++) bar(umber, 0.148, i * 0.073, 0.021, 0.018, 0.039, 0.012);
        inlay(
          wine,
          0.029,
          series(10, (i) => {
            const r = i % 2 ? 0.068 : 0.14;
            return [r * sin((i * PI) / 5) - 0.066, r * cos((i * PI) / 5)];
          }),
        );
      },
      0,
      0,
      0.173,
    );
  }
  // North edge of the booth sits under the two original sign tiles.
  at(2.52, 0, 5.37, () => {
    slab(navy, 0, -0.365, 0, 3.96, 0.79, 2.012, 0.19);
    slab(steel, 0, 0.047, 0, 3.851, 0.16, 1.979, 0.17);
    slab(wine, 0, 0.43, 0, 3.517, 0.731, 1.812, 0.17);
    slab(red, 0, 0.451, 0, 3.47, 0.61, 1.82, 0.148);
    slab(brass, 0, 0.221, 0, 3.52, 0.067, 1.844, 0.156);
    for (let i = -2; i <= 2; i++) {
      plaque(umber, i * 0.589, 0.49, 0.911, 0.529, 0.389, 0.069);
      plaque(i % 2 ? cedar : red, i * 0.589, 0.49, 0.951, 0.463, 0.337, 0.045);
      disk(gold, i * 0.589, 0.483, 0.989, 0.048, 0.024, 8);
    }
    slab(bark, 0, 0.787, 0.829, 3.795, 0.125, 0.677, 0.139);
    slab(maple, 0, 0.88, 0.824, 3.838, 0.113, 0.713, 0.141);
    grain(0, 0.94, 0.824, 3.673, 0.62, 21);
    bar(straw, 0, 0.873, 1.186, 3.545, 0.031, 0.019);
    // Recess the interior enough for ticket pigeonholes and a brass till.
    bar(bark, 0, 1.425, -0.569, 3.217, 1.452, 0.18);
    slab(umber, 0.358, 1.123, 0.39, 1.08, 0.399, 0.321);
    for (let i = 0; i < 3; i++) {
      const x = 0.036 + i * 0.319;
      bar(ink, x, 1.139, 0.556, 0.276, 0.337, 0.052);
      for (let j = 0; j < 2; j++) {
        bar(cedar, x, 0.981 + j * 0.159, 0.589, 0.311, 0.036, 0.113);
        if (random() > 0.19)
          bar(pick([cream, straw, silver]), x, 1.041 + j * 0.159, 0.605, 0.225, 0.061, 0.122);
      }
    }
    slab(maple, 0.358, 1.33, 0.427, 1.071, 0.05, 0.444);
    for (const s of sides) {
      bar(cedar, s * 1.386, 1.467, -0.11, 0.566, 1.24, 1.263);
      const u = s * 1.331;
      plaque(bark, u, 1.48, 0.773, 0.64, 1.179, 0.118);
      face(
        [0x23546a, 0x23546a, 0x79d4c3, 0xa2e4c6],
        [
          [u - 0.245, 0.958, 0.838],
          [u + 0.245, 0.958, 0.838],
          [u + 0.245, 2.008, 0.838],
          [u - 0.245, 2.008, 0.838],
        ],
      );
      inlay(0xb4f6df, 0.843, [
        [u - 0.224, 1.59],
        [u + 0.224, 1.92],
        [u + 0.224, 1.983],
        [u + 0.034, 1.983],
        [u - 0.224, 1.795],
      ]);
      for (const y of [1.162, 1.84]) bar(brass, u, y, 0.858, 0.53, 0.042, 0.042);
      for (const x of [s * 0.988, s * 1.674]) {
        post(petrol, x, 1.51, 0.816, 0.081, 1.197);
        for (const y of [1.015, 1.951]) {
          post(brass, x, y, 0.816, 0.111, 0.127);
          post(straw, x, y + 0.066, 0.816, 0.118, 0.026);
        }
      }
      plaque(petrol, s * 1.361, 1.083, 0.873, 0.462, 0.213, 0.034);
      for (let i = -1; i <= 1; i++) disk(light, s * 1.361 + i * 0.113, 1.083, 0.897, 0.032, 0.021, 9);
    }
    // Bell with plunger, stamped tickets, crank and register.
    slab(petrol, -0.522, 1.024, 0.555, 0.572, 0.168, 0.526);
    slab(ocean, -0.522, 1.191, 0.459, 0.497, 0.239, 0.293);
    plaque(navy, -0.522, 1.213, 0.614, 0.435, 0.15, 0.038);
    for (let i = -1; i <= 1; i++) {
      bar(straw, -0.522 + i * 0.109, 1.211, 0.636, 0.063, 0.082, 0.012);
      for (let j = 0; j < 2; j++)
        post(cream, -0.522 + i * 0.118, 1.118, 0.685 + j * 0.082, 0.035, 0.05, 0.037, 7);
    }
    rod(brass, 0.019, [-0.27, 1.028, 0.48], [-0.173, 1.211, 0.529]);
    oval(red, -0.172, 1.224, 0.529, 0.054);
    for (let i = 0; i < 4; i++)
      at(
        0.219,
        0.955 + 0.021 * i,
        0.929,
        () => {
          bar(i % 2 ? cream : straw, 0, 0, 0, 0.316, 0.022, 0.179);
          bar(red, 0.072, 0.015, 0, 0.019, 0.011, 0.176);
        },
        -0.17 + i * 0.114,
      );
    post(bark, 0.69, 0.965, 0.952, 0.168, 0.061);
    oval(brass, 0.69, 1.015, 0.952, 0.139, 0.109, 0.139);
    post(straw, 0.69, 1.145, 0.952, 0.037, 0.073, 0.051, 9);
    // Seamed barrel roof. Ribs follow the bent sheet right over the crown.
    slab(bark, 0, 2.027, 0, 3.831, 0.176, 1.899, 0.153);
    slab(straw, 0, 2.132, 0, 3.92, 0.091, 1.934, 0.131);
    const arc = series(13, (i) => [0.955 * cos((i * PI) / 12), 2.157 + 0.414 * sin((i * PI) / 12)]);
    const panel = series(13, (i) =>
      vertex(
        -1.89,
        arc[i][1],
        arc[i][0],
        0,
        sin((i * PI) / 12),
        0.51 * cos((i * PI) / 12),
        blend(wine, red, 0.82 * sin((i * PI) / 12)),
      ),
    );
    const other = series(13, (i) =>
      vertex(
        1.89,
        arc[i][1],
        arc[i][0],
        0,
        sin((i * PI) / 12),
        0.51 * cos((i * PI) / 12),
        blend(red, flame, 0.62 * sin((i * PI) / 12)),
      ),
    );
    for (let i = 0; i < 12; i++)
      indices.push(panel[i], other[i], panel[i + 1], other[i], other[i + 1], panel[i + 1]);
    for (const s of sides)
      at(
        s * 1.89,
        0,
        0,
        () =>
          inlay(
            wine,
            0,
            arc.map(([z, y]) => [-s * z, y]),
          ),
        s * half,
      );
    for (let i = -4; i <= 4; i++) {
      const edge = abs(i) === 4;
      tube(
        edge ? brass : 0x992736,
        edge ? 0.062 : 0.026,
        arc.map(([z, y]) => [i * 0.468, y, z]),
      );
    }
    for (const s of sides) {
      bar(wine, s * 1.306, 2.025, 0.94, 0.936, 0.233, 0.086);
      for (let j = -1; j <= 1; j++) oval(light, s * 1.306 + j * 0.272, 2.051, 0.996, 0.06, 0.062, 0.051);
    }
    for (const s of sides) bar(umber, s * 0.578, 2.447, 0.626, 0.092, 0.204, 0.146);
    at(0, 2.511, 0.724, ticket, 0, -0.703);
  });
  finish("Ticket office · red enamel and brass");

  // Guardrails run along the wells, never across the gate. The landing
  // at x=7 ends before the rail turns south at z=4.52.
  function railings(a, b, count, h) {
    const [x, z] = a,
      [u, w] = b;
    for (let i = 0; i <= count; i++) {
      const px = x + ((u - x) * i) / count,
        pz = z + ((w - z) * i) / count;
      post(navy, px, h * 0.48, pz, 0.051, h);
      post(steel, px, 0.065, pz, 0.102, 0.136, 0.084, 8);
      post(brass, px, h - 0.067, pz, 0.062, 0.122);
    }
    rod(zinc, 0.033, [x, h * 0.49, z], [u, h * 0.49, w]);
    rod(gold, 0.053, [x, h, z], [u, h, w]);
  }
  for (const s of sides) {
    const x = gate.x + s * 0.647,
      z = gate.z + 0.398;
    railings([x, 4.587], [x, z], 2, 0.722);
    railings([x, z], [s < 0 ? 4.51 : 11.93, z], s < 0 ? 1 : 5, 0.722);
    railings([x, 4.587], [s < 0 ? 4.546 : 12.16, 4.587], s < 0 ? 1 : 5, 0.601);
    // Cast gate pedestals with flush brass foot plates and green jewels.
    slab(ink, x, 0.124, z, 0.299, 0.286, 0.326);
    slab(petrol, x, 0.536, z, 0.244, 0.625, 0.269);
    slab(brass, x, 0.819, z, 0.294, 0.088, 0.309);
    post(navy, x, 0.922, z, 0.128, 0.169, 0.119);
    oval(mint, x, 1.022, z, 0.087, 0.091, 0.087);
    post(zinc, x, 0.993, z, 0.122, 0.031);
    plaque(navy, x, 0.516, z + 0.137, 0.217, 0.302, 0.044);
    inlay(straw, z + 0.166, [
      [x - 0.076, 0.48],
      [x, 0.59],
      [x + 0.076, 0.48],
      [x, 0.514],
    ]);
  }
  // The steel grating at the ends meets the offset side walls.
  for (const [x, w] of [
    [-0.056, 1.23],
    [4.91, 0.848],
    [12.105, 1.093],
  ]) {
    bar(navy, x, -0.092, 5.476, w, 0.151, 1.88);
    for (let i = 0; i < 11; i++) bar(steel, x, -0.013, 4.626 + i * 0.17, w, 0.036, 0.061);
  }
  railings([-0.487, 6.398], [0.536, 6.398], 1, 0.722);
  finish("Boarding gate and safety rails");

  // A high clerestory across the north wall. Shallow, separately coloured
  // layers give the views through the two pairs of panes some parallax.
  function windowBay(x, west) {
    at(x, 0, 0, () => {
      face(
        [0xffda86, 0xffda86, 0x62c5df, 0x72cee0],
        [
          [-2.21, 0.69, 0.626],
          [2.21, 0.69, 0.626],
          [2.21, 5.04, 0.626],
          [-2.21, 5.04, 0.626],
        ],
      );
      if (west) {
        disk(0xffe29a, -0.684, 3.62, 0.663, 0.579, 0.038, 32);
        disk(light, -0.684, 3.62, 0.694, 0.474, 0.035, 32);
      }
      // Wind-sheared clouds and ash above the shoulders of the peak.
      for (const [cx, cy, w] of west
        ? [
            [1.04, 3.57, 0.8],
            [-1.31, 3.156, 0.795],
          ]
        : [
            [-0.29, 4.15, 0.643],
            [1.14, 3.47, 0.706],
          ]) {
        for (let i = -2; i <= 2; i++)
          oval(
            cream,
            cx + i * w * 0.333,
            cy + 0.054 * sin(i * 2),
            0.737,
            w * 0.38,
            0.183 - 0.047 * abs(i),
            0.037,
          );
      }
      function ridge(z, c, top, heights) {
        const n = heights.length - 1;
        for (let i = 0; i < n; i++) {
          const x = 4.39 * (i / n - 0.5),
            dx = 4.39 / n;
          const a = heights[i],
            b = heights[i + 1];
          face(
            [c, c, top, top],
            [
              [x, 0.82, z],
              [x + dx, 0.82, z],
              [x + dx, b, z],
              [x, a, z],
            ],
          );
        }
      }
      ridge(
        0.774,
        0xb5c4be,
        0x8ea7bc,
        west
          ? [3.22, 3.01, 2.91, 2.73, 2.94, 2.51, 2.66, 2.84, 3.32, 3.15, 2.7, 2.68]
          : [3.03, 2.86, 2.95, 2.84, 2.73, 2.41, 2.52, 2.64, 3.05, 3.18, 3.32, 3.41],
      );
      if (!west) {
        inlay(0x865066, 0.797, [
          [-2.18, 2.23],
          [-1.27, 2.79],
          [-0.91, 3.23],
          [-0.61, 3.71],
          [-0.103, 3.704],
          [0.2, 3.18],
          [0.526, 2.754],
          [1.427, 2.12],
          [1.72, 1.386],
          [-2.18, 1.27],
        ]);
        inlay(0xd5794c, 0.804, [
          [-2.18, 2.23],
          [-1.27, 2.79],
          [-0.91, 3.23],
          [-0.61, 3.71],
          [-0.29, 3.7],
          [-0.61, 3.18],
          [-0.724, 2.841],
          [-0.714, 3.203],
          [-1.134, 2.54],
        ]);
        inlay(0xffb65f, 0.813, [
          [-0.85, 3.321],
          [-0.61, 3.71],
          [-0.103, 3.704],
          [0.071, 3.393],
          [-0.158, 3.56],
          [-0.209, 3.395],
          [-0.42, 3.57],
          [-0.84, 3.021],
          [-0.618, 3.508],
        ]);
        for (let i = 0; i < 6; i++)
          oval(
            i < 2 ? 0xf5cba5 : 0xffeed0,
            -0.405 - i * 0.142,
            3.78 + i * 0.097,
            0.818,
            0.116 + i * 0.069,
            0.108 + i * 0.021,
            0.036,
          );
      }
      ridge(
        0.865,
        0x659c8a,
        0x5c8890,
        series(14, (i) => 2.38 + 0.29 * cos(i * 0.52 + x) + range(-0.13, 0.13)),
      );
      ridge(
        0.89,
        0x226564,
        0x4b925f,
        series(18, (i) => 1.94 + 0.28 * sin(i * 0.5 + x) + range(-0.08, 0.08)),
      );
      for (let i = 0; i < 32; i++) {
        const u = i * 0.13 - 2.02,
          h = range(0.18, 0.557),
          y = 1.43 + 0.254 * sin(i * 0.3 + x);
        face(
          [petrol, petrol, pick([0x81a842, 0x489451, 0x369165])],
          [
            [u - 0.14, y - 0.24, 0.93],
            [u + 0.14, y - 0.24, 0.93],
            [u, y + h, 0.93],
          ],
        );
      }

      // Elliptical transom. Radial blocks meet the continuous inner reveal.
      const arch = (i, r) => [2.116 * r * cos((PI * i) / 20), 3.17 + 1.39 * r * sin((PI * i) / 20)];
      for (let i = 0; i < 20; i++) {
        const [a, b] = arch(i, 1),
          [d, e] = arch(i + 1, 1);
        face(0xc88650, [
          [a, b, 1.012],
          [a, 5.06, 1.012],
          [d, 5.06, 1.012],
          [d, e, 1.012],
        ]);
        const band = (r, t, z, c) =>
          face(c, [
            [...arch(i, r), z],
            [...arch(i, t), z],
            [...arch(i + 1, t), z],
            [...arch(i + 1, r), z],
          ]);
        band(0.947, 1.012, 1.035, navy);
        band(1.012, 1.117, 1.047, i % 2 ? 0xd79253 : 0xe2a060);
      }
      for (const [r, c, w] of [
        [1.092, umber, 0.073],
        [1, brass, 0.055],
        [0.94, petrol, 0.059],
      ])
        tube(
          c,
          w,
          series(21, (i) => [...arch(i, r), 1.086]),
          20,
        );
      plaque(silver, 0, 4.616, 1.128, 0.305, 0.346, 0.147, 0.052);
      for (const s of sides) {
        bar(petrol, s * 2.053, 1.945, 1.035, 0.208, 2.66, 0.145);
        bar(brass, s * 2.132, 1.945, 1.125, 0.053, 2.55, 0.084);
        bar(petrol, s * 1.11, 2.023, 1.043, 0.077, 2.18, 0.084);
        rod(petrol, 0.039, [0, 3.172, 1.072], [s * 1.328, 4.135, 1.072]);
      }
      bar(petrol, 0, 3.207, 1.078, 4.11, 0.105, 0.12);
      bar(brass, 0, 3.278, 1.105, 4.09, 0.026, 0.079);
      bar(petrol, 0, 2.673, 1.06, 0.115, 3.67, 0.121);
      bar(steel, 0, 2.33, 1.092, 4.035, 0.061, 0.076);
      slab(umber, 0, 0.85, 1.124, 4.427, 0.221, 0.408);
      slab(maple, 0, 0.981, 1.143, 4.45, 0.096, 0.435);
      bar(straw, 0, 0.999, 1.361, 4.28, 0.028, 0.027);
    });
  }
  bar(umber, 6, 2.349, 0.414, 13.48, 5.32, 0.373);
  bar(petrol, 6, 0.206, 0.929, 13.54, 1.253, 0.39);
  bar(steel, 6, 0.126, 1.123, 13.488, 0.173, 0.178);
  bar(jade, 6, 0.512, 1.133, 13.49, 0.105, 0.123);
  for (let i = 0; i <= 24; i++) bar(navy, i * 0.526 - 0.307, 0.457, 1.147, 0.057, 0.634, 0.097);
  windowBay(3.5, true);
  windowBay(8.5, false);
  for (const x of [1, 6, 11]) {
    bar(cedar, x, 2.67, 0.764, 0.751, 4.698, 0.578);
    slab(navy, x, 0.432, 1.108, 0.832, 0.872, 0.675, 0.094);
    slab(zinc, x, 0.906, 1.115, 0.813, 0.139, 0.717);
    bar(petrol, x, 2.926, 1.19, 0.529, 4.063, 0.368);
    bar(navy, x, 2.875, 1.398, 0.316, 3.72, 0.055);
    for (const s of sides) bar(steel, x + 0.227 * s, 2.855, 1.397, 0.096, 3.974, 0.155);
    for (const y of [1.31, 3.35, 4.663]) {
      plaque(ocean, x, y, 1.45, 0.588, 0.247, 0.124);
      for (const s of sides) disk(zinc, x + s * 0.168, y, 1.519, 0.047, 0.028, 6);
    }
    slab(steel, x, 4.881, 1.036, 0.808, 0.224, 0.928);
  }
  for (const s of sides) {
    const x = 6 + s * 6.132;
    bar(cedar, x, 2.435, 0.821, 1.116, 5.145, 0.719);
    for (let i = 0; i < 11; i++) bar(umber, x, 0.35 + i * 0.417, 1.193, 0.999, 0.028, 0.036);
    for (let i = 0; i < 2; i++) {
      const u = x + (i - 0.5) * 0.289;
      post(i ? copper : steel, u, 2.538, 1.384, 0.099, 4.976);
      for (const y of [0.4, 2.03, 3.81]) post(brass, u, y, 1.384, 0.123, 0.087);
    }
  }
  slab(bark, 6, 5.016, 0.883, 13.758, 0.15, 1.021);
  slab(cedar, 6, 5.142, 0.883, 13.851, 0.155, 1.119);
  bar(straw, 6, 5.139, 1.442, 13.597, 0.042, 0.018);
  slab(petrol, 6, 5.284, 0.881, 13.91, 0.171, 1.172, 0.132);
  finish("Clerestory · ash plume over Mt. Chimney");

  // The clock sits on the middle pier, above the return cable.
  slab(navy, bay, 4.364, 1.396, 0.47, 0.679, 0.308);
  at(
    bay,
    4.373,
    1.607,
    () => {
      for (const s of sides)
        for (let i = 0; i < 3; i++) {
          bar(umber, s * (0.819 - i * 0.073), 0.133 - i * 0.13, -0.045, 0.823 - i * 0.14, 0.116, 0.132);
          bar(gold, s * (0.819 - i * 0.073), 0.154 - i * 0.13, 0.029, 0.823 - i * 0.14, 0.081, 0.065);
        }
      disk(navy, 0, 0, 0, 0.662, 0.348, 36);
      disk(brass, 0, 0, 0.19, 0.62, 0.132, 36);
      disk(cream, 0, 0, 0.256, 0.53, 0.049, 36);
      ring(straw, 0, 0, 0.268, 0.581, 0.033, 36);
      for (let i = 0; i < 12; i++)
        at(
          0,
          0,
          0.292,
          () => {
            bar(
              i % 3 === 0 ? wine : navy,
              0,
              0.429,
              0,
              i % 3 === 0 ? 0.064 : 0.035,
              i % 3 === 0 ? 0.135 : 0.077,
              0.02,
            );
          },
          0,
          0,
          (i * PI) / 6,
        );
      for (const [x, y, r, c] of [
        [-0.209, 0.149, 0.037, navy],
        [0.244, 0.282, 0.026, ink],
        [0.163, -0.263, 0.013, red],
      ])
        rod(c, r, [0, 0, 0.333], [x, y, 0.333], r * 0.53);
      disk(wine, 0, 0, 0.366, 0.062, 0.052, 12);
    },
    0,
    -0.19,
  );
  finish("Dispatch clock");

  // Sides step down towards the cutaway. The return walls frame the
  // terminal, then fall below eye height on the two public aisles.
  function dado(x, z, w, h, d) {
    slab(navy, x, h * 0.47 - 0.162, z, w, h + 0.34, d, 0.067);
    slab(petrol, x, h * 0.78, z, w + 0.022, h * 0.32, d, 0.054);
    slab(brass, x, h - 0.065, z, w + 0.073, 0.066, d + 0.025, 0.047);
    slab(cedar, x, h + 0.025, z, w + 0.121, 0.126, d + 0.065, 0.079);
    slab(maple, x, h + 0.101, z, w + 0.083, 0.048, d + 0.064, 0.077);
    at(
      x,
      h + 0.13,
      z,
      () => grain(0, 0, 0, max(w, d), min(w, d), Math.ceil(max(w, d) * 4)),
      w > d ? 0 : half,
    );
  }
  for (const s of sides) {
    const x = 6 + s * 6.663;
    dado(x, 1.613, 0.322, 4.36, 1.675);
    dado(x, 3.391, 0.322, 2.951, 1.915);
    dado(x, 5.414, 0.322, 1.679, 2.197);
    for (const [z, h] of [
      [1.292, 4.78],
      [2.29, 4.29],
      [4.297, 3.183],
      [6.391, 1.853],
    ]) {
      slab(steel, x, h / 2, z, 0.425, h, 0.337);
      slab(navy, x, 0.366, z, 0.491, 0.799, 0.419);
      slab(petrol, x, h, z, 0.485, 0.143, 0.416);
      slab(brass, x, h + 0.091, z, 0.399, 0.066, 0.325);
      for (let i = 0; i < 3; i++) disk(silver, x, h - 0.211 - i * 0.397, z + 0.18, 0.04, 0.039, 6);
    }
    for (let i = 0; i < 2; i++) {
      const z = 3.186 + i * 1.986,
        top = 2.641 - i * 1.224;
      for (const e of sides) {
        rod(steel, 0.044, [x - 0.181 * s, 0.056, z + e * 0.758], [x - 0.181 * s, top, z - e * 0.758]);
        bar(ocean, x - 0.163 * s, 0.333 + e * 0.152, z, 0.072, 0.065, 1.688);
      }
    }
    // Low south lip and a lit jamb on each side of the two warps.
    const edge = exit + 1.16 * s,
      end = 6 + s * 6.726;
    dado((edge + end) / 2, 11.686, abs(edge - end), 0.156, 0.259);
    slab(petrol, edge, 0.15, 11.676, 0.42, 0.45, 0.451);
    slab(brass, edge, 0.384, 11.676, 0.373, 0.069, 0.403);
    slab(light, edge, 0.46, 11.676, 0.262, 0.116, 0.296);
    slab(steel, edge, 0.538, 11.676, 0.315, 0.055, 0.343);
    for (let i = 0; i < 5; i++) {
      const u = edge + ((end - edge) * (i + 0.55)) / 5;
      bar(steel, u, -0.192, 11.839, 0.062, 0.561, 0.06);
      disk(zinc, u, -0.252, 11.874, 0.052, 0.026, 6);
    }
  }
  bar(navy, exit, -0.276, 11.813, 2.158, 0.556, 0.125);
  for (let i = 0; i < 3; i++) {
    const z = 11.635 + i * 0.199,
      y = -0.067 - i * 0.143;
    slab(i === 0 ? maple : 0xb77b58, exit, y, z, 2.119, 0.133, 0.252, 0.048);
    bar(straw, exit, y + 0.067, z + 0.075, 2.016, 0.012, 0.023);
    for (const s of sides) post(umber, exit + s * 0.919, y + 0.066, z - 0.017, 0.025, 0.009, 0.025, 7);
  }
  for (const s of sides)
    rod(umber, 0.076, [exit + s * 0.712, -0.459, 12.076], [exit + s * 0.712, -0.119, 11.588]);
  finish("Cutaway · timber coping and exit lamps");

  // Tiles 303/30b/313/31b/323 are walkable. Recess both green benches
  // beyond x = -.41, including their arms and the swept cast-iron feet.
  dado(-1.207, 9.073, 0.279, 1.547, 4.99);
  dado(-0.906, 6.638, 0.777, 1.617, 0.264);
  dado(-0.906, 11.494, 0.777, 0.494, 0.262);
  bar(soot, -0.857, -0.18, 9.12, 0.998, 0.334, 4.752);
  for (let i = 0; i < 12; i++) bar(cedar, -1.071, 0.953, 6.91 + i * 0.374, 0.079, 1.224, 0.344);
  function bench(z) {
    at(
      -0.764,
      0,
      z,
      () => {
        for (const s of sides) {
          const x = s * 0.739;
          for (const k of sides) {
            rod(navy, 0.052, [x, 0.364, k * 0.134], [x, 0.062, k * 0.227], 0.065);
            slab(steel, x, 0.034, k * 0.227, 0.128, 0.085, 0.142, 0.036);
          }
          rod(steel, 0.058, [x, 0.318, 0.247], [x, 0.318, -0.294]);
          rod(navy, 0.039, [x, 0.321, -0.251], [x, 1.041, -0.306]);
          tube(petrol, 0.042, [
            [x, 0.343, 0.169],
            [x, 0.62, 0.242],
            [x, 0.697, 0.12],
            [x, 0.686, -0.23],
          ]);
          slab(maple, x, 0.721, 0.016, 0.108, 0.074, 0.43, 0.053);
          disk(brass, x, 0.32, 0.305, 0.051, 0.049, 8);
        }
        slab(umber, 0, 0.373, 0, 1.871, 0.107, 0.62, 0.134);
        slab(0x235247, 0, 0.437, 0, 1.81, 0.126, 0.596, 0.104);
        for (const s of sides) {
          slab(0x69af4b, s * 0.444, 0.509, 0.022, 0.877, 0.144, 0.537, 0.099);
          bar(0xaddc6e, s * 0.444, 0.508, 0.292, 0.74, 0.022, 0.016);
          at(
            s * 0.444,
            0.808,
            -0.212,
            () => {
              plaque(0x246450, 0, 0, 0, 0.882, 0.535, 0.12, 0.103);
              plaque(0x539844, 0, 0, 0.043, 0.826, 0.479, 0.136, 0.126);
              bar(0x99c853, 0, 0.163, 0.114, 0.659, 0.033, 0.015);
              for (const k of sides) disk(0x2c7442, k * 0.162, -0.026, 0.118, 0.029, 0.019, 8);
            },
            0,
            -0.139,
          );
        }
        slab(maple, 0, 1.121, -0.264, 1.819, 0.081, 0.136, 0.04);
      },
      half,
    );
  }
  bench(7.817);
  bench(10.192);
  for (const z of [6.898, 9.013, 11.076]) {
    slab(petrol, -0.998, 0.953, z, 0.196, 1.63, 0.157);
    slab(brass, -0.998, 1.731, z, 0.215, 0.098, 0.211);
  }
  finish("West alcove · spring green waiting seats");

  // The tall cabinet occupies #2fa/#302. Leave #2fb as a distinct,
  // low, open waste bin for the cartridge's trash-can interaction.
  dado(12.746, 8.065, 0.251, 1.663, 3.034);
  dado(12.746, 10.625, 0.251, 0.497, 2.192);
  at(12, 0, 7.622, () => {
    slab(navy, 0, 0.087, 0, 0.966, 0.206, 1.297);
    slab(wine, 0, 1.072, 0, 0.956, 2.056, 1.273, 0.141);
    slab(red, 0, 1.068, 0.038, 0.983, 1.912, 1.274, 0.142);
    slab(cream, 0, 2.026, 0.017, 0.995, 0.107, 1.288, 0.138);
    // Rolled top with a streak of reflected light across its crown.
    for (let i = 0; i < 10; i++) {
      const arc = (j) => [0.488 * cos((j * PI) / 10), 2.064 + 0.16 * sin((j * PI) / 10)];
      const [a, b] = arc(i),
        [u, v] = arc(i + 1);
      const c = i === 2 ? 0xff9870 : i < 5 ? flame : red;
      face(c, [
        [a, b, 0.569],
        [a, b, -0.563],
        [u, v, -0.563],
        [u, v, 0.569],
      ]);
    }
    for (const z of [-0.563, 0.569]) oval(wine, 0, 2.058, z, 0.489, 0.164, 0.048);
    plaque(petrol, 0, 1.834, 0.698, 0.877, 0.329, 0.092, 0.095);
    at(0, 1.816, 0.752, () => peak(0, 0.181, light, gold, cream));
    for (const s of sides)
      for (let j = 0; j < 2; j++)
        bar(cream, 0.288 * s, 1.849 - j * 0.075, 0.755, 0.139 - j * 0.039, 0.028, 0.039);
    plaque(brass, 0, 1.249, 0.698, 0.866, 0.81, 0.096, 0.093);
    plaque(navy, 0, 1.259, 0.736, 0.793, 0.746, 0.067);
    for (const j of [0, 1]) {
      const y = 0.971 + j * 0.342;
      for (let i = -1; i <= 1; i++) {
        const x = i * 0.222,
          c = [0x69bc70, 0xfa7a28, 0x56b5db][i + 1];
        post(c, x, y + 0.109, 0.81, 0.073, 0.183, 0.071, 8);
        post(cream, x, y + 0.126, 0.81, 0.075, 0.073, 0.075, 8);
        post(i === 0 ? flame : gold, x, y + 0.203, 0.81, 0.064, 0.032, 0.064, 8);
      }
      bar(zinc, 0, y, 0.817, 0.72, 0.049, 0.161);
    }
    plaque(wine, 0, 0.573, 0.666, 0.761, 0.347, 0.083);
    plaque(ink, -0.091, 0.58, 0.72, 0.494, 0.171, 0.057);
    bar(steel, -0.091, 0.51, 0.782, 0.488, 0.048, 0.153);
    disk(brass, 0.262, 0.596, 0.744, 0.078, 0.065, 12);
    bar(ink, 0.262, 0.601, 0.78, 0.021, 0.109, 0.019);
    for (let i = 0; i < 4; i++) bar(umber, -0.494, 0.4 + i * 0.072, 0.046, 0.016, 0.036, 0.533);
  });
  at(12.015, 0, 9.053, () => {
    post(ink, 0, 0.067, 0, 0.269, 0.102, 0.271, 18);
    post(steel, 0, 0.376, 0, 0.284, 0.57, 0.364, 20);
    for (let i = 0; i < 12; i++)
      at(
        0,
        0,
        0,
        () => {
          rod(zinc, 0.018, [0, 0.159, 0.301], [0, 0.587, 0.359], 0.022, 5);
        },
        (i * tau) / 12,
      );
    post(petrol, 0, 0.619, 0, 0.37, 0.113, 0.356, 20);
    post(ink, 0, 0.697, 0, 0.338, 0.087, 0.342, 20);
    at(
      0,
      0.73,
      0,
      () => {
        ring(silver, 0, 0, 0, 0.302, 0.066);
        ring(steel, 0, 0, 0.017, 0.224, 0.031);
      },
      0,
      -half,
    );
    slab(navy, 0, 0.063, 0.321, 0.216, 0.065, 0.131);
    plaque(cream, 0, 0.362, 0.35, 0.183, 0.151, 0.026);
    bar(ocean, 0, 0.362, 0.372, 0.09, 0.064, 0.023);
  });
  finish("East wall · refreshment cabinet and bin");

  // Broad leaves with a folded midrib. Alternate tall new shoots with
  // older, arching leaves, each shaded from the heart out to the tip.
  function leaves(x, y, z, r, count) {
    const phase = range(0, tau);
    for (let i = 0; i < count; i++)
      at(
        x,
        y,
        z,
        () => {
          const tall = i % 3 === 0;
          const reach = r * (tall ? range(0.27, 0.62) : range(0.68, 1));
          const rise = r * (tall ? range(0.86, 1.31) : range(0.33, 0.71));
          const width = r * range(0.131, 0.241),
            curl = r * (tall ? 0.095 : range(0.197, 0.388));
          const green = pick([0x498c38, 0x68a43e, 0x299052, 0x308463, 0x95bf37]);
          const a = vertex(0, 0, 0, 0, 0.63, -1, 0x175941);
          const b = vertex(0, rise * 0.85, reach * 0.426, 0, 1, -0.32, green, 1.07);
          const tip = vertex(0, rise - curl, reach, 0, 1, 0.63, blend(green, 0xf7df52, 0.38));
          for (const s of sides) {
            const edge = blend(green, 0x104b45, s === 1 ? 0.38 : 0.17);
            const c = vertex(s * width * 0.864, rise * 0.569, reach * 0.323, s * 0.45, 1, -0.43, edge);
            const d = vertex(s * width, rise * 0.84 - curl * 0.191, reach * 0.677, s * 0.48, 1, 0.192, green);
            if (s < 0) indices.push(a, c, b, b, c, d, b, d, tip);
            else indices.push(a, b, c, b, d, c, b, tip, d);
          }
        },
        phase + i * 2.4,
      );
  }
  function bloom(x, y, z, r, c) {
    rod(0x397337, r * 0.121, [x - 0.027, y - 2.46 * r, z], [x, y, z], r * 0.072, 5);
    const a = vertex(x, y, z, 0, 1, 0, brass);
    for (let j = 0; j < 5; j++) {
      const u = (j * tau) / 5;
      const petal = (v, h, k, b) =>
        vertex(x + cos(v) * r * k, y + h * r, z + sin(v) * r * k, -0.3 * cos(v), 1, -0.3 * sin(v), b);
      const b = petal(u - 0.51, 0.21, 0.72, c),
        d = petal(u + 0.51, 0.21, 0.72, c);
      const e = petal(u + 0.244, 0.42, 1, blend(c, cream, 0.41)),
        f = petal(u - 0.244, 0.42, 1, c);
      indices.push(a, d, e, a, e, f, a, f, b);
    }
    oval(gold, x, y + 0.25 * r, z, r * 0.378, r * 0.259, r * 0.378);
  }
  function basket(x, y, z, w, r, count) {
    slab(bark, x, y + 0.066, z, w, 0.178, r * 1.19, 0.073);
    slab(copper, x, y + 0.158, z, w + 0.05, 0.08, r * 1.28, 0.064);
    slab(ink, x, y + 0.203, z, w - 0.087, 0.026, r * 1.056);
    for (let i = 0; i < count; i++) {
      const a = x + w * ((i + 0.5) / count - 0.5),
        q = r * range(0.84, 1.07);
      leaves(a, y + 0.194, z, q, 13);
      const c = pick([flame, 0xf94e29, 0xffbd1c, cream]);
      for (let j = 0; j < 2; j++)
        bloom(
          a + q * (j - 0.5) * 0.53,
          y + 0.182 + q * range(0.71, 1.21),
          z + q * range(-0.31, 0.23),
          q * 0.292,
          c,
        );
    }
  }
  // Low flowers follow the sill outside row 11. The tall planter is in
  // the unused west end of the inspection well, clear of the counter.
  for (const [x, w] of [
    [1.213, 3.052],
    [10.913, 2.597],
  ]) {
    basket(x, 0.262, 11.821, w, 0.32, 7);
    for (const s of sides) bar(petrol, x + s * w * 0.338, 0.079, 11.892, 0.104, 0.396, 0.311);
  }
  at(-0.034, 0, 5.617, () => {
    post(umber, 0, 0.27, 0, 0.297, 0.572, 0.429);
    post(cedar, 0, 0.49, 0, 0.418, 0.227, 0.46);
    post(straw, 0, 0.567, 0, 0.456, 0.059, 0.46);
    post(bark, 0, 0.601, 0, 0.411, 0.028);
    leaves(0, 0.599, 0, 0.797, 23);
    for (let j = 0; j < 6; j++)
      bloom(0.414 * sin(j * 1.97), range(1.04, 1.43), 0.359 * cos(j * 1.97), 0.135, j % 2 ? flame : gold);
  });
  at(-0.841, 0.02, 9.002, () => basket(0, 0, 0, 0.472, 0.339, 2), half);
  at(12.746, 0.612, 10.714, () => basket(0, 0, 0, 1.472, 0.279, 4), -half);
  for (const x of [3.506, 8.51]) basket(x, 1.015, 1.216, 2.427, 0.259, 6);
  finish("Poppies and folded leaves");
}
