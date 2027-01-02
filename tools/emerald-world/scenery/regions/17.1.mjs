// Route 104 • Pretty Petal Flower Shop
export const indoor = true;
export const name = "Pretty Petal Flower Shop";
export const actors = { 1: 4, 2: 7, 3: 1 };

export default function prettyPetal({ T, root, map, random }) {
  const { sin, cos, PI, max, min, hypot, exp } = Math;
  const tau = PI * 2,
    between = (a, b) => a + (b - a) * random();
  const pick = (a) => a[Math.floor(random() * a.length)];
  const ink = 0x362437,
    umber = 0x623338,
    cedar = 0x99472c,
    cypress = 0xc5733d;
  const honey = 0xf3ad57,
    gold = 0xffc24f,
    silk = 0xfff2cc,
    vermilion = 0xd83936;
  const pine = 0x133e43,
    jade = 0x227066,
    enamel = 0x4cac91;
  const soil = 0x402331,
    clay = 0xd86a42,
    moss = 0x386835;
  const rose = [0xe32b56, 0xff6078, 0xffb1aa],
    apricot = [0xff5c26, 0xff9431, 0xffce44];
  const pearl = [0xfff3bf, 0xfffcf0],
    iris = [0x466cea, 0x6b9aff, 0xaa93ff];
  const herbs = [0x246949, 0x418c45, 0x78ae39, 0xb3cf45];
  const ferns = [0x155744, 0x207555, 0x3ca55d, 0x8cc645];
  const tint = (c, k) => new T.Color(c).multiplyScalar(k);

  // Static indexed batches. The region compiler groups these again by
  // footprint. Keep the shop furniture local to its aisle for culling.
  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.79, side: T.DoubleSide });
  let positions = [],
    colors = [],
    normals = [],
    indices = [];
  const color = new T.Color(),
    pos = new T.Vector3(),
    normal = new T.Vector3();
  const pose = new T.Object3D(),
    nmat = new T.Matrix3();
  const vertex = (x, y, z, c, k = 1, nx = 0, ny = 1, nz = 0) => {
    color.set(c);
    colors.push(k * color.r, k * color.g, (0.12 + 0.88 * k) * color.b);
    normals.push(nx, ny, nz);
    return positions.push(x, y, z) / 3 - 1;
  };
  function flush(label) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    g.setAttribute("normal", new T.Float32BufferAttribute(normals, 3));
    g.setIndex(indices);
    const mesh = new T.Mesh(g, material);
    mesh.name = label;
    mesh.castShadow = mesh.receiveShadow = true;
    root.add(mesh);
    positions = [];
    colors = [];
    normals = [];
    indices = [];
  }
  function piece(g, c, x, y, z, w, h, d, yaw = 0, pitch = 0, roll = 0) {
    const a = g.attributes,
      start = positions.length / 3;
    pose.position.set(x, y, z);
    pose.rotation.set(pitch, yaw, roll, "YXZ");
    pose.scale.set(w, h, d);
    pose.updateMatrix();
    nmat.getNormalMatrix(pose.matrix);
    for (let i = 0; i < a.position.count; i++) {
      pos.fromBufferAttribute(a.position, i).applyMatrix4(pose.matrix);
      normal.fromBufferAttribute(a.normal, i).applyNormalMatrix(nmat);
      const k = 0.9 + 0.11 * normal.y + 0.055 * normal.z + 0.075 * a.position.getY(i);
      vertex(pos.x, pos.y, pos.z, c, k, normal.x, normal.y, normal.z);
    }
    for (const j of g.index.array) indices.push(start + j);
  }
  const cube = new T.BoxGeometry(),
    ball = new T.SphereGeometry(1, 10, 6);
  const bud = new T.SphereGeometry(1, 6, 4),
    disc = new T.CylinderGeometry(1, 1, 1, 16);
  const box = (...args) => piece(cube, ...args);
  const oval = (c, x, y, z, w, h, d, ...r) =>
    piece(max(w, h, d) < 0.14 ? bud : ball, c, x, y, z, w, h, d, ...r);
  const disk = (c, x, y, z, r, h, pitch = 0) => piece(disc, c, x, y, z, r, h, r, 0, pitch);
  function wire(c, r, points, steps = points.length * 2) {
    const curve = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
    piece(new T.TubeGeometry(curve, steps, r, 6), c, 0, 0, 0, 1, 1, 1);
  }
  const rods = [new T.CylinderGeometry(1, 1, 1, 5, 1, true), new T.CylinderGeometry(1, 1, 1, 8)];
  function rod(c, r, x, y, z, u, v, w) {
    const dx = u - x,
      dy = v - y,
      dz = w - z;
    piece(
      rods[+(r > 0.022)],
      c,
      (x + u) / 2,
      (y + v) / 2,
      (z + w) / 2,
      r,
      hypot(dx, dy, dz),
      r,
      Math.atan2(dx, dz),
      Math.atan2(hypot(dx, dz), dy),
    );
  }
  // Chamfered cedar, with a clipped plan, rolled top and darker underside.
  // y marks the finished surface so the props sit directly on it.
  function slab(c, x, y, z, w, h, d, bevel = 0.045) {
    const b = min(bevel, w * 0.34, d * 0.34),
      lip = min(b * 0.52, h * 0.43);
    const a = w / 2,
      l = d / 2,
      first = positions.length / 3;
    for (const [dy, inset, light, ny] of [
      [-h, 0, 0.58, 0],
      [-lip, 0, 0.97, 0.16],
      [0, lip, 1.09, 1],
    ]) {
      const u = a - inset,
        v = l - inset,
        s = b - inset * 0.45;
      for (const [dx, dz, nx, nz] of [
        [-u + s, -v, 0, -1],
        [-u, -v + s, -1, 0],
        [-u, v - s, -1, 0],
        [-u + s, v, 0, 1],
        [u - s, v, 0, 1],
        [u, v - s, 1, 0],
        [u, -v + s, 1, 0],
        [u - s, -v, 0, -1],
      ]) {
        const k = Math.sqrt(1 - ny * ny);
        vertex(x + dx, y + dy, z + dz, c, light, nx * k, ny, nz * k);
      }
    }
    for (let i = 0; i < 16; i++) {
      const j = first + i,
        next = j + (i % 8 === 7 ? -7 : 1);
      indices.push(j, next, next + 8, j, next + 8, j + 8);
    }
    for (let i = 1; i < 7; i++)
      indices.push(first + 16, first + 16 + i, first + 17 + i, first, first + i + 1, first + i);
  }

  // Throw a vessel from a series of radius / height / glaze rings.
  function pottery(x, y, z, r, h, profile, sides = 12) {
    const first = positions.length / 3;
    profile.forEach(([radius, level, glaze, shade = 1], i) => {
      const prev = profile[max(0, i - 1)],
        next = profile[min(profile.length - 1, i + 1)];
      const dr = (prev[0] - next[0]) * r,
        dh = (next[1] - prev[1]) * h,
        len = hypot(dr, dh);
      for (let j = 0; j < sides; j++) {
        const a = (tau * j) / sides,
          u = cos(a),
          v = sin(a);
        const k = vertex(
          x + u * r * radius,
          y + h * level,
          z + v * r * radius,
          glaze,
          shade,
          (u * dh) / len,
          dr / len,
          (v * dh) / len,
        );
        if (i) {
          const t = first + i * sides + ((j + 1) % sides);
          indices.push(k - sides, k, t, k - sides, t, t - sides);
        }
      }
    });
  }
  function pot(x, y, z, r, h, glaze = clay) {
    const rim = glaze === clay ? 0xffa364 : silk;
    pottery(x, y, z, r, h, [
      [0.61, 0, umber],
      [0.68, 0.08, glaze, 0.59],
      [0.78, 0.38, glaze],
      [0.91, 0.77, glaze],
      [0.99, 0.8, glaze, 0.64],
      [1, 0.93, glaze],
      [0.95, 1, rim],
      [0.81, 0.98, rim],
      [0.78, 0.86, soil],
    ]);
    disk(soil, x, y + h * 0.89, z, r * 0.8, 0.024);
  }

  // Each folded blade has its own spine, arch, drooping tip and two
  // differently lit halves. Use the same cut for the little ivy leaves.
  function blade(x, y, z, a, reach, rise, width, curl, c, vein = c) {
    const u = cos(a),
      v = sin(a),
      twist = between(-0.29, 0.29);
    const start = vertex(x, y, z, c, 0.32, u * 0.6, 0.8, v * 0.6);
    for (const t of [0.36, 0.72]) {
      const w = width * (t < 0.5 ? 1 : 0.76),
        arch = sin(PI * t);
      const slope = Math.atan2(rise + PI * curl * cos(PI * t), reach) * 0.72;
      for (const s of [-1, 0, 1]) {
        const across = w * (s + twist * t);
        const f = Math.cos(slope),
          g = Math.sin(slope),
          fold = 0.33 * s;
        const length = hypot(1, fold);
        vertex(
          x + reach * t * u - v * across,
          y + t * rise + arch * curl + w * (s ? s * twist : 0.31),
          z + reach * t * v + u * across,
          s ? c : vein,
          (s === 0 ? 1.22 : s < 0 ? 0.91 : 0.68) * (0.6 + t * 0.67),
          (-g * u - fold * v) / length,
          f / length,
          (-g * v + fold * u) / length,
        );
      }
    }
    vertex(
      x + reach * u - v * twist * width,
      y + rise,
      z + reach * v + u * twist * width,
      c,
      1.16,
      u * 0.6,
      0.8,
      v * 0.6,
    );
    for (const i of [0, 2, 1, 0, 3, 2, 1, 2, 5, 1, 5, 4, 2, 3, 6, 2, 6, 5, 4, 5, 7, 5, 6, 7])
      indices.push(start + i);
  }
  function spray(x, y, z, r, h, foliage = herbs, count = 17) {
    for (let i = 0; i < count; i++) {
      const a = 2.4 * i + random() * 0.65,
        t = (i + 0.5) / count;
      const span = r * (1.04 - t * 0.72) * between(0.84, 1.13);
      blade(
        x + 0.12 * r * cos(a),
        y,
        z + 0.12 * r * sin(a),
        a,
        span,
        h * (t * 1.15 - 0.16),
        r * between(0.13, 0.235),
        h * between(0.27, 0.49),
        pick(foliage),
      );
    }
  }
  // Petals cup around a tilted disk. Point the faces toward the aisle and
  // give each lip a warm edge, even on the blue and violet varieties.
  function flower(x, y, z, r, c, petals = 6, tilt = 0.56, spin = 0, heart = gold) {
    const ca = cos(tilt),
      sa = sin(tilt),
      cs = cos(spin),
      sn = sin(spin),
      angle = tilt === PI / 2 ? -0.5 * PI : random() * tau;
    function point(u, v, lift, hue, k, nx, nz) {
      const len = hypot(nx, 1, nz);
      return vertex(
        x + r * (cs * u + sn * (v * ca + lift * sa)),
        y + r * (lift * ca - v * sa),
        z + r * (cs * (v * ca + lift * sa) - sn * u),
        hue,
        k,
        (cs * nx + sn * (nz * ca + sa)) / len,
        (ca - nz * sa) / len,
        (cs * (nz * ca + sa) - sn * nx) / len,
      );
    }
    const center = point(0, 0, 0.24, heart, 1.35, 0, 0);
    let previous;
    for (let j = 0; j < petals; j++) {
      const a = angle + (tau * j) / petals,
        u = cos(a),
        v = sin(a);
      const reach = tilt === PI / 2 ? 1 : between(0.9, 1.07),
        w = 2.34 / petals;
      const lip = between(0.16, 0.37),
        k = positions.length / 3;
      point(0.29 * u, 0.29 * v, 0.09, heart, 0.78, u, v);
      point(0.19 * u, 0.19 * v, 0, c, 0.57, 0, 0);
      for (const side of [-1, 1]) {
        point(
          0.62 * u - side * w * v,
          0.62 * v + side * w * u,
          0.16,
          c,
          0.96,
          side * v * 0.4,
          -side * u * 0.4,
        );
        point(
          0.87 * reach * u - side * w * 0.67 * v,
          0.87 * reach * v + side * w * 0.67 * u,
          lip,
          c,
          1.24,
          -0.32 * u,
          -0.32 * v,
        );
      }
      point(reach * u, reach * v, lip + 0.03, c, 1.31, -0.45 * u, -0.45 * v);
      if (j) indices.push(center, k, previous);
      previous = k;
      indices.push(k + 1, k + 4, k + 2, k + 2, k + 4, k + 5, k + 2, k + 5, k + 3, k + 3, k + 5, k + 6);
    }
    indices.push(center, center + 1, previous);
  }

  // Ground the dollhouse in a deep green surround. A continuous rim runs
  // around the cut, stopping exactly at the two adjacent Route 104 warps.
  const door = (map.warps[0].x + map.warps[1].x) / 2;
  for (const [pad, c] of [
    [0, 0x151326],
    [0.5, 0x142338],
    [2.6, 0x20434a],
    [8, 0x132939],
    [29, 0x0d1c2c],
  ]) {
    const j = positions.length / 3;
    for (const [sx, sz] of [
      [-1, -1],
      [-1, 1],
      [1, 1],
      [1, -1],
    ]) {
      // Keep the surround in cool fill even beyond the sun's shadow map.
      const i = vertex(7 + sx * (7.6 + pad), -0.69, 4 + sz * (4.55 + pad), c, 1, -0.6, 0.8, 0);
      if (pad) {
        const b = j + ((i - j + 1) % 4);
        indices.push(i - 4, i, b, i - 4, b, b - 4);
      }
    }
    if (!pad) indices.push(j, j + 1, j + 2, j, j + 2, j + 3);
  }
  slab(ink, 7, -0.41, 4, 15.65, 0.27, 9.56, 0.26);
  slab(cedar, 7, -0.095, 4, 15.52, 0.345, 9.44, 0.19);
  slab(honey, 7, -0.31, 4, 15.54, 0.044, 9.46, 0.18);
  slab(umber, 7, -0.022, 4, 15.41, 0.11, 9.36, 0.14);
  flush("Cutaway • lacquer plinth");

  const fixtures = [];
  for (let z = 1; z < map.height; z++)
    for (let x = 0; x < map.width; x++) if (map.solid(x, z)) fixtures.push([x, z]);
  // Paint the bounce under the benches into the hinoki. Fine seams follow
  // the board lengths, while the patches of light cross several boards.
  function light(x, z) {
    let d = min(x + 0.5, 14.5 - x, 8.75 - z);
    for (const [u, v] of fixtures) {
      if (Math.abs(x - u) > 1.3 || Math.abs(z - v) > 1.3) continue;
      d = min(d, hypot(max(0, Math.abs(x - u) - 0.36), max(0, Math.abs(z - v) - 0.38)));
    }
    const mottling =
      0.048 * sin(4 * x + z * 2) * cos(3 * z - x) + 0.024 * sin(9 * x - z) * sin(z * 12 + 2 * x);
    const sun = 0.5 + 0.47 * sin(x * 1.93 - z * 2.37 + 0.54 * cos(x + z));
    const shade = Math.pow(0.5 + 0.5 * cos(3.32 * z - 1.89 * x), 10) * (0.5 + 0.5 * cos(1.47 * x + z));
    return (0.8 + 0.27 * sun + mottling - 0.16 * shade) * (1 - 0.64 * exp(-max(0, d) * 4.45));
  }
  const plank = 0.375;
  for (let row = 0; row < 20; row++) {
    const back = 1 + row * plank;
    let left = -0.5;
    while (left < 14.49) {
      let right = min(14.5, left + between(2.1, 4.3));
      if (right > 13.63) right = 14.5;
      const c = tint(pick([0xf2bd7f, 0xf6c88d, 0xf4c286, 0xedbc83]), between(0.9, 1.02));
      const count = Math.ceil((right - left) * 5);
      for (let i = 0; i <= count; i++) {
        const x = left + ((right - left - 0.009) * i) / count;
        for (const [offset, k] of [
          [0, 0.78],
          [0.021, 1.07],
          [0.196, 1],
          [plank - 0.008, 0.96],
        ]) {
          const z = back + offset;
          const j = vertex(x, 0, z, c, k * light(x, z));
          if (i && offset) indices.push(j - 5, j - 4, j, j - 5, j, j - 1);
        }
      }
      for (let j = 0; j < 4; j++) {
        const x = between(left + 0.07, right - 0.45),
          z = back + between(0.04, 0.33);
        const d = min(between(0.28, 1.4), right - x - 0.05),
          hue = j % 2 ? 0xffdea0 : 0xdba96b;
        const k = vertex(x, 0.003, z, hue, light(x, z));
        vertex(x + d * 0.43, 0.003, z + 0.009, hue, light(x + d * 0.43, z));
        vertex(x + d, 0.003, z - 0.009, hue, light(x + d, z));
        indices.push(k, k + 1, k + 2);
      }
      left = right;
    }
  }
  for (const [x, z, n] of [
    [1.1, 7.4, 8],
    [2.5, 1.82, 9],
    [5, 5.7, 12],
    [8.9, 7.1, 11],
    [11, 3.85, 8],
    [11.68, 5.5, 10],
    [7, 7.68, 9],
  ]) {
    for (let i = 0; i < n; i++) {
      const u = x + between(-0.73, 0.72),
        v = z + between(-0.58, 0.51);
      if (v > 8.4 || map.solid(Math.round(u), Math.round(v))) continue;
      blade(
        u,
        0.008,
        v,
        tau * random(),
        between(0.067, 0.115),
        0.004,
        0.035,
        0.009,
        pick([...rose, ...pearl, ...apricot]),
      );
    }
  }
  flush("Sun on the hinoki floor");

  for (const s of [-1, 1]) {
    const x = 7 + s * 7.59;
    slab(cedar, x, 0.315, 4.92, 0.21, 0.41, 7.45);
    slab(jade, x, 0.361, 4.92, 0.26, 0.068, 7.45);
    box(honey, x - s * 0.135, 0.285, 4.92, 0.018, 0.031, 7.22);
    for (const z of [2, 4.63, 6.97, 8.52]) {
      slab(umber, x, 0.41, z, 0.29, 0.54, 0.31);
      slab(cypress, x, 0.46, z, 0.32, 0.075, 0.34);
      slab(pine, x, 0.53, z, 0.29, 0.076, 0.31);
      disk(gold, x, 0.541, z, 0.061, 0.025);
    }
    const end = 7 + s * 7.5,
      start = door + s * 1.045,
      center = (start + end) * 0.5;
    const length = Math.abs(end - start);
    slab(cedar, center, 0.098, 8.575, length, 0.18, 0.21);
    slab(jade, center, 0.14, 8.575, length, 0.063, 0.234);
    for (let i = 0; i < length; i += 1.42) {
      box(honey, start + s * (i + 0.08), 0.015, 8.684, 0.038, 0.17, 0.024);
    }
    slab(umber, start, 0.236, 8.56, 0.18, 0.31, 0.28);
    slab(gold, start, 0.26, 8.56, 0.2, 0.037, 0.3);
    slab(pine, start, 0.31, 8.56, 0.18, 0.061, 0.268);
  }
  for (const [i, c] of [umber, 0xa22134, honey, 0xe3432f].entries()) {
    slab(c, door, 0.008 + i * 0.004, 8, 2 - i * 0.085, 0.012, 1.025 - i * 0.065, 0.085);
  }
  for (const s of [-1, 1]) {
    for (let j = -3; j <= 3; j++) box(silk, door + s * 0.761, 0.025, 8 + j * 0.108, 0.042, 0.008, 0.071);
    box(silk, door + s * 0.161, 0.028, 8.084, 0.405, 0.008, 0.084, s * 0.59);
    for (let j = 0; j < 5; j++) {
      const a = (j * tau) / 5;
      oval(silk, door + s * 0.529 + 0.086 * sin(a), 0.027, 8 + 0.086 * cos(a), 0.049, 0.006, 0.06, a);
    }
    disk(gold, door + s * 0.529, 0.028, 8, 0.048, 0.011);
  }
  slab(cypress, door, -0.015, 8.66, 1.98, 0.23, 0.32);
  slab(honey, door, -0.012, 8.719, 1.92, 0.01, 0.039, 0.01);
  slab(cedar, door, -0.237, 8.815, 2.09, 0.31, 0.36);
  flush("Open threshold • Route 104");

  // Rear elevation. A curved glass clerestory sweeps up from the shoji.
  // The low panes carry bands of diffuse green from the trees outside.
  const posts = [-0.54, 2.16, 5.28, 8.72, 11.84, 14.54];
  slab(pine, 7, 0.89, 0.46, 15.22, 0.99, 1.13);
  slab(cypress, 7, 0.93, 1, 15.31, 0.114, 0.39);
  box(umber, 7, 0.43, 1.028, 15.13, 0.74, 0.06);
  for (let i = 0; i < 5; i++) {
    const left = posts[i],
      width = posts[i + 1] - left,
      center = left + width / 2;
    const centerBay = i === 2;
    const levels = [
      [0.79, 0.929, 0x52998b],
      [1.32, 0.929, 0x89c985],
      [1.97, 0.929, 0xe5f6ac],
      [2.6, 0.929, 0xfff9cf],
      [3.33, 0.929, 0x9edfd6],
      [3.56, 0.84, 0x89cdd3],
      [3.78, 0.66, 0x74b4c4],
      [3.96, 0.39, 0xb5eddd],
      [4.05, 0.06, 0xe0f5cf],
      [4.08, -0.38, 0x83c7c2],
    ];
    for (let j = 0; j < 6; j++) {
      const x = left + (width * j) / 6,
        next = left + (width * (j + 1)) / 6;
      const k = between(0.92, 1.11);
      for (const [level, [y, z, c]] of levels.entries()) {
        const f = max(0, (level - 4) * 0.3),
          ny = sin(f),
          nz = cos(f);
        // Reflected sky runs diagonally across several lights at once.
        const glass = (u) => {
          const t = u + 1.35 * z;
          const sky = sin(1.14 * t) ** 6;
          return level < 4
            ? c
            : new T.Color(c).lerp(new T.Color(0xfffbd9), sky * 0.56 + 0.12 * cos(3 * t) ** 2);
        };
        const b = vertex(x, y, z, glass(x), k, 0, ny, nz);
        vertex(next, y, z, glass(next), k * 1.075, 0, ny, nz);
        if (level) indices.push(b - 2, b - 1, b, b, b - 1, b + 1);
      }
      if (j) {
        if (!centerBay) box(cedar, x, 2.11, 0.982, 0.036, 2.44, 0.059);
        wire(
          pine,
          0.034,
          levels.slice(4).map(([y, z]) => [x, y + 0.014, z + 0.019]),
          7,
        );
      }
      if (j % 3 !== 1 && !centerBay) {
        const p = vertex(x + 0.047, 2.05, 0.945, silk, 1.24, 0, 0, 1);
        vertex(x + 0.15, 2.05, 0.945, silk, 1.24, 0, 0, 1);
        vertex(next - 0.056, 2.91, 0.945, silk, 1.05, 0, 0, 1);
        vertex(next - 0.19, 2.91, 0.945, silk, 1.05, 0, 0, 1);
        indices.push(p, p + 1, p + 2, p, p + 2, p + 3);
      }
    }
    if (!centerBay) {
      for (const h of [1.49, 2.62, 2.75, 3.2]) box(cedar, center, h, 1, width, 0.05, 0.081);
      for (let j = 0; j < 6; j++) {
        const p = left + (width * j) / 6;
        for (const s of [-1, 1])
          rod(cypress, 0.02, p, 2.98 + s * 0.218, 1.01, p + width / 6, 2.98 - s * 0.218, 1.01);
      }
    }
    for (const [h, z] of [
      [3.79, 0.69],
      [4.073, 0.061],
    ])
      rod(jade, 0.044, left, h, z, posts[i + 1], h, z);
  }
  for (const [i, x] of posts.entries()) {
    slab(cedar, x, 3.45, 1.03, 0.215, 3.48, 0.324);
    box(cypress, x - 0.039, 1.89, 1.195, 0.044, 2.63, 0.024);
    for (const y of [0.41, 3.18]) {
      slab(pine, x, y, 1.025, 0.283, 0.247, 0.39);
      slab(honey, x, y + 0.016, 1.025, 0.29, 0.051, 0.398);
    }
    slab(umber, x, 3.3, 1.05, 0.399, 0.129, 0.433);
    wire(
      jade,
      0.081,
      [
        [x, 3.32, 1.03],
        [x, 3.65, 0.921],
        [x, 4, 0.524],
        [x, 4.137, 0.09],
        [x, 4.15, -0.395],
      ],
      10,
    );
    for (const z of [-0.27, -0.16]) rod(honey, 0.094, x, 4.145, z, x, 4.145, z + 0.047);
    slab(pine, x, 3.524, 1.056, 0.27, 0.101, 0.403);
    disk(gold, x, 3.538, 1.076, 0.064, 0.03);
    if (i > 0 && i < 5)
      for (const s of [-1, 1]) rod(cedar, 0.062, x, 2.84, 1.084, x + s * 0.56, 3.319, 1.084);
  }
  slab(umber, 7, 3.417, 1, 15.46, 0.158, 0.415);
  slab(cypress, 7, 3.474, 1, 15.52, 0.075, 0.456);
  slab(pine, 7, 4.17, -0.4, 15.45, 0.22, 0.217);
  slab(enamel, 7, 4.216, -0.4, 15.51, 0.055, 0.247);
  // Five bowed lights over the round window. Each petal fans out
  // from the roof to a rolled brass edge just above the hanging crest.
  for (let panel = 0; panel < 5; panel++) {
    const glaze = [0x349f91, 0xff9079, 0xffcd68, 0xff9079, 0x349f91][panel];
    for (let i = 0; i <= 8; i++) {
      const u = i / 8,
        arch = sin(PI * u);
      const dx = (panel + u - 2.5) / 2.5;
      const crown = 1 - dx * dx;
      const edge = 1.19 + 0.13 * crown + 0.081 * arch;
      const lip = 3.538 + 0.167 * crown - 0.105 * arch;
      const section = [
        [0.99, 3.91, 0.433, pine],
        [1.15, 4.033 + 0.052 * arch, 0.658, glaze],
        [1.31, 3.93 + 0.063 * arch, 0.958, silk],
        [1.435, lip + 0.064, edge - 0.018, glaze],
        [1.435, lip + 0.041, edge, gold],
        [1.435, lip, edge, cedar],
        [1.435, lip - 0.017, edge - 0.046, pine],
      ];
      if (!i || (panel === 4 && i === 8)) {
        // Raised leading sits on each shared seam. Brace the two ends
        // against the timber header below the glass.
        for (let j = 1; j <= 4; j++) {
          const [a, b, c] = section[j - 1],
            [w, y, z] = section[j];
          rod(pine, 0.021, 7 + dx * a, b, c, 7 + dx * w, y, z);
        }
        if (Math.abs(dx) === 1) rod(cedar, 0.033, 7 + dx * 1.435, lip, edge, 7 + dx * 1.435, 3.431, 1.078);
      }
      for (const [j, [w, y, z, c]] of section.entries()) {
        const b = vertex(
          7 + dx * w,
          y,
          z,
          i === 0 || i === 8 ? pine : c,
          0.79 + 0.35 * arch,
          0,
          j < 4 ? 0.8 : 0,
          j < 4 ? 0.6 : 1,
        );
        const prev = b - section.length;
        if (i && j) indices.push(prev - 1, prev, b, prev - 1, b, b - 1);
      }
    }
  }
  // Marumado and suspended shop crest. Concentric mouldings carry the
  // plum blossom from the threshold up into the warmest pane.
  function ring(c, x, y, z, r, t) {
    piece(new T.TorusGeometry(r, t, 6, 40), c, x, y, z, 1, 1, 1);
  }
  ring(pine, 7, 2.068, 1.009, 1.241, 0.107);
  ring(honey, 7, 2.068, 1.065, 1.148, 0.029);
  // Two soft ridgelines seen through the circular pane. Trim at the
  // inside of the moulding so they disappear behind the jambs.
  for (const s of [-1, 1]) {
    for (let i = 0; i <= 30; i++) {
      const dx = (i - 15) * 0.074,
        arc = Math.sqrt(1.145 ** 2 - dx * dx);
      const z = 0.949 + 0.006 * s;
      const y = 1.48 + 0.19 * s + 0.272 * exp(-4 * (dx + 0.41 * s) ** 2) + 0.023 * sin(14 * dx);
      const low = 2.068 - arc,
        high = max(low + 0.007, y);
      const j = vertex(7 + dx, low, z, 0x639f78, 1, 0, 0, 1);
      vertex(7 + dx, high, z, s > 0 ? 0x92c77b : 0x93cfc0, 1.12, 0, 0, 1);
      if (i) indices.push(j - 2, j, j + 1, j - 2, j + 1, j - 1);
    }
  }
  for (const s of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      const dx = 0.64 + j * 0.185;
      box(cedar, 7 + s * dx, 2.07, 1.001, 0.035, 2 * Math.sqrt(1.3 - dx * dx), 0.045);
    }
    box(cedar, 7 + s * 0.912, 2.13, 1.018, 0.54, 0.036, 0.066);
  }
  rod(umber, 0.026, 7, 2.913, 1.179, 7, 3.445, 1.179);
  ring(cedar, 7, 2.572, 1.177, 0.48, 0.055);
  disk(pine, 7, 2.572, 1.178, 0.46, 0.067, PI / 2);
  ring(gold, 7, 2.572, 1.215, 0.425, 0.017);
  for (let j = 0; j < 5; j++) {
    const a = (j * tau) / 5,
      u = sin(a),
      v = cos(a);
    oval(silk, 7 + 0.221 * u, 2.572 + 0.221 * v, 1.248, 0.124, 0.158, 0.052, 0, 0, -a);
    oval(honey, 7 + 0.146 * u, 2.572 + 0.146 * v, 1.302, 0.024, 0.042, 0.018, 0, 0, -a);
  }
  disk(cedar, 7, 2.572, 1.285, 0.122, 0.062, PI / 2);
  disk(gold, 7, 2.572, 1.32, 0.093, 0.027, PI / 2);
  flush("Marumado • conservatory glass");

  function lantern(x, y) {
    const z = 1.416;
    rod(umber, 0.018, x, 3.39, 1.186, x, 3.39, z);
    rod(umber, 0.021, x, y + 0.34, z, x, 3.39, z);
    pottery(
      x,
      y - 0.38,
      z,
      0.279,
      0.76,
      [
        [0.49, 0, ink],
        [0.53, 0.08, 0xff663b],
        [0.87, 0.18, 0xff8828],
        [1, 0.37, 0xffbf42, 1.3],
        [1, 0.61, 0xffea81, 1.31],
        [0.88, 0.81, 0xffb43f],
        [0.61, 0.93, 0xff6035],
        [0.46, 1, ink],
      ],
      16,
    );
    for (const s of [-1, 1]) {
      disk(pine, x, y + s * 0.369, z, 0.156, 0.079);
      disk(gold, x, y + s * 0.322, z, 0.161, 0.022);
      for (const d of [0.074, 0.197]) disk(0xee8430, x, y + s * d, z, d < 0.1 ? 0.283 : 0.26, 0.016);
    }
    oval(gold, x, y - 0.447, z, 0.06, 0.06, 0.06);
    piece(new T.CylinderGeometry(0.026, 0.074, 0.17, 7), vermilion, x, y - 0.555, z, 1, 1, 1);
  }
  const lanterns = [0.19, 5.06, 9.157, 13.818];
  // Twisted vines trained along the header. Wisteria racemes hang in
  // uneven groups and taper from dark violet cups to pale tips.
  function wisteria(x0, run) {
    const vine = (t) => [
      x0 + run * t,
      3.48 - 0.267 * sin(PI * t) + 0.089 * sin(t * 11),
      1.295 + 0.11 * cos(t * 7),
    ];
    wire(
      moss,
      0.041,
      Array.from({ length: 10 }, (_, i) => vine(i / 9)),
    );
    for (let i = 0; i < run * 25; i++) {
      const [x, y, z] = vine(random());
      const a = random() * tau;
      blade(x, y, z, a, between(0.18, 0.41), between(-0.31, 0.23), between(0.066, 0.139), 0.068, pick(ferns));
    }
    for (let i = 0; i < run * 2.85; i++) {
      const [x, y, z] = vine((i + 0.5) / (run * 2.85)),
        len = between(0.34, 0.93);
      if (lanterns.some((v) => Math.abs(v - x) < 0.314)) continue;
      rod(moss, 0.012, x, y, z, x + 0.04, y - len, z + 0.116);
      for (let j = 0; j < 13; j++) {
        const t = (j + 1) / 13,
          r = 0.103 * (1 - t * 0.66),
          a = j * 2.39;
        const dx = x + r * cos(a) + 0.04 * t,
          dz = z + r * sin(a) + t * 0.116;
        const c = t < 0.33 ? 0x8851bf : t < 0.7 ? 0xb77ce6 : 0xe6bafe;
        oval(c, dx, y - t * len, dz, r, 0.096 - 0.049 * t, r * 0.83, 0, 0.35 * sin(a), 0.58 * cos(a));
      }
    }
  }
  function jasmine(s) {
    const vine = (t) => [
      7 + s * (7.49 + 0.121 * sin(14 * t)),
      3.548 - 2.354 * t,
      1.243 + 0.081 * cos(14 * t),
    ];
    wire(
      moss,
      0.026,
      Array.from({ length: 17 }, (_, i) => vine(i / 16)),
      24,
    );
    for (let j = 0; j < 39; j++) {
      const t = j / 40,
        [x, y, z] = vine(t);
      const a = j * 2.399,
        r = between(0.148, 0.333) * (1.17 - 0.51 * t);
      blade(x, y, z, a, r, -0.68 * r, 0.39 * r, 0.08, pick(ferns), 0x9cc942);
      if (j % 7 === 3) {
        const u = x + 0.112 * cos(a);
        rod(moss, 0.012, x, y, z, u, y - 0.047, z + 0.115);
        flower(u, y - 0.047, z + 0.115, 0.109, pearl[1], 5, 0.86);
      }
    }
  }
  for (const x of lanterns.slice(0, 2)) lantern(x, 2.569);
  wisteria(-0.54, 3.8);
  wisteria(3.37, 2.56);
  jasmine(-1);
  flush("West trellis • wisteria and jasmine");
  for (const x of lanterns.slice(2)) lantern(x, 2.569);
  wisteria(8.36, 2.27);
  wisteria(11.38, 3.22);
  jasmine(1);
  flush("East trellis • wisteria and jasmine");

  // The short return of the counter stays below the proprietor's waist.
  // Keep the long side empty at (1,3) except for the change tray.
  for (const [x, z, w, d] of [
    [1, 3.49, 0.9, 3.85],
    [0.015, 4.99, 0.954, 0.85],
  ]) {
    for (const [y, c, h, extra] of [
      [0.135, umber, 0.15, -0.045],
      [0.186, honey, 0.052, -0.01],
      [0.727, jade, 0.547, -0.067],
      [0.786, umber, 0.074, -0.024],
      [0.83, honey, 0.045, 0.01],
      [0.92, cypress, 0.095, 0.053],
    ])
      slab(c, x, y, z, w + extra, h, d + extra, 0.087);
  }
  for (const x of [-0.318, 0.121, 0.56, 0.999, 1.25]) box(pine, x, 0.46, 5.395, 0.041, 0.55, 0.04);
  for (const x of [0.122, 0.978]) flower(x, 0.468, 5.444, 0.184, silk, 5, PI / 2);
  for (let j = 0; j < 6; j++) box(pine, 1.419, 0.46, 1.79 + 0.68 * j, 0.04, 0.546, 0.048);
  for (const x of [0.675, 1.319]) {
    box(honey, x, 0.924, 3.48, 0.019, 0.009, 3.592);
    for (const z of [1.74, 2.565, 3.748, 5.187]) disk(umber, x, 0.931, z, 0.024, 0.011);
  }
  // Loose ribbon unwinds into the open corner of the wrapping bench.
  wire(
    rose[0],
    0.017,
    [
      [-0.19, 1, 4.83],
      [0.044, 0.927, 4.711],
      [0.36, 0.937, 4.821],
      [0.304, 0.949, 5.023],
      [0.202, 0.936, 4.887],
      [0.456, 0.94, 4.787],
      [0.691, 0.932, 4.918],
    ],
    18,
  );
  // A vintage till with curved enamel hood, two rows of keys, a brass
  // drawer pull, projecting fare window and a roll of receipt paper.
  slab(ink, 1, 1.009, 2, 0.599, 0.089, 0.667);
  slab(enamel, 1, 1.123, 2, 0.571, 0.126, 0.62);
  slab(pine, 1, 1.155, 2, 0.563, 0.045, 0.564);
  box(0x93dbb1, 1, 1.205, 2.072, 0.526, 0.105, 0.37, 0, 0.229);
  box(jade, 1, 1.294, 1.846, 0.536, 0.292, 0.269);
  piece(new T.CylinderGeometry(0.135, 0.135, 0.542, 12), jade, 1, 1.437, 1.846, 1, 1, 1, 0, 0, PI / 2);
  box(ink, 1, 1.419, 1.988, 0.435, 0.147, 0.024);
  for (let j = 0; j < 4; j++) {
    box(0xa9f6bc, 0.859 + j * 0.092, 1.426, 2.006, 0.052, 0.069, 0.015);
    for (let k = 0; k < 2; k++)
      disk(j === 3 ? gold : silk, 0.82 + j * 0.119, 1.271 - 0.023 * k, 2.021 + k * 0.111, 0.04, 0.058);
  }
  box(gold, 1, 1.071, 2.322, 0.22, 0.031, 0.049);
  rod(silk, 0.081, 0.729, 1.305, 1.977, 0.729, 1.305, 2.15);
  slab(pine, 1.025, 0.946, 3.025, 0.436, 0.026, 0.531);
  slab(enamel, 1.025, 0.953, 3.025, 0.358, 0.017, 0.453);
  for (const [x, z] of [
    [0.941, 3.09],
    [1.083, 3.054],
    [1.018, 2.939],
  ])
    disk(gold, x, 0.969, z, 0.052, 0.021);

  // Order ledger, stitched binding, a loose pencil and spools of ribbon.
  slab(umber, 1, 0.962, 4.384, 0.61, 0.047, 0.77, 0.025);
  for (const s of [-1, 1]) {
    const z = 4.384 + s * 0.174;
    slab(0xffecb4, 1, 1, z, 0.56, 0.043, 0.34, 0.015);
    for (let j = 0; j < 5; j++)
      box(0xbe8669, 0.812 + j * 0.084, 1.005, z, 0.014, 0.007, between(0.132, 0.26));
    box(vermilion, 1.207, 1.006, z, 0.012, 0.007, 0.235);
  }
  rod(0xffc83b, 0.017, 0.676, 0.943, 4.137, 0.589, 0.943, 4.58);
  rod(ink, 0.015, 0.589, 0.943, 4.58, 0.581, 0.943, 4.627);
  for (const [x, z, c] of [
    [-0.193, 4.824, rose[0]],
    [0.05, 4.923, jade],
    [-0.168, 5.08, 0xffc03d],
  ]) {
    disk(umber, x, 1, z, 0.107, 0.156);
    disk(c, x, 1, z, 0.105, 0.129);
    disk(honey, x, 1.081, z, 0.106, 0.012);
    disk(ink, x, 1.092, z, 0.029, 0.014);
  }
  // Framed botanical print above the till.
  for (const [z, c, w, h] of [
    [1.066, umber, 1.033, 1.29],
    [1.13, gold, 0.922, 1.18],
    [1.176, silk, 0.87, 1.128],
  ])
    box(c, 1.349, 2.086, z, w, h, 0.073);
  wire(moss, 0.016, [
    [1.192, 1.62, 1.231],
    [1.257, 1.944, 1.231],
    [1.504, 2.237, 1.231],
  ]);
  oval(jade, 1.16, 1.99, 1.237, 0.064, 0.178, 0.017, 0, 0, 0.742);
  oval(moss, 1.417, 1.888, 1.237, 0.071, 0.179, 0.018, 0, 0, -0.943);
  flower(1.481, 2.274, 1.232, 0.262, vermilion, 5, PI / 2);
  box(vermilion, 1.642, 1.687, 1.233, 0.096, 0.105, 0.018);
  flush("Florist • orders and change");

  // Galvanized buckets of cut stems, wrapped with straw ties.
  function bouquet(x, y, z, r, palette) {
    const h = r * 2.45;
    pottery(x, y, z, r, h, [
      [0.68, 0, pine],
      [0.7, 0.11, 0x60929a],
      [0.87, 0.46, 0xb2c9ba],
      [0.96, 0.91, 0x76a1a7],
      [1, 0.949, silk],
      [1, 1, 0x8eafba],
      [0.89, 0.98, pine],
    ]);
    disk(pine, x, y + h * 0.965, z, r * 0.91, 0.02);
    disk(honey, x, y + h * 0.49, z, r * 0.887, 0.042);
    spray(x, y + h * 0.91, z, r * 1.38, r * 1.74, ferns, 11);
    for (let i = 0; i < 8; i++) {
      const reach = r * 1.07 * Math.sqrt(i / 8),
        a = i * 2.4;
      const u = x + reach * cos(a),
        v = z + reach * sin(a),
        top = y + h + r * between(1.67, 2.44) - reach * 0.72;
      rod(moss, 0.014, x, y + h * 0.92, z, u, top, v);
      flower(u, top, v, r * between(0.47, 0.68), pick(palette), 6, between(0.28, 0.94), cos(a) * 0.9);
    }
  }
  bouquet(2.59, 0.002, 1.239, 0.207, apricot);
  bouquet(3.17, 0.002, 1.245, 0.236, iris);
  bouquet(5.884, 0.002, 1.259, 0.245, rose);
  bouquet(9.371, 0.002, 1.24, 0.221, pearl);

  // Tool rail. The trowel flares to a folded blade, and the fork has
  // three bent tines. The narrow shears hang open under their hinge.
  slab(cedar, 4.145, 2.279, 1.119, 1.304, 0.177, 0.187);
  for (const x of [3.701, 4.112, 4.535]) {
    rod(gold, 0.038, x, 2.191, 1.196, x, 2.191, 1.327);
    if (x < 4.5) {
      rod(umber, 0.062, x, 1.782, 1.305, x, 2.166, 1.305);
      rod(honey, 0.066, x, 1.814, 1.305, x, 1.902, 1.305);
      rod(pine, 0.026, x, 1.593, 1.305, x, 1.823, 1.305);
    }
  }
  blade(3.701, 1.687, 1.287, PI / 2, 0.126, -0.459, 0.147, -0.011, 0x94c7ce);
  rod(pine, 0.027, 3.985, 1.6, 1.305, 4.24, 1.6, 1.305);
  for (let j = -1; j < 2; j++) {
    const x = 4.112 + j * 0.12;
    wire(0x63919a, 0.026, [
      [x, 1.6, 1.305],
      [x, 1.37, 1.305],
      [x, 1.311, 1.407],
    ]);
  }
  for (const s of [-1, 1]) {
    ring(vermilion, 4.535 + s * 0.099, 2.058, 1.28, 0.091, 0.026);
    wire(0x62929a, 0.028, [
      [4.535 + s * 0.102, 1.973, 1.28],
      [4.535, 1.788, 1.31],
      [4.535 - s * 0.118, 1.45, 1.33],
    ]);
  }
  oval(gold, 4.535, 1.788, 1.359, 0.051, 0.051, 0.026);
  slab(jade, 4.164, 0.447, 1.24, 1.27, 0.45, 0.488);
  slab(cypress, 4.164, 0.515, 1.24, 1.329, 0.092, 0.554);
  for (let i = 0; i < 3; i++) {
    const x = 3.759 + i * 0.405;
    for (let j = 0; j <= i; j++) pot(x, 0.511 + j * 0.134, 1.237, 0.186, 0.272, i === 1 ? enamel : clay);
  }
  flush("Bouquets • potting tools");

  // Tiered seed packet display and enamel watering can.
  for (const x of [6.662, 8.338]) slab(pine, x, 1.197, 1.912, 0.105, 1.214, 0.804);
  box(umber, 7.5, 0.631, 1.635, 1.652, 1.217, 0.103);
  for (const [i, y] of [0.182, 0.634, 1.094].entries()) {
    const z = 2.009 - i * 0.086;
    slab(cypress, 7.5, y, z, 1.847, 0.114, 0.823);
    if (i === 2) break;
    for (let j = 0; j < 7; j++) {
      const x = 6.822 + j * 0.224,
        c = [rose, iris, apricot, pearl][(j + 2 * i) % 4][1];
      box(0xe3bb74, x, y + 0.179, z + 0.121, 0.209, 0.357, 0.214, 0, -0.194);
      box(silk, x, y + 0.183, z + 0.226, 0.207, 0.356, 0.038, 0, -0.194);
      box(c, x, y + 0.312, z + 0.226, 0.202, 0.064, 0.022, 0, -0.194);
      oval(c, x, y + 0.19, z + 0.246, 0.061, 0.058, 0.024);
      box(moss, x + 0.036, y + 0.136, z + 0.266, 0.076, 0.024, 0.021, 0, 0, 0.515);
    }
    box(jade, 7.5, y + 0.053, z + 0.391, 1.773, 0.124, 0.051);
    box(gold, 7.5, y + 0.119, z + 0.391, 1.751, 0.017, 0.061);
  }
  // A florist's copper and sea-green enamel can. The lip turns back
  // inside the vessel so the high camera sees a real hollow and water.
  function gardenCan(x, y, z) {
    const copper = 0xbf6132;
    pottery(
      x,
      y,
      z,
      0.35,
      0.54,
      [
        [0.78, 0, pine],
        [0.89, 0.025, copper],
        [0.91, 0.074, honey],
        [0.9, 0.11, jade],
        [1, 0.36, enamel],
        [0.98, 0.68, enamel],
        [0.92, 0.78, jade],
        [0.91, 0.805, gold],
        [0.88, 0.83, copper],
        [0.63, 0.95, enamel],
        [0.64, 1, honey],
        [0.57, 1, gold],
        [0.565, 0.93, copper],
        [0.57, 0.79, pine],
      ],
      22,
    );
    disk(pine, x, y + 0.427, z, 0.203, 0.018);
    oval(0x6cdbce, x - 0.069, y + 0.436, z + 0.08, 0.07, 0.004, 0.016);
    wire(
      copper,
      0.029,
      [
        [x - 0.304, y + 0.405, z],
        [x - 0.284, y + 0.69, z - 0.082],
        [x, y + 0.792, z - 0.122],
        [x + 0.284, y + 0.69, z - 0.082],
        [x + 0.304, y + 0.405, z],
      ],
      18,
    );
    wire(
      cedar,
      0.046,
      [
        [x - 0.147, y + 0.77, z - 0.113],
        [x, y + 0.792, z - 0.122],
        [x + 0.147, y + 0.77, z - 0.113],
      ],
      8,
    );
    for (const d of [-1, 1]) {
      oval(gold, x + d * 0.146, y + 0.77, z - 0.113, 0.019, 0.052, 0.052);
      oval(copper, x + d * 0.313, y + 0.396, z, 0.042, 0.061, 0.057);
    }
    // The rose of the spout tilts toward the light, with a recessed brass face.
    wire(
      jade,
      0.055,
      [
        [x + 0.272, y + 0.19, z],
        [x + 0.428, y + 0.267, z],
        [x + 0.51, y + 0.451, z],
        [x + 0.591, y + 0.56, z],
      ],
      10,
    );
    const nozzle = (glaze, radius, a, b) =>
      rod(
        glaze,
        radius,
        x + 0.59 + a * 0.6,
        y + 0.56 + a * 0.8,
        z,
        x + 0.59 + b * 0.6,
        y + 0.56 + b * 0.8,
        z,
      );
    nozzle(copper, 0.063, -0.044, 0.028);
    nozzle(honey, 0.088, 0.011, 0.052);
    nozzle(gold, 0.111, 0.044, 0.066);
    nozzle(copper, 0.093, 0.066, 0.071);
    for (let j = 0; j < 7; j++) {
      const a = (j * tau) / 6,
        h = j === 6 ? 0 : 0.059;
      oval(
        umber,
        x + 0.633 + 0.8 * h * cos(a),
        y + 0.617 - 0.6 * h * cos(a),
        z + h * sin(a),
        0.012,
        0.012,
        0.012,
      );
    }
    // A hand-painted daisy with gilt dots wraps around the belly.
    for (let i = 0; i < 8; i++) {
      const a = (i * tau) / 8;
      oval(silk, x + 0.079 * sin(a), y + 0.262 + 0.079 * cos(a), z + 0.34, 0.031, 0.061, 0.016, 0, 0, -a);
    }
    oval(gold, x, y + 0.262, z + 0.354, 0.053, 0.052, 0.024);
    for (const d of [-1, 1])
      for (const a of [0.55, 0.86, 1.17]) {
        oval(honey, x + d * 0.345 * sin(a), y + 0.255, z + 0.345 * cos(a), 0.021, 0.023, 0.022);
      }
  }
  gardenCan(7.406, 1.094, 1.827);
  for (const [x, c] of [
    [6.843, vermilion],
    [8.235, iris[0]],
  ]) {
    pot(x, 1.094, 1.967, 0.135, 0.163, enamel);
    spray(x, 1.242, 1.967, 0.169, 0.205, herbs, 8);
    flower(x, 1.444, 1.968, 0.127, c);
  }
  flush("Seeds • enamel watering can");

  function bench(x, z, w, d, y) {
    for (const s of [-1, 1]) {
      const u = x + s * (w / 2 - 0.154);
      for (const v of [z - d / 2 + 0.159, z + d / 2 - 0.159]) {
        slab(pine, u, y - 0.084, v, 0.138, y - 0.084, 0.138, 0.024);
        slab(honey, u, 0.107, v, 0.146, 0.048, 0.154, 0.021);
      }
      box(jade, u, 0.198, z, 0.076, 0.107, d - 0.27);
    }
    slab(pine, x, y - 0.064, z, w - 0.048, 0.155, d - 0.036);
    slab(enamel, x, y, z, w, 0.102, d);
    box(honey, x, y - 0.095, z + d / 2 - 0.015, w - 0.114, 0.029, 0.022);
    for (let i = 0; i < 4; i++) {
      const u = x + (i - 1.5) * w * 0.245;
      slab(i % 2 ? jade : 0x36816c, u, y + 0.012, z, w * 0.241, 0.03, d - 0.066, 0.021);
    }
  }

  // Miniature fruit trees trained into alternating pads of foliage.
  function berryTree(x, y, z, fruit, s) {
    pot(x, y, z, 0.242, 0.307);
    const base = y + 0.278;
    wire(umber, 0.041, [
      [x, base, z],
      [x - 0.042 * s, base + 0.209, z],
      [x + 0.069 * s, base + 0.367, z],
      [x, base + 0.638, z],
    ]);
    for (let j = 0; j < 3; j++) {
      const dx = [-0.154, 0.159, 0.004][j] * s,
        u = x + dx,
        v = z + 0.049 * cos(2.4 * j),
        h = base + 0.396 + 0.161 * j;
      rod(cedar, 0.026, x, h - 0.17, z, u, h, v);
      for (let i = 0; i < 11; i++) {
        const a = i * 2.4,
          span = between(0.152, 0.268);
        blade(u, h, v, a, span, between(-0.035, 0.182), 0.077, 0.092, pick(herbs));
      }
      for (const sign of [-1, 1]) {
        const X = u + sign * 0.099,
          Y = h + 0.024 * sign,
          Z = v + 0.154;
        oval(fruit, X, Y, Z, 0.082, 0.089, 0.079);
        blade(X, Y + 0.07, Z, 0.2 * sign, 0.094, 0.033, 0.037, 0.027, moss);
        oval(0xffef9f, X + 0.027, Y + 0.053, Z + 0.044, 0.017, 0.015, 0.016);
      }
    }
  }
  function bush(x, y, z, r, palette, foliage = ferns, n = 10) {
    spray(x, y, z, r, r * 0.79, foliage, 22);
    for (let j = 0; j < n; j++) {
      const t = Math.sqrt(j / n),
        a = 2.4 * j;
      const X = x + cos(a) * r * t * 0.82,
        Z = z + sin(a) * r * t * 0.82;
      const Y = y + r * (1.113 - 0.56 * t * t + between(-0.04, 0.129));
      rod(moss, 0.011, x, y, z, X, Y, Z);
      flower(X, Y, Z, r * between(0.301, 0.433), pick(palette), j % 2 ? 6 : 5, 0.28 + t * 0.48, cos(a) * 1.4);
    }
  }
  for (const x of [10.5, 12.5]) {
    bench(x, 1.817, 1.973, 1.314, 0.689);
    for (let i = 0; i < 3; i++) {
      const c = [0xea3644, 0x337bef, 0xffaa1e][(i + (x > 11 ? 2 : 0)) % 3];
      berryTree(x + (i - 1) * 0.632, 0.697, 1.404, c, i === 1 ? -1 : 1);
    }
    for (const s of [-1, 1]) {
      const u = x + 0.477 * s;
      pot(u, 0.699, 2.084, 0.317, 0.348, s < 0 ? enamel : 0xf6c067);
      bush(u, 1.014, 2.084, 0.413, s < 0 ? pearl : rose, s < 0 ? ferns : herbs, 8);
    }
  }
  flush("East benches • berry orchard");

  // Narrow wooden marker with a flower seal and a brushstroke below it.
  function label(x, y, z, c) {
    box(honey, x, y - 0.17, z + 0.042, 0.042, 0.449, 0.037, 0, -0.23);
    box(umber, x, y, z, 0.239, 0.23, 0.039, 0, -0.23);
    box(silk, x, y, z + 0.027, 0.212, 0.203, 0.026, 0, -0.23);
    flower(x, y + 0.031, z + 0.046, 0.062, c, 5, PI / 2);
    box(jade, x, y - 0.057, z + 0.058, 0.125, 0.017, 0.014);
  }
  // Low slatted cedar trays sit on the collision steps. Leaves soften the
  // rims, with only the paper markers standing above the flower heads.
  function crate(x, z, length, y, c) {
    slab(umber, x, y - 0.063, z, 0.832, 0.254, length - 0.085);
    slab(soil, x, y, z, 0.816, 0.118, length - 0.092);
    for (const s of [-1, 1]) {
      const v = z + s * (length / 2 - 0.058);
      for (let j = 0; j < 3; j++) {
        const h = y - 0.281 + j * 0.119;
        box(j % 2 ? c : cypress, x + s * 0.431, h, z, 0.062, 0.11, length - 0.103);
        box(j % 2 ? c : cypress, x, h, v, 0.877, 0.11, 0.071);
      }
      slab(honey, x + s * 0.428, y + 0.036, z, 0.068, 0.067, length - 0.022, 0.018);
      slab(honey, x, y + 0.037, v, 0.786, 0.068, 0.076, 0.018);
      for (const u of [x - 0.331, x + 0.331]) {
        slab(cedar, u, y + 0.043, v, 0.093, 0.384, 0.111, 0.017);
        if (s > 0) for (const h of [y - 0.244, y - 0.034]) oval(gold, u, h, v + 0.059, 0.022, 0.022, 0.016);
      }
    }
  }
  function bed(x, z, palettes, cart = false) {
    const length = palettes.length,
      middle = z + (length - 1) / 2;
    const base = cart ? 0.611 : 0.345;
    crate(x, middle, length, base, cart ? jade : cedar);
    if (!cart)
      for (const s of [-1, 1]) {
        slab(umber, x, 0.042, middle + s * (length / 2 - 0.114), 0.818, 0.05, 0.156, 0.017);
      }
    for (const [i, palette] of palettes.entries()) {
      const v = z + i;
      for (let j = 0; j < 4; j++) {
        const u = x + ((j % 2) - 0.5) * 0.377,
          w = v + (j < 2 ? -0.22 : 0.22);
        spray(u, base - 0.033, w, 0.327, 0.29, j % 2 ? herbs : ferns, 12);
      }
      const offset = random() * tau;
      for (let j = 0; j < 12; j++) {
        const t = Math.sqrt(j / 12),
          a = offset + j * 2.4;
        const u = x + 0.426 * t * cos(a),
          w = v + 0.453 * t * sin(a);
        const h = base + between(0.309, 0.499) - 0.179 * t * t;
        rod(moss, 0.009, u - 0.114 * cos(a), base, w - 0.128 * sin(a), u, h, w);
        const c = j === 9 ? silk : pick(palette);
        flower(
          u,
          h,
          w,
          j === 0 ? 0.184 : between(0.106, 0.164),
          c,
          j % 3 === 1 ? 5 : 7,
          between(0.12, 0.817),
          cos(a) * 1.42,
          palette === apricot ? 0xa34029 : gold,
        );
      }
      if (i === length - 1) label(x + 0.211, base + 0.431, v + 0.389, palette[0]);
    }
  }
  bed(11, 3, [rose]);
  bed(12, 3, [iris]);
  flush("Orchard • cut flowers");

  // Tall plants are set into the middle of each island. The back row is
  // kept particularly low where the player can stand immediately behind.
  function nursery(x, side) {
    bench(x, 6, 0.934, 2.898, 0.366);
    for (let j = 0; j < 3; j++) {
      const z = j + 5,
        r = [0.303, 0.365, 0.34][j];
      const h = [0.303, 0.39, 0.37][j],
        y = 0.376 + h * 0.894;
      pot(x, 0.376, z, r, h, j === 2 ? 0x23948b : clay);
      disk(j === 2 ? gold : 0xffb06d, x, 0.376 + 0.647 * h, z, 0.886 * r, 0.025);
      spray(x, y, z, 0.482, j === 0 ? 0.485 : 0.699, side === 1 ? herbs : ferns, 21);
      if (j === 0) {
        for (let i = 0; i < 3; i++) {
          const a = i * 2.399;
          const u = x + 0.218 * sin(a),
            v = z + 0.218 * cos(a);
          rod(moss, 0.013, x, y, z, u, y + 0.417, v);
          flower(u, y + 0.417, v, 0.152, pick(side > 0 ? rose : pearl), 6, 0.361, a);
        }
      } else if (j === 1) {
        for (let i = 0; i < 3; i++) {
          const u = x + 0.231 * (i - 1),
            v = z + (i === 1 ? -0.188 : 0.14),
            top = y + 1.052 - 0.257 * Math.abs(i - 1) + side * (i - 1) * 0.091;
          rod(moss, 0.018, x, y, z, u, top, v);
          blade(
            x + (u - x) * 0.63,
            y + (top - y) * 0.63,
            z + (v - z) * 0.63,
            0.42 + PI * i,
            0.29,
            0.122,
            0.1,
            0.061,
            0x69a33b,
          );
          const r = i === 1 ? 0.284 : 0.199;
          flower(u, top, v, r, side > 0 ? 0xffb322 : 0xff7249, 11, 0.68, (i - 1) * 0.62, 0x8b3623);
          oval(0x80371f, u, top + 0.032, v + 0.028, r * 0.346, 0.06, r * 0.346, 0, 0.68);
        }
      } else {
        for (let i = 0; i < 8; i++) {
          const a = i * 2.399 + x,
            reach = between(0.18, 0.395);
          blade(
            x,
            y,
            z,
            a,
            reach,
            between(0.53, 0.84),
            0.121,
            0.153,
            pick(ferns),
            side > 0 ? 0xd6e45c : 0x88dc89,
          );
        }
      }
    }
  }
  nursery(6, -1);
  nursery(7, 1);
  bed(5, 6, [iris, rose]);
  bed(8, 6, [pearl, apricot]);
  flush("Island • sunflowers and foliage");

  nursery(14, -1);
  bed(12, 5, [apricot, rose, iris]);
  bed(13, 5, [rose, iris, pearl]);
  flush("Island • cutting garden");

  // A little handcart fits the single column by the entrance. Axles and
  // draw bars stay inside the cutaway and apart from both exit tiles.
  for (const s of [-1, 1]) {
    const x = s * 0.394;
    piece(new T.TorusGeometry(0.253, 0.043, 6, 20), pine, x, 0.285, 7.873, 1, 1, 1, PI / 2);
    for (let j = 0; j < 4; j++) {
      const a = (PI * j) / 4;
      rod(
        honey,
        0.021,
        x,
        0.285 - 0.23 * sin(a),
        7.873 - 0.23 * cos(a),
        x,
        0.285 + 0.23 * sin(a),
        7.873 + 0.23 * cos(a),
      );
    }
    rod(gold, 0.063, x - 0.062, 0.285, 7.873, x + 0.062, 0.285, 7.873);
    rod(umber, 0.044, s * 0.326, 0.304, 7.07, s * 0.326, 0.219, 6.493);
    rod(cedar, 0.054, s * 0.31, 0.274, 6.833, s * 0.31, 0.021, 6.833);
  }
  bed(0, 7, [apricot, rose], true);
  flush("Entrance • flower cart");
}
