// The room is a cutaway. The back wall stops at the first usable floor row,
// except at the stair, where the actual opening continues behind that row.
export const upstairs = (brush, art) => home(brush, art, true);
export const downstairs = (brush, art) => home(brush, art, false);

// Decorations resolves these twelve slots from the current save. The
// rival's doll instead uses HumanCatalog's scaled field model.
export function bedroomActor({ id, gfx }, doll, graphic) {
  return (id >= 2 && id <= 13 && gfx === 240 + id - 2) || (id === doll && gfx === graphic);
}

function home({ T, root, map, random }, art, bedroom) {
  const { sin, cos, exp, PI, hypot, abs, max, min } = Math;
  const tau = PI * 2;
  const choose = (a) => a[Math.floor(random() * a.length)];
  const sides = [-1, 1];
  const walnut = 0x673541,
    cedar = 0x9b5032,
    oak = 0xc87b42,
    honey = 0xeaa35a;
  const maple = 0xffcd83,
    ivory = 0xffedc2,
    milk = 0xfff8e8,
    gold = 0xffb632;
  const ink = 0x20273f,
    iron = 0x566477,
    silver = 0xbbd8da,
    jade = 0x1d6962;
  const coral = 0xef5041,
    leaf = 0x66b841,
    sky = 0x74dcec;
  const { width, height } = map,
    middle = (width - 1) / 2;
  const stair = map.warps.find((w) => w.to.startsWith("1."));
  const door = map.warps.filter((w) => w.to === "0.9");
  const wall = bedroom ? 0.23 : 1.14;
  const south = height - 0.5;
  const windows = bedroom ? [art.window] : art.windows;
  const blossom = art.motif === "blossom";
  const { paint, curtain, cloth, piping } = art;
  const gate = door.length ? (door[0].x + door[1].x) / 2 : null;

  // Merge the small joinery, hardware and soft furnishings at authoring time.
  // Local frames keep the forward-facing details right-handed in both houses.
  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 });
  const frame = new T.Matrix4(),
    pose = new T.Object3D();
  const m = new T.Matrix4(),
    nm = new T.Matrix3();
  const p = new T.Vector3(),
    n = new T.Vector3(),
    tint = new T.Color();
  let pos = [],
    normals = [],
    colors = [],
    indices = [];

  function finish(name) {
    const g = new T.BufferGeometry();
    for (const [attr, data] of Object.entries({ position: pos, normal: normals, color: colors }))
      g.setAttribute(attr, new T.Float32BufferAttribute(data, 3));
    g.setIndex(indices);
    const mesh = new T.Mesh(g, material);
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = true;
    root.add(mesh);
    pos = [];
    normals = [];
    colors = [];
    indices = [];
  }

  function local(x, y, z, yaw, draw, scale = 1) {
    const saved = frame.clone();
    frame.multiply(new T.Matrix4().makeRotationY(yaw).scale(p.setScalar(scale)).setPosition(x, y, z));
    draw();
    frame.copy(saved);
  }

  function put(g, color, x, y, z, w = 1, h = 1, d = 1, yaw = 0, pitch = 0, roll = 0, shade) {
    pose.position.set(x, y, z);
    pose.rotation.set(pitch, yaw, roll, "YXZ");
    pose.scale.set(w, h, d);
    pose.updateMatrix();
    m.multiplyMatrices(frame, pose.matrix);
    nm.getNormalMatrix(m);
    const a = g.attributes,
      base = pos.length / 3;
    for (let i = 0; i < a.position.count; i++) {
      p.fromBufferAttribute(a.position, i).applyMatrix4(m);
      n.fromBufferAttribute(a.normal, i).applyNormalMatrix(nm);
      pos.push(p.x, p.y, p.z);
      normals.push(n.x, n.y, n.z);
      tint.set(color);
      let light = 0.86 + 0.13 * n.y + 0.06 * n.z;
      light *= 0.79 + 0.21 * min(1, max(0, p.y * 1.8));
      if (shade) light = shade(p.x, p.y, p.z, i);
      colors.push(tint.r * light, tint.g * (0.05 + 0.95 * light), tint.b * (0.2 + 0.8 * light));
    }
    for (const i of g.index.array) indices.push(base + i);
  }

  const cube = new T.BoxGeometry(),
    berry = new T.SphereGeometry(0.5, 8, 5);
  const bud = new T.SphereGeometry(0.5, 6, 3);
  const box = (...args) => put(cube, ...args);
  const oval = (c, x, y, z, w, h, d, ...angles) =>
    put(max(w, h, d) < 0.208 ? bud : berry, c, x, y, z, w, h, d, ...angles);
  function drum(c, x, y, z, r, h, bottom = r, count = 12, pitch = 0) {
    put(new T.CylinderGeometry(r, bottom, h, count), c, x, y, z, 1, 1, 1, 0, pitch);
  }
  function line(c, pts, radius, segments = 10) {
    const path = new T.CatmullRomCurve3(pts.map((v) => new T.Vector3(...v)));
    put(new T.TubeGeometry(path, segments, radius, 6), c, 0, 0, 0);
  }
  function geometry(points, faces, directions) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(points, 3));
    g.setIndex(faces);
    if (directions) g.setAttribute("normal", new T.Float32BufferAttribute(directions, 3));
    else g.computeVertexNormals();
    return g;
  }

  // Four rounded profiles with distinct top, edge and side normals. Also used
  // on edge for the inset faces of the CRTs, frames and cupboard doors.
  function soft(c, x, y, z, w, h, d, r = 0.05, yaw = 0, pitch = 0, roll = 0) {
    r = min(r, w * 0.47, d * 0.47);
    const bevel = min(r * 0.75, h * 0.44);
    const points = [],
      dirs = [],
      faces = [];
    for (let k = 0; k < 4; k++) {
      const cap = k === 0 || k === 3,
        s = k < 2 ? -1 : 1;
      const radius = r - (cap ? bevel : 0);
      for (let i = 0; i < 12; i++) {
        const corner = Math.floor(i / 3),
          a = ((corner + (i % 3) / 2) * PI) / 2;
        const u = sin(a),
          v = cos(a);
        points.push(
          (corner < 2 ? 1 : -1) * (w / 2 - r) + radius * u,
          s * (h / 2 - (cap ? 0 : bevel)),
          (corner === 0 || corner === 3 ? 1 : -1) * (d / 2 - r) + radius * v,
        );
        if (cap) dirs.push(0, s, 0);
        else dirs.push(u, 0, v);
        const j = k * 12 + i,
          next = k * 12 + ((i + 1) % 12);
        if (k < 3) faces.push(j, next, j + 12, j + 12, next, next + 12);
        if (i > 0 && i < 11 && cap) {
          if (s > 0) faces.push(36, j, next);
          else faces.push(0, next, j);
        }
      }
    }
    put(geometry(points, faces, dirs), c, x, y, z, 1, 1, 1, yaw, pitch, roll);
  }

  // Parametric cloth, planks and curved leaves. U runs east, V up or north.
  function sheet(c, cols, rows, sample, shade) {
    const points = [],
      faces = [];
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++) {
        points.push(...sample(i / cols, j / rows));
        const k = j * (cols + 1) + i;
        if (i && j) faces.push(k - cols - 2, k - cols - 1, k, k, k - 1, k - cols - 2);
      }
    put(geometry(points, faces), c, 0, 0, 0, 1, 1, 1, 0, 0, 0, shade);
  }

  function post(x, y, z, h, radius) {
    drum(cedar, x, y + h / 2, z, radius * 0.76, h, radius, 8);
    for (const f of [0.12, 0.86]) drum(honey, x, y + h * f, z, radius * 1.16, 0.063, radius * 1.14, 8);
    oval(gold, x, y + h, z, radius * 2.2, radius * 2.5, radius * 2.2);
  }

  function plant(x, y, z, size, pot = 0xcf5940, flowers = false) {
    local(
      x,
      y,
      z,
      random(),
      () => {
        drum(pot, 0, 0.17, 0, 0.257, 0.34, 0.16);
        drum(ivory, 0, 0.3, 0, 0.265, 0.044);
        drum(pot, 0, 0.36, 0, 0.28, 0.075);
        drum(walnut, 0, 0.401, 0, 0.237, 0.014);
        for (let j = 0; j < 15; j++) {
          const a = 2.4 * j,
            k = j / 15,
            reach = 0.51 - k * 0.33;
          const rise = 0.06 + k * 0.56 + random() * 0.12;
          const col = choose(k > 0.58 ? [0x85c645, 0xb4dc4e, 0x67b341] : [0x228152, 0x4da446, 0x2b9454]);
          local(0, 0.38, 0, a, () => {
            sheet(
              col,
              2,
              5,
              (u, v) => {
                const l = 0.014 + 0.117 * sin(PI * v);
                return [(u * 2 - 1) * l, v * rise + 0.2 * sin(PI * v) - l * abs(u - 0.5) * 0.69, -v * reach];
              },
              (x, y, z, i) => 0.49 + (0.5 * i) / 17 + (i % 3 === 1 ? 0.18 : 0),
            );
          });
        }
        if (flowers)
          for (let i = 0; i < 4; i++) {
            const dx = 0.18 * cos(2.4 * i),
              dz = 0.17 * sin(2.4 * i),
              h = 1 + random() * 0.23;
            drum(leaf, dx, (h + 0.47) / 2, dz, 0.018, h - 0.47, 0.02, 5);
            for (let j = 0; j < 5; j++) {
              const a = (j * tau) / 5;
              oval(
                i % 2 ? milk : 0xff775c,
                dx + 0.079 * cos(a),
                h + 0.052 * sin(a),
                dz - 0.062 * sin(a),
                0.12,
                0.1,
                0.1,
              );
            }
            oval(gold, dx, h + 0.034, dz + 0.04, 0.116, 0.106, 0.116);
          }
      },
      size,
    );
  }

  // Continuous pools of colored light over staggered boards. The recesses
  // follow the solid cells, including the gap in front of the stair.
  const feet = [];
  for (let z = stair.z; z < height; z++)
    for (let x = 0; x < width; x++) if (map.solid(x, z)) feet.push([x, z]);
  function sunlight(x, z) {
    const v = z - wall,
      slope = bedroom && art.bed === 1 ? -0.4 : 0.38;
    let beam = 0;
    for (const win of windows) {
      const u = x - win + slope * v;
      const mullions = 0.79 - 0.65 * exp(-100 * u * u) - 0.48 * exp(-42 * (v - 3.85) ** 2);
      const pane = exp(-((u / 1.14) ** 6) - ((v - 3.85) / 1.95) ** 6);
      beam += 0.23 * exp(-u * u * 0.39 - (v - 3.4) ** 2 / 10) + max(0, mullions) * pane;
    }
    if (gate !== null) {
      // Low sun through the glazed front door runs into the entrance aisle.
      const d = south - z,
        u = x - gate + 0.316 * d;
      const mask = exp(-((u / 1.019) ** 6) - ((d - 2.08) / 2.02) ** 6);
      beam += mask * (0.66 - 0.36 * exp(-u * u * 74) - 0.28 * exp(-((d - 2.663) ** 2) * 31));
    }
    return beam;
  }
  function ground(x, y, z) {
    let d = min(x + 0.53, width - 0.47 - x, z - wall, south + 0.16 - z);
    for (const [u, v] of feet) d = min(d, hypot(max(0, abs(u - x) - 0.36), max(0, abs(v - z) - 0.36)));
    const ao = 1 - 0.63 * exp(-max(0, d) * 4.2),
      sun = sunlight(x, z);
    tint.g *= 0.98 + 0.16 * sun;
    tint.b *= 1.14 + 0.07 * sun;
    return ao * (0.79 + 0.71 * sun + 0.039 * sin(5 * x + 3 * z) + 0.035 * sin(19 * z + 0.8 * x));
  }
  function floor() {
    const near = stair.z - 0.5,
      depth = south - near,
      center = (south + near) / 2;
    // Leave the descending stair open all the way through the floor slab.
    box(walnut, middle, -0.325, center, width + 0.42, 0.52, depth);
    box(cedar, middle, -0.049, center, width, 0.066, depth);
    for (const [l, r] of [
      [-0.5, stair.x - 0.745],
      [stair.x + 0.745, width - 0.5],
    ])
      box(cedar, (l + r) / 2, -0.297, (wall + near) / 2, r - l, 0.576, near - wall);
    const rows = Math.round(depth / 0.43),
      stride = depth / rows;
    for (let j = 0; j < rows; j++) {
      const end = near + (j + 1) * stride;
      for (let l = -0.5; l < width - 0.51;) {
        let r = l + (l < 0 ? 0.85 + 2.1 * random() : 2.2 + 1.3 * random());
        if (r > width - 1.1) r = width - 0.5;
        const len = r - l,
          cols = Math.ceil(len * 6) + 2;
        sheet(
          choose([0xe4a564, 0xe6a964, 0xe5a46a, 0xdaa064, 0xe6b171]),
          cols,
          5,
          (u, v) => {
            const x = u === 0 || u === 1 ? u * len : 0.019 + ((len - 0.038) * (u * cols - 1)) / (cols - 2);
            const dz = [0, 0.019, stride * 0.35, stride * 0.66, stride - 0.022, stride][Math.round(v * 5)];
            return [x + l, -0.005, end - dz];
          },
          (x, y, z, i) => {
            const seam =
              i % (cols + 1) === 0 || i % (cols + 1) === cols || i < cols + 1 || i >= 5 * (cols + 1);
            return ground(x, y, z) * (seam ? 0.56 : i < (cols + 1) * 2 ? 1.08 : 1);
          },
        );
        // Broken grain running along each board.
        for (let k = 0; k < 3; k++) {
          const ox = l + len * (0.24 + random() * 0.52),
            oz = end - (0.16 + 0.32 * k) * stride;
          const length = len * (0.11 + random() * 0.31),
            bend = random() * 0.039;
          sheet(
            k === 1 ? 0xf1b474 : 0xd49053,
            5,
            1,
            (u, v) => [
              ox + (u - 0.5) * length,
              -0.001,
              oz + bend * sin(tau * u) - v * (0.004 + 0.014 * sin(PI * u)),
            ],
            ground,
          );
        }
        l = r;
      }
    }
    finish("Waxed ash boards · window pools");
  }

  function apron() {
    const edge = width - 0.5;
    const spans = door.length
      ? [
          [-0.67, gate - 1.02],
          [gate + 1.02, edge + 0.17],
        ]
      : [[-0.67, edge + 0.17]];
    for (const [a, b] of spans) {
      const x = (a + b) / 2;
      box(cedar, x, -0.19, south + 0.05, b - a, 0.56, 0.23);
      soft(honey, x, 0.109, south + 0.05, b - a + 0.04, 0.1, 0.28, 0.042);
      box(maple, x, -0.012, south + 0.168, b - a, 0.034, 0.02);
      box(walnut, x, -0.255, south + 0.167, b - a, 0.18, 0.014);
      for (const s of sides)
        box(gold, x + s * ((b - a) / 2 - 0.2), -0.25, south + 0.18, 0.095, 0.095, 0.019, 0, 0, PI / 4);
    }
    soft(walnut, middle, -0.52, south + 0.09, width + 0.63, 0.18, 0.31);
    box(oak, middle, -0.424, south + 0.218, width + 0.5, 0.035, 0.047);
    for (const s of sides) {
      const x = middle + s * (width / 2 + 0.086);
      const depth = south - wall;
      box(cedar, x, -0.18, wall + depth / 2, 0.24, 0.8, depth);
      box(paint, x, 0.152, wall + depth / 2, 0.25, 0.23, depth);
      soft(honey, x, 0.297, wall + depth / 2, 0.3, 0.099, depth);
      box(maple, x - s * 0.11, 0.336, wall + depth / 2, 0.024, 0.034, depth);
      for (const [z, h] of [
        [south, 0.41],
        [wall + 1.02, 0.99],
      ]) {
        box(walnut, x, (h - 0.49) / 2, z, 0.31, h + 0.49, 0.32);
        soft(oak, x, h, z, 0.37, 0.111, 0.37);
        drum(gold, x, h + 0.064, z, 0.092, 0.047, 0.12, 8);
      }
      box(paint, x, 0.58, wall + 0.5, 0.22, 1.04, 1.07);
      soft(oak, x, 1.13, wall + 0.5, 0.28, 0.1, 1.15);
    }
    if (door.length) {
      box(cedar, gate, -0.228, south + 0.141, 2.04, 0.41, 0.34);
      soft(honey, gate, -0.041, south + 0.12, 2.06, 0.074, 0.43);
      const z = door[0].z;
      for (const [i, c] of [walnut, 0xd54c2f, maple, 0xe47131].entries())
        soft(c, gate, 0.001 + 0.007 * i, z, 2.04 - i * 0.112, 0.01, 0.975 - i * 0.092, 0.092);
      for (const w of door)
        for (const s of sides) box(ivory, w.x + 0.117 * s, 0.032, z + 0.025, 0.321, 0.012, 0.083, s * 0.63);
      for (let i = 0; i < 12; i++)
        box(gold, gate + (i - 5.5) * 0.153, 0.003, south + 0.16, 0.064, 0.025, 0.095);
    }
    finish("Walnut apron · brass corners and sill");
  }

  // Warp tiles are level landings. The treads start on the far lip of the
  // landing, rising on the ground floor, dropping through a real well on 2F.
  function staircase() {
    local(stair.x, 0, stair.z - 0.5, 0, () => {
      const dir = bedroom ? -1 : 1,
        run = bedroom ? 0.312 : 0.224,
        rise = bedroom ? 0.107 : 0.145;
      const count = bedroom ? 7 : 9,
        back = -run * count;
      // Taper the stair enclosure under the cutaway cornice. The shallow
      // sealed top keeps the back of the well hidden from the entry camera.
      const rearTop = bedroom ? 1.18 : 1.66;
      box(walnut, 0, (rearTop - 1.3) / 2, back - 0.063, 2.13, rearTop + 1.3, 0.128);
      // The lintel is set back from the landing to keep the stair in view.
      const lintel = wall - (stair.z - 0.5);
      const span = lintel - back + 0.117;
      box(
        walnut,
        0,
        (rearTop + 2.63) / 2,
        lintel - span / 2,
        2.148,
        0.116,
        hypot(span, 2.63 - rearTop),
        0,
        -Math.atan((2.63 - rearTop) / span),
      );
      box(walnut, 0, 2.88, lintel - 0.16, 2.16, 0.93, 0.38);
      box(paint, 0, 2.93, lintel + 0.05, 1.994, 0.724, 0.091);
      soft(oak, 0, 3.399, lintel - 0.057, 2.13, 0.144, 0.61);
      for (const h of [2.567, 3.266]) box(honey, 0, h, lintel + 0.131, 2.18, 0.087, 0.135);
      for (const s of sides) {
        box(cedar, s * 0.789, 2.312, lintel + 0.046, 0.153, 0.766, 0.123, 0, 0, s * 0.773);
        for (const x of [0.51, 0.782])
          box(maple, x * s, 2.91, lintel + 0.108, 0.113, 0.113, 0.051, 0, 0, PI / 4);
      }
      drum(gold, 0, 2.91, lintel + 0.148, 0.315, 0.113, 0.334, 24, PI / 2);
      drum(walnut, 0, 2.91, lintel + 0.216, 0.262, 0.049, 0.287, 24, PI / 2);
      for (const s of sides)
        box(ivory, 0.087 * s, 2.921, lintel + 0.257, 0.252, 0.092, 0.046, 0, 0, -s * dir * 0.696);
      if (bedroom) {
        // A lit stretch of wainscot on the lower landing.
        for (let i = -2; i <= 2; i++) {
          const c = new T.Color(0xa85837).multiplyScalar(1.3 - 0.22 * abs(i));
          box(c, 0.307 * i, 0.185, back + 0.006, 0.289, 1.909, 0.046);
        }
        box(cedar, 0, 0.171, back + 0.04, 1.57, 0.109, 0.094);
        box(honey, 0, 0.22, back + 0.079, 1.57, 0.044, 0.081);
        box(cedar, 0, 0.811, back + 0.096, 0.093, 0.103, 0.257);
        drum(cedar, 0, 0.764, back + 0.196, 0.212, 0.117, 0.248, 8);
        oval(new T.Color(ivory).multiplyScalar(2.4), 0, 0.527, back + 0.194, 0.33, 0.482, 0.33);
        drum(gold, 0, 0.302, back + 0.194, 0.103, 0.083);
      }
      for (let i = 0; i < count; i++) {
        const y = (i + 1) * dir * rise,
          z = -(i + 0.5) * run;
        box(cedar, 0, (y - 1.17) / 2, z, 1.43, y + 1.17, run);
        const c = new T.Color(honey).multiplyScalar(1.4 - (0.93 * i) / count);
        soft(c, 0, y - 0.032, z + 0.01, 1.46, 0.067, run + 0.054, 0.024);
        box(new T.Color(paint).multiplyScalar(1 - (0.65 * i) / count), 0, y + 0.005, z, 0.73, 0.016, run);
        box(c, 0, y + 0.018, z + run * 0.39 * dir, 1.35, 0.017, 0.047);
        for (const s of sides) box(maple, 0.322 * s, y + 0.017, z, 0.042, 0.012, run);
      }
      for (const s of sides) {
        const x = s * 0.706;
        for (let i = 0; i < count; i++) {
          const top = rearTop + (2.63 - rearTop) * (1 - i / count);
          box(walnut, s * 0.916, (top - 1.23) / 2, -(i + 0.5) * run, 0.32, top + 1.23, run);
        }
        post(x, 0, 0.673, 0.93, 0.114);
        post(x, 0, -0.015, 0.93, 0.09);
        for (let i = 1; i < count; i += 2) post(x, dir * rise * i, -run * i, 0.897, 0.062);
        soft(oak, x, 0.844, 0.34, 0.126, 0.117, 0.71, 0.033);
        soft(
          honey,
          x,
          0.85 + (dir * rise * count) / 2,
          back / 2,
          0.133,
          0.12,
          hypot(rise, run) * count,
          0.036,
          0,
          dir * Math.atan(rise / run),
        );
        box(cedar, 1.09 * s, 1.295, -0.41, 0.31, 2.59, 1.55);
        soft(oak, s * 1.09, 2.605, -0.08, 0.35, 0.12, 0.982);
        box(maple, 1.09 * s, 1.34, 0.377, 0.12, 2.46, 0.045);
      }
      for (const x of [-0.31, 0.31]) box(gold, x, 0.009, 0.097, 0.08, 0.024, 0.2);
      box(oak, 0, -0.046, 0.034, 1.39, 0.093, 0.13);
      // Bases either side of the approach are solid on the cartridge.
      for (const s of sides) {
        soft(paint, 0.979 * s, 0.197, 0.465, 0.757, 0.394, 0.915);
        soft(honey, 0.979 * s, 0.387, 0.465, 0.794, 0.074, 0.932);
        box(cedar, 0.979 * s, 0.089, 0.916, 0.746, 0.08, 0.05);
        plant(s * 1.129, 0.426, 0.689, 0.613, s < 0 ? coral : jade);
      }
    });
    finish(bedroom ? "Down to the kitchen" : "Stair to the bedroom");
  }

  function windowBay(x) {
    const y = bedroom ? 1.703 : 1.43;
    local(x, y, wall + 0.04, 0, () => {
      soft(cedar, 0, 0.779, 0, 2.04, 0.141, 1.65, 0.082, 0, PI / 2);
      // A miniature grove beyond the sash, graduating to bright afternoon haze.
      sheet(
        sky,
        4,
        6,
        (u, v) => [(u - 0.5) * 1.84, 0.06 + v * 1.43, 0.081],
        (x, y, z, i) => {
          tint.lerp(new T.Color(0xfff8b0), 1 - i / 35);
          return 1.69;
        },
      );
      for (let i = 0; i < 5; i++)
        oval(milk, -0.62 + 0.14 * i, 1.04 + 0.08 * sin(i), 0.101, 0.43, 0.16 + random() * 0.17, 0.024);
      for (let i = 0; i < 23; i++) {
        const dx = random() * 1.5 - 0.75,
          h = 0.23 + random() * 0.39 + dx * dx * 0.41;
        oval(choose([0x71b955, 0xbad95b, 0x80c963, 0xd0e650]), dx, h, 0.12 + i * 0.0017, 0.39, 0.47, 0.042);
      }
      for (const x of [-0.91, 0, 0.91]) box(ivory, x, 0.78, 0.2, 0.069, 1.5, 0.084);
      for (const h of [0.091, 0.89, 1.496]) box(ivory, 0, h, 0.2, 1.91, 0.065, 0.081);
      soft(honey, 0, 0.013, 0.165, 2.17, 0.122, 0.49);
      // Each curtain flares out below the tie and puckers again at the rod.
      box(cedar, 0, 1.59, 0.291, 2.21, 0.05, 0.063);
      for (const s of sides) {
        oval(gold, 1.099 * s, 1.59, 0.291, 0.126, 0.126, 0.13);
        sheet(
          curtain,
          16,
          10,
          (u, v) => {
            const w = 0.163 + 0.254 * (v - 0.36) ** 2 * 4.2 + 0.09 * cos(tau * v);
            // Gather both rows straddling the tie so the pleats tuck under the gold.
            const gathered = v >= 0.3 && v <= 0.4;
            const fold = sin(u * tau * 3 + 1.2 * v);
            return [
              s * (1.008 - w * 0.39) + (u - 0.5) * w,
              0.1 + v * 1.53 + 0.036 * cos(u * tau * 3),
              gathered ? 0.366 + 0.022 * fold : 0.317 + 0.074 * fold + 0.088 * sin(v * PI),
            ];
          },
          (x, y, z, i) => 0.87 + 0.24 * sin((tau * (i % 17) * 3) / 16),
        );
        oval(gold, 0.978 * s, 0.622, 0.38, 0.25, 0.119, 0.212);
        const tassel = 0.917 * s;
        oval(ivory, tassel, 0.578, 0.464, 0.077, 0.089, 0.077);
        drum(honey, tassel, 0.537, 0.464, 0.036, 0.033, 0.039, 8);
        drum(maple, tassel, 0.466, 0.464, 0.027, 0.123, 0.064, 8);
      }
      plant((x > middle ? -1 : 1) * 0.59, 0.077, 0.292, 0.43, jade, true);
    });
  }

  function walls() {
    const left = -0.61,
      right = width - 0.39;
    for (const [a, b] of [
      [left, stair.x - 1.06],
      [stair.x + 1.06, right],
    ]) {
      if (b - a < 0.1) continue;
      const x = (a + b) / 2,
        w = b - a;
      box(walnut, x, 1.4, wall - 0.2, w, 3.95, 0.35);
      sheet(
        0xffdeaa,
        Math.ceil(w * 3),
        8,
        (u, v) => [a + u * w, v * 3.35, wall],
        (x, y, z) => 0.87 - 0.25 * exp(-((y - 3.35) ** 2) * 12) + 0.05 * sin(2.7 * x),
      );
      box(paint, x, 0.554, wall + 0.033, w, 1.108, 0.11);
      const panels = Math.ceil(w / 0.41);
      for (let i = 0; i < panels; i++) box(jade, a + (w * i) / panels, 0.56, wall + 0.09, 0.023, 1.01, 0.023);
      for (let i = 0; i < w / 0.5 - 0.75; i++)
        for (let j = 0; j < 4; j++) {
          const u = a + 0.249 + 0.5 * i + 0.19 * (j % 2);
          if (windows.some((win) => abs(u - win) < 1.02)) continue;
          box(0xf7bf87, u, 1.47 + 0.48 * j, wall + 0.002, 0.075, 0.075, 0.008, 0, 0, 0.785);
        }
      for (const h of [0.103, 1.1, 3.28]) {
        box(cedar, x, h, wall + 0.049, w, 0.149, 0.249);
        box(honey, x, h + 0.064, wall + 0.066, w, 0.071, 0.289);
      }
      soft(oak, x, 3.399, wall - 0.057, w + 0.16, 0.144, 0.61);
      for (const s of sides) {
        const u = x + s * (w / 2 - 0.068);
        box(cedar, u, 1.609, wall + 0.06, 0.175, 3.43, 0.236);
        box(honey, u, 1.609, wall + 0.185, 0.118, 3.39, 0.032);
      }
    }
    for (const x of windows) windowBay(x);
    finish("Sashes · garden light and gathered curtains");
  }

  // Woven patterns are kept flush with the boards, including at the NPC
  // seats. The colored centre of the bedroom rug stays clear of furniture.
  function rug(x, z, w, d) {
    const deep = new T.Color(art.rug).multiplyScalar(0.54);
    local(x, 0, z, 0, () => {
      soft(deep, 0, 0.003, 0, w, 0.013, d, 0.143);
      sheet(
        art.rug,
        26,
        25,
        (u, v) => [(u - 0.5) * (w - 0.122), 0.012, (0.5 - v) * (d - 0.122)],
        (x, y, z, i) => ground(x, y, z) * (i % 2 ? 1.05 : 0.98),
      );
      for (const s of sides) {
        for (let i = 0; i < 2; i++) {
          const inset = 0.13 + i * 0.15,
            band = i ? 0.029 : 0.068;
          box(piping, 0, 0.016, (d / 2 - inset) * s, w - 2 * inset, 0.006, band);
          box(piping, (w / 2 - inset) * s, 0.016, 0, band, 0.006, d - 2 * inset);
        }
        for (let i = 0; i < 21; i++) {
          const t = (i - 10) / 21;
          box(
            i % 2 ? ivory : piping,
            s * (w / 2 + 0.03),
            0.002,
            t * (d - 0.14),
            0.119,
            0.008,
            0.057,
            random() * 0.22 - 0.11,
          );
          if (i % 2 === 0)
            box(piping, (w - 0.92) * t, 0.018, s * (d / 2 - 0.41), 0.088, 0.007, 0.088, PI / 4);
        }
        for (const f of sides) {
          const u = s * (w / 2 - 0.222),
            v = f * (d / 2 - 0.222);
          box(ivory, u, 0.022, v, 0.168, 0.007, 0.168, PI / 4);
          box(gold, u, 0.03, v, 0.091, 0.006, 0.091, PI / 4);
        }
      }
      if (!bedroom) return;
      // Petals on the rose rug, two-tone compass points on the blue.
      drum(piping, 0, 0.016, 0, 1.112, 0.004, 1.112, 48);
      drum(art.rug, 0, 0.02, 0, 1.046, 0.004, 1.046, 48);
      for (let i = 0; i < 8; i++) {
        const a = (tau * i) / 8;
        local(0, 0, 0, a, () => {
          if (blossom) {
            oval(i % 2 ? piping : ivory, 0, 0.023, -0.55, 0.42, 0.01, 0.675);
            oval(art.rug, 0, 0.029, -0.465, 0.09, 0.005, 0.346);
          } else {
            const tip = i % 2 ? 0.79 : 1.25;
            for (const s of sides) {
              const v = [0, 0.024, 0, s * 0.133, 0.024, -0.341, 0, 0.024, -tip];
              put(geometry(v, s > 0 ? [0, 1, 2] : [2, 1, 0]), s > 0 ? ivory : piping, 0, 0, 0);
            }
          }
          box(ivory, 0, 0.025, -1.283, 0.081, 0.005, 0.081, PI / 4);
        });
      }
      drum(ivory, 0, 0.032, 0, 0.274, 0.005, 0.274, 24);
      drum(gold, 0, 0.037, 0, 0.203, 0.005, 0.203, 24);
    });
    finish(bedroom ? "Woven bedroom medallion" : "Dining carpet");
  }

  // A tiny landscape in relief on the curved TV.
  function view(x, y, z, size, news) {
    local(
      x,
      y,
      z,
      0,
      () => {
        soft(0x74cee5, 0, 0, 0, 0.94, 0.045, 0.66, 0.076, 0, PI / 2);
        drum(0xffea75, 0.18, 0.15, 0.032, 0.108, 0.012, 0.108, 18, PI / 2);
        for (let i = 0; i < 3; i++)
          oval(milk, -0.211 + 0.07 * i, 0.17 + (i % 2) * 0.04, 0.043, 0.17, 0.084, 0.023);
        oval(0x427e93, -0.117, -0.076, 0.06, 0.635, 0.362, 0.026);
        oval(0x7bb95f, 0.138, -0.125, 0.073, 0.63, 0.314, 0.019);
        box(0x3b8baf, 0, -0.209, 0.086, 0.908, 0.156, 0.01);
        for (let j = 0; j < 4; j++)
          box(0x9de9dd, 0.31 * cos(j * 4), -0.166 - j * 0.033, 0.096, 0.174, 0.014, 0.009);
        if (news) {
          box(coral, -0.283, -0.192, 0.11, 0.322, 0.126, 0.025);
          box(milk, -0.299, -0.198, 0.13, 0.184, 0.057, 0.02);
          box(milk, 0.14, -0.192, 0.11, 0.507, 0.092, 0.025);
          box(coral, 0.083, -0.192, 0.129, 0.328, 0.027, 0.012);
        }
      },
      size,
    );
  }

  function drawers(x, z, w, h, d, color, count = 2) {
    box(walnut, x, h * 0.49, z, w - 0.071, h * 0.96, d - 0.063);
    for (let i = 0; i < count; i++) {
      const u = x + ((i - (count - 1) / 2) * (w - 0.112)) / count;
      soft(
        color,
        u,
        h / 2,
        z + d / 2 - 0.033,
        (w - 0.112) / count - 0.025,
        0.067,
        h - 0.181,
        0.04,
        0,
        PI / 2,
      );
      oval(gold, u, h * 0.65, z + d / 2 + 0.011, 0.118, 0.081, 0.095);
    }
    soft(oak, x, 0.074, z, w, 0.085, d);
    soft(honey, x, h - 0.064, z, w, 0.128, d);
  }

  function television() {
    local(art.tv, 0, bedroom ? 0.986 : 4, 0, () => {
      drawers(0, 0, 0.985, 0.615, 0.848, paint);
      soft(ink, 0, 0.659, 0.003, 0.802, 0.101, 0.553);
      soft(iron, 0, 1.088, -0.063, 0.971, 0.871, 0.632, 0.104);
      soft(0x324258, 0, 1.1, 0.257, 0.977, 0.188, 0.853, 0.118, 0, PI / 2);
      soft(ink, -0.056, 1.146, 0.344, 0.762, 0.076, 0.639, 0.115, 0, PI / 2);
      view(-0.056, 1.14, 0.383, 0.724, !bedroom);
      for (let j = 0; j < 2; j++) {
        const h = 1.339 - j * 0.158;
        drum(silver, 0.397, h, 0.358, 0.059, 0.061, 0.059, 10, PI / 2);
        box(ink, 0.397, h, 0.391, 0.015, 0.071, 0.014, 0, 0, j ? 0.6 : -0.25);
      }
      for (let i = 0; i < 5; i++) {
        box(ink, 0.401, 0.886 + i * 0.042, 0.353, 0.089, 0.02, 0.018);
        box(ink, -0.245 + i * 0.115, 1.524, -0.078, 0.05, 0.009, 0.203);
      }
      oval(0x70ff98, 0.397, 0.776, 0.356, 0.047, 0.049, 0.033);
      box(silver, -0.04, 0.75, 0.354, 0.132, 0.027, 0.015);
    });
  }

  function book(x, y, z, angle, size) {
    local(
      x,
      y,
      z,
      angle,
      () => {
        soft(0xbb3843, 0, 0.028, 0, 0.872, 0.055, 0.602, 0.031);
        for (const s of sides) {
          const slope = s * 0.119;
          box(ivory, 0.211 * s, 0.084, 0, 0.407, 0.095, 0.553, 0, 0, slope);
          for (let j = 0; j < 5; j++)
            box(
              j === 0 ? coral : iron,
              0.206 * s,
              0.136,
              j * 0.076 - 0.169,
              0.284 - (j === 4 ? 0.073 : 0),
              0.009,
              j === 0 ? 0.027 : 0.013,
              0,
              0,
              slope,
            );
        }
        box(coral, -0.061, 0.121, 0.247, 0.047, 0.012, 0.252, -0.15);
        box(gold, 0.318, 0.178, 0.079, 0.034, 0.032, 0.443, 0.22);
      },
      size,
    );
  }

  function books(x, y, z, width, count) {
    const colors = [paint, 0xa64042, 0xe89636, 0x40638b, 0x52895a, 0x9b5270];
    for (let j = 0; j < count; j++) {
      const w = width / count,
        u = x - width / 2 + w * (j + 0.5);
      const h = w * (2.92 + random() * 1.38),
        d = w * 2.24;
      box(choose(colors), u, y + h / 2, z, w * 0.971, h, d);
      box(ivory, u, y + h, z, w * 0.75, 0.008, d * 0.82);
      for (const f of [0.19, 0.75]) box(maple, u, y + h * f, z + d / 2, w * 0.83, 0.028, 0.018);
    }
  }

  function writingDesk() {
    const dir = Math.sign(art.notebook - art.pc);
    local((art.pc + art.notebook) / 2, 0, 1.029, 0, () => {
      drawers(-0.615 * dir, 0.024, 0.651, 0.784, 0.756, paint, 1);
      for (const s of sides) post(0.847 * dir, 0, 0.318 * s, 0.754, 0.078);
      box(cedar, 0, 0.645, 0.307, 1.813, 0.201, 0.123);
      soft(honey, 0, 0.785, 0, 1.967, 0.132, 0.926);
      box(maple, 0, 0.801, 0.466, 1.862, 0.031, 0.014);
      const x = -0.492 * dir;
      soft(iron, x, 0.912, -0.092, 0.728, 0.134, 0.554);
      soft(ivory, x, 1.301, -0.116, 0.825, 0.686, 0.53, 0.088);
      soft(0x837264, x, 1.346, 0.153, 0.713, 0.072, 0.489, 0.073, 0, PI / 2);
      soft(ink, x, 1.345, 0.189, 0.648, 0.044, 0.412, 0.063, 0, PI / 2);
      for (let i = 0; i < 2; i++)
        box(0x415777, x - 0.196 + i * 0.067, 1.387, 0.214, 0.041, 0.171, 0.012, 0, 0, -0.55);
      box(jade, x + 0.303, 1.045, 0.154, 0.06, 0.039, 0.017);
      box(iron, x - 0.123, 1.045, 0.157, 0.239, 0.026, 0.018);
      soft(iron, x, 0.884, 0.324, 0.747, 0.062, 0.237);
      for (let j = 0; j < 3; j++)
        for (let i = 0; i < 7; i++)
          box(
            i === 6 && j === 1 ? curtain : ivory,
            x + (i - 3) * 0.097,
            0.925,
            0.259 + j * 0.064,
            0.086,
            0.029,
            0.053,
          );
      book(0.449 * dir, 0.852, 0.144, -dir * 0.13, 0.958);
      books(0.421 * dir, 0.852, -0.292, 0.531, 5);
    });
    local(art.picture + 0.74 * dir, 2.318, wall + 0.091, 0, () => {
      soft(cedar, 0, 0, 0, 1.612, 0.104, 1.204, 0.052, 0, PI / 2);
      box(ivory, 0, 0, 0.059, 1.494, 1.091, 0.024);
      box(0x66bed6, 0, 0, 0.078, 1.354, 0.972, 0.024);
      // Little pinned route chart with separate islands and a chain of dots.
      for (const [x, y, w, h] of [
        [-0.366, 0.065, 0.465, 0.657],
        [-0.081, -0.083, 0.429, 0.348],
        [0.268, 0.206, 0.247, 0.16],
        [0.423, -0.159, 0.297, 0.291],
      ]) {
        oval(maple, x, y, 0.097, w, h, 0.014);
        oval(0x88bf54, x, y, 0.113, w * 0.793, h * 0.799, 0.018);
      }
      const trail = [
        [-0.365, -0.14],
        [-0.365, 0.175],
        [-0.126, 0.175],
        [-0.126, -0.124],
        [0.394, -0.124],
        [0.394, 0.193],
        [0.269, 0.193],
      ];
      for (let j = 0; j < trail.length; j++) {
        const [x, y] = trail[j],
          [u, v] = trail[j + 1] || trail[j];
        drum(coral, x, y, 0.166, 0.045, 0.033, 0.045, 8, PI / 2);
        box(milk, (x + u) / 2, (y + v) / 2, 0.14, abs(u - x) + 0.026, abs(y - v) + 0.026, 0.017);
      }
    });
    local(art.picture, 0, 1.014, 0, () => {
      drawers(0, 0, 0.875, 0.694, 0.788, paint, 1);
      plant(-dir * 0.133, 0.694, -0.06, 0.781, honey, blossom);
    });
    finish("Writing desk · PC and trainer notebook");
  }

  function gameCube() {
    const shell = art.consoleShell,
      dir = Math.sign(art.console - art.tv);
    local(art.console, 0, 1, dir * 0.071, () => {
      soft(walnut, 0, 0.11, 0, 0.82, 0.113, 0.826);
      box(walnut, 0, 0.292, -0.31, 0.81, 0.58, 0.18);
      for (const s of sides) box(oak, s * 0.368, 0.291, 0, 0.068, 0.571, 0.784);
      books(0, 0.167, 0.214, 0.64, 8);
      soft(honey, 0, 0.594, 0, 0.892, 0.11, 0.849);
      soft(ink, -0.09 * dir, 0.691, -0.106, 0.565, 0.097, 0.566);
      const x = -0.09 * dir;
      soft(shell, x, 0.915, -0.106, 0.576, 0.41, 0.568, 0.053);
      drum(ink, x, 1.12, -0.106, 0.207, 0.016, 0.207, 24);
      drum(0x433c6a, x, 1.132, -0.106, 0.173, 0.012, 0.173, 24);
      box(silver, x, 1.144, -0.106, 0.135, 0.009, 0.135, PI / 4);
      box(ink, x, 1.15, -0.106, 0.077, 0.009, 0.077, PI / 4);
      for (const s of sides) drum(silver, x + 0.203 * s, 1.124, 0.081, 0.041, 0.023);
      soft(silver, x, 0.957, 0.181, 0.536, 0.038, 0.204, 0.043, 0, PI / 2);
      for (let i = 0; i < 4; i++)
        drum(ink, x + 0.12 * (i - 1.5), 0.976, 0.207, 0.044, 0.021, 0.044, 10, PI / 2);
      for (const s of sides) box(iron, x + s * 0.122, 0.895, 0.21, 0.168, 0.029, 0.021);
      line(
        ink,
        [
          [x - 0.18, 0.977, 0.22],
          [x - 0.18, 0.846, 0.308],
          [-0.227, 0.677, 0.36],
          [-0.156, 0.663, 0.248],
          [0.08, 0.701, 0.26],
        ],
        0.013,
      );
      local(0.089, 0.712, 0.3, -0.157, () => {
        oval(shell, 0, 0, 0, 0.493, 0.149, 0.208);
        for (const s of sides) oval(shell, s * 0.166, -0.018, 0.055, 0.145, 0.141, 0.251, s * 0.4);
        for (const [u, v, c] of [
          [-0.132, -0.024, silver],
          [0.108, 0.043, gold],
          [0.144, -0.041, leaf],
          [0.06, -0.04, coral],
        ])
          drum(c, u, 0.067, v, 0.034, 0.04, 0.035, 8);
      });
    });
    television();
    finish("GameCube · wired controller and television");
  }

  function clock() {
    local(art.clock, 0, wall, 0, () => {
      const y = 2.203;
      soft(cedar, 0, 1.671, 0.184, 0.761, 0.286, 1.663, 0.194, 0, PI / 2);
      soft(walnut, 0, 1.385, 0.343, 0.548, 0.071, 0.893, 0.221, 0, PI / 2);
      box(maple, -0.036, 1.499, 0.399, 0.042, 0.603, 0.049, 0, 0, -0.148);
      drum(gold, -0.079, 1.233, 0.413, 0.143, 0.08, 0.152, 20, PI / 2);
      oval(ivory, -0.12, 1.293, 0.454, 0.063, 0.035, 0.011);
      for (const s of sides) post(s * 0.316, 0.985, 0.38, 0.853, 0.054);
      soft(honey, 0, 0.925, 0.297, 0.878, 0.109, 0.493);
      oval(cedar, 0, 2.813, 0.287, 0.53, 0.438, 0.202);
      oval(gold, 0, 2.942, 0.394, 0.134, 0.117, 0.112);
      for (const [z, r, c] of [
        [0.32, 0.657, walnut],
        [0.436, 0.626, oak],
        [0.509, 0.566, gold],
        [0.542, 0.531, ink],
        [0.57, 0.484, 0xfff4c8],
      ])
        drum(c, 0, y, z, r, z < 0.5 ? 0.181 : 0.057, r + 0.009, 40, PI / 2);
      for (let j = 0; j < 12; j++) {
        const a = (tau * j) / 12,
          big = j % 3 === 0;
        box(
          big ? 0xa53231 : ink,
          0.403 * sin(a),
          y + 0.403 * cos(a),
          0.61,
          big ? 0.064 : 0.034,
          big ? 0.112 : 0.075,
          0.025,
          0,
          0,
          -a,
        );
      }
      for (const [a, l, z, w, c] of [
        [-1, 0.256, 0.645, 0.066, ink],
        [1.045, 0.347, 0.664, 0.043, ink],
        [2.84, 0.383, 0.691, 0.02, coral],
      ])
        box(c, (sin(a) * l) / 2, y + (cos(a) * l) / 2, z, w, l, 0.025, 0, 0, -a);
      oval(gold, 0, y, 0.704, 0.122, 0.123, 0.065);
      // A low toy chest below the pendulum gives the blocked cell a base.
      drawers(0, 0.774, 0.854, 0.508, 0.734, paint, 1);
      if (blossom) plant(0.13, 0.509, 0.826, 0.488, curtain, true);
      else
        local(0, 0.509, 0.873, 0.174, () => {
          // A little pond yacht to echo the compass on the rug.
          soft(paint, 0, 0.052, 0, 0.571, 0.093, 0.196, 0.084);
          soft(maple, 0, 0.098, 0, 0.672, 0.045, 0.217, 0.099);
          box(oak, 0.03, 0.283, 0, 0.029, 0.361, 0.029);
          for (const s of sides) {
            const a = 0.03 + s * 0.025;
            put(
              geometry([a, 0.139, 0, a + s * 0.237, 0.139, 0, a, 0.422, 0], s > 0 ? [0, 1, 2] : [0, 2, 1]),
              s > 0 ? ivory : coral,
              0,
              0,
              0,
            );
          }
        });
    });
    finish("Pendulum clock · brass bezel and hands");
  }

  function bed() {
    // Only the centre of the foot tile is blocked. Keep the pillow and high
    // posts inside its silhouette rather than covering the open row behind it.
    local(art.bed, 0, 5, 0, () => {
      for (const s of sides)
        for (const t of sides) post(s * 0.466, 0, t * 0.489, t < 0 ? 0.977 : 0.498, 0.063);
      soft(cedar, 0, 0.791, -0.505, 0.935, 0.094, 0.443, 0.153, 0, PI / 2);
      soft(honey, 0, 0.833, -0.449, 0.796, 0.033, 0.214, 0.093, 0, PI / 2);
      line(
        maple,
        [
          [-0.467, 0.933, -0.492],
          [-0.269, 1.006, -0.492],
          [0, 1.069, -0.492],
          [0.269, 1.006, -0.492],
          [0.467, 0.933, -0.492],
        ],
        0.047,
      );
      soft(cedar, 0, 0.231, 0, 0.986, 0.179, 1.084, 0.081);
      soft(honey, 0, 0.326, 0, 1.008, 0.064, 1.086);
      soft(ivory, 0, 0.411, 0, 0.946, 0.191, 1.016, 0.109);
      soft(milk, -0.025, 0.603, -0.287, 0.738, 0.233, 0.383, 0.157, -0.078, 0.286);
      for (const s of sides)
        box(cloth, -0.021 + s * 0.232, 0.708, -0.286 + s * 0.017, 0.033, 0.018, 0.288, -0.078, 0.286);
      // The quilt rolls over both edges. A stitched hem turns down at the foot.
      sheet(
        cloth,
        18,
        14,
        (u, v) => {
          const dx = 2 * u - 1,
            edge = abs(dx) ** 8,
            drop = (1 - v) ** 10;
          const fold = 0.022 * sin(9 * PI * u + v * 1.9) * (0.42 + edge);
          return [
            dx * (0.586 - 0.071 * edge),
            0.616 - 0.252 * edge - 0.201 * drop + fold,
            0.527 - 0.72 * v + 0.042 * sin(PI * v) + 0.015 * cos(u * 14),
          ];
        },
        (x, y, z, i) => {
          const row = Math.floor(i / 19);
          if (row >= 12 || row === 4) tint.set(row === 4 ? maple : milk);
          return 0.77 + 0.27 * cos(((i % 19) - 9) / 6) + 0.035 * sin((row * PI) / 2);
        },
      );
      soft(milk, 0, 0.619, -0.087, 0.976, 0.103, 0.162, 0.079);
      for (const u of [-0.221, 0, 0.221]) box(ivory, u, 0.634, 0.161, 0.099, 0.021, 0.099, PI / 4);
      box(cedar, 0, 0.287, 0.526, 0.958, 0.203, 0.061);
      soft(honey, 0, 0.397, 0.536, 0.913, 0.079, 0.1);
    });
    finish("Carved bed · turned posts and folded quilt");
  }

  function fridge() {
    const dir = Math.sign(art.fridge - middle);
    local(art.fridge, 0, 1.927, 0, () => {
      soft(iron, 0, 0.124, 0, 0.851, 0.226, 0.877);
      soft(art.enamel, 0, 1.147, -0.095, 0.923, 2.079, 0.82, 0.126);
      for (const [y, height] of [
        [0.749, 1.214],
        [1.778, 0.794],
      ]) {
        soft(jade, 0, y, 0.303, 0.885, 0.176, height - 0.028, 0.086, 0, PI / 2);
        soft(art.enamel, 0, y, 0.397, 0.915, 0.212, height - 0.039, 0.083, 0, PI / 2);
        const x = -0.321 * dir,
          h = y > 1 ? 1.682 : 1.029;
        line(
          silver,
          [
            [x, h + 0.155, 0.48],
            [x, h + 0.128, 0.579],
            [x, h - 0.128, 0.579],
            [x, h - 0.155, 0.48],
          ],
          0.033,
          7,
        );
      }
      for (const [x, y, c] of [
        [0.16, 1.942, coral],
        [-0.071, 1.65, paint],
        [0.187, 1.121, gold],
      ]) {
        box(ivory, dir * x, y - 0.098, 0.514, 0.223, 0.265, 0.018, 0, 0, x);
        box(c, dir * x, y - 0.088, 0.526, 0.18, 0.143, 0.014, 0, 0, x);
        oval(c, dir * x, y, 0.536, 0.085, 0.083, 0.047);
      }
      plant(0, 2.186, -0.029, 0.734, paint);
    });
  }

  function cup(x, y, z, size, color, dir = 1) {
    local(
      x,
      y,
      z,
      0,
      () => {
        drum(color, 0, 0.107, 0, 0.133, 0.214, 0.093);
        drum(ivory, 0, 0.211, 0, 0.139, 0.029, 0.134);
        drum(0x794032, 0, 0.229, 0, 0.114, 0.009);
        line(
          color,
          [
            [dir * 0.111, 0.171, 0],
            [dir * 0.216, 0.166, 0],
            [dir * 0.19, 0.076, 0],
            [dir * 0.092, 0.057, 0],
          ],
          0.022,
          6,
        );
      },
      size,
    );
  }

  function kitchen() {
    fridge();
    const dir = Math.sign(art.fridge - middle);
    local(art.sink, 0, 1.917, 0, () => {
      drawers(0, 0, 1.99, 0.899, 0.957, paint, 3);
      soft(ivory, 0, 0.928, 0, 1.997, 0.12, 1.054);
      const x = dir * 0.332;
      soft(iron, x, 0.996, 0.076, 1.048, 0.04, 0.692, 0.123);
      soft(silver, x, 1.006, 0.072, 0.953, 0.037, 0.619, 0.099);
      soft(0x507a8d, x, 1.027, 0.074, 0.819, 0.018, 0.479, 0.108);
      drum(iron, x, 1.038, 0.108, 0.075, 0.009);
      line(
        silver,
        [
          [x, 0.994, -0.31],
          [x, 1.329, -0.31],
          [x, 1.415, -0.113],
          [x, 1.313, 0.045],
        ],
        0.043,
      );
      for (const s of sides) {
        drum(iron, x + s * 0.197, 1.038, -0.308, 0.066, 0.095);
        drum(s < 0 ? coral : sky, x + s * 0.197, 1.103, -0.308, 0.069, 0.057);
      }
      for (let j = 0; j < 4; j++) {
        const u = -0.57 * dir,
          y = 1.036 + j * 0.055;
        drum(j % 2 ? ivory : art.enamel, u, y, 0.128, 0.261, 0.068, 0.167, 18);
      }
      cup(-0.57 * dir, 1.234, 0.109, 0.952, curtain);
      plant(-0.732 * dir, 0.991, -0.289, 0.459, coral);
      box(maple, 0.312, 0.799, 0.508, 0.382, 0.061, 0.079);
      sheet(
        ivory,
        8,
        4,
        (u, v) => [0.151 + 0.32 * u, 0.336 + v * 0.49, 0.552 + 0.029 * sin(u * tau * 2)],
        (x, y) => {
          if (y < 0.39) tint.set(curtain);
          return 0.94;
        },
      );
    });
    local(art.hutch, 0, 1.89, 0, () => {
      drawers(0, 0, 1.896, 0.747, 0.912, oak);
      box(walnut, 0, 1.423, -0.3, 1.87, 1.369, 0.204);
      for (const s of sides) box(cedar, s * 0.87, 1.393, -0.003, 0.131, 1.44, 0.766);
      box(oak, 0, 1.314, 0, 1.761, 0.079, 0.748);
      for (let i = 0; i < 6; i++) {
        const x = (i - 2.5) * 0.262;
        const c = [art.enamel, ivory, curtain, piping, ivory, art.enamel][i];
        drum(c, x, 0.867, 0.087, 0.107, 0.227, 0.103);
        drum(c, x, 1.021, 0.087, 0.072, 0.092, 0.107);
        drum(honey, x, 1.081, 0.087, 0.08, 0.051);
        box(ivory, x, 0.894, 0.194, 0.126, 0.082, 0.019);
      }
      for (const s of sides) {
        const x = s * 0.427;
        for (const [r, c, z] of [
          [0.287, milk, -0.018],
          [0.247, paint, 0.012],
          [0.213, ivory, 0.041],
        ])
          drum(c, x, 1.654, z, r, 0.041, r, 20, PI / 2);
        cup(x - s * 0.096, 1.355, 0.209, 0.927, art.enamel, s);
      }
      soft(oak, 0, 2.065, -0.01, 1.942, 0.148, 0.907);
      soft(honey, 0, 2.166, -0.01, 1.99, 0.074, 0.957);
      for (let i = 0; i < 6; i++)
        oval(i % 2 ? ivory : curtain, (i - 2.5) * 0.288, 2.031, 0.441, 0.311, 0.267, 0.09);
      plant(-0.549, 2.204, 0.024, 0.744, jade, true);
      for (const x of [0.215, 0.566]) {
        oval(art.enamel, x, 2.393, 0, 0.338, 0.388, 0.338);
        drum(ivory, x, 2.592, 0, 0.089, 0.128, 0.097);
        drum(cedar, x, 2.68, 0, 0.079, 0.053);
      }
    });
    finish("Kitchen · magnets, dishes and herb pots");
  }

  function carton(x, y, z, scale, yaw, open) {
    local(
      x,
      y,
      z,
      yaw,
      () => {
        const kraft = 0xcf874a,
          tape = 0xf3c076;
        soft(kraft, 0, 0.345, 0, 0.873, 0.69, 0.774, 0.027);
        box(ivory, -0.16, 0.28, 0.39, 0.358, 0.207, 0.013);
        for (let i = 0; i < 4; i++)
          box(walnut, -0.281 + i * 0.047, 0.285, 0.401, i % 2 ? 0.017 : 0.03, 0.126, 0.009);
        for (const u of [0.183, 0.298]) {
          box(cedar, u, 0.26, 0.393, 0.034, 0.166, 0.022);
          for (const s of sides) box(cedar, u + s * 0.022, 0.314, 0.392, 0.038, 0.081, 0.022, 0, 0, s * 0.71);
        }
        if (open) {
          box(walnut, 0, 0.683, 0, 0.811, 0.028, 0.729);
          for (const s of sides) {
            box(honey, s * 0.467, 0.81, 0, 0.273, 0.046, 0.761, 0, 0, s * 1.252);
            box(honey, 0, 0.772, s * 0.496, 0.867, 0.045, 0.33, 0, -s * 0.672);
          }
          books(-0.068, 0.697, 0.023, 0.649, 5);
        } else {
          box(honey, 0, 0.671, 0, 0.889, 0.074, 0.786);
          box(tape, 0, 0.715, 0, 0.156, 0.017, 0.787);
          box(tape, 0, 0.597, 0.398, 0.157, 0.241, 0.017);
          box(cedar, 0, 0.728, 0, 0.017, 0.01, 0.77);
        }
      },
      scale,
    );
  }

  function cartons() {
    const s = Math.sign(art.boxes - middle);
    // The movers cross row 3. Stack their cartons in the blocked alcove.
    carton(art.boxes, 0, 1.98, 0.988, s * 0.049);
    carton(art.boxes, 0.71, 2.008, 0.789, -s * 0.164, true);
    local(art.boxes - 0.217 * s, 2.599, wall + 0.1, 0, () => {
      soft(oak, 0, 0, 0, 1.126, 0.131, 0.225, 0.071, 0, PI / 2);
      for (const x of [-0.392, 0, 0.392]) {
        drum(cedar, x, 0, 0.101, 0.039, 0.183, 0.06, 8, PI / 2);
        oval(gold, x, 0, 0.192, 0.119, 0.119, 0.08);
      }
      if (s > 0) {
        // Straw hat and twill band on the entry peg.
        drum(maple, 0, -0.173, 0.147, 0.412, 0.051, 0.432, 24, 1.326);
        drum(curtain, 0, -0.147, 0.223, 0.246, 0.117, 0.249, 20, 1.326);
        drum(honey, 0, -0.111, 0.352, 0.19, 0.166, 0.24, 20, 1.326);
      } else {
        // A slung leather field bag with a brass clasp.
        line(
          cedar,
          [
            [-0.317, -0.428, 0.124],
            [0, 0.054, 0.135],
            [0.306, -0.428, 0.124],
          ],
          0.038,
        );
        soft(curtain, 0, -0.555, 0.134, 0.715, 0.242, 0.483, 0.112, 0, PI / 2);
        soft(cedar, 0, -0.443, 0.234, 0.678, 0.087, 0.271, 0.101, 0, PI / 2);
        box(gold, 0, -0.56, 0.294, 0.119, 0.14, 0.052);
      }
    });
    finish("Move-in cartons · stamped kraft and open flaps");
  }

  function island() {
    television();
    local(art.counter, 0, 4, 0, () => {
      drawers(0, 0, 1.904, 0.798, 0.901, art.enamel, 3);
      soft(ivory, 0, 0.817, 0, 1.957, 0.099, 0.974);
      const s = Math.sign(art.counter - art.tv);
      book(-0.349 * s, 0.871, -0.004, s * 0.123, 0.973);
      plant(0.531 * s, 0.867, -0.046, 0.744, paint, true);
    });
    finish("Television and cookbook counter");
  }

  function dining() {
    local(art.table, 0, 6.5, 0, () => {
      // Four green chairs tuck into the table footprint with their backs
      // visible above the cloth. Both side aisles stay clear for the parents.
      for (const s of sides)
        for (const t of sides) {
          const x = 0.723 * s,
            z = 0.443 * t;
          for (const dz of [-0.233, 0.233]) {
            post(x + 0.191 * s, 0.02, z + dz, 0.89, 0.05);
            box(cedar, x - 0.184 * s, 0.233, z + dz, 0.062, 0.42, 0.076);
          }
          soft(cedar, x, 0.426, z, 0.481, 0.092, 0.583, 0.06);
          soft(0x74b454, x, 0.496, z, 0.481, 0.112, 0.588, 0.069);
          soft(0x73b34b, x + 0.189 * s, 0.838, z, 0.12, 0.336, 0.523, 0.056);
          soft(0xadd44d, x + 0.189 * s, 0.998, z, 0.158, 0.091, 0.59);
          post(0.481 * s, 0.02, 0.712 * t, 0.716, 0.078);
        }
      soft(cedar, 0, 0.723, 0, 1.282, 0.153, 1.788, 0.176);
      soft(honey, 0, 0.79, 0, 1.376, 0.097, 1.841, 0.19);
      soft(cloth, 0, 0.842, 0, 1.293, 0.036, 1.769, 0.233);
      soft(ivory, 0, 0.862, 0, 1.176, 0.017, 1.637, 0.218);
      soft(cloth, 0, 0.874, 0, 1.118, 0.015, 1.579, 0.194);
      for (const s of sides) {
        sheet(
          cloth,
          16,
          5,
          (u, v) => {
            const scallop = cos(u * tau * 4);
            return [
              (u - 0.5) * 0.793,
              0.6 + 0.263 * v - 0.034 * scallop * (1 - v),
              s * (0.93 + (1 - v) * 0.022 * scallop),
            ];
          },
          (x, y, z, i) => {
            if (Math.floor(i / 17) === 1) tint.set(ivory);
            return 0.9;
          },
        );
        box(ivory, 0, 0.887, s * 0.622, 1.041, 0.01, 0.062);
      }
      drum(paint, -0.069, 0.912, 0.29, 0.271, 0.061, 0.186, 18);
      drum(milk, -0.069, 0.948, 0.29, 0.261, 0.024, 0.24, 18);
      for (const [x, z, c] of [
        [-0.147, 0.2, 0xf37d22],
        [0.064, 0.264, leaf],
        [-0.14, 0.404, coral],
      ]) {
        oval(c, x, 1.019, z, 0.208, 0.187, 0.193);
        oval(jade, x + 0.032, 1.112, z, 0.095, 0.04, 0.068, -0.34);
      }
      const pot = art.fridge === 0 ? 0x4b9ea1 : 0xe7735a;
      oval(pot, 0.051, 1.059, -0.279, 0.397, 0.353, 0.375);
      drum(ivory, 0.051, 1.197, -0.279, 0.141, 0.052, 0.15);
      oval(pot, 0.051, 1.225, -0.279, 0.273, 0.087, 0.283);
      oval(gold, 0.051, 1.287, -0.279, 0.09, 0.087, 0.09);
      line(
        pot,
        [
          [0.181, 1.12, -0.279],
          [0.331, 1.155, -0.279],
          [0.325, 1, -0.279],
          [0.192, 0.969, -0.279],
        ],
        0.033,
      );
      line(
        pot,
        [
          [-0.086, 1.017, -0.279],
          [-0.186, 1.076, -0.279],
          [-0.246, 1.169, -0.279],
        ],
        0.057,
      );
      for (const s of sides) {
        drum(ivory, s * 0.374, 0.896, s * 0.241, 0.145, 0.022);
        cup(s * 0.374, 0.908, s * 0.241, 0.762, pot, s);
      }
    });
    finish("Breakfast · tea and fruit for two");
  }

  function windowBoxes() {
    // The planting sits on the cut edges of the house, clear of the two
    // outer walking lanes. Stagger the bunches so they frame the furniture.
    for (const s of sides) {
      const inner = bedroom ? art.bed : gate;
      const near = Math.sign(inner - middle) === s;
      const z = near ? (bedroom ? 3.62 : 4.58) : south - 1.58;
      const x = middle + (width / 2 + 0.268) * s;
      local(x, 0.338, z, 0, () => {
        for (const t of sides) {
          box(cedar, 0, -0.164, 0.553 * t, 0.508, 0.383, 0.108);
          box(oak, 0, -0.3, 0.553 * t, 0.114, 0.485, 0.123, 0, 0, -s * 0.73);
        }
        soft(paint, 0, 0.133, 0, 0.539, 0.301, 1.591, 0.066);
        soft(honey, 0, 0.269, 0, 0.579, 0.11, 1.643, 0.064);
        soft(walnut, 0, 0.323, 0, 0.465, 0.043, 1.503);
        for (let i = 0; i < 3; i++)
          plant(
            0.066 * s * (i === 1 ? -1 : 1),
            0.163,
            0.497 * (i - 1),
            i === 1 ? 0.749 : 0.611,
            jade,
            i === (near ? 1 : 0),
          );
        for (let i = 0; i < 9; i++) {
          const t = i / 9;
          oval(
            choose([0x359557, 0x67a638, 0xa6cc43]),
            0.181 * s,
            0.382 + 0.086 * cos(i * 4),
            1.42 * (t - 0.44),
            0.157,
            0.137,
            0.353,
            s * (0.72 + 0.47 * sin(2.4 * i)),
            -0.55,
          );
        }
      });
    }
    finish("Herbs along the cutaway ledges");
  }

  floor();
  apron();
  walls();
  staircase();
  windowBoxes();
  if (bedroom) {
    rug(art.mat, 4.5, 3.72, 3.72);
    writingDesk();
    gameCube();
    clock();
    bed();
  } else {
    rug(art.table, 6.5, 5.67, 3.59);
    kitchen();
    cartons();
    island();
    dining();
  }
}
