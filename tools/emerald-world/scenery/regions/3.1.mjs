import center from "./center.mjs";

export const name = "Dewford Town Pokémon Center 1F";
export const indoor = true;
export const actors = { 1: 4, 2: 7, 3: 2 };

export default function dewford(brush) {
  const { T, root, map, random } = brush;
  const { cos, sin, PI } = Math,
    tau = 2 * PI;
  const indigo = 0x214268,
    deep = 0x126077,
    teal = 0x087e93,
    sea = 0x1dafa9;
  const glass = 0x65dec9,
    foam = 0xc5fff1,
    ivory = 0xfff7d8,
    sand = 0xffdfa2;
  const cedar = 0x954830,
    gold = 0xe89630,
    brass = 0xffc551;
  const wine = 0x99353b,
    scarlet = 0xdd3834,
    coral = 0xff7650;

  // Same layout as Oldale. Keep the shared counter, terminals, bookcase,
  // cutaway, stair and threshold fitted to the cartridge's interaction tiles.
  center(brush, {
    view: "coast",
    enamel: teal,
    lining: glass,
    roof: 0xd83a39,
    bloom: 0xff9062,
    sky: 0x69d7ef,
    hills: 0x348e81,
  });
  const material = root.getObjectByName("Window • coast").material;
  const position = [],
    normal = [],
    color = [],
    index = [];
  const frame = new T.Matrix4(),
    axes = new T.Matrix3();
  const v = new T.Vector3(),
    n = new T.Vector3(),
    tint = new T.Color(),
    high = new T.Color();
  function at(x, y, z, draw, pitch = 0, roll = 0, yaw = 0) {
    const parent = frame.clone();
    frame.makeRotationFromEuler(new T.Euler(pitch, yaw, roll, "YXZ"));
    frame.setPosition(x, y, z).premultiply(parent);
    draw();
    frame.copy(parent);
  }
  // Work face-on in XY for both the reliefs and the floor veneers. A turned
  // frame lays the latter flat, with positive Y pointing toward the nurse.
  function add(geometry, pigment, grade = 0) {
    const base = position.length / 3,
      a = geometry.attributes;
    axes.getNormalMatrix(frame);
    let lo, range;
    if (grade) {
      high.set(grade);
      geometry.computeBoundingBox();
      lo = geometry.boundingBox.min.y;
      range = geometry.boundingBox.max.y - lo;
    }
    for (let i = 0; i < a.position.count; i++) {
      v.fromBufferAttribute(a.position, i);
      const t = grade ? (v.y - lo) / range : 0;
      v.applyMatrix4(frame);
      n.fromBufferAttribute(a.normal, i).applyMatrix3(axes).normalize();
      tint.set(pigment);
      if (grade) tint.lerp(high, t);
      const light = 0.9 + 0.1 * n.y + 0.055 * n.z;
      position.push(v.x, v.y, v.z);
      normal.push(n.x, n.y, n.z);
      color.push(tint.r * light, tint.g * light, tint.b * (0.16 + 0.84 * light));
    }
    if (geometry.index) for (const i of geometry.index.array) index.push(base + i);
    else for (let i = 0; i < a.position.count; i++) index.push(base + i);
  }
  function finish(label, replace) {
    if (replace) {
      const previous = root.getObjectByName(replace);
      previous.removeFromParent();
      previous.geometry.dispose();
    }
    const g = new T.BufferGeometry();
    for (const [key, data] of Object.entries({ position, normal, color })) {
      g.setAttribute(key, new T.Float32BufferAttribute(data, 3));
      data.length = 0;
    }
    g.setIndex(index.splice(0));
    const mesh = new T.Mesh(g, material);
    mesh.name = label;
    mesh.castShadow = mesh.receiveShadow = true;
    root.add(mesh);
  }

  function panel(c, x, y, z, w, h, r, grade, depth = 0) {
    const a = x - w / 2,
      b = x + w / 2,
      l = y - h / 2,
      u = y + h / 2;
    const shape = new T.Shape();
    shape
      .moveTo(a + r, l)
      .lineTo(b - r, l)
      .quadraticCurveTo(b, l, b, l + r)
      .lineTo(b, u - r)
      .quadraticCurveTo(b, u, b - r, u)
      .lineTo(a + r, u)
      .quadraticCurveTo(a, u, a, u - r)
      .lineTo(a, l + r)
      .quadraticCurveTo(a, l, a + r, l);
    if (depth) {
      const lip = Math.min(r * 0.35, depth * 0.24, 0.029);
      add(
        new T.ExtrudeGeometry(shape, {
          depth: depth - 2 * lip,
          bevelSize: lip,
          bevelThickness: lip,
          bevelSegments: 1,
          curveSegments: r > 0.1 ? 4 : 2,
        }).translate(0, 0, z - depth + lip),
        c,
        grade,
      );
    } else add(new T.ShapeGeometry(shape, r < 0.04 ? 1 : 4).translate(0, 0, z), c, grade);
  }
  function oval(c, x, y, z, w, h, d, count = 10) {
    add(new T.SphereGeometry(1, count, Math.max(4, count / 2)).scale(w, h, d).translate(x, y, z), c);
  }
  function disc(c, x, y, z, r, from = 0, length = tau, steps = 24, grade) {
    add(new T.CircleGeometry(r, steps, from, length).translate(x, y, z), c, grade);
  }
  function ring(c, x, y, z, inner, outer, from = 0, length = tau, steps = 64, grade) {
    add(new T.RingGeometry(inner, outer, steps, 1, from, length).translate(x, y, z), c, grade);
  }
  function inlay(c, z, outline, grade, steps = 7) {
    const shape = new T.Shape();
    shape.moveTo(...outline[0]);
    for (const point of outline.slice(1)) {
      if (point.length === 2) shape.lineTo(...point);
      else if (point.length === 4) shape.quadraticCurveTo(...point);
      else shape.bezierCurveTo(...point);
    }
    add(new T.ShapeGeometry(shape, steps).translate(0, 0, z), c, grade);
  }

  // Curled surf in laminated veneers. The white lip and the two blue
  // undersides follow separate sweeps into the brass rim of the seal.
  function breaker(s) {
    // Taper the outer spray just short of the seat at (10,6).
    const east = (u) => s * (1.5 + (u - 1.5) * 0.637);
    const cut = (c, h, lines, grade) =>
      inlay(
        c,
        h,
        lines.map((row) => row.map((u, i) => (i % 2 ? u : east(u)))),
        grade,
        12,
      );
    cut(
      cedar,
      0.002,
      [
        [1.45, -0.93],
        [2.56, -1.29, 3.02, -0.43, 3.88, -0.62],
        [3.16, -0.33, 2.68, -0.95, 2.5, -0.24],
        [2.24, 0.68, 3.49, 0.87, 3.19, -0.01],
        [4.09, 0.74, 2.72, 1.43, 2.07, 0.94],
        [1.69, 0.65],
        [1.45, -0.93],
      ],
      brass,
    );
    cut(
      deep,
      0.004,
      [
        [1.51, -0.83],
        [2.28, -1.15, 2.85, -0.68, 3.37, -0.61],
        [2.92, -0.6, 2.6, -0.93, 2.42, -0.31],
        [2.12, 0.62, 3.31, 1, 3.27, 0.14],
        [3.91, 0.79, 2.69, 1.3, 2.14, 0.91],
        [1.58, 0.45],
      ],
      0x1ccbc1,
    );
    cut(
      sea,
      0.006,
      [
        [1.59, -0.78],
        [2.1, -0.96, 2.32, -0.88, 2.71, -0.73],
        [2.04, -0.85, 2.12, 0.05, 2.31, 0.34],
        [1.88, -0.07, 2.2, -0.73, 1.59, -0.78],
      ],
      glass,
    );
    cut(
      foam,
      0.006,
      [
        [1.68, 0.38],
        [2.14, 1.26, 3.43, 1.41, 3.47, 0.46],
        [3.27, 0.73, 3.18, 0.35, 2.91, 0.56],
        [2.56, 0.56, 2.73, 0.79, 2.33, 0.64],
        [2.16, 0.68, 1.91, 0.57, 1.68, 0.38],
      ],
      ivory,
    );
    cut(ivory, 0.008, [
      [1.68, -0.69],
      [2.29, -0.66, 2.01, 0.36, 2.77, 0.59],
      [2.05, 0.18, 2.51, -0.71, 1.68, -0.69],
    ]);
    for (const [x, y, r] of [
      [2.28, 0.71, 0.14],
      [2.56, 0.72, 0.21],
      [2.81, 0.69, 0.17],
      [3.06, 0.6, 0.15],
      [3.32, 0.55, 0.126],
      [3.32, 0.34, 0.056],
      [2.75, 1.22, 0.066],
      [2.49, 1.28, 0.04],
      [3.56, 0.12, 0.067],
      [2.79, -0.27, 0.052],
    ])
      disc(y > 1 || y < 0 ? teal : ivory, east(x), y, 0.008, r * 0.84, 0, tau, 12);
    cut(
      gold,
      0.004,
      [
        [1.34, -1.25],
        [2.23, -1.61, 2.67, -1.15, 3.26, -0.85],
        [2.64, -1.01, 2.27, -1.41, 1.34, -1.25],
      ],
      brass,
    );
    cut(
      teal,
      0.004,
      [
        [2.85, -0.31],
        [3.18, -0.35, 3.47, 0.05, 3.81, -0.24],
        [3.47, -0.16, 3.16, -0.48, 2.85, -0.31],
      ],
      glass,
    );
    for (const [x, y, r] of [
      [3.84, 0.25, 0.168],
      [2.07, 1.26, 0.126],
      [3.55, -0.95, 0.097],
    ])
      at(east(x), y, 0, () => sparkle(gold, 0.003, r));
  }
  function sparkle(c, z, r) {
    const a = 0.23 * r;
    inlay(
      c,
      z,
      [
        [0, r],
        [a, a],
        [r * 0.72, 0],
        [a, -a],
        [0, -r],
        [-a, -a],
        [-r * 0.72, 0],
        [-a, a],
      ],
      ivory,
    );
  }
  function medallion() {
    for (const s of [-1, 1]) breaker(s);
    let outer = 1.819;
    for (const [inner, c, grade] of [
      [1.774, cedar, gold],
      [1.7, brass, sand],
      [1.466, deep, sea],
      [1.403, gold, brass],
      [1.354, ivory, sand],
      [1.268, 0x873332, 0xb05336],
    ]) {
      ring(c, 0, 0, 0.009, inner, outer, 0, tau, 84, grade);
      outer = inner;
    }
    for (let i = 0; i < 32; i++) {
      at(
        0,
        0,
        0,
        () => {
          if (i % 4) ring(foam, 0, 0, 0.011, 1.56, 1.609, -0.056, 0.112, 4);
          else
            inlay(
              brass,
              0.011,
              [
                [1.465, 0],
                [1.58, 0.101],
                [1.7, 0],
                [1.58, -0.101],
              ],
              ivory,
            );
        },
        0,
        (i * tau) / 32,
      );
    }
    disc(scarlet, 0, 0, 0.009, 1.268, 0, PI, 42, coral);
    disc(0xffd998, 0, 0, 0.009, 1.268, PI, PI, 42, ivory);
    ring(0xffb86b, 0, 0, 0.011, 1.137, 1.19, 0.73, 1.99, 36);
    ring(ivory, 0, 0, 0.011, 1.137, 1.19, PI + 0.35, 1.46, 28);
    panel(0x903b30, 0, 0, 0.011, 2.57, 0.145, 0.04, cedar);
    ring(0x873337, 0, 0, 0.013, 0.353, 0.465, 0, tau, 48, cedar);
    ring(gold, 0, 0, 0.013, 0.279, 0.353, 0, tau, 48, sand);
    disc(ivory, 0, 0, 0.013, 0.279, 0, tau, 48);
    sparkle(brass, 0.015, 0.229);
  }

  // Seat metatiles are traversable, including the Poké Fan's own seat.
  // Pipe a scallop shell into each cushion without raising a chair here.
  function cushion(red) {
    const border = red ? wine : deep;
    panel(border, 0, 0, 0.002, 0.829, 0.784, 0.25);
    panel(ivory, 0, 0, 0.004, 0.777, 0.731, 0.226);
    panel(red ? scarlet : teal, 0, 0, 0.006, 0.703, 0.657, 0.195, red ? coral : sea);
    for (let i = -2; i <= 2; i++) {
      const r = 0.376 - 0.042 * Math.abs(i);
      at(
        0,
        -0.153,
        0,
        () =>
          inlay(
            red ? brass : glass,
            0.009,
            [
              [0, 0],
              [-0.05, r - 0.09],
              [-0.08, r + 0.042, 0.08, r + 0.042, 0.05, r - 0.09],
            ],
            ivory,
          ),
        0,
        0.398 * i,
      );
    }
    disc(sand, 0, -0.15, 0.011, 0.052, 0, tau, 10);
  }
  at(6.5, 0, 5.72, medallion, -PI / 2);
  for (let z = 0; z < map.height; z++)
    for (let x = 0; x < map.width; x++) {
      const tile = map.tile(x, z);
      if (tile === 0x226 || tile === 0x234) at(x, 0, z, () => cushion(tile === 0x226), -PI / 2);
    }
  finish("Dewford • surf and shell marquetry", "Marquetry • sun seal and quilted seats");

  // A broad ship's window behind the guidebooks. The reveal leans back
  // under the cornice. Recede each strand of the coast into the next.
  function roadstead() {
    // Stay behind the back edges of the globe and the overhanging books.
    frame.scale(new T.Vector3(1, 0.92, 0.55));
    panel(cedar, 0, 0, 0, 3.66, 1.9, 0.46, gold, 0.51);
    panel(deep, 0, 0, 0.042, 3.55, 1.806, 0.413, teal, 0.064);
    panel(brass, 0, 0, 0.052, 3.38, 1.647, 0.335, ivory);
    panel(indigo, 0, 0, 0.064, 3.276, 1.548, 0.298);
    panel(0xffd38c, 0, 0.199, 0.073, 3.198, 1.085, 0.266, 0x36c4fa);
    for (const s of [-1, 1]) {
      for (const x of [-1.37, -0.66, 0, 0.66, 1.37]) oval(brass, x, 0.858 * s, 0.046, 0.033, 0.033, 0.022, 8);
      for (const y of [-0.359, 0, 0.359]) oval(brass, s * 1.743, y, 0.046, 0.033, 0.033, 0.022, 8);
    }

    disc(0xffdf78, 0.881, 0.279, 0.081, 0.323, 0, tau, 36, sand);
    disc(0xffeca1, 0.881, 0.279, 0.085, 0.257, 0, tau, 36, 0xfffce8);
    for (const [x, y, r] of [
      [-1.107, 0.404, 0.446],
      [-0.62, 0.245, 0.25],
      [1.315, 0.416, 0.257],
    ]) {
      oval(ivory, x, y, 0.092, r, 0.12 * r, 0.014);
      oval(ivory, x - r * 0.177, y + 0.039, 0.095, r * 0.408, 0.31 * r, 0.016);
      oval(ivory, x + r * 0.24, y + 0.026, 0.1, r * 0.26, 0.209 * r, 0.015);
    }
    for (const [x, y, r] of [
      [-0.483, 0.403, 0.158],
      [-0.719, 0.546, 0.109],
    ])
      inlay(deep, 0.12, [
        [x - r, y + r * 0.39],
        [x - r * 0.4, y + r * 0.43, x, y],
        [x + r * 0.421, y + r * 0.593, x + r, y + r * 0.483],
        [x + r * 0.42, y + r * 0.337, x, y - r * 0.317],
        [x - r * 0.404, y + r * 0.262, x - r, y + r * 0.39],
      ]);
    inlay(
      0x8ae1cf,
      0.114,
      [
        [-1.595, -0.296],
        [-1.595, 0.193],
        [-1.23, 0.393, -0.86, 0.12],
        [-0.408, 0.302, -0.194, -0.089],
        [0.411, -0.128],
        [0.732, 0.082, 0.986, -0.01],
        [1.39, 0.34, 1.595, 0.179],
        [1.595, -0.296],
      ],
      0x439aae,
    );
    // Split basalt faces below the turf. Leave the middle channel open
    // and carry the tideline past the horizon onto the blue glass.
    inlay(
      indigo,
      0.128,
      [
        [-1.595, 0.204],
        [-1.23, 0.146],
        [-1.14, 0.034],
        [-0.851, 0.018],
        [-0.699, -0.068],
        [-0.65, -0.195],
        [-1.595, -0.239],
      ],
      teal,
    );
    inlay(
      deep,
      0.13,
      [
        [-1.595, 0.162],
        [-1.396, 0.15],
        [-1.461, -0.119],
        [-1.222, -0.05],
        [-1.164, 0.117],
        [-1.08, 0.069],
        [-1.126, -0.181],
        [-1.595, -0.203],
      ],
      0x4fa18c,
    );
    inlay(
      0x288670,
      0.132,
      [
        [-1.595, 0.226],
        [-1.417, 0.354, -1.248, 0.278, -1.128, 0.085],
        [-0.944, 0.143, -0.805, 0.057, -0.685, -0.079],
        [-0.934, 0.003, -1.061, -0.061],
        [-1.278, 0.124, -1.595, 0.046],
      ],
      0xc3da55,
    );
    inlay(
      deep,
      0.129,
      [
        [1.595, 0.18],
        [1.327, 0.137],
        [1.201, -0.083],
        [1.086, -0.134],
        [1.044, -0.231],
        [1.595, -0.24],
      ],
      0x51a389,
    );
    inlay(
      0x228463,
      0.133,
      [
        [1.595, 0.218],
        [1.327, 0.207, 1.39, 0.04, 1.19, -0.088],
        [1.383, -0.07, 1.449, 0.085, 1.595, 0.043],
      ],
      0xb1d74d,
    );
    panel(0x24dbce, 0, -0.47, 0.135, 3.191, 0.55, 0.183, 0x247ea8);
    panel(0x46b7c0, 0, -0.253, 0.14, 3.187, 0.121, 0.01, 0x97eed4);
    inlay(
      glass,
      0.143,
      [
        [-1.59, -0.143],
        [-1.31, -0.158, -1.14, -0.071, -0.97, -0.14],
        [-0.836, -0.178, -0.734, -0.121, -0.636, -0.2],
        [-0.559, -0.25, -0.503, -0.22],
        [-0.768, -0.332, -1.276, -0.206, -1.59, -0.291],
      ],
      ivory,
    );
    inlay(
      gold,
      0.146,
      [
        [-1.59, -0.11],
        [-1.26, -0.159, -1.233, -0.056, -0.989, -0.115],
        [-0.863, -0.158, -0.764, -0.119, -0.669, -0.188],
        [-0.972, -0.155, -1.32, -0.258, -1.59, -0.18],
      ],
      sand,
    );
    inlay(
      foam,
      0.144,
      [
        [1.595, -0.113],
        [1.346, -0.19, 1.298, -0.115, 1.036, -0.198],
        [1.173, -0.19, 1.38, -0.316, 1.595, -0.202],
      ],
      sand,
    );
    for (let i = 0; i < 21; i++) {
      const x = (random() - 0.5) * 2.81,
        y = -0.264 - random() * 0.409;
      oval(i % 2 ? glass : foam, x, y, 0.15, 0.041 + random() * 0.118, 0.013, 0.009, 6);
    }
    for (let i = 0; i < 6; i++)
      oval(ivory, 0.888 + sin(i * 4) * 0.069, -0.223 - i * 0.065, 0.164, 0.195 - i * 0.022, 0.018, 0.008, 8);

    // Full, wind-bellied leech, striped jib and a scarlet burgee.
    panel(cedar, 0.109, 0.043, 0.167, 0.037, 1.051, 0.012);
    inlay(
      wine,
      0.176,
      [
        [0.104, 0.55],
        [-0.197, 0.469],
        [0.104, 0.413],
      ],
      coral,
    );
    inlay(
      scarlet,
      0.175,
      [
        [0.065, 0.34],
        [-0.37, -0.234],
        [0.052, -0.165],
      ],
      coral,
    );
    inlay(ivory, 0.181, [
      [0.061, 0.155],
      [-0.13, 0.079],
      [-0.237, -0.06],
      [0.056, 0.03],
    ]);
    inlay(
      sand,
      0.187,
      [
        [0.144, 0.46],
        [0.426, 0.234, 0.612, -0.002, 0.591, -0.238],
        [0.41, -0.134, 0.163, -0.143],
        [0.226, 0.082, 0.144, 0.46],
      ],
      0xfffdf0,
      9,
    );
    inlay(
      ivory,
      0.192,
      [
        [0.202, 0.357],
        [0.556, -0.014, 0.506, -0.17],
        [0.368, -0.124, 0.212, -0.125],
        [0.276, 0.09, 0.202, 0.357],
      ],
      0xfffdf0,
      7,
    );
    inlay(0xffcf81, 0.194, [
      [0.214, 0.298],
      [0.373, 0.178, 0.485, -0.081],
      [0.321, 0.143, 0.214, 0.298],
    ]);
    inlay(
      indigo,
      0.196,
      [
        [-0.462, -0.263],
        [0.176, -0.323, 0.684, -0.254],
        [0.532, -0.453, 0.408, -0.443],
        [-0.284, -0.443],
      ],
      scarlet,
    );
    inlay(ivory, 0.201, [
      [-0.46, -0.257],
      [0.141, -0.307, 0.683, -0.249],
      [0.65, -0.304],
      [0.163, -0.365, -0.414, -0.31],
    ]);
    for (let i = 0; i < 3; i++) disc(brass, -0.125 + 0.18 * i, -0.375, 0.208, 0.031, 0, tau, 10);
    inlay(
      glass,
      0.21,
      [
        [-0.953, -0.431],
        [-0.43, -0.47, -0.221, -0.39],
        [0.374, -0.476, 0.731, -0.353],
        [0.653, -0.491, 0.398, -0.512],
        [-0.441, -0.501],
      ],
      ivory,
    );
  }
  at(1.517, 2.081, 0.825, roadstead, -0.082);
  at(2.429, 1.356, 1.131, () => panel(cedar, 0, 0, 0.05, 2.111, 0.571, 0.083, brass, 0.118), -PI / 2);
  finish("Dewford • sail past Granite Cave", "Window • coast");

  // The bookcase starts at x=2. Fill the remaining blocked tile between
  // it and the planter with a canister of rolled-up navigation charts.
  at(1.127, 0, 1.146, () => {
    turned(cedar, 0, 0, 0, 0.183, 0.249, 0.608, 18);
    for (let i = 0; i < 6; i++) {
      const r = 0.208 + i * 0.009;
      turned(i === 0 || i === 5 ? deep : gold, 0, 0.062 + i * 0.095, 0, r, r + 0.006, 0.079, 18);
    }
    turned(brass, 0, 0.606, 0, 0.269, 0.268, 0.059, 18);
    turned(0x572c38, 0, 0.664, 0, 0.222, 0.222, 0.005, 18);
    for (const [x, z, h, c] of [
      [-0.091, -0.06, 0.451, teal],
      [0.09, -0.033, 0.329, coral],
      [0, 0.097, 0.232, teal],
    ]) {
      at(
        x,
        0.635,
        z,
        () => {
          turned(sand, 0, 0, 0, 0.078, 0.083, h);
          turned(c, 0, h * 0.43, 0, 0.086, 0.087, 0.061);
          turned(cedar, 0, h, 0, 0.044, 0.044, 0.004);
          at(0, h + 0.004, 0, () => ring(ivory, 0, 0, 0, 0.051, 0.073, 0.1, 5.65, 14), -PI / 2);
        },
        z * 1.97,
        -x * 1.56,
      );
    }
  });
  finish("Dewford • rolled charts");

  // The shared atlas has an unmarked south-west island. Carry the sea
  // lane out from the mainland, then pin the town exactly on that island.
  for (let i = 1; i < 5; i++) {
    const t = i / 5;
    disc(ivory, 11.35 - 0.461 * t, 1.767 - 0.143 * t - 0.066 * sin(t * PI), 1.099, 0.023, 0, tau, 10);
  }
  at(
    10.911,
    1.602,
    1.086,
    () => {
      disc(ivory, 0, 0, 0, 0.107);
      oval(scarlet, 0, 0, 0.021, 0.078, 0.078, 0.067, 14);
      oval(ivory, -0.016, 0.032, 0.08, 0.021, 0.018, 0.013, 8);
    },
    -0.22,
  );
  finish("Atlas • Dewford anchorage");

  // A life ring wraps the common crest. Use fitted segments so none of
  // the white canvas bands has to float on a second, overlapping torus.
  at(
    6.963,
    3.081,
    1.357,
    () => {
      add(new T.TorusGeometry(0.976, 0.026, 6, 64).translate(0, 0, 0.205), brass);
      for (let i = 0; i < 4; i++) {
        const start = ((i + 0.5) * PI) / 2;
        for (const [a, b, c, steps] of [
          [-0.247, -0.183, gold, 1],
          [-0.183, 0.183, ivory, 5],
          [0.183, 0.247, gold, 1],
          [0.247, PI / 2 - 0.247, scarlet, 14],
        ]) {
          const band = new T.TorusGeometry(0.852, 0.102, 10, steps, b - a);
          add(band.rotateZ(start + a).translate(0, 0, 0.289), c);
        }
      }
    },
    -0.302,
  );
  finish("Dewford • lifebuoy crest");

  // Bands swept around the bentwood table and the launch. The optional
  // rise at each station carries the same sheer line through every strake.
  function bands(outline, layers, close = false) {
    const count = outline.length;
    for (let j = 1; j < layers.length; j++) {
      const points = [],
        triangles = [];
      for (const [height, scale] of [layers[j - 1], layers[j]])
        for (const [x, z, rise = 0] of outline) points.push(scale * x, height + rise, scale * z);
      for (let i = 0; i < count; i++) {
        const next = (i + 1) % count;
        triangles.push(i, next, next + count, i, next + count, i + count);
      }
      if (close && j === layers.length - 1) {
        points.push(0, layers[j][0], 0);
        for (let i = 0; i < count; i++) triangles.push(2 * count, count + i, count + ((i + 1) % count));
      }
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(points, 3));
      g.setIndex(triangles);
      g.computeVertexNormals();
      add(g, layers[j][2], layers[j][3]);
    }
  }
  function turned(c, x, y, z, base, top, height, count = 12) {
    add(new T.CylinderGeometry(top, base, height, count).translate(x, y + height / 2, z), c);
  }
  function launch() {
    const hull = [
      [-0.53, 0.129, 0.031],
      [-0.354, 0.207, 0.011],
      [0.01, 0.219],
      [0.252, 0.175, 0.018],
      [0.441, 0.102, 0.059],
      [0.586, 0, 0.122],
      [0.441, -0.102, 0.059],
      [0.252, -0.175, 0.018],
      [0.01, -0.219],
      [-0.354, -0.207, 0.011],
      [-0.53, -0.129, 0.031],
    ];
    bands(
      hull,
      [
        [0, 0.65],
        [0.082, 0.881, deep, teal],
        [0.147, 0.976, ivory],
        [0.183, 1, scarlet, coral],
        [0.214, 1, ivory],
        [0.214, 0.883, brass],
        [0.097, 0.781, cedar],
      ],
      true,
    );
    // Recessed planked cockpit, aft bench, cabin windows and striped roof.
    at(
      0,
      0,
      0,
      () => {
        panel(cedar, -0.087, 0, 0.121, 0.669, 0.268, 0.071, gold, 0.061);
        panel(gold, -0.321, 0, 0.18, 0.102, 0.289, 0.024, brass, 0.078);
        panel(ivory, 0.04, 0, 0.381, 0.41, 0.313, 0.051, sand, 0.282);
        panel(wine, 0.042, 0, 0.423, 0.47, 0.398, 0.058, coral, 0.059);
        panel(ivory, 0.042, 0, 0.444, 0.434, 0.371, 0.053, ivory, 0.025);
        for (const s of [-1, 1]) panel(scarlet, 0.042, s * 0.123, 0.448, 0.401, 0.035, 0.014);
      },
      -PI / 2,
    );
    for (const x of [-0.078, 0.041, 0.16]) panel(indigo, x, 0.299, 0.178, 0.091, 0.108, 0.022, sea);
    turned(indigo, 0.042, 0.443, 0, 0.062, 0.046, 0.049);
    oval(brass, 0.042, 0.509, 0, 0.041, 0.062, 0.041);
    oval(ivory, -0.197, 0.186, 0.216, 0.05, 0.1, 0.04);
    add(new T.TorusGeometry(0.064, 0.022, 6, 16).translate(-0.338, 0.224, 0.201), coral);
    oval(indigo, -0.512, 0.143, 0, 0.087, 0.11, 0.079);
    oval(coral, -0.505, 0.244, 0, 0.085, 0.045, 0.086);
  }

  // A route sketch on the open spread faces the south seats.
  function logbook() {
    panel(wine, 0, 0, 0.043, 0.803, 0.542, 0.031, cedar, 0.049);
    panel(sand, 0, 0, 0.088, 0.756, 0.504, 0.032, ivory, 0.058);
    for (const s of [-1, 1])
      at(
        0,
        0,
        0.089,
        () => {
          panel(ivory, s * 0.193, 0, 0.003, 0.376, 0.493, 0.023, sand, 0.034);
          panel(scarlet, s * 0.179, 0.183, 0.009, 0.239, 0.03, 0.014);
          for (let j = 0; j < (s < 0 ? 6 : 2); j++)
            panel(deep, s * 0.193, -0.176 + j * 0.059, 0.009, 0.191 + 0.074 * sin(4 * j), 0.017, 0.007);
          if (s > 0) {
            panel(sea, 0.195, 0.024, 0.009, 0.286, 0.197, 0.016, glass);
            for (const [x, y] of [
              [0.106, 0.057],
              [0.252, 0.034],
              [0.19, -0.029],
            ])
              disc(sand, x, y, 0.012, 0.039, 0, tau, 9);
            disc(scarlet, 0.19, -0.029, 0.015, 0.023, 0, tau, 9);
          }
        },
        0,
        0,
        -s * 0.062,
      );
    panel(scarlet, 0, -0.179, 0.099, 0.031, 0.344, 0.009);
  }
  function readingTable() {
    for (const x of [-0.587, 0.587])
      for (const z of [-0.587, 0.587]) {
        turned(cedar, x, 0, z, 0.082, 0.143, 0.612);
        turned(brass, x, 0.061, z, 0.109, 0.113, 0.084);
        turned(deep, x, 0.349, z, 0.137, 0.17, 0.143);
      }
    // A rounded square leaves both walking aisles and all four seat
    // centres open while still covering the blocked two-by-two footprint.
    const rim = Array.from({ length: 40 }, (_, i) => {
      const x = sin((i * tau) / 40),
        z = cos((i * tau) / 40);
      const r = (x ** 4 + z ** 4) ** -0.25;
      return [x * r, z * r];
    });
    bands(rim, [
      [0.431, 0.731],
      [0.579, 0.804, wine, cedar],
      [0.616, 0.873, gold, brass],
      [0.663, 0.91, cedar],
      [0.711, 0.91, cedar, gold],
      [0.751, 0.869, gold, sand],
      [0.751, 0.821, ivory],
      [0.751, 0.792, gold],
      [0.751, 0.758, deep],
    ]);
    at(
      0,
      0.751,
      0,
      () => {
        inlay(
          teal,
          0,
          rim.map(([x, z]) => [x * 0.758, -z * 0.758]),
          sea,
        );
        // Wake lines painted on the sea glass under the waterline model.
        for (const s of [-1, 1]) {
          at(-0.045, 0.338, 0.003, () => {
            frame.scale(new T.Vector3(1, 0.52, 1));
            for (const r of [0.565, 0.639])
              ring(s === 1 ? foam : glass, 0, 0, 0, r - 0.022, r, s === 1 ? -0.7 : PI - 0.7, 1.4, 14);
          });
        }
        at(-0.047, 0.337, 0.002, launch, PI / 2, 0, -0.118);
        at(-0.175, -0.303, 0, logbook, 0, -0.213);
      },
      -PI / 2,
    );
    turned(sand, 0.467, 0.751, 0.32, 0.149, 0.204, 0.044, 20);
    turned(ivory, 0.467, 0.795, 0.32, 0.084, 0.136, 0.188, 20);
    turned(cedar, 0.467, 0.982, 0.32, 0.112, 0.112, 0.007, 20);
    add(new T.TorusGeometry(0.074, 0.023, 6, 14).translate(0.602, 0.896, 0.32), ivory);
  }
  at(11.5, 0, 6.5, readingTable);
  finish("Dewford • launch and passage log", "Reading room • coast");
}
