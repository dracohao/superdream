// Petalburg Gym • nine cutaway halls, north to south.
export const name = "Petalburg City Gym";
export const indoor = true;
export const actors = { 1: 8, 2: 4, 3: 2, 4: 8, 5: 7, 6: 2, 7: 4, 8: 8, 9: 2, 10: 3, 11: 2 };

const halls = [
  "balance",
  "strength",
  "strike",
  "confusion",
  "defense",
  "recovery",
  "speed",
  "accuracy",
  "gym",
];
const dye = {
  balance: 0xb43934,
  strength: 0xc25829,
  strike: 0x87385a,
  confusion: 0x695192,
  defense: 0x316a96,
  recovery: 0x398957,
  speed: 0x16867f,
  accuracy: 0xaf4341,
  gym: 0x25696b,
};
// The warp pairs in PetalburgCity_Gym/map.json. Match the destination pennant.
const routes = {
  14: "balance",
  27: "balance",
  40: "strength",
  53: ["strength", "strike"],
  66: "strike",
  79: ["confusion", "defense"],
  92: ["defense", "recovery"],
  105: ["speed", "accuracy"],
};

export default function petalburg({ T, root, map, random }) {
  const { PI, sin, cos } = Math;
  const ink = 0x392536,
    cedar = 0x83412c,
    edge = 0xc77639,
    gold = 0xffbd49,
    silk = 0xffedaf;
  const cube = new T.BoxGeometry(),
    globe = new T.SphereGeometry(1, 10, 7);
  const disc = new T.CylinderGeometry(1, 1, 1, 20);
  const bud = new T.SphereGeometry(1, 6, 4);
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 });
  const p = new T.Vector3(),
    n = new T.Vector3(),
    normal = new T.Matrix3();
  const matrix = new T.Matrix4(),
    rotation = new T.Quaternion(),
    scale = new T.Vector3();
  let pos = [],
    normals = [],
    colors = [],
    indices = [],
    origin;

  // Bake each hall separately for culling. Tint recessed wood and the edges
  // of the playing surface, leaving a warm pool of light across the centre.
  function put(g, c, x, y, z, w, h, d, rz = 0, rx = 0, ry = 0) {
    const base = pos.length / 3,
      col = new T.Color(c),
      tint = g.attributes.color && col.clone();
    rotation.setFromEuler(new T.Euler(rx, ry, rz, "ZXY"));
    matrix.compose(p.set(x, y, z), rotation, scale.set(w, h, d));
    normal.getNormalMatrix(matrix);
    const a = g.attributes;
    for (let i = 0; i < a.position.count; i++) {
      p.fromBufferAttribute(a.position, i).applyMatrix4(matrix);
      n.fromBufferAttribute(a.normal, i).applyNormalMatrix(normal);
      pos.push(p.x, p.y, p.z + origin);
      normals.push(n.x, n.y, n.z);
      const light = 0.8 + 0.18 * n.y + 0.08 * n.z;
      const fill =
        p.y < 0.06
          ? Math.min(
              1,
              0.47 +
                0.34 * Math.max(0, Math.min(p.z - 1.5, 4.5 - Math.abs(p.x - 4))) +
                0.16 * sin(p.x * 0.86 + p.z * 0.7),
            )
          : 0.73 + 0.27 * Math.min(1, Math.max(0, p.y));
      if (a.color) col.fromBufferAttribute(a.color, i).multiply(tint);
      colors.push(col.r * light * fill, col.g * light * fill, col.b * (0.15 + 0.85 * light * fill));
    }
    for (const i of g.index.array) indices.push(base + i);
  }
  const bar = (...a) => put(cube, ...a);
  const oval = (...a) => put(a[4] < 0.14 ? bud : globe, ...a);
  const coin = (x, y, z, r, c) => put(disc, c, x, y, z, r, 0.035, r, 0, PI / 2);
  const ring = (x, y, z, r, c) => put(disc, c, x, y, z, r, 0.006, r);
  function stroke(c, x, y, z, u, v, width) {
    bar(c, x + u / 2, y + v / 2, z, Math.hypot(u, v) + 0.012, width, 0.026, Math.atan2(v, u));
  }

  // Chamfered plinths, thresholds and the clipped corners of the woven mats.
  function slab(c, x, y, z, w, h, d, b = 0.07) {
    const a = w / 2,
      l = d / 2;
    const corners = [
      [-a + b, -l],
      [-a, -l + b],
      [-a, l - b],
      [-a + b, l],
      [a - b, l],
      [a, l - b],
      [a, -l + b],
      [a - b, -l],
    ];
    const verts = [],
      ix = [];
    for (const [u, v] of corners) verts.push(u, 0, v);
    for (let i = 1; i < 7; i++) ix.push(0, i, i + 1);
    for (let i = 0; i < 8; i++) {
      const [u, v] = corners[i],
        [s, t] = corners[(i + 1) % 8],
        j = verts.length / 3;
      verts.push(u, 0, v, u, -h, v, s, -h, t, s, 0, t);
      ix.push(j, j + 1, j + 2, j, j + 2, j + 3);
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
    g.setIndex(ix);
    g.computeVertexNormals();
    put(g, c, x, y, z, 1, 1, 1);
  }

  function crest(name, x, y, z, r) {
    coin(x, y, z, r, ink);
    coin(x, y, z + 0.023, r * 0.91, gold);
    coin(x, y, z + 0.045, r * 0.81, dye[name]);
    let layer = 0;
    const line = (a, b, u, v) =>
      stroke(silk, x + a * r, y + b * r, z + 0.08 + 0.001 * layer++, u * r, v * r, 0.126 * r);
    const dot = (s, c) => coin(x, y, z + 0.08 + 0.04 * (1 - s), s * r, c);
    switch (name) {
      case "strength":
        for (const b of [-0.32, 0.08]) {
          line(-0.45, b, 0.45, 0.35);
          line(0, b + 0.35, 0.45, -0.35);
        }
        break;
      case "strike":
        line(0.23, 0.53, -0.49, -0.59);
        line(-0.26, -0.06, 0.52, 0.12);
        line(0.26, 0.06, -0.49, -0.59);
        break;
      case "confusion":
        for (let i = 0; i < 20; i++) {
          const t = i * 0.5,
            s = 0.55 - i * 0.024;
          line(
            s * cos(t),
            s * sin(t),
            (s - 0.024) * cos(t + 0.5) - s * cos(t),
            (s - 0.024) * sin(t + 0.5) - s * sin(t),
          );
        }
        break;
      case "defense":
        line(-0.4, 0.38, 0.8, 0);
        for (const k of [-1, 1]) {
          line(k * 0.4, 0.42, -k * 0.06, -0.56);
          line(k * 0.34, -0.14, -k * 0.34, -0.34);
        }
        break;
      case "recovery":
        for (const k of [-0.07, 0.04]) {
          line(k, -0.48, 0, 0.96);
          line(-0.48, k, 0.96, 0);
        }
        break;
      case "speed":
        for (const b of [-0.28, 0, 0.28]) line(-0.44 + b * 0.42, b, 0.65, 0);
        line(0.22, -0.35, 0.27, 0.35);
        line(0.49, 0, -0.27, 0.35);
        break;
      case "accuracy":
        dot(0.55, silk);
        dot(0.4, dye[name]);
        dot(0.2, silk);
        break;
      default:
        dot(0.59, silk);
        stroke(ink, x - 0.61 * r, y, z + 0.125, 1.22 * r, 0, r * 0.12);
        coin(x, y, z + 0.15, r * 0.27, ink);
        coin(x, y, z + 0.175, r * 0.15, gold);
    }
  }

  // Paint the paper and timber in local coordinates so the wash follows
  // the folds and bevels without extra translucent surfaces.
  function wash(g, paint) {
    const a = g.attributes.position,
      rgb = [];
    for (let i = 0; i < a.count; i++) rgb.push(...paint(a.getX(i), a.getY(i), a.getZ(i)).toArray());
    g.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
    return g;
  }
  const collar = new T.CylinderGeometry(1, 1, 1, 10);
  const shade = wash(
    new T.LatheGeometry(
      [
        [0.112, -0.294],
        [0.181, -0.19],
        [0.219, -0.09],
        [0.225, 0],
        [0.219, 0.09],
        [0.181, 0.19],
        [0.112, 0.294],
      ].map(([r, y]) => new T.Vector2(r, y)),
      12,
    ),
    (_, y) => new T.Color(0xfff4ac).lerp(new T.Color(0xee5421), Math.abs(y) / 0.294),
  );
  const screen = wash(new T.PlaneGeometry(2.67, 1.84, 4, 3), (x, y) =>
    new T.Color(0xd58c50).lerp(new T.Color(0xffedab), Math.exp(-0.17 * x * x - 1.18 * (y - 0.34) ** 2)),
  );
  function lantern(x, y, z) {
    bar(ink, x, y + 0.48, z, 0.035, 0.58, 0.035);
    put(shade, 0xffffff, x, y, z, 1, 1, 1);
    for (const k of [-1, 1]) {
      put(collar, ink, x, y + k * 0.294, z, 0.139, 0.063, 0.139);
      put(collar, cedar, x, y + k * 0.186, z, 0.189, 0.019, 0.189);
      put(collar, gold, x, y + k * 0.264, z, 0.148, 0.018, 0.148);
    }
    oval(gold, x, y - 0.37, z, 0.05, 0.066, 0.05);
    put(collar, 0xce4430, x, y - 0.47, z, 0.043, 0.15, 0.043);
  }

  function garden(x, z, size) {
    const pot = (y, r, h, c) => put(disc, c, x, y * size, z, r * size, h * size, r * size);
    pot(0.09, 0.32, 0.18, ink);
    oval(0x246467, x, 0.36 * size, z, 0.4 * size, 0.37 * size, 0.4 * size);
    pot(0.55, 0.38, 0.09, gold);
    pot(0.64, 0.42, 0.11, 0x17414b);
    pot(0.7, 0.34, 0.025, ink);
    for (let i = 0; i < 17; i++) {
      const a = i * 2.4,
        spread = (0.14 + (0.26 * (i % 5)) / 4) * size;
      const height = (0.97 + random() * 0.48 - 0.49 * spread) * size;
      const u = x + cos(a) * spread,
        v = z + sin(a) * spread;
      oval(
        [0x227253, 0x54a644, 0x95bc39, 0x367f39][i % 4],
        u,
        height,
        v,
        0.105 * size,
        0.42 * size,
        0.069 * size,
        -cos(a) * spread * 2,
        sin(a) * spread * 2,
      );
      if (i % 5 === 2) oval(0xff7542, u, height + 0.28 * size, v + 0.05, 0.081, 0.115, 0.078);
    }
  }

  // Narrow planed arrises catch the light down each recessed door leaf.
  const plank = new T.PlaneGeometry(0.17, 1.85, 3, 3);
  const face = plank.attributes.position;
  for (let i = 0; i < face.count; i++) {
    const x = face.getX(i);
    if (Math.abs(x) < 0.08) face.setXYZ(i, Math.sign(x) * 0.068, face.getY(i), 0.019);
  }
  plank.computeVertexNormals();
  wash(plank, (x, y) =>
    new T.Color(0x70332a).lerp(new T.Color(0xd57b39), Math.exp(-3 * (y - 0.12) ** 2) * (x < 0 ? 0.84 : 0.58)),
  );
  const rivet = new T.ConeGeometry(0.027, 0.012, 6, 1, true);
  const plate = new T.CylinderGeometry(1, 1, 1, 8);
  const pull = new T.TorusGeometry(0.067, 0.015, 4, 10);
  function doorway(x, name) {
    bar(ink, x, 1.19, 1.16, 1.57, 2.4, 0.36);
    for (const k of [-1, 1]) {
      bar(0x552b2a, x + k * 0.3, 1.04, 1.367, 0.58, 2.08, 0.096);
      for (let i = -1; i <= 1; i++)
        put(plank, [0xfff4da, 0xeed3c2, 0xe2bcab][i + 1], x + k * (0.3 + 0.18 * i), 0.98, 1.414, 1, 1, 1);
      for (const y of [0.21, 1.63]) {
        bar(ink, x + k * 0.3, y, 1.461, 0.58, 0.086, 0.072);
        bar(0x30404a, x + k * 0.48, y, 1.5, 0.284, 0.135, 0.038);
        for (const u of [0.39, 0.55]) put(rivet, gold, x + k * u, y, 1.522, 1, 1, 1, 0, PI / 2);
      }
      const u = x + k * 0.139;
      put(plate, ink, u, 0.89, 1.45, 0.124, 0.038, 0.147, 0, PI / 2);
      put(plate, 0xc37934, u, 0.89, 1.47, 0.099, 0.021, 0.122, 0, PI / 2);
      oval(silk, u, 0.926, 1.51, 0.04, 0.04, 0.047);
      put(pull, gold, u, 0.86, 1.537, 1, 1, 1);
      bar(cedar, x + k * 0.705, 1.19, 1.4, 0.18, 2.38, 0.27);
      bar(edge, x + k * 0.665, 1.2, 1.54, 0.042, 2.28, 0.032);
      for (const y of [0.16, 2.04]) bar(gold, x + k * 0.705, y, 1.4, 0.21, 0.07, 0.31);
      slab(ink, x + k * 0.705, 0.152, 1.4, 0.237, 0.16, 0.346, 0.04);
      slab(0xad552c, x + k * 0.705, 2.12, 1.4, 0.324, 0.074, 0.356, 0.045);
    }
    bar(ink, x, 2.23, 1.32, 1.87, 0.24, 0.45);
    slab(edge, x, 2.377, 1.33, 1.97, 0.095, 0.51, 0.085);
    slab(0x64312a, x, 2.411, 1.33, 1.84, 0.041, 0.396, 0.062);
    for (const k of [-1, 1]) {
      slab(0xd18844, x + k * 0.705, 2.452, 1.33, 0.19, 0.05, 0.254, 0.035);
      slab(0x924225, x + k * 0.705, 2.458, 1.33, 0.125, 0.014, 0.182, 0.024);
    }
    crest(name, x, 2.27, 1.59, 0.38);
    slab(dye[name], x, 0.012, 1.84, 1.32, 0.03, 0.72);
    slab(gold, x, 0.017, 2.1, 1.18, 0.008, 0.045, 0.02);
  }

  // Barrel tiles follow the shallow pitch. Vines curl over the end caps,
  // outside the door frames so the two destination seals stay visible.
  function eaves() {
    const tile = new T.CylinderGeometry(1, 1, 1, 6);
    bar(0x203848, 4, 3.34, 0.74, 9.73, 0.14, 1.73, 0, 0.17);
    for (let i = 0; i < 32; i++) {
      const x = 4 + (i - 15.5) * 0.302;
      put(
        tile,
        new T.Color(0x376269).multiplyScalar(0.82 + 0.32 * random()),
        x,
        3.43,
        0.76,
        0.164,
        1.81,
        0.164,
        0,
        PI / 2 + 0.17,
      );
      put(tile, 0x183446, x, 3.28, 1.64, 0.169, 0.095, 0.169, 0, PI / 2);
      put(tile, 0x52847c, x, 3.28, 1.695, 0.12, 0.03, 0.12, 0, PI / 2);
      if (i % 3 === 2) coin(x, 3.28, 1.73, 0.044, gold);
    }
    bar(0x24434d, 4, 3.69, -0.08, 9.84, 0.16, 0.22);
    for (const k of [-1, 1]) {
      const x = 4 + k * 4.54;
      for (let i = 0; i < 22; i++) {
        const t = i / 21,
          a = i * 2.4;
        const u = x - k * (1.35 * t + 0.13 * sin(a)),
          y = 3.41 + 0.13 * cos(a) - 0.78 * Math.pow(1 - t, 5);
        oval(
          [0x236450, 0x528d37, 0x91b536, 0x33783d][i % 4],
          u,
          y,
          1.83 + 0.1 * sin(a),
          0.102,
          0.235,
          0.074,
          k * (0.28 + 1.65 * t),
          0.51 * cos(a),
        );
        if (i % 7 === 3)
          for (let j = 0; j < 4; j++)
            oval(
              j < 2 ? 0xff743c : 0xffba48,
              u + 0.04 * sin(j * 4),
              y - 0.12 * j,
              1.97,
              0.078 - j * 0.01,
              0.095,
              0.068,
            );
      }
    }
  }

  function backdrop(name) {
    eaves();
    bar(ink, 4, 1.57, 0.55, 9.4, 3.24, 0.92);
    for (const x of [1, 4, 7]) {
      bar(0xe5a358, x, 1.62, 1.01, 2.91, 2.73, 0.08);
      put(screen, 0xffffff, x, 1.76, 1.08, 1, 1, 1);
      for (let i = -3; i <= 3; i++) bar(cedar, x + i * 0.37, 1.74, 1.1, 0.039, 1.95, 0.05);
      for (const y of [0.77, 1.22, 2.22, 2.73]) bar(cedar, x, y, 1.11, 2.9, 0.068, 0.06);
      bar(cedar, x, 0.41, 1.09, 2.95, 0.75, 0.13);
      const warp = map.warps.find((w) => w.z === origin + 1 && w.x === x);
      if (warp) {
        const dest = routes[warp.z];
        doorway(x, Array.isArray(dest) ? dest[x === 1 ? 0 : 1] : dest);
      } else if (x !== 4) {
        garden(x, 1.04, 0.94);
        lantern(x, 2.28, 1.42);
      }
    }
    for (const x of [-0.45, 2.5, 5.5, 8.45]) {
      bar(cedar, x, 1.54, 1.15, 0.26, 3.17, 0.38);
      bar(edge, x - 0.056, 1.56, 1.35, 0.061, 2.84, 0.032);
      for (const y of [0.19, 2.82]) {
        slab(ink, x, y + 0.13, 1.17, 0.42, 0.26, 0.51);
        slab(gold, x, y + 0.045, 1.17, 0.44, 0.045, 0.53);
      }
      if (x > 0 && x < 8) {
        // Stepped corbel and projecting tenon carry the lantern off the post.
        slab(cedar, x, 2.936, 1.28, 0.64, 0.14, 0.43, 0.065);
        slab(edge, x, 3.033, 1.32, 0.83, 0.105, 0.51, 0.075);
        bar(ink, x, 2.96, 1.563, 0.152, 0.146, 0.37);
        bar(gold, x, 2.96, 1.723, 0.163, 0.158, 0.034);
        lantern(x, 2.23, 1.64);
      }
    }
    for (const [y, d, c] of [
      [2.94, 0.63, cedar],
      [3.07, 0.72, edge],
      [3.2, 0.91, ink],
    ])
      bar(c, 4, y, 1, 9.61, 0.14, d);
    const boss = name === "balance";
    for (let i = -2; i <= 2; i++) {
      const h = (boss ? 2.22 : 1.68) - 0.122 * Math.abs(i);
      bar(
        i % 2 ? dye[name] : new T.Color(dye[name]).multiplyScalar(0.85),
        4 + i * 0.33,
        2.9 - h / 2,
        1.22,
        0.336,
        h,
        0.085 + 0.013 * Math.abs(i),
      );
      bar(gold, 4 + i * 0.33, 3 - h, 1.29, 0.33, 0.05, 0.04);
    }
    bar(gold, 4, 2.83, 1.32, 1.93, 0.071, 0.08);
    crest(name, 4, 2.16, 1.36, boss ? 0.65 : 0.545);
    if (boss)
      for (const x of [2, 6]) {
        slab(cedar, x, 0.23, 2.5, 0.91, 0.23, 1.86);
        slab(gold, x, 0.27, 2.5, 0.84, 0.045, 1.79);
        for (const z of [2.07, 2.91]) garden(x, z, 0.88);
      }
  }

  function statue(x) {
    for (const [y, w, h, c] of [
      [0.14, 0.86, 0.14, ink],
      [0.21, 0.78, 0.07, gold],
      [0.65, 0.65, 0.44, 0x527f81],
      [0.74, 0.8, 0.09, ink],
      [0.81, 0.74, 0.07, gold],
    ])
      slab(c, x, y, 6, w, h, w);
    bar(ink, x, 0.44, 6.34, 0.5, 0.31, 0.04);
    for (const y of [0.39, 0.48]) bar(gold, x, y, 6.37, 0.32, 0.025, 0.023);
    oval(0xe19631, x, 1.12, 6, 0.36, 0.36, 0.36);
    put(disc, ink, x, 1.12, 6, 0.37, 0.069, 0.37);
    coin(x, 1.12, 6.37, 0.14, ink);
    coin(x, 1.12, 6.4, 0.089, silk);
    for (const k of [-1, 1])
      for (let i = 0; i < 3; i++)
        oval(
          i === 1 ? 0xe69228 : gold,
          x + k * (0.28 + i * 0.046),
          0.93 + i * 0.119,
          6,
          0.082,
          0.19,
          0.113,
          -k * 0.63,
        );
  }

  // A continuous pool beneath the cutaways. Keep the broad surface separate
  // from the halls so each room still has a small culling radius.
  const water = -0.96,
    footings = [];
  function surface(c, x, y, z, ambient = false) {
    const i = pos.length / 3;
    pos.push(x, y, z + origin);
    // Keep the deep water in the cool fill, with direct light on the ripples.
    if (ambient) normals.push(-0.54, 0.842, 0);
    else normals.push(0, 1, 0);
    colors.push(c.r, c.g, c.b);
    return i;
  }
  function pond() {
    const xs = [-34, -16, -8, -4, ...Array.from({ length: 25 }, (_, i) => i * 0.5 - 2), 12, 16, 24, 46];
    const deep = new T.Color(0x071023),
      jade = new T.Color(0x0d9282);
    // Three halls per strip keeps the vertices in the pack's 16-bit range.
    for (let first = 0; first < halls.length; first += 3) {
      origin = first * 13;
      const rows = first === 0 ? [-32, -8, -4, -2, -1.2, -0.8] : [];
      for (let i = 0; i < 3; i++)
        for (const z of [0, 1, 3, 5, 7, 7.6, 8, 8.4, 8.8, 9.3, 9.5, 9.8, 10.3, 11, 11.8, 12.2])
          rows.push(i * 13 + z);
      rows.push(39);
      if (first + 3 === halls.length) rows.push(43, 50, 71);
      for (const [j, z] of rows.entries()) {
        const world = z + origin;
        const nearby = footings.filter(([, v, , d]) => Math.abs(v - world) < d + 4);
        for (const [i, x] of xs.entries()) {
          let gap = 4;
          for (const [u, v, w, d] of nearby)
            gap = Math.min(
              gap,
              Math.hypot(Math.max(0, Math.abs(x - u) - w), Math.max(0, Math.abs(world - v) - d)),
            );
          const light = (1 - Math.exp(-gap * 3)) * Math.max(0, 1 - gap * 0.25);
          const c = deep
            .clone()
            .lerp(jade, light * (0.79 + 0.16 * sin(7 * world + 2 * x) + 0.087 * cos(17 * world - x)));
          const a = surface(c, x, water, z, true),
            b = a - xs.length;
          if (i && j) indices.push(b - 1, a - 1, a, b - 1, a, b);
        }
      }
      finish("Pond " + first);
    }
  }

  // Folded reed blades and cupped petals share a crease down the middle.
  function blade(tip) {
    const g = new T.BufferGeometry();
    g.setAttribute(
      "position",
      new T.Float32BufferAttribute(
        [
          0,
          0,
          0,
          0.34,
          0.67,
          -0.74,
          0.34,
          0.77,
          0,
          0.34,
          0.67,
          0.74,
          0.72,
          0.89,
          -1,
          0.72,
          1,
          0,
          0.72,
          0.89,
          1,
          1,
          tip,
          0,
        ],
        3,
      ),
    );
    g.setIndex([0, 2, 1, 0, 3, 2, 1, 2, 5, 1, 5, 4, 2, 3, 6, 2, 6, 5, 4, 5, 7, 5, 6, 7]);
    g.computeVertexNormals();
    return g;
  }
  const reed = blade(0.61),
    petal = blade(1.41);
  function bank(x, z, size) {
    const y = water + 0.08;
    footings.push([x, z + origin, 0.71 * size, 0.45 * size]);
    for (let i = 0; i < 7; i++) {
      const a = i * 2.42 + x + origin,
        r = (0.41 - i * 0.047) * size;
      put(
        bud,
        [0x445465, 0x527075, 0x64904f, 0x253c50, 0x84ab51, 0x576675, 0x98a36e][i],
        x + cos(a) * 0.52 * size,
        y,
        z + (0.09 + 0.37 * sin(a)) * size,
        r,
        r * 0.79,
        r * 0.94,
        0.25 * sin(a),
        0.2,
        a,
      );
    }
    for (let i = 0; i < 14; i++) {
      const a = i * 2.4 + x + origin;
      // Fan out over the stones without growing through the timber sill.
      const reach = (0.37 + (0.43 * (i % 5)) / 4) * size * (1 + 0.68 * Math.min(0, sin(a)));
      const h = (0.71 + 0.38 * sin(5 * a)) * size;
      put(
        reed,
        [0x45944e, 0x85b945, 0x217467, 0xbace48, 0x34893f][i % 5],
        x,
        y,
        z,
        reach,
        h,
        0.105 * size,
        0,
        0,
        -a,
      );
    }
    // A smaller spray on the water side hides the roots between the stones.
    for (let i = 0; i < 7; i++) {
      const a = i * 0.61 - 0.36;
      put(
        reed,
        i % 2 ? 0x589e45 : 0x99b94b,
        x + 0.22 * cos(x),
        y,
        z + 0.21,
        0.31 * size,
        (0.4 + 0.093 * sin(7 * i)) * size,
        0.069 * size,
        0,
        0,
        -a,
      );
    }
  }

  function fleck(x, z, r, c) {
    const tint = new T.Color(c),
      y = water + 0.013,
      h = Math.min(0.027, r * 0.133);
    const a = surface(tint, x - r, y, z);
    surface(tint, x - r * 0.41, y, z + h);
    surface(tint, x + r, y, z - 0.31 * h);
    surface(tint, x + r * 0.23, y, z - 1.12 * h);
    indices.push(a, a + 1, a + 2, a, a + 2, a + 3);
  }

  function lilies(x, z, size) {
    const y = water + 0.041;
    for (let j = 0; j < 5; j++) {
      const a = 2.4 * j + x,
        d = j ? (0.46 + 0.025 * j) * size : 0;
      const u = x + cos(a) * d,
        v = z + sin(a) * d * 0.83,
        r = (0.338 - j * 0.043) * size;
      const c = new T.Color([0x267358, 0x4c9951, 0x349676, 0x80b044, 0x32695d][j]);
      const center = surface(c.clone().multiplyScalar(0.38), u, y, v);
      for (let i = 0; i <= 12; i++) {
        const t = a + i * 0.466;
        const k = surface(c, u + r * cos(t), y + 0.025, v + r * 0.84 * sin(t));
        if (i) indices.push(center, k, k - 1);
      }
    }
    if (size > 0.76) {
      for (let i = 0; i < 10; i++)
        put(
          petal,
          i % 2 ? 0xff9896 : 0xffe9c9,
          x,
          y + 0.028,
          z,
          (i % 2 ? 0.176 : 0.249) * size,
          (i % 2 ? 0.164 : 0.092) * size,
          0.087 * size,
          0,
          0,
          (PI * i) / 5,
        );
      oval(gold, x, y + 0.169 * size, z, 0.087 * size, 0.081 * size, 0.087 * size);
    }
    // Thin, broken ellipses around the pads, tapered at both ends.
    for (const a of [0.17, 3.32]) {
      const c = new T.Color(0x419296);
      for (let i = 0; i <= 10; i++) {
        const t = a + i * 0.215 + 0.49 * sin(x),
          r = (a < 1 ? 0.88 : 0.98) * size;
        for (const s of [-1, 1]) {
          const l = r + s * 0.024 * sin((PI * i) / 10);
          surface(c, x + l * cos(t), water + 0.009, z + l * 0.68 * sin(t));
        }
        const k = pos.length / 3 - 1;
        if (i && i < 10) indices.push(k - 3, k - 1, k);
        if (i > 1) indices.push(k - 3, k, k - 2);
      }
    }
  }

  // Thin inlays need only their exposed face, especially at stair scale.
  function inlay(c, x, y, z, r, d = r, sides = 4) {
    const color = new T.Color(c),
      start = pos.length / 3;
    for (let i = 0; i < sides; i++) {
      const a = (2 * PI * i) / sides;
      const j = surface(color, x + r * cos(a), y, z - d * sin(a));
      if (i > 1) indices.push(start, j - 1, j);
    }
  }

  function footlight(x) {
    // Dwarf stone lanterns stay below the sight line to the last floor row.
    const z = 8.045;
    slab(0x203042, x, -0.43, z, 0.54, 0.56, 0.6, 0.11);
    slab(0x487078, x, -0.325, z, 0.58, 0.11, 0.64, 0.1);
    slab(ink, x, -0.22, z, 0.44, 0.115, 0.46);
    slab(0xff9735, x, 0.203, z, 0.47, 0.433, 0.47, 0.13);
    slab(0xffed94, x, 0.135, z, 0.478, 0.28, 0.478, 0.13);
    for (const k of [-1, 1]) bar(ink, x + k * 0.109, -0.021, z + 0.243, 0.028, 0.411, 0.025);
    slab(ink, x, 0.252, z, 0.416, 0.065, 0.416, 0.107);
    slab(0x398180, x, 0.301, z, 0.343, 0.055, 0.343, 0.082);
    oval(gold, x, 0.345, z, 0.083, 0.074, 0.083);
  }

  function steps(x, runner) {
    footings.push([x, origin + 8.49, 1.39, 0.91]);
    slab(0x192438, x, -0.756, 8.49, 2.82, 0.24, 1.76, 0.21);
    slab(0x3c5962, x, -0.69, 8.49, 2.75, 0.08, 1.69, 0.19);
    for (let j = -1; j <= 1; j++)
      slab(j ? 0x77928e : 0x94a9a0, x + j * 0.809, -0.655, 9.031, 0.79, 0.06, 0.49, 0.076);
    // Inset the hall's divided-disc motif in the landing stone.
    inlay(ink, x, -0.649, 9.064, 0.179, 0.179, 16);
    inlay(0xd89c47, x, -0.644, 9.064, 0.144, 0.144, 16);
    bar(ink, x, -0.637, 9.064, 0.312, 0.008, 0.038);
    inlay(ink, x, -0.63, 9.064, 0.074, 0.074, 12);
    inlay(silk, x, -0.625, 9.064, 0.045, 0.045, 10);
    for (let i = 0; i < 4; i++) {
      const z = 7.691 + i * 0.318,
        y = -0.052 - i * 0.16,
        w = 2.21 + i * 0.102;
      slab(cedar, x, y - 0.07, z, w - 0.084, 0.21, 0.346);
      slab(i % 2 ? 0xcd7739 : 0xe1944c, x, y, z, w, 0.089, 0.355);
      bar(gold, x, y - 0.025, z + 0.18, w - 0.21, 0.018, 0.012);
      // Carry the two gold threads over the nosings and down each riser.
      const cloth = new T.Color(runner).multiplyScalar(0.92 - i * 0.15);
      bar(cloth, x, y - 0.018, z + 0.011, 1.91, 0.068, 0.374);
      bar(0x612335, x, y - 0.105, z + 0.012, 1.91, 0.119, 0.37);
      for (const k of [-1, 1]) {
        const u = x + k * 0.831;
        bar(gold, u, y - 0.074, z + 0.014, 0.053, 0.189, 0.38);
        inlay(0xffc362, u - k * 0.113, y + 0.022, z + 0.055, 0.045, 0.067);
      }
    }
    for (const k of [-1, 1]) {
      bar(0x355060, x + k * 0.75, -0.648, 9.064, 0.488, 0.009, 0.05);
      inlay(gold, x + k * 0.75, -0.639, 9.064, 0.076);
      footlight(x + k * 1.345);
      for (let i = 0; i < 8; i++) {
        const a = x + k * i * 4.7 + origin;
        fleck(
          x + k * (1.57 + 0.104 * sin(a)),
          8.46 + i * 0.126 + 0.04 * cos(a),
          (0.24 - 0.017 * i) * (0.87 + 0.36 * sin(a * 2)),
          [0x9c7246, 0xf6c960, 0xb77546, 0x74674e][i % 4],
        );
      }
    }
  }

  function foundation(exits) {
    footings.push([4, origin + 3.56, 4.83, 4.31]);
    slab(0x17243a, 4, -0.462, 3.56, 9.61, 0.54, 8.49, 0.35);
    slab(0x40616b, 4, -0.41, 3.56, 9.69, 0.087, 8.55, 0.35);
    slab(0x502738, 4, -0.152, 3.56, 9.55, 0.265, 8.43, 0.27);
    slab(0xe39a40, 4, -0.118, 3.56, 9.58, 0.042, 8.46, 0.27);
    slab(cedar, 4, -0.058, 3.56, 9.61, 0.075, 8.49, 0.27);
    // Break the rail only at actual warp pairs, including the offset lobby.
    for (let j = 0; j <= exits.length; j++) {
      const left = j ? exits[j - 1] + 1.08 : -0.58,
        right = j < exits.length ? exits[j] - 1.08 : 8.58;
      const w = right - left,
        mid = (left + right) / 2;
      slab(ink, mid, 0.052, 7.685, w, 0.153, 0.29);
      slab(edge, mid, 0.106, 7.685, w + 0.022, 0.06, 0.346);
      bar(gold, mid, 0.11, 7.81, w - 0.1, 0.012, 0.032);
      const bays = Math.ceil(w / 1.28);
      for (let i = 0; i < bays; i++) {
        const u = left + ((i + 0.5) * w) / bays;
        inlay(cedar, u, 0.11, 7.658, 0.237, 0.112);
        inlay(gold, u, 0.115, 7.658, 0.106, 0.066);
        slab(i % 2 ? 0x34465a : 0x2a3d50, u, -0.505, 7.72, w / bays - 0.019, 0.48, 0.31);
        bar(0x1b3442, u, -0.282, 7.794, w / bays - 0.08, 0.195, 0.042);
        bar(0xe39743, u, -0.277, 7.833, 0.112, 0.112, 0.042, PI / 4);
      }
      if (w > 2) {
        const offset = 0.27 * (w - 2) * cos(mid + origin);
        bank(mid + offset, 8.22, 1.09);
        lilies(mid - offset, 9.26 + 0.15 * sin(mid), 0.9 + 0.12 * cos(mid + origin));
      }
    }
    for (const k of [-1, 1]) {
      bank(4 + k * 5.18, 7.92, 1.2);
      lilies(4 + k * 5.46, 9.26 + 0.27 * sin(k + origin), 0.83 + 0.17 * sin(k + origin));
      lilies(4 + k * 5.74, 5.65 + 0.53 * cos(k - origin), 0.65 + 0.18 * sin(2 * k - origin));
    }
    for (let i = 0; i < 52; i++) {
      const x = 4 + 6.72 * sin(i * 2.4 + origin),
        z = 9.67 + 0.76 * sin(1.47 * i) + 1.36 * cos(i * 0.33);
      if (z < 9.5 && exits.some((u) => Math.abs(x - u) < 1.93)) continue;
      fleck(x, z, 0.18 + 0.14 * sin(i * 9), i % 3 ? 0x276373 : 0x46888c);
    }
  }

  function floor(name) {
    slab(ink, 4, -0.049, 3.51, 9.42, 0.49, 8.19, 0.26);
    slab(0x72392c, 4, -0.022, 4.49, 9.05, 0.061, 6.1);
    for (let i = 0; i < 16; i++) {
      const z = 1.65 + i * 0.376;
      let a = -0.5;
      while (a < 8.49) {
        let b = Math.min(8.5, a + 1.9 + random() * 2);
        if (b > 7.74) b = 8.5;
        const c = new T.Color(0xe89b51).multiplyScalar(0.83 + 0.28 * random());
        bar(c, (a + b) / 2, -0.032, z, b - a - 0.014, 0.06, 0.368);
        bar(0xffc877, (a + b) / 2, -0.003, z - 0.17, b - a - 0.022, 0.004, 0.014);
        a = b;
      }
    }
    for (const k of [-1, 1]) {
      const x = 4 + k * 4.61;
      bar(cedar, x, 0.15, 4.43, 0.22, 0.45, 6.27);
      bar(edge, x, 0.38, 4.43, 0.25, 0.065, 6.31);
      for (const z of [1.7, 4.45, 7.33]) {
        slab(ink, x, 0.58, z, 0.32, 0.6, 0.32);
        slab(gold, x, 0.62, z, 0.34, 0.049, 0.34);
      }
    }
    const lobby = name === "gym",
      boss = name === "balance";
    const w = lobby ? 2.65 : boss ? 3.02 : 7,
      depth = lobby ? 5.86 : boss ? 4.92 : 4;
    const z = lobby ? 4.53 : boss ? 4.05 : 4.5;
    for (const [i, c] of [ink, gold, dye[name], silk, dye[name]].entries()) {
      const inset = [0, 0.084, 0.165, 0.33, 0.39][i];
      slab(c, 4, 0.004 + i * 0.004, z, w - inset, 0.007, depth - inset, 0.32 - inset * 0.47);
    }
    const r = lobby ? 0.94 : boss ? 1.14 : 1.43;
    for (const [i, c] of [gold, dye[name], silk, dye[name]].entries())
      ring(4, 0.021 + i * 0.004, z, r * [1, 0.946, 0.78, 0.718][i], c);
    bar(silk, 4, 0.038, z, r * 1.48, 0.005, 0.118);
    ring(4, 0.042, z, r * 0.34, silk);
    ring(4, 0.046, z, r * 0.267, dye[name]);
    ring(4, 0.05, z, r * 0.16, gold);
    if (!lobby && !boss)
      for (const k of [-1, 1]) {
        for (let i = 0; i < 3; i++)
          for (const s of [-1, 1])
            bar(
              i === 1 ? silk : gold,
              4 + k * (1.79 + i * 0.37),
              0.026,
              z + s * 0.23,
              0.083,
              0.007,
              0.54,
              0,
              0,
              -s * k * 0.5,
            );
        for (const s of [-1, 1])
          for (let i = 0; i < 3; i++)
            bar(gold, 4 + k * (3.05 - i * 0.2), 0.026, z + s * 1.54, 0.103, 0.007, 0.103, 0, 0, PI / 4);
      }
    // Paired return warps share one runner. The lobby exit is offset east.
    const exits = map.warps
      .filter((w) => w.z === origin + 7)
      .filter((w, _, row) => !row.some((a) => a.x === w.x - 1))
      .map((w) => w.x + 0.5)
      .sort((a, b) => a - b);
    const runner = lobby ? 0xc43b32 : 0x93412f;
    foundation(exits);
    for (const x of exits) {
      slab(ink, x, 0.026, 7.08, 2, 0.024, 0.92);
      slab(runner, x, 0.031, 7.08, 1.91, 0.007, 0.84);
      for (const k of [-1, 1]) {
        bar(gold, x + k * 0.831, 0.037, 7.08, 0.053, 0.006, 0.81);
        bar(silk, x + k * 0.19, 0.037, 7.13, 0.47, 0.006, 0.098, 0, 0, k * 0.56);
      }
      steps(x, runner);
    }
    if (lobby) {
      statue(1);
      statue(7);
    }
  }

  function finish(name) {
    const g = new T.BufferGeometry();
    for (const [key, data] of Object.entries({ position: pos, normal: normals, color: colors }))
      g.setAttribute(key, new T.Float32BufferAttribute(data, 3));
    g.setIndex(indices);
    const hall = new T.Mesh(g, mat);
    hall.name = "Petalburg • " + name;
    hall.castShadow = hall.receiveShadow = true;
    root.add(hall);
    pos = [];
    normals = [];
    colors = [];
    indices = [];
  }

  halls.forEach((name, i) => {
    origin = i * 13;
    floor(name);
    backdrop(name);
    finish(name);
  });
  pond();
}
