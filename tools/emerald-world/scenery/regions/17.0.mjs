// Route 104. Both event positions and hide flags belong to the cartridge.
// The town palette has no Wingull rig. Keep Peeko's smaller alias live, too.
export const name = "Mr. Briney’s Cottage";
export const indoor = true;
export const actors = { 1: 2, 2: 1 };

export default function cottage({ T, root, map, random }) {
  const { sin, cos, PI, hypot, exp, abs, min, max } = Math;
  const tau = 2 * PI,
    half = PI / 2;
  const pick = (a) => a[Math.floor(random() * a.length)];
  const ink = 0x25374c,
    deep = 0x174451,
    blue = 0x21647a,
    teal = 0x278988,
    surf = 0x6ec7ae,
    foam = 0xfff4d8,
    linen = 0xffdf9c,
    red = 0xdc4835,
    plum = 0x552f35,
    dark = 0x783e2e,
    oak = 0xab5832,
    cedar = 0xcc773e,
    maple = 0xe99b50,
    honey = 0xffbe67,
    bronze = 0x9c592d,
    gold = 0xf3ac40;
  const both = [-1, 1];
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.81 });
  const positions = [],
    normals = [],
    colors = [],
    indices = [];
  const p = new T.Vector3(),
    n = new T.Vector3(),
    tint = new T.Color();
  const frame = new T.Matrix4(),
    rotation = new T.Euler();
  const blend = (a, b, k) => new T.Color(a).lerp(new T.Color(b), k);

  // Local frames let the same relief work stand on a wall or lie on a desk.
  function at(x, y, z, draw, yaw = 0, pitch = 0, roll = 0, scale = 1) {
    const saved = frame.clone();
    frame.makeRotationFromEuler(rotation.set(pitch, yaw, roll, "YXZ"));
    frame.scale(p.setScalar(scale)).setPosition(x, y, z).premultiply(saved);
    draw();
    frame.copy(saved);
  }
  function vertex(x, y, z, nx, ny, nz, color, value = 1) {
    p.set(x, y, z).applyMatrix4(frame);
    n.set(nx, ny, nz).transformDirection(frame);
    const k = value * (0.92 + 0.08 * n.y + 0.04 * n.z);
    tint.set(color);
    colors.push(tint.r * k, tint.g * k, tint.b * (0.14 + 0.86 * k));
    positions.push(p.x, p.y, p.z);
    return normals.push(n.x, n.y, n.z) / 3 - 1;
  }
  function finish(label) {
    const g = new T.BufferGeometry();
    for (const [key, arr] of Object.entries({ position: positions, normal: normals, color: colors })) {
      g.setAttribute(key, new T.Float32BufferAttribute(arr, 3));
      arr.length = 0;
    }
    g.setIndex(indices.slice());
    indices.length = 0;
    const mesh = new T.Mesh(g, mat);
    mesh.name = label;
    mesh.castShadow = mesh.receiveShadow = true;
    root.add(mesh);
  }
  function put(g, c, x, y, z, w = 1, h = 1, d = 1) {
    const base = positions.length / 3;
    const { position: a, normal: b } = g.attributes;
    for (let i = 0; i < a.count; i++)
      vertex(
        x + a.getX(i) * w,
        y + a.getY(i) * h,
        z + a.getZ(i) * d,
        b.getX(i) / w,
        b.getY(i) / h,
        b.getZ(i) / d,
        c,
      );
    for (const i of g.index.array) indices.push(i + base);
  }
  const cube = new T.BoxGeometry(),
    globe = new T.SphereGeometry(1, 10, 6);
  const bead = new T.SphereGeometry(1, 7, 4);
  const bar = (...a) => put(cube, ...a);
  const oval = (c, x, y, z, w, h = w, d = w) => put(w < 0.12 ? bead : globe, c, x, y, z, w, h, d);
  function drum(c, x, y, z, r, h, bottom = r, sides = 12) {
    put(new T.CylinderGeometry(r, bottom, h, sides), c, x, y, z);
  }
  function ring(c, x, y, z, r, width, count = 24) {
    put(new T.TorusGeometry(r, width, 6, count), c, x, y, z);
  }
  function line(c, r, pts, steps = 12) {
    const curve = new T.CatmullRomCurve3(pts.map((q) => new T.Vector3(...q)));
    put(new T.TubeGeometry(curve, steps, r, 5), c, 0, 0, 0);
  }
  function rod(c, r, a, b, end = r) {
    const v = new T.Vector3(...b).sub(new T.Vector3(...a));
    const g = new T.CylinderGeometry(end, r, v.length(), 7);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(p.set(0, 1, 0), v.normalize()));
    put(g, c, ...a.map((x, i) => (x + b[i]) * 0.5));
  }

  // Clipped corners, separate flat faces and a burnished bevel on the top arris.
  function board(c, x, y, z, w, h, d, clip = 0.055) {
    const a = w / 2,
      b = d / 2,
      t = min(clip, a * 0.75, b * 0.75);
    const e = min(t * 0.54, h * 0.32, 0.032);
    const corners = [
      [a - t, b],
      [a, b - t],
      [a, t - b],
      [a - t, -b],
      [t - a, -b],
      [-a, t - b],
      [-a, b - t],
      [t - a, b],
    ];
    const top = corners.map(([u, v]) =>
      vertex(x + u * (1 - e / a), y + h / 2, z + v * (1 - e / b), 0, 1, 0, c),
    );
    for (let j = 1; j < 7; j++) indices.push(top[0], top[j], top[j + 1]);
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8;
      const [u, v] = corners[i],
        [s, t] = corners[j];
      const point = (a, b, h, k) => vertex(x + a, y + h, z + b, v - t, 0, s - u, c, k);
      const l = point(u, v, -h / 2, 0.69),
        r = point(s, t, -h / 2, 0.69);
      const m = point(u, v, h / 2 - e, 1.1),
        o = point(s, t, h / 2 - e, 1.1);
      indices.push(l, r, o, l, o, m, m, o, top[j], m, top[j], top[i]);
    }
  }
  // Front-facing inlay. Winding is independent of which side is mirrored.
  function cut(c, z, points) {
    const ids = points.map(([x, y]) => vertex(x, y, z, 0, 0, 1, c));
    const outline = points.map(([x, y]) => new T.Vector2(x, y));
    for (const [a, b, d] of T.ShapeUtils.triangulateShape(outline, [])) indices.push(ids[a], ids[b], ids[d]);
  }
  function disk(c, x, y, z, r, count = 24, ry = r) {
    const center = vertex(x, y, z, 0, 0, 1, c);
    for (let i = 0; i < count; i++) {
      const a = (tau * i) / count;
      vertex(x + r * cos(a), y + ry * sin(a), z, 0, 0, 1, c);
      indices.push(center, center + i + 1, center + ((i + 1) % count) + 1);
    }
  }
  function strip(c, z, r, thickness, start = 0, arc = tau, steps = 48) {
    for (let i = 0; i <= steps; i++) {
      const a = start + (arc * i) / steps;
      for (const v of [r - thickness / 2, r + thickness / 2]) vertex(v * cos(a), v * sin(a), z, 0, 0, 1, c);
      const b = positions.length / 3 - 4;
      if (i) indices.push(b, b + 1, b + 3, b, b + 3, b + 2);
    }
  }
  function rose(r, c, hi, north) {
    for (let j = 0; j < 8; j++)
      at(
        0,
        0,
        0,
        () => {
          const reach = j % 2 ? r * 0.64 : r;
          // The two halves meet the adjacent point along a common 22.5° edge.
          const w = r * 0.235 * Math.tan(PI / 8);
          cut(j === 0 ? north : c, 0, [
            [0, 0],
            [-w, r * 0.235],
            [0, reach],
          ]);
          cut(hi, 0, [
            [0, 0],
            [w, r * 0.235],
            [0, reach],
          ]);
        },
        0,
        0,
        (j * PI) / 4,
      );
    disk(c, 0, 0, 0.003, r * 0.126, 14);
    disk(hi, 0, 0, 0.006, r * 0.072, 12);
  }
  // Shallow dents and grain flecks on a horizontal piece of joinery.
  function grain(x, y, z, w, d, c, count) {
    at(
      x,
      y,
      z,
      () => {
        for (let j = 0; j < count; j++) {
          const u = (random() - 0.5) * w * 0.69,
            v = (random() - 0.5) * d;
          const len = w * (0.038 + random() * 0.107);
          const color = new T.Color(c).multiplyScalar(j % 2 ? 0.726 : 1.239);
          cut(color, 0, [
            [u - len, v],
            [u - 0.017, v + 0.012],
            [u + len, v + 0.005],
            [u + 0.019, v - 0.006],
          ]);
        }
      },
      0,
      -half,
    );
  }

  // The green rush mat in the cartridge spans rows 3–6. Carry the window
  // light and contact shadows across boards, weaving and inlaid compass.
  const shadows = [];
  for (let z = 2; z < map.height; z++)
    for (let x = 0; x < map.width; x++) if (map.solid(x, z)) shadows.push([x, z]);
  function light(x, z) {
    let gap = max(0, min(z - 1.34, x + 0.55, 11.55 - x, 8.65 - z));
    for (const [u, v] of shadows) {
      const d = u < 2 ? hypot(u - x, v - z) - 0.31 : max(abs(u - x), abs(v - z)) - 0.47;
      gap = min(gap, max(0, d));
    }
    const sun = x + 0.49 * z;
    const shafts = exp(-((sun - 6.26) ** 2) / 1.04) + exp(-((sun - 8.03) ** 2) / 0.62);
    return (
      (0.93 - 0.64 * exp(-3.36 * gap)) *
      (0.9 +
        0.54 * shafts * exp(-((z - 3.66) ** 2) / 16) +
        0.12 * sin(0.81 * x + 0.3 * z) +
        0.05 * sin(3.5 * z - 0.46 * x))
    );
  }
  function surface(c, x0, x1, z0, z1, y, nx, nz, shade) {
    for (let j = 0; j <= nz; j++)
      for (let i = 0; i <= nx; i++) {
        const x = x0 + ((x1 - x0) * i) / nx,
          z = z0 + ((z1 - z0) * j) / nz;
        const k = vertex(x, y, z, 0, 1, 0, c, shade(x, z, i, j));
        if (i && j) indices.push(k - nx - 2, k - 1, k, k - nx - 2, k, k - nx - 1);
      }
  }
  // Indigo surround below the cutaway keeps sky clear colour out of the room.
  surface(
    0x22445a,
    -32,
    42,
    -33,
    41,
    -1.23,
    28,
    28,
    (x, z) => 0.13 + 0.63 * exp(-((x - 5.5) ** 2 + (z - 4) ** 2) / 96),
  );
  board(ink, 5.5, -0.41, 4, 12.46, 0.44, 9.5, 0.34);
  board(cedar, 5.5, -0.235, 4, 12.5, 0.075, 9.55, 0.32);
  board(dark, 5.5, -0.12, 4, 12.35, 0.224, 9.34, 0.19);
  const woods = [0xe4a665, 0xe3a264, 0xeeb271, 0xd9995c, 0xe5a25e];
  for (let j = 0; j < 18; j++) {
    const z = -0.5 + j * 0.5;
    if (z >= 3 && z < 6) continue;
    for (let lo = -0.5; lo < 11.5;) {
      const hi = min(11.5, lo + 2.65 + 1.7 * random());
      const c = pick(woods),
        width = hi - lo;
      if (width > 0.02) {
        surface(
          c,
          lo + 0.007,
          hi - 0.007,
          z + 0.006,
          z + 0.494,
          0,
          12,
          4,
          (x, v, i, k) => light(x, v) * (k === 0 || !i || i === 12 ? 0.8 : k === 4 ? 1.07 : 1),
        );
        for (let i = 0; i < 6; i++) {
          const x = lo + width * (0.21 + random() * 0.58);
          const v = z + 0.058 + 0.38 * random(),
            len = width * (0.05 + random() * 0.15);
          const color = new T.Color(i % 2 ? 0xffce86 : 0xb17744).multiplyScalar(light(x, v));
          at(
            x,
            0.002,
            v,
            () =>
              cut(color, 0, [
                [-len, 0],
                [0, 0.008],
                [len, 0.005],
                [len * 0.14, -0.009],
              ]),
            0,
            -half,
          );
        }
      }
      lo = hi;
    }
  }
  const hem = [deep, teal, linen, 0x328e82, 0x91c797, 0x519e82];
  const widths = [0.045, 0.068, 0.045, 0.146, 0.049, 0.032];
  let pad = 0;
  for (let i = 0; i < hem.length; i++) {
    const a = pad,
      b = a + widths[i];
    for (const s of both) {
      const z = 4.58 + s * (2.16 - (a + b) / 2),
        x = 5.5 + s * (5.94 - (a + b) / 2);
      surface(hem[i], -0.44 + a, 11.44 - a, z - widths[i] / 2, z + widths[i] / 2, 0.009, 48, 1, light);
      surface(hem[i], x - widths[i] / 2, x + widths[i] / 2, 2.42 + b, 6.74 - b, 0.009, 1, 18, light);
    }
    pad = b;
  }
  surface(
    0xa2ca8a,
    -0.44 + pad,
    11.44 - pad,
    2.42 + pad,
    6.74 - pad,
    0.009,
    70,
    66,
    (x, z, i, j) => light(x, z) * (0.98 + 0.057 * sin(0.23 * i + j * 2.9) + 0.106 * (random() - 0.5)),
  );
  for (let i = 0; i < 34; i++)
    for (const s of both) {
      const x = 0.22 + i * 0.32,
        z = 4.58 + s * 1.93;
      at(
        x,
        0.013,
        z,
        () =>
          cut(new T.Color(linen).multiplyScalar(light(x, z)), 0, [
            [-0.091, 0],
            [0, 0.049],
            [0.091, 0],
            [0, -0.049],
          ]),
        0,
        -half,
      );
    }
  const compassBase = positions.length;
  at(
    3.87,
    0.012,
    4.58,
    () => {
      disk(0x549d84, 0, 0, 0, 1.57, 80);
      disk(0x236e70, 0, 0, 0.003, 1.52, 80);
      strip(linen, 0.005, 1.44, 0.037, 0, tau, 80);
      strip(surf, 0.005, 1.24, 0.027, 0, tau, 72);
      strip(surf, 0.005, 0.71, 0.024);
      for (let i = 0; i < 48; i++) {
        const a = (tau * i) / 48;
        strip(i % 3 ? surf : linen, 0.006, 1.34, i % 3 ? 0.066 : 0.13, a - 0.011, 0.022, 1);
      }
      at(0, 0, 0.009, () => rose(1.34, 0x12384d, linen, red));
    },
    0,
    -half,
  );
  for (let i = compassBase; i < positions.length; i += 3) {
    const k = light(positions[i], positions[i + 2]);
    for (let j = i; j < i + 3; j++) colors[j] *= k;
  }
  // A pair of gulls and their wake worked into the empty end of the mat.
  for (const [x, z, r] of [
    [9.704, 3.552, 0.471],
    [10.342, 3.893, 0.333],
    [1.122, 5.698, 0.404],
  ]) {
    at(
      x,
      0.013,
      z,
      () => {
        for (const s of both)
          cut(0xffefbc, 0, [
            [0, 0],
            [0.34 * s, 0.195],
            [0.69 * s, 0.256],
            [s, 0.128],
            [0.669 * s, 0.138],
            [0.372 * s, 0.036],
            [0, -0.274],
          ]);
        disk(0x629b7e, 0, -0.565, 0, 0.639, 12, 0.044);
        disk(0x82b47f, -0.24, -0.742, 0, 0.254, 10, 0.037);
      },
      0,
      -half,
      0,
      r,
    );
  }
  finish("Rush carpet, compass rose and sunlit boards");

  // Shipwright's joinery. A cut-down gunwale along each side returns into
  // the tall aft wall. The threshold is open over both Route 104 warps.
  const entry = (map.warps[0].x + map.warps[1].x) / 2;
  const brassPin = (x, y, z) => oval(gold, x, y, z, 0.04, 0.04, 0.027);
  for (const s of both) {
    const x = 5.5 + s * 6.045,
      u = entry + s * 3.57;
    bar(deep, x, 0.12, 4.39, 0.19, 0.53, 8.48);
    board(oak, x, 0.389, 4.39, 0.235, 0.1, 8.5);
    board(cedar, x, 0.456, 4.39, 0.26, 0.072, 8.5);
    const posts = [1.54, 3.83, 6.26, 8.45];
    for (const [i, z] of posts.entries()) {
      board(dark, x, 0.267, z, 0.33, 0.77, 0.33);
      board(cedar, x, 0.66, z, 0.385, 0.103, 0.385);
      drum(bronze, x, 0.718, z, 0.131, 0.064, 0.153, 8);
      drum(gold, x, 0.769, z, 0.098, 0.046, 0.112, 8);
      if (i) {
        const prev = posts[i - 1];
        line(
          0xf9c17a,
          0.04,
          [
            [x, 0.667, prev],
            [x, 0.539, (prev + z) / 2],
            [x, 0.667, z],
          ],
          12,
        );
      }
    }
    board(oak, u, 0.002, 8.53, 5.03, 0.21, 0.21);
    board(honey, u, 0.107, 8.53, 5.04, 0.049, 0.22);
    bar(gold, u, -0.038, 8.643, 4.87, 0.025, 0.017);
    for (let j = 0; j < 5; j++) {
      brassPin(u + j - 2, 0.04, 8.645);
      board(j % 2 ? oak : dark, u + j - 2, 0.134, 8.529, 0.18, 0.036, 0.233, 0.03);
      drum(gold, u + j - 2, 0.154, 8.529, 0.041, 0.025, 0.042, 8);
    }
    bar(dark, x, 1.66, 0, 0.27, 3.55, 1.16);
  }
  board(cedar, entry, -0.106, 8.71, 2.17, 0.18, 0.38);
  board(maple, entry, -0.245, 8.94, 2.25, 0.15, 0.31);
  for (const s of both) {
    bar(bronze, entry + s * 0.858, -0.013, 8.719, 0.134, 0.014, 0.353);
    drum(gold, entry + s * 0.858, 0.001, 8.735, 0.046, 0.018);
  }
  at(
    entry,
    0.012,
    8,
    () => {
      for (const [i, c] of [plum, red, honey, red].entries()) {
        const a = 1.04 - i * 0.054,
          b = 0.506 - i * 0.045;
        cut(c, i * 0.003, [
          [-a, -b],
          [a, -b],
          [a, b],
          [-a, b],
        ]);
      }
      for (const s of both) {
        at(s * 0.5, 0, 0.012, () =>
          cut(foam, 0, [
            [-0.244, 0.119],
            [0, -0.008],
            [0.244, 0.119],
            [0.244, -0.016],
            [0, -0.17],
            [-0.244, -0.016],
          ]),
        );
        for (let j = -2; j <= 2; j++) disk(honey, s * 0.937, j * 0.145, 0.012, 0.028, 6);
      }
    },
    0,
    -half,
  );

  bar(dark, 5.5, 1.99, -0.09, 12.38, 4.03, 0.83);
  for (const [a, b] of [
    [-0.5, 3.79],
    [3.79, 7.21],
    [7.21, 11.5],
  ]) {
    for (let j = 0; j <= 8; j++)
      for (let i = 0; i <= 12; i++) {
        const x = a + ((b - a) * i) / 12,
          y = 1 + j * 0.35;
        const shade = 0.98 - 0.35 * exp(-3 * min(b - x, x - a, 3.81 - y, y - 1));
        const glow =
          exp(-((x - 3.79) ** 2) / 0.4 - (y - 2.12) ** 2 / 0.49) +
          exp(-((x - 7.21) ** 2) / 0.4 - (y - 2.12) ** 2 / 0.49);
        const v = vertex(x, y, 0.34, 0, 0, 1, blend(0xffd894, 0xffac39, glow), shade + glow);
        if (i && j) indices.push(v - 14, v - 13, v, v - 14, v, v - 1);
      }
  }
  for (let i = 0; i < 32; i++)
    board(pick([0x216675, 0x20606b, 0x296e76]), -0.3125 + i * 0.375, 0.58, 0.39, 0.371, 1.16, 0.145, 0.018);
  for (const y of [0.115, 1.14, 3.77]) {
    bar(oak, 5.5, y, 0.434, 12.27, 0.153, 0.21);
    bar(maple, 5.5, y + 0.084, 0.46, 12.31, 0.06, 0.242);
    bar(dark, 5.5, y - 0.084, 0.422, 12.23, 0.045, 0.159);
  }
  board(dark, 5.5, 3.986, -0.02, 12.57, 0.176, 1.35, 0.12);
  board(cedar, 5.5, 4.082, 0.42, 12.47, 0.065, 0.394);
  for (let j = 0; j < 6; j++) grain(0.53 + j * 1.99, 4.117, 0.398, 1.912, 0.236, cedar, 12);
  bar(honey, 5.5, 4.108, 0.558, 12.41, 0.018, 0.031);
  // A single exposed course of curved sea-glass pantiles. Tuck the
  // scalloped ends back to leave the lantern light clear of the eave.
  for (let i = 0; i < 24; i++) {
    const x = 5.5 + (i - 11.5) * 0.516,
      c = pick([0x206477, 0x225869, 0x286775, 0x27687b]);
    for (let j = 0; j <= 6; j++) {
      const a = (PI * j) / 6,
        u = x - 0.257 * cos(a),
        y = 4.094 + 0.122 * sin(a);
      for (const [k, z] of [-0.675, 0.157, 0.226, 0.233].entries()) {
        const v = vertex(
          u,
          y - (k === 3 ? 0.131 : 0),
          z + 0.072 * sin(a),
          -0.51 * cos(a),
          sin(a),
          k === 3 ? 1 : 0,
          k === 3 ? deep : c,
          [0.71, 1, 1.4, 0.53][k],
        );
        if (j && k) indices.push(v - 5, v - 4, v, v - 5, v, v - 1);
      }
    }
  }
  for (const x of [-0.32, 3.79, 7.21, 11.32]) {
    board(oak, x, 4.125, 0.437, 0.285, 0.058, 0.43);
    drum(gold, x, 4.169, 0.441, 0.061, 0.04, 0.075, 8);
    board(dark, x, 1.935, 0.505, 0.28, 3.91, 0.306);
    bar(cedar, x, 1.98, 0.66, 0.188, 3.86, 0.044);
    for (const y of [0.18, 1.18, 3.55, 3.83]) {
      board(y === 1.18 ? bronze : oak, x, y, 0.51, 0.36, 0.13, 0.41);
      brassPin(x, y, 0.72);
    }
    for (const s of both)
      if (x + s > -0.5 && x + s < 11.5) rod(oak, 0.092, [x, 3.15, 0.52], [x + 0.59 * s, 3.75, 0.52], 0.127);
  }

  function window(x, side) {
    at(x, 2.23, 0.395, () => {
      // Recessed glass, concentric caulking and a riveted bronze sash.
      at(0, 0, 0, () => drum(dark, 0, 0, 0, 0.696, 0.19, 0.76, 40), 0, half);
      ring(oak, 0, 0, 0.082, 0.677, 0.083, 40);
      ring(gold, 0, 0, 0.14, 0.609, 0.068, 40);
      ring(ink, 0, 0, 0.141, 0.546, 0.033, 36);
      for (let j = 0; j < 10; j++) {
        const a = (tau * j) / 10;
        brassPin(0.677 * cos(a), 0.677 * sin(a), 0.165);
      }
      // Rolled copper eyebrows drain outboard of the seals. The lip
      // projects furthest at the crown, then dies back into the rim.
      const profile = [
        [0.69, 0.11, deep],
        [0.746, 0.152, teal],
        [0.72, 0.32, surf],
        [0.715, 0.337, gold],
        [0.667, 0.337, bronze],
        [0.656, 0.15, deep],
      ];
      for (let i = 0; i <= 20; i++) {
        const a = (i / 10 - 1) * 1.2;
        for (const [j, [r, depth, c]] of profile.entries()) {
          const z = 0.11 + (depth - 0.11) * cos(a);
          const b = vertex(
            r * sin(a),
            r * cos(a),
            z,
            sin(a),
            cos(a),
            j >= 3 ? 1 : 0,
            c,
            0.68 + 0.46 * cos(a + 0.34),
          );
          const prev = b - profile.length;
          if (i && j) indices.push(prev - 1, prev, b, prev - 1, b, b - 1);
        }
        if (i === 0 || i === 20) {
          const start = positions.length / 3 - profile.length;
          for (let j = 1; j < profile.length - 1; j++)
            indices.push(start, start + j + (i ? 0 : 1), start + j + (i ? 1 : 0));
        }
      }
      // Swing clamps on the lower sash, with a polished thumb tab.
      for (const s of both)
        at(
          s * 0.364,
          -0.49,
          0.206,
          () => {
            bar(bronze, 0, 0, 0, 0.094, 0.215, 0.063);
            bar(gold, 0, 0.058, 0.036, 0.119, 0.085, 0.036);
            oval(linen, 0, -0.045, 0.031, 0.026, 0.026, 0.013);
          },
          0,
          0,
          s * 0.635,
        );
      // A continuous horizon in both round lights.
      for (let j = 0; j <= 32; j++) {
        const y = 0.548 * sin(PI * (j / 32 - 0.5)),
          w = Math.sqrt(max(0, 0.55 ** 2 - y * y));
        const c = y < 0 ? blend(0x267ba4, 0x51dfdc, 1 + y / 0.55) : blend(0xfff8c9, 0x57d4f2, y / 0.55);
        const a = vertex(-w, y, 0.125, 0, 0, 1, c, 1.45);
        vertex(w, y, 0.125, 0, 0, 1, c, 1.45);
        if (j) indices.push(a - 2, a - 1, a + 1, a - 2, a + 1, a);
      }
      if (side > 0) {
        disk(0xfffbcc, 0.173, 0.22, 0.131, 0.125);
        for (let i = 0; i < 4; i++) disk(foam, 0.168, -0.07 - i * 0.065, 0.144, 0.087 - i * 0.012, 8, 0.012);
      }
      cut(0x479f92, 0.135, [
        [-0.54 * side, -0.026],
        [-0.47 * side, 0.205],
        [-0.236 * side, 0.092],
        [-0.163 * side, 0.105],
        [0.057 * side, -0.026],
      ]);
      cut(0xb0d968, 0.14, [
        [-0.53 * side, -0.04],
        [-0.51 * side, 0.077],
        [-0.36 * side, 0.055],
        [-0.12 * side, -0.04],
      ]);
      for (let i = 0; i < 9; i++) {
        const y = -0.067 - random() * 0.318;
        disk(i % 3 ? 0x96f7de : foam, (random() - 0.5) * 0.59, y, 0.149, 0.081, 8, 0.012);
      }
      for (let i = 0; i < 3; i++)
        disk(foam, i * 0.07 - 0.21, 0.317, 0.148, 0.082, 10, 0.022 + (i % 2) * 0.04);
      bar(linen, 0, 0, 0.198, 1.078, 0.039, 0.041);
      bar(linen, 0, 0, 0.196, 0.039, 1.08, 0.041);
      strip(foam, 0.206, 0.486, 0.029, 1.95, 0.76, 11);
    });
  }
  window(4.737, -1);
  window(6.263, 1);
  const cordY = (u) => 3.598 - 0.187 * sin(PI * u);
  line(
    bronze,
    0.02,
    Array.from({ length: 9 }, (_, i) => [3.79 + (3.42 * i) / 8, cordY(i / 8), 0.745]),
  );
  for (let j = 0; j < 9; j++) {
    const t = (j + 0.5) / 9;
    at(
      3.79 + 3.42 * t,
      cordY(t),
      0.75,
      () => {
        cut([red, foam, teal, honey, red, teal, foam, red, blue][j], 0, [
          [-0.148, 0],
          [0, -0.27],
          [0.148, 0],
        ]);
        cut(linen, 0.005, [
          [-0.13, -0.027],
          [0.13, -0.027],
          [0.111, -0.061],
          [-0.111, -0.061],
        ]);
      },
      0,
      0,
      -0.25 * cos(t * PI),
    );
  }
  function lantern(x) {
    rod(ink, 0.04, [x, 2.8, 0.66], [x, 2.8, 1.042]);
    ring(bronze, x, 2.68, 1, 0.112, 0.023, 12);
    drum(ink, x, 2.5, 1, 0.083, 0.14, 0.238, 8);
    drum(gold, x, 2.435, 1, 0.242, 0.049, 0.235, 8);
    oval(0xffc546, x, 2.19, 1, 0.186, 0.296, 0.186);
    oval(0xfff6ac, x, 2.19, 1, 0.196, 0.24, 0.196);
    for (const s of both) rod(bronze, 0.02, [x + s * 0.173, 1.953, 1.065], [x + s * 0.203, 2.433, 1.065]);
    drum(ink, x, 1.94, 1, 0.223, 0.117, 0.169, 8);
    drum(gold, x, 1.873, 1, 0.134, 0.033);
  }
  lantern(3.79);
  lantern(7.21);
  finish("Gunwales, signal flags and twin sea lights");

  // The wall and table charts share the same coastline, shoals and passage
  // south to Dewford. Use a local paper plane with +Y pointing north.
  function chart() {
    bar(0xbb7845, 0, 0, -0.029, 1.91, 1.28, 0.052);
    cut(0xffdf98, 0, [
      [-0.93, -0.61],
      [0.91, -0.61],
      [0.93, 0.607],
      [-0.93, 0.603],
    ]);
    cut(0x84c7be, 0.005, [
      [-0.837, -0.535],
      [0.837, -0.535],
      [0.837, 0.535],
      [-0.837, 0.535],
    ]);
    const coast = [
      [-0.84, 0.53],
      [-0.84, 0.06],
      [-0.63, 0.108],
      [-0.55, 0.26],
      [-0.38, 0.23],
      [-0.31, 0.12],
      [-0.16, 0.105],
      [-0.11, 0.224],
      [0.06, 0.313],
      [0.14, 0.199],
      [0.25, 0.212],
      [0.31, 0.015],
      [0.45, -0.09],
      [0.61, -0.055],
      [0.66, 0.18],
      [0.84, 0.23],
      [0.84, 0.53],
    ];
    cut(linen, 0.01, coast);
    cut(
      0x8ca856,
      0.016,
      coast.map(([x, y]) => [x, 0.09 + 0.83 * y]),
    );
    for (const [x, y, r] of [
      [-0.19, -0.38, 0.144],
      [0.065, -0.068, 0.08],
      [-0.62, -0.073, 0.056],
      [0.132, -0.154, 0.031],
      [0.633, -0.237, 0.054],
      [0.496, -0.281, 0.038],
    ]) {
      disk(linen, x, y, 0.012, r, 9, r * 0.72);
      disk(0x749d60, x - r * 0.11, y + r * 0.04, 0.017, r * 0.77, 8, r * 0.5);
    }
    const route = [
      [-0.409, 0.221],
      [-0.428, 0.025],
      [-0.35, -0.21],
      [-0.193, -0.35],
      [0.08, -0.344],
      [0.28, -0.207],
      [0.366, -0.012],
    ];
    for (let i = 0; i < route.length; i++) {
      const [x, y] = route[i];
      if (i % 3 === 0) disk(red, x, y, 0.023, 0.045, 10);
      if (i) {
        const [u, v] = route[i - 1];
        for (let j = 0; j < 3; j++)
          disk(0xb43d2f, x + ((u - x) * j) / 3, y + ((v - y) * j) / 3, 0.022, 0.016, 7);
      }
    }
    at(-0.625, -0.335, 0.024, () => {
      strip(deep, 0, 0.119, 0.013, 0, tau, 22);
      at(0, 0, 0.005, () => rose(0.192, deep, foam, red));
    });
    for (const s of both) {
      rod(0xffe8ae, 0.054, [0.92 * s, -0.672, 0.014], [0.92 * s, 0.672, 0.014]);
      for (const j of both) disk(oak, 0.92 * s, 0.534 * j, 0.074, 0.033, 8);
    }
  }

  function anchor(x, y, z, size) {
    at(
      x,
      y,
      z,
      () => {
        ring(ink, 0, 0.576, 0, 0.127, 0.042, 18);
        rod(ink, 0.086, [0, -0.525, 0], [0, 0.493, 0], 0.049);
        rod(blue, 0.021, [0.028, -0.53, 0.065], [0.028, 0.435, 0.045]);
        rod(oak, 0.066, [-0.456, 0.319, 0], [0.456, 0.319, 0]);
        for (const s of both) {
          oval(gold, 0.441 * s, 0.32, 0, 0.07);
          line(
            ink,
            0.072,
            [
              [0, -0.527, 0],
              [s * 0.23, -0.451, 0],
              [s * 0.379, -0.288, 0],
              [s * 0.438, -0.093, 0],
            ],
            9,
          );
          cut(ink, 0.052, [
            [s * 0.49, 0.054],
            [s * 0.263, -0.167],
            [s * 0.568, -0.266],
          ]);
          cut(blue, 0.06, [
            [s * 0.49, 0.054],
            [s * 0.405, -0.206],
            [s * 0.568, -0.266],
          ]);
        }
        for (const v of [0.188, 0.24, 0.378]) drum(gold, 0, v, 0, 0.082, 0.041);
      },
      0,
      0,
      -0.14,
      size,
    );
  }
  function wheel(x, y, z) {
    at(x, y, z, () => {
      ring(dark, 0, 0, 0, 0.476, 0.065, 28);
      ring(maple, 0, 0, 0.055, 0.476, 0.027, 28);
      for (let j = 0; j < 8; j++)
        at(
          0,
          0,
          0,
          () => {
            rod(cedar, 0.044, [0, 0, 0], [0, 0.651, 0], 0.027);
            oval(oak, 0, 0.613, 0, 0.054, 0.097, 0.054);
            brassPin(0, 0.477, 0.08);
          },
          0,
          0,
          (j * PI) / 4,
        );
      at(
        0,
        0,
        0.025,
        () => {
          drum(dark, 0, 0, 0, 0.155, 0.14);
          drum(gold, 0, 0.08, 0, 0.116, 0.061, 0.129);
          drum(ink, 0, 0.121, 0, 0.066, 0.039, 0.066, 6);
        },
        0,
        half,
      );
    });
  }
  wheel(0.649, 2.73, 0.58);
  at(
    2.54,
    2.65,
    0.528,
    () => {
      bar(dark, 0, 0, -0.095, 2.07, 1.46, 0.158);
      chart();
    },
    0,
    0,
    -0.036,
  );
  anchor(8.116, 2.43, 0.608, 1.06);
  // Hitch the anchor ring to a cleat, with the free end back over the stock.
  rod(oak, 0.065, [8.196, 3.344, 0.343], [8.196, 3.344, 0.738]);
  brassPin(8.196, 3.344, 0.741);
  line(
    0xe6a256,
    0.029,
    [
      [8.157, 3.043, 0.548],
      [8.112, 3.332, 0.6],
      [8.192, 3.428, 0.663],
      [8.287, 3.329, 0.677],
      [8.251, 3.029, 0.679],
      [8.432, 2.886, 0.708],
      [8.41, 2.604, 0.754],
      [8.282, 2.454, 0.762],
    ],
    22,
  );
  oval(bronze, 8.282, 2.454, 0.762, 0.054, 0.075, 0.054);

  // Continuous garboards flare from the keel to the bulwark. Sections at
  // each end sweep up so the two little boats read even in silhouette.
  function boat(x, y, z, scale, launch) {
    at(
      x,
      y,
      z,
      () => {
        board(dark, 0, 0.049, 0, 1.63, 0.098, 0.452, 0.133);
        bar(gold, 0, 0.058, 0.231, 0.506, 0.052, 0.01);
        for (const s of both) drum(bronze, 0.41 * s, 0.172, 0, 0.046, 0.169, 0.065, 8);
        const stations = [
          [-0.94, 0.122, 0.106],
          [-0.735, 0.202, 0.028],
          [-0.361, 0.253, 0.007],
          [0.174, 0.258, 0],
          [0.627, 0.176, 0.038],
          [0.865, 0.08, 0.086],
          [1.021, 0.016, 0.176],
        ];
        const bands = [
          [0.16, 0.19, dark],
          [0.207, 0.669, red],
          [0.284, 0.866, launch ? foam : deep],
          [0.431, 1, gold],
          [0.463, 1, oak],
          [0.509, 1.04, maple],
        ];
        for (let j = 1; j < bands.length; j++)
          for (const s of both) {
            const base = positions.length / 3;
            for (const [u, r, h] of stations)
              for (let k = j - 1; k <= j; k++) {
                const [v, f] = bands[k];
                vertex(
                  u * (0.69 + 0.638 * v),
                  v + h,
                  s * r * f,
                  u * 0.52,
                  -0.286,
                  s,
                  bands[j - 1][2],
                  k === j ? 1 : 0.76,
                );
              }
            for (let i = base; i < positions.length / 3 - 2; i += 2) {
              if (s > 0) indices.push(i, i + 2, i + 3, i, i + 3, i + 1);
              else indices.push(i, i + 3, i + 2, i, i + 1, i + 3);
            }
          }
        for (const [u, r, h] of [stations[0], stations.at(-1)]) {
          for (const [j, [v, f, c]] of bands.entries()) {
            for (const s of both) vertex(u * (0.69 + 0.638 * v), v + h, s * r * f, u, 0, 0, c);
            const a = positions.length / 3 - 4;
            if (!j) continue;
            if (u < 0) indices.push(a, a + 1, a + 3, a, a + 3, a + 2);
            else indices.push(a, a + 3, a + 1, a, a + 2, a + 3);
          }
        }
        for (let j = 0; j < stations.length; j++) {
          const [u, r, h] = stations[j];
          for (const s of both) vertex(u * 1.015, 0.509 + h, s * r * 1.04, 0, 1, 0, maple);
          const a = positions.length / 3 - 4;
          if (j) indices.push(a, a + 1, a + 3, a, a + 3, a + 2);
        }
        for (let i = 0; i < 5; i++) disk(launch ? blue : linen, i * 0.187 - 0.449, 0.371, 0.257, 0.03, 9);
        if (launch) {
          board(foam, 0, 0.645, 0, 0.679, 0.297, 0.364);
          for (let i = -1; i <= 1; i++) bar(blue, i * 0.191, 0.652, 0.186, 0.138, 0.142, 0.018);
          board(red, 0, 0.819, 0, 0.799, 0.095, 0.491);
          drum(ink, -0.536, 0.784, 0, 0.115, 0.539, 0.126);
          drum(red, -0.536, 0.856, 0, 0.124, 0.135);
          drum(ink, -0.536, 1.061, 0, 0.145, 0.057);
          rod(ink, 0.021, [0.203, 0.807, 0], [0.203, 1.259, 0]);
          cut(red, 0.012, [
            [0.201, 1.24],
            [-0.148, 1.193],
            [0.201, 1.091],
          ]);
          ring(red, 0.002, 0.62, 0.235, 0.103, 0.033, 12);
        } else {
          // Billowed canvas, with a contrasting head cloth and narrow seams.
          function sail(left, right, foot, top, rake, c) {
            const g = new T.PlaneGeometry(1, 1, 8, 8),
              a = g.attributes.position;
            for (let i = 0; i < a.count; i++) {
              const u = Math.sign(right - left) * a.getX(i) + 0.5,
                v = a.getY(i) + 0.5;
              const belly = sin(PI * u) * sin(PI * v);
              a.setXYZ(
                i,
                left + (right - left) * (u * (1 - v * (1 - rake))),
                foot + (top - foot) * v - 0.044 * sin(PI * u),
                0.04 + 0.14 * belly + 0.032 * sin(PI * u),
              );
            }
            g.computeVertexNormals();
            const start = positions.length / 3;
            put(g, c, 0, 0, 0);
            for (let i = 0; i < a.count; i++) {
              const j = Math.floor(i / 9),
                k = i % 9;
              tint.set(c).multiplyScalar(k === 0 || k === 8 || j === 8 ? 0.75 : 1.12);
              tint.toArray(colors, (start + i) * 3);
            }
            if (rake > 0.1) {
              const seam = (j) =>
                Array.from({ length: 9 }, (_, i) => {
                  const k = j * 9 + i;
                  return [a.getX(k), a.getY(k), a.getZ(k) + 0.004];
                });
              line(red, 0.029, seam(2), 10);
              line(cedar, 0.014, seam(8), 10);
            }
          }
          for (const [mast, h, w] of [
            [-0.258, 1.85, -0.606],
            [0.302, 1.53, -0.504],
          ]) {
            rod(oak, 0.029, [mast, 0.484, 0], [mast, h, 0], 0.019);
            rod(oak, 0.022, [mast, 0.728, 0], [mast + w, 0.724, 0]);
            sail(mast - 0.019, mast + w, 0.736, h - 0.197, 0.51, foam);
            cut(red, 0.012, [
              [mast, h],
              [mast - 0.308, h - 0.069],
              [mast, h - 0.14],
            ]);
            line(
              dark,
              0.01,
              [
                [mast, h - 0.149, 0],
                [mast + 0.099, 1.03, 0.149],
                [mast + 0.211, 0.525, 0.217],
              ],
              6,
            );
          }
          rod(oak, 0.024, [0.714, 0.581, 0], [1.217, 0.79, 0], 0.014);
          sail(0.339, 1.058, 0.722, 1.331, 0.042, linen);
          rod(dark, 0.011, [0.31, 1.387, 0], [1.21, 0.789, 0]);
          rod(dark, 0.011, [-0.26, 1.722, 0], [-0.94, 0.62, 0]);
        }
      },
      launch ? -0.21 : 0.118,
      0,
      0,
      scale,
    );
  }

  function locker(x, w, h, c, rows) {
    const z = 0.985,
      step = (h - 0.261) / rows.length;
    board(dark, x, 0.089, z, w - 0.052, 0.17, 0.813);
    board(plum, x, h / 2, z - 0.046, w - 0.084, h - 0.124, 0.799);
    for (const s of both) board(oak, x + s * (w / 2 - 0.079), h / 2, z, 0.09, h - 0.08, 0.848);
    rows.forEach((count, j) => {
      const span = (w - 0.27) / count;
      for (let i = 0; i < count; i++) {
        const u = x + (i - (count - 1) * 0.5) * span,
          y = 0.143 + step * (j + 0.5);
        at(
          u,
          y,
          1.377,
          () => {
            board(c, 0, 0, 0, span - 0.019, 0.101, step - 0.024, 0.026);
            bar(blend(c, linen, 0.2), 0, 0.056, step * 0.343, span - 0.071, 0.011, 0.019);
          },
          0,
          half,
        );
        bar(bronze, u, y, 1.443, 0.173, 0.102, 0.036);
        oval(gold, u, y + 0.011, 1.484, 0.06, 0.045, 0.052);
      }
    });
    board(oak, x, h - 0.112, z, w - 0.049, 0.127, 0.883);
    board(maple, x, h - 0.053, z, w, 0.106, 0.944);
    grain(x, h + 0.002, z, w - 0.15, 0.773, maple, 15);
  }
  locker(1.5, 1.958, 1.414, teal, [2, 2, 3]);
  boat(1.227, 1.414, 1.03, 0.674, true);
  locker(8.023, 0.934, 1.051, cedar, [1, 1]);
  locker(9.502, 1.971, 0.731, teal, [2]);
  // Recess the cargo behind the glass and the central mullion.
  bar(plum, 9.5, 1.226, 0.625, 1.853, 1.123, 0.194);
  for (const x of [8.617, 9.5, 10.383]) bar(oak, x, 1.209, 1, 0.093, 1.061, 0.807);
  for (let i = 0; i < 5; i++) {
    const x = 8.76 + i * 0.142,
      h = 0.563 + 0.22 * random(),
      z = 1.121 + 0.063 * random();
    const c = pick([red, blue, teal, cedar, 0x8c4554]);
    bar(c, x, 0.735 + h / 2, z, 0.129, h, 0.319);
    bar(linen, x, 0.737 + h, z, 0.106, 0.014, 0.276);
    for (const j of [0.16, 0.79]) bar(gold, x, 0.735 + j * h, z + 0.161, 0.102, 0.033, 0.015);
  }
  function bottle(x, y, z, s, c) {
    at(
      x,
      y,
      z,
      () => {
        drum(c, 0, 0.21, 0, 0.145, 0.397, 0.133);
        drum(c, 0, 0.459, 0, 0.062, 0.109, 0.145);
        drum(c, 0, 0.576, 0, 0.062, 0.137);
        drum(c, 0, 0.646, 0, 0.084, 0.052);
        drum(cedar, 0, 0.691, 0, 0.054, 0.053);
        drum(linen, 0, 0.231, 0, 0.144, 0.154, 0.142);
        disk(red, 0, 0.231, 0.15, 0.046, 8);
      },
      0,
      0,
      0,
      s,
    );
  }
  bottle(9.802, 0.72, 1.075, 1.161, teal);
  bottle(10.11, 0.72, 1.131, 0.879, blue);
  for (const x of [9.057, 9.948]) {
    for (const y of [0.772, 1.608]) bar(cedar, x, y, 1.392, 0.874, 0.068, 0.077);
    cut(0x87c8c9, 1.418, [
      [x - 0.342, 1.424],
      [x - 0.342, 1.509],
      [x - 0.278, 1.566],
      [x - 0.197, 1.566],
    ]);
    cut(0xfff3cf, 1.421, [
      [x - 0.34, 1.332],
      [x - 0.34, 1.367],
      [x - 0.145, 1.565],
      [x - 0.102, 1.565],
    ]);
  }
  board(oak, 9.501, 1.696, 1, 1.977, 0.135, 0.862);
  board(maple, 9.501, 1.8, 0.97, 2.051, 0.107, 0.957);
  grain(9.501, 1.856, 0.97, 1.942, 0.831, maple, 19);
  boat(9.526, 1.854, 0.998, 0.995, false);

  // A miniature of Peeko by the launch logs.
  at(
    8.086,
    1.405,
    1.038,
    () => {
      bar(dark, 0, 0, 0, 0.661, 0.69, 0.088);
      bar(gold, 0, 0, 0.041, 0.584, 0.62, 0.043);
      bar(blue, 0, 0, 0.069, 0.524, 0.555, 0.032);
      disk(0x80d0d6, 0, 0, 0.089, 0.239);
      cut(foam, 0.093, [
        [-0.224, 0.146],
        [-0.123, 0.08],
        [0.037, 0.02],
        [0.008, -0.099],
        [-0.096, -0.071],
      ]);
      cut(blue, 0.097, [
        [-0.172, 0.074],
        [-0.122, 0.088],
        [-0.082, -0.063],
        [-0.109, -0.057],
      ]);
      disk(foam, 0.034, -0.043, 0.099, 0.131, 18, 0.099);
      disk(foam, 0.074, 0.042, 0.102, 0.096, 18);
      cut(honey, 0.108, [
        [0.111, 0.069],
        [0.241, -0.003],
        [0.117, -0.021],
      ]);
      cut(ink, 0.111, [
        [0.184, 0.025],
        [0.241, -0.003],
        [0.184, -0.014],
      ]);
      disk(ink, 0.064, 0.057, 0.111, 0.013, 8, 0.038);
    },
    -0.171,
    -0.272,
  );
  finish("Briney's keepsakes, harbour launch and gaff schooner");

  // Low window seat across the two blocked porthole tiles.
  board(dark, 5.5, 0.232, 0.967, 3.068, 0.464, 0.842);
  for (const s of both) {
    const x = 5.5 + 0.729 * s;
    bar(cedar, x, 0.233, 1.382, 1.412, 0.341, 0.058);
    for (const j of both) bar(bronze, x + j * 0.528, 0.233, 1.422, 0.067, 0.344, 0.038);
    bar(gold, x, 0.263, 1.442, 0.235, 0.039, 0.052);
  }
  board(maple, 5.5, 0.471, 0.955, 3.119, 0.103, 0.922);
  board(blue, 5.5, 0.597, 0.997, 2.896, 0.152, 0.796, 0.151);
  board(teal, 5.5, 0.672, 0.997, 2.868, 0.107, 0.776, 0.161);
  line(
    surf,
    0.018,
    [
      [4.076, 0.679, 1.142],
      [4.126, 0.679, 1.335],
      [4.328, 0.679, 1.385],
      [6.672, 0.679, 1.385],
      [6.874, 0.679, 1.335],
      [6.924, 0.679, 1.142],
    ],
    18,
  );
  surface(
    teal,
    4.23,
    6.77,
    0.628,
    1.363,
    0.728,
    34,
    10,
    (x, z) =>
      1.051 - 0.43 * exp(-((abs(x - 5.5) - 1.011) ** 2) / 0.14) + 0.099 * cos(12 * x - 3.18) * cos(z * 9.3),
  );
  for (const s of both)
    for (let j = -1; j <= 1; j++) oval(blue, 5.5 + j * 0.621, 0.731, 0.994 + 0.171 * s, 0.048, 0.009, 0.042);
  for (const s of both) {
    at(
      5.5 + s * 1.011,
      0.921,
      0.887,
      () => {
        const c = s < 0 ? red : linen;
        oval(c, 0, 0, 0, 0.374, 0.331, 0.166);
        for (const j of both) {
          oval(c, j * 0.212, 0, 0, 0.162, 0.311, 0.111);
          line(
            s < 0 ? linen : teal,
            0.027,
            [
              [j * 0.192, -0.29, 0.05],
              [j * 0.192, 0, 0.145],
              [j * 0.192, 0.288, 0.05],
            ],
            7,
          );
        }
        oval(gold, 0, 0, 0.165, 0.047);
      },
      -s * 0.26,
      -0.442,
      0.178 * s,
    );
  }
  // A leather logbook with gilt corners and a ribbon bookmark.
  at(
    5.336,
    0.729,
    1.019,
    () => {
      bar(linen, 0, 0.065, 0, 0.543, 0.103, 0.592);
      for (const y of [0.015, 0.128]) board(0xad3b32, 0, y, 0, 0.579, 0.03, 0.641, 0.031);
      rod(plum, 0.063, [-0.256, 0.072, -0.32], [-0.256, 0.072, 0.32]);
      for (const s of both) {
        bar(gold, 0.238, 0.146, s * 0.269, 0.083, 0.011, 0.079);
        bar(honey, -0.253, 0.139, s * 0.207, 0.084, 0.017, 0.035);
      }
      at(
        0.024,
        0.149,
        0,
        () => {
          strip(gold, 0, 0.16, 0.017, 0, tau, 24);
          at(0, 0, 0.003, () => rose(0.211, gold, linen, honey));
        },
        0,
        -half,
      );
      bar(red, 0.112, 0.084, 0.343, 0.05, 0.012, 0.129);
    },
    -0.198,
  );

  function coil(x, y, z, r, loops) {
    const pts = [];
    for (let i = 0; i <= loops * 10; i++) {
      const a = (i * tau) / 10,
        d = r * (0.81 + 0.038 * cos(3 * a));
      pts.push([x + d * cos(a), y + r * (0.094 + 0.0176 * i), z + d * sin(a)]);
    }
    line(0xedb961, 0.107 * r, pts, loops * 14);
    for (const s of both) {
      const top = y + r * (loops * 0.176 + 0.07);
      rod(linen, r * 0.052, [x + s * r * 0.972, y + r * 0.083, z], [x + s * r * 0.972, top, z]);
      const turn = Array.from({ length: 7 }, (_, i) => {
        const a = (PI * i) / 6;
        return [x + s * r * (0.809 + 0.163 * cos(a)), top + r * 0.163 * sin(a), z];
      });
      line(linen, r * 0.052, turn, 9);
    }
  }
  coil(2.135, 1.414, 0.974, 0.272, 4);

  // Three wine jars occupy exactly the L of solid 2b3/2b4 tiles. Their
  // handles are hollow loops. Lip, shoulder, slip and foot share one skin.
  function jar(x, z, s, glaze) {
    at(
      x,
      0.01,
      z,
      () => {
        const profile = [
          [0, 0.23, plum],
          [0.044, 0.275, bronze],
          [0.149, 0.333, glaze],
          [0.375, 0.405, glaze],
          [0.437, 0.413, glaze],
          [0.452, 0.415, linen],
          [0.49, 0.414, linen],
          [0.508, 0.41, glaze],
          [0.611, 0.375, glaze],
          [0.684, 0.313, honey],
          [0.729, 0.227, blue],
          [0.811, 0.206, deep],
          [0.828, 0.253, blue],
          [0.885, 0.258, teal],
          [0.916, 0.222, surf],
          [0.904, 0.175, blue],
          [0.842, 0.172, deep],
          [0.7, 0.186, ink],
        ];
        for (let j = 0; j < profile.length; j++) {
          const [h, r, c] = profile[j],
            lo = profile[max(0, j - 1)],
            hi = profile[min(profile.length - 1, j + 1)];
          for (let i = 0; i < 18; i++) {
            const a = (tau * i) / 18,
              m = hi[0] - lo[0];
            const k = vertex(
              r * sin(a),
              h,
              r * cos(a),
              m * sin(a),
              lo[1] - hi[1],
              m * cos(a),
              c,
              0.68 + 0.37 * sin(PI * h) + 0.074 * cos(5 * a),
            );
            if (j) {
              const l = i === 17 ? k - 17 : k + 1;
              indices.push(k - 18, l - 18, l, k - 18, l, k);
            }
          }
        }
        drum(0x1f2435, 0, 0.71, 0, 0.193, 0.026, 0.18);
        for (const side of both)
          line(
            glaze,
            0.042,
            [
              [0.204 * side, 0.807, 0],
              [0.422 * side, 0.798, 0],
              [0.444 * side, 0.641, 0],
              [0.379 * side, 0.531, 0],
            ],
            11,
          );
        for (let j = -2; j <= 2; j++)
          at(
            0,
            0,
            0,
            () => {
              at(
                0,
                0.585,
                0.39,
                () =>
                  cut(linen, 0.007, [
                    [0, 0.052],
                    [0.062, 0],
                    [0, -0.052],
                    [-0.062, 0],
                  ]),
                0,
                -0.435,
              );
            },
            j * 0.431,
          );
      },
      0,
      0,
      0,
      s,
    );
    return 0.01 + 0.905 * s;
  }
  function leaves(x, y, z, s, count) {
    for (let j = 0; j < count; j++) {
      const a = j * 2.399 + 0.21 * random(),
        k = j / count;
      const reach = (0.64 - 0.419 * k) * (0.78 + random() * 0.37),
        high = 0.29 + k * 0.761;
      const c = pick(k < 0.48 ? [0x218763, 0x30844a, 0x50a949] : [0x8ecf42, 0xb5d648, 0x57ac42]);
      at(
        x,
        y - 0.104 * s,
        z,
        () => {
          for (let i = 0; i <= 5; i++) {
            const t = i / 5,
              h = high * t + 0.32 * sin(PI * t),
              w = 0.012 + 0.125 * sin(PI * t);
            for (let j = -1; j <= 1; j++) {
              const v = vertex(
                j * w + 0.051 * t * t,
                h - (j ? 0.052 : 0) * sin(PI * t),
                reach * t,
                j * 0.43,
                reach,
                -high - 1.005 * cos(PI * t),
                c,
                (0.39 + 0.75 * t) * (j ? 0.89 : 1.21),
              );
              if (i && j > -1) indices.push(v - 4, v - 1, v, v - 4, v, v - 3);
            }
          }
        },
        a,
        0,
        0,
        s,
      );
    }
  }
  function flowers(x, y, z, s) {
    for (let i = 0; i < 5; i++) {
      const a = 2.4 * i,
        u = x + s * 0.305 * cos(a),
        v = z + s * 0.276 * sin(a),
        h = y + s * (0.65 + random() * 0.457);
      rod(0x669532, 0.018, [x, y - 0.041, z], [u, h, v]);
      at(
        u,
        h,
        v,
        () => {
          const c = i % 2 ? 0xff7457 : 0xffb22e;
          for (let j = 0; j < 5; j++)
            oval(c, 0.076 * cos((tau * j) / 5), 0.076 * sin((tau * j) / 5), 0, 0.069, 0.069, 0.049);
          oval(foam, 0, 0, 0.041, 0.051);
        },
        a * 0.111,
        -0.76,
        0,
        s,
      );
    }
  }
  function garden(x, z, s) {
    drum(0xa64b29, x, 0.365, z, 0.38, 0.73, 0.265);
    drum(cedar, x, 0.689, z, 0.409, 0.156, 0.405);
    drum(0x4c3329, x, 0.771, z, 0.352, 0.026);
    leaves(x, 0.79, z, s, 20);
    flowers(x, 0.78, z, s);
  }
  garden(0.017, 1.025, 0.996);
  garden(10.997, 1.002, 1.217);
  // A trailing vine climbs the starboard knee brace.
  const runner = [
    [11.188, 1.367, 0.857],
    [11.049, 2.082, 0.783],
    [11.263, 2.551, 0.777],
    [11.138, 3.267, 0.742],
    [10.736, 3.621, 0.696],
    [10.172, 3.722, 0.724],
  ];
  line(0x4d773b, 0.029, runner, 24);
  const stem = new T.CatmullRomCurve3(runner.map((q) => new T.Vector3(...q)));
  for (let i = 0; i < 18; i++) {
    const { x, y, z } = stem.getPointAt((i + 0.41) / 18);
    const c = pick([0x3f934d, 0x6cbb47, 0x98c84d, 0x3c9959]);
    at(
      x,
      y,
      z,
      () => {
        const a = vertex(0, 0, 0, 0, 1, 1, c, 0.55);
        vertex(-0.119, -0.121, 0.049, -0.5, 0.32, 1, c);
        vertex(0, -0.334, 0.082, 0, 0.63, 1, c, 1.12);
        vertex(0.119, -0.121, 0.049, 0.5, 0.32, 1, c);
        vertex(0, -0.143, 0.12, 0, 1, 1, c, 1.32);
        indices.push(a, a + 1, a + 4, a + 1, a + 2, a + 4, a + 2, a + 3, a + 4, a + 3, a, a + 4);
      },
      0,
      -0.33,
      (i % 2 ? 1 : -1) * (0.57 + 0.47 * random()),
      1.2 - i * 0.024,
    );
  }

  const rim = jar(0, 3, 1.007, 0xe69036);
  jar(0, 4, 0.892, 0xc86631);
  const posy = jar(1, 3, 0.898, 0xe79d41);
  leaves(1, posy, 3, 0.554, 12);
  for (let i = 0; i < 3; i++) {
    const a = (tau * i) / 3;
    const start = [0.065 * cos(a), rim - 0.172, 3 + 0.065 * sin(a)];
    const end = [0.179 * cos(a), rim + 0.289 + 0.083 * i, 3 + 0.164 * sin(a)];
    rod(i % 2 ? linen : foam, 0.061, start, end, 0.076);
    rod(
      red,
      0.071,
      start.map((v, j) => (v + end[j]) * 0.5),
      start.map((v, j) => v * 0.418 + end[j] * 0.582),
    );
    rod(
      bronze,
      0.032,
      end,
      end.map((v, j) => v + (v - start[j]) * 0.013),
    );
  }
  // Coopered rope tub and a spare kedge resting by the chart chest.
  drum(cedar, 3.098, 0.348, 1.019, 0.361, 0.691, 0.309);
  for (const y of [0.107, 0.554, 0.646]) drum(deep, 3.098, y, 1.019, 0.333 + 0.079 * y, 0.05);
  coil(3.102, 0.694, 1.019, 0.384, 6);
  anchor(2.917, 0.479, 1.363, 0.629);
  line(
    0xf0b362,
    0.037,
    [
      [3.405, 1.128, 1.019],
      [3.358, 1.152, 1.223],
      [3.168, 1.139, 1.346],
      [3.014, 1.078, 1.403],
      [2.982, 0.869, 1.356],
      [2.95, 0.794, 1.414],
      [2.837, 0.755, 1.457],
      [2.769, 0.585, 1.429],
    ],
    22,
  );
  finish("Window berth, painted jars and spare kedge");

  // The lone 244 tile next to the table is traversable. A woven seat pad
  // preserves its tufted gold diamond without putting legs in the aisle.
  at(
    9,
    0.014,
    5,
    () => {
      for (let i = 0; i < 4; i++) {
        const a = 0.428 - 0.039 * i,
          b = a - 0.094;
        cut([bronze, gold, linen, 0xf8ba4e][i], i * 0.003, [
          [-b, a],
          [b, a],
          [a, b],
          [a, -b],
          [b, -a],
          [-b, -a],
          [-a, -b],
          [-a, b],
        ]);
      }
      for (const s of both)
        for (const j of both)
          cut(bronze, 0.013, [
            [0.035 * s, 0.057 * j],
            [0.171 * s, 0.184 * j],
            [0.057 * s, 0.035 * j],
          ]);
      disk(oak, 0, 0, 0.016, 0.056, 12);
    },
    -0.055,
    -half,
  );

  at(7.5, 0, 4.5, () => {
    for (const s of both) {
      bar(oak, 0, 0.646, s * 0.699, 1.466, 0.219, 0.097);
      bar(oak, s * 0.699, 0.646, 0, 0.097, 0.219, 1.466);
      for (const j of both) {
        const x = 0.694 * s,
          z = 0.694 * j;
        drum(dark, x, 0.295, z, 0.078, 0.511, 0.098);
        drum(cedar, x, 0.103, z, 0.117, 0.134, 0.116);
        drum(bronze, x, 0.475, z, 0.122, 0.054, 0.087);
        oval(oak, x, 0.54, z, 0.141, 0.147, 0.141);
        brassPin(x, 0.624, z + 0.123);
      }
    }
    board(dark, 0, 0.751, 0, 1.843, 0.149, 1.806, 0.201);
    board(cedar, 0, 0.824, 0, 1.929, 0.127, 1.874, 0.192);
    const varnish = 0xf0ab5f;
    board(varnish, 0, 0.884, 0, 1.814, 0.046, 1.755, 0.132);
    surface(varnish, -0.767, 0.767, -0.817, 0.817, 0.909, 24, 24, (x, z) => {
      const d = max(abs(x + 0.189) - 0.56, abs(z - 0.101) - 0.39, 0);
      return (
        1 -
        0.33 * exp(-d * 11) -
        0.42 * exp(-((x - 0.544) ** 2 + (z + 0.39) ** 2) / 0.057) -
        0.41 * exp(-((x - 0.599) ** 2 + (z - 0.379) ** 2) / 0.055)
      );
    });
    grain(0, 0.912, 0, 1.479, 1.563, varnish, 18);
    for (let j = -2; j <= 2; j++) {
      bar(cedar, 0, 0.907, 0.343 * j - 0.169, 1.652, 0.007, 0.013);
      for (const s of both) {
        const len = 0.201 + random() * 0.392;
        bar(maple, s * (0.771 - len / 2), 0.907, 0.338 * j + 0.187 * random() - 0.069, len, 0.007, 0.019);
      }
    }
    at(-0.189, 0.934, 0.101, chart, 0.163, -half, 0, 0.609);

    // Brass pocket compass with a red needle, folding dividers, and a
    // half-finished mug of tea. Keep the north edge below Briney's chest.
    at(0.599, 0.912, 0.379, () => {
      drum(bronze, 0, 0.052, 0, 0.202, 0.104, 0.187, 22);
      at(
        0,
        0.111,
        0,
        () => {
          disk(deep, 0, 0, 0, 0.189);
          ring(gold, 0, 0, 0.009, 0.181, 0.021);
          ring(bronze, 0, 0.219, 0, 0.049, 0.018, 12);
          at(0, 0, 0.006, () => rose(0.145, linen, foam, red), 0, 0, -0.721);
        },
        0,
        -half,
      );
    });
    for (const s of both)
      rod(bronze, 0.018, [-0.177, 0.925, 0.678], [0.286, 0.925, 0.649 + 0.101 * s], 0.009);
    drum(gold, -0.169, 0.932, 0.682, 0.044, 0.029);
    at(
      0.544,
      0.911,
      -0.39,
      () => {
        drum(blue, 0, 0.023, 0, 0.217, 0.041, 0.156, 20);
        drum(foam, 0, 0.045, 0, 0.194, 0.012, 0.17, 20);
        drum(foam, 0, 0.188, 0, 0.148, 0.282, 0.106, 20);
        drum(blue, 0, 0.286, 0, 0.146, 0.039, 0.142, 20);
        drum(dark, 0, 0.331, 0, 0.123, 0.006, 0.123, 20);
        ring(foam, 0.149, 0.19, 0, 0.084, 0.026, 14);
        at(0.039, 0.337, -0.054, () => disk(0xcf8748, 0, 0, 0, 0.041, 10, 0.013), 0, -half);
      },
      -0.28,
    );
    at(
      -0.447,
      0.956,
      -0.554,
      () => {
        rod(oak, 0.046, [-0.296, 0, 0], [0.298, 0, 0]);
        for (const s of both) rod(gold, 0.053, [s * 0.216, 0, 0], [s * 0.295, 0, 0]);
        rod(blue, 0.049, [0.296, 0, 0], [0.314, 0, 0]);
      },
      -0.174,
    );
  });
  finish("Dewford passage, dividers and tea");
}
