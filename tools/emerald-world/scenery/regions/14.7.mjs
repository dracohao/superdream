// Mossdeep • Steven Stone's collection
export const name = "Steven’s House";
export const indoor = true;
// 134 has its own field model. 2 is the live item prop. The invisible
// object at the writing place (3) must never acquire a townsperson alias.
export const actors = { 1: 8, 3: 0 };

export default function stevensHouse({ T, root, map, random }) {
  const { PI, sin, cos, abs, min, max, hypot, exp, floor } = Math;
  const half = PI / 2,
    tau = 2 * PI,
    sides = [-1, 1];
  const seq = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  const pick = (list) => list[floor(random() * list.length)];
  const ink = 0x202741,
    ocean = 0x133c53,
    peacock = 0x12616b,
    teal = 0x188a87;
  const jade = 0x48c6ab,
    mint = 0x8ce5cd,
    ice = 0xccfff7,
    milk = 0xfffce2;
  const shell = 0xffe4ad,
    flax = 0xffd47c,
    gold = 0xf6ad42,
    brass = 0xb76a30;
  const cocoa = 0x4a2734,
    nut = 0x713637,
    spice = 0xa75030,
    cedar = 0xc56c36;
  const honey = 0xe69850,
    wine = 0x902b42,
    red = 0xd44335,
    coral = 0xff7448;
  const steel = 0x768ca2,
    silver = 0xb6cfd3;
  const paints = new Map();
  function rgb(c) {
    if (c.isColor) return c;
    if (!paints.has(c)) paints.set(c, new T.Color(c));
    return paints.get(c);
  }
  const blend = (a, b, t) => rgb(a).clone().lerp(rgb(b), t);

  // Each continuous surface shares its vertices. Cut the normals only at
  // hard edges such as the girdle of a stone or the lip of a moulding.
  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.72 });
  let pos = [],
    norm = [],
    color = [],
    indices = [];
  const p = new T.Vector3(),
    n = new T.Vector3();
  let origin = new T.Vector3(),
    rot = new T.Quaternion();
  function at(x, y, z, draw, yaw = 0, pitch = 0, roll = 0) {
    const o = origin,
      q = rot;
    origin = new T.Vector3(x, y, z).applyQuaternion(q).add(o);
    rot = q.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(pitch, yaw, roll, "YXZ")));
    draw();
    origin = o;
    rot = q;
  }
  function vertex(x, y, z, c, k = 1, nx = 0, ny = 0, nz = 0) {
    p.set(x, y, z).applyQuaternion(rot).add(origin);
    n.set(nx, ny, nz).normalize().applyQuaternion(rot);
    const tint = rgb(c),
      id = pos.length / 3;
    let glint = 0;
    if (c === brass || c === gold) {
      const h = 0.54 * n.x + 0.63 * n.y + 0.55 * n.z;
      glint = 0.64 * max(0, h) ** 12 + 0.25 * max(0, -n.x) ** 8;
      k *= 0.95 + 0.18 * cos(10 * n.x + 3 * n.y);
    }
    pos.push(p.x, p.y, p.z);
    norm.push(n.x, n.y, n.z);
    color.push(k * tint.r + glint, k * tint.g + glint * 0.86, (0.12 + 0.88 * k) * tint.b + glint * 0.5);
    return id;
  }
  function finish(label) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    const a = g.attributes.normal;
    for (let i = 0; i < norm.length; i += 3) {
      if (norm[i] || norm[i + 1] || norm[i + 2]) a.setXYZ(i / 3, norm[i], norm[i + 1], norm[i + 2]);
      const light = 0.91 + 0.09 * a.getY(i / 3) + 0.032 * a.getZ(i / 3);
      for (let j = i; j < i + 3; j++) color[j] *= light;
    }
    g.setAttribute("color", new T.Float32BufferAttribute(color, 3));
    const mesh = new T.Mesh(g, material);
    mesh.name = label;
    mesh.castShadow = mesh.receiveShadow = true;
    root.add(mesh);
    pos = [];
    norm = [];
    color = [];
    indices = [];
  }
  const quad = (a, b, c, d) => indices.push(a, b, c, a, c, d);
  function join(a, b) {
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length;
      quad(a[i], a[j], b[j], b[i]);
    }
  }
  function fan(center, row, flip = false) {
    for (let i = 0; i < row.length; i++) {
      const a = row[i],
        b = row[(i + 1) % row.length];
      if (flip) indices.push(center, b, a);
      else indices.push(center, a, b);
    }
  }
  function sheet(w, h, sample) {
    for (let j = 0; j <= h; j++)
      for (let i = 0; i <= w; i++) {
        const k = vertex(...sample(i / w, j / h, i, j));
        if (i && j) quad(k - w - 2, k - w - 1, k, k - 1);
      }
  }
  function facet(c, pts, light = []) {
    const v = pts.map((q, i) => vertex(...q, c, light[i] ?? 1));
    for (let i = 2; i < v.length; i++) indices.push(v[0], v[i - 1], v[i]);
  }
  const relief = (c, z, pts, light) =>
    facet(
      c,
      pts.map(([x, y]) => [x, y, z]),
      light,
    );
  const inlay = (c, y, pts) => facet(c, pts.map(([x, z]) => [x, y, z]).reverse());
  function contour(w, d, r, steps) {
    // Leave a measurable flat between corners even on the little book
    // bindings, after the field pack rounds positions to 1/768 tile.
    r = min(r, w * 0.4, d * 0.4);
    return seq(4 * (steps + 1), (i) => {
      const corner = floor(i / (steps + 1)),
        a = half * (corner + (i % (steps + 1)) / steps);
      const u = sin(a),
        v = cos(a);
      return [
        (corner < 2 ? 1 : -1) * (w * 0.5 - r) + r * u,
        (corner === 0 || corner === 3 ? 1 : -1) * (d * 0.5 - r) + r * v,
        u,
        v,
      ];
    });
  }
  function slab(c, x, y, z, w, h, d, r = 0.05) {
    r = min(r, w * 0.4, d * 0.4);
    const loop = contour(w, d, r, r < 0.075 ? 1 : r < 0.2 ? 3 : 5);
    const b = min(r * 0.67, h * 0.39, 0.042);
    const ring = (height, inset, ny, k) =>
      loop.map(([u, v, s, t]) =>
        vertex(x + u - s * inset, y + height, z + v - t * inset, c, k, ny ? 0 : s, ny, ny ? 0 : t),
      );
    const foot = ring(-h / 2, b, -1, 0.58),
      base = ring(b - h / 2, 0, 0, 0.77);
    const lip = ring(h / 2 - b, 0, 0, 1),
      cap = ring(h / 2, b, 1, 1.1);
    join(foot, base);
    join(base, lip);
    join(lip, cap);
    fan(vertex(x, y - h / 2, z, c, 0.6, 0, -1, 0), foot, true);
    fan(vertex(x, y + h / 2, z, c, 1, 0, 1, 0), cap);
  }
  const panel = (c, x, y, z, w, h, d, r) => at(x, y, z, () => slab(c, 0, 0, 0, w, d, h, r), 0, half);
  function patch(c, x, y, z, w, d, r = 0.03) {
    const loop = contour(w, d, r, r > 0.07 ? 4 : 1);
    fan(
      vertex(x, y, z, c, 1, 0, 1, 0),
      loop.map(([u, v]) => vertex(x + u, y, z + v, c, 0.95, 0, 1, 0)),
    );
  }
  // Profiles run from foot to lip. The third entry colours the band below.
  function turn(x, y, z, profile, count = 12) {
    const dirs = seq(count, (i) => [sin((i * tau) / count), cos((i * tau) / count)]);
    for (let i = 1; i < profile.length; i++) {
      const [l, a] = profile[i - 1],
        [h, b, c] = profile[i];
      const rim = (v, r, k) =>
        dirs.map(([u, t]) => vertex(x + u * r, y + v, z + t * r, c, k, u * (h - l), a - b, t * (h - l)));
      join(rim(l, a, 0.81), rim(h, b, 1.08));
    }
    for (const s of sides) {
      const [v, r, c = profile[1][2]] = profile[s < 0 ? 0 : profile.length - 1];
      fan(
        vertex(x, y + v, z, c, 1, 0, s, 0),
        dirs.map(([u, t]) => vertex(x + u * r, y + v, z + t * r, c, 1, 0, s, 0)),
        s < 0,
      );
    }
  }
  const drum = (c, x, y, z, r, h, steps) =>
    turn(
      x,
      y,
      z,
      [
        [-h / 2, r],
        [h / 2, r, c],
      ],
      steps,
    );
  function orb(c, x, y, z, w, h = w, d = w, count = 8) {
    const rows = max(4, floor(count / 2));
    let prev;
    for (let j = 1; j < rows; j++) {
      const a = (j * PI) / rows - half,
        v = sin(a);
      const ring = seq(count, (i) => {
        const u = sin((i * tau) / count) * cos(a),
          t = cos((i * tau) / count) * cos(a);
        return vertex(x + u * w, y + v * h, z + t * d, c, 0.95 + v * 0.27, u / w, v / h, t / d);
      });
      if (prev) join(prev, ring);
      else fan(vertex(x, y - h, z, c, 0.62, 0, -1, 0), ring, true);
      prev = ring;
    }
    fan(vertex(x, y + h, z, c, 1.14, 0, 1, 0), prev);
  }
  function pipe(c, r, points, steps = points.length * 2, sides = 6) {
    const curve = new T.CatmullRomCurve3(points.map((pt) => new T.Vector3(...pt)));
    const g = new T.TubeGeometry(curve, steps, r, sides),
      a = g.attributes;
    const base = pos.length / 3;
    for (let i = 0; i < a.position.count; i++)
      vertex(...p.fromBufferAttribute(a.position, i), c, 1, ...n.fromBufferAttribute(a.normal, i));
    for (const i of g.index.array) indices.push(base + i);
  }
  function hoop(c, x, y, z, r, thickness, pitch = 0, yaw = 0) {
    at(
      x,
      y,
      z,
      () => {
        sheet(r < 0.1 ? 12 : 28, 6, (u, v) => {
          const a = u * tau,
            b = v * tau,
            d = r + thickness * cos(b);
          return [d * cos(a), d * sin(a), thickness * sin(b), c, 1, cos(a) * cos(b), sin(a) * cos(b), sin(b)];
        });
      },
      yaw,
      pitch,
    );
  }

  const middle = (map.width - 1) / 2,
    south = map.height - 0.5;
  const exit = (map.warps[0].x + map.warps[1].x) / 2;
  const east = map.width - 0.5;
  // Contact pools under the furniture, fading into broken bands of sun
  // from the bay. Keep the grain and the rug in the same light.
  function daylight(x, z) {
    const edge = min(east - x, x + 0.5, z - 1.35, south - z + 0.2);
    let d = max(0, edge);
    for (const v of [4, 6]) d = min(d, max(0, hypot(x - 10, z - v) - 0.34));
    d = min(d, max(0, hypot(x - 7.96, z - 0.93) - 0.49));
    d = min(d, hypot(max(0, abs(x - 5.5) - 1.79), max(0, abs(z - 3.5) - 0.8)));
    const u = x - middle + (z - 1.5) * 0.61;
    const beam = exp(-((u / 1.89) ** 8) - ((z - 4.16) / 2.19) ** 6);
    const bars = 0.56 - 0.4 * exp(-((abs(u) - 0.97) ** 2) * 45) - 0.28 * exp(-((z - 4.88) ** 2) * 29);
    return (
      (0.83 + beam * bars + 0.25 * exp(-((x - exit) ** 2) - (south - z) ** 2 * 0.38)) *
      (1 - 0.62 * exp(-d * 4.3))
    );
  }
  function boards() {
    const depth = south - 0.25,
      center = south - depth / 2;
    slab(ocean, middle, -0.41, center, map.width + 0.49, 0.32, depth + 0.38, 0.23);
    slab(brass, middle, -0.249, center, map.width + 0.41, 0.07, depth + 0.32, 0.17);
    slab(nut, middle, -0.132, center, map.width + 0.33, 0.243, depth + 0.26, 0.13);
    const rows = 15,
      pitch = (south - 1.17) / rows;
    for (let j = 0; j < rows; j++) {
      const near = south - j * pitch;
      for (let left = -0.5; left < east;) {
        let right = left + (left < 0 ? 0.66 : 2.31) + random() * 2.26;
        if (right > east - 0.8) right = east;
        const len = right - left,
          cols = 2 + Math.ceil(len * 5);
        const c = pick([0xe6ab6e, 0xe7ad6c, 0xeab779, 0xe5a565, 0xdc9e62]);
        sheet(cols, 5, (u, v, i, k) => {
          const seam = i === 0 || k === 0 || i === cols || k === 5;
          const x = left + (!i || i === cols ? u * len : 0.02 + ((len - 0.04) * (i - 1)) / (cols - 2));
          const z = near - [0, 0.021, pitch * 0.33, pitch * 0.68, pitch - 0.025, pitch][k];
          const light = daylight(x, z) * (seam ? 0.55 : k === 1 ? 1.08 : 1 + sin(x * 3 + z * 14) * 0.044);
          return [x, seam ? -0.008 : -0.004, z, c, light, 0, 1, 0];
        });
        for (let k = 0; k < 4; k++) {
          const span = len * (0.12 + random() * 0.39),
            x0 = left + 0.04 + random() * (len - span - 0.08);
          const z0 = near - pitch * (0.13 + 0.23 * k),
            a = random() * tau;
          sheet(6, 1, (u, v) => {
            const x = x0 + u * span;
            const z = z0 + 0.021 * sin(tau * u + a) - v * (0.003 + 0.013 * sin(PI * u));
            return [x, -0.001, z, c, daylight(x, z) * (k % 2 ? 0.82 : 1.17), 0, 1, 0];
          });
        }
        left = right;
      }
    }
    finish("Sunlit camphor boards");
  }

  // A marquetry compass cut flush into the walking lane. Keep the wood
  // grain visible between the points and the scribed brass scales.
  function compass(cx, cz) {
    function polar(a, r) {
      return [cx + cos(a) * r, cz + sin(a) * r];
    }
    function cut(c, y, points) {
      const v = points.map(([x, z]) => vertex(x, y, z, c, daylight(x, z), 0, 1, 0));
      for (let i = 2; i < v.length; i++) indices.push(v[0], v[i], v[i - 1]);
    }
    for (const [r, t, c] of [
      [1.035, 0.016, spice],
      [0.968, 0.031, brass],
      [0.845, 0.013, nut],
      [0.603, 0.037, honey],
      [0.583, 0.013, spice],
    ]) {
      sheet(80, 1, (u, v) => {
        const [x, z] = polar(tau * u, r + v * t);
        return [x, 0.002, z, c, daylight(x, z), 0, 1, 0];
      });
    }
    for (let i = 0; i < 48; i++) {
      const a = (i * tau) / 48;
      cut(i % 3 ? brass : nut, 0.004, [
        polar(a - 0.012, 0.95),
        polar(a + 0.012, 0.95),
        polar(a, i % 3 ? 0.912 : 0.853),
      ]);
      if (i % 6) continue;
      const tip = polar(a, i % 12 ? 0.638 : 0.893);
      const foot = polar(a, 0.115);
      cut(i % 12 ? cedar : spice, 0.006, [foot, polar(a - PI / 8, 0.321), tip]);
      cut(i % 12 ? flax : shell, 0.006, [foot, tip, polar(a + PI / 8, 0.321)]);
    }
    for (const [i, c] of [nut, flax, cedar].entries())
      fan(
        vertex(cx, 0.009 + i * 0.003, cz, c),
        seq(20, (k) => {
          const [x, z] = polar((-tau * k) / 20, 0.174 - i * 0.046);
          return vertex(x, 0.009 + i * 0.003, z, c);
        }),
      );
  }
  function rugs() {
    compass(1.055, 4.416);
    // Nested tide lines and woven lozenges run around a single oval ground.
    const cx = 5.46,
      cz = 3.85,
      rx = 3.1,
      rz = 2.19;
    const bands = [
      [1, ocean],
      [0.98, flax],
      [0.965, peacock],
      [0.942, teal],
      [0.89, teal],
      [0.867, peacock],
      [0.856, mint],
      [0.84, ocean],
      [0.81, peacock],
      [0.72, 0x20858a],
      [0.63, teal],
      [0.55, teal],
      [0.44, 0x15757c],
      [0.29, ocean],
      [0.16, ocean],
    ];
    let prev;
    for (const [r, c] of bands) {
      const ring = seq(104, (i) => {
        const a = (i * tau) / 104,
          x = cx + rx * r * sin(a),
          z = cz + rz * r * cos(a);
        return vertex(x, 0.007, z, c, daylight(x, z), 0, 1, 0);
      });
      if (prev) join(prev, ring);
      prev = ring;
    }
    fan(vertex(cx, 0.007, cz, ocean, 0.4, 0, 1, 0), prev);
    for (let i = 0; i < 52; i++) {
      const a = (tau * i) / 52;
      const mark = (u, r) => [cx + rx * r * sin(a + u), cz + rz * r * cos(a + u)];
      inlay(i % 2 ? mint : flax, 0.011, [
        mark(0, 0.959),
        mark(-0.049, 0.916),
        mark(0, 0.877),
        mark(0.049, 0.916),
      ]);
    }
    // The chair graphic at 6,5 is walkable, including Steven's
    // story-state 2 position. Set a quilted seat flush into the weave.
    for (const [i, c] of [wine, flax, red].entries())
      patch(c, 6, 0.011 + i * 0.004, 5, 0.88 - 0.071 * i, 0.76 - 0.071 * i, 0.21 - i * 0.02);
    sheet(16, 14, (u, v) => {
      const x = (u - 0.5) * 0.663,
        z = (0.5 - v) * 0.548;
      const round = max(abs(2 * u - 1), abs(2 * v - 1));
      const scale = round / max(0.001, ((x / 0.332) ** 6 + (z / 0.274) ** 6) ** (1 / 6));
      const pip = exp(-650 * ((abs(x) - 0.16) ** 2 + (abs(z) - 0.12) ** 2));
      const k = 0.68 + 0.56 * (1 - round ** 4) - 0.53 * pip;
      return [6 + x * scale, 0.024 + 0.006 * (1 - pip), 5 + z * scale, coral, k, 0, 1, 0];
    });
    for (const s of sides)
      for (const t of sides) orb(wine, 6 + 0.16 * s, 0.026, 5 + 0.12 * t, 0.024, 0.008, 0.024, 6);

    for (const [i, c] of [wine, coral, flax, red].entries())
      patch(c, exit, 0.003 + 0.004 * i, south - 0.5, 2 - 0.102 * i, 0.93 - 0.1 * i, 0.105 - 0.02 * i);
    for (const w of map.warps) {
      for (const v of [-0.082, 0.082])
        for (const s of sides)
          at(w.x + s * 0.117, 0.019, w.z + v, () => patch(shell, 0, 0, 0, 0.293, 0.079), 0.54 * s);
      for (const s of sides)
        for (let i = -3; i <= 3; i++) patch(flax, w.x + i * 0.13, 0.005, w.z + s * 0.476, 0.048, 0.083, 0.01);
    }
    finish("Tide weave and paired Mossdeep exit");
  }

  // Broad, cupped leaves. The pale midrib turns down as the tip curls.
  function foliage(x, y, z, size, bloom = false) {
    const greens = [0x207761, 0x259258, 0x3ca756, 0x70ba42, 0xa0ce44];
    for (let j = 0; j < 15; j++) {
      const t = j / 15,
        a = j * 2.4 + random() * 0.3;
      const c = greens[floor(1.9 * t + random() * 3)];
      const reach = (0.5 - 0.33 * t + 0.1 * random()) * size;
      const lift = (t * 0.72 + 0.24 * random() - 0.09) * size;
      const width = (0.09 + random() * 0.062) * size;
      at(
        x,
        y,
        z,
        () => {
          sheet(2, 6, (u, v, k) => {
            const f = sin(PI * v),
              w = width * (0.025 + f ** 0.76);
            return [
              (2 * u - 1) * w + 0.06 * size * v * v,
              lift * v + 0.218 * f * size - (k === 1 ? 0 : w * 0.43),
              -reach * v ** 1.34,
              c,
              0.39 + 0.76 * v + (k === 1 ? 0.33 : 0),
            ];
          });
        },
        a,
      );
    }
    if (bloom)
      for (let j = 0; j < 4; j++) {
        const bx = x + size * 0.28 * sin(2.4 * j),
          by = y + size * (0.29 + 0.3 * random());
        const bz = z + size * 0.23 * cos(2.4 * j);
        pipe(
          0x458242,
          0.015 * size,
          [
            [x, y, z],
            [bx, by, bz],
          ],
          1,
          5,
        );
        at(
          bx,
          by,
          bz,
          () => {
            for (let i = 0; i < 5; i++) {
              const a = (tau * i) / 5;
              orb(
                j % 2 ? 0xff593a : milk,
                0.083 * size * cos(a),
                0.083 * size * sin(a),
                0,
                0.071 * size,
                0.07 * size,
                0.052 * size,
                6,
              );
            }
            orb(gold, 0, 0, 0.04 * size, 0.06 * size);
          },
          0.27 * sin(j),
          -0.93,
        );
      }
  }
  function pot(x, y, z, s, bloom) {
    turn(
      x,
      y,
      z,
      [
        [0, 0.16],
        [0.05, 0.19, peacock],
        [0.11, 0.19, gold],
        [0.29, 0.283, teal],
        [0.36, 0.262, jade],
        [0.385, 0.27, shell],
        [0.43, 0.247, peacock],
        [0.444, 0.222, cocoa],
      ].map(([h, r, c]) => [h * s, r * s, c]),
      14,
    );
    foliage(x, y + 0.43 * s, z, s, bloom);
  }

  function cutaway() {
    // Low returns outside the walkable columns. The sills step down to the
    // open south face so the approach to either pedestal stays visible.
    for (const s of sides) {
      const x = middle + s * (map.width / 2 + 0.105);
      slab(nut, x, 0.08, 3.9, 0.27, 0.58, 7.42);
      slab(peacock, x, 0.34, 3.9, 0.26, 0.19, 7.38);
      slab(honey, x, 0.461, 3.9, 0.36, 0.102, 7.51);
      slab(flax, x - s * 0.077, 0.516, 3.9, 0.048, 0.014, 7.38);
      for (const [v, h] of [
        [1.21, 2.16],
        [2.08, 1.03],
        [south, 0.51],
      ]) {
        slab(ocean, x, h / 2, v, 0.35, h, 0.36);
        slab(brass, x, h - 0.073, v, 0.39, 0.064, 0.397);
        slab(cedar, x, h, v, 0.43, 0.102, 0.426);
        orb(gold, x, h + 0.066, v, 0.118, 0.074, 0.118);
      }
      slab(teal, x, 1.055, 0.759, 0.254, 2.04, 1.05);
      slab(cedar, x, 2.099, 0.759, 0.31, 0.105, 1.07);
      slab(teal, x, 0.659, 1.657, 0.246, 0.72, 0.841);
      slab(honey, x, 1.036, 1.657, 0.31, 0.095, 0.85);
      // A cascade over the outer lip, leaving the floor at x=0 and x=10 bare.
      for (const z of [2.89, 6.78]) {
        slab(nut, x + s * 0.155, 0.36, z, 0.46, 0.29, 1.23, 0.13);
        slab(brass, x + s * 0.155, 0.49, z, 0.485, 0.068, 1.24, 0.13);
        for (const t of [-1, 0, 1]) foliage(x + s * 0.15, 0.52, z + 0.403 * t, t ? 0.64 : 0.79, !t);
      }
    }
    for (const [left, right] of [
      [-0.73, exit - 1],
      [exit + 1, east + 0.23],
    ]) {
      const x = (left + right) / 2,
        w = right - left;
      slab(spice, x, -0.087, south + 0.103, w, 0.445, 0.264);
      slab(honey, x, 0.128, south + 0.095, w + 0.048, 0.104, 0.327);
      slab(flax, x, 0.182, south + 0.142, w - 0.123, 0.012, 0.032);
      slab(ocean, x, -0.13, south + 0.24, w - 0.07, 0.221, 0.047);
      for (const s of sides)
        at(
          x + s * (w / 2 - 0.228),
          -0.12,
          south + 0.271,
          () => panel(gold, 0, 0, 0, 0.126, 0.126, 0.036),
          0,
          0,
          PI / 4,
        );
    }
    slab(cedar, exit, -0.213, south + 0.124, 2.03, 0.379, 0.373);
    slab(honey, exit, -0.039, south + 0.124, 2.02, 0.073, 0.402);
    for (let i = -5; i <= 5; i++) patch(gold, exit + i * 0.171, 0.002, south + 0.19, 0.079, 0.037);
    finish("Lacquered cutaway and planted sills");
  }

  // A shallow, upward-facing bay. The horizon, wakes and sail are relief
  // layers behind the jambs, with enough separation for parallax on approach.
  function seascape() {
    sheet(16, 9, (u, v) => {
      const x = (u - 0.5) * 3.984,
        y = v * (1.029 - 0.079 * x * x);
      const c = blend(0xffedab, 0x50c8fa, min(1, y ** 0.63));
      return [x, y, 0, c, 1.29 + 0.21 * sin(3 * u)];
    });
    sheet(20, 9, (u, v) => {
      const x = (u - 0.5) * 3.984,
        y = (v - 1) * 1.141;
      const c = blend(0x25f0d9, 0x1874c5, v ** 1.33);
      return [x, y, 0, c, 1.18 + 0.21 * sin(11 * u + 16 * v) + 0.19 * cos(v * 29)];
    });
    orb(0xffdc75, 0.46, 0.426, 0.017, 0.292, 0.292, 0.018, 24);
    orb(0xfffbd3, 0.46, 0.426, 0.036, 0.242, 0.242, 0.016, 24);
    for (const [x, y, s] of [
      [-1.07, 0.549, 0.79],
      [1.21, 0.39, 0.68],
      [-0.39, 0.254, 0.32],
    ]) {
      for (const [u, v, w, h] of [
        [-0.26, 0.06, 0.271, 0.09],
        [-0.066, 0.113, 0.208, 0.19],
        [0.137, 0.084, 0.177, 0.124],
        [0, 0.028, 0.51, 0.053],
      ])
        orb(milk, x + u * s, y + v * s, 0.054, s * w, s * h, 0.025);
    }
    for (const [x, w, h] of [
      [-1.46, 0.8, 0.18],
      [-0.73, 0.47, 0.099],
      [1.38, 0.65, 0.23],
      [0.84, 0.285, 0.095],
    ]) {
      sheet(12, 1, (u, v) => [
        x + (2 * u - 1) * w,
        -0.018 + v * (0.012 + h * sin(u * PI) * (0.8 + 0.2 * cos(11 * u + x) + 0.14 * sin(21 * u))),
        0.069,
        v ? 0x689ed1 : 0x76bebf,
      ]);
    }
    for (let i = 0; i < 91; i++) {
      const x = (random() - 0.5) * 3.51,
        y = -random() * 1.074;
      const w = (0.049 + random() ** 2 * 0.223) * (1 - 0.45 * (1 + y));
      const c = abs(x - 0.46) < 0.084 - 0.32 * y ? shell : pick([ice, mint, 0x239ac6, 0x7bffff]);
      relief(c, 0.077 + (i % 5) * 0.003, [
        [x - w, y],
        [x, y - 0.023],
        [x + w, y + 0.008],
        [x + 0.25 * w, y + 0.013],
      ]);
    }
    // A basalt headland with a narrow pale beach and a stand of sea grapes.
    for (const [x, y, s] of [
      [-1.47, -0.37, 0.91],
      [1.57, -0.211, 0.6],
    ]) {
      orb(ice, x, y, 0.106, 0.69 * s, 0.087 * s, 0.035);
      orb(flax, x, y + 0.04, 0.123, 0.615 * s, 0.095 * s, 0.05);
      for (let j = -3; j <= 3; j++) {
        const u = x + 0.139 * s * j,
          h = (0.21 + 0.19 * cos(0.72 * j) + 0.06 * random()) * s;
        orb(0x536e7c, u, y + 0.069 + h * 0.35, 0.14, 0.153 * s, h * 0.48, 0.074);
        orb(j % 2 ? 0x56a647 : 0x8cc64d, u, y + h * 0.8 + 0.071, 0.16, 0.157 * s, 0.116 * s, 0.089);
      }
    }
    for (const [x, y, s] of [
      [-0.47, 0.59, 0.11],
      [-0.18, 0.46, 0.069],
      [0.96, 0.714, 0.08],
    ])
      for (const k of sides)
        pipe(
          ocean,
          0.011,
          [
            [x, y, 0.09],
            [x + k * 0.4 * s, y + 0.44 * s, 0.09],
            [x + k * s, y + 0.32 * s, 0.09],
          ],
          4,
          4,
        );
    at(0.14, -0.62, 0.117, () => {
      relief(ice, 0, [
        [-0.6, 0.004],
        [0.02, -0.051],
        [0.41, 0.033],
        [-0.07, 0.05],
      ]);
      relief(spice, 0.014, [
        [-0.26, 0.071],
        [-0.179, -0.016],
        [0.172, -0.016],
        [0.269, 0.093],
      ]);
      relief(coral, 0.017, [
        [-0.248, 0.066],
        [0.239, 0.083],
        [0.27, 0.123],
        [-0.287, 0.106],
      ]);
      pipe(
        nut,
        0.012,
        [
          [0.012, 0.082, 0.023],
          [0.012, 0.654, 0.023],
        ],
        1,
        5,
      );
      relief(
        milk,
        0.037,
        [
          [0.04, 0.164],
          [0.265, 0.171],
          [0.04, 0.58],
        ],
        [1, 1.4, 1.7],
      );
      relief(
        shell,
        0.042,
        [
          [-0.284, 0.126],
          [-0.018, 0.151],
          [-0.018, 0.606],
          [-0.223, 0.29],
        ],
        [1, 1.64, 1.4, 1.1],
      );
      relief(red, 0.045, [
        [0.012, 0.583],
        [0.193, 0.625],
        [0.012, 0.67],
      ]);
    });
  }

  function curtains(s) {
    // Pinched folds with a rolled hem and a heavy cord around the waist.
    const fold = (u, v, k = 0) => {
      const pinch = exp(-((v - 0.37) ** 2) * 21);
      const width = 0.588 + 0.124 * v - 0.407 * pinch;
      const a = u * PI * 7;
      return [
        s * (1.98 - width * u + 0.076 * pinch),
        -1.255 + v * 2.469 + 0.033 * (1 - v) ** 5 * cos(a),
        0.287 + 0.069 * sin(a) * (1 - 0.64 * pinch) + 0.062 * sin(PI * v * 2) + k,
      ];
    };
    sheet(42, 20, (u, v) => {
      const t = s < 0 ? u : 1 - u;
      return [
        ...fold(t, v),
        t > 0.955 ? flax : blend(0xca3633, 0xff8b52, 0.19 + 0.36 * v),
        0.83 + 0.29 * sin(t * 7 * PI) + 0.15 * cos(v * 4),
      ];
    });
    sheet(42, 1, (u, v) => [...fold(s < 0 ? u : 1 - u, 0.052 + v * 0.024, 0.014), flax]);
    pipe(
      gold,
      0.041,
      seq(6, (j) => [
        s * (1.67 + 0.082 * j),
        -0.32 - 0.042 * sin((j * PI) / 5),
        0.33 + 0.112 * sin((j * PI) / 5),
      ]),
    );
    pipe(brass, 0.022, [
      [s * 1.737, -0.34, 0.425],
      [s * 1.633, -0.471, 0.45],
      [s * 1.633, -0.577, 0.45],
    ]);
    turn(
      s * 1.633,
      -0.817,
      0.45,
      [
        [0, 0.088],
        [0.19, 0.035, gold],
        [0.211, 0.057, brass],
        [0.253, 0.046, flax],
      ],
      9,
    );
    for (let j = 0; j < 5; j++) hoop(gold, s * (1.307 + 0.16 * j), 1.255, 0.29, 0.071, 0.017, 0, half);
  }
  function bay() {
    at(
      middle,
      2.006,
      0.625,
      () => {
        panel(cocoa, 0, 0, -0.091, 4.34, 2.48, 0.159, 0.22);
        seascape();
        for (const s of sides) {
          panel(cedar, s * 2.032, -0.075, 0.127, 0.21, 2.26, 0.268);
          panel(flax, s * 1.96, -0.095, 0.232, 0.041, 2.1, 0.071);
          panel(0xffdd91, s * 1.049, -0.123, 0.201, 0.065, 2.03, 0.079);
          panel(nut, s * 1.04, -0.123, 0.15, 0.093, 2.061, 0.062);
        }
        for (const [y, h, c, z] of [
          [0.979, 0.287, spice, 0.038],
          [1.006, 0.083, honey, 0.101],
          [0.96, 0.056, flax, 0.137],
        ]) {
          sheet(28, 1, (u, v) => {
            const x = (u - 0.5) * 4.07;
            return [x, y + h * v - 0.079 * x * x, z, c, 0.95 + v * 0.25];
          });
        }
        pipe(
          brass,
          0.042,
          [
            [-2.224, 1.266, 0.29],
            [2.224, 1.266, 0.29],
          ],
          1,
          10,
        );
        for (const s of sides) {
          orb(gold, s * 2.234, 1.266, 0.29, 0.098);
          curtains(s);
        }
      },
      0,
      -0.422,
    );
    slab(nut, middle, 0.813, 1.054, 4.65, 0.19, 0.714, 0.104);
    slab(honey, middle, 0.895, 1.128, 4.64, 0.11, 0.672, 0.09);
    slab(flax, middle, 0.954, 1.389, 4.29, 0.015, 0.038);
    // A cup of tea and saucer on the inside edge of the sill.
    turn(
      5.908,
      0.951,
      1.238,
      [
        [0, 0.139],
        [0.032, 0.177, peacock],
        [0.051, 0.178, mint],
        [0.053, 0.129, shell],
      ],
      16,
    );
    turn(
      5.908,
      1.004,
      1.238,
      [
        [0, 0.076],
        [0.041, 0.105, teal],
        [0.136, 0.11, ice],
        [0.154, 0.116, gold],
        [0.16, 0.091, milk],
        [0.151, 0.085, spice],
      ],
      16,
    );
    hoop(shell, 6.023, 1.093, 1.238, 0.057, 0.019);
    finish("Open bay • morning sail on Route 124");
  }

  // Dark host rock, broken along two differently pitched planes.
  function ore(x, y, z, w, h, d, c = 0x505777) {
    const count = 9;
    const ring = (k, v) =>
      seq(count, (i) => {
        const a = (tau * i) / count,
          r = k * (0.88 + random() * 0.22);
        return [x + w * r * sin(a), y + h * (v + 0.16 * random()), z + d * r * cos(a)];
      });
    const rings = [ring(0.76, -0.06), ring(1, 0.36), ring(0.7, 0.78)];
    for (let i = 0; i < count; i++) {
      const j = (i + 1) % count;
      for (let k = 0; k < 2; k++) {
        const a = rings[k],
          b = rings[k + 1];
        const t = 0.46 + k * 0.34 + random() * 0.66;
        facet(c, [a[i], a[j], b[i]], [t * 0.66, t * 0.69, t]);
        facet(c, [b[i], a[j], b[j]], [t * 0.9, t * 0.53, t * 0.84]);
      }
      facet(c, [rings[2][i], rings[2][j], [x, y + h, z]], [1.2, 1, 1.34]);
    }
  }
  function quartz(x, y, z, r, h, c, lean = 0, pitch = 0, yaw = random() * 0.47 - 0.21) {
    at(
      x,
      y,
      z,
      () => {
        // Stagger the termination and cut a narrow polished arris into each
        // prism. The colour change follows the growth planes across all faces.
        const ring = seq(6, (i) => [r * sin((i * tau) / 6), r * cos((i * tau) / 6)]);
        const tip = [r * 0.14, h, -r * 0.17];
        const rows = [
          [0, 0.72],
          [0.41, 0.94],
          [0.47, 0.95],
          [0.72, 1],
        ].map(([v, w], k) =>
          ring.map(([x, z], i) => {
            const y = h * (v + (k ? 0.069 * sin((i * tau) / 3 + k * 0.5) : 0));
            return [x * w, y, z * w];
          }),
        );
        const base = blend(c, ink, 0.66),
          clear = blend(c, ice, 0.36);
        for (let i = 0; i < 6; i++) {
          const j = (i + 1) % 6,
            light = [1.24, 0.58, 0.92, 0.49, 0.74, 0.89][i];
          for (let k = 0; k < 3; k++) {
            const a = rows[k],
              b = rows[k + 1];
            const edge = (row, t) => row[i].map((v, d) => v + t * (row[j][d] - v));
            const lo = edge(a, k ? 0.081 : 0.092),
              hi = edge(b, k === 2 ? 0.139 : 0.081);
            facet(k ? ice : clear, [a[i], lo, hi, b[i]], [0.42, 0.61, 1.47, 1.15]);
            const l = light * (k === 1 ? 0.64 : 1);
            facet(k ? c : base, [lo, a[j], b[j], hi], [0.52 * l, 0.87 * l, 1.43 * l, 1.09 * l]);
          }
          const a = rows[3][i],
            b = rows[3][j];
          const ridge = tip.map((v, k) => 0.66 * v + 0.27 * a[k] + 0.07 * b[k]);
          const bevel = a.map((v, d) => v + 0.139 * (b[d] - v));
          facet(ice, [a, bevel, ridge], [light, 1.35, 1.73]);
          facet(i === 5 ? ice : clear, [bevel, b, ridge], [light, light * 0.65, 1.73]);
          facet(c, [b, tip, ridge], [0.72 * light, 1.86, 1.22]);
          facet(ice, [ridge, tip, a], [1.44, 1.7, 0.83]);
        }
      },
      yaw,
      pitch,
      lean,
    );
  }
  function cluster(x, y, z, s, c, secondary) {
    ore(x, y, z, s * 0.353, s * 0.172, s * 0.283);
    for (const [u, v, r, h, lean, tilt, col] of [
      [0.029, -0.046, 0.128, 0.623, -0.136, -0.18, c],
      [-0.088, -0.015, 0.098, 0.461, 0.51, -0.17, secondary],
      [0.122, 0.012, 0.081, 0.369, -0.58, 0.17, c],
      [-0.027, 0.1, 0.096, 0.349, 0.23, 0.36, c],
      [-0.159, 0.083, 0.053, 0.242, 0.61, 0.38, c],
      [0.116, 0.131, 0.053, 0.222, -0.27, 0.58, secondary],
    ])
      quartz(x + u * s, y + 0.093 * s, z + v * s, r * s, h * s, col, lean, tilt);
  }

  // Cut agate rind around a recessed vug. Each tooth grows inward off
  // the rough edge, with a separate table facet that catches the sun.
  function geode(x, y, z, r) {
    at(
      x,
      y,
      z,
      () => {
        const count = 26,
          rim = seq(count, (i) => {
            const a = (i * tau) / count,
              t = r * (1 + 0.051 * sin(4 * a) + 0.082 * cos(3 * a) + 0.063 * random());
            return [t * cos(a), t * 1.11 * sin(a)];
          });
        const ring = (s, d) => rim.map(([u, v]) => [u * s, v * s, d * r]);
        const rings = [
          ring(0.56, -0.65),
          ring(0.95, -0.35),
          ring(1, 0),
          ring(0.89, 0.045),
          ring(0.81, 0.063),
          ring(0.754, 0.061),
          ring(0.673, 0.059),
          ring(0.35, -0.25),
        ];
        const colors = [ink, 0x46516d, 0x97bcc9, milk, 0xb4acff, 0xebcfff, 0x6128b4];
        for (let i = 0; i < count; i++) {
          const j = (i + 1) % count;
          for (let k = 0; k < colors.length; k++) {
            const a = rings[k],
              b = rings[k + 1],
              light = 0.8 + random() * 0.47;
            facet(colors[k], [a[i], a[j], b[j], b[i]], [light, light, light * 0.86, light]);
          }
          const a = rings[6][i],
            b = rings[6][j];
          const tip = a.map((q, axis) =>
            axis === 2 ? r * (0.24 + random() * 0.27) : q * (0.43 + 0.57 * random()),
          );
          const shoulder = [a[0] * 0.68, a[1] * 0.68, -0.088 * r];
          facet(0x9953ff, [a, b, tip], [1.55, 0.58, 1.9]);
          facet(0x6927c6, [a, tip, shoulder], [0.77, 1.62, 0.36]);
          facet(0xe7c7ff, [b, shoulder, tip], [0.68, 0.25, 1.7]);
          // Unequal secondary points emerge from the deep violet lining.
          const centre = [0.061 * r, 0.041 * r, -0.347 * r];
          const l = 0.5 + 0.9 * random();
          const p = rings[7][i],
            q = rings[7][j];
          const tooth = [0.57 * p[0] + 0.16 * q[0], 0.57 * p[1] + 0.16 * q[1], (0.34 * l - 0.38) * r];
          facet(0xb896ff, [p, q, tooth], [0.63 * l, 0.32, 1.25 * l]);
          facet(0x5932ac, [p, tooth, centre], [0.71, l, 0.16]);
          facet(0x391e71, [tooth, q, centre], [1.23 * l, 0.56, 0.3]);
        }
      },
      -0.21,
      -0.789,
      -0.27,
    );
  }

  function label(x, y, z, w) {
    at(
      x,
      y,
      z,
      () => {
        panel(gold, 0, 0, 0, w, 0.128, 0.028, 0.026);
        panel(shell, 0, 0, 0.016, w - 0.05, 0.086, 0.014, 0.014);
        for (const t of sides) {
          const r = w * (t > 0 ? 0.26 : 0.18),
            y = 0.018 * t;
          relief(nut, 0.026, [
            [-r, y - 0.007],
            [r, y - 0.007],
            [r, y + 0.007],
            [-r, y + 0.007],
          ]);
        }
      },
      0,
      -0.805,
    );
  }
  // The two eastern displays only block their own base tiles. The apparent
  // glass tops at z=3 and 5 in the cartridge project over open walkways.
  function pedestal(x, z) {
    at(x, 0, z, () => {
      slab(cocoa, 0, 0.077, 0, 0.816, 0.128, 0.819, 0.157);
      slab(brass, 0, 0.151, 0, 0.777, 0.076, 0.779, 0.159);
      turn(
        0,
        0.189,
        0,
        [
          [0, 0.34],
          [0.06, 0.304, spice],
          [0.107, 0.247, gold],
          [0.266, 0.235, peacock],
          [0.319, 0.32, teal],
          [0.365, 0.345, brass],
        ],
        10,
      );
      for (let i = 0; i < 10; i++) {
        const a = (i * tau) / 10;
        drum(gold, 0.244 * sin(a), 0.385, 0.244 * cos(a), 0.017, 0.183, 6);
      }
      slab(nut, 0, 0.573, 0, 0.89, 0.128, 0.88, 0.163);
      slab(gold, 0, 0.64, 0, 0.882, 0.047, 0.865, 0.15);
      slab(ocean, 0, 0.685, 0, 0.83, 0.063, 0.81, 0.146);
      hoop(0x67dcd2, 0, 0.717, 0, 0.343, 0.014, half);
      if (z === 4) {
        cluster(0, 0.713, -0.032, 1.124, 0x12c8c1, 0x406de2);
      } else {
        ore(0, 0.703, -0.029, 0.326, 0.162, 0.263, ink);
        geode(0, 1.041, -0.031, 0.315);
      }
      for (const s of sides) {
        drum(brass, s * 0.341, 0.744, -0.309, 0.033, 0.09, 8);
        orb(flax, s * 0.341, 0.804, -0.309, 0.041);
      }
      label(0, 0.745, 0.358, 0.304);
    });
  }

  function drawer(x, y, z, w, h, c) {
    panel(cocoa, x, y, z, w, h, 0.062, 0.032);
    panel(c, x, y, z + 0.036, w - 0.038, h - 0.036, 0.046, 0.035);
    panel(brass, x, y, z + 0.064, min(0.22, w * 0.51), min(0.105, h * 0.49), 0.025, 0.028);
    orb(gold, x, y, z + 0.109, 0.061, 0.051, 0.056);
  }
  function dresser(x, y, z, w, h) {
    slab(nut, x, y + 0.104, z, w, 0.192, 0.783, 0.081);
    slab(cedar, x, y + 0.19, z, w, 0.078, 0.819);
    slab(spice, x, y + h / 2, z, w - 0.06, h - 0.12, 0.774);
    slab(brass, x, y + h - 0.123, z, w, 0.058, 0.822);
    slab(honey, x, y + h - 0.042, z, w + 0.028, 0.084, 0.897, 0.079);
  }
  function cabinet(x, books) {
    // Keep the cornice shallow so both shelves read from the field camera.
    at(x, 0, 0.951, () => {
      dresser(0, 0, 0, 1.928, 0.679);
      for (const s of sides) drawer(s * 0.439, 0.409, 0.38, 0.861, 0.327, books ? teal : cedar);
      panel(books ? peacock : ocean, 0, 1.367, -0.395, 1.934, 1.53, 0.131);
      for (const s of sides) {
        slab(books ? peacock : nut, s * 0.922, 1.347, -0.055, 0.124, 1.393, 0.73);
        slab(books ? teal : spice, s * 0.931, 1.348, 0.303, 0.157, 1.381, 0.135);
        slab(gold, s * 0.929, 1.347, 0.373, 0.029, 1.27, 0.021);
        for (const y of [0.734, 1.954]) slab(honey, s * 0.93, y, 0.295, 0.196, 0.099, 0.196);
      }
      slab(nut, 0, 2.052, -0.072, 2.041, 0.146, 0.842, 0.096);
      slab(gold, 0, 2.126, -0.069, 2.073, 0.061, 0.884, 0.102);
      slab(books ? teal : cedar, 0, 2.191, -0.067, 2.115, 0.112, 0.934, 0.117);
      patch(books ? jade : honey, 0, 2.25, -0.067, 1.967, 0.799, 0.083);
      patch(books ? peacock : spice, 0, 2.254, -0.067, 1.917, 0.75, 0.066);
      for (const s of sides)
        for (const t of sides) drum(gold, 0.878 * s, 2.259, -0.067 + 0.297 * t, 0.029, 0.016, 8);
      if (books) {
        // Rolled survey charts tied with red cord.
        for (const s of sides)
          at(
            -0.324,
            2.358,
            -0.067 + 0.119 * s,
            () => {
              turn(
                0,
                0,
                0,
                [
                  [-0.51, 0.101],
                  [-0.481, 0.107, flax],
                  [-0.19, 0.103, shell],
                  [-0.134, 0.109, wine],
                  [0.193, 0.103, milk],
                  [0.252, 0.108, red],
                  [0.47, 0.102, shell],
                  [0.492, 0.101, flax],
                  [0.497, 0.061, brass],
                ],
                10,
              );
            },
            -0.149,
            0,
            half,
          );
        slab(honey, 0, 1.302, -0.051, 1.781, 0.084, 0.779);
        const bindings = [red, 0x36567e, jade, 0x8072a6, honey, 0x337778, wine, 0x4b843e];
        for (let j = 0; j < 2; j++) {
          const y = j ? 1.345 : 0.684;
          let l = -0.832;
          for (let i = 0; i < (j ? 8 : 6); i++) {
            const w = 0.095 + random() * 0.076,
              h = 0.359 + random() * 0.208;
            if (l + w > 0.449) break;
            at(
              l + w * 0.5,
              y,
              -0.004 + 0.066 * random(),
              () => {
                slab(shell, 0, h / 2, -0.027, w - 0.012, h - 0.021, 0.367);
                slab(pick(bindings), 0, h / 2, 0.164, w, h, 0.093);
                for (const k of [0.147, 0.756, 0.834]) panel(flax, 0, h * k, 0.213, w * 0.83, 0.022, 0.012);
              },
              0,
              0,
              i === (j ? 7 : 5) ? -0.174 : 0,
            );
            l += w + 0.009;
          }
          for (let i = 0; i < 3; i++) {
            at(
              (l + 0.886) / 2,
              y + 0.059 + i * 0.122,
              0.011,
              () => {
                const w = 0.783 - l;
                slab(pick(bindings), 0, 0, 0, w, 0.119, 0.425, 0.025);
                panel(shell, 0, 0, 0.21, w - 0.043, 0.069, 0.022);
              },
              random() * 0.22 - 0.11,
            );
          }
        }
      } else {
        // Split nodule on a carved stand above the two display bays.
        slab(nut, 0.359, 2.293, -0.092, 0.798, 0.083, 0.488, 0.119);
        ore(0.356, 2.327, -0.079, 0.329, 0.257, 0.221, 0x95664d);
        for (let i = -1; i <= 1; i++)
          quartz(0.359 + 0.112 * i, 2.418, -0.065, 0.074, 0.338 - 0.12 * abs(i), 0xf4c063, -0.64 * i);
        for (const s of sides) {
          const u = s * 0.466;
          slab(peacock, u, 0.787, -0.028, 0.781, 0.204, 0.613, 0.094);
          slab(brass, u, 0.893, -0.028, 0.768, 0.049, 0.602, 0.085);
          if (s < 0) {
            cluster(u, 0.922, -0.02, 1.031, 0xff8a1f, 0xf55444);
          } else {
            ore(u, 0.915, -0.02, 0.337, 0.302, 0.274);
            // Pale edges and blue-green colour zoning on cubic fluorite.
            for (let j = 0; j < 5; j++)
              at(
                u + 0.18 * sin(j * 2.4),
                1.138 + j * 0.063,
                -0.045 + 0.116 * cos(j * 2.4),
                () => {
                  const c = j % 2 ? 0x699cfb : 0x53dfae;
                  slab(c, 0, 0, 0, 0.284, 0.284, 0.284, 0.043);
                  for (let i = 0; i < 3; i++)
                    at(
                      0,
                      0,
                      0,
                      () => {
                        patch(ice, 0, 0.144, 0, 0.236, 0.236);
                        patch(c, 0, 0.148, 0, 0.202, 0.202);
                        patch(blend(c, ocean, 0.41), 0, 0.152, 0, 0.138, 0.138);
                      },
                      0,
                      i === 1 ? half : 0,
                      i === 2 ? half : 0,
                    );
                },
                j * 0.943,
                -0.48,
                0.91 * j,
              );
          }
          label(u, 0.892, 0.304, 0.29);
          slab(gold, u, 1.959, -0.007, 0.475, 0.041, 0.231);
          slab(milk, u, 1.933, -0.007, 0.439, 0.021, 0.194);
          // Edge reflections only, so all the facets remain readable.
          for (const a of [-0.21, -0.123])
            relief(
              ice,
              0.312,
              [
                [u + a, 1.566],
                [u + a + 0.042, 1.573],
                [u + a + 0.221, 1.847],
                [u + a + 0.179, 1.84],
              ],
              [0.49, 0.54, 1, 1.1],
            );
        }
        slab(nut, 0, 1.346, 0.311, 0.072, 1.31, 0.067);
        slab(gold, 0, 1.345, 0.346, 0.028, 1.26, 0.022);
      }
    });
  }

  function globe(x, y, z) {
    turn(
      x,
      y,
      z,
      [
        [0, 0.258],
        [0.06, 0.276, nut],
        [0.098, 0.239, gold],
        [0.161, 0.124, brass],
        [0.275, 0.063, gold],
        [0.314, 0.095, brass],
      ],
      16,
    );
    at(
      x,
      y + 0.565,
      z,
      () => {
        orb(0x176fa3, 0, 0, 0, 0.302, 0.302, 0.302, 24);
        for (const [u, v, r] of [
          [-0.79, 0.66, 0.46],
          [-0.98, 0.24, 0.38],
          [-0.52, 0.037, 0.29],
          [0.42, 0.51, 0.42],
          [0.82, 0.83, 0.34],
          [0.17, -0.57, 0.45],
          [0.44, -0.39, 0.36],
          [1.23, -0.31, 0.23],
        ]) {
          const land = (a, f) => {
            const d = f * r * (0.88 + 0.12 * sin(4 * a + v) + 0.09 * cos(5 * a));
            const lon = u + sin(a) * d,
              lat = v + cos(a) * d;
            const x = sin(lon) * cos(lat),
              y = sin(lat),
              z = cos(lon) * cos(lat);
            return vertex(0.308 * x, 0.308 * y, 0.308 * z, f > 0.99 ? flax : 0x87bc47, 1, x, y, z);
          };
          const inner = seq(11, (i) => land((tau * i) / 11, 0.77));
          fan(land(0, 0), inner, true);
          join(
            inner,
            seq(11, (i) => land((tau * i) / 11, 1)),
          );
        }
        drum(gold, 0, 0, 0, 0.019, 0.851);
        hoop(gold, 0, 0, 0, 0.365, 0.026);
        hoop(brass, 0, 0, 0, 0.312, 0.012, half);
        for (const s of sides) orb(flax, 0, s * 0.429, 0, 0.039);
      },
      -0.146,
      -0.23,
      0.424,
    );
    hoop(gold, x, y + 0.526, z, 0.39, 0.022, half);
  }

  function clock(x, y, z) {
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
            [0, 0.476],
            [0.07, 0.529, nut],
            [0.114, 0.504, honey],
            [0.144, 0.471, brass],
            [0.172, 0.446, gold],
            [0.185, 0.398, ocean],
          ],
          32,
        );
        for (let i = 0; i < 12; i++)
          at(
            0,
            0.191,
            0,
            () => patch(i % 3 ? shell : gold, 0, 0, -0.326, i % 3 ? 0.023 : 0.057, i % 3 ? 0.061 : 0.106),
            (i * PI) / 6,
          );
        for (const s of sides)
          at(0, 0.202, 0, () => patch(flax, 0, 0, -0.096, 0.043, s < 0 ? 0.367 : 0.265), 0.98 * s);
        orb(coral, 0, 0.218, 0, 0.053);
      },
      0,
      0.983,
    );
  }

  // A spiral ammonite set into a slab of rust-red shale. The raised ribs
  // taper towards the umbilicus and run across the whorl, like the real shell.
  function fossil() {
    at(
      2.099,
      2.553,
      0.214,
      () => {
        panel(nut, 0, 0, -0.018, 0.935, 1.012, 0.137, 0.115);
        panel(gold, 0, 0, 0.062, 0.868, 0.956, 0.053, 0.097);
        panel(0x96513f, 0, 0, 0.097, 0.809, 0.893, 0.044, 0.078);
        const whorl = (t, v) => {
          const a = 4.56 * PI * t,
            r = 0.026 * exp(2.45 * t),
            k = r * 0.46;
          const d = r + k * sin(v) + 0.007 * cos(3 * a);
          return [0.04 + d * cos(a), 0.025 + d * sin(a), 0.124 + 0.65 * k * cos(v)];
        };
        sheet(68, 8, (u, v) => [
          ...whorl(u, (0.5 - v) * PI),
          0xfab969,
          0.85 + 0.27 * cos(v * PI) + 0.15 * sin(u * 136),
        ]);
        for (let i = 1; i < 19; i++) {
          const t = 0.408 + i * 0.0317;
          pipe(
            shell,
            0.004 + t * 0.005,
            seq(5, (j) => whorl(t + 0.012 * sin(j), -1.266 + j * 0.632)),
            5,
            4,
          );
        }
      },
      0,
      -0.295,
    );
  }

  function backWall() {
    panel(0xffdf9f, middle, 1.748, -0.096, map.width + 0.46, 3.55, 0.265, 0.089);
    panel(0xffedbb, middle, 2.06, 0.059, map.width + 0.15, 2.29, 0.08);
    for (const s of sides)
      for (const u of [2.287, 3.466, 5.55]) {
        const x = middle + s * u;
        slab(spice, x, 1.652, 0.118, 0.183, 3.389, 0.306);
        slab(honey, x, 1.706, 0.277, 0.094, 3.254, 0.043);
        for (const h of [0.97, 3.042]) slab(brass, x, h, 0.152, 0.227, 0.094, 0.351);
      }
    for (let i = 0; i < 25; i++)
      panel(i % 2 ? teal : 0x23817a, middle + (i - 12) * 0.445, 0.494, 0.319, 0.441, 1.034, 0.13);
    slab(nut, middle, 0.121, 0.452, map.width + 0.162, 0.239, 0.32);
    slab(honey, middle, 0.998, 0.382, map.width + 0.227, 0.115, 0.237);
    slab(nut, middle, 3.207, 0.037, map.width + 0.574, 0.207, 0.52);
    slab(brass, middle, 3.309, 0.063, map.width + 0.619, 0.059, 0.596);
    slab(cedar, middle, 3.42, -0.017, map.width + 0.726, 0.193, 0.742, 0.123);
    slab(honey, middle, 3.528, -0.06, map.width + 0.678, 0.055, 0.598, 0.085);
    for (const s of sides) {
      patch(cedar, middle, 3.56, -0.06 + s * 0.186, map.width + 0.408, 0.024);
      patch(brass, middle, 3.56, -0.06 + s * 0.147, map.width + 0.408, 0.021);
      for (const u of [2.287, 3.466, 5.55]) {
        const x = middle + s * u;
        slab(spice, x, 3.495, -0.026, 0.19, 0.16, 0.715);
        drum(gold, x, 3.585, -0.052, 0.064, 0.038, 8);
      }
    }
    // A deep tongue-and-groove window seat fills the blocked north row.
    slab(ocean, middle, 0.431, 0.94, 4.741, 0.818, 0.889);
    for (let i = -5; i <= 5; i++) panel(peacock, middle + i * 0.416, 0.454, 1.389, 0.404, 0.685, 0.066);
    slab(cedar, middle, 0.119, 1.405, 4.714, 0.151, 0.103);
    fossil();
    clock(7.881, 2.341, 0.231);
    pot(7.96, 0, 0.928, 1.39, true);
    for (const s of sides) {
      const x = middle + s * 4.47;
      panel(0xf7b951, x, 2.707, 0.143, 1.802, 0.613, 0.048, 0.169);
      panel(peacock, x, 2.707, 0.183, 1.719, 0.539, 0.052, 0.139);
      for (let i = -3; i <= 3; i++) {
        const u = x + i * 0.2,
          h = i ? 0.096 : 0.201;
        relief(i % 2 ? jade : flax, 0.22, [
          [u - 0.093, 2.706],
          [u, 2.706 - h],
          [u + 0.093, 2.706],
          [u, 2.706 + h],
        ]);
      }
    }
    finish("Sea-green matchboard and ship’s clock");
    bay();
    cabinet(0.5, false);
    dresser(2, 0, 0.959, 0.916, 1.019);
    for (const y of [0.377, 0.703]) drawer(2, y, 1.335, 0.748, 0.284, cedar);
    globe(2, 1.022, 0.948);
    pot(-0.102, 2.248, 0.839, 0.689, false);
    finish("Double mineral case and brass meridian");
    cabinet(9.5, true);
    pot(10.075, 2.248, 0.854, 0.731, true);
    for (const { x, z } of map.signs) if (x === 10) pedestal(x, z);
    finish("Field guides • aquamarine and amethyst");
  }

  // A travelling polarising microscope. The objective points down towards
  // the slide; the curved yoke stays behind the stage and focus wheels.
  function microscope() {
    slab(ocean, 0, 0.056, 0, 0.595, 0.105, 0.632, 0.174);
    slab(brass, 0, 0.11, 0, 0.531, 0.06, 0.574, 0.161);
    slab(peacock, 0, 0.144, 0, 0.504, 0.068, 0.549, 0.151);
    turn(0, 0.172, 0.088, [
      [0, 0.138],
      [0.051, 0.143, brass],
      [0.076, 0.116, gold],
      [0.087, 0.103, ice],
    ]);
    const yoke = [
      [0, 0.146, -0.121],
      [0, 0.314, -0.231],
      [0, 0.635, -0.231],
      [0, 0.758, -0.109],
      [0, 0.762, 0.051],
    ];
    pipe(brass, 0.081, yoke, 12, 10);
    pipe(
      flax,
      0.014,
      yoke.map(([x, y, z]) => [x + 0.08, y, z]),
      12,
    );
    for (const s of sides)
      at(
        0.094 * s,
        0.608,
        -0.222,
        () => {
          turn(0, 0, 0, [
            [-0.044, 0.063],
            [0.027, 0.063, brass],
            [0.039, 0.106, ink],
            [0.083, 0.112, gold],
            [0.099, 0.084, brass],
            [0.117, 0.042, flax],
          ]);
        },
        0,
        0,
        -s * half,
      );
    slab(ink, 0, 0.377, 0.046, 0.489, 0.065, 0.412);
    patch(silver, 0, 0.411, 0.053, 0.371, 0.142);
    drum(jade, 0, 0.425, 0.072, 0.054, 0.026);
    for (const s of sides) slab(gold, 0.156 * s, 0.43, 0.04, 0.029, 0.033, 0.25);
    at(
      0,
      0.534,
      0.086,
      () => {
        turn(
          0,
          0,
          0,
          [
            [0, 0.048],
            [0.066, 0.052, ink],
            [0.091, 0.092, gold],
            [0.143, 0.074, brass],
            [0.177, 0.114, flax],
            [0.253, 0.113, peacock],
            [0.267, 0.125, brass],
            [0.3, 0.119, gold],
            [0.563, 0.101, brass],
            [0.589, 0.129, gold],
            [0.631, 0.122, brass],
            [0.65, 0.091, ink],
            [0.727, 0.087, peacock],
            [0.75, 0.101, ink],
            [0.771, 0.079, 0x36859a],
          ],
          16,
        );
        drum(ice, 0.024, 0.774, 0.022, 0.024, 0.01);
      },
      0,
      -0.241,
      -0.416,
    );
  }

  function writingPlace() {
    patch(brass, 0, 0.003, 0, 1.203, 0.804, 0.107);
    patch(ocean, 0, 0.007, 0, 1.147, 0.748, 0.091);
    patch(peacock, 0, 0.011, 0, 1.066, 0.69, 0.076);
    // On load the cartridge replaces 2D1 with plain table edge 2F1 until
    // GAME_CLEAR. Use a writing folio appropriate to either state in the
    // static pack. Only the live object can offer Steven's message.
    at(
      -0.025,
      0.016,
      0.006,
      () => {
        slab(wine, 0, 0.024, 0, 0.73, 0.046, 0.523, 0.032);
        slab(flax, 0, 0.053, 0, 0.689, 0.041, 0.48);
        for (const s of sides) {
          sheet(8, 2, (u, v) => {
            const d = s < 0 ? 1 - u : u;
            return [
              s * (0.005 + 0.344 * d),
              0.079 + 0.039 * sin(d * PI) + 0.013 * d,
              0.234 - v * 0.46,
              milk,
              0.57 + 0.68 * sin(PI * 0.8 * d),
            ];
          });
        }
        patch(gold, 0, 0.093, 0.016, 0.031, 0.538);
        inlay(red, 0.097, [
          [-0.023, 0.233],
          [0.023, 0.233],
          [0.023, 0.318],
          [0, 0.29],
        ]);
        inlay(red, 0.097, [
          [-0.023, 0.233],
          [0, 0.29],
          [-0.023, 0.318],
        ]);
        for (const s of sides)
          for (let j = 0; j < 5; j++)
            sheet(5, 1, (u, v) => {
              const d = 0.193 + u * (j === 4 ? 0.414 : 0.631);
              return [
                s * (0.005 + 0.344 * d),
                0.084 + 0.039 * sin(d * PI) + 0.013 * d,
                -0.139 + j * 0.067 - s * v * 0.012,
                j === 0 ? honey : 0xbcaa91,
              ];
            });
      },
      -0.102,
    );
    // Gold-nibbed fountain pen and a square sea-glass inkwell.
    at(
      0.437,
      0.049,
      0.003,
      () => {
        turn(
          0,
          0,
          0,
          [
            [-0.287, 0.005],
            [-0.213, 0.023, gold],
            [-0.147, 0.027, ink],
            [-0.126, 0.032, flax],
            [0.104, 0.034, ocean],
            [0.122, 0.039, gold],
            [0.217, 0.042, ink],
            [0.238, 0.026, gold],
          ],
          8,
        );
      },
      0.286,
      -half,
    );
    slab(ocean, -0.472, 0.087, -0.178, 0.164, 0.143, 0.166, 0.033);
    turn(
      -0.472,
      0.143,
      -0.178,
      [
        [0, 0.079],
        [0.051, 0.046, teal],
        [0.055, 0.062, gold],
        [0.095, 0.059, brass],
      ],
      8,
    );
  }

  function sampleBox() {
    slab(nut, 0, 0.042, 0, 0.966, 0.082, 0.655, 0.065);
    patch(ink, 0, 0.087, 0, 0.884, 0.574);
    for (const s of sides) {
      slab(cedar, 0.454 * s, 0.101, 0, 0.053, 0.116, 0.626);
      slab(cedar, 0, 0.101, 0.298 * s, 0.943, 0.117, 0.054);
      slab(honey, 0.147 * s, 0.102, 0, 0.034, 0.109, 0.562);
    }
    slab(honey, 0, 0.103, 0, 0.87, 0.111, 0.035);
    const samples = [0xa4b3be, 0xe4704a, 0x5576b0, 0x56cd8d, 0xf7b32d, 0xdb99c1];
    // A paired habit study in each row. Keep the rough matrix underneath
    // the mounted specimens, with a fixed orientation for these tiny cuts.
    for (let i = 0; i < 6; i++) {
      const x = 0.29 * ((i % 3) - 1),
        z = i < 3 ? -0.138 : 0.138;
      const h = 0.131 + 0.088 * random();
      ore(x, 0.087, z, 0.122, i % 2 ? h : h * 0.52, 0.107, samples[i]);
      if (i === 0)
        at(
          x,
          0.186,
          z,
          () => {
            slab(0x8294b2, 0, 0, 0, 0.146, 0.143, 0.137, 0.014);
            slab(silver, 0.061, -0.035, 0.029, 0.096, 0.091, 0.091, 0.012);
          },
          0.38,
          -0.32,
          0.41,
        );
      if (i === 2) {
        quartz(x - 0.021, 0.127, z, 0.058, 0.218, 0x397bee, 0.21, -0.18, 0.28);
        quartz(x + 0.024, 0.135, z + 0.021, 0.042, 0.148, jade, -0.37, 0.18, -0.14);
      }
      if (i === 4)
        turn(
          x,
          0.132,
          z,
          [
            [0, 0.041],
            [0.068, 0.103, brass],
            [0.094, 0.093, gold],
            [0.141, 0.049, flax],
          ],
          8,
        );
    }
    panel(gold, 0, 0.083, 0.339, 0.158, 0.089, 0.025);
  }
  function hammer() {
    turn(
      0,
      0,
      0,
      [
        [-0.414, 0.043],
        [-0.387, 0.055, brass],
        [-0.155, 0.054, nut],
        [-0.122, 0.053, gold],
        [0.236, 0.036, honey],
        [0.272, 0.057, steel],
      ],
      9,
    );
    at(
      0,
      0.301,
      0,
      () => {
        turn(
          0,
          0,
          0,
          [
            [-0.156, 0.071],
            [-0.122, 0.079, silver],
            [-0.07, 0.059, steel],
            [0.053, 0.064, ink],
            [0.145, 0.041, steel],
            [0.221, 0.007, silver],
          ],
          7,
        );
      },
      0,
      0,
      half,
    );
  }

  function desk() {
    // The field prop renderer places #2 at y=0. Set a collector's well into
    // the northwest corner of the bench, open to both north and west aisles.
    // The brass recess stays in place if the gift is hidden or collected.
    patch(ocean, 4, 0.011, 3, 0.946, 0.946, 0.135);
    // The low lip carries the line of the desk down to the tray without
    // screening the ball from either interaction tile.
    for (const s of sides) {
      const h = s < 0 ? 0.127 : 0.186;
      slab(nut, 4 + s * 0.439, h / 2, 3, 0.085, h, 0.878);
      slab(gold, 4 + s * 0.439, h, 3, 0.091, 0.039, 0.88);
      slab(spice, 4, 0.058, 3 + s * 0.439, 0.88, 0.116, 0.081);
      slab(honey, 4, 0.122, 3 + s * 0.439, 0.874, 0.039, 0.083);
      for (const t of sides)
        turn(
          4 + s * 0.422,
          0,
          3 + t * 0.422,
          [
            [0, 0.068],
            [h + 0.018, 0.068, cedar],
            [h + 0.042, 0.076, gold],
            [h + 0.073, 0.052, brass],
          ],
          8,
        );
    }
    hoop(gold, 4, 0.031, 3, 0.324, 0.019, half);
    for (const s of sides)
      for (const t of sides)
        at(
          4,
          0.015,
          3,
          () =>
            inlay(teal, 0, [
              [0, -0.246],
              [0.08, -0.09],
              [0, 0],
              [-0.08, -0.09],
            ]),
          s * (t === 1 ? 0.785 : 2.356),
        );
    for (const s of sides)
      for (const t of sides) drum(brass, 4 + 0.347 * s, 0.019, 3 + 0.347 * t, 0.027, 0.018, 7);
    for (const x of [3.801, 4.82, 7.181])
      for (const z of x < 4 ? [4.217] : [2.82, 4.215]) {
        turn(
          x,
          0.009,
          z,
          [
            [0, 0.115],
            [0.069, 0.125, nut],
            [0.103, 0.12, gold],
            [0.189, 0.078, spice],
            [0.31, 0.098, cedar],
            [0.352, 0.132, brass],
            [0.486, 0.132, nut],
            [0.558, 0.163, cedar],
          ],
          10,
        );
      }
    slab(nut, 5.493, 0.452, 4.098, 3.561, 0.264, 0.471);
    slab(nut, 5.955, 0.448, 3.183, 2.54, 0.281, 1.028);
    for (const x of [4.145, 5.047, 5.951, 6.854]) drawer(x, 0.435, 4.316, 0.871, 0.23, spice);
    // A short pull-out tool wing south of the well, edged in lighter wood.
    for (const [x, z, w, d, y] of [
      [5.978, 3.5, 2.939, 1.891, 0.748],
      [4.036, 4.053, 0.969, 0.787, 0.603],
    ]) {
      slab(cocoa, x, y - 0.165, z, w - 0.042, 0.137, d - 0.047, 0.102);
      slab(gold, x, y - 0.112, z, w, 0.047, d, 0.126);
      slab(cedar, x, y - 0.057, z, w + 0.009, 0.109, d + 0.015, 0.126);
      patch(honey, x, y, z, w - 0.059, d - 0.061, 0.111);
      patch(flax, x, y + 0.004, z, w - 0.133, d - 0.135, 0.091);
      // Satin maple with a pool of darker stain under the tools.
      const top = y + 0.008;
      patch(0xe7a962, x, top, z, w - 0.188, d - 0.19, 0.075);
      const large = w > 1;
      sheet(large ? 31 : 9, large ? 16 : 6, (u, v) => {
        const dx = x + (w - 0.236) * (u - 0.5),
          dz = z + (d - 0.235) * (0.5 - v);
        const scope = exp(-8 * ((dx - 5.084) ** 2 + (dz - 3.065) ** 2));
        const box = exp(-(((dx - 6.745) / 0.545) ** 6) - ((dz - 3.038) / 0.401) ** 6);
        const grain = 0.019 * sin(dx * 6 + 17 * dz) + 0.035 * cos(dz * 31 + 2 * sin(dx * 3));
        const k = 1 + grain - 0.47 * scope - 0.36 * box - 0.26 * exp(-((dz - 3.94) ** 2) * 10);
        return [dx, top + 0.003, dz, 0xeab16a, k, 0, 1, 0];
      });
      for (const s of sides)
        for (const t of sides)
          drum(brass, x + s * (w / 2 - 0.122), y + 0.016, z + t * (d / 2 - 0.126), 0.043, 0.023, 8);
    }
    at(4.051, 0.673, 4.062, hammer, -0.766, half);
    at(5.095, 0.76, 3.065, microscope, 0.71);
    at(6.745, 0.76, 3.038, sampleBox, -0.095);
    at(6, 0.76, 3.938, writingPlace);
    // Hand lens over a loose stone, two worn field guides at the right.
    ore(4.994, 0.757, 3.979, 0.158, 0.095, 0.144, 0x58ac89);
    hoop(brass, 4.994, 0.878, 3.979, 0.168, 0.025, 1.39);
    pipe(
      nut,
      0.043,
      [
        [4.87, 0.866, 4.104],
        [4.701, 0.809, 4.271],
      ],
      1,
      8,
    );
    orb(gold, 4.71, 0.809, 4.263, 0.049);
    for (let i = 0; i < 2; i++) {
      at(
        6.955,
        0.758 + i * 0.135,
        3.963,
        () => {
          slab(i ? teal : red, 0, 0.068, 0, 0.466, 0.134, 0.606);
          panel(shell, 0.027, 0.068, 0.307, 0.384, 0.077, 0.016);
          patch(gold, -0.164, 0.14, 0, 0.021, 0.546);
          patch(flax, 0.041, 0.14, -0.077, 0.186, 0.123);
        },
        i ? -0.16 : 0.065,
      );
    }
    finish("Petrology bench • gift well and writing folio");
  }

  boards();
  rugs();
  cutaway();
  backWall();
  desk();
}
