// Rustboro House 1. The camper faces the map table, the hiker faces the rug.
export const name = "Rustboro City · Trader’s House";
export const indoor = true;
export const actors = { 1: 3, 2: 2 };

const { PI, sin, cos, exp, abs, sqrt, min, max } = Math;
const tau = 2 * PI,
  sides = [-1, 1];
const ink = 0x282139,
  plum = 0x502738,
  bark = 0x753933,
  wood = 0x9f5033;
const cider = 0xca7137,
  honey = 0xea9847,
  maple = 0xffc677,
  gold = 0xffbe3d;
const milk = 0xfff4d6,
  flax = 0xffdda2,
  wine = 0x962c3a,
  red = 0xe84937;
const deep = 0x174554,
  jade = 0x227875,
  sea = 0x48ad9b,
  ice = 0x9de1d1;

// The three houses share the Building / GenericBuilding tilesets. Keep the
// joinery here so the walkable edges and furniture depths agree in all three.
export function rustboro({ T, root, map, random }, scheme) {
  const { width: w, height: h, warps } = map,
    mid = (w - 1) / 2,
    end = h - 0.5;
  const gate = (warps[0].x + warps[1].x) / 2,
    midZ = (h - 1) * 0.5;
  const { paint, trim, fabric, lining, wall, floor, windows } = scheme;
  const rand = (lo, hi) => lo + (hi - lo) * random();
  const pick = (a) => a[Math.floor(random() * a.length)];
  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.84 });
  const frame = new T.Matrix4(),
    p = new T.Vector3(),
    n = new T.Vector3(),
    tint = new T.Color();
  let pos = [],
    norm = [],
    rgb = [],
    ix = [];
  function finish(label, ground = false) {
    const g = new T.BufferGeometry();
    for (const [key, a] of Object.entries({ position: pos, normal: norm, color: rgb }))
      g.setAttribute(key, new T.Float32BufferAttribute(a, 3));
    g.setIndex(ix);
    const mesh = new T.Mesh(g, material);
    mesh.name = label;
    if (ground) mesh.userData.fieldMaterial = 6;
    mesh.receiveShadow = true;
    mesh.castShadow = !ground;
    root.add(mesh);
    pos = [];
    norm = [];
    rgb = [];
    ix = [];
  }
  function at(x, y, z, yaw, draw, scale = 1, pitch = 0, roll = 0) {
    const old = frame.clone();
    frame.multiply(
      new T.Matrix4()
        .makeRotationFromEuler(new T.Euler(pitch, yaw, roll, "YXZ"))
        .scale(p.setScalar(scale))
        .setPosition(x, y, z),
    );
    draw();
    frame.copy(old);
  }
  function point(c, x, y, z, nx, ny, nz, value = 1) {
    p.set(x, y, z).applyMatrix4(frame);
    n.set(nx, ny, nz).transformDirection(frame);
    tint.set(c);
    // Cool bounce at the foot of the furniture and a warm edge on upward bevels.
    const light =
      typeof value === "function"
        ? value(p.x, p.z)
        : value * (0.92 + 0.12 * n.y + 0.043 * n.z) * (1 - 0.26 * exp(-max(0, p.y) * 4));
    rgb.push(tint.r * light, tint.g * (0.04 + 0.96 * light), tint.b * (0.14 + 0.86 * light));
    norm.push(n.x, n.y, n.z);
    return pos.push(p.x, p.y, p.z) / 3 - 1;
  }
  const quad = (a, b, c, d) => ix.push(a, b, c, a, c, d);
  function band(start, count) {
    for (let i = 0; i < count; i++) {
      const a = start + i,
        b = start + ((i + 1) % count);
      quad(a, b, b + count, a + count);
    }
  }
  function lid(start, count, up) {
    for (let i = 1; i < count - 1; i++) ix.push(start, start + i + (up ? 0 : 1), start + i + (up ? 1 : 0));
  }

  // Four rings around a rounded rectangle. Normals turn across the bevel
  // only, leaving even the widest panels free of diagonal shading.
  function slab(c, x, y, z, width, height, depth, radius = 0.032, topLight) {
    const r = min(width * 0.413, depth * 0.413, radius),
      b = min(r * 0.56, height * 0.38);
    const steps = r > 0.21 ? 6 : r > 0.075 ? 3 : 2,
      count = steps * 4;
    for (let j = 0; j < 4; j++) {
      const flat = j === 0 || j === 3,
        s = j < 2 ? -1 : 1,
        start = pos.length / 3;
      for (let i = 0; i < count; i++) {
        const k = Math.floor(i / steps),
          a = ((k + (i % steps) / (steps - 1)) * PI) / 2;
        const u = sin(a),
          v = cos(a);
        point(
          c,
          x + (k < 2 ? 1 : -1) * (width / 2 - r) + u * (flat ? r - b : r),
          y + s * (height / 2 - (flat ? 0 : b)),
          z + (k === 0 || k === 3 ? 1 : -1) * (depth / 2 - r) + v * (flat ? r - b : r),
          flat ? 0 : u,
          flat ? s : 0,
          flat ? 0 : v,
          j < 2 ? 0.78 : 1,
        );
      }
      if (j) band(start - count, count);
      if (flat && !(j === 3 && topLight)) lid(start, count, s > 0);
    }
    if (topLight) {
      // Match the round-over at both ends of the grain. The working face
      // alone gets enough samples for contact shading around small objects.
      const arc = steps - 1,
        length = Math.ceil((depth - 2 * r) * 10);
      const rows = 2 * arc + length;
      cloth(
        c,
        Math.ceil(width * 11),
        rows,
        (u, v) => {
          const j = Math.round(v * rows);
          const t = min(1, max(0, (j - arc) / length));
          const a = (max(0, 1 - min(j, rows - j) / arc) * PI) / 2;
          return [
            x + (u * 2 - 1) * (width / 2 - r + (r - b) * cos(a)),
            y + height / 2,
            z + (1 - 2 * t) * (depth / 2 - r + (r - b) * sin(a)),
          ];
        },
        () => topLight,
      );
    }
  }
  const panel = (c, x, y, z, w, h, d, r) => at(x, y, z, 0, () => slab(c, 0, 0, 0, w, d, h, r), 1, PI / 2);

  // Profiles are [height, radius, value, depth radius, X shift, Z shift].
  function turn(c, x, y, z, rings, count = 12) {
    for (let k = 0; k < rings.length; k++) {
      const [h, r, light = 1, d = r, dx = 0, dz = 0] = rings[k];
      const a = rings[max(0, k - 1)],
        b = rings[min(rings.length - 1, k + 1)];
      const start = pos.length / 3;
      for (let j = 0; j < count; j++) {
        const u = sin((tau * j) / count),
          v = cos((tau * j) / count);
        const slope =
          (u * (u * (a[1] - b[1]) + (a[4] || 0) - (b[4] || 0))) / r +
          (v * (v * ((a[3] ?? a[1]) - (b[3] ?? b[1])) + (a[5] || 0) - (b[5] || 0))) / d;
        point(
          c,
          x + dx + u * r,
          y + h,
          z + dz + v * d,
          (u * (b[0] - a[0])) / r,
          slope,
          (v * (b[0] - a[0])) / d,
          light,
        );
      }
      if (k) band(start - count, count);
    }
    // Cap vertices have independent normals. Append them after joining the
    // shoulder rings so the first side never borrows the foot's down normal.
    for (const top of [false, true]) {
      const [h, r, light = 1, d = r, dx = 0, dz = 0] = top ? rings.at(-1) : rings[0];
      const start = pos.length / 3;
      for (let j = 0; j < count; j++)
        point(
          c,
          x + dx + r * sin((tau * j) / count),
          y + h,
          z + dz + d * cos((tau * j) / count),
          0,
          top ? 1 : -1,
          0,
          light,
        );
      lid(start, count, top);
    }
  }
  const disc = (c, x, y, z, r, h, base = r, count = 10) =>
    turn(
      c,
      x,
      y,
      z,
      [
        [-h / 2, base, 0.8],
        [h / 2, r],
      ],
      count,
    );
  const button = (c, x, y, z, r, d = 0.04, count = 10) =>
    at(x, y, z, 0, () => disc(c, 0, 0, 0, r, d, r, count), 1, PI / 2);
  function oval(c, x, y, z, rx, ry, rz, count = 8, rings = 4) {
    const start = point(c, x, y - ry, z, 0, -1, 0, 0.61);
    for (let k = 1; k < rings; k++) {
      const lat = PI * (k / rings - 0.5),
        v = sin(lat);
      for (let j = 0; j < count; j++) {
        const u = cos(lat) * sin((j * tau) / count),
          t = cos(lat) * cos((j * tau) / count);
        point(c, x + u * rx, y + v * ry, z + t * rz, u / rx, v / ry, t / rz, 0.96 + 0.21 * v);
      }
      if (k > 1) band(pos.length / 3 - count * 2, count);
    }
    const top = point(c, x, y + ry, z, 0, 1, 0, 1.08);
    for (let j = 0; j < count; j++) {
      const next = (j + 1) % count;
      ix.push(start, start + 1 + next, start + 1 + j, top, top - count + j, top - count + next);
    }
  }
  function cord(c, path, r, steps = path.length === 2 ? 1 : 8, sides = 6) {
    const path3 = new T.CatmullRomCurve3(path.map((a) => new T.Vector3(...a)));
    const tube = new T.TubeGeometry(path3, steps, r, sides);
    const { position: v, normal: f } = tube.attributes,
      start = pos.length / 3;
    for (let i = 0; i < v.count; i++)
      point(c, v.getX(i), v.getY(i), v.getZ(i), f.getX(i), f.getY(i), f.getZ(i));
    for (const i of tube.index.array) ix.push(start + i);
  }
  function cloth(c, cols, rows, fn, light) {
    const grid = [],
      stride = cols + 1,
      start = pos.length / 3;
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++) grid.push(new T.Vector3(...fn(i / cols, j / rows)));
    const a = new T.Vector3(),
      b = new T.Vector3();
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++) {
        const k = j * stride + i,
          v = grid[k];
        a.subVectors(grid[k + (i < cols)], grid[k - (i > 0)]);
        b.subVectors(grid[k + (j < rows ? stride : 0)], grid[k - (j ? stride : 0)]);
        a.cross(b);
        point(c, v.x, v.y, v.z, a.x, a.y, a.z, light?.(i / cols, j / rows));
        if (i && j) quad(start + k - stride - 1, start + k - stride, start + k, start + k - 1);
      }
  }
  // Marquetry and embroidery, cut to outline instead of textured quads.
  function inlay(c, z, outline) {
    const path = outline.map(([x, y]) => new T.Vector2(x, y)),
      start = pos.length / 3;
    for (const { x, y } of path) point(c, x, y, z, 0, 0, 1);
    for (const tri of T.ShapeUtils.triangulateShape(path, [])) ix.push(...tri.map((i) => start + i));
  }
  const flat = (x, y, z, draw, yaw = 0, scale = 1) => at(x, y, z, yaw, draw, scale, -PI / 2);
  function star(c, x, y, z, radius, tips = 4, ratio = 0.36) {
    const pts = [];
    for (let i = 0; i < tips * 2; i++) {
      const t = (i * PI) / tips,
        r = radius * (i % 2 ? ratio : 1);
      pts.push([x + r * sin(t), y + r * cos(t)]);
    }
    inlay(c, z, pts);
  }
  const pull = (x, y, z) => {
    button(bark, x, y, z, 0.064, 0.027, 8);
    oval(gold, x, y, z + 0.041, 0.052, 0.05, 0.055);
  };
  const spots =
    (...list) =>
    (x, z) => {
      let f = 1;
      for (const [u, v, a, b, strength] of list)
        f *= 1 - strength * exp(-(((x - u) / a) ** 2 + ((z - v) / b) ** 2));
      return f;
    };
  const shadow = spots(...scheme.shadows);
  const contact = spots(...scheme.contacts);
  function surfaceLight(x, z) {
    const grain = 0.038 * sin(41 * z + 2.1 * sin(3 * x + z)) + 0.031 * cos(19 * z + 5 * x);
    const base = contact(x, z) * (1.02 + grain - 0.27 * exp(-max(0, z - 0.347) * 3.2));
    if (!scheme.daylight) return base;
    // Carry the slant of the window light up onto the polished working faces.
    let wash = 0;
    for (const [win, size] of windows) {
      const u = (x - win + (z - 1) * 0.49) / size;
      wash += exp(-3.8 * u * u) * (0.37 + 0.09 * cos(13 * u));
    }
    return base * (0.91 + wash);
  }
  function light(x, z) {
    const edge = min(x + 0.55, w - 0.45 - x, end - z + 0.15, z - 1.14);
    let sun = 0;
    for (const [win, size] of windows) {
      const u = (x - win + z * 0.49) / size,
        v = z - 3.82 - 0.32 * u;
      sun += exp(-(u * u * 1.78 + v * v * 0.38)) * (0.55 + 0.21 * cos(11 * u) - 0.1 * cos(4 * v));
    }
    return shadow(x, z) * (0.94 + sun - 0.51 * exp(-max(0, edge) * 2.3));
  }
  function room() {
    // Quarter-sawn maple in two alternating cuts, as in the yellow checked
    // ROM floor. The grain turns at each joint. The floor itself stays level.
    for (let j = 0; j < (h - 1) * 2; j++)
      for (let i = 0; i < w * 2; i++) {
        const x = (i - 1) / 2,
          z = (j + 1) / 2,
          odd = (i + j) % 2;
        const k = rand(0, 10),
          warmth = rand(0.94, 1.05);
        cloth(
          floor[odd],
          4,
          4,
          (u, v) => [x + u / 2, 0, z + (1 - v) / 2],
          (u, v) => {
            const grain = sin(k + (odd ? v : u) * 11 + 0.5 * sin(5 * (odd ? u : v) + k));
            const edge = u === 0 || v === 1 ? 0.952 : 1;
            return () => edge * warmth * (1 + grain * 0.037) * light(x + u / 2, z + (1 - v) / 2);
          },
        );
      }
    finish("Maple parquet and window light", true);
    slab(plum, mid, -0.36, midZ, w + 0.74, 0.48, h + 0.61, 0.26);
    slab(wood, mid, -0.157, midZ, w + 0.59, 0.193, h + 0.49, 0.22);
    slab(bark, mid, -0.067, midZ, w + 0.35, 0.117, h + 0.27, 0.18);
    slab(honey, mid, -0.27, midZ, w + 0.75, 0.043, h + 0.62, 0.26);
    slab(paint, mid, 1.52, -0.053, w + 0.36, 3.45, 0.8, 0.14);
    cloth(
      wall,
      56,
      13,
      (u, v) => [mid + w * (u - 0.5), 0.58 + v * 2.62, 0.358],
      (u, v) => 0.67 + 0.43 * sin(v * PI) + 0.052 * cos(u * 19),
    );
    for (const [y, d, height, c] of [
      [0.12, 0.34, 0.22, bark],
      [0.69, 0.17, 0.73, paint],
      [1.06, 0.24, 0.123, trim],
      [1.14, 0.27, 0.056, honey],
      [3.13, 0.38, 0.17, trim],
      [3.237, 0.44, 0.06, maple],
      [3.33, 1.15, 0.16, wood],
    ])
      slab(c, mid, y, y === 3.33 ? 0 : 0.37, w + 0.33, height, d, 0.068);
    // A sawn beam with keyed joints and a painted groove along the cut.
    for (const s of sides) slab(s < 0 ? bark : honey, mid, 3.411, 0.419 * s, w + 0.161, 0.031, 0.057);
    for (let i = 0; i < 5; i++) {
      const x = mid + ((i - 2) * w) / 5;
      slab(i % 2 ? 0xab5836 : 0xb95e37, x, 3.414, 0, w / 5 - 0.025, 0.033, 0.723, 0.063);
      for (const s of sides) {
        const u = x + s * (w / 10 - 0.154);
        disc(bark, u, 3.436, 0, 0.078, 0.016, 0.079, 8);
        disc(honey, u, 3.45, 0, 0.042, 0.018, 0.046, 8);
      }
      for (let j = 0; j < 4; j++) {
        const offset = rand(-0.54, 0.54),
          z = rand(-0.266, 0.266);
        oval(j % 2 ? cider : wood, x + offset, 3.431, z, rand(0.171, 0.48), 0.006, rand(0.009, 0.018));
      }
    }
    for (const s of sides) {
      const x = mid + s * (w / 2 + 0.106);
      slab(bark, x, 1.603, 0.009, 0.37, 3.43, 1.18, 0.083);
      slab(cider, x, 1.619, 0.574, 0.256, 3.178, 0.113);
      for (const y of [0.42, 2.78, 3.12]) slab(honey, x, y, 0.016, 0.44, 0.122, 1.29);
      for (const [y, c, a, b] of [
        [0.122, paint, 0.27, 0.39],
        [0.321, trim, 0.33, 0.096],
        [0.405, honey, 0.36, 0.078],
      ]) {
        slab(c, x, y, midZ, a, b, h + 0.16, 0.082);
        const tip = gate + s * 1.09;
        slab(c, (x + tip) / 2, y, end + 0.086, abs(x - tip) + 0.18, b, a, 0.079);
      }
      for (let j = 1; j <= 3; j++) {
        const z = -0.5 + (j * h) / 4;
        slab(bark, x, 0.442, z, 0.39, 0.054, 0.173);
        disc(gold, x, 0.478, z, 0.048, 0.027);
      }
      const tip = gate + s * 1.09;
      slab(cider, (x + tip) / 2, 0.447, end + 0.088, abs(x - tip) - 0.357, 0.026, 0.147);
      for (let j = 1; j <= 4; j++) {
        const u = tip + ((x - tip) * j) / 5;
        flat(u, 0.465, end + 0.088, () => star(flax, 0, 0, 0, 0.099));
      }
      // Low posts frame the two exit cells without occluding the south walk.
      for (const u of [x, gate + s * 1.134]) {
        slab(wood, u, 0.238, end + 0.038, 0.414, 0.584, 0.417, 0.064);
        slab(gold, u, 0.504, end + 0.038, 0.446, 0.072, 0.443);
        slab(bark, u, 0.58, end + 0.038, 0.484, 0.105, 0.482, 0.083);
        disc(honey, u, 0.638, end + 0.038, 0.114, 0.039, 0.131, 8);
      }
    }
    slab(honey, gate, -0.033, end + 0.19, 2.07, 0.097, 0.568, 0.073);
    slab(wood, gate, -0.162, end + 0.42, 2.23, 0.142, 0.411, 0.1);
    finish("Lacquered cutaway and brass threshold");
    const ez = warps[0].z;
    for (const [i, c] of [deep, ice, milk, sea, 0x268897].entries())
      slab(c, gate, 0.003 + i * 0.007, ez, 2.02 - i * 0.12, 0.013, 0.989 - i * 0.106, 0.16);
    flat(gate, 0.046, ez, () => {
      for (const s of sides) {
        star(flax, 0.6 * s, 0, 0, 0.081);
        inlay(milk, 0, [
          [s * 0.029, -0.169],
          [s * 0.307, 0.044],
          [s * 0.307, 0.16],
          [s * 0.029, -0.018],
        ]);
      }
    });
    finish("Sea glass exit runner", true);
  }
  function rug(x, z, a, b, draw) {
    // The outer selvedge, two fine stripes and a soft, sunlit pile.
    const inset = [0, 0.063, 0.115, 0.17, 0.221, 0.276];
    for (const [i, c] of [wine, fabric, flax, honey, milk, scheme.rug].entries()) {
      const t = inset[i];
      slab(c, x, 0.003 + 0.006 * i, z, a - 2 * t, 0.013, b - 2 * t, 0.51 - t);
    }
    const dx = a - 0.58,
      dz = b - 0.58;
    cloth(
      scheme.rug,
      Math.ceil(a * 9),
      Math.ceil(b * 9),
      (u, v) => {
        const k = max(0, 0.23 - dz * min(v, 1 - v));
        const span = dx / 2 - 0.23 + sqrt(max(0, 0.23 ** 2 - k * k));
        return [x + (u * 2 - 1) * span, 0.044, z + (0.5 - v) * dz];
      },
      (u, v) => (a, b) => light(a, b) * (0.97 + 0.041 * cos(97 * u + 46 * v)),
    );
    flat(x, 0.049, z, draw);
    finish("Wool rug and woven border", true);
  }

  // Arching shoots with a folded midrib and a twist toward the light.
  function foliage(x, y, z, size, count, fruit = 0) {
    at(
      x,
      y,
      z,
      0,
      () => {
        for (let i = 0; i < count; i++) {
          const spread = sqrt((i + 0.5) / count),
            rise = 0.59 - 0.43 * spread ** 2;
          const length = (0.154 + 0.421 * spread) * rand(0.76, 1.04),
            twist = rand(-0.195, 0.195);
          const hue = pick(spread < 0.64 ? [0x9bce37, 0x66b544, 0xb6d94c] : [0x248350, 0x3b9f50, 0x67b03d]);
          at(0, 0, 0, i * 2.4, () => {
            cloth(
              hue,
              2,
              5,
              (u, t) => {
                const wide = (0.088 + sin(PI * t) ** 0.78) * (0.073 + 0.052 * spread);
                return [
                  (u * 2 - 1) * wide + twist * t * t,
                  rise * t + 0.206 * sin(PI * t) - wide * abs(u - 0.5) + twist * (u - 0.5) * t,
                  -length * t,
                ];
              },
              (u, t) => 0.29 + 0.77 * t + 0.14 * sin(PI * u),
            );
          });
          if (fruit && i % 4 === 1) {
            const a = i * 2.4;
            oval(fruit, sin(a) * 0.351, 0.27 + 0.081 * cos(a * 4), 0.351 * cos(a), 0.085, 0.106, 0.085);
          }
        }
      },
      size,
    );
  }
  function pot(x, y, z, size, color, tall = false, fruit = 0) {
    at(
      x,
      y,
      z,
      0,
      () => {
        disc(bark, 0, 0.032, 0, 0.314, 0.062, 0.27, 12);
        turn(
          color,
          0,
          0,
          0,
          [
            [0.054, 0.213, 0.71],
            [0.106, 0.255],
            [0.454, 0.33],
            [0.484, 0.303],
            [0.522, 0.346],
            [0.575, 0.344],
          ],
          12,
        );
        for (const [r, h] of [
          [0.282, 0.206],
          [0.349, 0.489],
        ])
          disc(gold, 0, h, 0, r, 0.034, r, 12);
        disc(plum, 0, 0.578, 0, 0.29, 0.021, 0.29, 12);
        if (tall) {
          cord(
            wood,
            [
              [0, 0.55, 0],
              [-0.057, 0.864, 0.021],
              [0.017, 1.262, 0],
            ],
            0.073,
          );
          cord(
            cider,
            [
              [-0.037, 0.774, 0],
              [0.137, 0.94, 0.011],
              [0.214, 1.15, -0.052],
            ],
            0.041,
          );
          foliage(-0.032, 0.667, 0.032, 0.42, 9);
        }
        foliage(0, tall ? 1.092 : 0.562, 0, 1, 24, fruit);
      },
      size,
    );
  }
  function garden() {
    for (const s of sides) {
      const x = mid + s * (mid + 0.021);
      pot(x, 0, h - 0.926, 0.94, scheme.pot, true, scheme.fruit);
      if (map.solid(Math.round(x), 2)) pot(x, 0, 1.999, 1.12, scheme.pot, true, scheme.fruit);
    }
    finish("Glazed orchard pots");
  }
  function window(x, size) {
    at(x, 0, 0.36, 0, () => {
      panel(bark, 0, 2.012, 0.05, size + 0.131, 2.026, 0.129, 0.148);
      panel(flax, 0, 2.002, 0.115, size, 1.919, 0.09, 0.133);
      const span = size / 2 - 0.071;
      cloth(
        scheme.sky,
        6,
        10,
        (u, v) => [(u * 2 - 1) * span, 1.119 + v * 1.754, 0.169],
        (u, v) => 1.71 - 0.68 * v,
      );
      for (let i = 0; i < 3; i++) {
        const t = rand(-0.69, 0.69) * span,
          y = rand(2.23, 2.683);
        oval(milk, t, y, 0.181, span * 0.234, 0.044, 0.011);
        oval(milk, t - span * 0.078, y + 0.037, 0.183, span * 0.102, 0.067, 0.012);
      }
      for (const [i, c] of [0x6795ae, 0x4da794, 0x82c85d].entries()) {
        const ridge = Array.from(
          { length: 17 },
          (_, j) => 2.005 - 0.267 * i + 0.133 * sin(j * 0.48 + i + x) + rand(-0.049, 0.05),
        );
        cloth(c, 16, 1, (u, v) => [(u * 2 - 1) * span, v ? ridge[16 * u] : 1.114, 0.186 + i * 0.014]);
      }
      panel(milk, 0, 2.087, 0.241, size - 0.071, 0.071, 0.059);
      if (size > 1.69)
        for (const t of [-0.25, 0, 0.25])
          panel(t ? milk : honey, t * size, 2, 0.25, t ? 0.062 : 0.121, 1.795, 0.097);
      slab(wood, 0, 1.105, 0.234, size + 0.304, 0.126, 0.578, 0.074);
      slab(maple, 0, 1.168, 0.23, size + 0.291, 0.059, 0.568, 0.065);
      cord(
        bark,
        [
          [-span - 0.267, 2.984, 0.316],
          [span + 0.267, 2.984, 0.316],
        ],
        0.04,
      );
      for (const s of sides) {
        oval(gold, s * (span + 0.26), 2.984, 0.316, 0.083, 0.084, 0.082);
        const drape = (u, v) => {
          const d = (0.161 + 0.53 * abs(v - 0.35) ** 1.2) * (size > 2 ? 1.38 : 0.91);
          return [
            s * (span + 0.119 - d * 0.331) + d * (u - 0.5),
            1.265 + 1.762 * v + 0.036 * sin(u * tau * 2),
            0.376 + 0.059 * sin(5 * PI * u) + 0.048 * sin(v * 9),
          ];
        };
        cloth(fabric, 14, 10, drape, (u, v) => 0.79 + 0.32 * sin(u * 5 * PI) + 0.17 * v);
        for (const t of [0.067, 0.116, 0.933])
          cloth(lining, 14, 1, (u, v) => {
            const [a, b, c] = drape(u, t + 0.018 * v);
            return [a, b, c + 0.012];
          });
        const k = s * (span + 0.063);
        oval(gold, k, 1.878, 0.37, size > 2 ? 0.144 : 0.114, 0.055, 0.119);
        cord(
          honey,
          [
            [k, 1.88, 0.45],
            [k - s * 0.091, 1.799, 0.502],
            [k - s * 0.066, 1.706, 0.512],
          ],
          0.018,
        );
        disc(gold, k - s * 0.066, 1.662, 0.52, 0.027, 0.108, 0.063, 7);
      }
    });
  }
  function windowsAndTrim() {
    room();
    garden();
    for (const [x, size] of windows) window(x, size);
    // In the vacant wall bays bring the panelled dado up to the line of
    // the consoles. Both rows of wall tiles are solid, even under windows.
    for (const [a, b] of scheme.bays) {
      const x = (a + b) / 2,
        width = b - a;
      slab(paint, x, 0.438, 0.807, width, 0.874, 0.865, 0.058);
      slab(bark, x, 0.116, 0.826, width, 0.174, 0.933, 0.054);
      const count = Math.ceil(width / 0.97);
      for (let j = 0; j < count; j++) {
        const u = a + ((j + 0.5) * width) / count;
        panel(trim, u, 0.532, 1.245, width / count - 0.071, 0.534, 0.04, 0.059);
        panel(paint, u, 0.532, 1.266, width / count - 0.156, 0.444, 0.041, 0.051);
        star(honey, u, 0.534, 1.292, 0.091);
      }
      slab(wood, x, 0.911, 0.847, width, 0.137, 1.044, 0.071);
      slab(honey, x, 0.984, 0.847, width, 0.054, 1.048, 0.064, surfaceLight);
    }
    finish("Rusturf hills and gathered curtains");
  }
  function book(x, y, z, width, height, color) {
    const d = 0.331;
    slab(color, x, y + height / 2, z, width, height, d, 0.021);
    for (const k of [0.139, 0.837])
      panel(flax, x, y + height * k, z + d / 2, width * 0.82, 0.024, 0.013, 0.006);
  }
  function stack(x, y, z, count, size = 1) {
    at(
      x,
      y,
      z,
      0,
      () => {
        for (let i = 0; i < count; i++)
          at(0, 0.108 * i, 0, rand(-0.18, 0.18), () => {
            slab([fabric, paint, cider, jade][i % 4], 0, 0.054, 0, 0.51, 0.105, 0.391, 0.027);
            panel(flax, 0.013, 0.054, 0.196, 0.449, 0.061, 0.013);
          });
      },
      size,
    );
  }
  function library(x, small) {
    // 349 is the single picture-book shelf. 381/382 form the tall case.
    const a = small ? 0.91 : 1.871,
      top = small ? 1.381 : 2.225,
      c = small ? 0x76a746 : paint;
    at(x, 0, 0.876, 0, () => {
      slab(deep, 0, top * 0.5, -0.314, a, top, 0.282);
      for (const s of sides) {
        slab(c, s * (a / 2 - 0.063), top / 2, 0.016, 0.122, top, 0.87);
        panel(trim, s * (a / 2 - 0.066), top / 2, 0.457, 0.052, top - 0.163, 0.035);
      }
      for (const y of [0.072, 0.504, top]) {
        slab(c, 0, y, 0, a + 0.037, 0.123, 0.925, 0.045);
        slab(y === top ? gold : trim, 0, y + 0.034, 0.437, a + 0.022, 0.045, 0.079);
      }
      for (const s of small ? [0] : sides) {
        const u = a * s * 0.212;
        panel(c, u, 0.295, 0.391, small ? 0.634 : 0.77, 0.304, 0.104, 0.06);
        pull(u, 0.297, 0.447);
      }
      for (let i = 0; i < (small ? 1 : 3); i++) {
        const y = 0.566 + i * 0.55;
        if (i) slab(c, 0, y - 0.039, 0.023, a - 0.2, 0.078, 0.818);
        let cursor = 0.151 - a / 2;
        const stacked = !small && i === 1;
        const right = a / 2 - 0.149 - (stacked ? 0.57 : 0);
        while (cursor < right - 0.088) {
          const width = min(rand(0.108, 0.184), right - cursor);
          book(
            cursor + width * 0.5,
            y,
            rand(0.185, 0.241),
            width,
            rand(0.315, 0.43) + (small ? 0.192 : 0),
            pick([fabric, cider, 0x5285a5, honey, 0x82b15a, 0xe95542, 0x584685, sea]),
          );
          cursor += width + 0.009;
        }
        if (stacked) stack(0.505, y, 0.206, 3, 0.94);
      }
      slab(small ? 0xabcc56 : trim, 0, top + 0.084, 0, a, 0.067, 0.895, 0.062, surfaceLight);
    });
  }

  function television(x) {
    // Keep the glass and controls on the actual MB_TELEVISION square.
    at(x, 0, 0.918, 0, () => {
      for (const s of sides) {
        slab(wood, s * 0.332, 0.258, 0, 0.093, 0.518, 0.61);
        panel(sea, s * 0.207, 0.36, 0.351, 0.392, 0.43, 0.092);
        pull(s * 0.085, 0.36, 0.397);
        cord(
          ink,
          [
            [0, 1.451, -0.16],
            [s * 0.283, 1.884, -0.168],
          ],
          0.016,
        );
        oval(honey, s * 0.283, 1.884, -0.168, 0.038, 0.038, 0.039);
      }
      slab(deep, 0, 0.619, 0, 0.948, 0.129, 0.879, 0.071);
      slab(ink, 0, 0.728, 0, 0.752, 0.123, 0.591, 0.082);
      panel(0x454257, 0, 1.104, -0.023, 0.918, 0.75, 0.704, 0.122);
      panel(0x807782, 0, 1.109, 0.331, 0.92, 0.754, 0.092, 0.126);
      panel(ink, -0.058, 1.121, 0.371, 0.711, 0.622, 0.077, 0.137);
      cloth(
        0x436783,
        10,
        8,
        (u, v) => {
          const k = sin(PI * v);
          return [
            -0.057 + (u - 0.5) * (0.567 + 0.071 * k),
            0.87 + v * 0.506,
            0.418 + 0.043 * k * sin(PI * u),
          ];
        },
        (u, v) => 0.48 + 0.74 * v,
      );
      for (const y of [1.168, 1.321]) button(ink, 0.361, y, 0.395, 0.061, 0.056);
      for (let i = 0; i < 4; i++) panel(ink, 0.361, 0.884 + i * 0.049, 0.386, 0.118, 0.02, 0.019);
      cord(
        ice,
        [
          [-0.307, 1.188, 0.434],
          [-0.294, 1.297, 0.44],
          [-0.232, 1.325, 0.443],
        ],
        0.017,
      );
      button(red, 0.361, 1.081, 0.393, 0.019);
    });
  }
  function consoleCase(x) {
    at(x, 0, 0.896, 0, () => {
      slab(wood, 0, 0.488, -0.232, 1.8, 0.765, 0.407, 0.071);
      for (const s of sides) {
        slab(bark, 0.81 * s, 0.303, -0.011, 0.146, 0.61, 0.735, 0.052);
        slab(flax, 0.872 * s, 0.504, 0, 0.115, 0.743, 0.838);
      }
      slab(milk, 0, 0.191, 0, 1.891, 0.133, 0.938, 0.081);
      slab(milk, 0, 0.849, 0, 1.891, 0.133, 0.938, 0.081, surfaceLight);
      for (let i = 0; i < 4; i++)
        book(0.236 + 0.158 * i, 0.26, 0.17, 0.147, 0.447 - 0.027 * i, [paint, honey, fabric, sea][i]);
      panel(flax, -0.317, 0.521, 0.326, 0.891, 0.457, 0.114, 0.061);
      panel(lining, -0.317, 0.521, 0.384, 0.744, 0.301, 0.037, 0.054);
      pull(-0.317, 0.521, 0.407);
    });
  }
  function hutch(display) {
    at(10.489, 0, 0.845, 0, () => {
      slab(bark, 0, 1.12, -0.315, 1.852, 2.023, 0.232);
      for (const s of sides) {
        const x = s * 0.435;
        slab(wood, s * 0.803, 0.219, 0, 0.173, 0.438, 0.796);
        slab(cider, s * 0.856, 1.287, 0, 0.131, 1.969, 0.928);
        panel(wood, x, 0.471, 0.391, 0.842, 0.514, 0.142, 0.084);
        panel(honey, x, 0.471, 0.471, 0.72, 0.384, 0.049, 0.055);
        pull(s * 0.158, 0.501, 0.511);
        panel(0x485178, x, 1.447, -0.164, 0.77, 1.308, 0.11);
        for (const y of [0.848, 1.46]) display(x, y, s);
        for (const offset of [0.038, 0.152])
          inlay(0xabdae1, 0.408, [
            [x - 0.349 + offset, 1.769],
            [x - 0.137 + offset, 2.014],
            [x - 0.069 + offset, 2.014],
            [x - 0.281 + offset, 1.769],
          ]);
        pull(s * 0.091, 1.351, 0.441);
      }
      slab(cider, 0, 1.443, 0.435, 0.115, 1.307, 0.093);
      for (const y of [0.168, 0.787, 1.411, 2.109])
        slab(y === 1.411 ? wood : honey, 0, y, 0, 1.86, y === 1.411 ? 0.094 : 0.131, 0.947);
      slab(cider, 0, 2.231, 0, 1.958, 0.144, 1.016, 0.071);
      slab(maple, 0, 2.312, 0, 1.9, 0.052, 0.988, 0.066, surfaceLight);
    });
  }
  function familyWall(display) {
    library(0.511, false);
    library(2, true);
    consoleCase(6.5);
    television(8);
    hutch(display);
    finish("Picture books, television and glazed cabinet");
  }

  function chair(x, z, side) {
    at(x, 0, z, (-side * PI) / 2, () => {
      for (const s of sides) {
        disc(wood, s * 0.219, 0.254, 0.166, 0.045, 0.492, 0.038, 7);
        disc(bark, s * 0.224, 0.467, -0.173, 0.045, 0.924, 0.041, 7);
        oval(gold, s * 0.224, 0.945, -0.173, 0.055, 0.059, 0.056);
      }
      slab(wood, 0, 0.458, 0, 0.58, 0.108, 0.474, 0.083);
      slab(wine, 0, 0.518, 0, 0.562, 0.101, 0.466, 0.113);
      slab(red, 0, 0.579, 0, 0.558, 0.108, 0.451, 0.135);
      panel(wood, 0, 0.862, -0.171, 0.518, 0.246, 0.103, 0.1);
      panel(red, 0, 0.88, -0.204, 0.425, 0.203, 0.09, 0.088);
      cord(
        cider,
        [
          [-0.24, 0.935, -0.171],
          [0, 1.027, -0.177],
          [0.24, 0.935, -0.171],
        ],
        0.044,
      );
      button(gold, 0, 0.886, -0.252, 0.045);
    });
  }
  function table(x, span, draw) {
    at(x, 0, 4.5, 0, () => {
      for (const s of sides) {
        const u = s * (span / 2 - 0.531);
        slab(wood, u, 0.721, 0, 0.127, 0.164, 1.588);
        for (const t of sides) {
          // 344, 345 and 2e1/2e2 are walkable, including both NPC pairs.
          if (span === 2 || t < 0 || s < 0) chair(s * (span / 2 - 0.274), t * 0.466, s);
          turn(
            wood,
            u,
            0,
            0.706 * t,
            [
              [0.024, 0.093],
              [0.137, 0.082],
              [0.213, 0.115],
              [0.389, 0.071],
              [0.576, 0.089],
              [0.713, 0.119],
            ],
            8,
          );
          disc(honey, u, 0.24, 0.706 * t, 0.119, 0.052, 0.111, 8);
        }
        slab(wood, 0, 0.728, s * 0.728, span - 0.636, 0.156, 0.137);
        slab(honey, 0, 0.734, s * 0.796, span - 0.791, 0.044, 0.02);
      }
      slab(bark, 0, 0.819, 0, span - 0.503, 0.147, 1.819, 0.139);
      slab(cider, 0, 0.897, 0, span - 0.454, 0.097, 1.848, 0.152);
      slab(maple, 0, 0.946, 0, span - 0.581, 0.045, 1.705, 0.094);
      slab(0xffde88, 0, 0.968, 0, span - 0.714, 0.024, 1.564, 0.081, surfaceLight);
      at(0, 0.981, 0, 0, draw);
    });
    finish("Turned legs and coral chairs");
  }
  return {
    at,
    slab,
    panel,
    turn,
    disc,
    button,
    oval,
    cord,
    cloth,
    inlay,
    flat,
    star,
    finish,
    pot,
    stack,
    windowsAndTrim,
    rug,
    familyWall,
    table,
    library,
    television,
    consoleCase,
  };
}

export default function tradersHouse(brush) {
  const {
    at,
    slab,
    panel,
    turn,
    disc,
    button,
    oval,
    cord,
    inlay,
    flat,
    star,
    finish,
    pot,
    stack,
    windowsAndTrim,
    rug,
    table,
    library,
    television,
    consoleCase,
  } = rustboro(brush, {
    paint: deep,
    trim: sea,
    fabric: red,
    lining: flax,
    wall: 0xffcf67,
    floor: [0xd79c5a, 0xeab76d],
    rug: 0xffa457,
    pot: ice,
    fruit: 0xff8026,
    daylight: true,
    sky: 0x76d6e9,
    windows: [[6.51, 2.711]],
    bays: [
      [-0.485, 0.547],
      [4.968, 8.483],
      [11.469, 12.482],
    ],
    shadows: [
      [4, 4.53, 1.63, 1.126, 0.88],
      [0, 2, 0.49, 0.501, 0.81],
      [12, 2, 0.49, 0.501, 0.81],
      [0, 7, 0.499, 0.483, 0.89],
      [12, 7, 0.499, 0.483, 0.89],
      [9.5, 1.32, 1.38, 0.424, 0.77],
    ],
    contacts: [
      [6.65, 1.13, 0.395, 0.191, 0.77],
      [1.087, 0.917, 0.406, 0.27, 0.85],
      [1.96, 0.843, 0.279, 0.253, 0.91],
      [5.42, 1.059, 0.284, 0.214, 0.89],
      [7.945, 1.059, 0.225, 0.201, 0.91],
      [11, 0.85, 0.287, 0.257, 0.93],
      [3.732, 4.55, 0.837, 0.575, 0.87],
      [4.75, 4.251, 0.295, 0.513, 0.91],
      [4.79, 4.96, 0.249, 0.268, 0.85],
    ],
  });
  windowsAndTrim();
  // Eight points, their split needles woven in indigo and warm ivory.
  function compass(r, c) {
    for (let j = 0; j < 8; j++) {
      const e = r * (j % 2 ? 0.671 : 1);
      at(
        0,
        0,
        0,
        0,
        () => {
          inlay(c, 0, [
            [-0.131 * r, 0.18 * r],
            [0, e],
            [0, 0],
          ]);
          inlay(flax, 0, [
            [0.131 * r, 0.18 * r],
            [0, e],
            [0, 0],
          ]);
        },
        1,
        0,
        (j * PI) / 4,
      );
    }
    button(c, 0, 0, 0.004, r * 0.214, 0.008, 16);
    button(gold, 0, 0, 0.013, r * 0.144, 0.009, 16);
  }
  rug(9.5, 4, 3.936, 2.953, () => {
    for (const [r, c, z] of [
      [0.662, wine, 0],
      [0.626, maple, 0.005],
      [0.549, 0xea7642, 0.01],
    ])
      button(c, 0, 0, z, r, 0.006, 40);
    at(0, 0, 0.016, 0, () => compass(1.01, deep));
    for (const s of sides) {
      for (let i = 0; i < 3; i++) {
        const a = s * (1.06 + i * 0.184);
        inlay(i === 1 ? red : flax, 0, [
          [a, -0.37],
          [a + s * 0.153, 0],
          [a, 0.37],
          [a + s * 0.075, 0],
        ]);
      }
      for (const t of sides) {
        star(milk, s * 1.382, t * 0.838, 0, 0.19);
        star(wine, s * 0.831, t * 0.76, 0, 0.095);
        star(milk, s * 0.616, t * 0.926, 0, 0.065);
      }
    }
  });
  consoleCase(1.5);
  television(3);
  library(11, true);
  stack(1.087, 0.922, 0.917, 3, 1.15);
  pot(1.959, 0.921, 0.843, 0.645, red);
  pot(11, 1.497, 0.851, 0.798, jade, false, gold);
  pot(7.945, 1.012, 1.059, 0.595, cider);
  stack(5.42, 1.014, 1.059, 2, 0.718);
  // Collapsing field glass on a turned pearwood stand. Keep the objective
  // above the sill and the whole swivel inside the depth of the bench.
  at(6.65, 1.011, 1.13, -0.273, () => {
    turn(
      bark,
      0,
      0,
      0,
      [
        [0, 0.237, 0.7, 0.184],
        [0.055, 0.255, 1, 0.196],
        [0.084, 0.217, 1.15, 0.167],
        [0.103, 0.139, 1, 0.12],
      ],
      14,
    );
    turn(
      cider,
      0,
      0.098,
      0,
      [
        [0, 0.117],
        [0.063, 0.081],
        [0.117, 0.109],
        [0.204, 0.061],
        [0.311, 0.054],
        [0.364, 0.098],
      ],
      10,
    );
    disc(gold, 0, 0.257, 0, 0.105, 0.036, 0.112);
    button(wood, 0, 0.476, 0, 0.118, 0.283);
    button(gold, 0, 0.476, 0.154, 0.071, 0.046);
    at(
      0,
      0.534,
      0,
      0,
      () => {
        disc(deep, 0, -0.493, 0, 0.078, 0.356, 0.065);
        disc(gold, 0, -0.656, 0, 0.085, 0.061, 0.099);
        disc(honey, 0, -0.297, 0, 0.095, 0.281, 0.092);
        disc(jade, 0, 0.039, 0, 0.129, 0.536, 0.106, 14);
        for (const h of [-0.214, 0.285]) disc(gold, 0, h, 0, 0.139, 0.054, 0.137, 14);
        turn(
          cider,
          0,
          0,
          0,
          [
            [0.304, 0.122],
            [0.456, 0.137],
            [0.494, 0.17],
            [0.608, 0.17],
          ],
          14,
        );
        disc(gold, 0, 0.607, 0, 0.174, 0.046, 0.176, 14);
        disc(ink, 0, 0.63, 0, 0.142, 0.018, 0.142, 14);
        oval(sea, 0, 0.633, 0, 0.119, 0.038, 0.119, 12);
        oval(milk, -0.046, 0.663, 0.031, 0.033, 0.011, 0.019);
      },
      1,
      0,
      -1.326,
    );
  });
  // Pinned trail pennant with a snow line and brass grommets.
  at(1.239, 2.849, 0.449, 0, () => {
    cord(
      bark,
      [
        [-0.728, 0, 0],
        [0.728, 0, 0],
      ],
      0.039,
    );
    inlay(deep, 0.016, [
      [-0.567, 0],
      [0.567, 0],
      [0.567, -0.768],
      [0, -1.08],
      [-0.567, -0.768],
    ]);
    inlay(honey, 0.024, [
      [-0.56, -0.641],
      [0, -0.935],
      [0.56, -0.641],
      [0.56, -0.716],
      [0, -1.014],
      [-0.56, -0.716],
    ]);
    inlay(ice, 0.033, [
      [-0.468, -0.563],
      [-0.243, -0.251],
      [-0.127, -0.381],
      [0.067, -0.146],
      [0.459, -0.563],
    ]);
    inlay(milk, 0.042, [
      [-0.114, -0.371],
      [0.067, -0.146],
      [0.277, -0.377],
      [0.079, -0.314],
      [0.031, -0.381],
      [-0.025, -0.318],
    ]);
    star(gold, 0.368, -0.221, 0.047, 0.102);
    for (const s of sides) button(gold, 0.514 * s, 0, 0.047, 0.048);
  });
  // A worn, buttoned window seat behind the hiker, entirely north of row 2.
  at(9.455, 0, 0.897, 0, () => {
    for (const s of sides) {
      for (const t of sides) disc(bark, 0.774 * s, 0.179, 0.316 * t, 0.091, 0.358, 0.058, 8);
      slab(maple, 0.849 * s, 0.579, 0, 0.214, 0.593, 0.983, 0.098);
      slab(milk, 0.846 * s, 0.833, 0, 0.24, 0.186, 0.964, 0.105);
      slab(flax, s * 0.385, 0.539, 0.052, 0.771, 0.227, 0.789, 0.163);
    }
    slab(wood, 0, 0.354, 0, 1.827, 0.193, 0.901, 0.096);
    panel(flax, 0, 0.959, -0.309, 1.838, 1.049, 0.314, 0.218);
    for (let i = -2; i <= 2; i++) button(honey, 0.32 * i, 1.131, -0.153, 0.03);
    at(
      0.469,
      0.938,
      -0.016,
      -0.232,
      () => {
        panel(jade, 0, 0, 0, 0.596, 0.519, 0.281, 0.169);
        star(maple, 0, 0, 0.145, 0.172);
      },
      1,
      -0.148,
      -0.174,
    );
  });
  finish("Field guides and tufted settee");

  // A brass-framed panorama of the trail above the pass.
  at(9.4, 2.25, 0.421, 0, () => {
    panel(wood, 0, 0, 0, 1.813, 1.212, 0.1, 0.074);
    panel(gold, 0, 0, 0.06, 1.698, 1.092, 0.054);
    panel(0xf88956, 0, 0, 0.093, 1.578, 0.978, 0.031);
    button(0xffe882, 0.378, 0.191, 0.117, 0.189, 0.014, 20);
    inlay(0x575584, 0.131, [
      [-0.78, -0.42],
      [-0.78, 0.071],
      [-0.579, 0.277],
      [-0.411, 0.137],
      [-0.226, 0.382],
      [0.255, -0.099],
      [0.629, 0.164],
      [0.78, 0.041],
      [0.78, -0.42],
    ]);
    inlay(milk, 0.139, [
      [-0.385, 0.17],
      [-0.226, 0.382],
      [-0.043, 0.198],
      [-0.185, 0.252],
      [-0.235, 0.186],
      [-0.279, 0.235],
    ]);
    inlay(deep, 0.15, [
      [-0.781, -0.48],
      [-0.78, -0.079],
      [-0.149, -0.276],
      [0.78, 0.002],
      [0.78, -0.48],
    ]);
    inlay(honey, 0.159, [
      [-0.109, -0.48],
      [0.12, -0.325],
      [-0.091, -0.252],
      [0.228, -0.298],
      [0.113, -0.48],
    ]);
  });
  // Canvas rucksack, strapped blanket and a pair of hiking poles.
  at(4.334, 0, 0.905, -0.117, () => {
    for (const s of sides) {
      const u = s * 0.48;
      cord(
        bark,
        [
          [u, 0.019, 0.13],
          [u * 1.17, 1.984, -0.149],
        ],
        0.038,
      );
      cord(
        red,
        [
          [u * 1.15, 1.674, -0.106],
          [u * 1.17, 1.973, -0.149],
        ],
        0.061,
      );
      cord(
        wood,
        [
          [u * 1.17, 1.885, -0.149],
          [u * 1.45, 1.75, -0.106],
          [u * 1.376, 1.636, -0.086],
          [u * 1.16, 1.723, -0.107],
        ],
        0.016,
        12,
      );
    }
    panel(deep, 0, 0.553, 0, 0.909, 1.094, 0.596, 0.203);
    panel(jade, 0, 0.768, 0.241, 0.903, 0.49, 0.206, 0.114);
    panel(wood, 0, 0.307, 0.282, 0.62, 0.376, 0.167, 0.085);
    panel(cider, 0, 0.384, 0.362, 0.611, 0.148, 0.078, 0.056);
    button(gold, 0, 0.371, 0.404, 0.045);
    at(
      0,
      1.221,
      0,
      0,
      () => {
        disc(red, 0, 0, 0, 0.183, 1.081, 0.183, 14);
        for (const s of sides) {
          disc(flax, 0, 0.541 * s, 0, 0.135, 0.017, 0.136, 12);
          disc(wood, 0, 0.303 * s, 0, 0.201, 0.103, 0.201, 14);
        }
      },
      1,
      0,
      PI / 2,
    );
    for (const s of sides) {
      panel(wood, 0.303 * s, 0.874, 0.337, 0.104, 0.575, 0.074);
      panel(gold, 0.303 * s, 0.694, 0.383, 0.152, 0.127, 0.041);
      panel(bark, 0.303 * s, 0.694, 0.411, 0.079, 0.058, 0.017);
    }
  });
  finish("Trail kit and sunset over the pass");

  table(4, 3, () => {
    for (const s of sides)
      for (const t of sides) {
        flat(0, 0.002, 0, () =>
          inlay(cider, 0, [
            [s * 1.113, t * 0.732],
            [s * 0.839, t * 0.732],
            [s * 1.113, t * 0.458],
          ]),
        );
        disc(gold, s * 1.04, 0.009, t * 0.659, 0.032, 0.014, 0.036, 8);
      }
    at(-0.265, 0.009, 0.054, -0.162, () => {
      slab(wood, 0, 0.012, 0, 1.338, 0.021, 0.947, 0.032);
      slab(milk, 0, 0.031, 0, 1.309, 0.026, 0.92, 0.029);
      // The chart curls around the two boxwood rollers at its short edges.
      for (const s of sides)
        at(
          0.642 * s,
          0.058,
          0,
          0,
          () => {
            disc(wood, 0, 0, 0, 0.039, 1.018);
            disc(flax, 0, 0, 0, 0.059, 0.922, 0.055, 12);
            for (const end of sides) disc(gold, 0, end * 0.501, 0, 0.05, 0.048);
          },
          1,
          PI / 2,
        );
      flat(0, 0.05, 0, () => {
        inlay(0x6ed1cc, 0, [
          [-0.56, -0.381],
          [-0.366, -0.124],
          [-0.103, -0.088],
          [0.137, 0.376],
          [0.263, 0.376],
          [0.051, 0.073],
          [0.328, -0.126],
          [0.561, -0.136],
          [0.561, -0.208],
          [0.171, -0.195],
          [-0.109, -0.187],
          [-0.367, -0.38],
        ]);
        for (let j = 0; j < 4; j++) {
          const x = -0.496 + 0.127 * j,
            y = 0.163 + sin(j) * 0.065;
          inlay(j % 2 ? jade : sea, 0.006, [
            [x - 0.089, y - 0.098],
            [x, y + 0.119],
            [x + 0.091, y - 0.098],
          ]);
        }
        at(0.406, 0.195, 0.004, 0, () => compass(0.151, deep));
        cord(
          red,
          [
            [-0.514, -0.158, 0.017],
            [-0.233, 0.039, 0.017],
            [0.054, -0.051, 0.017],
            [0.35, -0.266, 0.017],
          ],
          0.013,
        );
        for (const [x, y] of [
          [-0.514, -0.158],
          [0.054, -0.051],
          [0.35, -0.266],
        ]) {
          button(wine, x, y, 0.029, 0.039);
          button(gold, x, y, 0.054, 0.021);
        }
      });
    });
    at(0.754, 0, -0.246, -0.19, () => {
      slab(bark, 0, 0.057, 0, 0.436, 0.109, 0.861, 0.084);
      slab(deep, 0, 0.111, 0, 0.405, 0.049, 0.814, 0.069);
      for (const s of sides) {
        const z = 0.198 * s;
        disc(gold, 0, 0.154, z, 0.142, 0.053, 0.126, 12);
        at(
          0,
          0.296,
          z,
          0.07,
          () => {
            for (const side of sides)
              at(
                0,
                0,
                0,
                0,
                () =>
                  turn(
                    side > 0 ? red : milk,
                    0,
                    0,
                    0,
                    [
                      [0.015, 0.167],
                      [0.081, 0.149],
                      [0.138, 0.098],
                      [0.167, 0.029],
                    ],
                    14,
                  ),
                1,
                side > 0 ? 0 : PI,
              );
            disc(ink, 0, 0, 0, 0.169, 0.043, 0.169, 14);
            button(ink, 0, 0, 0.161, 0.065);
            button(milk, 0, 0, 0.183, 0.038);
          },
          1,
          -0.861,
        );
      }
    });
    at(0.791, 0.049, 0.466, -0.34, () => {
      disc(wood, 0, 0, 0, 0.217, 0.084, 0.206, 18);
      disc(gold, 0, 0.044, 0, 0.221, 0.037, 0.217, 18);
      disc(deep, 0, 0.063, 0, 0.183, 0.02, 0.181, 18);
      flat(0, 0.081, 0, () => compass(0.164, red));
    });
  });
}
