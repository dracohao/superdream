/**
 * Shared joinery for the five League chambers (16.0 to 16.4). It has no map
 * dispatch. Each room imports the tools, brings its own palette and authors its
 * own architecture. Everything between two finish() calls becomes one opaque
 * vertex-colour mesh.
 *
 * Units are tiles, +Y is up. Drawing tools with an outline work in the local
 * XY plane and face +Z. Use flat() to lay the same work on the floor, where
 * local +Y points north. Colours above 1 read as light.
 */
import * as T from "three";

const { PI, sin, cos, abs, min, max, hypot, floor } = Math;
export const tau = 2 * PI,
  half = PI / 2,
  sides = [-1, 1];
export const range = (n, f) => Array.from({ length: n }, (_, i) => f(i));
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (x, a = 0, b = 1) => max(a, min(b, x));
export const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const polar = (a, r, x = 0, y = 0) => [x + r * cos(a), y + r * sin(a)];
export const tint = (c, k) => new T.Color(c).multiplyScalar(k);
export const mix = (a, b, t) => new T.Color(a).lerp(new T.Color(b), clamp(t));
// One packing step of the region archive. Inlays rise in these increments
// and always stay below the .012 foot offset.
export const step = 1 / 768;

// Metals shared with the League arena.
export const umber = 0x532734,
  bronze = 0x98532c,
  copper = 0xc06b33,
  gold = 0xf0a74a,
  gilt = 0xffdb86;

export function leagueKit({ root, random }) {
  const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  const metals = new Set([umber, bronze, copper, gold, gilt]);
  const rand = (a = 0, b = 1) => a + (b - a) * random();
  const pick = (a) => a[floor(random() * a.length)];
  const vary = (c, k = 0.08) => tint(c, rand(1 - k, 1 + k));
  let pos = [],
    nor = [],
    rgb = [],
    idx = [];
  let frame = new T.Matrix4(),
    turnN = new T.Matrix3();
  const p = new T.Vector3(),
    q = new T.Vector3(),
    color = new T.Color();

  function local(x, y, z, draw, { yaw = 0, pitch = 0, roll = 0, scale = 1 } = {}) {
    const saved = frame,
      savedN = turnN;
    const s = Array.isArray(scale) ? scale : [scale, scale, scale];
    frame = new T.Matrix4()
      .makeRotationFromEuler(new T.Euler(pitch, yaw, roll, "YXZ"))
      .scale(new T.Vector3(...s))
      .setPosition(x, y, z)
      .premultiply(saved);
    turnN = new T.Matrix3().getNormalMatrix(frame);
    draw();
    frame = saved;
    turnN = savedN;
  }
  const flat = (x, y, z, draw, roll = 0) => local(x, y, z, draw, { pitch: -half, roll });
  const mirror = (x, draw) => {
    for (const s of sides) local(x, 0, 0, () => draw(s), { scale: [s, 1, 1] });
  };

  function v(a, n, c, k = 1) {
    p.set(a[0], a[1], a[2]).applyMatrix4(frame);
    q.set(n[0], n[1], n[2]).applyMatrix3(turnN).normalize();
    pos.push(p.x, p.y, p.z);
    nor.push(q.x, q.y, q.z);
    color.set(c);
    let light = k * (0.94 + 0.05 * q.y + 0.04 * q.z);
    if (metals.has(c)) light *= 0.76 + 0.8 * max(0, cos(5.5 * q.x + 3.4 * q.z - 2.1 * q.y)) ** 5;
    rgb.push(min(2.5, color.r * light), min(2.5, color.g * light), min(2.5, color.b * light));
    return pos.length / 3 - 1;
  }
  function normal(pts) {
    const n = [0, 0, 0];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i],
        b = pts[(i + 1) % pts.length];
      n[0] += (a[1] - b[1]) * (a[2] + b[2]);
      n[1] += (a[2] - b[2]) * (a[0] + b[0]);
      n[2] += (a[0] - b[0]) * (a[1] + b[1]);
    }
    const l = hypot(...n);
    return l > 1e-12 ? n.map((x) => x / l) : [0, 1, 0];
  }
  // A convex facet, counter-clockwise from the outside.
  function face(c, pts, n = normal(pts)) {
    const many = Array.isArray(c);
    const id = pts.map((a, i) => v(a, Array.isArray(n[0]) ? n[i] : n, many ? c[i] : c));
    for (let i = 2; i < id.length; i++) idx.push(id[0], id[i - 1], id[i]);
  }
  const area = (o) =>
    o.reduce((s, [x, y], i) => {
      const b = o[(i + 1) % o.length];
      return s + x * b[1] - b[0] * y;
    }, 0) / 2;
  const ccw = (o) => (area(o) < 0 ? [...o].reverse() : o);
  // A flat figure of any outline.
  function shape(c, outline, z = 0) {
    const o = ccw(outline),
      many = typeof c === "function";
    const id = o.map(([x, y]) => v([x, y, z], [0, 0, 1], many ? c(x, y) : c));
    for (const [a, b, d] of T.ShapeUtils.triangulateShape(
      o.map((a) => new T.Vector2(...a)),
      [],
    ))
      idx.push(id[a], id[b], id[d]);
  }
  function inset(o, d) {
    return o.map(([x, y], i) => {
      const a = o[(i + o.length - 1) % o.length],
        b = o[(i + 1) % o.length];
      const l = hypot(x - a[0], y - a[1]) || 1,
        m = hypot(b[0] - x, b[1] - y) || 1;
      const u = [-(y - a[1]) / l, (x - a[0]) / l],
        w = [-(b[1] - y) / m, (b[0] - x) / m];
      const k = d / max(0.35, 1 + u[0] * w[0] + u[1] * w[1]);
      return [x + (u[0] + w[0]) * k, y + (u[1] + w[1]) * k];
    });
  }
  // Extrude an outline from z back by depth, with a chamfered front edge.
  function cut(
    c,
    outline,
    z,
    depth,
    bevel = 0.03,
    { side = tint(c, 0.62), edge = tint(c, 1.12), front = c } = {},
  ) {
    const o = ccw(outline),
      t = inset(o, bevel);
    shape(front, t, z);
    for (let i = 0; i < o.length; i++) {
      const j = (i + 1) % o.length,
        a = o[i],
        b = o[j],
        u = t[i],
        w = t[j];
      if (bevel)
        face(edge, [
          [...a, z - bevel],
          [...b, z - bevel],
          [...w, z],
          [...u, z],
        ]);
      if (depth > bevel)
        face(
          [tint(side, 0.8), tint(side, 0.8), side, side],
          [
            [...a, z - depth],
            [...b, z - depth],
            [...b, z - bevel],
            [...a, z - bevel],
          ],
        );
    }
  }
  const rect = (x, y, w, h, r = 0) =>
    r
      ? [
          [x - w / 2 + r, y - h / 2],
          [x + w / 2 - r, y - h / 2],
          [x + w / 2, y - h / 2 + r],
          [x + w / 2, y + h / 2 - r],
          [x + w / 2 - r, y + h / 2],
          [x - w / 2 + r, y + h / 2],
          [x - w / 2, y + h / 2 - r],
          [x - w / 2, y - h / 2 + r],
        ]
      : [
          [x - w / 2, y - h / 2],
          [x + w / 2, y - h / 2],
          [x + w / 2, y + h / 2],
          [x - w / 2, y + h / 2],
        ];
  const panel = (c, x, y, z, w, h, d, bevel, more) => cut(c, rect(x, y, w, h), z, d, bevel, more);
  // A block standing on y, centered in plan. Its vertical edges are cut too.
  function block(
    c,
    x,
    y,
    z,
    w,
    h,
    d,
    { bevel = min(0.045, w * 0.2, d * 0.2, h * 0.4), corner = bevel, ...more } = {},
  ) {
    flat(x, y, z, () => cut(c, rect(0, 0, w, d, corner), h, h, bevel, { edge: tint(c, 1.2), ...more }));
  }
  function kite(c, x, y, z, w, h, d = 0) {
    const o = [
      [x, y - h],
      [x + w, y],
      [x, y + h],
      [x - w, y],
    ];
    if (!d) return shape(c, o, z);
    const top = [x, y, z + d];
    [0.62, 1.04, 1.3, 0.84].forEach((k, i) => face(tint(c, k), [[...o[i], z], [...o[(i + 1) % 4], z], top]));
  }
  const starOutline = (r, inner = 0.3, n = 4, x = 0, y = 0, sx = 1) =>
    range(2 * n, (i) => {
      const a = half + (i * PI) / n,
        k = i % 2 ? r * inner : r;
      return [x + sx * k * cos(a), y + k * sin(a)];
    });
  function star(c, x, y, z, r, inner, n, sx) {
    shape(c, starOutline(r, inner, n, x, y, sx), z);
  }
  function disc(c, r, z, x = 0, y = 0, n = 32, rim = c) {
    const m = v([x, y, z], [0, 0, 1], c),
      first = pos.length / 3;
    for (let i = 0; i < n; i++) v([...polar((i * tau) / n, r, x, y), z], [0, 0, 1], rim);
    for (let i = 0; i < n; i++) idx.push(m, first + i, first + ((i + 1) % n));
  }
  function band(c, r, R, z, a = 0, b = tau, n = 64, d = c) {
    const first = pos.length / 3;
    for (let i = 0; i <= n; i++)
      for (const [k, hue] of [
        [r, c],
        [R, d],
      ])
        v([...polar(lerp(a, b, i / n), k), z], [0, 0, 1], hue);
    for (let i = 0; i < n; i++) {
      const k = first + 2 * i;
      idx.push(k, k + 1, k + 3, k, k + 3, k + 2);
    }
  }
  // A mitred stroke. Widths may taper along the path.
  function ribbon(c, path, width, z = 0, closed = false) {
    const n = path.length,
      ids = [];
    for (let i = 0; i < n; i++) {
      const a = path[closed ? (i + n - 1) % n : max(0, i - 1)],
        b = path[closed ? (i + 1) % n : min(n - 1, i + 1)],
        o = path[i];
      const l = hypot(o[0] - a[0], o[1] - a[1]) || 1,
        m = hypot(b[0] - o[0], b[1] - o[1]) || 1;
      let u = [(o[0] - a[0]) / l, (o[1] - a[1]) / l],
        w = [(b[0] - o[0]) / m, (b[1] - o[1]) / m];
      if (!closed && !i) u = w;
      if (!closed && i === n - 1) w = u;
      const k =
        (typeof width === "function" ? width(i / (n - 1)) : width) /
        2 /
        max(0.3, (1 + u[0] * w[0] + u[1] * w[1]) / 2) /
        2;
      const dx = -(u[1] + w[1]) * k,
        dy = (u[0] + w[0]) * k,
        hue = typeof c === "function" ? c(i / (n - 1)) : c;
      ids.push([v([o[0] - dx, o[1] - dy, z], [0, 0, 1], hue), v([o[0] + dx, o[1] + dy, z], [0, 0, 1], hue)]);
    }
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const [a, b] = ids[i],
        [d, e] = ids[(i + 1) % n];
      idx.push(a, d, e, a, e, b);
    }
  }
  // A moulding swept along an XY path. Profile rows are [offset, z, colour],
  // from the inside out. The offset points to the right of the direction.
  function mould(path, rows, closed = false) {
    const n = path.length,
      sidesAt = [],
      dirs = [];
    for (let i = 0; i < n; i++) {
      const a = path[i],
        b = path[(i + 1) % n],
        l = hypot(b[0] - a[0], b[1] - a[1]) || 1;
      dirs.push([(b[1] - a[1]) / l, -(b[0] - a[0]) / l]);
    }
    for (let i = 0; i < n; i++) {
      const u = closed || i ? dirs[(i + n - 1) % n] : dirs[0],
        w = closed || i < n - 1 ? dirs[i] : dirs[n - 2];
      const dot = u[0] * w[0] + u[1] * w[1],
        k = 1 / max(0.25, 1 + dot);
      sidesAt.push({ m: [(u[0] + w[0]) * k, (u[1] + w[1]) * k], u, w, soft: dot > 0.8 });
    }
    for (let j = 1; j < rows.length; j++) {
      const [o, z, c0] = rows[j - 1],
        [O, Z, c1 = c0] = rows[j],
        l = hypot(O - o, Z - z);
      if (l < 1e-6) continue;
      for (let i = 0; i < (closed ? n : n - 1); i++) {
        const k = (i + 1) % n,
          A = path[i],
          B = path[k],
          S = sidesAt[i],
          E = sidesAt[k];
        const nn = (s) => {
          const h = hypot(...s) || 1;
          return [((-(Z - z) / l) * s[0]) / h, ((-(Z - z) / l) * s[1]) / h, (O - o) / l];
        };
        const na = nn(S.soft ? S.m : dirs[i]),
          nb = nn(E.soft ? E.m : dirs[i]);
        face(
          [c0, c0, c1, c1],
          [
            [A[0] + S.m[0] * o, A[1] + S.m[1] * o, z],
            [B[0] + E.m[0] * o, B[1] + E.m[1] * o, z],
            [B[0] + E.m[0] * O, B[1] + E.m[1] * O, Z],
            [A[0] + S.m[0] * O, A[1] + S.m[1] * O, Z],
          ],
          [na, nb, nb, na],
        );
      }
    }
  }
  // Right jamb, head and left jamb. point > 0 lifts the crown to an ogive.
  function archPath(w, spring, { n = 18, point = 0, foot = 0 } = {}) {
    return [
      [w, foot],
      ...range(n + 1, (i) => {
        const a = (PI * i) / n,
          y = sin(a);
        return [w * cos(a), spring + w * y + point * w * (1 - abs(cos(a))) ** 2.2];
      }),
      [-w, foot],
    ];
  }
  // Turn [radius, height, colour] rows around Y, from the foot up.
  function lathe(x, y, z, rows, n = 20, { phase = 0, scale = 1 } = {}) {
    const segs = rows.slice(1).map(([R, H], i) => {
      const [r, h] = rows[i],
        l = hypot(R - r, H - h) || 1;
      return [(H - h) / l, -(R - r) / l];
    });
    const blend = (a, b) => (b && a[0] * b[0] + a[1] * b[1] > 0.72 ? [a[0] + b[0], a[1] + b[1]] : a);
    local(
      x,
      y,
      z,
      () =>
        segs.forEach((s, j) => {
          const [r, h, c0] = rows[j],
            [R, H, c1 = c0] = rows[j + 1];
          if (hypot(R - r, H - h) < 1e-6) return;
          const lo = blend(s, segs[j - 1]),
            hi = blend(s, segs[j + 1]),
            first = pos.length / 3;
          for (let i = 0; i <= n; i++) {
            const a = phase + (i * tau) / n,
              u = sin(a),
              w = cos(a);
            v([r * u, h, r * w], [lo[0] * u, lo[1], lo[0] * w], c0);
            v([R * u, H, R * w], [hi[0] * u, hi[1], hi[0] * w], c1);
          }
          for (let i = 0; i < n; i++) {
            const k = first + 2 * i;
            if (r) idx.push(k, k + 2, k + 3);
            if (R) idx.push(k, k + 3, k + 1);
          }
        }),
      { scale },
    );
  }
  const orb = (c, x, y, z, r, n = 14, squash = 1) =>
    lathe(
      x,
      y,
      z,
      range(9, (i) => {
        const a = (i * PI) / 8;
        return [r * sin(a), -r * squash * cos(a), tint(c, 0.82 + (0.3 * i) / 8)];
      }),
      n,
    );
  // Smooth patch. sample(u, v) returns [x, y, z, colour].
  function grid(nu, nv, sample, { flip = false } = {}) {
    const pts = range(nv + 1, (j) => range(nu + 1, (i) => sample(i / nu, j / nv, i, j)));
    const ids = pts.map((row, j) =>
      row.map((a, i) => {
        const l = pts[j][max(0, i - 1)],
          r = pts[j][min(nu, i + 1)],
          d = pts[max(0, j - 1)][i],
          u = pts[min(nv, j + 1)][i];
        const e = [r[0] - l[0], r[1] - l[1], r[2] - l[2]],
          f = [u[0] - d[0], u[1] - d[1], u[2] - d[2]],
          s = flip ? -1 : 1;
        let n = [
          s * (e[1] * f[2] - e[2] * f[1]),
          s * (e[2] * f[0] - e[0] * f[2]),
          s * (e[0] * f[1] - e[1] * f[0]),
        ];
        if (hypot(...n) < 1e-9) n = [0, 1, 0];
        return v(a, n, a[3]);
      }),
    );
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++)
        idx.push(ids[j][i], ids[j][i + 1], ids[j + 1][i + 1], ids[j][i], ids[j + 1][i + 1], ids[j + 1][i]);
  }
  // A tapering limb through 3D points. radius and colour may be functions of t.
  function tube(c, path, radius, { n = 14, m = 7, squash = 1 } = {}) {
    const curve =
      path.length > 2
        ? new T.CatmullRomCurve3(path.map((a) => new T.Vector3(...a)))
        : new T.LineCurve3(...path.map((a) => new T.Vector3(...a)));
    const count = path.length > 2 ? n : 1,
      f = curve.computeFrenetFrames(count, false),
      rows = [];
    for (let i = 0; i <= count; i++) {
      const o = curve.getPoint(i / count),
        r = typeof radius === "function" ? radius(i / count) : radius;
      const hue = typeof c === "function" ? c(i / count) : c,
        N = f.normals[i],
        B = f.binormals[i];
      rows.push(
        range(m, (k) => {
          const a = (tau * k) / m,
            u = cos(a),
            w = sin(a) * squash;
          const d = [u * N.x + w * B.x, u * N.y + w * B.y, u * N.z + w * B.z];
          return v([o.x + r * d[0], o.y + r * d[1], o.z + r * d[2]], d, hue);
        }),
      );
      if (i)
        for (let k = 0; k < m; k++) {
          const a = rows[i - 1],
            b = rows[i],
            l = (k + 1) % m;
          idx.push(a[k], a[l], b[l], a[k], b[l], b[k]);
        }
    }
  }
  // Folded petal or leaf with a raised, lighter midrib.
  function petal(x, y, z, a, length, width, lift, c, tip = c, curl = 0.3) {
    const u = cos(a),
      w = sin(a),
      at = (t, s, h) => [x + u * t * length - w * s, y + h, z + w * t * length + u * s];
    const base = at(0, 0, 0),
      l = at(0.52, width, lift * 0.72),
      r = at(0.52, -width, lift * 0.72),
      m = at(0.55, 0, lift * 0.58),
      e = at(1, 0, lift * (1 - curl));
    face([tint(c, 0.7), c, tint(c, 0.92)], [base, m, l]);
    face([tint(c, 0.7), tint(c, 0.86), c], [base, r, m]);
    face([c, tip, c], [m, e, l]);
    face([tint(c, 0.92), tint(c, 0.9), tip], [m, r, e]);
  }
  function flower(x, y, z, r, c, heart = gilt, petals = 8, rows = 2) {
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < petals; i++)
        petal(
          x,
          y + j * r * 0.16,
          z,
          ((i + j * 0.5) * tau) / petals,
          r * (1 - 0.3 * j),
          r * 0.3,
          r * (0.22 + 0.42 * j),
          tint(c, 0.84 + 0.16 * j),
          tint(c, 1.18),
        );
    lathe(
      x,
      y + r * 0.2 * rows,
      z,
      [
        [r * 0.24, 0, heart],
        [r * 0.15, r * 0.15, heart],
        [0, r * 0.18, heart],
      ],
      7,
    );
  }
  function lotus(x, y, z, r, c, tip, glow) {
    for (const [n, k, up] of [
      [9, 1, 0.3],
      [8, 0.82, 0.62],
      [6, 0.52, 0.82],
    ])
      for (let i = 0; i < n; i++)
        petal(x, y, z, ((i + k * 3) * tau) / n, r * k, r * 0.25, r * up, c, tip, -0.12);
    lathe(
      x,
      y + r * 0.1,
      z,
      [
        [r * 0.2, 0, glow],
        [r * 0.24, r * 0.2, glow],
        [0, r * 0.27, glow],
      ],
      8,
    );
  }
  function pad(x, y, z, r, a, c, edge) {
    const first = pos.length / 3,
      n = 16;
    v([x, y, z], [0, 1, 0], edge);
    for (let i = 0; i <= n; i++) {
      const t = a + 0.2 + ((tau - 0.4) * i) / n;
      v(
        [x + r * cos(t), y + 0.014 + 0.02 * (i % 2), z + r * sin(t)],
        [cos(t) * 0.3, 1, sin(t) * 0.3],
        i % 2 ? c : tint(c, 0.82),
      );
    }
    for (let i = 1; i <= n; i++) idx.push(first, first + i + 1, first + i);
  }
  // Six-sided shard. Each plane has its own value, with a bright broken tip.
  function crystal(
    x,
    y,
    z,
    r,
    h,
    c,
    { lean = [0, 0], n = 6, tip = tint(c, 1.7), foot = tint(c, 0.5), turn = rand(0, tau) } = {},
  ) {
    const k = range(n, (i) => rand(0.84, 1.14)),
      at = (i, t, s) => {
        const a = turn + (i * tau) / n;
        return [
          x + lean[0] * t + r * s * k[i % n] * cos(a),
          y + h * t,
          z + lean[1] * t - r * s * k[i % n] * sin(a),
        ];
      },
      top = range(n, () => rand(0.66, 0.84)),
      apex = [x + lean[0] + r * 0.16, y + h, z + lean[1]];
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n,
        g = [0.78, 1.12, 0.92, 1.24, 0.84, 1.04][i % 6];
      const a = at(i, 0, 0.86),
        b = at(j, 0, 0.86),
        d = at(j, top[j], 1),
        e = at(i, top[i], 1);
      face([foot, foot, tint(c, g), tint(c, g)], [a, b, d, e]);
      face([tint(c, g * 1.1), tint(c, g * 1.1), tip], [e, d, apex]);
    }
  }
  // Leaning tongues of flame, hot at the root and coloured at the tips.
  function flame(x, y, z, r, h, hues, lean = 0) {
    const rows = [
      [0, 0.5],
      [0.12, 0.93],
      [0.28, 1],
      [0.48, 0.78],
      [0.69, 0.46],
      [0.87, 0.2],
      [1, 0.02],
    ];
    const n = 8,
      twist = rand(0, tau);
    grid(n, rows.length - 1, (u, t, i, j) => {
      const [H, R] = rows[j],
        a = twist - u * tau + H * 1.4,
        bend = r * 0.8 * sin(H * 4.4 + twist) * H + lean * H * H;
      const k = H * (hues.length - 1),
        m = min(hues.length - 2, floor(k));
      return [
        x + r * R * cos(a) + bend,
        y + h * H,
        z + r * R * sin(a) + r * 0.4 * cos(H * 5 + twist) * H,
        mix(hues[m], hues[m + 1], k - m),
      ];
    });
  }
  function fire(x, y, z, r, h, hues) {
    flame(x, y, z, r * 0.62, h, hues);
    for (let i = 0; i < 6; i++) {
      const a = (i * tau) / 6 + rand(-0.2, 0.2);
      flame(
        x + r * 0.55 * cos(a),
        y,
        z + r * 0.55 * sin(a),
        r * rand(0.3, 0.42),
        h * rand(0.4, 0.74),
        hues,
        r * 0.3 * cos(a),
      );
    }
    for (let i = 0; i < 4; i++) {
      const a = rand(0, tau),
        d = r * rand(0.3, 0.9);
      crystal(x + d * cos(a), y + h * rand(0.75, 1.15), z + d * sin(a), r * 0.055, r * 0.2, hues.at(-2), {
        n: 4,
      });
    }
  }
  // The arena's leaf-wrapped cresset, about .95 tall before the fire.
  function cresset(
    x,
    y,
    z,
    hues,
    { scale = 1, lacquer = 0x81233c, stone = 0x676985, fireHeight = 1.05 } = {},
  ) {
    local(
      x,
      y,
      z,
      () => {
        lathe(
          0,
          0,
          0,
          [
            [0.46, 0, tint(stone, 0.7)],
            [0.46, 0.1, stone],
            [0.42, 0.14, bronze],
            [0.42, 0.2, gilt],
            [0.36, 0.24, umber],
            [0.24, 0.28, stone],
            [0.15, 0.38, stone],
            [0.14, 0.5, gold],
            [0.2, 0.54, gilt],
            [0.2, 0.59, bronze],
            [0.16, 0.62, lacquer],
            [0.3, 0.67, lacquer],
            [0.42, 0.79, tint(lacquer, 1.25)],
            [0.46, 0.87, umber],
            [0.5, 0.89, gilt],
            [0.5, 0.97, gold],
            [0.44, 0.98, bronze],
            [0.4, 0.93, hues[0]],
            [0, 0.95, hues[0]],
          ],
          24,
        );
        for (let i = 0; i < 12; i++)
          local(
            0,
            0,
            0,
            () => {
              face(
                [bronze, gold, gilt],
                [
                  [0, 0.62, 0.23],
                  [0.075, 0.8, 0.47],
                  [0, 0.82, 0.5],
                ],
              );
              face(
                [bronze, gilt, copper],
                [
                  [0, 0.62, 0.23],
                  [0, 0.82, 0.5],
                  [-0.075, 0.8, 0.47],
                ],
              );
              face(
                [gold, gilt, gilt],
                [
                  [0.075, 0.8, 0.47],
                  [0, 1.03, 0.53],
                  [0, 0.82, 0.5],
                ],
              );
              face(
                [copper, gold, gilt],
                [
                  [-0.075, 0.8, 0.47],
                  [0, 0.82, 0.5],
                  [0, 1.03, 0.53],
                ],
              );
            },
            { yaw: (i * tau) / 12 },
          );
        fire(0, 0.92, 0, 0.36, fireHeight, hues);
      },
      { scale },
    );
  }
  // Fluted column with gilt astragals. The flutes are real scallops.
  function column(
    x,
    y,
    z,
    r,
    h,
    c,
    { dark = tint(c, 0.55), flutes = 12, cap = c, metal = gilt, base = true } = {},
  ) {
    const lo = base ? (0.3 * r) / 0.3 : 0,
      hi = h - 0.32;
    local(x, y, z, () => {
      grid(flutes * 4, 3, (u, t, i) => {
        const a = -u * tau,
          k = r * (1 - 0.09 * t) * [1, 0.94, 0.87, 0.94][i % 4],
          y0 = lerp(lo, hi, t);
        return [k * cos(a), y0, k * sin(a), i % 4 === 2 ? dark : tint(c, 0.84 + 0.2 * t)];
      });
      if (base)
        lathe(
          0,
          0,
          0,
          [
            [r * 1.45, 0, dark],
            [r * 1.45, lo * 0.4, c],
            [r * 1.3, lo * 0.5, metal],
            [r * 1.34, lo * 0.68, metal],
            [r * 1.14, lo * 0.8, dark],
            [r * 1.1, lo, c],
            [r * 0.9, lo * 1.05, c],
          ],
          20,
        );
      lathe(
        0,
        hi,
        0,
        [
          [r * 0.9, 0, dark],
          [r * 1.02, 0.02, metal],
          [r * 1.02, 0.07, metal],
          [r * 0.92, 0.09, dark],
          [r * 1.02, 0.14, cap],
          [r * 1.38, 0.25, cap],
          [r * 1.38, 0.32, tint(cap, 1.1)],
          [0, 0.32, tint(cap, 1.1)],
        ],
        20,
      );
      for (let i = 0; i < 8; i++)
        local(0, hi + 0.1, 0, () => kite(metal, 0, 0.07, r * 1.09, r * 0.22, 0.075, 0.03), {
          yaw: (i * tau) / 8,
        });
    });
  }
  // Pleated cloth with a pointed hem. Its field carries whatever art() draws.
  function banner(x, y, z, w, h, c, { trim = gold, fold = 0.05, peak = 0.28, art } = {}) {
    local(x, y, z, () => {
      const at = (u, t, lift = 0) => {
        const s = 2 * u - 1,
          len = h + peak * (1 - abs(s));
        return [(s * w) / 2, -t * len, fold * sin(9 * s + t * 1.2) + 0.1 * t * t + lift];
      };
      grid(
        20,
        10,
        (u, t) => {
          const a = at(u, t);
          return [a[0], a[1], a[2], tint(c, (0.8 + 0.3 * cos(9 * (2 * u - 1) + t * 1.2)) * (1.08 - 0.2 * t))];
        },
        { flip: true },
      );
      for (const [a, b] of [
        [0.03, 0.075],
        [0.925, 0.97],
      ])
        grid(1, 12, (u, t) => [...at(lerp(a, b, u), t * 0.985, 0.012), trim], { flip: true });
      for (const [a, b] of [
        [0.93, 0.955],
        [0.965, 1],
      ])
        grid(20, 1, (u, t) => [...at(u, lerp(a, b, t), 0.014), trim], { flip: true });
      tube(
        gilt,
        [
          [-w * 0.58, 0.03, 0],
          [w * 0.58, 0.03, 0],
        ],
        0.045,
        { m: 8 },
      );
      for (const s of sides) orb(gilt, s * w * 0.6, 0.03, 0, 0.075, 10);
      if (art) local(0, -h * 0.5, fold + 0.06, art);
      kite(gilt, 0, -h - peak - 0.08, 0.1, 0.06, 0.13, 0.04);
    });
  }
  // The four carved signs of the League arena, in units of the radius.
  function insignia(id, r, z, dark, light) {
    const mark = (o, c = light, lift = 0) =>
      shape(
        c,
        o.map(([x, y]) => [x * r, y * r]),
        z + lift * 2 * step,
      );
    if (id === 0) {
      const arc = (a, k, x, y) => polar(a, k, x, y);
      mark([
        ...range(19, (i) => arc(1.37 + (i * 4.11) / 18, 0.76, -0.075, -0.025)),
        [0.14, -0.38],
        [-0.055, -0.158],
        [-0.074, 0.148],
        [0.026, 0.427],
        [0.197, 0.584],
      ]);
      mark(
        [
          [-0.76, 0.25],
          [-0.38, 0.08],
          [-0.26, -0.08],
          [-0.54, -0.035],
        ],
        dark,
        1,
      );
      mark(
        [
          [-0.26, -0.36],
          [-0.091, -0.367],
          [0.016, -0.596],
          [-0.117, -0.524],
        ],
        dark,
        1,
      );
      star(light, 0.449 * r, 0.273 * r, z, 0.34 * r, 0.32);
      star(light, 0.68 * r, -0.148 * r, z, 0.1 * r, 0.32);
    } else if (id === 1) {
      mark([
        [0.53, 0.76],
        [0.27, 0.38],
        [0.31, 0.23],
        [0.56, 0.47],
        [0.49, 0.14],
        [0.66, 0.26],
        [0.68, -0.16],
        [0.53, -0.47],
        [0.31, -0.67],
        [0.04, -0.74],
        [-0.23, -0.71],
        [-0.48, -0.54],
        [-0.64, -0.3],
        [-0.65, 0.02],
        [-0.51, 0.39],
        [-0.41, 0.16],
        [-0.25, 0.47],
        [0.04, 0.72],
        [-0.03, 0.34],
        [0.15, 0.55],
      ]);
      mark(
        [
          [-0.49, -0.19],
          [-0.4, 0.015],
          [-0.24, 0.11],
          [0.17, 0.13],
          [0.39, 0.04],
          [0.47, -0.14],
          [0.4, -0.34],
          [0.24, -0.47],
          [-0.03, -0.51],
          [-0.31, -0.44],
        ],
        dark,
        1,
      );
      for (const s of sides) kite(light, s * 0.209 * r, -0.179 * r, z + 4 * step, 0.084 * r, 0.177 * r);
      star(light, -0.63 * r, 0.53 * r, z, 0.154 * r, 0.32);
    } else if (id === 2) {
      for (let i = 0; i < 6; i++)
        local(
          0,
          0,
          0,
          () => {
            mark([
              [-0.068, 0.12],
              [-0.068, 0.39],
              [-0.25, 0.495],
              [-0.23, 0.615],
              [-0.068, 0.524],
              [-0.068, 0.68],
              [-0.135, 0.68],
              [0, 0.87],
              [0.135, 0.68],
              [0.068, 0.68],
              [0.068, 0.524],
              [0.23, 0.615],
              [0.25, 0.495],
              [0.068, 0.39],
              [0.068, 0.12],
            ]);
            mark([
              [0, 0.19],
              [0.168, 0.244],
              [0.17, 0.13],
            ]);
          },
          { roll: (i * PI) / 3 },
        );
      mark(
        range(6, (i) => polar((i * PI) / 3, 0.233)),
        light,
        1,
      );
      mark(
        range(6, (i) => polar((i * PI) / 3, 0.13)),
        dark,
        2,
      );
    } else {
      mark([
        [-0.807, -0.27],
        [-0.788, -0.05],
        [-0.32, 0.32],
        [-0.34, 0.623],
        [-0.14, 0.46],
        [0.48, 0.79],
        [0.29, 0.439],
        [0.78, 0.479],
        [0.47, 0.167],
        [0.78, 0.063],
        [0.54, -0.085],
        [0.735, -0.313],
        [0.441, -0.287],
        [0.42, -0.72],
        [0.037, -0.55],
        [-0.29, -0.78],
        [-0.213, -0.38],
        [0.079, -0.203],
        [0.11, 0.01],
        [-0.224, -0.19],
        [-0.335, -0.46],
        [-0.441, -0.308],
        [-0.586, -0.393],
      ]);
      mark(
        [
          [-0.304, 0.125],
          [0.028, 0.293],
          [-0.064, 0.112],
        ],
        dark,
        1,
      );
      mark(
        [
          [0.34, 0.224],
          [0.245, -0.131],
          [-0.06, -0.374],
          [0.108, -0.133],
        ],
        dark,
        1,
      );
      star(light, -0.524 * r, -0.585 * r, z, 0.105 * r, 0.32);
    }
  }
  // The arena's floor roundel. Every tone comes from the room.
  function seal(id, r, z, { field, inner = field, lacquer, mark, dark, tick = gilt }) {
    const at = (i) => z + i * step;
    disc(inner, r * 1.03, at(0), 0, 0, 72, field);
    band(tint(field, 0.66), 0.6 * r, 0.615 * r, at(1));
    band(tint(field, 1.3), 0.735 * r, 0.75 * r, at(1), 0, tau, 72);
    insignia(id, 0.56 * r, at(1), dark, mark);
    band(dark, 0.83 * r, 1.03 * r, at(1), 0, tau, 96);
    band(lacquer, 0.862 * r, 0.97 * r, at(2), 0, tau, 96);
    band(gilt, 0.84 * r, 0.862 * r, at(2), 0, tau, 96);
    band(gold, 0.97 * r, 0.995 * r, at(2), 0, tau, 96);
    for (let i = 0; i < 24; i++) {
      const a = (i * tau) / 24;
      if (i % 6 === 0)
        shape(
          gilt,
          [
            [0.8, 0],
            [0.92, -0.085],
            [1.05, 0],
            [0.92, 0.085],
          ].map(([u, w]) => [r * (u * cos(a) - w * sin(a)), r * (u * sin(a) + w * cos(a))]),
          at(3),
        );
      else if (i % 2)
        shape(
          tick,
          [
            polar(a - 0.025, 0.915 * r),
            polar(a, 0.885 * r),
            polar(a + 0.025, 0.915 * r),
            polar(a, 0.945 * r),
          ],
          at(3),
        );
      else band(tick, 0.905 * r, 0.922 * r, at(3), a - 0.1, a + 0.1, 6);
    }
  }

  // Convex clipping keeps a free paving pattern inside the cartridge's floor.
  function clip(poly, region) {
    const o = ccw(region);
    for (let i = 0; i < o.length && poly.length; i++) {
      const a = o[i],
        b = o[(i + 1) % o.length],
        h = ([x, y]) => (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]);
      const out = [];
      for (let k = 0; k < poly.length; k++) {
        const s = poly[k],
          e = poly[(k + 1) % poly.length],
          u = h(s),
          w = h(e);
        if (u >= 0) out.push(s);
        if ((u > 1e-9 && w < -1e-9) || (u < -1e-9 && w > 1e-9))
          out.push([lerp(s[0], e[0], u / (u - w)), lerp(s[1], e[1], u / (u - w))]);
      }
      poly = out;
    }
    return poly.length > 2 && abs(area(poly)) > 2e-4 ? poly : [];
  }
  // regions are convex [x, z] outlines. The returned tile() lays a convex
  // [x, z] polygon at a packing layer, cut to the walkable edge.
  function paving(regions, shade = () => 1) {
    return (c, poly, layer = 0) => {
      for (const r of regions) {
        const o = clip(poly, r);
        if (!o.length) continue;
        const f = typeof c === "function" ? c : () => c;
        const id = ccw(o)
          .reverse()
          .map(([x, z]) => v([x, layer * step, z], [0, 1, 0], tint(f(x, z), shade(x, z))));
        for (let i = 2; i < id.length; i++) idx.push(id[0], id[i - 1], id[i]);
      }
    };
  }

  function finish(name) {
    if (!idx.length) return;
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new T.Float32BufferAttribute(nor, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
    g.setIndex(idx);
    if (pos.some((x) => !Number.isFinite(x))) throw Error("Invalid vertex in " + name);
    const m = new T.Mesh(g, material);
    m.name = name;
    m.castShadow = m.receiveShadow = true;
    root.add(m);
    pos = [];
    nor = [];
    rgb = [];
    idx = [];
  }

  // The four trainers' rooms share one cartridge footprint. These are its
  // walkable polygons, with the clipped corners of both side bays.
  const court = { x: 6, z: 6.5 };
  const hallFloor = [
    [
      [-0.5, 2.4],
      [12.5, 2.4],
      [12.5, 3.5],
      [-0.5, 3.5],
    ],
    [
      [1.5, 3.5],
      [10.5, 3.5],
      [10.5, 8.5],
      [1.5, 8.5],
    ],
    [
      [-0.5, 8.5],
      [12.5, 8.5],
      [12.5, 11.5],
      [-0.5, 11.5],
    ],
    [
      [4.5, 11.5],
      [7.5, 11.5],
      [7.5, 13.5],
      [4.5, 13.5],
    ],
    [
      [1, 3.5],
      [1.5, 3.5],
      [1.5, 4],
    ],
    [
      [1, 8.5],
      [1.5, 8.5],
      [1.5, 8],
    ],
    [
      [11, 3.5],
      [10.5, 3.5],
      [10.5, 4],
    ],
    [
      [11, 8.5],
      [10.5, 8.5],
      [10.5, 8],
    ],
    [
      [5.22, 1],
      [6.78, 1],
      [6.78, 2.4],
      [5.22, 2.4],
    ],
  ];
  // Plan outline of a side bay, running from its north wall to the south.
  // side is -1 west, 1 east. The curb is drawn on the solid tiles only.
  function bay(draw) {
    for (const s of sides) local(6, 0, 0, () => draw(s), { scale: [s, 1, 1] });
  }
  // Within bay(), +x points out of the room: the lane edge is x = 4.5.
  const bayPath = [
    [6.5, -3.5],
    [5, -3.5],
    [4.5, -4],
    [4.5, -8],
    [5, -8.5],
    [6.5, -8.5],
  ];
  function curb(rows) {
    flat(0, 0, 0, () => mould(bayPath, rows));
  }

  // A wall pierced by an arched opening. The notch gives the cut a real reveal.
  function archOutline(W, H, w, spring, options) {
    return [[-W, 0], ...archPath(w, spring, options).reverse(), [W, 0], [W, H], [-W, H]];
  }
  // The recessed north doorway. Its live tile is (6, 2). A player on that tile
  // stands in front of three risers, below a crown they never disappear behind.
  function portal({
    stone,
    dark,
    runner,
    trim = gilt,
    glow,
    W = 1.72,
    H = 3.2,
    w = 0.74,
    spring = 1.72,
    point = 0,
    front = 2.42,
    rows,
    treads = stone,
  }) {
    local(6, 0, front, () => {
      cut(stone, archOutline(W, H, w, spring, { point }), 0, 1.5, 0, { side: dark });
      mould(
        archPath(w, spring, { point }),
        rows ?? [
          [0, -0.12, dark],
          [0, 0.02, umber],
          [0.05, 0.07, trim],
          [0.1, 0.07, gold],
          [0.13, 0.02, dark],
          [0.2, 0.02, runner],
          [0.24, 0.08, runner],
          [0.29, 0.1, trim],
          [0.33, 0.1, gold],
          [0.37, 0, bronze],
        ],
      );
      // The light well rises behind the stairs and reads as an open passage.
      grid(1, 8, (u, t) => [
        lerp(-w - 0.2, w + 0.2, u),
        lerp(0, spring + w * 1.5, t),
        -1.86,
        mix(glow, dark, t * 0.75),
      ]);
      for (const s of sides)
        grid(
          1,
          4,
          (u, t) => [
            s * (w + 0.02),
            lerp(0, spring + w, t),
            lerp(-0.1, -1.9, u),
            mix(glow, dark, 0.45 + 0.5 * t),
          ],
          { flip: s < 0 },
        );
      for (let i = 0; i < 4; i++) {
        block(treads, 0, 0.13 * i, -1.06 - 0.26 * i, 2 * w + 0.3, 0.13, 0.3, { bevel: 0.02 });
        block(runner, 0, 0.13 * i + 0.004, -1.05 - 0.26 * i, w * 1.24, 0.135, 0.3, { bevel: 0.02 });
        for (const s of sides)
          block(trim, s * w * 0.66, 0.13 * i + 0.005, -1.045 - 0.26 * i, 0.05, 0.137, 0.3, { bevel: 0.01 });
      }
    });
  }
  // Skirt, sunken front beds and the entrance stair below the cartridge edge.
  function terrace({ stone, dark, trim = gold, runner, edge = gilt, bed }) {
    for (const s of sides)
      local(
        6,
        0,
        0,
        () => {
          flat(0, 0, 0, () => {
            shape(bed, rect(4.03, -12.5, 4.8, 1.8), -0.24);
            mould(
              [
                [1.49, -11.49],
                [6.6, -11.49],
                [6.6, -13.6],
                [1.49, -13.6],
              ].reverse(),
              [
                [-0.24, -0.26, dark],
                [-0.24, 0.09, dark],
                [-0.21, 0.13, trim],
                [-0.17, 0.13, trim],
                [-0.14, 0.1, stone],
                [-0.05, 0.1, stone],
                [0, 0.06, tint(stone, 0.8)],
                [0, -0.02, dark],
              ],
              true,
            );
          });
          // A panelled drop below the lip. It is all the camera sees of the foundation.
          panel(dark, 4.18, -0.62, 13.58, 5.35, 1.36, 0.5, 0);
          for (let i = 0; i < 4; i++) {
            const x = 2.2 + i * 1.28;
            cut(stone, rect(x, -0.55, 1.08, 0.74, 0.12), 13.64, 0.08, 0.035);
            cut(dark, rect(x, -0.55, 0.86, 0.52, 0.1), 13.655, 0.02, 0.012);
            kite(trim, x, -0.55, 13.66, 0.2, 0.13, 0.035);
          }
          panel(trim, 4.18, -0.05, 13.63, 5.35, 0.06, 0.1, 0.02);
          panel(stone, 4.18, -1.18, 13.72, 5.45, 0.3, 0.3, 0.06);
        },
        { scale: [s, 1, 1] },
      );
    for (let i = 0; i < 4; i++) {
      const y = -0.24 * (i + 1),
        z = 13.62 + 0.36 * i;
      block(stone, 6, y - 0.4, z + 0.1, 3.02, 0.4, 0.5, { bevel: 0.03 });
      block(runner, 6, y - 0.39, z + 0.11, 1.62, 0.4, 0.5, { bevel: 0.03 });
      for (const s of sides) block(edge, 6 + s * 0.74, y - 0.388, z + 0.113, 0.06, 0.4, 0.5, { bevel: 0.02 });
    }
    panel(tint(runner, 0.8), 6, -0.12, 13.52, 1.62, 0.24, 0.1, 0);
    panel(stone, 6, -0.12, 13.5, 3.02, 0.24, 0.1, 0);
  }
  // Flat runner laid from z to Z on the paving, edged in two gold cords.
  function carpet(x, z, Z, w, c, layer = 5, edge = gilt) {
    flat(x, 0, 0, () => {
      const at = (i) => (layer + i) * step,
        y = -(z + Z) / 2,
        h = Z - z;
      for (let i = 0, n = Math.ceil(h / 0.4); i < n; i++)
        shape(tint(c, i % 2 ? 0.95 : 1.02), rect(0, -z - (h * (i + 0.5)) / n, w, h / n), at(0));
      for (const s of sides) {
        shape(edge, rect(s * w * 0.455, y, w * 0.035, h), at(1));
        shape(edge, rect(s * w * 0.395, y, w * 0.014, h), at(1));
      }
    });
  }
  function expect(map, width, height) {
    if (map.width !== width || map.height !== height) throw Error("Unexpected League layout");
  }

  return {
    T,
    rand,
    pick,
    vary,
    metal: (c) => (metals.add(c), c),
    local,
    flat,
    mirror,
    v,
    face,
    shape,
    cut,
    inset,
    rect,
    panel,
    block,
    kite,
    star,
    disc,
    band,
    ribbon,
    mould,
    archPath,
    lathe,
    orb,
    grid,
    tube,
    petal,
    flower,
    lotus,
    pad,
    crystal,
    flame,
    fire,
    cresset,
    column,
    banner,
    insignia,
    seal,
    paving,
    clip,
    finish,
    court,
    hallFloor,
    bay,
    bayPath,
    curb,
    archOutline,
    portal,
    terrace,
    carpet,
    expect,
  };
}
