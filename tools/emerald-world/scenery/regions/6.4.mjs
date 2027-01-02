import center from "./center.mjs";

export const name = "Verdanturf Town Pokémon Center 1F";
export const indoor = true;
// The field resolves Nurse, Gentleman, Expert M and the Fury Cutter tutor
// from the live graphics IDs. These are their town rig fallbacks.
export const actors = { 1: 4, 2: 8, 3: 2, 4: 3 };

export default function verdanturf(brush) {
  const { T, root, map, random } = brush;
  const { PI, sin, cos, abs, min, max, exp, hypot } = Math;
  const tau = 2 * PI,
    half = PI / 2,
    sides = [-1, 1];
  const ink = 0x1e2b40,
    plum = 0x532638,
    walnut = 0x76332a,
    cedar = 0xaf512b;
  const oak = 0xd87b39,
    honey = 0xf7a347,
    brass = 0xffbc4d,
    gold = 0xffdf82;
  const linen = 0xffe6af,
    cream = 0xfff6d6,
    pearl = 0xfffbed;
  const wine = 0x87213b,
    ruby = 0xd32b48,
    poppy = 0xef3d39,
    coral = 0xff7455;
  const pine = 0x124447,
    jade = 0x12796e,
    mint = 0x6dd8ad,
    foam = 0xbcffdc;
  const rose = 0xfb4760,
    blush = 0xff9c97,
    peach = 0xffae69;
  const hot = new T.Color(2.4, 1.64, 0.66),
    amber = new T.Color(1.86, 0.49, 0.078);
  const mix = (a, b, t) => new T.Color(a).lerp(new T.Color(b), t);
  const pick = (a) => a[Math.floor(random() * a.length)];

  // LAYOUT_POKEMON_CENTER_1F. Keep the shared landings, floor, atlas,
  // pulse sign, PCs and reading table. Replace complete furnishing groups
  // so there are no duplicate surfaces underneath the new joinery.
  center(brush, {
    view: "Verdanturf",
    enamel: jade,
    lining: mint,
    bloom: rose,
    sky: 0x7edfeb,
    hills: 0x78b548,
    roof: 0xce3343,
  });
  const material = root.getObjectByName("Window • Verdanturf").material;
  for (const label of [
    "Window • Verdanturf",
    "Bookshelf • travel guides",
    "Reception • ruby beacons and bell",
    "Restoration bay • six ports",
    "Marquetry • sun seal and quilted seats",
  ]) {
    const mesh = root.getObjectByName(label);
    mesh.removeFromParent();
    mesh.geometry.dispose();
  }

  // Share vertices around each moulding, keeping the flat caps separate
  // from the curved edges. Bake into one indexed mesh per area for region.mjs.
  const positions = [],
    normals = [],
    colors = [],
    indices = [];
  const frame = new T.Matrix4(),
    p = new T.Vector3(),
    n = new T.Vector3(),
    tint = new T.Color();
  function place(x, y, z, draw, pitch = 0, yaw = 0, roll = 0) {
    const parent = frame.clone();
    frame.makeRotationFromEuler(new T.Euler(pitch, yaw, roll, "YXZ"));
    frame.setPosition(x, y, z).premultiply(parent);
    draw();
    frame.copy(parent);
  }
  function point(x, y, z, nx, ny, nz, color, value = 1) {
    const i = positions.length / 3;
    p.set(x, y, z).applyMatrix4(frame).toArray(positions, positions.length);
    n.set(nx, ny, nz).transformDirection(frame).toArray(normals, normals.length);
    const k = value * (0.89 + 0.11 * n.y + 0.05 * n.z);
    tint.set(color);
    colors.push(tint.r * k, tint.g * k, tint.b * (0.16 + 0.84 * k));
    return i;
  }
  const quad = (a, b, c, d) => indices.push(a, b, c, a, c, d);
  function finish(name) {
    const g = new T.BufferGeometry();
    for (const [attr, data] of Object.entries({ position: positions, normal: normals, color: colors }))
      g.setAttribute(attr, new T.Float32BufferAttribute(data, 3));
    g.setIndex(indices);
    const mesh = new T.Mesh(g, material);
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = true;
    root.add(mesh);
    positions.length = normals.length = colors.length = indices.length = 0;
  }
  // Cross sections are [height, radius, finish, normal elevation, value].
  // Straight runs between quarter turns give the same profile to the long
  // counter and its turned metal fittings. The last row closes the surface.
  function profile(x, z, rows, count = 16, dx = 0, dz = 0) {
    const rectangular = dx || dz,
      size = rectangular ? count + 4 : count;
    let prev;
    for (const [y, radius, color, angle = 0, light = 1] of rows) {
      const start = positions.length / 3;
      if (!radius) {
        const center = point(x, y, z, 0, 1, 0, color, light);
        for (let i = 0; i < size; i++) indices.push(center, prev + i, prev + ((i + 1) % size));
        return;
      }
      for (let i = 0; i < size; i++) {
        const corner = Math.floor((i * 4) / size);
        const a = (tau * (rectangular ? i - corner : i)) / count;
        const u = sin(a),
          v = cos(a);
        point(
          x + (corner < 2 ? dx : -dx) + radius * u,
          y,
          z + (corner === 0 || corner === 3 ? dz : -dz) + radius * v,
          u * cos(angle),
          sin(angle),
          v * cos(angle),
          color,
          light,
        );
        if (prev !== undefined) {
          const j = (i + 1) % size;
          quad(prev + i, prev + j, start + j, start + i);
        }
      }
      prev = start;
    }
  }
  function pad(x, y, z, w, h, d, r, c) {
    r = min(r, w * 0.48, d * 0.48);
    const b = min(r * 0.68, h * 0.34, 0.034),
      low = y - h / 2,
      high = y + h / 2;
    profile(
      x,
      z,
      [
        [low, r - b, c, -0.96, 0.63],
        [low + b, r, c, 0, 0.83],
        [high - b, r, c],
        [high, r - b, c, half, 1.12],
        [high, 0, c, half, 1.02],
      ],
      r > 0.28 ? 16 : r > 0.08 ? 8 : 4,
      w / 2 - r,
      d / 2 - r,
    );
  }
  const panel = (x, y, z, w, h, d, r, c) => place(x, y, z, () => pad(0, 0, 0, w, d, h, r, c), half);
  const box = new T.BoxGeometry();
  function bar(x, y, z, w, h, d, c) {
    const start = positions.length / 3,
      { position: a, normal: b } = box.attributes;
    for (let i = 0; i < a.count; i++)
      point(
        x + w * a.getX(i),
        y + h * a.getY(i),
        z + d * a.getZ(i),
        b.getX(i),
        b.getY(i),
        b.getZ(i),
        c,
        0.92 + a.getY(i) * 0.22,
      );
    for (const i of box.index.array) indices.push(start + i);
  }
  function oval(x, y, z, rx, ry, rz, c, count = 8) {
    const start = point(x, y - ry, z, 0, -1, 0, c, 0.55);
    for (let j = 1; j < count / 2; j++) {
      const a = (tau * j) / count - half,
        v = sin(a);
      for (let i = 0; i < count; i++) {
        const u = sin((i * tau) / count) * cos(a),
          t = cos((i * tau) / count) * cos(a);
        const k = point(x + rx * u, y + ry * v, z + rz * t, u / rx, v / ry, t / rz, c, 0.94 + 0.25 * v);
        const l = i === count - 1 ? k + 1 - count : k + 1;
        if (j === 1) indices.push(start, l, k);
        else quad(k - count, l - count, l, k);
      }
    }
    const top = point(x, y + ry, z, 0, 1, 0, c, 1.23);
    for (let i = 0; i < count; i++) indices.push(top, top - count + i, top - count + ((i + 1) % count));
  }
  function stem(path, r, c, steps = 9) {
    const curve = new T.CatmullRomCurve3(path.map((a) => new T.Vector3(...a)));
    const g = new T.TubeGeometry(curve, steps, r, 5);
    const start = positions.length / 3,
      { position: a, normal: b } = g.attributes;
    for (let i = 0; i < a.count; i++)
      point(a.getX(i), a.getY(i), a.getZ(i), b.getX(i), b.getY(i), b.getZ(i), c);
    for (const i of g.index.array) indices.push(i + start);
    g.dispose();
  }

  // Split leaves with a folded midrib. Flatten the very same silhouettes
  // for the little pieces of dyed veneer around the floor seal.
  function leaf(x, y, z, a, length, width, rise, arch, c) {
    const u = cos(a),
      v = sin(a);
    function at(t, s, shade) {
      const b = 4 * t * (1 - t),
        slope = (rise + 4 * arch * (1 - 2 * t)) / length;
      const fold = arch ? 0.48 * s : 0;
      return point(
        x + u * length * t - v * width * s,
        y + t * rise + arch * b * (s ? 0.68 : 1),
        z + v * length * t + u * width * s,
        -u * slope - v * fold,
        1,
        -v * slope + u * fold,
        c,
        shade,
      );
    }
    const base = at(0, 0, 0.57),
      tip = at(1, 0, 1.12);
    for (const s of sides) {
      const a = at(0.33, s * 0.93, s < 0 ? 0.89 : 0.64);
      const b = at(0.64, s * 0.86, s < 0 ? 1.15 : 0.85),
        m = at(0.5, 0, 1.21);
      if (s > 0) indices.push(base, a, m, a, b, m, b, tip, m);
      else indices.push(base, m, a, a, m, b, b, m, tip);
    }
  }
  // Garden roses like those outside. Two whorls cup the bud, then turn
  // out at the lip. Tip the blooms toward both the aisle and the camera.
  function bloom(x, y, z, r, c, tilt = 0.64) {
    const phase = random() * tau;
    const edge = mix(c, pearl, 0.46),
      throat = mix(c, wine, 0.67);
    place(
      x,
      y,
      z,
      () => {
        for (let j = 0; j < 9; j++) {
          const inside = j >= 5,
            a = phase + (inside ? j * half + 0.66 : (j * tau) / 5);
          const w = inside ? 0.61 : 1,
            h = inside ? 0.46 : 0.17;
          const petal = (offset, d, lift, front, co) => {
            const u = sin(a + offset),
              v = cos(a + offset);
            return point(r * w * u * d, r * lift, r * w * v * d, u * front, 1, v * front, co);
          };
          const i = petal(0, 0.09, -0.32, -0.65, throat);
          petal(-0.88, 0.65, h * 0.68, -0.14, c);
          petal(-0.42, 0.97, h + 0.13, 0.32, edge);
          petal(0.17, 1, h + 0.18, 0.45, edge);
          petal(0.67, 0.87, h + 0.1, 0.19, c);
          petal(0.92, 0.52, h * 0.76, -0.48, c);
          petal(0.02, 0.61, h - 0.18, -0.53, mix(c, throat, 0.36));
          for (let k = 0; k < 6; k++) indices.push(i + 6, i + k, i + ((k + 1) % 6));
        }
        oval(0, 0.48 * r, 0, 0.285 * r, 0.22 * r, 0.285 * r, mix(c, brass, 0.4), 6);
      },
      tilt,
      random() * 0.74 - 0.37,
    );
  }
  function spray(x, y, z, size, flowers) {
    const phase = random() * tau;
    for (let i = 0; i < 15; i++) {
      const t = i / 15;
      leaf(
        x,
        y,
        z,
        phase + 2.4 * i,
        size * (1.18 - t * 0.6),
        size * (0.15 + 0.11 * random()),
        size * (t - 0.35),
        size * (0.33 + 0.2 * random()),
        pick([0x337856, 0x579f3d, 0x91bc3b, 0x69b247]),
      );
    }
    for (let i = 0; i < flowers.length; i++) {
      const a = phase + 2.4 * i,
        d = i ? 0.66 * size : 0;
      const u = x + cos(a) * d,
        v = z + sin(a) * d;
      const h = y + size * (i ? 0.43 + 0.18 * random() : 0.96);
      stem(
        [
          [x, y, z],
          [x + 0.42 * (u - x), y + 0.33 * size, z + 0.42 * (v - z)],
          [u, h, v],
        ],
        size * 0.044,
        pine,
        3,
      );
      bloom(u, h, v, size * (i ? 0.37 : 0.49), flowers[i], 0.42 + 0.39 * random());
    }
  }

  function drawer(x, y, z, w, h) {
    panel(x, y, z, w, h, 0.062, 0.065, walnut);
    panel(x, y + 0.009, z + 0.035, w - 0.071, h - 0.062, 0.034, 0.05, cedar);
    bar(x, y + h * 0.5 - 0.047, z + 0.056, w - 0.16, 0.017, 0.01, honey);
    panel(x, y, z + 0.062, 0.247, 0.113, 0.027, 0.044, plum);
    oval(x, y, z + 0.089, 0.083, 0.047, 0.055, brass);
  }
  function planter(x, y, z, r) {
    profile(x, z, [
      [y, 0.61 * r, plum],
      [y + 0.14 * r, 0.75 * r, brass],
      [y + 0.26 * r, 0.69 * r, pine],
      [y + 0.61 * r, 0.97 * r, jade],
      [y + 0.82 * r, 0.94 * r, mint, 0.18],
      [y + 0.89 * r, r, honey],
      [y + 1.02 * r, r, gold, 0.85],
      [y + 1.02 * r, 0.84 * r, cream, half],
      [y + 0.96 * r, 0.77 * r, walnut, half],
      [y + 0.96 * r, 0, plum],
    ]);
    spray(x, y + r, z, 1.33 * r, [blush, rose, cream, poppy, peach, rose]);
  }
  function reception() {
    // The two returns end at x=4 and x=9. Leave the space behind the
    // counter open at (7,2), including the turn toward the six sockets.
    for (const x of [4, 9]) {
      pad(x, 0.423, 1.813, 0.864, 0.846, 2.196, 0.17, walnut);
      pad(x, 0.636, 1.846, 0.896, 0.414, 2.15, 0.155, cedar);
      pad(x, 0.839, 1.782, 0.93, 0.093, 2.285, 0.193, brass);
      pad(x, 0.912, 1.772, 0.954, 0.096, 2.281, 0.198, cream);
      pad(x, 0.961, 1.857, 0.71, 0.025, 1.253, 0.271, jade);
      // Tilt the enamel shades towards the lobby, leaving a narrow strip
      // of amber glass between the shade and the copper socket.
      profile(
        x,
        1.805,
        [
          [0.973, 0.335, pine],
          [1.024, 0.343, honey],
          [1.064, 0.305, gold, 0.72],
          [1.094, 0.247, wine],
          [1.145, 0.228, amber],
          [1.15, 0, hot],
        ],
        20,
      );
      place(
        x,
        1.367,
        1.805,
        () => {
          profile(
            0,
            0,
            [
              [-0.29, 0.024, honey, -1.5],
              [-0.241, 0.163, linen, -0.97],
              [-0.165, 0.238, cream, -0.6],
              [-0.048, 0.285, hot, -0.21],
              [-0.041, 0.293, ink],
              [0.041, 0.293, ink],
              [0.056, 0.281, ruby],
              [0.153, 0.248, poppy, 0.54],
              [0.247, 0.154, poppy, 1],
              [0.293, 0, coral],
            ],
            20,
          );
          oval(0, 0, 0.284, 0.112, 0.112, 0.039, ink, 12);
          oval(0, 0, 0.315, 0.069, 0.069, 0.032, hot, 12);
          oval(-0.116, 0.182, 0.191, 0.043, 0.024, 0.028, linen);
        },
        -0.79,
      );
    }
    pad(6.5, 0.112, 2.98, 5.66, 0.224, 0.694, 0.253, plum);
    pad(6.5, 0.197, 2.98, 5.79, 0.066, 0.751, 0.276, amber);
    pad(6.5, 0.457, 2.98, 5.822, 0.478, 0.779, 0.301, walnut);
    for (const x of [4.391, 5.422, 8.609]) drawer(x, 0.443, 3.38, 0.99, 0.391);
    for (const x of [3.991, 4.906, 5.951, 8.054, 9.088])
      panel(x, 0.448, 3.372, 0.065, 0.448, 0.071, 0.024, honey);
    panel(7, 0.444, 3.389, 2.023, 0.426, 0.08, 0.159, brass);
    panel(7, 0.444, 3.429, 1.94, 0.356, 0.053, 0.154, jade);
    for (const s of sides) {
      for (let i = 0; i < 3; i++) {
        place(
          7 + s * (0.308 + i * 0.193),
          0.444,
          3.464,
          () => oval(0, 0, 0, 0.133, 0.048, 0.025, i ? mint : gold),
          0,
          0,
          s * (i % 2 ? -0.49 : 0.49),
        );
      }
    }
    bar(7, 0.444, 3.465, 0.268, 0.094, 0.027, cream);
    bar(7, 0.444, 3.467, 0.094, 0.268, 0.027, cream);
    // Bullnose marble above two continuous bands of lacquer. The inset
    // leather pad is over metatile 205, offset from the room centre.
    profile(
      6.5,
      3,
      [
        [0.663, 0.312, plum],
        [0.711, 0.367, wine],
        [0.757, 0.393, ruby],
        [0.81, 0.401, poppy],
        [0.84, 0.395, brass],
        [0.867, 0.393, gold],
        [0.881, 0.413, honey],
        [0.931, 0.422, linen],
        [0.966, 0.404, cream, 0.75],
        [0.982, 0.367, pearl, half],
        [0.982, 0.323, cream, half],
        [0.982, 0.287, honey, half],
        [0.982, 0.272, gold, half],
        [0.982, 0.255, linen, half],
        [0.982, 0, cream],
      ],
      24,
      2.562,
      0.07,
    );
    for (const x of [4.081, 8.919]) {
      pad(x, 0.988, 3, 0.777, 0.019, 0.708, 0.303, wine);
      planter(x, 0.996, 3, 0.324);
    }
    pad(7, 0.996, 3, 1.433, 0.031, 0.754, 0.249, pine);
    pad(7, 1.014, 3, 1.323, 0.018, 0.658, 0.217, brass);
    pad(7, 1.026, 3, 1.261, 0.015, 0.596, 0.206, jade);
    pad(7, 1.037, 3, 0.784, 0.015, 0.503, 0.179, pearl);
    bar(7, 1.049, 3, 0.365, 0.011, 0.123, ruby);
    bar(7, 1.051, 3, 0.123, 0.011, 0.352, ruby);
    for (const s of sides) {
      for (let j = -1; j <= 1; j++)
        leaf(7 + s * 0.505, 1.038, 3.093, j * 0.46 - half, 0.181, 0.033, 0, 0, gold);
    }
    // Call bell, felt base and a red enamel plunger.
    profile(6.014, 3.053, [
      [0.982, 0.203, wine],
      [1.026, 0.204, ruby],
      [1.044, 0.172, ink, 0.95],
      [1.061, 0.163, honey],
      [1.133, 0.145, brass, 0.4],
      [1.195, 0.103, gold, 0.97],
      [1.213, 0.032, cream, half],
      [1.261, 0.032, walnut],
      [1.268, 0, brass],
    ]);
    oval(6.014, 1.275, 3.053, 0.079, 0.04, 0.079, poppy);
    place(
      5.212,
      0.986,
      2.985,
      () => {
        pad(0, 0.026, 0, 0.656, 0.056, 0.633, 0.058, wine);
        bar(0, 0.073, 0, 0.584, 0.057, 0.566, linen);
        bar(0, 0.106, 0, 0.578, 0.016, 0.56, pearl);
        for (let i = 0; i < 4; i++) {
          const z = -0.103 + i * 0.09;
          bar(-0.182, 0.119, z, 0.059, 0.009, 0.052, i === 3 ? rose : jade);
          bar(0.071, 0.119, z, 0.317, 0.009, 0.024, i === 3 ? coral : pine);
        }
        for (const x of [-0.147, 0, 0.147]) oval(x, 0.113, -0.251, 0.023, 0.038, 0.056, brass);
        bar(0.394, 0.024, 0.033, 0.047, 0.047, 0.511, jade);
        bar(0.394, 0.024, -0.222, 0.05, 0.049, 0.114, brass);
      },
      0,
      -0.218,
    );
    finish("Rosewood reception • patient ledger and call bell");
  }

  function healer() {
    // An open cradle with a bank of six *empty* wells. Recess the lit
    // centres below the gold collars so the machine reads even in shadow.
    const x = 5.485;
    pad(x, 0.679, 1.797, 1.796, 1.358, 1.331, 0.183, pine);
    pad(x, 1.139, 1.834, 1.871, 0.426, 1.26, 0.207, jade);
    panel(x, 1.182, 2.459, 1.379, 0.214, 0.05, 0.087, ink);
    for (let i = -2; i <= 2; i++)
      panel(x + i * 0.254, 1.177, 2.485, 0.196, 0.071, 0.032, 0.032, i ? amber : hot);
    place(
      x,
      1.46,
      1.824,
      () => {
        pad(0, -0.047, 0, 1.946, 0.196, 1.274, 0.251, honey);
        pad(0, 0.034, 0, 1.941, 0.168, 1.296, 0.262, pearl);
        pad(0, 0.119, 0, 1.776, 0.055, 1.133, 0.202, wine);
        pad(0, 0.148, 0, 1.685, 0.037, 1.071, 0.192, plum);
        for (const dx of [-0.528, 0, 0.528])
          for (const dz of [-0.248, 0.248]) {
            profile(
              dx,
              dz,
              [
                [0.163, 0.241, ruby],
                [0.194, 0.239, coral, 0.343],
                [0.225, 0.207, brass, 0.93],
                [0.231, 0.188, hot, half],
                [0.226, 0.158, amber, 2.08],
                [0.193, 0.134, wine, 2.64],
                [0.192, 0.114, amber, 1.78],
                [0.208, 0.081, hot, 1.16],
                [0.219, 0, hot],
              ],
              20,
            );
          }
      },
      0.128,
    );
    for (const s of sides) {
      const u = x + 0.863 * s;
      pad(u, 1.611, 1.156, 0.261, 0.931, 0.441, 0.103, linen);
      panel(u, 1.853, 1.373, 0.144, 0.38, 0.061, 0.071, ruby);
      for (let j = 0; j < 3; j++) bar(u, 1.756 + 0.096 * j, 1.411, 0.091, 0.049, 0.022, hot);
    }
    // Curved lamp hood with a continuous amber reflector and porcelain lip.
    // Sweep across the rear of the tray, clear of both rows of sockets.
    const hood = [
      [-0.224, -0.096, pine, -1, 0],
      [-0.216, 0.074, wine, -0.71, 0.71],
      [-0.119, 0.114, ruby, -0.22, 0.97],
      [0.118, 0.112, poppy, 0.27, 0.96],
      [0.211, 0.063, coral, 0.65, 0.76],
      [0.248, 0.013, gold, 0.98, 0.2],
      [0.244, -0.054, hot, 1, -0.1],
      [0.185, -0.106, amber, 0.44, -0.9],
      [-0.194, -0.108, wine, 0, -1],
      [-0.224, -0.096, pine, -0.35, -0.94],
    ];
    for (let i = 0; i <= 20; i++) {
      const u = (i - 10) * 0.1,
        y = 2.248 - 0.233 * u * u;
      for (const [j, [z, dy, c, nz, ny]] of hood.entries()) {
        const k = point(x + u, y + dy, 1.141 + z, 0.466 * u * ny, ny, nz, c);
        if (i && j) quad(k - hood.length - 1, k - hood.length, k, k - 1);
      }
    }
    for (const s of sides) {
      const end = positions.length / 3;
      for (const [z, dy] of hood.slice(0, -1)) point(x + s, 2.015 + dy, 1.141 + z, s, 0, 0, ruby);
      for (let j = 1; j < hood.length - 2; j++) {
        if (s > 0) indices.push(end, end + j, end + j + 1);
        else indices.push(end, end + j + 1, end + j);
      }
    }
    finish("Healing bay • amber reflector and six warm wells");
  }

  function window() {
    // A splayed bay above the travel guides. Build the view in successive
    // planes, from a warm horizon through the Rusturf pass to the rose hedge.
    place(
      1.53,
      0,
      1.174,
      () => {
        const arch = (u) => 3.014 - 0.594 * u * u;
        function strip(z, bottom, top, low, high, w = 1.71) {
          for (let i = -24; i <= 24; i++) {
            const u = i / 24;
            const k = point(w * u, bottom(u), z, 0, 0, 1, low);
            point(w * u, top(u), z, 0, 0, 1, high);
            if (i > -24) quad(k - 2, k, k + 1, k - 1);
          }
        }
        // A peach haze below the cooler crown of the glass.
        strip(
          0,
          () => 1.13,
          () => 2.24,
          0xf7c487,
          0xffe5aa,
        );
        strip(0, () => 2.24, arch, 0xffe5aa, 0x61bfea);
        oval(0.116, 2.51, 0.028, 0.231, 0.231, 0.019, hot, 18);
        for (const [x, y, w] of [
          [-1.143, 2.509, 0.28],
          [-0.36, 2.645, 0.35],
          [1.065, 2.388, 0.416],
        ]) {
          oval(x, y, 0.041, w, 0.051, 0.018, cream);
          oval(x - 0.11 * w, y + 0.041, 0.046, w * 0.47, 0.126, 0.017, pearl);
        }
        const hill = (u) => 2.08 + 0.081 * sin(u * 14) + 0.13 * cos(6 * u) + 0.05 * sin(31 * u);
        strip(0.071, () => 1.21, hill, 0x4b98a0, 0x6dbec4);
        strip(
          0.084,
          () => 1.21,
          (u) => 1.844 + 0.269 * cos(4.8 * u + 2.5) + 0.066 * sin(u * 14),
          jade,
          0x68ad73,
        );
        const pass = (u) => 1.75 + 0.439 * cos(u * half);
        strip(0.103, () => 1.214, pass, 0x408656, 0xc4d958);
        strip(
          0.112,
          () => 1.214,
          (u) => 1.84 + 0.16 * sin(5 * u + 0.23),
          0x468a54,
          0x8ec946,
        );

        // Tall, split planes of foliage pick up the sun on the pass side.
        for (const [x, y, h, w] of [
          [-1.427, 1.68, 0.46, 0.108],
          [-1.27, 1.7, 0.61, 0.091],
          [-0.676, 1.74, 0.42, 0.077],
          [-0.568, 1.72, 0.29, 0.063],
          [0.803, 1.86, 0.44, 0.088],
          [0.948, 1.79, 0.62, 0.115],
          [1.102, 1.77, 0.38, 0.073],
        ]) {
          bar(x, y - 0.097, 0.127, w * 0.38, 0.213, 0.009, walnut);
          const base = point(x, y - 0.053, 0.132, 0, 0, 1, pine);
          const mid = point(x, y + h * 0.39, 0.151, 0, 0.2, 1, 0x40905c);
          const tip = point(x - 0.014, y + h, 0.132, 0, 0.3, 1, 0xb1d95c);
          for (const s of sides) {
            const lit = s * x < 0;
            const l = point(x + s * w, y + h * 0.08, 0.128, s * 0.6, 0, 0.8, lit ? 0x73b647 : pine);
            const r = point(x + s * w * 0.62, y + h * 0.74, 0.131, s * 0.6, 0, 0.8, lit ? 0xbedc58 : jade);
            if (s > 0) indices.push(base, l, mid, mid, l, r, mid, r, tip);
            else indices.push(base, mid, l, mid, r, l, mid, tip, r);
          }
        }
        place(-0.966, 0, 0.12, () => {
          const tunnel = (u) => 1.852 + 0.165 * Math.sqrt(max(0, 1 - u * u));
          strip(0.017, () => 1.556, tunnel, 0x854453, ink, 0.167);
          for (const s of sides) bar(0.2 * s, 1.748, 0.025, 0.076, 0.221, 0.02, cedar);
          // Wedge stones follow the opening, with a proud limestone key.
          for (let j = -3; j <= 3; j++) {
            const stone = (t, r, z, c) => {
              const a = ((j + t) * PI) / 7;
              return point(r * sin(a), 1.852 + r * cos(a), z, 0, 0, 1, c);
            };
            const rim = j ? 0.235 : 0.26,
              c = j ? (j % 2 ? oak : honey) : cream;
            quad(
              stone(-0.49, 0.162, 0.026, cedar),
              stone(0.49, 0.162, 0.026, oak),
              stone(0.49, rim, 0.035, c),
              stone(-0.49, rim, 0.035, j ? linen : pearl),
            );
          }
        });
        strip(
          0.158,
          () => 1.131,
          (u) => 1.64 + 0.081 * cos(u * 4),
          0x399257,
          0xc5df5c,
        );
        // Taper the track into the doorway and let it turn behind the roses.
        for (let i = 0; i <= 18; i++) {
          const t = i / 18,
            w = 0.055 + 0.237 * t * t;
          const x = -0.966 + 0.486 * sin(PI * t) * sin(PI * t),
            y = 1.658 - 0.527 * t;
          const k = point(x - w, y, 0.169, 0, 0, 1, 0xe79b48);
          point(x + w * 0.41, y, 0.169, 0, 0, 1, cream);
          point(x + w, y, 0.169, 0, 0, 1, gold);
          if (i) {
            quad(k - 3, k, k + 1, k - 2);
            quad(k - 2, k + 1, k + 2, k - 1);
          }
        }
        for (let i = 0; i < 30; i++) {
          const x = -1.636 + i * 0.111;
          if (x < -0.34 && x > -1.22) continue;
          const y = 1.499 + 0.179 * random() + 0.281 * sin(x * 2.67);
          oval(x, y, 0.188, 0.104, 0.193 + random() * 0.11, 0.036, pick([0x589b42, 0x498844, 0x94c443]));
          for (let j = 0; j < 2; j++)
            oval(
              x + 0.052 * j,
              y + 0.173 * random(),
              0.224,
              0.035,
              0.036,
              0.019,
              pick([rose, cream, coral]),
              6,
            );
        }
        const curve = Array.from({ length: 13 }, (_, i) => {
          const u = i / 6 - 1;
          return [1.734 * u, arch(u), 0.103];
        });
        for (const s of sides) {
          bar(s * 1.738, 1.785, 0.11, 0.19, 1.304, 0.261, walnut);
          bar(s * 1.702, 1.779, 0.237, 0.061, 1.27, 0.049, brass);
          bar(s * 0.487, 2.103, 0.236, 0.082, 1.537, 0.09, cedar);
          bar(s * 0.487, 2.103, 0.282, 0.038, 1.536, 0.033, cream);
          stem(
            [
              [s * 0.487, 2.081, 0.254],
              [s * 0.646, 2.346, 0.254],
              [s * 0.985, 2.51, 0.245],
              [s * 1.327, 2.476, 0.217],
              [s * 1.711, 2.184, 0.201],
            ],
            0.033,
            gold,
          );
        }
        stem(curve, 0.128, walnut, 28);
        stem(
          curve.map(([x, y]) => [x, y, 0.209]),
          0.066,
          honey,
          28,
        );
        stem(
          curve.map(([x, y]) => [x, y - 0.037, 0.273]),
          0.027,
          linen,
          28,
        );
      },
      -0.144,
    );
    finish("Bay window • Rusturf pass and rose garden");
  }

  function cabinetry() {
    // Book metatiles 271/272 at (2,1) and (3,1). Keep the shelf fronts
    // within the first row and the map at (11–12,1) visible above the files.
    const x = 2.442;
    pad(x, 0.637, 0.928, 2.043, 1.274, 0.613, 0.133, plum);
    for (const y of [0.106, 0.584, 1.237]) pad(x, y, 1.043, 2.061, 0.094, 0.814, 0.081, cedar);
    for (const s of sides) {
      const u = x + 0.944 * s;
      pad(u, 0.656, 1.178, 0.153, 1.151, 0.48, 0.066, walnut);
      panel(u, 0.674, 1.413, 0.078, 1.03, 0.042, 0.03, oak);
      drawer(x + 0.426 * s, 0.347, 1.359, 0.815, 0.322);
      for (const y of [0.212, 1.114]) bar(u, y, 1.194, 0.171, 0.049, 0.496, brass);
    }
    for (let i = 0; i < 11; i++) {
      const c = pick([wine, jade, 0x48899f, ruby, honey, 0x799849]);
      const h = 0.361 + random() * 0.169,
        z = 1.275 - 0.03 * random();
      place(
        1.659 + 0.137 * i,
        0.64,
        z,
        () => {
          pad(0, h / 2, 0, 0.131, h, 0.299, 0.028, c);
          for (const y of [0.061, h - 0.069]) bar(0, y, 0.15, 0.117, 0.024, 0.012, gold);
          bar(0, h * 0.527, 0.15, 0.051, 0.084, 0.012, linen);
        },
        0,
        0,
        i > 7 ? -0.338 : 0.01,
      );
    }
    pad(x, 1.289, 1.046, 2.09, 0.089, 0.84, 0.079, brass);
    pad(x, 1.345, 1.037, 2.106, 0.101, 0.874, 0.092, oak);
    // A pair of guidebooks and a footed bottle of fresh cuttings.
    for (let j = 0; j < 2; j++) {
      place(
        2.073,
        1.451 + j * 0.105,
        1.245,
        () => {
          const c = j ? ruby : jade;
          bar(0, 0, 0, 0.548, 0.074, 0.313, linen);
          for (const s of sides) pad(0, s * 0.044, 0, 0.581, 0.021, 0.341, 0.025, c);
          bar(-0.274, 0, 0, 0.044, 0.103, 0.329, c);
          bar(0, 0.059, 0, 0.268, 0.011, 0.091, gold);
        },
        0,
        0.165 - 0.312 * j,
      );
    }
    planter(3.056, 1.395, 1.218, 0.193);
    planter(0.447, 0, 0.932, 0.398);
    for (let i = -3; i <= 3; i++)
      leaf(
        0.447,
        0.398,
        0.953,
        half + i * 0.416,
        0.381 + random() * 0.141,
        0.129,
        1.142 - abs(i) * 0.113,
        0.436,
        pick([0x388648, 0x70b338, 0x9bc537]),
      );
    finish("Garden library • field guides and cuttings");

    pad(11.807, 0.334, 0.967, 2.522, 0.668, 0.634, 0.109, walnut);
    pad(11.807, 0.094, 0.993, 2.568, 0.139, 0.714, 0.073, cedar);
    pad(11.807, 0.645, 0.978, 2.593, 0.078, 0.786, 0.086, honey);
    for (let i = -1; i <= 1; i++)
      for (const y of [0.278, 0.508]) drawer(11.807 + i * 0.801, y, 1.303, 0.761, 0.216);
    // Verdanturf lies west of Mauville, on the northern side of Route 117.
    // The shared atlas has the eastern junction but no pin on the spur.
    bar(11.41, 1.911, 1.08, 0.39, 0.043, 0.025, cream);
    oval(11.22, 1.911, 1.113, 0.127, 0.127, 0.039, gold, 12);
    oval(11.22, 1.911, 1.163, 0.084, 0.084, 0.054, ruby, 12);
    oval(11.194, 1.947, 1.211, 0.023, 0.023, 0.012, pearl, 6);
    finish("Map cabinet • route files and Verdanturf pin");
  }

  function fieldGuide() {
    // On the stack beside the tutor, an open brass loupe frames a pressed
    // leaf. Keep the centre hollow so the veins show through from above.
    place(
      11.101,
      0.968,
      6.087,
      () => {
        leaf(-0.076, 0.008, 0.023, -0.412, 0.157, 0.051, 0.002, 0.007, 0xb7ec58);
        profile(
          0,
          0,
          [
            [0, 0.139, walnut],
            [0.024, 0.143, honey],
            [0.049, 0.138, gold, 0.93],
            [0.051, 0.112, cream, half],
            [0.036, 0.103, brass, 2.77],
            [0.004, 0.104, walnut, PI],
          ],
          20,
        );
        place(
          0.132,
          0.026,
          0,
          () => {
            profile(
              0,
              0,
              [
                [0, 0.03, brass],
                [0.061, 0.036, gold],
                [0.084, 0.031, plum],
                [0.129, 0.043, walnut],
                [0.22, 0.043, cedar],
                [0.231, 0.049, brass],
                [0.263, 0.044, honey],
                [0.27, 0, gold],
              ],
              10,
            );
          },
          0,
          0,
          -half,
        );
      },
      0,
      -0.217,
    );
    finish("Field guide • brass loupe and leaf specimen");
  }

  function marquetry() {
    // Carry the six-petalled paving rose from the square into the lobby.
    // Trace one continuous band around its scallops. All the cuts in a
    // band share their edge positions so there's no wood showing through.
    place(6.5, 0, 5.731, () => {
      function band(a, b, c, d, y, start = 0, arc = tau, count = 96, wave = 0) {
        for (let i = 0; i <= count; i++) {
          const angle = start + (arc * i) / count;
          const u = sin(angle),
            v = cos(angle),
            scallop = wave * cos(3 * angle) ** 2;
          const k = point(u * (a - scallop), y, v * (a - scallop), 0, 1, 0, c);
          point(u * (b - scallop), y, v * (b - scallop), 0, 1, 0, d);
          if (i && a) quad(k - 2, k - 1, k + 1, k);
          else if (i) indices.push(k - 2, k - 1, k + 1);
        }
      }
      // Two sprigs branch off the seal in the visitor's walking plane.
      for (const s of sides) {
        for (const v of sides) {
          band(1.793, 1.827, cedar, brass, 0.003, half * s + v * 0.416 - 0.325, 0.65, 16);
          for (let i = 0; i < 4; i++) {
            const a = 0.16 + 0.175 * i;
            leaf(
              s * 1.818 * cos(a),
              0.005,
              v * 1.818 * sin(a),
              (s < 0 ? PI : 0) + s * v * (a + 0.34),
              0.489 - i * 0.069,
              0.081,
              0,
              0,
              i % 2 ? 0x7fa047 : jade,
            );
          }
        }
        leaf(s * 1.821, 0.004, 0, s < 0 ? PI : 0, 0.681, 0.129, 0, 0, pine);
        leaf(s * 1.856, 0.006, 0, s < 0 ? PI : 0, 0.504, 0.064, 0, 0, brass);
      }
      band(1.718, 1.784, cedar, honey, 0.003, 0, tau, 120, 0.367);
      band(1.666, 1.718, linen, gold, 0.003, 0, tau, 120, 0.367);
      // Fluted petals, dark at the throat with a slender pale edge.
      for (let i = 0; i < 6; i++) {
        const a = ((i - 1) * PI) / 3;
        for (let j = 0; j <= 20; j++) {
          const t = j / 20,
            u = sin(a + (t * PI) / 3),
            v = cos(a + (t * PI) / 3);
          const r = 1.666 - 0.367 * cos(PI * t) ** 2;
          const k = point(u * 1.217, 0.003, v * 1.217, 0, 1, 0, wine);
          point(u * r, 0.003, v * r, 0, 1, 0, i % 2 ? rose : coral, 0.68 + 0.51 * sin(PI * t));
          if (j) quad(k - 2, k - 1, k + 1, k);
        }
        leaf(1.326 * sin(a), 0.005, 1.326 * cos(a), half - a, 0.272, 0.074, 0, 0, brass);
        const b = a + PI / 6;
        leaf(1.308 * sin(b), 0.005, 1.308 * cos(b), half - b, 0.289, 0.056, 0, 0, peach);
      }
      band(1.12, 1.217, gold, linen, 0.003);
      band(1.031, 1.12, plum, walnut, 0.003);
      band(0, 1.031, ruby, poppy, 0.003, half, PI, 48);
      band(0, 1.031, pearl, linen, 0.003, -half, PI, 48);
      band(0.904, 0.947, peach, coral, 0.005, PI + 0.26, 0.875, 18);
      bar(0, 0.005, 0, 2.097, 0.004, 0.139, plum);
      band(0.312, 0.436, plum, walnut, 0.009, 0, tau, 40);
      band(0.256, 0.312, brass, gold, 0.009, 0, tau, 40);
      band(0, 0.256, pearl, cream, 0.009, 0, tau, 40);
    });
    // Both chair graphics are walkable, including the boy's tile at (10,6).
    // Piped, buttoned seat pads sit flush, with no chair backs in the aisle.
    for (let z = 0; z < map.height; z++)
      for (let x = 0; x < map.width; x++) {
        const tile = map.tile(x, z);
        if (tile !== 0x226 && tile !== 0x234) continue;
        const red = tile === 0x226;
        profile(
          x,
          z,
          [
            [-0.014, 0.217, walnut],
            [0.003, 0.211, cedar, half],
            [0.004, 0.187, linen, half],
            [0.006, 0.164, cream, half],
            [0.007, 0.143, red ? ruby : oak, half],
            [0.01, 0.116, red ? coral : honey, half],
            [0.014, 0, red ? 0xff9163 : gold],
          ],
          16,
          0.207,
          0.166,
        );
        for (const u of sides)
          for (const v of sides)
            oval(x + u * 0.146, 0.012, z + v * 0.121, 0.032, 0.005, 0.032, red ? wine : cedar, 6);
      }
    finish("Rose marquetry and inset seat pads");
  }

  function bower() {
    // Train a pair of climbing roses along the cap, leaving the centre of
    // the pulse display open. The thorny canes spring from the corner pots.
    for (const s of sides) {
      const x = 6.5 + 7.04 * s;
      const path = [
        [x, 3.796, 0.43],
        [x - 0.986 * s, 3.743, 0.481],
        [x - 1.931 * s, 3.624, 0.317],
        [x - 2.973 * s, 3.701, 0.133],
        [x - 3.787 * s, 3.624, 0.444],
        [x - 4.262 * s, 3.796, 0.537],
        [x - 4.666 * s, 3.889, 0.168],
        [x - 5.363 * s, 3.845, -0.082],
        [x - 6.228 * s, 3.847, 0.129],
        [x - 6.812 * s, 3.844, 0.47],
      ];
      stem(path, 0.044, pine, 38);
      const vine = new T.CatmullRomCurve3(path.map((v) => new T.Vector3(...v)));
      for (let j = 0; j < 27; j++) {
        const { x, y, z } = vine.getPoint(0.193 + (0.794 * j) / 26);
        const arc = j % 2 ? 0.83 : -0.83;
        const l = 0.31 + random() * 0.194;
        for (const d of [-1, 0, 1])
          leaf(
            x,
            y,
            z,
            s > 0 ? PI - arc + d * 0.679 : arc + d * 0.679,
            l * (d ? 0.75 : 1),
            l * 0.241,
            -0.082 + random() * 0.159,
            0.16,
            pick([0x216847, 0x478e42, 0x80b538, 0x599937]),
          );
        if ([2, 4, 10, 14, 16, 22, 24].includes(j))
          bloom(
            x,
            y + 0.183,
            z + 0.046,
            j === 4 || j === 14 ? 0.241 : 0.156,
            pick([rose, blush, cream, peach]),
            0.55,
          );
      }
      const u = 6.5 + 3.062 * s;
      stem(
        [
          [u, 3.671, 0.192],
          [u + 0.269 * s, 3.64, 0.724],
          [u + 0.297 * s, 3.436, 0.931],
          [u + 0.135 * s, 3.08, 1.004],
          [u + 0.184 * s, 2.822, 1.031],
        ],
        0.026,
        pine,
      );
      for (let j = 0; j < 6; j++) {
        const k = j % 2 ? -1 : 1;
        leaf(
          u + s * (0.32 - j * 0.031),
          3.603 - j * 0.124,
          0.881 + j * 0.029,
          half + k * 0.966,
          0.262,
          0.093,
          -0.175,
          0.078,
          j % 2 ? 0x5fa342 : 0x84af34,
        );
      }
      bloom(u + s * 0.317, 3.513, 1.013, 0.197, blush);
      bloom(u + s * 0.126, 3.148, 1.098, 0.128, rose);
    }
    // Echo the counter bouquets at the low posts framing the street warp.
    for (const x of [0, 13]) {
      for (let i = 0; i < 3; i++)
        bloom(x + (i - 1) * 0.213, 1.029 - 0.196 * abs(i - 1), 8.168, 0.143, [rose, blush, peach][i]);
    }
    finish("Climbing roses • cedar lintel and threshold");
  }

  function sunlight() {
    // The archive keeps linear RGB. Paint the window shafts across board
    // joints in world space, preserving the shared floor's contact shadows.
    const floor = root.getObjectByName("Maple floor • window light and contact shadows");
    const shell = root.getObjectByName("Cedar cornice • hanging gardens");
    const seal = root.getObjectByName("Rose marquetry and inset seat pads");
    const bay = root.getObjectByName("Healing bay • amber reflector and six warm wells");
    const desk = root.getObjectByName("Rosewood reception • patient ledger and call bell");
    for (const mesh of root.children) {
      const { position, normal, color } = mesh.geometry.attributes;
      for (let i = 0; i < position.count; i++) {
        const x = position.getX(i),
          y = position.getY(i),
          z = position.getZ(i);
        const dx = abs(x - 6.5),
          up = normal.getY(i);
        tint.fromBufferAttribute(color, i);
        if (y < -0.87) {
          // A cool, quiet surround with amber light just below the steps.
          const light = exp(-0.072 * dx * dx - 0.123 * (z - 8.78) ** 2);
          tint.r = 0.66 * tint.r + 0.046 * light;
          tint.g = 0.59 * tint.g + 0.012 * light;
          tint.b *= 0.83;
        } else if (mesh === floor || mesh === seal) {
          const ray = x - 0.422 * z + 0.023 * sin(5 * z);
          const shaft =
            exp(-0.159 * (z - 3.89) ** 2) *
            (0.64 * exp(-6.2 * (ray + 0.374) ** 2) +
              0.51 * exp(-5 * (ray - 0.827) ** 2) +
              0.59 * exp(-5 * (ray - 2.12) ** 2));
          const edge = min(1, 0.201 * max(0, dx - 2.4) + 0.052 * (z - 5.7) ** 2);
          const dapple =
            0.057 * cos(x * 3.9 + z * 4.6) + 0.052 * sin(7.8 * x - z * 5.4) + 0.038 * cos(x * 2.16 - z);
          const step = exp(-1.12 * (z - 8.54) ** 2 - 0.44 * dx * dx);
          const warm = 0.46 * exp(-4.9 * (z - 3.63) ** 2 - 0.025 * dx ** 4);
          const sun = 0.72 + dapple * edge + shaft + 0.35 * step + warm;
          if (mesh === floor) {
            tint.r *= sun + 0.151 - 0.154 * edge;
            tint.g *= sun - 0.229 * edge;
            tint.b *= 0.68 * sun + 0.139 + 0.067 * edge;
          } else {
            tint.multiplyScalar(0.655 + 0.384 * sun - 0.16 * edge);
          }
        } else {
          const well = exp(-2.027 * (x - 5.485) ** 2 - 2.864 * (y - 1.64) ** 2 - 2.36 * (z - 1.79) ** 2);
          const lantern = exp(-2.087 * (dx - 2.5) ** 2 - 1.744 * (y - 1.39) ** 2 - 1.333 * (z - 1.807) ** 2);
          const rim = exp(-2.958 * (y - 0.293) ** 2 - 2.237 * (z - 3.498) ** 2 - 0.011 * dx ** 4);
          const bounce = (0.8 + 0.2 * up) * (0.86 * well + 0.431 * lantern + 0.39 * rim);
          const shade = 0.097 * max(0, 1 - y) + 0.041 * max(0, dx - 4.4);
          tint.r = tint.r * (1 - shade) + bounce * (0.295 + tint.r * 0.474);
          tint.g = tint.g * (0.954 - shade) + bounce * (0.073 + tint.g * 0.315);
          tint.b *= 1 - 0.431 * shade - bounce * 0.173;
          if (mesh === shell && y > 3.29 && z < 0.94) {
            const leaf = 0.81 + 0.16 * cos(x * 2.71 + z) + 0.07 * sin(7.61 * x);
            tint.multiplyScalar(leaf);
          }
          if (mesh === desk && y > 0.962 && y <= 0.9821) {
            const contact =
              0.473 * exp(-5.4 * (dx - 2.417) ** 2 - 7.3 * (z - 3) ** 2) +
              0.26 * exp(-4.331 * (x - 5.35) ** 2 - 8 * (z - 3) ** 2);
            tint.multiplyScalar(1 - contact);
          }
          if (mesh === bay && y > 1.571 && z > 1.284) tint.g += 0.11 * well;
        }
        color.setXYZ(i, min(2.5, tint.r), min(2.5, tint.g), min(2.5, tint.b));
      }
    }
  }

  reception();
  healer();
  window();
  cabinetry();
  fieldGuide();
  marquetry();
  bower();
  sunlight();
}
