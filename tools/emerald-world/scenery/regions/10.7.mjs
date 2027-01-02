// LAYOUT_MART, dressed as Mauville's market for riders. The cartridge fixes the
// counter, the wall bays, the centre stand and the east stand. What they carry is local:
// touring bags, helmets, bottles, tyres and lamps beside the usual medicine.
export const name = "Mauville City · Poké Mart";
export const indoor = true;
export const actors = { 1: 8, 2: 7, 3: 3 }; // clerk, expert, shopper

const { PI, sin, cos, min, max, abs, exp, sqrt, hypot, sign } = Math;
const tau = PI * 2,
  half = PI / 2,
  both = [-1, 1];
const ink = 0x212436,
  rubber = 0x292339,
  gunmetal = 0x435771,
  chrome = 0xb3d1da;
const night = 0x202c62,
  navy = 0x2b3f8c,
  cobalt = 0x3963d2,
  sky = 0x52cdeb;
const petrol = 0x146b78,
  lagoon = 0x169f96,
  mint = 0x86dfc2;
const plum = 0x562f3c,
  cedar = 0x984638,
  oak = 0xc37038,
  honey = 0xee9c47,
  maple = 0xffcd7c;
const cream = 0xffebbc,
  white = 0xfffae6,
  brass = 0xe18a2e,
  gold = 0xffc321,
  saffron = 0xffae17;
const orange = 0xf37b27,
  red = 0xe92e29,
  wine = 0x95283f,
  violet = 0x8a55d6,
  leafy = 0x4c9f43;

export default function mauvilleMart({ T, root, map, random }) {
  const { width, height, warps } = map;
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
  let lightingBike = false;
  function point(c, x, y, z, nx, ny, nz, value = 1) {
    p.set(x, y, z).applyMatrix4(frame);
    n.set(nx, ny, nz).transformDirection(frame);
    tint.set(c);
    // Cool contact, golden shoulders and a narrow reflection along polished tubing.
    let l = value * (0.91 + 0.12 * n.y + 0.055 * n.z) * (1 - 0.22 * exp(-max(0, p.y) * 5));
    if (c === chrome || c === brass) l *= 0.87 + 0.58 * max(0, cos(7 * n.x - 3 * n.z)) ** 6;
    // Paired spots rake in from the sash, picking up the chrome and tyres.
    if (lightingBike) {
      const dx = abs(p.x - 4) - (0.63 + 0.44 * (p.y - 0.45));
      const beam = exp(-4 * dx * dx - 6 * (p.z - 0.91) ** 2) * max(0, 0.66 + 0.34 * n.y);
      tint.multiplyScalar(1 + 0.49 * beam);
      tint.r += 0.068 * beam;
      tint.g += 0.034 * beam;
    }
    rgb.push(tint.r * l, tint.g * (0.95 * l + 0.05), tint.b * (0.8 * l + 0.2));
    norm.push(n.x, n.y, n.z);
    return pos.push(p.x, p.y, p.z) / 3 - 1;
  }
  function finish(label, floor = false) {
    // Mirrored details and extruded shapes arrive with either winding. Settle
    // each triangle against its own vertex normals before it is packed.
    const a = new T.Vector3(),
      b = new T.Vector3(),
      c = new T.Vector3(),
      mean = new T.Vector3();
    for (let i = 0; i < index.length; i += 3) {
      const [u, v, w] = [index[i] * 3, index[i + 1] * 3, index[i + 2] * 3];
      a.fromArray(pos, u);
      b.fromArray(pos, v).sub(a);
      c.fromArray(pos, w).sub(a);
      mean.fromArray(norm, u).add(a.fromArray(norm, v)).add(a.fromArray(norm, w));
      if (b.cross(c).dot(mean) < 0) [index[i + 1], index[i + 2]] = [index[i + 2], index[i + 1]];
    }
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
      steps = r > 0.08 ? 5 : r > 0.036 ? 3 : 2,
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
  // Soft goods: a superellipsoid, square enough to hold a printed panel on its face.
  function puff(c, x, y, z, w, h, d, e = 0.42, sides = 16, rings = 8) {
    const pow = (v, k) => sign(v) * abs(v) ** k,
      start = pos.length / 3;
    for (let j = 0; j <= rings; j++) {
      const b = -half + (PI * j) / rings,
        cb = max(1e-4, cos(b)),
        sb = sin(b);
      for (let i = 0; i < sides; i++) {
        const a = (tau * (i + 0.5)) / sides,
          u = sin(a),
          v = cos(a);
        point(
          c,
          x + w * 0.5 * cb ** e * pow(u, e),
          y + h * 0.5 * pow(sb, e),
          z + d * 0.5 * cb ** e * pow(v, e),
          (cb ** (2 - e) * pow(u, 2 - e)) / w,
          pow(sb, 2 - e) / h,
          (cb ** (2 - e) * pow(v, 2 - e)) / d,
          0.9 + 0.16 * sb,
        );
      }
      if (j) join(start + (j - 1) * sides, start + j * sides, sides);
    }
  }
  // Raised signwriting with a rolled edge and a darker return.
  function relief(face, side, contour, hole, depth, bevel = 0.02) {
    const shape = new T.Shape(contour.map(([x, y]) => new T.Vector2(x, y)));
    if (hole) shape.holes.push(new T.Path(hole.map(([x, y]) => new T.Vector2(x, y))));
    const g = new T.ExtrudeGeometry(shape, {
      depth,
      bevelSize: bevel,
      bevelThickness: bevel,
      bevelSegments: 2,
      curveSegments: 4,
    });
    const { position: a, normal: b } = g.attributes;
    for (let i = 0; i < a.count; i++)
      index.push(
        point(
          b.getZ(i) > 0.9 ? face : side,
          a.getX(i),
          a.getY(i),
          a.getZ(i),
          b.getX(i),
          b.getY(i),
          b.getZ(i),
        ),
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
    const a = phase + 1.1;
    rod(
      orange,
      0.017,
      [x + 0.6 * r * cos(a), y + 0.6 * r * sin(a), 0.023],
      [x + 0.6 * r * cos(a + 0.38), y + 0.6 * r * sin(a + 0.38), 0.023],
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
    rod(paint, 0.054, crank, fork, 8);
    rod(paint, 0.056, fork, crown, 8);
    for (const [t, c, w] of [
      [0.47, white, 0.115],
      [0.59, rim, 0.055],
      [0.67, white, 0.025],
    ]) {
      const along = (u) => [crank[0] + u * (fork[0] - crank[0]), crank[1] + u * (fork[1] - crank[1]), 0];
      rod(c, 0.057, along(t), along(t + w), 8);
    }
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
        rod(rim, 0.032, [0.37, h - 0.106, s * 0.228], [0.43, h - 0.106, s * 0.227]);
        rod(chrome, 0.015, [0.53, h + 0.065, s * 0.203], [0.586, h - 0.039, s * 0.207]);
      }
    }
    // A stoppered bottle in a sprung cage inside the road frame.
    if (!stunt)
      at(
        -0.064,
        0.459,
        0.026,
        () => {
          loft(
            cream,
            0,
            0,
            0,
            [
              [0, 0.056],
              [0.164, 0.061],
              [0.195, 0.044],
              [0.214, 0.045],
            ],
            10,
          );
          disc(lagoon, 0, 0.137, 0, 0.063, 0.065, 10);
          disc(cobalt, 0, 0.219, 0, 0.049, 0.032, 10);
          disc(ink, 0, 0.244, 0, 0.023, 0.022, 8);
          tube(
            chrome,
            0.012,
            [
              [-0.088, 0.043, 0],
              [-0.052, 0.079, 0.056],
              [0.046, 0.08, 0.058],
              [0.061, 0.008, 0],
              [0, -0.012, 0],
              [-0.078, 0.007, 0],
            ],
            8,
            5,
          );
        },
        0,
        0,
        0.244,
      );
    const brake = stunt ? [0.421, h + 0.105, 0.171] : [0.5, h + 0.024, 0.206];
    if (stunt) rod(gunmetal, 0.013, brake, [0.495, h + 0.058, 0.204], 5);
    tube(ink, 0.009, [brake, [0.613, h - 0.076, 0.115], [0.555, 0.693, 0.078], [0.42, 0.61, 0.064]], 8, 4);
  }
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

  // Vented road helmet, resting on its rim with the straps gathered below.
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

  // ---------------------------------------------------------------- luggage
  // Every bag stands on its base with its printed face to +z.
  function mark(x, y, z, r, c = red) {
    at(x, y, z, () => {
      button(ink, 0, 0, 0, r, 0.022, 24);
      for (const s of both)
        cut(
          s > 0 ? c : white,
          0.0135,
          Array.from({ length: 13 }, (_, i) => {
            const a = 0.16 + (i * (PI - 0.32)) / 12;
            return [r * 0.83 * cos(a), s * r * 0.83 * sin(a)];
          }),
        );
      button(ink, 0, 0, 0.015, r * 0.36, 0.012, 16);
      button(white, 0, 0, 0.023, r * 0.22, 0.012, 14);
    });
  }
  function buckle(x, y, z, size = 1) {
    at(
      x,
      y,
      z,
      () => {
        slab(brass, 0, 0, 0, 0.062, 0.07, 0.026, 0.012);
        stripe(ink, 0, 0, 0.0135, 0.03, 0.034);
      },
      0,
      0,
      0,
      size,
    );
  }
  function backpack(c, dark, trim, emblem) {
    puff(dark, 0, 0.28, -0.03, 0.5, 0.56, 0.29, 0.5);
    puff(c, 0, 0.27, 0.015, 0.47, 0.49, 0.29, 0.5);
    // Lid folds over the front and is held by two webbing straps.
    puff(trim, 0, 0.475, 0.035, 0.49, 0.2, 0.32, 0.55, 16, 6);
    puff(dark, 0, 0.16, 0.15, 0.36, 0.25, 0.13, 0.4);
    puff(c, 0, 0.17, 0.165, 0.335, 0.225, 0.13, 0.4);
    tube(
      gold,
      0.008,
      [
        [-0.13, 0.245, 0.225],
        [0, 0.252, 0.234],
        [0.13, 0.245, 0.225],
      ],
      4,
      4,
    );
    for (const s of both) {
      tube(
        dark,
        0.02,
        [
          [s * 0.125, 0.47, -0.13],
          [s * 0.125, 0.572, -0.05],
          [s * 0.127, 0.575, 0.09],
          [s * 0.129, 0.54, 0.172],
          [s * 0.13, 0.46, 0.212],
          [s * 0.128, 0.36, 0.185],
          [s * 0.122, 0.27, 0.222],
        ],
        12,
        5,
      );
      buckle(s * 0.128, 0.375, 0.205, 0.95);
      // Padded shoulder straps, just visible round the back edge.
      tube(
        trim,
        0.028,
        [
          [s * 0.11, 0.52, -0.14],
          [s * 0.19, 0.42, -0.2],
          [s * 0.2, 0.22, -0.2],
          [s * 0.17, 0.07, -0.13],
        ],
        7,
        6,
      );
      puff(dark, s * 0.243, 0.15, 0.015, 0.1, 0.2, 0.17, 0.55, 10, 6);
    }
    loft(
      chrome,
      0.252,
      0.12,
      0.015,
      [
        [0, 0.039],
        [0.2, 0.041],
        [0.23, 0.028],
      ],
      10,
    );
    disc(trim, 0.252, 0.366, 0.015, 0.034, 0.04, 10);
    tube(
      dark,
      0.017,
      [
        [-0.07, 0.56, -0.05],
        [-0.045, 0.635, -0.05],
        [0.045, 0.635, -0.05],
        [0.07, 0.56, -0.05],
      ],
      7,
      5,
    );
    if (emblem === "bolt") at(0, 0.165, 0.234, () => bolt(gold, 0, 0.15));
    else mark(0, 0.163, 0.236, 0.062, emblem === "blue" ? cobalt : red);
  }
  function messenger(c, dark, trim) {
    puff(dark, 0, 0.2, 0, 0.58, 0.4, 0.2, 0.36);
    puff(c, 0, 0.235, 0.03, 0.6, 0.345, 0.19, 0.34);
    // Diagonal racing sash, stitched hem and the long shoulder strap.
    cut(
      trim,
      0.1275,
      [
        [-0.17, 0.1],
        [-0.05, 0.1],
        [0.12, 0.375],
        [0, 0.375],
      ],
      1.05,
    );
    cut(
      white,
      0.128,
      [
        [-0.025, 0.1],
        [0.01, 0.1],
        [0.18, 0.375],
        [0.145, 0.375],
      ],
      1.05,
    );
    for (let i = 0; i < 9; i++) stripe(trim, -0.232 + i * 0.058, 0.096, 0.127, 0.03, 0.008);
    for (const s of both) {
      slab(dark, s * 0.2, 0.12, 0.125, 0.05, 0.16, 0.02, 0.01);
      buckle(s * 0.2, 0.125, 0.136);
    }
    tube(
      dark,
      0.021,
      [
        [-0.285, 0.3, 0],
        [-0.22, 0.47, -0.03],
        [0, 0.56, -0.06],
        [0.22, 0.47, -0.03],
        [0.285, 0.3, 0],
      ],
      12,
      6,
    );
    slab(trim, 0, 0.562, -0.055, 0.2, 0.058, 0.08, 0.02);
  }
  function duffel(c, dark, trim) {
    at(0, 0.185, 0, () => {
      at(
        0,
        0,
        0,
        () => {
          loft(
            dark,
            0,
            0,
            0,
            [
              [-0.36, 0.12],
              [-0.345, 0.165],
              [0.345, 0.165],
              [0.36, 0.12],
            ],
            16,
          );
          loft(
            c,
            0,
            0,
            0,
            [
              [-0.315, 0.182],
              [-0.29, 0.188],
              [0.29, 0.188],
              [0.315, 0.182],
            ],
            16,
          );
          for (const s of both) {
            loft(
              trim,
              0,
              s * 0.17,
              0,
              [
                [-0.028, 0.189],
                [-0.02, 0.197],
                [0.02, 0.197],
                [0.028, 0.189],
              ],
              16,
            );
          }
        },
        0,
        0,
        half,
      );
      tube(
        gold,
        0.008,
        [
          [-0.3, 0.187, 0.02],
          [0, 0.191, 0.02],
          [0.3, 0.187, 0.02],
        ],
        2,
        4,
      );
      for (const s of both)
        tube(
          trim,
          0.018,
          [
            [-0.17, 0.03, s * 0.19],
            [-0.13, 0.2, s * 0.13],
            [0, 0.27, s * 0.05],
            [0.13, 0.2, s * 0.13],
            [0.17, 0.03, s * 0.19],
          ],
          12,
          5,
        );
      mark(0, -0.005, 0.196, 0.074);
    });
  }
  function pannier(c, dark, trim) {
    puff(dark, 0, 0.2, -0.02, 0.4, 0.4, 0.22, 0.3);
    puff(c, 0, 0.205, 0.015, 0.38, 0.37, 0.22, 0.3);
    // Waterproof roll top with a lashing strap over the fold.
    at(
      0,
      0.43,
      0,
      () => {
        disc(c, 0, 0, 0, 0.07, 0.37, 12);
        for (const s of both) disc(trim, 0, s * 0.187, 0, 0.052, 0.018, 10);
      },
      0,
      0,
      half,
    );
    for (const s of both) {
      tube(
        dark,
        0.016,
        [
          [s * 0.1, 0.5, -0.02],
          [s * 0.1, 0.46, 0.08],
          [s * 0.1, 0.3, 0.13],
          [s * 0.1, 0.06, 0.125],
        ],
        7,
        5,
      );
      buckle(s * 0.1, 0.3, 0.143, 0.9);
    }
    stripe(chrome, 0, 0.11, 0.1265, 0.34, 0.03, 0, 1.25);
    at(0, 0.215, 0.127, () => star(trim, 0, 0, 0, 0.055));
  }
  function hipbag(c, trim) {
    puff(c, 0, 0.1, 0, 0.34, 0.2, 0.16, 0.6, 14, 7);
    puff(trim, 0, 0.075, 0.05, 0.22, 0.11, 0.1, 0.5, 12, 6);
    tube(
      gold,
      0.006,
      [
        [-0.12, 0.15, 0.066],
        [0, 0.158, 0.078],
        [0.12, 0.15, 0.066],
      ],
      4,
      4,
    );
    mark(0, 0.078, 0.1, 0.04);
    for (const s of both) {
      tube(
        ink,
        0.017,
        [
          [s * 0.15, 0.11, 0],
          [s * 0.24, 0.08, 0.03],
          [s * 0.27, 0.02, 0.1],
          [s * 0.2, 0.015, 0.17],
          [s * 0.07, 0.015, 0.18],
        ],
        9,
        5,
      );
    }
    slab(brass, 0, 0.02, 0.18, 0.09, 0.03, 0.06, 0.012);
  }
  // ---------------------------------------------------------------- stock
  function ball(r, c = red, n = 14) {
    oval(c, 0, r, 0, r, r, r, n);
  }
  function bidon(c, lid) {
    loft(
      c,
      0,
      0,
      0,
      [
        [0, 0.062, 0.062, 0.75],
        [0.014, 0.073],
        [0.115, 0.073],
        [0.135, 0.062],
        [0.155, 0.062],
        [0.175, 0.073],
        [0.225, 0.072],
        [0.245, 0.056],
      ],
      12,
    );
    loft(
      white,
      0,
      0,
      0,
      [
        [0.04, 0.0755],
        [0.1, 0.0755],
      ],
      12,
    );
    loft(
      lid,
      0,
      0,
      0,
      [
        [0.243, 0.062],
        [0.275, 0.06],
        [0.29, 0.03],
        [0.315, 0.024],
        [0.325, 0.031],
        [0.345, 0.027],
      ],
      10,
    );
    stripe(ink, 0, 0.07, 0.079, 0.05, 0.02, 0.006);
  }
  function remedy(c, lid, spray) {
    loft(
      c,
      0,
      0,
      0,
      [
        [0, 0.066, 0.066, 0.7],
        [0.02, 0.082],
        [0.13, 0.084],
        [0.175, 0.07],
        [0.2, 0.04],
      ],
      12,
    );
    slab(white, 0, 0.085, 0.078, 0.1, 0.09, 0.02, 0.006);
    stripe(c, 0, 0.085, 0.089, 0.062, 0.02);
    stripe(c, 0, 0.085, 0.0895, 0.02, 0.062);
    disc(lid, 0, 0.222, 0, 0.044, 0.05, 10);
    if (spray) {
      slab(lid, -0.018, 0.268, 0, 0.14, 0.05, 0.066, 0.015);
      rod(ink, 0.014, [-0.085, 0.268, 0], [-0.108, 0.268, 0], 6);
    }
  }
  function oil(c) {
    loft(
      c,
      0,
      0,
      0,
      [
        [0, 0.07, 0.07, 0.7],
        [0.012, 0.079],
        [0.15, 0.079],
        [0.165, 0.07],
      ],
      12,
    );
    loft(
      cream,
      0,
      0,
      0,
      [
        [0.04, 0.081],
        [0.11, 0.081],
      ],
      12,
    );
    loft(
      ink,
      0,
      0,
      0,
      [
        [0.165, 0.045],
        [0.2, 0.014],
        [0.29, 0.008],
      ],
      8,
    );
    at(0, 0.075, 0.083, () => bolt(ink, 0, 0.06));
  }
  function carton(c, h = 0.2) {
    slab(c, 0, h / 2, 0, 0.19, h, 0.16, 0.012);
    slab(cream, 0, h * 0.55, 0, 0.194, h * 0.4, 0.164, 0.012);
    hoop(ink, 0, h * 0.55, 0.084, 0.028, 0.007, 12);
    stripe(gold, 0, h * 0.16, 0.0815, 0.15, 0.014);
    flat(0, h + 0.002, 0, () => stripe(cream, 0, 0, 0, 0.19, 0.035));
  }
  function bell(c) {
    disc(ink, 0, 0.012, 0, 0.064, 0.024, 14);
    loft(
      c,
      0,
      0.022,
      0,
      [
        [0, 0.08],
        [0.02, 0.08],
        [0.042, 0.072],
        [0.06, 0.054],
        [0.072, 0.03],
        [0.076, 0.01],
      ],
      16,
    );
    oval(ink, 0, 0.102, 0, 0.013, 0.013, 0.013, 6);
    rod(gunmetal, 0.009, [0.05, 0.02, 0.055], [0.088, 0.034, 0.088], 5);
    oval(red, 0.09, 0.036, 0.09, 0.018, 0.014, 0.018, 6);
  }
  function lamp(c) {
    slab(ink, 0, 0.015, 0, 0.09, 0.03, 0.07, 0.012);
    at(
      0,
      0.085,
      0,
      () => {
        loft(
          c,
          0,
          0,
          0,
          [
            [-0.07, 0.034],
            [-0.05, 0.054],
            [0.05, 0.069],
            [0.07, 0.072],
          ],
          12,
        );
        disc(chrome, 0, 0.07, 0, 0.074, 0.016, 12);
        loft(
          0xfff3a4,
          0,
          0.076,
          0,
          [
            [0, 0.06, 0.06, 1.4],
            [0.014, 0.045, 0.045, 1.55],
            [0.02, 0.012, 0.012, 1.6],
          ],
          12,
        );
        for (const u of [-0.026, 0, 0.026])
          at(u, 0.0925, 0, () => slab(orange, 0, 0, 0, 0.007, 0.008, 0.085 - abs(u) * 1.2, 0.003));
      },
      0,
      half * 0.72,
    );
  }
  function tyre(r, t, band) {
    // Laid flat: tread, coloured sidewall and a paper size wrapper.
    at(
      0,
      t,
      0,
      () => {
        hoop(0x453f5c, 0, 0, 0, r, t, 28);
        hoop(band, 0, 0, t * 0.52, r - t * 0.12, t * 0.56, 28);
      },
      0,
      -half,
    );
    loft(
      band,
      0,
      t,
      0,
      [
        [-0.02, r + t * 0.93],
        [-0.017, r + t + 0.004],
        [0.017, r + t + 0.004],
        [0.02, r + t * 0.93],
      ],
      28,
    );
  }
  function spread(items, x, y, z, step, wobble = 0.22) {
    items.forEach((draw, i) =>
      at(
        x + (i - (items.length - 1) / 2) * step,
        y,
        z + (random() - 0.5) * 0.02,
        draw,
        (random() - 0.5) * wobble,
      ),
    );
  }
  const times = (n, ...args) => Array.from({ length: n }, (_, i) => args[i % args.length]);
  const spray = () => remedy(violet, 0xff85af, true),
    superb = () => remedy(orange, gold, true);
  const antidote = () => remedy(0xe9b81a, red),
    heal = () => remedy(leafy, white);
  const drink = [
    () => bidon(red, ink),
    () => bidon(gold, cobalt),
    () => bidon(sky, ink),
    () => bidon(0x9bd04a, petrol),
  ];
  const poke = () => ball(0.098),
    great = () => ball(0.098, cobalt);
  function price(x, y, z, c, w = 0.24) {
    at(
      x,
      y,
      z,
      () => {
        slab(c, 0, 0, 0, w, 0.115, 0.03, 0.012);
        stripe(white, 0.02, 0, 0.0165, w - 0.085, 0.078);
        stripe(ink, 0.03, 0.012, 0.0175, w * 0.42, 0.017);
        stripe(brass, 0.02, -0.018, 0.0175, w * 0.34, 0.012);
      },
      0,
      -0.5,
    );
  }
  function drawer(x, y, z, w, h, c, edge) {
    panel(edge, x, y, z, w, h, 0.03, 0.035);
    panel(c, x, y, z + 0.018, w - 0.06, h - 0.06, 0.03, 0.03);
    rod(gold, 0.018, [x - w * 0.17, y, z + 0.07], [x + w * 0.17, y, z + 0.07], 8);
    for (const s of both)
      rod(brass, 0.015, [x + s * w * 0.14, y, z + 0.02], [x + s * w * 0.14, y, z + 0.07], 6);
  }
  // Broad timber top with a lighter inset and grain that runs with the board.
  function top(x, y, z, w, d, inset = maple) {
    slab(cedar, x, y - 0.075, z, w - 0.03, 0.05, d - 0.03, 0.08);
    slab(honey, x, y - 0.03, z, w, 0.07, d, 0.09);
    slab(inset, x, y + 0.006, z, w - 0.09, 0.014, d - 0.09, 0.06);
    flat(x, y + 0.0145, z, () => {
      const along = w > d;
      for (let i = 0; i < w * d * 9; i++) {
        const u = (random() - 0.5) * (along ? w - 0.45 : d - 0.45),
          v = (random() - 0.5) * ((along ? d : w) - 0.2),
          l = 0.1 + random() * 0.24;
        at(0, 0, 0, () => stripe(i % 3 ? 0xf0b264 : 0xffdf9f, u, v, 0, l, 0.008), 0, 0, along ? 0 : half);
      }
    });
  }

  // ---------------------------------------------------------------- floor
  const blocks = [];
  for (let z = 0; z < height; z++) for (let x = 0; x < width; x++) if (map.solid(x, z)) blocks.push([x, z]);
  function daylight(x, z) {
    let distance = min(x + 0.5, width - 0.5 - x, south + 0.1 - z);
    for (const [bx, bz] of blocks)
      distance = min(distance, hypot(max(abs(bx - x) - 0.45, 0), max(abs(bz - z) - 0.45, 0)));
    const shaft = exp(-1.1 * (x + 0.42 * z - 5.2) ** 2) + 0.6 * exp(-1.9 * (x + 0.42 * z - 7.1) ** 2);
    return (
      (0.93 +
        0.014 * sin(x * 3.1 + z * 2) +
        0.12 * shaft +
        0.12 * exp(-0.4 * ((x - exit) ** 2 + (z - south) ** 2))) *
      (1 - 0.36 * exp(-4.4 * distance) - 0.14 * exp(-1.4 * distance))
    );
  }
  const deep = (height - 1) / 2;
  slab(ink, middle, -0.423, deep, width + 0.32, 0.22, height + 0.24, 0.265);
  slab(night, middle, -0.272, deep, width + 0.46, 0.174, height + 0.35, 0.222);
  slab(saffron, middle, -0.163, deep, width + 0.48, 0.063, height + 0.37, 0.205);
  slab(0x8b8f9c, middle, -0.082, deep, width + 0.22, 0.15, height + 0.19, 0.15);
  finish("Enamelled foundation");

  // Hexagonal mosaic with a quiet lattice of sea-glass tiles, and the city's
  // lightning bolt inlaid where the entrance opens out.
  const hex = 0.168,
    pitchX = hex * sqrt(3),
    pitchZ = hex * 1.5,
    seal = [3.86, 4.86];
  const limit = (v, a, b) => max(a, min(b, v));
  for (let row = 0; row < Math.ceil((height - 0.4) / pitchZ) + 1; row++)
    for (let i = 0; i < Math.ceil(width / pitchX) + 1; i++) {
      const x = -0.5 + (i + (row % 2) / 2) * pitchX,
        z = 0.55 + row * pitchZ;
      if (blocks.some(([a, b]) => abs(a - x) < 0.28 && abs(b - z) < 0.28)) continue;
      const lattice = row % 4 === 0 ? i % 4 === 0 : row % 4 === 2 && i % 4 === 2;
      const c = lattice ? 0xa9d6c9 : [0xf1dfbd, 0xf3e4c8, 0xecdab8, 0xf5e6c4][Math.floor(random() * 4)];
      const start = pos.length / 3,
        paint = new T.Color(c).multiplyScalar(0.96 + random() * 0.07);
      for (const [size, gain, lift] of [
        [0.86, 1.05, 0.004],
        [0.945, 1.19, 0.002],
        [1, 0.62, 0],
      ])
        for (let k = 0; k < 6; k++) {
          const a = (k * PI) / 3 + PI / 6;
          const u = limit(x + hex * size * cos(a), -0.5, width - 0.5),
            v = limit(z + hex * size * sin(a), 0.4, south);
          point(paint, u, lift, v, 0, 1, 0, 1.18 * gain * daylight(u, v));
        }
      cap(start, 6, true);
      join(start, start + 6, 6);
      join(start + 6, start + 12, 6);
    }
  // Concentric rings carry the baked daylight across the inlay.
  const rings = [
    [0, 0xbfe6da],
    [0.35, 0xb7e1d5],
    [0.62, 0xa9d9ce],
    [0.86, 0x9fd3c9],
    [0.865, 0xffbe35],
    [0.905, 0xffbe35],
    [0.91, 0x3f62bd],
    [1.06, 0x3659b4],
    [1.065, 0xffe3a0],
    [1.09, 0xffe3a0],
  ];
  rings.forEach(([r, c], k) => {
    for (let i = 0; i < 48; i++) {
      const x = seal[0] + r * sin((i * tau) / 48),
        z = seal[1] + r * cos((i * tau) / 48);
      point(c, x, 0.008, z, 0, 1, 0, 1.2 * daylight(x, z));
    }
    if (k) join(pos.length / 3 - 96, pos.length / 3 - 48, 48);
  });
  flat(seal[0], 0.013, seal[1], () => {
    at(0.035, -0.03, 0, () => bolt(0x6fb7b4, 0, 1.36));
    at(0, 0, 0.004, () => bolt(0xffb320, 0, 1.36));
    for (let i = 0; i < 24; i++)
      at(0, 0, 0, () => stripe(i % 2 ? 0xffe3a0 : 0x86c7e0, 0, 0.985, 0, 0.1, 0.045), 0, 0, (i * tau) / 24);
  });
  finish("Hexagon mosaic with the Mauville bolt", true);

  // ---------------------------------------------------------------- shell
  for (const s of both) {
    const a = s === -1 ? -0.61 : exit + 1.01,
      b = s === -1 ? exit - 1.01 : width - 0.39;
    slab(night, (a + b) / 2, 0.087, south + 0.014, b - a, 0.205, 0.183, 0.059);
    slab(oak, (a + b) / 2, 0.17, south + 0.014, b - a + 0.036, 0.117, 0.204, 0.068);
    slab(maple, (a + b) / 2, 0.234, south + 0.014, b - a + 0.014, 0.037, 0.158, 0.039);
    const n = Math.round((b - a) / 1.5);
    for (let i = 0; i <= n; i++) {
      const x = a + 0.13 + ((b - a - 0.26) * i) / n;
      slab(cobalt, x, 0.2, south + 0.014, 0.15, 0.15, 0.232, 0.04);
      disc(gold, x, 0.283, south + 0.014, 0.043, 0.021, 10);
    }
  }
  const doorZ = warps[0].z;
  slab(ink, exit, 0.006, doorZ, 2.08, 0.012, 1.036, 0.106);
  slab(cobalt, exit, 0.013, doorZ, 2.025, 0.007, 0.995, 0.09);
  slab(gold, exit, 0.017, doorZ, 1.93, 0.007, 0.91, 0.071);
  slab(navy, exit, 0.021, doorZ, 1.88, 0.007, 0.864, 0.066);
  flat(exit, 0.028, doorZ, () => {
    cut(
      gold,
      0,
      Array.from({ length: 28 }, (_, i) => [0.34 * cos((i * tau) / 28), 0.34 * sin((i * tau) / 28)]),
    );
    cut(
      cobalt,
      0.004,
      Array.from({ length: 28 }, (_, i) => [0.295 * cos((i * tau) / 28), 0.295 * sin((i * tau) / 28)]),
    );
    at(0.012, 0, 0.008, () => bolt(white, 0, 0.47));
    for (const s of both)
      for (const [x, c] of [
        [0.47, gold],
        [0.61, white],
        [0.75, sky],
      ])
        cut(c, 0.001, [
          [s * x - s * 0.05, 0.16],
          [s * x + s * 0.02, 0.16],
          [s * x + s * 0.09, 0],
          [s * x + s * 0.02, -0.16],
          [s * x - s * 0.05, -0.16],
          [s * x + s * 0.02, 0],
        ]);
  });
  slab(brass, exit, -0.035, south + 0.056, 2.032, 0.116, 0.156, 0.052);
  for (const s of both) slab(maple, exit + s * 0.523, 0.028, south + 0.056, 0.817, 0.02, 0.05, 0.018);
  finish("Blue runner at the double exit");

  for (const s of both) {
    const x = middle + s * (width / 2 + 0.055),
      shoulder = 1.46;
    slab(night, x, 0.302, deep, 0.213, 0.604, height + 0.112, 0.068);
    slab(cobalt, x, 0.5, deep, 0.235, 0.12, height + 0.14, 0.05);
    slab(oak, x, 0.591, deep, 0.239, 0.1, height + 0.165, 0.059);
    slab(honey, x, 0.676, deep, 0.237, 0.064, height + 0.152, 0.046);
    flat(x, 0.7095, 4.7, () => {
      for (let i = 0; i < 26; i++)
        stripe(
          i % 3 ? 0xf8b25f : 0xd98238,
          (random() - 0.5) * 0.15,
          (random() - 0.5) * 5,
          0,
          0.008,
          0.15 + random() * 0.4,
        );
    });
    // Tall return beside the wall bays, swept down in one curve to the rail.
    const steps = 18;
    for (let j = 0; j <= steps; j++) {
      const t = j / steps,
        z = 0.2 + 1.95 * t,
        y = 1.95 + 1.24 * cos(PI * t),
        slope = (1.24 * PI * sin(PI * t)) / 1.95;
      const start = pos.length / 3;
      for (const [u, h, nx, ny, c] of [
        [-0.1, -y + 0.05, -1, 0, night],
        [-0.1, -0.12, -1, 0, navy],
        [-0.14, -0.1, -1, 0, gold],
        [-0.14, -0.03, -1, 0, gold],
        [-0.14, 0.04, -1, 0.3, saffron],
        [-0.1, 0.085, -0.4, 1, saffron],
        [0.1, 0.085, 0.4, 1, saffron],
        [0.14, 0.04, 1, 0.3, saffron],
        [0.14, -0.03, 1, 0, gold],
        [0.14, -0.1, 1, 0, gold],
        [0.1, -0.12, 1, 0, navy],
        [0.1, -y + 0.05, 1, 0, night],
      ])
        point(c, x + u, y + h, z, nx, ny, ny * slope);
      if (j) for (let i = 0; i < 11; i++) quad(start + i, start + i + 1, start + i - 11, start + i - 12);
    }
    for (const z of [2.2, 4.8, south - 0.07]) {
      slab(navy, x, 0.4, z, 0.29, 0.8, 0.29, 0.05);
      slab(gold, x, 0.79, z, 0.32, 0.05, 0.33, 0.055);
      slab(saffron, x, 0.845, z, 0.28, 0.07, 0.29, 0.06);
    }
  }
  // North wall: ribbed blue dado, pale aqua plaster and a yellow enamel cornice.
  slab(navy, middle, 0.6, -0.201, width + 0.12, 1.26, 0.559, 0.071);
  slab(0x9adbcb, middle, 2.13, -0.193, width + 0.11, 1.94, 0.538, 0.068);
  for (let i = 0; i < 38; i++)
    slab(i % 2 ? cobalt : 0x3457ba, middle + (i - 18.5) * 0.294, 0.62, 0.085, 0.27, 1.12, 0.05, 0.02);
  slab(honey, middle, 1.23, 0.1, width + 0.05, 0.1, 0.11, 0.03);
  slab(ink, middle, 3.09, -0.17, width + 0.38, 0.1, 0.66, 0.071);
  slab(saffron, middle, 3.21, -0.164, width + 0.42, 0.18, 0.71, 0.07);
  slab(gold, middle, 3.32, -0.164, width + 0.46, 0.06, 0.76, 0.06);
  // Capped top: inset blue run, sleeve joints and fixing bolts.
  slab(cobalt, middle, 3.352, -0.164, width + 0.18, 0.016, 0.44, 0.05);
  for (let i = 0; i < 12; i++) slab(sky, middle + (i - 5.5) * 0.93, 3.363, -0.164, 0.5, 0.012, 0.05, 0.02);
  for (const x of [-0.4, 2.5, 5.5, 9.0, 10.4]) {
    slab(orange, x, 3.36, -0.164, 0.2, 0.05, 0.78, 0.04);
    for (const v of both) disc(cream, x, 3.39, -0.164 + v * 0.24, 0.035, 0.02, 10);
  }
  for (let i = 0; i < 19; i++)
    slab(i % 2 ? cream : cobalt, middle + (i - 9) * 0.6, 3.207, 0.195, 0.3, 0.1, 0.03, 0.012);
  for (const x of [-0.4, 2.5, 5.5, 9.58, 10.4]) {
    slab(oak, x, 1.55, 0.13, 0.18, 3.03, 0.2, 0.042);
    slab(honey, x, 1.6, 0.235, 0.09, 2.95, 0.04, 0.021);
    slab(cobalt, x, 2.93, 0.14, 0.28, 0.2, 0.27, 0.038);
    button(gold, x, 2.93, 0.28, 0.055, 0.03, 10);
  }
  finish("Blue and yellow shell");

  // ---------------------------------------------------------------- bag wall
  slab(night, 0.93, 0.1, 0.92, 2.72, 0.2, 0.9, 0.07);
  slab(navy, 0.93, 0.46, 0.92, 2.76, 0.72, 0.94, 0.07);
  for (let i = 0; i < 3; i++)
    for (const y of [0.3, 0.61]) drawer(0.04 + i * 0.89, y, 1.4, 0.84, 0.28, i % 2 ? cobalt : lagoon, night);
  top(0.93, 0.92, 0.94, 2.86, 1.02);
  // Slatted timber board with steel pegs.
  panel(oak, 0.98, 1.62, 0.15, 2.62, 1.22, 0.1, 0.06);
  for (let i = 0; i < 6; i++)
    panel(i % 2 ? 0xf3b065 : 0xf7ba70, 0.98, 1.13 + i * 0.196, 0.205, 2.5, 0.175, 0.06, 0.02);
  const peg = (x, y) => {
    rod(chrome, 0.02, [x, y, 0.2], [x, y + 0.03, 0.42], 6);
    oval(gold, x, y + 0.032, 0.43, 0.03, 0.03, 0.024, 8);
  };
  for (const [x, draw, size, dy] of [
    [0.16, () => messenger(red, wine, cream), 1.02, 0.57],
    [0.99, () => backpack(sky, petrol, white, "ball"), 1.12, 0.7],
    [1.81, () => messenger(lagoon, petrol, gold), 1.02, 0.57],
  ]) {
    peg(x, 1.96);
    at(x, 1.985 - dy, 0.38, draw, 0, -0.12, 0, size);
  }
  // A clock made from a front wheel.
  at(
    1,
    2.62,
    0.27,
    () => {
      button(0xfff4d2, 0, 0, 0, 0.27, 0.03, 28);
      wheel(0, 0, 0.37, gold, 0.3, false);
      for (let i = 0; i < 12; i++) {
        const a = (i * PI) / 6;
        at(
          0,
          0,
          0.055,
          () => stripe(i % 3 ? cedar : ink, 0, 0.225, 0, i % 3 ? 0.014 : 0.024, i % 3 ? 0.035 : 0.06),
          0,
          0,
          a,
        );
      }
      rod(ink, 0.014, [0, 0, 0.11], [-0.1, 0.08, 0.11], 6);
      rod(ink, 0.01, [0, 0, 0.12], [0.12, 0.15, 0.12], 6);
      button(red, 0, 0, 0.12, 0.03, 0.03, 10);
    },
    0,
    -0.24,
  );
  // On the cabinet: a rolled canvas pair and folded musettes.
  for (const [x, y, z, a, c, d, t] of [
    [-0.02, 0.935, 0.98, 0.2, orange, cedar, cream],
    [0.66, 0.935, 1.03, -0.12, 0x7aa63a, 0x2e6442, gold],
  ])
    at(x, y, z, () => duffel(c, d, t), a, 0, 0, 0.86);
  for (let i = 0; i < 4; i++)
    at(
      1.36,
      0.95 + i * 0.052,
      1.04,
      () => {
        slab([cobalt, cream, red, gold][i], 0, 0.02, 0, 0.42, 0.046, 0.32, 0.05);
        stripe(white, 0.1, 0.02, 0.162, 0.07, 0.03);
      },
      0.1 - 0.07 * i,
    );
  finish("Bag wall behind the till");

  // ---------------------------------------------------------------- window
  // Mauville beyond the glass: hills, the Game Corner's dome and lit blocks.
  at(4, 2.02, 0.1, () => {
    panel(ink, 0, -0.02, 0, 2.86, 1.8, 0.16, 0.09);
    const sill = -0.88,
      k = point(0xfff2b4, -1.33, sill, 0.1, 0, 0, 1, 1.3);
    point(0xfff2b4, 1.33, sill, 0.1, 0, 0, 1, 1.3);
    point(0x3aa9e6, 1.33, 0.88, 0.1, 0, 0, 1, 1.25);
    point(0x3aa9e6, -1.33, 0.88, 0.1, 0, 0, 1, 1.25);
    quad(k, k + 1, k + 2, k + 3);
    for (const [x, y] of [
      [-0.86, 0.5],
      [0.34, 0.64],
      [1.08, 0.38],
    ])
      for (let i = 0; i < 3; i++)
        oval(
          white,
          x + (i - 1) * 0.14,
          y + (i === 1 ? 0.04 : 0),
          0.115,
          0.15,
          i === 1 ? 0.1 : 0.064,
          0.012,
          10,
        );
    for (let i = 0; i < 2; i++)
      for (let j = 0; j <= 26; j++) {
        const u = j / 13 - 1,
          h = -0.18 - i * 0.2 + 0.13 * sin(3.1 * u + i * 2.4) + 0.05 * sin(8 * u + i),
          z = 0.125 + i * 0.01;
        const b = point(i ? 0x67b94f : 0x63bfae, 1.33 * u, sill, z, 0, 0, 1, 0.75);
        point(i ? 0x67b94f : 0x63bfae, 1.33 * u, h, z, 0, 0, 1, 1.35);
        if (j) quad(b - 2, b, b + 1, b - 1);
      }
    const block = (x, w, h, wall, roof) => {
      slab(wall, x, sill + h / 2, 0.15, w, h, 0.05, 0.015);
      slab(roof, x, sill + h, 0.16, w + 0.06, 0.07, 0.07, 0.02);
      for (let r = 0; r < Math.floor((h - 0.18) / 0.15); r++)
        for (let c = 0; c < Math.floor(w / 0.11); c++)
          stripe(
            (r + c) % 3 ? 0xffe794 : 0x6db7cf,
            x - (Math.floor(w / 0.11) - 1) * 0.055 + c * 0.11,
            sill + h - 0.13 - r * 0.15,
            0.176,
            0.055,
            0.08,
            0,
            1.3,
          );
    };
    block(-1.06, 0.4, 0.82, 0xf6cf96, red);
    block(-0.64, 0.34, 0.58, 0xe9a46d, cobalt);
    block(0.98, 0.5, 0.7, 0xf2d6a6, lagoon);
    block(0.56, 0.28, 0.95, 0xdcb39a, cobalt);
    // The arcade's striped dome and star.
    slab(violet, -0.05, sill + 0.2, 0.17, 0.66, 0.42, 0.08, 0.02);
    for (let i = 0; i < 5; i++)
      stripe(i % 2 ? gold : 0xff6d9c, -0.05 + (i - 2) * 0.12, sill + 0.2, 0.213, 0.075, 0.3, 0, 1.25);
    loft(
      red,
      -0.05,
      sill + 0.42,
      0.17,
      [
        [0, 0.33, 0.05],
        [0.1, 0.31, 0.05],
        [0.21, 0.2, 0.04],
        [0.27, 0.06, 0.03],
      ],
      18,
    );
    at(-0.05, sill + 0.8, 0.21, () => star(gold, 0, 0, 0, 0.13));
    for (let i = 0; i < 15; i++) {
      const h = 0.09 + random() * 0.1;
      oval(
        [leafy, 0x86bc37, 0x2f7f58][i % 3],
        -1.3 + i * 0.186,
        sill + h * 0.6,
        0.235,
        0.14,
        h + 0.05,
        0.03,
        8,
      );
    }
    for (const s of both) slab(honey, s * 1.37, 0, 0.22, 0.1, 1.94, 0.2, 0.03);
    for (const s of both) slab(cream, s * 0.46, 0, 0.25, 0.05, 1.78, 0.08, 0.02);
    slab(cream, 0, 0.5, 0.25, 2.7, 0.05, 0.08, 0.02);
    slab(honey, 0, 0.92, 0.22, 2.9, 0.12, 0.22, 0.04);
    slab(oak, 0, -0.94, 0.24, 3.02, 0.1, 0.34, 0.05);
    slab(maple, 0, -0.88, 0.24, 3.06, 0.05, 0.37, 0.045);
    for (const [x, w] of [
      [-0.98, 0.1],
      [-0.82, 0.03],
      [0.08, 0.1],
      [0.98, 0.09],
      [1.12, 0.03],
    ])
      stripe(0xd6fbf4, x, -0.02, 0.262, w, 0.74, 0.13, 1.2);
  });
  // Race-day pennants on a cord.
  const cord = (t) => [2.62 + 2.76 * t, 2.86 - 0.34 * sin(PI * t) - 0.06 * abs(sin(tau * t)), 0.52];
  tube(
    ink,
    0.01,
    Array.from({ length: 9 }, (_, i) => cord(i / 8)),
    18,
    4,
  );
  for (let i = 0; i < 11; i++) {
    const [x, y, z] = cord((i + 0.5) / 11),
      c = [red, gold, cobalt, white, lagoon][i % 5];
    at(
      x,
      y,
      z,
      () =>
        cut(
          c,
          0.004,
          [
            [-0.1, 0],
            [0.1, 0],
            [0.01, -0.24],
            [-0.01, -0.24],
          ],
          1.1,
        ),
      0.12 * sin(i * 2),
      -0.12,
      (0.5 - (i + 0.5) / 11) * 0.34,
    );
  }
  // Swivel lamps clamped to the window stiles, clear of the pennants.
  for (const s of both)
    at(4 + s * 1.37, 2.23, 0.408, () => {
      button(night, 0, 0, 0, 0.098, 0.067);
      tube(
        brass,
        0.031,
        [
          [0, 0, 0],
          [0, 0, 0.19],
          [-s * 0.082, 0, 0.332],
          [-s * 0.173, 0, 0.351],
        ],
        6,
      );
      at(
        -s * 0.173,
        0,
        0.351,
        () => {
          disc(chrome, 0, -0.035, 0, 0.059, 0.105);
          loft(
            petrol,
            0,
            0,
            0,
            [
              [-0.246, 0.177],
              [-0.194, 0.169],
              [-0.105, 0.11],
              [-0.074, 0.066],
            ],
            14,
          );
          disc(gold, 0, -0.249, 0, 0.181, 0.033, 14);
          oval(0xffedaa, 0, -0.261, 0, 0.15, 0.064, 0.15);
        },
        0,
        -0.19,
        -s * 0.4,
      );
    });
  // Plinth and hero bike: the display piece stands level, chain side to the room.
  slab(night, 4, 0.08, 0.92, 2.8, 0.16, 0.94, 0.09);
  slab(cobalt, 4, 0.27, 0.92, 2.86, 0.28, 0.98, 0.09);
  for (let i = 0; i < 9; i++) slab(i % 2 ? gold : cream, 2.8 + i * 0.3, 0.27, 1.412, 0.15, 0.13, 0.02, 0.008);
  slab(gold, 4, 0.405, 0.92, 2.9, 0.05, 1.02, 0.1);
  slab(0x8ed3bd, 4, 0.433, 0.92, 2.8, 0.02, 0.92, 0.08);
  // Inset felt carries both pools continuously across the wheel rails.
  lightingBike = true;
  for (let j = 0; j <= 8; j++)
    for (let i = 0; i <= 24; i++) {
      const x = 4 + (i - 12) * 0.11,
        z = 0.92 + (4 - j) * 0.1;
      const edge = !i || !j || i === 24 || j === 8;
      const k = point(0x509e9a, x, edge ? 0.442 : 0.447, z, 0, 1, 0);
      if (i && j) quad(k - 26, k - 25, k, k - 1);
    }
  for (const s of both)
    for (const v of both) slab(chrome, 4 + s * 0.54, 0.47, 0.95 + v * 0.075, 0.5, 0.05, 0.035, 0.015);
  at(4, 0.455, 0.95, () => bike(red, gold, false, 0.6), -0.1);
  at(
    5.1,
    0.445,
    1.24,
    () => {
      slab(ink, 0, 0.1, 0, 0.34, 0.2, 0.04, 0.02);
      stripe(cream, 0, 0.1, 0.021, 0.29, 0.15);
      at(-0.07, 0.1, 0.023, () => bolt(orange, 0, 0.12));
      stripe(ink, 0.06, 0.12, 0.023, 0.1, 0.022);
      stripe(ink, 0.06, 0.08, 0.023, 0.1, 0.014);
    },
    -0.2,
    -0.42,
  );
  at(2.83, 0.445, 1.2, () => lamp(lagoon), 0.2, 0, 0, 1.3);
  lightingBike = false;
  finish("Window onto Mauville and the display bike");

  // ---------------------------------------------------------------- wall bays
  for (let i = 0; i < 2; i++) {
    const x = 6.52 + 2 * i;
    slab(night, x, 0.07, 0.9, 1.94, 0.14, 0.92, 0.05);
    panel(night, x, 1.06, 0.3, 1.96, 1.9, 0.3, 0.04);
    for (const s of both) {
      slab(navy, x + s * 0.945, 1.0, 0.72, 0.09, 1.96, 0.76, 0.03);
      slab(gold, x + s * 0.945, 1.03, 1.11, 0.05, 1.86, 0.03, 0.012);
    }
    // Tyres stand in the open cubbies at the bottom, sidewalls to the aisle.
    slab(0xb9d8e8, x, 0.3, 0.62, 1.84, 0.46, 0.1, 0.02);
    for (const s of both) slab(navy, x + s * 0.31, 0.31, 1.0, 0.04, 0.46, 0.66, 0.012);
    for (let c = -1; c <= 1; c++) {
      const paint = [gold, red, sky, white, orange, mint][(c + 1 + i * 3) % 6];
      for (let j = 0; j < 2; j++)
        at(
          x + c * 0.617,
          0.335,
          1.12 + j * 0.15,
          () => {
            hoop(0x453f5c, 0, 0, 0, 0.19, 0.055, 24);
            hoop(paint, 0, 0, 0.036, 0.178, 0.022, 24);
            if (!j) return;
            // Card sleeve held in the bead, with a bolt or a star for the tread.
            button(cream, 0, 0, 0.012, 0.15, 0.02, 20);
            button(
              [navy, wine, cobalt, lagoon, cedar, petrol][(c + 1 + i * 3) % 6],
              0,
              0,
              0.026,
              0.118,
              0.012,
              20,
            );
            at(0, 0, 0.034, () => (c % 2 ? bolt(gold, 0, 0.15) : star(white, 0, 0, 0, 0.075)));
          },
          0,
          -0.2,
        );
    }
    const rows =
      i === 0
        ? [
            [[...times(3, drink[0]), ...times(3, drink[2])], 0.285],
            [null],
            [[...times(3, drink[1]), ...times(3, drink[3])], 0.285],
          ]
        : [
            [[...times(3, spray), ...times(3, superb)], 0.285],
            [[...times(3, poke), ...times(3, great)], 0.285],
            [[...times(3, antidote), ...times(3, heal)], 0.285],
          ];
    for (let j = 0; j < 3; j++) {
      const y = 0.62 + j * 0.44,
        z = 1.06 - 0.17 * j;
      slab(oak, x, y - 0.045, z - 0.1, 1.82, 0.05, 0.6, 0.02);
      slab(honey, x, y - 0.03, z + 0.205, 1.84, 0.085, 0.05, 0.02);
      const [items, step] = rows[j];
      if (items) {
        spread(items, x, y, z + 0.06, step);
        spread(items, x, y, z - 0.13, step);
      } else
        [
          [red, gold],
          [white, cobalt],
          [lagoon, mint],
        ].forEach(([a, b], k) => {
          at(x + (k - 1) * 0.58, y + 0.02, z, () => {
            disc(ink, 0, 0.01, 0, 0.16, 0.04, 14);
            at(0, 0.07, 0, () => helmet(a, b, -0.3 + 0.22 * k), 0, 0, 0, 0.8);
          });
        });
      for (const s of both) price(x + s * 0.44, y - 0.03, z + 0.245, [cobalt, red, lagoon][j]);
    }
    slab(oak, x, 2.02, 0.52, 2.02, 0.1, 0.62, 0.06);
    slab(honey, x, 2.08, 0.52, 2.06, 0.05, 0.66, 0.06);
  }
  // Marquee: cream letters on red enamel, bulbs all round.
  at(
    7.52,
    2.52,
    0.74,
    () => {
      panel(ink, 0, 0, -0.02, 3.86, 0.98, 0.15, 0.24);
      panel(gold, 0, 0, 0.05, 3.8, 0.92, 0.09, 0.22);
      panel(wine, 0, 0, 0.085, 3.56, 0.7, 0.08, 0.14);
      panel(red, 0, 0, 0.11, 3.52, 0.66, 0.06, 0.13);
      const letters = [
        [
          [
            [0, 0],
            [0, 1],
            [0.24, 1],
            [0.5, 0.58],
            [0.76, 1],
            [1, 1],
            [1, 0],
            [0.75, 0],
            [0.75, 0.56],
            [0.5, 0.17],
            [0.25, 0.56],
            [0.25, 0],
          ],
          null,
          -0.56,
        ],
        [
          [
            [0, 0],
            [0.35, 1],
            [0.65, 1],
            [1, 0],
            [0.73, 0],
            [0.66, 0.22],
            [0.34, 0.22],
            [0.27, 0],
          ],
          [
            [0.41, 0.43],
            [0.59, 0.43],
            [0.5, 0.74],
          ],
          0.55,
        ],
        [
          [
            [0, 0],
            [0, 1],
            [0.62, 1],
            [0.87, 0.9],
            [0.94, 0.69],
            [0.87, 0.48],
            [0.68, 0.37],
            [0.98, 0],
            [0.68, 0],
            [0.43, 0.33],
            [0.25, 0.33],
            [0.25, 0],
          ],
          [
            [0.25, 0.56],
            [0.25, 0.78],
            [0.58, 0.78],
            [0.68, 0.67],
            [0.58, 0.56],
          ],
          1.7,
        ],
        [
          [
            [0, 1],
            [1, 1],
            [1, 0.76],
            [0.63, 0.76],
            [0.63, 0],
            [0.37, 0],
            [0.37, 0.76],
            [0, 0.76],
          ],
          null,
          2.72,
        ],
      ];
      for (const [outer, hole, dx] of letters) {
        const place = (a) =>
          a && a.map(([x, y]) => [-0.62 + (dx + x) * 0.56 + 0.06 * (y - 0.5), (y - 0.5) * 0.47]);
        at(0, 0, 0.15, () => relief(white, 0xe08a4a, place(outer), place(hole), 0.055, 0.014));
      }
      at(-1.33, -0.29, 0.3, () => ball(0.29, red, 28), 0, 0.32);
      const w = 3.68,
        h = 0.8,
        n = 34,
        perimeter = 2 * (w + h);
      for (let i = 0; i < n; i++) {
        let d = (perimeter * (i + 0.5)) / n,
          x,
          y;
        if (d < w) [x, y] = [d - w / 2, h / 2];
        else if ((d -= w) < h) [x, y] = [w / 2, h / 2 - d];
        else if ((d -= h) < w) [x, y] = [w / 2 - d, -h / 2];
        else [x, y] = [-w / 2, d - w - h / 2];
        const pull = max(0, abs(x) - w / 2 + 0.12) + max(0, abs(y) - h / 2 + 0.12) > 0.13 ? 0.97 : 1;
        button(brass, x * pull, y * pull, 0.1, 0.042, 0.02, 8);
        oval(i % 2 ? 0xfffbd8 : 0xffe28a, x * pull, y * pull, 0.125, 0.031, 0.031, 0.03, 7);
      }
    },
    0,
    -0.36,
  );
  for (const s of both) {
    rod(ink, 0.028, [7.52 + s * 1.5, 2.08, 0.5], [7.52 + s * 1.5, 2.3, 0.64], 8);
  }
  finish("Riders' wall bays and lit marquee");

  // Corner beside the bays: a tyre planter and a track pump.
  at(10.02, 0, 0.95, () => {
    [gold, red, sky].forEach((c, i) => at(0.012 * i, i * 0.155, 0, () => tyre(0.31, 0.085, c), i));
    disc(plum, 0, 0.43, 0, 0.27, 0.05, 18);
    plant(0, 0.14, 0, 1.35);
    for (let j = 0; j < 5; j++) {
      const a = j * 2.4 + 0.4,
        x = 0.24 * sin(a),
        z = 0.22 * cos(a) + 0.06,
        y = 1.02 + 0.12 * (j % 2);
      at(
        x,
        y,
        z,
        () => {
          for (let i = 0; i < 6; i++)
            oval(gold, 0.06 * sin((i * tau) / 6), 0.06 * cos((i * tau) / 6), 0, 0.045, 0.05, 0.026, 7);
          oval(cedar, 0, 0, 0.025, 0.036, 0.036, 0.026, 8);
        },
        0.5 * x,
        -0.6,
      );
    }
  });
  finish("Tyre planter");

  // ---------------------------------------------------------------- checkout
  for (const [x, z, w, d] of [
    [0.97, 4, 2.84, 0.82],
    [2, 2.72, 0.82, 2.5],
  ]) {
    slab(night, x, 0.09, z, w - 0.08, 0.18, d - 0.08, 0.08);
    slab(navy, x, 0.5, z, w, 0.7, d, 0.09);
    slab(gold, x, 0.2, z, w + 0.015, 0.04, d + 0.015, 0.09);
    slab(cobalt, x, 0.82, z, w + 0.01, 0.1, d + 0.01, 0.09);
  }
  top(0.97, 0.96, 4, 2.95, 0.92);
  top(2, 0.961, 2.5, 0.92, 2.12);
  // South face: glazed case of bells and lamps either side of the ball badge.
  for (const s of both) {
    const x = 0.97 + s * 0.86;
    panel(gold, x, 0.505, 4.415, 0.98, 0.5, 0.03, 0.05);
    panel(ink, x, 0.505, 4.424, 0.92, 0.44, 0.03, 0.04);
    stripe(0x2c7f97, x, 0.505, 4.441, 0.88, 0.4, 0, 1.1);
    slab(honey, x, 0.33, 4.46, 0.9, 0.03, 0.05, 0.012);
    for (let i = 0; i < 3; i++)
      at(
        x + (i - 1) * 0.28,
        0.345,
        4.462,
        () => (s < 0 ? bell([chrome, gold, red][i]) : lamp([red, cobalt, orange][i])),
        0,
        0,
        0,
        0.95,
      );
    for (const [u, w] of [
      [-0.3, 0.07],
      [-0.2, 0.025],
      [0.26, 0.05],
    ])
      stripe(0xb9f1ec, x + u, 0.54, 4.4425, w, 0.32, 0.07, 1.2);
  }
  at(0.97, 0.515, 4.43, () => {
    button(gold, 0, 0, 0, 0.3, 0.04, 28);
    button(night, 0, 0, 0.015, 0.265, 0.04, 28);
    mark(0, 0, 0.047, 0.225);
  });
  // East face carries a poster-bright bolt between blue panels.
  for (const z of [1.98, 3.0])
    at(
      2.416,
      0.5,
      z,
      () => {
        panel(lagoon, 0, 0, 0, 0.88, 0.46, 0.03, 0.05);
        panel(cobalt, 0, 0, 0.012, 0.8, 0.38, 0.03, 0.04);
        at(0, 0, 0.029, () => bolt(gold, 0, 0.3));
        for (const s of both)
          for (const y of [-0.06, 0.06]) stripe(sky, s * 0.24, y, 0.029, 0.16, 0.03, 0.012);
      },
      half,
    );
  finish("Blue checkout");

  // Till, faced towards the clerk, with a pole display for the customer.
  at(
    2,
    0.975,
    2.02,
    () => {
      contact(maple, 0, 0.003, 0, 0.42, 0.36);
      slab(ink, 0, 0.04, 0, 0.62, 0.07, 0.56, 0.05);
      slab(saffron, 0, 0.125, 0, 0.6, 0.12, 0.54, 0.05);
      at(
        0,
        0.24,
        0.06,
        () => {
          slab(cream, 0, 0, 0, 0.56, 0.07, 0.36, 0.03);
          for (let i = 0; i < 5; i++)
            for (let j = 0; j < 3; j++)
              slab(
                i === 4 ? (j ? leafy : red) : j === 0 ? sky : white,
                -0.2 + i * 0.1,
                0.046,
                -0.1 + j * 0.095,
                0.074,
                0.036,
                0.068,
                0.014,
              );
        },
        0,
        0.28,
      );
      slab(saffron, 0, 0.27, -0.18, 0.54, 0.2, 0.16, 0.04);
      at(
        0.06,
        0.43,
        -0.17,
        () => {
          panel(ink, 0, 0, 0, 0.4, 0.2, 0.07, 0.03);
          stripe(0x0f6f74, 0, 0, 0.037, 0.34, 0.14);
          for (let i = 0; i < 4; i++) stripe(0xa8ffdc, -0.09 + i * 0.065, 0, 0.039, 0.032, 0.075, 0.006, 1.3);
        },
        0,
        -0.4,
      );
      at(
        -0.2,
        0.4,
        -0.17,
        () => {
          disc(white, 0, 0, 0, 0.06, 0.1, 12);
        },
        0,
        0,
        half,
      );
      stripe(white, -0.2, 0.43, -0.105, 0.09, 0.09, 0.01);
    },
    -0.35,
  );
  // Counter pieces: bell tray, tag rack, folded cap stack and service bell.
  at(
    0.02,
    0.976,
    4.02,
    () => {
      slab(cedar, 0, 0.025, 0, 0.62, 0.05, 0.5, 0.06);
      slab(petrol, 0, 0.046, 0, 0.55, 0.02, 0.43, 0.04);
      for (let i = 0; i < 6; i++)
        at(
          ((i % 3) - 1) * 0.175,
          0.056,
          i < 3 ? -0.1 : 0.1,
          () => bell([gold, red, chrome, sky, chrome, orange][i]),
          i * 0.7,
        );
    },
    0.08,
  );
  at(0.93, 0.976, 4.03, () => {
    slab(0x3457ba, 0, 0.008, 0, 0.78, 0.016, 0.52, 0.05);
    flat(0, 0.0165, 0, () => {
      for (const s of both) stripe(gold, 0, s * 0.21, 0.006, 0.66, 0.018);
      at(0.25, 0, 0.006, () => bolt(gold, 0, 0.26));
    });
    at(-0.12, 0.016, -0.05, () => hipbag(red, wine), 0.2);
  });
  at(
    1.55,
    0.976,
    3.92,
    () => {
      // Rider's stamp card and pencil.
      slab(cream, 0, 0.008, 0, 0.26, 0.012, 0.34, 0.012);
      flat(0, 0.0155, 0, () => {
        stripe(red, 0, 0.12, 0, 0.2, 0.04);
        for (let i = 0; i < 6; i++)
          hoop(cobalt, -0.06 + (i % 3) * 0.06, 0.03 - Math.floor(i / 3) * 0.08, 0, 0.02, 0.005, 8);
      });
      rod(orange, 0.014, [0.17, 0.02, -0.13], [0.21, 0.02, 0.13], 6);
    },
    -0.18,
  );
  at(2.08, 0.976, 3.98, () => {
    disc(ink, 0, 0.015, 0, 0.13, 0.03, 18);
    loft(
      gold,
      0,
      0.03,
      0,
      [
        [0, 0.117],
        [0.025, 0.117],
        [0.06, 0.107],
        [0.088, 0.083],
        [0.106, 0.047],
        [0.112, 0.015],
      ],
      24,
    );
    disc(brass, 0, 0.155, 0, 0.026, 0.035, 12);
  });
  at(2.02, 0.976, 3.0, () => {
    // Two balls and a bottle carrier beside the clerk's elbow.
    slab(cedar, 0, 0.03, 0, 0.5, 0.06, 0.72, 0.06);
    slab(plum, 0, 0.05, 0, 0.43, 0.03, 0.65, 0.04);
    for (let i = 0; i < 6; i++)
      at(
        ((i % 2) - 0.5) * 0.21,
        0.06,
        -0.21 + Math.floor(i / 2) * 0.21,
        () => ball(0.09, i < 2 ? cobalt : red),
        0.2 * i,
      );
  });
  finish("Till, bells and rider cards");

  // ---------------------------------------------------------------- centre stand
  // Three terraces climb from the entrance: touring bags, helmets around a
  // wheel sign, and parts trays whose low back keeps the north aisle readable.
  const cx = 6.5;
  slab(night, cx, 0.08, 5, 1.84, 0.16, 2.78, 0.2);
  slab(navy, cx, 0.24, 5, 1.92, 0.2, 2.86, 0.2);
  slab(gold, cx, 0.345, 5, 1.95, 0.035, 2.89, 0.2);
  slab(honey, cx, 0.385, 5, 1.93, 0.06, 2.87, 0.19);
  slab(maple, cx, 0.418, 5, 1.85, 0.016, 2.79, 0.17);
  for (const s of both)
    for (let i = 0; i < 3; i++)
      at(
        cx + s * 0.955,
        0.235,
        4.05 + i * 0.95,
        () => {
          panel(cobalt, 0, 0, 0, 0.84, 0.13, 0.02, 0.04);
          for (let j = -1; j <= 1; j++) stripe(sky, j * 0.2, 0, 0.0115, 0.12, 0.03, 0.012);
        },
        s * half,
      );
  // Middle terrace.
  slab(navy, cx, 0.58, 4.93, 1.72, 0.34, 0.94, 0.1);
  slab(gold, cx, 0.755, 4.93, 1.76, 0.03, 0.98, 0.1);
  slab(maple, cx, 0.78, 4.93, 1.73, 0.04, 0.95, 0.09);
  for (const s of both)
    for (const [i, z] of [4.68, 5.16].entries()) {
      const [a, b] = [
        [red, white],
        [gold, cobalt],
        [0x7dc243, ink],
        [cobalt, gold],
      ][(s > 0 ? 2 : 0) + i];
      at(cx + s * 0.53, 0.8, z, () => {
        contact(maple, 0, 0.002, 0, 0.27, 0.25);
        disc(cedar, 0, 0.02, 0, 0.15, 0.04, 14);
        at(0, 0.085, 0, () => helmet(a, b, s * -0.25), 0, 0, 0, 0.86);
      });
    }
  // Wheel sign on a turned post, readable from both aisles.
  at(cx, 0.8, 4.9, () => {
    loft(
      oak,
      0,
      0,
      0,
      [
        [0, 0.1],
        [0.05, 0.11],
        [0.09, 0.06],
        [0.5, 0.042],
        [0.55, 0.065],
      ],
      12,
    );
    at(0, 0.9, 0, () => {
      wheel(0, 0, 0.35, gold, 0.2, false);
      for (const s of both) {
        button(cobalt, 0, 0, s * 0.09, 0.25, 0.03, 28);
        hoop(white, 0, 0, s * 0.106, 0.222, 0.008, 28);
      }
      for (const s of both) at(0, 0, s * 0.112, () => bolt(gold, 0, 0.4), s > 0 ? 0 : PI);
    });
  });
  // Bags at the front.
  slab(cedar, cx, 0.47, 5.98, 1.66, 0.1, 0.62, 0.08);
  slab(0xf6c27a, cx, 0.525, 5.98, 1.62, 0.02, 0.58, 0.07);
  [
    [red, wine, gold, "bolt", 0.14],
    [cobalt, night, sky, "ball", 0],
    [gold, brass, cobalt, "blue", -0.14],
  ].forEach(([a, b, c, e, yaw], i) =>
    at(
      cx + (i - 1) * 0.55,
      0.535,
      5.95 + (i === 1 ? 0.04 : 0),
      () => {
        contact(0xf6c27a, 0, 0.002, 0, 0.27, 0.2);
        backpack(a, b, c, e);
      },
      yaw,
      -0.06,
      0,
      0.96,
    ),
  );
  for (const s of both) price(cx + s * 0.42, 0.465, 6.32, red, 0.3);
  // Parts trays at the north end: tubes, oil, lamps and spare balls.
  for (const s of both) {
    const x = cx + s * 0.45;
    at(x, 0.425, 3.98, () => {
      slab(cedar, 0, 0.05, 0, 0.82, 0.1, 0.8, 0.05);
      slab(plum, 0, 0.1, 0, 0.74, 0.01, 0.72, 0.03);
      for (const t of both) {
        slab(honey, 0, 0.1, t * 0.385, 0.84, 0.12, 0.04, 0.015);
        slab(honey, t * 0.4, 0.1, 0, 0.04, 0.12, 0.8, 0.015);
      }
      slab(honey, 0, 0.1, 0, 0.76, 0.1, 0.03, 0.01);
      if (s < 0) {
        spread([() => carton(cobalt), () => carton(red), () => carton(leafy)], 0, 0.105, -0.19, 0.24);
        spread([() => oil(gold), () => oil(red), () => oil(sky), () => oil(gold)], 0, 0.105, 0.19, 0.18);
      } else {
        spread([() => lamp(red), () => lamp(gold), () => lamp(cobalt)], 0, 0.105, -0.17, 0.23);
        spread([poke, great, poke], 0, 0.105, 0.19, 0.23);
      }
    });
    price(x, 0.47, 4.435, s < 0 ? cobalt : lagoon);
  }
  finish("Centre stand with touring bags");

  // ---------------------------------------------------------------- east stand
  // Stepped bench for luggage, turned a little into the aisle.
  slab(night, 10.03, 0.08, 4.5, 0.84, 0.16, 3.8, 0.12);
  slab(navy, 10.03, 0.26, 4.5, 0.9, 0.24, 3.88, 0.12);
  slab(gold, 10.03, 0.385, 4.5, 0.93, 0.03, 3.91, 0.12);
  slab(maple, 10.03, 0.415, 4.5, 0.91, 0.05, 3.89, 0.11);
  for (let i = 0; i < 4; i++)
    at(
      9.572,
      0.25,
      3.03 + i * 0.98,
      () => {
        panel(lagoon, 0, 0, 0, 0.84, 0.15, 0.02, 0.04);
        stripe(gold, 0, 0, 0.0115, 0.5, 0.026);
      },
      -half,
    );
  for (let i = 0; i < 4; i++) {
    const z = 3.02 + i * 0.985,
      c = [0xf6c27a, 0x8ed3bd][i % 2];
    slab(oak, 10.05, 0.47, z, 0.8, 0.07, 0.86, 0.07);
    slab(c, 10.05, 0.512, z, 0.76, 0.02, 0.82, 0.06);
    contact(c, 10.05, 0.5235, z, 0.34, 0.3);
  }
  const lot = [
    () => pannier(leafy, 0x1f5a45, gold),
    () => duffel(cobalt, night, gold),
    () => backpack(orange, cedar, cream, "blue"),
    () => messenger(violet, 0x4c2a86, 0xff9cc0),
  ];
  lot.forEach((draw, i) =>
    at(
      10.04,
      0.523,
      3.02 + i * 0.985 + [0.02, 0, -0.02, 0][i],
      draw,
      -0.5,
      -0.05,
      0,
      [1.12, 1.04, 1.12, 1.08][i],
    ),
  );
  for (let i = 0; i < 4; i++)
    at(9.6, 0.47, 3.02 + i * 0.985, () => price(0, 0, 0, [red, cobalt][i % 2], 0.26), -half);
  finish("East luggage bench");

  // Corner posts carry trailing marigolds over the cutaway rail.
  for (const s of both)
    at(middle + s * (width / 2 + 0.055), 0.88, south - 0.07, () => {
      loft(
        cobalt,
        0,
        0,
        0,
        [
          [0, 0.12],
          [0.04, 0.15],
          [0.16, 0.19],
          [0.18, 0.2],
          [0.21, 0.19],
        ],
        14,
      );
      disc(gold, 0, 0.19, 0, 0.2, 0.03, 14);
      for (let i = 0; i < 16; i++) {
        const a = i * 2.4,
          r = 0.06 + 0.13 * random();
        at(
          r * sin(a),
          0.23 + 0.1 * random(),
          r * cos(a),
          () => oval([leafy, 0x86bc37, 0x237655][i % 3], 0, 0, 0.09, 0.05, 0.035, 0.13, 7),
          a,
          -0.35 + 0.7 * (i % 2),
        );
      }
      for (let i = 0; i < 7; i++) {
        const a = i * 2.4,
          r = i ? 0.15 : 0;
        at(
          r * sin(a),
          0.36 - 0.05 * (i > 3),
          r * cos(a),
          () => {
            for (let k = 0; k < 6; k++)
              oval(
                i % 3 ? gold : orange,
                0.055 * sin((k * tau) / 6),
                0.055 * cos((k * tau) / 6),
                0,
                0.042,
                0.046,
                0.026,
                7,
              );
            oval(cedar, 0, 0, 0.024, 0.032, 0.032, 0.024, 7);
          },
          0.6 * sin(a),
          -0.75,
        );
      }
    });
  finish("Marigold corner posts");
}
