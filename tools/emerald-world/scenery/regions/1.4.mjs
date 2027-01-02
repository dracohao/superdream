// Birch's lab. The rival and professor use their town rigs. The three
// overlapping gift events (4–6) are conditional item balls, never people.
export const name = "Littleroot Town Birch’s Lab";
export const indoor = true;
export const actors = { 1: 3, 2: 8, 3: 7 };

export default function lab({ T, root, map, random }) {
  const { PI, sin, cos, exp } = Math;
  const oak = 0xb76939,
    honey = 0xe7a355,
    edge = 0xffce79,
    bark = 0x683844;
  const ink = 0x263449,
    petrol = 0x235464,
    teal = 0x37948c,
    mint = 0x81d9ae;
  const milk = 0xfff1c9,
    porcelain = 0xebede0,
    steel = 0x79919c,
    brass = 0xffb63d;
  const red = 0xd73932,
    cyan = 0x65f9ef;
  const covers = [0x385897, 0xa03847, 0x39867d, 0xea9841, 0x756394, 0x598fbc];
  const pick = (a) => a[Math.floor(random() * a.length)];
  const solid = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 });
  let positions = [],
    normals = [],
    colors = [],
    indices = [];
  const pose = new T.Object3D(),
    matrix = new T.Matrix4(),
    frame = new T.Matrix4();
  const normal = new T.Matrix3(),
    p = new T.Vector3(),
    n = new T.Vector3(),
    tint = new T.Color();
  function flush(name) {
    const g = new T.BufferGeometry();
    for (const [key, a] of Object.entries({ position: positions, normal: normals, color: colors }))
      g.setAttribute(key, new T.Float32BufferAttribute(a, 3));
    g.setIndex(indices);
    const mesh = new T.Mesh(g, solid);
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = true;
    root.add(mesh);
    positions = [];
    normals = [];
    colors = [];
    indices = [];
  }
  function place(g, c, x, y, z, w, h, d, yaw = 0, pitch = 0, roll = 0, paint) {
    pose.position.set(x, y, z);
    pose.rotation.set(pitch, yaw, roll, "YXZ");
    pose.scale.set(w, h, d);
    pose.updateMatrix();
    matrix.multiplyMatrices(frame, pose.matrix);
    normal.getNormalMatrix(matrix);
    const base = positions.length / 3;
    tint.set(c);
    const a = g.attributes;
    for (let i = 0; i < a.position.count; i++) {
      p.fromBufferAttribute(a.position, i).applyMatrix4(matrix);
      n.fromBufferAttribute(a.normal, i).applyNormalMatrix(normal);
      positions.push(p.x, p.y, p.z);
      normals.push(n.x, n.y, n.z);
      const k = paint ? paint(p.x, p.z, i) : 0.89 + 0.11 * n.y + 0.05 * a.position.getY(i);
      colors.push(tint.r * k, tint.g * k, tint.b * (0.18 + 0.82 * k));
    }
    for (const i of g.index.array) indices.push(base + i);
  }
  const cube = new T.BoxGeometry(),
    ball = new T.SphereGeometry(0.5, 8, 5);
  const box = (...args) => place(cube, ...args);
  const oval = (...args) => place(ball, ...args);
  // A small rolled edge on the joinery and molded appliances.
  function soft(c, x, y, z, w, h, d, r = 0.035, yaw = 0, pitch = 0) {
    r = Math.min(r, w * 0.45, h * 0.45, d * 0.45);
    const g = new T.BoxGeometry(1, 1, 1, 3, 3, 3);
    const a = g.attributes;
    for (let i = 0; i < a.position.count; i++) {
      p.fromBufferAttribute(a.position, i);
      n.set(
        Math.abs(p.x) > 0.4 ? Math.sign(p.x) : 0,
        Math.abs(p.y) > 0.4 ? Math.sign(p.y) : 0,
        Math.abs(p.z) > 0.4 ? Math.sign(p.z) : 0,
      ).normalize();
      a.normal.setXYZ(i, n.x, n.y, n.z);
      a.position.setXYZ(
        i,
        Math.sign(p.x) * (w / 2 - r) + n.x * r,
        Math.sign(p.y) * (h / 2 - r) + n.y * r,
        Math.sign(p.z) * (d / 2 - r) + n.z * r,
      );
    }
    place(g, c, x, y, z, 1, 1, 1, yaw, pitch);
  }
  function drum(c, x, y, z, r, h, bottom = r, sides = 16, pitch = 0) {
    place(new T.CylinderGeometry(1, bottom / r, 1, sides), c, x, y, z, r, h, r, 0, pitch);
  }

  // Shade the floor into the furniture footprints. Keep long seams staggered
  // and run the sunlight across them continuously, independent of tile IDs.
  const shadows = [];
  for (let z = 1; z < map.height; z++)
    for (let x = 0; x < map.width; x++) if (map.solid(x, z)) shadows.push([x, z]);
  function light(x, z, i) {
    let dist = Math.min(x + 0.5, 12.5 - x, z - 0.2);
    for (const [u, v] of shadows) {
      const dx = Math.max(0, Math.abs(u - x) - 0.36),
        dz = Math.max(0, Math.abs(v - z) - 0.36);
      dist = Math.min(dist, Math.sqrt(dx * dx + dz * dz));
    }
    const sun = x + 0.48 * z;
    const seam = i < 9 || i >= 36 || i % 9 === 0 || i % 9 === 8;
    return (
      (seam ? 0.74 : 0.92) -
      0.52 * exp(-dist * 3.6) +
      0.27 * exp(-((sun - 10) ** 2) / 3 - (z - 5) ** 2 / 14) +
      0.13 * exp(-((sun - 6) ** 2) / 2 - (z - 6) ** 2 / 18)
    );
  }
  box(bark, 6, -0.26, 6, 13.16, 0.42, 13.16);
  box(0xb59a79, 6, -0.068, 6, 13, 0.08, 13);
  const slab = new T.PlaneGeometry(1, 1, 8, 4);
  // Fade to a thin warm grout line within each slab to avoid subpixel gaps.
  const grid = slab.attributes.position;
  for (let i = 0; i < grid.count; i++) {
    if (i % 9 === 1 || i % 9 === 7) grid.setX(i, Math.sign(grid.getX(i)) * 0.493);
    if ((i < 18 && i >= 9) || (i >= 27 && i < 36)) grid.setY(i, Math.sign(grid.getY(i)) * 0.48);
  }
  for (let j = 0; j < 20; j++) {
    for (let start = -0.5 - (j % 3) * 0.65; start < 12.5; start += 1.95) {
      const a = Math.max(-0.5, start),
        b = Math.min(12.5, start + 1.95);
      if (b - a < 0.02) continue;
      place(
        slab,
        pick([0xead8b3, 0xeedbb7, 0xe9d7b6, 0xe8d4ac]),
        (a + b) / 2,
        -0.006,
        -0.175 + j * 0.65,
        b - a,
        0.65,
        1,
        0,
        -PI / 2,
        0,
        light,
      );
    }
  }
  const exit = (map.warps[0].x + map.warps[1].x) / 2;
  for (const [i, c] of [bark, red, edge, 0xc63937].entries())
    soft(c, exit, 0.001 + i * 0.009, 11.99, 2.14 - i * 0.098, 0.014, 1.01 - i * 0.089);
  for (const x of [exit - 0.5, exit + 0.5])
    for (const s of [-1, 1]) box(milk, x + s * 0.114, 0.04, 12, 0.285, 0.012, 0.07, s * 0.55);
  for (const s of [-1, 1]) {
    const x = 6 + s * 6.55;
    box(petrol, x, 0.15, 6, 0.15, 0.45, 13);
    box(honey, x, 0.39, 6, 0.19, 0.065, 13);
    const a = s < 0 ? -0.5 : exit + 1,
      b = s < 0 ? exit - 1 : 12.5;
    box(oak, (a + b) / 2, 0.05, 12.56, b - a, 0.16, 0.13);
  }
  flush("Sunlit limestone and exit runner");

  function plant(x, y, z, size = 1) {
    drum(0xbc5935, x, y + 0.18 * size, z, 0.285 * size, 0.36 * size, 0.205 * size, 10);
    drum(0xff9955, x, y + 0.35 * size, z, 0.315 * size, 0.1 * size, 0.31 * size, 10);
    drum(bark, x, y + 0.402 * size, z, 0.274 * size, 0.014 * size);
    for (let i = 0; i < 13; i++) {
      const a = i * 2.4,
        t = i / 13,
        reach = (0.28 - 0.21 * t) * size;
      oval(
        pick(t < 0.5 ? [0x237257, 0x32945a, 0x59af48] : [0x79c747, 0xacda46, 0x50a948]),
        x + reach * sin(a),
        y + (0.49 + 0.32 * t) * size,
        z + reach * cos(a),
        0.195 * size,
        (0.52 + 0.2 * random()) * size,
        0.085 * size,
        a,
        1.48 - 1.32 * t,
      );
    }
  }
  // Back wall, framed views into the tree canopy, and specimen notices.
  frame.makeTranslation(0, 0, 0.62);
  box(petrol, 6, 0.55, -0.79, 13, 1.1, 0.62);
  box(0xffdfaa, 6, 1.88, -0.44, 13.2, 3.8, 0.22);
  box(teal, 6, 0.71, -0.28, 13, 1.42, 0.14);
  for (let i = 0; i < 26; i++) box(petrol, -0.25 + i * 0.5, 0.7, -0.204, 0.021, 1.4, 0.022);
  for (const y of [0.13, 1.41, 3.62]) {
    box(oak, 6, y, -0.19, 13.2, 0.15, 0.24);
    box(honey, 6, y + 0.08, -0.16, 13.24, 0.05, 0.29);
  }
  for (const x of [0, 2.42, 5.45, 9.51, 12.1]) {
    box(oak, x, 1.9, -0.21, 0.17, 3.8, 0.23);
    box(honey, x, 1.9, -0.086, 0.11, 3.8, 0.027);
  }
  for (const x of [3.94, 10.8]) {
    soft(oak, x, 2.54, -0.16, 2.31, 1.94, 0.19);
    box(0xb9efee, x, 2.54, -0.05, 2.14, 1.77, 0.04);
    box(0x89be80, x, 2.01, -0.015, 2.1, 0.67, 0.021);
    for (let i = 0; i < 27; i++)
      oval(
        pick([0x83be59, 0xb4d966, 0x5da373, 0xd0e987]),
        x + random() * 1.79 - 0.895,
        2.16 + random() * 0.32,
        0.004 + random() * 0.01,
        0.39,
        0.43,
        0.034,
      );
    for (const dx of [-1.06, 0, 1.06]) box(milk, x + dx, 2.54, 0.037, 0.075, 1.83, 0.12);
    for (const y of [1.66, 2.67, 3.42]) box(milk, x, y, 0.05, 2.2, 0.07, 0.12);
    for (let i = 0; i < 7; i++) {
      const height = 0.19 + 0.055 * cos((i * PI) / 3);
      box(i % 2 ? mint : teal, x + (i - 3) * 0.32, 3.45 - height / 2, 0.112, 0.321, height, 0.09);
      oval(i % 2 ? mint : teal, x + (i - 3) * 0.32, 3.45 - height, 0.112, 0.318, 0.15, 0.09);
    }
    soft(honey, x, 1.59, 0.06, 2.44, 0.12, 0.47);
    plant(x + 0.78, 1.65, 0.14, 0.5);
  }
  soft(bark, 7.48, 2.52, -0.15, 3.25, 1.65, 0.17);
  box(0xb67948, 7.48, 2.52, -0.052, 3.12, 1.51, 0.05);
  for (let i = 0; i < 5; i++) {
    const x = 6.34 + i * 0.56,
      y = 2.44 + random() * 0.35;
    box(i % 2 ? 0xffda85 : milk, x, y, 0.008, 0.49, 0.8, 0.025, 0, 0, random() * 0.16 - 0.08);
    oval(red, x, y + 0.34, 0.032, 0.07, 0.07, 0.06);
    if (i % 2) for (let j = 0; j < 4; j++) box(oak, x, y + 0.13 - j * 0.1, 0.03, 0.31, 0.024, 0.01);
    else
      for (let j = 0; j < 3; j++)
        oval(
          [teal, 0x88bb54, 0x538c52][j],
          x + (j - 1) * 0.08,
          y,
          0.035,
          0.12,
          0.35,
          0.02,
          0,
          0,
          (1 - j) * 0.62,
        );
  }
  frame.identity();
  flush("Canopy windows and field notes");

  function stack(x, y, z, count) {
    for (let i = 0; i < count; i++) {
      const a = (random() - 0.5) * 0.48,
        c = pick(covers);
      box(milk, x, y + 0.066, z, 0.46, 0.096, 0.55, a);
      for (const h of [0.012, 0.12]) box(c, x, y + h, z, 0.49, 0.024, 0.58, a);
      box(c, x - 0.23 * cos(a), y + 0.067, z + 0.23 * sin(a), 0.042, 0.12, 0.58, a);
      y += 0.134;
    }
  }
  function shelf(x, z, h) {
    const step = (h - 0.32) / 2;
    box(bark, x, h / 2, z - 0.29, 1.94, h, 0.26);
    for (const s of [-1, 1]) box(oak, x + s * 0.918, h / 2, z, 0.12, h, 0.84);
    for (let j = 0; j < 3; j++) {
      const y = 0.17 + j * step;
      box(oak, x, y, z, 1.92, 0.12, 0.84);
      box(honey, x, y + 0.026, z + 0.427, 1.93, 0.049, 0.027);
      if (j === 2) break;
      for (let i = 0; i < 11; i++) {
        const u = x + (i - 5) * 0.153,
          tall = (0.64 + 0.29 * random()) * (step - 0.105);
        const v = z + 0.054 + 0.064 * random(),
          c = pick(covers);
        box(c, u, y + 0.06 + tall / 2, v, 0.143, tall, 0.445);
        box(milk, u, y + 0.058 + tall, v, 0.11, 0.01, 0.38);
        box(i % 3 ? edge : milk, u, y + 0.056 + tall * 0.72, v + 0.225, 0.098, 0.041, 0.009);
      }
    }
    soft(honey, x, h - 0.077, z, 1.99, 0.154, 0.95);
    box(edge, x, h - 0.05, z + 0.474, 1.92, 0.019, 0.012);
  }
  shelf(0.5, 1, 2.31);
  soft(oak, 2, 0.359, 1, 0.78, 0.718, 0.81);
  soft(honey, 2, 0.73, 1, 0.845, 0.09, 0.86);
  plant(2, 0.775, 1, 0.78);
  plant(0.19, 2.31, 1, 0.77);
  stack(0.94, 2.31, 1, 3);
  for (const x of [0.5, 2.5]) {
    shelf(x, 7, 1.39);
    shelf(x, 6, 1.39);
  }
  // A field press and loose samples on the low cases.
  for (const x of [0.53, 2.49]) {
    box(bark, x, 1.405, 7, 0.91, 0.028, 0.63);
    box(milk, x, 1.423, 7, 0.84, 0.014, 0.57);
    box(brass, x, 1.44, 6.748, 0.33, 0.035, 0.081);
    for (let i = 0; i < 3; i++) {
      oval(
        [teal, 0x699736, 0x8fc046][i],
        x - 0.13 + 0.098 * i,
        1.454,
        7.02,
        0.14,
        0.025,
        0.341,
        (i - 1) * 0.73,
      );
      box(oak, x + 0.23, 1.437, 6.93 + i * 0.081, 0.144, 0.009, 0.027);
    }
  }
  stack(0.13, 1.39, 6, 2);
  plant(1.52, 1.39, 6, 0.66);
  stack(2.83, 1.39, 6, 3);
  stack(2.24, 1.39, 6, 2);
  for (const [x, z, k] of [
    [11, 2, 4],
    [12, 2, 5],
    [12, 3, 3],
    [0, 10, 4],
    [0, 11, 3],
  ])
    stack(x, 0, z, k);
  flush("Field guide collections");

  function carton(x, z, y = 0) {
    soft(0xc18443, x, y + 0.355, z, 0.86, 0.71, 0.83, 0.045);
    box(0xe5ab5a, x, y + 0.69, z, 0.872, 0.063, 0.844);
    box(0xffda89, x, y + 0.725, z, 0.145, 0.009, 0.84);
    box(0xffda89, x, y + 0.6, z + 0.426, 0.145, 0.23, 0.009);
    box(milk, x - 0.19, y + 0.28, z + 0.417, 0.245, 0.154, 0.01);
    for (let i = 0; i < 3; i++) box(bark, x - 0.26 + i * 0.047, y + 0.28, z + 0.425, 0.023, 0.098, 0.01);
  }
  for (const [x, z] of [
    [0, 2],
    [0, 3],
    [12, 11],
  ])
    carton(x, z);
  carton(12, 11, 0.72);
  for (const [x, z] of [
    [2, 2],
    [12, 9],
    [3, 12],
  ])
    plant(x, 0, z, 0.81);
  function desk(x, z, w) {
    for (const s of [-1, 1]) {
      const u = x + s * (w / 2 - 0.29);
      box(bark, u, 0.41, z, 0.44, 0.82, 0.73);
      for (let i = 0; i < 3; i++) {
        box(oak, u, 0.2 + i * 0.236, z + 0.37, 0.414, 0.221, 0.05);
        box(brass, u, 0.222 + i * 0.236, z + 0.405, 0.17, 0.034, 0.052);
      }
    }
    soft(honey, x, 0.857, z, w, 0.143, 0.95);
    box(edge, x, 0.878, z + 0.477, w - 0.08, 0.037, 0.011);
    box(oak, x, 0.76, z, w - 0.08, 0.078, 0.82);
  }
  desk(7.5, 1, 3.94);
  stack(8.97, 0.93, 1, 4);
  stack(6.04, 0.93, 1, 2);
  soft(0x943333, 7.5, 0.957, 1, 1.397, 0.059, 0.792, 0.02);
  for (const s of [-1, 1]) {
    // Tilt each folio about the binding, including the ink and pressed cutting.
    frame.makeRotationZ(s * 0.069).setPosition(7.5, 1.002, 1);
    box(0xe2b572, s * 0.336, -0.021, 0, 0.65, 0.087, 0.734);
    box(milk, s * 0.33, 0.032, 0, 0.654, 0.023, 0.742);
    box(red, s * 0.283, 0.045, -0.254, 0.392, 0.009, 0.024);
    if (s < 0) {
      for (const [i, width] of [0.46, 0.508, 0.316, 0.48, 0.39].entries())
        box(steel, -0.57 + width / 2, 0.045, -0.146 + i * 0.094, width, 0.009, 0.016);
    } else {
      box(oak, 0.326, 0.047, 0.07, 0.014, 0.01, 0.468, -0.39);
      for (const [u, v, a, c] of [
        [0.42, -0.09, -0.45, teal],
        [0.283, -0.04, 0.68, 0x699736],
        [0.446, 0.043, -1.05, 0x8ab348],
        [0.234, 0.085, 0.85, 0x46865b],
        [0.367, 0.169, -1.31, 0x699736],
      ])
        oval(c, u, 0.051, v, 0.097, 0.021, 0.212, a);
      box(0xeab568, 0.255, 0.056, 0.246, 0.155, 0.012, 0.044, -0.39);
    }
  }
  frame.identity();
  box(red, 7.5, 1.046, 1.34, 0.044, 0.017, 0.32);
  // A turned brass loupe rests between the page and the stack of guides.
  const lens = new T.TorusGeometry(0.153, 0.022, 8, 20);
  place(lens, brass, 8.438, 0.951, 0.874, 1, 1, 1, 0, PI / 2);
  drum(0x92c6bf, 8.438, 0.949, 0.874, 0.146, 0.022, 0.146, 20);
  oval(milk, 8.389, 0.96, 0.823, 0.109, 0.011, 0.031, 0.55);
  box(bark, 8.376, 0.959, 1.181, 0.073, 0.062, 0.317, -0.2);
  box(brass, 8.402, 0.959, 1.052, 0.084, 0.065, 0.077, -0.2);
  flush("Specimens and open research journal");

  // Local +Z is the seated side. The two terminals near the entrance
  // face inward, keeping the aisle and the aide's wandering range open.
  function terminal(x, z, a) {
    frame.makeRotationY(a).setPosition(x, 0, z);
    desk(0, 0, 1.94);
    drum(ink, 0, 0.055, 0.22, 0.241, 0.098);
    drum(steel, 0, 0.261, 0.22, 0.058, 0.369);
    drum(petrol, 0, 0.48, 0.22, 0.274, 0.084);
    drum(0x68b765, 0, 0.54, 0.22, 0.263, 0.066, 0.28);
    soft(porcelain, -0.51, 1.29, -0.086, 0.39, 0.72, 0.65);
    for (let j = 0; j < 3; j++) box(ink, -0.51, 1.54 - j * 0.084, 0.246, 0.29, 0.039, 0.018);
    oval(teal, -0.51, 1.09, 0.247, 0.075, 0.075, 0.025);
    drum(steel, 0.218, 1, -0.115, 0.232, 0.145);
    soft(porcelain, 0.21, 1.444, -0.104, 0.915, 0.77, 0.61, 0.087);
    soft(steel, 0.21, 1.46, 0.192, 0.797, 0.61, 0.071);
    soft(ink, 0.21, 1.46, 0.233, 0.719, 0.526, 0.048);
    box(petrol, 0.21, 1.46, 0.261, 0.657, 0.455, 0.015);
    for (let i = 0; i < 11; i++) {
      const h = 0.065 + 0.18 * (0.5 + 0.5 * sin(0.87 * i));
      box(i === 6 ? brass : cyan, i * 0.05 - 0.04, 1.308 + h / 2, 0.273, 0.031, h, 0.009);
    }
    box(mint, 0.14, 1.617, 0.274, 0.41, 0.02, 0.009);
    box(0x4fce74, 0.533, 1.117, 0.208, 0.07, 0.024, 0.014);
    box(steel, 0.18, 0.969, 0.337, 0.824, 0.076, 0.25);
    for (let i = 0; i < 3; i++) box(milk, 0.18, 1.014, 0.26 + 0.075 * i, 0.74, 0.027, 0.057);
    oval(porcelain, 0.735, 0.995, 0.315, 0.149, 0.141, 0.209);
    frame.identity();
  }
  for (const x of [1, 11]) {
    soft(petrol, x, 0.384, 11, 0.86, 0.768, 0.91);
    for (const y of [0.249, 0.574]) {
      soft(teal, x, y, 11.438, 0.76, 0.304, 0.076);
      box(brass, x, y, 11.492, 0.236, 0.066, 0.041);
    }
    soft(honey, x, 0.803, 11, 0.941, 0.096, 0.94);
    // Ceramic specimen vessels with cork stoppers.
    for (const s of [-1, 1]) {
      const u = x + s * 0.186,
        v = 11 + s * 0.091,
        h = s === 1 ? 0.4 : 0.305;
      drum(s === 1 ? mint : 0x63b7c9, u, 0.85 + h / 2, v, 0.148, h, 0.153, 10);
      drum(porcelain, u, 0.85 + h, v, 0.092, 0.089, 0.153, 10);
      drum(oak, u, 0.924 + h, v, 0.078, 0.086, 0.07, 10);
      box(milk, u, 0.85 + h / 2, v + 0.146, 0.133, 0.118, 0.022);
      box(red, u, 0.85 + h / 2, v + 0.16, 0.077, 0.031, 0.01);
    }
  }
  terminal(3.5, 1, 0);
  terminal(1, 9.5, PI / 2);
  terminal(11, 9.5, -PI / 2);
  flush("Survey terminals");

  // Octagonal scanner, enamel pressure dome and the two service towers.
  const x = 10.5,
    z = 6.52;
  for (const [c, y, r, b, h] of [
    [ink, 0.105, 0.93, 0.86, 0.21],
    [steel, 0.29, 0.93, 0.93, 0.19],
    [porcelain, 0.5, 0.87, 0.93, 0.23],
    [petrol, 0.69, 0.88, 0.88, 0.15],
  ])
    drum(c, x, y, z, r, h, b, 8);

  // Recess the forward facet behind the keypad. Seat the round enamel
  // dome in a continuous collar so it cannot break through the octagon.
  for (const [color, y, top, base, height, front] of [
    [milk, 0.82, 0.97, 0.96, 0.12, 0.88],
    [steel, 0.956, 0.79, 0.94, 0.16, 0.61],
  ]) {
    const shoulder = new T.CylinderGeometry(top, base, height, 8);
    const rim = shoulder.attributes.position;
    for (let i = 0; i < rim.count; i++) rim.setZ(i, Math.min(front, rim.getZ(i)));
    shoulder.computeVertexNormals();
    place(shoulder, color, x, y, z, 1, 1, 1);
  }
  drum(ink, x, 1.08, z, 0.759, 0.103, 0.79, 24);
  drum(cyan, x, 1.155, z, 0.753, 0.053, 0.756, 24);
  drum(petrol, x, 1.221, z, 0.721, 0.088, 0.733, 24);
  drum(brass, x, 1.269, z, 0.704, 0.039, 0.718, 24);
  // Paint the warm crown and cool lower edge into the enamel itself.
  const dome = new T.SphereGeometry(0.5, 32, 10, 0, 2 * PI, 0, PI / 2);
  const ruby = new T.Color(0x8c2033),
    vermilion = new T.Color(0xff5837);
  place(dome, red, x, 1.23, z, 1.365, 1.144, 1.365, 0, 0, 0, () => {
    const shine = exp(-23 * ((n.x + 0.39) ** 2 + (n.z - 0.19) ** 2));
    tint.lerpColors(ruby, vermilion, n.y * (0.79 - 0.21 * n.x));
    tint.r += 0.42 * shine;
    tint.g += 0.25 * shine;
    tint.b += 0.1 * shine;
    return 1;
  });
  oval(0xffdfa5, x - 0.26, 1.749, z + 0.13, 0.222, 0.047, 0.106, 0.38, 0.14, 0.34);
  for (let j = 0; j < 8; j++) {
    const a = ((j + 0.5) * PI) / 4;
    for (let k = -1; k <= 1; k++)
      box(
        ink,
        x + 0.867 * sin(a) + k * 0.135 * cos(a),
        0.44,
        z + 0.867 * cos(a) - k * 0.135 * sin(a),
        0.07,
        0.21,
        0.034,
        a,
      );
  }
  soft(petrol, x, 0.668, 7.294, 1.21, 0.439, 0.37, 0.056);
  box(ink, x, 0.895, 7.316, 1.086, 0.044, 0.275);
  for (const side of [-1, 1]) {
    drum(brass, x + side * 0.507, 0.918, 7.32, 0.025, 0.018, 0.025, 8);
    box(steel, x + side * 0.489, 0.672, 7.476, 0.054, 0.302, 0.041);
  }
  for (let i = 0; i < 7; i++)
    box([cyan, mint, cyan, cyan, brass, brass, red][i], x - 0.42 + i * 0.14, 0.93, 7.32, 0.106, 0.044, 0.14);
  box(steel, x, 0.639, 7.481, 0.733, 0.114, 0.019);
  box(ink, x, 0.645, 7.493, 0.591, 0.056, 0.009);
  for (const u of [11.78, 12.2]) {
    soft(steel, u, 0.51, 7, 0.397, 1.02, 0.824);
    soft(porcelain, u, 1.035, 7, 0.398, 0.131, 0.841);
    for (let j = 0; j < 5; j++) box(ink, u, 0.92 - 0.074 * j, 7.418, 0.281, 0.04, 0.023);
    oval(cyan, u, 0.24, 7.413, 0.091, 0.092, 0.03);
  }
  flush("Birch laboratory scanner");
}
