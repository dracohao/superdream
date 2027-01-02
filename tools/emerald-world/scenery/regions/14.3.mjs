import center from "./center.mjs";

export const indoor = true;
export const name = "Mossdeep City Pokémon Center 1F";
// Nurse, Woman 2, Girl 1. The field owns their position, facing and animation.
export const actors = { 1: 4, 2: 7, 3: 1 };

export default function mossdeep(brush) {
  const { T, root, map, random } = brush;
  const { PI, sin, cos, hypot, sqrt, abs, min, max } = Math;
  const tau = PI * 2,
    half = PI / 2,
    sides = [-1, 1];
  const ink = 0x192a48,
    blue = 0x194172,
    deep = 0x125574,
    sea = 0x0d8993;
  const surf = 0x3acdbf,
    mint = 0x85efcf,
    foam = 0xdcfff1,
    sky = 0x5bd4eb;
  const plum = 0x623043,
    cedar = 0x9a472d,
    oak = 0xcf7437,
    honey = 0xf7a348;
  const brass = 0xffbf4b,
    gold = 0xffde7c,
    cream = 0xffedbb,
    ivory = 0xfff9df;
  const cherry = 0xc83441,
    coral = 0xff643e,
    peach = 0xff9a6c;
  const pine = 0x176753,
    palm = 0x3f923e,
    lime = 0x98cb39;
  const mix = (a, b, t) => new T.Color(a).lerp(new T.Color(b), t);
  const light = new T.Color(1.86, 1.47, 0.74);

  // Standard 1F layout. Keep the service pad on 205, the six empty healing
  // ports, both terminals, bookcase, stair landing and the two south exits.
  center(brush, {
    view: "lagoon",
    enamel: sea,
    lining: mint,
    bloom: 0xff9171,
    sky,
    hills: palm,
    roof: cherry,
  });
  const material = root.getObjectByName("Window • lagoon").material;
  for (const label of [
    "Window • lagoon",
    "Cedar cornice • hanging gardens",
    "Wall atlas • route pins and leaflets",
    "Marquetry • sun seal and quilted seats",
    "Reading room • lagoon",
  ]) {
    const m = root.getObjectByName(label);
    m.removeFromParent();
    m.geometry.dispose();
  }

  // Work in the plane of each fitting. A quarter turn lays the same
  // brasswork flat, with local up pointing north and depth above the floor.
  const frame = new T.Matrix4(),
    p = new T.Vector3(),
    n = new T.Vector3(),
    rgb = new T.Color();
  const position = [],
    normal = [],
    color = [],
    index = [];
  function at(x, y, z, draw, pitch = 0, yaw = 0, roll = 0) {
    const parent = frame.clone();
    frame.makeRotationFromEuler(new T.Euler(pitch, yaw, roll, "YXZ"));
    frame.setPosition(x, y, z).premultiply(parent);
    draw();
    frame.copy(parent);
  }
  function vertex(x, y, z, c, value = 1, nx = 0, ny = 0, nz = 1) {
    const i = position.length / 3;
    p.set(x, y, z).applyMatrix4(frame).toArray(position, position.length);
    n.set(nx, ny, nz).transformDirection(frame).toArray(normal, normal.length);
    rgb.set(c);
    const k = value * (0.9 + 0.12 * n.y + 0.052 * n.z);
    const glint = c === brass || c === honey ? 0.36 * max(0, n.x * 0.52 + n.y * 0.73 + n.z * 0.44) ** 18 : 0;
    color.push(rgb.r * k + glint, rgb.g * k + glint, rgb.b * (0.16 + 0.84 * k) + 0.73 * glint);
    return i;
  }
  function finish(label) {
    const g = new T.BufferGeometry();
    for (const [key, a] of Object.entries({ position, normal, color }))
      g.setAttribute(key, new T.Float32BufferAttribute(a, 3));
    g.setIndex(index);
    const mesh = new T.Mesh(g, material);
    mesh.name = label;
    mesh.castShadow = mesh.receiveShadow = true;
    root.add(mesh);
    position.length = normal.length = color.length = index.length = 0;
  }
  const quad = (a, b, c, d) => index.push(a, b, c, a, c, d);
  function join(a, b) {
    const count = max(a.length, b.length);
    for (let i = 0; i < count; i++) {
      const j = (i + 1) % count;
      if (a.length === 1) index.push(a[0], b[j], b[i]);
      else if (b.length === 1) index.push(a[i], a[j], b[0]);
      else quad(a[i], a[j], b[j], b[i]);
    }
  }

  // A rounded frame swept from the back to the lip and into the reveal.
  // Each stop specifies inset, depth, colour and normal angle from radial.
  function rim(x, y, rx, ry, radius, profile, steps, fill = false) {
    let last;
    const dx = rx - radius,
      dy = ry - radius;
    for (const [inset, z, c, a, shade = 1] of profile) {
      const row = [],
        r = radius - inset;
      for (let k = 0; k < 4; k++) {
        const u = x + (k === 0 || k === 3 ? dx : -dx),
          v = y + (k < 2 ? dy : -dy);
        for (let j = 0; j < steps + ((k % 2 ? dy : dx) > 0 ? 1 : 0); j++) {
          const t = half * (k + j / steps),
            s = cos(t),
            q = sin(t);
          row.push(vertex(u + s * r, v + q * r, z, c, shade, s * cos(a), q * cos(a), sin(a)));
        }
      }
      if (last) join(last, row);
      last = row;
    }
    if (fill) {
      const [, z, c] = profile.at(-1);
      join(last, [vertex(x, y, z, c, 1.06)]);
    }
  }
  function pad(x, y, z, rx, ry, r, height, c, steps = 3) {
    const b = min(r * 0.57, height * 0.42);
    rim(
      x,
      y,
      rx,
      ry,
      r,
      [
        [0, z, c, 0, 0.54],
        [0, z + height - b, c, 0.08, 0.9],
        [b * 0.26, z + height - 0.23 * b, c, 0.77, 1.12],
        [b, z + height, c, half],
      ],
      steps,
      true,
    );
  }
  function oval(x, y, z, rx, ry, rz, c, count = 10) {
    const rows = count / 2;
    let last = [vertex(x, y - ry, z, c, 0.52, 0, -1, 0)];
    for (let i = 1; i < rows; i++) {
      const a = PI * (i / rows - 0.5),
        v = sin(a),
        row = [];
      for (let j = 0; j < count; j++) {
        const u = sin((tau * j) / count) * cos(a),
          w = cos((tau * j) / count) * cos(a);
        row.push(vertex(x + rx * u, y + ry * v, z + rz * w, c, 0.92 + 0.25 * v, u / rx, v / ry, w / rz));
      }
      join(last, row);
      last = row;
    }
    join(last, [vertex(x, y + ry, z, c, 1.19, 0, 1, 0)]);
  }
  function arc(x, y, z, r, width, c, start = 0, span = tau, steps = 48) {
    for (let j = 0; j <= steps; j++) {
      const t = start + (span * j) / steps,
        u = cos(t),
        v = sin(t);
      const i = vertex(x + u * r, y + v * r, z, c, 0.86);
      vertex(x + u * (r + width), y + v * (r + width), z, c, 1.12);
      if (j) quad(i - 2, i - 1, i + 1, i);
    }
  }
  function disc(x, y, z, rx, ry, c, count = 16, base = c) {
    const row = [];
    for (let i = 0; i < count; i++) {
      const a = (tau * i) / count,
        v = sin(a);
      row.push(vertex(x + rx * cos(a), y + ry * v, z, mix(base, c, (v + 1) * 0.5)));
    }
    join(row, [vertex(x, y, z, mix(base, c, 0.5))]);
  }
  function cut(points, z, c, bottom = c) {
    const xy = points.map(([x, y]) => new T.Vector2(x, y));
    const ys = xy.map((p) => p.y),
      lo = min(...ys),
      h = max(...ys) - lo;
    const base = position.length / 3;
    for (const { x, y } of xy) vertex(x, y, z, mix(bottom, c, (y - lo) / h));
    for (const [a, b, d] of T.ShapeUtils.triangulateShape(xy, [])) index.push(base + a, base + b, base + d);
  }
  function line([x, y], [u, v], z, w, c) {
    const k = (w * 0.5) / hypot(u - x, v - y),
      a = k * (y - v),
      b = k * (u - x);
    quad(
      vertex(x - a, y - b, z, c),
      vertex(u - a, v - b, z, c),
      vertex(u + a, v + b, z, c),
      vertex(x + a, y + b, z, c),
    );
  }
  function star(x, y, z, r, c, rays = 4, angle = 0) {
    const center = vertex(x, y, z, c, 1.31),
      row = [];
    for (let i = 0; i < rays * 2; i++) {
      const t = (PI * i) / rays + angle,
        d = r * (i % 2 ? 0.34 : 1);
      row.push(vertex(x + cos(t) * d, y + sin(t) * d, z, c, i % 2 ? 0.87 : 1.2));
    }
    join(row, [center]);
  }
  function crescent(x, y, z, r, c) {
    const edge = [];
    for (let i = 0; i <= 18; i++) {
      const t = 1.13 + ((tau - 2.26) * i) / 18;
      edge.push([x + r * cos(t), y + r * sin(t)]);
    }
    for (let i = 1; i < 15; i++) {
      const t = (PI * i) / 15;
      edge.push([x + r * (cos(1.13) - 0.77 * sin(t)), y - r * sin(1.13) * cos(t)]);
    }
    cut(edge, z, c);
  }

  function sun(x, y, z, r) {
    star(x, y, z, r, gold, 8);
    disc(x, y, z + 0.003, r * 0.57, r * 0.57, light, 20, honey);
  }

  // A planisphere in the four central rows of the ROM's broken ball.
  // Two chains of stars meet the horizon above bands of mother-of-pearl.
  function chart() {
    const R = 1.43;
    arc(0, 0, 0.003, 1.406, 0.36, plum, 0, tau, 96);
    arc(0, 0, 0.006, 1.515, 0.218, brass, 0, tau, 96);
    arc(0, 0, 0.009, 1.554, 0.136, deep, 0, tau, 96);
    arc(0, 0, 0.006, 1.448, 0.044, cream, 0, tau, 96);
    for (let i = 0; i < 48; i++) {
      const a = (i * tau) / 48;
      if (i % 6) arc(0, 0, 0.012, 1.59, 0.066, i % 3 ? gold : ivory, a - 0.012, 0.024, 1);
      else star(1.62 * cos(a), 1.62 * sin(a), 0.012, 0.124, light, 4, a);
    }
    // Horizontal chords preserve the value change toward the glowing waterline.
    const band = (low, high, bottom, top, count) => {
      let last;
      for (let i = 0; i <= count; i++) {
        const v = sin(low + ((high - low) * i) / count);
        const w = R * sqrt(max(0, 1 - v * v)),
          c = mix(bottom, top, i / count);
        if (w < 0.001) {
          const j = vertex(0, v * R, 0.008, c);
          if (last) index.push(last[0], last[1], j);
          last = [j];
        } else {
          const row = [vertex(-w, v * R, 0.008, c), vertex(w, v * R, 0.008, c)];
          if (last?.length === 1) index.push(last[0], row[1], row[0]);
          else if (last) quad(last[0], last[1], row[1], row[0]);
          last = row;
        }
      }
    };
    band(0, half, 0x1384a0, 0x132452, 24);
    band(-half, 0, 0x7ddfcd, ivory, 24);
    for (let i = 0; i < 39; i++) {
      const x = random() * 2.66 - 1.33,
        y = 0.16 + random() * 1.17;
      if (hypot(x, y) < 1.33) disc(x, y, 0.011, 0.012, 0.012, mint, 6);
    }
    const twins = [
      [
        [-1.24, 0.31],
        [-0.91, 0.521],
        [-0.696, 0.857],
        [-0.307, 1.119],
        [-0.059, 0.771],
        [-0.412, 0.549],
      ],
      [
        [-0.059, 0.771],
        [0.256, 1.036],
        [0.524, 0.738],
        [0.877, 0.695],
        [1.189, 0.331],
      ],
      [
        [0.524, 0.738],
        [0.649, 0.342],
      ],
    ];
    const jewels = new Map();
    for (const chain of twins) {
      for (let i = 0; i < chain.length; i++) {
        const a = chain[i];
        if (i) line(chain[i - 1], a, 0.013, 0.025, gold);
        jewels.set(a[0], a[1]);
      }
    }
    for (const [x, y] of jewels) {
      const r = y > 1 ? 0.211 : y > 0.7 ? 0.125 : 0.081;
      disc(x, y, 0.015, r * 0.51, r * 0.51, brass, 12);
      star(x, y, 0.018, r, light);
    }
    for (let j = 0; j < 3; j++) {
      const v = -0.565 - 0.253 * j;
      for (let i = 0; i <= 48; i++) {
        const x = (i / 24 - 1) * [1.212, 1.024, 0.728][j];
        const t = (i * PI) / 48,
          y = v + 0.083 * sin(4 * t - j * 0.98);
        const a = vertex(x, y, 0.011, sea);
        vertex(x, y + 0.079 * sin(t) + 0.005, 0.011, j === 1 ? ivory : surf);
        if (i) quad(a - 2, a, a + 1, a - 1);
      }
    }
    for (const [x, y, r] of [
      [-0.54, -0.755, 0.096],
      [0.61, -0.381, 0.088],
      [0.822, -0.57, 0.044],
      [-0.2, -1.245, 0.06],
    ])
      star(x, y, 0.014, r, ivory);
    line([-1.48, 0], [1.48, 0], 0.014, 0.156, ink);
    line([-1.48, 0], [1.48, 0], 0.016, 0.044, brass);
    disc(0, 0, 0.018, 0.428, 0.428, ink, 48);
    disc(0, 0, 0.021, 0.353, 0.353, gold, 40, honey);
    disc(0, 0, 0.024, 0.294, 0.294, cherry, 40, coral);
    star(0, 0, 0.027, 0.257, light, 4);
    for (const s of sides) {
      // Twin swept gold orbits and the local sun and moon emblems.
      for (let i = 0; i <= 56; i++) {
        const t = i / 56,
          u = t * 2 - 1,
          x = 1.55 + 1.365 * (1 - u * u);
        const y = u * (0.918 - 0.258 * (1 - u * u));
        const a = vertex(s * x, s * y, 0.004, cedar);
        vertex(s * (x + 0.087 * sin(PI * t) + 0.015), s * (y + 0.035 * u), 0.004, brass);
        if (i) quad(a - 2, a - 1, a + 1, a);
      }
      for (const k of sides) {
        const x = s * 2.045,
          y = k * 0.638;
        disc(x, y, 0.007, 0.085, 0.085, sea, 12);
        star(x, y, 0.01, 0.105, light);
      }
      const x = s * 2.317;
      disc(x, 0, 0.005, 0.452, 0.452, cedar, 36);
      disc(x, 0, 0.008, 0.422, 0.422, gold, 36, honey);
      disc(x, 0, 0.011, 0.366, 0.366, deep, 36, blue);
      if (s < 0) sun(x, 0, 0.014, 0.319);
      else {
        crescent(x + 0.044, 0, 0.014, 0.282, light);
        star(x + 0.119, 0.03, 0.014, 0.101, ivory);
      }
      star(2.963 * s, 0, 0.009, 0.116, sea);
    }
  }
  function seats() {
    // These are walkable, including both seats by the reading corner.
    // Inset the piped pads, with the paw embroidery flush to the boards.
    for (let z = 2; z < map.height; z++)
      for (let x = 0; x < map.width; x++) {
        const id = map.tile(x, z);
        if (id !== 0x226 && id !== 0x234) continue;
        const c = id === 0x226 ? coral : sea;
        at(
          x,
          0,
          z,
          () => {
            rim(
              0,
              0,
              0.401,
              0.379,
              0.212,
              [
                [0, 0.003, cedar, half],
                [0.033, 0.005, honey, half],
                [0.04, 0.006, cream, half],
                [0.073, 0.008, ivory, half],
                [0.082, 0.008, c, half, 0.71],
                [0.139, 0.012, c, half, 1.13],
              ],
              4,
              true,
            );
            disc(0, -0.053, 0.015, 0.113, 0.082, cream, 12);
            for (const i of [-1, 0, 1])
              disc(0.109 * i, 0.114 - 0.048 * abs(i), 0.015, 0.039, 0.048, ivory, 8);
          },
          -half,
          0,
          x > 10 ? 0 : z === 3 ? PI : -half,
        );
      }
    finish("Waiting area • paw quilting on the six seat tiles");
  }
  at(6.5, 0, 5.714, chart, -half);
  finish("Mossdeep • twin constellation and tidal inlay");
  seats();

  // Two curved bays, pitched toward the field camera. Trace the same
  // capsule in the water, horizon and sky so no scenery leaks past the rim.
  function seascape(east) {
    const edge = (y) => 0.69 + sqrt(max(0, 0.96 ** 2 - y * y));
    const horizon = 0.017;
    function strip(lo, hi, c, d, count) {
      for (let i = 0; i <= count; i++) {
        const t = i / count,
          y = lo + t * (hi - lo),
          x = edge(y),
          tint = mix(c, d, t);
        const j = vertex(-x, y, 0, tint);
        vertex(x, y, 0, tint);
        if (i) quad(j - 2, j - 1, j + 1, j);
      }
    }
    strip(-0.96, -0.43, 0x147c98, 0x48ddcb, 13);
    strip(-0.43, horizon, 0x48ddcb, 0x176bb4, 6);
    strip(horizon, 0.27, 0xffebac, 0xa4f6f2, 4);
    strip(0.27, 0.96, 0xa4f6f2, 0x288adc, 16);
    const sunX = east ? 0.824 : -0.563;
    if (east) {
      crescent(sunX, 0.437, 0.014, 0.191, light);
      star(sunX + 0.099, 0.475, 0.016, 0.06, ivory);
    } else {
      disc(sunX, 0.361, 0.01, 0.249, 0.249, 0xffcf68, 32, 0xffefa9);
      disc(sunX, 0.361, 0.014, 0.206, 0.206, light, 32);
    }
    for (const [u, y, w] of [
      [east ? -1.229 : -1.041, 0.556, east ? 0.212 : 0.349],
      [0.26, 0.678, 0.451],
      [1.17, 0.308, 0.293],
    ]) {
      const x = east ? -u : u;
      disc(x, y, 0.018, w, w * 0.131, ivory, 16, foam);
      disc(x - 0.28 * w, y + 0.078 * w, 0.02, w * 0.38, w * 0.281, ivory);
      disc(x + 0.114 * w, y + 0.133 * w, 0.022, w * 0.312, w * 0.365, light, 12, ivory);
    }
    for (const [x, y, r] of east
      ? [
          [0.389, 0.416, 0.072],
          [0.571, 0.528, 0.092],
        ]
      : [
          [-0.064, 0.314, 0.1],
          [0.191, 0.439, 0.073],
          [0.34, 0.343, 0.051],
        ]) {
      cut(
        [
          [x - r, y + 0.55 * r],
          [x, y + 0.19 * r],
          [x + r, y + 0.66 * r],
          [x, y - 0.203 * r],
        ],
        0.029,
        deep,
      );
    }
    const side = east ? -1 : 1;
    // Recess the headlands behind the palm line. The east bay looks back
    // toward the launch gantry, the west bay out across the boat channel.
    const land = (points, z, c, d) =>
      cut(
        points.map(([x, y]) => [x * side, y]),
        z,
        c,
        d,
      );
    land(
      [
        [-1.61, -0.057],
        [-1.61, 0.024],
        [-1.43, 0.094],
        [-1.291, 0.074],
        [-1.187, 0.148],
        [-1.04, 0.082],
        [-0.77, 0.04],
        [-0.696, -0.057],
      ],
      0.032,
      0x569bb1,
      0x2d87a2,
    );
    land(
      [
        [0.204, -0.05],
        [0.558, 0.126],
        [0.738, 0.096],
        [1.014, 0.299],
        [1.287, 0.162],
        [1.54, 0.209],
        [1.621, 0.059],
        [1.62, -0.22],
        [0.371, -0.164],
      ],
      0.035,
      0x509a99,
      deep,
    );
    if (east) {
      // Service arms and the bright split of the booster in the sun.
      const x = -0.604;
      for (const a of [-1.012, -0.831]) line([a, -0.079], [a, 0.538], 0.039, 0.034, deep);
      for (let i = 0; i < 3; i++) {
        const y = -0.059 + 0.196 * i;
        line([-1.012, y], [-0.831, y + 0.194], 0.041, 0.023, sea);
        line([-0.831, y], [-1.012, y + 0.194], 0.041, 0.023, deep);
        line([-1.048, y + 0.195], [-0.619, y + 0.195], 0.043, 0.035, coral);
      }
      for (const s of sides) {
        const u = x + 0.111 * s;
        line([u, -0.046], [u, 0.301], 0.045, 0.083, cherry);
        line([u + 0.014, 0.114], [u + 0.014, 0.301], 0.047, 0.037, peach);
        cut(
          [
            [u - 0.041, 0.286],
            [u, 0.392],
            [u + 0.041, 0.286],
          ],
          0.05,
          gold,
          coral,
        );
      }
      cut(
        [
          [x - 0.089, -0.03],
          [x - 0.089, 0.496],
          [x - 0.052, 0.626],
          [x, 0.737],
          [x + 0.052, 0.626],
          [x + 0.089, 0.496],
          [x + 0.089, -0.03],
        ],
        0.053,
        light,
        foam,
      );
      cut(
        [
          [x - 0.079, 0.542],
          [x, 0.749],
          [x + 0.079, 0.542],
        ],
        0.056,
        coral,
        cherry,
      );
      line([x - 0.083, 0.134], [x + 0.083, 0.134], 0.055, 0.046, coral);
      disc(x, 0.372, 0.057, 0.049, 0.049, deep, 12);
    } else {
      const x = -0.229;
      line([x, -0.36], [x, 0.196], 0.04, 0.027, cedar);
      cut(
        [
          [x + 0.028, 0.152],
          [x + 0.294, -0.266],
          [x + 0.028, -0.221],
        ],
        0.043,
        light,
        ivory,
      );
      cut(
        [
          [x - 0.039, 0.116],
          [x - 0.053, -0.238],
          [x - 0.243, -0.194],
        ],
        0.046,
        gold,
        coral,
      );
      cut(
        [
          [x - 0.322, -0.278],
          [x + 0.31, -0.303],
          [x + 0.212, -0.39],
          [x - 0.226, -0.39],
        ],
        0.049,
        cherry,
        plum,
      );
      line([x - 0.295, -0.29], [x + 0.292, -0.31], 0.053, 0.044, ivory);
      disc(x, -0.397, 0.055, 0.338, 0.024, foam);
      cut(
        [
          [x, 0.194],
          [x - 0.14, 0.157],
          [x, 0.118],
        ],
        0.055,
        coral,
      );
    }
    land(
      [
        [0.108, -0.162],
        [0.493, -0.031],
        [0.987, 0.015],
        [1.285, 0.096],
        [1.6, -0.021],
        [1.558, -0.323],
        [1.079, -0.315],
        [0.544, -0.212],
      ],
      0.06,
      0x92c944,
      pine,
    );
    for (let i = 0; i < 11; i++) {
      const x = 0.38 + 0.108 * i,
        y = -0.115 + i * 0.013;
      oval(side * x, y, 0.061, 0.133, 0.047 + random() * 0.127, 0.029, i % 3 ? palm : lime, 8);
    }
    land(
      [
        [0.063, -0.166],
        [0.474, -0.135],
        [0.957, -0.202],
        [1.418, -0.177],
        [1.527, -0.273],
        [1.304, -0.341],
        [0.731, -0.249],
        [0.342, -0.208],
      ],
      0.095,
      cream,
      honey,
    );
    for (const [x, y, r] of [
      [1.203, -0.148, 0.411],
      [0.978, -0.104, 0.263],
    ]) {
      line([side * x, y], [side * (x + 0.123), y + r], 0.093, 0.041, cedar);
      for (let i = -2; i <= 2; i++) {
        const u = x + 0.123,
          v = y + r,
          a = r * i * 0.32;
        const h = r * (0.56 - 0.211 * abs(i));
        const tip = h + r * (0.17 - 0.236 * abs(i));
        land(
          [
            [u, v],
            [u + a * 0.56 - 0.041, v + h],
            [u + a, v + tip],
            [u + a * 0.56 + 0.041, v + h - 0.048],
          ],
          0.096,
          lime,
          pine,
        );
      }
    }
    // Pools of reflected sunlight, broken into finer splinters at the horizon.
    for (let i = 0; i < 51; i++) {
      const y = -0.095 - 0.72 * random(),
        w = 0.022 + 0.124 * random();
      const x = i < 12 ? sunX + (random() - 0.5) * 0.45 : (random() * 2 - 1) * (edge(y) - 0.15);
      if (
        abs(x) + w > edge(y) - 0.037 ||
        (side * x > 0.08 && y > -0.375) ||
        (!east && x > -0.57 && x < 0.131 && y > -0.42)
      )
        continue;
      disc(x, y, 0.103, w, 0.008 + random() * 0.013, i < 12 ? light : i % 2 ? foam : mint, 6);
    }
    for (const [u, y, r] of [
      [-0.84, -0.241, 0.089],
      [0.553, -0.569, 0.091],
      [0.772, -0.47, 0.041],
    ])
      star(side * u, y, 0.108, r, light);
  }
  function bay(east) {
    rim(
      0,
      0,
      1.842,
      1.152,
      1.152,
      [
        [0, -0.337, cedar, 0, 0.58],
        [0, 0.067, plum, 0],
        [0.026, 0.117, oak, 0.78],
        [0.073, 0.128, honey, half],
        [0.081, 0.134, brass, 1.23],
        [0.113, 0.118, cream, 1.92],
        [0.121, 0.088, sea, 2.49],
        [0.166, 0.083, deep, half],
        [0.183, 0.098, mint, 1.44],
        [0.21, 0.08, foam, 2.334],
        [0.21, -0.01, deep, PI, 0.74],
      ],
      12,
    );
    seascape(east);
    for (const s of sides) {
      for (let i = -2; i <= 2; i++) {
        const a = i * 0.642;
        oval(s * (0.69 + 1.1 * cos(a)), 1.1 * sin(a), 0.126, 0.036, 0.036, 0.023, gold, 8);
      }
      for (const x of [-0.451, 0.451]) oval(x, s * 1.098, 0.127, 0.036, 0.036, 0.023, gold, 8);
    }
    arc(-0.69, 0, 0.112, 0.858, 0.033, foam, 1.992, 0.777, 18);
    arc(-0.69, 0, 0.112, 0.848, 0.043, foam, 2.881, 0.166, 5);
    arc(0.69, 0, 0.112, 0.861, 0.027, foam, -0.71, 0.412, 12);
  }
  for (const s of sides) {
    at(6.5 + s * 4.969, 2.363, 0.648, () => bay(s > 0), -0.409);
    finish(s < 0 ? "West bay • the boat channel" : "East bay • launch headland");
  }

  function gallery() {
    // The back course stops behind the raked panes. The returns and sill
    // step out below them, flush with the bookcase at the western end.
    pad(6.5, 1.669, -0.707, 7.492, 1.791, 0.397, 0.834, cedar, 6);
    pad(6.5, 1.697, -0.171, 7.372, 1.711, 0.352, 0.345, 0xffb860, 6);
    pad(6.5, 0.592, 0.06, 7.252, 0.65, 0.156, 0.671, oak);
    pad(6.5, 0.458, 0.333, 7.197, 0.309, 0.091, 0.46, cream);
    pad(6.5, 0.116, 0.599, 7.174, 0.167, 0.094, 0.251, plum);
    at(
      6.5,
      3.283,
      -0.239,
      () => {
        pad(0, 0, 0, 7.64, 0.542, 0.519, 0.179, cream, 6);
        pad(0, 0, 0.151, 7.674, 0.581, 0.554, 0.174, deep, 6);
        pad(0, 0, 0.31, 7.631, 0.53, 0.49, 0.054, brass, 6);
        pad(0, 0, 0.362, 7.597, 0.496, 0.466, 0.091, sea, 6);
      },
      -half,
    );
    for (const s of sides) {
      const x = 6.5 + 7.122 * s;
      for (const u of [x, 6.5 + 2.979 * s]) {
        at(
          u,
          -0.033,
          0.36,
          () => {
            pad(0, 0, 0, 0.26, 0.576, 0.176, 3.453, cedar);
            pad(0, 0, 0.257, 0.224, 0.614, 0.152, 2.736, honey);
            for (const h of [0.209, 2.876, 3.103]) {
              pad(0, 0, h, 0.302, 0.618, 0.128, 0.199, plum);
              pad(0, 0, h + 0.131, 0.328, 0.649, 0.144, 0.061, brass);
            }
          },
          -half,
        );
      }
      pad(x, 1.635, 0.891, 0.152, 1.187, 0.123, 0.116, sea);
      star(x, 1.57, 1.012, 0.118, gold);
      // Rounded timber returns behind the forward sweep of the glass.
      for (const [u, y, r] of [
        [6.626, 1.259, 0.546],
        [3.385, 1.254, 0.49],
      ]) {
        pad(6.5 + u * s, y, 0.083, r, 0.921, 0.387, 0.678, 0xffbf64, 5);
      }
      pad(6.5 + 4.925 * s, 1.128, 0.441, 1.336, 0.113, 0.109, 0.573, cedar);
      pad(6.5 + 4.925 * s, 1.206, 0.615, 1.307, 0.063, 0.058, 0.434, brass);
    }
    pad(2.42, 1.36, 0.665, 1.079, 0.058, 0.049, 0.793, honey);
    finish("Teak gallery • coved jambs and brass cap rail");
  }

  // The two 215..216 map interactions sit under the east window. Put
  // the chart on a sloped reading desk, clear of the PC on its left.
  function atlas() {
    pad(11.505, 0.358, 0.534, 0.932, 0.364, 0.096, 0.591, cedar);
    pad(11.505, 0.224, 1.075, 0.888, 0.141, 0.089, 0.113, deep);
    for (const s of sides) {
      pad(11.505 + 0.44 * s, 0.329, 1.137, 0.304, 0.14, 0.071, 0.084, sea);
      line([11.505 + 0.44 * s - 0.134, 0.343], [11.505 + 0.44 * s + 0.134, 0.343], 1.228, 0.043, brass);
    }
    at(
      11.596,
      0.765,
      1.106,
      () => {
        pad(0, 0, -0.185, 0.982, 0.501, 0.127, 0.219, plum, 5);
        pad(0, 0, 0.028, 0.952, 0.454, 0.089, 0.052, honey, 4);
        pad(0, 0, 0.071, 0.921, 0.421, 0.072, 0.037, cream, 4);
        pad(0, 0, 0.105, 0.886, 0.384, 0.054, 0.015, 0x37b5ce);
        const island = [
          [-0.838, 0.204],
          [-0.575, 0.199],
          [-0.47, 0.343],
          [-0.192, 0.305],
          [-0.094, 0.184],
          [0.206, 0.234],
          [0.334, 0.061],
          [0.246, -0.026],
          [0.117, -0.112],
          [-0.142, -0.035],
          [-0.365, -0.147],
          [-0.613, -0.129],
          [-0.79, -0.046],
        ];
        for (const [k, z, c] of [
          [1, 0.124, cream],
          [0.86, 0.129, 0x9dc946],
        ]) {
          cut(
            island.map(([x, y]) => [(x + 0.26) * k - 0.26, (y - 0.089) * k + 0.089]),
            z,
            c,
          );
          for (const [x, y, r] of [
            [-0.554, -0.278, 0.116],
            [0.368, -0.145, 0.076],
            [0.54, 0.059, 0.121],
            [0.794, -0.131, 0.054],
          ])
            disc(x, y, z, k * r, k * r * 0.72, c, 12);
        }
        const route = [
          [-0.544, -0.267],
          [-0.714, -0.067],
          [-0.714, 0.107],
          [-0.442, 0.107],
          [-0.442, 0.206],
          [-0.187, 0.206],
          [-0.187, -0.035],
          [0.207, -0.035],
          [0.207, 0.139],
          [0.532, 0.139],
          [0.532, 0.045],
          [0.769, -0.146],
        ];
        for (let i = 1; i < route.length; i++) line(route[i - 1], route[i], 0.134, 0.023, ivory);
        for (const [x, y] of route) disc(x, y, 0.138, 0.029, 0.029, deep, 8);
        disc(0.532, 0.045, 0.141, 0.093, 0.093, ivory);
        oval(0.532, 0.045, 0.174, 0.071, 0.071, 0.055, cherry, 12);
        star(0.734, 0.242, 0.13, 0.097, gold, 8);
      },
      -0.469,
    );
    finish("Wall atlas • Mossdeep pin and ferry routes");
  }
  gallery();
  atlas();

  // Fold each blade around a raised rib, curling the tip down past the
  // planter. Slits in the broad outer leaves catch little wedges of sun.
  function blade(x, y, z, a, length, rise, arch, width, c, split) {
    const u = cos(a),
      v = sin(a);
    const row = (t, side, w, reach = 1) => {
      const slope = (rise + 4 * arch * (1 - 2 * t)) / length;
      const dx = -side * v * w * reach,
        dz = side * u * w * reach,
        fold = side * 0.54;
      // A cut edge lies partway up the fold as it approaches the midrib.
      return vertex(
        x + t * length * u + dx,
        y + t * rise + 4 * t * (1 - t) * arch + w * 0.49 * (1 - abs(side) * reach),
        z + t * length * v + dz,
        c,
        (0.5 + 0.65 * t) * (side === 0 ? 1.28 : side < 0 ? 0.96 : 0.76),
        -u * slope - v * fold,
        1,
        -v * slope + u * fold,
      );
    };
    const start = row(0, 0, 0);
    let last;
    for (const t of split ? [0.23, 0.44, 0.476, 0.521, 0.681, 0.72, 0.764, 0.891] : [0.3, 0.56, 0.796]) {
      const w = width * sin(PI * t) ** 0.67;
      const a = row(t, -1, w, t === 0.476 ? 0.36 : 1);
      const b = row(t, 0, w);
      const d = row(t, 1, w, t === 0.72 ? 0.25 : 1);
      if (last) {
        quad(last[0], last[1], b, a);
        quad(last[1], last[2], d, b);
      } else index.push(start, b, a, start, d, b);
      last = [a, b, d];
    }
    const end = row(1, 0, 0);
    index.push(last[0], last[1], end, last[1], last[2], end);
  }
  function plumeria(x, y, z, r, c) {
    at(
      x,
      y,
      z,
      () => {
        for (let i = 0; i < 5; i++) {
          const a = (tau * i) / 5,
            u = cos(a),
            v = sin(a);
          at(
            0.54 * r * u,
            0.54 * r * v,
            0,
            () => {
              oval(0, 0, 0, r * 0.566, r * 0.382, r * 0.176, c, 8);
            },
            0.21,
            -0.39,
            a + 0.23,
          );
        }
        oval(0, 0, 0.021, 0.313 * r, 0.313 * r, 0.281 * r, brass, 8);
      },
      -0.68,
      random() * 0.7 - 0.35,
    );
  }
  function foliage(x, y, z, size, tall = false) {
    const phase = tau * random();
    for (let i = 0; i < 13; i++) {
      const t = i / 13,
        a = phase + i * 2.4;
      const len = size * (1.11 - 0.63 * t) * (0.91 + 0.25 * random());
      blade(
        x,
        y,
        z,
        a,
        len,
        size * ((tall ? 2.41 : 1.23) * t - 0.58),
        size * (0.331 + 0.201 * random()),
        size * (0.151 + 0.122 * random()),
        [pine, palm, 0x75bc3e, lime][Math.floor(t * 2.4 + random() * 1.635)],
        i < 5,
      );
    }
    for (let j = 0; j < 3; j++) {
      const a = 0.55 + j * 1.177;
      plumeria(
        x + 0.504 * size * cos(a),
        y + size * (0.366 + 0.151 * j + (tall ? 0.321 : 0)),
        z + 0.493 * size * sin(a),
        size * (0.205 + 0.08 * random()),
        j === 1 ? ivory : peach,
      );
    }
  }
  function gardens(s) {
    const X = (d) => 6.5 + d * s;
    const x = X(7.06);
    at(
      X(5.93),
      3.73,
      -0.207,
      () => {
        pad(0, 0, 0, 1.524, 0.383, 0.35, 0.108, deep);
        pad(0, 0, 0.07, 1.496, 0.351, 0.332, 0.099, honey);
        pad(0, 0, 0.148, 1.421, 0.287, 0.283, 0.041, plum);
      },
      -half,
    );
    foliage(x, 3.865, -0.228, 0.739);
    foliage(X(6.183), 3.891, -0.222, 0.557);
    foliage(X(5.396), 3.865, -0.199, 0.441);
    foliage(X(4.774), 3.859, -0.208, 0.333);
    // Trailing growth curls down around the two outside stanchions.
    for (let i = 0; i < 7; i++) {
      const t = i / 7;
      blade(
        x,
        3.821 - 0.91 * t,
        0.174 + 0.749 * t,
        half + (i % 2 ? -0.688 : 0.688),
        0.514 - t * 0.178,
        -0.444 + 0.116 * t,
        0.165,
        0.137 - t * 0.037,
        i % 2 ? 0x54a744 : palm,
        false,
      );
    }
    if (s > 0) {
      at(
        13.036,
        0,
        1.02,
        () => {
          pad(0, 0, 0, 0.283, 0.283, 0.283, 0.126, deep, 4);
          rim(
            0,
            0,
            0.394,
            0.394,
            0.394,
            [
              [0.155, 0.087, sea, -0.32, 0.66],
              [0.066, 0.181, sea, -0.336],
              [0.043, 0.39, surf, -0.209],
              [0, 0.431, brass, -0.461],
              [0, 0.488, cream, 0],
              [0.053, 0.515, ivory, half],
              [0.09, 0.485, plum, 2.18],
            ],
            5,
            true,
          );
        },
        -half,
      );
      foliage(13.036, 0.516, 1.02, 0.502, true);
    }
    foliage(X(6.821), 0.337, 8.584, 0.398);
    finish(s < 0 ? "West plumeria and split leaves" : "East plumeria and chart planter");
  }
  for (const s of sides) gardens(s);

  // Matching travel cradles on the four blocked table cells. Both balls
  // stay with the luggage, separate from the nurse's empty intake ports.
  function travelBall(s) {
    const r = 0.262,
      count = 20;
    let last;
    for (const [a, c] of [
      [-half, deep],
      [-1.139, foam],
      [-0.764, ivory],
      [-0.394, ivory],
      [-0.124, ivory],
      [-0.104, ink],
      [0.104, ink],
      [0.124, s < 0 ? cherry : blue],
      [0.486, s < 0 ? 0xe62c32 : 0x1461aa],
      [0.84, s < 0 ? 0xff4134 : 0x208ad1],
      [1.236, s < 0 ? coral : sky],
      [half, s < 0 ? peach : mint],
    ]) {
      const row = [];
      for (let i = 0; i < (abs(a) === half ? 1 : count); i++) {
        const u = cos(a) * sin((tau * i) / count),
          v = sin(a),
          w = cos(a) * cos((tau * i) / count);
        row.push(vertex(u * r, v * r, w * r, c, 0.91 + 0.23 * v, u, v, w));
      }
      if (last) join(last, row);
      last = row;
    }
    pad(0, 0, 0.228, 0.096, 0.096, 0.096, 0.048, ink, 4);
    pad(0, 0, 0.273, 0.062, 0.062, 0.062, 0.018, cream, 4);
    disc(0, 0, 0.293, 0.038, 0.038, ivory, 12);
    oval(-0.114, 0.149, 0.184, 0.048, 0.031, 0.021, ivory, 8);
    if (s > 0) {
      for (const side of sides) {
        // Red inset following the curve of the blue cap.
        for (let i = 0; i <= 7; i++) {
          const a = 0.241 + i * 0.131;
          for (let k = -1; k <= 1; k++) {
            const t = side * 0.973 + 0.244 * k;
            const u = cos(a) * sin(t),
              v = sin(a),
              w = cos(a) * cos(t);
            const j = vertex(0.268 * u, 0.268 * v, 0.268 * w, coral, 1, u, v, w);
            if (i && k > -1) quad(j - 4, j - 3, j, j - 1);
          }
        }
      }
    }
  }
  function placeSetting(s) {
    const x = 0.419 * s,
      y = 0.262,
      c = s < 0 ? coral : sea;
    pad(x, y, 0.723, 0.404, 0.456, 0.266, 0.053, cream);
    pad(x, y, 0.769, 0.387, 0.442, 0.239, 0.087, c);
    // Piping around the rolled edge, and the hollow that cups the ball.
    rim(
      x,
      y,
      0.366,
      0.399,
      0.338,
      [
        [0, 0.84, c, 0.326],
        [0.014, 0.869, cream, half],
        [0.035, 0.89, ivory, half],
        [0.049, 0.91, c, 0.911],
        [0.127, 0.942, c, half],
        [0.196, 0.887, plum, 2.571],
      ],
      5,
      true,
    );
    at(x, y, 1.116, () => travelBall(s), 0.851, 0, s * 0.209);
    pad(x, -0.151, 0.832, 0.111, 0.111, 0.111, 0.083, brass, 5);
    disc(x, -0.151, 0.919, 0.087, 0.087, deep, 18);
    if (s < 0) sun(x, -0.151, 0.923, 0.076);
    else crescent(x + 0.011, -0.151, 0.923, 0.068, light);

    // One little ceramic dish apiece, with berries on the left and
    // cool water on the right. The feet sit on woven oval coasters.
    const v = -0.467;
    disc(x, v, 0.731, 0.302, 0.243, honey, 24, cedar);
    disc(x, v, 0.735, 0.268, 0.212, cream, 24);
    rim(
      x,
      v,
      0.218,
      0.218,
      0.218,
      [
        [0.082, 0.739, deep, -0.294],
        [0.031, 0.791, c, -0.614],
        [0, 0.864, c, -0.218],
        [0.014, 0.895, ivory, 0.83],
        [0.049, 0.894, cream, 2.114],
        [0.072, 0.834, honey, 2.803],
      ],
      5,
      true,
    );
    if (s < 0) {
      for (let i = 0; i < 5; i++) {
        const a = 2.4 * i;
        oval(
          x + 0.089 * cos(a),
          v + 0.084 * sin(a),
          0.878 + i * 0.013,
          0.073,
          0.069,
          0.072,
          [cherry, honey, lime, coral, cherry][i],
          8,
        );
      }
      oval(x, v, 0.973, 0.077, 0.073, 0.064, 0xf9973e, 8);
    } else {
      disc(x, v, 0.865, 0.151, 0.151, sky, 20, sea);
      arc(x, v, 0.87, 0.101, 0.018, foam, 0.174, 1.72, 9);
      star(x - 0.06, v - 0.054, 0.871, 0.043, light);
    }
  }
  function waitingTable() {
    for (const s of sides)
      for (const k of sides) {
        const u = s * 0.623,
          v = k * 0.598;
        pad(u, v, 0.001, 0.109, 0.109, 0.109, 0.581, cedar, 3);
        pad(u, v, 0.039, 0.126, 0.126, 0.126, 0.064, brass, 3);
      }
    rim(
      0,
      0,
      0.936,
      0.895,
      0.397,
      [
        [0.169, 0.287, deep, -0.28, 0.71],
        [0.102, 0.362, sea, -0.286],
        [0.088, 0.481, sea, 0.02],
        [0.061, 0.506, brass, 0.12],
        [0.064, 0.544, plum, 0.923],
        [0.032, 0.562, cedar, -0.736],
        [0, 0.637, oak, 0.042],
        [0.026, 0.694, honey, 0.963],
        [0.068, 0.726, cream, half],
        [0.101, 0.729, gold, half],
        [0.121, 0.719, deep, 2.741],
        [0.141, 0.721, sea, half],
      ],
      6,
      true,
    );
    for (const s of sides) placeSetting(s);
  }
  at(11.5, 0, 6.5, waitingTable, -half);
  finish("Waiting partners • sun and moon cradles, berries and water");

  // A cloisonné night sky between the two vents. The planet is
  // turned in bands of opal, with the far part of the ring behind it.
  function planet() {
    const bands = [
      [-half, deep],
      [-1.06, blue],
      [-0.62, sea],
      [-0.51, foam],
      [-0.38, surf],
      [-0.12, sea],
      [0.08, surf],
      [0.14, cream],
      [0.29, mint],
      [0.61, sky],
      [0.86, foam],
      [half, ivory],
    ];
    let last;
    for (const [a, c] of bands) {
      const row = [];
      for (let i = 0; i < (abs(a) === half ? 1 : 24); i++) {
        const t = (tau * i) / 24,
          x = cos(a) * sin(t),
          y = sin(a),
          z = cos(a) * cos(t);
        row.push(vertex(0.365 * x, 0.365 * y, 0.215 * z, c, 0.94 - 0.26 * x, x, y, z * 1.7));
      }
      if (last) join(last, row);
      last = row;
    }
    // The back half is set into the enamel. Bow the near band over
    // the equator, letting its inner rim meet the globe on both sides.
    for (let i = 0; i <= 40; i++) {
      const a = (tau * i) / 40,
        u = cos(a),
        v = sin(a),
        rise = min(0, v) ** 2;
      for (const [j, [r, h, c]] of [
        [0.76, -0.018, honey],
        [0.76, 0.008, brass],
        [0.716, 0.024, light],
        [0.682, 0.022, honey],
        [0.579, 0.019, gold],
        [0.54, 0.01, cream],
        [0.54, -0.014, honey],
      ].entries()) {
        const k = vertex(
          r * u,
          (0.39 + 0.14 * rise) * r * v,
          -0.075 + 0.255 * rise + h,
          c,
          0.94 - 0.21 * u,
          0.32 * u,
          0.73 * rise,
          1,
        );
        if (i && j) quad(k - 8, k - 1, k, k - 7);
      }
    }
  }
  at(
    6.5,
    3.78,
    0.392,
    () => {
      rim(
        0,
        0,
        1.76,
        0.542,
        0.48,
        [
          [0, 0, plum, 0],
          [0.013, 0.066, brass, 0.25],
          [0.051, 0.082, cream, half],
          [0.079, 0.074, honey, 2.3],
          [0.106, 0.058, blue, 2.81],
          [0.13, 0.058, ink, half],
        ],
        6,
        true,
      );
      for (const s of sides) {
        for (const [x, y, r, c] of [
          [1.32, 0.077, 0.146, light],
          [0.953, -0.164, 0.066, foam],
        ]) {
          const row = [];
          for (let i = 0; i < 8; i++) {
            const a = (i * PI) / 4,
              d = i % 2 ? 0.34 * r : r;
            row.push(vertex(s * x + d * cos(a), s * y + d * sin(a), 0.055, c, i % 2 ? 0.74 : 1.18));
          }
          join(row, [vertex(s * x, s * y, 0.058 + r * 0.32, c, 1.35)]);
        }
      }
      at(0, 0, 0.142, planet, 0, 0, 0.29);
    },
    -half,
  );

  // Twin shooting stars on the enamel canopy. Keep the tails behind
  // the tilted crest and above the pulse trace on both sides.
  function comet(s) {
    const X = (t) => s * (0.758 + 1.098 * t);
    const Y = (t) => 0.117 + 0.162 * t + 0.482 * t * t;
    for (let i = 0; i <= 18; i++) {
      const t = i / 18,
        x = X(t),
        y = Y(t);
      const w = 0.191 - 0.106 * t,
        z = 0.047 + 0.075 * t;
      const row = [
        [-1, -0.079, cedar],
        [-0.99, -0.026, brass],
        [-0.83, 0.012, gold],
        [-0.696, 0.019, deep],
        [0.02, 0.028, sea],
        [0.442, 0.035, mint],
        [0.562, 0.031, cream],
        [1, 0, brass],
        [1.04, -0.061, cedar],
      ];
      for (const [j, [offset, lift, c]] of row.entries()) {
        const a = vertex(x, y + w * offset, z + lift, c, 0.92 + 0.154 * t, -s * t * 0.156, offset * 0.513, 1);
        if (i && j) {
          const k = a - row.length;
          if (s > 0) quad(k - 1, a - 1, a, k);
          else quad(k - 1, k, a, a - 1);
        }
      }
    }
    at(
      X(1),
      Y(1),
      0.095,
      () => {
        pad(0, 0, -0.233, 0.24, 0.24, 0.24, 0.248, deep, 6);
        pad(0, 0, -0.012, 0.204, 0.204, 0.204, 0.055, brass, 6);
        // Folded faces meet on the raised star's four long ridges.
        const peak = vertex(0, 0, 0.191, light);
        const tips = [],
          edge = [];
        for (let i = 0; i < 8; i++) {
          const r = i % 2 ? 0.159 : 0.364,
            a = (i * PI) / 4;
          const x = cos(a) * r,
            y = sin(a) * r;
          edge.push(vertex(x, y, -0.056, cedar, 0.88, x, y, 0.012));
          tips.push(vertex(x, y, 0.06, i % 2 ? brass : gold, 1, x, y, 0.295));
        }
        join(edge, tips);
        join(tips, [peak]);
        oval(0, 0, 0.19, 0.078, 0.078, 0.048, ivory, 10);
      },
      0,
      0,
      -s * 0.144,
    );
    star(s * 1.157, 0.621, 0.067, 0.083, gold);
  }
  at(
    6.963,
    3.081,
    1.357,
    () => {
      for (const s of sides) comet(s);
    },
    -0.302,
  );
  finish("Twin stars • nurse canopy");

  // The six lamp wells remain empty at rest. The ROM handles the party,
  // including how many slots are actually occupied during treatment.
  for (const x of [4.97, 5.466, 5.962])
    for (const z of [1.606, 2.068]) {
      at(
        x,
        1.689,
        z,
        () => {
          const glow = new T.Color(0.39, 1.94, 1.71);
          arc(0, 0, 0, 0.154, 0.024, glow, 0.418, 1.556, 10);
          arc(0, 0, 0, 0.154, 0.024, glow, 2.512, 1.556, 10);
          arc(0, 0, 0, 0.154, 0.024, glow, 4.607, 1.556, 10);
          disc(0, 0, 0.031, 0.084, 0.084, glow, 16, foam);
          star(0, 0, 0.034, 0.075, ivory);
        },
        -half,
      );
    }
  finish("Restoration bay • six luminous bezels");
}
