// Sky Pillar • the last circuit before the summit.
export const name = "Sky Pillar 5F";
export const indoor = true;
export const actors = {};

export default function skyPillar({ T, root, map, random }) {
  const { width, height, tile, solid, firstVisit, warps } = map;
  const { sin, cos, PI, min, max, hypot, abs, round, exp, sqrt } = Math;
  const tau = 2 * PI;
  const range = (a, b) => a + (b - a) * random();
  const jitter = (r) => range(-r, r);
  const clamp = (t) => min(1, max(0, t));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, t) => T.MathUtils.smoothstep(t, a, b);
  const paint = new Map();
  function color(c) {
    if (c.isColor) return c;
    if (!paint.has(c)) paint.set(c, new T.Color(c));
    return paint.get(c);
  }
  const mix = (a, b, t) => color(a).clone().lerp(color(b), clamp(t));
  const lit = (c, k) => color(c).clone().multiplyScalar(k);
  const ink = 0x182040,
    dusk = 0x343957,
    slate = 0x505773,
    lapis = 0x434e91;
  const pine = 0x16474e,
    oxide = 0x267579,
    jade = 0x43ab97,
    foam = 0x98e3c5;
  const bronze = 0x945238,
    gold = 0xf1ab46,
    straw = 0xffda7c,
    pearl = 0xffefb7;
  const ember = 0xe6442b;

  // Keep each piece in its own part of the compiler's spatial batches.
  let pos = [],
    rgb = [],
    indices = [];
  const surface = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.84 });
  const count = () => pos.length / 3;
  function pt(x, y, z, c, k = 1) {
    const p = color(c);
    rgb.push(p.r * k, p.g * k, p.b * k);
    return pos.push(x, y, z) / 3 - 1;
  }
  function quad(a, b, c, d) {
    indices.push(a, b, d, b, c, d);
  }
  function join(a, b, n, loop = true) {
    for (let i = 0; i < (loop ? n : n - 1); ++i) {
      const j = (i + 1) % n;
      quad(a + i, b + i, b + j, a + j);
    }
  }
  function lid(a, n, p) {
    for (let i = 0; i < n; i++) indices.push(a + i, p, a + ((i + 1) % n));
  }
  function flush(label) {
    if (!indices.length) return;
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    const mesh = new T.Mesh(g, surface);
    mesh.name = label;
    root.add(mesh);
    pos = [];
    rgb = [];
    indices = [];
  }

  // Horizontal profile rings, from the foot to the centre of the crown.
  function turn(x, z, n, profile, rotation = 0, depth = 1) {
    let prev;
    for (const [y, r, c] of profile) {
      const a = count();
      if (!r) {
        lid(prev, n, pt(x, y, z, c));
        return;
      }
      for (let i = 0; i < n; i++) {
        const t = rotation + (tau * i) / n;
        pt(x + r * cos(t), y, z + depth * r * sin(t), c);
      }
      if (prev !== undefined) join(prev, a, n);
      prev = a;
    }
  }

  // Clipped corners on the masonry. Separate the top arris from the
  // vertical faces so even a thin gilt edge picks up the high light.
  function block(x, z, w, d, lo, hi, c, bevel = 0.045, top = c) {
    const u = w / 2,
      v = d / 2,
      b = min(bevel, u * 0.46, v * 0.46, (hi - lo) * 0.65);
    let last;
    for (const [y, r, tint] of [
      [lo, 0, lit(c, 0.59)],
      [hi - b, 0, c],
      [hi, b, top],
    ]) {
      const i = count(),
        a = u - r,
        h = v - r,
        k = 1.48 * b - r * 0.62;
      for (const [dx, dz] of [
        [a, -h + k],
        [a, h - k],
        [a - k, h],
        [-a + k, h],
        [-a, h - k],
        [-a, -h + k],
        [-a + k, -h],
        [a - k, -h],
      ])
        pt(x + dx, y, z + dz, tint);
      if (last !== undefined) join(last, i, 8);
      last = i;
    }
    lid(last, 8, pt(x, hi, z, top, 1.06));
  }

  // Swept rails, stems and relief work. Transport one cross-section
  // axis along the curve to avoid a twist at the crown of an arch.
  function cord(points, r, c, n = 6) {
    let axis;
    const path = points.map((p) => new T.Vector3(...p));
    for (let i = 0; i < points.length; i++) {
      const p = path[i],
        radius = points[i][3] ?? r;
      const t = path[min(i + 1, path.length - 1)]
        .clone()
        .sub(path[max(0, i - 1)])
        .normalize();
      if (!axis) axis = abs(t.z) < 0.9 ? new T.Vector3(0, 0, 1) : new T.Vector3(0, 1, 0);
      const v = new T.Vector3().crossVectors(t, axis).normalize();
      axis.crossVectors(v, t);
      const a = count();
      for (let j = 0; j < n; j++) {
        const u = radius * cos((tau * j) / n),
          w = radius * sin((tau * j) / n);
        pt(
          p.x + axis.x * u + v.x * w,
          p.y + axis.y * u + v.y * w,
          p.z + axis.z * u + v.z * w,
          points[i][4] ?? c,
        );
      }
      if (i) join(a, a - n, n);
    }
  }

  // A dusting of incised curves lies flush against the paving.
  function inlay(path, w, c, y = 0.004) {
    for (let i = 0; i < path.length; i++) {
      const [x, z, r = w] = path[i],
        [s, t] = path[max(0, i - 1)],
        [u, v] = path[min(path.length - 1, i + 1)];
      const k = r / hypot(u - s, v - t),
        dx = (v - t) * k,
        dz = (s - u) * k,
        a = count();
      pt(x + dx, y, z + dz, c, 0.84);
      pt(x - dx, y, z - dz, c, 1.14);
      if (i) quad(a - 2, a - 1, a + 1, a);
    }
  }
  function arc(x, z, r, start, end, n, dr = 0) {
    return Array.from({ length: n + 1 }, (_, i) => {
      const t = i / n,
        a = lerp(start, end, t),
        d = r + t * dr;
      return [x + d * cos(a), z + d * sin(a)];
    });
  }

  // The clean layout (437) has just the two heaps at the east stair.
  // Read both versions directly. The shaft, including its dark back wall
  // and its near coping, is entirely impassable. There is no fall here.
  const rubble = [],
    shaft = [];
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      if (!solid(x, z)) continue;
      const id = tile(x, z);
      if ([0x207, 0x20f, 0x217, 0x21f].includes(id)) rubble.push({ x, z, id });
      if ([0x238, 0x239, 0x23a, 0x240, 0x241, 0x242, 0x249, 0x24a, 0x24d].includes(id)) shaft.push([x, z]);
    }
  const xx = shaft.map((p) => p[0]),
    zz = shaft.map((p) => p[1]);
  const west = min(...xx) - 0.5,
    east = max(...xx) + 0.5,
    north = min(...zz) - 0.5,
    south = max(...zz) + 0.5;
  const cx = (west + east) / 2,
    cz = (north + south) / 2;
  const back = warps[0].z + 0.5;
  const inner = [
    [west, north],
    [east, north],
    [east, south],
    [west, south],
  ];
  const outer = [
    [-0.5, back],
    [width - 0.5, back],
    [width - 0.5, height - 0.5],
    [-0.5, height - 0.5],
  ];
  const line = ([x, z], [u, v], t) => [lerp(x, u, t), lerp(z, v, t)];

  // Mist-blue limestone in the lee of the wall, honey through the open
  // colonnade. Soot and copper leaching follow the actual block contacts.
  const margin = (x, z) =>
    min(x + 0.5, width - 0.5 - x, height - 0.5 - z, z - back, max(west - x, x - east, north - z, z - south));
  function limestone(x, z, variation) {
    const edge = margin(x, z);
    const veins = sin(z * 6 - x * 3 + 0.85 * sin(5 * x + 2 * z)) * 0.063 + sin(17 * x + 9 * z) * 0.051;
    const clouds = sin(x * 0.93 + z * 0.76 + 0.47 * sin(z * 2.3)) * 0.12 + cos(z * 1.7 - x * 0.44) * 0.09;
    const throat = tile(min(width - 1, round(x)), min(height - 1, round(z))) === 0x2be;
    const k = 0.48 + variation + clouds + veins - (throat ? 0.18 : 0);
    let c = mix(0x7378a0, 0xe6d3b1, k);
    const stain = (1 - smooth(0.04, 0.98, edge)) * (0.62 + 0.23 * cos(3 * z - 2 * x));
    c = mix(c, 0x45938a, stain);
    let shade = 0.48 + 0.52 * smooth(back, back + 0.94, z);
    for (const p of warps) shade += 0.43 * exp(-((p.x - x) ** 2 * 2 + (z - back) ** 2 * 2));
    for (const p of rubble) shade *= 0.29 + 0.71 * smooth(0.23, 0.78, hypot(x - p.x + 0.09, z - p.z + 0.03));
    return c.multiplyScalar(shade * (0.58 + 0.42 * smooth(0, 0.52, edge)));
  }

  // Large splayed flagstones. Offset joints between courses and chip the
  // corners individually. Only the thin bevel and mortar bed sink below 0.
  function paving(corners) {
    const centre = line(corners[0], corners[2], 0.5);
    const variation = jitter(0.117);
    const rim = [],
      sides = [];
    for (let i = 0; i < 4; i++) {
      const a = corners[i],
        b = corners[(i + 1) % 4],
        l = hypot(b[0] - a[0], b[1] - a[1]);
      const n = Math.ceil(l / 0.31);
      const start = range(0.017, 0.08),
        end = 1 - range(0.017, 0.08);
      for (let j = 0; j <= n; j++) {
        const p = line(a, b, lerp(start, end, j / n));
        rim.push(p);
        sides.push(range(0.036, 0.068) / l);
      }
    }
    let last;
    for (const [r, y, k] of [
      [0, -0.009, 0.315],
      [1, 0, 1.13],
      [2, 0, 0.975],
    ]) {
      const a = count();
      rim.forEach((p, i) => {
        const [x, z] = line(p, centre, r === 2 ? 0.48 : sides[i] * r);
        pt(x, y, z, limestone(x, z, variation), k);
      });
      if (last !== undefined) join(last, a, rim.length);
      last = a;
    }
    lid(last, rim.length, pt(centre[0], 0, centre[1], limestone(...centre, variation)));
  }

  // The four terraces are trapezoids running from the throat to the
  // outer wall. Local u travels clockwise, v away from the drop.
  for (let side = 0; side < 4; side++) {
    const next = (side + 1) % 4;
    const locate = (u, v) => line(line(inner[side], inner[next], u), line(outer[side], outer[next], u), v);
    const under = [locate(0, 0), locate(1, 0), locate(1, 1), locate(0, 1)];
    quad(...under.map(([x, z]) => pt(x, -0.011, z, 0x686982)));
    const rows = side % 2 ? [0, 0.25, 0.59, 1] : [0, 0.37, 1];
    for (let j = 1; j < rows.length; j++) {
      const v = rows[j - 1],
        w = rows[j];
      const n = round((8 + (side % 2 ? 4 : 6) * w) / (j === 1 ? 1.25 : 1.55));
      let a = 0,
        b = 0;
      for (let i = 1; i <= n; i++) {
        const s = i === n ? 1 : (i + jitter(0.24)) / n,
          t = i === n ? 1 : s + jitter(0.19 / n);
        paving([locate(a, v), locate(b, w), locate(t, w), locate(s, v)]);
        a = s;
        b = t;
      }
    }
    flush("Splayed limestone");
  }

  // Leaves fold along a bright midrib. The larger ones bend away
  // from the coping as if caught in the updraft.
  function spray(x, y, z, r, bearing, flowers = false) {
    for (let q = 0; q < 9; q++) {
      const a = bearing + jitter(1.36),
        l = r * range(0.35, 1),
        h = r * range(0.44, 1.15);
      const green = mix(0x3a9070, 0xbad34a, random());
      const tip = mix(green, 0xffdf69, 0.34);
      let prev;
      for (let j = 0; j <= 3; j++) {
        const t = j / 3,
          w = (j === 0 ? 0.036 : j === 3 ? 0.009 : 0.136) * r;
        const dx = x + l * cos(a) * t,
          dz = z + l * sin(a) * t;
        const u = y + h * t * (1.7 - 1.15 * t);
        const c = mix(pine, j < 3 ? green : tip, sqrt(t));
        const i = count();
        pt(dx - w * sin(a), u, dz + w * cos(a), c, 0.74);
        pt(dx, u + w * 0.54, dz, c, 1.24);
        pt(dx + w * sin(a), u - w * 0.24, dz - w * cos(a), c);
        if (j) join(prev, i, 3, false);
        prev = i;
      }
    }
    if (!flowers) return;
    for (let j = 0; j < 3; j++) {
      const a = bearing + j * 2.4,
        l = r * (0.34 + 0.12 * j),
        h = y + r * range(0.6, 1.1);
      const dx = x + l * cos(a),
        dz = z + l * sin(a);
      cord(
        [
          [x, y, z],
          [dx, h, dz],
        ],
        0.011,
        0x98bb43,
        4,
      );
      turn(dx, dz, 5, [
        [h - 0.07, 0.026, ember],
        [h, 0.06, 0xff742d],
        [h + 0.046, 0.033, straw],
        [h + 0.06, 0, pearl],
      ]);
    }
  }
  function ivy(x, y, z, len, dx, dz) {
    const freq = range(4, 7),
      angle = range(0, tau);
    const path = [];
    const n = Math.ceil(len / 0.13);
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        s = 0.087 * sin(t * freq + angle);
      const u = x + s * dz + dx * t * 0.19,
        v = z - s * dx + dz * t * 0.19,
        h = y - len * t;
      path.push([u, h, v]);
      if (!i) continue;
      const k = (i % 2 ? 1 : -1) * range(0.083, 0.155) * (1 - 0.45 * t);
      const c = mix(0x318971, 0xb8cb40, 0.2 + 0.44 * random());
      const a = pt(u, h, v, pine),
        b = pt(u + dz * k, h - 0.035, v - dx * k, c);
      const d = pt(u + dx * 0.082, h - 0.11, v + dz * 0.082, c, 0.68);
      const tip = pt(u + dz * k * 0.91 + dx * 0.087, h - 0.199, v - dx * k * 0.91 + dz * 0.087, c, 1.31);
      if (k > 0) quad(a, b, tip, d);
      else quad(a, d, tip, b);
    }
    cord(path, 0.013, 0x39785b, 4);
  }

  // Profile a piece of the perimeter in a local frame. Positive depth
  // points into the shaft for the inner wall, out to sea for the parapet.
  function course(at, lo, hi, profile) {
    const n = profile.length;
    for (const u of [lo, hi])
      for (const [d, h, c] of profile) {
        const [x, z] = at(u, d);
        pt(x, h, z, c);
      }
    const j = count() - n;
    join(j - n, j, n, false);
    for (let i = 1; i < n - 1; i++) {
      indices.push(j - n, j - n + i + 1, j - n + i, j, j + i, j + i + 1);
    }
  }

  // Each corner is a little open lotus with four swept gilt points.
  function lotus(x, z, h, r) {
    turn(
      x,
      z,
      8,
      [
        [h - 0.27, r * 0.94, dusk],
        [h - 0.09, r, pine],
        [h - 0.062, r, gold],
        [h - 0.044, r * 0.87, bronze],
        [h, r * 0.96, jade],
        [h + 0.019, r * 0.68, pine],
        [h + 0.02, 0, dusk],
      ],
      PI / 8,
    );
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 4,
        tip = i % 2 ? 0.85 : 1.13;
      const v = (d, w, y, c) =>
        pt(x + r * (cos(a) * d - sin(a) * w), h + r * y, z + r * (sin(a) * d + cos(a) * w), c);
      const b = v(0.23, 0, 0.025, bronze),
        l = v(0.58, 0.17, 0.14, gold),
        m = v(0.63, 0, 0.37, pearl);
      const t = v(tip, 0, 0.52, straw),
        k = v(0.58, -0.17, 0.14, gold);
      indices.push(b, l, m, m, l, t, b, m, k, k, m, t);
    }
    turn(x, z, 8, [
      [h, r * 0.35, bronze],
      [h + 0.32 * r, r * 0.4, oxide],
      [h + 0.51 * r, r * 0.32, jade],
      [h + 0.79 * r, 0, foam],
    ]);
  }

  // The moulding, its shadow and the inner drum all stop at the exact
  // ROM boundary. The nearest and furthest bays stay below ankle height.
  for (let s = 0; s < 4; s++) {
    const [x, z] = inner[s],
      [u, v] = inner[(s + 1) % 4];
    const len = hypot(u - x, v - z),
      dx = (u - x) / len,
      dz = (v - z) / len;
    const at = (a, d) => [x + a * dx - d * dz, z + a * dz + d * dx];
    course(at, 0, len, [
      [0, -5, ink],
      [0.04, -3, 0x2a3461],
      [0.05, -0.71, slate],
      [0.07, -0.6, pine],
      [0.13, -0.52, oxide],
      [0.13, -0.485, gold],
      [0.075, -0.45, bronze],
      [0.095, -0.14, pine],
      [0.18, -0.085, jade],
      [0.18, -0.038, dusk],
      [0, -0.009, ink],
    ]);
    for (let j = 0; j < 5; j++) {
      const a = 0.23 + ((len - 0.46) * j) / 5,
        b = 0.23 + ((len - 0.46) * (j + 1)) / 5;
      const h = range(0.071, 0.097),
        tone = mix(oxide, jade, random() * 0.54);
      course(at, a, b - 0.012, [
        [0, -0.03, dusk],
        [0.221, -0.07, dusk],
        [0.221, h - 0.04, tone],
        [0.192, h, foam],
        [0.166, h, tone],
        [0.059, h, lit(tone, 1.14)],
        [0.027, h, straw],
        [0, h - 0.029, bronze],
      ]);
      const [px, pz] = at(b, 0.115);
      if (j < 4) {
        turn(px, pz, 6, [
          [-3.89, 0.12, ink],
          [-1.5, 0.117, lapis],
          [-0.6, 0.144, oxide],
          [-0.51, 0.187, bronze],
          [-0.45, 0.156, gold],
          [-0.24, 0.16, pine],
          [-0.1, 0.203, jade],
          [-0.024, 0.177, oxide],
          [0.113, 0.14, gold],
          [0.138, 0.105, straw],
          [0.142, 0, pine],
        ]);
      }
    }
    const [px, pz] = at(0.246, 0.246);
    lotus(px, pz, 0.159, 0.245);
    const tangent = (start, end, d, w, c, y) => inlay([at(start, d), at(end, d)], w, c, y);
    tangent(0.08, len - 0.08, -0.121, 0.083, pine, 0.004);
    tangent(0.08, len - 0.08, -0.124, 0.042, gold, 0.008);
    tangent(0.27, len - 0.27, -0.3, 0.014, bronze, 0.004);
    for (let j = 1; j <= 5; j++) {
      const a = (len * j) / 6;
      inlay(
        [at(a - 0.218, -0.123), at(a, -0.253), at(a + 0.218, -0.123), at(a, -0.034), at(a - 0.218, -0.123)],
        0.023,
        straw,
        0.012,
      );
    }
    for (const t of [range(0.79, 1.7), range(4.45, 6.95)]) {
      const [px, pz] = at(t, 0.17);
      spray(px, 0.066, pz, range(0.24, 0.34), PI / 2 + (s * PI) / 2, s % 2 === 1);
      for (let j = -1; j <= 1; j++)
        ivy(px + dx * j * 0.17, 0.08, pz + dz * j * 0.17, range(0.47, 1.56), -dz, dx);
    }
    flush("Throat • fluted supports and gilt lip");
  }

  // Hammered spiral inlays, unfurling from the four corners into
  // the flagstones. Keep the long riding lines quiet.
  function scroll(x, z, r, a, d) {
    const points = arc(x, z, r, a, a + d * 2.29 * PI, 39, -r * 0.91);
    const p = points.map(([x, z], i) => [x, z, 0.014 + 0.056 * sin((PI * i) / 39)]);
    inlay(p, 0, pine, 0.006);
    inlay(
      p.map(([x, z, w]) => [x, z, 0.41 * w]),
      0,
      gold,
      0.011,
    );
    const [u, v] = points[points.length - 1];
    turn(u, v, 6, [
      [0.006, 0.073, oxide],
      [0.012, 0.05, straw],
      [0.015, 0, gold],
    ]);
  }
  for (const [x, z] of inner) {
    const dx = Math.sign(x - cx),
      dz = Math.sign(z - cz);
    scroll(x + 0.53 * dx, z + 0.56 * dz, 0.52, dx > 0 ? PI : 0, dx * dz);
    const [a, b] = [x + dx * 1.19, z + dz * 0.39];
    const curve = arc(
      a,
      b,
      0.324,
      dz > 0 ? -PI / 2 : PI / 2,
      (dz > 0 ? -PI / 2 : PI / 2) + dx * dz * 5,
      19,
      -0.291,
    );
    inlay(
      curve.map(([a, b], i) => [a, b, 0.009 + 0.038 * sin((PI * i) / 19)]),
      0,
      oxide,
      0.005,
    );
    inlay(
      [
        [x + dx * 1.78, z + dz * 0.077, 0.007],
        [a, z + dz * 0.057, 0.037],
        [x + dx * 0.83, z + dz * 0.113, 0.021],
        [x + dx * 0.59, z + dz * 0.25, 0.008],
      ],
      0,
      gold,
      0.012,
    );
    flush("Cloud scroll");
  }
  for (const side of [-1, 1]) {
    const x = cx + side * 5.46,
      z = cz + side * 0.25;
    for (const [radius, w, c, y] of [
      [0.71, 0.07, oxide, 0.004],
      [0.71, 0.02, gold, 0.008],
      [0.54, 0.016, bronze, 0.004],
    ]) {
      inlay(arc(x, z, radius, 0, tau, 40), w, c, y);
    }
    for (let i = 0; i < 8; i++) {
      const a = (i * tau) / 8,
        d = i % 2 ? 0.51 : i % 4 ? 0.92 : 0.68;
      const point = (u, v, y, c) => pt(x + u * cos(a) - v * sin(a), y, z + u * sin(a) + v * cos(a), c);
      const l = point(0.28, 0.11, 0.013, pine),
        k = point(0.28, -0.11, 0.013, oxide);
      const m = point(0.24, 0, 0.018, straw),
        p = point(d, 0, 0.013, gold);
      indices.push(l, p, m, m, p, k);
    }
    turn(x, z, 24, [
      [0.003, 0.219, pine],
      [0.01, 0.198, gold],
      [0.012, 0.145, bronze],
      [0.013, 0, oxide],
    ]);
    flush("Inlaid wind rose");
  }
  // A pair of swept wings set in the long south sill, opposite the
  // feathers around the north window. Recess the tails into the stone.
  for (const s of [-1, 1]) {
    for (let k = 0; k < 3; k++) {
      const path = [];
      for (let j = 0; j <= 11; j++) {
        const t = j / 11;
        const x = cx + s * (0.165 + t * (1.81 - 0.32 * k)),
          z = south + 0.93 + 0.154 * k + 0.042 * sin(t * 5) - 0.354 * t * t;
        path.push([x, z, 0.006 + 0.067 * sin(PI * t)]);
      }
      inlay(path, 0, k % 2 ? oxide : pine, 0.006);
      inlay(
        path.map(([x, z, w]) => [x, z, 0.51 * w]),
        0,
        k % 2 ? foam : gold,
        0.009,
      );
    }
  }
  turn(cx, south + 1.05, 4, [
    [0.003, 0.412, pine],
    [0.008, 0.292, gold],
    [0.014, 0.204, pearl],
    [0.016, 0.163, bronze],
    [0.017, 0, jade],
  ]);
  flush("Winged seal");

  // Cumulus rolls. Tangent-aligned lobes turn up at one end and pinch
  // towards the tail. The broad colour ramp supplies blue light from below.
  function billow(x, y, z, angle, r, w, h, low, high, n = 10) {
    const dx = cos(angle),
      dz = sin(angle),
      curl = range(0.09, 0.34);
    // Keep exterior clouds below the descending flight and out of the
    // far opening. Offset the complete lobe so its lighting stays round.
    const span = 1.28 * (r * abs(dz) + w * abs(dx));
    if (z < back && z + span > -0.91) y = min(y, -1.29 - h * 1.15);
    let last;
    const levels =
      n > 7
        ? [
            [-0.78, 0.56, 0],
            [-0.28, 0.94, 0.12],
            [0.18, 1, 0.38],
            [0.62, 0.8, 0.76],
            [0.9, 0.45, 0.97],
          ]
        : [
            [-0.68, 0.68, 0],
            [0.05, 1, 0.25],
            [0.73, 0.736, 0.86],
          ];
    for (const [t, scale, k] of levels) {
      const start = count();
      for (let i = 0; i < n; i++) {
        const a = (i * tau) / n,
          u = scale * cos(a),
          v = scale * sin(a) * (1 + 0.18 * u) - curl * u * u;
        const s = (u + 0.24 * t) * r;
        pt(
          x + dx * s - dz * v * w,
          y + h * (t + 0.15 * u + 0.041 * sin(3 * a)),
          z + dz * s + dx * v * w,
          mix(low, high, k + 0.18 * u + 0.052 * cos(a * 3)),
        );
      }
      if (last !== undefined) join(last, start, n);
      last = start;
    }
    lid(last, n, pt(x + 0.24 * dx * r, y + h * 1.02, z + 0.24 * dz * r, high));
  }

  // The cloud funnel winds further round as it narrows. Follow the same
  // three streamlines with raised banks, fine spray and sunlit filaments.
  const eyeZ = cz - 0.64;
  function spiral(r, a) {
    const theta = 1.78 * Math.log(r + 0.6) + 0.23 * r + a;
    return [cx + r * cos(theta), eyeZ + r * sin(theta), theta + 1.17];
  }
  function level(r) {
    return -3.87 + 2.37 * smooth(0, 3.62, r);
  }
  const segments = 104;
  const center = pt(cx, -4.29, eyeZ, ink);
  let ring;
  for (let j = 1; j <= 32; j++) {
    const r = j * 0.167,
      start = count();
    for (let i = 0; i < segments; i++) {
      const a = (tau * i) / segments,
        [x, z] = spiral(r, a);
      const phase = 3 * a + 0.22 * sin(4 * r + a * 3) + 0.09 * cos(5 * r - a * 9);
      const t = (0.5 + 0.5 * cos(phase)) ** 2;
      const cloud = 0.13 * sin(3 * x + 1.7 * z) + 0.08 * sin(4 * z - 3 * x);
      const c = mix(0x302660, 0x248ca8, smooth(0.21, 3.55, r));
      const pale = mix(0x577edf, 0x9fffe5, smooth(0.8, 3.28, r));
      pt(
        x,
        level(r) + 0.46 * t + cloud,
        z,
        mix(c, pale, 0.94 * t + cloud),
        0.49 + 0.5 * smooth(0.29, 2.51, r),
      );
    }
    if (j === 1) lid(start, segments, center);
    else join(start, ring, segments);
    ring = start;
  }
  flush("Spiral • blue depths");
  for (let arm = 0; arm < 3; arm++) {
    const a = (arm * tau) / 3;
    for (let j = 0; j < 13; j++) {
      const r = 0.82 + j * 0.252;
      const [x, z, t] = spiral(r, a + jitter(0.09));
      const h = min(0.69, r * 0.19) * range(0.69, 1.23);
      const c = mix(0x554daa, 0x64c8db, smooth(1, 4, r));
      const p = mix(0x69dae4, 0xffedc5, smooth(1.3, 3.85, r));
      billow(x, level(r) + 0.43, z, t, h * 1.56, h, h, c, p);
      const [u, v] = spiral(r + 0.058, a + 0.211);
      billow(u, level(r) + 0.53, v, t, h * 1.07, h * 0.59, h * 0.59, c, mix(p, 0xfff4ea, 0.24), 8);
      if (j > 4) {
        const [sx, sz] = spiral(r - 0.154, a - 0.096);
        billow(sx, level(r) + 0.59, sz, t, h * 0.81, h * 0.654, h * 0.792, c, p, 8);
        const [tx, tz] = spiral(r - 0.062, a + 0.32);
        billow(tx, level(r) + 0.518, tz, t, h * 0.831, h * 0.44, h * 0.457, c, p, 7);
      }
    }
    for (let j = 0; j < 9; j++) {
      const start = range(0.72, 3.15),
        l = range(0.33, 0.99),
        offset = a + range(0.32, 0.92);
      const band = [];
      for (let i = 0; i <= 16; i++) {
        const r = start + (l * i) / 16,
          [x, z] = spiral(r, offset);
        band.push([x, level(r) + 0.66 + 0.12 * cos(r * 4), z, 0.005 + 0.023 * sin((PI * i) / 16)]);
      }
      cord(band, 0, j % 4 ? 0x9ce6ee : pearl, 4);
    }
    flush("Spiral • bank");
  }

  // Warm breaks in the sky outside the tower. Keep the distant deck
  // in one batch so the field camera can see it well below floor height.
  const sky = pt(cx, -6.6, cz, 0x596aaa);
  for (let i = 0; i < 32; i++) {
    const a = (i * tau) / 32;
    pt(cx + 34 * cos(a), -6.6, cz + 34 * sin(a), mix(0x79becf, 0xe4aed1, 0.5 + 0.43 * sin(a * 5)));
  }
  lid(sky + 1, 32, sky);
  flush("Cloud sea • distance");
  for (let j = 0; j < 18; j++) {
    const a = (tau * j) / 18;
    for (let i = 0; i < 7; i++) {
      const theta = a + jitter(0.19),
        near = i < 4;
      const r = near ? range(9.7, 12.9) : range(13.7, 20.4);
      const x = cx + r * cos(theta),
        z = cz + r * sin(theta);
      const h = near ? range(0.74, 1.86) : range(1.98, 3.8);
      const y = near ? -2.36 + jitter(0.76) : -3.95 + jitter(1.4);
      const angle = theta + 1.4;
      const top = mix(0xffedcf, 0xaee8f9, random());
      billow(x, y, z, angle, h * 1.71, h * 1.26, h, 0x8096c5, top, near ? 9 : 7);
      if (near)
        billow(
          x - h * sin(theta),
          y + 0.37 * h,
          z + h * cos(theta),
          angle,
          h,
          h * 0.58,
          h * 0.63,
          0x88b2db,
          top,
          7,
        );
    }
    if (j % 3 === 2) flush("Cloud sea • outer banks");
  }
  // A ragged line of scud close to the foundations, silhouetted
  // against the much larger, softly lit rolls below.
  for (let s = 0; s < 4; s++) {
    const [x, z] = outer[s],
      [u, v] = outer[(s + 1) % 4];
    const a = (s * PI) / 2;
    for (let j = 0; j < 19; j++) {
      const t = j / 18,
        d = range(0.94, 2.58);
      const px = lerp(x, u, t) + d * sin(a),
        pz = lerp(z, v, t) - d * cos(a);
      const h = range(0.59, 1.29),
        y = -1.91 + 0.68 * sin(t * 9 + s) + jitter(0.32);
      billow(px, y, pz, a + 0.21, h * 1.35, h, h * 0.77, 0x7186c5, 0xd0fcff, 7);
      billow(px + 0.51, y + 0.318, pz + 0.192, a + 0.21, h * 0.85, h * 0.73, h * 0.47, 0x839fd3, 0xffefd9, 7);
    }
    flush("Cloud sea • flying scud");
  }

  // The stairheads are a pair, west to the dark and east into daylight.
  // Segmented arch stones have a deep soffit behind the gilded face.
  function arch(x, z, y, r, h, t, depth, n, c) {
    for (let i = 0; i < n; i++) {
      const a = (PI * (i + 0.012)) / n,
        b = (PI * (i + 0.988)) / n;
      const keystone = i === (n - 1) / 2;
      const projection = keystone ? 0.106 : jitter(0.019);
      const shade = lit(c, range(0.72, 1.12));
      const sections = [
        [-depth, 0, ink],
        [projection - 0.054, 0, pine],
        [projection, 0.045, foam],
        [projection, t - 0.04, shade],
        [projection - 0.06, t, lit(shade, 1.2)],
        [-depth, t, dusk],
      ];
      const k = count(),
        m = sections.length;
      for (const angle of [a, b]) {
        for (const [offset, d, color] of sections)
          pt(x + (r + d) * cos(angle), y + (h + d) * sin(angle), z + offset, color);
      }
      join(k + m, k, m);
      for (let j = 1; j < m - 1; j++) indices.push(k, k + j, k + j + 1, k + m, k + m + j + 1, k + m + j);
    }
    for (const d of [0.018, t - 0.031]) {
      const path = Array.from({ length: 33 }, (_, i) => {
        const a = (i * PI) / 32;
        return [x + (r + d) * cos(a), y + (h + d) * sin(a), z + 0.023];
      });
      cord(path, 0.034, d < 0.03 ? straw : gold);
    }
  }
  function halo(x, y, z, r, w, c, tilt = 0, slope = 0) {
    cord(
      arc(0, 0, r, 0, tau, 36).map(([u, v]) => [x + u, y + v * cos(tilt) + u * slope, z + v * sin(tilt)]),
      w,
      c,
    );
  }
  // Facets cut around a cabochon, with the light displaced to the east.
  function jewel(x, y, z, r, c, n = 10, aspect = 1) {
    let last;
    for (const [d, s, tone] of [
      [0, 1, bronze],
      [0.106, 0.98, gold],
      [0.17, 0.85, straw],
      [0.18, 0.74, pine],
      [0.39, 0.63, c],
      [0.58, 0.33, mix(c, pearl, 0.34)],
    ]) {
      const k = count();
      for (let i = 0; i < n; i++) {
        const a = (tau * i) / n;
        pt(x + r * s * cos(a), y + r * s * aspect * sin(a), z + r * d, tone, 1 + 0.29 * cos(a - 0.83));
      }
      if (last !== undefined) join(k, last, n);
      last = k;
    }
    const p = pt(x + r * 0.084, y + r * 0.133, z + r * 0.62, pearl);
    for (let j = 0; j < n; j++) indices.push(p, last + j, last + ((j + 1) % n));
  }

  function pier(x, z, h, r, stone) {
    const steps = [
      [-0.12, 1.1, dusk],
      [0.06, 1.21, pine],
      [0.17, 1.23, stone],
      [0.21, 1.17, foam],
      [0.226, 1.12, bronze],
      [0.287, 1.1, gold],
      [0.324, 0.92, straw],
      [0.43, 0.92, oxide],
      [0.49, 0.77, pine],
      [h - 0.57, 0.69, stone],
      [h - 0.49, 0.8, jade],
      [h - 0.46, 0.88, bronze],
      [h - 0.4, 0.89, gold],
      [h - 0.35, 0.96, straw],
      [h - 0.25, 1.03, pine],
      [h - 0.15, 1.25, oxide],
      [h - 0.065, 1.28, jade],
      [h, 1.16, foam],
      [h, 0, oxide],
    ];
    turn(
      x,
      z,
      10,
      steps.map(([y, d, c]) => [y, d * r, c]),
      PI / 10,
    );
    for (let j = 0; j < 8; j++) {
      const a = (tau * j) / 8;
      cord(
        [
          [x + cos(a) * r * 0.74, 0.47, z + sin(a) * r * 0.74, 0.038, pine],
          [x + cos(a) * r * 0.694, h - 0.54, z + sin(a) * r * 0.694, 0.024, jade],
        ],
        0,
        pine,
        4,
      );
    }
    jewel(x, h - 0.49, z + r * 0.8, 0.113, gold, 4, 1.85);
  }

  // Curving horn of the eave and a knotted silken streamer, split
  // into two tails and lifted away from the adjacent column.
  function finial(x, y, z, s) {
    const profile = [
      [0, 0, 0.126, pine],
      [0.26, 0.062, 0.154, oxide],
      [0.48, 0.19, 0.103, jade],
      [0.6, 0.34, 0.084, gold],
      [0.659, 0.52, 0.041, straw],
      [0.66, 0.63, 0.006, pearl],
    ];
    cord(
      profile.map(([u, v, r, c]) => [x + s * u, y + v, z, r, c]),
      0,
      gold,
      8,
    );
    const u = x + s * 0.51,
      v = y + 0.16;
    cord(
      [
        [u, v, z],
        [u, v - 0.253, z + 0.04],
      ],
      0.022,
      gold,
      5,
    );
    turn(u, z + 0.04, 6, [
      [v - 0.41, 0.03, bronze],
      [v - 0.36, 0.105, gold],
      [v - 0.279, 0.097, straw],
      [v - 0.25, 0, gold],
    ]);
    for (let j = 0; j < 2; j++) {
      for (let i = 0; i <= 9; i++) {
        const t = i / 9,
          w = 0.044 + 0.021 * cos(t * PI * 1.4);
        const a = u + s * (0.052 * j + 0.32 * t * t + 0.092 * sin(t * 6 + j));
        const h = v - 0.4 - t * (0.94 - 0.24 * j),
          b = z + 0.047 + t * 0.29 + 0.066 * sin(t * 7 + j);
        const tone = i === 7 ? straw : j ? 0xff8731 : ember;
        const k = count();
        pt(a - w, h, b, tone, 0.65);
        pt(a, h, b + 0.026, tone, 1.25);
        pt(a + w, h + 0.036, b, tone);
        if (i) join(k - 3, k, 3, false);
      }
    }
  }

  for (const { x, z } of warps) {
    const up = tile(x, z) === 0x244;
    const accent = up ? gold : 0x67dfdf,
      stone = up ? jade : 0x557aad;
    // Retain the flat tile centre and the entire open approach. The
    // flight begins just north of the origin used by the warp animation.
    block(x, z + 0.23, 1.37, 0.54, -0.22, 0, up ? 0xcba46d : 0x65779a, 0.023, up ? 0xffdaa0 : 0x9baff0);
    for (let i = 0; i < 7; i++) {
      const y = (i + 1) * (up ? 0.118 : -0.104),
        t = z - 0.145 - i * 0.212;
      const c = up ? mix(0xc69056, pearl, i / 7) : mix(0x7f94c0, ink, i / 5);
      block(x, t, 1.36, 0.214, y - 0.21, y, c, 0.023, lit(c, 1.22));
      block(x, t + 0.071, 1.25, 0.04, y - 0.022, y + 0.007, up ? straw : mix(foam, lapis, i / 4), 0.007);
    }
    block(x, z - 1.62, 1.67, 0.28, -1.44, 2.24, up ? lit(0xffda8a, 1.73) : ink, 0.04);
    for (const s of [-1, 1]) {
      block(x + s * 0.976, z - 0.77, 0.62, 1.62, -1.02, 1.49, ink, 0.053, dusk);
      block(x + s * 0.976, z + 0.1, 0.823, 0.69, -0.11, 0.239, slate, 0.055, oxide);
      pier(x + s * 0.997, z + 0.032, 1.669, 0.29, stone);
      block(x + s * 0.986, z - 0.344, 0.658, 0.83, 1.51, 1.767, pine, 0.054, jade);
      finial(x + s * 0.937, 1.724, z + 0.427, s);
      spray(x + s * 1.211, 0.207, z + 0.271, 0.315, s < 0 ? PI : 0, up);
    }
    arch(x, z - 0.135, 1.57, 0.667, 0.855, 0.547, 1.06, 11, stone);
    // Bronze hoops follow the curve of the glazed vault.
    for (let i = 0; i < 3; i++) {
      const path = arc(0, 0, 1.196, 0, PI, 22).map(([u, v]) => [
        x + u,
        1.57 + 1.161 * v,
        z - 0.29 - i * 0.39,
      ]);
      cord(path, i === 1 ? 0.046 : 0.061, i === 1 ? oxide : gold, 5);
    }
    for (let i = 1; i < 11; i++) {
      const a = (i * PI) / 11;
      const u = x + 1.208 * cos(a),
        y = 1.571 + 1.392 * sin(a);
      cord(
        [
          [u, y, z - 1.171],
          [u, y, z - 0.221],
        ],
        0.018,
        oxide,
        4,
      );
    }
    halo(x, 2.864, z + 0.07, 0.477, 0.057, gold, -0.37);
    jewel(x, 2.869, z + 0.082, 0.404, up ? 0xf89729 : lapis, 16);
    // Octagonal burst above the rise, a crescent over the descent.
    if (up) {
      for (let i = 0; i < 9; i++) {
        const a = (i * PI) / 8;
        cord(
          [
            [x + 0.463 * cos(a), 2.864 + 0.452 * sin(a), z + 0.08, 0.087, gold],
            [x + 0.649 * cos(a), 2.864 + 0.68 * sin(a), z + 0.034, 0.008, pearl],
          ],
          0,
          straw,
          5,
        );
      }
    } else {
      cord(
        arc(0, 0, 0.218, 0.44 * PI, 1.92 * PI, 20).map(([a, b], i) => [
          x + a,
          2.89 + b,
          z + 0.341,
          0.009 + 0.074 * sin((PI * i) / 20),
          pearl,
        ]),
        0,
        pearl,
        7,
      );
    }
    for (const s of [-1, 1]) {
      const path = [
        [x + s * 0.477, z + 1],
        [x + s * 0.477, z + 0.02],
        [x + s * 0.638, z - 0.18],
      ];
      inlay(path, 0.046, bronze, 0.004);
      inlay(path, 0.021, accent, 0.008);
      turn(x + s * 0.477, z + 1, 8, [
        [0.001, 0.088, bronze],
        [0.009, 0.07, gold],
        [0.015, 0.051, pine],
        [0.018, 0, accent],
      ]);
    }
    const rise = up ? -1 : 1;
    for (const d of [0, 0.134]) {
      const v = z + 0.468 + rise * d;
      const path = [
        [x - 0.315, v - 0.088 * rise, 0.01],
        [x, v + 0.036 * rise, 0.054],
        [x + 0.315, v - 0.088 * rise, 0.01],
      ];
      inlay(path, 0, pine, 0.005);
      inlay(
        path.map(([x, z, w]) => [x, z, w * 0.5]),
        0,
        up ? straw : foam,
        0.009,
      );
    }
    flush(up ? "Sun gate • summit" : "Moon gate • 4F");
  }

  // Broken north arcade, open on either side of an armillary window.
  for (const [l, r] of [
    [-0.77, 1.76],
    [4.25, 8.75],
    [11.24, 13.77],
  ]) {
    const mid = (l + r) / 2,
      w = r - l;
    block(mid, 0.45, w, 1.78, -3.75, 0.11, dusk, 0.082, slate);
    block(mid, 0.635, w, 1.62, 0.035, 0.26, pine, 0.059, oxide);
    block(mid, 0.692, w, 1.53, 0.26, 0.311, bronze, 0.019, gold);
    for (let j = 0; j < 3; j++) {
      const span = w / 3;
      block(
        l + span * (j + 0.5),
        0.807,
        span - 0.013,
        1.122,
        0.31,
        0.723,
        mix(oxide, slate, random()),
        0.042,
        jade,
      );
    }
    block(mid, 0.767, w, 1.34, 0.71, 0.87, pine, 0.055, oxide);
    block(mid, 0.767, w + 0.041, 1.39, 0.861, 0.945, bronze, 0.029, gold);
    block(mid, 0.733, w - 0.024, 1.314, 0.928, 0.987, oxide, 0.023, 0x528b80);
    for (let i = 0; i < 5; i++) {
      const u = mid + (i - 2) * w * 0.177;
      turn(
        u,
        1.228,
        4,
        [
          [0.979, 0.136, pine],
          [0.993, 0.114, bronze],
          [1, 0.09, gold],
          [1.005, 0, foam],
        ],
        0,
        0.7,
      );
      jewel(u, 0.539, 1.35, 0.117, i % 2 ? oxide : gold, 4, 1.29);
    }
    if (w > 4) {
      for (const s of [-1, 1]) {
        pier(mid + s * 1.734, 0.684, 2.4, 0.272, oxide);
        lotus(mid + s * 1.734, 0.684, 2.445, 0.279);
        // The outer feathers turn up into the window sill.
        for (let j = 0; j < 3; j++) {
          const t = 1.23 + j * 0.17;
          cord(
            [
              [mid + s * 0.41, 1.37 + j * 0.21, 1.029, 0.15, pine],
              [mid + s * 0.94, t, 1.13, 0.154, oxide],
              [mid + s * 1.24, t + 0.12, 1.135, 0.102, jade],
              [mid + s * 1.416, t + 0.373, 1.129, 0.014, straw],
            ],
            0,
            oxide,
            8,
          );
        }
      }
      // Three overlapping pinions on each cheek. Cut a high, chipped
      // ridge into each feather, fading from malachite to old ivory.
      for (const s of [-1, 1])
        for (let j = 0; j < 3; j++) {
          let last;
          for (const [u, v, w, d] of [
            [0.41, 1.37, 0.03, 1.029],
            [0.67, 1.29, 0.107, 1.224],
            [0.94, 1.23, 0.126, 1.24],
            [1.12, 1.26, 0.098, 1.235],
            [1.16, 1.28, 0.071, 1.22],
            [1.21, 1.32, 0.09, 1.217],
            [1.34, 1.46, 0.057, 1.19],
            [1.416, 1.603, 0.005, 1.092],
          ]) {
            const k = count(),
              y = v + j * 0.205,
              x = mid + s * u;
            const patina = mix(oxide, foam, smooth(0.5, 1.45, u));
            pt(x, y - w, d - 0.081, pine);
            pt(x, y - w * 0.52, d + 0.033, patina);
            pt(x, y + w * 0.24, d + 0.068, mix(jade, pearl, smooth(0.52, 1.34, u)));
            pt(x, y + w * 0.49, d + 0.057, j === 1 ? foam : gold);
            pt(x, y + w, d - 0.056, oxide);
            if (last !== undefined) {
              if (s > 0) join(last, k, 5, false);
              else join(k, last, 5, false);
            }
            last = k;
          }
        }
      // Carved sun rays socketed into the upper hoop.
      for (let i = -4; i <= 4; i++) {
        const a = i * 0.252,
          reach = 1.59 + 0.38 * (1 - abs(i) / 4) ** 2 - (i % 2 ? 0.16 : 0);
        const ray = (r, u, d, c) =>
          pt(mid + r * sin(a) + u * cos(a), 2.074 + r * cos(a) - u * sin(a), 0.742 + d, c);
        const foot = ray(1.09, 0, 0, bronze),
          l = ray(1.235, -0.119, 0.033, oxide);
        const r = ray(1.235, 0.119, 0.033, jade),
          tip = ray(reach, 0, -0.048, pearl);
        const crest = ray(1.337, 0, 0.154, straw),
          rear = ray(1.27, 0, -0.123, pine);
        for (const [a, b] of [
          [foot, r],
          [r, tip],
          [tip, l],
          [l, foot],
        ])
          indices.push(a, b, crest, b, a, rear);
      }
      halo(mid, 2.074, 0.742, 1.149, 0.159, pine);
      halo(mid, 2.074, 0.899, 1.124, 0.045, straw);
      halo(mid, 2.074, 0.847, 0.878, 0.069, oxide, -0.28);
      halo(mid, 2.074, 0.871, 0.777, 0.037, gold, 0.297, 0.476);
      for (let j = 0; j < 12; j++) {
        const a = (j * tau) / 12;
        cord(
          [
            [mid + 0.91 * cos(a), 2.074 + 0.91 * sin(a), 0.922, 0.044, gold],
            [mid + 1.056 * cos(a), 2.074 + 1.056 * sin(a), 0.92, 0.066, straw],
          ],
          0,
          gold,
          4,
        );
      }
      cord(
        [
          [mid, 0.85, 0.748],
          [mid, 3.22, 0.748],
        ],
        0.048,
        bronze,
      );
      jewel(mid, 2.074, 0.777, 0.486, 0x19cfad, 12);
      jewel(mid, 3.207, 0.887, 0.148, ember, 4, 1.42);
    } else {
      const s = mid < cx ? -1 : 1;
      pier(mid + s * 0.739, 0.648, 2.535, 0.324, oxide);
      lotus(mid + s * 0.739, 0.648, 2.581, 0.336);
      arch(mid, 0.781, 1.39, 0.728, 0.793, 0.285, 0.55, 7, oxide);
      finial(mid + s * 0.427, 2.279, 0.954, s);
      ivy(mid + 0.057, 2.346, 0.88, 0.561, 0, 1);
    }
    for (const s of [-1, 1]) {
      const u = mid + s * w * 0.357;
      spray(u, 0.972, 1.126, 0.531, 1.52, true);
      ivy(u + 0.137, 0.957, 1.431, 0.774, 0, 1);
      ivy(u - 0.046, 0.957, 1.431, 0.462, 0, 1);
    }
    flush("North gallery • high windows");
  }

  // A crown of wind vanes, some shorn away. The whole south side is
  // cut low, including its two corners, for the north-facing field lens.
  function pinnacle(x, z, h, r) {
    turn(
      x,
      z,
      8,
      [
        [-4.86, r * 0.69, dusk],
        [-2.46, r * 0.82, lapis],
        [-0.85, r * 0.84, pine],
        [-0.59, r * 0.87, slate],
        [-0.52, r * 0.94, bronze],
        [-0.47, r * 0.94, gold],
        [-0.4, r, oxide],
        [-0.15, r * 1.05, jade],
        [-0.06, r * 1.08, pine],
        [0.05, r * 1.1, oxide],
        [0.12, r * 1.01, foam],
        [0.155, r * 0.92, oxide],
        [0.158, 0, pine],
      ],
      PI / 8,
    );
    if (h < 0.8) {
      lotus(x, z, h - 0.124, 0.298);
      return;
    }
    const y = h - 0.41;
    turn(
      x,
      z,
      8,
      [
        [0.112, r * 0.811, dusk],
        [0.221, r * 0.829, lapis],
        [0.263, r * 0.794, gold],
        [0.304, r * 0.664, straw],
        [0.375, r * 0.612, pine],
        [y - 0.276, r * 0.494, oxide],
        [y - 0.253, r * 0.62, jade],
        [y - 0.168, r * 0.69, gold],
        [y - 0.119, r * 0.77, pine],
        [y, r * 0.83, jade],
        [y + 0.024, 0, pine],
      ],
      PI / 8,
    );
    for (let i = 0; i < 8; i++) {
      const a = (tau * i) / 8;
      const p = (d, k, w, c) => [x + r * d * cos(a), k, z + r * d * sin(a), w, c];
      cord([p(0.614, 0.373, 0.041, bronze), p(0.467, y - 0.255, 0.035, gold)], 0, gold, 4);
      cord(
        [
          p(0.5, y - 0.095, 0.102, pine),
          p(0.785, y + 0.147, 0.091, oxide),
          p(0.888, y + 0.337, 0.054, jade),
          p(0.888, y + 0.47, 0.007, straw),
        ],
        0,
        oxide,
        6,
      );
    }
    turn(x, z, 8, [
      [y, r * 0.518, bronze],
      [y + 0.141, r * 0.44, gold],
      [y + 0.204, r * 0.308, ember],
      [y + 0.377, r * 0.42, 0xff8c33],
      [y + 0.555, r * 0.203, straw],
      [y + 0.827, 0, pearl],
    ]);
    halo(x, y + 0.357, z, r * 0.731, 0.029, gold, -0.23);
  }

  for (let s = 1; s < 4; s++) {
    const [x, z] = outer[s],
      [u, v] = outer[(s + 1) % 4];
    const len = hypot(u - x, v - z),
      dx = (u - x) / len,
      dz = (v - z) / len;
    const at = (a, d) => [x + a * dx + dz * d, z + a * dz - dx * d];
    // Run the sections in reverse along the outer edge.
    course(at, len + 0.11, -0.11, [
      [0, -4.68, dusk],
      [0.067, -1.64, lapis],
      [0.132, -1.13, pine],
      [0.19, -0.984, oxide],
      [0.18, -0.88, bronze],
      [0.159, -0.831, gold],
      [0.167, -0.797, dusk],
      [0.174, -0.49, lapis],
      [0.228, -0.375, jade],
      [0.21, -0.304, pine],
      [0.168, -0.183, dusk],
      [0.087, -0.043, pine],
      [0, -0.009, slate],
    ]);
    const n = s === 2 ? 10 : 8;
    for (let i = 0; i < n; i++) {
      const a = (i * len) / n,
        b = ((i + 1) * len) / n;
      const h = (s === 2 ? 0.12 : 0.214) + jitter(0.036),
        c = mix(oxide, 0x669993, random());
      course(at, b - 0.006, a + 0.006, [
        [0, -0.057, dusk],
        [0.271, -0.143, pine],
        [0.37, -0.054, oxide],
        [0.37, h - 0.08, c],
        [0.34, h - 0.033, foam],
        [0.291, h, c],
        [0.079, h, c],
        [0.04, h - 0.009, straw],
        [0.012, h - 0.065, bronze],
        [0, -0.016, pine],
      ]);
      const k = (a + b) * 0.5;
      inlay([at(a, -0.083), at(b, -0.083)], 0.028, oxide, 0.005);
      if (i % 2 === 0) {
        const [px, pz] = at(k, 0.183);
        turn(px, pz, 4, [
          [h - 0.026, 0.144, bronze],
          [h + 0.023, 0.132, gold],
          [h + 0.039, 0.087, pine],
          [h + 0.06, 0, foam],
        ]);
      }
      if (i % 3 !== 1) {
        const t = k + range(0.21, 0.47),
          [px, pz] = at(t, 0.247);
        spray(px, h - 0.02, pz, range(0.32, 0.57), (s * PI) / 2 - 0.94, i % 2 === 0);
        const [u, v] = at(t, 0.342);
        ivy(u, h, v, range(0.67, 1.39), dz, -dx);
      }
    }
    flush("High parapet");
  }
  for (const s of [-1, 1]) {
    const x = cx + s * 7.406;
    for (const [z, h, r] of [
      [0.08, 2.87, 0.631],
      [3.813, 0.496, 0.427],
      [6.788, 1.871, 0.561],
      [10.935, 1.173, 0.487],
      [13.514, 0.514, 0.515],
    ]) {
      pinnacle(x, z, h, r);
      spray(x, 0.107, z + r * 0.731, 0.52, 1.64, true);
      flush("Pier • lantern");
    }
    for (const [a, b] of [
      [0.08, 3.813],
      [6.788, 10.935],
    ]) {
      // Surviving swags of bronze chain between the projecting guard posts.
      const path = Array.from({ length: 15 }, (_, i) => {
        const t = i / 14;
        return [x + s * 0.06, 0.231 - 0.407 * 4 * t * (1 - t), lerp(a, b, t)];
      });
      cord(path, 0.031, gold);
      for (const k of [4, 7, 10]) {
        const [u, y, v] = path[k];
        turn(u, v, 5, [
          [y - 0.234, 0.017, bronze],
          [y - 0.142, 0.063, gold],
          [y - 0.085, 0.039, straw],
          [y, 0.012, gold],
        ]);
      }
    }
    flush("Hanging brass");
  }

  // Split blue schist and toppled, gold-veined pieces of the old ring.
  // One large shoulder on 207/20f, several leaning flakes on 217/21f.
  function schist(x, z, r, h, angle, c, vein = false) {
    const n = 6,
      shear = jitter(0.21);
    const rim = Array.from({ length: n }, (_, i) => {
      const a = (tau * i) / n + jitter(0.243);
      const u = range(0.79, 1.054) * cos(a),
        v = range(0.64, 0.936) * sin(a);
      return [
        u * cos(angle) - v * sin(angle),
        u * sin(angle) + v * cos(angle),
        jitter(0.076) - 0.244 * u + 0.105 * v,
      ];
    });
    const bands = [
      [0, 0.91, ink],
      [0.26, 1, dusk],
    ];
    if (vein) bands.push([0.47, 0.941, c], [0.497, 0.93, 0xd79b50], [0.534, 0.901, c]);
    const light = mix(c, 0xb8d8d0, 0.48);
    bands.push([0.736, 0.816, c], [0.897, range(0.39, 0.66), light]);
    const face = (i, t, k, tone, m) => {
      const [u, v, j] = rim[i];
      return pt(
        x + r * (u * k + shear * t),
        t ? h * t * (1 + j) : -0.047,
        z + r * (v * k - 0.14 * t),
        tone,
        m * (1 + 0.34 * u - 0.138 * v),
      );
    };
    // Split the normals at the cleavage lines, not between strata.
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n,
        m = range(0.72, 1.16);
      for (const [t, k, tone] of bands) {
        const l = face(i, t, k, tone, m),
          u = face(j, t, k, tone, m);
        if (t) quad(l - 2, l, u, u - 2);
      }
    }
    const last = count();
    for (let i = 0; i < n; i++) face(i, ...bands.at(-1), 1);
    lid(last, n, pt(x + shear * r, h, z - 0.14 * r, mix(light, pearl, 0.34)));
  }
  for (const { x, z, id } of rubble) {
    const large = id === 0x207 || id === 0x20f;
    const a = range(-1.12, 0.75);
    const main = mix(0x495881, 0x426e79, random());
    if (large) {
      schist(x + 0.027, z - 0.043, 0.447, range(0.592, 0.737), a, main, random() < 0.58);
      schist(x - 0.256, z + 0.203, 0.224, 0.312, a - 0.124, slate);
      schist(x + 0.237, z + 0.214, 0.172, 0.221, a + 0.47, oxide);
    } else {
      schist(x - 0.192, z - 0.058, 0.269, 0.508, a - 0.942, main);
      schist(x + 0.142, z - 0.093, 0.337, range(0.47, 0.635), a - 0.688, main, random() < 0.75);
      schist(x + 0.163, z + 0.251, 0.214, 0.241, a - 0.661, slate);
      schist(x - 0.159, z + 0.273, 0.177, 0.24, a - 0.35, oxide);
    }
    const s = large ? -1 : 1;
    spray(x + s * 0.236, 0.157, z - 0.143, range(0.191, 0.319), 1.9, firstVisit);
    for (let j = 0; j < 10; j++) {
      const a = (tau * j) / 10 + jitter(0.19),
        u = x + 0.409 * cos(a),
        v = z + 0.41 * sin(a);
      const r = range(0.036, 0.094);
      turn(
        u,
        v,
        5,
        [
          [-0.014, r, dusk],
          [r * 0.39, r * 0.86, main],
          [r * 0.68, 0, j % 3 ? 0x889fb5 : gold],
        ],
        a,
        0.8,
      );
    }
    flush(large ? "Fallen arch stone" : "Split schist");
  }

  // The fine grain is concentrated at damp margins and around the
  // fresh scree. These are small flakes of colour on the limestone,
  // never raised stones on clear tiles or a fracture pattern.
  for (let i = 0; i < 434; i++) {
    const x = range(-0.39, width - 0.61),
      z = range(back + 0.11, height - 0.61);
    const dry = margin(x, z);
    if (dry < 0.086) continue;
    const damp = dry < 0.52 || rubble.some((p) => hypot(p.x - x, p.z - z) < 0.71);
    if (!damp && random() < 0.52) continue;
    const green = damp && random() < 0.36;
    for (let j = 0; j < 6; j++) {
      const u = x + jitter(0.202),
        v = z + jitter(0.178);
      if (margin(u, v) < 0.064 || ![0x2be, 0x2bd].includes(tile(round(u), round(v)))) continue;
      const r = range(0.016, 0.064) * (damp ? 1.29 : 0.81);
      const tone = green ? mix(oxide, 0xaabd62, random()) : limestone(u, v, jitter(0.16));
      const k = range(0.58, 1.27);
      const a = pt(u - r, 0.002, v - 0.31 * r, tone, k);
      const b = pt(u - 0.38 * r, 0.002, v + 0.24 * r, tone, k * 0.9);
      const c = pt(u + r, 0.002, v + 0.31 * r, tone, k);
      const d = pt(u + 0.49 * r, 0.002, v - 0.23 * r, tone, k * 1.41);
      quad(a, b, c, d);
    }
  }
  flush("Copper bloom and worn spots");
}
