// Lilycove Department Store lift. An open-sided showpiece car: wave-cut
// parquet, polished cherry sides that break like surf, and a cloisonné swell
// rolling behind the brass handrail. The half-round dial above lists every
// stop. It deliberately has no pointer, as the car serves all five floors
// from this one map and the dialogue names the current one.
export const name = "Lilycove City · Department Store Lift";
export const indoor = true;
// The attendant stays live.
export const actors = { 1: 4 };

export default function lift({ T, root, map, random }) {
  const { PI, sin, cos, abs, min, max, hypot, exp, sign } = Math;
  const half = PI / 2,
    tau = 2 * PI,
    sides = [-1, 1];
  const night = 0x161a38,
    navy = 0x22357e,
    cobalt = 0x2560c6,
    azure = 0x3fa2e6,
    ice = 0xbdeef2;
  const teal = 0x0d7c89,
    aqua = 0x2cbcb0,
    mint = 0x93e6cb;
  const walnut = 0x572a28,
    cherry = 0x8a3329,
    russet = 0xb4532c,
    honey = 0xe0954a,
    maple = 0xf7c37c;
  const wine = 0x8c2142,
    red = 0xe23f35,
    coral = 0xff7450,
    peach = 0xffb487;
  const cream = 0xffedcb,
    milk = 0xfffaee,
    bronze = 0x96592a,
    brass = 0xe2a23c,
    gold = 0xffdd84;
  const metal = new Set([bronze, brass, gold]);
  const dye = (c, k) => new T.Color(c).multiplyScalar(k);
  const mix = (a, b, t) => new T.Color(a).lerp(new T.Color(b), min(1, max(0, t)));
  const lamp = dye(0xffe4a4, 1.8);
  const sq = (x) => x * x,
    clamp = (x, a = 0, b = 1) => min(b, max(a, x)),
    jitter = (r) => (2 * random() - 1) * r;
  const step = (a, b, x) => {
    const t = clamp((x - a) / (b - a));
    return t * t * (3 - 2 * t);
  };

  const W = map.width,
    west = -0.5,
    east = W - 0.5,
    mid = (W - 1) / 2;
  let back = 0;
  while (map.solid(2, back)) back++;
  back -= 0.5;
  const front = map.height - 0.5;
  const doors = map.warps.map((w) => w.x),
    doorL = min(...doors) - 0.5,
    doorR = max(...doors) + 0.5,
    doorX = (doorL + doorR) / 2;

  // --- Drawing kit. Satin timber and lacquered pieces go to separate buffers.
  let frame = new T.Matrix4(),
    kind = 0;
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
  const satin = (draw) => {
    const k = kind;
    kind = 0;
    draw();
    kind = k;
  };
  // Upright inlays only see the sky, so sections can lift their flat faces.
  // The rear wall stands almost edge-on to the sun, where cast shadows break
  // into stripes. Its flat faces take an even, baked wash instead.
  let lit = 1,
    still = false;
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
  function pt(c, x, y, z, nx, ny, nz, k = 1) {
    const { P, N, C } = bufs[kind];
    p.set(x, y, z).applyMatrix4(frame);
    n.set(nx, ny, nz).transformDirection(frame);
    ink.set(c);
    if (still && n.z > 0.97) {
      n.set(-0.3, 0, 0.954);
      ink.b *= ink.b > ink.r ? 0.95 : 0.34;
      ink.r *= 1.85;
      ink.g *= 1.62;
    }
    if (metal.has(c)) k *= 0.8 + 0.66 * max(0, cos(5 * n.y + 3 * n.x - 1.2)) ** 6;
    k *= 0.93 + 0.07 * n.y + 0.04 * n.z;
    if (nz > 0.97) k *= lit;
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
    if (e1.lengthSq() < 1e-15) return;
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
    0: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 }),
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
      m.name = label + (k ? " • lacquer" : "");
      m.castShadow = m.receiveShadow = true;
      if (k) m.userData.fieldMaterial = k;
      root.add(m);
    }
    bufs = { 0: fresh(), 12: fresh() };
  }
  const loop = (a, b, m) => {
    for (let j = 0; j < m; j++) {
      const k = (j + 1) % m;
      quad(a + j, b + j, b + k, a + k);
    }
  };
  // Turned profile, rows of [height, radius, colour, light].
  function turn(x, y, z, rows, m = 16, wobble) {
    let prev;
    const size = () => bufs[kind].P.length / 3;
    for (const [i, [h, r, c, k = 1]] of rows.entries()) {
      const a = rows[max(0, i - 1)],
        b = rows[min(rows.length - 1, i + 1)],
        s = size();
      for (let j = 0; j < m; j++) {
        const t = (tau * j) / m,
          R = r * (wobble ? wobble(t, i) : 1);
        pt(
          c,
          x + R * cos(t),
          y + h,
          z + R * sin(t),
          cos(t) * (b[0] - a[0] + 1e-5),
          a[1] - b[1],
          sin(t) * (b[0] - a[0] + 1e-5),
          k,
        );
      }
      if (i) loop(prev, s, m);
      prev = s;
    }
    const [h, r, c, k = 1] = rows.at(-1);
    if (r < 0.004) return;
    const o = pt(c, x, y + h, z, 0, 1, 0, k * 1.04),
      s = size();
    for (let j = 0; j < m; j++)
      pt(c, x + r * cos((tau * j) / m), y + h, z + r * sin((tau * j) / m), 0, 1, 0, k * 1.04);
    for (let j = 0; j < m; j++) tri(o, s + ((j + 1) % m), s + j);
  }
  const ball = (c, x, y, z, r, h = r, m = 12, k = 1) =>
    turn(
      x,
      y,
      z,
      Array.from({ length: 9 }, (_, i) => {
        const a = -half + (PI * i) / 8;
        return [h * sin(a), max(0.001, r * cos(a)), c, k * (0.88 + 0.16 * sin(a))];
      }),
      m,
    );
  // Rounded block standing on y.
  function block(c, x, y, z, w, h, d, r = 0.04, top = c) {
    r = min(r, w * 0.49, d * 0.49);
    const b = min(0.03, r * 0.6, h * 0.4),
      steps = r > 0.12 ? 6 : r > 0.05 ? 4 : 2,
      m = 4 * (steps + 1);
    let prev;
    for (const [dy, i, up, k, q] of [
      [0, 0, 0, 0.64, c],
      [h - b, 0, 0.15, 0.98, c],
      [h, b, 1, 1.06, top],
    ]) {
      const s = bufs[kind].P.length / 3;
      for (let e = 0; e < 4; e++)
        for (let j = 0; j <= steps; j++) {
          const a = (e + j / steps) * half,
            u = cos(a),
            v = sin(a);
          pt(
            q,
            x + (e === 0 || e === 3 ? 1 : -1) * (w / 2 - r) + u * (r - i),
            y + dy,
            z + (e < 2 ? 1 : -1) * (d / 2 - r) + v * (r - i),
            u * (1 - up),
            up,
            v * (1 - up),
            k,
          );
        }
      if (prev !== undefined) loop(prev, s, m);
      prev = s;
    }
    const o = pt(top, x, y + h, z, 0, 1, 0, 1.06);
    for (let j = 0; j < m; j++) tri(o, prev + ((j + 1) % m), prev + j);
  }
  // The same block hung on a vertical face, centred in x and y.
  const tablet = (c, x, y, z, w, h, d, r = 0.04, face = c) =>
    at(x, y, z, () => block(c, 0, 0, 0, w, d, h, r, face), 0, half);
  function tube(c, r, points, steps = points.length * 3, m = 8, taper) {
    const curve = new T.CatmullRomCurve3(
      points.map((a) => new T.Vector3(...a)),
      false,
      "centripetal",
    );
    const f = curve.computeFrenetFrames(steps, false),
      v = new T.Vector3();
    let prev;
    for (let i = 0; i <= steps; i++) {
      const q = curve.getPointAt(i / steps),
        s = bufs[kind].P.length / 3,
        R = r * (taper ? taper(i / steps) : 1);
      for (let j = 0; j < m; j++) {
        v.copy(f.normals[i])
          .multiplyScalar(cos((tau * j) / m))
          .addScaledVector(f.binormals[i], -sin((tau * j) / m));
        pt(c, q.x + v.x * R, q.y + v.y * R, q.z + v.z * R, v.x, v.y, v.z);
      }
      if (i) loop(prev, s, m);
      prev = s;
    }
  }
  function plate(c, z, outline, k = 1) {
    const s = bufs[kind].P.length / 3;
    for (const [x, y] of outline) pt(c, x, y, z, 0, 0, 1, typeof k === "function" ? k(x, y) : k);
    for (const [a, b, d] of T.ShapeUtils.triangulateShape(
      outline.map((a) => new T.Vector2(...a)),
      [],
    ))
      tri(s + a, s + b, s + d);
  }
  const arcPts = (r, a = 0, b = tau, m = 24, x = 0, y = 0) =>
    Array.from({ length: m + 1 }, (_, i) => {
      const t = a + ((b - a) * i) / m;
      return [x + r * cos(t), y + r * sin(t)];
    });
  const dot = (c, x, y, z, r, m = 16, k = 1) => plate(c, z, arcPts(r, 0, tau, m, x, y).slice(0, m), k);
  // Flat strip through a path, with a tapering width.
  function ribbon(c, z, path, width, k = 1) {
    let l;
    for (let i = 0; i < path.length; i++) {
      const a = path[max(0, i - 1)],
        b = path[min(path.length - 1, i + 1)],
        d = hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const w = (typeof width === "function" ? width(i / (path.length - 1)) : width) / 2;
      const x = (-(b[1] - a[1]) / d) * w,
        y = ((b[0] - a[0]) / d) * w,
        [u, v] = path[i];
      const s = pt(c, u + x, v + y, z, 0, 0, 1, k);
      pt(c, u - x, v - y, z, 0, 0, 1, k);
      if (i) quad(l, l + 1, s + 1, s);
      l = s;
    }
  }
  const arc = (c, z, r, R, a = 0, b = tau, m = 36, k = 1, x = 0, y = 0) =>
    ribbon(c, z, arcPts((r + R) / 2, a, b, m, x, y), R - r, k);
  const smooth = (points, m = 5) => {
    const c = new T.CatmullRomCurve3(
      points.map(([x, y]) => new T.Vector3(x, y, 0)),
      false,
      "centripetal",
    );
    return c.getPoints((points.length - 1) * m).map((v) => [v.x, v.y]);
  };
  // Fretsawn piece: a face with its sawn edge running back to z0.
  function sawn(c, outline, z0, z1, edge = c, k = 1) {
    plate(c, z1, outline, k);
    const area = outline.reduce((s, [x, y], i) => {
        const [u, v] = outline[(i + 1) % outline.length];
        return s + x * v - u * y;
      }, 0),
      f = sign(area);
    const m = outline.length,
      s = bufs[kind].P.length / 3;
    for (const [i, [x, y]] of outline.entries()) {
      const a = outline[(i + m - 1) % m],
        b = outline[(i + 1) % m],
        nx = f * (b[1] - a[1]),
        ny = -f * (b[0] - a[0]);
      pt(edge, x, y, z1, nx, ny, 0, 1);
      pt(edge, x, y, z0, nx, ny, 0, 0.6);
    }
    for (let i = 0; i < m; i++) {
      const j = (i + 1) % m;
      quad(s + 2 * i, s + 2 * i + 1, s + 2 * j + 1, s + 2 * j);
    }
  }
  // Moulding swept along a path in the drawing plane. Profile rows are
  // [outward offset, z, colour, light], outward being left of travel.
  function mould(path, profile, closed = false) {
    const m = path.length,
      near = (i) => (closed ? path[(i + m) % m] : path[clamp(i, 0, m - 1)]);
    const out = path.map((_, i) => {
      const a = near(i - 1),
        b = near(i + 1),
        q = path[i];
      const unit = (u, v) => {
        const d = hypot(v[0] - u[0], v[1] - u[1]);
        return d < 1e-6 ? null : [-(v[1] - u[1]) / d, (v[0] - u[0]) / d];
      };
      const e = unit(a, q) ?? unit(q, b),
        f = unit(q, b) ?? e,
        w = 1 + e[0] * f[0] + e[1] * f[1]; // mitred corner
      return [(e[0] + f[0]) / w, (e[1] + f[1]) / w];
    });
    for (let r = 1; r < profile.length; r++) {
      const [o, z, c, k = 1] = profile[r - 1],
        [O, Z, , K = k] = profile[r],
        s = bufs[kind].P.length / 3;
      const l = hypot(O - o, Z - z) || 1,
        no = (z - Z) / l,
        nz = (O - o) / l;
      for (let i = 0; i < m; i++) {
        const [u, v] = out[i],
          [x, y] = path[i];
        pt(c, x + u * o, y + v * o, z, u * no, v * no, nz, k);
        pt(c, x + u * O, y + v * O, Z, u * no, v * no, nz, K);
      }
      for (let i = 0; i < (closed ? m : m - 1); i++) {
        const j = (i + 1) % m;
        quad(s + 2 * i, s + 2 * i + 1, s + 2 * j + 1, s + 2 * j);
      }
    }
  }
  // Surf scroll: a tapering arm that winds into a volute at (x,y).
  const volute = (x, y, r, turns = 1.6, dir = 1, start = -half, m = 36) =>
    Array.from({ length: m + 1 }, (_, i) => {
      const t = i / m,
        q = r * (1 - 0.86 * t ** 0.85),
        a = start + tau * turns * t;
      return [x + dir * q * cos(a), y + q * sin(a)];
    });
  function surf(c, z, x, y, s, dir = 1, w = 0.16) {
    // one running-dog wave, a unit long
    const v = volute(0.62, 0.55, 0.36, 1.3, 1, -half);
    ribbon(
      c,
      z,
      [
        ...smooth(
          [
            [-0.42, 0.06],
            [-0.05, 0.07],
            [0.3, 0.12],
          ],
          5,
        ),
        ...v.slice(2),
      ].map(([a, b]) => [x + dir * s * a, y + s * b]),
      (t) => s * w * (0.35 + 1.1 * sin(PI * min(1, 0.12 + t * 0.8))),
    );
  }
  const runs = {
    1: [
      [-0.16, 0.2],
      [0.02, 0.36],
      [0.02, -0.36],
    ],
    2: [
      [-0.2, 0.2],
      [-0.12, 0.33],
      [0.05, 0.36],
      [0.18, 0.25],
      [0.17, 0.08],
      [-0.2, -0.35],
      [0.22, -0.35],
    ],
    3: [
      [-0.2, 0.3],
      [-0.07, 0.36],
      [0.08, 0.35],
      [0.18, 0.25],
      [0.15, 0.1],
      [0, 0.03],
      [0.17, -0.04],
      [0.21, -0.2],
      [0.1, -0.33],
      [-0.07, -0.35],
      [-0.22, -0.27],
    ],
    4: [
      [0.1, -0.36],
      [0.1, 0.36],
      [-0.24, -0.12],
      [0.25, -0.12],
    ],
    5: [
      [0.2, 0.34],
      [-0.15, 0.34],
      [-0.19, 0.02],
      [0, 0.09],
      [0.17, 0.02],
      [0.22, -0.15],
      [0.13, -0.31],
      [-0.04, -0.36],
      [-0.21, -0.28],
    ],
  };
  function numeral(i, x, y, z, s, c = night, w = 0.13) {
    const r = runs[i].map(([a, b]) => [x + a * s, y + b * s]);
    for (let j = 1; j < r.length; j++) {
      ribbon(c, z, [r[j - 1], r[j]], w * s);
    }
    for (const [a, b] of r) dot(c, a, b, z, (w * s) / 2, 10);
  }
  const button = (i, x, y, z, r) => {
    // porcelain, in a brass bezel
    at(
      x,
      y,
      z,
      () =>
        turn(
          0,
          0,
          0,
          [
            [0, r * 1.3, bronze],
            [r * 0.2, r * 1.28, brass],
            [r * 0.3, r * 1.12, gold],
            [r * 0.26, r * 1.0, brass, 0.7],
            [r * 0.42, r * 0.95, milk, 1.02],
            [r * 0.5, r * 0.8, milk, 1.12],
          ],
          24,
        ),
      0,
      half,
    );
    numeral(i, x, y, z + r * 0.52, r * 1.72, night, 0.17);
  };

  // --- Car floor. Boards are sawn along a gentle swell; timber runs dark at
  // the skirting and pale in the middle, as in the original tile border.
  const fx0 = west + 0.27,
    fx1 = east - 0.27,
    fz0 = back + 0.27,
    fz1 = front - 0.17;
  const seam = (j, x) =>
    fz0 - 0.12 + j * 0.187 + 0.062 * sin(x * 2.9 + j * 0.33) + 0.028 * sin(x * 1.3 - j * 0.9);
  // French polish: the lit window and lamps smear softly down the boards.
  const sheen = (x, z) => {
    const s = x - mid + 0.34 * (z - back),
      run = exp(-sq((z - back - 0.75) / 1.1));
    return (
      0.3 *
        run *
        (exp(-sq((s + 0.62) / 0.34)) + 0.8 * exp(-sq((s - 0.98) / 0.22)) + 0.5 * exp(-sq((s - 1.5) / 0.1))) +
      0.16 * exp(-sq((z - back - 0.1) / 0.3))
    );
  };
  function floorY(c, x, z, y, k) {
    return pt(mix(c, cream, sheen(x, z)), x, y, z, 0, 1, 0, k);
  }
  const wash = (x, z) =>
    0.82 +
    0.3 * exp(-sq((x - mid) / 1.7) - sq((z - 4) / 1.15)) -
    0.2 * exp(-sq((z - back) / 0.3)) -
    0.13 * exp(-sq((x - east) / 0.28)) -
    0.1 * exp(-sq((x - west) / 0.24));
  satin(() => {
    // Border of dark boards, mitred, with a brass string.
    const rect = (d, D, c, y, light = 1) => {
      const R = (q) => [
          [west + q, back + q],
          [east - q, back + q],
          [east - q, front - q * 0.63],
          [west + q, front - q * 0.63],
        ],
        a = R(d),
        b = R(D);
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4,
          m = 14;
        let l;
        for (let q = 0; q <= m; q++) {
          const t = q / m,
            f = (u, v) => u + (v - u) * t;
          const x = f(a[i][0], a[j][0]),
            z = f(a[i][1], a[j][1]),
            X = f(b[i][0], b[j][0]),
            Z = f(b[i][1], b[j][1]);
          const s = floorY(c, x, z, y, light * wash(x, z));
          floorY(c, X, Z, y, light * wash(X, Z));
          if (q) quad(l, l + 1, s + 1, s);
          l = s;
        }
      }
    };
    rect(0, 0.1, walnut, 0.003, 0.95);
    rect(0.1, 0.205, cherry, 0.003, 0.92);
    rect(0.205, 0.235, brass, 0.006);
    rect(0.235, 0.275, walnut, 0.004, 0.8);
    const woods = [honey, maple, russet, mix(honey, maple, 0.5), maple, mix(russet, honey, 0.55)];
    const box = (z) => clamp(z, fz0, fz1);
    for (let j = 0; j < 16; j++) {
      let x = fx0 - random() * 0.9;
      while (x < fx1) {
        const len = 0.85 + random() * 0.8,
          X0 = max(fx0, x),
          X1 = min(fx1, x + len);
        x += len;
        if (X1 - X0 < 0.02) continue;
        const base = woods[(j * 5 + ((random() * 2) | 0)) % woods.length],
          tone = 0.92 + random() * 0.16,
          m = max(2, Math.ceil((X1 - X0) * 12)),
          rows = 9;
        const g = random() * 9;
        let prev;
        for (let i = 0; i <= m; i++) {
          const u = X0 + ((X1 - X0) * i) / m,
            a = seam(j, u),
            b = seam(j + 1, u),
            s = bufs[0].P.length / 3;
          for (let r = 0; r <= rows; r++) {
            const z = box(a + (b - a) * (0.02 + (0.96 * r) / rows)),
              grain =
                0.94 + 0.085 * sin(r * 2.3 + g + 1.6 * sin(u * 1.7 + g)) + 0.035 * sin(r * 4.1 + u * 0.9 + g);
            floorY(base, u, z, 0.0075, tone * grain * wash(u, z));
          }
          if (i) for (let r = 0; r < rows; r++) quad(prev + r, s + r, s + r + 1, prev + r + 1);
          prev = s;
        }
        // Butt joint.
        if (X1 < fx1 - 0.01) {
          const a = box(seam(j, X1)),
            b = box(seam(j + 1, X1));
          if (b - a > 0.02) {
            const s = floorY(walnut, X1 - 0.006, a, 0.0105, 0.8);
            floorY(walnut, X1 + 0.006, a, 0.0105, 0.8);
            floorY(walnut, X1 + 0.006, b, 0.0105, 0.8);
            floorY(walnut, X1 - 0.006, b, 0.0105, 0.8);
            quad(s, s + 1, s + 2, s + 3);
          }
        }
      }
      // Seams, every third one strung in brass.
      let l;
      const w = j % 3 ? 0.005 : 0.011;
      if (j)
        for (let i = 0; i <= 60; i++) {
          const u = fx0 + ((fx1 - fx0) * i) / 60,
            z = seam(j, u),
            a = box(z - w),
            b = box(z + w);
          const s = floorY(j % 3 ? walnut : brass, u, a, 0.0105, 0.9 * wash(u, z));
          floorY(j % 3 ? walnut : brass, u, b, 0.0105, 0.9 * wash(u, z));
          if (i) quad(l, l + 1, s + 1, s);
          l = s;
        }
    }
  });
  // Inlaid rosette: a sun over two breaking seas.
  at(
    mid,
    0.0145,
    back + 1.27,
    () =>
      satin(() => {
        const R = 0.63;
        dot(walnut, 0, 0, 0, R, 56, 0.95);
        arc(brass, 0.002, R * 0.93, R * 0.975, 0, tau, 56);
        arc(cream, 0.002, R * 0.83, R * 0.905, 0, tau, 56);
        for (let i = 0; i < 24; i++) {
          const a = (tau * i) / 24;
          plate(
            i % 2 ? cherry : navy,
            0.004,
            [
              [0.845, -0.09],
              [0.89, 0],
              [0.845, 0.09],
              [0.838, 0],
            ].map(([r, t]) => [R * r * cos(a + t), R * r * sin(a + t)]),
          );
        }
        const r = R * 0.8;
        dot(peach, 0, 0, 0.004, r, 56);
        for (let i = 0; i < 11; i++) {
          const a = (PI * (i + 0.12)) / 11,
            b = (PI * (i + 0.88)) / 11;
          plate(i % 2 ? coral : gold, 0.006, [
            [0, 0],
            [r * cos(a), r * sin(a)],
            [r * cos((a + b) / 2), r * sin((a + b) / 2)],
            [r * cos(b), r * sin(b)],
          ]);
        }
        plate(red, 0.008, arcPts(r * 0.42, 0, PI, 24));
        arc(gold, 0.009, r * 0.42, r * 0.47, 0, PI, 24);
        const inside = (x, y) => {
          const h = hypot(x, y);
          return h > r ? [(x * r) / h, (y * r) / h] : [x, y];
        };
        for (const [j, c] of [azure, cobalt, navy].entries()) {
          const y0 = 0.02 - 0.135 * j,
            top = (x) => y0 + 0.045 * cos(x * 13 + j * 2.1);
          const line = Array.from({ length: 41 }, (_, i) =>
            inside(-r + (2 * r * i) / 40, top(-r + (2 * r * i) / 40)),
          );
          const ends = [line.at(-1), line[0]].map(([x, y]) => Math.atan2(y, x)),
            a0 = ends[0],
            a1 = ends[1] - (ends[1] > 0 ? tau : 0);
          plate(c, 0.01 + 0.003 * j, [...line, ...arcPts(r, a0, a1, 30).slice(1, -1)]);
          ribbon(j ? ice : milk, 0.0115 + 0.003 * j, line, 0.017);
        }
        for (const [x, y, s, d] of [
          [-0.2, -0.29, 0.21, 1],
          [0.06, -0.31, 0.21, 1],
          [0.3, -0.27, 0.16, 1],
        ])
          surf(x > 0.2 ? mint : milk, 0.02, x, y, s, d);
        arc(gold, 0.022, r - 0.008, r + 0.012, 0, tau, 56);
      }),
    0,
    -half,
  );
  // Door mat over the two exit tiles, bordered with surf.
  at(doorX, 0.012, front - 0.5, () => {
    const w = doorR - doorL - 0.05,
      d = 0.93;
    block(night, 0, 0, 0, w, 0.016, d, 0.05);
    block(red, 0, 0.008, 0, w - 0.07, 0.014, d - 0.07, 0.045);
    at(
      0,
      0.0235,
      0,
      () => {
        const rr = (a, b) => [
            [-a, -b],
            [a, -b],
            [a, b],
            [-a, b],
          ],
          A = w / 2 - 0.1,
          B = d / 2 - 0.1;
        plate(maple, 0, rr(A, B));
        plate(gold, 0.001, rr(A - 0.012, B - 0.012));
        plate(wine, 0.002, rr(A - 0.085, B - 0.085));
        plate(red, 0.003, rr(A - 0.105, B - 0.105));
        for (const s of sides)
          at(
            0,
            0,
            0.005,
            () => {
              for (let i = 0; i < 7; i++) surf(peach, 0, -A + 0.2 + i * 0.212, -B + 0.118, 0.15, 1, 0.2);
            },
            0,
            0,
            s > 0 ? 0 : PI,
          );
        for (let j = 0; j < 2; j++)
          ribbon(
            cream,
            0.006,
            [
              [-0.17, 0.115 - j * 0.11],
              [0, 0.015 - j * 0.11],
              [0.17, 0.115 - j * 0.11],
            ],
            0.042,
          );
      },
      0,
      -half,
    );
    for (const s of sides)
      for (let i = 0; i < 30; i++)
        block(
          i % 3 ? gold : cream,
          s * (w / 2 + 0.0),
          0.002,
          -d / 2 + 0.03 + (i * (d - 0.06)) / 29,
          0.05,
          0.01,
          0.017,
          0.004,
        );
  });
  finish("Wave-cut parquet, rosette and mat");

  // --- Platform and threshold.
  const PL = west - 0.62,
    PR = east + 0.62,
    pz0 = back - 0.55,
    pz1 = front + 0.34,
    pc = (PL + PR) / 2,
    pw = PR - PL;
  block(night, pc, -0.46, (pz0 + pz1) / 2, pw - 0.04, 0.3, pz1 - pz0 - 0.03, 0.12);
  block(walnut, pc, -0.17, (pz0 + pz1) / 2, pw, 0.166, pz1 - pz0, 0.14, walnut);
  satin(() => {
    tube(
      brass,
      0.03,
      [
        [PL + 0.1, -0.18, pz1 + 0.0],
        [pc, -0.18, pz1 + 0.0],
        [PR - 0.1, -0.18, pz1 + 0.0],
      ],
      2,
      8,
    );
    at(0, -0.425, pz1 - 0.006, () => {
      const N = 19,
        s = (pw - 0.5) / N;
      for (let i = 0; i < N; i++)
        surf(i % 2 ? gold : brass, 0.004, PL + 0.32 + i * s + 0.02, 0.03, s * 0.84, 1, 0.17);
    });
    // Fluted brass sill with the gate track, set flush for an easy step out.
    block(bronze, doorX, -0.03, front + 0.13, doorR - doorL + 0.16, 0.034, 0.26, 0.02);
    for (let i = 0; i < 4; i++)
      block(
        i === 1 || i === 2 ? gold : brass,
        doorX,
        0,
        front + 0.045 + i * 0.057,
        doorR - doorL + 0.08,
        0.012,
        0.03,
        0.008,
      );
    // Coaming along the closed part of the front.
    for (const [a, b] of [
      [PL + 0.2, doorL - 0.05],
      [doorR + 0.05, PR - 0.2],
    ]) {
      block(cherry, (a + b) / 2, -0.01, front + 0.14, b - a, 0.11, 0.22, 0.05);
      block(brass, (a + b) / 2, 0.1, front + 0.14, b - a - 0.03, 0.022, 0.13, 0.03);
    }
  });
  finish("Platform, sill and coaming");

  // --- Side walls. Their tops fall from the cornice like a breaking wave.
  const swell = (z) => {
    const t = clamp((z - back) / 1.32);
    return 0.64 + 1.74 * (1 - step(0, 1, t)) ** 1.15;
  };
  const top = Array.from({ length: 49 }, (_, i) => {
    const z = back - 0.12 + ((front + 0.12 - back) * i) / 48;
    return [z, swell(z)];
  });
  for (const s of sides)
    at(s < 0 ? west : east, 0, 0, () => {
      // Drawing plane: local x runs south, local z faces the room.
      const put = (draw) =>
        at(0, 0, 0, () => {
          const f = frame;
          frame = f.clone().multiply(new T.Matrix4().set(0, 0, -s, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1));
          draw();
          frame = f;
        });
      put(() => {
        const foot = [
          [front + 0.12, 0],
          [back - 0.12, 0],
        ];
        satin(() => {
          const k = (x, y) => 0.8 + 0.22 * step(0, 1.2, y);
          sawn(cherry, [...top, ...foot], -0.27, -0.012, walnut, k);
          // Fielded panel, following the falling edge.
          const inset = (d, D) => [
            ...top.map(([z, h]) => [clamp(z, back + 0.1 + D, front - 0.02 - D), h - 0.1 - d]),
            [front - 0.02 - D, 0.25 + d],
            [back + 0.1 + D, 0.25 + d],
          ];
          plate(walnut, -0.008, inset(0, 0), 0.85);
          plate(russet, -0.004, inset(0.028, 0.028), (x, y) => 0.86 + 0.2 * step(0.2, 1.4, y));
          plate(cherry, -0.001, inset(0.075, 0.075), (x, y) => 0.98 + 0.15 * step(0.2, 1.4, y));
          ribbon(
            gold,
            0.002,
            top.map(([z, h]) => [clamp(z, back + 0.17, front - 0.09), h - 0.17]),
            0.018,
          );
          // Inlaid runs of surf.
          for (let i = 0; i < 9; i++)
            surf(i % 2 ? honey : maple, 0.003, back + 0.36 + i * 0.3, 0.29, 0.24, 1, 0.15);
          block(night, (back + front) / 2, 0, -0.02, front - back + 0.1, 0.15, 0.075, 0.02);
          block(brass, (back + front) / 2, 0.15, -0.02, front - back + 0.1, 0.028, 0.06, 0.02);
          // Broad polished cap with paired beads.
          mould(top, [
            [-0.03, 0.045, brass, 0.8],
            [0.02, 0.055, gold, 1.05],
            [0.045, 0.03, walnut, 0.95],
            [0.085, -0.01, russet, 1.12],
            [0.1, -0.09, honey, 1.12],
            [0.1, -0.2, russet, 1.05],
            [0.08, -0.27, walnut, 0.95],
            [0.03, -0.3, brass, 0.8],
            [-0.04, -0.3, brass, 0.6],
          ]);
        });
      });
      // Newel at the open corner, with an opal lamp.
      at(-(-s) * 0.15, 0, front + 0.14, () =>
        satin(() => {
          block(night, 0, -0.01, 0, 0.36, 0.16, 0.36, 0.06);
          block(brass, 0, 0.15, 0, 0.32, 0.03, 0.32, 0.05);
          block(cherry, 0, 0.18, 0, 0.26, 0.46, 0.26, 0.05);
          block(brass, 0, 0.62, 0, 0.31, 0.04, 0.31, 0.05);
          turn(
            0,
            0.66,
            0,
            [
              [0, 0.13, gold],
              [0.04, 0.1, brass],
              [0.07, 0.055, brass],
              [0.11, 0.08, gold],
              [0.14, 0.05, brass],
              [0.15, 0.1, brass],
            ],
            20,
          );
          ball(lamp, 0, 0.93, 0, 0.145, 0.14, 22);
          for (let i = 0; i < 8; i++) {
            const a = (tau * i) / 8;
            tube(
              gold,
              0.011,
              Array.from({ length: 6 }, (_, j) => {
                const t = -1.45 + j * 0.58;
                return [0.146 * cos(t) * cos(a), 0.93 + 0.141 * sin(t), 0.146 * cos(t) * sin(a)];
              }),
              10,
              5,
            );
          }
          ball(gold, 0, 1.085, 0, 0.032, 0.04, 10);
          for (const yaw of [0, -s * half])
            at(
              0,
              0.4,
              0,
              () => {
                tablet(walnut, 0, 0, 0.128, 0.17, 0.32, 0.008, 0.03);
                surf(gold, 0.139, -0.02, -0.075, 0.16, 1, 0.17);
              },
              yaw,
            );
        }),
      );
    });
  finish("Breaking-wave side walls and newel lamps");

  // --- Rear wall, open behind the enamel swell.
  const wx = 1.44,
    wy0 = 0.84,
    span = 0.24;
  const arch = (d = 0, m = 24) => {
    const w = wx + d,
      r = [];
    for (let i = 0; i <= m; i++) {
      const t = -1 + (2 * i) / m;
      r.push([mid + w * t, 2.0 + d + span * (1 - t * t)]);
    }
    return r;
  };
  const opening = (d) => [[mid - wx - d, wy0 - d], ...arch(d), [mid + wx + d, wy0 - d]].reverse(); // counter-clockwise from lower right
  const H = 2.5;
  satin(() => {
    lit = 1;
    still = true;
    // Wall with the window cut out, in two haunches and a wainscot.
    const cut = arch(0, 24);
    for (const s of sides)
      plate(
        cherry,
        back - 0.012,
        s < 0
          ? [[west, wy0], [mid - wx, wy0], ...cut.slice(0, 13), [mid, H], [west, H]]
          : [[mid + wx, wy0], [east, wy0], [east, H], [mid, H], ...cut.slice(12)],
        (x, y) => 0.82 + 0.16 * step(0.8, 2.2, y),
      );
    plate(
      cherry,
      back - 0.012,
      [
        [west, 0],
        [east, 0],
        [east, wy0],
        [west, wy0],
      ],
      (x, y) => 0.8 + 0.1 * y,
    );
    block(night, mid, 0, back + 0.005, W, 0.15, 0.07, 0.02);
    block(brass, mid, 0.15, back + 0.002, W, 0.028, 0.055, 0.02);
    for (let i = 0; i < 7; i++) {
      const x = west + ((i + 0.5) * W) / 7,
        w = W / 7 - 0.09;
      tablet(walnut, x, 0.485, back - 0.012, w, 0.5, 0.014, 0.045);
      tablet(russet, x, 0.485, back - 0.004, w - 0.05, 0.45, 0.016, 0.04);
      tablet(
        mix(cherry, russet, 0.35),
        x,
        0.485,
        back + 0.008,
        w - 0.15,
        0.35,
        0.016,
        0.035,
        mix(cherry, russet, 0.55),
      );
      at(x, 0.485, back + 0.026, () => {
        surf(gold, 0, -0.09, -0.13, 0.25, 1, 0.14);
      });
    }
    // Tall panels and sconces beside the window.
    for (const s of sides)
      at(mid + s * (wx + 0.52), 0, back, () => {
        tablet(walnut, 0, 1.62, -0.012, 0.58, 1.42, 0.014, 0.06);
        tablet(russet, 0, 1.62, -0.004, 0.53, 1.37, 0.016, 0.05);
        tablet(mix(cherry, russet, 0.4), 0, 1.62, 0.008, 0.41, 1.25, 0.014, 0.04);
        at(0, 1.68, 0.0, () => {
          // A brass wave cradles a scalloped lamp.
          turn(
            0,
            0,
            0.02,
            [
              [-0.1, 0.02, bronze],
              [-0.06, 0.07, brass],
              [0, 0.05, gold],
            ],
            14,
          );
          tube(
            brass,
            0.026,
            [
              [0, -0.05, 0.03],
              [0, -0.1, 0.12],
              [0, 0.0, 0.19],
              [0, 0.1, 0.19],
            ],
            12,
            8,
          );
          const N = 9;
          let last;
          for (let i = 0; i <= 54; i++) {
            const t = i / 54,
              a = PI * (0.95 - 0.9 * t),
              flute = abs(sin(PI * N * t)),
              row = bufs[0].P.length / 3;
            for (let j = 0; j <= 6; j++) {
              const v = j / 6,
                r = 0.05 + (0.23 + 0.024 * flute) * v,
                bulge = 0.1 * sin(v * PI * 0.75) + 0.02 * flute * v;
              pt(
                mix(lamp, j === 6 ? gold : dye(0xffd9a0, 1.5), v * 0.75),
                r * cos(a),
                0.08 + r * sin(a) * 1.12,
                0.2 + bulge,
                0.5 * cos(a) * v,
                0.3 + 0.3 * sin(a) * v,
                1,
                0.74 + 0.36 * flute,
              );
            }
            if (i) for (let j = 0; j < 6; j++) quad(last + j, row + j, row + j + 1, last + j + 1);
            last = row;
          }
          turn(
            0,
            0.02,
            0.22,
            [
              [0, 0.03, bronze],
              [0.03, 0.075, brass],
              [0.07, 0.08, gold],
              [0.1, 0.04, brass],
              [0.12, 0.003, gold],
            ],
            14,
          );
        });
      });
    // Deep reveal and a stepped brass frame.
    const edge = opening(0);
    mould(
      edge,
      [
        [0, back - 0.02, brass, 0.9],
        [0, back - 0.36, bronze, 0.6],
      ],
      true,
    );
    mould(
      edge.slice().reverse(),
      [
        [0.0, back - 0.02, brass, 0.9],
        [-0.0, back + 0.03, brass, 1],
        [0.03, back + 0.06, gold, 1.08],
        [0.06, back + 0.05, brass, 0.95],
        [0.075, back + 0.03, walnut, 0.9],
        [0.12, back + 0.025, walnut, 1],
        [0.14, back + 0.01, gold, 1],
        [0.155, back - 0.012, gold, 0.9],
      ],
      true,
    );
    lit = 1;
    still = false;
  });
  finish("Cherry panelling, scallop sconces and window frame");

  // --- The swell. Fretsawn, enamelled layers over a dawn of sunray veneer.
  // One breaker in unit space, travelling east. `lip` marks its foam edge.
  const crest = smooth(
    [
      [0, 0.05],
      [0.17, 0.13],
      [0.34, 0.33],
      [0.47, 0.6],
      [0.6, 0.84],
      [0.76, 0.985],
      [0.93, 0.97],
      [1.055, 0.84],
      [1.09, 0.67],
      [1.03, 0.55],
      [0.955, 0.545],
    ],
    5,
  );
  const hollow = smooth(
    [
      [0.955, 0.545],
      [0.985, 0.63],
      [0.95, 0.735],
      [0.85, 0.765],
      [0.755, 0.69],
      [0.705, 0.53],
      [0.71, 0.34],
      [0.79, 0.17],
      [0.9, 0.08],
      [1.02, 0.05],
    ],
    5,
  );
  const L = mid - wx - 0.03,
    R = mid + wx + 0.03,
    base = wy0 - 0.03;
  function sea(z, x0, len, h, count, y, c, hi, foam, depth = 0.09) {
    const m = ([a, b], i) => [x0 + (i + a) * len, y + b * h];
    let line = [];
    for (let i = 0; i < count; i++)
      line.push(...crest.map((q) => m(q, i)).slice(i ? 1 : 0), ...hollow.slice(1).map((q) => m(q, i)));
    line = line
      .map(([x, v]) => [clamp(x, L, R), v])
      .filter((q, i, a) => !i || hypot(q[0] - a[i - 1][0], q[1] - a[i - 1][1]) > 1e-4);
    const outline = [...line];
    if (line.at(-1)[0] < R) outline.push([R, line.at(-1)[1]]);
    outline.push([R, base], [L, base]);
    if (line[0][0] > L) outline.push([L, line[0][1]]);
    sawn(
      c,
      outline.reverse(),
      z - depth,
      z,
      gold,
      (x, v) => 0.74 + 0.42 * clamp((v - base) / (y + h - base)),
    );
    for (let i = 0; i < count; i++) {
      const cl = (path) => path.map((q) => m(q, i)).filter(([x]) => x > L + 0.01 && x < R - 0.01);
      // Contour bands that ride up the back of the wave.
      for (let j = 1; j <= 4; j++) {
        const t = j * 0.15;
        const band = cl(
          crest
            .slice(4, 42)
            .map(([a, b], k, all) => {
              const u = k / (all.length - 1);
              return [a + t * (0.42 - 0.1 * u) * (1 - 0.35 * u), b - t * (0.32 + 0.72 * u) * 0.95 + 0.02];
            })
            .filter(([a, b]) => b > 0.02 && (a < 0.7 || b > 0.8 - 0.0) && a < 0.86),
        );
        if (band.length > 3)
          ribbon(
            j % 2 ? hi : mix(c, hi, 0.55),
            z + 0.003,
            band,
            (q) => 0.026 * (h / 0.8) * (0.3 + 1.2 * sin(PI * min(1, 0.1 + 0.85 * q))),
          );
      }
      // Foam lip: broad over the shoulder, ending in a curl of beads.
      const lip = cl(crest.slice(12));
      if (lip.length > 3) {
        ribbon(
          foam,
          z + 0.006,
          lip.map(([x, v], k) => [x, v]),
          (q) => 0.075 * (h / 0.8) * (0.25 + 1.1 * sin(PI * min(1, 0.08 + q * 0.82))),
        );
        for (let k = 0; k < 9; k++) {
          const q = crest[24 + k * 3];
          if (!q) continue;
          const [x, v] = m([q[0] + 0.028 * (k > 3 ? 1 : 0.2) - 0.0, q[1] + (k < 5 ? 0.035 : -0.045)], i),
            r = h * (0.04 + (0.022 * ((k * 5) % 3)) / 2);
          if (x > L + 0.05 && x < R - 0.05) ball(foam, x, v, z - 0.005, r, r, 10, 1.05);
        }
        for (let k = 0; k < 4; k++) {
          const [x, v] = m(
            [1.13 + 0.1 * k - 0.03 * k * k, 0.82 - 0.12 * k * (k % 2 ? 0.4 : 1) + 0.12 * (k % 2)],
            i,
          );
          if (x < R - 0.05 && x > L + 0.05)
            ball(foam, x, v, z - 0.01, h * (0.026 - 0.003 * k), h * (0.026 - 0.003 * k), 8, 1.05);
        }
      }
    }
  }
  gloss(() => {
    lit = 1.62;
    // Backing: rays of coral, peach and gold round a lacquer sun.
    const bz = back - 0.3,
      sx = mid + 0.62,
      sy = 1.5;
    plate(peach, bz, [
      [L, base],
      [R, base],
      [R, 2.35],
      [L, 2.35],
    ]);
    const box = (a) => {
      const c = cos(a),
        s = sin(a),
        q = min(
          c > 0 ? (R - sx) / c : c < 0 ? (L - sx) / c : 1e9,
          s > 0 ? (2.35 - sy) / s : s < 0 ? (base - sy) / s : 1e9,
        );
      return [sx + q * c, sy + q * s];
    };
    for (let i = 0; i < 26; i++) {
      const m = 6,
        a = (tau * (i - 0.5)) / 26,
        b = a + tau / 26;
      let l;
      for (let j = 0; j <= m; j++) {
        const [x, y] = box(a + ((b - a) * j) / m),
          t = i % 2,
          s = pt(t ? gold : coral, sx, sy, bz + 0.003, 0, 0, 1, 1.12);
        pt(t ? peach : mix(coral, wine, 0.4), x, y, bz + 0.003, 0, 0, 1, 0.95);
        if (j) quad(l, l + 1, s + 1, s);
        l = s;
      }
    }
    at(
      sx,
      sy,
      bz + 0.004,
      () => {
        turn(
          0,
          0,
          0,
          [
            [0, 0.37, gold],
            [0.02, 0.355, gold, 1.1],
            [0.022, 0.32, red],
            [0.04, 0.3, red, 1.12],
            [0.055, 0.18, coral, 1.15],
            [0.06, 0.003, coral, 1.2],
          ],
          40,
        );
      },
      0,
      half,
    );
    // Two gulls heading for the harbour.
    for (const [x, y, s] of [
      [1.62, 1.74, 0.28],
      [1.98, 1.9, 0.19],
    ])
      at(
        x,
        y,
        bz + 0.05,
        () => {
          for (const q of sides)
            plate(
              milk,
              0,
              smooth(
                [
                  [0, 0],
                  [q * 0.22, 0.16],
                  [q * 0.5, 0.2],
                  [q * 0.72, 0.06],
                ],
                4,
              )
                .concat(
                  smooth(
                    [
                      [q * 0.72, 0.06],
                      [q * 0.48, 0.11],
                      [q * 0.24, 0.04],
                      [0, -0.11],
                    ],
                    4,
                  ),
                )
                .map(([a, b]) => [a * s, b * s]),
            );
        },
        0,
        0,
        0.12,
      );
    sea(back - 0.2, L - 0.28, 0.62, 0.36, 6, 1.02, aqua, mint, milk, 0.07);
    // A little red-sailed boat between the seas.
    at(
      1.03,
      1.4,
      back - 0.145,
      () => {
        sawn(
          walnut,
          smooth(
            [
              [-0.19, 0.05],
              [-0.13, -0.05],
              [0.1, -0.05],
              [0.21, 0.07],
            ],
            4,
          ),
          -0.05,
          0,
          brass,
        );
        ribbon(
          gold,
          0.003,
          [
            [-0.185, 0.045],
            [0.2, 0.062],
          ],
          0.02,
        );
        tube(
          brass,
          0.01,
          [
            [0, 0.04, 0.0],
            [0, 0.25, 0.0],
            [0, 0.48, 0.0],
          ],
          2,
          6,
        );
        sawn(
          red,
          smooth(
            [
              [0.02, 0.46],
              [0.1, 0.3],
              [0.17, 0.1],
              [0.02, 0.1],
            ],
            3,
          ),
          -0.012,
          0.006,
          gold,
        );
        sawn(
          milk,
          smooth(
            [
              [-0.02, 0.42],
              [-0.09, 0.26],
              [-0.15, 0.1],
              [-0.02, 0.1],
            ],
            3,
          ),
          -0.012,
          0.006,
          gold,
        );
      },
      0,
      0,
      -0.1,
    );
    sea(back - 0.105, L - 0.62, 1.02, 0.62, 4, 0.9, cobalt, azure, milk, 0.08);
    sea(back - 0.02, L - 0.98, 1.62, 0.8, 3, 0.76, navy, cobalt, milk, 0.08);
    lit = 1;
  });
  finish("Cloisonné swell");

  // --- Handrail: one continuous brass bar round three sides.
  gloss(() => {
    const y = 0.93,
      d = 0.075,
      a = west + d,
      b = east - d,
      z = back + d + 0.02,
      e = back + 1.0;
    tube(
      brass,
      0.04,
      [
        [a, y - 0.12, e + 0.09],
        [a, y - 0.02, e + 0.1],
        [a, y, e],
        [a, y, back + 0.5],
        [a + 0.02, y, z + 0.1],
        [a + 0.1, y, z + 0.02],
        [a + 0.3, y, z],
        [mid - 1, y, z],
        [mid, y, z],
        [mid + 1, y, z],
        [b - 0.3, y, z],
        [b - 0.1, y, z + 0.02],
        [b - 0.02, y, z + 0.1],
        [b, y, back + 0.5],
        [b, y, e],
        [b, y - 0.02, e + 0.1],
        [b, y - 0.12, e + 0.09],
      ],
      110,
      12,
    );
    for (const x of [a, b]) ball(gold, x, y - 0.13, e + 0.09, 0.055, 0.055, 12);
    for (const x of [mid - 1.72, mid - 0.6, mid + 0.6, mid + 1.72]) {
      turn(
        x,
        y,
        z,
        [
          [-0.05, 0.05, brass],
          [-0.045, 0.058, gold],
          [0.0, 0.056, brass],
          [0.045, 0.058, gold],
          [0.05, 0.04, brass],
        ],
        14,
      );
      tube(
        brass,
        0.022,
        [
          [x, y - 0.04, z],
          [x, y - 0.13, z - 0.02],
          [x, y - 0.16, back],
        ],
        8,
        8,
      );
      at(
        x,
        y - 0.16,
        back,
        () =>
          turn(
            0,
            0,
            0,
            [
              [0, 0.07, bronze],
              [0.02, 0.065, gold],
              [0.03, 0.03, brass],
            ],
            14,
          ),
        0,
        half,
      );
    }
  });
  finish("Brass handrail");

  // --- Corner columns, cornice and dial.
  satin(() => {
    still = true;
    for (const x of [west - 0.1, east + 0.1])
      turn(
        x,
        0,
        back - 0.02,
        [
          [0, 0.24, night],
          [0.15, 0.24, night],
          [0.17, 0.22, brass],
          [0.22, 0.215, gold],
          [0.25, 0.17, walnut],
          [0.3, 0.165, cherry],
          [1.3, 0.165, russet],
          [2.18, 0.15, cherry],
          [2.22, 0.17, brass],
          [2.26, 0.18, gold],
          [2.3, 0.15, brass],
          [2.36, 0.19, mint],
          [2.46, 0.25, aqua],
          [2.5, 0.26, gold],
          [H + 0.04, 0.22, brass],
        ],
        48,
        (t, i) =>
          i > 4 && i < 8 ? 1 - 0.09 * abs(sin(t * 6)) : i > 10 && i < 13 ? 1 + 0.05 * cos(t * 12) : 1,
      );
    const cw = W + 0.82;
    const course = (c, y, h, z1, over = 0, r = 0.05, topc = c) =>
      block(c, mid, y, (back - 0.5 + z1) / 2, cw + over, h, z1 - back + 0.5, r, topc);
    course(brass, H - 0.02, 0.06, back + 0.08, 0.04);
    course(navy, H + 0.04, 0.26, back + 0.055, 0, 0.05);
    course(gold, H + 0.3, 0.045, back + 0.12, 0.1);
    course(cherry, H + 0.345, 0.09, back + 0.17, 0.2, 0.07);
    course(brass, H + 0.435, 0.035, back + 0.2, 0.26, 0.08);
    course(walnut, H + 0.47, 0.05, back + 0.15, 0.16, 0.09, wine);
    at(0, H + 0.05, back + 0.055, () => {
      const N = 20,
        s = cw / N;
      for (let i = 0; i < N; i++) {
        const x = mid - cw / 2 + (i + 0.5) * s;
        surf(gold, 0.004, x - 0.08, 0.03, 0.24, 1, 0.17);
      }
    });
    still = false;
  });
  finish("Columns and cornice");

  // Rising-sun floor dial, tipped toward the riders.
  at(
    mid,
    H + 0.5,
    back + 0.12,
    () =>
      gloss(() => {
        lit = 1.3;
        const R = 1.02;
        sawn(walnut, arcPts(R, 0, PI, 48), -0.16, 0, brass);
        for (let i = 0; i < 20; i++) {
          const a = (PI * i) / 20,
            m = 3;
          let l;
          for (let j = 0; j <= m; j++) {
            const t = a + ((PI / 20) * j) / m,
              f = sin((PI * j) / m),
              s = pt(
                i % 2 ? red : coral,
                0.2 * cos(t),
                0.2 * sin(t),
                0.01 + 0.02 * f,
                0,
                0,
                1,
                1.1 + 0.1 * f,
              );
            pt(
              i % 2 ? wine : red,
              (R - 0.06) * cos(t),
              (R - 0.06) * sin(t),
              0.01 + 0.045 * f,
              0,
              0,
              1,
              0.95 + 0.2 * f,
            );
            if (j) quad(l, l + 1, s + 1, s);
            l = s;
          }
        }
        satin(() =>
          mould(arcPts(R, PI, 0, 60), [
            [-0.1, 0.02, bronze, 0.8],
            [-0.08, 0.075, brass, 1],
            [-0.02, 0.11, gold, 1.08],
            [0.04, 0.09, brass, 1],
            [0.075, 0.03, gold, 0.95],
            [0.08, -0.16, brass, 0.7],
          ]),
        );
        for (let i = 0; i <= 22; i++) {
          const a = (PI * (i + 0.5)) / 23;
          ball(lamp, (R - 0.018) * cos(a), (R - 0.018) * sin(a), 0.115, 0.03, 0.03, 8);
        }
        // The five stops, reading left to right.
        for (let i = 0; i < 5; i++) {
          const a = PI * (0.9 - 0.2 * i);
          button(i + 1, 0.705 * cos(a), 0.705 * sin(a) + 0.012, 0.055, 0.143);
        }
        for (let i = 0; i < 4; i++) {
          const a = PI * (0.8 - 0.2 * i);
          for (const r of [0.84, 0.6]) ball(gold, r * cos(a), r * sin(a), 0.07, 0.024, 0.024, 8);
        }
        // Hub: sun above a wave, with the two directions of travel.
        sawn(gold, arcPts(0.4, 0, PI, 32), 0.02, 0.075, brass);
        sawn(navy, arcPts(0.36, 0, PI, 32), 0.05, 0.082);
        for (const s of sides)
          sawn(
            s < 0 ? mint : peach,
            [
              [-0.095, -0.06],
              [0.095, -0.06],
              [0, 0.095],
            ].map(([x, y]) => [x * s * -1 * 1.05 + s * 0.145, (s < 0 ? y : -y) * 1.05 + 0.16]),
            0.08,
            0.1,
            gold,
          );
        block(brass, 0, -0.035, -0.02, 2 * R + 0.14, 0.07, 0.24, 0.03, gold);
        lit = 1;
      }),
    0,
    -0.36,
  );
  // Breakers run out along the cornice from the dial.
  for (const s of sides)
    at(mid + s * 1.12, H + 0.5, back + 0.02, () =>
      satin(() => {
        const v = volute(0.24, 0.27, 0.235, 1.35, -1, -half, 30);
        const arm = [
          ...smooth(
            [
              [1.2, 0.045],
              [0.95, 0.05],
              [0.6, 0.045],
              [0.3, 0.034],
            ],
            6,
          ),
          ...v.slice(1),
        ];
        const pts = arm.map(([x, y]) => [s * x, y]);
        for (const [c, w, z] of [
          [brass, 0.12, 0.0],
          [gold, 0.07, 0.045],
        ])
          ribbon(c, z + 0.05, pts, (t) => w * (0.3 + 0.95 * sin(PI * min(1, 0.1 + 0.75 * t))));
        tube(
          brass,
          0.05,
          pts.map(([x, y]) => [x, y, 0.03]),
          50,
          8,
          (t) => 0.35 + 0.95 * sin(PI * min(1, 0.1 + 0.75 * t)),
        );
        ball(gold, s * 0.24, 0.27, 0.05, 0.06, 0.06, 14);
      }),
    );
  // A pair of fan shells terminate the brass scrolls. Cast each flute
  // between two radial ribs, with a continuous gold edge around the lobes.
  for (const s of sides)
    at(
      mid + s * 2.29,
      H + 0.52,
      back + 0.025,
      () => {
        const shell = (u, v) => {
          const a = (u - 0.5) * 2.42,
            flute = sq(sin(7 * PI * u));
          const r = 0.048 + v * (0.48 + 0.15 * cos(a) + 0.061 * flute);
          return [r * sin(a), r * cos(a), 0.052 * sin(PI * v) + 0.049 * v * flute];
        };
        gloss(() => {
          for (let i = 0; i < 7; i++) {
            let prev;
            for (let j = 0; j <= 4; j++) {
              const t = j / 4,
                u = (i + t) / 7,
                a = (u - 0.5) * 2.42,
                slope = 0.68 * sin(tau * t);
              const row = [];
              for (let k = 0; k <= 4; k++) {
                const v = k / 4,
                  c = v < 0.5 ? mix(navy, teal, v * 2) : mix(teal, ice, 2 * v - 1);
                const tilt = -0.26 * cos(PI * v);
                row.push(
                  pt(
                    c,
                    ...shell(u, v),
                    tilt * sin(a) - slope * cos(a),
                    tilt * cos(a) + slope * sin(a),
                    1,
                    0.78 + 0.45 * sin(PI * t),
                  ),
                );
                if (j && k) quad(prev[k - 1], row[k - 1], row[k], prev[k]);
              }
              prev = row;
            }
          }
          ball(cream, 0, 0.095, 0.078, 0.102, 0.098, 12);
          ball(lamp, -0.028, 0.14, 0.156, 0.023, 0.018, 6);
        });
        tube(
          gold,
          0.017,
          Array.from({ length: 29 }, (_, i) => shell(i / 28, 1)),
          28,
          5,
        );
        for (let i = 0; i <= 7; i++)
          tube(
            brass,
            i % 7 ? 0.009 : 0.017,
            Array.from({ length: 5 }, (_, j) => shell(i / 7, j / 4)),
            4,
            4,
          );
        turn(
          0,
          -0.03,
          0,
          [
            [0, 0.145, bronze],
            [0.04, 0.16, brass],
            [0.075, 0.14, gold],
            [0.09, 0.09, brass],
          ],
          16,
        );
      },
      0,
      -0.43,
    );
  finish("Rising-sun floor dial");

  // --- The attendant's car switch, on a bracket above the west side.
  at(
    west - 0.2,
    0.7,
    front - 0.62,
    () =>
      satin(() => {
        turn(
          0,
          0,
          0,
          [
            [-0.05, 0.13, walnut],
            [0, 0.1, brass],
            [0.05, 0.17, gold],
            [0.08, 0.2, brass],
          ],
          20,
        );
        at(
          0,
          0.16,
          0,
          () => {
            block(walnut, 0, -0.1, 0, 0.68, 0.12, 0.68, 0.1);
            block(cherry, 0, 0.01, 0, 0.64, 0.07, 0.64, 0.09, russet);
            block(brass, 0, 0.075, 0, 0.56, 0.022, 0.56, 0.07, gold);
            at(
              0,
              0.098,
              0,
              () =>
                gloss(() => {
                  // Lying face up; x runs along the face, y away from the attendant.
                  for (let i = 0; i < 5; i++)
                    button(i + 1, -0.18 + 0.09 * i, 0.19 - 0.05 * abs(i - 2) ** 1.4 * 0.75, 0, 0.04);
                }),
              0,
              -half,
            );
            // Quadrant and crank.
            turn(
              0,
              0.09,
              0.11,
              [
                [0, 0.17, bronze],
                [0.03, 0.165, brass],
                [0.05, 0.15, night],
                [0.055, 0.1, brass],
                [0.09, 0.085, gold],
                [0.11, 0.03, brass],
              ],
              28,
            );
            for (let i = 0; i < 7; i++) {
              const a = -0.5 * PI + PI * (i / 6 - 0.5) * 1.4;
              ball(i === 3 ? red : milk, 0.13 * cos(a), 0.147, 0.11 + 0.13 * sin(a), 0.014, 0.01, 6);
            }
            tube(
              gold,
              0.02,
              [
                [0, 0.17, 0.11],
                [0.07, 0.19, 0.14],
                [0.15, 0.19, 0.18],
              ],
              6,
              8,
            );
            turn(
              0.16,
              0.16,
              0.185,
              [
                [0, 0.02, brass],
                [0.02, 0.035, walnut],
                [0.09, 0.05, cherry, 1.15],
                [0.13, 0.035, russet, 1.2],
                [0.145, 0.004, russet, 1.2],
              ],
              14,
            );
          },
          0.0,
          0.5,
        );
      }),
    0.32,
  );
  finish("Attendant’s car switch");

  // --- Store directory on the opposite ledge: a small brass lectern.
  at(east + 0.26, 0.7, front - 1.05, () =>
    satin(() => {
      turn(
        0,
        0,
        0,
        [
          [-0.06, 0.14, walnut],
          [0, 0.11, brass],
          [0.06, 0.17, gold],
          [0.1, 0.12, brass],
        ],
        20,
      );
      at(
        0.04,
        0.36,
        -0.02,
        () => {
          const w = 0.74,
            h = 1.06;
          tablet(walnut, 0, 0, -0.06, w + 0.1, h + 0.1, 0.07, 0.1);
          tablet(brass, 0, 0, 0.0, w + 0.03, h + 0.03, 0.025, 0.08, gold);
          tablet(navy, 0, 0, 0.018, w - 0.04, h - 0.04, 0.016, 0.06);
          const cs = [teal, red, honey, cobalt, 0x9b5ac0];
          for (let i = 0; i < 5; i++)
            at(0, -0.4 + 0.2 * i, 0.035, () => {
              tablet(cs[i], 0, 0, 0, w - 0.1, 0.172, 0.012, 0.03);
              dot(milk, -0.23, 0, 0.014, 0.07, 20);
              numeral(i + 1, -0.23, 0, 0.016, 0.115, night, 0.15);
              at(0.11, 0, 0.015, () =>
                [
                  () => {
                    dot(milk, -0.08, 0, 0, 0.058);
                    ribbon(
                      teal,
                      0.002,
                      [
                        [-0.08, 0.012],
                        [-0.08, -0.034],
                      ],
                      0.02,
                    );
                    dot(teal, -0.08, 0.032, 0.002, 0.012, 10);
                    ribbon(
                      milk,
                      0,
                      [
                        [0.03, 0.03],
                        [0.2, 0.03],
                      ],
                      0.026,
                    );
                    ribbon(
                      milk,
                      0,
                      [
                        [0.03, -0.025],
                        [0.15, -0.025],
                      ],
                      0.026,
                    );
                  }, // information
                  () => {
                    dot(milk, -0.07, 0, 0, 0.064);
                    plate(cream, 0, [
                      [0.07, -0.06],
                      [0.17, -0.06],
                      [0.17, 0.02],
                      [0.14, 0.045],
                      [0.14, 0.065],
                      [0.1, 0.065],
                      [0.1, 0.045],
                      [0.07, 0.02],
                    ]);
                    ribbon(
                      aqua,
                      0.002,
                      [
                        [0.07, -0.022],
                        [0.17, -0.022],
                      ],
                      0.045,
                    );
                  },
                  () => {
                    for (const [x, c] of [
                      [-0.08, milk],
                      [0.03, wine],
                      [0.14, milk],
                    ]) {
                      plate(
                        c,
                        0,
                        [
                          [-0.034, -0.06],
                          [0.034, -0.06],
                          [0.034, 0.025],
                          [-0.034, 0.025],
                        ].map(([a, b]) => [a + x, b]),
                      );
                      plate(
                        gold,
                        0.001,
                        [
                          [-0.026, 0.03],
                          [0.026, 0.03],
                          [0.026, 0.06],
                          [-0.026, 0.06],
                        ].map(([a, b]) => [a + x, b]),
                      );
                    }
                  }, // vitamins
                  () => {
                    for (const [x, c] of [
                      [-0.07, ice],
                      [0.1, peach],
                    ]) {
                      dot(c, x, 0, 0, 0.066, 22);
                      arc(milk, 0.002, 0.035, 0.045, 0.4, 1.4, 8, 1.1, x);
                      dot(cobalt, x, 0, 0.003, 0.018, 12);
                    }
                  }, // discs
                  () => {
                    dot(peach, -0.02, -0.004, 0.0, 0.058);
                    for (const s of sides) {
                      dot(peach, -0.02 + s * 0.045, 0.046, 0, 0.024, 12);
                      dot(night, -0.02 + s * 0.02, 0.006, 0.002, 0.007, 8);
                    }
                    dot(cream, -0.02, -0.02, 0.001, 0.022, 12);
                    dot(milk, 0.14, -0.012, 0, 0.045);
                    plate(gold, 0.001, [
                      [0.1, 0.03],
                      [0.18, 0.03],
                      [0.165, 0.06],
                      [0.14, 0.042],
                      [0.115, 0.06],
                    ]);
                  }, // dolls
                ][i](),
              );
            });
          for (const s of sides)
            for (const t of sides) ball(gold, s * (w / 2 - 0.0), t * (h / 2 - 0.0), 0.03, 0.022, 0.022, 8);
          // Wave crest finial.
          at(0, h / 2 + 0.04, -0.02, () => {
            for (const s of sides) {
              const v = volute(0.13, 0.1, 0.09, 1.2, 1, -half, 20);
              tube(brass, 0.02, [...v.map(([x, y]) => [s * x, y, 0.02])], 24, 6, (t) => 1.3 - 0.7 * t);
            }
            ball(coral, 0, 0.07, 0.03, 0.06, 0.06, 14);
          });
        },
        -0.1,
        -1.16,
      );
    }),
  );
  finish("Store directory");
}
