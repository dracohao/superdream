// Mauville's Rock Smash house. Local 1 is the east-facing scientist in the
// west chair tile. His pose, dialogue and HM06 handoff belong to the cartridge.
export const name = "Mauville City · Rock Smash House";
export const indoor = true;
export const actors = { 1: 8 };

export default function rockSmashHouse({ T, root, map, random }) {
  const { PI, sin, cos, exp, abs, min, max, hypot, floor } = Math;
  const tau = 2 * PI,
    half = PI / 2,
    sides = [-1, 1];
  const pick = (list) => list[floor(random() * list.length)];
  const sq = (x) => x * x;
  const mix = (a, b, t) => new T.Color(a).lerp(new T.Color(b), t);
  const light = (c, k) => new T.Color(c).multiplyScalar(k);
  const ink = 0x242139,
    plum = 0x55283c,
    mahogany = 0x813633,
    cedar = 0xb8582e;
  const chestnut = 0xcd7034,
    oak = 0xe49347,
    maple = 0xffbe66,
    straw = 0xffdd89;
  const ivory = 0xffefc4,
    porcelain = 0xfff9e5,
    wine = 0x97213c,
    poppy = 0xf24434;
  const coral = 0xff7850,
    copper = 0xb4562a,
    brass = 0xec9432,
    gold = 0xffc444;
  const navy = 0x18324b,
    pine = 0x104352,
    lagoon = 0x116975,
    teal = 0x14938d;
  const jade = 0x39bca2,
    mint = 0x9de4be,
    steel = 0x54758a,
    silver = 0xcce1df;
  const violet = 0x623799,
    lilac = 0xc78bff;
  const south = map.height - 0.5,
    mid = (map.width - 1) / 2;
  const exit = (map.warps[0].x + map.warps[1].x) / 2;
  const deskX = 5.5,
    deskZ = 4.5;

  // Compose in local frames, then pack contiguous indexed surfaces. The
  // field exporter preserves normals and linear RGB but drops scene lights.
  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, side: T.DoubleSide });
  const pos = [],
    rgb = [],
    normals = [],
    indices = [];
  let frame = new T.Matrix4();
  const p = new T.Vector3(),
    n = new T.Vector3(),
    paint = new T.Color();
  function at(x, y, z, draw, yaw = 0, pitch = 0, roll = 0, scale = 1) {
    const saved = frame;
    frame = new T.Matrix4()
      .makeRotationFromEuler(new T.Euler(pitch, yaw, roll, "YXZ"))
      .scale(p.setScalar(scale))
      .setPosition(x, y, z)
      .premultiply(saved);
    draw();
    frame = saved;
  }
  function point(x, y, z, nx, ny, nz, c, k = 1) {
    p.set(x, y, z).applyMatrix4(frame);
    n.set(nx, ny, nz).transformDirection(frame);
    paint.set(c);
    if (c === brass || c === gold || c === silver)
      k *= 0.88 + 0.42 * max(0, cos(7 * n.x + 2 * n.y - 4 * n.z)) ** 8;
    normals.push(n.x, n.y, n.z);
    rgb.push(paint.r * k, paint.g * k, paint.b * k);
    return pos.push(p.x, p.y, p.z) / 3 - 1;
  }
  function finish(label, ground = false) {
    const g = new T.BufferGeometry();
    for (const [key, a] of Object.entries({ position: pos, normal: normals, color: rgb }))
      g.setAttribute(key, new T.Float32BufferAttribute(a, 3));
    g.setIndex(indices);
    const mesh = new T.Mesh(g, material);
    mesh.name = label;
    mesh.castShadow = !ground;
    mesh.receiveShadow = true;
    if (ground) mesh.userData.fieldMaterial = 6;
    root.add(mesh);
    pos.length = normals.length = rgb.length = indices.length = 0;
  }
  function add(g, c, x = 0, y = 0, z = 0, w = 1, h = 1, d = 1) {
    const { position: a, normal: b } = g.attributes,
      start = pos.length / 3;
    for (let i = 0; i < a.count; i++)
      point(
        x + w * a.getX(i),
        y + h * a.getY(i),
        z + d * a.getZ(i),
        b.getX(i) / w,
        b.getY(i) / h,
        b.getZ(i) / d,
        c,
      );
    for (const i of g.index.array) indices.push(start + i);
  }
  const cube = new T.BoxGeometry(),
    bead = new T.SphereGeometry(1, 7, 4);
  const ball = new T.SphereGeometry(1, 12, 7);
  const box = (c, x, y, z, w, h, d) => add(cube, c, x, y, z, w, h, d);
  const oval = (c, x, y, z, w, h = w, d = w) => add(max(w, h, d) > 0.115 ? ball : bead, c, x, y, z, w, h, d);
  function turn(c, x, y, z, profile, count = 14) {
    add(
      new T.LatheGeometry(
        profile.map((q) => new T.Vector2(...q)),
        count,
      ),
      c,
      x,
      y,
      z,
    );
  }
  const dies = new Map();
  function disc(c, x, y, z, r, h, count = 12) {
    if (!dies.has(count)) dies.set(count, new T.CylinderGeometry(1, 1, 1, count));
    add(dies.get(count), c, x, y, z, r, h, r);
  }
  function button(c, x, y, z, r, d = 0.03, count = 12) {
    at(x, y, z, () => disc(c, 0, 0, 0, r, d, count), 0, half);
  }
  function arc(c, x, y, z, r, t, start = 0, length = tau, count = 24) {
    add(new T.TorusGeometry(r, t, 6, count, length).rotateZ(start), c, x, y, z);
  }
  function rod(c, r, a, b, segments = 7) {
    const v = new T.Vector3(...b).sub(new T.Vector3(...a));
    const center = new T.Vector3(...a).addScaledVector(v, 0.5);
    const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), v.clone().normalize());
    add(new T.CylinderGeometry(r, r, v.length(), segments, 1, true).applyQuaternion(q), c, ...center);
  }
  function bend(c, r, nodes, steps = 10) {
    const curve = new T.CatmullRomCurve3(nodes.map((v) => new T.Vector3(...v)));
    add(new T.TubeGeometry(curve, steps, r, 6), c);
  }
  function inlay(c, z, path) {
    add(new T.ShapeGeometry(new T.Shape(path.map((q) => new T.Vector2(...q)))), c, 0, 0, z);
  }
  const quad = (a, b, c, d) => indices.push(a, b, c, a, c, d);
  // A plan radius independent of the rolled lip, for thin lids, cabinetry
  // and padded upholstery. Separate top and side normals keep broad faces flat.
  function slab(c, x, y, z, w, h, d, r = 0.035) {
    // Leave at least two quantization steps between opposite fillets.
    r = min(r, w * 0.43, d * 0.43);
    const bevel = min(h * 0.39, r * 0.6),
      steps = r > 0.07 ? 4 : 2,
      count = 4 * steps;
    for (let j = 0; j < 4; j++) {
      const rim = j === 1 || j === 2,
        s = j < 2 ? -1 : 1,
        start = pos.length / 3;
      for (let i = 0; i < count; i++) {
        const k = floor(i / steps),
          a = (k + (i % steps) / (steps - 1)) * half;
        const u = sin(a),
          v = cos(a),
          radius = rim ? r : r - bevel;
        point(
          x + (k < 2 ? 1 : -1) * (w / 2 - r) + radius * u,
          y + s * (h / 2 - (rim ? bevel : 0)),
          z + (k === 0 || k === 3 ? 1 : -1) * (d / 2 - r) + radius * v,
          rim ? u : 0,
          rim ? 0 : s,
          rim ? v : 0,
          c,
          j < 2 ? 0.74 : 1,
        );
        const a0 = start + i,
          a1 = start + ((i + 1) % count);
        if (j) quad(a0 - count, a1 - count, a1, a0);
        if (!rim && i && i < count - 1) indices.push(start, s > 0 ? a0 : a1, s > 0 ? a1 : a0);
      }
    }
  }
  const panel = (c, x, y, z, w, h, d, r) => at(x, y, z, () => slab(c, 0, 0, 0, w, d, h, r), 0, half);
  // Parametric cloth, foliage and paint. The field pass draws both sides
  // of a sheet, so even a folded leaf only needs a single set of indices.
  function sheet(cols, rows, sample, flat) {
    const a = [],
      colors = [],
      ix = [];
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++) {
        const [x, y, z, c, k = 1] = sample(i / cols, j / rows, i, j);
        a.push(x, y, z);
        colors.push([c, k]);
        if (i && j) {
          const b = j * (cols + 1) + i,
            l = b - cols - 1;
          ix.push(l - 1, l, b, l - 1, b, b - 1);
        }
      }
    const g = new T.BufferGeometry();
    if (!flat) {
      g.setAttribute("position", new T.Float32BufferAttribute(a, 3));
      g.setIndex(ix);
      g.computeVertexNormals();
    }
    const base = pos.length / 3;
    for (let i = 0; i < colors.length; i++) {
      if (flat) n.set(...flat);
      else n.fromBufferAttribute(g.attributes.normal, i);
      const [c, k] = colors[i];
      point(a[3 * i], a[3 * i + 1], a[3 * i + 2], n.x, n.y, n.z, c, k);
    }
    for (const i of ix) indices.push(base + i);
  }

  // Low sun through the arched sash. Continue the same wash over
  // the braided rug, with a cooler pool at the foot of each furnishing.
  function floorLight(x, z) {
    const u = x - mid + 0.52 * (z - 0.36),
      v = z - 3.16;
    const window =
      exp(-0.82 * u ** 4 - 0.46 * v ** 4) * (1 - 0.95 * exp(-31 * u * u)) * (1 - 0.89 * exp(-29 * v * v));
    const rim = min(x + 0.5, 10.5 - x, south - z, z - 1.23);
    const table = hypot(max(0, abs(x - deskX) - 0.68), max(0, abs(z - deskZ) - 0.67));
    const pot = hypot(abs(x - mid) - 5, z - 7);
    const glow = exp(-0.25 * sq(x - exit) - 3.8 * sq(south - z));
    return (
      (0.78 + 0.17 * cos((x - 4) * 0.73) * cos((z - 4) * 0.94) + window * 1.17 + glow * 0.54) *
      (1 - 0.74 * exp(-max(0, rim) * 3.5)) *
      (1 - 0.64 * exp(-table * table * 5)) *
      (1 - 0.82 * exp(-pot * pot * 5))
    );
  }
  function boards() {
    // Staggered lengths of pit-sawn cherry, with tapered growth lines.
    for (let row = 0; row < 17; row++) {
      const z = south - (row + 0.5) * 0.406;
      for (let a = -0.5; a < 10.5;) {
        let b = a + 2.05 + random() * 2.15;
        if (b > 9.55) b = 10.5;
        const wood = pick([0xe99f58, 0xf0ad60, 0xf4b266, 0xeaa55f, 0xf3b770]);
        const cols = Math.ceil((b - a) * 5) + 2,
          knot = a + (0.17 + 0.66 * random()) * (b - a);
        sheet(
          cols,
          6,
          (u, v, i, j) => {
            const x = !i ? a : i === cols ? b : a + 0.013 + ((b - a - 0.026) * (i - 1)) / (cols - 2);
            const w = z + [0.203, 0.186, 0.095, 0, -0.095, -0.186, -0.203][j];
            const seam = !i || i === cols || !j || j === 6;
            const grain = 1 + 0.041 * sin(w * 41 + 1.6 * x + sin(x * 6)) + 0.034 * sin(x * 7 + w * 26);
            return [
              x,
              seam ? -0.009 : 0,
              w,
              wood,
              (seam ? 0.53 : j === 1 ? 1.11 : 1) * grain * floorLight(x, w),
            ];
          },
          [0, 1, 0],
        );
        if (random() < 0.27) {
          sheet(
            16,
            1,
            (u, v) => {
              const x = knot + (0.082 + 0.053 * v) * cos(u * tau),
                w = z + (0.021 + 0.016 * v) * sin(u * tau);
              return [x, 0.002, w, chestnut, 1.11 * floorLight(x, w)];
            },
            [0, 1, 0],
          );
        }
        for (let k = 0; k < 3; k++) {
          const len = (b - a) * (0.17 + 0.33 * random()),
            start = a + (b - a - len) * random();
          const t = z + 0.11 * (k - 1) + (random() - 0.5) * 0.065;
          sheet(
            6,
            1,
            (u, v) => {
              const x = start + u * len,
                w = t + 0.012 * sin(4 * u + x) + (0.5 - v) * (0.002 + 0.02 * sin(PI * u));
              return [x, 0.003, w, k === 1 ? 0xd88a4f : 0xffc978, floorLight(x, w)];
            },
            [0, 1, 0],
          );
        }
        a = b;
      }
    }
    finish("Sun across the cherry boards", true);
  }

  function rug() {
    // The banded edge borrows the cut of the agate in the notebook.
    const colors = [
      pine,
      lagoon,
      0x14807a,
      teal,
      0x188680,
      0x208d86,
      lagoon,
      pine,
      brass,
      straw,
      lagoon,
      lagoon,
      navy,
      coral,
      coral,
      straw,
      straw,
      pine,
    ];
    const bands = [
      0.17, 0.32, 0.402, 0.472, 0.58, 0.66, 0.69, 0.705, 0.725, 0.739, 0.752, 0.88, 0.895, 0.914, 0.936, 0.95,
      0.966, 1,
    ];
    function loom(a, r) {
      r *= 1 + 0.013 * cos(24 * a);
      return [deskX + 2.23 * cos(a) * r, deskZ + 1.79 * sin(a) * r];
    }
    const centre = point(deskX, 0.011, deskZ, 0, 1, 0, pine, floorLight(deskX, deskZ));
    for (let i = 0; i < 144; i++) indices.push(centre, centre + i + 2, centre + i + 1);
    sheet(
      144,
      bands.length - 1,
      (u, v, i, j) => {
        const [x, z] = loom(u * tau, bands[j]);
        const dx = abs(x - deskX),
          dz = abs(z - deskZ);
        const feet =
          exp(-91 * (sq(dx - 0.477) + sq(dz - 0.719))) + 0.69 * exp(-100 * (sq(dx - 0.819) + sq(dz - 0.61)));
        return [
          x,
          j === bands.length - 1 ? 0.005 : 0.011,
          z,
          colors[j],
          floorLight(x, z) * (i % 2 ? 1.08 : 0.95) * (1 - 0.8 * feet),
        ];
      },
      [0, 1, 0],
    );
    for (let j = 0; j < 48; j++) {
      const a = (tau * j) / 48;
      sheet(
        2,
        1,
        (u, v) => {
          const [x, z] = loom(a + (u - 0.5) * 0.102, 0.816 + 0.108 * (v - 0.5) * (1 - abs(2 * u - 1) * 0.96));
          return [x, 0.015, z, j % 2 ? mint : ivory, floorLight(x, z)];
        },
        [0, 1, 0],
      );
    }
    finish("Scalloped agate woolwork", true);
  }

  function threshold() {
    at(exit, 0, south - 0.46, () => {
      for (const [c, w, d, y] of [
        [wine, 2, 0.9, 0.006],
        [poppy, 1.95, 0.85, 0.009],
        [straw, 1.83, 0.74, 0.012],
        [coral, 1.77, 0.68, 0.015],
      ]) {
        slab(c, 0, y, 0, w, 0.006, d, 0.095);
      }
      for (const s of sides) {
        for (let i = -4; i <= 4; i++)
          box(i % 2 ? straw : coral, s * 0.991, 0.009, i * 0.078, 0.103, 0.013, 0.034);
        // A woven arrow points south from each actual warp centre.
        at(
          0.5 * s,
          0.021,
          0,
          () => {
            inlay(wine, 0, [
              [-0.27, 0.105],
              [0, -0.19],
              [0.27, 0.105],
              [0.16, 0.16],
              [0, -0.012],
              [-0.16, 0.16],
            ]);
            inlay(ivory, 0.003, [
              [-0.27, 0.144],
              [0, -0.117],
              [0.27, 0.144],
              [0.16, 0.18],
              [0, 0.042],
              [-0.16, 0.18],
            ]);
          },
          0,
          -half,
        );
      }
    });
    finish("Paired arrows on the vermilion door mat", true);
    for (const [i, w] of [2.05, 2.21, 2.36].entries()) {
      slab(mahogany, exit, -0.118 - i * 0.158, south + 0.15 + i * 0.185, w, 0.19, 0.37, 0.051);
      slab(
        i ? oak : maple,
        exit,
        -0.038 - i * 0.158,
        south + 0.15 + i * 0.185,
        w + 0.045,
        0.065,
        0.37,
        0.044,
      );
    }
    for (const s of sides) {
      slab(brass, exit + s * 0.903, -0.002, south + 0.135, 0.067, 0.013, 0.29);
      for (const z of [south + 0.044, south + 0.236]) disc(plum, exit + s * 0.903, 0.008, z, 0.016, 0.009, 7);
    }
    finish("Brass tread and front steps");
  }

  function shell() {
    // Leave the air outside the cutaway empty for the field lens.
    slab(ink, mid, -0.36, 3.82, 11.69, 0.39, 8.01, 0.19);
    slab(mahogany, mid, -0.212, 3.82, 11.59, 0.23, 7.92, 0.13);
    slab(brass, mid, -0.21, 3.82, 11.61, 0.048, 7.94, 0.14);
    slab(plum, mid, -0.073, 3.91, 11.31, 0.116, 7.52, 0.084);
    slab(pine, mid, 1.53, 0.074, 11.49, 3.22, 0.406, 0.092);
    sheet(
      78,
      20,
      (u, v) => {
        const x = u * 11 - 0.5,
          y = v * 3.1;
        const wash = 0.85 + 0.16 * cos(3 * x + y) * cos(y * 2) + 0.046 * cos(x * 49);
        return [x, y, 0.284, 0xffd694, wash * (1 - 0.44 * exp(-6 * (3.1 - y)))];
      },
      [0, 0, 1],
    );
    // Rail, crown and the shadow line behind the curved knee braces.
    for (const [y, z, w, h, d, c] of [
      [0.53, 0.316, 11, 1.06, 0.056, pine],
      [1.046, 0.357, 11, 0.154, 0.142, lagoon],
      [1.119, 0.366, 11, 0.048, 0.16, maple],
      [2.933, 0.318, 11.24, 0.173, 0.162, mahogany],
      [3.027, 0.304, 11.43, 0.127, 0.307, chestnut],
      [3.12, 0.156, 11.56, 0.154, 0.62, pine],
      [3.222, 0.158, 11.68, 0.083, 0.675, lagoon],
      [3.273, 0.178, 11.58, 0.044, 0.469, teal],
      [3.298, 0.326, 11.51, 0.011, 0.046, gold],
    ])
      slab(c, mid, y, z, w, h, d);
    for (const s of sides) {
      const x = mid + s * 5.703;
      slab(pine, x, 0.15, 3.89, 0.397, 0.53, 7.52, 0.072);
      slab(lagoon, x, 0.334, 3.89, 0.377, 0.132, 7.52);
      slab(cedar, x, 0.434, 3.89, 0.393, 0.128, 7.56);
      slab(oak, x, 0.517, 3.89, 0.357, 0.074, 7.56);
      box(maple, x - s * 0.09, 0.558, 3.89, 0.041, 0.012, 7.39);
      slab(mahogany, x, 1.58, 0.33, 0.33, 3.24, 0.564, 0.058);
      slab(chestnut, x, 1.568, 0.632, 0.236, 3.093, 0.095);
      for (const [z, c, r] of [
        [0.456, cedar, 0.113],
        [0.568, maple, 0.027],
      ]) {
        bend(
          c,
          r,
          [
            [x, 1.11, z],
            [x - s * 0.032, 1.84, z],
            [x - s * 0.149, 2.563, z],
            [x - s * 0.472, 2.897, z],
            [x - s * 0.74, 3.108, z - 0.19],
          ],
          12,
        );
      }
      for (const z of [1.119, 4.09, 7.49]) {
        slab(mahogany, x, 0.345, z, 0.359, 0.758, 0.369, 0.062);
        slab(copper, x, 0.558, z, 0.383, 0.107, 0.408, 0.065);
        slab(maple, x, 0.706, z, 0.392, 0.133, 0.407, 0.068);
        disc(brass, x, 0.796, z, 0.119, 0.056);
        disc(pine, x, 0.825, z, 0.08, 0.018);
        disc(gold, x, 0.84, z, 0.041, 0.023, 8);
      }
      // Front rail stops precisely at the two adjoining exit tiles.
      const a = s < 0 ? -0.59 : exit + 1,
        b = s < 0 ? exit - 1 : 10.59;
      slab(pine, (a + b) / 2, 0.033, 7.625, b - a, 0.217, 0.229);
      slab(cedar, (a + b) / 2, 0.146, 7.625, b - a, 0.073, 0.236);
      slab(maple, (a + b) / 2, 0.188, 7.633, b - a, 0.038, 0.208);
      box(chestnut, (a + b) / 2, 0.212, 7.633, b - a - 0.088, 0.013, 0.043);
      slab(mahogany, exit + s * 1.102, 0.121, 7.652, 0.213, 0.355, 0.277);
      slab(gold, exit + s * 1.102, 0.319, 7.652, 0.218, 0.045, 0.277);
    }
    // Hammered brass scarf joints and diamond plugs along the cut edge.
    function scarf(x, y, z, yaw) {
      at(
        x,
        y,
        z,
        () => {
          for (const s of sides) {
            slab(brass, s * 0.125, 0, 0, 0.04, 0.023, 0.242);
            disc(ink, s * 0.126, 0.015, 0, 0.015, 0.009, 8);
          }
          at(
            0,
            0.013,
            0,
            () => {
              slab(mahogany, 0, 0, 0, 0.136, 0.021, 0.136);
              slab(gold, 0, 0.012, 0, 0.091, 0.018, 0.091);
              slab(teal, 0, 0.023, 0, 0.055, 0.013, 0.055);
            },
            PI / 4,
          );
        },
        yaw,
      );
    }
    for (const x of [1.012, 6.56, 8.566]) scarf(x, 0.212, 7.633, 0);
    for (const s of sides) {
      for (const z of [2.555, 5.748]) scarf(mid + s * 5.703, 0.565, z, half);
      for (const x of [1.023, 3.973]) scarf(mid + s * x, 3.302, 0.167, 0);
    }
    finish("Teal cutaway and bowed timber braces");
  }

  // Cut a view into the hills. Near and far ridges, clouds, orchard crowns
  // and transmission lines occupy distinct planes behind the wooden sash.
  function window() {
    const sill = 1.059,
      arch = 1.959,
      r = 0.989;
    at(mid, 0, 0.312, () => {
      sheet(
        34,
        14,
        (u, v) => {
          const x = (2 * u - 1) * r,
            y = sill + v * (arch - sill + Math.sqrt(max(0, r * r - x * x)));
          return [x, y, 0, mix(0xffefad, 0x4ccfff, (y - sill) / 1.96), 1.54];
        },
        [0, 0, 1],
      );
      for (const [x, y, w] of [
        [-0.5, 2.38, 0.275],
        [0.43, 2.519, 0.197],
      ]) {
        oval(porcelain, x, y, 0.025, w, 0.039, 0.014);
        oval(porcelain, x - 0.02, y + 0.035, 0.027, w * 0.46, 0.077, 0.015);
      }
      for (let j = 0; j < 3; j++)
        sheet(
          32,
          1,
          (u, v) => {
            const x = (2 * u - 1) * r;
            const y =
              1.927 - 0.224 * j + 0.148 * sin(6 * u + 3 * j) + 0.059 * cos(17 * u + j) - 0.078 * abs(x);
            return [
              x,
              sill + (y - sill) * v,
              0.051 + j * 0.029,
              [0x59acbb, 0x339a87, 0x77ba49][j],
              0.86 + 0.48 * v,
            ];
          },
          [0, 0, 1],
        );
      for (const [x, h] of [
        [-0.49, 2.139],
        [0.388, 1.947],
      ]) {
        box(lagoon, x, (h + 1.39) / 2, 0.142, 0.026, h - 1.39, 0.024);
        for (const y of [h - 0.058, h - 0.161]) {
          box(pine, x, y, 0.146, 0.327, 0.025, 0.021);
          for (const s of sides) oval(silver, x + s * 0.135, y + 0.026, 0.147, 0.02, 0.032, 0.022);
        }
      }
      for (const s of sides)
        bend(lagoon, 0.009, [
          [-0.49 + s * 0.135, 2.096, 0.16],
          [-0.08 + s * 0.135, 1.895, 0.16],
          [0.388 + s * 0.135, 1.908, 0.16],
        ]);
      for (let i = 0; i < 19; i++) {
        const x = -0.907 + 0.1 * i;
        oval(
          pick([0x258458, 0x86cd44, 0xa7d945, 0x54b846]),
          x,
          1.178 + 0.145 * random(),
          0.195,
          0.132,
          0.158,
          0.06,
        );
      }
      for (const s of sides) {
        slab(mahogany, s * r, 1.5, 0.119, 0.148, 0.993, 0.29);
        slab(maple, s * (r - 0.044), 1.5, 0.261, 0.056, 0.97, 0.055);
      }
      for (const [c, radius, t, z] of [
        [mahogany, 1.012, 0.103, 0.121],
        [oak, 0.982, 0.047, 0.225],
        [maple, 0.933, 0.022, 0.233],
      ])
        arc(c, 0, arch, z, radius, t, 0, PI, 36);
      for (const a of [PI * 0.25, PI * 0.75])
        rod(straw, 0.021, [0, arch, 0.219], [r * cos(a), arch + r * sin(a), 0.219]);
      panel(oak, 0, arch, 0.263, 1.947, 0.065, 0.072);
      panel(straw, 0, arch, 0.303, 1.931, 0.028, 0.029);
      panel(oak, 0, 1.97, 0.26, 0.072, 1.901, 0.07);
      panel(straw, 0, 1.971, 0.305, 0.028, 1.871, 0.029);
      button(mahogany, 0, arch, 0.328, 0.124);
      button(gold, 0, arch, 0.352, 0.094);
      button(jade, 0, arch, 0.378, 0.052);
      slab(cedar, 0, sill, 0.265, 2.606, 0.152, 0.553, 0.079);
      slab(maple, 0, sill + 0.075, 0.265, 2.694, 0.074, 0.593, 0.065);
    });
    finish("Fanlight over Mauville and the eastern hills");

    rod(brass, 0.036, [3.586, 2.936, 0.741], [6.414, 2.936, 0.741]);
    for (const s of sides) {
      oval(gold, mid + s * 1.438, 2.936, 0.741, 0.085);
      // Pleats gather into a narrow tie before flaring at the hem.
      function fold(u, v) {
        const t = s * (u - 0.5),
          pinch = exp(-sq(v - 0.33) * 32);
        const ripple = sin(t * 5 * tau + 0.35 * v);
        const width = 0.51 + 0.28 * v - 0.423 * pinch;
        const x = mid + s * (1.048 + 0.126 * pinch - 0.217 * v * v + t * width);
        const z = 0.762 + (0.026 + 0.048 * (1 - pinch)) * ripple + 0.094 * (1 - pinch) * (1 - v);
        return [x, 1.132 + v * 1.784 + 0.032 * ripple * exp(-9 * v), z, ripple];
      }
      sheet(26, 18, (u, v, i, j) => {
        const [x, y, z, k] = fold(u, v);
        const c = j === 1 || i === 2 || i === 24 ? maple : i % 5 ? poppy : coral;
        return [x, y, z, c, (0.83 + 0.21 * k) * (0.77 + 0.26 * v)];
      });
      for (let j = 0; j <= 4; j++) {
        const [x, y, z] = fold(j / 4, 1);
        at(x, y + 0.013, z, () => arc(brass, 0, 0, 0, 0.067, 0.016, 0, tau, 10), half);
      }
      oval(gold, mid + s * 1.131, 1.712, 0.767, 0.143, 0.064, 0.123);
      bend(
        brass,
        0.015,
        [
          [mid + s * 1.131, 1.723, 0.863],
          [mid + s * 1.052, 1.65, 0.91],
          [mid + s * 1.009, 1.526, 0.928],
        ],
        6,
      );
      turn(
        straw,
        mid + s * 1.009,
        1.375,
        0.928,
        [
          [0.064, 0],
          [0.05, 0.066],
          [0.029, 0.132],
          [0.008, 0.169],
        ],
        10,
      );
      oval(brass, mid + s * 1.009, 1.534, 0.928, 0.043);
    }
    finish("Gathered red sailcloth with tasseled ties");
  }

  const lamps = [3.186, 6.814];
  function sconces() {
    for (const x of lamps) {
      // A small railway lantern with a ribbed amber globe. Its bracket
      // and wire bail project well clear of the plaster behind it.
      panel(mahogany, x, 2.208, 0.345, 0.296, 0.736, 0.125, 0.131);
      panel(brass, x, 2.208, 0.411, 0.205, 0.609, 0.029, 0.093);
      bend(
        pine,
        0.034,
        [
          [x, 2.408, 0.405],
          [x, 2.566, 0.57],
          [x, 2.63, 0.899],
          [x, 2.526, 0.962],
          [x, 2.474, 0.882],
        ],
        12,
      );
      arc(brass, x, 2.437, 0.876, 0.091, 0.019, 0, tau, 14);
      const y = 1.848,
        z = 0.877;
      turn(
        pine,
        x,
        y,
        z,
        [
          [0.02, -0.076],
          [0.139, -0.037],
          [0.209, 0.015],
          [0.202, 0.068],
          [0.156, 0.098],
        ],
        18,
      );
      turn(
        gold,
        x,
        y,
        z,
        [
          [0.177, 0.026],
          [0.216, 0.051],
          [0.213, 0.073],
          [0.164, 0.083],
        ],
        18,
      );
      turn(
        light(0xffa834, 1.07),
        x,
        y,
        z,
        [
          [0.153, 0.064],
          [0.21, 0.159],
          [0.207, 0.297],
          [0.174, 0.385],
          [0.116, 0.411],
        ],
        20,
      );
      turn(
        light(0xffe89b, 1.09),
        x,
        y,
        z,
        [
          [0.205, 0.147],
          [0.216, 0.189],
          [0.214, 0.261],
          [0.207, 0.306],
        ],
        20,
      );
      for (let i = 0; i < 5; i++) {
        const a = (tau * i) / 5 + 0.57,
          u = cos(a),
          v = sin(a);
        bend(
          copper,
          0.011,
          [
            [x + u * 0.167, y + 0.064, z + v * 0.167],
            [x + u * 0.226, y + 0.211, z + v * 0.226],
            [x + u * 0.183, y + 0.402, z + v * 0.183],
          ],
          6,
        );
      }
      turn(
        teal,
        x,
        y,
        z,
        [
          [0.153, 0.361],
          [0.269, 0.401],
          [0.258, 0.446],
          [0.152, 0.494],
          [0.089, 0.58],
          [0.015, 0.589],
        ],
        20,
      );
      turn(
        brass,
        x,
        y,
        z,
        [
          [0.24, 0.389],
          [0.275, 0.399],
          [0.276, 0.423],
          [0.259, 0.441],
        ],
        20,
      );
      disc(pine, x, y + 0.562, z, 0.084, 0.084);
      oval(gold, x, y - 0.063, z, 0.056, 0.081, 0.056);
    }
    finish("Pair of amber railway lamps");
  }

  // Curved blades with a raised midrib. The longer leaves turn down past
  // the rim of the pot, with smaller, brighter growth in the centre.
  function tuft(x, y, z, size, count = 17) {
    for (let j = 0; j < count; j++) {
      const a = 2.4 * j,
        t = j / count;
      const reach = size * (0.91 - 0.67 * t) * (0.81 + 0.26 * random()),
        rise = size * (0.18 + 1.16 * t);
      const bow = size * (0.5 - 0.34 * t),
        width = size * (0.122 + 0.135 * random());
      const c = pick(t < 0.48 ? [0x137652, 0x2d9951, 0x42a345] : [0x7ac53a, 0x67bb3c, 0xb5d744]);
      sheet(2, 5, (u, v, i) => {
        const l = (0.04 + v) * reach,
          k = (2 * u - 1) * (0.004 + width * sin(v * PI) ** 0.78);
        return [
          x + l * cos(a) - k * sin(a),
          y + rise * v + bow * sin(PI * v) - 0.48 * abs(k),
          z + l * sin(a) + k * cos(a),
          c,
          (0.55 + 0.6 * v) * (i === 1 ? 1.18 : 0.83),
        ];
      });
    }
  }

  // Heart-shaped trailing leaves, alternating along a winding stem.
  function ivy(nodes, count) {
    bend(0x4c993a, 0.013, nodes, count + 3);
    const stem = new T.CatmullRomCurve3(nodes.map((q) => new T.Vector3(...q)));
    for (let j = 1; j <= count; j++) {
      const t = j / count,
        base = stem.getPointAt(t);
      const c = pick([0x187b56, 0x30a852, 0x63c336, 0x9cd747]);
      const size = 0.88 + 0.2 * sin(j * 3.56) - 0.3 * t;
      at(
        ...base,
        () => {
          sheet(4, 5, (u, v) => {
            const a = 1 - 2 * u,
              w = 0.014 + 0.106 * (0.83 + 0.39 * v) * sin(PI * v ** 0.55);
            return [
              w * a,
              -0.219 * v + 0.062 * (1 - v) * sin(PI * v * 2) * abs(a),
              0.067 * v + 0.066 * sin(v * PI) - 0.53 * abs(w * a),
              c,
              (0.83 + 0.36 * v) * (u === 0.5 ? 1.28 : 1),
            ];
          });
        },
        0,
        -0.294 - 0.33 * sin(11 * t),
        (j % 2 ? 1 : -1) * (0.809 + 0.417 * sin(t * 5)),
        size,
      );
    }
  }
  function pot(x, y, z, r, color) {
    at(
      x,
      y,
      z,
      () => {
        turn(
          color,
          0,
          0,
          0,
          [
            [0.59, 0],
            [0.72, 0.055],
            [0.769, 0.19],
            [0.96, 1.019],
            [0.904, 1.191],
            [0.805, 1.198],
            [0.75, 0.911],
          ],
          16,
        );
        turn(
          maple,
          0,
          0,
          0,
          [
            [0.838, 0.47],
            [0.87, 0.51],
            [0.88, 0.588],
            [0.849, 0.619],
          ],
          16,
        );
        turn(
          color,
          0,
          0,
          0,
          [
            [0.93, 0.947],
            [1, 0.993],
            [1.012, 1.134],
            [0.967, 1.176],
            [0.884, 1.196],
          ],
          16,
        );
        disc(plum, 0, 1.114, 0, 0.862, 0.094, 14);
      },
      0,
      0,
      0,
      r,
    );
  }
  function garden() {
    for (const s of sides) {
      const x = mid + s * 5.038,
        z = 7.076;
      disc(mahogany, x, 0.042, z, 0.356, 0.082, 16);
      disc(copper, x, 0.074, z, 0.37, 0.054, 16);
      pot(x, 0.086, z, 0.333, teal);
      tuft(x, 0.444, z, 0.482, 24);
      // A spreading lower rosette, under the flowering stems.
      for (let j = 0; j < 10; j++) {
        const a = (j * tau) / 10,
          reach = 0.343 + 0.084 * random();
        sheet(4, 5, (u, v) => {
          const k = (2 * u - 1) * (0.006 + 0.124 * sin(PI * v) ** 0.79);
          const l = 0.073 + reach * v;
          return [
            x + l * cos(a) - k * sin(a),
            0.411 + 0.33 * sin(v * 2.97) - 0.5 * abs(k),
            z + l * sin(a) + k * cos(a),
            j % 2 ? 0x499e36 : 0x18734e,
            0.65 + 0.36 * v + (u === 0.5 ? 0.38 : 0),
          ];
        });
      }
      for (let i = 0; i < 5; i++) {
        const a = i * 2.4,
          h = 0.886 + random() * 0.32;
        const u = x + 0.23 * cos(a),
          v = z + 0.21 * sin(a);
        bend(
          0x338343,
          0.017,
          [
            [x, 0.45, z],
            [x + 0.15 * cos(a), h - 0.203, z + 0.12 * sin(a)],
            [u, h, v],
          ],
          6,
        );
        at(
          u,
          h,
          v,
          () => {
            for (let j = 0; j < 5; j++)
              at(
                0,
                0,
                0,
                () => {
                  oval(i % 2 ? 0xff9948 : poppy, 0, 0.079, 0, 0.062, 0.096, 0.048);
                },
                0,
                0,
                (tau * j) / 5,
              );
            oval(gold, 0, 0, 0.034, 0.06, 0.06, 0.052);
            oval(straw, -0.012, 0.014, 0.08, 0.023);
          },
          0.48 * sin(a),
          -0.78,
        );
      }
    }
    finish("Hibiscus by the door");
  }

  function books(x, y, z, colors) {
    for (const [i, c] of colors.entries()) {
      const h = 0.219 + 0.131 * random(),
        w = 0.063 + 0.023 * random();
      const u = x + w / 2,
        v = z - 0.136 + 0.04 * random();
      box(c, u, y + h / 2, v, w, h, 0.264);
      box(gold, u, y + h * 0.72, v + 0.134, w * 0.89, 0.023, 0.01);
      box(ivory, u, y + h, v, w * 0.71, 0.006, 0.221);
      x += w + 0.009;
    }
  }
  function drawer(x, y, z, w, h, color) {
    panel(mahogany, x, y, z, w, h, 0.07);
    panel(color, x, y, z + 0.035, w - 0.061, h - 0.057, 0.052);
    panel(oak, x, y + 0.016, z + 0.061, w - 0.133, 0.023, 0.011);
    button(copper, x, y, z + 0.078, 0.067);
    oval(gold, x, y, z + 0.115, 0.047, 0.044, 0.046);
  }
  function seat() {
    slab(mahogany, 4.526, 0.233, 0.819, 3.975, 0.448, 0.811, 0.073);
    slab(chestnut, 4.526, 0.486, 0.816, 4.015, 0.093, 0.859);
    for (let i = 0; i < 4; i++) drawer(3.043 + i * 0.987, 0.276, 1.237, 0.932, 0.33, cedar);
    for (const x of [3.543, 5.516]) {
      slab(lagoon, x, 0.614, 0.848, 1.954, 0.192, 0.814, 0.101);
      slab(straw, x, 0.652, 0.848, 1.962, 0.026, 0.826, 0.106);
      slab(teal, x, 0.694, 0.848, 1.941, 0.076, 0.796, 0.109);
      sheet(30, 12, (u, v) => {
        const dx = (u - 0.5) * 1.87,
          dz = (0.5 - v) * 0.746;
        const tuck = exp(-223 * (sq(abs(dx) - 0.456) + dz * dz));
        const h = 0.736 + 0.052 * (1 - (2 * u - 1) ** 6) * (1 - (2 * v - 1) ** 4) - 0.038 * tuck;
        return [
          x + dx * (1 - 0.023 * (2 * v - 1) ** 6),
          h,
          0.848 + dz,
          jade,
          1 - 0.39 * tuck + 0.036 * sin(54 * dx),
        ];
      });
      for (const s of sides) oval(lagoon, x + s * 0.456, 0.749, 0.845, 0.037, 0.016, 0.037);
    }
    for (const [x, c, s] of [
      [3.127, coral, 1],
      [3.497, gold, 1],
      [6.067, coral, -1],
    ]) {
      at(
        x,
        0.921,
        0.847,
        () => {
          panel(c, 0, 0, 0, 0.511, 0.492, 0.252, 0.133);
          oval(c, 0, 0, 0.091, 0.236, 0.212, 0.093);
          button(ivory, 0, 0, 0.185, 0.039, 0.026);
        },
        s * 0.39,
        -0.391,
        s * 0.178,
      );
    }
    for (let j = 0; j < 3; j++) {
      const x = 4.911 + j * 0.017;
      at(
        x,
        0.818 + j * 0.079,
        0.972,
        () => {
          slab([wine, pine, brass][j], 0, 0, 0, 0.504, 0.076, 0.341);
          box(ivory, 0.011, 0, 0.008, 0.482, 0.041, 0.341);
        },
        j * 0.194 - 0.132,
      );
    }
    pot(4.278, 1.161, 0.698, 0.123, coral);
    tuft(4.278, 1.298, 0.698, 0.164, 10);
    finish("Reading seat, field guides and sample drawers");
  }

  // Six distinct faces on each crystal. Shift the termination off axis
  // and tint individual faces so the facets still read at field scale.
  function quartz(x, y, z, r, h, c, lean = 0) {
    at(
      x,
      y,
      z,
      () => {
        const face = (i) => [cos((tau * i) / 6) * r, sin((tau * i) / 6) * r];
        for (let i = 0; i < 6; i++) {
          const [a, b] = face(i),
            [u, v] = face(i + 1);
          const t = 0.82 * h,
            k = [1.14, 0.76, 1.25, 0.77, 1, 0.68][i];
          const s = point(a, 0, b, a + u, 0, b + v, c, 0.41 * k);
          point(a, t, b, a + u, 0, b + v, c, k);
          point(u, t, v, a + u, 0, b + v, c, k);
          point(u, 0, v, a + u, 0, b + v, c, 0.41 * k);
          quad(s, s + 1, s + 2, s + 3);
          const m = new T.Vector3(0.18 * r - a, h - t, -b).cross(new T.Vector3(u - a, 0, v - b));
          point(a, t, b, ...m, c, k);
          point(0.18 * r, h, 0, ...m, mix(c, porcelain, 0.63), k);
          point(u, t, v, ...m, c, k);
          indices.push(s + 4, s + 5, s + 6);
        }
      },
      0,
      0,
      lean,
    );
  }

  // A rough basalt shell, concentric veins and a hollow of amethyst teeth.
  // The same seam runs through the specimen being split on the table.
  function geode(x, y, z, size, pitch) {
    at(
      x,
      y,
      z,
      () => {
        const layers = [
          [0.21, -0.67, ink],
          [0.79, -0.48, navy],
          [1, -0.187, steel],
          [0.973, -0.059, 0x748095],
          [0.899, 0, 0xd09672],
          [0.841, 0.024, straw],
          [0.781, 0.029, ivory],
          [0.728, 0.028, 0x8685de],
          [0.663, 0.023, lilac],
          [0.571, -0.016, violet],
          [0.414, -0.139, 0x46347a],
          [0.1, -0.306, ink],
        ];
        sheet(26, layers.length - 1, (u, v, i, j) => {
          const a = u * tau,
            [radius, d, c] = layers[j];
          const r = radius * (0.97 + 0.058 * sin(3 * a) + 0.052 * cos(5 * a) + 0.022 * sin(13 * a));
          return [r * cos(a), r * 0.93 * sin(a), d + 0.033 * cos(6 * a) * r, c, i % 2 ? 0.87 : 1.14];
        });
        button(ink, 0, 0, -0.318, 0.114, 0.049);
        for (let i = 0; i < 12; i++) {
          const a = (i * tau) / 12;
          at(
            0,
            0,
            0,
            () => quartz(0, -0.562, -0.085, 0.133, 0.193 + random() * 0.26, i % 2 ? lilac : 0x9464ed, 0.17),
            0,
            0.484,
            a,
          );
        }
      },
      0,
      pitch,
      0,
      size,
    );
  }

  function specimens() {
    const x = 0.513;
    slab(plum, x, 0.119, 0.812, 1.789, 0.236, 0.806, 0.069);
    slab(mahogany, x, 0.422, 0.818, 1.907, 0.536, 0.847);
    for (const u of [0.056, 0.969]) drawer(u, 0.433, 1.247, 0.884, 0.434, cedar);
    slab(chestnut, x, 0.732, 0.818, 1.981, 0.126, 0.941, 0.066);
    panel(pine, x, 1.478, 0.544, 1.906, 1.461, 0.216, 0.065);
    for (const u of [-0.389, 1.418]) {
      slab(cedar, u, 1.449, 0.874, 0.13, 1.393, 0.802);
      slab(oak, u, 1.443, 1.276, 0.063, 1.374, 0.059);
    }
    for (const y of [1.217, 2.099]) {
      slab(mahogany, x, y, 0.93, 1.866, 0.093, 0.634);
      slab(maple, x, y + 0.022, 1.247, 1.843, 0.036, 0.041);
    }
    slab(cedar, x, 2.18, 0.856, 1.99, 0.126, 0.922, 0.067);
    slab(oak, x, 2.265, 0.865, 2.021, 0.068, 0.924, 0.069);
    books(-0.297, 0.797, 1.171, [teal, coral, lagoon, navy, brass, wine, mint]);
    for (const u of [0.593, 1.071]) {
      slab(chestnut, u, 0.951, 0.927, 0.439, 0.294, 0.417);
      panel(copper, u, 0.949, 1.136, 0.233, 0.136, 0.037);
      panel(straw, u, 0.954, 1.159, 0.186, 0.085, 0.023);
      slab(cedar, u, 1.106, 0.927, 0.452, 0.051, 0.446);
    }
    slab(oak, 0.434, 1.292, 0.972, 0.766, 0.061, 0.449);
    geode(0.438, 1.657, 1.085, 0.388, -0.468);
    for (const [u, c] of [
      [-0.106, 0x6cfcf4],
      [1.062, 0xff9b2e],
    ]) {
      disc(brass, u, 1.297, 1.015, 0.182, 0.061);
      for (let i = -1; i <= 1; i++)
        quartz(
          u + i * 0.081,
          1.324,
          1.034 - abs(i) * 0.039,
          0.086,
          i ? 0.279 + 0.118 * random() : 0.487,
          c,
          -i * 0.272,
        );
    }
    // Low rails retain the stones. Each little specimen card is canted
    // towards the visitor, with a colour chip matching the adjacent find.
    for (const [u, c] of [
      [-0.106, jade],
      [0.438, violet],
      [1.062, brass],
    ]) {
      at(
        u,
        1.317,
        1.202,
        () => {
          panel(mahogany, 0, 0, 0, 0.211, 0.127, 0.032);
          box(ivory, 0, 0, 0.019, 0.181, 0.097, 0.016);
          box(c, -0.049, 0, 0.03, 0.049, 0.059, 0.009);
          box(plum, 0.024, 0, 0.03, 0.067, 0.016, 0.008);
        },
        0,
        -0.64,
      );
    }
    sheet(
      24,
      9,
      (u, v) => [
        x + (u - 0.5) * 1.917,
        2.303,
        0.87 + (0.5 - v) * 0.846,
        oak,
        1 + 0.07 * sin(v * 41 + u) + 0.05 * cos(12 * u + 3 * v),
      ],
      [0, 1, 0],
    );
    pot(0.017, 2.303, 0.837, 0.19, poppy);
    tuft(0.017, 2.514, 0.837, 0.313, 16);
    ivy(
      [
        [0.009, 2.506, 0.863],
        [-0.19, 2.504, 1.103],
        [-0.287, 2.34, 1.335],
        [-0.352, 2.064, 1.337],
        [-0.286, 1.792, 1.324],
      ],
      10,
    );
    for (let j = 0; j < 3; j++)
      at(
        0.884,
        2.356 + j * 0.106,
        0.913,
        () => {
          slab([pine, coral, lagoon][j], 0, 0, 0, 0.624, 0.104, 0.44);
          box(ivory, 0.019, 0, 0.023, 0.591, 0.061, 0.428);
        },
        j * 0.212,
      );
    // A polished malachite slice on the field guides. Offset the eye of
    // each successive vein towards the narrow end of the stone.
    at(
      0.884,
      2.62,
      0.913,
      () => {
        slab(mahogany, 0, 0.022, 0, 0.39, 0.044, 0.219);
        for (const s of sides) rod(brass, 0.016, [s * 0.132, 0.03, 0.051], [s * 0.132, 0.153, 0.058]);
        at(
          0,
          0.158,
          0,
          () => {
            const bands = [
              [0.07, -0.066, ink],
              [0.91, -0.065, ink],
              [1, -0.026, steel],
              [0.97, 0.012, brass],
              [0.9, 0.023, straw],
              [0.83, 0.024, pine],
              [0.69, 0.025, jade],
              [0.6, 0.026, mint],
              [0.51, 0.027, lagoon],
              [0.34, 0.028, pine],
              [0.26, 0.029, jade],
              [0.19, 0.03, mint],
              [0.08, 0.031, pine],
            ];
            const back = pos.length / 3;
            sheet(22, bands.length - 1, (u, v, i, j) => {
              const a = u * tau,
                [r, z, c] = bands[j];
              const w = r * (1 + 0.084 * sin(3 * a) + 0.066 * cos(5 * a));
              return [
                0.259 * w * cos(a) - 0.068 * (1 - r),
                0.184 * w * sin(a),
                z,
                c,
                1 + 0.22 * sin(a + 0.6),
              ];
            });
            const front = back + 23 * (bands.length - 1);
            for (let i = 1; i < 21; i++) {
              indices.push(back, back + i + 1, back + i, front, front + i, front + i + 1);
            }
          },
          0,
          -0.89,
        );
      },
      0.22,
    );
    // Recessed warm strip under the top rail.
    slab(brass, x, 2.044, 1.139, 1.62, 0.036, 0.112);
    box(0xffefac, x, 2.02, 1.143, 1.534, 0.02, 0.078);
    finish("Mineral cabinet • amethyst, citrine and beryl");
  }

  function television() {
    // The curved CRT and its twin antennae sit in the single bay between
    // the cabinet and seat. Both controls face the approach from row two.
    at(
      2.023,
      0,
      0.877,
      () => {
        slab(pine, 0, 0.144, 0, 0.826, 0.23, 0.734);
        slab(lagoon, 0, 0.383, 0, 0.886, 0.472, 0.764);
        panel(navy, 0, 0.379, 0.386, 0.792, 0.366, 0.043);
        books(-0.345, 0.206, 0.43, [poppy, wine, ivory, teal, coral, brass, lagoon]);
        slab(oak, 0, 0.624, 0, 0.921, 0.104, 0.833);
        panel(mahogany, 0, 1.053, -0.018, 0.933, 0.774, 0.712, 0.11);
        panel(cedar, 0, 1.053, 0.334, 0.944, 0.782, 0.14, 0.103);
        panel(ink, -0.076, 1.068, 0.404, 0.716, 0.621, 0.072, 0.105);
        panel(steel, -0.076, 1.068, 0.441, 0.666, 0.578, 0.029, 0.081);
        sheet(16, 12, (u, v) => {
          const x = u * 2 - 1,
            y = v * 2 - 1;
          const shine =
            exp(-sq((x - 0.51 * y + 0.57) * 5)) * 0.26 + 0.71 * exp(-sq((x - 0.51 * y - 0.089) * 12));
          const glass = mix(0x121e39, 0x518796, v * v).lerp(new T.Color(0xbaf3d5), shine * 0.49);
          return [
            -0.076 + 0.312 * x * (1 - 0.106 * y ** 6),
            1.067 + 0.263 * y * (1 - 0.117 * x ** 6),
            0.459 + 0.044 * (1 - x * x) * (1 - y * y),
            glass,
          ];
        });
        for (const y of [1.125, 1.302]) {
          button(ink, 0.354, y, 0.417, 0.073);
          button(brass, 0.354, y, 0.446, 0.053, 0.047);
          box(ivory, 0.354, y + 0.026, 0.474, 0.014, 0.036, 0.01);
        }
        for (let i = 0; i < 4; i++) panel(plum, 0.347, 0.796 + i * 0.059, 0.412, 0.117, 0.023, 0.018);
        oval(poppy, -0.31, 0.717, 0.413, 0.021);
        oval(pine, 0, 1.424, -0.094, 0.141, 0.096, 0.137);
        for (const s of sides) {
          const tip = [s * 0.346, 1.759 + (s + 1) * 0.039, -0.159];
          rod(silver, 0.014, [0, 1.483, -0.094], tip);
          oval(brass, ...tip, 0.036);
        }
      },
      0.054,
    );
    finish("Valve television on the tape shelf");
  }

  function plaque() {
    // Enamel hammer badge like the workshop next door, with a cracked
    // stone, two impact rays and a short leather grip on the handle.
    at(
      2.163,
      2.32,
      0.462,
      () => {
        button(mahogany, 0, 0, -0.041, 0.537, 0.174, 32);
        button(cedar, 0, 0, 0.066, 0.496, 0.069, 32);
        button(pine, 0, 0, 0.109, 0.433, 0.022, 32);
        arc(gold, 0, 0, 0.112, 0.452, 0.027, 0, tau, 32);
        for (let j = 0; j < 8; j++)
          oval(straw, 0.46 * cos((j * PI) / 4), 0.46 * sin((j * PI) / 4), 0.132, 0.021);
        at(
          -0.044,
          0.034,
          0.158,
          () => {
            rod(maple, 0.043, [0, -0.451, 0], [0, 0.239, 0], 10);
            rod(poppy, 0.058, [0, -0.439, 0], [0, -0.171, 0], 10);
            for (let i = 0; i < 3; i++) disc(wine, 0, -0.406 + i * 0.066, 0, 0.061, 0.021, 10);
            disc(brass, 0, -0.458, 0, 0.067, 0.037);
            panel(steel, 0, 0.211, 0, 0.596, 0.164, 0.126, 0.035);
            panel(silver, -0.053, 0.243, 0.064, 0.452, 0.073, 0.03, 0.025);
            for (const s of sides) panel(silver, s * 0.283, 0.212, 0, 0.082, 0.226, 0.156);
            panel(copper, 0, 0.212, 0.081, 0.139, 0.198, 0.045);
            button(straw, 0, 0.212, 0.113, 0.035);
          },
          0,
          0,
          -0.734,
        );
        inlay(gold, 0.144, [
          [0.127, -0.306],
          [0.091, -0.127],
          [0.192, -0.207],
          [0.245, -0.091],
          [0.334, -0.169],
          [0.233, -0.321],
        ]);
        inlay(ink, 0.148, [
          [0.214, -0.251],
          [0.213, -0.137],
          [0.174, -0.19],
        ]);
        inlay(ivory, 0.147, [
          [0.257, -0.071],
          [0.369, 0.023],
          [0.383, -0.032],
        ]);
      },
      0,
      -0.197,
    );
    finish("Rock Smash enamel badge");
  }

  function kettle(x, y, z) {
    at(
      x,
      y,
      z,
      () => {
        turn(
          poppy,
          0,
          0,
          0,
          [
            [0.096, 0.008],
            [0.189, 0.009],
            [0.227, 0.041],
            [0.241, 0.146],
            [0.214, 0.226],
            [0.162, 0.283],
            [0.101, 0.303],
          ],
          18,
        );
        disc(wine, 0, 0.018, 0, 0.182, 0.028);
        disc(gold, 0, 0.292, 0, 0.158, 0.028);
        oval(coral, 0, 0.306, 0, 0.152, 0.052, 0.152);
        oval(ink, 0, 0.371, 0, 0.047, 0.044, 0.047);
        bend(
          poppy,
          0.049,
          [
            [-0.178, 0.093, 0],
            [-0.284, 0.152, 0],
            [-0.314, 0.261, 0],
            [-0.365, 0.309, 0],
          ],
          8,
        );
        oval(brass, -0.371, 0.311, 0, 0.059, 0.027, 0.063);
        arc(pine, 0, 0.236, 0, 0.216, 0.022, 0, PI, 16);
        arc(ink, 0, 0.236, 0, 0.216, 0.044, 0.834, 1.474, 9);
        for (const s of sides) button(brass, s * 0.211, 0.211, 0.019, 0.044);
        oval(0xffaf74, -0.121, 0.206, 0.186, 0.037, 0.049, 0.017);
      },
      0.22,
    );
  }
  function sink() {
    // Four lengths of stone around an open, recessed basin.
    slab(plum, 8, 0.127, 0.833, 2.807, 0.237, 0.757, 0.039);
    slab(mahogany, 8, 0.469, 0.819, 2.888, 0.721, 0.809, 0.044);
    for (let i = 0; i < 3; i++) drawer(7.031, 0.288 + 0.227 * i, 1.237, 0.877, 0.216, chestnut);
    for (const [x, w] of [
      [7.779, 0.453],
      [8.256, 0.453],
      [8.976, 0.943],
    ]) {
      panel(cedar, x, 0.514, 1.233, w, 0.627, 0.078);
      panel(chestnut, x, 0.5, 1.275, w - 0.077, 0.512, 0.024);
      panel(cedar, x, 0.498, 1.289, w - 0.149, 0.435, 0.021);
      const u = x > 8.5 ? x : x + (x < 8 ? 0.123 : -0.123);
      button(copper, u, 0.694, 1.299, 0.073);
      oval(gold, u, 0.694, 1.358, 0.046, 0.057, 0.044);
    }
    slab(mint, 7.027, 0.886, 0.848, 0.965, 0.117, 0.926);
    slab(mint, 8.976, 0.886, 0.848, 0.989, 0.117, 0.926);
    slab(silver, 8, 0.861, 0.847, 1.096, 0.117, 0.676);
    slab(steel, 8, 0.92, 0.897, 0.849, 0.036, 0.606, 0.095);
    slab(lagoon, 8, 0.932, 0.897, 0.791, 0.021, 0.534, 0.097);
    slab(teal, 8, 0.945, 0.898, 0.681, 0.013, 0.39, 0.1);
    disc(pine, 8.124, 0.955, 0.972, 0.071, 0.012);
    for (const [x, z, w, d] of [
      [7.542, 0.844, 0.137, 0.927],
      [8.454, 0.844, 0.137, 0.927],
      [8, 0.493, 0.906, 0.226],
      [8, 1.247, 0.906, 0.143],
    ])
      slab(porcelain, x, 0.939, z, w, 0.112, d);
    disc(pine, 8, 0.999, 0.522, 0.084, 0.069);
    bend(
      silver,
      0.043,
      [
        [8, 1.015, 0.522],
        [8, 1.294, 0.522],
        [8, 1.387, 0.621],
        [8, 1.387, 0.766],
        [8, 1.304, 0.869],
        [8, 1.223, 0.869],
      ],
      14,
    );
    disc(steel, 8, 1.231, 0.869, 0.055, 0.057);
    for (const s of sides) {
      disc(silver, 8 + s * 0.241, 1.016, 0.511, 0.049, 0.088);
      slab(s === 1 ? poppy : teal, 8 + s * 0.258, 1.079, 0.511, 0.166, 0.049, 0.082);
    }
    disc(ink, 8.988, 0.956, 0.906, 0.31, 0.029, 20);
    disc(steel, 8.988, 0.973, 0.906, 0.269, 0.023, 20);
    kettle(8.988, 0.991, 0.906);
    pot(6.926, 0.946, 0.812, 0.16, lagoon);
    tuft(6.926, 1.121, 0.812, 0.213, 14);
    for (let j = 0; j < 3; j++)
      turn(
        ivory,
        7.249,
        0.956 + 0.044 * j,
        1.088,
        [
          [0.039, 0],
          [0.084, 0.011],
          [0.146, 0.057],
          [0.148, 0.069],
          [0.127, 0.068],
          [0.059, 0.027],
          [0.016, 0.024],
        ],
        12,
      );
    // Woven tea towel folded over the edge of the sink.
    sheet(14, 12, (u, v, i, j) => {
      const a = sin(5 * PI * u),
        t = max(0, v - 0.72);
      return [
        8.461 + 0.358 * u,
        0.568 + 0.611 * min(0.72, v) + 0.016 * a,
        1.357 - 0.92 * t + 0.022 * a,
        i === 2 || i === 12 || j === 2 ? ivory : teal,
      ];
    });
    finish("Porcelain sink and whistling kettle");
  }

  function kitchenShelf() {
    for (const x of [7.535, 9.169]) {
      panel(mahogany, x, 2.202, 0.366, 0.109, 0.595, 0.146);
      rod(brass, 0.042, [x, 1.958, 0.415], [x, 2.358, 0.849]);
    }
    slab(cedar, 8.347, 2.405, 0.628, 2.207, 0.115, 0.623);
    slab(maple, 8.347, 2.429, 0.932, 2.164, 0.058, 0.047);
    rod(pine, 0.029, [7.569, 2.285, 0.645], [9.214, 2.285, 0.645]);
    for (const [i, c] of [teal, coral, ivory].entries()) {
      const x = 7.56 + 0.313 * i;
      turn(c, x, 2.463, 0.691, [
        [0.083, 0.001],
        [0.119, 0.028],
        [0.119, 0.267],
        [0.099, 0.307],
        [0.07, 0.315],
      ]);
      disc(chestnut, x, 2.786, 0.691, 0.124, 0.044);
      oval(gold, x, 2.826, 0.691, 0.039);
      panel(i < 2 ? ivory : lagoon, x, 2.637, 0.802, 0.136, 0.094, 0.019);
      button(i < 2 ? cedar : gold, x, 2.639, 0.816, 0.024, 0.012, 8);
    }
    pot(8.965, 2.464, 0.722, 0.166, lagoon);
    tuft(8.965, 2.648, 0.722, 0.304, 16);
    ivy(
      [
        [8.929, 2.651, 0.809],
        [9.161, 2.682, 1.004],
        [9.302, 2.417, 1.058],
        [9.277, 2.216, 1.076],
        [9.376, 1.997, 1.076],
      ],
      9,
    );
    for (const [x, r, h] of [
      [7.733, 0.189, 0.471],
      [8.326, 0.3, 0.526],
      [8.952, 0.227, 0.613],
    ]) {
      const y = 2.285 - h;
      arc(brass, x, 2.255, 0.648, 0.064, 0.013, 0, tau, 10);
      panel(mahogany, x, (y + 2.206) / 2, 0.658, 0.078, 2.206 - y, 0.061);
      button(copper, x, y, 0.659, r, 0.178, 20);
      arc(gold, x, y, 0.748, r - 0.015, 0.023, 0, tau, 20);
      button(cedar, x, y, 0.758, r * 0.786, 0.02, 20);
      button(brass, x, y, 0.768, r * 0.589, 0.01, 20);
    }
    finish("Copper pans and a high herb shelf");
  }

  function icebox() {
    at(9.974, 0, 0.809, () => {
      slab(pine, 0, 0.122, 0, 0.85, 0.226, 0.783);
      slab(teal, 0, 1.164, -0.023, 0.963, 2.064, 0.839, 0.124);
      panel(pine, 0, 1.165, 0.384, 0.93, 1.966, 0.147, 0.098);
      for (const [y, h, grip] of [
        [0.851, 1.315, 1.211],
        [1.859, 0.642, 1.833],
      ]) {
        panel(0x60cfb7, 0, y, 0.435, 0.971, h, 0.204, 0.107);
        for (const s of sides) {
          panel(steel, 0.468, y + s * (h / 2 - 0.134), 0.409, 0.051, 0.151, 0.08);
          button(steel, -0.335, grip + 0.115 * s, 0.538, 0.057);
        }
        bend(
          silver,
          0.031,
          [
            [-0.335, grip - 0.114, 0.553],
            [-0.335, grip - 0.09, 0.607],
            [-0.335, grip + 0.093, 0.607],
            [-0.335, grip + 0.114, 0.553],
          ],
          7,
        );
      }
      panel(lagoon, 0.159, 1.961, 0.549, 0.308, 0.117, 0.032, 0.057);
      panel(straw, 0.159, 1.961, 0.569, 0.206, 0.031, 0.016);
      // Pinned stratigraphic sketch and two little gemstone magnets.
      at(
        0.083,
        0.961,
        0.552,
        () => {
          panel(ivory, 0, 0, 0, 0.414, 0.535, 0.021);
          for (let i = 0; i < 4; i++)
            sheet(
              8,
              1,
              (u, v) => {
                const x = (u - 0.5) * 0.358,
                  t = -0.155 + 0.058 * (i + v) + 0.024 * sin(u * 5) + 0.096 * u;
                return [x, t, 0.019, [plum, cedar, oak, teal][i]];
              },
              [0, 0, 1],
            );
          box(steel, -0.085, -0.196, 0.019, 0.153, 0.018, 0.012);
          button(wine, 0.091, 0.244, 0.026, 0.062);
          oval(poppy, 0.091, 0.244, 0.057, 0.058, 0.058, 0.035);
        },
        0,
        0,
        -0.119,
      );
      for (const [x, y, c] of [
        [-0.13, 1.773, lilac],
        [0.283, 1.421, gold],
      ]) {
        at(x, y, 0.573, () => panel(c, 0, 0, 0, 0.119, 0.119, 0.064), 0, 0, 0.785);
        button(ivory, x + 0.02, y + 0.023, 0.609, 0.019, 0.011);
      }
      turn(
        cedar,
        0,
        2.195,
        0,
        [
          [0.089, 0],
          [0.164, 0.012],
          [0.277, 0.069],
          [0.324, 0.166],
          [0.307, 0.194],
          [0.277, 0.179],
          [0.173, 0.061],
          [0.041, 0.044],
        ],
        16,
      );
      for (let i = 0; i < 5; i++) {
        const x = 0.186 * cos((tau * i) / 5),
          z = 0.185 * sin((tau * i) / 5);
        oval(i % 2 ? poppy : gold, x, 2.368, z, 0.105);
        oval(0x429f45, x + 0.02, 2.464, z, 0.054, 0.023, 0.03);
      }
      oval(coral, 0, 2.411, 0, 0.115);
    });
    finish("Enamel icebox and strata study");
  }

  function table() {
    // The ROM draws four chairs on passable cells (22b/22c). Tuck their
    // curved backs into the table's two solid columns, clear of local 1.
    for (const s of sides)
      for (const d of sides) {
        at(
          s * 0.649,
          0,
          d * 0.399,
          () => {
            slab(cedar, 0, 0.422, 0, 0.578, 0.103, 0.434, 0.089);
            slab(wine, 0, 0.479, 0, 0.564, 0.087, 0.413, 0.105);
            slab(poppy, 0, 0.527, 0, 0.554, 0.084, 0.407, 0.108);
            for (const a of sides) {
              for (const b of sides)
                rod(mahogany, 0.036, [a * 0.212, 0.018, b * 0.17], [a * 0.192, 0.41, b * 0.15]);
              bend(
                chestnut,
                0.037,
                [
                  [a * 0.204, 0.338, 0.16],
                  [a * 0.216, 0.54, 0.166],
                  [a * 0.232, 0.807, 0.188],
                  [a * 0.215, 0.935, 0.176],
                ],
                7,
              );
            }
            panel(mahogany, 0, 0.876, 0.173, 0.513, 0.281, 0.125, 0.088);
            panel(poppy, 0, 0.879, 0.176, 0.467, 0.238, 0.148, 0.09);
            panel(coral, 0, 0.909, 0.176, 0.449, 0.173, 0.154, 0.083);
            button(straw, 0, 0.881, 0.259, 0.03, 0.012, 8);
            bend(
              maple,
              0.021,
              [
                [-0.21, 0.948, 0.163],
                [-0.145, 0.993, 0.208],
                [0, 1.014, 0.213],
                [0.145, 0.993, 0.208],
                [0.21, 0.948, 0.163],
              ],
              8,
            );
          },
          s * half,
        );
        turn(
          mahogany,
          s * 0.477,
          0.011,
          d * 0.719,
          [
            [0.079, 0],
            [0.092, 0.058],
            [0.065, 0.129],
            [0.055, 0.39],
            [0.091, 0.481],
            [0.096, 0.588],
            [0.08, 0.697],
          ],
          10,
        );
        disc(brass, s * 0.477, 0.15, d * 0.719, 0.066, 0.05, 10);
      }
    slab(mahogany, 0, 0.686, 0, 1.161, 0.193, 1.477, 0.079);
    slab(chestnut, 0, 0.773, 0, 1.311, 0.111, 1.641, 0.114);
    slab(maple, 0, 0.841, 0, 1.365, 0.103, 1.692, 0.123);
    slab(cedar, 0, 0.893, 0, 1.278, 0.019, 1.606, 0.092);
    slab(straw, 0, 0.902, 0, 1.234, 0.016, 1.568, 0.08);
    slab(oak, 0, 0.909, 0, 1.189, 0.016, 1.526, 0.078);
    for (let j = 0; j < 4; j++) {
      const z = -0.622 + j * 0.387;
      sheet(
        13,
        1,
        (u, v) => [u * 1.086 - 0.543, 0.92, z - 0.015 * v + 0.018 * sin(6 * u + j), maple],
        [0, 1, 0],
      );
    }
    // A recessed oilcloth pad with brass pins on all four corners.
    slab(pine, 0, 0.931, -0.237, 1.138, 0.019, 0.968, 0.063);
    sheet(17, 14, (u, v) => [(u - 0.5) * 1.072, 0.949, -0.237 + (0.5 - v) * 0.904, lagoon], [0, 1, 0]);
    for (const s of sides)
      for (const d of sides) disc(brass, s * 0.499, 0.952, -0.237 + d * 0.416, 0.018, 0.009, 8);
  }

  function splitter() {
    // Bench splitter. The front crank shares an axle with the eccentric
    // which bears down on the guided chisel. Maximum height is at the rim.
    at(
      0.137,
      0.949,
      -0.364,
      () => {
        slab(ink, 0, 0.029, 0, 0.754, 0.061, 0.463, 0.058);
        slab(poppy, 0, 0.076, 0, 0.727, 0.062, 0.449, 0.056);
        slab(steel, -0.134, 0.126, 0.046, 0.338, 0.049, 0.282);
        for (const x of [-0.276, 0.269]) {
          slab(wine, x, 0.251, -0.129, 0.116, 0.348, 0.146);
          slab(poppy, x, 0.239, -0.112, 0.084, 0.302, 0.172);
          slab(coral, x, 0.115, -0.105, 0.156, 0.073, 0.196);
          button(brass, x, 0.124, 0.005, 0.028, 0.016, 8);
        }
        slab(wine, 0, 0.427, -0.109, 0.692, 0.145, 0.203, 0.043);
        slab(poppy, 0, 0.466, -0.109, 0.679, 0.094, 0.214, 0.045);
        disc(brass, -0.122, 0.411, 0.079, 0.091, 0.126);
        slab(copper, -0.122, 0.423, 0.012, 0.161, 0.08, 0.213);
        disc(silver, -0.122, 0.32, 0.079, 0.042, 0.161, 10);
        turn(
          steel,
          -0.122,
          0.214,
          0.079,
          [
            [0.006, 0],
            [0.061, 0.066],
            [0.062, 0.107],
            [0.038, 0.122],
          ],
          8,
        );
        for (const s of sides)
          quartz(-0.122 + s * 0.046, 0.15, 0.086, 0.064, 0.081, s === 1 ? lilac : violet, -s * 0.69);
        button(ink, 0.175, 0.428, 0.042, 0.076, 0.292);
        button(brass, 0.057, 0.43, 0.092, 0.087, 0.065);
        button(copper, 0.175, 0.409, 0.127, 0.142, 0.046, 16);
        button(pine, 0.175, 0.412, 0.155, 0.097, 0.039, 16);
        at(0.175, 0.428, 0.202, () => {
          arc(wine, 0, 0, -0.014, 0.192, 0.032);
          arc(gold, 0, 0, 0.01, 0.192, 0.024);
          for (let i = 0; i < 6; i++) {
            const a = (i * tau) / 6;
            rod(brass, 0.015, [0, 0, 0], [0.185 * cos(a), 0.185 * sin(a), 0], 6);
          }
          button(ink, 0, 0, 0.009, 0.069, 0.102);
          button(gold, 0, 0, 0.072, 0.048, 0.039, 8);
          button(brass, 0.154, -0.121, 0.049, 0.031, 0.104);
          button(wine, 0.154, -0.121, 0.118, 0.044, 0.096, 10);
          button(coral, 0.154, -0.121, 0.163, 0.038, 0.018);
        });
      },
      -0.079,
    );
  }

  function notebook() {
    // Stitched survey journal. Draw the mineral section and observations
    // directly on the bowed pages, following the fall into the binding.
    at(
      -0.122,
      0.921,
      0.476,
      () => {
        slab(wine, 0, 0.024, 0, 0.769, 0.046, 0.489, 0.033);
        box(brass, 0, 0.052, 0.009, 0.042, 0.022, 0.475);
        for (const s of sides) {
          slab(ivory, 0.184 * s, 0.066, 0, 0.349, 0.057, 0.444);
          const page = (u) => 0.098 + 0.025 * sin(u * PI) - 0.009 * u;
          sheet(10, 2, (u, v) => {
            const t = s < 0 ? 1 - u : u;
            return [s * (0.011 + 0.353 * t), page(t), 0.224 * (1 - 2 * v), porcelain];
          });
          if (s === 1) {
            for (let j = 0; j < 7; j++)
              sheet(
                6,
                1,
                (u, v) => {
                  const t = 0.088 + (0.66 + 0.19 * cos(13 * j)) * u;
                  return [
                    0.011 + 0.353 * t,
                    page(t) + 0.006,
                    -0.157 + 0.052 * j - v * (j ? 0.012 : 0.023),
                    j ? steel : poppy,
                  ];
                },
                [0, 1, 0],
              );
          } else {
            for (const [j, c] of [navy, teal, brass, lilac, violet].entries()) {
              sheet(
                14,
                1,
                (u, v) => {
                  const r = (0.142 - 0.026 * j - 0.029 * v) * (0.94 + 0.07 * cos(5 * u * tau));
                  const t = 0.487 + (r * cos(tau * u)) / 0.353;
                  return [-0.011 - 0.353 * t, page(t) + 0.004 + j * 0.002, -0.038 + sin(tau * u) * r, c];
                },
                [0, 1, 0],
              );
            }
            box(pine, -0.182, 0.13, 0.136, 0.194, 0.009, 0.018);
          }
        }
        box(poppy, 0.056, 0.079, 0.251, 0.043, 0.012, 0.127);
      },
      0.146,
    );
    at(
      0.398,
      0.961,
      0.419,
      () => {
        rod(gold, 0.023, [0, 0, -0.249], [0, 0, 0.207], 6);
        rod(cedar, 0.015, [0, 0, 0.207], [0, 0, 0.254], 6);
        oval(ink, 0, 0, 0.252, 0.012);
        rod(poppy, 0.025, [0, 0, -0.24], [0, 0, -0.287], 6);
        oval(coral, 0, 0, -0.287, 0.025, 0.025, 0.012);
        rod(silver, 0.026, [0, 0, -0.249], [0, 0, -0.212], 6);
      },
      -0.33,
    );
  }

  function bench() {
    at(deskX, 0, deskZ, () => {
      table();
      splitter();
      slab(mahogany, -0.298, 0.977, 0.007, 0.386, 0.058, 0.227);
      geode(-0.312, 1.086, 0.036, 0.177, -0.914);
      for (const [x, z, c, h] of [
        [-0.018, 0.123, lilac, 0.097],
        [0.054, 0.061, steel, 0.072],
        [0.143, 0.116, violet, 0.128],
      ])
        quartz(x, 0.953, z, 0.051, h, c, -0.371);
      // Brass hand lens with a blue reflection on the glass.
      at(
        0.352,
        0.99,
        0.048,
        () => {
          arc(gold, 0, 0, 0, 0.112, 0.016, 0, tau, 16);
          button(0x79d4de, 0, 0, 0, 0.098, 0.012, 16);
          inlay(0xf4ffff, 0.011, [
            [-0.074, 0.021],
            [-0.019, 0.084],
            [0.029, 0.078],
            [-0.065, -0.021],
          ]);
          rod(mahogany, 0.026, [0.078, -0.078, 0], [0.226, -0.226, 0], 8);
          oval(brass, 0.23, -0.23, 0, 0.027);
        },
        -0.212,
        -half,
        0.317,
      );
      notebook();
    });
    finish("Rock splitter, hand lens and field journal");
  }

  // Short-range occlusion is evaluated once by the offline compiler. Sample
  // in room space so two different objects can shadow each other's joinery.
  // The phone only receives the shaded vertex colours.
  function finishLight() {
    const density = 32,
      width = 400,
      height = 128,
      depth = 288;
    const stride = width * height;
    const grid = new Uint8Array(stride * depth);
    const offset = new T.Vector3(40, 6, 16);
    const cell = (x, y, z) => floor(x) + width * floor(y) + stride * floor(z);
    const u = new T.Vector3(),
      v = new T.Vector3();
    for (const mesh of root.children) {
      if (!mesh.castShadow) continue;
      const { position: a } = mesh.geometry.attributes,
        ix = mesh.geometry.index.array;
      for (let i = 0; i < ix.length; i += 3) {
        p.fromBufferAttribute(a, ix[i]);
        u.fromBufferAttribute(a, ix[i + 1])
          .sub(p)
          .multiplyScalar(density);
        v.fromBufferAttribute(a, ix[i + 2])
          .sub(p)
          .multiplyScalar(density);
        p.multiplyScalar(density).add(offset);
        const rows = max(1, Math.ceil(v.length() * 1.26)),
          cols = max(1, Math.ceil(u.length() * 1.26));
        for (let j = 0; j <= rows; j++) {
          const f = j / rows,
            x = p.x + f * v.x,
            y = p.y + f * v.y,
            z = p.z + f * v.z;
          if (y < 0) continue;
          for (let k = 0; k <= cols * (1 - f); k++) {
            const t = k / cols;
            grid[cell(x + t * u.x, y + t * u.y, z + t * u.z)] = 1;
          }
        }
      }
    }
    const rays = Array.from({ length: 64 }, (_, i) => {
      const y = (i + 0.5) / 32 - 1,
        r = Math.sqrt(1 - y * y);
      return new T.Vector3(r * cos(i * 2.4), y, r * sin(i * 2.4));
    });
    for (const mesh of root.children) {
      if (!mesh.castShadow) continue;
      const { position, normal, color } = mesh.geometry.attributes;
      for (let i = 0; i < position.count; i++) {
        p.fromBufferAttribute(position, i);
        const { x, y, z } = p;
        if (y < 0) continue;
        n.fromBufferAttribute(normal, i);
        p.multiplyScalar(density).add(offset).addScaledVector(n, 0.94);
        let blocked = 0;
        for (const ray of rays) {
          const weight = ray.dot(n);
          if (weight <= 0) continue;
          for (let j = 1; j < 18; j++) {
            const h = p.y + j * ray.y;
            if (h < offset.y || grid[cell(p.x + j * ray.x, h, p.z + j * ray.z)]) {
              blocked += weight * sq(1 - j / 18);
              break;
            }
          }
        }
        const glass = abs(x - mid) < 0.98 && y > 1.11 && z < 0.574 && z > 0.305;
        const d = min(abs(x - lamps[0]), abs(x - lamps[1]));
        const lamp = sq(d) + sq(y - 2.065) + sq(z - 0.877);
        const glow = (exp(-lamp * 2.1) + 0.25 * exp(-lamp * 0.54)) * (y > 2.255 && lamp < 0.197 ? 0.26 : 1);
        const daylight = exp(-0.96 * sq(x - mid) - 0.7 * sq(y - 2.06) - 0.6 * sq(z - 0.56));
        const value = glass
          ? 1.14
          : (0.94 + 0.102 * n.y + 0.045 * n.z) * (1 - 0.21 * exp(-3 * y)) * (1 - min(0.69, 0.066 * blocked));
        const strip =
          y > 2.035 || x < -0.33 || x > 1.35
            ? 0
            : exp(-14 * sq(z - 1.14) - 5 * sq(y - 2.02) - 9 * sq(max(0, abs(x - 0.513) - 0.67))) *
              max(0, 0.55 + 0.45 * n.y);
        const bounce = glow * 0.83 + daylight * 0.28 + strip * 1.25;
        color.setXYZ(
          i,
          color.getX(i) * value * (1 + bounce) + 0.25 * glow + 0.013 * daylight,
          color.getY(i) * value * (1 + bounce * 0.69) + 0.104 * glow + 0.031 * daylight,
          color.getZ(i) * (0.87 * value + 0.13) * (1 + daylight * 0.29) + 0.012 * glow + 0.043 * daylight,
        );
      }
    }
  }

  shell();
  boards();
  rug();
  threshold();
  window();
  sconces();
  garden();
  seat();
  specimens();
  television();
  plaque();
  sink();
  kitchenShelf();
  icebox();
  bench();
  finishLight();
}
