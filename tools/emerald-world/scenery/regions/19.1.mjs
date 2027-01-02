// Mt. Chimney • upper terminal. The car (event 2, graphic 114) is a live
// object. Zero suppresses the town-person fallback while its pack loads.
export const name = "Mt. Chimney Cable Car Station";
export const indoor = true;
export const actors = { 1: 4, 2: 0 };

export default function summit({ T, root, map, random }) {
  const { PI, sin, cos, abs, min, max, floor, hypot, exp } = Math;
  const tau = PI * 2,
    half = PI / 2,
    both = [-1, 1];
  const pick = (a) => a[floor(random() * a.length)];
  const noise = (d) => (random() * 2 - 1) * d;
  const soot = 0x192136,
    iron = 0x2e4054,
    slate = 0x536476,
    tin = 0x84969f,
    zinc = 0xb5cdcc,
    rust = 0xa15634,
    bronze = 0x91522e,
    brass = 0xe49838,
    gold = 0xffc24c,
    butter = 0xffe497,
    cream = 0xfff0cb,
    prune = 0x672b38,
    oxblood = 0x992f33,
    red = 0xd93b29,
    flame = 0xff6936,
    deep = 0x123b48,
    pine = 0x1d5e61,
    teal = 0x268583,
    mint = 0x6dc99f,
    walnut = 0x623935,
    oak = 0xa75630,
    cherry = 0xcb7338,
    honey = 0xf1ad57;
  const paint = new Map();
  function color(c) {
    if (c.isColor) return c;
    if (!paint.has(c)) paint.set(c, new T.Color(c));
    return paint.get(c);
  }
  const tint = (c, k) => color(c).clone().multiplyScalar(k);
  const mix = (a, b, f) => color(a).clone().lerp(color(b), f);

  // Work in rigid local frames, then give the packer indexed meshes with
  // baked pigments. Shared rings keep the turned parts smooth at phone scale.
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 });
  const frame = new T.Matrix4(),
    p = new T.Vector3(),
    n = new T.Vector3();
  let xyz = [],
    rgb = [],
    norm = [],
    indices = [];
  function at(x, y, z, draw, yaw = 0, pitch = 0, roll = 0) {
    const prev = frame.clone();
    frame.multiply(
      new T.Matrix4().makeRotationFromEuler(new T.Euler(pitch, yaw, roll, "YXZ")).setPosition(x, y, z),
    );
    draw();
    frame.copy(prev);
  }
  const upright = (x, y, z, f) => at(x, y, z, f, 0, half);
  const onFloor = (x, y, z, f) => at(x, y, z, f, 0, -half);
  function point(x, y, z, a, b, d, c, k = 1) {
    p.set(x, y, z).applyMatrix4(frame);
    n.set(a, b, d).transformDirection(frame);
    const col = color(c);
    k *= 0.92 + 0.08 * n.y + 0.035 * n.z;
    const spec =
      c === brass || c === tin || c === zinc || c === red
        ? 0.29 * max(0, 0.43 * n.x + 0.76 * n.y + 0.48 * n.z) ** 15
        : 0;
    rgb.push(col.r * k + spec, col.g * k + 0.8 * spec, col.b * (0.13 + 0.87 * k) + 0.48 * spec);
    norm.push(n.x, n.y, n.z);
    return xyz.push(p.x, p.y, p.z) / 3 - 1;
  }
  function finish(label) {
    const g = new T.BufferGeometry();
    for (const [key, a] of Object.entries({ position: xyz, normal: norm, color: rgb }))
      g.setAttribute(key, new T.Float32BufferAttribute(a, 3));
    g.setIndex(indices);
    const m = new T.Mesh(g, mat);
    m.name = label;
    m.castShadow = m.receiveShadow = true;
    root.add(m);
    xyz = [];
    rgb = [];
    norm = [];
    indices = [];
  }
  const quad = (a, b, c, d) => indices.push(a, b, c, a, c, d);
  function join(a, b, count) {
    for (let i = 0; i < count; ++i) {
      const j = (i + 1) % count;
      quad(a + i, b + i, b + j, a + j);
    }
  }
  function put(g, c, x, y, z, w = 1, h = 1, d = 1) {
    const { position: a, normal: b } = g.attributes,
      start = xyz.length / 3;
    for (let j = 0; j < a.count; j++)
      point(
        x + w * a.getX(j),
        y + h * a.getY(j),
        z + d * a.getZ(j),
        b.getX(j) / w,
        b.getY(j) / h,
        b.getZ(j) / d,
        c,
        0.96 + 0.08 * a.getY(j),
      );
    for (const j of g.index.array) indices.push(start + j);
  }
  const cube = new T.BoxGeometry(),
    seed = new T.SphereGeometry(1, 7, 4);
  const bar = (...args) => put(cube, ...args);
  const oval = (c, x, y, z, w, h = w, d = w) => put(seed, c, x, y, z, w, h, d);
  function beam(c, w, d, a, b) {
    const v = new T.Vector3(...b).sub(new T.Vector3(...a));
    const m = frame.clone();
    frame.multiply(
      new T.Matrix4()
        .makeRotationFromQuaternion(
          new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), v.clone().normalize()),
        )
        .setPosition(...a.map((q, i) => (q + b[i]) / 2)),
    );
    bar(c, 0, 0, 0, w, v.length(), d);
    frame.copy(m);
  }
  function pipe(c, r, pts, steps = 12, sides = 7) {
    const line = new T.CatmullRomCurve3(pts.map((q) => new T.Vector3(...q)));
    put(new T.TubeGeometry(line, steps, r, sides), c, 0, 0, 0);
  }
  // Convex or concave silhouettes facing south. Rotate onto the deck for inlay.
  function cut(c, z, pts) {
    const first = xyz.length / 3;
    for (const [x, y] of pts) point(x, y, z, 0, 0, 1, typeof c === "function" ? c(x, y) : c);
    for (const f of T.ShapeUtils.triangulateShape(
      pts.map((q) => new T.Vector2(...q)),
      [],
    ))
      indices.push(...f.map((i) => first + i));
  }
  // Sweep a turned profile about Y. Each row ends a band, including the
  // horizontal shoulders. A return down the bore makes a hollow casting.
  function turn(x, y, z, rows, count = 16) {
    for (let j = 1; j < rows.length; j++) {
      const [h, r] = rows[j - 1],
        [v, s, c] = rows[j],
        start = xyz.length / 3;
      for (const [level, radius] of [
        [h, r],
        [v, s],
      ]) {
        for (let i = 0; i < count; i++) {
          const a = (tau * i) / count,
            u = cos(a),
            w = sin(a);
          point(
            x + radius * u,
            y + level,
            z + radius * w,
            (v - h) * u,
            r - s,
            (v - h) * w,
            c,
            level === v ? 1 : 0.87,
          );
        }
      }
      join(start, start + count, count);
    }
  }
  function drum(c, x, y, z, r, h, count = 12, base = r) {
    turn(
      x,
      y,
      z,
      [
        [-h / 2, base],
        [h / 2, r, c],
      ],
      count,
    );
    for (const side of both) {
      const b = xyz.length / 3;
      for (let i = 0; i < count; i++) {
        const t = (tau * i) / count,
          size = side > 0 ? r : base;
        point(x + size * cos(t), y + (side * h) / 2, z + size * sin(t), 0, side, 0, c);
        if (i > 1) indices.push(b, b + i - (side < 0 ? 1 : 0), b + i - (side > 0 ? 1 : 0));
      }
    }
  }
  const disk = (c, x, y, z, r, h = 0.025, count = 18) =>
    upright(x, y, z, () => drum(c, 0, 0, 0, r, h, count));
  const hoop = (c, x, y, z, r, t, count = 24) => put(new T.TorusGeometry(r, t, 5, count), c, x, y, z);
  // Rolled edges with a narrow highlight, inset cap and dark underside.
  function soft(c, x, y, z, w, h, d, r = 0.06, steps = 2) {
    r = min(r, w * 0.47, d * 0.47);
    const e = min(h * 0.32, r * 0.55, 0.046),
      loop = [];
    for (let j = 0; j < 4; j++) {
      const sx = j === 0 || j === 3 ? 1 : -1,
        sz = j < 2 ? 1 : -1;
      for (let i = 0; i <= steps; i++) {
        const a = half * (j + i / steps);
        loop.push([x + sx * (w / 2 - r), z + sz * (d / 2 - r), cos(a), sin(a)]);
      }
    }
    const row = (v, size, slope, k) => {
      const b = xyz.length / 3;
      for (const [u, t, a, f] of loop) point(u + a * size, y + v, t + f * size, a, slope, f, c, k);
      return b;
    };
    const a = row(-h / 2, r - e, -2, 0.59),
      b = row(-h / 2 + e, r, -0.14, 0.78);
    const l = row(h / 2 - e, r, 0.12, 1),
      u = row(h / 2, r - e, 2.8, 1.13);
    for (const [i, j] of [
      [a, b],
      [b, l],
      [l, u],
    ])
      join(i, j, loop.length);
    for (let i = 2; i < loop.length; i++) indices.push(a, a + i - 1, a + i, u, u + i, u + i - 1);
  }
  const panel = (c, x, y, z, w, h, d, r, steps) =>
    upright(x, y, z, () => soft(c, 0, 0, 0, w, d, h, r, steps));

  const gate = map.events.find((e) => e.gfx === 45);
  const car = map.events.find((e) => e.gfx === 114);
  const aisle = gate.x,
    lip = gate.z + 0.5,
    south = map.height - 0.5;
  const exit = (map.warps[0].x + map.warps[1].x) / 2;
  const west = -0.5,
    east = map.width - 0.5;

  // Staggered volcanic aggregate pavers. The worn path and cool contact
  // shadows are continuous across the courses, independent of tile edges.
  function paving(x0, x1, z0, z1, base) {
    const p0 = xyz.length / 3,
      nx = 7,
      nz = 4;
    for (let j = 0; j <= nz; j++)
      for (let i = 0; i <= nx; i++) {
        const x = x0 + ((x1 - x0) * i) / nx,
          z = z0 + ((z1 - z0) * j) / nz;
        const edge = min(x - west, east - x, south - z, z - lip);
        const worn = exp(-0.54 * (x - aisle - 0.11 * (z - lip)) ** 2);
        const band = 0.5 + 0.5 * cos(1.63 * x - 2.9 * z + 0.24 * sin(x * 2));
        const shade =
          1 -
          0.54 * exp(-max(0, edge) * 2.7) -
          0.32 * exp(-((x - 12) ** 2 + (z - 8.5) ** 2)) -
          0.18 * exp(-0.86 * (x - 2.5) ** 2 - 1.93 * (z - 6.65) ** 2);
        const k = (i === 0 || j === 0 ? 0.9 : i === nx || j === nz ? 1.045 : 1) + noise(0.04);
        const mineral = mix(base, 0x995542, 0.31 * exp(-max(0, edge) * 0.85));
        point(x, 0, z, 0, 1, 0, mix(mineral, 0xffdb8e, 0.27 * worn + 0.14 * band), shade * k);
        if (i && j) {
          const a = p0 + j * (nx + 1) + i;
          quad(a - nx - 2, a - 1, a, a - nx - 1);
        }
      }
  }
  bar(iron, 6, -0.52, 9, 13.12, 0.97, 5.02);
  bar(0x776351, 6, -0.035, 9, 13, 0.053, 5);
  for (let j = 0; j < 7; j++) {
    let x = west;
    const z = lip + (5 * j) / 7;
    while (x < east) {
      let end = x + (x === west && j % 2 ? 0.84 : 1.75) + noise(0.22);
      if (end > east - 0.64) end = east;
      paving(
        x + 0.007,
        end - 0.007,
        z + 0.007,
        z + 5 / 7 - 0.007,
        pick([0xd4b183, 0xd3af86, 0xcfaa80, 0xd9ba91, 0xd8b387, 0xcfab89]),
      );
      x = end;
    }
  }
  for (let i = 0; i < 330; i++) {
    const x = 6 + noise(6.46),
      z = 9 + noise(2.46),
      r = 0.009 + random() ** 3 * 0.045;
    onFloor(x, 0.002, z, () =>
      cut(pick([0xe6c393, 0xb68e64, 0xefcea2, 0xc09774]), 0, [
        [-r, 0],
        [r * 0.3, r * 0.46],
        [1.32 * r, 0],
        [0, -0.5 * r],
      ]),
    );
  }
  function warning(x, z, w) {
    bar(iron, x, 0.005, z, w, 0.016, 0.29);
    bar(gold, x, 0.015, z, w, 0.008, 0.196);
    bar(butter, x, 0.02, z + 0.075, w, 0.006, 0.023);
    const count = floor(w / 0.205);
    for (let i = 0; i < count; i++) {
      const u = x + w * ((i + 0.5) / count - 0.5);
      bar(0xdd8d26, u, 0.022, z - 0.009, 0.116, 0.012, 0.076);
      bar(0xffda61, u, 0.031, z - 0.011, 0.103, 0.009, 0.067);
    }
  }
  for (const s of both) {
    warning(aisle + s * 3.63, 6.97, 5.64);
    warning(aisle + s * 4.05, 3.86, 4.74);
  }
  warning(6, 2.24, 13);

  // Inlaid summit mark, with a plume in the same shape as the booth crest.
  function summitMark(x, y, z, r, hot) {
    const ink = hot ? cream : 0x724538;
    const part = (c, k, pts) =>
      cut(
        c,
        z + k * 0.004,
        pts.map(([u, v]) => [x + u * r, y + v * r]),
      );
    part(ink, 1, [
      [-1, -0.34],
      [-0.44, 0.08],
      [-0.34, 0.04],
      [-0.12, 0.34],
      [0.19, 0.34],
      [0.48, -0.04],
      [0.56, 0.01],
      [1, -0.34],
    ]);
    part(hot ? red : 0xf6bf6c, 2, [
      [-0.55, -0.32],
      [-0.05, 0.23],
      [-0.16, -0.06],
      [0.07, 0.016],
      [0.41, -0.32],
    ]);
    part(ink, 3, [
      [-0.08, 0.44],
      [0.09, 0.46],
      [0.3, 0.56],
      [0.58, 0.57],
      [0.84, 0.75],
      [0.41, 0.66],
      [0.18, 0.7],
      [-0.04, 0.59],
    ]);
    part(ink, 1, [
      [-0.85, -0.43],
      [0.85, -0.43],
      [0.68, -0.53],
      [-0.68, -0.53],
    ]);
  }
  onFloor(6.25, 0.006, 9.02, () => {
    disk(0x845341, 0, 0, 0, 1, 0.008, 48);
    disk(0xf4c673, 0, 0, 0.006, 0.97, 0.008, 48);
    disk(0x9c5336, 0, 0, 0.012, 0.89, 0.008, 48);
    disk(0xe8ae60, 0, 0, 0.018, 0.837, 0.008, 48);
    disk(0xda6937, -0.23, 0.28, 0.023, 0.347, 0.006, 24);
    summitMark(0, -0.039, 0.025, 0.773, false);
    for (const s of both)
      for (let i = 0; i < 3; i++) {
        const w = 0.7 - 0.17 * i;
        bar(0x995436, s * (1.07 + w / 2), 0.09 - 0.115 * i, 0, w, 0.052, 0.006);
      }
  });
  // Thin bronze fillets follow the sides of the room into the threshold.
  for (const [a, b] of [
    [-0.13, exit - 1.11],
    [exit + 1.11, 12.12],
  ]) {
    const u = a < 0 ? a : b;
    for (const [width, h, c] of [
      [0.102, 0.005, bronze],
      [0.046, 0.009, honey],
    ]) {
      bar(c, (a + b) * 0.5, h, south - 0.285, b - a, 0.005, width);
      bar(c, u, h, 9.19, width, 0.005, 4.051);
    }
    diskOnFloor(u, south - 0.285);
  }
  function diskOnFloor(x, z) {
    drum(bronze, x, 0.009, z, 0.196, 0.008, 8);
    drum(brass, x, 0.017, z, 0.133, 0.009, 8);
    drum(walnut, x, 0.023, z, 0.079, 0.006, 8);
  }
  soft(prune, exit, 0.007, south - 0.415, 2.06, 0.024, 1.04, 0.095);
  soft(flame, exit, 0.018, south - 0.415, 1.98, 0.012, 0.954, 0.065);
  soft(red, exit, 0.025, south - 0.415, 1.9, 0.009, 0.86, 0.055);
  for (let i = -11; i <= 11; i++) bar(0xb12f27, exit + i * 0.077, 0.031, south - 0.415, 0.02, 0.005, 0.806);
  for (const s of both)
    onFloor(exit + s * 0.493, 0.037, south - 0.42, () => {
      cut(cream, 0, [
        [-0.244, 0.079],
        [-0.201, 0.129],
        [0, -0.045],
        [0.201, 0.129],
        [0.244, 0.079],
        [0, -0.145],
      ]);
    });
  finish("Summit terrazzo • south doors");

  // The track crosses the room east-west. Leave the north walk and the
  // full car envelope open. The bridge alone spans the two equipment wells.
  bar(iron, 6, -0.58, 1, 13.14, 1.08, 3);
  soft(slate, 6, -0.06, 1.83, 13.08, 0.11, 1.32);
  bar(soot, 6, -0.63, 3, 13.12, 0.81, 1.07);
  for (let i = 0; i < 21; i++) {
    const x = 6 + (i - 10) * 0.62;
    bar(iron, x, -0.184, 3, 0.45, 0.09, 1.02);
    for (const s of both) bar(bronze, x, -0.11, 3 + s * 0.28, 0.2, 0.07, 0.18);
  }
  for (const s of both) {
    bar(slate, 6, -0.07, 3 + s * 0.28, 13.04, 0.109, 0.08);
    bar(zinc, 6, -0.019, 3 + s * 0.28, 13.04, 0.023, 0.094);
    bar(iron, 6, -0.28, 3 + s * 0.5, 13.1, 0.48, 0.085);
  }
  bar(deep, aisle, -0.58, 5, 1.2, 1.13, 3);
  soft(tin, aisle, -0.037, 5, 1.18, 0.079, 3.05);
  for (let i = 0; i < 10; i++) {
    const z = 3.65 + 0.3 * i;
    bar(i % 2 ? 0xbf8758 : 0xcb935c, aisle, 0.008, z, 1.04, 0.021, 0.285);
    bar(honey, aisle, 0.019, z + 0.117, 1.02, 0.012, 0.018);
  }
  for (const s of both) {
    bar(gold, aisle + s * 0.48, 0.024, 5, 0.058, 0.018, 2.98);
    bar(zinc, aisle + s * 0.556, 0.024, 5, 0.067, 0.021, 2.95);
  }
  soft(0xc6b58c, aisle, 0.036, 3.76, 1.04, 0.054, 0.46, 0.035);
  for (let i = -4; i <= 4; i++) bar(iron, aisle + i * 0.106, 0.064, 3.73, 0.039, 0.011, 0.31);
  finish("Track bed • clear boarding bridge");

  function post(x, z, h) {
    soft(iron, x, 0.068, z, 0.196, 0.14, 0.196, 0.032, 1);
    bar(pine, x, h * 0.5, z, 0.103, h, 0.103);
    bar(teal, x + 0.018, h * 0.53, z + 0.053, 0.05, h * 0.78, 0.012);
    soft(bronze, x, h - 0.08, z, 0.142, 0.082, 0.142, 0.025, 1);
    soft(brass, x, h, z, 0.156, 0.086, 0.156, 0.033, 1);
  }
  // Local +X follows each length of railing.
  function rail(x, z, w, h, count, yaw = 0) {
    at(
      x,
      0,
      z,
      () => {
        bar(iron, 0, 0.04, 0, w, 0.097, 0.127);
        bar(pine, 0, h * 0.39, 0, w, 0.066, 0.07);
        bar(deep, 0, h - 0.105, 0, w, 0.057, 0.086);
        for (let j = 0; j <= count; j++) {
          const u = w * (j / count - 0.5);
          post(u, 0, h);
          if (j < count)
            for (let k = 1; k <= 2; k++)
              bar(tin, u + (w * k) / (3 * count), h * 0.55, 0, 0.036, h * 0.74, 0.036);
        }
        soft(brass, 0, h + 0.034, 0, w + 0.12, 0.082, 0.106, 0.046);
      },
      yaw,
    );
  }
  function gateLamp(x, z) {
    soft(deep, x, 0.384, z, 0.235, 0.789, 0.232, 0.044);
    for (const y of [0.095, 0.686, 0.79]) soft(brass, x, y, z, 0.27, 0.079, 0.27, 0.042);
    panel(red, x, 0.428, z + 0.12, 0.154, 0.27, 0.035, 0.029);
    disk(cream, x, 0.451, z + 0.151, 0.046);
    drum(iron, x, 0.827, z, 0.128, 0.073);
    drum(0x4ad3a2, x, 0.921, z, 0.1, 0.135);
    oval(0xc5ffbf, x, 0.977, z, 0.1, 0.08, 0.1);
    drum(brass, x, 0.986, z, 0.115, 0.025);
  }
  // Raised spokes with a machined tyre, rope groove, keyed hub and studs.
  function wheel(r, spokes, paint) {
    const h = r * 0.117;
    turn(
      0,
      0,
      0,
      [
        [-h, r * 0.83],
        [-h, r, iron],
        [-h * 0.51, r, tin],
        [-h * 0.4, 0.967 * r, slate],
        [h * 0.46, 0.967 * r, soot],
        [h * 0.54, r, tin],
        [h, r, zinc],
        [h, r * 0.938, tin],
        [h * 0.84, r * 0.932, oxblood],
        [h * 0.84, r * 0.84, paint],
        [h * 0.52, r * 0.8, flame],
        [-h, r * 0.83, prune],
      ],
      spokes * 4,
    );
    for (let j = 0; j < spokes; j++) {
      at(
        0,
        0,
        0,
        () => {
          bar(paint, r * 0.52, 0, 0, r * 0.645, h * 1.06, r * 0.115);
          bar(flame, r * 0.51, 0.53 * h, -0.03 * r, r * 0.55, h * 0.23, r * 0.028);
          if (r > 0.65) drum(zinc, 0.88 * r, h, 0, r * 0.027, h * 0.39, 6);
        },
        (j * tau) / spokes,
      );
    }
    drum(oxblood, 0, 0, 0, 0.278 * r, 2.19 * h, spokes * 2);
    drum(brass, 0, h, 0, 0.223 * r, 0.93 * h, spokes * 2);
    drum(iron, 0, 1.54 * h, 0, 0.16 * r, 0.47 * h, spokes * 2);
    drum(zinc, 0, 1.92 * h, 0, 0.108 * r, 0.62 * h, 6);
  }
  function regulator(x, z) {
    // Tilt the gauges towards the operator. The brake handle and both oil
    // lines are on the equipment side of the rail.
    at(x, 0.707, z, () => {
      for (const s of both) {
        bar(deep, s * 0.329, -0.332, 0, 0.091, 0.902, 0.124);
        pipe(
          s < 0 ? bronze : iron,
          0.036,
          [
            [s * 0.26, 0.14, 0],
            [s * 0.35, 0.048, -0.21],
            [s * 0.392, -0.159, -0.377],
            [s * 0.37, -0.89, -0.43],
          ],
          8,
          6,
        );
      }
      at(
        0,
        0.289,
        0.03,
        () => {
          panel(iron, 0, 0, 0, 0.953, 0.514, 0.221, 0.086);
          panel(pine, 0, 0, 0.107, 0.889, 0.45, 0.046, 0.067);
          for (const s of both) {
            const u = s * 0.211;
            disk(brass, u, 0, 0.151, 0.181, 0.064);
            disk(soot, u, 0, 0.189, 0.162, 0.029);
            disk(cream, u, 0, 0.208, 0.141, 0.012);
            for (let j = -2; j <= 2; j++)
              at(
                u,
                0,
                0.217,
                () => {
                  bar(j === 2 ? red : iron, 0, 0.105, 0, 0.018, 0.04, 0.01);
                },
                0,
                0,
                -j * 0.719,
              );
            beam(oxblood, 0.024, 0.011, [u, 0, 0.226], [u + s * 0.078, 0.076, 0.226]);
            disk(iron, u, 0, 0.234, 0.032, 0.012, 7);
          }
        },
        0,
        -0.563,
      );
    });
  }
  for (const s of both) {
    const x = aisle + s * 3.55;
    bar(soot, x, -1.16, 5, 5.91, 0.18, 3.06);
    bar(iron, x + s * 2.96, -0.516, 5, 0.13, 1.119, 3.21);
    // Box the pits into the cutaway, with iron shoes below track level.
    const side = aisle + s * 6.619;
    bar(iron, side, 0.012, 5.072, 0.328, 2.063, 2.973);
    for (let j = 0; j < 4; j++) {
      const v = 3.97 + j * 0.733;
      bar(slate, side - s * 0.167, 0.48, v, 0.073, 1.078, 0.681);
      for (const t of both)
        beam(
          pine,
          0.074,
          0.064,
          [side - s * 0.233, 0.036, v + t * 0.309],
          [side - s * 0.233, 0.944, v - t * 0.309],
        );
    }
    soft(deep, side, 1.031, 5.068, 0.402, 0.141, 3.016);
    soft(teal, side, 1.115, 5.068, 0.316, 0.062, 2.978);
    for (const v of [3.73, 5.062, 6.416]) {
      soft(pine, side, 0.569, v, 0.427, 1.164, 0.149, 0.045, 1);
      soft(bronze, side, 1.153, v, 0.441, 0.096, 0.191, 0.035, 1);
      drum(zinc, side, 1.221, v, 0.063, 0.052, 6);
    }
    pipe(
      brass,
      0.051,
      [
        [side - s * 0.287, 0.02, 3.874],
        [side - s * 0.287, 0.761, 3.942],
        [side - s * 0.287, 0.852, 4.22],
        [side - s * 0.287, 0.852, 5.897],
        [side - s * 0.287, 0.773, 6.232],
        [side - s * 0.287, 0.039, 6.275],
      ],
      14,
    );
    for (let i = 0; i < 4; i++) {
      const z = 4.23 + i * 0.49;
      at(
        x,
        -0.765,
        z,
        () => {
          drum([rust, slate, iron, teal][i], 0, 0, 0, 0.121, 5.95, 10);
          for (let j = -2; j < 3; j++) drum(tin, 0, j * 1.21, 0, 0.143, 0.08, 10);
        },
        0,
        0,
        half,
      );
    }
    for (const dx of [-2.35, -1.36, 0, 1.36, 2.35]) {
      bar(pine, x + dx, -0.517, 5, 0.16, 0.175, 2.94);
      bar(tin, x + dx, -0.433, 5, 0.204, 0.028, 2.98);
    }
    bar(iron, x, -0.23, 3.917, 5.86, 0.43, 0.85);
    bar(iron, x, -0.214, 6.315, 5.89, 0.399, 0.43);
    soft(slate, x, -0.042, 3.919, 5.92, 0.08, 0.847);
    soft(slate, x, -0.043, 6.338, 5.91, 0.08, 0.443);
    if (s < 0) {
      // On arrival the map script places the attendant on solid (5,4).
      // She steps east onto the bridge, then south twice. On departure
      // the move reverses. Wrap the rail behind this extra landing.
      soft(slate, 5, -0.077, 4.398, 1.138, 0.148, 0.511);
      soft(tin, 4.965, 0.003, 4.065, 0.868, 0.02, 0.888, 0.049);
      for (const z of [3.72, 4.413]) bar(gold, 4.966, 0.017, z, 0.84, 0.012, 0.061);
      rail(2.051, 4.249, 4.73, 0.592, 5);
      rail(4.888, 4.588, 0.949, 0.592, 1);
      bar(pine, 4.422, 0.288, 4.394, 0.089, 0.545, 0.369);
      bar(brass, 4.422, 0.628, 4.394, 0.106, 0.077, 0.364);
      rail(5.359, 5.507, 1.838, 0.628, 2, half);
    } else {
      rail(x, 4.249, 5.73, 0.592, 6);
      rail(aisle + s * 0.641, 5.346, 2.177, 0.628, 3, half);
    }
    gateLamp(aisle + s * 0.686, 6.436);
    if (s > 0) {
      rail(9.688, 6.416, 5.174, 0.78, 5);
      const wx = 9.35,
        wz = 5.131;
      drum(soot, wx, -0.685, wz, 0.316, 0.799);
      drum(slate, wx, -0.344, wz, 0.439, 0.46, 16, 0.56);
      at(wx, -0.092, wz, () => wheel(0.95, 10, red));
      for (const dz of [-0.921, 0.921]) {
        bar(0x151927, wx + 1.548, -0.1, wz + dz, 3.1, 0.096, 0.104);
        bar(tin, wx + 1.548, -0.055, wz + dz, 3.09, 0.018, 0.039);
        soft(iron, wx + 1.574, 0.009, wz + dz * 0.795, 0.358, 0.429, 0.61);
        soft(brass, wx + 1.574, 0.175, wz + dz * 0.795, 0.39, 0.124, 0.276);
      }
      for (const dx of [-1, 1]) {
        const u = wx + dx * 1.915;
        drum(slate, u, -0.25, wz, 0.27, 0.62);
        at(u, 0.069, wz, () => wheel(0.475, 6, teal));
      }
      // Hand brake with a notched quadrant.
      at(
        7.528,
        0.27,
        5.82,
        () => {
          bar(deep, 0, -0.25, 0, 0.31, 0.728, 0.303);
          upright(0, 0.15, 0.101, () => wheel(0.265, 5, red));
          disk(brass, 0, 0.15, 0.193, 0.058, 0.095, 8);
        },
        -0.29,
      );
      regulator(8.27, 6.117);
    } else {
      for (const [u, w] of [
        [0.414, 1.344],
        [4.674, 1.389],
      ])
        rail(u, 6.416, w, 0.78, 2);
      for (const u of [0.363, 4.631]) {
        at(
          u,
          -0.045,
          5.313,
          () => {
            drum(iron, 0, 0, 0, 0.523, 1.423);
            for (let j = -4; j <= 4; j++) drum(j % 2 ? slate : tin, 0, j * 0.119, 0, 0.54, 0.073);
            for (const t of both) drum(red, 0, t * 0.656, 0, 0.592, 0.099);
          },
          0,
          half,
        );
        for (const t of both) {
          const v = 5.313 + t * 0.709;
          bar(pine, u, -0.221, v, 0.352, 0.529, 0.116);
          disk(iron, u, -0.044, v, 0.207, 0.154, 12);
          disk(brass, u, -0.044, v + t * 0.09, 0.134, 0.057, 8);
        }
      }
    }
    finish(s < 0 ? "West winches" : "Return sheave • band brakes");
  }

  // Windrows of fine grey-purple ash build up against lips and bolt heads.
  // The ridge wanders in both height and depth and breaks into loose clinker.
  function ash(x, y, z, w, d, h) {
    const count = Math.ceil(w * 10) + 3,
      base = xyz.length / 3;
    const phase = random() * tau;
    for (let i = 0; i <= count; i++) {
      const t = i / count,
        u = x + w * (t - 0.5),
        f = 0.127 + 0.87 * sin(PI * t) ** 0.59;
      const mound = h * f * (0.68 + 0.26 * sin(10 * t + phase) + noise(0.15));
      const center = z + d * (0.11 * sin(13 * t + phase) + noise(0.038)),
        spread = d * f * (0.798 + noise(0.183));
      for (let j = 0; j < 6; j++) {
        const v = j * 0.4 - 1,
          k = [0, 0.61, 0.94, 0.79, 0.29, 0][j],
          grain = noise(0.19);
        point(
          u,
          y + 0.003 + k * mound * (1 + grain),
          center + (spread * v) / 2,
          -0.105 * cos(t * 10 + phase) + grain,
          1,
          v * 0.55 + grain,
          mix(0x585264, 0xbdb4ad, 0.2 + k * 0.52 + grain),
        );
        const a = base + i * 6 + j;
        if (i && j) quad(a - 7, a - 6, a, a - 1);
      }
    }
    for (let i = 0; i < w * 27; i++) {
      const r = 0.012 + random() ** 2 * min(0.047, d * 0.13),
        u = x + noise(w * 0.5),
        v = z + noise(0.64 * d);
      const c = pick([0x777281, 0xa4938f, 0x564e5c, 0xafa7a1]);
      const a = point(u - r, y + 0.006, v, 0, 1, 0, c, 0.67);
      point(u, y + r * 0.57, v + r * 0.12, 0.24, 1, 0.16, c, 1.17);
      point(u + r * 0.58, y + 0.006, v + r * 0.61, 0.32, 1, 0.59, c, 0.9);
      point(u + r, y + 0.006, v - r * 0.33, 0.61, 1, -0.36, c);
      point(u - r * 0.39, y + 0.006, v - r * 0.53, -0.4, 1, -0.28, c, 0.85);
      indices.push(a, a + 2, a + 1, a + 2, a + 3, a + 1, a + 3, a + 4, a + 1, a + 4, a, a + 1);
    }
  }
  function lamp(x, y, z, size) {
    const r = size;
    turn(
      x,
      y,
      z,
      [
        [-1.5 * r, 0.39 * r],
        [-1.3 * r, 0.63 * r, bronze],
        [-1.1 * r, 0.64 * r, brass],
        [-0.91 * r, 0.82 * r, 0xffab35],
        [0.34 * r, 0.81 * r, tint(cream, 1.96)],
        [0.51 * r, 1.19 * r, gold],
        [0.77 * r, 1.16 * r, pine],
        [1.14 * r, 0.52 * r, teal],
        [1.37 * r, 0.45 * r, iron],
      ],
      10,
    );
    drum(bronze, x, y + r * 1.33, z, 0.43 * r, 0.39 * r, 8);
    for (const s of both) bar(bronze, x + s * r * 0.64, y - r * 0.36, z + 0.48 * r, 0.022, r * 1.59, 0.024);
  }
  function clock(x, y, z, r) {
    disk(soot, x, y, z, r, 0.18, 36);
    disk(brass, x, y, z + 0.086, r * 0.94, 0.069, 36);
    disk(cream, x, y, z + 0.123, r * 0.839, 0.021, 36);
    hoop(bronze, x, y, z + 0.134, r * 0.83, 0.022, 36);
    for (let j = 0; j < 12; j++)
      at(
        x,
        y,
        z + 0.139,
        () => {
          bar(iron, 0, r * 0.676, 0, j % 3 ? 0.029 : 0.057, r * (j % 3 ? 0.108 : 0.21), 0.02);
        },
        0,
        0,
        (j * tau) / 12,
      );
    for (const [angle, len, c] of [
      [1.03, 0.53, iron],
      [-0.84, 0.687, red],
    ])
      at(x, y, z + 0.155, () => soft(c, 0, r * len * 0.4, 0, 0.047, r * len, 0.033, 0.013, 1), 0, 0, angle);
    disk(oxblood, x, y, z + 0.188, r * 0.095);
  }
  // A ticket punch, ledger and brass call bell sit inside the wicket.
  // No second attendant. Leave the one-tile lane completely outside the booth.
  at(2.52, 0, 5.346, () => {
    soft(iron, 0, -0.361, 0, 2.81, 0.89, 1.974, 0.11);
    soft(oxblood, 0, 0.452, 0, 2.69, 0.899, 1.83, 0.143);
    soft(pine, 0, 0.477, 0, 2.744, 0.638, 1.875, 0.161);
    for (const y of [0.152, 0.79]) soft(brass, 0, y, 0, 2.798, 0.065, 1.934, 0.163);
    for (let i = -6; i <= 6; i++) bar(teal, i * 0.176, 0.477, 0.943, 0.048, 0.548, 0.036);
    panel(deep, 0, 0.474, 0.976, 0.83, 0.526, 0.054, 0.19);
    disk(brass, 0, 0.477, 1.007, 0.228);
    disk(red, 0, 0.477, 1.023, 0.195);
    summitMark(0, 0.48, 1.037, 0.178, true);
    soft(walnut, 0, 0.9, 0.006, 2.89, 0.136, 2.01, 0.187);
    soft(cherry, 0, 0.977, 0.014, 2.92, 0.066, 2.05, 0.181);
    soft(honey, 0, 1.015, 0.867, 2.498, 0.039, 0.379, 0.058);
    panel(deep, 0, 1.582, 0.167, 2.498, 1.21, 0.094, 0.051);
    panel(0x457276, 0, 1.616, 0.227, 2.35, 0.841, 0.035);
    for (const s of both) {
      bar(iron, s * 1.248, 1.613, 0.003, 0.055, 1.245, 1.538);
      bar(0x4b939d, s * 1.286, 1.6, 0, 0.03, 1.055, 1.46);
      for (const t of both) {
        const u = s * 1.193,
          v = t * 0.781;
        soft(prune, u, 1.592, v, 0.19, 1.248, 0.197);
        soft(red, u, 1.612, v + 0.028, 0.164, 1.229, 0.199);
        bar(flame, u + 0.044, 1.62, v + 0.123, 0.038, 1.103, 0.035);
        for (const h of [1.104, 2.056]) soft(brass, u, h, v, 0.22, 0.115, 0.269, 0.037);
      }
      panel(pine, s * 0.902, 1.56, 0.815, 0.464, 1.115, 0.084, 0.056);
      panel(0x6ebec4, s * 0.902, 1.574, 0.868, 0.381, 0.962, 0.039, 0.04);
      for (let j = 0; j < 2; j++) {
        const y = 1.611 - 0.166 * j;
        cut(j ? 0x87d2d2 : 0xbfe4cf, 0.891, [
          [s * 0.718, y],
          [s * 1.08, y + 0.254],
          [s * 1.08, y + 0.359],
          [s * 0.718, y + 0.105],
        ]);
      }
      bar(brass, s * 0.667, 1.573, 0.838, 0.052, 1.074, 0.071);
    }
    // Shallow cubbies with stacks of punched return tickets.
    for (let j = 0; j < 3; j++) {
      const y = 1.173 + j * 0.262;
      bar(oak, 0, y - 0.096, 0.344, 1.51, 0.05, 0.24);
      for (let i = -2; i <= 2; i++) {
        const u = 0.267 * i,
          h = 0.059 + random() * 0.138;
        if (random() < 0.16) continue;
        bar(pick([cream, honey, red, mint]), u, y - 0.073 + h * 0.5, 0.363, 0.218, h, 0.157);
        bar(bronze, u, y - 0.021, 0.447, 0.084, 0.028, 0.022);
      }
    }
    bar(walnut, 0, 2.002, 0.74, 2.38, 0.203, 0.187);
    for (let i = -3; i <= 3; i++) bar(gold, i * 0.162, 2.009, 0.841, 0.046, 0.115, 0.025);
    at(
      0.239,
      1.046,
      0.801,
      () => {
        soft(oxblood, 0, 0.013, 0, 0.426, 0.066, 0.316, 0.025);
        bar(cream, 0, 0.051, 0, 0.377, 0.017, 0.283);
        bar(iron, -0.072, 0.07, 0, 0.025, 0.025, 0.311);
        for (let i = 0; i < 4; i++) bar(slate, 0.062, 0.063, 0.048 * i - 0.071, 0.15, 0.006, 0.011);
      },
      -0.26,
    );
    bar(deep, -0.437, 1.103, 0.589, 0.31, 0.164, 0.252);
    panel(cream, -0.441, 1.104, 0.73, 0.222, 0.075, 0.033, 0.023);
    beam(iron, 0.055, 0.044, [-0.488, 1.152, 0.558], [-0.379, 1.347, 0.598]);
    oval(red, -0.379, 1.347, 0.598, 0.094, 0.046, 0.053);
    drum(bronze, -0.333, 1.063, 0.93, 0.112, 0.057);
    oval(gold, -0.333, 1.09, 0.93, 0.101, 0.071, 0.101);
    drum(brass, -0.333, 1.167, 0.93, 0.029, 0.045, 8);

    // Curved enamel crown with a cream belt and longitudinal pressed ribs.
    soft(prune, 0, 2.194, 0, 2.98, 0.158, 2.148, 0.241, 4);
    soft(cream, 0, 2.296, 0, 3.058, 0.107, 2.214, 0.257, 4);
    soft(red, 0, 2.424, 0, 3.11, 0.187, 2.248, 0.273, 4);
    soft(flame, 0, 2.518, 0, 2.98, 0.061, 2.113, 0.268, 3);
    soft(red, 0, 2.572, 0, 2.814, 0.086, 1.982, 0.291, 3);
    for (let i = -3; i <= 3; i++) soft(0xed5231, i * 0.371, 2.62, 0, 0.057, 0.05, 1.734, 0.026, 1);
    ash(-0.312, 2.616, -0.511, 2.094, 0.601, 0.089);
    ash(0.911, 2.617, -0.241, 0.742, 0.654, 0.044);
    panel(brass, 0, 2.355, 1.115, 2.3, 0.482, 0.096, 0.123, 3);
    panel(deep, 0, 2.358, 1.17, 2.207, 0.395, 0.047, 0.094, 3);
    // Cast sans capitals, cut as continuous strokes on the enamel fascia.
    const letters = {
      M: [
        [0, 0],
        [0, 1],
        [0.33, 0.56],
        [0.66, 1],
        [0.66, 0],
      ],
      T: [[0, 1], [0.66, 1], null, [0.33, 1], [0.33, 0]],
      C: [
        [0.66, 0.87],
        [0.52, 1],
        [0.17, 1],
        [0, 0.83],
        [0, 0.17],
        [0.17, 0],
        [0.52, 0],
        [0.66, 0.14],
      ],
      H: [[0, 0], [0, 1], null, [0, 0.5], [0.66, 0.5], null, [0.66, 1], [0.66, 0]],
      I: [
        [0.33, 0],
        [0.33, 1],
      ],
      N: [
        [0, 0],
        [0, 1],
        [0.66, 0],
        [0.66, 1],
      ],
      E: [[0.66, 1], [0, 1], [0, 0], [0.66, 0], null, [0, 0.51], [0.49, 0.51]],
      Y: [[0, 1], [0.33, 0.55], [0.66, 1], null, [0.33, 0.55], [0.33, 0]],
    };
    let pen = -0.963;
    for (const ch of "MT.CHIMNEY") {
      if (ch === ".") {
        disk(gold, pen - 0.037, 2.258, 1.205, 0.027, 0.013, 8);
        pen += 0.081;
        continue;
      }
      if (ch === "I") pen -= 0.038;
      let prev;
      for (const q of letters[ch]) {
        const next = q && [pen + 0.211 * q[0], 2.246 + 0.22 * q[1], 1.204];
        if (prev && next) beam(cream, 0.036, 0.015, prev, next);
        prev = next;
      }
      pen += ch === "I" ? 0.18 : 0.219;
    }
    for (const s of both) lamp(1.274 * s, 1.917, 1.021, 0.099);
  });
  finish("Mt. Chimney • ticket office");

  // North clerestory. The view through each arch is built up in shallow
  // relief, from a luminous sky to the cool basalt ridges below the sill.
  function arch(w, h, r) {
    const line = [
      [-w * 0.5, 0],
      [w * 0.5, 0],
    ];
    for (let i = 0; i <= 24; i++) {
      const a = (PI * i) / 24;
      line.push([w * 0.5 * cos(a), h - r + r * sin(a)]);
    }
    return line;
  }
  function valley(x, side) {
    at(x, 0.65, 1.148, () => {
      cut(walnut, 0, arch(4.46, 3.14, 1.124));
      cut(iron, 0.014, arch(4.253, 3.058, 1.056));
      cut(brass, 0.032, arch(4.073, 2.958, 1.031));
      cut((u, v) => mix(0xffedb6, 0x62c6df, (v / 3) ** 1.26), 0.055, arch(3.958, 2.901, 1.043));
      const peak = side * 0.61;
      disk(tint(cream, 1.35), -0.96 * side, 1.816, 0.071, 0.371, 0.012, 28);
      for (let j = 0; j < 4; j++) {
        const u = (j % 2 ? -1 : 1) * (1 + noise(0.331)),
          y = 1.266 + j * 0.343;
        cut(0xffefcc, 0.09, [
          [u - 0.523, y],
          [u - 0.198, y + 0.056],
          [u - 0.142, y + 0.13],
          [u + 0.028, y + 0.155],
          [u + 0.17, y + 0.06],
          [u + 0.3, y + 0.066],
          [u + 0.512, y],
        ]);
      }
      for (let j = 0; j < 3; j++) {
        const line = [
          [-1.974, 0.026],
          [1.974, 0.026],
        ];
        for (let i = 16; i >= 0; i--) {
          const u = (i - 8) * 0.2467;
          const high =
            j === 0
              ? 1.055 + max(0, 0.889 - 0.716 * abs(u - peak))
              : 0.945 - j * 0.22 + 0.151 * sin(u * 3.18 + j * 4);
          line.push([u, high + noise(0.106)]);
        }
        cut((u, v) => mix([0x888aa7, 0x498396, 0x226574][j], 0xdff2cc, v * 0.22), 0.124 + j * 0.028, line);
      }
      for (let i = 0; i < 19; i++) {
        const u = -1.8 + i * 0.2,
          v = 0.39 + 0.25 * cos(u * 3) + random() * 0.344;
        cut(pick([deep, teal, pine]), 0.19, [
          [u - 0.157, 0.037],
          [u + 0.166, 0.037],
          [u, v],
        ]);
      }
      for (const u of [-0.995, 0, 0.995]) {
        const h = 2.92 - 0.13 * abs(u);
        bar(pine, u, h / 2, 0.203, 0.075, h, 0.088);
        bar(mint, u + 0.027, h * 0.48, 0.25, 0.02, h * 0.91, 0.014);
      }
      bar(deep, 0, 1.889, 0.219, 4.21, 0.097, 0.12);
      for (const s of both) beam(pine, 0.07, 0.063, [0, 1.88, 0.196], [1.344 * s, 2.646, 0.196]);
      const outline = arch(4.19, 3.019, 1.042)
        .slice(2)
        .map(([u, v]) => [u, v, 0.171]);
      pipe(cherry, 0.086, outline, 23);
      for (const s of both) bar(oak, 2.076 * s, 0.99, 0.16, 0.144, 2, 0.156);
      soft(walnut, 0, 0.006, 0.141, 4.58, 0.16, 0.361);
      soft(honey, 0, 0.091, 0.164, 4.637, 0.077, 0.394);
    });
  }
  bar(walnut, 6, 1.929, 0.758, 13.135, 4.315, 0.718);
  for (let j = 0; j < 11; j++) {
    const y = 0.198 + j * 0.366;
    bar(pick([oak, cherry, 0xb56033, 0xa7552f]), 6, y, 1.087, 13.076, 0.348, 0.098);
    bar(0xde884b, 6, y + 0.146, 1.137, 13.029, 0.022, 0.013);
  }
  for (const s of both) valley(6 + s * 2.5, s);
  // Steel columns, shoes, flanges and paint lost around the fasteners.
  function pier(x, z, h, w) {
    soft(iron, x, 0.163, z, w * 1.56, 0.339, w * 1.53, 0.073);
    soft(tin, x, 0.348, z, w * 1.42, 0.083, w * 1.41, 0.035);
    bar(deep, x, h * 0.5, z, w * 0.82, h, w * 0.807);
    for (const s of both) bar(pine, x + w * 0.45 * s, h * 0.5, z, w * 0.149, h, w);
    bar(teal, x, h * 0.54, z + w * 0.417, w * 0.56, h * 0.791, 0.028);
    for (const y of [0.528, h * 0.65, h - 0.261]) {
      soft(pine, x, y, z, w * 1.171, 0.238, w * 1.187, 0.049, 1);
      bar(tin, x, y + 0.116, z + w * 0.583, w * 1.097, 0.024, 0.041);
      for (const s of both) disk(brass, x + s * w * 0.335, y, z + w * 0.612, 0.047, 0.035, 6);
    }
    for (let i = 0; i < 14; i++) {
      const y = 0.85 + (h - 1.345) * random(),
        u = x + noise(0.272 * w),
        r = 0.009 + random() * 0.026;
      cut(pick([rust, tin, deep]), z + w * 0.417 + 0.018, [
        [u - r, y],
        [u + 0.25 * r, y - 0.071],
        [u + 0.8 * r, y + 0.021],
        [u, y + 0.052],
      ]);
    }
  }
  for (const x of [1, 6, 11]) pier(x, 1.352, 4.093, 0.389);
  for (const s of both) {
    const x = 6 + s * 6.274;
    pier(x, 1.27, 4.067, 0.338);
    bar(pine, x - s * 0.641, 2.242, 1.183, 1.006, 2.906, 0.151);
    for (let j = 0; j < 18; j++) {
      bar(iron, x - s * 0.637, 1.037 + 0.143 * j, 1.277, 0.893, 0.093, 0.113);
      bar(tin, x - s * 0.637, 1.077 + 0.143 * j, 1.343, 0.889, 0.027, 0.035);
    }
  }
  soft(deep, 6, 3.983, 1.129, 13.44, 0.206, 1.941);
  soft(cherry, 6, 4.104, 1.125, 13.556, 0.107, 2.04);
  soft(pine, 6, 4.203, 1.044, 13.658, 0.122, 2.061);
  for (let j = -9; j <= 9; j++) bar(teal, 6 + j * 0.733, 4.282, 1.044, 0.054, 0.053, 2.015);
  for (const [x, w, z, d] of [
    [0.74, 2.6, 0.96, 1.31],
    [2.343, 1.32, 0.589, 0.793],
    [4.607, 3.058, 0.767, 1.127],
    [7.567, 1.64, 1.308, 0.829],
    [10.43, 4.04, 0.79, 1.198],
  ])
    ash(x, 4.265, z, w, d, 0.164);
  clock(6, 3.295, 1.628, 0.64);
  for (const s of both) {
    beam(oak, 0.136, 0.167, [6 + s * 0.18, 2.524, 1.49], [6 + s * 1.652, 3.924, 1.49]);
    lamp(6 + s * 1.556, 3.29, 1.786, 0.176);
    bar(bronze, 6 + s * 1.556, 3.728, 1.786, 0.057, 0.428, 0.057);
  }
  finish("Clerestory • caldera and the valley");

  // Rolled cinder guards. Sweep the dark liner, enamel crown and
  // exposed bronze hem together, leaving the lower arc open to the rope.
  function guard(r) {
    const profile = [
      [-0.145, 0.028],
      [-0.145, 0.081],
      [-0.098, 0.104],
      [0.104, 0.104],
      [0.157, 0.087],
      [0.16, 0.058],
      [0.142, 0.028],
    ];
    const colors = [iron, slate, oxblood, red, honey, bronze, soot];
    const steps = 14,
      arc = 1.14;
    for (let j = 0; j < profile.length; j++) {
      const [z, d] = profile[j],
        [v, e] = profile[(j + 1) % profile.length];
      for (let i = 0; i <= steps; i++) {
        const a = arc * ((2 * i) / steps - 1),
          x = sin(a),
          y = cos(a);
        // Bleached enamel along the exposed crown, deep red at the ends.
        const c = j === 2 ? mix(oxblood, 0xd48668, 0.48 * y ** 6) : colors[j];
        const b = point(x * (r + d), y * (r + d), z, x * (v - z), y * (v - z), d - e, c, 0.68 + 0.38 * y);
        point(x * (r + e), y * (r + e), v, x * (v - z), y * (v - z), d - e, c, 0.74 + 0.39 * y);
        if (i) quad(b - 2, b - 1, b + 1, b);
      }
    }
    for (const s of both) {
      const x = sin(s * arc),
        y = cos(arc),
        base = xyz.length / 3;
      for (const [z, d] of profile) point(x * (r + d), y * (r + d), z, s * y, -s * x, 0, bronze);
      for (let j = 2; j < profile.length; j++)
        indices.push(base, base + j - (s > 0 ? 1 : 0), base + j - (s < 0 ? 1 : 0));
    }
  }
  // Bearing towers stand outside the travel of graphic 114. The underside
  // of the running flange is at 3.20, centred on the haul line at y = 3.25.
  const railY = 3.25;
  at(car.x, 0, car.z, () => {
    for (const s of both) {
      const x = s * 6.618;
      pier(x, 0, 3.957, 0.389);
      soft(iron, x, -0.297, 0, 0.628, 0.617, 0.754);
      // Put the tie behind the sheaves so the spoke webs run free.
      bar(pine, s * 5.851, 3.68, -0.174, 1.891, 0.134, 0.137);
      beam(pine, 0.169, 0.179, [x, 2.306, 0.025], [s * 5.483, 3.688, -0.203]);
      beam(slate, 0.112, 0.131, [x, 3.668, -0.014], [s * 5.938, 4.081, -1.658]);
      for (const [u, r] of [
        [5.898, 0.477],
        [4.931, 0.331],
        [2.2, 0.226],
      ]) {
        const h = railY + 0.131 + r,
          a = s * u;
        if (u < 3) {
          beam(deep, 0.125, 0.109, [a, h, -0.12], [a, 3.971, -1.339]);
          bar(iron, a, h - r * 0.43, -0.139, 0.246, r * 1.69, 0.11);
        } else {
          bar(iron, a, h + 0.081, -0.151, 0.182, 2 * r - 0.043, 0.119);
          at(a, h, 0, () => {
            guard(r);
            disk(slate, 0, 0, -0.058, 0.087, 0.217, 12);
            disk(prune, 0, 0, 0.146, 0.129, 0.064, 12);
            disk(brass, 0, 0, 0.189, 0.09, 0.043, 12);
            disk(zinc, 0, 0, 0.221, 0.053, 0.038, 6);
          });
        }
        upright(a, h, 0.045, () => wheel(r, u > 5 ? 8 : 6, red));
      }
      // Front bearing strap follows the different axle heights.
      beam(iron, 0.122, 0.048, [s * 4.931, railY + 0.462, 0.144], [s * 5.898, railY + 0.608, 0.144]);
      beam(tin, 0.031, 0.033, [s * 5.021, railY + 0.508, 0.166], [s * 5.808, railY + 0.627, 0.166]);
      // Open-sided flying cantilevers and a draped electrical conduit.
      for (const u of [4.086, 1.896]) {
        const a = s * u;
        beam(iron, 0.137, 0.133, [a, 3.504, -0.043], [a, 4.077, -1.74]);
        beam(teal, 0.136, 0.12, [a, 3.613, -0.007], [a, 4.225, -1.662]);
        // Swaged sleeve around the inclined suspension member.
        at(
          a,
          3.613,
          -0.007,
          () => {
            turn(
              0,
              0,
              0,
              [
                [0.059, 0.078],
                [0.12, 0.126, iron],
                [0.183, 0.126, brass],
                [0.22, 0.105, bronze],
                [0.598, 0.098, slate],
                [0.634, 0.113, zinc],
                [0.708, 0.113, iron],
                [0.745, 0.068, tin],
              ],
              10,
            );
          },
          0,
          -Math.atan2(1.655, 0.612),
        );
        beam(tin, 0.08, 0.08, [a, 3.524, -0.061], [a + s * 0.864, 4.168, -1.634]);
        soft(pine, a, 3.491, -0.029, 0.343, 0.162, 0.399, 0.035);
        for (const t of both) disk(brass, a + 0.093 * t, 3.487, 0.179, 0.035, 0.034, 6);
      }
      pipe(
        soot,
        0.024,
        [
          [1.906 * s, 3.62, -0.238],
          [2.862 * s, 3.409, -0.566],
          [4.067 * s, 3.63, -0.255],
          [5.091 * s, 3.301, -0.471],
          [6.542 * s, 3.69, -0.139],
        ],
        24,
        5,
      );
    }
    bar(iron, 0, railY + 0.102, 0, 13.484, 0.154, 0.118);
    bar(tin, 0, railY + 0.114, 0.067, 13.41, 0.062, 0.016);
    bar(slate, 0, railY, 0, 13.566, 0.095, 0.274);
    bar(zinc, 0, railY + 0.026, 0.141, 13.531, 0.022, 0.013);
    bar(pine, 0, railY + 0.175, 0, 13.547, 0.066, 0.223);
    at(0, railY + 0.131, 0.107, () => drum(soot, 0, 0, 0, 0.035, 13.481, 8), 0, 0, half);
    for (let j = -6; j <= 6; j++) {
      const x = j * 1.037;
      if (abs(j) > 1) {
        panel(deep, x, railY + 0.059, 0.109, 0.209, 0.16, 0.036, 0.018, 1);
        for (const s of both) disk(brass, x + 0.058 * s, railY + 0.084, 0.136, 0.028, 0.023, 6);
      }
      for (let i = 0; i < 4; i++) {
        const u = x + noise(0.442),
          y = railY + noise(0.024);
        cut(pick([rust, soot, tin]), 0.14, [
          [u - 0.05, y],
          [u + 0.062, y - 0.013],
          [u + 0.027, y + 0.028],
        ]);
      }
    }
    for (const s of both) ash(s * 3.011, 3.462, 0, 1.608, 0.166, 0.046);
  });
  finish("Ash-laden rafters • overhead haul line");

  // On this layout both green seat metatiles in each pair are passable.
  // Recess the backs into the west return, leaving x=0 clear for walking.
  function bench(z) {
    at(
      -0.757,
      0,
      z,
      () => {
        soft(iron, 0, 0.424, 0, 1.886, 0.118, 0.647, 0.091);
        soft(brass, 0, 0.487, 0, 1.911, 0.058, 0.656, 0.082);
        for (const s of both) {
          const u = s * 0.827;
          soft(deep, u, 0.074, 0, 0.218, 0.14, 0.733, 0.062);
          bar(pine, u, 0.29, -0.031, 0.133, 0.405, 0.503);
          beam(tin, 0.057, 0.059, [u, 0.085, 0.245], [u, 0.429, -0.143]);
          pipe(
            pine,
            0.047,
            [
              [u, 0.39, 0.252],
              [u, 0.688, 0.28],
              [u, 0.749, 0.176],
              [u, 0.743, -0.143],
              [u, 0.673, -0.267],
              [u, 0.415, -0.264],
            ],
            10,
          );
          soft(honey, u, 0.757, 0.044, 0.108, 0.067, 0.401, 0.047);
          for (const t of both) disk(brass, u, 0.277, t * 0.225, 0.04, 0.022, 6);
        }
        for (const s of both) {
          const u = s * 0.405;
          soft(0x1a684f, u, 0.531, 0.027, 0.774, 0.092, 0.575, 0.067);
          soft(0x58b55e, u, 0.613, 0.045, 0.768, 0.115, 0.567, 0.085, 3);
          soft(0xb6d968, u, 0.595, 0.324, 0.685, 0.026, 0.027, 0.012, 1);
          at(
            u,
            0.889,
            -0.243,
            () => {
              panel(pine, 0, 0, -0.027, 0.792, 0.693, 0.14, 0.123);
              panel(0x429955, 0, 0, 0.048, 0.772, 0.655, 0.11, 0.112, 3);
              for (const t of [-1, 0, 1]) {
                panel(0x69b951, t * 0.234, 0.017, 0.107, 0.212, 0.526, 0.072, 0.092, 3);
                disk(0x419356, t * 0.234, 0.041, 0.148, 0.026, 0.012, 7);
              }
              bar(0xc2db70, 0, 0.316, 0.074, 0.624, 0.021, 0.039);
            },
            0,
            -0.137,
          );
        }
      },
      half,
    );
  }
  bar(iron, -0.942, -0.413, 9.015, 0.963, 0.821, 5.17);
  bar(walnut, -1.248, 0.758, 9.014, 0.289, 1.578, 5.242);
  for (let i = 0; i < 19; i++)
    bar(pick([cherry, oak, 0xb66938]), -1.086, 0.823, 6.56 + i * 0.271, 0.075, 1.339, 0.254);
  soft(pine, -1.254, 1.516, 9.014, 0.417, 0.134, 5.396);
  soft(honey, -1.255, 1.604, 9.014, 0.449, 0.072, 5.449);
  for (const z of [6.542, 8.981, 11.446]) {
    soft(pine, -1.119, 0.841, z, 0.323, 1.702, 0.233);
    soft(brass, -1.113, 1.708, z, 0.358, 0.082, 0.281);
  }
  for (const z of [7.801, 10.235]) bench(z);
  finish("Recessed green waiting seats");

  // Enamel refreshment machine and the round lidded bin on the three
  // impassable cells at the east end of the platform.
  at(
    12.274,
    0,
    7.62,
    () => {
      soft(iron, 0, 0.091, 0, 1.387, 0.186, 0.804, 0.112);
      soft(oxblood, 0, 1.006, 0, 1.519, 1.795, 0.893, 0.136);
      soft(red, 0, 1.052, 0.012, 1.489, 1.704, 0.923, 0.14);
      soft(cream, 0, 1.945, 0, 1.545, 0.162, 0.953, 0.152, 4);
      soft(red, 0, 2.041, 0, 1.429, 0.079, 0.88, 0.143);
      panel(cream, 0, 1.305, 0.47, 1.33, 1.107, 0.06, 0.091);
      panel(deep, 0, 1.294, 0.507, 1.249, 0.923, 0.041, 0.069);
      for (let i = 0; i < 2; i++) {
        const h = 1.005 + 0.424 * i;
        for (let j = 0; j < 6; j++) {
          const x = (j - 2.5) * 0.188;
          const hue = [flame, flame, gold, mint, teal, red, red, brass, teal, teal, mint, gold][i * 6 + j];
          drum(hue, x, h + 0.112, 0.566, 0.064, 0.185, 8);
          drum(cream, x, h + 0.105, 0.566, 0.066, 0.065, 8);
          drum(hue, x, h + 0.213, 0.566, 0.039, 0.041, 8, 0.061);
          drum(zinc, x, h + 0.243, 0.566, 0.039, 0.028, 8);
          disk(hue, x, h + 0.106, 0.635, 0.023, 0.012, 7);
          disk(i === 0 && j === 2 ? flame : mint, x, h - 0.049, 0.627, 0.033, 0.024, 7);
        }
        bar(iron, 0, h - 0.048, 0.561, 1.172, 0.084, 0.105);
        bar(zinc, 0, h + 0.007, 0.594, 1.168, 0.033, 0.099);
      }
      panel(iron, 0.389, 0.58, 0.484, 0.339, 0.255, 0.063, 0.036);
      disk(brass, 0.345, 0.589, 0.536, 0.081);
      bar(soot, 0.345, 0.589, 0.55, 0.021, 0.104, 0.009);
      disk(mint, 0.472, 0.589, 0.534, 0.035);
      panel(prune, -0.149, 0.415, 0.484, 0.722, 0.242, 0.046, 0.058);
      panel(iron, -0.149, 0.443, 0.508, 0.599, 0.148, 0.027, 0.031);
      bar(tin, -0.149, 0.486, 0.529, 0.52, 0.024, 0.042);
      for (let i = -2; i <= 2; i++) bar(prune, -0.738, 0.46 + 0.065 * i, 0, 0.039, 0.034, 0.496);
      // Two-tone sunburst on the return panel.
      at(
        -0.752,
        1.251,
        0,
        () => {
          disk(cream, 0, 0, 0, 0.304, 0.034, 24);
          disk(red, 0, 0, 0.022, 0.247, 0.029, 24);
          summitMark(0, 0, 0.038, 0.19, true);
        },
        -half,
      );
    },
    -1.267,
  );
  at(
    12,
    0,
    9.008,
    () => {
      turn(
        0,
        0,
        0,
        [
          [0, 0.297],
          [0.075, 0.326, iron],
          [0.142, 0.31, tin],
          [0.651, 0.351, cream],
          [0.697, 0.369, tin],
          [0.754, 0.381, zinc],
          [0.868, 0.329, cream],
          [0.924, 0.204, cream],
          [0.925, 0.157, iron],
          [0.816, 0.145, soot],
        ],
        18,
      );
      drum(soot, 0, 0.808, 0, 0.152, 0.025);
      for (const y of [0.212, 0.617]) drum(teal, 0, y, 0, 0.354, 0.053, 18);
      disk(pine, 0, 0.426, 0.34, 0.124);
      for (const t of [-1, 0, 1])
        at(
          0,
          0.426,
          0.362,
          () => {
            cut(cream, 0, [
              [-0.059, 0.034],
              [0.046, 0.034],
              [0.046, 0.011],
              [0.083, 0.058],
              [0.046, 0.092],
              [0.046, 0.078],
              [-0.031, 0.078],
            ]);
          },
          0,
          0,
          (t * tau) / 3,
        );
    },
    -0.86,
  );
  for (const [z, d, h] of [
    [7.531, 2.22, 1.43],
    [10.039, 2.808, 0.714],
  ]) {
    bar(walnut, 12.748, h / 2, z, 0.414, h, d);
    for (let j = 0; j < 3; j++) bar(cherry, 12.54, (h * (j + 0.5)) / 3, z, 0.052, h / 3 - 0.028, d);
    soft(pine, 12.717, h, z, 0.475, 0.178, d + 0.036);
    soft(brass, 12.717, h + 0.088, z, 0.441, 0.033, d + 0.01);
  }
  finish("Drinks • recycling");

  // Clusters of folded laurel leaves curl over the cutaway. A separate
  // midrib carries the light from the ochre tips into the cool recesses.
  function bloom(x, y, z, r, petal) {
    const core = point(x, y + r * 0.305, z, 0, 1, 0, butter);
    for (let j = 0; j < 5; j++) {
      const t = (tau * j) / 5;
      const petalPoint = (a, d, h, c) =>
        point(
          x + d * r * cos(t + a),
          y + h * r,
          z + d * r * sin(t + a),
          -0.45 * cos(t + a),
          1,
          -0.45 * sin(t + a),
          c,
        );
      const b = petalPoint(-0.63, 0.284, 0.09, gold);
      petalPoint(0.63, 0.284, 0.09, gold);
      petalPoint(-0.507, 0.782, 0.42, petal);
      petalPoint(-0.251, 1, 0.539, tint(petal, 1.22));
      petalPoint(0.251, 1, 0.539, tint(petal, 1.22));
      petalPoint(0.507, 0.782, 0.42, petal);
      indices.push(
        core,
        b + 1,
        b,
        b,
        b + 1,
        b + 5,
        b,
        b + 5,
        b + 2,
        b + 2,
        b + 5,
        b + 4,
        b + 2,
        b + 4,
        b + 3,
      );
    }
  }
  function spray(x, y, z, size) {
    const count = 20;
    const phase = random() * tau;
    for (let i = 0; i < count; i++) {
      const a = i * 2.4,
        f = (i + 1) / count;
      const length = size * (0.48 + 0.52 * f + noise(0.126)),
        high = size * (0.438 + 0.539 * (1 - f) + noise(0.133));
      const width = size * (0.103 + random() * 0.109),
        arch = size * (0.183 + 0.24 * f);
      const col = pick([0x238055, 0x589739, 0x6ea739, 0x379657, 0x36833d, 0x87b93c]);
      const tip = pick([0xa8ca3f, 0xd6d953, 0x96cf52, 0xc5d642]);
      const base = xyz.length / 3;
      for (let k = 0; k < 6; k++) {
        // Retain a finite tip after the region packer's 1/768-tile rounding.
        const t = k / 5,
          r = length * t,
          w = max(0.003, width * (0.04 + sin(PI * t) ** 0.7));
        const v = y + high * t + arch * sin(PI * t),
          slope = (high + PI * arch * cos(PI * t)) / length;
        for (let j = -1; j <= 1; j++) {
          const q = j * w,
            m = j * 0.49;
          point(
            x + r * cos(a) - q * sin(a),
            v - abs(q) * 0.38,
            z + r * sin(a) + q * cos(a),
            -slope * cos(a) - m * sin(a),
            1,
            -slope * sin(a) + m * cos(a),
            t < 0.65 ? mix(deep, col, t / 0.65) : mix(col, tip, (t - 0.65) * 2.5),
            j === 0 ? 1.18 : 0.833,
          );
          const u = base + k * 3 + j + 1;
          if (k && j > -1) quad(u - 4, u - 3, u, u - 1);
        }
      }
    }
    for (let i = 0; i < (size > 0.41 ? 5 : 3); i++) {
      const a = phase + 2.4 * i;
      const u = x + 0.492 * size * cos(a),
        v = y + size * (0.768 + noise(0.178)),
        w = z + 0.492 * size * sin(a);
      beam(pine, 0.021, 0.021, [x, y, z], [u, v, w]);
      bloom(u, v, w, 0.106 + noise(0.022), pick([red, red, flame, 0xff8752]));
    }
  }
  function pot(x, y, z, r) {
    turn(
      x,
      y,
      z,
      [
        [0, r * 0.65],
        [r * 0.21, r * 0.74, prune],
        [r * 1.1, r, cherry],
        [r * 1.14, r * 1.05, cream],
        [r * 1.32, r * 1.08, red],
        [r * 1.36, r * 0.93, flame],
      ],
      12,
    );
    drum(walnut, x, y + r * 1.28, z, r * 0.97, 0.085);
    spray(x, y + r * 1.295, z, r * 1.774);
  }
  soft(pine, -0.879, 0.546, 6.596, 0.562, 1.147, 0.468, 0.087);
  soft(brass, -0.879, 1.117, 6.596, 0.595, 0.066, 0.493);
  pot(-0.879, 1.143, 6.596, 0.251);
  pot(12.792, 0.815, 10.754, 0.211);
  finish("Alpine laurels");

  // Low front wall and recessed double sill stay below the camera's line
  // to either exit. The two halves terminate at the ROM warp boundaries.
  for (const [a, b] of [
    [-1.383, exit - 1.04],
    [exit + 1.04, 13.03],
  ]) {
    const x = (a + b) / 2,
      w = b - a;
    soft(iron, x, -0.454, 11.699, w, 0.998, 0.438, 0.071);
    soft(pine, x, 0.041, 11.738, w, 0.226, 0.436, 0.06);
    soft(cherry, x, 0.184, 11.744, w + 0.052, 0.119, 0.452, 0.048);
    soft(honey, x, 0.248, 11.744, w + 0.067, 0.037, 0.463, 0.047);
    for (const u of [a + 0.197, b - 0.197]) {
      soft(deep, u, -0.262, 11.769, 0.41, 1.277, 0.487);
      soft(brass, u, 0.358, 11.769, 0.44, 0.073, 0.522);
      soft(red, u, 0.449, 11.769, 0.392, 0.111, 0.47);
      disk(brass, u, 0.142, 12.025, 0.065, 0.03, 7);
    }
    const beds = floor(w / 1.61);
    for (let i = 0; i < beds; i++) {
      const dx = a + ((i + 0.5) * w) / beds;
      panel(pine, dx, -0.455, 11.927, w / beds - 0.156, 0.61, 0.032);
      for (const s of both) disk(tin, dx + s * ((w / beds) * 0.5 - 0.18), -0.266, 11.951, 0.046, 0.035, 6);
    }
  }
  for (const s of both) {
    const x = exit + s * 1.281;
    soft(bronze, x, 0.266, 11.814, 0.498, 0.346, 0.551);
    soft(pine, x, 0.483, 11.81, 0.439, 0.114, 0.492);
    soft(butter, x, 0.563, 11.81, 0.31, 0.053, 0.362);
    const planter = exit + s * 2.914;
    soft(pine, planter, 0.303, 11.859, 2.439, 0.135, 0.437, 0.081);
    soft(brass, planter, 0.365, 11.859, 2.486, 0.047, 0.463, 0.074);
    soft(walnut, planter, 0.386, 11.859, 2.392, 0.028, 0.358, 0.066);
    for (let j = 0; j < 3; j++)
      spray(exit + s * (2.107 + 0.823 * j), 0.391, 11.903, [0.449, 0.337, 0.404][j] + noise(0.025));
  }
  soft(iron, exit, -0.169, 11.809, 2.118, 0.359, 0.704);
  soft(slate, exit, -0.371, 12.107, 2.326, 0.182, 0.503);
  soft(tin, exit, -0.256, 12.105, 2.321, 0.092, 0.508);
  bar(gold, exit, 0.015, 12.123, 2.015, 0.018, 0.044);
  for (let j = -7; j <= 7; j++) bar(slate, exit + j * 0.135, 0.015, 11.898, 0.069, 0.017, 0.274);
  finish("Cutaway • summit stair");
}
