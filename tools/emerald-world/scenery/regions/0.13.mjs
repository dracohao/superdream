// Fallarbor Town • the ash gardens between Route 114 and Route 113.
export const name = "Fallarbor Town";
// Girl, expert, gentleman, flag-controlled Azurill. All four are live events.
// The smallest blue town rig is the fallback for graphics 214.
export const actors = { 1: 1, 2: 2, 3: 8, 4: 3 };

export default function fallarbor({ T, root, map, random, tree, path, flower, buildings = [] }) {
  const { sin, cos, PI, sqrt, abs, min, max, floor, hypot, exp } = Math;
  const tau = PI * 2,
    sides = [-1, 1];
  const range = (a, b) => a + (b - a) * random();
  const pick = (list) => list[floor(list.length * random())];
  const smooth = T.MathUtils.smoothstep;
  const ink = 0x27354b,
    navy = 0x214765,
    sea = 0x19777e,
    mint = 0x4bc1af;
  const sky = 0x83d9df,
    ice = 0xc0f1e7,
    wine = 0x853646,
    coral = 0xef5941;
  const clay = 0xbc5431,
    apricot = 0xff9151,
    gold = 0xf6b13d,
    honey = 0xffd679;
  const cream = 0xffebc6,
    pearl = 0xfff8e0,
    slate = 0x655461,
    coffee = 0x503335;
  const wood = 0x915237,
    cedar = 0xbd7344,
    brass = 0xc98137,
    pine = 0x275751;

  // The compiler batches by bounds centre. Keep canopy, cliff and soil
  // vertices in the same five-tile cells as the supplied undergrowth.
  const patches = new Map(),
    colors = new Map();
  const pigment = (c) => {
    if (c.isColor) return c;
    if (!colors.has(c)) colors.set(c, new T.Color(c));
    return colors.get(c);
  };
  const mix = (a, b, t) => pigment(a).clone().lerp(pigment(b), t);
  let patch;
  function at(x, z, ground = false) {
    const key = [floor((x + 0.5) / 5), floor((z + 0.5) / 5), ground].join();
    if (!patches.has(key)) patches.set(key, { xyz: [], rgb: [], faces: [], ground });
    patch = patches.get(key);
  }
  function point(x, y, z, c, light = 1) {
    const { r, g, b } = pigment(c);
    patch.rgb.push(r * light, g * light, b * light);
    return patch.xyz.push(x, y, z) / 3 - 1;
  }
  const tri = (a, b, c) => patch.faces.push(a, b, c);
  const quad = (a, b, c, d) => patch.faces.push(a, b, c, a, c, d);
  const loop = (n, f) => Array.from({ length: n }, (_, i) => f((i * tau) / n, i));
  function seam(a, b, closed = true) {
    for (let i = 0; i < a.length - (closed ? 0 : 1); i++) {
      const j = (i + 1) % a.length;
      quad(a[i], b[i], b[j], a[j]);
    }
  }
  function cap(ring, top = true) {
    for (let i = 2; i < ring.length; i++)
      if (top) tri(ring[0], ring[i], ring[i - 1]);
      else tri(ring[0], ring[i - 1], ring[i]);
  }
  function finish() {
    const paint = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
    for (const { xyz, rgb, faces, ground } of patches.values()) {
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
      g.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
      g.setIndex(faces);
      g.computeVertexNormals();
      const m = new T.Mesh(g, paint);
      m.name = ground ? "Fallarbor • ash and tuff" : "Fallarbor • crater village";
      if (ground) m.userData.fieldMaterial = 1;
      root.add(m);
    }
  }

  // Turned mouldings, jewellery and rock. Sections run from foot to crown.
  function turn(x, y, z, rx, ry, rz, profile, n = 12) {
    let prev;
    for (const [h, r, c, l = 1, shift = 0] of profile) {
      const ring = loop(n, (a) =>
        point(x + rx * (r * cos(a) + shift), y + ry * h, z + rz * r * sin(a), c, l),
      );
      if (prev) seam(prev, ring);
      else cap(ring, false);
      prev = ring;
    }
    cap(prev);
  }
  function bud(x, y, z, rx, ry, rz, c, n = 7) {
    turn(
      x,
      y,
      z,
      rx,
      ry,
      rz,
      [
        [-0.93, 0.32, c, 0.53],
        [-0.21, 1, c, 0.82],
        [0.62, 0.8, c],
        [0.99, 0.2, c, 1.1],
      ],
      n,
    );
  }
  // Transport one axis around the bends so rolled seams stay continuous.
  function cord(nodes, r, c, n = 6, closed = false) {
    const p = nodes.map((v) => new T.Vector3(...v)),
      count = p.length;
    const u = new T.Vector3(0, 0, 1);
    let first, last;
    for (let i = 0; i < count; i++) {
      const dir = p[closed ? (i + 1) % count : min(i + 1, count - 1)]
        .clone()
        .sub(p[closed ? (i + count - 1) % count : max(i - 1, 0)])
        .normalize();
      if (abs(dir.dot(u)) > 0.99) {
        if (abs(dir.y) < 0.9) u.set(0, 1, 0);
        else u.set(1, 0, 0);
      }
      u.addScaledVector(dir, -u.dot(dir)).normalize();
      const v = u.clone().cross(dir),
        size = Array.isArray(r) ? r[i] : r;
      const ring = loop(n, (a) => {
        const q = p[i]
          .clone()
          .addScaledVector(u, size * cos(a))
          .addScaledVector(v, size * sin(a));
        return point(q.x, q.y, q.z, c, 0.96 + 0.09 * sin(a));
      });
      if (!i) first = ring;
      else seam(last, ring);
      last = ring;
    }
    if (closed) seam(last, first);
    else {
      cap(first, false);
      cap(last);
    }
  }
  const rod = (a, b, r, c, n) => cord([a, b], r, c, n);
  const disc = (x, y, z, r, d, c, n = 20) => rod([x, y, z - d / 2], [x, y, z + d / 2], r, c, n);
  const hoop = (x, y, z, r, w, c) =>
    cord(
      loop(24, (a) => [x + r * cos(a), y + r * sin(a), z]),
      w,
      c,
      6,
      true,
    );
  function trim(x, y, z, width, height, depth, c, bevel = 0.025, round = 0) {
    const w = width / 2,
      d = depth / 2,
      h = height / 2;
    const s = min(bevel, w * 0.48, d * 0.48, h * 0.65);
    const section = (dy, inset, k) => {
      const a = w - inset,
        b = d - inset,
        r = min(round, a * 0.95, b * 0.95);
      const ring = [];
      for (let i = 0; i < 4; i++) {
        const sx = i === 0 || i === 3 ? 1 : -1,
          sz = i < 2 ? 1 : -1;
        for (let j = 0; j <= (r ? 3 : 0); j++) {
          const t = ((i + j / 3) * PI) / 2;
          ring.push(point(x + sx * (a - r) + r * cos(t), y + dy, z + sz * (b - r) + r * sin(t), c, k));
        }
      }
      return ring;
    };
    const foot = section(-h, s, 0.57),
      low = section(s - h, 0, 0.79);
    const high = section(h - s, 0, 0.93),
      crown = section(h, s, 1.08);
    cap(foot, false);
    seam(foot, low);
    seam(low, high);
    seam(high, crown);
    cap(crown);
  }

  // Wind from the ash fields carries the tips west. A raised midrib keeps
  // the leaf turning in the light even on the smallest silvery shoots.
  function tuft(x, y, z, size, count = 9, dry = false) {
    const rootColor = dry ? 0x786043 : 0x245448;
    const mid = dry ? 0xc49855 : pick([0x56853f, 0x529848, 0x499064, 0x779a38]);
    const end = dry ? 0xffe09a : pick([0xb8d457, 0xd6dc70, 0x91cf83]);
    for (let i = 0; i < count; i++) {
      const a = 2.4 * i + random(),
        u = cos(a),
        v = sin(a);
      const h = size * range(0.57, 1.13),
        reach = range(0.37, 0.95) * size;
      const w = size * range(0.073, 0.164);
      const wind = min(0.52 * h, (0.528 * reach) / max(0.1, u));
      const row = (t, b, l, hue) => {
        const px = x + reach * u * t - wind * t * t,
          pz = z + reach * v * t;
        return [-1, 0, 1].map((side) =>
          point(
            px - side * v * w * b,
            y + l * h - abs(side) * w * 0.42 * b,
            pz + side * u * w * b,
            hue,
            1 - 0.19 * side,
          ),
        );
      };
      const base = row(0, 0.22, 0, rootColor),
        bend = row(0.46, 1, 0.63, mid);
      const tip = point(x + reach * u - wind, y + h * (1 - (0.47 * reach) / size), z + reach * v, end);
      seam(bend, base, false);
      tri(bend[0], bend[1], tip);
      tri(bend[1], bend[2], tip);
    }
  }
  function plume(x, z, height, hue) {
    const stalk = (t) => [x - 0.44 * height * t * t, height * t, z + t * 0.09];
    cord([stalk(0), stalk(0.54), stalk(1)], [0.013, 0.01, 0.005], pine, 4);
    for (let i = 0; i < 6; i++) {
      const [u, y, v] = stalk(0.58 + 0.08 * i),
        r = 0.05 - i * 0.004;
      bud(u + 0.024 * cos(2.4 * i), y, v + 0.02 * sin(2.4 * i), r, 0.059, r, mix(hue, cream, i * 0.104), 5);
    }
  }

  // Soft-sided volcanic bombs with recessed pores, pale lips and cool interiors.
  function pumice(x, z, r, h, base = 0, porous = false) {
    const hue = pick([0xb5a089, 0xb9a18e, 0xa89486, 0xb8ab8e]);
    const n = porous ? 32 : 9,
      rows = porous ? 15 : 4,
      seed = random() * tau;
    const holes = porous
      ? Array.from({ length: 19 }, () => [range(0, tau), range(0.06, 1.34), range(0.103, 0.216)])
      : [];
    let previous;
    for (let j = 0; j <= rows; j++) {
      const t = -0.43 + (1.92 * j) / rows;
      const ring = loop(n, (a) => {
        let pit = 0,
          rim = 0;
        for (const [u, v, w] of holes) {
          const d = hypot(2 * sin((a - u) / 2) * cos(v), t - v) / w;
          pit = max(pit, 1 - smooth(d, 0.12, 1));
          rim = max(rim, 1 - smooth(abs(d - 1), 0, 0.36));
        }
        const warp = 0.074 * sin(3 * a + seed) + 0.046 * cos(5 * a - 2 * t);
        const k = 1 + warp * cos(t) - pit * 0.102 + rim * 0.012;
        const radius = k * cos(t) ** 0.85;
        const col = mix(slate, hue, smooth(t, -0.3, 0.72));
        return point(
          x + r * (radius * cos(a) - 0.127 * sin(t)),
          base + h * (0.22 + k * 0.78 * sin(t)),
          z + r * 0.87 * radius * sin(a),
          col,
          (0.83 + 0.17 * sin(t) + 0.13 * rim + warp) * (1 - 0.68 * pit),
        );
      });
      if (previous) seam(previous, ring);
      previous = ring;
    }
    cap(previous);
  }

  // The paired strips of paving on rows 9–10 and 16–17 form the main
  // road. Worn spurs narrow down to the two cottage thresholds.
  const lanes = [];
  function trail(nodes, radius) {
    path(nodes, radius + 0.09);
    for (let i = 1; i < nodes.length; i++) {
      const [x, z] = nodes[i - 1];
      lanes.push([x, z, nodes[i][0] - x, nodes[i][1] - z, radius]);
    }
  }
  trail(
    [
      [1.34, 9.52],
      [4.4, 9.37],
      [8.34, 9.58],
      [13.9, 9.45],
      [17.76, 9.51],
    ],
    1,
  );
  trail(
    [
      [-0.51, 9.81],
      [1.5, 9.53],
    ],
    0.64,
  );
  trail(
    [
      [17.68, 9.52],
      [19.51, 9.39],
    ],
    0.69,
  );
  trail(
    [
      [8, 7.18],
      [8.08, 9.45],
    ],
    1.09,
  );
  trail(
    [
      [14, 7.1],
      [14.39, 9.4],
    ],
    0.86,
  );
  trail(
    [
      [11.56, 9.65],
      [11.4, 13.48],
      [11.65, 16.4],
      [14.99, 16.58],
    ],
    0.96,
  );
  trail(
    [
      [15, 15.02],
      [14.94, 16.57],
    ],
    0.74,
  );
  trail(
    [
      [1, 6.36],
      [1.1, 7.72],
      [1.94, 9.39],
    ],
    0.51,
  );
  trail(
    [
      [6, 17.19],
      [6.22, 18.13],
      [8.44, 18.08],
      [11.83, 16.5],
    ],
    0.48,
  );

  // Keep the meadow brush off the ash banks and the floor of the impact.
  // The irregular islands left between the swathes grow the stock grasses.
  path(
    [
      [0.6, 15.42],
      [2.06, 14.86],
      [3.64, 14.73],
    ],
    1.93,
  );
  path(
    [
      [0.1, 12.93],
      [4.63, 12.18],
      [8.21, 11.75],
      [9.37, 12.53],
    ],
    0.86,
  );
  path(
    [
      [9.48, 13.2],
      [9.61, 16.74],
    ],
    0.66,
  );
  path(
    [
      [12.32, 11.83],
      [15.36, 11.84],
      [18.78, 12.69],
    ],
    0.74,
  );
  path(
    [
      [3.92, 5.61],
      [4.36, 8.03],
    ],
    0.69,
  );
  path(
    [
      [12.19, 5.38],
      [12.24, 8.32],
    ],
    0.61,
  );
  path(
    [
      [17, 8.25],
      [18.83, 6.52],
    ],
    0.73,
  );
  path(
    [
      [17.61, 14.14],
      [17.13, 16.23],
    ],
    0.52,
  );
  function road(x, z) {
    let d = 20;
    for (const [u, v, a, b, r] of lanes) {
      const t = max(0, min(1, ((x - u) * a + (z - v) * b) / (a * a + b * b)));
      d = min(d, hypot(x - u - t * a, z - v - t * b) - r);
    }
    return d + 0.072 * sin(4 * x + 7 * z) + 0.045 * cos(11 * x - 3 * z);
  }
  const impact = (x, z) => hypot(x - 2, z - 15);
  function soil(x, z) {
    const d = road(x, z),
      dist = impact(x, z);
    const sweep = sin(z * 5.5 + x * 1.6 + 2 * sin(1.4 * x - z));
    const dust = cos(z * 12 - 3.1 * x) * sin(x * 2.5 + z * 6.25);
    const variation = 0.47 + 0.18 * sweep + 0.13 * sin(2 * z + x + dust) + 0.087 * dust;
    // Fine grey ash settles in long tongues across the older red soil.
    const drift = sin(2.51 * z + 0.73 * x + 0.84 * sin(x * 1.41 - z)) + 0.41 * sweep;
    const ash = mix(0x866967, 0xd6aa85, variation);
    ash.lerp(mix(0x887888, 0xe3d8c9, variation), 0.34 + 0.63 * smooth(drift, -0.78, 0.83));
    const grass = mix(0x557765, 0xb3bc6d, variation);
    const green = max(
      1.35 - abs(10.97 - z) * 1.52,
      (z - 16.23) * 0.44,
      0.49 + 0.48 * cos(x * 1.53 + 0.3 * z) * sin(z * 1.91) + 0.22 * sweep,
    );
    ash.lerp(grass, smooth(green, 0.22, 1.13) * smooth(dist, 1.61, 2.6));
    ash.lerp(mix(0xd18f5d, 0xffda92, variation + 0.113), 1 - smooth(d, -0.18, 0.13));
    let occlusion = 1;
    for (const { x: u, z: v, to } of map.warps) {
      const tent = to === "5.1";
      const r = hypot(
        max(0, abs(x - u - (tent ? 0 : 0.48)) - (tent ? 2.23 : 1.76)),
        max(0, abs(z - v + (tent ? 1.87 : 1.16)) - (tent ? 2.13 : 1.48)),
      );
      occlusion = min(occlusion, 0.46 + 0.54 * smooth(r, 0, 0.69));
    }
    const grain = sin(x * 36 + z * 17) * sin(z * 28 - x * 11.4);
    return ash.multiplyScalar(occlusion * (0.97 + 0.057 * dust + 0.065 * grain - 0.21 * exp(-33 * d * d)));
  }
  // Paint continuously across patch boundaries, with small irregular
  // triangles inside each patch. Keep the relief below the soles.
  const divisions = 32;
  for (let x = 0; x < map.width; x += 5)
    for (let z = 0; z < map.height; z += 5) {
      at(x, z, true);
      let last;
      for (let j = 0; j <= divisions; j++) {
        const row = [];
        for (let i = 0; i <= divisions; i++) {
          const rim = !i || !j || i === divisions || j === divisions;
          const u = x - 0.5 + (5 * i) / divisions + (rim ? 0 : range(-0.034, 0.034));
          const v = z - 0.5 + (5 * j) / divisions + (rim ? 0 : range(-0.034, 0.034));
          row.push(point(u, 0.013, v, soil(u, v)));
        }
        if (last) seam(last, row, false);
        last = row;
      }
    }
  // Cap the shallow drop to the compiler's apron without extending the
  // ground over either of the two neighbouring map packs.
  for (const side of [-0.5, map.width - 0.5])
    for (let z = 0; z < map.height; z += 5) {
      at(side, z, true);
      let last;
      for (let i = 0; i <= divisions; i++) {
        const v = z - 0.5 + (5 * i) / divisions,
          hue = soil(side, v);
        const row = [point(side, -0.079, v, hue, 0.49), point(side, 0.013, v, hue)];
        if (last) side > 0 ? seam(row, last, false) : seam(last, row, false);
        last = row;
      }
    }
  // Worn chips of sandstone on the lane edges and wind-sorted lapilli on
  // the surrounding ash. Use one shallow side and a bright exposed crown.
  function chip(x, y, z, r, c, angle, height = 0.26) {
    const u = cos(angle),
      v = sin(angle),
      n = r > 0.09 ? 8 : 5;
    const aspect = range(0.37, 0.82),
      rim = [],
      face = [];
    for (let j = 0; j < n; j++) {
      const a = (j * tau) / n,
        size = range(0.82, 1.12) * r;
      const dx = size * (cos(a) * u - sin(a) * v * aspect);
      const dz = size * (cos(a) * v + sin(a) * u * aspect);
      rim.push(point(x + dx, y - 0.004, z + dz, c, 0.49));
      face.push(point(x + 0.76 * dx + 0.07 * r, y + height * r, z + 0.76 * dz, c, 0.98 + 0.13 * cos(a)));
    }
    seam(rim, face);
    const center = point(x, y + 1.09 * height * r, z, c, 1.063);
    for (let i = 0; i < n; i++) tri(center, face[(i + 1) % n], face[i]);
  }
  for (let i = 0; i < 780; i++) {
    const x = range(-0.18, 19.18),
      z = range(5.13, 19.17);
    const d = road(x, z);
    if (map.solid(Math.round(x), Math.round(z)) || impact(x, z) < 1.62 || (d < -0.26 && random() < 0.79))
      continue;
    at(x, z, true);
    const color =
      d < 0.16
        ? pick([0xffdfa4, 0xda9d6d, 0xf2bb79, 0xcd9167])
        : pick([0xb48f77, 0x8e736b, 0xdfb692, 0xd7b69a, 0xffd3a0]);
    const size = range(0.035, 0.112) * (abs(d) < 0.18 ? 1.35 : 0.84);
    for (let j = 0; j < 3; j++)
      chip(x + 0.113 * j, 0.014, z + range(-0.12, 0.12), size / (1 + j * 0.62), color, range(-0.44, 0.24));
  }

  // A collapsed lip, exposed dark inner wall and thin fan of ejecta.
  // All nine cells are passable, including the hidden item at the centre.
  function crater() {
    at(2, 15, true);
    const count = 96;
    const drift = (a) => 1 + 0.041 * sin(3 * a) + 0.05 * cos(7 * a) + 0.02 * sin(17 * a);
    const fracture = (a) =>
      (0.61 + 0.24 * sin(5 * a + 1.3) + 0.15 * cos(11 * a)) *
      (0.35 + 0.65 * smooth(abs(cos(3 * a + 0.4)), 0, 0.3));
    const core = point(2, 0.02, 15, 0x94737c);
    let previous;
    for (const [r, h, c] of [
      [0.32, 0.003, 0xab827a],
      [0.49, 0.008, 0x775665],
      [0.64, 0.022, 0x292639],
      [0.75, 0.109, 0x353750],
      [0.88, 0.155, 0x846672],
      [0.97, 0.161, 0xffc893],
      [1.06, 0.096, 0xe7a86e],
      [1.24, 0.037, 0x896059],
      [1.41, 0.012, 0x9a7166],
      [1.56, -0.016, null],
    ]) {
      const ring = loop(count, (a) => {
        const f = fracture(a),
          l = r * drift(a) * range(0.983, 1.017);
        const x = 2 + l * cos(a),
          z = 15 + l * sin(a);
        const mineral = 0.81 + 0.38 * f + 0.19 * cos(a * 13 + r * 3);
        // Vitrified facets along the inner lip and dark radial splits in
        // the ejecta. Use the existing fracture field to break the crest.
        let tint = c ?? soil(x, z);
        if (r >= 0.64 && r <= 0.88) {
          const sheen = smooth(cos(9 * a + 3 * r) + 0.5 * sin(21 * a), 0.46, 1.42);
          tint = mix(c, 0x78b5b4, sheen * (r === 0.75 ? 0.88 : 0.29));
        }
        if (r >= 0.88 && r <= 1.41) tint = mix(tint, 0x403344, 0.86 * (1 - smooth(f, 0.14, 0.41)));
        return point(x, 0.019 + h * f, z, tint, c ? (r < 0.6 ? 0.94 : mineral) + random() * 0.16 : 1);
      });
      if (previous) seam(previous, ring);
      else for (let j = 0; j < count; j++) tri(core, ring[(j + 1) % count], ring[j]);
      previous = ring;
    }
    for (let i = 0; i < 46; i++) {
      const a = i * 2.4,
        l = drift(a),
        f = fracture(a);
      const u = cos(a),
        v = sin(a),
        r = range(0.77, 1.07) * l;
      const size = range(0.064, 0.229) * (0.47 + f);
      chip(
        2 + r * u,
        0.021 + 0.124 * f,
        15 + r * v,
        size,
        pick([0x77586a, 0xba7966, 0xefbc8f, 0x433848]),
        a + 1.53,
        0.45,
      );
      for (let j = 0; j < 4; j++) {
        const t = (1.21 + j * 0.16) * l;
        chip(
          2 + t * u + range(-0.06, 0.06),
          0.021,
          15 + t * v,
          range(0.038, 0.155) / (1 + j * 0.36),
          pick([0x866466, 0x9a7368, 0xaf7d65, 0x725960]),
          a,
          0.44,
        );
      }
      const s = range(0.17, 0.63);
      chip(2 + s * u, 0.021, 15 + s * v, range(0.022, 0.074), pick([0x584756, 0x806271, 0xb18373]), a);
    }
  }
  crater();

  function heart(x, y, z, r) {
    const shape = new T.Shape();
    shape.moveTo(0, 0.42);
    shape.bezierCurveTo(-0.44, 1.14, -1.36, 0.52, -0.74, -0.21);
    shape.quadraticCurveTo(-0.49, -0.53, 0, -0.91);
    shape.quadraticCurveTo(0.49, -0.53, 0.74, -0.21);
    shape.bezierCurveTo(1.36, 0.52, 0.44, 1.14, 0, 0.42);
    // Roll the dark enamel edge up to a convex, coral face.
    const peak = point(x, y, z + 0.21 * r, 0xff5648);
    let edge, face;
    for (const { x: u, y: v } of shape.getPoints(6)) {
      const a = point(x + r * u, y + r * v, z, 0x9d2840);
      const b = point(x + 0.9 * r * u, y + 0.9 * r * v, z + 0.14 * r, 0xf03642, 1 + 0.32 * v);
      if (edge !== undefined) {
        quad(edge, a, b, face);
        tri(peak, face, b);
      }
      edge = a;
      face = b;
    }
    bud(x - 0.49 * r, y + 0.46 * r, z + 0.17 * r, 0.158 * r, 0.073 * r, 0.05 * r, pearl);
  }
  function satchel(x, y, z) {
    cord(
      [
        [-0.12, 0.07],
        [-0.12, 0.16],
        [-0.07, 0.22],
        [0.07, 0.22],
        [0.12, 0.16],
        [0.12, 0.07],
      ].map(([u, v]) => [x + u, y + v, z + 0.032]),
      0.032,
      navy,
      8,
    );
    trim(x, y - 0.06, z + 0.036, 0.47, 0.31, 0.09, sea, 0.04);
    trim(x, y + 0.024, z + 0.081, 0.46, 0.125, 0.047, navy, 0.022);
    trim(x, y - 0.034, z + 0.108, 0.424, 0.032, 0.026, brass);
    disc(x, y - 0.034, z + 0.128, 0.045, 0.028, honey, 12);
  }
  // Tip the faces of the eave signs towards the high field camera.
  function tipFace(start, y, z, angle) {
    const p = patch.xyz;
    for (let i = start; i < p.length; i += 3) {
      const v = p[i + 1] - y,
        w = p[i + 2] - z;
      p[i + 1] = y + v * cos(angle) + w * sin(angle);
      p[i + 2] = z + w * cos(angle) - v * sin(angle);
    }
  }
  function crest(x, y, z, r, color, center) {
    const start = patch.xyz.length;
    disc(x, y, z, r, 0.104, ink, 32);
    disc(x, y, z + 0.052, r * 0.87, 0.05, pearl, 32);
    hoop(x, y, z + 0.078, 0.86 * r, 0.052 * r, gold);
    if (center) heart(x, y, z + 0.077, 0.68 * r);
    else if (center === false) satchel(x, y, z + 0.077);
    else {
      // Matching prize stars on the tent and its notice board.
      const peak = point(x, y, z + 0.077 + 0.24 * r, honey);
      const rim = loop(10, (a, i) => {
        const d = r * (i % 2 ? 0.34 : 0.74);
        return point(x - d * sin(a), y + d * cos(a), z + 0.078, i % 2 ? brass : color);
      });
      for (let i = 0; i < 10; i++) tri(peak, rim[i], rim[(i + 1) % 10]);
    }
    tipFace(start, y, z, 0.29);
  }
  function lamp(x, y, z) {
    turn(
      x,
      y,
      z,
      0.115,
      0.23,
      0.115,
      [
        [-1, 0.36, coffee],
        [-0.72, 1, brass],
        [-0.64, 0.86, gold],
        [0.43, 1, pearl],
        [0.59, 1.17, brass],
        [0.68, 1.19, pine],
        [0.98, 0.35, sea],
      ],
      8,
    );
    bud(x, y + 0.255, z, 0.047, 0.055, 0.047, gold);
    for (const s of sides)
      rod([x + s * 0.081, y - 0.16, z + 0.053], [x + s * 0.093, y + 0.12, z + 0.061], 0.01, brass, 4);
  }
  function sill(x, z, w, y, c) {
    trim(x, y, z, w, 0.186, 0.29, clay, 0.036, 0.046);
    trim(x, y + 0.07, z, w + 0.056, 0.068, 0.355, 0xdb8053, 0.017, 0.054);
    for (let i = 0; i < w * 6; i++) {
      const u = x - w / 2 + 0.09 + 0.161 * i;
      tuft(u, y + 0.086, z + range(-0.067, 0.056), range(0.14, 0.237), 7);
      bud(u, y + range(0.23, 0.31), z + range(0.046, 0.123), 0.064, 0.055, 0.065, i % 3 ? c : pearl, 5);
    }
  }
  function window(x, y, z, w, h, frame, light) {
    trim(x, y, z, w + 0.12, h + 0.135, 0.113, frame);
    trim(x, y, z + 0.058, w + 0.023, h + 0.024, 0.064, ink);
    const g = z + 0.094;
    quad(
      point(x - w / 2, y - h / 2, g, light),
      point(x + w / 2, y - h / 2, g, light),
      point(x + w / 2, y + h / 2, g, sea),
      point(x - w / 2, y + h / 2, g, navy),
    );
    for (const u of [-0.32, 0.06])
      rod([x + w * u, y + 0.04, g + 0.008], [x + w * (u + 0.186), y + 0.296 * h, g + 0.008], 0.016, ice, 4);
    trim(x, y, g + 0.008, 0.046, h, 0.052, cream);
    trim(x, y + h * 0.133, g + 0.014, w, 0.046, 0.051, cream);
    trim(x, y - h * 0.5, z + 0.063, w + 0.19, 0.093, 0.198, frame);
  }
  function doors(x, z, c) {
    trim(x, 0.957, z, 1.258, 1.91, 0.185, cream, 0.042);
    trim(x, 0.94, z + 0.097, 1.123, 1.824, 0.092, ink);
    for (const s of sides) {
      const u = x + s * 0.26;
      trim(u, 0.969, z + 0.144, 0.492, 1.682, 0.05, c);
      trim(u, 1.286, z + 0.172, 0.399, 0.867, 0.037, navy);
      trim(u, 1.28, z + 0.195, 0.339, 0.784, 0.034, sky);
      trim(u, 1.554, z + 0.211, 0.347, 0.186, 0.038, 0x4486a5);
      trim(u, 0.467, z + 0.169, 0.39, 0.48, 0.039, ink);
      trim(u, 0.467, z + 0.188, 0.342, 0.427, 0.031, c);
      trim(x + s * 0.106, 0.906, z + 0.235, 0.046, 0.321, 0.067, honey);
    }
    trim(x, 0.059, z + 0.22, 1.53, 0.112, 0.52, 0xc68a63, 0.026, 0.114);
    trim(x, 0.098, z + 0.135, 1.351, 0.108, 0.393, cream, 0.025, 0.076);
    for (let i = 0; i < 3; i++) trim(x, 0.157, z + 0.14 + i * 0.069, 1.066, 0.016, 0.03, brass);
  }

  // The two pairs of north-facing sign triggers are one physical plaque
  // apiece. Raised strokes keep the short names readable at oblique angles.
  function enamel(x, y, z, center) {
    const start = patch.xyz.length;
    const c = center ? wine : navy;
    trim(x, y, z, 1.436, 0.463, 0.108, c, 0.042);
    trim(x, y, z + 0.061, 1.364, 0.385, 0.058, cream);
    if (center) heart(x, y + 0.014, z + 0.09, 0.191);
    else {
      const strokes = [
        [
          [-4, -1],
          [-4, 1],
          [-3.21, 0.06],
          [-2.42, 1],
          [-2.42, -1],
        ],
        [
          [-1.95, -1],
          [-1.2, 1],
          [-0.99, 1],
          [-0.31, -1],
        ],
        [
          [-1.66, -0.34],
          [-0.56, -0.34],
        ],
        [
          [0.28, -1],
          [0.28, 1],
          [1.38, 1],
          [1.72, 0.66],
          [1.72, 0.22],
          [1.39, -0.1],
          [0.28, -0.1],
        ],
        [
          [0.97, -0.1],
          [1.75, -1],
        ],
        [
          [2.28, 1],
          [4, 1],
        ],
        [
          [3.14, 1],
          [3.14, -1],
        ],
      ];
      const pos = ([a, b]) => [x + a * 0.131, y + 0.115 * b, z + 0.102];
      for (const stroke of strokes) cord(stroke.map(pos), 0.024, c, 6);
    }
    for (const s of sides) disc(x + s * 0.622, y, z + 0.094, 0.027, 0.032, brass, 8);
    tipFace(start, y, z, 0.42);
  }
  function civic(x, z, center) {
    const cx = x + 0.5,
      mid = z - 1.014;
    // The Center has a fourth solid row behind it. The Mart has only three.
    const inset = center ? -0.777 : 0.482;
    const core = mid + inset / 2;
    const c = center ? 0xe74241 : 0x238dca,
      shadow = center ? wine : navy;
    at(cx, mid);
    trim(cx, 0.118, center ? core : mid, 3.962, 0.29, 2.704 - min(0, inset), slate, 0.076, 0.26);
    trim(cx, 1.02, core, 3.806, 1.872, 2.51 - inset, cream, 0.081, 0.31);
    trim(cx, 0.314, core, 3.89, 0.373, 2.58 - inset, shadow, 0.07, 0.26);
    trim(cx, 0.49, core, 3.903, 0.082, 2.61 - inset, brass, 0.023, 0.256);
    trim(cx, 1.886, core, 4.015, 0.286, 2.82 - inset, ink, 0.071, 0.39);
    trim(cx, 2.022, core, 4.12, 0.273, 2.971 - inset, c, 0.09, 0.393);
    trim(cx, 2.081, core, 4.132, 0.06, 2.988 - inset, cream, 0.017, 0.397);
    // A bowed standing-seam shell. Kick the rear eave inward so a player
    // walking the narrow strip immediately behind the Mart stays visible.
    const roof = (t, u, dy = 0) => {
      const k = cos((u * PI) / 2),
        curve = cos((t * PI) / 2);
      return [
        cx + 1.976 * t * (0.904 + 0.096 * k),
        2.074 + (0.83 * curve + 0.087) * (0.37 + 0.63 * k) + dy,
        core + ((u > 0 ? 1.466 : 1.407) - inset / 2) * u * (0.91 + 0.09 * curve),
      ];
    };
    for (let i = 0; i < 14; i++) {
      const t = i / 7 - 1,
        hue = mix(c, center ? apricot : sky, i % 2 ? 0.025 : 0.156);
      let prev;
      for (let j = 0; j <= 4; j++) {
        const v = t + j / 28;
        const row = Array.from({ length: 11 }, (_, m) =>
          point(...roof(v, m / 5 - 1, 0.024 * sin((j * PI) / 4)), hue, j === 0 || j === 4 ? 0.78 : 1),
        );
        if (prev) seam(row, prev, false);
        prev = row;
      }
      if (i)
        cord(
          Array.from({ length: 11 }, (_, m) => roof(t, m / 5 - 1, 0.023)),
          0.023,
          c,
          5,
        );
      for (const s of sides) {
        const a = roof(t, s),
          b = roof(t + 1 / 7, s);
        const wall = (p) => point(p[0], 2.054, p[2], shadow);
        const pts = [wall(a), wall(b), point(...b, c), point(...a, c)];
        quad(...(s === 1 ? pts : pts.reverse()));
      }
    }
    for (const s of sides) {
      cord(
        Array.from({ length: 29 }, (_, i) => roof(i / 14 - 1, s)),
        0.047,
        shadow,
        7,
      );
      // Flush vents and a ceramic cap at each end of the roof.
      for (let j = -2; j <= 2; j++) {
        const t = 0.83 * s,
          u = j * 0.156;
        cord([roof(t, u - 0.052, 0.015), roof(t, u, 0.018), roof(t, u + 0.052, 0.015)], 0.035, shadow, 5);
      }
      cord(
        Array.from({ length: 11 }, (_, j) => roof(s * 0.872, j / 5 - 1, 0.038)),
        0.038,
        cream,
      );
    }
    for (const s of sides) {
      for (let j = 0; j < 3; j++) {
        const u = cx + 1.913 * s,
          v = core + (j - 1) * (0.6 - inset * 0.17);
        trim(u, 1.145, v, 0.065, 1.036, 0.548, shadow);
        trim(u + 0.033 * s, 1.136, v, 0.045, 0.902, 0.431, sky);
        trim(u + 0.054 * s, 1.317, v, 0.046, 0.044, 0.45, cream);
      }
    }
    for (const dx of [-0.978, 0.97, 1.722]) {
      const right = dx > 0;
      window(
        x + dx,
        right ? 1.053 : 1.185,
        z + 0.24,
        right ? 0.57 : 0.526,
        right ? 0.621 : 0.949,
        shadow,
        ice,
      );
      sill(x + dx, z + 0.37, 0.611, 0.608, right ? 0xff8864 : honey);
    }
    doors(x, z + 0.246, c);
    trim(x, 1.92, z + 0.423, 1.476, 0.185, 0.553, c, 0.059, 0.126);
    trim(x, 1.851, z + 0.486, 1.33, 0.06, 0.422, honey);
    crest(x, 2.462, z + 0.582, 0.468, c, center);
    enamel(x + 1.351, 2.245, z + 0.542, center);
    for (let i = 0; i < 9; i++) {
      const a = x + 0.714 + i * 0.162;
      trim(a, 1.908, z + 0.478, 0.164, 0.113, 0.402, i % 2 ? cream : c);
      bud(a, 1.864, z + 0.652, 0.083, 0.087, 0.06, i % 2 ? cream : c);
    }
  }

  // Cozmo's small copper observatory occupies the two raised tiles on
  // the east end of his roof. The instrument looks out over the impact.
  function lookout(x, z) {
    const patina = 0x3b968b;
    turn(
      x,
      2.65,
      z,
      0.604,
      1,
      0.542,
      [
        [-0.51, 1, wood],
        [0.19, 1, cedar],
        [0.22, 1.09, coffee],
        [0.32, 1.09, brass],
        [0.34, 0.92, pine],
        [0.55, 0.91, sea],
        [0.74, 0.77, patina],
        [0.91, 0.46, mint],
        [0.94, 0.24, pine],
        [0.97, 0.21, gold],
      ],
      24,
    );
    for (let j = 0; j < 10; j++) {
      const a = (tau * j) / 10;
      cord(
        [
          [0.34, 0.94],
          [0.55, 0.93],
          [0.74, 0.79],
          [0.91, 0.48],
          [0.964, 0.21],
        ].map(([h, r]) => [x + 0.605 * r * cos(a), 2.65 + h, z + 0.544 * r * sin(a)]),
        0.019,
        brass,
        5,
      );
    }
    const lens = (t) => [x - 0.81 * t, 3.106 + 0.501 * t, z + 0.39 * t];
    for (const [a, b, r, c] of [
      [0.32, 0.68, 0.14, ink],
      [0.55, 0.61, 0.174, gold],
      [0.66, 1.1, 0.182, brass],
      [0.76, 0.827, 0.198, honey],
      [1.02, 1.23, 0.214, navy],
      [1.17, 1.26, 0.221, gold],
      [1.25, 1.27, 0.183, ink],
      [1.265, 1.29, 0.135, 0x489eb9],
    ])
      rod(lens(a), lens(b), r, c, 14);
    const [u, y, v] = lens(1.293);
    bud(u + 0.027, y + 0.065, v + 0.033, 0.033, 0.033, 0.033, pearl);
  }
  function cottage(x, z, cozmo) {
    const cx = x + 0.5,
      inset = cozmo ? 0.316 : -0.734;
    const mid = z - 1.054 + inset / 2;
    const siding = cozmo ? 0x93aa73 : 0xabc879;
    at(cx, mid);
    trim(cx, 0.18, cozmo ? z - 1.054 : mid, 3.854, 0.39, 2.66 - min(0, inset), slate, 0.044, 0.16);
    trim(cx, 1.104, mid, 3.76, 1.754, 2.544 - inset, siding, 0.084, 0.14);
    for (let j = 0; j < 13; j++) {
      const u = cx + (j - 6) * 0.28;
      trim(u, 0.221, z + 0.245, 0.268, range(0.28, 0.37), 0.21, pick([0xa9826a, 0xb1987b, 0x8e7068]), 0.046);
      trim(u, 1.076, z + 0.222, 0.025, 1.45, 0.025, 0x648761);
    }
    for (const s of sides) {
      const u = cx + s * 1.797;
      trim(u, 1.018, z + 0.19, 0.169, 1.923, 0.214, wood);
      trim(u, 0.286, z + 0.19, 0.202, 0.204, 0.251, brass);
      for (const v of [-1.08, 0, 1.08])
        trim(cx + 1.872 * s, 1.043, mid + v * (1 - inset * 0.5), 0.119, 1.742, 0.143, wood);
      rod([u, 1.41, z + 0.288], [u - s * 0.426, 1.901, z + 0.288], 0.076, cedar);
      const start = patch.xyz.length;
      window(0, 1.116, 0, 0.874, 0.823, wood, sky);
      const p = patch.xyz;
      for (let i = start; i < p.length; i += 3) {
        const local = p[i];
        p[i] = cx + s * (1.879 + p[i + 2]);
        p[i + 2] = mid - s * local;
      }
      // Gable end infill and curved bargeboards.
      const verge = cx + 1.859 * s,
        eave = 1.326 - inset / 2;
      tri(
        point(verge, 1.82, mid + s * eave, siding),
        point(verge, 2.99, mid, cream),
        point(verge, 1.82, mid - s * eave, siding),
      );
    }
    trim(cx, 1.873, mid, 4.087, 0.221, 2.924 - inset, coffee, 0.04);
    trim(cx, 1.952, mid, 4.159, 0.121, 2.988 - inset, cedar);
    for (let j = 0; j < 11; j++) trim(cx + (j - 5) * 0.375, 1.836, z + 0.403, 0.12, 0.16, 0.293, brass);

    // Shallow, overlapping half-round pantiles. The rows sweep up at
    // the verges, with a separate shadow under each rolled clay nose.
    for (const s of sides) {
      const roof = (u, t, lip = 0) => [
        cx + u,
        2.949 - 1.116 * t + 0.17 * t * t + 0.081 * (u / 2.07) ** 6 + lip,
        mid + s * (1.467 - inset / 2) * t,
      ];
      for (let j = 0; j < 4; j++) {
        const t = j / 4;
        let previous;
        for (let i = 0; i <= 72; i++) {
          const u = (i - 36) * 0.0575;
          const ridge = 0.068 * (0.5 + 0.5 * cos((i * PI) / 2));
          // Powder catches in the lee of the rolls and below the dome.
          const dust = (v) => {
            const curl = sin(2.7 * u + 4 * v + cx) + 0.43 * sin(6 * u - 7 * v);
            const lee = cozmo ? exp(-2 * ((u - 0.8 + v) ** 2 + v * v)) : 0;
            return smooth(0.81 - v + 0.23 * curl + 0.48 * lee - 3 * ridge, 0.13, 1.04);
          };
          const tile = mix(clay, gold, 0.39 + 0.16 * cos(2 * floor(i / 4) + j * 5.2));
          const wash = mix(0xa18d93, 0xe5d9ce, 0.42 + 0.29 * cos(u * 5 + t));
          const color = mix(tile, wash, dust(t + 0.242));
          const row = [
            point(...roof(u, t, ridge), mix(tile, wash, dust(t)), 0.81),
            point(...roof(u, t + 0.242, ridge + 0.056), color),
            point(...roof(u, t + 0.269, ridge + 0.043), color, 1.13),
            point(...roof(u, t + 0.269, ridge - 0.033), clay, 0.69),
          ];
          if (previous) s === 1 ? seam(row, previous, false) : seam(previous, row, false);
          previous = row;
        }
      }
      for (const side of sides)
        cord(
          [0, 0.25, 0.5, 0.75, 1.027].map((t) => roof(2.045 * side, t, 0.03)),
          0.088,
          clay,
          8,
        );
    }
    rod([cx - 2.113, 3.014, mid], [cx + 2.113, 3.014, mid], 0.119, apricot, 10);
    for (let i = -5; i <= 5; i++)
      rod([cx + i * 0.412 - 0.038, 3.014, mid], [cx + i * 0.412 + 0.038, 3.014, mid], 0.136, clay, 9);
    if (cozmo) lookout(cx + 0.993, mid);

    const door = cozmo ? sea : 0x4e8a61;
    trim(x, 0.927, z + 0.263, 1.106, 1.755, 0.186, coffee);
    trim(x, 0.924, z + 0.35, 0.954, 1.706, 0.085, cream);
    for (let j = 0; j < 5; j++) trim(x + (j - 2) * 0.166, 0.918, z + 0.397, 0.163, 1.587, 0.062, door);
    for (const y of [0.29, 0.99]) trim(x, y, z + 0.433, 0.831, 0.08, 0.066, pine);
    disc(x, 1.359, z + 0.444, 0.246, 0.077, coffee);
    disc(x, 1.359, z + 0.478, 0.188, 0.03, sky);
    hoop(x, 1.359, z + 0.503, 0.193, 0.026, honey);
    trim(x + 0.266, 0.756, z + 0.437, 0.094, 0.255, 0.056, brass);
    bud(x + 0.266, 0.799, z + 0.504, 0.064, 0.064, 0.073, gold);
    trim(x, 0.047, z + 0.439, 1.36, 0.108, 0.496, 0xbf987b, 0.035, 0.104);
    window(x + 1.055, 1.165, z + 0.238, 1.014, 0.811, wood, 0xffde8e);
    for (const s of sides) {
      const u = x + 1.055 + 0.692 * s;
      trim(u, 1.155, z + 0.278, 0.221, 0.967, 0.091, pine);
      for (let i = 0; i < 6; i++) trim(u, 0.815 + i * 0.133, z + 0.326, 0.187, 0.076, 0.062, sea);
    }
    sill(x + 1.055, z + 0.366, 1.296, 0.601, cozmo ? honey : 0xff818c);
    lamp(x - 0.859, 1.376, z + 0.427);
    rod([x - 0.859, 1.68, z + 0.207], [x - 0.859, 1.68, z + 0.459], 0.043, wood);
    tuft(x - 1.062, 0, z + 0.349, 0.396);
    pumice(x - 0.873, z + 0.31, 0.233, 0.219);
  }

  function pennant(x, y, z) {
    rod([x, y, z], [x, y + 1.066, z], 0.032, brass, 8);
    bud(x, y + 1.096, z, 0.078, 0.102, 0.078, gold, 9);
    const flag = (t, u) => [
      x - t * 1.173,
      y + 0.956 - 0.379 * u * (1 - 0.64 * t) - 0.142 * t + 0.072 * sin(t * 7),
      z + 0.152 * sin(6.4 * t) + 0.035 * u * sin(t * 9),
    ];
    let prev;
    for (let i = 0; i <= 12; i++) {
      const t = i / 12;
      const row = [0, 0.23, 0.53, 0.77, 1].map((u, j) =>
        point(...flag(t, u), j === 2 ? honey : coral, 0.96 + 0.12 * sin(7 * t)),
      );
      if (prev) seam(prev, row, false);
      prev = row;
    }
    for (const u of [0, 1])
      cord(
        Array.from({ length: 13 }, (_, j) => flag(j / 12, u)),
        0.016,
        gold,
        4,
      );
  }
  function battleTent(x, z) {
    const mid = z - 1.95,
      blue = 0x4274b2;
    at(x, mid);
    turn(
      x,
      0,
      mid,
      2.398,
      1,
      2.187,
      [
        [-0.05, 0.969, ink],
        [0.094, 1, navy],
        [0.206, 1, blue],
        [0.288, 0.973, sky],
        [0.38, 0.965, navy],
        [0.48, 0.96, blue],
        [1.742, 0.923, ice],
        [1.91, 0.973, ink],
      ],
      48,
    );
    // Gores bulge between sewn seams. The radial bands pull all the way
    // down to paired anchors on either side of the entrance.
    const shell = [
      [2.37, 0.15],
      [2.36, 0.61],
      [2.32, 1.72],
      [2.441, 1.963],
      [2.477, 2.104],
      [2.386, 2.436],
      [2.14, 2.867],
      [1.772, 3.185],
      [1.289, 3.412],
      [0.879, 3.579],
      [0.74, 3.725],
    ];
    const polar = (a, r, h) => [x + r * cos(a), h, mid + 0.909 * r * sin(a)];
    for (let i = 0; i < 16; i++) {
      const angle = ((i + 0.5) * tau) / 16;
      const stripe = i % 2 === 0 ? 0xffebcd : 0xf5d4a6;
      let previous;
      for (let j = 0; j <= 6; j++) {
        const u = j / 6,
          a = angle + ((u - 0.5) * tau) / 16,
          swell = sin(PI * u);
        const row = [4, 5, 6, 7, 8, 9, 10].map((k) => {
          const [r, h] = shell[k];
          return point(...polar(a, r * (1 + 0.024 * swell), h + 0.04 * swell), stripe, 0.8 + 0.24 * swell);
        });
        const fringe = [
          point(...polar(a, 2.43, 1.83 - 0.171 * swell), gold),
          point(...polar(a, 2.459, 1.878 - 0.171 * swell), honey),
          point(...polar(a, 2.468, 1.914 - 0.171 * swell), wine),
          point(...polar(a, 2.481, 2.03), coral),
          point(...polar(a, 2.493, 2.12 + 0.042 * swell), apricot),
        ];
        if (previous) {
          seam(row, previous.row, false);
          seam(fringe, previous.fringe, false);
        }
        previous = { row, fringe };
      }
      const joint = angle - PI / 16;
      cord(
        shell.slice(4).map(([r, h]) => polar(joint, r + 0.024, h + 0.017)),
        0.024,
        gold,
        5,
      );
      if (i === 3 || i === 4) continue;
      const spec = (t, h, r, color) => point(...polar(angle + t, r, h), color);
      for (const [w, low, hi, r, color, tint] of [
        [0.141, 0.548, 1.643, 2.313, navy, ink],
        [0.12, 0.636, 1.561, 2.332, sky, blue],
      ]) {
        quad(spec(-w, low, r, color), spec(-w, hi, r, tint), spec(w, hi, r, tint), spec(w, low, r, color));
      }
      rod(polar(angle, 2.348, 0.641), polar(angle, 2.348, 1.58), 0.023, cream, 5);
      if (angle > PI) continue;
      bud(...polar(angle, 2.466, 1.724), 0.061, 0.083, 0.061, gold);
    }
    for (let i = 0; i < 8; i++) {
      const a = ((i + 0.5) * PI) / 4;
      let prev;
      for (let j = 0; j <= 8; j++) {
        const u = j / 8;
        const row = shell.map(([radius, h], k) => {
          const lift = sin(u * PI) * 0.083 + 0.049,
            r = radius + lift * (1 - k / 11);
          return point(
            ...polar(a + 0.314 * (u - 0.5), r, h + (lift * k) / 10),
            j === 0 || j === 8 ? wine : j === 1 || j === 7 ? apricot : coral,
            0.81 + 0.232 * sin(PI * u),
          );
        });
        if (prev) seam(row, prev, false);
        prev = row;
      }
      for (const s of sides)
        cord(
          shell.map(([r, h], k) => polar(a + s * 0.151, r + 0.062 * (1 - k / 11), h + (0.058 * k) / 10)),
          0.033,
          wine,
        );
      const [u, , v] = polar(a, 2.38, 0);
      turn(
        u,
        0,
        v,
        0.227,
        1,
        0.227,
        [
          [0, 1, ink],
          [0.216, 1, navy],
          [0.267, 0.85, gold],
        ],
        10,
      );
    }
    turn(
      x,
      3.64,
      mid,
      0.803,
      1,
      0.758,
      [
        [-0.021, 0.97, navy],
        [0.104, 1.023, blue],
        [0.16, 1, sky],
        [0.237, 0.899, navy],
        [0.278, 0.856, gold],
        [0.304, 0.71, cream],
        [0.41, 0.433, sky],
        [0.429, 0.187, sea],
      ],
      32,
    );
    for (let i = 0; i < 12; i++) {
      const a = (i * tau) / 12;
      cord(
        [
          [0.733, 3.894],
          [0.56, 3.959],
          [0.345, 4.061],
          [0.127, 4.075],
        ].map(([r, y]) => [x + r * cos(a), y, mid + 0.942 * r * sin(a)]),
        0.021,
        cream,
        5,
      );
    }
    turn(x, 4.055, mid, 0.189, 0.116, 0.189, [
      [0, 1, navy],
      [0.67, 0.82, blue],
      [1, 0.44, gold],
    ]);
    pennant(x, 4.051, mid);
    for (const s of sides) {
      const u = x + 2.04 * s,
        v = z - 4.045;
      turn(u, 0, v, 0.396, 1, 0.354, [
        [-0.05, 0.92, slate],
        [0.29, 1, wood],
        [0.353, 0.84, brass],
      ]);
      rod([u, 0.318, v], [u, 0.679, v], 0.082, coffee, 8);
      cord(
        [
          [u, 0.521, v],
          [x + 1.801 * s, 1.26, mid - 1.818],
          [x + 1.709 * s, 2.231, mid - 1.565],
        ],
        0.034,
        honey,
      );
    }

    trim(x, 0.952, z + 0.093, 1.649, 1.931, 0.404, navy, 0.055);
    doors(x, z + 0.301, blue);
    for (const s of sides) {
      const u = x + s * 0.809;
      turn(
        u,
        0,
        z + 0.321,
        0.226,
        1,
        0.194,
        [
          [0.09, 1, wine],
          [0.219, 0.981, coral],
          [0.916, 0.466, apricot, 1, s * 0.452],
          [1.526, 0.884, coral, 1, s * 0.217],
          [1.989, 1.22, wine, 1, -s * 0.454],
        ],
        12,
      );
      bud(u + s * 0.079, 0.898, z + 0.417, 0.164, 0.087, 0.14, gold);
      lamp(x + s * 1.312, 1.121, z - 0.064);
      cord(
        [
          [x + s * 1.32, 1.628, z - 0.318],
          [x + s * 1.32, 1.592, z - 0.064],
          [x + s * 1.312, 1.345, z - 0.064],
        ],
        0.031,
        ink,
      );
    }
    const arch = Array.from({ length: 21 }, (_, j) => {
      const t = (j * PI) / 20;
      return [x + 0.965 * cos(t), 1.748 + 0.592 * sin(t), z + 0.438];
    });
    cord(arch, 0.158, ink, 9);
    cord(
      arch.map(([u, y, v]) => [u, y, v + 0.114]),
      0.093,
      gold,
      8,
    );
    // Rounded triangular shield on the portico.
    const shield = loop(36, (a) => {
      const r = 0.677 - 0.088 * sin(3 * a);
      return [x + r * cos(a), 2.861 + r * sin(a), z + 0.475];
    });
    cap(
      shield.map((p) => point(...p, blue)),
      false,
    );
    cord(shield, 0.079, cream, 8, true);
    crest(x, 2.861, z + 0.587, 0.386, coral);
    for (const s of sides) disc(x + s * 0.433, 2.577, z + 0.494, 0.064, 0.056, honey);
  }

  for (const { x, z, to } of map.warps) {
    buildings.push([x, z]);
    if (to === "5.1") battleTent(x, z);
    else if (to === "5.4" || to === "5.0") civic(x, z, to === "5.4");
    else cottage(x, z, to === "5.6");
  }

  // The three freestanding boards carry relief emblems: a Heart Scale,
  // the Battle Tent and a falling star. Only metatile 003 is a post.
  function notice(x, z) {
    at(x, z);
    const accent = x === 6 ? coral : x === 3 ? 0xe26f78 : sea;
    for (const s of sides) {
      trim(x + s * 0.298, 0.349, z, 0.117, 0.699, 0.124, wood);
      trim(x + s * 0.298, 0.11, z, 0.168, 0.166, 0.183, slate);
    }
    const start = patch.xyz.length;
    trim(x, 0.767, z, 0.976, 0.694, 0.167, coffee, 0.044);
    trim(x, 0.767, z + 0.08, 0.877, 0.595, 0.067, cream);
    trim(x, 1.129, z, 1.043, 0.117, 0.262, sea, 0.042);
    trim(x, 1.183, z, 0.899, 0.048, 0.169, mint);
    for (const s of sides) {
      disc(x + s * 0.368, 0.98, z + 0.12, 0.022, 0.028, brass, 7);
      trim(x + s * 0.284, 0.784, z + 0.12, 0.145, 0.034, 0.026, accent);
    }
    for (const [h, w] of [
      [0.612, 0.662],
      [0.544, 0.503],
    ])
      trim(x, h, z + 0.12, w, 0.03, 0.026, brass);
    if (x === 3) {
      for (const s of sides) disc(x + s * 0.076, 0.916, z + 0.134, 0.093, 0.045, accent, 12);
      tri(
        point(x, 0.695, z + 0.166, wine),
        point(x + 0.151, 0.888, z + 0.166, accent),
        point(x - 0.151, 0.888, z + 0.166, accent),
      );
      disc(x - 0.073, 0.956, z + 0.159, 0.023, 0.014, pearl, 7);
    } else if (x === 6) {
      crest(x, 0.856, z + 0.119, 0.164, accent);
    } else {
      for (const h of [0, 0.074])
        rod([x - 0.052, 0.807 + h, z + 0.132], [x + 0.222, 0.906 + h, z + 0.132], 0.021, gold, 5);
      const o = point(x - 0.069, 0.852, z + 0.154, honey);
      const star = loop(10, (a, i) => {
        const r = i % 2 ? 0.072 : 0.166;
        return point(x - 0.069 + sin(a) * r, 0.852 + cos(a) * r, z + 0.144, brass);
      });
      for (let j = 0; j < 10; j++) tri(o, star[(j + 1) % 10], star[j]);
    }
    tipFace(start, 0.767, z, 0.206);
    tuft(x - 0.31, 0, z + 0.112, 0.246, 8);
    tuft(x + 0.332, 0, z + 0.102, 0.179, 6, true);
  }
  for (const { x, z } of map.signs) if (map.tile(x, z) === 3) notice(x, z);

  for (const x of [5, 11])
    for (const z of [6, 7]) {
      at(x, z);
      pumice(x, z, z === 6 ? 0.514 : 0.454, z === 6 ? 0.937 : 0.664, 0, true);
      const side = x === 5 ? -1 : 1;
      pumice(x + side * 0.31, z + 0.307, 0.176, 0.196);
      tuft(x - side * 0.299, 0, z + 0.286, 0.366);
      tuft(x + side * 0.344, 0, z - 0.21, 0.229, 8, true);
      if (z === 7) {
        plume(x + 0.248, z + 0.243, 0.476, 0xd87084);
        plume(x + 0.334, z + 0.224, 0.334, honey);
      }
    }
  for (const s of sides) {
    const x = 8 + s * 2.061;
    at(x, 7);
    pumice(x, 7, 0.409, 0.414);
    tuft(x - s * 0.166, 0, 7.078, 0.415);
    tuft(x + s * 0.133, 0, 7.237, 0.247, 8, true);
    lamp(x, 0.856, 7);
    rod([x, 0.19, 7], [x, 0.716, 7], 0.045, coffee);
  }

  // Rounded eroded courses of iron-rich tuff. The buttresses break at
  // the exact steps in the collision wall, leaving the apron at z=5 open.
  function bluff(x, back, front, w, h) {
    const z = (front + back) / 2,
      d = (front - back) / 2;
    at(x, z);
    const seed = random() * tau;
    const soft = (t) => Math.sign(t) * abs(t) ** 0.51;
    const levels = [
      [-0.11, 0.84, 0x613e48],
      [0.06, 1, 0x834e47],
      [0.21, 0.96, 0xa75c4b],
      [0.27, 0.922, 0x7a4647],
      [0.302, 1, 0xb76b48],
      [0.456, 0.982, 0xbf714d],
      [0.572, 0.92, 0x894539],
      [0.594, 0.945, 0xdc8b56],
      [0.667, 0.928, 0x98544a],
      [0.731, 0.994, 0xb76442],
      [0.867, 0.961, 0xd77a4d],
      [0.921, 0.928, 0x9c5442],
      [0.976, 0.985, 0xba7760],
      [1, 0.826, 0xe5c8a8],
      [1.017, 0.571, 0xc5aaa0],
    ];
    let last;
    for (const [t, scale, hue] of levels) {
      const ring = loop(16, (a) => {
        const wave = 0.57 * cos(3 * a + seed) + 0.34 * sin(7 * a + 3 * t);
        const r = scale * (0.982 + 0.048 * wave);
        const px = max(-0.49, min(19.49, x + w * (r * soft(cos(a)) + 0.04 * sin(11 * t + seed))));
        const band = sin(px * 1.7 + 5 * t + seed) + 0.52 * wave;
        const ash = smooth(t + 0.049 * band, 0.83, 1.045);
        const rock = mix(hue, 0x504156, 0.19 + 0.27 * smooth(band, -0.64, 1));
        return point(
          px,
          h * (t + 0.022 * wave + 0.037 * sin(px * 2 + t)),
          z + r * d * soft(sin(a)),
          rock.lerp(pigment(0xd5c5b9), 0.76 * ash),
          0.83 + 0.161 * wave + 0.104 * cos(a * 4),
        );
      });
      if (last) seam(last, ring);
      last = ring;
    }
    cap(last);
    // Two outcrops of jointed lava emerging through the soft cap.
    // Stagger the broken ends, with a pale bevel on the windward edge.
    if (abs(x - 11) < 0.1 || abs(x - 18) < 0.1) {
      for (const [dx, dz, size, height] of [
        [-0.53, -0.21, 0.36, 0.55],
        [-0.14, -0.38, 0.42, 1.12],
        [0.38, -0.13, 0.34, 0.79],
        [-0.23, 0.18, 0.31, 0.38],
        [0.23, 0.29, 0.22, 0.26],
      ]) {
        const rise = height * (x < 14 ? 0.72 : 1);
        let prior;
        for (const [t, r, c] of [
          [-0.45, 1, ink],
          [0.74, 0.93, 0x57495b],
          [0.94, 0.96, 0x887483],
          [1, 0.78, 0xe6cdb0],
        ]) {
          const row = loop(6, (a) => {
            const angle = a + dx + 0.31;
            return point(
              x + (x < 14 ? -dx : dx) + r * size * cos(angle) - 0.13 * t * rise,
              h + (t < 0 ? t : rise * t) + 0.095 * sin(angle + seed + dz * 4),
              z + dz + r * size * sin(angle),
              c,
              0.8 + 0.24 * cos(angle + 1),
            );
          });
          if (prior) seam(prior, row);
          prior = row;
        }
        cap(prior);
      }
    }
    for (let i = 0; i < 7; i++) {
      const u = x + range(-0.74, 0.74) * w,
        v = z + range(-0.42, 0.63) * d;
      const size = range(0.264, 0.56);
      bud(u, h * 0.989, v, size, 0.133, size * 0.813, pick([0x9fa737, 0x83913e, 0x89a94a, 0xc4b14f]));
      tuft(u, h * 0.996, v, size, 8, i % 3 === 1);
    }
    for (let j = 0; j < 3; j++) {
      const u = x + range(-0.86, 0.86) * w;
      const v = front - range(0.02, 0.26);
      pumice(u, v, range(0.24, 0.427), range(0.337, 0.68));
      tuft(u, 0.051, v + 0.153, range(0.361, 0.498));
    }
    // Short trailing vines pick out the crevices beneath the cap.
    if (random() < 0.67) {
      const u = x + range(-0.667, 0.624) * w;
      const tip = range(0.21, 0.62);
      const position = (t) => [
        u - 0.128 * sin(t * 6),
        h * (1.016 - t * tip),
        front - 0.046 + 0.11 * sin(t * 3),
      ];
      cord([position(0), position(0.27), position(0.54), position(1)], 0.024, pine);
      for (let j = 0; j < 11; j++) {
        const t = j / 11,
          [px, y, pz] = position(t);
        const r = 0.137 - 0.065 * t;
        bud(
          px + (j % 2 ? 1 : -1) * r * 0.57,
          y,
          pz,
          r,
          r * 0.92,
          r * 0.53,
          pick([0x44804c, 0x428853, 0x7aab42, 0xa0bf4e]),
          5,
        );
      }
    }
  }
  for (const [west, east, back, front, count] of [
    [-0.49, 10.45, 0.58, 2.47, 7],
    [10.47, 11.53, 0.56, 4.36, 1],
    [11.51, 13.48, 0.52, 4.38, 2],
    [13.5, 16.54, 1.57, 3.433, 2],
    [16.51, 19.46, 1.57, 5.344, 3],
  ]) {
    const w = (east - west) / count;
    for (let i = 0; i < count; i++) {
      const x = west + (i + 0.5) * w;
      bluff(x, back, front, w * 0.647, 3.7 + 0.53 * cos(0.703 * x) + range(-0.21, 0.34));
    }
  }
  // The short return of the upper shelf beyond the northeast escarpment.
  for (let x = 14; x < map.width; x++) {
    at(x, 0);
    pumice(x, -0.059, range(0.534, 0.662), range(0.672, 1.182));
    tuft(x - 0.143, 0.284, 0.243, range(0.433, 0.594), 9, true);
  }
  // A second, softer ridge beyond the unconnected northern edge.
  for (let j = 0; j < 9; j++) {
    const x = 0.721 + j * 2.181;
    at(x, -3);
    const height = 3.996 + 0.937 * sin(j * 2.18);
    turn(x, -0.167, -3.154, 2.057, height, 2.266, [
      [0, 1, 0x6b5760],
      [0.652, 0.926, 0xab7052],
      [0.847, 0.845, 0xd58c59],
      [0.938, 0.684, 0xdca55e],
      [0.98, 0.64, 0x847c43],
      [1, 0.48, 0xadb453],
    ]);
    if (j % 2 === 0) tree(x, -3.55 - random(), range(1.44, 1.78));
  }
  // The one tree in the two-tile gap beside the Move Relearner.
  tree(4.43, 3.191, 0.517);
  at(4.455, 3.75);
  for (const s of sides) {
    pumice(4.466 + 0.51 * s, 4.141, 0.397, 0.46);
    tuft(4.51 + 0.47 * s, 0, 4.262, 0.51, 13);
  }

  // The top halves of the southern trees are *walkable* tiles. Put their
  // trunks back on the solid ledge, with only low banks in the foreground.
  for (let z = 15; z < map.height; z++)
    for (let x = 0; x < map.width; x++) {
      if (!map.solid(x, z) || (x < 18 && z < 18)) continue;
      at(x, z);
      pumice(x, z, range(0.448, 0.572), range(0.41, 0.72));
      for (let j = 0; j < 4; j++) {
        const u = x + range(-0.36, 0.37),
          v = z + range(-0.37, 0.19);
        bud(u, 0.341, v, 0.322, range(0.162, 0.413), 0.306, pick([0x36755c, 0x75a932, 0x418541, 0x91ba46]));
        tuft(u, 0.283, v, range(0.34, 0.588), 8);
      }
    }
  for (const [x, z, size] of [
    [0.184, 19.731, 0.456],
    [2.326, 19.897, 0.443],
    [15.324, 19.984, 0.454],
    [17.918, 18.968, 0.447],
    [19.269, 16.762, 0.427],
    [18.961, 19.357, 0.719],
  ])
    tree(x, z, size);
  for (const x of [4.47, 7.88, 11.368, 14.536]) tree(x, 23.73 + 0.2 * sin(x), range(0.854, 0.973));

  // Carry the near bank over the drop to the apron. Its uneven green
  // crest frames the cottages without overlapping the last walkable row.
  const south = map.height - 0.5;
  for (let x = 0; x < map.width; x += 5) {
    at(x, south, true);
    let last;
    for (let i = 0; i <= divisions; i++) {
      const u = x - 0.5 + (5 * i) / divisions;
      const swell = 0.54 + 0.19 * sin(u * 1.716) + 0.11 * sin(u * 3.82);
      const row = [
        point(u, 0.013, south, soil(u, south)),
        point(u, 0.044, south + 0.354, 0x96bb51, 0.59 + 0.54 * swell),
        point(u, 0.41 * swell, south + 0.83, 0x799946),
        point(u, 0.71 * swell, south + 1.341, 0x719942),
        point(u, 0.62 * swell, south + 1.818, 0x498249),
        point(u, -0.074, south + 3.45, 0x387150),
      ];
      if (last) seam(row, last, false);
      last = row;
    }
    at(x, south);
    for (let j = 0; j < 33; j++) {
      const u = x + range(-0.36, 4.36),
        v = range(0.306, 1.6);
      const r = range(0.173, 0.477);
      bud(
        u,
        v * 0.266,
        south + v,
        r,
        r * 0.694,
        r * 0.875,
        pick([0x90b342, 0x759639, 0x569240, 0x4a8754]),
        6,
      );
      tuft(u, v * 0.265, south + v, r * 1.03, 7, j % 6 === 0);
    }
  }

  // Low clustered spires of fireweed and silver grass in the lee of
  // the pumice. Keep the gravel throat by each warp free of tall heads.
  const blooms = [0xffba37, 0xfff2b5, 0xff8762, 0xe781ae, 0xa78cd5];
  function bank(x, z, w, d, count, h, hue, dry = false) {
    at(x, z);
    for (let i = 0; i < count; i++) {
      const a = random() * tau,
        r = sqrt(random());
      const u = x + w * r * cos(a),
        v = z + d * r * sin(a) - 0.083 * cos(a);
      if (u < -0.455 || u > 19.44 || road(u, v) < -0.067 || impact(u, v) < 1.38) continue;
      const size = h * (1 - 0.427 * r) * range(0.63, 1.09);
      tuft(u, 0.006, v, size, 7, dry && i % 3 !== 0);
      if (i % 4 === 0 && size > 0.174) plume(u, v, size * 1.49, hue);
      else if (i % 3 === 0) flower(u + 0.056, v + 0.094, i % 2 ? hue : pearl);
    }
  }
  for (const [x, z, w, d, count, h, color, dry] of [
    [0.14, 7.21, 0.54, 0.392, 21, 0.34, 2],
    [2.119, 6.676, 0.585, 0.325, 15, 0.285, 0],
    [3.36, 7.37, 0.531, 0.287, 12, 0.297, 3],
    [4.486, 4.413, 0.927, 0.419, 29, 0.45, 3],
    [5.569, 7.569, 0.604, 0.369, 18, 0.336, 0],
    [6.408, 8.206, 0.524, 0.219, 12, 0.289, 2],
    [10.523, 7.556, 0.721, 0.44, 21, 0.364, 1],
    [11.532, 5.045, 0.704, 0.537, 20, 0.337, 4],
    [12.993, 7.597, 0.49, 0.243, 12, 0.261, 2],
    [16.39, 7.544, 0.716, 0.326, 20, 0.336, 3],
    [17.971, 5.804, 1.313, 0.475, 36, 0.421, 0, true],
    [18.989, 7.425, 0.55, 0.271, 14, 0.287, 1, true],
    [0.183, 11.208, 0.864, 0.421, 19, 0.31, 1, true],
    [2.713, 11.191, 1.708, 0.429, 38, 0.351, 2],
    [4.996, 10.974, 0.936, 0.264, 17, 0.287, 0],
    [6.692, 11.137, 0.638, 0.251, 12, 0.24, 1],
    [9.824, 11.273, 0.604, 0.284, 17, 0.321, 0],
    [10.303, 12.819, 0.276, 0.563, 13, 0.236, 1, true],
    [14.916, 11.18, 0.93, 0.452, 18, 0.316, 2],
    [17.363, 11.165, 1.457, 0.412, 37, 0.36, 0, true],
    [0.179, 14.287, 0.53, 0.881, 23, 0.329, 1, true],
    [3.062, 13.405, 0.926, 0.364, 19, 0.268, 4],
    [4.567, 15.408, 0.361, 0.738, 27, 0.36, 3],
    [5.493, 14.516, 1.02, 0.327, 21, 0.284, 2],
    [8.745, 14.777, 0.436, 0.79, 19, 0.297, 0, true],
    [8.32, 17.683, 0.796, 0.366, 19, 0.331, 0],
    [4.463, 17.946, 0.887, 0.543, 21, 0.325, 4],
    [1.556, 17.4, 1.443, 0.393, 33, 0.38, 2],
    [9.966, 15.505, 0.303, 0.767, 13, 0.225, 1, true],
    [13.422, 14.866, 0.342, 0.833, 18, 0.263, 4],
    [16.97, 15.812, 0.747, 0.422, 24, 0.336, 2],
    [18.981, 14.349, 0.662, 0.492, 21, 0.397, 1, true],
    [16.593, 17.848, 0.874, 0.404, 22, 0.384, 3],
    [13.576, 18.514, 1.337, 0.453, 28, 0.315, 0],
    [10.835, 19.149, 1.75, 0.438, 27, 0.357, 1, true],
    [6.86, 19.22, 1.879, 0.516, 31, 0.34, 2],
  ])
    bank(x, z, w, d, count, h, blooms[color], dry);

  // Stronger gusts mark the individual tufts printed in the ash tileset.
  for (let z = 0; z < map.height; z++)
    for (let x = 0; x < map.width; x++) {
      const tile = map.tile(x, z);
      if (tile !== 0x29f && tile !== 0x2a7) continue;
      at(x, z);
      for (const s of sides) tuft(x + 0.119 * s, 0.012, z + 0.045 * s, range(0.24, 0.361), 10);
      plume(x + 0.097, z, 0.412, honey);
      plume(x + 0.179, z, 0.317, cream);
    }

  // Little islands of the old road peep out of the fresh ash, a pair
  // of shallow ruts with mostly smooth sand between them.
  for (const [x, z, w, d, count] of [
    [1.326, 7.46, 0.637, 0.92, 11],
    [2.7, 9.878, 1.126, 0.471, 16],
    [4.809, 8.783, 1.341, 0.352, 17],
    [7.958, 8.206, 1.101, 0.547, 18],
    [8.55, 10.211, 1.186, 0.394, 13],
    [11.943, 9.09, 1.45, 0.417, 16],
    [14.111, 8.268, 0.963, 0.374, 14],
    [16.226, 10.164, 1.583, 0.372, 19],
    [18.392, 9.178, 0.89, 0.314, 11],
    [11.033, 12.096, 0.468, 1.197, 11],
    [12.142, 14.461, 0.352, 1.638, 19],
    [11.52, 16.972, 0.82, 0.421, 12],
    [13.678, 16.342, 1.372, 0.574, 16],
    [15.192, 15.959, 0.618, 0.452, 9],
    [6.561, 18.174, 0.973, 0.281, 11],
  ]) {
    at(x, z, true);
    const laid = [];
    for (let j = 0; j < count * 3 && laid.length < count; j++) {
      const a = random() * tau,
        t = sqrt(random()),
        r = range(0.073, 0.218);
      const u = x + t * w * cos(a),
        v = z + t * d * sin(a);
      if (road(u, v) > -0.031 || laid.some(([p, q, s]) => hypot(p - u, 1.44 * (q - v)) < 0.96 * (r + s)))
        continue;
      laid.push([u, v, r]);
      chip(
        u,
        0.012,
        v,
        r,
        pick([0xffdd9e, 0xf7c586, 0xe5aa70, 0xfad194, 0xeab379]),
        range(-0.36, 0.31),
        0.166,
      );
    }
  }
  finish();
}
