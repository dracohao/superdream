// Slateport's flooded dry dock. The crew, passenger service and escape all
// change with the save. In particular 1 and 7 share the same boarding tile.
export const name = "Slateport City · Harbor";
export const indoor = true;
export const actors = {
  1: 4,
  2: 3,
  3: 2,
  4: 8, // attendant, sailor, passenger, Captain Stern
  6: 3,
  7: 2, // Aqua grunt and Archie, as in the upper museum
  5: 0,
  8: 0, // no human stand-ins for the Tidal or submarine shadow
};

const { PI, cos, sin, abs, min, max, floor, hypot } = Math;
const tau = PI * 2,
  half = PI / 2,
  sides = [-1, 1];
const seq = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const ink = 0x15263e,
  blue = 0x1b4264,
  deep = 0x0f566a,
  pine = 0x105058;
const teal = 0x138488,
  jade = 0x35baa1,
  mint = 0x87ead0,
  ice = 0xd9fff0;
const burgundy = 0x7a2837,
  rust = 0xb4372b,
  red = 0xee4831,
  coral = 0xff773c;
const brass = 0xeaa034,
  gold = 0xffc553,
  bronze = 0x99572f,
  straw = 0xffde8b;
const rope = 0xe6ac61,
  ivory = 0xfff5d8,
  linen = 0xfad699,
  sand = 0xe7aa60;
const tar = 0x492d39,
  walnut = 0x753e32,
  teak = 0xb26035,
  oak = 0xd18443;

export default function harbor({ T, root, map, random }) {
  const { width, height } = map,
    south = height - 0.5,
    east = width - 0.5;
  const gangway = (map.events.find((e) => e.id === 6).x + map.events.find((e) => e.id === 7).x) / 2;
  const gate = map.warps.filter((w) => w.z === height - 1);
  const exit = (gate[0].x + gate[1].x) / 2;
  const range = (a, b) => a + (b - a) * random();
  const choose = (a) => a[floor(random() * a.length)];
  const smooth = T.MathUtils.smoothstep;
  const colors = new Map();
  function color(c) {
    if (c.isColor) return c;
    if (!colors.has(c)) colors.set(c, new T.Color(c));
    return colors.get(c);
  }
  const mix = (a, b, t) =>
    color(a)
      .clone()
      .lerp(color(b), min(1, max(0, t)));
  const tint = (c, k) => color(c).clone().multiplyScalar(k);
  const material = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.74 });
  const V = (x, y, z) => new T.Vector3(x, y, z);
  let frame = new T.Matrix4(),
    positions = [],
    normals = [],
    rgb = [],
    indices = [];
  const p = V(),
    n = V();
  function at(x, y, z, draw, yaw = 0, pitch = 0, roll = 0, size = 1) {
    const prior = frame;
    frame = prior.clone().multiply(
      new T.Matrix4()
        .makeRotationFromEuler(new T.Euler(pitch, yaw, roll, "YXZ"))
        .scale(p.setScalar(size))
        .setPosition(x, y, z),
    );
    draw();
    frame = prior;
  }
  // Group neighbours before the region compiler's five-tile spatial batching.
  function finish(label, floor = false) {
    const g = new T.BufferGeometry();
    for (const [key, a] of Object.entries({ position: positions, normal: normals, color: rgb }))
      g.setAttribute(key, new T.Float32BufferAttribute(a, 3));
    g.setIndex(indices);
    const mesh = new T.Mesh(g, material);
    mesh.name = label;
    mesh.castShadow = !floor;
    mesh.receiveShadow = true;
    if (floor) mesh.userData.fieldMaterial = 6;
    root.add(mesh);
    positions = [];
    normals = [];
    rgb = [];
    indices = [];
  }
  function vertex(c, x, y, z, nx, ny, nz, value = 1) {
    p.set(x, y, z).applyMatrix4(frame);
    n.set(nx, ny, nz).transformDirection(frame);
    const a = color(c);
    // Paint in the cool bounce along the waterline and broad broken
    // highlights around turned metal. The field shader adds the key light.
    let k = value * (0.93 + 0.07 * n.y),
      shine = 0;
    if (c === gold || c === brass || c === bronze) {
      k *= 0.88 + 0.17 * sin(7 * n.x + 4 * n.y - n.z);
      shine = 0.62 * max(0, 0.61 * n.x + 0.51 * n.y + 0.605 * n.z) ** 10 + 0.22 * max(0, -n.x) ** 9;
    }
    const bounce = 0.085 * max(0, 1 - abs(p.y + 0.3)) * (1 - n.y);
    rgb.push(
      a.r * k + shine,
      a.g * k + shine * 0.87 + bounce * 0.38,
      a.b * (k * 0.83 + 0.17) + shine * 0.52 + bounce,
    );
    normals.push(n.x, n.y, n.z);
    return positions.push(p.x, p.y, p.z) / 3 - 1;
  }
  function quad(a, b, c, d) {
    indices.push(a, b, c, a, c, d);
  }
  function join(a, b, closed = true) {
    for (let i = 0; i < a.length - (closed ? 0 : 1); i++) {
      const j = (i + 1) % a.length;
      quad(a[i], a[j], b[j], b[i]);
    }
  }
  function fan(m, ring, flip = false) {
    ring.forEach((a, i) => {
      const b = ring[(i + 1) % ring.length];
      if (flip) indices.push(m, b, a);
      else indices.push(m, a, b);
    });
  }
  // Surface normal follows the two parametric tangents in local space.
  function patch(cols, rows, sample) {
    const grid = seq(rows + 1, (j) =>
      seq(cols + 1, (i) => {
        const [x, y, z, c, k] = sample(i / cols, j / rows);
        return { point: V(x, y, z), c, k };
      }),
    );
    let last;
    grid.forEach((row, j) => {
      const line = row.map(({ point: q, c, k }, i) => {
        const u = row[min(i + 1, cols)].point.clone().sub(row[max(0, i - 1)].point);
        const v = grid[min(j + 1, rows)][i].point.clone().sub(grid[max(j - 1, 0)][i].point);
        u.cross(v).normalize();
        return vertex(c, q.x, q.y, q.z, u.x, u.y, u.z, k);
      });
      if (last) join(last, line, false);
      last = line;
    });
  }
  function flat(c, y, outline) {
    // Mirrored halves of the same inlay must both face up.
    const [[x, z], [u, v], [s, t]] = outline;
    if ((u - x) * (t - z) > (v - z) * (s - x)) outline.reverse();
    const row = outline.map(([x, z]) => vertex(c, x, y, z, 0, 1, 0));
    for (let i = 1; i < row.length - 1; i++) indices.push(row[0], row[i], row[i + 1]);
  }
  function slab(c, x, y, z, w, h, d, r = 0.045, b = 0.02) {
    // Clipped corners, vertical sides and a hand-polished rolled lip.
    const a = w / 2,
      e = d / 2,
      bottom = y - h / 2,
      top = y + h / 2;
    r = min(r, a * 0.84, e * 0.84);
    b = min(b, r * 0.74, h * 0.44);
    const outline = [
      [-a + r, e, 0, 1],
      [a - r, e, 0, 1],
      [a, e - r, 1, 0],
      [a, -e + r, 1, 0],
      [a - r, -e, 0, -1],
      [-a + r, -e, 0, -1],
      [-a, -e + r, -1, 0],
      [-a, e - r, -1, 0],
    ];
    function ring(height, inset, slope, k) {
      return outline.map(([u, v, i, j]) =>
        vertex(c, x + u - i * inset, height, z + v - j * inset, i * (1 - slope), slope, j * (1 - slope), k),
      );
    }
    const lo = ring(bottom, 0, 0, 0.71),
      hi = ring(top - b, 0, 0.18, 0.99),
      rim = ring(top, b, 1, 1.08);
    join(lo, hi);
    join(hi, rim);
    fan(vertex(c, x, top, z, 0, 1, 0), rim);
    fan(vertex(c, x, bottom, z, 0, -1, 0, 0.64), lo, true);
  }
  function turn(c, x, y, z, profile, count = 12) {
    let last;
    profile.forEach(([h, r, k = 1], i) => {
      const before = profile[max(0, i - 1)],
        after = profile[min(profile.length - 1, i + 1)];
      const dy = after[0] - before[0],
        dr = before[1] - after[1];
      const row = seq(count, (j) => {
        const t = (tau * j) / count;
        return vertex(c, x + r * sin(t), y + h, z + r * cos(t), dy * sin(t), dr, dy * cos(t), k);
      });
      if (last) join(last, row);
      if (!i || i === profile.length - 1) {
        const cap = seq(count, (j) =>
          vertex(
            c,
            x + r * sin((tau * j) / count),
            y + h,
            z + r * cos((tau * j) / count),
            0,
            i ? 1 : -1,
            0,
            k,
          ),
        );
        fan(vertex(c, x, y + h, z, 0, i ? 1 : -1, 0, k), cap, !i);
      }
      last = row;
    });
  }
  const drum = (c, x, y, z, r, h, m = 12) =>
    turn(
      c,
      x,
      y,
      z,
      [
        [-h / 2, r, 0.75],
        [h / 2, r, 1.06],
      ],
      m,
    );
  const disk = (c, x, y, z, r, d, m = 14) => at(x, y, z, () => drum(c, 0, 0, 0, r, d, m), 0, half);
  function oval(c, x, y, z, w, h = w, d = w, m = 8) {
    const rows = max(4, floor(m * 0.58));
    let last;
    for (let j = 1; j < rows; j++) {
      const a = PI * (j / rows - 0.5);
      const line = seq(m, (i) => {
        const u = cos(a) * sin((tau * i) / m),
          v = sin(a),
          t = cos(a) * cos((tau * i) / m);
        return vertex(c, x + w * u, y + h * v, z + d * t, u / w, v / h, t / d, 0.93 + 0.16 * v);
      });
      if (last) join(last, line);
      else fan(vertex(c, x, y - h, z, 0, -1, 0, 0.68), line, true);
      last = line;
    }
    fan(vertex(c, x, y + h, z, 0, 1, 0, 1.12), last);
  }
  // A transported circular section keeps rope strands and bent pipes
  // continuous through the corners, even across a vertical tangent.
  function tube(c, radius, path, m = 6, closed = false) {
    const pts = path.map((a) => V(...a));
    let side, first, last;
    pts.forEach((q, i) => {
      const t = (pts[i + 1] ?? (closed ? pts[0] : q))
        .clone()
        .sub(pts[i - 1] ?? (closed ? pts.at(-1) : q))
        .normalize();
      if (!side) side = abs(t.z) < 0.92 ? V(0, 0, 1) : V(1, 0, 0);
      side.addScaledVector(t, -side.dot(t)).normalize();
      const up = V().crossVectors(t, side);
      const r = typeof radius === "function" ? radius(i / (pts.length - 1)) : radius;
      const row = seq(m, (j) => {
        const v = side
          .clone()
          .multiplyScalar(cos((tau * j) / m))
          .addScaledVector(up, sin((tau * j) / m));
        return vertex(c, q.x + r * v.x, q.y + r * v.y, q.z + r * v.z, v.x, v.y, v.z);
      });
      if (last) join(last, row);
      else first = row;
      last = row;
      if (!closed && (!i || i === pts.length - 1)) {
        if (!i) t.negate();
        fan(vertex(c, q.x, q.y, q.z, t.x, t.y, t.z), row, !i);
      }
    });
    if (closed) join(last, first);
  }
  const rod = (c, a, b, r, m = 6) => tube(c, r, [a, b], m);
  const hoop = (c, x, y, z, r, b, m = 18) =>
    tube(
      c,
      b,
      seq(m, (i) => [x + r * cos((tau * i) / m), y + r * sin((tau * i) / m), z]),
      6,
      true,
    );
  const round = (c, x, y, z, r, b, m = 18) => at(x, y, z, () => hoop(c, 0, 0, 0, r, b, m), 0, half);
  const arc = (m, start, span, f) => seq(m + 1, (i) => f(start + (span * i) / m));
  function beam(c, a, b, w, h, r = 0.025) {
    const dir = V(...b).sub(V(...a)),
      p = V(...a).lerp(V(...b), 0.5);
    at(
      p.x,
      p.y,
      p.z,
      () => slab(c, 0, 0, 0, w, h, dir.length(), r),
      Math.atan2(dir.x, dir.z),
      -Math.atan2(dir.y, hypot(dir.x, dir.z)),
    );
  }

  // Quarter-sawn boards. Carry the same projected skylight across boards,
  // treenails and grain. Shade under the rail, along the bulkhead and
  // around the drum feet separately from the moving field shadows.
  function sunlight(c, x, z) {
    const a = x + 0.54 * z;
    const light = smooth(cos(1.18 * a - 1.74), -0.8, -0.16);
    const bars = smooth(cos(5.9 * a - 2.36), 0.18, 0.92);
    const barShade = light * (0.22 + 0.78 * bars) * (0.71 + 0.27 * cos(0.76 * z + 1));
    const edge = min(
      x + 0.54,
      z - 3.5,
      south + 0.04 - z,
      16.6 - x,
      hypot(max(0, 2.78 - x), max(0, z - 10.33)),
    );
    const ao = 0.4 + 0.6 * smooth(edge, -0.08, 0.76);
    const hi = 0.96 + 0.04 * sin(2.64 * x - 1.4 * z) + 0.08 * light;
    return mix(tint(c, hi), 0x305c99, 0.84 * barShade).multiplyScalar(ao);
  }
  function deck(left, right, back, front, rows) {
    slab(
      tar,
      (left + right) / 2,
      -0.246,
      (back + front) / 2,
      right - left + 0.009,
      0.456,
      front - back + 0.009,
      0.008,
      0.003,
    );
    finish("Recessed dock timbers");
    const h = (front - back) / rows;
    for (let i = 0; i < rows; i++) {
      const a = back + i * h,
        mid = a + h / 2;
      // Stagger the joins even at the boundaries between mesh batches.
      const seam = (x) => (x === 5.5 || x === 11 ? x + 0.744 * sin(2.42 * i + x) : x);
      let start = seam(left);
      const limit = seam(right);
      while (start < limit) {
        const end =
          limit - start < 4 ? limit : min(limit, start + range(start === seam(left) ? 0.93 : 2.21, 3.64));
        const w = end - start,
          base = mix(0xca824c, 0xf8ce8c, range(0.12, 0.86));
        const plank = mid < 10.5 && start >= 2.5 ? oak : base;
        const X = seq(Math.ceil(w * 8), (j) => 0.022 + ((w - 0.044) * j) / Math.ceil(w * 8));
        X.unshift(0.004);
        X.push(w - 0.022, w - 0.004);
        let last;
        for (const [v, y, nz, k] of [
          [h - 0.005, -0.016, 0.68, 0.69],
          [h - 0.025, 0, 0.1, 1.08],
          [h * 0.55, 0, 0, 1],
          [0.019, 0, -0.12, 0.95],
          [0.005, -0.016, -0.68, 0.64],
        ]) {
          const z = a + v;
          const line = X.map((u, j) => {
            const x = start + u,
              side = j === 0 ? -1 : j === X.length - 1 ? 1 : 0;
            return vertex(
              sunlight(plank, x, z),
              x,
              y - 0.013 * abs(side),
              z,
              side * 0.67,
              1,
              nz,
              k * (side ? 0.7 : 0.985 + 0.02 * sin(x * 8 + z * 17)),
            );
          });
          if (last) join(last, line, false);
          last = line;
        }
        for (let j = 0; j < Math.ceil(w * 1.42); j++) {
          const x = range(start + 0.12, end - 0.12),
            z = mid + range(-0.36, 0.36) * h;
          const len = min(range(0.17, 0.86), end - x - 0.03);
          const hue = tint(plank, range(0.65, 1.26));
          patch(4, 1, (u, v) => {
            const q = x + len * u,
              t = z + 0.012 * sin(6 * u + x) + (0.5 - v) * (0.003 + 0.018 * sin(PI * u));
            return [q, 0.003, t, sunlight(hue, q, t)];
          });
        }
        for (const x of [start + 0.071, end - 0.071]) {
          const z = mid + range(-0.045, 0.045),
            k = range(0.011, 0.023);
          flat(
            sunlight(0x75472f, x, z),
            0.0025,
            seq(6, (j) => [x + k * sin((j * PI) / 3), z + k * cos((j * PI) / 3)]),
          );
        }
        start = end;
      }
    }
    finish("Honey teak • light through the roof slats", true);
  }
  deck(-0.5, 2.5, 3.5, 10.5, 18);
  deck(2.5, 16.5, 9.5, 10.5, 3);
  deck(-0.5, 5.5, 10.5, south, 11);
  deck(5.5, 11, 10.5, south, 11);
  deck(11, 16.5, 10.5, south, 11);
  // Use broad sleepers under the freight. Only the slivers between
  // the tightly packed cases are visible here.
  slab(tar, 20, -0.27, 12, 7, 0.471, 5);
  for (let j = 0; j < 10; j++) slab(j % 2 ? walnut : teak, 20, -0.037, 9.75 + j * 0.5, 7, 0.071, 0.489);
  slab(blue, 13, -0.29, 4, 21, 0.56, 1.04);
  slab(deep, 2.987, -0.298, 7.016, 1.026, 0.616, 5.064, 0.034);
  slab(bronze, 3.393, 0.026, 7.016, 0.118, 0.081, 5.065, 0.031);
  finish("North service walk");

  // Brass edge strips turn the corner continuously. The round fittings
  // along row 11 are passable, so recess them flush with the timber.
  for (const [offset, w, c] of [
    [0, 0.1, deep],
    [0.083, 0.034, straw],
    [0.136, 0.042, teal],
  ]) {
    for (const x of [-0.29 + offset, 2.19 - offset])
      slab(c, x, 0.003, 7.18 + offset / 2, w, 0.005, 7.36 + offset, 0.01, 0.002);
    slab(c, 9.49, 0.003, 10.86 + offset, 14.64 + offset * 2, 0.005, w, 0.01, 0.002);
  }
  for (let x = 0; x < map.width; x++)
    if (map.tile(x, 11) === 0x225) {
      for (const [r, c, y] of [
        [0.226, ink, 0.004],
        [0.201, brass, 0.006],
        [0.155, rust, 0.008],
        [0.114, coral, 0.01],
      ])
        flat(
          c,
          y,
          seq(16, (i) => [x + r * sin((tau * i) / 16), 11 + r * cos((tau * i) / 16)]),
        );
      flat(linen, 0.012, [
        [x - 0.073, 11.012],
        [x + 0.073, 11.012],
        [x + 0.073, 10.986],
        [x - 0.073, 10.986],
      ]);
    }
  // The museum's scallop device is cut in two colours of wood and shell.
  function shell(x, y, z, s) {
    at(
      x,
      y,
      z,
      () => {
        for (let i = -4; i <= 4; i++)
          at(
            0,
            0,
            0.378,
            () => {
              const l = 0.91 - 0.014 * i * i;
              flat(i % 2 ? ivory : straw, 0.002, [
                [0, 0.006],
                [0.128, -l + 0.038],
                [0.093, -l],
                [0, -l - 0.043],
                [-0.093, -l],
                [-0.128, -l + 0.038],
              ]);
              flat(i % 2 ? sand : brass, 0.004, [
                [0, -0.058],
                [0.098, -l + 0.04],
                [0.036, -l],
              ]);
            },
            i * 0.308,
          );
        flat(coral, 0.006, [
          [-0.226, 0.446],
          [0.226, 0.446],
          [0, 0.304],
        ]);
      },
      0,
      0,
      0,
      s,
    );
  }
  at(2.88, 0, 12.66, () => {
    for (const [r, c, y] of [
      [1.116, walnut, 0.005],
      [1.075, brass, 0.0065],
      [1.025, deep, 0.008],
      [0.826, mint, 0.0095],
      [0.784, teal, 0.011],
    ])
      flat(
        c,
        y,
        seq(48, (i) => [r * sin((tau * i) / 48), r * cos((tau * i) / 48)]),
      );
    for (let i = 0; i < 24; i++)
      at(
        0,
        0,
        0,
        () => {
          flat(i % 3 ? jade : ivory, 0.011, [
            [0, 0.993],
            [0.038, 0.921],
            [0, 0.865],
            [-0.038, 0.921],
          ]);
        },
        (tau * i) / 24,
      );
    shell(0, 0.012, 0, 1.02);
  });
  for (const [x, z, yaw] of [
    [gangway, 10, 0],
    [exit, south - 0.5, PI],
  ]) {
    const board = z < 11;
    at(
      x,
      0,
      z,
      () => {
        const rect = (c, y, w, d) =>
          flat(c, y, [
            [-w, d],
            [w, d],
            [w, -d],
            [-w, -d],
          ]);
        rect(board ? ink : burgundy, 0.005, 1, 0.49);
        rect(board ? gold : coral, 0.007, 0.95, 0.454);
        rect(straw, 0.009, 0.875, 0.412);
        rect(board ? 0xf8ad34 : red, 0.011, 0.848, 0.375);
        if (board)
          for (let j = -2; j <= 2; j++)
            for (const s of sides)
              flat(bronze, 0.013, [
                [s * 0.303, j * 0.145 + 0.02],
                [s * 0.796, j * 0.145 + 0.02],
                [s * 0.796, j * 0.145 - 0.02],
                [s * 0.303, j * 0.145 - 0.02],
              ]);
        for (const k of [-0.129, 0.124])
          for (const s of sides) {
            const w = board ? 0.238 : 0.42;
            flat(board ? blue : ivory, 0.015, [
              [0, k - 0.16],
              [s * w, k + 0.025],
              [s * w, k + 0.156],
              [0, k - 0.032],
            ]);
          }
      },
      yaw,
    );
  }
  finish("Boarding tread, museum marquetry and the two-tile city exit", true);

  // A shoal of shell inlays echoes the museum floor. Let the curve of
  // the school lead from the city threshold towards the boarding lights.
  for (const [x, z, a, s] of [
    [10.73, 13.258, 0.61, 0.84],
    [10.22, 13.36, 0.32, 0.6],
    [10.26, 12.96, 0.54, 1],
    [9.74, 12.88, 0.26, 0.72],
    [9.496, 12.557, 0.47, 0.96],
    [8.946, 12.488, 0.48, 0.64],
    [8.89, 12.164, 0.87, 0.81],
    [8.585, 11.871, 1.21, 0.61],
  ]) {
    const pearl = sunlight(0xffecb7, x, z),
      wood = sunlight(0xc27842, x, z);
    at(
      x,
      0.005,
      z,
      () => {
        flat(wood, 0, [
          [-0.226, 0],
          [-0.174, 0.067],
          [-0.053, 0.097],
          [0.132, 0],
          [-0.053, -0.097],
          [-0.174, -0.067],
        ]);
        flat(pearl, 0.002, [
          [-0.22, 0],
          [-0.149, 0.051],
          [-0.043, 0.059],
          [0.119, 0],
          [-0.053, -0.095],
          [-0.175, -0.059],
        ]);
        for (const side of sides)
          flat(pearl, 0.002, [
            [0.106, 0],
            [0.245, 0.092 * side],
            [0.198, 0],
          ]);
        flat(walnut, 0.004, [
          [-0.176, -0.013],
          [-0.145, 0.009],
          [-0.129, -0.022],
        ]);
      },
      -a,
      0,
      0,
      s,
    );
  }
  finish("Mother-of-pearl shoal", true);

  // Low sill along the cutaway, with an actual break at the exit.
  function sill(x, z, w, yaw = 0) {
    at(
      x,
      0,
      z,
      () => {
        slab(ink, 0, -0.55, 0, w, 1.25, 0.29, 0.09);
        slab(teal, 0, -0.19, 0, w, 0.4, 0.32, 0.075);
        slab(brass, 0, 0.037, 0, w, 0.051, 0.33, 0.035);
        slab(walnut, 0, 0.125, 0, w, 0.134, 0.367, 0.08);
        slab(oak, 0, 0.186, 0, w, 0.046, 0.354, 0.052);
        for (let i = 0; i < w - 1; i += 1.61) {
          const u = i + 0.56 - w / 2;
          slab(deep, u, -0.34, 0, 0.163, 1.12, 0.403, 0.036);
          drum(gold, u, 0.235, 0, 0.054, 0.046, 8);
        }
      },
      yaw,
    );
  }
  sill((exit - 1.05 - 0.68) / 2, south + 0.128, exit - 1.05 + 0.68);
  sill((exit + 1.05 + east) / 2, south + 0.128, east - exit - 1.05);
  sill(-0.654, 9.08, 11.43, half);
  for (const s of sides) {
    const x = exit + s * 1.201;
    drum(blue, x, 0.093, south + 0.159, 0.197, 0.481);
    drum(brass, x, 0.326, south + 0.159, 0.21, 0.065);
    oval(gold, x, 0.369, south + 0.159, 0.178, 0.08, 0.178);
  }
  slab(walnut, exit, -0.154, south + 0.052, 2.12, 0.307, 0.337);
  slab(brass, exit, 0.004, south + 0.054, 2.069, 0.014, 0.16, 0.022, 0.004);
  finish("Cutaway gunwale and exit threshold");

  // Refracted bands below the surface follow the five north lights. The
  // two dark saddles under the lift remain when both vessels are absent.
  const wave = (x, z) =>
    -0.432 + 0.019 * sin(2 * x + 5 * z) + 0.011 * cos(1.4 * x - 7 * z) + 0.006 * sin(5 * x + 9 * z);
  function pool(x, z) {
    const edge = min(x - 3.42, z - 4.48, 9.51 - z);
    const wobble = 0.11 * sin(12 * z + 2 * x) + 0.088 * sin(18 * z - x) + 0.06 * sin(7 * x + 5 * z);
    const window = cos(((x + 0.39 * z + 0.28 + wobble) * tau) / 5);
    const pane = smooth(window, -0.39, 0.28);
    const aqua = smooth(
      0.37 * sin(1.61 * x + z) + 0.32 * cos(2.12 * z - 0.51 * x) + 0.6 * pane + wobble,
      -0.4,
      1.12,
    );
    let c = mix(0x155293, 0x20cbbe, aqua);
    c.lerp(color(0x10818e), 0.58 * smooth(edge, 1.01, 1.78));
    c.lerp(color(0x58eee0), pane * 0.34 * (1 - smooth(edge, 0.42, 2.4)));
    c.lerp(color(0x192f59), 0.81 * (1 - smooth(edge + wobble * 0.55, 0, 0.81)));
    const u = abs(abs(x - 7.51 + 0.16 * (z - 8) + wobble * 0.42) - 1.46);
    if (z > 6.28 && z < 9.25) c.lerp(color(0x17385e), 0.54 * (1 - smooth(u, 0.12, 0.32)));
    const reflection = abs(x - 10.44 - 0.35 * (z - 7) + wobble);
    c.lerp(color(0x253963), 0.56 * (1 - smooth(reflection, 0.14, 0.94)) * smooth(z, 6.2, 8.37));
    c.lerp(color(0x102e46), smooth(x, east - 0.64, east + 1.1));
    return c;
  }
  function ripple(x, z, r, amount, span, c, w) {
    patch(16, 1, (u, v) => {
      const a = amount + span * u,
        d = r + (0.5 - v) * (0.002 + w * sin(PI * u));
      const X = x + d * sin(a),
        Z = z + d * 0.76 * cos(a);
      return [X, wave(X, Z) + 0.014, Z, c, 0.53 + 0.57 * sin(u * PI)];
    });
  }
  for (let b = 0; b < 4; b++) {
    const left = 3.45 + 5.295 * b;
    patch(38, 39, (u, v) => {
      const x = left + 5.295 * u,
        z = 9.54 - v * 5.12;
      return [x, wave(x, z), z, pool(x, z)];
    });
    for (let i = 0; i < 68; i++) {
      const x = left + range(0.34, 4.86),
        z = range(4.63, 9.37);
      const sun = 0.5 + 0.5 * cos(((x + 0.39 * z + 0.28) * tau) / 5);
      const l = range(0.055, 0.453),
        w = range(0.014, 0.067);
      const c = mix(
        pool(x, z),
        choose([0x125489, 0x74fae6, 0x4ed5e7, 0x9dffef]),
        range(0.17, 0.36) + 0.36 * sun,
      );
      const bend = range(-0.052, 0.052);
      patch(4, 1, (u, v) => {
        const X = x + l * (2 * u - 1),
          Z = z + bend * sin(u * 5) + (0.5 - v) * (0.002 + w * sin(PI * u));
        return [X, wave(X, Z) + 0.011, Z, c];
      });
      if (i % 6 === 0 && sun > 0.22) {
        const y = wave(x, z) + 0.034,
          d = w + 0.009;
        flat(ice, y, [
          [x - d * 1.87, z],
          [x, z + d * 0.38],
          [x + d * 1.87, z],
          [x, z - d * 0.38],
        ]);
        flat(ice, y + 0.002, [
          [x - d * 0.32, z],
          [x, z + 1.12 * d],
          [x + d * 0.32, z],
          [x, z - 1.12 * d],
        ]);
      }
    }
    for (let j = 0; j < 6; j++) {
      const x = left + 0.54 + j * 0.82,
        z = j % 2 ? 9.46 : 4.53;
      ripple(x, z, range(0.29, 0.52), j % 2 ? 1.72 : -1.34, 2.52, 0x7cddd0, 0.034);
    }
    finish("Flooded slip • bent window reflections", true);
  }
  for (const [x, z, r] of [
    [5.24, 7.36, 0.78],
    [10.05, 7.1, 0.32],
    [7.53, 8.97, 0.45],
    [18.46, 6.5, 0.43],
  ]) {
    for (let i = 0; i < 4; i++) {
      ripple(x, z, r + 0.164 * i, 1.7 + i * 0.48, 2.2, i % 2 ? 0x52dcd4 : ice, 0.052 - i * 0.008);
      if (z < 8) ripple(x, z, r + 0.164 * i, -1.1 + 0.22 * i, 1.58, 0x91ffdd, 0.047);
    }
  }
  finish("Swell at the lift and berth", true);

  function buoy(x, y, z, r) {
    at(
      x,
      y,
      z,
      () => {
        hoop(rope, 0, 0, -0.03, 1.4, 0.052, 24);
        for (let i = 0; i < 8; i++) {
          const a = (PI / 4) * (i + 0.5);
          tube(
            i % 2 ? ivory : red,
            0.278,
            arc(4, a, PI / 4, (t) => [cos(t), sin(t), 0]),
            8,
          );
          if (i % 2) rod(straw, [1.2 * cos(a), 1.2 * sin(a), 0], [1.45 * cos(a), 1.45 * sin(a), 0], 0.077);
        }
      },
      0,
      -0.18,
      0,
      r,
    );
  }
  function rail(x, z, length, count, yaw = 0, h = 0.83) {
    at(
      x,
      0,
      z,
      () => {
        slab(deep, length / 2, 0.045, 0, length + 0.22, 0.107, 0.29);
        for (let i = 0; i <= count; i++) {
          const a = (length * i) / count;
          turn(
            blue,
            a,
            0,
            0,
            [
              [0.053, 0.146],
              [0.17, 0.139],
              [0.21, 0.077],
              [h - 0.108, 0.064],
              [h - 0.084, 0.104],
              [h, 0.104],
            ],
            8,
          );
          drum(brass, a, h - 0.093, 0, 0.105, 0.051, 8);
          oval(gold, a, h + 0.039, 0, 0.098, 0.066, 0.098);
          if (i)
            tube(
              rope,
              0.035,
              seq(9, (j) => {
                const u = j / 8;
                return [a - ((1 - u) * length) / count, h * 0.641 - 0.162 * sin(PI * u), 0.024 * sin(PI * u)];
              }),
              5,
            );
        }
        rod(teal, [-0.026, h, 0], [length + 0.026, h, 0], 0.079, 8);
        rod(straw, [0, h + 0.028, 0.059], [length, h + 0.028, 0.059], 0.018, 5);
      },
      yaw,
    );
  }
  function fender(x, z, yaw = 0) {
    at(
      x,
      0,
      z,
      () => {
        slab(walnut, 0, -0.271, 0, 0.4, 0.83, 0.21);
        for (const s of sides) rod(rope, [s * 0.128, 0.08, -0.05], [s * 0.146, -0.181, 0.24], 0.029);
        hoop(ink, 0, -0.28, 0.217, 0.244, 0.097, 14);
        hoop(blue, 0, -0.28, 0.288, 0.243, 0.028, 14);
      },
      yaw,
    );
  }
  rail(3.02, 4.16, 1.6, 2, -half);
  rail(3.02, 6.988, 2.79, 3, -half);
  for (const z of [5.1, 7.28, 9.02]) fender(3.48, z, half);
  finish("West rail and fenders");
  for (let i = 0; i < 4; i++) {
    const x = 3.11 + 5.095 * i;
    slab(ink, x + 2.55, -0.335, 4.403, 5.15, 0.694, 0.223);
    rail(x, 4.26, 5.075, 4, 0, 0.68);
    fender(x + 1.25, 4.54);
    fender(x + 3.85, 4.54);
    if (i % 2) buoy(x + 2.52, 0.457, 4.438, 0.301);
    finish("Service walk • rope rail and rubber fenders");
  }
  for (const x of [3.95, 9.68]) fender(x, 9.51, PI);
  rail(2.99, 9.826, 3.277, 3);
  rail(8.73, 9.826, 1.66, 2);
  buoy(5.682, 0.567, 10.025, 0.325);
  buoy(9.621, 0.524, 10.052, 0.297);
  finish("Quayside guardrails • open at the ferry landing");
  for (const x of [12.54, 15.41, 17.4, 21.91]) fender(x, 9.51, PI);
  rail(12.51, 9.675, 4.365, 4, 0, 0.74);
  finish("Rail behind the drafting counter");

  function lamp(x, y, z, c) {
    turn(
      blue,
      x,
      y,
      z,
      [
        [0, 0.16],
        [0.086, 0.163],
        [0.121, 0.129],
        [0.163, 0.129],
      ],
      10,
    );
    turn(
      c,
      x,
      y,
      z,
      [
        [0.133, 0.118, 0.85],
        [0.24, 0.133, 1.47],
        [0.369, 0.117, 1.24],
      ],
      10,
    );
    for (const s of sides)
      rod(bronze, [x + 0.117 * s, y + 0.139, z + 0.045], [x + 0.117 * s, y + 0.382, z + 0.045], 0.016, 5);
    turn(
      brass,
      x,
      y,
      z,
      [
        [0.352, 0.167],
        [0.399, 0.157],
        [0.465, 0.068],
        [0.507, 0.036],
      ],
      10,
    );
  }
  for (const s of sides) {
    const x = gangway + s * 1.214;
    slab(blue, x, 0.103, 10.026, 0.433, 0.213, 0.852, 0.106);
    for (let i = 0; i < 3; i++) drum(i === 1 ? ivory : teal, x, 0.341 + 0.233 * i, 9.865, 0.139, 0.235);
    drum(gold, x, 0.967, 9.865, 0.183, 0.11);
    lamp(x, 1, 9.865, s < 0 ? 0xff5134 : 0x3ffed2);
    tube(
      brass,
      0.054,
      [
        [x, 0.22, 10.347],
        [x, 0.513, 10.347],
        [x, 0.636, 10.262],
        [x, 0.712, 9.92],
      ],
      8,
    );
    for (const z of [10.157, 10.331]) drum(bronze, x + s * 0.123, 0.217, z, 0.044, 0.032, 6);
  }
  finish("Port and starboard pilot lights");

  function wheel(x, y, z, r, c, spokes = 6) {
    hoop(c, x, y, z, r, 0.106 * r, 20);
    disk(bronze, x, y, z, r * 0.315, r * 0.44, 10);
    disk(gold, x, y, z + 0.25 * r, r * 0.162, 0.147 * r, 6);
    for (let j = 0; j < spokes; j++) {
      const a = (tau * j) / spokes;
      rod(c, [x, y, z], [x + r * cos(a), y + r * sin(a), z], r * 0.064, 5);
    }
  }
  function winch(x, z, handle) {
    at(x, 0, z, () => {
      slab(ink, 0, 0.099, 0, 1.919, 0.205, 0.849, 0.144);
      slab(teal, 0, 0.212, 0, 1.834, 0.127, 0.768, 0.129);
      slab(brass, 0, 0.27, 0, 1.687, 0.043, 0.717, 0.092);
      rod(ink, [-0.986, 0.69, 0], [0.946, 0.69, 0], 0.101, 10);
      for (const s of sides) {
        const a = s * 0.715;
        for (const v of sides) {
          beam(deep, [a, 0.27, v * 0.293], [a, 0.694, 0], 0.152, 0.179);
          drum(gold, a, 0.306, v * 0.285, 0.048, 0.066, 6);
        }
        at(
          a,
          0.69,
          0,
          () => {
            disk(blue, 0, 0, 0, 0.178, 0.246);
            disk(brass, 0, 0, 0.114, 0.129, 0.106);
            disk(straw, 0, 0, 0.183, 0.075, 0.058, 6);
          },
          s * half,
        );
      }
      at(
        0,
        0.69,
        0,
        () => {
          drum(bronze, 0, 0, 0, 0.286, 1.049, 16);
          for (const s of sides) {
            turn(
              brass,
              0,
              0.507 * s,
              0,
              [
                [-0.064, 0.369],
                [-0.041, 0.437],
                [0.031, 0.437],
                [0.07, 0.365],
              ],
              20,
            );
            round(gold, 0, 0.557 * s, 0, 0.392, 0.036);
            round(straw, 0, 0.455 * s, 0, 0.418, 0.019);
          }
          tube(
            rope,
            0.044,
            seq(146, (i) => {
              const t = i / 145,
                a = t * 11.6 * tau;
              return [0.328 * sin(a), 0.878 * (t - 0.5), 0.328 * cos(a)];
            }),
            6,
          );
          for (let i = 0; i < 3; i++) round(i === 1 ? gold : brass, 0, 0.084 * (i - 1), 0, 0.368, 0.02, 16);
        },
        0,
        0,
        -half,
      );
      // Forward brake and ratchet, with a hardwood grip above the handwheel.
      at(
        handle * 0.897,
        0.683,
        0,
        () => {
          wheel(0, 0, 0, 0.332, red);
          rod(bronze, [0.226, 0.241, -0.042], [0.226, 0.241, 0.176], 0.036);
          oval(walnut, 0.226, 0.241, 0.187, 0.065, 0.065, 0.115);
        },
        handle * 1.021,
      );
      rod(bronze, [-0.495, 0.353, 0.316], [0.495, 0.353, 0.316], 0.056);
      for (const a of [-0.51, 0.51]) disk(gold, a, 0.349, 0.364, 0.096, 0.043, 8);
      rod(blue, [-0.811 * handle, 0.266, 0.105], [-0.79 * handle, 0.855, 0.353], 0.036);
      oval(red, -0.79 * handle, 0.856, 0.354, 0.076, 0.084, 0.069);
    });
    finish("Brass warping drum • helical hawser and brake wheel");
  }
  winch(4.063, 10.011, -1);
  winch(11.452, 10.038, 1);
  for (const x of [3.73, 4.41]) {
    tube(rope, 0.047, [
      [x, 1.01, 10.02],
      [x, 0.964, 9.694],
      [x, 0.867, 9.476],
      [x, 0.59, 9.221],
      [x, -0.48, 8.986],
    ]);
  }
  finish("Mooring lines");

  function sheave(x, y, z, r) {
    disk(ink, x, y, z, r, 0.195, 16);
    for (const s of sides) {
      disk(brass, x, y, z + s * 0.093, r * 1.03, 0.058, 16);
      hoop(gold, x, y, z + s * 0.118, r * 0.883, 0.026, 16);
      disk(rust, x, y, z + s * 0.124, r * 0.557, 0.033, 10);
      disk(straw, x, y, z + s * 0.159, r * 0.237, 0.062, 6);
    }
  }
  // Taper both chords of the luffing jib into the rope sheave. Its local
  // X axis runs from the swivel to the point vertically over the load.
  function crane(x, z, tipX, tipZ, top, hook, c, small) {
    const reach = hypot(tipX - x, tipZ - z);
    const yaw = Math.atan2(z - tipZ, tipX - x),
      guide = top - 0.11;
    at(
      x,
      0,
      z,
      () => {
        turn(
          blue,
          0,
          0,
          0,
          [
            [-0.553, 0.503],
            [0.086, 0.557],
            [0.178, 0.553],
            [0.252, 0.433],
          ],
          14,
        );
        drum(gold, 0, 0.249, 0, 0.486, 0.095, 16);
        turn(
          c,
          0,
          0.281,
          0,
          [
            [0, 0.438],
            [0.17, 0.421],
            [0.28, 0.348],
            [0.779, 0.314],
            [0.836, 0.388],
            [0.917, 0.363],
          ],
          14,
        );
        round(bronze, 0, 0.458, 0, 0.407, 0.046, 16);
        for (let i = 0; i < 10; i++)
          drum(brass, 0.415 * cos((tau * i) / 10), 0.315, 0.415 * sin((tau * i) / 10), 0.042, 0.064, 6);
        slab(ink, -0.177, 1.232, 0, 1.222, 0.198, 0.857, 0.133);
        slab(c, -0.341, 1.379, 0, 0.924, 0.187, 0.785, 0.117);
        for (const s of sides) {
          const v = s * 0.285;
          // Gussets hold a wide hinge pin clear of the cable.
          beam(c, [-0.29, 1.391, v], [0, 1.82, v], 0.172, 0.221);
          beam(c, [0.24, 1.311, v], [0, 1.82, v], 0.174, 0.214);
          rod(blue, [-0.491, 1.372, v], [-0.429, guide, v * 0.67], 0.069, 8);
          rod(blue, [0.223, 1.473, v], [-0.429, guide, v * 0.67], 0.058, 8);
          rod(brass, [-0.429, guide, v * 0.67], [reach - 0.116, top + 0.11, v * 0.48], 0.025);
          disk(blue, 0, 1.76, v, 0.29, 0.249);
          disk(brass, 0, 1.76, v + s * 0.126, 0.203, 0.056);
          disk(straw, 0, 1.76, v + s * 0.172, 0.112, 0.073, 6);
        }
        const joint = (u, h) => [
          reach * u,
          1.71 + (top - 1.71) * u + 0.21 * sin(PI * u) + h * (1 - 0.61 * u),
          0,
        ];
        for (let j = 0; j < 5; j++) {
          const a = j / 5,
            b = (j + 1) / 5;
          for (const s of sides) {
            const paint = mix(c, small ? pine : burgundy, s < 0 ? 0.49 : 0.09 * (4 - j));
            beam(paint, joint(a, 0.285 * s), joint(b, 0.285 * s), 0.299, 0.153, 0.037);
            const edge = (u) => {
              const p = joint(u, 0.305);
              p[2] = s * 0.148;
              return p;
            };
            rod(straw, edge(a), edge(b), 0.024, 5);
          }
          beam(
            small ? jade : coral,
            joint(a, j % 2 ? 0.244 : -0.244),
            joint(b, j % 2 ? -0.244 : 0.244),
            0.17,
            0.096,
          );
        }
        // Wrap the two loaded panel joints in bolted fishplates. Follow the
        // changing rake of the top chord, leaving the running wire clear.
        for (const u of [0.2, 0.6]) {
          const [x, y] = joint(u, 0.285);
          const slope = (top - 1.71 + 0.21 * PI * cos(PI * u) - 0.285 * 0.61) / reach;
          at(
            x,
            y,
            0,
            () => {
              slab(small ? deep : burgundy, 0, 0.045, 0, 0.216, 0.132, 0.348, 0.022);
              slab(small ? jade : brass, 0, 0.112, 0, 0.143, 0.022, 0.358, 0.012);
              for (const s of sides) drum(straw, 0, 0.131, s * 0.101, 0.034, 0.029, 6);
            },
            0,
            0,
            Math.atan(slope),
          );
        }
        slab(blue, -0.663, 1.669, 0, 0.506, 0.524, 0.876, 0.074);
        for (const h of [1.544, 1.785]) slab(brass, -0.658, h, 0, 0.548, 0.057, 0.915, 0.076);
        // Ventilated brake cover behind the fairlead. The two lifting
        // eyes key into the ends of the casting beside the cheek stays.
        slab(0x427872, -0.718, 1.935, 0, 0.317, 0.057, 0.723, 0.049);
        slab(ink, -0.732, 1.964, 0, 0.2, 0.02, 0.439, 0.025);
        for (const z of [-0.14, 0, 0.14]) slab(0x64998a, -0.742, 1.978, z, 0.204, 0.036, 0.063, 0.014);
        for (const s of sides) {
          hoop(brass, -0.722, 1.984, s * 0.291, 0.077, 0.026, 10);
          disk(deep, 0, 1.76, s * 0.499, 0.067, 0.026, 8);
          disk(gold, 0, 1.76, s * 0.518, 0.038, 0.024, 6);
        }
        sheave(-0.429, guide, 0, 0.174);
        sheave(reach, top, 0, 0.223);
        tube(ink, 0.033, [
          [0, 1.31, 0],
          [-0.552, guide - 0.073, 0],
          [-0.546, guide + 0.13, 0],
          [-0.394, guide + 0.186, 0],
          [reach, top + 0.235, 0],
          [reach + 0.165, top + 0.16, 0],
          [reach + 0.209, hook + 0.41, 0],
        ]);
        rod(ink, [reach - 0.189, top, 0.038], [reach - 0.151, hook + 0.414, 0.038], 0.028);
      },
      yaw,
    );
    if (!small) {
      const a = x - 0.429 * cos(yaw),
        b = z + 0.429 * sin(yaw);
      tube(rope, 0.042, [
        [a, guide + 0.14, b],
        [a + 0.043, guide + 0.07, b + 0.149],
        [11.785, 1.011, 10.039],
      ]);
    }
    at(
      tipX,
      hook,
      tipZ,
      () => {
        sheave(0, 0.417, 0, 0.193);
        slab(ink, 0, 0.24, 0, 0.425, 0.166, 0.302, 0.051);
        for (let i = -1; i <= 1; i++)
          at(i * 0.126, 0.24, 0.155, () => slab(gold, 0, 0, 0, 0.065, 0.144, 0.026, 0.01), 0, 0, -0.38);
        drum(brass, 0, 0.123, 0, 0.103, 0.125, 10);
        tube(
          bronze,
          (t) => 0.062 * (1 - 0.85 * t ** 4),
          [
            [0, 0.102, 0],
            [-0.024, 0.013, 0],
            [-0.108, -0.058, 0],
            [-0.126, -0.154, 0],
            [-0.09, -0.246, 0],
            [0.029, -0.29, 0],
            [0.132, -0.243, 0],
            [0.148, -0.131, 0],
            [0.102, -0.075, 0],
          ],
          8,
        );
      },
      small ? 0.32 : -0.44,
    );
    finish(
      small ? "West derrick • sling tackle" : "Vermilion lift • counterweight, running block and open hook",
    );
  }
  crane(11.485, 9.29, 10.05, 7.1, 3.193, 0.706, red, false);
  slab(blue, 3.349, -0.24, 6.349, 1.247, 0.519, 1.32, 0.211);
  crane(3.543, 6.349, 5.24, 7.36, 3.38, 1.966, teal, true);

  // Bulging canvas with a diamond mesh following the actual cross sections.
  // Ten interleaved strands gather into five eyes under the lifting ring.
  function sling(x, y, z, size, cover, raised) {
    at(
      x,
      y,
      z,
      () => {
        function section(a, v, extra = 0) {
          const r = 0.322 + 0.329 * sin(PI * (v * 0.902 + 0.048)) ** 0.84 + extra;
          const scallop = 0.02 * cos(10 * a) * sin(v * PI);
          return [(r + scallop) * sin(a), 1.184 * v, (r + scallop) * 0.914 * cos(a)];
        }
        patch(40, 10, (u, v) => {
          const a = tau * u;
          return [
            ...section(a, v),
            mix(cover, linen, 0.108 * cos(10 * a + 0.2) + 0.11),
            0.51 + 0.49 * v + 0.109 * sin(4 * a + v),
          ];
        });
        drum(pine, 0, 0.037, 0, 0.398, 0.116);
        oval(cover, 0, 1.148, 0, 0.421, 0.125, 0.403, 12);
        for (let i = 0; i < 10; i++) {
          const a = (tau * i) / 10;
          for (const s of sides)
            tube(
              s < 0 ? rope : straw,
              0.021,
              seq(17, (j) => section(a + (s * 0.125 * PI * j) / 4, j / 16, 0.023)),
              5,
            );
          if (i % 2 === 0) {
            tube(
              rope,
              0.032,
              [
                section(a, 0.92, 0.032),
                [0.287 * sin(a), 1.237, 0.282 * cos(a)],
                [0.054 * sin(a), 1.513, 0.055 * cos(a)],
              ],
              5,
            );
            oval(brass, ...section(a, 0.504, 0.024), 0.049, 0.047, 0.049, 6);
          }
        }
        for (const v of [0.079, 0.92])
          tube(
            bronze,
            0.034,
            seq(25, (i) => section((tau * i) / 25, v, 0.022)),
            6,
            true,
          );
        drum(brass, 0, 1.477, 0, 0.084, 0.113);
        hoop(rope, 0, 1.63, 0, 0.122, 0.036, 12);
      },
      raised ? 0.28 : -0.32,
      0,
      0,
      size,
    );
    finish(raised ? "Netted sling under load" : "Spare cargo sling");
  }
  sling(5.24, 0.069, 7.36, 1, teal, true);

  // Stern's drafting counter fits in the single blocked row facing the
  // player. Pair the upper gallery's brass sub with its construction plan.
  at(14.596, 0, 9.986, () => {
    const w = 3.478;
    slab(ink, 0, 0.084, 0, w, 0.169, 0.883, 0.119);
    slab(walnut, 0, 0.468, 0, w - 0.09, 0.718, 0.811, 0.093);
    slab(teak, 0, 0.162, 0, w, 0.061, 0.849);
    for (const s of sides) {
      const x = 1.242 * s;
      for (let j = 0; j < 3; j++) {
        const y = 0.296 + j * 0.197;
        slab(j % 2 ? teak : oak, x, y, 0.411, 0.687, 0.165, 0.079, 0.039);
        disk(bronze, x, y, 0.461, 0.071, 0.035, 10);
        oval(gold, x, y, 0.506, 0.047, 0.048, 0.049);
      }
      for (const a of [0.808, 1.624]) {
        turn(
          brass,
          a * s,
          0.179,
          0.412,
          [
            [0, 0.073],
            [0.091, 0.063],
            [0.118, 0.045],
            [0.465, 0.048],
            [0.528, 0.074],
            [0.609, 0.08],
          ],
          8,
        );
      }
    }
    slab(pine, 0, 0.487, 0.425, 1.433, 0.542, 0.076);
    for (const s of sides) {
      for (let i = 0; i < 2; i++)
        tube(
          i ? jade : gold,
          0.019,
          seq(12, (j) => [s * (0.262 + 0.036 * j), 0.42 + 0.101 * i + 0.037 * sin(j * 0.86), 0.473]),
          5,
        );
    }
    disk(gold, 0, 0.493, 0.491, 0.282, 0.058, 20);
    disk(deep, 0, 0.493, 0.529, 0.235, 0.041, 20);
    at(0, 0.49, 0.554, () => shell(0, 0, 0, 0.316), 0, half);
    slab(brass, 0, 0.808, 0, w, 0.076, 0.939, 0.096);
    slab(walnut, 0, 0.883, 0, w + 0.135, 0.113, 1.047, 0.122);
    slab(oak, 0, 0.935, 0, w + 0.15, 0.061, 1.059, 0.129);
    slab(pine, -0.062, 0.971, 0, 1.587, 0.029, 0.91, 0.082, 0.008);

    // Blueprint on curled vellum, including the viewing dome, fins,
    // periscope and three little ports of the Explorer.
    at(
      -0.063,
      1.003,
      0.037,
      () => {
        flat(0x17639a, 0, [
          [-0.68, 0.354],
          [0.68, 0.354],
          [0.68, -0.354],
          [-0.68, -0.354],
        ]);
        for (const s of sides) {
          rod(linen, [0.663 * s, 0.037, -0.374], [0.663 * s, 0.037, 0.374], 0.056, 9);
          disk(bronze, 0.663 * s, 0.037, 0.38, 0.033, 0.013, 8);
          rod(mint, [-0.556, 0.008, 0.303 * s], [0.556, 0.008, 0.303 * s], 0.007, 4);
        }
        flat(0x5bcbdf, 0.01, [
          [-0.519, 0],
          [-0.204, 0.164],
          [0.156, 0.184],
          [0.393, 0.137],
          [0.5, 0],
          [0.385, -0.122],
          [0.144, -0.142],
          [-0.247, -0.126],
        ]);
        for (const s of sides)
          flat(ice, 0.013, [
            [-0.472, 0],
            [-0.402, 0.162 * s],
            [-0.312, 0.16 * s],
            [-0.36, 0],
          ]);
        flat(straw, 0.014, [
          [-0.101, -0.08],
          [0.089, -0.08],
          [0.066, -0.216],
          [-0.094, -0.216],
        ]);
        for (const x of [-0.127, 0.017, 0.161]) drum(blue, x, 0.017, 0.018, 0.045, 0.016, 8);
        tube(
          ivory,
          0.015,
          [
            [0, 0.027, -0.19],
            [0, 0.027, -0.257],
            [0.106, 0.027, -0.257],
          ],
          5,
        );
        for (const z of [-0.125, 0.125]) rod(ice, [0.31, 0.017, 0], [0.32, 0.017, z], 0.013, 5);
        rod(red, [-0.463, 0.053, 0.269], [-0.112, 0.046, 0.195], 0.021);
        rod(straw, [-0.112, 0.046, 0.195], [-0.068, 0.044, 0.184], 0.013);
      },
      -0.101,
    );
    // Raised reading lamp with an emerald fluted shade and a pull chain.
    const lx = -1.294;
    turn(brass, lx, 0.964, -0.16, [
      [0, 0.208],
      [0.052, 0.211],
      [0.091, 0.162],
      [0.124, 0.058],
      [0.526, 0.045],
      [0.571, 0.074],
    ]);
    tube(brass, 0.034, [
      [lx - 0.204, 1.556, 0.02],
      [lx - 0.213, 1.526, -0.136],
      [lx, 1.48, -0.159],
      [lx + 0.216, 1.526, -0.136],
      [lx + 0.217, 1.556, 0.02],
    ]);
    oval(tint(ivory, 1.91), lx, 1.513, 0.029, 0.187, 0.089, 0.111, 12);
    patch(10, 6, (u, v) => {
      const a = PI * (v * 1.19 - 0.132),
        r = 0.17 + 0.034 * sin(u * PI);
      return [
        lx + (u - 0.5) * 0.557,
        1.54 + r * sin(a),
        0.012 + r * cos(a),
        mix(0x086b53, 0x48ef8e, 0.27 + 0.56 * sin(a)),
        u === 0 || u === 1 ? 0.58 : 1,
      ];
    });
    for (const s of sides) {
      tube(
        gold,
        0.023,
        arc(10, -0.132 * PI, 1.19 * PI, (a) => [lx + 0.28 * s, 1.54 + 0.17 * sin(a), 0.012 + 0.17 * cos(a)]),
      );
      rod(brass, [lx + 0.278 * s, 1.558, 0], [lx + 0.211 * s, 1.558, 0], 0.039);
    }
    rod(brass, [lx + 0.18, 1.53, 0.108], [lx + 0.18, 1.269, 0.108], 0.01, 4);
    oval(brass, lx + 0.18, 1.269, 0.108, 0.034);
    for (let i = 0; i < 2; i++)
      at(
        -1.097,
        1.008 + i * 0.101,
        0.274,
        () => {
          slab(i ? burgundy : deep, 0, 0, 0, 0.512, 0.112, 0.266);
          slab(ivory, 0.022, 0.001, 0.01, 0.483, 0.064, 0.283);
          for (const s of sides) slab(gold, s * 0.161, 0, 0.156, 0.028, 0.088, 0.015, 0.006);
        },
        0.064 - i * 0.24,
      );
    // A scale cutaway of the Oceanic Museum rotunda beside the chart.
    at(1.192, 0.965, -0.036, () => {
      slab(blue, 0, 0.065, 0, 0.793, 0.13, 0.774, 0.098);
      drum(straw, 0, 0.139, 0, 0.369, 0.056, 18);
      drum(teal, 0, 0.301, 0, 0.277, 0.279, 16);
      for (let i = 0; i < 10; i++) {
        const a = (tau * i) / 10 + 0.314;
        drum(ivory, 0.282 * sin(a), 0.304, 0.282 * cos(a), 0.032, 0.273, 6);
      }
      drum(linen, 0, 0.442, 0, 0.333, 0.064, 20);
      turn(
        jade,
        0,
        0.477,
        0,
        [
          [0, 0.308],
          [0.1, 0.278],
          [0.197, 0.208],
          [0.25, 0.106],
          [0.271, 0.034],
        ],
        18,
      );
      for (let i = 0; i < 8; i++) {
        const a = (tau * i) / 8;
        tube(
          brass,
          0.012,
          arc(6, 0, half, (t) => [0.312 * cos(t) * sin(a), 0.483 + 0.266 * sin(t), 0.312 * cos(t) * cos(a)]),
          5,
        );
      }
      oval(gold, 0, 0.766, 0, 0.06);
      for (let i = 0; i < 3; i++)
        slab(linen, 0, 0.165 + 0.043 * i, 0.343 - 0.04 * i, 0.22, 0.046, 0.136, 0.024);
    });
    drum(brass, 0.873, 1.001, 0.328, 0.131, 0.076);
    drum(ivory, 0.873, 1.043, 0.328, 0.111, 0.024);
    flat(red, 1.06, [
      [0.817, 0.254],
      [0.853, 0.362],
      [0.92, 0.301],
    ]);
    flat(blue, 1.06, [
      [0.95, 0.405],
      [0.853, 0.362],
      [0.92, 0.301],
    ]);
  });
  finish("Stern's desk • Explorer plans, lamp and Oceanic Museum maquette");

  // Reef-side planters. Curl each leaf back over its stem, folding the two
  // halves round a paler midrib. Flowers sit above the low waxy leaves.
  function plant(x, y, z, size, blossom) {
    at(
      x,
      y,
      z,
      () => {
        turn(
          rust,
          0,
          0,
          0,
          [
            [0, 0.217],
            [0.057, 0.236],
            [0.376, 0.319],
            [0.389, 0.361],
            [0.473, 0.351],
          ],
          10,
        );
        drum(sand, 0, 0.402, 0, 0.365, 0.067, 10);
        drum(tar, 0, 0.477, 0, 0.317, 0.027, 10);
        for (let i = 0; i < 17; i++) {
          const a = i * 2.4,
            u = i / 16,
            l = range(0.51, 0.786) * (1 - 0.63 * u);
          const up = range(0.37, 0.595) * (0.25 + u),
            r = range(0.061, 0.133);
          const c = choose([0x3ba859, 0xa9d442, 0x278561, 0x6dc33f]);
          patch(2, 5, (s, t) => {
            const w = (0.5 - s) * 2 * (0.005 + r * sin(t * PI) ** 0.81);
            const d = 0.06 + l * t,
              h = 0.42 + up * t + 0.291 * sin(t * PI * 0.937) - 0.55 * abs(w);
            return [
              d * sin(a) + w * cos(a),
              h,
              d * cos(a) - w * sin(a),
              mix(pine, c, 0.17 + 0.76 * t + 0.17 * sin(PI * s)),
              0.7 + 0.392 * t + 0.1 * sin(PI * s),
            ];
          });
        }
        for (let i = 0; i < 4; i++) {
          const a = i * 2.4,
            x = 0.321 * sin(a),
            z = 0.29 * cos(a),
            y = 0.95 - 0.039 * i;
          rod(0x40834d, [0, 0.47, 0], [x, y, z], 0.015, 4);
          for (let j = 0; j < 5; j++) {
            const t = (tau * j) / 5;
            oval(blossom, x + 0.071 * cos(t), y + 0.052 * sin(t), z - 0.043 * sin(t), 0.061, 0.056, 0.053, 5);
          }
          oval(gold, x, y + 0.016, z + 0.052, 0.05, 0.053, 0.045, 6);
        }
      },
      0,
      0,
      0,
      size,
    );
  }

  // The five pairs of window tiles sit beyond the impassable wall at z=3.
  // Build shallow scenic reliefs inside the reveals. Each bay shows a
  // different stretch of the coast behind its brass mullions.
  function harborLight(index) {
    const crest = (t) => 2.32 + 1.61 * sin(t);
    patch(22, 6, (u, v) => {
      const t = u * PI;
      return [
        -1.608 * cos(t),
        0.78 + v * (crest(t) - 0.78),
        0.256,
        mix(0xffefbe, 0x4dc6f1, smooth(v, 0.24, 1)),
        1.36,
      ];
    });
    if (index === 2) disk(tint(0xffed9b, 1.56), -0.587, 2.631, 0.273, 0.336, 0.022, 24);
    if (index === 0 || index === 3) {
      for (const [x, y] of [
        [-0.63, 2.74],
        [-0.276, 2.94],
        [-0.146, 2.625],
      ])
        tube(
          blue,
          0.019,
          [
            [x - 0.137, y + 0.061, 0.354],
            [x - 0.063, y + 0.053, 0.354],
            [x, y, 0.354],
            [x + 0.073, y + 0.076, 0.354],
            [x + 0.142, y + 0.094, 0.354],
          ],
          5,
        );
    }
    for (let j = 0; j < 3; j++) {
      const x = -1.21 + j * 0.91 + range(-0.21, 0.1),
        y = range(2.25, 2.91);
      oval(ice, x, y, 0.301, 0.326, 0.073, 0.031);
      oval(ivory, x + 0.11, y + 0.048, 0.292, 0.154, 0.104, 0.029);
    }
    for (let j = 0; j < 2; j++) {
      patch(28, 2, (u, v) => {
        const x = u * 3.2 - 1.6;
        const h =
          1.631 +
          0.273 * (sin(4.63 * u + index * 2 + j) + 1) +
          0.183 * sin(15 * u + index + j * 6) +
          0.044 * sin(49 * u);
        return [
          x,
          1.35 + v * (h - 0.18 * j - 1.17),
          0.34 + 0.057 * j,
          mix(j ? deep : 0x5699b6, j ? 0x78cf88 : 0xa9efd1, v),
        ];
      });
    }
    patch(8, 3, (u, v) => [(u - 0.5) * 3.2, 0.83 + v * 0.905, 0.432, mix(teal, 0x76f3e3, v)]);
    for (let j = 0; j < 14; j++) {
      const x = range(-1.368, 1.368),
        y = range(1.126, 1.693);
      oval(j % 2 ? mint : ice, x, y, 0.449, range(0.062, 0.249), 0.012, 0.012, 5);
    }
    const x = index % 2 ? -0.511 : 0.568;
    if (index === 1 || index === 4) {
      oval(deep, x, 1.681, 0.472, 0.549, 0.15, 0.036);
      for (let j = 0; j < 4; j++)
        drum(j % 2 ? ivory : red, x, 1.851 + j * 0.143, 0.492, 0.14 - 0.012 * j, 0.146, 8);
      drum(blue, x, 2.385, 0.492, 0.173, 0.073, 8);
      drum(straw, x, 2.47, 0.492, 0.094, 0.131, 8);
      turn(
        red,
        x,
        2.53,
        0.492,
        [
          [0, 0.171],
          [0.129, 0.034],
        ],
        8,
      );
    } else {
      at(x, 1.391, 0.493, () => {
        // Fold the mainsail forward into the light.
        rod(bronze, [0, 0, 0], [0, 1.129, 0], 0.019, 5);
        for (const s of sides)
          patch(4, 5, (u, v) => {
            const r = (1 - v) * (0.439 - 0.087 * s) + 0.009;
            return [
              s * (0.037 + (s > 0 ? u : 1 - u) * r),
              0.133 + v * (0.83 - 0.132 * s),
              0.1 * sin(PI * u) * (1 - v),
              s < 0 ? ivory : red,
              0.74 + 0.41 * sin(u * PI),
            ];
          });
        slab(blue, 0, 0.016, 0, 1.044, 0.126, 0.099);
        slab(gold, 0, 0.092, 0, 1.107, 0.051, 0.121);
      });
    }
    // Curved reveals and rolled trim. Keep the sides deep enough to show
    // short, stepped sill shadows at the high field camera angle.
    for (const [c, r, z, b] of [
      [teal, 1.712, 0.588, 0.171],
      [ivory, 1.644, 0.721, 0.087],
      [gold, 1.543, 0.699, 0.041],
    ]) {
      tube(
        c,
        b,
        [[-r, 0.911, z], ...arc(22, PI, -PI, (t) => [r * cos(t), 2.32 + r * sin(t), z]), [r, 0.911, z]],
        8,
      );
    }
    rod(teal, [0, 0.98, 0.71], [0, 3.92, 0.71], 0.064);
    rod(brass, [-1.6, 2.32, 0.694], [1.6, 2.32, 0.694], 0.047);
    for (const s of sides) rod(ivory, [0, 2.32, 0.713], [1.14 * s, 3.423, 0.713], 0.043);
    disk(gold, 0, 2.32, 0.772, 0.139, 0.064);
    slab(blue, 0, 0.846, 0.586, 3.868, 0.219, 0.681, 0.088);
    slab(linen, 0, 1.001, 0.613, 3.814, 0.126, 0.716, 0.086);
    slab(brass, 0, 1.083, 0.63, 3.71, 0.055, 0.685);
  }
  function clock() {
    for (const [r, c, d] of [
      [0.65, blue, 0],
      [0.585, brass, 0.093],
      [0.513, ivory, 0.137],
    ])
      disk(c, 0, 0, d, r, 0.129, 32);
    for (let j = 0; j < 12; j++) {
      const t = (j * PI) / 6;
      disk(j % 3 ? blue : rust, 0.416 * sin(t), 0.416 * cos(t), 0.213, j % 3 ? 0.026 : 0.046, 0.022, 7);
    }
    rod(blue, [0, 0, 0.227], [-0.233, 0.12, 0.227], 0.045);
    rod(blue, [0, 0, 0.231], [0.151, 0.336, 0.231], 0.034);
    disk(red, 0, 0, 0.267, 0.07, 0.063, 8);
    hoop(gold, 0, 0, 0.182, 0.525, 0.031, 28);
  }
  for (let i = 0; i < 5; i++) {
    const x = 1.5 + 5 * i,
      w = i === 0 || i === 4 ? 4.5 : 5,
      bias = i === 0 ? 0.25 : i === 4 ? -0.25 : 0;
    at(x, 0, 2.407, () => {
      slab(blue, bias, 2.053, -0.288, w + 0.018, 5.046, 0.755, 0.087);
      slab(0xefd29c, bias, 2.59, 0.13, w - 0.012, 3.91, 0.214, 0.048);
      slab(deep, bias, 0.217, 0.381, w, 0.906, 0.811, 0.055);
      slab(jade, bias, 0.659, 0.48, w, 0.082, 0.721);
      slab(ink, bias, 4.492, 0.279, w, 0.291, 0.86, 0.034);
      slab(teal, bias, 4.702, 0.287, w, 0.149, 0.93, 0.053);
      slab(brass, bias, 4.781, 0.263, w, 0.056, 0.959);
      harborLight(i);
      // Signal bunting follows a slack halyard, with folds in the cloth.
      const drop = (t) => 4.466 - 0.417 * sin(PI * t);
      const line = (t) => [bias + w * (t - 0.5), drop(t), 1 + 0.118 * sin(PI * t)];
      tube(
        rope,
        0.029,
        seq(17, (j) => line(j / 16)),
        5,
      );
      for (const side of sides)
        rod(brass, [bias + (side * w) / 2, 4.466, 0.58], [bias + (side * w) / 2, 4.466, 1.044], 0.049, 6);
      const flags = [red, ivory, teal, gold, blue, coral, ivory];
      for (let j = 0; j < 7; j++)
        patch(4, 4, (u, v) => {
          const t = (j + 1 + (u - 0.5) * (0.018 + 0.725 * v)) / 8;
          const [x, y, z] = line(t);
          const dye = flags[(j + i * 2) % flags.length];
          return [
            x + 0.071 * (1 - v),
            y - 0.48 * (1 - v),
            z + 0.058 * sin(5 * u + j) * sin(PI * v) + 0.102 * (1 - v),
            dye,
            0.92 + 0.17 * cos(5 * u + j),
          ];
        });
    });
    if (i < 4)
      at(x + 2.5, 0, 3.036, () => {
        slab(blue, 0, 2.31, 0, 0.463, 4.724, 0.762, 0.076);
        slab(teal, 0, 2.67, 0.292, 0.556, 3.83, 0.349, 0.065);
        for (const s of sides) {
          rod(bronze, [0.359 * s, 0.14, 0.194], [0.359 * s, 4.26, 0.194], 0.092, 8);
          for (const h of [0.48, 1.225, 2.066, 3.315, 3.94])
            drum(brass, 0.359 * s, h, 0.194, 0.122, 0.082, 8);
          tube(
            teal,
            0.113,
            [
              [0, 3.282, 0.323],
              [0.264 * s, 3.733, 0.324],
              [0.56 * s, 4.078, 0.328],
              [0.956 * s, 4.187, 0.328],
            ],
            8,
          );
        }
        for (const h of [0.498, 1.656, 4.171]) slab(brass, 0, h, 0.167, 0.819, 0.131, 0.698, 0.052);
        if (i === 1) at(0, 2.873, 0.534, clock, 0, -0.17);
        else {
          slab(deep, 0, 2.476, 0.553, 0.489, 0.86, 0.248, 0.073);
          at(0, 2.128, 0.753, () => lamp(0, 0, 0, tint(0xffdd73, 1.92)), 0, 0, 0, 1.56);
        }
        slab(blue, 0, 0.072, 0.697, 0.74, 0.195, 0.606, 0.082);
        plant(0, 0.168, 0.736, 0.978, i % 2 ? coral : ivory);
      });
    finish(
      "Harbor lights • " + ["Outer channel", "Breakwater", "Tide clock bay", "Regatta", "Eastern light"][i],
    );
  }

  // The wire partition at x=17 is continuous. The old east door records
  // are beyond the layout at z=15, behind stacked freight, not exits here.
  function crate(x, y, z, w, h, d, trim, mark, yaw = 0) {
    at(
      x,
      y,
      z,
      () => {
        slab(walnut, 0, h / 2, 0, w - 0.037, h, d - 0.052, 0.09);
        const a = w / 2 - 0.064,
          b = d / 2 - 0.064;
        for (let i = 0; i < 6; i++) {
          const u = ((i - 2.5) * w) / 6,
            wood = choose([oak, teak, 0xdd9552, 0xb97241]);
          slab(wood, u, h, 0.007, w / 6 - 0.015, 0.061, d - 0.116, 0.024);
          slab(wood, u, h / 2, b + 0.051, w / 6 - 0.013, h - 0.12, 0.057, 0.022);
        }
        for (const s of sides) {
          slab(trim, s * a, h / 2, 0, 0.149, h + 0.117, d + 0.025);
          for (const v of sides) {
            slab(trim, 0, h / 2 + s * (h / 2 - 0.037), v * b, w + 0.051, 0.128, 0.173);
            slab(brass, s * a, h + 0.059, v * b, 0.203, 0.036, 0.206, 0.022);
            drum(bronze, s * a, h + 0.082, v * b, 0.036, 0.018, 6);
            disk(straw, s * a, h / 2 + v * (h / 2 - 0.056), b + 0.104, 0.037, 0.05, 6);
          }
          // Lap the battens at the crossing and pin through both boards.
          beam(
            s < 0 ? rope : oak,
            [s * (a - 0.108), h + 0.048, -b + 0.076],
            [-s * (a - 0.108), h + 0.048, b - 0.076],
            0.129,
            s < 0 ? 0.056 : 0.044,
          );
        }
        drum(blue, 0, h + 0.076, 0, 0.081, 0.014, 8);
        drum(brass, 0, h + 0.084, 0, 0.043, 0.014, 6);
        beam(sand, [-a + 0.04, 0.091, b + 0.082], [a - 0.04, h - 0.089, b + 0.082], 0.16, 0.083);
        if (mark) {
          slab(blue, 0, h / 2, b + 0.153, 0.699, 0.513, 0.059);
          at(0, h / 2, b + 0.193, () => shell(0, 0, 0, 0.434), 0, half);
        } else {
          for (const s of sides) {
            const u = s * 0.098;
            rod(ivory, [u, h / 2 - 0.146, b + 0.179], [u, h / 2 + 0.142, b + 0.179], 0.022);
            for (const v of sides)
              rod(ivory, [u + v * 0.054, h / 2 + 0.067, b + 0.179], [u, h / 2 + 0.142, b + 0.179], 0.021);
          }
        }
      },
      yaw,
    );
  }
  function cask(x, z, s) {
    at(
      x,
      0.014,
      z,
      () => {
        const profile = [
          [0, 0.444, 0.61],
          [0.187, 0.486, 0.71],
          [0.626, 0.54, 0.98],
          [1.07, 0.487, 1],
          [1.255, 0.449, 0.83],
        ];
        turn(teak, 0, 0, 0, profile, 12);
        for (let j = 0; j < 12; j++) {
          const t = (tau * j) / 12;
          tube(
            walnut,
            0.012,
            profile.map(([h, r]) => [r * sin(t), h, r * cos(t)]),
            4,
          );
        }
        for (const [h, r] of [
          [0.101, 0.471],
          [0.303, 0.516],
          [0.977, 0.514],
          [1.207, 0.477],
        ]) {
          drum(blue, 0, h, 0, r, 0.094);
          drum(brass, 0, h + 0.04, 0, r + 0.01, 0.026);
        }
        drum(walnut, 0, 1.255, 0, 0.41, 0.03);
        // Fit five boards into the croze. Clip their ends to the head
        // instead of running straight seams out through the hoop.
        const boards = [oak, 0xbb703c, 0xdd9653, oak, 0xc57943];
        boards.forEach((wood, i) => {
          patch(4, 1, (u, v) => {
            const x = (i - 2) * 0.158 + 0.077 * (2 * u - 1);
            const z = (1 - 2 * v) * Math.sqrt(0.399 ** 2 - x * x);
            return [x, u === 0 || u === 1 ? 1.267 : 1.282, z, wood];
          });
        });
        round(walnut, 0, 1.276, 0, 0.431, 0.032, 12);
        drum(bronze, 0.201, 1.296, 0.169, 0.077, 0.04, 8);
      },
      range(0, 2),
      0,
      0,
      s,
    );
  }
  rail(16.977, 9.831, 4.566, 4, -half, 0.955);
  for (let i = 0; i < 4; i++) {
    const z = 10.408 + i * 1.14;
    for (const v of sides) rod(blue, [16.976, 0.14, z - 0.48 * v], [16.976, 0.896, z + 0.48 * v], 0.03, 5);
  }
  rail(17.073, 9.805, 6.196, 5);
  finish("Freight partition and return");
  crate(18.636, 0.036, 10.994, 1.94, 1.273, 1.705, walnut, true);
  crate(18.635, 1.422, 10.971, 1.615, 0.937, 1.506, teal, false, 0.064);
  crate(20.664, 0.022, 11.839, 1.775, 1.2, 1.636, burgundy, true, -0.052);
  crate(22.568, 0.039, 13.038, 1.727, 1.127, 2.006, walnut, false, 0.038);
  cask(18.103, 12.589, 1);
  cask(19.227, 12.673, 0.872);
  cask(18.864, 13.691, 0.794);
  cask(20.334, 10.502, 0.937);
  finish("Bonded store • stacking battens, museum consignments and casks");
  sling(20.638, 0.072, 13.588, 1.217, 0x278682, false);
  sling(22.342, 0.021, 10.887, 1.159, 0xab4039, false);
  // A flemished coil on top of the forward packing case.
  tube(
    rope,
    0.044,
    seq(88, (j) => {
      const r = 0.104 + j * 0.0058,
        t = 0.391 * j;
      return [22.53 + r * sin(t), 1.298 + 0.012 * sin(t * 2), 13.041 + r * cos(t)];
    }),
    5,
  );
  plant(17.925, 0.017, 13.865, 0.826, ivory);
  plant(16.455, 0.034, 9.894, 0.804, 0xff765c);
  finish("Quay garden and flemished line");

  // Channel markers and rubber buffers at the eastern cutaway.
  slab(ink, east + 0.396, -0.509, 7.032, 0.969, 0.583, 5.384);
  for (let j = 0; j < 2; j++) {
    const z = 4.933 + 4.139 * j;
    turn(blue, east - 0.23, -0.536, z, [
      [0, 0.311],
      [0.711, 0.334],
      [0.88, 0.241],
      [1.42, 0.238],
      [1.476, 0.287],
    ]);
    for (const h of [0.166, 0.496, 0.85]) drum(j === 0 ? ivory : gold, east - 0.23, h, z, 0.278, 0.11);
    lamp(east - 0.23, 0.931, z, j ? 0xff5b40 : mint);
  }
  slab(blue, east + 0.161, -0.249, 11.857, 0.312, 0.926, 5.283);
  rod(brass, [east + 0.158, 0.225, 9.28], [east + 0.158, 0.225, south], 0.091, 8);
  for (const z of [5.65, 6.91, 8.17]) {
    at(east - 0.066, -0.268, z, () => hoop(ink, 0, 0, 0, 0.286, 0.101, 12), -half);
    ripple(east - 0.093, z, 0.559, 3.59, 1.776, mint, 0.05);
  }
  finish("Channel markers and fenders");

  // Box the end piers into the north wall. Low planting and slung lines
  // on the cutaway stay outside the west walk and below the player camera.
  for (const s of sides) {
    const x = s === -1 ? -0.721 : east + 0.202;
    slab(blue, x, 1.987, 2.81, 0.407, 5.524, 1.373, 0.066);
    slab(teal, x, 2.226, 3.412, 0.433, 4.713, 0.296, 0.062);
    for (const y of [0.626, 3.971, 4.607]) slab(brass, x, y, 3.297, 0.526, 0.124, 0.659);
    slab(blue, x + s * 0.175, 0.035, 3.755, 0.71, 0.322, 0.798, 0.107);
    plant(x + s * 0.26, 0.196, 3.83, 0.897, coral);
    for (let j = 0; j < 3; j++)
      rod(bronze, [x + s * (0.129 * j), 0.052, 3.128], [x + s * (0.129 * j), 4.38, 3.128], 0.073, 8);
    finish("End pier and copper downpipes");
  }
  for (const [z, s] of [
    [6.894, 0.876],
    [9.945, 1.062],
    [13.86, 0.932],
  ]) {
    slab(blue, -1.039, 0.128, z, 0.808, 0.258, 0.842, 0.151);
    plant(-1.161, 0.232, z, s, z < 9 ? red : straw);
  }
  finish("Cutaway planters");
  for (const [a, b] of [
    [-1.012, 5.223],
    [5.223, 10.298],
    [12.744, 16.928],
  ]) {
    const count = Math.ceil((b - a) / 2.27),
      span = (b - a) / count;
    for (let i = 0; i <= count; i++) {
      if (i === 0 && a > 0 && a < 6) continue;
      const x = a + span * i;
      drum(blue, x, -0.19, south + 0.241, 0.124, 0.862, 8);
      drum(gold, x, 0.226, south + 0.241, 0.133, 0.078, 8);
      if (i)
        tube(
          rope,
          0.041,
          seq(11, (j) => [
            x - span * (1 - j / 10),
            0.133 - 0.42 * sin((PI * j) / 10),
            south + 0.369 + 0.103 * sin((PI * j) / 10),
          ]),
          5,
        );
    }
  }
  finish("Cutaway festoons");
}
