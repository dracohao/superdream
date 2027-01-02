import center from "./center.mjs";

export const name = "Fortree City Pokémon Center 1F";
export const indoor = true;
// Nurse, Gentleman, Man 3, Boy 3. The field supplies all four live actors.
export const actors = { 1: 4, 2: 8, 3: 2, 4: 3 };

export default function fortree(brush) {
  const { T, root, map, random } = brush;
  const { PI, sin, cos, exp, abs, min, max, hypot } = Math;
  const tau = 2 * PI,
    sides = [-1, 1];
  const pick = (a) => a[Math.floor(random() * a.length)];
  const ink = 0x202942,
    plum = 0x572738,
    bark = 0x743036,
    cedar = 0xa84f2f;
  const maple = 0xd87c3a,
    cane = 0xf6ad55,
    gold = 0xffce59,
    silk = 0xffe3a2;
  const ivory = 0xfff8dc,
    carmine = 0xa5233a,
    red = 0xe52e35,
    coral = 0xff6840;
  const deep = 0x113f4b,
    pine = 0x13604f,
    jade = 0x178863,
    mint = 0x86dc95;
  const fern = 0x589f36,
    lime = 0x9acb39,
    citron = 0xd6e966,
    ice = 0xbcfff2;

  // Same LAYOUT_POKEMON_CENTER_1F as Oldale. Retain the working fixtures,
  // both consoles, six empty sockets, the stair comb and the double exit.
  center(brush, {
    view: "canopy",
    enamel: pine,
    lining: mint,
    roof: 0xb53634,
    bloom: 0xff9973,
    sky: 0x89e5e4,
    hills: fern,
  });
  const material = root.getObjectByName("Window • canopy").material;
  for (const name of [
    "Cedar cornice • hanging gardens",
    "Window • canopy",
    "Pulse display • illuminated crest",
    "Marquetry • sun seal and quilted seats",
  ]) {
    const mesh = root.getObjectByName(name);
    mesh.removeFromParent();
    mesh.geometry.dispose();
  }

  // Indexed sweeps share the normals along each fold. Split the hard joins
  // (brass to wood, end grain, etc.) and batch by area for the field packer.
  const xyz = [],
    rgb = [],
    faces = [];
  const frame = new T.Matrix4(),
    p = new T.Vector3(),
    pigment = new T.Color();
  function at(x, y, z, draw, pitch = 0, yaw = 0) {
    const parent = frame.clone();
    frame.makeRotationFromEuler(new T.Euler(pitch, yaw, 0, "YXZ"));
    frame.setPosition(x, y, z).premultiply(parent);
    draw();
    frame.copy(parent);
  }
  function vertex(x, y, z, color, light = 1) {
    const i = xyz.length / 3;
    p.set(x, y, z).applyMatrix4(frame).toArray(xyz, xyz.length);
    pigment.set(color).multiplyScalar(light).toArray(rgb, rgb.length);
    return i;
  }
  function quad(a, b, c, d) {
    faces.push(a, b, c, a, c, d);
  }
  function finish(label) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
    g.setIndex(faces);
    g.computeVertexNormals();
    const { normal, color } = g.attributes;
    for (let i = 0; i < normal.count; i++) {
      const k = 0.85 + 0.15 * normal.getY(i) + 0.066 * normal.getZ(i);
      color.setXYZ(i, color.getX(i) * k, color.getY(i) * k, color.getZ(i) * (0.17 + 0.83 * k));
    }
    const mesh = new T.Mesh(g, material);
    mesh.name = label;
    mesh.castShadow = mesh.receiveShadow = true;
    root.add(mesh);
    xyz.length = rgb.length = faces.length = 0;
  }

  // Open strips and closed profiles both taper to single vertices at tips.
  function connect(a, b, closed = true) {
    const n = max(a.length, b.length);
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const j = (i + 1) % n;
      if (a.length > 1) faces.push(a[i], a[j], b[j] ?? b[0]);
      if (b.length > 1) faces.push(a[i] ?? a[0], b[j], b[i]);
    }
  }
  function turn(x, y, z, profile, count = 12, sx = 1, sz = 1) {
    let last;
    for (const [h, r, c, k = 1] of profile) {
      const row = [];
      for (let i = 0; i < (r ? count : 1); i++) {
        const a = (tau * i) / count;
        row.push(vertex(x + sx * r * sin(a), y + h, z + sz * r * cos(a), c, k));
      }
      if (last) connect(last, row);
      last = row;
    }
  }
  function oval(c, x, y, z, w, h, d, count = 8) {
    turn(
      x,
      y,
      z,
      [
        [-h, 0, c, 0.42],
        [-0.58 * h, 0.81, c, 0.68],
        [0, 1, c],
        [0.67 * h, 0.76, c, 1.14],
        [h, 0, c, 1.22],
      ],
      count,
      w,
      d,
    );
  }
  function arc(c, x, y, z, r, R, start = 0, sweep = tau, n = 48) {
    let last;
    const center = r ? null : vertex(x, y, z, c);
    for (let i = 0; i <= n; i++) {
      const a = start + (sweep * i) / n,
        u = sin(a),
        v = cos(a);
      const inner = center ?? vertex(x + r * u, y, z + r * v, c, 0.84);
      const outer = vertex(x + R * u, y, z + R * v, c, 1.07);
      if (i && r) quad(last[0], last[1], outer, inner);
      else if (i) faces.push(center, last[1], outer);
      last = [inner, outer];
    }
  }
  function stripe(c, x, y, z, w, d) {
    quad(
      vertex(x - w / 2, y, z + d / 2, c),
      vertex(x + w / 2, y, z + d / 2, c),
      vertex(x + w / 2, y, z - d / 2, c),
      vertex(x - w / 2, y, z - d / 2, c),
    );
  }

  // Sweep a tapered limb along a spine. Parallel transport keeps the bark
  // flutes running unbroken up the trunk and out along the crown branches.
  function limb(c, knots, r0, r1 = r0, steps = 8, segments = 7, fluted = false) {
    const path = new T.CatmullRomCurve3(knots.map((v) => new T.Vector3(...v)));
    const axis = new T.Vector3(0, 0, 1),
      right = new T.Vector3(),
      v = new T.Vector3();
    let last;
    if (abs(path.getTangent(0).z) > 0.9) axis.set(1, 0, 0);
    for (let j = 0; j <= steps; j++) {
      const t = j / steps,
        q = path.getPoint(t),
        dir = path.getTangent(t);
      right.crossVectors(dir, axis).normalize();
      axis.crossVectors(right, dir);
      const row = [];
      for (let i = 0; i < segments; i++) {
        const a = (tau * i) / segments,
          grain = fluted ? sin(5 * a + 4 * t + sin(9 * t)) : 0;
        const r = (r0 + (r1 - r0) * t) * (1 + grain * 0.092);
        v.copy(q)
          .addScaledVector(axis, cos(a) * r)
          .addScaledVector(right, sin(a) * r);
        row.push(vertex(v.x, v.y, v.z, c, (0.76 + 0.38 * t) * (1 + grain * 0.32)));
      }
      if (last) connect(last, row);
      last = row;
    }
  }

  // A folded lance with an arched spine, from shaded throat to sunlit tip.
  // Flattening the fold makes a split veneer for the floor and desk.
  function blade(c, x, y, z, a, length, width, rise, bow, fold, bend = 0) {
    const u = cos(a),
      v = sin(a);
    let last = [vertex(x, y, z, c, 0.5)];
    for (const [t, s] of [
      [0.31, 0.86],
      [0.59, 1],
      [0.81, 0.68],
    ]) {
      const row = [],
        curve = 4 * t * (1 - t);
      for (let i = -1; i <= 1; i++) {
        const d = i * width * s + bend * curve;
        row.push(
          vertex(
            x + u * length * t - v * d,
            y + rise * t + bow * curve + (i ? 0 : fold * s),
            z + v * length * t + u * d,
            c,
            (i < 0 ? 0.7 : i ? 0.51 : 0.98) + 0.46 * t,
          ),
        );
      }
      connect(last, row, false);
      last = row;
    }
    connect(last, [vertex(x + u * length, y + rise, z + v * length, c, 1.29)], false);
  }
  function rosette(x, y, z, r, bloom) {
    const phase = random() * tau;
    for (let j = 0; j < 12; j++) {
      const t = j / 12,
        a = phase + j * 2.4;
      blade(
        [pine, jade, fern, lime, citron][Math.floor(t * 3 + random() * 2)],
        x,
        y,
        z,
        a,
        r * (1.05 - 0.65 * t),
        r * (0.17 + random() * 0.08),
        r * (1.28 * t - 0.56),
        r * (0.27 + random() * 0.2),
        r * 0.081,
        r * 0.09,
      );
    }
    if (!bloom) return;
    at(
      x,
      y + r * 0.66,
      z,
      () => {
        for (let i = 0; i < 6; i++) {
          blade(
            i % 2 ? bloom : coral,
            0,
            0,
            0,
            phase + (i * tau) / 6,
            r * 0.53,
            r * 0.165,
            r * 0.125,
            r * 0.085,
            r * 0.068,
          );
        }
        oval(gold, 0, 0.15 * r, 0, 0.166 * r, 0.129 * r, 0.166 * r);
      },
      0.67,
      phase * 0.23,
    );
  }

  // Bowed laminations. The section turns down at the lip, with a narrow
  // highlight along the upper arris and a dark reveal below it.
  function beam(c, left, right, height, z, h, d, lift = 0, n = 16) {
    const b = min(0.052, h * 0.26, d * 0.23),
      top = h / 2,
      edge = d / 2;
    const section = [
      [-top, edge - b, 0.51],
      [-top, -edge + b, 0.49],
      [-top + b, -edge, 0.64],
      [top - b, -edge, 0.93],
      [top, -edge + b, 1.02],
      [top, edge - b, 1.16],
      [top - b, edge, 1.03],
      [-top + b, edge, 0.68],
    ];
    let last;
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        x = left + (right - left) * t,
        y = height + sin(PI * t) * lift;
      const row = section.map(([v, u, gain]) => vertex(x, y + v, z + u, c, gain));
      if (!last) connect([vertex(x, y, z, c, 0.8)], row);
      else connect(last, row);
      if (i === n) connect(row, [vertex(x, y, z, c, 0.9)]);
      last = row;
    }
  }

  function seedLamp(x, y, z, drop) {
    limb(
      maple,
      [
        [x, y, z - 0.231],
        [x, y, z - 0.035],
        [x, y - 0.068, z],
      ],
      0.055,
      0.038,
      5,
    );
    limb(
      bark,
      [
        [x, y - 0.063, z],
        [x, y - drop, z],
      ],
      0.031,
      0.031,
      1,
    );
    turn(
      x,
      y - drop,
      z,
      [
        [-0.537, 0, bark],
        [-0.486, 0.078, maple],
        [-0.43, 0.075, gold],
        [-0.401, 0.122, bark],
        [-0.37, 0.132, cane],
        [-0.33, 0.143, gold],
        [-0.204, 0.176, ivory, 1.6],
        [-0.075, 0.15, silk, 1.45],
        [-0.04, 0.183, gold],
        [0.014, 0.19, cedar],
        [0.093, 0.066, pine],
        [0.112, 0, mint],
      ],
      12,
    );
    for (let i = 0; i < 5; i++) {
      const a = (i * tau) / 5;
      limb(
        maple,
        [
          [x + 0.119 * sin(a), y - drop - 0.39, z + 0.119 * cos(a)],
          [x + 0.18 * sin(a), y - drop - 0.203, z + 0.18 * cos(a)],
          [x + 0.16 * sin(a), y - drop - 0.04, z + 0.16 * cos(a)],
        ],
        0.013,
        0.015,
        4,
        5,
      );
    }
  }

  // The upper shingles curl back at the tip. Build the pale rib into
  // the fold so it follows the leaf even at the two changes of camber.
  function roofLeaf(x, y, a, length, sweep, c, curl) {
    let last = [vertex(x, y, -0.135, pine)];
    for (const [t, width] of [
      [0.19, 0.72],
      [0.42, 1],
      [0.61, 0.96],
      [0.78, 0.73],
      [0.91, 0.37],
    ]) {
      const row = [],
        arch = 4 * t * (1 - t);
      for (const k of [-1, -0.08, 0, 0.08, 1]) {
        const d = sweep * arch + k * 0.31 * width;
        const h = 0.169 * arch + 0.137 * width * (1 - abs(k)) - curl * t ** 3;
        const tint = k === 0 ? silk : abs(k) < 0.1 ? c : k < 0 ? pine : c;
        row.push(
          vertex(
            x + length * t * cos(a) - d * sin(a),
            y + h,
            -0.135 + length * t * sin(a) + d * cos(a),
            tint,
            (0.68 + 0.49 * arch + 0.15 * k) * (k === 0 ? 1 : 0.87),
          ),
        );
      }
      connect(last, row, false);
      last = row;
    }
    connect(last, [vertex(x + length * cos(a), y - curl, -0.135 + length * sin(a), lime)], false);
  }

  function crest() {
    // A low spruce arch with a warm red fascia. The panel and its pulse
    // sit behind the badge, clear of the nurse's curls and the PC.
    beam(carmine, 3.6, 9.45, 2.54, 0.829, 1.29, 0.562, 0.36);
    beam(red, 3.6, 9.45, 2.53, 1.093, 1.12, 0.141, 0.36);
    for (const [y, h, d, c] of [
      [3.061, 0.212, 1.52, bark],
      [3.189, 0.096, 1.559, cane],
      [3.3, 0.156, 1.52, cedar],
      [3.392, 0.059, 1.457, gold],
      [3.47, 0.132, 1.394, pine],
    ]) {
      beam(c, 3.339, 9.672, y, 0.513, h, d, 0.56);
    }
    beam(plum, 3.95, 9.08, 2.586, 1.156, 0.732, 0.143, 0.251);
    beam(deep, 4.015, 9.015, 2.588, 1.222, 0.592, 0.114, 0.251);
    const pulse = [
      [4.294, 2.662],
      [4.77, 2.702],
      [4.906, 2.828],
      [5.051, 2.594],
      [5.239, 2.965],
      [5.428, 2.631],
      [5.56, 2.811],
      [6.859, 2.836],
      [7.998, 2.771],
      [8.146, 2.893],
      [8.296, 2.651],
      [8.432, 2.721],
      [8.721, 2.66],
    ];
    for (let i = 1; i < pulse.length; i++) {
      limb(ice, [pulse[i - 1].concat(1.316), pulse[i].concat(1.316)], 0.032, 0.032, 1);
      if (i < pulse.length - 1) oval(ice, ...pulse[i], 1.316, 0.035, 0.035, 0.035, 6);
    }
    for (const i of [0, pulse.length - 1]) oval(gold, ...pulse[i], 1.316, 0.082, 0.082, 0.055);
    seedLamp(3.936, 3.271, 1.416, 0.514);
    seedLamp(9.087, 3.271, 1.416, 0.514);

    // A fan of giant overlapping leaves turns over the upper beam. Roll
    // both eaves down toward the outer columns, following the arch.
    for (const s of sides) {
      for (let i = 0; i < 8; i++) {
        const x = 6.51 + s * (2.84 - 0.357 * i);
        const y = 3.681 + 0.56 * cos(((x - 6.51) * PI) / 6.333);
        const a = PI / 2 - s * 0.246;
        const ripple = sin(i * 2.25 + s * 0.74);
        blade(
          i % 2 ? jade : 0x30864a,
          x,
          y,
          -0.133,
          a + 0.051 * ripple,
          1.602 + 0.096 * ripple,
          0.303,
          -0.185 - 0.124 * ripple,
          0.121,
          0.126,
          -0.091 * s,
        );
        roofLeaf(
          x + 0.124 * s,
          y + 0.088,
          PI / 2 - s * 0.44 + 0.074 * ripple,
          1.258 - 0.092 * ripple,
          -0.142 * s,
          i % 2 ? 0x91cb36 : 0x55ab42,
          0.104 - 0.098 * ripple,
        );
      }
    }
    // Three shingled leaves close the crown where both sweeps part.
    for (const s of [-1, 1, 0]) {
      const a = PI / 2 + s * 0.378,
        y = s ? 4.285 : 4.418,
        len = s ? 1.451 : 1.17;
      blade(s ? jade : lime, 6.51, y, -0.188, a, len, 0.324, -0.145, 0.175, 0.131);
      blade(s ? mint : citron, 6.51, y + 0.016, -0.188, a, len, 0.027, -0.141, 0.289, 0.014);
    }
    // One waxy blossom in the central fold. The petals cup around a
    // saffron throat and roll out again at the pale edges.
    at(
      6.51,
      4.53,
      0.514,
      () => {
        for (let i = 0; i < 5; i++) {
          const a = (tau * i) / 5 + 0.18;
          let last = [vertex(0, 0, 0, carmine)];
          for (const [r, w, h, c] of [
            [0.17, 0.104, 0.053, coral],
            [0.34, 0.19, 0.12, 0xff9460],
            [0.45, 0.148, 0.093, silk],
            [0.49, 0.052, 0.061, ivory],
          ]) {
            const row = [-1, 0, 1].map((k) => {
              const d = w * (k + 0.21);
              return vertex(
                r * cos(a) - d * sin(a),
                h + 0.042 * k * k,
                r * sin(a) + d * cos(a),
                c,
                1 + 0.17 * k,
              );
            });
            connect(last, row, false);
            last = row;
          }
        }
        turn(
          0,
          0,
          0,
          [
            [-0.186, 0.076, pine],
            [0.084, 0.141, maple],
            [0.154, 0.116, gold],
            [0.188, 0, ivory],
          ],
          12,
        );
      },
      0.68,
    );
    // Mount the crest on two projecting corbels, pitched toward the aisle.
    for (const s of sides) {
      const x = 6.89 + s * 0.383;
      limb(
        cedar,
        [
          [x, 3.046, 1.102],
          [x, 3.327, 1.604],
          [x, 3.655, 1.803],
        ],
        0.162,
        0.127,
      );
      beam(bark, x - 0.132, x + 0.132, 3.752, 1.381, 0.172, 0.843, 0, 1);
    }
    at(
      6.89,
      3.807,
      1.932,
      () => {
        // Turned hardwood, brass inlays and two colours of enamel.
        turn(
          0,
          0,
          0,
          [
            [-0.29, 0, bark],
            [-0.29, 1, plum],
            [-0.186, 1.089, bark],
            [-0.062, 1.094, cedar],
            [0.018, 1.031, maple],
            [0.024, 0.961, bark],
            [0.091, 0.959, gold],
            [0.135, 0.922, silk],
            [0.144, 0.868, cane],
            [0.121, 0.822, ivory],
            [0.15, 0.756, ivory],
            [0.158, 0.722, ink],
            [0.158, 0, ink],
          ],
          48,
        );
        for (let j = 0; j < 16; j++) {
          arc(gold, 0, 0.026, 0, 0.985, 1.02, (j * PI) / 8 + 0.065, 0.235, 5);
        }
        arc(red, 0, 0.168, 0, 0, 0.669, PI / 2, PI, 32);
        arc(ivory, 0, 0.168, 0, 0, 0.669, -PI / 2, PI, 32);
        arc(coral, 0, 0.172, 0, 0.54, 0.607, PI + 0.22, 0.956, 12);
        arc(0xffd685, 0, 0.172, 0, 0.56, 0.61, 0.23, 0.852, 11);
        stripe(ink, 0, 0.179, 0, 1.35, 0.113);
        turn(
          0,
          0.174,
          0,
          [
            [0, 0.28, ink],
            [0.075, 0.26, ink],
            [0.089, 0.191, silk],
            [0.135, 0.172, ivory],
            [0.146, 0, ivory],
          ],
          32,
        );
        arc(gold, 0, 0.175, 0, 0.387, 0.421, 0.343, 0.923, 12);
      },
      1.056,
    );
    finish("Fortree • scalloped canopy, turned crest and seed lamps");
  }

  // High boughs over the wall are cut away on the player side. No trunks,
  // hanging pots or freestanding props in the two north walking aisles.
  function trunk(x, s, outer) {
    const w = outer ? 0.525 : 0.323,
      z = outer ? 0.465 : 0.62;
    const spine = [
      [x, -0.11, z],
      [x - s * 0.081, 1.03, z + 0.075],
      [x + s * 0.139, 2.09, z - 0.055],
      [x, 3.287, z],
      [x - s * 0.252, 3.891, z - 0.228],
    ];
    limb(cedar, spine, w * 1.22, w * 0.739, 16, 16, true);
    for (let i = -1; i <= 1; i++) {
      const edge = spine.map(([a, h, b], j) => [
        a + w * (i * 0.57 + sin(j * 2.6 + i) * 0.18),
        h,
        b + w * (1.177 - 0.118 * j - abs(i) * 0.2),
      ]);
      limb(i === 0 ? maple : bark, edge, w * 0.118, w * 0.059, 14, 6);
    }
    limb(
      cedar,
      [
        [x, 2.096, z],
        [x - s * 0.33, 2.983, z + 0.037],
        [x - s * 1.078, 3.418, z + 0.126],
        [x - s * 1.949, 3.63, z],
      ],
      w * 0.74,
      0.091,
      10,
      11,
      true,
    );
    for (const y of [0.16, 0.254, 0.345]) {
      turn(
        x,
        y,
        z,
        [
          [-0.066, w * 1.19, bark],
          [0, w * 1.315, cane],
          [0.057, w * 1.18, gold],
        ],
        16,
      );
    }
  }

  function shell() {
    beam(bark, -0.91, 13.91, 1.558, 0.049, 3.291, 1.054, 0, 1);
    beam(0xfcc976, -0.564, 13.564, 1.641, 0.48, 2.946, 0.359, 0, 1);
    for (const [y, h, d, c] of [
      [0.237, 0.496, 0.158, cedar],
      [0.614, 0.205, 0.218, maple],
      [0.762, 0.088, 0.251, silk],
      [3.044, 0.251, 0.315, cedar],
      [3.172, 0.111, 0.376, cane],
    ]) {
      beam(c, -0.661, 13.661, y, 0.65, h, d, 0, 1);
    }
    for (const s of sides) {
      const x = 6.5 + s * 5.123;
      for (const [y, h, d, c] of [
        [3.25, 0.231, 1.468, bark],
        [3.361, 0.108, 1.503, maple],
        [3.426, 0.067, 1.481, gold],
        [3.542, 0.192, 1.443, cedar],
      ]) {
        beam(c, x - 2.343, x + 2.343, y, 0.239, h, d, 0.155);
      }
      trunk(6.5 + s * 7.041, s, true);
      trunk(6.5 + s * 3.041, -s, false);
    }
    finish("Bentwood gallery • forked pillars and laminated lintels");
  }

  // Scalloped masses under individual sprays keep the distant leaf cover
  // dense. Each tier shifts from cool underside to yellow-green tips.
  function crown(x, y, z, w, h, d, count = 11) {
    const phase = tau * random();
    let row = [vertex(x, y - h, z, deep)];
    for (const [r, height, c] of [
      [0.71, -0.65, deep],
      [1, -0.141, 0x206749],
      [0.868, 0.431, 0x419642],
      [0.51, 0.84, 0x82bc38],
    ]) {
      const next = [];
      for (let i = 0; i < count; i++) {
        const a = phase + (tau * i) / count + 0.33 * height,
          f = r * (0.78 + 0.339 * random());
        next.push(
          vertex(
            x + w * f * sin(a),
            y + h * (height + 0.19 * random()),
            z + d * f * cos(a),
            c,
            (0.77 + 0.36 * random()) * (0.83 + 0.22 * height - 0.12 * sin(a)),
          ),
        );
      }
      connect(row, next);
      row = next;
    }
    connect(row, [vertex(x, y + h, z, citron)]);
  }
  function trailing(x, y, z, length, s) {
    const coords = (t) => [x + s * (0.113 * sin(6 * t) + 0.17 * t), y - length * t, z + t * 0.131];
    limb(pine, [0, 0.25, 0.5, 0.75, 1].map(coords), 0.028, 0.011);
    for (let i = 0; i < 10; i++) {
      const t = i * 0.099;
      blade(
        i % 3 === 1 ? lime : jade,
        ...coords(t),
        i % 2 ? 0.69 : 2.46,
        0.312 - t * 0.156,
        0.116 - t * 0.05,
        -0.232,
        0.103,
        0.047,
      );
    }
  }
  function garden(s) {
    const X = (d) => 6.5 + s * d;
    // Open a dip in the skyline over the window and the atlas.
    for (const [u, y, z, w] of [
      [7.03, 3.599, -0.087, 1.146],
      [6.434, 3.913, -0.63, 1.13],
      [5.605, 3.792, -0.193, 0.834],
      [4.55, 3.774, -0.203, 0.69],
      [3.879, 3.719, 0.062, 0.818],
      [7.245, 3.176, 0.848, 0.744],
      [6.92, 3.738, 0.711, 0.641],
      [6.082, 3.756, 0.409, 0.59],
    ]) {
      const x = X(u);
      crown(x, y, z, w, w * 0.599, w * 0.809);
      for (let i = 0; i < 6; i++) {
        const a = (tau * (i + random() * 0.53)) / 6;
        crown(
          x + w * 0.61 * cos(a),
          y + w * (0.106 + random() * 0.263),
          z + w * 0.5 * sin(a),
          w * 0.493,
          w * 0.35,
          w * 0.415,
          7,
        );
      }
      for (let i = 0; i < 13; i++) {
        const a = i * 2.397,
          r = w * (0.25 + random() * 0.723);
        const k = i / 13;
        blade(
          pick([0x288655, lime, 0xb9da57, 0x67ae39]),
          x + r * cos(a) * 0.61,
          y + w * (0.64 - 0.417 * k),
          z + r * sin(a) * 0.58,
          a + 0.303,
          w * 0.719,
          w * 0.146,
          -k * 0.57 * w,
          w * 0.211,
          w * 0.072,
          0.099 * w,
        );
      }
    }
    for (let i = 0; i < 11; i++) {
      const x = X(3.54 + 0.327 * i);
      rosette(
        x,
        3.696 + 0.122 * sin(i * 0.355),
        0.681 + random() * 0.177,
        0.347 + 0.128 * random(),
        i % 4 ? 0 : ivory,
      );
    }
    for (const [u, l] of [
      [6.916, 1.473],
      [6.586, 0.892],
      [5.228, 0.47],
      [3.364, 0.798],
    ]) {
      trailing(X(u), 3.769, 1.042, l, s);
    }
    // Tie the exposed ends of the lintels into the living columns.
    const stem = X(3.045);
    limb(
      cedar,
      [
        [stem, 1.151, 1.045],
        [stem, 2.34, 1.01],
        [X(3.184), 2.902, 1.014],
        [X(3.531), 3.296, 0.939],
      ],
      0.115,
      0.174,
      9,
      10,
      true,
    );
    for (let j = 0; j < 3; j++) {
      const y = 2.558 + j * 0.058;
      turn(
        X(3.092),
        y,
        1.013,
        [
          [-0.035, 0.148, bark],
          [0, 0.178, cane],
          [0.033, 0.16, silk],
        ],
        12,
      );
    }
    rosette(X(3.181), 3.678, 0.494, 0.565, gold);
    rosette(X(3.065), 3.622, 1.022, 0.472, ivory);
    rosette(X(3.453), 3.504, 1.07, 0.394, 0);
    rosette(X(7.05), 2.347, 0.926, 0.561, 0xffb725);
    for (let i = 0; i < 4; i++) {
      const z = 2.361 + 0.639 * i;
      rosette(X(7.474), 1.289 - i * 0.199, z, 0.672 - 0.06 * i, i % 2 ? 0 : 0xff8677);
    }
    finish(s < 0 ? "West • layered canopy and vines" : "East • layered canopy and vines");
  }

  function window() {
    // Relief between the shelf and mullions. Keep the skyline low enough
    // to read from above. The bridge sags between two stilt houses.
    beam(bark, -0.271, 3.388, 2.101, 0.687, 2.132, 0.12, 0, 1);
    beam(0x83e4ed, -0.176, 3.292, 2.094, 0.756, 1.968, 0.076, 0, 1);
    oval(0xfff8b2, 1.133, 2.604, 0.81, 0.251, 0.251, 0.023, 16);
    for (const [x, y, w] of [
      [0.517, 2.739, 0.33],
      [1.689, 2.557, 0.548],
      [2.963, 2.611, 0.241],
    ]) {
      oval(ivory, x, y, 0.824, w, 0.045, 0.019);
      oval(ivory, x - w * 0.221, y + 0.018, 0.832, w * 0.438, 0.127, 0.021);
    }
    for (let i = 0; i < 8; i++) {
      const h = 0.396 + 0.172 * sin(2 * i);
      oval(0x41b59a, 0.021 + 0.427 * i, 1.816, 0.85, 0.364, h, 0.038);
      oval(0x318a72, 0.155 + 0.405 * i, 1.653, 0.881, 0.377, h * 0.991, 0.034);
    }
    function hut(x, y, r) {
      limb(
        bark,
        [
          [x - r * 0.264, 1.176, 0.951],
          [x, y, 0.951],
        ],
        0.122,
        0.068,
        2,
      );
      beam(cane, x - 0.63 * r, x + 0.63 * r, y + r * 0.326, 0.961, 0.722 * r, 0.112, 0, 1);
      beam(cedar, x - 0.84 * r, x + 0.84 * r, y, 1.029, 0.156 * r, 0.132, 0, 1);
      beam(bark, x - 0.389 * r, x - 0.046 * r, y + r * 0.239, 1.024, 0.469 * r, 0.034, 0, 1);
      oval(silk, x + 0.253 * r, y + r * 0.323, 1.031, 0.138 * r, 0.138 * r, 0.023);
      turn(
        x,
        y + r * 0.578,
        0.95,
        [
          [0, r, pine],
          [0.135 * r, r * 0.99, jade],
          [0.471 * r, r * 0.49, lime],
          [0.689 * r, 0, citron],
        ],
        10,
        1,
        0.34,
      );
    }
    hut(0.44, 2.012, 0.51);
    hut(2.65, 2.132, 0.462);
    for (const h of [0, 0.185]) {
      limb(
        h ? cedar : bark,
        [
          [0.814, 2.009 + h, 1.011],
          [1.578, 1.858 + h, 1.011],
          [2.314, 2.131 + h, 1.011],
        ],
        h ? 0.016 : 0.035,
        h ? 0.016 : 0.035,
        11,
        6,
      );
    }
    for (let i = 0; i <= 6; i++) {
      const u = i / 6,
        x = 0.827 + u * 1.461,
        h = 2.012 + 0.119 * u - 0.217 * sin(PI * u);
      limb(
        maple,
        [
          [x, h, 1.024],
          [x, h + 0.209, 1.024],
        ],
        0.019,
        0.019,
        1,
        5,
      );
    }
    for (let i = 0; i < 11; i++) {
      crown(0.023 + 0.302 * i, 1.507 + 0.089 * sin(1.991 * i), 0.954, 0.233, 0.25, 0.129, 7);
    }
    for (const x of [-0.101, 3.191]) {
      limb(
        cedar,
        [
          [x, 1.159, 1.019],
          [x, 2.574, 1.019],
          [x < 1 ? x + 0.48 : x - 0.48, 3.112, 1.019],
        ],
        0.067,
        0.047,
        10,
      );
    }
    beam(maple, 1.331, 3.492, 1.356, 1.14, 0.099, 0.607, 0, 1);
    // The routes meet on the north side of the eastern landmass.
    limb(
      0xffedbd,
      [
        [11.606, 2.248, 1.079],
        [11.886, 2.248, 1.079],
        [11.886, 1.921, 1.079],
      ],
      0.022,
      0.022,
      5,
    );
    oval(gold, 11.886, 2.25, 1.115, 0.137, 0.137, 0.056, 12);
    oval(red, 11.886, 2.25, 1.157, 0.09, 0.09, 0.065, 12);
    oval(ivory, 11.858, 2.287, 1.208, 0.026, 0.026, 0.014);
    finish("North gallery • tree houses, suspension bridge and atlas pin");
  }

  function pad(x, z, vermilion) {
    // The Boy 3 tile and all the seats around the table take footsteps.
    // Round the quilt edges into the floor instead of placing chair backs.
    const c = vermilion ? red : 0xffbb37;
    let last;
    for (const [r, h, tone] of [
      [0.434, 0.002, cedar],
      [0.404, 0.004, silk],
      [0.376, 0.006, c],
      [0.319, 0.01, c],
      [0.267, 0.011, vermilion ? coral : gold],
      [0.106, 0.011, c],
    ]) {
      const row = [];
      for (let j = 0; j < 24; j++) {
        const a = (j * tau) / 24;
        const f = r * (sin(a) ** 4 + cos(a) ** 4) ** -0.25;
        row.push(vertex(x + sin(a) * f, h, z + cos(a) * f * 0.942, tone));
      }
      if (last) connect(last, row);
      last = row;
    }
    connect(last, [vertex(x, 0.011, z, c)]);
    for (const s of sides) {
      blade(silk, x, 0.014, z + 0.132, s > 0 ? -0.611 : PI + 0.611, 0.258, 0.072, 0, 0, 0, -0.039 * s);
    }
    blade(ivory, x, 0.016, z + 0.137, -PI / 2, 0.369, 0.079, 0, 0, 0);
  }

  function seal() {
    const x = 6.5,
      z = 5.704;
    // Fan the veneers out past the ring. Alternate the grain direction
    // between pairs, like the two sides of a feather.
    for (const s of sides) {
      for (let i = -3; i <= 3; i++) {
        const a = 0.276 * i,
          v = s > 0 ? a : PI - a;
        const w = 0.206 - 0.017 * abs(i),
          len = 1.449 - 0.256 * abs(i);
        const u = x + 1.624 * cos(v),
          t = z + 1.624 * sin(v);
        const bend = s * (0.067 + 0.026 * i);
        blade(cedar, u, 0.002, t, v, len, w, 0, 0, 0, bend);
        blade(i % 2 ? 0x89b044 : jade, u, 0.004, t, v, len * 0.938, w * 0.787, 0, 0, 0, bend);
        blade(silk, u, 0.006, t, v, len * 0.862, 0.025, 0, 0, 0, bend);
      }
      for (let i = -3; i <= 2; i++) {
        const a = 0.276 * (i + 0.5) + 0.021,
          d = 2.897 - 0.219 * abs(i + 0.5);
        const u = x + s * d * cos(a),
          t = z + d * sin(a);
        arc(cedar, u, 0.002, t, 0, 0.087, 0, tau, 12);
        arc(i % 2 ? gold : coral, u, 0.004, t, 0, 0.06, 0, tau, 12);
      }
    }

    let outer = 1.77;
    for (const [inner, c] of [
      [1.725, bark],
      [1.649, gold],
      [1.429, pine],
      [1.38, cane],
      [1.316, silk],
      [1.226, cedar],
    ]) {
      arc(c, x, 0.008, z, inner, outer, 0, tau, 84);
      outer = inner;
    }
    for (let i = 0; i < 36; i++) {
      const a = ((i + 0.5) * tau) / 36;
      blade(
        i % 3 ? mint : gold,
        x + 1.571 * sin(a - 0.058),
        0.011,
        z + 1.571 * cos(a - 0.058),
        0.37 - a,
        0.19,
        0.058,
        0,
        0,
        0,
        -0.022,
      );
    }
    arc(0xee4430, x, 0.008, z, 0, outer, PI / 2, PI, 42);
    arc(0xffefc1, x, 0.008, z, 0, outer, -PI / 2, PI, 42);
    for (const a of [0, PI]) {
      arc(a ? coral : gold, x, 0.011, z, 1.085, 1.146, a - 1.369, 2.738, 40);
      arc(a ? 0xffb45b : ivory, x, 0.011, z, 0.986, 1.039, a + 0.156, 1.061, 21);
    }
    stripe(bark, x, 0.011, z, 2.485, 0.15);
    arc(bark, x, 0.014, z, 0.348, 0.446);
    arc(gold, x, 0.014, z, 0.272, 0.348);
    arc(ivory, x, 0.014, z, 0, 0.272);
    for (let v = 0; v < map.height; v++)
      for (let u = 0; u < map.width; u++) {
        const id = map.tile(u, v);
        if (id === 0x226 || id === 0x234) pad(u, v, id === 0x226);
      }
    finish("Marquetry • feathered seal and six silk cushions");
  }

  // Allow the existing occlusion under the fixtures to show through
  // broken patches of window light. Follow the plank direction for grain.
  function floor() {
    const { position, color } = root.getObjectByName("Maple floor • window light and contact shadows")
      .geometry.attributes;
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i),
        z = position.getZ(i);
      const gap = abs(x - 6.5);
      const v = sin(3.4 * x + 2.6 * z) + sin(1.7 * x - 4.3 * z) + 0.61 * cos(5.7 * x + 1.8 * z);
      const dapple = 0.14 * v + 0.123 * cos(2.36 * x + z);
      const edge = T.MathUtils.smoothstep(gap, 1.8, 6.76);
      const light = 0.91 + (dapple - 0.135) * edge + 0.13 * exp(-1.09 * (z - 3.7) ** 2);
      color.setXYZ(
        i,
        color.getX(i) * light,
        color.getY(i) * (0.91 * light + 0.018),
        color.getZ(i) * (0.63 * light + 0.262),
      );
    }
    for (let i = 0; i < 107; i++) {
      const x = -0.139 + random() * 12.92,
        z = 1.5 + (Math.floor(random() * 14) + 0.19 + 0.62 * random()) * 0.5;
      if (map.solid(Math.round(x), Math.round(z)) || hypot(x - 6.5, z - 5.704) < 2.439) continue;
      const tone = new T.Color();
      // Sample a local floor colour so markings stay quiet in shadow.
      let distance = Infinity;
      for (let k = 0; k < position.count; k++) {
        const t = (x - position.getX(k)) ** 2 + (z - position.getZ(k)) ** 2;
        if (t < distance) {
          distance = t;
          tone.fromBufferAttribute(color, k);
        }
      }
      const len = min(13.398 - x, 0.162 + 0.678 * random());
      blade(tone, x, 0.0014, z, 0, len, 0.014, 0, 0, 0, 0.022);
      if (i % 4 === 0) {
        blade(tone, x - 0.072, 0.0014, z + 0.021, 0, len * 0.795, 0.027, 0, 0, 0, 0.044);
      }
    }
    finish("Sawn maple • grain");
  }

  function rail(s) {
    // A miniature of the cable bridge beyond the window. Both sagging
    // ropes stop short of the two exit tiles. Keep the near rim low.
    const X = (u) => 6.5 + u * s,
      z = 8.796;
    const posts = [1.823, 3.991, 6.096];
    for (const u of posts) {
      turn(
        X(u),
        0,
        z,
        [
          [-0.492, 0.131, bark],
          [-0.265, 0.152, cedar],
          [0.294, 0.108, maple],
          [0.357, 0.149, bark],
          [0.411, 0.152, cane],
          [0.453, 0.144, cedar],
          [0.538, 0.141, maple],
          [0.576, 0.181, bark],
          [0.651, 0.183, maple],
          [0.677, 0.157, silk],
          [0.679, 0.108, maple],
          [0.684, 0.087, cane],
          [0.695, 0, maple],
        ],
        10,
      );
      for (let i = 0; i < 3; i++) {
        const h = 0.438 + i * 0.04;
        turn(
          X(u),
          h,
          z,
          [
            [-0.019, 0.144, cedar],
            [0, 0.161, silk],
            [0.021, 0.145, cane],
          ],
          10,
        );
      }
    }
    for (let i = 1; i < posts.length; i++) {
      const left = posts[i - 1],
        len = posts[i] - left;
      const top = (t) => 0.512 - 0.148 * sin(PI * t);
      limb(
        cane,
        [0, 0.25, 0.5, 0.75, 1].map((t) => [X(left + t * len), top(t), z]),
        0.041,
        0.041,
        11,
      );
      for (let j = 1; j < 7; j++) {
        const t = j / 7,
          x = X(left + t * len);
        limb(
          cedar,
          [
            [x, 0.278, z],
            [x, top(t), z],
          ],
          0.022,
          0.022,
          1,
          5,
        );
      }
    }
    // Keep the highest leaves over the blocked pots in the two corners.
    for (const [u, y, v, r] of [
      [6.817, 0.493, 8.315, 0.509],
      [7.224, 0.493, 7.726, 0.56],
      [7.504, 0.579, 7.165, 0.577],
      [6.404, 0.273, 8.822, 0.439],
      [5.78, 0.242, 8.899, 0.388],
    ]) {
      rosette(X(u), y, v, r, u > 7 ? ivory : 0xff9973);
    }
    // Split fern fronds curl back down over the cut edge of the gallery.
    for (let j = 0; j < 4; j++) {
      const z0 = 3.834 + j * 1.374;
      if (s < 0 && z0 > 5 && z0 < 7) continue;
      for (const a of [-1, 1]) {
        const stem = (t) => [
          X(7.33 + 0.44 * t),
          0.588 + 0.389 * sin(PI * t) - t * t * 0.399,
          z0 + a * t * 0.622,
        ];
        limb(fern, [0, 0.25, 0.5, 0.75, 1].map(stem), 0.026, 0.011);
        for (let i = 1; i < 7; i++)
          for (const d of sides) {
            const t = i / 7;
            blade(
              d > 0 ? lime : 0x418f48,
              ...stem(t),
              Math.atan2(0.622 * a, 0.44 * s) + d * 0.977,
              0.414 - 0.173 * t,
              0.085 - t * 0.038,
              -0.134,
              0.094,
              0.041,
              0.036,
            );
          }
      }
    }
    finish(s < 0 ? "West • rope gallery and ferns" : "East • rope gallery and ferns");
  }

  // Carved aprons on the red lacquer counter. The open service pad and
  // bell stay aligned with the nurse's south-facing interaction tile.
  function counter() {
    beam(cedar, 3.825, 9.175, 0.236, 3.406, 0.142, 0.077, 0, 1);
    beam(maple, 3.826, 9.174, 0.695, 3.419, 0.133, 0.091, 0, 1);
    for (let i = 0; i < 4; i++) {
      const x = 4.55 + 1.297 * i;
      at(
        x,
        0.457,
        3.475,
        () => {
          for (const s of sides) {
            blade(gold, s * 0.077, 0.009, 0, s === 1 ? 0 : PI, 0.409, 0.078, 0.009, 0.013, 0.02, 0.043 * s);
            blade(
              mint,
              s * 0.086,
              0.014,
              0.022,
              s === 1 ? 0.159 : PI - 0.159,
              0.295,
              0.054,
              0.011,
              0.017,
              0.017,
              0.028 * s,
            );
          }
          oval(gold, 0, 0.059, 0, 0.094, 0.037, 0.094);
          oval(pine, 0, 0.085, 0, 0.056, 0.028, 0.056);
        },
        PI / 2,
      );
    }
    // Bookend figurine carved from a single cedar offcut.
    at(
      11.117,
      0.963,
      6.093,
      () => {
        turn(0, 0, 0, [
          [0, 0.111, bark],
          [0.053, 0.144, maple],
          [0.081, 0.108, cane],
          [0.087, 0, cane],
        ]);
        oval(maple, 0, 0.172, 0, 0.113, 0.131, 0.162, 12);
        oval(cane, 0, 0.306, 0.079, 0.121, 0.124, 0.114, 10);
        for (const s of sides) {
          oval(ink, s * 0.083, 0.323, 0.161, 0.021, 0.025, 0.016);
          blade(cedar, s * 0.062, 0.189, 0.08, -PI / 2 + s * 0.245, 0.29, 0.063, -0.037, 0.044, 0.053);
        }
        limb(
          gold,
          [
            [0, 0.281, 0.165],
            [0, 0.269, 0.271],
          ],
          0.059,
          0.006,
          1,
          7,
        );
        blade(cedar, 0, 0.151, -0.089, -PI / 2, 0.23, 0.067, 0.113, 0.029, 0.023);
      },
      0,
      -0.587,
    );
    finish("Carved aprons and cedar finch");
  }

  floor();
  seal();
  shell();
  window();
  crest();
  counter();
  for (const s of sides) {
    garden(s);
    rail(s);
  }
}
