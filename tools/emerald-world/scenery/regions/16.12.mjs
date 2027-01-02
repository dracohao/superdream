import center from "./center.mjs";

export const name = "Ever Grande City Pokémon Center 1F";
export const indoor = true;
// Nurse, Woman 5, Expert M, Scott. The last is a flag-controlled visitor.
export const actors = { 1: 4, 2: 7, 3: 2, 4: 8 };

export default function everGrande({ T, root, map, random }) {
  const { PI, sin, cos, abs, min, max, hypot, atan2 } = Math;
  const half = PI / 2,
    tau = 2 * PI,
    sides = [-1, 1];
  const mix = (a, b, f) => new T.Color(a).lerp(new T.Color(b), f);
  const pick = (a) => a[Math.floor(random() * a.length)];
  const ink = 0x192b42,
    pine = 0x143e43,
    spruce = 0x175b51,
    fir = 0x288157;
  const jade = 0x12867d,
    lagoon = 0x32c3b6,
    mint = 0x89edd0,
    spray = 0xcffff2;
  const blue = 0x2464ab,
    pool = 0x179ac4,
    cyan = 0x4de6fa,
    snow = 0xfffbed;
  const bark = 0x592d36,
    wood = 0x91412c,
    cedar = 0xcb7134,
    maple = 0xed9943;
  const brass = 0xffb83c,
    gold = 0xffda70,
    straw = 0xffdf9d,
    cream = 0xffefc5;
  const plum = 0x852541,
    cherry = 0xcf273c,
    red = 0xfd4833,
    peach = 0xff8960;
  const sun = new T.Color(2.1, 1.72, 0.84),
    gleam = new T.Color(1.58, 2.11, 2.18);
  const mid = (map.width - 1) / 2;
  const nurse = map.events.find((e) => e.id === 1);

  // LAYOUT_POKEMON_CENTER_1F has the same fitted equipment as Oldale.
  // The west rail batch includes the exit carpet and both threshold tiles.
  const fittings = new T.Group();
  center(
    { T, root: fittings, map, random },
    {
      view: "pass",
      enamel: jade,
      lining: mint,
      bloom: 0xff7064,
      roof: spruce,
      sky: cyan,
      hills: fir,
    },
  );
  for (const part of [
    "Cutaway • shaded surround and lacquer courses",
    "Maple floor • window light and contact shadows",
    "West • flower rail",
    "East • flower rail",
    "Upstairs • comb plate, steps and handrails",
    "Bookshelf • travel guides",
    "Restoration bay • six ports",
    "Storage PC and intake console",
  ])
    root.add(fittings.getObjectByName(part));
  for (const part of fittings.children) part.geometry.dispose();

  // Each fitting has its own drawing plane. Positive depth comes out of
  // the wall, or out of the floor when the work is laid face up.
  const material = root.children[0].material;
  const frame = new T.Matrix4(),
    p = new T.Vector3(),
    n = new T.Vector3(),
    color = new T.Color();
  const position = [],
    normal = [],
    rgb = [],
    index = [];
  function at(x, y, z, draw, pitch = 0, roll = 0, yaw = 0) {
    const parent = frame.clone();
    frame.makeRotationFromEuler(new T.Euler(pitch, yaw, roll, "YXZ"));
    frame.setPosition(x, y, z).premultiply(parent);
    draw();
    frame.copy(parent);
  }
  function vertex(x, y, z, c, light = 1, nx = 0, ny = 0, nz = 1) {
    const id = position.length / 3;
    p.set(x, y, z).applyMatrix4(frame).toArray(position, position.length);
    n.set(nx, ny, nz).transformDirection(frame).toArray(normal, normal.length);
    color.set(c);
    const k = light * (0.91 + 0.09 * n.y + 0.047 * n.z);
    const shine = c === brass || c === gold ? 0.38 * max(0, 0.56 * n.x + 0.71 * n.y + 0.42 * n.z) ** 18 : 0;
    rgb.push(color.r * k + shine, color.g * k + shine, color.b * (0.13 + 0.87 * k) + shine * 0.65);
    return id;
  }
  const quad = (a, b, c, d) => index.push(a, b, c, a, c, d);
  function finish(label) {
    const g = new T.BufferGeometry();
    for (const [key, array] of [
      ["position", position],
      ["color", rgb],
      ["normal", normal],
    ])
      g.setAttribute(key, new T.Float32BufferAttribute(array, 3));
    g.setIndex(index);
    const m = new T.Mesh(g, material);
    m.name = label;
    m.castShadow = m.receiveShadow = true;
    root.add(m);
    position.length = normal.length = rgb.length = index.length = 0;
  }

  // Moulded rims, with a darker return and a level face beyond the bevel.
  function panel(c, x, y, z, w, h, d, radius = 0.044) {
    const r = min(radius, 0.47 * w, 0.47 * h);
    const b = min(0.052, r * 0.67, d * 0.35);
    const steps = r > 0.2 ? 5 : r > 0.065 ? 3 : 1;
    const count = 4 * (steps + 1);
    const base = position.length / 3;
    for (let j = 0; j < 4; j++) {
      const cap = j === 0 || j === 3;
      const level = z + [-d / 2, b - d / 2, d / 2 - b, d / 2][j];
      for (let i = 0; i < count; i++) {
        const corner = Math.floor(i / (steps + 1));
        const a = half * (corner + (i % (steps + 1)) / steps);
        const u = cos(a),
          v = sin(a);
        const dx = (corner === 0 || corner === 3 ? 1 : -1) * (w / 2 - r);
        const dy = (corner < 2 ? 1 : -1) * (h / 2 - r);
        const rad = cap ? r - b : r;
        const k = vertex(
          x + dx + u * rad,
          y + dy + v * rad,
          level,
          c,
          [0.62, 0.71, 0.96, 1.04][j],
          cap ? 0 : u,
          cap ? 0 : v,
          cap ? (j ? 1 : -1) : 0,
        );
        const l = k + (i === count - 1 ? 1 - count : 1);
        if (j) quad(k - count, l - count, l, k);
      }
    }
    const front = base + count * 3;
    for (let i = 1; i < count - 1; i++) {
      index.push(base, base + i + 1, base + i, front, front + i, front + i + 1);
    }
  }
  const slab = (c, x, y, z, w, h, d, r) => at(x, y, z, () => panel(c, 0, 0, 0, w, d, h, r), -half);
  function oval(c, x, y, z, a, b, d, segments = 8) {
    const rows = segments / 2;
    const foot = vertex(x, y - b, z, c, 0.55, 0, -1, 0);
    const top = vertex(x, y + b, z, c, 1.18, 0, 1, 0);
    for (let j = 1; j < rows; j++) {
      const t = (PI * j) / rows,
        v = -cos(t);
      for (let i = 0; i < segments; i++) {
        const u = sin((tau * i) / segments) * sin(t),
          w = cos((tau * i) / segments) * sin(t);
        const k = vertex(x + a * u, y + b * v, z + d * w, c, 0.91 + 0.25 * v, u / a, v / b, w / d);
        const l = i === segments - 1 ? k - i : k + 1;
        if (j === 1) index.push(foot, l, k);
        else quad(k - segments, l - segments, l, k);
        if (j === rows - 1) index.push(k, l, top);
      }
    }
  }
  function arc(c, x, y, z, r, R, start = 0, end = tau, count = 32) {
    const center = r ? -1 : vertex(x, y, z, c);
    for (let i = 0; i <= count; i++) {
      const a = start + ((end - start) * i) / count,
        u = cos(a),
        v = sin(a);
      if (r) vertex(x + u * r, y + v * r, z, c, 0.87);
      const k = vertex(x + u * R, y + v * R, z, c, 1.08 + v * 0.075);
      if (i && r) quad(k - 3, k - 2, k, k - 1);
      else if (i) index.push(center, k - 1, k);
    }
  }
  function line(c, z, width, ...points) {
    for (let i = 1; i < points.length; i++) {
      const [x, y] = points[i - 1],
        [u, v] = points[i];
      const a = atan2(v - y, u - x),
        dx = (sin(a) * width) / 2,
        dy = (cos(a) * width) / 2;
      quad(
        vertex(x + dx, y - dy, z, c),
        vertex(u + dx, v - dy, z, c),
        vertex(u - dx, v + dy, z, c),
        vertex(x - dx, y + dy, z, c),
      );
    }
  }
  function cut(c, z, points) {
    const base = position.length / 3;
    const path = points.map(([x, y]) => {
      vertex(x, y, z, c);
      return new T.Vector2(x, y);
    });
    for (const [a, b, d] of T.ShapeUtils.triangulateShape(path, [])) index.push(base + a, base + b, base + d);
  }
  function star(c, x, y, z, w, h) {
    const k = vertex(x, y, z, c, 1.25);
    for (let i = 0; i < 8; i++) {
      const a = (PI * i) / 4,
        r = i % 2 ? 0.29 : 1;
      const j = vertex(x + w * cos(a) * r, y + h * sin(a) * r, z, c);
      index.push(k, j, i === 7 ? k + 1 : j + 1);
    }
  }

  // A compass let into the maple, with an enamel ball in its hub.
  function compass(r, z, small = false) {
    arc(pine, 0, 0, z, 0, r, 0, tau, 64);
    for (const [u, v, c] of [
      [0.937, 0.982, brass],
      [0.908, 0.93, cream],
      [0.766, 0.788, maple],
    ])
      arc(c, 0, 0, z + 0.002, u * r, v * r, 0, tau, 64);
    for (let i = 0; i < 8; i++)
      at(
        0,
        0,
        z + 0.003,
        () => {
          const h = (i % 2 ? 0.683 : 0.889) * r,
            w = (i % 2 ? 0.082 : 0.117) * r;
          const tip = vertex(0, h, 0.002, i === 0 ? red : gold, 1.25);
          const base = vertex(0, r * 0.253, 0.002, cream, 0.68);
          index.push(base, tip, vertex(-w, r * 0.448, 0, i === 0 ? cherry : cedar));
          index.push(base, vertex(w, r * 0.448, 0, i === 0 ? peach : cream), tip);
          if (small) return;
          for (const s of sides) {
            arc(
              jade,
              0,
              0,
              -0.001,
              0.473 * r,
              0.728 * r,
              half + s * 0.37 - 0.097,
              half + s * 0.37 + 0.097,
              6,
            );
            star(mint, s * 0.281 * r, 0.616 * r, 0.001, 0.033, 0.073);
          }
          for (let j = 1; j <= 5; j++) {
            const a = half + (j * PI) / 24;
            arc(
              j === 3 ? gold : cream,
              0,
              0,
              0,
              r * (j === 3 ? 0.802 : 0.835),
              0.881 * r,
              a - 0.012,
              a + 0.012,
              2,
            );
          }
        },
        0,
        (-i * PI) / 4,
      );
    const d = r * (small ? 0.24 : 0.501);
    arc(brass, 0, 0, z + 0.006, 0, d, 0, tau, 48);
    arc(bark, 0, 0, z + 0.008, 0, d * 0.937, 0, tau, 48);
    arc(red, 0, 0, z + 0.01, 0, d * 0.866, 0, PI, 24);
    arc(cream, 0, 0, z + 0.01, 0, d * 0.866, PI, tau, 24);
    line(bark, z + 0.012, d * 0.133, [-d * 0.9, 0], [d * 0.9, 0]);
    arc(bark, 0, 0, z + 0.014, 0, d * 0.36);
    arc(snow, 0, 0, z + 0.016, 0, d * 0.239);
    if (!small) {
      arc(peach, 0, 0, z + 0.012, d * 0.736, d * 0.788, 0.59 * PI, 0.893 * PI, 12);
      arc(brass, 0, 0, z + 0.018, 0.104, 0.133);
    }
  }
  at(
    mid,
    0,
    5.69,
    () => {
      compass(1.788, 0.002);
      // Matched curls of turquoise veneer and little flecks of pearl.
      for (const s of sides) {
        for (const [u, v, r] of [
          [2.188, 0.32, 0.368],
          [2.108, -0.45, 0.247],
        ]) {
          for (let i = 0; i <= 32; i++) {
            const t = i / 32,
              a = t * 2.19 * PI;
            const x = u - cos(a) * r * (1 - 0.95 * t);
            const y = v + (v > 0 ? 1 : -1) * sin(a) * r * (1 - 0.95 * t);
            const w = r * (0.024 + 0.21 * sin(PI * t));
            const k = vertex(s * (x - w * cos(a)), y + Math.sign(v) * w * sin(a), 0.003, jade, 0.77);
            vertex(s * (x + w * cos(a)), y - Math.sign(v) * w * sin(a), 0.003, lagoon);
            if (i && s * v > 0) quad(k - 2, k - 1, k + 1, k);
            else if (i) quad(k - 2, k, k + 1, k - 1);
          }
        }
        star(cedar, s * 2.58, -0.11, 0.004, 0.168, 0.289);
        star(cream, s * 2.58, -0.11, 0.006, 0.087, 0.193);
        for (const [u, v] of [
          [2.13, 0.851],
          [2.39, -0.587],
          [2.784, 0.171],
        ])
          arc(jade, u * s, v, 0.003, 0, 0.048, 0, tau, 9);
      }
    },
    -half,
  );
  // Both sets of seats are walkable. The Expert starts on one of them.
  for (let z = 2; z < map.height; z++)
    for (let x = 0; x < map.width; x++) {
      const tile = map.tile(x, z);
      if (tile !== 0x226 && tile !== 0x234) continue;
      at(
        x,
        0,
        z,
        () => {
          panel(bark, 0, 0, -0.013, 0.844, 0.785, 0.032, 0.211);
          panel(straw, 0, 0, -0.008, 0.789, 0.729, 0.028, 0.183);
          panel(tile === 0x226 ? red : jade, 0, 0, -0.004, 0.724, 0.667, 0.026, 0.164);
          for (const u of sides)
            for (const v of sides)
              arc(tile === 0x226 ? plum : spruce, u * 0.176, v * 0.147, 0.012, 0, 0.033, 0, tau, 8);
          star(gold, 0, 0, 0.013, 0.079, 0.124);
        },
        -half,
      );
    }
  finish("The pass • compass rose and woven cushions");

  // Fronts of layered scenery. Every contour runs west to east. The
  // return folds down towards the backing to reveal the depth of the cut.
  function ridge(points, base, z, top, bottom, drop = 0) {
    for (const [i, [x, y]] of points.entries()) {
      const k = vertex(x, base, z, bottom, 0.76);
      vertex(x, y, z, top, 1.1);
      if (i) quad(k - 2, k, k + 1, k - 1);
    }
    if (!drop) return;
    for (const [i, [x, y]] of points.entries()) {
      const [u, v] = points[max(0, i - 1)],
        [a, b] = points[min(points.length - 1, i + 1)];
      const k = vertex(x, y, z, top, 1.08, v - b, a - u, 0);
      vertex(x, y, z - drop, bottom, 0.66, v - b, a - u, 0);
      if (i) quad(k - 2, k, k + 1, k - 1);
    }
  }
  function firTree(x, y, z, h, c) {
    line(bark, z, h * 0.091, [x, y], [x, y + 0.52 * h]);
    for (let j = 0; j < 3; j++) {
      const w = (0.297 - j * 0.05) * h,
        v = y + (0.16 + j * 0.201) * h,
        t = z + 0.006 * j;
      const tip = vertex(x, v + h * 0.451, t, j === 2 ? 0xbbe763 : c, 1.21);
      const fold = vertex(x, v - h * 0.055, t + h * 0.09, c, 1.23, 0.25, 0.22, 1);
      index.push(vertex(x - w, v, t, c, 0.56, -0.61, 0, 1), fold, tip);
      index.push(fold, vertex(x + w, v, t, c, 0.85, 0.61, 0, 1), tip);
    }
  }
  function shard(x, y, z, w, h, angle, c) {
    at(
      x,
      y,
      z,
      () => {
        const tip = vertex(0, h, 0.008, gleam);
        const foot = vertex(0, 0, 0, blue);
        let last;
        for (let i = 0; i <= 5; i++) {
          const a = (tau * i) / 5,
            u = cos(a),
            v = sin(a);
          const k = vertex(
            w * u,
            h * (0.623 + 0.067 * u),
            w * v,
            i % 2 ? c : mint,
            0.86 + 0.31 * u,
            u,
            0.18,
            v,
          );
          if (i) index.push(last, k, foot, last, tip, k);
          last = k;
        }
      },
      0,
      angle,
    );
  }

  // A hand-carved route board spanning the two 0x85 interactions at
  // (11,1) and (12,1). Pitch its upper edge away from the field lens.
  function relief() {
    panel(bark, 0, 0, -0.087, 3.411, 2.887, 0.215, 0.246);
    panel(cedar, 0, 0, 0.026, 3.344, 2.81, 0.096, 0.212);
    panel(brass, 0, 0, 0.072, 3.228, 2.713, 0.055, 0.17);
    panel(pine, 0, 0, 0.101, 3.155, 2.65, 0.052, 0.15);
    panel(0x8ee6e4, 0, 0, 0.123, 3.04, 2.501, 0.045, 0.114);
    for (const s of sides)
      for (const t of sides) oval(gold, 1.572 * s, 1.289 * t, 0.092, 0.041, 0.041, 0.034);
    // Faint sounding lines in the inlet and the high, misty ridge.
    ridge(
      [
        [-1.49, 0.719],
        [-1.18, 1.073],
        [-0.925, 0.866],
        [-0.634, 1.161],
        [-0.27, 0.788],
        [0.104, 1.136],
        [0.411, 0.836],
        [0.67, 1.019],
        [1.48, 0.462],
      ],
      -0.18,
      0.154,
      0x50abb5,
      spruce,
    );
    ridge(
      [
        [-1.49, -0.19],
        [-0.71, -0.17],
        [-0.159, 0.064],
        [0.625, 0.07],
        [1.49, -0.204],
      ],
      -1.194,
      0.163,
      lagoon,
      blue,
    );
    for (let i = 0; i < 26; i++) {
      const x = random() * 2.661 - 1.394,
        y = -0.91 + 0.523 * random();
      line(i % 3 ? cyan : spray, 0.173, 0.018, [x, y], [x + 0.069 + random() * 0.142, y]);
    }
    for (let i = 0; i < 3; i++) {
      const r = 0.771 + i * 0.168;
      at(-0.135, -0.674, 0.176, () => {
        for (let j = 0; j < 23; j++) {
          const a = (PI * j) / 22,
            u = r * cos(a),
            v = -0.345 * r * sin(a);
          const k = vertex(u, v, 0, i === 0 ? spray : lagoon);
          vertex(u, v - 0.023, 0, i === 0 ? mint : cyan);
          if (j) quad(k - 2, k, k + 1, k - 1);
        }
      });
    }
    // The upland path runs from the water to the dark mouth of Victory
    // Road. The red-roofed Center is on its eastern spur.
    const rock = [
      [-1.48, 0.215],
      [-1.338, 0.47],
      [-1.11, 0.564],
      [-0.833, 0.91],
      [-0.57, 0.752],
      [-0.236, 1.112],
      [0.012, 0.902],
      [0.175, 0.94],
      [0.448, 0.66],
      [0.658, 0.77],
      [0.909, 0.561],
      [1.276, 0.51],
      [1.481, 0.308],
    ];
    ridge(rock, -0.16, 0.199, 0x628274, 0x324564, 0.04);
    cut(snow, 0.208, [
      [-0.54, 0.781],
      [-0.236, 1.112],
      [0.012, 0.902],
      [-0.084, 0.841],
      [-0.188, 0.92],
      [-0.265, 0.812],
      [-0.352, 0.903],
    ]);
    ridge(
      [
        [-1.48, 0.224],
        [-1.103, 0.393],
        [-0.846, 0.339],
        [-0.632, 0.501],
        [-0.269, 0.547],
        [0.201, 0.455],
        [0.41, 0.505],
        [0.668, 0.331],
        [1.088, 0.366],
        [1.469, 0.211],
      ],
      -0.24,
      0.229,
      0x95cd43,
      fir,
      0.026,
    );
    const ledge = [
      [-1.451, -0.211],
      [-1.284, -0.308],
      [-1.176, -0.481],
      [-0.841, -0.422],
      [-0.739, -0.511],
      [-0.468, -0.466],
      [-0.28, -0.331],
      [0.085, -0.447],
      [0.32, -0.523],
      [0.581, -0.546],
      [0.722, -0.347],
      [1.18, -0.412],
      [1.41, -0.229],
    ];
    for (const [i, c] of [0x30576b, 0xb36c43, 0xf0a953, 0x4a893c, 0xaadc47].entries()) {
      const t = i * 0.076,
        depth = 0.252 + 0.025 * i;
      for (const [j, [x, y]] of ledge.entries()) {
        const k = vertex(x * (1 - t * 0.081), y + t, depth, c, 0.82 + 0.18 * sin(j * 4));
        vertex(
          x * (1 - t * 0.081),
          i === 4 ? 0.263 + 0.062 * cos(4 * x) : y + t + 0.125,
          depth,
          c,
          1.2,
          0,
          0.42,
          1,
        );
        if (j) quad(k - 2, k, k + 1, k - 1);
      }
    }
    for (const [x, y, h] of [
      [-1.197, 0.074, 0.54],
      [-0.945, 0.218, 0.427],
      [-0.748, 0.017, 0.421],
      [-1.006, -0.126, 0.412],
      [0.268, 0.161, 0.471],
      [0.477, 0.23, 0.316],
      [1.168, 0.086, 0.394],
      [1.27, -0.026, 0.339],
      [0.488, -0.149, 0.356],
    ])
      firTree(x, y, 0.361, h, x < 0 ? spruce : fir);
    // Arch and keystones.
    const entry = -0.223;
    panel(ink, entry, 0.441, 0.298, 0.313, 0.321, 0.081, 0.154);
    arc(cream, entry, 0.461, 0.348, 0.16, 0.222, 0, PI, 14);
    for (const s of sides) panel(cedar, entry + s * 0.191, 0.373, 0.339, 0.069, 0.181, 0.056);
    panel(gold, entry, 0.65, 0.365, 0.087, 0.102, 0.049);
    const trail = [
      [-0.189, -0.132],
      [-0.318, -0.033],
      [-0.099, 0.096],
      [-0.355, 0.18],
      [entry, 0.324],
    ];
    for (const [c, w, depth] of [
      [wood, 0.074, 0.371],
      [sun, 0.04, 0.378],
    ]) {
      line(c, depth, w, ...trail);
      line(c, depth, w, trail[1], [0.354, -0.027], [0.841, 0.024]);
    }
    for (const [x, y] of [trail[2], trail[4], [0.25, -0.024]]) {
      arc(bark, x, y, 0.39, 0, 0.063, 0, tau, 12);
      arc(gold, x, y, 0.395, 0, 0.04, 0, tau, 12);
    }
    panel(cream, 0.837, 0.171, 0.39, 0.423, 0.274, 0.119);
    panel(spruce, 0.837, 0.115, 0.454, 0.142, 0.165, 0.042);
    panel(cherry, 0.837, 0.309, 0.411, 0.542, 0.154, 0.186, 0.073);
    arc(snow, 0.837, 0.311, 0.516, 0, 0.075, 0, tau, 14);
    arc(red, 0.837, 0.311, 0.521, 0, 0.039, 0, tau, 10);
    line(bark, 0.391, 0.029, [0.839, 0.35], [0.839, 0.739]);
    cut(red, 0.402, [
      [0.839, 0.52],
      [1.126, 0.626],
      [0.839, 0.732],
    ]);
    // The rock lip rolls out into five fluted ribbons of falling water.
    for (let i = 0; i < 5; i++) {
      const rows = [
        [-0.097, 0.372],
        [-0.142, 0.421],
        [-0.295, 0.44],
        [-0.566, 0.452],
        [-0.746, 0.507],
      ];
      const shade = [pool, cyan, 0x35abec, cyan, pool][i];
      for (const [j, [y, z]] of rows.entries()) {
        const w = [0.095, 0.103, 0.098, 0.114, 0.139][j],
          x = -0.157 + (i - 2) * w;
        const c = [mint, gleam, shade, shade, spray][j];
        for (let u = -1; u <= 1; u++) {
          const k = vertex(x + 0.5 * u * w, y, z + (u ? 0 : 0.017), c, u ? 0.79 : 1.31, u * 0.26, 0.29, 1);
          if (j && u > -1) quad(k - 1, k, k - 3, k - 4);
        }
      }
    }
    for (const s of sides) {
      for (const [i, h] of [0.427, 0.629, 0.324].entries())
        shard(-0.16 + s * (0.398 + 0.149 * i), -0.718, 0.399, 0.112, h, -s * (0.088 + 0.207 * i), cyan);
      star(gleam, -0.16 + s * 0.674, -0.14, 0.501, 0.064, 0.137);
    }
    for (let j = 0; j < 13; j++) {
      const r = 0.051 + random() * 0.077;
      oval(
        j % 3 ? spray : gleam,
        -0.706 + j * 0.091,
        -0.743 + 0.103 * random(),
        0.524,
        r * 1.24,
        r,
        r * 0.44,
      );
    }
    for (let j = 0; j < 9; j++) {
      const x = -0.151 + (j % 2 ? 0.43 : -0.434) * random();
      star(gleam, x, -0.279 - 0.401 * random(), 0.551, 0.018, 0.049);
    }
    arc(pine, 1.161, 0.916, 0.18, 0, 0.219);
    arc(brass, 1.161, 0.916, 0.186, 0.178, 0.211);
    star(cream, 1.161, 0.916, 0.192, 0.144, 0.175);
    cut(red, 0.196, [
      [1.111, 0.916],
      [1.161, 1.095],
      [1.211, 0.916],
    ]);
  }
  at(11.814, 2.04, 0.65, relief, -0.272);
  finish("Crystal Falls • raised route to Victory Road");

  // Each blade bends over the rim. Split the upper face along the vein
  // so light catches the fold even on the small flowering sprays.
  function leaves(x, y, z, r, flowers = 0) {
    const phase = random() * tau;
    for (let i = 0; i < 16; i++) {
      const t = i / 16,
        a = phase + i * 2.4;
      const len = r * (0.84 + 0.34 * random() - 0.45 * t),
        height = r * (t * 1.21 - 0.424);
      const w = (0.14 + 0.112 * random()) * r;
      const c = pick(t < 0.43 ? [spruce, fir, 0x4c9a41] : [0x5cb244, 0x85ce38, 0xb1da43]);
      const u = sin(a),
        v = cos(a);
      for (let j = 0; j < 5; j++) {
        const f = j / 4,
          lift = 1.86 * r * f * (1 - f);
        const slope = (height + 1.86 * r * (1 - 2 * f)) / len;
        for (let s = -1; s <= 1; s++) {
          const width = w * (0.07 + sin(f * PI)),
            across = s * width;
          const k = vertex(
            x + u * len * f + v * across,
            y + height * f + lift + (s ? 0 : width * 0.51),
            z + v * len * f - u * across,
            c,
            0.39 + 0.745 * f + (s ? 0 : 0.27),
            -u * slope + v * s * 0.5,
            1,
            -v * slope - u * s * 0.5,
          );
          if (j && s > -1) quad(k - 4, k - 1, k, k - 3);
        }
      }
    }
    for (let i = 0; i < flowers; i++) {
      const a = phase + i * 2.4,
        h = r * (0.153 + random() * 0.084);
      const c = [peach, 0xff5471, snow][i % 3];
      at(
        x + r * 0.49 * sin(a),
        y + r * (0.57 + 0.113 * i),
        z + r * 0.336 * cos(a),
        () => {
          for (let j = 0; j < 5; j++) {
            const t = (j * tau) / 5,
              u = cos(t),
              v = sin(t);
            const center = vertex(h * 0.54 * u, h * 0.54 * v, 0.13 * h, c, 1.27);
            for (let m = 0; m < 6; m++) {
              const b = t + (m * tau) / 6;
              const k = vertex(
                h * (0.605 * u + 0.524 * cos(b)),
                h * (0.605 * v + 0.524 * sin(b)),
                h * (0.233 + 0.19 * cos(b - t)),
                c,
                1.13 + 0.21 * cos(b - t),
              );
              index.push(center, k, m === 5 ? center + 1 : k + 1);
            }
          }
          oval(gold, 0, 0, 0.29 * h, 0.39 * h, 0.39 * h, 0.39 * h, 6);
        },
        -0.63,
        a,
      );
    }
  }
  function lantern(x, y, z, r) {
    oval(sun, x, y, z, r, r * 1.22, r, 12);
    for (const s of sides) {
      slab(bark, x, y + s * r * 1.06, z, 1.464 * r, 0.089, 1.464 * r, 0.7 * r);
      slab(brass, x, y + s * r * 0.914, z, 1.611 * r, 0.038, 1.611 * r, 0.73 * r);
    }
    for (let i = 0; i < 6; i++) {
      const a = (i * tau) / 6;
      oval(maple, x + r * 0.884 * cos(a), y, z + r * 0.884 * sin(a), 0.025, r, 0.025, 6);
    }
    oval(cream, x - 0.268 * r, y + 0.321 * r, z + 0.94 * r, 0.203 * r, 0.305 * r, 0.053 * r);
  }
  function lodge() {
    slab(wood, mid, 1.64, -0.122, 14.885, 3.36, 0.742, 0.314);
    for (const [c, y, h, z, d] of [
      [bark, 0.132, 0.278, 0.268, 0.214],
      [cedar, 0.44, 0.398, 0.252, 0.133],
      [maple, 0.671, 0.088, 0.283, 0.179],
      [cream, 1.958, 2.456, 0.207, 0.101],
      [bark, 3.272, 0.488, 0.267, 0.217],
      [brass, 3.482, 0.095, 0.294, 0.399],
    ])
      slab(c, mid, y, z, 14.492, h, d);
    for (const x of [-0.47, 3.547, 9.646, 13.586]) {
      const outer = x < 0 || x > 13,
        z = outer ? 0.449 : 0.327;
      slab(bark, x, 1.787, z, 0.368, 3.594, 0.621, 0.126);
      panel(cedar, x, 1.775, z + 0.314, 0.29, 3.427, 0.071);
      for (const s of sides) panel(maple, x + 0.092 * s, 1.762, z + 0.36, 0.023, 2.798, 0.026);
      for (const y of [0.25, 2.871, 3.254]) {
        slab(wood, x, y, z, 0.449, 0.21, 0.677, 0.073);
        slab(brass, x, y + 0.049, z, 0.462, 0.065, 0.699, 0.073);
      }
    }
    // Stop the inner ends under the rolled canopy corners. Keep the
    // outer ends fixed under the existing flower beds.
    for (const [x, trim] of [
      [1.27, 0.398],
      [11.765, 0.07],
    ]) {
      for (const [c, y, w, d, h] of [
        [bark, 3.446, 4.552, 1.038, 0.195],
        [maple, 3.574, 4.622, 1.141, 0.102],
        [spruce, 3.711, 4.652, 1.202, 0.202],
        [jade, 3.794, 4.606, 1.142, 0.113],
      ])
        slab(c, x, y, 0.121, w - trim, h, d, 0.319);
      const pitch = 0.462 - trim / 9;
      for (let i = -4; i <= 4; i++) {
        slab(spruce, x + pitch * i, 3.864, 0.043, pitch - 0.039, 0.099, 0.925, 0.126);
        slab(fir, x + pitch * i, 3.913, -0.092, pitch - 0.039, 0.067, 0.575, 0.134);
      }
    }
    // Mounds of cliff flowers spill over the ends of the eaves.
    for (const side of sides) {
      const x = mid + side * 7.015;
      for (let i = 0; i < 6; i++) {
        leaves(x - side * i * 0.338, 3.91, 0.219 + 0.142 * cos(i * 3.6), 0.547 - 0.031 * i, 3 - (i % 3));
        if (i < 3) leaves(x - side * i * 0.245, 3.658 - i * 0.241, 0.764, 0.375, 2);
      }
    }
    // Trail leaflet pockets below the relief. The PC occupies the west end.
    for (const [x, c] of [
      [11.37, jade],
      [12.18, cherry],
    ]) {
      panel(wood, x, 0.367, 0.874, 0.726, 0.561, 0.417, 0.092);
      for (let i = -1; i <= 1; i++) {
        at(
          x + 0.169 * i,
          0.61,
          1.108 - 0.04 * i,
          () => {
            panel(i ? straw : cream, 0, 0, 0, 0.224, 0.411, 0.046);
            panel(i ? fir : c, 0, 0.125, 0.028, 0.173, 0.073, 0.017);
          },
          -0.26,
          -0.139 * i,
        );
      }
      panel(c, x, 0.374, 1.214, 0.722, 0.452, 0.131, 0.098);
      panel(brass, x, 0.551, 1.286, 0.702, 0.045, 0.025);
      star(cream, x, 0.356, 1.289, 0.076, 0.107);
    }
    slab(spruce, 13.069, 0.228, 1.016, 0.599, 0.47, 0.626, 0.26);
    slab(brass, 13.069, 0.458, 1.016, 0.676, 0.113, 0.674, 0.28);
    leaves(13.069, 0.512, 1.016, 0.469, 3);
    finish("Highland lodge • cedar, enamel tiles and alpine flowers");
  }
  lodge();

  // A deep west window over the guidebooks. The river catches the same
  // apricot light as the high clouds and disappears between the ridges.
  at(1.51, 2.181, 0.511, () => {
    panel(bark, 0, 0, -0.098, 3.734, 2.508, 0.307, 0.504);
    panel(maple, 0, 0, 0.053, 3.636, 2.411, 0.114, 0.456);
    panel(cream, 0, 0, 0.121, 3.521, 2.292, 0.076, 0.398);
    panel(0x63c4d5, 0, 0, 0.16, 3.408, 2.181, 0.053, 0.354);
    ridge(
      [
        [-1.678, 0.76],
        [-1.446, 1.027],
        [1.446, 1.027],
        [1.678, 0.76],
      ],
      -0.724,
      0.192,
      0x53bcdf,
      0xffbc66,
    );
    arc(0xffeb87, -0.551, 0.466, 0.206, 0, 0.415);
    arc(sun, -0.551, 0.466, 0.211, 0, 0.339);
    for (const [x, y, w] of [
      [-1.177, 0.536, 0.472],
      [0.07, 0.712, 0.369],
      [0.855, 0.511, 0.563],
    ]) {
      oval(cream, x, y, 0.226, w, 0.047, 0.014);
      oval(snow, x + 0.23 * w, y + 0.049, 0.23, w * 0.39, 0.075, 0.021);
    }
    ridge(
      [
        [-1.696, 0.473],
        [-1.368, 0.203],
        [-1.019, 0.385],
        [-0.643, 0.098],
        [-0.136, 0.351],
        [0.069, 0.172],
        [0.606, 0.669],
        [1.009, 0.337],
        [1.187, 0.497],
        [1.704, 0.145],
      ],
      -0.633,
      0.247,
      0x659fb4,
      0x98cd9c,
    );
    cut(snow, 0.253, [
      [0.297, 0.384],
      [0.606, 0.669],
      [0.844, 0.474],
      [0.639, 0.502],
      [0.559, 0.392],
      [0.496, 0.46],
    ]);
    ridge(
      [
        [-1.699, 0.048],
        [-1.28, 0.345],
        [-1.034, 0.138],
        [-0.56, -0.188],
        [-0.229, -0.052],
        [0.179, 0.162],
        [0.382, 0.152],
        [1.153, 0.337],
        [1.345, 0.087],
        [1.696, 0.213],
      ],
      -0.811,
      0.28,
      fir,
      0x9fc547,
    );
    cut(spray, 0.304, [
      [-0.551, -0.171],
      [-0.332, -0.258],
      [-0.716, -0.336],
      [-0.129, -0.779],
      [0.581, -0.779],
      [-0.436, -0.349],
      [-0.176, -0.268],
    ]);
    for (let i = 0; i < 18; i++) {
      const x = -1.511 + 0.174 * i;
      const h = 0.221 + 0.349 * random() + 0.441 * abs(x);
      firTree(x, -0.702 - 0.43 * cos(x * 2), 0.319 + 0.003 * i, h, i % 3 ? spruce : fir);
    }
    for (const x of [-1.517, -0.998, 0.877, 1.498]) {
      panel(wood, x, 0, 0.424, 0.082, 2.119, 0.126);
      panel(straw, x, 0, 0.489, 0.045, 2.112, 0.032);
    }
    panel(straw, 0, 0.615, 0.445, 3.412, 0.06, 0.068);
    slab(cedar, 0.814, -0.822, 0.571, 2.243, 0.093, 0.639, 0.081);
    panel(brass, 0.825, -0.81, 0.887, 2.051, 0.033, 0.029);
    line(bark, 0.524, 0.024, [-1.264, 1.165], [-1.264, 0.456]);
    lantern(-1.264, 0.291, 0.543, 0.173);
  });
  finish("West window • morning above the channel");

  // The red brow rises over the nurse, half a tile east of the aisle.
  // Sweep the entire cornice profile along that curve, including the
  // underside of the overhang and the rolled gold reveal.
  function canopy() {
    panel(wood, mid, 1.762, 0.386, 5.994, 3.479, 0.271, 0.329);
    panel(maple, mid, 1.669, 0.541, 5.756, 3.311, 0.121, 0.274);
    panel(cream, mid, 1.442, 0.606, 5.477, 2.644, 0.073, 0.226);
    panel(plum, mid, 2.783, 0.681, 5.747, 1.453, 0.238, 0.527);
    panel(cherry, mid, 2.794, 0.819, 5.642, 1.328, 0.156, 0.492);
    panel(brass, mid, 2.791, 0.897, 5.114, 0.941, 0.082, 0.418);
    panel(pine, mid, 2.791, 0.958, 5.039, 0.857, 0.085, 0.384);
    const path = [
      [4.295, 2.74],
      [4.623, 2.74],
      [4.815, 2.886],
      [5.001, 2.521],
      [5.234, 3.072],
      [5.464, 2.609],
      [5.62, 2.82],
      [5.734, 2.74],
      [7.953, 2.74],
      [8.08, 2.884],
      [8.227, 2.579],
      [8.404, 2.971],
      [8.552, 2.74],
      [8.742, 2.74],
    ];
    line(lagoon, 1.019, 0.088, ...path);
    line(spray, 1.023, 0.044, ...path);
    for (const [x, y] of path) arc(spray, x, y, 1.024, 0, 0.024, 0, tau, 8);
    for (const [x, y] of [path[0], path.at(-1)]) oval(sun, x, y, 1.044, 0.081, 0.081, 0.047);
    for (const x of [3.851, 9.179]) {
      slab(bark, x, 1.73, 0.796, 0.449, 3.369, 0.753, 0.157);
      slab(cedar, x, 1.831, 0.987, 0.352, 2.888, 0.429, 0.146);
      for (const y of [1.083, 2.258, 3.173]) {
        slab(wood, x, y, 0.972, 0.459, 0.139, 0.521, 0.074);
        slab(gold, x, y + 0.053, 0.972, 0.471, 0.047, 0.54, 0.074);
      }
      line(bark, 1.274, 0.042, [x, 2.975], [x, 3.312]);
      lantern(x, 2.667, 1.295, 0.217);
    }
    const course = [
      // height, depth, normal on the section, glaze
      [0, -0.086, -1, 0, bark],
      [0, 1.228, -1, 0, wood],
      [0.057, 1.321, -0.42, 0.91, plum],
      [0.143, 1.336, 0, 1, brass],
      [0.192, 1.327, 0, 1, sun],
      [0.208, 1.263, 1, 0, cream],
      [0.243, 1.379, -0.44, 0.94, cherry],
      [0.37, 1.409, 0, 1, red],
      [0.436, 1.364, 0.7, 0.69, peach],
      [0.484, 1.243, 1, 0.12, red],
      [0.498, 1.174, 1, 0.18, peach],
      [0.48, 1.139, 0.66, -0.74, plum],
      [0.459, 1.09, 1, -0.16, cherry],
      // A chased ridge across the sloping lid. Vary the depth of the
      // summit along the sweep, keeping the stepped lips parallel.
      [0.48, 0.87, 1, 0.16, red, true],
      [0.536, 0.837, 0.52, 0.85, brass, true],
      [0.564, 0.791, 1, 0.17, gold, true],
      [0.543, 0.762, 0.52, -0.85, wood, true],
      [0.482, 0.744, 0.28, -0.96, plum, true],
      [0.479, 0.452, 1, 0, cherry],
      [0.537, 0.382, 1, 0.051, cherry],
      [0.565, 0.219, 0.87, 0.45, peach],
      [0.559, -0.12, 1, 0, red],
      [0.451, -0.249, 0, -1, cherry],
    ];
    const height = (x) =>
      3.242 + 0.544 * Math.exp(-(((x - nurse.x) / 1.232) ** 2)) + 0.167 * ((x - mid) / 3.13) ** 8;
    const peaks = [
      0, 0.09, -0.032, 0.153, -0.028, 0.062, -0.117, 0.086, -0.077, 0.116, -0.025, 0.075, -0.15, 0.074,
      -0.042, 0.083, -0.091, 0.042, 0,
    ];
    const count = course.length;
    for (let i = 0; i <= 48; i++) {
      const t = i / 24 - 1,
        x = mid + t * 3.143,
        y = height(x);
      const slope = (height(x + 0.01) - height(x - 0.01)) * 50;
      const corners = max(0, abs(t) - 0.91) ** 2 * 33;
      const first = position.length / 3;
      const ridge = (i / 48) * (peaks.length - 1),
        a = Math.floor(ridge);
      const offset = peaks[a] + ((peaks[a + 1] ?? 0) - peaks[a]) * (ridge - a);
      const glint = Math.exp(-(((x - 5.31) / 0.24) ** 2)) + Math.exp(-(((x - 8.12) / 0.17) ** 2));
      for (const [j, [h, depth, ny, nz, c, peak]] of course.entries()) {
        const z = peak ? depth + offset : depth;
        const light = j < 3 ? 0.74 : peak ? 0.9 + glint * 0.76 : 1;
        const k = vertex(
          x,
          y + h,
          z - corners * (z - 0.5),
          c,
          light,
          -slope * ny + t * corners * 3 * abs(nz),
          ny,
          nz,
        );
        const l = j === count - 1 ? first : k + 1;
        if (i) quad(k - count, k, l, l - count);
      }
      if (!i || i === 48) {
        const center = vertex(x, y + 0.266, 0.795, cherry, 0.77, t, 0, 0);
        for (let j = 0; j < count; j++) {
          const a = first + j,
            b = first + ((j + 1) % count);
          if (i) index.push(center, b, a);
          else index.push(center, a, b);
        }
      }
    }
    // A small compass boss at the high point, set into the gilt ridge.
    at(
      nurse.x,
      height(nurse.x) + 0.512,
      0.806,
      () => {
        for (const [r, z, c] of [
          [0.411, 0, wood],
          [0.378, 0.063, brass],
          [0.318, 0.096, pine],
        ])
          oval(c, 0, 0, z, r, r, 0.102, 16);
        const hub = vertex(0, 0, 0.261, cream);
        for (let i = 0; i < 16; i++) {
          const a = (i * PI) / 8,
            valley = i % 2;
          const r = valley ? 0.086 : i % 4 ? 0.204 : 0.303;
          const k = vertex(
            r * cos(a),
            r * sin(a),
            valley ? 0.183 : i % 4 ? 0.163 : 0.136,
            valley ? cedar : i % 4 ? brass : sun,
          );
          index.push(hub, k, i === 15 ? hub + 1 : k + 1);
        }
        oval(gleam, 0, 0, 0.248, 0.058, 0.058, 0.059);
      },
      -half,
    );
    // Shallow convex porcelain crest, tilted up toward the player.
    at(
      nurse.x,
      3.242,
      1.43,
      () => {
        for (const [r, z, c] of [
          [1.069, -0.054, plum],
          [0.995, 0.051, brass],
          [0.918, 0.143, cream],
          [0.816, 0.231, ink],
        ])
          oval(c, 0, 0, z, r, r, 0.288, 32);
        for (const s of sides) {
          const c = s > 0 ? red : snow;
          const center = vertex(0, 0, 0.636, c);
          for (let j = 1; j <= 5; j++) {
            const t = j / 5,
              r = t * 0.744,
              z = 0.636 - 0.224 * t ** 2;
            for (let i = 0; i <= 24; i++) {
              const a = PI * (i / 24 + (s > 0 ? 0 : 1)),
                u = cos(a),
                v = sin(a);
              const k = vertex(r * u, r * v, z, c, 1.13 - 0.29 * t, u * t * 0.6, v * t * 0.6, 1);
              if (i && j === 1) index.push(center, k - 1, k);
              if (i && j > 1) quad(k - 26, k - 1, k, k - 25);
            }
          }
        }
        for (let i = -12; i <= 12; i++) {
          const t = i / 12;
          const k = vertex(0.767 * t, -0.064, 0.648 - 0.227 * t * t, ink, 1, t * 0.59, 0, 1);
          vertex(0.767 * t, 0.064, 0.648 - 0.227 * t * t, ink, 1, t * 0.59, 0, 1);
          if (i > -12) quad(k - 2, k, k + 1, k - 1);
        }
        oval(ink, 0, 0, 0.638, 0.283, 0.283, 0.103, 20);
        oval(snow, 0, 0, 0.699, 0.186, 0.186, 0.087, 20);
        oval(straw, 0, 0, 0.756, 0.114, 0.114, 0.046, 14);
        at(-0.338, 0.411, 0.517, () => oval(0xffb085, 0, 0, 0, 0.142, 0.057, 0.032, 10), 0, 0.663);
      },
      -0.364,
    );
    finish("Ridgeline • enamel canopy and porcelain crest");
  }
  canopy();

  function beacon(x, z) {
    slab(wood, x, 1.008, z, 0.695, 0.123, 0.687, 0.32);
    slab(brass, x, 1.079, z, 0.596, 0.062, 0.593, 0.271);
    oval(cream, x, 1.296, z, 0.285, 0.268, 0.285, 14);
    slab(ink, x, 1.338, z, 0.618, 0.082, 0.618, 0.3);
    oval(red, x, 1.403, z, 0.308, 0.212, 0.308, 16);
    oval(ink, x, 1.348, z + 0.284, 0.112, 0.112, 0.054, 12);
    oval(snow, x, 1.348, z + 0.328, 0.065, 0.065, 0.024, 10);
    oval(peach, x - 0.143, 1.568, z + 0.103, 0.073, 0.025, 0.048);
  }
  function reception() {
    const z = nurse.z + 1;
    for (const x of [4, 9]) {
      slab(bark, x, 0.376, 1.919, 0.909, 0.768, 2.418, 0.215);
      slab(cherry, x, 0.578, 1.919, 0.949, 0.531, 2.392, 0.236);
      slab(brass, x, 0.834, 1.913, 0.97, 0.089, 2.477, 0.233);
      slab(cream, x, 0.91, 1.832, 0.962, 0.117, 2.29, 0.224);
      slab(jade, x, 1.121, 1.718, 0.511, 0.316, 0.523, 0.193);
      slab(brass, x, 1.26, 1.718, 0.552, 0.059, 0.559, 0.208);
      leaves(x, 1.294, 1.718, 0.403, 3);
    }
    for (const [c, y, w, h, d] of [
      [ink, 0.092, 5.697, 0.227, 0.716],
      [cedar, 0.186, 5.807, 0.12, 0.77],
      [brass, 0.246, 5.877, 0.057, 0.788],
      [plum, 0.493, 5.883, 0.461, 0.803],
      [cherry, 0.52, 5.916, 0.411, 0.827],
      [brass, 0.728, 5.951, 0.059, 0.864],
      [wood, 0.779, 5.969, 0.084, 0.884],
      [maple, 0.816, 6.011, 0.063, 0.928],
      [cream, 0.902, 6.031, 0.164, 0.988],
    ])
      slab(c, mid, y, z, w, h, d, 0.368);
    for (const x of [4.279, 5.334, 6.389, 7.444, 8.499]) {
      panel(plum, x + 0.111, 0.49, z + 0.414, 1.005, 0.367, 0.048, 0.176);
      panel(red, x + 0.111, 0.495, z + 0.441, 0.932, 0.292, 0.042, 0.144);
      for (const s of sides)
        line(brass, z + 0.466, 0.028, [x + 0.111 + s * 0.146, 0.494], [x + 0.111 + s * 0.357, 0.494]);
      star(cream, x + 0.111, 0.495, z + 0.471, 0.092, 0.117);
    }
    for (const x of [4, 9]) beacon(x, z);
    // Keep (7,2) open clear through to the treatment pad on tile 0x205.
    at(
      nurse.x,
      0.997,
      z + 0.024,
      () => {
        panel(spruce, 0, 0, 0, 1.091, 0.664, 0.051, 0.174);
        panel(mint, 0, 0, 0.026, 0.98, 0.582, 0.033, 0.129);
        panel(snow, 0, 0, 0.049, 0.874, 0.483, 0.026, 0.099);
        line(cherry, 0.065, 0.089, [-0.168, 0], [0.168, 0]);
        line(cherry, 0.067, 0.089, [0, -0.161], [0, 0.161]);
      },
      -half,
    );
    slab(bark, 6.14, 1.009, z, 0.366, 0.061, 0.366, 0.171);
    oval(brass, 6.14, 1.063, z, 0.157, 0.137, 0.157, 12);
    oval(wood, 6.14, 1.214, z, 0.056, 0.046, 0.056);
    // Folded face towels with narrow embroidered hems.
    at(
      5.177,
      0.99,
      z,
      () => {
        slab(cedar, 0, 0.019, 0, 0.832, 0.067, 0.606, 0.125);
        for (let i = 0; i < 3; i++) {
          const y = 0.102 + i * 0.103,
            u = 0.019 * cos(i * 2);
          slab(i === 1 ? mint : snow, u, y, 0, 0.731, 0.109, 0.478, 0.089);
          panel(i === 1 ? jade : straw, u, y, 0.239, 0.621, 0.021, 0.014);
        }
        for (const x of [-0.226, 0.219]) slab(jade, x, 0.364, 0, 0.042, 0.014, 0.443);
      },
      0,
      0,
      -0.119,
    );
    finish("Reception • service bell, towels and intake pad");
  }
  reception();

  // Tea and a half-unfolded hiking chart at the Expert's elbow.
  // Keep everything inside the four solid tiles, including the bedroll.
  function table() {
    for (const s of sides)
      for (const t of sides) {
        const x = 0.631 * s,
          z = 0.631 * t;
        slab(bark, x, 0.321, z, 0.197, 0.649, 0.197, 0.091);
        slab(brass, x, 0.089, z, 0.212, 0.069, 0.212, 0.097);
      }
    for (const [c, y, w, h] of [
      [wood, 0.524, 1.551, 0.182],
      [cedar, 0.613, 1.829, 0.117],
      [brass, 0.681, 1.854, 0.034],
      [maple, 0.718, 1.834, 0.069],
      [bark, 0.751, 1.713, 0.033],
      [spruce, 0.766, 1.674, 0.024],
    ])
      slab(c, 0, y, 0, w, h, w, 0.431);

    at(
      0.329,
      0.781,
      -0.383,
      () => {
        // Waxed canvas and a coiled sleeping mat with leather cinches.
        panel(bark, 0, 0.313, 0, 0.736, 0.62, 0.432, 0.186);
        panel(wood, 0, 0.347, 0.047, 0.743, 0.59, 0.404, 0.177);
        panel(cedar, 0, 0.468, 0.232, 0.744, 0.287, 0.131, 0.119);
        panel(maple, 0, 0.203, 0.246, 0.603, 0.239, 0.132, 0.087);
        at(
          0,
          0.656,
          0,
          () => {
            panel(lagoon, 0, 0, 0, 0.334, 0.334, 0.855, 0.166);
            for (const s of sides) {
              panel(spruce, 0, 0, 0.411 * s, 0.276, 0.276, 0.057, 0.136);
              panel(mint, 0, 0, 0.434 * s, 0.178, 0.178, 0.033, 0.086);
              panel(bark, 0, 0, s * 0.207, 0.356, 0.356, 0.069, 0.174);
            }
          },
          0,
          0,
          half,
        );
        for (const s of sides) {
          const x = s * 0.207;
          panel(bark, x, 0.434, 0.314, 0.069, 0.328, 0.046);
          panel(gold, x, 0.356, 0.344, 0.106, 0.091, 0.024);
          panel(wood, x, 0.358, 0.364, 0.061, 0.045, 0.022);
        }
        star(cream, 0, 0.474, 0.307, 0.069, 0.092);
      },
      0,
      0,
      -0.226,
    );

    at(
      -0.288,
      0.784,
      0.296,
      () => {
        for (let i = -1; i <= 1; i++) {
          const slope = i ? -0.151 : 0.151;
          at(
            i * 0.307,
            0,
            0.039,
            () => {
              panel(i ? straw : cream, 0, 0, 0, 0.312, 0.741, 0.014, 0.017);
              cut(i === 1 ? lagoon : 0x97c961, 0.011, [
                [-0.151, 0.12],
                [-0.067, 0.261],
                [0.119, 0.168],
                [0.151, -0.196],
                [0.02, -0.242],
                [-0.148, -0.139],
              ]);
              line(
                wood,
                0.016,
                0.022,
                [-0.154, -0.072 * i],
                [-0.08, 0.073],
                [0.021, -0.106],
                [0.154, 0.065 * i],
              );
              arc(red, -0.063, 0.077, 0.021, 0, 0.044, 0, tau, 10);
              for (let j = 0; j < 2; j++)
                line(
                  wood,
                  0.021,
                  0.014,
                  [-0.106, -0.275 - j * 0.039],
                  [0.106 - j * 0.083, -0.275 - j * 0.039],
                );
            },
            0,
            0,
            slope,
          );
        }
      },
      -half,
      -0.162,
    );
    at(
      -0.458,
      0.8,
      -0.386,
      () => {
        panel(brass, 0, 0, 0.01, 0.474, 0.474, 0.078, 0.23);
        compass(0.209, 0.054, true);
      },
      -half,
      0.409,
    );
    slab(cream, 0.484, 0.798, 0.404, 0.462, 0.049, 0.462, 0.22);
    oval(0xfcd99b, 0.634, 0.948, 0.404, 0.136, 0.099, 0.049, 10);
    slab(snow, 0.484, 0.937, 0.404, 0.301, 0.257, 0.301, 0.149);
    slab(wood, 0.484, 1.066, 0.404, 0.25, 0.023, 0.25, 0.121);
    oval(maple, 0.445, 1.081, 0.451, 0.034, 0.008, 0.016, 6);
  }
  at(11.5, 0, 6.5, table);
  finish("Trail table • chart, compass and overnight pack");
}
