// InsideOfTruck. All three object events are MOVING_BOX (gfx 113).
// A zero alias keeps their cartridge interactions without spawning townspeople.
export const actors = { 1: 0, 2: 0, 3: 0 };
export const indoor = true;
export const name = "Moving Truck";

export default function truck({ T, root, map, random }) {
  const { PI, sin, cos, exp, abs, hypot, min, max } = Math;
  const smooth = T.MathUtils.smoothstep;
  const between = (a, b) => a + random() * (b - a);
  const pick = (a) => a[Math.floor(random() * a.length)];
  const ink = 0x192337,
    navy = 0x25364a,
    slate = 0x486079,
    steel = 0x8299a3;
  const petrol = 0x236080,
    sea = 0x46a5b2,
    mint = 0x89d8d1,
    ivory = 0xffefd0;
  const walnut = 0x573332,
    cedar = 0x995037,
    amber = 0xe29a4f,
    gold = 0xffbc53;
  const coral = 0xd7472f,
    oxblood = 0x822e31,
    cord = 0xe4b273;
  const sill = map.warps[0].x + 0.5;
  const mid = (map.warps[0].z + map.warps[2].z) / 2;
  const lampX = 1.61;

  // Bake local colour, contact shade and light spills into indexed surfaces.
  // Keep the walkable deck in the field's ground pass for the hero's shadow.
  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 });
  let pos = [],
    nor = [],
    rgb = [],
    ix = [];
  function finish(label, kind = 0) {
    const g = new T.BufferGeometry();
    for (const [k, a] of Object.entries({ position: pos, normal: nor, color: rgb }))
      g.setAttribute(k, new T.Float32BufferAttribute(a, 3));
    g.setIndex(ix);
    const mesh = new T.Mesh(g, material);
    mesh.name = label;
    mesh.userData.fieldMaterial = kind;
    mesh.castShadow = kind === 0;
    mesh.receiveShadow = true;
    root.add(mesh);
    pos = [];
    nor = [];
    rgb = [];
    ix = [];
  }
  const frame = new T.Matrix4(),
    world = new T.Matrix4(),
    normal = new T.Matrix3();
  const pose = new T.Object3D(),
    p = new T.Vector3(),
    n = new T.Vector3(),
    c = new T.Color();
  // Merge the coincident UV seams of the fillets and foliage before scattering.
  function weld(source) {
    const points = [],
      indices = [],
      seen = new Map();
    const vertices = source.attributes.position,
      g = new T.BufferGeometry();
    for (let i = 0; i < (source.index?.count ?? vertices.count); i++) {
      p.fromBufferAttribute(vertices, source.index ? source.index.getX(i) : i);
      const key = p.toArray().join();
      if (!seen.has(key)) {
        seen.set(key, points.length / 3);
        points.push(p.x, p.y, p.z);
      }
      indices.push(seen.get(key));
    }
    g.setAttribute("position", new T.Float32BufferAttribute(points, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    return g;
  }
  const cube = new T.BoxGeometry(),
    bevel = weld(new T.BoxGeometry(1, 1, 1, 3, 3, 3));
  const corners = Array.from({ length: bevel.attributes.position.count }, (_, i) => {
    p.fromBufferAttribute(bevel.attributes.position, i);
    n.set(...[p.x, p.y, p.z].map((v) => (abs(v) > 0.4 ? Math.sign(v) : 0))).normalize();
    bevel.attributes.normal.setXYZ(i, n.x, n.y, n.z);
    return [Math.sign(p.x), Math.sign(p.y), Math.sign(p.z)];
  });
  const disc = new T.CylinderGeometry(1, 1, 1, 16);
  const stud = new T.CylinderGeometry(1, 1, 1, 8);
  const oval = new T.SphereGeometry(0.5, 10, 6);
  const patch = new T.PlaneGeometry();
  function local(x = 0, y = 0, z = 0, yaw = 0) {
    frame.makeRotationY(yaw).setPosition(x, y, z);
  }
  function interior(x, y, z, tint) {
    const warm = 1 / (1 + 2.7 * ((x - lampX) ** 2 + (y - 2.18) ** 2 + (z + 0.49) ** 2));
    const sun = exp(-0.69 * (x - sill) ** 2 - 0.26 * (z - mid) ** 2);
    const bounce = 0.113 + 0.192 * smooth(y, 0, 1.35) + 0.078 * max(0, n.y);
    tint.r *= bounce + 2.48 * warm + 0.61 * sun;
    tint.g *= bounce + 1.02 * warm + 0.6 * sun;
    tint.b *= 0.22 + 0.88 * bounce + 0.16 * warm + 0.53 * sun;
    const halo = 0.83 * warm ** 3.7;
    tint.r += halo;
    tint.g += halo * 0.33;
    tint.b += halo * 0.049;
  }
  let light = interior;
  function place(g, color, x, y, z, w, h, d, yaw = 0, pitch = 0, roll = 0, paint = light) {
    pose.position.set(x, y, z);
    pose.rotation.set(pitch, yaw, roll, "YXZ");
    pose.scale.set(w, h, d);
    pose.updateMatrix();
    world.multiplyMatrices(frame, pose.matrix);
    normal.getNormalMatrix(world);
    const start = pos.length / 3,
      a = g.attributes;
    for (let i = 0; i < a.position.count; i++) {
      p.fromBufferAttribute(a.position, i).applyMatrix4(world);
      n.fromBufferAttribute(a.normal, i).applyNormalMatrix(normal);
      c.set(color);
      if (paint) paint(p.x, p.y, p.z, c, i);
      pos.push(p.x, p.y, p.z);
      nor.push(n.x, n.y, n.z);
      rgb.push(c.r, c.g, c.b);
    }
    if (g.index) for (const i of g.index.array) ix.push(start + i);
    else for (let i = 0; i < a.position.count; i++) ix.push(start + i);
  }
  const bar = (...args) => place(cube, ...args);
  const button = (color, x, y, z, r, depth, angle = PI / 2) =>
    place(r < 0.065 ? stud : disc, color, x, y, z, r, depth, r, 0, angle);
  const print = (color, x, y, z, w, h, angle = 0) => place(patch, color, x, y, z, w, h, 1, 0, 0, angle);
  const top = (color, x, y, z, w, d, yaw = 0) => place(patch, color, x, y, z, w, d, 1, yaw, -PI / 2);
  function soft(color, x, y, z, w, h, d, r = 0.035, yaw = 0, pitch = 0, roll = 0, paint) {
    const a = bevel.attributes;
    r = min(r, w * 0.46, h * 0.46, d * 0.46);
    for (let i = 0; i < a.position.count; i++) {
      const [sx, sy, sz] = corners[i];
      n.fromBufferAttribute(a.normal, i);
      a.position.setXYZ(
        i,
        sx * (w * 0.5 - r) + r * n.x,
        sy * (h * 0.5 - r) + r * n.y,
        sz * (d * 0.5 - r) + r * n.z,
      );
    }
    place(bevel, color, x, y, z, 1, 1, 1, yaw, pitch, roll, paint);
  }

  // Separate moving meshes are tagged for the truck's live Metal uniforms.
  // Broad ash runners. The shutter is raised when control passes to the
  // player. Its bottom seal leaves a blade of white across all three warps.
  const footprints = [];
  const grainRows = [0, 0.038, 0.17, 0.37, 0.56, 0.79, 0.96, 1];
  const columns = 40;
  function deck(x, y, z, tint, i) {
    let dist = min(x + 0.5, z + 0.5, 4.5 - z);
    for (const [u, v, w, d] of footprints)
      dist = min(dist, hypot(max(0, abs(x - u) - w / 2), max(0, abs(z - v) - d / 2)));
    const dx = sill - x,
      beam = z - mid + dx * 0.27;
    const door = 1 - smooth(abs(beam), 1.33 - 0.17 * dx, 1.54 + 0.04 * dx);
    const sun = door * (0.86 * exp(-2.14 * dx) + 0.28 * exp(-0.62 * dx * dx));
    const streak = exp(-20 * (beam - 0.52) ** 2) + 0.6 * exp(-93 * (beam + 0.4) ** 2);
    const pool = exp(-1.6 * (x - 1.66) ** 2 - 1.19 * (z - 0.24) ** 2);
    const grain = 0.94 + 0.045 * sin(x * 4.1 + 17 * z) + 0.037 * sin(63 * z + 1.3 * x);
    const edge = [0.29, 1.19, 1, 1, 1, 1, 0.86, 0.29][Math.floor(i / (columns + 1))];
    const exposure = edge * grain * (1 - 0.96 * exp(-6.6 * dist));
    tint.r = exposure * (tint.r * (0.19 + 0.84 * pool) + sun * (1.09 + 0.86 * streak));
    tint.g = exposure * (tint.g * (0.31 + 0.49 * pool) + sun * (0.79 + 0.81 * streak));
    tint.b = exposure * (tint.b * 0.76 + sun * (0.43 + 0.49 * streak));
  }
  const wood = Array.from({ length: 15 }, () => pick([0x916759, 0x986e56, 0x89665c, 0x835d51]));

  // Rubber gasket, bright sill and a pair of stamped chevrons on the worn lip.
  const flare = new T.PlaneGeometry(1, 1, 12, 18);
  place(flare, ivory, sill - 0.081, 0.007, mid, 0.24, 3.01, 1, 0, -PI / 2, 0, (x, y, z, tint) => {
    const k =
      (0.84 + 1.64 * exp(-370 * (x - sill + 0.049) ** 2)) * (1 - 0.84 * smooth(abs(z - mid), 1.31, 1.52));
    tint.setRGB(k, k * 0.96, k * 0.79);
  });
  for (const z of [0.61, 3.39])
    for (let j = 0; j < 3; j++) top(gold, 3.93 + j * 0.135, 0.005, z, 0.075, 0.19, 0.43);
  for (const x of [3.77, 4.02])
    for (const s of [-1, 1]) {
      top(0xb65b25, x - 0.024, 0.004, mid + s * 0.105, 0.112, 0.292, -s * 0.62);
      top(ivory, x, 0.008, mid + s * 0.106, 0.077, 0.278, -s * 0.62);
    }

  // Recessed pressed steel, hardwood rub rails, anchor rings, coiled webbing.
  soft(navy, 2, 1.23, -0.83, 5.65, 2.76, 0.27, 0.09);
  soft(navy, -0.79, 1.18, 1.91, 0.28, 2.79, 5.51, 0.085);
  bar(navy, 1.98, -0.086, -0.587, 5.42, 0.157, 0.22);
  bar(navy, -0.575, -0.086, 2, 0.165, 0.157, 5.197);
  const lining = new T.PlaneGeometry(1, 1, 2, 12);
  for (let side = 0; side < 2; side++) {
    if (side) local(-0.65, 0, 3.91, PI / 2);
    else local(0, 0, -0.68);
    for (let i = 0; i < 14; i++) {
      const x = -0.5 + (5 * (i + 0.5)) / 14;
      place(lining, i % 3 ? 0x425678 : 0x485d7a, x, 1.27, 0.003, 0.34, 2.5, 1);
      soft(slate, x - 0.161, 1.27, 0.027, 0.054, 2.5, 0.068);
    }
    for (const y of [0.34, 1.32, 2.46]) {
      soft(ink, 2, y - 0.042, 0.067, 5.15, 0.177, 0.106);
      soft(y > 2 ? petrol : 0x95543c, 2, y, 0.099, 5.14, 0.131, 0.094);
      bar(y > 2 ? sea : amber, 2, y + 0.043, 0.147, 5.07, 0.021, 0.019);
      for (const x of [-0.29, 0.87, 2.02, 3.16, 4.28]) button(steel, x, y, 0.157, 0.025, 0.019);
    }
    for (const x of [-0.37, 4.35]) {
      soft(petrol, x, 1.23, 0.112, 0.17, 2.54, 0.23);
      bar(sea, x - 0.04, 1.23, 0.229, 0.044, 2.51, 0.012);
    }
    for (const x of [0.53, 2.43, 3.95]) {
      soft(navy, x, 1.39, 0.155, 0.153, 0.206, 0.061);
      place(new T.TorusGeometry(0.075, 0.016, 5, 12), steel, x, 1.344, 0.21, 1, 1.23, 1);
      button(amber, x, 1.459, 0.203, 0.024, 0.05);
    }
  }
  local();
  for (const s of [-1, 1]) {
    // The posts flare outboard at the threshold, beyond even the backpack
    // when the player hugs the southeast corner and turns towards the cab.
    const z = mid + s * 2.04;
    soft(navy, 4.678, -0.114, z, 0.736, 0.224, 0.827);
    local(0.094, 0, 0);
    soft(navy, 4.818, 0.62, z, 0.231, 1.49, 0.815);
    soft(petrol, 4.816, 0.72, z, 0.263, 1.32, 0.755);
    for (const y of [0.24, 1.15]) {
      soft(steel, 4.814, y, z, 0.292, 0.11, 0.798);
      soft(gold, 4.814, y + 0.05, z, 0.314, 0.058, 0.22);
    }
    const jamb = mid + s * 1.62;
    soft(ink, 4.832, 0.684, jamb, 0.25, 1.49, 0.134);
    soft(0xffde95, 4.832, 0.705, jamb - 0.064 * s, 0.19, 1.434, 0.042);
    soft(steel, 4.814, 1.431, z, 0.303, 0.097, 0.809);
    local();
    const end = s < 0 ? 1.36 : 0.434;
    soft(petrol, 4.642, end / 2, z + s * 0.405, 0.697, end, 0.118);
  }
  local(0, 0, -0.18);
  for (const x of [0.18, 3.53]) {
    soft(ink, x, 2.032, -0.427, 0.748, 0.43, 0.12);
    // Narrow slivers of sky behind the tilted louvers, fading into each jamb.
    for (let j = 0; j < 3; j++)
      place(
        new T.PlaneGeometry(1, 1, 8, 1),
        ivory,
        x,
        1.936 + j * 0.09,
        -0.363,
        0.612,
        0.046,
        1,
        0,
        0,
        0,
        (u, y, z, tint) => {
          const k = (0.21 + 0.14 * j) * exp(-31 * (u - x + 0.065 * (x - 2)) ** 2);
          tint.setRGB(0.036 + k, 0.058 + k * 1.15, 0.109 + k * 1.18);
        },
      );
    for (let i = 0; i < 4; i++) bar(slate, x, 1.901 + 0.09 * i, -0.356, 0.663, 0.025, 0.032, 0, -0.23);
  }
  for (let i = 0; i < 4; i++)
    place(
      new T.TorusGeometry(0.144, 0.021, 5, 18),
      i % 2 ? amber : cord,
      3.949,
      1.088 - 0.024 * i,
      -0.235 + 0.028 * i,
      1 + 0.07 * i,
      1.91,
      1,
      0,
      0,
      i * 0.052,
    );
  // Caged amber service lamp.
  soft(ink, lampX, 2.18, -0.395, 0.811, 0.395, 0.205, 0.092);
  soft(amber, lampX, 2.18, -0.319, 0.71, 0.305, 0.186, 0.082);
  soft(ivory, lampX, 2.18, -0.244, 0.626, 0.25, 0.194, 0.094, 0, 0, 0, (x, y, z, tint) =>
    tint.setRGB(2.48, 1.6, 0.52),
  );
  for (const dx of [-0.224, 0, 0.224]) soft(walnut, lampX + dx, 2.18, -0.147, 0.022, 0.31, 0.046);
  local();
  finish("Riveted hold and loading light");

  // Two-panel sideboard from the north wall and the squat matching nightstand.
  // Follow the rounded front corner of each with a draped, channel-quilted pad.
  function blanket(w, h, d) {
    const lip = d / 2;
    const folds = [
      [-lip, h],
      [-lip + 0.05, h + 0.045],
      [-lip + 0.16, h + 0.056],
      [0, h + 0.058],
      [lip - 0.069, h + 0.062],
      [lip - 0.012, h + 0.046],
      [lip + 0.031, h],
      [lip + 0.047, h - 0.075],
      [lip + 0.05, h - 0.105],
      [lip + 0.052, h - 0.136],
      [lip + 0.055, h - 0.17],
    ];
    const columns = w > 1 ? 48 : 24,
      fabric = new T.PlaneGeometry(1, 1, columns, folds.length - 1);
    const cloth = fabric.attributes.position;
    for (let j = 0; j < folds.length; j++)
      for (let i = 0; i <= columns; i++) {
        const [z, y] = folds[j];
        const tuck = 0.018 * cos((i * PI) / 2);
        const hem = max(0, j - 5);
        cloth.setXYZ(
          j * (columns + 1) + i,
          w * (i / columns - 0.5),
          y - (j < 6 ? tuck : 0) + hem * 0.004 * sin(i * 0.77),
          z - (j >= 6 ? tuck : 0),
        );
      }
    fabric.computeVertexNormals();
    place(fabric, coral, 0, 0, 0, 1, 1, 1, 0, 0, 0, (x, y, z, tint, i) => {
      const row = Math.floor(i / (columns + 1)),
        u = i % (columns + 1);
      if (row === 9 || u === 2 || u === columns - 2) tint.set(0xffc976);
      else if (row >= 8 || u < 2 || u > columns - 2) tint.set(oxblood);
      else if (u % 4 === 0) tint.multiplyScalar(0.65);
      interior(x, y, z, tint);
    });
    for (const s of [-1, 1]) {
      const x = s * (w * 0.5 - 0.015);
      soft(oxblood, x, h, 0, 0.046, 0.083, d, 0.02);
    }
  }
  function cabinet(x, z, w, h, d, doors) {
    local(x, 0, z);
    // Keep the low single-door chest below the camera's sightline to the boots.
    if (doors === 1) frame.scale(new T.Vector3(1, 0.49, 1));
    footprints.push([x, z, w, d]);
    const front = d / 2;
    for (const s of [-1, 1])
      for (const t of [-1, 1])
        soft(walnut, (w / 2 - 0.1) * s, 0.083, (front - 0.08) * t, 0.115, 0.166, 0.113);
    soft(walnut, 0, h / 2 + 0.05, 0, w, h - 0.1, d, 0.052);
    soft(0xb5663a, 0, 0.156, 0, w + 0.055, 0.095, d + 0.045);
    soft(cedar, 0, h - 0.049, 0, w + 0.066, 0.105, d + 0.07);
    for (let i = 0; i < doors; i++) {
      const u = w * ((i + 0.5) / doors - 0.5);
      soft(cedar, u, h / 2 + 0.025, front, w / doors - 0.047, h - 0.39, 0.064);
      soft(0x703738, u, h / 2 + 0.02, front + 0.035, w / doors - 0.151, h - 0.5, 0.027);
      soft(0x914637, u, h / 2 + 0.018, front + 0.049, w / doors - 0.187, h - 0.539, 0.024);
      const handle = doors === 1 ? -0.073 : u * 0.38;
      button(walnut, handle, h / 2 + 0.043, front + 0.072, 0.058, 0.029);
      place(oval, gold, handle, h / 2 + 0.043, front + 0.117, 0.078, 0.083, 0.088);
      const belt = doors === 1 ? 0.163 : u * 1.48;
      // Woven selvages follow the same bend as the webbing. Both returns
      // stay in the furniture frame so the whole assembly sways together.
      const wrap = [
        [-front - 0.016, h - 0.065],
        [-front - 0.035, h + 0.037],
        [-front + 0.01, h + 0.075],
        [front - 0.04, h + 0.084],
        [front + 0.044, h + 0.071],
        [front + 0.091, h + 0.022],
        [front + 0.106, h - 0.063],
        [front + 0.106, h - 0.19],
        [front + 0.079, h - 0.24],
        [front + 0.079, 0.16],
        [front - 0.012, 0.122],
      ];
      const strap = new T.PlaneGeometry(1, 1, 6, wrap.length - 1);
      const bands = [navy, mint, petrol, sea, petrol, mint, navy];
      wrap.forEach(([v, y], j) => {
        for (let k = 0; k < bands.length; k++)
          strap.attributes.position.setXYZ(j * 7 + k, (k - 3) * 0.021, y, v);
      });
      strap.computeVertexNormals();
      place(strap, sea, belt, 0, 0, 1, 1, 1, 0, 0, 0, (x, y, z, tint, i) => {
        tint.set(bands[i % 7]);
        interior(x, y, z, tint);
      });
      const latch = h * 0.56;
      soft(steel, belt, latch, front + 0.092, 0.177, 0.192, 0.069, 0.022);
      print(ink, belt, latch, front + 0.13, 0.125, 0.135);
      bar(amber, belt, latch + 0.012, front + 0.137, 0.145, 0.055, 0.026);
      bar(gold, belt, latch + 0.036, front + 0.152, 0.129, 0.014, 0.011);
    }
    blanket(w + 0.044, h, d + 0.047);
  }
  cabinet(2.52, -0.219, 1.802, 1.19, 0.559, 2);
  cabinet(0.978, 3.194, 0.793, 0.61, 0.44, 1);
  local();
  finish("Blanket-wrapped walnut furniture", 21);

  // Moving company's winged parcel seal, printed on the tops facing the camera.
  function seal(x, y, z, r) {
    for (const s of [-1, 1])
      for (let i = 0; i < 3; i++)
        top(
          oxblood,
          x + s * r * (1.13 - 0.13 * i),
          y,
          z + r * (i - 1) * 0.42,
          r * (1.54 - 0.35 * i),
          r * 0.27,
          s * 0.22,
        );
    button(oxblood, x, y + 0.004, z, r, 0.006, 0);
    button(ivory, x, y + 0.009, z, r * 0.69, 0.005, 0);
    top(oxblood, x, y + 0.014, z, 1.51 * r, 0.26 * r);
    button(oxblood, x, y + 0.017, z, r * 0.39, 0.005, 0);
    button(ivory, x, y + 0.022, z, r * 0.19, 0.005, 0);
  }
  function carton(x, y, z, w, h, d, yaw, tape, emblem = false) {
    local(x, y, z, yaw);
    if (y === 0) footprints.push([x, z, w, d]);
    const face = d / 2,
      lid = h - 0.045;
    const kraft = pick([0xd48b53, 0xcb884b, 0xe69d51, 0xc88048]);
    const flap = pick([0xeeb669, 0xf9c982, 0xe9ad6a]);
    soft(kraft, 0, lid / 2, 0, w, lid, d, 0.039);
    // Slightly lifted outer flaps with a darker corrugated cut and tape returns.
    for (const s of [-1, 1]) {
      soft(0xab5e33, 0, lid, (s * d) / 4, w + 0.009, 0.038, d / 2 - 0.006, 0.015);
      soft(flap, 0, h - 0.025, (s * d) / 4, w + 0.017, 0.042, d / 2 - 0.014, 0.015);
      bar(tape, s * (w / 2 + 0.009), h - 0.076, 0, 0.011, 0.159, 0.137);
    }
    top(tape, 0, h + 0.003, 0, w + 0.026, 0.14);
    top(0xffcd83, 0, h + 0.006, 0.048, w + 0.021, 0.013);
    top(0x944028, 0, h + 0.006, -0.006, w, 0.009);
    const u = -w * 0.251;
    if (emblem) seal(0, h + 0.006, d * 0.241, min(0.105, d * 0.163));
    else {
      top(ivory, u, h + 0.004, d * 0.241, 0.238, 0.137, -0.087);
      for (let i = 0; i < 6; i++)
        top(
          i < 5 ? walnut : coral,
          u - 0.084 + i * 0.029,
          h + 0.008,
          d * 0.24,
          i === 5 ? 0.052 : i % 2 ? 0.008 : 0.019,
          0.083,
          -0.087,
        );
    }
    const v = h * 0.46;
    print(ivory, -u, v, face + 0.004, 0.22, 0.146, 0.035);
    for (let j = 0; j < 3; j++)
      print(
        j === 0 ? coral : walnut,
        -u - j * 0.013,
        v + 0.032 - j * 0.036,
        face + 0.009,
        0.151 - j * 0.029,
        0.014,
      );
    for (const a of [-0.043, 0.043]) {
      print(oxblood, u + a, v, face + 0.005, 0.022, 0.108);
      for (const s of [-1, 1])
        print(oxblood, u + a + 0.015 * s, v + 0.036, face + 0.006, 0.023, 0.062, s * 0.66);
    }
    print(oxblood, u, v - 0.065, face + 0.005, 0.161, 0.019);
    soft(walnut, 0, v + 0.037, face + 0.004, 0.183, 0.054, 0.022);
    print(amber, 0, v + 0.006, face + 0.016, 0.156, 0.013);
  }
  // At full stick travel the hero can stand just 0.193 tiles from the
  // collision boundary. Reserve another 0.28 for a swinging boot or pack.
  carton(-0.023, 0, -0.079, 0.817, 0.77, 0.791, 0.017, coral);
  carton(-0.031, 0.775, -0.082, 0.731, 0.661, 0.685, -0.069, sea, true);
  carton(-0.136, 0, 0.928, 0.666, 0.764, 0.925, -0.022, coral);
  carton(-0.132, 0.771, 0.909, 0.614, 0.505, 0.703, 0.083, gold);
  carton(-0.137, 0, 1.945, 0.653, 0.86, 0.835, 0.044, sea, true);
  carton(-0.134, 0, 2.976, 0.667, 0.665, 0.914, -0.02, coral);
  carton(0.012, 0, 4.012, 0.834, 0.793, 0.876, -0.068, gold, true);
  carton(1.002, 0, 4.011, 0.882, 0.485, 0.852, 0.024, sea);
  carton(1.846, 0, 3.245, 0.677, 0.303, 0.518, -0.025, coral, true);
  carton(1.859, 0, 4.068, 0.742, 0.497, 0.755, -0.039, gold);
  carton(3.022, 0, 4.213, 0.927, 0.275, 0.459, 0.031, coral, true);
  carton(1.002, 0, -0.152, 0.83, 0.632, 0.694, -0.028, coral);
  local();
  finish("Taped cartons and shipping stamps", 21);

  // The last packing tray carries the houseplant and a pair of field guides.
  local(1.019, 0.638, -0.162, -0.041);
  soft(walnut, 0, 0.043, 0, 0.712, 0.081, 0.571);
  for (const s of [-1, 1]) {
    soft(amber, 0.334 * s, 0.145, 0, 0.042, 0.28, 0.57);
    soft(0xe1a45a, 0, 0.145, 0.273 * s, 0.706, 0.28, 0.043);
    soft(0xf4c17b, 0, 0.284, 0.323 * s, 0.697, 0.028, 0.124, 0.012, 0, -0.45 * s);
  }
  print(ivory, -0.156, 0.147, 0.299, 0.215, 0.116);
  print(coral, -0.156, 0.143, 0.303, 0.131, 0.036);
  for (let j = 0; j < 2; j++) {
    const x = 0.122 + j * 0.113,
      h = j ? 0.346 : 0.443;
    soft(j ? coral : petrol, x, h / 2 + 0.087, 0, 0.109, h, 0.365, 0.018);
    top(ivory, x, h + 0.089, 0, 0.077, 0.302);
    print(gold, x, h + 0.021, 0.184, 0.079, 0.036);
  }
  place(new T.CylinderGeometry(0.171, 0.127, 0.293, 12), sea, -0.126, 0.23, -0.01, 1, 1, 1);
  button(mint, -0.126, 0.379, -0.01, 0.193, 0.065, 0);
  button(walnut, -0.126, 0.412, -0.01, 0.159, 0.009, 0);
  const blade = new T.PlaneGeometry(1, 1, 2, 5);
  const leaf = blade.attributes.position;
  for (let i = 0; i < leaf.count; i++) {
    const t = Math.floor(i / 3) / 5;
    leaf.setXYZ(
      i,
      leaf.getX(i) * (0.016 + sin(t * PI)),
      0.96 * t - t * t * 0.62 + (i % 3 === 1 ? sin(t * PI) * 0.06 : 0),
      t,
    );
  }
  blade.computeVertexNormals();
  for (let i = 0; i < 15; i++) {
    const len = between(0.262, 0.395);
    place(
      blade,
      pick([0x338759, 0x6cb442, 0x94ce54, 0x379967]),
      -0.124,
      0.414,
      -0.01,
      0.179,
      len,
      len,
      i * 2.4,
      0.28 - i * 0.095,
    );
  }
  local();
  finish("A little green for the new house", 22);

  // Bundled pads and spare line snug against the two fixed jambs.
  for (const [x, h, r, cloth] of [
    [3.79, 0.766, 0.199, sea],
    [4.206, 0.62, 0.174, 0xd16b45],
  ]) {
    const z = -0.113;
    footprints.push([x, z, r * 2, r * 2]);
    button(cloth, x, h / 2, z, r, h, 0);
    for (const y of [h * 0.24, h * 0.74]) button(cord, x, y, z, r + 0.009, 0.057, 0);
    for (let i = 0; i < 5; i++)
      button(i % 2 ? cloth : navy, x, h + i * 0.006, z, r * (0.84 - i * 0.166), 0.008, 0);
  }
  const loop = new T.TorusGeometry(0.223, 0.034, 5, 17);
  for (let i = 0; i < 3; i++)
    place(loop, i % 2 ? amber : cord, 4.012, 0.037 + 0.06 * i, 4.167, 1.33, 1, 1, i * 0.072, PI / 2);
  for (const s of [-1, 1]) soft(petrol, 4.012 + s * 0.284, 0.103, 4.167, 0.104, 0.221, 0.097);
  finish("Rolled pads and spare line", 21);

  // The actual silhouettes above supply the contact shade, including the
  // small shafts of light between the boxes where two solid tiles meet.
  const plank = new T.PlaneGeometry(1, 1, columns, grainRows.length - 1);
  const grid = plank.attributes.position;
  for (let i = 0; i < grid.count; i++) grid.setY(i, 0.5 - grainRows[Math.floor(i / (columns + 1))]);
  wood.forEach((color, i) =>
    place(plank, color, 2, 0, -0.5 + (i + 0.5) / 3, 5, 1 / 3, 1, 0, -PI / 2, 0, deck),
  );
  // Small nicks worn through the varnish. Sample the same light as the board.
  for (let i = 0; i < 46; i++) {
    const x = 0.47 + ((i * 1.71) % 3.63),
      z = 0.63 + ((i * 0.819) % 2.78);
    if (map.solid(Math.round(x), Math.round(z))) continue;
    place(
      patch,
      i % 3 ? 0x78534a : 0xaf8662,
      x,
      0.003,
      z,
      0.066 + 0.094 * (1 + cos(i * 17)),
      0.009 + 0.004 * sin(i),
      1,
      sin(i * 3) * 0.088,
      -PI / 2,
      0,
      (u, y, v, tint) => deck(u, y, v, tint, 2 * (columns + 1)),
    );
  }
  finish("Ash deck and wash of daylight", 1);

  // Only a low cut rail on the camera side. The truck bed is above the
  // street, so the running gear and the entire tail lift sit below y=0.
  const street = -1.47;
  function enamel(x, y, z, tint) {
    const sky = 0.32 + 0.24 * max(0, n.y);
    const shade = (0.42 + 0.58 * smooth(y, street, 0.39)) * (0.64 + 0.36 * smooth(x, -4, 1));
    const glint = 0.43 * exp(-0.42 * (x - 4.74) ** 2 - 0.39 * (z - mid) ** 2);
    tint.r *= shade * sky + glint;
    tint.g *= shade * (0.13 + sky) + glint * 0.85;
    tint.b *= shade * (0.26 + sky) + glint * 0.57;
  }
  light = enamel;
  soft(ink, 0.54, -0.432, 2, 8.108, 0.464, 3.97, 0.125);
  soft(navy, 2, -0.18, 2, 5.426, 0.347, 5.239, 0.068);
  soft(0xdacbb8, 2, -0.283, 4.557, 5.429, 0.568, 0.194, 0.055);
  soft(sea, 2, -0.419, 4.662, 5.433, 0.136, 0.042);
  soft(navy, 2, 0.035, 4.563, 5.483, 0.158, 0.247, 0.05);
  bar(steel, 2, 0.119, 4.548, 5.19, 0.018, 0.068);
  soft(petrol, -0.781, 2.558, 1.91, 0.349, 0.13, 5.691, 0.047);
  soft(0x64959c, -0.781, 2.616, 1.91, 0.125, 0.032, 5.391);
  soft(petrol, 1.96, 2.59, -0.806, 5.798, 0.147, 0.336, 0.053);
  soft(0x64959c, 1.96, 2.662, -0.806, 5.588, 0.038, 0.114);
  for (const x of [-0.551, 0.769, 2.073, 3.29, 4.52]) {
    soft(slate, x, 0.037, 4.588, 0.132, 0.179, 0.279);
    button(ink, x, 0.128, 4.584, 0.034, 0.018, 0);
    soft(steel, x, 2.588, -0.806, 0.171, 0.192, 0.351);
    button(navy, x, 2.69, -0.804, 0.036, 0.019, 0);
  }
  for (const x of [-0.379, 0.59, 3.899, 4.443]) {
    soft(ink, x, -0.18, 4.667, 0.386, 0.151, 0.071);
    soft(x > 4 ? coral : gold, x, -0.18, 4.694, 0.326, 0.112, 0.074);
  }
  soft(ink, 0.612, -0.847, 4.164, 1.761, 0.54, 0.736, 0.109);
  soft(slate, 0.612, -0.817, 4.52, 1.561, 0.383, 0.123);
  for (const x of [0.09, 1.13]) soft(steel, x, -0.75, 4.56, 0.092, 0.557, 0.092);
  // Short cab with raked windshield, rain gutter, door, mirror and step.
  soft(petrol, -2.332, 0.031, 2, 2.792, 1.319, 4.246, 0.241);
  soft(0x347a9d, -2.164, 0.751, 2, 2.229, 1.725, 4.157, 0.173);
  soft(ink, -3.31, 1.032, 2, 0.179, 1.413, 3.825, 0.08, 0, 0, -0.215);
  soft(0x28506a, -3.382, 1.066, 2, 0.079, 1.183, 3.697, 0.038, 0, 0, -0.215);
  soft(0x305a7c, -2.296, 1.637, 2, 2.557, 0.298, 4.371, 0.134);
  soft(0xbacacc, -2.286, 1.736, 2, 2.566, 0.233, 4.401, 0.114);
  soft(0x96b6bd, -2.248, 1.833, 2, 2.298, 0.167, 4.228, 0.079);
  for (let j = -2; j <= 2; j++) soft(0xb4cdd0, -2.281, 1.917, 2 + j * 0.68, 1.684, 0.053, 0.104);
  for (const s of [-1, 1]) {
    const z = 2 + 2.078 * s;
    soft(ink, -2.12, 1.015, z, 1.813, 0.916, 0.065);
    soft(0x214961, -2.12, 1.015, z + 0.03 * s, 1.722, 0.799, 0.067);
    bar(0x447796, -2.587, 1.019, z + 0.069 * s, 0.133, 0.799, 0.011, 0, 0, -0.45);
    soft(sea, -2.122, 0.514, z + 0.042 * s, 1.943, 0.091, 0.11);
    soft(ink, -1.486, 0.324, z + 0.051 * s, 0.341, 0.113, 0.065);
    soft(steel, -1.486, 0.338, z + 0.091 * s, 0.261, 0.041, 0.054);
    soft(slate, -3.293, 0.746, z + 0.159 * s, 0.085, 0.085, 0.556);
    soft(ink, -3.293, 0.935, z + 0.405 * s, 0.26, 0.475, 0.181, 0.069);
    soft(gold, -3.527, 0.321, z - 0.244 * s, 0.44, 0.274, 0.521, 0.088);
    soft(steel, -1.681, -0.659, z - 0.015 * s, 1.175, 0.143, 0.522);
  }
  soft(navy, -3.675, -0.472, 2, 0.419, 0.337, 4.139, 0.09);
  const wheels = [
    [-2.853, 4.043],
    [2.689, 4.416],
  ];
  const hub = street + 0.72;
  for (const [x, z] of wheels) {
    // Rolled pale bead on the outer flange, clear of the rotating tyre.
    const bead = new T.TorusGeometry(0.83, 0.026, 6, 24, PI);
    place(bead, 0xb2d9cd, x, hub, z + 0.383, 1, 1, 1.3);
    const fender = new T.TorusGeometry(0.823, 0.091, 6, 16, PI);
    place(fender, petrol, x, hub, z + 0.089, 1, 1, 3.8);
  }
  finish("Two-tone cab, fenders and chassis");
  for (const [x, z] of wheels) {
    button(ink, x, hub, z, 0.704, 0.469);
    place(new T.TorusGeometry(0.568, 0.153, 7, 24), 0x182233, x, hub, z + 0.151, 1, 1, 1);
    button(slate, x, hub, z + 0.229, 0.449, 0.123);
    button(navy, x, hub, z + 0.296, 0.358, 0.045);
    button(steel, x, hub, z + 0.329, 0.207, 0.085);
    for (let j = 0; j < 6; j++)
      button(steel, x + 0.282 * sin((j * PI) / 3), hub + 0.282 * cos((j * PI) / 3), z + 0.33, 0.039, 0.022);
  }
  finish("Moving wheels", 23);

  const run = 2.78,
    drop = -street - 0.067,
    span = hypot(run, drop);
  frame.makeRotationZ(-Math.atan2(drop, run)).setPosition(sill, -0.007, mid);
  soft(navy, span / 2, -0.099, 0, span, 0.154, 3.098, 0.047);
  const ramp = new T.PlaneGeometry(1, 1, 18, 16);
  place(ramp, 0x9aacae, span / 2, -0.019, 0, span, 2.89, 1, 0, -PI / 2, 0, (x, y, z, tint) => {
    const shaft = exp(-1.59 * (x - sill)) * (1 - 0.49 * (z - mid) ** 2);
    const gleam = exp(-4.22 * (x - sill));
    tint.setRGB(0.13 + shaft * 0.72 + gleam, 0.21 + shaft * 0.68 + gleam, 0.26 + shaft * 0.44 + gleam);
  });
  for (let i = 1; i < 15; i++) {
    const x = (i * span) / 15;
    top(i < 3 ? ivory : 0x697e8c, x, -0.014, 0, 0.027, 2.827);
    top(i < 3 ? ivory : 0xc4dbcf, x + 0.025, -0.012, 0, 0.019, 2.827);
  }
  for (const s of [-1, 1]) {
    soft(ink, span / 2, -0.066, 1.461 * s, span, 0.113, 0.134);
    for (let i = 0; i < 12; i++)
      top(gold, ((i + 0.5) * span) / 12, -0.005, s * 1.461, 0.111, 0.109, s * 0.38);
  }
  soft(slate, span - 0.014, -0.027, 0, 0.133, 0.084, 3.092);
  // The outside of the lift is the closed back of the truck. Its ribs
  // and locking bars stay rigidly attached through the hydraulic swing.
  for (const z of [-1.15, -0.46, 0.46, 1.15]) soft(petrol, span / 2, -0.201, z, span - 0.13, 0.118, 0.146);
  for (const z of [-0.8, 0.8]) {
    soft(steel, span / 2, -0.207, z, span - 0.22, 0.064, 0.06);
    for (const x of [0.31, 1.21, 2.78]) soft(navy, x, -0.218, z, 0.14, 0.089, 0.32);
    soft(amber, 0.86, -0.266, z, 0.098, 0.084, 0.47, 0.024);
  }
  finish("Fold-down loading ramp", 20);
  local();
  soft(steel, 4.529, -0.041, mid, 0.104, 0.084, 3.018);
  finish("Tailgate pivot");

  // The phone camera looks well past this tiny room. Keep the verge and
  // the tree canopy in cool shade, with one opening in the leaves at the lift.
  function clearing(x, z) {
    const patch = exp(-0.09 * (x - 6.9) ** 2 - 0.094 * (z - 2.27) ** 2);
    const fleck =
      sin(2.51 * x + 1.26 * z) * cos(1.73 * z - x) +
      0.44 * sin(5.77 * z + 2.15 * x) +
      0.23 * cos(9.59 * x - 3.82 * z);
    return 0.056 + 0.076 * smooth(fleck, -0.7, 0.89) + (0.34 + 0.41 * smooth(fleck, -0.37, 0.66)) * patch;
  }
  function shade(x, y, z, tint) {
    const k = clearing(x, z) * (0.53 + 0.47 * max(0, n.y));
    tint.r *= k;
    tint.g *= k + 0.039;
    tint.b *= 0.18 + 0.73 * k;
    tint.r += 0.004;
    tint.g += 0.016;
    tint.b += 0.033;
  }
  const lane = (x) => mid + 0.31 * sin(x * 0.67) + 0.014 * x * x;
  const moss = new T.Color(0x6fa344),
    dust = new T.Color(0xf0ba74);
  function soil(x, y, z, tint) {
    const t = abs(z - lane(x));
    const bank = smooth(t + 0.21 * sin(3.3 * x) + 0.17 * sin(5.1 * z + x), 2.42, 3.53);
    tint.copy(dust).lerp(moss, bank);
    const shadow = hypot(max(0, abs(x - 0.48) - 4.16), max(0, abs(z - mid) - 2.51));
    const tread = exp(-13 * (t - 2.01) ** 2);
    const mottling = 0.91 + 0.062 * sin(13.1 * x + 7.29 * z) + 0.048 * cos(14 * z - 3 * x);
    tint.multiplyScalar((0.14 + 0.86 * smooth(shadow, 0, 1.37)) * (mottling - 0.19 * tread));
    shade(x, y, z, tint);
  }
  place(new T.PlaneGeometry(1, 1, 32, 24), moss, 2, street - 0.039, 0, 72, 62, 1, 0, -PI / 2, 0, shade);
  place(new T.PlaneGeometry(1, 1, 138, 50), moss, 6, street, 2, 44, 16, 1, 0, -PI / 2, 0, soil);
  light = shade;
  const pebble = weld(new T.IcosahedronGeometry(0.5));
  const crown = weld(new T.IcosahedronGeometry(0.5, 1));
  for (let i = 0; i < 189; i++) {
    const x = between(-10, 14),
      z = lane(x) + between(-2.85, 2.85);
    if (x > -4 && x < 6.83 && z > -0.65 && z < 4.56) continue;
    const r = between(0.048, 0.213);
    place(
      pebble,
      pick([0x8b6865, 0xd6965d, 0xfadea0, 0xa1a798]),
      x,
      street - 0.006,
      z,
      1.43 * r,
      r * 0.42,
      0.79 * r,
      x + z,
    );
  }
  // Distant split rails follow the far bank, broken by gaps in the shrubs.
  for (const [x, count] of [
    [-8, 5],
    [2.6, 4],
  ]) {
    for (let i = 0; i <= count; i++) {
      const u = x + 1.71 * i;
      const h = between(0.99, 1.11);
      soft(cedar, u, street + h / 2, -2.16, 0.243, h, 0.257);
      soft(0xffda98, u, street + h, -2.16, 0.293, 0.118, 0.306);
      if (i === count) continue;
      for (const y of [0.34, 0.768])
        bar(0xcb8953, u + 0.854, street + y, -2.226, 1.687, 0.171, 0.136, 0, 0, between(-0.027, 0.027));
    }
  }
  finish("Shaded earth, gravel and split rails", 24);

  // Layered lobes with individually folded sprays breaking up the silhouette.
  // Use the same tinted creases for ground leaves and high canopy.
  const shoot = new T.BufferGeometry();
  shoot.setAttribute(
    "position",
    new T.Float32BufferAttribute([0, 0, 0, -0.5, 0.24, 0.42, 0, 0.37, 0.47, 0.5, 0.24, 0.42, 0, 0.25, 1], 3),
  );
  shoot.setIndex([0, 1, 2, 2, 1, 4, 0, 2, 3, 2, 4, 3]);
  shoot.computeVertexNormals();
  function foliage(x, y, z, tint) {
    const lobe = smooth(n.y * 0.73 + n.x * 0.26 + n.z * 0.19, -0.37, 0.98);
    const glade = clearing(x, z);
    const ray = 0.47 + 0.33 * sin(2.7 * x - 1.21 * z + y) * cos(2.8 * z - 0.67 * x);
    const k = (0.072 + 0.47 * glade + 0.31 * ray) * (0.14 + 0.91 * lobe);
    tint.r = tint.r * k + 0.004;
    tint.g = tint.g * (k + 0.019) + 0.012;
    tint.b = tint.b * (0.16 + 0.37 * k) + 0.034;
  }
  function spray(x, y, z, len, count) {
    for (let i = 0; i < count; i++) {
      const a = 2.4 * i + x * z;
      const size = len * between(0.72, 1.19);
      place(
        shoot,
        pick([0x55ae54, 0xa8d548, 0x89ca48, 0x62b556, 0xc7e462]),
        x,
        y,
        z,
        0.587 * size,
        size,
        size,
        a,
        between(-0.74, 0.19),
        between(-0.29, 0.29),
      );
    }
  }
  function shrub(x, z, r) {
    const h = street + r * 0.86;
    place(pebble, 0x13555b, x, street + r * 0.47, z, 2.65 * r, 2.19 * r, 2.53 * r, x);
    for (let i = 0; i < 10; i++) {
      const t = i / 10,
        a = x * 2.145 + i * 2.4;
      const u = x + r * cos(a) * (1.14 - t * t);
      const v = z + r * sin(a) * (1.14 - t * t);
      const y = h + (t - 0.4) * r * 1.2;
      const d = r * between(1.03, 1.69);
      const color = pick(t < 0.5 ? [0x207858, 0x2c7c67, 0x3c9957] : [0x4cac4c, 0x81c444, 0x48af53]);
      place(d > 1.35 && i > 5 ? crown : pebble, color, u, y, v, d, 0.892 * d, d * 1.12, a, t * 3);
      spray(u, y + d * 0.388, v + d * 0.134, min(0.583, d * 0.339), 5);
      if (d > 1.65) spray(u + d * 0.292, y + d * 0.23, v + d * 0.29, 0.469, 4);
    }
  }
  light = foliage;
  for (let x = -11; x < 24; x += between(2.01, 2.87)) {
    shrub(x, between(-7.1, -6.06), between(1.425, 1.96));
    shrub(x + 0.3, between(-4.13, -3.47), between(0.69, 1.19));
    shrub(x - 0.2, between(8.71, 9.5), between(1.37, 1.72));
  }
  for (let x = -9; x < 24; x += 3.67) shrub(x, -10, between(2.45, 3.03));
  for (const [x, z, r] of [
    [-8, 1, 1.8],
    [-6.38, -0.87, 0.99],
    [-5.8, 4.6, 1.23],
    [-4, 6.2, 0.85],
    [-1, -1.7, 0.86],
    [4.4, -1.71, 0.66],
    [6.82, -0.92, 0.55],
    [8.16, -1.61, 0.836],
    [10.89, -3.34, 1.39],
    [17.9, 3.48, 1.98],
    [10.02, 6.86, 1.3],
    [8.27, 6.32, 0.791],
    [5.93, 5.67, 0.5],
    [4.1, 6.58, 0.76],
    [1.2, 6.43, 0.65],
    [-1.46, 6.89, 0.92],
  ])
    shrub(x, z, r);
  finish("Roadside canopy", 25);
  const bud = weld(new T.OctahedronGeometry(0.5));
  for (let i = 0; i < 182; i++) {
    const x = between(-8.66, 12.38);
    const z = lane(x) + (i % 2 ? 1 : -1) * between(2.78, 4.21);
    const r = between(0.153, 0.49);
    spray(x, street - 0.023, z, r, 6);
    if (i % 4) continue;
    for (let j = 0; j < 4; j++) {
      const u = x + between(-r, r),
        v = z + between(-r, r);
      const y = street + r * between(0.31, 0.64);
      const petals = j === 0 ? ivory : 0xf67889;
      for (let k = 0; k < 5; k++) place(shoot, petals, u, y, v, 0.088, 0.087, 0.106, (k * 2 * PI) / 5);
      place(bud, gold, u, y + 0.024, v, 0.077, 0.086, 0.077);
    }
  }
  finish("Clover, broad leaves and roadside flowers", 24);

  // Confine suspended dust to the outer edge of the shaft, off the player.
  for (let i = 0; i < 22; i++) {
    const x = between(4.81, 5.47),
      r = between(0.012, 0.031);
    place(bud, ivory, x, between(0.15, 1.52), between(0.72, 3.25), r, r, r, i, 0, 0, (x, y, z, tint) =>
      tint.multiplyScalar(0.89 + y * 0.73),
    );
  }
  finish("Dust in the doorway", 26);
}
