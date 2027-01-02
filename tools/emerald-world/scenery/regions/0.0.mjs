// Petalburg City. The two item balls are flag-controlled objects, never scenery.
export const name = "Petalburg City";
export const actors = { 1: 4, 2: 3, 3: 3, 4: 8, 5: 2, 8: 3, 9: 2 };

// Water, beach and banks are drawn by shoreline.mjs.
export const shore = { kind: "lake" };

export default function petalburg({ T, root, map, random, tree, path, sign, flower, boulder }, coast) {
  const { sin, cos, PI, hypot } = Math;
  const range = (a, b) => a + random() * (b - a);
  const pick = (a) => a[Math.floor(random() * a.length)];
  const cream = 0xffedbd,
    oak = 0x995038,
    cedar = 0x663c39,
    ink = 0x283952;
  const brass = 0xffba49,
    teal = 0x237b79,
    glass = 0x65c4d1,
    coral = 0xef5146;
  const tint = (c, light) => new T.Color(c).multiplyScalar(light);

  // Local batches keep the compiler's spatial splitting cheap. The color ramp
  // gives the bases cool bounce and the exposed upper edges a sunlit lip.
  const material = new T.MeshStandardMaterial({ vertexColors: true });
  let positions = [],
    normals = [],
    colors = [],
    indices = [];
  function finish(name) {
    const g = new T.BufferGeometry();
    for (const [key, data] of Object.entries({ position: positions, normal: normals, color: colors }))
      g.setAttribute(key, new T.Float32BufferAttribute(data, 3));
    g.setIndex(indices);
    const mesh = new T.Mesh(g, material);
    mesh.name = name;
    root.add(mesh);
    positions = [];
    normals = [];
    colors = [];
    indices = [];
  }
  const cube = new T.BoxGeometry();
  // Three's polyhedron is unindexed. Share the twelve radial normals across
  // its twenty faces before stamping the foliage, stones and buds.
  const oval = new T.BufferGeometry();
  const vertices = [],
    lookup = new Map(),
    triangles = [];
  const points = new T.IcosahedronGeometry(1, 0).attributes.position;
  for (let i = 0; i < points.count; i++) {
    const a = new T.Vector3().fromBufferAttribute(points, i).toArray();
    const key = a.join();
    if (!lookup.has(key)) {
      lookup.set(key, vertices.length / 3);
      vertices.push(...a);
    }
    triangles.push(lookup.get(key));
  }
  for (const key of ["position", "normal"]) oval.setAttribute(key, new T.Float32BufferAttribute(vertices, 3));
  oval.setIndex(triangles);
  const disc = new T.CylinderGeometry(1, 1, 1, 20);
  const v = new T.Vector3(),
    n = new T.Vector3(),
    q = new T.Quaternion();
  function part(g, color, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) {
    const base = positions.length / 3,
      c = new T.Color(color);
    const { position, normal } = g.attributes;
    q.setFromEuler(new T.Euler(rx, ry, rz));
    for (let i = 0; i < position.count; ++i) {
      v.fromBufferAttribute(position, i);
      const light = 0.89 + 0.18 * v.y;
      v.set(v.x * w, v.y * h, v.z * d).applyQuaternion(q);
      n.fromBufferAttribute(normal, i);
      n.set(n.x / w, n.y / h, n.z / d)
        .normalize()
        .applyQuaternion(q);
      positions.push(x + v.x, y + v.y, z + v.z);
      normals.push(n.x, n.y, n.z);
      colors.push(c.r * light, c.g * light, c.b * (0.3 + 0.7 * light));
      if (!g.index) indices.push(base + i);
    }
    if (g.index) for (const i of g.index.array) indices.push(base + i);
  }
  const beam = (...args) => part(cube, ...args);
  const bud = (...args) => part(oval, ...args);
  const coin = (c, x, y, z, r, d) => part(disc, c, x, y, z, r, d, r, PI / 2);
  function face(c, ...points) {
    const base = positions.length / 3;
    new T.Triangle(...points.slice(0, 3).map((p) => new T.Vector3(...p))).getNormal(n);
    if (n.lengthSq() < 0.5) return;
    for (const [x, y, z, shade = 1] of points) {
      positions.push(x, y, z);
      normals.push(n.x, n.y, n.z);
      colors.push(...tint(c, shade).toArray());
    }
    indices.push(base, base + 1, base + 2);
    if (points.length === 4) indices.push(base, base + 2, base + 3);
  }

  // Octagonal courses with a small bevel on the exposed shoulder.
  function course(c, x, y, z, w, h, d, r = 0.14) {
    const bevel = Math.min(0.055, h * 0.3, r * 0.55);
    function ring(a, b, Y, R, shade) {
      return [
        [-a + R, b],
        [a - R, b],
        [a, b - R],
        [a, -b + R],
        [a - R, -b],
        [-a + R, -b],
        [-a, -b + R],
        [-a, b - R],
      ].map(([u, t]) => [x + u, Y, z + t, shade]);
    }
    const foot = ring(w / 2, d / 2, y, r, 0.72),
      rim = ring(w / 2, d / 2, y + h - bevel, r, 1);
    const cap = ring(w / 2 - bevel, d / 2 - bevel, y + h, r - bevel * 0.5, 1.08);
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8;
      face(c, foot[i], foot[j], rim[j], rim[i]);
      face(c, rim[i], rim[j], cap[j], cap[i]);
      face(c, cap[i], cap[j], [x, y + h, z]);
    }
  }

  // Separate porcelain frames, inset sky reflections and projecting sills.
  function windowBay(x, z, w, y = 1.18, h = 1.04) {
    beam(cedar, x, y, z, w + 0.16, h + 0.19, 0.13);
    beam(cream, x, y, z + 0.06, w + 0.08, h + 0.1, 0.085);
    beam(0x34728a, x, y, z + 0.11, w, h, 0.045);
    beam(glass, x, y - h * 0.095, z + 0.137, w - 0.04, h * 0.77, 0.022);
    for (const u of [-0.24, 0.24])
      beam(0xade8dd, x + u * w, y + 0.06, z + 0.153, w * 0.095, h * 0.46, 0.016, 0, 0, -0.37);
    beam(cream, x, y, z + 0.17, 0.056, h, 0.054);
    beam(cream, x, y + h * 0.21, z + 0.17, w, 0.052, 0.06);
    beam(oak, x, y - h * 0.5 - 0.08, z + 0.1, w + 0.27, 0.108, 0.29);
  }
  // Keep the same centre lines for the brush and the wear along their edges.
  const lanes = [];
  function lane(nodes, radius) {
    path(nodes, radius);
    for (let i = 1; i < nodes.length; i++) {
      const [x, z] = nodes[i - 1],
        a = nodes[i][0] - x,
        b = nodes[i][1] - z;
      lanes.push({ x, z, a, b, radius, length: hypot(a, b) });
    }
  }
  const clamp = (t) => Math.max(0, Math.min(1, t));
  function margin(x, z) {
    let d = 10;
    for (const l of lanes) {
      const u = x - l.x,
        v = z - l.z,
        t = clamp((u * l.a + v * l.b) / (l.length * l.length));
      d = Math.min(d, hypot(u - t * l.a, v - t * l.b) - l.radius);
    }
    return d;
  }

  // Only pigment on the existing dry floor. Let the lake finish its banks
  // first. Feather to the shared meadow at the route mouths.
  const trim = coast.trim;
  coast.trim = (batch) => {
    trim(batch);
    if (batch.material !== 1 || batch.tex) return;
    const p = batch.points;
    for (let i = 0; i < p.length; i += 12) {
      const x = p[i],
        z = p[i + 2];
      const fade = clamp(Math.min(x, z, map.width - 1 - x, map.height - 1 - z) * 0.53);
      if (!fade || p[i + 1] !== 0) continue;
      const ripple = sin(4 * x + 2 * z) * cos(5 * z - x) + 0.52 * cos(9 * x - 7 * z);
      const d = margin(x, z) + 0.09 * ripple;
      const verge = clamp(0.62 + 2.7 * d),
        wear = clamp(1.05 + 1.55 * d);
      const pool = sin(1.44 * x + 0.68 * z + 0.35 * ripple) * cos(0.78 * x - 1.1 * z);
      const shade = clamp(0.46 + 0.52 * pool + 0.12 * ripple);
      const edge = wear * (1 - verge);
      // Cool turf in the hollows, honey-coloured dust in the tread,
      // and a broken band of russet loam between the two.
      const c = new T.Color().fromArray(p, i + 6);
      const light = 1 - 0.27 * edge - 0.08 * wear + 0.07 * ripple - 0.19 * shade;
      c.r *= 1 + fade * (light * (1 - 0.26 * verge) - 1);
      c.g *= 1 + fade * (light * (1 - 0.13 * edge) - 1);
      c.b *= 1 + fade * (light * (1 + 0.36 * verge + 0.22 * shade) - 1);
      c.toArray(p, i + 6);
    }
  };

  // Private dice: paving, wall courses and planting must never advance
  // the meadow, actor or tree streams.
  let seed = 74183;
  const dice = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const between = (a, b) => a + (b - a) * dice();
  const sample = (a) => a[Math.floor(dice() * a.length)];
  const sand = [0xd4a275, 0xe3bb89, 0xf0cd98, 0xc5946c, 0xecc18d];

  // Split sandstone. A chipped outline, a dark buried skirt and a shallow
  // crown with a pale leading edge. Share rim vertices on the little stones.
  function stone(x, z, w, d, h, c, turn = 0) {
    const first = positions.length / 3,
      a = cos(turn),
      b = sin(turn);
    const pigment = new T.Color(c);
    function vertex(u, y, v, light) {
      positions.push(x + u * a - v * b, y, z + u * b + v * a);
      normals.push(0, 1, 0);
      colors.push(pigment.r * light, pigment.g * light, pigment.b * (0.14 + 0.86 * light));
    }
    const flag = w > 0.32,
      count = flag ? 8 : 6;
    vertex(w * 0.08, h, d * 0.05, 1.08);
    for (let i = 0; i < count; i++) {
      const t = ((i + 0.5) * 2 * PI) / count,
        r = between(0.81, 1.1);
      const corner = () => between(0.48, 0.84),
        edge = () => between(0.91, 1);
      const across = i % 4 === 1 || i % 4 === 2;
      const u = w * 0.5 * (flag ? Math.sign(cos(t)) * (across ? corner() : edge()) : r * cos(t));
      const v = -d * 0.5 * (flag ? Math.sign(sin(t)) * (across ? edge() : corner()) : r * sin(t));
      vertex(u * 0.91, h * between(0.64, 0.92), v * 0.9, 0.93 + 0.21 * cos(t) + between(-0.08, 0.08));
      vertex(u, -0.003, v, 0.42);
      const j = first + 1 + i * 2,
        k = first + 1 + ((i + 1) % count) * 2;
      indices.push(first, j, k, j, j + 1, k, k, j + 1, k + 1);
    }
  }

  function doorstep(x, z, reach) {
    stone(x, z + 0.64, 1.46, 0.39, 0.067, sample(sand), between(-0.03, 0.03));
    const split = between(-0.18, 0.19);
    for (const s of [-1, 1]) {
      stone(
        x + 0.5 * split + s * 0.34,
        z + 0.99,
        0.65 - s * split,
        0.34,
        0.043,
        sample(sand),
        between(-0.07, 0.07),
      );
      if (reach)
        stone(
          x + s * 0.36 + between(-0.14, 0.14),
          z + 1.34,
          between(0.32, 0.58),
          0.29,
          0.031,
          sample(sand),
          between(-0.2, 0.2),
        );
    }
    for (let i = 0; i < 6; i++) {
      const w = between(0.045, 0.16);
      stone(
        x + between(-0.72, 0.72),
        z + (reach ? 1.61 : 1.26) + between(-0.09, 0.19),
        w,
        w * 0.73,
        0.022,
        sample(sand),
        dice(),
      );
    }
  }

  // Damp, mismatched stones tuck beneath the timber uprights. Leave the
  // original plinth showing through as mortar and keep the doorway clear.
  function footing(x, z, width, door) {
    for (const side of [-1, 1]) {
      const end = width / 2 + side * (x - door) - 0.16;
      for (let t = 0.87; t < end - 0.15;) {
        const w = Math.min(end - t, between(0.34, 0.76)),
          u = door + side * (t + w * 0.5);
        const h = between(0.17, 0.3);
        course(
          sample([0x98745e, 0xb18b70, 0x846956, 0x977e68]),
          u,
          -0.018,
          z + 0.08,
          w - 0.016,
          h,
          0.19,
          0.04,
        );
        if (dice() < 0.58) {
          bud(0x586b39, u, 0.045, z + 0.19, w * 0.52, 0.102, 0.14);
          bud(0x93a442, u + 0.06, 0.102, z + 0.22, w * 0.29, 0.068, 0.109);
        }
        t += w;
      }
    }
  }

  function entry(x, z, c, shop) {
    course(0xd1b595, x, 0.005, z + 0.14, 1.54, 0.09, 0.64, 0.11);
    beam(cedar, x, 1, z, 1.44, 2, 0.18);
    beam(ink, x, 0.98, z + 0.088, 1.2, 1.92, 0.085);
    for (const s of [-1, 1]) {
      beam(c, x + 0.68 * s, 1, z + 0.12, 0.13, 1.99, 0.2);
      beam(cream, x + 0.68 * s, 0.23, z + 0.13, 0.19, 0.31, 0.23);
      beam(shop ? 0x357991 : oak, x + 0.282 * s, 0.97, z + 0.14, 0.536, 1.77, 0.06);
      beam(
        shop ? glass : 0xc97742,
        x + 0.282 * s,
        shop ? 0.98 : 1.35,
        z + 0.18,
        0.43,
        shop ? 1.54 : 0.64,
        0.034,
      );
      beam(shop ? 0xbaede1 : glass, x + 0.282 * s, 1.4, z + 0.205, 0.365, 0.43, 0.024);
      beam(brass, x + 0.091 * s, 0.88, z + 0.222, 0.038, 0.25, 0.064);
      if (!shop) beam(cedar, x + 0.285 * s, 0.49, z + 0.185, 0.39, 0.51, 0.038);
    }
    beam(cream, x, 1.98, z + 0.13, 1.63, 0.12, 0.24);
  }
  // Rows of overlapping clay pans. Shorter rows toward the ridge form hips.
  function roof(x, z, w, d, y, rise, hip, c, hall = false) {
    const rows = Math.ceil(d * 1.34);
    const half = (t) => w / 2 - hip * t;
    const height = (t) => y + rise * (0.73 * t + 0.27 * t * t);
    for (const s of [-1, 1]) {
      for (let i = 0; i < rows; i++) {
        const a = i / rows,
          b = (i + 1) / rows;
        const count = Math.round(half(a) * 5.4);
        const point = (t, u, dy, shade) => [
          x + s * u * half(t),
          height(t) + dy,
          z + s * d * 0.5 * (1 - t),
          shade,
        ];
        for (let j = 0; j < count; j++) {
          const l = (j * 2) / count - 1,
            r = ((j + 1) * 2) / count - 1;
          const paint = tint(c, range(0.84, 1.13));
          face(
            paint,
            point(a, l, 0.064, 1.14),
            point(a, r, 0.064, 1.14),
            point(b, r, 0, 0.8),
            point(b, l, 0, 0.8),
          );
          face(
            paint,
            point(a, l, -0.018, 0.57),
            point(a, r, -0.018, 0.57),
            point(a, r, 0.064, 0.94),
            point(a, l, 0.064, 0.94),
          );
        }
        const edge = (t, k, h) => [x + s * half(t), height(t) + h, z - s * k * d * 0.5 * (1 - t)];
        if (i === rows - 1) face(c, edge(a, -1, 0.064), edge(a, 1, 0.064), edge(b, 0, 0));
        else face(c, edge(a, -1, 0.064), edge(a, 1, 0.064), edge(b, 1, 0), edge(b, -1, 0));
        face(c, edge(a, -1, -0.018), edge(a, 1, -0.018), edge(a, 1, 0.064), edge(a, -1, 0.064));
      }
      beam(cedar, x, y - 0.072, z + s * (d / 2 - 0.095), w, 0.17, 0.19);
      beam(cream, x, y - 0.113, z + (s * d) / 2, w, 0.054, 0.045);
      beam(cedar, x + s * (w / 2 - 0.07), y - 0.08, z, 0.15, 0.16, d);
    }
    // Rolled hip caps follow the pitch of the pan courses. Flare the
    // ends over the hall's corners and bind them with brass ferrules.
    if (hall || w > 4)
      for (const side of [-1, 1])
        for (const front of [-1, 1]) {
          const radius = hall ? 0.119 : 0.083;
          const run = hypot(hip, d / 2);
          function section(t, r) {
            const curl = hall ? 0.134 * Math.max(0, 1 - 5 * t) ** 2 : 0;
            return Array.from({ length: 8 }, (_, i) => {
              const a = (i * PI) / 4,
                u = r * cos(a);
              return [
                x + side * (half(t) + (u * d) / (2 * run)),
                height(t) + 0.069 + curl + r * sin(a),
                z + front * (d * 0.5 * (1 - t) - (u * hip) / run),
                0.86 + 0.22 * sin(a),
              ];
            });
          }
          const steps = hall ? [0, 0.045, 0.116, 0.22, 0.46, 0.72, 1] : [0, 0.09, 0.37, 0.68, 1];
          let prev = section(0, radius * 1.26);
          const panel = (color, ...ps) => face(color, ...(side === front ? ps : ps.reverse()));
          for (let j = 1; j < 7; j++) panel(hall ? brass : cedar, prev[0], prev[j], prev[j + 1]);
          for (const t of steps.slice(1)) {
            const next = section(t, radius * (t < 0.1 ? 1.19 : 1));
            const color = t < 0.1 && hall ? brass : tint(c, hall ? 1.46 : 0.74);
            for (let i = 0; i < 8; i++) {
              const k = (i + 1) % 8;
              panel(color, prev[i], next[i], next[k], prev[k]);
            }
            prev = next;
          }
          for (let j = 1; j < 7; j++) panel(c, prev[0], prev[j + 1], prev[j]);
        }
    beam(tint(c, 0.77), x, y + rise + 0.025, z, w - 2 * hip + 0.24, 0.145, 0.23);
    beam(tint(c, 1.16), x, y + rise + 0.11, z, w - 2 * hip + 0.27, 0.05, 0.135);
  }
  function planter(x, z, w) {
    course(cedar, x, 0, z, w - 0.15, 0.24, 0.31, 0.065);
    course(0xaf5236, x, 0.21, z, w, 0.27, 0.37, 0.08);
    course(0xeb9660, x, 0.44, z, w + 0.06, 0.09, 0.41, 0.07);
    for (let i = 0; i < 8; i++) {
      const u = x + (w * (i - 3.5)) / 9;
      const green = pick([0x468446, 0x6fa935, 0x95c744]),
        h = range(0.12, 0.22);
      bud(green, u, 0.53, z, 0.17, h, 0.19);
      // Folded, trailing leaves break the straight lip of the box.
      const a = sin(i * 2 + x),
        tip = [u + 0.12 * a, 0.43 + 0.12 * a, z + 0.28, 0.89];
      const stem = [u, 0.56, z + 0.07, 0.57],
        rib = [u + 0.05 * a, 0.62, z + 0.21, 1.32];
      face(green, rib, stem, [rib[0] - 0.088, 0.57, z + 0.19], tip);
      face(green, rib, tip, [rib[0] + 0.088, 0.57, z + 0.19], stem);
      if (i === 2 || i === 6) continue;
      const y = 0.564 + h * 0.89,
        Z = z + 0.081 + 0.036 * cos(i * 3);
      beam(green, u, (y + 0.52) / 2, Z, 0.033, y - 0.51, 0.033);
      for (let k = 0; k < 5; k++) {
        const angle = (k * 2 * PI) / 5 + i;
        bud(
          i % 3 ? 0xff7281 : cream,
          u + 0.062 * cos(angle),
          y + 0.043 * sin(angle),
          Z - 0.046 * sin(angle),
          0.063,
          0.049,
          0.053,
        );
      }
      bud(brass, u, y + 0.026, Z + 0.038, 0.052, 0.053, 0.05);
    }
  }
  // The lane behind each short lot is walkable. Pitch the rear elevations
  // down for head clearance in the field camera, keeping the storefront
  // vertical. Transform normals by the inverse transpose of the local slope.
  function lowerEaves(front, slope) {
    for (let i = 0; i < positions.length; i += 3) {
      const depth = front - positions[i + 2];
      if (depth <= 0) continue;
      const scale = 1 - slope * depth;
      n.fromArray(normals, i);
      n.y /= scale;
      n.z -= n.y * slope * positions[i + 1];
      n.normalize().toArray(normals, i);
      positions[i + 1] *= scale;
    }
  }
  function home(x, z, w, door, paint, shutter) {
    const shallow = door === 10;
    const depth = shallow ? 2.32 : 2.74,
      mid = z - depth / 2;
    course(0x88695d, x, 0, mid, w + 0.05, 0.39, depth + 0.12);
    course(0xffdda0, x, 0.34, mid, w, 1.91, depth);
    course(oak, x, 2.08, mid, w + 0.17, 0.21, depth + 0.16);
    for (const s of [-1, 1]) {
      beam(oak, x + s * (w / 2 - 0.16), 1.25, z, 0.145, 1.87, 0.13);
      for (let i = 0; i < 4; i++)
        beam(cedar, x + s * (w / 2 - 0.46), 2.1, z - 0.36 - i * depth * 0.22, 0.18, 0.29, 0.14, 0.22);
    }
    for (const u of [x - w / 2 + 0.91, x + w / 2 - 0.91]) {
      if (Math.abs(u - door) < 1.35) continue;
      windowBay(u, z, 1.03, 1.28);
      for (const s of [-1, 1]) {
        beam(shutter, u + s * 0.72, 1.28, z + 0.07, 0.23, 1.1, 0.075);
        for (let i = 0; i < 5; i++)
          beam(tint(shutter, 1.32), u + s * 0.72, 0.89 + i * 0.19, z + 0.12, 0.21, 0.052, 0.055);
      }
      planter(u, z + 0.26, 1.31);
    }
    entry(door, z, shutter, false);
    footing(x, z, w, door);
    doorstep(door, z, true);
    roof(x, mid, w + 0.54, depth + 0.73, 2.36, 1.12, 0.67, paint);
    roof(door, z + 0.25, 1.97, 1.04, 2.16, 0.48, 0.38, shutter);
    const chimney = x + (shallow || door >= x ? -1 : 1) * (w * 0.32);
    course(0xb36149, chimney, 2.73, mid - 0.42, 0.54, 1.01, 0.55, 0.05);
    course(0xf4be88, chimney, 3.61, mid - 0.42, 0.66, 0.18, 0.66, 0.08);
    beam(cedar, chimney, 3.79, mid - 0.42, 0.42, 0.024, 0.42);
    if (shallow) lowerEaves(z, 0.18);
    if (door === 20) lowerEaves(z, 0.09);
    finish("Garden cottage " + door);
  }
  home(7, 5, 4.77, 7, 0xd46139, teal);
  home(10.5, 19, 3.75, 10, 0x428999, 0xb04437);
  home(20.5, 24, 3.75, 20, 0xe48139, 0x4b8874);

  // Repeat the clinic's enamel heart on the small plaque beside the door.
  function heart(x, y, z, r) {
    const shape = new T.Shape();
    shape.moveTo(0, 0.42);
    shape.bezierCurveTo(-0.44, 1.14, -1.36, 0.52, -0.74, -0.21);
    shape.quadraticCurveTo(-0.49, -0.53, 0, -0.91);
    shape.quadraticCurveTo(0.49, -0.53, 0.74, -0.21);
    shape.bezierCurveTo(1.36, 0.52, 0.44, 1.14, 0, 0.42);
    const enamel = new T.ExtrudeGeometry(shape, {
      depth: 0.11,
      bevelSize: 0.046,
      bevelThickness: 0.054,
      bevelSegments: 2,
      curveSegments: 6,
    });
    part(enamel, coral, x, y, z, r, r, r);
    bud(cream, x - r * 0.55, y + r * 0.49, z + r * 0.166, r * 0.154, r * 0.068, r * 0.037, 0, 0, 0.47);
  }
  // The paired north-facing interactions share one wall-mounted shop plaque.
  function emblem(x, y, z, r, center) {
    coin(ink, x, y, z, r, 0.13);
    coin(cream, x, y, z + 0.072, r * 0.86, 0.065);
    if (center) {
      heart(x, y, z + 0.11, r * 0.7);
    } else {
      beam(teal, x, y - r * 0.15, z + 0.124, r * 1.05, r * 0.75, 0.055);
      for (const s of [-1, 1]) beam(teal, x + s * r * 0.3, y + r * 0.31, z + 0.13, 0.055, 0.19, 0.05);
      beam(teal, x, y + r * 0.53, z + 0.13, r * 0.66, 0.053, 0.05);
      beam(brass, x, y, z + 0.16, r * 0.93, 0.064, 0.04);
    }
  }
  function shop(door, z, center) {
    const x = door + 0.5,
      mid = z - 1.23;
    const c = center ? 0xe9473a : 0x2e91d4;
    course(ink, x, 0, mid, 3.92, 0.42, 2.54, 0.31);
    course(cream, x, 0.34, mid, 3.86, 1.85, 2.46, 0.3);
    course(c, x, 0.37, mid, 3.95, 0.16, 2.56, 0.32);
    course(ink, x, 2.08, mid, 4.14, 0.23, 2.78, 0.39);
    course(cream, x, 2.23, mid, 4.31, 0.19, 2.95, 0.41);
    for (let i = 0; i < 5; i++) {
      const t = i / 5,
        shrink = (center ? 0.95 : 1.31) * t * t;
      course(
        tint(c, 0.82 + 0.09 * i),
        x,
        2.39 + 0.145 * i,
        mid,
        4.28 - shrink,
        0.17,
        2.94 - shrink,
        0.48 - t * 0.18,
      );
    }
    if (center) {
      course(cream, x, 3.1, mid, 2.66, 0.13, 1.5, 0.49);
      course(0x65b7c8, x, 3.21, mid, 2.38, 0.12, 1.24, 0.48);
      for (const s of [-1, 1]) beam(cream, x + s * 0.46, 3.33, mid, 0.062, 0.04, 1.14);
    } else {
      for (let i = -1; i <= 1; i++) course(0x97deec, x + i * 0.82, 3.08, mid, 0.74, 0.13, 1.46, 0.14);
    }
    windowBay(x + 1, z, 1.12, 1.28, 1.2);
    windowBay(x - 1.36, z, 0.32, 1.25, 1.13);
    entry(door, z, c, true);
    footing(x, z, 3.86, door);
    doorstep(door, z, !center);
    beam(c, door, 2.11, z + 0.26, 1.77, 0.16, 0.73, 0.12);
    beam(cream, door, 2.05, z + 0.64, 1.82, 0.11, 0.08);
    emblem(x + 1, 1.35, z + 0.24, 0.39, center);
    if (center) {
      coin(ink, door, 2.62, z + 0.41, 0.56, 0.26);
      coin(brass, door, 2.62, z + 0.554, 0.51, 0.08);
      coin(cream, door, 2.62, z + 0.604, 0.444, 0.046);
      heart(door, 2.62, z + 0.634, 0.373);
    } else {
      for (let j = 0; j < 10; j++) {
        const u = x - 1.62 + j * 0.36;
        beam(j % 2 ? cream : c, u, 2.31, z + 0.31, 0.357, 0.15, 0.69, 0.31);
        bud(j % 2 ? cream : c, u, 2.18, z + 0.61, 0.205, 0.149, 0.09);
      }
    }
    lowerEaves(z, 0.18);
    finish(center ? "Clinic" : "Shop");
  }
  shop(20, 16, true);
  shop(25, 12, false);

  // Norman's hall. A double roof, brass ridge ends and a pair of hanging
  // standards frame the central bay. The western arcade stops short of row 8.
  function gym() {
    const x = 14.5,
      z = 7.43;
    course(0x77635a, x, 0, 5.52, 5.92, 0.47, 3.86, 0.23);
    course(0xffdaa0, x, 0.42, 5.52, 5.76, 2.14, 3.82, 0.18);
    course(cedar, x, 2.31, 5.52, 6, 0.29, 4);
    for (const u of [12.39, 13.54, 16.61]) windowBay(u, z, 0.85, 1.39, 1.38);
    for (const u of [11.79, 12.97, 14.17, 15.83, 17.21]) {
      beam(cedar, u, 1.36, z + 0.1, 0.187, 2.42, 0.29);
      for (const h of [0.44, 2.19]) beam(brass, u, h, z + 0.1, 0.24, 0.123, 0.34);
      beam(oak, u, 2.31, z + 0.13, 0.47, 0.21, 0.4);
    }
    roof(x, 5.52, 6.55, 4.6, 2.69, 1.28, 1.23, 0x267b77, true);
    course(cedar, x, 3.49, 5.49, 3.72, 0.88, 1.64);
    for (let i = -5; i <= 5; i++) beam(i % 2 ? brass : cream, x + i * 0.302, 4.08, 6.315, 0.21, 0.38, 0.06);
    roof(x, 5.49, 4.27, 2.19, 4.43, 0.56, 0.69, 0x35938b, true);
    for (const s of [-1, 1]) {
      bud(brass, x + s * 1.53, 5.13, 5.49, 0.147, 0.22, 0.147);
      const u = 15 + s * 1.05;
      beam(cedar, u, 2.45, 7.9, 0.52, 0.065, 0.15);
      beam(0xb23836, u, 1.76, 7.91, 0.425, 1.32, 0.058);
      beam(brass, u, 1.21, 7.95, 0.42, 0.064, 0.027);
      beam(cream, u, 1.84, 7.96, 0.21, 0.21, 0.033, 0, 0, PI / 4);
      beam(coral, u, 1.84, 7.99, 0.099, 0.099, 0.023, 0, 0, PI / 4);
    }
    course(0xc39169, 15, 0, 7.73, 1.95, 0.16, 1.19, 0.15);
    beam(cedar, 15, 1.22, 7.69, 1.67, 2.34, 0.61);
    entry(15, 8, 0xb3362c, false);
    roof(15, 7.99, 2.68, 1.28, 2.6, 0.8, 0.63, 0x317173);
    const plaque = positions.length;
    beam(brass, 15, 2.42, 8.42, 2.05, 0.69, 0.16);
    beam(ink, 15, 2.42, 8.51, 1.93, 0.58, 0.062);
    // Raised enamel letters, large enough to read in the field camera.
    function stroke(a, b, c, d) {
      beam(
        cream,
        15 + (a + c) / 2,
        2.42 + (b + d) / 2,
        8.566,
        hypot(c - a, d - b) + 0.046,
        0.078,
        0.056,
        0,
        0,
        Math.atan2(d - b, c - a),
      );
    }
    stroke(-0.39, 0.19, -0.78, 0.19);
    stroke(-0.78, 0.19, -0.78, -0.19);
    stroke(-0.78, -0.19, -0.39, -0.19);
    stroke(-0.39, -0.19, -0.39, 0);
    stroke(-0.39, 0, -0.55, 0);
    stroke(-0.23, 0.19, -0.03, 0);
    stroke(0.17, 0.19, -0.03, 0);
    stroke(-0.03, 0, -0.03, -0.19);
    stroke(0.35, -0.19, 0.35, 0.19);
    stroke(0.35, 0.19, 0.57, -0.04);
    stroke(0.57, -0.04, 0.79, 0.19);
    stroke(0.79, 0.19, 0.79, -0.19);
    // Cant the enamel plaque toward the elevated field camera.
    const turn = new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), -0.78);
    for (let i = plaque; i < positions.length; i += 3) {
      v.fromArray(positions, i);
      v.y -= 2.42;
      v.z -= 8.42;
      v.applyQuaternion(turn);
      v.y += 3.06;
      v.z += 8.47;
      v.toArray(positions, i);
      n.fromArray(normals, i).applyQuaternion(turn).toArray(normals, i);
    }
    // Set the paving into the sandy apron, opening the joints out
    // into individual worn flags as the court meets the dirt lane.
    for (const [u, v, w, d, c] of [
      [15, 8.73, 1.64, 0.48, 0xe1b88b],
      [14.48, 9.24, 0.78, 0.46, 0xd39c73],
      [15.33, 9.25, 0.84, 0.43, 0xf2ce98],
      [14.96, 9.72, 1.06, 0.39, 0xe7b682],
      [15.72, 9.73, 0.36, 0.32, 0xd6a078],
      [14.36, 10.08, 0.46, 0.29, 0xedbf86],
      [15.21, 10.19, 0.67, 0.31, 0xe4b783],
    ])
      stone(u, v, w, d, 0.054, c, between(-0.055, 0.055));
    footing(x, z, 5.92, 15);
    for (const [u, v, w] of [
      [15.72, 10.14, 0.24],
      [14.73, 10.45, 0.31],
      [14.33, 10.34, 0.13],
      [15.4, 10.52, 0.21],
    ])
      stone(u, v, w, w * 0.68, 0.026, sample(sand), between(-0.4, 0.4));
    finish("Petalburg Gym");
  }
  gym();

  // Preserve the two-tile walking routes and the wider apron for Wally.
  lane(
    [
      [-1, 12.49],
      [2.4, 12.45],
      [6.5, 12.6],
      [10, 12.4],
      [15.54, 12.51],
    ],
    1.02,
  );
  lane(
    [
      [7, 5.34],
      [6.54, 7.17],
      [6.43, 10.84],
      [6.6, 12.58],
    ],
    0.97,
  );
  lane(
    [
      [15, 8.26],
      [15, 10.84],
      [15.37, 12.6],
    ],
    1.29,
  );
  lane(
    [
      [15.55, 12.24],
      [15.44, 16.73],
      [15.64, 21.52],
      [15.5, 25.48],
      [20.33, 25.5],
      [20, 24.23],
    ],
    1,
  );
  lane(
    [
      [15.36, 17.6],
      [20, 17.45],
      [25.5, 17.58],
      [30.5, 17.48],
    ],
    1.01,
  );
  lane(
    [
      [25, 12.34],
      [25.61, 14.35],
      [25.5, 17.55],
    ],
    0.94,
  );
  lane(
    [
      [20, 16.25],
      [20, 17.47],
    ],
    0.68,
  );
  lane(
    [
      [10, 19.26],
      [10, 20.13],
    ],
    0.59,
  );
  for (const { x, z } of map.signs) if ([3, 0x131].includes(map.tile(x, z))) sign(x, z);

  const wet = (x, z) => {
    const id = map.tile(x, z);
    return id === 0xa1 || (id >= 0xb0 && id <= 0xc2) || id === 0x1fe || id === 0x1ff;
  };
  const sides = [
    [0, -1],
    [1, 0],
    [0, 1],
    [-1, 0],
  ];
  const shore = [],
    cells = [];
  for (let z = 0; z < map.height; z++)
    for (let x = 0; x < map.width; x++) {
      if (!wet(x, z)) continue;
      cells.push([x, z]);
      for (const [dx, dz] of sides)
        if (!wet(x + dx, z + dz)) shore.push([x + 0.5 * dx, z + 0.5 * dz, dx, dz]);
    }
  function lilies(x, z) {
    for (let j = 0; j < 4; j++) {
      const a = j * 2.4 + sin(x + z) * PI,
        r = (0.234 - j * 0.035) * (1 + 0.16 * sin(z * 3 + j));
      const X = x + (j ? 0.39 * cos(a) : 0),
        Z = z + (j ? 0.35 * sin(a) : 0);
      bud(0x237c78, X - 0.04, 0.071, Z + 0.04, r * 1.21, 0.012, r);
      for (let k = 0; k < 10; k++) {
        const p = (t) => [X + r * cos(t), 0.099, Z + r * 0.84 * sin(t)];
        face(
          tint(j % 2 ? 0x91c954 : 0x64af55, 0.92 + 0.16 * cos(a - k * 0.565)),
          [X, 0.082, Z, 0.71],
          p(a - (k + 1) * 0.565),
          p(a - k * 0.565),
        );
      }
    }
    for (let k = 0; k < 7; k++) {
      const a = (k * 2 * PI) / 7;
      bud(
        k % 2 ? 0xff9eaa : 0xffe3cf,
        x + 0.084 * cos(a),
        0.153,
        z + 0.084 * sin(a),
        0.117,
        0.045,
        0.047,
        0,
        -a,
        0.51,
      );
    }
    bud(brass, x, 0.175, z, 0.075, 0.071, 0.075);
  }
  for (const p of [
    [21, 4],
    [23.8, 7.76],
    [19.65, 7.1],
    [3.57, 15.06],
    [5.8, 19.83],
    [2.7, 21.12],
    [4.1, 25.8],
    [8.17, 23.77],
    [10.72, 26.35],
  ])
    lilies(...p);

  for (const [x, z, dx, dz] of shore) {
    if (random() > 0.32) continue;
    for (let k = 0; k < 9; k++) {
      const a = random() * PI * 2,
        h = range(0.21, 0.51);
      const [u, v] = coast.hug(x + cos(a) * 0.124, z + sin(a) * 0.124, 0.06 + 0.1 * random());
      bud(k % 2 ? 0x619836 : 0xa7c948, u, h * 0.5, v, 0.043, h * 0.64, 0.057, 0, -a, -0.42);
      if (!k) {
        beam(0x749243, u, 0.31, v, 0.028, 0.62, 0.028);
        bud(0x914f2d, u, 0.626, v, 0.06, 0.159, 0.06);
      }
    }
  }
  finish("Water lilies and rushes");

  // Split rail garden walls. Keep the gaps in the ROM fence runs, including
  // the walk behind the southeast cottage, clear of posts and flowerboxes.
  function fence(x, z, X, Z) {
    const length = hypot(X - x, Z - z),
      count = Math.ceil(length / 1.4);
    const yaw = Math.atan2(z - Z, X - x);
    for (const y of [0.28, 0.56]) beam(0xd48b49, (x + X) / 2, y, (z + Z) / 2, length, 0.117, 0.096, 0, yaw);
    for (let i = 0; i <= count; i++) {
      const a = x + ((X - x) * i) / count,
        b = z + ((Z - z) * i) / count;
      beam(oak, a, 0.37, b, 0.158, 0.74, 0.161);
      course(cream, a, 0.69, b, 0.232, 0.128, 0.232, 0.046);
      bud(0x659339, a, 0.117, b, 0.29, 0.184, 0.264);
    }
  }
  fence(4, 1, 10, 1);
  fence(4, 1.34, 4, 4);
  fence(10, 1.35, 10, 8.73);
  fence(9, 9, 11, 9);
  fence(11, 8.69, 11, 4);
  fence(18, 4, 18, 9);
  fence(18, 21, 18, 23);
  fence(22.65, 21, 25, 21);
  fence(25, 21.39, 25, 26);
  // Rambling roses spill over the rails in small, uneven sprays.
  for (const [x, z, angle] of [
    [4, 3.6, 1.57],
    [10, 7.8, 1.57],
    [9.67, 9, 0],
    [11, 5.9, 1.57],
    [18, 7.56, 1.57],
    [18, 22.48, 1.57],
    [23.42, 21, 0],
    [25, 24.78, 1.57],
  ]) {
    for (let k = -4; k <= 4; k++) {
      const t = 0.155 * k,
        y = 0.39 + 0.26 * cos(3.3 * t) + range(-0.11, 0.11);
      const a = x + t * cos(angle),
        b = z + t * sin(angle);
      bud(k % 2 ? 0x418638 : 0x6ba53e, a, y * 0.52, b, 0.25, y * 0.69, 0.24);
      bud(0x95c544, a + 0.04, y, b + 0.04, 0.17, 0.098, 0.19, 0, k, 0.29);
      if (random() < 0.78) {
        bud(k % 3 ? 0xff6274 : cream, a, y + 0.065, b + 0.085, 0.123, 0.125, 0.127);
        bud(0xffbd49, a, y + 0.14, b + 0.162, 0.046, 0.043, 0.05);
      }
    }
  }
  finish("Orchard fences");

  // The low foreground hedges keep the camera clear on the south paths.
  // Group canopy masses in uneven stands, with breaks for both route mouths.
  for (const [x, z, size] of [
    [0.3, 1, 1.29],
    [2.69, 2.66, 1.08],
    [0.51, 4.98, 1.19],
    [2.5, 7.16, 0.94],
    [0.14, 9.72, 0.89],
    [5.2, -0.54, 1.2],
    [8.47, -0.46, 1.08],
    [11.9, 1.86, 1.11],
    [15.2, 0.23, 1.33],
    [17.52, 2.18, 0.81],
    [19.58, -0.67, 1.12],
    [23.24, -0.44, 1.21],
    [26.97, 1.12, 1.02],
    [29.47, 3.3, 1.29],
    [27.14, 5.64, 1.13],
    [29.14, 7.85, 1.31],
    [28.84, 11.05, 0.83],
    [29.52, 13.94, 0.73],
    [0.19, 15.92, 0.76],
    [0.7, 19.18, 1.04],
    [-0.22, 22.6, 1.26],
    [0.57, 25.67, 0.93],
    [0.04, 29.43, 0.76],
    [7.93, 16.51, 0.7],
    [7.48, 18.84, 0.61],
    [12.66, 25.88, 0.59],
    [6.14, 29.82, 0.63],
    [9.24, 30.06, 0.66],
    [13.14, 30.43, 0.91],
    [16.75, 30.32, 0.83],
    [20.74, 30.15, 0.81],
    [24.68, 29.71, 0.85],
    [28.18, 28.71, 1.09],
    [26.78, 25.5, 0.93],
    [29.43, 23.27, 1.27],
    [27.2, 21.28, 0.78],
  ])
    tree(x, z, size);

  for (let z = 0; z < map.height; z++)
    for (let x = 0; x < map.width; x++) {
      const t = map.tile(x, z);
      if ((t >= 0x1d4 && t <= 0x1f3) || t === 0x1fc || t === 0x1fd) {
        const verge = sides.some(([a, b]) => !map.solid(x + a, z + b));
        if (!verge) {
          bud(0x3d7c40, x, 0.26, z, 0.93, range(0.36, 0.72), 0.93, 0, random() * PI);
          continue;
        }
        if (random() < 0.23) boulder(x, z, range(0.33, 0.56));
        for (let i = 0; i < 3; i++) {
          const h = range(0.31, 0.72),
            u = x + range(-0.33, 0.33),
            v = z + range(-0.26, 0.26);
          bud(pick([0x367447, 0x428840, 0x508c36]), u, h * 0.34, v, 0.64, h * 0.75, 0.59);
          bud(pick([0x73ae37, 0x88b942, 0x549d44]), u + 0.087, h * 0.72, v + 0.04, 0.48, h * 0.51, 0.48);
        }
      }
      if (t === 4 || t === 7) {
        const color = pick([0xff7c82, 0xffc32b, 0xfffaf0, 0xff5674]);
        for (let i = 0; i < 5; i++) flower(x + range(-0.39, 0.39), z + range(-0.39, 0.39), i ? color : cream);
      }
    }
  finish("Forest understory");
  for (const [x, z, c] of [
    [3.37, 9.91, cream],
    [5.02, 11.48, brass],
    [11.67, 9.87, coral],
    [13.47, 10.47, cream],
    [18.62, 11.48, brass],
    [22.64, 9.29, coral],
    [23.68, 15.91, cream],
    [13.91, 17.39, brass],
    [18.21, 19.69, coral],
    [21.57, 19.7, cream],
    [9.03, 20.34, coral],
    [11.98, 20.45, cream],
    [13.62, 22.64, brass],
    [22.66, 25.89, coral],
    [24.46, 26.45, cream],
  ]) {
    for (let i = 0; i < 7; i++) {
      const u = x + range(-0.56, 0.56),
        v = z + range(-0.26, 0.26);
      if (!map.solid(Math.round(u), Math.round(v))) flower(u, v, i % 4 ? c : 0xffcb49);
    }
  }

  // Keep low planting and gravel with the town scenery. Grove replaces
  // whole grass batches. Group nearby details into existing scenery cells.
  const gardens = new Map();
  function garden(x, z, draw) {
    let district;
    if (x > 22.5) district = "Shop";
    else if (z < 14) district = x < 11.5 ? "West lane" : "Gym court";
    else if (z > 24.7 && x < 18) district = "Lake bend";
    else district = z > 16 && x >= 16.9 ? "East garden" : "South lane";
    if (!gardens.has(district)) gardens.set(district, []);
    gardens.get(district).push(draw);
  }
  // Short strokes of gravel collect along the shoulders, leaving the
  // middle free for feet.
  for (const { x, z, a, b, length, radius } of lanes) {
    for (const side of [-1, 1]) {
      for (let t = between(0.1, 0.84); t < length; t += between(0.73, 1.94)) {
        const count = between(2, 6),
          size = between(0.09, 0.21);
        for (let i = 0; i < count; i++) {
          const along = (t + between(-0.29, 0.29)) / length;
          const out = (side * (radius - between(0.035, i ? 0.32 : 0.13))) / length;
          const u = x + a * along - b * out,
            v = z + b * along + a * out;
          if (u < 0.65 || u > map.width - 1.6 || margin(u, v) < -0.38 || map.bank(u, v) < 0) continue;
          const w = i ? size * between(0.26, 0.73) : size;
          garden(u, v, () =>
            stone(
              u,
              v,
              w,
              w * between(0.58, 0.96),
              w * 0.26,
              sample([0xb18c65, 0x967456, 0xc8a276, 0xe9c98c, 0xbca480]),
              between(-1, 1),
            ),
          );
        }
      }
    }
  }

  // Fans of spear-shaped leaves with dark throats and folded sunlit tips.
  // The shorter outer shoots lean with the taller ones in each drift.
  function fan(x, z, s, lean) {
    for (let i = 0; i < 6; i++) {
      const t = i * 2.4 + lean,
        dx = cos(t),
        dz = sin(t);
      const h = s * between(0.53, 1.11),
        w = h * between(0.15, 0.25);
      const u = x + s * (dx * 0.38 + lean * 0.21),
        v = z + s * dz * 0.34;
      const tip = [x + 2.1 * (u - x), h, z + 2.1 * (v - z), 1.32];
      const base = [x, 0.007, z, 0.28],
        ridge = [u, h * 0.71, v, 1.05];
      const c = sample([0x639838, 0x8ab536, 0xb3cd49, 0x538b43]);
      for (const side of [-1, 1]) {
        const lip = [u + side * w * dz, h * 0.49, v - side * w * dx, side < 0 ? 0.64 : 0.86];
        face(c, ...(side < 0 ? [base, lip, tip, ridge] : [base, ridge, tip, lip]));
      }
    }
  }
  function bloom(x, z, h, c) {
    const r = between(0.073, 0.125),
      twist = dice() * PI;
    face(0x689b38, [x - 0.014, 0, z], [x + 0.014, 0, z], [x, h, z]);
    for (let i = 0; i < 5; i++) {
      const a = twist + (2 * PI * i) / 5;
      const petal = (l, w, y) => {
        const v = r * (l * sin(a) + w * cos(a));
        return [x + r * (l * cos(a) - w * sin(a)), h + r * y - 0.54 * v, z + v, 0.67 + 0.65 * l];
      };
      face(c, petal(0.06, 0, 0), petal(0.67, 0.39, 0.14), petal(1, 0, 0.28), petal(0.65, -0.39, 0.12));
    }
    bud(0xffb631, x, h + 0.022, z, r * 0.35, r * 0.31, r * 0.36);
  }
  const ivory = 0xfff7db,
    peach = 0xff9264,
    yellow = 0xffc537;
  for (const [x, z, span, depth, size, color, count] of [
    [11.99, 7.89, 0.7, 0.37, 0.43, ivory, 6],
    [13.29, 8.27, 0.28, 0.42, 0.31, yellow, 3],
    [16.75, 8.08, 0.39, 0.42, 0.41, peach, 5],
    [10.63, 9.65, 0.92, 0.38, 0.39, peach, 7],
    [12.45, 10.68, 0.96, 0.47, 0.32, ivory, 9],
    [13.38, 11.04, 0.31, 0.22, 0.23, yellow, 3],
    [17.39, 10.49, 0.55, 0.49, 0.32, ivory, 6],
    [17.14, 12.32, 0.28, 0.57, 0.24, yellow, 3],
    [8.32, 11.01, 0.63, 0.26, 0.28, yellow, 4],
    [5.25, 6.16, 0.52, 0.48, 0.35, ivory, 5],
    [8.53, 5.74, 0.46, 0.31, 0.31, peach, 4],
    [9.67, 14.12, 0.68, 0.39, 0.29, ivory, 4],
    [13.36, 15.66, 0.6, 0.64, 0.31, yellow, 6],
    [13.61, 18.08, 0.49, 0.77, 0.36, ivory, 7],
    [11.69, 19.88, 0.73, 0.27, 0.33, peach, 5],
    [17.62, 15.86, 0.35, 0.29, 0.32, peach, 4],
    [16.99, 19.47, 0.45, 0.49, 0.3, yellow, 5],
    [21.73, 16.49, 0.62, 0.25, 0.33, ivory, 6],
    [24.01, 12.68, 0.27, 0.37, 0.32, peach, 4],
    [26.91, 12.72, 0.5, 0.26, 0.34, yellow, 4],
    [18.82, 24.52, 0.36, 0.28, 0.33, ivory, 4],
    [21.8, 24.68, 0.59, 0.41, 0.37, peach, 6],
  ]) {
    garden(x, z, () => {
      const lean = between(0.48, 1.21);
      for (let i = 0; i < count + 4; i++) {
        const t = i * 2.4,
          r = Math.sqrt((i + 0.2) / (count + 4));
        const u = x + span * r * cos(t),
          v = z + depth * r * sin(t) + 0.16 * (u - x);
        if (margin(u, v) < 0.12 || map.bank(u, v) < 0) continue;
        const h = size * (1.1 - 0.41 * r) * between(0.82, 1.22);
        fan(u, v, h, lean);
        if (i < count) bloom(u + 0.04, v, Math.max(0.25, h + 0.064), i === 1 ? yellow : color);
      }
    });
  }
  for (const [district, details] of gardens) {
    for (const draw of details) draw();
    finish(district);
  }
}
