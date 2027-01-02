// Lilycove • a ship's dispensary overlooking the harbour
export const name = "Lilycove City · Department Store 2F";
export const indoor = true;
// Cook, Pokéfan, Sailor, right clerk, left clerk. All five stay live.
export const actors = { 1: 8, 2: 7, 3: 2, 4: 4, 5: 4 };

export default function dispensary({ T, root, map, random }) {
  const { PI, sin, cos, abs, min, max, hypot, exp } = Math;
  const half = PI / 2,
    tau = 2 * PI,
    sides = [-1, 1];
  const ink = 0x1a213c,
    plum = 0x462234,
    mahogany = 0x773432,
    cherry = 0xad482c;
  const maple = 0xd97a34,
    oak = 0xefa254,
    straw = 0xfac377,
    bronze = 0xc07128;
  const brass = 0xffb534,
    gold = 0xffde7b,
    bone = 0xffeac0,
    milk = 0xfffae3;
  const ocean = 0x113d51,
    peacock = 0x12616a,
    jade = 0x139688,
    mint = 0x79e4ba;
  const wine = 0x952134,
    red = 0xe03a35,
    coral = 0xff6941,
    pink = 0xff8294;
  const indigo = 0x404599,
    sky = 0x37aff3,
    lilac = 0xb581fb,
    ice = 0xbdf9ed;
  const tint = (c, k) => new T.Color(c).multiplyScalar(k);
  const mix = (a, b, t) => new T.Color(a).lerp(new T.Color(b), t);
  const light = tint(0xffed9c, 1.84),
    spark = tint(milk, 1.5);
  const sq = (x) => x * x,
    jitter = (r) => (2 * random() - 1) * r;

  // Bake local frames into indexed, opaque sections for the region compiler.
  let frame = new T.Matrix4(),
    positions = [],
    colors = [],
    normals = [],
    faces = [];
  const p = new T.Vector3(),
    n = new T.Vector3(),
    paint = new T.Color();
  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.71 });
  function at(x, y, z, draw, yaw = 0, pitch = 0, roll = 0, scale = 1) {
    const parent = frame;
    frame = new T.Matrix4()
      .makeRotationFromEuler(new T.Euler(pitch, yaw, roll, "YXZ"))
      .scale(p.setScalar(scale))
      .setPosition(x, y, z)
      .premultiply(parent);
    draw();
    frame = parent;
  }
  function point(c, x, y, z, nx, ny, nz, k = 1) {
    p.set(x, y, z).applyMatrix4(frame);
    n.set(nx, ny, nz).transformDirection(frame);
    paint.set(c);
    if (c === brass || c === bronze || c === gold)
      k *= 0.87 + 0.54 * max(0, cos(8 * n.x + 3 * n.y - 2 * n.z)) ** 8;
    k *= 0.92 + 0.08 * n.y + 0.04 * n.z;
    positions.push(p.x, p.y, p.z);
    normals.push(n.x, n.y, n.z);
    colors.push(paint.r * k, paint.g * k, paint.b * (0.18 + 0.82 * k));
    return positions.length / 3 - 1;
  }
  const quad = (a, b, c, d) => faces.push(a, b, c, a, c, d);
  function finish(label) {
    const g = new T.BufferGeometry();
    for (const [key, values] of [
      ["position", positions],
      ["normal", normals],
      ["color", colors],
    ])
      g.setAttribute(key, new T.Float32BufferAttribute(values, 3));
    g.setIndex(faces);
    const mesh = new T.Mesh(g, material);
    mesh.name = label;
    mesh.castShadow = mesh.receiveShadow = true;
    root.add(mesh);
    positions = [];
    colors = [];
    normals = [];
    faces = [];
  }
  function join(a, b, count) {
    for (let j = 0; j < count; j++) {
      const k = (j + 1) % count;
      quad(a + j, b + j, b + k, a + k);
    }
  }
  function lid(i, count) {
    // A central fan also works for the corrugated lamp rims and avoids
    // subpixel slivers along the rounded corners after archive quantisation.
    const center = positions.length / 3;
    for (const values of [positions, normals, colors]) {
      for (let k = 0; k < 3; k++) {
        let sum = 0;
        for (let j = 0; j < count; j++) sum += values[3 * (i + j) + k];
        values.push(sum / count);
      }
    }
    n.fromArray(normals, center * 3)
      .normalize()
      .toArray(normals, center * 3);
    for (let j = 0; j < count; j++) faces.push(center, i + ((j + 1) % count), i + j);
  }
  function patch(c, x, y, z, w, d) {
    const i = point(c, x - w / 2, y, z - d / 2, 0, 1, 0);
    point(c, x - w / 2, y, z + d / 2, 0, 1, 0);
    point(c, x + w / 2, y, z + d / 2, 0, 1, 0);
    point(c, x + w / 2, y, z - d / 2, 0, 1, 0);
    quad(i, i + 1, i + 2, i + 3);
  }
  function panel(c, x, y, z, w, h, top = c) {
    const i = point(c, x - w / 2, y - h / 2, z, 0, 0, 1);
    point(c, x + w / 2, y - h / 2, z, 0, 0, 1);
    point(top, x + w / 2, y + h / 2, z, 0, 0, 1);
    point(top, x - w / 2, y + h / 2, z, 0, 0, 1);
    quad(i, i + 1, i + 2, i + 3);
  }
  function rail(c, x, y, z, w, h, d) {
    for (const s of sides) {
      const a = point(c, x - (s * w) / 2, y - h / 2, z + (s * d) / 2, 0, 0, s, 0.64);
      point(c, x + (s * w) / 2, y - h / 2, z + (s * d) / 2, 0, 0, s, 0.64);
      point(c, x + (s * w) / 2, y + h / 2, z + (s * d) / 2, 0, 0, s);
      point(c, x - (s * w) / 2, y + h / 2, z + (s * d) / 2, 0, 0, s);
      point(c, x + (s * w) / 2, y - h / 2, z + (s * d) / 2, s, 0, 0, 0.64);
      point(c, x + (s * w) / 2, y - h / 2, z - (s * d) / 2, s, 0, 0, 0.64);
      point(c, x + (s * w) / 2, y + h / 2, z - (s * d) / 2, s, 0, 0);
      point(c, x + (s * w) / 2, y + h / 2, z + (s * d) / 2, s, 0, 0);
      quad(a, a + 1, a + 2, a + 3);
      quad(a + 4, a + 5, a + 6, a + 7);
    }
    patch(c, x, y + h / 2, z, w, d);
  }
  function slab(c, x, y, z, w, h, d, r = 0.06) {
    r = min(r, w * 0.48, d * 0.48);
    const bevel = min(0.039, r * 0.61, h * 0.44),
      steps = r > 0.11 ? 4 : r > 0.042 ? 2 : 1;
    const count = 4 * (steps + 1);
    let prev;
    for (const [dy, b, up, k] of [
      [-h / 2, 0, 0, 0.54],
      [h / 2 - bevel, 0, 0.2, 0.95],
      [h / 2, bevel, 1, 1.08],
    ]) {
      const start = positions.length / 3;
      for (let i = 0; i < 4; i++)
        for (let j = 0; j <= steps; j++) {
          const a = (i + j / steps) * half,
            u = cos(a),
            v = sin(a);
          point(
            c,
            x + (i === 0 || i === 3 ? 1 : -1) * (w / 2 - r) + u * (r - b),
            y + dy,
            z + (i < 2 ? 1 : -1) * (d / 2 - r) + v * (r - b),
            u * (1 - up),
            up,
            v * (1 - up),
            k,
          );
        }
      if (prev !== undefined) join(prev, start, count);
      prev = start;
    }
    lid(prev, count);
  }
  // A turned profile carries the glass, liquid, foil and stopper in one mesh.
  function turn(x, y, z, rows, m = 10) {
    let prev;
    for (const [i, [dy, r, c, k = 1]] of rows.entries()) {
      const first = rows[max(0, i - 1)],
        last = rows[min(rows.length - 1, i + 1)];
      const a = positions.length / 3;
      for (let j = 0; j < m; j++) {
        const u = cos((tau * j) / m),
          v = sin((tau * j) / m);
        point(c, x + u * r, y + dy, z + v * r, u, (first[1] - last[1]) / (last[0] - first[0]), v, k);
      }
      if (i) join(prev, a, m);
      prev = a;
    }
    const [dy, r, c] = rows.at(-1),
      end = positions.length / 3;
    for (let j = 0; j < m; j++)
      point(c, x + r * cos((tau * j) / m), y + dy, z + r * sin((tau * j) / m), 0, 1, 0, 1.08);
    lid(end, m);
  }
  const disk = (c, x, y, z, r, h = 0.02, m = 12) =>
    turn(
      x,
      y,
      z,
      [
        [-h / 2, r, c, 0.68],
        [h / 2, r, c],
      ],
      m,
    );
  const dial = (c, x, y, z, r, h = 0.022, m = 16) => at(x, y, z, () => disk(c, 0, 0, 0, r, h, m), 0, half);
  function oval(c, x, y, z, w, h, d, m = 8) {
    const a = point(c, x, y - h, z, 0, -1, 0, 0.46);
    for (const t of [-0.72, 0, 0.72])
      for (let j = 0; j < m; j++) {
        const k = Math.sqrt(1 - t * t),
          u = cos((j * tau) / m) * k,
          v = sin((j * tau) / m) * k;
        point(c, x + w * u, y + h * t, z + d * v, u / w, t / h, v / d, 0.89 + t * 0.37);
      }
    const b = point(c, x, y + h, z, 0, 1, 0, 1.25);
    join(a + 1, a + 1 + m, m);
    join(a + 1 + m, a + 1 + 2 * m, m);
    for (let j = 0; j < m; j++) {
      const u = a + 1 + j,
        v = a + 1 + ((j + 1) % m);
      faces.push(a, u, v, u + 2 * m, b, v + 2 * m);
    }
  }
  // Swept metal and cord, with a moving cross-section along the bend.
  function tube(c, r, points, steps = points.length - 1, m = 6) {
    const curve = new T.CatmullRomCurve3(points.map((a) => new T.Vector3(...a)));
    const { normals: ns, binormals: bs } = curve.computeFrenetFrames(steps, false);
    const v = new T.Vector3();
    let prev;
    for (let i = 0; i <= steps; i++) {
      const q = curve.getPointAt(i / steps),
        start = positions.length / 3;
      for (let j = 0; j < m; j++) {
        v.copy(ns[i])
          .multiplyScalar(cos((j * tau) / m))
          .addScaledVector(bs[i], -sin((j * tau) / m));
        point(c, q.x + v.x * r, q.y + v.y * r, q.z + v.z * r, v.x, v.y, v.z);
      }
      if (i) join(prev, start, m);
      prev = start;
    }
  }
  function stroke(c, x, y, z, u, v, w, d = 0.025) {
    at(x + u / 2, y + v / 2, z, () => rail(c, 0, 0, 0, hypot(u, v) + w * 0.31, w, d), 0, 0, Math.atan2(v, u));
  }
  function arc(c, x, y, z, w, h, r, a = 0, b = PI, steps = 18) {
    tube(
      c,
      r,
      Array.from({ length: steps + 1 }, (_, i) => {
        const t = a + ((b - a) * i) / steps;
        return [x + w * cos(t), y + h * sin(t), z];
      }),
    );
  }
  function diamond(c, x, y, z, w, h) {
    const a = point(c, x - w, y, z, 0, 0, 1);
    point(c, x, y - h, z, 0, 0, 1);
    point(c, x + w, y, z, 0, 0, 1);
    point(c, x, y + h, z, 0, 0, 1);
    quad(a, a + 1, a + 2, a + 3);
  }

  // Staggered maple boards. Sample both sides of every joint in room space
  // so the mullion shadows and pools of light continue over the seams.
  const middle = (map.width - 1) / 2,
    south = map.height - 0.5;
  const windows = [5.24, 8.5];
  const lift = map.warps.find((w) => w.to === "13.22").x;
  const stairs = map.warps.filter((w) => w.x !== lift);
  const footprints = [];
  for (let z = 1; z < map.height; z++)
    for (let x = 0; x < map.width; x++) if (map.solid(x, z)) footprints.push([x, z]);
  function floorTone(c, x, z) {
    let d = min(x + 0.55, 17.55 - x, south - z + 0.22);
    for (const [u, v] of footprints) d = min(d, hypot(max(0, abs(x - u) - 0.39), max(0, abs(z - v) - 0.39)));
    let sun = 0;
    for (const u of windows) {
      const t = abs(x - u + 0.43 * (z - 1));
      sun +=
        exp(-sq(sq(t / 1.21)) - sq((z - 2.18) / 2.45)) *
        (1 - 0.7 * exp(-sq((t - 0.46) / 0.1))) *
        (1 - 0.52 * exp(-sq((z - 2.49) / 0.12)));
    }
    const glow = exp(-sq((abs(x - middle) - 1.56) / 0.93) - sq((z - 6.35) / 1.18));
    const k = 0.97 - 0.72 * exp(-3.42 * max(d, 0)) + 0.37 * sun + 0.36 * glow + 0.029 * cos(7 * x + z * 13);
    return mix(c, 0xffecaf, 0.47 * sun + 0.41 * glow).multiplyScalar(k);
  }
  function boards(left, right, z, d) {
    let x = left;
    while (x < right) {
      const length = 2.35 + jitter(1),
        w = right - x < length + 0.63 ? right - x : length;
      const wood = mix(0xd78948, 0xf6c378, 0.53 + jitter(0.37));
      const parts = Math.ceil(w / (z < 4 ? 0.189 : 0.27));
      for (const [i, [f, k]] of [
        [0, 0.74],
        [0.05, 1.05],
        [0.93, 0.975],
        [1, 0.78],
      ].entries()) {
        let prev;
        for (let j = 0; j <= parts; j++) {
          const u = x + (w * j) / parts,
            v = z + f * d;
          const a = point(floorTone(wood, u, v), u, 0, v, 0, 1, 0, k * (j === 0 || j === parts ? 0.9 : 1));
          if (i && j) quad(prev - parts - 1, prev, a, a - parts - 1);
          prev = a;
        }
      }
      for (let j = 0; j < 4; j++) {
        const u = x + w * (0.5 + jitter(0.28)),
          v = z + d * (0.5 + jitter(0.34));
        const l = w * (0.11 + random() * 0.1),
          c = floorTone(wood, u, v);
        const a = point(c, u - l, 0.002, v, 0, 1, 0);
        point(c, u, 0.002, v + 0.009, 0, 1, 0, j % 2 ? 0.77 : 1.24);
        point(c, u + l, 0.002, v + 0.003, 0, 1, 0);
        point(c, u, 0.002, v - 0.007, 0, 1, 0);
        quad(a, a + 1, a + 2, a + 3);
      }
      x += w;
    }
  }
  slab(ink, middle, -0.688, 3.5, 18.54, 0.31, 8.49, 0.4);
  for (const [y, h, w, c] of [
    [-0.43, 0.25, 0.36, plum],
    [-0.31, 0.056, 0.42, bronze],
    [-0.2, 0.18, 0.32, mahogany],
    [-0.088, 0.055, 0.37, brass],
    [-0.045, 0.06, 0.26, cherry],
  ]) {
    rail(c, middle, y, south + w * 0.23, 18 + w, h, w * 0.55);
    for (const s of sides) rail(c, middle + s * (9 + w * 0.25), y, 3.45, w * 0.54, h, 8.1);
  }
  for (let row = 0; row < 16; row++) boards(-0.5, 17.5, 1.5 + row * 0.375, 0.375);
  for (let row = 0; row < 4; row++) {
    let start = -0.5;
    for (const { x } of [...stairs].sort((a, b) => a.x - b.x)) {
      boards(start, x - 0.5, -0.5 + row * 0.5, 0.5);
      start = x + 0.5;
    }
    boards(start, 17.5, -0.5 + row * 0.5, 0.5);
  }
  // An oval woven tide border reaches just under the counter lip.
  function rug() {
    const count = 96;
    const center = point(peacock, 0, 0.009, 0, 0, 1, 0);
    let prev;
    for (const [r, c] of [
      [0.39, jade],
      [0.77, peacock],
      [0.79, mint],
      [0.805, ocean],
      [0.884, ocean],
      [0.901, brass],
      [0.93, peacock],
      [0.961, jade],
      [0.97, gold],
      [0.99, ocean],
      [1, plum],
    ]) {
      const a = positions.length / 3;
      for (let j = 0; j < count; j++) {
        const t = (tau * j) / count,
          u = 3.14 * r * cos(t),
          v = 1.19 * r * sin(t);
        point(
          c,
          u,
          0.009,
          v,
          0,
          1,
          0,
          (0.97 + 0.08 * cos(6 * t) + 0.04 * cos(32 * t)) * (1 - 0.5 * max(0, v)),
        );
      }
      for (let j = 0; j < count; j++) {
        const b = (j + 1) % count;
        if (prev) quad(prev + j, prev + b, a + b, a + j);
        else faces.push(center, a + b, a + j);
      }
      prev = a;
    }
    for (let j = 0; j < 36; j++) {
      const a = (tau * j) / 36;
      at(0, 0.013, 0, () => diamond(j % 3 ? gold : coral, 2.657 * cos(a), sin(a), 0, 0.064, 0.043), 0, -half);
    }
    // Lily compass in the centre of the rug, echoed on the shop cornice.
    at(
      0,
      0.015,
      0.011,
      () => {
        for (let i = 0; i < 12; i++) {
          const a = (tau * i) / 12,
            h = i % 3 === 0 ? 0.663 : 0.424;
          at(
            0,
            0,
            0,
            () => {
              diamond(0x30a995, 0, h * 0.52, 0, 0.121, h * 0.52);
              diamond(0x186676, 0, h * 0.53, 0.003, 0.06, h * 0.381);
            },
            0,
            0,
            a,
          );
        }
        dial(brass, 0, 0, 0.008, 0.19, 0.005, 20);
        dial(peacock, 0, 0, 0.015, 0.151, 0.006, 20);
        diamond(gold, 0, 0, 0.021, 0.081, 0.131);
        for (const s of sides) {
          diamond(0x3dac8f, 1.298 * s, 0, 0, 0.538, 0.083);
          diamond(brass, 1.252 * s, 0, 0.005, 0.096, 0.06);
          diamond(0x5bc3a2, 2.022 * s, 0, 0.004, 0.079, 0.113);
        }
      },
      0,
      -half,
    );
  }
  at(middle, 0, 3.683, rug);
  for (const s of sides) {
    for (const [dx, w, c] of [
      [0.08, 0.156, mahogany],
      [0.203, 0.041, brass],
      [0.29, 0.08, peacock],
    ])
      patch(c, middle + s * (9 - dx), 0.006, 4.5, w, 6);
    rail(mahogany, middle + s * 9.12, 0.22, 4.48, 0.22, 0.5, 6.12);
    rail(brass, middle + s * 9.12, 0.46, 4.48, 0.24, 0.045, 6.16);
    slab(cherry, middle + s * 9.145, 0.54, 4.48, 0.272, 0.124, 6.24, 0.13);
    patch(brass, middle + s * 9.15, 0.606, 4.674, 0.043, 5.313);
    for (const z of [3.12, 4.85, 6.58]) {
      slab(bronze, middle + s * 9.153, 0.542, z, 0.278, 0.145, 0.103, 0.037);
      oval(gold, middle + s * 9.153, 0.607, z, 0.047, 0.032, 0.046);
    }
  }
  patch(mahogany, middle, 0.006, south - 0.08, 17.66, 0.16);
  patch(brass, middle, 0.007, south - 0.19, 17.58, 0.025);
  finish("Sun through the transoms • maple and woven tide border");

  // Curled lemon leaves with a raised midrib and new growth toward the tip.
  function spray(x, y, z, size, bloom = true) {
    const greens = [0x207c57, 0x399a46, 0x72bb35, 0xaed442];
    const count = size > 0.4 ? 17 : 12,
      sections = size > 0.4 ? 4 : 3;
    for (let i = 0; i < count; i++) {
      const a = i * 2.4 + jitter(0.24),
        t = i / count,
        c = greens[i % 4];
      const l = size * (0.87 - 0.49 * t + jitter(0.11)),
        h = size * (1.11 * t - 0.35);
      for (let j = 0; j <= sections; j++) {
        const f = j / sections,
          w = size * (0.012 + 0.165 * sin(PI * f));
        for (const s of [-1, 0, 1]) {
          const m = 0.34 * s,
            dy = h * f + size * 0.32 * sin(PI * f) - abs(s) * w * 0.48;
          const q = point(
            c,
            x + l * f * cos(a) - s * w * sin(a),
            y + dy,
            z + l * f * sin(a) + s * w * cos(a),
            -0.36 * cos(PI * f) * cos(a) - m * sin(a),
            1,
            -0.36 * cos(PI * f) * sin(a) + m * cos(a),
            (0.44 + 0.78 * f) * (s === 0 ? 1.17 : 0.94),
          );
          if (j && s > -1) quad(q - 4, q - 3, q, q - 1);
        }
      }
    }
    if (!bloom) return;
    for (let j = 0; j < (size > 0.4 ? 5 : 3); j++) {
      const a = j * 2.4,
        u = x + 0.54 * size * cos(a),
        v = z + 0.54 * size * sin(a);
      const r = size * (0.112 + random() * 0.053),
        b = y + size * (0.4 + jitter(0.23));
      tube(
        0x519637,
        0.015,
        [
          [x, y, z],
          [u, b, v],
        ],
        1,
        5,
      );
      at(
        u,
        b,
        v,
        () => {
          for (let k = 0; k < 5; k++) {
            // One domed fan per petal. The back is buried in the crown.
            const f = (k * tau) / 5,
              c = j % 2 ? milk : coral;
            const dx = r * cos(f) * 0.65,
              dy = r * sin(f) * 0.65;
            const center = point(c, dx, dy, r * 0.36, 0, 0, 1, 1.15);
            for (let l = 0; l < 5; l++) {
              const u = cos(f + (l * tau) / 5),
                v = sin(f + (l * tau) / 5);
              point(c, dx + u * r * 0.642, dy + v * r * 0.62, 0, u, v, 0.54, 0.84 + 0.21 * v);
              faces.push(center, center + l + 1, center + 1 + ((l + 1) % 5));
            }
          }
          oval(brass, 0, 0, 0.38 * r, 0.46 * r, 0.46 * r, 0.45 * r, 6);
        },
        jitter(0.4),
        -0.64,
      );
    }
  }
  function urn(x, z, r) {
    turn(
      x,
      0,
      z,
      [
        [0, r * 0.71, ink],
        [0.12, r * 0.78, bronze],
        [0.18, r * 0.71, peacock],
        [0.45, r * 0.94, jade],
        [0.53, r * 0.98, mint],
        [0.56, r, brass],
        [0.635, r, ocean],
      ],
      14,
    );
    spray(x, 0.62, z, r * 1.248);
  }
  // Cutaway lip stays below shoe height, with the planters outboard of row 7.
  rail(peacock, middle, -0.251, 7.707, 18, 0.29, 0.1);
  rail(brass, middle, -0.129, 7.766, 18.02, 0.038, 0.045);
  for (const s of sides) {
    const x = middle + s * 7.685;
    slab(mahogany, x, -0.227, 7.792, 2.25, 0.29, 0.339, 0.153);
    slab(bronze, x, -0.093, 7.802, 2.27, 0.078, 0.36, 0.135);
    for (let j = 0; j < 6; j++)
      spray(x + s * (0.351 * j - 0.87), -0.059, 7.812, 0.26 + 0.033 * cos(j * 3.18), j === 1 || j === 4);
  }
  finish("Trailing herbs • cutaway ledge");
  function lantern(x, y, z, r) {
    at(
      x,
      y,
      z,
      () => {
        turn(
          0,
          0,
          0,
          [
            [0, 0.68, bronze],
            [0.23, 0.91, brass],
            [0.36, 0.88, gold],
            [0.52, 0.98, 0xffac37],
            [1.11, 1.12, light],
            [1.66, 0.94, spark],
            [1.83, 0.8, light],
            [1.98, 0.95, peacock],
            [2.1, 0.9, jade],
            [2.45, 0.31, brass],
            [2.54, 0.17, gold],
          ],
          12,
        );
        for (let j = 0; j < 4; j++) {
          const a = j * half + 0.78;
          tube(
            bronze,
            0.044,
            [
              [0.8 * cos(a), 0.3, 0.8 * sin(a)],
              [1.14 * cos(a), 1.16, 1.14 * sin(a)],
              [0.86 * cos(a), 1.98, 0.86 * sin(a)],
            ],
            5,
            5,
          );
        }
        oval(gold, 0, 2.56, 0, 0.22, 0.22, 0.22);
      },
      0,
      0,
      0,
      r,
    );
  }
  function pillar(x, z, h, r) {
    turn(
      x,
      0,
      z,
      [
        [0, r * 1.47, plum],
        [0.21, r * 1.46, mahogany],
        [0.28, 1.55 * r, brass],
        [0.39, r * 1.17, cherry],
        [0.53, r, maple],
        [h - 0.51, r * 0.91, cherry],
        [h - 0.47, r * 1.12, gold],
        [h - 0.37, r * 1.08, mahogany],
        [h - 0.14, r * 1.61, maple],
        [h, r * 1.62, brass],
      ],
      12,
    );
    for (const dx of [-0.6, 0, 0.6])
      rail(oak, x + r * dx, h / 2, z + r * (1 - 0.49 * dx * dx), r * 0.12, h - 1.1, 0.018);
  }

  // Layered views of the bay behind the leaded lights. The low cream band
  // at the horizon also warms the clerestory's reflected light.
  function bay(index) {
    const w = index ? 2.96 : 3.18;
    panel(0xffeba3, 0, 2.46, 0.584, w, 1.47, tint(0x65cefa, 1.35));
    panel(0x229aaf, 0, 1.24, 0.59, w, 1.02, tint(0x9dfae3, 1.54));
    const sunX = index ? 0.72 : -0.64;
    dial(light, sunX, 2.07, 0.61, 0.325, 0.012, 28);
    for (const s of sides)
      for (let j = 0; j < 4; j++) {
        const x = s * (w * 0.5 - 0.21 - j * 0.18);
        oval(
          j < 2 ? 0x61b7b2 : 0x8bd4bc,
          x,
          1.73,
          0.626 - j * 0.004,
          0.27,
          0.35 - 0.068 * j + jitter(0.041),
          0.021,
        );
        oval(milk, x, 2.36 + 0.11 * s, 0.62, 0.19, 0.05 + random() * 0.083, 0.016);
      }
    for (let j = 0; j < 35; j++) {
      const y = 1.13 + random() * 0.61,
        x = j % 2 ? jitter(1.26) : sunX + jitter(0.34);
      panel(j % 2 ? ice : light, x, y, 0.666, 0.05 + random() * 0.24, 0.009 + random() * 0.013);
    }
    at(index ? -0.57 : 0.56, 1.4, 0.68, () => {
      const q = point(milk, -0.21, 0, 0, 0, 0, 1);
      point(spark, -0.02, 0, 0, 0, 0, 1);
      point(bone, -0.02, 0.45, 0, 0, 0, 1);
      point(coral, 0.013, 0, 0, 0, 0, 1);
      point(coral, 0.165, 0, 0, 0, 0, 1);
      point(0xffbd53, 0.013, 0.31, 0, 0, 0, 1);
      faces.push(q, q + 1, q + 2, q + 3, q + 4, q + 5);
      oval(cherry, 0, -0.05, 0, 0.239, 0.048, 0.025);
    });
    // Arch spandrels and radial fanlights
    const rx = w / 2 - 0.095,
      spring = 2.14,
      rise = 0.95;
    let edge;
    for (let j = 0; j <= 24; j++) {
      const a = (j * PI) / 24,
        x = rx * cos(a),
        y = spring + rise * sin(a);
      const i = point(peacock, x, y, 0.701, 0, 0, 1);
      point(ocean, x, 3.24, 0.701, 0, 0, 1);
      if (j) quad(edge, edge + 1, i + 1, i);
      edge = i;
      if (j % 4 === 0 && j && j < 24) stroke(gold, 0, spring, 0.72, x, y - spring, 0.031);
    }
    for (const s of sides) {
      rail(mahogany, s * rx, 1.35, 0.705, 0.135, 1.73, 0.28);
      rail(brass, s * rx, 1.36, 0.855, 0.064, 1.68, 0.048);
      rail(gold, s * 0.46, 1.473, 0.736, 0.052, 1.36, 0.09);
      diamond(gold, s * (rx - 0.2), 2.876, 0.736, 0.077, 0.143);
    }
    arc(mahogany, 0, spring, 0.748, rx, rise, 0.102);
    arc(gold, 0, spring, 0.814, rx, rise, 0.049);
    arc(brass, 0, spring, 0.758, 0.48, 0.38, 0.034, 0, PI, 12);
    rail(bronze, 0, spring, 0.733, w - 0.18, 0.084, 0.147);
    rail(gold, 0, spring + 0.032, 0.813, w - 0.18, 0.038, 0.032);
    rail(bone, 0, 1.276, 0.728, w - 0.2, 0.042, 0.08);
    slab(cherry, 0, 0.78, 0.883, w - 0.02, 0.17, 0.48, 0.09);
    slab(oak, 0, 0.87, 0.882, w, 0.065, 0.5, 0.1);
    for (const s of sides) {
      const x = s * (rx - 0.188);
      spray(x, 0.936, 0.98, 0.348, false);
      for (let i = 0; i < 6; i++) {
        const y = 0.88 - 0.088 * i,
          dx = x + 0.072 * sin(i * 1.33);
        oval(i % 2 ? 0x63ad39 : 0x31824c, dx, y, 1.16, 0.087, 0.084, 0.041, 6);
      }
    }
  }
  rail(mahogany, 5.47, 1.615, 0.12, 12.02, 3.29, 0.85);
  for (let j = 0; j < 20; j++) {
    const x = -0.23 + j * 0.6;
    panel(peacock, x, 0.378, 0.558, 0.52, 0.71, jade);
    diamond(brass, x, 0.354, 0.563, 0.046, 0.096);
  }
  rail(cherry, 5.47, 0.108, 0.685, 12.02, 0.216, 0.317);
  rail(brass, 5.47, 0.228, 0.685, 12.02, 0.045, 0.317);
  for (const [i, x] of windows.entries()) at(x, 0, 0, () => bay(i));
  for (const x of [-0.49, 0.59, 3.53, 6.96, 10.05, 11.53]) pillar(x, 0.793, 3.27, 0.152);
  for (const x of [6.96, 10.05]) {
    tube(
      bronze,
      0.042,
      [
        [x, 2.47, 0.88],
        [x, 2.16, 1.17],
        [x, 1.64, 1.23],
      ],
      7,
    );
    lantern(x, 1.62, 1.23, 0.186);
    urn(Math.round(x), 1.016, 0.376);
  }
  // Pendulum, nautical timepiece and the narrow west herb niche.
  at(10.8, 0, 0.645, () => {
    panel(ocean, 0, 1.72, 0, 1.15, 2.9, peacock);
    rail(brass, 0, 1.28, 0.13, 0.045, 1.32, 0.043);
    dial(brass, 0, 0.86, 0.165, 0.227, 0.069);
    dial(gold, 0, 0.86, 0.216, 0.148);
    dial(plum, 0, 2.21, 0.158, 0.633, 0.19, 32);
    dial(brass, 0, 2.21, 0.273, 0.584, 0.09, 32);
    dial(bone, 0, 2.21, 0.334, 0.493, 0.042, 32);
    for (let i = 0; i < 12; i++) {
      const x = cos((i * PI) / 6),
        y = sin((i * PI) / 6);
      stroke(mahogany, x * 0.37, 2.21 + y * 0.37, 0.373, 0.077 * x, 0.077 * y, i % 3 ? 0.029 : 0.055);
    }
    stroke(ink, 0, 2.21, 0.391, 0.255, 0.245, 0.044);
    stroke(ink, 0, 2.21, 0.395, -0.226, 0.104, 0.058);
    dial(red, 0, 2.21, 0.417, 0.059);
    slab(maple, 0, 0.529, 0.21, 1.06, 0.16, 0.53);
    spray(0, 0.64, 0.21, 0.32, false);
  });
  urn(0.046, 0.956, 0.415);
  lantern(0.046, 1.72, 0.934, 0.232);
  rail(bronze, 0.046, 1.62, 0.79, 0.115, 0.224, 0.371);
  finish("High harbour windows • clock and lemon trees");

  // Raised brass floor numerals and enamel landing chevrons.
  function floorMark(floor, x, y, z, size) {
    at(
      x,
      y,
      z,
      () => {
        const strokes = [
          [
            [-0.78, 0.26, -0.47, 0.48],
            [-0.47, 0.48, -0.47, -0.48],
            [-0.77, -0.48, -0.17, -0.48],
          ],
          [
            [-0.91, 0.28, -0.75, 0.48],
            [-0.75, 0.48, -0.31, 0.48],
            [-0.31, 0.48, -0.18, 0.32],
            [-0.18, 0.32, -0.18, 0.14],
            [-0.18, 0.14, -0.9, -0.43],
            [-0.9, -0.43, -0.9, -0.48],
            [-0.9, -0.48, -0.13, -0.48],
          ],
          [
            [-0.9, 0.48, -0.19, 0.48],
            [-0.19, 0.48, -0.19, -0.44],
            [-0.78, 0.03, -0.19, 0.03],
            [-0.91, -0.44, -0.19, -0.44],
          ],
        ];
        for (const [a, b, u, v] of [
          ...strokes[floor - 1],
          [0.17, -0.5, 0.17, 0.49],
          [0.17, 0.48, 0.89, 0.48],
          [0.17, 0.02, 0.72, 0.02],
        ])
          stroke(light, a, b, 0, u - a, v - b, 0.157, 0.082);
      },
      0,
      -0.24,
      0,
      size,
    );
  }
  function landing(x, z, color, dir) {
    at(x, 0.012, z, () => {
      slab(wine, 0, -0.006, 0, 1.46, 0.012, 0.84, 0.155);
      slab(brass, 0, 0, 0, 1.39, 0.012, 0.797, 0.149);
      slab(color, 0, 0.006, 0, 1.32, 0.012, 0.72, 0.131);
      for (const s of sides) {
        for (const v of [-0.116, 0.116])
          at(
            0,
            0.019,
            0,
            () => stroke(milk, 0, v + 0.109 * dir, 0, s * 0.238, -0.182 * dir, 0.063, 0.012),
            0,
            -half,
          );
        at(0, 0.022, 0, () => diamond(gold, 0.472 * s, 0, 0, 0.055, 0.106), 0, -half);
      }
    });
  }
  at(lift, 0, 0, () => {
    panel(ocean, 0, 1.625, 0.561, 2.62, 3.24, peacock);
    for (const s of sides) {
      slab(ink, s * 0.46, 1.07, 0.638, 0.91, 2.14, 0.16);
      panel(peacock, s * 0.46, 1.12, 0.725, 0.804, 1.89, jade);
      for (const dx of [0.06, 0.85]) rail(brass, s * dx, 1.06, 0.785, 0.051, 2.12, 0.097);
      for (const y of [0.24, 1.9]) rail(bronze, s * 0.455, y, 0.785, 0.798, 0.071, 0.08);
      for (let j = 0; j < 3; j++) {
        const x = 0.127 + 0.234 * j;
        stroke(brass, s * x, 0.277, 0.775, s * 0.201, 0.82, 0.036);
        stroke(brass, s * (x + 0.201), 1.097, 0.775, -s * 0.201, 0.79, 0.036);
        stroke(bronze, s * (x + 0.201), 0.277, 0.769, -s * 0.201, 0.82, 0.035);
        stroke(bronze, s * x, 1.097, 0.769, s * 0.201, 0.79, 0.035);
      }
      rail(gold, s * 0.141, 1.09, 0.856, 0.047, 0.486, 0.057);
      pillar(s * 1.001, 0.89, 2.23, 0.132);
      diamond(brass, s * 1.224, 1.19, 0.73, 0.109, 0.284);
      dial(light, s * 1.224, 1.19, 0.758, 0.074);
    }
    for (let j = 0; j < 9; j++) {
      const a = (j * PI) / 8;
      stroke(brass, 0, 2.16, 0.707, 1.11 * cos(a), 0.85 * sin(a), 0.052);
    }
    arc(maple, 0, 2.16, 0.75, 1.12, 0.852, 0.1);
    arc(gold, 0, 2.16, 0.849, 1.12, 0.852, 0.031);
    slab(mahogany, 0, 2.137, 0.815, 2.41, 0.147, 0.41, 0.095);
    dial(brass, 0, 2.415, 1.02, 0.462, 0.11, 24);
    dial(wine, 0, 2.415, 1.093, 0.393, 0.069, 24);
    floorMark(2, 0, 2.415, 1.158, 0.307);
    slab(bronze, 0, 0.017, 1.111, 1.89, 0.034, 0.646, 0.094);
    for (let j = 0; j < 3; j++) patch(gold, 0, 0.038, 0.994 + 0.131 * j, 1.68, 0.027);
  });
  landing(lift, 2, red, 1);
  finish("2F • folding brass lift");

  // The stair warps themselves are level. Start rising or descending
  // beyond their north boundary, on the blocked row.
  for (const { x, z, to } of stairs) {
    const goingUp = to === "13.18",
      rise = goingUp ? 0.158 : -0.072;
    const color = goingUp ? red : 0x2181a7;
    at(x, 0, 0, () => {
      rail(ink, 0, 1.2, -0.79, 3, 4, 0.19);
      if (!goingUp) {
        panel(ocean, 0, 0.82, -0.68, 1.56, 2.78, 0x3d8b90);
        for (const s of sides) {
          panel(peacock, s * 0.537, 0.67, -0.642, 0.14, 2.36);
          panel(brass, s * 0.537, 0.57, -0.639, 0.025, 2.16);
        }
        slab(bronze, 0, 0.375, -0.59, 0.378, 0.077, 0.223);
        lantern(0, 0.409, -0.543, 0.145);
      }
      for (const s of sides) {
        rail(mahogany, s * 1.088, 1.29, 0.066, 0.824, 3.85, 1.152);
        panel(ocean, s * 1.088, 1.47, 0.647, 0.776, 2.94, peacock);
        rail(brass, s * 1.089, 0.314, 0.67, 0.77, 0.06, 0.091);
        pillar(s * 1.238, 0.803, 3.26, 0.144);
        rail(bronze, s * 0.713, 1.092, 0.663, 0.189, 2.188, 0.11);
        for (let i = 0; i < 3; i++) diamond(gold, s * 0.935, 1.41 + i * 0.25, 0.707, 0.071, 0.107);
        rail(ink, s * 0.607, -0.278, 0.26, 0.197, 1.038, 1.62);
        rail(peacock, s * 0.641, 0.193, 0.957, 0.241, 0.442, 0.796);
        rail(brass, s * 0.641, 0.428, 0.957, 0.25, 0.048, 0.768);
        turn(s * 0.633, 0, 1.309, [
          [0, 0.116, mahogany],
          [0.14, 0.128, brass],
          [0.23, 0.079, bronze],
          [0.67, 0.06, brass],
          [0.707, 0.095, gold],
          [0.773, 0.085, bronze],
        ]);
        oval(gold, s * 0.633, 0.804, 1.309, 0.108, 0.113, 0.108);
        const h = 0.726 + rise * 5;
        tube(
          brass,
          0.053,
          [
            [s * 0.633, 0.747, 1.32],
            [s * 0.633, 0.745, 0.676],
            [s * 0.633, 0.72 + rise, 0.4],
            [s * 0.633, h, -0.29],
          ],
          10,
        );
      }
      patch(0xb2854c, 0, 0, 1, 1.01, 1);
      for (let j = 0; j < 7; j++) {
        const y = rise * (j + 1),
          v = 0.416 - j * 0.168;
        rail(goingUp ? cherry : ink, 0, y - 0.092, v, 1.24, 0.164, 0.169);
        rail(goingUp ? oak : 0x407685, 0, y - 0.016, v, 1.24, 0.031, 0.169);
        patch(color, 0, y + 0.004, v, 0.813, 0.161);
        if (goingUp) rail(gold, 0, y - 0.006, v + 0.07, 1.24, 0.025, 0.024);
        else patch(tint(gold, 1.45), 0, y + 0.01, v - 0.056, 1.158, 0.041);
      }
      panel(peacock, 0, 2.649, 0.64, 2.52, 1.236, ocean);
      arc(maple, 0, 1.988, 0.727, 0.916, 0.764, 0.095);
      arc(brass, 0, 1.988, 0.809, 0.916, 0.764, 0.038);
      slab(bronze, 0, 2.071, 0.687, 1.456, 0.103, 0.282);
      dial(brass, 0, 2.449, 0.841, 0.415, 0.095, 24);
      dial(color, 0, 2.449, 0.9, 0.356, 0.045, 24);
      floorMark(goingUp ? 3 : 1, 0, 2.449, 0.958, 0.268);
      for (let i = 0; i < 3; i++) patch(brass, 0, 0.006, 0.852 + i * 0.118, 1.024, 0.024);
    });
    landing(x, z + 0.98, color, goingUp ? 1 : -1);
  }
  finish("Twin stairs • 1F and 3F");

  // Shallow barrel vault. Raised seams separate the oxidised copper sheets.
  for (const [y, w, h, d, c] of [
    [3.18, 18.2, 0.163, 1.24, mahogany],
    [3.281, 18.37, 0.076, 1.35, brass],
    [3.359, 18.53, 0.124, 1.46, cherry],
  ]) {
    slab(c, middle, y, 0.233, w, h, d, 0.175);
  }
  const vault = [];
  for (let j = 0; j <= 14; j++) {
    const a = (PI * j) / 14;
    vault.push([3.411 + 0.351 * sin(a), 0.233 + 0.696 * cos(a), sin(a), cos(a)]);
  }
  for (let i = 0; i < 12; i++) {
    const x = -0.591 + i * 1.515,
      patina = mix(peacock, jade, 0.53 + jitter(0.23));
    for (const [j, [y, z, ny, nz]] of vault.entries()) {
      const c = mix(ocean, patina, ny * 0.6 + 0.28);
      const a = point(c, x, y, z, 0, ny, nz, 0.85);
      point(c, x + 1.515, y, z, 0, ny, nz, 1.07);
      if (j) quad(a - 2, a - 1, a + 1, a);
    }
  }
  for (let i = 0; i <= 12; i++) {
    const x = -0.591 + i * 1.515;
    tube(
      i % 2 ? bronze : brass,
      i % 2 ? 0.023 : 0.044,
      vault.map(([y, z]) => [x, y, z]),
    );
    if (i === 0 || i === 12) {
      const s = i === 0 ? -1 : 1;
      const a = point(mahogany, x, 3.411, 0.233, s, 0, 0);
      for (const [j, [y, z]] of vault.entries()) {
        const b = point(cherry, x, y, z, s, 0, 0);
        if (j) faces.push(a, b - (s < 0 ? 1 : 0), b - (s < 0 ? 0 : 1));
      }
    }
  }
  tube(
    brass,
    0.021,
    [
      [-0.57, 3.475, 0.922],
      [17.57, 3.475, 0.922],
    ],
    1,
  );
  for (const x of [-0.418, 6.96, 14.492, 17.429]) {
    spray(x, 3.447, 0.817, 0.428, x !== 14.492);
    for (const s of sides)
      for (let i = 0; i < 9; i++) {
        const u = x + s * (0.119 + i * 0.039),
          y = 3.492 - 0.054 * i + 0.067 * cos(i * 0.69);
        oval(i % 3 ? 0x4da538 : 0x96c93b, u, y, 1.031 + jitter(0.032), 0.105, 0.084, 0.081, 6);
      }
  }
  at(middle, 3.38, 0.899, () => {
    for (let i = -3; i <= 3; i++) {
      const a = i * 0.398;
      tube(
        i % 2 ? brass : gold,
        0.064,
        [
          [0, 0, 0],
          [0.428 * sin(a), 0.435 * cos(a), -0.13],
        ],
        1,
      );
      oval(gold, 0.428 * sin(a), 0.435 * cos(a), -0.13, 0.067, 0.069, 0.068);
    }
    dial(mahogany, 0, 0.022, 0.019, 0.169, 0.064);
    dial(gold, 0, 0.022, 0.067, 0.121, 0.071);
    oval(jade, 0, 0.022, 0.121, 0.079, 0.083, 0.062);
  });
  for (const s of sides) {
    const x = middle + s * 9.19;
    tube(
      cherry,
      0.111,
      [
        [x, 3.267, 0.376],
        [x, 3.109, 1.12],
        [x, 0.951, 1.975],
        [x, 0.534, 2.782],
      ],
      14,
    );
    for (let j = 0; j < 8; j++) {
      const z = 1.065 + j * 0.246,
        h = 0.6 + 2.612 / (1 + exp((z - 1.612) * 5.2));
      rail(mahogany, x, 0.5 * h, z, 0.195, h, 0.249);
    }
    turn(x, 0, 7.442, [
      [0, 0.162, mahogany],
      [0.515, 0.137, cherry],
      [0.59, 0.169, gold],
      [0.69, 0.13, mahogany],
    ]);
    spray(x + s * 0.076, 0.685, 7.442, 0.258);
  }
  finish("Seamed copper canopy • shell finial and vines");

  // Follow the six solid counter tiles and the two three-tile returns with
  // a single hull. Taper the ends like the prows of the harbour launches.
  function keel() {
    const port = [
      [6, 7.469, 0.064],
      [6, 7.39, 0.183],
      [6, 7.22, 0.302],
      [6, 7.01, 0.39],
      [6, 6.76, 0.443],
      [6, 6.45, 0.459],
      [6, 6.14, 0.465],
      [6, 5.81, 0.454],
    ];
    for (let j = 0; j <= 8; j++) {
      const a = (half * j) / 8;
      port.push([6.5 - 0.5 * cos(a), 5.5 - 0.5 * sin(a), 0.452]);
    }
    port.push([6.8, 5, 0.43], [7, 5, 0.429], [7.35, 5, 0.439], [7.74, 5, 0.451], [8.16, 5, 0.462]);
    const path = [...port, [8.5, 5, 0.487], ...port.reverse().map(([x, z, r]) => [17 - x, z, r])];
    // From the waterline up the painted outer boards, over the brass lip,
    // across the veined travertine and down the clerk side.
    const profile = [
      [0.68, 0, plum],
      [0.81, 0.085, mahogany],
      [0.876, 0.137, bronze],
      [0.86, 0.167, gold],
      [0.814, 0.178, ocean],
      [0.84, 0.303, peacock],
      [0.869, 0.334, brass],
      [0.873, 0.36, bronze],
      [0.89, 0.377, peacock],
      [0.93, 0.526, jade],
      [0.94, 0.54, brass],
      [0.94, 0.571, gold],
      [0.948, 0.58, ocean],
      [0.963, 0.645, peacock],
      [1, 0.673, cherry],
      [1, 0.705, brass],
      [0.998, 0.731, gold],
      [0.945, 0.77, bone],
      [0.883, 0.778, straw],
      [0.828, 0.778, mahogany],
      [0.786, 0.779, brass],
      [0.734, 0.78, bone],
      [0.28, 0.78, milk],
      [-0.48, 0.78, bone],
      [-0.77, 0.78, straw],
      [-0.846, 0.779, bronze],
      [-0.894, 0.779, gold],
      [-0.955, 0.77, bone],
      [-1, 0.742, oak],
      [-1, 0.701, brass],
      [-0.99, 0.68, cherry],
      [-0.875, 0.644, plum],
      [-0.858, 0.574, cherry],
      [-0.849, 0.225, mahogany],
      [-0.881, 0.194, brass],
      [-0.852, 0.153, bronze],
      [-0.74, 0.058, plum],
      [-0.74, 0, ink],
    ];
    for (let i = 0; i < path.length; i++) {
      const [x, z, r] = path[i],
        a = path[max(i - 1, 0)],
        b = path[min(i + 1, path.length - 1)];
      const dx = b[0] - a[0],
        dz = b[1] - a[1],
        len = hypot(dx, dz);
      const nx = dz / len,
        nz = -dx / len;
      for (let j = 0; j < profile.length; j++) {
        const [f, y, c] = profile[j],
          lo = profile[max(j - 1, 0)],
          hi = profile[min(j + 1, profile.length - 1)];
        const out = hi[1] - lo[1],
          up = (lo[0] - hi[0]) * r;
        const k = (0.69 + (0.35 * y) / 0.78) * (1 + 0.085 * sin(i * 2.12 + j * 0.28));
        const v = point(c, x + f * r * nx, y, z + f * r * nz, nx * out, up, nz * out, k);
        if (i && j) quad(v - profile.length - 1, v - profile.length, v, v - 1);
      }
    }
    for (const s of sides) {
      const x = middle + s * 2.5;
      for (const z of [5.73, 6.19, 6.65])
        at(
          x + s * 0.397,
          0.447,
          z,
          () => {
            diamond(bronze, 0, 0, 0.019, 0.19, 0.09);
            diamond(gold, 0, 0, 0.024, 0.098, 0.058);
            oval(jade, 0, 0, 0.051, 0.04, 0.04, 0.039);
          },
          s * half,
        );
      turn(x, 0, 7.421, [
        [0, 0.043, mahogany],
        [0.42, 0.061, cherry],
        [0.679, 0.09, brass],
        [0.756, 0.086, bronze],
        [0.793, 0.066, gold],
      ]);
    }
    for (let j = 0; j < 6; j++) {
      const x = 6.862 + j * 0.655;
      slab(cherry, x, 0.423, 5.391, 0.61, 0.359, 0.073, 0.027);
      panel(bronze, x, 0.429, 5.433, 0.533, 0.261, straw);
      panel(plum, x, 0.429, 5.437, 0.502, 0.226, cherry);
      rail(gold, x, 0.446, 5.452, 0.194, 0.07, 0.04);
      panel(plum, x, 0.449, 5.475, 0.133, 0.032);
      tube(
        bronze,
        0.017,
        [
          [x - 0.105, 0.378, 5.438],
          [x, 0.309, 5.479],
          [x + 0.105, 0.378, 5.438],
        ],
        6,
      );
    }
  }
  function scale() {
    // Boxwood base, knurled pillar, beam knife-edge, silk slings and pans.
    slab(plum, 0, 0.044, 0, 1.287, 0.088, 0.497, 0.18);
    slab(brass, 0, 0.087, 0, 1.205, 0.047, 0.464, 0.176);
    slab(ocean, 0, 0.13, 0, 1.169, 0.07, 0.427, 0.16);
    turn(
      0,
      0.163,
      0,
      [
        [0, 0.177, bronze],
        [0.064, 0.162, gold],
        [0.103, 0.092, brass],
        [0.146, 0.076, bronze],
        [0.402, 0.046, gold],
        [0.484, 0.073, brass],
        [0.526, 0.049, bronze],
        [0.718, 0.045, gold],
        [0.78, 0.077, brass],
        [0.83, 0.041, bronze],
      ],
      12,
    );
    for (const s of sides) {
      const x = 0.489 * s,
        y = 0.368 + s * 0.033;
      tube(
        brass,
        0.027,
        [
          [0, 0.809, 0],
          [0.162 * s, 0.795 + 0.022 * s, 0],
          [0.361 * s, 0.83 + 0.035 * s, 0],
          [x, y + 0.448, 0],
        ],
        9,
      );
      tube(
        gold,
        0.013,
        [
          [0, 0.772, 0],
          [0.196 * s, 0.715 + 0.025 * s, 0],
          [0.358 * s, 0.812 + 0.037 * s, 0],
        ],
        7,
      );
      oval(gold, x, y + 0.46, 0, 0.047, 0.047, 0.047);
      for (let i = 0; i < 3; i++) {
        const a = (tau * i) / 3 - 0.46;
        tube(
          brass,
          0.009,
          [
            [x, y + 0.424, 0],
            [x + 0.19 * cos(a), y + 0.046, 0.19 * sin(a)],
          ],
          1,
          5,
        );
      }
      turn(
        x,
        y,
        0,
        [
          [-0.05, 0.041, bronze],
          [-0.004, 0.14, brass],
          [0.049, 0.207, gold],
          [0.072, 0.212, brass],
          [0.08, 0.187, gold],
          [0.094, 0.141, bronze],
        ],
        16,
      );
      if (s < 0) {
        for (let i = 0; i < 3; i++) {
          const u = x - 0.085 + i * 0.085;
          turn(
            u,
            y + 0.09,
            0,
            [
              [0, 0.04, peacock],
              [0.075 + i * 0.024, 0.039, jade],
              [0.095 + i * 0.024, 0.03, brass],
              [0.119 + i * 0.024, 0.033, gold],
            ],
            8,
          );
        }
      } else {
        for (let i = 0; i < 4; i++)
          oval(
            i % 2 ? pink : red,
            x + jitter(0.067),
            y + 0.116 + jitter(0.026),
            jitter(0.056),
            0.058,
            0.058,
            0.058,
            6,
          );
      }
    }
    // Enamel index on the balance spindle. The needle follows the beam.
    at(
      0,
      0.49,
      0.095,
      () => {
        dial(bronze, 0, 0, 0, 0.218, 0.106, 28);
        dial(gold, 0, 0, 0.054, 0.21, 0.025, 28);
        dial(ocean, 0, 0, 0.069, 0.18, 0.016, 28);
        arc(mint, 0, 0, 0.079, 0.147, 0.147, 0.009, 0.16, PI - 0.16, 12);
        for (let i = -2; i <= 2; i++)
          at(
            0,
            0,
            0,
            () => {
              rail(bone, 0, 0.135, 0.083, 0.014, i ? 0.041 : 0.068, 0.018);
            },
            0,
            0,
            i * 0.57,
          );
        at(0, 0, 0, () => diamond(coral, 0, 0.043, 0.096, 0.029, 0.118), 0, 0, 0.067);
        dial(brass, 0, 0, 0.091, 0.039, 0.039);
      },
      0,
      -0.36,
    );
    dial(mahogany, 0, 0.8, 0.064, 0.1);
    dial(gold, 0, 0.8, 0.086, 0.072);
    oval(red, 0, 0.8, 0.103, 0.046, 0.046, 0.043);
    diamond(brass, 0, 0.975, 0.053, 0.062, 0.107);
    stroke(brass, 0, 0.84, 0.062, 0, 0.139, 0.024);
  }
  function mortar(x, z) {
    turn(
      x,
      0.78,
      z,
      [
        [0, 0.166, ocean],
        [0.046, 0.178, jade],
        [0.08, 0.102, mint],
        [0.113, 0.155, peacock],
        [0.218, 0.224, jade],
        [0.257, 0.236, ice],
        [0.283, 0.209, bone],
        [0.293, 0.161, peacock],
      ],
      14,
    );
    tube(
      straw,
      0.045,
      [
        [x + 0.094, 1.265, z + 0.089],
        [x + 0.027, 1.075, z + 0.051],
      ],
      1,
      9,
    );
    oval(bone, x + 0.107, 1.276, z + 0.099, 0.067, 0.061, 0.063);
    for (let j = 0; j < 4; j++)
      oval(0x8ebd34, x + jitter(0.107), 1.075, z + jitter(0.089), 0.051, 0.043, 0.057, 6);
  }
  keel();
  at(8.5, 0.78, 5, scale);
  mortar(9.327, 5.162);
  finish("Brass-bound keel • prescription scales and pestle");

  function tonic(x, y, z, c, r, kind = "cure") {
    const top = mix(c, milk, 0.31);
    const boost = kind === "X",
      spray = kind === "spray";
    at(
      x,
      y,
      z,
      () => {
        const neck = boost ? 0.88 : 0.51;
        turn(
          0,
          0,
          0,
          [
            [0, 0.826, ink],
            [0.17, 0.993, c, 0.67],
            [0.42, 1, c],
            [1.486, 1, c],
            [1.83, 0.94, top],
            [2.02, neck, c],
            [2.29, neck, top],
            [2.33, neck + 0.112, bronze],
            [2.51, neck + 0.105, brass],
            [2.58, neck, gold],
          ],
          9,
        );
        if (spray) {
          slab(bone, 0, 2.717, 0, 1.24, 0.399, 0.67, 0.15);
          rail(coral, -0.474, 2.884, 0, 0.568, 0.248, 0.735);
          stroke(milk, 0.37, 2.58, 0.19, 0.294, -0.38, 0.19, 0.21);
        }
        if (boost) {
          for (const s of sides) stroke(milk, s * 0.51, 0.467, 1, -s * 1.02, 1.048, 0.283, 0.12);
        } else {
          // Wrap each paper label around the front facets of the glass.
          for (let i = 0; i <= 4; i++) {
            const a = (2 - i) * 0.36,
              u = sin(a),
              v = cos(a);
            const j = point(bone, u * 1.014, 0.495, v * 1.014, u, 0, v, 0.87);
            point(bone, u * 1.014, 1.424, v * 1.014, u, 0, v);
            if (i) quad(j - 2, j - 1, j + 1, j);
          }
          panel(c, 0, 0.96, 1.034, 0.65, 0.201);
          panel(c, 0, 0.96, 1.052, 0.187, 0.632);
        }
        panel(spark, 0.645, 1.61, 0.716, 0.146, 0.49);
        oval(spark, 0.399, 1.834, 0.766, 0.098, 0.104, 0.077, 5);
      },
      jitter(0.162),
      0,
      0,
      r,
    );
  }
  function ball(x, y, z, r, type) {
    slab([brass, red, ink][type], x, y + r, z, 1.6 * r, 1.95 * r, 1.6 * r, 0.18 * r);
  }
  function coil(x, y, z, r) {
    const line = [];
    for (let j = 0; j <= 42; j++) {
      const a = (j * PI) / 7,
        k = r * (0.782 + 0.035 * sin(a * 3));
      line.push([x + k * cos(a), y + r * (0.165 + 0.016 * j), z + k * sin(a)]);
    }
    tube(straw, 0.163 * r, line, 42);
    for (const s of sides) {
      slab(red, x + s * 0.761 * r, y + r * 0.463, z, r * 0.453, r * 0.906, r * 0.433, 0.03);
      patch(gold, x + s * 0.761 * r, y + r * 0.92, z, r * 0.283, r * 0.159);
    }
  }
  function mail(x, y, z, c, yaw) {
    at(
      x,
      y,
      z,
      () => {
        slab(c, 0, 0.015, 0, 0.374, 0.03, 0.269, 0.033);
        panel(bone, 0, 0.019, 0.136, 0.347, 0.016);
        at(
          0,
          0.034,
          0,
          () => {
            for (const s of sides) stroke(bone, s * 0.163, 0.107, 0, -s * 0.163, -0.138, 0.018, 0.009);
            dial(wine, 0, -0.021, 0.013, 0.04, 0.014, 8);
            panel(brass, 0.13, -0.075, 0.008, 0.05, 0.048);
          },
          0,
          -half,
        );
      },
      yaw,
    );
  }
  function blotter(x, medicine) {
    const c = medicine ? jade : red;
    slab(mahogany, x, 0.79, 5, 1.041, 0.02, 0.603, 0.092);
    slab(gold, x, 0.804, 5, 0.985, 0.014, 0.557, 0.077);
    slab(medicine ? peacock : wine, x, 0.815, 5, 0.945, 0.012, 0.52, 0.071);
    at(x, 0.826, 5, () => {
      disk(brass, 0, 0, 0, 0.196, 0.009, 20);
      disk(c, 0, 0.008, 0, 0.173, 0.009, 20);
      if (medicine) {
        patch(milk, 0, 0.016, 0, 0.083, 0.246);
        patch(milk, 0, 0.019, 0, 0.248, 0.082);
      } else {
        patch(bone, 0, 0.017, 0, 0.338, 0.042);
        disk(wine, 0, 0.02, 0, 0.089, 0.006);
        disk(milk, 0, 0.025, 0, 0.06, 0.006);
      }
      for (const s of sides) for (const t of sides) patch(gold, s * 0.397, 0.001, t * 0.187, 0.064, 0.016);
    });
  }
  function readingLamp(x, z) {
    turn(
      x,
      0.78,
      z,
      [
        [0, 0.222, bronze],
        [0.038, 0.23, gold],
        [0.073, 0.204, peacock],
        [0.116, 0.135, jade],
        [0.16, 0.084, brass],
        [0.27, 0.047, bronze],
        [0.487, 0.044, brass],
        [0.521, 0.093, gold],
        [0.568, 0.077, bronze],
        [0.644, 0.063, brass],
      ],
      12,
    );
    oval(light, x, 1.455, z, 0.183, 0.162, 0.18, 10);
    // Fluted custard glass shade with a scalloped copper valance.
    const m = 36;
    let prev;
    for (const [h, r, c] of [
      [0, 0.298, bronze],
      [0.027, 0.311, gold],
      [0.051, 0.302, light],
      [0.146, 0.264, 0xffdc69],
      [0.26, 0.15, light],
      [0.271, 0.141, bronze],
      [0.31, 0.066, brass],
    ]) {
      const a = positions.length / 3;
      for (let j = 0; j < m; j++) {
        const t = (tau * j) / m,
          k = r * (1 + 0.058 * cos(t * 12)),
          scallop = max(0, 0.096 - h);
        point(
          c,
          x + k * cos(t),
          1.409 + h + 0.277 * scallop * cos(t * 12),
          z + k * sin(t),
          cos(t),
          0.1 + h * 3,
          sin(t),
          0.95 + 0.19 * cos(t * 12),
        );
      }
      if (prev !== undefined) join(prev, a, m);
      prev = a;
    }
    lid(prev, m);
    oval(gold, x, 1.751, z, 0.057, 0.069, 0.057);
  }
  // Left clerk: balls, Escape Rope and cures. Right: potions, Repel and mail.
  // The X tonics are a display only. The ROM owns both live purchase lists.
  blotter(7, false);
  blotter(10, true);
  readingLamp(6, 6.89);
  readingLamp(11, 6.89);
  for (const s of sides) {
    const x = middle + s * 2.5;
    spray(x, 0.786, 7.19, 0.18, false);
    slab(mahogany, x, 0.814, 6, 0.623, 0.069, 0.704, 0.12);
    slab(brass, x, 0.855, 6, 0.587, 0.032, 0.674, 0.111);
    slab(ocean, x, 0.872, 6, 0.529, 0.031, 0.619, 0.087);
  }
  for (let i = 0; i < 3; i++) {
    ball(6, 0.783, 4.883 + i * 0.316, 0.145, i);
    tonic(5.857 + i * 0.141, 0.888, 5.851 + i * 0.147, [jade, red, lilac][i], 0.128);
  }
  coil(6.372, 0.782, 4.925, 0.232);
  turn(7.707, 0.782, 5, [
    [0, 0.158, plum],
    [0.035, 0.18, brass],
    [0.064, 0.152, peacock],
    [0.096, 0.147, gold],
    [0.157, 0.117, brass],
    [0.192, 0.058, gold],
    [0.213, 0.028, bronze],
  ]);
  oval(brass, 7.707, 1.024, 5, 0.042, 0.035, 0.042);
  for (let i = 0; i < 3; i++) {
    tonic(10.86 + i * 0.115, 0.78, 4.815 + i * 0.282, [lilac, 0xf04c67, sky][i], 0.135, "spray");
    tonic(10.86 + i * 0.14, 0.888, 5.835 + i * 0.156, [0x1fa6bc, coral, indigo][i], 0.133, "X");
  }
  mail(10.579, 0.78, 5.093, sky, -0.29);
  mail(10.582, 0.819, 5.064, 0x8098a8, 0.193);
  finish("Clerk stations • tonic bottles, mail and scalloped lamps");

  // Two low shop gondolas. Deep rounded toes, stepped shelves, enamel price
  // clips and the taller showcase set back from both end passages.
  function shelving(accent, deep) {
    slab(plum, 0, 0.092, 0, 1.686, 0.184, 2.68, 0.24);
    slab(maple, 0, 0.172, 0, 1.818, 0.106, 2.836, 0.276);
    slab(brass, 0, 0.228, 0, 1.825, 0.049, 2.839, 0.284);
    slab(deep, 0, 0.377, 0, 1.778, 0.271, 2.774, 0.276);
    for (const s of sides) {
      for (let i = -2; i <= 2; i++)
        at(
          0.892 * s,
          0.368,
          i * 0.451,
          () => {
            panel(accent, 0, 0, 0, 0.398, 0.19);
            diamond(gold, 0, 0, 0.008, 0.071, 0.058);
          },
          s * half,
        );
      for (let i = -1; i <= 1; i++)
        at(
          i * 0.414,
          0.376,
          s * 1.391,
          () => {
            panel(accent, 0, 0, 0, 0.358, 0.182);
            rail(brass, 0, 0.002, 0.027, 0.13, 0.058, 0.064);
          },
          s < 0 ? PI : 0,
        );
    }
    for (const [z, y, d, w] of [
      [0, 0.593, 2.875, 1.914],
      [-0.034, 0.884, 1.812, 1.824],
      [-0.071, 1.158, 0.912, 1.731],
    ]) {
      if (y > 0.6) slab(cherry, 0, y - 0.188, z, w - 0.08, 0.375, d - 0.086, 0.197);
      slab(mahogany, 0, y - 0.078, z, w, 0.102, d, 0.212);
      slab(brass, 0, y - 0.043, z, w - 0.025, 0.034, d - 0.024, 0.208);
      slab(oak, 0, y - 0.022, z, w - 0.049, 0.044, d - 0.053, 0.186);
      slab(mix(deep, ink, 0.45), 0, y + 0.005, z, w - 0.177, 0.01, d - 0.172, 0.142);
      for (const dx of [-0.47, 0.47]) {
        rail(bronze, dx, y - 0.072, z + d / 2, 0.239, 0.106, 0.04);
        panel(bone, dx, y - 0.067, z + d / 2 + 0.026, 0.194, 0.069);
        for (const s of sides) panel(mahogany, dx + s * 0.039, y - 0.067, z + d / 2 + 0.032, 0.037, 0.025);
      }
    }
    for (const s of sides) {
      const z = s * 1.381;
      for (const dx of [-0.73, 0.73]) {
        disk(bronze, dx, 0.677, z, 0.027, 0.213, 7);
        oval(gold, dx, 0.795, z, 0.044, 0.048, 0.044, 6);
      }
      tube(
        brass,
        0.014,
        [
          [-0.73, 0.738, z],
          [0.73, 0.738, z],
        ],
        1,
        6,
      );
    }
  }
  function satchel(x, y, z, c, strap, size, yaw, firstAid = false) {
    at(
      x,
      y,
      z,
      () => {
        const handle = firstAid ? -0.136 : 0;
        tube(
          strap,
          0.036,
          [
            [-0.138, 0.411, handle],
            [-0.124, 0.549, handle],
            [0, 0.588, handle],
            [0.124, 0.549, handle],
            [0.138, 0.411, handle],
          ],
          9,
        );
        slab(mahogany, 0, 0.076, 0, 0.694, 0.152, 0.441, 0.112);
        slab(c, 0, 0.254, 0, 0.716, 0.414, 0.444, 0.121);
        slab(strap, 0, 0.305, 0, 0.761, 0.13, 0.479, 0.13);
        slab(c, 0, 0.374, 0, 0.747, 0.194, 0.493, 0.119);
        for (const s of sides) {
          slab(strap, s * 0.239, 0.254, 0, 0.073, 0.471, 0.522, 0.03);
          if (!firstAid) slab(c, s * 0.394, 0.207, 0.012, 0.14, 0.254, 0.311, 0.062);
          rail(brass, s * 0.239, 0.218, 0.268, 0.109, 0.102, 0.033);
          panel(mahogany, s * 0.239, 0.219, 0.289, 0.066, 0.046);
          panel(gold, s * 0.239, 0.232, 0.294, 0.018, 0.052);
        }
        if (firstAid) {
          dial(bone, 0, 0.242, 0.264, 0.147, 0.023);
          panel(red, 0, 0.243, 0.28, 0.202, 0.067);
          panel(red, 0, 0.243, 0.284, 0.066, 0.201);
          patch(milk, 0, 0.482, 0.016, 0.244, 0.074);
          patch(milk, 0, 0.486, 0.016, 0.076, 0.246);
        } else {
          slab(strap, 0, 0.142, 0.226, 0.328, 0.208, 0.126, 0.06);
          rail(gold, 0, 0.218, 0.296, 0.072, 0.044, 0.017);
          // Rolled canvas bed blanket secured to the pack.
          at(
            0,
            0.537,
            -0.135,
            () => {
              disk(mint, 0, 0, 0, 0.125, 0.93, 12);
              for (const s of sides) {
                disk(peacock, 0, 0.281 * s, 0, 0.142, 0.059);
                disk(bone, 0, 0.471 * s, 0, 0.094, 0.025);
              }
            },
            0,
            0,
            -half,
          );
        }
      },
      yaw,
      0,
      0,
      size,
    );
  }
  function chartCase(x, y, z) {
    turn(
      x,
      y,
      z,
      [
        [0, 0.146, mahogany],
        [0.048, 0.169, brass],
        [0.079, 0.163, bronze],
        [0.312, 0.17, cherry],
        [0.33, 0.186, gold],
        [0.366, 0.176, bronze],
      ],
      12,
    );
    for (let i = 0; i < 3; i++)
      at(
        x + jitter(0.042),
        y + 0.337,
        z + (i - 1) * 0.065,
        () => {
          const h = 0.342 + jitter(0.076);
          disk(bone, 0, h / 2, 0, 0.063, h, 8);
          disk(oak, 0, h + 0.006, 0, 0.043, 0.012, 8);
          disk(i === 1 ? jade : red, 0, 0.112, 0, 0.071, 0.049, 8);
        },
        0,
        (i - 1) * 0.28,
        (i - 1) * 0.347,
      );
  }
  function alembic() {
    // Copper bath, blue-green retort and a coiled condenser over a receiver.
    turn(
      -0.33,
      0,
      0,
      [
        [0, 0.269, mahogany],
        [0.057, 0.301, brass],
        [0.074, 0.304, mahogany],
        [0.15, 0.305, maple],
        [0.169, 0.304, bronze],
        [0.202, 0.312, gold],
        [0.251, 0.276, peacock],
        [0.39, 0.265, jade],
        [0.52, 0.168, mint],
        [0.59, 0.081, ice],
        [0.732, 0.068, 0x80cdd4],
        [0.763, 0.105, bronze],
        [0.815, 0.091, gold],
      ],
      16,
    );
    // Hammered copper jacket and a folded lip around the retort.
    for (let i = 0; i < 12; i++)
      at(
        -0.33,
        0,
        0,
        () => {
          oval(gold, 0, 0.115, 0.302, 0.03, 0.034, 0.017, 6);
        },
        (tau * i) / 12,
      );
    oval(spark, -0.232, 0.46, 0.216, 0.038, 0.062, 0.023);
    oval(ice, -0.398, 0.34, 0.271, 0.018, 0.025, 0.014);
    turn(
      0.381,
      0,
      0.12,
      [
        [0, 0.14, ocean],
        [0.092, 0.158, sky],
        [0.213, 0.079, ice],
        [0.295, 0.057, mint],
        [0.323, 0.086, gold],
      ],
      10,
    );
    tube(
      brass,
      0.036,
      [
        [-0.33, 0.81, 0],
        [-0.293, 0.914, 0],
        [-0.158, 0.929, 0.013],
        [0.114, 0.819, 0.037],
        [0.369, 0.758, 0.114],
        [0.381, 0.68, 0.12],
      ],
      12,
    );
    const loop = [];
    for (let i = 0; i <= 30; i++) {
      const t = (i * PI) / 6,
        r = 0.156 * sin((i * PI) / 30) ** 0.42;
      loop.push([0.381 + r * cos(t), 0.687 - 0.0127 * i, 0.12 + r * sin(t)]);
    }
    tube(bronze, 0.024, loop, 36);
    for (const s of sides) {
      disk(brass, -0.33 + s * 0.333, 0.164, 0, 0.018, 0.328, 6);
      oval(gold, -0.33 + s * 0.333, 0.34, 0, 0.044, 0.047, 0.044, 6);
    }
  }
  at(2.5, 0, 5, () => {
    shelving(red, wine);
    satchel(-0.294, 1.17, -0.068, 0xb95729, plum, 1.055, -0.19);
    chartCase(0.565, 1.17, -0.176);
    coil(0.301, 1.17, 0.125, 0.211);
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * 0.481;
      coil(x, 0.895, 0.598, 0.209);
      if (i !== 1) coil(x, 1.044, 0.598, 0.194);
      satchel(x, 0.605, -1.099, [peacock, red, cherry][i], bronze, 0.49, 0.079);
      for (let j = 0; j < 2; j++) ball(x + (j - 0.5) * 0.226, 0.605, 1.117, 0.111, i);
      for (let j = 0; j < 2; j++) {
        const y = 0.894 + j * 0.052;
        mail(x, y, -0.742, j === 0 ? sky : bone, jitter(0.14));
      }
    }
    spray(0.749, 0.61, 1.04, 0.188, false);
  });
  finish("West shelf • camp packs, rope, maps and ball cases");
  at(14.5, 0, 5, () => {
    shelving(jade, peacock);
    at(0, 1.168, -0.146, alembic);
    spray(0.679, 1.18, -0.126, 0.214, false);
    for (let i = 0; i < 5; i++) {
      tonic((i - 2) * 0.302, 0.894, 0.586, [red, indigo, 0x149c86, 0xfa7a24, 0x3a8bce][i], 0.136, "X");
      tonic((i - 2) * 0.306, 0.894, -0.713, [lilac, red, red, pink, jade][i], 0.137, "spray");
    }
    for (let i = 0; i < 6; i++) tonic((i - 2.5) * 0.253, 0.605, -1.108, i < 3 ? jade : 0x7e56bb, 0.113);
    satchel(0, 0.606, 1.113, red, wine, 0.902, 0.023, true);
    for (const s of sides)
      for (let j = 0; j < 2; j++)
        tonic((0.436 + j * 0.226) * s, 0.605, 1.085, s > 0 ? lilac : 0x1a8fba, 0.102);
  });
  finish("East shelf • apothecary still, X tonics and field medicine");
}
