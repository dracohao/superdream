// The Hall of Fame. Champion and Wallace enter on x = 7 and x = 6, pause on
// the medallion at z = 10, then stop side by side at z = 5 before the
// induction machine. Everything south of the machine stays flat and open.
export const name = "Hall of Fame";
export const indoor = true;
// Wallace walks the player in.
export const actors = { 1: 8 };

export default function hallOfFame({ T, root, map, random }) {
  const { PI, sin, cos, abs, min, max, hypot, atan2, sqrt, floor, round, exp } = Math;
  const half = PI / 2,
    tau = 2 * PI,
    sides = [-1, 1];
  const mid = (map.width - 1) / 2;
  const mix = (a, b, f) => new T.Color(a).lerp(new T.Color(b), f);
  const clamp = T.MathUtils.clamp,
    ease = T.MathUtils.smoothstep;
  const spread = (n, f) => Array.from({ length: n }, (_, i) => f(i, n > 1 ? i / (n - 1) : 0));

  const night = 0x1b1c49,
    indigo = 0x37307f,
    violet = 0x574aa8,
    iris = 0x8477d2;
  const ivory = 0xffefcb,
    stone = 0xf0d6a8,
    sand = 0xd3a877,
    umber = 0x7b4a3f;
  const brass = 0xf6a72c,
    gold = 0xffcf5a,
    bronze = 0xa85c25;
  const wine = 0x8c1735,
    crimson = 0xd42a3b,
    coral = 0xff6a4d;
  const pine = 0x14504c,
    jade = 0x178a72,
    leafy = 0x58ad3b,
    lime = 0xb6da52;
  const aqua = 0x2cc7d3,
    slate = 0x1d2f4c;
  // Lamps are painted above 1 and take no part in the baked light.
  const lamp = (r, g, b) => Object.assign(new T.Color(r, g, b), { lamp: true });
  const ice = lamp(0.42, 1.62, 1.9),
    frost = lamp(1.7, 2.35, 2.4),
    deep = lamp(0.03, 0.46, 0.82);
  const flame = lamp(2.4, 1.72, 0.72),
    ember = lamp(2.1, 0.72, 0.2),
    mint = lamp(0.62, 2.0, 1.35);
  const metals = new Set([brass, gold, bronze]);

  // Baked light. Morning sun comes through three clerestory windows in the
  // open east wall, along the renderer's own key. The tallest window falls
  // on the relief and the machine. The archives spill a little cyan.
  const windows = [
    { z: 4.75, w: 1.62, low: 3.1, high: 8.9, bars: 3 },
    { z: 10.1, w: 1.02, low: 3.7, high: 7.9, bars: 2 },
    { z: 14.5, w: 1.02, low: 3.7, high: 7.9, bars: 2 },
  ];
  const spills = [];
  let pool = 0; // Floors read the windows more strongly than sculpture.
  function sunbeam(x, y, z, soft = false) {
    const run = 14.6 - x,
      h = y + run / 1.62,
      w = z + run * 0.2654;
    let k = 0;
    for (const q of windows) {
      const u = (w - q.z) / q.w,
        v = (h - q.low) / (q.high - q.low);
      // Rounded heads, and slim mullions between the lights.
      const head = q.high - 0.55 * q.w * (1 - sqrt(max(0, 1 - min(1, u * u))));
      // Diffuse the painted edges without changing where the dust is sampled.
      const pane = soft
        ? ease(1 - abs(u), -0.23, 0.36) * ease(v, -0.08, 0.1) * ease(head - h, -0.34, 0.46)
        : ease(1 - abs(u), 0, 0.1) * ease(v, 0, 0.035) * ease(head - h, 0, 0.25);
      const bar = abs((((u * 0.5 + 0.5) * q.bars) % 1) - 0.5);
      k = max(k, pane * (1 - (soft ? 0.24 * ease(bar, 0.33, 0.5) : 0.5 * ease(bar, 0.455, 0.485))));
    }
    return k;
  }

  const material = new T.MeshStandardMaterial({ vertexColors: true });
  const frame = new T.Matrix4(),
    turnN = new T.Matrix3();
  const p = new T.Vector3(),
    n = new T.Vector3(),
    color = new T.Color();
  let position = [],
    normal = [],
    rgb = [],
    index = [];
  function at(x, y, z, draw, { yaw = 0, pitch = 0, roll = 0, scale = 1 } = {}) {
    const parent = frame.clone();
    const local = new T.Matrix4().makeRotationFromEuler(new T.Euler(pitch, yaw, roll, "YXZ"));
    const s = Array.isArray(scale) ? scale : [scale, scale, scale];
    local.scale(new T.Vector3(...s)).setPosition(x, y, z);
    frame.multiply(local);
    turnN.getNormalMatrix(frame);
    draw();
    frame.copy(parent);
    turnN.getNormalMatrix(frame);
  }
  const flat = (x, y, z, draw, o = {}) => at(x, y, z, draw, { pitch: -half, ...o });
  function vertex(x, y, z, c, light = 1, nx = 0, ny = 0, nz = 1) {
    const id = position.length / 3;
    p.set(x, y, z).applyMatrix4(frame).toArray(position, position.length);
    n.set(nx, ny, nz).applyMatrix3(turnN).normalize().toArray(normal, normal.length);
    color.set(c);
    if (c.lamp) {
      rgb.push(color.r * light, color.g * light, color.b * light);
      return id;
    }
    if (metals.has(c)) {
      // A soft studio reflection keeps turned brass from reading as paint.
      const sky = 0.5 + 0.5 * n.y,
        band = max(0, 0.52 * n.x + 0.7 * n.y + 0.48 * n.z) ** 14;
      const dusk = max(0, 1 - abs(n.y + 0.28) * 3.1);
      const k = light * (0.6 + 0.5 * sky - 0.27 * dusk);
      color.setRGB(
        color.r * k + 0.62 * band,
        color.g * k * (0.93 + 0.1 * sky) + 0.5 * band,
        color.b * k + 0.27 * band,
      );
    } else color.multiplyScalar(light * (0.94 + 0.08 * n.y));
    const b = sunbeam(p.x, p.y, p.z, true);
    let r = color.r * (0.74 - 0.1 * pool + (0.42 + 0.34 * pool) * b),
      g = color.g * (0.77 - 0.1 * pool + (0.34 + 0.3 * pool) * b),
      v = color.b * (0.93 - 0.15 * pool + (0.09 + 0.16 * pool) * b);
    for (const s of spills) {
      const dx = p.x - s.x,
        dy = p.y - s.y,
        dz = p.z - s.z,
        d = dx * dx + dy * dy * 0.6 + dz * dz;
      if (d > s.r * 7) continue;
      const k = s.k * exp(-d / s.r);
      r += s.c[0] * k;
      g += s.c[1] * k;
      v += s.c[2] * k;
    }
    rgb.push(r, g, v);
    return id;
  }
  const quad = (a, b, c, d) => index.push(a, b, c, a, c, d);
  function finish(label, kind = 0) {
    const g = new T.BufferGeometry();
    for (const [key, array] of [
      ["position", position],
      ["color", rgb],
      ["normal", normal],
    ])
      g.setAttribute(key, new T.Float32BufferAttribute(array, 3));
    g.setIndex(index);
    const m = new T.Mesh(g, material);
    m.name = label;
    m.castShadow = m.receiveShadow = true;
    if (kind) m.userData.fieldMaterial = kind;
    root.add(m);
    position = [];
    normal = [];
    rgb = [];
    index = [];
  }

  // Rounded in the drawing plane, bevelled front and back.
  function panel(c, x, y, z, w, h, d, radius = 0.05, bevel = 0.03, face = c) {
    const r = min(radius, 0.49 * w, 0.49 * h),
      b = min(bevel, r * 0.8, d * 0.45);
    const steps = r > 0.2 ? 7 : r > 0.07 ? 4 : 2,
      count = 4 * (steps + 1);
    const rows = [
      [-d / 2, b, 0],
      [b - d / 2, 0, 0],
      [d / 2 - b, 0, 0],
      [d / 2 - b * 0.3, b * 0.3, 1],
      [d / 2, b, 2],
    ];
    const base = position.length / 3;
    for (const [level, inset, tip] of rows)
      for (let i = 0; i < count; i++) {
        const corner = floor(i / (steps + 1)),
          a = half * (corner + (i % (steps + 1)) / steps);
        const u = cos(a),
          v = sin(a),
          q = r - inset,
          s = tip === 1 ? 0.7 : tip ? 0.12 : 1;
        vertex(
          x + (corner % 3 ? -1 : 1) * (w / 2 - r) + u * q,
          y + (corner < 2 ? 1 : -1) * (h / 2 - r) + v * q,
          z + level,
          c,
          tip ? 1.06 : 0.9,
          u * s,
          v * s,
          tip === 1 ? 0.7 : tip ? 1 : 0,
        );
      }
    for (let j = 1; j < rows.length; j++)
      for (let i = 0; i < count; i++) {
        const k = base + j * count + i,
          l = i === count - 1 ? k - i : k + 1;
        quad(k - count, l - count, l, k);
      }
    const q = position.length / 3;
    for (let i = 0; i < count; i++) {
      const k = 3 * (base + 4 * count + i);
      position.push(position[k], position[k + 1], position[k + 2]);
      n.set(0, 0, 1).applyMatrix3(turnN).normalize().toArray(normal, normal.length);
      rgb.push(rgb[k], rgb[k + 1], rgb[k + 2]);
    }
    if (face !== c) {
      position.length = normal.length = rgb.length = q * 3;
      for (let i = 0; i < count; i++) {
        const corner = floor(i / (steps + 1)),
          a = half * (corner + (i % (steps + 1)) / steps);
        vertex(
          x + (corner % 3 ? -1 : 1) * (w / 2 - r) + cos(a) * (r - b),
          y + (corner < 2 ? 1 : -1) * (h / 2 - r) + sin(a) * (r - b),
          z + d / 2,
          face,
        );
      }
    }
    for (let i = 1; i < count - 1; i++) index.push(q, q + i, q + i + 1);
  }
  // Same, lying on the floor. y is the underside.
  const slab = (c, x, y, z, w, h, d, r, b, face) =>
    flat(x, y + h / 2, z, () => panel(c, 0, 0, 0, w, d, h, r, b, face));
  // Turned work: [radius, height, colour, light]. Creases sharper than
  // forty degrees stay crisp. Sweep limits the arc, from +x towards -z.
  function turn(c, x, y, z, profile, count = 24, start = 0, sweep = tau, lobes = 0, depth = 0) {
    const nor = profile.slice(1).map(([r, h], i) => {
      const u = h - profile[i][1],
        v = profile[i][0] - r,
        l = hypot(u, v) || 1;
      return [u / l, v / l];
    });
    for (let j = 1; j < profile.length; j++) {
      const ends = [j - 1, j].map((k) => {
        const other = nor[k === j ? j : j - 2],
          me = nor[j - 1];
        return other && other[0] * me[0] + other[1] * me[1] > 0.76
          ? [me[0] + other[0], me[1] + other[1]]
          : me;
      });
      const base = position.length / 3;
      for (let e = 0; e < 2; e++) {
        const [r, h, tint = c, light = 1] = profile[j - 1 + e];
        for (let i = 0; i <= count; i++) {
          const a = start + (sweep * i) / count,
            u = cos(a),
            v = -sin(a);
          const f = lobes ? 1 - depth * abs(sin((a * lobes) / 2)) ** 0.7 : 1;
          vertex(
            x + u * r * f,
            y + h,
            z + v * r * f,
            tint,
            light * (lobes ? 0.72 + (0.28 * (f - 1 + depth)) / depth : 1),
            u * ends[e][0],
            ends[e][1],
            v * ends[e][0],
          );
        }
      }
      for (let i = 0; i < count; i++)
        quad(base + i, base + i + 1, base + count + 2 + i, base + count + 1 + i);
    }
  }
  function oval(c, x, y, z, a, b = a, d = a, count = 10) {
    const rows = max(4, round(count * 0.55));
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= count; i++) {
        const t = (PI * j) / rows,
          v = -cos(t),
          u = sin((tau * i) / count) * sin(t),
          w = cos((tau * i) / count) * sin(t);
        const k = vertex(x + a * u, y + b * v, z + d * w, c, 0.9 + 0.16 * v, u / a, v / b, w / d);
        if (i && j) quad(k - count - 2, k - count - 1, k, k - 1);
      }
  }
  function tube(c, radius, path, steps = 20, count = 8, tint) {
    const here = new T.Vector3(),
      next = new T.Vector3(),
      up = new T.Vector3(0.13, 0.21, 1).normalize();
    const a = new T.Vector3(),
      b = new T.Vector3();
    for (let i = 0; i <= steps; i++) {
      const t = i / steps,
        r = typeof radius === "function" ? radius(t) : radius;
      here.set(...path(t));
      next
        .set(...path(min(1, t + 0.01)))
        .sub(new T.Vector3(...path(max(0, t - 0.01))))
        .normalize();
      b.crossVectors(next, up).normalize();
      a.crossVectors(b, next);
      up.copy(a);
      for (let j = 0; j <= count; j++) {
        const q = (tau * j) / count,
          u = cos(q),
          v = sin(q);
        const nx = a.x * u + b.x * v,
          ny = a.y * u + b.y * v,
          nz = a.z * u + b.z * v;
        const k = vertex(
          here.x + nx * r,
          here.y + ny * r,
          here.z + nz * r,
          tint ? tint(t, u, v) : c,
          1,
          nx,
          ny,
          nz,
        );
        if (i && j) quad(k - count - 2, k - count - 1, k, k - 1);
      }
    }
  }
  const hoop = (c, x, y, z, r, w, count = 48, from = 0, to = tau) =>
    tube(
      c,
      w,
      (t) => [x + r * cos(from + t * (to - from)), y + r * sin(from + t * (to - from)), z],
      count,
      8,
    );
  // Flat ring or disc in the drawing plane.
  function ring(
    c,
    x,
    y,
    z,
    r,
    R,
    from = 0,
    to = tau,
    count = 48,
    light = 1,
    bands = max(1, round((R - r) / 0.3)),
  ) {
    for (let j = 0; j <= bands; j++)
      for (let i = 0; i <= count; i++) {
        const a = from + ((to - from) * i) / count,
          q = r + ((R - r) * j) / bands;
        const k = vertex(x + q * cos(a), y + q * sin(a), z, c, light);
        if (i && j) quad(k - count - 2, k - 1, k, k - count - 1);
      }
  }
  function line(c, z, width, ...points) {
    for (let i = 1; i < points.length; i++) {
      const [x, y] = points[i - 1],
        [u, v] = points[i],
        l = hypot(u - x, v - y) || 1;
      const dx = (((v - y) / l) * width) / 2,
        dy = (((u - x) / l) * width) / 2;
      quad(
        vertex(x + dx, y - dy, z, c),
        vertex(u + dx, v - dy, z, c),
        vertex(u - dx, v + dy, z, c),
        vertex(x - dx, y + dy, z, c),
      );
    }
  }
  // Chiselled cut-out. The rim rolls over by `bevel` between z and z + d.
  function carve(c, points, z, d, bevel = 0.02, face = c) {
    let path = points.map(([x, y]) => new T.Vector2(x, y));
    if (T.ShapeUtils.isClockWise(path)) path.reverse();
    const count = path.length;
    const out = path.map((q, i) => {
      const a = path[(i + count - 1) % count],
        b = path[(i + 1) % count];
      const e = new T.Vector2(q.y - a.y, a.x - q.x).normalize(),
        f = new T.Vector2(b.y - q.y, q.x - b.x).normalize();
      const s = e.clone().add(f);
      return s.multiplyScalar(1 / max(0.45, s.lengthSq() / 2));
    });
    for (let i = 0; i < count; i++) {
      const l = (i + 1) % count,
        a = path[i],
        b = path[l],
        w = hypot(b.x - a.x, b.y - a.y) || 1;
      const nx = (b.y - a.y) / w,
        ny = (a.x - b.x) / w,
        e = bevel * 0.5;
      quad(
        vertex(a.x, a.y, z, c, 0.66, nx, ny, 0),
        vertex(b.x, b.y, z, c, 0.66, nx, ny, 0),
        vertex(b.x, b.y, z + d - bevel, c, 0.9, nx, ny, 0),
        vertex(a.x, a.y, z + d - bevel, c, 0.9, nx, ny, 0),
      );
      quad(
        vertex(a.x, a.y, z + d - bevel, c, 1.06, nx, ny, 0.9),
        vertex(b.x, b.y, z + d - bevel, c, 1.06, nx, ny, 0.9),
        vertex(b.x - out[l].x * e, b.y - out[l].y * e, z + d, c, 1.12, nx * 0.5, ny * 0.5, 1),
        vertex(a.x - out[i].x * e, a.y - out[i].y * e, z + d, c, 1.12, nx * 0.5, ny * 0.5, 1),
      );
    }
    const inner = path.map(
      (q, i) => new T.Vector2(q.x - out[i].x * bevel * 0.5, q.y - out[i].y * bevel * 0.5),
    );
    const base = position.length / 3;
    for (const q of inner) vertex(q.x, q.y, z + d, face);
    for (const [a, b, e] of T.ShapeUtils.triangulateShape(inner, []))
      index.push(base + a, base + b, base + e);
  }
  // Faceted star with alternate light and dark planes.
  function star(c, x, y, z, R, r, points = 4, lift = 0.02, dark = c, spin = 0) {
    for (let i = 0; i < points * 2; i++) {
      const a = half + spin + (PI * i) / points,
        b = a + PI / points,
        u = i % 2 ? r : R,
        v = i % 2 ? R : r;
      const tint = i % 2 ? c : dark,
        q = (a + b) / 2;
      index.push(
        vertex(x, y, z + lift, tint, 1.08, cos(q) * 0.5, sin(q) * 0.5, 1),
        vertex(x + u * cos(a), y + u * sin(a), z, tint, i % 2 ? 1.05 : 0.86, cos(q) * 0.5, sin(q) * 0.5, 1),
        vertex(x + v * cos(b), y + v * sin(b), z, tint, i % 2 ? 1.05 : 0.86, cos(q) * 0.5, sin(q) * 0.5, 1),
      );
    }
  }
  // A folded leaf that lies in the drawing plane, pointing along `a`.
  function leaf(c, x, y, z, a, length, width, lift = 0.02, tip = c) {
    const u = cos(a),
      v = sin(a),
      rows = 4;
    for (let j = 0; j <= rows; j++) {
      const t = j / rows,
        w = width * sin(PI * (t * 0.86 + 0.07)) ** 0.8 * (1 - 0.3 * t),
        h = lift * sin(PI * t);
      const tint = t > 0.5 ? tip : c;
      const k = vertex(
        x + u * t * length - v * w,
        y + v * t * length + u * w,
        z,
        tint,
        0.83,
        -v * 0.6,
        u * 0.6,
        0.9,
      );
      vertex(x + u * t * length, y + v * t * length, z + h + lift * 0.35, tint, 1.14);
      vertex(x + u * t * length + v * w, y + v * t * length - u * w, z, tint, 1, v * 0.6, -u * 0.6, 0.9);
      if (j) {
        quad(k - 3, k - 2, k + 1, k);
        quad(k - 2, k - 1, k + 2, k + 1);
      }
    }
  }

  // The eight badges of Hoenn, struck in enamel. Unit radius, facing +z.
  const enamel = [
    {
      cloth: 0xa8683f,
      trim: 0xffe0a6,
      draw() {
        // Stone
        carve(
          gold,
          spread(8, (i) => [cos((i * PI) / 4 + PI / 8), sin((i * PI) / 4 + PI / 8)]),
          0,
          0.2,
          0.07,
        );
        carve(
          0x9a6a4d,
          spread(8, (i) => [0.8 * cos((i * PI) / 4 + PI / 8), 0.8 * sin((i * PI) / 4 + PI / 8)]),
          0.16,
          0.16,
          0.12,
          0xc99770,
        );
        at(0, 0, 0.3, () => star(0xf4d3a6, 0, 0, 0, 0.56, 0.4, 4, 0.14, 0x8a5b45), { roll: PI / 4 });
      },
    },
    {
      cloth: 0x2468bd,
      trim: 0xffa648,
      draw() {
        // Knuckle
        panel(gold, 0, 0, 0.08, 1.9, 1.6, 0.2, 0.5, 0.08);
        panel(0x2d6fd0, 0, -0.18, 0.22, 1.56, 0.86, 0.26, 0.34, 0.1, 0x3f8cf0);
        for (let i = 0; i < 4; i++)
          panel(0xff9a3c, -0.57 + i * 0.38, 0.38, 0.3, 0.33, 0.52, 0.34, 0.15, 0.08);
        panel(0xffc069, 0.12, -0.16, 0.4, 0.95, 0.29, 0.22, 0.14, 0.07);
      },
    },
    {
      cloth: 0xf0b41f,
      trim: 0x3d3350,
      draw() {
        // Dynamo
        star(bronze, 0, 0, 0.02, 1.12, 0.74, 10, 0.12, brass);
        ring(gold, 0, 0, 0.13, 0, 0.72, 0, tau, 28);
        hoop(brass, 0, 0, 0.14, 0.69, 0.1, 28);
        carve(
          0x4a3d62,
          [
            [-0.1, 0.55],
            [0.34, 0.55],
            [0.1, 0.12],
            [0.36, 0.12],
            [-0.2, -0.6],
            [-0.03, -0.08],
            [-0.33, -0.08],
          ],
          0.13,
          0.14,
          0.04,
          0x6a588a,
        );
      },
    },
    {
      cloth: 0xc92a2f,
      trim: 0xffa53c,
      draw() {
        // Heat
        const drop = (k, y) =>
          spread(22, (i) => {
            const a = (tau * i) / 22 - half,
              f = max(0, sin(a));
            return [
              k * 0.92 * cos(a) * (1 - 0.82 * f ** 1.2) + 0.13 * k * f * f,
              y + k * (sin(a) * (sin(a) > 0 ? 1.32 : 0.82)),
            ];
          });
        carve(gold, drop(1, -0.12), 0, 0.2, 0.08);
        carve(0xd22a24, drop(0.82, -0.16), 0.16, 0.16, 0.08, 0xf24a2b);
        carve(0xffa62e, drop(0.5, -0.33), 0.3, 0.14, 0.07);
        carve(0xffe88c, drop(0.25, -0.45), 0.42, 0.1, 0.05);
      },
    },
    {
      cloth: 0x6d7690,
      trim: 0xf7d5dc,
      draw() {
        // Balance
        for (const s of sides) {
          oval(gold, s * 0.56, 0, 0.05, 0.56, 0.56, 0.14, 18);
          oval(0x9aa6bd, s * 0.56, 0, 0.16, 0.43, 0.43, 0.22, 16);
          oval(0xe9eef7, s * 0.56 - 0.12, 0.16, 0.32, 0.13, 0.1, 0.07);
        }
        panel(0xe95b72, 0, 0, 0.27, 0.3, 1.24, 0.22, 0.15, 0.07);
      },
    },
    {
      cloth: 0x37a7dd,
      trim: 0xf6fcff,
      draw() {
        // Feather
        const wing = (k) =>
          [
            [-0.72, -0.86],
            [-0.9, -0.2],
            [-0.6, 0.5],
            [0.1, 1],
            [0.9, 1.05],
            [0.82, 0.62],
            [0.5, 0.56],
            [0.68, 0.28],
            [0.28, 0.2],
            [0.42, -0.1],
            [0.02, -0.18],
            [0.08, -0.45],
            [-0.38, -0.5],
          ].map(([x, y]) => [x * k, y * k]);
        carve(gold, wing(1.04), 0, 0.2, 0.08);
        carve(0x2f9fd8, wing(0.86), 0.16, 0.16, 0.08, 0x67cdf2);
        line(0xf2fdff, 0.34, 0.09, [-0.58, -0.62], [-0.3, 0.02], [0.55, 0.8]);
        for (const [x, y] of [
          [-0.32, 0],
          [-0.06, 0.28],
          [0.22, 0.52],
        ])
          line(0xf2fdff, 0.335, 0.06, [x, y], [x + 0.44, y - 0.09]);
      },
    },
    {
      cloth: 0xc63c91,
      trim: 0xffd35e,
      draw() {
        // Mind
        const heart = (k) =>
          spread(26, (i) => {
            const a = (tau * i) / 26;
            return [
              k * 1.02 * sin(a) ** 3 * 1,
              k * (0.82 * cos(a) - 0.32 * cos(2 * a) - 0.13 * cos(3 * a) + 0.02),
            ];
          });
        carve(gold, heart(1.05), 0, 0.2, 0.08);
        carve(0xd64098, heart(0.85), 0.16, 0.18, 0.1, 0xf56cb5);
        oval(0xffd6ee, -0.36, 0.3, 0.33, 0.17, 0.11, 0.05);
        oval(0x9b2578, 0, -0.02, 0.33, 0.15, 0.22, 0.07);
      },
    },
    {
      cloth: 0x2445a8,
      trim: 0x67e0ee,
      draw() {
        // Rain
        const drop = (k, x, y) =>
          spread(20, (i) => {
            const a = (tau * i) / 20 - half,
              f = max(0, sin(a));
            return [x + k * 0.74 * cos(a) * (1 - 0.9 * f), y + k * sin(a) * (sin(a) > 0 ? 1.2 : 0.74)];
          });
        for (const [x, y] of [
          [-0.5, -0.28],
          [0.5, -0.28],
          [0, 0.5],
        ]) {
          carve(gold, drop(0.7, x, y - 0.04), 0, 0.18, 0.07);
          carve(0x1f6fd2, drop(0.54, x, y - 0.06), 0.14, 0.18, 0.08, 0x46b8f2);
          oval(0xe8fdff, x - 0.12, y - 0.16, 0.32, 0.08, 0.11, 0.04);
        }
      },
    },
  ];

  /* ---------------------------------------------------------------- floor */
  pool = 1;
  const archives = [];
  for (const s of sides) {
    for (const z of [3.75, 6.35, 8.95, 11.55, 14.15]) archives.push({ x: mid + s * 7, z, y: 0.78, s });
    for (const x of [3.12, 4.88]) archives.push({ x: mid - s * x, z: 1.12, y: 1.02, wall: true, s: -s });
  }
  for (const a of archives)
    spills.push({
      x: a.x - (a.wall ? 0 : sign(a.x - mid) * 0.5),
      y: a.wall ? 1.2 : 0.7,
      z: a.z + (a.wall ? 0.6 : 0),
      r: 1.15,
      k: a.wall ? 0.13 : 0.15,
      c: [0.1, 0.75, 1],
    });
  // Cool light at the lens and on the marble just beyond the deck.
  spills.push(
    { x: mid, y: 1.62, z: 2.9, r: 0.34, k: 0.32, c: [0.14, 0.72, 1] },
    { x: mid, y: 0, z: 4.58, r: 0.55, k: 0.28, c: [0.16, 0.72, 1] },
  );
  for (const s of sides) {
    spills.push(
      { x: mid + s * 1.32, y: 0.54, z: 3.58, r: 0.46, k: 0.29, c: [1, 0.5, 0.13] },
      { x: mid + s * 2.2, y: 0.62, z: 16.12, r: 0.71, k: 0.38, c: [1, 0.46, 0.09] },
    );
  }
  function sign(a) {
    return a < 0 ? -1 : 1;
  }

  const room = [
    [0.2, 2.0],
    [0.75, 1.2],
    [13.25, 1.2],
    [13.8, 2.0],
    [13.8, 15.1],
    [13.3, 15.75],
    [9.0, 15.75],
    [8.9, 16.62],
    [5.1, 16.62],
    [5.0, 15.75],
    [0.7, 15.75],
    [0.2, 15.1],
  ];
  // Convex pieces: the hall itself, then the throat of the doorway.
  const hall = [room[0], room[1], room[2], room[3], room[4], room[5], room[10], room[11]];
  const throat = [
    [5.1, 15.75],
    [8.9, 15.75],
    [8.9, 16.62],
    [5.1, 16.62],
  ];
  function clip(poly, bounds) {
    for (let i = 0; i < bounds.length; i++) {
      const [ax, az] = bounds[i],
        [bx, bz] = bounds[(i + 1) % bounds.length],
        out = [];
      const side = ([x, z]) => (bx - ax) * (z - az) - (bz - az) * (x - ax);
      for (let j = 0; j < poly.length; j++) {
        const a = poly[j],
          b = poly[(j + 1) % poly.length],
          u = side(a),
          v = side(b);
        if (u >= 0) out.push(a);
        if (u * v < 0) out.push([a[0] + ((b[0] - a[0]) * u) / (u - v), a[1] + ((b[1] - a[1]) * u) / (u - v)]);
      }
      poly = out;
      if (!poly.length) return poly;
    }
    return poly;
  }
  function pave(c, poly, y, light) {
    if (poly.length < 3) return;
    const ids = poly.map(([x, z]) =>
      vertex(x, y, z, c, typeof light === "function" ? light(x, z) : light, 0, 1, 0),
    );
    for (let i = 2; i < ids.length; i++) index.push(ids[0], ids[i], ids[i - 1]);
  }
  // Contact shade at the foot of the walls, the bay and the machine.
  const shade = (x, z) => {
    const edge = min(x - 0.42, 13.58 - x, z - 1.3, x > 4.4 && x < 9.6 ? z - 2.42 : 9);
    const box = hypot(max(0, abs(x - 7) - 1.28), max(0, abs(z - 3.42) - 1.02));
    return 0.67 + 0.33 * ease(min(edge * 1.25, box * 1.5), -0.1, 0.72);
  };
  for (let x = 0; x < 14; x += 0.5)
    for (let z = 1; z < 17; z += 0.5)
      for (const area of [hall, throat])
        pave(
          bronze,
          clip(
            [
              [x, z],
              [x + 0.5, z],
              [x + 0.5, z + 0.5],
              [x, z + 0.5],
            ],
            area,
          ),
          -0.012,
          0.62,
        );
  // Marble fans out from the machine in staggered courses.
  const heart = [mid, 3.4];
  const courses = [0, 1.5, 2.75, 4.05, 5.3, 6.7, 8.15, 9.6, 11.05, 12.5, 14.2];
  for (let j = 1; j < courses.length; j++) {
    const r0 = courses[j - 1] + 0.02,
      r1 = courses[j] - 0.02;
    const stones = max(8, round((tau * (r0 + r1)) / 2 / 1.62 / 4) * 4),
      step = tau / stones;
    for (let i = 0; i < stones; i++) {
      const a0 = (i + (j % 2) * 0.5) * step + half,
        a1 = a0 + step,
        gap = 0.02;
      const pick = random();
      const tint = j % 3 === 2 ? mix(0x827eb8, 0xa796c6, pick) : mix(0x474382, 0x7161a2, pick);
      const drift = random() * 9;
      const na = max(1, Math.ceil(((a1 - a0) * r1) / 0.17)),
        nr = max(1, Math.ceil((r1 - r0) / 0.17));
      const spot = (u, v) => {
        const r = r0 + (r1 - r0) * v,
          q = gap / max(0.12, r),
          a = a0 + q + (a1 - a0 - 2 * q) * u;
        return [heart[0] + r * cos(a), heart[1] + r * sin(a)];
      };
      const cloudy = (x, z) =>
        shade(x, z) *
        (0.94 +
          0.085 * sin(x * 2.3 + drift + 1.7 * sin(z * 1.9 + drift)) +
          0.05 * sin(z * 5.1 - x * 3 + drift));
      for (let u = 0; u < na; u++)
        for (let v = 0; v < nr; v++)
          for (const area of [hall, throat])
            pave(
              tint,
              clip(
                [
                  spot(u / na, v / nr),
                  spot(u / na, (v + 1) / nr),
                  spot((u + 1) / na, (v + 1) / nr),
                  spot((u + 1) / na, v / nr),
                ],
                area,
              ),
              0,
              cloudy,
            );
      // Fine veins wander across a few stones and fork once.
      if (random() < 0.62) {
        const from = 0.1 + 0.8 * random(),
          lean = random() * 0.5 - 0.25,
          w = 0.007 + 0.006 * random();
        const trace = (u0, t0, t1, slope, thick) => {
          let last;
          for (let k = 0; k <= 16; k++) {
            const t = t0 + ((t1 - t0) * k) / 16,
              q = t - t0;
            const u = clamp(
              u0 + slope * q + 0.045 * sin(q * 8 + drift) + 0.014 * sin(q * 23 + drift),
              0.03,
              0.97,
            );
            const [x, z] = spot(u, t),
              wide = thick * (1 - (0.8 * k) / 16) + 0.001;
            const now = [
              [x - wide, z],
              [x + wide, z],
            ];
            if (last)
              for (const area of [hall, throat])
                pave(
                  mix(tint, ivory, 0.42),
                  clip([last[0], now[0], now[1], last[1]], area),
                  0.003,
                  shade(x, z),
                );
            last = now;
          }
        };
        trace(from, 0.03, 0.97, lean, w);
        trace(from + lean * 0.4, 0.42, 0.42 + 0.4 * random(), lean > 0 ? -0.4 : 0.4, w * 0.7);
      }
    }
  }
  finish("Fanned iris marble • brass joints and veining", 6);

  // Laid on the marble: border, runner, medallion and the induction dais.
  function strip(c, y, from, to, w0, w1, light = 1) {
    const [x, z] = from,
      [u, v] = to,
      l = hypot(u - x, v - z),
      nx = (v - z) / l,
      nz = (x - u) / l,
      m = Math.ceil(l / 0.3);
    for (let i = 0; i <= m; i++) {
      const t = i / m,
        a = x + (u - x) * t,
        b = z + (v - z) * t;
      const k = vertex(a + nx * w0, y, b + nz * w0, c, light, 0, 1, 0);
      vertex(a + nx * w1, y, b + nz * w1, c, light, 0, 1, 0);
      if (i) (quad(k - 2, k, k + 1, k - 1), index.push(k - 2, k + 1, k, k - 2, k - 1, k + 1));
    }
  }
  const lip = [
    [1.74, 15.0],
    [1.0, 14.3],
    [1.0, 3.2],
    [1.9, 1.95],
    [4.12, 1.95],
    [4.12, 2.78],
    [5.85, 2.78],
  ];
  for (const s of sides) {
    const at7 = ([x, z]) => [mid + s * (x - mid), z];
    const route = [[5.45, 15.0], ...lip];
    for (let i = 1; i < route.length; i++) {
      const a = at7(route[i - 1]),
        b = at7(route[i]);
      strip(night, 0.004, a, b, -0.115, 0.115);
      strip(brass, 0.008, a, b, -0.1, -0.068);
      strip(brass, 0.008, a, b, 0.068, 0.1);
    }
    for (const q of route.slice(1, -1)) {
      const [x, z] = at7(q);
      flat(x, 0.01, z, () => {
        ring(night, 0, 0, 0, 0, 0.17, 0, tau, 20);
        ring(brass, 0, 0, 0.003, 0.13, 0.17, 0, tau, 20);
        star(ivory, 0, 0, 0.004, 0.12, 0.045, 4, 0.012, stone);
      });
    }
    for (let z = 4.0; z < 14; z += 1.3)
      flat(mid + s * 6, 0.01, z, () => star(gold, 0, 0, 0, 0.085, 0.03, 4, 0.01, bronze));
  }
  // Woven runner. Both champions fit on it, side by side.
  const wide = 1.62,
    foot = 16.62,
    headZ = 5.62;
  function weave(c, y, x0, x1, z0, z1, pile = 0, step = 0.15) {
    const nx = max(1, Math.ceil((x1 - x0) / step)),
      nz = max(1, Math.ceil((z1 - z0) / step)),
      base = position.length / 3;
    for (let j = 0; j <= nz; j++)
      for (let i = 0; i <= nx; i++) {
        const x = x0 + ((x1 - x0) * i) / nx,
          z = z0 + ((z1 - z0) * j) / nz;
        // The nap turns from garnet at the selvedge to rose along the walk.
        const yarn =
          c === crimson
            ? mix(
                0xb41b3d,
                0xe83d48,
                (1 - ease(abs(x - mid), 0.12, 1.22)) * (0.78 + 0.18 * cos((z - 10) * 1.2)),
              )
            : c;
        vertex(x, y, z, yarn, 1 + pile * (sin(z * 4.1 + sin(x * 5)) * 0.5 + (random() - 0.5) * 0.8), 0, 1, 0);
        if (i && j) {
          const k = base + j * (nx + 1) + i;
          quad(k - nx - 2, k - 1, k, k - nx - 1);
        }
      }
  }
  weave(wine, 0.012, mid - wide, mid + wide, headZ, foot, 0.05);
  weave(crimson, 0.016, mid - 1.22, mid + 1.22, headZ + 0.3, foot, 0.09);
  for (const s of sides) {
    for (const [u, v] of [
      [1.5, 1.555],
      [1.21, 1.27],
    ])
      weave(gold, 0.02, mid + min(s * u, s * v), mid + max(s * u, s * v), headZ + 0.11, foot);
    // Laurel worked along both borders, always growing towards the machine.
    for (let z = foot - 0.2; z > headZ + 0.35; z -= 0.255)
      if (hypot(1.385, z - 10.1) > 2.42)
        flat(mid + s * 1.385, 0.021, z, () => {
          for (const o of sides)
            leaf(o > 0 ? gold : 0xf2b23f, 0, 0, 0, half + o * 0.62, 0.2, 0.042, 0.007, ivory);
        });
  }
  weave(gold, 0.02, mid - 1.55, mid + 1.55, headZ + 0.06, headZ + 0.115);
  weave(gold, 0.02, mid - 1.21, mid + 1.21, headZ + 0.3, headZ + 0.35);
  for (let x = -wide + 0.06; x < wide; x += 0.072)
    flat(mid + x, 0.013, headZ + 0.01, () => leaf(brass, 0, 0, 0, half, 0.115, 0.019, 0.006, gold));
  for (const z of [6.75, 13.3, 14.55, 15.8])
    flat(mid, 0.02, z, () => {
      star(coral, 0, 0, 0, 0.34, 0.11, 4, 0.006, wine);
      star(gold, 0, 0, 0.004, 0.2, 0.065, 4, 0.008, brass);
      for (const s of sides) star(gold, s * 0.74, 0, 0, 0.1, 0.034, 4, 0.006, brass);
    });
  finish("Border inlay and champions' runner", 6);

  // Medallion of the League. Laurel, sunburst, and the eight badges.
  flat(mid, 0.022, 10, () => {
    ring(night, 0, 0, 0, 0, 2.32, 0, tau, 96);
    // A rolled brass edge catches two broad highlights across the grain.
    at(
      0,
      0,
      0,
      () =>
        turn(
          brass,
          0,
          0,
          0,
          [
            [2.32, 0.001, bronze],
            [2.3, 0.006, gold],
            [2.225, 0.007, brass],
            [2.2, 0.002, bronze],
          ],
          96,
        ),
      { pitch: half },
    );
    ring(ivory, 0, 0, 0.004, 2.13, 2.165, 0, tau, 96);
    ring(indigo, 0, 0, 0.004, 1.16, 2.06, 0, tau, 96);
    for (let i = 0; i < 64; i++) {
      const a = (tau * i) / 64,
        r = i % 8 ? 0.024 : 0.042;
      ring(i % 8 ? gold : ivory, 2.262 * cos(a), 2.262 * sin(a), 0.009, 0, r, 0, tau, 8);
    }
    for (let i = 0; i < 32; i++) {
      const a = (tau * (i + 0.5)) / 32,
        w = 0.036;
      const k = vertex(1.2 * cos(a - w), 1.2 * sin(a - w), 0.008, i % 2 ? iris : violet);
      vertex(1.2 * cos(a + w), 1.2 * sin(a + w), 0.008, i % 2 ? iris : violet);
      index.push(k, k + 1, vertex(2.02 * cos(a), 2.02 * sin(a), 0.008, indigo));
    }
    ring(brass, 0, 0, 0.008, 1.12, 1.2, 0, tau, 72);
    star(gold, 0, 0, 0.013, 1.16, 0.52, 8, 0.008, bronze, PI / 8);
    star(ivory, 0, 0, 0.017, 1.06, 0.37, 8, 0.01, sand);
    ring(night, 0, 0, 0.031, 0, 0.43, 0, tau, 36);
    ring(brass, 0, 0, 0.035, 0.41, 0.455, 0, tau, 36);
    enamel.forEach((b, i) => {
      const a = half - (tau * (i + 0.5)) / 8;
      at(
        1.64 * cos(a),
        1.64 * sin(a),
        0.009,
        () => {
          ring(brass, 0, 0, 0, 0, 0.305, 0, tau, 28);
          ring(ivory, 0, 0, 0.004, 0, 0.272, 0, tau, 28);
          at(0, 0, 0.006, b.draw, { scale: [0.172, 0.172, 0.05] });
        },
        { roll: a - half },
      );
      const c = half - (tau * i) / 8;
      at(
        1.64 * cos(c),
        1.64 * sin(c),
        0.01,
        () => {
          for (const s of sides)
            for (let k = 0; k < 3; k++)
              leaf(
                k % 2 ? jade : leafy,
                0,
                -0.24 + k * 0.15,
                0,
                half + s * (0.75 - k * 0.12),
                0.2,
                0.05,
                0.012,
                lime,
              );
          leaf(lime, 0, 0.1, 0, half, 0.2, 0.045, 0.012, gold);
          ring(gold, 0, -0.24, 0.004, 0, 0.035, 0, tau, 8);
        },
        { roll: c - half },
      );
    });
    // League crown at the hub.
    carve(
      gold,
      [
        [-0.25, -0.14],
        [0.25, -0.14],
        [0.3, 0.16],
        [0.14, 0.03],
        [0, 0.25],
        [-0.14, 0.03],
        [-0.3, 0.16],
      ],
      0.031,
      0.015,
      0.012,
      gold,
    );
    ring(crimson, 0, -0.055, 0.05, 0, 0.045, 0, tau, 14);
    for (const s of sides) ring(ice, s * 0.15, -0.055, 0.05, 0, 0.03, 0, tau, 12);
  });
  finish("League medallion • eight badges under laurel", 6);
  pool = 0;
  /* ----------------------------------------------------------- archives */
  // A record sealed in light: brass caps, a spiral of engraved plates and
  // bright glass shoulders. Only the front half can be seen on the walls.
  function cylinder(h, r, seed) {
    turn(
      bronze,
      0,
      0,
      0,
      [
        [r * 1.22, 0],
        [r * 1.22, 0.05],
        [r * 1.36, 0.08],
        [r * 1.36, 0.13],
      ],
      24,
    );
    turn(
      brass,
      0,
      0.13,
      0,
      [
        [r * 1.36, 0],
        [r * 1.24, 0.04],
        [r * 1.06, 0.06],
        [r * 1.06, 0.13],
        [r * 0.9, 0.15],
      ],
      24,
    );
    const y0 = 0.24,
      y1 = h - 0.24;
    turn(
      ice,
      0,
      0,
      0,
      spread(9, (i, t) => [
        r * 0.8,
        y0 + (y1 - y0) * t,
        deep.clone().lerp(ice, 0.28 + 0.55 * abs(2 * t - 1) ** 1.6),
        1,
      ]).map((q) => ((q[2].lamp = true), q)),
      24,
    );
    // Two luminous strands wind through it, joined by engraved rungs.
    for (const [o, c] of [
      [0, frost],
      [PI, mint],
    ])
      tube(
        c,
        0.021,
        (t) => {
          const a = seed + o - t * tau * 1.6;
          return [r * 0.84 * cos(a), y0 + 0.03 + (y1 - y0 - 0.06) * t, r * 0.84 * sin(a)];
        },
        44,
        5,
      );
    for (let i = 1; i < 7; i++) {
      const y = y0 + ((y1 - y0) * i) / 7;
      turn(
        i % 3 === 1 ? flame : ice,
        0,
        y,
        0,
        [
          [r * 0.8, -0.012],
          [r * 0.835, 0],
          [r * 0.8, 0.012],
        ],
        24,
      );
    }
    // Glass read as slim highlights and four brass stays.
    for (const [a, w, c] of [
      [0.95, 0.055, frost],
      [1.2, 0.02, frost],
      [2.35, 0.03, ice],
    ]) {
      for (let j = 0; j <= 6; j++) {
        const t = j / 6,
          y = y0 + 0.02 + (y1 - y0 - 0.04) * t,
          q = w * sin(PI * clamp(t * 0.9 + 0.05, 0, 1)) ** 0.4;
        const k = vertex(r * 1.0 * cos(a - q), y, r * sin(a - q), c, 0.95, cos(a), 0, sin(a));
        vertex(r * cos(a + q), y, r * sin(a + q), c, 0.95, cos(a), 0, sin(a));
        if (j) quad(k - 2, k - 1, k + 1, k);
      }
    }
    for (let i = 0; i < 4; i++) {
      const a = PI / 4 + i * half + 0.02;
      tube(gold, 0.024, (t) => [r * 1.12 * cos(a), 0.18 + (h - 0.36) * t, r * 1.12 * sin(a)], 1, 6);
    }
    turn(
      brass,
      0,
      h - 0.27,
      0,
      [
        [r * 0.9, 0],
        [r * 1.08, 0.025],
        [r * 1.08, 0.09],
        [r * 1.34, 0.12],
        [r * 1.34, 0.18],
        [r * 1.1, 0.22],
        [r * 0.72, 0.31],
        [r * 0.34, 0.35],
        [0.001, 0.36],
      ],
      24,
    );
    ring3(r * 1.35, 0.055);
    ring3(r * 1.35, h - 0.12);
    oval(gold, 0, h + 0.13, 0, 0.065, 0.075, 0.065, 10);
    function ring3(q, y) {
      for (let i = 0; i < 12; i++) {
        const a = (tau * i) / 12;
        oval(gold, q * cos(a), y + 0.05, q * sin(a), 0.02, 0.02, 0.02, 6);
      }
    }
  }

  /* ---------------------------------------------------- side colonnades */
  for (const s of sides) {
    const X = mid + s * 7.0;
    at(X, 0, 0, () => {
      // Continuous dado. Its inner face stops short of the walkable aisle.
      slab(umber, 0, -0.24, 9, 1.02, 0.27, 13.1, 0.1, 0.03);
      slab(night, 0, 0.02, 9, 0.92, 0.13, 13.0, 0.08, 0.03);
      slab(indigo, 0, 0.15, 9, 0.78, 0.45, 12.95, 0.07, 0.02);
      slab(brass, 0, 0.57, 9, 0.87, 0.05, 13.0, 0.08, 0.02);
      slab(ivory, 0, 0.61, 9, 0.93, 0.13, 13.06, 0.09, 0.05);
      const piers = [2.45, 5.05, 7.65, 10.25, 12.85, 15.4];
      for (const [i, z] of piers.entries())
        at(0, 0, z, () => {
          const last = i === piers.length - 1,
            tall = last ? 1.0 : 1.72;
          slab(ivory, 0, 0.02, 0, 0.96, 0.2, 0.66, 0.08, 0.04);
          slab(stone, 0, 0.2, 0, 0.8, tall - 0.2, 0.5, 0.1, 0.05);
          slab(brass, 0, tall - 0.02, 0, 0.92, 0.06, 0.62, 0.1, 0.025);
          slab(ivory, 0, tall + 0.03, 0, 0.98, 0.12, 0.68, 0.12, 0.05);
          // Inner face: a wine enamel tablet with a champion's star.
          at(
            -s * 0.405,
            tall * 0.56,
            0,
            () => {
              panel(brass, 0, 0, 0, 0.33, tall * 0.62, 0.035, 0.1, 0.015);
              panel(
                wine,
                0,
                0,
                0.015,
                0.265,
                tall * 0.62 - 0.065,
                0.035,
                0.08,
                0.012,
                last ? wine : 0xa81f3d,
              );
              star(gold, 0, tall * 0.1, 0.036, 0.1, 0.042, 5, 0.022, bronze);
              if (!last)
                for (const o of sides)
                  for (let k = 0; k < 4; k++)
                    leaf(
                      gold,
                      o * 0.012,
                      -0.36 + k * 0.085,
                      0.034,
                      half + o * (0.9 - 0.12 * k),
                      0.115,
                      0.03,
                      0.012,
                      ivory,
                    );
            },
            { yaw: -s * half },
          );
          turn(
            brass,
            0,
            tall + 0.15,
            0,
            [
              [0.2, 0],
              [0.21, 0.03],
              [0.12, 0.07],
              [0.09, 0.12],
            ],
            16,
          );
          oval(last ? flame : gold, 0, tall + 0.37, 0, 0.15, 0.165, 0.15, 14);
          if (last) hoop(gold, 0, tall + 0.37, 0, 0.158, 0.014, 20);
          else
            at(0, tall + 0.37, 0, () => {
              for (let k = 0; k < 6; k++) {
                const a = (tau * k) / 6;
                tube(
                  bronze,
                  0.009,
                  (t) => [0.153 * sin(PI * t) * cos(a), 0.168 * cos(PI * t), 0.153 * sin(PI * t) * sin(a)],
                  8,
                  4,
                );
              }
            });
        });
      // Swags of laurel hang between the piers in front of the archive.
      for (let i = 0; i < 5; i++) {
        const z0 = piers[i],
          z1 = piers[i + 1];
        for (let k = 0; k <= 26; k++) {
          const t = k / 26,
            y = 0.56 - 0.27 * sin(PI * t),
            z = z0 + 0.27 + (z1 - z0 - 0.54) * t;
          at(
            -s * (0.41 + 0.035 * sin(PI * t)),
            y,
            z,
            () => {
              const dir = atan2(-cos(PI * t) * 0.27 * PI, z1 - z0 - 0.54) * s;
              for (const o of sides)
                leaf(
                  k % 3 ? leafy : jade,
                  0,
                  0,
                  0.005,
                  (s > 0 ? 0 : PI) + dir + o * (0.75 + 0.3 * random()),
                  0.145,
                  0.042,
                  0.024,
                  k % 4 ? lime : leafy,
                );
              if (k % 7 === 3) {
                oval(k % 2 ? coral : gold, 0, 0.008, 0.035, 0.034, 0.034, 0.03, 8);
              }
            },
            { yaw: -s * half },
          );
        }
      }
    });
  }
  for (const [i, a] of archives.entries())
    if (!a.wall)
      at(a.x, 0.74, a.z, () => {
        slab(night, 0, -0.02, 0, 0.84, 0.05, 0.92, 0.3, 0.02);
        cylinder(1.24, 0.285, i * 1.7);
      });
  finish("Archive colonnades • sealed records and laurel swags");
  build();
  function build() {
    /* --------------------------------------------------------- north wall */
    const back = 1.02;
    // Low masonry keeps the silhouette stepped: flanks 3.1, bay 4.3.
    for (const s of sides)
      at(mid + s * 4.0, 0, back, () => {
        slab(umber, 0, -0.24, -0.12, 4.0, 0.27, 1.05, 0.06, 0.03);
        panel(night, 0, 1.6, -0.42, 3.5, 3.2, 0.3, 0.05, 0.03);
        panel(stone, 0, 0.31, 0.06, 3.42, 0.62, 0.62, 0.06, 0.04);
        panel(night, 0, 0.06, 0.1, 3.48, 0.14, 0.66, 0.04, 0.03);
        panel(brass, 0, 0.645, 0.1, 3.46, 0.055, 0.66, 0.025, 0.02);
        panel(ivory, 0, 0.72, 0.11, 3.5, 0.12, 0.72, 0.05, 0.04);
        for (const [j, x] of [-0.88, 0.88].entries())
          at(x, 0, 0, () => {
            // Shell-headed niche around each archive.
            const R = 0.62,
              spring = 2.02;
            for (let i = 0; i < 24; i++) {
              const a = (PI * i) / 24,
                b = (PI * (i + 1)) / 24,
                m = (a + b) / 2,
                fold = i % 2 ? 1 : 0.8;
              index.push(
                vertex(0, spring, -0.2, indigo, 0.7, 0, 0.1, 1),
                vertex(
                  R * cos(a),
                  spring + R * sin(a),
                  0.04,
                  violet,
                  fold * 1.12,
                  -cos(m) + (i % 2 ? 0.4 : -0.4),
                  -sin(m),
                  1,
                ),
                vertex(
                  R * cos(b),
                  spring + R * sin(b),
                  0.04,
                  violet,
                  fold * 1.12,
                  -cos(m) + (i % 2 ? 0.4 : -0.4),
                  -sin(m),
                  1,
                ),
              );
            }
            for (let i = 0; i <= 14; i++) {
              const a = PI + (PI * i) / 14,
                u = cos(a),
                v = -sin(a);
              const k = vertex(R * u, 0.76, 0.04 - 0.3 * v, indigo, 0.62 + 0.3 * abs(u), -u, 0, v);
              vertex(R * u, spring, 0.04 - 0.3 * v, violet, 0.7 + 0.3 * abs(u), -u, 0, v);
              if (i) quad(k - 2, k, k + 1, k - 1);
            }
            // Stone surround, cut with a clean arch, and a gilded moulding.
            const w = 0.86,
              top = 2.86,
              arch = spread(23, (i) => [-R * cos((PI * i) / 22), spring + R * sin((PI * i) / 22)]);
            const outer = arch.map(([x2, y2]) => {
              const a = atan2(y2 - spring, x2),
                c = abs(cos(a)),
                d = abs(sin(a));
              const k = min(c > 1e-4 ? w / c : 9, d > 1e-4 ? (top - spring) / d : 9);
              return [k * cos(a), spring + k * sin(a)];
            });
            const put = (a, b, c, d) =>
              quad(
                vertex(...a, 0.1, ivory, 0.98),
                vertex(...b, 0.1, ivory, 0.98),
                vertex(...c, 0.1, ivory, 1.04),
                vertex(...d, 0.1, ivory, 1.04),
              );
            for (let i = 1; i < arch.length; i++) put(arch[i - 1], arch[i], outer[i], outer[i - 1]);
            for (const o of sides) {
              const [l, r] = o < 0 ? [-w, -R] : [R, w];
              put([l, 0.76], [r, 0.76], [r, spring], [l, spring]);
            }
            for (const [q, y] of [
              [-w, top],
              [w, top],
            ]) {
              const near = outer.reduce(
                (m, e, i) => (hypot(e[0] - q, e[1] - y) < hypot(outer[m][0] - q, outer[m][1] - y) ? i : m),
                0,
              );
              if (near > 0 && near < outer.length - 1) {
                const k = vertex(q, y, 0.1, ivory);
                index.push(
                  k,
                  vertex(...outer[near + (q < 0 ? 0 : 1) - (q < 0 ? 1 : 0)], 0.1, ivory),
                  vertex(...outer[near + (q < 0 ? 1 : 0)], 0.1, ivory),
                );
              }
            }
            tube(
              brass,
              0.045,
              (t) => {
                const L = spring - 0.8,
                  A = PI * R,
                  all = 2 * L + A,
                  d = t * all;
                return d < L
                  ? [-R, 0.8 + d, 0.11]
                  : d < L + A
                    ? [-R * cos((d - L) / R), spring + R * sin((d - L) / R), 0.11]
                    : [R, spring - (d - L - A), 0.11];
              },
              40,
              8,
            );
            panel(gold, 0, spring + R + 0.08, 0.15, 0.2, 0.27, 0.14, 0.06, 0.04);
            star(ivory, 0, spring + R + 0.08, 0.222, 0.075, 0.03, 4, 0.02, stone);
            // Cartridge's cream drawers become cards for each reign.
            at(0, 0.82, 0.42, () => {
              panel(bronze, 0, 0, 0, 1.12, 0.17, 0.26, 0.05, 0.03);
              panel(ivory, 0, 0.035, 0.02, 1.02, 0.16, 0.26, 0.05, 0.04);
              for (let i = 0; i < 9; i++)
                panel(
                  [crimson, stone, aqua, stone, gold, stone, violet, stone, leafy][i],
                  -0.4 + i * 0.1,
                  0.125,
                  -0.01,
                  0.075,
                  0.1,
                  0.17,
                  0.02,
                  0.012,
                );
              for (const o of sides) oval(gold, o * 0.5, 0.04, 0.155, 0.026);
            });
          });
        // Pilasters.
        for (const x of [-1.72, 0, 1.72])
          at(x, 0, 0.16, () => {
            panel(ivory, 0, 0.88, 0.02, 0.3, 0.22, 0.3, 0.05, 0.04);
            turn(
              stone,
              0,
              0.98,
              0.0,
              [
                [0.125, 0],
                [0.125, 1.42],
              ],
              24,
              PI,
              PI,
              10,
              0.16,
            );
            turn(
              brass,
              0,
              2.38,
              0,
              [
                [0.13, 0],
                [0.16, 0.04],
                [0.13, 0.08],
              ],
              16,
            );
            for (const a of [-0.9, -0.3, 0.3, 0.9])
              leaf(gold, 0.1 * sin(a), 2.44, 0.1, half - a * 0.7, 0.24, 0.06, 0.06, ivory);
            panel(ivory, 0, 2.72, 0.05, 0.36, 0.12, 0.34, 0.04, 0.03);
          });
        // Entablature with a painted frieze of small crowns.
        panel(indigo, 0, 2.99, 0.04, 3.56, 0.26, 0.5, 0.03, 0.02);
        for (let i = 0; i < 11; i++)
          at(-1.55 + i * 0.31, 2.985, 0.3, () =>
            i % 2
              ? star(gold, 0, 0, 0, 0.07, 0.028, 4, 0.02, bronze)
              : carve(
                  gold,
                  [
                    [-0.09, -0.065],
                    [0.09, -0.065],
                    [0.11, 0.065],
                    [0.05, 0.01],
                    [0, 0.085],
                    [-0.05, 0.01],
                    [-0.11, 0.065],
                  ],
                  0,
                  0.025,
                  0.012,
                ),
          );
        panel(brass, 0, 3.145, 0.08, 3.62, 0.06, 0.6, 0.025, 0.02);
        panel(ivory, 0, 3.25, 0.1, 3.7, 0.17, 0.68, 0.07, 0.05);
        for (let i = 0; i < 17; i++) panel(stone, -1.68 + i * 0.21, 3.13, 0.37, 0.1, 0.085, 0.1, 0.02, 0.015);
      });
    for (const [i, a] of archives.entries())
      if (a.wall) at(a.x, 0.78, a.z + 0.02, () => cylinder(1.62, 0.35, i * 2.1));
    // Canted corners, louvred as on the cartridge.
    for (const s of sides)
      at(
        mid + s * 6.42,
        0,
        1.72,
        () => {
          slab(umber, 0, -0.24, -0.1, 2.3, 0.27, 0.7, 0.06, 0.03);
          panel(night, 0, 0.07, 0.02, 2.06, 0.15, 0.52, 0.04, 0.03);
          panel(stone, 0, 0.37, 0, 2.02, 0.54, 0.46, 0.05, 0.04);
          panel(brass, 0, 0.645, 0.02, 2.04, 0.055, 0.52, 0.025, 0.02);
          panel(ivory, 0, 0.72, 0.03, 2.08, 0.12, 0.56, 0.05, 0.04);
          panel(indigo, 0, 1.62, -0.06, 1.96, 1.76, 0.3, 0.05, 0.03);
          panel(brass, 0, 1.62, 0.08, 1.5, 1.5, 0.06, 0.16, 0.025);
          panel(night, 0, 1.62, 0.1, 1.4, 1.4, 0.06, 0.13, 0.02);
          // Two louvres above, one engraved roll of honour below.
          for (let i = 0; i < 4; i++)
            at(
              0,
              2.16 - i * 0.14,
              0.14,
              () => panel(i % 2 ? iris : violet, 0, 0, 0, 1.16, 0.1, 0.06, 0.05, 0.025),
              { pitch: -0.5 },
            );
          panel(ivory, 0, 1.33, 0.14, 1.16, 0.62, 0.05, 0.08, 0.025);
          for (let i = 0; i < 5; i++)
            for (const [q, w] of [
              [-0.3, 0.3 + 0.1 * random()],
              [0.24, 0.34 + 0.16 * random()],
            ])
              panel(i ? sand : crimson, q, 1.55 - i * 0.105, 0.168, w, 0.035, 0.012, 0.015, 0.005);
          panel(indigo, 0, 2.6, -0.04, 2.0, 0.22, 0.36, 0.03, 0.02);
          panel(brass, 0, 2.73, 0, 2.06, 0.06, 0.46, 0.025, 0.02);
          panel(ivory, 0, 2.83, 0.02, 2.12, 0.16, 0.54, 0.07, 0.05);
        },
        { yaw: -s * 0.95 },
      );
    finish("North wall • shell niches, records and cornice");

    /* -------------------------------------------------- the relief bay */
    at(mid, 0, 1.3, () => {
      const W = 5.05;
      slab(umber, 0, -0.24, -0.1, W + 0.35, 0.27, 1.9, 0.08, 0.03);
      slab(night, 0, 0, 0.14, W + 0.1, 0.16, 1.94, 0.3, 0.04);
      slab(stone, 0, 0.14, 0.04, W - 0.06, 0.42, 1.74, 0.26, 0.06);
      slab(brass, 0, 0.53, 0.04, W + 0.02, 0.05, 1.8, 0.28, 0.02);
      slab(ivory, 0, 0.57, 0.02, W + 0.05, 0.13, 1.82, 0.28, 0.06);
      // Vents and conduits that feed the machine.
      for (const s of sides)
        for (let i = 0; i < 3; i++)
          at(s * (1.55 + i * 0.24), 0.34, 0.925, () => {
            panel(brass, 0, 0, 0, 0.17, 0.26, 0.04, 0.08, 0.015);
            panel(night, 0, 0, 0.012, 0.11, 0.2, 0.035, 0.055, 0.01);
          });
      panel(night, 0, 2.05, -0.42, W - 0.3, 3.1, 0.3, 0.1, 0.04);
      // Great piers either side.
      for (const s of sides)
        at(s * 2.28, 0, -0.02, () => {
          panel(ivory, 0, 0.85, 0.06, 0.62, 0.3, 0.62, 0.07, 0.05);
          panel(brass, 0, 1.02, 0.05, 0.56, 0.06, 0.56, 0.025, 0.02);
          turn(
            stone,
            0,
            1.04,
            0.04,
            [
              [0.225, 0],
              [0.215, 1.2],
              [0.2, 2.32],
            ],
            40,
            PI,
            PI,
            14,
            0.13,
          );
          for (const y of [1.08, 2.12, 3.32])
            turn(
              brass,
              0,
              y,
              0.04,
              [
                [0.225, 0],
                [0.262, 0.035],
                [0.262, 0.07],
                [0.225, 0.105],
              ],
              24,
              PI,
              PI,
            );
          // Wrapped ivy of gilt laurel climbing the shaft.
          for (let i = 0; i < 30; i++) {
            const t = i / 29,
              a = PI + PI * (0.5 + 0.46 * sin(t * 12.5)),
              y = 1.22 + 2.02 * t;
            at(
              0.24 * cos(a),
              y,
              0.04 - 0.24 * sin(a),
              () => {
                for (const o of sides)
                  leaf(
                    i % 2 ? leafy : jade,
                    0,
                    0,
                    0.005,
                    half + o * 0.85 + 0.4 * cos(t * 12.5),
                    0.15,
                    0.045,
                    0.03,
                    lime,
                  );
                if (i % 5 === 2) oval(coral, 0, 0, 0.035, 0.034, 0.034, 0.028, 8);
              },
              { yaw: a + half },
            );
          }
          for (const a of [-1.05, -0.55, 0, 0.55, 1.05])
            leaf(gold, 0.2 * sin(a), 3.4, 0.04 + 0.2 * cos(a), half - a * 0.5, 0.36, 0.085, 0.09, ivory);
          panel(ivory, 0, 3.78, -0.02, 0.68, 0.17, 0.5, 0.06, 0.05);
        });
      // Sprung pediment with a rayed crown.
      const curve = (r0, r1, z0, z1, c) => {
        const count = 48,
          A = 0.56;
        const spot = (a, r) => [r * sin(a), r * cos(a) - 1.0];
        for (let i = 0; i <= count; i++) {
          const a = -A + (2 * A * i) / count,
            [x0, y0] = spot(a, r0),
            [x1, y1] = spot(a, r1),
            u = sin(a),
            v = cos(a);
          const k = vertex(x0, y0, z1, c, 0.92);
          vertex(x1, y1, z1, c, 1.03);
          vertex(x1, y1, z1, c, 1.08, u, v, 0.1);
          vertex(x1, y1, z0, c, 1.0, u, v, 0);
          vertex(x0, y0, z1, c, 0.7, -u, -v, 0);
          vertex(x0, y0, z0, c, 0.6, -u, -v, 0);
          if (i)
            for (const e of [0, 2, 4])
              e === 0 || e === 2
                ? quad(k - 6 + e, k + e, k + e + 1, k - 5 + e)
                : quad(k - 6 + e, k - 5 + e, k + e + 1, k + e);
        }
        for (const s of sides) {
          const a = s * A,
            [x0, y0] = spot(a, r0),
            [x1, y1] = spot(a, r1),
            l = [s * cos(a), -sin(a) * s, 0];
          quad(
            vertex(x0, y0, z0, c, 0.9, ...l),
            vertex(x0, y0, z1, c, 0.9, ...l),
            vertex(x1, y1, z1, c, 0.9, ...l),
            vertex(x1, y1, z0, c, 0.9, ...l),
          );
        }
      };
      curve(4.95, 5.36, -0.5, 0.06, indigo);
      curve(5.33, 5.41, -0.52, 0.15, brass);
      curve(5.38, 5.6, -0.54, 0.23, ivory);
      curve(4.88, 4.97, -0.5, 0.11, brass);
      for (let i = 0; i < 13; i++) {
        if (i === 6) continue;
        const a = -0.49 + (0.98 * i) / 12;
        at(
          5.15 * sin(a),
          5.15 * cos(a) - 1.0,
          0.07,
          () =>
            star(
              i % 2 ? gold : ivory,
              0,
              0,
              0,
              i % 2 ? 0.1 : 0.075,
              0.036,
              i % 2 ? 5 : 4,
              0.03,
              i % 2 ? bronze : sand,
            ),
          { roll: -a },
        );
      }
      at(0, 4.4, 0.13, () => {
        ring(night, 0, 0, 0.02, 0, 0.5, 0, tau, 40);
        star(gold, 0, 0, 0.03, 0.68, 0.48, 16, 0.05, bronze);
        turnFace(brass, 0.46, 0.1);
        ring(wine, 0, 0, 0.15, 0, 0.37, 0, tau, 32);
        carve(
          gold,
          [
            [-0.24, -0.16],
            [0.24, -0.16],
            [0.3, 0.15],
            [0.14, 0.02],
            [0, 0.25],
            [-0.14, 0.02],
            [-0.3, 0.15],
          ],
          0.15,
          0.07,
          0.03,
        );
        for (const [x, y] of [
          [-0.3, 0.17],
          [0, 0.27],
          [0.3, 0.17],
        ])
          oval(ivory, x, y, 0.2, 0.035);
        for (const [x, c] of [
          [-0.13, ice],
          [0, flame],
          [0.13, ice],
        ])
          oval(c, x, -0.09, 0.22, 0.035, 0.035, 0.02);
      });
      function turnFace(c, r, d) {
        at(
          0,
          0,
          0.03,
          () =>
            turn(
              c,
              0,
              0,
              0,
              [
                [r + 0.06, 0],
                [r + 0.06, d * 0.6],
                [r, d],
                [r - 0.05, d + 0.02],
              ],
              36,
            ),
          { pitch: half },
        );
      }
    });
    finish("Triumphal bay • laurel columns and crown pediment");
    relief();
    ribbons();
    machine();
    south();
    garden();
  }

  /* ------------------------------------------------------- carved relief */
  // Ever Grande at dawn, with the sky dragon passing across the sun.
  function relief() {
    at(
      mid,
      1.5,
      1.6,
      () => {
        const W = 3.92,
          H = 1.98;
        panel(bronze, 0, H / 2, -0.1, W + 0.16, H + 0.16, 0.16, 0.1, 0.03);
        panel(gold, 0, H / 2, -0.04, W + 0.08, H + 0.08, 0.12, 0.08, 0.04);
        panel(sand, 0, H / 2, 0.0, W - 0.06, H - 0.06, 0.06, 0.05, 0.015, 0xf2d9b0);
        // Low sun and chiselled rays, clipped to the tablet.
        const sx = 0.72,
          sy = 1.18,
          L = W / 2 - 0.06,
          B = 0.05,
          U = H - 0.06;
        for (let i = 0; i < 40; i++) {
          const a = (tau * i) / 40,
            b = a + tau / 80,
            reach = (q) =>
              min(
                cos(q) > 0 ? (L - sx) / cos(q) : (L + sx) / max(1e-4, -cos(q)),
                sin(q) > 0 ? (U - sy) / sin(q) : (sy - B) / max(1e-4, -sin(q)),
              );
          const ra = reach(a),
            rb = reach(b),
            m = (a + b) / 2,
            rm = min(ra, rb, reach(m));
          const o = vertex(sx + 0.4 * cos(m), sy + 0.4 * sin(m), 0.062, ivory, 1.1, 0, 0, 1);
          const peak = vertex(sx + rm * cos(m), sy + rm * sin(m), 0.066, ivory, 1.12);
          index.push(
            o,
            vertex(sx + ra * cos(a), sy + ra * sin(a), 0.036, stone, 0.84, sin(m) * 0.7, -cos(m) * 0.7, 0.8),
            peak,
          );
          index.push(
            o,
            peak,
            vertex(sx + rb * cos(b), sy + rb * sin(b), 0.036, ivory, 1.1, -sin(m) * 0.7, cos(m) * 0.7, 0.8),
          );
        }
        ring(gold, sx, sy, 0.075, 0, 0.4, 0, tau, 40, 1.05);
        hoop(gold, sx, sy, 0.08, 0.4, 0.028, 40);
        ring(ivory, sx, sy, 0.085, 0, 0.3, 0, tau, 32, 1.1);
        // Cloud scrolls.
        const cloud = (x, y, k, f = 1) =>
          at(
            x,
            y,
            0.06,
            () => {
              for (const [u, v, r] of [
                [-0.28, 0.02, 0.1],
                [-0.12, 0.08, 0.14],
                [0.09, 0.06, 0.12],
                [0.26, 0, 0.08],
              ]) {
                oval(ivory, u * f, v, 0.02, r, r * 0.82, 0.055, 14);
                hoop(sand, u * f, v, 0.068, r * 0.52, 0.011, 18, 0.3, 4.6);
              }
              panel(ivory, 0, -0.045, 0.03, 0.76, 0.1, 0.07, 0.05, 0.025);
            },
            { scale: k },
          );
        cloud(-1.42, 1.62, 0.92);
        cloud(1.5, 1.68, 0.8, -1);
        cloud(1.52, 0.98, 0.72);
        cloud(-0.36, 1.76, 0.6, -1);
        // Distant ranges step forward, each with its own undercut edge.
        const range = (c, face, z, base, pts) => {
          carve(c, [[pts[0][0], base], ...pts, [pts.at(-1)[0], base]], z, 0.06, 0.03, face);
          // The eastern planes of each summit catch the sun.
          for (let i = 1; i < pts.length - 1; i++)
            if (pts[i][1] > pts[i - 1][1] && pts[i][1] > pts[i + 1][1]) {
              const [x, y] = pts[i],
                [u, v] = pts[i + 1],
                q = z + 0.064;
              index.push(
                vertex(x, y - 0.022, q, ivory, 0.92),
                vertex(x - 0.04, y - 0.19, q, face, 1.1),
                vertex(x + 0.05, y - 0.16, q, ivory, 0.9),
              );
              index.push(
                vertex(x, y - 0.022, q, ivory, 0.92),
                vertex(x + 0.05, y - 0.16, q, ivory, 0.9),
                vertex(u - 0.02, v - 0.02, q, face, 1.08),
              );
            }
        };
        range(sand, 0xe5bf8e, 0.05, 0.2, [
          [-1.88, 0.72],
          [-1.6, 0.96],
          [-1.36, 0.84],
          [-1.1, 1.08],
          [-0.82, 0.86],
          [-0.5, 0.98],
          [-0.2, 0.72],
          [0.3, 0.84],
          [0.72, 0.7],
          [1.1, 0.92],
          [1.42, 0.74],
          [1.7, 0.88],
          [1.88, 0.7],
        ]);
        range(0xa9b98a, 0x9cc4a0, 0.09, 0.16, [
          [-1.88, 0.54],
          [-1.52, 0.7],
          [-1.2, 0.56],
          [-0.8, 0.66],
          [1.0, 0.58],
          [1.4, 0.7],
          [1.88, 0.5],
        ]);
        // The great cliff, terraces and the falls.
        carve(
          umber,
          [
            [-1.12, 0.12],
            [-1.04, 0.5],
            [-0.9, 0.62],
            [-0.84, 0.98],
            [-0.62, 1.08],
            [-0.5, 1.24],
            [0.34, 1.24],
            [0.42, 1.05],
            [0.6, 0.96],
            [0.66, 0.62],
            [0.84, 0.5],
            [0.9, 0.12],
          ],
          0.13,
          0.1,
          0.045,
          0xc98a5c,
        );
        // Weathered columns of rock, tallest beside the falls.
        const crags = [
          [-1.02, 0.17, 0.5],
          [-0.9, 0.16, 0.66],
          [-0.77, 0.2, 0.92],
          [-0.6, 0.19, 1.07],
          [-0.44, 0.17, 1.2],
          [0.46, 0.17, 1.2],
          [0.6, 0.18, 1.02],
          [0.74, 0.18, 0.8],
          [0.87, 0.17, 0.6],
          [1.0, 0.15, 0.44],
        ];
        crags.forEach(([x, w, top], i) => {
          const j = (k) => 0.022 * sin(i * 7.3 + k * 4.1),
            z = 0.17 + 0.035 * (i % 2);
          carve(
            i % 2 ? 0xb87a52 : 0xc78c5f,
            [
              [x - w * 0.56, 0.12],
              [x - w * 0.5 + j(1), top * 0.45],
              [x - w * 0.43 + j(2), top - 0.07],
              [x - w * 0.2, top + j(3) * 0.6],
              [x + w * 0.24, top - 0.015],
              [x + w * 0.47 + j(4), top - 0.09],
              [x + w * 0.42 + j(5), top * 0.5],
              [x + w * 0.56, 0.12],
            ],
            z,
            0.09,
            0.055,
            i % 2 ? 0xe0a873 : 0xf0bf88,
          );
          // Cleft strata, cut darker into the lit face.
          for (let k = 0; k < 3; k++) {
            const y = 0.3 + ((top - 0.42) * (k + 0.5)) / 3 + j(k);
            if (top > 0.55)
              line(
                umber,
                z + 0.094,
                0.011,
                [x - w * 0.3, y],
                [x - w * 0.02, y - 0.018 + j(k)],
                [x + w * 0.27, y + 0.012],
              );
          }
          for (let k = 0; k < 5; k++) {
            const u = x - w * 0.46 + (w * 0.92 * k) / 4,
              y = top + 0.008 + 0.02 * sin(k * 2 + i);
            oval(k % 2 ? leafy : 0x3c9a4b, u, y, z + 0.075, 0.038, 0.034, 0.042, 8);
            if ((k + i) % 4 === 1)
              oval(i % 2 ? coral : 0xffb3cf, u, y + 0.026, z + 0.108, 0.017, 0.017, 0.013, 6);
          }
        });
        // Falling water as polished strands.
        for (let i = 0; i < 13; i++) {
          const x = -0.29 + i * 0.041;
          tube(
            i % 3 === 1 ? ivory : i % 2 ? 0x7fdfe2 : 0x35aec4,
            0.025,
            (t) => [
              x + 0.02 * sin(t * 7 + i * 2) * t,
              1.2 - 0.96 * t,
              0.235 + 0.05 * sin(min(1, t * 6) * half) + 0.02 * t,
            ],
            9,
            6,
          );
        }
        for (let i = 0; i < 13; i++)
          oval(
            ivory,
            -0.36 + i * 0.054,
            0.2 + 0.035 * sin(i * 5),
            0.31,
            0.06 + 0.018 * sin(i * 3),
            0.055,
            0.045,
            9,
          );
        // The League on the summit.
        at(-0.07, 1.24, 0.2, () => {
          panel(ivory, 0, 0.1, 0, 0.66, 0.2, 0.1, 0.03, 0.02);
          for (const s of sides) {
            panel(ivory, s * 0.3, 0.17, 0.02, 0.15, 0.34, 0.12, 0.03, 0.02);
            carve(
              crimson,
              [
                [-0.11 + s * 0.3, 0.33],
                [0.11 + s * 0.3, 0.33],
                [s * 0.3, 0.5],
              ],
              -0.03,
              0.1,
              0.03,
            );
          }
          panel(ivory, 0, 0.24, 0.03, 0.28, 0.4, 0.13, 0.04, 0.025);
          carve(
            crimson,
            [
              [-0.2, 0.42],
              [0.2, 0.42],
              [0.1, 0.56],
              [0, 0.64],
              [-0.1, 0.56],
            ],
            -0.02,
            0.13,
            0.04,
            coral,
          );
          panel(night, 0, 0.1, 0.095, 0.12, 0.2, 0.03, 0.06, 0.012);
          ring(gold, 0, 0.31, 0.1, 0, 0.05, 0, tau, 14);
          for (const s of sides) panel(slate, s * 0.3, 0.19, 0.085, 0.05, 0.12, 0.015, 0.025, 0.006);
        });
        // Carved sea. Every crest curls and breaks in ivory.
        for (const [row, c, face, y, z] of [
          [0, 0x1c7f98, 0x35b2bb, 0.3, 0.16],
          [1, 0x176a94, 0x2596b5, 0.19, 0.24],
          [2, 0x15508a, 0x1d78ab, 0.08, 0.32],
        ]) {
          const pts = spread(57, (i, t) => {
            const q = (t * 7 + row * 0.45) % 1;
            return [
              -1.89 + 3.78 * t,
              y + 0.085 * (q < 0.72 ? (q / 0.72) ** 2 : cos(((q - 0.72) / 0.28) * half)),
            ];
          });
          carve(c, [[-1.89, 0.04], ...pts, [1.89, 0.04]], z, 0.075, 0.03, face);
          for (let i = 0; i < 8; i++) {
            const x = -1.89 + 3.78 * ((i + 0.72 - row * 0.45) / 7);
            if (x < -1.8 || x > 1.8) continue;
            hoop(ivory, x + 0.035, y + 0.055, z + 0.08, 0.036, 0.013, 14, half, half + 4.6);
          }
        }
        dragon();
      },
      { pitch: -0.15 },
    );
    finish("Relief • Ever Grande, the falls and the sky dragon");
  }
  function dragon() {
    const stops = [
      [-1.8, 0.98],
      [-1.62, 1.28],
      [-1.3, 1.36],
      [-1.06, 1.13],
      [-0.86, 1.18],
      [-0.68, 1.56],
      [-0.32, 1.72],
      [0.06, 1.6],
      [0.28, 1.32],
      [0.55, 1.14],
      [0.88, 1.18],
      [1.08, 1.42],
      [1.3, 1.52],
    ].map(([x, y], i) => new T.Vector3(x, y, 0.24 + 0.035 * sin(i * 1.5)));
    const spine = new T.CatmullRomCurve3(stops, false, "centripetal"),
      at3 = (t) => spine.getPoint(clamp(t, 0, 1)).toArray();
    const girth = (t) => 0.022 + 0.062 * ease(t, 0, 0.45) + 0.012 * sin(t * PI);
    tube(jade, girth, at3, 110, 12, (t, u) => {
      const q = (t * 13) % 1;
      return t > 0.08 && t < 0.93 && q > 0.8 ? gold : u > 0.3 ? 0x2aa685 : 0x116d60;
    });
    for (let i = 1; i < 12; i++) {
      const t = i / 12.6,
        [x, y, z] = at3(t),
        [u, v] = at3(t + 0.01),
        a = atan2(v - y, u - x);
      for (const s of sides)
        at(
          x,
          y,
          z,
          () => {
            carve(
              0x127259,
              [
                [-0.05, 0.03],
                [0.05, 0.03],
                [-0.03, 0.19],
                [-0.13, 0.22],
                [-0.09, 0.12],
              ].map(([p2, q2]) => [p2, q2 * s * (0.62 + 0.38 * sin(t * PI))]),
              -0.02,
              0.05,
              0.02,
              0x35bd87,
            );
            line(coral, 0.034, 0.014, [-0.0, s * 0.06], [-0.075, s * 0.155]);
          },
          { roll: a },
        );
    }
    at(
      1.34,
      1.52,
      0.3,
      () => {
        oval(0x2fb383, 0.02, 0, 0, 0.17, 0.105, 0.1, 16);
        oval(0x2fb383, 0.17, -0.025, 0.015, 0.13, 0.068, 0.075, 14);
        oval(0x157a62, 0.13, -0.085, -0.01, 0.13, 0.035, 0.06, 12);
        for (const [r0, l] of [
          [2.55, 0.44],
          [3.05, 0.36],
          [3.7, 0.3],
        ])
          at(
            -0.06,
            0,
            0.0,
            () => {
              carve(
                0x127259,
                [
                  [0.02, -0.05],
                  [0.02, 0.05],
                  [l * 0.6, 0.045],
                  [l, 0.0],
                  [l * 0.55, -0.04],
                ],
                -0.02,
                0.05,
                0.02,
                0x35bd87,
              );
              line(gold, 0.034, 0.016, [0.05, 0], [l * 0.82, 0]);
            },
            { roll: r0 },
          );
        oval(gold, 0.075, 0.035, 0.09, 0.037, 0.024, 0.018, 10);
        oval(night, 0.085, 0.035, 0.106, 0.012, 0.02, 0.008, 8);
        for (const x of [0.21, 0.15])
          index.push(
            vertex(x - 0.012, -0.055, 0.075, ivory),
            vertex(x + 0.012, -0.055, 0.075, ivory),
            vertex(x, -0.1, 0.075, ivory),
          );
      },
      { roll: -0.12, scale: 1.12 },
    );
  }

  // Eight ribbons on a gilded rail. Each carries its own badge.
  function ribbons() {
    at(mid, 1.42, 1.93, () => {
      tube(brass, 0.038, (t) => [-2.42 + 4.84 * t, 0, 0], 2, 12);
      for (const s of sides) {
        oval(gold, s * 2.47, 0, 0, 0.085, 0.085, 0.085, 14);
        tube(brass, 0.03, (t) => [s * 1.98, -0.02 * t, -0.5 * t], 1, 8);
      }
      enamel.forEach((b, i) =>
        at((i < 4 ? -1 : 1) * (i < 4 ? 2.28 - i * 0.455 : 0.915 + (i - 4) * 0.455), 0, 0, () => {
          const w = 0.185,
            L = 0.43,
            dark = mix(b.cloth, night, 0.33);
          const drape = (x, t) =>
            0.052 + 0.03 * sin(t * 3 + i) + 0.014 * sin((x / w) * 4.6 + i * 1.3) * (1 - 0.3 * t);
          // Cloth passes over the rail, then narrows to a gold ring.
          const bands = [
            [-1, -0.82, gold],
            [-0.82, -0.36, b.cloth],
            [-0.36, 0.36, b.trim],
            [0.36, 0.82, b.cloth],
            [0.82, 1, gold],
          ];
          for (const [u0, u1, c] of bands)
            for (let k = 0; k <= 10; k++) {
              const t = k / 10,
                y = t < 0.2 ? 0.045 * sin(half * (1 - t / 0.2)) - 0.02 * t : (-(t - 0.2) / 0.8) * L;
              const taper = t > 0.72 ? 1 - 0.72 * ((t - 0.72) / 0.28) : 1;
              for (const [e, q] of [u0, (u0 + u1) / 2, u1].entries()) {
                const x = q * w,
                  z = t < 0.2 ? 0.052 * sin((t / 0.2) * half) + 0.008 : drape(x, t);
                const id = vertex(
                  x * taper,
                  y,
                  z,
                  c,
                  0.86 + 0.2 * cos((x / w) * 4.6 + i * 1.3) + (t < 0.25 ? 0.08 : 0),
                  -0.35 * cos((x / w) * 4.6 + i * 1.3),
                  t < 0.2 ? 1 - t * 4 : 0.12,
                  1,
                );
                if (k && e) quad(id - 4, id - 3, id, id - 1);
              }
            }
          for (const s of sides)
            at(0, -L + 0.06, 0.03, () =>
              carve(
                s > 0 ? dark : b.cloth,
                [
                  [0, 0],
                  [s * 0.1, 0],
                  [s * 0.2, -0.3],
                  [s * 0.125, -0.25],
                  [s * 0.07, -0.33],
                ],
                0,
                0.018,
                0.006,
              ),
            );
          hoop(gold, 0, -L - 0.015, 0.1, 0.045, 0.014, 16);
          at(
            0,
            -L - 0.21,
            0.09,
            () => {
              b.draw();
            },
            { scale: 0.186, pitch: -0.32 },
          );
        }),
      );
    });
    finish("Eight badge ribbons on the gilded rail");
  }

  /* -------------------------------------------------- induction machine */
  function machine() {
    at(mid, 0, 3.42, () => {
      // Dais and turned foot, kept inside the three solid tiles.
      slab(bronze, 0, 0, 0, 2.52, 0.07, 2.02, 0.55, 0.03);
      slab(night, 0, 0.06, 0, 2.38, 0.1, 1.9, 0.5, 0.03);
      slab(brass, 0, 0.15, 0, 2.2, 0.05, 1.76, 0.46, 0.02);
      slab(ivory, 0, 0.19, 0, 2.1, 0.5, 1.66, 0.42, 0.09);
      for (let i = 0; i < 9; i++)
        panel(
          i === 8 ? ember : i % 2 ? ice : deep,
          -0.49 + i * 0.122,
          0.43,
          0.825,
          0.085,
          0.11,
          0.05,
          0.025,
          0.015,
        );
      panel(night, 0, 0.43, 0.805, 1.24, 0.2, 0.06, 0.06, 0.02);
      for (const s of sides)
        at(s * 0.8, 0.43, 0.815, () => {
          ring(brass, 0, 0, 0.012, 0, 0.085, 0, tau, 20);
          ring(night, 0, 0, 0.02, 0, 0.064, 0, tau, 20);
          line(ember, 0.026, 0.014, [0, -0.01], [s * 0.03, 0.045]);
        });
      slab(brass, 0, 0.67, 0, 2.18, 0.06, 1.72, 0.45, 0.025);
      // Raked cream deck between brass cheeks.
      at(0, 0.73, 0.82, () => {
        const D = 1.24,
          rise = 0.5,
          tilt = atan2(rise, D),
          len = hypot(D, rise);
        for (const s of sides) {
          at(
            s * 0.98,
            0,
            0,
            () =>
              carve(
                brass,
                [
                  [-0.0, 0],
                  [0, 0.1],
                  [-D, rise + 0.12],
                  [-D - 0.24, rise + 0.12],
                  [-D - 0.28, 0],
                ].map(([z, y]) => [z * s, y]),
                -0.06,
                0.13,
                0.035,
                gold,
              ),
            { yaw: -s * half },
          );
        }
        quad(
          vertex(-0.93, 0, 0, stone, 0.8),
          vertex(0.93, 0, 0, stone, 0.8),
          vertex(0.93, 0.05, 0, ivory),
          vertex(-0.93, 0.05, 0, ivory),
        );
        at(
          0,
          0.05,
          0,
          () => {
            // Local x across, y up the slope, z out of the deck.
            panel(ivory, 0, len / 2, -0.05, 1.9, len, 0.12, 0.08, 0.04);
            panel(brass, 0, len / 2 + 0.0, 0.012, 1.72, len - 0.16, 0.035, 0.16, 0.015);
            panel(wine, 0, len / 2 + 0.0, 0.022, 1.64, len - 0.24, 0.035, 0.13, 0.012, 0x9d1c38);
            for (let i = 0; i < 6; i++) socket(-0.53 + (i % 3) * 0.53, i < 3 ? 0.94 : 0.4, i);
            // Traces converge on the lens at the head of the deck.
            for (let i = 0; i < 3; i++) {
              const x = -0.53 + i * 0.53;
              line(gold, 0.044, 0.022, [x, 0.62], [x, 0.72]);
              line(gold, 0.044, 0.022, [x, 1.16], [x * 0.5, 1.25]);
            }
            for (const s of sides) line(gold, 0.044, 0.022, [0, 0.67], [s * 0.53, 0.67]);
            star(gold, 0, 0.67, 0.046, 0.085, 0.035, 4, 0.02, bronze);
          },
          { pitch: tilt - half },
        );
      });
      // Light well behind the deck: spun ring, twelve stars and the lens.
      slab(ivory, 0, 0.7, -0.62, 1.62, 0.56, 0.46, 0.2, 0.07);
      slab(brass, 0, 1.24, -0.62, 1.36, 0.07, 0.42, 0.18, 0.025);
      at(
        0,
        1.56,
        -0.66,
        () => {
          for (const s of sides) panel(bronze, s * 0.33, -0.36, -0.02, 0.13, 0.3, 0.2, 0.05, 0.03);
          at(
            0,
            0,
            0,
            () => {
              turn(
                brass,
                0,
                0,
                0,
                [
                  [0.3, -0.09],
                  [0.56, -0.1],
                  [0.62, -0.05, bronze],
                  [0.62, 0.05, night],
                  [0.58, 0.095, gold],
                  [0.52, 0.11, brass],
                  [0.49, 0.06, bronze],
                  [0.46, 0.055, night],
                  [0.4, 0.05, indigo],
                  [0.37, 0.09, gold],
                  [0.33, 0.08],
                  [0.3, 0.02, night],
                ],
                48,
              );
            },
            { pitch: half },
          );
          for (let i = 0; i < 12; i++) {
            const a = (tau * i) / 12;
            star(ivory, 0.43 * cos(a), 0.43 * sin(a), 0.062, 0.034, 0.015, 4, 0.012, stone, a);
            oval(gold, 0.59 * cos(a + PI / 12), 0.59 * sin(a + PI / 12), 0.085, 0.018);
          }
          // Convex glass with a deep cobalt edge and a pearl core. Seat the
          // existing glints on the curved face instead of stacking flat discs.
          at(
            0,
            0,
            0,
            () =>
              turn(
                deep,
                0,
                0,
                0,
                [
                  [0.305, 0.02],
                  [0.28, 0.058, lamp(0.02, 0.21, 0.72)],
                  [0.21, 0.087, deep],
                  [0.135, 0.102, ice],
                  [0.055, 0.109, frost],
                  [0, 0.11, frost],
                ],
                40,
              ),
            { pitch: half },
          );
          star(frost, 0, 0, 0.083, 0.23, 0.05, 4, 0.042, frost);
          star(flame, 0, 0, 0.103, 0.11, 0.026, 4, 0.026, flame, PI / 4);
          for (const [a, l] of [
            [2.2, 0.05],
            [2.58, 0.025],
          ])
            ring(frost, 0, 0, 0.067, 0.248, 0.273, a, a + l * 6, 8);
          at(0, 0.6, 0, () => {
            turn(
              brass,
              0,
              0,
              0,
              [
                [0.13, -0.03],
                [0.14, 0.02],
                [0.07, 0.06],
                [0.05, 0.1],
              ],
              16,
            );
            oval(flame, 0, 0.13, 0, 0.05, 0.055, 0.05, 12);
          });
        },
        { pitch: -0.42, scale: 0.92 },
      );
      // Four induction pods, as on the cartridge, on ribbed brass arms.
      for (const s of sides)
        for (const z of [-0.34, 0.34]) {
          tube(bronze, 0.05, (t) => [s * (0.98 + 0.27 * t), 0.46 + 0.2 * sin(t * half), z], 8, 10);
          at(s * 1.24, 0.44, z, () => {
            turn(
              brass,
              0,
              0,
              0,
              [
                [0.07, 0],
                [0.15, 0.03],
                [0.17, 0.08],
                [0.17, 0.13],
                [0.14, 0.16],
              ],
              20,
            );
            for (let k = 0; k < 4; k++)
              turn(
                k % 2 ? gold : ember,
                0,
                0.165 + k * 0.052,
                0,
                [
                  [0.112, 0],
                  [0.142, 0.013],
                  [0.142, 0.034],
                  [0.112, 0.047],
                ],
                20,
              );
            turn(
              brass,
              0,
              0.37,
              0,
              [
                [0.15, 0, bronze],
                [0.16, 0.03, gold],
                [0.15, 0.06, night],
                [0.12, 0.105, deep],
                [0.07, 0.15, ice],
                [0.001, 0.165, frost],
              ],
              20,
            );
            oval(ice, 0, 0.56, 0, 0.04, 0.045, 0.04, 10);
          });
        }
      // Cloth-wrapped mains run back to the plinth.
      for (const s of sides)
        for (const k of [0, 1])
          tube(
            k ? crimson : slate,
            0.045,
            (t) => [s * (0.55 + k * 0.16 + 0.12 * sin(t * PI)), 0.13 + 0.28 * sin(t * PI), -0.78 - 0.5 * t],
            12,
            8,
            (t) => (round(t * 24) % 4 ? (k ? crimson : slate) : gold),
          );
      function socket(x, y, i) {
        at(x, y, 0.038, () => {
          at(
            0,
            0,
            0,
            () =>
              turn(
                brass,
                0,
                0,
                0,
                [
                  [0.225, 0],
                  [0.225, 0.035],
                  [0.2, 0.06],
                  [0.175, 0.06],
                  [0.158, 0.03],
                ],
                32,
              ),
            { pitch: half },
          );
          ring(night, 0, 0, 0.012, 0, 0.168, 0, tau, 28);
          // An empty cradle, split like a ball: enamel above, pearl below.
          ring(coral, 0, 0, 0.018, 0.105, 0.155, 0.16, PI - 0.16, 18);
          ring(ivory, 0, 0, 0.018, 0.105, 0.155, PI + 0.16, tau - 0.16, 18);
          ring(deep, 0, 0, 0.018, 0, 0.092, 0, tau, 24);
          ring(ice, 0, 0, 0.023, 0.045, 0.072, 0, tau, 24);
          ring(frost, 0, 0, 0.023, 0, 0.028, 0, tau, 14);
          for (const a of [half, half + tau / 3, half - tau / 3])
            at(
              0.19 * cos(a),
              0.19 * sin(a),
              0.05,
              () => panel(gold, 0, 0, 0.015, 0.05, 0.075, 0.06, 0.02, 0.015),
              { roll: a - half },
            );
          panel(flame, 0, -0.262, 0.012, 0.1, 0.024, 0.014, 0.01, 0.004);
        });
      }
    });
    finish("Induction machine • six empty cradles and light well");
  }

  /* ------------------------------------------------------ south threshold */
  function south() {
    for (const s of sides) {
      at(mid + s * 4.7, 0, 16.02, () => {
        slab(umber, 0, -0.26, 0.06, 4.62, 0.28, 0.82, 0.08, 0.03);
        slab(indigo, 0, 0.0, 0.04, 4.46, 0.22, 0.6, 0.07, 0.02);
        slab(brass, 0, 0.2, 0.04, 4.52, 0.04, 0.66, 0.08, 0.015);
        slab(ivory, 0, 0.235, 0.04, 4.58, 0.1, 0.72, 0.1, 0.045);
        for (let i = 0; i < 7; i++)
          flat(-1.86 + i * 0.62, 0.338, 0.04, () =>
            star(i % 2 ? gold : crimson, 0, 0, 0, i % 2 ? 0.13 : 0.09, 0.045, 4, 0.02, i % 2 ? bronze : wine),
          );
      });
      // Door lamps stand on the solid tiles beside the threshold.
      at(mid + s * 2.2, 0, 16.12, () => {
        slab(ivory, 0, 0, 0, 0.72, 0.42, 0.74, 0.12, 0.05);
        slab(brass, 0, 0.4, 0, 0.62, 0.05, 0.64, 0.1, 0.02);
        turn(
          bronze,
          0,
          0.44,
          0,
          [
            [0.23, 0],
            [0.24, 0.05],
            [0.17, 0.08],
          ],
          20,
        );
        // Amber blown glass in bowed ribs, with a scalloped spun hood.
        turn(
          flame,
          0,
          0.5,
          0,
          [
            [0.15, 0, ember],
            [0.22, 0.13, flame],
            [0.225, 0.22, lamp(2.5, 2.1, 1.22)],
            [0.185, 0.34, flame],
            [0.13, 0.4, ember],
          ],
          24,
        );
        for (let i = 0; i < 6; i++) {
          const a = (tau * i) / 6;
          tube(
            brass,
            0.017,
            (t) => {
              const r = 0.17 - 0.02 * t + 0.09 * sin(PI * t);
              return [r * cos(a), 0.51 + 0.39 * t, r * sin(a)];
            },
            8,
            5,
          );
        }
        turn(
          brass,
          0,
          0.86,
          0,
          [
            [0.18, 0, bronze],
            [0.292, 0.012, gold],
            [0.29, 0.04],
            [0.21, 0.066, night],
            [0.125, 0.14, indigo],
            [0.09, 0.155, gold],
            [0.054, 0.19],
          ],
          36,
          0,
          tau,
          6,
          0.12,
        );
        oval(flame, 0, 1.075, 0, 0.055, 0.082, 0.055, 12);
      });
    }
    // Two shallow treads descend out of the hall under the runner.
    slab(ivory, mid, -0.17, 16.92, 3.5, 0.15, 0.62, 0.08, 0.04);
    slab(stone, mid, -0.34, 17.42, 3.8, 0.16, 0.6, 0.08, 0.04);
    // Fold the runner over both stone noses. Sample across the width so
    // the amber light stays at the two ends of each tread.
    const folds = [
      [16.62, 0.016, 1, 0],
      [16.68, -0.01, 1, 0],
      [17.216, -0.01, 1, 0],
      [17.245, -0.034, 0.52, 0.85],
      [17.245, -0.15, 0, 1],
      [17.27, -0.17, 1, 0],
      [17.716, -0.17, 1, 0],
      [17.745, -0.194, 0.52, 0.85],
      [17.745, -0.33, 0, 1],
    ];
    for (const [left, right, yarn] of [
      [-1.55, -1.27, wine],
      [-1.27, -1.21, gold],
      [-1.21, 1.21, crimson],
      [1.21, 1.27, gold],
      [1.27, 1.55, wine],
    ]) {
      const steps = Math.ceil((right - left) / 0.2);
      for (let i = 0; i <= steps; i++) {
        const x = mid + left + ((right - left) * i) / steps;
        for (const [j, [z, y, ny, nz]] of folds.entries()) {
          const k = vertex(x, y, z, yarn, 0.66 + 0.34 * ny, 0, ny, nz);
          if (i && j) quad(k - folds.length - 1, k - folds.length, k, k - 1);
        }
      }
    }
    for (const s of sides)
      at(
        mid + s * 6.75,
        0,
        15.62,
        () => {
          slab(umber, 0, -0.25, 0.06, 1.75, 0.27, 0.72, 0.06, 0.03);
          slab(indigo, 0, 0, 0.04, 1.5, 0.22, 0.5, 0.06, 0.02);
          slab(brass, 0, 0.2, 0.04, 1.54, 0.04, 0.56, 0.07, 0.015);
          slab(ivory, 0, 0.235, 0.04, 1.6, 0.1, 0.62, 0.1, 0.045);
        },
        { yaw: s * 0.78 },
      );
    finish("South parapet and descending threshold");
  }

  /* --------------------------------------------- laurels, flowers, motes */
  function garden() {
    // Planted urns occupy the closed corners beside the canted panels.
    for (const s of sides)
      at(
        mid + s * 5.9,
        0.01,
        2.1,
        () => {
          turn(
            ivory,
            0,
            0,
            0,
            [
              [0.25, 0],
              [0.27, 0.05],
              [0.17, 0.1],
              [0.15, 0.16],
              [0.3, 0.28],
              [0.4, 0.46],
              [0.41, 0.58],
              [0.46, 0.61],
              [0.46, 0.68],
              [0.36, 0.69],
            ],
            28,
          );
          turn(
            brass,
            0,
            0.5,
            0,
            [
              [0.4, 0],
              [0.425, 0.02],
              [0.425, 0.05],
              [0.41, 0.07],
            ],
            28,
          );
          turn(
            umber,
            0,
            0.66,
            0,
            [
              [0.37, 0],
              [0.001, 0.02],
            ],
            16,
          );
          for (let i = 0; i < 4; i++) {
            const a = i * half + PI / 4;
            at(0.37 * cos(a), 0.42, 0.37 * sin(a), () => star(gold, 0, 0, 0, 0.08, 0.034, 5, 0.025, bronze), {
              yaw: half - a,
            });
          }
          tube(0x7c5136, 0.045, (t) => [0.03 * sin(t * 6), 0.66 + 0.75 * t, 0], 6, 8);
          // Clipped laurel: an even shell of folded leaves over a dark core.
          const ball = (y, r, count) => {
            oval(0x1a5a3c, 0, y, 0, r * 0.84, r * 0.84, r * 0.84, 16);
            for (let i = 0; i < count; i++) {
              const v = 1 - (2 * (i + 0.5)) / count,
                a = i * 2.39996,
                q = sqrt(1 - v * v),
                nx = q * cos(a),
                nz = q * sin(a);
              if (nz < -0.55) continue;
              at(
                nx * r * 0.82,
                y + v * r * 0.82,
                nz * r * 0.82,
                () => {
                  const c = v > 0.25 ? (i % 3 ? leafy : lime) : i % 3 ? 0x2f8a45 : jade;
                  leaf(
                    c,
                    0,
                    -0.04,
                    0,
                    half + (random() - 0.5) * 1.7,
                    r * 0.5,
                    r * 0.13,
                    0.045,
                    v > 0 ? lime : leafy,
                  );
                },
                { yaw: atan2(nx, nz), pitch: -Math.asin(v) + 0.42 },
              );
            }
          };
          ball(1.12, 0.43, 150);
          ball(1.72, 0.29, 90);
          for (let i = 0; i < 15; i++) {
            const a = i * 2.4,
              r = i % 2 ? 0.39 : 0.33,
              x = r * cos(a),
              z = r * sin(a),
              c = [coral, 0xffd0dc, gold, 0xf787ad][i % 4];
            at(
              x,
              0.73 + 0.03 * (i % 3),
              z,
              () => {
                for (let k = 0; k < 6; k++)
                  leaf(c, 0, 0, 0, (tau * k) / 6, 0.085, 0.032, 0.02, mix(c, ivory, 0.5));
                oval(gold, 0, 0, 0.02, 0.022, 0.022, 0.016, 7);
              },
              { yaw: half - a, pitch: -0.85 },
            );
            leaf3(x, z, a);
          }
          function leaf3(x, z, a) {
            at(
              x * 1.05,
              0.69,
              z * 1.05,
              () => leaf(leafy, 0, 0, 0, -half + 0.3 * sin(a * 7), 0.2, 0.05, 0.04, lime),
              { yaw: half - a, pitch: -0.4 },
            );
          }
        },
        { scale: 0.8 },
      );
    // Gilt dust drifting inside the light that crosses the machine.
    for (let i = 0, made = 0; i < 900 && made < 34; i++) {
      const x = 2.4 + 8.4 * random(),
        y = 1.5 + 2.2 * random(),
        z = 1.9 + 2.4 * random();
      if (sunbeam(x, y, z) < 0.8 || (abs(x - mid) < 1.4 && y < 2.4)) continue;
      const r = 0.006 + 0.008 * random();
      made++;
      at(
        x,
        y,
        z,
        () => {
          for (const s of sides) {
            const k = vertex(-r, 0, 0, flame);
            index.push(k, vertex(r, 0, 0, flame), vertex(0, s * r * 1.5, 0, flame));
          }
        },
        { pitch: -0.7, roll: random() * 3 },
      );
    }
    finish("Laurel urns and sunlit dust");
  }
}
