// Petalburg, House2. The family is looking in on Wally's letter from Verdanturf.
export const name = "Wally’s House";
export const indoor = true;
export const actors = { 1: 2, 2: 4 };

export default function wallysHouse({ T, root, map, random }) {
  const { PI, sin, cos, abs, min, max, exp, hypot } = Math;
  const sides = [-1, 1],
    tau = PI * 2;
  const pick = (a) => a[Math.floor(random() * a.length)];
  const walnut = 0x663239,
    cherry = 0x9c4a2b,
    oak = 0xc77339,
    maple = 0xe7a251;
  const shadow = 0x362138,
    honey = 0xffbe53,
    brass = 0xd78131,
    vanilla = 0xffe6a4;
  const milk = 0xfff5d9,
    china = 0xd3ebe0,
    spruce = 0x174451,
    jade = 0x237475;
  const lagoon = 0x49afa0,
    celadon = 0x91d7ae,
    coral = 0xef5534,
    wine = 0x9d2c36;

  // Model at room scale. Keep the highlight on a turned edge and the cooler
  // bounce on the underside even after the packer discards the materials.
  const finish = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.79 });
  const point = new T.Vector3(),
    normal = new T.Vector3(),
    pigment = new T.Color();
  const pose = new T.Object3D(),
    matrix = new T.Matrix3();
  let positions = [],
    normals = [],
    colors = [],
    indices = [];
  function group(label) {
    const g = new T.BufferGeometry();
    for (const [k, a] of Object.entries({ position: positions, normal: normals, color: colors }))
      g.setAttribute(k, new T.Float32BufferAttribute(a, 3));
    g.setIndex(indices);
    const m = new T.Mesh(g, finish);
    m.name = label;
    m.castShadow = m.receiveShadow = true;
    root.add(m);
    positions = [];
    normals = [];
    colors = [];
    indices = [];
    return g;
  }
  // Reserve the last .14 of the blocked north row for the runner's shoulders
  // and pack when analog movement brings them flush against a cupboard.
  function wallUnit(label, inset) {
    group(label)
      .translate(0, 0, -0.4 - inset)
      .scale(1, 1, 0.878)
      .translate(0, 0, 0.4);
  }
  const tint = (c, k) => new T.Color(c).multiplyScalar(k);
  function vertex(x, y, z, nx, ny, nz, color, light = 1) {
    positions.push(x, y, z);
    normals.push(nx, ny, nz);
    pigment.set(color);
    const l = light * (0.89 + 0.12 * ny + 0.04 * nz) * (0.77 + 0.23 * min(1, max(0, y) * 2.4));
    colors.push(pigment.r * l, pigment.g * l, pigment.b * (0.14 + 0.86 * l));
  }
  function place(g, c, x, y, z, w = 1, h = 1, d = 1, yaw = 0, pitch = 0, roll = 0) {
    pose.position.set(x, y, z);
    pose.rotation.set(pitch, yaw, roll, "YXZ");
    pose.scale.set(w, h, d);
    pose.updateMatrix();
    matrix.getNormalMatrix(pose.matrix);
    const a = g.attributes,
      start = positions.length / 3;
    for (let i = 0; i < a.position.count; i++) {
      point.fromBufferAttribute(a.position, i).applyMatrix4(pose.matrix);
      normal.fromBufferAttribute(a.normal, i).applyNormalMatrix(matrix);
      vertex(
        point.x,
        point.y,
        point.z,
        normal.x,
        normal.y,
        normal.z,
        c,
        0.93 + 0.07 * Math.sign(a.position.getY(i)),
      );
    }
    for (const i of g.index.array) indices.push(start + i);
  }
  const cube = new T.BoxGeometry(),
    ball = new T.SphereGeometry(1, 10, 6);
  const bead = new T.SphereGeometry(1, 7, 4),
    tube = new T.CylinderGeometry(1, 1, 1, 12);
  const stud = new T.CylinderGeometry(1, 1, 1, 8);
  const box = (...p) => place(cube, ...p);
  const oval = (c, x, y, z, w, h, d, ...r) =>
    place(max(w, h, d) > 0.12 ? ball : bead, c, x, y, z, w, h, d, ...r);
  const disk = (c, x, y, z, r, h, pitch = 0) => place(r < 0.078 ? stud : tube, c, x, y, z, r, h, r, 0, pitch);
  function turn(c, x, y, z, profile, n = 14, pitch = 0) {
    const g = new T.LatheGeometry(
      profile.map(([r, h]) => new T.Vector2(r, h)),
      n,
    );
    place(g, c, x, y, z, 1, 1, 1, 0, pitch);
  }
  function curve(c, radius, points, steps = points.length * 2) {
    const path = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
    place(new T.TubeGeometry(path, steps, radius, 6), c, 0, 0, 0);
  }

  // Straight grain between softly eased corners. Index the shared corner
  // normals once, so every piece of joinery costs just 56 vertices.
  const blank = new T.BoxGeometry(1, 1, 1, 3, 3, 3);
  const corners = [],
    lookup = new Map(),
    ids = [];
  for (let i = 0; i < blank.attributes.position.count; i++) {
    point.fromBufferAttribute(blank.attributes.position, i);
    const k = point.toArray().join(",");
    if (!lookup.has(k)) {
      lookup.set(k, corners.length);
      const signs = point.toArray().map(Math.sign);
      const n = new T.Vector3(...point.toArray().map((v) => (abs(v) > 0.4 ? Math.sign(v) : 0))).normalize();
      corners.push([...signs, ...n.toArray()]);
    }
    ids.push(lookup.get(k));
  }
  const edgeIndices = Array.from(blank.index.array, (i) => ids[i]);
  function round(c, x, y, z, w, h, d, r = 0.035) {
    if (min(w, h, d) < 0.043) return box(c, x, y, z, w, h, d);
    const base = positions.length / 3;
    r = min(r, 0.47 * w, 0.47 * h, 0.47 * d);
    for (const [a, b, e, nx, ny, nz] of corners) {
      vertex(
        x + a * (w / 2 - r) + r * nx,
        y + b * (h / 2 - r) + r * ny,
        z + e * (d / 2 - r) + r * nz,
        nx,
        ny,
        nz,
        c,
        0.92 + 0.08 * b,
      );
    }
    for (const i of edgeIndices) indices.push(base + i);
  }

  // Continuous patches for wood, folded textiles and leaves. Increasing U
  // crosses increasing V toward the visible side.
  function sheet(cols, rows, sample, flat) {
    const v = [],
      ix = [],
      paint = [],
      base = positions.length / 3;
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++) {
        const [x, y, z, c, k] = sample(i / cols, j / rows, i, j);
        v.push(x, y, z);
        paint.push([c, k]);
        if (i && j) {
          const a = j * (cols + 1) + i,
            b = a - cols - 1;
          ix.push(b - 1, b, a, b - 1, a, a - 1);
        }
      }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(v, 3));
    g.setIndex(ix);
    if (!flat) g.computeVertexNormals();
    for (let i = 0; i < paint.length; i++) {
      if (flat) normal.set(...flat);
      else normal.fromBufferAttribute(g.attributes.normal, i);
      vertex(v[i * 3], v[i * 3 + 1], v[i * 3 + 2], normal.x, normal.y, normal.z, ...paint[i]);
    }
    for (const i of ix) indices.push(base + i);
  }

  const door = (map.warps[0].x + map.warps[1].x) / 2;
  const south = map.height - 0.5;
  // Contact occlusion under the cabinetry, table apron, upholstered backs
  // and pots. The bars of light from the little window drift west together.
  function daylight(x, z) {
    const u = x - 5 + 0.43 * (z - 0.42),
      v = z - 2.95;
    const panes =
      exp(-0.64 * u ** 2 - 0.45 * v ** 2) * (1 - 0.72 * exp(-26 * u * u)) * (1 - 0.52 * exp(-36 * v * v));
    const edge = min(x + 0.5, 10.5 - x, south - z, z - 0.35);
    const cupboard = max(0, z - 1.29);
    const table = hypot(max(0, abs(x - 5.5) - 0.79), max(0, abs(z - 4.5) - 0.71));
    const pot = hypot(min(abs(x), abs(x - 10)), z - 7);
    const falloff =
      (1 - 0.55 * exp(-max(0, edge) * 4)) *
      (1 - 0.71 * exp(-cupboard * 5)) *
      (1 - 0.61 * exp(-table * table * 6)) *
      (1 - 0.79 * exp(-max(0, pot - 0.25) * 7));
    return (0.89 + 0.23 * cos(0.74 * x - 3.6) * cos(z * 0.75 - 3.2) + 1.24 * panes) * falloff;
  }
  function floor() {
    // A shadowed surround hides the field's sky below the open dollhouse.
    sheet(
      16,
      16,
      (u, v) => {
        const x = (u - 0.5) * 54 + 5,
          z = (0.5 - v) * 54 + 4;
        const dist = hypot(max(0, abs(x - 5) - 5.8), max(0, abs(z - 4) - 3.75));
        return [x, -0.64, z, 0x354866, 0.58 + 0.72 * (1 - exp(-dist * 0.65))];
      },
      [0, 1, 0],
    );
    round(shadow, 5, -0.31, 3.82, 11.68, 0.55, 7.99, 0.19);
    round(cherry, 5, -0.18, 3.85, 11.57, 0.26, 7.88, 0.12);
    round(maple, 5, -0.19, 3.85, 11.61, 0.052, 7.89);
    box(walnut, 5, -0.063, 3.95, 11.25, 0.094, 7.35);
    for (let j = 0; j < 20; j++) {
      const z = south - (j + 0.5) * 0.36;
      for (let a = -0.5; a < 10.5;) {
        let b = a + 1.95 + random() * 2.08;
        if (b > 9.84) b = 10.5;
        const c = pick([0xf4b764, 0xe6a459, 0xedaf63, 0xf0ad5e, 0xecac60]);
        const size = Math.ceil((b - a) * 6);
        const knot = a + (b - a) * (0.18 + 0.64 * random());
        sheet(
          size + 2,
          6,
          (u, v, i, l) => {
            const x = i === 0 ? a : i === size + 2 ? b : a + 0.018 + ((b - a - 0.036) * (i - 1)) / size;
            const t = [0.18, 0.162, 0.084, 0, -0.084, -0.162, -0.18][l],
              w = z + t;
            const edge = !i || i === size + 2 || !l || l === 6;
            const ripple = sin(4 * x + sin(w * 16)) + 0.6 * cos(12 * x + w * 22);
            const grain =
              (0.996 + 0.031 * ripple + 0.07 * sin(w * 54 + x * 0.7)) * (edge ? 0.62 : l === 1 ? 1.13 : 1);
            return [x, edge ? -0.012 : 0, w, c, daylight(x, w) * grain];
          },
          [0, 1, 0],
        );
        // Tapered summer growth and elliptical knot rings, flush with the wood.
        if (random() < 0.15) {
          const radius = 0.065 + random() * 0.08;
          sheet(
            14,
            1,
            (u, v) => {
              const x = knot + cos(tau * u) * radius * (0.65 + 0.35 * v),
                w = z + sin(tau * u) * (0.021 + 0.016 * v);
              return [x, 0.0018, w, oak, daylight(x, w) * 1.09];
            },
            [0, 1, 0],
          );
        }
        for (let k = 0; k < 2; k++) {
          const length = (b - a) * (0.11 + 0.41 * random()),
            start = a + (b - a - length) * random();
          const t = (k - 0.5) * 0.113 + 0.084 * (random() - 0.5);
          sheet(
            4,
            1,
            (u, v) => {
              const x = start + u * length,
                w = z + t + 0.015 * sin(u * 5 + k) + (0.5 - v) * (0.003 + 0.016 * sin(u * PI));
              return [x, 0.0028, w, k === 1 ? 0xffc875 : 0xdc9650, daylight(x, w)];
            },
            [0, 1, 0],
          );
        }
        a = b;
      }
    }
    group("Window light on honey pine");
  }
  floor();

  function walls() {
    round(walnut, 5, 1.52, 0.105, 11.56, 3.21, 0.4, 0.08);
    sheet(
      64,
      16,
      (u, v) => {
        const x = 11 * u - 0.5,
          y = v * 3.04;
        const w = 0.74 + 0.53 * exp(-((x - 5) ** 2) * 0.45) - 0.22 * exp(-(3.04 - y) * 4);
        return [x, y, 0.32, 0xffdf9f, w];
      },
      [0, 0, 1],
    );
    box(spruce, 5, 0.54, 0.36, 11, 1.08, 0.07);
    for (let j = 0; j < 28; j++) {
      const x = -0.5 + ((j + 0.5) * 11) / 28;
      if (x > 2.28 && x < 6.75)
        round(pick([jade, 0x307e78, 0x2b7676]), x, 0.58, 0.402, 11 / 28 - 0.009, 0.94, 0.072);
    }
    for (const [y, z, c, w, h, d] of [
      [0.12, 0.435, walnut, 11, 0.24, 0.16],
      [0.255, 0.47, oak, 11, 0.052, 0.13],
      [1.058, 0.427, spruce, 11, 0.139, 0.15],
      [1.14, 0.45, maple, 11, 0.06, 0.17],
      [2.933, 0.4, cherry, 11.29, 0.14, 0.16],
      [3.04, 0.34, oak, 11.45, 0.115, 0.32],
      [3.14, 0.176, spruce, 11.66, 0.15, 0.7],
      [3.233, 0.174, jade, 11.7, 0.069, 0.73],
      [3.27, 0.407, maple, 11.69, 0.025, 0.048],
    ])
      round(c, 5, y, z, w, h, d);
    for (const s of sides) {
      const x = 5 + s * 5.604;
      round(spruce, x, 0.162, 3.94, 0.255, 0.55, 7.46, 0.066);
      round(0x327773, x, 0.344, 3.94, 0.279, 0.112, 7.51);
      round(oak, x, 0.472, 3.92, 0.32, 0.16, 7.56, 0.06);
      round(maple, x, 0.548, 3.92, 0.29, 0.062, 7.54);
      round(cherry, x, 1.65, 0.28, 0.34, 3.23, 0.45, 0.07);
      round(oak, x, 1.34, 0.625, 0.27, 1.94, 0.31);
      round(maple, x, 1.09, 0.894, 0.27, 1.18, 0.27);
      for (const z of [1.17, 4.37, 7.48]) {
        round(cherry, x, 0.313, z, 0.355, 0.785, 0.347);
        round(brass, x, 0.606, z, 0.366, 0.06, 0.356);
        round(maple, x, 0.73, z, 0.363, 0.119, 0.367);
        disk(honey, x, 0.798, z, 0.073, 0.022);
      }
      const a = s < 0 ? -0.53 : door + 1,
        b = s < 0 ? door - 1 : 10.53;
      round(spruce, (a + b) / 2, 0.045, 7.595, b - a, 0.214, 0.19);
      round(oak, (a + b) / 2, 0.149, 7.601, b - a, 0.09, 0.215);
      round(honey, (a + b) / 2, 0.194, 7.601, b - a, 0.023, 0.09);
    }
    group("Celadon wainscot and walnut cutaway");
  }
  walls();

  function window() {
    const glass = new T.Color(0x78d6fa),
      glow = new T.Color(0xfffacc);
    sheet(
      12,
      10,
      (u, v) => [4.12 + 1.76 * u, 1.17 + 1.56 * v, 0.371, glass.clone().lerp(glow, 1 - v * v), 1.47],
      [0, 0, 1],
    );
    for (let i = 0; i < 2; i++)
      sheet(
        30,
        1,
        (u, v) => {
          const x = 4.13 + u * 1.74,
            y = 1.93 - 0.27 * i + 0.13 * sin(x * 6 + i * 3) + 0.05 * cos(x * 11);
          return [x, 1.17 + (y - 1.17) * v, 0.382 + i * 0.021, i ? 0x8bd85e : 0x66c3b3, 1.08 + 0.4 * v];
        },
        [0, 0, 1],
      );
    for (let i = 0; i < 13; i++)
      oval(
        pick([0x4cae67, 0x81c949, 0x3ea676]),
        4.245 + i * 0.13,
        1.53 + 0.12 * cos(i * 2),
        0.411,
        0.102,
        0.17 + random() * 0.22,
        0.042,
      );
    for (const s of sides) {
      round(cherry, 5 + s * 0.912, 1.93, 0.409, 0.12, 1.81, 0.17);
      round(maple, 5, 1.93 + s * 0.82, 0.415, 1.96, 0.126, 0.176);
    }
    round(0xfff0b7, 5, 1.94, 0.46, 0.064, 1.55, 0.094);
    round(0xfff0b7, 5, 1.99, 0.46, 1.72, 0.068, 0.094);
    round(walnut, 5, 1.063, 0.602, 2.22, 0.124, 0.52);
    round(maple, 5, 1.146, 0.59, 2.28, 0.099, 0.569);
    // A cutting from the citrus by the door, in a small salt-glazed bottle.
    const x = 4.48,
      z = 0.693;
    turn(
      jade,
      x,
      1.194,
      z,
      [
        [0.088, 0],
        [0.122, 0.022],
        [0.14, 0.124],
        [0.126, 0.182],
        [0.057, 0.242],
        [0.056, 0.297],
        [0.066, 0.312],
        [0.042, 0.316],
        [0.039, 0.264],
      ],
      16,
    );
    disk(spruce, x, 1.468, z, 0.042, 0.008);
    turn(
      vanilla,
      x,
      1.47,
      z,
      [
        [0.06, 0],
        [0.06, 0.015],
      ],
      16,
    );
    curve(
      cherry,
      0.011,
      [
        [x, 1.48, z],
        [x + 0.018, 1.612, z],
        [x + 0.167, 1.79, z],
      ],
      5,
    );
    leaf(x + 0.016, 1.608, z, 3.06, 0.22, 0.092, 0.048, 0.064, jade);
    leaf(x + 0.068, 1.677, z, 6.17, 0.234, -0.044, 0.064, 0.076, 0x79aa43);
    leaf(x + 0.083, 1.69, z, 2.03, 0.124, 0.206, 0.035, 0.062, 0x47854d);
    for (let i = 0; i < 5; i++) {
      const a = (i * tau) / 5;
      oval(
        milk,
        x + 0.167 + 0.058 * sin(a),
        1.79 + 0.05 * cos(a),
        z + 0.026 - 0.026 * cos(a),
        0.04,
        0.057,
        0.032,
        0,
        -0.42,
        -a,
      );
    }
    oval(honey, x + 0.167, 1.79, z + 0.053, 0.038, 0.039, 0.031);
    curve(
      walnut,
      0.037,
      [
        [3.826, 2.836, 0.567],
        [6.174, 2.836, 0.567],
      ],
      2,
    );
    for (const s of sides) {
      oval(honey, 5 + s * 1.18, 2.836, 0.567, 0.079, 0.073, 0.073);
      for (let i = 0; i < 5; i++) disk(honey, 5 + s * (0.35 + 0.165 * i), 2.825, 0.567, 0.057, 0.041, PI / 2);
      // A broad flounce narrows into a bound waist at the tie, then fans
      // out again at the lower hem. The stripes follow the folds.
      function fold(u, v) {
        const t = s < 0 ? 1 - u : u;
        const flare = max(0, 1 - v / 0.35);
        const width = 0.169 + 0.27 * flare + 0.56 * max(0, (v - 0.35) / 0.65) ** 1.7;
        const pleat = cos(t * PI * 8 + v * 0.48);
        const x = 5 + s * (0.954 + 0.076 * v - (1 - t) * width + 0.033 * pleat * flare);
        const y = 1.198 + 1.594 * v + 0.031 * pleat * (1 - v) + 0.062 * t * (1 - v);
        const z = 0.581 + width * 0.109 + (0.026 + 0.05 * width) * pleat + 0.051 * sin(v * PI * 2) ** 2;
        return [x, y, z, t < 0.064 ? vanilla : 0xff7948, 0.86 + 0.23 * pleat + 0.17 * (1 - t)];
      }
      sheet(32, 17, fold);
      sheet(32, 1, (u, v) => {
        const [x, y, z] = fold(u, 0.058 + v * 0.024);
        return [x, y, z + 0.006, vanilla];
      });
      const x = 5 + s * 0.896;
      round(wine, x, 1.784, 0.637, 0.27, 0.128, 0.197);
      round(honey, x, 1.799, 0.661, 0.286, 0.073, 0.196);
      oval(vanilla, x - s * 0.065, 1.777, 0.765, 0.058, 0.054, 0.039);
      turn(
        brass,
        x - s * 0.065,
        1.584,
        0.763,
        [
          [0.06, 0],
          [0.039, 0.075],
          [0.014, 0.127],
          [0.019, 0.171],
        ],
        9,
      );
    }
    // Gathered scallops overlap the curtain rod.
    sheet(60, 6, (u, v) => {
      const fold = cos(tau * u * 15),
        swag = 0.106 * cos(tau * u * 3);
      return [
        3.982 + u * 2.036,
        2.618 + 0.198 * v + (1 - v) * swag,
        0.689 + 0.037 * fold + 0.046 * sin(v * PI),
        v < 0.24 ? vanilla : coral,
        0.95 + 0.17 * fold,
      ];
    });
    group("The garden through the apricot curtains");
  }
  window();

  // Painted keepsake to the left of the window. The child stands between
  // his parents. The same green and red appear on the table and fridge.
  function portrait() {
    const x = 3.22;
    round(walnut, x, 2.064, 0.37, 1.06, 1.007, 0.091);
    round(maple, x, 2.064, 0.413, 0.992, 0.946, 0.066);
    box(milk, x, 2.064, 0.448, 0.895, 0.85, 0.023);
    box(0x7aceda, x, 2.064, 0.464, 0.798, 0.754, 0.018);
    oval(0xffe488, x + 0.233, 2.299, 0.48, 0.086, 0.086, 0.015);
    for (const [dx, y, r, hair, shirt] of [
      [-0.19, 2.104, 0.149, 0x643738, 0xf9b45a],
      [0.18, 2.062, 0.14, 0x793b32, coral],
      [0, 1.939, 0.113, 0x46a541, milk],
    ]) {
      const z = dx ? 0.499 : 0.57;
      oval(shirt, x + dx, 1.84 - (dx ? 0 : 0.07), z, r * 1.34, dx ? 0.154 : 0.091, 0.02);
      oval(hair, x + dx, y + 0.03, z + 0.015, r * 1.085, r * 1.13, 0.031);
      oval(0xffbf85, x + dx, y - 0.015, z + 0.037, 0.89 * r, 0.91 * r, 0.023);
      for (const s of sides) {
        oval(hair, x + dx + s * r * 0.41, y + 0.076, z + 0.041, r * 0.61, r * 0.45, 0.03, 0, 0, -s * 0.22);
        oval(shadow, x + dx + s * r * 0.35, y - 0.021, z + 0.061, 0.013, 0.022, 0.012);
      }
    }
    for (const s of sides) box(honey, x + s * 0.45, 2.064, 0.464, 0.019, 0.82, 0.014);
    // An old clock and a little swinging brass weight over the drawers.
    round(cherry, 6.677, 2.098, 0.399, 0.39, 0.71, 0.14, 0.06);
    round(walnut, 6.677, 2.06, 0.461, 0.299, 0.54, 0.068);
    box(brass, 6.677, 2.074, 0.5, 0.023, 0.399, 0.02);
    oval(honey, 6.677, 1.921, 0.517, 0.087, 0.087, 0.029);
    for (const [r, z, c] of [
      [0.358, 0.468, walnut],
      [0.323, 0.523, brass],
      [0.286, 0.553, milk],
    ])
      disk(c, 6.677, 2.358, z, r, 0.072, PI / 2);
    for (let i = 0; i < 12; i++) {
      const t = (i * tau) / 12;
      box(
        cherry,
        6.677 + 0.242 * sin(t),
        2.358 + 0.242 * cos(t),
        0.597,
        0.021,
        i % 3 ? 0.031 : 0.062,
        0.016,
        0,
        0,
        -t,
      );
    }
    for (const [a, l] of [
      [0.87, 0.146],
      [-1.02, 0.206],
    ])
      box(spruce, 6.677 - (sin(a) * l) / 2, 2.358 + (cos(a) * l) / 2, 0.61, 0.032, l, 0.019, 0, 0, a);
    oval(coral, 6.677, 2.358, 0.626, 0.033, 0.033, 0.018);
    group("Family portrait and kitchen clock");
  }
  portrait();

  // Arch a blade from its petiole to the tip, with a lighter ridge and dark roots.
  function leaf(x, y, z, a, reach, rise, bow, width, c) {
    sheet(2, 5, (u, v) => {
      const t = u * 2 - 1,
        belly = sin(v * PI),
        across = t * (0.0035 + belly ** 0.73 * width);
      return [
        x + cos(a) * v * reach - sin(a) * across,
        y + v * rise + belly * (bow - abs(t) * width * 0.45),
        z + sin(a) * v * reach + cos(a) * across,
        c,
        (0.51 + 0.63 * v + 0.18 * belly) * (1 - 0.19 * abs(t)),
      ];
    });
  }
  function planter(x, y, z, r) {
    turn(
      china,
      x,
      y,
      z,
      [
        [0.26, 0],
        [0.73, 0],
        [0.76, 0.12],
        [0.91, 0.29],
        [0.985, 1.06],
        [0.93, 1.23],
        [0.82, 1.26],
      ].map(([a, b]) => [r * a, r * b]),
      16,
    );
    for (const [t, w, h, c] of [
      [0.12, 0.794, 0.107, jade],
      [0.927, 0.992, 0.102, lagoon],
      [1.064, 1, 0.053, brass],
      [1.219, 1.045, 0.179, jade],
      [1.309, 0.903, 0.03, shadow],
    ])
      disk(c, x, y + r * t, z, w * r, r * h);
  }
  function citrus(x, z) {
    planter(x, 0, z, 0.342);
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4;
      leaf(x, 0.456, z, a, 0.262, 0.07 + random() * 0.14, 0.093, 0.079, 0x408644);
    }
    curve(walnut, 0.065, [
      [x, 0.42, z],
      [x - 0.023, 0.74, z + 0.012],
      [x + 0.06, 0.92, z],
      [x, 1.14, z],
    ]);
    for (const s of sides)
      curve(cherry, 0.041, [
        [x, 0.733, z],
        [x + s * 0.16, 0.911, z + 0.027],
        [x + s * 0.219, 1.08, z],
      ]);
    oval(0x286b49, x, 1.139, z, 0.356, 0.302, 0.335);
    for (let j = 0; j < 5; j++)
      for (let k = 0; k < 9; k++) {
        const a = (k * tau) / 9 + j * 2.4 + random() * 0.3;
        const size = 0.4 + random() * 0.087 - 0.015 * (j - 1) ** 2;
        leaf(
          x,
          1.001 + 0.066 * j,
          z,
          a,
          size,
          -0.112 + 0.091 * j + random() * 0.062,
          0.131 + random() * 0.077,
          0.081 + random() * 0.051,
          pick(
            [
              [0x1a664d, 0x297446],
              [0x2c8e40, 0x419839],
              [0x509e33, 0x6da83b],
              [0x83b336, 0xa4c63e],
              [0xb3d350, 0x97d245],
            ][j],
          ),
        );
      }
    for (const a of [0.38, 1.72, 2.59, 4, 5.6]) {
      const u = x + 0.376 * cos(a),
        v = z + 0.376 * sin(a),
        y = 1.172 + 0.131 * sin(a * 3 + x);
      oval(0xff9423, u, y, v, 0.092, 0.094, 0.092);
      leaf(u, y + 0.087, v, a + 0.87, 0.12, 0.004, 0.04, 0.038, 0x70a032);
    }
  }
  // Keep the two corner crowns short and centred over the solid pots.
  citrus(-0.053, 7.048);
  citrus(10.053, 7.048);
  group("Two dwarf citrus trees").translate(0, 0, -7).scale(1, 0.901, 0.812).translate(0, 0, 7.068);

  function pull(x, y, z) {
    disk(walnut, x, y, z, 0.067, 0.035, PI / 2);
    oval(honey, x, y, z + 0.043, 0.057, 0.056, 0.049);
  }
  function panel(x, y, z, w, h) {
    round(oak, x, y, z, w, h, 0.069);
    round(cherry, x, y, z + 0.036, w - 0.093, h - 0.084, 0.032);
    round(0xd78940, x, y, z + 0.054, w - 0.146, h - 0.133, 0.032);
  }
  function books(x, y, z, n) {
    const dyes = [wine, 0x246371, 0x53a09c, maple, 0x965660, 0xe56538];
    for (let i = 0; i < n; i++) {
      const w = 0.059 + random() * 0.044,
        h = 0.227 + random() * 0.117;
      box(pick(dyes), x + w / 2, y + h / 2, z, w - 0.003, h, 0.211);
      box(vanilla, x + w / 2, y + 0.78 * h, z + 0.11, w - 0.014, 0.019, 0.018);
      x += w;
    }
  }
  function plate(x, y, z, r) {
    turn(
      milk,
      x,
      y,
      z,
      [
        [0.65, 0],
        [0.98, 0.169],
        [1, 0.225],
        [0.927, 0.26],
        [0.72, 0.123],
      ].map(([a, b]) => [a * r, b * r]),
      12,
    );
    disk(china, x, y + 0.061 * r, z, 0.736 * r, 0.124 * r);
  }
  function crockery(x, y, z) {
    turn(0x62bfc3, x, y, z, [
      [0.053, 0],
      [0.096, 0.022],
      [0.125, 0.129],
      [0.114, 0.196],
      [0.063, 0.241],
      [0.06, 0.297],
      [0.084, 0.319],
      [0.079, 0.342],
      [0.057, 0.342],
      [0.049, 0.284],
    ]);
    disk(vanilla, x, y + 0.134, z, 0.126, 0.053);
    disk(jade, x, y + 0.149, z, 0.127, 0.014);
    disk(spruce, x, y + 0.317, z, 0.057, 0.013);
  }
  function cupboard() {
    round(walnut, 0.509, 0.125, 0.892, 1.836, 0.24, 0.845, 0.059);
    round(cherry, 0.509, 0.42, 0.879, 1.941, 0.567, 0.909, 0.063);
    for (const x of [0.049, 0.969]) {
      panel(x, 0.422, 1.333, 0.899, 0.431);
      pull(x + (x < 0.5 ? 0.298 : -0.298), 0.419, 1.411);
    }
    round(maple, 0.509, 0.716, 0.889, 1.99, 0.106, 0.995);
    box(0x264257, 0.509, 1.345, 0.688, 1.84, 1.25, 0.432);
    for (const x of [-0.409, 0.509, 1.426]) {
      round(cherry, x, 1.361, 0.986, 0.111, 1.253, 0.782);
      round(oak, x, 1.361, 1.364, 0.084, 1.216, 0.077);
    }
    for (const y of [1.129, 1.547, 1.937]) {
      round(cherry, 0.509, y, 1.105, 1.84, 0.068, 0.471);
      box(maple, 0.509, y + 0.014, 1.333, 1.788, 0.02, 0.021);
    }
    // A tea service and a shelf of field guides behind blue-tinted glass.
    books(-0.317, 0.77, 1.144, 8);
    books(0.637, 1.581, 1.145, 7);
    for (let i = 0; i < 2; i++) {
      crockery(-0.16 + 0.337 * i, 1.163, 1.097);
      for (let j = 0; j < 4 - i; j++) plate(0.787 + 0.36 * i, 0.776 + 0.034 * j, 1.093, 0.164);
      disk(celadon, -0.159 + 0.342 * i, 1.746, 1.108, 0.151, 0.055, PI / 2);
      disk(china, -0.159 + 0.342 * i, 1.746, 1.144, 0.111, 0.028, PI / 2);
    }
    for (const x of [0.788, 1.156]) {
      round(jade, x, 1.304, 1.106, 0.227, 0.287, 0.231, 0.056);
      disk(brass, x, 1.449, 1.106, 0.119, 0.044);
      oval(vanilla, x, 1.301, 1.223, 0.063, 0.077, 0.014);
    }
    for (const x of [0.05, 0.966]) {
      for (const dx of [-0.201, -0.115, 0.204])
        box(
          0x8ac6d7,
          x + dx,
          dx < 0 ? 1.631 : 1.017,
          1.353,
          dx === -0.201 ? 0.047 : 0.018,
          0.324,
          0.009,
          0,
          0,
          -0.578,
        );
      for (const s of sides) box(brass, x + s * 0.366, 1.35, 1.365, 0.019, 1.115, 0.022);
    }
    round(walnut, 0.509, 1.994, 0.92, 1.962, 0.149, 0.905);
    round(maple, 0.509, 2.079, 0.92, 2.012, 0.105, 0.966);
    planter(-0.02, 2.131, 0.995, 0.155);
    for (let i = 0; i < 13; i++)
      leaf(
        -0.02,
        2.328,
        0.995,
        i * 2.4,
        0.178 + random() * 0.156,
        0.108 + 0.161 * sin(i),
        0.129,
        0.073,
        pick([0x45953f, 0x7fc73d, 0x297e4e]),
      );
    curve(0x48833b, 0.014, [
      [-0.04, 2.358, 1.044],
      [0.25, 2.286, 1.275],
      [0.334, 2.102, 1.44],
      [0.257, 1.757, 1.458],
    ]);
    for (let i = 0; i < 7; i++) {
      const t = i / 6;
      leaf(
        0.267 + 0.06 * sin(t * PI),
        2.245 - 0.474 * t,
        1.36 + 0.108 * sin(t * 2),
        i % 2 ? 0.29 : 2.827,
        0.149,
        -0.064,
        0.058,
        0.067,
        i % 2 ? 0x64aa33 : 0x98c337,
      );
    }
    // The family's well-thumbed field guides.
    for (let i = 0; i < 2; i++) {
      const y = 2.185 + i * 0.103,
        yaw = 0.19 - 0.331 * i;
      box(i ? wine : jade, 0.963, y, 1, 0.598, 0.103, 0.426, yaw);
      box(vanilla, 0.963, y, 1, 0.603, 0.064, 0.414, yaw);
    }
    // The porcelain companion to the hand-sewn dormouse, with a gilt foot.
    const x = 0.963;
    turn(
      spruce,
      x,
      2.339,
      1,
      [
        [0.132, 0],
        [0.152, 0.018],
        [0.156, 0.045],
        [0.107, 0.057],
      ],
      16,
    );
    disk(honey, x, 2.384, 1, 0.151, 0.012);
    curve(
      cherry,
      0.015,
      [
        [x - 0.068, 2.445, 0.98],
        [x - 0.209, 2.398, 0.926],
        [x - 0.243, 2.372, 1.068],
        [x - 0.167, 2.408, 1.127],
      ],
      11,
    );
    turn(
      cherry,
      x,
      2.381,
      1,
      [
        [0.121, 0],
        [0.15, 0.067],
        [0.158, 0.131],
        [0.139, 0.205],
        [0.084, 0.278],
      ],
      18,
    );
    oval(vanilla, x, 2.512, 1.085, 0.107, 0.117, 0.084);
    for (const d of sides) {
      oval(oak, x + d * 0.094, 2.418, 1.098, 0.069, 0.046, 0.079);
      oval(oak, x + d * 0.129, 2.536, 1.078, 0.044, 0.076, 0.05, 0, 0, -d * 0.48);
      oval(cherry, x + d * 0.126, 2.837, 0.987, 0.088, 0.101, 0.051);
      oval(0xffaf86, x + d * 0.126, 2.841, 1.014, 0.063, 0.072, 0.038);
    }
    turn(
      jade,
      x,
      2.585,
      1,
      [
        [0.13, 0],
        [0.152, 0.026],
        [0.137, 0.061],
        [0.106, 0.073],
      ],
      16,
    );
    oval(lagoon, x + 0.094, 2.561, 1.124, 0.041, 0.079, 0.021, 0, 0, 0.43);
    oval(honey, x + 0.082, 2.606, 1.144, 0.029, 0.029, 0.018);
    oval(maple, x, 2.74, 1, 0.181, 0.149, 0.161);
    for (const d of sides) {
      oval(milk, x + d * 0.036, 2.733, 1.128, 0.063, 0.047, 0.056);
      oval(shadow, x + d * 0.077, 2.786, 1.132, 0.022, 0.028, 0.021);
      oval(milk, x + d * 0.077 - 0.006, 2.797, 1.149, 0.008, 0.01, 0.008);
      oval(coral, x + d * 0.115, 2.745, 1.117, 0.023, 0.011, 0.011);
    }
    oval(walnut, x, 2.757, 1.18, 0.026, 0.019, 0.016);
    wallUnit("Glazed dresser, heirloom dishes and field guides", 0.073);
  }
  cupboard();

  function television() {
    round(spruce, 2.008, 0.341, 0.932, 0.849, 0.594, 0.734);
    box(shadow, 2.008, 0.415, 1.304, 0.731, 0.337, 0.021);
    books(1.698, 0.253, 1.222, 7);
    round(jade, 2.008, 0.628, 0.944, 0.905, 0.102, 0.872);
    round(0x303145, 2.008, 1.07, 0.929, 0.945, 0.843, 0.784, 0.128);
    round(0x5a5969, 2.008, 1.081, 1.305, 0.921, 0.785, 0.184, 0.075);
    round(shadow, 1.942, 1.127, 1.41, 0.727, 0.593, 0.082, 0.039);
    // Bow the smoked glass toward the room and paint a reflected sash.
    sheet(16, 12, (u, v) => {
      const a = u * 2 - 1,
        b = v * 2 - 1,
        corner = a ** 6 * b ** 6;
      const t = u - 0.48 * v;
      const k =
        (1.19 - 0.37 * b - 0.21 * a * a) *
        ((t > -0.267 && t < -0.171) || (t > -0.102 && t < -0.062) ? 1.84 : 1);
      return [
        1.94 + 0.33 * a * (1 - 0.088 * corner),
        1.125 + 0.266 * b * (1 - 0.119 * corner),
        1.457 + 0.055 * (1 - a * a) * (1 - b * b),
        0x335578,
        k,
      ];
    });
    for (const y of [1.066, 1.286]) {
      disk(shadow, 2.386, y, 1.408, 0.072, 0.056, PI / 2);
      disk(maple, 2.386, y, 1.442, 0.048, 0.021, PI / 2);
      box(walnut, 2.386, y, 1.458, 0.018, 0.072, 0.014, 0, 0, -0.52);
    }
    for (let i = 0; i < 6; i++) box(shadow, 2.126 + 0.049 * i, 0.772, 1.406, 0.023, 0.066, 0.023);
    oval(coral, 1.712, 0.766, 1.412, 0.026, 0.018, 0.014);
    oval(spruce, 2, 1.504, 0.932, 0.14, 0.082, 0.119);
    for (const s of sides) {
      const tip = [2 + s * 0.236, 1.861 + s * 0.062, 0.925];
      curve(shadow, 0.017, [[2, 1.524, 0.932], tip], 2);
      oval(brass, ...tip, 0.036, 0.036, 0.036);
    }
    wallUnit("The family television", 0.056);
  }
  television();

  // Tiles 20d and 20e below the plaster are solid all the way to row 2.
  // Continue the teal dado into an upholstered storage seat in this recess.
  // An open orchard notebook. Bow the leaves away from the binding and
  // sample the same curve for the painted sprig and the lines of notes.
  function notebook() {
    const page = (x, z) => [
      5.53 + x + 0.16 * z,
      0.832 + 0.042 * sin((PI * abs(x)) / 0.38),
      1.037 + z - 0.16 * x,
    ];
    box(wine, 5.53, 0.775, 1.037, 0.8, 0.04, 0.537, 0.159);
    sheet(24, 2, (u, v) => [...page(0.736 * (u - 0.5), 0.233 - 0.466 * v), milk, 0.94 + 0.1 * sin(PI * u)]);
    for (const s of sides) {
      // Carry the curved profile down to the leather cover on all four edges.
      for (const end of [true, false])
        sheet(end ? 24 : 1, 2, (u, v) => {
          const [x, y, z] = end
            ? page(s * 0.736 * (u - 0.5), s * 0.233)
            : page(s * 0.368, s * 0.466 * (0.5 - u));
          return [x, 0.794 + v * (y - 0.794), z, v === 0.5 ? 0xeac483 : vanilla, 1];
        });
    }
    curve(
      wine,
      0.026,
      [page(0, -0.264), page(0, 0.264)].map(([x, y, z]) => [x, y - 0.041, z]),
      2,
    );
    function ink(c, x, z, w, d, lean = 0) {
      sheet(6, 2, (u, v) => {
        const dx = w * (u - 0.5),
          dz = d * (0.5 - v) * (1 - 0.95 * (2 * u - 1) ** 2);
        const [a, b, h] = page(x + dx, z + dz + lean * dx);
        return [a, b + 0.004, h, c, 1];
      });
    }
    ink(cherry, -0.205, 0.002, 0.174, 0.016, -1.58);
    ink(jade, -0.248, -0.091, 0.135, 0.076, 0.42);
    ink(0x76a54b, -0.145, 0.039, 0.128, 0.067, -0.42);
    ink(0xe67831, -0.155, -0.087, 0.112, 0.117);
    ink(oak, 0.19, -0.139, 0.227, 0.031);
    for (let i = 0; i < 4; i++) ink(spruce, 0.18, -0.055 + 0.05 * i, i === 3 ? 0.144 : 0.24, 0.012);
    // Ribbon caught in the spine and falling across the seat piping.
    sheet(1, 6, (u, v, i, j) => {
      const [y, z] = [
        [0.83, 1.155],
        [0.844, 1.28],
        [0.815, 1.318],
        [0.77, 1.346],
        [0.728, 1.373],
        [0.654, 1.382],
        [0.605, 1.384],
      ][j];
      return [5.526 + 0.046 * (1 - u) + 0.062 * v, y, z, coral, 1];
    });
  }

  function windowSeat() {
    round(walnut, 4.5, 0.094, 0.838, 3.732, 0.165, 0.83);
    round(spruce, 4.5, 0.301, 0.854, 3.824, 0.379, 0.912, 0.052);
    for (const x of [3.252, 4.5, 5.748]) {
      round(jade, x, 0.314, 1.296, 1.195, 0.273, 0.075);
      round(0x398d84, x, 0.314, 1.34, 1.037, 0.187, 0.04);
      for (const s of sides) disk(honey, x + s * 0.102, 0.361, 1.365, 0.038, 0.023, PI / 2);
      curve(
        brass,
        0.017,
        [
          [x - 0.102, 0.361, 1.37],
          [x - 0.076, 0.302, 1.414],
          [x + 0.076, 0.302, 1.414],
          [x + 0.102, 0.361, 1.37],
        ],
        8,
      );
    }
    round(maple, 4.5, 0.518, 0.874, 3.885, 0.095, 1.002);
    round(jade, 4.5, 0.606, 0.884, 3.809, 0.129, 0.961, 0.063);
    sheet(56, 12, (u, v) => {
      const x = 4.5 + 3.76 * (u - 0.5),
        z = 0.887 + 0.937 * (0.5 - v);
      const welt = min(4 * u, 4 - 4 * u, v, 1 - v);
      const roll = min(1, welt * 5);
      const tuft = (0.5 + 0.25 * cos(tau * (u * 7 - 0.5)) + 0.25 * cos(tau * (v * 2 - 0.5))) ** 9;
      const y = 0.622 + 0.139 * Math.sqrt(roll * (2 - roll)) - 0.034 * tuft * roll;
      return [
        x,
        y,
        z,
        welt < 0.055 ? vanilla : 0x77c8ab,
        (0.78 + 0.36 * roll - 0.29 * tuft) *
          (1 - 0.5 * exp(-9 * (x - 3.146) ** 2) - 0.19 * exp(-7 * (z - 0.449))),
      ];
    });
    for (let i = 0; i < 7; i++)
      for (const z of [0.653, 1.121]) oval(jade, 4.5 + ((i - 3) * 3.76) / 7, 0.733, z, 0.028, 0.014, 0.028);
    const x = 3.161;
    oval(0xf0623d, x, 0.893, 0.788, 0.383, 0.274, 0.192, -0.34, -0.409, -0.176);
    oval(honey, x - 0.071, 0.879, 0.979, 0.054, 0.045, 0.029, -0.34, -0.409);
    for (const s of sides)
      oval(
        0xffac4a,
        x + s * 0.264,
        0.872 - 0.048 * s,
        0.809 + s * 0.095,
        0.042,
        0.213,
        0.164,
        -0.34,
        -0.409,
        -0.176,
      );
    notebook();
    wallUnit("Tufted seat in the window recess", 0.05);
  }
  windowSeat();

  function refrigerator() {
    const x = 9.979;
    round(spruce, x, 0.135, 0.877, 0.855, 0.212, 0.849);
    round(0x84bdb1, x, 1.166, 0.819, 0.966, 2.103, 0.944, 0.15);
    round(spruce, x, 1.169, 1.239, 0.934, 1.97, 0.111);
    // Enamel doors, separate gaskets, curved nickel handles and hinges.
    for (const [y, h, grip] of [
      [0.84, 1.34, 1.13],
      [1.88, 0.684, 1.837],
    ]) {
      round(china, x, y, 1.327, 0.956, h, 0.234, 0.109);
      for (const s of sides) {
        round(jade, x + 0.451, y + s * (h / 2 - 0.112), 1.297, 0.052, 0.111, 0.15);
        disk(spruce, x - 0.346, grip + 0.12 * s, 1.439, 0.046, 0.038, PI / 2);
      }
      curve(0x689699, 0.027, [
        [x - 0.346, grip - 0.12, 1.444],
        [x - 0.346, grip - 0.086, 1.49],
        [x - 0.346, grip + 0.094, 1.49],
        [x - 0.346, grip + 0.12, 1.444],
      ]);
    }
    oval(jade, x + 0.207, 2.003, 1.446, 0.118, 0.042, 0.016);
    box(vanilla, x + 0.209, 2.005, 1.465, 0.128, 0.015, 0.013);
    // The fridge drawing is held up by a berry magnet.
    box(milk, x + 0.055, 1.049, 1.451, 0.392, 0.536, 0.012, 0, 0, -0.088);
    oval(0x65b846, x + 0.072, 0.909, 1.46, 0.159, 0.058, 0.007);
    box(maple, x + 0.049, 1.019, 1.467, 0.154, 0.159, 0.012);
    for (const s of sides)
      box(coral, x + 0.049 + s * 0.061, 1.119, 1.48, 0.17, 0.044, 0.01, 0, 0, -s * 0.636);
    box(jade, x + 0.048, 0.973, 1.476, 0.051, 0.087, 0.012);
    disk(honey, x + 0.176, 1.194, 1.471, 0.045, 0.016, PI / 2);
    oval(coral, x - 0.014, 1.297, 1.473, 0.054, 0.053, 0.026);
    oval(jade, x + 0.022, 1.353, 1.47, 0.045, 0.02, 0.012, 0, 0, 0.36);
    disk(lagoon, x + 0.234, 1.719, 1.459, 0.056, 0.026, PI / 2);
    wallUnit("Sea-glass enamel fridge and a drawing", 0.05);
  }
  refrigerator();

  function kitchen() {
    round(walnut, 8, 0.117, 0.864, 2.803, 0.231, 0.824);
    round(cherry, 8, 0.487, 0.874, 2.914, 0.712, 0.908, 0.058);
    for (let i = 0; i < 3; i++) {
      const y = 0.318 + 0.25 * i;
      panel(7.026, y, 1.338, 0.869, 0.223);
      pull(7.026, y, 1.414);
    }
    for (const s of sides) {
      panel(8.002 + 0.231 * s, 0.473, 1.345, 0.435, 0.573);
      pull(8.002 + 0.106 * s, 0.623, 1.415);
    }
    panel(8.975, 0.399, 1.34, 0.911, 0.405);
    panel(8.975, 0.779, 1.334, 0.911, 0.296);
    curve(walnut, 0.029, [
      [8.78, 0.781, 1.391],
      [8.81, 0.781, 1.444],
      [9.14, 0.781, 1.444],
      [9.17, 0.781, 1.391],
    ]);
    round(0xf6cf8e, 7.009, 1.012, 0.901, 0.959, 0.127, 1.038);
    round(china, 8.991, 1.012, 0.901, 1.013, 0.127, 1.038);
    // An open basin with a real lip. The front apron wraps under the sink.
    round(china, 8, 0.921, 1.326, 1.031, 0.322, 0.199, 0.071);
    round(0x457689, 8, 0.844, 0.925, 1, 0.154, 0.755, 0.063);
    for (const s of sides) round(milk, 8 + s * 0.443, 1, 0.901, 0.133, 0.182, 0.954, 0.049);
    round(milk, 8, 1.003, 1.324, 1.028, 0.184, 0.149, 0.052);
    round(china, 8, 1.004, 0.526, 1.019, 0.181, 0.294, 0.047);
    round(0x6ca29f, 8, 0.916, 0.936, 0.816, 0.052, 0.634);
    for (const s of sides) round(0x9fcac4, 8 + s * 0.407, 0.914, 0.936, 0.068, 0.16, 0.643);
    disk(spruce, 8, 0.947, 0.971, 0.085, 0.015);
    disk(0xb4cecd, 8, 0.958, 0.971, 0.058, 0.014);
    for (const s of sides) {
      disk(spruce, 8 + s * 0.246, 1.133, 0.565, 0.071, 0.092);
      round(0xc4dedb, 8 + s * 0.246, 1.182, 0.565, 0.179, 0.06, 0.083);
      disk(s < 0 ? coral : jade, 8 + s * 0.246, 1.219, 0.565, 0.031, 0.021);
    }
    disk(spruce, 8, 1.149, 0.526, 0.083, 0.117);
    curve(
      0x8db0b0,
      0.043,
      [
        [8, 1.166, 0.526],
        [8, 1.536, 0.539],
        [8, 1.628, 0.721],
        [8, 1.552, 0.899],
        [8, 1.419, 0.906],
      ],
      15,
    );
    disk(spruce, 8, 1.407, 0.906, 0.056, 0.08);
    for (let i = 0; i < 8; i++) round(0x86bcaf, 8.589 + 0.114 * i, 1.076, 0.934, 0.047, 0.033, 0.697);
    for (let j = 0; j < 4; j++) plate(8.997, 1.091 + j * 0.051, 0.961, 0.263);
    disk(0x94cec2, 8.997, 1.279, 0.961, 0.164, 0.013);
    disk(china, 8.997, 1.288, 0.961, 0.128, 0.009);

    // A checked linen hand towel, folded over the drawer pull.
    sheet(14, 12, (u, v, i, j) => {
      const f = 0.013 * cos(u * PI * 6);
      return [
        8.807 + 0.342 * u,
        0.353 + 0.465 * v + f,
        1.47 + f - 0.046 * v ** 12,
        i === 1 || i === 13 || j === 2 ? jade : j === 3 || i % 5 === 2 ? celadon : milk,
      ];
    });
    round(oak, 7.029, 1.098, 0.89, 0.791, 0.061, 0.663);
    turn(lagoon, 7.038, 1.126, 0.88, [
      [0.02, 0],
      [0.134, 0],
      [0.21, 0.048],
      [0.268, 0.173],
      [0.249, 0.192],
      [0.206, 0.126],
    ]);
    for (let j = 0; j < 6; j++) {
      const a = j * 2.4;
      oval(
        j === 4 ? 0x95ce3b : j % 2 ? 0xffb737 : coral,
        7.038 + 0.131 * cos(a),
        1.33 + 0.028 * j,
        0.88 + 0.112 * sin(a),
        0.101,
        0.096,
        0.101,
      );
    }
    leaf(7.153, 1.516, 0.873, 0.356, 0.128, 0.026, 0.056, 0.054, 0x4b9c41);
    // Brass rail and copper cookware below the high spice shelf.
    round(cherry, 8.327, 2.326, 0.588, 2.18, 0.109, 0.465);
    round(maple, 8.327, 2.359, 0.798, 2.207, 0.073, 0.075);
    for (const s of sides) {
      const x = 8.321 + s * 0.896;
      round(oak, x, 2.139, 0.447, 0.094, 0.398, 0.139);
      box(oak, x, 2.144, 0.585, 0.093, 0.425, 0.093, 0, 0.79);
    }
    curve(
      brass,
      0.028,
      [
        [7.431, 2.157, 0.479],
        [9.184, 2.157, 0.479],
      ],
      2,
    );
    for (let i = 0; i < 3; i++) {
      const x = 8.323 + i * 0.362,
        h = 0.273 + 0.066 * i;
      round([0xe7b379, celadon, 0xeb855c][i], x, 2.386 + h / 2, 0.58, 0.274, h, 0.273, 0.067);
      disk(cherry, x, 2.395 + h, 0.58, 0.14, 0.06);
      oval(maple, x, 2.44 + h, 0.58, 0.044, 0.029, 0.044);
      oval(milk, x, 2.394 + 0.48 * h, 0.719, 0.075, 0.055, 0.011);
    }
    for (const [x, y, r] of [
      [7.688, 1.806, 0.186],
      [8.409, 1.723, 0.217],
      [8.921, 1.786, 0.132],
    ]) {
      round(walnut, x, (2.172 + y) / 2, 0.49, 0.079, 2.172 - y, 0.065);
      oval(honey, x, 2.138, 0.54, 0.036, 0.036, 0.019);
      for (const [k, z, c] of [
        [1, 0.531, walnut],
        [0.96, 0.562, brass],
        [0.765, 0.583, 0xaa492b],
        [0.609, 0.59, 0xcd6734],
      ])
        disk(c, x, y, z, r * k, 0.052, PI / 2);
    }
    crockery(7.876, 2.381, 0.603);
    for (let i = 0; i < 10; i++)
      leaf(
        7.876,
        2.705,
        0.603,
        i * 2.4,
        0.162 + random() * 0.082,
        random() * 0.173,
        0.123,
        0.054,
        pick([jade, 0x83ae34, 0x3a9244]),
      );
    wallUnit("Kitchen garden, copper pots and farmhouse sink", 0.024);
  }
  kitchen();

  // The runner stops exactly at the pair of Petalburg warps. Two stitched
  // arrowheads point over a common sill, with no raised lip in either lane.
  function entrance() {
    const z = south - 0.49;
    round(walnut, door, -0.056, south + 0.118, 2.12, 0.125, 0.289);
    round(maple, door, -0.014, south + 0.105, 2, 0.049, 0.229);
    for (const s of sides) {
      round(cherry, door + s * 1.075, 0.143, south + 0.06, 0.192, 0.384, 0.26);
      round(honey, door + s * 1.075, 0.33, south + 0.06, 0.2, 0.049, 0.265);
    }
    round(wine, door, 0.002, z, 1.991, 0.018, 0.903);
    sheet(
      36,
      16,
      (u, v, i, j) => {
        const x = door + 1.933 * (u - 0.5),
          w = z + 0.843 * (0.5 - v);
        const seam = min(i, 36 - i) === 1 || min(j, 16 - j) === 1;
        const c = seam ? honey : i % 2 && j % 2 ? 0xe24c31 : 0xed5835;
        return [x, 0.014, w, c, 0.88 + 0.26 * sin(u * PI)];
      },
      [0, 1, 0],
    );
    for (let i = 0; i < 30; i++)
      for (const s of sides)
        box(
          i % 3 === 2 ? vanilla : maple,
          door + (i - 14.5) * 0.063,
          0.008,
          z + s * 0.459,
          0.032,
          0.009,
          0.076 + random() * 0.028,
        );
    for (const warp of map.warps)
      for (const s of sides) {
        const x = warp.x + s * 0.124;
        box(vanilla, x, 0.019, z + 0.024, 0.332, 0.007, 0.088, s * 0.535);
        box(honey, x, 0.019, z - 0.118, 0.318, 0.007, 0.041, s * 0.535);
      }
    for (let i = -1; i <= 1; i++) box(vanilla, door + i * 0.893, 0.02, z, 0.084, 0.007, 0.084, PI / 4);
    group("Double threshold and fringed runner");
  }
  entrance();

  function chair(s, z) {
    const edge = 5.5 + s * 0.918;
    for (const side of sides) {
      const v = z + side * 0.239;
      // The rear stiles sweep up into an arched backrest.
      curve(cherry, 0.038, [
        [edge, 0.029, v],
        [edge - s * 0.035, 0.431, v],
        [edge - s * 0.022, 0.723, v],
        [edge + s * 0.004, 0.928, v],
      ]);
      oval(honey, edge + s * 0.003, 0.914, v, 0.043, 0.052, 0.043);
      turn(
        cherry,
        5.5 + s * 0.559,
        0.009,
        v,
        [
          [0.026, 0],
          [0.037, 0.038],
          [0.027, 0.122],
          [0.042, 0.328],
          [0.05, 0.4],
        ],
        8,
      );
    }
    round(walnut, 5.5 + s * 0.721, 0.405, z, 0.444, 0.094, 0.614);
    round(coral, 5.5 + s * 0.713, 0.491, z, 0.436, 0.121, 0.614, 0.058);
    // Both sides of the bentwood bow curve around the sitter.
    for (const side of sides)
      sheet(12, 4, (u, v) => {
        const t = (u * 2 - 1) * side;
        const x = 5.5 + s * (0.904 + 0.036 * (1 - t * t) - 0.039 * (1 - v)) + side * 0.026;
        return [
          x,
          0.675 + 0.036 * (1 - t * t) + v * (0.232 + 0.045 * (1 - t * t)),
          z - t * 0.255,
          v < 0.16 ? cherry : 0xc75a30,
          0.72 + 0.32 * v,
        ];
      });
    curve(
      maple,
      0.031,
      [-1, -0.5, 0, 0.5, 1].map((t) => [
        5.5 + s * (0.916 + 0.024 * (1 - t * t)),
        0.911 + 0.076 * (1 - t * t),
        z + t * 0.257,
      ]),
    );
    oval(wine, 5.5 + 0.927 * s, 0.836, z, 0.041, 0.113, 0.187);
    oval(coral, 5.5 + 0.927 * s, 0.841, z, 0.043, 0.089, 0.161);
    oval(honey, 5.5 + 0.928 * s, 0.84, z, 0.05, 0.039, 0.043);
  }
  function table() {
    for (const s of sides)
      for (const t of sides) {
        chair(s, 4.5 + t * 0.445);
        const x = 5.5 + s * 0.415,
          z = 4.5 + t * 0.677;
        turn(
          cherry,
          x,
          0.004,
          z,
          [
            [0.07, 0],
            [0.097, 0.047],
            [0.081, 0.09],
            [0.046, 0.148],
            [0.051, 0.239],
            [0.093, 0.391],
            [0.069, 0.508],
            [0.096, 0.551],
            [0.074, 0.591],
            [0.092, 0.713],
          ],
          10,
        );
        disk(maple, x, 0.497, z, 0.084, 0.036);
      }
    round(walnut, 5.5, 0.665, 4.5, 0.986, 0.19, 1.509);
    round(cherry, 5.5, 0.751, 4.5, 1.496, 0.118, 1.834, 0.051);
    round(maple, 5.5, 0.812, 4.5, 1.548, 0.096, 1.884, 0.047);
    // Linen is tucked under the edges at the sides, soft scallops at the
    // ends. Cool the cloth under the teapot, saucers and stationery.
    function cloth(x, z) {
      const rim = min(0.742 - abs(x - 5.5), 0.907 - abs(z - 4.5));
      const shade = (u, v, r) => exp(-((x - u) ** 2 + (z - v) ** 2) / r);
      return (
        (1 -
          0.51 * shade(5.694, 4.115, 0.062) -
          0.43 * shade(5.098, 4.313, 0.039) -
          0.4 * shade(5.957, 4.674, 0.032) -
          0.31 * shade(5.321, 4.926, 0.106)) *
        (0.95 + 0.12 * cos(z * 21 + x * 7)) *
        (rim < 0.069 ? 0.85 : 1)
      );
    }
    sheet(
      24,
      28,
      (u, v, i, j) => {
        const x = 5.5 + 1.444 * (u - 0.5),
          z = 4.5 - 1.802 * (v - 0.5);
        const edge = min(i, 24 - i, j, 28 - j);
        const stitch = edge === 2 && (i + j) % 2 === 1;
        return [x, 0.865, z, edge === 1 ? 0xd88f36 : stitch ? milk : 0xffe394, cloth(x, z)];
      },
      [0, 1, 0],
    );
    for (const s of sides)
      sheet(36, 7, (u, v, i, j) => {
        const fold = cos(PI * u * 12),
          x = 5.5 + s * (u - 0.5) * 1.444;
        const z = 4.5 + s * (0.971 + 0.016 * fold * (1 - v) - 0.07 * v ** 10);
        return [
          x,
          0.865 - (1 - v) * (0.192 - 0.036 * fold),
          z,
          j < 1 ? milk : j === 2 ? oak : 0xffcf66,
          0.83 + 0.11 * fold + 0.095 * v,
        ];
      });
    for (const s of sides)
      for (const t of sides) {
        const x = 5.5 + s * 0.563,
          z = 4.5 + t * 0.737;
        for (let i = 0; i < 5; i++) {
          const a = (tau * i) / 5;
          oval(milk, x + 0.047 * sin(a), 0.871, z + 0.047 * cos(a), 0.027, 0.009, 0.046, a);
        }
        disk(coral, x, 0.88, z, 0.028, 0.011);
      }
  }
  table();

  function tea() {
    const x = 5.694,
      z = 4.115;
    turn(
      jade,
      x,
      0.866,
      z,
      [
        [0.028, 0],
        [0.139, 0],
        [0.174, 0.033],
        [0.207, 0.132],
        [0.196, 0.217],
        [0.149, 0.275],
        [0.124, 0.286],
        [0.114, 0.293],
      ],
      20,
    );
    disk(0x88dcc5, x, 1.152, z, 0.149, 0.033);
    oval(lagoon, x, 1.174, z, 0.138, 0.044, 0.138);
    oval(honey, x, 1.233, z, 0.056, 0.047, 0.056);
    curve(
      jade,
      0.033,
      [
        [x + 0.129, 1.101, z],
        [x + 0.267, 1.119, z],
        [x + 0.289, 1.022, z],
        [x + 0.172, 0.952, z],
      ],
      10,
    );
    curve(
      lagoon,
      0.048,
      [
        [x - 0.156, 0.988, z],
        [x - 0.249, 1.019, z],
        [x - 0.304, 1.132, z],
        [x - 0.373, 1.166, z],
      ],
      10,
    );
    oval(jade, x - 0.224, 1.028, z, 0.072, 0.093, 0.071, 0, 0, 0.578);
    oval(spruce, x - 0.374, 1.177, z, 0.031, 0.016, 0.034, 0, 0, 0.435);
    for (let i = 0; i < 5; i++) {
      const t = (tau * i) / 5;
      oval(milk, x + 0.049 * sin(t), 1.023 + 0.049 * cos(t), z + 0.196, 0.025, 0.036, 0.01, 0, 0, -t);
    }
    oval(honey, x, 1.023, z + 0.211, 0.027, 0.028, 0.015);
    for (const [u, v, s] of [
      [5.098, 4.313, -1],
      [5.957, 4.674, 1],
    ]) {
      plate(u, 0.869, v, 0.164);
      turn(china, u, 0.894, v, [
        [0.028, 0],
        [0.067, 0.012],
        [0.102, 0.089],
        [0.101, 0.143],
        [0.086, 0.143],
        [0.08, 0.073],
      ]);
      disk(jade, u, 1.009, v, 0.103, 0.024);
      disk(0x87371f, u, 1.022, v, 0.086, 0.011);
      curve(
        china,
        0.016,
        [
          [u + s * 0.081, 1.014, v],
          [u + s * 0.141, 1.022, v],
          [u + s * 0.143, 0.963, v],
          [u + s * 0.081, 0.94, v],
        ],
        7,
      );
    }
    // Letter on top of a green envelope. Keep the whole setting low enough
    // to see a player approaching the table from the window.
    box(jade, 5.34, 0.877, 4.919, 0.659, 0.014, 0.457, -0.154);
    box(celadon, 5.34, 0.886, 4.916, 0.642, 0.012, 0.437, -0.154);
    box(milk, 5.285, 0.899, 4.91, 0.488, 0.014, 0.572, 0.138);
    for (let i = 0; i < 5; i++)
      box(
        i === 0 ? 0x428b69 : 0x866352,
        5.287 + 0.009 * i,
        0.91,
        4.837 + i * 0.058,
        i % 2 ? 0.302 : 0.239,
        0.006,
        0.015,
        0.138,
      );
    box(coral, 5.431, 0.913, 4.722, 0.119, 0.012, 0.092, 0.138);
    disk(honey, 5.431, 0.922, 4.727, 0.033, 0.01);
    box(maple, 5.729, 0.879, 4.981, 0.039, 0.033, 0.441, -0.387);
    box(jade, 5.802, 0.885, 4.798, 0.041, 0.036, 0.057, -0.387);
  }
  tea();
  // The chair tiles at x=4 and x=7 are open. The entire setting fits
  // inside x=5..6, z=4..5 with room for the arm swing at the boundary.
  group("Four tucked chairs, jasmine tea and a letter from Wally")
    .translate(-5.5, 0, -4.5)
    .scale(0.881, 1, 0.881)
    .translate(5.5, 0, 4.5);

  // A flat braided wool rug. Dye the warp around the table's feet, so
  // the contact shadows stay soft without another layer of geometry.
  function rug() {
    const hues = [
      0x488f7e, 0x5d9e83, 0x74aaa0, 0x5a9f8b, 0x468e7b, 0x3b8578, 0x478c77, 0x3c8882, 0xe7bb63, 0x318177,
      0x298477, 0x266567, 0xf4c675, 0x397971, 0x174c50,
    ];
    const bands = [0.035, 0.23, 0.4, 0.5, 0.6, 0.64, 0.7, 0.729, 0.746, 0.769, 0.831, 0.893, 0.913, 0.946, 1];
    sheet(
      88,
      bands.length - 1,
      (u, v, i, j) => {
        const x = 5.5 + 2.35 * bands[j] * cos(u * tau),
          z = 4.5 + 1.85 * bands[j] * sin(u * tau);
        const fade = j === 14 ? 0.74 : 1.13 + 0.07 * sin(88 * u * PI * 0.5 + j * 0.7);
        return [x, j === 14 ? 0.005 : 0.009, z, hues[j], daylight(x, z) * fade];
      },
      [0, 1, 0],
    );
    for (let i = 0; i < 44; i++) {
      const t = (tau * i) / 44;
      const x = 5.5 + 1.94 * cos(t),
        z = 4.5 + 1.526 * sin(t);
      sheet(
        2,
        1,
        (u, v) => {
          const a = (u - 0.5) * 0.194,
            b = (v - 0.5) * (1 - abs(2 * u - 1) * 0.94) * 0.113;
          return [
            x - a * sin(t) + b * cos(t),
            0.013,
            z + a * cos(t) + b * sin(t),
            i % 2 ? 0xdeba69 : vanilla,
            daylight(x, z),
          ];
        },
        [0, 1, 0],
      );
    }
    group("Braided wool in the window light");
  }
  rug();

  // Bake short-range ambient shadows in the joins, alcoves and folds.
  // Only vertex color survives export. No light volume ships to the phone.
  function occlude() {
    // Bounds include the framing posts and crown. Trace a little over
    // half a tile in each direction, fading the last samples to zero.
    const step = 26,
      W = 328,
      H = 96,
      D = 224,
      stride = W * H;
    const grid = new Uint8Array(stride * D);
    const voxel = (x, y, z) => Math.floor(x) + Math.floor(y) * W + Math.floor(z) * stride;
    const p = new T.Vector3(),
      u = new T.Vector3(),
      v = new T.Vector3();
    const offset = new T.Vector3(34, 4, 12);
    for (const m of root.children) {
      const g = m.geometry,
        a = g.attributes.position,
        t = g.index.array;
      for (let i = 0; i < t.length; i += 3) {
        if (max(a.getY(t[i]), a.getY(t[i + 1]), a.getY(t[i + 2])) < 0.03) continue;
        p.fromBufferAttribute(a, t[i]);
        u.fromBufferAttribute(a, t[i + 1])
          .sub(p)
          .multiplyScalar(step);
        v.fromBufferAttribute(a, t[i + 2])
          .sub(p)
          .multiplyScalar(step);
        p.multiplyScalar(step).add(offset);
        const cols = Math.ceil(u.length() * 1.25),
          rows = Math.ceil(v.length() * 1.25);
        for (let j = 0; j <= rows; j++)
          for (let k = 0; k <= cols * (1 - j / rows); k++) {
            const s = k / cols,
              t = j / rows;
            grid[voxel(p.x + s * u.x + t * v.x, p.y + s * u.y + t * v.y, p.z + s * u.z + t * v.z)] = 1;
          }
      }
    }
    const sky = Array.from({ length: 56 }, (_, i) => {
      const y = (i + 0.5) / 28 - 1,
        r = Math.sqrt(1 - y * y);
      return new T.Vector3(r * cos(2.4 * i), y, r * sin(2.4 * i));
    });
    for (const m of root.children) {
      const { position, normal, color } = m.geometry.attributes;
      for (let i = 0; i < position.count; i++) {
        if (position.getY(i) < -0.02) continue;
        v.fromBufferAttribute(normal, i);
        p.fromBufferAttribute(position, i).multiplyScalar(step).add(offset).addScaledVector(v, 0.82);
        let blocked = 0;
        for (const ray of sky) {
          const w = v.dot(ray);
          if (w <= 0) continue;
          for (let t = 1; t < 15; t++) {
            u.copy(p).addScaledVector(ray, t);
            if (u.x < 0 || u.x >= W || u.z < 0 || u.z >= D || u.y >= H) break;
            if (u.y < 4 || grid[voxel(u.x, u.y, u.z)]) {
              blocked += w * (1 - t / 15) ** 2;
              break;
            }
          }
        }
        const glass =
          abs(position.getX(i) - 5) < 0.87 &&
          position.getZ(i) < 0.51 &&
          position.getZ(i) > 0.36 &&
          position.getY(i) > 1.17 &&
          position.getY(i) < 2.738;
        const k = glass ? -0.32 : min(0.61, blocked * 0.063);
        color.setXYZ(i, color.getX(i) * (1 - k), color.getY(i) * (1 - k), color.getZ(i) * (1 - 0.81 * k));
      }
    }
  }
  occlude();
}
