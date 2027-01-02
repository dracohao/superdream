// Mauville City • Game Corner
export const indoor = true;
export const name = "Mauville City · Game Corner";
// Fallback costumes. The three Beauty events run Coins, Dolls and TMs respectively.
export const actors = {
  1: 7,
  2: 8,
  3: 4,
  4: 4,
  5: 1,
  6: 2,
  7: 8,
  8: 8,
  9: 4,
  10: 2,
  11: 3,
  12: 4,
};

export default function gameCorner({ T, root, map, random }) {
  const { PI, sin, cos, abs, min, max, floor, hypot, exp } = Math;
  const tau = PI * 2,
    half = PI / 2,
    both = [-1, 1],
    sq = (x) => x * x;
  const middle = (map.width - 1) / 2,
    south = map.height - 0.5;
  const door = (map.warps[0].x + map.warps[1].x) / 2;
  const ink = 0x1d1a36,
    plum = 0x46203d,
    grape = 0x682659,
    wine = 0x92223e;
  const rose = 0xf33960,
    coral = 0xff6650,
    peach = 0xffaa78,
    orange = 0xff862a;
  const bronze = 0x994226,
    brass = 0xd57526,
    gold = 0xffb62b,
    honey = 0xffda75;
  const cream = 0xffebbd,
    pearl = 0xfff9e5,
    oak = 0xb65431,
    wood = 0x77323a;
  const navy = 0x173451,
    petrol = 0x18516a,
    teal = 0x12747d,
    jade = 0x14aaa1;
  const mint = 0x69e7c4,
    sky = 0x47c9ee,
    blue = 0x2553bc,
    violet = 0x8945bc;
  const silver = 0xb7d6df,
    steel = 0x506791;
  const tint = (c, k) => new T.Color(c).multiplyScalar(k);
  const mix = (c, d, t) => new T.Color(c).lerp(new T.Color(d), t);
  const lemon = tint(0xffdd65, 1.95),
    ice = tint(0x66ffea, 1.84),
    pink = tint(0xff517d, 2);
  const bulb = tint(0xfff4b5, 2.15);

  // Work in local frames. XY faces the aisle, XZ is the counter or floor.
  // Pack the relief, trim and lights together for each section of the room.
  let pos = [],
    normals = [],
    colors = [],
    indices = [],
    frame = new T.Matrix4();
  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.68 });
  const p = new T.Vector3(),
    n = new T.Vector3(),
    paint = new T.Color();
  function at(x, y, z, draw, yaw = 0, pitch = 0, roll = 0, size = 1) {
    const parent = frame;
    frame = new T.Matrix4()
      .makeRotationFromEuler(new T.Euler(pitch, yaw, roll, "YXZ"))
      .scale(p.setScalar(size))
      .setPosition(x, y, z)
      .premultiply(parent);
    draw();
    frame = parent;
  }
  function point(c, x, y, z, nx, ny, nz, k = 1) {
    p.set(x, y, z).applyMatrix4(frame);
    n.set(nx, ny, nz).transformDirection(frame);
    paint.set(c);
    if (c === brass || c === gold || c === silver || c === honey)
      k *= 0.9 + 0.45 * max(0, cos(8 * n.x + 3 * n.z - 1.6 * n.y)) ** 6;
    k *= (0.94 + 0.09 * n.y + 0.04 * n.z) * (1 - 0.26 * exp(-6 * max(0, p.y)));
    colors.push(
      min(2.53, paint.r * k),
      min(2.53, paint.g * (0.96 * k + 0.04)),
      min(2.53, paint.b * (0.84 * k + 0.16)),
    );
    normals.push(n.x, n.y, n.z);
    return pos.push(p.x, p.y, p.z) / 3 - 1;
  }
  function finish(label, ground = false) {
    const g = new T.BufferGeometry();
    for (const [key, a] of Object.entries({ position: pos, normal: normals, color: colors }))
      g.setAttribute(key, new T.Float32BufferAttribute(a, 3));
    g.setIndex(indices);
    const m = new T.Mesh(g, material);
    m.name = label;
    m.castShadow = !ground;
    m.receiveShadow = true;
    if (ground) m.userData.fieldMaterial = 6;
    root.add(m);
    pos = [];
    normals = [];
    colors = [];
    indices = [];
  }
  const quad = (a, b, c, d) => indices.push(a, b, c, a, c, d);
  function join(a, b, count) {
    for (let i = 0; i < count; i++) {
      const j = (i + 1) % count;
      quad(a + i, a + j, b + j, b + i);
    }
  }
  function cap(a, count, up) {
    for (let i = 1; i < count - 1; i++) indices.push(a, a + i + (up ? 0 : 1), a + i + (up ? 1 : 0));
  }

  // Sweep a rounded footprint through [height, width, depth, radius, light,
  // fore/aft shift, vertical normal]. Small variations make rolled metal edges.
  function mould(c, x, y, z, rows, steps = 3) {
    const count = steps * 4;
    for (let j = 0; j < rows.length; j++) {
      const [dy, w, d, r, k = 1, dz = 0, tilt = 0] = rows[j],
        a = pos.length / 3;
      for (let i = 0; i < count; i++) {
        const corner = floor(i / steps),
          t = (corner + (i % steps) / (steps - 1)) * half;
        const u = sin(t),
          v = cos(t),
          side = abs(tilt) === 1 ? 0 : 1;
        point(
          c,
          x + (corner < 2 ? 1 : -1) * (w * 0.5 - r) + r * u,
          y + dy,
          z + (corner === 0 || corner === 3 ? 1 : -1) * (d * 0.5 - r) + r * v + dz,
          side * u,
          tilt,
          side * v,
          k,
        );
      }
      if (j) join(a - count, a, count);
      if ((!j || j === rows.length - 1) && abs(tilt) === 1) cap(a, count, j > 0);
    }
  }
  function slab(c, x, y, z, w, h, d, r = 0.04) {
    r = min(r, w * 0.48, d * 0.48);
    const b = min(h * 0.32, r * 0.49),
      t = h * 0.5;
    mould(
      c,
      x,
      y,
      z,
      [
        [-t, w - 2 * b, d - 2 * b, r - b, 0.72, 0, -1],
        [b - t, w, d, r, 0.81],
        [t - b, w, d, r, 1.06],
        [t, w - 2 * b, d - 2 * b, r - b, 1, 0, 1],
      ],
      r > 0.17 ? 5 : r > 0.068 ? 3 : 2,
    );
  }
  const panel = (c, x, y, z, w, h, d, r) => at(x, y, z, () => slab(c, 0, 0, 0, w, d, h, r), 0, half);

  // Turned profiles. Optional rows with the same height form ledges or a lip.
  function turn(c, x, y, z, rows, count = 12) {
    for (let j = 0; j < rows.length; j++) {
      const [dy, r, k = 1] = rows[j],
        a = pos.length / 3;
      const lower = rows[max(0, j - 1)],
        upper = rows[min(rows.length - 1, j + 1)];
      const h = upper[0] - lower[0],
        slope = lower[1] - upper[1];
      for (let i = 0; i < count; i++) {
        const t = (tau * i) / count,
          u = sin(t),
          v = cos(t);
        point(c, x + r * u, y + dy, z + r * v, h * u, slope, h * v, k);
      }
      if (j) join(a - count, a, count);
    }
    for (const j of [0, rows.length - 1]) {
      const [dy, r, k = 1] = rows[j],
        a = pos.length / 3;
      for (let i = 0; i < count; i++)
        point(c, x + r * sin((tau * i) / count), y + dy, z + r * cos((tau * i) / count), 0, j ? 1 : -1, 0, k);
      cap(a, count, j > 0);
    }
  }
  const disk = (c, x, y, z, r, h, count) =>
    turn(
      c,
      x,
      y,
      z,
      [
        [-h / 2, r, 0.7],
        [h / 2, r],
      ],
      count,
    );
  const button = (c, x, y, z, r, h = 0.03, count = 12) =>
    at(x, y, z, () => disk(c, 0, 0, 0, r, h, count), 0, half);
  function oval(c, x, y, z, w, h = w, d = w, sides = 8, rows = 4) {
    const a = point(c, x, y - h, z, 0, -1, 0, 0.62);
    for (let j = 1; j < rows; j++) {
      const b = (PI * j) / rows - half;
      for (let i = 0; i < sides; i++) {
        const u = sin((tau * i) / sides) * cos(b),
          v = cos((tau * i) / sides) * cos(b);
        point(c, x + w * u, y + h * sin(b), z + d * v, u / w, sin(b) / h, v / d, 0.96 + 0.18 * sin(b));
      }
      if (j > 1) join(pos.length / 3 - 2 * sides, pos.length / 3 - sides, sides);
    }
    const end = point(c, x, y + h, z, 0, 1, 0, 1.15);
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides;
      indices.push(a, a + 1 + j, a + 1 + i, end, end - sides + i, end - sides + j);
    }
  }
  function pipe(c, r, path, sides = 6) {
    const curve = new T.CatmullRomCurve3(path.map((a) => new T.Vector3(...a)));
    const last = path.length - 1,
      { normals, binormals } = curve.computeFrenetFrames(last, false);
    const axis = new T.Vector3();
    for (let j = 0; j <= last; j++) {
      const [x, y, z] = path[j],
        a = pos.length / 3;
      for (let i = 0; i < sides; i++) {
        axis
          .copy(normals[j])
          .multiplyScalar(cos((tau * i) / sides))
          .addScaledVector(binormals[j], sin((tau * i) / sides));
        point(c, x + r * axis.x, y + r * axis.y, z + r * axis.z, axis.x, axis.y, axis.z);
      }
      if (j) join(a - sides, a, sides);
    }
  }
  // Enamel and luminous inserts. All contour coordinates here are on XY.
  function inlay(c, z, path, k = 1) {
    const a = pos.length / 3;
    const outline = path.map(([x, y]) => new T.Vector2(x, y));
    for (const [x, y] of path) point(c, x, y, z, 0, 0, 1, k);
    for (const [i, j, l] of T.ShapeUtils.triangulateShape(outline, [])) indices.push(a + i, a + j, a + l);
  }
  const rect = (c, x, y, z, w, h) =>
    inlay(c, z, [
      [x - w / 2, y - h / 2],
      [x + w / 2, y - h / 2],
      [x + w / 2, y + h / 2],
      [x - w / 2, y + h / 2],
    ]);
  function arc(c, x, y, z, r, w, start = 0, end = tau, steps = 32) {
    for (let i = 0; i <= steps; i++) {
      const t = start + ((end - start) * i) / steps;
      const a = point(c, x + (r - w / 2) * cos(t), y + (r - w / 2) * sin(t), z, 0, 0, 1);
      point(c, x + (r + w / 2) * cos(t), y + (r + w / 2) * sin(t), z, 0, 0, 1);
      if (i) quad(a - 2, a - 1, a + 1, a);
    }
  }
  function star(c, x, y, z, r, count = 4) {
    const a = point(c, x, y, z + 0.075 * r, 0, 0, 1, 1.26);
    for (let i = 0; i < 2 * count; i++) {
      const t = (-PI * i) / count,
        f = i % 2 ? (count === 4 ? 0.295 : 0.49) : 1;
      point(
        c,
        x + r * f * sin(t),
        y + r * f * cos(t),
        z,
        0.3 * sin(t),
        0.3 * cos(t),
        1,
        0.93 + 0.22 * cos(t),
      );
      indices.push(a, a + 1 + i, a + 1 + ((i + 1) % (2 * count)));
    }
  }
  function bolt(c, x, y, z, r) {
    inlay(
      c,
      z,
      [
        [-0.07, 1],
        [0.64, 1],
        [0.12, 0.21],
        [0.59, 0.21],
        [-0.51, -1],
        [-0.2, -0.13],
        [-0.64, -0.13],
      ].map(([u, v]) => [x + u * r, y + v * r]),
    );
  }
  function token(x, y, z, r, count = 1, c = gold) {
    const h = r * 0.33 * count;
    disk(c, x, y + h / 2, z, r, h, 10);
    for (let i = 1; i < count; i++)
      disk(c === gold ? brass : ink, x, y + i * r * 0.33, z, r * 1.012, 0.005, 10);
    disk(c === gold ? honey : cream, x, y + h + 0.003, z, r * 0.69, 0.008, 10);
  }
  function tray(x, y, z, w, d, count) {
    slab(brass, x, y + 0.028, z, w, 0.056, d, 0.069);
    slab(cream, x, y + 0.052, z, w - 0.02, 0.029, d - 0.025, 0.058);
    slab(ink, x, y + 0.067, z, w - 0.069, 0.012, d - 0.068, 0.042);
    for (let i = 0; i < count; i++)
      token(
        x + (i - (count - 1) / 2) * 0.093,
        y + 0.073,
        z + (random() - 0.5) * 0.048,
        0.048,
        1 + floor(random() * 2),
      );
  }

  // Extra samples only on the two broad surfaces that receive small props.
  // Their vertex colours carry the soft contact shadows through the exporter.
  function surface(c, x, y, z, w, d, r) {
    const nx = Math.ceil(w * 13),
      nz = Math.ceil(d * 13);
    for (let j = 0; j <= nz; j++) {
      const v = d * (j / nz - 0.5);
      const width = w / 2 - r + Math.sqrt(max(0, r * r - sq(max(0, abs(v) - d / 2 + r))));
      for (let i = 0; i <= nx; i++) {
        const u = width * ((2 * i) / nx - 1);
        const edge = min(width - abs(u), d / 2 - abs(v));
        const light =
          0.995 + 0.056 * cos(6 * u - 4 * v) + 0.026 * sin(13 * u) * cos(v * 8) - 0.29 * exp(-12 * edge);
        const a = point(c, x + u, y, z + v, 0, 1, 0, light);
        if (i && j) quad(a - nx - 2, a - 1, a, a - nx - 1);
      }
    }
  }

  // The row ends, stool marks and interaction faces follow the metatiles.
  const banks = [],
    tables = [];
  for (let z = 0; z < map.height; z++)
    for (let x = 0; x < map.width; x++) {
      if (map.tile(x, z) === 0x234) banks.push([x + 0.5, z - 1.5]);
      if (map.tile(x, z) === 0x222) tables.push([x + 0.5, z + 1]);
    }
  const lamps = [pink, ice, lemon, tint(0x78acff, 2), tint(0xff9754, 2), tint(0xef81ff, 2)];
  const lampFor = (bank, s, j) => {
    const i = bank * 8 + (s > 0 ? 4 : 0) + j;
    return mix(lamps[i % 6], lamps[(i + 1) % 6], floor(i / 6) * 0.235);
  };
  const contacts = [
    [0.5, 2, 0.93, 0.43],
    [2, 2, 0.27, 0.27],
    [6, 2, 1.25, 0.28],
    [19.5, 2, 1.91, 0.39],
    [21, 4, 0.28, 0.28],
    [12, 3, 3.39, 0.42],
    [9, 2, 0.38, 0.52],
    [15, 2, 0.38, 0.52],
    ...banks.map(([x, z]) => [x, z, 0.92, 1.9]),
    ...tables.map(([x, z]) => [x, z, 0.91, 1.38]),
  ];
  function carpet(x, z) {
    const edge = min(x + 0.5, map.width - 0.5 - x, south - z, z - 1.33);
    const grain =
      sin(x * 4 + sin(z * 3)) * cos(3 * z - x) +
      0.28 * sin(x * 13 + sin(z * 7)) * sin(9 * z) +
      random() -
      0.5;
    const dye = 0.44 + 0.15 * cos(x * 0.95 + z * 0.47) + 0.17 * sin(z * 1.46) + 0.085 * grain;
    const col = mix(0x941943, 0xff594c, dye);
    let distance = max(0, edge);
    for (const [u, v, w, d] of contacts)
      distance = min(distance, hypot(max(0, abs(x - u) - w), max(0, abs(z - v) - d)));
    const occlusion = 0.6 * exp(-4 * distance) + 0.29 * exp(-1.42 * distance);
    col.multiplyScalar(1.11 - occlusion + 0.042 * grain);
    col.b += 0.014;
    col.r += 0.16 * exp(-0.45 * sq(x - door) - 0.15 * sq(z - 6));
    // Bleed from the foot rails and coin lamps, strongest at the edges.
    banks.forEach(([u, v], b) => {
      const dx = abs(x - u) - 1,
        j = max(0, min(3, Math.round(z - v + 1.5)));
      col.add(tint(lampFor(b, x < u ? -1 : 1, j), 0.29 * exp(-7 * sq(dx) - 3 * sq(z - v + 1.5 - j))));
    });
    for (const [u, v] of tables)
      col.add(tint(lemon, 0.14 * exp(-6 * sq(abs(x - u) - 0.99) - 0.94 * sq(z - v))));
    return col;
  }
  function layCarpet() {
    slab(ink, middle, -0.32, 5, map.width + 0.46, 0.48, map.height + 0.4, 0.36);
    slab(brass, middle, -0.19, 5, map.width + 0.35, 0.145, map.height + 0.29, 0.29);
    slab(wood, middle, -0.104, 5, map.width + 0.22, 0.16, map.height + 0.23, 0.18);
    finish("Lacquered cutaway foundation");
    const nx = map.width * 6,
      nz = map.height * 6;
    for (let j = 0; j <= nz; j++)
      for (let i = 0; i <= nx; i++) {
        const x = i / 6 - 0.5,
          z = j / 6 - 0.5,
          a = point(carpet(x, z), x, 0, z, 0, 1, 0, 1.23);
        if (i && j) {
          if ((i + j) % 2) quad(a - nx - 2, a - 1, a, a - nx - 1);
          else quad(a - 1, a, a - nx - 1, a - nx - 2);
        }
      }
    // Tonal jacquard. Tiny paired sparks disappear into the pile under furniture.
    at(
      0,
      0.004,
      0,
      () => {
        for (let j = 0; j < 14; j++)
          for (let i = 0; i < 27; i++) {
            const z = 1.98 + 0.605 * j,
              x = 0.02 + 0.804 * i + 0.402 * (j % 2);
            if (x > 21.22 || hypot(x - door, z - 7.13) < 1.98 || (abs(x - door) < 1.1 && z > 9.45)) continue;
            if (contacts.some(([u, v, w, d]) => abs(x - u) < w + 0.12 && abs(z - v) < d + 0.12)) continue;
            const dye = carpet(x, z),
              r = 0.044 + random() * 0.032;
            star(mix(dye, peach, 0.28), x, -z, 0, r);
            if ((j + 2 * i) % 5 === 1) star(mix(dye, honey, 0.42), x + 0.105, -z + 0.094, 0, 0.034);
          }
        for (const s of both) {
          const x = middle + s * (map.width / 2 - 0.18);
          rect(brass, x, -6, 0.003, 0.047, 8.74);
          rect(0xf68a57, x - 0.09 * s, -6, 0.003, 0.02, 8.64);
          const end = door + s * 1.08;
          rect(brass, (x + end) / 2, -south + 0.15, 0.003, abs(x - end), 0.049);
          rect(0xf68a57, (x + end) / 2, -south + 0.246, 0.003, abs(x - end), 0.023);
        }
      },
      0,
      -half,
    );
    at(
      door,
      0.007,
      7.13,
      () => {
        // Gilt-thread compass in the centre aisle.
        for (const [r, w, c] of [
          [1.78, 0.033, 0xed8554],
          [1.7, 0.066, wine],
          [1.58, 0.026, peach],
          [1.11, 0.056, 0xe97949],
        ])
          arc(c, 0, 0, 0, r, w, 0, tau, 72);
        for (let i = 0; i < 24; i++) {
          const a = (i * tau) / 24;
          star(i % 3 ? honey : peach, 1.365 * sin(a), 1.365 * cos(a), 0, i % 3 ? 0.053 : 0.137);
        }
        arc(0xffa362, 0, 0, 0, 0.81, 0.111);
        for (const s of both) {
          rect(0xffa362, s * 0.577, 0, 0, 0.404, 0.112);
          star(honey, s * 0.51, 0.31 * s, 0, 0.092);
          for (let i = 0; i < 3; i++) {
            const u = s * (1.83 - 0.04 * i),
              h = 0.26 - i * 0.18;
            inlay(0xf7a75a, 0, [
              [u, h],
              [u + s * (0.47 - 0.11 * i), h + 0.04],
              [u + s * (0.34 - 0.094 * i), h - 0.1],
              [u, h - 0.1],
            ]);
          }
        }
        arc(honey, 0, 0, 0, 0.36, 0.084);
        bolt(honey, 0, 0, 0.003, 0.255);
      },
      0,
      -half,
    );
    // The blue seats on 226/227 are traversable. Recess the pads flush
    // in brass foot rings so actors can walk the full length of both rows.
    for (const [x, z] of banks)
      for (const s of both)
        for (let j = 0; j < 4; j++) {
          const u = x + s * 1.43,
            v = z - 1.5 + j;
          at(
            u,
            0.006,
            v,
            () => {
              for (const [r, w, c] of [
                [0.339, 0.051, wine],
                [0.295, 0.036, gold],
                [0.237, 0.081, navy],
              ])
                arc(c, 0, 0, 0, r, w, 0, tau, 20);
              const a = point(0x79c3ea, 0, 0, 0.007, 0, 0, 1);
              for (let i = 0; i < 20; i++) {
                const t = (tau * i) / 20;
                point(0x366ab0, 0.201 * cos(t), 0.201 * sin(t), 0.003, 0, 0, 1);
                indices.push(a, a + i + 1, a + ((i + 1) % 20) + 1);
              }
              inlay(silver, 0.011, [
                [-0.11, 0.06],
                [0, 0.004],
                [0.11, 0.06],
                [0, -0.069],
              ]);
            },
            0,
            -half,
            -s * half,
          );
        }
    at(
      door,
      0.008,
      south - 0.51,
      () => {
        for (const [w, h, z, c] of [
          [2.14, 1.04, 0, ink],
          [2.03, 0.99, 0.003, honey],
          [1.95, 0.91, 0.006, petrol],
          [1.84, 0.82, 0.009, 0x279abe],
        ])
          rect(c, 0, 0, z, w, h);
        for (const s of both)
          for (let i = 0; i < 2; i++) {
            const u = 0.5 * s,
              v = 0.233 - i * 0.24;
            inlay(i ? pearl : mint, 0.014, [
              [u - 0.22, v],
              [u, v - 0.117],
              [u + 0.22, v],
              [u + 0.22, v - 0.108],
              [u, v - 0.24],
              [u - 0.22, v - 0.108],
            ]);
          }
        for (const x of [-0.83, 0, 0.83]) star(honey, x, 0, 0.013, 0.075);
      },
      0,
      -half,
    );
    finish("Velvet carpet • woven compass, foot rings and double exit", true);
  }

  function seven(c, x, y, z, r) {
    inlay(
      c,
      z,
      [
        [-0.82, 1],
        [0.79, 1],
        [0.79, 0.53],
        [0.01, -1],
        [-0.62, -1],
        [0.12, 0.47],
        [-0.35, 0.47],
        [-0.35, 0.23],
        [-0.82, 0.23],
      ].map(([u, v]) => [x + u * r, y + v * r]),
    );
  }
  function symbol(id, x, y, z, r) {
    if (id < 2) {
      seven(id ? blue : 0xe72432, x, y, z, r);
      rect(id ? sky : coral, x - 0.02 * r, y + 0.79 * r, z + 0.002, 1.19 * r, 0.11 * r);
    } else if (id === 2) {
      bolt(bronze, x, y, z, r * 1.13);
      bolt(0xffbd00, x - r * 0.05, y + r * 0.06, z + 0.003, r);
    } else {
      inlay(teal, z, [
        [x - r * 0.56, y - r * 0.3],
        [x + r * 0.18, y + r],
        [x + r * 0.69, y - r * 0.3],
        [x + r * 0.42, y - r * 0.3],
        [x + r * 0.13, y + r * 0.45],
        [x - r * 0.34, y - r * 0.3],
      ]);
      for (const s of both) {
        oval(0xed1637, x + s * r * 0.47, y - r * 0.38, z + 0.005, r * 0.5, r * 0.51, r * 0.25, 7, 3);
        oval(pearl, x + s * r * 0.47 - 0.009, y - r * 0.25, z + 0.016, r * 0.104);
      }
    }
  }
  // Curved ceramic reels. The two foreshortened symbols roll out of sight
  // at the upper and lower lips of the window.
  function drum(x, id) {
    for (let i = -3; i <= 3; i++) {
      const t = (i * PI) / 10,
        k = 1.18 - 0.61 * sq(i / 3);
      const a = pos.length / 3;
      for (const s of both)
        point(pearl, x + s * 0.093, 0.26 * sin(t), 0.017 + 0.26 * (cos(t) - 0.55), 0, sin(t), cos(t), k);
      if (i > -3) quad(a - 2, a - 1, a + 1, a);
    }
    symbol(id, x, 0, 0.137, 0.077);
    for (const s of both)
      at(x, s * 0.161, 0.081, () => symbol((id + (s === 1 ? 2 : 1)) % 4, 0, 0, 0, 0.045), 0, -s * 0.67);
  }
  function cabinet(b, j, s) {
    const light = lampFor(b, s, j),
      shell = b ? 0xff963a : 0xffbf49;
    const first = (3 * j + b + (s > 0 ? 2 : 0)) % 4;
    // Concave kick panel, illuminated return, rolled projecting button ledge.
    slab(ink, 0, 0.076, 0.463, 0.922, 0.14, 0.854, 0.089);
    slab(light, 0, 0.145, 0.47, 0.884, 0.038, 0.792, 0.044);
    mould(plum, 0, 0, 0.437, [
      [0.147, 0.82, 0.742, 0.073, 0.54, 0, -1],
      [0.216, 0.887, 0.799, 0.083, 0.97],
      [0.536, 0.871, 0.74, 0.104, 0.77, -0.021],
      [0.64, 0.922, 0.86, 0.083, 1, 0.019, -0.61],
    ]);
    panel(brass, 0, 0.379, 0.812, 0.62, 0.237, 0.041, 0.055);
    panel(ink, 0, 0.383, 0.837, 0.543, 0.166, 0.022, 0.042);
    rect(light, 0, 0.419, 0.851, 0.379, 0.016);
    slab(gold, 0, 0.267, 0.866, 0.568, 0.062, 0.216, 0.045);
    slab(ink, 0, 0.298, 0.874, 0.49, 0.012, 0.148, 0.032);
    for (let k = 0; k < (j + first + b) % 4; k++) token(-0.107 + k * 0.106, 0.305, 0.908, 0.049, 1 + (k % 2));
    for (const u of both) {
      panel(shell, u * 0.382, 0.406, 0.808, 0.067, 0.377, 0.066);
      panel(light, u * 0.382, 0.411, 0.842, 0.024, 0.283, 0.017);
    }
    slab(brass, 0, 0.635, 0.5, 0.954, 0.128, 0.95, 0.085);
    slab(shell, 0, 0.697, 0.5, 0.945, 0.108, 0.954, 0.083);
    // Piano-black control deck with a rolled, bank-coloured wrist rest.
    const lacquer = b ? 0x205391 : 0xa32949;
    mould(lacquer, 0, 0, 0.832, [
      [0.686, 0.917, 0.296, 0.068, 0.62, 0, -1],
      [0.724, 0.923, 0.318, 0.071, 1],
      [0.765, 0.884, 0.29, 0.058, 1.32],
      [0.773, 0.854, 0.261, 0.045, 0.91, 0, 1],
    ]);
    slab(ink, 0, 0.768, 0.837, 0.83, 0.043, 0.227, 0.052);
    for (let k = -1; k < 2; k++) {
      const x = k * 0.154 - 0.016,
        r = k ? 0.057 : 0.075;
      disk(k ? steel : gold, x, 0.793, 0.864, r + 0.009, 0.027, 10);
      turn(
        k ? coral : light,
        x,
        0.805,
        0.864,
        [
          [0, r, 0.63],
          [0.026, r * 0.95, 1.12],
          [0.039, r * 0.72, 1.46],
        ],
        10,
      );
    }
    slab(silver, -0.299, 0.798, 0.855, 0.11, 0.041, 0.147, 0.016);
    slab(ink, -0.299, 0.819, 0.855, 0.026, 0.012, 0.104, 0.011);
    turn(
      brass,
      0.311,
      0.783,
      0.844,
      [
        [0, 0.076],
        [0.024, 0.069],
        [0.047, 0.039],
      ],
      8,
    );
    pipe(silver, 0.022, [
      [0.311, 0.812, 0.844],
      [0.349, 0.921, 0.911],
    ]);
    oval(0xdb1839, 0.349, 0.932, 0.911, 0.069);
    oval(cream, 0.327, 0.982, 0.948, 0.016);
    // The glass leans back into the common spine. Local +Z points out
    // towards the tile on which the player presses A.
    mould(shell, 0, 0, 0, [
      [0.746, 0.925, 0.685, 0.055, 0.75, 0.365, -1],
      [0.802, 0.936, 0.675, 0.059, 0.98, 0.36],
      [1.265, 0.923, 0.244, 0.052, 1.08, 0.147],
      [1.334, 0.863, 0.201, 0.044, 1.16, 0.139, 1],
    ]);
    at(
      0,
      1.019,
      0.495,
      () => {
        panel(brass, 0, 0, 0.014, 0.866, 0.668, 0.064, 0.082);
        panel(ink, 0, 0, 0.048, 0.811, 0.611, 0.044, 0.062);
        panel(light, 0, 0, 0.071, 0.695, 0.514, 0.024, 0.038);
        panel(ink, 0, 0, 0.085, 0.64, 0.472, 0.018, 0.028);
        const symbols = j === 3 && s > 0 ? [b, b, b] : [(first + 1) % 4, first, (first + 2) % 4];
        at(0, 0, 0.064, () => symbols.forEach((id, i) => drum((i - 1) * 0.207, id)));
        for (const u of both) {
          inlay(lemon, 0.095, [
            [u * 0.39, -0.067],
            [u * 0.321, 0],
            [u * 0.39, 0.067],
          ]);
        }
      },
      0,
      -0.752,
    );
    // A single arched enamel hood replaces the row of chase bulbs. The
    // brass reveal wraps down at the ends, leaving the reels brightest.
    mould(brass, 0, 0, 0.166, [
      [1.299, 0.848, 0.223, 0.069, 0.63, 0, -1],
      [1.338, 0.94, 0.294, 0.087],
      [1.377, 0.922, 0.291, 0.094, 1.29],
      [1.397, 0.86, 0.253, 0.082, 1, 0, 1],
    ]);
    mould(
      lacquer,
      0,
      0,
      0.166,
      [
        [1.378, 0.86, 0.252, 0.09, 0.72, 0, -1],
        [1.414, 0.824, 0.241, 0.103, 1.23],
        [1.455, 0.638, 0.199, 0.084, 1.46],
        [1.469, 0.407, 0.152, 0.071, 1.1, 0, 1],
      ],
      4,
    );
    slab(ink, 0, 1.467, 0.166, 0.406, 0.027, 0.149, 0.072);
    mould(
      light,
      0,
      0,
      0.166,
      [
        [1.476, 0.344, 0.083, 0.039, 0.46],
        [1.493, 0.298, 0.078, 0.037, 0.79],
        [1.5, 0.192, 0.044, 0.021, 1, 0, 1],
      ],
      3,
    );
  }
  function slotBank([x, z], b) {
    for (const s of both) for (let j = 0; j < 4; j++) at(x, 0, z + j - 1.5, () => cabinet(b, j, s), s * half);
    slab(wood, x, 0.736, z, 0.079, 1.43, 3.88, 0.032);
    slab(honey, x, 1.421, z, 0.108, 0.106, 3.86, 0.05);
    // South end caps echo the triplet of sevens over the street entrance.
    at(x, 0, z + 1.942, () => {
      panel(bronze, 0, 0.703, -0.045, 1.761, 1.146, 0.094, 0.193);
      panel(b ? navy : grape, 0, 0.706, 0.005, 1.689, 1.066, 0.041, 0.178);
      for (const s of both) {
        for (let j = 0; j < 3; j++) {
          const u = s * (0.621 + 0.049 * j);
          inlay(j === 1 ? lemon : gold, 0.029, [
            [u, 0.72 - j * 0.09],
            [s * 0.805, 0.83 - j * 0.108],
            [s * 0.761, 0.692 - j * 0.111],
            [u, 0.646 - j * 0.096],
          ]);
        }
        star(b ? ice : pink, s * 0.682, 0.967, 0.032, 0.096);
      }
      for (let j = -1; j <= 1; j++) {
        const u = j * 0.4,
          v = 0.702 + 0.076 * (1 - abs(j));
        panel(gold, u, v, 0.029, 0.39, 0.594, 0.024, 0.067);
        panel(pearl, u, v, 0.043, 0.337, 0.525, 0.017, 0.05);
        seven(b ? blue : 0xe52137, u, v, 0.054, 0.177);
      }
      for (let i = -4; i <= 4; i++) star(i % 2 ? bulb : b ? ice : pink, i * 0.127, 0.281, 0.031, 0.043);
      star(lemon, 0, 1.15, 0.036, 0.132);
    });
    finish(b ? "Sapphire • east reel bank" : "Ruby • west reel bank");
  }

  const bets = [gold, 0x5fdf9c, 0xff75a9];
  // Enamel cameos for the four wager columns, in the order used by Roulette.
  function cameo(id, x, y, z, r) {
    const col = [sky, blue, 0xf65f91, gold][id];
    if (id === 0) {
      oval(col, x, y + r * 0.79, z, r * 0.27, r * 0.67, r * 0.23);
      for (const s of both) oval(navy, x + s * r * 0.84, y, z, r * 0.34, r * 0.49, r * 0.3, 6, 3);
    }
    if (id === 1)
      for (const s of both) {
        oval(col, x + s * r * 0.736, y + r * 0.64, z, r * 0.46, r * 0.46, r * 0.32, 6, 3);
        oval(peach, x + s * r * 0.736, y + r * 0.64, z + r * 0.21, r * 0.29, r * 0.29, r * 0.24, 6, 3);
      }
    if (id === 2)
      for (const s of both)
        inlay(grape, z, [
          [x + s * r * 0.1, y + r * 0.33],
          [x + s * r * 1.05, y + r * 1.16],
          [x + s * r * 0.83, y - r * 0.16],
        ]);
    if (id === 3) oval(bronze, x, y + r * 0.84, z, r * 0.339, r * 0.38, r * 0.26, 6, 3);
    oval(col, x, y, z, r, r * 0.82, r * 0.43, 8, 4);
    if (id === 2) oval(cream, x, y - r * 0.244, z + r * 0.24, r * 0.72, r * 0.52, r * 0.25, 8, 3);
    for (const s of both)
      oval(ink, x + s * r * 0.38, y + 0.029 * r, z + r * 0.393, r * 0.123, r * 0.192, r * 0.087, 5, 3);
  }
  function wheel(b) {
    turn(
      wood,
      0,
      0,
      0,
      [
        [0, 0.67, 0.55],
        [0.046, 0.747],
        [0.106, 0.739],
        [0.133, 0.68],
      ],
      48,
    );
    // Spun brass bowl with a raised outer lip and a sloping inner track.
    turn(
      gold,
      0,
      0,
      0,
      [
        [0.107, 0.721, 0.62],
        [0.142, 0.741, 1.21],
        [0.181, 0.728, 1.44],
        [0.196, 0.698, 1.09],
        [0.185, 0.677, 0.71],
        [0.153, 0.652, 0.64],
      ],
      48,
    );
    disk(ink, 0, 0.155, 0, 0.661, 0.021, 48);
    at(
      0,
      0.168,
      0,
      () => {
        const order = [6, 12, 18, 9, 11, 17, 8, 14, 16, 7, 13, 19];
        for (let i = 0; i < 60; i++) {
          const t = (-i * tau) / 60,
            r = i % 5 ? 0.631 : 0.617;
          at(
            r * sin(t),
            r * cos(t),
            0,
            () => rect(i % 5 ? gold : pearl, 0, 0, 0, 0.012, i % 5 ? 0.028 : 0.056),
            0,
            0,
            -t,
          );
        }
        for (let j = 0; j < 12; j++) {
          const cell = order[j],
            t = half - (j * PI) / 6;
          const color = bets[floor(cell / 5) - 1];
          arc(color, 0, 0, 0, 0.452, 0.253, t - 0.247, t + 0.247, 5);
          const x = 0.459 * cos(t),
            y = 0.459 * sin(t);
          button(ink, x, y, 0.007, 0.105, 0.019, 10);
          cameo((cell % 5) - 1, x, y, 0.024, 0.063);
          button(mix(ink, color, 0.43), 0.278 * cos(t), 0.278 * sin(t), 0.004, 0.045, 0.014, 8);
        }
        arc(honey, 0, 0, 0.002, 0.328, 0.017, 0, tau, 48);
      },
      0,
      -half,
    );
    turn(
      gold,
      0,
      0.166,
      0,
      [
        [0, 0.223],
        [0.037, 0.203],
        [0.054, 0.181],
        [0.054, 0.104],
        [0.092, 0.097],
        [0.102, 0.057],
        [0.166, 0.047],
      ],
      22,
    );
    disk(wood, 0, 0.23, 0, 0.129, 0.018);
    for (let i = 0; i < 4; i++)
      at(
        0,
        0.307,
        0,
        () => {
          pipe(gold, 0.021, [
            [0, 0, 0.01],
            [0, 0.037, 0.192],
          ]);
          oval(honey, 0, 0.037, 0.192, 0.044);
        },
        half * i + 0.41 * b,
      );
    oval(honey, 0, 0.374, 0, 0.07);
    const a = b ? 2.88 : 0.42;
    oval(pearl, 0.274 * cos(a), 0.219, 0.274 * sin(a), 0.052);
  }
  function roulette([x, z], b) {
    const piping = b ? pink : ice,
      trim = b ? grape : petrol;
    at(x, 0, z, () => {
      // Banded pedestal, scalloped outer rail and a sunken baize bed.
      slab(wood, 0, 0.078, 0, 1.77, 0.15, 2.76, 0.29);
      slab(gold, 0, 0.151, 0, 1.71, 0.074, 2.689, 0.26);
      mould(
        trim,
        0,
        0,
        0,
        [
          [0.178, 1.58, 2.6, 0.213, 0.54, 0, -1],
          [0.269, 1.52, 2.54, 0.205, 0.9],
          [0.499, 1.54, 2.56, 0.206, 0.9],
          [0.644, 1.8, 2.83, 0.271, 0.63, 0, -0.86],
        ],
        4,
      );
      for (const s of both) {
        for (const t of both) {
          const u = s * 0.635,
            v = 1.146 * t;
          turn(oak, u, 0, v, [
            [0.17, 0.118],
            [0.23, 0.164],
            [0.405, 0.139],
            [0.57, 0.164],
            [0.673, 0.13],
          ]);
          for (const h of [0.236, 0.542]) disk(gold, u, h, v, 0.168, 0.037);
        }
        at(
          0,
          0,
          1.297 * s,
          () => {
            panel(brass, 0, 0.387, 0, 0.827, 0.307, 0.064, 0.115);
            panel(ink, 0, 0.387, 0.038, 0.756, 0.238, 0.038, 0.088);
            for (let i = -2; i <= 2; i++)
              star(i % 2 ? piping : lemon, i * 0.134, 0.388, 0.064, i ? 0.052 : 0.101);
          },
          s < 0 ? PI : 0,
        );
      }
      slab(bronze, 0, 0.654, 0, 1.902, 0.141, 2.879, 0.32);
      slab(piping, 0, 0.697, 0, 1.931, 0.046, 2.91, 0.324);
      slab(oak, 0, 0.765, 0, 1.957, 0.114, 2.947, 0.34);
      slab(gold, 0, 0.814, 0, 1.899, 0.054, 2.885, 0.321);
      slab(0x0d5257, 0, 0.847, 0, 1.815, 0.045, 2.817, 0.293);
      slab(0x13665f, 0, 0.874, 0, 1.728, 0.022, 2.748, 0.265);
      surface(b ? 0x129280 : 0x1da879, 0, 0.8865, 0, 1.694, 2.714, 0.25);
      for (const s of both) {
        // Upholstered rails taper into brass ferrules at the two ends.
        mould(
          b ? 0x923956 : 0x236678,
          s * 0.889,
          0,
          0,
          [
            [0.818, 0.142, 2.416, 0.063, 0.66, 0, -1],
            [0.886, 0.164, 2.452, 0.078, 0.83],
            [0.949, 0.136, 2.391, 0.066, 1.42],
            [0.968, 0.072, 2.292, 0.035, 1.14, 0, 1],
          ],
          4,
        );
        for (const end of both) slab(gold, s * 0.889, 0.901, end * 1.09, 0.17, 0.145, 0.094, 0.043);
        slab(piping, s * 0.889, 0.965, 0.656, 0.052, 0.021, 0.458, 0.025);
      }
      at(0, 0.887, -0.566, () => wheel(b), b ? 0.31 : -0.23);
      // Three coloured rows with the same four species across each one.
      at(
        0,
        0.889,
        0.681,
        () => {
          for (let i = 0; i < 4; i++) rect(cream, 0, 0.205 - i * 0.225, 0, 1.222, 0.012);
          for (let i = 0; i <= 4; i++) rect(cream, -0.6 + i * 0.3, -0.131, 0, 0.012, 0.675);
          for (let i = 0; i < 4; i++) {
            const x = i * 0.3 - 0.45;
            button(navy, x, 0.323, 0.004, 0.106, 0.016);
            cameo(i, x, 0.32, 0.02, 0.078);
            for (let j = 0; j < 3; j++) {
              const y = 0.09 - j * 0.224;
              arc(bets[j], x, y, 0.004, 0.072, 0.024, 0, tau, 12);
              star(bets[j], x, y, 0.003, 0.039, 5);
            }
          }
          for (const s of both) {
            rect(honey, s * 0.712, -0.093, 0, 0.021, 0.667);
            star(honey, s * 0.712, 0.327, 0, 0.069);
          }
        },
        0,
        -half,
      );
      token(b ? -0.15 : 0.45, 0.897, b ? 0.592 : 0.811, 0.073, 2, b ? rose : gold);
      for (const s of both)
        for (let j = 0; j < 3; j++)
          token(
            s * (0.666 + 0.026 * (j % 2)),
            0.887,
            -1.11 + j * 0.128,
            0.061,
            2 + floor(random() * 6),
            [sky, rose, gold][j],
          );
      for (let j = -2; j <= 2; j++)
        token(0.133 * j, 0.887, 1.248, 0.061, 2 + floor(random() * 4), j % 2 ? cream : gold);
    });
    finish("Roulette • table " + (b + 1));
  }

  function mural(x, w) {
    // Backlit blue sky, with several scalloped banks of clouds like the
    // ones above the mirrors on the north wall of the cartridge room.
    const steps = Math.ceil(w * 8);
    for (let i = 0; i <= steps; i++) {
      const u = i / steps,
        dx = x + w * (u - 0.5),
        k = 0.86 + 0.16 * cos(3.8 * dx);
      const a = point(0x57d9db, dx, 1.135, 1.26, 0, 0, 1, k);
      point(0x2455ab, dx, 3.23, 1.26, 0, 0, 1, k);
      if (i) quad(a - 2, a, a + 1, a - 1);
    }
    for (let j = 0; j < 3; j++) {
      let a = x - w / 2;
      while (a < x + w / 2) {
        const r = 0.22 + random() * 0.402,
          b = a + 2 * r > x + w / 2 - 0.21 ? x + w / 2 : a + 2 * r;
        const h = 1.74 - 0.224 * j;
        for (let i = 0; i <= 10; i++) {
          const t = (PI * i) / 10,
            u = a + (b - a) * (0.5 - 0.5 * cos(t)),
            v = h + r * 0.94 * sin(t);
          const z = 1.273 + j * 0.024;
          const start = point([0x49a9ca, 0x8fddd8, 0x398ebe][j], u, 1.091, z, 0, 0, 1);
          point([0x83e1ef, 0xfcf7d4, 0xe4f9f5][j], u, v, z, -0.26 * cos(t), 0.27 * sin(t), 1);
          if (i) quad(start - 2, start, start + 1, start - 1);
        }
        a = b;
      }
    }
    for (let i = 0; i < w * 3; i++) {
      const u = x + w * (random() - 0.5),
        v = 2.19 + random() * 0.84;
      star(i % 2 ? ice : bulb, u, v, 1.286, 0.025 + 0.061 * random());
    }
  }

  function pillar(x) {
    slab(petrol, x, 1.631, 1.292, 0.346, 3.262, 0.334, 0.098);
    for (const h of [0.17, 1.01, 3.098]) slab(gold, x, h, 1.29, 0.41, 0.105, 0.365, 0.078);
    panel(plum, x, 2.068, 1.422, 0.292, 1.81, 0.127, 0.099);
    panel(brass, x, 2.053, 1.487, 0.207, 1.715, 0.028, 0.083);
    panel(lemon, x, 2.048, 1.508, 0.117, 1.627, 0.037, 0.056);
    for (const s of both)
      for (let i = 0; i < 3; i++)
        panel(coral, x, 2.044 + s * (0.553 + 0.069 * i), 1.538, 0.204, 0.033, 0.034);
    star(bulb, x, 2.037, 1.539, 0.183);
  }
  function walls() {
    // Low return rails keep the cutaway open all the way to the south edge.
    slab(navy, middle, 1.402, 0.74, 22.31, 2.804, 1.019, 0.17);
    for (const [x, w] of [
      [4.17, 9.65],
      [18.33, 6.65],
    ])
      slab(navy, x, 2.939, 0.74, w, 0.546, 1.019, 0.124);
    slab(teal, middle, 0.548, 1.202, 22.15, 1.105, 0.264, 0.079);
    for (let i = 0; i < 48; i++) {
      const x = -0.259 + i * 0.458;
      panel(i % 2 ? petrol : 0x20637b, x, 0.587, 1.331, 0.432, 0.785, 0.061, 0.058);
      if (i % 2) star(jade, x, 0.582, 1.377, 0.101);
    }
    for (const [y, h, c, d] of [
      [0.083, 0.166, wood, 0.363],
      [0.189, 0.046, brass, 0.368],
      [1.036, 0.112, oak, 0.387],
      [1.111, 0.068, honey, 0.396],
    ])
      slab(c, middle, y, 1.201, 22.29, h, d, 0.07);
    for (const [y, h, c, d] of [
      [3.114, 0.102, jade, 0.32],
      [3.194, 0.082, gold, 0.43],
      [3.298, 0.149, petrol, 0.58],
    ])
      for (const [x, w] of [
        [4.129, 9.548],
        [18.371, 6.548],
      ])
        slab(c, x, y, 1.201, w, h, d, 0.07);
    for (const [y, w, d, z, c] of [
      [3.174, 22.4, 1.01, 0.409, ink],
      [3.242, 22.36, 1.054, 0.415, wood],
      [3.304, 22.27, 0.916, 0.46, grape],
      [3.356, 22.241, 0.046, 0.299, rose],
      [3.351, 22.224, 0.039, 0.679, brass],
    ])
      slab(c, middle, y, z, w, 0.082, d, 0.095);
    mural(4.09, 9.03);
    mural(18.452, 6.083);
    for (const x of [-0.354, 4.2, 8.669, 15.331, 17.717, 21.354]) pillar(x);
    for (const s of both) {
      const x = middle + s * (map.width / 2 + 0.074);
      for (const [y, w, h, c] of [
        [0.043, 0.207, 0.266, wood],
        [0.178, 0.192, 0.037, gold],
        [0.248, 0.209, 0.133, teal],
        [0.318, 0.167, 0.049, mint],
      ])
        slab(c, x, y, 5.844, w, h, 9.41, 0.068);
      for (const z of [1.315, 4.873, 7.694, 10.389]) {
        slab(oak, x, 0.19, z, 0.245, 0.419, 0.226, 0.047);
        slab(gold, x, 0.388, z, 0.257, 0.078, 0.254, 0.04);
        oval(lemon, x, 0.449, z, 0.083, 0.061, 0.083);
      }
      const end = door + s * 1.07,
        edge = middle + 11 * s;
      for (const [y, w, h, c] of [
        [0.008, 0.188, 0.131, wood],
        [0.086, 0.166, 0.045, gold],
        [0.117, 0.171, 0.044, oak],
      ])
        slab(c, (edge + end) / 2, y, south + 0.076, abs(edge - end), h, w, 0.041);
      turn(bronze, end, 0.003, south + 0.04, [
        [0, 0.124],
        [0.105, 0.14],
        [0.214, 0.097],
        [0.278, 0.119],
      ]);
      disk(gold, end, 0.287, south + 0.04, 0.131, 0.052);
      oval(ice, end, 0.34, south + 0.04, 0.092, 0.072, 0.092);
    }
    finish("Sky frieze, brass sconces and cutaway rails");
  }

  function vending(x, c) {
    at(x, 0, 1.951, () => {
      slab(ink, 0, 0.084, 0, 0.852, 0.158, 0.792, 0.075);
      panel(c, 0, 1.04, 0, 0.959, 1.908, 0.847, 0.115);
      panel(cream, 0, 1.531, 0.393, 0.874, 0.819, 0.102, 0.079);
      panel(navy, 0, 1.513, 0.443, 0.802, 0.687, 0.042, 0.037);
      for (let j = 0; j < 2; j++) {
        const h = 1.272 + j * 0.311;
        rect(0x3a79a3, 0, h + 0.075, 0.467, 0.747, 0.219);
        slab(mint, 0, h - 0.006, 0.481, 0.763, 0.039, 0.106);
        for (let i = -2; i <= 2; i++) {
          const u = i * 0.139;
          const paint = [rose, gold, 0x9ed844, sky, violet, coral];
          disk(paint[i + 2 + j], u, h + 0.113, 0.479, 0.053, 0.175, 8);
          disk(silver, u, h + 0.202, 0.479, 0.055, 0.017, 8);
          disk(cream, u, h + 0.091, 0.48, 0.054, 0.045, 8);
          button(i === x ? lemon : ice, u, h - 0.062, 0.478, 0.024, 0.017, 8);
        }
      }
      panel(gold, -0.133, 0.902, 0.417, 0.471, 0.137, 0.049);
      for (let j = -1; j <= 1; j++) star(bulb, -0.133 + j * 0.122, 0.905, 0.451, 0.047);
      panel(ink, 0.247, 0.846, 0.434, 0.228, 0.329, 0.04, 0.033);
      rect(ice, 0.247, 0.946, 0.459, 0.169, 0.055);
      button(silver, 0.246, 0.79, 0.464, 0.078, 0.035);
      rect(ink, 0.246, 0.79, 0.484, 0.02, 0.089);
      panel(navy, 0, 0.449, 0.434, 0.679, 0.353, 0.058, 0.056);
      panel(ink, 0, 0.444, 0.467, 0.603, 0.274, 0.019);
      slab(silver, 0, 0.31, 0.472, 0.61, 0.046, 0.141);
      panel(pearl, 0, 1.999, 0.161, 0.831, 0.229, 0.37, 0.091);
      at(0, 2.003, 0.349, () => {
        for (let i = -1; i <= 1; i++) bolt(c, i * 0.185, 0, 0, 0.089);
      });
    });
  }
  function bin(x, z) {
    turn(
      steel,
      x,
      0,
      z,
      [
        [0.017, 0.227, 0.52],
        [0.075, 0.251],
        [0.111, 0.223],
        [0.557, 0.288],
        [0.601, 0.284],
      ],
      16,
    );
    for (let i = 0; i < 12; i++)
      at(
        x,
        0,
        z,
        () =>
          pipe(
            silver,
            0.013,
            [
              [0, 0.102, 0.225],
              [0, 0.555, 0.284],
            ],
            5,
          ),
        (i * PI) / 6,
      );
    disk(honey, x, 0.591, z, 0.299, 0.058, 20);
    turn(
      silver,
      x,
      0.614,
      z,
      [
        [0, 0.308],
        [0.045, 0.314],
        [0.082, 0.262],
        [0.082, 0.203],
      ],
      20,
    );
    disk(ink, x, 0.697, z, 0.196, 0.015, 20);
  }
  function lounge() {
    vending(0, 0x59b751);
    vending(1, blue);
    bin(2, 2.029);
    bin(21, 4);
    // Upholstery stays behind the walkable tiles at z=3.
    for (const x of [18.514, 20.482]) {
      for (const s of both)
        for (const t of both)
          turn(
            wood,
            x + s * 0.709,
            0,
            2 + t * 0.23,
            [
              [0, 0.059],
              [0.066, 0.073],
              [0.248, 0.095],
            ],
            8,
          );
      slab(bronze, x, 0.236, 1.974, 1.93, 0.194, 0.939, 0.126);
      slab(gold, x, 0.329, 2.025, 1.872, 0.046, 0.879, 0.079);
      at(
        x,
        0.804,
        1.587,
        () => {
          panel(brass, 0, 0, 0, 1.931, 0.924, 0.228, 0.141);
          panel(0xffbc32, 0, 0, 0.089, 1.848, 0.851, 0.18, 0.133);
          for (let i = -2; i <= 2; i++) {
            const v = i % 2 ? 0.158 : -0.079;
            button(brass, i * 0.333, v, 0.172, 0.052, 0.025);
            button(honey, i * 0.333, v, 0.187, 0.032, 0.024);
          }
          panel(cream, 0, 0.339, 0.182, 1.649, 0.035, 0.022);
        },
        0,
        -0.105,
      );
      for (const s of both) {
        slab(gold, x + s * 0.445, 0.467, 2.082, 0.878, 0.258, 0.723, 0.127);
        slab(honey, x + s * 0.445, 0.544, 2.084, 0.837, 0.119, 0.689, 0.106);
        slab(cream, x + s * 0.445, 0.491, 2.437, 0.729, 0.023, 0.025);
        slab(oak, x + s * 0.911, 0.531, 2, 0.119, 0.45, 0.824, 0.056);
        slab(coral, x + s * 0.911, 0.762, 2, 0.139, 0.136, 0.876, 0.064);
      }
    }
    finish("Soda cans, coin returns, bins and the yellow settees");
  }

  // Arched leaf blades with a raised, pale midrib and shaded edges. The
  // inner tier is still unfurling. Keep leaf tips out of the girl's tile.
  function palm(x, h) {
    const z = 1.947;
    turn(
      cream,
      x,
      0,
      z,
      [
        [0.018, 0.249, 0.59],
        [0.093, 0.273, 0.89],
        [0.123, 0.245, 0.83],
        [0.496, 0.358],
        [0.539, 0.378],
        [0.594, 0.358],
        [0.604, 0.314, 0.8],
      ],
      16,
    );
    disk(jade, x, 0.454, z, 0.351, 0.079, 16);
    disk(gold, x, 0.511, z, 0.376, 0.037, 16);
    disk(wood, x, 0.606, z, 0.312, 0.022, 16);
    for (let i = 0; i < 10; i++) {
      const t = (i * tau) / 10;
      oval(i % 3 ? bronze : brass, x + 0.219 * cos(t), 0.616, z + 0.219 * sin(t), 0.064, 0.046, 0.071);
    }
    turn(
      bronze,
      x,
      0.598,
      z,
      [
        [0, 0.109, 0.54],
        [0.29, 0.077],
        [h - 0.662, 0.061],
        [h - 0.571, 0.13],
      ],
      9,
    );
    for (let j = 0; j < 7; j++) disk(oak, x, 0.71 + (j * (h - 0.74)) / 7, z, 0.103 - 0.004 * j, 0.048, 9);
    for (let j = 0; j < 20; j++) {
      const a = 2.4 * j + x * 0.412,
        t = j / 19;
      const reach = (0.57 + 0.169 * random()) * (1 - 0.69 * t * t);
      const arch = 0.324 + 0.224 * random(),
        rise = -0.472 + t * 1.149,
        twist = random() - 0.5;
      const width = 0.101 + 0.065 * random();
      const leaf = mix(0x148045, 0xa7d939, min(1, t * 0.91 + random() * 0.29));
      at(
        x,
        h - 0.17 + 0.19 * t,
        z,
        () => {
          const rows = 7;
          for (let i = 0; i <= rows; i++) {
            const u = i / rows,
              w = width * (0.027 + 0.973 * sin(PI * u) ** 0.74);
            const v = 4 * arch * u * (1 - u) + rise * u;
            const a = pos.length / 3;
            const dy = rise + 4 * arch * (1 - 2 * u);
            for (const side of [1, -1])
              for (const k of [-1, 0, 1]) {
                const x = k * w + twist * u * u * 0.257,
                  y = v - abs(k) * w * 0.417 + k * w * twist;
                point(
                  k ? leaf : mix(leaf, 0xffeb67, 0.33),
                  x,
                  y - (side < 0 && !k ? w * 0.24 : 0),
                  u * reach,
                  side * (k * 0.42 - twist) * reach,
                  side * reach,
                  -side * dy,
                  (0.59 + 0.61 * sin(u * 2)) * (side < 0 ? 0.68 : 1),
                );
              }
            if (i)
              for (const k of [a - 6, a - 5]) {
                quad(k, k + 6, k + 7, k + 1);
                quad(k + 3, k + 4, k + 10, k + 9);
              }
          }
        },
        a,
      );
    }
    for (let i = 0; i < 5; i++) {
      const a = (tau * i) / 5;
      at(
        x,
        0.619,
        z,
        () => {
          pipe(0x387c4e, 0.025, [
            [0, 0, 0.086],
            [0.01, 0.174, 0.242],
            [0, 0.241, 0.338],
          ]);
          for (const s of both)
            at(0, 0.198, 0.255, () => oval(0x72b92d, s * 0.048, 0, 0, 0.074, 0.037, 0.146), s * 0.67, -0.29);
          for (let j = 0; j < 5; j++) {
            const t = (tau * j) / 5;
            oval(
              i % 2 ? rose : coral,
              0.063 * sin(t),
              0.26 + 0.041 * cos(t),
              0.333 - 0.053 * cos(t),
              0.049,
              0.057,
              0.046,
              6,
              3,
            );
          }
          oval(honey, 0, 0.294, 0.371, 0.035);
        },
        a,
      );
    }
  }

  function wingedCoin(x, y, z, r) {
    at(
      x,
      y,
      z,
      () => {
        for (const s of both)
          for (let i = 0; i < 3; i++) {
            const v = 0.421 - 0.347 * i,
              u = 2.145 - 0.391 * i;
            inlay(i === 1 ? gold : honey, 0, [
              [s * 0.793, v],
              [s * u, v + 0.35],
              [s * (u - 0.346), v - 0.083],
              [s * 0.77, v - 0.264],
            ]);
          }
        button(bronze, 0, 0, 0.018, 1, 0.189, 32);
        button(gold, 0, 0, 0.104, 0.945, 0.083, 32);
        button(wood, 0, 0, 0.148, 0.773, 0.075, 32);
        button(orange, 0, 0, 0.185, 0.697, 0.032, 32);
        bolt(wood, 0.019, -0.056, 0.206, 0.619);
        bolt(bulb, -0.027, 0.035, 0.212, 0.652);
        star(bulb, 0.699, 0.684, 0.172, 0.311);
      },
      0,
      -0.253,
      0,
      r,
    );
  }
  function frieze() {
    wingedCoin(16.52, 2.216, 1.399, 0.449);
    at(
      2.826,
      2.46,
      1.383,
      () => {
        panel(gold, 0, 0, -0.043, 1.997, 1.037, 0.156, 0.217);
        panel(grape, 0, 0, 0.051, 1.899, 0.939, 0.09, 0.192);
        for (let i = -1; i <= 1; i++) {
          panel(cream, i * 0.528, 0, 0.104, 0.469, 0.693, 0.081, 0.066);
          seven(wine, i * 0.528, -0.02, 0.149, 0.241);
          seven(rose, i * 0.528, 0.012, 0.154, 0.241);
        }
        for (const s of both)
          for (let i = -3; i <= 3; i++)
            button(i % 2 ? ice : lemon, i * 0.23, s * 0.411, 0.097, 0.034, 0.028, 8);
        for (const s of both) star(bulb, s * 1.034, 0.134, 0.109, 0.223);
      },
      0,
      -0.274,
    );
    at(
      19.515,
      2.258,
      1.407,
      () => {
        for (const s of both)
          for (let j = 0; j < 3; j++) {
            const y = 0.215 - 0.178 * j;
            panel(j === 1 ? gold : cream, s * (1.05 - 0.09 * j), y, 0, 1.09 - 0.162 * j, 0.105, 0.112);
            star(j === 1 ? lemon : ice, s * (1.582 - 0.168 * j), y, 0.074, 0.083);
          }
        button(wood, 0, 0, 0, 0.816, 0.131, 40);
        button(gold, 0, 0, 0.073, 0.769, 0.058, 40);
        button(navy, 0, 0, 0.112, 0.72, 0.054, 40);
        for (let j = 0; j < 12; j++) {
          const a = (tau * j) / 12;
          arc(bets[j % 3], 0, 0, 0.142, 0.496, 0.279, a - 0.233, a + 0.233, 6);
          star(pearl, 0.491 * cos(a), 0.491 * sin(a), 0.148, 0.086, 5);
        }
        button(gold, 0, 0, 0.154, 0.316, 0.067, 24);
        button(wine, 0, 0, 0.197, 0.246, 0.033, 24);
        star(lemon, 0, 0, 0.222, 0.202, 5);
      },
      0,
      -0.25,
    );
    finish("Arcade roundels • reels, coins and roulette");
    for (const [x, h] of [
      [5, 1.562],
      [6, 1.994],
      [7, 1.696],
    ])
      palm(x, h);
    finish("Areca palms and flowering understory");
  }

  // Small, rounded signwriter's capitals, in two raised layers of enamel.
  function lettering(text, x, y, z, height, c) {
    const letters = {
      G: [
        [
          [0.28, 0.25],
          [0.28, 0.35],
          [0.16, 0.44],
          [-0.15, 0.44],
          [-0.28, 0.32],
          [-0.28, -0.31],
          [-0.16, -0.44],
          [0.16, -0.44],
          [0.28, -0.31],
          [0.28, -0.03],
          [0.05, -0.03],
        ],
      ],
      A: [
        [
          [-0.285, -0.44],
          [-0.285, 0.14],
          [-0.074, 0.44],
          [0.074, 0.44],
          [0.285, 0.14],
          [0.285, -0.44],
        ],
        [
          [-0.28, -0.092],
          [0.28, -0.092],
        ],
      ],
      M: [
        [
          [-0.31, -0.44],
          [-0.31, 0.44],
          [0, 0.0],
          [0.31, 0.44],
          [0.31, -0.44],
        ],
      ],
      E: [
        [
          [0.261, 0.44],
          [-0.26, 0.44],
          [-0.26, -0.44],
          [0.264, -0.44],
        ],
        [
          [-0.248, 0],
          [0.186, 0],
        ],
      ],
      C: [
        [
          [0.278, 0.296],
          [0.161, 0.44],
          [-0.14, 0.44],
          [-0.272, 0.299],
          [-0.272, -0.299],
          [-0.14, -0.44],
          [0.161, -0.44],
          [0.278, -0.296],
        ],
      ],
      O: [
        [
          [0.28, 0.306],
          [0.16, 0.44],
          [-0.16, 0.44],
          [-0.28, 0.306],
          [-0.28, -0.306],
          [-0.16, -0.44],
          [0.16, -0.44],
          [0.28, -0.306],
          [0.28, 0.306],
        ],
      ],
      R: [
        [
          [-0.27, -0.44],
          [-0.27, 0.44],
          [0.15, 0.44],
          [0.274, 0.325],
          [0.274, 0.119],
          [0.15, 0.018],
          [-0.27, 0.018],
        ],
        [
          [0.03, 0.018],
          [0.3, -0.44],
        ],
      ],
      N: [
        [
          [-0.28, -0.44],
          [-0.28, 0.44],
          [0.28, -0.44],
          [0.28, 0.44],
        ],
      ],
      I: [
        [
          [-0.21, 0.44],
          [0.21, 0.44],
        ],
        [
          [0, 0.44],
          [0, -0.44],
        ],
        [
          [-0.21, -0.44],
          [0.21, -0.44],
        ],
      ],
      S: [
        [
          [0.263, 0.35],
          [0.134, 0.44],
          [-0.146, 0.44],
          [-0.256, 0.303],
          [-0.256, 0.15],
          [-0.136, 0.03],
          [0.164, -0.021],
          [0.269, -0.165],
          [0.269, -0.31],
          [0.161, -0.44],
          [-0.146, -0.44],
          [-0.263, -0.33],
        ],
      ],
      P: [
        [
          [-0.27, -0.44],
          [-0.27, 0.44],
          [0.139, 0.44],
          [0.264, 0.339],
          [0.264, 0.083],
          [0.143, -0.038],
          [-0.27, -0.038],
        ],
      ],
      Z: [
        [
          [-0.27, 0.44],
          [0.27, 0.44],
          [-0.27, -0.44],
          [0.27, -0.44],
        ],
      ],
    };
    for (let i = 0; i < text.length; i++) {
      const dx = x + height * 0.926 * (i - (text.length - 1) / 2);
      for (const line of letters[text[i]]) {
        for (let j = 0; j < line.length; j++) {
          const [u, v] = line[j],
            a = dx + height * u,
            b = y + height * v,
            r = 0.094 * height;
          const ring = [];
          for (let l = 0; l < 8; l++) ring.push([a + r * sin((l * PI) / 4), b + r * cos((l * PI) / 4)]);
          inlay(c, z, ring);
          if (!j) continue;
          const [f, g] = line[j - 1],
            m = dx + height * f,
            n = y + height * g,
            t = Math.atan2(b - n, a - m);
          const s = sin(t) * r,
            q = cos(t) * r;
          inlay(c, z, [
            [a - s, b + q],
            [a + s, b - q],
            [m + s, n - q],
            [m - s, n + q],
          ]);
        }
      }
    }
  }
  function marquee() {
    for (const s of both) {
      const x = 12 + s * 3.012;
      panel(wood, x, 1.641, 1.278, 0.403, 2.946, 0.416, 0.088);
      panel(gold, x, 1.652, 1.506, 0.271, 2.753, 0.058, 0.063);
      panel(rose, x, 1.693, 1.553, 0.193, 2.559, 0.051, 0.073);
      for (let j = 0; j < 7; j++) button(j % 2 ? bulb : lemon, x, 1.117 + 0.202 * j, 1.599, 0.064, 0.062);
    }
    at(
      12,
      2.913,
      1.125,
      () => {
        for (const s of both)
          for (let i = 0; i < 3; i++)
            panel(
              i === 1 ? gold : rose,
              s * (2.912 + 0.181 * i),
              0.053,
              0,
              0.189,
              1.811 - 0.36 * i,
              0.23,
              0.08,
            );
        panel(wood, 0, 0, 0, 6.331, 1.545, 0.42, 0.36);
        panel(gold, 0, 0, 0.202, 6.264, 1.454, 0.15, 0.341);
        panel(rose, 0, 0, 0.28, 6.128, 1.343, 0.102, 0.283);
        panel(plum, 0, 0, 0.325, 5.975, 1.074, 0.107, 0.257);
        panel(0x352052, 0, 0, 0.389, 5.799, 0.924, 0.049, 0.193);
        for (let i = -14; i <= 14; i++)
          for (const s of both)
            oval(i % 3 ? bulb : lemon, 0.198 * i, s * 0.596, 0.343, 0.047, 0.047, 0.049, 7, 3);
        for (const s of both) star(ice, s * 2.692, 0, 0.429, 0.169);
        for (const [word, u] of [
          ["GAME", -1.536],
          ["CORNER", 1.065],
        ]) {
          lettering(word, u - 0.012, -0.042, 0.418, 0.526, word === "GAME" ? rose : teal);
          lettering(word, u, 0.019, 0.426, 0.526, word === "GAME" ? bulb : ice);
        }
        star(lemon, -0.499, 0, 0.432, 0.121);
      },
      0,
      -0.505,
    );
    wingedCoin(12, 3.723, 0.961, 0.524);
    finish("Winged coin and chase-light marquee");
  }

  function tm(c, x, y, z, r) {
    button(steel, x, y, z, r, 0.036, 22);
    button(c, x, y, z + 0.017, r * 0.96, 0.021, 22);
    for (const t of [-0.23, PI - 0.23]) {
      arc(mix(c, pearl, 0.55), x, y, z + 0.03, r * 0.63, r * 0.59, t, t + 0.551, 4);
      arc(pearl, x, y, z + 0.032, r * 0.63, r * 0.59, t + 0.44, t + 0.515, 2);
    }
    button(cream, x, y, z + 0.03, r * 0.34, 0.009);
    button(ink, x, y, z + 0.039, r * 0.192, 0.01);
  }
  // Enamel wind-ups. The front counter shows the same prize as the
  // right-hand cubby, at full scale. Stars echo the coin marquee above it.
  function clockwork(id) {
    const lacquer = [jade, rose, violet][id];
    for (const s of both) {
      slab(navy, s * 0.077, 0.032, 0.035, 0.124, 0.064, 0.186, 0.05);
      slab(lacquer, s * 0.077, 0.058, 0.046, 0.12, 0.055, 0.18, 0.049);
      at(
        s * 0.132,
        0.189,
        0,
        () => {
          disk(brass, 0, -0.029, 0, 0.033, 0.127);
          oval(lacquer, 0, -0.086, 0, 0.045, 0.057, 0.051);
          oval(gold, 0, 0.016, 0, 0.049);
        },
        0,
        -0.39,
        s * 0.36,
      );
    }
    turn(
      lacquer,
      0,
      0,
      0,
      [
        [0.062, 0.109],
        [0.083, 0.14],
        [0.195, 0.116],
        [0.231, 0.088],
      ],
      16,
    );
    disk(gold, 0, 0.091, 0, 0.141, 0.018, 16);
    button(brass, 0, 0.16, 0.12, 0.057, 0.022);
    button(navy, 0, 0.16, 0.134, 0.045, 0.011);
    star(lemon, 0, 0.16, 0.141, 0.038, 5);
    disk(brass, 0, 0.247, 0, 0.065, 0.062);
    // Tilt the faceplates up so the dials read from the field camera.
    at(
      0,
      0.367,
      0.013,
      () => {
        if (id === 1) {
          panel(brass, 0, 0.007, 0, 0.355, 0.267, 0.197, 0.073);
          panel(rose, 0, 0.009, 0.035, 0.353, 0.269, 0.173, 0.064);
          panel(ink, 0, 0.025, 0.117, 0.304, 0.138, 0.038, 0.049);
          for (const s of both) {
            oval(ice, 0.078 * s, 0.025, 0.141, 0.022, 0.041, 0.011);
            oval(gold, 0.179 * s, 0.01, 0, 0.034, 0.067, 0.065);
          }
          for (const x of [-0.04, 0, 0.04]) rect(cream, x, -0.075, 0.124, 0.018, 0.032);
          pipe(brass, 0.012, [
            [0.16, 0.024, 0.06],
            [0.23, 0.03, 0.06],
            [0.233, 0.104, 0.125],
          ]);
          oval(bulb, 0.233, 0.104, 0.125, 0.039);
          return;
        }
        const rabbit = id === 0;
        for (const s of both) {
          if (rabbit) {
            // Long folded ears stay visible below the sign at steep angles.
            at(
              s * 0.106,
              0.08,
              0.043,
              () => {
                oval(cream, 0, 0.068, 0, 0.055, 0.142, 0.044);
                oval(coral, 0, 0.082, 0.034, 0.027, 0.099, 0.014);
              },
              0,
              0.14,
              -s * 2.68,
            );
          } else {
            // Fluted ears with a rolled rim on the little parade elephant.
            oval(violet, s * 0.144, 0.017, -0.008, 0.092, 0.133, 0.053, 12, 6);
            oval(peach, s * 0.157, 0.018, 0.019, 0.067, 0.099, 0.033, 12, 6);
          }
        }
        oval(rabbit ? cream : violet, 0, 0, 0, 0.151, 0.138, 0.129, 16, 8);
        for (const s of both) {
          oval(ink, s * 0.065, 0.019, 0.116, 0.018, 0.028, 0.013);
          oval(pearl, s * 0.065 - 0.005, 0.03, 0.128, 0.007);
          oval(rabbit ? peach : coral, s * 0.096, -0.029, 0.099, 0.023, 0.015, 0.01);
        }
        if (rabbit) {
          for (const s of both) oval(pearl, s * 0.024, -0.036, 0.115, 0.035, 0.029, 0.022);
          oval(plum, 0, -0.023, 0.139, 0.017, 0.013, 0.01);
        } else {
          pipe(
            violet,
            0.033,
            [
              [0, 0, 0.089],
              [0, -0.043, 0.146],
              [0.01, -0.094, 0.168],
              [0.036, -0.111, 0.175],
              [0.072, -0.104, 0.18],
              [0.093, -0.064, 0.176],
            ],
            10,
          );
          oval(0xbca2f4, 0.093, -0.064, 0.176, 0.037, 0.023, 0.037);
          turn(
            coral,
            0,
            0.106,
            0,
            [
              [0, 0.07],
              [0.025, 0.068],
              [0.072, 0.053],
            ],
            12,
          );
          disk(gold, 0, 0.129, 0, 0.07, 0.013);
          oval(honey, 0, 0.196, 0, 0.025);
        }
      },
      0,
      -0.38,
    );
  }
  function prizes() {
    // Back bar. The shelf terminates behind z=1.5 to leave the clerks clear.
    panel(wood, 12, 1.49, 1.239, 5.814, 1.656, 0.117, 0.124);
    panel(plum, 12, 1.631, 1.307, 5.643, 1.098, 0.033, 0.084);
    slab(oak, 12, 1.228, 1.309, 5.727, 0.117, 0.376, 0.049);
    slab(gold, 12, 1.276, 1.457, 5.726, 0.052, 0.087);
    for (const x of [9.309, 11.891, 13.144, 14.722]) panel(brass, x, 1.607, 1.357, 0.073, 0.753, 0.132);
    for (let i = 0; i < 5; i++) {
      const c = [silver, 0xc282ff, coral, gold, sky][i];
      const x = 12.038 + 0.239 * i;
      at(x, 1.549, 1.392, () => tm(c, 0, 0, 0, 0.124), 0, -0.216);
      slab(cream, x, 1.36, 1.423, 0.183, 0.127, 0.101);
      rect(c, x, 1.367, 1.481, 0.112, 0.044);
    }
    for (let i = 0; i < 3; i++) at(13.42 + i * 0.498, 1.302, 1.436, () => clockwork(i), 0, 0, 0, 0.86);
    for (let i = 0; i < 9; i++) {
      const x = 9.552 + 0.251 * i;
      panel(i % 2 ? jade : rose, x, 1.436, 1.361, 0.212, 0.264, 0.184, 0.022);
      rect(honey, x, 1.433, 1.457, 0.057, 0.25);
      button(gold, x, 1.457, 1.47, 0.079, 0.037);
      star(bulb, x, 1.452, 1.494, 0.048, 5);
      token(x, 1.571, 1.379, 0.086, 1 + floor(random() * 7));
    }
    for (const [x, text, c] of [
      [10.618, "COINS", lemon],
      [13.293, "PRIZES", ice],
    ]) {
      at(
        x,
        2.065,
        1.479,
        () => {
          panel(brass, 0, 0, 0, 2.463, 0.452, 0.141, 0.128);
          panel(ink, 0, 0, 0.079, 2.388, 0.393, 0.069, 0.128);
          lettering(text, 0, 0, 0.122, 0.236, c);
          for (const s of both) star(c, s * 0.943, 0, 0.122, 0.087);
        },
        0,
        -0.35,
      );
    }
    finish("Coin cases, discs and wind-up prizes");
  }
  function register() {
    slab(plum, 0, 0.044, 0, 0.623, 0.082, 0.472, 0.049);
    slab(brass, 0, 0.089, 0, 0.599, 0.037, 0.461);
    panel(teal, 0, 0.21, 0.067, 0.564, 0.31, 0.313, 0.069);
    panel(ink, 0, 0.251, 0.22, 0.465, 0.125, 0.035);
    for (let j = 0; j < 4; j++) rect(j === 0 ? lemon : ice, -0.144 + j * 0.094, 0.253, 0.241, 0.049, 0.052);
    panel(cream, 0, 0.107, 0.215, 0.329, 0.064, 0.071);
    at(
      0,
      0.176,
      -0.123,
      () => {
        slab(navy, 0, 0, 0, 0.567, 0.116, 0.245);
        for (let j = -2; j <= 2; j++)
          for (const s of both) disk(j === 2 ? rose : pearl, j * 0.092, 0.072, s * 0.047, 0.033, 0.044, 8);
      },
      0,
      -0.355,
    );
    disk(gold, -0.244, 0.381, 0.018, 0.041, 0.061);
    oval(rose, -0.244, 0.428, 0.018, 0.041);
  }
  function counter() {
    for (const x of [9, 15]) {
      slab(navy, x, 0.402, 2.302, 0.923, 0.793, 1.566, 0.181);
      slab(gold, x, 0.726, 2.302, 0.961, 0.159, 1.562, 0.16);
      slab(cream, x, 0.827, 2.288, 0.986, 0.139, 1.549, 0.163);
    }
    slab(wood, 12, 0.101, 3, 6.743, 0.203, 0.803, 0.204);
    slab(gold, 12, 0.192, 3, 6.852, 0.079, 0.844, 0.187);
    slab(petrol, 12, 0.446, 3, 6.827, 0.472, 0.816, 0.159);
    for (let i = -6; i <= 6; i++) {
      const u = 12 + i * 0.486;
      panel(i % 2 ? teal : jade, u, 0.453, 3.393, 0.466, 0.424, 0.06, 0.063);
      star(mint, u, 0.462, 3.431, 0.071);
    }
    slab(wood, 12, 0.671, 3, 6.889, 0.109, 0.877, 0.171);
    slab(coral, 12, 0.729, 3, 6.944, 0.087, 0.945, 0.192);
    slab(gold, 12, 0.777, 3, 6.955, 0.051, 0.957, 0.201);
    slab(cream, 12, 0.847, 3, 6.983, 0.122, 0.984, 0.21);
    slab(honey, 12, 0.904, 2.991, 6.802, 0.044, 0.825, 0.221);
    surface(0xfff7db, 12, 0.928, 2.991, 6.748, 0.768, 0.184);
    for (let i = -14; i <= 14; i++)
      oval(i % 3 ? lemon : ice, 12 + i * 0.221, 0.72, 3.476, 0.034, 0.034, 0.019, 6, 3);
    for (const x of [11, 13, 14]) {
      at(
        x,
        0.449,
        3.427,
        () => {
          button(brass, 0, 0, 0, 0.246, 0.062, 24);
          button(gold, 0, 0, 0.038, 0.219, 0.029, 24);
          button(ink, 0, 0, 0.061, 0.186, 0.037, 24);
          if (x === 11) bolt(lemon, 0, 0, 0.084, 0.146);
          if (x === 13) tm(ice, 0, 0, 0.081, 0.132);
          if (x === 14) star(pink, 0, 0, 0.083, 0.147, 5);
        },
        0,
        -0.072,
        0,
        0.943,
      );
      // Individual mats line up with the three counter events at z=2.
      const c = x === 11 ? grape : teal;
      slab(gold, x, 0.929, 3, 0.858, 0.024, 0.74, 0.102);
      slab(c, x, 0.944, 3, 0.802, 0.015, 0.681, 0.087);
      for (const s of both) slab(honey, x + s * 0.361, 0.953, 3, 0.022, 0.01, 0.483);
    }
    at(9.459, 0.923, 2.947, register, 0.21);
    tray(10.969, 0.953, 3.108, 0.607, 0.283, 5);
    tray(9.197, 0.923, 2.282, 0.479, 0.241, 3);
    for (let j = 0; j < 5; j++)
      for (let k = 0; k < 2; k++)
        token(9.956 + 0.147 * j, 0.925, 2.876 + k * 0.161, 0.069, 2 + floor(random() * 7));
    for (let j = 0; j < 5; j++) token(10.824 + j * 0.103, 0.954, 2.806, 0.047, j % 2 ? 3 : 1);
    // Bell with a plunger and a ribbed base on the central divider.
    turn(
      brass,
      12,
      0.926,
      3,
      [
        [0, 0.254],
        [0.045, 0.251],
        [0.069, 0.201],
        [0.082, 0.196],
      ],
      20,
    );
    turn(
      gold,
      12,
      1.008,
      3,
      [
        [0, 0.167],
        [0.028, 0.188],
        [0.051, 0.159],
        [0.156, 0.128],
        [0.194, 0.066],
      ],
      16,
    );
    disk(wood, 12, 1.216, 3, 0.024, 0.096);
    oval(coral, 12, 1.263, 3, 0.062, 0.028, 0.062);
    at(13, 0.988, 3, () => tm(0x80e4ed, 0, 0, 0, 0.212), 0, -1.43);
    token(12.704, 0.953, 3.177, 0.054, 3);
    at(14, 0.955, 2.95, () => clockwork(2), 0, 0, 0, 1.034);
    for (let i = 0; i < 2; i++) {
      const u = 14.667 + 0.387 * i,
        v = 2.929 + 0.155 * i,
        h = 0.22 + 0.076 * i;
      slab(i ? violet : rose, u, 0.928 + h / 2, v, 0.343, h, 0.343);
      slab(honey, u, 0.936 + h / 2, v, 0.075, h + 0.02, 0.346);
      slab(honey, u, 0.94 + h, v, 0.343, 0.023, 0.071);
      for (const s of both)
        at(u + s * 0.065, 1.001 + h, v, () => oval(gold, 0, 0, 0, 0.083, 0.037, 0.045), 0, 0, s * 0.49);
    }
    finish("Cashier, payout trays, bell and redemption counter");
  }

  // Bake a small radius of ambient occlusion. Lighting at cabinet seams,
  // curled leaves and coin stacks depends on neighbouring meshes, so sample
  // the assembled room here. No lighting data or extra passes go to the phone.
  function shadeFurniture() {
    const models = root.children.filter((m) => m.castShadow);
    const density = 24,
      width = (map.width + 4) * density,
      stride = width * (map.height + 4) * density;
    const field = new Uint8Array(stride * 6 * density);
    const cell = (x, y, z) => floor(x) + width * floor(z) + stride * floor(y);
    const origin = new T.Vector3(2, 0.75, 2).multiplyScalar(density);
    const u = new T.Vector3(),
      v = new T.Vector3();
    for (const { geometry: g } of models) {
      const a = g.attributes.position,
        ids = g.index.array;
      for (let i = 0; i < ids.length; i += 3) {
        p.fromBufferAttribute(a, ids[i]);
        u.fromBufferAttribute(a, ids[i + 1])
          .sub(p)
          .multiplyScalar(density);
        v.fromBufferAttribute(a, ids[i + 2])
          .sub(p)
          .multiplyScalar(density);
        p.multiplyScalar(density).add(origin);
        const rows = Math.ceil(v.length() * 1.3),
          cols = Math.ceil(u.length() * 1.3);
        for (let j = 0; j <= rows; j++) {
          const t = j / rows,
            x = p.x + t * v.x,
            y = p.y + t * v.y,
            z = p.z + t * v.z;
          for (let k = 0; k <= cols * (1 - t); k++) {
            const f = k / cols;
            field[cell(x + u.x * f, y + u.y * f, z + u.z * f)] = 1;
          }
        }
      }
    }
    const rays = Array.from({ length: 40 }, (_, i) => {
      const y = (i + 0.5) / 20 - 1,
        r = Math.sqrt(1 - y * y);
      return new T.Vector3(r * sin(i * 2.4), y, r * cos(i * 2.4));
    });
    for (const { geometry: g } of models) {
      const { position, normal, color } = g.attributes;
      for (let i = 0; i < position.count; i++) {
        p.fromBufferAttribute(position, i);
        if (p.y < 0) continue;
        const { x, y, z } = p;
        paint.fromBufferAttribute(color, i);
        const lit = T.MathUtils.smoothstep(max(paint.r, paint.g, paint.b), 1.1, 1.63);
        n.fromBufferAttribute(normal, i);
        p.multiplyScalar(density).add(origin).addScaledVector(n, 1.02);
        let occ = 0;
        for (const ray of rays) {
          const weight = n.dot(ray);
          if (weight <= 0) continue;
          for (let j = 1; j <= 11; j++) {
            const h = p.y + j * ray.y;
            if (h <= origin.y || field[cell(p.x + j * ray.x, h, p.z + j * ray.z)]) {
              occ += weight * sq(1 - j / 12);
              break;
            }
          }
        }
        const shade = 1 - min(0.57, 0.092 * occ) * (1 - lit);
        const amber =
          exp(-2.6 * sq(y - 2.12) - 1.35 * sq(z - 1.42)) * (0.28 + 0.61 * sq(cos((x - 12) * 1.08)));
        const glow = amber * (1 - lit);
        color.setXYZ(
          i,
          paint.r * shade * (1 + glow * 0.32) + 0.068 * glow,
          paint.g * (shade * 0.95 + 0.05) * (1 + glow * 0.15) + 0.023 * glow,
          paint.b * (shade * 0.74 + 0.26) + 0.01 * glow,
        );
      }
    }
  }

  layCarpet();
  walls();
  lounge();
  frieze();
  marquee();
  prizes();
  at(0, 0, -0.066, counter);
  banks.forEach(slotBank);
  tables.forEach(roulette);
  shadeFurniture();
}
