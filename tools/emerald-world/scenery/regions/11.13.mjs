// Rustboro Flat 2 • shared stairwell and the ground-floor kitchen
export const name = "Rustboro Flat 2 · 1F";
export const indoor = true;
// The live object retains gfx 203. The smallest rose-clad town actor is
// the fallback when the runtime has no dedicated pack for that graphic.
export const actors = { 1: 1, 2: 4 };

export const paint = {
  ink: 0x28243a,
  plum: 0x542d39,
  walnut: 0x733831,
  cedar: 0x9d4930,
  oak: 0xbf6b37,
  honey: 0xea9745,
  maple: 0xffcc78,
  gold: 0xffbc37,
  butter: 0xffe391,
  linen: 0xffefc7,
  white: 0xfffaec,
  brass: 0xb9692d,
  pine: 0x16474d,
  deep: 0x1a6269,
  teal: 0x229991,
  jade: 0x67cab0,
  ice: 0xc6fff2,
  slate: 0x43546a,
  silver: 0x93b5c0,
  steel: 0xd4e6df,
  wine: 0x952b42,
  red: 0xe34a39,
  coral: 0xff7951,
  pink: 0xffa896,
};
const {
  ink,
  plum,
  walnut,
  cedar,
  oak,
  honey,
  maple,
  gold,
  butter,
  linen,
  white,
  brass,
  pine,
  deep,
  teal,
  jade,
  ice,
  slate,
  silver,
  steel,
  wine,
  red,
  coral,
  pink,
} = paint;
const { PI, sin, cos, min, max, floor, abs, exp, hypot } = Math;
const tau = 2 * PI,
  half = PI / 2,
  sides = [-1, 1];

// The two upper floors import this shell. Tiles supply pier positions, window
// bays, stairs and the stonework's contact shading, including the offset on 3F.
export function flat({ T, map, root, random }, level) {
  const { width, height } = map;
  const middle = (width - 1) / 2,
    south = height - 0.5;
  const divider = Array.from({ length: width }, (_, x) => x).find((x) => map.tile(x, 0) === 0x2d7);
  const stairs = map.warps.filter((w) => w.z === 1);
  const doors = map.warps.filter((w) => w.z === height - 1);
  const [wall, cloth, shadow, ribbon, bloom] = [
    [0xf3be50, red, wine, 0xff9366, 0xff6376],
    [0xefae3e, teal, deep, jade, 0xffac2f],
    [0xf6cb6a, 0x527ebb, 0x303e71, 0x86d4ec, 0xe68bd5],
  ][level - 1];
  const choose = (a) => a[floor(random() * a.length)];
  const jitter = (a) => a * (2 * random() - 1);
  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 });
  const frame = new T.Matrix4(),
    p = new T.Vector3(),
    n = new T.Vector3(),
    tint = new T.Color();
  let position = [],
    normal = [],
    color = [],
    index = [];
  function finish(label) {
    const geo = new T.BufferGeometry();
    for (const [key, values] of Object.entries({ position, normal, color }))
      geo.setAttribute(key, new T.Float32BufferAttribute(values, 3));
    geo.setIndex(index);
    const mesh = new T.Mesh(geo, material);
    mesh.name = label;
    mesh.castShadow = mesh.receiveShadow = true;
    root.add(mesh);
    position = [];
    normal = [];
    color = [];
    index = [];
  }
  function at(x, y, z, draw, yaw = 0, pitch = 0, roll = 0, scale = 1) {
    const saved = frame.clone();
    frame.multiply(
      new T.Matrix4()
        .makeRotationFromEuler(new T.Euler(pitch, yaw, roll, "YXZ"))
        .scale(p.setScalar(scale))
        .setPosition(x, y, z),
    );
    draw();
    frame.copy(saved);
  }
  const top = (x, y, z, draw, yaw = 0) => at(x, y, z, draw, yaw, -half);
  function vertex(c, x, y, z, nx, ny, nz, k = 1) {
    p.set(x, y, z).applyMatrix4(frame);
    n.set(nx, ny, nz).transformDirection(frame);
    tint.set(c);
    if (typeof k === "function") k = k(p.x, p.y, p.z);
    else {
      k *= (0.89 + 0.12 * n.y + 0.06 * n.z) * (1 - 0.32 * exp(-max(0, p.y) * 4.5));
      if (c === silver || c === steel || c === gold) k *= 1 + 0.46 * max(0, cos(8 * n.x + 2 * n.z)) ** 6;
    }
    color.push(tint.r * k, tint.g * (0.04 + 0.96 * k), tint.b * (0.16 + 0.84 * k));
    normal.push(n.x, n.y, n.z);
    return position.push(p.x, p.y, p.z) / 3 - 1;
  }
  function quad(a, b, c, d) {
    index.push(a, b, c, a, c, d);
  }
  function bridge(a, count) {
    for (let i = 0; i < count; i++) {
      const b = a + ((i + 1) % count);
      quad(a + i, b, b + count, a + i + count);
    }
  }
  function cap(a, count, up) {
    for (let i = 1; i < count - 1; i++) index.push(a, a + i + (up ? 0 : 1), a + i + (up ? 1 : 0));
  }
  // Rounded rails and tabletops. The flat caps keep their own normals.
  function slab(c, x, y, z, w, h, d, r = 0.033) {
    r = min(r, w * 0.46, d * 0.46);
    const b = min(h * 0.36, 0.52 * r),
      steps = r > 0.065 ? 4 : 2,
      count = 4 * steps;
    for (let j = 0; j < 4; j++) {
      const flat = j === 0 || j === 3,
        s = j < 2 ? -1 : 1,
        R = flat ? r - b : r;
      const start = position.length / 3;
      for (let i = 0; i < count; i++) {
        const q = floor(i / steps),
          a = (q + (i % steps) / (steps - 1)) * half;
        const u = sin(a),
          v = cos(a);
        vertex(
          c,
          x + (q < 2 ? 1 : -1) * (w / 2 - r) + R * u,
          y + s * (h / 2 - (flat ? 0 : b)),
          z + (q === 0 || q === 3 ? 1 : -1) * (d / 2 - r) + R * v,
          flat ? 0 : u,
          flat ? s : 0,
          flat ? 0 : v,
          flat || j === 2 ? 1 : 0.8,
        );
      }
      if (j) bridge(start - count, count);
      if (flat) cap(start, count, s > 0);
    }
  }
  const panel = (c, x, y, z, w, h, d, r) => at(x, y, z, () => slab(c, 0, 0, 0, w, d, h, r), 0, half);

  // Profiles are [height, radius, local value]. Elliptical sections also
  // serve for the washbasin, plates, cushions and the fluted plant pots.
  function turn(c, x, y, z, profile, count = 10, depth = 1) {
    function ring(j, end) {
      const [h, r, k] = profile[j],
        lo = profile[max(j - 1, 0)],
        hi = profile[min(j + 1, profile.length - 1)];
      const dy = end ? 0 : hi[0] - lo[0],
        dr = end || lo[1] - hi[1];
      const start = position.length / 3;
      for (let i = 0; i < count; i++) {
        const a = (tau * i) / count,
          u = sin(a),
          v = cos(a);
        vertex(c, x + r * u, y + h, z + r * v * depth, u * dy, dr, (v * dy) / depth, k ?? 1);
      }
      if (end) cap(start, count, end > 0);
      else if (j) bridge(start - count, count);
    }
    ring(0, -1);
    for (let j = 0; j < profile.length; j++) ring(j, 0);
    ring(profile.length - 1, 1);
  }
  const disc = (c, x, y, z, r, h, bottom = r, count = 10) =>
    turn(
      c,
      x,
      y,
      z,
      [
        [-h / 2, bottom, 0.81],
        [h / 2, r],
      ],
      count,
    );
  const button = (c, x, y, z, r, d = 0.04, count = 10) =>
    at(x, y, z, () => disc(c, 0, 0, 0, r, d, r, count), 0, half);
  function oval(c, x, y, z, w, h = w, d = w, count = 8) {
    const low = vertex(c, x, y - h, z, 0, -1, 0, 0.55);
    const rows = count > 10 ? 5 : 3;
    for (let j = 1; j <= rows; j++) {
      const a = (PI * j) / (rows + 1) - half,
        start = position.length / 3;
      for (let i = 0; i < count; i++) {
        const u = sin((i * tau) / count) * cos(a),
          v = cos((i * tau) / count) * cos(a);
        vertex(c, x + w * u, y + h * sin(a), z + d * v, u / w, sin(a) / h, v / d, 0.89 + 0.23 * sin(a));
      }
      if (j > 1) bridge(start - count, count);
    }
    const high = vertex(c, x, y + h, z, 0, 1, 0, 1.12);
    for (let i = 0; i < count; i++) {
      const j = (i + 1) % count;
      index.push(low, low + 1 + j, low + 1 + i, high, high - count + i, high - count + j);
    }
  }
  function line(c, points, radius, steps = 8, sides = 6) {
    const path = new T.CatmullRomCurve3(points.map((a) => new T.Vector3(...a)));
    const tube = new T.TubeGeometry(path, steps, radius, sides);
    const { position: v, normal: m } = tube.attributes,
      start = position.length / 3;
    for (let i = 0; i < v.count; i++)
      vertex(c, v.getX(i), v.getY(i), v.getZ(i), m.getX(i), m.getY(i), m.getZ(i));
    for (const i of tube.index.array) index.push(start + i);
  }
  function art(c, xy, z = 0, light = 1) {
    const start = position.length / 3;
    for (const [x, y] of xy) vertex(c, x, y, z, 0, 0, 1, light);
    for (const [a, b, d] of T.ShapeUtils.triangulateShape(
      xy.map((v) => new T.Vector2(...v)),
      [],
    ))
      index.push(start + a, start + b, start + d);
  }
  const gem = (c, x, y, z, w, h, light) =>
    art(
      c,
      [
        [x - w, y],
        [x, y + h],
        [x + w, y],
        [x, y - h],
      ],
      z,
      light,
    );
  // Cloth and leaves use the actual surface tangents for smooth lighting.
  function patch(c, cols, rows, sample, value) {
    const points = [],
      stride = cols + 1,
      start = position.length / 3;
    const du = new T.Vector3(),
      dv = new T.Vector3();
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++) points.push(new T.Vector3(...sample(i / cols, j / rows)));
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++) {
        const k = j * stride + i,
          v = points[k],
          a = start + k;
        du.subVectors(points[k + (i < cols ? 1 : 0)], points[k - (i ? 1 : 0)]);
        dv.subVectors(points[k + (j < rows ? stride : 0)], points[k - (j ? stride : 0)]);
        du.cross(dv);
        vertex(c, v.x, v.y, v.z, du.x, du.y, du.z, value ? value(i / cols, j / rows) : 1);
        if (i && j) quad(a - stride - 1, a - stride, a, a - 1);
      }
  }
  function leaf(c, x, y, z, yaw, length, rise, w, arch) {
    at(
      x,
      y,
      z,
      () => {
        patch(
          c,
          2,
          5,
          (u, v) => {
            const a = 0.009 + w * sin(PI * v) ** 0.75;
            return [a * (2 * u - 1), rise * v + arch * sin(PI * v) - a * abs(u - 0.5) * 0.65, -length * v];
          },
          (u, v) => 0.47 + 0.57 * v + (u === 0.5 ? 0.23 : 0),
        );
      },
      yaw,
    );
  }
  function leaves(x, y, z, r, count = 13) {
    for (let j = 0; j < count; j++) {
      const t = j / count;
      const c = choose(t < 0.47 ? [0x156853, 0x248250, 0x389844] : [0x69b538, 0xa7cc38, 0x50a843]);
      leaf(
        c,
        x,
        y,
        z,
        j * 2.4 + jitter(0.26),
        r * (1 - 0.55 * t),
        r * (t - 0.18),
        r * (0.19 + random() * 0.14),
        r * (0.42 + jitter(0.11)),
      );
    }
  }
  function flowers(x, y, z, r, c = bloom) {
    for (let j = 0; j < 3; j++) {
      const u = x + r * 0.42 * sin(j * 2.4),
        v = z + r * 0.36 * cos(j * 2.4),
        h = y + r * (0.69 + j * 0.18);
      line(
        0x458542,
        [
          [x, y, z],
          [u, h, v],
        ],
        r * 0.042,
        1,
        5,
      );
      at(
        u,
        h,
        v,
        () => {
          for (let i = 0; i < 5; i++) {
            const a = (i * tau) / 5;
            oval(
              j === 1 ? linen : c,
              r * 0.18 * sin(a),
              r * 0.18 * cos(a),
              0,
              r * 0.14,
              r * 0.14,
              r * 0.086,
              6,
            );
          }
          oval(gold, 0, 0, r * 0.055, r * 0.118, r * 0.118, r * 0.088, 6);
        },
        j * 0.56 - 0.47,
        -0.8,
      );
    }
  }
  function pot(x, y, z, s, c = teal, flowering = true) {
    at(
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
            [0, 0.16],
            [0.065, 0.19],
            [0.28, 0.251],
            [0.37, 0.224],
            [0.42, 0.259],
          ],
          12,
        );
        disc(linen, 0, 0.32, 0, 0.25, 0.052, 0.256, 12);
        disc(c, 0, 0.419, 0, 0.269, 0.06, 0.266, 12);
        disc(plum, 0, 0.452, 0, 0.216, 0.012);
        leaves(0, 0.45, 0, 0.443);
        if (flowering) flowers(0, 0.45, 0, 0.43);
      },
      0,
      0,
      0,
      s,
    );
  }

  // The chessboard is made of clipped limestone pieces set in ochre grout.
  // Bake edge shade and two pools of light through the muntins into the stone.
  const solid = [],
    windows = [];
  for (let x = 0; x < width; x++) {
    if (map.tile(x, 0) === 0x339) windows.push(x);
    for (let z = 1; z < height; z++) if (map.solid(x, z)) solid.push([x, z]);
  }
  function light(x, y, z) {
    let dist = min(x + 0.5, width - 0.5 - x, south - z);
    for (const [a, b] of solid) {
      const u = max(abs(x - a) - 0.46, 0),
        v = max(abs(z - b) - 0.46, 0);
      if (u < dist && v < dist) dist = min(dist, hypot(u, v));
    }
    let sun = 0;
    for (const wx of windows) {
      const u = x - wx + 0.36 * (z - 1),
        v = z - 3.65;
      const bars = (1 - 0.83 * exp(-64 * u * u)) * (1 - 0.83 * exp(-42 * v * v));
      sun += 0.69 * bars * exp(-((u / 0.75) ** 8) - (v / 1.57) ** 8) + 0.25 * exp(-u * u - 0.32 * v * v);
    }
    const u = x - (divider - 1) / 2,
      v = z - 4.6;
    sun += 0.26 * exp(-((u + 0.47 * v) ** 2) - 0.39 * v * v);
    const mottling = 0.029 * sin(7 * z + 3 * x) + 0.037 * cos(8 * x - 5 * z) + 0.018 * sin(26 * x + 19 * z);
    tint.b *= 1 - 0.21 * sun;
    return (0.89 + mottling + 0.59 * sun) * (1 - 0.58 * exp(-5.2 * dist) - 0.21 * exp(-1.54 * dist));
  }
  function stone(x, z, pale) {
    const c = pale ? choose([0xffe4ac, 0xffedc6, 0xf9e8bd]) : choose([0xedd28b, 0xf4d381, 0xf0ce84]);
    const start = position.length / 3;
    vertex(c, x, -0.009, z, 0, 1, 0, light);
    for (let j = 0; j < 2; j++) {
      const w = j ? 0.25 : 0.228;
      for (let i = 0; i < 8; i++) {
        const u = (i >= 4 ? -1 : 1) * (i % 4 === 1 || i % 4 === 2 ? w : w - 0.047);
        const v = (i >= 2 && i < 6 ? -1 : 1) * (i % 4 === 0 || i % 4 === 3 ? w : w - 0.047);
        vertex(c, x + u, j ? -0.016 : -0.009, z + v, 0, 1, 0, (a, b, d) => light(a, b, d) * (j ? 0.64 : 1));
      }
    }
    for (let i = 0; i < 8; i++) {
      const a = start + 1 + i,
        b = start + 1 + ((i + 1) % 8);
      index.push(start, a, b);
      quad(a, a + 8, b + 8, b);
    }
    if (random() < 0.36)
      top(
        x + jitter(0.128),
        -0.005,
        z + jitter(0.128),
        () => {
          gem(pale ? 0xeace93 : 0xffecb5, 0, 0, 0, 0.031 + random() * 0.063, 0.012, light);
          gem(pale ? 0xeace93 : 0xffecb5, 0.042, 0.029, 0, 0.024, 0.007, light);
        },
        jitter(0.5),
      );
  }
  function inlay() {
    // A cast brass rosette let into the landing. The centres change on
    // each storey, so the landing remains identifiable from the stairs.
    const x = (divider - 1) / 2,
      r = level === 3 ? 1.14 : 1.33;
    at(
      x,
      0,
      4.62,
      () => {
        for (const [i, c, size] of [
          [0, brass, 1],
          [1, butter, 0.973],
          [2, shadow, 0.933],
          [3, maple, 0.819],
          [4, linen, 0.798],
          [5, 0xf6d188, 0.715],
        ]) {
          disc(c, 0, -0.01 + i * 0.0035, 0, size, 0.016, size, 56);
        }
        top(0, 0.018, 0, () => {
          for (let j = 0; j < 24; j++) {
            const a = (j * tau) / 24;
            at(
              0,
              0,
              0,
              () => {
                gem(j % 3 ? ribbon : butter, 0, 0.879, 0, j % 3 ? 0.02 : 0.069, 0.033);
                if (j % 3) return;
                const c = j % 2 ? cloth : shadow;
                art(c, [
                  [0, 0.14],
                  [-0.115, 0.404],
                  [-0.087, 0.526],
                  [0, 0.685],
                  [0.087, 0.526],
                  [0.115, 0.404],
                ]);
                art(
                  j % 2 ? ribbon : cloth,
                  [
                    [0, 0.14],
                    [0, 0.625],
                    [0.083, 0.517],
                    [0.113, 0.4],
                  ],
                  0.003,
                );
                gem(linen, 0, 0.418, 0.006, 0.035, 0.087);
                art(cedar, [
                  [0.098, 0.241],
                  [0.183, 0.358],
                  [0.213, 0.504],
                  [0.126, 0.383],
                ]);
                gem(linen, 0.236, 0.569, 0, 0.041, 0.046);
              },
              0,
              0,
              a,
            );
          }
        });
        disc(gold, 0, 0.019, 0, 0.243, 0.011, 0.243, 24);
        disc(shadow, 0, 0.027, 0, 0.206, 0.01, 0.206, 24);
        top(0, 0.035, 0, () => {
          for (let i = 0; i < level; i++) {
            const x = (i - (level - 1) / 2) * 0.097;
            art(linen, [
              [x - 0.022, -0.106],
              [x + 0.022, -0.106],
              [x + 0.022, 0.106],
              [x - 0.022, 0.106],
            ]);
          }
        });
      },
      0,
      0,
      0,
      r,
    );
  }
  function floorwork() {
    slab(plum, middle, -0.396, (south + 0.5) / 2, width + 0.61, 0.669, south - 0.46, 0.08);
    slab(0x97512d, middle, -0.055, (south + 0.5) / 2, width + 0.12, 0.067, south - 0.48);
    for (let row = 0; row < (height - 1) * 2; row++)
      for (let i = 0; i < width * 2; i++) stone(-0.25 + i * 0.5, 0.75 + row * 0.5, (row + i) % 2);
    inlay();
    finish("Clipped limestone • sunlit stair landing");
    for (const s of sides) {
      const x = middle + s * (width / 2 + 0.202);
      slab(walnut, x, -0.214, 4.48, 0.302, 1.01, 8.88);
      slab(deep, x, 0.217, 4.42, 0.31, 0.149, 8.82);
      slab(oak, x, 0.342, 4.42, 0.354, 0.116, 8.85, 0.051);
      slab(maple, x - s * 0.089, 0.405, 4.46, 0.036, 0.014, 8.69, 0.01);
      for (const z of [0.18, 1.27, 4.84, south + 0.168]) {
        const h = z < 1.4 ? 1.16 : 0.411;
        slab(cedar, x, (h - 0.68) / 2, z, 0.346, h + 0.68, 0.343);
        slab(honey, x, h, z, 0.399, 0.108, 0.398, 0.043);
        disc(brass, x, h + 0.077, z, 0.085, 0.059, 0.116, 8);
        oval(gold, x, h + 0.113, z, 0.073, 0.037, 0.073);
      }
    }
    const gate = doors.length ? (doors[0].x + doors[1].x) / 2 : null;
    for (const [l, r] of gate === null
      ? [[-0.5, width - 0.5]]
      : [
          [-0.5, gate - 1],
          [gate + 1, width - 0.5],
        ]) {
      const u = (l + r) / 2,
        w = r - l;
      slab(cedar, u, -0.231, south + 0.142, w, 0.644, 0.279);
      slab(pine, u, -0.215, south + 0.279, w - 0.112, 0.255, 0.038);
      slab(oak, u, 0.083, south + 0.177, w, 0.145, 0.346, 0.04);
      slab(maple, u, 0.152, south + 0.097, w - 0.09, 0.02, 0.032);
      for (let j = 0; j < floor(w); j++) {
        const x = u + (j - (floor(w) - 1) / 2) * 0.98;
        gem(gold, x, -0.207, south + 0.304, 0.105, 0.071);
        for (const s of sides) gem(jade, x + s * 0.225, -0.207, south + 0.304, 0.101, 0.025);
      }
    }
    slab(plum, middle, -0.59, south + 0.134, width + 0.684, 0.264, 0.336, 0.056);
    slab(honey, middle, -0.469, south + 0.265, width + 0.689, 0.043, 0.117);
    if (gate !== null) {
      slab(oak, gate, -0.167, south + 0.18, 2, 0.304, 0.43);
      slab(honey, gate, -0.324, south + 0.413, 1.966, 0.147, 0.33);
      for (const [i, c, w, d] of [
        [0, pine, 1.991, 0.96],
        [1, ice, 1.906, 0.864],
        [2, teal, 1.727, 0.731],
        [3, deep, 1.53, 0.596],
      ])
        slab(c, gate, -0.006 + i * 0.008, south - 0.496, w, 0.015, d, 0.093);
      top(gate, 0.031, south - 0.496, () => {
        for (const s of sides) {
          gem(jade, s * 0.555, 0, 0, 0.121, 0.074);
          gem(linen, s * 0.868, 0, 0, 0.041, 0.042);
        }
        art(linen, [
          [-0.35, 0.111],
          [0, -0.208],
          [0.35, 0.111],
          [0.171, 0.111],
          [0, -0.021],
          [-0.171, 0.111],
        ]);
      });
      for (let j = 0; j < 15; j++)
        slab(j % 2 ? jade : linen, gate + 0.117 * (j - 7), 0.001, south + 0.035, 0.068, 0.012, 0.141);
    }
    finish("Cutaway sill and thresholds");
  }

  function wallRun(l, r) {
    const w = r - l,
      x = (r + l) / 2;
    slab(wall, x, 1.589, 0.14, w, 3.274, 0.788, 0.042);
    const count = Math.round(w / 0.62);
    // Return the ledge at the sides of the fitted cabinets and the sofa.
    const a = l > divider ? [l, 7.44, 7.48][level - 1] : l;
    const b = l > divider ? [10.61, r, 10.54][level - 1] : r;
    const m = (a + b) / 2,
      length = b - a,
      panels = Math.round(length / 0.62);
    slab(oak, m, 0.357, 0.682, length, 0.79, 0.416);
    slab(deep, m, 0.391, 0.904, length, 0.533, 0.068);
    for (let j = 0; j < panels; j++) {
      const u = a + (length * (j + 0.5)) / panels;
      panel(pine, u, 0.395, 0.952, length / panels - 0.061, 0.428, 0.051, 0.04);
      panel(teal, u, 0.395, 0.969, length / panels - 0.14, 0.341, 0.052, 0.037);
      gem(jade, u, 0.394, 1.002, 0.087, 0.128);
    }
    for (const [c, y, d, h] of [
      [walnut, 0.094, 0.77, 0.192],
      [oak, 0.195, 0.658, 0.056],
      [cedar, 0.726, 0.613, 0.164],
      [honey, 0.82, 0.724, 0.069],
      [butter, 0.865, 0.658, 0.034],
    ])
      slab(c, m, y, 0.843, length, h, d);
    // Tone-on-tone sprigs stamped in the apricot limewash.
    for (let j = 0; j < count; j++)
      for (let i = 0; i < 4; i++) {
        const a = l + (w * (j + (i % 2 ? 0.38 : 0.67))) / count,
          b = 1.16 + 0.493 * i;
        gem(0xffd77c, a, b, 0.539, 0.045, 0.109);
        for (const s of sides)
          art(
            0xffd77c,
            [
              [a + s * 0.01, b - 0.097],
              [a + s * 0.111, b - 0.052],
              [a + s * 0.142, b + 0.024],
              [a + s * 0.056, b - 0.012],
            ],
            0.54,
          );
      }
    for (const [c, y, d, h] of [
      [butter, 2.974, 0.858, 0.066],
      [oak, 3.083, 0.997, 0.156],
      [honey, 3.175, 1.063, 0.082],
      [walnut, 3.248, 1.12, 0.087],
      [maple, 3.328, 1.165, 0.113],
    ])
      slab(c, x, y, 0.131, w, h, d);
  }
  function stair({ x, z }) {
    // 20b ascends. On 219 the stringers and the steps actually go below
    // floor level. The whole warp square stays at walk height.
    const up = map.tile(x, z) === 0x20b,
      s = up ? 1 : -1;
    at(x, 0, z - 0.5, () => {
      const runner = up ? red : teal;
      slab(ink, 0, 0.844, -1.404, 1.58, 4.153, 0.162);
      slab(cedar, 0, 2.949, -1.151, 1.672, 0.136, 0.673);
      slab(oak, 0, 3.022, -1.145, 1.697, 0.067, 0.688);
      for (const d of sides) slab(honey, 0, 3.058, -1.145 + d * 0.217, 1.576, 0.012, 0.039);
      for (const side of sides) {
        const a = side * 0.723;
        slab(plum, a, 0.843, -0.702, 0.156, 4.147, 1.419);
        slab(cedar, a, 1.167, 0.126, 0.199, 2.45, 0.491);
        panel(oak, a, 1.16, 0.379, 0.123, 2.14, 0.037);
        for (const y of [0.131, 0.291, 1.955, 2.085]) slab(honey, a, y, 0.149, 0.246, 0.087, 0.554);
        gem(gold, a, 1.732, 0.407, 0.049, 0.106);
        disc(walnut, a, 0.496, 0.714, 0.079, 0.992, 0.095, 8);
        disc(honey, a, 0.928, 0.714, 0.099, 0.072);
        oval(gold, a, 1.059, 0.714, 0.1, 0.116, 0.1);
        line(
          oak,
          [
            [a, 0.967, 0.72],
            [a, 0.967, 0.03],
            [a, 0.967 + s * 0.91, -1.43],
          ],
          0.062,
          9,
        );
      }
      for (let j = 0; j < 7; j++) {
        const h = (up ? 0.147 : -0.104) * (j + 1),
          v = -0.095 - 0.19 * j;
        slab(j > 4 ? plum : walnut, 0, h - 0.183, v, 1.336, 0.31, 0.191);
        slab(j > 4 ? cedar : honey, 0, h - 0.039, v, 1.34, 0.077, 0.191);
        slab(j > 4 ? (up ? wine : pine) : runner, 0, h + 0.005, v, 0.851, 0.023, 0.184, 0.014);
        for (const d of sides) slab(j > 4 ? brass : butter, d * 0.351, h + 0.019, v, 0.03, 0.008, 0.169);
        if (!up) slab(j > 4 ? deep : jade, 0, h + 0.022, v - 0.078, 0.86, 0.013, 0.031, 0.008);
      }
      // Segmental walnut arch with a brass inner fillet and a keystone.
      slab(wall, 0, 2.975, -0.363, 1.42, 0.487, 0.778);
      for (const [c, y, d, h] of [
        [oak, 3.084, 0.997, 0.156],
        [honey, 3.175, 1.063, 0.082],
        [walnut, 3.248, 1.12, 0.087],
        [maple, 3.328, 1.165, 0.113],
      ])
        slab(c, 0, y, -0.369, 1.432, h, d);
      const arch = [];
      for (let i = 0; i <= 18; i++)
        arch.push([0.723 * cos((PI * i) / 18), 2.089 + 0.651 * sin((PI * i) / 18)]);
      art(wall, [...arch, [-0.736, 2.99], [0.736, 2.99]], 0.042);
      patch(walnut, 20, 1, (u, v) => [-0.721 * cos(PI * u), 2.09 + 0.65 * sin(PI * u), 0.247 - 0.97 * v]);
      for (const [c, w, d] of [
        [cedar, 0.132, 0.24],
        [honey, 0.073, 0.331],
        [maple, 0.026, 0.393],
      ])
        line(
          c,
          arch.map(([a, b]) => [a, b, d]),
          w,
          20,
          8,
        );
      panel(walnut, 0, 2.765, 0.387, 0.383, 0.403, 0.082, 0.102);
      button(gold, 0, 2.765, 0.449, 0.137, 0.046, 14);
      button(up ? wine : pine, 0, 2.765, 0.481, 0.11, 0.035, 14);
      function chevron(x, y, w, h, z, c) {
        art(
          c,
          [
            [x - w, y - s * h],
            [x, y + s * h],
            [x + w, y - s * h],
            [x + w * 0.46, y - s * h],
            [x, y],
            [x - w * 0.46, y - s * h],
          ],
          z,
        );
      }
      chevron(0, 2.765, 0.089, 0.056, 0.501, linen);
      slab(oak, 0, 0.001, 0.044, 1.29, 0.028, 0.086, 0.01);
      slab(up ? wine : pine, 0, 0.004, 0.567, 1.095, 0.017, 0.908, 0.087);
      slab(runner, 0, 0.014, 0.567, 1.021, 0.009, 0.847, 0.08);
      top(0, 0.024, 0.567, () => {
        for (const d of sides) {
          chevron(0, d * 0.123, 0.268, 0.096, 0, d === s ? linen : butter);
          gem(butter, d * 0.42, 0, 0, 0.033, 0.338);
        }
      });
    });
  }
  function windowBay(x) {
    at(x, 0, 0.542, () => {
      panel(cedar, 0, 1.926, 0.02, 1.394, 1.96, 0.139, 0.152);
      panel(maple, 0, 1.928, 0.101, 1.293, 1.853, 0.071, 0.129);
      panel(deep, 0, 1.921, 0.148, 1.153, 1.685, 0.061, 0.083);
      patch(
        0x92efff,
        6,
        6,
        (u, v) => [1.053 * (u - 0.5), 1.138 + 1.548 * v, 0.181],
        (u, v) => 1.9 - 0.94 * v,
      );
      // An outside view in little planes of colour, behind the glazing.
      oval(0xfff7cd, 0.254, 2.364, 0.194, 0.146, 0.146, 0.009, 14);
      for (const [a, b, r] of [
        [-0.31, 2.33, 0.144],
        [-0.187, 2.36, 0.098],
        [0.327, 2.127, 0.171],
      ])
        oval(white, a, b, 0.202, r, 0.059, 0.009);
      for (let i = 0; i < 2; i++) {
        const pts = [
          [-0.524, 1.13],
          [0.524, 1.13],
        ];
        for (let j = 0; j <= 12; j++) {
          const a = 0.524 - (j * 1.048) / 12;
          pts.push([a, 1.83 - 0.304 * i + 0.158 * sin(7 * a + x + level + i * 4) + jitter(0.032)]);
        }
        art(i ? 0x479f84 : 0x65b5c4, pts, 0.215 + i * 0.01, 1.14);
      }
      for (let j = 0; j < 9; j++)
        oval(
          choose([0x78bb4e, 0xb8da54, 0x8fcd49]),
          -0.421 + 0.106 * j,
          1.221 + jitter(0.07),
          0.248,
          0.119,
          0.115,
          0.015,
        );
      art(
        ice,
        [
          [-0.51, 2.004],
          [-0.51, 2.135],
          [-0.16, 2.641],
          [-0.06, 2.641],
        ],
        0.264,
        1.45,
      );
      art(
        ice,
        [
          [0.12, 1.35],
          [0.12, 1.41],
          [0.419, 1.851],
          [0.475, 1.851],
        ],
        0.264,
        1.21,
      );
      slab(linen, 0, 1.915, 0.29, 0.054, 1.608, 0.083);
      slab(linen, 0, 1.916, 0.291, 1.12, 0.075, 0.089);
      slab(oak, 0, 1.022, 0.39, 1.568, 0.146, 0.68, 0.069);
      slab(maple, 0, 1.094, 0.403, 1.599, 0.073, 0.719, 0.084);
      // Gather the valance onto the rod. The piping shares the hem vertices.
      const swag = (u, v) => {
        const fold = cos(10 * PI * u),
          drop = sin(PI * u);
        return [
          1.346 * (u - 0.5),
          2.889 - (1 - v) * (0.089 + 0.167 * drop + 0.022 * fold),
          0.398 + (1 - v) * (0.194 + 0.041 * fold + 0.042 * drop),
        ];
      };
      patch(cloth, 30, 4, swag, (u, v) => 0.77 + 0.21 * cos(10 * PI * u) + 0.37 * sin(PI * u) * (1 - v));
      patch(butter, 30, 1, (u, v) => {
        const [a, b, c] = swag(u, 0.095 * v);
        return [a, b, c + 0.009];
      });
      line(
        brass,
        [
          [-0.805, 2.887, 0.376],
          [0.805, 2.887, 0.376],
        ],
        0.031,
        1,
      );
      for (const s of sides) {
        oval(gold, s * 0.815, 2.887, 0.376, 0.069, 0.068, 0.064);
        // Drawn linen: the outer hem hangs straight, the inner one gathers.
        const pleat = (u, v) => {
          const t = (u - 0.5) * s + 0.5,
            f = sin(5 * PI * t);
          const wide = 0.158 + 0.41 * ((v - 0.31) / 0.69) ** 2;
          return [
            s * (0.728 - (1 - t) * wide),
            0.935 + 1.937 * v + 0.04 * f * (1 - v),
            0.376 + min(1, (1 - v) * 4) * (0.048 + (0.048 + 0.045 * abs(v - 0.31)) * f + 0.073 * sin(PI * v)),
          ];
        };
        patch(
          cloth,
          15,
          15,
          pleat,
          (u, v) => 0.72 + 0.23 * v + 0.21 * sin(5 * PI * u) + 0.24 * (1 - abs(2 * u - 1)) * sin(PI * v),
        );
        patch(ribbon, 15, 1, (u, t) => {
          const [a, b, c] = pleat(u, 0.046 + 0.024 * t);
          return [a, b, c + 0.009];
        });
        line(
          gold,
          [
            [s * 0.531, 1.597, 0.457],
            [s * 0.613, 1.528, 0.583],
            [s * 0.755, 1.563, 0.536],
          ],
          0.03,
          6,
        );
        line(
          butter,
          [
            [s * 0.73, 1.568, 0.567],
            [s * 0.76, 1.393, 0.568],
          ],
          0.013,
          1,
        );
        disc(gold, s * 0.76, 1.343, 0.568, 0.025, 0.131, 0.059, 8);
      }
    });
  }
  // Fluted milk-glass shades suspended from scroll brackets.
  function sconce(x) {
    at(x, 2.287, 0.57, () => {
      panel(cedar, 0, 0, 0, 0.253, 0.518, 0.097, 0.104);
      button(brass, 0, 0.069, 0.061, 0.113);
      line(
        brass,
        [
          [0, 0.077, 0.073],
          [0, 0.308, 0.236],
          [0, 0.279, 0.457],
          [0, 0.149, 0.541],
        ],
        0.035,
        10,
      );
      line(
        gold,
        [
          [0, -0.087, 0.078],
          [0, 0.036, 0.286],
          [0, 0.236, 0.346],
        ],
        0.018,
        7,
        5,
      );
      turn(
        shadow,
        0,
        0,
        0.541,
        [
          [0.013, 0.23],
          [0.093, 0.209],
          [0.151, 0.069],
          [0.183, 0.054],
        ],
        12,
      );
      disc(gold, 0, 0.021, 0.541, 0.231, 0.056, 0.237, 12);
      turn(
        white,
        0,
        0,
        0.541,
        [
          [-0.404, 0.094, 1.16],
          [-0.314, 0.182, 1.38],
          [-0.11, 0.219, 1.59],
          [0.023, 0.169, 1.13],
        ],
        12,
      );
      for (let i = 0; i < 6; i++) {
        const a = (tau * i) / 6;
        const points = [
          [0.142, -0.36],
          [0.222, -0.21],
          [0.198, 0.011],
        ].map(([r, h]) => [r * sin(a), h, 0.541 + r * cos(a)]);
        line(brass, points, 0.012, 6, 4);
      }
      disc(shadow, 0, -0.394, 0.541, 0.147, 0.076, 0.093, 12);
      oval(gold, 0, -0.468, 0.541, 0.056, 0.087, 0.056);
    });
  }
  function back() {
    let l = -0.652;
    for (const warp of [...stairs].sort((a, b) => a.x - b.x)) {
      wallRun(l, warp.x - 0.709);
      stair(warp);
      l = warp.x + 0.709;
    }
    wallRun(l, divider - 0.245);
    wallRun(divider + 0.245, width - 0.35);
    for (const [a, b] of [
      [-0.65, divider - 0.43],
      [divider + 0.43, width - 0.35],
    ]) {
      const mid = (a + b) / 2;
      slab(oak, mid, 3.382, 0.134, b - a, 0.054, 0.767);
      slab(cedar, mid, 3.412, 0.134, b - a - 0.124, 0.023, 0.586);
      const n = Math.round((b - a) / 2.47);
      for (let i = 0; i < n; i++) marquetry(a + ((i + 0.5) * (b - a)) / n, 3.428, 0.134, (b - a) / n - 0.14);
    }
    if (level === 2) sconce(-0.059);
    sconce(level === 3 ? 2.577 : 4.143);
    finish("Arched stair bays and marigold plaster");
    for (const x of windows) windowBay(x);
    finish("Sashed windows • pleated tiebacks");
  }

  function pier(x, z, h) {
    slab(walnut, x, h * 0.5, z, 0.73, h, 0.744, 0.072);
    slab(oak, x, h * 0.5, z, 0.555, h - 0.097, 0.776, 0.043);
    slab(cedar, x, 0.118, z, 0.851, 0.212, 0.849, 0.063);
    slab(maple, x, 0.23, z, 0.815, 0.043, 0.821);
    slab(pine, x, h - 0.105, z, 0.811, 0.172, 0.817, 0.048);
    slab(honey, x, h, z, 0.892, 0.116, 0.882, 0.065);
    slab(maple, x, h + 0.062, z, 0.803, 0.038, 0.787, 0.037);
    for (let i = 0; i < level; i++) {
      const a = x + (i - (level - 1) / 2) * 0.119;
      panel(butter, a, h - 0.109, z + 0.413, 0.049, 0.112, 0.023, 0.012);
    }
  }
  // A walnut cap with contrasting pearwood leaves. Its low northern edge
  // keeps the entire last row of the sitting room visible over the cut.
  function marquetry(x, y, z, length, yaw = 0) {
    top(
      x,
      y,
      z,
      () => {
        for (const s of sides) {
          const l = length / 2;
          art(maple, [
            [0, 0],
            [s * l * 0.31, 0.028],
            [s * l, 0],
            [s * l * 0.31, -0.028],
          ]);
          for (let i = 0; i < 3; i++)
            for (const t of sides) {
              const a = l * (0.14 + 0.211 * i);
              art(i % 2 ? honey : maple, [
                [s * a, t * 0.049],
                [s * (a + 0.112), t * 0.162],
                [s * (a + 0.261), t * 0.184],
                [s * (a + 0.17), t * 0.086],
              ]);
            }
        }
        gem(gold, 0, 0, 0.004, 0.171, 0.192);
        gem(shadow, 0, 0, 0.008, 0.123, 0.139);
        gem(ribbon, 0, 0, 0.012, 0.062, 0.074);
      },
      yaw,
    );
  }
  function walls() {
    pier(divider, 0.426, 3.301);
    slab(wall, divider, 1.269, 1.001, 0.596, 2.553, 0.499, 0.079);
    slab(oak, divider, 2.581, 1.001, 0.678, 0.109, 0.573, 0.062);
    slab(wall, divider, 0.443, 4.154, 0.718, 0.926, 5.839);
    for (const [c, y, w, h] of [
      [walnut, 0.096, 0.897, 0.213],
      [teal, 0.212, 0.848, 0.062],
      [honey, 0.291, 0.828, 0.08],
      [walnut, 0.874, 0.774, 0.083],
      [oak, 0.954, 0.861, 0.105],
      [maple, 1.014, 0.812, 0.048],
    ])
      slab(c, divider, y, 4.096, w, h, 5.922);
    slab(cedar, divider, 1.037, 4.106, 0.602, 0.032, 5.877);
    for (const z of [2.881, 5.466]) marquetry(divider, 1.057, z, 2.31, half);
    for (const z of [1.261, 6.998]) {
      const h = z < 2 ? 1.744 : 1.056;
      pier(divider, z, h);
      pot(divider, h + 0.08, z, 0.799, cloth);
    }
    finish("Carved stair partition");
    const left = 8,
      cx = (left + width - 1) / 2,
      widthS = width - left;
    slab(wall, cx, 0.311, 6.492, widthS - 0.111, 0.633, 1.892);
    for (const [c, y, w, h] of [
      [walnut, 0.084, 1.963, 0.183],
      [teal, 0.191, 1.952, 0.074],
      [honey, 0.253, 1.926, 0.055],
      [cedar, 0.597, 1.938, 0.084],
      [maple, 0.66, 1.967, 0.075],
    ])
      slab(c, cx, y, 6.51, widthS - 0.062, h, w);
    slab(oak, cx, 0.732, 6.527, widthS - 0.124, 0.114, 1.523);
    slab(walnut, cx, 0.795, 6.52, widthS - 0.27, 0.045, 1.334);
    for (const s of sides) {
      slab(honey, cx, 0.818, 6.53 + s * 0.626, widthS - 0.201, 0.066, 0.089);
      slab(cedar, cx, 0.849, 6.53 + s * 0.59, widthS - 0.292, 0.042, 0.041);
    }
    for (const x of [left, width - 1]) {
      pier(x, 6.569, 0.924);
      disc(brass, x, 1.046, 6.569, 0.199, 0.09, 0.257, 12);
      disc(cloth, x, 1.101, 6.569, 0.164, 0.064, 0.201, 12);
      oval(gold, x, 1.176, 6.569, 0.11, 0.106, 0.11);
      for (const z of [5.931, 7.104]) leaves(x, 0.817, z, 0.29, 7);
    }
    // A little window box built into the cut wall. Leave both sides of
    // the cap exposed to show its depth from the corridor.
    slab(deep, cx, 0.854, 6.52, 3.951, 0.079, 1.071, 0.211);
    slab(teal, cx, 0.913, 6.52, 3.852, 0.073, 0.942, 0.269);
    slab(plum, cx, 0.953, 6.52, 3.719, 0.038, 0.824, 0.189);
    for (let j = 0; j < 9; j++) {
      const x = cx + 0.406 * (j - 4),
        z = 6.523 + jitter(0.129);
      leaves(x, 0.968, z, 0.431 + jitter(0.051));
      if (j % 2 === 0) flowers(x, 1.011, z, 0.412 + jitter(0.06));
      else for (const s of sides) leaves(x, 0.975, 6.52 + 0.274 * s, 0.244, 6);
    }
    for (let i = 0; i < 5; i++) {
      const x = cx + (i - 2) * 0.946;
      panel(oak, x, 0.416, 7.437, 0.771, 0.231, 0.049, 0.059);
      panel(wall, x, 0.416, 7.467, 0.703, 0.167, 0.033, 0.04);
      gem(cedar, x, 0.416, 7.493, 0.119, 0.069);
    }
    finish("South wall • recessed flower garden");
  }
  // Tuck the passable chair graphics into the solid table footprints.
  function chair(x, z, side) {
    at(
      x,
      0,
      z,
      () => {
        for (const s of sides) {
          const u = s * 0.254;
          disc(cedar, u, 0.224, 0.144, 0.054, 0.448, 0.032, 8);
          turn(
            oak,
            u,
            0,
            -0.185,
            [
              [0, 0.038],
              [0.419, 0.053],
              [0.69, 0.036],
              [0.898, 0.056],
              [1.043, 0.047],
            ],
            8,
          );
          oval(gold, u, 1.039, -0.185, 0.058, 0.063, 0.058);
          disc(maple, u, 0.679, -0.185, 0.052, 0.052, 0.061, 8);
        }
        slab(cedar, 0, 0.423, 0, 0.611, 0.096, 0.49, 0.07);
        slab(wine, 0, 0.494, 0, 0.591, 0.081, 0.478, 0.125);
        slab(coral, 0, 0.551, 0, 0.581, 0.114, 0.469, 0.136);
        panel(cedar, 0, 0.875, -0.185, 0.578, 0.303, 0.099, 0.099);
        panel(red, 0, 0.888, -0.185, 0.524, 0.254, 0.126, 0.093);
        line(
          honey,
          [
            [-0.264, 0.999, -0.185],
            [0, 1.079, -0.207],
            [0.264, 0.999, -0.185],
          ],
          0.04,
        );
        for (const d of sides) gem(butter, 0, 0.886, -0.185 + d * 0.067, 0.079, 0.056);
      },
      -side * half,
    );
  }
  function table(x, z, solo) {
    at(x, 0, z, () => {
      if (solo) chair(-0.734, 0.482, -1);
      else for (const s of sides) for (const t of sides) chair(s * 0.734, t * 0.479, s);
      const u = solo ? 0.079 : 0,
        w = solo ? 1.733 : 1.434;
      for (const d of sides) {
        slab(cedar, u, 0.687, 0.694 * d, w - 0.223, 0.172, 0.136);
        slab(honey, u, 0.617, 0.694 * d, w - 0.229, 0.047, 0.139);
        slab(cedar, u + d * (w / 2 - 0.18), 0.71, 0, 0.147, 0.172, 1.387);
        for (const s of sides) {
          const a = u + s * (w / 2 - 0.18),
            b = d * 0.694;
          turn(
            oak,
            a,
            0,
            b,
            [
              [0, 0.071],
              [0.093, 0.092],
              [0.231, 0.057],
              [0.48, 0.078],
              [0.563, 0.118],
              [0.759, 0.096],
            ],
            9,
          );
          disc(brass, a, 0.111, b, 0.093, 0.059, 0.09, 9);
          disc(maple, a, 0.555, b, 0.118, 0.041, 0.109, 9);
        }
      }
      slab(cedar, u, 0.797, 0, w, 0.125, 1.852, 0.134);
      slab(honey, u, 0.869, 0, w + 0.018, 0.064, 1.887, 0.119);
      if (solo) {
        slab(brass, u, 0.903, 0, w - 0.067, 0.026, 1.803, 0.142);
        slab(butter, u, 0.921, 0, w - 0.133, 0.024, 1.743, 0.136);
        slab(honey, u, 0.932, 0, w - 0.231, 0.021, 1.651, 0.115);
        slab(0xf7bf58, u, 0.944, 0, w - 0.273, 0.018, 1.616, 0.116);
      } else {
        for (let i = 0; i < 5; i++) {
          const a = (i - 2) * 0.285;
          slab(i % 2 ? 0xffcb64 : 0xe99e41, a, 0.915, 0, 0.285, 0.073, 1.872, i % 2 ? 0.026 : 0.061);
          top(a, 0.955, 0, () => {
            for (const side of sides) {
              gem(i % 2 ? honey : maple, side * 0.074, 0.18 * side, 0, 0.01, 0.569);
              gem(i % 2 ? honey : maple, 0, 0.534 * side, 0, 0.013, 0.259);
            }
          });
        }
      }
    });
  }
  function cup(x, y, z, c, size = 1, yaw = 0) {
    at(
      x,
      y,
      z,
      () => {
        disc(linen, 0, 0.022, 0, 0.184, 0.039, 0.148, 14);
        turn(
          c,
          0,
          0.037,
          0,
          [
            [0, 0.078],
            [0.035, 0.111],
            [0.153, 0.122],
            [0.179, 0.118],
          ],
          12,
        );
        disc(butter, 0, 0.215, 0, 0.121, 0.016, 0.121, 12);
        disc(walnut, 0, 0.226, 0, 0.098, 0.011, 0.098, 12);
        line(
          c,
          [
            [0.109, 0.169, 0],
            [0.176, 0.161, 0],
            [0.178, 0.092, 0],
            [0.097, 0.079, 0],
          ],
          0.021,
          7,
        );
      },
      yaw,
      0,
      0,
      size,
    );
  }

  floorwork();
  back();
  walls();
  return {
    finish,
    at,
    top,
    slab,
    panel,
    turn,
    disc,
    button,
    oval,
    line,
    art,
    gem,
    patch,
    leaf,
    leaves,
    flowers,
    pot,
    table,
    cup,
    choose,
    jitter,
    light,
  };
}

export default function kitchen(brush) {
  const {
    at,
    top,
    slab,
    panel,
    turn,
    disc,
    button,
    oval,
    line,
    art,
    gem,
    patch,
    leaves,
    pot,
    table,
    cup,
    finish,
  } = flat(brush, 1);

  // Pendulum case, two little roof finials and a brass bob below the dial.
  function clock() {
    at(0.64, 0, 0.55, () => {
      panel(walnut, 0, 1.897, 0.122, 0.971, 1.739, 0.247, 0.183);
      panel(oak, 0, 1.934, 0.267, 0.867, 1.606, 0.104, 0.139);
      panel(plum, 0, 1.529, 0.336, 0.564, 0.685, 0.053, 0.146);
      for (const s of sides) {
        disc(honey, s * 0.408, 1.505, 0.357, 0.041, 0.782, 0.052);
        oval(gold, s * 0.389, 2.73, 0.263, 0.069, 0.147, 0.069);
      }
      slab(cedar, 0, 1.13, 0.316, 1.021, 0.141, 0.636, 0.062);
      slab(maple, 0, 1.205, 0.369, 1.047, 0.045, 0.555);
      line(
        brass,
        [
          [0, 1.949, 0.394],
          [0.083, 1.431, 0.394],
        ],
        0.024,
        1,
      );
      button(gold, 0.081, 1.466, 0.418, 0.133, 0.062, 16);
      button(brass, 0, 2.255, 0.341, 0.564, 0.186, 28);
      button(gold, 0, 2.255, 0.447, 0.514, 0.061, 28);
      button(butter, 0, 2.255, 0.481, 0.465, 0.031, 28);
      button(linen, 0, 2.255, 0.508, 0.427, 0.031, 28);
      for (let j = 0; j < 12; j++) {
        const a = (j * tau) / 12;
        button(
          j % 3 === 0 ? wine : cedar,
          0.376 * sin(a),
          2.255 + 0.376 * cos(a),
          0.534,
          j % 3 === 0 ? 0.037 : 0.022,
          0.014,
          6,
        );
      }
      line(
        pine,
        [
          [-0.174, 2.391, 0.572],
          [0, 2.255, 0.572],
          [0.271, 2.416, 0.572],
        ],
        0.029,
        2,
      );
      button(red, 0, 2.255, 0.588, 0.048);
    });
    for (const x of [-0.186, 1.494, 4.097]) pot(x, 0.884, 1.032, 0.848, x < 1 ? teal : red, x > 1);
    // A small framed landscape of the foothills beside the dining windows.
    at(6.47, 1.973, 0.579, () => {
      panel(walnut, 0, 0, 0.047, 1.748, 1.29, 0.118, 0.084);
      panel(honey, 0, 0, 0.122, 1.653, 1.212, 0.069, 0.062);
      panel(linen, 0, 0, 0.16, 1.528, 1.064, 0.036, 0.042);
      panel(0x76cddd, 0, 0, 0.192, 1.337, 0.858, 0.053, 0.045);
      button(butter, 0.388, 0.199, 0.222, 0.161, 0.02, 18);
      art(
        0x4a92a7,
        [
          [-0.66, -0.403],
          [-0.66, -0.102],
          [-0.17, 0.342],
          [0.082, 0.036],
          [0.224, 0.153],
          [0.66, -0.221],
          [0.66, -0.403],
        ],
        0.237,
      );
      art(
        white,
        [
          [-0.381, 0.146],
          [-0.17, 0.342],
          [-0.034, 0.175],
          [-0.158, 0.201],
          [-0.202, 0.16],
          [-0.231, 0.224],
        ],
        0.248,
      );
      art(
        0x8ec853,
        [
          [-0.66, -0.413],
          [-0.66, -0.11],
          [-0.178, -0.196],
          [0.304, -0.045],
          [0.66, -0.086],
          [0.66, -0.413],
        ],
        0.253,
      );
      for (const [x, h] of [
        [-0.525, -0.138],
        [-0.336, -0.26],
        [0.464, -0.193],
      ]) {
        for (let i = 0; i < 3; i++) {
          const y = h + 0.089 * i;
          art(
            i === 0 ? pine : deep,
            [
              [x - 0.121 + i * 0.018, y],
              [x, y + 0.17],
              [x + 0.121 - i * 0.018, y],
            ],
            0.262 + 0.007 * i,
          );
        }
      }
      art(
        0x51984d,
        [
          [-0.66, -0.413],
          [-0.66, -0.205],
          [-0.169, -0.29],
          [0.66, -0.18],
          [0.66, -0.413],
        ],
        0.286,
      );
      for (let j = 0; j < 9; j++)
        gem(j % 2 ? maple : white, 0.128 * j - 0.493, -0.338 + 0.039 * sin(9 * j), 0.298, 0.025, 0.025);
    });
    pot(6.483, 0.884, 1.114, 0.602, teal);
    for (const x of [8, 10]) pot(x, 1.132, 1.012, 0.486, teal);
  }
  function fridge() {
    at(11.085, 0, 0.851, () => {
      slab(pine, 0, 0.083, 0, 0.846, 0.163, 0.829, 0.088);
      slab(0x78c6bb, 0, 1.226, 0, 0.965, 2.219, 0.829, 0.118);
      panel(deep, 0, 1.215, 0.357, 0.968, 2.104, 0.134, 0.119);
      for (const [h, size] of [
        [0.856, 1.376],
        [1.974, 0.771],
      ]) {
        panel(0xafe3ce, 0, h, 0.457, 0.961, size, 0.162, 0.108);
        panel(ice, 0, h + size * 0.43, 0.541, 0.715, 0.025, 0.018, 0.009);
        panel(slate, -0.32, h + 0.032, 0.564, 0.086, size * 0.437, 0.075, 0.034);
        panel(steel, -0.326, h + 0.069, 0.613, 0.072, size * 0.41, 0.062, 0.032);
      }
      panel(teal, 0.174, 2.166, 0.544, 0.309, 0.097, 0.018, 0.031);
      gem(butter, 0.17, 2.165, 0.559, 0.069, 0.036);
      at(
        0.117,
        1.087,
        0.551,
        () => {
          panel(linen, 0, 0, 0, 0.376, 0.448, 0.014, 0.017);
          for (let i = 0; i < 3; i++) panel(oak, -0.016, -0.077 * i, 0.009, 0.267 - 0.044 * i, 0.022, 0.009);
          button(red, 0, 0.165, 0.029, 0.062, 0.049);
        },
        0,
        0,
        -0.146,
      );
      for (const [x, c] of [
        [-0.074, gold],
        [0.081, red],
        [0.268, teal],
      ])
        button(c, x, 1.829, 0.551, 0.058);
      pot(-0.026, 2.339, 0.051, 0.773, red, false);
    });
  }
  function sink() {
    at(12.559, 0, 0.946, () => {
      slab(walnut, 0, 0.415, 0, 1.807, 0.832, 0.771, 0.061);
      for (let i = 0; i < 3; i++) {
        const x = (i - 1) * 0.589;
        panel(oak, x, 0.464, 0.389, 0.561, 0.714, 0.078, 0.041);
        panel(honey, x, 0.461, 0.431, 0.448, 0.581, 0.044, 0.048);
        panel(oak, x, 0.457, 0.461, 0.368, 0.488, 0.021);
        button(brass, x, 0.684, 0.493, 0.051);
        button(gold, x, 0.687, 0.526, 0.034);
      }
      // Porcelain lip around a real well with a low water line.
      slab(steel, 0, 0.868, 0, 1.869, 0.087, 0.936, 0.048);
      slab(linen, 0, 0.966, -0.373, 1.869, 0.151, 0.192);
      slab(linen, 0, 0.966, 0.391, 1.869, 0.151, 0.168);
      slab(linen, -0.87, 0.966, 0.009, 0.129, 0.151, 0.601);
      slab(linen, 0.476, 0.966, 0.009, 0.913, 0.151, 0.612);
      slab(deep, -0.394, 0.918, 0.013, 0.813, 0.069, 0.622, 0.089);
      slab(jade, -0.394, 0.956, 0.013, 0.744, 0.031, 0.569, 0.092);
      for (const i of [-1, 0, 1]) {
        slab(ice, -0.429 + i * 0.179, 0.976, -0.152 + i * 0.058, 0.17, 0.007, 0.026);
        slab(steel, 0.469 + i * 0.161, 1.045, 0.048, 0.026, 0.026, 0.599);
      }
      for (let i = 0; i < 3; i++) {
        disc(white, 0.503, 1.088 + i * 0.059, 0.049, 0.269, 0.062, 0.202, 18);
        disc(teal, 0.503, 1.121 + i * 0.059, 0.049, 0.237, 0.012, 0.233, 18);
        disc(linen, 0.503, 1.129 + i * 0.059, 0.049, 0.215, 0.012, 0.211, 18);
      }
      disc(slate, -0.395, 1.079, -0.352, 0.096, 0.087, 0.118);
      line(
        silver,
        [
          [-0.395, 1.082, -0.352],
          [-0.395, 1.4, -0.352],
          [-0.395, 1.554, -0.243],
          [-0.395, 1.52, -0.038],
          [-0.395, 1.369, -0.009],
        ],
        0.041,
        15,
        9,
      );
      disc(steel, -0.395, 1.364, -0.009, 0.059, 0.093);
      for (const s of sides) {
        const x = -0.395 + s * 0.26;
        disc(silver, x, 1.094, -0.353, 0.062, 0.104);
        slab(s < 0 ? red : teal, x, 1.162, -0.354, 0.184, 0.062, 0.074);
      }
      // A folded tea towel tucked under the sink rim between the pulls.
      const folds = [
        [0.332, 0.514],
        [0.583, 0.498],
        [0.896, 0.486],
        [1.023, 0.504],
        [1.06, 0.476],
        [1.042, 0.319],
      ];
      const towel = (u, v) => {
        const j = min(4, floor(5 * v)),
          t = 5 * v - j;
        const [y, z] = folds[j],
          [h, d] = folds[j + 1],
          wave = cos(4 * PI * u + 0.6 * v);
        return [
          -0.293 + (u - 0.5) * (0.35 - 0.046 * v),
          y + t * (h - y) + 0.019 * wave * (1 - v) ** 5,
          z + t * (d - z) + 0.017 * wave * max(0, 1 - v),
        ];
      };
      patch(teal, 12, 5, towel, (u, v) => 0.87 + 0.24 * cos(4 * PI * u + 0.6 * v) + 0.21 * v);
      for (const edge of [0.029, 0.084])
        patch(linen, 12, 1, (u, v) => {
          const [a, b, c] = towel(u, edge + 0.024 * v);
          return [a, b, c + 0.007];
        });
      // Shaded copper pans on hooks behind the draining board.
      slab(oak, 0, 2.481, -0.192, 1.738, 0.116, 0.515, 0.048);
      slab(maple, 0, 2.547, -0.186, 1.769, 0.057, 0.552);
      line(
        brass,
        [
          [-0.779, 2.376, -0.032],
          [0.779, 2.376, -0.032],
        ],
        0.034,
        1,
      );
      for (const [x, y, r] of [
        [-0.599, 1.906, 0.213],
        [0.057, 1.909, 0.282],
        [0.663, 2.009, 0.18],
      ]) {
        panel(cedar, x, (y + 2.364) / 2, -0.017, 0.093, 2.46 - y, 0.067);
        button(gold, x, 2.363, 0.033, 0.038);
        button(walnut, x, y, -0.022, r, 0.114, 16);
        button(0xe77435, x, y, 0.049, r * 0.966, 0.074, 16);
        button(maple, x, y, 0.092, r * 0.73, 0.032, 16);
        button(0xd7632c, x, y, 0.113, r * 0.647, 0.028, 16);
      }
      for (let i = 0; i < 3; i++) {
        const x = (i - 1) * 0.46;
        turn(
          [teal, red, butter][i],
          x,
          2.578,
          -0.099,
          [
            [0, 0.138],
            [0.215, 0.182],
            [0.298, 0.125],
          ],
          12,
        );
        disc(linen, x, 2.714, -0.099, 0.172, 0.076, 0.173, 12);
        disc(cedar, x, 2.909, -0.099, 0.142, 0.068, 0.148);
        oval(gold, x, 2.974, -0.099, 0.052, 0.046, 0.052);
      }
    });
  }
  function breakfast() {
    table(9.5, 3.5, false);
    at(9.5, 0.959, 3.5, () => {
      slab(wine, 0, 0.009, 0, 0.622, 0.017, 1.861);
      slab(red, 0, 0.023, 0, 0.558, 0.016, 1.845);
      for (const s of sides) {
        slab(butter, 0.208 * s, 0.037, 0, 0.023, 0.009, 1.833);
        top(0, 0.044, 0.81 * s, () => gem(linen, 0, 0, 0, 0.114, 0.067));
      }
      // A celadon teapot and two matching cups.
      at(
        -0.013,
        0.041,
        -0.277,
        () => {
          disc(wine, 0, 0.012, 0, 0.323, 0.022, 0.332, 18);
          turn(
            teal,
            0,
            0.025,
            0,
            [
              [0, 0.141],
              [0.066, 0.21],
              [0.194, 0.241],
              [0.31, 0.208],
              [0.369, 0.121],
            ],
            16,
          );
          disc(jade, 0, 0.234, 0, 0.24, 0.066, 0.246, 16);
          disc(gold, 0, 0.397, 0, 0.153, 0.04, 0.154, 16);
          oval(jade, 0, 0.417, 0, 0.163, 0.058, 0.163, 12);
          // Porcelain daisy on the lid, around the porcelain knob.
          for (let i = 0; i < 7; i++)
            at(
              0,
              0.481,
              0,
              () => {
                oval(linen, 0, 0, 0.097, 0.028, 0.014, 0.052, 6);
              },
              (i * tau) / 7,
              0.24,
            );
          oval(teal, 0, 0.502, 0, 0.065, 0.057, 0.065);
          line(
            teal,
            [
              [0.178, 0.316, 0],
              [0.347, 0.331, 0],
              [0.366, 0.185, 0],
              [0.184, 0.109, 0],
            ],
            0.034,
            12,
            7,
          );
          line(
            jade,
            [
              [-0.14, 0.119, 0],
              [-0.27, 0.176, 0],
              [-0.323, 0.328, 0],
              [-0.439, 0.439, 0],
            ],
            0.061,
            9,
            8,
          );
          at(
            -0.432,
            0.435,
            0,
            () => {
              disc(gold, 0, 0, 0, 0.084, 0.046, 0.059);
              disc(deep, 0, 0.029, 0, 0.058, 0.012);
            },
            0,
            0,
            0.931,
          );
        },
        -0.354,
      );
      cup(-0.493, 0.001, 0.411, teal, 0.918, 2.32);
      cup(0.471, 0.001, -0.531, teal, 0.878, 0.141);
      disc(linen, 0.089, 0.079, 0.394, 0.303, 0.068, 0.209, 18);
      disc(oak, 0.089, 0.117, 0.394, 0.257, 0.018, 0.251, 18);
      for (let j = 0; j < 3; j++) {
        const u = 0.089 + 0.133 * cos((j * tau) / 3),
          v = 0.394 + 0.119 * sin((j * tau) / 3);
        oval(j === 1 ? maple : honey, u, 0.184, v, 0.139, 0.093, 0.12, 10);
        oval(j === 1 ? red : butter, u, 0.27, v, 0.049, 0.02, 0.048);
      }
      // A strand of wool curls away from the basket.
      at(0.466, 0, 0.573, () => {
        turn(
          cedar,
          0,
          0,
          0,
          [
            [0, 0.147],
            [0.136, 0.226],
            [0.179, 0.221],
          ],
          12,
        );
        for (const h of [0.057, 0.109, 0.161])
          disc(honey, 0, h, 0, 0.179 + 0.32 * h, 0.024, 0.171 + 0.32 * h, 12);
        for (const [x, z, c] of [
          [-0.082, 0.036, pink],
          [0.069, -0.068, red],
          [0.107, 0.094, linen],
        ]) {
          oval(c, x, 0.221, z, 0.106, 0.104, 0.106);
          for (let j = -1; j <= 1; j++)
            line(
              c === linen ? maple : wine,
              [
                [x - 0.08, 0.217, z + 0.066 + j * 0.023],
                [x - 0.02, 0.315, z + j * 0.034],
                [x + 0.082, 0.23, z - 0.062 + j * 0.02],
              ],
              0.009,
              6,
              4,
            );
        }
        line(
          pink,
          [
            [-0.09, 0.24, 0.099],
            [-0.21, 0.177, 0.089],
            [-0.226, 0.051, 0.127],
            [-0.153, 0.046, 0.192],
            [-0.041, 0.021, 0.271],
            [0.104, 0.017, 0.221],
            [0.066, 0.023, 0.13],
          ],
          0.012,
          17,
          5,
        );
      });
    });
  }
  clock();
  finish("Pendulum clock and a view of the hills");
  fridge();
  sink();
  finish("Mint icebox • enamel sink • copper pans");
  breakfast();
  finish("Four chairs • tea and needlework");
}
