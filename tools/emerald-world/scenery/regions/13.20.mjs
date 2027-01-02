// Lilycove Department Store, fifth floor. A drift-plank loft just under the
// roof deck: plush dolls crewing a beached dinghy, cushions heaped on a wicker
// drum, wooden models on a palisade table, posters and mats at the corner desk.
// Walkability, warps and event positions come from the map.
export const name = "Lilycove City · Department Store 5F";
export const indoor = true;
// Little girl, Pokéfan, doll, cushion, poster and mat clerks, stairs woman.
export const actors = { 1: 1, 2: 7, 3: 4, 4: 4, 5: 4, 6: 4, 7: 3 };

export default function driftwoodLoft({ T, root, map, random }) {
  const { PI, sin, cos, abs, min, max, hypot, exp, ceil, floor, round, sign, sqrt, atan2 } = Math;
  const half = PI / 2,
    tau = 2 * PI,
    sides = [-1, 1];
  const night = 0x1b1c38,
    indigo = 0x2b3670,
    denim = 0x44609f,
    sky = 0x67b9e2,
    ice = 0xc2e8ea;
  const teal = 0x14727c,
    sea = 0x35a79c,
    mint = 0x93d6b4,
    plum = 0x5b2c58,
    violet = 0x7f61b8,
    lilac = 0xc4a4e4;
  const wine = 0x8c2a42,
    red = 0xdd3b34,
    coral = 0xf26a4c,
    salmon = 0xf59a78,
    pink = 0xf7a3b5,
    blush = 0xfbd3c4;
  const sun = 0xf8b52c,
    lemon = 0xffdc6e,
    cream = 0xf6e4c0,
    milk = 0xfff6e4,
    linen = 0xe2cba0;
  const umber = 0x452831,
    bark = 0x744436,
    rust = 0xa8603c,
    honey = 0xd2935a,
    drift = 0xc9a67c,
    pale = 0xdcc3a0,
    silver = 0xa9a5a2;
  const bronze = 0x9d5c25,
    brass = 0xefa52c,
    gold = 0xffd66d;
  const forest = 0x1c6a48,
    leaf = 0x3f9f50,
    lime = 0xa4cc43;
  const metal = new Set([bronze, brass, gold]);
  const mix = (a, b, t) => new T.Color(a).lerp(new T.Color(b), min(1, max(0, t)));
  const lamp = new T.Color(0xffe2a0).multiplyScalar(1.8);
  const sq = (x) => x * x,
    clamp = (x, a = 0, b = 1) => min(b, max(a, x)),
    jitter = (r) => (2 * random() - 1) * r;
  const step = (a, b, x) => {
    const t = clamp((x - a) / (b - a));
    return t * t * (3 - 2 * t);
  };
  const ramp = (cs, t) => {
    const f = clamp(t) * (cs.length - 1),
      i = min(cs.length - 2, f | 0);
    return mix(cs[i], cs[i + 1], f - i);
  };
  const pick = (a) => a[(random() * a.length) | 0];

  // --- Drawing kit. Two buffers per section: cloth and timber, and glazed.
  let frame = new T.Matrix4(),
    kind = 0,
    shade = null;
  const fresh = () => ({ P: [], N: [], C: [], F: [] });
  let bufs = { 0: fresh(), 12: fresh() };
  const p = new T.Vector3(),
    n = new T.Vector3(),
    ink = new T.Color();
  const e1 = new T.Vector3(),
    e2 = new T.Vector3(),
    e3 = new T.Vector3();
  const gloss = (draw) => {
    const k = kind;
    kind = 12;
    draw();
    kind = k;
  };
  function at(x, y, z, draw, yaw = 0, pitch = 0, roll = 0, s = 1) {
    const parent = frame;
    frame = new T.Matrix4()
      .makeRotationFromEuler(new T.Euler(pitch, yaw, roll, "YXZ"))
      .scale(new T.Vector3(s, s, s))
      .setPosition(x, y, z)
      .premultiply(parent);
    draw();
    frame = parent;
  }
  // Local frame whose +Y runs from a to b.
  function along(a, b, draw) {
    const parent = frame,
      d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
      L = d.length();
    const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.divideScalar(L));
    frame = new T.Matrix4()
      .makeRotationFromQuaternion(q)
      .setPosition(...a)
      .premultiply(parent);
    draw(L);
    frame = parent;
  }
  function pt(c, x, y, z, nx, ny, nz, k = 1) {
    const { P, N, C } = bufs[kind];
    p.set(x, y, z).applyMatrix4(frame);
    n.set(nx, ny, nz).transformDirection(frame);
    ink.set(c);
    if (metal.has(c)) k *= 0.8 + 0.7 * max(0, cos(5 * n.y + 3 * n.x - 1.2)) ** 6;
    if (shade) k *= shade(p.x, p.z, p.y);
    k *= (0.93 + 0.07 * n.y + 0.04 * n.z) * (kind ? 1.15 : 1);
    P.push(p.x, p.y, p.z);
    N.push(n.x, n.y, n.z);
    C.push(ink.r * k, ink.g * k, ink.b * (0.15 + 0.85 * k));
    return P.length / 3 - 1;
  }
  // Winding follows the authored normals.
  function tri(a, b, c) {
    const { P, N, F } = bufs[kind];
    e1.fromArray(P, b * 3).sub(e3.fromArray(P, a * 3));
    e2.fromArray(P, c * 3).sub(e3);
    e1.cross(e2);
    const f =
      e1.x * (N[a * 3] + N[b * 3] + N[c * 3]) +
      e1.y * (N[a * 3 + 1] + N[b * 3 + 1] + N[c * 3 + 1]) +
      e1.z * (N[a * 3 + 2] + N[b * 3 + 2] + N[c * 3 + 2]);
    f < 0 ? F.push(a, c, b) : F.push(a, b, c);
  }
  const quad = (a, b, c, d) => {
    tri(a, b, c);
    tri(a, c, d);
  };
  const materials = {
    0: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }),
    12: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.25 }),
  };
  function finish(label) {
    for (const k of [0, 12]) {
      const { P, N, C, F } = bufs[k];
      if (!F.length) continue;
      const g = new T.BufferGeometry();
      for (const [key, a] of [
        ["position", P],
        ["normal", N],
        ["color", C],
      ])
        g.setAttribute(key, new T.Float32BufferAttribute(a, 3));
      g.setIndex(F);
      const m = new T.Mesh(g, materials[k]);
      m.name = label + (k ? " • glaze" : "");
      m.castShadow = m.receiveShadow = true;
      if (k) m.userData.fieldMaterial = k;
      root.add(m);
    }
    bufs = { 0: fresh(), 12: fresh() };
  }
  const toRoom = new T.Vector3(0.02, 0.6, 0.8);
  function normalAt(f, u, v, from) {
    const e = 1e-3,
      a = f(min(1, u + e), v),
      b = f(max(0, u - e), v),
      c = f(u, min(1, v + e)),
      d = f(u, max(0, v - e)),
      q = f(u, v);
    const r = new T.Vector3(a[0] - b[0], a[1] - b[1], a[2] - b[2]).cross(
      new T.Vector3(c[0] - d[0], c[1] - d[1], c[2] - d[2]),
    );
    if (r.lengthSq() < 1e-18) r.set(0, 1, 0);
    r.normalize();
    const s = from
      ? r.x * (q[0] - from[0]) + r.y * (q[1] - from[1]) + r.z * (q[2] - from[2])
      : e1.copy(r).transformDirection(frame).dot(toRoom);
    return s < 0 ? r.negate() : r;
  }
  // Parametric surface. With dye, facets take flat thread colours: dye(u,v)
  // gives [colour, light], and facets on a colour border split for a clean cut.
  function skin(cols, rows, f, from, dye, cut = 3) {
    if (!dye) {
      const s = [];
      for (let j = 0; j <= rows; j++)
        for (let i = 0; i <= cols; i++) {
          const u = i / cols,
            v = j / rows,
            q = f(u, v),
            r = normalAt(f, u, v, from);
          s.push(pt(q[3], q[0], q[1], q[2], r.x, r.y, r.z, q[4] ?? 1));
        }
      for (let j = 0; j < rows; j++)
        for (let i = 0; i < cols; i++) {
          const a = j * (cols + 1) + i,
            d = a + cols + 1;
          quad(s[a], s[a + 1], s[d + 1], s[d]);
        }
      return;
    }
    const seen = new Map(),
      shape = new Map(),
      M = cols * cut,
      R = rows * cut;
    const put = (i, j, c, k) => {
      const at = j * (M + 1) + i,
        id = c + "|" + k + "|" + at;
      if (seen.has(id)) return seen.get(id);
      if (!shape.has(at)) shape.set(at, [f(i / M, j / R), normalAt(f, i / M, j / R, from)]);
      const [q, n] = shape.get(at),
        h = pt(ids[c], q[0], q[1], q[2], n.x, n.y, n.z, k * (q[4] ?? 1));
      seen.set(id, h);
      return h;
    };
    const ids = [],
      look = (u, v) => {
        const [c, k = 1] = [].concat(dye(u, v)),
          h = c?.isColor ? c.getHex() : c;
        let i = ids.indexOf(h);
        if (i < 0) i = ids.push(h) - 1;
        return [i, round(k * 50) / 50];
      };
    const cell = (i, j, n, [c, k]) =>
      quad(put(i, j, c, k), put(i + n, j, c, k), put(i + n, j + n, c, k), put(i, j + n, c, k));
    const plan = Array.from({ length: rows * cols }, (_, h) => {
      const i = h % cols,
        j = (h / cols) | 0,
        mid = look((i + 0.5) / cols, (j + 0.5) / rows);
      const calm =
        cut === 1 ||
        [
          [0.02, 0.02],
          [0.98, 0.02],
          [0.02, 0.98],
          [0.98, 0.98],
          [0.5, 0.02],
          [0.5, 0.98],
          [0.02, 0.5],
          [0.98, 0.5],
        ].every(([a, b]) => look((i + a) / cols, (j + b) / rows)[0] === mid[0]);
      return calm ? mid : null;
    });
    const split = (i, j) => i >= 0 && j >= 0 && i < cols && j < rows && !plan[j * cols + i];
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < cols; i++) {
        const calm = plan[j * cols + i],
          I = i * cut,
          J = j * cut;
        if (!calm) {
          for (let a = 0; a < cut; a++)
            for (let b = 0; b < cut; b++)
              cell(I + a, J + b, 1, look((i + (a + 0.5) / cut) / cols, (j + (b + 0.5) / cut) / rows));
          continue;
        }
        const edges = [split(i, j - 1), split(i + 1, j), split(i, j + 1), split(i - 1, j)];
        if (!edges.some(Boolean)) {
          cell(I, J, cut, calm);
          continue;
        }
        // Meet split neighbours point for point, so no seam opens on a curve.
        const ring = [];
        for (const [e, [x, y, dx, dy]] of [
          [0, 0, 1, 0],
          [cut, 0, 0, 1],
          [cut, cut, -1, 0],
          [0, cut, 0, -1],
        ].entries())
          for (let q = 0; q < (edges[e] ? cut : 1); q++)
            ring.push(put(I + x + dx * q, J + y + dy * q, ...calm));
        const o = put(I + (cut >> 1), J + (cut >> 1), ...calm);
        for (let q = 0; q < ring.length; q++) tri(o, ring[q], ring[(q + 1) % ring.length]);
      }
  }
  function loop(a, b, m) {
    for (let j = 0; j < m; j++) {
      const k = (j + 1) % m;
      quad(a + j, b + j, b + k, a + k);
    }
  }
  function lid(c, x, y, z, ring, k = 1) {
    const o = pt(c, x, y, z, 0, 1, 0, k),
      s = ring.map(([a, b]) => pt(c, a, y, b, 0, 1, 0, k));
    for (let j = 0; j < s.length; j++) tri(o, s[j], s[(j + 1) % s.length]);
  }
  // Turned profile, rows of [height, radius, colour, light].
  function turn(x, y, z, rows, m = 16, wobble) {
    let prev;
    for (const [i, [h, r, c, k = 1]] of rows.entries()) {
      const a = rows[max(0, i - 1)],
        b = rows[min(rows.length - 1, i + 1)],
        s = bufs[kind].P.length / 3;
      const dh = b[0] - a[0],
        dr = a[1] - b[1];
      for (let j = 0; j < m; j++) {
        const t = (tau * j) / m,
          R = r * (wobble ? wobble(t, i) : 1);
        pt(c, x + R * cos(t), y + h, z + R * sin(t), cos(t) * (dh + 1e-5), dr, sin(t) * (dh + 1e-5), k);
      }
      if (i) loop(prev, s, m);
      prev = s;
    }
    const [h, r, c, k = 1] = rows.at(-1);
    if (r > 0.004)
      lid(
        c,
        x,
        y + h,
        z,
        Array.from({ length: m }, (_, j) => [x + r * cos((tau * j) / m), z + r * sin((tau * j) / m)]),
        k * 1.04,
      );
  }
  // Stuffed ellipsoid with a brushed nap. c may be f(nx,ny,nz) → colour.
  function ball(
    c,
    x,
    y,
    z,
    rx,
    ry = rx,
    rz = rx,
    m = rx > 0.2 ? 16 : rx > 0.09 ? 12 : 9,
    rows = rx > 0.2 ? 10 : rx > 0.09 ? 8 : 6,
    nap = 0.035,
  ) {
    let prev;
    for (let j = 0; j <= rows; j++) {
      const b = -half + (PI * j) / rows,
        s = bufs[kind].P.length / 3,
        R = max(0.002, cos(b)),
        Y = sin(b);
      for (let i = 0; i < m; i++) {
        const a = (tau * (i + 0.5)) / m,
          X = R * sin(a),
          Z = R * cos(a);
        pt(
          typeof c === "function" ? c(X, Y, Z) : c,
          x + X * rx,
          y + Y * ry,
          z + Z * rz,
          X / rx,
          Y / ry,
          Z / rz,
          (0.86 + 0.17 * Y) * (1 + jitter(nap)),
        );
      }
      if (j) loop(prev, s, m);
      prev = s;
    }
  }
  const bead = (c, x, y, z, r, h = r, m = 10) =>
    ball(c, x, y, z, r, h, r, r < 0.03 ? 7 : m, r < 0.03 ? 4 : 6, 0);
  // Stuffed limb from a to b. c may be f(t) → colour.
  const pod = (c, a, b, r, rz = r, m = r > 0.08 ? 12 : 9) =>
    along(a, b, (L) =>
      ball(typeof c === "function" ? (x, y) => c((y + 1) / 2) : c, 0, L / 2, 0, r, L / 2, rz, m, 8),
    );
  function tube(c, r, points, steps = points.length * 3, m = 6, taper, station = (u) => u) {
    const curve = new T.CatmullRomCurve3(points.map((a) => new T.Vector3(...a)));
    const f = curve.computeFrenetFrames(steps, false),
      v = new T.Vector3();
    const L = curve.getLength(),
      row = (i) =>
        Array.from({ length: m }, (_, j) =>
          taper ? [].concat(taper(station(i / steps), (tau * j) / m)) : [1],
        );
    let prev,
      before = row(0),
      now = before;
    for (let i = 0; i <= steps; i++) {
      const u = station(i / steps),
        q = curve.getPointAt(u),
        s = bufs[kind].P.length / 3,
        next = i < steps ? row(i + 1) : now,
        g = f.tangents[i];
      const ds = max(1e-4, (station(min(1, (i + 1) / steps)) - station(max(0, (i - 1) / steps))) * L);
      for (let j = 0; j < m; j++) {
        const t = (tau * j) / m,
          [w, k, h] = now[j],
          lean = taper ? clamp(((next[j][0] - before[j][0]) * r) / ds, -6, 6) : 0;
        v.copy(f.normals[i]).multiplyScalar(cos(t)).addScaledVector(f.binormals[i], -sin(t));
        pt(
          h ?? c,
          q.x + v.x * r * w,
          q.y + v.y * r * w,
          q.z + v.z * r * w,
          v.x - g.x * lean,
          v.y - g.y * lean,
          v.z - g.z * lean,
          k ?? 1,
        );
      }
      if (i) loop(prev, s, m);
      prev = s;
      before = now;
      now = next;
    }
  }
  const wire = (c, r, points, m = 8) => {
    for (let i = 0; i < points.length; i++) {
      bead(c, ...points[i], r, r, m);
      if (i) tube(c, r, [points[i - 1], points[i]], 1, m);
    }
  };
  const span = (pts) =>
    pts.reduce((s, q, i) => (i ? s + hypot(...q.map((a, j) => a - pts[i - 1][j])) : 0), 0);
  // Three-strand rope: the twist is real relief, its grooves darkened.
  function rope(c, r, points, lay = 5) {
    const L = span(points),
      turns = L / (r * lay);
    tube(c, r, points, max(4, ceil(L / (r * (r < 0.03 ? 2 : 1.45)))), r < 0.03 ? 6 : 8, (u, t) => {
      const w = cos(3 * t - tau * u * turns);
      return [1 + 0.17 * w, 0.8 + 0.24 * w];
    });
  }
  // Weathered log: lumpy girth, silver streaks, sea-rounded ends.
  function log(c, r, points, { m = 12, steps, taper = () => 1 } = {}) {
    const L = span(points),
      s = random() * 9,
      tone = Array.from({ length: m }, () => 0.86 + 0.24 * random());
    const S = ceil((steps ?? max(4, L * 6)) * 0.7) + 8,
      c0 = min(0.4, (r * 0.7) / L);
    const round_ = (u) => {
      const i = u * S;
      return i < 4
        ? c0 * (1 - cos((half * i) / 4))
        : i > S - 4
          ? 1 - c0 * (1 - cos((half * (S - i)) / 4))
          : c0 + ((1 - 2 * c0) * (i - 4)) / (S - 8);
    };
    tube(
      c,
      r,
      points,
      S,
      m,
      (u, t) => {
        const cap = sqrt(max(0.0004, 1 - sq(max(0, 1 - (min(u, 1 - u) * L) / (r * 0.7)))));
        const w = 1 + 0.05 * sin(3 * t + s + u * L * 2) + 0.04 * sin(u * L * 5 + s * 2 + t),
          i = round((t / tau) * m) % m;
        return [
          cap * w * taper(u),
          tone[i] * (0.95 + 0.08 * sin(u * L * 4 + i * 2 + s)),
          mix(c, i % 3 === 0 ? silver : i % 5 === 1 ? rust : c, 0.32),
        ];
      },
      round_,
    );
  }
  const lash = (x, y, z, r, rows = 3, c = linen, R = 0.024) => {
    for (let i = 0; i < rows; i++)
      rope(
        c,
        R,
        Array.from({ length: 17 }, (_, j) => [
          x + r * cos((tau * j) / 16),
          y + i * R * 1.9,
          z + r * sin((tau * j) / 16),
        ]),
      );
  };
  function sweep(path, cols, profile, closed = false) {
    let last;
    for (let i = 0; i <= cols; i++) {
      const [x, z, nx, nz] = path(i / cols),
        row = [];
      for (let j = 0; j < profile.length; j++) {
        const [o, y, c, k = 1] = profile[j],
          a = profile[max(0, j - 1)],
          b = profile[min(profile.length - 1, j + 1)];
        const du = b[1] - a[1],
          dv = a[0] - b[0],
          l = hypot(du, dv) || 1;
        row.push(pt(c, x + nx * o, y, z + nz * o, (nx * du) / l, dv / l, (nz * du) / l, k));
      }
      if (last) for (let j = 1; j < row.length; j++) quad(last[j - 1], row[j - 1], row[j], last[j]);
      last = row;
    }
    if (closed) {
      const [o, y, c, k = 1] = profile.at(-1),
        ring = Array.from({ length: cols }, (_, i) => {
          const [x, z, nx, nz] = path(i / cols);
          return [x + nx * o, z + nz * o];
        });
      let mx = 0,
        mz = 0;
      for (const [a, b] of ring) {
        mx += a / cols;
        mz += b / cols;
      }
      lid(c, mx, y, mz, ring, k);
    }
  }
  const blob =
    (X, Z, A, B, e = 2.8, ripple = 0) =>
    (u) => {
      const g = (t) => {
        const c = cos(t),
          s = sin(t),
          k = 1 + ripple * (cos(5 * t + 0.6) + 0.6 * cos(8 * t + 2));
        return [X + A * k * sign(c) * abs(c) ** (2 / e), Z + B * k * sign(s) * abs(s) ** (2 / e)];
      };
      const t = tau * u + 0.0007,
        a = g(t - 0.004),
        b = g(t + 0.004),
        l = hypot(b[0] - a[0], b[1] - a[1]);
      return [...g(t), (b[1] - a[1]) / l, -(b[0] - a[0]) / l];
    };
  // Soft folded cloth, or any rounded slab.
  const slab = (c, X, Z, A, B, y, h, { e = 4, top = c, r = min(0.03, h * 0.45), m = 32 } = {}) =>
    sweep(
      blob(X, Z, A, B, e),
      m,
      [
        [-r, y, c, 0.6],
        [-r * 0.3, y + r * 0.6, c, 0.8],
        [0, y + h * 0.5, c, 0.96],
        [-r * 0.3, y + h - r * 0.6, c, 1.02],
        [-r, y + h, top, 1.04],
      ],
      true,
    );
  // Plate in the XY plane, facing +Z.
  function plate(c, z, outline, k = 1) {
    const s = outline.map(([x, y]) => pt(c, x, y, z, 0, 0, 1, k));
    for (const t of T.ShapeUtils.triangulateShape(
      outline.map((a) => new T.Vector2(...a)),
      [],
    ))
      tri(s[t[0]], s[t[1]], s[t[2]]);
  }
  const oval = (rx, ry, m = 24, x = 0, y = 0) =>
    Array.from({ length: m }, (_, i) => [x + rx * cos((tau * i) / m), y + ry * sin((tau * i) / m)]);
  // Padded appliqué: an outline inflated toward +Z.
  function puff(c, outline, h, z = 0, edge) {
    let mx = 0,
      my = 0;
    for (const [a, b] of outline) {
      mx += a / outline.length;
      my += b / outline.length;
    }
    let prev;
    for (const [s, g, up] of [
      [1, 0, 0.1],
      [0.96, 0.55, 0.5],
      [0.84, 0.86, 0.8],
      [0.5, 1, 0.97],
    ]) {
      const base = bufs[kind].P.length / 3;
      for (const [a, b] of outline) {
        const x = a - mx,
          y = b - my,
          l = hypot(x, y) || 1;
        pt(c, mx + x * s, my + y * s, z + h * g, (x / l) * (1 - up), (y / l) * (1 - up), up, 0.82 + 0.2 * g);
      }
      if (prev !== undefined) loop(prev, base, outline.length);
      prev = base;
    }
    const o = pt(c, mx, my, z + h, 0, 0, 1, 1.04);
    for (let j = 0; j < outline.length; j++) tri(o, prev + j, prev + ((j + 1) % outline.length));
    if (edge)
      tube(
        edge,
        0.016,
        [...outline, outline[0]].map(([a, b]) => [a, b, z + 0.012]),
        outline.length * 2,
        5,
      );
  }
  const curve = (pts, m = 28) =>
    new T.CatmullRomCurve3(
      pts.map(([x, y]) => new T.Vector3(x, y, 0)),
      true,
    )
      .getPoints(m)
      .slice(0, -1)
      .map((v) => [v.x, v.y]);
  const heartPt = (t) => [sin(t) ** 3, (13 * cos(t) - 5 * cos(2 * t) - 2 * cos(3 * t) - cos(4 * t)) / 16];
  const icon = {
    heart: (s) =>
      Array.from({ length: 30 }, (_, i) => {
        const [x, y] = heartPt((tau * i) / 30 + 0.02);
        return [x * s, y * s];
      }),
    star: (s) =>
      Array.from({ length: 10 }, (_, i) => {
        const a = (PI * i) / 5 + half,
          r = i % 2 ? 0.46 : 1;
        return [r * s * cos(a), r * s * sin(a)];
      }),
    flame: (s) =>
      curve([
        [0, -0.95],
        [0.62, -0.62],
        [0.7, -0.05],
        [0.42, 0.35],
        [0.36, 0.12],
        [0.14, 0.95],
        [-0.24, 0.42],
        [-0.46, 0.1],
        [-0.7, -0.15],
        [-0.6, -0.65],
      ]).map(([a, b]) => [a * s, b * s]),
    drop: (s) =>
      Array.from({ length: 26 }, (_, i) => {
        const t = (tau * i) / 26;
        return [s * 0.68 * sin(t) * sin(t / 2) ** 1.3, s * (0.95 * cos(t))];
      }),
    leaf: (s) =>
      curve([
        [-0.75, -0.75],
        [-0.1, -0.8],
        [0.55, -0.4],
        [0.8, 0.8],
        [-0.3, 0.6],
        [-0.8, -0.05],
      ]).map(([a, b]) => [a * s, b * s]),
  };

  // --- Drift planks. Local XY sheet facing +Z, its grain running in X.
  function board(
    L,
    w,
    t,
    c,
    { paint = null, wear = 0.4, live = 0.012, cracks = 2.2, cols = max(3, ceil(L * 4.2)), rows = 6 } = {},
  ) {
    const s = random() * 20,
      tone = Array.from({ length: rows + 1 }, () => 0.9 + 0.2 * random());
    const wave = (x, q) => live * (sin(x * 3.1 + s + q * 2) + 0.6 * sin(x * 7.3 + s * 2 - q));
    const knots = random() < 0.45 ? [[jitter(L * 0.38), jitter(w * 0.2)]] : [];
    let prev;
    for (let j = 0; j <= rows + 2; j++) {
      const row = [],
        v = clamp((j - 1) / rows),
        q = 2 * v - 1,
        back = j === 0 || j === rows + 2;
      for (let i = 0; i <= cols; i++) {
        const x = L * (i / cols - 0.5),
          y = q * (w / 2) + wave(x, sign(q)) * abs(q);
        const end = max(0, (abs((2 * i) / cols - 1) * L) / 2 - L / 2 + 0.012) / 0.012,
          rim = abs(q) > 0.98;
        let k = tone[min(rows, j)] * (0.96 + 0.06 * sin(x * 5 + s + j)),
          h = c;
        for (const [a, b] of knots) k *= 1 - 0.35 * exp(-(sq((x - a) / 0.1) + sq((y - b) / 0.045)));
        if (paint !== null)
          h = mix(
            c,
            paint,
            step(
              wear - 0.12,
              wear + 0.12,
              0.5 +
                0.3 * sin(x * 4.1 + s + v * 3) +
                0.22 * sin(x * 11 + v * 9 + s * 2) +
                0.1 * sin(v * 23 + x),
            ),
          );
        row.push(
          pt(
            h,
            x,
            y,
            back ? 0 : t * (rim ? 0.62 : 1) * (1 - 0.3 * clamp(end)),
            0,
            back || rim ? sign(q || -1) * (back ? 1 : 0.75) : 0.12 * q,
            back ? 0.05 : 1,
            k * (back ? 0.45 : rim ? 0.72 : 1),
          ),
        );
      }
      if (prev) for (let i = 0; i < cols; i++) quad(prev[i], prev[i + 1], row[i + 1], row[i]);
      prev = row;
    }
    for (let i = 0; i < round(cracks * L); i++) {
      const l = (0.07 + 0.22 * random()) * min(1.4, L),
        x = jitter(max(0, L / 2 - l * 0.6)),
        y = jitter(w * 0.4),
        b = 0.0025 + 0.004 * random(),
        d = jitter(0.012);
      plate(
        mix(paint !== null && random() < 0.5 ? drift : c, umber, 0.5 + 0.3 * random()),
        t + 0.0015,
        [
          [x - l / 2, y],
          [x, y - b],
          [x + l / 2, y + d],
          [x + l * 0.1, y + b],
        ],
        0.8,
      );
    }
    for (const [a, b] of knots)
      for (const [r, h, z] of [
        [1, 0.45, 0.0014],
        [0.66, 0.2, 0.0022],
        [0.42, 0.65, 0.003],
      ])
        plate(mix(c, umber, h), t + z, oval(0.062 * r, 0.028 * r, 12, a, b));
  }
  const timber = [
    drift,
    pale,
    mix(honey, drift, 0.35),
    drift,
    mix(drift, silver, 0.5),
    pale,
    mix(honey, rust, 0.15),
    mix(pale, silver, 0.4),
  ];
  const paints = [sea, mint, coral, sky, cream, sea, lemon, teal];

  // --- Plan
  const mid = (map.width - 1) / 2,
    south = map.height - 0.5;
  const lift = map.warps.find((w) => w.to === "13.22").x;
  const down = map.warps.find((w) => w.to === "13.19").x,
    up = map.warps.find((w) => w.to === "13.21").x;

  // --- Floor
  const box = (x, z, X, Z, A, B, r) => {
    const a = abs(x - X) - A + r,
      b = abs(z - Z) - B + r;
    return hypot(max(a, 0), max(b, 0)) + min(max(a, b), 0) - r;
  };
  const forms = (x, z) => [
    box(x, z, 8.5, 2.9, 3, 0.6, 0.3),
    box(x, z, 5.1, 1.9, 0.5, 1.5, 0.2),
    box(x, z, 11.0, 1.9, 0.5, 1.5, 0.2),
    box(x, z, 8.5, 0.8, 3, 0.45, 0.1),
    box(x, z, 2.5, 5, 0.9, 1.4, 0.6),
    box(x, z, 6.5, 5.5, 0.9, 0.9, 0.7),
    box(x, z, 10.5, 5.5, 0.9, 0.9, 0.7),
    box(x, z, 14, 6.1, 0.42, 1.6, 0.2),
    box(x, z, 15.8, 5, 1.9, 0.42, 0.2),
    box(x, z, 14.5, 1, 0.62, 0.4, 0.3),
  ];
  function light(x, z) {
    const d = max(0, min(...forms(x, z), x + 0.7, 17.7 - x));
    const pools =
      0.22 * exp(-sq((x - up) / 1) - sq((z - 1.9) / 1.1)) +
      0.14 * exp(-sq((x - lift) / 1.1) - sq((z - 1.8) / 1)) +
      0.1 * exp(-sq((x - down) / 1) - sq((z - 1.6) / 1));
    return 0.95 - 0.5 * exp(-5 * d) + pools + 0.045 * sin(x * 0.8 + z * 1.3);
  }
  shade = light;
  skin(60, 26, (u, v) => [-0.5 + 18 * u, -0.016, 0.5 + 7 * v, bark, 0.7]);
  {
    let z = 0.5;
    while (z < south - 0.02) {
      const w = min(0.27 + 0.11 * random(), south - z),
        W = south - z - w < 0.12 ? south - z : w;
      let x = -0.5 - 1.5 * random();
      while (x < 17.5) {
        const L = 1.7 + 2.1 * random(),
          a = max(-0.5, x),
          b = min(17.5, x + L);
        if (b - a > 0.1)
          at(
            (a + b) / 2,
            -0.016,
            z + W / 2,
            () => {
              const r = random();
              board(b - a - 0.014, W - 0.014, 0.016, mix(mix(pick(timber), drift, 0.5), silver, 0.12), {
                live: 0.003,
                paint: r < 0.1 ? mix(pick([sea, mint, sky, salmon]), drift, 0.5) : null,
                wear: 0.55,
                cracks: 2.6,
                cols: ceil((b - a) * 3.4),
                rows: 5,
              });
              for (const e of sides)
                for (const q of sides)
                  plate(umber, 0.018, oval(0.011, 0.011, 6, e * ((b - a) / 2 - 0.07), q * W * 0.27), 0.8);
            },
            0,
            -half,
          );
        x += L;
      }
      z += W;
    }
  }
  finish("Reclaimed deck boards");

  // Braided rag rugs: every lozenge is a turn of plaited cloth.
  function braid(X, Z, A, B, bands, { w = 0.092, e = 2.4, y = 0.004 } = {}) {
    slab(umber, X, Z, A, B, -0.002, 0.012, { e, m: 48 });
    for (let r = 0; r < bands.length; r++) {
      const path = blob(X, Z, A - w * (r + 0.5), B - w * (r + 0.5), e),
        pts = Array.from({ length: 161 }, (_, i) => {
          const q = path(i / 160);
          return [q[0], 0, q[1]];
        });
      const L = span(pts),
        m = max(6, round(L / 0.105)),
        cs = [].concat(bands[r]);
      let i0 = 0,
        acc = 0;
      for (let i = 0; i < m; i++) {
        const want = (L * i) / m;
        while (i0 < 159 && acc + hypot(pts[i0 + 1][0] - pts[i0][0], pts[i0 + 1][2] - pts[i0][2]) < want) {
          acc += hypot(pts[i0 + 1][0] - pts[i0][0], pts[i0 + 1][2] - pts[i0][2]);
          i0++;
        }
        const a = pts[i0],
          b = pts[i0 + 1],
          g = hypot(b[0] - a[0], b[2] - a[2]) || 1,
          f = (want - acc) / g;
        for (const q of sides)
          at(
            a[0] + (b[0] - a[0]) * f,
            y,
            a[2] + (b[2] - a[2]) * f,
            () => {
              const c = cs[(i + (q > 0 ? 1 : 0)) % cs.length],
                K = 0.92 + jitter(0.1),
                o = pt(c, 0.0, 0.03, q * 0.022, 0, 1, 0, K * 1.08);
              const ring = Array.from({ length: 7 }, (_, j) => {
                const t = (tau * j) / 7,
                  u = 0.062 * cos(t),
                  v = 0.03 * sin(t);
                return pt(
                  c,
                  u,
                  0.006,
                  q * 0.022 + v + u * 0.45 * q,
                  cos(t) * 0.8,
                  0.55,
                  sin(t) * 0.8,
                  K * 0.68,
                );
              });
              for (let j = 0; j < 7; j++) tri(o, ring[j], ring[(j + 1) % 7]);
            },
            -atan2(b[2] - a[2], b[0] - a[0]),
          );
      }
    }
  }
  braid(
    2.5,
    5.02,
    1.42,
    1.9,
    [
      [teal, indigo],
      [teal, sea],
      [mint, cream],
      [cream, mint],
      [sea, teal],
      [indigo, denim],
      [denim, sky],
      [cream, sky],
    ],
    { e: 2.6 },
  );
  braid(
    6.5,
    5.55,
    1.36,
    1.38,
    [
      [wine, coral],
      [coral, salmon],
      [cream, blush],
      [blush, cream],
      [pink, coral],
      [wine, plum],
      [plum, violet],
      [lilac, pink],
    ],
    { e: 2.3 },
  );
  braid(
    10.5,
    5.55,
    1.36,
    1.38,
    [
      [forest, teal],
      [leaf, lime],
      [lemon, cream],
      [cream, lemon],
      [sun, lemon],
      [rust, sun],
      [bark, rust],
      [sun, cream],
    ],
    { e: 2.3 },
  );
  shade = null;
  // Woven landing mats: hooked wool with a worked border.
  function mat(X, Z, w, d, ground, edge, draw) {
    at(X, 0.004, Z, () => {
      slab(edge, 0, 0, w / 2, d / 2, 0, 0.024, { e: 9, m: 44, r: 0.01 });
      slab(ground, 0, 0, w / 2 - 0.07, d / 2 - 0.07, 0.012, 0.02, { e: 9, m: 44, r: 0.008 });
      for (const s of sides)
        for (let i = 0; i < ceil(w / 0.05); i++)
          tube(
            edge,
            0.009,
            [
              [-w / 2 + 0.03 + i * 0.05, 0.012, (s * d) / 2],
              [-w / 2 + 0.03 + i * 0.05 + jitter(0.012), 0.008, s * (d / 2 + 0.06)],
            ],
            1,
            5,
          );
      for (let i = 0; i < 22; i++)
        for (const s of sides)
          at(
            -w / 2 + 0.07 + ((w - 0.14) * (i + 0.5)) / 22,
            0.034,
            s * (d / 2 - 0.12),
            () => plate(cream, 0, oval(0.017, 0.006, 6)),
            i % 2 ? 0.6 : -0.6,
            -half,
          );
      at(0, 0.034, 0, draw, 0, -half);
    });
  }
  const glyph = {
    4: [
      [
        [0.22, -0.92],
        [0.22, 0.92],
        [-0.55, -0.35],
        [0.55, -0.35],
      ],
    ],
    5: [
      [
        [0.45, 0.9],
        [-0.35, 0.9],
        [-0.42, 0.12],
        [0.15, 0.22],
        [0.45, -0.15],
        [0.38, -0.65],
        [0, -0.92],
        [-0.45, -0.7],
      ],
    ],
    F: [
      [
        [-0.35, -0.92],
        [-0.35, 0.9],
        [0.5, 0.9],
      ],
      [
        [-0.35, 0.05],
        [0.35, 0.05],
      ],
    ],
  };
  const digits = (s, c, z = 0, r = 0.055, chars = [5, "F"]) => {
    for (const [i, g] of chars.entries())
      for (const l of glyph[g])
        wire(
          c,
          r * s * 2,
          l.map(([a, b]) => [(a * 0.52 + (i ? 0.55 : -0.55)) * s, b * s, z]),
          7,
        );
  };
  mat(lift, 2, 1.36, 0.78, indigo, violet, () => digits(0.2, cream, 0.004, 0.06));
  const chevron = (c, d) => {
    for (const y of [-0.1, 0.06])
      plate(c, 0.002, [
        [-0.17, y - 0.05 * d],
        [0, y + 0.09 * d],
        [0.17, y - 0.05 * d],
        [0.17, y + 0.02 * d],
        [0, y + 0.16 * d],
        [-0.17, y + 0.02 * d],
      ]);
  };
  mat(down, 2.05, 1.12, 0.62, teal, mint, () => chevron(cream, -1));
  mat(up, 2.05, 1.12, 0.62, coral, lemon, () => chevron(cream, 1));
  finish("Braided rag rugs and landing mats");

  // --- Cutaway edge: stacked log ends, a painted strake and heavy rope.
  for (const [o, h, H, c] of [
    [0.05, -0.74, -0.5, night],
    [0.16, -0.5, -0.12, bark],
    [0.1, -0.12, 0.004, drift],
  ]) {
    const L = 9 + o;
    skin(60, 1, (u, v) => [
      mid - L + 2 * L * u,
      h + (H - h) * v,
      south + o,
      c,
      (0.72 + 0.3 * v) * (1 + 0.06 * sin(u * 170)),
    ]);
    skin(60, 1, (u, v) => [mid - L + 2 * L * u, H, south + o - 0.24 * v, c, 1.02]);
    for (const s of sides)
      skin(1, 1, (u, v) => [mid + s * L, h + (H - h) * v, 0.2 + (south + o - 0.2) * u, c, 0.7 + 0.3 * v], [
        mid,
        -0.3,
        4,
      ]);
  }
  for (let i = 0; i < 8; i++)
    at(
      mid - 7.97 + i * 2.277,
      -0.012,
      south + 0.0,
      () =>
        board(2.262, 0.2, 0.022, pick([pale, drift, mix(pale, silver, 0.3)]), {
          live: 0.003,
          cracks: 3,
          rows: 4,
          cols: 7,
        }),
      0,
      -half,
    );
  for (let i = 0; i < 12; i++)
    at(mid - 8.4 + i * 1.527, -0.31, south + 0.165, () =>
      board(1.5, 0.34, 0.045, pick(timber), { paint: paints[(i * 3) % 8], wear: 0.36 }),
    );
  rope(
    linen,
    0.05,
    Array.from({ length: 40 }, (_, i) => [
      mid - 9.2 + (18.4 * i) / 39,
      -0.075 + 0.012 * sin(i),
      south + 0.15,
    ]),
  );
  for (let i = 0; i < 11; i++) {
    const x = mid - 8.4 + i * 1.68;
    rope(
      linen,
      0.026,
      Array.from({ length: 13 }, (_, j) => [
        x + 0.02 * sin(j),
        -0.075 + 0.085 * sin((tau * j) / 12),
        south + 0.15 + 0.085 * cos((tau * j) / 12),
      ]),
    );
  }

  // Side rails: posts, two bleached poles and sample mats airing over them.
  const matArt = [
    {
      ground: denim,
      edge: cream,
      art: (x, y) => {
        const r = hypot(x, y * 1.05),
          a = atan2(y, x);
        return r < 0.92 && sin(r * 11 - a) > 0.1 ? (r < 0.45 ? cream : sky) : null;
      },
    }, // surf
    {
      ground: sun,
      edge: rust,
      art: (x, y) => {
        const z = y + 0.0,
          q = x - 0.28 * (abs(((z * 1.4 + 9) % 1) - 0.5) * 4 - 1);
        return abs(q) < 0.24 && abs(y) < 0.86 ? cream : abs(q) < 0.36 && abs(y) < 0.92 ? rust : null;
      },
    }, // thunder
    {
      ground: wine,
      edge: sun,
      art: (x, y) => {
        const h = 0.82 * cos(x * 2.1) + 0.22 * sin(x * 13);
        return abs(x) < 0.8 && y < h - 0.25 && y > -0.8
          ? y < h - 0.75
            ? lemon
            : y < h - 0.5
              ? sun
              : coral
          : null;
      },
    }, // fire
    {
      ground: sky,
      edge: milk,
      art: (x, y) => {
        const a = atan2(y, x),
          r = hypot(x, y);
        return r < 0.85 &&
          (abs(sin(a * 3)) < 0.17 / max(0.2, r) || (abs(r - 0.55) < 0.09 && abs(sin(a * 3)) < 0.55))
          ? milk
          : null;
      },
    }, // snow
    {
      ground: pink,
      edge: wine,
      art: (x, y) => {
        const q = [x * 1.25, y * 1.2 - 0.05],
          v = sq(q[0]) + sq(q[1]) - 0.5;
        return v * v * v < sq(q[0]) * q[1] ** 3 * 1.2 ? red : null;
      },
    }, // attract
    {
      ground: bark,
      edge: sun,
      art: (x, y) =>
        abs(y - 0.35 * sin(x * 7) * (0.5 + 0.5 * abs(x))) < 0.13 && abs(x) < 0.9
          ? night
          : abs(y - 0.35 * sin(x * 7) * (0.5 + 0.5 * abs(x))) < 0.22 && abs(x) < 0.93
            ? honey
            : null,
    }, // fissure
  ];
  function drape(m, Z, w, s, X, top) {
    // s: which way the room lies
    const a0 = 0.5,
      over = 0.13,
      a1 = 0.34,
      L = a0 + over + a1;
    const f = (u, v) => {
      const d = v * L,
        x = Z + (u - 0.5) * w,
        ruck = 0.014 * sin(u * 19 + Z * 3) * (d < a0 ? 1 - d / a0 : 0);
      if (d < a0) return [X + s * (0.075 + ruck + 0.02 * (1 - d / a0)), top - a0 + d, x, 0];
      if (d < a0 + over) {
        const t = (PI * (d - a0)) / over;
        return [X + s * 0.075 * cos(t), top + 0.06 * sin(t), x, 0];
      }
      return [X - s * 0.085, top - (d - a0 - over), x, 0];
    };
    skin(22, 24, f, [X, top - 0.2, Z], (u, v) => {
      const x = 2 * u - 1,
        y = ((v * L) / a0) * 2 - 1;
      if (abs(x) > 0.93 || v < 0.03) return [m.edge, 1];
      if (abs(x) > 0.86 || v < 0.07) return [m.ground, 0.8];
      return [m.art(-s * x * 1.12, y * 1.12) ?? m.ground, 1.02];
    });
    for (let i = 0; i <= 16; i++) {
      const z = Z + (i / 16 - 0.5) * w;
      tube(
        m.edge,
        0.008,
        [
          [X + s * 0.095, top - a0, z],
          [X + s * 0.1, top - a0 - 0.06, z + jitter(0.012)],
        ],
        1,
        5,
      );
    }
  }
  for (const s of sides) {
    const X = mid + s * 9.2;
    for (const [i, z] of [0.95, 2.6, 4.25, 5.9, 7.4].entries()) {
      log(
        drift,
        0.085,
        [
          [X, -0.05, z],
          [X + 0.012 * s, 0.4, z + 0.02],
          [X, 0.8 + 0.05 * (i % 2), z],
        ],
        { m: 11 },
      );
      lash(X, 0.6, z, 0.1, 3);
    }
    log(
      pale,
      0.052,
      [
        [X, 0.655, 0.8],
        [X + 0.02, 0.67, 3],
        [X - 0.015, 0.65, 5.2],
        [X, 0.66, 7.55],
      ],
      { m: 9, steps: 34 },
    );
    log(
      drift,
      0.042,
      [
        [X, 0.32, 0.8],
        [X - 0.02, 0.3, 3.5],
        [X, 0.33, 7.5],
      ],
      { m: 8, steps: 26 },
    );
    for (let j = 0; j < 3; j++) drape(matArt[(s > 0 ? 0 : 3) + j], [1.78, 3.42, 5.08][j], 1.05, -s, X, 0.7);
  }
  finish("Cut edge, rails and airing mats");

  // --- North wall. Overlapping drift planks above faded boat paint.
  const face = 0.5,
    doors = [
      [lift, 0.84, 2.12],
      [down, 0.62, 2.0],
      [up, 0.62, 2.0],
    ];
  const arch = (t, W, H) => [W * sin(half * t), H * (1 - abs(sin(half * t)) ** 3.4) ** 0.5];
  const H = 2.86;
  // How far a door opening reaches at height y, in either direction.
  const gape = (W, h, y) => (y >= h ? 0 : W * min(1, (1 - sq(y / h)) ** (1 / 3.4)));
  function runs(y0, y1) {
    // clear stretches of wall across a course
    let a = -0.85;
    const out = [];
    for (const [X, W, h] of doors) {
      const g = gape(W, h, min(y0, y1));
      if (g > 0) {
        out.push([a, X - g + 0.05]);
        a = X + g - 0.05;
      }
    }
    out.push([a, 17.85]);
    return out;
  }
  for (const [a, b] of runs(0, 0)) skin(4, 2, (u, v) => [a + (b - a) * u, H * v, 0.3, umber, 0.5]);
  for (const [X, W, h] of doors)
    skin(30, 1, (u, v) => {
      const [q, g] = arch(2 * u - 1, W, h);
      return [X + q, g + (H - g) * v, 0.3, umber, 0.5];
    });
  for (const [X, W, h] of doors)
    skin(
      36,
      4,
      (u, v) => {
        const [q, g] = arch(2 * u - 1, W + 0.02, h + 0.02);
        return [X + q, g, face - 0.44 * v, mix(honey, umber, 0.25 + 0.5 * v), 0.9 - 0.4 * v];
      },
      [X, 9, 0],
    );
  skin(1, 1, (u, v) => [-0.85 + 18.7 * u, 0.02 + 0.06 * v, face + 0.01, umber, 0.7]);
  {
    // lower course: upright boat boards, worn sea-glass paint
    for (let x = -0.85; x < 17.84;) {
      const w = 0.2 + 0.09 * random(),
        X = x + w / 2;
      if (!doors.some(([a, W]) => abs(X - a) < W + w / 2 - 0.02))
        at(
          X,
          0.46,
          face - 0.03,
          () =>
            board(0.92, w - 0.012, 0.04, drift, {
              paint: mix(pick([sea, sea, mint, teal, sky]), cream, 0.12 * random()),
              wear: 0.33,
              live: 0.003,
              cracks: 3,
              rows: 4,
              cols: 7,
            }),
          0,
          0,
          half,
        );
      x += w;
    }
    let y = 0.94,
      row = 0;
    while (y < H - 0.04) {
      const h = 0.25 + 0.06 * random();
      for (const [a, b] of runs(y, y + h)) {
        let x = a;
        while (x < b - 0.02) {
          const L = min(b - x, 1.5 + 1.9 * random()),
            e = b - x - L < 0.5 ? b - x : L;
          at(
            x + e / 2,
            y + h / 2,
            face - 0.05 + 0.012 * (row % 2) + 0.012 * random(),
            () =>
              board(e - 0.012, h + 0.012, 0.045, pick(timber), {
                live: 0.014,
                paint: random() < 0.12 ? mix(pick(paints), drift, 0.3) : null,
                wear: 0.6,
                cracks: 3.2,
                rows: 6,
              }),
            0,
            -0.03,
          );
          x += e;
        }
      }
      y += h;
      row++;
    }
  }
  // Rope dado, crown log and cloth pennants.
  for (const [a, b] of runs(0.93, 0.93))
    rope(
      linen,
      0.036,
      Array.from({ length: max(3, ceil((b - a) * 2)) }, (_, i) => [
        a + ((b - a) * i) / (max(3, ceil((b - a) * 2)) - 1),
        0.935 + 0.01 * sin(i * 2),
        face + 0.03,
      ]),
    );
  log(
    drift,
    0.17,
    [
      [-1, H + 0.03, 0.42],
      [3, H + 0.09, 0.4],
      [8, H + 0.02, 0.44],
      [13, H + 0.1, 0.4],
      [18, H + 0.03, 0.42],
    ],
    { m: 16, steps: 110 },
  );
  log(
    pale,
    0.15,
    [
      [-1, H + 0.15, 0.22],
      [5, H + 0.19, 0.2],
      [12, H + 0.16, 0.24],
      [18, H + 0.18, 0.2],
    ],
    { m: 12, steps: 90 },
  );
  const posts = [0.42, 3.62, 5.28, 11.72, 14.5];
  for (const x of posts.slice(0, 4)) {
    log(
      mix(drift, pale, 0.4),
      0.095,
      [
        [x, 0, face + 0.05],
        [x + 0.025, 0.9, face + 0.07],
        [x - 0.015, 1.8, face + 0.05],
        [x, H, face + 0.06],
      ],
      { m: 12, steps: 26 },
    );
    lash(x + 0.01, 0.9, face + 0.07, 0.115, 3);
    lash(x, H - 0.32, face + 0.055, 0.115, 4);
  }
  const prints = [
    // small textile patterns, as [ground, figure, test]
    [coral, cream, (x, y) => abs(sin(x * 26)) < 0.42],
    [sea, cream, (x, y) => hypot(((x * 9 + 50) % 1) - 0.5, ((y * 9 + 50) % 1) - 0.5) < 0.28],
    [lemon, rust, (x, y) => abs(sin((x + y) * 18)) < 0.3],
    [indigo, ice, (x, y) => abs(((x * 8 + 40) % 1) - 0.5) + abs(((y * 8 + 40) % 1) - 0.5) < 0.27],
    [pink, wine, (x, y) => abs(sin(y * 28)) < 0.36],
    [cream, teal, (x, y) => abs(sin((x - y) * 18)) < 0.3],
    [violet, lemon, (x, y) => hypot(((x * 8 + 50) % 1) - 0.5, ((y * 8 + 50) % 1) - 0.5) < 0.24],
  ];
  function bunting(a, b, y, sag, z, count) {
    const f = (t) => [a + (b - a) * t, y - sag * 4 * t * (1 - t), z];
    rope(
      cream,
      0.017,
      Array.from({ length: 13 }, (_, i) => f(i / 12)),
      6,
    );
    for (let i = 0; i < count; i++) {
      const [x, Y, Z] = f((i + 0.5) / count),
        w = ((b - a) / count) * 0.82,
        [g, k, test] = prints[(i * 3 + round(a) + 7) % 7],
        twist = jitter(0.12);
      skin(
        10,
        12,
        (u, v) => {
          const q = ((2 * u - 1) * (1 - v * 0.96) * w) / 2;
          return [
            x + q + twist * v * 0.2,
            Y - 0.02 - 0.34 * v,
            Z + 0.02 + 0.03 * sin(q * 22 + i) * v + 0.03 * sin(v * 3),
            0,
          ];
        },
        null,
        (u, v) => [test(((2 * u - 1) * (1 - v) * w) / 2, v * 0.34) ? k : g, 1.08],
      );
    }
  }
  bunting(3.72, 5.2, 2.78, 0.1, face + 0.17, 4);
  bunting(11.8, 17.5, 2.74, 0.12, face + 0.19, 13);
  bunting(-0.7, 0.35, 2.76, 0.05, face + 0.17, 3);
  finish("Drift plank wall");

  // --- Portals: bent logs, rope lashings, stitched floor discs.
  function disc(y, r, c, draw) {
    at(
      0,
      y,
      face + 0.24,
      () => {
        at(
          0,
          0,
          0,
          () =>
            turn(
              0,
              0,
              0,
              [
                [0, r * 1.1, umber],
                [0.05, r * 1.16, bark],
                [0.09, r * 1.13, rust],
                [0.1, r * 1.04, pale],
                [0.105, r * 0.8, drift],
                [0.108, r * 0.76, pale],
              ],
              26,
              (t, i) => 1 + 0.025 * sin(5 * t) + 0.015 * sin(9 * t),
            ),
          0,
          half,
        );
        puff(c, oval(r * 0.88, r * 0.88, 26), 0.05, 0.1, cream);
        draw();
      },
      0,
      -0.3,
    );
  }
  function portal(X, W, h) {
    at(X, 0, 0, () => {
      for (const s of sides) {
        const line = Array.from({ length: 9 }, (_, i) => {
          const [x, y] = arch(s * (1 - i * 0.115), W + 0.1, h + 0.1);
          return [x, i ? y : 0, face + 0.08 + 0.02 * sin(i * 2)];
        });
        line.push([-s * 0.06, h + 0.13, face + 0.07]);
        log(s < 0 ? drift : mix(pale, drift, 0.4), 0.1, line, { m: 12, steps: 36 });
      }
      for (const s of sides) {
        rope(
          linen,
          0.026,
          Array.from({ length: 41 }, (_, j) => [
            s * (W + 0.09) + 0.125 * cos((tau * j) / 8),
            1.12 + j * 0.0055,
            face + 0.09 + 0.125 * sin((tau * j) / 8),
          ]),
        );
        lash(s * (W + 0.1), 0.06, face + 0.09, 0.12, 2);
      }
    });
  }
  portal(lift, 0.84, 2.12);
  portal(down, 0.62, 2.0);
  portal(up, 0.62, 2.0);
  at(lift, 0, 0, () => disc(2.44, 0.3, indigo, () => digits(0.13, cream, 0.165, 0.075)));
  at(down, 0, 0, () => disc(2.32, 0.27, teal, () => digits(0.115, cream, 0.165, 0.075, [4, "F"])));
  at(up, 0, 0, () =>
    disc(2.32, 0.27, sky, () => {
      // the roof deck: a sun over a strip of sea
      puff(sun, oval(0.1, 0.1, 18, 0, 0.03), 0.04, 0.145);
      for (let i = 0; i < 11; i++) {
        const a = (tau * i) / 11 + 0.2;
        plate(lemon, 0.158, [
          [0.125 * cos(a - 0.13), 0.03 + 0.125 * sin(a - 0.13)],
          [0.19 * cos(a), 0.03 + 0.19 * sin(a)],
          [0.125 * cos(a + 0.13), 0.03 + 0.125 * sin(a + 0.13)],
        ]);
      }
      tube(
        milk,
        0.014,
        Array.from({ length: 9 }, (_, i) => [-0.17 + 0.0425 * i, -0.15 + 0.018 * (i % 2), 0.155]),
        24,
        6,
      );
    }),
  );

  // Lift doors: coral lacquer over woven cane, a lit porthole in each leaf.
  at(lift, 0, 0, () => {
    skin(1, 1, (u, v) => [(u - 0.5) * 1.8, 0.006, 0.52 - 0.45 * v, bark, 0.8]);
    for (let i = 0; i < 4; i++)
      skin(1, 1, (u, v) => [(u - 0.5) * 1.56, 0.01, 0.47 - 0.05 * i - 0.018 * v, i % 2 ? bronze : gold, 1]);
    for (const s of sides)
      at(s * 0.42, 0, 0.24, () => {
        skin(1, 8, (u, v) => [(u - 0.5) * 0.835, 2.14 * v, 0, coral, 0.85 + 0.2 * v]);
        // Cane panel: over-under strips modelled as crossing humps.
        const cane = (y0, y1) => {
          const nx = 10,
            ny = round((y1 - y0) / 0.062);
          for (let i = 0; i < nx; i++)
            for (let j = 0; j < ny; j++) {
              const over = (i + j) % 2,
                x = -0.31 + (0.62 * (i + 0.5)) / nx,
                y = y0 + ((y1 - y0) * (j + 0.5)) / ny,
                a = 0.034,
                b = ((y1 - y0) / ny) * 0.55;
              skin(over ? 3 : 2, over ? 2 : 3, (u, v) => {
                const q = 2 * u - 1,
                  r = 2 * v - 1;
                return [
                  x + q * (over ? a * 1.15 : a * 0.8),
                  y + r * (over ? b * 0.8 : b * 1.15),
                  0.018 + 0.014 * (over ? cos(q * 1.4) : cos(r * 1.4)),
                  over ? honey : linen,
                  0.8 + 0.25 * (over ? cos(q * 1.3) : cos(r * 1.3)),
                ];
              });
            }
        };
        cane(0.16, 0.98);
        for (const [x, y, w, h] of [
          [0, 0.09, 0.72, 0.1],
          [0, 1.05, 0.72, 0.1],
          [-0.36, 1.05, 0.1, 1.98],
          [0.36, 1.05, 0.1, 1.98],
        ])
          gloss(() => at(x, y - h / 2, 0.0, () => slab(red, 0, 0, w / 2, 0.035, 0, h, { e: 6, m: 16 })));
        gloss(() => {
          at(0, 1.5, 0.02, () => {
            skin(24, 5, (u, v) => [
              0.21 * v * cos(tau * u),
              0.21 * v * sin(tau * u),
              0.012,
              ramp([lemon, salmon, coral], v * 0.8),
              1.65 - 0.5 * v,
            ]);
            tube(
              brass,
              0.036,
              Array.from({ length: 25 }, (_, i) => [
                0.225 * cos((tau * i) / 24 + 0.01),
                0.225 * sin((tau * i) / 24 + 0.01),
                0.03,
              ]),
              48,
              8,
            );
            for (let i = 0; i < 8; i++)
              bead(
                gold,
                0.225 * cos((tau * i) / 8 + 0.2),
                0.225 * sin((tau * i) / 8 + 0.2),
                0.066,
                0.013,
                0.013,
                6,
              );
            plate(plum, 0.02, [
              [-0.12, -0.07],
              [0.12, -0.07],
              [0.075, -0.13],
              [-0.075, -0.13],
            ]);
            plate(milk, 0.02, [
              [-0.01, -0.05],
              [-0.01, 0.13],
              [-0.11, -0.05],
            ]);
            plate(red, 0.02, [
              [0.012, -0.05],
              [0.012, 0.1],
              [0.09, -0.05],
            ]);
          });
          tube(
            gold,
            0.02,
            [
              [-s * 0.33, 0.95, 0.06],
              [-s * 0.3, 1.05, 0.1],
              [-s * 0.33, 1.15, 0.06],
            ],
            8,
            7,
          );
        });
      });
    // Glass-float dial: five floors, the fifth alight.
    for (let i = 0; i < 5; i++) {
      const t = -0.8 + 0.4 * i,
        [x, y] = arch(t, 0.98, 2.27);
      gloss(() => bead(i === 4 ? lamp : [sea, teal, denim, mint][i], x, y, face + 0.24, 0.062, 0.062, 14));
      lash(x, y - 0.05, face + 0.24, 0.045, 1, linen, 0.012);
    }
    at(1.19, 1.08, 0.6, () => {
      slab(bark, 0, 0, 0.1, 0.04, -0.17, 0.36, { m: 20 });
      gloss(() => {
        bead(lamp, 0, 0.09, 0.05, 0.04, 0.04, 12);
        bead(coral, 0, -0.05, 0.05, 0.036, 0.036, 12);
      });
    });
  });

  // Stairs. Plank treads; daylight pours down the roof flight.
  for (const [X, rise, cs] of [
    [down, -0.17, [indigo, denim, sky]],
    [up, 0.17, [sky, ice, milk]],
  ])
    at(X, 0, 0, () => {
      const run = 0.27,
        W = 0.57,
        open = rise > 0;
      for (let i = 0; i < (open ? 6 : 9); i++) {
        const z = 0.5 - i * run,
          y = rise * (i + 1),
          k = open ? 1.1 + 0.09 * i : 1;
        at(
          0,
          y - 0.045,
          z - run / 2 + 0.02,
          () =>
            board(2 * W, run + 0.02, 0.045, mix(pick(timber), cream, open ? 0.3 : 0).multiplyScalar(k), {
              live: 0.004,
              cracks: 4,
            }),
          0,
          -half,
        );
        if (open)
          skin(6, 2, (u, v) => [
            (2 * u - 1) * W,
            rise * i + (rise - 0.03) * v,
            z + 0.004,
            mix([sea, mint, cream, salmon][i % 4], drift, 0.25),
            (0.95 + 0.25 * v) * k,
          ]);
        for (const s of sides)
          rope(
            linen,
            0.014,
            [
              [s * 0.44, y + 0.006, z + 0.03],
              [s * 0.44, y + 0.006, z - run + 0.05],
            ],
            5,
          );
      }
      for (const s of sides)
        skin(
          10,
          10,
          (u, v) => [
            s * (W + 0.03),
            -1.6 + (4.45 - (open ? 2.0 : 2.75) * u) * v,
            0.1 - (open ? 1.45 : 2.2) * u,
            ramp(open ? [honey, pale, cream] : [bark, rust, honey], v * 0.9 + 0.05),
            open ? 1.15 + 0.4 * u : 1.1 - 0.35 * u,
          ],
          [s * 2, 1, -1],
        );
      skin(16, 18, (u, v) => [
        (2 * u - 1) * (W + 0.03),
        -1.6 + (open ? 2.7 : 1.7) * v,
        open ? -1.32 : -2.0,
        ramp(cs, v),
        open ? 1.7 : 0.95,
      ]);
      for (const s of sides) {
        log(
          pale,
          0.07,
          [
            [s * 0.74, 0, 0.84],
            [s * 0.745, 0.4, 0.85],
            [s * 0.74, 0.82, 0.84],
          ],
          { m: 11 },
        );
        lash(s * 0.74, 0.6, 0.84, 0.082, 2);
        rope(cream, 0.03, [
          [s * 0.74, 0.7, 0.84],
          [s * 0.62, 0.62, 0.55],
          [s * 0.54, open ? 0.84 : 0.55, 0.2],
          [s * 0.53, 0.74 + rise * 3.4, -0.6],
          [s * 0.53, 0.74 + rise * (open ? 5 : 7), open ? -1.1 : -1.6],
        ]);
      }
    });
  finish("Lift, stairs and rope portals");

  // --- Portholes over the bay, one on each side of the great quilt.
  for (const [X, flip] of [
    [6.42, 1],
    [10.58, -1],
  ])
    at(X, 1.78, face + 0.02, () => {
      const R = 0.52,
        L = 1.5;
      skin(44, 14, (u, v) => {
        const a = tau * u,
          x = R * v * cos(a),
          y = R * v * sin(a),
          h = y / R;
        return [
          x,
          y,
          0.012,
          h > -0.12
            ? ramp([lemon, ice, sky, denim], (h + 0.12) / 1.05)
            : ramp([teal, sea, mint], (h + 1) / 0.9),
          L * (h > -0.12 ? 1 : 0.92),
        ];
      });
      plate(new T.Color(teal).multiplyScalar(1.2), 0.016, [
        [-flip * 0.51, -0.062],
        [-flip * 0.44, 0.05],
        [-flip * 0.33, 0.07],
        [-flip * 0.24, 0.02],
        [-flip * 0.12, -0.062],
      ]);
      plate(new T.Color(leaf).multiplyScalar(1.3), 0.018, [
        [-flip * 0.51, -0.062],
        [-flip * 0.46, 0.0],
        [-flip * 0.36, 0.015],
        [-flip * 0.25, -0.062],
      ]);
      for (const [x, y, r] of [
        [-0.12, 0.23, 0.09],
        [0.0, 0.25, 0.12],
        [0.12, 0.22, 0.08],
        [0.25, 0.1, 0.05],
        [0.31, 0.105, 0.06],
      ])
        plate(
          new T.Color(milk).multiplyScalar(1.5),
          0.02 + r * 0.01,
          oval(r * 1.25, r * 0.62, 18, x * flip, y),
        );
      plate(new T.Color(milk).multiplyScalar(1.5), 0.024, [
        [flip * 0.16, -0.12],
        [flip * 0.16, 0.05],
        [flip * 0.26, -0.12],
      ]);
      plate(new T.Color(red).multiplyScalar(1.2), 0.024, [
        [flip * 0.08, -0.125],
        [flip * 0.28, -0.125],
        [flip * 0.24, -0.165],
        [flip * 0.11, -0.165],
      ]);
      for (let i = 0; i < 9; i++)
        plate(
          new T.Color(ice).multiplyScalar(1.6),
          0.022,
          oval(0.05 + 0.03 * random(), 0.004, 8, jitter(0.3), -0.2 - 0.03 * i),
        );
      log(
        honey,
        0.075,
        Array.from({ length: 33 }, (_, i) => [
          (R + 0.04) * cos((tau * i) / 32 + 0.3),
          (R + 0.04) * sin((tau * i) / 32 + 0.3),
          0.05,
        ]),
        { m: 12, steps: 64 },
      );
      rope(
        cream,
        0.032,
        Array.from({ length: 49 }, (_, i) => [
          (R + 0.135) * cos((tau * i) / 48),
          (R + 0.135) * sin((tau * i) / 48),
          0.06,
        ]),
      );
      for (let i = 0; i < 6; i++) {
        const a = (tau * i) / 6 + 0.26;
        rope(
          cream,
          0.02,
          Array.from({ length: 11 }, (_, j) => {
            const q = (tau * j) / 10,
              r = R + 0.055 + 0.12 * cos(q);
            return [r * cos(a) + 0.015 * sin(q), r * sin(a), 0.06 + 0.09 * sin(q)];
          }),
        );
      }
      log(
        pale,
        0.028,
        [
          [-R, 0, 0.05],
          [0, 0.01, 0.055],
          [R, 0, 0.05],
        ],
        { m: 8 },
      );
      log(
        pale,
        0.028,
        [
          [0, -R, 0.05],
          [0.01, 0, 0.06],
          [0, R, 0.05],
        ],
        { m: 8 },
      );
    });

  // --- The house quilt: two hands' worth of hearts sewn into one.
  at(8.5, 1.72, face + 0.06, () => {
    const S = 1.0,
      ring = Array.from({ length: 240 }, (_, i) => {
        const [x, y] = heartPt((tau * i) / 240);
        return [atan2(y, x), hypot(x, y) * S * 1.02];
      }).sort((a, b) => a[0] - b[0]);
    const reach = (a) => {
      let i = ring.findIndex((q) => q[0] >= a);
      if (i < 0) i = 0;
      return ring[i][1];
    };
    const snug = (x, y) => {
      const r = hypot(x, y),
        R = reach(atan2(y, x));
      return r > R ? [(x * R) / r, (y * R) / r, 0] : [x, y, min(1, (R - r) / 0.13)];
    };
    log(
      pale,
      0.06,
      [
        [-1.22, 1.06, 0.08],
        [-0.4, 1.1, 0.1],
        [0.5, 1.07, 0.1],
        [1.22, 1.1, 0.08],
      ],
      { m: 11, steps: 26 },
    );
    for (const s of sides) {
      bead(coral, s * 1.27, 1.08, 0.08, 0.075, 0.075, 12);
      for (const q of [0.4, 0.6])
        rope(
          linen,
          0.018,
          [
            [s * q, 1.16, 0.06],
            [s * q, 1.1, 0.17],
            [s * q, 0.95, 0.12],
            [s * (q + 0.05 - 0.2 * (q - 0.4)), 0.7, 0.1],
          ],
          5,
        );
    }
    const g = 0.27,
      mints = [sea, mint, teal, mix(mint, milk, 0.4), sea, mix(leaf, mint, 0.5)],
      corals = [coral, salmon, red, blush, coral, sun];
    for (let i = -8; i <= 8; i++)
      for (let j = -8; j <= 8; j++) {
        const cx = ((i + j) * g) / 2,
          cy = ((i - j) * g) / 2 - 0.05,
          r = hypot(cx, cy);
        if (r > reach(atan2(cy, cx)) + 0.1) continue;
        const left = cx < -0.001 || (abs(cx) < 0.001 && (i + 20) % 2),
          [q] = [(((i * 7 + j * 11) % 6) + 6) % 6],
          c = (left ? mints : corals)[q],
          c2 = left ? cream : milk,
          style = (((i * 5 + j * 3) % 4) + 4) % 4;
        skin(
          6,
          6,
          (u, v) => {
            const a = u - 0.5,
              b = v - 0.5,
              [x, y, e] = snug(cx + ((a + b) * g) / 2, cy + ((a - b) * g) / 2),
              pad = (sin(PI * u) * sin(PI * v)) ** 0.55;
            return [
              x,
              y,
              0.05 + 0.05 * pad * e + 0.12 * sqrt(max(0, e)) + 0.04 * (1 - r),
              0,
              0.72 + 0.32 * pad,
            ];
          },
          [0, 0, -3],
          (u, v) =>
            style === 1
              ? [floor(u * 6) % 2 ? c : mix(c, c2, 0.6), 1.06]
              : style === 2
                ? [hypot(((u * 2) % 1) - 0.5, ((v * 2) % 1) - 0.5) < 0.3 ? c2 : c, 1.06]
                : [c, 1.06],
        );
      }
    tube(
      cream,
      0.036,
      Array.from({ length: 61 }, (_, i) => {
        const [x, y] = heartPt((tau * i) / 60);
        return [x * S * 1.03, y * S * 1.03, 0.07];
      }),
      150,
      8,
    );
    // Joined seam in chunky blanket stitch, then the small shared heart.
    for (let i = 0; i < 5; i++)
      tube(
        lemon,
        0.012,
        [
          [-0.045, -0.44 - i * 0.085, 0.235 - 0.022 * i],
          [0.045, -0.44 - i * 0.085, 0.235 - 0.022 * i],
        ],
        2,
        6,
      );
    at(0, -0.03, 0.2, () => {
      puff(sun, icon.heart(0.36), 0.1, 0, cream);
      puff(lemon, icon.heart(0.22), 0.05, 0.085);
      for (const [x, y, c] of [
        [-0.1, 0.06, sea],
        [0.1, 0.07, coral],
        [0, -0.08, violet],
        [-0.03, 0.12, red],
      ])
        bead(c, x, y, 0.13, 0.018, 0.018, 8);
    });
  });
  finish("Portholes and patchwork heart");

  // --- Plush dolls. Each sits at y = 0, about one unit tall, facing +Z.
  const eye = (x, y, z, r = 0.035) =>
    gloss(() => {
      ball(night, x, y, z, r, r * 1.2, r * 0.6, 10, 6, 0);
      bead(milk, x - r * 0.25, y + r * 0.45, z + r * 0.5, r * 0.36, r * 0.36, 6);
    });
  const smile = (x, y, z, w, c = umber) =>
    tube(
      c,
      0.011,
      [
        [x - w, y + 0.02, z - 0.012],
        [x - w * 0.5, y - 0.012, z],
        [x, y + 0.012, z + 0.004],
        [x + w * 0.5, y - 0.012, z],
        [x + w, y + 0.02, z - 0.012],
      ],
      10,
      5,
    );
  const blue = 0x4fa3df,
    rose = 0xf59bb0,
    mocha = 0xb0774a;
  // The loft's own line of harbour toys. Order follows the boat from
  // stern to bow. Smaller versions of the crew are on the sales counter.
  function sailorHat(x, y, z, tilt) {
    at(
      x,
      y,
      z,
      () => {
        turn(
          0,
          0,
          0,
          [
            [0, 0.14, indigo],
            [0.033, 0.147, indigo],
            [0.037, 0.148, cream],
            [0.065, 0.189, milk],
            [0.108, 0.167, cream],
            [0.135, 0.078, milk],
          ],
          14,
        );
        bead(coral, 0, 0.143, 0, 0.037, 0.029);
        bead(brass, 0, 0.045, 0.158, 0.023);
      },
      0,
      -0.19,
      tilt,
    );
  }
  function bow(c, x, y, z) {
    for (const s of sides) pod(c, [x, y, z], [x + s * 0.158, y + 0.031, z + 0.005], 0.064, 0.032);
    bead(lemon, x, y, z + 0.027, 0.043);
  }
  function skipper() {
    // A puffin in a brass-buttoned pea coat.
    ball(denim, 0, 0.302, 0, 0.272, 0.293, 0.216);
    for (const s of sides) {
      pod(night, [s * 0.205, 0.504, 0], [s * 0.339, 0.112, 0.071], 0.095, 0.074);
      pod(sun, [s * 0.126, 0.073, -0.01], [s * 0.148, 0.074, 0.31], 0.092, 0.084);
      for (const y of [0.23, 0.34]) bead(brass, s * 0.067, y, 0.211, 0.028);
    }
    ball(night, 0, 0.65, 0, 0.31, 0.278, 0.257);
    for (const s of sides) {
      ball(milk, s * 0.107, 0.65, 0.138, 0.146, 0.178, 0.127);
      eye(s * 0.122, 0.69, 0.262, 0.049);
    }
    pod((t) => (t < 0.55 ? coral : sun), [0, 0.612, 0.205], [0, 0.524, 0.44], 0.087, 0.086);
    sailorHat(-0.038, 0.851, 0, 0.2);
  }
  function whale() {
    ball((x, y) => (y < -0.19 ? ice : teal), 0, 0.356, 0, 0.377, 0.368, 0.294, 20, 12);
    for (const s of sides) {
      pod(sea, [s * 0.27, 0.307, 0.065], [s * 0.49, 0.203, 0.094], 0.073, 0.054);
      pod(teal, [0, 0.182, -0.267], [s * 0.217, 0.365, -0.444], 0.093, 0.042);
      eye(s * 0.164, 0.415, 0.267, 0.044);
      for (let j = 0; j < 3; j++) bead(mint, s * (0.09 + 0.062 * j), 0.644 - 0.035 * j, 0.166, 0.028);
      pod(ice, [0, 0.706, 0], [s * 0.148, 0.878, 0], 0.046);
      bead(sky, s * 0.145, 0.886, 0, 0.051);
    }
    smile(0, 0.335, 0.294, 0.099);
  }
  function ray() {
    ball((x, y) => (y < -0.27 ? ice : indigo), 0, 0.412, 0, 0.241, 0.375, 0.178);
    for (const s of sides) {
      at(
        0,
        0.414,
        0,
        () => {
          puff(
            denim,
            [
              [0.05, -0.26],
              [0.274, -0.183],
              [0.47, 0.012],
              [0.428, 0.236],
              [0.25, 0.19],
              [0.053, 0.24],
            ].map(([x, y]) => [s * x, y]),
            0.083,
            -0.01,
          );
          for (let i = 0; i < 3; i++) bead(ice, s * (0.25 + 0.059 * i), 0.101 - 0.039 * i, 0.074, 0.023);
        },
        s * 0.13,
      );
      eye(s * 0.098, 0.548, 0.161, 0.041);
      pod(sky, [s * 0.091, 0.677, 0], [s * 0.173, 0.89, 0.051], 0.05);
    }
    smile(0, 0.45, 0.178, 0.058);
    tube(
      denim,
      0.031,
      [
        [0, 0.154, 0],
        [0.128, 0.043, 0],
        [0.303, 0.069, 0],
        [0.312, 0.148, 0],
      ],
      9,
      6,
      (u) => 1 - 0.68 * u,
    );
  }
  function crab() {
    ball((x, y) => (y < -0.34 ? blush : coral), 0, 0.358, 0, 0.286, 0.246, 0.214);
    for (const s of sides) {
      for (let j = 0; j < 3; j++)
        pod(
          red,
          [s * 0.166, 0.22, 0.115 - j * 0.104],
          [s * (0.29 + 0.033 * j), 0.039, 0.208 - j * 0.176],
          0.054,
        );
      tube(
        coral,
        0.055,
        [
          [s * 0.223, 0.286, 0.05],
          [s * 0.388, 0.397, 0.089],
          [s * 0.385, 0.597, 0.116],
        ],
        9,
        8,
      );
      pod(red, [s * 0.37, 0.524, 0.117], [s * 0.442, 0.889, 0.104], 0.095, 0.071);
      pod(coral, [s * 0.364, 0.55, 0.133], [s * 0.255, 0.748, 0.119], 0.066, 0.056);
      ball(blush, s * 0.111, 0.582, 0.059, 0.098, 0.113, 0.098);
      eye(s * 0.111, 0.615, 0.151, 0.054);
    }
    smile(0, 0.392, 0.213, 0.08);
  }
  function otter() {
    // The forepaws close over a scallop, with its ribs picked out in cream.
    ball(rust, 0, 0.301, 0, 0.234, 0.29, 0.203);
    ball(mocha, 0, 0.661, 0.016, 0.286, 0.259, 0.236);
    for (const s of sides) {
      ball(bark, s * 0.228, 0.821, 0, 0.09, 0.103, 0.056);
      bead(honey, s * 0.23, 0.814, 0.053, 0.053);
      pod(bark, [s * 0.126, 0.078, 0], [s * 0.186, 0.077, 0.26], 0.081);
      eye(s * 0.117, 0.696, 0.231, 0.045);
      ball(cream, s * 0.066, 0.604, 0.231, 0.096, 0.079, 0.051);
      pod(mocha, [s * 0.196, 0.379, 0.037], [s * 0.111, 0.264, 0.269], 0.061);
    }
    bead(night, 0, 0.646, 0.277, 0.043, 0.032);
    for (let j = -2; j <= 2; j++) {
      const end = [0.069 * j, 0.399 - 0.021 * j * j, 0.259];
      pod(salmon, [0, 0.208, 0.221], end, 0.052, 0.039);
      tube(cream, 0.008, [[0, 0.221, 0.246], [end[0] * 0.6, end[1] * 0.64 + 0.076, 0.283], end], 6, 4);
    }
    sailorHat(0.066, 0.857, 0.038, -0.33);
  }
  function squid() {
    for (const s of sides) {
      pod(violet, [0, 0.728, 0], [s * 0.303, 0.557, -0.055], 0.108, 0.043);
      for (const j of [0, 1]) {
        const x = s * (0.057 + 0.075 * j);
        tube(
          lilac,
          0.043,
          [
            [x, 0.37, 0],
            [x, 0.175, 0.06],
            [x * 1.18, 0.066, 0.134],
            [x * 1.48, 0.085, 0.268],
          ],
          8,
          6,
        );
      }
    }
    turn(
      0,
      0.254,
      0,
      [
        [0, 0.145, plum],
        [0.066, 0.239, lilac],
        [0.339, 0.221, lilac],
        [0.502, 0.169, violet],
        [0.656, 0.069, lilac],
        [0.719, 0.005],
      ],
      16,
    );
    for (const s of sides) eye(s * 0.098, 0.473, 0.208, 0.047);
    smile(0, 0.395, 0.231, 0.062);
    bow(coral, -0.118, 0.784, 0.097);
  }
  function turtle() {
    ball(forest, 0, 0.355, -0.094, 0.318, 0.323, 0.223);
    ball(cream, 0, 0.319, 0.038, 0.26, 0.281, 0.175);
    for (const s of sides) {
      pod(mint, [s * 0.19, 0.474, 0], [s * 0.384, 0.195, 0.074], 0.097, 0.055);
      pod(sea, [s * 0.112, 0.068, 0.045], [s * 0.232, 0.078, 0.245], 0.078, 0.068);
    }
    ball(mint, 0, 0.678, 0.12, 0.257, 0.216, 0.207);
    for (const s of sides) {
      eye(s * 0.113, 0.699, 0.305, 0.048);
      bead(teal, s * 0.171, 0.64, 0.271, 0.027);
    }
    smile(0, 0.597, 0.311, 0.071);
    bow(red, 0, 0.405, 0.219);
  }
  function octopus() {
    for (let i = 0; i < 8; i++) {
      const a = (tau * i) / 8;
      at(
        0,
        0,
        0,
        () => {
          tube(
            coral,
            0.079,
            [
              [0, 0.24, 0.119],
              [0, 0.11, 0.207],
              [0, 0.075, 0.338],
              [0.024, 0.134, 0.41],
            ],
            9,
            7,
            (u) => 1 - 0.34 * u,
          );
          bead(blush, 0.024, 0.127, 0.451, 0.031);
        },
        a,
      );
    }
    ball(coral, 0, 0.463, 0, 0.308, 0.337, 0.292, 18, 12);
    for (const s of sides) eye(s * 0.128, 0.497, 0.267, 0.047);
    bead(salmon, 0, 0.38, 0.294, 0.064, 0.073);
    bead(wine, 0, 0.38, 0.351, 0.028, 0.034);
    sailorHat(0.117, 0.746, 0, -0.33);
  }
  function seahorse() {
    tube(
      sun,
      0.115,
      [
        [0, 0.568, 0],
        [-0.089, 0.351, 0],
        [0.002, 0.115, 0],
        [0.206, 0.085, 0],
        [0.251, 0.216, 0],
        [0.153, 0.247, 0.04],
        [0.117, 0.194, 0.042],
      ],
      23,
      10,
      (u) => 1.28 - 0.995 * u,
    );
    for (const s of sides) {
      pod(salmon, [0, 0.376, 0], [s * 0.271, 0.54, -0.076], 0.097, 0.035);
      pod(sun, [s * 0.079, 0.777, 0], [s * 0.142, 0.966, 0], 0.048);
    }
    ball(sun, 0, 0.664, 0, 0.232, 0.226, 0.209);
    for (const s of sides) eye(s * 0.105, 0.716, 0.186, 0.041);
    pod(salmon, [0, 0.606, 0.157], [0, 0.581, 0.37], 0.075);
    bead(coral, 0, 0.581, 0.37, 0.069, 0.073);
    for (let j = 0; j < 3; j++) bead(lemon, -0.062, 0.382 - 0.075 * j, 0.129 - 0.017 * j, 0.058, 0.029);
  }
  function jelly() {
    for (let j = -2; j <= 2; j++) {
      const x = j * 0.116;
      tube(
        j % 2 ? sea : mint,
        0.035,
        [
          [x, 0.4, 0],
          [x + 0.043, 0.258, 0.09],
          [x, 0.163, 0.06],
          [x - 0.035, 0.055 + 0.024 * abs(j), 0.115],
        ],
        9,
        6,
        (u) => 1 - 0.48 * u,
      );
    }
    turn(
      0,
      0.324,
      0,
      [
        [0, 0.31, lilac],
        [0.052, 0.357, ice],
        [0.231, 0.304, sky],
        [0.354, 0.212, lilac],
        [0.397, 0.118, ice],
        [0.416, 0.01],
      ],
      20,
      (t) => 1 + 0.065 * sin(7 * t),
    );
    for (const s of sides) eye(s * 0.135, 0.5, 0.293, 0.044);
    smile(0, 0.428, 0.342, 0.059);
  }
  function seal() {
    ball((x, y, z) => (z > 0.52 ? milk : pale), 0, 0.325, 0, 0.284, 0.309, 0.252);
    ball(cream, 0, 0.65, 0.045, 0.3, 0.252, 0.233);
    for (const s of sides) {
      pod(pale, [s * 0.177, 0.324, 0], [s * 0.404, 0.068, 0.26], 0.074, 0.041);
      eye(s * 0.137, 0.692, 0.249, 0.045);
      ball(milk, s * 0.063, 0.595, 0.246, 0.085, 0.062, 0.055);
      for (let j = 0; j < 2; j++)
        tube(
          bark,
          0.006,
          [
            [s * 0.117, 0.616 - 0.021 * j, 0.279],
            [s * 0.234, 0.633 - 0.06 * j, 0.249],
          ],
          2,
          4,
        );
    }
    bead(night, 0, 0.633, 0.288, 0.043, 0.028);
    bow(denim, 0, 0.405, 0.197);
  }
  function starfish() {
    for (let i = 0; i < 5; i++)
      at(
        0,
        0.349,
        0,
        () => {
          pod(coral, [0, -0.116, 0], [0, 0.428, 0], 0.139, 0.111);
          for (let j = 0; j < 2; j++) bead(lemon, 0, 0.231 + 0.062 * j, 0.094 - 0.014 * j, 0.022);
        },
        0,
        0,
        (tau * i) / 5,
      );
    ball(salmon, 0, 0.346, 0, 0.202, 0.193, 0.151);
    for (const s of sides) eye(s * 0.083, 0.37, 0.138, 0.039);
    smile(0, 0.282, 0.145, 0.04);
  }
  const seat = (make, x, y, z, s = 0.5, yaw = 0, lean = -0.3) =>
    at(
      x,
      y + (0.03 * s) / 0.5,
      z,
      () => {
        make();
        // Swing tag on a red thread.
        tube(
          red,
          0.007,
          [
            [0.24, 0.3, 0.2],
            [0.32, 0.2, 0.28],
            [0.34, 0.12, 0.3],
          ],
          5,
          4,
        );
        at(
          0.34,
          0.06,
          0.31,
          () =>
            plate(cream, 0, [
              [-0.05, -0.06],
              [0.05, -0.06],
              [0.05, 0.03],
              [0.02, 0.06],
              [-0.02, 0.06],
              [-0.05, 0.03],
            ]),
          0.2,
          -0.3,
        );
      },
      yaw,
      lean,
      0,
      s,
    );

  // Turn the mast caps without the cloth brush's random nap.
  function mastCap(x, y, z, r) {
    gloss(() =>
      turn(
        x,
        y,
        z,
        [
          [-r, 0.36 * r, bronze],
          [-0.4 * r, r, brass],
          [0.42 * r, r, gold],
          [r, 0.33 * r, brass],
        ],
        10,
      ),
    );
  }

  // --- The dinghy. Lapped planks, two thwarts, a crew of twelve.
  at(2.5, 0, 3.6, () => {
    const L = 2.86,
      G = (u) => 0.47 + 0.3 * max(0, (u - 0.25) / 0.75) ** 1.9 + 0.03 * max(0, 0.25 - u),
      lo = (u) => 0.07 + 0.12 * max(0, (u - 0.72) / 0.28) ** 2;
    const B = (u) =>
      0.93 * (u < 0.38 ? 0.8 + 0.2 * sin((half * u) / 0.38) : max(0, 1 - ((u - 0.38) / 0.63) ** 2.5) ** 0.72);
    const hull = (s, inner) => (u, v) => {
      const lap = inner ? 0 : 0.03 * (1 - ((v * 5) % 1)),
        q = v ** 0.42,
        w = max(0, B(u) * q - (inner ? 0.045 : 0));
      const y = lo(u) + (G(u) - lo(u)) * v;
      return [s * (w + lap * step(0, 0.1, w)), y, L * u * (1 + 0.02 * v * u)];
    };
    for (const s of sides) {
      skin(44, 20, hull(s, false), [0, 0.4, 1.3], (u, v) => {
        const k = (v * 5) % 1,
          r = sin(u * 41 + floor(v * 5) * 3) + sin(u * 17 + v * 30) + 0.6 * sin(u * 97 + v * 61),
          worn = r > 1.5;
        const c = v > 0.8 ? coral : v > 0.6 ? cream : sea;
        return [worn ? drift : c, 0.72 + 0.34 * k];
      });
      skin(
        36,
        8,
        (u, v) => {
          const [x, y, z] = hull(s, true)(u, 0.35 + 0.65 * v);
          return [x, y, z, honey, 0.6 + 0.4 * v];
        },
        [s * 4, 0.5, 1.3],
      );
      const rail = Array.from({ length: 25 }, (_, i) => {
        const u = (i / 24) * 0.995;
        return [s * (B(u) - 0.01), G(u) + 0.015, L * u * (1 + 0.02 * u)];
      });
      log(pale, 0.05, rail, { m: 9, steps: 50 });
      rope(
        linen,
        0.026,
        rail.map(([x, y, z]) => [x + s * 0.055, y - 0.06, z]),
      );
      // Painted rubbing strip with two short bindings round each gunwale.
      tube(
        teal,
        0.022,
        rail.map(([x, y, z]) => [x + s * 0.041, y + 0.032, min(z, L + 0.014)]),
        42,
        6,
      );
      for (const i of [5, 16]) {
        const [x, y, z] = rail[i],
          slope = (rail[i + 1][0] - rail[i - 1][0]) / (rail[i + 1][2] - rail[i - 1][2]);
        at(
          x,
          y,
          z,
          () =>
            tube(
              sun,
              0.014,
              Array.from({ length: 31 }, (_, j) => {
                const t = (tau * j) / 10;
                return [0.061 * cos(t), 0.061 * sin(t), 0.003 * j - 0.045];
              }),
              24,
              4,
            ),
          atan2(slope, 1),
        );
      }
    }
    skin(
      12,
      8,
      (u, v) => {
        const q = 2 * u - 1,
          y = lo(0) + (G(0) - lo(0)) * v;
        return [
          q * B(0) * max(0.02, v) ** 0.42,
          y,
          0.005,
          v > 0.8 ? coral : v > 0.6 ? cream : sea,
          0.7 + 0.3 * v,
        ];
      },
      [0, 0.4, 2],
    );
    at(0, G(0) - 0.02, 0.01, () => slab(pale, 0, 0, 0.74, 0.05, 0, 0.06, { m: 20 }));
    log(
      honey,
      0.065,
      [
        [0, 0.05, L * 0.9],
        [0, 0.35, L * 0.99],
        [0, 0.86, L * 1.04],
      ],
      { m: 10 },
    );
    lash(0, 0.72, L * 1.03, 0.075, 3);
    // Cradle chocks keep her upright.
    for (const z of [0.62, 2.05])
      for (const s of sides)
        at(s * 0.62, 0, z, () => {
          slab(bark, 0, 0, 0.2, 0.075, 0, 0.13);
          slab(rust, s * 0.03, 0, 0.13, 0.065, 0.12, 0.1);
        });
    // Patchwork quilt billowing between the ribs.
    const quilt = (u, v) => {
      const z = 0.06 + (L - 0.3) * v,
        w = max(0.02, B(clamp(z / L)) - 0.07),
        x = (2 * u - 1) * w;
      return [
        x,
        0.33 +
          0.035 * sin(x * 6 + v * 9) +
          0.03 * cos(v * 21 + x * 3) +
          0.1 * step(0.72, 1, v) +
          0.05 * sq(2 * u - 1),
        z,
      ];
    };
    const patch = [wine, sun, indigo, salmon, cream, sea, violet];
    skin(24, 38, quilt, null, (u, v) => {
      const i = floor(u * 6),
        j = floor(v * 9.5),
        a = (u * 6) % 1,
        b = (v * 9.5) % 1,
        [g, f, test] = prints[(((i * 2 + j * 3) % 7) + 7) % 7];
      return [
        (i + j) % 2 ? patch[(i + j * 2) % 7] : test(a * 0.2, b * 0.2) ? f : g,
        min(a, b) < 0.14 ? 0.82 : 1.02,
      ];
    });
    const crew = [
      [skipper, -0.47, 0.4],
      [whale, 0.02, 0.36],
      [ray, 0.5, 0.42],
      [crab, -0.52, 0.98],
      [otter, 0.02, 0.94],
      [squid, 0.5, 1.0],
      [turtle, -0.49, 1.55],
      [octopus, 0.03, 1.5],
      [seahorse, 0.53, 1.56],
      [jelly, -0.27, 2.06],
      [seal, 0.24, 2.04],
      [starfish, 0.0, 2.4],
    ];
    for (const [k, x, z] of crew)
      seat(
        k,
        x,
        (k === starfish ? 0.47 : 0.345) + 0.12 * step(1.2, 0.3, z),
        z,
        k === starfish ? 0.4 : k === whale || k === turtle || k === octopus ? 0.56 : 0.52,
        -x * 0.35 + jitter(0.12),
      );
    // Swallowtail with a sewn binding and a padded heart at the hoist.
    log(
      pale,
      0.022,
      [
        [0.68, 0.4, 0.06],
        [0.68, 1.36, 0.04],
      ],
      { m: 7 },
    );
    mastCap(0.68, 1.36, 0.04, 0.045);
    const flag = (u, v) => {
      const x = u * (0.67 - 0.19 * (1 - abs(2 * v - 1)) * u ** 3);
      return [
        0.68 - x,
        1.3 - 0.36 * v - 0.09 * x + 0.035 * sin(10 * x),
        0.045 + 0.065 * sin(9 * x),
        coral,
        0.92 + 0.23 * cos(9 * x),
      ];
    };
    skin(24, 8, flag);
    for (const v of [0, 1])
      tube(
        lemon,
        0.012,
        Array.from({ length: 25 }, (_, i) => flag(i / 24, v).slice(0, 3)),
        24,
        5,
      );
    at(0.51, 1.135, 0.103, () => puff(cream, icon.heart(0.091), 0.023));
  });
  // Net floats and a fender fill the bow corners.
  const float = (c, x, y, z, r) => {
    gloss(() => ball(c, x, y, z, r, r, r, 20, 12, 0));
    for (let i = 0; i < 4; i++) {
      const a = (PI * i) / 4 + 0.3;
      tube(
        linen,
        0.009,
        Array.from({ length: 17 }, (_, j) => {
          const t = (tau * j) / 16;
          return [
            x + (r + 0.006) * cos(t) * cos(a),
            y + (r + 0.006) * sin(t),
            z + (r + 0.006) * cos(t) * sin(a),
          ];
        }),
        24,
        5,
      );
    }
    for (const h of [-0.45, 0.35])
      tube(
        linen,
        0.009,
        Array.from({ length: 17 }, (_, j) => [
          x + (r + 0.006) * sqrt(1 - h * h) * cos((tau * j) / 16),
          y + h * r,
          z + (r + 0.006) * sqrt(1 - h * h) * sin((tau * j) / 16),
        ]),
        24,
        5,
      );
    bead(linen, x, y + r, z, 0.025);
  };
  float(sea, 1.78, 0.19, 6.2, 0.17);
  float(teal, 2.06, 0.13, 6.36, 0.115);
  float(sky, 1.7, 0.1, 5.88, 0.09);
  for (let i = 0; i < 4; i++)
    rope(
      linen,
      0.036,
      Array.from({ length: 25 }, (_, j) => {
        const t = (tau * j) / 24,
          r = 0.235 - 0.012 * i;
        return [3.2 + r * cos(t), 0.045 + 0.068 * i, 6.16 + r * sin(t)];
      }),
    );
  float(coral, 3.2, 0.34, 6.16, 0.1);
  finish("Beached dinghy and plush crew");

  // --- Cushions. paint(x,z) in −1…1 dyes each facet of the cover.
  function cushion(w, d, h, paint, { e = 3.4, pipe = cream, m = 36, button = null, scallop = 0 } = {}) {
    const out = blob(0, 0, w, d, e),
      rim = (u) => {
        const [x, z] = out(u),
          k = 1 + scallop * cos(tau * u * round(12));
        return [x * k, z * k];
      };
    for (const s of sides)
      skin(
        m,
        s > 0 ? 9 : 3,
        (u, v) => {
          const [x, z] = rim(u),
            r = 1 - v,
            pucker = 1 + 0.035 * sin(u * tau * 11 + s) * r ** 5;
          const y =
            (1 - r ** 3.2) ** 0.62 *
            (1 - (button === null ? 0 : 0.5 * exp(-sq(r / 0.13)))) *
            (1 - 0.13 * r ** 2 * (0.5 + 0.5 * cos(u * tau * 4 + PI)));
          return [x * r * pucker, h + s * h * y, z * r * pucker, 0, s > 0 ? 0.84 + 0.2 * y : 0.6];
        },
        [0, h, 0],
        (u, v) => {
          const [x, z] = rim(u);
          return s > 0
            ? [paint((x / w) * (1 - v), (z / d) * (1 - v), u, 1 - v), 1.02]
            : [paint(x / w, z / d, u, 1), 0.8];
        },
      );
    tube(
      pipe,
      0.021,
      Array.from({ length: 45 }, (_, i) => {
        const [x, z] = rim((i % 44) / 44);
        return [x * 1.01, h, z * 1.01];
      }),
      60,
      5,
    );
    if (button !== null) gloss(() => ball(button, 0, h * 1.62, 0, 0.034, 0.02, 0.034, 10, 6, 0));
    if (e > 2.6)
      for (const a of sides)
        for (const b of sides)
          at(a * w * 0.82, h, b * d * 0.82, () => {
            bead(pipe, 0, 0, 0, 0.028);
            for (let i = 0; i < 4; i++)
              tube(
                pipe,
                0.009,
                [
                  [0, 0, 0],
                  [a * (0.05 + 0.02 * i), -0.03, b * (0.09 - 0.02 * i)],
                ],
                2,
                4,
              );
          });
  }
  const stuck = (h, draw, z = 0) => at(0, h * 1.9, z, draw, 0, -half);
  const cover = [
    // Sleeping seal.
    () => {
      cushion(0.31, 0.29, 0.095, () => ice, { e: 2.5, pipe: teal });
      for (const s of sides) {
        pod(sky, [s * 0.21, 0.11, -0.03], [s * 0.37, 0.085, 0.136], 0.08, 0.055);
        ball(milk, s * 0.047, 0.187, 0.061, 0.065, 0.025, 0.06, 12, 7);
        tube(
          night,
          0.011,
          [
            [s * 0.065, 0.191, -0.081],
            [s * 0.107, 0.19, -0.059],
            [s * 0.149, 0.181, -0.081],
          ],
          6,
          5,
        );
        for (const z of [0.045, 0.08])
          tube(
            teal,
            0.005,
            [
              [s * 0.087, 0.207, z],
              [s * 0.18, 0.186, z * 1.3],
            ],
            2,
            4,
          );
      }
      bead(night, 0, 0.218, 0.039, 0.023);
    },
    () =>
      cushion(0.29, 0.29, 0.1, (x, z, u, r) => (r > 0.8 ? sea : r > 0.55 ? cream : r > 0.3 ? sea : mint), {
        e: 2,
        button: cream,
      }),
    () =>
      cushion(
        0.28,
        0.28,
        0.095,
        (x, z) => {
          const q = z * 2.4 + 0.32 * abs(((x * 2.4 + 9) % 1) * 2 - 1);
          return [coral, cream, wine, cream][((floor(q * 1.7) % 4) + 4) % 4];
        },
        { button: sun },
      ),
    () =>
      cushion(0.3, 0.3, 0.1, (x, z, u, r) => ((((u * 6 + r * 1.15) % 1) + 1) % 1 < 0.5 ? violet : lemon), {
        e: 2,
        pipe: violet,
        button: cream,
      }),
    () =>
      cushion(
        0.28,
        0.28,
        0.095,
        (x, z) => {
          const q = abs(x) + abs(z);
          return q < 0.36 ? lemon : q < 0.72 ? indigo : q < 1.0 ? sky : indigo;
        },
        { pipe: lemon },
      ),
    // Pleated sunburst with a brass tuft.
    () => {
      cushion(
        0.32,
        0.32,
        0.115,
        (x, z, u, r) => (r < 0.25 ? lemon : r > 0.84 ? coral : floor(u * 18) % 2 ? sun : cream),
        { e: 2, pipe: wine, scallop: 0.055 },
      );
      gloss(() => ball(gold, 0, 0.224, 0, 0.052, 0.022, 0.052, 14, 7, 0));
    },
    () => {
      cushion(0.28, 0.28, 0.095, () => lime, { pipe: forest });
      stuck(0.095, () => {
        puff(leaf, icon.leaf(0.17), 0.025, 0, forest);
        tube(
          cream,
          0.008,
          [
            [-0.13, -0.13, 0.03],
            [0, 0, 0.036],
            [0.12, 0.12, 0.03],
          ],
          6,
          5,
        );
      });
    },
    () => {
      cushion(0.28, 0.28, 0.095, () => coral, { pipe: wine });
      stuck(0.095, () => {
        puff(red, icon.flame(0.18), 0.022);
        at(0, -0.05, 0, () => puff(sun, icon.flame(0.1), 0.02, 0.016));
      });
    },
    () => {
      cushion(0.28, 0.28, 0.095, () => sky, { pipe: indigo });
      stuck(0.095, () => {
        puff(denim, icon.drop(0.18), 0.025, 0, milk);
        plate(milk, 0.03, oval(0.014, 0.035, 8, -0.055, -0.06));
      });
    },
  ];
  // Wicker drum with a rope rim; the stock radiates around a tall stack.
  at(6.5, 0, 5.5, () => {
    const prof = (v) => 0.78 + 0.1 * sin(PI * (0.08 + 0.8 * v)),
      rows = 9,
      ribs = 54;
    turn(
      0,
      0,
      0,
      [
        [0, 0.78, umber, 0.6],
        [0.4, 0.82, umber, 0.6],
      ],
      28,
    );
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < ribs; i++) {
        const over = (i + j) % 2,
          a = (tau * (i + 0.5)) / ribs,
          y = 0.04 + (0.4 * (j + 0.5)) / rows,
          R = prof((j + 0.5) / rows) + (over ? 0.012 : -0.012);
        at(
          R * sin(a),
          y,
          R * cos(a),
          () => {
            const c = j === 3 || j === 5 ? coral : j === 4 ? cream : over ? honey : drift,
              o = pt(c, 0, 0, 0.018, 0, 0, 1, 1.04),
              r = Array.from({ length: 8 }, (_, k) => {
                const t = (tau * (k + 0.5)) / 8;
                return pt(
                  c,
                  0.062 * sign(cos(t)) * abs(cos(t)) ** 0.6,
                  0.023 * sign(sin(t)) * abs(sin(t)) ** 0.6,
                  -0.012,
                  cos(t) * 0.6,
                  sin(t),
                  0.45,
                  0.66,
                );
              });
            for (let k = 0; k < 8; k++) tri(o, r[k], r[(k + 1) % 8]);
          },
          a,
        );
      }
    for (const [r, y, R] of [
      [0.83, 0.03, 0.04],
      [0.86, 0.45, 0.045],
    ])
      rope(
        linen,
        R,
        Array.from({ length: 49 }, (_, i) => [r * cos((tau * i) / 48), y, r * sin((tau * i) / 48)]),
      );
    slab(denim, 0, 0, 0.85, 0.85, 0.42, 0.05, { e: 2, m: 48 });
    for (let i = 0; i < 8; i++) {
      const a = (tau * i) / 8 + 0.39;
      at(
        0.575 * sin(a),
        0.5,
        0.575 * cos(a),
        () => cover[[1, 7, 0, 2, 6, 3, 8, 4][i]](),
        a > PI ? a - tau + (a < 4.7 ? PI : 0) : a > half ? a - PI : a,
        0,
        0,
        0.92,
      );
    }
    // Centre: one plump bolster stack under the round cushion.
    at(0, 0.52, -0.06, () =>
      cushion(0.3, 0.3, 0.1, (x, z, u) => (floor(u * 16) % 2 ? teal : mint), { e: 2, pipe: cream }),
    );
    at(
      0.015,
      0.7,
      -0.06,
      () =>
        cushion(0.28, 0.28, 0.095, (x, z) => (prints[2][2](x * 0.4, z * 0.4) ? rust : lemon), { pipe: rust }),
      0.4,
    );
    at(0, 0.88, -0.05, () => cover[5](), -0.12, 0.22);
  });
  finish("Cushion drum");

  // --- Palisade table of wooden models.
  at(10.5, 0, 5.5, () => {
    for (let i = 0; i < 30; i++) {
      const a = (tau * i) / 30,
        r = 0.76,
        h = 0.44 + jitter(0.02);
      log(
        pick([drift, pale, honey, mix(drift, silver, 0.4)]),
        0.082,
        [
          [r * cos(a), 0, r * sin(a)],
          [r * cos(a) + jitter(0.01), 0.25, r * sin(a)],
          [r * cos(a), h, r * sin(a)],
        ],
        { m: 9, steps: 5 },
      );
    }
    for (const y of [0.1, 0.32])
      rope(
        linen,
        0.03,
        Array.from({ length: 49 }, (_, i) => [
          0.85 * cos((tau * i) / 48),
          y + 0.006 * sin(i * 3),
          0.85 * sin((tau * i) / 48),
        ]),
      );
    // Cross-cut slab, live bark edge and growth rings.
    const edge = blob(0, 0, 0.9, 0.9, 2.1, 0.018);
    sweep(
      edge,
      72,
      [
        [-0.09, 0.43, umber, 0.6],
        [-0.01, 0.45, bark, 0.8],
        [0.02, 0.49, rust],
        [0.0, 0.53, bark],
        [-0.03, 0.545, honey],
      ],
      false,
    );
    skin(
      72,
      16,
      (u, v) => {
        const [x, z] = edge(u);
        return [x * 0.967 * v, 0.545, z * 0.967 * v, 0];
      },
      null,
      (u, v) => {
        const w = v + 0.02 * sin(u * tau * 3) + 0.012 * sin(u * tau * 7),
          k = floor(w * 16) % 3;
        return [mix(k === 0 ? honey : k === 1 ? pale : drift, rust, w > 0.95 ? 0.5 : 0.06), 1];
      },
    );
    for (let i = 0; i < 5; i++) {
      const a = i * 1.3 + 0.4;
      at(
        0,
        0.547,
        0,
        () =>
          plate(umber, 0, [
            [0.18, 0],
            [0.5, -0.008],
            [0.8 + 0.08 * (i % 2), 0.004],
            [0.5, 0.008],
          ]),
        a,
        -half,
      );
    }
  });
  at(10.5, 0.548, 5.5, () => {
    // Flagship: a two-masted model with sewn cloth sails.
    at(
      -0.02,
      0,
      -0.12,
      () => {
        // An oval of carved, lacquered water under the cradle.
        gloss(() => {
          skin(48, 10, (u, v) => {
            const a = -tau * u,
              x = 0.51 * v * cos(a),
              z = 0.255 * v * sin(a);
            const swell = 0.5 + 0.5 * sin(34 * x + 3 * sin(12 * z) + 4 * z);
            return [x, 0.014 + 0.021 * swell * (1 - v * v), z, mix(teal, ice, swell ** 3), 0.78 + 0.25 * v];
          });
          tube(
            brass,
            0.012,
            Array.from({ length: 49 }, (_, i) => [
              0.51 * cos((tau * i) / 48),
              0.009,
              0.255 * sin((tau * i) / 48),
            ]),
            48,
            5,
          );
        });
        for (const s of sides) at(s * 0.22, 0, 0, () => slab(bark, 0, 0, 0.035, 0.12, 0, 0.1, { m: 16 }));
        const B = (u) => 0.125 * sin(PI * clamp(u * 0.86 + 0.12)) ** 0.7,
          base = (u) => 0.1 + 0.09 * sq(2 * u - 1.0),
          top = (u) => 0.24 + 0.1 * sq(2 * u - 1);
        for (const s of sides)
          skin(
            28,
            8,
            (u, v) => [
              -0.46 + 0.92 * u,
              base(u) + (top(u) - base(u)) * v,
              s * B(u) * v ** 0.5,
              v > 0.75 ? cream : v > 0.62 ? sun : v > 0.3 ? red : wine,
              0.82 + 0.25 * v,
            ],
            [0, 0.2, 0],
          );
        skin(20, 3, (u, v) => [
          -0.46 + 0.92 * u,
          top(u) - 0.02,
          (2 * v - 1) * B(u) * 0.94,
          floor(v * 6) % 2 ? honey : drift,
          0.95,
        ]);
        for (const s of sides)
          tube(
            bark,
            0.012,
            Array.from({ length: 13 }, (_, i) => [-0.46 + (0.92 * i) / 12, top(i / 12), s * B(i / 12)]),
            20,
            6,
          );
        pod(honey, [0.38, 0.3, 0], [0.66, 0.42, 0], 0.016);
        slab(rust, -0.3, 0, 0.09, 0.07, 0.27, 0.08, { m: 18 });
        for (const [x, h] of [
          [-0.17, 0.74],
          [0.13, 0.86],
        ]) {
          tube(
            bark,
            0.016,
            [
              [x, 0.2, 0],
              [x, h + 0.12, 0],
            ],
            2,
            7,
            (u) => 1.1 - 0.5 * u,
          );
          for (const [y, w, k] of [
            [h - 0.38, 0.21, 0.24],
            [h - 0.12, 0.155, 0.2],
          ]) {
            tube(
              honey,
              0.01,
              [
                [x + 0.01, y + k, -w],
                [x + 0.01, y + k, w],
              ],
              1,
              6,
            );
            skin(
              12,
              8,
              (u, v) => {
                const q = 2 * u - 1;
                return [
                  x + 0.012 + 0.085 * sin(PI * v) ** 0.8 * (1 - 0.4 * q * q),
                  y + k * v,
                  q * w * (1.06 - 0.1 * v),
                  floor(u * 6) % 2 && h > 0.8 ? coral : milk,
                  0.88 + 0.16 * v,
                ];
              },
              [x - 1, y, 0],
            );
            skin(
              12,
              8,
              (u, v) => {
                const q = 2 * u - 1;
                return [
                  x + 0.008 + 0.08 * sin(PI * v) ** 0.8 * (1 - 0.4 * q * q),
                  y + k * v,
                  q * w * (1.06 - 0.1 * v),
                  cream,
                  0.75,
                ];
              },
              [x + 1, y, 0],
            );
          }
          // Pennants stream across the yards in the same breeze.
          skin(10, 4, (u, v) => [
            x - 0.108 * u + 0.024 * sin(6 * u),
            h + 0.12 - 0.073 * v * (1 - 0.84 * u) + 0.034 * u,
            0.22 * u,
            h > 0.8 ? sun : teal,
            0.94 + 0.15 * sin(u * 6),
          ]);
          mastCap(x, h + 0.12, 0, 0.021);
          for (const s of sides)
            for (let i = 0; i < 3; i++)
              tube(
                umber,
                0.0035,
                [
                  [x, h, 0],
                  [x - 0.06 + 0.06 * i, 0.27, s * 0.11],
                ],
                1,
                3,
              );
        }
      },
      -1.02,
      0,
      0,
      1.08,
    );
    // Striped lighthouse.
    gloss(() =>
      turn(
        -0.55,
        0,
        0.12,
        [
          [0, 0.13, bark],
          [0.04, 0.14, rust],
          [0.05, 0.1, milk],
          [0.14, 0.092, milk],
          [0.142, 0.092, red],
          [0.24, 0.084, red],
          [0.242, 0.084, milk],
          [0.33, 0.076, milk],
          [0.332, 0.076, red],
          [0.41, 0.07, red],
          [0.42, 0.095, honey],
          [0.445, 0.095, honey],
          [0.45, 0.05, lamp],
          [0.52, 0.05, lamp],
          [0.525, 0.08, teal],
          [0.6, 0.01, teal],
          [0.63, 0.012, gold],
        ],
        20,
      ),
    );
    // Nesting dolls by size.
    for (const [x, z, s, c, d] of [
      [-0.36, 0.52, 1, coral, sun],
      [-0.16, 0.6, 0.8, sea, salmon],
      [0, 0.64, 0.62, violet, mint],
    ])
      at(
        x,
        0,
        z,
        () => {
          gloss(() => {
            turn(
              0,
              0,
              0,
              [
                [0, 0.08, c, 0.8],
                [0.03, 0.098, c],
                [0.12, 0.105, c],
                [0.18, 0.085, c],
                [0.21, 0.07, d],
                [0.26, 0.082, d],
                [0.31, 0.068, d],
                [0.345, 0.035, d],
                [0.355, 0.005, d],
              ],
              18,
            );
            at(0, 0.265, 0.052, () => ball(blush, 0, 0, 0, 0.05, 0.052, 0.035, 12, 8, 0));
            for (const e of sides) bead(night, e * 0.018, 0.27, 0.088, 0.007, 0.009, 6);
            at(0, 0.115, 0.09, () => puff(cream, icon.heart(0.042), 0.022));
          });
        },
        x * 0.4,
        0,
        0,
        s,
      );
    // Tops, a pull-along train and turned blocks.
    const top = (x, z, cs, r) =>
      at(
        x,
        0.1,
        z,
        () =>
          gloss(() =>
            turn(
              0,
              -0.1,
              0,
              [
                [0, 0.006, bronze],
                [0.03, 0.02, cs[0]],
                [0.08, 0.095, cs[0]],
                [0.1, 0.1, cs[1]],
                [0.12, 0.095, cs[2]],
                [0.15, 0.04, cs[1]],
                [0.16, 0.016, honey],
                [0.22, 0.014, honey],
                [0.235, 0.018, cs[0]],
                [0.245, 0.003, cs[0]],
              ],
              20,
            ),
          ),
        0,
        0,
        r,
      );
    top(0.33, 0.6, [red, lemon, sea], 0.34);
    top(0.55, 0.46, [indigo, sky, cream], -0.3);
    top(0.16, 0.46, [leaf, cream, coral], 0.16);
    at(
      0.55,
      0,
      0.05,
      () => {
        for (const [z, c, engine] of [
          [0.17, red, 1],
          [-0.07, sea, 0],
          [-0.29, sun, 0],
        ])
          at(0, 0, z, () => {
            slab(honey, 0, 0, 0.075, 0.1, 0.04, 0.035, { m: 20 });
            gloss(() => {
              if (engine) {
                at(
                  0,
                  0.12,
                  -0.05,
                  () =>
                    turn(
                      0,
                      0,
                      0,
                      [
                        [0, 0.045, c],
                        [0.01, 0.055, c],
                        [0.13, 0.055, c],
                        [0.14, 0.045, brass],
                      ],
                      14,
                    ),
                  0,
                  half,
                );
                slab(c, 0, -0.06, 0.065, 0.045, 0.07, 0.14, { m: 18, top: indigo });
                turn(
                  0,
                  0.16,
                  0.05,
                  [
                    [0, 0.016, bronze],
                    [0.05, 0.018, bronze],
                    [0.055, 0.03, brass],
                    [0.075, 0.03, brass],
                  ],
                  10,
                );
              } else {
                slab(c, 0, 0, 0.068, 0.09, 0.07, 0.055, { m: 20 });
                for (let i = 0; i < 4; i++)
                  bead(
                    [coral, lemon, mint, violet][i],
                    i % 2 ? 0.03 : -0.03,
                    0.14,
                    i < 2 ? 0.04 : -0.035,
                    0.034,
                    0.034,
                    9,
                  );
              }
            });
            for (const s of sides)
              for (const w of sides)
                at(
                  s * 0.076,
                  0.04,
                  w * 0.06,
                  () =>
                    gloss(() =>
                      turn(
                        0,
                        -0.012,
                        0,
                        [
                          [0, 0.034, cream],
                          [0.024, 0.034, cream],
                          [0.026, 0.014, red],
                        ],
                        12,
                      ),
                    ),
                  0,
                  0,
                  half,
                );
          });
      },
      0.35,
    );
    for (const [x, z, y, c, g] of [
      [-0.62, -0.32, 0, coral, "star"],
      [-0.44, -0.42, 0, sea, "heart"],
      [-0.53, -0.38, 0.15, lemon, "drop"],
    ])
      at(
        x,
        y,
        z,
        () => {
          slab(c, 0, 0, 0.072, 0.072, 0, 0.148, { e: 7, m: 28, r: 0.012 });
          at(0, 0.074, 0.074, () => puff(cream, icon[g](0.045), 0.01));
          at(0, 0.15, 0, () => puff(cream, icon[g](0.045), 0.008), 0, -half);
        },
        x + 0.2,
      );
    // Whirligig with four cloth-bright vanes.
    tube(
      honey,
      0.014,
      [
        [0.44, 0, -0.44],
        [0.44, 0.4, -0.44],
      ],
      2,
      7,
    );
    slab(bark, 0.44, -0.44, 0.08, 0.08, 0, 0.03, { e: 2, m: 16 });
    at(
      0.44,
      0.42,
      -0.41,
      () => {
        for (let i = 0; i < 6; i++)
          at(
            0,
            0,
            0,
            () =>
              skin(4, 5, (u, v) => [
                (u - 0.5) * 0.13 * v ** 0.6,
                0.035 + 0.17 * v,
                0.03 * (u - 0.5) * v + 0.01,
                [coral, cream, sea, sun, violet, sky][i],
                0.85 + 0.2 * u,
              ]),
            0,
            0,
            (tau * i) / 6,
          );
        gloss(() => bead(brass, 0, 0, 0.02, 0.026));
      },
      0.2,
      -0.35,
    );
  });
  finish("Model table");

  // --- Counters: live-edged slabs on reclaimed boards.
  function uPath(u) {
    const L = 5.6,
      R = 11.4,
      z0 = 0.72,
      z1 = 3.38,
      r = 0.42,
      legs = [z1 - r - z0, half * r, R - L - 2 * r, half * r, z1 - r - z0],
      total = legs.reduce((a, b) => a + b, 0);
    let s = clamp(u) * total;
    if (s <= legs[0]) return [L, z0 + s, -1, 0];
    s -= legs[0];
    if (s <= legs[1]) {
      const a = s / r;
      return [L + r - r * cos(a), z1 - r + r * sin(a), -cos(a), sin(a)];
    }
    s -= legs[1];
    if (s <= legs[2]) return [L + r + s, z1, 0, 1];
    s -= legs[2];
    if (s <= legs[3]) {
      const a = s / r;
      return [R - r + r * sin(a), z1 - r + r * cos(a), sin(a), cos(a)];
    }
    return [R, z1 - r - (s - legs[3]), 1, 0];
  }
  // The corner desk: down the west side, along the north, both walkable sides.
  function lPath(u) {
    const L = 13.62,
      z0 = 4.62,
      zs = 7.38,
      R = 17.42,
      r = 0.36,
      total = zs - z0 - r + half * r + R - L - r;
    let s = clamp(u) * total;
    const a0 = zs - z0 - r;
    if (s <= a0) return [L, zs - s, -1, 0];
    s -= a0;
    if (s <= half * r) {
      const a = s / r;
      return [L + r - r * cos(a), z0 + r - r * sin(a), -cos(a), -sin(a)];
    }
    return [L + r + s - half * r, z0, 0, -1];
  }
  function slabTop(path, m, depth, s0) {
    const lip = (u) => 0.05 + 0.018 * sin(u * 37 + s0) + 0.012 * sin(u * 83 + s0 * 2);
    const g = (o, y, c, k) => (u) => {
      const [x, z, a, b] = path(u);
      return [x + a * o(u), y, z + b * o(u), c, k];
    };
    const rows = [
      g((u) => -0.05, 0.66, umber, 0.6),
      g((u) => lip(u) - 0.02, 0.675, bark, 0.8),
      g(lip, 0.72, rust, 0.95),
      g((u) => lip(u) - 0.012, 0.765, honey, 1),
      g((u) => lip(u) - 0.045, 0.785, pale, 1.05),
    ];
    for (let j = 1; j < rows.length; j++)
      skin(m, 1, (u, v) => {
        const a = rows[j - 1](u),
          b = rows[j](u);
        return a.map((q, i) => (i === 3 ? mix(q, b[3], v) : q + (b[i] - q) * v));
      });
    skin(m, 10, (u, v) => {
      const [x, z, a, b] = path(u),
        o = lip(u) - 0.045 - (depth + lip(u) - 0.045) * v,
        w = v * 10 + 0.8 * sin(u * 21 + s0) + 0.4 * sin(u * 57);
      return [
        x + a * o,
        0.785,
        z + b * o,
        mix(pale, abs(sin(w * 2.2)) < 0.35 ? rust : honey, 0.3 + 0.2 * sin(w)),
        1.02,
      ];
    });
    skin(m, 2, (u, v) => {
      const [x, z, a, b] = path(u);
      return [x - a * depth, 0.785 - 0.785 * v, z - b * depth, mix(bark, umber, v), 0.95 - 0.3 * v];
    });
  }
  const palings = (path, L, skip = () => false, h0 = 0.08, h1 = 0.66) => {
    const m = round(L / 0.17);
    for (let i = 0; i < m; i++) {
      const u = (i + 0.5) / m,
        [x, z, a, b] = path(u);
      if (!skip(x, z))
        at(
          x - a * 0.045,
          (h0 + h1) / 2,
          z - b * 0.045,
          () =>
            board(h1 - h0, 0.162, 0.04, pick(timber), {
              paint: random() < 0.72 ? pick(paints) : null,
              wear: 0.38,
              live: 0.002,
              cracks: 4,
              rows: 4,
              cols: 5,
            }),
          atan2(a, b),
          0,
          half,
        );
    }
  };
  const uLen = 2 * (3.38 - 0.42 - 0.72) + PI * 0.42 + 5.8 - 0.84;
  sweep(uPath, 90, [
    [-0.1, 0, night, 0.5],
    [-0.09, 0.09, umber, 0.7],
    [-0.07, 0.1, umber, 0.6],
  ]);
  slabTop(uPath, 140, 0.72, 1);
  palings(uPath, uLen, (x, z) => z > 3.36);
  sweep(uPath, 90, [
    [-0.02, 0.085, bark, 0.8],
    [0.012, 0.1, rust],
    [0.0, 0.13, bark],
  ]);
  // Five lit cubbies across the front.
  for (let i = 0; i <= 5; i++) {
    const x = 6.03 + i * 0.988;
    log(
      pale,
      0.05,
      [
        [x, 0.05, 3.36],
        [x + 0.008, 0.35, 3.37],
        [x, 0.68, 3.36],
      ],
      { m: 9 },
    );
  }
  skin(
    20,
    1,
    (u, v) => [6 + 5 * u, 0.1 + 0.56 * v, 2.94, mix(rust, bark, 0.4), 0.75 + 0.2 * v],
    [8, 0.3, -9],
  );
  skin(20, 3, (u, v) => [6 + 5 * u, 0.11, 2.94 + 0.42 * v, honey, 0.7 + 0.4 * v]);
  for (let i = 1; i < 5; i++)
    skin(3, 3, (u, v) => [6.03 + i * 0.988, 0.1 + 0.56 * v, 2.94 + 0.4 * u, bark, 0.9], [
      6.03 + i * 0.988 - 1,
      0.3,
      3.1,
    ]) ||
      skin(3, 3, (u, v) => [6.03 + i * 0.988, 0.1 + 0.56 * v, 2.94 + 0.4 * u, bark, 0.9], [
        6.03 + i * 0.988 + 1,
        0.3,
        3.1,
      ]);
  skin(30, 1, (u, v) => [6.02 + 4.96 * u, 0.635, 3.0 + 0.36 * v, lamp, 0.9], [8, 2, 3]);
  const bay = (i) => 6.524 + i * 0.988;
  function yarn(c, x, y, z, r) {
    ball(c, x, y, z, r * 0.95, r * 0.95, r * 0.95, 14, 9);
    for (let i = 0; i < 6; i++)
      at(
        x,
        y,
        z,
        () =>
          tube(
            i % 2 ? c : mix(c, milk, 0.2),
            (0.02 * r) / 0.12,
            Array.from({ length: 17 }, (_, j) => [
              r * cos((tau * j) / 16),
              0.35 * r * ((i % 3) - 1),
              r * sin((tau * j) / 16) * sqrt(1 - 0.12 * (i % 3 ? 1 : 0)),
            ]),
            14,
            4,
          ),
        i * 1.9,
        i * 1.1,
      );
  }
  const roll = (cs, x, y, z, r, L, yaw = 0, flat = true) =>
    at(
      x,
      y,
      z,
      () => {
        const draw = () => {
          turn(
            0,
            -L / 2,
            0,
            [
              [0, r * 0.93, cs[0], 0.8],
              [0.008, r, cs[0]],
              [L * 0.14, r, cs[0]],
              [L * 0.142, r * 1.012, cs[1]],
              [L * 0.22, r * 1.012, cs[1]],
              [L * 0.222, r, cs[0]],
              [L * 0.78, r, cs[0]],
              [L * 0.782, r * 1.012, cs[1]],
              [L * 0.86, r * 1.012, cs[1]],
              [L * 0.862, r, cs[0]],
              [L - 0.008, r, cs[0]],
              [L, r * 0.93, cs[1]],
            ],
            16,
          );
          tube(
            cs[0],
            r * 0.07,
            Array.from({ length: 19 }, (_, i) => {
              const t = i * 0.75,
                q = r * (0.12 + (0.78 * i) / 18);
              return [q * cos(t), L / 2 + 0.004, q * sin(t)];
            }),
            40,
            5,
          );
        };
        flat ? at(0, 0, 0, draw, 0, 0, half) : draw();
      },
      yaw,
    );
  for (const [i, k] of [crab, octopus, otter].entries())
    seat(k, bay(0) - 0.27 + 0.27 * i, 0.12, 3.17, 0.36, 0.12 - 0.12 * i, -0.1);
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 2; j++)
      roll(
        prints[(i * 2 + j) % 7].slice(0, 2),
        bay(1) + (i - 1) * 0.26,
        0.2 + 0.17 * j,
        3.16,
        0.08,
        0.36,
        half,
      );
  for (const [i, c] of [coral, sea, sun, violet, pink, denim].entries())
    yarn(
      c,
      bay(2) - 0.28 + 0.28 * (i % 3) + (i > 2 ? 0.06 : 0),
      i > 2 ? 0.36 : 0.21,
      3.16 - (i > 2 ? 0.04 : 0),
      0.115,
    );
  for (let j = 0; j < 4; j++)
    for (const s of sides)
      slab(
        [
          [sky, cream, denim, ice],
          [lemon, coral, cream, rust],
        ][s > 0 ? 1 : 0][j],
        bay(3) + s * 0.2,
        3.15,
        0.17,
        0.15,
        0.12 + 0.085 * j,
        0.083,
        { m: 24 },
      );
  at(bay(4) - 0.2, 0.12, 3.17, () => cover[1](), 0, 0.45, 0, 0.72);
  at(bay(4) + 0.2, 0.12, 3.17, () => cover[7](), 0, 0.45, 0, 0.72);
  finish("Doll and cushion counter");

  // Indigo runner: sashiko waves, a scalloped hem and bobbles.
  const runner = (path, u0, u1, m, ground, thread, bob, depth) => {
    const f = (u, v) => {
      const [x, z, a, b] = path(u0 + (u1 - u0) * u),
        d = v * (depth + 0.2),
        k = abs(sin(u * m * PI));
      if (d < depth)
        return [x + a * (0.055 - depth + d), 0.793 + 0.004 * sin(u * 60), z + b * (0.055 - depth + d)];
      const h = max(0, d - depth) * (0.72 + 0.45 * k);
      return [
        x + a * (0.06 + 0.05 * min(1, h * 14) + 0.012 * sin(u * m * tau)),
        0.793 - h * 0.95,
        z + b * (0.06 + 0.05 * min(1, h * 14) + 0.012 * sin(u * m * tau)),
      ];
    };
    skin(m * 5, 16, f, null, (u, v) => {
      const x = u * m * 0.8,
        y = v * 3.4,
        row = floor(y),
        a = ((((x + (row % 2) * 0.5) % 1) + 1) % 1) - 0.5,
        r = hypot(a, (y % 1) * 0.62);
      return v > 0.93
        ? [thread, 1]
        : v > 0.86
          ? [bob, 1]
          : [abs(r - 0.45) < 0.04 || abs(r - 0.29) < 0.034 || r < 0.09 ? thread : ground, 1];
    });
    for (let i = 0; i < m; i++) {
      const [X, Y, Z] = f(clamp((i + 0.5) / m, 0, 0.999), 1);
      ball(i % 2 ? bob : thread, X, Y - 0.025, Z, 0.032, 0.032, 0.032, 9, 6);
    }
  };
  runner(uPath, 0.335, 0.665, 14, indigo, cream, coral, 0.52);
  // Doll clerk's side
  for (const [k, x, z, s, y] of [
    [otter, 5.98, 3.0, 0.62, 0.5],
    [whale, 6.42, 3.12, 0.56, 0.25],
    [crab, 7.34, 3.1, 0.5, -0.1],
  ])
    seat(k, x, 0.797, z, s, y);
  // Till, turned from one block, with a stitched pad beside it.
  at(8.02, 0.797, 3.02, () => {
    slab(bark, 0, 0, 0.25, 0.2, 0, 0.04);
    gloss(() => {
      slab(sea, 0, 0, 0.23, 0.18, 0.035, 0.12, { m: 32 });
      skin(12, 8, (u, v) => [
        (2 * u - 1) * 0.21,
        0.15 + 0.17 * step(0, 1, v),
        0.16 - 0.2 * v,
        mint,
        0.9 + 0.12 * v,
      ]);
      for (const s of sides)
        skin(
          4,
          4,
          (u, v) => {
            const z = 0.16 - 0.32 * u,
              h = u < 0.625 ? 0.15 + 0.17 * step(0, 1, u * 1.6) : 0.32;
            return [s * 0.212, 0.1 + (h - 0.1) * v, z, sea, 0.95];
          },
          [0, 0.2, 0],
        );
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 3; j++)
          turn(
            -0.12 + 0.08 * i,
            0.185 + 0.045 * j,
            0.1 - 0.05 * j,
            [
              [0, 0.018, brass],
              [0.02, 0.025, milk],
              [0.03, 0.02, [cream, lemon, salmon][j]],
            ],
            10,
          );
      at(
        0,
        0.32,
        -0.08,
        () =>
          turn(
            0,
            -0.21,
            0,
            [
              [0, 0.07, teal],
              [0.02, 0.085, sea],
              [0.4, 0.085, sea],
              [0.42, 0.07, teal],
            ],
            20,
          ),
        0,
        0,
        half,
      );
      at(
        0,
        0.4,
        0.0,
        () => {
          slab(brass, 0, 0, 0.15, 0.02, -0.05, 0.1, { m: 20 });
          plate(lamp, 0.022, oval(0.125, 0.034, 20));
        },
        0,
        -0.3,
      );
    });
  });
  // Cushion clerk's side: a leaning trio beside a tall stack.
  at(9.62, 0.797, 3.06, () => cover[4](), 0.15, 0.32, 0, 0.9);
  for (let i = 0; i < 3; i++)
    at(10.55, 0.797 + 0.18 * i, 3.02, () => [cover[3], cover[8], cover[1]][i](), 0.3 * i - 0.2, 0, 0, 0.95);
  // West arm: yarn basket and pincushion. East arm: folded throws.
  function basket(x, z, r, h, y = 0, c = honey) {
    const rows = max(3, round(h / 0.05));
    turn(
      x,
      y,
      z,
      [
        [0, r * 0.8, umber, 0.6],
        [h, r * 0.97, umber, 0.6],
        [h - 0.03, r * 0.8, umber, 0.5],
      ],
      20,
    );
    for (let j = 0; j < rows; j++) {
      const q = r * (0.84 + 0.16 * sin((half * (j + 0.5)) / rows));
      tube(
        j % 4 === 2 ? coral : c,
        0.03,
        Array.from({ length: 25 }, (_, i) => [
          x + q * cos((tau * i) / 24),
          y + (h * (j + 0.5)) / rows,
          z + q * sin((tau * i) / 24),
        ]),
        44,
        5,
        (u) => {
          const w = cos(u * tau * 11 + j * PI);
          return [1 + 0.22 * w, 0.82 + 0.24 * w];
        },
      );
    }
    rope(
      linen,
      0.03,
      Array.from({ length: 25 }, (_, i) => [
        x + r * 1.01 * cos((tau * i) / 24),
        y + h,
        z + r * 1.01 * sin((tau * i) / 24),
      ]),
    );
  }
  basket(5.98, 1.62, 0.27, 0.24, 0.785);
  for (const [i, c] of [coral, sun, sea, violet, pink, sky].entries())
    yarn(
      c,
      5.98 + (i < 5 ? 0.145 * cos(i * 1.257) : 0),
      1.02 + (i < 5 ? 0 : 0.13),
      1.62 + (i < 5 ? 0.145 * sin(i * 1.257) : 0),
      0.105,
    );
  for (const q of sides) {
    tube(
      honey,
      0.012,
      [
        [5.98, 1.05, 1.62],
        [5.98 + q * 0.24, 1.42, 1.55 + q * 0.03],
      ],
      1,
      6,
    );
    bead(red, 5.98 + q * 0.24, 1.43, 1.55 + q * 0.03, 0.025);
  }
  for (let j = 0; j < 5; j++)
    slab(
      [wine, cream, sea, lemon, salmon][j],
      11.02 + jitter(0.012),
      1.5 + jitter(0.012),
      0.3,
      0.25,
      0.785 + 0.08 * j,
      0.078,
      { m: 30 },
    );
  rope(
    linen,
    0.014,
    [
      [10.72, 0.8, 1.5],
      [10.72, 1.18, 1.5],
      [11.02, 1.2, 1.5],
      [11.32, 1.18, 1.5],
      [11.32, 0.8, 1.5],
    ],
    5,
  );
  at(11.02, 1.2, 1.5, () => {
    for (const s of sides)
      at(s * 0.07, 0.02, 0, () => ball(red, 0, 0, 0, 0.075, 0.03, 0.045, 12, 7), 0, 0, s * 0.4);
  });
  ball(red, 5.98, 0.86, 2.22, 0.12, 0.08, 0.12, 18, 9);
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4,
      r = 0.02 + 0.009 * i;
    tube(
      cream,
      0.003,
      [
        [5.98 + r * cos(a), 0.92, 2.22 + r * sin(a)],
        [5.98 + r * 1.5 * cos(a), 1.01, 2.22 + r * 1.5 * sin(a)],
      ],
      1,
      4,
    );
    gloss(() =>
      bead([sun, sky, milk][i % 3], 5.98 + r * 1.5 * cos(a), 1.015, 2.22 + r * 1.5 * sin(a), 0.013, 0.013, 6),
    );
  }

  // Back bench beneath the quilt: a sewing machine finishing a small heart.
  for (let i = 0; i < 4; i++)
    at(8.5, 0.6 - 0.13 * i, 1.27, () =>
      board(4.7, 0.128, 0.03, pick(timber), { paint: i % 2 ? sea : null, wear: 0.4 }),
    );
  at(8.5, 0.66, 0.94, () => board(4.8, 0.66, 0.05, pale, { live: 0.012, rows: 9 }), 0, -half);
  at(
    8,
    0.712,
    0.98,
    () => {
      slab(bark, 0, 0, 0.34, 0.16, 0, 0.05);
      gloss(() => {
        slab(indigo, 0, 0, 0.32, 0.14, 0.05, 0.03);
        at(0.2, 0.08, 0, () => slab(indigo, 0, 0, 0.06, 0.06, 0, 0.27, { m: 20 }));
        pod(indigo, [0.27, 0.36, 0], [-0.27, 0.35, 0], 0.065, 0.06);
        slab(indigo, -0.22, 0, 0.045, 0.05, 0.17, 0.17, { m: 18 });
        tube(
          brass,
          0.009,
          [
            [-0.22, 0.18, 0],
            [-0.22, 0.085, 0],
          ],
          1,
          6,
        );
        at(
          0.29,
          0.36,
          0,
          () => {
            turn(
              0,
              0,
              0,
              [
                [0, 0.03, brass],
                [0.02, 0.1, brass],
                [0.035, 0.105, gold],
                [0.05, 0.1, brass],
                [0.06, 0.03, gold],
              ],
              22,
            );
          },
          0,
          0,
          -half,
        );
        tube(
          coral,
          0.03,
          [
            [0.05, 0.42, 0],
            [0.05, 0.5, 0],
          ],
          2,
          8,
        );
        tube(
          gold,
          0.008,
          Array.from({ length: 9 }, (_, i) => [-0.05 + 0.02 * i, 0.345 + 0.018 * sin(i * 1.4), 0.063]),
          16,
          5,
        );
      });
      at(-0.24, 0.09, 0.05, () => {
        at(0, 0, 0, () => puff(coral, icon.heart(0.14), 0.06, 0, cream), 0, -half);
      });
      skin(8, 8, (u, v) => [
        -0.52 + 0.4 * u,
        0.088 + 0.02 * sin(u * 7 + v * 4),
        -0.1 + 0.22 * v,
        floor(u * 8) % 2 ? cream : salmon,
        1,
      ]);
    },
    0.12,
  );
  for (let j = 0; j < 4; j++)
    slab([denim, cream, coral, mint][j], 6.75, 0.98, 0.3, 0.2, 0.71 + 0.075 * j, 0.073, { m: 28 });
  for (const [i, c] of [coral, lemon, sea, violet, milk].entries())
    at(9.05 + 0.17 * i, 0.712, 0.92 + 0.05 * (i % 2), () => {
      turn(
        0,
        0,
        0,
        [
          [0, 0.06, honey],
          [0.02, 0.06, honey],
          [0.022, 0.03, honey],
        ],
        14,
      );
      turn(
        0,
        0.022,
        0,
        [
          [0, 0.045, c],
          [0.03, 0.056, c],
          [0.1, 0.056, c],
          [0.13, 0.045, c],
        ],
        14,
        (t, k) => 1,
      );
      turn(
        0,
        0.15,
        0,
        [
          [0, 0.03, honey],
          [0.005, 0.06, honey],
          [0.022, 0.06, honey],
        ],
        14,
      );
    });
  basket(10.28, 0.95, 0.19, 0.17, 0.712);
  for (const [i, k] of [0, 1, 2].entries())
    roll(prints[k + 3].slice(0, 2), 10.2 + 0.08 * i, 1.0, 0.9 + 0.07 * (i % 2), 0.045, 0.42, 0, false);
  finish("Sashiko runner, till and sewing bench");

  // --- Corner desk for posters and mats.
  sweep(lPath, 70, [
    [-0.1, 0, night, 0.5],
    [-0.09, 0.09, umber, 0.7],
    [-0.07, 0.1, umber, 0.6],
  ]);
  slabTop(lPath, 110, 0.74, 4);
  const lLen = 7.38 - 4.62 - 0.36 + half * 0.36 + 17.42 - 13.62 - 0.36;
  palings(lPath, lLen);
  sweep(lPath, 70, [
    [-0.02, 0.085, bark, 0.8],
    [0.012, 0.1, rust],
    [0.0, 0.13, bark],
  ]);
  // End grain and the staff side, both in view from the south.
  at(13.98, 0.38, 7.36, () => {
    for (let i = 0; i < 4; i++)
      at(
        -0.27 + 0.18 * i,
        0,
        0,
        () =>
          board(0.58, 0.172, 0.045, pick(timber), {
            paint: [coral, cream, sea, lemon][i],
            wear: 0.42,
            live: 0.002,
            cracks: 4,
            rows: 4,
          }),
        0,
        0,
        half,
      );
  });
  at(13.96, 0.725, 7.38, () => slab(honey, 0, 0, 0.4, 0.05, -0.045, 0.09, { m: 20 }));
  for (let i = 0; i < 17; i++)
    at(
      14.55 + 0.172 * i,
      0.38,
      5.36,
      () =>
        board(0.6, 0.166, 0.03, pick(timber), {
          paint: i % 3 === 1 ? pick(paints) : null,
          wear: 0.5,
          live: 0.002,
          cracks: 3,
          rows: 4,
        }),
      0,
      0,
      half,
    );
  for (let i = 0; i < 10; i++)
    at(
      14.36,
      0.38,
      5.55 + 0.18 * i,
      () => board(0.6, 0.174, 0.02, pick(timber), { live: 0.002, rows: 4 }),
      half,
      0,
      half,
    );
  runner(lPath, 0.6, 0.93, 9, mix(wine, plum, 0.3), lemon, sea, 0.55);
  // Poster art, printed flat on heavy paper; origin at the sheet's centre.
  const art = {
    sea: (w, h) => {
      skin(
        2,
        8,
        (u, v) => [(2 * u - 1) * w, (2 * v - 1) * h, 0.004, ramp([salmon, lemon, ice, sky], v), 1],
        [0, 0, -1],
      );
      plate(milk, 0.006, oval(h * 0.3, h * 0.3, 22, w * 0.35, h * 0.35));
      for (const [y, c, a] of [
        [-0.05, mint, 0.1],
        [-0.32, sea, 0.13],
        [-0.6, teal, 0.11],
      ])
        plate(c, 0.008 - y * 0.004, [
          ...Array.from({ length: 33 }, (_, i) => {
            const x = -1 + i / 16;
            return [x * w, h * (y + a * sin(x * 7 + y * 9))];
          }),
          [w, -h],
          [-w, -h],
        ]);
      plate(red, 0.012, [
        [-w * 0.5, -h * 0.06],
        [-w * 0.2, -h * 0.06],
        [-w * 0.25, -h * 0.18],
        [-w * 0.45, -h * 0.18],
      ]);
      plate(milk, 0.012, [
        [-w * 0.35, -h * 0.02],
        [-w * 0.35, h * 0.42],
        [-w * 0.18, -h * 0.02],
      ]);
    },
    air: (w, h) => {
      skin(
        2,
        8,
        (u, v) => [(2 * u - 1) * w, (2 * v - 1) * h, 0.004, ramp([ice, sky, denim], v), 1],
        [0, 0, -1],
      );
      for (const [x, y, r] of [
        [-0.45, -0.35, 0.3],
        [-0.15, -0.25, 0.38],
        [0.2, -0.38, 0.28],
        [0.5, 0.3, 0.18],
        [0.66, 0.27, 0.14],
      ])
        plate(milk, 0.006 + r * 0.006, oval(r * min(w, h) * 1.2, r * min(w, h) * 0.75, 20, x * w, y * h));
      for (const s of sides)
        plate(blue, 0.012, [
          [-w * 0.1, h * 0.3],
          [-w * 0.1 + s * w * 0.26, h * 0.52],
          [-w * 0.1 + s * w * 0.1, h * 0.24],
        ]);
      plate(milk, 0.013, oval(h * 0.09, h * 0.07, 12, -w * 0.1, h * 0.29));
    },
    green: (w, h) => {
      plate(leaf, 0.004, [
        [-w, -h],
        [w, -h],
        [w, h],
        [-w, h],
      ]);
      for (let i = -3; i < 4; i++)
        plate(
          lime,
          0.006,
          [
            [i * w * 0.36, -h],
            [i * w * 0.36 + w * 0.16, -h],
            [clamp(i * w * 0.36 + w * 0.5, -w, w), h],
            [clamp(i * w * 0.36 + w * 0.34, -w, w), h],
          ].map(([a, b]) => [clamp(a, -w, w), b]),
        );
      plate(cream, 0.009, icon.leaf(min(w, h) * 0.62));
      tube(
        forest,
        0.007,
        [
          [-w * 0.35, -h * 0.4, 0.012],
          [0, 0, 0.014],
          [w * 0.4, h * 0.42, 0.012],
        ],
        6,
        4,
      );
    },
  };
  function poster(key, w, h, board_ = true) {
    if (board_)
      at(0, 0, -0.02, () =>
        plate(
          bark,
          0,
          [
            [-w - 0.05, -h - 0.05],
            [w + 0.05, -h - 0.05],
            [w + 0.05, h + 0.05],
            [-w - 0.05, h + 0.05],
          ],
          0.8,
        ),
      );
    plate(milk, 0, [
      [-w - 0.03, -h - 0.03],
      [w + 0.03, -h - 0.03],
      [w + 0.03, h + 0.03],
      [-w - 0.03, h + 0.03],
    ]);
    art[key](w, h);
  }
  const hung = (key, x, y, w, h, z = face + 0.05, tilt = 0) =>
    at(
      x,
      y,
      z,
      () => {
        poster(key, w, h);
        for (const s of sides)
          log(
            pale,
            0.032,
            [
              [-w - 0.1, s * (h + 0.045), 0.02],
              [0, s * (h + 0.05), 0.025],
              [w + 0.1, s * (h + 0.045), 0.02],
            ],
            { m: 9 },
          );
        for (const s of sides)
          log(
            pale,
            0.032,
            [
              [s * (w + 0.045), -h - 0.09, 0.01],
              [s * (w + 0.05), h + 0.09, 0.01],
            ],
            { m: 9 },
          );
        for (const a of sides)
          for (const b of sides)
            rope(
              linen,
              0.013,
              Array.from({ length: 9 }, (_, i) => [
                a * (w + 0.045) + 0.045 * cos((tau * i) / 8) * (i % 2 ? 1 : 0.8),
                b * (h + 0.045) + 0.045 * sin((tau * i) / 8),
                0.055,
              ]),
              5,
            );
      },
      0,
      0,
      tilt,
    );
  hung("sea", 14.5, 1.72, 0.42, 0.3);
  hung("air", 4.44, 1.78, 0.42, 0.31, face + 0.05, 0.02);
  // Sloped display of three posters on the long arm, turned to the shopper.
  const printsOnSale = ["sea", "air", "green"];
  for (const [i, k] of printsOnSale.entries())
    at(
      13.95,
      0.87,
      5.72 + 0.56 * i,
      () => {
        poster(k, 0.255, 0.2);
        for (const s of sides) slab(honey, s * 0.2, -0.02, 0.02, 0.06, -0.27, 0.03, { m: 12 });
        log(
          pale,
          0.022,
          [
            [-0.3, -0.23, 0.03],
            [0.3, -0.23, 0.03],
          ],
          { m: 7 },
        );
      },
      -0.12,
      -0.62,
    );
  at(13.93, 0.785, 5.12, () => {
    basket(0, 0, 0.17, 0.26, 0, drift);
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4,
        r = 0.09 * sqrt(i / 6),
        c = [milk, cream, ice, blush, milk, lemon, cream][i];
      along(
        [r * cos(a), 0.04, r * sin(a)],
        [r * 1.9 * cos(a), 0.5 + 0.05 * (i % 3), r * 1.9 * sin(a)],
        (L) => {
          turn(
            0,
            0,
            0,
            [
              [0, 0.036, c],
              [L, 0.036, c],
              [L, 0.022, umber, 0.6],
            ],
            12,
          );
          turn(
            0,
            L * 0.72,
            0,
            [
              [0, 0.039, [red, sea, sun, violet][i % 4]],
              [0.03, 0.039, [red, sea, sun, violet][i % 4]],
            ],
            12,
          );
        },
      );
    }
  });
  // Rolled mats, a sample fan and the clerk's brass bell.
  for (const [x, y, z, c] of [
    [15.1, 0.89, 4.93, [denim, cream]],
    [15.1, 0.89, 5.13, [coral, lemon]],
    [15.1, 1.06, 5.03, [mint, teal]],
  ])
    roll(c, x, y, z, 0.092, 0.62);
  for (let i = 0; i < 6; i++)
    at(
      16.12,
      0.8 + 0.014 * i,
      5.2,
      () => {
        const m = matArt[i];
        skin(
          12,
          14,
          (u, v) => [(u - 0.5) * 0.3, 0.006, -0.42 * v],
          null,
          (u, v) => [
            abs(u - 0.5) > 0.43 || abs(v - 0.5) > 0.45
              ? m.edge
              : (m.art((2 * u - 1) * 1.1, (2 * v - 1) * 1.1) ?? m.ground),
            1.05,
          ],
        );
      },
      0.75 - 0.3 * i,
    );
  gloss(() => {
    bead(brass, 16.12, 0.9, 5.2, 0.03);
    turn(
      16.72,
      0.795,
      5.0,
      [
        [0, 0.09, umber],
        [0.025, 0.09, umber],
        [0.03, 0.078, brass],
        [0.055, 0.074, gold],
        [0.08, 0.056, gold],
        [0.096, 0.025, brass],
        [0.115, 0.018, gold],
        [0.125, 0.006, gold],
      ],
      18,
    );
  });
  for (let j = 0; j < 3; j++)
    slab([sky, pink, sun][j], 17.1, 5.02, 0.2, 0.24, 0.79 + 0.05 * j, 0.048, { m: 24 });
  at(17.1, 0.945, 5.02, () => puff(red, icon.heart(0.1), 0.02), 0, -half);
  finish("Poster and mat desk");

  // --- Along the wall. A giant plush narwhal rests between the stairs.
  at(14.5, 0, 1.0, () => {
    slab(honey, 0, 0, 0.6, 0.36, 0, 0.1, { e: 3, m: 40 });
    slab(cream, 0, 0, 0.56, 0.33, 0.09, 0.07, { e: 3, m: 40 });
    rope(
      linen,
      0.022,
      Array.from({ length: 41 }, (_, i) => {
        const q = blob(0, 0, 0.6, 0.36, 3)(i / 40);
        return [q[0], 0.09, q[1]];
      }),
    );
    ball((x, y) => (y < -0.12 ? blush : violet), 0, 0.55, 0, 0.55, 0.42, 0.37, 44, 24);
    // The window narwhal wears a twisted, gold-threaded horn.
    tube(
      cream,
      0.089,
      [
        [0, 0.704, 0.261],
        [0.038, 0.973, 0.393],
        [0.117, 1.24, 0.46],
      ],
      30,
      12,
      (u, a) => {
        const t = sin(a + tau * u * 3);
        return [(1 - 0.98 * u) * (1 + 0.1 * t), 1 + 0.12 * t, t > 0.4 ? gold : cream];
      },
    );
    for (const s of sides)
      for (const [x, y, r] of [
        [0.18, 0.79, 0.046],
        [0.293, 0.729, 0.03],
        [0.298, 0.836, 0.02],
      ]) {
        const z = 0.37 * sqrt(1 - sq(x / 0.55) - sq((y - 0.55) / 0.42));
        at(s * x, y, z, () => puff(milk, icon.star(r), 0.012), s * 0.37, -0.49);
      }
    for (const s of sides) {
      eye(s * 0.3, 0.55, 0.31, 0.05);
      at(s * 0.55, 0.44, 0.08, () => ball(violet, s * 0.06, 0, 0, 0.17, 0.05, 0.1, 14, 8), 0, 0, -s * 0.45);
      ball(rose, s * 0.4, 0.46, 0.255, 0.05, 0.035, 0.03);
    }
    tube(
      umber,
      0.012,
      Array.from({ length: 13 }, (_, i) => {
        const a = -1.05 + (2.1 * i) / 12;
        return [0.553 * sin(a), 0.5, 0.372 * cos(a)];
      }),
      30,
      5,
    );
    for (const s of sides) ball(violet, s * 0.13, 0.95, -0.22, 0.15, 0.06, 0.09);
    bead(night, 0, 0.965, 0.02, 0.03, 0.012);
    tube(
      red,
      0.03,
      Array.from({ length: 21 }, (_, i) => [0.555 * cos((tau * i) / 20), 0.29, 0.37 * sin((tau * i) / 20)]),
      40,
      7,
    );
    at(0.02, 0.27, 0.38, () => {
      for (const s of sides) ball(red, s * 0.08, 0, 0, 0.085, 0.06, 0.035, 12, 7);
      bead(coral, 0, 0, 0.02, 0.03);
    });
  });
  // Upright loom with a half-woven bay sunset.
  at(4.04, 0, 0.98, () => {
    const W = 0.42;
    for (const s of sides) {
      log(
        honey,
        0.05,
        [
          [s * W, 0, 0.12],
          [s * W, 0.7, 0.04],
          [s * W, 1.42, -0.05],
        ],
        { m: 9 },
      );
      at(s * W, 0, 0.02, () => slab(bark, 0, 0, 0.055, 0.3, 0, 0.07, { m: 18 }));
    }
    for (const [y, z] of [
      [0.3, 0.09],
      [1.36, -0.045],
    ])
      log(
        pale,
        0.045,
        [
          [-W - 0.1, y, z],
          [0, y + 0.005, z],
          [W + 0.1, y, z],
        ],
        { m: 9 },
      );
    for (let i = 0; i < 27; i++)
      tube(
        cream,
        0.005,
        [
          [-0.34 + (0.68 * i) / 26, 0.3, 0.14],
          [-0.34 + (0.68 * i) / 26, 1.38, 0.0],
        ],
        1,
        3,
      );
    skin(
      26,
      26,
      (u, v) => [
        -0.35 + 0.7 * u + 0.006 * sin(v * 60),
        0.32 + 0.6 * v + 0.012 * sin(u * 9) * (v > 0.9 ? 1 : 0),
        0.142 - 0.078 * v + 0.006 * sin(u * 80) * cos(v * 80),
        0,
      ],
      null,
      (u, v) => {
        const x = u - 0.5,
          y = v;
        return [
          hypot(x, (y - 0.62) * 0.9) < 0.2 && y > 0.5
            ? lemon
            : y < 0.14
              ? indigo
              : y < 0.5
                ? sin(y * 46 + 3 * sin(x * 13)) > 0.1
                  ? sea
                  : teal
                : y < 0.72
                  ? coral
                  : y < 0.88
                    ? salmon
                    : lilac,
          1.08,
        ];
      },
    );
    pod(honey, [-0.3, 0.98, 0.1], [0.2, 1.02, 0.1], 0.022);
    yarn(coral, -0.24, 0.075, 0.36, 0.075);
    yarn(sea, -0.06, 0.07, 0.4, 0.07);
  });
  // Fabric bolts, propped in a net basket beside the stairs.
  at(11.98, 0, 1.02, () => {
    basket(0, 0, 0.2, 0.34, 0, honey);
    for (let i = 0; i < 5; i++) {
      const a = i * 1.257 + 0.3;
      along(
        [0.07 * cos(a), 0.05, 0.07 * sin(a)],
        [0.14 * cos(a), 0.85 + 0.09 * (i % 3), 0.13 * sin(a) - 0.02],
        (L) => roll(prints[i + 1].slice(0, 2), 0, L / 2, 0, 0.062, L, 0, false),
      );
    }
  });

  // --- Planting in woven pots.
  function foliage(x, y, z, s, count = 16, greens = [forest, leaf, 0x5fb04e, lime], up = 1) {
    for (let i = 0; i < count; i++) {
      const a = i * 2.4 + jitter(0.25),
        t = i / count,
        L = s * (0.95 - 0.4 * t + jitter(0.08)),
        Y = s * up * (0.25 + 0.85 * t),
        W = s * (0.13 + 0.03 * random()),
        c = greens[i % 4];
      skin(2, 6, (u, v) => {
        const q = (u - 0.5) * 2,
          w = W * sin(PI * min(1, v * 0.93 + 0.07)) ** 0.8,
          d = L * v * (1 - 0.12 * v);
        return [
          x + d * cos(a) - q * w * sin(a),
          y + Y * sin(v * 2.1) * 0.9 - abs(q) * w * 0.35,
          z + d * sin(a) + q * w * cos(a),
          c,
          (0.55 + 0.62 * v) * (u === 0.5 ? 1.18 : 0.95),
        ];
      });
    }
  }
  function bloom(x, y, z, s, c, core = sun) {
    for (let i = 0; i < 6; i++) {
      const a = (tau * i) / 6;
      skin(4, 3, (u, v) => {
        const q = (u - 0.5) * 2,
          w = 0.42 * s * sin(PI * min(1, 0.12 + v * 0.86)),
          d = s * v;
        return [
          x + d * cos(a) - q * w * sin(a),
          y + s * (0.42 * v * v + 0.12 * q * q),
          z + d * sin(a) + q * w * cos(a),
          c,
          0.78 + 0.36 * v,
        ];
      });
    }
    bead(core, x, y + 0.1 * s, z, 0.17 * s, 0.2 * s, 7);
  }
  basket(-0.06, 1.05, 0.3, 0.42);
  foliage(-0.06, 0.4, 1.05, 0.7, 22);
  for (let i = 0; i < 6; i++)
    bloom(
      -0.06 + 0.3 * cos(i * 2.4),
      0.95 + 0.09 * (i % 3),
      1.05 + 0.28 * sin(i * 2.4),
      0.12,
      i % 2 ? coral : milk,
    );
  basket(17.3, 1.05, 0.25, 0.36, 0, drift);
  foliage(17.3, 0.34, 1.05, 0.52, 18);
  for (let i = 0; i < 4; i++)
    bloom(
      17.3 + 0.2 * cos(i * 2.4),
      0.8 + 0.06 * (i % 2),
      1.05 + 0.2 * sin(i * 2.4),
      0.1,
      i % 2 ? lemon : pink,
    );
  finish("Plush narwhal, loom and planting");
}
