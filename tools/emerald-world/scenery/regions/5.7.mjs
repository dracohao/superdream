// Fallarbor's Move Reminder. He stands on the north west chair tile and
// trades old techniques for Heart Scales. Local 1, his script and the party
// menu belong to the cartridge. Everything here is the study around him.
export const name = "Fallarbor Town · Move Reminder’s House";
export const indoor = true;
export const actors = { 1: 2 };

export default function moveReminder({ T, root, map, random }) {
  const { PI, sin, cos, exp, abs, min, max, hypot, floor, sqrt } = Math;
  const tau = 2 * PI,
    half = PI / 2,
    sides = [-1, 1];
  const pick = (list) => list[floor(random() * list.length)];
  const sq = (x) => x * x;
  const mix = (a, b, t) => new T.Color(a).lerp(new T.Color(b), min(1, max(0, t)));
  const light = (c, k) => new T.Color(c).multiplyScalar(k);
  const ink = 0x231d3c,
    plum = 0x4d2446,
    mahogany = 0x7d3035,
    cedar = 0xb35730;
  const chestnut = 0xca6f38,
    oak = 0xe3954c,
    maple = 0xffc26c,
    straw = 0xffdf94;
  const ivory = 0xffeecb,
    porcelain = 0xfffaea,
    brass = 0xe98f32,
    gold = 0xffc546;
  const wine = 0x8f1d46,
    rose = 0xd92f5c,
    coral = 0xff6a5e,
    petal = 0xffa48f,
    pearl = 0xffe3cf;
  const night = 0x1a2856,
    indigo = 0x28458c,
    denim = 0x3a69b8,
    sky = 0x74aeea,
    ice = 0xcdeaff;
  const silver = 0xcfdfe6,
    steel = 0x5a7090,
    copper = 0xc05c2c,
    ash = 0x9793ae;
  const forest = 0x166049,
    leaf = 0x3fa24a,
    lime = 0xa9d646,
    teal = 0x1b9490,
    mint = 0x9fe3c1;
  const south = map.height - 0.5,
    mid = (map.width - 1) / 2;
  const exit = (map.warps[0].x + map.warps[1].x) / 2;
  const deskX = 5.5,
    deskZ = 4.5;
  const lampX = 3.04,
    lampY = 1.42,
    lampZ = 0.86;

  // Compose in local frames, then pack contiguous indexed surfaces. The
  // field exporter preserves normals and linear RGB but drops scene lights.
  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, side: T.DoubleSide });
  const pos = [],
    rgb = [],
    normals = [],
    indices = [];
  let frame = new T.Matrix4();
  const p = new T.Vector3(),
    n = new T.Vector3(),
    paint = new T.Color();
  function at(x, y, z, draw, yaw = 0, pitch = 0, roll = 0, scale = 1) {
    const saved = frame;
    frame = new T.Matrix4()
      .makeRotationFromEuler(new T.Euler(pitch, yaw, roll, "YXZ"))
      .scale(p.setScalar(scale))
      .setPosition(x, y, z)
      .premultiply(saved);
    draw();
    frame = saved;
  }
  function point(x, y, z, nx, ny, nz, c, k = 1) {
    p.set(x, y, z).applyMatrix4(frame);
    n.set(nx, ny, nz).transformDirection(frame);
    paint.set(c);
    if (c === brass || c === gold || c === silver)
      k *= 0.88 + 0.42 * max(0, cos(7 * n.x + 2 * n.y - 4 * n.z)) ** 8;
    normals.push(n.x, n.y, n.z);
    rgb.push(paint.r * k, paint.g * k, paint.b * k);
    return pos.push(p.x, p.y, p.z) / 3 - 1;
  }
  function finish(label, ground = false) {
    const g = new T.BufferGeometry();
    for (const [key, a] of Object.entries({ position: pos, normal: normals, color: rgb }))
      g.setAttribute(key, new T.Float32BufferAttribute(a, 3));
    g.setIndex(indices);
    const mesh = new T.Mesh(g, material);
    mesh.name = label;
    mesh.castShadow = !ground;
    mesh.receiveShadow = true;
    if (ground) mesh.userData.fieldMaterial = 6;
    root.add(mesh);
    pos.length = normals.length = rgb.length = indices.length = 0;
  }
  function add(g, c, x = 0, y = 0, z = 0, w = 1, h = 1, d = 1) {
    const { position: a, normal: b } = g.attributes,
      start = pos.length / 3;
    for (let i = 0; i < a.count; i++)
      point(
        x + w * a.getX(i),
        y + h * a.getY(i),
        z + d * a.getZ(i),
        b.getX(i) / w,
        b.getY(i) / h,
        b.getZ(i) / d,
        c,
      );
    for (let i = 0; i < (g.index?.count ?? a.count); i++) indices.push(start + (g.index?.getX(i) ?? i));
  }
  const cube = new T.BoxGeometry(),
    bead = new T.SphereGeometry(1, 7, 4);
  const ball = new T.SphereGeometry(1, 12, 7);
  const box = (c, x, y, z, w, h, d) => add(cube, c, x, y, z, w, h, d);
  const oval = (c, x, y, z, w, h = w, d = w) => add(max(w, h, d) > 0.115 ? ball : bead, c, x, y, z, w, h, d);
  function turn(c, x, y, z, profile, count = 14) {
    add(
      new T.LatheGeometry(
        profile.map((q) => new T.Vector2(...q)),
        count,
      ),
      c,
      x,
      y,
      z,
    );
  }
  const dies = new Map();
  function disc(c, x, y, z, r, h, count = 12) {
    if (!dies.has(count)) dies.set(count, new T.CylinderGeometry(1, 1, 1, count));
    add(dies.get(count), c, x, y, z, r, h, r);
  }
  function button(c, x, y, z, r, d = 0.03, count = 12) {
    at(x, y, z, () => disc(c, 0, 0, 0, r, d, count), 0, half);
  }
  function arc(c, x, y, z, r, t, start = 0, length = tau, count = 24) {
    add(new T.TorusGeometry(r, t, 6, count, length).rotateZ(start), c, x, y, z);
  }
  function rod(c, r, a, b, segments = 7) {
    const v = new T.Vector3(...b).sub(new T.Vector3(...a));
    const center = new T.Vector3(...a).addScaledVector(v, 0.5);
    const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), v.clone().normalize());
    add(new T.CylinderGeometry(r, r, v.length(), segments, 1, true).applyQuaternion(q), c, ...center);
  }
  function bend(c, r, nodes, steps = 10) {
    const curve = new T.CatmullRomCurve3(nodes.map((v) => new T.Vector3(...v)));
    add(new T.TubeGeometry(curve, steps, r, 6), c);
  }
  function inlay(c, z, path) {
    add(new T.ShapeGeometry(new T.Shape(path.map((q) => new T.Vector2(...q)))), c, 0, 0, z);
  }
  const quad = (a, b, c, d) => indices.push(a, b, c, a, c, d);
  // A plan radius independent of the rolled lip, for thin lids, cabinetry
  // and padded upholstery. Separate top and side normals keep broad faces flat.
  function slab(c, x, y, z, w, h, d, r = 0.035) {
    // Leave at least two quantization steps between opposite fillets.
    r = min(r, w * 0.43, d * 0.43);
    const bevel = min(h * 0.39, r * 0.6),
      steps = r > 0.07 ? 4 : 2,
      count = 4 * steps;
    for (let j = 0; j < 4; j++) {
      const rim = j === 1 || j === 2,
        s = j < 2 ? -1 : 1,
        start = pos.length / 3;
      for (let i = 0; i < count; i++) {
        const k = floor(i / steps),
          a = (k + (i % steps) / (steps - 1)) * half;
        const u = sin(a),
          v = cos(a),
          radius = rim ? r : r - bevel;
        point(
          x + (k < 2 ? 1 : -1) * (w / 2 - r) + radius * u,
          y + s * (h / 2 - (rim ? bevel : 0)),
          z + (k === 0 || k === 3 ? 1 : -1) * (d / 2 - r) + radius * v,
          rim ? u : 0,
          rim ? 0 : s,
          rim ? v : 0,
          c,
          j < 2 ? 0.74 : 1,
        );
        const a0 = start + i,
          a1 = start + ((i + 1) % count);
        if (j) quad(a0 - count, a1 - count, a1, a0);
        if (!rim && i && i < count - 1) indices.push(start, s > 0 ? a0 : a1, s > 0 ? a1 : a0);
      }
    }
  }
  const panel = (c, x, y, z, w, h, d, r) => at(x, y, z, () => slab(c, 0, 0, 0, w, d, h, r), 0, half);
  // Parametric cloth, foliage and paint. The field pass draws both sides
  // of a sheet, so even a folded leaf only needs a single set of indices.
  function sheet(cols, rows, sample, flat) {
    const a = [],
      colors = [],
      ix = [];
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++) {
        const [x, y, z, c, k = 1] = sample(i / cols, j / rows, i, j);
        a.push(x, y, z);
        colors.push([c, k]);
        if (i && j) {
          const b = j * (cols + 1) + i,
            l = b - cols - 1;
          ix.push(l - 1, l, b, l - 1, b, b - 1);
        }
      }
    const g = new T.BufferGeometry();
    if (!flat) {
      g.setAttribute("position", new T.Float32BufferAttribute(a, 3));
      g.setIndex(ix);
      g.computeVertexNormals();
    }
    const base = pos.length / 3;
    for (let i = 0; i < colors.length; i++) {
      if (flat) n.set(...flat);
      else n.fromBufferAttribute(g.attributes.normal, i);
      const [c, k] = colors[i];
      point(a[3 * i], a[3 * i + 1], a[3 * i + 2], n.x, n.y, n.z, c, k);
    }
    for (const i of ix) indices.push(base + i);
  }

  function stroke(c, z, w, path) {
    for (let i = 1; i < path.length; i++) {
      const [x, y] = path[i - 1],
        [a, b] = path[i],
        t = (0.5 * w) / hypot(a - x, b - y);
      const u = (b - y) * t,
        v = (x - a) * t;
      const k = [
        [x + u, y + v],
        [a + u, b + v],
        [a - u, b - v],
        [x - u, y - v],
      ].map(([l, m]) => point(l, m, z, 0, 0, 1, c));
      quad(...k);
    }
  }

  // One curve for every heart in the house, from the rug to the ledger. The
  // cusp is at -1 and the lobes reach .7. Angles run clockwise from the cleft.
  function heart(a) {
    return [0.94 * sin(a) ** 3, (13 * cos(a) - 5 * cos(2 * a) - 2 * cos(3 * a) - cos(4 * a)) / 17];
  }
  const outline = (r, n = 28) => Array.from({ length: n }, (_, i) => heart((i * tau) / n).map((v) => v * r));
  function emblem(c, x, y, z, r, n = 20) {
    at(x, y, z, () => inlay(c, 0, outline(r, n)));
  }
  // Growth lines fan away from the cusp, as they do on a real scale. A cupped
  // body, a rolled nacre lip and a closed back all come from one surface.
  const deepScale = [0x9c0f42, 0xe92757, 0xff5d62, 0xff927f, 0xffd0b4];
  function nacre(d, dyes = deepScale) {
    const t = min(0.999, max(0, d)) * (dyes.length - 1),
      i = floor(t);
    return mix(dyes[i], dyes[i + 1], t - i);
  }
  function heartScale(x, y, z, size, { yaw = 0, pitch = 0, roll = 0, dyes = deepScale, fine = true } = {}) {
    const face = fine ? 17 : 4,
      back = [
        [1, 0.012],
        [0.995, -0.035],
        [0.9, -0.03],
        [0.5, 0.1],
        [0, 0.15],
      ];
    const rows = [
      ...Array.from({ length: face }, (_, i) => {
        const r = 0.97 * (i / face) ** 0.85;
        return [r, 0.31 * (1 - r * r) ** 0.8 + 0.016];
      }),
      ...back,
    ];
    at(
      x,
      y,
      z,
      () =>
        sheet(fine ? 60 : 20, rows.length - 1, (u, v, i, j) => {
          const [r, h] = rows[j],
            [a, b] = heart(u * tau);
          const px = r * a,
            py = r * b,
            d = hypot(px, py + 1) / 1.72;
          const ridge = fine && j < face ? cos(d * 58) * (1 - 0.6 * (r > 0.93)) : 0;
          const glint =
            exp(-sq((px + 0.34) * 4.6) - sq((py - 0.3) * 4.2)) +
            0.44 * exp(-sq((px - 0.42) * 6) - sq((py - 0.02) * 5));
          const c = nacre(
            0.04 + 0.8 * d + 0.22 * (r > 0.9) + 0.04 * sin(5 * a + b * 7) + 0.045 * ridge,
            dyes,
          );
          if (j < face) c.lerp(new T.Color(porcelain), 0.42 * glint);
          return [px, py, h + 0.012 * ridge, c, (j > face ? 0.52 : 1) * (0.96 + 0.17 * ridge + 0.22 * glint)];
        }),
      yaw,
      pitch,
      roll,
      size,
    );
  }

  // The four families on his cards, the slate and the box spines.
  const types = [
    [
      0xff7a2c,
      0xffd65a,
      [
        [0, -0.5],
        [0.3, -0.38],
        [0.38, -0.06],
        [0.27, 0.2],
        [0.2, 0.06],
        [0.08, 0.27],
        [0.05, 0.56],
        [-0.17, 0.28],
        [-0.36, 0.02],
        [-0.36, -0.28],
        [-0.2, -0.46],
      ],
    ],
    [
      0x3f9bf0,
      0xc4f3ff,
      [
        [0, 0.58],
        [0.17, 0.23],
        [0.34, -0.05],
        [0.35, -0.27],
        [0.2, -0.46],
        [0, -0.52],
        [-0.2, -0.46],
        [-0.35, -0.27],
        [-0.34, -0.05],
        [-0.17, 0.23],
      ],
    ],
    [
      0x57b944,
      0xd9f17c,
      [
        [-0.4, -0.46],
        [-0.2, -0.42],
        [0.12, -0.36],
        [0.36, -0.09],
        [0.42, 0.44],
        [0.05, 0.36],
        [-0.25, 0.17],
        [-0.36, -0.12],
        [-0.31, -0.34],
      ],
    ],
    [
      0xffc22b,
      0xfff2a4,
      [
        [0.1, 0.56],
        [-0.33, -0.05],
        [-0.05, -0.05],
        [-0.15, -0.56],
        [0.35, 0.11],
        [0.07, 0.11],
        [0.29, 0.56],
      ],
    ],
  ];
  function glyph(kind, x, y, z, r, c = types[kind][0]) {
    at(x, y, z, () => {
      inlay(
        c,
        0,
        types[kind][2].map(([a, b]) => [a * r, b * r]),
      );
      inlay(
        types[kind][1],
        0.004,
        types[kind][2].map(([a, b]) => [a * r * 0.46, (b - 0.16) * r * 0.46]),
      );
    });
  }

  // Three casements throw three warm lights across the honey boards. The
  // pink fanlight over the middle one leaves a blush at the far end.
  const slant = (z) => 0.3 * (z - 0.36);
  function sun(x, z) {
    const u = x - mid + slant(z);
    const lane = (a, w) => exp(-(((u - a) / w) ** 6));
    const long = exp(-(((z - 2.72) / 1.62) ** 6)),
      short = exp(-(((z - 2.42) / 1.26) ** 6));
    const bars = 1 - 0.55 * exp(-sq((z - 2.62) * 13));
    return (lane(0, 0.5) * long + 0.86 * (lane(-0.99, 0.31) + lane(0.99, 0.31)) * short) * bars;
  }
  function floorLight(x, z) {
    const rim = min(x + 0.5, 10.5 - x, south - z, z - 1.23);
    const table = hypot(max(0, abs(x - deskX) - 0.68), max(0, abs(z - deskZ) - 0.67));
    const pot = hypot(abs(x - mid) - 5, z - 7);
    const glow = exp(-0.25 * sq(x - exit) - 3.8 * sq(south - z)),
      lamp = exp(-0.5 * sq(x - lampX) - 0.9 * sq(z - 1.7));
    return (
      (0.76 +
        0.13 * cos((x - 4.4) * 0.66) * cos((z - 4) * 0.86) +
        sun(x, z) * 1.5 +
        glow * 0.5 +
        lamp * 0.3) *
      (1 - 0.74 * exp(-max(0, rim) * 3.5)) *
      (1 - 0.64 * exp(-table * table * 5)) *
      (1 - 0.82 * exp(-pot * pot * 5))
    );
  }
  const blush = (c, x, z) =>
    mix(c, 0xff9c8c, 0.6 * exp(-sq((x - mid + slant(z)) * 1.7) - sq((z - 3.98) * 1.9)));

  function boards() {
    // Wide planks, pegged at every butt, inside a border of dark walnut.
    const west = -0.18,
      east = 10.18,
      north = 1.3,
      front = south - 0.3,
      rows = 12;
    const pitch = (front - north) / rows;
    for (let row = 0; row < rows; row++) {
      const z = front - (row + 0.5) * pitch;
      for (let a = west; a < east;) {
        let b = a + 2.2 + random() * 2.5;
        if (b > east - 1.1) b = east;
        const wood = pick([0xf0a458, 0xf6b062, 0xfabb70, 0xeda055, 0xf4ab64]);
        const cols = Math.ceil((b - a) * 6) + 2,
          phase = random() * 6,
          h = pitch / 2;
        const knot = a + (0.24 + 0.5 * random()) * (b - a),
          eye = z + (random() - 0.5) * 0.17,
          eyes = random() < 0.38;
        sheet(
          cols,
          8,
          (u, v, i, j) => {
            const x = !i ? a : i === cols ? b : a + 0.013 + ((b - a - 0.026) * (i - 1)) / (cols - 2);
            const w = z + h * [1, 0.93, 0.66, 0.33, 0, -0.33, -0.66, -0.93, -1][j];
            const seam = !i || i === cols || !j || j === 8;
            // The cathedral grain opens around a knot rather than crossing it.
            const pull = eyes
              ? 0.16 * exp(-sq((x - knot) * 3.4)) * Math.sign(w - eye) * exp(-abs(w - eye) * 7)
              : 0;
            const grain =
              1 +
              0.055 * sin((w - pull) * 52 + 1.1 * sin(x * 1.4 + phase) + phase) +
              0.035 * sin(x * 5 + w * 21 + phase);
            return [
              x,
              seam ? -0.01 : 0,
              w,
              blush(wood, x, w),
              (seam ? 0.47 : j === 1 ? 1.1 : 1) * grain * floorLight(x, w),
            ];
          },
          [0, 1, 0],
        );
        if (eyes)
          for (const [r, c, y] of [
            [1, 0xd98645, 0.002],
            [0.52, 0xa95b34, 0.004],
          ])
            sheet(
              16,
              1,
              (u, v) => {
                const x = knot + r * 0.074 * v * cos(u * tau),
                  w = eye + r * 0.03 * v * sin(u * tau);
                return [x, y, w, c, floorLight(x, w)];
              },
              [0, 1, 0],
            );
        for (let k = 0; k < 5; k++) {
          const len = (b - a) * (0.14 + 0.3 * random()),
            start = a + (b - a - len) * random();
          const t = z + h * 0.34 * (k - 2) + (random() - 0.5) * 0.05;
          sheet(
            6,
            1,
            (u, v) => {
              const x = start + u * len,
                w = t + 0.012 * sin(4 * u + x) + (0.5 - v) * (0.002 + 0.015 * sin(PI * u));
              return [x, 0.003, w, k % 2 ? 0xdd9049 : 0xffcd85, floorLight(x, w)];
            },
            [0, 1, 0],
          );
        }
        for (const x of [a + 0.1, b - 0.1])
          for (const s of sides) {
            const w = z + s * h * 0.55;
            at(
              x,
              0.003,
              w,
              () =>
                inlay(
                  light(mahogany, floorLight(x, w) * 1.2),
                  0,
                  Array.from({ length: 8 }, (_, i) => [0.021 * cos((i * PI) / 4), 0.021 * sin((i * PI) / 4)]),
                ),
              0,
              -half,
            );
          }
        a = b;
      }
    }
    // The walnut border meets on true mitres, with a hairline of maple.
    const frames = [
      [0, -0.013, 0.45],
      [0.014, 0, 0.95],
      [0.21, 0, 1],
      [0.226, 0.001, 1.25],
      [0.258, 0.001, 1.2],
      [0.27, 0, 0.9],
      [0.34, 0, 0.6],
    ];
    const cx = mid,
      cz = (north + front) / 2,
      W = (east - west) / 2 + 0.32,
      D = (front - north) / 2 + 0.3;
    for (let q = 0; q < 4; q++)
      sheet(
        60,
        frames.length - 1,
        (u, v, i, j) => {
          const [r, y, k] = frames[j],
            s = q < 2 ? 1 : -1,
            t = 2 * u - 1;
          const x = cx + (q % 2 ? s * (W - r) : t * (W - r) * s),
            z = cz + (q % 2 ? -s * t * (D - r) : s * (D - r));
          const g = 1 + 0.08 * sin((q % 2 ? z : x) * 9 + r * 80);
          return [
            x,
            y + 0.002,
            z,
            j > 2 && j < 5 ? maple : 0x9c4a34,
            k * g * floorLight(x, min(z, south - 0.12)),
          ];
        },
        [0, 1, 0],
      );
    finish("Pegged honey planks • light from three casements", true);
  }

  function rug() {
    // A Heart Scale five tiles across, tufted along its own growth lines.
    const cx = deskX,
      cz = 4.42,
      W = 2.72,
      D = 2.42;
    const place = (a, r) => {
      const [x, y] = heart(a);
      return [cx + W * x * r, cz - D * (y + 0.12) * r + 0.02];
    };
    const bands = [
      0, 0.12, 0.24, 0.35, 0.45, 0.54, 0.62, 0.69, 0.75, 0.8, 0.838, 0.846, 0.868, 0.876, 0.925, 0.932, 0.968,
      0.975, 1,
    ];
    sheet(
      156,
      bands.length - 1,
      (u, v, i, j) => {
        const r = bands[j],
          [a, b] = heart(u * tau),
          [x, z] = place(u * tau, r);
        const d = hypot(r * a, r * b + 1) / 1.7;
        let c,
          k = 1;
        if (j < 11) {
          c = nacre(0.13 + 0.72 * d, [0xa81a4b, 0xdf3a5e, 0xf7685f, 0xff957e, 0xffba9c]);
          k = 1 + 0.13 * cos(d * 58);
        } else if (j < 13) c = mix(gold, straw, 0.4);
        else if (j < 15) c = mix(indigo, night, 0.25);
        else if (j < 17) c = ivory;
        else c = wine;
        const pile = 1 + 0.045 * (i % 2 ? 1 : -1);
        const dx = abs(x - deskX),
          dz = abs(z - deskZ);
        const feet =
          exp(-91 * (sq(dx - 0.477) + sq(dz - 0.719))) + 0.6 * exp(-80 * (sq(dx - 0.819) + sq(dz - 0.61)));
        return [
          x,
          j === bands.length - 1 ? 0.004 : 0.012,
          z,
          c,
          k * pile * floorLight(x, z) * (1.02 - 0.7 * feet),
        ];
      },
      [0, 1, 0],
    );
    // Raised cream veins and small stitched scales around the blue border.
    for (let j = -4; j <= 4; j++) {
      const tip = place(PI, 0.79),
        [ex, ez] = place(PI + PI + j * 0.42, 0.77);
      sheet(
        18,
        1,
        (u, v) => {
          const t = 0.06 + 0.9 * u,
            x = tip[0] + (ex - tip[0]) * t,
            z = tip[1] + (ez - tip[1]) * t;
          const w = 0.031 * sin(PI * u) ** 0.7 * (v - 0.5);
          return [x + w, 0.0155, z, 0xffd6b8, floorLight(x, z) * 0.98];
        },
        [0, 1, 0],
      );
    }
    for (let j = 0; j < 44; j++) {
      const a = (tau * (j + 0.5)) / 44,
        [x, z] = place(a, 0.9),
        [b, c] = place(a + 0.02, 0.9);
      const dye = light(j % 2 ? petal : straw, floorLight(x, z) * 1.05);
      at(x, 0.0165, z, () => inlay(dye, 0, outline(0.068, 14)), 0, -half, 0);
    }
    finish("Heart Scale rug • tufted growth lines", true);
  }

  function threshold() {
    at(exit, 0, south - 0.46, () => {
      for (const [c, w, d, y] of [
        [night, 2, 0.9, 0.006],
        [denim, 1.95, 0.85, 0.009],
        [straw, 1.83, 0.74, 0.012],
        [indigo, 1.77, 0.68, 0.015],
      ])
        slab(c, 0, y, 0, w, 0.006, d, 0.095);
      for (const s of sides) {
        for (let i = -4; i <= 4; i++)
          box(i % 2 ? straw : sky, s * 0.991, 0.009, i * 0.078, 0.103, 0.013, 0.034);
        // A heart over a chevron marks each of the two adjoining warps.
        at(
          0.47 * s,
          0.021,
          0,
          () => {
            inlay(night, 0, [
              [-0.27, 0.02],
              [0, -0.245],
              [0.27, 0.02],
              [0.16, 0.075],
              [0, -0.08],
              [-0.16, 0.075],
            ]);
            inlay(straw, 0.003, [
              [-0.27, 0.05],
              [0, -0.215],
              [0.27, 0.05],
              [0.16, 0.105],
              [0, -0.05],
              [-0.16, 0.105],
            ]);
            emblem(coral, 0, 0.17, 0.004, 0.12);
          },
          0,
          -half,
        );
      }
    });
    finish("Indigo door mat • paired hearts and chevrons", true);
    for (const [i, w] of [2.05, 2.21, 2.36].entries()) {
      slab(plum, exit, -0.118 - i * 0.158, south + 0.15 + i * 0.185, w, 0.19, 0.37, 0.051);
      slab(
        i ? chestnut : oak,
        exit,
        -0.038 - i * 0.158,
        south + 0.15 + i * 0.185,
        w + 0.045,
        0.065,
        0.37,
        0.044,
      );
    }
    slab(brass, exit, -0.003, south + 0.07, 1.86, 0.012, 0.06);
    finish("Worn front steps");
  }

  function finial(x, y, z, r) {
    disc(brass, x, y + 0.02, z, r * 1.15, 0.045, 14);
    disc(night, x, y + 0.047, z, r * 0.95, 0.02, 14);
    at(x, y + 0.05, z + 0.02, () => heartScale(0, 0, 0, r * 0.74, { fine: false }), 0, -half);
  }
  function shell() {
    slab(ink, mid, -0.36, 3.82, 11.69, 0.39, 8.01, 0.19);
    slab(plum, mid, -0.212, 3.82, 11.59, 0.23, 7.92, 0.13);
    slab(brass, mid, -0.21, 3.82, 11.61, 0.048, 7.94, 0.14);
    slab(ink, mid, -0.073, 3.91, 11.31, 0.116, 7.52, 0.084);
    slab(night, mid, 1.53, 0.074, 11.49, 3.22, 0.406, 0.092);
    sheet(
      90,
      24,
      (u, v) => {
        const x = u * 11 - 0.5,
          y = v * 3.1;
        const trowel =
          0.92 + 0.06 * sin(3 * x + 2.2 * y) * cos(y * 3 - x) + 0.03 * cos(x * 23 + 5 * sin(y * 4));
        const day = 0.26 * exp(-sq((x - mid) * 0.5) - sq(y - 2));
        return [
          x,
          y,
          0.284,
          mix(0xffd9a8, 0xffc7a4, v * 0.7),
          (trowel + day) * (1 - 0.44 * exp(-6 * (3.1 - y))),
        ];
      },
      [0, 0, 1],
    );
    // Stencilled scales. Alternate rows sit in the gaps of the one below.
    for (let j = 0; j < 6; j++)
      for (let i = 0; i < 30; i++) {
        const x = -0.3 + 0.37 * i + (j % 2) * 0.185,
          y = 1.36 + 0.29 * j;
        if (x > 10.4 || abs(x - mid) < 1.45) continue;
        emblem(j % 2 ? 0xf0b48c : 0xf6bf98, x, y, 0.289, 0.052, 12);
      }
    for (const [y, z, w, h, d, c] of [
      [0.53, 0.316, 11, 1.06, 0.056, night],
      [1.046, 0.357, 11, 0.154, 0.142, indigo],
      [1.119, 0.366, 11, 0.048, 0.16, maple],
      [2.933, 0.318, 11.24, 0.173, 0.162, plum],
      [3.027, 0.304, 11.43, 0.127, 0.307, cedar],
      [3.12, 0.156, 11.56, 0.154, 0.62, night],
      [3.222, 0.158, 11.68, 0.083, 0.675, indigo],
      [3.273, 0.178, 11.58, 0.044, 0.469, denim],
      [3.298, 0.326, 11.51, 0.011, 0.046, gold],
    ])
      slab(c, mid, y, z, w, h, d);
    // A frieze of overlapping slate scales rides on the blue ridge board.
    for (let i = 0; i < 46; i++) {
      const x = mid + (i - 22.5) * 0.247;
      at(x, 3.318, 0.1, () =>
        sheet(6, 3, (u, v) => {
          const a = (u - 0.5) * 2,
            l = v * sqrt(max(0, 1 - a * a * 0.96));
          return [
            a * 0.135,
            0.016 + 0.02 * (1 - a * a) - 0.012 * v,
            0.24 * l,
            i % 3 ? denim : 0x4f80cc,
            0.78 + 0.36 * v,
          ];
        }),
      );
    }
    for (const s of sides) {
      const x = mid + s * 5.703;
      slab(night, x, 0.15, 3.89, 0.397, 0.53, 7.52, 0.072);
      slab(indigo, x, 0.334, 3.89, 0.377, 0.132, 7.52);
      slab(mahogany, x, 0.434, 3.89, 0.393, 0.128, 7.56);
      slab(chestnut, x, 0.517, 3.89, 0.357, 0.074, 7.56);
      box(maple, x - s * 0.09, 0.558, 3.89, 0.041, 0.012, 7.39);
      slab(plum, x, 1.58, 0.33, 0.33, 3.24, 0.564, 0.058);
      slab(cedar, x, 1.568, 0.632, 0.236, 3.093, 0.095);
      // Carved brackets finish in a small scroll below the crown.
      for (const [z, c, r] of [
        [0.456, mahogany, 0.105],
        [0.568, maple, 0.024],
      ])
        bend(
          c,
          r,
          [
            [x, 1.5, z],
            [x - s * 0.05, 2.14, z],
            [x - s * 0.21, 2.6, z],
            [x - s * 0.55, 2.84, z],
            [x - s * 0.8, 3.05, z - 0.15],
          ],
          14,
        );
      bend(
        oak,
        0.036,
        [
          [x - s * 0.15, 2.1, 0.6],
          [x - s * 0.31, 2.2, 0.6],
          [x - s * 0.34, 2.38, 0.6],
          [x - s * 0.21, 2.4, 0.6],
          [x - s * 0.2, 2.29, 0.6],
        ],
        14,
      );
      for (const z of [1.119, 4.09, 7.49]) {
        slab(plum, x, 0.345, z, 0.359, 0.758, 0.369, 0.062);
        slab(copper, x, 0.558, z, 0.383, 0.107, 0.408, 0.065);
        slab(oak, x, 0.706, z, 0.392, 0.133, 0.407, 0.068);
        finial(x, 0.775, z, 0.13);
      }
      const a = s < 0 ? -0.59 : exit + 1,
        b = s < 0 ? exit - 1 : 10.59;
      slab(night, (a + b) / 2, 0.033, 7.625, b - a, 0.217, 0.229);
      slab(mahogany, (a + b) / 2, 0.146, 7.625, b - a, 0.073, 0.236);
      slab(oak, (a + b) / 2, 0.188, 7.633, b - a, 0.038, 0.208);
      box(cedar, (a + b) / 2, 0.212, 7.633, b - a - 0.088, 0.013, 0.043);
      slab(plum, exit + s * 1.102, 0.121, 7.652, 0.213, 0.355, 0.277);
      slab(gold, exit + s * 1.102, 0.319, 7.652, 0.218, 0.045, 0.277);
      finial(exit + s * 1.102, 0.34, 7.652, 0.083);
    }
    for (const x of [1.012, 6.56, 8.566]) {
      at(x, 0.219, 7.633, () => {
        slab(brass, 0, 0, 0, 0.29, 0.014, 0.12, 0.05);
        at(0, 0.01, 0.005, () => emblem(wine, 0, 0, 0, 0.042, 14), 0, -half);
      });
    }
    for (const s of sides)
      for (const z of [2.555, 5.748])
        at(mid + s * 5.703, 0.562, z, () => {
          slab(brass, 0, 0, 0, 0.2, 0.02, 0.34, 0.07);
          at(0, 0.013, 0.01, () => emblem(wine, 0, 0, 0, 0.063, 14), 0, -half);
        });
    finish("Indigo cutaway • carved brackets and scale finials");
  }

  // Mt. Chimney from the west. The mountain smokes, and the ash that gives
  // Fallarbor its pale fields drifts through the middle casement.
  const lights = [
    [-0.99, 0.37, 2.2, 0.16],
    [0, 0.545, 2.42, 0.4],
    [0.99, 0.37, 2.2, 0.16],
  ];
  function window() {
    const sill = 1.075;
    at(mid, 0, 0.312, () => {
      for (const [cx, r, spring, rise] of lights) {
        const crown = (x) => spring + rise * sqrt(max(0, 1 - sq((x - cx) / r)));
        sheet(
          22,
          12,
          (u, v) => {
            const x = cx + (2 * u - 1) * r,
              y = sill + v * (crown(x) - sill);
            return [x, y, 0, mix(0xffe3b4, 0x5bb7f2, (y - 1.5) / 1.1), 1.5];
          },
          [0, 0, 1],
        );
        const ridge = (h, z, near, far, k = 1) =>
          sheet(
            28,
            3,
            (u, v) => {
              const x = cx + (2 * u - 1) * r,
                top = min(crown(x), h(x));
              return [x, sill + max(0.01, top - sill) * v, z, mix(near, far, v), k];
            },
            [0, 0, 1],
          );
        const cone = (x) => 1.62 + 0.72 * exp(-abs(x - 0.1) * 1.55) - 0.1 * exp(-sq((x - 0.1) * 11));
        ridge(cone, 0.03, 0xa7aec4, 0x9a8296, 1.1);
        sheet(
          20,
          12,
          (u, v) => {
            // Sunlit eastern flank with paler ash caught in its gullies.
            const edge = 0.12 + 0.24 * (1 - v) + 0.035 * sin(v * 19),
              x = max(cx - r, min(cx + r, edge + (1.36 - edge) * u)),
              y = 1.5 + (cone(x) - 1.5) * v;
            return [x, y, 0.034, mix(0xb9b4c4, 0xd2a9a0, v), 0.98 + 0.13 * sin(x * 31 - y * 9)];
          },
          [0, 0, 1],
        );
        ridge((x) => 1.62 + 0.09 * sin(3.1 * x + 2) + 0.04 * sin(9 * x), 0.055, 0x6ba6a0, 0x87a8c4, 1.04);
        ridge((x) => 1.46 + 0.07 * sin(3.7 * x) + 0.025 * cos(13 * x), 0.08, 0x5fae72, 0xb5cfa6, 1.03);
        ridge((x) => 1.27 + 0.05 * cos(4.3 * x + 1), 0.1, 0x8d92a6, 0xe8e4e0, 1.05);
      }
      // Lava-lit notch, a leaning column of smoke and the fall of ash.
      inlay(0xffb65c, 0.034, [
        [-0.02, 2.215],
        [0.055, 2.245],
        [0.15, 2.245],
        [0.21, 2.2],
        [0.1, 2.17],
      ]);
      for (let i = 0; i < 9; i++) {
        const t = i / 8,
          x = 0.1 + 0.34 * t * t,
          y = 2.27 + 0.42 * t;
        if (abs(x) < 0.44)
          oval(mix(0xb39ab8, 0xfff4ea, 0.25 + 0.7 * t), x, y, 0.04, 0.06 + 0.09 * t, 0.05 + 0.05 * t, 0.008);
      }
      for (let i = 0; i < 34; i++) {
        const [cx, r] = lights[i % 3],
          x = cx + (random() * 2 - 1) * r * 0.8,
          y = 1.3 + random() * 0.88;
        fleck(x, y, 0.12, 0.007 + 0.01 * random());
      }
      for (let i = 0; i < 14; i++) {
        const [cx, r] = lights[i % 3];
        const x = cx + (((i * 0.618) % 1) * 2 - 1) * r * 0.82;
        oval(
          pick([0x6fa07e, 0xa9bf97, 0x8fb487, 0xd3d8c6]),
          x,
          1.13 + 0.05 * random(),
          0.125,
          0.105,
          0.082 + 0.05 * random(),
          0.024,
        );
      }
      // The fanlight carries a real scale leaded into a ring of rose glass.
      const [, r, spring, rise] = lights[1];
      sheet(
        24,
        3,
        (u, v) => {
          const a = PI * u,
            k = 0.04 + 0.96 * v;
          return [
            r * cos(a) * k,
            spring + 0.012 + rise * sin(a) * k,
            0.135,
            mix(0xff5f86, 0xffc48f, v),
            1.32 + 0.3 * sin(a),
          ];
        },
        [0, 0, 1],
      );
      for (let i = 1; i < 6; i++) {
        const a = (PI * i) / 6;
        rod(
          plum,
          0.012,
          [r * 0.33 * cos(a), spring + rise * 0.33 * sin(a), 0.146],
          [r * cos(a), spring + rise * sin(a), 0.146],
          6,
        );
      }
      heartScale(0, spring + 0.13, 0.13, 0.155);

      for (const [cx, w, s, h] of lights) {
        const frame = (c, o, t, z) =>
          sheet(22, 4, (u, v) => {
            const a = PI * u,
              q = v * tau;
            return [cx + (w + o + t * cos(q)) * cos(a), s + (h + o + t * cos(q)) * sin(a), z + t * sin(q), c];
          });
        frame(mahogany, 0.05, 0.07, 0.12);
        frame(oak, 0.02, 0.043, 0.185);
        frame(maple, -0.02, 0.02, 0.206);
        for (const e of sides) {
          slab(mahogany, cx + e * (w + 0.05), (sill + s) / 2, 0.12, 0.14, s - sill, 0.15);
          slab(oak, cx + e * (w + 0.02), (sill + s) / 2, 0.185, 0.086, s - sill, 0.09);
          slab(maple, cx + e * (w - 0.02), (sill + s) / 2, 0.206, 0.034, s - sill, 0.046);
        }
        panel(oak, cx, s, 0.17, w * 2, 0.06, 0.075, 0.02);
        panel(oak, cx, sill + 0.44, 0.16, w * 2, 0.038, 0.05, 0.015);
        panel(oak, cx, (sill + s) / 2, 0.16, 0.038, s - sill, 0.05, 0.015);
        slab(mahogany, cx, sill + 0.02, 0.15, w * 2 + 0.1, 0.075, 0.14);
      }
      for (const s of sides) {
        button(brass, s * 0.545 + s * 0.02, 1.62, 0.245, 0.03, 0.05, 10);
        rod(gold, 0.014, [s * 0.565, 1.62, 0.27], [s * 0.565, 1.51, 0.285], 6);
      }
      slab(mahogany, 0, 1.0, 0.25, 3.06, 0.13, 0.5, 0.07);
      slab(oak, 0, 1.065, 0.25, 3.14, 0.06, 0.54, 0.06);
      slab(maple, 0, 1.085, 0.49, 3.05, 0.03, 0.03);
    });
    finish("Three casements on the ash fields • leaded Heart Scale");
  }
  function fleck(x, y, z, r) {
    const k = [
      [r, 0],
      [0, r],
      [-r, 0],
      [0, -r],
    ].map(([a, b]) => point(x + a, y + b, z, 0, 0, 1, porcelain, 1.35));
    quad(...k);
  }

  function drapes() {
    const pole = 2.9,
      z0 = 0.74;
    rod(plum, 0.034, [3.2, pole, z0], [6.8, pole, z0], 10);
    for (const s of sides) {
      heartScale(mid + s * 1.88, pole + 0.02, z0, 0.115, { fine: false });
      const fold = (u, v) => {
        const t = s * (u - 0.5),
          pinch = exp(-sq((v - 0.36) * 4.6));
        const ripple = sin(t * 4.5 * tau + 0.5 * v);
        const x = mid + s * (1.515 + 0.1 * pinch) + t * (0.42 + 0.08 * v - 0.3 * pinch);
        return [
          x,
          1.13 + v * 1.75 + 0.02 * ripple * exp(-9 * v),
          z0 + 0.02 + (0.02 + 0.04 * (1 - pinch)) * ripple + 0.06 * (1 - pinch) * (1 - v),
          ripple,
        ];
      };
      sheet(30, 20, (u, v, i, j) => {
        const [x, y, z, k] = fold(u, v);
        const c = j < 3 ? (j === 1 ? gold : wine) : mix(rose, coral, 0.5 + 0.4 * k);
        return [x, y, z, c, (0.82 + 0.24 * k) * (0.78 + 0.28 * v)];
      });
      oval(gold, mid + s * 1.615, 1.76, z0 + 0.04, 0.12, 0.04, 0.1);
      heartScale(mid + s * 1.615, 1.77, z0 + 0.13, 0.09, { fine: false });
    }
    // The valance is cut as three courses of scales, each lapping the next.
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < 17 - (j % 2); i++) {
        const x = mid + (i - (16 - (j % 2)) / 2) * 0.204;
        const y = pole + 0.05 - 0.09 * (1 - j),
          dyes = [
            [rose, coral],
            [coral, 0xffa06a],
          ][j];
        at(x, y, z0 + 0.05 + 0.024 * j, () =>
          sheet(8, 6, (u, v) => {
            const a = 2 * u - 1,
              l = v * sqrt(max(0, 1 - a * a * 0.95));
            return [
              a * 0.112,
              -0.19 * l,
              0.03 * (1 - a * a) + 0.018 * v,
              v > 0.8 ? 0xffd9a0 : mix(dyes[0], dyes[1], v),
              1.15 + 0.55 * v,
            ];
          }),
        );
      }
    finish("Rose drapes • scale valance");
  }

  // Curved blades with a raised midrib.
  function tuft(
    x,
    y,
    z,
    size,
    count = 17,
    greens = [
      [0x137652, 0x2d9951, 0x42a345],
      [0x7ac53a, 0x67bb3c, 0xb5d744],
    ],
  ) {
    for (let j = 0; j < count; j++) {
      const a = 2.4 * j,
        t = j / count;
      const reach = size * (0.91 - 0.67 * t) * (0.81 + 0.26 * random()),
        rise = size * (0.18 + 1.16 * t);
      const bow = size * (0.5 - 0.34 * t),
        width = size * (0.122 + 0.135 * random());
      const c = pick(greens[t < 0.48 ? 0 : 1]);
      sheet(2, 5, (u, v, i) => {
        const l = (0.04 + v) * reach,
          k = (2 * u - 1) * (0.004 + width * sin(v * PI) ** 0.78);
        return [
          x + l * cos(a) - k * sin(a),
          y + rise * v + bow * sin(PI * v) - 0.48 * abs(k),
          z + l * sin(a) + k * cos(a),
          c,
          (0.55 + 0.6 * v) * (i === 1 ? 1.18 : 0.83),
        ];
      });
    }
  }
  function pot(x, y, z, r, color, trim = gold) {
    at(
      x,
      y,
      z,
      () => {
        turn(
          color,
          0,
          0,
          0,
          [
            [0.59, 0],
            [0.72, 0.055],
            [0.769, 0.19],
            [0.96, 1.019],
            [0.904, 1.191],
            [0.805, 1.198],
            [0.75, 0.911],
          ],
          18,
        );
        turn(
          trim,
          0,
          0,
          0,
          [
            [0.838, 0.47],
            [0.87, 0.51],
            [0.88, 0.588],
            [0.849, 0.619],
          ],
          18,
        );
        turn(
          color,
          0,
          0,
          0,
          [
            [0.93, 0.947],
            [1, 0.993],
            [1.012, 1.134],
            [0.967, 1.176],
            [0.884, 1.196],
          ],
          18,
        );
        disc(plum, 0, 1.114, 0, 0.862, 0.094, 14);
      },
      0,
      0,
      0,
      r,
    );
  }
  function vineHearts(nodes, count, greens = [0x187b56, 0x30a852, 0x63c336, 0x9cd747]) {
    bend(0x4c993a, 0.013, nodes, count + 3);
    const stem = new T.CatmullRomCurve3(nodes.map((q) => new T.Vector3(...q)));
    for (let j = 1; j <= count; j++) {
      const t = j / count,
        base = stem.getPointAt(t),
        c = pick(greens);
      at(
        ...base,
        () =>
          sheet(10, 3, (u, v) => {
            const [a, b] = heart(u * tau),
              r = 0.1 * v;
            return [r * a, -0.09 + r * b, 0.045 + 0.02 * (1 - v * v) - 0.3 * r * abs(a), c, 0.82 + 0.42 * v];
          }),
        0,
        -0.3 - 0.3 * sin(11 * t),
        (j % 2 ? 1 : -1) * (0.7 + 0.4 * sin(t * 5)),
        1.05 - 0.25 * t,
      );
    }
  }

  // The clipped trees flanking the south wall, grown as string of hearts.
  function garden() {
    for (const s of sides) {
      const x = mid + s * 5.03,
        z = 7.06;
      disc(plum, x, 0.03, z, 0.37, 0.06, 18);
      disc(copper, x, 0.07, z, 0.385, 0.04, 18);
      pot(x, 0.09, z, 0.33, indigo);
      for (let i = 0; i < 9; i++) {
        const a = (tau * i) / 9;
        at(
          x + 0.31 * sin(a),
          0.36,
          z + 0.31 * cos(a),
          () =>
            inlay(i % 3 ? sky : straw, 0.006, [
              [-0.03, 0],
              [0, 0.055],
              [0.03, 0],
              [0, -0.055],
            ]),
          a,
          -0.14,
        );
      }
      for (let i = 0; i < 3; i++) {
        const a = (tau * i) / 3;
        bend(
          [cedar, chestnut, mahogany][i],
          0.03,
          Array.from({ length: 9 }, (_, j) => {
            const b = a + j * 0.85;
            return [x + 0.045 * cos(b), 0.44 + 0.052 * j, z + 0.045 * sin(b)];
          }),
          16,
        );
      }
      tuft(x, 0.44, z, 0.2, 12);
      const crown = 1.12;
      oval(0x3f8f3c, x, crown, z, 0.25, 0.235, 0.25);
      for (let j = 0; j < 78; j++) {
        const h = 1 - (2 * (j + 0.5)) / 78,
          r = sqrt(1 - h * h),
          a = 2.4 * j;
        const c = mix(
          pick([0x1c7a4c, 0x3a9d47, 0x2c8c50]),
          pick([0x9ed544, 0xc4e45c]),
          0.12 + 0.8 * sq((h + 1) / 2),
        );
        at(
          x + 0.235 * r * sin(a),
          crown + 0.22 * h,
          z + 0.235 * r * cos(a),
          () =>
            sheet(8, 2, (u, v) => {
              const [m, n] = heart(u * tau),
                l = 0.097 * v;
              return [l * m, -0.05 + l * n, 0.055 + 0.026 * (1 - v * v), c, 0.66 + 0.5 * v];
            }),
          a,
          -Math.asin(h) * 0.9 - 0.12 + 0.14 * sin(j * 7),
          0.35 * sin(j * 5),
        );
      }
      for (let j = 0; j < 11; j++) {
        const a = 2.4 * j + s,
          h = -0.3 + 0.115 * j,
          r = sqrt(1 - h * h) * 0.3;
        at(
          x + r * sin(a),
          crown + 0.285 * h,
          z + r * cos(a),
          () => {
            for (let k = 0; k < 5; k++)
              at(
                0,
                0,
                0,
                () => oval(j % 3 ? petal : porcelain, 0, 0.036, 0, 0.026, 0.036, 0.018),
                0,
                0,
                (tau * k) / 5,
              );
            oval(gold, 0, 0, 0.014, 0.02);
          },
          a,
          -h * 0.9,
        );
      }
    }
    finish("Clipped heartleaf trees in indigo pots");
  }

  function books(x, y, z, colors, tall = 1) {
    for (const [i, c] of colors.entries()) {
      const h = (0.219 + 0.131 * random()) * tall,
        w = 0.06 + 0.03 * random();
      const u = x + w / 2,
        v = z - 0.136 + 0.04 * random();
      slab(c, u, y + h / 2, v, w, h, 0.264, 0.012);
      for (const f of [0.2, 0.8]) box(gold, u, y + h * f, v + 0.133, w * 0.9, 0.014, 0.008);
      if (i % 3 === 1 && w > 0.07) emblem(ivory, u, y + h * 0.52, v + 0.1345, w * 0.33, 12);
      else box(ivory, u, y + h * 0.5, v + 0.133, w * 0.42, h * 0.26, 0.005);
      box(ivory, u, y + h, v, w * 0.71, 0.006, 0.221);
      x += w + 0.008;
    }
    return x;
  }
  // Knife work. A row of shallow V cuts reads as a lit groove in the timber.
  function carve(x, y, z, w, h, c = maple, dark = plum) {
    at(x, y, z, () => {
      emblem(dark, 0, 0.005, 0, h * 0.56, 22);
      emblem(c, 0, 0.005, 0.003, h * 0.44, 22);
      emblem(dark, 0, 0.012, 0.006, h * 0.24, 16);
      for (const s of sides) {
        const reach = w / 2 - h * 0.5,
          leafy = min(1, h / 0.13),
          turns = max(1.5, (reach / h) * 0.32);
        const vine = Array.from({ length: 21 }, (_, i) => {
          const t = i / 20;
          return [s * (h * 0.55 + t * reach), 0.17 * h * sin(t * tau * turns) * (1 - 0.4 * t)];
        });
        stroke(
          dark,
          0,
          0.024 * leafy,
          vine.map(([a, b]) => [a, b - 0.006]),
        );
        stroke(c, 0.003, 0.012 * leafy, vine);
        for (let i = 2, k = 0; i < 20; i += h > 0.1 ? 4 : 2, k++) {
          const [a, b] = vine[i],
            up = k % 2 ? -1 : 1;
          at(
            a,
            b + up * h * 0.16,
            0.004,
            () => {
              inlay(dark, -0.002, [
                [-0.036, -0.018],
                [0, 0.05],
                [0.036, -0.018],
                [0, -0.035],
              ]);
              inlay(c, 0, [
                [-0.022, -0.012],
                [0, 0.036],
                [0.022, -0.012],
                [0, -0.024],
              ]);
            },
            0,
            0,
            s * (k % 2 ? -2.4 : -0.7),
            leafy,
          );
        }
      }
    });
  }
  function drawer(x, y, z, w, h, color, mark = true) {
    panel(plum, x, y, z, w, h, 0.07);
    panel(color, x, y, z + 0.035, w - 0.061, h - 0.057, 0.052);
    panel(light(color, 1.18), x, y, z + 0.056, w - 0.14, h - 0.13, 0.02);
    if (mark && w > 0.7) carve(x, y + 0.02, z + 0.069, w - 0.24, h * 0.62);
    for (const s of w > 0.7 ? sides : [0]) {
      button(copper, x + s * w * 0.36, y, z + 0.075, 0.05, 0.03, 10);
      oval(gold, x + s * w * 0.36, y, z + 0.105, 0.036, 0.034, 0.036);
    }
  }

  // Tall study case on the two solid cells below 286/287. The deep bottom
  // drawers, middle display and book shelf match the original cupboard.
  function archive() {
    const x = 0.513;
    slab(ink, x, 0.09, 0.812, 1.8, 0.18, 0.78, 0.05);
    slab(mahogany, x, 0.4, 0.818, 1.907, 0.5, 0.847);
    for (const u of [0.056, 0.969]) drawer(u, 0.4, 1.245, 0.89, 0.42, cedar);
    slab(chestnut, x, 0.7, 0.818, 1.981, 0.1, 0.941, 0.066);
    panel(night, x, 1.47, 0.544, 1.906, 1.5, 0.216, 0.05);
    for (const [i, u] of [-0.389, 1.418].entries()) {
      slab(cedar, u, 1.445, 0.874, 0.13, 1.42, 0.802);
      slab(oak, u, 1.445, 1.276, 0.09, 1.4, 0.05);
      // Fourteen graduated notches run up each stile.
      for (let j = 0; j < 14; j++)
        at(u, 0.83 + j * 0.094, 1.3025, () => {
          inlay(plum, 0, [
            [-0.034, 0.017],
            [0, -0.024],
            [0.034, 0.017],
            [0, 0.042],
          ]);
          inlay(j % 4 === 1 ? coral : maple, 0.002, [
            [-0.018, 0.013],
            [0, -0.012],
            [0.018, 0.013],
            [0, 0.03],
          ]);
        });
    }
    for (const y of [1.225, 1.79]) {
      slab(mahogany, x, y, 0.93, 1.76, 0.075, 0.68);
      slab(maple, x, y + 0.012, 1.262, 1.72, 0.038, 0.035);
      for (let i = 0; i < 9; i++) emblem(plum, x + (i - 4) * 0.19, y + 0.013, 1.281, 0.014, 10);
    }
    // Upper shelf holds bound move notes, lower shelf his graded finds.
    let u = books(-0.3, 1.83, 1.17, [wine, indigo, coral, teal, mahogany, gold, denim], 0.92);
    slab(chestnut, 0.52, 1.86, 1.02, 0.24, 0.06, 0.3);
    heartScale(0.52, 1.99, 1.03, 0.115, { pitch: -0.15 });
    books(0.68, 1.83, 1.17, [forest, rose, night, brass, sky, wine, indigo], 0.92);
    // Three trays of small scales, sorted by colour and tilted to the light.
    const sets = [
      [deepScale, rose],
      [[0x7a3c14, 0xd06a1f, 0xffa63d, 0xffd98a, 0xfff5d2], brass],
      [[0x263a92, 0x4a78dc, 0x7dbcf5, 0xc3ecff, 0xf5ffff], denim],
    ];
    for (const [i, [dyes, c]] of sets.entries())
      at(-0.05 + i * 0.565, 1.262, 1.02, () => {
        at(
          0,
          0.14,
          -0.02,
          () => {
            slab(plum, 0, 0, 0, 0.52, 0.05, 0.36, 0.03);
            slab(c, 0, 0.02, 0, 0.46, 0.03, 0.3, 0.02);
            for (let j = 0; j < 6; j++)
              at(
                -0.15 + 0.15 * (j % 3),
                0.045,
                -0.07 + 0.145 * floor(j / 3),
                () =>
                  heartScale(0, 0, 0, 0.068 + 0.008 * sin(j * 4 + i), {
                    dyes,
                    fine: false,
                    roll: 0.2 * sin(j * 5),
                  }),
                0,
                -half,
              );
          },
          0,
          0.72,
        );
        panel(ivory, 0, 0.035, 0.235, 0.17, 0.055, 0.012, 0.01);
        box(plum, 0, 0.035, 0.243, 0.1, 0.012, 0.004);
      });
    // Open cubbies below: seven discs in a rack, then stoppered jars.
    slab(cedar, x, 0.97, 0.86, 0.06, 0.43, 0.6);
    slab(oak, x - 0.45, 0.775, 1.0, 0.78, 0.045, 0.36);
    for (let i = 0; i < 7; i++)
      at(
        -0.21 + i * 0.092,
        0.945,
        1.02,
        () => {
          const c = types[i % 4][0];
          button(steel, 0, 0, 0, 0.158, 0.022, 24);
          button(c, 0, 0, 0.013, 0.146, 0.01, 24);
          button(silver, 0, 0, 0.02, 0.056, 0.008, 14);
          button(ink, 0, 0, 0.026, 0.018, 0.006, 8);
          arc(light(porcelain, 1.1), 0, 0, 0.02, 0.118, 0.006, 0.5, 1.1, 8);
        },
        0.94,
      );
    for (let i = 0; i < 3; i++) {
      const a = 0.69 + i * 0.24,
        dyes = sets[(i + 1) % 3][0];
      turn(
        [0xf7b3a4, 0xbfe0f5, 0xffdca0][i],
        a,
        0.76,
        1.03,
        [
          [0.02, 0],
          [0.095, 0.008],
          [0.103, 0.04],
          [0.103, 0.19],
          [0.082, 0.232],
          [0.064, 0.25],
        ],
        16,
      );
      turn(
        porcelain,
        a,
        0.76,
        1.03,
        [
          [0.1045, 0.16],
          [0.1055, 0.175],
          [0.1045, 0.19],
        ],
        16,
      );
      disc(cedar, a, 1.03, 1.03, 0.07, 0.055, 12);
      at(a, 0.87, 1.135, () => {
        panel(ivory, 0, 0, 0, 0.1, 0.085, 0.008, 0.015);
        emblem(dyes[1], 0, 0.005, 0.0055, 0.03, 12);
      });
    }
    // Carved pediment and its centre scale.
    slab(cedar, x, 2.18, 0.856, 1.99, 0.13, 0.922, 0.067);
    carve(x, 2.184, 1.318, 1.7, 0.1, straw);
    slab(oak, x, 2.268, 0.865, 2.021, 0.066, 0.924, 0.069);
    sheet(
      20,
      8,
      (a, v) => [x + (a - 0.5) * 1.9, 2.303, 0.87 + (0.5 - v) * 0.84, oak, 1.02 + 0.08 * sin(v * 37 + a * 2)],
      [0, 1, 0],
    );
    // Rolled move charts, a crate of notes and a trailing heart vine.
    pot(-0.12, 2.303, 0.9, 0.17, rose);
    tuft(-0.12, 2.5, 0.9, 0.24, 14);
    vineHearts(
      [
        [-0.12, 2.5, 0.95],
        [-0.3, 2.49, 1.18],
        [-0.37, 2.3, 1.35],
        [-0.4, 2.0, 1.37],
        [-0.36, 1.7, 1.36],
      ],
      11,
    );
    at(0.83, 2.31, 0.87, () => {
      for (const [y, c, w] of [
        [0.05, indigo, 0.66],
        [0.15, wine, 0.6],
        [0.24, gold, 0.56],
      ])
        at(
          0,
          y,
          0,
          () => {
            slab(c, 0, 0, 0, w, 0.095, 0.45, 0.03);
            box(ivory, 0.012, 0, 0.01, w - 0.03, 0.062, 0.445);
          },
          y * 1.6,
        );
      for (const [j, c] of [rose, denim].entries())
        at(
          0.02,
          0.35,
          -0.07 + 0.15 * j,
          () => {
            rod(ivory, 0.07, [-0.3, 0, 0], [0.3, 0, 0], 12);
            for (const s of sides) {
              at(s * 0.301, 0, 0, () => disc(petal, 0, 0, 0, 0.055, 0.006, 12), 0, 0, half);
            }
            rod(c, 0.074, [-0.03, 0, 0], [0.03, 0, 0], 12);
          },
          0.2 - 0.1 * j,
        );
    });
    finish("Etched study case • graded scales, discs and field notes");
  }

  // Low chip-carved run under the casements. The middle doors carry the big
  // emblem, with open book bays on both sides.
  function windowShelf() {
    const x = 4.526,
      w = 3.975,
      front = 1.21;
    slab(ink, x, 0.07, 0.8, w - 0.08, 0.14, 0.76, 0.04);
    slab(mahogany, x, 0.4, 0.75, w, 0.56, 0.66, 0.05);
    panel(night, x, 0.405, 1.085, w - 0.1, 0.52, 0.02, 0.02);
    slab(chestnut, x, 0.13, 0.82, w, 0.07, 0.84, 0.04);
    slab(chestnut, x, 0.69, 0.82, w + 0.03, 0.07, 0.86, 0.05);
    slab(oak, x, 0.735, 0.82, w + 0.06, 0.045, 0.89, 0.055);
    const posts = [2.585, 3.42, 4.46, 5.54, 6.468];
    for (const p0 of posts) {
      slab(cedar, p0, 0.41, 1.0, 0.09, 0.5, 0.42, 0.02);
      panel(oak, p0, 0.41, 1.205, 0.075, 0.49, 0.03, 0.02);
      for (let j = 0; j < 5; j++)
        at(p0, 0.22 + j * 0.092, 1.2215, () => {
          inlay(plum, 0, [
            [-0.022, 0.014],
            [0, -0.018],
            [0.022, 0.014],
            [0, 0.036],
          ]);
          inlay(maple, 0.002, [
            [-0.011, 0.012],
            [0, -0.006],
            [0.011, 0.012],
            [0, 0.024],
          ]);
        });
    }
    books(2.66, 0.168, 1.16, [indigo, coral, wine, gold, teal, denim, rose, mahogany], 1.25);
    // One volume has slumped against its neighbours.
    at(
      3.33,
      0.33,
      1.05,
      () => {
        slab(sky, 0, 0, 0, 0.07, 0.32, 0.26, 0.012);
        box(gold, 0, 0.09, 0.131, 0.06, 0.014, 0.008);
      },
      0,
      0,
      0.18,
    );
    books(5.62, 0.168, 1.16, [rose, forest, brass, night, coral], 1.2);
    at(6.24, 0.17, 1.02, () => {
      for (let i = 0; i < 5; i++) {
        const a = -0.1 + 0.1 * (i % 3) + (i > 2 ? 0.05 : 0),
          y = 0.06 + (i > 2 ? 0.1 : 0);
        at(a, y, 0.0, () => {
          button([ivory, pearl, straw][i % 3], 0, 0, 0, 0.053, 0.32, 12);
          button(wine, 0, 0, 0.02, 0.055, 0.05, 12);
          button(cedar, 0, 0, 0.162, 0.022, 0.004, 8);
        });
      }
    });
    // Two pairs of etched doors.
    for (const c of [3.94, 5.0])
      for (const s of sides) {
        const u = c + s * 0.252,
          W = c === 5 ? 0.515 : 0.5;
        panel(cedar, u, 0.41, front - 0.02, W - 0.012, 0.485, 0.06, 0.02);
        panel(chestnut, u, 0.41, front + 0.014, W - 0.07, 0.425, 0.022, 0.03);
        panel(0xe08a4c, u, 0.41, front + 0.026, W - 0.13, 0.36, 0.012, 0.04);
        at(u, 0.41, front + 0.034, () => {
          // Half emblem on each leaf, meeting on the shared stile.
          emblem(plum, 0, 0.02, 0, 0.118, 26);
          emblem(maple, 0, 0.02, 0.002, 0.106, 26);
          emblem(mahogany, 0, 0.02, 0.004, 0.084, 24);
          for (const r of [0.062, 0.038])
            emblem(r > 0.05 ? straw : wine, 0, 0.02 - 0.012 * (r < 0.05), r > 0.05 ? 0.006 : 0.008, r, 20);
          for (const a of sides)
            for (const b of sides)
              at(
                a * 0.145,
                b * 0.125,
                0.002,
                () => {
                  inlay(plum, 0, [
                    [-0.05, -0.012],
                    [0, -0.03],
                    [0.05, -0.012],
                    [0, 0.03],
                  ]);
                  inlay(maple, 0.002, [
                    [-0.036, -0.008],
                    [0, -0.02],
                    [0.036, -0.008],
                    [0, 0.019],
                  ]);
                },
                0,
                0,
                a * b * 0.78,
              );
        });
        button(brass, c + s * 0.045, 0.43, front + 0.045, 0.021, 0.045, 8);
      }
    // A fitted velvet runner folds over the oak lip. Each scallop is
    // centred on its easel, with a deeper drop under the largest shell.
    const folds = [
      [0.54, 0.763],
      [1.24, 0.763],
      [1.266, 0.754],
      [1.276, 0.731],
      [1.278, 0.705],
      [1.279, 0.687],
      [1.28, 0.67],
    ];
    sheet(48, folds.length - 1, (u, v, i, j) => {
      const [z, y] = folds[j],
        q = 3 * u,
        lobe = sin(PI * q) ** 2;
      const drop = lobe * (0.059 + 0.078 * sin(PI * u) ** 12);
      const ripple = 0.009 * sin(6 * PI * q) * lobe;
      const c = j === 5 ? gold : j === 6 ? copper : mix(indigo, denim, 0.21 + 0.48 * lobe);
      const x = 5 + 0.88 * (q - 1.5) + 0.155 * (max(0, 1 - q) ** 2 - max(0, q - 2) ** 2);
      return [
        x,
        y - (drop * max(0, j - 3)) / 3,
        z + (j > 3 ? ripple : 0),
        c,
        0.9 + 0.16 * cos(6 * PI * q) + 0.08 * sin(5 * u),
      ];
    });
    // Gold couching follows the lobes around the front of each stand.
    sheet(
      60,
      2,
      (u, v, i, j) => {
        const q = 3 * u,
          arc = sin(PI * q) ** 2;
        return [3.864 + 2.272 * u, 0.766, 1.153 + 0.054 * arc + 0.022 * v, [brass, straw, brass][j]];
      },
      [0, 1, 0],
    );
    // Three prize scales catch the light on low brass easels.
    for (const [u, r, z, dyes] of [
      [4.12, 0.235, 0.92, sets3[0]],
      [5, 0.33, 0.87, deepScale],
      [5.88, 0.235, 0.92, sets3[1]],
    ]) {
      const y = 0.758;
      slab(plum, u, y + 0.03, z + 0.02, r * 1.7, 0.06, 0.36, 0.05);
      slab(brass, u, y + 0.06, z + 0.02, r * 1.59, 0.018, 0.33, 0.04);
      slab(wine, u, y + 0.071, z + 0.02, r * 1.43, 0.013, 0.284, 0.035);
      // A folded gold cradle cups the point of each specimen.
      for (const s of sides)
        sheet(8, 2, (a, b) => {
          const reach = 0.68 * a,
            h = 0.075 + r * 0.38 * a * a;
          return [
            u + s * r * reach,
            y + h + 0.015 * b,
            z + 0.143 - 0.061 * a - 0.06 * b,
            b === 0.5 ? straw : brass,
            0.8 + 0.32 * a,
          ];
        });
      for (const s of sides) {
        bend(
          brass,
          0.018,
          [
            [u + s * r * 0.62, y + 0.06, z + 0.13],
            [u + s * r * 0.5, y + 0.075, z + 0.05],
            [u + s * r * 0.3, y + r * 0.9, z - 0.1],
            [u + s * r * 0.12, y + r * 1.6, z - 0.14],
          ],
          8,
        );
        oval(gold, u + s * r * 0.62, y + 0.08, z + 0.14, 0.027);
      }
      heartScale(u, y + 0.09 + r * 1.0, z - 0.01, r, { dyes, pitch: -0.3 });
    }
    lamp(lampX, 0.758, lampZ);
    // Work left between the displays.
    at(
      3.62,
      0.76,
      0.98,
      () => {
        slab(wine, 0, 0.03, 0, 0.36, 0.05, 0.27, 0.02);
        box(ivory, 0.01, 0.03, 0.006, 0.34, 0.03, 0.268);
        at(
          0,
          0.075,
          0,
          () => {
            slab(denim, 0, 0, 0, 0.32, 0.04, 0.25, 0.02);
            box(ivory, 0.008, 0, 0.006, 0.305, 0.022, 0.249);
          },
          0.22,
        );
      },
      -0.13,
    );
    pot(6.35, 0.758, 0.88, 0.115, denim);
    tuft(6.35, 0.885, 0.88, 0.19, 14);
    finish("Chip-carved window shelf • three prize Heart Scales");
  }
  const sets3 = [
    [0x9a3b11, 0xf0782a, 0xffb04a, 0xffdf9a, 0xfff6da],
    [0x3a2a86, 0x6a5fd6, 0xa58df5, 0xdcc8ff, 0xfff4ff],
  ];

  // Overlapping glass scales, warmest beside the flame.
  function lamp(x, y, z) {
    turn(
      brass,
      x,
      y,
      z,
      [
        [0.02, 0],
        [0.17, 0.004],
        [0.175, 0.03],
        [0.12, 0.055],
        [0.05, 0.075],
        [0.032, 0.13],
        [0.045, 0.19],
        [0.03, 0.24],
        [0.022, 0.44],
      ],
      18,
    );
    oval(gold, x, y + 0.2, z, 0.05, 0.035, 0.05);
    turn(
      light(0xffd27a, 1.7),
      x,
      y + 0.4,
      z,
      [
        [0.02, 0.0],
        [0.075, 0.03],
        [0.085, 0.09],
        [0.05, 0.15],
        [0.01, 0.17],
      ],
      12,
    );
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 14; i++) {
        const a = (tau * (i + 0.5 * (j % 2))) / 14,
          r0 = 0.085 + 0.047 * j,
          y0 = y + 0.76 - 0.085 * j - 0.008 * j * j;
        at(
          x + r0 * sin(a),
          y0,
          z + r0 * cos(a),
          () =>
            sheet(5, 4, (u, v) => {
              const b = 2 * u - 1,
                l = v * sqrt(max(0, 1 - b * b * 0.93));
              const c = mix([0xff6a3c, 0xff932c, 0xffae2e, 0xff5a4e][(i + j) % 4], 0xffd56a, 0.55 * (1 - v));
              return [b * (0.026 + 0.0125 * j) * 1.3, -0.155 * l, 0.014 + 0.075 * l, c, 1.85 - 0.4 * v];
            }),
          a,
        );
      }
    turn(
      plum,
      x,
      y + 0.72,
      z,
      [
        [0.1, 0],
        [0.1, 0.03],
        [0.05, 0.06],
        [0.02, 0.075],
      ],
      14,
    );
    oval(gold, x, y + 0.82, z, 0.035);
    rod(gold, 0.006, [x + 0.13, y + 0.44, z + 0.17], [x + 0.13, y + 0.33, z + 0.17], 5);
    heartScale(x + 0.13, y + 0.3, z + 0.175, 0.03, { fine: false });
  }

  function television() {
    at(
      2.023,
      0,
      0.877,
      () => {
        slab(ink, 0, 0.09, 0, 0.8, 0.14, 0.7);
        slab(cedar, 0, 0.36, 0, 0.886, 0.46, 0.764);
        panel(night, 0, 0.37, 0.386, 0.792, 0.36, 0.03);
        books(-0.36, 0.205, 0.44, [rose, indigo, ivory, brass, wine, teal, denim, coral, night], 0.95);
        slab(oak, 0, 0.624, 0, 0.941, 0.08, 0.833, 0.05);
        carve(0, 0.625, 0.418, 0.86, 0.055, straw);
        panel(night, 0, 1.04, -0.04, 0.9, 0.74, 0.68, 0.13);
        panel(rose, 0, 1.04, 0.31, 0.93, 0.78, 0.16, 0.14);
        panel(pearl, 0, 1.04, 0.385, 0.87, 0.71, 0.03, 0.11);
        panel(ink, -0.08, 1.055, 0.408, 0.66, 0.575, 0.036, 0.12);
        // A paused technique film: one star and four rays on a blue field.
        sheet(24, 18, (u, v) => {
          const x = u * 2 - 1,
            y = v * 2 - 1,
            a = Math.atan2(y + 0.05, x),
            d = hypot(x * 1.1, y + 0.05);
          const ray = 0.5 + 0.5 * cos(a * 8 + 0.4),
            burst = exp(-sq(d * 2.4));
          const c = mix(0x1d3fa0, 0x4aa8ef, 0.35 + 0.5 * ray * exp(-d)).lerp(new T.Color(0xfff3a8), burst);
          const shine = exp(-sq((x - 0.51 * y + 0.62) * 6)) * 0.4 * (y > -0.2);
          return [
            -0.08 + 0.285 * x * (1 - 0.08 * y ** 6),
            1.055 + 0.245 * y * (1 - 0.09 * x ** 6),
            0.432 + 0.05 * (1 - x * x) * (1 - y * y),
            c.lerp(new T.Color(porcelain), shine),
            1.2,
          ];
        });
        at(-0.08, 1.045, 0.489, () => {
          inlay(
            light(0xffd23d, 1.4),
            0,
            Array.from({ length: 10 }, (_, i) => {
              const r = i % 2 ? 0.042 : 0.1;
              return [r * sin((i * PI) / 5), r * cos((i * PI) / 5)];
            }),
          );
        });
        for (const y of [1.15, 1.31]) {
          button(plum, 0.352, y, 0.405, 0.062, 0.03);
          button(gold, 0.352, y, 0.43, 0.045, 0.04);
          box(plum, 0.352, y + 0.02, 0.453, 0.012, 0.034, 0.008);
        }
        for (let i = 0; i < 5; i++) panel(plum, 0.352, 0.79 + i * 0.05, 0.401, 0.11, 0.018, 0.012);
        oval(plum, 0, 1.42, -0.09, 0.13, 0.06, 0.12);
        for (const s of sides) {
          const tip = [s * 0.31, 1.74 + 0.03 * s, -0.16];
          rod(silver, 0.013, [0, 1.45, -0.09], tip);
          heartScale(tip[0], tip[1] + 0.02, tip[2], 0.042, { fine: false });
        }
      },
      0.054,
    );
    finish("Rose television • paused technique film");
  }

  // An etched slate shows how one technique leads to the next. Four trunks,
  // four families, and the Heart Scale where forgotten branches rejoin.
  function memoryTree() {
    at(
      2.36,
      2.32,
      0.37,
      () => {
        panel(plum, 0, 0, -0.01, 1.5, 1.12, 0.1, 0.09);
        panel(cedar, 0, 0, 0.03, 1.45, 1.07, 0.08, 0.08);
        panel(gold, 0, 0, 0.058, 1.3, 0.92, 0.05, 0.05);
        panel(night, 0, 0, 0.07, 1.26, 0.88, 0.05, 0.045);
        sheet(
          16,
          12,
          (u, v) => [
            (u - 0.5) * 1.22,
            (v - 0.5) * 0.84,
            0.0965,
            mix(0x213064, 0x3a4f92, 0.35 + 0.4 * u + 0.25 * v),
            1 + 0.1 * sin(23 * u + 9 * v) * cos(17 * v),
          ],
          [0, 0, 1],
        );
        const z = 0.1;
        const lines = [
          [
            [0, -0.34],
            [-0.02, -0.2],
            [-0.18, -0.1],
            [-0.4, -0.04],
          ],
          [
            [-0.18, -0.1],
            [-0.23, 0.06],
            [-0.2, 0.18],
          ],
          [
            [0, -0.34],
            [0.02, -0.2],
            [0.18, -0.1],
            [0.4, -0.04],
          ],
          [
            [0.18, -0.1],
            [0.23, 0.06],
            [0.2, 0.18],
          ],
          [
            [0, -0.3],
            [0, -0.02],
            [0, 0.1],
          ],
          [
            [-0.4, -0.04],
            [-0.48, 0.1],
            [-0.47, 0.24],
          ],
          [
            [0.4, -0.04],
            [0.48, 0.1],
            [0.47, 0.24],
          ],
        ];
        for (const q of lines) {
          const c = new T.CatmullRomCurve3(q.map(([a, b]) => new T.Vector3(a, b, 0)))
            .getPoints(10)
            .map((v) => [v.x, v.y]);
          stroke(gold, z, 0.018, c);
          stroke(straw, z + 0.003, 0.007, c);
        }
        const nodes = [
          [-0.4, -0.04, 2],
          [0.4, -0.04, 1],
          [-0.47, 0.26, 2],
          [0.47, 0.26, 1],
          [-0.2, 0.2, 0],
          [0.2, 0.2, 3],
        ];
        for (const [a, b, k] of nodes) {
          button(gold, a, b, z + 0.004, 0.088, 0.02, 20);
          button(ink, a, b, z + 0.012, 0.076, 0.012, 20);
          glyph(k, a, b, z + 0.02, 0.088);
        }
        arc(gold, 0, 0.17, z + 0.008, 0.128, 0.011, 0, tau, 26);
        button(ink, 0, 0.17, z + 0.003, 0.122, 0.012, 26);
        heartScale(0, 0.175, z + 0.006, 0.098);
        emblem(coral, 0, -0.355, z + 0.006, 0.034, 16);
        for (const s of sides)
          for (let i = 0; i < 4; i++) {
            button(gold, s * 0.68, -0.42 + i * 0.28, 0.071, 0.016, 0.016, 8);
            if (i < 3)
              stroke(maple, 0.0705, 0.008, [
                [s * 0.68, -0.37 + i * 0.28],
                [s * 0.68, -0.23 + i * 0.28],
              ]);
          }
      },
      0,
      -0.1,
    );
    finish("Etched slate • tree of remembered techniques");
  }

  function kettle(x, y, z) {
    at(
      x,
      y,
      z,
      () => {
        turn(
          denim,
          0,
          0,
          0,
          [
            [0.096, 0.008],
            [0.189, 0.009],
            [0.227, 0.041],
            [0.241, 0.146],
            [0.214, 0.226],
            [0.162, 0.283],
            [0.101, 0.303],
          ],
          20,
        );
        turn(
          ivory,
          0,
          0,
          0,
          [
            [0.2435, 0.12],
            [0.246, 0.135],
            [0.2435, 0.15],
          ],
          20,
        );
        disc(gold, 0, 0.292, 0, 0.158, 0.028, 16);
        oval(sky, 0, 0.306, 0, 0.152, 0.052, 0.152);
        heartScale(0, 0.38, 0, 0.055, { fine: false });
        bend(
          denim,
          0.045,
          [
            [-0.178, 0.093, 0],
            [-0.284, 0.152, 0],
            [-0.314, 0.261, 0],
            [-0.365, 0.309, 0],
          ],
          8,
        );
        arc(ink, 0, 0.236, 0, 0.216, 0.022, 0, PI, 16);
        arc(cedar, 0, 0.236, 0, 0.216, 0.04, 0.834, 1.474, 9);
        oval(ice, -0.115, 0.2, 0.187, 0.035, 0.05, 0.015);
      },
      0.3,
    );
  }
  // A lattice pie with steam-cut hearts. Meals are part of the business.
  function pie(x, y, z, r) {
    at(
      x,
      y,
      z,
      () => {
        turn(
          rose,
          0,
          0,
          0,
          [
            [0.02, 0],
            [0.66, 0.005],
            [0.72, 0.05],
            [1, 0.24],
            [1.02, 0.27],
            [0.96, 0.27],
            [0.7, 0.08],
          ],
          24,
        );
        sheet(40, 4, (u, v) => {
          const a = u * tau,
            q = [0.86, 0.93, 1.0, 0.97, 0.9][floor(v * 4)],
            h = [0.25, 0.31, 0.33, 0.27, 0.24][floor(v * 4)];
          return [
            q * sin(a),
            h + 0.025 * cos(a * 20),
            q * cos(a),
            mix(0xf2a24c, 0xffd38a, 0.5 + 0.5 * cos(a * 20)),
            1,
          ];
        });
        disc(0x9c1540, 0, 0.24, 0, 0.88, 0.03, 24);
        for (let i = 0; i < 22; i++) {
          const a = i * 2.4,
            q = 0.8 * sqrt((i + 0.5) / 22);
          oval(i % 3 ? 0xc71f4c : 0xf04a63, q * cos(a), 0.265, q * sin(a), 0.1, 0.055, 0.1);
        }
        for (const yaw of [0.5, 0.5 + half])
          at(
            0,
            0.31 + (yaw > 1 ? 0.015 : 0),
            0,
            () => {
              for (let i = -2; i <= 2; i++) {
                const l = sqrt(0.8 - sq(i * 0.31));
                sheet(10, 2, (u, v) => [
                  i * 0.31 + (v - 0.5) * 0.15,
                  0.02 * sin(u * PI * 5 + i * PI) + 0.02 * (1 - sq(2 * v - 1)),
                  (u * 2 - 1) * l,
                  0xf6b45e,
                  0.9 + 0.2 * sin(u * PI * 5 + i * PI),
                ]);
              }
            },
            yaw,
          );
        at(
          0,
          0.36,
          0,
          () =>
            heartScale(0, 0, 0, 0.25, {
              fine: false,
              dyes: [0xc9782d, 0xe99b46, 0xf7b862, 0xffd690, 0xffe9ba],
            }),
          0,
          -half,
        );
      },
      0,
      0,
      0,
      r,
    );
  }
  function kitchen() {
    slab(ink, 8, 0.1, 0.833, 2.8, 0.2, 0.757, 0.039);
    slab(plum, 8, 0.469, 0.819, 2.888, 0.68, 0.809, 0.044);
    for (let i = 0; i < 3; i++) drawer(7.031, 0.27 + 0.227 * i, 1.23, 0.877, 0.216, 0x3f6fc0, false);
    for (const [x, w] of [
      [7.779, 0.453],
      [8.256, 0.453],
      [8.976, 0.943],
    ]) {
      panel(indigo, x, 0.5, 1.22, w, 0.63, 0.07);
      panel(denim, x, 0.5, 1.262, w - 0.06, 0.55, 0.024, 0.03);
      panel(0x5388d4, x, 0.5, 1.277, w - 0.13, 0.47, 0.016, 0.03);
      at(x, 0.5, 1.286, () => {
        // A pieced diamond in pale paint, with buds in the four corners.
        const W = w / 2 - 0.1;
        for (const [k, c, z] of [
          [1, ice, 0],
          [0.86, 0x4a7fce, 0.002],
          [0.42, straw, 0.004],
          [0.24, rose, 0.006],
        ])
          inlay(c, z, [
            [-W * 0.8 * k, 0.01],
            [0, 0.01 + 0.17 * k],
            [W * 0.8 * k, 0.01],
            [0, 0.01 - 0.17 * k],
          ]);
        for (const a of sides)
          for (const b of sides)
            inlay(ice, 0, [
              [a * W, b * 0.19 + 0.01],
              [a * (W - 0.05), b * 0.19 + 0.01],
              [a * W, b * 0.14 + 0.01],
            ]);
      });
      const u = x > 8.5 ? x : x + (x < 8 ? 0.16 : -0.16);
      oval(gold, u, 0.7, 1.315, 0.036, 0.036, 0.04);
    }
    for (const [x, w] of [
      [7.027, 0.965],
      [8.976, 0.989],
    ]) {
      slab(pearl, x, 0.88, 0.848, w, 0.105, 0.926, 0.05);
      slab(porcelain, x, 0.915, 0.848, w - 0.03, 0.045, 0.9, 0.05);
      for (let i = 0; i < 4; i++)
        at(
          x - 0.35 + 0.2 * i,
          0.939,
          0.6 + 0.1 * i,
          () =>
            stroke(0xf0b9ac, 0, 0.008, [
              [0, 0],
              [0.09, 0.12],
              [0.13, 0.2],
              [0.25, 0.31],
            ]),
          0,
          -half,
        );
    }
    // Hammered copper basin, set down into its porcelain surround.
    slab(copper, 8, 0.79, 0.897, 0.78, 0.03, 0.56, 0.1);
    sheet(30, 6, (u, v) => {
      const a = u * tau,
        r = 0.55 + 0.5 * v,
        c = Math.sign(cos(a)) * abs(cos(a)) ** 0.5,
        s = Math.sign(sin(a)) * abs(sin(a)) ** 0.5;
      return [
        8 + 0.4 * r * s,
        0.81 + 0.15 * v * v,
        0.905 + 0.29 * r * c,
        mix(0x8c3d22, 0xffa35e, 0.2 + 0.7 * v),
        1 + 0.14 * cos(a * 11 + v * 9),
      ];
    });
    disc(ink, 8.07, 0.813, 0.93, 0.05, 0.012);
    for (const [x, z, w, d] of [
      [7.54, 0.844, 0.137, 0.927],
      [8.456, 0.844, 0.137, 0.927],
      [8, 0.487, 0.906, 0.215],
      [8, 1.25, 0.906, 0.137],
    ])
      slab(porcelain, x, 0.925, z, w, 0.1, d);
    disc(brass, 8, 0.985, 0.51, 0.08, 0.05);
    bend(
      brass,
      0.038,
      [
        [8, 1, 0.51],
        [8, 1.29, 0.51],
        [8, 1.4, 0.62],
        [8, 1.38, 0.77],
        [8, 1.28, 0.85],
        [8, 1.21, 0.85],
      ],
      14,
    );
    for (const s of sides) {
      disc(brass, 8 + s * 0.24, 1.0, 0.51, 0.045, 0.08);
      at(
        8 + s * 0.24,
        1.06,
        0.51,
        () =>
          heartScale(0, 0, 0, 0.075, {
            fine: false,
            dyes: s > 0 ? sets3[0] : [night, indigo, denim, sky, ice],
          }),
        0,
        -half,
      );
    }
    kettle(8.76, 0.94, 0.72);
    pie(9.06, 0.94, 1.03, 0.215);
    // Mixing bowl, whisk and folded cloth by the drawers.
    turn(
      sky,
      6.93,
      0.938,
      0.78,
      [
        [0.02, 0],
        [0.1, 0.004],
        [0.17, 0.08],
        [0.21, 0.18],
        [0.215, 0.2],
        [0.195, 0.195],
        [0.15, 0.1],
        [0.05, 0.03],
      ],
      20,
    );
    turn(
      porcelain,
      6.93,
      0.938,
      0.78,
      [
        [0.2, 0.135],
        [0.205, 0.145],
        [0.21, 0.155],
      ],
      20,
    );
    rod(cedar, 0.02, [6.99, 1.06, 0.8], [7.16, 1.3, 0.76], 7);
    for (let i = 0; i < 3; i++)
      turn(
        porcelain,
        7.28,
        0.94 + 0.03 * i,
        1.06,
        [
          [0, 0],
          [0.09, 0.006],
          [0.15, 0.035],
          [0.152, 0.043],
          [0.1, 0.03],
          [0, 0.018],
        ],
        16,
      );
    sheet(14, 14, (u, v, i, j) => {
      const a = sin(5 * PI * u),
        t = max(0, v - 0.72);
      return [
        8.27 + 0.32 * u,
        0.55 + 0.6 * min(0.72, v) + 0.012 * a,
        1.34 - 0.8 * t + 0.018 * a,
        i < 2 || i > 12 || j === 2 || j === 4 ? rose : porcelain,
      ];
    });
    finish("Blue kitchen • copper basin, kettle and berry pie");
  }

  function mugShelf() {
    for (const x of [7.63, 9.17]) {
      panel(plum, x, 2.24, 0.36, 0.1, 0.5, 0.13);
      bend(
        brass,
        0.03,
        [
          [x, 2.02, 0.42],
          [x, 2.1, 0.62],
          [x, 2.33, 0.85],
        ],
        8,
      );
    }
    slab(cedar, 8.4, 2.4, 0.62, 2.0, 0.1, 0.6);
    slab(oak, 8.4, 2.45, 0.62, 2.04, 0.035, 0.63);
    carve(8.4, 2.4, 0.922, 1.7, 0.075, straw);
    // Tins, a honey jar and his salt pig.
    for (const [i, c] of [rose, ivory, indigo].entries()) {
      const x = 7.62 + 0.29 * i,
        h = 0.32 - 0.045 * i;
      turn(
        c,
        x,
        2.468,
        0.62,
        [
          [0.02, 0],
          [0.115, 0.004],
          [0.12, 0.02],
          [0.12, h - 0.02],
          [0.115, h],
        ],
        18,
      );
      turn(
        gold,
        x,
        2.468,
        0.62,
        [
          [0.122, h - 0.04],
          [0.125, h - 0.03],
          [0.12, h],
          [0.05, h + 0.03],
          [0.01, h + 0.034],
        ],
        18,
      );
      at(x, 2.468 + h * 0.48, 0.742, () => {
        panel(porcelain, 0, 0, 0, 0.13, 0.1, 0.012, 0.02);
        stroke(plum, 0.007, 0.01, [
          [-0.04, 0.012],
          [0.04, 0.012],
        ]);
        stroke(plum, 0.007, 0.007, [
          [-0.025, -0.014],
          [0.025, -0.014],
        ]);
      });
    }
    turn(
      light(0xffa52b, 1.12),
      8.55,
      2.468,
      0.64,
      [
        [0.02, 0],
        [0.1, 0.005],
        [0.125, 0.07],
        [0.12, 0.17],
        [0.08, 0.21],
        [0.08, 0.24],
      ],
      16,
    );
    turn(
      pearl,
      8.55,
      2.468,
      0.64,
      [
        [0.09, 0.24],
        [0.1, 0.25],
        [0.1, 0.28],
        [0.02, 0.3],
      ],
      16,
    );
    pot(9.02, 2.468, 0.65, 0.14, coral);
    tuft(9.02, 2.63, 0.65, 0.24, 15);
    vineHearts(
      [
        [9.0, 2.64, 0.72],
        [9.22, 2.65, 0.92],
        [9.36, 2.42, 0.96],
        [9.36, 2.16, 0.98],
      ],
      7,
    );
    // Four big mugs, one for each person at the table.
    for (let i = 0; i < 4; i++) {
      const x = 7.82 + i * 0.35,
        c = [denim, rose, gold, teal][i];
      arc(brass, x, 2.31, 0.72, 0.035, 0.01, 0, tau, 10);
      at(
        x,
        2.1,
        0.72,
        () => {
          turn(
            c,
            0,
            0,
            0,
            [
              [0.02, -0.1],
              [0.09, -0.098],
              [0.1, -0.07],
              [0.1, 0.08],
              [0.103, 0.095],
              [0.09, 0.095],
              [0.085, -0.05],
            ],
            16,
          );
          turn(
            ivory,
            0,
            0,
            0,
            [
              [0.1015, 0.05],
              [0.103, 0.065],
              [0.104, 0.09],
              [0.096, 0.1],
            ],
            16,
          );
          arc(c, 0, 0.14, 0, 0.065, 0.018, -0.5, PI + 1, 12);
        },
        0.3 - 0.2 * i,
        -0.12,
        0.1 * sin(i * 3),
      );
    }
    finish("Carved mug shelf and honey");
  }

  function icebox() {
    at(9.974, 0, 0.809, () => {
      slab(ink, 0, 0.1, 0, 0.85, 0.2, 0.783);
      slab(0xffb7a6, 0, 1.12, -0.023, 0.963, 2.0, 0.839, 0.15);
      panel(plum, 0, 1.12, 0.384, 0.92, 1.92, 0.1, 0.12);
      for (const [y, h, grip] of [
        [0.82, 1.28, 1.2],
        [1.815, 0.62, 1.72],
      ]) {
        panel(0xffc9b8, 0, y, 0.435, 0.965, h, 0.19, 0.13);
        panel(0xffdccb, 0, y, 0.524, 0.83, h - 0.13, 0.02, 0.09);
        bend(
          gold,
          0.028,
          [
            [-0.335, grip - 0.11, 0.545],
            [-0.335, grip - 0.09, 0.605],
            [-0.335, grip + 0.09, 0.605],
            [-0.335, grip + 0.11, 0.545],
          ],
          8,
        );
        for (const s of sides) button(brass, -0.335, grip + 0.11 * s, 0.54, 0.045);
      }
      heartScale(0.18, 1.87, 0.545, 0.11);
      // A child's drawing of the man himself with a very large scale.
      at(
        0.1,
        0.9,
        0.542,
        () => {
          panel(porcelain, 0, 0, 0, 0.44, 0.52, 0.014, 0.02);
          oval(0xf5bd93, -0.07, 0.08, 0.012, 0.06, 0.065, 0.008);
          oval(denim, -0.07, -0.07, 0.012, 0.09, 0.1, 0.008);
          oval(plum, -0.07, 0.125, 0.014, 0.062, 0.03, 0.008);
          for (const s of sides) {
            box(ink, -0.07 + s * 0.022, 0.085, 0.022, 0.01, 0.018, 0.004);
            stroke(indigo, 0.013, 0.02, [
              [-0.07 + s * 0.035, -0.15],
              [-0.07 + s * 0.045, -0.21],
            ]);
            stroke(0xf5bd93, 0.013, 0.018, [
              [-0.07 + s * 0.08, -0.03],
              [-0.07 + s * 0.12, 0.02 + 0.02 * s],
            ]);
          }
          emblem(rose, 0.1, 0.05, 0.014, 0.075, 20);
          emblem(petal, 0.085, 0.065, 0.017, 0.03, 14);
          stroke(leaf, 0.012, 0.02, [
            [-0.19, -0.215],
            [0.19, -0.22],
          ]);
          for (let i = 0; i < 5; i++)
            stroke(gold, 0.012, 0.01, [
              [0.15 + 0.03 * cos(i), 0.19 + 0.03 * sin(i)],
              [0.15 + 0.055 * cos(i), 0.19 + 0.055 * sin(i)],
            ]);
          button(gold, 0.15, 0.19, 0.012, 0.022, 0.006);
          button(teal, 0, 0.23, 0.014, 0.026, 0.02);
        },
        0,
        0,
        -0.09,
      );
      for (const [x, y, k] of [
        [0.33, 1.3, 0],
        [-0.14, 1.31, 2],
      ]) {
        button(ink, x, y, 0.54, 0.05, 0.02, 14);
        glyph(k, x, y, 0.552, 0.06);
      }
      // Bread basket.
      turn(
        chestnut,
        0,
        2.12,
        0,
        [
          [0.05, 0],
          [0.25, 0.01],
          [0.31, 0.09],
          [0.33, 0.17],
          [0.3, 0.18],
          [0.26, 0.06],
        ],
        20,
      );
      for (let i = 0; i < 3; i++)
        turn(
          [oak, maple, oak][i],
          0,
          2.12,
          0,
          [
            [0.27 + 0.02 * i, 0.03 + 0.05 * i],
            [0.296 + 0.018 * i, 0.045 + 0.05 * i],
            [0.29 + 0.022 * i, 0.06 + 0.05 * i],
          ],
          20,
        );
      for (let i = 0; i < 4; i++)
        at(
          -0.05 + 0.1 * (i % 2),
          2.27 + 0.03 * (i % 2),
          -0.15 + 0.1 * i,
          () => {
            oval(0xe08c3c, 0, 0, 0, 0.2, 0.09, 0.09);
            for (let j = -1; j <= 1; j++)
              at(j * 0.09, 0.074, 0.01, () => oval(straw, 0, 0, 0, 0.018, 0.014, 0.06), 0.5);
          },
          0.4 * sin(i * 3),
        );
    });
    finish("Peach icebox, bread and a drawing of the owner");
  }

  // Loose scales on silk lines turn in the light between window and shelf.
  function chimes() {
    at(7.07, 2.72, 0.66, () => {
      bend(
        cedar,
        0.032,
        [
          [-0.36, 0.0, 0.0],
          [-0.12, 0.05, 0.02],
          [0.12, 0.03, -0.01],
          [0.36, 0.07, 0.0],
        ],
        10,
      );
      rod(brass, 0.02, [0, 0.04, -0.34], [0, 0.04, 0.03], 8);
      for (const [i, [x, l]] of [
        [-0.28, 0.5],
        [-0.14, 0.86],
        [0.01, 0.64],
        [0.15, 1.02],
        [0.29, 0.42],
      ].entries()) {
        rod(straw, 0.006, [x, 0.03, 0], [x, -l, 0], 5);
        const dyes = i % 3 === 1 ? sets3[0] : i === 3 ? sets3[1] : deepScale;
        for (let y = -l; y < -0.18; y += 0.24) {
          heartScale(x, y, 0.01, 0.077, {
            yaw: 0.5 * sin(i * 3 + y * 9),
            roll: 0.12 * sin(y * 7),
            dyes,
            fine: false,
          });
          oval(gold, x, y + 0.085, 0.01, 0.014);
        }
      }
    });
    finish("Hanging scale chimes");
  }

  function table() {
    // Four floor cells double as chairs. Tuck each heart back under the two
    // solid table columns, so local 1 has his whole tile.
    for (const s of sides)
      for (const d of sides) {
        at(
          s * 0.649,
          0,
          d * 0.399,
          () => {
            slab(mahogany, 0, 0.422, 0, 0.578, 0.08, 0.434, 0.089);
            slab(gold, 0, 0.468, 0, 0.566, 0.02, 0.42, 0.1);
            slab(indigo, 0, 0.51, 0, 0.56, 0.09, 0.412, 0.105);
            slab(denim, 0, 0.55, 0, 0.53, 0.05, 0.385, 0.12);
            for (const a of sides) {
              for (const b of sides)
                turn(
                  mahogany,
                  a * 0.205,
                  0.015,
                  b * 0.155,
                  [
                    [0.026, 0],
                    [0.034, 0.03],
                    [0.024, 0.09],
                    [0.03, 0.25],
                    [0.042, 0.3],
                    [0.036, 0.4],
                  ],
                  8,
                );
              bend(
                cedar,
                0.032,
                [
                  [a * 0.2, 0.4, 0.17],
                  [a * 0.15, 0.58, 0.19],
                  [a * 0.06, 0.66, 0.195],
                ],
                7,
              );
            }
            at(
              0,
              0.83,
              0.19,
              () => {
                const pad = (c, z, h, r) =>
                  sheet(26, 4, (u, v) => {
                    const [a, b] = heart(u * tau);
                    return [r * a * v, r * b * v + 0.02, z + h * (1 - v ** 4), c, 0.88 + 0.16 * (1 - v)];
                  });
                at(0, 0, 0, () =>
                  add(
                    new T.ExtrudeGeometry(
                      new T.Shape(outline(0.27, 30).map((q) => new T.Vector2(q[0], q[1] + 0.02))),
                      {
                        depth: 0.05,
                        bevelEnabled: true,
                        bevelSize: 0.014,
                        bevelThickness: 0.014,
                        bevelSegments: 1,
                      },
                    ),
                    mahogany,
                  ),
                );
                pad(denim, 0.064, 0.045, 0.235);
                at(0, 0, 0, () => pad(denim, 0.014, 0.045, 0.235), PI);
                button(gold, 0, 0.045, 0.112, 0.024, 0.014, 8);
              },
              0,
              0.1,
            );
          },
          s * half,
        );
        turn(
          mahogany,
          s * 0.477,
          0.011,
          d * 0.719,
          [
            [0.079, 0],
            [0.092, 0.058],
            [0.065, 0.129],
            [0.055, 0.39],
            [0.091, 0.481],
            [0.096, 0.588],
            [0.08, 0.697],
          ],
          12,
        );
        disc(brass, s * 0.477, 0.15, d * 0.719, 0.066, 0.05, 12);
      }
    slab(plum, 0, 0.686, 0, 1.161, 0.193, 1.477, 0.079);
    slab(cedar, 0, 0.773, 0, 1.311, 0.111, 1.641, 0.114);
    slab(oak, 0, 0.841, 0, 1.365, 0.103, 1.692, 0.123);
    slab(plum, 0, 0.893, 0, 1.278, 0.019, 1.606, 0.092);
    slab(straw, 0, 0.902, 0, 1.24, 0.016, 1.568, 0.08);
    slab(chestnut, 0, 0.909, 0, 1.2, 0.016, 1.53, 0.078);
    // Book-matched veneer mirrors its flame figure down the middle seam.
    for (const s of sides)
      for (let j = 0; j < 9; j++)
        sheet(
          16,
          1,
          (u, v) => {
            const q = (u * 2 - 1) * 0.7,
              x =
                s *
                (0.035 +
                  0.062 * j +
                  0.045 * cos(q * 3.1 + j * 0.45) * (1 + 0.05 * j) +
                  (v - 0.5) * 0.013 * sin(PI * u));
            return [x, 0.9185, q, j % 3 ? 0xe58a4c : 0xb0542a];
          },
          [0, 1, 0],
        );
    box(maple, 0, 0.9183, 0, 0.008, 0.002, 1.44);
    for (const s of sides) at(s * 0.684, 0.841, 0, () => carve(0, 0, 0, 1.4, 0.07, straw), s * half);
    for (const s of sides) at(0, 0.841, s * 0.848, () => carve(0, 0, 0, 1.1, 0.07, straw), s < 0 ? PI : 0);
  }

  // Equal-arm balance. One prize scale against a stack of brass weights.
  function balance() {
    at(0.1, 0.918, -0.47, () => {
      slab(plum, 0, 0.03, 0, 0.86, 0.06, 0.36, 0.06);
      slab(oak, 0, 0.065, 0, 0.82, 0.02, 0.32, 0.05);
      at(0, 0.045, 0.184, () => carve(0, 0, 0, 0.7, 0.045, gold));
      // An oval of dark red lacquer under the spindle.
      sheet(
        32,
        3,
        (u, v, i, j) => {
          const a = tau * u,
            r = [0.25, 0.85, 0.91, 1][j];
          return [0.32 * r * cos(a), 0.079, 0.131 * r * sin(a), [mahogany, wine, gold, copper][j]];
        },
        [0, 1, 0],
      );
      turn(
        brass,
        0,
        0.07,
        0,
        [
          [0.02, 0],
          [0.1, 0.004],
          [0.105, 0.025],
          [0.05, 0.05],
          [0.026, 0.1],
          [0.034, 0.2],
          [0.024, 0.27],
          [0.022, 0.5],
          [0.04, 0.52],
          [0.03, 0.56],
        ],
        16,
      );
      oval(gold, 0, 0.29, 0, 0.045, 0.03, 0.045);
      // Fan-shaped enamel dial behind the moving pointer. Its base
      // clasps the upright below the beam, between the suspended pans.
      at(0, 0.594, 0.031, () => {
        sheet(
          24,
          4,
          (u, v, i, j) => {
            const a = (u - 0.5) * 1.52;
            const r = [0.041, 0.076, 0.19, 0.206, 0.222][j];
            return [
              r * sin(a),
              -r * cos(a),
              0,
              [copper, gold, indigo, night, gold][j],
              0.88 + 0.23 * cos(a * 12),
            ];
          },
          [0, 0, 1],
        );
        for (let i = -2; i <= 2; i++)
          at(
            0,
            0,
            0.004,
            () => {
              inlay(i ? straw : coral, 0, [
                [-0.009, -0.193],
                [0, i ? -0.153 : -0.124],
                [0.009, -0.193],
              ]);
            },
            0,
            0,
            i * 0.29,
          );
      });
      button(brass, 0, 0.6, 0.023, 0.055, 0.057, 16);
      const tilt = -0.1;
      at(
        0,
        0.6,
        0.0,
        () => {
          bend(
            gold,
            0.022,
            [
              [-0.34, -0.015, 0],
              [-0.18, 0.04, 0],
              [0, 0.02, 0],
              [0.18, 0.04, 0],
              [0.34, -0.015, 0],
            ],
            16,
          );
          for (const s of sides) oval(brass, s * 0.34, -0.015, 0, 0.033);
          inlay(plum, 0.041, [
            [-0.014, 0],
            [0.014, 0],
            [0, -0.2],
          ]);
          inlay(coral, 0.044, [
            [-0.008, -0.01],
            [0.008, -0.01],
            [0, -0.18],
          ]);
        },
        0,
        0,
        tilt,
      );
      heartScale(0, 0.68, 0.01, 0.075);
      for (const s of sides) {
        const x = s * 0.34 * cos(tilt),
          y = 0.6 + s * 0.34 * sin(tilt) - 0.02,
          deep = y - 0.3;
        for (let i = 0; i < 3; i++) {
          const a = (i * tau) / 3 + half;
          rod(gold, 0.005, [x, y, 0], [x + 0.13 * cos(a), deep + 0.03, 0.13 * sin(a)], 4);
        }
        turn(
          brass,
          x,
          deep,
          0,
          [
            [0.01, -0.03],
            [0.09, -0.016],
            [0.15, 0.025],
            [0.158, 0.034],
            [0.14, 0.03],
            [0.05, 0],
            [0.01, -0.005],
          ],
          20,
        );
        if (s > 0) at(x, deep + 0.03, 0.01, () => heartScale(0, 0, 0, 0.118), 0.2, -1.25);
        else
          for (const [a, b, r, h] of [
            [-0.04, -0.02, 0.045, 0.1],
            [0.05, 0.02, 0.036, 0.075],
            [-0.02, 0.07, 0.028, 0.055],
          ]) {
            disc(brass, x + a, deep + h / 2, b, r, h, 12);
            disc(gold, x + a, deep + h + 0.006, b, r * 0.55, 0.02, 10);
          }
      }
    });
  }

  function ledger() {
    at(
      -0.21,
      0.921,
      0.3,
      () => {
        slab(wine, 0, 0.02, 0, 0.74, 0.04, 0.5, 0.033);
        box(gold, 0, 0.044, 0.005, 0.04, 0.02, 0.48);
        for (const s of sides) {
          slab(ivory, 0.178 * s, 0.055, 0, 0.338, 0.045, 0.455);
          const page = (u) => 0.08 + 0.024 * sin(u * PI) - 0.009 * u;
          sheet(10, 2, (u, v) => {
            const t = s < 0 ? 1 - u : u;
            return [s * (0.011 + 0.343 * t), page(t), 0.23 * (1 - 2 * v), porcelain];
          });
          if (s === 1) {
            for (let j = 0; j < 8; j++)
              sheet(
                6,
                1,
                (u, v) => {
                  const t = 0.3 + (0.5 + 0.16 * cos(13 * j)) * u;
                  return [0.011 + 0.343 * t, page(t) + 0.005, -0.175 + 0.048 * j - v * 0.011, indigo];
                },
                [0, 1, 0],
              );
            for (let j = 0; j < 4; j++)
              at(0.06, page(0.14) + 0.007, -0.165 + 0.096 * j, () => glyph(j, 0, 0, 0, 0.034), 0, -half);
          } else
            at(
              -0.187,
              page(0.5) + 0.006,
              0,
              () => {
                // Measured study of a scale, with three callouts.
                emblem(rose, 0, 0.03, 0, 0.135, 26);
                emblem(petal, 0, 0.03, 0.002, 0.115, 26);
                emblem(coral, 0, 0.0, 0.004, 0.078, 22);
                emblem(pearl, 0, -0.022, 0.006, 0.042, 18);
                stroke(indigo, 0.003, 0.006, [
                  [-0.15, -0.13],
                  [-0.15, 0.13],
                ]);
                for (const y of [-0.13, 0.0, 0.13])
                  stroke(indigo, 0.003, 0.006, [
                    [-0.162, y],
                    [-0.138, y],
                  ]);
                for (let j = 0; j < 3; j++)
                  stroke(ash, 0.003, 0.01, [
                    [-0.1, -0.155 - 0.02 * j],
                    [0.12 - 0.05 * j, -0.155 - 0.02 * j],
                  ]);
              },
              0,
              -half,
            );
        }
        at(
          0.04,
          0.095,
          0.0,
          () => {
            box(coral, 0, 0, 0.16, 0.036, 0.006, 0.24);
          },
          0,
        );
      },
      0.12,
    );
    at(
      0.2,
      0.955,
      0.34,
      () => {
        rod(night, 0.021, [0, 0, -0.2], [0, 0, 0.12], 8);
        rod(gold, 0.022, [0, 0, 0.05], [0, 0, 0.075], 8);
        rod(gold, 0.012, [0, 0, 0.12], [0, 0, 0.2], 6);
        oval(gold, 0, 0, -0.2, 0.021);
      },
      -0.42,
    );
  }
  // The four moves a Pokémon can hold, laid out to be exchanged.
  function cards() {
    for (let i = 0; i < 4; i++)
      at(
        0.44 + 0.035 * sin(i * 3),
        0.921 + 0.006 * i,
        -0.1 + 0.215 * i,
        () => {
          slab(plum, 0, 0.004, 0, 0.29, 0.008, 0.2, 0.025);
          slab(porcelain, 0, 0.0085, 0, 0.278, 0.006, 0.188, 0.022);
          at(
            0,
            0.013,
            0,
            () => {
              inlay(types[i][0], 0, [
                [-0.125, -0.08],
                [-0.02, -0.08],
                [-0.02, 0.08],
                [-0.125, 0.08],
              ]);
              glyph(i, -0.073, 0, 0.003, 0.068, porcelain);
              for (let j = 0; j < 3; j++)
                stroke(j ? ash : indigo, 0.002, j ? 0.01 : 0.016, [
                  [0.005, 0.05 - 0.045 * j],
                  [0.115 - 0.025 * j, 0.05 - 0.045 * j],
                ]);
            },
            0,
            -half,
          );
        },
        -0.094 + 0.16 * sin(i * 2.1),
      );
  }

  function bench() {
    at(deskX, 0, deskZ, () => {
      table();
      balance();
      ledger();
      cards();
      // Lens on the ledger and cocoa on a coaster at the owner's side.
      at(
        -0.45,
        0.925,
        -0.12,
        () => {
          disc(rose, 0, 0.006, 0, 0.12, 0.012, 18);
          disc(petal, 0, 0.013, 0, 0.1, 0.006, 18);
          turn(
            sky,
            0,
            0.014,
            0,
            [
              [0.02, 0],
              [0.075, 0.004],
              [0.088, 0.03],
              [0.09, 0.13],
              [0.094, 0.15],
              [0.08, 0.148],
              [0.076, 0.05],
            ],
            18,
          );
          disc(0x6d3324, 0, 0.14, 0, 0.078, 0.01, 16);
          oval(porcelain, 0.02, 0.15, 0.01, 0.026, 0.014, 0.022);
          oval(porcelain, -0.025, 0.15, -0.015, 0.022, 0.012, 0.024);
          arc(sky, -0.118, 0.085, 0, 0.04, 0.014, 0, tau, 12);
        },
        0.5,
      );
      at(
        -0.08,
        0.95,
        0.68,
        () => {
          arc(gold, 0, 0, 0, 0.075, 0.012, 0, tau, 18);
          button(0xa7dcea, 0, 0, 0, 0.066, 0.008, 18);
          inlay(porcelain, 0.008, [
            [-0.045, 0.012],
            [-0.01, 0.05],
            [0.018, 0.046],
            [-0.038, -0.012],
          ]);
          rod(rose, 0.017, [0.055, -0.02, 0], [0.2, -0.07, 0], 8);
        },
        0,
        -half,
      );
    });
    finish("Appraisal table • balance, ledger and four moves");
  }
  // Short-range occlusion is evaluated once by the offline compiler. Sample
  // in room space so two different objects can shadow each other's joinery.
  // The phone only receives the shaded vertex colours.
  function finishLight() {
    const density = 32,
      width = 400,
      height = 128,
      depth = 288;
    const stride = width * height;
    const grid = new Uint8Array(stride * depth);
    const offset = new T.Vector3(40, 6, 16);
    const cell = (x, y, z) => floor(x) + width * floor(y) + stride * floor(z);
    const u = new T.Vector3(),
      v = new T.Vector3();
    for (const mesh of root.children) {
      if (!mesh.castShadow) continue;
      const { position: a } = mesh.geometry.attributes,
        ix = mesh.geometry.index.array;
      for (let i = 0; i < ix.length; i += 3) {
        p.fromBufferAttribute(a, ix[i]);
        u.fromBufferAttribute(a, ix[i + 1])
          .sub(p)
          .multiplyScalar(density);
        v.fromBufferAttribute(a, ix[i + 2])
          .sub(p)
          .multiplyScalar(density);
        p.multiplyScalar(density).add(offset);
        const rows = max(1, Math.ceil(v.length() * 1.26)),
          cols = max(1, Math.ceil(u.length() * 1.26));
        for (let j = 0; j <= rows; j++) {
          const f = j / rows,
            x = p.x + f * v.x,
            y = p.y + f * v.y,
            z = p.z + f * v.z;
          if (y < 0) continue;
          for (let k = 0; k <= cols * (1 - f); k++) {
            const t = k / cols;
            grid[cell(x + t * u.x, y + t * u.y, z + t * u.z)] = 1;
          }
        }
      }
    }
    const rays = Array.from({ length: 64 }, (_, i) => {
      const y = (i + 0.5) / 32 - 1,
        r = Math.sqrt(1 - y * y);
      return new T.Vector3(r * cos(i * 2.4), y, r * sin(i * 2.4));
    });
    for (const mesh of root.children) {
      if (!mesh.castShadow) continue;
      const { position, normal, color } = mesh.geometry.attributes;
      for (let i = 0; i < position.count; i++) {
        p.fromBufferAttribute(position, i);
        const { x, y, z } = p;
        if (y < 0) continue;
        n.fromBufferAttribute(normal, i);
        p.multiplyScalar(density).add(offset).addScaledVector(n, 0.94);
        let blocked = 0;
        for (const ray of rays) {
          const weight = ray.dot(n);
          if (weight <= 0) continue;
          for (let j = 1; j < 18; j++) {
            const h = p.y + j * ray.y;
            if (h < offset.y || grid[cell(p.x + j * ray.x, h, p.z + j * ray.z)]) {
              blocked += weight * sq(1 - j / 18);
              break;
            }
          }
        }
        const glass = abs(x - mid) < 1.4 && y > 1.12 && z < 0.47 && z > 0.305;
        const lamp = sq(x - lampX) + sq(y - lampY + 0.12) + sq(z - lampZ);
        const shade = lamp < 0.17 && y > 1.05;
        const glow = (exp(-lamp * 2.1) + 0.25 * exp(-lamp * 0.54)) * (shade ? 0.12 : 1);
        const daylight = exp(-0.96 * sq(x - mid) - 0.7 * sq(y - 2.06) - 0.6 * sq(z - 0.56));
        const value =
          glass || shade
            ? 1.12
            : (0.94 + 0.102 * n.y + 0.045 * n.z) *
              (1 - 0.21 * exp(-3 * y)) *
              (1 - min(0.69, 0.066 * blocked));
        const bounce = glow * 0.83 + daylight * 0.28;
        color.setXYZ(
          i,
          color.getX(i) * value * (1 + bounce) + 0.25 * glow + 0.013 * daylight,
          color.getY(i) * value * (1 + bounce * 0.69) + 0.104 * glow + 0.031 * daylight,
          color.getZ(i) * (0.87 * value + 0.13) * (1 + daylight * 0.29) + 0.012 * glow + 0.043 * daylight,
        );
      }
    }
  }

  shell();
  boards();
  rug();
  threshold();
  window();
  drapes();
  garden();
  archive();
  windowShelf();
  television();
  memoryTree();
  kitchen();
  mugShelf();
  icebox();
  chimes();
  bench();
  finishLight();
}
