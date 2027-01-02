// Lanette's chalet on Route 114. The cartridge fixes a cramped plan of cases,
// desks, cartons and book piles around one clear aisle. Here it is the log
// house where the PC Storage System gets drawn: wallpaper studies on every
// surface, a box browser over the PC, and a transfer pad half wired on a desk.
export const name = "Route 114 · Lanette’s House";
export const indoor = true;
export const actors = { 1: 4 }; // Lanette, hidden by her own flag

const { PI, sin, cos, min, max, abs, exp, hypot, sign, floor } = Math;
const tau = PI * 2,
  half = PI / 2,
  both = [-1, 1];
const ink = 0x272440,
  slate = 0x4a4f73,
  chrome = 0xb9d3dd;
const dusk = 0x40407f,
  iris = 0x6668c6,
  lilac = 0xa7a0ea,
  mist = 0xd8d5f6;
const petrol = 0x166a72,
  lagoon = 0x1f9f94,
  mint = 0x8fe0c0,
  sky = 0x5cc6ec,
  cobalt = 0x3b67cc;
const plum = 0x5b2f43,
  cedar = 0x96493a,
  oak = 0xbd6c37,
  honey = 0xe8984a,
  maple = 0xfcc678;
const cream = 0xffecc4,
  white = 0xfffaea,
  brass = 0xe18a2e,
  gold = 0xffc42e;
const orange = 0xf5822f,
  red = 0xe23a37,
  rose = 0xe85b76,
  wine = 0x9b2c4a,
  leafy = 0x4fa046,
  pine = 0x246a4c;
const kraft = 0xe0a04c,
  card = 0xc07f38,
  tape = 0xffdf92;

export default function lanettesHouse({ T, root, map, random }) {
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
  // Lathed pieces, including asymmetric profiles.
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
  // Parallel transport keeps bent bars round. Straight rods only need two rings.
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
    // The thinnest wires end inside something else. Larger bars have exposed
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

  // ------------------------------------------------------------ illustration
  // All flat art lies in local XY facing +z. Layers sit 3 mm of a tile apart,
  // comfortably over the archive's 1/768 grid at every size used here.
  const lay = 0.003,
    choose = (a) => a[floor(random() * a.length)];
  function disk(c, x, y, z, a, b = a, turn = 0, n = 12, l = 1) {
    const u = cos(turn),
      v = sin(turn);
    cut(
      c,
      z,
      Array.from({ length: n }, (_, i) => {
        const p = a * cos((i * tau) / n),
          q = b * sin((i * tau) / n);
        return [x + p * u - q * v, y + p * v + q * u];
      }),
      l,
    );
  }
  function ring(c, x, y, z, r, w, n = 20) {
    const start = pos.length / 3;
    for (let i = 0; i < n; i++)
      for (const k of [r - w, r])
        point(c, x + k * cos((i * tau) / n), y + k * sin((i * tau) / n), z, 0, 0, 1);
    for (let i = 0; i < n; i++) {
      const a = start + 2 * i,
        b = start + 2 * ((i + 1) % n);
      quad(a, a + 1, b + 1, b);
    }
  }
  function wash(low, high, x, y, z, w, h, l = 1) {
    const i = point(low, x - w / 2, y - h / 2, z, 0, 0, 1, l);
    point(low, x + w / 2, y - h / 2, z, 0, 0, 1, l);
    point(high, x + w / 2, y + h / 2, z, 0, 0, 1, l);
    point(high, x - w / 2, y + h / 2, z, 0, 0, 1, l);
    quad(i, i + 1, i + 2, i + 3);
  }
  function pen(c, z, w, ...path) {
    for (let i = 1; i < path.length; i++) {
      const [a, b] = path[i - 1],
        [u, v] = path[i],
        d = hypot(u - a, v - b) || 1,
        p = (((v - b) / d) * w) / 2,
        q = (((u - a) / d) * w) / 2;
      cut(c, z, [
        [a + p, b - q],
        [u + p, v - q],
        [u - p, v + q],
        [a - p, b + q],
      ]);
    }
  }
  // A pocket naturalist's specimens. These use the same registration point
  // on the pencil studies, the tiny index cards and the lit terminal.
  function specimen(k, x, y, z, s, l = 1) {
    const e = (c, u, v, i, a, b = a, turn = 0, n = 12) =>
      disk(c, x + u * s, y + v * s, z + i * lay, a * s, b * s, turn, n, l);
    const f = (c, i, ...points) =>
      cut(
        c,
        z + i * lay,
        points.map(([u, v]) => [x + u * s, y + v * s]),
        l,
      );
    if (k === 0) {
      // Peppermint snail
      e(petrol, -0.04, -0.46, 0, 0.89, 0.21);
      e(lagoon, 0.51, -0.14, 1, 0.29, 0.48, -0.28);
      for (const x of [0.45, 0.79]) {
        e(petrol, x, 0.27, 0, 0.044, 0.28, x < 0.6 ? 0.27 : -0.38, 6);
        e(ink, x < 0.6 ? 0.39 : 0.86, 0.49, 2, 0.093, 0.093, 0, 8);
      }
      e(wine, -0.22, 0.02, 1, 0.62, 0.6);
      e(rose, -0.22, 0.063, 2, 0.535, 0.51);
      e(cream, -0.26, 0.06, 3, 0.326, 0.31);
      e(orange, -0.215, 0.047, 4, 0.205, 0.18);
      e(mint, 0.62, -0.109, 3, 0.128, 0.07);
    } else if (k === 1) {
      // Rose-window moth, also sewn in felt
      for (const d of both) {
        e(dusk, d * 0.49, 0.25, 1, 0.61, 0.31, d * 0.63);
        e(rose, d * 0.51, 0.29, 2, 0.5, 0.22, d * 0.63);
        e(gold, d * 0.71, 0.437, 3, 0.117, 0.12, 0, 8);
        e(iris, d * 0.38, -0.32, 0, 0.284, 0.42, d * 0.45);
        e(mint, d * 0.442, -0.44, 1, 0.114, 0.2, d * 0.52);
        e(dusk, d * 0.15, 0.63, 0, 0.042, 0.26, -d * 0.49, 6);
      }
      e(plum, 0, -0.04, 3, 0.147, 0.55);
      e(cream, 0, 0.34, 4, 0.172, 0.174);
    } else if (k === 2) {
      // Garden beetle
      e(ink, 0, 0.47, 0, 0.385, 0.353);
      for (const d of both) {
        e(ink, d * 0.33, 0.708, 0, 0.043, 0.216, -d * 0.67, 6);
        e(red, d * 0.354, -0.12, 1, 0.327, 0.658, d * 0.23);
        for (const [u, v] of [
          [0.326, 0.17],
          [0.42, -0.206],
          [0.295, -0.48],
        ])
          e(plum, d * u, v, 2, 0.1, 0.105, 0, 7);
      }
      e(cream, -0.434, 0.305, 3, 0.114, 0.035, 0.55, 7);
    } else if (k === 3) {
      // A citrus cross-section
      e(pine, 0.42, 0.59, 0, 0.59, 0.2, 0.41);
      e(orange, -0.07, -0.089, 1, 0.707, 0.707, 0, 16);
      e(cream, -0.07, -0.089, 2, 0.58, 0.58, 0, 16);
      for (let i = 0; i < 7; i++) {
        const point = (a) => [-0.07 + 0.513 * cos(a), -0.089 + 0.513 * sin(a)],
          a = (i * tau) / 7;
        f(
          i % 2 ? brass : gold,
          3,
          [-0.07 + 0.09 * cos(a), -0.089 + 0.09 * sin(a)],
          point(a - 0.344),
          point(a),
          point(a + 0.344),
        );
      }
    } else if (k === 4) {
      // Pond carp
      f(orange, 0, [-0.4, 0], [-0.97, 0.43], [-0.855, 0.01], [-0.98, -0.456]);
      f(red, 0, [-0.3, 0.23], [0.08, 0.718], [0.362, 0.267]);
      e(orange, 0.123, 0, 1, 0.681, 0.446);
      e(cream, 0.053, -0.209, 2, 0.506, 0.2);
      e(red, 0.004, -0.126, 3, 0.144, 0.35, -0.81);
      e(ink, 0.531, 0.087, 2, 0.083);
      e(gold, 0.12, 0.189, 2, 0.198, 0.063);
    } else if (k === 5) {
      // Indigo scallop fan
      for (let j = -2; j <= 2; j++) {
        const a = 0.489 * j;
        e(dusk, 0.42 * sin(a), -0.508 + 0.561 * cos(a), 0, 0.326, 0.729, -a);
        e(j % 2 ? iris : sky, 0.44 * sin(a), -0.49 + 0.55 * cos(a), j % 2 ? 1 : 2, 0.239, 0.648, -a);
        e(mist, 0.52 * sin(a), -0.49 + 0.62 * cos(a), 3, 0.054, 0.41, -a, 7);
      }
      f(lilac, 4, [-0.51, -0.754], [0, -0.337], [0.51, -0.754]);
    } else if (k === 6) {
      // Wild poppy
      for (let j = 0; j < 5; j++) {
        const a = (j * tau) / 5;
        e(j % 2 ? rose : red, 0.46 * sin(a), 0.46 * cos(a), j % 2, 0.385, 0.453, -a);
        e(orange, 0.27 * sin(a), 0.27 * cos(a), 2, 0.164, 0.256, -a);
      }
      e(plum, 0, 0, 3, 0.303);
      e(gold, 0.034, 0.027, 4, 0.18, 0.18, 0, 8);
    } else if (k === 7) {
      // Oak seed with a leaf still attached
      e(leafy, 0.396, 0.654, 0, 0.488, 0.214, 0.369);
      f(honey, 0, [-0.496, 0.199], [0.49, 0.197], [0.4, -0.398], [0.016, -0.876], [-0.415, -0.388]);
      e(cedar, 0, 0.338, 1, 0.64, 0.316);
      e(maple, -0.238, -0.236, 1, 0.081, 0.246, 0.26, 8);
      for (const d of [-1, 0, 1]) e(oak, 0.268 * d, 0.379, 2, 0.068, 0.168, -0.52, 7);
    } else {
      // Faceted glass memory core
      f(dusk, 0, [-0.9, 0.23], [-0.52, 0.76], [0.52, 0.76], [0.9, 0.23], [0, -0.856]);
      f(lagoon, 1, [-0.754, 0.211], [0.754, 0.211], [0, -0.666]);
      f(mint, 1, [-0.754, 0.268], [-0.443, 0.65], [0.448, 0.65], [0.754, 0.268]);
      f(sky, 2, [-0.34, 0.218], [0.34, 0.218], [0, -0.665]);
      f(white, 2, [-0.35, 0.268], [0, 0.632], [0.35, 0.268]);
    }
  }

  // The box wallpapers: forest, volcano, snow, beach, sky, cave, savanna, machine.
  function wallpaper(k, x, y, z, w, h, l = 1) {
    const [low, high] = [
      [0x4d9f58, 0xbfe8a2],
      [0x9c3b3b, 0xffb45c],
      [0xf7fbff, 0x9fd0f2],
      [0x3bb6cf, 0xd6f5ee],
      [0xeaf7ff, 0x5fb2ee],
      [0x5b4a6e, 0xa68bb5],
      [0xe9a34a, 0xffe3a1],
      [0x46598c, 0x8fb0dd],
    ][k];
    wash(low, high, x, y, z, w, h, l);
    const X = (u) => x + (u * w) / 2,
      Y = (v) => y + (v * h) / 2,
      m = min(w, h) / 2,
      f = (c, i, ...q) =>
        cut(
          c,
          z + i * lay,
          q.map(([u, v]) => [X(u), Y(v)]),
          l,
        );
    const e = (c, u, v, i, a, b = a, n = 10) => disk(c, X(u), Y(v), z + i * lay, a * m, b * m, 0, n, l);
    if (k === 0 || k === 2) {
      f(k ? 0xd9ebfa : 0x3a8a4d, 1, [-1, -0.45], [-0.3, -0.2], [0.4, -0.42], [1, -0.22], [1, -1], [-1, -1]);
      for (const [u, t] of [
        [-0.66, 0.9],
        [-0.1, 1.1],
        [0.55, 0.95],
      ])
        for (let j = 0; j < 2; j++)
          f(
            k ? [0x3f8291, 0x6bb0b4][j] : [0x1f6b45, 0x37954f][j],
            2 + j,
            [u - 0.27 + j * 0.05, -0.62 + j * 0.42],
            [u + 0.27 - j * 0.05, -0.62 + j * 0.42],
            [u, -0.62 + j * 0.42 + t * 0.62],
          );
      if (k)
        for (const [u, v] of [
          [-0.8, 0.6],
          [-0.35, 0.75],
          [0.2, 0.55],
          [0.8, 0.7],
          [0.45, 0.85],
        ])
          e(white, u, v, 1, 0.07, 0.07, 6);
      else e(0xffe88a, 0.7, 0.68, 1, 0.2);
    } else if (k === 1) {
      f(0x6b2f3d, 1, [-1, -1], [-0.24, 0.4], [0.24, 0.4], [1, -1]);
      f(0xff7a2f, 2, [-0.24, 0.4], [-0.12, -0.1], [0, 0.16], [0.1, -0.32], [0.24, 0.4]);
      for (const [u, v, r] of [
        [0, 0.66, 0.2],
        [0.24, 0.8, 0.15],
        [-0.2, 0.82, 0.13],
      ])
        e(0xffdca0, u, v, 1, r);
    } else if (k === 3) {
      f(0xffe2a0, 1, [-1, -1], [1, -1], [1, -0.5], [0.3, -0.32], [-0.4, -0.55], [-1, -0.35]);
      e(0xffd84f, 0.55, 0.5, 1, 0.26, 0.26, 12);
      for (const v of [0.12, -0.1]) f(white, 1, [-0.9, v], [-0.2, v + 0.05], [0.5, v], [-0.2, v - 0.03]);
      f(red, 2, [-0.7, -0.02], [-0.18, -0.02], [-0.44, 0.55]);
      pen(cedar, z + 2 * lay, 0.05 * m, [X(-0.44), Y(-0.02)], [X(-0.44), Y(-0.62)]);
    } else if (k === 4)
      for (const [u, v] of [
        [-0.45, 0.3],
        [0.4, -0.15],
        [-0.3, -0.6],
      ]) {
        e(white, u, v, 1, 0.24, 0.2);
        e(white, u + 0.24, v - 0.06, 1, 0.2, 0.15);
        e(white, u - 0.26, v - 0.08, 1, 0.2, 0.13);
      }
    else if (k === 5) {
      f(0x3b2f52, 1, [-1, 1], [-0.7, 0.1], [-0.45, 1]);
      f(0x3b2f52, 1, [-0.1, 1], [0.12, 0.3], [0.34, 1]);
      f(0x3b2f52, 1, [0.6, 1], [0.8, 0], [1, 1]);
      f(0x7ff0e0, 2, [-0.4, -0.95], [-0.15, -0.25], [0.05, -0.95]);
      f(0xb98cff, 2, [0.1, -0.95], [0.32, -0.42], [0.52, -0.95]);
    } else if (k === 6) {
      f(0xc77b35, 1, [-1, -0.5], [1, -0.38], [1, -1], [-1, -1]);
      f(cedar, 2, [0.16, -0.6], [0.3, -0.6], [0.27, 0.2], [0.19, 0.2]);
      e(0x6d9f3a, 0.23, 0.36, 3, 0.52, 0.2);
      e(0xfff2b0, -0.55, 0.42, 1, 0.24, 0.24, 12);
    } else {
      for (const v of [-0.6, 0, 0.6])
        pen(
          0xc9e1ff,
          z + lay,
          0.06 * m,
          [X(-1), Y(v)],
          [X(-0.3), Y(v)],
          [X(-0.05), Y(v + 0.28)],
          [X(1), Y(v + 0.28)],
        );
      for (const [u, v] of [
        [-0.3, -0.6],
        [-0.05, 0.28],
        [0.5, 0.88],
        [-0.6, 0],
      ])
        e(gold, u, v, 2, 0.12, 0.12, 8);
    }
  }
  function writing(x, y, z, w, rows, gap = 0.034, c = 0x6c6f98) {
    for (let i = 0; i < rows; i++) {
      const l = w * (i === rows - 1 ? 0.55 : 0.8 + 0.2 * random());
      stripe(c, x - (w - l) / 2, y - i * gap, z, l, 0.009);
    }
  }
  // One sheet, curled at two corners, with a study drawn on it. The offset
  // under-sheet reads as a soft shadow on wood, plaster or the floorboards.
  function paper(kind, k, w = 0.34, h = 0.44, c = white, curl = 0.05) {
    const blue = c === cobalt,
      line = blue ? 0xd7e8ff : 0x5b5f93,
      z = 0.007;
    stripe(0x8a5b45, 0.012, -0.014, 0.001, w, h);
    const start = pos.length / 3,
      bend = (u, v) => curl * (max(0, u + v - 1.15) ** 2 * 2 + max(0, -u - v - 1.1) ** 2 * 2.2);
    for (let j = 0; j <= 5; j++)
      for (let i = 0; i <= 5; i++) {
        const u = i / 2.5 - 1,
          v = j / 2.5 - 1,
          d = bend(u, v);
        point(
          c,
          (u * w) / 2,
          (v * h) / 2,
          0.004 + d,
          d ? -0.35 * sign(u + v) : 0,
          d ? -0.35 * sign(u + v) : 0,
          1,
          1.02 + d * 3,
        );
        if (i && j) {
          const a = start + j * 6 + i;
          quad(a - 7, a - 6, a, a - 1);
        }
      }
    if (kind === "specimen") {
      const s = min(w, h) * 0.3;
      specimen(k, 0, h * 0.13, z, s);
      pen(
        line,
        z + 6 * lay,
        0.007,
        [s * 0.7, h * 0.13 + s * 0.6],
        [w * 0.36, h * 0.38],
        [w * 0.44, h * 0.38],
      );
      pen(
        red,
        z + 6 * lay,
        0.007,
        [-s * 0.8, h * 0.13 - s * 0.5],
        [-w * 0.36, -h * 0.04],
        [-w * 0.44, -h * 0.04],
      );
      writing(0, -h * 0.21, z, w * 0.74, 3, h * 0.09, line);
    } else if (kind === "scene") {
      stripe(line, 0, h * 0.14, z, w * 0.84, h * 0.5);
      wallpaper(k, 0, h * 0.14, z + lay, w * 0.79, h * 0.455);
      writing(-w * 0.06, -h * 0.22, z, w * 0.6, 3, h * 0.085, line);
      disk(red, w * 0.34, -h * 0.3, z, w * 0.05, w * 0.05, 0, 8);
    } else if (kind === "grid") {
      const n = 5,
        r = 4,
        a = (w * 0.82) / n,
        b = (h * 0.56) / r;
      stripe(blue ? 0x9ebcf2 : iris, 0, h * 0.38, z, w * 0.82, h * 0.07);
      for (let i = 0; i < n; i++)
        for (let j = 0; j < r; j++) {
          const c = (i * 7 + j * 5 + k) % 4 === 0 ? choose([rose, gold, mint, sky]) : blue ? 0x5a83dd : mist;
          stripe(c, (i - (n - 1) / 2) * a, h * 0.23 - j * b, z, a * 0.8, b * 0.8);
        }
      writing(0, -h * 0.36, z, w * 0.8, 2, h * 0.07, line);
    } else if (kind === "core") {
      // Assembly diagram. The chamfer, ferrule and three contacts echo
      // the working core across the room.
      const base = h * 0.125;
      pen(
        line,
        z,
        0.009,
        [-0.29 * w, base],
        [-0.16 * w, base + 0.19 * h],
        [0.16 * w, base + 0.19 * h],
        [0.29 * w, base],
        [0, base - 0.224 * h],
        [-0.29 * w, base],
        [0.29 * w, base],
      );
      for (const d of both)
        pen(line, z, 0.007, [d * 0.15 * w, base + 0.19 * h], [d * 0.09 * w, base], [0, base - 0.224 * h]);
      for (const d of [-1, 0, 1]) stripe(gold, d * 0.117 * w, -0.138 * h, z, 0.051 * w, 0.069 * h);
      pen(red, z + lay, 0.008, [0.225 * w, base + 0.145 * h], [0.32 * w, h * 0.375], [0.423 * w, h * 0.375]);
      writing(0, -h * 0.27, z, w * 0.74, 3, h * 0.07, line);
    } else if (kind === "chart") {
      pen(line, z, 0.012, [-w * 0.38, h * 0.38], [-w * 0.38, -h * 0.1], [w * 0.4, -h * 0.1]);
      for (let i = 0; i < 5; i++) {
        const t = h * (0.12 + 0.07 * i + 0.09 * random());
        stripe([sky, mint, gold, orange, rose][i], w * (-0.27 + 0.14 * i), -h * 0.1 + t / 2, z, w * 0.1, t);
      }
      writing(0, -h * 0.23, z, w * 0.76, 3, h * 0.08, line);
    } else if (kind === "wires") {
      for (const [u, v] of [
        [-0.28, 0.3],
        [0.28, 0.3],
        [0, 0],
        [-0.28, -0.3],
        [0.28, -0.3],
      ]) {
        pen(line, z, 0.011, [0, 0], [u * w, 0], [u * w, v * h]);
        stripe(u ? gold : rose, u * w, v * h, z + lay, w * 0.2, h * 0.13);
        stripe(c, u * w, v * h, z + 2 * lay, w * 0.12, h * 0.06);
      }
    } else writing(0, h * 0.36, z, w * 0.78, 8, h * 0.095, line);
  }
  function pin(c, x, y, z) {
    oval(c, x, y, z + 0.02, 0.022, 0.022, 0.02, 7);
  }
  function pinned(x, y, z, roll, ...args) {
    at(
      x,
      y,
      z,
      () => {
        paper(...args);
        const h = args[3] ?? 0.44;
        if (random() < 0.6) pin(choose([red, gold, lagoon, iris]), 0, h * 0.44, 0.008);
        else stripe(choose([0xffd97a, 0xb9e6d8, 0xf6b6c4]), 0, h * 0.48, 0.012, 0.13, 0.045, 0.006);
      },
      0,
      0,
      roll,
    );
  }
  const lie = (x, y, z, yaw, ...args) => flat(x, y, z, () => paper(...args), yaw);

  // ------------------------------------------------------------- furnishings
  // Broad board with a paler inset, grain and pegged breadboard ends.
  function top(x, y, z, w, d, inset = maple) {
    slab(cedar, x, y - 0.085, z, w - 0.05, 0.05, d - 0.05, 0.06);
    slab(honey, x, y - 0.035, z, w, 0.07, d, 0.07);
    slab(inset, x, y + 0.003, z, w - 0.07, 0.014, d - 0.07, 0.05);
    const along = w > d;
    flat(x, y + 0.0115, z, () => {
      for (let i = 0; i < w * d * 12; i++)
        at(
          0,
          0,
          0,
          () =>
            stripe(
              i % 3 ? 0xefb266 : 0xffdf9f,
              (random() - 0.5) * ((along ? w : d) - 0.42),
              (random() - 0.5) * ((along ? d : w) - 0.16),
              0,
              0.1 + random() * 0.26,
              0.008,
            ),
          0,
          0,
          along ? 0 : half,
        );
    });
  }
  function leg(x, z, h) {
    loft(
      oak,
      x,
      0,
      z,
      [
        [0, 0.05, 0.05, 0.8],
        [0.05, 0.066],
        [0.1, 0.05],
        [h * 0.45, 0.058],
        [h * 0.72, 0.072],
        [h * 0.8, 0.052],
        [h, 0.07],
      ],
      8,
    );
  }
  // Harlequin runner like the yellow cloth on the original desks.
  function runner(x, y, z, w, d, a = 0xffd75c, b = 0xfff0b4, drop = 0.2) {
    slab(a, x, y + 0.006, z, w, 0.012, d, 0.012);
    flat(x, y + 0.0135, z, () => {
      const n = Math.round(w / 0.15),
        m = Math.round(d / 0.15),
        p = w / n,
        q = d / m;
      for (let i = 0; i < n; i++)
        for (let j = 0; j < m; j++)
          if ((i + j) % 2) {
            const u = (i + 0.5 - n / 2) * p,
              v = (j + 0.5 - m / 2) * q;
            cut(b, 0, [
              [u - p * 0.5, v],
              [u, v - q * 0.5],
              [u + p * 0.5, v],
              [u, v + q * 0.5],
            ]);
          }
    });
    if (!drop) return;
    const n = Math.round(w / 0.12);
    for (let i = 0; i < n; i++)
      cut(i % 2 ? a : rose, z + d / 2 + 0.006, [
        [x - w / 2 + (i * w) / n, y + 0.01],
        [x - w / 2 + ((i + 1) * w) / n, y + 0.01],
        [x - w / 2 + ((i + 0.5) * w) / n, y - drop],
      ]);
  }
  const covers = [0x5a5fc0, 0x3f84c4, 0x3e9a62, 0xc9483f, 0x8a72c8, 0xe39a35, 0x2f8f93, 0xd8d3ea];
  function volume(c, w, h, d) {
    slab(cream, 0.012, h / 2, 0, w - 0.05, h - 0.03, d - 0.04, 0.008);
    for (const y of [0.011, h - 0.011]) slab(c, 0, y, 0, w, 0.022, d, 0.012);
    slab(c, -w / 2 + 0.012, h / 2, 0, 0.03, h, d, 0.012);
    slab(gold, -w / 2 + 0.009, h / 2, d * 0.28, 0.032, h + 0.002, 0.025, 0.006);
    flat(0.02, h + 0.002, 0, () => {
      stripe(cream, 0, d * 0.1, 0, w * 0.5, d * 0.26);
      stripe(gold, 0, -d * 0.3, 0, w * 0.6, 0.014);
    });
  }
  function pile(x, z, n, y = 0, w = 0.66, d = 0.54) {
    const from = floor(random() * 8);
    for (let i = 0; i < n; i++) {
      const h = 0.085 + random() * 0.055,
        k = 1 - 0.018 * i;
      at(
        x + (random() - 0.5) * 0.07,
        y,
        z + (random() - 0.5) * 0.05,
        () => volume(covers[(from + i * 3) % 8], w * k, h, d * k),
        (random() - 0.5) * 0.5 + (i % 3 === 1 ? PI : 0),
      );
      y += h;
    }
    return y;
  }
  // Page blocks curve into the gutter. A study faces a page of notes.
  function openBook(c, kind = 0, size = 1) {
    at(
      0,
      0,
      0,
      () => {
        slab(c, 0, 0.012, 0, 0.74, 0.024, 0.52, 0.02);
        for (const s of both) {
          slab(0xf0d9a8, s * 0.175, 0.038, 0, 0.33, 0.035, 0.47, 0.01);
          const start = pos.length / 3,
            y = (t) => 0.058 + 0.034 * sin(PI * min(1, t * 1.05)) ** 0.8;
          for (let i = 0; i <= 6; i++)
            for (const v of both) {
              const t = i / 6;
              point(
                white,
                s * 0.345 * t,
                y(t),
                v * 0.235,
                -s * 0.3 * cos(PI * t),
                1,
                0,
                0.8 + 0.25 * min(1, t * 3),
              );
              if (i && v > 0) {
                const a = pos.length / 3 - 1;
                quad(a - 3, a - 2, a, a - 1);
              }
            }
          at(
            s * 0.175,
            0.0935,
            0,
            () => {
              if (s < 0) {
                specimen(kind, 0, 0.07, 0, 0.1);
                writing(0, -0.1, 0, 0.24, 3);
              } else {
                writing(0, 0.18, 0, 0.25, 4);
                stripe(iris, 0, -0.02, 0, 0.24, 0.07);
                wallpaper(kind % 8, 0, -0.11, 0, 0.24, 0.11);
              }
            },
            0,
            -half,
          );
        }
        slab(rose, 0.02, 0.075, 0.27, 0.028, 0.008, 0.16, 0.004);
      },
      0,
      0,
      0,
      size,
    );
  }
  function mug(c, drink = 0x8a4b2c) {
    loft(
      c,
      0,
      0,
      0,
      [
        [0, 0.068, 0.068, 0.8],
        [0.02, 0.085],
        [0.15, 0.09],
        [0.17, 0.094],
        [0.172, 0.078],
      ],
      14,
    );
    disc(drink, 0, 0.165, 0, 0.077, 0.02, 14);
    at(0.1, 0.09, 0, () => hoop(c, 0, 0, 0, 0.05, 0.015, 12));
    for (let i = 0; i < 6; i++) at(0, 0.1, 0, () => stripe(white, 0, 0, 0.0915, 0.03, 0.03), (i * tau) / 6);
  }
  function pencils() {
    loft(
      iris,
      0,
      0,
      0,
      [
        [0, 0.07],
        [0.02, 0.08],
        [0.17, 0.085],
        [0.19, 0.092],
      ],
      10,
    );
    disc(ink, 0, 0.188, 0, 0.076, 0.01, 10);
    [red, gold, lagoon, orange, sky].forEach((c, i) =>
      at(
        0.04 * sin(i * 2.5),
        0.1,
        0.04 * cos(i * 2.5),
        () => {
          const h = 0.22 + 0.05 * sin(i * 4);
          rod(c, 0.014, [0, 0, 0], [0, h, 0], 6);
          loft(
            maple,
            0,
            h,
            0,
            [
              [0, 0.014],
              [0.035, 0.004],
            ],
            6,
          );
        },
        0,
        0.22 * cos(i * 2.5),
        -0.24 * sin(i * 2.5),
      ),
    );
  }
  function scroll(c, r, l, band = rose) {
    const start = pos.length / 3;
    let last;
    for (const [h, k] of [
      [0, r],
      [l, r],
    ]) {
      const s = pos.length / 3;
      for (let i = 0; i < 12; i++)
        point(
          c,
          r * sin((i * tau) / 12),
          h,
          r * cos((i * tau) / 12),
          sin((i * tau) / 12),
          0,
          cos((i * tau) / 12),
        );
      if (last !== undefined) join(last, s, 12);
      last = s;
    }
    for (const h of [0.001, l])
      flat(0, h, 0, () => {
        disk(h > 0.1 ? 0xf7e4b8 : cedar, 0, 0, 0, r, r);
        ring(0xb98a5e, 0, 0, 0.003, r * 0.75, 0.008, 12);
        disk(plum, 0, 0, 0.003, r * 0.36, r * 0.36, 0, 8);
      });
    loft(
      band,
      0,
      l * 0.45,
      0,
      [
        [0, r + 0.005],
        [0.05, r + 0.005],
      ],
      12,
    );
    return start;
  }
  // Storage cartons. Every lid carries a box wallpaper label.
  function carton(w, h, d, art, open = false) {
    slab(card, 0, 0.04, 0, w - 0.02, 0.08, d - 0.02, 0.03);
    slab(kraft, 0, h / 2, 0, w, h - 0.02, d, 0.035);
    const r = (z) =>
      at(0, h * 0.48, z, () => {
        slab(mist, -w * 0.17, 0, 0, w * 0.46, h * 0.46, 0.012, 0.02);
        wallpaper(art, -w * 0.17, 0.02, 0.0075, w * 0.4, h * 0.3);
        writing(-w * 0.17, -h * 0.175, 0.0075, w * 0.34, 1);
        for (const u of [0.2, 0.32]) {
          cut(cedar, 0.001, [
            [w * u - 0.03, -0.02],
            [w * u + 0.03, -0.02],
            [w * u, 0.05],
          ]);
          stripe(cedar, w * u, -0.06, 0.001, 0.022, 0.09);
        }
      });
    r(d / 2 + 0.004);
    stripe(tape, 0, h - 0.1, d / 2 + 0.003, 0.11, 0.2);
    if (!open) {
      slab(0xf0b65f, 0, h - 0.03, 0, w + 0.02, 0.06, d + 0.02, 0.03);
      flat(0, h + 0.002, 0, () => {
        stripe(tape, 0, 0, 0, 0.12, d);
        stripe(0xe3a955, 0, 0, 0.002, 0.008, d - 0.03);
        stripe(mist, w * 0.29, -d * 0.02, 0.001, w * 0.3, d * 0.66);
        wallpaper(art, w * 0.29, d * 0.06, 0.004, w * 0.25, d * 0.42);
        writing(w * 0.29, -d * 0.24, 0.004, w * 0.22, 1);
        specimen(8, -w * 0.28, d * 0.18, 0.001, 0.085);
        for (const v of [-0.12, -0.2, -0.28]) stripe(cedar, -w * 0.28, d * v, 0.001, w * 0.24, 0.018);
      });
    } else {
      slab(plum, 0, h - 0.012, 0, w - 0.06, 0.02, d - 0.06, 0.02);
      for (const s of both) {
        at(
          (s * w) / 2,
          h - 0.01,
          0,
          () => {
            slab(0xf0b65f, s * 0.12, 0, 0, 0.25, 0.022, d - 0.02, 0.01);
          },
          0,
          0,
          -s * 1.02,
        );
        at(
          0,
          h - 0.01,
          (s * d) / 2,
          () => {
            slab(kraft, 0, 0, s * 0.12, w - 0.02, 0.022, 0.24, 0.01);
          },
          0,
          s * 0.7,
        );
      }
    }
  }
  // Chalet case: painted back, scalloped pediment, folk-painted drawers.
  function spineRow(x, y, z, w, h, d = 0.34) {
    let u = x - w / 2,
      i = floor(random() * 8);
    while (u < x + w / 2 - 0.07) {
      const t = min(x + w / 2 - u, 0.075 + random() * 0.055),
        k = h * (0.72 + random() * 0.24),
        c = covers[(i++ * 3) % 8],
        lean = random() < 0.1 ? 0.13 : 0;
      at(
        u + t / 2,
        y,
        z,
        () => {
          slab(c, 0, k / 2, 0, t - 0.008, k, d, 0.014);
          slab(cream, 0, k + 0.001, -0.01, t - 0.03, 0.008, d - 0.03, 0.004);
          stripe(i % 3 ? gold : white, 0, k * 0.76, d / 2 + 0.003, t - 0.03, 0.03);
          stripe(i % 3 ? cream : gold, 0, k * 0.3, d / 2 + 0.003, t - 0.03, i % 2 ? 0.07 : 0.018);
        },
        0,
        0,
        lean,
      );
      u += t + (lean ? 0.05 : 0);
      if (random() < 0.035) {
        at(u + 0.05, y, z + 0.08, () => pencils(), 0, 0, 0, 0.8);
        u += 0.15;
      }
    }
  }
  function petals(x, y, z, r, c = rose) {
    for (let i = 0; i < 6; i++)
      disk(
        c,
        x + r * 0.55 * sin((i * tau) / 6),
        y + r * 0.55 * cos((i * tau) / 6),
        z,
        r * 0.4,
        r * 0.4,
        0,
        8,
      );
    disk(gold, x, y, z + lay, r * 0.3, r * 0.3, 0, 8);
    for (const s of both) disk(mint, x + s * r * 1.5, y, z, r * 0.55, r * 0.2, s * 0.3, 8);
  }
  function drawer(x, y, z, w, h, c = iris) {
    panel(maple, x, y, z, w, h, 0.03, 0.03);
    panel(c, x, y, z + 0.016, w - 0.05, h - 0.05, 0.02, 0.025);
    petals(x - w * 0.28, y, z + 0.029, 0.042);
    petals(x + w * 0.28, y, z + 0.029, 0.042);
    oval(brass, x, y, z + 0.045, 0.032, 0.03, 0.026, 8);
  }
  function bookcase(x, z, w, h, d, rows = 2, crest = true) {
    const back = z - d / 2,
      front = z + d / 2,
      base = 0.4,
      step = (h - base - 0.08) / rows;
    slab(dusk, x, h / 2, back + 0.06, w - 0.1, h - 0.06, 0.1, 0.02);
    slab(cedar, x, 0.05, z, w - 0.03, 0.1, d - 0.05, 0.04);
    slab(honey, x, 0.23, z - 0.02, w - 0.06, 0.32, d - 0.08, 0.03);
    for (const s of both) drawer(x + s * w * 0.235, 0.23, front - 0.05, w * 0.43, 0.25);
    for (const s of both) {
      slab(oak, x + s * (w / 2 - 0.045), h / 2, z, 0.09, h, d, 0.03);
      slab(maple, x + s * (w / 2 - 0.045), h / 2, front + 0.002, 0.05, h - 0.12, 0.02, 0.01);
    }
    for (let j = 0; j < rows; j++) {
      const y = base + j * step;
      slab(honey, x, y, z, w - 0.12, 0.06, d - 0.04, 0.015);
      slab(maple, x, y, front - 0.01, w - 0.12, 0.066, 0.03, 0.012);
      spineRow(x, y + 0.03, front - 0.24, w - 0.24, step - 0.09, min(0.36, d - 0.2));
    }
    top(x, h + 0.04, z, w + 0.05, d + 0.06);
    if (!crest) return;
    const n = Math.round(w / 0.16);
    for (let i = 0; i < n; i++)
      button(
        i % 2 ? lilac : iris,
        x + ((i - (n - 1) / 2) * (w - 0.12)) / n,
        h - 0.075,
        front + 0.012,
        0.055,
        0.02,
        10,
      );
  }
  // Low flat file with shallow map drawers. Backs onto the walkable row.
  function flatFile(x, z, w, h, d) {
    slab(cedar, x, 0.05, z, w - 0.05, 0.1, d - 0.05, 0.04);
    slab(oak, x, h / 2 + 0.02, z, w - 0.02, h - 0.1, d - 0.02, 0.04);
    for (let i = 0; i < 3; i++) slab(maple, x, 0.2 + i * 0.17, z - d / 2 + 0.005, w - 0.16, 0.13, 0.03, 0.02);
    top(x, h, z, w + 0.02, d + 0.02);
  }
  function snail() {
    // Tipped to show the velvet spiral from the high field camera.
    puff(petrol, 0, 0.07, 0.01, 0.53, 0.14, 0.322, 0.71, 14, 6);
    puff(lagoon, 0.159, 0.17, 0.067, 0.2, 0.27, 0.23, 0.83, 12, 6);
    at(
      -0.073,
      0.234,
      -0.035,
      () => {
        puff(wine, 0, 0, 0, 0.382, 0.369, 0.34, 0.83, 16, 8);
        oval(rose, 0.008, 0.006, 0.08, 0.168, 0.164, 0.118, 14);
        const spiral = Array.from({ length: 28 }, (_, i) => {
          const a = 0.41 * i,
            r = 0.012 + 0.0047 * i;
          return [0.008 + r * cos(a), 0.006 + r * sin(a), 0.08 + 0.116 * Math.sqrt(1 - (r / 0.17) ** 2)];
        });
        tube(cream, 0.012, spiral, 33, 5);
        for (let i = 0; i < 12; i++) {
          const a = (tau * i) / 12;
          oval(maple, 0.177 * cos(a), 0.168 * sin(a), 0.062, 0.008, 0.009, 0.008, 6);
        }
      },
      -0.35,
      -0.5,
    );
    for (const d of both) {
      const x = 0.161 + d * 0.069;
      rod(petrol, 0.017, [0.158 + d * 0.043, 0.255, 0.099], [x, 0.359, 0.105], 6);
      oval(mint, x, 0.359, 0.108, 0.042, 0.044, 0.044);
      oval(ink, x, 0.375, 0.141, 0.021, 0.024, 0.017, 8);
      oval(white, x - 0.006, 0.384, 0.153, 0.007, 0.008, 0.006, 6);
      oval(cream, 0.158 + d * 0.05, 0.237, 0.163, 0.017, 0.009, 0.008, 7);
    }
    tube(
      petrol,
      0.007,
      [
        [0.136, 0.22, 0.181],
        [0.161, 0.206, 0.182],
        [0.188, 0.22, 0.176],
      ],
      5,
      4,
    );
  }
  function moth() {
    // One graphite seam under each pink forewing; spots sit on the
    // rounded surface rather than on a separate face card.
    for (const d of both) {
      at(
        d * 0.155,
        0.134,
        0.009,
        () => {
          puff(iris, 0, 0, 0, 0.252, 0.18, 0.154, 0.85, 12, 6);
          oval(mint, d * 0.031, 0.018, 0.064, 0.049, 0.042, 0.022, 8);
        },
        d * 0.15,
        -0.48,
        -d * 0.51,
      );
      at(
        d * 0.195,
        0.278,
        -0.016,
        () => {
          puff(dusk, 0, 0, 0, 0.421, 0.217, 0.185, 0.84, 14, 7);
          puff(rose, d * 0.003, 0, 0.025, 0.374, 0.176, 0.165, 0.86, 14, 7);
          oval(gold, d * 0.08, 0.002, 0.087, 0.056, 0.055, 0.021, 10);
          oval(cream, d * 0.081, 0.004, 0.106, 0.031, 0.03, 0.012, 8);
          for (const x of [-0.097, -0.056, -0.015]) oval(maple, d * x, 0.017, 0.099, 0.011, 0.011, 0.008, 6);
        },
        d * 0.12,
        -0.5,
        d * 0.513,
      );
      tube(
        plum,
        0.011,
        [
          [d * 0.032, 0.305, 0.082],
          [d * 0.048, 0.406, 0.056],
          [d * 0.092, 0.445, 0.051],
        ],
        6,
        5,
      );
      oval(gold, d * 0.091, 0.445, 0.051, 0.023, 0.023, 0.024, 7);
    }
    puff(plum, 0, 0.161, 0.08, 0.169, 0.324, 0.177, 0.9, 12, 6);
    oval(cream, 0, 0.267, 0.117, 0.114, 0.112, 0.103, 12);
    for (const d of both) {
      oval(ink, d * 0.047, 0.301, 0.205, 0.016, 0.021, 0.014, 8);
      oval(rose, d * 0.07, 0.268, 0.198, 0.023, 0.012, 0.009, 8);
    }
    oval(gold, 0, 0.19, 0.194, 0.033, 0.022, 0.013, 8);
  }
  function flowerBox(x, y, z, w) {
    slab(dusk, x, y + 0.07, z, w, 0.15, 0.2, 0.03);
    slab(lilac, x, y + 0.14, z, w + 0.03, 0.03, 0.23, 0.02);
    slab(plum, x, y + 0.155, z, w - 0.05, 0.012, 0.15, 0.02);
    const n = Math.round(w / 0.13);
    for (let i = 0; i < n; i++) {
      const u = x + (i - (n - 1) / 2) * 0.13,
        h = 0.1 + 0.06 * random(),
        c = [rose, white, gold, 0xff9a5c][i % 4];
      for (let j = 0; j < 4; j++)
        oval(
          [leafy, pine, 0x86bc37][j % 3],
          u + 0.05 * sin(j * 1.7 + i),
          y + 0.17 + 0.03 * (j % 2),
          z + 0.05 * cos(j * 1.7 + i),
          0.035,
          0.05,
          0.055,
          6,
        );
      at(
        u,
        y + 0.17 + h,
        z + 0.03,
        () => {
          for (let j = 0; j < 5; j++)
            oval(c, 0.036 * sin((j * tau) / 5), 0.036 * cos((j * tau) / 5), 0, 0.028, 0.028, 0.018, 6);
          oval(gold, 0, 0, 0.014, 0.02, 0.02, 0.016, 6);
        },
        0.2 * sin(i),
        -0.5,
      );
    }
  }

  // ------------------------------------------------------------------ floor
  const blocks = [];
  for (let z = 1; z < height; z++) for (let x = 0; x < width; x++) if (map.solid(x, z)) blocks.push([x, z]);
  function daylight(x, z) {
    let gap = min(x + 0.5, width - 0.5 - x);
    for (const [u, v] of blocks) gap = min(gap, hypot(max(abs(u - x) - 0.42, 0), max(abs(v - z) - 0.42, 0)));
    // Two window shafts fall down the aisle and warm the way out.
    const shaft = exp(-1.6 * (x + 0.38 * z - 6.2) ** 2) + 0.7 * exp(-2.4 * (x + 0.38 * z - 7.9) ** 2);
    return (
      (0.9 + 0.15 * shaft + 0.12 * exp(-0.4 * ((x - exit) ** 2 + (z - south) ** 2))) *
      (1 - 0.34 * exp(-4.6 * gap) - 0.12 * exp(-1.4 * gap))
    );
  }
  slab(ink, middle, -0.5, (height - 1) / 2, width + 0.5, 0.2, height + 0.5, 0.2);
  slab(plum, middle, -0.12, (height - 1) / 2, width + 0.1, 0.2, height + 0.12, 0.1);
  // Fieldstone footing with moss in the joints.
  function footing(a, b, fixed, along) {
    for (let row = 0; row < 2; row++)
      for (let u = a + (row ? -0.12 : 0); u < b;) {
        const w = 0.26 + random() * 0.3,
          h = 0.2 + random() * 0.05,
          c = choose([0x7c7ba0, 0x918bab, 0x6b6e95, 0xa79bae, 0x86809c]);
        const y = -0.44 + row * 0.21,
          out = 0.05 * random();
        if (along) puff(c, u + w / 2, y, fixed + out, w - 0.015, h, 0.34, 0.6, 10, 5);
        else puff(c, fixed, y, u + w / 2, 0.34, h, w - 0.015, 0.6, 10, 5);
        if (random() < 0.3) {
          const t = u + w;
          along
            ? oval(0x6d9a48, t, y + 0.09, fixed + 0.12, 0.06, 0.035, 0.06, 6)
            : oval(0x6d9a48, fixed, y + 0.09, t, 0.06, 0.035, 0.06, 6);
        }
        u += w;
      }
  }
  footing(-0.8, width - 0.2, south + 0.16, true);
  for (const x of [-0.72, width - 0.28]) footing(-0.3, south + 0.1, x, false);
  finish("Fieldstone footing");

  const board = 0.334,
    tones = [0xf2d3a0, 0xecc78f, 0xf6dbad, 0xe6bd85, 0xf0cd97];
  for (let j = 0; j < Math.ceil((height - 0.4) / board); j++) {
    const z0 = 0.4 + j * board,
      z1 = min(south + 0.06, z0 + board);
    for (let x = -0.5 - (j % 3) * 0.9; x < width - 0.5;) {
      const w = 1.7 + random() * 1.5,
        a = max(-0.5, x),
        b = min(width - 0.5, x + w);
      x += w;
      if (b - a < 0.03) continue;
      const c = choose(tones),
        n = max(1, Math.ceil((b - a) / 0.3)),
        start = pos.length / 3,
        k = 0.97 + random() * 0.07;
      // Rounded arris on the long edges, with drifting grain between them.
      const cols = [
        [0, 0.6],
        [0.05, 1.1],
        [0.3, 1.0],
        [0.68, 1.04],
        [0.955, 1.05],
        [1, 0.62],
      ];
      for (let i = 0; i <= n; i++)
        for (const [t, l] of cols) {
          const u = a + ((b - a) * i) / n,
            v = z0 + (z1 - z0) * t,
            end = (i === 0 && a > -0.5) || (i === n && b < width - 0.5) ? 0.74 : 1;
          point(
            c,
            u,
            l < 0.7 ? -0.012 : 0,
            v,
            0,
            1,
            0,
            1.2 * k * l * end * daylight(u, v) * (1 + 0.025 * sin(u * 5 + j * 2 + t * 7)),
          );
        }
      const m = cols.length;
      for (let i = 0; i < n; i++)
        for (let q = 0; q < m - 1; q++) {
          const s = start + i * m + q;
          quad(s, s + 1, s + m + 1, s + m);
        }
      flat((a + b) / 2, 0.0045, (z0 + z1) / 2, () => {
        const light = (u, v) => 1.16 * daylight((a + b) / 2 + u, (z0 + z1) / 2 - v);
        for (let i = 0; i < (b - a) * 3; i++) {
          const u = (random() - 0.5) * max(0, b - a - 0.6),
            v = (random() - 0.5) * 0.24;
          stripe(i % 4 ? 0xd6a768 : 0xffe7bd, u, v, 0, 0.16 + random() * 0.36, 0.008, 0, light(u, v));
        }
        if (random() < 0.3 && b - a > 0.9) {
          const u = (random() - 0.5) * (b - a - 0.6),
            l = light(u, 0);
          disk(0xc58f55, u, 0.02, 0, 0.055, 0.034, 0, 10, l);
          disk(0x9a6239, u, 0.02, 0.003, 0.03, 0.018, 0, 8, l);
        }
        for (const s of both)
          for (const v of both)
            if (b - a > 0.6)
              disk(0x9a6a45, s * ((b - a) / 2 - 0.07), v * 0.095, 0, 0.014, 0.014, 0, 6, light(0, 0));
      });
    }
  }
  finish("Spruce boards in window light", true);

  // Raspberry mat at the double exit.
  const doorZ = warps[0].z;
  slab(plum, exit, 0.005, doorZ, 1.98, 0.012, 0.94, 0.06);
  slab(rose, exit, 0.012, doorZ, 1.93, 0.01, 0.89, 0.05);
  slab(cream, exit, 0.0165, doorZ, 1.78, 0.007, 0.75, 0.04);
  slab(0xd9445f, exit, 0.02, doorZ, 1.72, 0.007, 0.69, 0.035);
  flat(exit, 0.0265, doorZ, () => {
    for (const s of both) {
      petals(s * 0.62, 0, 0, 0.085, cream);
      for (const v of both) pen(0xf7a3ac, 0, 0.02, [s * 0.3, v * 0.26], [s * 0.44, 0]);
    }
    specimen(8, 0, 0, 0, 0.2);
  });
  for (let i = 0; i < 24; i++)
    for (const s of both)
      slab(
        i % 2 ? cream : rose,
        exit + (i - 11.5) * 0.08,
        0.008,
        doorZ + s * 0.485,
        0.035,
        0.01,
        0.05,
        0.008,
      );
  slab(0x8b86a8, exit, -0.08, south + 0.16, 2.16, 0.16, 0.36, 0.06);
  slab(0xb2abc6, exit, 0.0, south + 0.16, 2.1, 0.03, 0.32, 0.06);
  finish("Raspberry doormat and stone step", true);

  // -------------------------------------------------------------- log shell
  const pitch = 0.29,
    logs = [0xe39a50, 0xeaa65c, 0xd88c45, 0xf0b069];
  function timber(alongX, a, b, y, fixed, r, i) {
    const n = max(2, Math.round((b - a) / 0.45)),
      m = 12,
      start = pos.length / 3,
      c = logs[i % 4];
    for (let j = 0; j <= n; j++) {
      const u = a + ((b - a) * j) / n,
        rr = r * (1 + 0.035 * sin(u * 2.3 + i * 1.9) + 0.02 * sin(u * 7 + i));
      for (let k = 0; k < m; k++) {
        const q = (k * tau) / m,
          s = sin(q),
          t = cos(q),
          l = 0.94 + 0.1 * sin(k * 2.7 + i) + 0.06 * sin(u * 3 + k * 1.4 + i * 2);
        alongX
          ? point(c, u, y + rr * t, fixed + rr * s, 0, t, s, l)
          : point(c, fixed + rr * s, y + rr * t, u, s, t, 0, l);
      }
      if (j) join(start + (j - 1) * m, start + j * m, m);
    }
  }
  // Sawn end: bark, pale sapwood and drawn growth rings.
  function sawn(x, y, z, r, i) {
    at(
      x,
      y,
      z,
      () => {
        button(cedar, 0, 0, -0.01, r * 1.01, 0.03, 14);
        disk(0xffdc9c, 0, 0, 0.007, r * 0.9, r * 0.9, 0, 14);
        for (const k of [0.68, 0.42]) ring(0xdc9a52, r * 0.05 * sin(i), 0, 0.011, r * k, 0.012, 14);
        disk(0xc27a3c, r * 0.05 * sin(i), 0, 0.011, r * 0.13, r * 0.13, 0, 8);
        pen(0xc27a3c, 0.014, 0.01, [0, 0], [r * 0.8 * sin(i * 2), r * 0.8 * cos(i * 2)]);
      },
      0,
      0,
      i,
    );
  }
  slab(0xf6dfae, middle, 1.62, 0.02, width + 0.2, 3.2, 0.3, 0.02);
  for (let i = 0; i < 11; i++) timber(true, -0.98, width - 0.02, 0.16 + i * pitch, 0.19, 0.157, i);
  slab(cedar, middle, 0.07, 0.37, width, 0.14, 0.08, 0.02);
  slab(honey, middle, 0.145, 0.375, width, 0.03, 0.1, 0.012);
  // The side walls step down log by log, showing every sawn end.
  const reach = [south + 0.02, south + 0.02, 5.15, 3.75, 3.05, 2.6, 2.25, 1.95, 1.7, 1.48, 1.3];
  for (const s of both)
    reach.forEach((z, i) => {
      const x = middle + s * (width / 2 + 0.17),
        y = 0.1 + i * pitch;
      timber(false, -0.18 - (i % 2) * 0.12, z, y, x, 0.152, i + 3);
      sawn(x, y, z + 0.006, 0.152, i + s);
    });
  for (const [a, b] of [
    [-0.55, exit - 1.1],
    [exit + 1.1, width - 0.45],
  ]) {
    timber(true, a, b, 0.075, south + 0.17, 0.135, 2);
    for (let x = a + 0.35; x < b; x += 0.8)
      flat(x, 0.212, south + 0.17, () => pen(0xc77f3f, 0, 0.012, [-0.2, 0.02], [0.16, -0.01]));
  }
  for (const x of [-0.67, width - 0.33]) for (const y of [0.075]) sawn(x, y + 0.05, south + 0.31, 0.17, 1);
  for (const s of both)
    for (const u of [1.1]) {
      slab(cedar, exit + s * u, 0.16, south + 0.17, 0.16, 0.44, 0.34, 0.05);
      slab(iris, exit + s * u, 0.39, south + 0.17, 0.2, 0.05, 0.38, 0.05);
      oval(gold, exit + s * u, 0.46, south + 0.17, 0.075, 0.075, 0.075, 10);
    }
  finish("Stacked spruce logs");

  // Eaves: painted fascia with cut-out scallops under violet shingles.
  slab(cedar, middle, 3.3, 0.1, width + 1.0, 0.16, 0.7, 0.04);
  for (let r = 0; r < 3; r++)
    for (let i = 0, n = 38; i < n; i++) {
      const w = (width + 1.1) / n,
        x = middle + (i - (n - 1) / 2) * w + (r % 2 ? w / 2 : 0);
      at(
        x,
        3.43 + 0.11 * r,
        0.42 - 0.22 * r,
        () =>
          slab(
            [0x5a55b0, 0x6a67c8, 0x4e4a9c, 0x7a76d4][(i * 5 + r * 3) % 4],
            0,
            0,
            0,
            w - 0.012,
            0.05,
            0.34,
            0.05,
          ),
        0,
        0.45,
      );
    }
  slab(lilac, middle, 3.74, -0.2, width + 1.14, 0.07, 0.2, 0.03);
  slab(cream, middle, 3.26, 0.5, width + 1.0, 0.13, 0.06, 0.02);
  for (let i = 0, n = 30; i < n; i++) {
    const x = middle + ((i - (n - 1) / 2) * (width + 0.96)) / n;
    cut(cream, 0.5, [
      [x - 0.2, 3.2],
      [x - 0.2, 3.14],
      [x - 0.13, 3.05],
      [x, 3.0],
      [x + 0.13, 3.05],
      [x + 0.2, 3.14],
      [x + 0.2, 3.2],
    ]);
    disk(i % 2 ? rose : iris, x, 3.115, 0.504, 0.045, 0.045, 0, 10);
    disk(i % 2 ? rose : iris, x, 3.262, 0.533, 0.025, 0.025, 0, 8);
  }
  for (const x of [-0.4, 4.52, 6.52, 8.55, 10.4]) {
    slab(oak, x, 1.62, 0.38, 0.15, 3.1, 0.13, 0.03);
    slab(honey, x, 1.62, 0.45, 0.08, 3.0, 0.03, 0.012);
    slab(cedar, x, 2.86, 0.45, 0.22, 0.16, 0.16, 0.03);
  }
  finish("Violet shingles and carved fascia");

  // ------------------------------------------------------ window on Meteor Falls
  at(5.52, 2.06, 0.37, () => {
    panel(plum, 0, 0, 0, 1.72, 1.52, 0.12, 0.04);
    wash(0xffe9c2, 0x58b5ee, 0, 0, 0.064, 1.56, 1.36, 1.25);
    const f = (c, z, l, ...q) => cut(c, z, q, l);
    for (const [x, y, r] of [
      [-0.5, 0.42, 0.13],
      [-0.36, 0.4, 0.1],
      [0.48, 0.5, 0.11],
      [0.6, 0.47, 0.08],
    ])
      disk(white, x, y, 0.068, r * 1.3, r * 0.6, 0, 12, 1.2);
    // Crags with ash on their shoulders, the falls, then the river meadow.
    f(
      0x9d93c9,
      0.071,
      1.1,
      [-0.78, -0.2],
      [-0.6, 0.2],
      [-0.42, 0.08],
      [-0.12, 0.5],
      [0.12, 0.22],
      [0.36, 0.4],
      [0.78, -0.02],
      [0.78, -0.6],
      [-0.78, -0.6],
    );
    f(
      0xf0ecfa,
      0.075,
      1.15,
      [-0.24, 0.33],
      [-0.12, 0.5],
      [0.04, 0.315],
      [-0.06, 0.36],
      [-0.12, 0.28],
      [-0.18, 0.35],
    );
    f(0xf0ecfa, 0.075, 1.15, [0.25, 0.33], [0.36, 0.4], [0.5, 0.28], [0.38, 0.31]);
    f(0x75679f, 0.078, 1.05, [-0.78, -0.1], [-0.55, 0.05], [-0.32, 0.02], [-0.27, -0.6], [-0.78, -0.6]);
    f(0x75679f, 0.078, 1.05, [0.78, 0.12], [0.5, 0.1], [0.22, 0.0], [0.14, -0.6], [0.78, -0.6]);
    f(0x4c4274, 0.081, 1, [-0.27, -0.02], [0.17, -0.04], [0.17, -0.6], [-0.29, -0.6]);
    f(0xc7f3ff, 0.085, 1.3, [-0.14, -0.05], [0.08, -0.06], [0.13, -0.46], [-0.2, -0.46]);
    for (const x of [-0.09, -0.02, 0.05]) stripe(white, x, -0.25, 0.089, 0.022, 0.38, 0, 1.3);
    f(0x64c3e6, 0.085, 1.15, [-0.3, -0.46], [0.24, -0.46], [0.55, -0.68], [-0.62, -0.68]);
    for (const x of [-0.14, -0.02, 0.1]) disk(white, x, -0.45, 0.09, 0.08, 0.035, 0, 10, 1.25);
    f(0x6fb855, 0.085, 1.15, [-0.78, -0.36], [-0.42, -0.44], [-0.26, -0.5], [-0.62, -0.68], [-0.78, -0.68]);
    f(0x6fb855, 0.085, 1.15, [0.78, -0.32], [0.4, -0.42], [0.22, -0.5], [0.55, -0.68], [0.78, -0.68]);
    for (const [x, y, s] of [
      [-0.68, -0.42, 0.3],
      [-0.52, -0.5, 0.22],
      [0.6, -0.4, 0.32],
      [0.72, -0.5, 0.24],
      [0.44, -0.5, 0.18],
    ])
      for (let j = 0; j < 3; j++)
        f(
          [0x1f6a50, 0x2f8a55, 0x4fa85c][j],
          0.089 + j * lay,
          1.1,
          [x - s * (0.36 - j * 0.08), y + j * s * 0.35],
          [x + s * (0.36 - j * 0.08), y + j * s * 0.35],
          [x, y + j * s * 0.35 + s * 0.6],
        );
    for (const [x, w] of [
      [-0.5, 0.09],
      [-0.38, 0.03],
      [0.3, 0.08],
    ])
      stripe(0xe4fbff, x, 0.05, 0.102, w, 1.1, 0.12, 1.15);
    for (const s of both) {
      slab(honey, s * 0.81, 0, 0.1, 0.1, 1.62, 0.14, 0.03);
    }
    for (const s of both) slab(cream, s * 0.29, 0, 0.12, 0.045, 1.4, 0.05, 0.015);
    slab(cream, 0, 0.12, 0.12, 1.56, 0.045, 0.05, 0.015);
    slab(honey, 0, 0.74, 0.1, 1.72, 0.12, 0.15, 0.03);
    slab(oak, 0, -0.74, 0.13, 1.86, 0.1, 0.24, 0.03);
    slab(maple, 0, -0.69, 0.13, 1.9, 0.03, 0.27, 0.02);
    // Gingham curtains tied back to brass knobs.
    rod(brass, 0.022, [-0.92, 0.73, 0.24], [0.92, 0.73, 0.24], 8);
    for (const s of both) {
      oval(gold, s * 0.94, 0.73, 0.24, 0.045, 0.045, 0.045, 8);
      const n = 12,
        m = 10,
        start = pos.length / 3;
      for (let j = 0; j <= m; j++)
        for (let i = 0; i <= n; i++) {
          const v = j / m,
            u = i / n,
            w = 0.52 - 0.36 * sin(min(1, v * 1.45) * half) ** 2 + 0.1 * max(0, v - 0.7),
            x = s * (0.88 - w * u),
            y = 0.72 - 1.28 * v + 0.05 * u * sin(v * PI);
          const check = (Math.floor(i / 2) % 2) + (j % 2),
            c = [0xfff1e2, 0xf0899a, 0xd64560][check];
          point(c, x, y, 0.235 + 0.022 * sin(u * PI * 6), 0.5 * s * cos(u * PI * 6), 0.1, 1);
          if (i && j) {
            const a = start + j * (n + 1) + i;
            quad(a - n - 2, a - n - 1, a, a - 1);
          }
        }
      slab(gold, s * 0.79, -0.17, 0.27, 0.2, 0.05, 0.07, 0.02);
    }
    for (let i = 0; i < 13; i++)
      cut([0xfff1e2, 0xe25a72][i % 2], 0.29, [
        [-0.91 + i * 0.14, 0.72],
        [-0.77 + i * 0.14, 0.72],
        [-0.785 + i * 0.14, 0.56],
        [-0.84 + i * 0.14, 0.52],
        [-0.895 + i * 0.14, 0.56],
      ]);
  });
  flowerBox(5.52, 1.38, 0.6, 1.4);
  finish("Window on Meteor Falls");

  // ---------------------------------------------------------------- note wall
  at(3.99, 2.07, 0.37, () => {
    panel(cedar, 0, 0, 0, 0.94, 1.66, 0.08, 0.03);
    panel(0xd79a58, 0, 0, 0.025, 0.86, 1.58, 0.07, 0.02);
    for (let i = 0; i < 90; i++)
      disk(
        i % 2 ? 0xe9b476 : 0xbd7c42,
        (random() - 0.5) * 0.8,
        (random() - 0.5) * 1.5,
        0.062,
        0.014,
        0.012,
        0,
        5,
      );
  });
  pinned(3.8, 2.6, 0.436, 0.06, "specimen", 0, 0.36, 0.42);
  pinned(4.21, 2.57, 0.44, -0.07, "scene", 1, 0.34, 0.44, 0xfff0c2);
  pinned(3.8, 2.1, 0.442, -0.05, "grid", 1, 0.38, 0.44, cobalt);
  pinned(4.22, 2.08, 0.446, 0.05, "specimen", 5, 0.35, 0.43);
  pinned(3.82, 1.62, 0.45, 0.08, "scene", 2, 0.36, 0.42);
  pinned(4.21, 1.6, 0.454, -0.05, "core", 0, 0.35, 0.42, 0xfff0c2);
  // Yarn ties the wallpaper studies back to the box they belong in.
  tube(
    red,
    0.009,
    [
      [3.8, 2.79, 0.48],
      [4.0, 2.42, 0.49],
      [3.8, 2.29, 0.48],
    ],
    6,
    4,
  );
  tube(
    red,
    0.009,
    [
      [3.8, 2.29, 0.48],
      [4.1, 2.3, 0.5],
      [4.22, 2.27, 0.48],
      [4.21, 1.79, 0.48],
    ],
    8,
    4,
  );
  // Overflow above the cases, taped straight to the logs.
  for (const [x, y, a, ...q] of [
    [0.0, 2.62, 0.05, "scene", 3, 0.36, 0.42],
    [0.42, 2.68, -0.08, "specimen", 1, 0.34, 0.4, 0xfff0c2],
    [0.85, 2.6, 0.06, "chart", 0, 0.34, 0.42],
    [1.95, 2.66, -0.04, "scene", 0, 0.36, 0.42],
    [2.38, 2.6, 0.07, "wires", 0, 0.36, 0.42, cobalt],
    [2.8, 2.68, -0.06, "specimen", 6, 0.34, 0.4],
    [9.15, 2.64, 0.06, "specimen", 2, 0.36, 0.42],
    [9.6, 2.58, -0.07, "grid", 2, 0.36, 0.44],
    [10.03, 2.66, 0.05, "scene", 5, 0.34, 0.42, 0xfff0c2],
  ])
    pinned(x, y, 0.385, a, ...q);
  // Rolled charts in a copper-hooped barrel below the board.
  at(3.99, 0, 0.98, () => {
    loft(
      oak,
      0,
      0,
      0,
      [
        [0, 0.27, 0.27, 0.8],
        [0.05, 0.3],
        [0.3, 0.345],
        [0.55, 0.32],
        [0.6, 0.315],
      ],
      16,
    );
    for (let i = 0; i < 16; i++) at(0, 0.3, 0, () => stripe(cedar, 0, 0, 0.346, 0.012, 0.36), (i * tau) / 16);
    for (const [y, r] of [
      [0.12, 0.322],
      [0.46, 0.338],
    ])
      loft(
        brass,
        0,
        y,
        0,
        [
          [0, r],
          [0.045, r + 0.006],
        ],
        16,
      );
    disc(plum, 0, 0.602, 0, 0.272, 0.008, 16);
    [
      [-0.13, -0.05, 0.06, 0.74, -0.16, 0.1, white, rose],
      [0.1, -0.1, 0.055, 0.86, 0.1, 0.14, 0xf7d99a, lagoon],
      [0, 0.08, 0.065, 0.66, 0.04, -0.14, cobalt, gold],
      [0.17, 0.08, 0.05, 0.7, 0.24, -0.06, white, iris],
      [-0.16, 0.12, 0.045, 0.6, -0.26, -0.12, 0xffe7b0, red],
      [-0.02, -0.16, 0.05, 0.92, -0.03, 0.16, white, gold],
    ].forEach(([x, z, r, l, a, b, c, d]) => at(x, 0.34, z, () => scroll(c, r, l, d), 0, -b, -a));
  });
  finish("Wallpaper studies and rolled charts");

  // ---------------------------------------------------------------- cases
  for (const [x, w] of [
    [0.5, 1.94],
    [2.5, 1.94],
    [9.5, 1.9],
  ])
    bookcase(x, 0.97, w, 1.92, 0.88);
  const high = 1.985;
  at(0.03, high, 1.06, moth, 0.1, 0, 0, 1.05);
  pile(0.8, 0.95, 2, high, 0.52, 0.46);
  at(1.25, high, 1.0, pencils, 0, 0, 0, 1.15);
  at(2.02, high, 1.02, snail, 0.1, 0, 0, 1.3);
  plant(2.62, high, 0.92, 0.72);
  at(
    3.14,
    high + 0.075,
    0.95,
    () => {
      for (let i = 0; i < 3; i++)
        at(
          (i - 1) * 0.12,
          i === 1 ? 0.1 : 0,
          0,
          () => scroll([white, 0xf7d99a, cobalt][i], 0.065, 0.62, [rose, lagoon, gold][i]),
          0,
          half,
        );
    },
    0,
    0,
    0,
    0.8,
  );
  pile(9.0, 0.98, 3, high, 0.56, 0.48);
  plant(9.62, high, 0.92, 0.7);
  at(
    10.12,
    high,
    1.02,
    () => {
      slab(lagoon, 0, 0.13, 0, 0.42, 0.26, 0.42, 0.03);
      slab(mint, 0, 0.27, 0, 0.45, 0.04, 0.45, 0.03);
      at(0, 0.13, 0.212, () => {
        stripe(cream, 0, 0, 0, 0.24, 0.13);
        wallpaper(3, 0, 0, 0.003, 0.2, 0.1);
      });
    },
    -0.1,
  );
  finish("Chalet cases");

  // --------------------------------------------------------- notebook desk
  function longDesk(x, w) {
    for (const s of both) for (const v of both) leg(x + s * (w / 2 - 0.13), 0.95 + v * 0.33, 0.72);
    slab(oak, x, 0.66, 1.28, w - 0.2, 0.15, 0.06, 0.02);
    for (const s of both) drawer(x + s * w * 0.24, 0.645, 1.32, w * 0.4, 0.16, lagoon);
    slab(cedar, x, 0.18, 0.66, w - 0.26, 0.07, 0.06, 0.02);
    top(x, 0.81, 0.95, w, 0.92);
  }
  longDesk(5.5, 1.96);
  runner(5.0, 0.82, 0.96, 0.86, 0.9);
  at(4.96, 0.838, 1.02, () => openBook(rose, 1, 1.05), 0.06);
  // A hand-cut memory crystal. In the prototype on the workbench the
  // protective cage lies open; its assembled twin sits in the induction ring.
  function memoryCore(open) {
    loft(
      petrol,
      0,
      0,
      0,
      [
        [0, 0.096],
        [0.022, 0.129],
        [0.067, 0.138],
        [0.09, 0.113],
      ],
      8,
    );
    disc(brass, 0, 0.035, 0, 0.14, 0.017, 8);
    disc(gold, 0, 0.092, 0, 0.124, 0.018, 8);
    disc(ink, 0, 0.104, 0, 0.104, 0.01, 8);
    for (const d of [-1, 0, 1]) slab(gold, d * 0.037, 0.059, 0.129, 0.019, 0.037, 0.014, 0.003);
    at(
      0,
      0.106,
      0,
      () => {
        loft(
          lagoon,
          0,
          0,
          0,
          [
            [0, 0.045],
            [0.05, 0.089],
            [0.102, 0.089],
          ],
          6,
        );
        loft(
          mint,
          0,
          0,
          0,
          [
            [0.102, 0.089],
            [0.173, 0.012],
          ],
          6,
        );
        for (const d of both) rod(0xbaffef, 0.006, [d * 0.077, 0.054, 0.045], [d * 0.077, 0.104, 0.045], 5);
      },
      0.266,
    );
    at(
      open ? 0.205 : 0,
      open ? 0.121 : 0.097,
      open ? -0.023 : 0,
      () => {
        disc(dusk, 0, 0.003, 0, 0.117, 0.015, 8);
        for (const d of both) {
          tube(
            brass,
            0.011,
            [
              [d * 0.105, 0.008, 0],
              [d * 0.115, 0.117, 0],
              [d * 0.068, 0.167, 0],
              [d * 0.018, 0.186, 0],
            ],
            8,
            5,
          );
          oval(gold, d * 0.112, 0.101, 0.006, 0.017, 0.025, 0.016, 7);
        }
        disc(dusk, 0, 0.182, 0, 0.042, 0.019, 8);
        disc(gold, 0, 0.193, 0, 0.03, 0.01, 8);
      },
      -0.12,
      0,
      open ? -1.57 : 0,
    );
  }
  at(4.78, 0.838, 0.66, () => memoryCore(true));
  lie(5.62, 0.827, 1.0, 0.18, "specimen", 3, 0.4, 0.5);
  lie(5.86, 0.84, 0.72, -0.3, "scene", 4, 0.36, 0.44, 0xfff0c2);
  lie(5.62, 0.834, 0.66, 0.1, "core", 0, 0.34, 0.4, cobalt);
  at(
    6.14,
    0.818,
    0.84,
    () => {
      volume(0xd4413c, 0.44, 0.13, 0.56);
      at(0, 0.131, 0, () => volume(0xf0a53a, 0.4, 0.09, 0.5), 0.12);
      at(0, 0.222, 0, () => volume(0xc93844, 0.42, 0.11, 0.52), -0.08);
    },
    -0.1,
  );
  at(6.2, 0.818, 1.27, () => mug(lagoon), 0.4);
  at(5.42, 0.818, 0.62, pencils);
  finish("Research notebook desk");

  // ------------------------------------------------------------------- PC
  longDesk(7.5, 1.96);
  runner(7.62, 0.82, 0.96, 1.5, 0.9, 0x497599, 0x6999b1);
  // The Storage System browser: box wallpaper, six by five, party alongside.
  function browser(w, h, art, cols, rows, side = true) {
    const l = 1.28;
    wash(0x2c3f8a, 0x4a63c4, 0, 0, 0, w, h, l);
    const bx = side ? w * 0.15 : 0,
      bw = side ? w * 0.66 : w * 0.94;
    stripe(gold, bx, h * 0.41, lay, bw * 0.8, h * 0.1, 0, l);
    stripe(white, bx, h * 0.41, 2 * lay, bw * 0.45, h * 0.03, 0, l);
    for (const s of both)
      cut(
        white,
        lay,
        [
          [bx + s * bw * 0.5, h * 0.41],
          [bx + s * bw * 0.44, h * 0.46],
          [bx + s * bw * 0.44, h * 0.36],
        ],
        l,
      );
    wallpaper(art, bx, -h * 0.06, lay, bw, h * 0.8, 1.15);
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < cols; i++) {
        const x = bx + (((i - (cols - 1) / 2) * bw) / cols) * 0.95,
          y = -h * 0.06 + ((((rows - 1) / 2 - j) * h * 0.8) / rows) * 0.95,
          k = (i * 5 + j * 3 + art) % 11;
        disk(
          0xf4fbff,
          x,
          y,
          8 * lay,
          min(bw / cols, (h * 0.8) / rows) * 0.46,
          min(bw / cols, (h * 0.8) / rows) * 0.42,
          0,
          10,
          1.1,
        );
        if (k < 9) specimen(k, x, y, 9 * lay, min(bw / cols, (h * 0.8) / rows) * 0.36, 1.2);
      }
    if (side) {
      wash(0xffd9e6, 0xd6e8ff, -w * 0.34, h * 0.14, lay, w * 0.26, h * 0.56, 1.1);
      specimen(1, -w * 0.34, h * 0.14, 2 * lay, w * 0.1, 1.2);
      stripe(0x86f3ea, -w * 0.34, -h * 0.23, lay, w * 0.24, h * 0.05, 0, l);
      stripe(0xf79ab8, -w * 0.34, -h * 0.32, lay, w * 0.24, h * 0.05, 0, l);
      stripe(gold, -w * 0.37, -h * 0.41, lay, w * 0.17, h * 0.05, 0, l);
    }
  }
  at(
    7.52,
    2.3,
    0.52,
    () => {
      panel(ink, 0, 0, 0, 1.88, 1.18, 0.12, 0.08);
      panel(dusk, 0, 0, 0.03, 1.84, 1.14, 0.11, 0.07);
      panel(ink, 0, 0.01, 0.075, 1.7, 0.98, 0.05, 0.04);
      at(0, 0.01, 0.104, () => browser(1.62, 0.9, 0, 6, 5));
      for (let i = 0; i < 3; i++)
        oval([0x7dfc9a, gold, rose][i], 0.68 + i * 0.07, -0.53, 0.09, 0.02, 0.02, 0.015, 6);
      for (const s of both) {
        slab(slate, s * 0.6, 0.6, -0.04, 0.12, 0.1, 0.16, 0.02);
      }
    },
    0,
    -0.3,
  );
  for (const s of both) rod(ink, 0.03, [7.52 + s * 0.6, 2.6, 0.34], [7.52 + s * 0.6, 2.84, 0.44], 8);
  at(7.62, 0.834, 0.84, () => {
    slab(slate, 0, 0.03, 0, 0.52, 0.06, 0.4, 0.06);
    loft(
      slate,
      0,
      0.05,
      0,
      [
        [0, 0.16],
        [0.05, 0.11],
        [0.1, 0.12],
      ],
      14,
    );
    at(
      0,
      0.48,
      -0.03,
      () => {
        puff(0xc9c4e6, 0, 0, -0.12, 0.74, 0.62, 0.46, 0.35);
        panel(petrol, 0, 0, 0.1, 0.86, 0.7, 0.26, 0.08);
        panel(brass, 0, 0.03, 0.225, 0.74, 0.55, 0.04, 0.06);
        panel(ink, 0, 0.03, 0.24, 0.68, 0.49, 0.03, 0.05);
        at(0, 0.03, 0.258, () => {
          wash(0x2a9d93, 0x6fe0cf, 0, 0, 0, 0.62, 0.43, 1.2);
          specimen(8, -0.15, 0.02, lay, 0.13, 1.2);
          for (let i = 0; i < 4; i++)
            stripe(i ? white : gold, 0.14, 0.13 - i * 0.08, lay, 0.24 - 0.03 * (i % 3), 0.03, 0, 1.25);
        });
        for (let i = 0; i < 3; i++)
          button([0x7dfc9a, gold, rose][i], 0.2 + i * 0.07, -0.3, 0.235, 0.018, 0.02, 8);
        // A vented enamel hood wraps over the screen bezel.
        slab(lagoon, 0, 0.34, 0.016, 0.76, 0.041, 0.358, 0.048);
        for (let i = 0; i < 6; i++) slab(petrol, (i - 2.5) * 0.09, 0.36, 0.01, 0.045, 0.012, 0.207, 0.008);
        button(ink, -0.307, -0.288, 0.229, 0.053, 0.024);
        button(gold, -0.307, -0.288, 0.248, 0.039, 0.019);
        stripe(cream, -0.307, -0.27, 0.26, 0.01, 0.028);
      },
      0,
      -0.1,
    );
    at(
      0,
      0.04,
      0.38,
      () => {
        slab(0xd8d3ee, 0, 0, 0, 0.78, 0.05, 0.24, 0.03);
        for (let j = 0; j < 3; j++)
          for (let i = 0; i < 10; i++)
            slab(
              j === 2 && i === 9 ? rose : i === 0 && j === 0 ? gold : white,
              (i - 4.5) * 0.072,
              0.033,
              (j - 1) * 0.066,
              0.058,
              0.026,
              0.052,
              0.01,
            );
      },
      0,
      0.1,
    );
    slab(iris, 0.55, 0.003, 0.37, 0.24, 0.008, 0.24, 0.04);
    oval(white, 0.55, 0.035, 0.37, 0.05, 0.035, 0.07, 10);
    tube(
      slate,
      0.009,
      [
        [0.55, 0.04, 0.3],
        [0.52, 0.03, 0.18],
        [0.38, 0.03, 0.1],
      ],
      6,
      4,
    );
  });
  at(6.86, 0.82, 0.84, () => {
    slab(0xd8d3ee, 0, 0.42, 0, 0.36, 0.84, 0.58, 0.04);
    slab(iris, 0, 0.76, 0.295, 0.3, 0.1, 0.02, 0.02);
    stripe(ink, 0, 0.76, 0.308, 0.22, 0.02);
    slab(slate, 0, 0.59, 0.295, 0.3, 0.16, 0.02, 0.015);
    for (let i = 0; i < 4; i++) stripe(0x86f3ea, 0, 0.54 + i * 0.033, 0.308, 0.24, 0.012, 0, 1.3);
    // Round intake in a cast frame, with a brass retaining ring.
    panel(petrol, 0, 0.241, 0.29, 0.332, 0.439, 0.03, 0.052);
    button(ink, 0, 0.202, 0.306, 0.137, 0.014, 20);
    ring(brass, 0, 0.202, 0.316, 0.136, 0.016, 24);
    for (let i = 0; i < 5; i++)
      at(
        0,
        0.202,
        0.318,
        () => {
          cut(lagoon, 0, [
            [0, 0.016],
            [-0.036, 0.066],
            [-0.028, 0.107],
            [0.026, 0.103],
            [0.027, 0.065],
          ]);
        },
        0,
        0,
        (i * tau) / 5,
      );
    button(gold, 0, 0.202, 0.32, 0.035, 0.016);
    for (const side of both) button(side > 0 ? mint : gold, side * 0.061, 0.392, 0.306, 0.026, 0.02, 8);
    at(0, 0.842, 0, () => {
      for (let i = 0; i < 5; i++) slab(slate, 0, 0, -0.16 + i * 0.05, 0.22, 0.01, 0.02, 0.004);
      lie(0.02, 0.006, 0.14, 0.3, "specimen", 4, 0.2, 0.24);
    });
  });
  pile(8.24, 0.68, 2, 0.82, 0.38, 0.34);
  at(8.24, 1.05, 0.68, () => mug(rose), 1);
  // Lines from the wall screen and tower run under the desk to the pad.
  tube(
    iris,
    0.028,
    [
      [8.36, 2.2, 0.42],
      [8.44, 1.7, 0.44],
      [8.42, 1.0, 0.46],
      [8.3, 0.4, 0.5],
      [8.0, 0.09, 0.6],
    ],
    14,
    6,
  );
  tube(
    rose,
    0.024,
    [
      [6.72, 2.1, 0.42],
      [6.62, 1.6, 0.44],
      [6.62, 0.95, 0.44],
      [6.75, 0.9, 0.56],
    ],
    10,
    6,
  );
  finish("Storage System PC");

  // ----------------------------------------------------------- centre tables
  function table(x, z, w, d) {
    for (const s of both) for (const v of both) leg(x + s * (w / 2 - 0.1), z + v * (d / 2 - 0.12), 0.66);
    slab(oak, x, 0.61, z, w - 0.12, 0.12, d - 0.12, 0.03);
    slab(maple, x, 0.6, z + d / 2 - 0.055, w - 0.3, 0.07, 0.02, 0.01);
    top(x, 0.75, z, w, d);
  }
  table(4, 4.02, 0.9, 2.86);
  runner(4, 0.76, 4.02, 0.7, 2.66, 0xffd75c, 0xfff0b4, 0);
  // The master plan unrolled down the table, weighted at each end.
  at(
    4.0,
    0.779,
    3.42,
    () => {
      flat(0, 0, 0, () => {
        stripe(0x2f56b4, 0, 0, 0.001, 0.72, 1.08);
        stripe(0x4a74d6, 0, 0, 0.004, 0.68, 1.04);
        for (let i = 1; i < 7; i++) stripe(0x5f88e4, 0, -0.52 + (i * 1.04) / 7, 0.007, 0.68, 0.005);
        for (let i = 1; i < 5; i++) stripe(0x5f88e4, -0.34 + i * 0.136, 0, 0.007, 0.005, 1.04);
        ring(0xe6f1ff, 0, 0.22, 0.01, 0.21, 0.014, 26);
        ring(0xe6f1ff, 0, 0.22, 0.01, 0.08, 0.012, 16);
        for (const s of both) pen(0xe6f1ff, 0.01, 0.012, [s * 0.08, 0.22], [s * 0.21, 0.22]);
        for (let i = 0; i < 4; i++) {
          const u = -0.24 + i * 0.16;
          pen(0xe6f1ff, 0.01, 0.009, [0, 0.01], [0, -0.08], [u, -0.08], [u, -0.16]);
          wallpaper([0, 1, 3, 4][i], u, -0.23, 0.01, 0.13, 0.12);
          specimen([0, 4, 5, 1][i], u, -0.37, 0.01, 0.055);
        }
        pen(gold, 0.013, 0.01, [0.17, 0.36], [0.28, 0.44], [0.32, 0.44]);
      });
      for (const s of both) at(-0.36, 0.03, s * 0.55, () => scroll(0x86a5ee, 0.035, 0.72, gold), 0, 0, -half);
    },
    -0.03,
  );
  at(3.99, 0.78, 4.33, () => openBook(iris, 0, 1.0), 0.05);
  at(3.78, 0.775, 4.8, () => mug(white), 0.5);
  disc(cream, 4.18, 0.785, 4.86, 0.13, 0.02, 16);
  for (const [a, b] of [
    [4.13, 4.84],
    [4.22, 4.9],
    [4.2, 4.79],
  ]) {
    disc(0xd9924a, a, 0.807, b, 0.055, 0.025, 10);
    for (let i = 0; i < 3; i++)
      oval(plum, a + 0.025 * sin(i * 2), 0.82, b + 0.025 * cos(i * 2), 0.009, 0.008, 0.009, 5);
  }
  lie(4.0, 0.776, 5.18, 0.2, "specimen", 7, 0.4, 0.3, 0xfff0c2, 0.02);
  at(4.2, 0.79, 5.2, () => {
    rod(gold, 0.014, [0, 0, 0], [0.02, 0, 0.24], 6);
  });
  finish("Master plan table");

  table(6, 3.52, 0.94, 1.86);
  table(7, 3.52, 0.94, 1.86);
  runner(6, 0.76, 3.52, 0.74, 1.7, 0xb9b3f0, 0xe4e1fb, 0);
  runner(7, 0.76, 3.52, 0.78, 1.7, 0x8fd9c6, 0xd5f5e6, 0);
  // West half: the current sketchbook in a fan of loose pages.
  lie(5.84, 0.775, 2.98, 0.32, "scene", 6, 0.36, 0.46);
  lie(6.16, 0.782, 2.96, -0.24, "specimen", 6, 0.36, 0.46, 0xfff0c2);
  lie(5.98, 0.792, 3.05, 0.04, "specimen", 2, 0.38, 0.48);
  at(6.0, 0.778, 3.6, () => openBook(lagoon, 5, 1.08), -0.06);
  lie(5.86, 0.776, 4.13, -0.15, "chart", 0, 0.4, 0.42);
  at(6.22, 0.77, 4.12, pencils, 0, 0, 0, 1.1);
  at(6.25, 0.775, 3.9, () => rod(rose, 0.013, [0, 0.01, 0], [-0.1, 0.01, 0.2], 6));
  // East half: the transfer pad, one memory core resting on the induction ring.
  at(
    7.0,
    0.775,
    3.34,
    () => {
      slab(slate, 0, 0.05, 0, 0.72, 0.1, 0.72, 0.12);
      slab(petrol, 0, 0.115, 0, 0.7, 0.05, 0.7, 0.12);
      flat(0, 0.142, 0, () => ring(brass, 0, 0, 0, 0.302, 0.019, 32));
      loft(
        dusk,
        0,
        0.14,
        0,
        [
          [0, 0.29],
          [0.04, 0.28],
          [0.06, 0.25],
        ],
        24,
      );
      disc(0x86f3ea, 0, 0.2, 0, 0.235, 0.012, 24);
      disc(petrol, 0, 0.207, 0, 0.19, 0.012, 24);
      disc(0xc9fff6, 0, 0.213, 0, 0.13, 0.012, 20);
      for (let i = 0; i < 8; i++)
        oval(
          i % 2 ? gold : rose,
          0.315 * sin((i * tau) / 8 + 0.4),
          0.145,
          0.315 * cos((i * tau) / 8 + 0.4),
          0.022,
          0.016,
          0.022,
          6,
        );
      at(0, 0.219, 0, () => memoryCore(false), -0.1);
      // Twin pivot arms carry a glass pickup just behind the centre
      // of the pad, leaving a clear view into the induction ring.
      for (const s of both) {
        const x = s * 0.27;
        loft(
          brass,
          x,
          0.136,
          -0.18,
          [
            [0, 0.062],
            [0.048, 0.052],
            [0.066, 0.037],
          ],
          10,
        );
        tube(
          petrol,
          0.038,
          [
            [x, 0.181, -0.18],
            [s * 0.294, 0.386, -0.18],
            [s * 0.23, 0.55, -0.154],
            [s * 0.076, 0.601, -0.126],
          ],
          10,
          8,
        );
        tube(
          chrome,
          0.012,
          [
            [x, 0.196, -0.152],
            [s * 0.294, 0.386, -0.15],
            [s * 0.23, 0.55, -0.124],
            [s * 0.076, 0.601, -0.096],
          ],
          10,
          6,
        );
        button(brass, s * 0.294, 0.386, -0.18, 0.06, 0.096);
        button(gold, s * 0.294, 0.386, -0.122, 0.037, 0.024);
      }
      loft(
        ink,
        0,
        0.512,
        -0.123,
        [
          [0, 0.056],
          [0.046, 0.093],
          [0.106, 0.101],
        ],
        16,
      );
      disc(brass, 0, 0.607, -0.123, 0.113, 0.036, 16);
      loft(
        lagoon,
        0,
        0.623,
        -0.123,
        [
          [0, 0.098],
          [0.032, 0.084],
          [0.059, 0.055],
          [0.065, 0.021],
        ],
        16,
      );
      oval(0xbaffee, -0.027, 0.677, -0.096, 0.023, 0.012, 0.018, 8);
    },
    0.08,
  );
  tube(
    iris,
    0.02,
    [
      [7.3, 0.84, 3.1],
      [7.4, 0.85, 2.9],
      [7.5, 0.74, 2.6],
      [7.52, 0.3, 2.57],
      [7.52, 0.03, 2.54],
    ],
    14,
    6,
  );
  at(
    6.92,
    0.775,
    3.98,
    () => {
      slab(0x3f8b57, 0, 0.012, 0, 0.5, 0.024, 0.34, 0.02);
      for (const [x, z, w, c] of [
        [-0.12, -0.05, 0.12, ink],
        [0.1, 0.06, 0.1, ink],
        [0.14, -0.09, 0.05, gold],
        [-0.15, 0.09, 0.05, rose],
        [-0.02, 0.1, 0.04, sky],
      ])
        slab(c, x, 0.035, z, w, 0.03, 0.07, 0.008);
      flat(0, 0.026, 0, () => {
        for (const v of [-0.12, 0, 0.13])
          pen(0xb8e6a4, 0, 0.008, [-0.2, v], [-0.03, v], [0.03, v + 0.03], [0.21, v + 0.03]);
      });
    },
    0.16,
  );
  at(7.28, 0.79, 4.06, () => {
    rod(rose, 0.024, [0, 0, -0.02], [0.03, 0, 0.18], 7);
    rod(chrome, 0.01, [0, 0, -0.02], [-0.02, 0, -0.16], 5);
  });
  lie(7.2, 0.776, 4.26, 0.2, "wires", 0, 0.34, 0.26, cobalt, 0.02);
  // Cable taped to the boards between the PC and the pad, flat enough to cross.
  flat(7.52, 0.01, 2.05, () => {
    const run = Array.from({ length: 13 }, (_, i) => [0.06 * sin(i * 0.5), -0.56 + i * 0.1]);
    pen(dusk, 0, 0.1, ...run);
    pen(0x8f8bea, lay, 0.045, ...run);
    for (const [v, u] of [
      [-0.36, 0.06],
      [0.04, 0.01],
      [0.42, -0.05],
    ])
      for (let k = 0; k < 5; k++)
        stripe(k % 2 ? ink : gold, u + (k - 2) * 0.062, v, 2 * lay, 0.066, 0.1, 0.02);
  });
  finish("Sketchbook and transfer pad");

  // -------------------------------------------------------------- west side
  function sideDesk(z) {
    table(0, z, 0.92, 1.84);
    runner(0, 0.76, z, 0.74, 1.66, 0xffd75c, 0xfff0b4, 0);
  }
  sideDesk(4.5);
  sideDesk(6.52);
  at(0.02, 0.778, 4.2, () => openBook(0x3f84c4, 3, 1.02), 0.1);
  lie(-0.12, 0.776, 4.82, 0.25, "scene", 0, 0.4, 0.46);
  lie(0.18, 0.784, 4.9, -0.2, "specimen", 0, 0.36, 0.44, 0xfff0c2);
  at(0.3, 0.775, 5.26, () => mug(gold), 0.8);
  at(-0.32, 0.77, 5.2, pencils);
  lie(0.12, 0.776, 3.76, -0.12, "grid", 1, 0.44, 0.3, cobalt, 0.02);
  // Microscope over a leaf slide, then the second sketchbook.
  at(
    -0.08,
    0.775,
    6.02,
    () => {
      slab(dusk, 0, 0.03, 0, 0.32, 0.06, 0.4, 0.06);
      tube(
        dusk,
        0.045,
        [
          [0, 0.05, -0.13],
          [0, 0.3, -0.17],
          [0, 0.46, -0.08],
        ],
        8,
        8,
      );
      slab(slate, 0, 0.2, 0.02, 0.26, 0.03, 0.26, 0.03);
      slab(0xd8fff0, 0, 0.22, 0.04, 0.1, 0.01, 0.18, 0.004);
      at(
        0,
        0.42,
        0.02,
        () => {
          rod(chrome, 0.05, [0, -0.14, 0.02], [0, 0.1, -0.02], 12);
          rod(ink, 0.06, [0, 0.1, -0.02], [0, 0.2, -0.036], 12);
          rod(gold, 0.035, [0, -0.2, 0.03], [0, -0.14, 0.02], 10);
        },
        0,
        0.15,
      );
      for (const s of both) at(s * 0.062, 0.22, -0.15, () => disc(gold, 0, 0, 0, 0.05, 0.04, 12), 0, 0, half);
      disc(chrome, 0, 0.3, 0.02, 0.07, 0.03, 12);
    },
    0.3,
  );
  lie(0.24, 0.778, 5.9, 0.2, "specimen", 3, 0.3, 0.4);
  at(0.0, 0.778, 6.62, () => openBook(0x8a72c8, 7, 1.02), -0.08);
  lie(-0.1, 0.776, 7.12, 0.3, "scene", 7, 0.42, 0.38, 0xfff0c2);
  lie(0.2, 0.784, 7.18, -0.2, "chart", 0, 0.32, 0.38);
  finish("West wall desks");

  // Low case behind the aisle: map drawers first, books facing the room.
  function lowCase(x, items) {
    flatFile(x, 5.05, 1.86, 0.74, 0.72);
    bookcase(x, 5.93, 1.9, 1.13, 0.96, 1, false);
    items();
  }
  lowCase(1.5, () => {
    lie(1.05, 0.762, 5.02, 0.1, "wires", 0, 0.5, 0.4, cobalt, 0.02);
    lie(1.95, 0.762, 5.06, -0.15, "scene", 2, 0.5, 0.42);
    at(1.42, 1.185, 5.84, () => carton(0.66, 0.44, 0.56, 2), 0.06);
    plant(2.13, 1.185, 5.95, 0.62);
    pile(0.86, 5.95, 2, 1.185, 0.42, 0.52);
  });
  at(1.0, 0, 7.0, () => carton(0.84, 0.66, 0.78, 0, true), -0.05);
  at(
    1.0,
    0.52,
    7.0,
    () => {
      scrollBundle();
    },
    -0.05,
  );
  pile(2, 7, 5);
  lie(2.02, 0.62, 7.0, 0.3, "specimen", 4, 0.34, 0.42);
  finish("Low case and field cartons");

  // Cartons and piles below the north cases.
  at(0, 0, 2.05, () => carton(0.86, 0.72, 0.84, 1), 0.03);
  at(0, 0, 2.95, () => carton(0.88, 0.68, 0.82, 3), -0.04);
  at(-0.02, 0.72, 2.08, () => carton(0.74, 0.5, 0.7, 4), -0.09);
  {
    const y = pile(1.02, 2.96, 6);
    lie(1.05, y + 0.004, 2.95, -0.25, "scene", 5, 0.36, 0.44);
  }
  at(2, 0, 2.05, () => carton(0.86, 0.74, 0.84, 6), -0.04);
  at(2.02, 0, 2.95, () => carton(0.84, 0.64, 0.8, 7, true), 0.05);
  at(2.02, 0.5, 2.95, () => scrollBundle(), 0.05);
  at(1.98, 0.74, 2.02, () => carton(0.7, 0.46, 0.66, 5), 0.1);
  finish("Wallpaper cartons, west");

  at(9, 0, 2.05, () => carton(0.86, 0.72, 0.84, 2), 0.04);
  at(9.02, 0, 2.95, () => carton(0.84, 0.66, 0.82, 0), -0.05);
  at(9.0, 0.72, 2.06, () => carton(0.72, 0.48, 0.68, 1), -0.08);
  at(9.06, 0.66, 3.0, snail, -0.3, 0, 0, 1.15);
  {
    const y = pile(9, 4, 6);
    at(9.0, y, 4.02, () => openBook(gold, 4, 0.8), 0.3);
  }
  at(10, 0, 4.0, () => carton(0.86, 0.7, 0.84, 5), -0.03);
  at(9.99, 0.7, 4.0, () => carton(0.8, 0.6, 0.78, 3), 0.07);
  at(10.02, 1.3, 3.98, () => carton(0.62, 0.38, 0.56, 7), -0.12);
  finish("Wallpaper cartons, east");

  pile(6, 5, 5);
  lie(6.02, 0.62, 5.0, -0.2, "specimen", 5, 0.36, 0.44);
  at(7, 0, 5.0, () => carton(0.84, 0.62, 0.8, 4, true), 0.05);
  at(7, 0.5, 5.0, () => scrollBundle(), 0);
  pile(7, 7, 6);
  at(8, 0, 6.96, () => carton(0.84, 0.64, 0.78, 6), -0.04);
  at(8.03, 0.64, 7.14, () => carton(0.62, 0.4, 0.42, 2), 0.08);
  lowCase2();
  finish("Aisle piles and east low case");
  function lowCase2() {
    flatFile(9.5, 6.02, 1.86, 0.74, 0.72);
    bookcase(9.5, 6.95, 1.9, 1.13, 0.98, 1, false);
    lie(9.1, 0.762, 6.0, -0.1, "grid", 4, 0.5, 0.42);
    lie(9.92, 0.762, 6.04, 0.12, "specimen", 1, 0.46, 0.44, 0xfff0c2);
    at(9.33, 1.185, 6.86, () => carton(0.66, 0.42, 0.56, 0), -0.05);
    at(10.0, 1.185, 6.98, moth, -0.2, 0, 0, 0.9);
    at(8.76, 1.185, 7.08, () => mug(iris), 0.5);
  }
  // Loose rolls and a study poking out of an open carton.
  function scrollBundle() {
    [
      [-0.2, -0.12, 0.5, white, rose, 0.2, 0.1],
      [0.02, -0.18, 0.62, 0xf7d99a, lagoon, -0.08, 0.16],
      [0.2, 0.02, 0.46, cobalt, gold, -0.24, -0.1],
      [-0.08, 0.14, 0.4, white, iris, 0.1, -0.2],
    ].forEach(([x, z, l, c, b, r, q]) => at(x, 0.02, z, () => scroll(c, 0.055, l, b), 0, q, r));
    lie(0.17, 0.14, 0.2, 0.3, "specimen", floor(random() * 8), 0.28, 0.32);
  }

  // Finished sheets that have simply slid to the floor. Thin enough to step
  // on, and kept off Lanette's tile and the middle of the way in.
  [
    [3.2, 2.15, 0.4, "scene", 3],
    [3.46, 2.5, -0.3, "specimen", 1],
    [5.12, 2.3, -0.25, "specimen", 0],
    [8.28, 2.62, 0.3, "core", 0],
    [8.02, 3.0, -0.4, "scene", 5],
    [8.36, 3.36, 0.1, "specimen", 2],
    [3.0, 3.72, 0.7, "chart", 0],
    [1.7, 3.98, 0.2, "specimen", 6],
    [2.35, 4.2, -0.5, "scene", 1],
    [3.1, 5.0, -0.2, "specimen", 5],
    [3.42, 5.38, 0.5, "grid", 2],
    [5.2, 5.36, 0.15, "scene", 0],
    [8.2, 4.6, -0.2, "specimen", 3],
    [8.0, 5.1, 0.5, "scene", 2],
    [9.5, 5.1, 0.3, "specimen", 7],
    [10.12, 5.0, -0.35, "scene", 4],
    [7.35, 6.1, 0.25, "specimen", 4],
    [6.2, 5.98, -0.5, "wires", 0],
    [3.06, 6.9, 0.4, "scene", 6],
    [3.4, 6.5, -0.15, "specimen", 2],
    [1.05, 3.8, -0.3, "scene", 7],
  ].forEach(([x, z, a, kind, k], i) =>
    lie(
      x,
      0.007 + (i % 2) * 0.006,
      z,
      a,
      kind,
      k,
      0.34,
      0.43,
      [white, 0xfff0c2, cobalt][kind === "wires" || kind === "grid" ? 2 : i % 2],
      0.018,
    ),
  );
  finish("Fallen studies", true);
}
