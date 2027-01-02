// LAYOUT_POKEMON_CENTER_1F. The cartridge owns movement, interaction and
// warps. Rooms can retain individual batches and add local joinery.
export default function center({ T, root, map, random }, town) {
  const { PI, sin, cos, exp, abs, min, max, hypot } = Math;
  const tau = 2 * PI,
    half = PI / 2;
  const pick = (a) => a[Math.floor(random() * a.length)];
  const ink = 0x263247,
    jade = 0x175362,
    mint = 0x7de7ce,
    ice = 0xb6fff4;
  const walnut = 0x64303a,
    oak = 0xac5732,
    honey = 0xe99345,
    brass = 0xffbc49;
  const cream = 0xffeab6,
    ivory = 0xfff8df,
    steel = 0x8096a7,
    pearl = 0xf1efdc;
  const wine = 0x922943,
    red = 0xe43436,
    coral = 0xff6740,
    yellow = 0xffce43;
  const { enamel, lining, bloom, roof, view } = town;
  const cx = (map.width - 1) / 2,
    end = map.height - 1;
  const stairs = map.warps.find((w) => w.z !== end);
  const exit = map.warps.filter((w) => w.z === end).reduce((sum, w) => sum + w.x, 0) / 2;

  // Bake small parts together by area. The field packer keeps these batches
  // spatially culled and stores the normals and linear colours per vertex.
  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.72 });
  const positions = [],
    normals = [],
    colors = [],
    indices = [];
  const p = new T.Vector3(),
    n = new T.Vector3(),
    pigment = new T.Color();
  const turn = new T.Quaternion(),
    offset = new T.Vector3();
  function local(x, y, z, draw, yaw = 0, pitch = 0, roll = 0) {
    const prev = turn.clone(),
      origin = offset.clone();
    offset.add(p.set(x, y, z).applyQuaternion(turn));
    turn.multiply(new T.Quaternion().setFromEuler(new T.Euler(pitch, yaw, roll, "YXZ")));
    draw();
    turn.copy(prev);
    offset.copy(origin);
  }
  function point(x, y, z, nx, ny, nz, c, value = 1) {
    p.set(x, y, z).applyQuaternion(turn).add(offset);
    n.set(nx, ny, nz).normalize().applyQuaternion(turn);
    const i = positions.length / 3;
    positions.push(p.x, p.y, p.z);
    normals.push(n.x, n.y, n.z);
    pigment.set(c);
    const k = value * (0.86 + 0.14 * n.y + 0.045 * n.z);
    colors.push(pigment.r * k, pigment.g * k, pigment.b * (0.15 + 0.85 * k));
    return i;
  }
  function quad(a, b, c, d) {
    indices.push(a, b, c, a, c, d);
  }
  function finish(name) {
    const g = new T.BufferGeometry();
    for (const [key, data] of Object.entries({ position: positions, normal: normals, color: colors }))
      g.setAttribute(key, new T.Float32BufferAttribute(data, 3));
    g.setIndex(indices);
    const mesh = new T.Mesh(g, material);
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = true;
    root.add(mesh);
    positions.length = normals.length = colors.length = indices.length = 0;
  }
  function join(a, b) {
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length;
      quad(a[i], a[j], b[j], b[i]);
    }
  }
  function cap(ring, center, top) {
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i],
        b = ring[(i + 1) % ring.length];
      if (top) indices.push(center, a, b);
      else indices.push(center, b, a);
    }
  }

  // Rolled edges on enamel, wood and cushions. The top face has a level
  // normal all the way out to the start of the curved lip.
  function slab(c, x, y, z, w, h, d, r = 0.06, bevel = 0.027) {
    r = min(r, w * 0.47, d * 0.47);
    const step = r > 0.55 ? 6 : r > 0.15 ? 3 : 2;
    const b = min(bevel, h * 0.42, r * 0.83);
    function ring(v, inset, ny, light) {
      const row = [];
      for (let i = 0; i < 4; i++) {
        const u = (i < 2 ? 1 : -1) * (w / 2 - r);
        const t = (i === 0 || i === 3 ? 1 : -1) * (d / 2 - r);
        for (let j = 0; j <= step; j++) {
          const a = (i + j / step) * half,
            s = sin(a),
            q = cos(a);
          row.push(
            point(
              x + u + s * (r - inset),
              y + v,
              z + t + q * (r - inset),
              ny ? 0 : s,
              ny,
              ny ? 0 : q,
              c,
              light,
            ),
          );
        }
      }
      return row;
    }
    const foot = ring(-h / 2, b, -1, 0.67),
      base = ring(b - h / 2, 0, 0, 0.76);
    const edge = ring(h / 2 - b, 0, 0, 1),
      top = ring(h / 2, b, 1, 1.06);
    join(foot, base);
    join(base, edge);
    join(edge, top);
    cap(foot, point(x, y - h / 2, z, 0, -1, 0, c, 0.67), false);
    cap(top, point(x, y + h / 2, z, 0, 1, 0, c, 1.04), true);
  }
  const box = new T.BoxGeometry();
  function bar(c, x, y, z, w, h, d) {
    const base = positions.length / 3,
      a = box.attributes;
    for (let i = 0; i < a.position.count; i++) {
      const u = a.position.getX(i),
        v = a.position.getY(i),
        t = a.position.getZ(i);
      point(
        x + w * u,
        y + h * v,
        z + d * t,
        a.normal.getX(i),
        a.normal.getY(i),
        a.normal.getZ(i),
        c,
        0.93 + 0.16 * v,
      );
    }
    for (const i of box.index.array) indices.push(base + i);
  }
  const face = (c, x, y, z, w, h, d, r) => local(x, y, z, () => slab(c, 0, 0, 0, w, d, h, r), 0, half);
  function stroke(c, x, y, z, u, v, width, depth = 0.028) {
    local(
      x + u * 0.5,
      y + v * 0.5,
      z,
      () => bar(c, 0, 0, 0, hypot(u, v) + width * 0.37, width, depth),
      0,
      0,
      Math.atan2(v, u),
    );
  }
  function drum(c, x, y, z, r, h, bottom = r, count = 16) {
    const a = [],
      b = [],
      top = [],
      foot = [];
    for (let i = 0; i < count; i++) {
      const u = sin((tau * i) / count),
        v = cos((tau * i) / count);
      const low = [x + bottom * u, y - h / 2, z + bottom * v];
      const high = [x + r * u, y + h / 2, z + r * v];
      a.push(point(...low, u, (bottom - r) / h, v, c, 0.7));
      b.push(point(...high, u, (bottom - r) / h, v, c));
      foot.push(point(...low, 0, -1, 0, c));
      top.push(point(...high, 0, 1, 0, c, 1.07));
    }
    join(a, b);
    cap(top, point(x, y + h / 2, z, 0, 1, 0, c), true);
    cap(foot, point(x, y - h / 2, z, 0, -1, 0, c), false);
  }
  const dial = (c, x, y, z, r, d = 0.04, count = 24) =>
    local(x, y, z, () => drum(c, 0, 0, 0, r, d, r, count), 0, half);
  function oval(c, x, y, z, w, h, d, count = 8) {
    let last;
    const rows = count / 2 + 1;
    for (let j = 1; j < rows; j++) {
      const a = PI * (j / rows - 0.5),
        v = sin(a),
        ring = [];
      for (let i = 0; i < count; i++) {
        const u = sin((tau * i) / count) * cos(a),
          t = cos((tau * i) / count) * cos(a);
        ring.push(point(x + w * u, y + h * v, z + d * t, u / w, v / h, t / d, c, 0.89 + 0.23 * v));
      }
      if (last) join(last, ring);
      else cap(ring, point(x, y - h, z, 0, -1, 0, c, 0.65), false);
      last = ring;
    }
    cap(last, point(x, y + h, z, 0, 1, 0, c, 1.14), true);
  }

  // Thin annular inlays sit in the floor, not on a stack of solid cylinders.
  function arc(c, x, y, z, inner, outer, start = 0, span = tau, count = 64) {
    for (let i = 0; i <= count; i++) {
      const a = start + (span * i) / count,
        u = sin(a),
        v = cos(a);
      const j = point(x + u * inner, y, z + v * inner, 0, 1, 0, c, 0.93);
      point(x + u * outer, y, z + v * outer, 0, 1, 0, c, 1.06);
      if (i && inner) quad(j - 2, j - 1, j + 1, j);
      else if (i) indices.push(j - 2, j - 1, j + 1);
    }
  }

  // Full bleed beneath the cutaway, including the far corners of the tilted
  // portrait camera. Leave headroom for the packer's five-tile chunk origin.
  function foundation() {
    const edge = [
      -37, -20, -15, -12, -10, -9, -8, -7, -6, -5, -4, -3, -2, 0, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 15, 20, 37,
    ];
    for (let j = 0; j < edge.length; j++) {
      for (let i = 0; i < edge.length; i++) {
        const u = edge[i],
          v = edge[j];
        const gap = hypot(max(0, abs(u) - 6.4), max(0, abs(v) - 3.9));
        const halo = exp(-gap * 0.32);
        const c = new T.Color(0x171b33).lerp(new T.Color(0x36566a), halo);
        const a = point(cx + u, -0.88, 4 + v, 0, 1, 0, c, 0.94 - 0.51 * exp(-gap * 1.1));
        if (i && j) quad(a - edge.length - 1, a - 1, a, a - edge.length);
      }
    }
    for (const [c, y, w, h, d, r] of [
      [ink, -0.635, 15.38, 0.47, 9.85, 1.47],
      [oak, -0.43, 15.55, 0.31, 10, 1.51],
      [brass, -0.298, 15.59, 0.067, 10.04, 1.53],
      [walnut, -0.195, 15.61, 0.17, 10.07, 1.53],
      [roof, -0.113, 15.52, 0.093, 9.97, 1.51],
      [honey, -0.06, 15.28, 0.071, 9.81, 1.47],
      [walnut, -0.033, 14.26, 0.061, 9.26, 1.04],
    ])
      slab(c, cx, y, 4, w, h, d, r);
    finish("Cutaway • shaded surround and lacquer courses");
  }
  function parquet() {
    const shade = [];
    for (let z = 1; z <= end; z++)
      for (let x = 0; x < map.width; x++) if (map.solid(x, z)) shade.push([x, z]);
    function light(x, z) {
      let dist = min(x + 0.54, map.width - 0.46 - x, z - 1, end + 0.55 - z);
      for (const [u, v] of shade)
        dist = min(dist, hypot(max(0, abs(u - x) - 0.35), max(0, abs(v - z) - 0.34)));
      const ray = x + z * 0.52;
      return (
        0.86 -
        0.55 * exp(-max(0, dist) * 3.2) +
        0.29 * exp(-((ray - 5.4) ** 2) * 1.3) +
        0.17 * exp(-((ray - 6.97) ** 2) * 3.2) +
        0.23 * exp(-((ray - 13) ** 2) * 0.61) +
        0.06 * sin(z * 1.2 + x * 0.82)
      );
    }
    // Sample the shafts of sunlight across staggered lengths of pale timber.
    // Darken the grain at the joints without opening cracks between boards.
    for (let row = 0; row < 16; row++) {
      const z0 = 0.5 + row * 0.5;
      for (let l = -0.5; l < 13.5;) {
        let r = l + 2.19 + random() * 1.62;
        if (r > 12.8) r = 13.5;
        const tone = pick([0xffda91, 0xffdfa1, 0xffe2a5, 0xfcd69a, 0xffdc97]);
        const steps = Math.ceil((r - l) * 2.75);
        for (const [j, t] of [0, 0.021, 0.212, 0.48, 0.5].entries()) {
          for (let i = -1; i <= steps + 1; i++) {
            const x = i < 0 ? l : i > steps ? r : l + 0.018 + ((r - l - 0.036) * i) / steps;
            const z = z0 + t;
            const joint = i < 0 || i > steps || j === 0 || j === 4;
            const k = joint ? 0.67 : j === 1 ? 1.08 : j === 2 ? 0.94 + 0.1 * random() : 1;
            const a = point(x, 0, z, 0, 1, 0, tone, k * light(x, z));
            if (i >= 0 && j) quad(a - steps - 4, a - 1, a, a - steps - 3);
          }
        }
        l = r;
      }
    }
    finish("Maple floor • window light and contact shadows");
  }

  // The broken ring in the original floor centres on the aisle, half a
  // tile west of the nurse. A brass-edged marquetry seal fills that space.
  function filigree(x, z, side) {
    // Pairs of split veneers, book-matched on either side of the seal.
    function petal(u, v, a, len, width, c) {
      const at = (t, s, k) =>
        point(
          x + side * (u + cos(a) * len * t - sin(a) * s * width),
          0.004,
          z + v + sin(a) * len * t + cos(a) * s * width,
          0,
          1,
          0,
          c,
          k,
        );
      const tip = at(1, 0, 1.17),
        stem = at(0, 0, 0.73);
      const middle = at(0.47, 0, 1.19),
        left = at(0.47, -side, 0.87),
        right = at(0.47, side, 0.69);
      indices.push(stem, middle, left, left, middle, tip, stem, right, middle, middle, right, tip);
    }
    const gilding = 0xdb8f48;
    for (const s of [-1, 1]) {
      const a = side * half + s * 0.375;
      arc(gilding, x, 0.002, z, 1.905, 1.943, a - 0.263, 0.526, 16);
      arc(brass, x, 0.002, z, 1.984, 2.009, a - 0.172, 0.344, 12);
    }
    if (view === "skyline") {
      petal(1.867, 0, 0, 0.793, 0.224, enamel);
      for (const s of [-1, 1]) petal(2.187, s * 0.289, s * 0.641, 0.392, 0.103, gilding);
    } else if (view === "pond") {
      for (let i = -2; i <= 2; i++)
        petal(2.004, 0, i * 0.491, 0.735 - abs(i) * 0.105, 0.084, i % 2 ? gilding : 0x60b7a5);
    } else {
      petal(1.884, 0, 0, 0.635, 0.097, gilding);
      for (const s of [-1, 1])
        for (let i = 0; i < 3; i++)
          petal(
            1.988 - 0.063 * i * i,
            s * (0.119 + 0.317 * i),
            s * (0.411 + 0.136 * i),
            0.584 - 0.061 * i,
            0.106,
            i % 2 ? gilding : 0x9bb345,
          );
    }
  }
  function mosaic() {
    const x = cx,
      z = 5.72;
    for (const side of [-1, 1]) filigree(x, z, side);
    arc(oak, x, 0.002, z, 1.65, 1.785);
    arc(brass, x, 0.004, z, 1.69, 1.755);
    arc(cream, x, 0.002, z, 1.39, 1.65);
    arc(oak, x, 0.003, z, 1.315, 1.39);
    arc(0xe85b38, x, 0.004, z, 0, 1.315, half, PI, 36);
    arc(0xffefc8, x, 0.004, z, 0, 1.315, -half, PI, 36);
    arc(0xff9652, x, 0.006, z, 1.19, 1.254, half + 0.13, PI - 0.26, 32);
    arc(0xffcd76, x, 0.006, z, 1.19, 1.254, -half + 0.13, PI - 0.26, 32);
    for (let i = 0; i < 24; i++) {
      local(
        x,
        0.005,
        z,
        () => {
          if (i % 3 === 0) {
            local(0, 0, 1.52, () => bar(enamel, 0, 0, 0, 0.135, 0.004, 0.135), PI / 4);
          } else arc(honey, 0, 0, 0, 1.49, 1.55, -0.058, 0.116, 3);
        },
        (i * tau) / 24,
      );
    }
    bar(oak, x, 0.006, z, 2.688, 0.004, 0.144);
    arc(oak, x, 0.009, z, 0.326, 0.459, 0, tau, 36);
    arc(ivory, x, 0.009, z, 0, 0.326, 0, tau, 36);
    arc(brass, x, 0.011, z, 0.216, 0.254, 0, tau, 32);
    // These six seat graphics include actor starts and walking routes.
    // Inset, piped floor cushions leave every sole on the walking plane.
    for (let v = 0; v <= end; v++)
      for (let u = 0; u < map.width; u++) {
        const id = map.tile(u, v);
        if (id !== 0x226 && id !== 0x234) continue;
        const c = id === 0x226 ? coral : yellow;
        slab(oak, u, -0.014, v, 0.825, 0.033, 0.787, 0.24);
        slab(cream, u, -0.009, v, 0.771, 0.028, 0.741, 0.217);
        slab(c, u, -0.006, v, 0.705, 0.028, 0.677, 0.193);
        for (const k of [-1, 1])
          for (const s of [-1, 1]) {
            arc(id === 0x226 ? wine : honey, u + k * 0.148, 0.01, v + s * 0.131, 0, 0.037, 0, tau, 8);
          }
      }
    finish("Marquetry • sun seal and quilted seats");
  }

  function threshold() {
    slab(wine, exit, -0.009, end + 0.077, 2.06, 0.025, 0.981, 0.147);
    slab(coral, exit, -0.006, end + 0.077, 1.931, 0.026, 0.906, 0.118);
    for (const s of [-1, 1]) {
      for (const k of [0.766, 0.831]) bar(brass, exit + s * k, 0.009, end + 0.07, 0.033, 0.004, 0.844);
      local(exit + s * 0.174, 0.009, end + 0.058, () => bar(ivory, 0, 0, 0, 0.454, 0.004, 0.092), s * 0.55);
    }
    for (let i = 0; i < 3; i++) {
      const z = end + 0.717 + 0.261 * i;
      slab(walnut, exit, -0.48 - i * 0.074, z, 2.39 + i * 0.171, 0.757, 0.469, 0.136);
      slab(i === 0 ? brass : honey, exit, -0.079 - i * 0.074, z, 2.385 + i * 0.171, 0.124, 0.39, 0.111);
      bar(cream, exit, -0.012 - i * 0.074, z + 0.139, 2.166 + i * 0.171, 0.012, 0.042);
    }
  }

  // Folded leaves. A lighter midrib runs from the dark throat up over the
  // shoulder, then bends down to a pointed tip. Low sprays spill over the rim.
  function leaf(x, y, z, a, l, w, lift, curl, color) {
    const u = cos(a),
      v = sin(a);
    const make = (t, side, raise, light) => {
      const slope = (lift + curl * (1 - 2 * t) * 3) / l;
      return point(
        x + u * t * l - v * w * side,
        y + lift * t + curl * 3 * t * (1 - t) + raise,
        z + v * t * l + u * w * side,
        -u * slope - v * side * 0.59,
        1,
        -v * slope + u * side * 0.59,
        color,
        light,
      );
    };
    const stem = make(0, 0, 0, 0.37),
      tip = make(1, 0, 0, 1.26);
    let last;
    for (const t of [0.29, 0.62, 0.84]) {
      const s = t === 0.84 ? 0.59 : t === 0.62 ? 1 : 0.84;
      const lft = make(t, -s, 0, 0.6 + t * 0.49),
        mid = make(t, 0, w * 0.43 * s, 0.87 + t * 0.54);
      const rgt = make(t, s, 0, 0.51 + t * 0.56);
      if (!last) indices.push(stem, mid, lft, stem, rgt, mid);
      else {
        quad(last[0], last[1], mid, lft);
        quad(last[1], last[2], rgt, mid);
      }
      last = [lft, mid, rgt];
    }
    indices.push(last[0], last[1], tip, last[1], last[2], tip);
  }
  function flower(x, y, z, r, color) {
    local(
      x,
      y,
      z,
      () => {
        for (let i = 0; i < 5; i++)
          local(
            0,
            0,
            0,
            () => {
              const edge = [];
              for (let j = 0; j < 6; j++) {
                const u = sin((j * tau) / 6),
                  v = cos((j * tau) / 6);
                edge.push(
                  point(
                    r * u * 0.51,
                    r * (0.31 + 0.14 * v),
                    r * (0.58 + 0.61 * v),
                    u * 0.61,
                    1,
                    v * 0.41,
                    color,
                    0.94 + 0.33 * v,
                  ),
                );
              }
              cap(edge, point(0, r * 0.416, r * 0.58, 0, 1, -0.24, color, 1.12), true);
            },
            (i * tau) / 5,
          );
        oval(brass, 0, 0.36 * r, 0, 0.412 * r, 0.352 * r, 0.412 * r, 6);
      },
      0.9 * random() - 0.45,
      0.45 + 0.51 * random(),
    );
  }
  function shrub(x, y, z, r, high = 0.63, flowers = 3) {
    const phase = random() * tau;
    const greens = [0x237351, 0x388544, 0x5aae37, 0x86bf38, 0xa6da45];
    for (let i = 0; i < 18; i++) {
      const t = i / 18,
        a = phase + i * 2.4;
      const len = r * (1.08 - t * 0.73) * (0.8 + random() * 0.34);
      leaf(
        x,
        y,
        z,
        a,
        len,
        (0.12 + random() * 0.12) * r,
        (t * 1.37 - 0.42 + 0.19 * random()) * high,
        r * (0.48 + random() * 0.3),
        greens[Math.floor(2.44 * t + random() * 2.54)],
      );
    }
    for (let i = 0; i < flowers; i++) {
      const a = i * 2.4 + phase,
        t = 0.24 + 0.385 * random();
      flower(
        x + r * t * cos(a),
        y + high * (1.07 - 0.81 * t),
        z + r * t * sin(a),
        r * (0.151 + 0.112 * random()),
        i % 3 ? bloom : ivory,
      );
    }
  }
  function pot(x, y, z, s) {
    drum(ink, x, y + 0.056 * s, z, 0.303 * s, 0.112 * s, 0.26 * s);
    drum(enamel, x, y + 0.262 * s, z, 0.424 * s, 0.388 * s, 0.277 * s);
    drum(brass, x, y + 0.412 * s, z, 0.435 * s, 0.038 * s);
    drum(cream, x, y + 0.486 * s, z, 0.451 * s, 0.098 * s);
    drum(walnut, x, y + 0.54 * s, z, 0.374 * s, 0.023 * s);
    shrub(x, y + s * 0.55, z, s * 0.59, s * 0.621, 5);
  }
  function lamp(x, y, z, r) {
    drum(walnut, x, y + r * 0.205, z, r, r * 0.411, r * 1.04, 12);
    drum(brass, x, y + r * 0.462, z, r * 0.91, r * 0.175, r, 12);
    oval(0xffe980, x, y + r * 0.88, z, r * 0.858, r * 0.772, r * 0.858, 12);
    oval(ivory, x, y + r * 1.229, z, r * 0.599, r * 0.451, r * 0.599);
  }
  function border(s) {
    const x = cx + s * 7.273;
    // Cut the west wall out at the escalator. All caps near the player
    // are below the waist and stay clear of the outermost tile centres.
    for (const [from, to] of s < 0
      ? [
          [0.46, 5.27],
          [6.73, 8.23],
        ]
      : [[0.46, 8.23]]) {
      const z = (from + to) / 2,
        len = to - from;
      slab(oak, x, 0.137, z, 0.61, 0.411, len, 0.164);
      slab(cream, x, 0.29, z, 0.634, 0.143, len, 0.179);
      slab(roof, x, 0.408, z, 0.661, 0.136, len + 0.045, 0.19);
      slab(brass, x - s * 0.198, 0.475, z, 0.045, 0.016, len - 0.26, 0.02);
      for (let v = from + 0.245; v < to - 0.14; v += 1.352) {
        slab(walnut, x, 0.269, v, 0.715, 0.597, 0.204, 0.07);
        slab(honey, x, 0.579, v, 0.736, 0.079, 0.228, 0.073);
      }
      for (let v = from + 0.61; v < to - 0.255; v += 0.653) {
        shrub(x + 0.224 * s, 0.452, v, 0.41, 0.27 + random() * 0.13, random() < 0.5 ? 2 : 0);
      }
    }
    // Stair-stepped shoulders at the two back corners.
    for (let i = 0; i < 3; i++) {
      const h = [2.87, 1.93, 1.14][i],
        z = 1.115 + 0.58 * i;
      slab(cream, x, h / 2, z, 0.593, h, 0.703, 0.15);
      slab(roof, x, h, z, 0.737, 0.162, 0.733, 0.16);
      shrub(x, h + 0.06, z, 0.371, 0.37, 2);
    }
    const mid = cx + 4.035 * s;
    slab(oak, mid, 0.079, 8.699, 5.726, 0.241, 0.416, 0.16);
    slab(brass, mid, 0.188, 8.699, 5.774, 0.048, 0.438, 0.162);
    slab(roof, mid, 0.247, 8.699, 5.809, 0.104, 0.469, 0.17);
    bar(honey, mid, 0.301, 8.68, 5.518, 0.014, 0.046);
    for (const v of [1.283, 3.992, 6.621]) {
      const post = cx + v * s;
      slab(walnut, post, 0.127, 8.684, 0.443, 0.339, 0.501, 0.104);
      slab(brass, post, 0.312, 8.684, 0.456, 0.079, 0.515, 0.11);
      if (v === 3.992) {
        local(
          post,
          0.353,
          8.684,
          () => {
            slab(enamel, 0, 0, 0, 0.299, 0.036, 0.299, 0.063);
            bar(cream, 0, 0.022, 0, 0.134, 0.014, 0.134);
          },
          PI / 4,
        );
      } else lamp(post, 0.352, 8.684, 0.172);
    }
    pot(cx + 6.558 * s, 0, 8.042, 0.883);
    finish(s === 1 ? "East • flower rail" : "West • flower rail");
  }

  // The escalator goes up to the west. Only the tile beyond its landing
  // is blocked. The two rows either side of the moving belt stay traversable.
  function escalator() {
    local(stairs.x, 0, stairs.z, () => {
      slab(ink, -1.726, -0.382, 0, 1.818, 0.761, 1.397, 0.224);
      slab(oak, -1.726, -0.197, 0, 1.875, 0.243, 1.413, 0.223);
      slab(brass, -1.726, -0.087, 0, 1.889, 0.054, 1.427, 0.225);
      slab(ink, -0.99, -0.027, 0, 2.914, 0.062, 1, 0.126);
      for (let i = 0; i < 12; i++) {
        const h = 0.01 + max(0, i - 4) * 0.177,
          x = 0.315 - 0.222 * i;
        if (i > 4) bar(ink, x, h / 2 - 0.027, 0, 0.222, h + 0.04, 0.97);
        for (let j = -1; j <= 1; j++)
          bar(j === 1 ? steel : 0x54697b, x + 0.064 * j, h - 0.01, 0, 0.05, 0.02, 0.91);
        bar(i === 4 || i === 11 ? brass : pearl, x + 0.099, h - 0.015, 0, 0.028, 0.031, 0.93);
      }
      for (const s of [-1, 1]) {
        const z = s * 0.465;
        // Swept enamel side panels, continuous curved handgrips and gold lip.
        const profile = [
          [-2.41, 1.81],
          [-2.29, 1.91],
          [-2.084, 1.9],
          [-1.94, 1.84],
          [-0.733, 0.864],
          [-0.63, 0.785],
          [-0.568, 0.683],
          [-0.548, 0.524],
          [-0.529, 0.152],
        ];
        for (const [dz, height, c] of [
          [0, 0.02, jade],
          [0.018, 0.145, mint],
          [0.025, 0.286, enamel],
        ]) {
          for (const side of [-1, 1]) {
            for (let i = 0; i < profile.length; i++) {
              const [u, h] = profile[i],
                t = z + side * (0.069 + dz);
              const j = point(u, -0.011, t, 0, 0, side, c, 0.47);
              point(u, max(0.044, h - height), t, 0, 0, side, c, 1.07);
              if (i && side > 0) quad(j - 2, j, j + 1, j - 1);
              if (i && side < 0) quad(j - 2, j - 1, j + 1, j);
            }
          }
        }
        for (let i = 1; i < profile.length; i++) {
          const [x, y] = profile[i - 1],
            [u, v] = profile[i];
          stroke(brass, x, y - 0.071, z, u - x, v - y, 0.066, 0.186);
          stroke(wine, x, y, z, u - x, v - y, 0.106, 0.207);
          stroke(red, x, y + 0.034, z, u - x, v - y, 0.065, 0.181);
        }
        oval(red, -0.529, 0.152, z, 0.066, 0.066, 0.098);
      }
      for (const s of [-1, 1])
        local(-0.091, 0.014, s * 0.153, () => bar(yellow, 0, 0, 0, 0.08, 0.004, 0.39), s * 0.61);
      // Landing newel and the upstairs marker.
      slab(jade, -2.375, 0.838, 0, 0.311, 1.81, 1.26, 0.107);
      slab(cream, -2.38, 1.731, 0, 0.365, 0.144, 1.318, 0.117);
      face(ink, -2.253, 2.019, 0, 0.934, 0.611, 0.176, 0.133);
      face(enamel, -2.253, 2.019, 0.094, 0.85, 0.522, 0.044, 0.105);
      for (const [x, y, u, v] of [
        [-0.307, 0.147, 0.232, 0],
        [-0.075, 0.147, 0, -0.144],
        [-0.075, 0.003, -0.232, 0],
        [-0.307, 0.003, 0, -0.15],
        [-0.307, -0.147, 0.232, 0],
        [0.074, -0.147, 0, 0.294],
        [0.074, 0.147, 0.239, 0],
        [0.074, 0, 0.176, 0],
      ])
        stroke(ivory, -2.253 + x, 2.019 + y, 0.13, u, v, 0.052);
    });
    finish("Upstairs • comb plate, steps and handrails");
  }

  function shell() {
    slab(oak, cx, 1.598, 0.078, 14.978, 3.314, 1.07, 0.46);
    slab(0xffc774, cx, 1.958, 0.316, 14.833, 2.668, 0.698, 0.31);
    for (const [z, y, h, d, c] of [
      [0.625, 0.147, 0.281, 0.255, walnut],
      [0.657, 0.676, 0.129, 0.164, honey],
      [0.651, 0.816, 0.129, 0.189, cream],
      [0.678, 3.109, 0.213, 0.243, walnut],
    ])
      bar(c, cx, y, z, 14.476, h, d);
    for (const [y, w, h, d, c] of [
      [3.232, 15.051, 0.186, 1.375, cream],
      [3.367, 15.238, 0.171, 1.518, roof],
      [3.484, 15.259, 0.081, 1.503, coral],
      [3.54, 15.02, 0.083, 1.289, roof],
    ])
      slab(c, cx, y, 0.118, w, h, d, 0.58);
    for (const x of [-0.461, 3.542, 9.482, 13.461]) {
      slab(oak, x, 1.576, 0.76, 0.322, 3.2, 0.455, 0.127);
      bar(honey, x, 1.817, 0.991, 0.151, 2.556, 0.037);
      for (const y of [0.314, 2.889, 3.126]) {
        slab(walnut, x, y, 0.784, 0.431, 0.169, 0.519, 0.104);
        slab(brass, x, y + 0.053, 0.784, 0.459, 0.052, 0.535, 0.105);
      }
    }
    for (const x of [-0.435, 13.435]) {
      pot(x, 3.547, 0.302, 0.817);
      for (let i = 0; i < 7; i++) {
        const u = x + (x < 0 ? 1 : -1) * (0.04 + i * 0.32);
        shrub(u, 3.553, 0.581, 0.469, 0.32 + random() * 0.24, i % 2 === 0 ? 2 : 0);
        if (i < 3)
          for (let j = 0; j < 6 - i * 2; j++)
            leaf(
              u,
              3.676 - 0.119 * j,
              0.909,
              0.98 + (j % 2) * 1.29,
              0.223,
              0.105,
              -0.231,
              0.109,
              pick([0x68af3e, 0x8cc839, 0x36824a]),
            );
      }
    }
    finish("Cedar cornice • hanging gardens");
  }

  // Miniature views built in relief behind the glazing. No external art.
  function window() {
    face(walnut, 1.521, 2.038, 0.7, 3.777, 2.076, 0.16, 0.272);
    face(cream, 1.521, 2.038, 0.79, 3.678, 1.983, 0.082, 0.237);
    face(town.sky, 1.521, 2.038, 0.831, 3.516, 1.85, 0.061, 0.189);
    dial(0xfff3ae, view === "skyline" ? 2.44 : 0.777, 2.497, 0.871, 0.257, 0.022);
    for (const [x, y, w] of [
      [0.43, 2.291, 0.496],
      [2.28, 2.653, 0.553],
      [2.76, 2.356, 0.36],
    ]) {
      oval(ivory, x, y, 0.889, w, 0.062, 0.024);
      oval(ivory, x - w * 0.241, y + 0.039, 0.893, w * 0.464, w * 0.213, 0.026);
    }
    for (let i = 0; i < 5; i++)
      oval(town.hills, 0.204 + 0.65 * i, 1.706, 0.921, 0.504, 0.422 + 0.191 * sin(1.96 * i), 0.041, 12);
    if (view === "skyline") {
      for (let i = 0; i < 9; i++) {
        const x = 0.006 + i * 0.375,
          h = [0.42, 0.57, 0.38, 0.846, 1.076, 0.738, 0.442, 0.563, 0.773][i];
        bar(i % 2 ? 0xbb5a42 : 0xa2443f, x, 1.452 + h / 2, 0.983, 0.358, h, 0.034);
        bar(walnut, x, 1.452 + h, 1.004, 0.388, 0.051, 0.037);
        for (let j = 0; j < h - 0.12; j += 0.173)
          for (const k of [-0.087, 0.087]) bar(cream, x + k, 1.558 + j, 1.009, 0.073, 0.079, 0.028);
      }
    } else {
      for (let i = 0; i < 16; i++) {
        const h = 0.246 + 0.323 * random() + 0.282 * cos(i * 0.497);
        oval(pick([0x468955, 0x8fbc41, 0x679e47]), 0.01 + i * 0.201, 1.703, 0.986, 0.211, h, 0.051);
      }
      if (view === "pond") {
        bar(0x54ccc6, 1.519, 1.635, 1.037, 3.446, 0.485, 0.036);
        for (let i = 0; i < 12; i++)
          bar(
            ice,
            0.131 + random() * 2.81,
            1.52 + random() * 0.326,
            1.063,
            0.088 + 0.241 * random(),
            0.022,
            0.013,
          );
      } else {
        for (let i = 0; i < 15; i++)
          dial(i % 2 ? coral : red, random() * 3.013, 1.697 + 0.362 * random(), 1.039, 0.059, 0.021, 8);
      }
    }
    for (const x of [-0.191, 0.977, 2.089, 3.236]) {
      bar(oak, x, 2.039, 1.085, 0.092, 1.942, 0.087);
      bar(cream, x, 2.045, 1.131, 0.053, 1.927, 0.032);
    }
    bar(cream, 1.515, 2.679, 1.122, 3.496, 0.058, 0.041);
    // Return the sill onto the bookcase, leaving the tall plant a clear bay.
    slab(honey, 2.418, 1.362, 1.142, 2.194, 0.104, 0.606, 0.079);
    finish("Window • " + view);
  }

  function library() {
    pot(0.432, 0, 0.962, 1.099);
    for (let i = 0; i < 10; i++)
      leaf(
        0.432,
        0.586,
        1.193,
        (i * PI) / 9,
        0.378 + 0.139 * abs(cos((i * PI) / 9)),
        0.117,
        0.779 + sin((i * PI) / 9) * 0.532 + random() * 0.212,
        0.422,
        pick([0x469948, 0x75ba40, 0x9ece38]),
      );
    slab(walnut, 2.431, 0.653, 0.933, 2.051, 1.306, 0.646, 0.112);
    for (const y of [0.123, 0.686, 1.261]) {
      slab(oak, 2.431, y, 1.035, 2.121, 0.114, 0.832, 0.082);
      bar(honey, 2.431, y + 0.022, 1.45, 2.008, 0.043, 0.041);
    }
    for (const x of [1.479, 3.384]) {
      bar(oak, x, 0.699, 1.222, 0.136, 1.088, 0.402);
      bar(honey, x, 0.699, 1.398, 0.122, 1.071, 0.105);
    }
    for (const y of [0.187, 0.75]) {
      for (let x = 1.556; x < 3.22;) {
        const w = min(3.3 - x, 0.083 + 0.092 * random()),
          h = 0.324 + 0.122 * random();
        const c = pick([enamel, red, honey, mint, 0x687aaa, cream, 0xa74b56]);
        const z = 1.425 - 0.056 * random();
        bar(c, x + w / 2, y + h / 2, z - 0.126, w, h, 0.252);
        for (const t of [0.173, 0.801]) bar(cream, x + w / 2, y + h * t, z, w * 0.754, 0.021, 0.017);
        x += w + 0.011;
      }
    }
    // Globe and folded guides on the reference shelf.
    drum(walnut, 2.894, 1.467, 1.174, 0.155, 0.114, 0.181);
    oval(0x3ab5c6, 2.894, 1.733, 1.174, 0.236, 0.236, 0.236, 14);
    for (const [x, y, w, h] of [
      [-0.115, 0.092, 0.104, 0.073],
      [0.113, -0.02, 0.096, 0.067],
      [0.07, 0.103, 0.072, 0.09],
    ])
      oval(lining, 2.894 + x, 1.733 + y, 1.345, w, h, 0.055);
    for (let i = 0; i < 3; i++)
      local(
        1.697 + 0.041 * i,
        1.455 + i * 0.083,
        1.226,
        () => closedBook([wine, enamel, coral][i]),
        -0.16 + i * 0.184,
      );
    finish("Bookshelf • travel guides");
  }

  function atlas() {
    // The two adjacent map interactions are directly below this frame.
    face(walnut, 11.686, 1.921, 0.763, 2.896, 2.082, 0.216, 0.145);
    face(honey, 11.686, 1.921, 0.884, 2.772, 1.977, 0.084, 0.11);
    face(ivory, 11.686, 1.921, 0.939, 2.641, 1.826, 0.056, 0.079);
    face(0x4eb5c3, 11.686, 1.961, 0.976, 2.421, 1.468, 0.041, 0.062);
    const islands = [
      [11.281, 1.919, 0.64, 0.44],
      [11.559, 2.207, 0.472, 0.347],
      [11.909, 2.048, 0.426, 0.241],
      [10.889, 1.624, 0.187, 0.156],
      [12.422, 1.64, 0.184, 0.169],
    ];
    for (const [x, y, w, h] of islands) {
      oval(cream, x, y, 1.004, w, h, 0.021, 16);
      oval(0x8dbd41, x, y + 0.013, 1.028, w * 0.894, h * 0.864, 0.026, 14);
    }
    for (const [x, y, u, v] of [
      [11.35, 1.545, 0, 0.222],
      [11.35, 1.767, -0.498, 0],
      [10.852, 1.767, 0, 0.474],
      [10.852, 2.241, 0.754, 0],
      [11.606, 1.911, 0, 0.33],
      [11.606, 1.911, 0.582, 0],
      [12.188, 1.911, 0.233, -0.266],
    ])
      stroke(ivory, x, y, 1.071, u, v, 0.043, 0.019);
    for (const [i, [x, y]] of [
      [11.35, 1.767],
      [10.852, 1.767],
      [10.852, 2.241],
      [11.606, 2.241],
      [11.606, 1.911],
      [12.188, 1.911],
      [12.421, 1.645],
    ].entries()) {
      const here = i === ["orchard", "pond", "skyline"].indexOf(view);
      dial(here ? cream : jade, x, y, 1.094, here ? 0.115 : 0.063, 0.026, 12);
      oval(here ? red : yellow, x, y, 1.12, here ? 0.077 : 0.037, here ? 0.077 : 0.037, 0.04);
    }
    dial(cream, 12.611, 2.418, 1.007, 0.144, 0.023);
    stroke(wine, 12.543, 2.311, 1.034, 0.136, 0.214, 0.048);
    slab(oak, 11.7, 0.756, 0.908, 2.85, 0.137, 0.528, 0.106);
    for (const x of [11.19, 12.268]) {
      slab(enamel, x, 0.762, 1.131, 0.681, 0.267, 0.331);
      for (let i = 0; i < 5; i++)
        local(
          x - 0.225 + i * 0.111,
          0.968,
          1.099,
          () => bar(i % 2 ? cream : ivory, 0, 0, 0, 0.105, 0.277, 0.06),
          0,
          -0.24,
          -0.12,
        );
    }
    pot(13.193, 0, 1.121, 0.773);
    finish("Wall atlas • route pins and leaflets");
  }

  // Crown on the back wall, pitched forward to read from the field camera.
  // The pulse runs into the central disc above the nurse's head.
  function crown() {
    face(wine, 6.503, 2.525, 0.771, 6.151, 1.822, 0.389, 0.371);
    face(roof, 6.503, 2.56, 0.979, 5.994, 1.621, 0.187, 0.309);
    for (const x of [3.893, 9.067]) {
      slab(cream, x, 1.507, 0.956, 0.59, 2.837, 0.652, 0.23);
      slab(roof, x, 1.743, 1.231, 0.256, 2.317, 0.184, 0.09);
      lamp(x, 2.859, 1.022, 0.347);
    }
    for (const [y, w, d, c] of [
      [3.261, 6.101, 1.266, wine],
      [3.409, 6.316, 1.399, cream],
      [3.553, 6.354, 1.467, coral],
      [3.701, 6.305, 1.386, roof],
    ])
      slab(c, 6.5, y, 0.512, w, 0.182, d, 0.563);
    face(wine, 6.511, 2.614, 1.078, 4.878, 0.998, 0.109, 0.358);
    face(jade, 6.511, 2.614, 1.162, 4.696, 0.816, 0.112, 0.329);
    const line = [
      [4.416, 0],
      [4.744, 0],
      [4.82, 0.082],
      [4.971, -0.172],
      [5.137, 0.286],
      [5.269, -0.226],
      [5.4, 0.081],
      [5.489, 0],
      [7.794, 0],
      [7.968, 0.204],
      [8.147, -0.141],
      [8.288, 0.053],
      [8.346, 0],
      [8.638, 0],
    ];
    for (let i = 1; i < line.length; i++) {
      const [x, y] = line[i - 1],
        [u, v] = line[i];
      stroke(ice, x, 2.614 + y, 1.239, u - x, v - y, 0.059);
    }
    for (const x of [4.411, 8.661]) dial(yellow, x, 2.614, 1.248, 0.071);
    // Brass pinstripes follow the curve of the cornice, behind the crest.
    for (const s of [-1, 1]) {
      const x = 6.5 + s * 2.589;
      arc(honey, x, 3.796, 0.642, 0.372, 0.42, s > 0 ? 0 : -half, half, 16);
      bar(honey, x - s * 0.899, 3.793, 1.038, 1.798, 0.006, 0.048);
      bar(honey, x + s * 0.396, 3.793, 0.441, 0.048, 0.006, 0.402);
      slab(wine, x - s * 0.293, 3.794, 0.518, 0.929, 0.056, 0.498, 0.184);
      for (let i = -2; i <= 2; i++)
        slab(roof, x - s * 0.293 + i * 0.154, 3.842, 0.518, 0.105, 0.076, 0.398, 0.05);
    }
    local(
      6.963,
      3.081,
      1.357,
      () => {
        dial(wine, 0, 0, 0, 1.015, 0.398, 48);
        dial(brass, 0, 0, 0.196, 0.935, 0.106, 48);
        dial(cream, 0, 0, 0.246, 0.863, 0.074, 48);
        dial(ink, 0, 0, 0.293, 0.747, 0.089, 48);
        local(
          0,
          0,
          0.351,
          () => {
            arc(red, 0, 0, 0, 0, 0.675, half, PI, 28);
            arc(ivory, 0, 0, 0, 0, 0.675, -half, PI, 28);
            arc(coral, 0, 0.005, 0, 0.551, 0.612, PI + 0.222, 0.877, 12);
          },
          0,
          half,
        );
        bar(ink, 0, 0, 0.367, 1.376, 0.121, 0.031);
        dial(ink, 0, 0, 0.409, 0.276, 0.116);
        dial(ivory, 0, 0, 0.468, 0.18, 0.097);
        dial(cream, 0, 0, 0.526, 0.114);
      },
      0,
      -0.302,
    );
    finish("Pulse display • illuminated crest");
  }

  // One continuous turned profile per fitting. The rows carry the changes
  // of finish, so no nested shells or separate highlight geometry are needed.
  function turned(x, z, count, profile) {
    let last;
    for (const [y, r, c, ny, flute = 0] of profile) {
      if (!r) {
        cap(last, point(x, y, z, 0, 1, 0, c), true);
        break;
      }
      const row = [];
      for (let i = 0; i < count; i++) {
        const a = (tau * i) / count,
          u = sin(a),
          v = cos(a);
        const fold = i % 2 ? flute : 0;
        const sheen = 0.96 + 0.16 * cos(a + 0.72) + 0.19 * cos(3 * a + 1.5);
        row.push(
          point(x + u * (r - fold), y, z + v * (r - fold), u, ny, v, c, flute ? 1.32 - fold * 14 : sheen),
        );
      }
      if (last) join(last, row);
      last = row;
    }
  }

  function beacon(x, z) {
    // Keep the foot within the spun collars fitted in Lilycove.
    turned(x, z, 24, [
      [0.974, 0.352, walnut, 0],
      [1.028, 0.345, wine, 0.2],
      [1.062, 0.321, roof, 0.7],
      [1.078, 0.302, brass, 0.8],
      [1.097, 0.282, cream, 1],
      [1.11, 0.242, oak, 0.4],
      [1.158, 0.223, enamel, 0],
      [1.181, 0.249, brass, -0.6],
      [1.199, 0.258, 0xff9a44, 0],
      [1.252, 0.293, 0xffce66, -0.6, 0.015],
      [1.374, 0.304, 0xfff6c6, 0, 0.018],
      [1.463, 0.273, ivory, 0.5, 0.015],
      [1.531, 0.19, 0xffcb76, 1, 0.009],
      [1.542, 0.163, oak, 0.7],
      [1.563, 0.166, brass, 0.2],
      [1.577, 0.121, cream, 2],
      [1.58, 0.095, wine, 1],
      [1.609, 0.078, red, 0.6],
      [1.623, 0, 0xffb07e],
    ]);
  }

  // A single maple insert inside the rolled porcelain lip. Bend the grain
  // around two broad swirls, keeping the exchange surface level at .985.
  function worktop() {
    const steps = 32,
      across = steps + 2;
    for (let j = 0; j <= 16; j++) {
      const t = (j - 8) / 8;
      const edge = max(0, abs(t) * 0.423 - 0.162);
      const width = 2.675 + Math.sqrt(0.261 ** 2 - edge ** 2);
      for (let i = 0; i <= across; i++) {
        const u = !i ? -width : i === across ? width : ((2 * (i - 1)) / steps - 1) * (width - 0.045);
        const lip = !i || i === across || abs(t) === 1;
        const grain = sin(19 * t + 2 * sin(2.3 * u + t) + 0.54 * cos(4 * u));
        const light = 0.97 + 0.08 * cos(u * 3 + 0.8) + 0.064 * grain + 0.04 * sin(7 * t - u);
        const a = point(
          cx + u,
          lip ? 0.971 : 0.985,
          3 + t * 0.423,
          0,
          1,
          0,
          lip ? oak : 0xffcc87,
          lip ? 0.74 : light,
        );
        if (j && i) quad(a - across - 2, a - 1, a, a - across - 1);
      }
    }
  }

  // Folded terry with a rolled fore-edge and a pair of woven selvage bands.
  function linens() {
    for (const side of [-1, 1]) {
      local(
        8.043 + side * 0.028,
        1.091 + side * 0.053,
        3.021,
        () => {
          let last;
          for (const [x, c] of [
            [-0.349, cream],
            [-0.315, ivory],
            [-0.26, ivory],
            [-0.249, lining],
            [-0.213, lining],
            [-0.202, ivory],
            [-0.179, ivory],
            [-0.168, enamel],
            [-0.15, enamel],
            [-0.14, ivory],
            [0.304, ivory],
            [0.349, cream],
          ]) {
            const end = abs(x) === 0.349;
            const row = [];
            for (let i = 0; i < 12; i++) {
              const a = (tau * (i + 0.5)) / 12,
                v = -sin(a),
                t = cos(a);
              row.push(
                point(
                  x,
                  v * (end ? 0.042 : 0.061),
                  t * (end ? 0.056 : 0.071) + (t > 0 ? 0.179 : -0.179),
                  end ? Math.sign(x) : 0,
                  v,
                  t,
                  c,
                  0.9 + 0.19 * v,
                ),
              );
            }
            if (last) join(last, row);
            else cap(row, point(x, 0, 0, -1, 0, 0, cream), false);
            last = row;
          }
          cap(last, point(0.349, 0, 0, 1, 0, 0, cream), true);
        },
        side * 0.091,
      );
    }
  }

  function desk() {
    // Both wings terminate within the counter. Keep the approach from
    // (7,4) clear and the gap at (7,2) open for the actual nurse actor.
    for (const x of [4, 9]) {
      slab(wine, x, 0.409, 1.928, 0.866, 0.843, 2.54, 0.201);
      slab(roof, x, 0.586, 1.911, 0.929, 0.531, 2.52, 0.171);
      slab(brass, x, 0.836, 1.872, 0.96, 0.087, 2.43, 0.209);
      slab(cream, x, 0.923, 1.872, 0.976, 0.121, 2.441, 0.222);
    }
    for (const [y, w, h, d, c] of [
      [0.091, 5.703, 0.203, 0.709, ink],
      [0.184, 5.851, 0.082, 0.773, brass],
      [0.448, 5.91, 0.471, 0.799, 0xb94a39],
      [0.701, 5.939, 0.128, 0.85, wine],
      [0.778, 5.977, 0.088, 0.912, honey],
      [0.892, 6.031, 0.17, 0.997, ivory],
    ])
      slab(c, cx, y, 3, w, h, d, 0.338);
    for (let i = 0; i < 4; i++) {
      const x = 4.55 + 1.297 * i;
      face(wine, x, 0.456, 3.399, 1.145, 0.345, 0.056, 0.151);
      face(roof, x, 0.456, 3.434, 1.027, 0.246, 0.037, 0.12);
      face(cream, x, 0.475, 3.461, 0.446, 0.081, 0.026, 0.04);
    }
    worktop();
    if (view !== "springs") linens(); // The spa supplies its own treatment tray.
    for (const x of [4, 9]) beacon(x, 3);
    slab(enamel, 7, 0.995, 3.037, 0.985, 0.036, 0.604, 0.114);
    slab(lining, 7, 1.017, 3.037, 0.881, 0.024, 0.509, 0.093);
    slab(ivory, 7, 1.031, 3.037, 0.764, 0.017, 0.419, 0.088);
    for (const s of [-1, 1]) leaf(7, 1.038, 3.147, s < 0 ? -2.55 : -0.76, 0.229, 0.07, 0.009, 0.008, enamel);
    for (let i = -1; i <= 1; i++)
      leaf(7, 1.039, 3.067, -half + i * 0.66, i ? 0.159 : 0.206, 0.048, 0.009, 0.008, i ? coral : roof);
    local(
      5.259,
      0.984,
      3.009,
      () => {
        slab(oak, 0, 0.016, 0, 0.465, 0.042, 0.598, 0.041);
        bar(ivory, 0, 0.046, 0.016, 0.394, 0.024, 0.514);
        bar(steel, 0, 0.066, -0.222, 0.219, 0.047, 0.089);
        for (let i = 0; i < 4; i++) {
          bar(enamel, -0.115, 0.061, -0.106 + i * 0.085, 0.046, 0.007, 0.039);
          bar(steel, 0.045, 0.061, -0.106 + i * 0.085, 0.191, 0.007, 0.021);
        }
        bar(brass, 0.323, 0.023, 0.046, 0.052, 0.046, 0.431);
        bar(wine, 0.323, 0.023, -0.184, 0.05, 0.05, 0.042);
      },
      -0.207,
    );
    // Service bell on a felt base.
    turned(6.21, 3.055, 16, [
      [0.981, 0.17, wine, 0],
      [1.017, 0.175, roof, 0],
      [1.032, 0.162, walnut, 1],
      [1.043, 0.139, ink, 0],
      [1.061, 0.153, honey, -0.4],
      [1.077, 0.151, brass, 0.4],
      [1.091, 0.128, oak, 0.4],
      [1.143, 0.11, brass, 0.6],
      [1.175, 0.076, cream, 1],
      [1.181, 0.027, honey, 2],
      [1.212, 0.024, walnut, 0],
      [1.218, 0.051, oak, -1],
      [1.237, 0.052, brass, 0],
      [1.245, 0, cream],
    ]);
    for (const x of [4, 9]) pot(x, 0.99, 1.741, 0.586);
    finish("Reception • ruby beacons and bell");
  }

  function healer() {
    const x = 5.466;
    slab(jade, x, 0.698, 1.775, 1.932, 1.396, 1.357, 0.259);
    slab(steel, x, 1.382, 1.779, 1.95, 0.159, 1.389, 0.261);
    slab(pearl, x, 1.478, 1.779, 1.942, 0.163, 1.368, 0.247);
    slab(ink, x, 1.565, 1.829, 1.653, 0.091, 1.086, 0.239);
    // Empty illuminated sockets, two rows of three. No implied party size.
    for (const u of [-0.496, 0, 0.496])
      for (const v of [-0.231, 0.231]) {
        const a = x + u,
          z = 1.837 + v;
        drum(enamel, a, 1.629, z, 0.215, 0.061);
        drum(mint, a, 1.664, z, 0.187, 0.043);
        drum(jade, a, 1.691, z, 0.139, 0.031);
        drum(ice, a, 1.709, z, 0.088, 0.016);
      }
    for (const s of [-1, 1]) {
      const a = x + s * 0.859;
      slab(pearl, a, 1.62, 1.308, 0.283, 1.041, 0.481, 0.111);
      face(honey, a, 1.848, 1.55, 0.149, 0.385, 0.064, 0.074);
      for (let i = 0; i < 3; i++) bar(cream, a, 1.737 + i * 0.108, 1.591, 0.12, 0.047, 0.019);
    }
    slab(steel, x, 2.043, 1.271, 1.768, 0.179, 0.36, 0.146);
    slab(pearl, x, 2.159, 1.275, 2.021, 0.174, 0.462, 0.176);
    for (let i = 0; i < 3; i++) {
      face(red, x + (i - 1) * 0.431, 2.127, 1.509, 0.36, 0.14, 0.048);
      bar(0xffcc78, x + (i - 1) * 0.431, 2.143, 1.539, 0.277, 0.052, 0.029);
    }
    for (let i = 0; i < 6; i++) face(i < 3 ? ice : brass, 4.88 + 0.234 * i, 1.27, 2.463, 0.162, 0.068, 0.046);
    finish("Restoration bay • six ports");
  }

  function terminal(x, z, nurse) {
    const y = nurse ? 1.027 : 0.764;
    local(
      x,
      0,
      z,
      () => {
        slab(jade, 0, y * 0.48, 0, 0.832, y, 0.697, 0.129);
        slab(steel, 0, y - 0.164, 0, 0.861, 0.262, 0.753, 0.141);
        for (let i = 0; i < 3; i++) bar(ink, -0.135, y - 0.222 + 0.053 * i, 0.38, 0.366, 0.027, 0.028);
        dial(mint, 0.242, y - 0.17, 0.386, 0.051, 0.026, 12);
        slab(pearl, 0, y, 0.032, 0.962, 0.151, 0.903, 0.146);
        slab(ink, 0, y + 0.082, 0.276, 0.772, 0.045, 0.311, 0.072);
        for (let j = 0; j < 3; j++)
          for (let i = 0; i < 8; i++)
            bar(i === 7 ? coral : pearl, (i - 3.5) * 0.089, y + 0.115, 0.196 + j * 0.079, 0.076, 0.042, 0.06);
        local(
          0,
          y + 0.536,
          -0.121,
          () => {
            face(pearl, 0, 0, 0, 0.983, 0.811, 0.473, 0.143);
            face(steel, 0, 0.026, 0.222, 0.882, 0.663, 0.079, 0.112);
            face(ink, 0, 0.026, 0.263, 0.801, 0.594, 0.069, 0.081);
            face(0x197595, 0, 0.026, 0.298, 0.731, 0.519, 0.031, 0.062);
            if (nurse) {
              for (const s of [-1, 1]) {
                dial(coral, s * 0.097, 0.094, 0.323, 0.126, 0.024, 16);
                stroke(coral, s * 0.141, 0.066, 0.329, -s * 0.141, -0.163, 0.179);
              }
              bar(ice, 0, 0.06, 0.36, 0.431, 0.035, 0.009);
            } else {
              bar(mint, 0, 0.225, 0.319, 0.643, 0.054, 0.019);
              for (let i = 0; i < 6; i++) {
                const u = ((i % 3) - 1) * 0.194,
                  v = i < 3 ? 0.084 : -0.101;
                face(i === 0 ? yellow : ice, u, v, 0.329, 0.145, 0.131, 0.019, 0.032);
                bar(i === 0 ? coral : enamel, u, v, 0.342, 0.091, 0.049, 0.014);
              }
            }
            for (let i = 0; i < 3; i++)
              dial(i ? enamel : red, 0.176 + i * 0.071, -0.338, 0.241, 0.023, 0.017, 8);
          },
          0,
          -0.237,
        );
      },
      nurse ? -0.534 : 0,
    );
  }

  function closedBook(c) {
    bar(cream, 0, 0, 0, 0.459, 0.067, 0.294);
    for (const y of [-0.034, 0.034]) bar(c, 0, y, 0, 0.483, 0.014, 0.327);
    bar(c, -0.227, 0, 0, 0.036, 0.091, 0.327);
    bar(brass, 0.031, 0.043, -0.036, 0.219, 0.006, 0.06);
  }
  function journal() {
    local(
      11.328,
      0.797,
      6.762,
      () => {
        for (const s of [-1, 1]) {
          bar(walnut, s * 0.216, 0, 0, 0.44, 0.047, 0.581);
          for (let i = 0; i < 3; i++)
            local(
              s * (0.067 + 0.133 * i),
              [0.074, 0.082, 0.054][i],
              0,
              () => {
                bar(cream, 0, 0, 0, 0.144, 0.068, 0.535);
                bar(ivory, 0, 0.034, 0, 0.145, 0.012, 0.532);
                for (let j = 0; j < 6; j++) {
                  const diagram = s > 0 && j < 3;
                  bar(
                    diagram ? enamel : oak,
                    0,
                    0.043,
                    -0.172 + j * 0.069,
                    i === 1 ? 0.145 : 0.095,
                    0.007,
                    diagram ? 0.052 : 0.014,
                  );
                }
              },
              0,
              0,
              s * [0.355, -0.173, -0.247][i],
            );
        }
        bar(red, 0, 0.044, 0.198, 0.036, 0.01, 0.331);
      },
      -0.209,
    );
  }
  function table() {
    const x = 11.504,
      z = 6.492;
    for (const s of [-1, 1])
      for (const t of [-1, 1]) {
        const u = x + s * 0.632,
          v = z + t * 0.615;
        drum(walnut, u, 0.323, v, 0.129, 0.649, 0.081);
        drum(brass, u, 0.083, v, 0.102, 0.093);
      }
    for (const [y, w, h, c] of [
      [0.541, 1.586, 0.197, walnut],
      [0.638, 1.743, 0.129, oak],
      [0.697, 1.796, 0.052, brass],
      [0.732, 1.779, 0.063, cream],
      [0.764, 1.658, 0.027, enamel],
      [0.78, 1.564, 0.016, 0x77c9bc],
    ])
      slab(c, x, y, z, w, h, w, 0.374);
    journal();
    local(11.086, 0.837, 6.087, () => closedBook(roof), 0.26);
    local(11.136, 0.914, 6.087, () => closedBook(enamel), 0.123);
    // Small town still life on the glass table.
    if (view === "orchard") {
      drum(cream, 11.935, 0.876, 6.163, 0.291, 0.159, 0.18);
      for (let i = 0; i < 6; i++) {
        const u = 11.935 + 0.149 * sin(i * 2.4),
          v = 6.163 + 0.149 * cos(i * 2.4);
        oval(i % 2 ? red : coral, u, 0.982 + i * 0.023, v, 0.105, 0.125, 0.103, 10);
        leaf(u, 1.079 + i * 0.023, v, i * 2.4, 0.119, 0.054, 0.053, 0.051, 0x83bd33);
      }
    } else if (view === "skyline") {
      drum(walnut, 11.935, 0.832, 6.163, 0.316, 0.098);
      drum(brass, 11.935, 0.899, 6.163, 0.289, 0.043);
      for (let i = -1; i <= 1; i++)
        local(
          11.933 + i * 0.139,
          0.907,
          6.155 + 0.045 * i,
          () => {
            const h = i === 0 ? 0.331 : 0.198;
            drum(enamel, 0, h / 2, 0, 0.106, h, 0.086, 6);
            drum(lining, 0, h + 0.064, 0, 0.008, 0.131, 0.106, 6);
          },
          0,
          i * 0.261,
          -i * 0.417,
        );
    } else {
      drum(pearl, 11.935, 0.862, 6.163, 0.335, 0.145, 0.192);
      drum(jade, 11.935, 0.938, 6.163, 0.292, 0.024);
      for (let i = 0; i < 7; i++) leaf(11.935, 0.955, 6.163, i * 0.93, 0.297, 0.146, 0.04, 0.066, 0x67b849);
      flower(11.935, 1.051, 6.163, 0.198, bloom);
    }
    drum(cream, 12.016, 0.805, 6.819, 0.176, 0.03);
    drum(pearl, 12.016, 0.902, 6.819, 0.126, 0.18, 0.089);
    drum(oak, 12.016, 0.996, 6.819, 0.099, 0.013);
    oval(cream, 12.139, 0.908, 6.819, 0.066, 0.072, 0.035);
    finish("Reading room • " + view);
  }

  foundation();
  parquet();
  mosaic();
  threshold();
  border(-1);
  border(1);
  escalator();
  shell();
  window();
  library();
  atlas();
  crown();
  desk();
  healer();
  terminal(10.106, 1.068, false);
  terminal(8.027, 1.92, true);
  finish("Storage PC and intake console");
  table();
}
