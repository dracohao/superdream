// Rustboro • a lesson in status conditions
export const name = "Rustboro Pokémon School";
export const indoor = true;
// Trading pair, boy, lass, note taker, teacher, Scott (when the cartridge shows him).
export const actors = { 1: 3, 2: 1, 3: 3, 4: 1, 5: 3, 6: 8, 7: 2 };

export default function school({ T, root, map, random }) {
  const { PI, abs, floor, min, max, sin, cos, exp, hypot } = Math;
  const tau = PI * 2,
    sides = [-1, 1];
  const range = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  const pick = (a) => a[floor(random() * a.length)];
  const { width, height } = map;
  const cx = (width - 1) / 2,
    exit = (map.warps[0].x + map.warps[1].x) / 2;
  const ink = 0x28304a,
    plum = 0x56343c,
    walnut = 0x824234,
    cedar = 0xb96738;
  const amber = 0xe49042,
    brass = 0xb57233,
    gold = 0xfab946,
    straw = 0xffdc86;
  const ivory = 0xfff2ca,
    paper = 0xfff9e4,
    brick = 0xa53334,
    poppy = 0xf24f34;
  const pine = 0x18434a,
    teal = 0x20716d,
    jade = 0x47a995,
    mint = 0xa4e593;
  const denim = 0x3e7799,
    grape = 0x754379;
  const covers = [brick, teal, denim, amber, grape, 0x95ac42, poppy];

  // A common local drawing plane for the floor, tilted slate and the little
  // illustrations in the room. Collect indexed surfaces straight into batches.
  const paint = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 });
  const colors = new Map();
  function color(c) {
    if (c.isColor) return c;
    if (!colors.has(c)) colors.set(c, new T.Color(c));
    return colors.get(c);
  }
  const tint = (c, f) => color(c).clone().multiplyScalar(f);
  let vertices = [],
    normals = [],
    pigments = [],
    indices = [];
  function finish(label) {
    const geo = new T.BufferGeometry();
    for (const [key, data] of [
      ["position", vertices],
      ["normal", normals],
      ["color", pigments],
    ])
      geo.setAttribute(key, new T.Float32BufferAttribute(data, 3));
    geo.setIndex(indices);
    const mesh = new T.Mesh(geo, paint);
    mesh.name = label;
    root.add(mesh);
    vertices = [];
    normals = [];
    pigments = [];
    indices = [];
  }
  let frame = new T.Matrix4();
  function at(x, y, z, yaw, draw, pitch = 0) {
    const outer = frame;
    const local = new T.Matrix4().makeRotationFromEuler(new T.Euler(pitch, yaw, 0, "YXZ"));
    frame = outer.clone().multiply(local.setPosition(x, y, z));
    draw();
    frame = outer;
  }
  const front = (x, y, z, draw, lean = 0) => at(x, y, z, 0, draw, PI / 2 - lean);
  const point = new T.Vector3(),
    u = new T.Vector3(),
    v = new T.Vector3();
  function vertex(p, n, c) {
    const start = vertices.length / 3;
    point.fromArray(p).applyMatrix4(frame).toArray(vertices, vertices.length);
    point.fromArray(n).transformDirection(frame).toArray(normals, normals.length);
    color(c).toArray(pigments, pigments.length);
    return start;
  }
  const up = [0, 1, 0];
  function face(points, c, n) {
    if (!n) {
      const [a, b, d] = points;
      u.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      v.set(d[0] - a[0], d[1] - a[1], d[2] - a[2]);
      n = u.cross(v).normalize().toArray();
    }
    const k = vertices.length / 3;
    points.forEach((p, i) => {
      vertex(p, n, Array.isArray(c) ? c[i] : c);
      if (i > 1) indices.push(k, k + i - 1, k + i);
    });
  }
  function polygon(loop, y, c) {
    const k = vertices.length / 3;
    for (const [x, z] of loop) vertex([x, y, z], up, c);
    for (const [i, j, l] of T.ShapeUtils.triangulateShape(
      loop.map((p) => new T.Vector2(...p)),
      [],
    ))
      indices.push(k + i, k + l, k + j);
  }
  function stripe(x, y, z, w, d, c) {
    face(
      [
        [x - w / 2, y, z + d / 2],
        [x + w / 2, y, z + d / 2],
        [x + w / 2, y, z - d / 2],
        [x - w / 2, y, z - d / 2],
      ],
      c,
      up,
    );
  }
  function stroke(path, y, w, c) {
    for (let i = 1; i < path.length; i++) {
      const [x, z] = path[i - 1],
        [a, b] = path[i],
        r = (w * 0.5) / hypot(a - x, b - z);
      const dx = (a - x) * r,
        dz = (b - z) * r;
      face(
        [
          [x - dz - dx * 0.5, y, z + dx - dz * 0.5],
          [a - dz + dx * 0.5, y, b + dx + dz * 0.5],
          [a + dz + dx * 0.5, y, b - dx + dz * 0.5],
          [x + dz - dx * 0.5, y, z - dx - dz * 0.5],
        ],
        c,
        up,
      );
    }
  }
  function disk(x, y, z, r, c, n = 16) {
    face(
      range(n, (i) => [x + r * cos((i * tau) / n), y, z - r * sin((i * tau) / n)]),
      c,
      up,
    );
  }
  function ring(x, y, z, r, w, c, n = 28) {
    const circle = (radius) =>
      range(n, (i) => vertex([x + radius * cos((tau * i) / n), y, z + radius * sin((tau * i) / n)], up, c));
    bridge(circle(r), circle(r - w));
  }
  // Solid joinery. Chamfered edges share their normals along the rounded
  // corners, but keep a separate bright, flat top for the enamel and wood.
  function slab(x, y, z, w, h, d, c, r = 0) {
    const a = w / 2,
      b = d / 2,
      lo = y - h / 2,
      hi = y + h / 2;
    if (!r) {
      const corners = [
        [x - a, z - b],
        [x + a, z - b],
        [x + a, z + b],
        [x - a, z + b],
      ];
      const shade = tint(c, 0.74);
      for (let i = 0; i < 4; i++) {
        const [p, q] = corners[i],
          [s, t] = corners[(i + 1) % 4];
        face(
          [
            [p, lo, q],
            [p, hi, q],
            [s, hi, t],
            [s, lo, t],
          ],
          [shade, c, c, shade],
        );
      }
      stripe(x, hi, z, w, d, c);
      return;
    }
    r = min(r, a * 0.96, b * 0.96);
    const lip = min(h * 0.36, r * 0.58),
      n = r > 0.04 ? 12 : 8;
    const loop = range(n, (i) => {
      const k = floor((4 * i) / n),
        angle = ((k + (i % (n / 4)) / (n / 4 - 1)) * PI) / 2;
      return [x + (k === 0 || k === 3 ? a - r : r - a), z + (k < 2 ? b - r : r - b), cos(angle), sin(angle)];
    });
    const row = (level, rad, slope, lum) =>
      loop.map(([p, q, dx, dz]) =>
        vertex([p + dx * rad, level, q + dz * rad], [dx, slope, dz], tint(c, lum)),
      );
    const bottom = row(lo, r, 0, 0.66),
      edge = row(hi - lip, r, 0.18, 0.96),
      rim = row(hi, r - lip, 2, 1.12);
    bridge(bottom, edge);
    bridge(edge, rim);
    face(loop.map(([p, q, dx, dz]) => [p + dx * (r - lip), hi, q + dz * (r - lip)]).reverse(), c, up);
  }
  function bridge(a, b) {
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length;
      indices.push(a[i], b[i], b[j], a[i], b[j], a[j]);
    }
  }
  function turn(x, y, z, rows, n = 12) {
    const dirs = range(n, (i) => [cos((tau * i) / n), sin((tau * i) / n)]);
    for (let i = 1; i < rows.length; i++) {
      const [h, r] = rows[i - 1],
        [k, s, c] = rows[i];
      const row = (l, t) =>
        dirs.map(([dx, dz]) =>
          vertex([x + t * dx, y + l, z + t * dz], [dx * (k - h), r - s, dz * (k - h)], c),
        );
      bridge(row(h, r), row(k, s));
    }
    const [h, r, c] = rows.at(-1);
    disk(x, y + h, z, r, c, n);
  }
  function rod(a, b, r, c, end = r, n = 7) {
    const axis = new T.Vector3(...b).sub(new T.Vector3(...a));
    const slope = (r - end) / axis.length();
    axis.normalize();
    const side = new T.Vector3(abs(axis.x) < 0.9 ? 1 : 0, abs(axis.x) < 0.9 ? 0 : 1, 0)
      .cross(axis)
      .normalize();
    const cross = side.clone().cross(axis);
    const dirs = range(n, (i) =>
      side
        .clone()
        .multiplyScalar(cos((tau * i) / n))
        .addScaledVector(cross, sin((tau * i) / n)),
    );
    const offset = (p, t, d) => [p[0] + d.x * t, p[1] + d.y * t, p[2] + d.z * t];
    const row = (p, t) =>
      dirs.map((d) => vertex(offset(p, t, d), d.clone().addScaledVector(axis, slope).toArray(), c));
    bridge(row(a, r), row(b, end));
    // At pencil points the packer's 1/768 unit rounding can collapse a cap.
    if (end > 0.004) face(dirs.map((d) => offset(b, end, d)).reverse(), c, axis.toArray());
  }
  function bead(x, y, z, r, c, aspect = 1) {
    turn(
      x,
      y,
      z,
      range(6, (i) => {
        const t = (i / 5 - 0.5) * 2.84;
        return [r * aspect * sin(t), r * cos(t), tint(c, 0.53 + 0.14 * i)];
      }),
      9,
    );
  }

  const desks = [];
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      const tile = map.tile(x, z);
      if (tile >= 0x20c && tile <= 0x20e && map.solid(x, z)) desks.push({ x, z, tile });
    }
  const feet = desks.map(({ x, z }) => [x, z, 0.39, 0.36]);
  feet.push([cx, 4, 0.91, 0.39], [cx, 2, 1.95, 0.42]);

  // Staggered maple. Glaze the entire floor in one lighting space so that
  // window reflections and occlusion continue across the individual boards.
  function light(x, z, c) {
    let dist = min(x + 0.53, width - 0.47 - x, z - 1.38, height - 0.39 - z);
    for (const [a, b, w, d] of feet) dist = min(dist, hypot(max(0, abs(x - a) - w), max(0, abs(z - b) - d)));
    const pane = x + 0.34 * (z - 2);
    const dx = min(abs(pane - 1.22), abs(pane - 10.22));
    const sky = exp(-((dx / 1.03) ** 4) - (z - 3.2) ** 2 / 11);
    const bars = (1 - 0.71 * exp(-dx * dx * 97)) * (1 - 0.62 * exp(-((z - 3.78) ** 2) * 33));
    const dapple = sin(7 * x + 3 * z + cos(z * 11)) + cos(9 * z - 2 * x + sin(5 * x));
    const glint = 0.42 * sky * bars + 0.12 * exp(-((x - 5.1) ** 2 + (z - 7.2) ** 2) * 0.27);
    const grain = 0.023 * sin(58 * z + sin(4 * x)) + 0.024 * dapple + 0.027 * sin(4 * z + 2 * x);
    return tint(c, 0.91 + grain + glint).lerp(color(0x53333a), 0.68 * exp(-max(dist, 0) * 4.4));
  }
  const stage = 3.5;
  for (const [z0, z1, count] of [
    [0.5, stage, 8],
    [stage, height - 0.5, 19],
  ]) {
    const depth = (z1 - z0) / count;
    for (let j = 0; j < count; j++) {
      const z = z0 + depth * j;
      for (let a = -0.5; a < width - 0.5;) {
        const b = min(width - 0.5, a + (a === -0.5 ? 0.65 : 1.82) + random() * 1.23);
        const wood = pick(
          z < stage ? [0xd98751, 0xe9975b, 0xe18f50] : [0xe7bb7b, 0xecc386, 0xe7b67a, 0xeabb80],
        );
        const n = Math.ceil((b - a) * 6);
        const samples = [a, ...range(n, (i) => a + ((b - a) * (i + 0.5)) / n), b];
        const rows = [0, 0.055, 0.51, 0.945, 1];
        rows.forEach((t, k) =>
          samples.forEach((x, i) => {
            const edge = !i || i === n + 1 || !k || k === 4;
            const p = vertex([x, 0, z + t * depth], up, light(x, z + t * depth, tint(wood, edge ? 0.77 : 1)));
            if (k && i) indices.push(p - n - 3, p - 1, p, p, p - n - 2, p - n - 3);
          }),
        );
        if (b - a > 0.6)
          for (let s = 0; s < 3; s++) {
            const x = a + 0.19 + random() * (b - a - 0.5),
              q = z + depth * (0.16 + 0.68 * random());
            const l = 0.09 + random() * 0.21;
            face(
              [
                [x - l * 0.48, 0.002, q],
                [x, 0.002, q + 0.011],
                [x + l, 0.002, q - 0.004],
              ],
              light(x, q, tint(wood, s ? 0.89 : 1.09)),
              up,
            );
          }
        a = b;
      }
    }
  }
  for (const [z, d, c] of [
    [3.43, 0.135, walnut],
    [3.55, 0.064, cedar],
  ])
    stripe(cx, 0.004, z, width, d, c);
  stripe(cx, 0.006, 3.407, width, 0.038, gold);
  finish("Maple planks and teaching apron");

  // A marquetry version of the open book above the school door. The ball
  // rises out of the pages, flanked by two branches of the laurel.
  function crest(r, dark, light, leaf) {
    disk(0, 0.004, -0.17 * r, 0.51 * r, dark, 36);
    disk(0, 0.006, -0.17 * r, 0.456 * r, light, 36);
    stripe(0, 0.008, -0.17 * r, 0.98 * r, 0.075 * r, dark);
    disk(0, 0.01, -0.17 * r, 0.169 * r, dark);
    disk(0, 0.012, -0.17 * r, 0.108 * r, light);
    for (const s of sides) {
      const page = (t, z) => [s * t * 0.78 * r, (z - 0.122 * sin(t * 2.8) - 0.022 * t) * r];
      for (const [level, h, k, c] of [
        [0.014, 0.062, 0.47, dark],
        [0.016, 0.014, 0.381, light],
      ]) {
        polygon([...range(11, (i) => page(i / 10, h)), ...range(11, (i) => page(1 - i / 10, k))], level, c);
      }
      stroke(
        range(9, (i) => page(i * 0.1 + 0.1, 0.31)),
        0.019,
        0.025 * r,
        dark,
      );
      const stem = (t) => [s * r * (0.35 + 0.735 * sin(t * 2.1)), r * (0.79 - t * 1.48)];
      stroke(
        range(14, (i) => stem(i / 13)),
        0.006,
        0.028 * r,
        leaf,
      );
      for (let j = 0; j < 7; j++) {
        const t = 0.04 + j * 0.138,
          [a, b] = stem(t);
        const k = s * (0.18 * cos(t * 2.1) + 0.18),
          h = -0.145 + 0.137 * cos(t * 2.1);
        polygon(
          [
            [a, b],
            [a + k * r * 0.43, b + (h * 0.5 - 0.068) * r],
            [a + k * r, b + h * r],
            [a + k * r * 0.48, b + (h * 0.5 + 0.06) * r],
          ],
          0.008,
          leaf,
        );
      }
    }
    for (let i = -2; i <= 2; i++) {
      const x = r * 0.305 * i,
        z = r * (0.071 * abs(i) - 0.928);
      polygon(
        [
          [x, z - r * 0.12],
          [x + r * 0.061, z],
          [x, z + r * 0.12],
          [x - r * 0.061, z],
        ],
        0.007,
        leaf,
      );
    }
  }
  at(cx, 0, 7.04, 0, () => {
    ring(0, 0.004, 0, 1.546, 0.026, 0xc47d49, 80);
    ring(0, 0.004, 0, 1.481, 0.062, 0xd3995c, 80);
    ring(0, 0.005, 0, 1.439, 0.021, 0xffd78d, 80);
    crest(1.02, 0xad623d, 0xffde9c, 0xb77843);
    for (const s of sides)
      for (let i = -1; i <= 1; i++) {
        const x = s * 1.66,
          z = i * 0.223,
          w = i ? 0.042 : 0.075;
        polygon(
          [
            [x - w, z],
            [x, z - 0.108],
            [x + w, z],
            [x, z + 0.108],
          ],
          0.005,
          cedar,
        );
      }
  });
  // Two warp tiles, one inset, woven mat. Leave its front edge open.
  const end = height - 1;
  slab(exit, 0, end, 2, 0.012, 0.99, brick, 0.08);
  stripe(exit, 0.009, end, 1.91, 0.882, straw);
  stripe(exit, 0.012, end, 1.842, 0.814, 0xe2452c);
  for (const { x, z } of map.warps) {
    for (let j = -1; j <= 1; j++)
      for (let i = -1; i <= 1; i++) {
        const a = x + 0.258 * i,
          b = z + 0.238 * j;
        polygon(
          [
            [a - 0.117, b],
            [a, b - 0.112],
            [a + 0.117, b],
            [a, b + 0.112],
          ],
          0.014,
          0xf56638,
        );
      }
    stroke(
      [
        [x - 0.227, z - 0.084],
        [x, z + 0.081],
        [x + 0.227, z - 0.084],
      ],
      0.018,
      0.085,
      ivory,
    );
    for (let j = 0; j < 8; j++) stripe(x - 0.425 + 0.12 * j, 0.007, z - 0.499, 0.046, 0.076, amber);
  }
  finish("School seal and double exit");

  // Cutaway plinth. Keep the dark surround well below the steps even at the
  // wide field of view, with a band of cool reflected colour around the base.
  slab(cx, -0.36, 5.67, 13.48, 0.69, 10.55, 0x37273a, 0.23);
  slab(cx, -0.694, 5.7, 13.64, 0.14, 10.67, pine, 0.16);
  const surround = [
    [0, 0x13142a],
    [0.52, 0x192538],
    [2.5, 0x264351],
    [6, 0x21384c],
    [26, 0x10172b],
  ];
  function corner(i, r) {
    return [cx + (i === 0 || i === 3 ? -1 : 1) * (6.69 + r), -0.799, 5.71 + (i < 2 ? -1 : 1) * (5.2 + r)];
  }
  // Keep the surround in diffuse fill, out of the directional light that
  // would otherwise project the room's silhouettes over the empty space.
  const shadeNormal = [-0.57, 0.82, 0];
  for (let i = 0; i < 4; i++)
    for (let j = 1; j < surround.length; j++) {
      const [a, c] = surround[j - 1],
        [b, d] = surround[j];
      face(
        [corner(i, a), corner((i + 1) % 4, a), corner((i + 1) % 4, b), corner(i, b)],
        [c, c, d, d],
        shadeNormal,
      );
    }
  for (let k = 0; k < 4; k++) {
    const y = -0.135 * k,
      z = end + 0.677 + 0.338 * k;
    slab(exit, y - 0.089, z, 2.05, 0.176, 0.35, cedar, 0.04);
    slab(exit, y - 0.038, z + 0.12, 2.03, 0.076, 0.097, amber, 0.032);
  }
  for (const s of sides) {
    const x = exit + s * 3.815;
    slab(x, -0.194, end + 0.763, 5.6, 0.576, 0.411, pine, 0.046);
    slab(x, 0.086, end + 0.759, 5.59, 0.086, 0.434, brass, 0.026);
    slab(x, 0.163, end + 0.756, 5.62, 0.118, 0.484, cedar, 0.051);
    slab(x, 0.185, end + 0.754, 5.43, 0.094, 0.293, amber, 0.041);
    for (let i = -2; i <= 2; i++) {
      const a = x + 1.058 * i;
      for (const k of sides) stripe(a, 0.235, end + 0.748 + k * 0.102, 0.976, 0.017, cedar);
      disk(a - 0.475, 0.237, end + 0.748, 0.039, brass, 8);
      disk(a + 0.475, 0.237, end + 0.748, 0.039, brass, 8);
    }
    const a = exit + 1.185 * s;
    slab(a, -0.152, end + 1.103, 0.335, 0.713, 1.044, walnut, 0.062);
    slab(a, 0.218, end + 1.103, 0.387, 0.083, 1.094, amber, 0.042);
    turn(
      a,
      0.259,
      end + 0.678,
      [
        [0, 0.136],
        [0.048, 0.124, teal],
        [0.085, 0.074, gold],
        [0.121, 0.036, brass],
      ],
      10,
    );
  }
  finish("Cutaway and thresholds");

  // Curved leaf blades. Each side has its own crease, shading from a cool
  // root through spring green to a yellow, curling tip.
  function leaf(x, y, z, angle, lift, reach, w, c) {
    const p = (t, s) => {
      const r = reach * t,
        k = s * w * sin(PI * t) ** 0.66;
      return [
        x + cos(angle) * r - k * sin(angle),
        y + lift * t + 0.31 * reach * sin(PI * t) - 0.42 * abs(k),
        z + sin(angle) * r + k * cos(angle),
      ];
    };
    for (const s of sides)
      for (let i = 0; i < 3; i++) {
        const a = i / 3,
          b = (i + 1) / 3;
        const path = [p(a, 0), p(b, 0)],
          shades = [tint(c, 0.57 + 0.26 * i), tint(c, 0.83 + 0.26 * i)];
        if (i < 2) {
          path.push(p(b, s));
          shades.push(tint(c, 0.57 + 0.24 * i));
        }
        if (i > 0) {
          path.push(p(a, s));
          shades.push(tint(c, 0.34 + 0.24 * i));
        }
        if (s > 0) {
          path.reverse();
          shades.reverse();
        }
        face(path, shades);
      }
  }
  function plant(x, y, z, r, flowers = false) {
    const pot = pick([poppy, 0xc5653c, teal, 0xe69b42]);
    turn(
      x,
      y,
      z,
      [
        [0, 0.6 * r],
        [0.16 * r, 0.73 * r, walnut],
        [1.06 * r, 0.96 * r, pot],
        [1.08 * r, 1.08 * r, ivory],
        [1.29 * r, 1.1 * r, pot],
        [1.34 * r, 0.96 * r, straw],
        [1.34 * r, 0.85 * r, plum],
      ],
      10,
    );
    const h = y + 1.32 * r;
    for (let i = 0; i < 14; i++) {
      const t = i / 14,
        a = 2.4 * i;
      leaf(
        x,
        h,
        z,
        a,
        (0.1 + 2.23 * t) * r,
        (1.91 - t + 0.33 * random()) * r,
        (0.35 + 0.22 * random()) * r,
        pick(t < 0.45 ? [0x278751, 0x488b45, 0x429e49] : [0x86c840, 0x56b238, 0xb1d934]),
      );
    }
    if (flowers)
      for (let i = 0; i < 4; i++) {
        const a = 2.4 * i,
          u = x + cos(a) * r,
          v = z + sin(a) * r,
          k = h + (1.39 + random() * 0.94) * r;
        rod([x, h, z], [u, k, v], 0.049 * r, teal);
        front(
          u,
          k,
          v,
          () => {
            for (let j = 0; j < 5; j++)
              disk(
                0.283 * r * cos((j * tau) / 5),
                0,
                0.283 * r * sin((j * tau) / 5),
                r * 0.246,
                i % 2 ? 0xff6951 : paper,
                7,
              );
            disk(0, 0.012, 0, 0.181 * r, gold, 8);
          },
          0.77,
        );
      }
  }
  function books(x, y, z, w, h) {
    let i = 0;
    while (i < w - 0.081) {
      const d = min(w - i, 0.077 + random() * 0.087),
        t = h * (0.65 + 0.34 * random());
      const c = pick(covers),
        a = x + i + d * 0.5,
        b = z + random() * 0.026;
      slab(a, y + t / 2, b, d - 0.007, t, 0.26, c);
      stripe(a, y + t + 0.003, b - 0.015, d * 0.72, 0.205, ivory);
      front(a, y, b + 0.134, () => {
        stripe(0, 0, -0.21 * t, d * 0.92, 0.026, gold);
        stripe(0, 0, -0.71 * t, d * 0.76, random() < 0.5 ? 0.025 : 0.082, ivory);
      });
      i += d;
    }
  }
  function lamp(x, y, z, s = 1) {
    const rows = [
      [0, 0.196],
      [0.057, 0.191, brass],
      [0.1, 0.122, gold],
      [0.276, 0.085, pine],
      [0.349, 0.164, brass],
      [0.46, 0.189, 0xffbc43],
      [0.705, 0.176, tint(0xfff8b0, 1.82)],
      [0.749, 0.109, 0xffed84],
      [0.768, 0.277, gold],
      [0.849, 0.275, teal],
      [0.971, 0.122, jade],
      [1.019, 0.06, brass],
      [1.083, 0.038, gold],
    ];
    turn(
      x,
      y,
      z,
      rows.map(([a, b, c]) => [a * s, b * s, c]),
      12,
    );
  }
  // Recessed shelves, plants and sconce posts stay outside the playable
  // perimeter. Step the sides down towards the open face of the classroom.
  for (const s of sides) {
    at(cx + s * 6.35, 0, 0, (-s * PI) / 2, () => {
      for (let j = 0; j < 5; j++) {
        const x = s * (1.604 + j * 1.98),
          h = 1.054 - 0.139 * j;
        slab(x, h * 0.48, -0.18, 1.989, h * 1.08, 0.278, pine);
        slab(x, 0.089, 0.104, 1.98, 0.173, 0.472, walnut);
        for (const k of sides) slab(x + 0.94 * k, h / 2, 0.101, 0.108, h, 0.461, teal);
        slab(x, h - 0.048, 0.077, 1.99, 0.073, 0.517, brass);
        slab(x, h + 0.033, 0.071, 1.99, 0.122, 0.547, cedar, 0.049);
        slab(x, h + 0.093, 0.069, 1.88, 0.027, 0.402, amber, 0.049);
        if (j % 2 === 0) {
          books(x - 0.862, 0.171, 0.091, 1.136, (h - 0.23) * 0.97);
          const mid = 0.17 + (h - 0.24) * 0.5;
          slab(x + 0.578, mid, 0.104, 0.529, h - 0.255, 0.344, cedar, 0.033);
          slab(x + 0.578, mid, 0.286, 0.195, 0.067, 0.021, brass);
        } else {
          for (const k of sides) {
            slab(x + 0.435 * k, h * 0.56, 0.134, 0.841, h - 0.28, 0.321, teal, 0.027);
            slab(x + 0.435 * k, h * 0.56, 0.303, 0.286, 0.127, 0.023, brass);
            slab(x + 0.435 * k, h * 0.56, 0.321, 0.207, 0.073, 0.018, ivory);
          }
        }
        if (j === 1 || j === 4) lamp(x - 0.65 * s, h + 0.107, 0.005, 0.73);
        if (j === 0 || j === 2 || j === 4) plant(x + 0.298 * s, h + 0.106, -0.035, 0.205, j !== 0);
      }
    });
    finish(s < 0 ? "West reading shelves" : "East reading shelves");
  }

  // North wall. Two deep casements flank the slate, just as they do on
  // tiles 211/212. The cloth narrows into brass ties before flaring again.
  slab(cx, 1.88, 0.444, 13.17, 3.96, 0.472, 0xffcd86, 0.067);
  slab(cx, 0.544, 0.813, 12.21, 1.14, 0.38, teal);
  for (const [y, w, h, d, c] of [
    [0.12, 12.54, 0.24, 0.831, walnut],
    [1.079, 12.33, 0.098, 0.755, amber],
    [3.592, 12.61, 0.119, 0.73, cedar],
    [3.736, 12.88, 0.213, 0.795, pine],
    [3.863, 13.08, 0.08, 0.834, gold],
    [3.976, 13.22, 0.166, 0.846, teal],
  ])
    slab(cx, y, 0.534, w, h, d, c, 0.039);
  // The cut edge is visible from the window bays. Rebated copper capping
  // catches the light, with the seam straps positioned over the uprights.
  slab(cx, 4.067, 0.533, 13.15, 0.028, 0.68, pine, 0.023);
  slab(cx, 4.079, 0.533, 13.09, 0.035, 0.526, 0x297975, 0.032);
  for (const x of [-0.84, -0.486, 2.407, 3.534, 7.466, 8.593, 11.486, 11.84]) {
    slab(x, 4.088, 0.533, 0.098, 0.066, 0.744, brass, 0.018);
    for (const z of [0.269, 0.794]) disk(x, 4.124, z, 0.029, straw, 9);
  }
  for (const x of [-0.486, 2.407, 8.593, 11.486]) {
    slab(x, 1.912, 0.805, 0.242, 3.804, 0.511, walnut, 0.035);
    slab(x, 1.976, 1.061, 0.122, 3.003, 0.035, amber);
    for (const y of [0.414, 3.367, 3.507])
      slab(x, y, 0.875, 0.34, 0.111, 0.566, y === 3.367 ? gold : cedar, 0.036);
  }
  finish("Plaster and carved beams");

  // Trailing vines over the end brackets. Each heart-shaped leaf folds
  // around a raised vein that turns towards the casement.
  function vine(x, z, n) {
    const phase = random() * tau;
    const stem = (i) => [x + 0.062 * sin(phase + i * 0.779), 4.12 - i * 0.108, z + 0.035 * sin(0.863 * i)];
    rod([x, 4.099, 0.668], stem(0), 0.012, teal, 0.012, 5);
    for (let i = 0; i < n; i++) {
      const [a, h, b] = stem(i),
        s = i % 2 ? 1 : -1;
      rod([a, h, b], stem(i + 1), 0.011, teal, 0.011, 5);
      const r = (0.198 + 0.068 * random()) * (1 - (0.53 * i) / n);
      const c = pick([0x93c13c, 0x5aae46, 0x439a40, 0x2a8b5c]);
      const p = (u, v, d) => [a + s * u * r, h + v * r, b + d * r];
      const start = p(0, 0, 0.02),
        end = p(0.81, -1.06, 0.62),
        fold = p(0.43, -0.356, 0.598);
      const l = [fold, end, p(0.97, -0.154, 0.235), p(0.598, 0.117, 0.187), start];
      const m = [fold, start, p(-0.134, -0.436, 0.232), p(0.112, -0.846, 0.426), end];
      const tints = [mint, tint(c, 1.13), c, c, teal];
      if (s < 0) {
        for (const a of [l, m, tints]) a.splice(1, 4, ...a.slice(1).reverse());
      }
      face(l, tints);
      face(m, tint(c, 0.76));
    }
  }
  for (const s of sides) {
    const x = cx + s * 6.022;
    for (let j = 0; j < 3; j++) {
      const a = x + s * (j - 1) * 0.33;
      for (let i = 0; i < 7; i++)
        leaf(
          a,
          4.103,
          0.633,
          i * 2.4,
          0.103 + random() * 0.202,
          0.34 + random() * 0.16,
          0.118,
          pick([0x449541, 0x8dc947, 0x499e67]),
        );
    }
    vine(x + 0.27 * s, 1.056, 11);
    vine(x - 0.096 * s, 1.146, 7);
    vine(x - 0.379 * s, 1.15, 4);
  }
  finish("Trailing window ivy");

  function curtain(x, s) {
    const cut = [
      [1.18, 0.38, 0.12],
      [1.29, 0.374, 0.085],
      [1.88, 0.152, 0],
      [1.99, 0.155, 0],
      [2.55, 0.41, 0.074],
      [3.37, 0.532, 0.17],
      [3.548, 0.503, 0.153],
    ];
    const sample = (i, j) => {
      const [y, w, inset] = cut[i],
        t = j / 14;
      return [
        x - s * (w * (t - 0.5) + inset),
        y + (i === 0 ? 0.051 * cos(t * 6 * PI) : 0),
        1.095 + 0.055 * sin(t * 6 * PI) + 0.067 * sin(t * PI),
      ];
    };
    for (let i = 1; i < cut.length; i++)
      for (let j = 0; j < 14; j++) {
        const q = [sample(i - 1, j), sample(i - 1, j + 1), sample(i, j + 1), sample(i, j)];
        const c = i === 3 || i === 1 ? gold : i === 6 ? brick : 0xe95431;
        const a = tint(c, 0.86 + 0.25 * sin((6 * PI * j) / 14)),
          b = tint(c, 0.86 + 0.25 * sin((6 * PI * (j + 1)) / 14));
        face(s > 0 ? q.reverse() : q, [a, b, b, a]);
      }
    rod([x, 1.943, 1.16], [x - s * 0.087, 1.719, 1.241], 0.021, brass);
    turn(
      x - s * 0.087,
      1.57,
      1.241,
      [
        [0, 0.068],
        [0.115, 0.024, gold],
        [0.15, 0.034, straw],
      ],
      8,
    );
  }
  function windowBay(x) {
    front(x, 2.13, 0.708, () => {
      const fan = (w, h) => [
        [w, 0.993],
        [-w, 0.993],
        ...range(25, (i) => [-w * cos((PI * i) / 24), -0.635 - h * sin((PI * i) / 24)]),
      ];
      for (const [w, k, h, c] of [
        [1.256, 0.006, 0.808, walnut],
        [1.197, 0.023, 0.763, amber],
        [1.137, 0.044, 0.684, ivory],
        [1.061, 0.065, 0.614, tint(0xaffbff, 1.84)],
      ])
        polygon(fan(w, h), k, c);
      stripe(0, 0.071, 0.541, 2.12, 0.907, 0x74caba);
      for (let i = 0; i < 18; i++) {
        const a = -0.917 + random() * 1.834,
          b = 0.087 + random() * 0.548;
        disk(
          a,
          0.077 + i * 0.002,
          b,
          0.127 + random() * 0.2,
          pick([0xb6dd68, 0xeef3a5, 0x82c35c, 0x9adb8c]),
          10,
        );
      }
      for (let i = 0; i < 23; i++) {
        const a = -0.97 + random() * 1.94,
          b = 0.668 + random() * 0.227;
        disk(a, 0.118 + i * 0.002, b, 0.093 + random() * 0.192, pick([0x349264, 0x539e42, 0x79c845]), 9);
      }
      for (const t of [-0.58, -0.08, 0.34]) {
        polygon(
          [
            [t, -0.596],
            [t + 0.132, -0.596],
            [t - 0.307, 0.017],
            [t - 0.46, 0.017],
          ],
          0.166,
          tint(0xe6fffc, 2),
        );
      }
      for (const y of [-0.63, 0.085, 0.936]) slab(0, 0.181, y, 2.149, 0.079, 0.056, ivory);
      for (const a of [-0.356, 0.356]) slab(a, 0.192, 0.155, 0.049, 0.079, 1.568, ivory);
      for (let i = 1; i < 6; i++) {
        const a = (PI * i) / 6;
        stroke(
          [
            [0, -0.63],
            [1.06 * cos(a), -0.63 - 0.625 * sin(a)],
          ],
          0.181,
          0.042,
          ivory,
        );
      }
      disk(0, 0.187, -0.633, 0.152, gold);
      disk(0, 0.189, -0.633, 0.107, ivory);
    });
    slab(x, 0.082, 1.063, 2.741, 0.164, 0.708, walnut, 0.037);
    slab(x, 0.529, 0.858, 2.677, 0.865, 0.511, pine);
    for (const k of [-1, 0, 1]) slab(x, 0.552 + 0.449 * k, 1.087, 2.754, 0.081, 0.609, cedar, 0.025);
    for (const s of sides) {
      slab(x + s * 1.298, 0.565, 1.128, 0.135, 0.93, 0.524, amber, 0.025);
      curtain(x + 1.075 * s, s);
    }
    books(x - 1.213, 0.595, 1.214, 1.637, 0.349);
    books(x - 0.475, 0.161, 1.218, 1.656, 0.364);
    for (const s of sides) {
      slab(x + s * 0.85, 0.331 + s * 0.22 + 0.22, 1.21, 0.719, 0.295, 0.349, teal, 0.029);
      slab(x + s * 0.85, 0.551 + s * 0.22, 1.406, 0.242, 0.098, 0.026, brass);
      slab(x + s * 0.85, 0.551 + s * 0.22, 1.423, 0.154, 0.047, 0.015, ivory);
    }
    slab(x, 1.081, 1.079, 2.784, 0.117, 0.768, amber, 0.062);
    slab(x, 1.128, 1.159, 2.744, 0.041, 0.592, straw, 0.046);
    const s = x > cx ? -1 : 1;
    plant(x - s * 0.72, 1.148, 1.026, 0.209, true);
    plant(x - s * 0.293, 1.148, 1.204, 0.129);
    books(x + s * 0.631 - 0.222, 1.148, 1.183, 0.459, 0.373);
    for (const a of sides) {
      bead(x + a * 1.277, 3.51, 1.11, 0.084, gold);
      rod([x + a * 1.27, 3.51, 1.11], [x, 3.51, 1.11], 0.037, brass);
    }
    finish(x < cx ? "West sun window" : "East sun window");
  }
  windowBay(1);
  windowBay(10);

  // Field studies pinned either side of the board: a fruiting branch and
  // an island survey, marked with a route from coast to foothills.
  for (const s of sides) {
    const x = cx + s * 2.52;
    front(
      x,
      2.166,
      0.752,
      () => {
        slab(0, 0, 0, 0.687, 0.12, 1.349, walnut, 0.054);
        slab(0, 0.072, 0, 0.61, 0.053, 1.268, amber, 0.037);
        at(0, 0.103, 0, -s * 0.04, () => {
          stripe(0, 0, 0, 0.524, 1.111, ivory);
          stripe(0, 0.003, -0.39, 0.357, 0.041, brick);
          stripe(0, 0.003, 0.414, 0.298, 0.018, cedar);
          if (s < 0) {
            stroke(
              [
                [-0.158, 0.29],
                [0.038, 0.045],
                [0.093, -0.227],
              ],
              0.006,
              0.022,
              teal,
            );
            for (const [a, b, r] of [
              [-0.06, 0.16, 0.077],
              [0.091, 0.095, 0.091],
              [-0.086, -0.03, 0.087],
            ]) {
              disk(a, 0.009, b, r, brick, 11);
              disk(a + 0.01, 0.012, b - 0.016, 0.79 * r, poppy, 11);
              disk(a + 0.02, 0.015, b - 0.037, 0.2 * r, ivory, 7);
            }
            for (const k of sides)
              polygon(
                [
                  [0.056, -0.094],
                  [0.023 + k * 0.166, -0.145],
                  [0.02 + k * 0.194, -0.296],
                  [0.07, -0.231],
                ],
                0.011,
                teal,
              );
          } else {
            stripe(0, 0.006, 0.023, 0.435, 0.663, 0x54bac3);
            polygon(
              [
                [-0.216, -0.308],
                [0.158, -0.308],
                [0.167, -0.194],
                [0.01, -0.153],
                [0.059, 0.02],
                [-0.123, 0.064],
                [-0.061, 0.271],
                [-0.216, 0.319],
              ],
              0.009,
              0xa8cf5c,
            );
            stroke(
              [
                [-0.158, 0.251],
                [-0.168, -0.022],
                [-0.047, -0.064],
                [-0.071, -0.18],
                [0.087, -0.235],
              ],
              0.012,
              0.029,
              ivory,
            );
            for (const [a, b] of [
              [-0.158, 0.25],
              [-0.049, -0.064],
              [0.087, -0.235],
            ])
              disk(a, 0.015, b, 0.044, poppy, 8);
          }
          bead(0, 0.019, -0.489, 0.045, teal);
        });
      },
      0.11,
    );
  }
  finish("Berry study and field map");

  // Long slate on a deep panelled cabinet. The backwards rake presents the
  // writing to the elevated field camera. All four sign tiles reach its rail.
  slab(cx, 0.456, 1.669, 3.928, 0.896, 1.418, walnut, 0.075);
  for (let i = 0; i < 4; i++) {
    const x = cx + (i - 1.5) * 0.957;
    slab(x, 0.435, 2.375, 0.903, 0.573, 0.084, cedar, 0.043);
    slab(x, 0.441, 2.42, 0.799, 0.477, 0.032, amber, 0.026);
    slab(x, 0.442, 2.439, 0.717, 0.391, 0.019, cedar);
    bead(x, 0.583, 2.447, 0.041, gold);
  }
  slab(cx, 0.098, 2.362, 3.945, 0.15, 0.184, brass, 0.046);
  slab(cx, 0.871, 1.885, 3.994, 0.146, 1.146, amber, 0.049);
  const chalk = 0xfff6d1;
  const topics = [
    ["PSN", 0xffa0f3],
    ["PAR", 0xffe463],
    ["SLP", 0xa0efff],
    ["BRN", 0xff8c53],
    ["FRZ", 0x8bebff],
  ];
  const glyphs = {
    P: ["0A005061645505"],
    S: ["600005656A0A"],
    N: ["0A006A60"],
    A: ["0A031050636A", "0666"],
    R: ["0A005061645505", "256A"],
    L: ["000A6A"],
    B: ["0A005061645505", "5566695A0A"],
    F: ["60000A", "0555"],
    Z: ["00600A6A"],
  };
  function label(word, x, z, k, c) {
    for (let i = 0; i < word.length; i++)
      for (const path of glyphs[word[i]]) {
        const pts = range(path.length / 2, (j) => [
          x + k * (9 * (i - 1) + parseInt(path[j * 2], 16) - 3),
          z + k * (parseInt(path[j * 2 + 1], 16) - 5),
        ]);
        stroke(pts, 0.113, k * 1.57, c);
      }
  }
  front(
    cx,
    2.029,
    1.464,
    () => {
      slab(0, -0.102, 0, 3.981, 0.216, 2.474, walnut, 0.088);
      slab(0, 0.013, 0, 3.913, 0.089, 2.408, amber, 0.053);
      slab(0, 0.052, 0, 3.807, 0.061, 2.288, brass, 0.038);
      slab(0, 0.079, 0, 3.734, 0.025, 2.206, pine, 0.025);
      const slate = (i, j) => [(i * 3.66) / 30 - 1.83, 0.095, (j * 2.112) / 18 - 1.056];
      for (let i = 0; i <= 30; i++)
        for (let j = 0; j <= 18; j++) {
          const p = slate(i, j),
            wash = sin(p[0] * 2 + p[2] * 5) * 0.041 + 0.089 * random();
          const k = vertex(p, up, tint(0x196056, 1.09 + wash - 0.095 * p[0] ** 2 - 0.22 * p[2] ** 2));
          if (i && j) indices.push(k - 20, k - 19, k, k, k - 1, k - 20);
        }
      // The five illustrations follow the cartridge menu order.
      topics.forEach(([abbr, c], i) => {
        at(0.713 * (i - 2), 0, -0.256, 0, () => {
          if (i === 0) {
            for (const [a, b, r] of [
              [-0.043, 0.029, 0.169],
              [0.113, -0.184, 0.09],
              [-0.119, -0.262, 0.051],
            ]) {
              disk(a, 0.104, b, r, c);
              disk(a - 0.031, 0.108, b - 0.031, r * 0.23, chalk, 9);
            }
            disk(-0.108, 0.11, 0.022, 0.024, grape);
            disk(0.013, 0.11, 0.022, 0.024, grape);
            stroke(
              [
                [-0.101, 0.232],
                [0.065, 0.232],
              ],
              0.106,
              0.027,
              c,
            );
          } else if (i === 1) {
            polygon(
              [
                [0.035, -0.313],
                [-0.194, 0.051],
                [-0.027, 0.051],
                [-0.114, 0.303],
                [0.207, -0.067],
                [0.025, -0.067],
                [0.167, -0.313],
              ],
              0.104,
              c,
            );
          } else if (i === 2) {
            const moon = range(23, (j) => [
              0.228 * cos(0.36 + (4.54 * j) / 22),
              0.228 * sin(0.36 + (4.54 * j) / 22),
            ]);
            const hollow = range(12, (j) => [
              0.156 + 0.182 * cos(3.64 - (2.31 * j) / 11),
              -0.09 + 0.182 * sin(3.64 - (2.31 * j) / 11),
            ]);
            polygon([...moon, ...hollow], 0.104, c);
            stroke(
              [
                [0.079, -0.164],
                [0.201, -0.164],
                [0.079, -0.029],
                [0.204, -0.029],
              ],
              0.106,
              0.029,
              chalk,
            );
            disk(0.019, 0.104, -0.264, 0.026, chalk, 7);
          } else if (i === 3) {
            polygon(
              [
                [-0.042, -0.326],
                [0.094, -0.193],
                [0.119, -0.036],
                [0.186, -0.129],
                [0.213, 0.064],
                [0.164, 0.192],
                [0.037, 0.262],
                [-0.129, 0.221],
                [-0.211, 0.096],
                [-0.182, -0.098],
                [-0.092, -0.007],
              ],
              0.104,
              c,
            );
            polygon(
              [
                [0.02, -0.068],
                [0.102, 0.105],
                [0.062, 0.201],
                [-0.049, 0.206],
                [-0.11, 0.118],
              ],
              0.108,
              straw,
            );
          } else {
            for (let j = 0; j < 6; j++)
              at(0, 0, 0, (j * PI) / 3, () => {
                stroke(
                  [
                    [0, 0],
                    [0, -0.271],
                  ],
                  0.104,
                  0.038,
                  c,
                );
                stroke(
                  [
                    [-0.075, -0.21],
                    [0, -0.146],
                    [0.075, -0.21],
                  ],
                  0.104,
                  0.031,
                  c,
                );
              });
            disk(0, 0.107, 0, 0.059, chalk, 8);
          }
          label(abbr, 0, 0.543, 0.021, chalk);
          stroke(
            [
              [-0.236, 0.772],
              [0.074, 0.765],
              [0.242, 0.742],
            ],
            0.108,
            0.023,
            c,
          );
          for (let j = 0; j < 3; j++)
            stripe((j - 1) * 0.146, 0.108, 0.901, 0.065 + random() * 0.07, 0.023, 0xa6c3ab);
        });
      });
      ring(0, 0.106, -0.823, 0.118, 0.023, chalk, 18);
      stripe(0, 0.106, -0.823, 0.21, 0.021, chalk);
      disk(0, 0.11, -0.823, 0.042, chalk);
      for (const s of sides) {
        stroke(
          [
            [s * 0.198, -0.823],
            [s * 1.53, -0.839],
          ],
          0.106,
          0.019,
          0xbadcaf,
        );
        for (let j = 0; j < 2; j++) disk(s * (1.624 + j * 0.091), 0.106, -0.838, 0.032, j ? chalk : gold, 7);
        for (const v of sides) disk(1.907 * s, 0.068, 1.151 * v, 0.036, straw, 8);
      }
    },
    0.411,
  );
  slab(cx, 0.992, 2.238, 3.952, 0.089, 0.431, walnut, 0.031);
  slab(cx, 1.017, 2.433, 3.951, 0.079, 0.054, gold, 0.023);
  for (let i = 0; i < 5; i++)
    at(4.032 + i * 0.19, 1.062, 2.244, 0.3 * random(), () => {
      rod([-0.068, 0, 0], [0.068, 0, 0], 0.026, topics[i][1]);
    });
  at(6.996, 1.041, 2.231, -0.126, () => {
    slab(0, 0.026, 0, 0.38, 0.052, 0.154, ink, 0.027);
    slab(0, 0.084, 0, 0.361, 0.072, 0.147, poppy, 0.036);
  });
  finish("Status board and chalk tray");

  // Echo the belfry outside. The clock sits forward of the hanging flags.
  for (const s of sides) {
    const rope = (t) => [cx + s * (0.32 + 2.669 * t), 3.827 - 0.284 * sin(PI * t), 1.207];
    for (let i = 0; i < 16; i++) rod(rope(i / 16), rope((i + 1) / 16), 0.016, brass, 0.016, 5);
    for (let i = 0; i < 6; i++) {
      const [x, y, z] = rope((i + 0.5) / 6);
      front(
        x,
        y,
        z,
        () => {
          const c = [poppy, gold, jade, denim, brick, gold][i];
          polygon(
            [
              [-0.171, -0.026],
              [0.171, -0.026],
              [0, 0.324],
            ],
            0,
            c,
          );
          stripe(0, 0.007, 0.022, 0.28, 0.024, ivory);
        },
        0.08,
      );
    }
    slab(cx + s * 2.517, 2.94, 1, 0.445, 0.115, 0.69, cedar, 0.051);
    lamp(cx + s * 2.517, 3, 1.105, 0.813);
  }
  front(
    cx,
    3.669,
    1.248,
    () => {
      turn(
        0,
        0,
        0,
        [
          [-0.293, 0.419],
          [-0.055, 0.471, walnut],
          [0.023, 0.428, brass],
          [0.054, 0.406, gold],
          [0.058, 0.353, teal],
          [0.071, 0.326, ivory],
        ],
        32,
      );
      for (let i = 0; i < 12; i++)
        at(0, 0, 0, (i * PI) / 6, () => stripe(0, 0.075, -0.277, i % 3 ? 0.017 : 0.036, 0.052, walnut));
      stroke(
        [
          [0.172, -0.12],
          [0, 0],
          [-0.125, -0.083],
        ],
        0.08,
        0.036,
        ink,
      );
      disk(0, 0.085, 0, 0.048, poppy);
    },
    0.33,
  );
  finish("School clock, pennants and lanterns");

  // Classroom stationery. The little bindings have a contrasting spine,
  // a block of pages and a title plate on the front cover.
  function book(x, y, z, angle, w, d, c) {
    at(x, y, z, angle, () => {
      slab(0, 0.012, 0, w, 0.024, d, c, 0.013);
      slab(0.004, 0.045, 0, w - 0.026, 0.046, d - 0.029, ivory);
      slab(0, 0.078, 0, w, 0.02, d, c, 0.012);
      slab(-w * 0.451, 0.048, 0, w * 0.101, 0.089, d, tint(c, 0.7), 0.012);
      stripe(0.019, 0.091, -d * 0.174, w * 0.496, d * 0.23, straw);
      stripe(0.019, 0.094, -d * 0.174, w * 0.363, 0.018, walnut);
      stripe(-w * 0.317, 0.092, 0, 0.012, d * 0.93, gold);
    });
  }
  function pencil(x, y, z, a, c) {
    at(x, y, z, a, () => {
      rod([-0.139, 0, 0], [0.121, 0, 0], 0.018, c, 0.018, 6);
      rod([0.121, 0, 0], [0.17, 0, 0], 0.018, ivory, 0.006, 6);
      rod([0.17, 0, 0], [0.185, 0, 0], 0.007, ink, 0.002, 6);
      rod([-0.164, 0, 0], [-0.136, 0, 0], 0.02, brass);
      rod([-0.159, 0, 0], [-0.192, 0, 0], 0.018, 0xe6796f);
    });
  }
  function pencilCup(x, z, c) {
    turn(
      x,
      0,
      z,
      [
        [0, 0.074],
        [0.04, 0.081, brass],
        [0.195, 0.094, c],
        [0.216, 0.099, gold],
        [0.219, 0.081, plum],
      ],
      10,
    );
    for (let i = 0; i < 5; i++) {
      const a = i * 2.4,
        k = 0.31 + random() * 0.132;
      const tip = [x + 0.101 * cos(a), k, z + 0.101 * sin(a)];
      rod(
        [x + 0.043 * cos(a), 0.196, z + 0.043 * sin(a)],
        tip,
        0.016,
        [poppy, denim, gold, jade, grape][i],
        0.016,
        6,
      );
      rod(tip, [x + 0.109 * cos(a), k + 0.045, z + 0.109 * sin(a)], 0.016, ivory, 0.003, 6);
    }
  }
  function openNotebook() {
    slab(0, 0.015, 0, 0.723, 0.031, 0.48, brick, 0.026);
    for (const s of sides) {
      // Cambered pages sink towards the sewn centre and curl up along the edge.
      const page = (x, z, dy = 0) => [s * x, 0.051 + 0.035 * sin(PI * (0.04 + 2.82 * x)) + dy, z];
      for (let i = 0; i < 10; i++) {
        const a = 0.034 * i,
          b = a + 0.034;
        const pts = [page(a, 0.218), page(b, 0.218), page(b, -0.218), page(a, -0.218)];
        face(s === 1 ? pts : pts.reverse(), tint(paper, 0.82 + 0.185 * sin((PI * (i + 0.5)) / 10)));
        const ends = [[a * s, 0.031, 0.218], [b * s, 0.031, 0.218], page(b, 0.218), page(a, 0.218)];
        face(s === 1 ? ends : ends.reverse(), ivory);
      }
      const edge = [
        page(0.34, 0.218),
        page(0.34, -0.218),
        [0.34 * s, 0.031, -0.218],
        [0.34 * s, 0.031, 0.218],
      ];
      face(s === 1 ? edge.reverse() : edge, ivory);
      const rule = (z, d, w, c) => {
        for (let j = 0; j < 5; j++) {
          const a = 0.049 + (d * j) / 5,
            b = a + d / 5;
          const p = [page(a, z + w, 0.005), page(b, z + w, 0.005), page(b, z, 0.005), page(a, z, 0.005)];
          face(s === 1 ? p : p.reverse(), c);
        }
      };
      rule(-0.163, 0.204, 0.026, brick);
      for (let j = 0; j < (s < 0 ? 5 : 1); j++)
        rule(-0.087 + 0.051 * j, 0.176 + random() * 0.085, 0.013, denim);
    }
    // Six team slots drawn on the right-hand page.
    for (let i = 0; i < 6; i++) {
      const x = 0.083 + (i % 3) * 0.092,
        z = 0.012 + floor(i / 3) * 0.094;
      const y = 0.058 + 0.035 * sin(PI * (0.04 + 2.82 * x));
      disk(x, y, z, 0.036, poppy, 10);
      stripe(x, y + 0.003, z, 0.068, 0.013, ink);
      disk(x, y + 0.005, z, 0.012, ivory, 7);
    }
    stripe(0, 0.068, 0.044, 0.021, 0.472, poppy);
    pencil(0.371, 0.033, 0.038, 1.32, amber);
  }

  // The trading pair have left a coil of cable and two different handhelds
  // on the desk between them and the front of the room.
  function handhelds() {
    const cord = [
      [-0.19, 0.041, -0.055],
      [-0.248, 0.032, -0.21],
      [-0.083, 0.027, -0.261],
      [0.013, 0.022, -0.18],
      [0.114, 0.025, -0.241],
      [0.239, 0.034, -0.182],
      [0.194, 0.041, -0.051],
    ];
    for (let i = 1; i < cord.length; i++) rod(cord[i - 1], cord[i], 0.014, ink, 0.014, 5);
    for (const s of sides)
      at(0.205 * s, 0, 0.055, s * 0.185, () => {
        slab(0, 0.041, 0, 0.258, 0.079, 0.325, s < 0 ? grape : denim, 0.039);
        slab(0, 0.084, -0.049, 0.216, 0.018, 0.176, ink, 0.032);
        stripe(0, 0.096, -0.051, 0.157, 0.114, 0x94cd86);
        stripe(0.009, 0.099, -0.083, 0.098, 0.014, teal);
        stripe(-0.066, 0.086, 0.095, 0.074, 0.022, ink);
        stripe(-0.066, 0.086, 0.095, 0.022, 0.074, ink);
        for (const k of sides) disk(0.066 + 0.024 * k, 0.086, 0.096 - 0.014 * k, 0.02, poppy, 7);
      });
  }
  function satchel(x, c) {
    at(x, 0.153, 0.188, 0, () => {
      slab(0, 0.166, 0, 0.308, 0.299, 0.157, c, 0.067);
      slab(0, 0.146, 0.082, 0.255, 0.179, 0.076, tint(c, 0.7), 0.042);
      slab(0, 0.232, 0.091, 0.289, 0.112, 0.088, c, 0.042);
      for (const s of sides) {
        slab(0.091 * s, 0.207, 0.137, 0.039, 0.122, 0.021, walnut, 0.01);
        slab(0.091 * s, 0.172, 0.15, 0.049, 0.038, 0.016, gold, 0.008);
        rod([0.072 * s, 0.272, 0], [0.048 * s, 0.385, -0.081], 0.023, walnut);
      }
    });
  }
  function chair(turned) {
    at(turned ? 0.031 : 0, 0, turned ? 0.192 : 0.238, turned ? 0.423 : 0, () => {
      for (const s of sides) {
        for (const t of sides) {
          const x = s * 0.168,
            z = t * 0.136;
          rod([x, 0, z], [x * 0.85, 0.304, z * 0.84], 0.023, pine, 0.026);
          rod([x, 0.001, z], [x, 0.04, z], 0.029, ink);
        }
        rod([s * 0.151, 0.248, 0.111], [s * 0.189, 0.582, 0.193], 0.021, teal);
        rod([s * 0.151, 0.199, -0.104], [s * 0.151, 0.199, 0.127], 0.018, brass);
      }
      slab(0, 0.315, 0, 0.456, 0.063, 0.341, cedar, 0.066);
      slab(0, 0.348, 0, 0.426, 0.018, 0.319, amber, 0.058);
      // Bowed plywood back rest with a steam-bent top rail.
      for (let i = 0; i < 7; i++) {
        const p = (t, h, d) => [0.466 * (t - 0.5), h, 0.153 + 0.07 * sin(PI * t) + 0.147 * (h - 0.549) + d];
        const a = i / 7,
          b = a + 1 / 7;
        face([p(a, 0.462, 0), p(b, 0.462, 0), p(b, 0.601, 0), p(a, 0.601, 0)], [cedar, cedar, amber, amber]);
        face([p(a, 0.601, 0), p(b, 0.601, 0), p(b, 0.601, -0.043), p(a, 0.601, -0.043)], straw);
        face([p(b, 0.462, -0.043), p(a, 0.462, -0.043), p(a, 0.601, -0.043), p(b, 0.601, -0.043)], cedar);
        if (i === 0 || i === 6) {
          const t = i === 0 ? a : b;
          const cap = [p(t, 0.462, 0), p(t, 0.601, 0), p(t, 0.601, -0.043), p(t, 0.462, -0.043)];
          face(i === 0 ? cap : cap.reverse(), cedar);
        }
      }
      for (const s of sides) front(s * 0.172, 0.527, 0.185, () => disk(0, 0, 0, 0.017, brass, 7));
    });
  }
  // A low counting frame lying flat, with three sums left on the wires.
  function countingFrame() {
    slab(0, 0.013, 0, 0.724, 0.036, 0.486, walnut, 0.042);
    slab(0, 0.036, 0, 0.688, 0.016, 0.449, pine, 0.018);
    for (const s of sides) {
      slab(s * 0.326, 0.067, 0, 0.065, 0.092, 0.456, brick, 0.021);
      slab(0, 0.053, s * 0.209, 0.599, 0.058, 0.046, cedar, 0.016);
      for (const t of sides) disk(s * 0.326, 0.116, t * 0.182, 0.016, gold, 8);
    }
    for (const [i, count] of [2, 3, 5].entries()) {
      const z = (i - 1) * 0.124;
      rod([-0.312, 0.099, z], [0.312, 0.099, z], 0.009, straw, 0.009, 6);
      for (let j = 0; j < 5; j++) {
        const x = -0.247 + j * 0.086 + (j < count ? 0 : 0.15);
        const c = j < count ? [poppy, gold, jade][i] : ivory;
        at(
          x,
          0.099,
          z,
          PI / 2,
          () => {
            turn(
              0,
              0,
              0,
              [
                [-0.039, 0.031],
                [-0.021, 0.052, tint(c, 0.78)],
                [0.019, 0.052, c],
                [0.039, 0.031, tint(c, 1.19)],
              ],
              6,
            );
            face(
              range(6, (k) => [0.031 * cos((k * PI) / 3), -0.039, 0.031 * sin((k * PI) / 3)]),
              tint(c, 0.72),
            );
          },
          PI / 2,
        );
      }
    }
  }
  const deskTop = 0.683;
  function desk({ x, z, tile }) {
    at(x, 0, z, 0, () => {
      chair(tile === 0x20e);
      for (const s of sides) {
        for (const t of sides) {
          const a = s * 0.361,
            b = -0.127 + t * 0.233;
          rod([a, 0, b], [a * 0.91, 0.575, b - t * 0.015], 0.033, pine, 0.038);
          rod([a, 0.003, b], [a, 0.071, b], 0.041, ink);
          rod([a, 0.062, b], [a, 0.093, b], 0.038, brass);
        }
        rod([s * 0.35, 0.212, -0.351], [s * 0.35, 0.212, 0.11], 0.025, teal);
      }
      slab(0, 0.505, -0.136, 0.788, 0.172, 0.466, teal, 0.034);
      slab(0, 0.511, 0.104, 0.673, 0.096, 0.02, ink);
      slab(0, 0.466, 0.123, 0.747, 0.045, 0.056, brass, 0.018);
      slab(0, 0.591, -0.124, 0.919, 0.068, 0.626, walnut, 0.071);
      slab(0, 0.641, -0.124, 0.957, 0.084, 0.661, 0xe3903d, 0.078);
      for (let i = 0; i < 6; i++) {
        const a = -0.369 + i * 0.093;
        const honey = pick([0xefa24a, 0xf2a850, 0xf4ab55]);
        const y = deskTop + 0.003,
          b = 0.0435;
        face(
          [
            [-0.411, y, a + b],
            [0.411, y, a + b],
            [0.411, y, a - b],
            [-0.411, y, a - b],
          ],
          [tint(honey, 0.92), tint(honey, 1.04), honey, tint(honey, 0.94)],
          up,
        );
        const k = 0.214 * cos(i * 3.9 + x * 6 + z);
        face(
          [
            [k - 0.127, y + 0.002, a],
            [k, y + 0.002, a + 0.009],
            [k + 0.154, y + 0.002, a - 0.003],
          ],
          [honey, tint(honey, 0.75), honey],
          up,
        );
      }
      for (const s of sides)
        for (const k of sides) disk(0.423 * s, deskTop + 0.004, -0.123 + k * 0.242, 0.017, brass, 7);
      if ((x === 1 && z === 7) || (x === 10 && z === 9)) satchel(-0.236, x === 1 ? brick : denim);
      at(0, deskTop + 0.005, -0.124, 0, () => {
        if (tile === 0x20d) at(-0.024, 0, 0, -0.045, openNotebook);
        else if (x === 8 && z === 5) handhelds();
        else if (x === 1 && z === 7) {
          // A folded worksheet beside a packed bag.
          at(0.028, 0.009, 0.026, 0.79, () => {
            for (const s of sides) {
              const tip = [0, 0.024, -0.263],
                ridge = [0.034 * s, 0.102, 0.163];
              const wing = [tip, ridge, [0.192 * s, 0.014, 0.207]];
              const keel = [tip, [0, 0, 0.15], ridge];
              face(s > 0 ? wing : wing.reverse(), [paper, ivory, 0xb0e1dd]);
              face(s > 0 ? keel : keel.reverse(), 0xadd5cb);
            }
          });
        } else if (x === 10 && z === 7) {
          // A confused swirl copied from the lesson on temporary effects.
          at(-0.105, 0.006, 0, -0.207, () => {
            stripe(0, 0, 0, 0.421, 0.444, paper);
            stroke(
              range(21, (i) => [cos(0.52 * i) * 0.006 * i, sin(0.52 * i) * 0.006 * i - 0.04]),
              0.004,
              0.018,
              grape,
            );
            stripe(0, 0.004, 0.127, 0.293, 0.017, denim);
          });
          pencil(0.235, 0.021, 0.032, 1.126, poppy);
        } else if (x === 3 && z === 7) {
          book(-0.148, 0, 0.022, -0.142, 0.298, 0.372, teal);
          turn(
            0.192,
            0,
            -0.021,
            [
              [0, 0.062],
              [0.04, 0.078, grape],
              [0.15, 0.084, 0xad77c6],
              [0.174, 0.055, 0xe0c4ef],
              [0.203, 0.047, ink],
              [0.242, 0.057, poppy],
            ],
            10,
          );
          turn(
            0.29,
            0,
            0.113,
            [
              [0, 0.053],
              [0.141, 0.061, 0x69bb9c],
              [0.176, 0.047, ivory],
            ],
            9,
          );
        } else if (x === 8 && z === 7) {
          at(0.047, 0, -0.019, -0.18, () => {
            slab(0, 0.048, 0, 0.513, 0.088, 0.192, denim, 0.05);
            slab(0, 0.097, 0, 0.467, 0.053, 0.168, jade, 0.041);
            stripe(0, 0.126, 0, 0.196, 0.064, ivory);
          });
          pencil(-0.034, 0.022, 0.197, 0.083, brick);
        } else if ((x === 1 && z === 5) || (x === 8 && z === 9)) {
          pencilCup(-0.299, -0.145, x === 1 ? denim : poppy);
          book(0.117, 0, 0.054, 0.173, 0.326, 0.395, x === 1 ? brick : teal);
        } else if (x === 1 && z === 9) {
          for (let i = 0; i < 3; i++)
            pencil(-0.083 + i * 0.077, 0.021, 0.134 - 0.121 * i, 0.27 - i * 0.152, [jade, poppy, denim][i]);
        } else if (x === 10 && z === 5) {
          book(0.143, 0, -0.021, 0.12, 0.373, 0.413, denim);
          book(0.116, 0.089, 0.016, -0.093, 0.331, 0.352, amber);
        } else if (x === 10 && z === 9) {
          at(0.005, 0, 0.05, -0.066, countingFrame);
        } else if (x === 3 && z === 9) {
          at(-0.078, 0.004, 0.017, 0.19, () => {
            stripe(0, 0, 0, 0.405, 0.391, ivory);
            // A measured triangle and the little box marking the right angle.
            stroke(
              [
                [-0.128, -0.134],
                [-0.128, 0.078],
                [0.128, 0.078],
                [-0.128, -0.134],
              ],
              0.005,
              0.014,
              denim,
            );
            stroke(
              [
                [-0.084, 0.078],
                [-0.084, 0.034],
                [-0.128, 0.034],
              ],
              0.008,
              0.012,
              poppy,
            );
            stripe(-0.024, 0.005, 0.136, 0.212, 0.014, brick);
          });
          pencil(0.171, 0.024, 0.022, 0.981, teal);
        }
      });
    });
  }
  for (const x of [...new Set(desks.map((d) => d.x))]) {
    desks.filter((d) => d.x === x).forEach(desk);
    finish("Student desks, column " + x);
  }

  // Teacher's desk on 224/225. The demonstration piece sits in a velvet
  // tray beside the roll book. A ribbed green reading lamp lights the end.
  function claw() {
    turn(
      0,
      0,
      0,
      [
        [0, 0.228],
        [0.047, 0.242, walnut],
        [0.061, 0.242, brass],
        [0.076, 0.23, gold],
        [0.076, 0.21, straw],
        [0.064, 0.202, plum],
        [0.087, 0.163, grape],
      ],
      24,
    );
    // Two brass saddles hold the curved specimen above the velvet.
    for (const [x, z, h] of [
      [0.071, -0.085, 0.117],
      [-0.102, 0.078, 0.129],
    ]) {
      rod([x, 0.068, z], [x, h, z], 0.024, brass, 0.019);
      rod([x - 0.041, h - 0.017, z], [x + 0.041, h - 0.017, z], 0.012, gold);
    }
    const curve = [
      [0.087, 0.117, -0.091, 0.082],
      [0.03, 0.139, -0.06, 0.072],
      [-0.054, 0.151, -0.021, 0.056],
      [-0.105, 0.138, 0.053, 0.033],
      [-0.097, 0.124, 0.136, 0.007],
    ];
    for (let i = 1; i < curve.length; i++) {
      const [x, y, z, r] = curve[i - 1],
        [a, b, d, t] = curve[i];
      rod([x, y, z], [a, b, d], r, ivory, t, 9);
    }
    rod([0.056, 0.128, -0.078], [0.113, 0.113, -0.112], 0.087, brass, 0.091, 9);
    bead(0.085, 0.203, -0.084, 0.038, poppy);
  }
  at(cx, 0, 4, 0, () => {
    for (const s of sides) {
      for (const t of sides)
        turn(
          s * 0.79,
          0,
          t * 0.276,
          [
            [0, 0.096],
            [0.063, 0.109, brass],
            [0.135, 0.084, walnut],
            [0.243, 0.116, cedar],
            [0.686, 0.111, walnut],
          ],
          8,
        );
      slab(s * 0.607, 0.408, 0, 0.497, 0.546, 0.68, walnut, 0.051);
      for (let i = 0; i < 2; i++) {
        const h = 0.285 + 0.252 * i;
        slab(s * 0.607, h, 0.352, 0.426, 0.211, 0.041, cedar, 0.025);
        slab(s * 0.607, h, 0.385, 0.153, 0.037, 0.041, gold, 0.013);
      }
    }
    slab(0, 0.439, 0.218, 0.832, 0.47, 0.115, teal, 0.041);
    front(0, 0.439, 0.283, () => {
      ring(0, 0, 0, 0.19, 0.024, gold, 24);
      disk(0, 0.006, 0, 0.141, ivory);
      stripe(0, 0.009, 0, 0.286, 0.029, teal);
      disk(0, 0.012, 0, 0.058, teal);
      disk(0, 0.015, 0, 0.035, ivory);
    });
    slab(0, 0.696, 0, 1.876, 0.081, 0.798, walnut, 0.073);
    slab(0, 0.746, 0, 1.913, 0.064, 0.846, brass, 0.068);
    slab(0, 0.802, 0, 1.973, 0.099, 0.891, 0xf5b45e, 0.086);
    // Quarter-sawn maple, with continuous grain across the leather blotter.
    for (let j = 0; j < 9; j++) {
      const z = (j - 4) * 0.089;
      const corner = (i, s) => [0.151 * i, 0.855, z + s * 0.0445];
      const maple = (i, s) => {
        const t = j + s * 0.5;
        return tint(0xf5b364, 0.95 + 0.055 * sin(t * 4 + 0.5 * cos(i)) + 0.03 * cos(i * 0.8 + t * 3));
      };
      for (let i = -6; i < 6; i++)
        face(
          [corner(i, 1), corner(i + 1, 1), corner(i + 1, -1), corner(i, -1)],
          [maple(i, 1), maple(i + 1, 1), maple(i + 1, -1), maple(i, -1)],
          up,
        );
    }
    at(0, 0.856, 0, 0, () => {
      slab(-0.102, 0.008, 0.006, 1.104, 0.014, 0.639, brass, 0.057);
      slab(-0.102, 0.021, 0.006, 1.064, 0.014, 0.601, pine, 0.042);
      for (const s of sides) {
        stripe(-0.102, 0.031, 0.006 + s * 0.265, 0.977, 0.009, gold);
        stripe(-0.102 + s * 0.493, 0.031, 0.006, 0.009, 0.539, gold);
      }
      at(0.124, 0.029, 0, 0, claw);
      book(-0.389, 0.029, -0.032, -0.04, 0.354, 0.436, brick);
      pencil(-0.344, 0.047, 0.235, -0.09, gold);
      pencilCup(-0.766, -0.156, jade);
      const a = -0.792,
        b = 0.155;
      bead(a, 0.114, b, 0.108, poppy, 1.1);
      rod([a, 0.209, b], [a + 0.03, 0.27, b], 0.014, walnut);
      leaf(a, 0.238, b, 2.79, 0.033, 0.107, 0.05, mint);
      turn(
        0.679,
        0,
        0.05,
        [
          [0, 0.18],
          [0.045, 0.176, brass],
          [0.076, 0.131, gold],
          [0.134, 0.047, pine],
          [0.168, 0.031, brass],
          [0.423, 0.029, gold],
          [0.459, 0.061, brass],
        ],
        14,
      );
      for (const s of sides) rod([0.679, 0.406, 0.05], [0.679 + s * 0.187, 0.511, 0.017], 0.018, brass);
      for (let j = 0; j < 8; j++) {
        const a = ((j - 4) * PI) / 8,
          b = a + PI / 8;
        const glass = (s, t) => [
          0.679 + s * (0.22 - 0.027 * cos(t)),
          0.49 + 0.133 * cos(t),
          0.014 + 0.135 * sin(t),
        ];
        const c = j === 7 ? tint(0xffee89, 1.95) : [pine, teal, jade, mint, 0x5ac387, 0x2a9569, teal][j];
        // Let the curved glass pick up a streak of window light.
        const sheen = (s, t) =>
          color(c)
            .clone()
            .lerp(color(0xcaffde), 0.53 * exp(-48 * (s + 0.52) ** 2 - 3 * t * t));
        for (const [l, r] of [
          [-1, -0.52],
          [-0.52, -0.34],
          [-0.34, 1],
        ]) {
          face(
            [glass(l, a), glass(l, b), glass(r, b), glass(r, a)],
            [sheen(l, a), sheen(l, b), sheen(r, b), sheen(r, a)],
          );
        }
        for (const s of sides) {
          const endCap = [[0.679 + s * 0.22, 0.49, 0.014], glass(s, a), glass(s, b)];
          face(s === 1 ? endCap : endCap.reverse(), brass, [s, 0, 0]);
        }
      }
      for (const s of sides) bead(0.679 + s * 0.217, 0.496, 0.01, 0.037, gold);
    });
  });
  // Paint the warm spill into the joinery and the display itself. The
  // emerald shade stays cool above its open lower lip.
  for (let i = 0; i < vertices.length; i += 3) {
    const x = vertices[i] - cx,
      y = vertices[i + 1],
      z = vertices[i + 2] - 4;
    if (y > 1.31) continue;
    const glow = exp(-3.7 * ((x - 0.51) ** 2 + z * z) - 6 * (y - 0.94) ** 2);
    const wash = 0.83 + 0.15 * exp(-2 * ((x + 0.46) ** 2 + z * z));
    pigments[i] *= wash + 0.86 * glow;
    pigments[i + 1] *= wash + 0.57 * glow;
    pigments[i + 2] *= wash + 0.21 * glow;
  }
  finish("Roll book, reading lamp and Quick Claw");
}
