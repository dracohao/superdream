// LAYOUT_MART. All three shops use the same joinery. The stock in the
// market baskets, the view through the glass and the enamelwork are local.
export default function mart({ T, root, map, random }, shop) {
  const { PI, sin, cos, abs, min, max, hypot, exp } = Math;
  const { feature, enamel, lining, accent, blossom } = shop;
  const ink = 0x212940,
    walnut = 0x62313a,
    cedar = 0xa64d2b,
    oak = 0xcf7439;
  const honey = 0xf0a95a,
    brass = 0xf7b640,
    gold = 0xffdc79,
    milk = 0xfff3cf;
  const coral = 0xed4030,
    deep = 0x155568,
    aqua = 0x49c5c4,
    ice = 0xb9f9e5;
  const leaves = [0x237655, 0x47a342, 0x86bc37, 0xb6d73b];
  const sides = [-1, 1];
  const tint = (c, v) => new T.Color(c).multiplyScalar(v);
  const mix = (a, b, t) => new T.Color(a).lerp(new T.Color(b), t);
  const jitter = (s) => (random() - 0.5) * s;

  // Bake rigid parts together. Use local frames for the tilted labels, glass
  // and turned pieces so the normals survive the region compiler unchanged.
  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.72 });
  const p = new T.Vector3(),
    n = new T.Vector3(),
    color = new T.Color();
  let frame = new T.Matrix4(),
    pos = [],
    norm = [],
    col = [],
    idx = [];
  function at(x, y, z, draw, yaw = 0, pitch = 0, roll = 0, scale = 1) {
    const parent = frame;
    const m = new T.Matrix4().makeRotationFromEuler(new T.Euler(pitch, yaw, roll, "YXZ"));
    m.scale(p.setScalar(scale)).setPosition(x, y, z);
    frame = m.premultiply(parent);
    draw();
    frame = parent;
  }
  function vertex(x, y, z, nx, ny, nz, c, gain = 1) {
    p.set(x, y, z).applyMatrix4(frame);
    n.set(nx, ny, nz).transformDirection(frame);
    color.set(c);
    const k = gain * (0.9 + 0.1 * n.y + 0.04 * n.z);
    pos.push(p.x, p.y, p.z);
    norm.push(n.x, n.y, n.z);
    col.push(color.r * k, color.g * k, color.b * (0.12 + 0.88 * k));
    return pos.length / 3 - 1;
  }
  const quad = (a, b, c, d) => idx.push(a, b, c, a, c, d);
  function flush(name) {
    const g = new T.BufferGeometry();
    for (const [key, data] of Object.entries({ position: pos, normal: norm, color: col }))
      g.setAttribute(key, new T.Float32BufferAttribute(data, 3));
    g.setIndex(idx);
    const mesh = new T.Mesh(g, material);
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = true;
    root.add(mesh);
    pos = [];
    norm = [];
    col = [];
    idx = [];
  }

  // Flat inlays on the horizontal and vertical faces of the furniture.
  function strip(c, x, y, z, w, d, skew = 0) {
    const i = vertex(x - w / 2 - skew, y, z - d / 2, 0, 1, 0, c);
    vertex(x - w / 2 + skew, y, z + d / 2, 0, 1, 0, c);
    vertex(x + w / 2 + skew, y, z + d / 2, 0, 1, 0, c);
    vertex(x + w / 2 - skew, y, z - d / 2, 0, 1, 0, c);
    quad(i, i + 1, i + 2, i + 3);
  }
  function front(c, x, y, z, w, h, top = c, skew = 0) {
    const i = vertex(x - w / 2 - skew, y - h / 2, z, 0, 0, 1, c);
    vertex(x + w / 2 - skew, y - h / 2, z, 0, 0, 1, c);
    vertex(x + w / 2 + skew, y + h / 2, z, 0, 0, 1, top);
    vertex(x - w / 2 + skew, y + h / 2, z, 0, 0, 1, top);
    quad(i, i + 1, i + 2, i + 3);
  }
  function bar(c, x, y, z, w, h, d) {
    const a = w / 2,
      b = h / 2,
      r = d / 2;
    for (const s of sides) {
      const i = vertex(x - s * a, y - b, z + s * r, 0, 0, s, c, 0.73);
      vertex(x + s * a, y - b, z + s * r, 0, 0, s, c, 0.73);
      vertex(x + s * a, y + b, z + s * r, 0, 0, s, c);
      vertex(x - s * a, y + b, z + s * r, 0, 0, s, c);
      vertex(x + s * a, y - b, z + s * r, s, 0, 0, c, 0.7);
      vertex(x + s * a, y - b, z - s * r, s, 0, 0, c, 0.7);
      vertex(x + s * a, y + b, z - s * r, s, 0, 0, c);
      vertex(x + s * a, y + b, z + s * r, s, 0, 0, c);
      quad(i, i + 1, i + 2, i + 3);
      quad(i + 4, i + 5, i + 6, i + 7);
    }
    strip(c, x, y + b, z, w, d);
  }
  function connect(a, b, count) {
    for (let j = 0; j < count; j++) {
      const k = (j + 1) % count;
      quad(a + j, b + j, b + k, a + k);
    }
  }
  function cap(start, count) {
    for (let j = 1; j < count - 1; j++) idx.push(start, start + j + 1, start + j);
  }
  // Rolled lip on a rounded rectangle. Keep the upper face planar and the
  // four long edges straight, even on very thin rails.
  function board(c, x, y, z, w, h, d, radius = 0.05) {
    const r = min(radius, w * 0.49, d * 0.49),
      b = min(0.038, r * 0.62, h * 0.45);
    const steps = r > 0.1 ? 4 : 2,
      count = 4 * (steps + 1);
    let prev;
    for (const [dy, dr, ny, gain] of [
      [-h / 2, 0, 0, 0.61],
      [h / 2 - b, 0, 0.32, 0.94],
      [h / 2, b, 1, 1.05],
    ]) {
      const start = pos.length / 3;
      for (let k = 0; k < 4; k++) {
        const u = (k === 0 || k === 3 ? 1 : -1) * (w / 2 - r);
        const v = (k < 2 ? 1 : -1) * (d / 2 - r);
        for (let j = 0; j <= steps; j++) {
          const a = ((k + j / steps) * PI) / 2,
            dx = cos(a),
            dz = sin(a);
          vertex(
            x + u + (r - dr) * dx,
            y + dy,
            z + v + (r - dr) * dz,
            dx * (1 - ny),
            ny,
            dz * (1 - ny),
            c,
            gain,
          );
        }
      }
      if (prev !== undefined) connect(prev, start, count);
      prev = start;
    }
    cap(prev, count);
  }

  // One shared ring per change in silhouette or colour. Section order is
  // height, radius, pigment, optional reflected light.
  function turn(x, y, z, rows, count = 10) {
    let prev;
    for (const [i, [dy, r, c, gain = 1]] of rows.entries()) {
      const first = rows[max(0, i - 1)],
        last = rows[min(rows.length - 1, i + 1)];
      const slope = (first[1] - last[1]) / (last[0] - first[0]);
      const start = pos.length / 3;
      for (let j = 0; j < count; j++) {
        const a = (2 * PI * j) / count;
        vertex(x + r * cos(a), y + dy, z + r * sin(a), cos(a), slope, sin(a), c, gain);
      }
      if (i) connect(prev, start, count);
      prev = start;
    }
    const [dy, r, c] = rows.at(-1);
    const start = pos.length / 3;
    for (let j = 0; j < count; j++) {
      const a = (2 * PI * j) / count;
      vertex(x + r * cos(a), y + dy, z + r * sin(a), 0, 1, 0, c, 1.08);
    }
    cap(start, count);
  }
  function disc(c, x, y, z, r, h, count = 12) {
    turn(
      x,
      y,
      z,
      [
        [-h / 2, r, c, 0.68],
        [h / 2, r, c],
      ],
      count,
    );
  }
  function coin(c, x, y, z, r, depth = 0.026, count = 16) {
    at(x, y, z, () => disc(c, 0, 0, 0, r, depth, count), 0, PI / 2);
  }
  function oval(c, x, y, z, w, h, d, count = 8) {
    const base = vertex(x, y - h, z, 0, -1, 0, c, 0.48);
    for (const t of [-0.65, 0, 0.65]) {
      const r = Math.sqrt(1 - t * t);
      for (let j = 0; j < count; j++) {
        const a = (2 * PI * j) / count,
          u = cos(a) * r,
          v = sin(a) * r;
        vertex(x + w * u, y + h * t, z + d * v, u / w, t / h, v / d, c, 0.91 + 0.32 * t);
      }
    }
    const end = vertex(x, y + h, z, 0, 1, 0, c, 1.22);
    for (let j = 0; j < count; j++) {
      const u = base + 1 + j,
        v = base + 1 + ((j + 1) % count);
      idx.push(base, u, v, u + 2 * count, end, v + 2 * count);
    }
    for (let i = base + 1; i < end - count; i += count) connect(i, i + count, count);
  }
  function line(c, x, y, z, u, v, width, d = 0.022) {
    at(
      x + u / 2,
      y + v / 2,
      z,
      () => bar(c, 0, 0, 0, hypot(u, v) + width * 0.28, width, d),
      0,
      0,
      Math.atan2(v, u),
    );
  }
  // Tapered streaks run with the wood rather than across the joints.
  function grain(x, y, z, w, d) {
    for (let i = 0; i < Math.ceil(d * 12); i++) {
      const v = z + (0.5 - random()) * d,
        length = w * (0.23 + random() * 0.53);
      const u = x + jitter(w - length),
        c = i % 3 ? 0xe7944b : 0xfac372;
      const thickness = 0.006 + 0.008 * random();
      const a = vertex(u - length / 2, y, v, 0, 1, 0, c);
      vertex(u - 0.22 * length, y, v + thickness, 0, 1, 0, c);
      vertex(u + 0.11 * length, y, v + 0.7 * thickness, 0, 1, 0, c);
      vertex(u + 0.5 * length, y, v - thickness * 0.5, 0, 1, 0, c);
      vertex(u + 0.06 * length, y, v - thickness * 0.57, 0, 1, 0, c);
      idx.push(a, a + 1, a + 4, a + 4, a + 1, a + 2, a + 4, a + 2, a + 3);
    }
  }

  // Soft contact wash follows the cartridge's furniture, including the
  // single half shelf on the right. Three bands of light spill from the bays.
  const footprints = [];
  for (let z = 1; z < map.height; z++)
    for (let x = 0; x < map.width; x++) if (map.solid(x, z)) footprints.push([x, z]);
  function floorColor(x, z) {
    let dist = min(x + 0.52, 10.52 - x, 7.68 - z);
    for (const [u, v] of footprints)
      dist = min(dist, hypot(max(0, abs(x - u) - 0.4), max(0, abs(z - v) - 0.4)));
    const u = x + 0.36 * (z - 1.5);
    const light = exp(-((u - 4) ** 2) / 2.3 - (z - 3) ** 2 / 9) * (0.7 + 0.3 * cos(2 * PI * u));
    const fleck = 0.041 * sin(11 * x + 5 * z) * cos(9 * z - 3 * x);
    const pool = exp(-((x - 3.54) ** 2) / 3 - (z - 7.42) ** 2 / 2);
    const base = mix(shop.tile, 0xfff0ad, 0.5 * light + 0.04 + 0.29 * pool);
    const gain = 0.97 - 0.66 * exp(-max(0, dist) * 2.95) + 0.31 * light + 0.25 * pool + fleck;
    return base.multiplyScalar(gain);
  }
  function terrazzo(x, z) {
    const paint = tint(shop.tile, 0.93 + random() * 0.115);
    const center = vertex(x, 0, z, 0, 1, 0, floorColor(x, z).lerp(paint, 0.1));
    let prev;
    // Extra points along each long edge carry the shadows seamlessly
    // across neighboring stones without a texture or a hard black seam.
    for (const [r, cut, k] of [
      [0.34, 0.09, 1],
      [0.46, 0.097, 0.99],
      [0.473, 0.101, 1.13],
      [0.5, 0.11, 0.84],
    ]) {
      const start = pos.length / 3;
      for (let j = 0; j < 4; j++) {
        const a = (PI * j) / 2;
        for (const s of [cut - r, 0, r - cut]) {
          const u = x + cos(a) * r - sin(a) * s,
            v = z + cos(a) * s + sin(a) * r;
          const c = floorColor(u, v).lerp(paint, 0.087);
          vertex(u, 0, v, 0, 1, 0, c, k);
        }
      }
      for (let j = 0; j < 12; j++) {
        const t = (j + 1) % 12;
        if (prev) quad(prev + j, prev + t, start + t, start + j);
        else idx.push(center, start + t, start + j);
      }
      prev = start;
    }
  }
  function exitMat() {
    const x = (map.warps[0].x + map.warps[1].x) / 2,
      z = map.warps[0].z;
    at(x, 0, z, () => {
      board(0x8a3831, 0, 0.003, 0, 2, 0.008, 1.02, 0.08);
      board(coral, 0, 0.007, 0, 1.96, 0.006, 0.983, 0.07);
      for (const s of sides) {
        strip(gold, 0, 0.012, s * 0.407, 1.81, 0.032);
        strip(gold, s * 0.892, 0.012, 0, 0.03, 0.79);
        for (let j = -2; j <= 2; j++)
          at(s * 0.789, 0.014, j * 0.144, () => strip(j % 2 ? milk : brass, 0, 0, 0, 0.065, 0.065), PI / 4);
        for (const t of sides)
          at(s * 0.434 + t * 0.1, 0.014, 0.02, () => strip(milk, 0, 0, 0, 0.298, 0.085), t * 0.59);
      }
      for (let j = -17; j <= 17; j++) strip(j % 2 ? brass : honey, j * 0.053, 0.005, -0.53, 0.028, 0.075);
      board(walnut, 0, -0.067, 0.62, 2.12, 0.126, 0.37);
      for (let j = 0; j < 3; j++) bar(honey, 0, -0.014, 0.57 + j * 0.073, 1.97, 0.034, 0.045);
    });
  }
  function floor() {
    // Deep teal beyond the cutaway, with a soft contact shadow under its lip.
    function margins(r) {
      const edges = [r, r + 0.34, r + 0.72, r + 1, r + 2.22, r + 3.5, 24];
      return [...edges.map((t) => -t).reverse(), ...edges];
    }
    const xs = margins(5.53),
      zs = margins(3.83);
    for (const [i, z] of zs.entries())
      for (const [j, x] of xs.entries()) {
        const r = hypot(max(0, abs(x) - 5.53), max(0, abs(z) - 3.83));
        const c = mix(0x10454b, 0x0c1324, min(1, r * 0.29));
        // Keep this matte in the cool ambient part of the field shader.
        const a = vertex(x + 5, -0.63, z + 3.6, -0.55, 0.835, 0, c, 0.18 + 0.82 * min(1, r));
        if (i && j) quad(a - xs.length - 1, a - 1, a, a - xs.length);
      }
    board(ink, 5, -0.384, 3.64, 11.68, 0.422, 8.31, 0.46);
    board(cedar, 5, -0.181, 3.64, 11.59, 0.29, 8.2, 0.39);
    board(brass, 5, -0.114, 3.64, 11.63, 0.061, 8.24, 0.4);
    bar(0x87ae95, 5, -0.04, 4, 11.06, 0.06, 7.03);
    for (let z = 1; z < 8; z++) for (let x = 0; x < 11; x++) terrazzo(x, z);
    exitMat();
    for (const [x, w] of [
      [0.95, 3.1],
      [7.55, 6.1],
    ]) {
      board(walnut, x, 0.038, 7.656, w, 0.15, 0.276);
      board(honey, x, 0.129, 7.656, w, 0.088, 0.295);
      grain(x, 0.175, 7.681, w - 0.19, 0.15);
      strip(cedar, x, 0.176, 7.593, w - 0.12, 0.024);
      const joints = Math.round(w / 1.5);
      for (let j = 0; j <= joints; j++) {
        const u = x + (j / joints - 0.5) * (w - 0.24);
        board(cedar, u, 0.161, 7.656, 0.132, 0.074, 0.303);
        board(brass, u, 0.19, 7.656, 0.088, 0.029, 0.283);
        for (const s of sides) disc(walnut, u, 0.207, 7.656 + s * 0.076, 0.018, 0.01, 7);
      }
    }
    flush("Mint terrazzo • double exit");
  }

  // Folded blades with a bright central vein and drooping tips.
  function leaf(x, y, z, a, length, rise, w, c) {
    at(
      x,
      y,
      z,
      () => {
        let prev;
        for (const [t, r] of [
          [0, 0.12],
          [0.35, 0.87],
          [0.67, 1],
          [1, 0.072],
        ]) {
          const u = t * length,
            v = rise * t + 0.39 * length * sin(PI * t);
          const slope = -rise - 0.39 * PI * length * cos(PI * t);
          const start = pos.length / 3;
          for (const s of [-1, 0, 1])
            vertex(
              u,
              v - (s ? 0.29 * r * w : 0),
              w * r * s,
              slope,
              length,
              s * 0.39 * length,
              c,
              (s ? 0.69 : 1.1) * (0.51 + 0.7 * t),
            );
          if (prev !== undefined)
            for (let j = 0; j < 2; j++) quad(prev + j, prev + j + 1, start + j + 1, start + j);
          prev = start;
        }
      },
      a,
    );
  }
  function flower(x, y, z, r) {
    for (let j = 0; j < 5; j++) {
      const a = (j * 2 * PI) / 5;
      oval(
        blossom,
        x + r * cos(a) * 0.65,
        y + r * sin(a) * 0.48,
        z - r * sin(a) * 0.47,
        r * 0.5,
        r * 0.42,
        r * 0.42,
        5,
      );
    }
    oval(0xff9c21, x, y + r * 0.2, z + r * 0.2, r * 0.48, r * 0.4, r * 0.42, 6);
  }
  function planter(x, y, z, scale) {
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
            [0, 0.24, ink],
            [0.075, 0.264, lining],
            [0.13, 0.247, enamel],
            [0.39, 0.346, enamel],
            [0.415, 0.349, gold],
            [0.45, 0.341, milk],
            [0.52, 0.364, milk],
            [0.55, 0.3, deep],
            [0.56, 0.282, walnut],
          ],
          14,
        );
        for (let i = 0; i < 17; i++) {
          const t = i / 17,
            a = 2.4 * i;
          leaf(
            0,
            0.55,
            0,
            a,
            0.53 - 0.34 * t + jitter(0.141),
            0.15 + t * 0.89 + jitter(0.18),
            0.133,
            leaves[i % 4],
          );
        }
        for (let i = 0; i < 5; i++) {
          const a = i * 2.4;
          flower(0.27 * cos(a), 1.15 + jitter(0.37), 0.27 * sin(a), 0.104);
        }
      },
      0,
      0,
      0,
      scale,
    );
  }
  function vine(x, y, z, span, drop) {
    for (let j = 0; j < 18; j++) {
      const t = j / 17,
        u = x + span * t,
        v = y - drop * t * t,
        r = 0.88 - 0.4 * t;
      leaf(
        u,
        v,
        z + 0.046 * sin(j * 1.4),
        j % 2 ? -0.76 : -2.31,
        (0.27 + jitter(0.1)) * r,
        -0.26 * r,
        0.12 * r,
        leaves[j % 4],
      );
      if (j === 3 || j === 10 || j === 15) flower(u, v - 0.12, z + 0.154, 0.1 * r);
    }
  }
  function cornerGarden(x, s) {
    const z = 7.546;
    turn(x, 0.827, z, [
      [0, 0.135, ink],
      [0.055, 0.17, lining],
      [0.12, 0.185, enamel],
      [0.142, 0.205, gold],
      [0.167, 0.176, walnut],
    ]);
    for (let j = 0; j < 17; j++) {
      const a = 2.4 * j,
        t = j / 16;
      leaf(x, 0.99, z, a, 0.36 - 0.181 * t, 0.52 * t - 0.19, 0.095, leaves[j % 4]);
    }
    for (let j = 0; j < 5; j++)
      flower(x + 0.158 * cos(j * 2.4), 1.18 + jitter(0.19), z + 0.171 * sin(j * 2.4), 0.096);
    for (let j = 0; j < 11; j++) {
      const t = j / 10,
        u = x - s * 0.92 * t,
        v = 0.91 - 0.637 * sin(PI * t * 0.59);
      const angle = (s > 0 ? PI : 0) + s * (0.3 + (j % 2) * 0.77 + jitter(0.23));
      leaf(u, v, z + 0.207, angle, 0.204 + jitter(0.12), -0.241 + 0.13 * (j % 2), 0.092, leaves[j % 4]);
      if (j === 2 || j === 7) flower(u, v - 0.028, z + 0.397, 0.098);
    }
  }

  // Embossed pear on both the sign and the display cases. The broad
  // lower lobes and single folded leaf read even on the smaller seal.
  function pear(x, y, z, scale) {
    at(
      x,
      y,
      z,
      () => {
        let prev;
        for (const [v, w, c] of [
          [-0.77, 0.23, 0xd95a22],
          [-0.65, 0.49, mango],
          [-0.4, 0.61, brass],
          [-0.11, 0.565, gold],
          [0.26, 0.327, gold],
          [0.44, 0.247, 0xffed94],
          [0.51, 0.094, milk],
        ]) {
          const i = vertex(-w, v, -0.012, -0.52, v, 1, c);
          vertex(-w * 0.27, v, w * 0.27, 0, v, 1, c, 1.16);
          vertex(w, v, -0.012, 0.52, v, 1, c, 0.77);
          if (prev !== undefined) for (let j = 0; j < 2; j++) quad(prev + j, prev + j + 1, i + j + 1, i + j);
          prev = i;
        }
        line(cedar, 0, 0.44, 0.04, -0.175, 0.315, 0.091, 0.12);
        at(0.261, 0.566, 0.057, () => oval(0x91d84e, 0, 0, 0, 0.363, 0.161, 0.088), 0, 0, 0.445);
      },
      0,
      0,
      0,
      scale,
    );
  }
  function preserve(x, y, z, c) {
    turn(
      x,
      y,
      z,
      [
        [0, 0.087, lining],
        [0.042, 0.119, c, 0.65],
        [0.148, 0.12, c],
        [0.185, 0.102, c, 1.33],
        [0.199, 0.092, milk],
        [0.215, 0.121, brass],
        [0.25, 0.116, gold],
      ],
      10,
    );
    front(milk, x, y + 0.107, z + 0.12, 0.149, 0.086);
    front(c, x, y + 0.11, z + 0.124, 0.081, 0.027);
    disc(c, x, y + 0.253, z, 0.078, 0.009, 8);
  }
  function vial(x, y, z, c, lid, spray = false) {
    turn(
      x,
      y,
      z,
      [
        [0, 0.078, deep],
        [0.026, 0.103, c, 0.57],
        [0.113, 0.107, c],
        [0.18, 0.108, c, 1.28],
        [0.232, 0.091, c],
        [0.266, 0.049, ice],
        [0.31, 0.051, deep],
      ],
      8,
    );
    disc(lid, x, y + 0.312, z, 0.067, 0.074, 8);
    front(milk, x, y + 0.138, z + 0.107, 0.124, 0.107);
    front(c, x, y + 0.138, z + 0.111, 0.074, 0.023);
    front(c, x, y + 0.138, z + 0.111, 0.023, 0.077);
    front(ice, x - 0.061, y + 0.195, z + 0.082, 0.019, 0.057);
    if (spray) {
      board(lid, x - 0.039, y + 0.374, z, 0.208, 0.072, 0.095, 0.021);
      bar(ink, x - 0.14, y + 0.374, z, 0.028, 0.062, 0.072);
      line(lid, x - 0.066, y + 0.34, z, -0.051, -0.074, 0.024, 0.042);
    } else disc(gold, x, y + 0.35, z, 0.049, 0.011, 8);
  }
  function parcel(x, y, z, c, h = 0.317) {
    board(c, x, y + h / 2, z, 0.242, h, 0.224, 0.025);
    front(milk, x, y + h * 0.55, z + 0.114, 0.224, 0.119);
    front(lining, x, y + h * 0.55, z + 0.117, 0.133, 0.028);
    front(gold, x, y + h * 0.21, z + 0.114, 0.193, 0.016);
    strip(milk, x, y + h + 0.002, z, 0.059, 0.208);
    strip(brass, x, y + h + 0.004, z, 0.204, 0.035);
  }
  function tin(x, y, z, c) {
    turn(x, y, z, [
      [0, 0.106, ink],
      [0.036, 0.127, c],
      [0.206, 0.13, c],
      [0.219, 0.125, milk],
      [0.237, 0.128, brass],
      [0.264, 0.121, gold],
      [0.271, 0.09, c],
    ]);
    at(x, y + 0.118, z + 0.132, () => front(milk, 0, 0, 0, 0.087, 0.087), 0, 0, PI / 4);
  }
  const violet = 0x9256dc,
    cobalt = 0x387be0,
    lime = 0x99d641,
    mango = 0xff982c;
  const purpleSpray = [vial, violet, 0xff85af, true],
    blueSpray = [vial, aqua, cobalt, true];
  const redBox = [parcel, coral],
    blueBox = [parcel, cobalt],
    greenBox = [parcel, 0x4eb687, 0.256];
  const orangeTin = [tin, mango],
    blueTin = [tin, enamel];
  const tonic = [vial, lime, coral],
    syrup = [vial, 0xf87945, gold];
  function row(x, y, z, [draw, ...args]) {
    for (let j = -1; j <= 1; j++)
      at(x + j * 0.278, y, z + jitter(0.042), () => draw(0, 0, 0, ...args), jitter(0.19));
  }
  function ticket(x, y, z, c) {
    at(
      x,
      y,
      z,
      () => {
        bar(c, 0, 0, 0, 0.247, 0.126, 0.033);
        front(milk, 0, 0, 0.02, 0.204, 0.088);
        front(ink, 0.026, 0.008, 0.024, 0.097, 0.018);
        front(cedar, 0.013, -0.021, 0.024, 0.07, 0.012);
        front(c, -0.062, 0, 0.024, 0.036, 0.05);
      },
      0,
      -0.49,
    );
  }

  // Three specialties in the bins nearest the entrance. All are scenery
  // on the existing shelves. Buying and selling remain cartridge events.
  function berries(c) {
    for (let i = 0; i < 8; i++) {
      const x = i < 6 ? ((i % 3) - 1) * 0.228 : (i - 6.5) * 0.222;
      const y = i < 6 ? 0.097 : 0.257,
        z = i < 6 ? (i < 3 ? -0.112 : 0.11) : 0;
      const fruit = tint(c, 1 + jitter(0.27));
      oval(fruit, x, y, z, 0.122, 0.117, 0.121);
      leaf(x, y + 0.103, z, i * 2.4, 0.134, 0.03, 0.047, leaves[1 + (i % 3)]);
      oval(milk, x - 0.052, y + 0.085, z + 0.063, 0.022, 0.017, 0.02, 5);
    }
  }
  function seedlings() {
    for (let j = -1; j <= 1; j++) {
      const x = j * 0.231,
        z = j === 0 ? 0.114 : -0.064;
      turn(
        x,
        0,
        z,
        [
          [0, 0.091, cedar],
          [0.16, 0.125, oak],
          [0.171, 0.133, milk],
          [0.197, 0.134, honey],
          [0.203, 0.107, walnut],
        ],
        8,
      );
      for (let k = 0; k < 7; k++)
        leaf(x, 0.2, z, k * 2.4 + j, 0.166 - k * 0.014, 0.035 + k * 0.026, 0.067, leaves[k % 4]);
      flower(x, 0.397, z, 0.067);
    }
  }
  function crystals(c) {
    for (let i = 0; i < 7; i++) {
      const h = i === 0 ? 0.476 : 0.235 + random() * 0.145,
        a = i * 2.4;
      at(
        i ? 0.19 * cos(a) : 0,
        0,
        i ? 0.121 * sin(a) : 0,
        () => {
          for (let j = 0; j < 5; j++) {
            const t = (2 * PI * j) / 5,
              u = t + (2 * PI) / 5,
              nx = cos(t + PI / 5),
              nz = sin(t + PI / 5);
            const k = 1 + jitter(0.63);
            const v = vertex(0.08 * cos(t), 0, 0.08 * sin(t), nx, 0, nz, lining);
            vertex(0.099 * cos(t), h * 0.71, 0.099 * sin(t), nx, 0, nz, c, k);
            vertex(0.099 * cos(u), h * 0.71, 0.099 * sin(u), nx, 0, nz, c, k);
            vertex(0.08 * cos(u), 0, 0.08 * sin(u), nx, 0, nz, lining);
            quad(v, v + 1, v + 2, v + 3);
            idx.push(v + 1, vertex(0, h, 0, nx, 0.9, nz, ice, 1.21), v + 2);
          }
        },
        -a,
        0,
        i ? -0.37 : 0,
      );
    }
  }
  function special(x, y, z, second) {
    at(x, y, z, () => {
      board(cedar, 0, 0.048, 0, 0.786, 0.107, 0.636, 0.112);
      board(honey, 0, 0.108, 0, 0.811, 0.077, 0.665, 0.114);
      board(feature === "quarry" ? ink : walnut, 0, 0.148, 0, 0.727, 0.015, 0.563, 0.09);
      for (let j = -3; j <= 3; j++) front(oak, j * 0.093, 0.088, 0.334, 0.023, 0.11);
      at(0, 0.152, 0, () => {
        if (feature === "orchard") berries(second ? 0x4273ee : 0xfc6872);
        if (feature === "woodland") {
          if (second) seedlings();
          else
            for (const i of sides) for (const s of sides) vial(0.155 * i, 0, 0.124 * s, 0xf69619, 0xe75828);
        }
        if (feature === "quarry") crystals(second ? 0xa164e4 : 0x26bed3);
      });
    });
  }

  // The low northern lip keeps the face and torso of the boy at (6,3)
  // clear. The end boards, central spine and stepped trays rise to the south.
  function island(x, double) {
    const w = double ? 1.92 : 0.94;
    board(walnut, x, 0.117, 5, w - 0.116, 0.236, 2.73, 0.135);
    board(cedar, x, 0.276, 5, w, 0.235, 2.88, 0.142);
    board(oak, x, 0.405, 5, w - 0.037, 0.21, 2.85, 0.11);
    board(honey, x, 0.495, 5, w, 0.064, 2.87, 0.115);
    for (const s of sides) {
      at(
        x + s * (w * 0.5 - 0.004),
        0,
        5,
        () => {
          for (let j = -1; j <= 1; j++) {
            front(walnut, j * 0.848, 0.328, 0.01, 0.764, 0.216);
            front(lining, j * 0.848, 0.326, 0.014, 0.715, 0.166, enamel);
            front(honey, j * 0.848, 0.34, 0.02, 0.242, 0.029);
          }
        },
        (s * PI) / 2,
      );
    }
    const spine = double ? x : x + 0.422;
    board(cedar, spine, 0.686, 5.16, 0.124, 0.638, 2.398);
    board(lining, spine, 1.024, 5.16, 0.154, 0.083, 2.464);
    board(enamel, spine, 1.073, 5.16, 0.146, 0.059, 2.396);
    strip(gold, spine, 1.105, 5.16, 0.031, 2.301);
    for (const s of double ? sides : [-1]) {
      const u = x + (double ? 0.484 * s : -0.037);
      const trays = !double
        ? [
            [greenBox, blueTin],
            [syrup, tonic],
            [redBox, orangeTin],
          ]
        : s < 0
          ? [
              [redBox, orangeTin],
              [purpleSpray, purpleSpray],
            ]
          : [
              [blueBox, greenBox],
              [blueSpray, tonic],
            ];
      for (let j = 0; j < 3; j++) {
        const v = 4.046 + j * 0.914;
        const level = [0.545, 0.68, 0.574][j];
        board(cedar, u, (0.514 + level) / 2, v, 0.888, level - 0.514, 0.889);
        board(j === 2 ? lining : 0x593e42, u, level + 0.015, v, 0.849, 0.037, 0.843);
        if (j === trays.length) special(u, level + 0.034, v, s > 0);
        else trays[j].forEach((item, k) => row(u, level + 0.034, v + (k - 0.5) * 0.369, item));
        for (const t of sides) {
          bar(honey, u, level + 0.063, v + t * 0.42, 0.87, 0.086, 0.051);
          bar(oak, u + t * 0.426, level + 0.056, v, 0.036, 0.103, 0.83);
        }
        ticket(u, level + 0.056, v + 0.439, j === 1 ? coral : enamel);
      }
      front(lining, u, 0.331, 6.442, 0.776, 0.244, enamel);
      front(brass, u, 0.238, 6.446, 0.709, 0.02);
      for (const t of sides) {
        coin(brass, u + t * 0.32, 0.362, 6.455, 0.024, 0.021, 8);
        line(gold, u + t * 0.047, 0.326, 6.459, t * 0.144, 0.044, 0.032);
      }
      coin(milk, u, 0.335, 6.471, 0.066, 0.018);
      coin(accent, u, 0.335, 6.485, 0.036, 0.012);
    }
    flush(double ? "Island • local produce and remedies" : "East half shelf • provisions");
  }

  function register() {
    at(
      2,
      1.008,
      1.994,
      () => {
        board(ink, 0, 0.046, 0, 0.71, 0.089, 0.665, 0.063);
        board(0x47778b, 0, 0.126, 0, 0.68, 0.138, 0.641, 0.061);
        board(0xffeac0, 0, 0.219, -0.107, 0.653, 0.281, 0.362, 0.078);
        board(enamel, 0, 0.36, -0.163, 0.609, 0.107, 0.239);
        at(
          0.087,
          0.37,
          -0.069,
          () => {
            bar(ink, 0, 0, 0, 0.358, 0.192, 0.092);
            front(deep, 0, 0, 0.049, 0.301, 0.142, 0x269690);
            for (let j = 0; j < 3; j++) {
              front(ice, 0.032 + j * 0.044, 0, 0.055, 0.036, 0.071);
              front(deep, 0.032 + j * 0.044, 0, 0.061, 0.015, 0.043);
            }
            front(gold, -0.095, 0, 0.056, 0.021, 0.076);
            front(gold, -0.095, 0.012, 0.056, 0.062, 0.022);
          },
          0,
          -0.52,
        );
        at(
          0,
          0.216,
          0.165,
          () => {
            board(ink, 0, 0, 0, 0.637, 0.061, 0.274, 0.021);
            for (let j = -2; j < 3; j++)
              for (let i = -1; i <= 1; i++)
                bar(
                  j === 2 ? (i ? coral : mango) : i === -1 ? aqua : milk,
                  0.101 * j,
                  0.052,
                  0.072 * i,
                  0.078,
                  0.038,
                  0.051,
                );
          },
          0,
          0.29,
        );
        at(-0.211, 0.38, -0.148, () => disc(milk, 0, 0, 0, 0.079, 0.158), 0, 0, PI / 2);
        at(
          -0.211,
          0.436,
          -0.036,
          () => {
            strip(milk, 0, 0, 0, 0.158, 0.184);
            for (let j = -1; j <= 1; j++) strip(cedar, 0, 0.003, j * 0.034, 0.091, 0.01);
          },
          0,
          0.255,
        );
        bar(brass, 0, 0.115, 0.331, 0.194, 0.034, 0.036);
      },
      -0.48,
    );
  }
  function ledger() {
    at(
      0.027,
      1.021,
      4.021,
      () => {
        board(0x814439, 0, 0, 0, 0.632, 0.054, 0.483, 0.032);
        for (const s of sides)
          at(
            s * 0.147,
            0.043,
            0,
            () => {
              board(milk, 0, 0, 0, 0.286, 0.03, 0.442, 0.014);
              for (let j = 0; j < 6; j++) {
                const w = 0.189 + jitter(0.066);
                strip(j === 0 ? coral : 0x998875, -0.109 + w / 2, 0.019, -0.162 + j * 0.057, w, 0.013);
              }
            },
            0,
            0,
            s * 0.109,
          );
        at(
          0.339,
          0.003,
          0,
          () => {
            bar(brass, 0, 0, 0, 0.032, 0.035, 0.346);
            bar(coral, 0, 0, 0.176, 0.033, 0.036, 0.04);
            bar(ink, 0, 0, -0.182, 0.017, 0.02, 0.019);
          },
          0.17,
        );
      },
      -0.16,
    );
  }
  function bell() {
    turn(
      2.118,
      1.003,
      3.833,
      [
        [0, 0.151, ink],
        [0.042, 0.158, lining],
        [0.051, 0.139, ink],
        [0.066, 0.133, brass],
        [0.097, 0.128, gold],
        [0.144, 0.099, brass],
        [0.169, 0.048, milk],
        [0.178, 0.016, walnut],
        [0.207, 0.018, walnut],
        [0.219, 0.046, gold],
      ],
      16,
    );
  }
  // No alpha pass in the field shader. Leave the opening over the stock
  // clear, span it with narrow reflection streaks and paint the edge bevels.
  function caseTop(x, z, w, count, side) {
    at(
      x,
      0.998,
      z,
      () => {
        board(deep, 0, -0.339, 0, w, 0.055, 0.72, 0.078);
        board(aqua, 0, -0.309, 0, w - 0.084, 0.031, 0.626);
        for (let j = 0; j < count; j++) {
          const u = (j - (count - 1) * 0.5) * 0.406 - (side ? 0.056 : 0);
          disc(lining, u, -0.286, 0, 0.169, 0.024);
          preserve(u, -0.274, 0, side ? cobalt : coral);
        }
        for (const s of sides) {
          bar(0x368c96, 0, -0.149, s * 0.342, w, 0.29, 0.052);
          bar(0x368c96, s * (w * 0.5 - 0.033), -0.149, 0, 0.067, 0.29, 0.645);
          bar(ice, 0, 0, s * 0.309, w - 0.067, 0.019, 0.027);
          bar(ice, s * (w * 0.5 - 0.078), 0, 0, 0.023, 0.019, 0.607);
        }
        for (const s of sides) {
          const u = s * (w * 0.5 - 0.276);
          strip(0xcbffff, u, 0.015, 0, 0.025, 0.587, -0.133);
          strip(ice, u - s * 0.068, 0.014, 0, 0.013, 0.587, -0.133);
        }
      },
      side ? -PI / 2 : 0,
    );
  }
  function caseFront(x, z, w, yaw) {
    at(
      x,
      0,
      z,
      () => {
        front(lining, 0, 0.554, 0, w, 0.676, enamel);
        front(0x7bdbd5, 0, 0.62, 0.013, w - 0.086, 0.452, 0x1c6c8a);
        for (let j = 0; j < 3; j++) {
          const u = w * (j - 1) * 0.293;
          front(ice, u - 0.089, 0.63, 0.024, 0.054, 0.395, milk, 0.11);
          front(ice, u - 0.025, 0.63, 0.024, 0.018, 0.395, ice, 0.11);
        }
        for (const s of sides) {
          bar(honey, 0, 0.624 + s * 0.252, 0.025, w, 0.04, 0.038);
          bar(oak, s * (w / 2 - 0.032), 0.55, 0.019, 0.087, 0.686, 0.053);
          bar(brass, s * (w / 2 - 0.032), 0.54, 0.046, 0.018, 0.578, 0.01);
        }
        // Enamel roundel in shallow relief, flush with the counter edge.
        coin(walnut, 0, 0.546, 0.026, 0.316, 0.022, 24);
        coin(gold, 0, 0.546, 0.041, 0.282, 0.012, 24);
        coin(deep, 0, 0.546, 0.053, 0.241, 0.013, 24);
        pear(0, 0.546, 0.061, 0.249);
      },
      yaw,
    );
  }
  function checkout() {
    for (const [x, z, w, d] of [
      [1, 3.963, 2.881, 0.891],
      [1.959, 2.523, 0.892, 2.025],
    ]) {
      board(walnut, x, 0.093, z, w - 0.083, 0.185, d - 0.085, 0.111);
      board(cedar, x, 0.395, z, w, 0.467, d, 0.102);
      board(honey, x, 0.198, z, w + 0.014, 0.077, d + 0.018, 0.102);
      board(oak, x, 0.613, z, w, 0.074, d, 0.08);
      board(deep, x, 0.713, z, w - 0.1, 0.143, d - 0.1, 0.07);
    }
    caseFront(1, 4.414, 2.716, 0);
    caseFront(2.413, 2.548, 1.783, PI / 2);
    // Glass wells fit inside the timber perimeter. The elbow is solid wood.
    for (const s of sides) {
      board(oak, 1, 0.888, 4 + s * 0.411, 2.95, 0.21, 0.121);
      board(oak, 2 + s * 0.409, 0.889, 2.533, 0.117, 0.208, 2.065);
      strip(gold, 1, 0.998, 4 + s * 0.404, 2.854, 0.021);
      strip(gold, 2 + s * 0.415, 0.997, 2.519, 0.02, 1.941);
    }
    front(cedar, 1, 0.884, 4.473, 2.834, 0.102, oak);
    front(brass, 1, 0.92, 4.476, 2.827, 0.019);
    for (const s of sides)
      at(1 + s * 1.345, 0.892, 4.47, () => board(brass, 0, 0, 0, 0.114, 0.035, 0.186), 0, PI / 2);
    board(honey, 2, 0.891, 4, 0.931, 0.216, 0.87, 0.105);
    board(honey, 0.034, 0.89, 4, 0.997, 0.217, 0.876, 0.101);
    board(honey, 2, 0.89, 1.979, 0.922, 0.22, 0.93, 0.09);
    grain(2, 1.002, 4, 0.827, 0.777);
    grain(0.034, 1.001, 4, 0.89, 0.799);
    grain(2, 1.003, 1.979, 0.84, 0.828);
    for (const s of sides) {
      strip(cedar, 2 + s * 0.359, 1.005, 4, 0.019, 0.695);
      strip(cedar, 2, 1.005, 4 + s * 0.346, 0.732, 0.019);
      for (const k of sides) disc(gold, 2 + s * 0.358, 1.008, 4 + k * 0.346, 0.031, 0.008, 8);
    }
    caseTop(1.034, 4, 1.07, 2, false);
    caseTop(2, 3.018, 1.167, 2, true);
    register();
    ledger();
    bell();
    flush("Checkout • ledger, display wells and till");
  }

  // The tall shop wall sweeps down into a waist-high rail. Use the
  // derivative of its profile for smooth light on the curved enamel cap.
  function returnWall(x) {
    const steps = 20;
    for (let j = 0; j <= steps; j++) {
      const t = (PI * j) / steps,
        z = 0.244 + (1.96 * j) / steps,
        y = 1.848 + 1.25 * cos(t);
      const slope = (1.25 * PI * sin(t)) / 1.96;
      const start = pos.length / 3;
      for (const [u, h, nx, ny, c] of [
        [-0.132, -y, -1, 0, walnut],
        [-0.132, -0.08, -1, 0, oak],
        [-0.173, -0.044, -1, 0, brass],
        [-0.173, 0, -1, 0, brass],
        [-0.173, 0.087, -1, 0.24, lining],
        [-0.134, 0.13, -0.38, 1, enamel],
        [-0.031, 0.13, 0, 1, enamel],
        [-0.022, 0.133, 0, 1, ice],
        [0.022, 0.133, 0, 1, ice],
        [0.031, 0.13, 0, 1, enamel],
        [0.134, 0.13, 0.38, 1, enamel],
        [0.173, 0.087, 1, 0.24, lining],
        [0.173, 0, 1, 0, brass],
        [0.173, -0.044, 1, 0, brass],
        [0.132, -0.08, 1, 0, oak],
        [0.132, -y, 1, 0, walnut],
      ])
        vertex(x + u, y + h, z, nx, ny, ny * slope, c);
      if (j) {
        const count = pos.length / 3 - start;
        for (let i = 0; i < count - 1; i++) {
          const a = start + i;
          quad(a - count, a, a + 1, a - count + 1);
        }
      }
    }
  }
  function walls() {
    bar(walnut, 5, 1.58, 0.018, 11.39, 3.18, 0.523);
    front(0xffbd65, 5, 2.137, 0.286, 11.186, 2.126, 0xffe9b3);
    for (let i = 0; i < 28; i++) {
      const x = (i - 13.5) * 0.396 + 5;
      bar(i % 2 ? oak : cedar, x, 0.61, 0.35, 0.379, 1.223, 0.177);
      front(honey, x - 0.157, 0.66, 0.441, 0.012, 1.023);
    }
    for (const y of [0.17, 1.19]) board(oak, 5, y, 0.441, 11.29, 0.161, 0.183);
    for (const x of [-0.492, 2.48, 5.52, 9.565, 10.49]) {
      board(cedar, x, 1.55, 0.448, 0.21, 3.11, 0.319);
      front(honey, x - 0.038, 1.64, 0.61, 0.036, 2.757);
      for (const y of [0.24, 2.961]) {
        board(walnut, x, y, 0.452, 0.303, 0.217, 0.388);
        board(brass, x, y, 0.452, 0.317, 0.045, 0.41);
      }
    }
    board(cedar, 5, 3.071, 0.163, 11.52, 0.194, 0.788, 0.15);
    board(brass, 5, 3.169, 0.16, 11.572, 0.055, 0.824, 0.151);
    board(lining, 5, 3.253, 0.158, 11.602, 0.162, 0.894, 0.181);
    board(enamel, 5, 3.367, 0.14, 11.59, 0.168, 0.847, 0.19);
    board(mix(enamel, ice, 0.31), 5, 3.457, 0.106, 11.455, 0.055, 0.556, 0.116);
    strip(lining, 5, 3.487, 0.284, 11.25, 0.022);
    for (const x of [-0.46, 2.49, 5.51, 9.56, 10.46]) {
      board(lining, x, 3.449, 0.134, 0.202, 0.113, 0.824);
      board(brass, x, 3.486, 0.15, 0.118, 0.047, 0.763);
      for (const s of sides) disc(walnut, x, 3.511, 0.138 + s * 0.22, 0.023, 0.012, 8);
    }
    for (const s of sides) {
      const x = 5 + s * 5.704;
      // Rounded returns step down to a low cutaway along the two outer aisles.
      board(walnut, x, 0.25, 4, 0.304, 0.578, 7.18);
      board(cedar, x, 0.515, 4, 0.332, 0.147, 7.249);
      board(honey, x, 0.603, 4, 0.318, 0.068, 7.264);
      for (let j = 0; j < 7; j++) {
        const z = 4.364 + j * 0.94 - 2.82;
        bar(oak, x - s * 0.155, 0.305, z, 0.043, 0.327, 0.874);
      }
      returnWall(x);
      at(
        x,
        0.641,
        4.81,
        () => {
          grain(0, 0, 0, 5.08, 0.204);
          strip(cedar, 0, 0, -0.096, 5.11, 0.023);
        },
        (s * PI) / 2,
      );
      for (const z of [2.185, 4.53, 7.442]) {
        board(cedar, x, 0.345, z, 0.352, 0.71, 0.356);
        board(lining, x, 0.697, z, 0.388, 0.126, 0.395);
        board(brass, x, 0.761, z, 0.389, 0.046, 0.403);
        board(enamel, x, 0.804, z, 0.345, 0.075, 0.351);
      }
    }
    flush("Blue enamel cornice and turned returns");
  }

  function localGoods() {
    if (feature === "woodland") {
      // Tied canvas bedrolls for the trail through the woods.
      for (const [v, h, c] of [
        [0.793, 1.206, 0x417e70],
        [1.173, 1.206, 0xe97935],
        [0.98, 1.517, 0x7fb54d],
      ])
        at(
          1.036,
          h,
          v,
          () => {
            disc(c, 0, 0, 0, 0.186, 0.856);
            for (const s of sides) {
              disc(cedar, 0, s * 0.244, 0, 0.196, 0.073);
              bar(brass, 0, s * 0.244, 0.193, 0.081, 0.096, 0.033);
              at(
                0,
                s * 0.436,
                0,
                () => {
                  disc(milk, 0, 0, 0, 0.146, 0.031);
                  disc(c, 0, 0.018, 0, 0.112, 0.021);
                  disc(lining, 0, 0.033, 0, 0.048, 0.017);
                },
                0,
                0,
                s === 1 ? 0 : PI,
              );
            }
          },
          -0.16,
          0,
          PI / 2,
        );
      at(
        1.844,
        1.028,
        1.051,
        () => {
          for (const s of sides) tin(0.135 * s, 0, 0, mango);
        },
        0.23,
      );
    } else if (feature === "quarry") {
      // A specimen on a brass-footed plinth and a pair of survey journals.
      disc(walnut, 1.021, 1.096, 0.928, 0.429, 0.145, 8);
      disc(brass, 1.021, 1.178, 0.928, 0.406, 0.051, 8);
      disc(lining, 1.021, 1.213, 0.928, 0.352, 0.032, 8);
      at(1.021, 1.225, 0.928, () => crystals(0x50cfe2), 0.32, 0, 0, 1.37);
      for (const j of [0, 1])
        at(
          1.819,
          1.104 + j * 0.156,
          0.98,
          () => {
            board(j ? cedar : lining, 0, 0, 0, 0.559, 0.155, 0.572);
            front(milk, 0, 0, 0.29, 0.491, 0.086);
            strip(gold, 0, 0.081, 0, 0.362, 0.019);
          },
          0.12 - 0.255 * j,
        );
    } else {
      for (const [x, y, z, w, d, h, c, a] of [
        [0.946, 1.03, 0.976, 0.719, 0.487, 0.313, 0xd37a39, 0.042],
        [0.966, 1.348, 0.951, 0.551, 0.442, 0.232, honey, -0.128],
        [1.69, 1.03, 0.906, 0.599, 0.549, 0.452, 0xf0ac58, -0.076],
      ])
        at(
          x,
          y,
          z,
          () => {
            board(c, 0, h * 0.5, 0, w, h, d, 0.041);
            strip(milk, 0, h + 0.003, 0, w - 0.04, 0.046);
            strip(milk, 0, h + 0.003, 0, 0.047, d - 0.04);
            front(milk, 0, h * 0.5, d / 2 + 0.003, 0.047, h - 0.02);
            front(milk, w * 0.253, h * 0.64, d / 2 + 0.004, 0.138, 0.082);
            front(coral, w * 0.253, h * 0.64, d / 2 + 0.008, 0.071, 0.016);
          },
          a,
        );
    }
  }
  function clock() {
    coin(walnut, 1, 2.211, 0.366, 0.374, 0.316, 20);
    at(
      1,
      2.211,
      0.503,
      () => {
        for (const s of sides) {
          for (let i = 0; i < 3; i++) {
            const u = s * (0.594 + i * 0.164);
            line(oak, u, -0.082 + i * 0.055, 0, s * 0.17, 0.062, 0.04);
            at(
              u,
              -0.045 + i * 0.055,
              0.031,
              () => {
                oval(leaves[i], 0, 0.069, 0, 0.055, 0.131, 0.04);
                oval(accent, 0.081 * s, -0.058, 0, 0.041, 0.051, 0.041, 6);
              },
              0,
              0,
              s * 0.36,
            );
          }
        }
        coin(walnut, 0, 0, 0, 0.629, 0.142, 32);
        coin(oak, 0, 0, 0.073, 0.599, 0.148, 32);
        coin(brass, 0, 0, 0.161, 0.552, 0.057, 32);
        coin(lining, 0, 0, 0.204, 0.511, 0.051, 32);
        coin(milk, 0, 0, 0.231, 0.453, 0.036, 32);
        for (let i = 0; i < 12; i++) {
          const a = (PI * i) / 6,
            r = i % 3 ? 0.048 : 0.089;
          line(
            i % 3 ? cedar : ink,
            0.413 * sin(a),
            0.413 * cos(a),
            0.262,
            -r * sin(a),
            -r * cos(a),
            0.034,
            0.012,
          );
        }
        line(ink, 0, 0, 0.283, -0.217, 0.148, 0.057);
        line(ink, 0, 0, 0.289, 0.303, 0.151, 0.039);
        line(coral, 0, 0, 0.305, -0.122, -0.297, 0.016);
        coin(brass, 0, 0, 0.324, 0.073);
      },
      0,
      -0.245,
    );
    // Parcel station and small wooden pigeonholes beneath the clock.
    board(cedar, 0.93, 0.452, 0.951, 2.594, 0.899, 0.894, 0.096);
    for (let j = 0; j < 3; j++) {
      const x = 0.13 + j * 0.789;
      front(walnut, x, 0.463, 1.401, 0.763, 0.656);
      for (const s of sides) {
        front(oak, x, 0.48 + s * 0.157, 1.407, 0.687, 0.28, honey);
        bar(cedar, x, 0.48 + s * 0.157, 1.417, 0.249, 0.086, 0.037);
        bar(gold, x, 0.48 + s * 0.157, 1.45, 0.184, 0.047, 0.034);
      }
    }
    board(honey, 0.93, 0.958, 0.969, 2.686, 0.134, 0.956, 0.103);
    grain(0.93, 1.028, 0.969, 2.51, 0.8);
    planter(0.072, 1.023, 0.92, 0.851);
    localGoods();
    flush("Clock and local specialties");
  }
  function lamp(x) {
    // Long opal shade below a turned cap, clear of the window mullions.
    bar(walnut, x, 2.828, 0.793, 0.086, 0.088, 0.654);
    disc(brass, x, 2.769, 1.072, 0.067, 0.098);
    disc(ink, x, 2.651, 1.072, 0.027, 0.215);
    turn(
      x,
      1.829,
      1.072,
      [
        [0, 0.042, oak],
        [0.064, 0.083, brass],
        [0.101, 0.148, cedar],
        [0.128, 0.156, gold],
        [0.194, 0.197, 0xff942e, 1.37],
        [0.362, 0.206, 0xffdd76, 1.87],
        [0.516, 0.171, milk, 1.93],
        [0.569, 0.133, gold],
        [0.584, 0.235, brass],
        [0.625, 0.247, lining],
        [0.678, 0.156, enamel],
        [0.694, 0.123, aqua],
        [0.745, 0.072, lining],
        [0.794, 0.062, brass],
      ],
      16,
    );
  }
  function cordialTray(x, j) {
    const c = feature === "orchard" ? 0xf46939 : feature === "woodland" ? lime : aqua;
    // Lower trays flank the tall decanter to keep the side bays open.
    if (j !== 1) {
      board(cedar, x, 1.042, 1.132, 0.792, 0.065, 0.469, 0.086);
      board(honey, x, 1.082, 1.132, 0.813, 0.043, 0.489, 0.091);
      const dir = j === 0 ? 1 : -1;
      preserve(x - 0.222 * dir, 1.103, 1.17, accent);
      vial(x + 0.032 * dir, 1.103, 1.147, c, brass);
      vial(x + 0.256 * dir, 1.103, 1.092, c, brass);
      return;
    }
    board(lining, x, 1.049, 1.132, 0.835, 0.072, 0.49, 0.094);
    board(brass, x, 1.084, 1.132, 0.793, 0.031, 0.451, 0.089);
    for (const s of sides) vial(x + s * 0.263, 1.099, 1.19, c, gold);
    turn(
      x,
      1.099,
      1.084,
      [
        [0, 0.113, deep],
        [0.042, 0.149, c, 0.6],
        [0.286, 0.145, c],
        [0.345, 0.128, c, 1.35],
        [0.393, 0.061, ice],
        [0.478, 0.061, deep],
        [0.491, 0.084, gold],
        [0.538, 0.071, honey],
      ],
      12,
    );
    coin(milk, x, 1.285, 1.228, 0.097, 0.023, 12);
    coin(enamel, x, 1.285, 1.243, 0.055, 0.014, 8);
    front(ice, x - 0.085, 1.382, 1.205, 0.024, 0.098);
  }
  function arch(x, y, z, r, w, c) {
    for (let j = 0; j <= 16; j++) {
      const a = (PI * j) / 16;
      const u = vertex(x + r * cos(a), y + r * sin(a), z, 0, 0, 1, c);
      vertex(x + (r + w) * cos(a), y + (r + w) * sin(a), z, 0, 0, 1, c, 1.29);
      if (j) quad(u - 2, u - 1, u + 1, u);
    }
  }
  function windows() {
    // Three lit bays. Multiple relief planes put the skyline behind the
    // leading and the reflections, with a deep sill for the green tonics.
    front(deep, 4, 1.926, 0.454, 2.914, 2.31, 0x2b869c);
    const sky = feature === "quarry" ? 0xffac84 : feature === "woodland" ? 0x8ceada : 0x66e4ff;
    front(0xffefa8, 4, 1.998, 0.47, 2.792, 1.991, sky);
    coin(tint(0xffebae, 1.42), 3.77, 2.44, 0.496, 0.229, 0.025, 24);
    if (feature === "quarry") {
      for (let j = 0; j < 7; j++) {
        const x = 2.867 + j * 0.38,
          h = 0.36 + random() * 0.721;
        front(0xe69a64, x, 1.144 + h * 0.5, 0.524, 0.367, h, 0xffcca2);
        front(0xb85f4d, x, 1.161 + h, 0.542, 0.373, 0.08);
        for (const s of sides) front(0x606993, x + 0.073 * s, 0.954 + h, 0.554, 0.083, 0.144, 0x5da3ac);
      }
    } else if (feature === "woodland") {
      for (let i = 0; i < 11; i++) {
        const x = 2.819 + i * 0.237,
          h = 2.11 + 0.25 * cos(i * 0.63) + jitter(0.237);
        for (let j = 0; j < 3; j++) {
          const y = h - 0.195 * j,
            r = 0.154 + 0.039 * j,
            c = i % 2 ? 0x358976 : 0x66b855;
          const a = vertex(x, y, 0.522 + j * 0.019, 0, 0, 1, c, 1.47);
          vertex(x - r, y - 0.4, 0.522 + j * 0.019, 0, 0, 1, c, 0.74);
          vertex(x + r, y - 0.4, 0.522 + j * 0.019, 0, 0, 1, c, 0.86);
          idx.push(a, a + 1, a + 2);
        }
      }
    } else {
      for (let i = 0; i < 17; i++) {
        const x = 2.811 + i * 0.148;
        const h = 0.315 + abs(x - 4) * 0.26 + jitter(0.29);
        oval(i % 2 ? 0x60b983 : 0x83c778, x, 1.33, 0.555, 0.201, h, 0.047);
        if (i % 4 < 2) oval(0xff8058, x, 1.27 + 0.84 * h, 0.606, 0.049, 0.053, 0.03, 6);
      }
    }
    for (let j = 0; j < 24; j++) {
      const x = 2.792 + j * 0.106,
        h = 1.43 + sin(j * 0.31) * 0.084 + jitter(0.24);
      oval(leaves[1 + (j % 3)], x, h, 0.649, 0.149, 0.192, 0.051, 6);
    }
    for (let j = 0; j < 3; j++) {
      const x = 3.07 + j * 0.93;
      arch(x, 2.458, 0.717, 0.374, 0.084, cedar);
      arch(x, 2.458, 0.724, 0.352, 0.035, gold);
      front(milk, x, 2.033, 0.703, 0.039, 1.562);
      front(milk, x, 2.365, 0.703, 0.875, 0.047);
      front(0xd2ffef, x - 0.117, 2.015, 0.729, 0.074, 0.891, 0xffffe3, 0.21);
      front(ice, x - 0.012, 2.015, 0.729, 0.03, 0.891, milk, 0.21);
      cordialTray(x, j);
    }
    for (let i = 0; i < 4; i++) {
      const x = 2.605 + i * 0.93;
      board(cedar, x, 1.928, 0.704, 0.121, 2.27, 0.157);
      front(honey, x, 1.955, 0.785, 0.041, 2.012);
    }
    board(cedar, 4, 0.462, 0.926, 2.964, 0.931, 1.009, 0.089);
    board(honey, 4, 0.957, 0.953, 3.057, 0.109, 1.046, 0.082);
    grain(4, 1.014, 1.172, 2.94, 0.489);
    for (let j = 0; j < 3; j++) {
      const x = 3.066 + j * 0.934;
      front(lining, x, 0.49, 1.433, 0.861, 0.697, enamel);
      front(deep, x, 0.5, 1.44, 0.746, 0.592, aqua);
      front(ice, x - 0.151, 0.495, 1.448, 0.09, 0.549, milk, 0.168);
      front(ice, x - 0.053, 0.495, 1.448, 0.027, 0.549, milk, 0.168);
      // Carved apron with a narrow brass bead following the lower edge.
      for (let i = 0; i <= 12; i++) {
        const u = (i - 6) / 6,
          y = 0.825 - 0.132 * u ** 4;
        const v = vertex(x + 0.444 * u, y, 1.459, 0, 0, 1, brass);
        vertex(x + 0.444 * u, y + 0.028, 1.459, 0, 0, 1, gold);
        vertex(x + 0.444 * u, 0.918, 1.459, 0, 0, 1, cedar);
        if (i) {
          quad(v - 3, v, v + 1, v - 2);
          quad(v - 2, v + 1, v + 2, v - 1);
        }
      }
      coin(walnut, x + 0.268, 0.53, 1.453, 0.072, 0.029, 12);
      coin(gold, x + 0.268, 0.53, 1.481, 0.047, 0.042, 10);
    }
    for (const x of [2.442, 5.558]) lamp(x);
    flush("Sunroom • tonic bottles and glass doors");
  }

  function fascia() {
    at(
      7.54,
      2.832,
      0.794,
      () => {
        // Rotate just the plaque blanks onto edge. The letters and emblem
        // stand proud of the paint and face slightly up towards the aisle.
        at(
          0,
          0,
          0,
          () => {
            board(walnut, 0, -0.101, 0, 3.795, 0.202, 1.011, 0.334);
            board(brass, 0, 0.025, 0, 3.695, 0.066, 0.928, 0.304);
            board(lining, 0, 0.068, 0, 3.604, 0.066, 0.837, 0.263);
            board(enamel, 0, 0.106, 0, 3.518, 0.047, 0.751, 0.226);
          },
          0,
          PI / 2,
        );
        for (const s of sides) coin(gold, s * 1.641, 0, 0.141, 0.041, 0.03, 8);
        coin(lining, -1.119, 0, 0.161, 0.459, 0.092, 32);
        coin(gold, -1.119, 0, 0.213, 0.411, 0.038, 32);
        coin(deep, -1.119, 0, 0.235, 0.377, 0.022, 32);
        pear(-1.119, 0, 0.248, 0.407);
        const letters = [
          [
            [0, 0],
            [0, 1],
            [0.415, 0.438],
            [0.83, 1],
            [0.83, 0],
          ],
          [
            [0, 0],
            [0.383, 1],
            [0.496, 1],
            [0.888, 0],
          ],
          [
            [0.147, 0.324],
            [0.723, 0.324],
          ],
          [
            [0, 0],
            [0, 1],
            [0.585, 1],
            [0.753, 0.841],
            [0.753, 0.628],
            [0.585, 0.466],
            [0, 0.466],
          ],
          [
            [0.376, 0.466],
            [0.791, 0],
          ],
          [
            [0, 1],
            [0.824, 1],
          ],
          [
            [0.412, 1],
            [0.412, 0],
          ],
        ];
        const offsets = [0, 1.143, 1.143, 2.356, 2.356, 3.422, 3.422];
        for (const [i, path] of letters.entries()) {
          for (let j = 1; j < path.length; j++) {
            const [x, y] = path[j - 1],
              [u, v] = path[j];
            line(
              milk,
              -0.449 + 0.441 * (x + offsets[i]),
              0.442 * (y - 0.5),
              0.177,
              (u - x) * 0.441,
              (v - y) * 0.442,
              0.098,
              0.078,
            );
          }
        }
      },
      0,
      -0.385,
    );
  }
  function cabinets() {
    const shelves = [
      [redBox, blueBox, purpleSpray, blueSpray],
      [[preserve, coral], syrup, tonic, [preserve, cobalt]],
      [blueSpray, purpleSpray, blueBox, redBox],
    ];
    for (let i = 0; i < 2; i++) {
      const x = 6.54 + 2 * i;
      board(walnut, x, 0.321, 0.946, 1.986, 0.604, 0.93);
      front(walnut, x, 1.318, 0.526, 1.991, 1.919, 0x432939);
      for (const s of sides) {
        const u = x + 0.47 * s;
        front(cedar, u, 0.305, 1.416, 0.87, 0.382, oak);
        at(u, 0.309, 1.417, () => board(oak, 0, 0, 0, 0.79, 0.066, 0.305, 0.078), 0, PI / 2);
        front(cedar, u, 0.309, 1.452, 0.694, 0.213, honey);
        bar(walnut, u, 0.33, 1.466, 0.276, 0.081, 0.031);
        bar(gold, u, 0.316, 1.48, 0.208, 0.039, 0.03);
        board(oak, x + 0.92 * s, 1.299, 0.894, 0.132, 1.643, 0.684);
        front(honey, x + 0.92 * s, 1.365, 1.239, 0.056, 1.506);
      }
      // Recede each higher shelf to expose the shoulders, caps and seals
      // of the bottles below it from the steep indoor camera.
      for (let j = 0; j < 3; j++) {
        const y = 0.625 + j * 0.477,
          z = 1.215 - 0.111 * j;
        board(cedar, x, y - 0.051, z - 0.056, 1.885, 0.102, 0.531);
        board(honey, x, y - 0.051, z + 0.206, 1.861, 0.074, 0.046, 0.017);
        for (const s of sides) {
          const u = x + s * 0.426;
          const item = shelves[j][2 * i + (s > 0 ? 1 : 0)];
          // Jars sit in fixed slots. Only the other rows use stock jitter.
          if (item[0] === preserve) {
            for (let k = -1; k <= 1; k++) preserve(u + 0.266 * k, y, z, item[1]);
          } else row(u, y, z, item);
        }
        ticket(x, y - 0.043, z + 0.232, lining);
      }
      board(oak, x, 2.147, 0.704, 2.008, 0.143, 0.545, 0.071);
      board(honey, x, 2.233, 0.712, 2.018, 0.057, 0.557, 0.063);
    }
    fascia();
    flush("Apothecary shelves and gilded fascia");
  }

  floor();
  walls();
  clock();
  windows();
  cabinets();
  checkout();
  island(6.5, true);
  island(10, false);
  planter(10, 0, 3, 0.836);
  planter(10.044, 0, 0.802, 1.091);
  vine(0.797, 3.476, 0.606, -1.226, 1.042);
  vine(3.683, 3.444, 0.621, -1.256, 0.537);
  vine(4.744, 3.46, 0.63, 0.931, 0.414);
  vine(9.284, 3.46, 0.623, 1.261, 1.03);
  for (const s of sides) cornerGarden(5 + s * 5.704, s);
  flush("Palms and flowering vines");
}
