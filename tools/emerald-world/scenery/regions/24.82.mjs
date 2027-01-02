// Sky Pillar • fourth gallery. The stairs face the eye of the storm.
export const name = "Sky Pillar 4F";
export const indoor = true;
export const actors = {};

export default function fourthGallery({ T, root, map, random }) {
  const { sin, cos, PI, hypot, abs, floor, exp, min, max } = Math;
  const tau = PI * 2,
    quarter = PI / 2;
  const range = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  const lerp = (a, b, t) => a + (b - a) * t;
  const rand = (a, b) => lerp(a, b, random());
  const pick = (a) => a[floor(random() * a.length)];
  const sides = [-1, 1],
    clamp = (v) => max(0, min(1, v));
  const clean = map.firstVisit;
  const midnight = 0x151637,
    ink = 0x22284c,
    denim = 0x354369,
    slate = 0x536383;
  const deep = 0x11364a,
    bronze = 0x995435,
    copper = 0xcb7939,
    ochre = 0xe49c44;
  const gold = 0xffc359,
    straw = 0xffdf89,
    cream = 0xffefc0;
  const spruce = 0x165152,
    teal = 0x177579,
    jade = 0x299980,
    patina = 0x57ba99;
  const mint = 0x9ee1bf,
    moss = 0x74ab44,
    pear = 0xc9dc58,
    rose = 0xf06647;
  const paints = new Map();
  function color(hex) {
    if (hex.isColor) return hex;
    if (!paints.has(hex)) paints.set(hex, new T.Color(hex));
    return paints.get(hex);
  }
  const tint = (c, k) => color(c).clone().multiplyScalar(k);
  const mix = (a, b, t) => color(a).clone().lerp(color(b), clamp(t));
  const sun = tint(0xffed91, 1.92),
    flash = tint(0x70fff6, 1.85);

  // Index smooth bands together, splitting the normals at cut edges.
  const surface = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  let xyz = [],
    rgb = [],
    indices = [],
    frame = new T.Matrix4();
  const point = new T.Vector3();
  function local(x, y, z, draw, yaw = 0, pitch = 0, roll = 0, scale = 1) {
    const parent = frame;
    frame = new T.Matrix4().makeRotationFromEuler(new T.Euler(pitch, yaw, roll, "YXZ"));
    frame
      .scale(new T.Vector3(scale, scale, scale))
      .setPosition(x, y, z)
      .premultiply(parent);
    draw();
    frame = parent;
  }
  function v(x, y, z, c) {
    point.set(x, y, z).applyMatrix4(frame).toArray(xyz, xyz.length);
    color(c).toArray(rgb, rgb.length);
    return xyz.length / 3 - 1;
  }
  function finish(label) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    const mesh = new T.Mesh(g, surface);
    mesh.name = label;
    mesh.castShadow = mesh.receiveShadow = true;
    root.add(mesh);
    xyz = [];
    rgb = [];
    indices = [];
  }
  function face(c, ...ps) {
    const start = xyz.length / 3;
    for (const [x, y, z, hue = c] of ps) v(x, y, z, hue);
    for (let i = 2; i < ps.length; i++) indices.push(start, start + i - 1, start + i);
  }
  function chevron(s, dir, y, z, c) {
    const ps = [
      [0, y + 0.19 * dir, z],
      [s * 0.148, y - 0.034 * dir, z],
      [s * 0.148, y - 0.164 * dir, z],
      [0, y + 0.021 * dir, z],
    ];
    face(c, ...(s * dir > 0 ? ps.reverse() : ps));
  }
  function quad(a, b, c, d) {
    indices.push(a, b, d, d, b, c);
  }
  function join(lo, hi, n, wrap = true) {
    for (let i = 0; i < (wrap ? n : n - 1); i++) {
      const j = (i + 1) % n;
      quad(lo + i, hi + i, hi + j, lo + j);
    }
  }
  function lid(lo, n, mid) {
    for (let i = 0; i < n; i++) indices.push(lo + i, mid, lo + ((i + 1) % n));
  }
  // Horizontal footprints run clockwise on the map. Each course has its
  // own inset and centre, so even the heavy wall stones can lean and chip.
  function courses(outline, rows) {
    let last;
    for (const [y, r, c, x = 0, z = 0] of rows) {
      if (!r) {
        lid(last, outline.length, v(x, y, z, c));
        return;
      }
      const start = xyz.length / 3;
      for (const [u, w] of outline) v(x + u * r, y, z + w * r, c);
      if (last !== undefined) join(last, start, outline.length);
      last = start;
    }
  }
  function lathe(x, z, rows, n = 10, ratio = 1, phase = 0) {
    local(x, 0, z, () =>
      courses(
        range(n, (i) => {
          const a = phase + (tau * i) / n;
          return [cos(a), sin(a) * ratio];
        }),
        rows,
      ),
    );
  }
  function slab(x, y, z, w, h, d, c, cut = 0.06, edge = min(0.035, h * 0.24), top = c) {
    const a = w / 2,
      b = d / 2,
      t = min(cut, a * 0.84, b * 0.84);
    const base = [
      [-a + t, -b],
      [a - t, -b],
      [a, -b + t],
      [a, b - t],
      [a - t, b],
      [-a + t, b],
      [-a, b - t],
      [-a, -b + t],
    ];
    const k = 1 - min(0.19, edge / min(a, b));
    courses(base, [
      [y - h, k, tint(c, 0.46), x, z],
      [y - h + edge, 1, tint(c, 0.76), x, z],
      [y - edge, 1, c, x, z],
      [y, k, top, x, z],
      [y, 0, top, x, z],
    ]);
  }
  function rod(a, b, r, c, end = r, tip = c, n = 6) {
    const p = new T.Vector3(...a),
      d = new T.Vector3(...b).sub(p).normalize();
    const u = new T.Vector3(abs(d.y) > 0.94 ? 1 : 0, abs(d.y) > 0.94 ? 0 : 1, 0).cross(d).normalize();
    const w = u.clone().cross(d);
    const start = xyz.length / 3;
    for (const [x, y, z, radius, hue] of [
      [...a, r, c],
      [...b, end, tip],
    ]) {
      for (let i = 0; i < n; i++) {
        const m = cos((i * tau) / n) * radius,
          k = sin((i * tau) / n) * radius;
        v(x + m * u.x + k * w.x, y + m * u.y + k * w.y, z + m * u.z + k * w.z, hue);
      }
    }
    join(start, start + n, n);
  }
  function kite(x, y, z, w, h, c, depth = 0.032) {
    const k = v(x, y, z + depth, c);
    v(x - w, y, z, tint(c, 0.52));
    v(x, y - h, z, tint(c, 0.75));
    v(x + w, y, z, c);
    v(x, y + h, z, tint(c, 1.36));
    for (let i = 0; i < 4; i++) indices.push(k, k + 1 + i, k + 1 + ((i + 1) % 4));
  }
  function band(x, y, z, inner, outer, c, d = c, a = 0, b = tau, n = 40) {
    const start = xyz.length / 3;
    for (const r of [inner, outer])
      for (let i = 0; i <= n; i++) {
        const t = lerp(a, b, i / n);
        v(x + r * cos(t), y, z + r * sin(t), r === inner ? c : d);
      }
    join(start + n + 1, start, n + 1, false);
  }
  function almond(x, y, z, dx, dz, w, c, edge = c) {
    const l = hypot(dx, dz),
      a = (-dz * w) / l,
      b = (dx * w) / l;
    face(c, [x - dx, y, z - dz, edge], [x + a, y, z + b], [x + dx, y, z + dz], [x - a, y, z - b, edge]);
  }

  const live = (id) => id === 0x236 || id === 0x237;
  const rubble = (id) => [0x207, 0x20f, 0x217, 0x21f].includes(id);
  const rocks = [],
    panels = [],
    pavement = [],
    voids = [];
  const shaftTiles = new Set([0x238, 0x239, 0x23a, 0x240, 0x241, 0x242, 0x249, 0x24a, 0x24d]);
  for (let z = 0; z < map.height; z++)
    for (let x = 0; x < map.width; x++) {
      const id = map.tile(x, z);
      if (map.solid(x, z)) {
        if (shaftTiles.has(id)) voids.push([x, z]);
        if (!rubble(id)) continue;
        rocks.push({ x, z, id });
      }
      if (z < 2) continue;
      if (live(id)) panels.push({ x, z });
      else pavement.push({ x, z, id });
    }
  const minX = min(...voids.map((p) => p[0])) - 0.5,
    maxX = max(...voids.map((p) => p[0])) + 0.5;
  const minZ = min(...voids.map((p) => p[1])) - 0.5,
    maxZ = max(...voids.map((p) => p[1])) + 0.5;
  const cx = (minX + maxX) / 2,
    cz = (minZ + maxZ) / 2,
    span = maxX - minX;
  // The rock overlay starts above zero. Give the whole square, including
  // corners shared by two bike lanes, to the live IceGym surface.
  for (const { x, z } of panels)
    face(
      0x77758a,
      [x - 0.5, 0, z - 0.5],
      [x - 0.5, 0, z + 0.5],
      [x + 0.5, 0, z + 0.5],
      [x + 0.5, 0, z - 0.5],
    );
  finish("Trapdoor beds");

  // The flagstones span several metatiles. Clip a staggered stone field
  // to the cartridge footprint, including each missing trapdoor square.
  function clip(poly, dx, dz, d) {
    const out = [];
    let a = poly.at(-1);
    if (!a) return out;
    let h = a[0] * dx + a[1] * dz - d;
    for (const b of poly) {
      const k = b[0] * dx + b[1] * dz - d;
      if (h > 0 !== k > 0) out.push([lerp(a[0], b[0], h / (h - k)), lerp(a[1], b[1], h / (h - k))]);
      if (k <= 0) out.push(b);
      a = b;
      h = k;
    }
    return out;
  }
  const seeds = [];
  for (let j = 0; j < 12; j++)
    for (let i = 0; i < 12; i++) {
      const x = -2 + i * 1.54 + (j % 2) * 0.68 + rand(-0.29, 0.29),
        z = 0.27 + 1.31 * j + rand(-0.27, 0.27);
      seeds.push({ x, z, hue: mix(0x79a9a6, 0xe8c99a, rand(0.17, 0.89)), k: rand(0.87, 1.1) });
    }
  function glaze(x, z, stone) {
    let shade = clamp((z - 1.41) * 1.6);
    for (const r of rocks) {
      const d = (x - r.x) ** 2 + (z - r.z) ** 2;
      if (d < 1.12) shade = min(shade, clamp((d - 0.066) * 1.24));
    }
    const near = min(x + 0.5, 13.5 - x, 13.5 - z, max(abs(x - cx) - span / 2, abs(z - cz) - span / 2));
    const streak = cos(0.8 * x + 0.43 * z + 0.38 * sin(z * 1.4)) * 0.5 + 0.5;
    const l = 0.76 + 0.24 * clamp(near * 1.5) + 0.07 * sin(x * 3.3 + z * 1.3) + 0.03 * cos(z * 9 - 3 * x);
    const base = mix(mix(0x428784, stone.hue, 0.42 + 0.58 * clamp(near)), 0xffdfae, 0.36 * streak);
    return tint(mix(0x404265, base, 0.27 + 0.73 * shade), stone.k * l);
  }
  for (const { x, z } of pavement) {
    face(
      0x656977,
      [x - 0.5, -0.035, z - 0.5],
      [x - 0.5, -0.035, z + 0.5],
      [x + 0.5, -0.035, z + 0.5],
      [x + 0.5, -0.035, z - 0.5],
    );
    const near = seeds.filter((p) => abs(x - p.x) < 2.2 && abs(z - p.z) < 2.16);
    for (const s of near) {
      let poly = [
        [x - 0.5, z - 0.5],
        [x - 0.5, z + 0.5],
        [x + 0.5, z + 0.5],
        [x + 0.5, z - 0.5],
      ];
      for (const q of near) {
        if (q === s) continue;
        const dx = q.x - s.x,
          dz = q.z - s.z;
        poly = clip(poly, dx, dz, (dx * (q.x + s.x) + dz * (q.z + s.z)) * 0.5 - 0.008 * hypot(dx, dz));
        if (poly.length < 3) break;
      }
      if (poly.length < 3) continue;
      let area = 0;
      const center = poly.reduce(
        ([u, w], [a, b], i) => {
          const [c, d] = poly[(i + 1) % poly.length];
          area += b * c - a * d;
          return [u + a / poly.length, w + b / poly.length];
        },
        [0, 0],
      );
      if (area < 0.00025) continue;
      const start = xyz.length / 3;
      for (const [a, b] of poly.reverse()) v(a, 0, b, glaze(a, b, s));
      lid(start, poly.length, v(center[0], 0, center[1], glaze(...center, s)));
    }
  }
  finish("Honey limestone • worn faces");

  // The outer turns follow an old brass wind dial. Stop the marquetry at
  // every fault and embed the edging inside the stone, clear of the lanes.
  function sound(x, z, r) {
    for (const a of sides)
      for (const b of sides) {
        const i = Math.round(x + a * r),
          j = Math.round(z + b * r);
        if (i < 0 || i >= map.width || j < 2 || j >= map.height || live(map.tile(i, j)) || map.solid(i, j))
          return false;
      }
    return true;
  }
  for (const [r, w, y, c, b] of [
    [5.28, 0.119, 0.004, 0x547c7b, 0x387172],
    [5.21, 0.021, 0.006, 0x97633f, straw],
    [5.37, 0.035, 0.006, 0x936943, straw],
    [5.52, 0.018, 0.005, 0x887459, 0x847958],
  ]) {
    for (let i = 0; i < 180; i++) {
      const a = (i * tau) / 180,
        t = a + PI / 180;
      if (!sound(cx + r * cos(t), cz + r * sin(t), r * 0.018 + w * 0.5)) continue;
      band(cx, y, cz, r - w / 2, r + w / 2, c, b, a, a + tau / 180, 1);
    }
  }
  for (let i = 0; i < 64; i++) {
    const a = (i * tau) / 64,
      x = cx + 5.28 * cos(a),
      z = cz + 5.28 * sin(a);
    const k = i % 4 ? 0.063 : 0.215;
    if (!sound(x, z, k + 0.02)) continue;
    almond(x, 0.009, z, k * cos(a), k * sin(a), k * 0.53, bronze, deep);
    almond(x, 0.012, z, k * 0.79 * cos(a), k * 0.79 * sin(a), k * 0.34, straw, gold);
  }
  // Swept feather inlay inside the dial. Erode it a feather at a time
  // where the arcade has broken away. Leave the paired drop clear.
  for (let j = 0; j < 8; j++)
    for (const s of sides)
      for (let i = 0; i < 5; i++) {
        const a = (j * PI) / 4 + s * (0.023 + 0.035 * i),
          r = 4.93 + 0.029 * i;
        const x = cx + r * cos(a),
          z = cz + r * sin(a);
        const k = 0.216 - 0.026 * i;
        if (!sound(x, z, k + 0.057)) continue;
        const dx = k * cos(a - 0.68 * s),
          dz = k * sin(a - 0.68 * s);
        almond(x, 0.004, z, dx, dz, 0.065, 0x738477, 0x9c825e);
        almond(x, 0.007, z, dx * 0.815, dz * 0.815, 0.044, 0xb49462, 0x55877a);
        almond(x, 0.01, z, dx * 0.691, dz * 0.691, 0.012, 0xf7d58f);
      }
  for (const { x, z, id } of pavement) {
    // Ochre dust, pale inclusions, and minute flakes of fallen glaze.
    for (let i = 0, n = rand(1, 4); i < n; i++) {
      const u = x + rand(-0.31, 0.31),
        w = z + rand(-0.34, 0.34);
      const r = rand(0.013, 0.059),
        c = pick([0xb49e78, 0xf5dba6, 0x918673, 0xcbba8d]);
      for (let j = 0; j < 3; j++) {
        const a = u + rand(-0.09, 0.09),
          b = w + rand(-0.07, 0.07);
        almond(a, 0.003, b, r * (1 - 0.24 * j), -0.23 * r, r * rand(0.2, 0.51), c);
      }
    }
    if (id === 0x235) {
      if (x > 0) {
        const u = x - 0.5;
        face(
          0x6c7674,
          [u - 0.026, 0.004, 1.51],
          [u - 0.026, 0.004, 2.49],
          [u + 0.026, 0.004, 2.49],
          [u + 0.026, 0.004, 1.51],
        );
        almond(u, 0.007, 2, 0, 0.206, 0.071, teal, deep);
        almond(u, 0.01, 2, 0, 0.116, 0.043, straw, copper);
      }
    }
  }
  finish("Remains of the wind dial");

  // Cupped leaves, folded around a raised midrib.
  function spray(x, y, z, size, bloom = false) {
    const count = 7 + floor(4 * random());
    for (let i = 0; i < count; i++) {
      const a = i * 2.4 + x,
        k = rand(0.58, 1) * size,
        r = k * (1 - (i / count) * 0.6);
      const dx = cos(a) * r,
        dz = sin(a) * r,
        h = k * (0.5 + i / count);
      const base = v(x, y, z, spruce);
      const c = pick([jade, moss, 0x90bf46, 0x549643, 0x3a9462]);
      v(x + dx * 0.53 - dz * 0.23, y + h * 0.62, z + dz * 0.53 + dx * 0.23, c);
      v(x + dx * 0.56, y + h * 0.87, z + dz * 0.56, mix(c, pear, 0.38));
      v(x + dx * 0.53 + dz * 0.23, y + h * 0.64, z + dz * 0.53 - dx * 0.23, tint(c, 0.73));
      v(x + dx, y + h * 0.78, z + dz, mix(c, pear, 0.76));
      indices.push(
        base,
        base + 1,
        base + 2,
        base,
        base + 2,
        base + 3,
        base + 1,
        base + 4,
        base + 2,
        base + 2,
        base + 4,
        base + 3,
      );
    }
    if (bloom)
      for (let i = 0; i < 3; i++) {
        const a = i * 2.4,
          r = size * rand(0.11, 0.18),
          h = y + size * rand(0.68, 1.16);
        const u = x + size * 0.44 * cos(a),
          w = z + size * 0.44 * sin(a);
        rod([x, y, z], [u, h, w], r * 0.22, moss, r * 0.13, pear, 4);
        for (let j = 0; j < 5; j++) {
          const t = (j * tau) / 5;
          almond(
            u + 0.54 * r * cos(t),
            h,
            w + 0.54 * r * sin(t),
            r * 0.7 * cos(t),
            r * 0.7 * sin(t),
            r * 0.54,
            rose,
            0xffb17a,
          );
        }
        lathe(
          u,
          w,
          [
            [h - 0.012, r * 0.54, gold],
            [h + r * 0.44, 0, cream],
          ],
          5,
        );
      }
  }

  // Sheared column drums and chips. A short lower pile leaves the
  // single-tile passage immediately north of the blockage in view.
  function shard(x, z, r, h, c, worked = false) {
    const n = worked ? 7 : 6,
      a = rand(0, PI);
    const foot = range(n, (i) => {
      const t = (i * tau) / n + a,
        k = rand(0.74, 1);
      return [cos(t) * r * k, sin(t) * r * k];
    });
    const u = rand(-0.19, 0.19) * r,
      w = rand(-0.16, 0.16) * r;
    if (r < 0.1) {
      courses(foot, [
        [-0.01, 1, tint(c, 0.59), x, z],
        [h * 0.8, 0.74, c, x + u, z + w],
        [h, 0, mix(c, 0xb4c3bf, 0.47), x + u, z + w],
      ]);
      return;
    }
    const rows = [
      [-0.021, 0.96, tint(c, 0.47)],
      [h * 0.17, 1, tint(c, 0.64)],
    ];
    if (worked)
      rows.push(
        [h * 0.46, 0.89, teal],
        [h * 0.49, 0.91, copper],
        [h * 0.57, 0.9, straw],
        [h * 0.59, 0.86, deep],
      );
    if (r > 0.3) rows.push([h * 0.69, 0.862, teal, u, w], [h * 0.735, 0.872, patina, u, w]);
    rows.push(
      [h * 0.76, 0.84, c, u, w],
      [h * 0.93, 0.75, mix(c, 0x8dabb1, 0.36), u, w],
      [h, 0.56, mix(c, 0x89a697, 0.59), u, w],
      [h * 1.04, 0, mix(c, 0xe3d7a7, 0.53), u, w],
    );
    const start = xyz.length / 3;
    local(x, 0, z, () => courses(foot, rows));
    // Cut a sloping plane through the weathered crown.
    const tilt = (rand(-0.31, 0.31) * h) / r;
    for (let i = start + 2 * n; i < xyz.length / 3; i++)
      xyz[3 * i + 1] += ((xyz[3 * i] - x) * tilt * xyz[3 * i + 1]) / h;
    // A cool vein on the broken planes, washed out on the sunward face.
    for (let i = start; i < xyz.length / 3 - 1; i++) {
      const t = i - start;
      // Spall one corner below the plant seat. The torn edge exposes
      // a warmer mineral layer beneath the surviving green glaze.
      const row = floor(t / n),
        chip = r > 0.3 && t % n === floor((a * n) / PI);
      if (chip && row >= rows.length - 5 && row < rows.length - 2) {
        xyz[3 * i] = lerp(xyz[3 * i], x + u, 0.16);
        xyz[3 * i + 2] = lerp(xyz[3 * i + 2], z + w, 0.16);
        color(row === rows.length - 4 ? 0xddb87a : 0x526483).toArray(rgb, 3 * i);
      }
      const k = 0.86 + 0.18 * sin(2.1 * (t % n) + a) + 0.12 * cos(a + row * 1.8);
      for (let j = 0; j < 3; j++) rgb[3 * i + j] *= k;
    }
  }
  for (const { x, z, id } of rocks) {
    const large = id === 0x20f || id === 0x207;
    const side = pick(sides),
      c = pick([0x586785, 0x576483, 0x487181, 0x5c7283, 0x4e5574]);
    const h = large ? rand(0.59, 0.81) : rand(0.35, 0.49);
    const base = xyz.length / 3;
    for (let i = 0; i < 10; i++) {
      const a = (tau * i) / 10,
        r = rand(0.418, 0.48);
      v(x + r * cos(a), 0.006, z + r * sin(a), 0x686a69);
    }
    lid(base, 10, v(x, 0.006, z, 0x24233c));
    shard(x - side * 0.079, z - 0.061, large ? 0.388 : 0.328, h, c, large && random() < 0.66);
    shard(x + side * 0.27, z + 0.121, 0.217, h * rand(0.5, 0.82), slate);
    shard(x - side * 0.154, z + 0.286, 0.152, h * 0.41, denim);
    for (let j = 0; j < 6; j++) {
      const t = rand(0, tau),
        d = rand(0.345, 0.406);
      shard(x + d * cos(t), z + d * sin(t), rand(0.04, 0.091), rand(0.055, 0.138), pick([teal, slate, c]));
    }
    spray(x + side * 0.263, 0.079, z - 0.201, rand(0.196, 0.234), random() < 0.42);
    spray(x - side * 0.121, h * 0.91, z - 0.094, 0.29, random() < 0.22);
  }
  finish("Shattered columns • live collision");

  function finial(x, y, z, k) {
    local(
      x,
      y,
      z,
      () => {
        lathe(
          0,
          0,
          [
            [0, 0.21, deep],
            [0.075, 0.235, ochre],
            [0.13, 0.18, straw],
            [0.19, 0.115, teal],
            [0.36, 0.156, jade],
            [0.45, 0.114, mint],
            [0.485, 0.122, copper],
            [0.52, 0.099, straw],
            [0.79, 0, gold],
          ],
          8,
        );
      },
      0,
      0,
      0,
      k,
    );
  }
  function lamp(x, y, z, k) {
    local(
      x,
      y,
      z,
      () => {
        lathe(
          0,
          0,
          [
            [0, 0.15, ink],
            [0.11, 0.225, copper],
            [0.15, 0.218, gold],
            [0.18, 0.16, bronze],
            [0.25, 0.174, 0xff9226],
            [0.45, 0.22, sun],
            [0.65, 0.164, 0xffc23e],
            [0.68, 0.235, bronze],
            [0.716, 0.278, straw],
            [0.748, 0.276, spruce],
            [0.92, 0.104, jade],
            [0.97, 0.082, gold],
            [1.075, 0, cream],
          ],
          8,
        );
        for (let j = 0; j < 4; j++) {
          const a = quarter * (j + 0.5),
            dx = cos(a),
            dz = sin(a);
          rod(
            [dx * 0.185, 0.166, dz * 0.185],
            [dx * 0.208, 0.691, dz * 0.208],
            0.023,
            bronze,
            0.014,
            gold,
            4,
          );
        }
      },
      0,
      0,
      0,
      k,
    );
  }
  function column(x, z, h, r) {
    lathe(
      x,
      z,
      [
        [-0.23, r, midnight],
        [0.085, r, denim],
        [0.148, r * 0.88, slate],
        [0.18, r * 0.89, bronze],
        [0.24, r * 0.84, straw],
        [0.27, r * 0.73, deep],
        [0.49, r * 0.68, teal],
        [h - 0.42, r * 0.6, jade],
        [h - 0.38, r * 0.735, mint],
        [h - 0.35, r * 0.76, bronze],
        [h - 0.3, r * 0.75, gold],
        [h - 0.22, r * 0.99, teal],
        [h - 0.117, r * 1.06, deep],
        [h - 0.043, r * 1.13, ochre],
        [h, r, cream],
        [h, 0, gold],
      ],
      10,
      1,
      0.314,
    );
    for (let j = 0; j < 5; j++) {
      const a = ((j + 0.5) * PI) / 5;
      rod(
        [x + 0.657 * r * cos(a), 0.34, z + 0.657 * r * sin(a)],
        [x + 0.58 * r * cos(a), h - 0.44, z + 0.58 * r * sin(a)],
        r * 0.047,
        spruce,
        r * 0.042,
        patina,
        4,
      );
    }
  }

  // Folded vanes radiate from the keystone. Echo the same insignia on
  // the outriggers, where the wind has bent them nearly horizontal.
  function wing(x, y, z, s, k) {
    for (let i = 0; i < 4; i++) {
      const h = y - i * 0.096 * k,
        l = (0.87 - i * 0.137) * k;
      const tip = [x + s * l, h + k * (0.53 - i * 0.122), z + 0.045 * k, straw];
      const elbow = [x + s * l * 0.68, h + k * (0.22 - i * 0.08), z + 0.019 * k];
      const root = [x, h, z, copper],
        low = [x + s * l * 0.71, h + k * (0.061 - i * 0.068), z - 0.027 * k];
      const mid = [x + s * l * 0.48, h + k * (0.08 - i * 0.045), z + 0.08 * k];
      const ridge = [x + s * l * 0.53, h + k * (0.004 - i * 0.034), z + 0.045 * k];
      const tri = (c, a, b, d) => (s > 0 ? face(c, a, b, d) : face(c, b, a, d));
      tri(gold, root, mid, elbow);
      tri(straw, elbow, mid, tip);
      tri(ochre, root, ridge, mid);
      tri(gold, mid, ridge, tip);
      tri(teal, root, low, ridge);
      tri(patina, ridge, low, tip);
    }
  }
  // Swept ceramic eaves. The outside ribs wind up at the corners.
  function eave(x, y, z, w, depth) {
    const k = 12;
    function P(u, t, h = 0) {
      const curve = 0.34 * (1 - t) ** 2 + (0.042 + 0.195 * t) * u ** 6;
      return [x + u * w * (0.381 + 0.119 * t), y + curve + h, z + (t - 0.5) * depth];
    }
    for (let i = 0; i < k; i++) {
      const a = (i * 2) / k - 1,
        b = ((i + 1) * 2) / k - 1;
      const c = [0x216963, 0x288577, 0x247373, 0x367a73][i % 4];
      for (let j = 0; j < 4; j++) {
        const t = j / 4,
          f = t + 0.25;
        face(c, P(a, t), P(a, f), P(b, f), P(b, t));
        if (i === 0 || i === k - 1) {
          const s = i === 0 ? -1 : 1;
          rod(P(s, t), P(s, f), 0.059, copper, 0.059, gold);
        }
        rod(P(a, t, 0.002), P(a, f, 0.002), 0.032, spruce, 0.033, patina, 5);
      }
      face(ochre, P(a, 1, -0.128), P(b, 1, -0.128), P(b, 1), P(a, 1));
      rod(P(a, 1), P(b, 1), 0.045, ochre, 0.045, straw);
    }
    for (const s of sides) finial(...P(s, 1), 0.412);
    rod(P(-1, 0), P(1, 0), 0.086, teal, 0.084, patina);
  }
  function gateway({ x, z, to }) {
    const up = map.tile(x, z) === 0x244 && to === "24.84";
    const tone = up ? gold : mint,
      jewel = up ? sun : flash;
    local(x, 0, z, () => {
      // Landings at the warp centre. Let the stair vanish into a deep
      // vaulted throat north of the tile, above or below the landing.
      face(midnight, [-0.93, -1, -1.72], [0.93, -1, -1.72], [0.93, 2.41, -1.72], [-0.93, 2.41, -1.72]);
      for (const s of sides) {
        const a = s * 0.674;
        face(
          deep,
          [a, -0.92, -1.72, midnight],
          [a, -0.92, -0.19],
          [a, 1.69, -0.19],
          [a, 1.69, -1.72, midnight],
        );
      }
      for (let i = 0; i < 7; i++) {
        const y = (up ? 1 : -1) * 0.122 * (i + 1),
          w = -0.586 - i * 0.172;
        const c = mix(up ? 0xfce2a5 : patina, midnight, i * 0.16);
        slab(0, y, w, 1.37, 0.266, 0.172, tint(c, 0.63), 0.012, 0.012, c);
        face(
          tint(c, 1.23),
          [-0.66, y + 0.005, w + 0.031],
          [-0.66, y + 0.005, w + 0.074],
          [0.66, y + 0.005, w + 0.074],
          [0.66, y + 0.005, w + 0.031],
        );
      }
      face(0x445471, [-0.72, 0, -0.5], [-0.72, 0, 0.5, 0xb8b296], [0.72, 0, 0.5, 0xb8b296], [0.72, 0, -0.5]);
      if (!up) face(ink, [-0.675, -0.16, -0.5], [-0.675, 0, -0.5], [0.675, 0, -0.5], [0.675, -0.16, -0.5]);
      for (const s of sides) {
        const a = s * 0.478;
        slab(a, 0.012, 0.12, 0.06, 0.08, 0.734, bronze, 0.012, 0.008, tone);
        for (const b of [0, 0.138]) {
          const dir = up ? -1 : 1;
          const ps = [
            [0, 0.012, 0.113 + b + 0.089 * dir],
            [0.224 * s, 0.012, 0.113 + b - 0.048 * dir],
            [0.224 * s, 0.012, 0.183 + b - 0.048 * dir],
            [0, 0.012, 0.183 + b + 0.089 * dir],
          ];
          face(tone, ...(s > 0 ? ps.reverse() : ps));
        }
      }
      // Recessed archivolts: wall, bronze reveal, rib of jade, gold lid.
      const n = 24,
        spring = 1.13;
      const arch = (r, a, d) => [r * cos(a), spring + r * sin(a) * (1 + 0.19 * sin(a) ** 6), d];
      const rows = [
        [0.664, -1.72, midnight],
        [0.664, -0.149, denim],
        [0.693, -0.084, ochre],
        [0.729, -0.082, straw],
        [0.762, -0.13, ink],
        [0.85, -0.047, teal],
        [0.855, 0.035, mint],
        [0.902, 0.067, teal],
        [1.113, 0.043, deep],
        [1.18, -0.113, spruce],
        [1.212, -0.145, bronze],
        [1.242, -0.122, gold],
        [1.266, -0.14, ochre],
        [1.29, -0.295, ink],
      ];
      for (const [r, d, c] of rows) {
        const b = xyz.length / 3;
        for (let i = 0; i <= n; i++) v(...arch(r, (i * PI) / n, d), c);
        if (r !== rows[0][0] || d !== rows[0][1]) join(b - n - 1, b, n + 1, false);
      }
      for (let i = 0; i < 13; i++) {
        const a = ((i + 0.031) * PI) / 13,
          b = ((i + 0.969) * PI) / 13;
        const p = (r, t, d) => arch(r, t, d);
        const c = pick([jade, teal, 0x4b9986, 0x458781]);
        face(c, p(0.91, a, 0.074), p(1.114, a, 0.059), p(1.114, b, 0.059), p(0.91, b, 0.074));
        face(patina, p(1.114, a, 0.059), p(1.15, a, 0.022), p(1.15, b, 0.022), p(1.114, b, 0.059));
        const [u, h] = p(1.012, (a + b) * 0.5, 0);
        kite(u, h, 0.085, 0.037, 0.049, gold, 0.035);
      }
      for (const s of sides) {
        slab(s * 0.852, 1.23, -0.377, 0.426, 1.39, 1.348, ink, 0.035, 0.042);
        column(s * 0.931, 0.114, 1.54, 0.295);
        slab(s * 0.961, 0.192, 0.129, 0.665, 0.27, 0.659, denim, 0.12, 0.044, slate);
        kite(s * 0.94, 0.731, 0.326, 0.086, 0.293, ochre, 0.059);
        wing(0.14 * s, 2.425, 0.276, s, 0.98);
        spray(s * 1.194, 0.023, 0.234, 0.228);
      }
      slab(0, 2.965, -0.65, 2.81, 0.57, 1.02, deep, 0.18, 0.062, teal);
      eave(0, 3.013, -0.718, 2.92, 1.424);
      kite(0, 2.37, 0.168, 0.375, 0.529, bronze, 0.107);
      kite(0, 2.37, 0.208, 0.333, 0.477, gold, 0.111);
      kite(0, 2.37, 0.282, 0.238, 0.348, ink, 0.062);
      const dir = up ? 1 : -1;
      for (const s of sides) chevron(s, dir, 2.37, 0.362, jewel);
      finial(0, 3.12, -0.814, 1.07);
      for (const s of sides) {
        lamp(s * 1.19, 1.4, 0.22, 0.668);
        spray(s * 1.06, 3.102, -0.4, 0.294, s < 0);
      }
    });
    finish(up ? "Sun stair • 5F" : "Moon stair • 3F");
  }

  function pennant(x, y, z, k) {
    local(
      x,
      y,
      z,
      () => {
        rod([-0.532, 0, 0], [0.532, 0, 0], 0.045, copper, 0.052, straw);
        const start = xyz.length / 3,
          cols = [-0.44, -0.39, -0.35, -0.29, 0, 0.29, 0.35, 0.39, 0.44];
        for (let j = 0; j <= 8; j++) {
          const t = j / 8;
          for (const u of cols) {
            const w = abs(u),
              a = 11 * t + 4 * u;
            const c = w > 0.4 ? copper : w > 0.32 ? gold : w > 0.24 ? teal : w > 0.01 ? denim : 0x4f538b;
            v(
              u - t * t * 0.31,
              -0.031 - 1.53 * t + w * 0.85 * t ** 4,
              0.07 * sin(a) * t + 0.22 * t + 0.036 * cos(u * 8),
              c,
            );
          }
          if (j) join(start + (j - 1) * cols.length, start + j * cols.length, cols.length, false);
        }
        kite(-0.056, -0.619, 0.238, 0.192, 0.376, gold);
        kite(-0.056, -0.624, 0.27, 0.133, 0.277, spruce);
        kite(-0.056, -0.627, 0.31, 0.08, 0.157, mint);
        for (const s of sides) wing(-0.056 + 0.072 * s, -0.563, 0.289, s, 0.286);
      },
      0,
      0,
      0,
      k,
    );
  }
  for (const [x, w, h] of [
    [0.58, 2.78, 3.34],
    [5, 2.622, 3.62],
    [9, 2.622, 3.38],
    [12.84, 2.4, 3.31],
  ]) {
    slab(x, h - 0.073, -0.093, w, h + 0.86, 1.862, ink, 0.22, 0.082, teal);
    face(
      0x6e6b6a,
      [x - w / 2, -0.002, 0.612],
      [x - w / 2, -0.002, 1.5],
      [x + w / 2, -0.002, 1.5],
      [x + w / 2, -0.002, 0.612],
    );
    for (let i = 0; i < 6; i++) {
      const y = (h * i) / 6;
      slab(
        x,
        y + h / 6 - 0.036,
        0.681,
        w - 0.015,
        h / 6 - 0.009,
        0.57,
        pick([denim, 0x365470, 0x34616d]),
        0.08,
        0.027,
        slate,
      );
    }
    for (const [y, d, c] of [
      [0.21, 0.37, denim],
      [0.32, 0.275, ochre],
      [0.398, 0.196, teal],
      [h - 0.27, 0.29, teal],
      [h - 0.153, 0.31, gold],
      [h, 0.417, jade],
    ])
      slab(x, y, 0.962, w, 0.137, d, c, 0.068, 0.021);
    pennant(x, h - 0.389, 1.168, 1.05);
    eave(x, h + 0.075, 0.154, w + 0.211, 2.162);
    for (const s of sides) {
      finial(x + s * 0.445, h + 0.084, 0.54, rand(0.689, 1.1));
      spray(x + s * 0.31, h + 0.072, 0.862, 0.398, s > 0);
      spray(x + s * 0.226, 0.14, 1.248, 0.278, s < 0);
      shard(x + s * 0.353, 1.254, 0.176, 0.204, denim);
    }
  }
  finish("North arcade • brocade and copper");
  for (const warp of map.warps) gateway(warp);

  // The masonry and the fracture beds meet at the exact half-tile edge.
  function fascia(length, well) {
    const courses = [
      [-3.66, -0.21, midnight],
      [-1.27, -0.042, denim],
      [-1.22, 0.049, teal],
      [-1.127, 0.073, patina],
      [-1.072, -0.012, deep],
      [-0.79, 0.012, ink],
      [-0.684, 0.063, teal],
      [-0.63, 0.103, jade],
      [-0.571, 0.135, mint],
      [-0.51, 0.118, bronze],
      [-0.467, 0.115, gold],
      [-0.438, 0.04, deep],
      [-0.244, 0.078, teal],
      [-0.193, 0.081, ochre],
      [-0.151, 0.094, straw],
      [-0.096, 0.096, slate],
      [-0.033, 0.065, 0xb6b59e],
      [-0.009, 0, 0xe6d1a4],
    ];
    let last;
    for (const [y, d, c] of courses) {
      const left = v(-length / 2, y, d, c),
        right = v(length / 2, y, d, c);
      if (last !== undefined) quad(last, last + 1, right, left);
      last = left;
    }
    for (let i = 0; i < length; i++) {
      const u = i + 0.5 - length / 2;
      if (well) {
        slab(u, -0.203, -0.056, 0.962, 0.235, 0.296, pick([spruce, teal, deep]), 0.032, 0.019, jade);
        kite(u, -0.309, 0.116, 0.224, 0.093, gold);
        kite(u, -0.308, 0.138, 0.121, 0.056, teal);
      }
      if (i % 2 === 0) {
        const z = well ? 0.152 : 0.078;
        slab(u, -0.57, z - 0.11, 0.443, 2.484, 0.543, deep, 0.091, 0.05, slate);
        slab(u, -0.553, z, 0.665, 0.263, 0.589, jade, 0.091, 0.045, patina);
        kite(u, -1.181, z + 0.19, 0.16, 0.448, ochre, 0.092);
      }
    }
  }
  // Bronze wind chimes recessed under the lip, right below the drop.
  for (const s of sides) {
    const x = cx + s * 0.484;
    for (let j = 0; j < 3; j++) {
      const u = x + s * (j - 1) * 0.119,
        z = minZ + 0.173;
      const h = -0.831 - 0.292 * (j % 2) - 0.104 * (s > 0);
      rod([u, -0.494, z], [u, h, z], 0.017, bronze, 0.013, gold, 5);
      lathe(
        u,
        z,
        [
          [h - 0.219, 0.009, ochre],
          [h - 0.113, 0.056, straw],
          [h - 0.052, 0.078, gold],
          [h, 0.036, copper],
          [h + 0.014, 0, cream],
        ],
        5,
      );
    }
  }
  for (let i = 0; i < 4; i++) {
    const a = quarter * i;
    local(cx - (span / 2) * sin(a), 0, cz - (span / 2) * cos(a), () => fascia(span, true), a);
  }
  finish("Shaft • layered cut stone");

  // Swept surface of the funnel. The throat sits north of the centre
  // line so its depth reads from the high, south-facing camera.
  function cyclone() {
    const ox = cx,
      oz = cz - 1.06,
      rays = 96,
      rings = 34;
    function storm(r, a) {
      const p = a - 1.91 * Math.log(r + 0.27);
      const wave = 0.68 * sin(4 * p + 0.42 * sin(a * 3)) + 0.32 * cos(9 * p + r * 0.6);
      const y = -2.986 + 1.28 * (1 - exp(-r * 2.68)) + 0.148 * r + 0.113 * wave;
      return [ox + r * cos(a), y, oz + r * sin(a), wave];
    }
    const base = xyz.length / 3;
    for (let j = 0; j <= rings; j++) {
      const r = 0.034 + 4.44 * (j / rings) ** 1.4;
      for (let i = 0; i < rays; i++) {
        const a = (tau * i) / rays;
        const [x, y, z, wave] = storm(r, a);
        const hue = mix(midnight, clean ? 0x3b8eae : 0x4a6bb3, 0.1 + 0.8 * (wave * 0.5 + 0.5) ** 2);
        // A dark throat framed by a broken crest of backlit spray.
        // Follow the existing waves so the light curls into the eye.
        const fog = exp(-((r - 0.61 - 0.128 * wave) ** 2) * 12);
        const sky = 0.52 + 0.48 * cos(a + 2.17 - r * 0.73);
        const edge = mix(hue, 0x31bcca, fog * (0.53 + wave * 0.35));
        const foam = clamp(0.37 + wave * 0.84) * sky;
        const crest = mix(edge, 0xb9fff1, foam * (0.69 * fog + 0.32 * exp(-((r - 1.67) ** 2) * 3)));
        v(x, y, z, mix(crest, midnight, max(1.37 - r * 2.77, (r - 2.32) * 0.47)));
      }
      if (j) join(base + j * rays, base + (j - 1) * rays, rays);
    }
    lid(base, rays, v(ox, -3.2, oz, midnight));
    for (let i = 0; i < 66; i++) {
      const r0 = rand(0.24, 2.82),
        l = rand(0.17, 0.92);
      const b = i * 0.5 * PI + rand(-0.41, 0.42);
      const wide = i % 4 === 0,
        width = wide ? rand(0.052, 0.154) : rand(0.009, 0.047);
      const hue = wide ? 0x3bbccb : pick([0x74dcdc, 0x909fd2, 0x79c6ce, 0x578ed2]);
      const start = xyz.length / 3;
      for (let j = 0; j <= 16; j++) {
        const t = j / 16,
          r = r0 + t * l,
          a = b + 1.91 * Math.log(r + 0.27);
        const w = 0.0014 + width * sin(PI * t);
        const [x, y, z] = storm(r, a);
        for (const s of sides)
          v(
            x + s * w * cos(a),
            y + 0.042 + width * 0.4,
            z + s * w * sin(a),
            mix(denim, hue, (s > 0 ? 0.45 : 1) * sin(PI * t)),
          );
        if (j) {
          const k = start + j * 2;
          quad(k - 1, k - 2, k, k + 1);
        }
      }
    }
    // Forks of sheet lightning disappear under the tilted rim.
    for (const [a, r] of [
      [-2.95, 2.28],
      [-0.53, 2.85],
      [1.31, 3.45],
    ]) {
      let x = ox + r * cos(a),
        z = oz + r * sin(a);
      for (let j = 0; j < 7; j++) {
        const k = rand(-0.66, 0.66) + a;
        const u = x - 0.303 * cos(k),
          w = z - 0.303 * sin(k);
        const y = -1.083 - j * 0.066;
        rod([x, y, z], [u, y - 0.066, w], 0.021, flash, 0.014, mint, 4);
        if (j % 3 === 1)
          rod(
            [u, y - 0.066, w],
            [u - 0.49 * cos(k + 1.1), y - 0.21, w - 0.49 * sin(k + 1.1)],
            0.015,
            mint,
            0.002,
            teal,
            4,
          );
        x = u;
        z = w;
      }
    }
    for (let i = 0; i < 72; i++) {
      const a = rand(0, tau),
        r = rand(0.66, 2.52),
        k = rand(0.008, 0.041);
      const x = cx + r * cos(a),
        z = cz + r * sin(a);
      kite(x, rand(-1.16, -0.14), z, k, k * 1.61, i % 3 === 0 ? sun : flash, k * 0.72);
    }
  }
  cyclone();
  finish("Eye of the storm");

  // A broken circular brass instrument is still seated on two bearings.
  function orrery() {
    const lost = (i) => i === 1 || i === 7 || (!clean && i === 10);
    for (let i = 0; i < 12; i++) {
      if (lost(i)) continue;
      const t = (i * tau) / 12,
        a = t + 0.012,
        b = t + tau / 12 - 0.012;
      const d = -0.146 * sin(3 * t);
      // Fold the gold rails into the bronze casting. At a missing
      // sector, break the enamel back further than the two metal lips.
      const profile = [
        [2.316, -0.126, deep],
        [2.316, 0, ochre],
        [2.33, 0.014, straw],
        [2.363, 0.01, gold],
        [2.38, 0, teal],
        [2.464, 0, deep],
        [2.544, 0, teal],
        [2.56, 0.009, ochre],
        [2.598, 0.015, straw],
        [2.61, 0, copper],
        [2.61, -0.126, deep],
      ];
      let last;
      for (let j = 0; j <= 10; j++) {
        const torn = j === 0 && lost(i - 1) ? 1 : j === 10 && lost(i + 1) ? -1 : 0;
        const start = xyz.length / 3;
        const angles = [];
        for (const [r, y, c] of profile) {
          const bite = clamp(1 - abs(r - 2.48) * 7);
          const q = lerp(a, b, j / 10) + torn * bite * (0.029 + 0.012 * sin(83 * r + i));
          angles.push(q);
          const gleam = 0.5 + 0.5 * cos(q * 2 + 1.4);
          const hue = torn ? mix(c, patina, 0.27 + 0.61 * bite) : tint(c, 0.68 + 0.48 * gleam);
          v(r * cos(q), d + y, r * sin(q), hue);
        }
        if (j) join(last, start, profile.length, false);
        if (!j || j === 10) {
          // Return the fracture down to the underside at the same
          // radius and angle, including the notch in the middle.
          let base = start;
          for (let k = 1; k < profile.length - 2; k++) {
            const top = start + k;
            const next =
              k === profile.length - 3
                ? top + 2
                : v(
                    profile[k + 1][0] * cos(angles[k + 1]),
                    d - 0.126,
                    profile[k + 1][0] * sin(angles[k + 1]),
                    bronze,
                  );
            if (j) quad(top, base, next, top + 1);
            else quad(top, top + 1, next, base);
            base = next;
          }
        }
        last = start;
      }
      for (let j = 1; j <= 7; j++) {
        const q = lerp(a, b, j / 8),
          r = j === 4 ? 0.116 : 0.054;
        const jewel = j === 4 ? flash : gold;
        const setting = (radius, angle) => [radius * cos(angle), d - 0.012, radius * sin(angle)];
        const rim = [
          setting(2.46 - r, q),
          setting(2.46, q + 0.25 * r),
          setting(2.46 + r, q),
          setting(2.46, q - 0.25 * r),
        ];
        const crown = [2.46 * cos(q), d + 0.061, 2.46 * sin(q), jewel];
        for (let k = 0; k < 4; k++) face(k < 2 ? jewel : ochre, rim[k], rim[(k + 1) % 4], crown);
      }
    }
    for (const s of sides) {
      rod([s * 2.16, 0.019, 0], [s * 3.17, 0.019, 0], 0.08, copper, 0.141, deep, 8);
      lathe(
        s * 2.43,
        0,
        [
          [-0.184, 0.193, ink],
          [0.03, 0.216, copper],
          [0.098, 0.173, straw],
          [0.108, 0.136, teal],
          [0.213, 0, flash],
        ],
        8,
      );
    }
  }
  local(cx, -0.846, cz, orrery, -0.149, 0.124, -0.084);
  finish("Bronze azimuth ring");

  // Cantilevered fan decks. The hinge is just below the walkable slab.
  // Pitch and roll affect the fan, its rail and the pendants as one unit.
  function balcony(x, z, yaw, width, depth, pitch, roll, inner) {
    const n = 12;
    const arc = (t) => [(width * 0.5 * sin(t * 1.19)) / sin(1.19), depth * (0.22 + 0.78 * cos(t * quarter))];
    local(
      x,
      -0.153,
      z,
      () => {
        const outline = [[-width * 0.45, 0], [width * 0.45, 0], ...range(n + 1, (i) => arc(1 - (2 * i) / n))];
        courses(outline, [
          [-0.51, 0.74, ink],
          [-0.407, 0.934, denim],
          [-0.359, 0.991, teal],
          [-0.312, 1.025, patina],
          [-0.26, 0.98, deep],
          [-0.232, 0.985, copper],
          [-0.197, 1.019, gold],
          [-0.158, 1.035, teal],
          [-0.081, 1.035, jade],
          [-0.058, 1.018, mint],
          [0, 1, teal],
        ]);
        for (let i = 0; i < n; i++) {
          const a = (2 * i) / n - 1,
            b = (2 * (i + 1)) / n - 1;
          const p = (t, r, y = 0) => {
            const [u, w] = arc(t);
            return [u * r, y, w * r];
          };
          face(pick([teal, jade, 0x3d987e, 0x427979]), [0, 0, 0], p(a, 1), p(b, 1));
          for (const [r, w, c] of [
            [0.92, 0.063, gold],
            [0.75, 0.035, mint],
            [0.48, 0.225, deep],
          ])
            face(c, p(a, r, 0.006), p(a, r + w, 0.006), p(b, r + w, 0.006), p(b, r, 0.006));
          face(
            ochre,
            p(a, 0.3, 0.009),
            p(a, 0.953, 0.009),
            p(a + 0.01, 0.953, 0.009),
            p(a + 0.018, 0.3, 0.009),
          );
          const [u, w] = arc(a + 0.081);
          almond(u * 0.585, 0.01, w * 0.585, 0.082 * u, 0.084 * w, 0.043, straw, copper);
          if (i % 2 === 0) rod(p(a, 0.965, -0.167), p(b + 0.167, 0.965, -0.167), 0.036, ochre, 0.036, gold);
        }
        // The centre of the rail has torn out.
        for (const s of sides) {
          for (let j = 0; j < 3; j++) {
            const a = s * (0.985 - j * 0.202),
              [u, w] = arc(a),
              h = (inner ? 0.287 : 0.444) - j * 0.047;
            lathe(
              u,
              w,
              [
                [-0.092, 0.077, deep],
                [0.042, 0.104, ochre],
                [0.083, 0.083, straw],
                [h - 0.034, 0.061, teal],
                [h, 0.095, jade],
                [h + 0.037, 0.071, straw],
                [h + 0.067, 0, gold],
              ],
              7,
            );
            if (j < 2) {
              const [l, r] = arc(a - s * 0.202);
              rod([u, h, w], [l, h - 0.047, r], 0.041, ochre, 0.041, straw);
            }
            if (!j) spray(u * 0.86, 0.031, w * 0.97, 0.206, s > 0);
          }
        }
        kite(0, -0.212, depth * 1.048, 0.186, 0.207, straw);
        const k = inner ? 0.59 : 0.97;
        for (const s of sides) wing(0.073 * s, -0.195, depth * 1.047, s, k * 0.71);
        rod([0, -0.23, depth], [0, -0.84 * k, depth], 0.022, copper, 0.017, straw);
        lathe(
          0,
          depth,
          [
            [-1.199 * k, 0.018, mint],
            [-0.946 * k, 0.101, teal],
            [-0.83 * k, 0.078, gold],
            [-0.8 * k, 0, cream],
          ],
          6,
        );
      },
      yaw,
      pitch,
      roll,
    );
  }
  balcony(minX, 6.02, quarter, 2.258, 0.824, 0.296, -0.158, true);
  balcony(maxX, 8.64, -quarter, 2.379, 1.036, 0.426, 0.181, true);
  finish("Broken inner balconies");

  const sidesOfTower = [
    [-0.5, 7.5, -quarter, 12],
    [13.5, 7.5, quarter, 12],
    [cx, 13.5, 0, 14],
  ];
  for (const [x, z, yaw, len] of sidesOfTower) {
    local(
      x,
      0,
      z,
      () => {
        fascia(len, false);
        // Rolling parapet in short, differently settled runs. Keep the edge
        // opposite the camera low even at the two outermost bike turns.
        let u = -len / 2;
        while (u < len / 2 - 0.01) {
          const w = min(rand(0.75, 1.52), len / 2 - u),
            t = u + w / 2;
          const h = rand(0.099, 0.241),
            broken = random() < (clean ? 0.11 : 0.29);
          if (w > 0.065) {
            slab(t, broken ? 0.034 : h, 0.191, w - 0.012, 0.382, 0.355, teal, 0.054, 0.027, patina);
            if (!broken) {
              slab(t, h + 0.031, 0.18, w - 0.032, 0.066, 0.321, ochre, 0.042, 0.014, straw);
              slab(t, h + 0.093, 0.171, w - 0.038, 0.082, 0.32, teal, 0.057, 0.017, jade);
            }
            if (random() < 0.65) spray(t, broken ? 0 : h + 0.059, 0.269, 0.254, random() < 0.4);
          }
          u += w;
        }
        for (let j = 0; j <= len; j += 2) {
          const x = j - len / 2;
          const h = rand(0.24, 0.42);
          slab(x, h, 0.242, 0.43, 0.726, 0.43, deep, 0.062, 0.052, jade);
          slab(x, h + 0.046, 0.236, 0.452, 0.116, 0.452, bronze, 0.075, 0.023, gold);
          if (j % 4 === 0) lamp(x, h + 0.032, 0.239, 0.438);
          else finial(x, h, 0.244, 0.435);
          if (j > 0 && j < len) {
            // Creepers caught on the cornice.
            for (const s of sides)
              for (let i = 0, n = rand(3, 8); i < n; i++) {
                const dx = s * (0.17 + 0.062 * sin(i * 1.61)),
                  y = -0.024 - i * 0.133;
                almond(x + dx, y, 0.405, 0.076 * s, 0.076, 0.065, patina);
                kite(x + dx, y, 0.451, 0.077, 0.144, pick([moss, jade, pear]), 0.062);
              }
          }
        }
      },
      yaw,
    );
    finish("Outer gallery");
  }
  for (const [x, z, yaw, w, d, p, r] of [
    [-0.5, 3.91, -quarter, 3.84, 1.81, 0.24, -0.121],
    [-0.5, 10.53, -quarter, 3.21, 1.59, 0.382, 0.113],
    [13.5, 6.47, quarter, 4.42, 2.01, 0.372, -0.175],
    [13.5, 11.91, quarter, 2.66, 1.31, 0.457, 0.12],
    [2.58, 13.5, 0, 3.94, 1.66, 0.451, -0.184],
    [9.12, 13.5, 0, 4.31, 1.97, 0.26, 0.141],
  ]) {
    balcony(x, z, yaw, w, d, p, r, false);
    finish("Leeward gallery • fallen fan");
  }

  // Long banks of cloud below the open walls. Ease the outlying rings
  // out to the edge of the portrait camera without a hard horizon line.
  function cloudSea() {
    const n = 96,
      rings = 38;
    const phase = clean ? 0.42 : 1.27;
    const low = clean ? 0x373d78 : 0x252960;
    const high = clean ? 0x94c7d7 : 0x759ac9;
    const origin = v(cx, -6, cz, low);
    let previous;
    for (let j = 0; j <= rings; j++) {
      const r = j < 31 ? 4 + j * 0.427 : 17.237 + (j - 31) ** 2 * 0.45;
      const start = xyz.length / 3;
      for (let i = 0; i < n; i++) {
        const a = (i * tau) / n - 0.052 * j;
        const x = cx + r * cos(a),
          z = cz + r * sin(a);
        const p = 1.92 * r + 4 * a + phase + 0.84 * cos(x * 0.98 - z * 0.36) + 0.52 * sin(7 * a);
        const w =
          sin(p) + 0.45 * cos(2.34 * p) + 0.36 * sin(x * 2.31 + z * 2.77) + 0.23 * cos(x * 0.78 + z * 1.38);
        const h = Math.tanh(w * 0.93);
        const tone = mix(low, high, (0.55 + 0.44 * h) ** 2);
        const c = mix(tone, 0x9479b7, 0.22 + 0.21 * cos(0.68 * x + 0.42 * z));
        const horizon = 12 * clamp((r - 24) / 15) ** 2;
        v(x, -5.29 + 0.54 * h + 0.16 * sin(3 * a) + horizon, z, mix(c, low, 0.72 * clamp((r - 13) * 0.097)));
      }
      if (!j) lid(start, n, origin);
      else join(start, previous, n);
      previous = start;
    }
    // Crests curled over in the wind at different depths. Stretch the
    // underbellies in the direction of the gale and pool blue in the lee.
    for (let j = 0; j < 34; j++) {
      const a = j * 2.39996,
        r = rand(8.9, 16.1),
        h = rand(-4.62, -3.72);
      const x = cx + cos(a) * r,
        z = cz + sin(a) * r,
        size = rand(0.69, 1.59);
      local(
        x,
        h,
        z,
        () => {
          for (let i = -2; i <= 2; i++) {
            const u = i * 0.987,
              w = rand(-0.22, 0.32);
            const k = rand(0.65, 1.14) * (1 - i * i * 0.071);
            const c = mix(0x655695, high, rand(0.52, 1));
            lathe(
              u,
              w,
              [
                [-1.03, 1.62 * k, low],
                [0, 1.37 * k, 0x525795],
                [0.276 * k, 1.239 * k, mix(low, c, 0.418), -0.221],
                [0.625 * k, 0.926 * k, mix(low, c, 0.71), -0.361],
                [0.821 * k, 0.441 * k, c, -0.412],
                [0.898 * k, 0, c, -0.482],
              ],
              8,
              0.69,
            );
          }
        },
        -a - quarter + 0.24,
        0,
        rand(-0.13, 0.12),
        size,
      );
    }
    for (let i = 0; i < 78; i++) {
      const a = rand(0, tau),
        r = rand(8.2, 16.72),
        h = rand(-3.85, -2.52);
      const w = rand(0.014, 0.106),
        l = rand(0.17, 0.53);
      for (let j = 0; j <= 16; j++) {
        const t = j / 16,
          b = a + t * l,
          k = sin(PI * t),
          d = r + 0.77 * t + 0.098 * sin(t * 8);
        const y = h + 0.146 * k + 0.056 * sin(t * 8);
        const idx = xyz.length / 3;
        for (const s of sides) {
          const radius = d + s * w * (0.11 + k);
          v(cx + radius * cos(b), y, cz + radius * sin(b), mix(0x535b92, high, (s > 0 ? 0.67 : 1) * k));
        }
        if (j) quad(idx - 1, idx - 2, idx, idx + 1);
      }
    }
  }
  cloudSea();
  finish("Storm • layered cloud banks");

  // Tattered streamers give the wind a consistent direction between the
  // broken watch spires. The weaving and hems follow one swept section.
  function streamer(x, y, z, l, w, phase, c) {
    const n = 18;
    for (let j = 0; j <= n; j++) {
      const t = j / n,
        curl = phase + t * 8.65;
      const h = y - 0.26 * sin(PI * t) - 0.208 * t + 0.173 * sin(curl) * t;
      const u = x - t * l,
        b = z + 0.17 * sin(curl) + 0.18 * t;
      const start = xyz.length / 3;
      for (const edge of [-1, -0.71, 0.71, 1]) {
        const k = w * (1 - 0.62 * t) * edge;
        const color = abs(edge) === 1 ? gold : mix(c, 0xfb9053, 0.283 + 0.263 * cos(curl));
        v(u + 0.047 * sin(curl) * edge + (j === n && edge > 0.5 ? 0.25 : 0), h + k, b + k * cos(curl), color);
      }
      if (j) join(start - 4, start, 4, false);
    }
  }
  const towers = [
    [-3.11, 0.85, 1.89, 0.92, 0.06],
    [16.18, 2.45, 1.34, 0.89, -0.085],
    [-3.31, 8.61, -0.52, 0.72, 0.21],
    [16.77, 10.72, -1.24, 0.73, -0.263],
    [3.27, -5.43, 0.75, 0.66, -0.127],
    [10.38, -6.28, 1.55, 0.79, 0.05],
    [7.76, 17.33, -2.28, 0.66, 0.19],
  ];
  for (const [x, z, y, k, roll] of towers) {
    local(
      x,
      y,
      z,
      () => {
        lathe(
          0,
          0,
          [
            [-11, 1.292, midnight],
            [-4, 0.831, ink],
            [-2.52, 0.678, denim],
            [-2.34, 0.73, slate],
            [-2.246, 0.66, ink],
            [-2.063, 0.694, teal],
            [-1.993, 0.71, ochre],
            [-1.91, 0.648, deep],
            [-0.44, 0.612, teal],
            [-0.367, 0.771, denim],
            [-0.242, 0.885, ink],
            [-0.158, 0.965, teal],
            [-0.103, 0.986, patina],
            [-0.056, 0.961, copper],
            [0, 0.883, gold],
            [0.045, 0.774, teal],
            [0.045, 0, jade],
          ],
          8,
          1,
          0.39,
        );
        for (let j = 0; j < 6; j++) {
          const a = (tau * j) / 6;
          rod(
            [0.637 * cos(a), 0, 0.637 * sin(a)],
            [0.534 * cos(a), 0.86, 0.534 * sin(a)],
            0.086,
            deep,
            0.061,
            ochre,
          );
        }
        lathe(
          0,
          0,
          [
            [0.76, 1.012, deep],
            [0.831, 1.136, gold],
            [0.926, 1.093, teal],
            [1.013, 0.737, jade],
            [1.214, 0.493, teal],
            [1.491, 0.25, deep],
            [1.596, 0.19, gold],
            [1.68, 0.117, bronze],
            [2.14, 0, straw],
          ],
          8,
          1,
          0.39,
        );
        lamp(0, 0.024, 0, 0.88);
        pennant(0, -0.358, 0.702, 0.632);
        streamer(-0.01, 1.739, 0, rand(1.92, 2.62), 0.129, z, rose);
        streamer(-0.02, 1.621, 0, rand(1.69, 2.29), 0.072, x, teal);
      },
      0,
      0,
      roll,
      k,
    );
  }
  finish("Lost watch spires");
}
