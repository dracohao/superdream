// Verdanturf Town · Wanda's house. Seventeen tiles: the family's kitchen, table
// and window seat, then a half-height partition and the bright room Wally sleeps
// in while the valley air does him good. The green eaves match the house in 0.14.
export const name = "Verdanturf Town · Wanda’s House";
export const indoor = true;
// Wally, Wanda's sweetheart from the tunnel, her father, her mother, Wanda.
export const actors = { 1: 3, 2: 2, 3: 8, 4: 4, 5: 4 };

const { PI, sin, cos, min, max, abs, exp, sqrt, hypot, sign, floor, round } = Math;
const tau = PI * 2,
  half = PI / 2,
  both = [-1, 1];
const ink = 0x2c2a3f,
  gunmetal = 0x435771,
  chrome = 0xb3d1da;
const pine = 0x174a49,
  jade = 0x237a62,
  fern = 0x4f9c4a,
  leafy = 0x79b83e,
  lime = 0xb5d64f;
const sage = 0x7fb58a,
  celadon = 0xb4dcb7,
  foam = 0xdcf3dc;
const plum = 0x5a2f3c,
  walnut = 0x7a3c35,
  cedar = 0x9f4c35,
  oak = 0xc77438,
  honey = 0xeb9f4c,
  maple = 0xffcd82;
const cream = 0xffedc2,
  white = 0xfffae8,
  brass = 0xe18a2e,
  gold = 0xffc338;
const wine = 0x95283f,
  red = 0xe23b3f,
  rose = 0xf4617a,
  blush = 0xffa9a4,
  coral = 0xf47a57,
  peach = 0xffc495;
const navy = 0x32488f,
  iris = 0x6679cf,
  sky = 0x74cdec,
  mist = 0xcfeaf4;

export default function wandasHouse({ T, root, map, random }) {
  const { width, height, warps } = map;
  const middle = (width - 1) / 2,
    south = height - 0.5,
    exit = (warps[0].x + warps[1].x) / 2;
  const divide = 12.2; // the partition stands in the solid x = 12 column
  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 });
  const pick = (a) => a[floor(random() * a.length)];
  const smooth = T.MathUtils.smoothstep;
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
    // Squared soft goods keep a small flat at each pole.
    cap(start, sides, false);
    cap(start + rings * sides, sides, true);
  }
  // Turned acorns with a darker, grooved cap and a single lacquered leaf.
  function acorn() {
    loft(
      honey,
      0,
      0,
      0,
      [
        [0, 0.36],
        [0.1, 0.54],
        [0.32, 0.67],
        [0.69, 0.76],
        [1.16, 0.77],
      ],
      14,
    );
    loft(
      walnut,
      0,
      0,
      0,
      [
        [1.09, 0.79],
        [1.18, 0.87],
        [1.37, 0.81],
        [1.58, 0.6],
        [1.68, 0.14],
      ],
      14,
    );
    for (let i = 0; i < 10; i++) {
      const a = (tau * i) / 10;
      rod(
        oak,
        0.044,
        [0.83 * sin(a), 1.2, 0.83 * cos(a)],
        [0.59 * sin(a + 0.3), 1.53, 0.59 * cos(a + 0.3)],
        5,
      );
    }
    rod(cedar, 0.087, [0, 1.59, 0], [0.17, 1.98, 0], 6);
    at(0.35, 1.76, 0.02, () => oval(leafy, 0, 0, 0, 0.42, 0.105, 0.22, 8), 0, 0, 0.37);
    oval(maple, -0.31, 0.8, 0.67, 0.069, 0.22, 0.046, 7);
  }
  // A grid of authored points with shared normals, turned towards a hint.
  const colors = new Map();
  const tone = (c) => (c.isColor ? c : colors.get(c) || (colors.set(c, new T.Color(c)), colors.get(c)));
  const mix = (a, b, t) =>
    tone(a)
      .clone()
      .lerp(tone(b), min(1, max(0, t)));
  function sheet(nu, nv, f, hint = [0, 0, 1]) {
    const grid = [],
      start = pos.length / 3;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) grid.push(f(i / nu, j / nv, i, j));
    const g = (i, j) => grid[min(nv, max(0, j)) * (nu + 1) + min(nu, max(0, i))];
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        const a = g(i - 1, j),
          b = g(i + 1, j),
          c = g(i, j - 1),
          d = g(i, j + 1),
          v = g(i, j);
        const ux = b[0] - a[0],
          uy = b[1] - a[1],
          uz = b[2] - a[2],
          vx = d[0] - c[0],
          vy = d[1] - c[1],
          vz = d[2] - c[2];
        let nx = uy * vz - uz * vy,
          ny = uz * vx - ux * vz,
          nz = ux * vy - uy * vx;
        const l = (hypot(nx, ny, nz) || 1) * (nx * hint[0] + ny * hint[1] + nz * hint[2] < 0 ? -1 : 1);
        point(v[3], v[0], v[1], v[2], nx / l || 0, ny / l || (nx || nz ? 0 : 1), nz / l || 0, v[4] ?? 1);
      }
    for (let j = 1; j <= nv; j++)
      for (let i = 1; i <= nu; i++) {
        const k = start + j * (nu + 1) + i;
        quad(k - nu - 2, k - nu - 1, k, k - 1);
      }
  }
  function leaf(c, l, w, droop = 0.3) {
    // Grows along +z from the local origin, folded on its midrib.
    sheet(
      2,
      4,
      (u, v) => {
        const s = 2 * u - 1,
          b = w * sin(PI * v ** 0.8);
        return [
          s * b,
          l * (0.32 * sin(PI * v) - droop * v * v) + abs(s) * b * 0.4,
          l * v,
          c,
          0.72 + 0.42 * v + (s ? 0 : 0.13),
        ];
      },
      [0, 1, 0],
    );
  }
  // An old garden rose facing local +z: loose outer petals, a cupped heart.
  function bloom(x, y, z, r, c = rose, yaw = 0, pitch = -0.5) {
    at(
      x,
      y,
      z,
      () => {
        for (let i = 0; i < 5; i++) {
          const a = (i * tau) / 5;
          at(0.56 * sin(a), 0.56 * cos(a), 0, () => oval(c, 0, 0, 0, 0.52, 0.5, 0.22, 6), 0, 0, 0);
        }
        for (let i = 0; i < 3; i++) {
          const a = 0.5 + (i * tau) / 3;
          oval(mix(c, white, 0.3), 0.25 * sin(a), 0.25 * cos(a), 0.2, 0.33, 0.33, 0.2, 6);
        }
        oval(mix(c, wine, 0.35), 0, 0, 0.34, 0.2, 0.2, 0.14, 6);
      },
      yaw,
      pitch,
      0,
      r,
    );
  }
  function daisy(x, y, z, r, c = white, yaw = 0, pitch = -0.6) {
    at(
      x,
      y,
      z,
      () => {
        for (let i = 0; i < 6; i++) {
          const a = (i * tau) / 6;
          oval(c, 0.62 * sin(a), 0.62 * cos(a), 0, 0.38, 0.38, 0.12, 6);
        }
        oval(gold, 0, 0, 0.1, 0.33, 0.33, 0.2, 6);
      },
      yaw,
      pitch,
      0,
      r,
    );
  }
  function posy(n, w, h, d, flowers, size = 0.07) {
    // Leaves on a low dome, then blooms standing just clear of them.
    for (let i = 0; i < n * 3; i++) {
      const a = i * 2.4 + random(),
        k = sqrt((i + 0.5) / (n * 3));
      at(
        w * 0.5 * k * sin(a),
        h * 0.42 * (1 - k * k),
        d * 0.5 * k * cos(a),
        () => leaf(pick([jade, fern, leafy, 0x37835a]), w * (0.3 + 0.14 * random()), w * 0.115, 0.5),
        a,
        -0.35 - 0.5 * (1 - k),
      );
    }
    for (let i = 0; i < n; i++) {
      const a = i * 2.4 + 0.8,
        k = sqrt((i + 0.3) / n) * 0.9;
      const x = w * 0.5 * k * sin(a),
        z = d * 0.5 * k * cos(a);
      flowers(
        x,
        h * (0.98 - 0.5 * k * k),
        z,
        size * (0.85 + 0.35 * random()),
        0.7 * sin(a) * k,
        -0.95 + 0.5 * k * cos(a),
        i,
      );
    }
  }
  const roses = (x, y, z, r, yaw, pitch, i) =>
    bloom(x, y, z, r, [rose, blush, 0xffd0b8, red][i % 4], yaw, pitch);
  const meadow = (x, y, z, r, yaw, pitch, i) =>
    daisy(x, y, z, r, [white, gold, iris, blush][i % 4], yaw, pitch);
  function pot(c, r, h, band = cream) {
    loft(
      c,
      0,
      0,
      0,
      [
        [0, r * 0.68, r * 0.68, 0.74],
        [h * 0.08, r * 0.74],
        [h * 0.72, r * 0.95],
        [h * 0.74, r * 1.08],
        [h * 0.94, r * 1.12],
        [h, r * 1.02],
      ],
      14,
    );
    loft(
      band,
      0,
      0,
      0,
      [
        [h * 0.4, r * 0.872],
        [h * 0.43, r * 0.885],
        [h * 0.52, r * 0.915],
        [h * 0.55, r * 0.92],
      ],
      14,
    );
    disc(plum, 0, h * 0.965, 0, r * 0.96, 0.02, 14);
  }
  function knob(x, y, z, r = 0.032) {
    button(brass, x, y, z, r * 1.25, 0.014, 8);
    oval(gold, x, y, z + 0.026, r, r, r * 0.8, 7);
  }
  function door(x, y, z, w, h, c, edge = walnut) {
    panel(edge, x, y, z, w, h, 0.028, 0.03);
    panel(c, x, y, z + 0.016, w - 0.045, h - 0.045, 0.03, 0.025);
    panel(mix(c, ink, 0.24), x, y, z + 0.026, w - 0.15, h - 0.15, 0.02, 0.02);
    panel(mix(c, white, 0.2), x, y, z + 0.031, w - 0.19, h - 0.19, 0.022, 0.02);
  }
  function drawer(x, y, z, w, h, c, edge = walnut, pulls = 1) {
    panel(edge, x, y, z, w, h, 0.028, 0.03);
    panel(c, x, y, z + 0.016, w - 0.04, h - 0.04, 0.03, 0.025);
    panel(mix(c, white, 0.22), x, y, z + 0.026, w - 0.12, h - 0.12, 0.022, 0.02);
    for (let i = 0; i < pulls; i++) {
      const u = x + (i - (pulls - 1) / 2) * w * 0.5;
      tube(
        brass,
        0.014,
        [
          [u - 0.065, y + 0.012, z + 0.03],
          [u - 0.05, y - 0.014, z + 0.068],
          [u + 0.05, y - 0.014, z + 0.068],
          [u + 0.065, y + 0.012, z + 0.03],
        ],
        6,
        5,
      );
    }
  }
  function grain(x, y, z, w, d, n, a = 0xe8a558, b = 0xffdf9f) {
    flat(x, y, z, () => {
      for (let i = 0; i < n; i++)
        stripe(
          i % 3 ? a : b,
          (random() - 0.5) * (w - 0.3),
          (random() - 0.5) * (d - 0.05),
          0,
          0.12 + random() * 0.24,
          0.008,
        );
    });
  }
  function worktop(x, y, z, w, d, c = maple, edge = honey) {
    slab(cedar, x, y - 0.075, z, w - 0.05, 0.04, d - 0.05, 0.05);
    slab(edge, x, y - 0.03, z, w, 0.075, d, 0.06);
    slab(c, x, y + 0.007, z, w - 0.07, 0.012, d - 0.07, 0.04);
    if (c === maple) grain(x, y + 0.0145, z, w - 0.1, d - 0.12, round(w * d * 11));
  }
  // Books stand on y with their spines to +z; heights and lean vary by title.
  function books(x, y, z, w, tall, palette, depth = 0.24) {
    let u = x,
      last = 0;
    while (u < x + w - 0.04) {
      const t = min(0.045 + random() * 0.045, x + w - u),
        h = tall * (0.72 + 0.27 * random());
      let c = floor(random() * palette.length);
      if (c === last) c = (c + 1) % palette.length;
      last = c;
      at(u + t / 2, y, z, () => {
        slab(palette[c], 0, h / 2, 0, t - 0.006, h, depth, 0.012);
        stripe(random() < 0.5 ? gold : cream, 0, h * 0.74, depth / 2 + 0.002, t * 0.72, 0.022);
        if (random() < 0.6) stripe(cream, 0, h * 0.25, depth / 2 + 0.002, t * 0.72, 0.014);
      });
      u += t;
    }
  }
  function frameUp(x, y, z, w, h, c, draw, tilt = -0.1) {
    at(
      x,
      y,
      z,
      () => {
        panel(walnut, 0, 0, -0.012, w + 0.07, h + 0.07, 0.045, 0.035);
        panel(c, 0, 0, 0.01, w + 0.045, h + 0.045, 0.05, 0.03);
        panel(cream, 0, 0, 0.026, w - 0.03, h - 0.03, 0.025, 0.012);
        at(0, 0, 0.0405, draw);
      },
      0,
      tilt,
    );
  }
  const field = (c, x, y, w, h, z = 0, l = 1) => stripe(c, x, y, z, w, h, 0, l);
  const round2 = (c, x, y, rx, ry = rx, z = 0, n = 18, l = 1) =>
    cut(
      c,
      z,
      Array.from({ length: n }, (_, i) => [x + rx * cos((i * tau) / n), y + ry * sin((i * tau) / n)]),
      l,
    );
  // Painted head and shoulders for the family pictures.
  function sitter(x, y, s, hair, coat, long = false, z = 0.003) {
    at(
      x,
      y,
      z,
      () => {
        const q = 0.002 / s; // one packed step per layer
        round2(coat, 0, -0.95, 0.92, 0.7, 0, 18);
        if (long) {
          round2(hair, 0, -0.1, 0.73, 0.95, q);
        }
        round2(0xf7c59d, 0, 0, 0.56, 0.6, 2 * q);
        cut(hair, 3 * q, [
          [-0.63, -0.02],
          [-0.6, 0.42],
          [-0.3, 0.72],
          [0.12, 0.77],
          [0.5, 0.56],
          [0.64, 0.1],
          [0.62, -0.06],
          [0.44, 0.22],
          [0.1, 0.34],
          [-0.22, 0.22],
          [-0.46, 0.24],
        ]);
        for (const k of both) {
          round2(ink, k * 0.2, -0.04, 0.055, 0.09, 4 * q, 8);
          round2(0xf59b88, k * 0.33, -0.21, 0.1, 0.06, 4 * q, 8);
        }
        cut(cedar, 4 * q, [
          [-0.12, -0.25],
          [0, -0.31],
          [0.12, -0.25],
          [0, -0.36],
        ]);
      },
      0,
      0,
      0,
      s,
    );
  }

  // ---------------------------------------------------------------- light
  const blocks = [];
  for (let z = 2; z < height; z++) for (let x = 0; x < width; x++) if (map.solid(x, z)) blocks.push([x, z]);
  const bays = [
    { x: 7, w: 2.7 },
    { x: 15.02, w: 1.9 },
  ];
  function daylight(x, z) {
    let d = min(x + 0.5, width - 0.5 - x, south + 0.12 - z, max(0.05, abs(z - 1.36)));
    for (const [bx, bz] of blocks) {
      const wall = bx === 12;
      d = min(
        d,
        hypot(
          max(abs(bx + (wall ? divide - 12 : 0) - x) - (wall ? 0.16 : 0.43), 0),
          max(abs(bz - z) - (wall ? 0.5 : 0.4), 0),
        ),
      );
    }
    let sun = 0;
    for (const { x: win, w } of bays) {
      const v = z - 0.4,
        u = x - win + 0.36 * v;
      const bars = 0.82 - 0.62 * exp(-90 * u * u) - 0.5 * exp(-46 * (v - 3.42) ** 2);
      const pane = exp(-((u / (w * 0.45)) ** 6) - ((v - 3.4) / 1.75) ** 6);
      sun += 0.3 * exp((-u * u * 0.5) / w - (v - 3) ** 2 / 8) + 1.25 * max(0, bars) * pane;
    }
    const e = south - z,
      u = x - exit + 0.3 * e;
    sun += (0.62 - 0.34 * exp(-u * u * 70)) * exp(-((u / 1.0) ** 6) - ((e - 1.55) / 1.5) ** 6);
    return (
      (0.86 + 0.02 * sin(3 * x + 2 * z) + 0.62 * sun) * (1 - 0.44 * exp(-4.2 * d) - 0.13 * exp(-1.3 * d))
    );
  }

  // ---------------------------------------------------------------- floors
  const deep = (height - 1) / 2;
  slab(ink, middle, -0.44, deep, width + 0.34, 0.2, height + 0.26, 0.26);
  slab(walnut, middle, -0.29, deep, width + 0.48, 0.16, height + 0.37, 0.22);
  slab(honey, middle, -0.19, deep, width + 0.5, 0.055, height + 0.39, 0.2);
  slab(pine, middle, -0.09, deep, width + 0.24, 0.17, height + 0.2, 0.15);
  finish("Footings");

  // Oiled oak in the family room, runs east. Wally's room has pale painted
  // boards running the other way, so the change reads from any camera.
  function plank(c, x0, x1, z0, z1, along) {
    const w = x1 - x0,
      d = z1 - z0,
      n = max(2, Math.ceil((along ? w : d) * 4.5)),
      m = 4;
    const e = [0, 0.016, 0.5, 1, 1.016],
      cross = along ? d : w;
    const c0 = tone(c)
      .clone()
      .multiplyScalar(0.95 + 0.09 * random());
    const step = (t) => [0, 0.018 / cross, 0.5, 1 - 0.018 / cross, 1][round(t * 4)];
    const ends = (i, n) =>
      i === 0
        ? 0
        : i === n
          ? 1
          : i === 1
            ? 0.014 / (along ? w : d)
            : i === n - 1
              ? 1 - 0.014 / (along ? w : d)
              : i / n;
    sheet(
      along ? n : m,
      along ? m : n,
      (u, v, i, j) => {
        const a = along ? ends(i, n) : step(u),
          b = along ? step(v) : ends(j, n);
        const x = x0 + a * w,
          z = z0 + b * d,
          edge = a === 0 || a === 1 || b === 0 || b === 1;
        return [x, edge ? -0.006 : 0, z, c0, daylight(x, z) * (edge ? 0.56 : 1.1)];
      },
      [0, 1, 0],
    );
    flat((x0 + x1) / 2, 0.0022, (z0 + z1) / 2, () => {
      for (let i = 0; i < (along ? w : d) * 2.2; i++) {
        const u = (random() - 0.5) * w * (along ? 0.8 : 0.6),
          v = (random() - 0.5) * d * (along ? 0.6 : 0.8),
          l = 0.1 + random() * 0.34;
        const k = daylight((x0 + x1) / 2 + u, (z0 + z1) / 2 - v);
        at(0, 0, 0, () =>
          along
            ? stripe(mix(c0, i % 3 ? walnut : white, 0.22), u, v, 0, l, 0.009, 0, k)
            : stripe(mix(c0, i % 3 ? sage : white, 0.3), u, v, 0, 0.009, l, 0, k),
        );
      }
      for (const s of both) {
        const u = along ? s * (w / 2 - 0.09) : 0,
          v = along ? 0 : s * (d / 2 - 0.09),
          k = daylight((x0 + x1) / 2 + u, (z0 + z1) / 2 - v);
        if ((along ? w : d) > 0.5) round2(mix(c0, walnut, 0.48), u, v, 0.02, 0.02, 0.0005, 8, k);
      }
    });
  }
  const near = -0.02,
    rows = 18,
    pitch = (south - near) / rows,
    seam = 12.36;
  for (let j = 0; j < rows; j++) {
    let x = -0.5;
    while (x < seam - 0.01) {
      let e = x + (x < 0 ? 0.8 + 1.9 * random() : 1.7 + 1.5 * random());
      if (e > seam - 0.7) e = seam;
      plank(
        [0xeaa862, 0xefb16a, 0xe4a05c, 0xf1b974, 0xe8ab6b][floor(random() * 5)],
        x,
        e,
        near + j * pitch,
        near + (j + 1) * pitch,
        true,
      );
      x = e;
    }
  }
  const lanes = 12,
    lane = (width - 0.5 - seam) / lanes;
  for (let i = 0; i < lanes; i++) {
    let z = near;
    while (z < south - 0.01) {
      let e = z + (z === near ? 0.9 + 1.6 * random() : 1.6 + 1.3 * random());
      if (e > south - 0.6) e = south;
      plank(
        [0xe9efd8, 0xdeead3, 0xf0f2df, 0xd6e5cf][floor(random() * 4)],
        seam + i * lane,
        seam + (i + 1) * lane,
        z,
        e,
        false,
      );
      z = e;
    }
  }
  finish("Oiled oak and painted boards", true);

  // Rounded rectangle, any number of rings, each vertex lit where it lies.
  function carpet(cx, cz, w, d, r, y, rings) {
    const n = 14,
      count = n * 4 + 44,
      outline = (inset) => {
        const hw = w / 2 - inset,
          hd = d / 2 - inset,
          q = max(0.02, r - inset),
          out = [];
        for (let k = 0; k < 4; k++) {
          const sx = k < 2 ? 1 : -1,
            sz = k === 0 || k === 3 ? 1 : -1;
          const a0 = k * half;
          for (let i = 0; i <= n; i++) {
            const a = a0 + (half * i) / n;
            out.push([sx * (hw - q) + q * sin(a), sz * (hd - q) + q * cos(a)]);
          }
          const next = (k + 1) % 4,
            nx = next < 2 ? 1 : -1,
            nz = next === 0 || next === 3 ? 1 : -1,
            a = a0 + half;
          const p0 = out.at(-1),
            p1 = [nx * (hw - q) + q * sin(a), nz * (hd - q) + q * cos(a)];
          for (let i = 1; i <= 10; i++)
            out.push([p0[0] + ((p1[0] - p0[0]) * i) / 11, p0[1] + ((p1[1] - p0[1]) * i) / 11]);
        }
        return out;
      };
    let last = null,
      size = 0;
    for (const [inset, c, dy = 0] of rings) {
      const loop = outline(inset),
        start = pos.length / 3;
      size = loop.length;
      for (const [x, z] of loop) point(c, cx + x, y + dy, cz + z, 0, 1, 0, 1.13 * daylight(cx + x, cz + z));
      if (last !== null) join(last, start, size);
      last = start;
    }
    const center = point(
      rings.at(-1)[1],
      cx,
      y + (rings.at(-1)[2] || 0),
      cz,
      0,
      1,
      0,
      1.13 * daylight(cx, cz),
    );
    for (let i = 0; i < size; i++) index.push(center, last + i, last + ((i + 1) % size));
  }
  const lay = (x, z, y, draw, yaw = 0) => flat(x, y, z, draw, yaw);
  // Wanda's rug: coral field, cream band, trailing roses worked in wool.
  const rx = 3.5,
    rz = 4.5,
    rw = 5.5,
    rd = 3.62;
  carpet(rx, rz, rw, rd, 0.5, 0.012, [
    [0, walnut, -0.012],
    [0.012, 0xa83e49],
    [0.075, 0xb8464d],
    [0.08, 0xfff0c9, 0.002],
    [0.13, 0xfff0c9, 0.002],
    [0.135, 0x2f7a63, 0.002],
    [0.4, 0x35866a, 0.002],
    [0.405, 0xfff0c9, 0.002],
    [0.45, 0xfff0c9, 0.002],
    [0.455, 0xee7f66],
    [0.7, 0xf08a6e],
    [1.0, 0xf29377],
    [1.4, 0xf49b7d],
  ]);
  {
    const lit = (x, z) => 1.13 * daylight(x, z),
      hw = rw / 2 - 0.268,
      hd = rd / 2 - 0.268,
      q = 0.24;
    const spots = [];
    for (let i = 0; i < 15; i++)
      for (const s of both) spots.push([((i - 7) * (hw - q - 0.05)) / 7, s * hd, 0]);
    for (let i = 0; i < 9; i++)
      for (const s of both) spots.push([s * hw, ((i - 4) * (hd - q - 0.05)) / 4, half]);
    spots.forEach(([x, z, turn], i) =>
      lay(
        rx + x,
        rz + z,
        0.0165,
        () => {
          const k = lit(rx + x, rz + z),
            big = round((turn ? z : x) * 20) % 2 === 0;
          if (floor(i / 2) % 2 === 0) {
            for (let j = 0; j < 5; j++)
              round2(0xffb0a3, 0.056 * sin((j * tau) / 5), 0.056 * cos((j * tau) / 5), 0.043, 0.043, 0, 8, k);
            round2(0xf4617a, 0, 0, 0.042, 0.042, 0.0018, 8, k);
            round2(0xffe6a6, 0, 0, 0.017, 0.017, 0.0036, 6, k);
          } else
            for (const s of both)
              at(
                0,
                0,
                0,
                () =>
                  cut(
                    s > 0 ? 0xb5d64f : 0x8fc65a,
                    0,
                    [
                      [0.01, 0],
                      [0.05, 0.036],
                      [0.105, 0.03],
                      [0.135, 0],
                      [0.095, -0.022],
                      [0.045, -0.022],
                    ],
                    k,
                  ),
                0,
                0,
                s > 0 ? 0.35 : PI - 0.35,
              );
        },
        turn,
      ),
    );
    // Corner sprays on the coral field.
    for (const s of both)
      for (const t of both)
        lay(rx + s * (rw / 2 - 0.86), rz + t * (rd / 2 - 0.78), 0.0135, () => {
          const k = lit(rx + s * (rw / 2 - 0.86), rz + t * (rd / 2 - 0.78));
          at(
            0,
            0,
            0,
            () => {
              for (let j = 0; j < 5; j++)
                at(
                  0,
                  0,
                  0,
                  () =>
                    cut(
                      0xfff0c9,
                      0,
                      [
                        [0.05, 0],
                        [0.12, 0.06],
                        [0.21, 0.045],
                        [0.27, 0],
                        [0.2, -0.04],
                        [0.11, -0.045],
                      ],
                      k,
                    ),
                  0,
                  0,
                  (j - 2) * 0.62,
                );
              round2(0xc4434f, 0, 0, 0.075, 0.075, 0.0018, 12, k);
              round2(0xffe6a6, 0, 0, 0.034, 0.034, 0.0036, 10, k);
            },
            0,
            0,
            Math.atan2(t, -s),
          );
        });
    for (const s of both)
      for (let i = 0; i < 26; i++) {
        // knotted fringe on the short ends
        const z = rz + ((i - 12.5) * (rd - 1)) / 25,
          x = rx + s * (rw / 2 + 0.045);
        slab(cream, x, 0.007, z, 0.1, 0.011, 0.034, 0.008);
      }
  }
  // Rag rug in Wally's room: a coiled braid.
  {
    const cx = 14.15,
      cz = 5.35;
    const bands = [0xffffff, 0x2f8f74, 0x9ed6b1, 0xfff4d3, 0x5f7fd0, 0xaed4f2, 0xfff4d3, 0x2f8f74];
    bands[0] = 0xfff4d3;
    for (let b = 0; b < 8; b++) {
      const r = 1.22 - b * 0.15,
        count = 56,
        start = pos.length / 3;
      for (const [q, h] of [
        [0, 0.004],
        [-0.022, 0.017],
        [-0.075, 0.021],
        [-0.128, 0.017],
        [-0.15, 0.006],
      ])
        for (let i = 0; i < count; i++) {
          const a = (i * tau) / count,
            braid = 1 + 0.13 * sin((i * tau * 14) / count + q * 46 + b),
            x = cx + (r + q) * 1.12 * sin(a),
            z = cz + (r + q) * 0.88 * cos(a);
          point(bands[b], x, h, z, 0, 1, 0, 1.12 * braid * daylight(x, z));
        }
      for (let k = 1; k < 5; k++) join(start + (k - 1) * count, start + k * count, count);
      if (b === 7) cap(start + 4 * count, count, true);
    }
  }
  finish("Wanda's rose rug and Wally's rag rug", true);

  // Entrance mat over both warps, and a brass strip where the boards change.
  const doorZ = warps[0].z;
  slab(walnut, exit, 0.006, doorZ, 2.03, 0.012, 0.97, 0.08);
  slab(0xe85f48, exit, 0.012, doorZ, 1.98, 0.01, 0.92, 0.07);
  slab(cream, exit, 0.0165, doorZ, 1.84, 0.006, 0.78, 0.05);
  slab(0xd9493f, exit, 0.0195, doorZ, 1.78, 0.006, 0.72, 0.045);
  flat(exit, 0.024, doorZ, () => {
    for (let i = 0; i < 9; i++)
      for (const s of both)
        at((i - 4) * 0.19, s * 0.27, 0, () =>
          cut(i % 2 ? 0xffd48c : cream, 0, [
            [-0.06, 0],
            [0, 0.045],
            [0.06, 0],
            [0, -0.045],
          ]),
        );
    for (let i = 0; i < 5; i++)
      at((i - 2) * 0.32, 0, 0, () => {
        for (let j = 0; j < 5; j++)
          round2(
            i % 2 ? 0xffc1a4 : cream,
            0.06 * sin((j * tau) / 5),
            0.06 * cos((j * tau) / 5),
            0.046,
            0.046,
            0,
            9,
          );
        round2(gold, 0, 0, 0.034, 0.034, 0.0018, 8);
      });
  });
  for (const s of both)
    for (let i = 0; i < 12; i++)
      slab(cream, exit + s * 1.03, 0.006, doorZ + (i - 5.5) * 0.077, 0.075, 0.01, 0.026, 0.006);
  slab(cedar, exit, -0.03, south + 0.075, 2.06, 0.13, 0.2, 0.045);
  slab(honey, exit, 0.03, south + 0.075, 2.0, 0.025, 0.15, 0.02);
  slab(brass, seam, 0.003, (5.52 + south) / 2, 0.07, 0.012, south - 5.52, 0.012);
  finish("Woven mat and sills", true);

  // ---------------------------------------------------------------- shell
  // Matched low rails round the open sides, posts with brass caps.
  function post(x, z, h, w = 0.3) {
    slab(walnut, x, h / 2 - 0.1, z, w, h + 0.2, w, 0.05);
    slab(cedar, x, h / 2 + 0.02, z, w * 0.84, h * 0.7, w + 0.02, 0.03);
    slab(honey, x, h, z, w + 0.07, 0.075, w + 0.07, 0.05);
    disc(oak, x, h + 0.045, z, w * 0.36, 0.03, 14);
    oval(honey, x, h + 0.1, z, w * 0.3, w * 0.24, w * 0.3, 14);
  }
  for (const [a, b] of [
    [-0.6, exit - 1.02],
    [exit + 1.02, width - 0.4],
  ]) {
    slab(jade, (a + b) / 2, 0.06, south + 0.075, b - a, 0.2, 0.17, 0.04);
    slab(oak, (a + b) / 2, 0.17, south + 0.075, b - a + 0.03, 0.06, 0.23, 0.03);
    slab(maple, (a + b) / 2, 0.205, south + 0.075, b - a, 0.024, 0.16, 0.02);
    for (let i = 0, n = round((b - a) / 0.42); i < n; i++) {
      const x = a + ((i + 0.5) * (b - a)) / n;
      at(x, 0.06, south + 0.163, () =>
        cut(i % 2 ? 0x5bb592 : 0xf3c069, 0, [
          [-0.07, 0],
          [0, 0.045],
          [0.07, 0],
          [0, -0.045],
        ]),
      );
    }
  }
  for (const x of [exit - 1.09, exit + 1.09]) post(x, south + 0.075, 0.3, 0.22);
  // One continuous wall that drops from the eaves to a rail, dado and all.
  function fin(x, t, z0, z1, hi, lo, a, b, west, east, dado = 1) {
    const top = (z) => hi - (hi - lo) * smooth(z, a, b),
      n = Math.ceil((z1 - z0) * 7);
    for (const s of both)
      sheet(
        n,
        5,
        (u, v, i, j) => {
          const z = z0 + (z1 - z0) * u,
            y = top(z),
            h = [0, 0.5, 1, 1, 0.5, 1][j] * dado;
          const [low, high] = s < 0 ? west : east;
          const yy =
            j < 3
              ? min(h, y)
              : j === 3
                ? min(dado, y)
                : j === 4
                  ? max(min(dado, y), (min(dado, y) + y) / 2)
                  : y;
          return [x + (s * t) / 2, yy, z, j < 3 ? low : high, 1.02];
        },
        [s, 0, 0],
      );
    sheet(1, 1, (u, v) => [x + (u - 0.5) * t, v * top(z1), z1, west[0], 0.9]);
    // Capping: a round-shouldered oak handrail following the same sweep.
    const section = [
      [-0.075, -0.08],
      [-0.085, 0],
      [-0.06, 0.045],
      [0, 0.062],
      [0.06, 0.045],
      [0.085, 0],
      [0.075, -0.08],
    ];
    sheet(
      n + 2,
      6,
      (u, v, i, j) => {
        const z = z0 + (z1 - z0 + 0.05) * u,
          [dx, dy] = section[j];
        return [
          x + dx * (1 + t * 1.6),
          top(z) + dy,
          z,
          j === 3 ? maple : j === 2 || j === 4 ? honey : oak,
          1.05,
        ];
      },
      [0, 1, 0],
    );
    sheet(1, 1, (u, v) => [x + (u - 0.5) * (t + 0.13), top(z1) - 0.08 + v * 0.13, z1 + 0.05, oak, 0.95]);
    return top;
  }
  for (const s of both) {
    const x = middle + s * (width / 2 + 0.07);
    fin(
      x,
      0.16,
      -0.1,
      south,
      3.02,
      0.56,
      0.75,
      2.35,
      s < 0 ? [pine, jade] : [jade, foam],
      s < 0 ? [sage, cream] : [pine, jade],
      0.5,
    );
    post(x, south + 0.06, 0.74, 0.32);
    post(x, 2.62, 0.72, 0.27);
    post(x, 5.02, 0.72, 0.27);
  }
  // Partition. Family side in sage, Wally's in white under periwinkle.
  const crest = fin(
    divide,
    0.24,
    -0.1,
    5.36,
    3.02,
    1.02,
    1.0,
    2.75,
    [sage, 0xffe8bd],
    [0xf3f6e8, 0xaebfe8],
    0.86,
  );
  post(divide, 5.36, 1.04, 0.3);
  for (const s of both) {
    const x = divide + s * 0.128,
      side = s * half;
    slab(s < 0 ? jade : iris, x, 0.06, 3.4, 0.03, 0.12, 3.9, 0.01);
    slab(s < 0 ? honey : white, x, 0.87, 3.35, 0.035, 0.05, 4.0, 0.012);
    for (let i = 0; i < 13; i++)
      slab(s < 0 ? 0x679f78 : 0xcfd9d2, x - s * 0.002, 0.48, 1.62 + i * 0.295, 0.012, 0.7, 0.014, 0.004);
  }
  finish("Side rails and partition");

  function northWall(a, b, dado, groove, plaster, stripes, skirting, motif) {
    const w = b - a,
      x = (a + b) / 2;
    slab(ink, x, 1.3, -0.24, w, 3.4, 0.36, 0.02);
    sheet(max(4, round(w * 3)), 10, (u, v) => [
      a + u * w,
      1 + v * 2.02,
      0,
      plaster,
      1.0 - 0.2 * exp(-((v - 1) ** 2) * 30) - 0.09 * exp(-v * 9) + 0.02 * sin(3 * (a + u * w)),
    ]);
    for (let i = 0, n = round(w / 0.3); i < n; i++) {
      const u = a + ((i + 0.5) * w) / n;
      if (i % 2) stripe(stripes, u, 2.0, 0.0025, (w / n) * 0.52, 1.98, 0, 0.97);
      else for (let k = 0; k < 4; k++) at(u, 1.3 + k * 0.47 + (i % 4 ? 0.23 : 0), 0.004, () => motif(k));
    }
    for (let i = 0, n = round(w / 0.215); i < n; i++)
      slab(i % 2 ? dado : groove, a + ((i + 0.5) * w) / n, 0.5, 0.012, w / n - 0.012, 1.0, 0.05, 0.016);
    slab(skirting, x, 0.09, 0.04, w, 0.18, 0.08, 0.02);
    slab(honey, x, 1.02, 0.045, w, 0.075, 0.1, 0.022);
    slab(maple, x, 1.062, 0.05, w, 0.018, 0.085, 0.012);
  }
  northWall(-0.55, divide - 0.1, sage, 0x72a97f, 0xffeecb, 0xfde4b8, jade, (k) => {
    for (let j = 0; j < 4; j++)
      round2(0xf6a28f, 0.021 * sin(j * half), 0.021 * cos(j * half), 0.017, 0.017, 0, 6);
    round2(0xffd98a, 0, 0, 0.011, 0.011, 0.0018, 6);
    cut(0x8cc08a, 0, [
      [0, -0.02],
      [0.035, -0.055],
      [0, -0.09],
      [-0.012, -0.055],
    ]);
  });
  northWall(divide + 0.1, width - 0.45, 0xf4f6e6, 0xe4ecdd, 0xb4c5ee, 0xa7bae9, iris, () =>
    star(0xeaf2ff, 0, 0, 0, 0.034),
  );
  // The eaves from the street, seen from inside the cut: beam, tail and tiles.
  slab(walnut, middle, 3.03, -0.1, width + 0.4, 0.14, 0.5, 0.05);
  slab(oak, middle, 3.1, -0.05, width + 0.44, 0.06, 0.6, 0.04);
  for (let r = 0; r < 2; r++)
    for (let i = 0, n = 44; i < n; i++) {
      const x = middle + ((i - (n - 1) / 2) * (width + 0.5)) / n,
        w = (width + 0.5) / n;
      const c = mix([0x1f7a55, 0x2a8a60, 0x186a4c, 0x319468][(i * 7 + r * 3) % 4], pine, 0.1);
      sheet(
        6,
        2,
        (u, v) => {
          const s = 2 * u - 1,
            tip = v === 1 ? 0.05 * (1 - s * s) : 0;
          return [
            x + s * w * 0.5,
            3.36 - r * 0.13 + 0.055 * sqrt(max(0, 1 - s * s)) - 0.12 * v,
            -0.32 + r * 0.2 + v * 0.24 + tip,
            c,
            0.86 + 0.24 * v,
          ];
        },
        [0, 1, 0.6],
      );
    }
  sheet(
    60,
    6,
    (u, v) => {
      const a = v * PI;
      return [
        middle + (u - 0.5) * (width + 0.54),
        3.36 + 0.1 * sin(a),
        -0.34 - 0.1 * cos(a),
        0x2a8a60,
        0.94 + 0.14 * sin(a),
      ];
    },
    [0, 1, 0],
  );
  for (const x of [-0.42, 4.98, 9.02, divide, width - 0.58]) {
    slab(walnut, x, 1.52, 0.06, 0.2, 3.02, 0.12, 0.03);
    slab(oak, x, 1.52, 0.11, 0.15, 2.98, 0.06, 0.025);
    at(x, 2.78, 0.2, () => {
      slab(oak, 0, 0, 0, 0.15, 0.3, 0.2, 0.05);
      knob(0, -0.02, 0.105, 0.036);
    });
  }
  finish("Papered walls under the green eaves");

  // ---------------------------------------------------------------- windows
  // The valley as it lies outside: rose beds, meadow, the Rusturf escarpment.
  function outlook(x, y, w, h, tunnel, cloth, trim, body) {
    const L = -w / 2,
      z0 = 0.02;
    at(x, y, 0, () => {
      panel(walnut, 0, 0, 0, w + 0.26, h + 0.24, 0.1, 0.06);
      sheet(10, 6, (u, v) => [
        L + u * w,
        (v - 0.5) * h,
        0.068,
        mix(0xfff3bf, 0x58bdf0, smooth(v, 0.32, 1)),
        1.36,
      ]);
      for (const [cx, cy, r] of [
        [-0.33, 0.3, 1],
        [0.24, 0.37, 0.8],
      ])
        for (let i = 0; i < 4; i++)
          round2(
            white,
            cx * w + (i - 1.5) * 0.13 * r,
            cy * h + [0, 0.035, 0.05, 0][i] * r,
            0.115 * r,
            [0.05, 0.08, 0.07, 0.045][i] * r,
            0.072 + i * 0.0014,
            14,
            1.34,
          );
      const ridge = (c, base, amp, f, ph, z, lift = 0) =>
        sheet(28, 3, (u, v) => {
          const top = base + amp * (sin(f * u + ph) + 0.45 * sin(2.7 * f * u + ph * 2));
          return [
            L + u * w,
            -h / 2 + v * (top * h),
            z,
            mix(tone(c).clone().multiplyScalar(0.72), c, v),
            1.18 + 0.18 * v + lift,
          ];
        });
      ridge(0x86cbd0, 0.64, 0.035, 5, 1, 0.078);
      // Warm stepped cliff, broken into facets.
      for (let i = 0; i < 15; i++) {
        const a = L + (i * w) / 15,
          b = a + w / 15,
          t =
            (0.5 +
              0.1 * sin(i * 1.9) +
              0.05 * sin(i * 4.1) +
              (tunnel ? 0.1 * exp(-(((i - 10) / 3) ** 2)) : 0)) *
            h;
        cut(
          [0xd98f5f, 0xe7a771, 0xc97c54, 0xefb981][i % 4],
          0.08,
          [
            [a, -h / 2],
            [b, -h / 2],
            [b, -h / 2 + t * (0.93 + 0.07 * sin(i))],
            [a, -h / 2 + t],
          ],
          1.2,
        );
        cut(
          0xf9d08e,
          0.0818,
          [
            [a, -h / 2 + t - 0.03],
            [b, -h / 2 + t * (0.93 + 0.07 * sin(i)) - 0.03],
            [b, -h / 2 + t * (0.93 + 0.07 * sin(i))],
            [a, -h / 2 + t],
          ],
          1.28,
        );
        for (let k = 0; k < 2; k++)
          round2(
            pick([fern, leafy]),
            (a + b) / 2 + (random() - 0.5) * 0.08,
            -h / 2 + t + 0.01 + random() * 0.03,
            0.085,
            0.06,
            0.0835 + k * 0.0014,
            10,
            1.15,
          );
      }
      if (tunnel) {
        const tx = 0.19 * w,
          ty = -0.2 * h;
        cut(
          0x9c5a44,
          0.0866,
          Array.from({ length: 15 }, (_, i) => [
            tx + 0.215 * cos((i * PI) / 14),
            ty + 0.02 + 0.27 * sin((i * PI) / 14),
          ]).concat([
            [tx - 0.215, ty - 0.14],
            [tx + 0.215, ty - 0.14],
          ]),
        );
        cut(
          0x3a2740,
          0.0884,
          Array.from({ length: 15 }, (_, i) => [
            tx + 0.155 * cos((i * PI) / 14),
            ty + 0.02 + 0.2 * sin((i * PI) / 14),
          ]).concat([
            [tx - 0.155, ty - 0.14],
            [tx + 0.155, ty - 0.14],
          ]),
        );
        round2(0xffd267, tx, ty + 0.02, 0.035, 0.045, 0.0902, 10, 1.7);
      }
      ridge(0x7cc254, 0.33, 0.02, 6, 0.3, 0.092);
      ridge(0x9ed653, 0.22, 0.018, 5, 2.4, 0.0945);
      for (let i = 0; i < w * 20; i++)
        round2(
          [jade, fern, leafy, 0x3b8c55][i % 4],
          L + 0.05 + random() * (w - 0.1),
          -h / 2 + random() * 0.12 * h,
          0.07 + 0.05 * random(),
          0.06 + 0.05 * random(),
          0.097 + (i % 6) * 0.0014,
          9,
          1.08,
        );
      for (let i = 0; i < w * 17; i++) {
        const fx = L + 0.05 + random() * (w - 0.1),
          fy = -h / 2 + 0.02 + random() * 0.3 * h,
          r = 0.018 + 0.022 * random();
        round2([rose, 0xffb7ae, white, gold][i % 4], fx, fy, r, r, 0.106 + (i % 4) * 0.0014, 7, 1.35);
      }
      // Frame, leaded cross, sill, long reflections on the panes.
      for (const s of both) panel(white, s * (w / 2 + 0.02), 0, 0.13, 0.1, h + 0.1, 0.11, 0.03);
      for (const s of both) panel(white, 0, s * (h / 2 + 0.02), 0.13, w + 0.12, 0.1, 0.11, 0.03);
      const bars = w > 2 ? [-w / 6, w / 6] : [0];
      for (const b of bars) panel(white, b, 0, 0.135, 0.055, h, 0.06, 0.018);
      panel(white, 0, 0.17 * h, 0.135, w, 0.05, 0.06, 0.018);
      for (const [r, k] of [
        [-0.36, 0.07],
        [-0.29, 0.025],
        [0.1, 0.08],
        [0.4, 0.05],
      ])
        cut(
          0xe9fbff,
          0.113,
          [
            [r * w - 0.1, -0.28 * h],
            [r * w - 0.1 + k, -0.28 * h],
            [r * w + 0.06 + k, 0.1 * h],
            [r * w + 0.06, 0.1 * h],
          ],
          1.4,
        );
      slab(honey, 0, -h / 2 - 0.1, 0.19, w + 0.42, 0.09, 0.34, 0.035);
      slab(maple, 0, -h / 2 - 0.05, 0.19, w + 0.38, 0.02, 0.3, 0.02);
      // Pole, gathered pelmet, and curtains drawn into tie-backs.
      const py = h / 2 + 0.13;
      rod(brass, 0.027, [-w / 2 - 0.4, py, 0.3], [w / 2 + 0.4, py, 0.3], 8);
      for (const s of both) {
        oval(gold, s * (w / 2 + 0.43), py, 0.3, 0.06, 0.06, 0.06, 8);
      }
      sheet(round(w * 26), 5, (u, v) => {
        const f = u * tau * round(w * 3.4),
          scallop = 0.03 * abs(sin(u * PI * round(w * 2.2)));
        return [
          (u - 0.5) * (w + 0.62),
          py + 0.035 - v * (0.3 + scallop),
          0.36 + 0.026 * sin(f) * (0.4 + v) + 0.03 * v,
          v > 0.82 ? trim : cloth,
          0.95 + 0.2 * sin(f + 0.6),
        ];
      });
      for (const s of both) {
        sheet(26, 14, (u, v) => {
          const y = py - 0.05 - v * (h + 0.3),
            t = 0.64,
            pinch = v < t ? (v / t) ** 1.7 : 1 - 0.55 * ((v - t) / (1 - t));
          const wide = 0.46 * (1 - 0.66 * pinch),
            f = u * tau * 4.5;
          return [
            s * (w / 2 + 0.36 - wide / 2) - (u - 0.5) * wide * -s,
            y,
            0.29 + 0.034 * sin(f) * (1 - 0.45 * pinch) + 0.05 * pinch,
            u < 0.1 ? trim : cloth,
            0.9 + 0.24 * sin(f + 0.7),
          ];
        });
        const ty = py - 0.05 - 0.64 * (h + 0.3);
        tube(
          trim,
          0.026,
          [
            [s * (w / 2 + 0.2), ty + 0.02, 0.37],
            [s * (w / 2 + 0.29), ty - 0.02, 0.4],
            [s * (w / 2 + 0.38), ty + 0.03, 0.33],
          ],
          6,
          6,
        );
        body(s * (w / 2 + 0.26), ty - 0.01, 0.42);
      }
    });
  }
  outlook(7, 1.98, 2.35, 1.22, true, 0xf0736c, cream, (x, y, z) => bloom(x, y, z, 0.052, blush, 0, -0.2));
  outlook(15.02, 2.02, 1.6, 1.12, false, 0x2f9a78, gold, (x, y, z) =>
    at(x, y, z, () => star(gold, 0, 0, 0, 0.065), 0, -0.2),
  );
  finish("Windows onto the rose gardens and the tunnel");

  // ---------------------------------------------------------------- kitchen
  {
    const z = 0.84,
      d = 1.06,
      face = 1.37;
    slab(pine, 0.5, 0.07, z - 0.04, 1.88, 0.14, d - 0.12, 0.04);
    slab(celadon, 0.5, 0.47, z, 1.92, 0.7, d, 0.05);
    for (const [x, w] of [
      [0.03, 0.84],
      [0.93, 0.84],
    ])
      door(x, 0.5, face, w, 0.56, 0xd4ecca, jade);
    knob(0.36, 0.6, face + 0.045);
    knob(0.6, 0.6, face + 0.045);
    worktop(0.5, 0.87, z, 1.98, d + 0.06);
    // Tiled splashback: hand-glazed, with a rose sprig every fourth tile.
    for (let i = 0; i < 9; i++)
      for (let j = 0; j < 3; j++) {
        const x = -0.38 + i * 0.22,
          y = 1.0 + j * 0.22,
          deco = (i + j * 2) % 4 === 1;
        panel(
          deco ? white : [0x9ad3b4, 0x86c8a6, 0xaadfc1][(i * 5 + j * 3) % 3],
          x,
          y,
          0.085,
          0.205,
          0.205,
          0.03,
          0.018,
        );
        if (deco)
          at(x, y, 0.102, () => {
            for (let k = 0; k < 4; k++)
              round2(rose, 0.032 * sin(k * half), 0.032 * cos(k * half), 0.026, 0.026, 0, 7);
            round2(gold, 0, 0, 0.018, 0.018, 0.0018, 7);
            for (const s of both)
              cut(fern, 0, [
                [s * 0.04, -0.035],
                [s * 0.075, -0.04],
                [s * 0.06, -0.07],
                [s * 0.03, -0.06],
              ]);
          });
      }
    // Deep apron sink with a swan-neck tap.
    slab(white, 0.02, 0.8, z + 0.12, 0.88, 0.26, 0.92, 0.07);
    slab(0xe4efe8, 0.02, 0.934, z + 0.1, 0.76, 0.008, 0.74, 0.06);
    slab(0x9fc6cb, 0.02, 0.939, z + 0.1, 0.68, 0.006, 0.66, 0.06);
    slab(0x6fa9b5, 0.02, 0.943, z + 0.1, 0.56, 0.004, 0.54, 0.06);
    for (let i = 0; i < 2; i++) hoop3(0.02, 0.9455, z + 0.08, 0.1 + 0.075 * i, 0xa8d3d6);
    disc(gunmetal, 0.02, 0.947, z + 0.08, 0.045, 0.006, 12);
    tube(
      chrome,
      0.03,
      [
        [0.02, 0.92, 0.44],
        [0.02, 1.2, 0.43],
        [0.02, 1.34, 0.52],
        [0.02, 1.31, 0.68],
        [0.02, 1.2, 0.72],
      ],
      14,
      8,
    );
    disc(chrome, 0.02, 0.95, 0.44, 0.062, 0.05, 12);
    for (const s of both) {
      rod(chrome, 0.02, [0.02 + s * 0.17, 0.92, 0.45], [0.02 + s * 0.17, 1.02, 0.45], 8);
      at(
        0.02 + s * 0.17,
        1.03,
        0.45,
        () => {
          slab(white, 0, 0, 0, 0.13, 0.03, 0.035, 0.012);
          slab(white, 0, 0, 0, 0.035, 0.03, 0.13, 0.012);
          disc(s < 0 ? red : sky, 0, 0.018, 0, 0.02, 0.012, 8);
        },
        0.5 * s,
      );
    }
    // Gingham cloth over the apron front.
    for (let a = 0; a < 7; a++)
      for (let b = 0; b < 8; b++)
        sheet(1, 1, (u, v) => {
          const s = (a + u) / 7,
            t = (b + v) / 8;
          return [
            -0.3 + s * 0.34,
            0.945 - t * 0.4,
            1.434 + 0.014 * sin(s * 9),
            a % 2 && b % 2 ? 0xe8625c : a % 2 || b % 2 ? 0xf7a89c : white,
          ];
        });
    // Drying rack with two plates on edge; a cup beside.
    at(
      1.05,
      0.885,
      0.95,
      () => {
        slab(cedar, 0, 0.02, 0, 0.62, 0.035, 0.5, 0.03);
        for (let i = 0; i < 6; i++)
          for (const s of both)
            rod(oak, 0.012, [-0.24 + i * 0.096, 0.03, s * 0.17], [-0.24 + i * 0.096, 0.17, s * 0.17], 5);
        for (const s of both) rod(honey, 0.015, [-0.29, 0.16, s * 0.17], [0.29, 0.16, s * 0.17], 6);
        for (let i = 0; i < 3; i++)
          at(
            -0.19 + i * 0.13,
            0.21,
            0,
            () => {
              disc(white, 0, 0, 0, 0.19, 0.022, 20);
              disc(i % 2 ? blush : 0x7fcdb2, 0, 0.012, 0, 0.15, 0.006, 20);
              disc(white, 0, 0.017, 0, 0.115, 0.006, 20);
            },
            0,
            0,
            -half + 0.22,
          );
        at(0.2, 0.03, 0.02, () => cup(rose), 0.5);
      },
      -0.05,
    );
    at(1.18, 0.885, 0.52, () => {
      // copper kettle
      loft(
        coral,
        0,
        0,
        0,
        [
          [0, 0.14, 0.14, 0.8],
          [0.03, 0.165],
          [0.12, 0.16],
          [0.19, 0.11],
          [0.215, 0.06],
        ],
        16,
      );
      oval(gold, 0, 0.24, 0, 0.032, 0.032, 0.032, 8);
      tube(
        coral,
        0.026,
        [
          [0.13, 0.08, 0.03],
          [0.22, 0.13, 0.05],
          [0.25, 0.21, 0.06],
        ],
        6,
        7,
      );
      tube(
        ink,
        0.018,
        [
          [-0.11, 0.17, 0],
          [-0.1, 0.32, 0],
          [0.1, 0.32, 0],
          [0.11, 0.17, 0],
        ],
        10,
        6,
      );
    });
    // Shelf: jars of the valley's berries, copper pans below.
    slab(oak, 0.5, 1.98, 0.23, 1.76, 0.06, 0.36, 0.03);
    slab(honey, 0.5, 2.005, 0.4, 1.78, 0.07, 0.03, 0.012);
    for (const x of [-0.2, 1.2])
      tube(
        brass,
        0.02,
        [
          [x, 1.95, 0.36],
          [x, 1.86, 0.2],
          [x, 1.74, 0.06],
        ],
        6,
        6,
      );
    [
      [-0.2, red, 1],
      [0.1, 0x5f7fd0, 0.88],
      [0.38, gold, 1.05],
      [0.66, 0x9bcb4a, 0.84],
    ].forEach(([x, c, s]) =>
      at(
        x,
        2.01,
        0.22,
        () => {
          loft(
            c,
            0,
            0,
            0,
            [
              [0, 0.09, 0.09, 0.8],
              [0.02, 0.105],
              [0.17, 0.105],
              [0.2, 0.085],
            ],
            14,
          );
          loft(
            0xf4fff8,
            0,
            0,
            0,
            [
              [0.17, 0.1062],
              [0.2, 0.087],
              [0.215, 0.08],
            ],
            14,
          );
          loft(
            cream,
            0,
            0,
            0,
            [
              [0.05, 0.1068],
              [0.12, 0.1068],
            ],
            14,
          );
          loft(
            rose,
            0,
            0.21,
            0,
            [
              [0, 0.1, 0.1, 0.85],
              [0.014, 0.102],
              [0.04, 0.085],
              [0.05, 0.03],
            ],
            14,
          );
          round2(c, 0, 0.085, 0.025, 0.025, 0.11, 8);
        },
        0,
        0,
        0,
        s,
      ),
    );
    at(1.1, 2.01, 0.22, () => {
      pot(coral, 0.12, 0.16);
      at(0, 0.16, 0, () => {
        for (let i = 0; i < 22; i++)
          at(
            0,
            0,
            0,
            () => leaf(pick([fern, leafy, lime]), 0.12 + 0.12 * random(), 0.04, 0.1 + random()),
            i * 2.4,
            -0.9 * random(),
          );
      });
    });
    [
      [0.62, 0.13],
      [0.94, 0.105],
    ].forEach(([x, r]) => {
      // pans on hooks
      rod(brass, 0.012, [x, 1.95, 0.1], [x, 1.86, 0.13], 5);
      at(x, 1.72 - r * 0.5, 0.15, () => {
        rod(walnut, 0.017, [0, 0.02, 0], [0, 0.16 + r * 0.4, 0], 6);
        at(0, -r * 0.7, 0, () => {
          button(0xd9793f, 0, 0, 0, r, 0.05, 20);
          button(0xf5a868, 0, 0, 0.022, r * 0.82, 0.012, 20);
        });
      });
    });
  }
  function hoop3(x, y, z, r, c) {
    at(x, y, z, () => hoop(c, 0, 0, 0, r, 0.004, 24), 0, half);
  }
  function cup(c, tea = 0xc9733a) {
    disc(white, 0, 0.012, 0, 0.115, 0.016, 18);
    disc(c, 0, 0.021, 0, 0.092, 0.004, 18);
    disc(white, 0, 0.024, 0, 0.07, 0.004, 18);
    loft(
      white,
      0,
      0.026,
      0,
      [
        [0, 0.038, 0.038, 0.8],
        [0.014, 0.05],
        [0.06, 0.066],
        [0.09, 0.074],
        [0.094, 0.068],
      ],
      14,
    );
    loft(
      c,
      0,
      0.026,
      0,
      [
        [0.05, 0.0645],
        [0.054, 0.066],
        [0.07, 0.07],
        [0.073, 0.071],
      ],
      14,
    );
    disc(tea, 0, 0.116, 0, 0.064, 0.004, 14);
    tube(
      white,
      0.011,
      [
        [0.06, 0.1, 0],
        [0.108, 0.1, 0],
        [0.1, 0.055, 0],
        [0.054, 0.058, 0],
      ],
      7,
      5,
    );
  }
  finish("Kitchen under the berry shelf");

  // Rounded refrigerator, notes and a child's drawing held by magnets.
  at(
    2.03,
    0,
    0.84,
    () => {
      slab(ink, 0, 0.05, 0, 0.84, 0.1, 0.9, 0.05);
      slab(0xeef5e2, 0, 0.9, -0.02, 0.9, 1.64, 1.0, 0.13);
      panel(0xf8fae9, 0, 0.54, 0.505, 0.86, 0.84, 0.07, 0.08);
      panel(0xf8fae9, 0, 1.32, 0.505, 0.86, 0.66, 0.07, 0.08);
      slab(0xa9cdbd, 0, 0.972, 0.5, 0.84, 0.02, 0.06, 0.01);
      slab(0x8fc9b0, 0, 1.7, 0.02, 0.86, 0.03, 0.96, 0.12);
      for (const [y, l] of [
        [0.72, 0.24],
        [1.22, 0.22],
      ]) {
        rod(chrome, 0.026, [-0.32, y - l / 2, 0.6], [-0.32, y + l / 2, 0.6], 8);
        for (const s of both)
          rod(chrome, 0.018, [-0.32, y + s * l * 0.4, 0.53], [-0.32, y + s * l * 0.4, 0.6], 6);
      }
      at(
        0.12,
        1.36,
        0.543,
        () => {
          field(white, 0, 0, 0.36, 0.34);
          field(0xb9e59a, 0, -0.12, 0.32, 0.07, 0.001);
          // The toy from the next room in crayon.
          for (const s of both) {
            round2(cedar, s * 0.075, 0.075, 0.044, 0.047, 0.003, 10);
            round2(peach, s * 0.075, 0.076, 0.029, 0.032, 0.005, 9);
          }
          round2(honey, 0, -0.076, 0.067, 0.065, 0.004, 12);
          round2(oak, 0, 0.014, 0.093, 0.077, 0.007, 13);
          round2(cream, 0.005, -0.014, 0.058, 0.036, 0.009, 10);
          round2(ink, 0.006, -0.004, 0.014, 0.01, 0.011, 6);
          for (const s of both) {
            round2(ink, s * 0.042, 0.032, 0.012, 0.015, 0.009, 7);
            stripe(jade, s * 0.03, -0.056, 0.011, 0.071, 0.023, s * 0.008);
          }
          star(gold, -0.132, 0.118, 0.006, 0.03);
          round2(red, 0, 0.155, 0.02, 0.02, 0.006, 8);
        },
        0,
        0,
        0.05,
      );
      at(
        0.16,
        0.74,
        0.543,
        () => {
          field(0xffe28a, 0, 0, 0.2, 0.2);
          for (let i = 0; i < 3; i++) field(oak, -0.01, 0.04 - i * 0.045, 0.13, 0.012, 0.001);
          round2(sky, 0, 0.085, 0.02, 0.02, 0.003, 8);
        },
        0,
        0,
        -0.07,
      );
      // Bread basket on top.
      at(0.02, 1.715, 0.1, () => {
        loft(
          oak,
          0,
          0,
          0,
          [
            [0, 0.24, 0.18, 0.75],
            [0.03, 0.27, 0.2],
            [0.12, 0.31, 0.23],
            [0.15, 0.32, 0.24],
            [0.16, 0.29, 0.21],
          ],
          18,
        );
        for (let i = 0; i < 18; i++) {
          const a = (i * tau) / 18;
          rod(
            i % 2 ? maple : cedar,
            0.013,
            [0.265 * sin(a), 0.02, 0.2 * cos(a)],
            [0.318 * sin(a), 0.14, 0.238 * cos(a)],
            4,
          );
        }
        sheet(
          12,
          4,
          (u, v) => [
            (u - 0.5) * 0.5,
            0.13 + 0.05 * sin(PI * u) + 0.02 * sin(u * 20),
            0.14 + 0.17 * v - 0.02 * v * v,
            floor(u * 12) % 2 ? blush : white,
            1,
          ],
          [0, 1, 0],
        );
        for (const [x, a] of [
          [-0.12, 0.3],
          [0.02, -0.1],
          [0.15, 0.25],
        ])
          at(
            x,
            0.15,
            -0.02,
            () => {
              oval(0xd98842, 0, 0.04, 0, 0.062, 0.065, 0.17, 10);
              for (let i = -1; i <= 1; i++)
                rod(0xffd999, 0.009, [-0.035, 0.098, i * 0.07 - 0.02], [0.035, 0.098, i * 0.07 + 0.02], 4);
            },
            a,
          );
      });
    },
    0,
  );
  finish("Family refrigerator");

  // ---------------------------------------------------------------- sideboard
  // Nine small drawers, as on the cartridge, and the things the family keeps.
  at(3.6, 0, 0.82, () => {
    for (const s of both)
      for (const t of both)
        loft(
          cedar,
          s * 0.82,
          0,
          t * 0.4,
          [
            [0, 0.035],
            [0.03, 0.06],
            [0.08, 0.05],
            [0.16, 0.075],
          ],
          10,
        );
    slab(walnut, 0, 0.54, 0, 1.86, 0.82, 1.02, 0.06);
    slab(oak, 0, 0.54, 0.02, 1.8, 0.78, 1.02, 0.05);
    for (let r = 0; r < 3; r++)
      for (let c = 0; c < 3; c++)
        drawer(
          (c - 1) * 0.575,
          0.285 + r * 0.255,
          0.535,
          0.555,
          0.235,
          [0xeaa04f, 0xf0ac5c, 0xe59746][(r + c) % 3],
        );
    for (const s of both)
      loft(
        honey,
        s * 0.89,
        0.16,
        0.5,
        [
          [0, 0.035],
          [0.04, 0.05],
          [0.1, 0.03],
          [0.64, 0.03],
          [0.7, 0.05],
          [0.76, 0.035],
        ],
        8,
      );
    worktop(0, 1.01, 0.01, 1.98, 1.1);
    // Lace runner, scalloped where it falls over the front.
    sheet(
      22,
      9,
      (u, v) => {
        const w = 1.52,
          x = (u - 0.5) * w,
          k = v * 1.22,
          drop = max(0, k - 0.98),
          scallop = v === 1 ? 0.045 * abs(sin(u * PI * 8)) : 0;
        return [x, 1.0285 - drop - scallop, -0.42 + min(k, 0.995), v > 0.86 ? blush : white, 0.97];
      },
      [0, 0.8, 0.6],
    );
    for (let i = 0; i < 9; i++) round2(rose, (i - 4) * 0.17, 0.9, 0.02, 0.02, 0.585, 8);
    // Photograph: Wanda and her miner, arm in arm by the tunnel mouth.
    frameUp(
      -0.02,
      1.31,
      -0.02,
      0.56,
      0.46,
      gold,
      () => {
        field(0xa9def0, 0, 0.05, 0.5, 0.32);
        field(0x91c95e, 0, -0.13, 0.5, 0.15, 0.001);
        cut(0xc98058, 0.001, [
          [-0.25, -0.07],
          [-0.25, 0.13],
          [-0.1, 0.18],
          [0.08, 0.14],
          [0.25, 0.17],
          [0.25, -0.07],
        ]);
        cut(
          0x4a3049,
          0.002,
          Array.from({ length: 12 }, (_, i) => [
            0.02 + 0.14 * cos((i * PI) / 11),
            -0.07 + 0.18 * sin((i * PI) / 11),
          ]),
        );
        at(0, -0.02, 0, () => {
          sitter(0.095, 0.035, 0.115, 0x5a3b36, 0x3d8b79);
          sitter(-0.085, 0, 0.105, 0xb4563a, rose, true, 0.014);
        });
      },
      -0.16,
    );
    // Rusturf geode under a glass bell: the first stone out of the tunnel.
    at(-0.63, 1.03, 0.06, () => {
      loft(
        walnut,
        0,
        0,
        0,
        [
          [0, 0.2],
          [0.025, 0.215],
          [0.05, 0.19],
          [0.07, 0.19],
        ],
        20,
      );
      loft(
        gold,
        0,
        0.055,
        0,
        [
          [0, 0.193],
          [0.014, 0.193],
        ],
        20,
      );
      at(
        0,
        0.19,
        0.01,
        () => {
          oval(0x8f6a5e, 0, 0, -0.03, 0.14, 0.12, 0.09, 9);
          for (let i = 0; i < 13; i++) {
            const a = i * 2.4,
              r = 0.1 * sqrt(i / 13);
            at(
              r * sin(a),
              r * cos(a),
              0.03,
              () =>
                loft(
                  i % 3 ? 0xb58bf0 : 0xe6d0ff,
                  0,
                  0,
                  0,
                  [
                    [0, 0.022, 0.022, 0.8],
                    [0.055 + 0.03 * (i % 2), 0.02, 0.02, 1.15],
                    [0.085 + 0.03 * (i % 2), 0.003, 0.003, 1.3],
                  ],
                  5,
                ),
              0.7 * sin(a),
              half - 0.6 * cos(a),
            );
          }
        },
        0,
        -0.35,
      );
      // Only the reflections and rim of the bell are modelled.
      for (const [a, r] of [
        [-0.75, 0.172],
        [-0.55, 0.172],
        [0.95, 0.172],
      ])
        tube(
          0xe6fbff,
          0.006,
          Array.from({ length: 7 }, (_, i) => {
            const t = (i / 6) * 1.35;
            return [r * cos(t) * sin(a), 0.07 + 0.33 * sin(t) * 1.05, r * cos(t) * cos(a)];
          }),
          8,
          4,
        );
      oval(0xe6fbff, 0, 0.43, 0, 0.025, 0.03, 0.025, 8);
    });
    // The miner's brass lamp, lit.
    at(0.62, 1.03, 0.08, () => {
      loft(
        brass,
        0,
        0,
        0,
        [
          [0, 0.13],
          [0.03, 0.14],
          [0.08, 0.125],
          [0.1, 0.1],
        ],
        14,
      );
      loft(
        new T.Color(2.1, 1.42, 0.55),
        0,
        0.1,
        0,
        [
          [0, 0.075],
          [0.07, 0.09],
          [0.16, 0.075],
        ],
        12,
      );
      for (let i = 0; i < 4; i++) {
        const a = 0.4 + i * half;
        rod(brass, 0.012, [0.105 * sin(a), 0.09, 0.105 * cos(a)], [0.09 * sin(a), 0.28, 0.09 * cos(a)], 5);
      }
      loft(
        brass,
        0,
        0.27,
        0,
        [
          [0, 0.115],
          [0.02, 0.12],
          [0.06, 0.07],
          [0.09, 0.04],
        ],
        14,
      );
      tube(
        ink,
        0.012,
        [
          [-0.1, 0.27, 0],
          [-0.08, 0.43, 0],
          [0.08, 0.43, 0],
          [0.1, 0.27, 0],
        ],
        10,
        5,
      );
    });
    at(
      0.3,
      1.03,
      0.34,
      () => {
        slab(0x4b8a70, 0, 0.022, 0, 0.24, 0.04, 0.17, 0.015);
        slab(white, 0, 0.02, 0.004, 0.23, 0.026, 0.17, 0.01);
        slab(0x4b8a70, 0, 0.046, 0, 0.24, 0.01, 0.17, 0.015);
        at(0, 0.053, 0, () => star(gold, 0, 0, 0, 0.04), 0, -half);
      },
      0.3,
    );
    at(-0.36, 1.03, 0.34, () => {
      pot(0x6fbf9c, 0.07, 0.1);
      at(0, 0.1, 0, () => posy(9, 0.16, 0.15, 0.16, roses, 0.034));
    });
  });
  // Plate rail, four painted plates, one per season.
  slab(oak, 3.6, 1.88, 0.13, 1.96, 0.05, 0.18, 0.02);
  slab(honey, 3.6, 1.915, 0.21, 1.98, 0.05, 0.025, 0.01);
  [
    [blush, rose, "rose"],
    [0x9ad3b4, jade, "leaf"],
    [0xffd98a, coral, "star"],
    [0xaed4f2, navy, "snow"],
  ].forEach(([c, d, k], i) =>
    at(
      2.86 + i * 0.495,
      2.12,
      0.15,
      () => {
        button(white, 0, 0, 0, 0.215, 0.035, 28);
        button(c, 0, 0, 0.012, 0.19, 0.02, 28);
        button(white, 0, 0, 0.018, 0.135, 0.02, 24);
        for (let j = 0; j < 12; j++)
          round2(white, 0.163 * sin((j * PI) / 6), 0.163 * cos((j * PI) / 6), 0.012, 0.012, 0.024, 6);
        at(0, 0, 0.03, () => {
          if (k === "star")
            for (let j = 0; j < 8; j++)
              at(
                0,
                0,
                0,
                () =>
                  cut(j % 2 ? d : gold, 0, [
                    [-0.02, 0.02],
                    [0, 0.105],
                    [0.02, 0.02],
                  ]),
                0,
                0,
                (j * PI) / 4,
              );
          else if (k === "snow")
            for (let j = 0; j < 6; j++)
              at(
                0,
                0,
                0,
                () => {
                  stripe(d, 0, 0.05, 0, 0.014, 0.1);
                  for (const s of both)
                    at(0, 0.066, 0, () => stripe(d, 0, 0.016, 0, 0.01, 0.04), 0, 0, s * 0.8);
                },
                0,
                0,
                (j * PI) / 3,
              );
          else
            for (let j = 0; j < 5; j++)
              k === "rose"
                ? round2(d, 0.047 * sin((j * tau) / 5), 0.047 * cos((j * tau) / 5), 0.036, 0.036, 0, 9)
                : at(
                    0,
                    0,
                    0,
                    () =>
                      cut(j % 2 ? leafy : d, 0, [
                        [0, 0.01],
                        [0.03, 0.05],
                        [0, 0.105],
                        [-0.03, 0.05],
                      ]),
                    0,
                    0,
                    (j * tau) / 5,
                  );
          round2(gold, 0, 0, 0.022, 0.022, 0.0018, 9);
        });
      },
      0,
      -0.12,
    ),
  );
  finish("Sideboard of keepsakes");

  // ---------------------------------------------------------------- window seat
  const bx = 7,
    bw = 3.7;
  slab(pine, bx, 0.06, 0.84, bw - 0.1, 0.12, 0.96, 0.04);
  slab(sage, bx, 0.32, 0.84, bw, 0.44, 1.04, 0.05);
  for (let i = 0; i < 4; i++) {
    drawer(bx + (i - 1.5) * 0.9, 0.31, 1.365, 0.86, 0.34, 0xc6e5c2, jade, 1);
    at(bx + (i - 1.5) * 0.9, 0.37, 1.397, () => {
      for (const s of both)
        at(
          0,
          0,
          0,
          () =>
            cut(fern, 0, [
              [0.02, 0],
              [0.07, 0.03],
              [0.13, 0.01],
              [0.07, -0.015],
            ]),
          0,
          0,
          s > 0 ? 0 : PI,
        );
      round2(rose, 0, 0, 0.03, 0.03, 0.0018, 9);
    });
  }
  slab(oak, bx, 0.555, 0.86, bw + 0.07, 0.05, 1.1, 0.05);
  for (const s of both) {
    // turned bolster ends
    slab(sage, bx + s * (bw / 2 - 0.02), 0.72, 0.72, 0.09, 0.5, 0.82, 0.04);
    const end = bx + s * (bw / 2 - 0.02);
    slab(honey, end, 0.985, 0.72, 0.14, 0.06, 0.88, 0.04);
    loft(
      cedar,
      end,
      0.554,
      1.135,
      [
        [0, 0.065],
        [0.084, 0.076],
        [0.13, 0.048],
        [0.31, 0.046],
        [0.354, 0.073],
        [0.41, 0.058],
        [0.458, 0.074],
      ],
      10,
    );
    disc(maple, end, 0.968, 1.135, 0.08, 0.032, 10);
    oval(honey, end, 1.038, 1.135, 0.081, 0.075, 0.081);
  }
  for (let i = 0; i < 3; i++)
    at(bx + (i - 1) * 1.17, 0.665, 0.86, () => {
      puff(0xf28b78, 0, 0, 0, 1.17, 0.2, 1.0, 0.24, 24, 8);
      for (const s of both)
        tube(
          cream,
          0.012,
          Array.from({ length: 13 }, (_, k) => {
            const a = (k * tau) / 12,
              q = (v) => sign(v) * abs(v) ** 0.3;
            return [0.572 * q(sin(a)), s * 0.055, 0.487 * q(cos(a))];
          }),
          40,
          4,
        );
      for (const u of [-0.27, 0.27])
        for (const v of [-0.18, 0.2]) {
          oval(0xd9584f, u, 0.094, v, 0.026, 0.014, 0.026, 7);
        }
    });
  const cushion = (x, z, c, yaw, draw, size = 0.46) =>
    at(
      x,
      0.74 + size * 0.44,
      z,
      () => {
        puff(c, 0, 0, 0, size, size, 0.2, 0.42, 20, 8);
        at(0, 0, 0.112, draw);
      },
      yaw,
      -0.36,
    );
  cushion(5.62, 0.55, 0x3f9076, 0.34, () => {
    for (let j = 0; j < 5; j++)
      round2(blush, 0.07 * sin((j * tau) / 5), 0.07 * cos((j * tau) / 5), 0.052, 0.052, 0, 10);
    round2(gold, 0, 0, 0.042, 0.042, 0.0036, 10);
  });
  cushion(
    6.08,
    0.5,
    cream,
    0.1,
    () => {
      for (let i = -2; i <= 2; i++) stripe(i % 2 ? rose : 0xffb59a, i * 0.066, 0, 0, 0.032, 0.31);
    },
    0.42,
  );
  cushion(8.42, 0.54, 0xffd37c, -0.36, () => {
    star(white, 0, 0, 0, 0.13);
    star(coral, 0, 0, 0.002, 0.085);
  });
  // A single star block in progress, bound in the blue of the cot quilt.
  // The cloth lies flat for piecing, then rolls over the welt in loose folds.
  const drape = [
    [0.63, 0.765],
    [0.66, 0.78],
    [0.7, 0.781],
    [1.15, 0.781],
    [1.22, 0.775],
    [1.29, 0.774],
    [1.358, 0.757],
    [1.389, 0.712],
    [1.42, 0.633],
    [1.426, 0.538],
    [1.428, 0.506],
    [1.43, 0.48],
  ];
  sheet(
    20,
    drape.length - 1,
    (u, v, i, j) => {
      const [z, y] = drape[j],
        hang = max(0, (j - 5) / 6);
      const fold = sin(5 * PI * u + 0.4) + 0.45 * cos(9 * PI * u + v);
      const edge = min(i, 20 - i, j, drape.length - 1 - j);
      return [
        6.81 + 0.74 * (u - 0.5) + 0.072 * v,
        y + 0.019 * fold * hang,
        z + 0.026 * hang * (1 + fold),
        edge === 0 ? navy : edge === 1 ? iris : 0x427e91,
        1 + 0.09 * fold * hang,
      ];
    },
    [0, 1, 1],
  );
  flat(6.84, 0.784, 0.928, () => {
    for (let i = 0; i < 8; i++)
      at(
        0,
        0,
        0,
        () => {
          cut(i % 2 ? peach : cream, 0, [
            [0, 0.02],
            [0.051, 0.124],
            [0, 0.215],
            [-0.051, 0.124],
          ]);
          cut(i % 2 ? wine : coral, 0.002, [
            [0, 0.04],
            [0.032, 0.12],
            [0, 0.156],
            [-0.032, 0.12],
          ]);
        },
        0,
        0,
        (i * PI) / 4,
      );
    round2(gold, 0, 0, 0.036, 0.036, 0.004, 10);
  });
  // Wanda's sewing left open on the seat.
  at(
    7.55,
    0.765,
    0.8,
    () => {
      loft(
        oak,
        0,
        0,
        0,
        [
          [0, 0.19, 0.15, 0.75],
          [0.04, 0.21, 0.165],
          [0.15, 0.235, 0.19],
          [0.17, 0.22, 0.175],
        ],
        16,
      );
      loft(
        honey,
        0,
        0,
        0,
        [
          [0.143, 0.233, 0.19],
          [0.161, 0.247, 0.202],
          [0.181, 0.234, 0.19],
        ],
        20,
      );
      loft(
        walnut,
        0,
        0,
        0,
        [
          [0.177, 0.213, 0.17],
          [0.184, 0.215, 0.172],
        ],
        20,
      );
      for (const [x, z, c] of [
        [-0.08, 0.03, sky],
        [0.03, -0.05, gold],
        [0.08, 0.06, 0x9ed653],
      ])
        at(x, 0.17, z, () => {
          disc(cream, 0, 0, 0, 0.042, 0.1, 10);
          disc(c, 0, 0, 0, 0.05, 0.07, 12);
        });
      tube(
        rose,
        0.02,
        [
          [-0.1, 0.19, 0.1],
          [-0.2, 0.13, 0.19],
          [-0.32, 0.02, 0.2],
          [-0.42, 0.029, 0.08],
        ],
        10,
        6,
      );
    },
    0.2,
  );
  // Survey sheet for the tunnel, west of the window; the sky-blue pass shows east.
  at(
    5.26,
    2.02,
    0.06,
    () => {
      // embroidery hoop
      button(cream, 0, 0, 0, 0.145, 0.02, 24);
      hoop(oak, 0, 0, 0.012, 0.15, 0.016, 28);
      slab(brass, 0, 0.175, 0.012, 0.04, 0.035, 0.03, 0.008);
      for (let j = 0; j < 5; j++)
        round2(rose, 0.045 * sin((j * tau) / 5), 0.02 + 0.045 * cos((j * tau) / 5), 0.034, 0.034, 0.013, 9);
      round2(gold, 0, 0.02, 0.025, 0.025, 0.0155, 8);
      for (const s of both)
        cut(fern, 0.013, [
          [s * 0.02, -0.045],
          [s * 0.07, -0.03],
          [s * 0.1, -0.07],
          [s * 0.05, -0.08],
        ]);
    },
    0,
    -0.05,
  );
  frameUp(
    10.62,
    2.52,
    0.1,
    0.5,
    0.62,
    oak,
    () => {
      field(0xfff3cf, 0, 0, 0.42, 0.58);
      for (const [c, o, z] of [
        [0xc4e08d, 0, 0.001],
        [0xe2b27a, 0.1, 0.0015],
        [0xc48a5e, 0.19, 0.002],
      ])
        cut(c, z, [
          [-0.21 + o * 0.35, -0.22],
          [-0.2 + o * 0.6, 0.08 - o * 0.3],
          [-0.06, 0.22 - o],
          [0.09, 0.2 - o * 0.8],
          [0.2 - o * 0.5, 0.1 - o * 0.4],
          [0.21 - o * 0.35, -0.22],
        ]);
      for (let i = 0; i < 7; i++)
        stripe(red, -0.15 + i * 0.05, -0.12 + 0.03 * sin(i * 1.1), 0.003, 0.032, 0.015);
      star(red, 0.18, -0.11, 0.004, 0.035);
      round2(jade, -0.18, -0.12, 0.022, 0.022, 0.004, 8);
      stripe(ink, 0, 0.25, 0.003, 0.24, 0.022);
    },
    -0.04,
  );
  // Glass chime hanging where the draught from the door will find it.
  at(8.72, 2.5, 0.3, () => {
    tube(
      brass,
      0.014,
      [
        [0, 0.32, -0.28],
        [0, 0.33, -0.1],
        [0, 0.22, 0],
        [0, 0.06, 0],
      ],
      8,
      5,
    );
    disc(oak, 0, 0.05, 0, 0.16, 0.035, 18);
    for (let i = 0; i < 6; i++) {
      const a = (i * tau) / 6,
        x = 0.125 * sin(a),
        z = 0.125 * cos(a),
        l = 0.3 + (0.07 * ((i * 2) % 5)) / 2;
      rod(cream, 0.005, [x, 0.05, z], [x, -0.08, z], 4);
      rod([sky, blush, 0xaee6c4, gold, 0xb9b7f4, white][i], 0.024, [x, -0.08, z], [x, -0.08 - l, z], 7);
    }
    rod(cream, 0.005, [0, 0.05, 0], [0, -0.5, 0], 4);
    oval(coral, 0, -0.2, 0, 0.05, 0.035, 0.05, 8);
    at(0, -0.56, 0, () => {
      for (const s of both) at(0, 0, 0, () => leaf(leafy, 0.17, 0.06, 0.1), 0, s * 0.3 + half);
    });
  });
  finish("Rose window seat, survey and glass chime");

  // ---------------------------------------------------------------- bookcase
  at(10.52, 0, 0.82, () => {
    slab(pine, 0, 0.07, 0, 1.84, 0.14, 0.96, 0.04);
    panel(0x174f49, 0, 1.0, -0.36, 1.86, 1.8, 0.16, 0.04);
    for (const s of both) {
      slab(jade, s * 0.93, 0.99, 0, 0.1, 1.84, 1.0, 0.03);
      slab(0x3b9a7c, s * 0.93, 1.0, 0.508, 0.07, 1.74, 0.02, 0.008);
    }
    const palette = [0xd5493f, 0x3c6fb4, 0xf0b13d, 0x3f9b72, 0xfff0c9, 0x8a559c, 0xe9805c, 0x2f5f6f];
    [
      [0.16, 0.52],
      [0.71, 0.49],
      [1.24, 0.5],
    ].forEach(([y, h], k) => {
      slab(0x2d8469, 0, y, 0.02, 1.8, 0.05, 0.92, 0.015);
      slab(0x66bb96, 0, y + 0.004, 0.49, 1.82, 0.066, 0.03, 0.01);
      const z = 0.28;
      if (k === 0) {
        books(-0.86, y + 0.03, z, 0.78, 0.42, palette, 0.3);
        books(0.36, y + 0.03, z, 0.5, 0.4, palette, 0.3);
        at(0.13, y + 0.03, z, () => {
          loft(
            oak,
            0,
            0,
            0,
            [
              [0, 0.16, 0.15, 0.75],
              [0.2, 0.19, 0.17],
              [0.23, 0.2, 0.18],
              [0.24, 0.17, 0.15],
            ],
            14,
          );
          for (const [x, c] of [
            [-0.07, rose],
            [0.06, sky],
            [0, gold],
          ])
            oval(c, x, 0.27, x * 0.6, 0.08, 0.08, 0.08, 9);
        });
      }
      if (k === 1) {
        books(-0.86, y + 0.03, z, 0.46, 0.4, palette, 0.3);
        books(0.0, y + 0.03, z, 0.86, 0.42, palette, 0.3);
        at(-0.2, y + 0.03, z + 0.05, () => at(0, 0, 0, acorn, 0, 0, 0, 0.115), 0.1);
      }
      if (k === 2) {
        books(-0.86, y + 0.03, z, 1.02, 0.4, palette, 0.3);
        frameUp(
          0.5,
          y + 0.24,
          z + 0.06,
          0.42,
          0.34,
          brass,
          () => {
            field(0xffd9a0, 0, 0, 0.38, 0.3);
            sitter(-0.1, 0.0, 0.095, 0x6b4634, 0xc9583f);
            sitter(0.1, -0.01, 0.09, 0x8a4e3a, 0x7a68b8, true, 0.013);
            sitter(0, -0.055, 0.066, 0x59a37c, white, false, 0.024);
          },
          -0.14,
        );
      }
    });
    slab(jade, 0, 1.86, 0.01, 2.0, 0.09, 1.06, 0.04);
    slab(0x6cc39c, 0, 1.915, 0.01, 1.92, 0.025, 0.98, 0.035);
    // Wireless set and a trailing fern.
    at(
      -0.46,
      1.925,
      0.05,
      () => {
        slab(cedar, 0, 0.22, 0, 0.62, 0.42, 0.3, 0.09);
        panel(oak, 0, 0.22, 0.145, 0.56, 0.36, 0.03, 0.07);
        panel(cream, -0.1, 0.23, 0.16, 0.28, 0.26, 0.02, 0.05);
        for (let i = 0; i < 6; i++) stripe(brass, -0.1, 0.14 + i * 0.036, 0.172, 0.24, 0.012);
        round2(0xffe08a, 0.16, 0.3, 0.065, 0.065, 0.163, 14, 1.4);
        for (const s of [0, 1]) button(ink, 0.1 + s * 0.12, 0.15, 0.17, 0.03, 0.03, 10);
        rod(chrome, 0.008, [0.24, 0.42, -0.05], [0.36, 0.72, -0.08], 5);
      },
      0.1,
    );
    at(0.62, 1.925, 0.06, () => {
      pot(cream, 0.16, 0.2, coral);
      at(0, 0.19, 0, () => {
        for (let i = 0; i < 30; i++)
          at(
            0,
            0,
            0,
            () => leaf(pick([jade, fern, leafy, lime]), 0.22 + 0.2 * random(), 0.045, 0.2 + 1.1 * random()),
            i * 2.4,
            -0.2 - 0.8 * random(),
          );
      });
      for (let i = 0; i < 2; i++)
        for (let j = 0; j < 7; j++)
          at(
            0.13 + i * 0.09 + 0.03 * sin(j + i),
            0.16 - j * 0.1,
            0.26 + 0.015 * j,
            () => leaf(j % 2 ? fern : leafy, 0.11, 0.05, 0.8),
            j % 2 ? 0.8 : -0.8,
            -0.1,
          );
    });
  });
  finish("Green bookcase");

  // ---------------------------------------------------------------- dining table
  // The whole setting stays in the 2 x 2 solid block, so every seat is walkable.
  function chair(x, z, yaw) {
    at(
      x,
      0,
      z,
      () => {
        for (const s of both) {
          loft(
            cedar,
            s * 0.17,
            0,
            0.15,
            [
              [0, 0.024],
              [0.03, 0.034],
              [0.2, 0.028],
              [0.36, 0.038],
            ],
            8,
          );
          tube(
            cedar,
            0.029,
            [
              [s * 0.19, 0, -0.19],
              [s * 0.185, 0.4, -0.17],
              [s * 0.19, 0.68, -0.19],
              [s * 0.175, 0.87, -0.215],
            ],
            8,
            7,
          );
          rod(cedar, 0.015, [s * 0.17, 0.16, 0.15], [s * 0.185, 0.16, -0.18], 6);
        }
        slab(oak, 0, 0.385, 0, 0.46, 0.055, 0.43, 0.07);
        at(0, 0.44, 0.005, () => {
          puff(coral, 0, 0, 0, 0.42, 0.1, 0.38, 0.4, 18, 6);
          at(
            0,
            0.049,
            0,
            () => {
              for (let j = 0; j < 4; j++)
                round2(cream, 0.035 * sin(j * half), 0.035 * cos(j * half), 0.026, 0.026, 0.0036, 7);
            },
            0,
            -half,
          );
        });
        // Ladder back with a rose cut in the crest.
        sheet(10, 2, (u, v) => [
          (u - 0.5) * 0.42,
          0.74 + 0.15 * v + 0.05 * sin(PI * u) * (v ? 1 : 0.3),
          -0.2 - 0.02 * sin(PI * u) + 0.035,
          honey,
          0.9 + 0.15 * v,
        ]);
        sheet(
          10,
          2,
          (u, v) => [
            (u - 0.5) * 0.42,
            0.74 + 0.15 * v + 0.05 * sin(PI * u) * (v ? 1 : 0.3),
            -0.2 - 0.02 * sin(PI * u) - 0.02,
            oak,
            0.9,
          ],
          [0, 0, -1],
        );
        tube(
          maple,
          0.022,
          [
            [-0.2, 0.885, -0.21],
            [0, 0.945, -0.225],
            [0.2, 0.885, -0.21],
          ],
          8,
          6,
        );
        for (const y of [0.56, 0.66]) slab(oak, 0, y, -0.185, 0.36, 0.035, 0.03, 0.012);
        for (const s of [0, PI])
          at(
            0,
            0.83,
            -0.2,
            () => {
              for (let j = 0; j < 5; j++)
                round2(coral, 0.03 * sin((j * tau) / 5), 0.03 * cos((j * tau) / 5), 0.023, 0.023, 0.026, 7);
            },
            s,
          );
      },
      yaw,
    );
  }
  chair(2.8, 4.03, half);
  chair(2.8, 4.97, half);
  chair(4.21, 4.97, -half);
  at(3.5, 0, 4.5, () => {
    for (const s of both)
      for (const t of both)
        loft(
          cedar,
          s * 0.38,
          0,
          t * 0.7,
          [
            [0, 0.045],
            [0.04, 0.07],
            [0.1, 0.045],
            [0.3, 0.04],
            [0.44, 0.062],
            [0.5, 0.045],
            [0.62, 0.07],
          ],
          10,
        );
    slab(cedar, 0, 0.62, 0, 0.9, 0.12, 1.56, 0.05);
    slab(honey, 0, 0.72, 0, 1.06, 0.075, 1.76, 0.1);
    slab(maple, 0, 0.76, 0, 1.0, 0.016, 1.7, 0.08);
    // Buttercup cloth set square, embroidered hem falling at the short ends.
    const hem = [0, 0.033, 0.035, 0.068, 0.07, 0.1, 0.102],
      stops = [...hem, 0.25, 0.5, 0.75, ...hem.toReversed().map((t) => 1 - t)];
    const long = [
      ...hem.map((t) => t * 0.55),
      0.062,
      0.066,
      0.1,
      0.15,
      0.2,
      0.3,
      0.4,
      0.5,
      0.6,
      0.7,
      0.8,
      0.85,
      0.9,
      0.934,
      0.938,
      ...hem.toReversed().map((t) => 1 - t * 0.55),
    ];
    sheet(
      stops.length - 1,
      long.length - 1,
      (u, v, i, j) => {
        const x = (stops[i] - 0.5) * 1.0,
          k = (long[j] - 0.5) * 2.06,
          over = max(0, abs(k) - 0.9);
        const near = min(min(i, stops.length - 1 - i), min(j, long.length - 1 - j));
        const y = 0.7715 - over * 1.3 - (j === 0 || j === long.length - 1 ? 0.025 * abs(sin(i * 1.3)) : 0);
        return [
          x,
          y,
          sign(k) * min(abs(k), 0.9 + over * 0.12),
          near < 2 ? coral : near < 4 ? cream : near < 6 ? coral : 0xffe59a,
          1.0 - 0.3 * exp(-((x - 0.02) ** 2 + (k + 0.1) ** 2) * 26),
        ];
      },
      [0, 1, 0],
    );
    for (const s of both)
      for (const t of both)
        lay(s * 0.33, t * 0.68, 0.773, () => {
          for (let j = 0; j < 5; j++)
            round2(rose, 0.04 * sin((j * tau) / 5), 0.04 * cos((j * tau) / 5), 0.03, 0.03, 0, 8);
          round2(gold, 0, 0, 0.024, 0.024, 0.0018, 8);
          for (const k of both)
            cut(fern, 0, [
              [k * 0.05, 0],
              [k * 0.09, 0.03],
              [k * 0.13, 0.005],
              [k * 0.09, -0.02],
            ]);
        });
    const y = 0.772;
    // Teapot in the middle, three cups by three chairs, a fourth waiting.
    at(
      0.02,
      y,
      -0.1,
      () => {
        disc(cedar, 0, 0.012, 0, 0.17, 0.024, 18);
        loft(
          0x3f9d86,
          0,
          0.024,
          0,
          [
            [0, 0.09, 0.09, 0.8],
            [0.03, 0.135],
            [0.1, 0.16],
            [0.17, 0.135],
            [0.21, 0.08],
            [0.22, 0.06],
          ],
          18,
        );
        loft(
          cream,
          0,
          0.024,
          0,
          [
            [0.085, 0.1605],
            [0.1, 0.1625],
            [0.118, 0.16],
          ],
          18,
        );
        loft(
          0x57b89d,
          0,
          0.24,
          0,
          [
            [0, 0.082],
            [0.02, 0.075],
            [0.04, 0.03],
          ],
          14,
        );
        oval(gold, 0, 0.295, 0, 0.025, 0.025, 0.025, 8);
        tube(
          0x3f9d86,
          0.028,
          [
            [0.13, 0.1, 0],
            [0.21, 0.13, 0],
            [0.24, 0.22, 0],
            [0.28, 0.25, 0],
          ],
          8,
          7,
        );
        tube(
          0x3f9d86,
          0.018,
          [
            [-0.13, 0.19, 0],
            [-0.25, 0.2, 0],
            [-0.24, 0.08, 0],
            [-0.14, 0.07, 0],
          ],
          10,
          6,
        );
        for (let i = 0; i < 5; i++)
          round2(
            white,
            0.035 * sin((i * tau) / 5),
            0.115 + 0.035 * cos((i * tau) / 5),
            0.025,
            0.025,
            0.165,
            7,
          );
      },
      -0.5,
    );
    for (const [x, z, c, a] of [
      [-0.32, -0.42, rose, 2],
      [-0.32, 0.42, 0x4aa888, 2.6],
      [0.33, 0.42, 0x5f7fd0, -0.4],
      [0.32, -0.46, gold, 0.4],
    ])
      at(x, y, z, () => cup(c), a);
    // Pecha tart, one slice already gone.
    at(
      0.02,
      y,
      0.36,
      () => {
        disc(white, 0, 0.012, 0, 0.2, 0.02, 24);
        disc(0x7fcdb2, 0, 0.0225, 0, 0.18, 0.004, 24);
        disc(white, 0, 0.025, 0, 0.165, 0.004, 24);
        const n = 18,
          open = 15;
        for (let i = 0; i < open; i++) {
          const a = (i * tau) / n,
            b = ((i + 1) * tau) / n,
            m = (a + b) / 2;
          for (const [h0, h1, r, c] of [[0.03, 0.085, 0.155, 0xe59a4a]]) {
            const k = point(c, r * sin(a), h0, r * cos(a), sin(a), 0, cos(a), 0.85);
            point(c, r * sin(b), h0, r * cos(b), sin(b), 0, cos(b), 0.85);
            point(c, r * sin(b), h1, r * cos(b), sin(b), 0.4, cos(b));
            point(c, r * sin(a), h1, r * cos(a), sin(a), 0.4, cos(a));
            quad(k, k + 1, k + 2, k + 3);
          }
          const k = point(0xff9fb0, 0, 0.079, 0, 0, 1, 0);
          point(0xff8ba2, 0.15 * sin(a), 0.079, 0.15 * cos(a), 0, 1, 0);
          point(0xff8ba2, 0.15 * sin(b), 0.079, 0.15 * cos(b), 0, 1, 0);
          index.push(k, k + 1, k + 2);
          oval(0xf2b05e, 0.15 * sin(m), 0.088, 0.15 * cos(m), 0.024, 0.018, 0.024, 6);
          if (i % 3 === 1)
            oval(i % 2 ? 0xff6f8f : 0xffc4cf, 0.085 * sin(m), 0.09, 0.085 * cos(m), 0.032, 0.024, 0.032, 7);
        }
        for (const a of [0, (open * tau) / n]) {
          const k = point(0xffc978, 0, 0.03, 0, cos(a), 0, -sin(a));
          point(0xffc978, 0.15 * sin(a), 0.03, 0.15 * cos(a), cos(a), 0, -sin(a));
          point(0xff9fb0, 0.15 * sin(a), 0.079, 0.15 * cos(a), cos(a), 0, -sin(a));
          point(0xff9fb0, 0, 0.079, 0, cos(a), 0, -sin(a));
          quad(k, k + 1, k + 2, k + 3);
        }
      },
      0.7,
    );
    at(
      0.12,
      y,
      -0.66,
      () => {
        // letter from Petalburg
        slab(white, 0, 0.004, 0, 0.26, 0.008, 0.18, 0.006);
        flat(0, 0.009, 0, () => {
          for (let i = 0; i < 3; i++) stripe(0x8a90a8, -0.03, 0.04 - i * 0.035, 0, 0.15, 0.009);
          round2(red, 0.095, 0.055, 0.018, 0.018, 0.0018, 8);
        });
        slab(0xffd7a8, 0.12, 0.003, 0.1, 0.24, 0.006, 0.15, 0.006);
      },
      0.25,
    );
  });
  finish("Table laid for four");

  // ---------------------------------------------------------------- partition side
  // The walkable chair at (11, 3) stands tight against the partition.
  chair(11.79, 3, -half);
  // The miner's corner: hard hat, pick and jacket on pegs, boots beneath.
  at(
    divide - 0.13,
    0,
    4.4,
    () => {
      slab(oak, 0, 0.78, 0.03, 1.1, 0.1, 0.05, 0.02);
      for (const x of [-0.4, 0, 0.4]) {
        rod(brass, 0.017, [x, 0.78, 0.05], [x, 0.81, 0.15], 6);
        oval(gold, x, 0.812, 0.155, 0.026, 0.026, 0.02, 7);
      }
      at(
        -0.4,
        0.73,
        0.13,
        () => {
          // hat hung by its strap, crown out
          loft(
            gold,
            0,
            0,
            0,
            [
              [0, 0.17, 0.19, 0.85],
              [0.02, 0.175, 0.195],
              [0.03, 0.14, 0.155],
              [0.09, 0.125, 0.14],
              [0.135, 0.08, 0.09],
              [0.15, 0.02, 0.02],
            ],
            16,
          );
          tube(
            0xffe08a,
            0.016,
            [
              [0, 0.035, -0.14],
              [0, 0.13, -0.06],
              [0, 0.13, 0.06],
              [0, 0.035, 0.14],
            ],
            8,
            6,
          );
          at(0, 0.06, 0.14, () => {
            button(gunmetal, 0, 0, 0, 0.05, 0.04, 12);
            button(new T.Color(1.9, 1.6, 0.9), 0, 0, 0.02, 0.037, 0.015, 12);
          });
        },
        0,
        half * 0.72,
      );
      at(
        0.02,
        0.42,
        0.09,
        () => {
          rod(oak, 0.021, [0, -0.36, 0], [0, 0.33, 0], 7);
          tube(
            gunmetal,
            0.025,
            [
              [-0.2, 0.24, 0],
              [-0.1, 0.325, 0],
              [0, 0.345, 0],
              [0.1, 0.325, 0],
              [0.2, 0.24, 0],
            ],
            10,
            6,
          );
          slab(walnut, 0, 0.33, 0, 0.07, 0.08, 0.06, 0.015);
        },
        0,
        0,
        0.14,
      );
      at(0.4, 0.79, 0.07, () => {
        // canvas jacket: yoke, two sleeves, brass zip
        sheet(12, 6, (u, v) => {
          const t = 2 * u - 1;
          return [
            t * (0.115 + 0.05 * smooth(v, 0, 0.2)),
            0.02 - 0.05 * t * t * (1 - v) - 0.44 * v,
            0.035 + 0.055 * sqrt(1 - 0.8 * t * t) + 0.008 * sin(u * 19) * v,
            v > 0.95 ? navy : 0x4a7fb5,
            0.9 + 0.1 * sin(u * 19),
          ];
        });
        for (const s of both) {
          tube(
            0x4a7fb5,
            0.047,
            [
              [s * 0.11, -0.03, 0.04],
              [s * 0.185, -0.12, 0.045],
              [s * 0.215, -0.27, 0.05],
              [s * 0.205, -0.38, 0.06],
            ],
            8,
            8,
          );
          tube(
            navy,
            0.051,
            [
              [s * 0.207, -0.36, 0.058],
              [s * 0.204, -0.4, 0.062],
            ],
            2,
            8,
          );
          puff(0x5f95c9, s * 0.075, -0.3, 0.1, 0.1, 0.1, 0.02, 0.4, 12, 5);
          tube(
            cream,
            0.017,
            [
              [s * 0.02, 0.005, 0.075],
              [s * 0.07, -0.03, 0.1],
              [s * 0.03, -0.11, 0.104],
            ],
            6,
            6,
          );
        }
        stripe(gold, 0, -0.25, 0.1, 0.014, 0.34);
      });
      for (const x of [-0.13, 0.1])
        at(
          -0.27 + x,
          0,
          0.14,
          () => {
            slab(plum, 0, 0.02, 0.02, 0.13, 0.04, 0.27, 0.05);
            oval(0x9a5b3b, 0, 0.07, 0.07, 0.064, 0.055, 0.09, 8);
            loft(
              0x9a5b3b,
              0,
              0.05,
              -0.04,
              [
                [0, 0.062, 0.075],
                [0.2, 0.066, 0.078],
                [0.23, 0.072, 0.084],
                [0.25, 0.06, 0.07],
              ],
              10,
            );
            stripe(cream, 0, 0.11, 0.155, 0.06, 0.012);
          },
          x * 2,
        );
    },
    -half,
  );
  // Three garden pots along the rail, below the camera's line to either room.
  [
    [3.55, meadow, coral],
    [4.35, roses, cream],
    [5.02, meadow, 0x6fbf9c],
  ].forEach(([z, f, c], i) =>
    at(divide, crest(z) + 0.06, z, () => {
      pot(c, 0.11, 0.14, i === 1 ? rose : cream);
      at(0, 0.13, 0, () => posy(12, 0.3, 0.2, 0.3, f, 0.054));
    }),
  );
  finish("Miner's pegs and garden pots");

  // ---------------------------------------------------------------- Wally's room
  // Lime cabinet with his field guides; the plush came on the bus from Petalburg.
  at(13, 0, 0.84, () => {
    slab(pine, 0, 0.05, 0, 0.88, 0.1, 0.92, 0.04);
    slab(0x6fae3e, 0, 0.5, 0, 0.96, 0.84, 1.0, 0.06);
    panel(0x33563a, 0, 0.68, 0.492, 0.8, 0.38, 0.03, 0.03);
    books(-0.36, 0.51, 0.43, 0.42, 0.3, [0xe9604c, 0xffd166, 0x5f7fd0, white, 0x3f9b72], 0.16);
    at(0.22, 0.51, 0.45, () => at(0, 0, 0, acorn, 0, 0, 0, 0.085));
    slab(0xa7d556, 0, 0.5, 0.5, 0.86, 0.03, 0.07, 0.012);
    drawer(0, 0.27, 0.505, 0.82, 0.32, 0xb4de63, 0x3f7a35, 1);
    slab(0x7fc046, 0, 0.945, 0.01, 1.02, 0.07, 1.08, 0.06);
    slab(0xc6e975, 0, 0.984, 0.01, 0.94, 0.012, 1.0, 0.05);
    at(
      -0.04,
      0.99,
      0.1,
      () => {
        contact(0xc6e975, 0, 0.002, 0, 0.22, 0.2);
        // A cinnamon dormouse in a hand-stitched scarf.
        tube(
          cedar,
          0.013,
          [
            [-0.07, 0.065, -0.09],
            [-0.22, 0.026, -0.026],
            [-0.217, 0.024, 0.114],
            [-0.174, 0.03, 0.15],
          ],
          10,
        );
        puff(oak, 0, 0.147, 0, 0.272, 0.281, 0.253, 0.82, 14, 8);
        oval(maple, 0, 0.14, 0.081, 0.097, 0.115, 0.067);
        for (const d of both) {
          oval(cedar, d * 0.097, 0.05, 0.093, 0.065, 0.049, 0.085);
          oval(peach, d * 0.097, 0.051, 0.164, 0.035, 0.029, 0.017, 8);
          at(d * 0.119, 0.174, 0.057, () => oval(oak, 0, 0, 0, 0.046, 0.084, 0.049), 0, 0, -d * 0.51);
        }
        loft(
          jade,
          0,
          0.219,
          0,
          [
            [0, 0.139, 0.131],
            [0.025, 0.151, 0.142],
            [0.061, 0.126, 0.12],
          ],
          14,
        );
        at(
          0.084,
          0.205,
          0.136,
          () => puff(0x3aa89a, 0, -0.024, 0, 0.058, 0.137, 0.04, 0.5, 8, 4),
          0,
          0,
          0.37,
        );
        for (let i = 0; i < 3; i++)
          oval(cream, 0.094 + i * 0.006, 0.161 + i * 0.014, 0.156, 0.015, 0.004, 0.006, 6);
        at(
          0,
          0.35,
          0.01,
          () => {
            for (const d of both) {
              oval(cedar, d * 0.125, 0.105, -0.028, 0.081, 0.088, 0.047);
              oval(peach, d * 0.125, 0.105, 0.006, 0.056, 0.062, 0.028);
            }
            puff(honey, 0, 0, 0, 0.341, 0.271, 0.272, 0.86, 16, 9);
            for (const d of both) {
              oval(cream, d * 0.033, -0.036, 0.112, 0.056, 0.048, 0.044);
              oval(ink, d * 0.075, 0.024, 0.12, 0.019, 0.023, 0.014);
              oval(white, d * 0.075 - 0.005, 0.032, 0.133, 0.006, 0.007, 0.005, 6);
              oval(coral, d * 0.114, -0.012, 0.098, 0.022, 0.011, 0.01, 7);
            }
            oval(plum, 0, -0.014, 0.156, 0.023, 0.016, 0.013);
          },
          0.1,
          -0.23,
        );
      },
      0.22,
      -0.26,
    );
  });
  // Route card above: home, bus road, valley.
  frameUp(
    12.98,
    1.98,
    0.1,
    0.74,
    0.56,
    0x8fa2de,
    () => {
      field(0x8fd6ec, 0, 0, 0.7, 0.52);
      cut(0xb8dd78, 0.001, [
        [-0.33, -0.2],
        [-0.32, 0.1],
        [-0.18, 0.2],
        [0.05, 0.17],
        [0.2, 0.23],
        [0.32, 0.15],
        [0.31, -0.05],
        [0.14, -0.12],
        [0.02, -0.22],
        [-0.2, -0.24],
      ]);
      cut(0xdba36c, 0.0015, [
        [-0.06, 0.03],
        [0.02, 0.13],
        [0.14, 0.12],
        [0.2, 0.05],
        [0.08, 0.0],
      ]);
      const way = [
        [-0.24, -0.11],
        [-0.17, -0.04],
        [-0.12, 0.02],
        [-0.05, -0.02],
        [0.0, -0.07],
        [0.08, -0.08],
        [0.16, -0.03],
      ];
      way.forEach(([x, y]) => round2(white, x, y, 0.014, 0.014, 0.003, 8));
      at(-0.25, -0.12, 0.004, () => {
        field(coral, 0, 0.02, 0.06, 0.05);
        cut(wine, 0.001, [
          [-0.045, 0.042],
          [0, 0.085],
          [0.045, 0.042],
        ]);
      });
      at(0.22, 0.02, 0.004, () => {
        field(cream, 0, 0, 0.06, 0.05);
        cut(jade, 0.001, [
          [-0.045, 0.022],
          [0, 0.065],
          [0.045, 0.022],
        ]);
        star(gold, 0.06, 0.07, 0.002, 0.035);
      });
    },
    -0.06,
  );
  // Desk under the window: letter paper, a glass of water, his travelling case.
  at(15.02, 0, 0.84, () => {
    for (const s of both) {
      slab(0xe6ecdc, s * 0.98, 0.33, 0, 0.5, 0.66, 0.94, 0.05);
      for (let i = 0; i < 2; i++)
        drawer(s * 0.98, 0.2 + i * 0.27, 0.475, 0.44, 0.245, i ? 0x8fb3ea : 0xf8faee, iris);
    }
    slab(0xd6e0d2, 0, 0.5, -0.34, 1.5, 0.34, 0.06, 0.02);
    worktop(0, 0.73, 0.02, 2.56, 1.06, maple, white);
    at(
      -0.34,
      0.75,
      0.14,
      () => {
        slab(0x3e8f76, 0, 0.006, 0, 0.62, 0.01, 0.44, 0.03);
        for (const [x, z, a, c] of [
          [-0.08, 0.02, 0.08, white],
          [0.1, 0.0, -0.1, cream],
        ])
          at(
            x,
            0.012 + (x > 0 ? 0.006 : 0),
            z,
            () => {
              slab(c, 0, 0.003, 0, 0.24, 0.006, 0.31, 0.005);
              flat(0, 0.0065, 0, () => {
                for (let i = 0; i < 6; i++)
                  stripe(
                    0x7f8bb5,
                    -0.01 - (i === 5 ? 0.03 : 0),
                    0.1 - i * 0.035,
                    0,
                    i === 5 ? 0.1 : 0.17,
                    0.008,
                  );
              });
            },
            a,
          );
        rod(coral, 0.011, [0.24, 0.03, -0.1], [0.18, 0.03, 0.13], 6);
      },
      0.06,
    );
    at(0.2, 0.745, -0.06, () => {
      loft(
        mist,
        0,
        0,
        0,
        [
          [0, 0.045, 0.045, 0.9],
          [0.01, 0.055],
          [0.15, 0.062],
          [0.155, 0.055],
        ],
        12,
      );
      disc(0x7fd3ee, 0, 0.11, 0, 0.056, 0.07, 12);
      disc(white, 0, 0.152, 0, 0.05, 0.004, 12);
    });
    at(0.38, 0.745, 0.1, () => {
      loft(
        0xc98244,
        0,
        0,
        0,
        [
          [0, 0.05, 0.05, 0.8],
          [0.01, 0.06],
          [0.12, 0.06],
          [0.15, 0.035],
          [0.18, 0.032],
        ],
        12,
      );
      loft(
        white,
        0,
        0,
        0,
        [
          [0.035, 0.0615],
          [0.1, 0.0615],
        ],
        12,
      );
      disc(white, 0, 0.195, 0, 0.04, 0.035, 10);
      round2(jade, 0, 0.067, 0.02, 0.02, 0.063, 8);
    });
    at(
      0.88,
      0.745,
      -0.08,
      () => {
        // leather case with a cap on it
        slab(0xb05c38, 0, 0.16, 0, 0.66, 0.3, 0.42, 0.07);
        slab(cream, 0, 0.16, 0, 0.665, 0.018, 0.425, 0.07);
        for (const s of both) {
          slab(plum, s * 0.2, 0.16, 0, 0.055, 0.31, 0.432, 0.02);
          at(s * 0.2, 0.2, 0.218, () => slab(gold, 0, 0, 0, 0.075, 0.055, 0.02, 0.01));
        }
        tube(
          plum,
          0.02,
          [
            [-0.09, 0.15, 0.215],
            [-0.07, 0.08, 0.27],
            [0.07, 0.08, 0.27],
            [0.09, 0.15, 0.215],
          ],
          8,
          6,
        );
        at(0, 0.245, 0.2165, () => {
          round2(sky, 0, 0, 0.038);
          round2(white, 0, 0, 0.022, 0.022, 0.001);
        });
        at(
          -0.05,
          0.31,
          0,
          () => {
            // white knit cap, green band
            loft(
              jade,
              0,
              0,
              0,
              [
                [0, 0.165, 0.15],
                [0.02, 0.175, 0.16],
                [0.05, 0.17, 0.155],
              ],
              16,
            );
            loft(
              white,
              0,
              0.045,
              0,
              [
                [0, 0.168, 0.153],
                [0.06, 0.16, 0.145],
                [0.115, 0.11, 0.1],
                [0.135, 0.03, 0.03],
              ],
              16,
            );
            oval(jade, 0, 0.19, 0, 0.038, 0.038, 0.038, 8);
          },
          0.4,
          0,
          0.08,
        );
      },
      -0.16,
    );
    at(-0.98, 0.745, -0.08, () => {
      // reading lamp
      loft(
        0x3e8f76,
        0,
        0,
        0,
        [
          [0, 0.12],
          [0.025, 0.125],
          [0.045, 0.04],
        ],
        14,
      );
      tube(
        brass,
        0.017,
        [
          [0, 0.03, 0],
          [-0.05, 0.28, -0.05],
          [0.06, 0.46, 0.02],
        ],
        8,
        6,
      );
      at(
        0.09,
        0.46,
        0.05,
        () => {
          loft(
            0x3e8f76,
            0,
            0,
            0,
            [
              [-0.08, 0.15, 0.15, 0.9],
              [-0.07, 0.152],
              [0.05, 0.07],
              [0.08, 0.035],
            ],
            16,
          );
          disc(new T.Color(1.9, 1.6, 0.95), 0, -0.084, 0, 0.125, 0.012, 14);
        },
        0.2,
        -0.12,
        -0.25,
      );
    });
  });
  // White iron cot, short enough that the open tile at its head stays clear.
  at(15, 0, 3.02, () => {
    const w = 1.12,
      l = 1.2;
    for (const s of both)
      for (const t of both) {
        const h = t < 0 ? 0.92 : 0.58;
        loft(
          white,
          s * w * 0.5,
          0,
          t * l * 0.49,
          [
            [0, 0.045],
            [0.04, 0.06],
            [0.08, 0.038],
            [h - 0.04, 0.036],
            [h, 0.05],
          ],
          10,
        );
        oval(gold, s * w * 0.5, h + 0.045, t * l * 0.49, 0.055, 0.055, 0.055, 9);
      }
    for (const [t, h] of [
      [-1, 0.92],
      [1, 0.58],
    ]) {
      tube(
        white,
        0.028,
        [
          [-w * 0.5, h - 0.07, t * l * 0.49],
          [-w * 0.25, h + 0.06, t * l * 0.49],
          [0, h + 0.1, t * l * 0.49],
          [w * 0.25, h + 0.06, t * l * 0.49],
          [w * 0.5, h - 0.07, t * l * 0.49],
        ],
        12,
        7,
      );
      for (let i = -3; i <= 3; i++)
        rod(
          mist,
          0.017,
          [i * 0.14, 0.26, t * l * 0.49],
          [i * 0.14, h + 0.07 - 0.015 * i * i, t * l * 0.49],
          6,
        );
      at(0, h - 0.02, t * l * 0.49, () => {
        button(gold, 0, 0, 0, 0.075, 0.05, 14);
        at(0, 0, 0.027, () => star(white, 0, 0, 0, 0.05));
      });
    }
    slab(0x8fa2de, 0, 0.25, 0, w - 0.06, 0.12, l - 0.1, 0.05);
    slab(white, 0, 0.37, 0, w - 0.05, 0.18, l - 0.1, 0.09);
    at(
      0,
      0.5,
      -0.38,
      () => {
        puff(white, 0, 0, 0, 0.84, 0.19, 0.38, 0.5, 22, 9);
        tube(
          0x8fb3ea,
          0.009,
          Array.from({ length: 17 }, (_, k) => {
            const a = (k * tau) / 16,
              q = (v) => sign(v) * abs(v) ** 0.5;
            return [0.422 * q(sin(a)), 0, 0.192 * q(cos(a))];
          }),
          36,
          4,
        );
      },
      0,
      0.2,
    );
    // Patchwork: each square a scrap from Wanda's sewing basket.
    const patch = [0x3fa27f, 0xfff0c9, 0x6f8fdc, 0xffc861, 0x9ad8b8, 0xf28b78, 0xc6d8fa];
    const quilt = (u, v) => {
      const t = 2 * u - 1,
        side = max(0, abs(t) - 0.8) / 0.2,
        front = max(0, v - 0.85) / 0.15;
      return [
        t * (w / 2 - 0.005) + sign(t) * 0.03 * side,
        0.53 - 0.23 * max(side, front) ** 2 + 0.03 * sin(PI * min(1, v * 1.1)),
        -0.2 + v * (l * 0.5 + 0.2 - 0.025) + 0.012 * front,
      ];
    };
    const nx = 7,
      nz = 5,
      sub = 4;
    for (let a = 0; a < nx; a++)
      for (let b = 0; b < nz; b++) {
        const c = b === 0 ? white : patch[(a * 3 + b * 2) % 7];
        sheet(
          sub,
          sub,
          (u, v, i, j) => {
            const [x, y, z] = quilt((a + u) / nx, (b + v) / nz),
              e = i % sub === 0 || j % sub === 0;
            return [x, y + (e ? 0 : 0.016), z, c, e ? 0.78 : 1.05];
          },
          [0, 1, 0.15],
        );
        if (b && (a + b) % 2 === 0) {
          const [x, y, z] = quilt((a + 0.5) / nx, (b + 0.5) / nz);
          if (a > 0 && a < nx - 1 && b < nz - 1)
            at(x, y + 0.021, z, () => star(c === 0xfff0c9 ? coral : white, 0, 0, 0, 0.042), 0, -half);
        }
      }
  });
  // Seat on the last chair tile: a flat reading cushion and an open guide.
  slab(0x246b5a, 16.02, 0.012, 5, 0.72, 0.024, 0.72, 0.16);
  slab(0x3fa27f, 16.02, 0.03, 5, 0.68, 0.022, 0.68, 0.15);
  lay(16.02, 5, 0.0418, () => {
    for (let i = 0; i < 8; i++)
      at(
        0,
        0,
        0,
        () =>
          cut(i % 2 ? 0xc6e975 : cream, 0, [
            [0, 0.05],
            [0.045, 0.13],
            [0, 0.23],
            [-0.045, 0.13],
          ]),
        0,
        0,
        (i * PI) / 4,
      );
    round2(gold, 0, 0, 0.045, 0.045, 0.0018, 12);
  });
  finish("Wally's room: cot, case and letters home");

  // ---------------------------------------------------------------- planting
  // Both corner trees keep their original solid tiles.
  for (const s of both)
    at(s < 0 ? -0.02 : 16.02, 0, 7.02, () => {
      loft(
        0xe9eee0,
        0,
        0,
        0,
        [
          [0, 0.23, 0.23, 0.75],
          [0.03, 0.26],
          [0.27, 0.3],
          [0.29, 0.34],
          [0.36, 0.345],
          [0.375, 0.31],
        ],
        20,
      );
      loft(
        s < 0 ? coral : iris,
        0,
        0,
        0,
        [
          [0.1, 0.2745],
          [0.11, 0.278],
          [0.18, 0.289],
          [0.19, 0.29],
        ],
        20,
      );
      disc(plum, 0, 0.36, 0, 0.3, 0.02, 18);
      rod(cedar, 0.035, [0, 0.34, 0], [0, 0.5, 0], 8);
      oval(0x1f6b4c, 0, 0.66, 0, 0.23, 0.2, 0.23, 12);
      for (let i = 0; i < 190; i++) {
        // phyllotaxis over the clipped ball
        const y = 1 - (1.75 * (i + 0.5)) / 190,
          r = sqrt(1 - y * y),
          a = i * 2.39996;
        at(
          0.22 * r * sin(a),
          0.66 + 0.19 * y,
          0.22 * r * cos(a),
          () =>
            leaf(
              [0x2c8152, 0x47984a, 0x7dbb42, 0x37905a, 0xa6cf4c][(i * 7) % 5],
              0.105 + 0.035 * random(),
              0.045,
              0.5,
            ),
          a,
          -0.95 * y - 0.15,
        );
      }
      for (let i = 0; i < 16; i++) {
        const y = 0.94 - i * 0.085,
          r = sqrt(1 - y * y),
          a = i * 2.4 + 0.5;
        const f = s < 0 ? bloom : daisy;
        f(
          0.305 * r * sin(a),
          0.67 + 0.275 * y,
          0.305 * r * cos(a),
          0.056,
          s < 0 ? [rose, blush, red][i % 3] : [white, gold][i % 2],
          r * sin(a),
          -0.9 * y - 0.1,
        );
      }
    });
  // Climbing roses trained through both side rails.
  for (const s of both) {
    const x = middle + s * (width / 2 + 0.07);
    for (const [z0, z1] of [
      [2.85, 4.8],
      [5.25, 7.2],
    ]) {
      const n = 15,
        y = (t) => 0.62 + 0.055 * sin(t * 13 + s);
      tube(
        0x5d7a3a,
        0.017,
        Array.from({ length: 9 }, (_, i) => [x + 0.07 * sin(i * 1.7), y(i / 8), z0 + ((z1 - z0) * i) / 8]),
        24,
        5,
      );
      for (let i = 0; i < n * 5; i++) {
        const t = i / (n * 5),
          a = i * 2.4;
        at(
          x + 0.07 * sin(t * 14),
          y(t),
          z0 + (z1 - z0) * t,
          () => leaf(pick([jade, fern, leafy, 0x37835a]), 0.12 + 0.05 * random(), 0.05, 0.45),
          a,
          -0.7 * random(),
        );
      }
      for (let i = 0; i < 12; i++) {
        const t = (i + 0.5) / 12;
        bloom(
          x + 0.09 * sin(i * 2.1),
          y(t) + 0.09,
          z0 + (z1 - z0) * t,
          0.058 + 0.02 * random(),
          [rose, blush, 0xffd0b8, red][(i * 3) % 4],
          0.5 * sin(i),
          -1.0,
        );
      }
    }
  }
  finish("Corner trees and climbing roses");
}
