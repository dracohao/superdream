// Rydel's Cycles • Mauville City
export const name = "Mauville City · Rydel’s Cycles";
export const indoor = true;
export const actors = { 1: 2, 2: 3 }; // Rydel and the roaming assistant

const { PI, sin, cos, min, max, abs, exp, sqrt, hypot } = Math;
const tau = PI * 2,
  half = PI / 2,
  both = [-1, 1];
const ink = 0x212436,
  rubber = 0x292339,
  gunmetal = 0x435771,
  chrome = 0xb3d1da;
const pine = 0x154358,
  petrol = 0x176275,
  lagoon = 0x149b99,
  mint = 0x68d6bd;
const plum = 0x562f3c,
  cedar = 0x984638,
  oak = 0xc37038,
  honey = 0xee9c47;
const maple = 0xffcd7c,
  cream = 0xffebbc,
  white = 0xfffae6,
  brass = 0xe18a2e;
const gold = 0xffc321,
  orange = 0xf37b27,
  red = 0xe92e29,
  wine = 0x95283f;
const cobalt = 0x3656cb,
  sky = 0x52cdeb;

export default function bikeShop({ T, root, map, random }) {
  const { width, height, signs, warps } = map;
  const middle = (width - 1) / 2,
    south = height - 0.5,
    exit = (warps[0].x + warps[1].x) / 2;
  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.72 });
  let pos = [],
    norm = [],
    rgb = [],
    index = [];
  const p = new T.Vector3(),
    n = new T.Vector3(),
    tint = new T.Color();
  let frame = new T.Matrix4();
  function at(x, y, z, draw, yaw = 0, pitch = 0, roll = 0, size = 1) {
    const saved = frame;
    frame = new T.Matrix4()
      .makeRotationFromEuler(new T.Euler(pitch, yaw, roll, "YXZ"))
      .scale(p.setScalar(size))
      .setPosition(x, y, z)
      .premultiply(saved);
    draw();
    frame = saved;
  }
  function point(c, x, y, z, nx, ny, nz, value = 1) {
    p.set(x, y, z).applyMatrix4(frame);
    n.set(nx, ny, nz).transformDirection(frame);
    tint.set(c);
    // Cool contact, golden shoulders and a narrow reflection along polished tubing.
    let l = value * (0.91 + 0.12 * n.y + 0.055 * n.z) * (1 - 0.22 * exp(-max(0, p.y) * 5));
    if (c === chrome || c === brass) l *= 0.87 + 0.58 * max(0, cos(7 * n.x - 3 * n.z)) ** 6;
    rgb.push(tint.r * l, tint.g * (0.95 * l + 0.05), tint.b * (0.8 * l + 0.2));
    norm.push(n.x, n.y, n.z);
    return pos.push(p.x, p.y, p.z) / 3 - 1;
  }
  function finish(label, floor = false) {
    const g = new T.BufferGeometry();
    for (const [key, values] of Object.entries({ position: pos, normal: norm, color: rgb }))
      g.setAttribute(key, new T.Float32BufferAttribute(values, 3));
    g.setIndex(index);
    const mesh = new T.Mesh(g, material);
    mesh.name = label;
    mesh.castShadow = !floor;
    mesh.receiveShadow = true;
    if (floor) mesh.userData.fieldMaterial = 6;
    root.add(mesh);
    pos = [];
    norm = [];
    rgb = [];
    index = [];
  }
  const quad = (a, b, c, d) => index.push(a, b, c, a, c, d);
  function join(a, b, count) {
    for (let i = 0; i < count; i++) {
      const j = (i + 1) % count;
      quad(a + i, a + j, b + j, b + i);
    }
  }
  function cap(a, count, up) {
    for (let j = 1; j < count - 1; j++) index.push(a, a + j + (up ? 0 : 1), a + j + (up ? 1 : 0));
  }

  // Rounded corners in plan, separate rolled edges to catch the field light.
  function slab(c, x, y, z, w, h, d, r = 0.035) {
    r = min(r, w * 0.48, d * 0.48);
    const b = min(h * 0.37, r * 0.54),
      steps = r > 0.08 ? 4 : 2,
      count = steps * 4;
    for (let j = 0; j < 4; j++) {
      const edge = j === 1 || j === 2,
        s = j < 2 ? -1 : 1,
        start = pos.length / 3;
      for (let i = 0; i < count; i++) {
        const corner = Math.floor(i / steps),
          a = (corner + (i % steps) / (steps - 1)) * half;
        const u = sin(a),
          v = cos(a),
          radius = edge ? r : r - b;
        point(
          c,
          x + (corner < 2 ? 1 : -1) * (w * 0.5 - r) + u * radius,
          y + s * (h * 0.5 - (edge ? b : 0)),
          z + (corner === 0 || corner === 3 ? 1 : -1) * (d * 0.5 - r) + v * radius,
          edge ? u : 0,
          edge ? 0 : s,
          edge ? v : 0,
          j < 2 ? 0.77 : 1,
        );
      }
      if (j) join(start - count, start, count);
      if (!edge) cap(start, count, j === 3);
    }
  }
  function panel(c, x, y, z, w, h, d, r) {
    at(x, y, z, () => slab(c, 0, 0, 0, w, d, h, r), 0, half);
  }
  // Lathed pieces including asymmetric profiles for helmets and saddles.
  // Rows carry height, x radius, z radius, shading and optional offsets.
  function loft(c, x, y, z, rows, count = 12) {
    for (let k = 0; k < rows.length; k++) {
      const [h, w, d = w, l = 1, dx = 0, dz = 0] = rows[k],
        a = rows[max(0, k - 1)],
        b = rows[min(rows.length - 1, k + 1)];
      const start = pos.length / 3;
      for (let i = 0; i < count; i++) {
        const u = sin((i * tau) / count),
          v = cos((i * tau) / count);
        const slope =
          (u * (u * (a[1] - b[1]) + (a[4] || 0) - (b[4] || 0))) / w +
          (v * (v * ((a[2] ?? a[1]) - (b[2] ?? b[1])) + (a[5] || 0) - (b[5] || 0))) / d;
        point(
          c,
          x + dx + u * w,
          y + h,
          z + dz + v * d,
          ((b[0] - a[0]) * u) / w,
          slope,
          ((b[0] - a[0]) * v) / d,
          l,
        );
      }
      if (k) join(start - count, start, count);
    }
    for (const up of [false, true]) {
      const [h, w, d = w, l = 1, dx = 0, dz = 0] = up ? rows.at(-1) : rows[0],
        start = pos.length / 3;
      for (let i = 0; i < count; i++)
        point(
          c,
          x + dx + sin((i * tau) / count) * w,
          y + h,
          z + dz + cos((i * tau) / count) * d,
          0,
          up ? 1 : -1,
          0,
          l,
        );
      cap(start, count, up);
    }
  }
  const disc = (c, x, y, z, r, h, count = 12) =>
    loft(
      c,
      x,
      y,
      z,
      [
        [-h / 2, r, r, 0.79],
        [h / 2, r],
      ],
      count,
    );
  const button = (c, x, y, z, r, d = 0.03, count = 12) =>
    at(x, y, z, () => disc(c, 0, 0, 0, r, d, count), 0, half);
  function oval(c, x, y, z, w, h, d, sides = 10) {
    const start = point(c, x, y - h, z, 0, -1, 0, 0.68);
    for (let i = 1; i <= 4; i++) {
      const a = (PI * i) / 5 - half;
      for (let j = 0; j < sides; j++) {
        const u = sin((j * tau) / sides) * cos(a),
          v = cos((j * tau) / sides) * cos(a);
        point(c, x + u * w, y + sin(a) * h, z + v * d, u / w, sin(a) / h, v / d, 0.94 + 0.18 * sin(a));
      }
      if (i > 1) join(start + 1 + (i - 2) * sides, start + 1 + (i - 1) * sides, sides);
    }
    const end = point(c, x, y + h, z, 0, 1, 0, 1.12);
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides;
      index.push(start, start + 1 + j, start + 1 + i, end, end - sides + i, end - sides + j);
    }
  }
  // Parallel transport keeps bent bars round. Straight spokes only need two rings.
  function tube(c, r, path, steps = path.length === 2 ? 1 : 8, sides = 6) {
    const points = path.map((v) => new T.Vector3(...v));
    const curve = steps === 1 ? new T.LineCurve3(...points) : new T.CatmullRomCurve3(points);
    const { normals, binormals } = curve.computeFrenetFrames(steps, false);
    const axis = new T.Vector3();
    for (let j = 0; j <= steps; j++) {
      const center = curve.getPointAt(j / steps),
        start = pos.length / 3;
      for (let i = 0; i < sides; i++) {
        const a = (i * tau) / sides;
        axis.copy(normals[j]).multiplyScalar(cos(a)).addScaledVector(binormals[j], sin(a));
        point(c, center.x + r * axis.x, center.y + r * axis.y, center.z + r * axis.z, axis.x, axis.y, axis.z);
      }
      if (j) join(start - sides, start, sides);
    }
    // Most spoke ends are buried in a rim or hub. Larger bars have exposed
    // cut faces, with axial normals rather than a continuation of the side.
    if (r < 0.01) return;
    for (const j of [0, steps]) {
      const center = curve.getPointAt(j / steps),
        start = pos.length / 3;
      const normal = curve.getTangentAt(j / steps).multiplyScalar(j === 0 ? -1 : 1);
      for (let i = 0; i < sides; i++) {
        const a = (i * tau) / sides;
        axis
          .copy(center)
          .addScaledVector(normals[j], r * cos(a))
          .addScaledVector(binormals[j], r * sin(a));
        point(c, axis.x, axis.y, axis.z, normal.x, normal.y, normal.z);
      }
      cap(start, sides, j === steps);
    }
  }
  const rod = (c, r, a, b, sides) => tube(c, r, [a, b], 1, sides);
  function hoop(c, x, y, z, r, t, count = 24, start = 0, span = tau) {
    const closed = span === tau,
      base = pos.length / 3;
    for (let i = 0; i < count + (closed ? 0 : 1); i++) {
      const a = start + (span * i) / count;
      for (let k = 0; k < 6; k++) {
        const u = cos((k * tau) / 6),
          v = sin((k * tau) / 6);
        point(
          c,
          x + (r + t * u) * cos(a),
          y + (r + t * u) * sin(a),
          z + t * v,
          u * cos(a),
          u * sin(a),
          v,
          0.92 + 0.14 * v,
        );
      }
    }
    for (let i = 0; i < count; i++) {
      const a = base + 6 * i,
        b = closed && i === count - 1 ? base : a + 6;
      join(b, a, 6);
    }
  }
  // Die-cut lettering, pinstripes, and inset graphics on local XY faces.
  function cut(c, z, points, l = 1) {
    const contour = points.map(([x, y]) => new T.Vector2(x, y)),
      start = pos.length / 3;
    for (const { x, y } of contour) point(c, x, y, z, 0, 0, 1, l);
    for (const [a, b, d] of T.ShapeUtils.triangulateShape(contour, [])) {
      // The shear on the lettering can leave collinear corners a few ulps apart.
      if (T.ShapeUtils.area([contour[a], contour[b], contour[d]]) > 1e-9)
        index.push(start + a, start + b, start + d);
    }
  }
  function stripe(c, x, y, z, w, h, skew = 0, l = 1) {
    const i = point(c, x - w / 2 - skew, y - h / 2, z, 0, 0, 1, l);
    point(c, x + w / 2 - skew, y - h / 2, z, 0, 0, 1, l);
    point(c, x + w / 2 + skew, y + h / 2, z, 0, 0, 1, l);
    point(c, x - w / 2 + skew, y + h / 2, z, 0, 0, 1, l);
    quad(i, i + 1, i + 2, i + 3);
  }
  const flat = (x, y, z, draw, yaw = 0) => at(x, y, z, draw, yaw, -half);
  // Soft, local contact on the worktops. The outer ring returns to the
  // surface paint so this needs neither a transparent pass nor a texture.
  function contact(c, x, y, z, w, d) {
    const start = pos.length / 3;
    for (const [radius, gain] of [
      [0.41, 0.43],
      [0.74, 0.72],
      [1, 1],
    ]) {
      const first = pos.length / 3;
      for (let i = 0; i < 16; i++)
        point(c, x + radius * w * sin((i * PI) / 8), y, z + radius * d * cos((i * PI) / 8), 0, 1, 0, gain);
      if (first === start) cap(first, 16, true);
      else join(first, first - 16, 16);
    }
  }
  function star(c, x, y, z, r, tips = 5) {
    cut(
      c,
      z,
      Array.from({ length: tips * 2 }, (_, i) => {
        const a = (i * PI) / tips,
          s = i % 2 ? r * 0.45 : r;
        return [x + s * sin(a), y + s * cos(a)];
      }),
    );
  }
  function bolt(c, z, s) {
    cut(
      c,
      z,
      [
        [-0.08, 0.52],
        [0.39, 0.52],
        [0.06, 0.1],
        [0.39, 0.1],
        [-0.29, -0.55],
        [-0.07, -0.08],
        [-0.42, -0.08],
      ].map(([x, y]) => [x * s, y * s]),
    );
  }

  // One continuous tyre cross-section around the axle, including sidewall
  // piping, a milled rim and an inner lip. Alternate hub flanges lace the rim.
  function wheel(x, y, r, rim, phase, stunt) {
    const b = stunt ? 0.052 : 0.042,
      count = 28;
    const section = [
      [r - 0.073, -0.018, chrome],
      [r - 0.05, -b * 0.88, gunmetal],
      [r - 0.032, -b, rubber],
      [r, -b * 0.42, ink],
      [r, b * 0.45, rubber],
      [r - 0.021, b, 0x42394b],
      [r - 0.043, b * 0.98, ink],
      [r - 0.049, b * 0.9, rim],
      [r - 0.061, b * 0.79, rim],
      [r - 0.066, b * 0.69, chrome],
      [r - 0.08, 0.012, gunmetal],
      [r - 0.08, -0.012, gunmetal],
    ];
    const base = pos.length / 3;
    for (let i = 0; i < count; i++) {
      const a = (i * tau) / count,
        u = cos(a),
        v = sin(a);
      for (let k = 0; k < section.length; k++) {
        const [radius, z, c] = section[k],
          prev = section[(k + section.length - 1) % section.length],
          next = section[(k + 1) % section.length];
        const out = next[1] - prev[1];
        point(c, x + radius * u, y + radius * v, z, u * out, v * out, prev[0] - next[0], 0.9 + 0.21 * v);
      }
    }
    for (let i = 0; i < count; i++)
      join(base + ((i + 1) % count) * section.length, base + i * section.length, section.length);
    // Cast Acro wheels. The five swept blades widen into the rim, with
    // a milled ridge on the outboard side and a dark return underneath.
    if (stunt) {
      for (let i = 0; i < 5; i++) {
        const a = phase + (i * tau) / 5;
        const start = pos.length / 3;
        for (const [radius, sweep, width, depth] of [
          [0.035, 0, 0.027, 0.033],
          [0.112, 0.29, 0.022, 0.025],
          [r - 0.068, 0.41, 0.041, 0.012],
        ]) {
          const u = cos(a + sweep),
            v = sin(a + sweep),
            row = pos.length / 3;
          for (const [side, face, c] of [
            [1, 0, gunmetal],
            [0, 1, rim],
            [-1, 0, chrome],
            [0, -1, gunmetal],
          ])
            point(
              c,
              x + radius * u - side * width * v,
              y + radius * v + side * width * u,
              depth * face,
              -side * v,
              side * u,
              face,
              face > 0 ? 1.32 : 0.82,
            );
          if (row > start) join(row - 4, row, 4);
        }
      }
    } else
      for (let i = 0; i < 14; i++) {
        const a = phase + (i * tau) / 14,
          s = i % 2 ? 1 : -1,
          h = a + s * 0.85;
        rod(
          i % 2 ? chrome : 0x8397ab,
          0.008,
          [x + 0.033 * cos(h), y + 0.033 * sin(h), s * 0.039],
          [x + (r - 0.073) * cos(a), y + (r - 0.073) * sin(a), 0],
          4,
        );
      }
    button(gunmetal, x, y, 0, 0.057, 0.142, 10);
    button(chrome, x, y, 0.073, 0.038, 0.038, 8);
    if (stunt) button(ink, x, y, 0.129, 0.033, 0.092, 8);
    button(gold, x, y, stunt ? 0.176 : 0.094, 0.021, 0.012, 8);
    // Reflector clips onto the rim rather than hanging between spokes.
    const a = phase + 1.1,
      lip = r - 0.064;
    rod(
      orange,
      0.017,
      [x + lip * cos(a), y + lip * sin(a), 0.031],
      [x + lip * cos(a + 0.29), y + lip * sin(a + 0.29), 0.031],
      5,
    );
  }
  function bike(paint, rim, stunt, phase) {
    const r = stunt ? 0.311 : 0.344,
      axle = stunt ? 0.492 : 0.542;
    const crank = [-0.108, 0.34, 0],
      seat = [-0.235, stunt ? 0.675 : 0.816, 0];
    const crown = [0.364, stunt ? 0.729 : 0.844, 0],
      fork = [0.403, stunt ? 0.647 : 0.727, 0];
    for (const s of both) wheel(axle * s, r, r, rim, phase + s, stunt);
    // A low top tube on the Acro leaves room to move above the saddle.
    rod(paint, 0.045, seat, crown, 8);
    rod(paint, 0.043, seat, crank, 8);
    rod(paint, 0.056, fork, crown, 8);
    // A flattened, flared down tube on the road frame. Paint the bands
    // directly into its skin so there are no nested cylinder faces.
    const dx = fork[0] - crank[0],
      dy = fork[1] - crank[1],
      length = hypot(dx, dy);
    at(
      ...crank,
      () => {
        const profile = stunt
          ? [
              [0, 0.049],
              [0.43, 0.052],
              [0.63, 0.052],
              [1, 0.049],
            ]
          : [
              [0, 0.046],
              [0.28, 0.078],
              [0.44, 0.084],
              [0.61, 0.081],
              [0.7, 0.077],
              [1, 0.052],
            ];
        const enamel = stunt
          ? [paint, rim, paint]
          : [paint, white, paint === gold ? petrol : rim, white, paint];
        for (let j = 1; j < profile.length; j++) {
          const [t, w] = profile[j - 1],
            [end, width] = profile[j],
            row = pos.length / 3;
          const slope = (w - width) / ((end - t) * length);
          for (const [f, radius] of [profile[j - 1], profile[j]]) {
            for (let k = 0; k < 10; k++) {
              const u = sin((tau * k) / 10),
                v = cos((tau * k) / 10);
              point(
                enamel[j - 1],
                radius * u,
                length * f,
                0.047 * v,
                (u * 0.047) / radius,
                (slope * u * u * 0.047) / radius,
                v,
                0.84 + 0.45 * max(0, -u) + 0.22 * max(0, v),
              );
            }
          }
          join(row, row + 10, 10);
          if (j === 1) cap(row, 10, false);
          if (j === profile.length - 1) cap(row + 10, 10, true);
        }
      },
      0,
      0,
      -Math.atan2(dx, dy),
    );
    for (const s of both) {
      const rear = [-axle, r, s * 0.066],
        front = [axle, r, s * 0.065];
      rod(paint, 0.025, rear, [seat[0], seat[1], s * 0.018]);
      rod(paint, 0.024, rear, [crank[0], crank[1], s * 0.039]);
      tube(paint, 0.033, [front, [0.445, 0.51, s * 0.073], [fork[0], fork[1], s * 0.039]], 4);
      rod(chrome, 0.027, front, [axle - 0.043, r + 0.105, s * 0.07]);
    }
    const seatY = stunt ? 0.796 : 0.974;
    rod(chrome, 0.026, seat, [-0.278, seatY, 0]);
    rod(gunmetal, 0.041, seat, [seat[0] - 0.015, seat[1] + 0.042, 0]);
    loft(
      ink,
      -0.27,
      seatY,
      0,
      [
        [-0.026, 0.119, 0.062],
        [0.014, 0.155, 0.083],
        [0.044, 0.127, 0.074, 1, -0.02],
      ],
      10,
    );
    oval(stunt ? plum : 0x64403d, -0.321, seatY + 0.033, 0, 0.113, 0.039, 0.094);
    oval(ink, -0.205, seatY + 0.034, 0, 0.097, 0.029, 0.052);
    // The chain sits on the camera side, with the crank ends half a turn apart.
    const [cx, cy] = crank;
    button(ink, cx, cy, 0.04, 0.109, 0.06);
    hoop(chrome, cx, cy, 0.076, 0.095, 0.014, 16);
    button(brass, cx, cy, 0.084, 0.046, 0.02, 8);
    for (const s of both) {
      rod(gunmetal, 0.012, [-axle, r + s * 0.049, 0.063], [cx, cy + s * 0.102, 0.072], 4);
      const k = cx + s * 0.149 * cos(phase),
        h = cy + s * 0.149 * sin(phase);
      rod(chrome, 0.017, [cx, cy, s * 0.096], [k, h, s * 0.096]);
      slab(ink, k, h, s * 0.15, 0.119, 0.042, 0.113, 0.018);
      rod(orange, 0.009, [k - 0.035, h, s * 0.207], [k + 0.035, h, s * 0.207], 4);
    }
    // Stem, levers, brake housing, padded grips and tiny alloy end plugs.
    const h = stunt ? 0.898 : 0.926;
    tube(chrome, 0.028, [crown, [0.337, h, 0], [0.429, h + 0.036, 0]], 4);
    if (stunt) {
      tube(
        chrome,
        0.022,
        [
          [0.416, h + 0.113, -0.213],
          [0.43, h + 0.108, -0.173],
          [0.43, h + 0.035, 0],
          [0.43, h + 0.108, 0.173],
          [0.416, h + 0.113, 0.213],
        ],
        10,
      );
      rod(rim, 0.021, [0.429, h + 0.088, -0.168], [0.429, h + 0.088, 0.168]);
      for (const s of both) {
        rod(ink, 0.034, [0.43, h + 0.111, s * 0.17], [0.4, h + 0.121, s * 0.296]);
        button(brass, 0.4, h + 0.121, s * 0.297, 0.027, 0.014, 8);
      }
    } else {
      rod(chrome, 0.024, [0.429, h + 0.036, -0.17], [0.429, h + 0.036, 0.17]);
      for (const s of both) {
        tube(
          ink,
          0.029,
          [
            [0.429, h + 0.036, s * 0.163],
            [0.522, h + 0.029, s * 0.212],
            [0.543, h - 0.06, s * 0.216],
            [0.479, h - 0.105, s * 0.224],
            [0.371, h - 0.106, s * 0.228],
          ],
          8,
        );
        rod(rim, 0.035, [0.359, h - 0.106, s * 0.228], [0.424, h - 0.106, s * 0.227]);
        rod(chrome, 0.015, [0.53, h + 0.065, s * 0.203], [0.586, h - 0.039, s * 0.207]);
      }
    }
    const brake = stunt ? [0.421, h + 0.105, 0.171] : [0.5, h + 0.024, 0.206];
    if (stunt) rod(gunmetal, 0.013, brake, [0.495, h + 0.058, 0.204], 5);
    tube(ink, 0.009, [brake, [0.613, h - 0.076, 0.115], [0.555, 0.693, 0.078], [0.42, 0.61, 0.064]], 8, 4);
  }
  function showroom(x, z, length, left, stock) {
    // A honey-edged, sprung track, with bent wheel yokes mortised into it.
    const center = z + length / 2;
    slab(plum, x, 0.064, center, 1.88, 0.122, length - 0.04, 0.115);
    slab(petrol, x, 0.126, center, 1.935, 0.119, length, 0.095);
    slab(honey, x, 0.195, center, 1.893, 0.054, length - 0.086, 0.071);
    const enamel = 0xa5cbb8;
    slab(enamel, x, 0.23, center, 1.818, 0.06, length - 0.16, 0.067);
    for (const s of both) slab(cream, x + s * 0.832, 0.262, center, 0.037, 0.018, length - 0.31, 0.013);
    for (let i = 0; i < stock.length; i++) {
      const [paint, rim, stunt] = stock[i],
        yaw = (left ? -1 : 1) * (0.126 + 0.051 * (i % 3));
      const start = left ? 0.689 : 0.876;
      const row = z + start + (i * (length - start - 0.508)) / (stock.length - 1);
      at(
        x,
        0.263,
        row,
        () => {
          contact(enamel, 0, 0, -0.048, 0.838, 0.334);
          slab(0x567476, 0, 0.009, 0, 1.689, 0.026, 0.294, 0.091);
          for (const s of both) {
            const hub = s * (stunt ? 0.492 : 0.542);
            for (const side of both) slab(chrome, hub, 0.039, side * 0.085, 0.576, 0.048, 0.042, 0.018);
            const u = hub + s * 0.25;
            const bend = u + s * (stunt ? 0.076 : 0.105);
            tube(
              petrol,
              0.023,
              [
                [u, 0.026, -0.127],
                [u, 0.211, -0.155],
                [bend, 0.271, -0.096],
                [bend, 0.271, 0.041],
                [u, 0.183, 0.084],
                [u, 0.026, 0.089],
              ],
              8,
            );
          }
          at(
            0,
            0.021,
            0,
            () => bike(paint, rim, stunt, i * 1.43 + (left ? 0.48 : 2.1)),
            0,
            left ? -0.164 : -0.233,
          );
          // Enamel tags on the aisle side echo the two handbook symbols.
          const label = left ? 0.413 : -0.413;
          slab(pine, label, 0.021, 0.239, 0.277, 0.041, 0.154, 0.028);
          flat(label, 0.046, 0.239, () => {
            if (stunt) star(gold, 0, 0, 0, 0.069);
            else bolt(cream, 0, 0.118);
          });
        },
        yaw,
      );
    }
    finish(left ? "West track · six stock bikes" : "East track · three stock bikes");
  }
  showroom(0.5, 1.6, 6.836, true, [
    [gold, white, false],
    [gold, white, true],
    [cobalt, gold, false],
    [gold, white, true],
    [gold, white, false],
    [cobalt, gold, true],
  ]);
  showroom(10.5, 4.6, 3.836, false, [
    [red, orange, false],
    [gold, white, true],
    [gold, white, false],
  ]);

  // Staggered pale ash boards. Bake the soft occlusion into each plank,
  // measuring the shadow band from the cartridge's actual solid edges.
  const blocks = [];
  for (let z = 0; z < height; z++) for (let x = 0; x < width; x++) if (map.solid(x, z)) blocks.push([x, z]);
  function daylight(x, z) {
    let distance = min(x + 0.5, width - 0.5 - x, south + 0.1 - z);
    for (const [bx, bz] of blocks) {
      const a = max(abs(bx - x) - 0.45, 0),
        b = max(abs(bz - z) - 0.45, 0);
      if (a < distance && b < distance) distance = min(distance, sqrt(a * a + b * b));
    }
    const shaft = exp(-0.72 * (x + 0.46 * z - 10.09) ** 2) + 0.7 * exp(-1.45 * (x + 0.46 * z - 12.6) ** 2);
    const patch = 0.024 * sin(x * 4.23 + sin(z * 5)) + 0.018 * cos(14 * z + 2 * x);
    return (
      (0.89 + patch + 0.13 * shaft + 0.15 * exp(-0.31 * ((x - exit) ** 2 + (z - south) ** 2))) *
      (1 - 0.38 * exp(-4.2 * distance) - 0.16 * exp(-1.37 * distance))
    );
  }
  slab(ink, middle, -0.423, 4, width + 0.32, 0.22, height + 0.24, 0.265);
  slab(cedar, middle, -0.272, 4, width + 0.46, 0.174, height + 0.35, 0.222);
  slab(honey, middle, -0.163, 4, width + 0.48, 0.063, height + 0.37, 0.205);
  slab(0x775348, middle, -0.082, 4, width + 0.22, 0.154, height + 0.19, 0.15);
  finish("Laminated foundation");
  const boards = [0xe5bf89, 0xeac991, 0xe7c090, 0xecc99a, 0xebc68f];
  for (let row = 0; row < 21; row++) {
    const back = -0.5 + (height * row) / 21,
      front = back + height / 21;
    for (let left = -0.5; left < width - 0.5;) {
      const right = min(
        width - 0.5,
        left + (left === -0.5 ? 0.88 + random() * 2.32 : 2.85 + random() * 1.66),
      );
      const c = boards[Math.floor(random() * boards.length)],
        steps = Math.ceil((right - left) * 6);
      const gap = min(0.006, (right - left) * 0.2);
      for (let i = 0; i <= steps; i++) {
        const x = left + gap + ((right - left - 2 * gap) * i) / steps;
        for (let j = 0; j < 5; j++) {
          const z = back + [0.006, 0.021, 0.204, 0.384, front - back - 0.006][j];
          const l = daylight(x, z) * [0.91, 1.045, 1, 0.981, 0.94][j];
          const k = point(c, x, 0, z, 0, 1, 0, 1.2 * l);
          if (i && j) quad(k - 6, k - 5, k, k - 1);
        }
      }
      for (let j = 0; j < 4; j++) {
        const x = left + random() * (right - left),
          z = back + 0.042 + random() * 0.327;
        const len = min(0.054 + random() ** 2 * 1.02, right - x - gap);
        if (len <= 0.04) continue;
        const dy = 0.005 + random() * 0.007,
          l = daylight(x, z);
        const start = point(c, x, 0.002, z, 0, 1, 0, 1.2 * l);
        point(c, x + 0.37 * len, 0.002, z + dy, 0, 1, 0, (j % 2 ? 1.38 : 0.91) * l);
        point(c, x + len, 0.002, z - 0.005, 0, 1, 0, 1.2 * daylight(x + len, z));
        point(c, x + 0.41 * len, 0.002, z - dy, 0, 1, 0, (j % 2 ? 1.38 : 0.91) * l);
        quad(start, start + 1, start + 2, start + 3);
      }
      left = right;
    }
  }
  // The twin racing lines sweep out from the service gate into the main aisle.
  function lane(c, r, width, start, end) {
    for (let j = 0; j <= 54; j++) {
      const a = start + ((end - start) * j) / 54;
      for (const s of both) {
        const x = 5.19 + (r + s * width * 0.5) * cos(a),
          z = 4.13 + (r + s * width * 0.5) * sin(a);
        const k = point(c, x, 0.006, z, 0, 1, 0, daylight(x, z) * 1.16);
        if (s === 1 && j) quad(k - 3, k - 1, k, k - 2);
      }
    }
  }
  lane(0xc88148, 3.47, 0.038, -0.368, 1.827);
  lane(0xffe6a6, 3.57, 0.092, -0.368, 1.827);
  lane(0xc88148, 3.663, 0.031, -0.368, 1.827);
  for (let j = 0; j < 3; j++) {
    const a = -0.423 - j * 0.052;
    flat(
      5.19 + 3.57 * cos(a),
      0.006,
      4.13 + 3.57 * sin(a),
      () => {
        cut(j === 0 ? 0xba753d : 0xffe6a6, 0, [
          [-0.166, 0],
          [0, 0.106],
          [0.166, 0],
          [0.166, -0.069],
          [0, 0.037],
          [-0.166, -0.069],
        ]);
      },
      -a,
    );
  }
  flat(5.12, 0.006, 5.923, () => badge(0xc58a51, 0xffdfa0, 0xf7ba63, 1.331, true));
  finish("Ash floor and bentwood racing lines", true);

  // A cast badge for the counter, flat versions for the floor and the mat.
  function badge(ring, wing, hub, r, inlay = false) {
    at(
      0,
      0,
      0,
      () => {
        if (inlay) {
          for (let j = 0; j <= 36; j++) {
            const a = (j * tau) / 36;
            for (const radius of [0.386, 0.48]) {
              const k = point(ring, radius * cos(a), radius * sin(a), 0.002, 0, 0, 1, 1.19);
              if (j && radius === 0.48) quad(k - 3, k - 2, k, k - 1);
            }
          }
        } else hoop(ring, 0, 0, 0, 0.432, 0.067, 24);
        for (const s of both) {
          for (let j = 0; j < 3; j++) {
            const y = 0.304 - j * 0.193,
              u = 0.514 - j * 0.009,
              end = 1.12 - j * 0.166;
            cut(
              wing,
              0.003,
              [
                [u * s, y],
                [(end + 0.127) * s, y + 0.086],
                [end * s, y - 0.086],
                [(u - 0.029) * s, y - 0.142],
              ],
              inlay ? 1.17 : 1,
            );
          }
          for (let j = 0; j < 4; j++) {
            const a = ((j + 0.21) * PI) / 4;
            if (inlay) at(0, 0, 0, () => stripe(ring, s * 0.246, 0, 0, 0.295, 0.034, 0, 1.19), 0, 0, a);
            else rod(ring, 0.022, [0, 0, 0], [s * 0.408 * cos(a), s * 0.408 * sin(a), 0], 4);
          }
        }
        if (inlay) {
          for (const [c, d, z] of [
            [ring, 0.139, 0.003],
            [hub, 0.082, 0.008],
          ])
            cut(
              c,
              z,
              Array.from({ length: 16 }, (_, j) => [d * cos((j * PI) / 8), d * sin((j * PI) / 8)]),
              1.19,
            );
        } else {
          button(hub, 0, 0, 0.024, 0.152, 0.046);
          button(ring, 0, 0, 0.053, 0.078, 0.03, 8);
        }
      },
      0,
      0,
      0,
      r,
    );
  }

  for (const s of both) {
    const a = s === -1 ? -0.61 : exit + 1.01,
      b = s === -1 ? exit - 1.01 : width - 0.39;
    slab(pine, (a + b) / 2, 0.087, south + 0.014, b - a, 0.205, 0.183, 0.059);
    slab(oak, (a + b) / 2, 0.17, south + 0.014, b - a + 0.036, 0.117, 0.204, 0.068);
    slab(maple, (a + b) / 2, 0.234, south + 0.014, b - a + 0.014, 0.037, 0.158, 0.039);
    for (const x of [a + 0.13, b - 0.13]) disc(brass, x, 0.258, south + 0.01, 0.043, 0.021, 8);
  }
  // Both green warp squares land on the same low woven runner.
  const doorZ = warps[0].z;
  slab(pine, exit, 0.006, doorZ, 2.08, 0.012, 1.036, 0.106);
  slab(0x6d9e38, exit, 0.013, doorZ, 2.025, 0.007, 0.995, 0.09);
  slab(0xd2e463, exit, 0.017, doorZ, 1.946, 0.007, 0.922, 0.071);
  slab(0x55972e, exit, 0.021, doorZ, 1.88, 0.007, 0.864, 0.066);
  flat(exit, 0.028, doorZ, () => {
    badge(cream, 0xd9ef71, gold, 0.536, true);
    for (const s of both)
      for (const x of [0.732, 0.832])
        cut(cream, 0.003, [
          [s * (x - 0.057), 0.149],
          [s * x, 0.149],
          [s * (x + 0.048), 0],
          [s * x, -0.15],
          [s * (x - 0.057), -0.15],
          [s * (x - 0.009), 0],
        ]);
  });
  slab(brass, exit, -0.035, south + 0.056, 2.032, 0.116, 0.156, 0.052);
  for (const s of both) slab(maple, exit + s * 0.523, 0.028, south + 0.056, 0.817, 0.02, 0.05, 0.018);
  finish("Double threshold · Mauville City");

  // Cutaway side rails step down before they meet the bikes.
  for (const s of both) {
    const x = middle + s * (width / 2 + 0.055);
    const shoulder = s < 0 ? 1.463 : 4.416;
    slab(pine, x, 0.302, 4, 0.213, 0.604, height + 0.112, 0.068);
    slab(oak, x, 0.591, 4, 0.239, 0.129, height + 0.165, 0.059);
    slab(honey, x, 0.676, 4, 0.237, 0.064, height + 0.152, 0.046);
    slab(petrol, x, 0.94, (shoulder - 0.427) * 0.5, 0.224, 0.727, shoulder + 0.427);
    slab(honey, x, 1.316, (shoulder - 0.427) * 0.5, 0.274, 0.134, shoulder + 0.51);
    for (const z of [shoulder, south - 0.089]) {
      const h = z === shoulder ? 1.456 : 0.804;
      slab(cedar, x, h / 2, z, 0.268, h, 0.269, 0.046);
      slab(maple, x, h, z, 0.301, 0.08, 0.313, 0.059);
      disc(brass, x, h + 0.05, z, 0.082, 0.038, 8);
    }
  }
  // North wall: enamel dado, cream plaster and alternating timber posts.
  slab(pine, middle, 0.655, -0.201, width + 0.12, 1.38, 0.559, 0.071);
  slab(0xffdb98, middle, 2.175, -0.193, width + 0.11, 1.932, 0.538, 0.068);
  slab(cedar, middle, 3.153, -0.164, width + 0.4, 0.205, 0.66, 0.071);
  slab(honey, middle, 3.276, -0.164, width + 0.46, 0.087, 0.736, 0.052);
  slab(maple, middle, 3.079, 0.167, width + 0.433, 0.076, 0.09, 0.023);
  // Long brass stringers, recessed end plates and joining bolts across the
  // exposed roof timber. Stop the grain at each scarf joint.
  flat(middle, 3.324, -0.164, () => {
    for (const s of both) stripe(oak, 0, s * 0.247, 0, width + 0.186, 0.023);
    for (let i = 0; i < 4; i++) {
      const x = i * 3 - 4.5;
      for (let j = 0; j < 12; j++) {
        const t = sin(j * 6.71 + x * 5.21);
        stripe(
          j % 3 ? 0xf7ad50 : 0xd6853c,
          x + 0.737 * t,
          j * 0.033 - 0.176,
          0,
          0.27 + 0.88 * t * t,
          0.012,
          0.089,
        );
      }
    }
    for (const x of [-5.914, -3, 0, 3, 5.914]) {
      stripe(cedar, x, 0, 0, 0.155, 0.642);
      stripe(brass, x, 0, 0.004, 0.105, 0.624);
      for (const s of both) button(maple, x, s * 0.19, 0.019, 0.034, 0.024, 8);
    }
  });
  for (const x of [-0.412, 1.636, 5.924, 9.09, 11.429]) {
    slab(oak, x, 1.579, 0.118, 0.21, 3.139, 0.278, 0.042);
    slab(honey, x, 1.609, 0.255, 0.107, 3.066, 0.045, 0.021);
    for (const y of [0.253, 2.919]) slab(cedar, x, y, 0.127, 0.322, 0.242, 0.344, 0.038);
    slab(maple, x, 2.808, 0.139, 0.338, 0.074, 0.359, 0.031);
    button(brass, x, 2.919, 0.299, 0.063, 0.042, 8);
  }
  finish("Post and beam shell");

  // Japanese laurel. Each leaf folds along its midrib and turns down at the tip.
  function plant(x, y, z, size) {
    at(
      x,
      y,
      z,
      () => {
        loft(cedar, 0, 0, 0, [
          [0, 0.145],
          [0.06, 0.171],
          [0.305, 0.224],
          [0.343, 0.209],
        ]);
        disc(honey, 0, 0.275, 0, 0.23, 0.059);
        disc(plum, 0, 0.349, 0, 0.193, 0.026);
        for (let j = 0; j < 16; j++) {
          const a = 2.4 * j + random() * 0.34,
            rise = 0.164 + j * 0.024,
            length = 0.397 + random() * 0.186 - 0.018 * j;
          const leaf = [0x188253, 0x67ac2c, 0x35983f, 0x96c634][j % 4];
          const start = pos.length / 3;
          for (let i = 0; i <= 5; i++) {
            const t = i / 5,
              along = length * t,
              w = 0.004 + 0.098 * sin(PI * t) ** 0.7;
            const h = 0.34 + rise * t + 0.169 * sin(PI * t);
            for (const s of [-1, 0, 1]) {
              const dx = s * w,
                dy = abs(s) * w * 0.44,
                slope = -(rise + 0.53 * cos(PI * t)) / length;
              point(
                leaf,
                sin(a) * along + dx * cos(a),
                h - dy,
                cos(a) * along - dx * sin(a),
                slope * sin(a) + 0.42 * s * cos(a),
                1,
                slope * cos(a) - 0.42 * s * sin(a),
                (0.57 + t * 0.71) * (s === 0 ? 1.19 : 0.97),
              );
            }
            if (i) {
              const k = start + 3 * i;
              quad(k - 3, k, k + 1, k - 2);
              quad(k - 2, k + 1, k + 2, k - 1);
            }
          }
        }
      },
      0,
      0,
      0,
      size,
    );
  }

  // The four helmets sit on a rail on the *south* face of the partitions.
  // The book aisle behind them remains visible from the indoor camera.
  function helmet(c, trim, angle) {
    at(
      0,
      0,
      0,
      () => {
        tube(
          ink,
          0.017,
          [
            [-0.187, 0.043, 0.086],
            [-0.168, -0.187, 0.125],
            [0, -0.29, 0.117],
            [0.17, -0.178, 0.12],
            [0.184, 0.048, 0.083],
          ],
          9,
          5,
        );
        slab(brass, 0.079, -0.252, 0.119, 0.092, 0.058, 0.047, 0.017);
        loft(
          ink,
          0,
          0,
          0,
          [
            [-0.036, 0.223, 0.246],
            [0.027, 0.259, 0.29],
            [0.076, 0.245, 0.289],
          ],
          16,
        );
        loft(
          trim,
          0,
          0,
          0.169,
          [
            [0.003, 0.224, 0.171],
            [0.032, 0.244, 0.207],
            [0.06, 0.226, 0.179],
          ],
          14,
        );
        loft(
          c,
          0,
          0,
          0,
          [
            [0.028, 0.271, 0.296],
            [0.113, 0.272, 0.298],
            [0.183, 0.243, 0.268],
            [0.243, 0.195, 0.215],
            [0.282, 0.123, 0.129],
            [0.294, 0.061, 0.07],
          ],
          16,
        );
        for (const s of both) {
          at(s * 0.152, 0.238, -0.016, () => oval(ink, 0, 0, 0, 0.041, 0.028, 0.133), 0, 0, -s * 0.62);
          at(
            s * 0.122,
            0.198,
            0.182,
            () => oval(ink, 0, 0, 0, 0.033, 0.018, 0.064),
            s * 0.36,
            0.688,
            -s * 0.46,
          );
          rod(chrome, 0.024, [s * 0.247, 0.086, 0.127], [s * 0.266, 0.086, 0.137], 8);
        }
        // Raised central rib and two glossy coloured channels.
        for (const u of [-0.056, 0, 0.056]) {
          const r = u === 0 ? 0.039 : 0.018;
          tube(
            u === 0 ? white : trim,
            r,
            [
              [u, 0.109, -0.277],
              [u, 0.228, -0.182],
              [u, 0.28, -0.036],
              [u, 0.271, 0.104],
              [u, 0.17, 0.247],
              [u, 0.066, 0.293],
            ],
            10,
            6,
          );
        }
      },
      angle,
    );
  }
  function fittingRack(x, colors) {
    at(x, 0, 4, () => {
      slab(pine, 0, 0.099, 0, 1.93, 0.182, 0.835, 0.116);
      slab(cedar, 0, 0.366, -0.083, 1.857, 0.523, 0.615, 0.111);
      panel(petrol, 0, 0.393, 0.218, 1.713, 0.392, 0.091, 0.069);
      slab(honey, 0, 0.632, -0.063, 1.94, 0.122, 0.748, 0.106);
      slab(maple, 0, 0.684, -0.071, 1.884, 0.055, 0.677, 0.092);
      for (const s of both) {
        const u = s * 0.438;
        panel(lagoon, u, 0.386, 0.268, 0.802, 0.314, 0.034, 0.047);
        slab(pine, u, 0.385, 0.312, 0.504, 0.071, 0.052, 0.018);
        for (const y of [0.305, 0.457]) stripe(pine, u, y, 0.289, 0.448, 0.024);
        for (const t of both) rod(chrome, 0.025, [u + t * 0.184, 0.39, 0.32], [u + t * 0.184, 0.39, 0.379]);
        rod(brass, 0.031, [u - 0.208, 0.39, 0.377], [u + 0.208, 0.39, 0.377]);
        contact(maple, u, 0.715, -0.056, 0.357, 0.274);
        disc(cedar, u, 0.729, 0.012, 0.214, 0.044);
        disc(chrome, u, 0.817, 0.012, 0.059, 0.146);
        at(u, 0.901, 0.036, () => helmet(colors[s < 0 ? 0 : 1], s < 0 ? gold : mint, -s * 0.36));
      }
    });
  }
  fittingRack(6.5, [red, petrol]);
  fittingRack(10.5, [cobalt, orange]);
  slab(pine, 6, 0.401, 1.923, 0.769, 0.829, 3.342, 0.077);
  slab(lagoon, 6, 0.765, 1.902, 0.812, 0.214, 3.423, 0.065);
  slab(honey, 6, 0.898, 1.916, 0.859, 0.109, 3.421, 0.069);
  slab(maple, 6, 0.946, 1.911, 0.795, 0.039, 3.336, 0.058);
  slab(petrol, 6, 1.431, 0.572, 0.746, 2.748, 0.758, 0.069);
  slab(oak, 6, 2.788, 0.557, 0.858, 0.132, 0.836, 0.063);
  contact(oak, 6, 2.857, 0.557, 0.354, 0.358);
  plant(6, 2.853, 0.557, 1.047);
  // A flowering runner trails over the oak lip, against the teal pier.
  for (const s of both) {
    const tip = s < 0 ? 1.72 : 2.081;
    const trail = (t) => [
      6 + s * (0.187 + 0.123 * t + 0.05 * sin(t * 7)),
      3.116 + (tip - 3.116) * t,
      1.052 + 0.041 * cos(7 * t),
    ];
    tube(
      0x418137,
      0.019,
      [[6, 3.17, 0.614], [6 + 0.18 * s, 3.181, 0.93], trail(0), trail(0.38), trail(0.72), trail(1)],
      14,
      5,
    );
    for (let i = 0; i < 8; i++) {
      const t = i / 7,
        [x, y, z] = trail(t),
        side = i % 2 ? s : -s;
      at(
        x,
        y,
        z,
        () => {
          const leaf = [0x50a332, 0xa3c834, 0x248454][(i + 1) % 3];
          oval(leaf, 0, -0.064, 0.021, 0.083, 0.13, 0.048, 8);
          if (i === 2 || (s < 0 && i === 6)) {
            for (let j = 0; j < 5; j++)
              oval(
                cream,
                0.064 * sin((tau * j) / 5),
                -0.067 + 0.064 * cos((tau * j) / 5),
                0.061,
                0.046,
                0.047,
                0.029,
                6,
              );
            oval(gold, 0, -0.067, 0.093, 0.045, 0.047, 0.025, 8);
          }
        },
        0,
        -0.355,
        side * 0.816,
        1.16 - 0.37 * t,
      );
    }
  }
  contact(maple, 6, 0.969, 3.127, 0.251, 0.242);
  plant(6, 0.967, 3.127, 0.757);
  // Track pumps with paired wooden handles, dial gauges and coiled hoses.
  for (const [z, c, h] of [
    [1.54, red, 0.928],
    [2.297, petrol, 0.763],
  ]) {
    at(6, 0.967, z, () => {
      contact(maple, 0, 0.002, 0, 0.332, 0.228);
      slab(ink, 0, 0.029, 0, 0.507, 0.058, 0.221, 0.085);
      disc(c, 0, h * 0.4, 0, 0.087, h * 0.8);
      disc(brass, 0, h * 0.77, 0, 0.093, 0.079);
      disc(chrome, 0, h * 0.865, 0, 0.038, 0.244);
      rod(cedar, 0.043, [-0.21, h, 0], [0.21, h, 0]);
      for (const s of both) rod(honey, 0.054, [s * 0.047, h, 0], [s * 0.257, h, 0]);
      tube(
        ink,
        0.021,
        [
          [-0.046, 0.104, 0],
          [-0.167, 0.082, 0.011],
          [-0.245, 0.293, 0],
          [-0.209, h * 0.77, 0],
          [0.156, h * 0.83, 0],
          [0.192, 0.201, 0.021],
        ],
        12,
      );
      at(
        0,
        0.315,
        0.091,
        () => {
          button(brass, 0, 0, 0, 0.118, 0.072);
          button(cream, 0, 0, 0.043, 0.093, 0.024);
          rod(red, 0.012, [0, -0.029, 0.058], [0.057, 0.049, 0.058]);
        },
        0,
        -0.568,
      );
    });
  }
  finish("Helmet stands and pump display");

  // Two deep window reveals. The hills, cloud banks, distant windmills and
  // glints are layered inside the frames so the views survive the cutaway.
  function windowBay(x, east) {
    at(x, 1.945, 0.174, () => {
      panel(cedar, 0, 0, 0, 2.03, 1.93, 0.152, 0.116);
      panel(maple, 0, 0, 0.086, 1.919, 1.814, 0.093, 0.074);
      const k = point(0xfff7c2, -0.869, -0.814, 0.146, 0, 0, 1, 1.33);
      point(0xfff7c2, 0.869, -0.814, 0.146, 0, 0, 1, 1.33);
      point(0x50b9eb, 0.869, 0.811, 0.146, 0, 0, 1, 1.28);
      point(0x50b9eb, -0.869, 0.811, 0.146, 0, 0, 1, 1.28);
      quad(k, k + 1, k + 2, k + 3);
      for (const s of both)
        for (let i = 0; i < 3; i++) {
          const t = 0.42 * s + (i - 1) * 0.169;
          oval(
            white,
            t,
            0.384 + s * (east ? -0.169 : 0.108) - (i === 1 ? 0 : 0.038),
            0.161,
            0.193,
            i === 1 ? 0.136 : 0.083,
            0.017,
          );
        }
      for (let i = 0; i < 3; i++) {
        // Build up from the sill. Each short span retains its winding after
        // the compiler rounds the heights to 1/768 of a tile.
        const c = [0x63c8b8, 0x85c435, 0x309a63][i],
          depth = 0.179 + i * 0.013;
        for (let j = 0; j <= 24; j++) {
          const u = j / 12 - 1;
          const rise = -0.095 - i * 0.198 + 0.124 * sin(3.9 * u + i * 2.2 + x) + 0.044 * cos(7 * u + i * 5);
          const base = point(c, 0.868 * u, -0.814, depth, 0, 0, 1, 0.69);
          point(c, 0.868 * u, rise, depth, 0, 0, 1, 1.52);
          if (j) quad(base - 2, base, base + 1, base - 1);
        }
      }
      const u = east ? 0.445 : -0.423;
      cut(white, 0.213, [
        [u - 0.035, -0.389],
        [u + 0.035, -0.389],
        [u + 0.014, 0.104],
        [u - 0.014, 0.104],
      ]);
      for (let j = 0; j < 3; j++)
        at(
          u,
          0.104,
          0.22,
          () => {
            cut(white, 0, [
              [-0.007, 0],
              [-0.044, 0.187],
              [-0.005, 0.343],
              [0.009, 0.117],
            ]);
          },
          0,
          0,
          (tau * j) / 3 + x,
        );
      button(red, u, 0.104, 0.227, 0.041, 0.018, 8);
      for (const s of both) {
        for (let i = 0; i < 3; i++) {
          const h = 0.211 + random() * 0.19;
          oval(
            i === 1 ? 0x3d9338 : 0x7dc930,
            s * (0.797 - i * 0.123),
            -0.788 + h * 0.417,
            0.225,
            0.106,
            h,
            0.019,
          );
        }
        slab(honey, s * 0.88, 0, 0.2, 0.064, 1.754, 0.135);
        stripe(0xc8f6ed, s * 0.6, 0.057, 0.258, 0.071, 0.802, 0.118, 1.24);
      }
      slab(cream, 0, 0.554, 0.252, 1.802, 0.057, 0.101);
      slab(cream, 0.011, 0, 0.252, 0.058, 1.736, 0.093);
      slab(oak, 0, -0.864, 0.231, 2.102, 0.114, 0.388, 0.055);
      slab(maple, 0, -0.811, 0.22, 2.139, 0.067, 0.43, 0.047);
      // Scalloped racing canvas.
      for (let j = -4; j <= 4; j++) {
        const u = j * 0.218,
          c = j % 2 === 0 ? red : cream;
        at(u, 0.828, 0.28, () => slab(c, 0, 0, 0, 0.22, 0.079, 0.391, 0.023), 0, 0.347);
        panel(c, u, 0.7, 0.446, 0.22, 0.179, 0.052, 0.079);
      }
    });
  }
  // The two red handbooks face south, exactly on the two background events.
  function handbook({ x, z }, acro) {
    const desk = x - 0.474;
    windowBay(desk, acro);
    at(desk, 0, z, () => {
      for (const s of both)
        for (const t of both) {
          const u = s * 0.771,
            v = t * 0.308;
          loft(
            cedar,
            u,
            0,
            v,
            [
              [0, 0.069],
              [0.093, 0.079],
              [0.55, 0.058],
              [0.748, 0.098],
            ],
            8,
          );
          disc(brass, u, 0.115, v, 0.078, 0.059, 8);
        }
      slab(petrol, 0, 0.674, 0, 1.732, 0.256, 0.757, 0.074);
      panel(lagoon, 0, 0.682, 0.388, 1.448, 0.149, 0.049, 0.033);
      for (const s of both) button(brass, 0.41 * s, 0.679, 0.438, 0.047);
      slab(cedar, 0, 0.803, 0, 1.917, 0.129, 0.88, 0.082);
      slab(maple, 0, 0.881, 0, 1.946, 0.105, 0.924, 0.073);
      // Desk blotter, route diagram, pencil and a little pot of fresh growth.
      slab(0xd18a49, 0, 0.94, 0.015, 1.629, 0.018, 0.774, 0.051);
      at(
        -0.19,
        0.955,
        0.044,
        () => {
          slab(cream, 0, 0, 0, 0.484, 0.014, 0.566, 0.012);
          flat(0, 0.012, 0, () => {
            stripe(petrol, -0.038, 0.213, 0, 0.311, 0.036);
            for (const s of both) hoop(petrol, 0.108 * s, 0.01, 0, 0.079, 0.01, 12);
            cut(acro ? cobalt : orange, 0.003, [
              [-0.179, -0.136],
              [0.024, 0.051],
              [0.169, 0.134],
              [0.028, -0.016],
            ]);
            for (const v of [-0.186, -0.224]) stripe(cedar, 0.028, v, 0, 0.326, 0.014);
          });
          rod(orange, 0.023, [0.192, 0.038, -0.22], [0.24, 0.038, 0.18], 6);
          rod(ink, 0.013, [0.24, 0.038, 0.18], [0.247, 0.038, 0.221], 5);
        },
        acro ? 0.12 : -0.19,
      );
      plant(-0.644, 0.937, -0.133, 0.468);
    });
    at(
      x,
      0.953,
      z + 0.018,
      () => {
        slab(wine, 0, 0.031, 0, 0.589, 0.066, 0.697, 0.037);
        slab(cream, 0.016, 0.094, 0, 0.539, 0.079, 0.657, 0.024);
        slab(red, 0, 0.149, 0, 0.591, 0.047, 0.689, 0.035);
        const spine = acro ? 0x293c87 : wine;
        rod(spine, 0.089, [-0.226, 0.091, -0.339], [-0.226, 0.091, 0.339], 12);
        for (const side of both) {
          rod(brass, 0.094, [-0.226, 0.091, side * 0.226], [-0.226, 0.091, side * 0.258], 12);
          flat(0, 0.176, 0, () =>
            cut(maple, 0, [
              [0.169, side * 0.326],
              [0.277, side * 0.326],
              [0.277, side * 0.218],
            ]),
          );
        }
        flat(0.033, 0.177, 0, () => {
          for (const s of both) stripe(gold, -0.006, s * 0.254, 0, 0.313, 0.022);
          if (acro) star(white, 0, 0.011, 0, 0.181);
          else bolt(white, 0, 0.371);
          stripe(acro ? cobalt : gold, 0.152, -0.367, -0.092, 0.076, 0.174);
        });
      },
      acro ? -0.072 : 0.071,
    );
    finish(acro ? "Acro Bike Handbook" : "Mach Bike Handbook");
  }
  for (const event of signs) handbook(event, event.x === 11);

  // The gap between the handbook tables is also solid at (9,1).
  // A floor planter under the mullion closes the apparent third aisle.
  at(9.024, 0, 0.988, () => {
    disc(cedar, 0, 0.053, 0, 0.332, 0.101, 16);
    loft(
      petrol,
      0,
      0,
      0,
      [
        [0.093, 0.272],
        [0.149, 0.32],
        [0.534, 0.389],
        [0.622, 0.347],
      ],
      16,
    );
    disc(lagoon, 0, 0.542, 0, 0.407, 0.114, 16);
    disc(gold, 0, 0.598, 0, 0.404, 0.034, 16);
    disc(plum, 0, 0.625, 0, 0.337, 0.039, 16);
    plant(0, 0.247, 0, 1.214);
    for (let j = 0; j < 3; j++) {
      const x = (j - 1) * 0.182,
        y = j === 1 ? 1.548 : 1.354;
      rod(0x3b8d4d, 0.019, [0, 0.627, 0], [x, y, 0.08]);
      at(
        x,
        y,
        0.08,
        () => {
          for (let i = 0; i < 5; i++)
            oval(
              j === 1 ? cream : orange,
              0.08 * sin((i * tau) / 5),
              0.08 * cos((i * tau) / 5),
              0,
              0.064,
              0.067,
              0.047,
              7,
            );
          oval(gold, 0, 0, 0.04, 0.058, 0.056, 0.039, 7);
        },
        x,
        -0.743,
        j,
      );
    }
  });
  finish("Window planter");

  // Enamel race plate. The slanted block letters are small cut metal shapes
  // on the face, including the two punched counters in the R and D.
  function fascia() {
    panel(plum, 0, 0, 0, 3.866, 0.931, 0.189, 0.216);
    panel(brass, 0, 0, 0.087, 3.793, 0.846, 0.109, 0.195);
    panel(pine, 0, 0, 0.145, 3.702, 0.757, 0.083, 0.175);
    for (const s of both) {
      button(cream, s * 1.709, 0, 0.194, 0.044, 0.011, 8);
      for (let j = 0; j < 3; j++)
        stripe(j === 1 ? gold : red, s * (1.222 + j * 0.139), 0, 0.199, 0.093, 0.441 - j * 0.066, 0.072);
    }
    const glyphs = [
      [
        [0, 0],
        [0, 12],
        [8, 12],
        [10, 10],
        [10, 6],
        [7, 4],
        [10, 0],
        [6, 0],
        [3, 4],
        [3, 0],
      ],
      [
        [0, 12],
        [3.6, 12],
        [5.2, 7],
        [7.3, 12],
        [11, 12],
        [6.7, 4.4],
        [6.7, 0],
        [3.4, 0],
        [3.4, 4.4],
      ],
      [
        [0, 0],
        [0, 12],
        [7, 12],
        [10, 9],
        [10, 3],
        [7, 0],
      ],
      [
        [0, 0],
        [0, 12],
        [9, 12],
        [9, 9.4],
        [3.2, 9.4],
        [3.2, 7.3],
        [8, 7.3],
        [8, 4.7],
        [3.2, 4.7],
        [3.2, 2.6],
        [9, 2.6],
        [9, 0],
      ],
      [
        [0, 0],
        [0, 12],
        [3.4, 12],
        [3.4, 3],
        [9, 3],
        [9, 0],
      ],
    ];
    for (let j = 0; j < glyphs.length; j++) {
      const offset = [-29, -17, -4, 8, 19][j];
      const shape = (points, dy) =>
        points.map(([x, y]) => [(offset + x + 0.17 * (y - 6)) * 0.036, (y - 6) * 0.039 + dy]);
      cut(red, 0.201, shape(glyphs[j], -0.043));
      cut(white, 0.209, shape(glyphs[j], 0), 1.59);
      if (j === 0)
        cut(
          pine,
          0.217,
          shape(
            [
              [3, 6.87],
              [3, 9.42],
              [6.78, 9.42],
              [6.78, 6.87],
            ],
            0,
          ),
        );
      if (j === 2)
        cut(
          pine,
          0.217,
          shape(
            [
              [3.3, 2.78],
              [3.3, 9.22],
              [5.45, 9.22],
              [6.62, 8.1],
              [6.62, 3.9],
              [5.45, 2.78],
            ],
            0,
          ),
        );
    }
  }
  at(3.741, 2.57, 0.396, fascia, 0, -0.313);

  // Bare frames pinned up over the counter match the north-wall parts display.
  panel(honey, 3.74, 1.474, 0.134, 3.942, 1.24, 0.139, 0.098);
  panel(0x217474, 3.74, 1.48, 0.204, 3.793, 1.108, 0.084, 0.069);
  for (let j = 0; j < 2; j++) {
    const x = 2.517 + j * 1.269;
    at(
      x,
      1.442,
      0.364,
      () => {
        const paint = j ? orange : sky;
        const rear = [-0.53, -0.21, 0],
          seat = [-0.215, 0.171, 0],
          hub = [-0.092, -0.239, 0];
        const neck = [0.371, 0.209, 0],
          fork = [0.412, 0.079, 0];
        for (const [a, b] of [
          [rear, seat],
          [rear, hub],
          [seat, hub],
          [seat, neck],
          [hub, fork],
          [neck, fork],
        ])
          rod(paint, 0.038, a, b);
        tube(chrome, 0.027, [fork, [0.468, -0.142, 0], [0.547, -0.246, 0]], 4);
        rod(chrome, 0.031, seat, [-0.25, 0.322, 0]);
        rod(ink, 0.043, [-0.342, 0.313, 0], [-0.117, 0.313, 0]);
        hoop(chrome, hub[0], hub[1], 0, 0.079, 0.022, 12);
        for (const s of both) button(brass, s * 0.236, 0.159, -0.033, 0.046, 0.183, 8);
      },
      0,
      0,
      j ? 0.091 : -0.045,
    );
  }
  for (const y of [1.296, 1.756]) {
    tube(
      chrome,
      0.034,
      [
        [4.61, y, 0.391],
        [4.788, y, 0.387],
        [4.942, y - 0.125, 0.38],
        [5.189, y - 0.125, 0.387],
        [5.372, y, 0.397],
        [5.582, y, 0.394],
      ],
      10,
    );
    for (const x of [4.718, 5.48]) rod(ink, 0.053, [x - 0.102, y, 0.392], [x + 0.102, y, 0.392]);
    button(brass, 5.069, y - 0.153, 0.348, 0.068, 0.267);
  }

  // An island of tools behind the till. Lamp with jointed arms, shadowed hood,
  // a vise with a screw and jaws, and a peg rail hung with service wrenches.
  function spanner(c) {
    hoop(c, 0, -0.224, 0, 0.063, 0.026, 10);
    rod(c, 0.039, [0, -0.161, 0], [0, 0.16, 0]);
    hoop(c, 0, 0.207, 0, 0.095, 0.039, 12, PI * 0.746, PI * 1.507);
  }
  function workbench() {
    panel(cedar, 0, 1.973, 0.188, 1.863, 1.929, 0.164, 0.12);
    panel(0x935037, 0, 1.949, 0.27, 1.707, 1.743, 0.082, 0.096);
    for (let j = -5; j <= 5; j++)
      for (let k = 0; k < 9; k++) {
        const x = j * 0.149,
          y = 1.288 + k * 0.17;
        stripe(plum, x, y, 0.317, 0.03, 0.037);
        stripe(honey, x, y - 0.022, 0.317, 0.028, 0.009);
      }
    for (let i = 0; i < 3; i++) {
      const x = -0.612 + i * 0.306;
      button(brass, x, 2.591, 0.379, 0.037, 0.163, 8);
      at(
        x,
        2.322 + i * 0.033,
        0.424,
        () => spanner(i === 2 ? brass : chrome),
        0,
        0,
        -0.036,
        1.183 - i * 0.176,
      );
    }
    // A looped spare tyre and a folded shop rag on the parts rail.
    hoop(rubber, 0.499, 2.287, 0.41, 0.292, 0.062);
    hoop(0x636073, 0.499, 2.287, 0.464, 0.283, 0.014);
    button(brass, 0.5, 2.52, 0.389, 0.042, 0.21);
    slab(pine, 0, 1.81, 0.397, 1.731, 0.081, 0.258);
    for (let j = 0; j < 4; j++) {
      const x = -0.614 + j * 0.188;
      rod(chrome, 0.016, [x, 1.274, 0.451], [x, 1.817, 0.451]);
      rod([red, gold, red, petrol][j], 0.06, [x, 1.817, 0.451], [x, 1.981, 0.451]);
    }
    panel(lagoon, 0.324, 1.576, 0.519, 0.428, 0.572, 0.072, 0.045);
    for (let i = 0; i < 3; i++) stripe(mint, 0.318, 1.354 + i * 0.052, 0.559, 0.417, 0.021);
    slab(ink, 0, 0.09, 0.981, 1.766, 0.171, 0.848, 0.099);
    slab(petrol, 0, 0.546, 0.968, 1.852, 0.86, 0.903, 0.089);
    for (let i = 0; i < 3; i++) {
      const h = 0.279 + i * 0.251;
      panel(lagoon, 0, h, 1.434, 1.663, 0.212, 0.053, 0.043);
      rod(chrome, 0.027, [-0.37, h, 1.49], [0.37, h, 1.49]);
    }
    slab(cedar, 0, 1.002, 0.977, 1.948, 0.152, 1.035, 0.091);
    slab(honey, 0, 1.083, 0.978, 1.916, 0.075, 0.983, 0.089);
    contact(honey, -0.67, 1.123, 0.851, 0.25, 0.246);
    contact(honey, 0.522, 1.123, 1.17, 0.321, 0.262);
    // Swivelling blue bench vise, bolted down on a circular foot.
    at(
      0.522,
      1.12,
      1.17,
      () => {
        disc(ink, 0, 0.026, 0, 0.227, 0.054);
        disc(petrol, 0, 0.092, 0, 0.192, 0.103);
        slab(lagoon, 0, 0.18, 0, 0.41, 0.131, 0.23, 0.03);
        for (const s of both) {
          slab(petrol, s * 0.168, 0.259, 0, 0.104, 0.225, 0.279, 0.041);
          slab(chrome, s * 0.147, 0.366, 0, 0.122, 0.063, 0.319, 0.019);
        }
        rod(chrome, 0.048, [-0.241, 0.18, 0], [0.306, 0.18, 0]);
        rod(gunmetal, 0.022, [0.275, 0.043, 0.057], [0.275, 0.344, -0.061]);
        for (const s of both) oval(red, 0.275, 0.193 + s * 0.15, -s * 0.061, 0.042, 0.042, 0.042, 8);
      },
      -0.276,
    );
    disc(pine, -0.67, 1.167, 0.851, 0.189, 0.092);
    for (const s of both) {
      rod(petrol, 0.027, [-0.675 + s * 0.042, 1.194, 0.832], [-0.784 + s * 0.042, 1.831, 0.697]);
      rod(petrol, 0.027, [-0.784, 1.831, 0.697 + s * 0.054], [-0.394, 2.146, 1.004 + s * 0.054]);
    }
    for (const a of [
      [-0.784, 1.831, 0.697],
      [-0.394, 2.146, 1.004],
    ])
      button(gold, ...a, 0.072, 0.155, 8);
    at(
      -0.313,
      2.005,
      1.029,
      () => {
        loft(
          red,
          0,
          0,
          0,
          [
            [-0.115, 0.224],
            [-0.035, 0.211],
            [0.079, 0.112],
            [0.149, 0.071],
          ],
          16,
        );
        disc(maple, 0, -0.116, 0, 0.227, 0.038, 16);
        oval(white, 0, -0.13, 0, 0.126, 0.09, 0.126);
      },
      0,
      -0.211,
      0.513,
    );
    // A chainring under repair, with a loose spanner and locknuts.
    flat(-0.163, 1.15, 1.156, () => {
      hoop(gunmetal, 0, 0, 0, 0.157, 0.027, 16);
      for (let i = 0; i < 5; i++)
        rod(gunmetal, 0.021, [0, 0, 0], [0.147 * cos((i * tau) / 5), 0.147 * sin((i * tau) / 5), 0], 4);
      button(brass, 0, 0, 0, 0.052, 0.054, 8);
      at(-0.32, 0.023, 0, () => spanner(chrome), 0, 0, -0.415, 0.732);
      for (const x of [0.204, 0.297]) hoop(ink, x, 0.213, 0.002, 0.036, 0.016, 6);
    });
  }
  at(0.536, 0, 0, workbench);
  finish("Repair bay · lamp, vise, parts and frame rail");

  // Low returns below the hanging frames. Stock bins keep the solid row
  // behind the three walkable staff tiles visually distinct from the floor.
  slab(cedar, 4.017, 0.324, 0.885, 2.972, 0.626, 1.073, 0.08);
  slab(oak, 4.017, 0.639, 0.886, 3.008, 0.102, 1.081, 0.067);
  slab(honey, 4.017, 0.701, 0.872, 2.974, 0.059, 1.048, 0.062);
  for (let i = 0; i < 3; i++) {
    const u = 2.995 + i * 0.991;
    panel(petrol, u, 0.349, 1.435, 0.904, 0.497, 0.071, 0.038);
    panel(brass, u, 0.394, 1.476, 0.324, 0.151, 0.029, 0.025);
    stripe(cream, u, 0.392, 1.496, 0.25, 0.09);
    rod(ink, 0.023, [u - 0.092, 0.228, 1.492], [u + 0.092, 0.228, 1.492]);
  }
  for (let i = 0; i < 4; i++) {
    const u = 2.873 + 0.263 * i;
    contact(honey, u, 0.733, 1.047, 0.13, 0.189);
    loft(
      i % 2 ? red : pine,
      u,
      0.729,
      1.047,
      [
        [0, 0.109],
        [0.22, 0.109],
        [0.273, 0.062],
        [0.356, 0.054],
      ],
      9,
    );
    disc(cream, u, 0.902, 1.047, 0.114, 0.106, 9);
    disc(i % 2 ? pine : gold, u, 1.077, 1.047, 0.064, 0.065, 9);
  }
  for (let i = 0; i < 3; i++)
    slab([pine, cream, lagoon][i], 4.34, 0.782 + i * 0.084, 0.981, 0.667 - i * 0.047, 0.101, 0.413, 0.046);
  contact(honey, 5.129, 0.733, 0.942, 0.259, 0.243);
  plant(5.129, 0.731, 0.942, 0.794);

  // L-shaped sales counter. The swing gate at (5,3) stays closed.
  slab(pine, 2, 0.424, 1.521, 0.876, 0.841, 2.187, 0.083);
  slab(cedar, 2, 0.83, 1.513, 0.94, 0.129, 2.21, 0.073);
  slab(honey, 2, 0.934, 1.54, 0.948, 0.104, 2.24, 0.072);
  slab(ink, 3, 0.098, 3, 2.746, 0.185, 0.747, 0.074);
  slab(petrol, 3, 0.424, 3, 2.793, 0.626, 0.804, 0.076);
  panel(lagoon, 3, 0.425, 3.401, 2.527, 0.53, 0.065, 0.09);
  panel(pine, 3, 0.423, 3.44, 1.755, 0.469, 0.028, 0.183);
  at(3, 0.426, 3.473, () => badge(cream, maple, red, 0.428));
  for (const s of both) {
    slab(oak, 3 + 1.322 * s, 0.382, 3, 0.173, 0.748, 0.864, 0.052);
    for (const x of [0.963, 1.117]) button(brass, 3 + s * x, 0.429, 3.445, 0.044, 0.047, 8);
  }
  slab(cedar, 3, 0.748, 3, 2.913, 0.117, 0.917, 0.088);
  slab(honey, 3, 0.829, 3, 2.946, 0.117, 0.951, 0.094);
  slab(maple, 3, 0.876, 2.994, 2.883, 0.047, 0.868, 0.071);
  for (let i = 0; i < 16; i++) {
    const x = 1.623 + random() * 2.198,
      z = 2.637 + random() * 0.722;
    flat(x, 0.902, z, () =>
      stripe(i % 2 ? 0xf2b762 : 0xffda91, 0.236, 0, 0, 0.168 + random() * 0.377, 0.009, 0.034),
    );
  }
  // Flat slats at the closed gate are deliberately lower than the counter top.
  for (const x of [4.539, 5.462]) {
    slab(pine, x, 0.397, 3, 0.118, 0.792, 0.705);
    for (const z of [2.773, 3.227]) button(brass, x, 0.588, z, 0.089, 0.102, 8);
  }
  slab(cedar, 5, 0.644, 3, 0.831, 0.061, 0.746, 0.041);
  for (let j = 0; j < 4; j++)
    slab(j % 2 ? honey : oak, 5, 0.702, 2.714 + j * 0.193, 0.836, 0.119, 0.183, 0.036);
  for (const s of both) {
    slab(brass, 5 + s * 0.397, 0.774, 3, 0.067, 0.065, 0.719, 0.024);
    for (const t of both) disc(cream, 5 + s * 0.397, 0.812, 3 + t * 0.254, 0.022, 0.019, 8);
  }
  // Cream mechanical till with a receipt feed, stepped keys, customer display
  // and drawer lock. The key bank slopes up towards the paper roll.
  at(2, 0.991, 1.979, () => {
    slab(pine, 0, 0.099, 0, 0.731, 0.193, 0.753, 0.085);
    panel(lagoon, 0, 0.106, 0.382, 0.618, 0.125, 0.036, 0.038);
    button(brass, 0, 0.113, 0.414, 0.047);
    slab(cream, 0, 0.247, 0, 0.72, 0.122, 0.714, 0.069);
    slab(cream, 0, 0.403, -0.184, 0.694, 0.301, 0.397, 0.093);
    slab(white, 0, 0.546, -0.193, 0.647, 0.069, 0.34, 0.071);
    panel(pine, 0.128, 0.438, 0.022, 0.303, 0.124, 0.036, 0.023);
    for (let i = 0; i < 3; i++) stripe(mint, 0.071 + 0.064 * i, 0.442, 0.044, 0.029, 0.068);
    rod(ink, 0.086, [-0.284, 0.577, -0.219], [-0.041, 0.577, -0.219]);
    rod(white, 0.084, [-0.26, 0.583, -0.219], [-0.062, 0.583, -0.219]);
    at(-0.16, 0.603, -0.126, () => slab(white, 0, 0, 0, 0.19, 0.012, 0.217, 0.005), 0, 0.491);
    at(
      0,
      0.335,
      0.156,
      () => {
        slab(gunmetal, 0, 0, 0, 0.609, 0.063, 0.371, 0.04);
        for (let j = 0; j < 3; j++)
          for (let i = -2; i <= 2; i++)
            disc(
              i === 2 ? (j === 2 ? red : gold) : cream,
              i * 0.112,
              0.045,
              j * 0.101 - 0.104,
              0.039,
              0.033,
              8,
            );
      },
      0,
      0.327,
    );
  });
  contact(honey, 1.97, 0.99, 0.907, 0.27, 0.241);
  plant(1.97, 0.986, 0.907, 0.739);
  slab(cedar, 3.188, 0.916, 2.977, 0.994, 0.027, 0.61, 0.059);
  slab(pine, 3.188, 0.935, 2.977, 0.96, 0.021, 0.58, 0.051);
  at(
    3.132,
    0.961,
    2.97,
    () => {
      slab(cream, 0, 0, 0, 0.522, 0.017, 0.417, 0.01);
      flat(0, 0.014, 0, () => {
        stripe(red, -0.072, 0.139, 0, 0.27, 0.032);
        for (let i = 0; i < 4; i++) stripe(oak, 0, 0.046 - i * 0.053, 0, 0.377 - (i % 2) * 0.047, 0.013);
      });
      rod(orange, 0.023, [0.167, 0.026, 0.193], [0.283, 0.026, -0.175]);
    },
    0.147,
  );
  contact(maple, 4.074, 0.905, 3.041, 0.278, 0.247);
  disc(plum, 4.074, 0.947, 3.041, 0.183, 0.086);
  loft(brass, 4.074, 0.989, 3.041, [
    [0, 0.159],
    [0.046, 0.143],
    [0.111, 0.089],
    [0.119, 0.05],
  ]);
  disc(gold, 4.074, 1.134, 3.041, 0.043, 0.08);
  oval(maple, 4.074, 1.177, 3.041, 0.073, 0.031, 0.073);
  finish("Sales counter · till and service gate");
}
