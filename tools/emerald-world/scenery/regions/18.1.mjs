// Route 111, OldLadysRestStop. The EXPERT_F event and her rest script stay live.
export const name = "Old Lady’s Rest Stop";
export const indoor = true;
export const actors = { 1: 4 };

export default function restStop({ T, root, map, random }) {
  const { PI, sin, cos, exp, abs, min, max, sqrt, hypot } = Math;
  const half = PI / 2,
    tau = 2 * PI,
    sides = [-1, 1];
  const pick = (list) => list[Math.floor(random() * list.length)];
  const range = (a, b) => a + random() * (b - a);
  const sq = (x) => x * x;
  const ink = 0x242237,
    plum = 0x562937,
    walnut = 0x7e3b31,
    cedar = 0xab5432;
  const oak = 0xcd743a,
    pine = 0xe99d52,
    honey = 0xffc574,
    brass = 0xf4aa38;
  const straw = 0xffdc91,
    linen = 0xffebbf,
    milk = 0xfff8df,
    wine = 0x952c3d;
  const red = 0xd94036,
    coral = 0xff7250,
    peach = 0xffa46b,
    saffron = 0xffbc35;
  const deep = 0x183c4b,
    petrol = 0x185666,
    jade = 0x22807a,
    surf = 0x53b594;
  const mint = 0x9adba8,
    fern = 0x327442,
    pear = 0x94c438,
    lime = 0xcad950;
  const tint = (c, k) => new T.Color(c).multiplyScalar(k);
  const mix = (a, b, t) => new T.Color(a).lerp(new T.Color(b), t);

  // Assemble each furnishing as one indexed mesh. All the light, including
  // the pools of window colour, survives the region pack's RGB vertex format.
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.79 });
  let pos = [],
    rgb = [],
    index = [];
  const frame = new T.Matrix4(),
    p = new T.Vector3(),
    col = new T.Color();
  function local(x, y, z, draw, yaw = 0, pitch = 0, roll = 0) {
    const old = frame.clone();
    const rotation = new T.Euler(pitch, yaw, roll, "YXZ");
    frame.multiply(new T.Matrix4().makeRotationFromEuler(rotation).setPosition(x, y, z));
    draw();
    frame.copy(old);
  }
  function pt(x, y, z, c, k = 1) {
    p.set(x, y, z).applyMatrix4(frame);
    col.set(c);
    rgb.push(col.r * k, col.g * k, col.b * (0.14 + 0.86 * k));
    return pos.push(p.x, p.y, p.z) / 3 - 1;
  }
  function finish(label) {
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
    geo.setIndex(index);
    geo.computeVertexNormals();
    const mesh = new T.Mesh(geo, mat);
    mesh.name = label;
    mesh.castShadow = mesh.receiveShadow = true;
    root.add(mesh);
    pos = [];
    rgb = [];
    index = [];
  }
  const quad = (a, b, c, d) => index.push(a, b, c, a, c, d);
  function surface(nx, ny, sample, wrap = false) {
    const stride = wrap ? nx : nx + 1;
    const base = pos.length / 3;
    for (let j = 0; j <= ny; j++)
      for (let i = 0; i < stride; i++) {
        const a = pt(...sample(i / nx, j / ny, i, j));
        const b = base + j * stride + ((i + 1) % stride);
        if (j && i < nx) quad(a - stride, b - stride, b, a);
      }
  }
  function cap(start, n, bottom = false) {
    for (let i = 2; i < n; i++)
      if (bottom) index.push(start, start + i, start + i - 1);
      else index.push(start, start + i - 1, start + i);
  }
  // Sections are [height, radius, optional colour, optional exposure].
  function turn(c, x, y, z, rows, n = 14, aspect = 1, power = 1) {
    const shape = (t) => Math.sign(t) * abs(t) ** power;
    const base = pos.length / 3;
    surface(
      n,
      rows.length - 1,
      (u, v, i, j) => {
        const [h, r, hue = c, light = 0.74 + 0.26 * v] = rows[j];
        return [x + r * shape(sin(u * tau)), y + h, z + r * aspect * shape(cos(u * tau)), hue, light];
      },
      true,
    );
    cap(base, n, true);
    cap(base + n * (rows.length - 1), n);
  }
  function drop(c, x, y, z, w, h = w, d = w, n = 8, power = 1) {
    if (max(w, h, d) < 0.075)
      return turn(
        c,
        x,
        y,
        z,
        [
          [-h, 0.31 * w],
          [0, w],
          [h, 0.31 * w],
        ],
        6,
        d / w,
        power,
      );
    turn(
      c,
      x,
      y,
      z,
      [
        [-h, 0.26 * w],
        [-0.55 * h, 0.86 * w],
        [0, w],
        [0.6 * h, 0.84 * w],
        [h, 0.28 * w],
      ],
      n,
      d / w,
      power,
    );
  }
  // A clipped timber section with separate bevels along the polished edge.
  function board(c, x, y, z, w, h, d, radius = 0.039, steps = 1) {
    const r = min(radius, w * 0.46, d * 0.46);
    const e = min(0.028, h * 0.26, r * 0.64);
    const count = 4 * (steps + 1),
      base = pos.length / 3;
    const arcs = [
      [-h / 2, e, 0.52],
      [e - h / 2, 0, 0.75],
      [h / 2 - e, 0, 0.92],
      [h / 2, e, 1.08],
    ];
    surface(
      count,
      3,
      (u, v, i, j) => {
        const corner = Math.floor(i / (steps + 1));
        const a = half * (corner + (i % (steps + 1)) / steps);
        const [dy, inset, light] = arcs[j];
        return [
          x + (corner < 2 ? 1 : -1) * (w / 2 - r) + (r - inset) * sin(a),
          y + dy,
          z + (corner === 0 || corner === 3 ? 1 : -1) * (d / 2 - r) + (r - inset) * cos(a),
          c,
          light,
        ];
      },
      true,
    );
    cap(base, count, true);
    cap(base + 3 * count, count);
  }
  function pipe(c, r, points, segments = points.length * 2, end = r, n = 6) {
    const curve = new T.CatmullRomCurve3(points.map((v) => new T.Vector3(...v)));
    const { normals, binormals } = curve.computeFrenetFrames(segments);
    const centers = curve.getSpacedPoints(segments);
    const base = pos.length / 3;
    surface(
      n,
      segments,
      (u, v, i, j) => {
        const radius = r + (end - r) * v;
        const q = centers[j]
          .clone()
          .addScaledVector(normals[j], radius * cos(u * tau))
          .addScaledVector(binormals[j], radius * sin(u * tau));
        return [q.x, q.y, q.z, c];
      },
      true,
    );
    cap(base, n, true);
    cap(base + n * segments, n);
  }
  // Flat inlay faces +Z. Tilt it up for rug motifs and marquetry.
  function inlay(c, z, outline) {
    const base = pos.length / 3;
    const shape = outline.map(([x, y]) => {
      pt(x, y, z, c);
      return new T.Vector2(x, y);
    });
    for (const [a, b, d] of T.ShapeUtils.triangulateShape(shape, []))
      index.push(base + a, base + b, base + d);
  }
  const diamond = (c, x, y, z, w, h = w) =>
    inlay(c, z, [
      [x - w, y],
      [x, y - h],
      [x + w, y],
      [x, y + h],
    ]);
  function ellipse(c, x, y, z, w, h, n = 14) {
    const first = pos.length / 3;
    for (let i = 0; i < n; i++) pt(x + w * cos((tau * i) / n), y + h * sin((tau * i) / n), z, c);
    cap(first, n);
  }
  // Six little seeds around a sun. Repeated in the joinery and needlework.
  function rosette(c, center, x, y, z, size) {
    for (let i = 0; i < 6; i++)
      local(
        x,
        y,
        z,
        () => {
          inlay(c, 0, [
            [0, 0.14 * size],
            [0.21 * size, 0.59 * size],
            [0, size],
            [-0.21 * size, 0.59 * size],
          ]);
        },
        0,
        0,
        (i * PI) / 3,
      );
    ellipse(center, x, y, z + 0.003, 0.21 * size, 0.21 * size, 8);
  }

  const south = map.height - 0.5,
    mid = (map.width - 1) / 2;
  const exit = (map.warps[0].x + map.warps[1].x) / 2;
  const windowX = 3.61;
  const lightAt = (x, z) => {
    const edge = max(0, min(x + 0.5, 9.5 - x, z - 1.37, south - z + 0.1));
    const table = hypot(max(0, abs(x - 4.5) - 0.77), max(0, abs(z - 3.5) - 0.77));
    const seat = hypot(max(0, abs(abs(x - 4.5) - 1.5) - 0.35), max(0, abs(z - 3.5) - 0.85));
    const u = x - windowX + 0.48 * (z - 0.5);
    const rays =
      exp(-sq(u / 1.27) - sq((z - 3.3) / 3.1)) *
      (0.91 - 0.58 * exp(-sq(u / 0.13)) - 0.37 * exp(-sq((z + 0.15 * x - 4.2) / 0.147)));
    const glow = 0.38 * exp(-sq((x - exit) / 1.34) - sq((z - south) / 1.2));
    const dapple =
      0.22 *
      exp(-sq((x - 7.99) / 1.4) - sq((z - 4.15) / 2.62)) *
      (1 + 0.55 * sin(4 * x - 3 * z) + 0.32 * cos(x * 7 + 9 * z));
    return (
      (0.86 + rays + glow + dapple + 0.044 * sin(4 * x + z) + 0.026 * cos(9 * z - 3 * x)) *
      (1 - 0.62 * exp(-edge * 3.3)) *
      (1 - 0.68 * exp(-table * 3.9)) *
      (1 - 0.4 * exp(-seat * 7))
    );
  };
  // Rush mats stop at the raised wooden sill of the entry boards. Both
  // surfaces stay at boot height. The dark gaps sit on a continuous subfloor.
  board(ink, mid, -0.365, 3.59, 10.51, 0.42, 8.21, 0.29, 4);
  board(cedar, mid, -0.211, 3.59, 10.56, 0.106, 8.24, 0.26, 4);
  board(walnut, mid, -0.103, 3.59, 10.36, 0.19, 8.05, 0.21, 3);
  function strip(x, z, w, d, y, c, variation = 0) {
    surface(Math.ceil(w * 7), Math.ceil(d * 6), (u, v) => {
      const a = x + u * w,
        b = z + (1 - v) * d;
      return [a, y, b, c, lightAt(a, b) * (1 + variation * sin(a * 38))];
    });
  }
  function fiber(c, x, y, z, dx, dz, w) {
    const k = lightAt(x, z);
    const a = pt(x - dx, y, z - dz, c, k);
    pt(x - dz * w, y, z + dx * w, c, k);
    pt(x + dx, y, z + dz, c, k);
    pt(x + dz * w, y, z - dx * w, c, k);
    quad(a, a + 1, a + 2, a + 3);
  }
  for (let j = 0; j < 4; j++) {
    const z = 1.5 + j;
    strip(-0.5, z, 10, 1, 0, [0xaec574, 0xc1ca7d, 0xc9ce7a, 0xd0c777][j], 0.042);
    strip(-0.5, z + 0.923, 10, 0.077, 0.003, 0x4f713e);
    strip(-0.5, z + 0.926, 10, 0.015, 0.006, 0xe9d087);
    strip(-0.5, z + 0.973, 10, 0.012, 0.006, 0x98a651);
    for (let i = 0; i < 214; i++) {
      const x = -0.47 + i * 0.0466;
      const length = range(0.08, 0.397);
      const hue = pick([0xaaaf62, 0xd5ce80, 0xe2dc91]);
      fiber(hue, x, 0.004, z + range(length, 0.91 - length), range(-0.006, 0.006), length, 0.008 / length);
      if (i % 3 === 0) fiber(0xd8c770, x, 0.009, z + 0.957, 0.025, 0.007, 0.29);
    }
  }
  // Faded patch over a frayed corner, with two broken lines of basting.
  local(
    8.403,
    0.008,
    5.024,
    () => {
      inlay(0xadb369, 0, [
        [-0.357, -0.208],
        [0.349, -0.19],
        [0.329, 0.23],
        [-0.329, 0.241],
      ]);
      inlay(0xc8c476, 0.003, [
        [-0.324, -0.18],
        [0.341, -0.178],
        [0.3, 0.207],
        [-0.316, 0.228],
      ]);
      for (let i = -6; i <= 6; i++) {
        const x = i * 0.0466;
        inlay(i % 2 ? 0xb6b665 : 0xd6cb74, 0.006, [
          [x - 0.01, -0.179],
          [x + 0.006, -0.175],
          [x + 0.012, 0.194],
        ]);
      }
      for (const s of sides)
        for (let i = -4; i <= 4; i++) {
          if ((s === 1 && i === 3) || (s === -1 && !i)) continue;
          const x = i * 0.067,
            y = 0.149 * s + 0.009 * sin(i * 2);
          inlay(0xfbe6a2, 0.009, [
            [x - 0.019, y - 0.009],
            [x + 0.023, y - 0.008],
            [x + 0.022, y + 0.009],
            [x - 0.015, y + 0.008],
          ]);
        }
    },
    -0.089,
    -half,
  );
  strip(-0.5, 5.49, 10, 0.094, 0.009, oak);
  for (let j = 0; j < 5; j++) {
    const z = 5.58 + j * 0.384;
    for (let left = -0.5; left < 9.5;) {
      let right = left + range(2.2, 4.35);
      if (right > 8.83) right = 9.5;
      const w = right - left;
      strip(left + 0.009, z + 0.008, w - 0.018, 0.368, 0, pick([0xe69c55, 0xd78547, 0xe09954, 0xe7a05e]));
      strip(left + 0.01, z + 0.013, w - 0.02, 0.023, 0.003, 0xffc275);
      for (let i = 0; i < 16; i++) {
        const len = min(w * 0.26, range(0.026, 0.39));
        fiber(
          i % 3 ? 0xeead65 : 0xc37344,
          range(left + len, right - len),
          0.004,
          z + range(0.055, 0.34),
          len,
          range(-0.015, 0.015),
          0.009 / len,
        );
      }
      for (const x of [left + 0.066, right - 0.066]) fiber(walnut, x, 0.005, z + 0.178, 0.026, 0, 0.7);
      left = right;
    }
  }
  for (const [x, z, r] of [
    [0.346, 6.148, 0.099],
    [2.026, 7.252, 0.062],
    [4.971, 5.804, 0.073],
    [6.042, 6.978, 0.137],
    [8.78, 6.171, 0.084],
  ]) {
    local(
      x,
      0.006,
      z,
      () => {
        const k = lightAt(x, z);
        for (const s of sides) {
          surface(12, 1, (u, v) => {
            const a = (u - 0.5) * 2;
            return [
              a * r * 3,
              r * s * 0.719 * exp(-sq(a * 2.155)) + 0.017 * v,
              0.001,
              s > 0 ? 0xffb86b : 0xbd6937,
              k,
            ];
          });
        }
        ellipse(tint(0x9e502c, k), 0, 0, 0.003, r, 0.404 * r, 10);
        ellipse(tint(0xde8b4b, k), 0.171 * r, 0.032 * r, 0.007, 0.66 * r, 0.244 * r, 9);
      },
      0.041 * cos(x * 7),
      -half,
    );
  }
  finish("Sun on rush matting and the worn cedar entry");

  // 244 is a walkable cushion, including the hostess's own seat at (6,3).
  for (const x of [3, 6])
    for (const z of [3, 4]) {
      local(
        x,
        0.008,
        z,
        () => {
          for (const [i, c] of [0x826437, 0xbd752d, straw, 0xe29a34, 0xf6bb4c].entries()) {
            const a = [0.406, 0.388, 0.352, 0.333, 0.31][i];
            const b = a - 0.098;
            inlay(c, i * 0.004, [
              [-a, b],
              [-b, a],
              [b, a],
              [a, b],
              [a, -b],
              [b, -a],
              [-b, -a],
              [-a, -b],
            ]);
          }
          for (const s of sides)
            for (const t of sides) {
              inlay(0xcc8034, 0.019, [
                [s * 0.045, t * 0.012],
                [s * 0.205, t * 0.22],
                [s * 0.013, t * 0.043],
              ]);
              diamond(straw, s * 0.246, t * 0.246, 0.019, 0.032);
            }
          ellipse(cedar, 0, 0, 0.02, 0.043, 0.043, 8);
          ellipse(honey, 0.005, 0.008, 0.023, 0.024, 0.022, 8);
        },
        range(-0.07, 0.07),
        -half,
      );
    }
  // Both 210 and 211 feed Route 111. Carry the carpet through the cutaway.
  local(
    exit,
    0.011,
    south - 0.505,
    () => {
      function hem(c, w, h, y) {
        inlay(c, y, [
          [-w + 0.046, h],
          [w - 0.046, h],
          [w, h - 0.042],
          [w, -h + 0.042],
          [w - 0.046, -h],
          [-w + 0.046, -h],
          [-w, -h + 0.042],
          [-w, h - 0.042],
        ]);
      }
      hem(plum, 1.025, 0.505, 0);
      hem(deep, 1, 0.494, 0.003);
      hem(straw, 0.963, 0.45, 0.006);
      hem(jade, 0.94, 0.424, 0.009);
      hem(petrol, 0.889, 0.336, 0.012);
      for (const x of [-0.59, 0, 0.59]) {
        diamond(mint, x, 0, 0.015, 0.284, 0.329);
        diamond(deep, x, 0, 0.018, 0.218, 0.246);
        diamond(x ? surf : brass, x, 0, 0.021, 0.15, 0.176);
      }
      for (const s of sides) {
        for (let j = -8; j <= 8; j++) diamond(straw, 0.103 * j, s * 0.38, 0.014, 0.038, 0.024);
        for (let j = -18; j <= 18; j++) {
          const x = j * 0.052;
          const end = s * range(0.536, 0.589);
          inlay(j % 3 ? linen : honey, 0.004, [
            [x - 0.018, s * 0.48],
            [x + 0.018, s * 0.48],
            [x + 0.009, end],
            [x - 0.02, end],
          ]);
        }
      }
      for (const x of [-0.3, 0.3])
        inlay(milk, 0.024, [
          [x - 0.123, 0.051],
          [x, -0.028],
          [x + 0.123, 0.051],
          [x + 0.123, -0.02],
          [x, -0.126],
          [x - 0.123, -0.02],
        ]);
    },
    0,
    -half,
  );
  finish("Four tufted pads and the double diamond threshold");

  // Creased, curling leaves. The two faces share their midrib, with a warm
  // tip on the sun side even on stems that trail down the edge of a shelf.
  function leaf(c, x, y, z, angle, length, width, rise, bend) {
    const dx = cos(angle),
      dz = sin(angle);
    surface(2, 4, (u, v) => {
      const t = u * 2 - 1,
        w = (0.045 + sin(PI * v)) * width;
      const h = rise * v + bend * sin(v * PI) - abs(t) * w * 0.43;
      return [
        x + length * v * dx - t * w * dz,
        y + h,
        z + length * v * dz + t * w * dx,
        mix(c, lime, 0.21 * v * v),
        (0.56 + 0.47 * v) * (t > 0 ? 0.8 : 1),
      ];
    });
  }
  function spray(x, y, z, radius, count = 15, hang = 0) {
    for (let j = 0; j < count; j++) {
      const t = j / count;
      leaf(
        pick(t < 0.5 ? [fern, 0x186450, 0x428636] : [0x59a037, pear, 0x69b341]),
        x,
        y + t * radius * 0.32,
        z,
        j * 2.4,
        radius * (1 - 0.53 * t) * range(0.71, 1.14),
        radius * range(0.145, 0.26),
        radius * (0.86 * t - 0.21) - hang * sq(1 - t),
        radius * 0.27,
      );
    }
  }
  function flower(x, y, z, size, c) {
    local(
      x,
      y,
      z,
      () => {
        for (let i = 0; i < 5; i++) {
          const a = (i * tau) / 5;
          drop(c, size * 0.61 * cos(a), size * 0.61 * sin(a), 0, size * 0.44, size * 0.44, size * 0.29, 6);
        }
        drop(saffron, 0, 0, size * 0.23, size * 0.44, size * 0.45, size * 0.32);
      },
      range(-0.3, 0.3),
      range(-1.36, -0.32),
      range(0, PI),
    );
  }
  function planter(x, y, z, r, c) {
    turn(c, x, y, z, [
      [0, 0.62 * r],
      [0.08 * r, 0.72 * r],
      [1.06 * r, 0.93 * r],
      [1.09 * r, r, walnut],
      [1.32 * r, r, honey],
      [1.36 * r, 0.8 * r, honey],
      [1.29 * r, 0.78 * r, plum],
    ]);
    for (let j = -2; j <= 2; j++)
      local(x, y + 0.69 * r, z, () => diamond(straw, 0, 0, 0.886 * r, 0.116 * r, 0.23 * r), j * 0.5);
    spray(x, y + 1.3 * r, z, 1.61 * r, 23, 0.49 * r);
    for (let j = 0; j < 4; j++)
      flower(
        x + cos(j * 2.4) * 0.85 * r,
        y + (2.1 + 0.26 * sin(j * 2.4)) * r,
        z + sin(j * 2.4) * 0.72 * r,
        r * range(0.28, 0.46),
        [red, milk, coral, peach][j],
      );
  }
  function vine(x, y, z, length, angle = 0) {
    const line = (t) => [x + 0.094 * sin(7 * t) + t * angle, y - t * length, z + 0.05 * cos(7 * t)];
    pipe(fern, 0.016, [0, 0.25, 0.5, 0.75, 1].map(line), 10, 0.009, 5);
    for (let i = 0; i < 10; i++) {
      const t = i * 0.1;
      leaf(
        pick([fern, 0x51a440, pear]),
        ...line(t),
        i % 2 ? 0.57 : 2.69,
        range(0.125, 0.23) * (1 - 0.54 * t),
        0.08 - 0.032 * t,
        -0.106,
        0.039,
      );
    }
  }
  // A shallow, stepped edge on the camera side exposes the full south row.
  // Keep the two warp centres, and the entire half tile beyond them, open.
  strip(-0.5, -0.28, 10, 1.78, 0, 0xab6537);
  board(walnut, mid, 1.51, -0.23, 10.35, 3.77, 0.44);
  surface(40, 12, (u, v) => {
    const x = -0.5 + 10 * u;
    const shade = 0.64 + 0.35 * sin(PI * v) + 0.26 * exp(-sq((x - windowX) / 1.4));
    return [x, 3.31 * v, 0, 0xffce84, shade];
  });
  board(cedar, mid, 0.405, 0.032, 10.05, 0.81, 0.132);
  for (let i = 0; i < 24; i++)
    board(i % 2 ? jade : 0x217772, -0.29 + (i * 10) / 24, 0.4, 0.108, 0.411, 0.76, 0.067, 0.016);
  for (const y of [0.13, 0.817, 3.22]) {
    board(walnut, mid, y, 0.076, 10.2, 0.164, 0.24);
    board(pine, mid, y + 0.049, 0.116, 10.21, 0.072, 0.217);
  }
  const uprights = [-0.5, 2.41, 4.77, 8.57, 9.5];
  for (const x of uprights) {
    board(cedar, x, 1.62, 0.058, 0.196, 3.36, 0.32);
    board(oak, x, 1.62, 0.22, 0.118, 3.32, 0.031);
    for (const h of [0.24, 3.087]) board(walnut, x, h, 0.074, 0.25, 0.148, 0.38);
  }
  board(plum, mid, 3.375, -0.036, 10.62, 0.21, 0.71, 0.09, 2);
  board(oak, mid, 3.489, -0.058, 10.71, 0.112, 0.79, 0.095, 2);
  board(honey, mid, 3.479, 0.32, 10.46, 0.051, 0.067);
  board(cedar, mid, 3.55, -0.175, 10.55, 0.063, 0.38);
  for (const x of uprights) {
    board(walnut, x, 3.555, -0.033, 0.29, 0.087, 0.833, 0.042);
    board(pine, x, 3.601, -0.038, 0.201, 0.034, 0.683, 0.026);
    for (const z of [-0.263, 0.172])
      turn(
        brass,
        x,
        3.617,
        z,
        [
          [0, 0.052],
          [0.022, 0.048],
          [0.031, 0.023, straw],
        ],
        8,
      );
  }
  for (let i = 0; i < 36; i++) {
    const x = mid + 4.8 * sin(i * 11),
      z = -0.165 + 0.127 * cos(i * 7);
    if (uprights.some((u) => abs(x - u) < 0.46)) continue;
    local(
      x,
      3.586,
      z,
      () => diamond(i % 3 ? 0xc26a37 : 0x94452c, 0, 0, 0, 0.223 + 0.081 * sin(i * 3), 0.009 + 0.005 * cos(i)),
      0,
      -half,
    );
  }
  for (const [left, right] of [
    [-0.681, exit - 1.03],
    [exit + 1.03, 9.681],
  ]) {
    const cx = (left + right) / 2,
      w = right - left;
    board(cedar, cx, -0.031, 7.616, w, 0.367, 0.196);
    board(jade, cx, 0.082, 7.625, w, 0.13, 0.219);
    board(pine, cx, 0.169, 7.641, w + 0.033, 0.097, 0.26);
    board(honey, cx, 0.209, 7.575, w - 0.07, 0.026, 0.061);
  }
  for (const s of sides) {
    const x = mid + s * 5.191;
    board(cedar, x, 0.084, 3.72, 0.375, 0.64, 7.79);
    board(petrol, x, 0.196, 3.778, 0.294, 0.31, 7.55);
    board(pine, x, 0.39, 3.77, 0.346, 0.117, 7.56);
    board(honey, x - s * 0.093, 0.452, 3.77, 0.08, 0.036, 7.54);
    board(walnut, x, 1.556, 0.04, 0.352, 3.74, 0.38);
    board(cedar, x, 0.946, 0.76, 0.285, 1.24, 1.34);
    board(pine, x, 1.592, 0.774, 0.324, 0.113, 1.37);
    pipe(
      oak,
      0.126,
      [
        [x, 2.76, 0.12],
        [x, 2.043, 0.72],
        [x, 1.55, 1.34],
      ],
      6,
      0.104,
      8,
    );
    for (const [at, z, h] of [
      [x, 1.304, 1.76],
      [x + s * 0.02, 7.59, 0.56],
      [exit + s * 1.175, 7.708, 0.305],
    ]) {
      board(walnut, at, h * 0.5 - 0.108, z, 0.333, h + 0.212, 0.354, 0.061);
      board(brass, at, h - 0.112, z, 0.348, 0.051, 0.37);
      board(oak, at, h, z, 0.397, 0.131, 0.386, 0.068, 2);
      board(pine, at, h + 0.077, z, 0.293, 0.059, 0.29);
      drop(brass, at, h + 0.12, z, 0.052, 0.031, 0.052);
    }
    // Window boxes hang outboard of the playable edge.
    const bx = x + s * 0.282;
    for (const z of [2.5, 6.29]) {
      board(walnut, bx, 0.038, z, 0.48, 0.421, 1.84, 0.078, 2);
      board(oak, bx, 0.224, z, 0.538, 0.102, 1.89, 0.062);
      for (let i = 0; i < 5; i++) {
        const v = z + (i - 2) * 0.364;
        spray(bx, 0.246, v, range(0.292, 0.42), 13, 0.133);
        if (i !== 2)
          flower(
            bx + 0.067 * s * cos(i * 2),
            range(0.514, 0.62),
            v,
            range(0.088, 0.146),
            pick([milk, saffron, coral, red]),
          );
      }
    }
  }
  finish("Cutaway cedar beams, pegs and window boxes");

  // The old round light is a garden-facing arch with deep reveals, a fan
  // of glazing bars, and several layers of relief behind the glass.
  local(windowX, 0, 0, () => {
    const spring = 1.907;
    function arch(c, r, base, z) {
      const edge = [
        [-r, base],
        [r, base],
      ];
      for (let i = 0; i <= 32; i++) edge.push([r * cos((i * PI) / 32), spring + r * sin((i * PI) / 32)]);
      inlay(c, z, edge);
    }
    arch(plum, 1.143, 0.581, 0.03);
    arch(cedar, 1.097, 0.629, 0.056);
    arch(honey, 1.024, 0.684, 0.086);
    arch(deep, 0.955, 0.706, 0.109);
    arch(0x5bcee9, 0.911, 0.75, 0.124);
    const light = tint(0xfffac4, 1.48);
    surface(18, 12, (u, v) => {
      const x = (2 * u - 1) * 0.91;
      return [
        x,
        0.75 + v * (spring - 0.75 + sqrt(0.911 ** 2 - x * x)),
        0.13,
        mix(0x53c5e6, light, (1 - v) ** 2),
        1.18,
      ];
    });
    ellipse(tint(0xffed86, 1.7), 0.358, 2.295, 0.143, 0.19, 0.19, 22);
    for (const [x, y] of [
      [-0.419, 2.233],
      [0.483, 1.96],
    ]) {
      for (let j = -1; j <= 1; j++)
        ellipse(
          tint(milk, 1.25),
          x + j * 0.133,
          y - 0.047 * abs(j),
          0.152 + j * 0.003,
          j ? 0.119 : 0.143,
          j ? 0.051 : 0.093,
        );
    }
    const hills = (c, z, line) => inlay(c, z, [[-0.909, 0.75], [0.909, 0.75], ...line.reverse()]);
    hills(0x5996ae, 0.162, [
      [-0.909, 1.55],
      [-0.713, 1.682],
      [-0.38, 2.05],
      [-0.23, 2.066],
      [-0.068, 1.808],
      [0.24, 1.525],
      [0.642, 1.79],
      [0.909, 1.62],
    ]);
    inlay(0xbadbd3, 0.168, [
      [-0.38, 2.05],
      [-0.23, 2.066],
      [-0.087, 1.831],
      [-0.305, 1.956],
      [-0.471, 1.951],
    ]);
    hills(0x51ab88, 0.175, [
      [-0.909, 1.56],
      [-0.56, 1.622],
      [0.067, 1.316],
      [0.488, 1.575],
      [0.909, 1.64],
    ]);
    hills(0xb9db5d, 0.186, [
      [-0.909, 1.418],
      [-0.424, 1.265],
      [0.26, 1.298],
      [0.909, 1.508],
    ]);
    for (let i = 0; i < 10; i++) {
      const x = -0.805 + i * 0.178,
        h = 1.071 + 0.28 * abs(x) + range(-0.065, 0.106);
      ellipse(0x398352, x, h - 0.139, 0.195 + i * 0.002, 0.143, 0.264);
      ellipse(0x7bc545, x + 0.021, h + 0.017, 0.219 + i * 0.002, 0.111, 0.149);
    }
    board(honey, 0, 1.79, 0.27, 1.86, 0.068, 0.066);
    for (const x of [-0.331, 0.331]) board(honey, x, 1.26, 0.264, 0.057, 1.029, 0.089);
    for (const a of [PI / 4, half, (3 * PI) / 4])
      pipe(
        honey,
        0.031,
        [
          [0, 1.79, 0.276],
          [0.933 * cos(a), 1.79 + 1.033 * sin(a), 0.276],
        ],
        1,
      );
    drop(brass, 0, 1.79, 0.281, 0.118, 0.117, 0.049);
    for (const [r, c, w] of [
      [1.069, oak, 0.085],
      [0.952, straw, 0.042],
    ]) {
      const line = [[r, 0.674, 0.306]];
      for (let i = 0; i <= 22; i++)
        line.push([r * cos((i * PI) / 22), spring + r * sin((i * PI) / 22), 0.306]);
      line.push([-r, 0.674, 0.306]);
      pipe(c, w, line, 42, w, 8);
    }
    board(walnut, 0, 0.641, 0.285, 2.292, 0.19, 0.579, 0.069, 2);
    board(pine, 0, 0.742, 0.286, 2.369, 0.108, 0.663, 0.078, 2);
    board(honey, 0, 0.763, 0.609, 2.218, 0.042, 0.033);
    diamond(brass, 0, 2.983, 0.407, 0.112, 0.144);
    diamond(straw, 0, 2.983, 0.412, 0.06, 0.089);
    planter(0.764, 0.794, 0.409, 0.163, red);
  });
  finish("Arched light looking up Route 111");

  function drawer(x, y, z, w, h, color) {
    board(walnut, x, y, z, w, h, 0.104, 0.028);
    board(color, x, y, z + 0.058, w - 0.07, h - 0.055, 0.044, 0.017);
    board(honey, x, y + h * 0.32, z + 0.081, w - 0.123, 0.016, 0.014);
    drop(brass, x, y, z + 0.099, 0.051, 0.051, 0.04);
  }
  // The glazed cabinet bay on the west side is a box bed. A painted recess
  // and tied-back curtains suggest an enclosure without a roof over the quilt.
  board(deep, 1, 1.652, 0.155, 2.733, 3.123, 0.172);
  for (let i = 0; i < 9; i++) {
    const x = -0.195 + i * 0.299;
    surface(2, 12, (u, v) => {
      const px = x + (u - 0.5) * 0.295,
        y = 0.53 + v * 2.55;
      const light = exp(-sq((px - 0.54) / 0.57) - sq((y - 2.066) / 0.666));
      const paint = mix(petrol, 0x459897, 0.24 + 0.76 * sin(v * PI));
      return [
        px,
        y,
        0.253,
        mix(paint, honey, 0.74 * light),
        (0.61 + 0.31 * sin(v * PI) + 0.34 * light) * (0.94 + 0.06 * sin(u * PI)),
      ];
    });
    if (i % 2 === 1) rosette(surf, straw, x, 1.65, 0.261, 0.071);
  }
  for (const x of [-0.265, 2.315]) {
    board(cedar, x, 0.474, 0.858, 0.154, 0.942, 1.213, 0.049, 2);
    board(pine, x, 0.948, 0.848, 0.183, 0.094, 1.254);
    for (const z of [0.39, 1.342]) {
      turn(
        walnut,
        x,
        0,
        z,
        [
          [0, 0.1],
          [0.109, 0.102],
          [0.156, 0.083],
          [0.84, 0.073],
          [0.903, 0.101, oak],
          [0.96, 0.097],
          [1.03, 0.049, brass],
        ],
        10,
      );
      drop(honey, x, 1.057, z, 0.083, 0.096, 0.083);
    }
  }
  board(plum, 1.017, 0.214, 0.736, 2.6, 0.404, 1.17);
  board(oak, 1.017, 0.4, 0.752, 2.624, 0.076, 1.182);
  for (const x of [0.406, 1.618]) drawer(x, 0.214, 1.254, 1.173, 0.261, cedar);
  turn(
    linen,
    1.018,
    0,
    0.748,
    [
      [0.437, 1.136],
      [0.455, 1.197],
      [0.518, 1.225],
      [0.627, 1.229],
      [0.689, 1.199],
      [0.711, 1.114],
    ],
    28,
    0.468,
    0.29,
  );
  // An overstuffed pillow with piping, soft corners and a tucked centre.
  function pillow(x, y, z, w, d, h, c, yaw, pitch, roll) {
    local(
      x,
      y,
      z,
      () => {
        turn(
          c,
          0,
          0,
          0,
          [
            [-h, 0.52 * w],
            [-h * 0.77, 0.8 * w],
            [-h * 0.38, 0.93 * w],
            [0, w, linen],
            [0.034 * h, 1.047 * w, milk],
            [0.116 * h, w, c],
            [0.66 * h, 0.87 * w],
            [h, 0.52 * w],
            [0.945 * h, 0.195 * w],
          ],
          20,
          d / w,
          0.45,
        );
      },
      yaw,
      pitch,
      roll,
    );
  }
  pillow(0.171, 0.821, 0.8, 0.353, 0.483, 0.152, milk, 0.08, 0.023, -0.26);
  pillow(0.568, 0.901, 0.539, 0.311, 0.303, 0.151, saffron, -0.34, 0.76, -0.31);
  local(0.571, 0.906, 0.54, () => rosette(wine, linen, 0, 0, 0.159, 0.147), -0.34, -0.812, -0.31);
  // Puff every pieced diamond along the same rolled edge. The last row
  // falls down the side, so the patchwork continues over the hanging folds.
  function quilt(u, v) {
    const tail = max(0, (v - 0.714) / 0.286);
    const edge = min(1, tail * 2.03) * half;
    const pleat = 0.027 * sin(27 * u + v) + 0.018 * cos(14 * u - 6 * v);
    const z = 0.239 + 1.024 * min(v / 0.714, 1) + 0.124 * sin(edge) + tail * pleat;
    const y =
      0.816 +
      0.023 * sin(u * 7 + v * 3) +
      0.029 * sin(v * 11 - u * 2) +
      0.028 * cos(13 * u + v) -
      0.124 * (1 - cos(edge)) -
      0.314 * max(0, tail - 0.49) +
      tail * pleat;
    return [0.522 + 1.694 * u + 0.042 * sin(4 * v) * (1 - u), y, z];
  }
  const patches = [
    [wine, red, peach, red, coral],
    [coral, linen, red, linen, wine],
    [red, saffron, linen, coral, red],
    [wine, linen, red, linen, peach],
    [red, coral, wine, red, coral],
  ];
  for (let row = 0; row < 5; row++)
    for (let k = 0; k < 5; k++) {
      const c = patches[row][k];
      // Small triangular gores meet at a round, raised centre.
      const patch = (a, b) => {
        const [x, y, z] = quilt((k + a) / 5, (row + b) / 5);
        const puff = 0.045 * sin(a * PI) * sin(b * PI);
        return [x, y + puff * (row === 4 ? 0.15 : 1), z + (row === 4 ? puff : 0)];
      };
      // Diagonals change direction at the midlines. Duplicate seam colours
      // at the same coordinates so a diamond can never clip through its puff.
      const flowerHue = c === linen ? red : (row + k) % 2 ? straw : peach;
      const seam = new Map();
      const triangle = (...corners) => {
        const inset = corners.every(([i, j]) => abs(i - 3) + abs(j - 3) <= 2);
        for (const [i, j] of corners) {
          const key = i + 7 * j + (inset ? 49 : 0);
          if (!seam.has(key))
            seam.set(
              key,
              pt(
                ...patch(i / 6, j / 6),
                inset ? flowerHue : c,
                0.79 + 0.27 * sin((i * PI) / 6) * sin((j * PI) / 6),
              ),
            );
          index.push(seam.get(key));
        }
      };
      for (let i = 0; i < 6; i++)
        for (let j = 0; j < 6; j++) {
          const corners = [
            [i, j],
            [i, j + 1],
            [i + 1, j + 1],
            [i + 1, j],
          ];
          if (i < 3 === j < 3) corners.push(corners.shift());
          const [a, b, d, e] = corners;
          triangle(a, b, d);
          triangle(a, d, e);
        }
      const inside = (a, b, hue) => {
        const [x, y, z] = patch(a, b);
        return pt(x, y + 0.009, z + (row === 4 ? 0.012 : 0), hue);
      };
      for (let j = 0; j < 3; j++) {
        const a = 0.09 + 0.32 * j;
        quad(
          inside(a, 0.096, linen),
          inside(a + 0.163, 0.096, linen),
          inside(a + 0.163, 0.046, linen),
          inside(a, 0.046, linen),
        );
      }
    }
  surface(8, 24, (u, v) => {
    const [x, y, z] = quilt(0, 1 - v);
    return [
      x - 0.102 + u * 0.231,
      y + 0.022 + 0.073 * sin(u * PI),
      z + 0.058 * (1 - v) ** 6,
      u === 0.25 || u === 0.875 ? peach : milk,
      0.93 + 0.11 * sin(u * PI),
    ];
  });
  for (const [a, b, c] of [
    [0, 0.045, red],
    [0.045, 0.161, straw],
    [0.161, 0.199, wine],
  ]) {
    surface(30, 1, (u, v) => {
      const [x, y, z] = quilt(u, 1);
      return [x, y - b + v * (b - a), z + 0.023, c];
    });
  }
  for (let i = 0; i < 14; i++) {
    const [x, y, z] = quilt((i + 0.5) / 14, 1);
    pipe(
      i % 2 ? straw : honey,
      0.021,
      [
        [x, y - 0.185, z + 0.026],
        [x + 0.017, y - range(0.248, 0.305), z + 0.047],
      ],
      1,
      0.007,
      5,
    );
  }
  // A shallow canopy, with gathers that pinch at the brass tie and open
  // again near the mattress. The valance leaves the light and pillow visible.
  for (const s of sides) {
    const x = 1.017 + s * 1.279;
    surface(18, 24, (u, v) => {
      const waist = exp(-sq((v - 0.304) / 0.123));
      const spread = 0.38 + 0.34 * v - 0.293 * waist;
      const fold = sin(6 * PI * u + v * 1.6);
      return [
        x + (u - 0.5) * spread - s * (0.26 * v ** 2 - 0.041 * waist),
        0.98 + 2.084 * v + 0.051 * fold * (1 - v),
        0.675 + 0.098 * fold * (1 - 0.6 * waist) + 0.164 * (1 - v),
        u < 0.1 || u > 0.9 ? brass : jade,
        0.81 + 0.24 * fold - 0.14 * waist,
      ];
    });
    board(brass, x, 0.98 + 0.304 * 2.084, 0.829, 0.232, 0.078, 0.154);
    drop(straw, x, 1.6, 0.917, 0.056, 0.061, 0.049);
    pipe(
      honey,
      0.015,
      [
        [x, 1.591, 0.929],
        [x - s * 0.064, 1.484, 0.931],
        [x - s * 0.068, 1.354, 0.903],
      ],
      5,
    );
    turn(
      brass,
      x - s * 0.068,
      1.2,
      0.903,
      [
        [0, 0.057],
        [0.126, 0.025],
        [0.168, 0.041],
      ],
      7,
    );
  }
  surface(60, 7, (u, v) => {
    const scallop = (1 - cos(u * tau * 5)) * 0.111;
    return [
      -0.383 + u * 2.778,
      2.877 - scallop + v * (0.255 + scallop),
      0.776 + 0.036 * sin(u * tau * 15),
      v < 0.19 ? straw : petrol,
      0.87 + 0.113 * sin(u * tau * 15),
    ];
  });
  for (let i = 0; i < 5; i++) rosette(honey, linen, -0.108 + 0.556 * i, 2.896, 0.819, 0.093);
  board(walnut, 1, 3.159, 0.508, 2.967, 0.152, 0.904, 0.067, 2);
  board(pine, 1, 3.205, 0.901, 2.959, 0.074, 0.175);
  board(oak, 1, 3.226, 0.623, 2.856, 0.049, 0.417);
  for (const x of [-0.237, 2.237]) {
    board(cedar, x, 3.248, 0.632, 0.129, 0.067, 0.597);
    drop(brass, x, 3.291, 0.757, 0.038, 0.025, 0.038);
  }
  // A bentwood hood over the bed. The silk inset follows the bow
  // of the two rails and tucks under the existing end straps.
  const bow = (u) => 0.306 * sin(PI * u) ** 2;
  const ribs = [
    [0.901, 3.219, walnut],
    [0.901, 3.273, honey],
    [0.86, 3.296, pine],
    [0.814, 3.274, brass],
    [0.786, 3.264, deep],
    [0.726, 3.278, jade],
    [0.571, 3.299, surf],
    [0.445, 3.275, jade],
    [0.421, 3.286, brass],
    [0.39, 3.288, oak],
    [0.361, 3.247, walnut],
    [0.361, 3.207, walnut],
  ];
  surface(32, ribs.length - 1, (u, v, i, j) => {
    const [z, y, c] = ribs[j];
    const rise = bow(u);
    return [-0.188 + 2.376 * u, y + rise, z, c, 0.81 + 0.23 * sin(PI * u) + 0.135 * sin(2 * PI * u)];
  });
  surface(32, 1, (u, v) => [2.188 - 2.376 * u, 3.208 + v * (0.044 + bow(u)), 0.366, walnut]);
  // Close the arch above the valance with a lacquered fan and sunrise.
  surface(32, 3, (u, v) => [
    -0.188 + 2.376 * u,
    3.211 + v * (0.033 + bow(u)),
    0.89,
    v < 0.1 ? jade : petrol,
    0.62 + 0.38 * v,
  ]);
  for (let i = -2; i <= 2; i++) {
    const a = i * 0.635;
    pipe(
      brass,
      0.014,
      [
        [1, 3.237, 0.901],
        [1 + 0.61 * sin(a), 3.237 + 0.282 * cos(a), 0.901],
      ],
      1,
      0.022,
      5,
    );
  }
  drop(coral, 1, 3.248, 0.909, 0.157, 0.13, 0.044, 12);
  drop(straw, 1, 3.248, 0.942, 0.102, 0.085, 0.029, 12);
  // Ribbed bedside paper lantern.
  const glow = tint(0xffd96e, 1.78);
  pipe(
    brass,
    0.019,
    [
      [0.54, 3.18, 0.561],
      [0.54, 2.423, 0.561],
    ],
    1,
  );
  turn(
    walnut,
    0.54,
    1.702,
    0.561,
    [
      [0, 0.091],
      [0.031, 0.14],
      [0.104, 0.107],
      [0.114, 0.173, peach],
      [0.205, 0.211, glow],
      [0.394, 0.224, glow],
      [0.562, 0.191, glow],
      [0.623, 0.136, peach],
      [0.646, 0.124, walnut],
      [0.708, 0.149, oak],
      [0.732, 0.115, brass],
    ],
    16,
  );
  for (const y of [1.953, 2.055, 2.157])
    turn(
      peach,
      0.54,
      y,
      0.561,
      [
        [0, 0.225],
        [0.015, 0.226],
      ],
      16,
    );
  vine(-0.32, 3.236, 1.016, 1.465, 0.009);
  finish("Cabinet bed, hand-pieced coverlet and bedside lantern");

  // Only 24e/24f and 256/257 are blocked. A low tea table leaves the faces
  // of people in the aisle behind it visible from the field camera.
  const tea = 0.668;
  for (const x of [3.783, 5.217])
    for (const z of [2.783, 4.217]) {
      turn(
        walnut,
        x,
        0,
        z,
        [
          [0, 0.123],
          [0.056, 0.133],
          [0.087, 0.102, oak],
          [0.149, 0.083],
          [0.255, 0.101],
          [0.336, 0.143, cedar],
          [0.402, 0.128],
          [0.5, 0.149],
        ],
        10,
        1,
        0.62,
      );
    }
  board(plum, 4.5, 0.439, 3.5, 1.606, 0.225, 1.606, 0.153, 3);
  board(cedar, 4.5, 0.373, 3.5, 1.674, 0.071, 1.674, 0.132, 3);
  for (let i = -2; i <= 2; i++) diamond(brass, 4.5 + i * 0.242, 0.47, 4.309, 0.082, 0.043);
  board(walnut, 4.5, 0.559, 3.5, 1.879, 0.138, 1.879, 0.233, 4);
  board(honey, 4.5, 0.592, 3.5, 1.894, 0.027, 1.894, 0.231, 4);
  board(cedar, 4.5, tea - 0.038, 3.5, 1.856, 0.076, 1.856, 0.213, 4);
  board(oak, 4.5, tea - 0.013, 3.5, 1.761, 0.031, 1.761, 0.185, 4);
  // The cloth follows the lip over the near edge. The stripes and warp
  // threads are woven into it, including a few shortened threads in the hem.
  function runner(u, v) {
    const curl = min(half, max(0, v - 0.82) * 18);
    const hem = max(0, v - 0.907) * 3.57;
    const w = sin(u * PI * 7 + 0.7 * v);
    return [
      4.681 + u * 0.523 + 0.036 * sin(v * 3),
      tea + 0.022 - 0.079 * (1 - cos(curl)) - hem + 0.006 * w + 0.026 * w * hem,
      2.616 + min(v, 0.82) * 2.14 + 0.089 * sin(curl) + hem * (0.07 * w - 0.136),
    ];
  }
  surface(26, 32, (u, v, i) => {
    const band = min(i, 26 - i);
    return [
      ...runner(u, 1 - v),
      band === 1 || band === 4 ? mint : band === 2 ? brass : petrol,
      0.83 + 0.17 * cos(u * PI * 7),
    ];
  });
  for (let j = 0; j < 11; j++) {
    const [x, y, z] = runner(0.5, j * 0.074 + 0.041);
    local(
      x,
      y + 0.014,
      z,
      () => {
        diamond(surf, 0, 0, 0, 0.147, 0.072);
        diamond(j % 2 ? linen : honey, 0, 0, 0.003, 0.078, 0.052);
      },
      0,
      -half,
    );
  }
  for (let i = 0; i < 15; i++) {
    const [x, y, z] = runner((i + 0.5) / 15, 1);
    pipe(
      i % 3 ? straw : mint,
      0.014,
      [
        [x, y + 0.01, z],
        [x + 0.014, y - range(0.067, 0.158), z + 0.021],
      ],
      1,
      0.009,
      5,
    );
  }
  // Lacquered trivet. Small copper studs pin the wicker grip to the kettle.
  const potX = 4.219,
    potZ = 3.279;
  turn(
    plum,
    potX,
    tea,
    potZ,
    [
      [0.004, 0.355],
      [0.028, 0.402],
      [0.061, 0.39, walnut],
      [0.073, 0.359, brass],
      [0.076, 0.329, cedar],
    ],
    28,
  );
  local(
    potX,
    tea + 0.073,
    potZ,
    () => {
      turn(
        red,
        0,
        0,
        0,
        [
          [0, 0.191],
          [0.022, 0.22, ink],
          [0.048, 0.251, wine],
          [0.132, 0.315],
          [0.214, 0.333],
          [0.308, 0.297],
          [0.36, 0.251, coral],
          [0.38, 0.201],
          [0.41, 0.193, ink],
        ],
        28,
      );
      turn(
        ink,
        0,
        0.396,
        0,
        [
          [0, 0.206],
          [0.021, 0.218],
          [0.033, 0.209, brass],
          [0.045, 0.187, red],
          [0.082, 0.133, coral],
          [0.096, 0.069],
          [0.11, 0.04, brass],
        ],
        22,
      );
      drop(ink, 0, 0.53, 0, 0.082, 0.053, 0.082, 12);
      drop(brass, 0, 0.572, 0, 0.043, 0.02, 0.043);
      for (let i = -1; i <= 1; i++)
        local(0, 0, 0, () => rosette(straw, brass, 0, 0.205, 0.334, i ? 0.052 : 0.093), i * 0.535);
      for (const s of sides) {
        drop(wine, s * 0.287, 0.307, 0, 0.075, 0.069, 0.085);
        drop(brass, s * 0.297, 0.323, 0.059, 0.045, 0.044, 0.034);
      }
      const handle = (t) => [0.331 * cos(PI * t), 0.335 + 0.461 * sin(PI * t), -0.031 * sin(t * PI)];
      pipe(
        ink,
        0.035,
        Array.from({ length: 11 }, (_, i) => handle(i / 10)),
        26,
        0.035,
        8,
      );
      for (let j = 0; j < 9; j++)
        pipe(j % 2 ? oak : honey, 0.047, [handle(0.325 + j * 0.039), handle(0.361 + j * 0.039)], 1, 0.047, 8);
      // Gooseneck, rolled lip and a dark interior under the rising steam.
      pipe(
        red,
        0.117,
        [
          [-0.232, 0.159, 0.063],
          [-0.374, 0.211, 0.083],
          [-0.446, 0.37, 0.106],
          [-0.505, 0.434, 0.123],
          [-0.522, 0.473, 0.129],
        ],
        14,
        0.049,
        12,
      );
      turn(
        brass,
        -0.522,
        0.461,
        0.129,
        [
          [0, 0.052],
          [0.031, 0.08],
          [0.044, 0.076],
          [0.046, 0.058, plum],
          [0.039, 0.053, ink],
        ],
        12,
      );
      // Opaque, tapering wisps read at field scale without an alpha pass.
      const vapor = tint(0xfffce4, 1.32);
      pipe(
        vapor,
        0.022,
        [
          [-0.522, 0.51, 0.129],
          [-0.489, 0.614, 0.112],
          [-0.557, 0.733, 0.086],
          [-0.563, 0.813, 0.087],
          [-0.474, 0.926, 0.111],
          [-0.492, 1.022, 0.096],
        ],
        21,
        0.005,
      );
      pipe(
        milk,
        0.015,
        [
          [-0.558, 0.591, 0.13],
          [-0.637, 0.694, 0.124],
          [-0.61, 0.809, 0.094],
          [-0.64, 0.897, 0.113],
        ],
        14,
        0.004,
      );
    },
    0.218,
  );
  function cup(x, y, z, c) {
    turn(
      c,
      x,
      y,
      z,
      [
        [0, 0.082],
        [0.023, 0.151],
        [0.047, 0.172],
        [0.053, 0.151, straw],
        [0.037, 0.102, linen],
      ],
      16,
    );
    turn(
      linen,
      x,
      y + 0.036,
      z,
      [
        [0, 0.064],
        [0.027, 0.066],
        [0.048, 0.093, c],
        [0.106, 0.112, c],
        [0.121, 0.114, linen],
        [0.167, 0.121],
        [0.176, 0.121, brass],
        [0.176, 0.101, milk],
        [0.151, 0.099, walnut],
        [0.153, 0.083, 0x925018],
      ],
      16,
    );
    drop(honey, x + 0.049, y + 0.193, z - 0.024, 0.021, 0.005, 0.009);
  }
  cup(4.086, tea + 0.016, 4.041, jade);
  cup(5.016, tea + 0.044, 3.031, jade);
  turn(
    jade,
    4.913,
    tea + 0.042,
    3.856,
    [
      [0, 0.191],
      [0.036, 0.301],
      [0.074, 0.334],
      [0.086, 0.323, straw],
      [0.058, 0.261, mint],
      [0.037, 0.191, linen],
    ],
    20,
    0.86,
  );
  for (const [x, z, a] of [
    [4.804, 3.89, 3.51],
    [4.917, 3.932, 1.244],
    [5.004, 3.83, -0.136],
  ])
    leaf(fern, x, 0.759, z, a, 0.181, 0.072, 0.054, 0.018);
  for (const [x, z, c] of [
    [4.803, 3.801, milk],
    [5.003, 3.764, pear],
    [4.947, 3.949, coral],
  ]) {
    drop(c, x, 0.832, z, 0.104, 0.082, 0.103, 12);
    for (let i = 0; i < 3; i++)
      drop(straw, x + 0.039 * cos(i * 2.09), 0.905, z + 0.034 * sin(i * 2.09), 0.013, 0.009, 0.008, 6);
  }
  finish("Lacquer table, enamel kettle, tea and three sweets");

  // Tile 21e has television behaviour. Place the glass over the facing tile
  // of the stand, within a half step of the north-facing interaction at 5,2.
  local(5.002, 0, 0, () => {
    board(plum, 0, 0.24, 0.901, 1.081, 0.456, 0.837, 0.064, 2);
    drawer(0, 0.269, 1.291, 0.985, 0.338, jade);
    board(oak, 0, 0.496, 0.889, 1.127, 0.108, 1.003, 0.079, 2);
    for (const x of [-0.347, 0.347]) board(ink, x, 0.598, 0.919, 0.168, 0.121, 0.544);
    board(petrol, 0, 0.978, 0.879, 1.013, 0.719, 0.762, 0.145, 4);
    board(surf, 0, 0.978, 1.154, 1.035, 0.741, 0.327, 0.112, 3);
    board(mint, 0, 1.312, 1.16, 0.947, 0.083, 0.294, 0.078, 3);
    local(
      -0.088,
      0.998,
      1.311,
      () => {
        turn(
          deep,
          0,
          0,
          0,
          [
            [0, 0.408],
            [0.032, 0.411],
            [0.061, 0.386, ink],
            [0.066, 0.348, ink],
            [0.084, 0.336, 0x34647b],
            [0.104, 0.284, 0x377b91],
            [0.114, 0.163, 0x559eaa],
          ],
          28,
          0.754,
          0.38,
        );
      },
      0,
      half,
    );
    inlay(0x8bd1d2, 1.429, [
      [-0.367, 0.934],
      [-0.367, 1.065],
      [-0.231, 1.194],
      [-0.104, 1.194],
    ]);
    inlay(0x72b4c4, 1.429, [
      [-0.313, 0.874],
      [-0.238, 0.88],
      [0.064, 1.183],
      [-0.011, 1.183],
    ]);
    for (const y of [1.074, 1.225]) {
      drop(ink, 0.385, y, 1.339, 0.073, 0.073, 0.039, 10);
      drop(straw, 0.388, y, 1.375, 0.047, 0.047, 0.023, 10);
      pipe(
        walnut,
        0.009,
        [
          [0.374, y - 0.033, 1.397],
          [0.402, y + 0.033, 1.397],
        ],
        1,
      );
    }
    for (let j = 0; j < 4; j++) board(deep, 0.385, 0.784 + 0.049 * j, 1.334, 0.128, 0.021, 0.022, 0.009);
    drop(red, 0.387, 0.693, 1.339, 0.032, 0.024, 0.018);
    for (let j = -3; j <= 3; j++) board(deep, 0.072 * j, 1.342, 0.941, 0.028, 0.012, 0.187, 0.009);
    drop(ink, 0, 1.354, 0.731, 0.142, 0.084, 0.091);
    for (const s of sides) {
      const end = [s * 0.337, 1.863 + s * 0.086, 0.664];
      pipe(deep, 0.016, [[0, 1.37, 0.731], end], 1, 0.009);
      drop(brass, ...end, 0.035);
    }
    // A tiny pendulum clock above the antenna.
    pipe(
      walnut,
      0.022,
      [
        [0, 2.576, 0.286],
        [0, 2.076, 0.286],
      ],
      1,
    );
    drop(brass, 0, 2.071, 0.304, 0.091, 0.127, 0.058);
    local(
      0,
      2.622,
      0.196,
      () => {
        turn(
          walnut,
          0,
          0,
          0,
          [
            [0, 0.353],
            [0.121, 0.395],
            [0.178, 0.373, cedar],
            [0.21, 0.334, brass],
            [0.213, 0.305, walnut],
            [0.215, 0.281, linen],
            [0.219, 0.259, linen],
          ],
          24,
        );
      },
      0,
      half,
    );
    ellipse(linen, 0, 2.622, 0.419, 0.283, 0.283, 24);
    for (let i = 0; i < 12; i++) {
      const a = (i * tau) / 12;
      const r = i % 3 ? 0.011 : 0.025;
      ellipse(cedar, 0.237 * cos(a), 2.622 + 0.237 * sin(a), 0.423, r, r, 6);
    }
    pipe(
      ink,
      0.016,
      [
        [-0.133, 2.694, 0.441],
        [0, 2.622, 0.441],
      ],
      1,
    );
    pipe(
      ink,
      0.012,
      [
        [0, 2.622, 0.441],
        [0.108, 2.786, 0.441],
      ],
      1,
    );
    drop(red, 0, 2.622, 0.457, 0.038, 0.038, 0.023);
  });
  finish("Sea glass television and pendulum clock");

  // 2ae and 2af are bookshelves. 2a1 has a separate picture book script,
  // so the shorter rack on the right displays its covers facing outwards.
  const bindings = [0x394667, red, 0x427471, peach, 0x974333, 0x577538, 0x395378, brass, wine];
  function book(x, y, z, w, h, c, lean = 0) {
    local(
      x,
      y,
      z,
      () => {
        const r = w * 0.5,
          base = pos.length / 3;
        const section = [
          [-r * 0.65, 0.018],
          [r * 0.65, 0.018],
          [r, 0],
          [r, -0.338],
          [-r, -0.338],
          [-r, 0],
        ];
        surface(6, 1, (u, v, i) => [section[i][0], h * v, section[i][1], c, v ? 1 : 0.62], true);
        cap(base + 6, 6);
        inlay(straw, 0.021, [
          [-r * 0.7, h * 0.79],
          [r * 0.7, h * 0.79],
          [r * 0.7, h * 0.841],
          [-r * 0.7, h * 0.841],
        ]);
        if (w > 0.114) diamond(honey, 0, h * 0.357, 0.021, r * 0.56, h * 0.094);
        else
          inlay(linen, 0.021, [
            [-r * 0.68, h * 0.16],
            [r * 0.68, h * 0.16],
            [r * 0.68, h * 0.21],
            [-r * 0.68, h * 0.21],
          ]);
      },
      0,
      0,
      lean,
    );
  }
  function shelf(x, w, h, rows, paint) {
    board(deep, x, h * 0.5, 0.503, w, 0.962 * h, 0.133);
    board(plum, x, 0.084, 0.901, w + 0.042, 0.168, 0.822);
    for (const s of sides) {
      const edge = x + (s * (w - 0.123)) / 2;
      board(paint, edge, h * 0.5, 0.867, 0.123, h, 0.82, 0.036);
      board(surf, edge, h * 0.5, 1.279, 0.069, h - 0.221, 0.02, 0.009);
      diamond(brass, edge, h - 0.202, 1.299, 0.044, 0.065);
    }
    for (const y of rows) {
      board(paint, x, y - 0.046, 0.912, w - 0.083, 0.092, 0.817);
      board(pine, x, y - 0.044, 1.322, w - 0.11, 0.036, 0.036);
    }
    board(petrol, x, h - 0.052, 0.867, w + 0.096, 0.133, 0.943, 0.062, 2);
    board(oak, x, h + 0.026, 0.857, w + 0.148, 0.089, 0.998, 0.076, 2);
    board(honey, x, h + 0.046, 1.347, w + 0.046, 0.046, 0.045);
  }
  shelf(6.494, 1.878, 2.213, [0.213, 0.823, 1.454], jade);
  for (const [j, y] of [0.213, 0.823, 1.454].entries()) {
    const end = j === 1 ? 6.747 : 7.296;
    let x = j === 2 ? 6.243 : 5.706;
    while (x < end - 0.069) {
      const w = min(end - x, range(0.077, 0.166));
      book(x + w / 2, y, range(1.122, 1.238), w, range(0.376, 0.504), pick(bindings));
      x += w + 0.011;
    }
    if (j === 2) {
      for (let i = 0; i < 4; i++)
        book(
          5.719,
          y + 0.058 + i * 0.119,
          1.213 + 0.019 * sin(4 * i),
          0.106,
          range(0.416, 0.49),
          pick(bindings),
          -half,
        );
    } else if (j === 1) {
      book(6.889, y, 1.151, 0.13, 0.486, wine, 0.251);
      book(7.038, y, 1.171, 0.097, 0.442, pine, 0.261);
      book(7.218, y, 1.124, 0.16, 0.468, deep, 0.245);
    }
  }
  shelf(8.087, 1.114, 1.421, [0.208, 0.791], 0x557d43);
  for (let j = 0; j < 2; j++)
    for (const s of sides) {
      local(
        8.087 + s * 0.207,
        0.208 + 0.583 * j,
        1.211,
        () => {
          const c = j ? (s === 1 ? wine : jade) : s === 1 ? 0x396283 : red;
          board(c, 0, 0.239, -0.071, 0.368, 0.48, 0.132, 0.022);
          board(honey, -0.136, 0.239, 0, 0.019, 0.442, 0.014);
          board(straw, 0.011, 0.429, 0, 0.249, 0.018, 0.014);
          if (s > 0 === !!j) {
            ellipse(saffron, 0.012, 0.254, 0.008, 0.133, 0.133);
            rosette(linen, coral, 0.012, 0.254, 0.011, 0.117);
          } else {
            ellipse(straw, 0.071, 0.297, 0.008, 0.063, 0.067);
            inlay(pear, 0.012, [
              [-0.11, 0.11],
              [-0.038, 0.307],
              [0.069, 0.134],
              [0.123, 0.211],
              [0.159, 0.11],
            ]);
            inlay(mint, 0.016, [
              [-0.11, 0.11],
              [0.05, 0.244],
              [0.159, 0.11],
            ]);
          }
        },
        0,
        -0.13,
      );
    }
  // Earthenware tea canisters, glazed in bands. Leave a clear break in the
  // silhouettes between the two shelves and hang a few herbs from the beam.
  function jar(x, y, z, r, c) {
    turn(c, x, y, z, [
      [0, 0.7 * r],
      [0.136 * r, 0.826 * r],
      [0.29 * r, r],
      [0.48 * r, r, straw],
      [1.18 * r, r],
      [1.37 * r, 0.887 * r],
      [1.52 * r, 0.661 * r],
      [1.6 * r, 0.725 * r, brass],
      [1.68 * r, 0.767 * r, cedar],
      [1.8 * r, 0.666 * r, oak],
      [1.911 * r, 0.189 * r, brass],
    ]);
    drop(walnut, x, y + 1.94 * r, z, 0.231 * r, 0.164 * r, 0.231 * r);
    rosette(linen, brass, x, y + 0.858 * r, z + r + 0.009, 0.364 * r);
  }
  planter(5.966, 2.285, 0.771, 0.249, red);
  vine(5.813, 2.298, 1.334, 0.692, -0.175);
  jar(6.671, 2.285, 0.896, 0.237, petrol);
  jar(7.095, 2.285, 0.918, 0.167, coral);
  planter(8.116, 1.493, 0.809, 0.237, jade);
  for (let j = 0; j < 3; j++) {
    const x = 7.743 + 0.484 * j,
      y = 2.68 - 0.149 * cos(j * 3.2);
    pipe(
      walnut,
      0.019,
      [
        [x, 3.27, 0.26],
        [x, y, 0.299],
      ],
      1,
    );
    for (let k = 0; k < 12; k++) {
      const a = k * 2.4,
        d = 0.103 + 0.012 * k;
      leaf(pick([0x699344, 0x95ab3b, 0x297857]), x, y, 0.336, a, d, 0.052, -range(0.214, 0.555), 0.027);
    }
    board(red, x, y, 0.331, 0.119, 0.084, 0.117);
    for (let k = 0; k < 4; k++)
      drop(
        k % 2 ? coral : saffron,
        x + 0.072 * sin(k * 4),
        y - 0.106 - 0.072 * k,
        0.481,
        0.047,
        0.063,
        0.049,
      );
  }
  turn(
    petrol,
    9.061,
    0,
    0.903,
    [
      [0.003, 0.218],
      [0.046, 0.264],
      [0.22, 0.371],
      [0.309, 0.37, straw],
      [0.334, 0.373, surf],
      [0.483, 0.311],
      [0.611, 0.183],
      [0.696, 0.16, brass],
      [0.732, 0.19],
      [0.762, 0.175, jade],
      [0.751, 0.146, deep],
      [0.683, 0.139, ink],
    ],
    18,
  );
  rosette(linen, brass, 9.061, 0.194, 1.281, 0.094);
  for (let i = 0; i < 12; i++) {
    const a = i * 2.4,
      h = range(1.203, 2.146),
      x = 9.058 + 0.313 * sin(a),
      z = 0.914 + 0.287 * cos(a);
    pipe(
      fern,
      0.019,
      [
        [9.054, 0.648, 0.917],
        [9 + 0.156 * sin(a), 1.07, 0.83],
        [x, h, z],
      ],
      5,
      0.009,
      5,
    );
    leaf(pear, x, h - 0.251, z, a, 0.184, 0.073, 0.094, 0.111);
    flower(x, h, z, range(0.104, 0.188), pick([milk, red, coral, saffron]));
  }
  spray(9.003, 0.801, 0.907, 0.455, 26, 0.105);
  finish("Bookcase, illustrated stories, glazed caddies and drying herbs");

  // At 3,1 and 4,1 the wall is still solid beneath the arch. A mending
  // bench and the spare covers sit entirely behind the east-west aisle.
  board(plum, 3.457, 0.18, 0.932, 1.929, 0.326, 0.753, 0.072, 2);
  board(oak, 3.457, 0.373, 0.938, 1.997, 0.114, 0.911, 0.094, 2);
  for (const x of [2.99, 3.927]) drawer(x, 0.188, 1.301, 0.896, 0.25, cedar);
  for (const [j, c] of [red, linen, jade].entries()) {
    local(
      3.034,
      0.503 + j * 0.146,
      0.968,
      () => {
        turn(
          c,
          0,
          0,
          0,
          [
            [-0.081, 0.4],
            [-0.051, 0.476],
            [0.024, 0.486],
            [0.074, 0.428],
            [0.079, 0.238],
          ],
          24,
          0.666,
          0.314,
        );
        for (const s of sides) {
          const x = 0.319 * s;
          surface(3, 12, (u, t) => {
            const v = 1 - t,
              a = min(half, max(0, v - 0.75) * 3 * PI);
            return [
              x + 0.081 * (u - 0.5),
              0.085 - 0.059 * (1 - cos(a)) - 0.69 * max(0, v - 0.917),
              0.702 * min(v, 0.75) - 0.265 + 0.065 * sin(a),
              u < 0.5 ? straw : honey,
            ];
          });
        }
        for (let i = -2; i <= 2; i++) diamond(straw, 0.08 * i, 0.021, 0.332, 0.021, 0.022);
      },
      0.059 * cos(j * 3),
    );
  }
  local(3.959, 0.429, 0.987, () => {
    const wicker = [
      [0, 0.242],
      [0.051, 0.267],
    ];
    for (let j = 0; j < 6; j++) {
      const r = 0.281 + 0.013 * j;
      wicker.push([0.065 + 0.045 * j, r, cedar], [0.081 + 0.045 * j, r + 0.013, pine]);
    }
    wicker.push(
      [0.325, 0.378, walnut],
      [0.354, 0.388, honey],
      [0.372, 0.369, pine],
      [0.353, 0.327, walnut],
      [0.24, 0.289, plum],
    );
    turn(oak, 0, 0, 0, wicker, 20, 0.92);
    for (let i = 0; i < 18; i++) {
      const a = (tau * i) / 18;
      pipe(
        i % 2 ? oak : honey,
        0.012,
        [
          [0.269 * sin(a), 0.048, 0.248 * cos(a)],
          [0.366 * sin(a), 0.325, 0.337 * cos(a)],
        ],
        1,
        0.017,
        5,
      );
    }
    for (const [x, z, c, t] of [
      [-0.138, 0.086, red, -0.52],
      [0.144, 0.064, saffron, 0.76],
      [-0.005, -0.133, surf, 0.3],
    ]) {
      local(
        x,
        0.383,
        z,
        () => {
          drop(c, 0, 0, 0, 0.146, 0.153, 0.146, 12);
          for (let i = -2; i <= 2; i++) {
            const r = sqrt(0.149 ** 2 - sq(0.039 * i));
            const yarn = [];
            for (let j = 0; j <= 10; j++) yarn.push([0.039 * i, r * sin(j * 0.326), r * cos(j * 0.326)]);
            pipe(mix(c, linen, 0.216), 0.008, yarn, 10, 0.008, 4);
          }
        },
        t,
      );
    }
    for (const x of [-0.319, 0.165]) {
      const end = [x, 0.77 + 0.156 * x, -0.17];
      pipe(walnut, 0.014, [[0, 0.424, -0.051], end], 1);
      drop(brass, ...end, 0.038);
    }
  });
  finish("Mending basket and folded guest blankets");
}
