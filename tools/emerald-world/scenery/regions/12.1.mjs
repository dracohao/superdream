// Fortree • the wind gallery
export const name = "Fortree City Gym";
export const indoor = true;

// Town stand-ins in local event order. The field supplies graphics and poses.
export const actors = {
  1: 4, // Winona
  2: 2, // Jared
  3: 3, // Flint
  4: 1, // Ashley
  5: 2, // Edwardo
  6: 8, // Gym Guide
  7: 2, // Humberto
  8: 2, // Darius
};

// BPEE Fortree rotating-gate table, in save order. The origin of each
// mechanism is the NW corner of its cell, not the centre of a metatile.
// The bearings stay put. Neither arms nor initial rotations belong here.
export const sockets = [
  [6, 7],
  [9, 15],
  [3, 19],
  [2, 6],
  [9, 12],
  [6, 23],
  [12, 22],
  [6, 3],
].map(([x, z]) => ({ x: x - 0.5, y: 0, z: z - 0.5 }));

export default function fortree({ T, root, map, random }) {
  const { PI, sin, cos, hypot, abs, min, max, floor, exp } = Math;
  const tau = 2 * PI,
    sides = [-1, 1];
  const list = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));
  const lerp = (a, b, t) => a + (b - a) * t;
  const pick = (a) => a[floor(random() * a.length)];
  const ink = 0x182940,
    deep = 0x13384a,
    marine = 0x155467,
    teal = 0x138383;
  const jade = 0x45b59c,
    surf = 0x80e0bf,
    ice = 0xc6f8e6,
    china = 0xfff4d5;
  const bark = 0x542e34,
    cedar = 0x91472c,
    amber = 0xda7831,
    gold = 0xffba4b;
  const straw = 0xffdd87,
    scarlet = 0xdc3537,
    coral = 0xff6741,
    wine = 0x882438;
  const pine = 0x174541,
    forest = 0x23735a,
    moss = 0x69ae44,
    lime = 0xc2d959;
  const iris = 0x545887,
    periwinkle = 0x9899c4;
  const paints = new Map();
  function color(c) {
    if (c.isColor) return c;
    if (!paints.has(c)) paints.set(c, new T.Color(c));
    return paints.get(c);
  }
  const tint = (c, t) => color(c).clone().multiplyScalar(t);
  const mix = (a, b, t) => color(a).clone().lerp(color(b), t);

  // Draw in local XZ, turning the work up for the reliefs. Keep small
  // assemblies together so the compiler can cull them in its 5-tile bins.
  const surface = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.73, side: T.DoubleSide });
  const v = new T.Vector3(),
    n = new T.Vector3(),
    edge = new T.Vector3();
  const up = [0, 1, 0];
  let frame = new T.Matrix4();
  let P = [],
    N = [],
    C = [],
    I = [];
  function at(x, y, z, draw, yaw = 0, pitch = 0, scale = 1) {
    const parent = frame;
    frame = new T.Matrix4().makeRotationFromEuler(new T.Euler(pitch, yaw, 0, "YXZ"));
    frame
      .scale(new T.Vector3(scale, scale, scale))
      .setPosition(x, y, z)
      .premultiply(parent);
    draw();
    frame = parent;
  }
  function point(x, y, z, normal, c) {
    const id = P.length / 3;
    v.set(x, y, z).applyMatrix4(frame).toArray(P, P.length);
    n.fromArray(normal).transformDirection(frame).toArray(N, N.length);
    color(c).toArray(C, C.length);
    return id;
  }
  function finish(label) {
    if (!I.length) return;
    const g = new T.BufferGeometry();
    for (const [k, values] of [
      ["position", P],
      ["normal", N],
      ["color", C],
    ])
      g.setAttribute(k, new T.Float32BufferAttribute(values, 3));
    g.setIndex(I);
    const mesh = new T.Mesh(g, surface);
    mesh.name = label;
    mesh.castShadow = mesh.receiveShadow = true;
    root.add(mesh);
    P = [];
    N = [];
    C = [];
    I = [];
  }
  function face(pts, c) {
    const [a, b, d] = pts;
    v.fromArray(a);
    const normal = n.fromArray(b).sub(v).cross(edge.fromArray(d).sub(v)).toArray();
    const start = P.length / 3;
    pts.forEach((p, i) => {
      point(...p, normal, Array.isArray(c) ? c[i] : c);
      if (i > 1) I.push(start, start + i - 1, start + i);
    });
  }
  function fill(outline, y, c) {
    const start = P.length / 3;
    // Triangulate horizontal silhouettes at archive precision. Otherwise
    // long, nearly collinear edges can flip across a concave cut on packing.
    const level = frame.elements[1] === 0 && frame.elements[9] === 0;
    const shape = outline.map(([x, z], i) => {
      const p = point(x, y, z, up, Array.isArray(c) ? c[i] : c) * 3;
      if (level) return new T.Vector2(Math.round(P[p] * 768), Math.round(P[p + 2] * 768));
      return new T.Vector2(x, z);
    });
    for (const [a, b, d] of T.ShapeUtils.triangulateShape(shape, [])) I.push(start + a, start + d, start + b);
  }
  const circle = (count) => list(count, (i) => [0, 0, cos((i * tau) / count), sin((i * tau) / count)]);
  function corners(x, z, w, d, r, steps = 3) {
    return list(4 * (steps + 1), (i) => {
      const j = floor(i / (steps + 1)),
        a = ((j + (i % (steps + 1)) / steps) * PI) / 2;
      return [
        x + (j === 1 || j === 2 ? -1 : 1) * (w / 2 - r),
        z + (j < 2 ? 1 : -1) * (d / 2 - r),
        cos(a),
        sin(a),
      ];
    });
  }
  const offset = (loop, r) => loop.map(([x, z, dx, dz]) => [x + r * dx, z + r * dz]);
  // A profile section can run up, over a rolled lip, then back down into
  // a recess. Split normals across creases, share them around each bend.
  function profile(loop, rows, lid) {
    for (let j = 1; j < rows.length; j++) {
      const [y, r] = rows[j - 1],
        [Y, R, low, high = low] = rows[j];
      const start = P.length / 3;
      loop.forEach(([x, z, dx, dz], i) => {
        const normal = [(Y - y) * dx, r - R, (Y - y) * dz];
        const a = point(x + r * dx, y, z + r * dz, normal, low);
        point(x + R * dx, Y, z + R * dz, normal, high);
        const b = start + ((i + 1) % loop.length) * 2;
        I.push(a, a + 1, b + 1, a, b + 1, b);
      });
    }
    if (lid != null) fill(offset(loop, rows.at(-1)[1]), rows.at(-1)[0], lid);
  }
  const lathe = (rows, lid, k = 16) => profile(circle(k), rows, lid);
  function bevel(x, y, z, w, h, d, r, c, k = 2) {
    const b = min(r * 0.52, h * 0.35, 0.056);
    profile(
      corners(x, z, w, d, r, k),
      [
        [y, r],
        [y + h - b, r, tint(c, 0.56), c],
        [y + h, r - b, tint(c, 1.19)],
      ],
      c,
    );
  }
  function disk(x, z, y, r, c, k = 12) {
    const center = point(x, y, z, up, c);
    for (let i = 0; i < k; i++) {
      const t = (i * tau) / k;
      point(x + r * cos(t), y, z + r * sin(t), up, c);
      I.push(center, center + 1 + ((i + 1) % k), center + 1 + i);
    }
  }
  function arc(x, z, y, r, w, c, a = 0, b = tau, k = 32) {
    for (let j = 0; j <= k; j++) {
      const t = lerp(a, b, j / k),
        dx = cos(t),
        dz = sin(t);
      const i = point(x + r * dx, y, z + r * dz, up, c);
      point(x + (r + w) * dx, y, z + (r + w) * dz, up, c);
      if (j) I.push(i - 2, i, i + 1, i - 2, i + 1, i - 1);
    }
  }
  // Tapered marquetry and engraved wind lines.
  function ribbon(pts, y, width, c) {
    pts.forEach(([x, z, s = 1], j) => {
      const a = pts[max(0, j - 1)],
        b = pts[min(j + 1, pts.length - 1)];
      const dx = b[0] - a[0],
        dz = b[1] - a[1],
        h = (s * width * 0.5) / hypot(dx, dz);
      const i = point(x - dz * h, y, z + dx * h, up, c);
      point(x + dz * h, y, z - dx * h, up, c);
      if (j) I.push(i - 2, i, i + 1, i - 2, i + 1, i - 1);
    });
  }
  function pipe(pts, radius, c, steps = pts.length * 2, k = 6) {
    const curve = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p)));
    const g = new T.TubeGeometry(curve, steps, radius, k);
    const { position: p, normal: a } = g.attributes,
      base = P.length / 3;
    for (let i = 0; i < p.count; i++)
      point(p.getX(i), p.getY(i), p.getZ(i), [a.getX(i), a.getY(i), a.getZ(i)], c);
    for (const i of g.index.array) I.push(base + i);
  }
  function swell(x, y, z, w, h, d, low, high, k = 8, rows = 4) {
    const start = P.length / 3;
    for (let i = 0; i <= rows; i++) {
      const a = PI * (i / rows - 0.5),
        c = mix(low, high, (sin(a) + 1) ** 2 * 0.25);
      const count = i === 0 || i === rows ? 1 : k;
      for (let j = 0; j < count; j++) {
        const u = cos(a) * cos((j * tau) / k),
          v = cos(a) * sin((j * tau) / k);
        const q = point(x + w * u, y + h * sin(a), z + d * v, [u / w, sin(a) / h, v / d], c);
        const next = j + 1 === k ? q - k + 1 : q + 1;
        if (i === 1) I.push(start, q, next);
        if (i > 1 && i < rows) I.push(q - k, q, next, q - k, next, next - k);
        if (i === rows) for (let l = 0; l < k; l++) I.push(q - k + l, q, q - k + ((l + 1) % k));
      }
    }
  }

  // The gold-lit ash boards run across the direction of travel. Sample
  // the shadows at the board edges as well as down the grain.
  const { width, height, solid, tile } = map;
  const ledge = (x, z) => tile(x, z) === 0x20c || tile(x, z) === 0x20d;
  function wash(x, z) {
    let dist = 2;
    for (let j = Math.round(z) - 1; j <= Math.round(z) + 1; j++)
      for (let i = Math.round(x) - 1; i <= Math.round(x) + 1; i++)
        if (solid(i, j)) dist = min(dist, hypot(max(0, abs(i - x) - 0.5), max(0, abs(j - z) - 0.5)));
    const sun = sin(1.7 * z - 0.85 * x + 0.35 * sin(x + z * 0.4));
    return (0.97 + 0.096 * sun + 0.07 * cos(0.7 * x + 1.05 * z)) * (1 - 0.49 * exp(-4.7 * dist));
  }
  const wood = [0xe4aa65, 0xeab673, 0xe5ab69, 0xf0bd7b, 0xe4ad72, 0xe5b275];
  function board(x, end, z, back) {
    const c = pick(wood),
      count = Math.ceil((end - x) * 3.7);
    const t = z + 0.008,
      b = back - 0.007;
    for (let i = 0; i <= count; i++) {
      const u = lerp(x, end, i / count),
        s = 0.97 + 0.065 * random();
      const q = point(u, 0, t, up, tint(c, s * wash(u, t)));
      point(u, 0, b, up, tint(c, s * wash(u, b)));
      if (i) I.push(q - 2, q - 1, q, q, q - 1, q + 1);
    }
    const a = tint(c, 0.99 * wash(x, b)),
      d = tint(c, 0.99 * wash(end, b));
    face(
      [
        [x, 0, b],
        [x, -0.018, back],
        [end, -0.018, back],
        [end, 0, b],
      ],
      [a, tint(a, 0.61), tint(d, 0.61), d],
    );
    for (let j = 0; j < 3; j++) {
      const u = x + (end - x) * (0.07 + random() * 0.53);
      const w = (end - u) * (0.38 + 0.56 * random()),
        v = lerp(t, b, 0.15 + 0.7 * random());
      const dye = tint(c, wash(u + w * 0.5, v) * (j ? 0.82 : 1.17));
      const size = 0.013 + 0.018 * random();
      if (w > 0.14)
        ribbon(
          list(5, (i) => [u + (w * i) / 4, v + 0.016 * sin(i * 1.55 + z), i === 0 || i === 4 ? 0.24 : 1]),
          0.002 + j * 0.0015,
          size,
          dye,
        );
    }
  }
  const parquet = new Map();
  for (let z = -0.5; z < height - 0.5;) {
    const back = min(z + 0.33 + 0.11 * random(), height - 0.5);
    for (let x = -0.5; x < width - 0.5;) {
      const end = min(x + (x < 0 ? 0.8 : 2.1) + 1.9 * random(), width - 0.5);
      const key = floor((x + end + 1) / 10) + 4 * floor((z + back + 1) / 10);
      if (!parquet.has(key)) parquet.set(key, [[], [], [], []]);
      [P, N, C, I] = parquet.get(key);
      if (end - x > 0.04 && back - z > 0.04) board(x + 0.005, end - 0.005, z, back);
      x = end;
    }
    z = back;
  }
  for (const arrays of parquet.values()) {
    [P, N, C, I] = arrays;
    finish("Ash • sun-washed staves");
  }
  bevel(9.5, -0.48, 12, 20, 0.45, 25, 0.3, 0x864732);
  finish("Recessed cedar subfloor");

  for (const [id, p] of sockets.entries()) {
    at(
      p.x,
      p.y,
      p.z,
      () => {
        disk(0, 0, 0.008, 0.355, bark, 24);
        arc(0, 0, 0.011, 0.31, 0.022, gold);
        lathe(
          [
            [0.011, 0.284],
            [0.03, 0.26, cedar],
            [0.043, 0.236, gold],
            [0.043, 0.169, straw],
            [0.016, 0.144, amber],
            [0.016, 0.104, marine],
            [0.009, 0.085, deep],
          ],
          ink,
          24,
        );
        for (let i = 0; i < 8; i++) {
          const t = (i * PI) / 4;
          disk(0.203 * cos(t), 0.203 * sin(t), 0.046, 0.021, cedar, 6);
        }
        for (let i = 0; i < 4; i++)
          arc(0, 0, 0.019, 0.112, 0.021, ice, (i * PI) / 2 + 0.24, (i * PI) / 2 + 1.32, 5);
      },
      0,
      0,
      0.77,
    );
    finish("Gate bearing " + (id + 1));
  }

  // Each blade is a twisted scoop with a raised leading edge, a brass
  // shoe and a clipped outer corner. The gaps look through to the sky well.
  function turbine(radius, large = false) {
    const k = large ? 48 : 24,
      blades = large ? 11 : 8;
    at(
      0,
      0,
      0,
      () => {
        lathe(
          [
            [-0.19, 1.04],
            [-0.1, 1.07, bark, cedar],
            [0.03, 1.04, amber],
            [0.081, 0.975, straw],
            [0.081, 0.936, marine],
            [0.089, 0.906, gold],
            [0.046, 0.86, straw],
            [-0.12, 0.844, teal, deep],
          ],
          deep,
          k,
        );
        const start = P.length / 3;
        point(0, -0.114, 0, up, deep);
        for (let i = 0; i < k; i++) {
          const t = (i * tau) / k;
          point(
            0.851 * cos(t),
            -0.114,
            0.851 * sin(t),
            up,
            large ? mix(surf, 0x6acbf3, 0.5 - 0.5 * sin(t)) : teal,
          );
          I.push(start, start + 1 + ((i + 1) % k), start + 1 + i);
        }
        for (let j = 0; j < blades; j++) {
          const angle = (j * tau) / blades;
          const section = (r, t, h) => [r * cos(t + angle), h, r * sin(t + angle)];
          // Splayed tip and asymmetric root, in polar coordinates.
          const blade = [
            [0.2, -0.16, 0.078, 0.17],
            [0.37, -0.109, 0.135, 0.265],
            [0.55, 0.008, 0.147, 0.338],
            [0.666, 0.113, 0.125, 0.365],
            [0.736, 0.202, 0.11, 0.35],
            [0.811, 0.316, 0.079, 0.307],
          ].map(([r, t, h, w], i) => {
            const a = (w * 10) / blades;
            return [
              section(r, t, h),
              section(r, t + 0.26 * a, h + 0.032),
              section(r - (i === 5 ? 0.045 : 0), t + a, h - (i === 0 ? 0.03 : 0.098)),
            ];
          });
          const enamel = large ? [marine, teal, jade, surf, ice] : [deep, marine, teal, jade, surf];
          const lip = large ? [amber, straw, china, ice, china] : [jade, surf, ice, china, ice];
          const lower = (p) => [p[0], p[1] - 0.038, p[2]];
          for (let i = 1; i < blade.length; i++) {
            const [a, b, d] = blade[i - 1],
              [A, B, D] = blade[i];
            const cap = i === blade.length - 1;
            // A folded brass binding wraps the clipped end of the scoop.
            face([a, b, B, A], cap ? [gold, amber, straw, china] : [lip[i - 1], lip[i - 1], lip[i], lip[i]]);
            face(
              [b, d, D, B],
              cap
                ? [amber, cedar, gold, straw]
                : [enamel[i - 1], deep, mix(marine, enamel[i], 0.46), enamel[i]],
            );
            face([a, A, lower(A), lower(a)], cap ? amber : marine);
            if (cap) {
              face([A, B, lower(B), lower(A)], amber);
              face([B, D, lower(D), lower(B)], cedar);
            }
          }
          if (large) {
            const t = angle + 0.19;
            disk(0.955 * cos(t), 0.955 * sin(t), 0.094, 0.029, straw, 8);
          }
        }
        lathe(
          [
            [0.025, 0.286],
            [0.134, 0.257, deep, marine],
            [0.158, 0.23, gold],
            [0.172, 0.181, straw],
            [0.209, 0.156, amber],
            [0.24, 0.112, gold, straw],
          ],
          china,
          k / 2,
        );
        if (large) {
          lathe(
            [
              [0.233, 0.13],
              [0.251, 0.124, marine],
              [0.257, 0.095, deep],
            ],
            teal,
            12,
          );
          swell(0, 0.252, 0, 0.087, 0.063, 0.087, wine, coral, 12);
        }
      },
      0,
      0,
      radius,
    );
  }

  // A paired flight feather has a convex bright vane, a darker underside
  // and a fine cut in the trailing edge, with the quill picked out in gold.
  function feather(s, x, y, z, length, lift, width, curl, low, high, cut) {
    const rows = [0.0, 0.22, 0.46, 0.66, 0.69, 0.83, 1].map((t) => {
      const w = width * (0.17 + 0.91 * sin(PI * t ** 0.8)) * (t === 1 ? 0.39 : 1);
      const u = s * (x + length * t),
        a = z - lift * t + curl * sin(t * PI);
      const h = y + 0.092 * sin(t * PI) + 0.07 * t;
      return [
        [u, h, a - w],
        [u, h + w * 0.5, a],
        [u, h - 0.04, a + w * (cut && t === 0.66 ? 0.39 : 0.83)],
        mix(low, high, min(1, t * 1.52)),
      ];
    });
    const panel = (points, colors) => {
      if (s < 0) {
        points.reverse();
        colors.reverse();
      }
      face(points, colors);
    };
    for (let j = 1; j < rows.length; j++) {
      const [a, b, d, c] = rows[j - 1],
        [A, B, D, C] = rows[j];
      panel([a, b, B, A], [c, tint(c, 1.14), tint(C, 1.14), C]);
      panel([b, d, D, B], [c, tint(c, 0.58), tint(C, 0.58), C]);
      panel([d, [d[0], d[1] - 0.06, d[2]], [D[0], D[1] - 0.06, D[2]], D], [amber, cedar, amber, gold]);
    }
    if (cut)
      pipe(
        rows.slice(0, 6).map((q) => q[1]),
        0.012,
        straw,
        6,
        5,
      );
  }
  function wings() {
    for (const s of sides) {
      for (let j = 0; j < 5; j++) {
        feather(
          s,
          0.54,
          0.015 + j * 0.036,
          0.33 + j * 0.064,
          2.72 - j * 0.269,
          1.97 - 0.427 * j,
          0.211 - 0.012 * j,
          0.33 - j * 0.032,
          j % 2 ? teal : marine,
          j < 3 ? china : ice,
          true,
        );
      }
      for (let j = 0; j < 3; j++)
        feather(
          s,
          0.53,
          0.21 + 0.045 * j,
          0.3 + 0.047 * j,
          1.59 - 0.233 * j,
          0.96 - 0.34 * j,
          0.18,
          0.18,
          marine,
          j === 0 ? straw : surf,
          false,
        );
      pipe(
        [
          [s * 0.77, 0.297, 0.419],
          [s * 1.28, 0.369, 0.105],
          [s * 1.94, 0.32, -0.5],
          [s * 2.56, 0.23, -0.91],
          [s * 3.19, 0.134, -1.52],
        ],
        0.043,
        gold,
        14,
      );
      at(s * 0.866, 0.206, 0.395, () => {
        lathe(
          [
            [0, 0.191],
            [0.129, 0.214, cedar],
            [0.168, 0.18, straw],
            [0.168, 0.127, gold],
            [0.192, 0.112, deep],
          ],
          teal,
          16,
        );
        swell(0, 0.186, 0, 0.107, 0.089, 0.107, marine, surf, 12);
      });
    }
  }

  // Fold the two halves away from the midrib. Tufts lean with the air
  // current, with chartreuse sunward tips and cool blue-green interiors.
  function leaf(x, y, z, angle, length, rise, width, bend, low, high) {
    const dx = cos(angle),
      dz = sin(angle);
    for (let j = 0; j <= 3; j++) {
      const t = j / 3,
        f = sin(PI * t),
        w = width * (0.17 + f);
      const u = length * t,
        a = x + u * dx,
        b = z + u * dz;
      const h = y + rise * t + bend * f,
        slope = (rise + bend * PI * cos(t * PI)) / length;
      const c = mix(low, high, t);
      const normal = (k) => [-slope * dx - k * dz, 1, -slope * dz + k * dx];
      if (j === 3) {
        const p = point(a, h, b, normal(0), c);
        I.push(p - 3, p - 2, p, p - 2, p - 1, p);
      } else {
        const p = point(a + dz * w, h, b - dx * w, normal(-0.65), tint(c, 0.69));
        point(a, h + w * 0.46, b, normal(0), c);
        point(a - dz * w, h, b + dx * w, normal(0.65), tint(c, 0.82));
        if (j) I.push(p - 3, p - 2, p, p - 2, p + 1, p, p - 2, p - 1, p + 1, p - 1, p + 2, p + 1);
      }
    }
  }
  function bloom(x, y, z, r) {
    for (let i = 0; i < 5; i++) {
      const t = (i * tau) / 5;
      const p = (l, w, h) => [
        x + r * (l * cos(t) - w * sin(t)),
        y + r * h,
        z + r * (l * sin(t) + w * cos(t)),
      ];
      face(
        [p(0, 0, 0), p(0.63, 0.37, 0.22), p(1, 0, 0.42), p(0.63, -0.37, 0.22)],
        [wine, scarlet, straw, coral],
      );
    }
    swell(x, y + 0.024, z, r * 0.32, r * 0.28, r * 0.32, gold, china, 5, 2);
  }
  function spray(x, y, z, size, flowers = false) {
    const turn = random() * tau,
      hue = pick([lime, 0xbeec61, 0x80df62, surf]);
    for (let i = 0; i < 8; i++) {
      const u = i / 8;
      const len = size * (0.79 - 0.44 * u + 0.21 * random());
      leaf(
        x,
        y,
        z,
        turn + i * 2.4,
        len,
        size * (0.18 + 0.77 * u + 0.18 * random()),
        size * 0.18,
        size * (0.26 + 0.16 * random()),
        forest,
        i < 4 ? mix(moss, hue, 0.32) : mix(hue, ice, 0.19),
      );
    }
    if (flowers) {
      bloom(x + 0.11 * size, y + 0.94 * size, z, size * 0.31);
      bloom(x - 0.25 * size, y + 0.84 * size, z + 0.14 * size, size * 0.23);
    }
  }

  // Follow the exposed edges of the actual collision islands. Keep the
  // narrow bamboo barriers independent of the broad planted parapets.
  const flutes = new Set([0x229, 0x233, 0x238, 0x23a, 0x23b]);
  function bed(x, z) {
    if (
      x <= 0 ||
      x >= width - 1 ||
      z <= 0 ||
      z >= height - 1 ||
      !solid(x, z) ||
      ledge(x, z) ||
      tile(x, z) === 0x22f
    )
      return 0;
    return flutes.has(tile(x, z)) ? 2 : 1;
  }
  function boundary(kind) {
    const dirs = [
        [1, 0],
        [0, 1],
        [-1, 0],
        [0, -1],
      ],
      edges = new Map();
    const key = (x, z, d) => ((width + 1) * z + x) * 4 + d;
    for (let z = 1; z < height - 1; z++)
      for (let x = 1; x < width - 1; x++) {
        if (bed(x, z) !== kind) continue;
        dirs.forEach(([dx, dz], d) => {
          if (bed(x + dz, z - dx) === kind) return;
          const i = x + (d === 1 || d === 2 ? 1 : 0),
            j = z + (d >= 2 ? 1 : 0);
          edges.set(key(i, j, d), [i, j, d]);
        });
      }
    while (edges.size) {
      const first = edges.keys().next().value;
      let k = first;
      const loop = [];
      do {
        const [x, z, d] = edges.get(k),
          [dx, dz] = dirs[d];
        const i = x + dx,
          j = z + dz;
        const next = [1, 0, 3].map((turn) => (d + turn) % 4).find((a) => edges.has(key(i, j, a)));
        // The last axle sits against the middle of a straight run.
        if (i === 6 && j === 3 && d === 3 && kind === 1) {
          for (let l = -4; l <= 4; l++) {
            const t = (l * PI) / 4;
            loop.push([5.5 + 0.153 * (1 + cos(t)), 2.5 - 0.132 * l, -1, 0.58 * sin(t)]);
          }
        }
        if (next !== d) {
          const turn = next === (d + 1) % 4 ? 1 : -1;
          const radius = turn > 0 ? 0.435 : -0.14;
          const [u, v] = dirs[next];
          const cx = i - 0.5 - radius * (dz + v),
            cz = j - 0.5 + radius * (dx + u);
          for (let l = 0; l <= 4; l++) {
            const t = ((d - 1 + (turn * l) / 4) * PI) / 2;
            loop.push([cx + radius * cos(t), cz + radius * sin(t), cos(t), sin(t)]);
          }
        }
        if (k !== first) edges.delete(k);
        k = key(i, j, next);
      } while (k !== first);
      edges.delete(first);
      const h = kind === 2 ? 0.28 : 0.46;
      profile(
        loop,
        [
          [0.007, -0.027],
          [0.007, -0.064, bark],
          [0.009, -0.08, straw],
          [0.009, -0.124, cedar],
          [0.068, -0.139, ink],
          [0.112, -0.107, amber],
          [h - 0.086, -0.119, deep, teal],
          [h - 0.07, -0.103, marine],
          [h - 0.035, -0.088, gold],
          [h, -0.116, straw],
          [h, -0.182, kind === 2 ? amber : jade],
          [h - 0.07, -0.201, deep],
        ],
        pine,
      );
      finish(kind === 1 ? "Verdigris • rounded planter" : "Bamboo • ferrule bed");
    }
  }
  boundary(1);
  boundary(2);

  // Low, hollow pipe stops pick out the slim barriers. Recess the rim
  // of each outside pipe from the tile edge for the passing gate blades.
  function flute(x, z, h) {
    at(x, 0, z, () => {
      lathe(
        [
          [0.21, 0.164],
          [h - 0.14, 0.15, 0x396b48, 0xb1cb52],
          [h - 0.114, 0.168, forest],
          [h - 0.085, 0.166, straw],
          [h - 0.066, 0.148, amber],
          [h - 0.021, 0.147, 0xb4ca58],
          [h, 0.124, straw],
          [h, 0.093, china],
          [h - 0.093, 0.09, cedar, deep],
        ],
        ink,
        10,
      );
    });
  }
  const wells = [
    // x, z, rotor radius, lip height
    [3.33, 11.97, 1.39, 0.88],
    [11.5, 9.68, 0.708, 0.85],
    [11, 14.28, 1.065, 0.98],
    [11, 19.14, 1.016, 0.91],
    [8.82, 5.46, 0.646, 0.89],
    [7.87, 2.05, 0.818, 0.87],
  ];
  function ventilator(x, z, r, h) {
    at(x, h, z, () => {
      lathe(
        [
          [0.28 - h, r * 0.86],
          [-0.35, r * 0.93, deep, teal],
          [-0.29, r * 1.03, amber],
          [-0.18 * r, r * 1.05, marine, jade],
        ],
        deep,
        24,
      );
      turbine(r, r > 1);
    });
    finish("Air well • pitched brass impeller");
  }
  for (const p of wells) ventilator(...p);
  function hedge(x, z) {
    const front = !solid(x, z - 1);
    const room = (u, v) => min(...wells.map(([a, b, r]) => hypot(u - a, v - b) - r));
    const gap = room(x, z);
    if (gap < -0.39) return;
    const first = P.length;
    const bush = pick([moss, 0x77b840, 0x49b66c, 0x319667, 0x40874a]);
    const h = (front ? 0.18 : 0.23) * (0.78 + random() * 0.54) * (gap < 0.68 ? 0.78 : 1);
    const base = 0.44 + random() * 0.055;
    const left = bed(x - 1, z) === 1,
      right = bed(x + 1, z) === 1;
    const back = bed(x, z - 1) === 1,
      near = bed(x, z + 1) === 1;
    const a = left ? 0.72 : x === 6 && (z === 2 || z === 3) ? 0.176 : 0.386;
    const b = right ? 0.72 : 0.386;
    const c = back ? 0.72 : 0.386,
      d = near ? 0.72 : 0.386;
    swell(x + (b - a) / 2, base, z + (d - c) / 2, (a + b) * 0.5, h, (c + d) * 0.5, pine, bush, 8, 4);
    for (let i = 0; i < 4; i++) {
      const u = x + lerp(0.21 - a, b - 0.21, random()),
        v = z + lerp(0.21 - c, d - 0.21, random());
      const r = 0.165 + 0.13 * random();
      swell(
        u,
        base + h * (0.24 + random() * 0.48),
        v,
        r,
        r * 0.76,
        r * 0.92,
        forest,
        i === 0 ? mix(bush, lime, 0.62) : bush,
        7,
        3,
      );
    }
    // Keep a ring of short foliage at the bell mouths, tall fronds outside.
    if (gap > 0.23) {
      const u = x + lerp(0.34 - a, b - 0.34, random()),
        v = z + lerp(0.34 - c, d - 0.34, random());
      const size = (front ? 0.31 : 0.37) + random() * 0.159;
      spray(u, base + h * 0.71, v, min(size, 0.18 + max(0, room(u, v)) * 0.44), random() < 0.29);
    }
    if ((near || right) && gap > 0.34) {
      const u = x + (right ? 0.49 : 0),
        v = z + (right ? 0 : 0.49);
      spray(u, 0.55, v, min(0.29 + 0.11 * random(), 0.21 + max(0, room(u, v)) * 0.42), random() < 0.22);
    }
    // Ease only the upper canopy under the recessed air-well bowls.
    // Keep the stems and the original planting sequence in place.
    if (gap >= 1.35) return;
    for (let i = first; i < P.length; i += 3) {
      const y = P[i + 1];
      if (y <= 0.55) continue;
      for (const [u, v, r, h] of wells) {
        const reach = hypot(P[i] - u, P[i + 2] - v) - r;
        if (reach >= 0.36) continue;
        const limit = h - 0.114 * r - 0.03 - 0.55;
        const t = max(0, reach / 0.36);
        P[i + 1] = lerp(0.55 + limit * (1 - exp((0.55 - y) / limit)), y, t * t * (3 - 2 * t));
      }
    }
  }
  for (let z = 1; z < height - 1; z++) {
    for (let x = 1; x < width - 1; x++) {
      if (bed(x, z) === 2) {
        const sign = random() < 0.5 ? -1 : 1;
        flute(x - 0.162 * sign, z - 0.1, 0.5 + 0.22 * random());
        flute(x + 0.16 * sign, z - 0.156, 0.59 + 0.26 * random());
        flute(x + 0.098 * sign, z + 0.17, 0.44 + 0.15 * random());
        spray(x - 0.165 * sign, 0.272, z + 0.21, 0.28, random() < 0.25);
      } else if (bed(x, z) === 1) {
        if (z <= 3 && (x === 13 || x === 17)) continue; // leader's piers
        hedge(x, z);
      }
      if (x % 5 === 4) finish("Bamboo and canopy");
    }
    finish("Bamboo and canopy");
  }

  // Plated, folded wings repeat on the leader's carpet, the threshold
  // and the two gym statues. All three use the same feather silhouette.
  function badge(x, z, y, scale, c, tip) {
    at(
      x,
      y,
      z,
      () => {
        for (const s of sides) {
          for (let i = 0; i < 3; i++) {
            const u = 0.19 + 0.079 * i,
              v = 0.02 + 0.12 * i;
            const l = 0.99 - 0.154 * i,
              h = -0.56 + 0.26 * i;
            fill(
              [
                [s * u, v],
                [s * u, v - 0.129],
                [s * (l - 0.19), h + 0.057],
                [s * l, h],
                [s * (l - 0.076), h + 0.173],
                [s * (l - 0.215), h + 0.24],
              ],
              0.009 * (2 - i),
              i ? c : tip,
            );
          }
        }
        fill(
          [
            [-0.171, -0.11],
            [0, -0.32],
            [0.171, -0.11],
            [0, 0.42],
          ],
          0.012,
          tip,
        );
        fill(
          [
            [-0.081, -0.114],
            [0, -0.216],
            [0.081, -0.114],
            [0, 0.109],
          ],
          0.022,
          c,
        );
      },
      0,
      0,
      scale,
    );
  }
  function chevron(x, z, y, w, c) {
    fill(
      [
        [x - w, z - 0.12],
        [x, z + 0.017],
        [x + w, z - 0.12],
        [x + w * 0.84, z + 0.017],
        [x, z + 0.18],
        [x - w * 0.84, z + 0.017],
      ],
      y,
      c,
    );
  }
  function statue(x, z) {
    at(x, 0, z, () => {
      disk(0, 0, 0.007, 0.486, bark, 20);
      lathe(
        [
          [0.009, 0.464],
          [0.07, 0.428, cedar],
          [0.105, 0.416, straw],
          [0.146, 0.374, gold],
          [0.169, 0.376, deep],
          [0.199, 0.342, marine],
        ],
        teal,
        12,
      );
      bevel(0, 0.173, 0, 0.59, 0.52, 0.554, 0.099, deep);
      bevel(0, 0.228, 0, 0.543, 0.426, 0.586, 0.085, teal);
      for (const s of sides) {
        pipe(
          [
            [s * 0.238, 0.188, 0.2],
            [s * 0.242, 0.49, 0.186],
            [s * 0.241, 0.652, 0.216],
          ],
          0.034,
          gold,
          4,
        );
      }
      // Raised nameplate, readable from the south interaction tile.
      at(
        0,
        0.432,
        0.301,
        () => {
          bevel(0, 0, 0, 0.427, 0.032, 0.318, 0.045, gold);
          bevel(0, 0.032, 0, 0.372, 0.016, 0.267, 0.033, ink);
          badge(0, -0.042, 0.054, 0.125, gold, china);
          for (let j = 0; j < 2; j++)
            ribbon(
              [
                [-0.114 + j * 0.025, 0.043 + j * 0.036],
                [0.114 - j * 0.025, 0.043 + j * 0.036],
              ],
              0.054,
              0.016,
              straw,
            );
        },
        0,
        1.31,
      );
      lathe(
        [
          [0.62, 0.317],
          [0.683, 0.393, amber, gold],
          [0.716, 0.402, straw],
          [0.764, 0.322, teal],
          [0.818, 0.239, marine],
          [0.858, 0.233, gold],
        ],
        deep,
        16,
      );
      at(
        0,
        0.867,
        -0.105,
        () => {
          for (const s of sides)
            for (let j = 0; j < 3; j++)
              feather(
                s,
                0.106,
                0.021 * j,
                0.12,
                0.361 - 0.034 * j,
                0.638 - j * 0.169,
                0.067,
                0.128,
                amber,
                j === 0 ? china : straw,
                false,
              );
        },
        0,
        1.37,
      );
      const y = 1.103,
        r = 0.273;
      const bands = list(15, (i) => {
        const t = (i - 7) * 0.198;
        const c = i < 7 ? china : i < 9 ? ink : i < 13 ? scarlet : coral;
        return [y + r * sin(t), r * cos(t), c];
      });
      bands[6][0] = y - 0.029;
      bands[8][0] = y + 0.029;
      lathe(bands, coral, 20);
      at(
        0,
        y,
        0.261,
        () => {
          lathe(
            [
              [0, 0.092],
              [0.038, 0.09, ink],
              [0.046, 0.063, ink],
              [0.061, 0.049, china],
            ],
            ice,
          );
          disk(-0.014, -0.013, 0.064, 0.024, china);
        },
        0,
        PI / 2,
      );
      swell(0.106, 1.254, 0.194, 0.049, 0.025, 0.027, straw, china, 8, 3);
    });
    finish(x < 15 ? "Left gym statue" : "Right gym statue");
  }
  for (const { x, z } of map.signs) statue(x, z);
  const door = (map.warps[0].x + map.warps[1].x) * 0.5;
  const exitZ = map.warps[0].z;
  at(door, 0, exitZ, () => {
    const rug = corners(0, -0.93, 1.896, 2.836, 0.223, 5);
    profile(
      rug,
      [
        [0.007, 0.223],
        [0.011, 0.195, cedar],
        [0.011, 0.165, straw],
        [0.012, 0.106, wine],
        [0.012, 0.084, gold],
        [0.012, 0.04, coral],
      ],
      scarlet,
    );
    for (const s of sides) {
      ribbon(
        [
          [s * 0.714, -2.036],
          [s * 0.714, 0.376],
        ],
        0.017,
        0.034,
        straw,
      );
      for (let i = 0; i < 9; i++) {
        const z = -2.073 + 0.278 * i;
        fill(
          [
            [s * 0.767, z],
            [s * 0.813, z - 0.07],
            [s * 0.858, z],
            [s * 0.813, z + 0.07],
          ],
          0.018,
          gold,
        );
      }
    }
    badge(0, -1.294, 0.017, 0.62, wine, china);
    chevron(0, -0.393, 0.02, 0.448, straw);
    chevron(0, -0.163, 0.02, 0.448, china);
    bevel(0, -0.12, 0.478, 1.975, 0.149, 0.116, 0.046, gold);
    bevel(0, -0.143, 0.554, 1.92, 0.109, 0.085, 0.039, cedar);
  });
  finish("Double threshold • Fortree City");

  // Three sections of woven runner terminate at the southbound jumps.
  // Keep the whole five-tile span low, with a clear takeoff and landing.
  function gust(x, z, y, scale, s, c) {
    const stroke = [
      [-1.24, 0.12, 0.06],
      [-0.86, 0.13, 0.52],
      [-0.48, 0.075, 0.87],
      [-0.09, -0.085, 1],
      [0.232, -0.277, 1],
      [0.448, -0.357, 0.97],
    ];
    for (let i = 0; i <= 14; i++) {
      const t = i / 14,
        r = 0.32 - 0.25 * t,
        a = -1.72 + t * PI * 1.86;
      stroke.push([0.586 + r * cos(a), -0.049 + r * sin(a), 0.91 - 0.84 * t]);
    }
    ribbon(
      stroke.map(([u, v, w]) => [x + s * u * scale, z + v * scale, w]),
      y,
      0.072 * scale,
      c,
    );
  }
  function quill(x, z, s, scale, angle) {
    at(
      x,
      0.019,
      z,
      () => {
        const shaft = (t) => [s * (0.7 * t + 0.17 * sin(PI * t) - 0.326), 0.66 - 1.35 * t];
        for (const sign of sides) {
          const vane = [];
          for (let i = 0; i <= 20; i++) {
            const t = 0.17 + (0.82 * i) / 20,
              [u, v] = shaft(t);
            const split = i === (sign > 0 ? 8 : 5) || i === 14;
            const w = (split ? 0.094 : 0.235) * sin((PI * (t - 0.159)) / 0.85);
            vane.push([u + s * sign * w, v + sign * w * 0.51 - w * 0.8]);
          }
          const rib = list(10, (i) => shaft(0.99 - i * 0.091));
          fill([...vane, ...rib], 0, sign > 0 ? jade : surf);
        }
        ribbon(
          list(17, (i) => [...shaft(i / 16), 1 - i * 0.048]),
          0.006,
          0.041,
          straw,
        );
      },
      angle,
      0,
      scale,
    );
  }
  function cascade(z, end, index) {
    const left = 13.16,
      right = 16.84;
    const rug = corners(15, (end + z) / 2, right - left, end - z, 0.393, 5);
    profile(
      rug,
      [
        [0.007, 0.39],
        [0.007, 0.347, marine],
        [0.009, 0.313, gold],
        [0.011, 0.207, teal],
        [0.011, 0.18, surf],
        [0.011, 0.143, marine],
      ],
      0x258d8a,
    );
    const mid = (z + end) / 2,
      r = (end - z) / 2;
    for (const s of sides) {
      for (let j = 0; j < 3; j++) {
        ribbon(
          list(18, (i) => {
            const t = i / 17;
            return [
              15 + s * (1.29 - 0.164 * j - 0.287 * sin(t * tau - 0.68)),
              mid + (r - 0.192) * cos(PI * t),
              0.062 + sin(PI * t),
            ];
          }),
          0.014 + j * 0.002,
          0.05 - j * 0.009,
          j === 0 ? jade : 0x47ada0,
        );
      }
      for (let i = 0; i < 7; i++) {
        const x = 15 + s * 1.692,
          v = mid + ((i - 3) * (end - z - 0.92)) / 6;
        fill(
          [
            [x - 0.034, v],
            [x, v - 0.085],
            [x + 0.034, v],
            [x, v + 0.085],
          ],
          0.017,
          straw,
        );
      }
    }
    // Three, two, one. Each draft carries fewer feathers as the
    // returning trainer approaches the lobby.
    const s = index === 1 ? -1 : 1;
    quill(15, mid - 0.28, s, 0.977, -0.23 * s);
    if (index < 2) quill(15 - 0.702 * s, mid + 0.23, s, 0.515, 0.221 * s);
    if (index === 0) quill(15 + 0.722 * s, mid - 1.173, -s, 0.541, -0.29);
    gust(15.1, mid + 0.364, 0.032, 0.917, 1, ice);
    gust(14.99, mid + 0.76, 0.034, 0.567, -1, jade);
    for (const [x, z] of [
      [-0.51, -0.785],
      [0.58, 0.635],
      [0.86, -0.14],
      [-0.885, 0.803],
    ]) {
      at(15 + s * x, 0.021, mid + z, () =>
        fill(
          [
            [-0.083, 0],
            [-0.023, -0.028],
            [0, -0.14],
            [0.023, -0.028],
            [0.083, 0],
            [0.023, 0.028],
            [0, 0.14],
            [-0.023, 0.028],
          ],
          0,
          straw,
        ),
      );
    }
    finish("South gallery • woven currents");
  }
  const drops = [];
  for (let z = 0; z < height; z++) if (tile(13, z) === 0x20c) drops.push(z);
  for (const [index, z] of drops.entries()) {
    cascade(z + 0.194, (drops[index + 1] ?? 20.59) - 0.252, index);
    at(15, 0, z, () => {
      const rim = corners(0, 0, 4.996, 0.787, 0.182);
      profile(
        rim,
        [
          [0.009, 0.182],
          [0.014, 0.142, cedar],
          [0.02, 0.083, deep],
          [0.085, 0.063, ink],
          [0.112, 0.105, amber],
          [0.17, 0.134, teal],
          [0.2, 0.115, jade],
          [0.206, 0.074, gold],
        ],
        marine,
      );
      for (const s of sides) {
        for (let j = 0; j < 4; j++) {
          const x = s * (2.173 - j * 0.288);
          fill(
            [
              [x - 0.139 * s, 0.207],
              [x - 0.008 * s, 0.207],
              [x + 0.135 * s, -0.2],
              [x + 0.036 * s, -0.2],
            ],
            0.21,
            j === 3 ? surf : teal,
          );
        }
      }
      for (const x of [-1, 0, 1]) chevron(x, -0.028, 0.213, 0.391, x === 0 ? china : straw);
    });
    finish("Jump ledge • south");
  }

  // Ribbed cedar arches. The light through the glass is modelled in
  // layers: a graded sky, far crowns and high, trailing cloud banks.
  function fanlight(w, h, north = false) {
    const bow = (t, rise) => h - 0.69 + rise * sin(PI * t);
    const arch = list(21, (i) => [w * (i / 20 - 0.5), -bow(i / 20, 0.69)]);
    const outline = [[-w / 2, -0.31], ...arch, [w / 2, -0.31]];
    fill(
      outline,
      0,
      outline.map(([x, z]) => mix(0xffe5a1, 0x50bce7, min(1, -z / h))),
    );
    const ridge = list(24, (i) => {
      const t = i / 23;
      return [w * (t - 0.5), -0.81 - 0.17 * cos(t * 8) - 0.13 * sin(t * 22) - 0.15 * random()];
    });
    fill([[-w / 2, -0.32], ...ridge, [w / 2, -0.32]], 0.018, 0x59baa2);
    for (let j = 0; j < 3; j++) {
      const x = (j - 1) * w * 0.284,
        v = -h * (j === 1 ? 0.68 : 0.52);
      const r = (0.096 + random() * 0.046) * w;
      fill(
        [
          [x - r, v],
          [x - 0.6 * r, v - 0.04],
          [x - 0.35 * r, v - 0.115],
          [x - 0.17 * r, v - 0.136],
          [x + 0.07 * r, v - 0.092],
          [x + 0.19 * r, v - 0.047],
          [x + 0.42 * r, v - 0.072],
          [x + 0.56 * r, v - 0.028],
          [x + r, v],
          [x + 0.14 * r, v + 0.034],
        ],
        0.025,
        mix(china, ice, random()),
      );
    }
    const curve = arch.map(([x, z]) => [x, 0.104, z]);
    pipe(curve, 0.142, cedar, 22, 9);
    pipe(
      curve.map(([x, y, z]) => [x, y + 0.048, z + 0.132]),
      0.039,
      straw,
      22,
    );
    pipe(
      curve.map(([x, y, z]) => [x, y, z - 0.09]),
      0.072,
      teal,
      22,
    );
    for (let i = 1; i <= 5; i++) {
      const x = w * (i / 6 - 0.5),
        t = -bow(i / 6, 0.69);
      pipe(
        [
          [x, 0.055, -0.55],
          [x, 0.055, t + 0.066],
        ],
        0.034,
        marine,
        1,
      );
      if (!north && i !== 3)
        pipe(
          [
            [x, 0.055, t * 0.68],
            [x * 0.65, 0.055, -bow(0.5 + 0.65 * (i / 6 - 0.5), 0.69) + 0.09],
          ],
          0.024,
          gold,
          1,
        );
    }
    if (north) {
      // Open trusses spring from the mullions and meet the curved head.
      // Leave the lower panes clear for the distant canopy.
      const rail = (t) => [w * (t - 0.5), 0.074, -bow(t, 0.69) + 0.63];
      pipe(
        list(13, (i) => rail(i / 12)),
        0.036,
        cedar,
        12,
      );
      for (let i = 0; i < 6; i++) {
        const t = (i + 0.5) / 6;
        for (const s of sides) {
          const [x, y, z] = rail(t + s / 12);
          pipe(
            [
              [x, y, z],
              [w * (t - 0.5), y, -bow(t, 0.69) + 0.11],
            ],
            0.025,
            straw,
            1,
            5,
          );
        }
      }
      // Housed cedar knees with a projecting tenon and a brass draw pin.
      for (const s of sides) {
        const x = s * (w / 2 - 0.301),
          top = h - 0.69;
        bevel(x, 0.046, -top + 0.29, 0.33, 0.324, 0.694, 0.046, cedar, 1);
        bevel(x, 0.15, -top + 0.17, 0.54, 0.266, 0.17, 0.036, amber, 1);
        bevel(x, 0.39, -top + 0.17, 0.185, 0.067, 0.126, 0.024, bark, 1);
        at(x, 0, -top + 0.17, () =>
          lathe(
            [
              [0.45, 0.049],
              [0.478, 0.037, gold],
            ],
            straw,
            6,
          ),
        );
        pipe(
          [
            [x, 0.219, -top + 0.46],
            [x - s * 0.25, 0.164, -top + 0.18],
            [x - s * 0.53, 0.11, -bow(0.831 / w, 0.69) + 0.04],
          ],
          0.082,
          amber,
          4,
          6,
        );
      }
    }
    bevel(0, 0.065, -0.421, w, 0.223, 0.55, 0.098, cedar);
    bevel(0, 0.187, -0.744, w, 0.105, 0.105, 0.036, amber);
    bevel(0, 0.14, -0.286, w, 0.15, 0.146, 0.042, teal);
  }
  function post(x, z, shaft, light) {
    at(x, 0, z, () => {
      const h = shaft;
      lathe(
        [
          [-0.24, 0.355],
          [0.146, 0.363, bark, cedar],
          [0.205, 0.347, gold],
          [0.255, 0.294, straw],
          [h * 0.58, 0.22, cedar, amber],
          [h - 0.07, 0.253, cedar],
          [h, 0.293, amber],
          [h + 0.036, 0.254, straw],
          [h + 0.088, 0.201, marine],
        ],
        deep,
        10,
      );
      for (let i = 0; i < 8; i++) {
        const t = (i * tau) / 8;
        pipe(
          [
            [cos(t) * 0.29, 0.235, sin(t) * 0.29],
            [cos(t) * 0.222, h * 0.58, sin(t) * 0.222],
            [cos(t) * 0.248, h - 0.082, sin(t) * 0.248],
          ],
          0.019,
          0xc67c43,
          3,
          5,
        );
      }
      if (light) {
        lathe(
          [
            [h + 0.066, 0.176],
            [h + 0.162, 0.199, gold],
            [h + 0.42, 0.155, straw, tint(china, 1.5)],
            [h + 0.45, 0.215, amber],
            [h + 0.54, 0.158, teal, jade],
            [h + 0.64, 0.054, marine, teal],
          ],
          gold,
          10,
        );
        for (let i = 0; i < 4; i++) {
          const t = (i * PI) / 2 + PI / 4;
          pipe(
            [
              [cos(t) * 0.196, h + 0.149, sin(t) * 0.196],
              [cos(t) * 0.16, h + 0.425, sin(t) * 0.16],
            ],
            0.016,
            cedar,
            1,
            5,
          );
        }
        swell(0, h + 0.655, 0, 0.068, 0.089, 0.068, amber, straw, 8, 3);
      } else {
        lathe(
          [
            [h + 0.075, 0.22],
            [h + 0.151, 0.248, teal],
            [h + 0.224, 0.17, jade],
            [h + 0.273, 0.097, straw],
          ],
          gold,
          10,
        );
      }
    });
  }
  // A forked pennant with its head lashed to the bar and hem twisting free.
  function pennant(x, y, z, w, h, c) {
    at(x, y, z, () => {
      pipe(
        [
          [0, 0, -0.39],
          [0, 0, 0],
        ],
        0.058,
        cedar,
        1,
      );
      pipe(
        [
          [-w * 0.68, 0, 0],
          [w * 0.68, 0, 0],
        ],
        0.039,
        gold,
        1,
      );
      for (const s of sides) swell(s * w * 0.67, 0, 0, 0.064, 0.064, 0.064, amber, straw, 7, 3);
      const cloth = (u, t) => [
        u * w + 0.106 * sin(t * 5) * t,
        -h * t + 0.247 * t ** 5 * (1 - 2 * abs(u)),
        0.038 + 0.13 * sin(t * 4.3 + 1) * t + 0.123 * t * sin(5 * u + 3 * t),
      ];
      const seams = [-0.5, -0.439, -0.389, -0.2, 0, 0.2, 0.389, 0.439, 0.5];
      const rows = [0, 0.08, 0.24, 0.41, 0.6, 0.76, 0.864, 0.921, 1];
      for (let i = 1; i < rows.length; i++) {
        for (let j = 1; j < seams.length; j++) {
          const a = seams[j - 1],
            b = seams[j],
            t = rows[i - 1],
            v = rows[i];
          const dye = j === 2 || j === 7 || i === 7 ? straw : j === 1 || j === 8 ? gold : c;
          face(
            [cloth(a, t), cloth(a, v), cloth(b, v), cloth(b, t)],
            [tint(dye, 0.76), dye, tint(dye, 1.15), dye],
          );
        }
      }
      at(0.04, -h * 0.42, 0.149, () => badge(0, 0, 0, 0.4 * w, gold, china), 0, PI / 2);
    });
  }

  for (const [l, r] of [
    [-0.11, 3.43],
    [3.43, 6.32],
    [6.32, 11.36],
    [11.36, 18.64],
  ]) {
    at((l + r) / 2, 0, -0.218, () => fanlight(r - l, l > 10 ? 3.74 : 2.94, true), 0, 1.48);
    bevel((l + r) / 2, -0.11, 0.008, r - l, 0.463, 0.878, 0.112, cedar);
    bevel((l + r) / 2, 0.218, 0.022, r - l, 0.194, 0.815, 0.088, amber);
    post(l, 0, l > 10 ? 2.89 : 2.47, false);
    if (l > 10) post(r, 0, 2.89, false);
    finish("Clerestory • canopy light");
  }
  for (const x of [1.69, 8.88]) {
    at(x, 1.888, 0.471, () => turbine(0.776), 0, 1.115);
    for (const s of sides)
      pipe(
        [
          [x + s * 0.496, 1.36, 0.336],
          [x + s * 0.803, 0.75, 0.138],
          [x + s * 1.178, 0.393, 0.26],
        ],
        0.075,
        amber,
      );
    finish("Clerestory • fanlight");
  }
  for (const s of sides) {
    const x = 9.5 + 9.53 * s;
    for (let i = 0; i < 5; i++) {
      const z = i * 4.77;
      at(x, 0, z + 2.385, () => fanlight(4.82, 2.31), (-s * PI) / 2, 1.346);
      bevel(x, -0.162, z + 2.385, 0.902, 0.41, 4.77, 0.102, cedar);
      bevel(x, 0.223, z + 2.385, 0.869, 0.091, 4.77, 0.068, amber);
      post(x - s * 0.09, z + 0.15, 1.765, i % 2 === 1);
      at(
        x - 0.23 * s,
        1.363,
        z + 2.385,
        () => {
          // The medallion stands proud of the raked glazing on a short boss.
          lathe(
            [
              [-0.58, 0.133],
              [-0.06, 0.174, cedar, gold],
            ],
            marine,
            10,
          );
          if (i % 2 === 0) turbine(0.529);
          else {
            lathe(
              [
                [-0.16, 0.546],
                [-0.045, 0.571, cedar],
                [0, 0.531, gold],
                [0.018, 0.477, marine],
              ],
              teal,
            );
            badge(0, 0.052, 0.029, 0.505, straw, china);
          }
        },
        (-s * PI) / 2,
        1.212,
      );
      // Paired braces set low so the near edge of the gallery remains open.
      for (const a of sides) {
        pipe(
          [
            [x - s * 0.04, 0.24, z + 2.4 + a * 1.115],
            [x - s * 0.176, 0.777, z + 2.4 + a * 1.62],
            [x - s * 0.069, 1.369, z + 2.4 + a * 2.263],
          ],
          0.068,
          cedar,
        );
      }
      if (s < 0 && i > 0) spray(x + 0.108, 0.39, z + 1, 0.49, true);
      finish("Side gallery • bowed bay");
    }
  }

  // Keep the south cutaway lower than a trainer's shins, even in the
  // narrow passage by Humberto. Split the sill at both exit cells.
  for (const [l, r] of [
    [-0.48, door - 1],
    [door + 1, width - 0.52],
  ]) {
    const x = (l + r) * 0.5,
      w = r - l;
    bevel(x, -0.118, exitZ, w, 0.359, 0.943, 0.166, cedar);
    bevel(x, 0.218, exitZ, w - 0.04, 0.063, 0.872, 0.128, gold);
    bevel(x, 0.264, exitZ, w - 0.121, 0.038, 0.758, 0.105, teal);
    for (const s of sides)
      ribbon(
        [
          [l + 0.178, exitZ + s * 0.294],
          [r - 0.178, exitZ + s * 0.294],
        ],
        0.306,
        0.039,
        surf,
      );
    const count = Math.round(w / 0.81);
    for (let i = 0; i < count; i++) {
      const u = l + (w * (i + 0.5)) / count;
      fill(
        [
          [u - 0.213, exitZ],
          [u, exitZ - 0.139],
          [u + 0.213, exitZ],
          [u, exitZ + 0.139],
        ],
        0.309,
        jade,
      );
      disk(u, exitZ, 0.312, 0.059, straw, 8);
    }
    for (const p of [l + 0.438, r - 0.438]) post(p, exitZ, 0.475, true);
    finish("Low sill • folded diamonds");
  }

  // Winona's court. Place the flight screen *behind* the event. The
  // central three tiles and the approach from the west stay at floor level.
  const leader = map.events.find((e) => e.id === 1);
  const cx = leader.x,
    cz = leader.z;
  at(cx, 0, cz, () => {
    const rug = corners(0, 0.469, 3.288, 2.07, 0.512, 6);
    profile(
      rug,
      [
        [0.007, 0.51],
        [0.012, 0.469, deep],
        [0.016, 0.427, gold],
        [0.016, 0.322, iris],
        [0.018, 0.29, china],
        [0.018, 0.228, periwinkle],
      ],
      0xbac9da,
    );
    for (const s of sides) {
      for (let j = 0; j < 3; j++) {
        const p = s * 1.185,
          v = j * 0.439;
        fill(
          [
            [p - 0.094, v],
            [p, v - 0.169],
            [p + 0.094, v],
            [p, v + 0.169],
          ],
          0.023,
          iris,
        );
        disk(p, v, 0.026, 0.046, china);
      }
      for (let j = 0; j < 4; j++) {
        const x = 0.125 + j * 0.221;
        fill(
          [
            [s * x, 0.771],
            [s * (x + 0.208), 0.658],
            [s * (x + 0.076), 1.098 - 0.057 * j],
            [s * (x - 0.053), 1.182 - 0.077 * j],
          ],
          0.023,
          j % 2 ? ice : periwinkle,
        );
      }
    }
    const mat = corners(0, 0.045, 1.64, 0.93, 0.17);
    profile(
      mat,
      [
        [0.022, 0.17],
        [0.022, 0.134, straw],
        [0.023, 0.092, marine],
      ],
      jade,
    );
    badge(0, 0.078, 0.026, 0.52, teal, china);
    for (const s of sides) {
      const x = s * 2.003;
      bevel(x, 0.364, 0.443, 0.924, 0.146, 1.83, 0.211, marine);
      post(x, -0.04, 1.256, true);
      at(x, 0, 0.823, () => {
        lathe(
          [
            [0.46, 0.274],
            [0.622, 0.363, deep, teal],
            [0.657, 0.352, straw],
            [0.669, 0.302, gold],
          ],
          pine,
          12,
        );
        spray(0, 0.621, 0, 0.444, true);
      });
      post(s * 2.884, -0.877, 2.088, false);
      pennant(s * 2.842, 2.242, -0.53, 0.822, 1.377, scarlet);
      for (let j = 0; j < 3; j++) spray(s * (1.27 + j * 0.62), 0.405, -0.95, 0.479, j % 2 === 0);
    }
    // The cradle follows the rake of the wheel, behind its sweep.
    at(
      0,
      1.948,
      -1.236,
      () => {
        pipe(
          [
            [-1.401, -0.19, 1.56],
            [-1.16, -0.19, -0.004],
            [-0.83, -0.19, -0.89],
            [0, -0.19, -1.303],
            [0.83, -0.19, -0.89],
            [1.16, -0.19, -0.004],
            [1.401, -0.19, 1.56],
          ],
          0.129,
          teal,
          29,
          9,
        );
        wings();
        turbine(1.153, true);
      },
      0,
      1.073,
    );
    for (let j = 0; j < 3; j++) {
      const z = 1.608 + 0.162 * j;
      ribbon(
        [
          [-1.39 + j * 0.125, z],
          [-0.551, z],
          [0, z + 0.16],
          [0.551, z],
          [1.39 - j * 0.125, z],
        ],
        0.014,
        0.063,
        j === 1 ? china : amber,
      );
    }
  });
  finish("Winona • winged sun and flight court");

  // Light-catching maple inlay in the broader landings. Keep any
  // directional marks confined to the real jumps and the threshold.
  for (const [x, z, angle, size] of [
    [3.42, 20.14, 0.21, 0.92],
    [6.02, 17.72, -0.21, 0.61],
    [8.08, 15.26, -0.54, 0.75],
    [7.126, 9.428, -0.24, 1.15],
    [4.72, 3.133, 1.11, 0.716],
    [11.612, 3.772, 0.08, 0.76],
  ]) {
    at(
      x,
      0,
      z,
      () => {
        gust(0.031, 0.03, 0.008, 1, 1, 0xc28147);
        gust(0, 0, 0.01, 1, 1, 0xffda8f);
        gust(0.21, 0.252, 0.012, 0.549, -1, 0xf4c380);
      },
      angle,
      0,
      size,
    );
    finish("Maple • wind scroll");
  }
  // Small eddies of fallen leaves collect against the timber, away
  // from the sockets. A narrow folded ridge catches the raking light.
  for (const [x, z] of [
    [2, 4],
    [4.43, 1.07],
    [6.44, 4.236],
    [1.34, 7.84],
    [5.87, 8.12],
    [9.676, 9.13],
    [7.16, 12.48],
    [4.311, 15.7],
    [2.073, 19.406],
    [6.61, 16.255],
    [4.263, 21.602],
    [7.61, 22.774],
    [10.87, 22.29],
    [13.17, 22.03],
    [13.246, 4.624],
  ]) {
    for (let j = 0; j < 5; j++) {
      const u = x + 0.819 * (random() - 0.5),
        v = z + 0.42 * (random() - 0.5);
      if (solid(Math.round(u), Math.round(v)) || sockets.some((p) => hypot(u - p.x, v - p.z) < 0.49))
        continue;
      const r = 0.053 + 0.118 * random(),
        t = -0.67 + random() * 2.41;
      const dx = cos(t) * r,
        dz = sin(t) * r,
        h = 0.013 + 0.0016 * j;
      const c = pick([0xd09342, 0xd1b334, 0x98a739, 0xf7cc66, 0xe98137]);
      const a = [u - dx * 0.49, h, v - dz * 0.49],
        b = [u + dx * 0.54, h, v + dz * 0.54];
      const rib = [u, h + 0.018, v];
      face([a, [u - 0.246 * dz, h, v + 0.246 * dx], rib], tint(c, 0.71));
      face([rib, [u - 0.246 * dz, h, v + 0.246 * dx], b], c);
      face([a, rib, [u + 0.246 * dz, h, v - 0.246 * dx]], c);
      face([rib, b, [u + 0.246 * dz, h, v - 0.246 * dx]], tint(c, 1.24));
    }
    finish("Drift • canopy leaves");
  }
  // The exit is a real warp at the edge of the cartridge. Continue its
  // approach out over the branches under the touch controls. Nothing here
  // participates in collision, and no foreground tree can cover a duel.
  const start = height - 0.5;
  bevel(door, -2.92, start + 6, 37, 0.23, 17, 0.39, 0x0f3942);
  finish("Hushed canopy • understory");
  for (let j = -6; j <= 6; j++) {
    const x = door + 2.24 * j;
    for (let i = 0; i < 6; i++) {
      const z = start + 1.09 + 2.25 * i + random() * 0.43;
      const side = abs(x - door) > 1.8;
      const y = side ? -1.31 + random() * 0.54 : -2.15;
      const base = pick([pine, 0x185247, 0x17514b, 0x296447]);
      at(x, y, z, () => {
        // Overlapping ridged crowns shade toward the gorge below the ropes.
        const r = 1.65 + random() * 0.54;
        lathe(
          [
            [-1.57, r * 0.76],
            [-0.79, r, deep, pine],
            [-0.31, r * 0.9, base],
            [0.016, r * 0.59, base],
            [0.077, r * 0.12, base],
          ],
          base,
          12,
        );
        for (let n = 0; n < 9; n++) {
          const theta = n * 2.399,
            d = r * (0.23 + 0.59 * random());
          const u = cos(theta) * d,
            v = sin(theta) * d;
          const length = (0.51 + 0.45 * random()) * min(1, (z + v - start + 0.48) * 0.69);
          if (length < 0.16) continue;
          spray(u, 0.01 - 0.43 * (d / r) ** 2, v, length, random() < 0.19);
        }
      });
    }
    finish("Hushed canopy • flowering crowns");
  }
  const count = 40,
    step = 0.352;
  function droop(t) {
    return -0.063 - 0.375 * sin(t * PI) ** 1.4;
  }
  for (let i = 0; i < count; i++) {
    const t = i / count,
      y = droop(t),
      z = start + step * (i + 0.5);
    const w = 2.14 + random() * 0.07;
    bevel(door, y - 0.13, z, w, 0.13, step - 0.011, 0.046, mix(cedar, amber, random() * 0.58));
    for (const side of sides) {
      disk(door + side * 0.895, z, y + 0.004, 0.042, bark, 8);
      disk(door + side * 0.895, z, y + 0.006, 0.029, gold, 8);
    }
  }
  finish("Pendulum bridge • cedar treads");
  for (const side of sides) {
    const x = door + side * 1.025;
    for (let i = 0; i <= count; i += 5) {
      const z = start + step * i,
        y = droop(i / count);
      at(x, y, z, () => {
        lathe(
          [
            [-0.32, 0.116],
            [-0.12, 0.131, bark],
            [0.036, 0.12, amber],
            [0.061, 0.093, gold],
            [0.49, 0.078, cedar],
            [0.516, 0.098, teal],
            [0.652, 0.098, jade],
            [0.694, 0.119, marine],
            [0.732, 0.112, gold],
            [0.788, 0.059, straw],
          ],
          cedar,
          10,
        );
      });
      if (i == count) continue;
      for (const h of [0.352, 0.621]) {
        pipe(
          list(7, (k) => {
            const u = k / 6,
              v = (i + u * 5) / count;
            return [x, droop(v) + h - 0.13 * sin(u * PI), start + v * step * count];
          }),
          0.032,
          h > 0.5 ? straw : amber,
          10,
          6,
        );
      }
    }
    finish("Pendulum bridge • tied sisal");
  }
}
