// Oldale, west of the mart. The woman ranges across the east half of the rug.
export const indoor = true;
export const name = "Oldale Town · House 1";
export const actors = { 1: 4 };

const { abs, min, max, sin, cos, exp, hypot, PI, sqrt } = Math;
const tau = 2 * PI,
  sides = [-1, 1];
const ink = 0x30273b,
  plum = 0x602e37,
  walnut = 0x894038,
  cherry = 0xb25234;
const oak = 0xc77638,
  honey = 0xeea84d,
  butter = 0xffdb85,
  cream = 0xffefc7;
const white = 0xfff8e6,
  brass = 0xd88729,
  gold = 0xffc438,
  berry = 0xd73a39;
const pine = 0x155450,
  jade = 0x30937c,
  celadon = 0x90d9bd,
  blue = 0x435f91;

// Both houses were built by the same carpenter. Share the millwork, floor,
// window and potted trees. The two rooms have separate furniture and staging.
export function oldaleRoom({ T, root, map, random }, style) {
  const { width, height } = map,
    mid = (width - 1) / 2,
    end = height - 0.5;
  const gate = (map.warps[0].x + map.warps[1].x) / 2;
  const { trim, rail, boards, curtain, recess } = style;
  const pick = (a) => a[Math.floor(random() * a.length)];
  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 });
  const palette = new Map();
  function paint(c) {
    if (c.isColor) return c;
    if (!palette.has(c)) palette.set(c, new T.Color(c));
    return palette.get(c);
  }
  const tone = (c, k) => paint(c).clone().multiplyScalar(k);
  const mix = (c, d, k) => paint(c).clone().lerp(paint(d), k);
  let pos = [],
    norm = [],
    colors = [],
    index = [];
  function finish(label) {
    const g = new T.BufferGeometry();
    for (const [key, a] of Object.entries({ position: pos, normal: norm, color: colors }))
      g.setAttribute(key, new T.Float32BufferAttribute(a, 3));
    g.setIndex(index);
    const mesh = new T.Mesh(g, material);
    mesh.name = label;
    mesh.castShadow = mesh.receiveShadow = true;
    root.add(mesh);
    pos = [];
    norm = [];
    colors = [];
    index = [];
  }

  // Accumulate directly in room coordinates. This keeps small hardware,
  // stitches and foliage in the same indexed draw as their parent.
  let frame = new T.Matrix4();
  const pose = new T.Object3D(),
    m = new T.Matrix4(),
    normal = new T.Matrix3();
  const p = new T.Vector3(),
    n = new T.Vector3();
  function at(x, y, z, yaw, draw, scale = 1, pitch = 0, roll = 0) {
    const saved = frame;
    frame = saved.clone().multiply(
      new T.Matrix4()
        .makeRotationFromEuler(new T.Euler(pitch, yaw, roll, "YXZ"))
        .scale(p.setScalar(scale))
        .setPosition(x, y, z),
    );
    draw();
    frame = saved;
  }
  function put(g, c, x, y, z, w = 1, h = 1, d = 1, yaw = 0, pitch = 0, roll = 0) {
    pose.position.set(x, y, z);
    pose.rotation.set(pitch, yaw, roll, "YXZ");
    pose.scale.set(w, h, d);
    pose.updateMatrix();
    m.multiplyMatrices(frame, pose.matrix);
    normal.getNormalMatrix(m);
    const base = pos.length / 3,
      a = g.attributes;
    const flat = typeof c !== "function" && paint(c);
    for (let i = 0; i < a.position.count; i++) {
      p.fromBufferAttribute(a.position, i).applyMatrix4(m);
      n.fromBufferAttribute(a.normal, i).applyNormalMatrix(normal);
      pos.push(p.x, p.y, p.z);
      norm.push(n.x, n.y, n.z);
      const base = flat || paint(c(p.x, p.y, p.z, i));
      const tint = style.light ? style.light(base, p.x, p.y, p.z) : base;
      const f =
        (0.86 + 0.14 * n.y + 0.053 * n.z) * (p.y < 0.025 || !flat ? 1 : 0.72 + 0.28 * min(1, p.y * 1.9));
      colors.push(tint.r * f, tint.g * (0.06 + 0.94 * f), tint.b * (0.21 + 0.79 * f));
    }
    for (const i of g.index.array) index.push(i + base);
  }
  function geometry(v, f, normals) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(v, 3));
    g.setIndex(f);
    if (normals) g.setAttribute("normal", new T.Float32BufferAttribute(normals, 3));
    else g.computeVertexNormals();
    return g;
  }
  // U runs east, V up the face or towards the back of the room.
  function sheet(c, cols, rows, point) {
    const v = [],
      f = [];
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++) {
        const k = v.length / 3;
        v.push(...point(i / cols, j / rows));
        if (j && i) f.push(k - cols - 2, k - cols - 1, k, k, k - 1, k - cols - 2);
      }
    put(geometry(v, f), c, 0, 0, 0);
  }
  function disc(c, x, y, z, radius, count) {
    const v = [x, y, z],
      f = [];
    for (let i = 0; i < count; i++) {
      const a = (tau * i) / count;
      v.push(x + radius * sin(a), y, z + radius * cos(a));
      f.push(0, 1 + i, 1 + ((i + 1) % count));
    }
    put(geometry(v, f), c, 0, 0, 0);
  }
  const cube = new T.BoxGeometry(),
    orb = new T.SphereGeometry(1, 10, 6);
  const button = new T.SphereGeometry(1, 7, 4);
  const bar = (...args) => put(cube, ...args);
  function oval(c, x, y, z, rx, ry, rz, ...angles) {
    put(max(rx, ry, rz) < 0.153 ? button : orb, c, x, y, z, rx, ry, rz, ...angles);
  }
  function drum(c, x, y, z, r, h, bottom = r, count = 12, pitch = 0) {
    put(new T.CylinderGeometry(r, bottom, h, count), c, x, y, z, 1, 1, 1, 0, pitch);
  }
  function turned(c, x, y, z, profile, count = 14) {
    put(
      new T.LatheGeometry(
        profile.map(([r, h]) => new T.Vector2(r, h)),
        count,
      ),
      c,
      x,
      y,
      z,
    );
  }
  function line(c, r, points, steps = 9) {
    const curve = new T.CatmullRomCurve3(points.map((a) => new T.Vector3(...a)));
    put(new T.TubeGeometry(curve, steps, r, 6), c, 0, 0, 0);
  }

  // Rounded outlines with an eased shoulder, a straight vertical band and
  // separate cap normals. Rotate onto edge for cushions, glass, raised panels.
  function slab(c, x, y, z, w, h, d, r = 0.055, yaw = 0, pitch = 0, roll = 0) {
    r = min(r, w * 0.48, d * 0.48);
    const b = min(0.42 * h, 0.58 * r, 0.043),
      v = [],
      normals = [],
      f = [];
    for (let row = 0; row < 4; row++) {
      const s = row < 2 ? -1 : 1,
        cap = row === 0 || row === 3;
      for (let i = 0; i < 12; i++) {
        const corner = Math.floor(i / 3),
          a = ((corner + 0.5 * (i % 3)) * PI) / 2;
        const R = cap ? r - b : r,
          k = row * 12 + i,
          l = row * 12 + ((i + 1) % 12);
        v.push(
          (corner < 2 ? 1 : -1) * (w / 2 - r) + sin(a) * R,
          s * (h / 2 - (cap ? 0 : b)),
          (corner === 0 || corner === 3 ? 1 : -1) * (d / 2 - r) + cos(a) * R,
        );
        if (cap) normals.push(0, s, 0);
        else normals.push(sin(a), 0, cos(a));
        if (row < 3) f.push(k, l, k + 12, k + 12, l, l + 12);
        if (cap && i > 0 && i < 11) {
          if (s < 0) f.push(0, l, k);
          else f.push(36, k, l);
        }
      }
    }
    put(geometry(v, f, normals), c, x, y, z, 1, 1, 1, yaw, pitch, roll);
  }
  const panel = (c, x, y, z, w, h, d, r, yaw = 0) => slab(c, x, y, z, w, d, h, r, yaw, PI / 2);
  function knob(x, y, z) {
    drum(walnut, x, y, z, 0.052, 0.03, 0.054, 10, PI / 2);
    oval(gold, x, y, z + 0.032, 0.047, 0.046, 0.044);
    oval(butter, x + 0.009, y + 0.022, z + 0.062, 0.019, 0.015, 0.014);
  }

  // Project both openings onto timber and carpet. Darken under the furniture,
  // at the cut edges and in the inset behind the trees.
  const blocked = [];
  for (let z = 1; z < height; z++) for (let x = 0; x < width; x++) if (map.solid(x, z)) blocked.push([x, z]);
  function ground(c, x, z) {
    let dist = min(x + 0.53, width - 0.47 - x, end + 0.1 - z, z - (x > recess ? -0.5 : 0.5));
    for (const [u, v] of blocked)
      dist = min(dist, hypot(max(0, abs(u - x) - 0.345), max(0, abs(v - z) - 0.345)));
    const light = (u, v) =>
      exp(-(u ** 6) - v ** 6) * (1 - 0.76 * exp(-115 * u * u)) * (1 - 0.6 * exp(-80 * v * v));
    const sun =
      light((x - 5 + 0.44 * (z - 1)) / 0.92, (z - 4) / 1.86) +
      0.64 * light((x - gate - 0.29 * (end - z)) / 1.04, (end - z - 1.43) / 1.67);
    const base = 0.896 + 0.079 * sin(x * 1.61 + z * 0.67) + 0.041 * cos(x * 3 - z * 2.8);
    const occlusion = 1 - 0.68 * exp(-max(0, dist) * 4.1);
    const glow = sun * occlusion * (0.87 + 0.122 * sin(7 * x + 3 * z) * cos(5 * z - x));
    const col = tone(c, base * occlusion + 0.26 * glow);
    col.b += 0.053 * (1 - occlusion);
    col.r += 0.22 * glow;
    col.g += 0.17 * glow;
    col.b += 0.071 * glow;
    return col;
  }

  function flooring() {
    slab(plum, mid, -0.36, midFloor, width + 0.35, 0.36, end + 0.78, 0.19);
    slab(walnut, mid, -0.181, midFloor, width + 0.44, 0.15, end + 0.86, 0.14);
    slab(honey, mid, -0.116, midFloor, width + 0.46, 0.042, end + 0.88);
    slab(0x73362a, mid, -0.08, midFloor, width + 0.34, 0.12, end + 0.76);
    const rows = 2 * height;
    for (let j = 0; j < rows; j++) {
      const z = 0.5 * j - 0.25;
      let left = -0.5;
      while (left < width - 0.51) {
        let right = left + (left < 0 ? 0.86 + ((j * 1.7) % 3.16) : 2.4 + random() * 2.38);
        if (right > width - 1.35) right = width - 0.5;
        const w = right - left,
          tint = tone(pick(boards), 0.947 + 0.1 * random());
        const nx = Math.ceil(w * 10);
        sheet(
          (x, y, z, i) => {
            const edge = i % (nx + 1) === 0 || i % (nx + 1) === nx || i <= nx || i >= 6 * (nx + 1);
            const grain = sin(z * 52 + x * 1.8) * 0.029 + sin(z * 29 - x * 3) * 0.042;
            return ground(tone(tint, edge ? 0.75 : 1 + grain), x, z);
          },
          nx,
          6,
          (u, v) => [
            left + 0.004 + (w - 0.008) * u,
            u === 0 || v === 0 || u === 1 || v === 1 ? -0.018 : -0.012,
            z + [0.245, 0.22, 0.116, 0, -0.116, -0.22, -0.245][Math.round(v * 6)],
          ],
        );
        for (let k = 0; k < w * 1.55; k++) {
          const len = min(w * 0.64, 0.18 + random() * 0.92);
          const X = left + 0.055 + (w - len - 0.11) * random(),
            Z = z + 0.35 * (random() - 0.5);
          const pigment = tone(tint, k % 3 ? 0.83 : 1.14);
          sheet(
            (x, y, z) => ground(pigment, x, z),
            5,
            1,
            (u, v) => [
              X + len * u,
              -0.008,
              Z + 0.009 * sin(tau * u) + (0.5 - v) * (0.003 + 0.016 * sin(PI * u)),
            ],
          );
        }
        left = right;
      }
    }
    finish("Sunlit floorboards");
  }

  function shell() {
    // The back wall jogs north at x=7.5 in House 1. The two floor cells
    // behind the trees are nonsolid but disconnected from the entrance.
    function wall(a, b, z) {
      const x = (a + b) / 2,
        w = b - a;
      bar(0xffe5ad, x, 1.51, z - 0.135, w, 3.06, 0.27);
      bar(rail, x, 0.52, z + 0.03, w, 1.05, 0.11);
      const count = Math.round(w / 0.37);
      for (let i = 0; i < count; i++) {
        const center = a + (w * (i + 0.5)) / count;
        panel(
          tone(rail, 0.97 + random() * 0.23),
          center,
          0.53,
          z + 0.085,
          w / count - 0.013,
          0.82,
          0.045,
          0.046,
        );
      }
      for (const [y, h, d, c] of [
        [0.096, 0.19, 0.23, trim],
        [0.978, 0.09, 0.18, trim],
        [1.07, 0.113, 0.24, honey],
        [1.148, 0.042, 0.15, butter],
        [2.79, 0.05, 0.09, honey],
        [2.91, 0.16, 0.18, trim],
        [3.024, 0.118, 0.39, walnut],
        [3.118, 0.104, 0.46, oak],
      ]) {
        slab(c, x, y, z - 0.034, w + 0.04, h, d, 0.035);
      }
      // Printed sprigs below the picture rail.
      for (let u = a + 0.23; u < b - 0.12; u += 0.36) {
        for (const s of sides)
          oval(0xe5b06d, u + 0.047 * s, 2.65, z + 0.009, 0.032, 0.072, 0.014, 0, 0, -0.78 * s);
        oval(0xd5754a, u, 2.722, z + 0.02, 0.032, 0.039, 0.019);
      }
    }
    wall(-0.59, min(width - 0.41, recess), 0.485);
    // Below the window, carry the skirting out to the edge of the blocked
    // row. Leave the return in the northeast bay open down to the boards.
    const sill = style.sill;
    slab(trim, sill, 0.433, 0.937, 4.015, 0.872, 0.931);
    for (let i = 0; i < 12; i++)
      panel(
        tone(rail, 0.96 + 0.14 * random()),
        sill + (i - 5.5) / 3,
        0.429,
        1.407,
        0.32,
        0.719,
        0.068,
        0.039,
      );
    slab(trim, sill, 0.117, 1.393, 4.018, 0.164, 0.162);
    slab(honey, sill, 0.808, 0.973, 4.053, 0.098, 0.998);
    slab(butter, sill, 0.865, 0.98, 4.072, 0.043, 1.023);
    if (recess < width - 0.5) {
      wall(recess, width - 0.41, -0.49);
      bar(trim, recess - 0.066, 1.52, -0.05, 0.132, 3.06, 1.12);
      slab(oak, recess - 0.05, 3.118, -0.04, 0.31, 0.104, 1.16);
    }
    function post(x, z, h) {
      slab(walnut, x, h / 2, z, 0.224, h, 0.243, 0.038);
      for (const f of [0.15, 0.85]) slab(honey, x, h * f, z, 0.244, 0.056, 0.267);
      slab(oak, x, h, z, 0.286, 0.104, 0.286, 0.044);
      oval(gold, x, h + 0.05, z, 0.063, 0.034, 0.063);
    }
    for (const s of sides) {
      const x = mid + s * (width / 2 + 0.077);
      const rear = s > 0 && recess < width - 0.5 ? -0.52 : 0.47;
      post(x, rear, 3.15);
      const n = end - rear,
        z = end - n / 2;
      slab(trim, x, 0.103, z, 0.186, 0.366, n);
      slab(honey, x, 0.275, z, 0.231, 0.077, n);
      slab(oak, x, 0.06, z, 0.211, 0.052, n);
      for (const p of [rear + 0.93, end - 2.12, end]) post(x, p, 0.426);
      const stop = gate + s * 1.071,
        w = abs(x - stop),
        u = (x + stop) / 2;
      slab(trim, u, 0.058, end + 0.08, w, 0.286, 0.181);
      slab(honey, u, 0.213, end + 0.08, w, 0.08, 0.232);
      slab(walnut, u, -0.323, end + 0.167, w, 0.08, 0.045);
      post(stop, end + 0.04, 0.34);
    }
    slab(oak, gate, -0.065, end + 0.1, 2.01, 0.126, 0.318);
    slab(brass, gate, -0.181, end + 0.219, 2.03, 0.084, 0.08);
    finish("Cutaway • brass threshold and painted rails");
  }

  function mat() {
    const z = end - 0.46;
    slab(berry, gate, -0.014, z, 1.94, 0.038, 0.895, 0.086);
    slab(0xff9a5c, gate, 0.004, z, 1.849, 0.013, 0.809, 0.052);
    slab(0xe85739, gate, 0.011, z, 1.786, 0.009, 0.756, 0.03);
    for (const s of sides) {
      bar(cream, gate, 0.019, z + s * 0.275, 1.648, 0.005, 0.024);
      for (let i = 0; i < 14; i++) {
        const x = gate + (i - 6.5) * 0.119;
        bar(butter, x, 0.021, z + s * 0.217, 0.064, 0.007, 0.064, PI / 4);
      }
      for (let i = -5; i <= 5; i++) bar(0xffb566, gate + s * 0.957, 0.001, z + i * 0.067, 0.085, 0.01, 0.029);
    }
    for (let i = -3; i <= 3; i++) {
      const x = gate + i * 0.224;
      bar(cream, x, 0.021, z, 0.13, 0.006, 0.13, PI / 4);
      bar(0xff8850, x, 0.026, z, 0.065, 0.005, 0.065, PI / 4);
    }
  }

  // Fold each leaf about a raised midrib and deepen the green at its stem.
  function leaf(c, x, y, z, angle, length, rise, curl, half) {
    const dx = sin(angle),
      dz = cos(angle);
    sheet(
      (x, y, z, i) => tone(c, 0.54 + Math.floor(i / 3) * 0.119 + (i % 3 === 1 ? 0.2 : 0)),
      2,
      4,
      (u, v) => {
        const across = (2 * u - 1) * (0.004 + half * sin(PI * v) ** 0.73);
        return [
          x - v * length * dx + across * dz,
          y + rise * v + curl * sin(PI * v) - abs(across) * 0.48,
          z - v * length * dz - across * dx,
        ];
      },
    );
  }
  function bloom(c, x, y, z, size) {
    for (let j = 0; j < 5; j++) {
      const a = (tau * j) / 5,
        r = size * 0.56;
      oval(
        c,
        x + r * sin(a),
        y + r * cos(a) * 0.59,
        z - r * cos(a) * 0.78,
        0.54 * size,
        0.38 * size,
        0.49 * size,
      );
    }
    oval(gold, x, y + 0.025, z + 0.02, size * 0.47, size * 0.45, size * 0.47);
  }
  function growing(x, y, z, size, c, flowers) {
    at(
      x,
      y,
      z,
      random() * tau,
      () => {
        turned(c, 0, 0, 0, [
          [0.113, 0],
          [0.15, 0.028],
          [0.197, 0.248],
          [0.218, 0.259],
          [0.218, 0.314],
          [0.176, 0.314],
          [0.17, 0.282],
        ]);
        drum(butter, 0, 0.202, 0, 0.192, 0.037, 0.185);
        drum(plum, 0, 0.291, 0, 0.179, 0.017);
        for (let i = 0; i < 14; i++) {
          const v = i / 14;
          leaf(
            pick(v < 0.4 ? [pine, jade, 0x278655] : [0x5baa37, 0x89c646, 0xafda50]),
            0,
            0.29,
            0,
            i * 2.398,
            0.43 - v * 0.27,
            -0.1 + v * 0.54,
            0.14 + 0.09 * random(),
            0.097,
          );
        }
        if (flowers)
          for (let i = 0; i < 3; i++) {
            const dx = sin(i * 2.4) * 0.15,
              dz = cos(i * 2.4) * 0.15,
              h = 0.74 + 0.07 * i;
            line(
              jade,
              0.014,
              [
                [0, 0.31, 0],
                [dx * 0.73, 0.58, dz * 0.6],
                [dx, h, dz],
              ],
              4,
            );
            bloom(i === 0 ? white : flowers, dx, h, dz, 0.107);
          }
      },
      size,
    );
  }
  function treePot(x, z, size, ceramic, fruit) {
    at(
      x,
      -0.008,
      z,
      0,
      () => {
        drum(walnut, 0, 0.025, 0, 0.303, 0.05, 0.261, 16);
        turned(
          ceramic,
          0,
          0,
          0,
          [
            [0.18, 0.02],
            [0.218, 0.06],
            [0.29, 0.278],
            [0.292, 0.355],
            [0.321, 0.377],
            [0.319, 0.437],
            [0.296, 0.454],
            [0.258, 0.448],
            [0.255, 0.394],
          ],
          16,
        );
        drum(trim, 0, 0.33, 0, 0.299, 0.049, 0.293, 16);
        drum(butter, 0, 0.352, 0, 0.3, 0.016, 0.296, 16);
        drum(plum, 0, 0.409, 0, 0.263, 0.018, 0.265);
        line(oak, 0.072, [
          [0, 0.412, 0],
          [0.046, 0.64, -0.01],
          [-0.018, 0.869, 0.034],
          [0, 1.18, 0],
        ]);
        for (const s of sides)
          line(
            walnut,
            0.037,
            [
              [0.027, 0.63, 0],
              [0.138 * s, 0.752, 0.031],
              [0.22 * s, 0.978, 0],
            ],
            5,
          );
        for (let i = 0; i < 8; i++)
          leaf(i % 2 ? 0x6caf42 : 0x31815a, 0, 0.414, 0, i * 2.4, 0.207, 0.053, 0.091, 0.07);
        oval(0x33794a, 0, 0.986, 0, 0.365, 0.29, 0.36);
        for (let i = 0; i < 36; i++) {
          const k = i / 36,
            a = i * 2.399 + x,
            radius = 0.233 * sqrt(1 - k);
          const c = mix(pick([0x217f54, 0x549e2e, 0x167746]), pick([0xd6ec5b, 0x80d535]), k);
          leaf(
            c,
            -radius * sin(a),
            0.99 + 0.31 * k + random() * 0.068,
            -radius * cos(a),
            a,
            0.28 - 0.168 * k,
            -0.224 + 0.409 * k,
            0.085,
            0.13 - 0.041 * k,
          );
          if (i % 8 === 2 && i < 28) {
            const r = radius + 0.226 - 0.09 * k;
            oval(fruit, -r * sin(a), 0.935 + k * 0.48, -r * cos(a), 0.074, 0.077, 0.074);
          }
        }
      },
      size,
    );
  }

  // A tiny view built in relief between the jambs. The two addresses look
  // over different parts of Oldale: hedges to the north, rooftops to the south.
  function window() {
    at(5, 1.87, 0.55, 0, () => {
      panel(walnut, 0, 0, 0, 1.81, 1.56, 0.156, 0.117);
      panel(butter, 0, 0, 0.071, 1.696, 1.478, 0.075, 0.094);
      panel(0x5ccfec, 0, 0, 0.108, 1.566, 1.324, 0.049, 0.071);
      oval(0xfff7b5, 0.351, 0.351, 0.136, 0.155, 0.154, 0.019);
      for (const s of sides) {
        const h = 0.265 + s * 0.116;
        oval(white, s * 0.46, h, 0.141, 0.211, 0.065, 0.015);
        oval(white, s * 0.416, h + 0.046, 0.139, 0.097, 0.081, 0.02);
      }
      for (let i = 0; i < 3; i++) {
        const c = [0x64b7b1, 0x51a576, 0x99cf46][i];
        sheet(c, 16, 1, (u, v) => [
          (u - 0.5) * 1.51,
          -0.655 + v * (0.694 - i * 0.17 + 0.1 * sin(u * 6 + i * 2.3)),
          0.147 + i * 0.016,
        ]);
      }
      if (curtain) {
        bar(cream, 0.373, -0.398, 0.197, 0.39, 0.32, 0.034);
        bar(pine, 0.401, -0.378, 0.22, 0.096, 0.128, 0.017);
        sheet(berry, 1, 1, (u, v) => [
          0.371 + (u - 0.5) * (0.572 - 0.161 * v),
          -0.28 + v * 0.203,
          0.219 - v * 0.019,
        ]);
      }
      for (let i = 0; i < 10; i++) {
        const r = 0.085 + random() * 0.067;
        oval(pick([0x8ac945, 0x4caa4d, 0xb4df51]), -0.611 + i * 0.137, -0.539, 0.231, r, r * 1.38, 0.042);
      }
      bar(cream, 0, 0, 0.263, 0.063, 1.35, 0.07);
      bar(cream, 0, 0.045, 0.258, 1.56, 0.054, 0.068);
      slab(oak, 0, -0.74, 0.096, 2.03, 0.124, 0.516);
      slab(butter, 0, -0.694, 0.12, 2.07, 0.068, 0.532);
      const rod = curtain ? 0.423 : 0.263;
      for (const s of sides) {
        bar(walnut, s * 0.964, 0.801, rod / 2, 0.068, 0.063, rod);
        oval(brass, s * 1.067, 0.821, rod, 0.073, 0.079, 0.074);
        if (curtain) {
          const edge = (v) => 0.565 + 0.237 * sin(PI * v) - 0.124 * v;
          sheet(
            (x, y, z, i) =>
              tone(i % 13 === 2 || i % 13 === 10 ? butter : curtain, 0.93 - 0.21 * cos(((i % 13) * PI) / 2)),
            12,
            12,
            (u, v) => {
              const wave = cos(6 * PI * u);
              return [
                s * (edge(v) + (0.232 + 0.296 * abs(v - 0.44)) * (s > 0 ? u : 1 - u)),
                -0.676 + 1.466 * v + wave * 0.018 * (1 - v),
                0.304 + 0.066 * wave,
              ];
            },
          );
          slab(gold, s * 0.877, -0.112, 0.302, 0.313, 0.089, 0.211, 0.043);
          oval(cream, s * 0.883, -0.101, 0.406, 0.062, 0.062, 0.039);
        }
      }
      line(
        walnut,
        0.038,
        [
          [-1.087, 0.812, rod],
          [0, 0.805, rod],
          [1.087, 0.812, rod],
        ],
        4,
      );
      sheet(
        (x, y, z, i) => {
          const k = i % 49;
          return tone(k % 8 === 1 ? cream : curtain || 0xffc530, 0.94 + 0.17 * cos((k * PI) / 4));
        },
        48,
        5,
        (u, v) => {
          const k = cos(u * tau * 6);
          return [
            (u - 0.5) * 2.015,
            0.528 + 0.064 * k + (0.295 - 0.064 * k) * v,
            rod + (0.074 + 0.068 * k) * (1 - v),
          ];
        },
      );
      if (!curtain) {
        for (let j = 0; j < 6; j++) oval(gold, (j - 2.5) * 0.336, 0.43, 0.25, 0.038, 0.069, 0.039);
        growing(0.472, -0.657, 0.232, 0.492, jade, berry);
      }
    });
  }

  function ledges() {
    // Flower boxes sit outside the cut line. Keep every playable side lane open.
    for (const s of sides) {
      const x = mid + s * (width / 2 + 0.299),
        z = end - (s < 0 ? 3.79 : 3.07);
      slab(walnut, x, 0.038, z, 0.424, 0.322, 1.964, 0.115);
      slab(oak, x, 0.201, z, 0.49, 0.108, 2.052, 0.09);
      slab(plum, x, 0.255, z, 0.368, 0.024, 1.909, 0.061);
      for (let i = 0; i < 7; i++) {
        const u = z + (i - 3) * 0.272;
        for (let j = 0; j < 7; j++)
          leaf(
            pick([0x289459, 0x62b840, 0x92c948, 0x297754]),
            x,
            0.25,
            u,
            j * 2.39 + i,
            0.28 + 0.079 * random(),
            0.017 + 0.114 * random(),
            0.147,
            0.099,
          );
        if (i % 2 === 0) bloom(i % 4 === 0 ? white : style.bloom, x + 0.068 * s, 0.52, u, 0.112);
      }
    }
  }
  const midFloor = (end - 0.5) / 2;
  flooring();
  shell();
  mat();
  ledges();
  window();
  finish("Garden window and woven exit mat");
  return {
    at,
    bar,
    slab,
    panel,
    drum,
    turned,
    oval,
    line,
    sheet,
    disc,
    knob,
    ground,
    treePot,
    growing,
    leaf,
    bloom,
    tone,
    mix,
    finish,
  };
}

// An herb collector's tea room. The tall chest is laid out 3 / 2 / 2,
// the placing of the cup and the two right-hand chairs follows 248–251.
export default function teaRoom(brush) {
  const {
    at,
    bar,
    slab,
    panel,
    drum,
    turned,
    oval,
    line,
    sheet,
    disc,
    knob,
    ground,
    treePot,
    growing,
    leaf,
    bloom,
    tone,
    mix,
    finish,
  } = oldaleRoom(brush, {
    boards: [0xe4b95d, 0xe3ba62, 0xd8b451, 0xe4bc68],
    rail: 0x69b594,
    trim: 0x20685f,
    recess: 7.5,
    sill: 5.5,
    bloom: 0xff8258,
    // Amber bounce from the reading lamp onto the press and window jamb.
    light(c, x, y, z) {
      const d = (x - 3.91) ** 2 + (y - 1.64) ** 2 + (z - 1.09) ** 2;
      if (d >= 1.96) return c;
      const k = 0.46 * (1 - d / 1.96) ** 3;
      return c.clone().add(new brush.T.Color(k, 0.52 * k, 0.13 * k));
    },
  });
  const peach = 0xffac70,
    coral = 0xfd7651,
    buttercup = 0xffde66;
  const warp = (c) => (x, y, z) => ground(c, x, z);

  // Inlaid wool, with a low-contrast wreath on the open end and rows of
  // stitches following the rounded binding. No furniture in the walk cycle.
  function carpet() {
    const w = 3.342,
      d = 1.823,
      r = 0.31;
    slab(0x9a512e, 4, -0.016, 4.5, 2 * w + 0.067, 0.034, 2 * d + 0.067, 0.338);
    sheet(
      (x, y, z) => {
        const radius = hypot(max(0, abs(x - 4) - w + r), max(0, abs(z - 4.5) - d + r));
        const c = tone(peach, 0.965 + 0.018 * sin(33 * z + x) + 0.025 * sin(21 * x - z));
        return ground(mix(c, coral, 0.68 * min(1, radius / r)), x, z);
      },
      66,
      38,
      (u, v) => {
        const z = d * (1 - 2 * v),
          inset = max(0, abs(z) - d + r);
        return [4 + (2 * u - 1) * (w - r + sqrt(max(0, r * r - inset * inset))), 0.004, 4.5 + z];
      },
    );
    for (const [inset, thick, color] of [
      [0.041, 0.05, butter],
      [0.127, 0.058, cream],
      [0.194, 0.023, coral],
    ]) {
      // Join each quarter circle to the next with a straight run; sample
      // the long sides too, so the glints line up with the window light.
      sheet(warp(color), 128, 1, (u, v) => {
        const k = u * 128,
          corner = Math.floor(k / 32) % 4,
          t = k % 32;
        const a = ((corner + min(1, t / 8)) * PI) / 2,
          l = r - inset - thick * v;
        const side = max(0, t - 8) / 24;
        const sx = [1, 1, -1, -1, 1],
          sz = [1, -1, -1, 1, 1];
        return [
          4 + (w - r) * (sx[corner] * (1 - side) + sx[corner + 1] * side) + l * sin(a),
          0.008,
          4.5 + (d - r) * (sz[corner] * (1 - side) + sz[corner + 1] * side) + l * cos(a),
        ];
      });
    }
    for (const s of sides)
      for (let j = -15; j <= 15; j++) {
        const x = 4 + j * 0.185,
          z = 4.5 + s * 1.507;
        bar(warp(j % 3 ? 0xffd9a1 : coral), x, 0.009, z, 0.073, 0.006, 0.073, PI / 4);
      }
    function rosette(x, z, size) {
      for (let i = 0; i < 10; i++) {
        const a = (tau * i) / 10;
        for (const [c, h, r, radius] of [
          [0xffd092, 0.009, 0.62, 0.294],
          [0xf78d5b, 0.012, 0.58, 0.164],
        ]) {
          sheet(warp(c), 2, 6, (u, v) => {
            const dist = size * (r + (v - 0.5) * 2 * radius),
              w = (0.005 + 0.46 * size * radius * sin(PI * v)) * (2 * u - 1);
            return [x + w * cos(a) - dist * sin(a), h, z - w * sin(a) - dist * cos(a)];
          });
        }
      }
      for (const [radius, c, h] of [
        [0.32, 0xffda9d, 0.009],
        [0.235, 0xff975f, 0.012],
        [0.136, butter, 0.016],
      ]) {
        disc(warp(c), x, h, z, size * radius, size > 0.5 ? 28 : 12);
      }
    }
    rosette(5.688, 4.5, 1.042);
    for (const s of sides) for (const t of sides) rosette(4 + 2.855 * s, 4.5 + 1.228 * t, 0.264);
    finish("Apricot rug • marigold embroidery");
  }

  function teaCup(x, y, z, size, full = false) {
    at(
      x,
      y,
      z,
      -0.22,
      () => {
        drum(blue, 0, 0.019, 0, 0.223, 0.036, 0.176, 18);
        drum(white, 0, 0.04, 0, 0.212, 0.022, 0.187, 18);
        turned(
          white,
          0,
          0.044,
          0,
          [
            [0.082, 0],
            [0.111, 0.018],
            [0.14, 0.145],
            [0.15, 0.191],
            [0.143, 0.205],
            [0.124, 0.202],
            [0.1, 0.091],
          ],
          16,
        );
        if (full) {
          disc(0x4c2123, 0, 0.228, 0, 0.123, 16);
          oval(oak, -0.037, 0.229, -0.061, 0.058, 0.006, 0.013, -0.34);
        } else disc(0xa5c5d8, 0, 0.14, 0, 0.103, 16);
        drum(blue, 0, 0.114, 0, 0.125, 0.038, 0.119, 16);
        line(white, 0.026, [
          [0.119, 0.205, 0],
          [0.217, 0.203, 0],
          [0.216, 0.12, 0],
          [0.119, 0.089, 0],
        ]);
      },
      size,
    );
  }
  function porcelain(x, y, z, size, c) {
    at(
      x,
      y,
      z,
      0,
      () => {
        turned(c, 0, 0, 0, [
          [0.084, 0],
          [0.113, 0.031],
          [0.138, 0.171],
          [0.128, 0.286],
          [0.068, 0.324],
          [0.062, 0.366],
          [0.074, 0.371],
          [0.068, 0.397],
          [0.049, 0.396],
          [0.04, 0.346],
        ]);
        drum(butter, 0, 0.217, 0, 0.14, 0.037, 0.14);
        drum(blue, 0, 0.163, 0, 0.142, 0.018);
        drum(ink, 0, 0.374, 0, 0.05, 0.008);
      },
      size,
    );
  }

  function hutch() {
    // Pale lilac reflections in the two sliding doors; open recesses between
    // the reflections leave the shelf contents visible in the opaque pass.
    at(0.5, 0, 0.736, 0, () => {
      for (const s of sides)
        for (const t of sides) drum(walnut, 0.834 * s, 0.046, 0.039 + 0.356 * t, 0.081, 0.112, 0.094, 8);
      slab(walnut, 0, 0.888, 0, 1.901, 1.699, 0.856, 0.072);
      slab(cherry, 0, 0.126, 0, 1.967, 0.153, 0.921, 0.054);
      slab(honey, 0, 0.646, 0, 1.972, 0.09, 0.95);
      slab(cherry, 0, 1.745, 0, 1.968, 0.183, 0.944);
      slab(buttercup, 0, 1.846, 0, 1.992, 0.106, 0.984, 0.082);
      bar(honey, 0, 1.773, 0.471, 1.919, 0.029, 0.018);
      oval(walnut, 0, 1.748, 0.492, 0.175, 0.082, 0.033);
      for (const s of sides) oval(butter, s * 0.054, 1.751, 0.523, 0.064, 0.029, 0.016, 0, 0, 0.429 * s);
      for (const s of sides) {
        const x = s * 0.449;
        panel(oak, x, 0.391, 0.449, 0.858, 0.397, 0.076);
        panel(honey, x, 0.391, 0.49, 0.723, 0.297, 0.032);
        knob(s * 0.124, 0.424, 0.519);
        panel(cherry, x, 1.161, 0.435, 0.881, 0.978, 0.077);
        panel(0x475685, x, 1.155, 0.474, 0.775, 0.82, 0.04);
        for (const k of [0, 1]) {
          const y = 0.751 + 0.386 * k;
          slab(oak, x, y, 0.543, 0.785, 0.044, 0.213, 0.024);
          if (s < 0 === (k === 1)) {
            porcelain(x + 0.159, y + 0.022, 0.589, 0.794, k ? celadon : white);
            porcelain(x - 0.123, y + 0.022, 0.589, 0.604, k ? white : celadon);
          } else {
            for (const t of sides) teaCup(x + t * 0.18, y + 0.018, 0.586, 0.692);
          }
          for (const a of [0.161, 0.245])
            bar(
              0xb8e8f9,
              x + a - k * 0.34,
              y + 0.197,
              0.752,
              a < 0.2 ? 0.04 : 0.018,
              0.285,
              0.009,
              0,
              0,
              -0.58,
            );
        }
        for (const t of sides) bar(cherry, x + t * 0.413, 1.156, 0.566, 0.058, 0.961, 0.238);
        bar(honey, x, 1.612, 0.568, 0.836, 0.079, 0.242);
        bar(brass, s * 0.104, 1.111, 0.693, 0.04, 0.196, 0.047);
      }
      growing(-0.586, 1.897, 0.06, 0.804, 0x37829c, coral);
      for (let i = 0; i < 3; i++)
        porcelain(0.072 + 0.279 * i, 1.899, 0.045, [0.72, 1.141, 0.93][i], [cream, jade, 0xf0833e][i]);
    });
    finish("Sliding china hutch • porcelain service");
  }

  function drawers() {
    at(2.496, 0, 0.761, 0, () => {
      for (const s of sides)
        for (const t of sides)
          turned(
            walnut,
            s * 0.767,
            0,
            t * 0.299,
            [
              [0.077, 0],
              [0.1, 0.033],
              [0.069, 0.124],
              [0.124, 0.204],
            ],
            8,
          );
      slab(plum, 0, 0.758, 0, 1.809, 1.175, 0.828);
      slab(oak, 0, 0.212, 0, 1.907, 0.132, 0.874);
      slab(oak, 0, 1.362, 0, 1.87, 0.14, 0.876);
      slab(honey, 0, 1.447, 0, 1.938, 0.103, 0.937);
      for (const s of sides) bar(cherry, s * 0.879, 0.782, 0.377, 0.131, 1.116, 0.166);
      for (let i = 0; i < 3; i++) {
        const count = i === 2 ? 3 : 2,
          y = 0.453 + 0.344 * i;
        for (let j = 0; j < count; j++) {
          const x = 1.62 * ((j + 0.5) / count - 0.5),
            d = i === 1 && j === 1 ? 0.541 : 0.449;
          panel(i % 2 ? 0xc8813d : 0xe09649, x, y, d - 0.05, 1.62 / count - 0.026, 0.317, 0.192);
          panel(oak, x, y, d + 0.051, 1.62 / count - 0.119, 0.228, 0.038);
          panel(walnut, x, y, d + 0.081, 0.194, 0.113, 0.028);
          knob(x, y, d + 0.118);
        }
      }
      // A tied sheaf of plant press papers beside the flowers.
      at(-0.491, 1.501, 0.069, 0.16, () => {
        for (let i = 0; i < 4; i++) {
          slab([pine, cherry, jade, blue][i], 0, 0.042 + 0.081 * i, 0, 0.549, 0.084, 0.355, 0.018, i * 0.043);
          bar(cream, 0, 0.042 + 0.081 * i, 0.01, 0.528, 0.045, 0.347, i * 0.043);
        }
        bar(brass, 0, 0.17, 0, 0.047, 0.339, 0.417);
        bar(butter, 0, 0.337, 0, 0.56, 0.016, 0.048);
      });
      porcelain(0.465, 1.496, -0.018, 1.37, 0x34787d);
      for (let i = 0; i < 6; i++) {
        const a = i * 2.4,
          x = 0.464 + 0.244 * sin(a),
          z = 0.188 * cos(a),
          y = 2.275 + i * 0.069;
        line(
          pine,
          0.012,
          [
            [0.464, 1.962, -0.017],
            [(x + 0.464) * 0.5, 2.171, z * 0.54],
            [x, y, z],
          ],
          5,
        );
        leaf(i % 2 ? jade : 0x87c041, 0.464, 2.017, 0, a + PI, 0.37, 0.129, 0.151, 0.084);
        bloom([coral, white, 0xf53e3a][i % 3], x, y, z, 0.112);
      }
    });
    finish("Herbarium • seven drawers, press and zinnias");
  }

  function seats() {
    for (const z of [4.029, 4.974])
      at(3.182, 0.01, z, z > 4.5 ? 0.092 : -0.039, () => {
        for (const s of sides) {
          for (const t of sides) drum(cherry, t * 0.192, 0.213, s * 0.244, 0.047, 0.422, 0.034, 8);
          turned(
            cherry,
            0.217,
            0.397,
            s * 0.242,
            [
              [0.059, 0],
              [0.044, 0.155],
              [0.041, 0.403],
              [0.063, 0.484],
              [0.052, 0.586],
            ],
            8,
          );
          oval(gold, 0.217, 1, s * 0.242, 0.063, 0.078, 0.064);
        }
        slab(walnut, 0, 0.431, 0, 0.547, 0.093, 0.63);
        slab(coral, 0, 0.518, 0, 0.532, 0.134, 0.613, 0.138);
        slab(butter, 0, 0.535, 0, 0.54, 0.025, 0.622, 0.135);
        oval(0xfa8962, 0, 0.574, 0, 0.264, 0.063, 0.289);
        panel(cherry, 0.214, 0.861, 0, 0.452, 0.211, 0.081, 0.071, PI / 2);
        panel(coral, 0.232, 0.876, 0, 0.35, 0.133, 0.082, 0.051, PI / 2);
        line(
          honey,
          0.048,
          [
            [0.219, 0.943, -0.244],
            [0.23, 1.027, 0],
            [0.219, 0.943, 0.244],
          ],
          8,
        );
      });
  }

  function breakfast() {
    seats();
    at(2.33, 0.012, 4.5, 0, () => {
      for (const s of sides)
        for (const t of sides) {
          const x = s * 0.529,
            z = t * 0.717;
          turned(
            walnut,
            x,
            0,
            z,
            [
              [0.064, 0],
              [0.091, 0.051],
              [0.063, 0.125],
              [0.047, 0.297],
              [0.092, 0.49],
              [0.081, 0.541],
              [0.089, 0.677],
            ],
            9,
          );
          drum(honey, x, 0.528, z, 0.099, 0.055, 0.104, 9);
        }
      slab(cherry, 0, 0.651, 0, 1.265, 0.158, 1.614, 0.123);
      slab(oak, 0, 0.752, 0, 1.472, 0.142, 1.888, 0.151);
      slab(buttercup, 0, 0.817, 0, 1.496, 0.071, 1.901, 0.146);
      slab(0xca7a32, 0, 0.852, 0, 1.353, 0.017, 1.754, 0.089);
      slab(0xffdc7d, 0, 0.864, 0, 1.283, 0.018, 1.684, 0.083);
      for (const s of sides)
        for (const t of sides) bar(oak, s * 0.556, 0.876, t * 0.746, 0.066, 0.01, 0.066, PI / 4);
      // Six little lacquer pieces can be rearranged like a party order.
      at(0.016, 0.876, -0.488, 0.08, () => {
        slab(walnut, 0, 0.033, 0, 0.826, 0.067, 0.398, 0.077);
        slab(pine, 0, 0.066, 0, 0.727, 0.024, 0.332);
        for (let j = 0; j < 6; j++) {
          const x = ((j % 3) - 1) * 0.208,
            z = j < 3 ? -0.076 : 0.076;
          drum(brass, x, 0.087, z, 0.072, 0.024, 0.077, 10);
          oval([berry, celadon, white, gold, blue, coral][j], x, 0.11, z, 0.07, 0.05, 0.066);
        }
      });
      at(-0.235, 0.877, 0.242, -0.29, () => {
        slab(jade, 0, 0.031, 0, 0.548, 0.065, 0.732, 0.037);
        slab(cream, 0, 0.073, 0, 0.497, 0.039, 0.681, 0.033);
        bar(0xdcb273, -0.166, 0.095, 0, 0.017, 0.009, 0.661);
        bar(pine, -0.014, 0.102, 0.013, 0.017, 0.012, 0.44, -0.32);
        for (let i = 0; i < 5; i++)
          oval(
            i % 2 ? 0x73af40 : jade,
            -0.076 + i * 0.031 + (i % 2 ? 0.06 : -0.04),
            0.111,
            0.146 - i * 0.071,
            0.047,
            0.009,
            0.094,
            i % 2 ? -0.807 : 0.875,
          );
        bar(berry, 0.176, 0.107, 0.063, 0.032, 0.031, 0.531, -0.07);
      });
      teaCup(0.36, 0.876, 0.154, 1.083, true);
    });
    finish("Tea for one • party counters and pressed leaf");
  }

  function readingLamp() {
    // A pleated calyx on a turned celadon foot. The scallops widen as
    // they flare, with a narrow binding following the actual lower hem.
    // Linen catches the pool of light. Sink its scalloped edge into the
    // bench top and set the foot through the centre of the weave.
    at(3.91, 0.885, 1.09, 0, () => {
      sheet(
        (x, y, z, i) => [pine, jade, celadon, cream, butter][Math.floor(i / 49)],
        48,
        4,
        (u, v) => {
          const a = tau * u,
            r = [1, 0.96, 0.89, 0.81, 0.46][v * 4] + 0.032 * cos(12 * a);
          return [0.366 * r * sin(a), v ? 0.013 : -0.002, 0.349 * r * cos(a)];
        },
      );
      drum(walnut, 0, 0.039, 0, 0.207, 0.081, 0.233, 16);
      drum(brass, 0, 0.089, 0, 0.169, 0.034, 0.202, 16);
      turned(
        jade,
        0,
        0,
        0,
        [
          [0.114, 0.098],
          [0.174, 0.174],
          [0.178, 0.241],
          [0.147, 0.31],
          [0.062, 0.38],
          [0.054, 0.427],
          [0.081, 0.445],
        ],
        16,
      );
      drum(butter, 0, 0.449, 0, 0.082, 0.043, 0.084);
      drum(brass, 0, 0.596, 0, 0.036, 0.29);
      drum(brass, 0, 0.896, 0, 0.017, 0.209, 0.024, 8);
      oval(cream, 0, 0.682, 0, 0.122, 0.142, 0.122);
      sheet(
        (x, y, z, i) => {
          const row = Math.floor(i / 41);
          return tone([oak, honey, cream, 0xffb445, cherry][row], 0.83 + 0.17 * cos(((i % 41) * PI) / 2));
        },
        40,
        4,
        (u, v) => {
          const a = u * tau,
            fold = cos(10 * a),
            t = [0, 0.063, 0.16, 0.93, 1][v * 4];
          const r = 0.337 - 0.173 * t + 0.023 * fold * (1 - t);
          return [r * sin(a), 0.591 + 0.409 * t - 0.037 * fold * (1 - t), r * cos(a)];
        },
      );
      drum(honey, 0, 0.995, 0, 0.166, 0.033, 0.171, 20);
      drum(walnut, 0, 1.021, 0, 0.074, 0.028, 0.103);
      oval(gold, 0, 1.06, 0, 0.044, 0.063, 0.044);
    });
  }

  function clock() {
    at(6.709, 2.116, 0.619, 0, () => {
      // Carved acanthus wings. Sweep the tip down to the sides of
      // the case, with a honey-coloured bevel along the raised rib.
      for (const s of sides) {
        sheet(
          (x, y, z, i) => [walnut, cherry, oak, honey, butter, oak, walnut, oak, cherry][i % 9],
          8,
          16,
          (u, v) => {
            const t = s > 0 ? 1 - v : v,
              cross = 2 * u - 1;
            const width = 0.006 + 0.078 * sin(PI * t) ** 0.76;
            return [
              s * (0.054 + 0.453 * t + cross * width * t),
              0.273 + 0.109 * sin(PI * t) - 0.175 * t ** 3 + cross * width,
              -0.15 + 0.28 * (1 - abs(cross) ** 8) * sin(PI * t) ** 0.19,
            ];
          },
        );
      }
      oval(walnut, 0, 0.385, 0.077, 0.126, 0.157, 0.082);
      oval(gold, 0, 0.437, 0.145, 0.059, 0.074, 0.032);
      panel(walnut, 0, -0.271, -0.043, 0.487, 0.964, 0.167, 0.191);
      panel(oak, 0, -0.32, 0.042, 0.392, 0.766, 0.066, 0.173);
      panel(pine, 0, -0.433, 0.088, 0.284, 0.422, 0.064, 0.138);
      bar(brass, 0.03, -0.397, 0.136, 0.026, 0.292, 0.028, 0, 0, 0.176);
      drum(gold, 0.055, -0.541, 0.156, 0.094, 0.041, 0.09, 14, PI / 2);
      for (const [r, d, c] of [
        [0.412, 0.088, walnut],
        [0.36, 0.16, honey],
        [0.311, 0.194, 0xffefbe],
      ])
        drum(c, 0, 0, d, r, 0.093, r, 24, PI / 2);
      for (let i = 0; i < 12; i++) {
        const a = (i * PI) / 6;
        bar(cherry, 0.262 * sin(a), 0.262 * cos(a), 0.246, 0.027, i % 3 ? 0.035 : 0.062, 0.012, 0, 0, -a);
      }
      line(
        pine,
        0.019,
        [
          [-0.125, 0.081, 0.253],
          [0, 0, 0.253],
          [0.139, 0.157, 0.253],
        ],
        5,
      );
      oval(berry, 0, 0, 0.274, 0.039, 0.039, 0.029);
    });
    at(8.511, 1.957, -0.421, 0, () => {
      // Pressed specimen in the alcove over the two standards.
      panel(walnut, 0, 0, 0, 1.208, 1.017, 0.091);
      panel(honey, 0, 0, 0.048, 1.137, 0.952, 0.031);
      panel(cream, 0, 0, 0.068, 1.033, 0.859, 0.025);
      for (let i = 0; i < 3; i++) {
        const x = (i - 1) * 0.29,
          y = i === 1 ? 0.235 : 0.051;
        line(
          jade,
          0.014,
          [
            [-0.033, -0.344, 0.093],
            [0.45 * x, -0.118, 0.105],
            [x, y, 0.096],
          ],
          5,
        );
        oval(0x79b356, x * 0.705 + 0.073, y - 0.22, 0.115, 0.071, 0.149, 0.018, 0, 0, -0.81);
        bloom(i === 1 ? berry : coral, x, y, 0.132, 0.127);
      }
    });
    growing(7.041, 0.888, 1.078, 0.793, 0xd45428, white);
    growing(6.503, 0.888, 1.202, 0.524, jade);
    treePot(8, 2, 0.951, cream, 0xfc7436);
    treePot(9, 2, 0.918, cream, gold);
    treePot(9, 8, 0.982, white, 0xf45932);
    finish("Tangerines • pendulum and framed sprigs");
  }
  carpet();
  hutch();
  drawers();
  breakfast();
  readingLamp();
  clock();
}
