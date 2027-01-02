export const name = "Oldale Town";
export const actors = { 1: 1, 2: 3, 3: 2, 4: 7 };
export default function oldale({ T, root, buildings, tree, path, sign, house, flower, random, boulder }) {
  path(
    [
      [9.48, -1],
      [9.38, 2.51],
      [9.72, 5.2],
      [9.74, 7.23],
      [8.43, 9.83],
      [9.61, 11.69],
      [9.86, 13.57],
      [9.33, 17.22],
      [9.54, 20],
    ],
    1.05,
  );
  path(
    [
      [-1, 10.57],
      [4.97, 9.87],
      [8.61, 10.19],
      [10.16, 11.61],
      [13.26, 10.94],
      [15.7, 9.41],
      [15.75, 8.72],
    ],
    0.95,
  );
  path(
    [
      [5, 7],
      [5.09, 9.91],
    ],
    0.66,
  );
  path(
    [
      [14, 6],
      [14, 8.83],
      [13.22, 10.96],
    ],
    0.75,
  );
  path(
    [
      [14.1, 7.79],
      [9.52, 6.57],
    ],
    0.78,
  );
  path(
    [
      [6, 16],
      [6.29, 17.51],
      [9.5, 17.86],
      [14.61, 17.93],
      [15, 16],
    ],
    0.726,
  );
  house(5, 7);
  house(15, 16);
  storefront(T, root, buildings, 6, 16, true);
  storefront(T, root, buildings, 14, 6, false);
  sign(11, 9);
  wayside(T, root, 11, 9);
  for (const [x, z] of [
    [0.52, 3.13],
    [0.67, 5.33],
    [0.61, 8.44],
    [0.52, 13.3],
    [0.89, 15.51],
    [2.44, 16.44],
    [2.33, 18.72],
    [0.33, 18.51],
    [18.65, 3.93],
    [18.73, 6.08],
    [18.6, 12.57],
    [18.83, 15.81],
    [18.11, 18.41],
    [16.45, 18.66],
  ]) {
    tree(x, z, 0.91 + 0.285 * random());
    for (let i = 0; i < 4; i++) boulder(x + random() - 0.5, z + random() - 0.5, 0.26 * random() + 0.22);
  }
  for (let x = 0.57; x < 20; x += 2.14) if (x < 8 || x > 12) tree(x, 0.49, 1.16);
  for (let z = -3; z < 23; z += 2.28) tree(21.61, z, 0.98 + random() * 0.52);
  for (const [x, z, h] of [
    [2.46, 5.64, 3.28],
    [11, 8.25, 0.43],
    [9.53, 8.73, 0.47],
    [12.06, 15.44, 1.78],
    [3.99, 15.85, 1.02],
  ]) {
    for (let i = 0; i < h * 30; i++)
      flower(x + random() * 0.75 - 0.38, z + (random() - 0.5) * h, random() < 0.5 ? 0xffb929 : 0xf8f4ef);
  }
}

// The sign stays on its original post. A folded copper hood and two low
// drifts of broad leaves frame the board, leaving the south approach open.
function wayside(T, root, x, z) {
  const { sin, cos, PI } = Math;
  const p = [],
    colors = [],
    indices = [],
    tint = new T.Color();
  function point(u, y, v, c, gain = 1) {
    tint.set(c).multiplyScalar(gain);
    colors.push(tint.r, tint.g, tint.b);
    p.push(u, y, v);
  }
  function strip(cols, rows, draw) {
    for (let j = 0; j <= rows; j++) {
      for (let i = 0; i <= cols; i++) {
        const a = p.length / 3;
        draw(i / cols, j / rows, i, j);
        if (i && j) indices.push(a - cols - 2, a - cols - 1, a, a - cols - 2, a, a - 1);
      }
    }
  }
  // Cedar bearer over the existing cap, between the two gable ends.
  const beam = [
    [-0.095, 1.079],
    [0.095, 1.079],
    [0.095, 1.154],
    [-0.095, 1.154],
  ];
  strip(4, 1, (u, t, i) => {
    const [v, h] = beam[i % 4];
    point((0.5 - t) * 1.186, h, v, 0x9b5336);
  });
  // The two pitches meet on a raised seam. Turn the edge of each
  // patinated pan back under itself to expose a sliver of bright metal.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 7; i++) {
      const glaze = [0x298482, 0x35948c, 0x26747a, 0x449e8e][(i + 2 + side) % 4];
      strip(4, 4, (u, t, k, j) => {
        if (side > 0) u = 1 - u;
        const roll = sin(PI * u),
          reach = 0.21 + 0.043 * roll;
        const v = [0, 0.12, reach, reach, reach - 0.04][j];
        const h = [1.266, 1.17, 1.112, 1.08, 1.064][j];
        point(
          (i + u - 3.5) * 0.174,
          h + 0.023 * roll,
          side * v,
          j < 3 ? glaze : 0xe39847,
          [0.6, 1, 1.24, 1, 0.45][j] * (0.76 + 0.24 * roll),
        );
      });
    }
    strip(2, 1, (u, t) => {
      point(
        side * 0.593,
        t ? 1.278 - 0.155 * Math.abs(2 * u - 1) : 1.072,
        side * (0.5 - u) * 0.41,
        t ? 0xf5b353 : 0x884432,
      );
    });
  }
  strip(8, 3, (u, t, i, j) => {
    const r = j === 0 || j === 3 ? 0.002 : 0.047;
    point(
      [-0.63, -0.608, 0.608, 0.63][j],
      1.269 - r * sin(2 * PI * u),
      r * cos(2 * PI * u),
      j === 0 || j === 3 ? 0xffdf87 : 0xdc8744,
    );
  });

  function rosette(a, b, size, phase, blooms) {
    for (let i = 0; i < 11; i++) {
      const angle = phase + 2.4 * i,
        dx = cos(angle),
        dz = sin(angle);
      const length = size * (1 - 0.047 * i + 0.12 * sin(angle * 3));
      const green = [0x398355, 0x81b842, 0x56a259, 0x448f53][i % 4];
      strip(4, 4, (u, t, k) => {
        const bow = sin(PI * t),
          w = size * (0.044 + 0.51 * bow) * (u - 0.5);
        const h = t * (0.17 + 0.059 * i) + 0.35 * bow + (0.29 * Math.abs(w)) / size;
        point(
          a + dx * length * t - dz * w,
          size * h - 0.025,
          b + dz * length * t + dx * w,
          k === 2 ? 0xb1ce54 : green,
          0.24 + 0.66 * t + 0.22 * bow,
        );
      });
    }
    for (let i = 0; i < blooms; i++) {
      const angle = phase + 2.4 * i,
        dx = 0.48 * size * cos(angle),
        dz = 0.48 * size * sin(angle);
      const h = size * (0.89 + 0.17 * cos(i * 4 + phase));
      strip(5, 1, (u, t) => {
        point(a + t * dx + 0.012 * cos(2 * PI * u), h * t, b + t * dz + 0.012 * sin(2 * PI * u), 0x548634);
      });
      strip(20, 4, (u, t, k, j) => {
        const theta = 2 * PI * u,
          petal = cos(5 * theta);
        const r = size * [0.01, 0.084, 0.105, 0.22, 0.276 + 0.05 * petal][j];
        point(
          a + dx + r * cos(theta),
          h + size * ([0.063, 0.04, 0, 0.068, 0.12 + 0.036 * petal][j] - 0.11 * t * sin(theta)),
          b + dz + r * sin(theta),
          [0xffed97, 0xffaf27, 0xb62533, 0xff5543, i === 1 ? 0xffbf83 : 0xff8372][j],
        );
      });
    }
  }
  rosette(-0.33, 0.03, 0.37, 0.5, 2);
  rosette(-0.59, 0.22, 0.225, 2, 0);
  rosette(0.2, 0.09, 0.24, 1, 1);
  rosette(0.49, -0.07, 0.31, 3, 0);
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(p, 3));
  geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const garden = new T.Mesh(geometry, new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide }));
  garden.position.set(x, 0, z);
  root.add(garden);
}

// Both lots are four tiles wide. Work from the warp, half a tile left of
// the roof centre. Vary the tiles without consuming the town's random stream.
function storefront(T, root, buildings, doorX, doorZ, clinic) {
  buildings.push([doorX, doorZ]);
  const { PI, cos, sin, hypot, min, max } = Math;
  const half = PI / 2,
    sides = [-1, 1];
  const ink = 0x233449,
    cedar = 0x67383a,
    oak = 0xa95332,
    copper = 0xd88141;
  const brass = 0xffbb4d,
    cream = 0xffedc4,
    ivory = 0xfffae4,
    honey = 0xffdb84;
  const teal = 0x267d76,
    jade = 0x154e59,
    coral = 0xf24a37;
  const glaze = clinic ? 0xe94437 : 0x238dc4;
  const lining = clinic ? 0x942e40 : 0x195581;
  const trim = clinic ? teal : 0x256591;
  const tiles = clinic
    ? [0xdc4037, 0xef523a, 0xe7473b, 0xd93736, 0xf15c42, 0xe84935]
    : [0x208cc8, 0x299ad1, 0x2c93c6, 0x227fc0, 0x39a7d6, 0x288ecd];

  const positions = [],
    colors = [],
    indices = [];
  const point = new T.Vector3(),
    tint = new T.Color();
  let frame = new T.Matrix4();
  function local(x, y, z, draw, pitch = 0, yaw = 0, roll = 0) {
    const parent = frame;
    const m = new T.Matrix4().makeRotationFromEuler(new T.Euler(pitch, yaw, roll, "YXZ"));
    frame = parent.clone().multiply(m.setPosition(x, y, z));
    draw();
    frame = parent;
  }
  function vertex(x, y, z, c, light = 1) {
    point.set(x, y, z).applyMatrix4(frame);
    // Behind the ridge the back wall and roof drop together. Leave the
    // walkable row at z=-3 visible even at the closest follow position.
    const fall = max(0, -point.z - 1.12);
    point.y *= 1 - 0.445 * fall ** 1.2;
    positions.push(point.x, point.y, point.z);
    tint.set(c);
    colors.push(tint.r * light, tint.g * light, tint.b * (0.12 + 0.88 * light));
  }
  function quad(a, b, c, d) {
    indices.push(a, b, c, a, c, d);
  }
  // Reuse vertices along a curve, split at a hard edge or change of glaze.
  function surface(cols, rows, sample, loop = false) {
    const stride = cols + (loop ? 0 : 1);
    for (let j = 0; j <= rows; j++) {
      for (let i = 0; i < stride; i++) {
        const a = positions.length / 3;
        sample(i / cols, j / rows, i, j);
        if (!j || i === cols) continue;
        const b = loop && i === cols - 1 ? a + 1 - cols : a + 1;
        quad(a - stride, b - stride, b, a);
      }
    }
  }
  const cube = new T.BoxGeometry();
  function bar(c, x, y, z, width, height, depth) {
    const base = positions.length / 3,
      p = cube.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const v = p.getY(i);
      vertex(x + width * p.getX(i), y + height * v, z + depth * p.getZ(i), c, 0.9 + 0.2 * v);
    }
    for (const i of cube.index.array) indices.push(base + i);
  }
  // Rounded enamel plates with a rolled front edge. The same profile turned
  // skyward makes stone treads and the flared lip of the window boxes.
  function plate(c, x, y, z, w, h, d, radius, steps = 3) {
    const r = min(radius, w * 0.48, h * 0.48);
    const b = min(0.032, d * 0.34, r * 0.52);
    const n = 4 * (steps + 1);
    function ring(i, inset, dz, value) {
      const q = Math.floor(i / (steps + 1)),
        t = (q + (i % (steps + 1)) / steps) * half;
      const u = (q === 0 || q === 3 ? 1 : -1) * (w / 2 - r);
      const v = (q < 2 ? 1 : -1) * (h / 2 - r);
      vertex(x + u + cos(t) * (r - inset), y + v + sin(t) * (r - inset), z + dz, c, value);
    }
    surface(
      n,
      2,
      (u, v, i, j) => {
        if (!j) ring(i, 0, -d / 2, 0.55);
        else if (j === 1) ring(i, 0, d / 2 - b, 0.9);
        else ring(i, b, d / 2, 1.09);
      },
      true,
    );
    const mid = positions.length / 3;
    vertex(x, y, z + d / 2, c);
    for (let i = 0; i < n; i++) {
      ring(i, b, d / 2, 1);
      indices.push(mid, mid + 1 + i, mid + 1 + ((i + 1) % n));
    }
  }
  function slab(c, x, y, z, w, h, d, r) {
    local(x, y, z, () => plate(c, 0, 0, 0, w, d, h, r), -half);
  }
  function disc(c, x, y, z, r, depth, n = 20) {
    surface(
      n,
      1,
      (u, v) => {
        const a = 2 * PI * u;
        vertex(x + r * cos(a), y + r * sin(a), z + depth * (v - 0.5), c, 0.56 + 0.4 * v);
      },
      true,
    );
    const base = positions.length / 3;
    vertex(x, y, z + depth / 2, c, 1.09);
    for (let i = 0; i < n; i++) {
      const a = (2 * PI * i) / n;
      vertex(x + r * cos(a), y + r * sin(a), z + depth / 2, c, 0.95);
      indices.push(base, base + 1 + i, base + 1 + ((i + 1) % n));
    }
  }
  function stroke(c, x, y, z, dx, dy, w, d = 0.03) {
    local(
      x + dx / 2,
      y + dy / 2,
      z,
      () => bar(c, 0, 0, 0, hypot(dx, dy) + w * 0.32, w, d),
      0,
      0,
      Math.atan2(dy, dx),
    );
  }

  // The eave follows a continuous rounded hip. The straight runs and
  // quarter circles each occupy their own set of tapered ceramic pans.
  const across = 11,
    along = 6,
    corner = 3;
  const span = across + along + 2 * corner,
    count = span * 2;
  function contour(i, width, depth, r) {
    const s = i >= span ? -1 : 1;
    let j = i % span;
    const a = width - r,
      b = depth - r;
    if (j < across) return [s * a * ((2 * j) / across - 1), s * depth];
    j -= across;
    if (j < corner) {
      const t = (j * half) / corner;
      return [s * (a + r * sin(t)), s * (b + r * cos(t))];
    }
    j -= corner;
    if (j < along) return [s * width, s * b * (1 - (2 * j) / along)];
    const t = ((j - along) * half) / corner;
    return [s * (a + r * cos(t)), -s * (b + r * sin(t))];
  }
  function course(c, w, d, r, profile) {
    surface(
      count,
      profile.length - 1,
      (u, v, i, j) => {
        const [y, offset, value] = profile[j];
        const [x, z] = contour(i, w + offset, d + offset, r + offset);
        vertex(0.5 + x, y, -0.98 + z, c, value);
      },
      true,
    );
  }
  function walls() {
    // The sandstone footings clear the grass but stop inside the lot.
    const stones = [0xbe7d5c, 0xd39469, 0xe2ac7c, 0xc48762];
    for (const s of sides) {
      for (let i = 0; i < (s < 0 ? 2 : 5); i++) {
        const phase = i * 4.73 + s;
        const depth = 0.283 + 0.027 * sin(phase);
        local(
          s * (0.891 + 0.326 * i),
          0.104,
          0.236 + 0.014 * cos(phase),
          () => {
            slab(stones[(i + 1 + s) % 4], 0, 0, 0, 0.317, 0.269 + 0.013 * cos(phase), depth, 0.059);
          },
          0,
          0.046 * sin(phase),
        );
      }
    }
    course(0x78433a, 1.93, 1.15, 0.27, [
      [-0.04, 0, 0.4],
      [0.18, 0, 0.96],
      [0.225, -0.05, 1.15],
    ]);
    course(lining, 1.9, 1.12, 0.25, [
      [0.15, 0, 0.56],
      [0.46, 0, 0.94],
      [0.51, -0.04, 1.05],
    ]);
    course(cream, 1.86, 1.08, 0.24, [
      [0.46, 0, 0.58],
      [0.84, 0, 0.96],
      [1.71, 0, 1],
      [2.08, 0, 0.61],
    ]);
    course(copper, 1.925, 1.145, 0.26, [
      [0.4, 0, 0.61],
      [0.47, 0, 1.08],
      [0.5, -0.07, 1.16],
    ]);
    // Side lights, downpipes and the little wood knees supporting the soffit.
    for (const s of sides) {
      local(
        0.5 + s * 1.86,
        0,
        -0.98,
        () => {
          for (const x of [-0.41, 0.41]) {
            plate(cedar, x, 1.22, 0.012, 0.68, 1.09, 0.09, 0.11);
            plate(trim, x, 1.22, 0.05, 0.61, 1, 0.079, 0.08);
            glass(x, 1.22, 0.093, 0.5, 0.87);
            bar(cream, x, 1.39, 0.112, 0.53, 0.046, 0.058);
            bar(cream, x, 1.22, 0.113, 0.04, 0.9, 0.061);
            bar(oak, x, 0.686, 0.068, 0.73, 0.096, 0.17);
          }
          for (const x of [-0.74, 0, 0.74]) {
            bar(cedar, x, 1.876, 0.078, 0.109, 0.27, 0.217);
            bar(copper, x, 1.879, 0.19, 0.097, 0.081, 0.029);
          }
        },
        0,
        s * half,
      );
      const x = 0.5 + s * 1.816;
      local(
        x,
        0.16,
        0.07,
        () => {
          disc(oak, 0, 0, 0.92, 0.059, 1.84, 10);
          for (const h of [0.18, 0.45, 1.51, 1.77]) disc(copper, 0, 0, h, 0.081, 0.068, 10);
        },
        -half,
      );
    }
    course(cedar, 1.94, 1.2, 0.32, [
      [1.91, -0.14, 0.54],
      [1.97, 0, 0.9],
      [2.09, 0, 1],
    ]);
    course(lining, 1.94, 1.31, 0.43, [
      [1.99, -0.116, 0.58],
      [2.06, -0.01, 0.86],
      [2.23, 0, 1],
    ]);
    course(cream, 1.966, 1.336, 0.456, [
      [2.064, -0.034, 0.72],
      [2.093, 0, 1],
      [2.158, 0, 1.05],
    ]);
    course(glaze, 1.98, 1.35, 0.47, [
      [2.15, -0.015, 0.64],
      [2.18, 0, 1],
      [2.26, 0, 0.72],
    ]);
  }

  function roof() {
    const round = clinic ? 0.48 : 0.35;
    function tilePoint(i, t, lift, c, light) {
      const [x, z] = contour(i, 1.98 - t, 1.35 - t * 0.94, round * (1 - 0.38 * t));
      const y = 2.228 + (clinic ? 0.77 : 0.62) * (1 - (1 - t) ** 1.65);
      vertex(0.5 + x, y + lift, -0.98 + z, c, light);
    }
    surface(count, 5, (u, v, i) => tilePoint(i, v, -0.048, lining, 0.55), true);
    // The shadow under each lapped nose is part of its section. A convex
    // crest and rolled lower edge pick up the low, easterly field light.
    for (let row = 0; row < 5; row++) {
      for (let i = 0; i < count; i++) {
        const clay = tiles[(row * 13 + i * 7 + Math.floor(17 * sin(i * 5.1 + row)) + 18) % tiles.length];
        const lip = 0.006 * cos(i * 1.8 + row * 4);
        surface(4, 4, (u, v, k, j) => {
          const roll = sin(PI * u);
          const start = -0.046 - (clinic ? 0.19 : 0.105) * roll;
          const t = (row + [start + 0.035, start, start + 0.07, 0.51, 1][j]) / 5;
          const h = [-0.042, 0.041, 0.061, 0.03, 0][j] + (0.025 + lip) * roll * (1 - v);
          const value = [0.37, 0.74, 1.16, 1, 0.69][j] * (0.77 + 0.23 * roll);
          tilePoint(i + u, t, h, clay, value);
        });
      }
    }
    const top = clinic ? 2.998 : 2.848;
    slab(lining, 0.5, top - 0.04, -0.98, 2.07, 0.14, 0.92, 0.29);
    if (clinic) {
      // Radial glass lantern set in a brass oval curb.
      for (const [c, r, h] of [
        [copper, 1, 0],
        [cream, 0.94, 0.04],
        [jade, 0.87, 0.076],
      ]) {
        local(
          0.5,
          top + h,
          -0.98,
          () => {
            frame.scale(new T.Vector3(1, 0.437, 1));
            disc(c, 0, 0, 0, r, 0.105, 40);
          },
          -half,
        );
      }
      for (let i = 0; i < 12; i++) {
        surface(4, 4, (u, v) => {
          const a = ((i + u) * PI) / 6,
            r = 0.85 - 0.76 * v;
          const c = i % 2 ? 0x65c6cb : 0x82d7d5;
          vertex(
            0.5 + cos(a) * r,
            top + 0.13 + 0.145 * sin(v * half) + 0.021 * sin(PI * u),
            -0.98 - sin(a) * r * 0.435,
            c,
            (0.54 + v * 0.63) * (0.74 + 0.36 * sin(PI * u)),
          );
        });
        if (i % 2 === 0) {
          surface(2, 6, (u, v) => {
            const a = (i * PI) / 6,
              r = 0.863 - 0.77 * v,
              w = 0.034 * (u - 0.5);
            vertex(
              0.5 + cos(a) * r - sin(a) * w,
              top + 0.138 + 0.148 * sin(v * half) + 0.014 * sin(PI * u),
              -0.98 - sin(a) * r * 0.435 - cos(a) * w,
              jade,
              0.75 + 0.4 * u,
            );
          });
        }
      }
      local(
        0.5,
        top + 0.279,
        -0.98,
        () => {
          disc(copper, 0, 0, 0, 0.135, 0.059, 20);
          disc(brass, 0, 0, 0.036, 0.112, 0.027, 20);
          disc(cream, 0, 0, 0.055, 0.069, 0.023, 16);
        },
        -half,
      );
    } else {
      // Four curved panes in a standing-seam copper frame.
      slab(copper, 0.5, top + 0.038, -0.98, 1.89, 0.107, 0.8, 0.16);
      slab(ink, 0.5, top + 0.083, -0.98, 1.794, 0.079, 0.71, 0.1);
      for (const s of sides) {
        surface(8, 1, (u, v) => {
          const t = s > 0 ? u : 1 - u;
          vertex(
            0.5 + 0.846 * s,
            top + 0.077 + v * (0.058 + 0.158 * sin(PI * t)),
            -0.657 - t * 0.646,
            0x35768c,
            0.62 + 0.4 * v,
          );
        });
      }
      for (let i = 0; i < 4; i++) {
        surface(4, 6, (u, v) => {
          const h = 0.148 * sin(PI * v) + 0.019 * sin(PI * u);
          vertex(
            -0.326 + 0.424 * i + 0.382 * u,
            top + 0.12 + h,
            -0.68 - v * 0.6,
            0x78d6df,
            (0.56 + 0.6 * sin(PI * v)) * (0.82 + 0.18 * sin(PI * u)),
          );
        });
      }
      for (let i = 0; i <= 4; i++) {
        surface(2, 8, (u, v) => {
          vertex(
            -0.375 + 0.424 * i + 0.054 * u,
            top + 0.119 + 0.158 * sin(PI * v) + 0.018 * sin(PI * u),
            -0.657 - v * 0.646,
            cream,
            0.66 + u * 0.45,
          );
        });
      }
    }
  }

  // Shadowed head, reflected sky and a warm bounce off the sill. The two
  // glints sit inside the sash, so the mullions interrupt them in depth.
  function glass(x, y, z, w, h) {
    const sky = [0x50979b, 0xa3e3d5, 0x65bbd0, 0x36759a, 0x203d60];
    surface(4, 4, (u, v, i, j) => {
      vertex(
        x + w * (u - 0.5),
        y + h * (v - 0.5),
        z + 0.008 * sin(PI * u),
        sky[j],
        0.64 + 0.36 * sin(PI * u),
      );
    });
    for (const a of [-0.34, -0.14]) {
      surface(1, 1, (u, v) => {
        vertex(
          x + w * (a + 0.45 * v + u * (a < -0.2 ? 0.13 : 0.049)),
          y + h * (0.47 * v - 0.23),
          z + 0.012,
          v ? 0x94cfe0 : 0xe3ffe6,
        );
      });
    }
  }
  function entry() {
    // Only the low tread projects to the edge of the walkable approach.
    slab(0x865349, 0, 0.028, 0.271, 1.44, 0.088, 0.585, 0.14);
    slab(0xe6ad77, 0, 0.076, 0.252, 1.397, 0.079, 0.565, 0.124);
    slab(cream, 0, 0.119, 0.231, 1.28, 0.063, 0.498, 0.114);
    for (const z of [0.396, 0.437]) bar(copper, 0, 0.153, z, 1.13, 0.013, 0.018);
    plate(cedar, 0, 1.041, 0.139, 1.321, 1.923, 0.132, 0.143);
    plate(ink, 0, 1.034, 0.194, 1.128, 1.848, 0.099, 0.102);
    for (const s of sides) {
      const x = s * 0.264;
      const post = s * 0.59;
      plate(cream, post, 1.036, 0.242, 0.148, 1.886, 0.228, 0.055);
      plate(glaze, post, 1.058, 0.352, 0.074, 1.581, 0.054, 0.03);
      for (const y of [0.267, 1.817]) {
        slab(lining, post, y, 0.233, 0.193, 0.259, 0.281, 0.056);
        slab(brass, post, y + (y < 1 ? 0.115 : -0.098), 0.241, 0.201, 0.045, 0.29, 0.044);
      }
      plate(trim, x, 0.843, 0.249, 0.498, 1.387, 0.063, 0.056);
      plate(jade, x, 0.479, 0.282, 0.41, 0.345, 0.028, 0.065);
      plate(trim, x, 0.479, 0.295, 0.347, 0.278, 0.032, 0.047);
      bar(copper, x, 0.224, 0.288, 0.455, 0.077, 0.026);
      plate(honey, x, 1.088, 0.286, 0.418, 0.812, 0.026, 0.052);
      glass(x, 1.088, 0.302, 0.366, 0.749);
      bar(cream, x, 1.306, 0.329, 0.396, 0.033, 0.034);
      const handle = s * 0.089;
      for (const y of [0.74, 1.039]) {
        disc(cedar, handle, y, 0.327, 0.055, 0.051, 12);
        disc(brass, handle, y, 0.362, 0.034, 0.065, 10);
      }
      surface(
        8,
        5,
        (u, v) => {
          const a = 2 * PI * u;
          vertex(
            handle + 0.022 * sin(a),
            0.74 + 0.299 * v,
            0.388 + 0.022 * cos(a) + 0.044 * sin(PI * v),
            brass,
            0.81 + 0.24 * sin(PI * v),
          );
        },
        true,
      );
    }
    // Amber fanlight, with individual lead cames behind the projecting hood.
    plate(trim, 0, 1.69, 0.252, 1.053, 0.346, 0.112, 0.118);
    plate(honey, 0, 1.682, 0.313, 0.958, 0.242, 0.044, 0.091);
    for (let i = -2; i <= 2; i++) {
      stroke(cedar, i * 0.069, 1.567, 0.345, i * 0.123, 0.232 - Math.abs(i) * 0.021, 0.024);
    }
    disc(brass, 0, 1.582, 0.36, 0.079, 0.049, 14);
    for (const s of sides) {
      local(0.566 * s, 1.841, 0.397, () => bar(oak, 0, 0, 0, 0.084, 0.089, 0.359), -0.58);
    }
    slab(cedar, 0, 1.949, 0.33, 1.409, 0.116, 0.624, 0.172);
    slab(cream, 0, 2.009, 0.335, 1.45, 0.094, 0.677, 0.174);
    slab(glaze, 0, 2.075, 0.331, 1.48, 0.139, 0.691, 0.192);
    slab(lining, 0, 2.139, 0.334, 1.37, 0.063, 0.58, 0.152);
    for (const s of sides) {
      disc(brass, s * 0.544, 2.057, 0.666, 0.039, 0.035, 10);
    }
  }

  // Match the heart on the clinic in the next town, including its glint.
  function heart(x, y, z, r) {
    const shape = new T.Shape();
    shape.moveTo(0, 0.42);
    shape.bezierCurveTo(-0.44, 1.14, -1.36, 0.52, -0.74, -0.21);
    shape.quadraticCurveTo(-0.49, -0.53, 0, -0.91);
    shape.quadraticCurveTo(0.49, -0.53, 0.74, -0.21);
    shape.bezierCurveTo(1.36, 0.52, 0.44, 1.14, 0, 0.42);
    const enamel = new T.ExtrudeGeometry(shape, {
      depth: 0.11,
      bevelSize: 0.046,
      bevelThickness: 0.054,
      bevelSegments: 2,
      curveSegments: 6,
    });
    const p = enamel.attributes.position;
    for (let i = 0; i < p.count; i++) {
      indices.push(positions.length / 3);
      vertex(x + r * p.getX(i), y + r * p.getY(i), z + r * p.getZ(i), coral, 0.95 + 0.18 * p.getY(i));
    }
    stroke(ivory, x - 0.68 * r, y + 0.42 * r, z + 0.17 * r, 0.26 * r, 0.13 * r, 0.112 * r, 0.04 * r);
  }

  // Tilt the enamel work towards the high field camera. The lettering is
  // raised on a single fascia above both north-facing sign interactions.
  function signs() {
    local(
      0,
      2.562,
      0.486,
      () => {
        disc(lining, 0, 0, -0.079, 0.55, 0.248, 44);
        disc(ink, 0, 0, 0.038, 0.536, 0.072, 44);
        disc(brass, 0, 0, 0.072, 0.481, 0.049, 40);
        disc(ink, 0, 0, 0.094, 0.448, 0.044, 40);
        if (clinic) {
          disc(cream, 0, 0, 0.117, 0.43, 0.045, 40);
          heart(0, 0, 0.146, 0.354);
        } else {
          disc(trim, 0, 0, 0.117, 0.43, 0.045, 40);
          // A gold shopping satchel with a bent leather handle.
          surface(16, 5, (u, v) => {
            const t = PI * u,
              a = 2 * PI * v;
            const r = 0.15 + 0.034 * cos(a);
            vertex(r * cos(t), 0.109 + r * sin(t), 0.16 + 0.034 * sin(a), ivory);
          });
          plate(oak, 0, -0.071, 0.153, 0.552, 0.409, 0.078, 0.091);
          plate(brass, 0, -0.057, 0.191, 0.521, 0.368, 0.088, 0.067);
          plate(honey, 0, 0.045, 0.234, 0.545, 0.154, 0.045, 0.043);
          // Ivory diamond clasp with a blue enamel inset.
          local(
            0,
            -0.041,
            0.265,
            () => {
              plate(oak, 0, 0, 0, 0.184, 0.184, 0.04, 0.032);
              plate(ivory, 0, 0, 0.023, 0.153, 0.153, 0.037, 0.026);
              plate(trim, 0, 0, 0.044, 0.097, 0.097, 0.036, 0.018);
            },
            0,
            0,
            PI / 4,
          );
        }
      },
      -0.49,
    );

    const letters = {
      I: [
        [0.18, 0, 0.82, 0],
        [0.5, 0, 0.5, 1],
        [0.18, 1, 0.82, 1],
      ],
      D: [[0, 0, 0, 1, 0.52, 1, 0.86, 0.84, 1, 0.62, 1, 0.38, 0.86, 0.16, 0.52, 0, 0, 0]],
      S: [
        [
          0.96, 0.87, 0.76, 1, 0.23, 1, 0, 0.84, 0, 0.68, 0.22, 0.56, 0.79, 0.44, 1, 0.32, 1, 0.16, 0.77, 0,
          0.24, 0, 0.04, 0.13,
        ],
      ],
      H: [
        [0, 0, 0, 1],
        [1, 0, 1, 1],
        [0, 0.5, 1, 0.5],
      ],
      O: [[0, 0.23, 0, 0.77, 0.26, 1, 0.74, 1, 1, 0.77, 1, 0.23, 0.74, 0, 0.26, 0, 0, 0.23]],
      A: [
        [0, 0, 0.41, 1, 0.59, 1, 1, 0],
        [0.154, 0.345, 0.846, 0.345],
      ],
      P: [[0, 0, 0, 1, 0.74, 1, 1, 0.84, 1, 0.59, 0.74, 0.421, 0, 0.421]],
    };
    local(
      1.486,
      2.435,
      0.472,
      () => {
        plate(ink, 0, 0, -0.031, 1.669, 0.642, 0.247, 0.155);
        plate(glaze, 0, 0, 0.073, 1.635, 0.61, 0.099, 0.134);
        plate(cream, 0, 0, 0.126, 1.516, 0.494, 0.062, 0.097);
        const word = clinic ? "AID" : "SHOP";
        const spacing = clinic ? 0.303 : 0.342;
        const paint = clinic ? 0xba2937 : 0x154b75;
        for (let i = 0; i < word.length; i++) {
          const x = (i - (word.length - 1) / 2) * spacing;
          for (const line of letters[word[i]]) {
            for (let j = 0; j < line.length; j += 2) {
              const u = x + (line[j] - 0.5) * 0.216,
                v = (line[j + 1] - 0.5) * 0.299;
              if (j)
                stroke(
                  paint,
                  u,
                  v,
                  0.169,
                  (line[j - 2] - line[j]) * 0.216,
                  (line[j - 1] - line[j + 1]) * 0.299,
                  0.069,
                  0.041,
                );
              disc(paint, u, v, 0.171, 0.0345, 0.041, 8);
            }
          }
        }
        if (clinic) {
          const wingWidth = 0.182;
          for (const s of sides) {
            for (let i = -1; i <= 1; i++) {
              bar(
                glaze,
                s * (0.602 - 0.028 * Math.abs(i)),
                i * 0.096,
                0.165,
                wingWidth - 0.056 * Math.abs(i),
                0.051,
                0.034,
              );
            }
          }
        }
        for (const s of sides) {
          for (const h of [-0.228, 0.228]) disc(brass, s * 0.733, h, 0.127, 0.024, 0.042, 8);
        }
      },
      -0.51,
    );
  }

  function awning() {
    const n = clinic ? 5 : 9,
      pitch = 1.58 / n;
    for (let i = 0; i < n; i++) {
      const c = clinic ? glaze : i % 2 ? ivory : glaze;
      const x = 1.479 + (i - n / 2) * pitch;
      // Spring the canvas out over the bow window and turn it down at
      // the hem. The shop has scallops, the clinic a shallow brass welt.
      surface(6, 5, (u, v, k, j) => {
        const arch = sin(PI * u);
        const y = [1.806, 1.902, 1.951, 2.016, 2.077, 2.109][j];
        const z = [0.558, 0.569, 0.556, 0.461, 0.309, 0.131][j];
        const drop = clinic ? 0.022 : 0.068;
        vertex(
          x + u * pitch,
          y + (j === 0 ? -drop : 0.014) * arch,
          z + 0.022 * arch,
          c,
          [0.69, 1.08, 1.09, 1, 0.83, 0.55][j],
        );
      });
    }
    bar(lining, 1.479, 1.919, 0.301, 1.54, 0.119, 0.336);
    if (clinic) bar(brass, 1.479, 1.834, 0.582, 1.573, 0.032, 0.024);
    for (const s of sides) {
      surface(3, 1, (u, v, i) => {
        const j = s > 0 ? i : 3 - i;
        vertex(
          1.479 + s * 0.79,
          1.871 + v * [0.031, 0.08, 0.145, 0.206][j],
          [0.569, 0.556, 0.461, 0.309][j],
          glaze,
          0.61 + 0.3 * v,
        );
      });
      local(1.479 + s * 0.738, 1.789, 0.322, () => bar(copper, 0, 0, 0, 0.068, 0.076, 0.432), -0.47);
    }
  }
  function bay() {
    // Three separate panes, each with a return to the wall at its own angle.
    plate(cedar, 1.479, 1.218, 0.124, 1.514, 1.385, 0.109, 0.1);
    const corners = [
      [0.759, 0.207],
      [1.18, 0.342],
      [1.778, 0.342],
      [2.199, 0.207],
    ];
    for (let i = 0; i < 3; i++) {
      const [x, z] = corners[i],
        [u, v] = corners[i + 1];
      const w = hypot(u - x, v - z);
      local(
        (x + u) / 2,
        1.218,
        (z + v) / 2,
        () => {
          bar(jade, 0, 0, -0.036, w, 1.323, 0.071);
          glass(0, 0, 0, w - 0.052, 1.166);
          bar(cream, 0, 0.225, 0.046, w + 0.017, 0.048, 0.076);
          bar(copper, 0, 0.19, 0.045, w, 0.021, 0.069);
          for (const s of sides) {
            stroke(honey, 0, 0.24, 0.039, s * (w / 2 - 0.025), 0.241, 0.027, 0.031);
          }
          if (clinic && i !== 1) {
            // Drawn linen gathered with brass ties.
            const s = i === 0 ? -1 : 1;
            surface(12, 7, (a, b, k, j) => {
              const cloth = [0.197, 0.173, 0.107, 0.078, 0.093, 0.145, 0.222, 0.304][j];
              const fold = sin(a * 6 * PI);
              vertex(
                s * (w / 2 - 0.037) + (a - (s < 0 ? 0 : 1)) * cloth,
                -0.576 + 0.758 * b,
                0.032 + 0.014 * fold,
                0xffdf99,
                0.83 + 0.2 * fold,
              );
            });
            bar(copper, s * (w / 2 - 0.079), -0.251, 0.053, 0.119, 0.053, 0.037);
          }
        },
        0,
        -Math.atan2(v - z, u - x),
      );
    }
    for (const [x, z] of corners) {
      plate(cream, x, 1.227, z + 0.044, 0.071, 1.274, 0.097, 0.025, 2);
      bar(trim, x, 1.208, z + 0.095, 0.026, 1.173, 0.027);
    }
    slab(cedar, 1.479, 0.566, 0.236, 1.568, 0.203, 0.414, 0.16);
    slab(copper, 1.479, 0.652, 0.252, 1.605, 0.075, 0.456, 0.163);
    slab(cream, 1.479, 0.691, 0.254, 1.544, 0.063, 0.453, 0.16);
    for (const s of sides) {
      const x = 1.479 + s * 0.539;
      local(x, 0.356, 0.236, () => bar(cedar, 0, 0, 0, 0.113, 0.429, 0.138), 0.51);
      disc(copper, x, 0.352, 0.321, 0.045, 0.049, 10);
    }
    if (clinic) {
      planter(1.482, 0.716, 0.396, 1.183, 9);
    } else {
      // A shelf of stoppered tonic bottles. Keep the labels proud of the
      // glass, which is opaque in the regional vertex-colour material.
      const jars = [0xe65040, brass, 0x7f59bc, 0xfc7a51, teal, 0x7d54a2, brass];
      for (let i = 0; i < jars.length; i++) {
        const x = 0.916 + i * 0.187;
        const z = 0.424 - max(0, Math.abs(x - 1.479) - 0.31) * 0.36;
        const h = [0.281, 0.23, 0.324, 0.368, 0.32, 0.242, 0.291][i];
        const r = [0.057, 0.082, 0.078, 0.048, 0.037, 0.049];
        surface(
          9,
          5,
          (u, v, k, j) => {
            const a = 2 * PI * u;
            vertex(
              x + r[j] * sin(a),
              0.713 + h * [0, 0.13, 0.562, 0.739, 0.81, 0.964][j],
              z + r[j] * cos(a),
              jars[i],
              [0.5, 0.81, 1.1, 1.25, 0.71, 1.1][j],
            );
          },
          true,
        );
        local(x, 0.718 + h * 0.958, z, () => disc(brass, 0, 0, 0, 0.054, 0.049, 10), -half);
        plate(cream, x, 0.713 + h * 0.367, z + 0.073, 0.099, 0.093, 0.022, 0.023, 1);
      }
      bar(oak, 1.477, 0.5, 0.329, 1.348, 0.128, 0.134);
      for (const s of sides) {
        plate(honey, 1.477 + s * 0.434, 0.562, 0.443, 0.23, 0.124, 0.039, 0.023, 1);
        bar(oak, 1.477 + s * 0.434, 0.567, 0.465, 0.134, 0.024, 0.012);
      }
    }
    awning();
  }

  function planter(x, y, z, width, n) {
    slab(cedar, x, y + 0.068, z, width - 0.049, 0.144, 0.192, 0.063);
    slab(oak, x, y + 0.118, z, width, 0.13, 0.203, 0.057);
    slab(copper, x, y + 0.182, z, width + 0.043, 0.064, 0.244, 0.065);
    slab(cedar, x, y + 0.209, z, width - 0.049, 0.027, 0.176, 0.049);
    // Leaves curl over the lip, with the flowers facing up towards the sun.
    for (let i = 0; i < n; i++) {
      const u = x + width * ((i + 0.5) / n - 0.5);
      for (let j = 0; j < 5; j++) {
        const a = j * 2.4 + i * 1.83;
        const size = 0.102 + 0.034 * cos(5 * a);
        const c = [0x37844e, 0x8ec13e, 0x558f3b, 0x307a48, 0x83b946][j];
        surface(2, 3, (s, t) => {
          const w = (0.5 - s) * (0.119 * sin(t * PI) + 0.014);
          const h = 0.168 * t + 0.071 * sin(t * PI) - 0.024 * Math.abs(2 * s - 1);
          vertex(
            u + t * size * sin(a) + w * cos(a),
            y + 0.196 + h - 0.137 * t * t * cos(a),
            z + t * size * cos(a) - w * sin(a),
            c,
            0.48 + 0.69 * t,
          );
        });
      }
      if (i % 3 === 1) continue;
      const c = clinic ? (i % 2 ? 0xff8c70 : ivory) : i % 2 ? honey : 0xff873a;
      local(
        u,
        y + 0.371 + 0.034 * cos(i * 4),
        z + 0.073,
        () => {
          surface(
            20,
            2,
            (s, t) => {
              const a = -s * PI * 2,
                r = 0.014 + t * (0.047 + 0.014 * cos(a * 5));
              vertex(r * cos(a), r * sin(a), 0.034 * t * t, c, 0.68 + t * 0.48);
            },
            true,
          );
          disc(brass, 0, 0, 0.022, 0.026, 0.044, 8);
        },
        -0.75,
        0.33 * sin(i * 8),
      );
    }
  }
  function sideLight() {
    local(-0.995, 0, 0, () => {
      plate(cedar, 0, 1.252, 0.124, 0.605, 1.356, 0.116, 0.229, 5);
      plate(cream, 0, 1.252, 0.172, 0.553, 1.263, 0.092, 0.216, 5);
      plate(trim, 0, 1.254, 0.216, 0.481, 1.183, 0.069, 0.203, 5);
      glass(0, 1.113, 0.258, 0.394, 0.812);
      bar(cream, 0, 1.121, 0.29, 0.036, 0.817, 0.042);
      bar(cream, 0, 1.524, 0.288, 0.47, 0.064, 0.063);
      disc(ink, 0, 1.672, 0.259, 0.159, 0.036);
      disc(honey, 0, 1.672, 0.277, 0.127, 0.029);
      if (clinic) {
        heart(0, 1.672, 0.293, 0.103);
      } else {
        disc(coral, 0, 1.641, 0.306, 0.08, 0.044, 16);
        stroke(teal, 0, 1.702, 0.323, 0.064, 0.054, 0.045);
      }
      slab(cream, 0, 0.565, 0.21, 0.676, 0.171, 0.327, 0.105);
      planter(0, 0.64, 0.319, 0.593, 5);
      for (const s of sides) {
        bar(oak, 0.185 * s, 0.478, 0.26, 0.083, 0.305, 0.166);
      }
    });
  }

  walls();
  roof();
  entry();
  sideLight();
  bay();
  signs();
  const mesh = new T.BufferGeometry();
  mesh.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  mesh.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  mesh.setIndex(indices);
  mesh.computeVertexNormals();
  const building = new T.Mesh(mesh, new T.MeshStandardMaterial({ vertexColors: true }));
  building.name = clinic ? "Oldale clinic" : "Oldale shop";
  building.position.set(doorX, 0, doorZ);
  root.add(building);
}
