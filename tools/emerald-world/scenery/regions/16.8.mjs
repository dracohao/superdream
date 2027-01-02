export const name = "Ever Grande City Hall 4";
export const indoor = true;
export const actors = {};

// A causeway over the drowned vault below the League. Two bronze serpents
// are its balustrades, a third turns between the columns in the water, and
// a last pair carries the sun above the Champion's door. The sea glows.
//
// Collision, from the layout: landing z 3-4 (all x), causeway x 4-6 from
// z 5 to 33, doorway (5,2). Columns x 3 and 7 are the solid balustrades and
// the twelve 0x34a cells are the lights standing in the deep.
export default function serpentHall({ T, root, map, random }) {
  const { PI, sin, cos, abs, min, max, hypot, exp, floor, round } = Math;
  const half = PI / 2,
    tau = 2 * PI,
    sides = [-1, 1];
  const rand = (a, b) => a + (b - a) * random();
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = (a, b, x) => {
    const t = min(1, max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  const col = (c) => (c.isColor ? c : new T.Color(c));
  const mix = (a, b, t) => col(a).clone().lerp(col(b), t);
  const V3 = (x, y, z) => new T.Vector3(x, y, z);

  const night = 0x101c33,
    navy = 0x1d3150,
    slate = 0x35506f,
    steel = 0x5f83a0;
  const pearl = 0xc3d5e2,
    frost = 0xe6eff0,
    seafoam = 0x84b8ab,
    jade = 0x2f8f86;
  const umber = 0x3d1c1a,
    bronze = 0x9c5728,
    copper = 0xc9782f,
    brass = 0xe39c35,
    gold = 0xffcf62;
  const patina = 0x3f9c86,
    coral = 0xf0532c,
    wine = 0x92212c,
    ivory = 0xfff0cf;
  const aqua = new T.Color(0.34, 1.95, 2.1),
    glare = new T.Color(1.9, 2.45, 2.4);
  const sun = new T.Color(2.45, 1.86, 0.86),
    dawn = new T.Color(2.5, 2.25, 1.55);
  const mid = 5,
    sea = -5.6,
    west = -3.4,
    east = 13.4;
  // Wide displays see past the vault, so the landing and wall run on.
  const far = 14.6;
  const wave = 2.42,
    first = 6.35,
    crest = (z) => cos(((z - first) * tau) / wave);
  const lights = [];
  for (let z = 5; z < map.height; z++)
    for (let x = 0; x < map.width; x++) if (map.tile(x, z) === 0x34a) lights.push([x, z]);

  // ---- drawing -----------------------------------------------------------
  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 });
  let P = [],
    N = [],
    C = [],
    I = [];
  let frame = new T.Matrix4(),
    mirrored = false,
    upglow = 1,
    footlit = false;
  const p = V3(),
    n = V3(),
    q = new T.Color();
  function within(matrix, draw) {
    const last = frame;
    frame = last.clone().multiply(matrix);
    mirrored = frame.determinant() < 0;
    draw();
    frame = last;
    mirrored = frame.determinant() < 0;
  }
  function at(x, y, z, draw, { pitch = 0, yaw = 0, roll = 0, scale = 1, flip = false } = {}) {
    const m = new T.Matrix4().makeRotationFromEuler(new T.Euler(pitch, yaw, roll, "YXZ"));
    m.scale(V3(flip ? -scale : scale, scale, scale)).setPosition(x, y, z);
    within(m, draw);
  }
  // Every surface picks up the sea light on its downward and lower faces.
  function put(x, y, z, c, light = 1, nx = 0, ny = 0, nz = 1) {
    p.set(x, y, z).applyMatrix4(frame);
    n.set(nx, ny, nz).transformDirection(frame);
    q.copy(col(c));
    const k = light * (0.92 + 0.09 * n.y + 0.05 * n.z);
    const deep = (0.2 + 0.8 / (1 + exp((p.y + 3) / 1.2))) * (1 - ease(1.2, 4.6, p.y));
    const near = footlit ? 1.5 * ease(0.5, 1, cos(((p.z - first) * tau) / wave)) * ease(0.9, 0.3, p.y) : 0;
    const g = upglow * (deep + near) * max(0, 0.34 - 0.78 * n.y + 0.12 * n.z) * min(1.2, light);
    const lum = 0.3 + 0.7 * min(1, (q.r + q.g + q.b) / 1.5);
    if (!isFinite(p.x + p.y + p.z + n.x + q.r)) throw Error("bad vertex");
    P.push(p.x, p.y, p.z);
    N.push(n.x, n.y, n.z);
    C.push(q.r * k + 0.05 * g * lum, q.g * k + 0.92 * g * lum, q.b * k + 0.98 * g * lum);
    return P.length / 3 - 1;
  }
  const tri = (a, b, c) => (mirrored ? I.push(a, c, b) : I.push(a, b, c));
  const quad = (a, b, c, d) => {
    tri(a, b, c);
    tri(a, c, d);
  };

  // A parametric sheet with averaged normals. Closed rings face outwards,
  // open sheets face their hint.
  function sheet(nu, nv, sample, hint) {
    const w = nu + 1,
      a = [],
      m = [],
      u = V3(),
      v = V3(),
      f = V3();
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        const s = sample(i / nu, j / nv, i, j);
        a.push({ p: V3(s[0], s[1], s[2]), c: s[3], l: s[4] ?? 1 });
        m.push(V3());
      }
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        const k = i + j * w,
          s = [k, k + 1, k + w + 1, k + w];
        u.subVectors(a[s[2]].p, a[s[0]].p);
        v.subVectors(a[s[3]].p, a[s[1]].p);
        f.crossVectors(u, v);
        for (const t of s) m[t].add(f);
      }
    let sign = 0;
    if (!hint)
      for (let j = 0; j <= nv; j++) {
        m[j * w].add(m[j * w + nu]);
        m[j * w + nu].copy(m[j * w]);
        u.set(0, 0, 0);
        for (let i = 0; i < nu; i++) u.addScaledVector(a[i + j * w].p, 1 / nu);
        for (let i = 0; i < nu; i++) sign += v.subVectors(a[i + j * w].p, u).dot(m[i + j * w]);
      }
    else for (const b of m) sign += b.dot(hint);
    const s = sign < 0 ? -1 : 1,
      base = P.length / 3;
    a.forEach((b, i) => {
      const e = m[i];
      if (e.lengthSq() < 1e-16) e.copy(hint ?? V3(0, 1, 0)).multiplyScalar(s);
      put(b.p.x, b.p.y, b.p.z, b.c, b.l, s * e.x, s * e.y, s * e.z);
    });
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        const k = base + i + j * w;
        if (s > 0) quad(k, k + 1, k + w + 1, k + w);
        else quad(k, k + w, k + w + 1, k + 1);
      }
  }
  // Inlay in the local XY plane, facing +Z.
  function cut(c, z, points, light = 1) {
    const path = points.map(([x, y]) => new T.Vector2(x, y));
    const base = P.length / 3;
    points.forEach(([x, y], i) => put(x, y, z, Array.isArray(c) ? c[i] : c, light));
    for (const [a, b, d] of T.ShapeUtils.triangulateShape(path, [])) tri(base + a, base + b, base + d);
  }
  function band(c, z, r, R, a = 0, b = tau, count = 40, light = 1) {
    let last;
    for (let i = 0; i <= count; i++) {
      const t = a + ((b - a) * i) / count;
      const k = put(r * cos(t), r * sin(t), z, c, light * 0.94);
      put(R * cos(t), R * sin(t), z, c, light);
      if (i) quad(last, last + 1, k + 1, k);
      last = k;
    }
  }
  const flat = (x, y, z, draw, o = {}) => at(x, y, z, draw, { ...o, pitch: -half });
  const rect = (x, y, w, h) => [
    [x - w / 2, y - h / 2],
    [x + w / 2, y - h / 2],
    [x + w / 2, y + h / 2],
    [x - w / 2, y + h / 2],
  ];

  // Dressed stone: a bevelled block with separate shading for each face.
  function block(c, x0, x1, y0, y1, z0, z1, b = 0.03, light = 1, skirt = 0.5) {
    const face = (a, nx, ny, nz, l, d = l) => {
      const k = a.map((s, i) => put(...s, c, light * (i < 2 ? d : l), nx, ny, nz));
      quad(...k);
    };
    const X0 = x0 + b,
      X1 = x1 - b,
      Z0 = z0 + b,
      Z1 = z1 - b,
      Y = y1 - b;
    face(
      [
        [X0, y1, Z1],
        [X1, y1, Z1],
        [X1, y1, Z0],
        [X0, y1, Z0],
      ],
      0,
      1,
      0,
      1,
    );
    if (b) {
      face(
        [
          [x0, Y, z1],
          [x1, Y, z1],
          [X1, y1, Z1],
          [X0, y1, Z1],
        ],
        0,
        0.7,
        0.7,
        1.16,
      );
      face(
        [
          [x1, Y, z1],
          [x1, Y, z0],
          [X1, y1, Z0],
          [X1, y1, Z1],
        ],
        0.7,
        0.7,
        0,
        1.12,
      );
      face(
        [
          [x0, Y, z0],
          [x0, Y, z1],
          [X0, y1, Z1],
          [X0, y1, Z0],
        ],
        -0.7,
        0.7,
        0,
        0.92,
      );
      face(
        [
          [x1, Y, z0],
          [x0, Y, z0],
          [X0, y1, Z0],
          [X1, y1, Z0],
        ],
        0,
        0.7,
        -0.7,
        0.8,
      );
    }
    if (Y - y0 < 0.012) return;
    face(
      [
        [x0, y0, z1],
        [x1, y0, z1],
        [x1, Y, z1],
        [x0, Y, z1],
      ],
      0,
      0,
      1,
      0.95,
      skirt,
    );
    face(
      [
        [x1, y0, z1],
        [x1, y0, z0],
        [x1, Y, z0],
        [x1, Y, z1],
      ],
      1,
      0,
      0,
      0.95,
      skirt,
    );
    face(
      [
        [x0, y0, z0],
        [x0, y0, z1],
        [x0, Y, z1],
        [x0, Y, z0],
      ],
      -1,
      0,
      0,
      0.8,
      skirt,
    );
  }
  // Turned work. Profile entries are [radius, height, colour, light].
  function turn(profile, segments = 24, x = 0, z = 0, flutes = 0, depth = 0.09) {
    sheet(segments, profile.length - 1, (u, v, i, j) => {
      const [r, y, c, l = 1, f = 1] = profile[j];
      const g = flutes && f ? 0.5 + 0.5 * cos(u * tau * flutes) : 0;
      const k = r * (1 - depth * f * g);
      return [x + k * cos(u * tau), y, z + k * sin(u * tau), c, l * (1.05 - 0.5 * g * f)];
    });
  }
  function rod(points, r, c, segments = 7, count = 10, light = () => 1) {
    const curve = new T.CatmullRomCurve3(points.map((a) => V3(...a)));
    const f = curve.computeFrenetFrames(count, false),
      line = curve.getSpacedPoints(count);
    sheet(segments, count, (u, t, i, j) => {
      const a = u * tau,
        k = r(t),
        A = f.normals[j],
        B = f.binormals[j];
      return [
        line[j].x + k * (cos(a) * A.x + sin(a) * B.x),
        line[j].y + k * (cos(a) * A.y + sin(a) * B.y),
        line[j].z + k * (cos(a) * A.z + sin(a) * B.z),
        typeof c === "function" ? c(t) : c,
        light(t),
      ];
    });
  }
  function ball(c, x, y, z, a, b = a, d = a, seg = 12, light = () => 1) {
    sheet(seg, seg / 2, (u, v) => {
      const s = sin(PI * v),
        h = -cos(PI * v);
      return [
        x + a * s * cos(u * tau),
        y + b * h,
        z + d * s * sin(u * tau),
        typeof c === "function" ? c(h, u) : c,
        light(h, u),
      ];
    });
  }
  // The archive draws five-tile cells, so split each piece along its grid.
  function finish(label) {
    const cells = new Map();
    for (let i = 0; i < I.length; i += 3) {
      const mean = (o) => (P[3 * I[i] + o] + P[3 * I[i + 1] + o] + P[3 * I[i + 2] + o]) / 3;
      const key = floor((mean(0) + 0.5) / 5) + "," + floor((mean(2) + 0.5) / 5);
      if (!cells.has(key)) cells.set(key, []);
      cells.get(key).push(I[i], I[i + 1], I[i + 2]);
    }
    for (const [key, list] of cells) {
      const ids = new Map(),
        a = [],
        b = [],
        c = [];
      const index = list.map((i) => {
        if (!ids.has(i)) {
          ids.set(i, ids.size);
          for (const [from, to] of [
            [P, a],
            [N, b],
            [C, c],
          ])
            to.push(from[3 * i], from[3 * i + 1], from[3 * i + 2]);
        }
        return ids.get(i);
      });
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(a, 3));
      g.setAttribute("normal", new T.Float32BufferAttribute(b, 3));
      g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
      g.setIndex(index);
      const mesh = new T.Mesh(g, material);
      mesh.name = label + " • " + key;
      mesh.castShadow = mesh.receiveShadow = true;
      root.add(mesh);
    }
    P = [];
    N = [];
    C = [];
    I = [];
  }

  // ---- serpents ----------------------------------------------------------
  // Points run from tail to head. `side` keeps the back of a rearing neck
  // on the outside of its curve, otherwise the back simply faces up.
  function serpent(
    points,
    {
      rings,
      radius,
      side,
      prone = 0,
      twist,
      sail = 0.966,
      fin = 1,
      seg = 18,
      across = 9,
      grain = 1,
      draught = 0,
    },
  ) {
    const curve = new T.CatmullRomCurve3(
      points.map((a) => V3(...a)),
      false,
      "centripetal",
    );
    curve.arcLengthDivisions = 900;
    const line = curve.getSpacedPoints(rings),
      length = curve.getLength();
    const frames = line.map((o, i) => {
      const t = V3()
        .subVectors(line[min(rings, i + 1)], line[max(0, i - 1)])
        .normalize();
      let s, u;
      if (side && i / rings >= prone) {
        s = side.clone().addScaledVector(t, -side.dot(t)).normalize();
        u = V3().crossVectors(s, t);
      } else {
        u = V3(0, 1, 0).addScaledVector(t, -t.y).normalize();
        s = V3().crossVectors(t, u);
      }
      if (twist) {
        const a = twist(i / rings),
          c = cos(a),
          d = sin(a);
        [s, u] = [
          s.clone().multiplyScalar(c).addScaledVector(u, d),
          u.clone().multiplyScalar(c).addScaledVector(s, -d),
        ];
      }
      return { o, t, s, u };
    });
    const O = V3(),
      S = V3(),
      U = V3();
    function skin(v, a, lift = 0) {
      const g = min(rings - 0.0001, max(0, v * rings)),
        i = floor(g),
        f = g - i;
      const A = frames[i],
        B = frames[i + 1],
        r = radius(v) + lift;
      O.lerpVectors(A.o, B.o, f);
      S.lerpVectors(A.s, B.s, f);
      U.lerpVectors(A.u, B.u, f);
      return [
        O.x + r * (cos(a) * U.x + sin(a) * S.x),
        O.y + r * (cos(a) * U.y + sin(a) * S.y),
        O.z + r * (cos(a) * U.z + sin(a) * S.z),
      ];
    }
    // Hide and belly shields. Shields step like roof slates.
    sheet(seg, rings, (u, v) => {
      const a = u * tau,
        r = radius(v),
        belly = ease(1.95, 2.3, abs(a - PI) < 1.2 ? PI - abs(a - PI) : 0);
      const step = ((v * length) / (0.52 * r)) % 1;
      const c = belly > 0.4 ? mix(copper, gold, 0.3 + 0.5 * step) : mix(umber, bronze, 0.42);
      return [...skin(v, a, belly * r * (0.075 * step - 0.02)), c, belly > 0.4 ? 0.58 + 0.55 * step : 0.8];
    });
    // Overlapping scales, tips to the tail, with verdigris in the creases.
    const span = 2.02;
    let v = 0.004,
      row = 0;
    while (v < 0.994) {
      const r = radius(v),
        pitch = 0.54 * r * grain,
        w = (span * 2) / across,
        dv = pitch / length;
      if (r > 0.035)
        for (let i = 0; i < across + (row % 2); i++) {
          const a = -span + w * (i + (row % 2 ? 0 : 0.5));
          const crown = 1 - abs(a) / span,
            age = random();
          const tone = mix(
            mix(bronze, copper, 0.3 + 0.7 * random()),
            age > 0.87 ? patina : brass,
            age > 0.87 ? 0.55 : 0.42 * crown,
          );
          const dark = mix(umber, tone, 0.42),
            h = 0.12 * r;
          const spot = (dx, da, lift, c, l) =>
            put(...skin(v + dx * dv, a + da * w, lift), c, l, ...normal(a + da * w * 0.9, dx));
          const normal = (b, lean) => {
            const g = min(rings, max(0, round(v * rings))),
              F = frames[g];
            const m = V3()
              .addScaledVector(F.u, cos(b))
              .addScaledVector(F.s, sin(b))
              .addScaledVector(F.t, -0.3 - 0.42 * lean * -1);
            return m.normalize().toArray();
          };
          const k = spot(-0.06, 0, h, tone, 1.2);
          const ring = [
            spot(0.62, 0, 0.01 * r, dark, 0.6),
            spot(0.14, -0.5, 0.035 * r, dark, 0.82),
            spot(-0.45, -0.34, 0.09 * r, tone, 1),
            spot(-0.82, 0, h * 1.05, mix(tone, gold, 0.55), 1.32),
            spot(-0.45, 0.34, 0.09 * r, tone, 1),
            spot(0.14, 0.5, 0.035 * r, dark, 0.82),
          ];
          ring.forEach((e, j) => tri(k, ring[(j + 1) % 6], e));
        }
      v += dv;
      row++;
    }
    // A sail of lacquered web on bronze spines.
    if (fin) {
      const count = round(length / (1.18 * lerp(radius(0.4), radius(0.7), 0.5)));
      const tall = (t) => fin * radius(t) * (0.55 + 0.85 * ease(0, 0.12, t)) * (1 - 0.35 * ease(0.9, 1, t));
      const steps = count * 4;
      for (const s of sides)
        sheet(
          steps,
          2,
          (t, h, i) => {
            const e = 0.018 + t * sail,
              k = (i % 4) / 4,
              sag = i % 4 ? 0.3 * sin(PI * k) : 0;
            const H = tall(e) * (1 - sag) * h,
              lean = (-0.62 * H) / length;
            const a = s * 0.1 * (1 - h);
            const at = skin(max(0, e + lean), a, H - 0.02);
            return [...at, mix(wine, coral, 0.2 + 0.75 * h), 0.72 + 0.42 * h + (i % 4 === 1 ? 0.12 : 0)];
          },
          facing(s),
        );
      for (let i = 0; i <= count; i++) {
        const e = 0.018 + (sail * i) / count,
          H = tall(e) * 1.1,
          r = radius(e);
        const pt = (f) => skin(max(0, e - (0.62 * H * f) / length), 0, H * f - 0.03);
        rod(
          [pt(0), pt(0.55), pt(1)],
          (t) => r * (0.105 * (1 - t) + 0.014),
          (t) => mix(bronze, gold, t),
          5,
          3,
        );
      }
    }
    function facing(s) {
      const m = V3();
      for (const f of frames) m.addScaledVector(f.s, s);
      return m.lengthSq() > 0.01 * rings * rings ? m : V3(s, 0.3, 0);
    }
    const end = frames[rings];
    return new T.Matrix4().makeBasis(end.s.clone().negate(), end.u, end.t).setPosition(end.o);
  }

  // Skull looking down +Z with its throat at the origin, a unit neck radius
  // of .27. The jaws can close around a pearl of light.
  function head({ jaw = 0.42, pearl: orb = 0, light = aqua } = {}) {
    const rows = [
      // z, half-width, crown, palate
      [-0.16, 0.262, 0.27, -0.265],
      [0.02, 0.305, 0.33, -0.225],
      [0.17, 0.335, 0.378, -0.13],
      [0.3, 0.318, 0.366, -0.075],
      [0.43, 0.258, 0.29, -0.055],
      [0.57, 0.205, 0.222, -0.05],
      [0.72, 0.183, 0.194, -0.052],
      [0.86, 0.192, 0.206, -0.066],
      [0.965, 0.172, 0.186, -0.078],
      [1.03, 0.118, 0.125, -0.06],
      [1.058, 0.06, 0.07, -0.03],
      [1.063, 0.004, 0.02, 0.01],
    ];
    const skull = new T.CatmullRomCurve3(rows.map((a) => V3(a[1], a[2], a[3])));
    const depth = new T.CatmullRomCurve3(rows.map((a) => V3(a[0], 0, 0)));
    const jowl = (t) => {
      const a = skull.getPoint(t);
      return [depth.getPoint(t).x, a.x, a.y, a.z];
    };
    const hide = (u, t) => {
      const [z, w, top, low] = jowl(t),
        a = u * tau;
      const s = sin(a),
        c = cos(a);
      const x = w * Math.sign(s) * abs(s) ** 0.84;
      let y = c > 0 ? top * c ** 0.8 : low * abs(c) ** 0.55;
      // brow shelf, cheek and nostril swellings
      const brow = exp(-(((z - 0.25) / 0.13) ** 2)) * exp(-(((abs(s) - 0.78) / 0.2) ** 2)) * (c > 0 ? 1 : 0);
      const nose = exp(-(((z - 0.92) / 0.07) ** 2)) * exp(-(((abs(s) - 0.55) / 0.22) ** 2)) * (c > 0 ? 1 : 0);
      y += 0.062 * brow + 0.042 * nose;
      const under = c < -0.3;
      return [
        x * (1 + 0.08 * brow),
        y,
        z,
        under ? mix(wine, umber, 0.4) : mix(copper, brass, 0.25 + 0.5 * max(0, c)),
        under
          ? 0.6
          : 0.9 +
            0.25 * brow +
            0.2 * nose -
            0.34 * exp(-(((abs(s) - 0.97) / 0.05) ** 2)) * (z > 0.35 ? 1 : 0),
      ];
    };
    sheet(28, 34, hide);
    // Small shields over the poll and cheeks, thinning towards the muzzle.
    for (const s of sides)
      for (let j = 0; j < 9; j++)
        for (let i = 0; i < 4; i++) {
          const t = 0.055 + j * 0.07,
            a = s * (0.075 + 0.042 * (i + 0.5 * (j % 2))),
            w = 0.034 - 0.0011 * j;
          if ((t > 0.28 && t < 0.5 && i > 1) || (t > 0.5 && i > 2)) continue;
          const age = random(),
            tone = mix(mix(copper, brass, rand(0.2, 0.8)), patina, age > 0.85 ? 0.5 : 0);
          const spot = (dt, da, h, c, l) => {
            const o = hide(a + da * w, min(1, max(0, t + dt * 0.052)));
            const m = V3(o[0], o[1] + 0.02, 0).normalize();
            return put(o[0] + m.x * h, o[1] + m.y * h, o[2], c, l, m.x + da * 0.35, m.y, -dt * 0.35);
          };
          const k = spot(0, 0, 0.022, tone, 1.15),
            dark = mix(tone, umber, 0.5);
          const ring = [
            spot(0.7, 0, 0.004, dark, 0.7),
            spot(0.2, -0.5, 0.006, dark, 0.85),
            spot(-0.5, -0.34, 0.012, tone, 1),
            spot(-0.86, 0, 0.022, mix(tone, gold, 0.6), 1.3),
            spot(-0.5, 0.34, 0.012, tone, 1),
            spot(0.2, 0.5, 0.006, dark, 0.85),
          ];
          ring.forEach((e, n) => tri(k, ring[(n + 1) % 6], e));
        }
    // Bridge plates climb from the nose to the crown.
    for (let i = 0; i < 7; i++) {
      const t = 0.86 - i * 0.102,
        [z, w, top] = jowl(t),
        k = 0.4 + (0.6 * i) / 6;
      at(0, top - 0.012, z, () =>
        sheet(
          6,
          3,
          (u, v) => {
            const x = (u - 0.5) * 0.3 * k * (1 - 0.55 * v),
              h = 1 - (2 * u - 1) ** 2;
            return [
              x,
              0.038 * k + 0.05 * k * h * (0.4 + 0.6 * v),
              0.09 - 0.19 * v,
              mix(copper, gold, 0.3 + 0.6 * v),
              0.85 + 0.4 * v,
            ];
          },
          V3(0, 1, 0),
        ),
      );
    }
    for (const s of sides)
      at(
        0,
        0,
        0,
        () => {
          // Eye, heavy lid and swept brow blade.
          ball(umber, 0.258, 0.182, 0.335, 0.08, 0.072, 0.108, 12, () => 0.5);
          ball(light, 0.283, 0.208, 0.362, 0.075, 0.058, 0.092, 12);
          ball(night, 0.331, 0.23, 0.412, 0.019, 0.056, 0.03, 10);
          rod(
            [
              [0.36, 0.17, 0.17],
              [0.325, 0.285, 0.27],
              [0.235, 0.3, 0.42],
              [0.14, 0.235, 0.56],
            ],
            (t) => 0.018 + 0.03 * sin(PI * min(1, 0.15 + t * 0.85)),
            brass,
            7,
            8,
          );
          ball(umber, 0.085, 0.186, 0.985, 0.026, 0.02, 0.034, 8, () => 0.4);
          // Main horn with raised rings, then two short ones behind the cheek.
          const ring = (t) => 1 + 0.13 * cos(t * 44) * (1 - t);
          rod(
            [
              [0.15, 0.3, 0.05],
              [0.235, 0.5, -0.16],
              [0.315, 0.62, -0.48],
              [0.31, 0.84, -0.82],
            ],
            (t) => (0.082 * (1 - t) ** 0.75 + 0.006) * ring(t),
            (t) => mix(umber, ivory, ease(0.05, 0.85, t)),
            9,
            30,
          );
          rod(
            [
              [0.27, 0.16, 0.02],
              [0.4, 0.2, -0.17],
              [0.47, 0.33, -0.4],
            ],
            (t) => 0.05 * (1 - t) + 0.005,
            (t) => mix(bronze, ivory, t),
            7,
            8,
          );
          rod(
            [
              [0.25, -0.12, 0.12],
              [0.36, -0.2, -0.02],
              [0.44, -0.2, -0.22],
            ],
            (t) => 0.043 * (1 - t) + 0.005,
            (t) => mix(bronze, ivory, t),
            7,
            7,
          );
          // Ribbed cheek fan.
          const ribs = 5,
            tip = (i) => {
              const a = -0.75 + i * 0.4;
              return [
                0.27 + 0.42 * cos(a * 0.5) * (1 - 0.08 * i),
                0.02 + 0.43 * sin(a),
                -0.2 - 0.32 * cos(a),
              ];
            };
          for (const f of sides)
            sheet(
              ribs * 4 - 4,
              3,
              (u, v, i) => {
                const j = min(ribs - 2, floor(i / 4)),
                  k = i / 4 - j,
                  A = tip(j),
                  B = tip(j + 1),
                  r = v * (1 - 0.2 * sin(PI * k));
                const o = [0.27, 0.02 + 0.1 * (u - 0.5), -0.04];
                return [
                  ...o.map((e, m) => lerp(e, lerp(A[m], B[m], k), r) + (m === 2 ? f * 0.009 : 0)),
                  mix(wine, coral, 0.15 + 0.85 * v),
                  0.7 + 0.45 * v,
                ];
              },
              V3(0.25 * f, 0.1 * f, f),
            );
          for (let i = 0; i < ribs; i++)
            rod(
              [
                [0.27, 0.02 + 0.025 * (i - 2), -0.04],
                tip(i).map((e, m) => lerp([0.27, 0.02, -0.04][m], e, 1.08)),
              ],
              (t) => 0.02 - 0.014 * t,
              (t) => mix(brass, gold, t),
              5,
              3,
            );
          // Barbels trail from the muzzle.
          rod(
            [
              [0.13, 0.06, 0.95],
              [0.25, 0.02, 0.985],
              [0.36, 0.02, 0.9],
              [0.44, 0.09, 0.68],
              [0.51, 0.0, 0.42],
              [0.63, 0.08, 0.16],
            ],
            (t) => 0.024 * (1 - t) + 0.005,
            (t) => mix(copper, gold, t),
            7,
            24,
          );
          for (let i = 0; i < 7; i++) {
            const z = 0.97 - i * 0.087,
              fang = i === 1,
              w = jowl(ease(0, 1, 0) + lerp(0.86, 0.43, i / 6))[1] * 0.87;
            tooth(i ? w : 0.085, -0.045, z, fang ? 0.15 : 0.062 + 0.015 * (i % 2), 1);
          }
        },
        { flip: s < 0 },
      );
    // Lower jaw, hinged below the ears, with tongue and beard.
    at(
      0,
      -0.115,
      0.06,
      () => {
        sheet(20, 18, (u, t) => {
          const a = u * tau,
            c = cos(a),
            s = sin(a),
            z = -0.1 + 1.0 * t;
          const w =
            lerp(0.29, 0.135, t ** 0.7) * (t > 0.88 ? Math.sqrt(max(0, 1 - ((t - 0.88) / 0.121) ** 2)) : 1);
          const y = c > 0 ? 0.035 * c : -(0.135 - 0.055 * t) * abs(c) ** 0.7;
          return [
            w * Math.sign(s) * abs(s) ** 0.8,
            y,
            z,
            c > 0.2 ? mix(wine, umber, 0.35) : mix(copper, gold, 0.28),
            c > 0.2 ? 0.62 : 0.95,
          ];
        });
        sheet(
          6,
          10,
          (u, t) => [
            (u - 0.5) * 0.17 * (1 - 0.4 * t),
            0.05 + 0.05 * sin(PI * u) + 0.07 * t * t,
            0.1 + 0.6 * t,
            mix(wine, coral, 0.6),
            0.9,
          ],
          V3(0, 1, 0),
        );
        for (const s of sides)
          at(
            0,
            0,
            0,
            () => {
              for (let i = 0; i < 6; i++)
                tooth(lerp(0.09, 0.2, i / 5), 0.02, 0.84 - 0.1 * i, i === 1 ? 0.12 : 0.06, -1);
              rod(
                [
                  [0.09, -0.09, 0.62],
                  [0.12, -0.2, 0.56],
                  [0.11, -0.33, 0.42],
                ],
                (t) => 0.03 * (1 - t) + 0.004,
                (t) => mix(bronze, coral, t),
                5,
                6,
              );
            },
            { flip: s < 0 },
          );
        rod(
          [
            [0, -0.08, 0.74],
            [0, -0.24, 0.73],
            [0, -0.42, 0.56],
          ],
          (t) => 0.04 * (1 - t) + 0.004,
          (t) => mix(bronze, coral, t),
          6,
          7,
        );
      },
      { pitch: jaw },
    );
    if (orb) ball((h) => mix(light, glare, 0.5 + 0.5 * h), 0, -0.19 - 0.12 * orb, 0.76, orb, orb, orb, 18);
    function tooth(x, y, z, h, s) {
      const k = put(x, y - s * h, z - 0.02, ivory, 1.3, 0, -s, 0.2);
      let last;
      for (let i = 0; i <= 5; i++) {
        const a = (tau * i) / 5,
          e = put(x + 0.024 * cos(a), y + s * 0.01, z + 0.028 * sin(a), ivory, 0.82, cos(a), 0, sin(a));
        if (i) s > 0 ? tri(k, last, e) : tri(k, e, last);
        last = e;
      }
    }
  }

  // ---- shared furniture --------------------------------------------------
  // Bronze talons closed on a drop of sea light: broad and blue above, white
  // where it meets its cup, like the lamps in the original hall.
  function clasp(size = 1, claws = 4, yaw = 0.5) {
    at(
      0,
      0,
      0,
      () => {
        turn(
          [
            [0.2, 0, umber, 0.6],
            [0.25, 0.03, bronze],
            [0.255, 0.07, brass, 1.15],
            [0.17, 0.11, copper, 0.8],
            [0.13, 0.17, bronze, 0.7],
          ],
          20,
        );
        const facets = [
          [0.05, 0.13, glare],
          [0.12, 0.24, glare],
          [0.235, 0.44, mix(aqua, glare, 0.55)],
          [0.215, 0.56, aqua],
          [0.09, 0.73, mix(aqua, 0x2f8cc0, 0.5)],
          [0, 0.79, aqua],
        ];
        for (let j = 1; j < facets.length; j++)
          for (let i = 0; i < 8; i++) {
            const [r, y, c] = facets[j - 1],
              [R, Y, D] = facets[j],
              a = (tau * (i + (j % 2) * 0.5)) / 8,
              b = a + tau / 8,
              m = (a + b) / 2;
            const l = 0.82 + (0.3 * ((i * 5 + j * 3) % 4)) / 3,
              e = Y - y ? (r - R) / (Y - y) : 0;
            const at = (rr, yy, aa, cc) => put(rr * cos(aa), yy, rr * sin(aa), cc, l, cos(m), e, sin(m));
            const k = [at(r, y, a, c), at(r, y, b, c), at(R, Y, b, D), at(R, Y, a, D)];
            quad(k[0], k[3], k[2], k[1]);
          }
        for (let i = 0; i < claws; i++)
          at(
            0,
            0,
            0,
            () => {
              rod(
                [
                  [0.17, 0.06, 0],
                  [0.31, 0.19, 0],
                  [0.305, 0.42, 0],
                  [0.23, 0.6, 0],
                  [0.13, 0.665, 0],
                ],
                (t) => 0.043 * (1 - t) ** 0.6 + 0.007,
                (t) => mix(bronze, gold, ease(0.35, 1, t)),
                7,
                12,
              );
              ball(brass, 0.315, 0.3, 0, 0.042, 0.055, 0.05, 8);
            },
            { yaw: yaw + (tau * i) / claws },
          );
      },
      { scale: size },
    );
  }
  function column(x, z, top, r, foot = sea - 0.4) {
    const rows = [
      [r * 1.5, top - 0.13, bronze, 0.7, 0],
      [r * 1.5, top - 0.06, brass, 1.1, 0],
      [r * 1.36, top, copper, 1, 0],
      [r * 0.9, top + 0.004, umber, 0.8, 0],
      [0, top + 0.005, umber, 0.8, 0],
    ];
    turn(rows, 28, x, z);
    turn(
      [
        [r, top - 0.52, slate, 0.75, 0],
        [r * 1.1, top - 0.43, bronze, 0.8, 0],
        [r * 1.18, top - 0.37, brass, 1, 0],
        [r * 1.07, top - 0.32, copper, 0.7, 0],
        [r * 1.2, top - 0.2, bronze, 0.75, 0],
        [r * 1.5, top - 0.13, bronze, 0.9, 0],
      ],
      28,
      x,
      z,
    );
    const shaft = [];
    for (let i = 0; i <= 9; i++)
      shaft.push([
        r * (1.08 - (0.08 * i) / 9),
        lerp(foot, top - 0.52, i / 9),
        mix(steel, slate, i / 9),
        0.95,
        i === 9 ? 0 : 1,
      ]);
    turn(shaft, 64, x, z, 16, 0.12);
    for (const y of [top - 2.2, top - 4.2]) {
      turn(
        [
          [r * 1.01, y - 0.16, umber, 0.6],
          [r * 1.2, y - 0.11, bronze, 0.8],
          [r * 1.24, y, brass, 1.05],
          [r * 1.2, y + 0.1, copper, 0.9],
          [r * 1.01, y + 0.15, umber, 0.6],
        ],
        28,
        x,
        z,
      );
      for (let i = 0; i < 8; i++) {
        const a = (tau * i) / 8;
        ball(coral, x + r * 1.24 * cos(a), y, z + r * 1.24 * sin(a), 0.045, 0.06, 0.045, 8);
      }
    }
  }

  function tileScale() {
    const tone = mix(mix(jade, 0x1d6272, random()), aqua, rand(0, 0.14));
    const k = put(0, 0.065, -0.02, tone, 1.15, 0, 0.95, 0.3),
      l = put(0, 0.075, 0.16, mix(tone, gold, 0.5), 1.2, 0, 0.8, 0.6);
    let last;
    for (let e = 0; e <= 8; e++) {
      const a = (PI * e) / 8,
        m = put(0.134 * cos(a), 0.01, 0.2 * sin(a) - 0.02, tone, 0.66, cos(a) * 0.6, 0.7, sin(a) * 0.5);
      if (e) tri(e > 2 && e < 7 ? l : k, last, m);
      last = m;
    }
    tri(k, l, last - 6);
    tri(k, last - 2, l);
  }

  // ---- the causeway ------------------------------------------------------
  // The common procession runner: 1.8 tiles of brass with chevron edges.
  // This hall engraves its field with scales instead of the plain planish.
  function runner(z0, z1, step = 0) {
    const long = z1 - z0;
    flat(mid, step, (z0 + z1) / 2, () => {
      cut(umber, 0.002, rect(0, 0, 1.8, long));
      for (const s of sides) {
        cut(gold, 0.004, rect(s * 0.884, 0, 0.032, long), 0.95);
        cut(brass, 0.004, rect(s * 0.652, 0, 0.026, long), 0.95);
        const n = round(long / 0.27),
          h = long / n;
        for (let i = 0; i < n; i++) {
          const y = -long / 2 + i * h,
            a = s * 0.672,
            b = s * 0.862,
            m = (a + b) / 2;
          const c = i % 2 ? gold : copper;
          cut(
            c,
            0.005,
            [
              [a, y + 0.02],
              [m, y + h * 0.52],
              [b, y + 0.02],
              [b, y + h * 0.46],
              [m, y + h * 0.96],
              [a, y + h * 0.46],
            ],
            i % 2 ? 1 : 0.92,
          );
        }
      }
      const w = 0.2125,
        d = 0.148,
        rows = floor(long / d);
      for (let j = 0; j < rows; j++) {
        const y = long / 2 - (j + 0.55) * (long / rows),
          odd = j % 2;
        for (let i = 0; i < (odd ? 7 : 6); i++) {
          const x = (i - (odd ? 3 : 2.5)) * w,
            L = max(-0.638, x - w / 2),
            R = min(0.638, x + w / 2);
          // The brass cools to wave enamel beneath the Champion's arch.
          const z = (z0 + z1) / 2 - y;
          const tide = ease(11, 2, z + 0.68 * cos(5 * x + 0.6 * z));
          const brassTone = mix(0xb87527, 0xe0a03c, random());
          const enamel = mix(0x105178, 0x33babc, 0.24 + 0.24 * cos(5 * x - z));
          const worn = mix(brassTone, patina, ease(0, 0.56, tide) * 0.78);
          const tone = mix(worn, enamel, ease(0.42, 1, tide));
          const base = P.length / 3;
          put(x, y + 0.1, 0.005, mix(tone, umber, 0.55), 0.8);
          for (let k = 0; k <= 8; k++) {
            const a = PI + (PI * k) / 8,
              u = min(R, max(L, x + cos(a) * w * 0.49));
            put(
              u,
              y + 0.02 + sin(a) * 0.1,
              0.0062 - 0.002 * sin(a),
              k > 2 && k < 7 ? mix(tone, mix(gold, seafoam, tide), 0.32) : tone,
              1.05,
            );
          }
          put(R, y + 0.1, 0.005, mix(tone, umber, 0.5), 0.8);
          const count = P.length / 3 - base;
          const left = put(L, y + 0.1, 0.005, mix(tone, umber, 0.5), 0.8);
          tri(base, left, base + 1);
          for (let k = 1; k < count - 1; k++) tri(base, base + k, base + k + 1);
        }
      }
    });
  }
  // A serpent swallowing its tail around an enamel sea.
  function ouroboros(z, r, tone = jade) {
    flat(mid, 0.009, z, () => {
      band(umber, 0, 0, r, 0, tau, 56);
      band(gold, 0.0015, r * 0.945, r * 0.985, 0, tau, 56);
      band(tone, 0.0015, 0, r * 0.9, 0, tau, 56, 0.8);
      for (let i = 0; i < 24; i++) {
        const a = (tau * i) / 24;
        cut(
          i % 2 ? gold : coral,
          0.003,
          [-0.075, 0, 0.075].map((e, k) => [
            r * (k === 1 ? 0.885 : 0.82) * cos(a + e),
            r * (k === 1 ? 0.885 : 0.82) * sin(a + e),
          ]),
        );
      }
      const R = r * 0.6;
      let last;
      for (let i = 0; i <= 64; i++) {
        const t = i / 64,
          a = half + 0.42 + t * (tau - 0.5),
          w = r * 0.135 * ease(0, 0.34, t) * (1 - 0.25 * ease(0.85, 1, t));
        const e = R + r * 0.03 * sin(t * 26);
        const k = put((e - w) * cos(a), (e - w) * sin(a), 0.0045, copper, 0.85);
        put(e * cos(a), e * sin(a), 0.0045, i % 2 ? gold : brass, 1.12);
        put((e + w) * cos(a), (e + w) * sin(a), 0.0045, bronze, 0.9);
        if (i) {
          quad(last, last + 1, k + 1, k);
          quad(last + 1, last + 2, k + 2, k + 1);
        }
        last = k;
      }
      at(
        R * cos(half - 0.1),
        R * sin(half - 0.1),
        0.006,
        () => {
          cut(
            gold,
            0,
            [
              [-0.29, 0.02],
              [-0.05, 0.17],
              [0.12, 0.3],
              [0.09, 0.15],
              [0.24, 0.11],
              [0.36, 0.0],
              [0.17, -0.02],
              [0.3, -0.1],
              [0.12, -0.15],
              [-0.06, -0.11],
              [-0.24, -0.13],
            ].map(([x, y]) => [-x * r, y * r]),
          );
          cut(
            night,
            0.0015,
            [
              [0.05, 0.06],
              [0.13, 0.075],
              [0.09, 0.02],
            ].map(([x, y]) => [-x * r, y * r]),
          );
        },
        { roll: 0.05 },
      );
      // Breaking waves in the eye of the ring.
      for (let j = 0; j < 3; j++)
        for (let i = 0; i < 3 + (j % 2); i++) {
          const x = (i - (2 + (j % 2)) / 2) * r * 0.24,
            y = (1 - j) * r * 0.17;
          at(x, y, 0.003, () => band(frost, 0, r * 0.078, r * 0.1, 0.12 * PI, 0.95 * PI, 8));
        }
    });
  }

  // Pale planks either side of the brass, as on the cartridge.
  block(navy, 2.5, 7.5, -0.5, -0.012, 4.4, 34.5, 0.02, 0.8);
  for (let j = 0; j < 60; j++) {
    const z = 4.5 + j * 0.5;
    for (const s of sides) {
      const split = j % 2 ? 0.29 : 0.4;
      for (const [a, b] of [
        [0.915, 0.915 + split - 0.012],
        [0.915 + split + 0.012, 1.6],
      ]) {
        const tone = mix(mix(pearl, steel, rand(0.08, 0.42)), frost, rand(0, 0.35));
        const x0 = min(mid + s * a, mid + s * b),
          x1 = max(mid + s * a, mid + s * b);
        block(tone, x0, x1, -0.02, 0.002, z + 0.016, z + 0.484, 0.014, rand(0.88, 1.05));
      }
    }
  }
  runner(4.5, 34.5);
  for (const z of [10, 17, 24, 31]) ouroboros(z, 0.62, z % 2 ? jade : wine);
  finish("Causeway • pearl planks and the brass runner");

  // Kerbs with a brass bead, enamel studs and a light under every hump.
  for (const s of sides)
    at(
      mid,
      0,
      0,
      () => {
        for (let j = 0; j < 29; j++) {
          const z = 5 + j;
          block(
            mix(slate, steel, rand(0.1, 0.5)),
            1.62,
            2.44,
            -0.4,
            0.15,
            z - 0.492,
            z + 0.492,
            0.045,
            rand(0.9, 1.05),
          );
          block(brass, 1.575, 1.625, -0.02, 0.06, z - 0.5, z + 0.5, 0.012);
          block(bronze, 2.44, 2.58, -0.32, 0.04, z - 0.5, z + 0.5, 0.03);
          for (const o of [-0.25, 0.25]) {
            at(1.62, 0.085, z + o, () => ball(coral, 0, 0, 0, 0.025, 0.042, 0.042, 8));
            at(2.55, 0.035, z + o, () => ball(gold, 0, 0, 0, 0.05, 0.045, 0.05, 8));
          }
        }
        for (let i = 0; first + i * wave < 33.5; i++)
          at(1.98, 0.15, first + i * wave, () => {
            turn(
              [
                [0.32, 0, umber, 0.6],
                [0.33, 0.025, brass, 1.1],
                [0.27, 0.04, bronze, 0.8],
                [0.235, 0.041, aqua, 1],
                [0.2, 0.13, mix(aqua, glare, 0.6), 1],
                [0.1, 0.18, glare, 1],
                [0, 0.19, glare, 1],
              ],
              18,
            );
            for (let k = 0; k < 6; k++)
              at(
                0,
                0,
                0,
                () =>
                  rod(
                    [
                      [0.32, 0.01, 0],
                      [0.27, 0.13, 0],
                      [0.14, 0.2, 0],
                    ],
                    (t) => 0.03 - 0.02 * t,
                    gold,
                    5,
                    5,
                  ),
                { yaw: (tau * k) / 6 },
              );
          });
      },
      { flip: s < 0 },
    );
  finish("Causeway • kerbs and footlights");
  // Bellies over a footlight take its colour directly.
  footlit = true;

  // The balustrades. Each back stays outboard of the lane and below 1.4, so
  // nothing on the landing or the bridge is hidden by a crest or a horn.
  for (const s of sides)
    at(
      mid,
      0,
      0,
      () => {
        const path = [];
        // Tail wound on the south terrace.
        for (let i = 0; i <= 11; i++) {
          const a = (i / 11) * 2.9 * PI + 0.35,
            r = 0.28 + (0.95 * i) / 11;
          path.push([3.55 - r * cos(a), 0.17 + 0.02 * i, 36.55 + r * sin(a) * 0.82]);
        }
        path.push([2.12, 0.52, 34.8]);
        for (let z = 34; z > 6.2; z -= wave / 8)
          path.push([2.09 + 0.19 * sin(((z - first) * PI) / wave), 0.5 + 0.3 * crest(z), z]);
        // The neck lifts, turns back and faces the traveller.
        path.push(
          [2.1, 0.5, 5.75],
          [2.13, 0.58, 5.25],
          [2.13, 0.84, 4.98],
          [2.1, 1.05, 5.16],
          [2.07, 1.07, 5.46],
        );
        const thick = (t) => 0.215 * ease(-0.05, 0.3, t) + 0.028 - 0.012 * ease(0.93, 1, t);
        const pose = serpent(path, {
          rings: 520,
          radius: thick,
          side: V3(1, 0, 0),
          prone: 0.3,
          fin: 1.25,
          sail: 0.915,
          // Half a turn as the neck rears brings the crown upright again.
          twist: (t) => PI * ease(0.955, 0.988, t),
        });
        const m = new T.Matrix4().makeRotationX(-0.12);
        within(pose.clone().multiply(m), () =>
          at(0, 0, 0.02, () => head({ jaw: 0.5, pearl: 0.16 }), { scale: 0.82 }),
        );
      },
      { flip: s < 0 },
    );
  footlit = false;
  finish("Balustrades • bronze serpents");

  // ---- the drowned vault -------------------------------------------------
  // Caustics tighten into rings around each column and the coils.
  const eddies = lights
    .map(([x, z]) => [x, z, 1])
    .concat([
      [1, 28.6, 1.5],
      [11, 23, 1.2],
      [-1.2, 18, 1],
    ]);
  upglow = 0;
  sheet(
    118,
    272,
    (u, v) => {
      const x = lerp(west - 0.7, east + 0.7, u),
        z = lerp(4.4, 48, v);
      let warm = 0,
        swirl = 0;
      for (const [a, b, k] of eddies) {
        const d = hypot(x - a, z - b),
          g = k * exp((-d * d) / 3.4);
        warm += g;
        swirl += g * sin(d * 7.5 - Math.atan2(z - b, x - a) * 2);
      }
      const a = x * 1.35 + 0.8 * sin(z * 0.83),
        b = z * 1.22 + 0.9 * sin(x * 0.94 + 1);
      const web = 1 - min(1, abs(sin(a + 0.7 * sin(b)) + cos(b * 0.93 - 0.6 * sin(a * 1.2))) * 0.95);
      const glow = min(1, warm) * 0.62 + 0.3,
        fade = 1 - 0.75 * ease(33, 44, z);
      const c = mix(0x06304a, 0x0c93a0, min(1, glow * (0.5 + 0.5 * web) + 0.12 * swirl));
      c.lerp(aqua, 0.62 * web * web * glow + 0.14 * max(0, swirl));
      return [x, sea + 0.12 * web + 0.1 * swirl, z, c, 1.25 * fade];
    },
    V3(0, 1, 0),
  );
  upglow = 1;
  finish("Vault • luminous sea");

  for (const [x, z] of lights) {
    column(x, z, -0.28, 0.36);
    at(x, -0.28, z, () => clasp(1.25, 4, 0.785));
  }
  // Two broken shafts south of the lights leave room for the old one's head.
  column(9, 28.4, -1.5, 0.4);
  at(9, -1.5, 28.4, () => clasp(1.35, 5));
  column(9.1, 32.4, -2.7, 0.4);
  at(9.1, -2.7, 32.6, () => clasp(1.35, 5));
  finish("Vault • fluted columns clasping sea lights");

  const old = serpent(
    [
      [9.2, -6.4, 11.6],
      [11.2, -4.8, 13.6],
      [9.4, -3.5, 16],
      [5, -3.2, 16.3],
      [1.2, -2.7, 16],
      [-1.2, -2.7, 18.1],
      [0.8, -2.9, 20.4],
      [5, -3.4, 20.7],
      [8.9, -2.7, 20.8],
      [11.2, -2.6, 23.1],
      [9.2, -2.9, 25.6],
      [5, -3.4, 26.3],
      [1.6, -3.2, 25.9],
      [-0.9, -2.8, 26.7],
      [-1.7, -2.1, 28.4],
      [-1, -1.45, 29.8],
      [0.1, -1.2, 30.5],
      [0.62, -1.2, 31.1],
    ],
    {
      rings: 420,
      radius: (t) => 0.84 * ease(-0.03, 0.28, t) * (1 - 0.26 * ease(0.82, 1, t)) + 0.05,
      seg: 26,
      across: 11,
      fin: 0.8,
    },
  );
  within(old, () => at(0, 0, 0, () => head({ jaw: 0.3 }), { scale: 2.15, yaw: -0.5, pitch: -0.1 }));
  finish("Vault • the old serpent");

  // ---- retaining walls ---------------------------------------------------
  for (const s of sides)
    at(
      mid,
      0,
      0,
      () => {
        const X = east - mid;
        for (let j = 0; j < 15; j++) {
          const z = 5.6 + j * 2.8;
          const dim = 1 - 0.72 * ease(34, 44, z);
          sheet(
            4,
            9,
            (u, v) => {
              const y = lerp(sea - 0.2, 0.3, v);
              return [
                X + 0.3 + 0.12 * sin(PI * u),
                y,
                z + (u - 0.5) * 2.8,
                mix(navy, slate, 0.35 + 0.3 * ((j + round(v * 9)) % 2)),
                dim * (0.72 + 0.3 * sin(PI * u)),
              ];
            },
            V3(-1, 0, 0),
          );
          const shaft = [];
          for (let i = 0; i <= 6; i++)
            shaft.push([0.4, lerp(sea - 0.2, -0.1, i / 6), mix(steel, slate, 0.4), dim]);
          turn(shaft, 40, X + 0.22, z, 10, 0.13);
          for (const y of [-0.1, -2.9])
            turn(
              [
                [0.4, y - 0.15, umber, dim * 0.6],
                [0.53, y - 0.09, bronze, dim],
                [0.55, y, brass, dim * 1.1],
                [0.4, y + 0.12, copper, dim],
              ],
              20,
              X + 0.22,
              z,
            );
          block(mix(slate, steel, 0.4), X - 0.35, X + 0.9, 0.02, 0.42, z - 1.39, z + 1.39, 0.07, dim);
          for (let i = 0; i < 3; i++)
            for (const o of sides)
              block(
                mix(slate, mix(steel, pearl, rand(0, 0.4)), rand(0.2, 0.6)),
                X + 0.92 + i * 1.8,
                X + 2.7 + i * 1.8,
                0.1,
                0.36,
                z + o * 0.7 - 0.69,
                z + o * 0.7 + 0.69,
                0.04,
                dim * (0.95 - 0.13 * i),
              );
          block(brass, X - 0.42, X - 0.32, 0.1, 0.24, z - 1.4, z + 1.4, 0.03, dim);
          at(X + 0.22, 0.42, z, () => {
            if (j < 11) clasp(0.85);
          });
          // Scale-shaped bronze lunettes in every second bay.
          if (j % 2 === 0)
            at(
              X + 0.27,
              -2.2,
              z + 1.4,
              () => {
                band(bronze, 0.02, 0.5, 0.62, 0, tau, 28);
                band(gold, 0.05, 0.56, 0.59, 0, tau, 28);
                band(patina, 0.01, 0, 0.5, 0, tau, 28, 0.7);
                for (let k = 0; k < 7; k++)
                  cut(
                    k % 2 ? brass : copper,
                    0.04,
                    [
                      [0, 0],
                      [0.46 * cos(0.4 + k * 0.39), 0.46 * sin(0.4 + k * 0.39)],
                      [0.46 * cos(0.72 + k * 0.39), 0.46 * sin(0.72 + k * 0.39)],
                    ].map(([x, y]) => [x, y - 0.1]),
                  );
              },
              { yaw: -half },
            );
        }
      },
      { flip: s < 0 },
    );
  finish("Vault • retaining walls");

  // ---- landing -----------------------------------------------------------
  block(navy, mid - far, mid + far, -0.9, -0.014, 1, 4.52, 0.01, 0.8);
  for (let j = 0; j < 4; j++) {
    const z = 2.5 + j * 0.5,
      tone = j < 2 ? seafoam : pearl;
    for (let i = -13; i < 27; i++) {
      const x = i * 0.75 + (j % 2 ? 0.375 : 0),
        a = max(mid - far, x),
        b = min(mid + far, x + 0.75);
      for (const [l, r] of [
        [a, min(b, mid - 0.92)],
        [max(a, mid + 0.92), b],
      ])
        if (r - l > 0.05)
          block(
            mix(mix(tone, steel, rand(0, 0.24)), frost, rand(0, 0.3)),
            l + 0.012,
            r - 0.012,
            -0.02,
            0.002,
            z + 0.012,
            z + 0.488,
            0.014,
            rand(0.9, 1.04),
          );
    }
  }
  runner(0.72, 4.5);
  for (const s of sides)
    flat(mid + (s * (far + 0.94)) / 2, 0.006, 2.62, () => {
      cut(bronze, 0, rect(0, 0, far - 0.94, 0.13));
      cut(gold, 0.003, rect(0, 0, far - 0.96, 0.045));
    });
  for (const s of sides)
    flat(mid + s * (1.0 + 6.75), 0.006, 4.36, () => {
      cut(bronze, 0, rect(0, 0, 13.5, 0.15));
      for (let i = 0; i < 62; i++)
        cut(i % 2 ? gold : coral, 0.003, [
          [-6.66 + i * 0.216, -0.055],
          [-6.55 + i * 0.216, 0.055],
          [-6.44 + i * 0.216, -0.055],
        ]);
    });
  ouroboros(3.5, 0.84, jade);
  finish("Landing • sea-green and pearl courses");

  // Its face falls into the vault: a carved lip, serpent-scale frieze,
  // pilasters and four fountains.
  for (const s of sides)
    at(
      mid,
      0,
      0,
      () => {
        const X = east - mid;
        block(steel, 1.55, X, -0.32, 0.0, 4.5, 5.22, 0.06, 1);
        block(brass, 1.55, X, -0.5, -0.3, 4.5, 5.14, 0.04, 0.95);
        block(slate, 1.55, X, sea - 0.3, -0.5, 4.3, 4.9, 0.01, 0.9);
        for (let i = 0; i < 44; i++)
          at(1.72 + i * 0.155, -0.4, 5.14, () => ball(gold, 0, 0, 0, 0.055, 0.055, 0.04, 8));
        for (let j = 0; j < 5; j++)
          for (let i = 0; i < 20; i++) {
            const x = 1.78 + i * 0.345 + (j % 2) * 0.17,
              y = -0.62 - j * 0.2;
            if (x > X - 0.1) continue;
            at(x, y, 4.91, () => {
              const tone = mix(random() > 0.75 ? patina : bronze, brass, rand(0.05, 0.5)),
                k = put(0, -0.04, 0.06, mix(tone, gold, 0.3), 1.15);
              let last;
              for (let e = 0; e <= 9; e++) {
                const a = PI + (PI * e) / 9,
                  m = put(0.172 * cos(a), 0.2 * sin(a), 0.012, tone, 0.75, cos(a) * 0.6, sin(a) * 0.6, 0.7);
                if (e) tri(k, last, m);
                last = m;
              }
              tri(k, last, last - 9);
            });
          }
        for (const x of [2.1, 5.0, 7.6]) {
          const shaft = [];
          for (let i = 0; i <= 5; i++)
            shaft.push([0.27, lerp(sea - 0.2, -1.75, i / 5), mix(steel, slate, 0.3), 1]);
          turn(shaft, 40, x, 4.92, 10, 0.13);
          turn(
            [
              [0.27, -1.78, umber, 0.6],
              [0.38, -1.68, bronze],
              [0.42, -1.6, brass, 1.1],
              [0.36, -1.52, copper, 0.9],
            ],
            20,
            x,
            4.92,
          );
        }
        // Falls broaden and break white where the light rises through them.
        for (const [x, w] of [
          [3.55, 0.42],
          [6.3, 0.4],
        ]) {
          at(x, -1.72, 5.0, () => {
            turn(
              [
                [0, -0.2, umber],
                [0.2, -0.16, bronze, 0.8],
                [0.33, 0, copper, 0.9],
                [0.37, 0.05, gold, 1.1],
                [0.3, 0.06, brass, 0.9],
                [0.24, 0.0, umber, 0.6],
              ],
              24,
            );
          });
          upglow = 0;
          sheet(
            14,
            26,
            (u, v) => {
              const y = lerp(-1.62, sea + 0.05, v),
                g = 0.5 + 0.5 * sin(u * 31 + 2 * sin(u * 9)) * cos(v * 5 + u * 14);
              const c = mix(
                mix(0x1f9fb0, aqua, 0.25 + 0.5 * g),
                glare,
                0.75 * ease(0.72, 1, v) * g + 0.3 * ease(0.12, 0, v),
              );
              return [
                x + (u - 0.5) * w * (1.2 + 0.9 * v),
                y,
                5.18 + 0.5 * Math.sqrt(v) + 0.07 * g + 0.1 * sin(PI * u),
                c,
                0.95,
              ];
            },
            V3(0, 0, 1),
          );
          for (let i = 0; i < 13; i++)
            ball(
              (h) => mix(aqua, glare, 0.5 + 0.5 * h),
              x + rand(-0.65, 0.65),
              sea + rand(0, 0.22),
              5.75 + rand(-0.25, 0.5),
              rand(0.1, 0.24),
              rand(0.08, 0.2),
              rand(0.1, 0.2),
              8,
            );
          upglow = 1;
        }
      },
      { flip: s < 0 },
    );
  finish("Landing • frieze and fountains");

  // ---- Champion's door ---------------------------------------------------
  const face = 1.5,
    high = 5.1;
  const sconces = [2.3, 3.8, 4.7, 6.2, 7.1, 9.1, 11.4];
  // A breaking wave in the first bay. Each enamel rib returns into the
  // masonry on both sides, with the pearl arris turned into the light.
  function breaker(path, width) {
    const curve = new T.CatmullRomCurve3(path.map(([x, y]) => V3(x, y, 0)));
    sheet(
      6,
      32,
      (u, t, i) => {
        const p = curve.getPoint(t),
          d = curve.getTangent(t);
        const r = width * (0.035 + sin(PI * t) ** 0.7);
        const offset = (2 * u - 1) * r;
        const c = [navy, jade, seafoam, frost, gold, bronze, navy][i];
        return [
          p.x - d.y * offset,
          p.y + d.x * offset,
          face - 0.008 + (r + 0.045) * sin(PI * u),
          c,
          0.55 + 0.62 * t,
        ];
      },
      V3(0, 0, 1),
    );
  }
  for (const s of sides)
    at(
      mid,
      0,
      0,
      () => {
        const X = far;
        block(navy, 0.93, X, 0, 4.6, 1, face - 0.004, 0, 0.8);
        block(navy, 0, 0.94, 2.62, 4.6, 1, face - 0.004, 0, 0.8);
        // Ashlar panels between engaged fluted columns.
        for (let j = 0; j < 9; j++) {
          const y = 0.5 + j * 0.5;
          for (let i = -2; i < 20; i++) {
            const w = 0.75,
              a = 1.02 + i * w - (j % 2) * 0.37,
              l = max(j < 4 ? 1.02 : 0, a),
              r = min(X, a + w);
            if (r - l < 0.06) continue;
            at((l + r) / 2, y + 0.25, face, () => {
              const c = mix(0x2f5f86, 0x4687a6, rand(0, 0.75) * (0.45 + j * 0.07)),
                h = 0.238,
                k = (r - l) / 2 - 0.012,
                b = 0.035,
                L = rand(0.85, 1.05);
              const f = [
                  [-k, -h],
                  [k, -h],
                  [k, h],
                  [-k, h],
                ],
                g = [
                  [-k + b, -h + b],
                  [k - b, -h + b],
                  [k - b, h - b],
                  [-k + b, h - b],
                ];
              const stone = ([dx, dy], depth, light) => {
                const X = (l + r) / 2 + dx,
                  Y = y + 0.25 + dy;
                const lamp = min(...sconces.map((a) => abs(X - a)));
                const glow = exp(-3 * lamp * lamp - 1.4 * (Y - 0.92) ** 2);
                const blue = mix(navy, c, 0.28 + 0.54 * ease(1, 4, Y));
                return put(dx, dy, depth, mix(blue, aqua, 0.32 * glow), light);
              };
              const o = f.map((p) => stone(p, 0, 0.55 * L)),
                e = g.map((p) => stone(p, 0.04, L));
              quad(...e);
              for (let m = 0; m < 4; m++) quad(o[m], o[(m + 1) % 4], e[(m + 1) % 4], e[m]);
            });
          }
        }
        for (const x of [3.05, 5.45, 7.85, 10.25, 12.65]) {
          const rows = [];
          for (let i = 0; i <= 5; i++)
            rows.push([
              0.31 - (0.03 * i) / 5,
              lerp(0.75, 4.05, i / 5),
              mix(pearl, steel, 0.35),
              1,
              i === 5 ? 0 : 1,
            ]);
          turn(rows, 56, x, face + 0.12, 14, 0.12);
          turn(
            [
              [0.46, 0, navy, 0.7],
              [0.46, 0.42, slate, 0.9],
              [0.42, 0.46, brass, 1.1],
              [0.4, 0.55, bronze, 0.8],
              [0.36, 0.6, gold],
              [0.34, 0.7, copper, 0.9],
              [0.3, 0.76, umber, 0.6],
            ],
            28,
            x,
            face + 0.12,
          );
          // Capital of folded fins.
          turn(
            [
              [0.28, 4.03, umber, 0.6],
              [0.33, 4.08, gold, 1.1],
              [0.29, 4.14, bronze, 0.8],
              [0.32, 4.3, copper, 0.9],
              [0.46, 4.52, brass, 1.05],
              [0.48, 4.6, gold, 1.1],
              [0.3, 4.61, bronze],
            ],
            28,
            x,
            face + 0.12,
          );
          for (let i = 0; i < 7; i++)
            at(
              x,
              4.12,
              face + 0.12,
              () =>
                rod(
                  [
                    [0, 0, 0.3],
                    [0, 0.24, 0.36],
                    [0, 0.42, 0.55],
                    [0, 0.3, 0.62],
                  ],
                  (t) => 0.055 * (1 - t) + 0.012,
                  (t) => mix(coral, gold, t),
                  6,
                  8,
                ),
              { yaw: -1.35 + i * 0.45 },
            );
          for (let i = 0; i < 3; i++)
            at(x, 1.35 + i * 0.85, face + 0.12, () => {
              turn(
                [
                  [0.27, -0.09, umber, 0.6],
                  [0.34, -0.06, bronze],
                  [0.35, 0, brass, 1.1],
                  [0.34, 0.06, bronze],
                  [0.27, 0.09, umber, 0.6],
                ],
                24,
              );
              ball(coral, 0, 0, 0.35, 0.062, 0.062, 0.045, 10, (h) => 1 + 0.25 * h);
            });
        }
        // The plinth ledge and the row of lamps in front of it.
        block(slate, 1.35, X, 0, 0.34, face - 0.1, 2.38, 0.05, 1);
        block(brass, 1.35, X, 0.25, 0.3, face, 2.41, 0.012);
        breaker(
          [
            [3.53, 1.15],
            [4.34, 1.83],
            [4.8, 2.76],
            [4.63, 3.49],
            [4.08, 3.62],
            [3.74, 3.24],
            [3.93, 2.88],
            [4.24, 2.95],
            [4.24, 3.19],
          ],
          0.143,
        );
        breaker(
          [
            [3.49, 1.56],
            [4.04, 2.12],
            [4.39, 2.74],
          ],
          0.082,
        );
        breaker(
          [
            [3.53, 2.04],
            [3.76, 2.38],
            [3.78, 2.72],
          ],
          0.057,
        );
        for (const x of sconces)
          at(x, 0, 1.86, () => {
            turn(
              [
                [0.25, 0.34, umber, 0.6],
                [0.2, 0.42, slate, 0.9],
                [0.17, 0.6, steel, 1],
                [0.21, 0.68, brass, 1.1],
                [0, 0.69, umber, 0.6],
              ],
              20,
            );
            at(0, 0.68, 0, () => clasp(0.72, 4, 0.785));
          });
        // Entablature: bronze, the vermilion fillet, then dentils and cresting.
        for (let i = 0; i < 69; i++)
          block(copper, 0.06 + i * 0.21, 0.17 + i * 0.21, 4.6, 4.74, face + 0.4, face + 0.48, 0.015, 1);
      },
      { flip: s < 0 },
    );
  block(bronze, mid - far, mid + far, 4.55, 4.78, 1, face + 0.42, 0.04, 1);
  block(coral, mid - far, mid + far, 4.78, 4.88, 1, face + 0.36, 0.02, 1);
  block(brass, mid - far, mid + far, 4.88, high, 0.5, face + 0.6, 0.05, 1);
  // Glazed scales weather the coping, below a cresting of small waves.
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 107; i++) {
      const x = mid - far + 0.14 + i * 0.272 + (j % 2) * 0.136;
      if (x < mid + far - 0.1) at(x, high + 0.004, 0.72 + j * 0.27, tileScale);
    }
  for (let i = 0; i < 73; i++)
    at(mid - far + 0.2 + i * 0.4, high, 1.86, () => {
      sheet(
        10,
        3,
        (u, v) => {
          const a = u * tau,
            k = 1 - v;
          return [
            0.13 * k * cos(a),
            0.045 * Math.sqrt(1 - k * k),
            0.1 * k * sin(a),
            i % 2 ? mix(coral, gold, 0.25 * v) : mix(jade, aqua, 0.35 * v),
            0.8 + 0.4 * v,
          ];
        },
        V3(0, 1, 0),
      );
    });
  for (let i = 0; i < 36; i++)
    at(mid - far + 0.4 + i * 0.8, high, 0.5, () => {
      rod(
        [
          [-0.38, 0, 0],
          [-0.2, 0.1, 0.02],
          [0.02, 0.3, 0.03],
          [0.22, 0.36, 0.03],
          [0.33, 0.24, 0.03],
          [0.24, 0.15, 0.03],
          [0.16, 0.2, 0.03],
        ],
        (t) => 0.085 * (1 - t) + 0.018,
        (t) => mix(bronze, gold, t),
        8,
        18,
      );
    });
  finish("Champion's wall • fluted columns and lamps");

  // A deep moulded arch, doors folded back, and daylight past the sill.
  const open = 0.9,
    spring = 1.62;
  const arch =
    (r, z, c, l = 1) =>
    (u) => {
      const legs = 0.3,
        t = u < legs ? 0 : u > 1 - legs ? 1 : (u - legs) / (1 - 2 * legs);
      const y = u < legs ? (spring * u) / legs : u > 1 - legs ? (spring * (1 - u)) / legs : spring;
      return [
        mid - r * cos(PI * t),
        y + (t > 0 && t < 1 ? r * sin(PI * t) : 0),
        z,
        c,
        l * (0.72 + 0.3 * min(1, y / 1.6)),
      ];
    };
  const mould = [
    [open, 1.0, umber, 0.5],
    [open, 1.62, bronze, 0.7],
    [open + 0.05, 1.9, brass, 1.1],
    [open + 0.12, 1.94, gold, 1.1],
    [open + 0.15, 1.84, umber, 0.7],
    [open + 0.19, 2.02, coral, 1],
    [open + 0.3, 2.08, coral, 1.1],
    [open + 0.34, 1.98, umber, 0.7],
    [open + 0.38, 2.1, brass, 1],
    [open + 0.48, 2.16, gold, 1.15],
    [open + 0.56, 2.04, copper, 0.9],
    [open + 0.58, face, bronze, 0.6],
  ];
  const rings = mould.map(([r, z, c, l]) => arch(r, z, c, l));
  sheet(52, mould.length - 1, (u, v, i, j) => rings[j](u), V3(0, 0, 1));
  for (let i = 0; i < 13; i++) {
    const a = (PI * (i + 0.5)) / 13,
      r = open + 0.245;
    at(
      mid - r * cos(a),
      spring + r * sin(a),
      2.075,
      () => {
        sheet(6, 2, (u, v) => {
          const e = u * tau;
          return [0.05 * (1 - v) * cos(e), 0.1 * (1 - v) * sin(e), 0.05 * v, gold, 0.9 + 0.3 * v];
        });
      },
      { roll: half - a },
    );
  }
  at(mid, 0, 0, () => {
    upglow = 0;
    // The Champion's side: morning over open water, framed by the sill.
    sheet(
      20,
      30,
      (u, v) => {
        const y = v * 2.62,
          x = (u - 0.5) * 1.86,
          d = hypot(x, (y - 0.98) * 1.15);
        const ripple = 0.5 + 0.5 * sin(y * 46 + 2.2 * sin(x * 7 + y * 9));
        let c =
          y < 0.92
            ? mix(new T.Color(0.05, 0.5, 0.72), new T.Color(0.2, 1.02, 1.1), ripple * (1 - 0.5 * y))
            : mix(new T.Color(1.35, 1.12, 0.82), new T.Color(0.3, 0.86, 1.35), ease(0.92, 2.1, y));
        c = c.clone().lerp(new T.Color(1.9, 1.3, 0.55), 0.9 * exp(-d * d * (y < 0.92 ? 14 : 5)));
        if (y < 0.92) c.lerp(new T.Color(1.9, 1.35, 0.62), 0.75 * ripple * exp(-x * x * 28));
        return [x, y, 0.72, c, 1];
      },
      V3(0, 0, 1),
    );
    at(0, 0.92, 0.728, () => band(new T.Color(2.2, 1.75, 0.8), 0, 0, 0.27, 0, PI, 28));
    for (let i = 1; i < 10; i++)
      at(
        0,
        0.92,
        0.727,
        () =>
          cut(new T.Color(1.95, 1.42, 0.66), 0, [
            [0.35, -0.014],
            [0.35, 0.014],
            [i % 2 ? 0.82 : 0.62, 0.035],
            [i % 2 ? 0.82 : 0.62, -0.035],
          ]),
        { roll: (PI * i) / 10 },
      );
    upglow = 1;
    for (const s of sides)
      at(
        0,
        0,
        0,
        () => {
          // Each leaf is hinged at the reveal.
          block(bronze, 0.79, 0.87, 0, 2.05, 0.8, 1.52, 0.02, 0.9);
          for (let j = 0; j < 4; j++)
            at(
              0.785,
              0.32 + j * 0.47,
              1.16,
              () => {
                cut(brass, 0.004, rect(0, 0, 0.5, 0.38));
                cut(jade, 0.008, rect(0, 0, 0.42, 0.3), 0.8);
                cut(gold, 0.012, [
                  [-0.15, 0],
                  [0, -0.11],
                  [0.15, 0],
                  [0, 0.11],
                ]);
              },
              { yaw: -half },
            );
        },
        { flip: s < 0 },
      );
  });
  finish("Champion's door • moulded arch and morning light");

  // Two serpents climb out of the plinth and clasp the sun over the keystone.
  for (const s of sides)
    at(
      mid,
      0,
      0,
      () => {
        const path = [
          [-7.2, 0.4, 2.2],
          [-6.3, 0.46, 2.26],
          [-5.3, 0.46, 2.2],
          [-4.4, 0.56, 2.24],
          [-3.4, 0.55, 2.2],
          [-2.45, 0.7, 2.26],
          [-1.82, 1.25, 2.28],
          [-1.8, 1.95, 2.26],
          [-2.25, 2.55, 2.24],
          [-2.42, 3.15, 2.26],
          [-2.05, 3.72, 2.42],
          [-1.48, 3.86, 2.56],
        ];
        const pose = serpent(path, {
          rings: 230,
          radius: (t) => 0.245 * ease(-0.04, 0.45, t) + 0.02,
          side: V3(0, 0, 1),
          fin: 0.8,
        });
        within(pose, () =>
          at(0, 0, 0, () => head({ jaw: 0.42, light: sun }), { scale: 0.98, yaw: 0.32, pitch: -0.12 }),
        );
      },
      { flip: s > 0 },
    );
  at(mid, 3.78, 2.72, () => {
    upglow = 0;
    ball(
      (h, u) =>
        mix(
          new T.Color(1.5, 0.62, 0.09),
          new T.Color(1.9, 1.32, 0.42),
          ease(-0.5, 0.75, h + 0.5 * sin(u * tau)),
        ),
      0,
      0,
      0,
      0.37,
      0.37,
      0.37,
      28,
    );
    upglow = 1;
    for (let i = 0; i < 16; i++)
      at(
        0,
        0,
        -0.16,
        () => {
          const r = i % 2 ? 0.62 : 0.82;
          const a = put(-0.07, 0.4, 0, copper, 0.8, -0.5, 0, 0.8),
            b = put(0, 0.4, 0.05, gold, 1.1),
            c = put(0.07, 0.4, 0, copper, 0.9, 0.5, 0, 0.8),
            d = put(0, r, 0.01, gold, 1.3);
          tri(a, b, d);
          tri(b, c, d);
        },
        { roll: (tau * i) / 16 },
      );
    at(0, 0, -0.17, () => {
      band(bronze, 0, 0.34, 0.47, 0, tau, 40);
      band(gold, 0.02, 0.38, 0.43, 0, tau, 40);
    });
  });
  finish("Champion's door • serpents clasping the sun");

  // Above the cresting the hall is open to the sky, high over a sea of cloud.
  upglow = 0;
  sheet(
    66,
    40,
    (u, v) => {
      const x = lerp(-15, 25, u),
        z = lerp(0.7, -19, v);
      let y = 0;
      for (let i = 0; i < 4; i++)
        y = max(
          y,
          abs(sin(x * (0.31 + 0.23 * i) + z * 0.19 * (i + 1) + i * 2)) *
            abs(cos(z * (0.37 + 0.21 * i) - x * 0.13 * i + i)) *
            (1.7 - 0.32 * i),
        );
      const c = mix(0x6fa0cc, 0xfff3e2, ease(0.1, 1.35, y));
      return [x, -5.4 + 1.5 * y + 1.6 * v, z, c, 0.85 + 0.25 * ease(0.3, 1.4, y)];
    },
    V3(0, 1, 0.4),
  );
  sheet(
    20,
    10,
    (u, v) => {
      const c = v < 0.3 ? mix(0xffe2bb, 0xa8dced, v / 0.3) : mix(0xa8dced, 0x4d9bd8, (v - 0.3) / 0.7);
      return [lerp(-20, 30, u), lerp(-5, 16, v), -19, c, 1];
    },
    V3(0, 0, 1),
  );
  upglow = 1;
  finish("Sky • cloud sea");

  // ---- south gate --------------------------------------------------------
  // The runner goes down a short stair to Drake's door. The two terraces
  // beside it carry the serpents' tails.
  for (const s of sides)
    at(
      mid,
      0,
      0,
      () => {
        const X = far;
        for (let j = 0; j < 12; j++)
          for (let i = 0; i < 13; i++) {
            const x0 = 1.05 + i * 1.05,
              z0 = 34.5 + j * 1.0,
              dim = 1 - 0.9 * ease(36.8, 42, z0);
            block(
              mix(slate, mix(steel, pearl, rand(0, 0.5)), rand(0.25, 0.7)),
              x0 + 0.015,
              min(X, x0 + 1.035),
              -0.6,
              0.004,
              z0 + 0.015,
              z0 + 0.985,
              0.03,
              dim,
            );
          }
        block(steel, 1.0, east - mid - 0.35, -0.34, 0.02, 34.22, 34.54, 0.06);
        // Carved cheek walls and a pair of clasped lamps.
        block(slate, 0.96, 1.28, -0.6, 0.34, 34.6, 38.6, 0.05);
        block(brass, 0.92, 1.0, 0.1, 0.24, 34.6, 38.6, 0.03);
        for (const z of [34.86, 38.2]) {
          turn(
            [
              [0.3, 0.3, umber, 0.7],
              [0.32, 0.38, brass, 1.1],
              [0.24, 0.46, bronze, 0.9],
              [0.22, 0.5, umber],
            ],
            24,
            1.3,
            z,
          );
          at(1.3, 0.48, z, () => clasp(0.9));
        }
      },
      { flip: s < 0 },
    );
  for (let i = 0; i < 6; i++) {
    const z = 34.5 + i * 0.42,
      y = -0.17 * i,
      dim = 1 - 0.05 * i;
    block(pearl, 4.02, 5.98, y - 0.3, y + 0.001, z, z + 0.43, 0.012, dim);
    runner(z, z + 0.42, y + 0.001);
    block(gold, 4.1, 5.9, y - 0.05, y + 0.009, z + 0.39, z + 0.43, 0.01);
  }
  // Hood over the lower door, roofed like the coping at the far end.
  sheet(
    24,
    3,
    (u, v) => {
      const a = PI * u,
        [r, z, c, l] = [
          [0.9, 37.2, umber, 0.5],
          [0.93, 36.92, gold, 1.1],
          [1.1, 36.9, brass, 1],
          [1.12, 37.06, copper, 0.8],
        ][round(v * 3)];
      return [mid - r * cos(a), -0.72 + 1.1 * r * sin(a), z, c, l];
    },
    V3(0, 1, -1),
  );
  sheet(
    24,
    1,
    (u, v) => {
      const a = PI * u;
      return [mid - 1.02 * cos(a), -0.72 + 1.13 * sin(a), lerp(37, 39.3, v), umber, 0.8];
    },
    V3(0, 1, 0),
  );
  for (let j = 0; j < 9; j++)
    for (let i = 0; i < 11; i++) {
      const a = (PI * (i + 0.75 + (j % 2) * 0.5)) / 12.5;
      at(mid - 1.02 * cos(a), -0.72 + 1.13 * sin(a), 37.12 + j * 0.24, tileScale, { roll: half - a });
    }
  rod(
    [
      [mid, 0.43, 36.92],
      [mid, 0.53, 37.6],
      [mid, 0.53, 38.6],
      [mid, 0.43, 39.3],
    ],
    () => 0.06,
    brass,
    8,
    8,
  );
  for (let j = 0; j < 7; j++)
    block(
      mix(slate, steel, rand(0.15, 0.5)),
      3.965,
      6.035,
      -0.6,
      0.004,
      39.515 + j,
      40.485 + j,
      0.03,
      1 - 0.9 * ease(36.8, 42, 39.5 + j),
    );
  block(navy, 3.9, 6.1, -0.6, -0.01, 39.2, 39.6, 0, 0.6);
  upglow = 0;
  sheet(
    10,
    6,
    (u, v) => [mid + (u - 0.5) * 1.9, -1.05 + 0.02 * v, lerp(36.9, 37.4, v), mix(aqua, glare, v), 1],
    V3(0, 1, 0),
  );
  upglow = 1;
  finish("South gate • stair, lamps and tails' terrace");
}
