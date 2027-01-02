// Mossdeep • the launch gallery. Object positions and visibility stay with the ROM.
export const name = "Mossdeep Space Center 1F";
export const indoor = true;
export const actors = {
  1: 8,
  2: 8,
  3: 2,
  4: 2,
  5: 4, // launch counter, scientist, sailor, elder, visitor
  6: 7,
  7: 2,
  8: 2,
  9: 2, // Magma, including the movable stair guard
  10: 0,
  11: 8, // invisible data pad, Steven
};

export default function launchGallery({ T, root, map, random }) {
  const { PI, sin, cos, min, max, abs, exp, atan2, hypot } = Math;
  const half = PI / 2,
    tau = PI * 2,
    sides = [-1, 1];
  const ink = 0x18263e,
    navy = 0x203b56,
    tide = 0x11546a,
    teal = 0x108384;
  const jade = 0x30b298,
    mint = 0x80edc9,
    ice = 0xcffff0,
    sky = 0x5ecede;
  const slate = 0x506579,
    zinc = 0x89a9b2,
    silver = 0xc4d9d6,
    pearl = 0xfffae7;
  const wax = 0xffe3aa,
    gold = 0xffc04d,
    gleam = 0xffe396,
    bronze = 0xaf6334;
  const wine = 0x872b40,
    red = 0xd53832,
    orange = 0xff6535,
    peach = 0xffa467;
  const walnut = 0x63323a,
    oak = 0xb65832,
    honey = 0xe99550;
  const lamp = new T.Color(2.1, 1.45, 0.65),
    glow = new T.Color(0.37, 1.98, 1.53);
  const mix = (a, b, t) => new T.Color(a).lerp(new T.Color(b), t);
  const seq = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));
  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.61 });
  const frame = new T.Matrix4(),
    p = new T.Vector3(),
    n = new T.Vector3(),
    rgb = new T.Color();
  const position = [],
    normal = [],
    color = [],
    index = [];

  // Batch the shell and each island independently for the field compiler's spatial bins.
  function finish(label) {
    const g = new T.BufferGeometry();
    for (const [key, data] of Object.entries({ position, normal, color }))
      g.setAttribute(key, new T.Float32BufferAttribute(data, 3));
    g.setIndex(index);
    const mesh = new T.Mesh(g, material);
    mesh.name = label;
    mesh.castShadow = mesh.receiveShadow = true;
    root.add(mesh);
    position.length = normal.length = color.length = index.length = 0;
  }
  function at(x, y, z, draw, yaw = 0, pitch = 0, roll = 0, scale = 1) {
    const parent = frame.clone();
    frame.makeRotationFromEuler(new T.Euler(pitch, yaw, roll, "YXZ"));
    frame.scale(p.setScalar(scale)).setPosition(x, y, z).premultiply(parent);
    draw();
    frame.copy(parent);
  }
  const top = (x, y, z, draw, yaw) => at(x, y, z, draw, yaw, -half);
  function vertex(x, y, z, nx, ny, nz, c, light = 1) {
    const i = position.length / 3;
    p.set(x, y, z).applyMatrix4(frame).toArray(position, position.length);
    n.set(nx, ny, nz).transformDirection(frame).toArray(normal, normal.length);
    rgb.set(c);
    const k = light * (0.9 + 0.1 * n.y + 0.04 * n.z);
    // Narrow reflected sky along turned metal, warm brass on the opposite edge.
    let glint = 0;
    if (c === zinc || c === silver || c === gold || c === slate)
      glint = 0.29 * max(0, 0.61 * n.x + 0.52 * n.y + 0.595 * n.z) ** 16 + 0.16 * max(0, -n.x) ** 12;
    color.push(rgb.r * k + 0.88 * glint, rgb.g * k + glint, rgb.b * (0.2 + 0.8 * k) + 1.12 * glint);
    return i;
  }
  const quad = (a, b, c, d) => index.push(a, b, c, a, c, d);
  function strip(a, b, loop = false) {
    for (let i = 0; i < a.length - (loop ? 0 : 1); i++) {
      const j = (i + 1) % a.length;
      quad(a[i], a[j], b[j], b[i]);
    }
  }
  // A spun cross-section also forms the radiused corners of the consoles.
  // Rows are height, radius, pigment, normal elevation and reflected light.
  function lathe(x, z, rows, count = 12, dx = 0, dz = 0) {
    const arc = [];
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < count / 4 + (dx || dz ? 1 : 0); i++) {
        const a = j * half + (i * tau) / count;
        arc.push([sin(a), cos(a), j < 2 ? dx : -dx, j === 0 || j === 3 ? dz : -dz]);
      }
    let prev, pole;
    for (const [y, r, c, a = 0, k = 1] of rows) {
      if (!r) {
        if (!prev) {
          pole = vertex(x, y, z, 0, -1, 0, c, k);
          continue;
        }
        const center = vertex(x, y, z, 0, 1, 0, c, k);
        for (let i = 0; i < prev.length; i++) index.push(center, prev[i], prev[(i + 1) % prev.length]);
        continue;
      }
      const row = arc.map(([u, v, s, t]) =>
        vertex(x + s + r * u, y, z + t + r * v, u * cos(a), sin(a), v * cos(a), c, k),
      );
      if (prev) strip(prev, row, true);
      else if (pole !== undefined)
        for (let i = 0; i < row.length; i++) index.push(pole, row[(i + 1) % row.length], row[i]);
      prev = row;
    }
  }
  function slab(c, x, y, z, w, h, d, r = 0.065) {
    r = min(r, w * 0.47, d * 0.47);
    const b = min(h * 0.34, r * 0.64, 0.035),
      lo = y - h / 2,
      hi = y + h / 2;
    lathe(
      x,
      z,
      [
        [lo, r - b, c, -1.16, 0.55],
        [lo + b, r, c, 0, 0.78],
        [hi - b, r, c],
        [hi, r - b, c, half, 1.12],
        [hi, 0, c, half],
      ],
      r > 0.24 ? 16 : r > 0.08 ? 8 : 4,
      w / 2 - r,
      d / 2 - r,
    );
  }
  const panel = (c, x, y, z, w, h, d, r) => at(x, y, z, () => slab(c, 0, 0, 0, w, d, h, r), 0, half);
  const drum = (c, x, y, z, r, h, m = 12) =>
    lathe(
      x,
      z,
      [
        [y - h / 2, r, c, 0, 0.72],
        [y + h / 2, r, c, 0.57, 1.13],
        [y + h / 2, 0, c, half],
      ],
      m,
    );
  const dial = (c, x, y, z, r, d, m) => at(x, y, z, () => drum(c, 0, 0, 0, r, d, m), 0, half);
  function globe(c, x, y, z, r, m = 12) {
    const rows = seq(m / 2 - 1, (i) => {
      const a = ((i + 1) * tau) / m - half;
      return [y + r * sin(a), r * cos(a), c, a, 1 + 0.25 * sin(a)];
    });
    lathe(x, z, [[y - r, 0, c, -half, 0.52], ...rows, [y + r, 0, c, half, 1.22]], m);
  }
  function tube(c, r, points, steps = points.length - 1, slices = 6) {
    const path = new T.CatmullRomCurve3(points.map((a) => new T.Vector3(...a)));
    const g = new T.TubeGeometry(path, steps, r, slices);
    const { position: v, normal: f } = g.attributes,
      base = position.length / 3;
    for (let i = 0; i < v.count; i++)
      vertex(v.getX(i), v.getY(i), v.getZ(i), f.getX(i), f.getY(i), f.getZ(i), c);
    for (const i of g.index.array) index.push(i + base);
    g.dispose();
  }
  const rod = (c, r, a, b) => tube(c, r, [a, b]);
  // Printed and inlaid detail in local XY. Every stroke has a real front normal.
  function fill(c, z, points) {
    const v = points.map(([x, y, k]) => vertex(x, y, z, 0, 0, 1, c, k));
    for (const [a, b, d] of T.ShapeUtils.triangulateShape(
      points.map(([u, w]) => new T.Vector2(u, w)),
      [],
    ))
      index.push(v[a], v[b], v[d]);
  }
  const rect = (c, x, y, z, w, h) =>
    fill(c, z, [
      [x - w / 2, y - h / 2],
      [x + w / 2, y - h / 2],
      [x + w / 2, y + h / 2],
      [x - w / 2, y + h / 2],
    ]);
  function stroke(c, z, w, pts) {
    let prev;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[max(0, i - 1)],
        b = pts[min(i + 1, pts.length - 1)],
        [x, y] = pts[i];
      const l = hypot(x - a[0], y - a[1]) || 1,
        r = hypot(b[0] - x, b[1] - y) || 1;
      const t = atan2((y - a[1]) / l + (b[1] - y) / r, (x - a[0]) / l + (b[0] - x) / r);
      const edge = sides.map((s) =>
        vertex(x + s * w * 0.5 * sin(t), y - s * w * 0.5 * cos(t), z, 0, 0, 1, c),
      );
      if (prev) quad(prev[0], prev[1], edge[1], edge[0]);
      prev = edge;
    }
  }
  function oval(c, x, y, z, w, h = w, m = 16) {
    const mid = vertex(x, y, z, 0, 0, 1, c);
    const loop = seq(m, (i) => {
      const a = (i * tau) / m;
      return vertex(x + w * cos(a), y + h * sin(a), z, 0, 0, 1, c, 0.93 + 0.124 * sin(a + 0.725));
    });
    for (let i = 0; i < m; i++) index.push(mid, loop[i], loop[(i + 1) % m]);
  }
  function ring(c, x, y, z, r, w, a = 0, b = tau, m = 32) {
    const row = (t) =>
      seq(m + 1, (i) =>
        vertex(x + t * cos(a + ((b - a) * i) / m), y + t * sin(a + ((b - a) * i) / m), z, 0, 0, 1, c),
      );
    strip(row(r), row(r - w));
  }
  function star(c, x, y, z, r) {
    fill(
      c,
      z,
      seq(8, (i) => [
        x + cos((i * PI) / 4) * r * (i % 2 ? 0.34 : 0.81),
        y + sin((i * PI) / 4) * r * (i % 2 ? 0.34 : 1),
      ]),
    );
  }

  const exit = map.warps.filter((w) => w.to === "0.6");
  const door = (exit[0].x + exit[1].x) / 2;
  const stair = map.warps.find((w) => w.to === "14.10");
  const west = -0.5,
    east = map.width - 0.5,
    south = map.height - 0.5,
    cx = (west + east) / 2;
  const plans = [],
    desks = [],
    stools = [];
  for (let z = 0; z < map.height; z++)
    for (let x = 0; x < map.width; x++) {
      const id = map.tile(x, z);
      if (id === 0x368) plans.push([x + 0.5, z + 0.5]);
      if (id === 0x36b) desks.push([x + 0.5, z]);
      if (id === 0x361) stools.push([x, z]);
    }

  // Sea glass terrazzo. Broad, staggered pours, skylight falling between
  // rafters, a cooler penumbra at the kickboards and pools under the desks.
  slab(ink, cx, -0.34, 4.5, 16.49, 0.54, 10.49, 0.34);
  slab(teal, cx, -0.172, 4.5, 16.45, 0.171, 10.45, 0.31);
  slab(bronze, cx, -0.085, 4.5, 16.39, 0.075, 10.39, 0.27);
  slab(navy, cx, -0.055, 4.5, 16.34, 0.088, 10.34, 0.226);
  const shadows = [...plans.map(([x, z]) => [x, z, 0.9, 0.85]), ...desks.map(([x, z]) => [x, z, 0.88, 0.38])];
  function glaze(x, z) {
    const u = x + 0.51 * z + 0.18 * sin(z * 1.22);
    const sun = 0.34 * exp(-((z - 4.45) ** 2) * 0.044) * (0.5 + 0.5 * cos(u * 2.46)) ** 1.5;
    let k = 0.928 + sun * 0.41 + 0.025 * sin(3.4 * x + z) * cos(z * 5.3) + 0.03 * random();
    k *= 1 - 0.38 * exp(-max(0, z - 1.33) * 3.6) - 0.27 * exp(-3 * min(x - west, east - x, south - z));
    for (const [a, b, w, d] of shadows) {
      const h = max(0, abs(x - a) - w + 0.15),
        v = max(0, abs(z - b) - d + 0.08);
      k *= 1 - 0.51 * exp(-8 * (h * h + v * v));
    }
    const sea = mix(0x5e92a7, 0xd5e1cb, 0.46 + 0.14 * sin(u * 0.93) + 0.07 * sin(z * 2.1));
    return mix(sea, 0xffe19e, sun).multiplyScalar(k);
  }
  for (let j = 0; j < 5; j++) {
    const edges = [west, ...seq(4, (i) => 1.16 + (j % 2) * 1.95 + 3.76 * i), east];
    for (let i = 1; i < edges.length; i++) {
      const x0 = edges[i - 1],
        x1 = edges[i],
        N = Math.ceil((x1 - x0) * 5);
      let prev;
      for (let l = 0; l <= 12; l++) {
        const z = west + j * 2 + (2 * l) / 12;
        const row = seq(N + 1, (t) => {
          const x = x0 + ((x1 - x0) * t) / N;
          return vertex(x, 0, z, 0, 1, 0, glaze(x, z), 1 + 0.022 * sin(34 * i + j));
        });
        if (prev) strip(row, prev);
        prev = row;
      }
      if (i > 1) top(x0, 0.002, west + j * 2 + 1, () => rect(zinc, 0, 0, 0, 0.012, 2));
    }
    if (j) top(cx, 0.0025, west + j * 2, () => rect(zinc, 0, 0, 0, 16, 0.013));
  }
  for (let i = 0; i < 830; i++) {
    const x = west + 0.1 + random() * 15.8,
      z = 1.5 + 7.9 * random();
    const r = 0.008 + 0.044 * random() ** 2;
    const c = mix(glaze(x, z), i % 3 ? pearl : tide, 0.14 + 0.24 * random());
    const a = vertex(x, 0.003, z, 0, 1, 0, c);
    vertex(x + r * 0.65, 0.003, z + r * 0.46, 0, 1, 0, c);
    vertex(x + r * 1.4, 0.003, z - 0.33 * r, 0, 1, 0, c);
    index.push(a, a + 1, a + 2);
  }
  top(cx, 0.004, 5.5, () => {
    for (const s of sides) {
      rect(teal, s * 7.72, 0, 0, 0.088, 8);
      rect(wax, s * 7.605, 0, 0, 0.033, 8);
      rect(teal, s * 4.42, -3.83, 0, 6.55, 0.069);
      rect(wax, s * 4.42, -3.753, 0, 6.43, 0.029);
    }
  });
  finish("Terrazzo • reflected hangar lights");

  // The cartridge's round seats are passable, even in the trainers' two-step
  // approach lanes. Recess the red leather and brass sockets into the deck.
  for (const [x, z] of stools)
    top(x, 0.005, z, () => {
      oval(slate, 0, 0, 0, 0.31, 0.31, 24);
      ring(silver, 0, 0, 0.002, 0.295, 0.048, 0, tau, 24);
      ring(gold, 0, 0, 0.004, 0.245, 0.031, 0, tau, 24);
      oval(wine, 0, 0, 0.006, 0.219, 0.219, 24);
      oval(0xe96449, 0, 0.014, 0.008, 0.183, 0.177, 24);
      ring(0xffbb80, 0, 0.01, 0.01, 0.171, 0.021, 0.25, 1.92, 9);
    });
  // Enamel mission patch in the open central aisle. Its ascent curve
  // continues as a pair of brass rails leading out through both door tiles.
  top(door, 0.005, 5.51, () => {
    for (const s of sides) {
      rect(teal, s * 0.854, -2.144, 0, 0.119, 2.31);
      rect(gold, s * 0.854, -2.144, 0.002, 0.048, 2.31);
    }
  });
  at(
    door + 0.29,
    0.005,
    5.51,
    () => {
      oval(tide, 0, 0, 0.003, 1.76, 1.76, 72);
      ring(gold, 0, 0, 0.005, 1.712, 0.059, 0, tau, 72);
      ring(jade, 0, 0, 0.005, 1.604, 0.081, 0, tau, 72);
      oval(navy, 0, 0, 0.006, 1.494, 1.494, 64);
      for (let i = 0; i < 36; i++)
        ring(wax, 0, 0, 0.008, 1.584, i % 3 ? 0.021 : 0.058, (i * tau) / 36, (i * tau) / 36 + 0.037, 2);
      oval(gleam, -0.36, 0.29, 0.009, 0.739, 0.739, 40);
      oval(0xf19c44, -0.19, 0.41, 0.011, 0.632, 0.632, 40);
      for (const [x, y, r] of [
        [-0.56, 0.65, 0.16],
        [0.072, 0.708, 0.086],
        [-0.24, 0.07, 0.108],
        [-0.6, 0.39, 0.051],
      ])
        oval(honey, x, y, 0.013, r);
      for (const [x, y, r] of [
        [-0.98, -0.74, 0.116],
        [0.8, -0.89, 0.087],
        [1.08, -0.32, 0.155],
        [-0.92, 0.87, 0.073],
        [-0.14, 1.219, 0.104],
        [0.43, -1.11, 0.054],
        [-1.24, 0.37, 0.087],
      ])
        star(ice, x, y, 0.013, r);
      fill(orange, 0.015, [
        [-1.32, -0.38],
        [-0.94, -0.52],
        [-0.6, -0.58],
        [-0.28, -0.48],
        [0.38, -0.03],
        [0.14, -0.66],
        [-0.42, -0.898],
        [-0.77, -0.81],
      ]);
      fill(gleam, 0.017, [
        [-1.06, -0.53],
        [-0.53, -0.67],
        [-0.24, -0.566],
        [0.17, -0.29],
        [-0.27, -0.76],
        [-0.61, -0.77],
      ]);
      at(
        0.367,
        0.138,
        0,
        () => {
          for (const s of sides)
            fill(orange, 0.019, [
              [s * 0.13, 0.064],
              [s * 0.444, -0.282],
              [s * 0.492, -0.741],
              [s * 0.159, -0.504],
            ]);
          fill(pearl, 0.021, [
            [-0.186, -0.558],
            [-0.259, 0.046],
            [-0.216, 0.48],
            [0, 1.105],
            [0.216, 0.48],
            [0.259, 0.046],
            [0.186, -0.558],
          ]);
          fill(red, 0.023, [
            [-0.213, 0.48],
            [0, 1.11],
            [0.213, 0.48],
            [0, 0.416],
          ]);
          oval(teal, 0, 0.106, 0.023, 0.154);
          oval(ice, 0, 0.106, 0.025, 0.104);
          rect(gold, 0, -0.425, 0.023, 0.413, 0.081);
          rect(orange, 0, -0.365, 0.025, 0.058, 0.52);
        },
        0,
        0,
        -0.667,
      );
    },
    0,
    -half,
    0,
    0.922,
  );
  top(door, 0.007, exit[0].z, () => {
    rect(wine, 0, 0, 0, 2, 1);
    rect(red, 0, 0, 0.003, 1.93, 0.945);
    rect(orange, 0, 0, 0.005, 1.871, 0.82);
    for (const s of sides) {
      rect(gleam, s * 0.866, 0, 0.007, 0.052, 0.809);
      stroke(wax, 0.009, 0.079, [
        [s * 0.51 - 0.235, 0.13],
        [s * 0.51, -0.066],
        [s * 0.51 + 0.235, 0.13],
      ]);
    }
  });
  finish("Launch insignia • seat wells and south exit");

  // Two generations of the launch vehicle. A cutaway skirt, gimballed bells,
  // strap-on motors and a separate crew capsule read even at tabletop scale.
  function rocket(accent, heavy) {
    function bell(x, y, r) {
      lathe(
        x,
        0,
        [
          [y, r, ink, -0.5],
          [y + 0.032, r * 1.03, zinc],
          [y + 0.113, r * 0.66, slate],
          [y + 0.185, r * 0.54, ink],
          [y + 0.23, r * 0.76, gold],
          [y + 0.269, r * 0.76, bronze],
        ],
        12,
      );
    }
    bell(0, 0, 0.237);
    lathe(
      0,
      0,
      [
        [0.197, 0.245, ink],
        [0.262, 0.302, zinc],
        [0.33, 0.321, slate],
        [0.36, 0.321, ink],
        [0.373, 0.322, accent],
        [0.53, 0.324, accent],
        [0.548, 0.324, wax],
        [0.6, 0.325, pearl],
        [1.342, 0.325, pearl],
        [1.353, 0.328, navy],
        [1.42, 0.328, navy],
        [1.433, 0.323, pearl],
        [1.77, 0.322, pearl],
        [1.792, 0.324, zinc],
        [1.83, 0.324, gold],
        [1.86, 0.309, accent],
        [1.972, 0.272, accent, 0.33],
        [1.983, 0.27, pearl, 0.22],
        [2.315, 0.245, pearl, 0.08],
        [2.422, 0.216, pearl, 0.4],
        [2.435, 0.215, accent, 0.41],
        [2.604, 0.132, accent, 0.54],
        [2.764, 0.036, accent, 0.68],
        [2.788, 0, gleam],
      ],
      24,
    );
    for (let i = 0; i < 8; i++)
      at(
        0,
        0,
        0,
        () => {
          rect(i % 2 ? navy : accent, 0, 1.552, 0.327, 0.115, 0.264);
          if (!(i % 2)) {
            dial(gold, 0, 2.167, 0.25, 0.121, 0.042);
            dial(ink, 0, 2.167, 0.275, 0.092, 0.037);
            oval(sky, 0, 2.167, 0.296, 0.071);
            oval(ice, 0.021, 2.189, 0.3, 0.026);
          }
        },
        (tau * i) / 8,
      );
    for (const s of sides) {
      if (heavy) {
        const x = s * 0.46;
        bell(x, 0.049, 0.128);
        lathe(
          x,
          0,
          [
            [0.229, 0.119, ink],
            [0.273, 0.155, accent],
            [0.385, 0.156, accent],
            [0.397, 0.156, wax],
            [0.52, 0.156, pearl],
            [1.208, 0.154, pearl],
            [1.231, 0.155, navy],
            [1.274, 0.156, navy],
            [1.327, 0.15, accent, 0.22],
            [1.474, 0.095, accent, 0.53],
            [1.58, 0, gleam],
          ],
          12,
        );
        rod(gold, 0.031, [s * 0.572, 0.418, 0.107], [s * 0.572, 1.16, 0.107]);
      }
      at(s * (heavy ? 0.482 : 0.22), 0, 0, () => {
        const shape = [
          [0, 0.982],
          [s * 0.311, 0.377],
          [s * 0.332, 0.064],
          [s * 0.167, 0.177],
          [0, 0.222],
        ];
        fill(accent, 0.052, shape);
        at(
          0,
          0,
          -0.052,
          () =>
            fill(
              accent,
              0,
              shape.map(([x, y]) => [-x, y]),
            ),
          PI,
        );
        for (let i = 0; i < shape.length; i++) {
          const [x, y] = shape[i],
            [u, v] = shape[(i + 1) % shape.length];
          const side = (a, b, h) => vertex(a, b, h, s * (y - v), s * (u - x), 0, i ? wine : peach);
          quad(side(x, y, s * 0.052), side(u, v, s * 0.052), side(u, v, -s * 0.052), side(x, y, -s * 0.052));
        }
        fill(gold, 0.056, [
          [s * 0.083, 0.243],
          [s * 0.274, 0.176],
          [s * 0.273, 0.246],
          [s * 0.095, 0.329],
        ]);
      });
    }
    panel(tide, 0, 0.872, 0.313, 0.139, 0.553, 0.046);
    star(gleam, 0, 0.953, 0.34, 0.078);
    rect(pearl, 0, 0.757, 0.34, 0.042, 0.136);
  }

  // Oak-edged light tables, each with its own drawing and brass sliding rule.
  function bench(depth) {
    for (const s of sides) {
      const x = s * 0.758;
      slab(navy, x, 0.073, 0, 0.301, 0.139, depth - 0.154, 0.115);
      slab(zinc, x, 0.131, 0, 0.263, 0.083, depth - 0.195);
      slab(teal, x, 0.399, 0, 0.187, 0.536, depth - 0.359);
      slab(tide, x, 0.524, 0, 0.244, 0.194, depth - 0.297);
      dial(gold, x, 0.315, depth / 2 - 0.172, 0.054, 0.037, 8);
    }
    slab(slate, 0, 0.44, -0.06, 1.54, 0.193, 0.212);
    slab(ink, 0, 0.61, 0, 1.908, 0.137, depth - 0.073, 0.124);
    slab(oak, 0, 0.699, 0, 1.979, 0.151, depth, 0.137);
    slab(honey, 0, 0.764, 0, 1.982, 0.051, depth + 0.004, 0.139);
    slab(wax, 0, 0.792, 0, 1.91, 0.036, depth - 0.059, 0.124);
    for (const s of sides) panel(gold, s * 0.661, 0.687, depth * 0.5, 0.222, 0.076, 0.024);
  }
  function mug(x, z, c) {
    lathe(
      x,
      z,
      [
        [0.81, 0.085, c],
        [0.833, 0.105, c],
        [1.016, 0.118, c],
        [1.034, 0.118, pearl, half],
        [1.034, 0.096, pearl, half],
        [1.001, 0.093, walnut, half],
        [1.001, 0, walnut],
      ],
      16,
    );
    tube(
      c,
      0.022,
      [
        [x + 0.093, 0.993, z],
        [x + 0.19, 0.982, z],
        [x + 0.196, 0.91, z],
        [x + 0.108, 0.865, z],
      ],
      8,
    );
    star(gleam, x, 0.931, z + 0.115, 0.062);
  }
  function diagram(variant) {
    const paper = variant % 2 ? 0x247a91 : 0xffedc5,
      dye = variant % 2 ? ice : tide;
    const trace = variant % 2 ? sky : honey;
    rect(slate, 0, 0, 0, 1.679, 1.51);
    rect(paper, 0, 0.002, 0.004, 1.639, 1.47);
    for (const s of sides) {
      rect(trace, s * 0.75, 0, 0.008, 0.014, 1.367);
      rect(trace, 0, s * 0.674, 0.008, 1.517, 0.014);
      for (let i = 0; i < 6; i++)
        rect(trace, s * 0.608, 0.533 - 0.071 * i, 0.01, 0.191 - 0.07 * random(), 0.023);
      rect(dye, s * 0.607, 0.573, 0.012, 0.21, 0.03);
    }
    if (variant === 0 || variant === 3) {
      for (const s of sides) {
        stroke(dye, 0.013, 0.023, [
          [0, 0.557],
          [s * 0.109, 0.363],
          [s * 0.147, 0.116],
          [s * 0.147, -0.43],
          [s * 0.298, -0.535],
          [s * 0.287, -0.261],
          [s * 0.147, -0.072],
        ]);
        stroke(trace, 0.012, 0.017, [
          [s * 0.26, 0.259],
          [s * 0.42, 0.259],
          [s * 0.42, -0.532],
          [s * 0.29, -0.532],
        ]);
        oval(dye, s * 0.418, 0.252, 0.015, 0.029);
      }
      for (const y of [-0.43, -0.33, 0.092, 0.336]) rect(dye, 0, y, 0.011, 0.292, 0.027);
      ring(dye, 0, 0.22, 0.013, 0.081, 0.024, 0, tau, 16);
      for (let i = -1; i <= 1; i++) rect(orange, i * 0.086, -0.487, 0.014, 0.054, 0.092);
    } else {
      for (let i = 0; i < 3; i++) ring(dye, 0, -0.033, 0.014, 0.183 + i * 0.171, 0.018);
      for (let i = 0; i < 5; i++) {
        const a = 0.427 + i * 2.617;
        oval(gold, 0.351 * sin(a), -0.033 + 0.351 * cos(a), 0.017, 0.047);
      }
      for (const s of sides) rect(trace, 0, 0, 0.011, s < 0 ? 0.015 : 1.205, s > 0 ? 0.015 : 1.221);
    }
    rect(trace, 0.565, -0.508, 0.012, 0.347, 0.198);
    for (let i = 0; i < 3; i++) rect(dye, 0.553, -0.458 - i * 0.049, 0.014, 0.265 - i * 0.045, 0.023);
  }
  function tellurium() {
    lathe(
      0,
      0,
      [
        [0, 0.285, walnut],
        [0.042, 0.299, oak],
        [0.084, 0.281, gold, 0.66],
        [0.117, 0.19, teal, 1],
        [0.136, 0.067, bronze],
        [0.298, 0.046, gold],
        [0.323, 0, gleam],
      ],
      20,
    );
    globe(0x208ca9, 0, 0.532, 0, 0.273, 20);
    at(
      0,
      0.532,
      0,
      () => {
        // Raised island chains on a tilted ocean globe.
        for (let i = 0; i < 14; i++) {
          const a = i * 2.398,
            y = 0.196 * sin(i * 1.37),
            r = Math.sqrt(0.257 ** 2 - y * y);
          globe(i % 3 ? 0x79b84b : 0xbcd94c, r * sin(a), y, r * cos(a), 0.045 + 0.051 * random(), 8);
        }
        rod(gold, 0.02, [0, -0.339, 0], [0, 0.342, 0]);
        tube(
          gold,
          0.021,
          seq(17, (i) => [0.338 * sin((i * PI) / 16), -0.338 * cos((i * PI) / 16), 0]),
        );
      },
      0.45,
      0.09,
      -0.412,
    );
    rod(bronze, 0.021, [0, 0.172, 0], [-0.473, 0.172, 0]);
    rod(gold, 0.022, [-0.473, 0.172, 0], [-0.473, 0.464, 0]);
    globe(wax, -0.473, 0.487, 0, 0.111);
  }
  plans.forEach(([x, z], i) =>
    at(x, 0, z, () => {
      bench(1.901);
      slab(i % 2 ? tide : teal, 0, 0.819, 0, 1.85, 0.031, 1.768, 0.091);
      top(0, 0.836, 0, () => diagram(i), i % 2 ? -0.055 : 0.038);
      slab(gold, -0.777, 0.868, 0, 0.072, 0.023, 1.616, 0.026);
      top(-0.777, 0.883, 0, () => {
        for (let j = 0; j < 18; j++) rect(bronze, -0.011, -0.663 + j * 0.078, 0, j % 3 ? 0.021 : 0.04, 0.012);
      });
      for (const s of sides) drum(zinc, -0.777, 0.891, 0.744 * s, 0.059, 0.028, 8);
      at(
        0.62,
        0.882,
        0.342,
        () => {
          rod(i % 2 ? orange : gold, 0.024, [0, 0, -0.288], [0, 0, 0.288]);
          rod(pearl, 0.026, [0, 0, -0.326], [0, 0, -0.261]);
          rod(walnut, 0.014, [0, 0, 0.285], [0, 0, 0.33]);
        },
        -0.354,
      );
      if (!i) {
        // The ROM exchanges the NW blueprint tile (2,5) for a DataPad.
        // A clipped slip works in either state. Only the game supplies the message.
        top(
          -0.414,
          0.864,
          -0.429,
          () => {
            rect(walnut, 0, 0, 0, 0.576, 0.425);
            rect(pearl, 0, 0, 0.006, 0.539, 0.396);
            for (let j = 0; j < 3; j++)
              rect(slate, -0.067, 0.054 - j * 0.068, 0.009, 0.287 - j * 0.032, 0.023);
            oval(red, 0.146, -0.071, 0.012, 0.074);
            star(gleam, 0.146, -0.071, 0.015, 0.053);
            panel(silver, 0, 0.186, 0.024, 0.227, 0.093, 0.029, 0.031);
          },
          -0.22,
        );
        mug(0.597, -0.61, teal);
      } else if (i === 1 || i === 3) {
        // Horizontal scale models on two individual saddles. Keep the south
        // trainer's view over the rear edge of the table clear.
        const size = i === 1 ? 0.454 : 0.408;
        at(
          0,
          0.866,
          0.147,
          () => {
            for (const s of sides) {
              slab(bronze, s * 0.367, 0.058, 0, 0.115, 0.112, 0.447);
              slab(gold, s * 0.367, 0.143, 0, 0.076, 0.106, 0.312);
            }
            at(-1.39 * size, 0.281, 0, () => rocket(i === 1 ? orange : teal, i === 3), 0, 0.574, -half, size);
          },
          i === 1 ? 0.485 : -0.488,
        );
      } else {
        at(0.042, 0.86, 0.338, tellurium, -0.202);
        mug(0.622, -0.585, red);
      }
      finish(
        [
          "Steven • blueprint and memo clip",
          "Lunar vehicle • section drawing",
          "Earth and Moon • brass orrery",
          "Heavy vehicle • assembly drawing",
        ][i],
      );
    }),
  );

  // The north row of the computer metatiles is only an overhang in the
  // original art. Keep the glass, case and keyboard inside the single solid row.
  function display(type) {
    panel(ink, 0, 0, 0, 0.85, 0.578, 0.178, 0.081);
    panel(silver, 0, 0, 0.068, 0.836, 0.554, 0.109, 0.079);
    panel(tide, 0, 0.015, 0.115, 0.746, 0.459, 0.034, 0.061);
    panel(navy, 0, 0.015, 0.136, 0.696, 0.412, 0.021, 0.055);
    if (type === 0) {
      for (let i = -2; i <= 2; i++) rect(tide, 0, 0.015 + i * 0.061, 0.149, 0.616, 0.011);
      stroke(
        glow,
        0.153,
        0.016,
        seq(29, (i) => [i * 0.0215 - 0.301, 0.013 + (0.05 + 0.067 * sin(i * 0.388)) * sin(i * 0.76)]),
      );
      stroke(gold, 0.155, 0.015, [
        [-0.298, -0.109],
        [-0.151, -0.073],
        [-0.068, -0.093],
        [0.044, 0.095],
        [0.283, 0.133],
      ]);
    } else {
      for (let i = 1; i <= 3; i++) ring(teal, -0.102, 0.013, 0.15, i * 0.057, 0.009, 0, tau, 20);
      for (let i = 0; i < 4; i++) rect(mint, 0.212, 0.135 - i * 0.066, 0.15, 0.063 + random() * 0.093, 0.027);
      stroke(glow, 0.153, 0.018, [
        [-0.102, 0.013],
        [0.028, 0.14],
      ]);
      for (const [u, v] of [
        [-0.164, 0.089],
        [-0.129, -0.044],
        [0.018, 0.127],
      ])
        oval(lamp, u, v, 0.157, 0.022);
    }
    for (let j = 0; j < 3; j++) rect(j ? teal : orange, -0.319 + 0.064 * j, -0.235, 0.13, 0.045, 0.02);
    rect(glow, 0.292, -0.224, 0.13, 0.078, 0.023);
  }
  function keys(x, y, z) {
    slab(slate, x, y, z, 0.675, 0.051, 0.222, 0.028);
    top(x, y + 0.028, z, () => {
      for (let j = 0; j < 3; j++)
        for (let i = 0; i < 8; i++)
          rect(
            i === 7 ? (j === 0 ? orange : teal) : pearl,
            (i - 3.5) * 0.079,
            0.059 * (1 - j),
            0,
            0.067,
            0.047,
          );
    });
  }
  function gauge(x, y, z, r, a) {
    dial(slate, x, y, z, r, 0.06, 16);
    oval(wax, x, y, z + 0.033, r * 0.843, r * 0.843, 16);
    for (let i = 0; i < 7; i++) {
      const b = 0.2 + i * 0.452;
      stroke(
        i < 2 ? red : ink,
        z + 0.036,
        r * 0.084,
        [0.564, 0.773].map((f) => [x + r * f * cos(b), y + r * f * sin(b)]),
      );
    }
    stroke(red, z + 0.039, r * 0.127, [
      [x, y - r * 0.115],
      [x + r * 0.68 * cos(a), y + r * 0.68 * sin(a)],
    ]);
    oval(ink, x, y - r * 0.115, z + 0.041, 0.156 * r);
  }
  function switches(x, y, z, count) {
    for (let j = 0; j < count; j++) {
      const u = x + (j - (count - 1) * 0.5) * 0.103;
      rect(ink, u, y, z, 0.078, 0.098);
      rect([glow, orange, gold, silver][j % 4], u, y + 0.01, z + 0.003, 0.057, 0.054);
    }
  }
  desks.forEach(([x, z], i) =>
    at(x, 0, z, () => {
      bench(0.916);
      slab(teal, 0, 0.813, 0.018, 1.834, 0.032, 0.783, 0.092);
      slab(slate, -0.431, 0.86, -0.172, 0.675, 0.068, 0.392);
      at(-0.431, 1.154, -0.234, () => display(i), 0.076, -0.413);
      keys(-0.43, 0.86, 0.243);
      at(
        0.184,
        0.961,
        -0.128,
        () => {
          panel(zinc, 0, 0, 0, 0.406, 0.306, 0.224);
          gauge(0, 0.034, 0.118, 0.115, 1.12 + i);
          switches(0, -0.095, 0.116, 3);
        },
        0,
        -0.462,
      );
      for (let j = 0; j < 3; j++) {
        const u = 0.077 + 0.113 * j;
        drum(ink, u, 0.849, 0.237, 0.048, 0.048, 8);
        drum(j === i ? red : gold, u, 0.891, 0.237, 0.04, 0.062, 8);
      }
      slab(navy, 0.635, 0.962, 0, 0.434, 0.259, 0.637);
      for (let j = 0; j < 2; j++) {
        const v = 0.917 + j * 0.107;
        panel(silver, 0.635, v, 0.321, 0.352, 0.077, 0.033, 0.013);
        rect(ink, 0.588, v, 0.339, 0.191, 0.021);
        rect(glow, 0.757, v, 0.34, 0.048, 0.029);
      }
      // Stacked tapes with paper identification bands.
      for (let j = 0; j < 2; j++)
        at(
          0.636,
          1.117 + j * 0.046,
          -0.05,
          () => {
            slab(j ? orange : ice, 0, 0, 0, 0.35, 0.044, 0.255, 0.023);
            top(0, 0.025, 0, () => rect(wax, 0, 0, 0, 0.096, 0.246));
          },
          0.157 - 0.32 * j,
        );
      finish(i ? "Tracking station • azimuth" : "Tracking station • signal");
    }),
  );

  // Beyond the nine clerestory lights: layers of open sea, headlands and
  // wind-sheared cloud caps. Recess the horizon behind the structural ribs.
  function coast() {
    const left = 2.39,
      right = 11.58;
    const bands = [
      [0.45, tide],
      [1.18, teal],
      [1.82, sky],
      [1.84, 0xffeba5],
      [2.35, 0xffd69d],
      [3.15, 0x88dddd],
      [4.54, 0x389ccc],
    ];
    let last;
    for (const [h, c] of bands) {
      const row = [left, right].map((x) => vertex(x, h, -0.521, 0, 0, 1, c, 1.44));
      if (last) strip(last, row);
      last = row;
    }
    for (let i = 0; i < 49; i++) {
      const u = 2.7 + 8.5 * random();
      oval(
        i % 3 ? ice : sky,
        u,
        1.15 + 0.64 * random(),
        -0.504,
        random() * 0.235 + 0.019,
        0.01 + random() * 0.02,
        8,
      );
    }
    oval(lamp, 8.03, 3.15, -0.5, 0.641, 0.641, 36);
    for (const [x, y, r] of [
      [3.27, 3.486, 0.6],
      [5.271, 2.624, 0.9],
      [7.15, 2.952, 0.61],
      [10.68, 3.18, 0.718],
    ]) {
      for (let i = -2; i <= 2; i++) {
        const k = (3 - abs(i)) * 0.177 * r;
        oval(i === -2 ? wax : pearl, x + i * 0.341 * r, y - 0.09 * k, -0.476, 0.413 * r, k);
      }
      oval(wax, x - 0.163, y - 0.105 * r, -0.46, 1.36 * r, 0.115 * r);
    }
    for (const [x, w, h, c, z] of [
      [4.58, 2.15, 0.57, 0x509b93, -0.453],
      [9.8, 1.73, 0.709, 0x498592, -0.452],
      [6.172, 1.058, 0.274, 0x458063, -0.427],
      [10.47, 1.04, 0.36, 0x376f64, -0.412],
    ]) {
      const ridge = seq(24, (i) => {
        const f = i / 23;
        return [
          x + (f * 2 - 1) * w,
          1.693 + h * sin(PI * f) * (0.82 + 0.21 * sin(i * 0.78) + 0.15 * random()),
          0.7 + f * 0.61,
        ];
      });
      fill(c, z, ridge);
      stroke(0xbace63, z + 0.007, 0.037, ridge.slice(10, 21));
      oval(gleam, x, 1.695, z + 0.012, w, 0.029);
    }
    for (let j = 0; j < 4; j++) {
      const x = 5.74 + j * 0.329,
        y = 3.51 + 0.227 * sin(j * 1.74);
      stroke(tide, -0.406, 0.023, [
        [x - 0.108, y + 0.051],
        [x - 0.054, y + 0.044],
        [x, y],
        [x + 0.065, y + 0.04],
        [x + 0.124, y + 0.057],
      ]);
    }
    for (let i = 0; i <= 9; i++) {
      const x = 2.5 + i;
      panel(i % 3 ? zinc : teal, x, 2.659, -0.321, i % 3 ? 0.072 : 0.146, 3.39, 0.144, 0.032);
      panel(silver, x + 0.034, 2.721, -0.24, 0.032, 3.113, 0.073);
    }
    for (const y of [1.219, 3.761, 4.247]) slab(silver, 7, y, -0.28, 9.23, 0.097, 0.21);
    for (let j = 0; j < 3; j++) {
      const pts = seq(17, (i) => [
        4 + j * 3 - 1.56 * cos((PI * i) / 16),
        3.494 + 0.715 * sin((PI * i) / 16),
        -0.16,
      ]);
      tube(teal, 0.096, pts);
      tube(
        gold,
        0.029,
        pts.map(([x, y, z]) => [x, y - 0.071, z + 0.063]),
      );
    }
    finish("Clerestory • the Mossdeep coast");
  }
  coast();

  // Exposed roof truss with cantilevered ends. There is no lid over the
  // playable floor, including the entire row of trainers at z=2.
  function truss(x, w, y, z, panels) {
    for (const s of sides) slab(s < 0 ? tide : teal, x, y + s * 0.212, z, w, 0.108, 0.243);
    const dx = w / panels;
    for (let i = 0; i < panels; i++) {
      const u = x - w / 2 + i * dx,
        d = i % 2 ? 1 : -1;
      rod(silver, 0.043, [u, y + d * 0.208, z], [u + dx, y - d * 0.208, z]);
      if (i % 2) dial(gold, u, y + 0.205, z + 0.122, 0.056, 0.041, 8);
    }
    slab(gold, x, y - 0.221, z + 0.118, w, 0.041, 0.034);
  }
  truss(7, 9.46, 4.434, -0.113, 18);
  for (const s of sides) {
    const x = 7 + s * 4.545;
    slab(tide, x, 2.23, -0.051, 0.272, 4.43, 0.55, 0.082);
    slab(silver, x, 2.29, 0.176, 0.205, 4.39, 0.163);
    tube(
      gold,
      0.044,
      [
        [x, 1.32, 0.281],
        [x, 3.02, 0.281],
        [x, 3.786, 0.524],
        [x, 4.138, 0.96],
      ],
      9,
    );
    at(x, 4.16, 0.54, () => truss(0, 1.708, 0, 0, 4), half);
    slab(tide, x, 4.446, 0.504, 0.434, 0.129, 1.843);
    at(
      x,
      3.93,
      1.136,
      () => {
        lathe(0, 0, [
          [-0.205, 0.199, gold],
          [-0.125, 0.192, orange],
          [0.044, 0.114, red],
          [0.126, 0.066, slate],
          [0.143, 0, ink],
        ]);
        globe(lamp, 0, -0.209, 0, 0.139);
      },
      0,
      -0.33,
    );
  }
  finish("Roof • open truss and inspection lamps");

  function fern(x, y, z, size) {
    at(
      x,
      y,
      z,
      () => {
        lathe(0, 0, [
          [0, 0.198, oak],
          [0.062, 0.238, orange],
          [0.303, 0.268, peach],
          [0.322, 0.297, pearl],
          [0.39, 0.297, wax],
          [0.399, 0.258, gold, half],
          [0.39, 0, walnut, half],
        ]);
        for (let i = 0; i < 13; i++) {
          const a = i * 2.399,
            l = 0.202 + 0.314 * (1 - i / 13),
            h = (0.517 * i) / 13 + 0.077 * random();
          const c = [0x197658, 0x6fae37, 0xa1c637, 0x38a459][i % 4];
          at(
            0,
            0.39,
            0,
            () => {
              let prev;
              for (let j = 0; j <= 5; j++) {
                const t = j / 5,
                  arch = sin(t * PI),
                  w = 0.005 + (0.09 + 0.036 * cos(a)) * arch;
                const row = [-1, 0, 1].map((s) =>
                  vertex(
                    w * s,
                    h * t + 0.27 * arch - w * 0.37 * abs(s),
                    -l * t,
                    s * 0.66,
                    1,
                    h + 0.84 * cos(t * PI),
                    c,
                    0.51 + t * 0.713 + (s ? 0 : 0.27),
                  ),
                );
                if (prev) strip(prev, row);
                prev = row;
              }
            },
            a,
          );
        }
        for (let i = 0; i < 3; i++) {
          const u = 0.317 * sin(i * 2.23),
            v = 0.334 * cos(i * 2.23),
            ht = 0.807 + 0.13 * cos(i * 3.137);
          rod(teal, 0.016, [0, 0.39, 0], [u, ht, v]);
          for (let j = 0; j < 5; j++)
            globe(
              i ? orange : pearl,
              u + 0.071 * cos((j * tau) / 5),
              ht + 0.021 * sin((j * tau) / 5),
              v + 0.063 * sin((j * tau) / 5),
              0.055,
              8,
            );
          globe(gold, u, ht + 0.042, v, 0.054, 8);
        }
      },
      0,
      0,
      0,
      size,
    );
  }

  // The two rocket stands flank the scientist's counter. The flight count
  // is supplied in dialogue, so the instruments show a trajectory, no total.
  slab(navy, 7, 0.606, 0.506, 9.09, 1.212, 1.652, 0.16);
  slab(teal, 7, 0.678, 1.264, 9.035, 1.013, 0.233, 0.105);
  slab(ink, 7, 0.176, 1.295, 9.01, 0.236, 0.217);
  slab(gold, 7, 1.016, 1.367, 9.025, 0.059, 0.094);
  for (const x of [3.979, 10.021]) {
    const heavy = x < 7;
    at(x, 0, 0.516, () => {
      lathe(
        0,
        0,
        [
          [1.183, 0.827, ink],
          [1.258, 0.858, navy],
          [1.331, 0.858, gold],
          [1.374, 0.815, gleam, 0.899],
          [1.406, 0.775, tide, half],
          [1.41, 0, teal, half],
        ],
        32,
      );
      for (let j = 0; j < 12; j++)
        at(0, 0, 0, () => dial(j % 3 ? ice : glow, 0, 1.285, 0.85, 0.041, 0.029, 8), (j * tau) / 12);
      // A stepped thrust bearing and a recessed annular light under the bells.
      lathe(
        0,
        0,
        [
          [1.4, 0.57, ink],
          [1.431, 0.553, bronze, 0.45],
          [1.45, 0.504, gold, half],
          [1.451, 0.458, navy, half],
          [1.452, 0.412, heavy ? lamp : glow, half],
          [1.453, 0.329, heavy ? wax : ice, half],
          [1.457, 0.3, ink, half],
          [1.536, 0.24, slate, 0.4],
          [1.555, 0, zinc, half],
        ],
        24,
      );
      if (heavy) {
        // The outboard booster has its feed line still seated in the service mast.
        at(-0.544, 1.4, -0.338, () => {
          lathe(
            0,
            0,
            [
              [0, 0.136, ink],
              [0.09, 0.132, bronze],
              [0.124, 0.086, gold, 1],
              [0.18, 0.064, slate],
              [1.126, 0.064, silver],
              [1.16, 0.084, bronze],
              [1.252, 0.083, gold],
              [1.278, 0, gleam],
            ],
            12,
          );
          rod(zinc, 0.042, [0, 0.84, 0], [0.09, 1.205, 0.16]);
          rod(gold, 0.052, [0, 1.205, 0], [0.09, 1.205, 0.18]);
          tube(
            orange,
            0.026,
            [
              [0, 1.171, 0],
              [-0.138, 1.058, 0.02],
              [-0.146, 0.68, 0.04],
              [-0.071, 0.387, 0],
              [0, 0.308, 0],
            ],
            10,
          );
        });
      }
      at(
        0,
        1.53,
        0,
        () => rocket(heavy ? red : 0x2373ba, heavy),
        heavy ? -0.153 : 0.268,
        0,
        0,
        heavy ? 1 : 0.847,
      );
      panel(tide, 0, 0.627, 0.865, 2.33, 0.571, 0.073, 0.108);
      for (const s of sides)
        for (let i = 0; i < 4; i++) rect(zinc, 0.747 * s, 0.475 + i * 0.091, 0.907, 0.57, 0.031);
      dial(navy, 0, 0.63, 0.913, 0.257, 0.063, 20);
      ring(gold, 0, 0.63, 0.947, 0.219, 0.03);
      star(gleam, 0, 0.63, 0.949, 0.139);
    });
  }
  finish("Lunar boosters • twin showcase");

  // A cratered Moon and little gold satellite form a suspended mechanical
  // model above the launch-counter station.
  at(
    6.89,
    2.921,
    0.408,
    () => {
      for (const s of sides) {
        rod(gold, 0.021, [s * 0.279, 0.534, 0], [s * 0.481, 1.4, -0.015]);
        globe(bronze, s * 0.481, 1.4, -0.015, 0.073, 8);
      }
      // Turn the latitude rings toward the clerestory sun. A cool limb
      // grades through copper into porcelain on the sunward hemisphere.
      at(
        0,
        0,
        0,
        () => {
          const rows = seq(15, (i) => {
            const a = (i * PI) / 14 - half,
              t = sin(a);
            const c = t < 0 ? mix(0x524776, 0xd78655, (1 + t) ** 2) : mix(0xd78655, 0xffefb6, Math.sqrt(t));
            return [0.721 * t, i === 0 || i === 14 ? 0 : 0.721 * cos(a), c, a, 1.14];
          });
          lathe(0, 0, rows, 28);
        },
        0,
        0.24,
        -0.94,
      );
      for (const [a, b, r] of [
        [-0.51, 0.643, 0.149],
        [0.47, 0.622, 0.178],
        [0.071, 0.376, 0.073],
        [-0.26, 0.029, 0.102],
        [0.493, -0.212, 0.109],
        [-0.866, -0.397, 0.128],
        [1.12, 0.268, 0.078],
        [-1.018, 0.431, 0.086],
      ]) {
        at(
          0,
          0,
          0,
          () => {
            const h = Math.sqrt(0.721 ** 2 - r * r);
            const day = min(1, max(0, 0.48 + 0.62 * sin(a) * cos(b) + 0.43 * sin(b)));
            const lip = mix(0x886080, 0xffde93, day);
            const basin = mix(0x42375e, 0xca7642, day);
            at(
              0,
              0,
              0,
              () =>
                lathe(
                  0,
                  0,
                  [
                    [h - 0.021, r, basin],
                    [h + 0.024, r * 0.93, lip, 0.76],
                    [0.753, r * 0.73, lip, half],
                    [0.731, r * 0.53, basin, 2.4],
                    [0.73, 0, basin, half],
                  ],
                  12,
                ),
              0,
              half,
            );
          },
          a,
          -b,
        );
      }
      at(
        0,
        0,
        0,
        () => {
          tube(
            gold,
            0.024,
            seq(49, (i) => [1.434 * cos((i * tau) / 48), 0, 0.891 * sin((i * tau) / 48)]),
          );
          at(
            1.293,
            0,
            0.393,
            () => {
              panel(gold, 0, 0, 0, 0.27, 0.302, 0.289);
              for (const s of sides) {
                panel(navy, s * 0.328, 0, 0, 0.356, 0.225, 0.059, 0.012);
                for (let j = 0; j < 3; j++) rect(sky, s * (0.209 + j * 0.114), 0, 0.033, 0.087, 0.154);
              }
              rod(bronze, 0.019, [0, 0.115, 0], [0, 0.297, 0]);
              globe(pearl, 0, 0.297, 0, 0.041, 8);
              dial(pearl, 0, 0, 0.165, 0.079, 0.094);
            },
            -0.46,
            -0.76,
          );
        },
        0,
        0.016,
        0.31,
      );
    },
    0,
    -0.371,
  );
  slab(silver, 7, 1.19, 0.942, 3.95, 0.132, 1.06, 0.193);
  slab(slate, 7, 1.208, 1.249, 3.867, 0.089, 0.421, 0.15);
  at(
    7,
    1.493,
    0.837,
    () => {
      panel(ink, 0, 0, 0, 3.922, 0.768, 0.302, 0.129);
      panel(teal, 0, 0, 0.112, 3.795, 0.676, 0.171, 0.126);
      for (const s of sides) {
        at(1.417 * s, 0, 0.203, () => display(s === 1 ? 1 : 0), -0.087 * s);
        gauge(0.782 * s, 0.057, 0.214, 0.159, s > 0 ? 0.754 : 2.148);
        switches(0.782 * s, -0.186, 0.224, 4);
      }
      panel(navy, 0, 0, 0.222, 1.056, 0.512, 0.072);
      for (let i = 0; i < 11; i++) {
        const h = 0.08 + 0.29 * sin(i * 0.42) ** 2;
        rect(i === 6 ? lamp : glow, (i - 5) * 0.085, -0.172 + h / 2, 0.267, 0.059, h);
      }
    },
    0,
    -0.431,
  );
  for (const x of [5.71, 7, 8.29]) keys(x, 1.274, 1.341);
  for (let i = 0; i < 5; i++) {
    const x = 5.571 + i * 0.714;
    panel(tide, x, 0.64, 1.389, 0.657, 0.527, 0.059, 0.076);
    for (let j = 0; j < 3; j++) rect(zinc, x, 0.519 + j * 0.081, 1.423, 0.464, 0.032);
  }
  finish("Launch counter • suspended Moon and telemetry");

  // The warp is the flat threshold. The flight starts on its north edge
  // and winds round a column on the east jamb, clear of the stair guard's
  // starting position and the three script destinations (12,2), (13,3), (14,2).
  at(stair.x, 0, stair.z, () => {
    slab(navy, 0.49, 1.801, -1.71, 4.12, 3.67, 0.268, 0.078);
    for (let i = 0; i < 10; i++) panel(tide, -1.17 + i * 0.381, 1.734, -1.557, 0.337, 3.394, 0.076);
    truss(0.496, 4.12, 3.603, -1.471, 10);
    slab(tide, -1.237, 0.32, -0.432, 0.576, 0.626, 1.734, 0.116);
    slab(teal, -1.237, 0.647, -0.451, 0.57, 0.139, 1.697);
    fern(-1.23, 0.717, 0.004, 0.72);
    panel(slate, -1.188, 1.599, -0.732, 0.353, 2.953, 0.448, 0.119);
    at(
      -1.121,
      1.884,
      -0.345,
      () => {
        panel(gold, 0, 0, 0, 0.684, 0.928, 0.191, 0.111);
        panel(tide, 0, 0, 0.102, 0.607, 0.841, 0.099, 0.086);
        stroke(lamp, 0.156, 0.05, [
          [-0.208, 0.083],
          [0, 0.272],
          [0.208, 0.083],
        ]);
        stroke(pearl, 0.156, 0.043, [
          [-0.213, -0.09],
          [-0.18, -0.046],
          [-0.095, -0.046],
          [-0.071, -0.091],
          [-0.204, -0.245],
          [-0.069, -0.245],
        ]);
        stroke(pearl, 0.156, 0.043, [
          [0.069, -0.26],
          [0.069, -0.044],
          [0.207, -0.044],
        ]);
        rect(pearl, 0.117, -0.132, 0.159, 0.114, 0.043);
      },
      0.105,
      -0.31,
    );
    const axis = 0.611,
      cz = -0.422;
    lathe(
      axis,
      cz,
      [
        [0, 0.196, ink],
        [0.146, 0.218, navy],
        [0.22, 0.187, gold],
        [0.252, 0.162, zinc],
        [2.631, 0.162, silver],
        [2.733, 0.185, gold],
        [2.82, 0.194, teal],
        [2.855, 0, tide],
      ],
      16,
    );
    globe(lamp, axis, 2.859, cz, 0.119);
    const point = (a, r, y) => [axis - r * cos(a), y, cz - r * sin(a)];
    const count = 14,
      step = PI / count,
      rise = 0.19;
    // Fan treads with a boxed stringer, light nosings and continuous rail.
    for (let i = 0; i < count; i++) {
      const a = i * step,
        b = a + step,
        y = (i + 1) * rise;
      const tread = (c, r, t, h, k, u, v) => {
        const p = (a, r) => vertex(...point(a, r, h), 0, 1, 0, c, k);
        quad(p(u, t), p(u, r), p(v, r), p(v, t));
      };
      tread(i % 2 ? silver : 0xb3cfd1, 0.147, 1.071, y, 1, a, b);
      tread(gleam, 0.192, 1.036, y + 0.005, 1.11, a, a + 0.042);
      tread(slate, 0.893, 0.934, y + 0.005, 1, a + 0.065, b - 0.032);
      const edge = (u, v, r, t, dx, dz, c, drop) => {
        const p = (a, r, f) => vertex(...point(a, r, y + f), dx, 0, dz, c, f ? 0.56 : 1);
        quad(p(u, r, -drop), p(v, t, -drop), p(v, t, 0), p(u, r, 0));
      };
      edge(a, a, 1.071, 0.147, -sin(a), cos(a), tide, rise);
      edge(b, a, 1.071, 1.071, -cos(a + 0.5 * step), -sin(a + 0.5 * step), teal, 0.253);
      if (i % 2 === 0) {
        const foot = point(a + 0.076, 1.038, y);
        rod(slate, 0.032, foot, point(a + 0.076, 1.038, y + 0.664));
        drum(gold, foot[0], y + 0.028, foot[2], 0.058, 0.065, 8);
      }
    }
    for (const d of [0, 0.415]) {
      tube(
        d ? gold : teal,
        d ? 0.059 : 0.071,
        seq(count * 2 + 1, (i) => point(i * step * 0.5, 1.038, 0.363 + d + i * 0.5 * rise)),
        40,
        8,
      );
      tube(
        d ? gold : teal,
        d ? 0.059 : 0.071,
        [[-0.52, 0.331 + d, 0.328], [-0.521, 0.331 + d, -0.11], point(0, 1.038, 0.363 + d)],
        8,
      );
    }
    // Return to a small upper landing alongside the mechanics cabinet.
    slab(navy, 1.598, 2.551, 0.016, 1.697, 0.185, 0.876, 0.065);
    slab(silver, 1.598, 2.624, 0.016, 1.697, 0.072, 0.876);
    for (const u of [0.804, 1.241, 1.67, 2.188]) {
      rod(slate, 0.029, [u, 2.643, 0.357], [u, 3.245, 0.357]);
      drum(gold, u, 2.743, 0.357, 0.058, 0.092, 8);
    }
    tube(gold, 0.049, [point(PI, 1.038, 3.438), [1.67, 3.382, -0.054], [1.67, 3.271, 0.358]], 6);
    rod(gold, 0.049, [0.804, 3.271, 0.358], [2.37, 3.271, 0.358]);
    globe(gold, 0.804, 3.271, 0.358, 0.068);
    slab(tide, 1.221, 1.251, 0.012, 0.911, 2.503, 0.648);
    for (let j = 0; j < 3; j++) {
      const u = 0.929 + j * 0.234;
      drum(j === 0 ? orange : zinc, u, 1.253, 0.316, 0.086, 2.506);
      for (const y of [0.22, 1.155, 2.215]) drum(gold, u, y, 0.316, 0.108, 0.092);
    }
    slab(slate, 1.975, 1.295, -0.065, 0.843, 2.59, 0.924, 0.119);
    panel(teal, 1.975, 1.317, 0.393, 0.718, 2.255, 0.051);
    for (const s of sides) {
      const x = s * 0.519;
      drum(navy, x, 0.381, 0.338, 0.082, 0.747);
      drum(gold, x, 0.676, 0.338, 0.09, 0.125);
      globe(glow, x, 0.788, 0.338, 0.081);
    }
    for (let i = 0; i < 6; i++) rect(sky, 1.974, 0.512 + 0.089 * i, 0.431, 0.497, 0.039);
    gauge(1.971, 1.826, 0.431, 0.241, 0.74);
    switches(1.981, 1.452, 0.433, 5);
    top(0, 0.007, 0, () => {
      rect(teal, 0, 0, 0, 0.942, 0.932);
      for (const s of sides) rect(gold, s * 0.423, 0, 0.004, 0.047, 0.907);
      for (let i = 0; i < 2; i++) {
        const v = -0.281 + i * 0.324;
        stroke(i ? glow : wax, 0.007, 0.079, [
          [-0.232, v],
          [0, v + 0.162],
          [0.232, v],
        ]);
      }
    });
    finish("2F • winding stair and landing");
  });

  // West instrument bank. Leave the isolated row-zero wall caps behind
  // the cabinets empty, like the matching return beyond the upper landing.
  slab(navy, 0.91, 1.796, -0.652, 3.275, 3.641, 0.27, 0.071);
  truss(0.964, 3.104, 3.593, -0.459, 8);
  for (const x of [-0.129, 0.581, 1.291, 2.001]) {
    panel(tide, x, 1.785, -0.473, 0.642, 3.266, 0.138);
    for (let i = 0; i < 5; i++) rect(zinc, x, 2.879 + i * 0.085, -0.394, 0.437, 0.034);
  }
  for (const x of [-0.247, 0.065, 0.377]) {
    const c = x < 0 ? orange : silver;
    drum(c, x, 1.743, 0.003, 0.109, 3.486);
    for (const y of [0.686, 1.612, 2.708, 3.241]) drum(gold, x, y, 0.003, 0.139, 0.101);
  }
  slab(navy, 0.981, 0.11, 0.997, 2.934, 0.217, 0.954, 0.102);
  slab(zinc, 0.981, 1.113, 0.914, 2.88, 2.05, 0.806, 0.141);
  slab(teal, 0.981, 2.111, 0.914, 2.964, 0.172, 0.879, 0.104);
  slab(gold, 0.981, 2.036, 0.949, 2.928, 0.046, 0.898);
  for (const x of [0.081, 0.984, 1.891]) {
    panel(tide, x, 0.614, 1.331, 0.856, 0.791, 0.068);
    panel(teal, x, 0.617, 1.364, 0.762, 0.677, 0.045);
    for (let i = 0; i < 4; i++) rect(tide, x, 0.397 + 0.074 * i, 1.391, 0.532, 0.033);
    panel(silver, x, 0.812, 1.411, 0.329, 0.071, 0.1, 0.031);
  }
  panel(slate, 0.083, 1.544, 1.312, 0.857, 0.889, 0.12);
  for (let j = 0; j < 2; j++) {
    const h = 1.193 + j * 0.385;
    slab(walnut, 0.084, h, 1.367, 0.812, 0.052, 0.229);
    for (let i = 0; i < 5; i++) {
      const x = -0.205 + 0.141 * i,
        height = 0.241 + 0.09 * random();
      panel(
        [gold, orange, ice, teal, red][(i + 3 * j) % 5],
        x,
        h + 0.025 + height / 2,
        1.361,
        0.118,
        height,
        0.173,
        0.018,
      );
      rect(wax, x, h + 0.197, 1.453, 0.069, 0.057);
    }
  }
  // Tape follows a pair of pinch wheels below the reels.
  panel(navy, 1.413, 1.526, 1.346, 1.727, 0.856, 0.111, 0.085);
  stroke(bronze, 1.413, 0.033, [
    [0.775, 1.614],
    [1.139, 1.279],
    [1.692, 1.279],
    [2.049, 1.614],
  ]);
  for (const s of sides) {
    const x = 1.418 + s * 0.438;
    dial(zinc, 1.418 + s * 0.269, 1.284, 1.427, 0.058, 0.049);
    dial(ink, x, 1.642, 1.421, 0.284, 0.044, 20);
    dial(silver, x, 1.642, 1.447, 0.258, 0.041, 20);
    dial(gold, x, 1.642, 1.473, 0.066, 0.026);
    for (let j = 0; j < 5; j++) {
      const a = (tau * j) / 5 + 0.232 * s;
      oval(tide, x + 0.161 * sin(a), 1.642 + 0.161 * cos(a), 1.472, 0.056, 0.056, 8);
    }
  }
  switches(1.413, 1.171, 1.445, 8);
  fern(0.101, 2.202, 1.004, 0.945);
  at(
    1.455,
    2.528,
    0.845,
    () => {
      panel(slate, 0, 0, 0, 1.595, 0.632, 0.438, 0.082);
      for (const s of sides) gauge(s * 0.461, 0, 0.225, 0.236, 1.45 + s * 0.541);
      for (let i = 0; i < 4; i++) rect(i === 1 ? glow : gold, 0, 0.127 - i * 0.087, 0.231, 0.267, 0.042);
    },
    0,
    -0.354,
  );
  finish("West instruments • tape archive and flight manuals");

  // The side cutaways follow the roof pitch down to a low copper sill.
  // Keep the planters outside the playable boundary.
  for (const s of sides) {
    const side = s === 1 ? east : west,
      x = side + s * 0.17;
    slab(navy, x, 1.665, 0.356, 0.37, 3.414, 2.701, 0.094);
    slab(teal, x, 3.394, 0.356, 0.414, 0.187, 2.825);
    for (let i = 0; i < 2; i++) {
      const u = x + s * (i - 0.5) * 0.162;
      slab(i ? gold : slate, u, 3.501, 0.356, 0.065, 0.048, 2.551);
    }
    slab(silver, x, 1.722, 1.639, 0.418, 3.514, 0.285);
    slab(teal, x, 1.716, 1.756, 0.31, 3.391, 0.136);
    for (const h of [0.38, 2.364, 3.199]) slab(gold, x, h, 1.799, 0.38, 0.086, 0.144);
    const path = [
      [x, 3.24, 1.722],
      [x, 2.957, 2.116],
      [x, 1.571, 2.426],
      [x, 0.86, 3.085],
      [x, 0.78, 3.97],
    ];
    tube(tide, 0.124, path, 15, 8);
    tube(
      gold,
      0.033,
      path.map(([u, y, z]) => [u - s * 0.092, y + 0.046, z + 0.084]),
      15,
    );
    for (const z of [2.227, 2.572, 2.918])
      drum(
        silver,
        x,
        z === 2.227 ? 1.169 : z === 2.572 ? 0.67 : 0.475,
        z,
        0.048,
        z === 2.227 ? 2.338 : z === 2.572 ? 1.34 : 0.95,
        8,
      );
    slab(navy, x, 0.139, 5.509, 0.389, 0.471, 8.29);
    slab(teal, x, 0.401, 5.509, 0.381, 0.148, 8.29);
    slab(honey, x, 0.483, 5.509, 0.401, 0.058, 8.29);
    for (let i = 0; i < 4; i++) {
      const z = 3.269 + 1.845 * i;
      slab(tide, x, 0.671, z, 0.292, 0.391, 0.357);
      slab(gold, x, 0.875, z, 0.315, 0.07, 0.38);
      slab(ice, x, 0.928, z, 0.271, 0.062, 0.332);
      if (i !== 3) {
        for (const y of [0.598, 0.777]) rod(y > 0.7 ? gold : silver, 0.041, [x, y, z], [x, y, z + 1.845]);
      }
    }
    for (const [z, r] of [
      [2.79, 0.814],
      [4.73, 0.646],
      [7.082, 0.836],
      [8.252, 0.548],
    ])
      fern(x + s * 0.098, 0.511, z, r);
    finish(s === 1 ? "East • inspection rail" : "West • inspection rail");

    // Two unbroken exit cells, flanked by chamfered threshold lights.
    const edge = door + s * 1.198,
      w = abs(x - edge),
      mid = (x + edge) / 2;
    slab(ink, mid, 0.043, 9.626, w + 0.271, 0.31, 0.337);
    slab(teal, mid, 0.193, 9.626, w + 0.262, 0.124, 0.358);
    slab(gold, mid, 0.264, 9.626, w + 0.29, 0.046, 0.363);
    slab(honey, mid, 0.309, 9.626, w + 0.263, 0.086, 0.342);
    slab(wax, mid, 0.351, 9.626, w + 0.199, 0.027, 0.273);
    for (let i = 0; i < 5; i++) {
      const u = edge + s * (0.616 + i * 1.351);
      panel(teal, u, 0.067, 9.809, 1.164, 0.171, 0.084, 0.045);
      for (const f of sides) dial(gold, u + f * 0.446, 0.074, 9.862, 0.041, 0.02, 8);
    }
    lathe(
      edge,
      9.611,
      [
        [-0.114, 0.22, ink],
        [0.176, 0.21, tide],
        [0.33, 0.181, teal],
        [0.364, 0.202, gold],
        [0.426, 0.178, slate],
        [0.529, 0.165, lamp],
        [0.575, 0.163, gleam, 0.73],
        [0.59, 0, wax],
      ],
      16,
    );
    slab(tide, edge, 0.038, 9.614, 0.446, 0.143, 0.418);
    fern(x, 0.353, 9.57, 0.916);
    finish(s === 1 ? "South • starboard light" : "South • port light");
  }
  slab(ink, door, -0.076, 9.608, 2.048, 0.13, 0.249);
  slab(gold, door, -0.021, 9.552, 2.019, 0.052, 0.084);
  for (let i = 0; i < 16; i++)
    slab(zinc, door + (i - 7.5) * 0.125, -0.014, 9.656, 0.097, 0.043, 0.106, 0.016);
  finish("South • double threshold");
}
