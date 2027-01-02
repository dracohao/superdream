// Ever Grande • the second procession bridge. Violet scale tile, carved
// bone and marigold offerings carry Phoebe's twilight as far as the door
// where Glacia's cold first shows. Rows 3 and 4 are the whole upper ledge.
export const name = "Ever Grande City Hall 2";
export const indoor = true;
export const actors = {};

export default function marigoldHall({ T, root, map, random }) {
  const { PI, sin, cos, abs, min, max, hypot, floor, sqrt, exp, sign, round } = Math;
  const tau = 2 * PI,
    half = PI / 2,
    sides = [-1, 1];
  const range = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  const rand = (a, b) => a + (b - a) * random();
  const pick = (a) => a[floor(random() * a.length)];
  const sat = (t) => min(1, max(0, t));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (t, a = 0, b = 1) => {
    t = sat((t - a) / (b - a));
    return t * t * (3 - 2 * t);
  };

  const ink = 0x17102f,
    night = 0x241746,
    plum = 0x3b2173,
    violet = 0x5a35b0,
    iris = 0x7b55dc;
  const lilac = 0xb497fb,
    orchid = 0xd9b8ff,
    wine = 0x5a1f5c;
  const ivory = 0xfff3d8,
    bone = 0xf0dcb8,
    tallow = 0xd2ae88,
    marrow = 0x91687a;
  const umber = 0x6a3026,
    bronze = 0x9c5524,
    brass = 0xdc9a35,
    gold = 0xffc751,
    straw = 0xffe49a;
  const ember = 0xd8430f,
    marigold = 0xff7d0a,
    saffron = 0xffa817,
    pollen = 0xffcf3f;
  const jade = 0x2c8a72,
    leaf = 0x3f9a55,
    sage = 0x86c069,
    ice = 0x8fe9ff;
  const paints = new Map();
  function paint(c) {
    if (c.isColor) return c;
    if (!paints.has(c)) paints.set(c, new T.Color(c));
    return paints.get(c);
  }
  const mix = (a, b, t) => paint(a).clone().lerp(paint(b), sat(t));
  const lit = (c, k) => paint(c).clone().multiplyScalar(k);
  const flame = lit(0xffdf8c, 1.25),
    wick = lit(0xff8a1c, 1.05);

  // One vertex pool per object. finish() resolves normals over the whole
  // surface before it cuts the triangles into the compiler's culling cells.
  let xyz = [],
    rgb = [],
    tris = [],
    frame = new T.Matrix4();
  const p3 = new T.Vector3(),
    q3 = new T.Vector3(),
    r3 = new T.Vector3(),
    h3 = new T.Vector3();
  function local(x, y, z, draw, { yaw = 0, pitch = 0, roll = 0, scale = 1 } = {}) {
    const parent = frame;
    frame = new T.Matrix4().makeRotationFromEuler(new T.Euler(pitch, yaw, roll, "YXZ"));
    frame
      .scale(new T.Vector3(scale, scale, scale))
      .setPosition(x, y, z)
      .premultiply(parent);
    draw();
    frame = parent;
  }
  // Draw on a south-facing wall with the flat tools. Local -z is up.
  const wall = (x, y, z, draw, roll = 0, scale = 1) =>
    local(x, y, z, () => local(0, 0, 0, draw, { yaw: roll }), { pitch: half, scale });
  function v(x, y, z, c, k = 1) {
    p3.set(x, y, z).applyMatrix4(frame);
    const a = paint(c);
    rgb.push(a.r * k, a.g * k, a.b * k);
    return xyz.push(p3.x, p3.y, p3.z) / 3 - 1;
  }
  function facing(a, b, c, hint) {
    p3.fromArray(xyz, 3 * a);
    q3.fromArray(xyz, 3 * b).sub(p3);
    r3.fromArray(xyz, 3 * c).sub(p3);
    return q3.cross(r3).dot(h3.set(...hint).transformDirection(frame)) >= 0;
  }
  function face(c, ps, hint = [0, 1, 0]) {
    const s = xyz.length / 3;
    for (const [x, y, z, d = c] of ps) v(x, y, z, d);
    const front = facing(s, s + 1, s + 2, hint);
    for (let i = 2; i < ps.length; i++)
      front ? tris.push(s, s + i - 1, s + i) : tris.push(s, s + i, s + i - 1);
  }
  function fan(center, ring, c, edge, hint = [0, 1, 0]) {
    const s = v(center[0], center[1], center[2], c);
    for (const [x, y, z, d = edge] of ring) v(x, y, z, d);
    const front = facing(s, s + 1, s + 2, hint);
    for (let i = 0; i < ring.length; i++) {
      const a = s + 1 + i,
        b = s + 1 + ((i + 1) % ring.length);
      front ? tris.push(s, a, b) : tris.push(s, b, a);
    }
  }
  // f(u,v) returns x,y,z,color. The hint may vary across the surface.
  function grid(nu, nv, f, hint = [0, 1, 0]) {
    const s = xyz.length / 3;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) v(...f(i / nu, j / nv));
    const m = s + floor(nv / 2) * (nu + 1) + floor(nu / 2);
    const front = facing(m, m + 1, m + nu + 1, hint);
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        const a = s + j * (nu + 1) + i,
          b = a + 1,
          c = a + nu + 1,
          d = c + 1;
        front ? tris.push(a, b, d, a, d, c) : tris.push(a, d, b, a, c, d);
      }
  }
  // Turned profiles, foot to crown. A sharp change in slope gets its own
  // ring, so a gold fillet keeps a crisp edge beside a soft cushion.
  function lathe(x, z, rows, n = 12, { shape, phase = 0, cap = true, sx = 1, sz = 1 } = {}) {
    const ring = ([y, r, c, k]) => {
      const s = xyz.length / 3;
      for (let i = 0; i < n; i++) {
        const a = phase + (tau * i) / n,
          w = shape ? shape(a, y, r) : 1;
        const q = typeof w === "number" ? w : w[0];
        v(
          x + sx * r * q * cos(a),
          y,
          z + sz * r * q * sin(a),
          typeof w === "number" ? c : mix(c, w[2], w[1]),
          k,
        );
      }
      return s;
    };
    let last = ring(rows[0]);
    for (let j = 1; j < rows.length; j++) {
      if (j > 1) {
        const [a, b, d] = [rows[j - 2], rows[j - 1], rows[j]];
        const u = [b[1] - a[1], b[0] - a[0]],
          w = [d[1] - b[1], d[0] - b[0]];
        if (u[0] * w[0] + u[1] * w[1] < 0.62 * hypot(...u) * hypot(...w)) last = ring(b);
      }
      const s = ring(rows[j]);
      for (let i = 0; i < n; i++) {
        const k = (i + 1) % n;
        tris.push(last + i, s + i, s + k, last + i, s + k, last + k);
      }
      last = s;
    }
    const [y, r, c, k] = rows.at(-1);
    if (cap && r > 0.002) {
      const s = ring(rows.at(-1)),
        m = v(x, y, z, c, k);
      for (let i = 0; i < n; i++) tris.push(s + i, m, s + ((i + 1) % n));
    }
  }
  // Swept ribs, rails, stems and tendrils. Rows are x,y,z,radius,color.
  function wire(path, n = 6, flat = 1) {
    const pts = path.map((p) => new T.Vector3(p[0], p[1], p[2]));
    let u;
    const first = xyz.length / 3;
    path.forEach(([x, y, z, r, c], i) => {
      const t = pts[min(i + 1, pts.length - 1)]
        .clone()
        .sub(pts[max(0, i - 1)])
        .normalize();
      if (!u) u = abs(t.y) > 0.9 ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 1, 0);
      const w = u.clone().cross(t).normalize();
      u = t.clone().cross(w);
      const s = xyz.length / 3;
      for (let j = 0; j < n; j++) {
        const a = (tau * j) / n,
          l = r * cos(a),
          m = r * sin(a) * flat;
        v(x + u.x * l + w.x * m, y + u.y * l + w.y * m, z + u.z * l + w.z * m, c);
      }
      if (i)
        for (let j = 0; j < n; j++) {
          const k = (j + 1) % n;
          tris.push(s - n + j, s + j, s + k, s - n + j, s + k, s - n + k);
        }
    });
    const last = xyz.length / 3 - n;
    for (let j = 2; j < n; j++) tris.push(first, first + j - 1, first + j, last, last + j, last + j - 1);
  }
  // Box with a lit chamfer. y is the top.
  function slab(x, y, z, w, h, d, c, { bevel = 0.025, top = c, yaw = 0, foot = 0.45 } = {}) {
    local(
      x,
      y,
      z,
      () => {
        const a = w / 2,
          b = d / 2,
          e = min(bevel, h * 0.45, a * 0.6, b * 0.6);
        const ring = (i, y) => [
          [-a + i, y, -b + i],
          [-a + i, y, b - i],
          [a - i, y, b - i],
          [a - i, y, -b + i],
        ];
        const t = ring(e, 0),
          m = ring(0, -e),
          f = ring(0, -h),
          rim = mix(c, ivory, 0.36);
        face(top, t);
        const out = [
          [-1, 0, 0],
          [0, 0, 1],
          [1, 0, 0],
          [0, 0, -1],
        ];
        for (let i = 0; i < 4; i++) {
          const j = (i + 1) % 4,
            o = out[i];
          face(rim, [m[i], m[j], t[j], t[i]], [o[0], 1, o[2]]);
          const low = lit(c, foot);
          face(c, [[...f[i], low], [...f[j], low], m[j], m[i]], o);
        }
      },
      { yaw },
    );
  }
  // Self-lit surfaces face away from the field sun. Dividing out its cool
  // fill leaves exactly the pigment authored here, with no cast shadow.
  function glowing(label) {
    for (let i = 0; i < rgb.length; i += 3) {
      rgb[i] = max(0, rgb[i] / 0.511 - 0.02);
      rgb[i + 1] = max(0, rgb[i + 1] / 0.526 - 0.024);
      rgb[i + 2] = max(0, rgb[i + 2] / 0.632 - 0.05);
    }
    finish(label, 5, [-1, 0, 0]);
  }
  function finish(label, kind = 0, normal) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
    g.setIndex(tris);
    g.computeVertexNormals();
    const nrm = g.attributes.normal.array,
      cells = new Map();
    if (normal) for (let i = 0; i < nrm.length; i++) nrm[i] = normal[i % 3];
    for (let i = 0; i < tris.length; i += 3) {
      let x = 0,
        z = 0;
      for (let j = 0; j < 3; j++) {
        x += xyz[3 * tris[i + j]] / 3;
        z += xyz[3 * tris[i + j] + 2] / 3;
      }
      const key = floor((x + 0.5) / 5) + "," + floor((z + 0.5) / 5);
      if (!cells.has(key)) cells.set(key, { p: [], n: [], c: [], i: [], m: new Map() });
      const b = cells.get(key);
      for (let j = 0; j < 3; j++) {
        const a = tris[i + j];
        if (!b.m.has(a)) {
          b.m.set(a, b.p.length / 3);
          for (let k = 0; k < 3; k++) {
            b.p.push(xyz[3 * a + k]);
            b.n.push(nrm[3 * a + k]);
            b.c.push(rgb[3 * a + k]);
          }
        }
        b.i.push(b.m.get(a));
      }
    }
    for (const b of cells.values()) {
      const m = new T.BufferGeometry();
      m.setAttribute("position", new T.Float32BufferAttribute(b.p, 3));
      m.setAttribute("normal", new T.Float32BufferAttribute(b.n, 3));
      m.setAttribute("color", new T.Float32BufferAttribute(b.c, 3));
      m.setIndex(b.i);
      const mesh = new T.Mesh(m, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }));
      mesh.name = label;
      if (kind) mesh.userData.fieldMaterial = kind;
      root.add(mesh);
    }
    xyz = [];
    rgb = [];
    tris = [];
  }

  // Flat inlay tools, y up.
  function lozenge(x, y, z, l, w, c, a = 0, d = c) {
    const u = cos(a),
      s = sin(a);
    face(c, [
      [x + u * l, y, z + s * l, d],
      [x - s * w, y, z + u * w],
      [x - u * l, y, z - s * l, d],
      [x + s * w, y, z - u * w],
    ]);
  }
  function arc(x, y, z, r, w, c, d = c, a = 0, b = tau, n = 40) {
    grid(n, 1, (u, t) => {
      const q = lerp(a, b, u),
        k = r + (t - 0.5) * w;
      return [x + k * cos(q), y, z + k * sin(q), t ? d : c];
    });
  }
  const disc = (x, y, z, r, c, d = c, n = 32) =>
    fan(
      [x, y, z],
      range(n, (i) => [x + r * cos((i * tau) / n), y, z + r * sin((i * tau) / n)]),
      c,
      d,
    );
  function petal(x, y, z, a, r, R, w, c, tip, lift = 0) {
    const u = cos(a),
      s = sin(a),
      at = (l, m, h, d) => [x + u * l - s * m, y + h, z + s * l + u * m, d];
    const k = R - r;
    fan(
      at(r + k * 0.52, 0, lift * 0.8),
      [
        at(r, 0, 0, c),
        at(r + k * 0.33, w * 0.72, lift * 0.42, c),
        at(r + k * 0.7, w, lift * 0.8, tip),
        at(r + k * 0.94, w * 0.42, lift, tip),
        at(r + k * 0.9, 0, lift, tip),
        at(r + k * 0.94, -w * 0.42, lift, tip),
        at(r + k * 0.7, -w, lift * 0.8, tip),
        at(r + k * 0.33, -w * 0.72, lift * 0.42, c),
      ],
      mix(c, tip, 0.35),
      tip,
    );
  }
  function rosette(x, y, z, r, step = 0.003, phase = 0) {
    for (const [k, R, n, c, tip] of [
      [0.52, 1, 16, ember, marigold],
      [0.3, 0.77, 13, marigold, saffron],
      [0.1, 0.52, 9, saffron, pollen],
    ]) {
      for (let i = 0; i < n; i++)
        petal(x, y, z, phase + (i * tau) / n + k, k * r, R * r, (r * 1.9) / n, c, tip);
      y += step;
    }
    disc(x, y, z, r * 0.17, gold, ember, 9);
  }

  // A marigold in the round. Three tiers of notched ruffles, with cupped
  // shade between each. Small ones for the strings lose the lower tier.
  function marigoldHead(x, y, z, r, tiers = 3, drift = 0) {
    const phase = rand(0, tau),
      warm = rand(0, 1);
    const deep = mix(ember, marigold, warm * 0.45),
      mid = mix(marigold, saffron, warm * 0.8),
      tip = mix(mix(saffron, pollen, warm), drift > 0 ? ivory : ember, abs(drift));
    const n = tiers > 2 ? 11 : 8;
    for (let k = 0; k < tiers; k++) {
      const f = 1 - k * (tiers > 2 ? 0.29 : 0.42),
        h = y + r * (k * 0.27);
      const s = v(x, h + r * 0.05, z, k === tiers - 1 ? tip : deep, k === tiers - 1 ? 1.05 : 0.55);
      for (let i = 0; i < n * 2; i++) {
        const a = phase + k * 0.4 + (i * PI) / n,
          q = r * f * (i % 2 ? 1 : 0.8);
        v(x + q * cos(a), h + r * (i % 2 ? 0.15 : 0.23), z + q * sin(a), i % 2 ? tip : mid);
      }
      const o = xyz.length / 3;
      for (let i = 0; i < n * 2; i++) {
        const a = phase + k * 0.4 + (i * PI) / n,
          q = r * f * (i % 2 ? 0.9 : 0.7);
        v(x + q * cos(a), h - r * 0.07, z + q * sin(a), deep, 0.62);
      }
      for (let i = 0; i < n * 2; i++) {
        const j = (i + 1) % (n * 2);
        tris.push(s, s + 1 + j, s + 1 + i, o + i, s + 1 + i, s + 1 + j, o + i, s + 1 + j, o + j);
      }
    }
    lathe(
      x,
      z,
      [
        [y + r * (tiers - 1) * 0.27 + r * 0.06, r * 0.25, saffron],
        [y + r * (tiers - 1) * 0.27 + r * 0.27, r * 0.17, pollen],
        [y + r * (tiers - 1) * 0.27 + r * 0.31, 0, straw],
      ],
      7,
    );
  }
  function garland(a, b, drop, count, r = 0.085) {
    const at = (t) => [
      lerp(a[0], b[0], t),
      lerp(a[1], b[1], t) - drop * 4 * t * (1 - t),
      lerp(a[2], b[2], t),
    ];
    wire(
      range(count + 1, (i) => [...at(i / count), 0.018, leaf]),
      4,
    );
    for (let i = 0; i <= count; i++) {
      const [x, y, z] = at(i / count),
        k = r * rand(0.88, 1.14);
      if (i % 5 === 2) marigoldHead(x, y - 0.02, z, k * 0.94, 2);
      else marigoldHead(x, y - 0.02, z, k, 2);
      if (i % 3 === 0)
        for (const s of sides) {
          face(
            leaf,
            [
              [x, y, z],
              [x + s * 0.03, y - 0.04, z + 0.075, sage],
              [x + s * 0.11, y - 0.1, z + 0.07],
              [x + s * 0.08, y - 0.05, z],
            ],
            [0, 0.4, 1],
          );
        }
    }
  }
  function strand(x, y, z, n, r = 0.07) {
    for (let i = 0; i < n; i++)
      marigoldHead(x + rand(-0.01, 0.01), y - i * r * 1.35, z, r * (1 - 0.045 * i), 2);
    lathe(
      x,
      z,
      [
        [y - n * r * 1.35 - 0.12, 0, gold],
        [y - n * r * 1.35 - 0.05, 0.03, brass],
        [y - n * r * 1.35 + 0.03, 0.008, straw],
      ],
      6,
    );
  }
  const glows = [],
    glow = (x, y, z, r) => glows.push([x, y, z, r]);
  function candle(x, y, z, h, r = 0.045) {
    lathe(
      x,
      z,
      [
        [y, r * 1.12, tallow],
        [y + h * 0.2, r * 1.02, bone],
        [y + h * 0.93, r, ivory],
        [y + h, r * 0.8, straw],
        [y + h - 0.012, r * 0.3, umber],
      ],
      8,
    );
    glow(x, y + h, z, r);
  }
  function flames() {
    for (const [x, y, z, r] of glows)
      lathe(
        x,
        z,
        [
          [y - 0.004, r * 0.22, wick],
          [y + r * 0.72, r * 0.62, flame],
          [y + r * 1.5, r * 0.4, flame],
          [y + r * 2.8, 0, wick],
        ],
        7,
      );
    glowing("Candle flames");
  }

  // Sculpted bone. A rib swells at both knuckles, thins between them, and
  // takes a violet stain wherever two pieces meet.
  function rib(points, r, joints = [0, 1], n = 7, count = 12) {
    const curve = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
    wire(
      range(count + 1, (i) => {
        const t = i / count,
          p = curve.getPoint(t);
        let bulge = 0,
          seam = 0;
        for (const j of joints) {
          bulge = max(bulge, exp(-((((t - j) * count) / 1.35) ** 2)));
          seam = max(seam, exp(-((((t - j) * count) / 0.7) ** 2)));
        }
        return [
          p.x,
          p.y,
          p.z,
          r * (0.62 + 0.72 * bulge),
          mix(mix(ivory, bone, 0.5 + 0.4 * sin(t * 7)), marrow, 0.42 * seam),
        ];
      }),
      n,
    );
  }
  // Every light on the procession is held the same way: six carved
  // fingers, two knuckles each, closing over a globe of marigold glass.
  const orbs = [];
  function clasp(x, y, z, k, fingers = 6, turn = 0) {
    local(
      x,
      y,
      z,
      () => {
        lathe(
          0,
          0,
          [
            [0, 0.23, bronze],
            [0.035, 0.29, gold],
            [0.075, 0.27, brass],
            [0.09, 0.2, umber],
            [0.15, 0.18, plum],
            [0.19, 0.22, gold],
            [0.215, 0.17, bronze],
          ],
          14,
        );
        for (let i = 0; i < fingers; i++)
          local(
            0,
            0,
            0,
            () => {
              rib(
                [
                  [0.17, 0.12, 0],
                  [0.33, 0.24, 0],
                  [0.395, 0.47, 0],
                  [0.32, 0.7, 0],
                  [0.14, 0.83, 0],
                ],
                0.052,
                [0, 0.36, 0.7],
                k > 1 ? 9 : 6,
                k > 1 ? 16 : 10,
              );
              lathe(
                0.135,
                0,
                [
                  [0.8, 0.036, tallow],
                  [0.85, 0.03, bone],
                  [0.9, 0, ivory],
                ],
                6,
              );
            },
            { yaw: turn + (i * tau) / fingers },
          );
        // A finer brass wire crosses behind the gaps between the fingers.
        for (let i = 0; i < fingers; i++) {
          const a = -turn - ((i + 0.5) * tau) / fingers;
          petal(0, 0.17, 0, a, 0.16, 0.37, 0.07, bronze, saffron, 0.1);
        }
      },
      { scale: k },
    );
    const o = new T.Vector3(x, y + 0.475 * k, z).applyMatrix4(frame);
    orbs.push([o.x, o.y, o.z, 0.245 * k]);
  }
  function orbsLit() {
    for (const [x, y, z, r] of orbs)
      grid(
        22,
        14,
        (u, t) => {
          const a = tau * u,
            b = PI * t - half,
            n = [cos(b) * cos(a), sin(b), cos(b) * sin(a)];
          // A bright heart toward the lens, amber at the turning edge.
          const q = sat(n[1] * 0.8 + n[2] * 0.6),
            vein = 0.5 + 0.5 * cos(a * 8 + 5 * b);
          let c = mix(0xd8480a, 0xff9a1f, smooth(q, -0.25, 0.45));
          c = mix(c, lit(0xffe48c, 1.2), smooth(q + 0.06 * vein, 0.5, 1.02));
          return [x + r * n[0], y + r * n[1], z + r * n[2], lit(c, 0.9 + 0.1 * vein)];
        },
        [-1, 0, 0],
      );
    glowing("Marigold glass");
  }
  function fluted(x, z, y, h, r, { flutes = 14, taper = 0.86, c = bone } = {}) {
    const n = flutes * 4;
    const shape = (a) => {
      const t = ((a * flutes) / tau) % 1,
        q = sin(PI * t);
      return [1 - 0.125 * q ** 0.8, 0.56 * q, marrow];
    };
    const R = (t) => r * lerp(1, taper, t) * (1 + 0.05 * sin(PI * t));
    lathe(
      x,
      z,
      range(6, (i) => [
        y + (h * i) / 5,
        R(i / 5),
        mix(mix(c, tallow, 0.45), ivory, (i / 5) * 0.9),
        0.8 + (0.24 * i) / 5,
      ]),
      n,
      { shape, cap: false },
    );
  }
  function column(x, z, top, k = 1, foot = -1.42) {
    lathe(
      x,
      z,
      [
        [foot, 0.6 * k, ink],
        [-0.98, 0.6 * k, plum],
        [-0.94, 0.65 * k, brass],
        [-0.88, 0.65 * k, gold],
        [-0.85, 0.56 * k, bronze],
        [-0.62, 0.53 * k, violet],
        [-0.36, 0.45 * k, iris],
        [-0.32, 0.49 * k, brass],
        [-0.26, 0.49 * k, gold],
        [-0.23, 0.42 * k, umber],
      ],
      24,
    );
    // Bone petals fold up over the glazed drum.
    for (let i = 0; i < 12; i++)
      local(
        x,
        -0.9,
        z,
        () => {
          grid(
            4,
            5,
            (u, t) => {
              const a = (u - 0.5) * 2,
                w = 0.135 * k * sin(PI * (0.2 + 0.8 * t) ** 0.8) * (1 - 0.1 * t),
                l = 0.57 * k - 0.09 * k * t + 0.03 * sin(PI * t) - 0.05 * k * a * a;
              return [a * w, 0.02 + 0.44 * t, l, mix(tallow, ivory, t * 0.8 + 0.2 * (1 - abs(a)))];
            },
            [0, 0.2, 1],
          );
        },
        { yaw: (i * tau) / 12 },
      );
    fluted(x, z, -0.23, top + 0.23, 0.355 * k);
    lathe(
      x,
      z,
      [
        [top * 0.5 - 0.07, 0.36 * k, umber],
        [top * 0.5 - 0.04, 0.4 * k, brass],
        [top * 0.5 + 0.01, 0.4 * k, gold],
        [top * 0.5 + 0.04, 0.35 * k, bronze],
      ],
      24,
      { cap: false },
    );
    for (let i = 0; i < 8; i++) {
      const a = (i * tau) / 8 + PI / 8;
      local(
        x + 0.385 * k * cos(a),
        top * 0.5 - 0.012,
        z + 0.385 * k * sin(a),
        () => wall(0, 0, 0.02, () => lozenge(0, 0, 0, 0.055, 0.038, violet, half, iris)),
        { yaw: half - a },
      );
    }
    lathe(
      x,
      z,
      [
        [top - 0.09, 0.31 * k, umber],
        [top - 0.05, 0.36 * k, gold],
        [top, 0.35 * k, brass],
        [top + 0.03, 0.31 * k, plum],
        [top + 0.17, 0.42 * k, violet],
        [top + 0.2, 0.47 * k, gold],
        [top + 0.26, 0.47 * k, straw],
        [top + 0.28, 0.4 * k, bronze],
      ],
      24,
    );
    for (let i = 0; i < 14; i++) {
      const a = (i * tau) / 14;
      petalUp(x, top + 0.02, z, a, 0.32 * k, 0.47 * k, 0.2, 0.075 * k);
    }
    clasp(x, top + 0.27, z, 1.12 * k, 6, 0.26);
  }
  function petalUp(x, y, z, a, r, R, h, w) {
    local(
      x,
      y,
      z,
      () =>
        grid(
          2,
          4,
          (u, t) => {
            const m = (u - 0.5) * 2 * w * (1 - 0.75 * t * t);
            return [m, h * t, lerp(r, R, t * t) + 0.02 * (1 - abs(u - 0.5) * 2), mix(tallow, ivory, t)];
          },
          [0, 0.2, 1],
        ),
      { yaw: half - a },
    );
  }

  // Layout from the cartridge. The long solid runs are open water, the
  // solid lanes at 3 and 7 are the painted rails.
  const door = map.warps.find((w) => w.to === "16.2"),
    exits = map.warps.filter((w) => w.to === "16.1");
  const mid = door.x,
    west = min(...exits.map((e) => e.x)) - 0.5,
    east = max(...exits.map((e) => e.x)) + 0.5;
  const south = exits[0].z + 0.5,
    front = door.z + 0.5;
  let lip = door.z + 1;
  while (!map.solid(0, lip)) lip++;
  lip -= 0.5;
  const left = -0.5,
    right = map.width - 0.5,
    pool = -1.3;
  const lampRows = [6.45, 9.2, 11.95],
    columnX = 3.05;
  function warmth(x, z) {
    let w = 0;
    for (const q of lampRows)
      for (const s of sides) w += exp(-((x - mid - s * columnX) ** 2 + (z - q) ** 2) / 1.9);
    w += exp(-((x - mid) ** 2 + (z - front) ** 2) / 2.2) * 0.15;
    return sat(w);
  }
  const chill = (x, z) => exp(-((x - mid) ** 2 / 1.1 + (z - front + 0.2) ** 2 / 0.8));

  function planter(a, b) {
    const x = (a + b) / 2,
      z = (front + lip) / 2;
    slab(x, 0.3, z, b - a, 1.6, lip - front + 0.1, tallow, { top: bone, bevel: 0.05, foot: 0.4 });
    slab(x, 0.31, z, b - a - 0.34, 0.1, lip - front - 0.24, 0x2a3b2c, { bevel: 0.01 });
    for (let i = 0; i < 9; i++)
      lozenge(
        lerp(a, b, (i + 0.5) / 9),
        0.306,
        lip - 0.06,
        0.13,
        0.04,
        i % 2 ? marigold : violet,
        0,
        i % 2 ? saffron : iris,
      );
    for (let j = 0; j < 6; j++)
      for (let i = 0; i < round((b - a - 0.3) / 0.31); i++) {
        const u = a + 0.33 + i * 0.31 + (j % 2) * 0.13 + rand(-0.05, 0.05),
          w = front + 0.27 + j * 0.29 + rand(-0.05, 0.05);
        if (u > b - 0.2) continue;
        const h = rand(0.42, 0.6);
        for (let k = 0; k < 4; k++) {
          const q = rand(0, tau);
          petal(u, h - 0.17, w, q, 0.02, 0.27, 0.062, jade, sage, 0.06);
        }
        // Broad drifts of cream and burnt orange across the same heads.
        const drift = 0.48 * sin(2.7 * u + sin(w * 3)) + 0.28 * cos(u - 4 * w);
        marigoldHead(u, h, w, rand(0.14, 0.185), 3, drift);
      }
  }

  // Overlapping glazed scales. Each course tucks beneath the next toward
  // the south, with a lilac lip and a dark shoulder where it is covered.
  function scales(x0, x1, z0, z1, r, { y = 0, dim = 1, tone = () => 0 } = {}) {
    face(night, [
      [x0, y - 0.012, z0],
      [x0, y - 0.012, z1],
      [x1, y - 0.012, z1],
      [x1, y - 0.012, z0],
    ]);
    const rows = Math.ceil((z1 - z0) / (r * 0.78)),
      cols = round((x1 - x0) / (2 * r)),
      w = (x1 - x0) / cols / 2;
    const pitch = (z1 - z0) / rows;
    for (let j = 0; j < rows; j++)
      for (let i = -(j % 2); i < cols; i++) {
        const u = x0 + (2 * i + 1 + (j % 2)) * w,
          a = z0 + pitch * j,
          b = random();
        if (u < x0 - 0.001 || u > x1 + 0.001) continue;
        const t = tone(u, a),
          base = b < 0.13 ? mix(iris, wine, 0.55) : mix(plum, violet, 0.25 + 0.75 * b);
        const warm = warmth(u, a);
        const inner = lit(mix(mix(base, iris, 0.18 * t), 0xff9b4e, 0.18 * warm), dim),
          shade = lit(mix(base, night, 0.42), dim);
        const edge = lit(mix(mix(iris, lilac, 0.35 + 0.4 * b), 0xffc08a, 0.3 * warm), dim);
        const p = (q, k, h) => {
          const x = min(x1, max(x0, u + w * k * cos(q))),
            z = min(z1, a + pitch * 1.17 * k * sin(q));
          return [x, y + h, z];
        };
        const n = 8;
        fan(
          [u, y + 0.004, a + pitch * 0.46],
          [
            [max(x0, u - w), y - 0.004, a, shade],
            ...range(n + 1, (i) => [...p(PI - (i * PI) / n, 0.86, 0.007), inner]),
            [min(x1, u + w), y - 0.004, a, shade],
          ],
          lit(inner, 1.1),
          inner,
        );
        grid(n, 1, (f, s) => [
          ...p(PI - f * PI, s ? 0.985 : 0.86, s ? 0.01 : 0.0074),
          s ? edge : lit(edge, 0.86),
        ]);
      }
  }

  // The upper ledge, a border of bone knuckles, and the raised scales.
  scales(left, right, front + 0.13, lip - 0.15, 0.185, { tone: (x) => 1 - abs(x - mid) / 6 });
  finish("Upper ledge • violet scales");
  for (const [z, w] of [
    [front + 0.065, 0.13],
    [lip - 0.08, 0.16],
  ]) {
    face(tallow, [
      [left, 0.006, z - w / 2],
      [left, 0.006, z + w / 2],
      [right, 0.006, z + w / 2],
      [right, 0.006, z - w / 2],
    ]);
    face(brass, [
      [left, 0.009, z - w * 0.42],
      [left, 0.009, z - w * 0.3],
      [right, 0.009, z - w * 0.3],
      [right, 0.009, z - w * 0.42],
    ]);
    for (let i = 0; i < 58; i++) {
      const x = lerp(left, right, (i + 0.5) / 58);
      if (abs(x - mid) < 0.98) continue;
      lozenge(x, 0.0105, z + w * 0.08, 0.074, w * 0.29, i % 4 ? ivory : marigold, 0, i % 4 ? bone : saffron);
    }
  }
  for (const [a, b] of [
    [left - 0.1, west],
    [east, right + 0.1],
  ])
    face(tallow, [
      [a, -0.003, lip - 0.02],
      [a, -0.003, lip + 0.14],
      [b, -0.003, lip + 0.14],
      [b, -0.003, lip - 0.02],
    ]);
  face(tallow, [
    [-4.7, -0.004, front - 0.5],
    [-4.7, -0.004, front + 0.14],
    [map.width + 3.7, -0.004, front + 0.14],
    [map.width + 3.7, -0.004, front - 0.5],
  ]);
  for (const [a, b] of [
    [left - 0.1, left + 0.02],
    [right - 0.02, right + 0.1],
  ])
    face(tallow, [
      [a, -0.006, front],
      [a, -0.006, lip],
      [b, -0.006, lip],
      [b, -0.006, front],
    ]);
  finish("Upper ledge • bone border");

  // Bridge deck beside the runner.
  const runner = 0.9,
    stop = south + 0.38;
  for (const [a, b] of [
    [west, mid - runner],
    [mid + runner, east],
  ])
    scales(a, b, lip, stop, 0.1, { tone: () => 0.4 });
  for (const s of sides)
    face(bone, [
      [mid + s * 1.5, -0.004, lip],
      [mid + s * 1.5, -0.004, stop],
      [mid + s * 1.66, -0.004, stop],
      [mid + s * 1.66, -0.004, lip],
    ]);
  finish("Bridge • violet scales");

  // The shared procession runner. 1.8 tiles of hammered brass between
  // engraved chevron borders that always point toward the next door.
  function strip(z0, z1, y = 0, dim = 1) {
    const d = (c, k = 1) => lit(c, dim * k);
    // Beaten brass in broad folded leaves. The burnish is one reflection
    // running through all of them, broken slightly at every joint.
    const leaves = max(1, round((z1 - z0) / 0.25)),
      w = (z1 - z0) / leaves,
      W = 0.62,
      sweep = 0.25;
    const shine = (x, z) => {
      const a = 0.5 + 0.5 * sin(2.35 * z + 1.5 * abs(x) + 0.5 * sin(1.3 * z)),
        b = 0.5 + 0.5 * sin(9.5 * z - 5 * abs(x) + 2 * sin(z));
      return sat(a ** 5 + 0.24 * b ** 6);
    };
    face(d(night), [
      [mid - runner - 0.04, y - 0.016, z0],
      [mid - runner - 0.04, y - 0.016, z1],
      [mid + runner + 0.04, y - 0.016, z1],
      [mid + runner + 0.04, y - 0.016, z0],
    ]);
    face(d(gold), [
      [mid - runner, y + 0.01, z0],
      [mid - runner, y + 0.01, z1],
      [mid + runner, y + 0.01, z1],
      [mid + runner, y + 0.01, z0],
    ]);
    for (let i = -1; i < leaves; i++)
      for (const s of sides) {
        const a = z0 + i * w,
          b = a + w - 0.014,
          cant = rand(-0.12, 0.12);
        const cut = (z) => min(z1, max(z0, z));
        if (cut(a + sweep) <= z0 && cut(b + sweep) <= z0) continue;
        grid(6, 4, (u, t) => {
          const x = 0.007 + (W - 0.007) * u,
            z = cut(lerp(a, b, t) + sweep * u),
            q = shine(x, z + cant);
          let c = mix(0x9a6a1a, 0xd29a2c, 0.35 + 0.65 * t);
          c = mix(c, 0xffdc6a, 0.9 * q);
          c = mix(mix(c, 0xffa53c, 0.24 * warmth(mid + x, z)), 0xb4e2ff, 0.38 * chill(mid + x, z));
          return [mid + s * x, y + 0.013, z, d(c)];
        });
      }
    for (const s of sides) {
      const q = (a, b, h, c) =>
        face(d(c), [
          [mid + s * a, y + h, z0],
          [mid + s * a, y + h, z1],
          [mid + s * b, y + h, z1],
          [mid + s * b, y + h, z0],
        ]);
      q(0.9, 0.875, 0.0165, straw);
      q(0.875, 0.62, 0.0165, night);
      q(0.625, 0.603, 0.018, gold);
      q(0.58, 0.572, 0.018, umber);
    }
    // Inlaid teeth, bone then marigold. Half-chevrons meet the outer fillet.
    const pitch = 0.25;
    for (let i = 0; i < round((z1 - z0) / pitch); i++) {
      const z = z0 + ((i + 0.5) * (z1 - z0)) / round((z1 - z0) / pitch);
      for (const s of sides) {
        const c = i % 2 ? bone : marigold,
          e = i % 2 ? ivory : pollen,
          m = 0.7475;
        for (const k of sides)
          face(d(c), [
            [mid + s * m, y + 0.0195, z - 0.088, d(e)],
            [mid + s * m, y + 0.0195, z - 0.006],
            [mid + s * m + k * 0.115, y + 0.0195, z + 0.082, d(c, 0.86)],
            [mid + s * m + k * 0.115, y + 0.0195, z],
          ]);
      }
    }
  }
  const stripFrom = front - 0.02;
  strip(stripFrom, stop);
  for (let z = lip + 1.11; z < south - 0.3; z += 2) {
    arc(mid, 0.0185, z, 0.4, 0.075, night, plum);
    arc(mid, 0.0195, z, 0.436, 0.014, gold, straw);
    arc(mid, 0.0195, z, 0.362, 0.012, gold, straw);
    for (let i = 0; i < 12; i++)
      lozenge(
        mid + 0.4 * cos((i * tau) / 12),
        0.0205,
        z + 0.4 * sin((i * tau) / 12),
        0.034,
        0.02,
        i % 3 ? bone : marigold,
        (i * tau) / 12,
      );
    rosette(mid, 0.0205, z, 0.325, 0.003, 0.2);
    for (const s of sides)
      for (const k of sides) lozenge(mid + s * 0.5, 0.0195, z + k * 0.34, 0.05, 0.03, straw, half, gold);
  }
  finish("Procession runner • brass and enamel");

  // Compass of marigold petals before the door, and two moon seals where
  // the empty arms of the ledge would otherwise trail away.
  const heart = (front + lip) / 2 + 0.03;
  disc(mid, 0.022, heart, 0.86, night, plum, 48);
  arc(mid, 0.0245, heart, 0.835, 0.05, brass, gold, 0, tau, 64);
  arc(mid, 0.0245, heart, 0.655, 0.022, bronze, gold, 0, tau, 48);
  for (let i = 0; i < 24; i++) {
    const a = (i * tau) / 24;
    lozenge(
      mid + 0.738 * cos(a),
      0.0245,
      heart + 0.738 * sin(a),
      0.062,
      0.034,
      i % 2 ? ivory : lilac,
      a,
      i % 2 ? bone : iris,
    );
  }
  rosette(mid, 0.0252, heart, 0.61, 0.0032);
  function moon(x, z, r, s) {
    disc(x, 0.0145, z, r, night, plum, 40);
    arc(x, 0.017, z, r * 0.95, r * 0.075, brass, gold, 0, tau, 48);
    for (let i = 0; i < 20; i++)
      petal(
        x,
        0.017,
        z,
        (i * tau) / 20,
        r * 0.66,
        r * 0.87,
        r * 0.075,
        i % 2 ? tallow : ember,
        i % 2 ? ivory : saffron,
      );
    // Crescent between two offset circles.
    grid(20, 3, (u, t) => {
      const a = lerp(-2.2, 2.2, u),
        k = r * 0.56;
      const inside = [x + s * (k * 0.3 + k * 0.78 * cos(a)), z + k * 0.78 * sin(a)],
        outside = [x + s * k * cos(a) * -1, z + k * sin(a)];
      const q = sin(u * PI);
      return [
        lerp(x - s * k * cos(a * 0.72), x - s * (k * cos(a * 0.72) - k * 0.5 * q), t),
        0.0185,
        z + k * sin(a * 0.72) * (1 - 0.1 * t),
        mix(ivory, tallow, t),
      ];
    });
    rosette(x + s * r * 0.2, 0.0195, z, r * 0.22);
  }
  moon(mid - 3.85, heart - 0.03, 0.66, 1);
  moon(mid + 3.85, heart - 0.03, 0.66, -1);
  for (const s of sides)
    for (const o of [2.02, 2.62]) {
      lozenge(mid + s * o, 0.0165, heart - 0.03, 0.17, 0.1, brass);
      lozenge(mid + s * o, 0.018, heart - 0.03, 0.135, 0.075, ivory, 0, bone);
      lozenge(mid + s * o, 0.0195, heart - 0.03, 0.06, 0.036, marigold);
    }
  for (const s of sides)
    (lozenge(mid + s * 5.1, 0.0165, heart - 0.03, 0.17, 0.1, brass),
      lozenge(mid + s * 5.1, 0.018, heart - 0.03, 0.135, 0.075, ivory, 0, bone));
  finish("Ledge seals");
  planter(-4.6, left - 0.06);
  planter(right + 0.06, map.width + 3.6);
  finish("Ledge ends • marigold beds");

  // Marigold lacquer rails on a rack of bone ribs, after the red cheeks of
  // the original stair. All of it stands on the two solid lanes.
  function rail(a, b, { h = 0.6, w = 0.4, every = 0.46 } = {}) {
    const dx = b[0] - a[0],
      dz = b[1] - a[1],
      len = hypot(dx, dz),
      yaw = Math.atan2(-dz, dx);
    local(
      (a[0] + b[0]) / 2,
      0,
      (a[1] + b[1]) / 2,
      () => {
        slab(0, 0.1, 0, len, 0.42, w, tallow, { top: bone, bevel: 0.04, foot: 0.34 });
        slab(0, 0.125, 0, len, 0.06, w * 0.44, plum, { bevel: 0.01 });
        const n = round(len / every);
        for (let i = 0; i < n; i++) {
          const x = -len / 2 + ((i + 0.5) * len) / n,
            r = (len / n) * 0.5;
          for (const s of sides)
            rib(
              [
                [x + s * r * 0.93, 0.09, 0],
                [x + s * r * 1.0, h * 0.42, 0],
                [x + s * r * 0.55, h * 0.78, 0],
                [x, h - 0.05, 0],
              ],
              0.034,
              [0, 1],
              6,
              7,
            );
          lathe(
            x,
            0,
            [
              [h * 0.3, 0, ember],
              [h * 0.44, 0.05, marigold],
              [h * 0.55, 0.034, saffron],
              [h * 0.66, 0, straw],
            ],
            7,
          );
          for (const s of sides)
            wall(x, 0.015, s * (w / 2 + 0.004), () => {
              if (s > 0) {
                lozenge(0, 0, 0, 0.1, 0.045, violet, 0, iris);
                lozenge(0, 0.002, 0, 0.04, 0.02, gold);
              }
            });
        }
        const line = (y, z, r, c, m = 8, f = 1) =>
          wire(
            [
              [-len / 2, y, z, r, c],
              [0, y, z, r, c],
              [len / 2, y, z, r, c],
            ],
            m,
            f,
          );
        line(h - 0.035, 0, 0.05, umber);
        line(h + 0.02, 0, 0.082, marigold, 10);
        line(h + 0.088, 0, 0.028, gold, 6);
        for (let i = 0; i <= n; i++) {
          const x = -len / 2 + (i * len) / n;
          wire(
            [
              [x - 0.035, h + 0.02, 0, 0.093, brass],
              [x - 0.028, h + 0.02, 0, 0.1, gold],
              [x + 0.028, h + 0.02, 0, 0.1, gold],
              [x + 0.035, h + 0.02, 0, 0.093, brass],
            ],
            10,
          );
        }
      },
      { yaw },
    );
  }
  function newel(x, z, h = 0.92, k = 1) {
    slab(x, 0.2, z, 0.56 * k, 0.6, 0.56 * k, tallow, { top: bone, bevel: 0.05, foot: 0.34 });
    lathe(
      x,
      z,
      [
        [0.19, 0.235 * k, umber],
        [0.23, 0.25 * k, gold],
        [0.28, 0.22 * k, bronze],
        [0.31, 0.19 * k, violet],
        [h - 0.12, 0.165 * k, iris],
        [h - 0.09, 0.24 * k, brass],
        [h - 0.04, 0.255 * k, gold],
        [h, 0.21 * k, straw],
      ],
      16,
    );
    for (let i = 0; i < 4; i++)
      local(
        x,
        0.33,
        z,
        () =>
          grid(
            2,
            5,
            (u, t) => {
              const w = 0.1 * k * (1 - t) ** 0.6;
              return [
                (u - 0.5) * 2 * w,
                (h - 0.5) * t,
                0.205 * k - 0.03 * t + 0.018 * (1 - abs(u - 0.5) * 2),
                mix(bone, ivory, t),
              ];
            },
            [0, 0.1, 1],
          ),
        { yaw: i * half },
      );
  }
  const railX = [west - 0.3, east + 0.3],
    railFrom = lip + 0.42,
    railTo = south + 0.12;
  for (const x of railX) rail([x, railFrom + 0.2], [x, railTo - 0.15]);
  finish("Bridge rails • lacquer and rib bone");
  for (const s of sides) {
    const a = s < 0 ? left - 0.1 : east + 0.62,
      b = s < 0 ? west - 0.62 : right + 0.1;
    rail([a, lip + 0.26], [b, lip + 0.26], { h: 0.4, w: 0.32, every: 0.45 });
  }
  finish("Ledge rails • lacquer and rib bone");
  for (const x of railX) {
    newel(x, lip + 0.32, 0.84);
    marigoldHead(x, 0.88, lip + 0.32, 0.27);
    newel(x, south + 0.2, 0.78);
    clasp(x, 0.76, south + 0.2, 0.72, 6, 0.2);
  }
  finish("Newels");

  // Carved face of the ledge above the pool, with a votive in each arch.
  for (const s of sides) {
    const a = s < 0 ? -4.6 : east + 0.28,
      b = s < 0 ? west - 0.28 : map.width + 3.6,
      z = lip + 0.1,
      n = round((b - a) / 0.62);
    face(
      plum,
      [
        [a, pool - 0.3, z, ink],
        [b, pool - 0.3, z, ink],
        [b, -0.2, z],
        [a, -0.2, z],
      ],
      [0, 0, 1],
    );
    slab((a + b) / 2, -0.16, z + 0.06, b - a, 0.14, 0.3, tallow, { top: bone });
    slab((a + b) / 2, -0.98, z + 0.12, b - a, 0.4, 0.36, marrow, { top: tallow });
    for (let i = 0; i <= n; i++) {
      const x = lerp(a, b, i / n),
        w = ((b - a) / n) * 0.5;
      rib(
        [
          [x, -0.98, z + 0.12],
          [x, -0.72, z + 0.15],
          [x, -0.44, z + 0.13],
          [x, -0.27, z + 0.09],
        ],
        0.06,
        [0, 1],
        6,
        7,
      );
      if (i === n) continue;
      const c = x + w;
      wall(c, -0.6, z + 0.014, () => {
        arc(0, 0, 0.06, w * 0.7, 0.05, brass, gold, PI, tau, 12);
        for (let j = 0; j < 5; j++)
          petal(0, 0.002, 0.06, PI + ((j + 0.5) * PI) / 5, 0.03, w * 0.62, 0.05, wine, iris);
      });
      if (i % 2) candle(c, -0.98, z + 0.17, rand(0.13, 0.24), 0.05);
      else marigoldHead(c, -0.95, z + 0.17, 0.12);
    }
  }
  finish("Ledge • votive arcade");

  // Bridge haunches, so the deck has real thickness at its edges.
  for (const s of sides) {
    const x = mid + s * (east - mid + 0.5);
    face(
      marrow,
      [
        [x, -0.32, lip],
        [x, -0.32, south + 0.4],
        [x, pool - 0.2, south + 0.4, ink],
        [x, pool - 0.2, lip, ink],
      ],
      [s, 0, 0],
    );
  }
  finish("Bridge haunches");

  for (const z of lampRows) for (const s of sides) column(mid + s * columnX, z, 1.72);
  finish("Fluted bone columns");
  for (const s of sides) {
    const x = mid + s * columnX;
    for (let i = 0; i < lampRows.length - 1; i++)
      garland([x, 1.66, lampRows[i] + 0.33], [x, 1.66, lampRows[i + 1] - 0.33], 0.55, 18);
    for (const z of lampRows) for (const k of sides) strand(x + k * 0.36, 1.55, z + 0.16, 5);
  }
  finish("Marigold strings");

  // Phoebe's evening pool. The dark glaze carries violet sky, lamp trails
  // that stretch toward the viewer, and slow rings from the offerings.
  const floats = [];
  const poolWest = -4.6,
    poolEast = map.width + 3.6,
    poolSouth = 21;
  function water(x, z) {
    const a = sin(0.9 * x + 1.3 * z + 1.4 * sin(0.5 * z - 0.4 * x)),
      b = sin(2.3 * z - 0.7 * x + 1.1 * sin(1.3 * x)),
      d = abs(x - mid);
    let c = mix(0x1d1460, 0x3b2a9e, 0.5 + 0.34 * a + 0.16 * b);
    c = mix(c, 0x9a55c8, 0.46 * smooth(a * b, 0.25, 0.95));
    c = mix(c, 0x120b30, 0.75 * exp(-max(0, z - lip - 0.1) * 1.1) + 0.62 * exp(-max(0, d - 2.1) * 2.4));
    for (const q of lampRows) {
      const dx = abs(abs(x - mid) - columnX) / (0.2 + 0.13 * max(0, z - q)),
        dz = z - q;
      if (dz > -0.2)
        c = mix(
          c,
          lit(0xff8f2e, 1.25),
          0.72 * exp(-dx * dx) * exp(-dz * 0.55) * (0.55 + 0.45 * sin(17 * z + 3 * sin(4 * x))),
        );
    }
    return c;
  }
  for (const [a, b] of [
    [poolWest, west - 0.4],
    [east + 0.4, poolEast],
  ]) {
    const nx = round((b - a) / 0.13),
      nz = round((poolSouth - lip) / 0.13);
    grid(nx, nz, (u, t) => {
      const x = lerp(a, b, u),
        z = lerp(lip, poolSouth, t);
      return [x, pool, z, water(x, z)];
    });
  }
  for (let i = 0; i < 190; i++) {
    const s = pick(sides),
      x = mid + s * rand(2.2, 8.6),
      z = rand(lip + 0.5, 19);
    lozenge(
      x,
      pool + 0.012,
      z,
      rand(0.1, 0.42),
      rand(0.008, 0.022),
      mix(iris, orchid, random()),
      rand(-0.12, 0.12),
      violet,
    );
  }
  // A westward normal keeps this painted reflection out of the hard sun pass.
  finish("Twilight pool", 0, [-1, 0, 0]);
  function free(x, z, r) {
    if (x < poolWest + 0.5 || x > poolEast - 0.5 || abs(x - mid) < 2.12 + r || z < lip + 0.55 + r)
      return false;
    if (lampRows.some((q) => hypot(abs(x - mid) - columnX, z - q) < 0.72 + r)) return false;
    return floats.every((f) => hypot(f[0] - x, f[1] - z) > r + f[2]);
  }
  function scatter(count, r0, r1, draw) {
    for (let i = 0, tries = 0; i < count && tries < count * 30; tries++) {
      const s = pick(sides),
        x = mid + s * (2.2 + 6 * random() ** 1.4),
        z = rand(lip + 0.6, 19.6),
        r = rand(r0, r1);
      if (!free(x, z, r)) continue;
      floats.push([x, z, r * 1.12]);
      draw(x, z, r);
      i++;
    }
  }
  function ring(x, z, r) {
    for (const [k, w, c] of [
      [1.24, 0.03, iris],
      [1.62, 0.018, violet],
    ])
      arc(x, pool + 0.01, z, r * k, w, c, c, 0, tau, 22);
  }
  scatter(17, 0.34, 0.42, (x, z, r) => {
    ring(x, z, r);
    // Folded paper lotus with a tall votive.
    lathe(
      x,
      z,
      [
        [pool + 0.01, r * 0.7, wine],
        [pool + 0.06, r * 0.78, plum],
      ],
      12,
    );
    for (let k = 0; k < 2; k++)
      for (let i = 0; i < 9; i++)
        petal(
          x,
          pool + 0.05 + 0.02 * k,
          z,
          ((i + k * 0.5) * tau) / 9,
          r * 0.18,
          r * (1.02 - 0.25 * k),
          r * 0.25,
          k ? orchid : iris,
          k ? ivory : lilac,
          0.1 + 0.09 * k,
        );
    candle(x, pool + 0.09, z, rand(0.16, 0.27), 0.066);
  });
  scatter(64, 0.15, 0.25, (x, z, r) => {
    if (random() < 0.45) ring(x, z, r);
    marigoldHead(x, pool + 0.05, z, r);
  });
  scatter(26, 0.2, 0.33, (x, z, r) => {
    const a = rand(0, tau);
    fan(
      [x, pool + 0.02, z],
      range(15, (i) => [
        x + r * cos(a + 0.2 + (i * (tau - 0.4)) / 14),
        pool + 0.035,
        z + r * sin(a + 0.2 + (i * (tau - 0.4)) / 14),
      ]).concat([[x + 0.12 * r * cos(a), pool + 0.02, z + 0.12 * r * sin(a)]]),
      jade,
      leaf,
    );
    for (let i = 0; i < 6; i++)
      lozenge(
        x + 0.5 * r * cos(a + 0.6 + i),
        pool + 0.045,
        z + 0.5 * r * sin(a + 0.6 + i),
        r * 0.36,
        0.008,
        sage,
        a + 0.6 + i,
      );
  });
  // Loose petals gather in the slack water and settle across the deck.
  for (let i = 0; i < 260; i++) {
    const s = pick(sides),
      x = mid + s * (2.15 + 5.6 * random() ** 1.8),
      z = rand(lip + 0.55, 19);
    if (!free(x, z, 0.02)) continue;
    lozenge(
      x,
      pool + 0.02,
      z,
      rand(0.035, 0.07),
      rand(0.018, 0.032),
      pick([marigold, saffron, ember, pollen]),
      rand(0, PI),
    );
  }
  for (let i = 0; i < 120; i++) {
    const s = pick(sides),
      z = rand(front + 0.3, south),
      wide = z < lip - 0.2,
      x = mid + s * (wide ? rand(0.7, 5.3) : rand(0.55, 1.42));
    lozenge(
      x,
      0.026,
      z,
      rand(0.028, 0.055),
      rand(0.014, 0.026),
      pick([marigold, saffron, ember, pollen]),
      rand(0, PI),
      pick([marigold, ember]),
    );
  }
  finish("Offerings on the water");

  // Descent into Phoebe's chamber, just past the three warp tiles.
  slab(mid, 0.028, south + 0.42, east - west + 0.02, 0.4, 0.16, brass, { top: gold, bevel: 0.03 });
  for (let i = 0; i < 9; i++)
    lozenge(
      mid + (i - 4) * 0.33,
      0.0305,
      south + 0.42,
      0.1,
      0.034,
      i % 2 ? ivory : violet,
      0,
      i % 2 ? bone : iris,
    );
  const steps = 6,
    rise = 0.15,
    tread = 0.42,
    treads = [];
  for (let i = 0; i < steps; i++) {
    const y = -rise * (i + 1),
      z = south + 0.5 + tread * (i + 0.5),
      k = 1 - 0.11 * i;
    slab(mid, y, z, east - west + 0.7, 0.36, tread, lit(plum, k), { top: lit(violet, k), bevel: 0.03 });
    treads.push([z - tread / 2 + 0.012, z + tread / 2 - 0.012, y, k]);
    for (const s of sides)
      for (let j = 0; j < 4; j++)
        lozenge(mid + s * (1.05 + 0.14 * j), y + 0.004, z, 0.05, 0.05, lit(j % 2 ? bone : iris, k), 0);
    for (const s of sides) {
      const x = mid + s * (east - mid + 0.33);
      slab(x, y + 0.2, z, 0.34, 0.9, tread, lit(tallow, k), { top: lit(bone, k), bevel: 0.03 });
      if (i % 2) candle(x, y + 0.2, z, rand(0.14, 0.24), 0.055);
      else marigoldHead(x, y + 0.22, z, 0.15);
    }
  }
  const base = -rise * steps - 0.12,
    foot = south + 0.5 + tread * steps;
  slab(mid, base, foot + 2.4, 5.6, 0.5, 4.8, marrow, { top: plum, bevel: 0.05 });
  for (const s of sides)
    for (let i = 0; i < 9; i++) {
      const z = foot + 0.4 + i * 0.5;
      slab(mid + s * 2.55, base + 0.1, z, 0.38, 0.2, 0.46, lit(tallow, 0.8), { top: lit(bone, 0.8) });
      i % 3 === 1
        ? candle(mid + s * 2.55, base + 0.1, z, 0.25, 0.06)
        : marigoldHead(mid + s * 2.55, base + 0.12, z, 0.16);
    }
  finish("Descent to Phoebe");
  for (const [a, b, y, k] of treads) strip(a, b, y, 0.35 + 0.65 * k);
  strip(foot, foot + 4.7, base, 0.72);
  scales(mid - 2.3, mid - runner, foot + 0.05, foot + 4.7, 0.12, { y: base + 0.012, dim: 0.7 });
  scales(mid + runner, mid + 2.3, foot + 0.05, foot + 4.7, 0.12, { y: base + 0.012, dim: 0.7 });
  finish("Lower landing");

  // North wall. Violet glaze between fluted half-columns, with an altar in
  // each bay. Everything at ankle height stays behind the walkable row.
  const face0 = front - 0.4,
    eave = 3.02,
    bays = [1.15, 8.85, -1.75, 11.75];
  const posts = [2.6, 7.4, -0.3, 10.3, -3.2, 13.2];
  const doorW = 0.64,
    spring = 1.42;
  function glazed(x0, x1, y0, y1, z) {
    const nx = round((x1 - x0) / 0.3),
      ny = round((y1 - y0) / 0.24);
    for (let j = 0; j < ny; j++)
      for (let i = -(j % 2); i < nx; i++) {
        const w = (x1 - x0) / nx,
          h = (y1 - y0) / ny;
        const a = max(x0, x0 + (i + (j % 2) * 0.5) * w + 0.008),
          b = min(x1, x0 + (i + 1 + (j % 2) * 0.5) * w - 0.008),
          y = y0 + j * h;
        if (b - a < 0.03) continue;
        const c = lit(mix(plum, violet, random() * 0.8 + (0.12 * j) / ny), 0.72 + (0.42 * j) / ny),
          t = mix(c, iris, 0.4);
        const zz = z + rand(0, 0.012);
        face(
          c,
          [
            [a, y + 0.008, zz, lit(c, 0.78)],
            [b, y + 0.008, zz, lit(c, 0.78)],
            [b, y + h - 0.008, zz, t],
            [a, y + h - 0.008, zz, t],
          ],
          [0, 0, 1],
        );
      }
  }
  face(
    ink,
    [
      [-4.6, -0.1, face0 - 0.02],
      [mid - doorW, -0.1, face0 - 0.02],
      [mid - doorW, eave, face0 - 0.02],
      [-4.6, eave, face0 - 0.02],
    ],
    [0, 0, 1],
  );
  face(
    ink,
    [
      [mid + doorW, -0.1, face0 - 0.02],
      [poolEast, -0.1, face0 - 0.02],
      [poolEast, eave, face0 - 0.02],
      [mid + doorW, eave, face0 - 0.02],
    ],
    [0, 0, 1],
  );
  face(
    ink,
    [
      [mid - doorW - 0.1, spring + doorW, face0 - 0.02],
      [mid + doorW + 0.1, spring + doorW, face0 - 0.02],
      [mid + doorW + 0.1, eave, face0 - 0.02],
      [mid - doorW - 0.1, eave, face0 - 0.02],
    ],
    [0, 0, 1],
  );
  glazed(-4.6, mid - doorW - 0.35, 0.3, eave, face0);
  glazed(mid + doorW + 0.35, poolEast, 0.3, eave, face0);
  for (const [a, b] of [
    [-4.6, mid - doorW - 0.1],
    [mid + doorW + 0.1, poolEast],
  ]) {
    slab((a + b) / 2, 0.3, face0 + 0.08, b - a, 0.44, 0.26, marrow, { top: bone, bevel: 0.05, foot: 0.5 });
    const n = round((b - a) / 0.3);
    for (let i = 0; i < n; i++)
      wall(lerp(a, b, (i + 0.5) / n), 0.12, face0 + 0.214, () => {
        lozenge(0, 0, 0, 0.115, 0.06, i % 2 ? tallow : plum, 0, i % 2 ? bone : violet);
        lozenge(0, 0.003, 0, 0.05, 0.026, i % 2 ? marigold : gold);
      });
  }
  finish("North wall • glaze");

  for (const x of posts) {
    slab(x, 0.42, face0 + 0.14, 0.56, 0.54, 0.34, tallow, { top: bone, bevel: 0.05 });
    fluted(x, face0 + 0.06, 0.42, 2.1, 0.23, { flutes: 12 });
    lathe(
      x,
      face0 + 0.06,
      [
        [0.4, 0.25, umber],
        [0.44, 0.28, gold],
        [0.5, 0.27, brass],
        [0.53, 0.24, bronze],
      ],
      20,
      { cap: false },
    );
    lathe(
      x,
      face0 + 0.06,
      [
        [2.44, 0.21, umber],
        [2.48, 0.25, gold],
        [2.52, 0.24, plum],
        [2.7, 0.3, violet],
        [2.73, 0.34, gold],
        [2.8, 0.34, straw],
        [2.82, 0.3, bronze],
      ],
      20,
    );
    for (let i = 0; i < 9; i++) petalUp(x, 2.52, face0 + 0.06, ((i - 0.5) * PI) / 8, 0.24, 0.345, 0.2, 0.06);
    slab(x, 3.02, face0 + 0.12, 0.62, 0.2, 0.5, tallow, { top: bone, bevel: 0.04 });
  }
  finish("North wall • fluted posts");

  const glass = [];
  for (const x of bays) {
    // The recess is modelled as nested archivolts with a glass fan behind.
    const w = 0.74,
      y = 1.62,
      z = face0 + 0.02;
    for (const [r, t, d, c, e] of [
      [w + 0.2, 0.09, 0.05, tallow, ivory],
      [w + 0.115, 0.06, 0.085, bronze, gold],
      [w + 0.05, 0.08, 0.06, plum, iris],
    ])
      wall(x, y, z + d, () => {
        arc(0, 0, 0, r, t, c, e, PI, tau, 26);
        for (const s of sides)
          face(c, [
            [s * (r - t / 2), 0, 0],
            [s * (r + t / 2), 0, 0, e],
            [s * (r + t / 2), 0, y - 0.45, e],
            [s * (r - t / 2), 0, y - 0.45],
          ]);
      });
    for (let i = 0; i < 9; i++)
      wall(x, y, z + 0.11, () => {
        const a = PI + ((i + 0.5) * PI) / 9;
        lozenge((w + 0.2) * cos(a), 0, (w + 0.2) * sin(a), 0.06, 0.034, i % 2 ? marigold : violet, a);
      });
    glass.push([x, y, z, w]);
    wall(x, y, z + 0.075, () => {
      for (let i = 1; i < 7; i++) {
        const a = PI + (i * PI) / 7;
        lozenge(w * 0.5 * cos(a), 0, w * 0.5 * sin(a), w * 0.5, 0.017, ivory, a, bone);
      }
      arc(0, 0.004, 0, w * 0.52, 0.03, bone, ivory, PI, tau, 18);
      arc(0, 0.006, 0, w * 0.2, 0.08, brass, gold, PI, tau, 12);
      face(bone, [
        [-w, 0, -0.02],
        [-w, 0, 0.02],
        [w, 0, 0.02],
        [w, 0, -0.02],
      ]);
      for (const s of [-0.5, 0, 0.5])
        face(bone, [
          [s * w - 0.016, 0, 0],
          [s * w - 0.016, 0, y - 0.45],
          [s * w + 0.016, 0, y - 0.45],
          [s * w + 0.016, 0, 0],
        ]);
    });
    // Stepped offering table.
    slab(x, 0.52, face0 + 0.16, 1.72, 0.24, 0.3, tallow, { top: bone, bevel: 0.04 });
    slab(x, 0.72, face0 + 0.1, 1.1, 0.22, 0.18, plum, { top: violet, bevel: 0.03 });
    for (const s of sides) {
      candle(x + s * 0.72, 0.52, face0 + 0.2, 0.36, 0.058);
      candle(x + s * 0.55, 0.52, face0 + 0.22, 0.2, 0.05);
      candle(x + s * 0.38, 0.72, face0 + 0.12, 0.25, 0.046);
      marigoldHead(x + s * 0.23, 0.54, face0 + 0.25, 0.115);
    }
    marigoldHead(x, 0.54, face0 + 0.26, 0.13);
    // Bone lyre holding a small moon.
    for (const s of sides)
      rib(
        [
          [x + s * 0.03, 0.73, face0 + 0.13],
          [x + s * 0.23, 0.86, face0 + 0.13],
          [x + s * 0.27, 1.13, face0 + 0.13],
          [x + s * 0.13, 1.35, face0 + 0.13],
        ],
        0.036,
        [0, 0.55, 1],
        6,
        9,
      );
    wall(x, 1.08, face0 + 0.14, () => {
      disc(0, 0, 0, 0.155, straw, brass, 20);
      disc(0.04, 0.004, -0.02, 0.115, violet, plum, 18);
      lozenge(0.04, 0.008, -0.02, 0.06, 0.03, ice, half);
    });
  }
  finish("North wall • altars");
  for (const [x, y, z, w] of glass) {
    wall(x, y, z + 0.05, () => {
      for (let i = 0; i < 7; i++) {
        const c = [lit(violet, 1.1), orchid, saffron, iris][[0, 1, 3, 2, 3, 1, 0][i]];
        grid(3, 3, (u, t) => {
          const a = PI + ((i + u) * PI) / 7;
          return [w * t * cos(a), 0, w * t * sin(a), mix(lit(c, 1.25), lit(c, 0.8), t)];
        });
      }
    });
    grid(
      8,
      6,
      (u, t) => [
        x + lerp(-w, w, u),
        lerp(0.5, y, t),
        z + 0.05,
        mix(0xffa04a, 0x5b36b4, smooth(t * 1.05 + 0.25 * abs(u - 0.5))),
      ],
      [0, 0, 1],
    );
  }
  glowing("Lit violet glass");

  // Cornice of vertebrae and a crest of opening fans.
  for (const [a, b] of [
    [-4.6, mid - 1.72],
    [mid + 1.72, poolEast],
  ]) {
    const x = (a + b) / 2,
      w = b - a;
    slab(x, eave + 0.12, face0 + 0.1, w, 0.24, 0.56, plum, { top: violet, bevel: 0.05 });
    slab(x, eave + 0.34, face0 + 0.12, w, 0.2, 0.7, tallow, { top: bone, bevel: 0.05 });
    slab(x, eave + 0.385, face0 + 0.3, w, 0.06, 0.2, bronze, { top: gold });
  }
  for (let x = -4.5; x < poolEast; x += 0.31) {
    if (abs(x - mid) < 1.84) continue;
    slab(x, eave + 0.13, face0 + 0.42, 0.15, 0.16, 0.12, bone, { top: ivory, bevel: 0.03 });
  }
  for (let x = mid - 9.3; x < poolEast; x += 0.62) {
    if (abs(x - mid) < 1.95) continue;
    local(x, eave + 0.4, face0 + 0.08, () => {
      for (let i = 0; i < 5; i++) {
        const a = (i - 2) * 0.42,
          l = 0.4 - 0.035 * abs(i - 2);
        grid(
          2,
          4,
          (u, t) => {
            const m = (u - 0.5) * 0.16 * sin(PI * (0.22 + 0.72 * t)),
              r = l * t;
            return [
              sin(a) * r + cos(a) * m,
              cos(a) * r - sin(a) * m,
              0.05 + 0.03 * sin(PI * t) + 0.02 * (1 - abs(u - 0.5) * 2),
              mix(tallow, ivory, t),
            ];
          },
          [0, 0.1, 1],
        );
      }
      lathe(
        0,
        0.085,
        [
          [-0.01, 0.09, ember],
          [0.05, 0.1, marigold],
          [0.1, 0.06, saffron],
          [0.125, 0, pollen],
        ],
        8,
      );
    });
  }
  finish("North wall • cornice");
  // Glazed eaves fall away behind the crest and hide the passage vault.
  {
    const r = 0.2,
      z0 = face0 - 0.05,
      rows = 6,
      dz = 0.215;
    grid(1, 1, (u, t) => [
      lerp(-4.6, poolEast, u),
      eave + 0.42 - 0.02 * t,
      lerp(z0 - 1.36, z0 + 0.2, t),
      night,
    ]);
    for (let j = 0; j < rows; j++)
      for (let i = -(j % 2); i < poolEast / 0.4 + 12; i++) {
        const x = -4.4 + (2 * i + (j % 2)) * r,
          z = z0 - (rows - 1 - j) * dz - 0.22,
          h = eave + 0.46 + 0.27 * sin((PI * (rows - 1 - j)) / (rows - 1));
        const c = mix(plum, violet, random()),
          e = mix(iris, lilac, rand(0.1, 0.7));
        fan(
          [x, h + 0.05, z + 0.1],
          [
            [x - r, h, z, mix(c, night, 0.5)],
            ...range(8, (k) => {
              const a = PI - (k * PI) / 7;
              return [x + r * 0.98 * cos(a), h + 0.045 + 0.035 * sin(a), z + 0.02 + 0.29 * sin(a), e];
            }),
            [x + r, h, z, mix(c, night, 0.5)],
          ],
          mix(c, iris, 0.3),
          e,
        );
      }
    finish("Eaves • violet scales");
  }
  for (const [a, b] of [
    [-3.2, -0.3],
    [-0.3, 2.6],
    [7.4, 10.3],
    [10.3, 13.2],
  ])
    garland([a + 0.18, 2.98, face0 + 0.44], [b - 0.18, 2.98, face0 + 0.44], 0.34, 24, 0.1);
  for (const x of posts) strand(x, 2.93, face0 + 0.46, 6, 0.082);
  finish("North wall • swags");

  // The threshold. A bone marigold opens over a passage already filling
  // with the pale light of the next chamber.
  const back = door.z - 1.55;
  local(mid, 0, 0, () => {
    const z = front - 0.16,
      r = doorW;
    // Passage floor, cheeks and vault.
    for (const s of sides)
      grid(
        6,
        8,
        (u, t) => [
          s * r,
          lerp(0, spring, u),
          lerp(back, z + 0.05, t),
          mix(0x9adff2, plum, smooth(t, 0, 0.85)),
        ],
        [-s, 0, 0],
      );
    grid(
      18,
      8,
      (u, t) => {
        const a = u * PI;
        return [r * cos(a), spring + r * sin(a), lerp(back, z, t), mix(0x8ad4f0, night, smooth(t, 0, 0.75))];
      },
      [0, -1, 0],
    );
    for (const q of [0.32, 0.62])
      for (const s of sides) {
        const d = lerp(back, z, q);
        wire(
          [
            [s * (r - 0.03), 0, d, 0.045, ivory],
            [s * (r - 0.03), spring, d, 0.045, bone],
          ],
          6,
        );
      }
    for (const q of [0.32, 0.62])
      wire(
        range(15, (i) => [
          (r - 0.03) * cos((i * PI) / 14),
          spring + (r - 0.03) * sin((i * PI) / 14),
          lerp(back, z, q),
          0.045,
          bone,
        ]),
        6,
      );
    // Door leaves folded back against the cheeks.
    for (const s of sides)
      local(s * (r - 0.05), 0, z - 0.12, () => {
        slab(-s * 0.02, 1.5, -0.26, 0.05, 1.46, 0.5, bronze, { top: gold, bevel: 0.012 });
      });
    // Jambs.
    for (const s of sides) {
      slab(s * (r + 0.24), 0.34, front - 0.27, 0.5, 0.42, 0.34, tallow, { top: bone, bevel: 0.05 });
      fluted(s * (r + 0.25), front - 0.29, 0.34, 0.9, 0.17, { flutes: 10, taper: 0.92 });
      lathe(
        s * (r + 0.25),
        front - 0.29,
        [
          [0.32, 0.19, umber],
          [0.36, 0.21, gold],
          [0.41, 0.2, brass],
          [0.44, 0.17, bronze],
        ],
        16,
        { cap: false },
      );
      lathe(
        s * (r + 0.25),
        front - 0.29,
        [
          [1.2, 0.16, umber],
          [1.23, 0.2, gold],
          [1.27, 0.18, violet],
          [1.38, 0.24, iris],
          [1.41, 0.27, gold],
          [1.47, 0.27, straw],
        ],
        16,
      );
    }
    // Archivolts, stepping forward from the opening.
    const O = (a, q) => [q * cos(a), spring + q * sin(a)];
    const rows = [
      [r, -0.02, umber],
      [r + 0.03, 0.03, gold],
      [r + 0.075, 0.04, straw],
      [r + 0.09, -0.01, bronze],
      [r + 0.13, 0.0, plum],
      [r + 0.27, 0.06, violet],
      [r + 0.3, 0.05, umber],
      [r + 0.32, 0.12, gold],
      [r + 0.37, 0.12, straw],
      [r + 0.39, 0.02, bronze],
    ];
    for (let j = 1; j < rows.length; j++)
      grid(
        36,
        1,
        (u, t) => {
          const [q, d, c] = rows[j - 1 + round(t)];
          return [...O(u * PI, q), z + d, c];
        },
        [0, 0, 1],
      );
    for (let i = 0; i < 15; i++) {
      const a = ((i + 0.5) * PI) / 15,
        [x, y] = O(a, r + 0.2);
      wall(x, y, z + 0.075, () => {
        lozenge(0, 0, 0, 0.085, 0.04, i % 2 ? ivory : saffron, -a, i % 2 ? bone : marigold);
      });
    }
    // The gable rises through the cornice as a half moon of glaze and bone.
    const gable = 2.02,
      g0 = front - 0.38;
    grid(36, 1, (u, t) => [...O(u * PI, t ? gable : r + 0.2), g0 - 0.012, ink], [0, 0, 1]);
    for (const s of sides)
      face(
        ink,
        [
          [s * (r - 0.005), 0, z - 0.3],
          [s * (r - 0.005), spring + 0.3, z - 0.3],
          [s * (r + 0.6), spring + 0.3, z - 0.3],
          [s * (r + 0.6), 0, z - 0.3],
        ],
        [0, 0, 1],
      );
    for (let q = 0; q < 5; q++)
      for (let i = 0; i < 9 + q * 3; i++) {
        const n = 9 + q * 3,
          a = ((i + 0.03) * PI) / n,
          b = ((i + 0.97) * PI) / n,
          R0 = r + 0.3 + q * 0.225,
          R1 = R0 + 0.215,
          c = mix(plum, violet, random());
        face(
          c,
          [
            [...O(a, R0), g0, lit(c, 0.75)],
            [...O(b, R0), g0, lit(c, 0.75)],
            [...O(b, R1), g0, iris],
            [...O(a, R1), g0, mix(c, iris, 0.4)],
          ],
          [0, 0, 1],
        );
      }
    for (const [q, w, d, c, e] of [
      [gable - 0.12, 0.12, 0.05, bronze, gold],
      [gable, 0.2, 0.13, tallow, ivory],
      [gable + 0.12, 0.07, 0.09, brass, straw],
    ])
      grid(40, 1, (u, t) => [...O(u * PI, q + (t - 0.5) * w), g0 + d, t ? e : c], [0, 0, 1]);
    grid(
      40,
      3,
      (u, t) => [...O(u * PI, gable + 0.155), lerp(0.72, g0 + 0.09, t), mix(violet, plum, t)],
      [0, 1, 0],
    );
    for (let i = 0; i < 19; i++) {
      const [x, y] = O(((i + 0.5) * PI) / 19, gable);
      wall(x, y, g0 + 0.137, () =>
        lozenge(
          0,
          0,
          0,
          0.09,
          0.045,
          i % 2 ? marigold : violet,
          half - ((i + 0.5) * PI) / 19 + half,
          i % 2 ? saffron : iris,
        ),
      );
    }
    for (let i = 0; i < 13; i++) {
      const a = ((i + 0.5) * PI) / 13,
        [x, y] = O(a, gable + 0.15);
      if (i < 3 || i > 9) continue;
      local(
        x,
        y,
        g0 - 0.03,
        () => {
          for (let k = -1; k < 2; k++)
            grid(
              2,
              4,
              (u, t) => {
                const m = (u - 0.5) * 0.17 * sin(PI * (0.2 + 0.75 * t)),
                  l = (0.36 - 0.05 * abs(k)) * t,
                  b = k * 0.5;
                return [
                  sin(b) * l + cos(b) * m,
                  cos(b) * l - sin(b) * m,
                  0.03 * sin(PI * t) + 0.02 * (1 - abs(u - 0.5) * 2),
                  mix(tallow, ivory, t),
                ];
              },
              [0, 0.1, 1],
            );
          lathe(
            0,
            0.03,
            [
              [-0.02, 0.075, ember],
              [0.04, 0.08, marigold],
              [0.1, 0, pollen],
            ],
            7,
          );
        },
        { roll: a - half },
      );
    }
    // Two tiers of petals. The carved front tier is bone with a raised
    // midrib. Marigold enamel fills the gaps behind it.
    for (const [n, q0, q1, w, d, c, tip, boneTier] of [
      [14, r + 0.34, r + 1.14, 0.17, -0.06, ember, saffron, false],
      [13, r + 0.36, r + 0.98, 0.155, 0.05, tallow, ivory, true],
    ])
      for (let i = 0; i < n; i++) {
        const a = ((i + 0.5) * PI) / n;
        // The ivory fan freezes from the keystone outwards. Alternate
        // longer spear tips and shorter leaves around the central clasp.
        const frost = boneTier ? sin(a) ** 3 : 0;
        const long = 1 + 0.1 * sin(a) ** 4 + frost * (i % 2 ? -0.025 : 0.075);
        grid(
          4,
          7,
          (u, t) => {
            const m = (u - 0.5) * 2,
              l = lerp(q0, q1 * long, t);
            const b =
              w * (0.45 + 0.8 * sin(PI * min(1, 0.12 + 0.8 * t))) * (1 - smooth(t, 0.72, 1.02) * 0.94);
            const [x, y] = O(a, l);
            const ridge = 1 - abs(m),
              fold = sin(PI * t);
            const shell = mix(c, tip, 0.15 + 0.8 * t + 0.2 * ridge);
            const facet = mix(0x405497, ice, 0.14 + 0.6 * t + 0.2 * m);
            const glaze = mix(facet, 0xf1ffff, ridge ** 4 + 0.55 * smooth(t, 0.7, 1));
            return [
              x - sin(a) * b * m,
              y + cos(a) * b * m,
              z + d + 0.1 * sin(PI * t * 0.9) + ridge * (0.05 + 0.09 * frost * fold),
              mix(shell, glaze, frost),
            ];
          },
          [0, 0, 1],
        );
      }
    // A short bronze shelf brings the lamp clear of the folded petals.
    const seat = spring + r + 0.51;
    lathe(
      0,
      z + 0.22,
      [
        [seat - 0.13, 0.03, bronze],
        [seat - 0.05, 0.18, brass],
        [seat, 0.19, gold],
      ],
      12,
      { sz: 1.26 },
    );
    clasp(0, seat, z + 0.33, 0.62, 6, 0.2);
  });
  finish("Glacia door • bone marigold");
  for (const s of sides) {
    const x = mid + s * 2.02,
      z = front - 0.3;
    // The half moon lands on a folded bone corbel.
    slab(x, spring + 0.01, z, 0.3, 0.13, 0.36, tallow, { top: bone, bevel: 0.035 });
    for (let i = -2; i < 3; i++)
      grid(
        2,
        5,
        (u, t) => {
          const m = (u - 0.5) * 0.1 * (1 - 0.5 * t);
          return [
            x + i * 0.056 * (1 - t * 0.75) + m,
            spring - 0.1 - 0.42 * t,
            z + 0.15 * (1 - t * t) - 0.03 * abs(i) + 0.02 * (1 - abs(u - 0.5) * 2),
            mix(ivory, tallow, t),
          ];
        },
        [0, -0.1, 1],
      );
  }
  finish("Gable corbels");
  // Cold beyond the vault. Its first crystal has frozen into the sill.
  local(mid, 0, 0, () => {
    const near = front + 0.02;
    grid(
      10,
      10,
      (u, t) => {
        const x = lerp(-doorW, doorW, u),
          top = spring + sqrt(max(0, doorW ** 2 - x * x));
        return [x, top * t, back + 0.01, mix(0xe2fcff, 0x79c8f2, smooth(t, 0.1, 1))];
      },
      [0, 0, 1],
    );
    grid(10, 16, (u, t) => {
      const x = lerp(-doorW, doorW, u),
        z = lerp(back, near, t),
        rime = 0.5 + 0.5 * sin(19 * x + 4 * sin(7 * z)) * sin(13 * z - 6 * x);
      return [
        x,
        0.004,
        z,
        mix(mix(0xe2fcff, 0x8bb8ee, smooth(t, 0.1, 0.7)), 0x7a62cf, smooth(t + 0.07 * rime, 0.72, 1.02)),
      ];
    });
    const z = 1.72;
    for (let i = 0; i < 6; i++) {
      const a = (i * PI) / 3 + half;
      lozenge(0.21 * cos(a), 0.008, z + 0.21 * sin(a), 0.25, 0.024, ivory, a, 0xe9fdff);
      for (const s of sides)
        for (const [q, l] of [
          [0.17, 0.07],
          [0.28, 0.095],
        ])
          lozenge(
            q * cos(a) + l * 0.7 * cos(a + s),
            0.009,
            z + q * sin(a) + l * 0.7 * sin(a + s),
            l,
            0.015,
            0xf4ffff,
            a + s,
          );
    }
    for (let i = 0; i < 46; i++) {
      const q = rand(0.012, 0.036);
      lozenge(rand(-0.58, 0.58), 0.0085, rand(0.9, 2.46), q, q * 0.36, 0xf4ffff, rand(0, PI));
    }
    for (let i = 0; i < 16; i++) {
      const q = rand(0.02, 0.045),
        x = rand(-0.5, 0.5),
        y = rand(0.2, 1.75),
        d = rand(1, 1.45);
      wall(x, y, d, () => {
        lozenge(0, 0, 0, q, q * 0.22, 0xffffff);
        lozenge(0, 0, 0, q, q * 0.22, 0xffffff, half);
      });
    }
  });
  glowing("Glacia's cold light");

  // Beyond the parapet: evening above the cloud sea, stepped close behind
  // the wall because the field lens looks down across its crown.
  function sky(t, u) {
    const stops = [
      [0, 0xff9a3d],
      [0.16, 0xffb45e],
      [0.3, 0xf2797c],
      [0.48, 0xa24fae],
      [0.7, 0x4c2f9a],
      [1, 0x1d1657],
    ];
    for (let i = 1; i < stops.length; i++)
      if (t <= stops[i][0])
        return mix(stops[i - 1][1], stops[i][1], (t - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0]));
    return paint(0x1d1657);
  }
  const veil = -2.6,
    y0 = 1.2,
    y1 = 9;
  grid(30, 26, (u, t) => [lerp(-13, 23, u), lerp(y0, y1, t), veil, sky(t, u)], [0, 0, 1]);
  glowing("Evening");
  for (let i = 0; i < 70; i++) {
    const s = rand(0.02, 0.05);
    wall(rand(-11, 21), rand(5.4, 8.8), veil + 0.05, () => {
      lozenge(0, 0, 0, s, s * 0.28, lit(ivory, 1.6));
      lozenge(0, 0, 0, s, s * 0.28, lit(ivory, 1.6), half);
    });
  }
  wall(8.7, 5.15, veil + 0.08, () => {
    disc(0, 0, 0, 0.82, lit(ivory, 1.25), lit(0xffe2ae, 1.15), 40);
    disc(0.27, 0.02, -0.12, 0.66, sky(0.5), sky(0.52), 36);
  });
  glowing("Moon and stars");
  for (const [z, h, c, e, seed] of [
    [veil + 0.5, 1.5, 0x8a4aa0, 0xc06a9c, 1.3],
    [veil + 0.9, 0.95, 0x4b2c86, 0x8045a4, 4.1],
  ]) {
    grid(
      72,
      2,
      (u, t) => {
        const x = lerp(-13, 23, u),
          q =
            2.35 +
            h *
              (0.52 +
                0.3 * sin(x * 0.9 + seed) +
                0.24 * sin(x * 2.1 + seed * 3) +
                0.11 * abs(((x * 1.7 + seed) % 2) - 1));
        return [x, lerp(1.1, q, t), z, mix(c, e, t)];
      },
      [0, 0, 1],
    );
  }
  glowing("Far ridges");
  // A bank is a crowd of small crowns settling to a flat violet base.
  function puff(x, y, z, r, warm) {
    const a0 = rand(0, tau);
    lathe(
      x,
      z,
      range(6, (i) => {
        const a = -0.35 + (i * (half + 0.35)) / 5;
        return [
          y + r * 0.6 * sin(a),
          max(0.001, r * cos(a)),
          mix(mix(0x5b3fae, 0xc07fce, i / 4.2), 0xffcfae, (warm * i) / 4.5),
        ];
      }),
      10,
      { sz: 0.8, phase: a0, cap: false },
    );
  }
  function bank(x, y, z, r, warm) {
    puff(x, y, z, r * 0.62, warm);
    for (let i = 0, n = round(rand(5, 7)); i < n; i++) {
      const a = rand(0, tau),
        k = rand(0.4, 1);
      puff(
        x + r * 1.4 * k * cos(a),
        y - 0.2 * r + rand(-0.06, 0.03),
        z + r * 0.55 * k * sin(a),
        r * rand(0.36, 0.58) * (1.15 - 0.35 * k),
        warm * rand(0.7, 1),
      );
    }
  }
  function mist(a, b, z0, z1, y) {
    const nx = round((b - a) / 0.4),
      nz = round((z1 - z0) / 0.4);
    grid(nx, nz, (u, t) => {
      const x = lerp(a, b, u),
        z = lerp(z0, z1, t),
        q = 0.5 + 0.5 * sin(1.1 * x + 1.7 * sin(0.8 * z)) * cos(1.5 * z - 0.6 * x);
      return [x, y + 0.16 * q, z, mix(0x59399f, 0xe58fae, q * 0.85)];
    });
  }
  mist(-13, 23, veil + 0.95, 0.9, 1.75);
  for (let i = 0; i < 54; i++) {
    const z = rand(-1.5, 0.3);
    bank(-12 + (34 * (i + random())) / 54, 1.98 - 0.62 * (z + 0.6), z, rand(0.42, 0.85), rand(0.5, 1));
  }
  // Clouds wash against the outer banks on both sides of the pool.
  for (const s of sides) {
    const x = s < 0 ? poolWest : poolEast;
    slab(x, -0.72, (lip + poolSouth) / 2, 0.5, 0.9, poolSouth - lip, marrow, { top: tallow, bevel: 0.06 });
    for (let z = lip + 0.5; z < poolSouth; z += 0.9) {
      marigoldHead(x, -0.68, z, 0.17);
      candle(x, -0.72, z + 0.45, 0.24, 0.06);
    }
    s < 0 ? mist(-14, x + 0.2, 0.8, poolSouth + 1, -1.35) : mist(x - 0.2, 24, 0.8, poolSouth + 1, -1.35);
    // The sea spills from the bank behind the wall to the lower water.
    grid(
      24,
      8,
      (u, t) => {
        const a = x - s * 0.2 + s * u * 10.2,
          q = 0.5 + 0.5 * sin(1.4 * a + 5 * t);
        return [
          a,
          lerp(-1.4, 2, t),
          1.25 - 0.5 * t + 0.16 * q,
          mix(mix(0x59399f, 0xb46cbc, q), 0xe58fae, t * 0.6),
        ];
      },
      [0, 0, 1],
    );
    for (let i = 0; i < 19; i++)
      bank(x + s * rand(1.3, 8), rand(-1.3, -1), rand(-0.6, poolSouth), rand(0.55, 1.15), rand(0.35, 0.95));
  }
  finish("Cloud sea");
  orbsLit();
  flames();
}
