// Mossdeep • the twin lights and the launch coast
export const name = "Mossdeep City";

// Fallback outfits. Object 6 (Net Ball), the procession and Scott's presence
// are controlled by the field. Both black belts stand on tidal sand.
export const actors = {
  1: 2,
  2: 8,
  3: 4,
  4: 3,
  5: 1,
  7: 2,
  8: 7,
  9: 3,
  10: 2,
  11: 2,
  12: 2,
  13: 2,
  14: 8,
  15: 2,
  16: 8,
  17: 2,
};

// Water, beach and banks are drawn by shoreline.mjs.
// The rocket of the cartridge is drawn over water as well (0x371 to 0x38e).
export const shore = {
  kind: "beach",
  water: (map) => (x, z) => map.water(x, z) || (map.tile(x, z) >= 0x371 && map.tile(x, z) <= 0x38e),
};

export default function mossdeep(brush) {
  const { T, root, map, random, tree, flower, buildings = [] } = brush;
  const { width, height, tile, solid } = map;
  const { sin, cos, PI, sqrt, hypot, abs, max, min, floor, round, exp } = Math;
  const { smoothstep: smooth, lerp, clamp } = T.MathUtils;
  const tau = 2 * PI,
    sides = [-1, 1];
  const between = (a, b) => lerp(a, b, random());
  const jitter = (a) => between(-a, a);
  const choose = (list) => list[floor(random() * list.length)];
  const ink = 0x23314b,
    marine = 0x185074,
    lagoon = 0x138c99,
    spray = 0x89e4da;
  const pearl = 0xfff8dc,
    cream = 0xffe4ae,
    gold = 0xffbe3d,
    bronze = 0xb06534;
  const mahogany = 0x673338,
    walnut = 0x8f4835,
    cedar = 0xd07a3f;
  const coral = 0xf25131,
    berry = 0xa12e45,
    plum = 0x4b3160;
  const shade = 0x165953,
    fern = 0x428b43,
    citron = 0xaacc42;
  const palette = new Map();
  function tint(c) {
    if (c.isColor) return c;
    if (!palette.has(c)) palette.set(c, new T.Color(c));
    return palette.get(c);
  }
  const mix = (a, b, f) => tint(a).clone().lerp(tint(b), f);
  const tone = (a, f) => tint(a).clone().multiplyScalar(f);

  // Separate the non-casting surfaces from the raised silhouettes. Each
  // mesh stays local to a five-tile visibility cell in the native pack.
  const cells = new Map();
  let part;
  function at(x, z, kind = 0) {
    const key = floor((x + 0.5) / 5) + 64 * floor((z + 0.5) / 5) + 4096 * kind;
    if (!cells.has(key)) cells.set(key, { kind, xyz: [], rgb: [], indices: [] });
    part = cells.get(key);
  }
  const next = () => part.xyz.length / 3;
  function v(x, y, z, c, l = 1) {
    const { r, g, b } = tint(c);
    part.rgb.push(r * l, g * l, b * l);
    return part.xyz.push(x, y, z) / 3 - 1;
  }
  const tri = (a, b, c) => part.indices.push(a, b, c);
  const quad = (a, b, c, d) => part.indices.push(a, b, c, a, c, d);
  function stitch(a, b, n) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      quad(a + i, b + i, b + j, a + j);
    }
  }
  function cap(a, n, top = true) {
    for (let i = 1; i < n - 1; i++) {
      if (top) tri(a, a + i + 1, a + i);
      else tri(a, a + i, a + i + 1);
    }
  }
  function finish() {
    const mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
    for (const { kind, xyz, rgb, indices } of cells.values()) {
      if (!indices.length) continue;
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
      g.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
      g.setIndex(indices);
      g.computeVertexNormals();
      const m = new T.Mesh(g, mat);
      m.name = ["Mossdeep • scenery", "Mossdeep • tideland"][kind] ?? "Mossdeep • verge";
      m.userData.fieldMaterial = kind;
      m.castShadow = !kind;
      m.receiveShadow = true;
      root.add(m);
    }
    cells.clear();
  }

  // Profiles run from the underside towards the crown. A slight lateral
  // fracture keeps the tide rocks and pebbles from looking turned.
  function lathe(x, y, z, w, d, rows, n = 12, rough = 0) {
    const start = next(),
      phase = rough ? sin(x * 61 + z * 37) * PI : 0;
    for (const [h, r, c, l = 1] of rows) {
      const k = next();
      for (let j = 0; j < n; j++) {
        const a = (tau * j) / n + phase;
        const f = rough * (cos(3 * a + phase) + 0.51 * sin(5 * a + phase + h));
        v(
          x + w * r * cos(a) * (1 + f) + h * rough * cos(phase),
          y + h + rough * sin(a + phase) * h,
          z + d * r * sin(a) * (1 + f),
          c,
          l * (1 + 0.65 * f),
        );
      }
      if (k !== start) stitch(k - n, k, n);
      else if (y + h > 0) cap(k, n, false);
    }
    cap(next() - n, n);
  }
  function bead(x, y, z, w, h, d, c, n = 8) {
    lathe(
      x,
      y,
      z,
      w,
      d,
      [
        [-h, 0.33, c, 0.47],
        [-0.38 * h, 0.95, c, 0.76],
        [0.27 * h, 1, c],
        [0.81 * h, 0.65, c, 1.12],
        [h, 0.24, c, 1.19],
      ],
      n,
    );
  }
  function pebble(x, y, z, r, c, h = r * 0.47) {
    if (r < 0.12) {
      // A single ring keeps small gravel distinct after 1/768 packing.
      const a = v(x, y + h, z, c, 1.16);
      for (let j = 0; j < 6; j++) {
        const t = (tau * j) / 6 + x;
        v(x + r * cos(t), y, z + 0.71 * r * sin(t), c, 0.69);
      }
      for (let j = 0; j < 6; j++) tri(a, a + 1 + ((j + 1) % 6), a + 1 + j);
      return;
    }
    lathe(
      x,
      y,
      z,
      r,
      r * 0.79,
      [
        [-h * 0.22, 1, c, 0.5],
        [h * 0.66, 0.86, c],
        [h, 0.49, c, 1.12],
      ],
      7,
      0.136,
    );
  }
  // Shouldered enamel, joinery and stone with narrow bevels.
  function block(x, y, z, w, h, d, c, r = 0.046) {
    r = min(r, w * 0.33, d * 0.33);
    const b = min(h * 0.32, r * 0.62),
      base = next();
    for (const [dy, inset, l] of [
      [-h / 2, b, 0.56],
      [b - h / 2, 0, 0.83],
      [h / 2 - b, 0, 1],
      [h / 2, b, 1.09],
    ]) {
      const a = w / 2 - inset,
        e = d / 2 - inset,
        q = r - inset * 0.55,
        k = next();
      for (const [u, t] of [
        [a, e - q],
        [a - q, e],
        [q - a, e],
        [-a, e - q],
        [-a, q - e],
        [q - a, -e],
        [a - q, -e],
        [a, q - e],
      ])
        v(x + u, y + dy, z + t, c, l);
      if (k > base) stitch(k - 8, k, 8);
      else cap(k, 8, false);
    }
    cap(next() - 8, 8);
  }
  const samples = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
  function pipe(points, r, c, n = 6, end = 1) {
    const ps = points.map((p) => new T.Vector3(...p));
    let u = new T.Vector3(1, 0, 0);
    for (let i = 0; i < ps.length; i++) {
      const t = ps[min(ps.length - 1, i + 1)]
        .clone()
        .sub(ps[max(0, i - 1)])
        .normalize();
      if (abs(t.dot(u)) > 0.985) u.set(0, 1, 0);
      const b = u.clone().cross(t).normalize();
      u = t.clone().cross(b);
      const k = next(),
        rad = r * lerp(1, end, i / (ps.length - 1));
      for (let j = 0; j < n; j++) {
        const a = (tau * j) / n,
          m = u.clone().multiplyScalar(cos(a)).addScaledVector(b, sin(a));
        const p = ps[i].clone().addScaledVector(m, rad);
        v(p.x, p.y, p.z, c, 0.93 + 0.16 * m.y);
      }
      if (i) stitch(k - n, k, n);
      else cap(k, n, false);
    }
    cap(next() - n, n);
  }
  const rod = (a, b, r, c, n, end) => pipe([a, b], r, c, n, end);
  function hoop(x, y, z, w, d, r, c, tilt = 0) {
    pipe(
      samples(36, (t) => [x + w * cos(tau * t), y + tilt * cos(tau * t), z + d * sin(tau * t)]),
      r,
      c,
    );
  }
  function disc(x, y, z, r, c, d = 0.044, n = 24) {
    rod([x, y, z - d], [x, y, z], r, c, n);
  }
  function panel(a, b, c, d, col, low = 0.83) {
    quad(v(...a, col, low), v(...b, col, low), v(...c, col), v(...d, col));
  }
  function star(x, y, z, r, c, flat = false, points = 4) {
    const k = v(x, y + (flat ? 0.007 : 0), z + (flat ? 0 : r * 0.25), c, 1.22);
    for (let i = 0; i < 2 * points; i++) {
      const a = (PI * i) / points,
        u = r * sin(a) * (i % 2 ? 0.34 : 1),
        w = r * cos(a) * (i % 2 ? 0.34 : 1);
      v(x + u, y + (flat ? 0 : w), z + (flat ? w : 0), c, i % 2 ? 0.74 : 1.08);
    }
    for (let i = 0; i < 2 * points; i++) {
      const a = k + 1 + i,
        b = k + 1 + ((i + 1) % (points * 2));
      if (flat) tri(k, a, b);
      else tri(k, b, a);
    }
  }

  // Sample actual metatiles. The rocket in the source is drawn over both
  // water and lawn. Its upper four rows are offshore, its base is solid.
  const read = (x, z) => tile(clamp(x, 0, width - 1), clamp(z, 0, height - 1));
  const sea = (t) =>
    [
      0x170, 0x172, 0x174, 0x2bd, 0x357, 0x1a3, 0x1a4, 0x1ad, 0x1af, 0x1b5, 0x1b7, 0x1bd, 0x1be, 0x1bf,
    ].includes(t) ||
    (t >= 0x371 && t <= 0x38e);
  const sand = (t) => [0x124, 0x308, 0x309, 0x310, 0x311].includes(t);
  const tidal = (t) =>
    sand(t) ||
    (t >= 0x186 && t <= 0x1a7 && !sea(t)) ||
    t === 0x1ae ||
    [0x15e, 0x166, 0x16e, 0x2f0, 0x2f1, 0x2f8, 0x2f9].includes(t);
  const road = (t) => t >= 0x118 && t <= 0x12a && t !== 0x124;
  const step = (t) => t === 0xaf || t === 0xcf;
  const ridge = (t) =>
    (t >= 0x68 && t <= 0x9c) ||
    [
      0xa9, 0xb4, 0xbe, 0xee, 0x15e, 0x166, 0x16e, 0x172, 0x174, 0x17a, 0x17b, 0x17c, 0x182, 0x184, 0x2c0,
      0x353, 0x357,
    ].includes(t);
  const bank = (x, z) => solid(x, z) && ridge(read(x, z));
  const forest = (t) =>
    [0x310, 0x311, 0x31c, 0x31d, 0x322, 0x323, 0x324, 0x325, 0x355, 0x356, 0x2f8, 0x2f9].includes(t);
  const reef = (t) => (t >= 0x150 && t <= 0x159) || [0x175, 0x176, 0x17d, 0x17e, 0x33b, 0x33d].includes(t);
  const ocean = (t) => sea(t) || reef(t);
  const each = (f) => {
    for (let z = 0; z < height; z++) for (let x = 0; x < width; x++) f(x, z, tile(x, z));
  };
  // Distances at the tile centres, negative on the inside. Interpolating
  // the contours (instead of the colours) preserves a sharp curving lip.
  function distance(test, reach) {
    const a = new Float32Array(width * height);
    const mask = Array.from(a, (_, i) => test(i % width, floor(i / width)));
    each((x, z) => {
      const i = x + z * width;
      let d = reach * reach;
      for (let j = max(0, z - reach); j <= min(height - 1, z + reach); j++)
        for (let u = max(0, x - reach); u <= min(width - 1, x + reach); u++)
          if (mask[u + j * width] !== mask[i]) d = min(d, (u - x) ** 2 + (j - z) ** 2);
      a[i] = (mask[i] ? -1 : 1) * (sqrt(d) - 0.5);
    });
    return (x, z) => {
      x = clamp(x, 0, width - 1.001);
      z = clamp(z, 0, height - 1.001);
      const i = floor(x) + floor(z) * width,
        u = x % 1;
      return lerp(lerp(a[i], a[i + 1], u), lerp(a[i + width], a[i + width + 1], u), z % 1);
    };
  }
  const shoreline = distance((x, z) => ocean(tile(x, z)), 7);
  function coast(x, z) {
    // Route 124's last column at offset -40 is water along this entire
    // spit. Round off its end even before the western pack streams in.
    const d = shoreline(x, z);
    if (x < 6 && z > 15 && z < 33) return min(d, x + 0.5 + 0.053 * sin(1.625 * z));
    return d;
  }
  const beach = distance((x, z) => tidal(tile(x, z)), 3);
  const dry = distance((x, z) => sand(tile(x, z)), 2);
  const trail = distance((x, z) => road(tile(x, z)) || step(tile(x, z)), 3);
  const cliff = distance(bank, 4);
  const contact = distance((x, z) => solid(x, z) && !ocean(tile(x, z)), 3);
  // Worn shortcuts into the side streets and to the observatory.
  const walks = [
    [19, 10, 19.3, 11.9, 0.56],
    [18, 16, 18.3, 17.5, 0.53],
    [18.3, 17.5, 25, 17.9, 0.48],
    [19.3, 11.9, 28, 11.5, 0.51],
    [28, 9, 28, 11.5, 0.52],
    [28, 11.5, 33, 12, 0.62],
    [28, 16, 28, 17, 0.58],
    [37, 18, 37, 19, 0.57],
    [36, 24, 36, 25.2, 0.56],
    [36, 25.2, 40, 25.6, 0.55],
    [49, 6, 50.1, 8.6, 0.54],
    [49, 16, 53.8, 21.7, 0.54],
    [58, 24.1, 63.9, 24, 0.53],
    [64, 20, 64, 24, 0.86],
    [64, 24, 65, 26.3, 0.54],
    [65, 26.3, 67, 26.2, 0.54],
    [67, 26.2, 67, 25, 0.58],
    [46.6, 31, 48.8, 33.5, 0.62],
  ];
  function lane(x, z) {
    let m = trail(x, z);
    for (const [a, b, u, w, r] of walks) {
      if (x < min(a, u) - 1.5 || x > max(a, u) + 1.5 || z < min(b, w) - 1.5 || z > max(b, w) + 1.5) continue;
      const t = clamp(((x - a) * (u - a) + (z - b) * (w - b)) / ((u - a) ** 2 + (w - b) ** 2), 0, 1);
      m = min(m, hypot(x - a - t * (u - a), z - b - t * (w - b)) - r);
    }
    return m + 0.07 * cos(x * 5 + 2 * z) + 0.048 * sin(z * 8 - 4 * x);
  }
  function shoal(x, z, d) {
    const f =
      0.34 * sin(1.35 * x + 0.8 * z) +
      0.26 * cos(1.3 * z - x + 0.65 * sin(x + 6 * z)) +
      0.17 * sin(x * 2 + 4 * z) +
      0.19 * cos(6 * z + sin(x * 2));
    const c = mix(0x154087, 0x1978bc, 0.49 + 0.45 * f);
    c.lerp(tint(0x11b9ca), smooth(d + 0.87 * f, -6.1, -1.27));
    c.lerp(tint(0x72e6cc), smooth(d + 0.38 * f, -2.08, -0.1));
    return c;
  }
  const tide = (x, z) => coast(x, z) + 0.082 * sin(4 * x + 3 * z) + 0.044 * cos(7 * z - 6 * x);
  function surface(x, z) {
    const d = tide(x, z);
    const f =
      0.36 * cos(2.41 * x + 1.17 * z) * sin(2.7 * z - x) +
      0.25 * cos(3.6 * z + sin(2 * x)) +
      0.18 * sin(x * 0.74 - z * 0.83) +
      0.17 * sin(13 * z + 6 * x);
    const edge = contact(x, z),
      shadow = 0.49 + 0.51 * smooth(edge, -0.25, 0.96);
    if (d < -0.15) return shoal(x, z, d).multiplyScalar(shadow);
    let c;
    if (beach(x, z) < 0.06 || d < 0.24) {
      const wet = smooth(d + f * 0.26, 0.01, 1.86);
      c = mix(0xc9b491, 0xffdb96, wet * 0.89 + 0.11 * (0.5 + f * 0.49));
      c.lerp(tint(0xffe3a4), 1 - smooth(dry(x, z) + 0.12 * f, -0.5, 0.44));
      c.lerp(tint(0x79d4ca), 0.35 * (1 - wet));
      c.multiplyScalar(0.961 + 0.093 * f + 0.035 * cos(13 * z + x * 1.6 + 2 * f));
    } else {
      const road = lane(x, z);
      c = mix(0x65ae47, 0xb8d94c, 0.56 + 0.42 * f);
      c.lerp(tint(0x307954), 0.44 * (1 - smooth(edge, 0.05, 1.18)));
      c.lerp(mix(0xdc9f62, 0xf9cd84, 0.62 + 0.34 * f), 1 - smooth(road, -0.16, 0.14));
      c.multiplyScalar(0.966 + 0.096 * f - 0.109 * exp(-road * road * 34));
    }
    if (d < 0.18) {
      c.lerp(shoal(x, z, d), 1 - smooth(d, -0.12, 0.14));
      c.lerp(tint(0xe3fff1), 0.87 * (1 - smooth(abs(d), 0.01, 0.166)));
    }
    return c.multiplyScalar(shadow);
  }
  // Covers the entire walkable plane at y=0. Only the distant apron
  // descends below loaded neighbours at the three route connections.
  function ground() {
    for (let z = -50; z < height + 15; z += 5)
      for (let x = -30; x < width + 30; x += 5) {
        const outside = x < 0 || x >= width || z < 0 || z >= height;
        // SurfWake displaces blue-green vertices of material zero. Follow
        // the foam with the material split, sharing the dry edge samples.
        const detailed = !outside || (x === -5 && z >= 15 && z < 35);
        const n = detailed ? 30 : 5,
          stride = n + 1;
        // The empty surround needs fewer culling cells than a city block.
        const bx = outside ? floor(x / 10) * 10 : x,
          bz = outside ? floor(z / 10) * 10 : z;
        const water = [],
          soil = [];
        function point(i, j, ids) {
          const k = j * stride + i;
          if (ids[k] !== undefined) return ids[k];
          const u = x - 0.5 + (5 * i) / n,
            w = z - 0.5 + (5 * j) / n;
          const edge = max(-0.5 - u, u - width + 0.5, -0.5 - w, w - height + 0.5, 0);
          const c = surface(u, w);
          if (outside) {
            const depth = min(-0.24, coast(u, w)) - edge * 0.74;
            c.lerp(shoal(u, w, depth), smooth(edge, 0, 1.07));
          }
          ids[k] = v(u, -min(0.078, edge * 0.14), w, c);
          return ids[k];
        }
        for (let j = 1; j <= n; j++)
          for (let i = 1; i <= n; i++) {
            const wet = outside || tide(x - 0.5 + (5 * (i - 0.5)) / n, z - 0.5 + (5 * (j - 0.5)) / n) < 0.23;
            at(bx, bz, wet ? 0 : 1);
            const ids = wet ? water : soil;
            quad(point(i - 1, j - 1, ids), point(i - 1, j, ids), point(i, j, ids), point(i, j - 1, ids));
          }
      }
  }

  // Small asymmetric bow waves. Shorten and bend the crests where the
  // sea meets the tumbled reef, and scatter flecks of foam along the lip.
  function crest(x, z, a, length, w, c, h = 0.012) {
    const b = next(),
      dx = cos(a),
      dz = sin(a),
      phase = z * 9 + x;
    for (let i = 0; i <= 6; i++) {
      const s = i / 3 - 1,
        u = length * s;
      const q = sin((PI * i) / 6),
        f = w * (s * s * 2.3 + 0.69 * cos(6 * s + phase));
      for (const side of sides) {
        const t = f + w * side * (0.14 + q * (0.83 + 0.32 * cos(8 * s + phase)));
        v(x + dx * u - dz * t, h + 0.007 * q, z + dz * u + dx * t, c, 0.85 + 0.16 * q);
      }
      const k = b + i * 2;
      if (i) quad(k - 2, k - 1, k + 1, k);
    }
  }
  function breakers(x, z) {
    at(x, z);
    for (let j = 0; j < 5; j++) {
      const u = x + jitter(0.5),
        w = z + jitter(0.5),
        d = tide(u, w);
      if (abs(d) < 0.42) {
        const a = Math.atan2(tide(u, w + 0.09) - tide(u, w - 0.09), tide(u + 0.09, w) - tide(u - 0.09, w));
        const gap = j === 1 ? 0.22 : 0,
          r = d + gap + jitter(0.064);
        crest(
          u - r * cos(a),
          w - r * sin(a),
          a + PI / 2,
          between(0.097, 0.31),
          between(0.013, 0.042),
          gap ? 0xacffef : 0xf4ffed,
          0.019,
        );
      } else if (d < -0.48 && random() < 0.29 + 0.14 * sin(1.6 * x - 3 * z)) {
        const l = between(0.13, 0.55),
          angle = 0.05 + 0.17 * sin(w * 4 + u);
        const col = mix(shoal(u, w, d), 0xaef7ff, between(0.09, 0.43));
        crest(u, w, angle, l, between(0.01, 0.028), col);
        if (random() < 0.32) crest(u + 0.11, w + 0.092, angle, l * 0.51, 0.014, 0x93eaea);
        if (random() < 0.072) star(u, 0.024, w, 0.097, 0xd1ffff, true);
      }
    }
  }

  // The road and shore remain level for the field rigs. A continuous
  // ridge grows *into* blocked cells with an ochre scarp and grassy lip.
  // The second set of contours only rises on the broad eastern headland.
  function dune(x, z) {
    const d = -cliff(x, z),
      grain = sin(3.7 * x + z * 1.7) + 0.6 * cos(5 * z - 3 * x) + 0.32 * sin(z * 11 + x * 8);
    const r = d + 0.046 * grain;
    const first = smooth(r, -0.052, 0.46);
    const upper = smooth(r, 0.67, 1.42);
    const east = smooth(x, 67, 75);
    const tall = 1 + 0.43 * east + 0.14 * sin(x * 1.77 - 0.7 * z) + 0.11 * grain;
    const h =
      first * (0.83 + 0.17 * tall) +
      0.14 * grain * first +
      0.72 * upper * tall +
      0.67 * smooth(r, 1.78, 2.79);
    const edge = smooth(r, -0.13, 0);
    const cove = smooth(hypot((x - 13.07) * 1.8, (z - 9.91) * 0.59), 0.87, 1.58);
    const cape = smooth(width - 0.5 - x, 0, 0.81);
    // A low shelf below the Net Ball keeps it visible from either side.
    const shelf = 0.32 + 0.68 * smooth(hypot(x - 62, z - 36), 0.74, 2.07);
    return (shelf * h * min(1, 0.84 + 0.34 * east) + 0.067) * edge * cove * cape - 0.067;
  }
  function ledge(x, z) {
    at(x, z);
    const n = 7,
      indices = [];
    function sample(i, j, h) {
      const k = j * (n + 1) + i;
      if (indices[k] !== undefined) return indices[k];
      const u = x + i / n - 0.5,
        w = z + j / n - 0.5;
      const d = -cliff(u, w),
        f = 0.11 * cos(u * 4 + 3 * w) + 0.053 * sin(7 * w - 11 * u);
      const ledge = d + 0.54 * f;
      const layer = h + 0.084 * cos(2.7 * u + w) + 0.043 * sin(w * 7 + u);
      const stone = mix(0x955449, 0xe7a362, 0.46 + 0.39 * sin(11 * layer) + f);
      stone.lerp(tint(0xffce80), smooth(ledge, 0.17, 0.35) * 0.68);
      const grass = mix(0x517f39, 0xc1d64a, 0.51 + 0.3 * cos(u * 2 + 3 * w) + f);
      const lo = smooth(u, 68, 74);
      const cap =
        smooth(ledge, 0.28, 0.43) * (1 - 0.9 * smooth(ledge, 0.67, 0.9) * (1 - smooth(ledge, 1.24, 1.49)));
      const c = stone.lerp(grass, cap * (1 - 0.66 * lo));
      c.lerp(tint(0x925f52), 0.47 * smooth(ledge, 0.72, 1.2) * (1 - cap));
      c.lerp(tint(0x41404a), 0.68 * (1 - smooth(h, -0.01, 0.21)));
      indices[k] = v(u, h, w, c, 0.94 + 0.45 * f - 0.17 * exp(-((layer - 0.36) ** 2) * 140));
      return indices[k];
    }
    // Skip the submerged part of the spill into neighbouring tiles.
    const row = [];
    for (let j = 0; j <= n; j++) {
      let previous;
      for (let i = 0; i <= n; i++) {
        const h = dune(x + i / n - 0.5, z + j / n - 0.5);
        if (i && j && max(h, row[i], row[i - 1], previous) > 0) {
          quad(
            sample(i - 1, j - 1, previous),
            sample(i - 1, j, row[i - 1]),
            sample(i, j, h),
            sample(i, j - 1, row[i]),
          );
        }
        previous = row[i];
        row[i] = h;
      }
    }
    // Broken blocks at the undercut with a shadow seam beneath the cap.
    for (let j = 0; j < 4; j++) {
      const a = x + jitter(0.47),
        w = z + jitter(0.47),
        d = -cliff(a, w);
      if (d < 0.06 || d > 0.41 || dune(a, w) < 0) continue;
      const h = dune(a, w),
        r = between(0.13, 0.29);
      const c = choose([0xad6651, 0xc88858, 0xe9ab64, 0x96564a]);
      lathe(
        a,
        -0.045,
        w,
        r,
        r * 0.88,
        [
          [0, 1, mahogany],
          [h * 0.42 + 0.04, 0.99, c, 0.74],
          [h * 0.78 + 0.093, 0.89, c],
          [h + 0.09, 0.61, 0xf0b770],
        ],
        7,
        0.132,
      );
    }
  }
  function reefStone(x, z, r) {
    at(x, z);
    const h = r * between(0.92, 1.54);
    lathe(
      x,
      -0.032,
      z,
      r,
      0.91 * r,
      [
        [0, 1.13, ink],
        [h * 0.21, 1, 0x536778],
        [h * 0.59, 0.8, 0x886960],
        [h * 0.91, 0.57, 0xcd966e],
        [h, 0.35, 0xf2c689],
      ],
      8,
      0.143,
    );
    for (let i = 0; i < 8; i++) {
      const a = (i * tau) / 8 + jitter(0.19),
        u = x + r * cos(a),
        w = z + 0.88 * r * sin(a);
      if (random() < 0.57) pebble(u, 0, w, 0.26 * r, 0x64707a, 0.39 * r);
      crest(u, w, a + PI * 0.5, r * between(0.22, 0.58), 0.047, 0xb1ffed, 0.021);
    }
  }

  // Folded leaves with a high midrib, shaded throat and sunlit point.
  function rosette(x, y, z, r, n = 9, c = citron) {
    for (let i = 0; i < n; i++) {
      const a = i * 2.4 + x,
        dx = cos(a),
        dz = sin(a),
        l = r * between(0.61, 1.05);
      const h = r * between(0.36, 0.97),
        w = l * between(0.128, 0.25);
      const col = mix(fern, c, random()),
        k = next();
      v(x, y, z, shade, 0.57);
      v(x + dx * l * 0.43 - dz * w, y + 0.54 * h, z + dz * l * 0.43 + dx * w, col, 0.78);
      v(x + dx * l * 0.61, y + 0.83 * h, z + dz * l * 0.61, col, 1.19);
      v(x + dx * l * 0.43 + dz * w, y + 0.54 * h, z + dz * l * 0.43 - dx * w, col, 0.69);
      v(x + dx * l, y + h * 0.72, z + dz * l, c);
      tri(k, k + 1, k + 2);
      tri(k + 2, k + 3, k);
      tri(k + 1, k + 4, k + 2);
      tri(k + 2, k + 4, k + 3);
    }
  }
  function blossom(x, y, z, r, c) {
    const heart = v(x, y, z, gold);
    for (let j = 0; j < 5; j++) {
      const a = (tau * j) / 5 + x,
        u = cos(a) * r,
        w = sin(a) * r,
        k = next();
      v(x + u * 0.58 - w * 0.38, y + r * 0.17, z + w * 0.58 + u * 0.38, c, 0.8);
      v(x + u, y + r * 0.41, z + w, c, 1.2);
      v(x + u * 0.58 + w * 0.38, y + r * 0.17, z + w * 0.58 - u * 0.38, c);
      quad(heart, k, k + 1, k + 2);
    }
    bead(x, y + 0.022, z, 0.263 * r, 0.25 * r, 0.27 * r, gold, 5);
  }
  function drift(x, z, r, c) {
    at(x, z, 6);
    for (let i = 0; i < 13; i++) {
      const a = 2.4 * i,
        d = r * sqrt(random()),
        u = x + cos(a) * d,
        w = z + sin(a) * d * 0.8;
      if (lane(u, w) < 0.015 || contact(u, w) < -0.28) continue;
      rosette(u, 0, w, between(0.13, 0.27), 6);
      if (i % 3) flower(u, w, i % 5 ? c : pearl);
      else blossom(u, 0.197, w, 0.115, c);
    }
  }
  function meadow(x, z, t) {
    at(x, z, 6);
    for (let i = 0; i < 39; i++) {
      const u = x + jitter(0.5),
        w = z + jitter(0.5),
        road = lane(u, w);
      if (road < 0.04) {
        if (random() < (road < -0.31 ? 0.046 : 0.29)) {
          const r = between(0.018, 0.089);
          pebble(u, 0.002, w, r, choose([0xf7d495, 0xd69960, 0xe0ac6b, 0xfbe0a2]), r * 0.24);
        }
        continue;
      }
      const wind = 0.42 * sin(3 * u + 2 * w) + 0.3 * cos(u * 5 - 3 * w) + 0.28 * sin(w * 8 + 7 * u);
      if (random() > 0.55 + 0.52 * wind) continue;
      const h = between(0.071, 0.21) * (1 + 0.39 * wind) * min(1, road * 4 + 0.31);
      const c = mix(0x448543, 0xa8cd38, 0.48 + 0.37 * wind);
      for (let j = 0; j < 3; j++) {
        const a = j * 2.4 + random(),
          du = cos(a),
          dw = sin(a),
          l = h * between(0.66, 1.22);
        const k = next(),
          dx = l * (du * 0.63 + 0.29),
          dz = l * (dw * 0.64 - 0.12);
        for (const s of sides) v(u + 0.022 * s * dw, -0.006, w - 0.022 * s * du, 0x487b33, 0.73);
        for (const s of sides) v(u + dx * 0.36 + 0.016 * s * dw, l * 0.63, w + dz * 0.36 - 0.016 * s * du, c);
        v(u + dx, l, w + dz, 0xc8e253);
        quad(k, k + 1, k + 3, k + 2);
        tri(k + 2, k + 3, k + 4);
      }
      if (random() < 0.026) flower(u, w, random() < 0.55 ? pearl : gold);
    }
    if (t === 4) drift(x, z, 0.53, choose([0xfc6256, 0xffab37, 0xff89a4, pearl]));
  }
  function strand(x, z) {
    at(x, z, 1);
    const c = choose([0xe99a65, 0xb88666, 0xfef1c3, 0xffcb83]);
    for (let j = 0; j < 6; j++) {
      const u = x + jitter(0.5),
        w = z + jitter(0.5);
      if (tide(u, w) < 0.25) continue;
      const r = between(0.018, 0.094);
      if (j < 4) pebble(u, 0.001, w, r, c, r * 0.34);
      else if (random() < 0.42) crest(u, w, 0.13, between(0.16, 0.42), 0.023, 0xfce5aa, 0.005);
      else if (random() < 0.039) {
        star(u, 0.014, w, 0.158, coral, true, 5);
        for (let a = 0; a < tau - 0.1; a += tau / 5)
          bead(u + 0.065 * sin(a), 0.029, w + 0.065 * cos(a), 0.013, 0.011, 0.013, cream, 5);
      }
    }
    if (random() < 0.11) {
      const u = x + jitter(0.39),
        w = z + jitter(0.39);
      // Fluted cockles, hinged at the buried edge.
      const k = v(u, 0.007, w, bronze);
      for (let j = 0; j <= 12; j++) {
        const a = j * 0.18 - 1.09,
          r = j % 2 ? 0.141 : 0.131;
        v(u + r * sin(a), j % 2 ? 0.041 : 0.018, w + r * cos(a), j % 2 ? pearl : 0xe99367);
        if (j) tri(k, k + j, k + j + 1);
      }
    }
    if (contact(x, z) < 0.8 && random() < 0.59) {
      at(x, z);
      rosette(x + jitter(0.34), 0, z + jitter(0.42), between(0.15, 0.36), 8, 0xd9ca59);
    }
  }

  function palm(x, z, h, bend) {
    at(x, z);
    const trunk = (t) => [x + bend * (1 - cos(t * 1.85)), t * h, z + 0.16 * sin(PI * t)];
    pipe(samples(10, trunk), 0.146, walnut, 9, 0.55);
    for (let j = 0; j < 13; j++)
      rod(
        trunk(j / 13),
        trunk((j + 0.84) / 13),
        0.15 - (0.057 * j) / 13,
        j > 10 ? 0x7c983c : 0xbc7745,
        8,
        0.86,
      );
    const [u, , w] = trunk(1);
    for (let j = 0; j < 13; j++) {
      const a = j * 2.4 + x,
        dx = cos(a),
        dz = sin(a),
        r = h * between(0.35, 0.61);
      const lift = (j % 3) * 0.26,
        green = [0x258452, 0x60b140, 0xa2ce3a][j % 3];
      const leaf = (t, q) => {
        const l = r * (t - 0.06 * abs(q)),
          b = r * 0.159 * (0.07 + sin(PI * t) ** 0.69) * q;
        return [
          u + l * dx - b * dz,
          h + r * (0.41 * sin(PI * t) + t * (lift - 0.24)) - 0.52 * abs(b),
          w + l * dz + b * dx,
        ];
      };
      for (let i = 0; i < 9; i++) {
        const t = i / 9,
          e = (i + 1) / 9;
        for (const s of sides) {
          const k = v(...leaf(t, 0), green, 0.76 + 0.39 * t);
          v(...leaf(t + 0.009, s * 0.74), green, 0.52 + 0.44 * t);
          v(...leaf(e, s * between(0.95, 1.17)), green, 0.84 + 0.24 * t);
          v(...leaf(e, 0), green, 0.91 + 0.29 * e);
          if (s > 0) quad(k, k + 1, k + 2, k + 3);
          else quad(k + 3, k + 2, k + 1, k);
        }
      }
      if (j < 6) bead(u + 0.15 * dx, h - 0.05, w + 0.15 * dz, 0.12, 0.161, 0.121, j % 2 ? gold : 0xca7730);
    }
    rosette(x, 0, z, 0.49, 13);
  }
  function lantern(x, y, z) {
    lathe(
      x,
      y,
      z,
      0.134,
      0.134,
      [
        [0, 1, ink],
        [0.11, 1, marine],
        [0.14, 0.58, bronze],
        [0.47, 0.58, bronze],
        [0.5, 1, ink],
        [0.56, 1, gold],
        [0.75, 0.86, pearl],
        [0.76, 1.23, marine],
        [0.87, 0.43, lagoon],
      ],
      8,
    );
    bead(x, y + 0.89, z, 0.047, 0.055, 0.047, gold);
  }
  function stairs(x, z) {
    const w = tile(x + 2, z) === 0xcf ? 3 : 2,
      d = tile(x, z + 1) === 0xaf ? 2 : 1,
      u = x + (w - 1) / 2;
    at(x, z, 1);
    const n = 4 * d;
    for (let i = 0; i < n; i++) {
      const p = z - 0.5 + ((i + 0.5) * d) / n,
        y = 0.073 - (0.049 * i) / n;
      block(u, y * 0.5, p, w - 0.17, y, 0.255, i % 2 ? 0xf2ce92 : 0xecc18b);
      block(u, y, p + 0.091, w - 0.19, 0.009, 0.049, 0xffe6b2);
      block(u, 0.011, p + 0.12, w - 0.15, 0.022, 0.019, 0xb97750);
      for (const s of sides) block(u + s * (w * 0.5 - 0.069), y, p, 0.168, 0.127, 0.246, 0xc78355);
    }
    for (const s of sides) {
      const a = u + s * (w * 0.5 + 0.24);
      if (!solid(round(a), z)) continue;
      at(a, z);
      block(a, 0.295, z, 0.435, 0.61, 0.65, 0xba7850, 0.1);
      block(a, 0.642, z, 0.49, 0.115, 0.63, cream);
      lantern(a, 0.687, z);
      rosette(a, 0.25, z + 0.36, 0.243);
    }
  }
  // The jetty follows the narrow north path behind the Gym. No bollard
  // or line crosses the planks, even at the two jogs in the quay.
  function jetty(x, z) {
    at(x, z, 1);
    for (let i = 0; i < 4; i++) {
      const u = x + i * 0.25 - 0.375;
      block(u, 0.008, z, 0.246, 0.039, 1, choose([0xb97247, 0xe39a55, 0xca7b41]));
      for (const s of sides) {
        block(u, 0.026, z + 0.4 * s, 0.033, 0.013, 0.036, mahogany);
        if (i % 2) block(u + 0.049, 0.026, z + s * 0.16, 0.014, 0.011, 0.29, 0xe9a769);
      }
    }
    at(x, z);
    block(x, 0.074, z - 0.439, 1, 0.126, 0.106, walnut);
    if (x % 2 === 0) {
      lathe(
        x,
        0,
        z - 0.45,
        0.107,
        0.107,
        [
          [0, 1, mahogany],
          [0.41, 1, cedar],
          [0.43, 1, cream],
        ],
        8,
      );
      for (const y of [0.28, 0.34]) hoop(x, y, z - 0.45, 0.11, 0.11, 0.026, cream);
    }
  }
  function landscape() {
    ground();
    const grove = [];
    each((x, z, t) => {
      if (coast(x, z) < 0.82) breakers(x, z);
      if (cliff(x, z) < 1.02) ledge(x, z);
      if (bank(x, z) && dune(x, z) > 0) {
        at(x, z);
        if (hypot(x - 62, z - 36) < 1.35) return;
        if (random() < 0.62) {
          const u = x + jitter(0.237),
            w = z + jitter(0.237),
            h = dune(u, w);
          rosette(
            u,
            h - 0.064,
            w,
            min(0.07 - cliff(u, w), between(0.255, 0.493)),
            10,
            random() < 0.23 ? 0xefe066 : citron,
          );
          if (random() < 0.32) blossom(u, h + 0.16, w, 0.119, choose([pearl, gold, coral]));
        }
        if (random() < 0.42 && !bank(x, z + 1)) {
          for (let j = 0; j < 3; j++) {
            const a = x + jitter(0.32);
            for (let i = 0; i < 6 - j; i++) {
              const w = z + 0.083 + i * 0.078;
              rosette(a + 0.04 * sin(3 * i + j), dune(a, w) + 0.043, w, 0.143, 5, 0x77b743);
            }
          }
        }
      } else if (reef(t)) reefStone(x, z, between(0.416, 0.535));
      else if (solid(x, z) && (ocean(t) || t === 2)) reefStone(x, z, 0.422);
      else if (ocean(t)) return;
      else if (t === 0x194) reefStone(x, z, 0.405);
      else if (t === 0xf6 || (z === 5 && (x === 31 || x === 41))) jetty(x, z);
      else if (t === 0xaf && tile(x, z - 1) !== t) stairs(x, z);
      else if (forest(t)) {
        at(x, z);
        rosette(x, 0, z, 0.48, 13);
        if ([0x310, 0x322, 0x324, 0x2f8].includes(t)) {
          if ((x === 4 && z === 27) || (x === 35 && z === 35)) palm(x + 0.38, z + 0.159, 1.23, -0.24);
          else {
            // The southern thicket has overlapping pairs of tree tiles.
            // Space out the shared crowns, filling the gaps at knee level.
            const size = between(0.72, 1.03);
            const spacing = x >= 34 && z >= 28 ? 2.42 : 1.85;
            if (grove.some(([u, w]) => hypot(u - x, w - z) < spacing)) {
              lathe(
                x + 0.4,
                0,
                z,
                0.846,
                0.471,
                [
                  [0, 1, shade],
                  [0.36, 0.951, fern],
                  [0.65, 0.62, 0x73b437],
                  [0.722, 0.34, citron],
                ],
                9,
                0.089,
              );
              for (let j = -1; j < 2; j++) rosette(x + 0.4 + j * 0.439, 0.44, z + 0.153, 0.373);
            } else {
              grove.push([x, z]);
              const low = !solid(x, z + 1) || !solid(x + 1, z + 1);
              const edge = !solid(x - 1, z) || !solid(x + 2, z);
              tree(x + 0.43, z, low ? size * 0.726 : min(size, edge ? 0.851 : 1));
            }
          }
        }
      } else if (t === 0x30b) {
        // Fan out towards the sea on the broad banks. Keep the smaller
        // palms south of the narrow paths clear of the reverse view.
        palm(x, z + 0.872, x === 57 ? 2.184 : 1.721, x === 57 ? 0.18 : -0.136);
      } else if ([0x312, 0x313, 0x314, 0x2f2, 0x2f3, 0x2f4].includes(t)) {
        at(x, z);
        pebble(x, 0.003, z, 0.535, fern, 0.41);
        rosette(x, 0.24, z, 0.5, 13);
        for (const s of sides) blossom(x + s * 0.24, 0.49, z + 0.123, 0.095, s > 0 ? coral : cream);
      } else if (tidal(t)) strand(x, z);
      else if (!solid(x, z) && !step(t)) meadow(x, z, t);
    });
  }

  // Split sandstone outcrops interrupt the smooth dunes. Keep every shelf
  // rooted in the same bank, with a dark fine bed below a sunlit cap.
  function outcrop(x, z) {
    const south = !bank(x, z + 1),
      side = !bank(x - 1, z) ? -1 : 1;
    if (!south && bank(x + side, z)) return;
    const u = x + (south ? jitter(0.156) : side * 0.237),
      w = z + (south ? 0.237 : jitter(0.156));
    const h = dune(u, w) + 0.134;
    if (h < 0.36) return;
    const r = between(0.299, 0.445),
      c = choose([0xc38455, 0xb66842, 0xd79267]);
    const b = between(0.39, 0.61);
    lathe(
      u,
      -0.033,
      w,
      south ? r : 0.331,
      south ? 0.325 : r,
      [
        [0, 1.07, 0x5f4141],
        [h * 0.21, 1.01, c, 0.71],
        [h * (b - 0.061), 0.983, c],
        [h * b, 0.884, 0x874134],
        [h * (b + 0.054), 1.012, c, 0.8],
        [h * 0.88, 0.933, c],
        [h * 0.973, 0.826, 0xf4bf78],
        [h, 0.691, 0xeaae66],
      ],
      8,
      0.081,
    );
    if (random() < 0.6) rosette(u, h - 0.064, w, r * 0.682);
  }
  // The quartz chips get smaller towards the centre of the path. Little
  // groups of flagstones break up the open junctions without a tile grid.
  function gardens() {
    each((x, z, t) => {
      if (
        bank(x, z) &&
        random() < 0.54 &&
        hypot(x - 62, z - 36) > 1.75 &&
        hypot(x - 13, z - 10) > 2.12 &&
        !step(read(x - 1, z)) &&
        !step(read(x + 1, z))
      ) {
        at(x, z);
        outcrop(x, z);
      }
      if (forest(t) || t === 0x30b) {
        at(x, z);
        const h = between(0.285, 0.486);
        lathe(
          x,
          -0.018,
          z,
          0.523,
          0.468,
          [
            [0, 1, shade],
            [h * 0.55, 0.935, 0x317947],
            [h, 0.63, 0x74ab3e],
          ],
          8,
          0.106,
        );
        for (let j = 0; j < 3; j++) rosette(x + (j - 1) * 0.273, h - 0.11, z + jitter(0.197), 0.258, 7);
      }
      if (!road(t)) return;
      at(x, z, 1);
      for (let i = 0; i < 3; i++) {
        const a = x + jitter(0.59),
          b = z + jitter(0.59),
          m = lane(a, b);
        if (m < -0.718 && random() < 0.79) continue;
        for (let j = 0; j < 5; j++) {
          const u = a + jitter(0.292),
            w = b + jitter(0.205);
          if (lane(u, w) > 0.036 || step(read(round(u), round(w)))) continue;
          const r = between(0.032, 0.097) * (m < -0.48 ? 0.718 : 1);
          const c = choose([0xe2a765, 0xffdfa2, 0xeeb16e, 0xffd88a]);
          lathe(
            u,
            0.002,
            w,
            r,
            r * between(0.49, 0.83),
            [
              [0, 1, 0xc68855],
              [0.009, 0.784, c],
            ],
            6,
            0.094,
          );
        }
      }
    });
    for (const [a, b, r] of [
      [25.57, 22.81, 0.94],
      [32.5, 25.84, 0.82],
      [33.46, 11.29, 1.16],
      [47.33, 29.42, 0.89],
      [57.32, 29.43, 0.84],
      [64, 17, 0.85],
      [50.31, 9.34, 0.84],
    ]) {
      at(a, b, 1);
      for (let j = 0; j < 14; j++) {
        const q = (tau * j) / 14,
          u = a + r * cos(q),
          w = b + r * 0.81 * sin(q);
        if (j % 5 === 2 || lane(u, w) > -0.113) continue;
        const c = choose([0xffd794, 0xffe5ae, 0xeca965]);
        lathe(
          u,
          0,
          w,
          0.181 * r,
          0.145 * r,
          [
            [0.006, 1, 0xbd8354],
            [0.029, 0.922, c],
          ],
          7,
          0.105,
        );
      }
      lathe(
        a,
        0.003,
        b,
        0.37,
        0.37,
        [
          [0, 1, bronze],
          [0.021, 0.931, cream],
          [0.028, 0.807, 0xb57143],
        ],
        20,
      );
      star(a, 0.036, b, 0.275, gold, true);
    }
    for (const [x, z, r, c] of [
      [16.46, 10.17, 0.61, 0xff7f63],
      [21.76, 10.44, 0.39, gold],
      [26.33, 10.08, 0.48, coral],
      [23.91, 16.67, 0.48, pearl],
      [30.95, 16.09, 0.428, 0xff875e],
      [31.5, 14.26, 0.46, gold],
      [35.04, 12.33, 0.57, 0xff936d],
      [39.76, 14.01, 0.62, pearl],
      [42.91, 22.65, 0.39, coral],
      [44.89, 16.48, 0.44, gold],
      [46.37, 12.12, 0.55, pearl],
      [50.67, 17.41, 0.513, 0xff7f99],
      [52.77, 21, 0.39, pearl],
      [54.71, 23.56, 0.461, 0xff994e],
      [60.75, 24.98, 0.62, gold],
      [62.04, 16.31, 0.53, 0xff7362],
      [65.88, 17, 0.38, 0xffb837],
      [68.373, 26.18, 0.463, pearl],
      [46.05, 27.32, 0.462, gold],
      [53.46, 28.57, 0.55, 0xffad57],
      [60.25, 32.49, 0.58, pearl],
    ])
      drift(x, z, r, c);
  }

  // A lateen fishing skiff drawn up against the western bank. The sheer,
  // rubbing strake and inner gunwale share the same fine bow and raked stern.
  function harbour() {
    // No route adjoins the eastern cape. Roll its last exposed ridge
    // into a broken line of wave-washed sandstone below the headland.
    for (let j = 0; j < 13; j++) {
      const u = width - 0.474 + 0.193 * sin(3.41 * j),
        w = 13.23 + 0.776 * j;
      const r = 0.478 + 0.135 * sin(2.7 * j);
      at(u, w);
      lathe(
        u,
        -0.093,
        w,
        r,
        r * 1.286,
        [
          [0, 1, ink],
          [0.246, 1, 0x947266],
          [0.933 * r, 0.823, 0xc58b5c],
          [1.26 * r, 0.594, 0xf4ba76],
        ],
        8,
        0.096,
      );
      crest(u + r, w, PI / 2, r, 0.045, 0xecfff3, 0.011);
    }
    const x = 13.082,
      z = 9.99;
    at(x, z);
    const rail = (t, q, y) => [
      x + 0.105 * t + q * (0.17 + 0.285 * (1 - t * t) - 0.112 * t),
      y + 0.146 * t * t + 0.042 * t,
      z + 1.31 * t,
    ];
    const rows = [
      [0, 0.025, ink],
      [0.72, 0.155, marine],
      [0.94, 0.347, lagoon],
      [0.96, 0.393, cream],
      [1, 0.51, coral],
      [0.99, 0.564, gold],
      [0.86, 0.564, cream],
      [0.8, 0.302, walnut],
      [0, 0.24, cedar],
    ];
    for (const s of sides) {
      for (let i = 0; i <= 14; i++)
        for (let j = 0; j < rows.length; j++) {
          const [q, y, c] = rows[j],
            k = v(...rail(i / 7 - 1, q * s, y), c);
          if (i && j) {
            if (s < 0) quad(k - 10, k - 1, k, k - 9);
            else quad(k - 9, k, k - 1, k - 10);
          }
        }
      pipe(
        samples(14, (t) => rail(2 * t - 1, s, 0.573)),
        0.036,
        cream,
      );
      for (let j = 0; j < 5; j++) {
        const [q, y, c] = rows[j],
          [q2, y2] = rows[j + 1];
        const a = v(...rail(s, -s * q, y), c),
          b = v(...rail(s, s * q2, y2), c);
        if (q) tri(a, v(...rail(s, s * q, y), c), b);
        tri(a, b, v(...rail(s, -s * q2, y2), c));
      }
    }
    for (const t of [-0.64, -0.12, 0.57])
      block(x + 0.104 * t, 0.49, z + t * 1.27, 0.707, 0.063, 0.164, cedar);
    const mast = [x - 0.136, 2.87, z - 0.414];
    rod([x, 0.26, z - 0.33], mast, 0.055, walnut, 9, 0.58);
    rod([x - 0.125, 2.69, z - 0.4], [x + 0.318, 0.89, z + 1.19], 0.038, bronze);
    for (const t of [-1, 1]) pipe([mast, rail(t, 0, 0.611)], 0.014, cream, 5);
    // Cream sail with two coral panels, bowing away from the forestay.
    for (let j = 0; j < 9; j++) {
      const p = (t, u) => [
        x - 0.13 + 0.421 * t - 1.272 * u * t - 0.16 * sin(u * PI) * t,
        2.62 - t * (1.74 + 0.06 * u),
        z - 0.39 + 1.44 * t * (1 - u) + 0.29 * sin(u * PI) * t,
      ];
      const c = j === 1 || j === 2 || j === 7 ? coral : pearl;
      for (let i = 0; i < 8; i++) {
        const a = 0.036 + j * 0.107,
          b = a + 0.107;
        panel(p(b, i / 8), p(b, (i + 1) / 8), p(a, (i + 1) / 8), p(a, i / 8), c, 0.91);
      }
    }
    panel(mast, [x - 0.67, 2.81, z - 0.32], [x - 0.53, 3, z - 0.34], [x - 0.14, 3.01, z - 0.41], coral);
    rod(mast, [x - 0.14, 3.035, z - 0.41], 0.029, bronze);
    for (let i = 0; i < 4; i++) {
      const p = rail(0.32 * i - 0.56, -1.04, 0.414);
      bead(...p, 0.108, 0.147, 0.112, i % 2 ? cream : coral);
    }
    pipe([rail(-1, 0, 0.64), [12.74, 0.126, 8.157], [13, 0.49, 7]], 0.021, bronze);
    for (const [u, w] of [
      [13, 7],
      [15, 6],
      [21, 5],
    ]) {
      lathe(
        u,
        0,
        w,
        0.161,
        0.161,
        [
          [0, 1, walnut],
          [0.61, 1, cedar],
          [0.68, 1, marine],
          [0.73, 1, cream],
        ],
        9,
      );
      for (let i = 0; i < 3; i++) hoop(u, 0.43 + i * 0.061, w, 0.167, 0.167, 0.031, cream);
    }
  }

  // Glazing is opaque vertex colour. A dark reflected eave, a warm lower
  // bounce and diagonal sky glints put the light inside the mullions.
  function glass(x, y, z, w, h, blue = marine) {
    const l = x - w / 2,
      r = x + w / 2,
      t = y + h / 2,
      b = y - h / 2;
    for (const [p, c] of [
      [0, 0x7be3d8],
      [0.57, 0x3d9fbb],
      [0.76, blue],
      [1, ink],
    ]) {
      const k = v(l, b + h * p, z, c, 0.84);
      v(r, b + h * p, z, c, 1.13);
      if (p) quad(k - 2, k - 1, k + 1, k);
    }
    for (const a of [0.06, 0.23]) {
      const q = a < 0.1 ? 0.11 : 0.044;
      panel(
        [l + a * w, b + h * 0.13, z + 0.01],
        [l + (a + q) * w, b + h * 0.13, z + 0.01],
        [l + (0.47 + a + q) * w, t - h * 0.11, z + 0.01],
        [l + (0.47 + a) * w, t - h * 0.11, z + 0.01],
        0x93e3e1,
      );
    }
  }
  function windowBox(x, y, z, w, trim, c) {
    block(x, y, z, w + 0.08, 0.986, 0.138, trim);
    glass(x, y, z + 0.074, w - 0.066, 0.87);
    block(x, y, z + 0.097, 0.044, 0.873, 0.046, cream);
    block(x, y + 0.104, z + 0.101, w, 0.045, 0.047, cream);
    block(x, y + 0.481, z + 0.036, w + 0.162, 0.089, 0.253, walnut);
    block(x, y - 0.454, z + 0.062, w + 0.173, 0.103, 0.247, cream);
    block(x, y - 0.468, z + 0.17, w + 0.056, 0.211, 0.24, walnut);
    block(x, y - 0.392, z + 0.171, w + 0.113, 0.079, 0.297, cedar);
    for (let j = 0; j < 6; j++) {
      const u = x + w * (j - 2.5) * 0.157;
      rosette(u, y - 0.378, z + 0.22, 0.148, 6);
      blossom(u, y - 0.267 + jitter(0.036), z + 0.23, 0.089, j % 3 ? c : pearl);
    }
  }
  function entry(x, z, trim, arched = false) {
    block(x, 0.938, z, 1.28, 1.902, 0.26, cream, 0.117);
    block(x, 0.919, z + 0.11, 1.104, 1.808, 0.132, ink, 0.075);
    for (const s of sides) {
      const u = x + 0.24 * s;
      block(u, 0.921, z + 0.187, 0.456, 1.67, 0.055, trim);
      block(u, 0.49, z + 0.22, 0.38, 0.506, 0.03, ink);
      block(u, 0.49, z + 0.237, 0.304, 0.423, 0.022, trim);
      block(u, 1.284, z + 0.22, 0.398, 0.773, 0.033, ink);
      glass(u, 1.284, z + 0.242, 0.34, 0.703);
      block(u, 1.402, z + 0.264, 0.34, 0.036, 0.033, cream);
      rod([x + 0.076 * s, 0.743, z + 0.281], [x + 0.076 * s, 0.985, z + 0.281], 0.027, gold);
      block(x + s * 0.58, 0.968, z + 0.154, 0.106, 1.812, 0.147, trim);
      block(x + s * 0.58, 0.244, z + 0.167, 0.14, 0.332, 0.161, bronze);
    }
    if (arched) {
      const arch = (h, c, r) =>
        pipe(
          samples(16, (t) => [x + 0.667 * cos(t * PI), h + 0.345 * sin(t * PI), z + 0.237]),
          r,
          c,
          8,
        );
      arch(1.787, ink, 0.114);
      arch(1.874, gold, 0.069);
      star(x, 1.94, z + 0.319, 0.171, gold);
    } else {
      block(x, 1.859, z + 0.163, 1.453, 0.174, 0.575, trim, 0.097);
      block(x, 1.813, z + 0.414, 1.38, 0.081, 0.126, gold);
      for (const s of sides) bead(x + s * 0.617, 1.686, z + 0.278, 0.085, 0.109, 0.083, 0xffc54b);
    }
    at(x, z, 1);
    for (let i = 0; i < 3; i++)
      block(
        x,
        0.043 - 0.016 * i,
        z + 0.29 + 0.178 * i,
        1.28 + i * 0.135,
        0.092 - 0.032 * i,
        0.19,
        i % 2 ? 0xecaf6d : cream,
      );
    at(x, z);
  }
  // Interlocking clay pantiles. Each course overhangs a dark reveal.
  // The ends slope inwards towards the ridge and the eaves kick up.
  function roof(x, y, z, w, d, h, colors) {
    const a = w / 2,
      b = d / 2;
    const p = (s, t, q, off = 0) => [
      x + q * (a - 0.43 * t),
      y + h * t + 0.079 * q ** 6 + 0.044 * t * t + off,
      z + s * b * (1 - t),
    ];
    block(x, y - 0.072, z, w - 0.064, 0.185, d - 0.04, mahogany, 0.089);
    for (const s of sides) {
      panel(p(s, 0, -s, -0.101), p(s, 0, s, -0.101), p(s, 1, s, -0.101), p(s, 1, -s, -0.101), colors[0]);
      const k = v(...p(-1, 0, s), walnut);
      v(...p(1, 0, s), walnut);
      v(...p(1, 1, s), colors[0]);
      if (s > 0) tri(k + 2, k + 1, k);
      else tri(k, k + 1, k + 2);
      for (let j = 0; j < 6; j++) {
        const n = round(w * 4.1) - (j % 2),
          t = j / 6;
        for (let i = 0; i < n; i++) {
          const q = (2 * i) / n - 1,
            c = choose(colors),
            base = next();
          for (const [dt, off, l] of [
            [-0.016, 0.021, 0.38],
            [-0.022, 0.078, 1.06],
            [0.166, 0.052, 0.83],
          ]) {
            for (let m = 0; m < 4; m++) {
              const lip = m === 1 || m === 2;
              v(
                ...p(s, t + dt, q + (2 / n) * [0, 0.23, 0.68, 1][m], off + (lip ? 0.025 : 0)),
                c,
                l * (lip ? 1 : 0.78),
              );
              const a = next() - 1;
              if (m && a >= base + 4) {
                if (s === 1) quad(a - 5, a - 4, a, a - 1);
                else quad(a - 1, a, a - 4, a - 5);
              }
            }
          }
        }
      }
      pipe(
        samples(16, (t) => p(s, 0, t * 2 - 1, -0.024)),
        0.065,
        colors[0],
        8,
      );
      for (const q of sides)
        pipe(
          samples(8, (t) => p(s, t, q, 0.07)),
          0.067,
          colors[1],
          8,
        );
    }
    pipe(
      samples(16, (t) => p(1, 1, t * 2 - 1, 0.121)),
      0.112,
      colors[0],
      10,
    );
    for (const s of sides) bead(...p(1, 1, s, 0.14), 0.108, 0.134, 0.116, gold);
  }
  function spyglass(x, y, z) {
    for (const a of [0, 2.094, 4.189])
      rod([x + 0.29 * cos(a), y, z + 0.22 * sin(a)], [x, y + 0.53, z], 0.033, bronze);
    bead(x, y + 0.489, z, 0.132, 0.125, 0.126, ink);
    const p = (t) => [x - 0.82 * t, y + 0.62 + 0.42 * t, z + 0.29 * t];
    for (const [a, b, r, c] of [
      [-0.38, 0.64, 0.109, marine],
      [0.09, 0.44, 0.135, lagoon],
      [0.44, 0.69, 0.162, bronze],
      [0.58, 0.69, 0.183, gold],
      [0.68, 0.702, 0.144, ink],
      [0.702, 0.712, 0.103, spray],
      [-0.46, -0.34, 0.064, gold],
    ])
      rod(p(a), p(b), r, c, 12);
  }
  function crystal(x, y, z, r, h, c, lean) {
    const base = next();
    for (const [a, f, col] of [
      [0, 1, marine],
      [0.63, 1, c],
      [1, 0.105, pearl],
    ]) {
      for (let j = 0; j < 6; j++)
        v(
          x + r * f * cos((j * PI) / 3) + lean * a,
          y + a * h,
          z + r * f * sin((j * PI) / 3),
          col,
          j % 2 ? 0.72 : 1.21,
        );
      if (a) stitch(next() - 12, next() - 6, 6);
    }
    cap(base + 12, 6);
  }
  function cottage(x, z, id) {
    const steven = id === "14.7",
      east = id === "14.2",
      hill = id === "14.6";
    const cx = x + 0.5,
      trim = steven ? marine : east ? lagoon : walnut;
    const colors = steven
      ? [0x174067, 0x267698, 0x245081, 0x397da5]
      : east
        ? [0x155768, 0x2c938c, 0x238086, 0x339794]
        : hill
          ? [0x97363f, 0xd94d34, 0xf16d39, 0xcd3930]
          : [0xac413a, 0xec6437, 0xdc5536, 0xf37b45];
    at(x, z);
    block(cx, 0.938, z - 1.063, 3.71, 1.909, 2.315, 0xffe2aa, 0.114);
    block(cx, 0.201, z - 1.06, 3.776, 0.401, 2.386, trim, 0.091);
    block(cx, 0.392, z - 1.06, 3.805, 0.094, 2.397, cedar);
    for (const s of sides) {
      for (const w of [z + 0.056, z - 2.161]) block(cx + s * 1.792, 0.994, w, 0.16, 1.89, 0.209, trim);
      for (let i = 0; i < 3; i++)
        block(cx + 1.851 * s, 1.186, z - 1.71 + i * 0.561, 0.059, 0.886, 0.471, trim);
      for (let i = 0; i < 2; i++) {
        block(cx + s * 1.884, 1.17, z - 1.43 + i * 0.54, 0.049, 0.73, 0.39, 0x55bcbf);
        block(cx + s * 1.914, 1.25, z - 1.43 + i * 0.54, 0.028, 0.048, 0.423, cream);
      }
    }
    block(cx, 1.695, z + 0.139, 3.687, 0.116, 0.12, trim);
    windowBox(x + 1.427, 1.094, z + 0.141, 1.075, trim, steven ? 0xa8ceff : coral);
    for (const s of sides)
      for (let j = 0; j < 6; j++)
        block(x + 1.42 + s * 0.716, 0.857 + j * 0.121, z + 0.169, 0.223, 0.096, 0.106, trim);
    entry(x, z + 0.112, trim, true);
    if (hill || east) {
      // The two hill cottages have a deeper blocked footprint. A low
      // stone terrace behind the gable keeps the back paths readable.
      block(cx, 0.226, z - 2.879, 3.865, 0.488, 1.049, walnut, 0.134);
      block(cx, 0.491, z - 2.879, 3.94, 0.122, 1.124, cream);
      for (let j = 0; j < 10; j++) {
        const u = cx - 0.346 * 4.5 + j * 0.346;
        rosette(u, 0.538, z - 2.956, 0.344);
        if (j % 2) blossom(u, 0.768, z - 3.034, 0.123, coral);
      }
    }
    const roofY = 1.983;
    roof(cx, roofY, z - 1.018, 4.022, 2.612, 1.024, colors);
    for (const s of sides) {
      const u = x + (s < 0 ? -1.01 : 2.122);
      lathe(
        u,
        0,
        z + 0.269,
        0.235,
        0.193,
        [
          [0, 0.77, mahogany],
          [0.294, 0.99, cedar],
          [0.336, 1.11, bronze],
        ],
        9,
      );
      if (steven)
        for (let i = -1; i <= 1; i++)
          crystal(u + i * 0.09, 0.31, z + 0.28, 0.097, 0.59 - abs(i) * 0.218, spray, 0.157 * i);
      else {
        rosette(u, 0.303, z + 0.259, 0.27);
        blossom(u, 0.517, z + 0.26, 0.126, east ? gold : 0xff7596);
      }
    }
    if (steven) {
      block(cx + 0.68, 3.092, z - 1.02, 0.912, 0.188, 0.602, marine);
      spyglass(cx + 0.68, 3.18, z - 1);
      disc(x, 2.298, z + 0.237, 0.268, ink, 0.556);
      disc(x, 2.298, z + 0.263, 0.222, lagoon);
      star(x, 2.298, z + 0.305, 0.204, pearl);
      for (const s of sides) rod([x + s * 0.54, 1.999, z + 0.258], [x, 2.646, z + 0.258], 0.061, cream);
    } else {
      const u = cx + (hill ? -1.22 : 1.27);
      block(u, 2.68, z - 0.986, 0.451, 1.047, 0.418, walnut);
      for (let j = 0; j < 3; j++) block(u, 2.883 + 0.143 * j, z - 0.986, 0.485, 0.121, 0.462, 0xd68a54);
      block(u, 3.259, z - 0.986, 0.571, 0.115, 0.538, cream);
      block(u, 3.318, z - 0.986, 0.353, 0.033, 0.281, ink);
    }
  }

  // Bevel the enamel into the same batch as its mounting plate.
  function heart(x, y, z, r, face, edge) {
    const shape = new T.Shape();
    shape.moveTo(0, 0.42);
    shape.bezierCurveTo(-0.44, 1.14, -1.36, 0.52, -0.74, -0.21);
    shape.quadraticCurveTo(-0.49, -0.53, 0, -0.91);
    shape.quadraticCurveTo(0.49, -0.53, 0.74, -0.21);
    shape.bezierCurveTo(1.36, 0.52, 0.44, 1.14, 0, 0.42);
    const rim = shape.getPoints(6).slice(0, -1);
    const a = v(x, y, z + r * 0.24, face, 1.12);
    for (const p of rim) {
      v(x + p.x * r, y + p.y * r, z, edge);
      v(x + p.x * r * 0.91, y + p.y * r * 0.91, z + r * 0.16, face, 0.96 + 0.16 * p.y);
    }
    for (let i = 0; i < rim.length; i++) {
      const b = a + 1 + 2 * i,
        c = a + 1 + 2 * ((i + 1) % rim.length);
      quad(b, c, c + 1, b + 1);
      tri(a, b + 1, c + 1);
    }
    bead(x - r * 0.5, y + r * 0.48, z + r * 0.2, r * 0.152, r * 0.072, r * 0.043, pearl);
  }
  function emblem(x, y, z, r, center) {
    disc(x, y, z, r, ink, 0.093);
    disc(x, y, z + 0.03, r * 0.91, gold);
    disc(x, y, z + 0.056, r * 0.8, pearl);
    if (center) heart(x, y, z + 0.055, r * 0.68, coral, berry);
    else {
      pipe(
        [
          [x - 0.116, y + 0.07, z + 0.08],
          [x - 0.116, y + 0.193, z + 0.08],
          [x + 0.116, y + 0.193, z + 0.08],
          [x + 0.116, y + 0.07, z + 0.08],
        ],
        0.03,
        bronze,
      );
      block(x, y - 0.063, z + 0.085, 0.472, 0.342, 0.072, marine, 0.035);
      block(x, y - 0.031, z + 0.133, 0.432, 0.178, 0.042, lagoon, 0.018);
      block(x, y - 0.066, z + 0.163, 0.093, 0.098, 0.035, gold);
      bead(x, y - 0.048, z + 0.182, 0.024, 0.019, 0.012, pearl);
    }
  }
  // Rolled standing seams and a recessed glass clerestory over the two
  // public shops. The enamel signs cover both north-facing sign events.
  function shop(x, z, center) {
    const c = center ? 0xe53b32 : 0x268cc2,
      trim = center ? berry : marine,
      cx = x + 0.5;
    at(x, z);
    block(cx, 0.99, z - 1.04, 3.786, 2.02, 2.291, pearl, 0.233);
    block(cx, 0.182, z - 1.03, 3.865, 0.411, 2.39, trim, 0.164);
    block(cx, 0.415, z - 1.03, 3.855, 0.071, 2.412, c);
    block(cx, 1.888, z - 0.991, 3.982, 0.219, 2.667, ink, 0.114);
    for (let i = 0; i < 3; i++)
      windowBox(x + [-0.971, 1.003, 1.84][i], 1.111, z + 0.132, 0.63, marine, center ? coral : gold);
    entry(x, z + 0.089, trim);
    const p = (t, u, r = 1) => [cx + u, 1.922 + 1.09 * sin(t * PI) * r, z - 0.979 + 1.316 * cos(t * PI) * r];
    for (let j = 0; j < 14; j++) {
      const u = (j - 7) * 0.285;
      for (let i = 0; i <= 16; i++) {
        const a = v(...p(i / 16, u), c, 0.84 + 0.12 * sin(i * 0.34));
        v(...p(i / 16, u + 0.285), c, j % 2 ? 0.96 : 1.06);
        if (i) quad(a - 2, a - 1, a + 1, a);
      }
      pipe(
        samples(16, (t) => p(t, u, 1.012)),
        0.026,
        j % 4 ? trim : cream,
        5,
      );
    }
    for (const s of sides) {
      const a = v(cx + s * 2, 1.82, z - 0.98, trim);
      for (let j = 0; j <= 16; j++) {
        v(...p(j / 16, 2 * s), c);
        if (j) tri(a, a + j + (s > 0 ? 1 : 0), a + j + (s > 0 ? 0 : 1));
      }
      pipe(
        samples(16, (t) => p(t, 2 * s)),
        0.059,
        trim,
        7,
      );
    }
    block(cx, 3.01, z - 1.01, 1.664, 0.149, 0.796, trim, 0.106);
    for (let j = -2; j <= 2; j++) block(cx + 0.304 * j, 3.094, z - 1.01, 0.274, 0.049, 0.618, spray);
    block(cx, 1.998, z + 0.331, 4.039, 0.099, 0.131, cream);
    for (const s of sides) {
      const u = cx + s * 1.907;
      for (let j = 0; j < 3; j++) {
        const w = z - 0.532 - j * 0.563;
        block(u, 1.109, w, 0.089, 1.077, 0.527, trim);
        block(u + s * 0.052, 1.109, w, 0.061, 0.949, 0.429, 0x66c7ce);
        block(u + s * 0.096, 1.239, w, 0.036, 0.048, 0.474, cream);
      }
      pipe(
        [
          [u, 1.881, z - 2.139],
          [u + 0.072 * s, 1.697, z - 2.139],
          [u + 0.072 * s, 0.167, z - 2.139],
        ],
        0.046,
        bronze,
      );
    }
    emblem(x, 2.331, z + 0.368, 0.488, center);
    block(x + 1.454, 1.797, z + 0.351, 1.706, 0.381, 0.097, trim);
    block(x + 1.454, 1.797, z + 0.407, 1.612, 0.304, 0.051, cream);
    if (center) heart(x + 1.458, 1.797, z + 0.432, 0.148, coral, berry);
    else {
      block(x + 1.458, 1.792, z + 0.445, 0.279, 0.129, 0.034, marine);
      pipe(
        [
          [x + 1.389, 1.843, z + 0.474],
          [x + 1.429, 1.906, z + 0.474],
          [x + 1.493, 1.906, z + 0.474],
          [x + 1.529, 1.843, z + 0.474],
        ],
        0.018,
        marine,
      );
    }
    for (const s of sides)
      for (let i = 0; i < 3; i++)
        block(x + 1.458 + s * (0.29 + i * 0.172), 1.797, z + 0.446, 0.112, 0.069, 0.027, c);
  }

  function arcade(x, z) {
    const cx = x + 1;
    at(x, z);
    block(cx, 1.059, z - 1.357, 4.78, 2.119, 2.95, cream, 0.186);
    block(cx, 0.276, z - 1.53, 4.85, 0.56, 3.381, plum, 0.154);
    block(cx, 2.035, z - 1.28, 4.955, 0.229, 3.164, berry, 0.103);
    roof(cx, 2.193, z - 1.28, 5.006, 3.164, 0.853, [berry, coral, 0xcc3945, 0xee5636]);
    entry(x, z + 0.138, berry);
    for (const a of [-1.11, 0.813, 2.932]) {
      block(x + a, 1.083, z + 0.199, 0.155, 1.919, 0.189, plum);
      for (let i = 0; i < 7; i++) bead(x + a, 0.487 + i * 0.208, z + 0.303, 0.044, 0.044, 0.033, 0xffdb6a, 6);
    }
    block(x + 1.873, 1.148, z + 0.135, 1.954, 1.37, 0.215, plum, 0.11);
    for (let j = 0; j < 3; j++) {
      const u = x + 1.265 + 0.61 * j;
      glass(u, 1.136, z + 0.259, 0.516, 1.126, plum);
      disc(u, 1.121, z + 0.284, 0.227, gold);
      disc(u, 1.121, z + 0.313, 0.197, j === 1 ? berry : marine);
      star(u, 1.121, z + 0.342, 0.176, pearl, false, 5);
    }
    for (let j = 0; j < 16; j++) {
      const u = cx + (j - 7.5) * 0.287;
      block(u, 2.041, z + 0.231, 0.287, 0.145, 0.638, j % 2 ? cream : coral);
      bead(u, 1.961, z + 0.49, 0.145, 0.136, 0.103, j % 2 ? cream : coral);
    }
    for (const s of sides) {
      for (let i = 0; i < 3; i++) {
        const u = cx + s * (0.56 + 0.324 * i);
        block(u, 2.407 - i * 0.086, z + 0.091, 0.38, 0.142, 0.59, plum);
        bead(u, 2.407 - i * 0.086, z + 0.401, 0.063, 0.062, 0.047, gold);
      }
    }
    disc(cx, 2.524, z + 0.339, 0.589, plum, 0.543);
    disc(cx, 2.524, z + 0.373, 0.493, berry);
    star(cx, 2.524, z + 0.402, 0.446, gold, false, 5);
  }

  function gym(x, z) {
    const u = x - 0.472,
      w = z - 1.512;
    at(x, z);
    block(u, 1.02, w - 0.176, 5.78, 2.041, 2.258, plum, 0.32);
    block(u, 0.19, w - 0.176, 5.874, 0.396, 2.317, marine, 0.21);
    block(u, 0.392, w - 0.176, 5.896, 0.095, 2.353, gold);
    block(u, 2.112, w, 5.938, 0.344, 2.994, ink, 0.166);
    block(u, 2.241, w, 5.963, 0.122, 3.025, cream);
    for (let j = 0; j < 8; j++) {
      const a = u + (j - 3.5) * 0.673;
      glass(a, 1.217, z - 0.546, 0.593, 1.337, plum);
      block(a - 0.308, 1.195, z - 0.516, 0.069, 1.523, 0.137, cream);
      star(a, 1.37, z - 0.495, j % 2 ? 0.094 : 0.066, gold);
    }
    for (const s of sides) {
      const a = u + s * 2.697;
      lathe(
        a,
        0,
        w + 0.821,
        0.254,
        0.251,
        [
          [0, 1, ink],
          [0.42, 1, marine],
          [0.51, 0.81, gold],
          [1.779, 0.72, cream],
          [1.87, 1, gold],
          [2.016, 1, ink],
        ],
        12,
      );
      for (let j = 0; j < 4; j++)
        block(a + s * 0.174, 1.141, w - 0.989 + j * 0.554, 0.128, 1.097, 0.469, lagoon);
    }
    // A short projecting airlock is the only solid bay in row nine.
    block(x, 1.011, z - 0.176, 1.89, 2.038, 0.899, marine, 0.138);
    entry(x, z + 0.188, plum, true);
    block(x, 2.088, z + 0.104, 2.082, 0.201, 0.873, ink, 0.134);
    block(x, 2.196, z + 0.128, 2.009, 0.08, 0.855, gold);
    for (const s of sides) lantern(x + s * 0.872, 0, z + 0.203);

    // A segmented sapphire skylight, with two oblique brass orbits. The
    // reflected horizon runs continuously behind the raised meridians.
    const sky = (a, t, r = 1) => [
      u + 2.676 * r * cos(a) * cos(t),
      2.314 + 1.554 * r * sin(t),
      w + 1.34 * r * sin(a) * cos(t),
    ];
    const hues = [0x1b2659, 0x514390, 0x5262b6, 0x246fbb, 0x29bad3, 0x92f2eb, 0xc6ffff];
    for (let j = 0; j < 48; j++) {
      const a = (tau * j) / 48;
      for (let i = 0; i <= 12; i++) {
        const t = (i * 1.501) / 12,
          c = mix(hues[floor(i / 2)], hues[min(6, floor(i / 2) + 1)], (i % 2) * 0.5);
        const glint = 0.19 * sin(8 * a + t * 3) + 0.33 * max(0, cos(5 * a + t * 4)) ** 12;
        const k = v(...sky(a, t), c, 0.91 + glint);
        v(...sky(a + tau / 48, t), c, 1.03 + glint);
        if (i) quad(k - 2, k, k + 1, k - 1);
      }
      if (!(j % 4))
        pipe(
          samples(14, (t) => sky(a, t * 1.53, 1.008)),
          0.026,
          j % 12 ? marine : gold,
          6,
        );
    }
    for (const t of [0.071, 0.676, 1.249])
      pipe(
        samples(48, (q) => sky(q * tau, t, 1.008)),
        0.025,
        cream,
      );
    bead(u, 3.866, w, 0.311, 0.118, 0.23, gold, 12);
    for (let j = 0; j < 46; j++) {
      const a = between(0.15, 3),
        t = between(0.114, 1.26);
      const p = sky(a, t, 1.018);
      if (j % 4 === 0) star(...p, 0.087, pearl);
      else bead(...p, 0.028, 0.028, 0.028, pearl, 5);
    }
    const orbit = (a, s) => [
      u + 2.925 * cos(a),
      2.799 + 0.758 * cos(a) * s + 0.117 * sin(a),
      w + (sin(a) < 0 ? 1.452 : 1.661) * sin(a),
    ];
    for (const s of sides) {
      pipe(
        samples(64, (t) => orbit(t * tau, s)),
        0.042,
        s === 1 ? gold : 0xffdc9c,
        8,
      );
      const [a, h, b] = orbit(s === 1 ? 0.661 : PI - 0.661, s);
      if (s > 0) {
        for (let j = 0; j < 10; j++) {
          const k = (j * tau) / 10;
          rod(
            [a + 0.293 * cos(k), h + 0.293 * sin(k), b],
            [a + 0.526 * cos(k), h + 0.526 * sin(k), b],
            0.081,
            gold,
            6,
            0.15,
          );
        }
        bead(a, h, b, 0.368, 0.369, 0.349, 0xff8e2f, 16);
        disc(a, h, b + 0.335, 0.205, gold, 0.091);
        star(a, h, b + 0.374, 0.153, pearl);
      } else {
        // Crescent with a real open bite, dark return and bright rim.
        for (let i = 0; i <= 28; i++) {
          const t = i / 28,
            r = 0.45,
            theta = PI * (0.312 + 1.376 * t),
            k = next();
          for (const dz of [-0.084, 0.084]) {
            v(a + r * cos(theta), h + r * sin(theta), b + dz, cream);
            v(
              a + r * cos(0.312 * PI) - 0.389 * sin(PI * t) - 0.009,
              h + r * sin(0.312 * PI) * cos(PI * t),
              b + dz,
              0xffd77f,
            );
          }
          if (i) {
            quad(k - 4, k - 2, k + 2, k);
            quad(k - 1, k - 3, k + 1, k + 3);
            quad(k - 2, k - 1, k + 3, k + 2);
            quad(k - 4, k, k + 1, k - 3);
          }
        }
        star(a + 0.212, h + 0.046, b + 0.14, 0.164, pearl);
      }
    }
    block(x, 2.431, z + 0.409, 1.431, 0.54, 0.263, plum, 0.125);
    // Raised G Y M lettering, large enough to identify from the junction.
    for (const stroke of [
      [
        [-2, 1],
        [-4, 1],
        [-4, -1],
        [-2, -1],
        [-2, 0],
        [-3, 0],
      ],
      [
        [-1, 1],
        [0, 0],
        [1, 1],
      ],
      [
        [0, 0],
        [0, -1],
      ],
      [
        [2, -1],
        [2, 1],
        [3, 0],
        [4, 1],
        [4, -1],
      ],
    ])
      pipe(
        stroke.map(([a, h]) => [x + 0.144 * a, 2.437 + 0.151 * h, z + 0.557]),
        0.033,
        cream,
      );
  }

  function dish(x, y, z) {
    lathe(
      x,
      y,
      z,
      0.668,
      0.603,
      [
        [0, 1, ink],
        [0.137, 1, marine],
        [0.21, 0.79, gold],
        [0.29, 0.58, ink],
        [0.811, 0.397, 0x74939c],
        [0.903, 0.48, cream],
      ],
      16,
    );
    for (const s of sides) {
      rod([x + 0.528 * s, y + 0.18, z], [x + s * 0.27, y + 1.121, z], 0.117, cream, 8);
      disc(x + s * 0.273, y + 1.024, z + 0.218, 0.154, coral, 0.439);
    }
    // Tilt the paraboloid, its radial ribs and the feed tripod together.
    const n = new T.Vector3(0.51, 0.692, 0.553).normalize();
    const u = new T.Vector3(n.z, 0, -n.x).normalize(),
      w = u.clone().cross(n);
    function p(a, r, h = 0) {
      return new T.Vector3(x, y + 1.131, z)
        .addScaledVector(u, r * cos(a))
        .addScaledVector(w, r * sin(a))
        .addScaledVector(n, 0.23 * r * r + h)
        .toArray();
    }
    for (let j = 0; j < 40; j++) {
      const a = (tau * j) / 40,
        b = (tau * (j + 1)) / 40;
      for (const side of sides) {
        for (let i = 0; i <= 7; i++) {
          const r = 0.089 + 0.187 * i,
            c = side === 1 ? mix(0x609cb1, pearl, 0.32 + 0.096 * i) : marine;
          const k = v(...p(a, r, side * 0.041), c, j % 2 ? 0.92 : 1);
          v(...p(b, r, side * 0.041), c);
          if (!i) continue;
          if (side > 0) quad(k - 2, k - 1, k + 1, k);
          else quad(k, k + 1, k - 1, k - 2);
        }
      }
      if (j % 4 === 0)
        pipe(
          samples(8, (t) => p(a, 0.124 + t * 1.26, 0.055)),
          0.023,
          pearl,
          5,
        );
    }
    pipe(
      samples(48, (t) => p(t * tau, 1.398)),
      0.069,
      cream,
      7,
    );
    pipe(
      samples(48, (t) => p(t * tau, 1.322, 0.057)),
      0.029,
      coral,
    );
    rod(p(0, 0, -0.16), p(0, 0, 0.14), 0.186, ink, 14);
    // Turn the bearing cover and feed horn about the reflector normal.
    // Absolute axial distances keep these profiles independent of bowl sag.
    function housing(rows) {
      const count = 20,
        start = next();
      for (const [h, r, c] of rows) {
        const k = next();
        for (let i = 0; i < count; i++) v(...p((i * tau) / count, r, h - 0.23 * r * r), c);
        if (k !== start) stitch(k - count, k, count);
        else cap(k, count, false);
      }
      cap(next() - count, count);
    }
    housing([
      [0.028, 0.49, marine],
      [0.144, 0.501, lagoon],
      [0.176, 0.458, spray],
      [0.189, 0.468, ink],
      [0.312, 0.452, marine],
      [0.357, 0.377, lagoon],
      [0.368, 0.298, gold],
      [0.389, 0.248, cream],
      [0.404, 0.219, ink],
      [0.439, 0.148, marine],
      [0.463, 0.089, spray],
    ]);
    for (let j = 0; j < 3; j++) {
      const a = 0.58 + (tau * j) / 3;
      rod(p(a, 1.232, 0.057), p(0, 0, 1.198), 0.032, marine);
      rod(p(a, 1.232, 0.012), p(a, 1.232, 0.112), 0.091, bronze, 8, 0.81);
      rod(p(a, 1.232, 0.099), p(a, 1.232, 0.143), 0.079, gold, 8, 0.84);
    }
    housing([
      [0.904, 0.219, bronze],
      [0.929, 0.235, gold],
      [0.968, 0.227, cream],
      [1.079, 0.141, lagoon],
      [1.102, 0.16, marine],
      [1.184, 0.178, ink],
      [1.217, 0.157, coral],
      [1.243, 0.123, gold],
    ]);
    rod(p(0, 0, 1.101), p(0, 0, 1.38), 0.132, ink, 12, 0.72);
    rod(p(0, 0, 1.33), p(0, 0, 1.419), 0.083, gold, 12);
    bead(...p(0, 0, 1.443), 0.072, 0.073, 0.072, coral);
  }
  function launch(x, y, z) {
    lathe(
      x,
      y,
      z,
      1.122,
      0.99,
      [
        [0, 1, ink],
        [0.13, 1, marine],
        [0.18, 0.94, gold],
        [0.25, 0.94, ink],
      ],
      24,
    );
    // Paired booster bells, thermal collars, riveted pipes and nose fairing.
    for (const s of [-1, 0, 1]) {
      const u = x + s * 0.518,
        r = s ? 0.179 : 0.366,
        h = s ? 2.513 : 3.98;
      lathe(
        u,
        y + 0.149,
        z,
        r,
        r,
        [
          [0, 0.929, ink],
          [0.26, 0.53, 0x546679],
          [0.31, 0.53, bronze],
          [0.36, 0.96, ink],
          [0.474, 1, coral],
          [0.613, 1, coral],
          [0.662, 1, cream],
          [h * 0.53, 1, pearl],
          [h * 0.547, 1, marine],
          [h * 0.578, 1, marine],
          [h * 0.59, 1, cream],
          [h * 0.727, 1, pearl],
          [h * 0.759, 1, coral],
          [h * 0.808, 0.938, coral],
          [h * 0.822, 0.92, pearl],
          [h * 0.901, 0.716, pearl],
          [h * 0.978, 0.231, cream],
          [h, 0.07, coral],
        ],
        s ? 12 : 20,
      );
      rod(
        [u - r * 0.707, y + 0.72, z + r * 0.694],
        [u - r * 0.707, y + h * 0.84, z + r * 0.694],
        0.019,
        bronze,
      );
      if (s) {
        panel(
          [u, y + 0.33, z],
          [u + s * 0.409, y + 0.26, z],
          [u + s * 0.34, y + 0.6, z],
          [u, y + 1.33, z],
          coral,
        );
      } else {
        disc(u, y + 2.822, z + r, 0.152, ink, 0.073);
        disc(u, y + 2.822, z + r + 0.022, 0.112, lagoon);
        star(u, y + 1.727, z + r + 0.043, 0.19, coral);
      }
    }
    // Open lattice and service platforms deliberately leave sky between
    // the rocket and its gantry.
    const a = x - 1.249;
    for (const s of sides) {
      for (const b of sides)
        rod([a + s * 0.206, y, z + 0.246 * b], [a + s * 0.206, y + 3.613, z + 0.246 * b], 0.062, berry);
      for (let j = 0; j < 6; j++) {
        const v = y + j * 0.574 + 0.09;
        rod([a - 0.213, v, z + 0.244 * s], [a + 0.213, v + 0.573, z + 0.244 * s], 0.034, coral);
        rod([a + 0.213, v, z + 0.244 * s], [a - 0.213, v + 0.573, z + 0.244 * s], 0.029, coral);
        rod([a - 0.213, v, z + 0.244 * s], [a + 0.213, v, z + 0.244 * s], 0.041, cream);
      }
    }
    for (const h of [1.49, 2.91, 3.527]) {
      block(a + 0.37, y + h, z, 1.283, 0.106, 0.621, coral);
      block(a + 0.37, y + h + 0.058, z, 1.244, 0.045, 0.667, cream);
      rod([a, y + h - 0.47, z], [a + 0.637, y + h - 0.053, z], 0.037, berry);
    }
    bead(a, y + 3.719, z, 0.105, 0.146, 0.107, coral);
  }
  function spaceCenter(x, z) {
    at(x, z - 3);
    const w = z - 2.974;
    // Step the rear storey back from the playable strip at z=7.
    block(x, 1.203, w, 8.71, 2.403, 6.138, 0xe7c687, 0.33);
    block(x, 0.241, z - 3.65, 8.811, 0.503, 7.541, marine, 0.172);
    block(x, 2.176, w, 8.855, 0.382, 6.327, marine, 0.152);
    block(x, 2.395, w, 8.886, 0.116, 6.341, cream);
    block(x, 2.491, w, 8.543, 0.142, 6.087, 0x6097a0, 0.309);
    for (let j = -5; j <= 5; j++) {
      block(x + j * 0.766, 0.559, z - 6.685, 0.737, 0.134, 1.383, 0x669ca1);
      for (let i = 0; i < 5; i++)
        block(x + j * 0.766, 0.666, z - 7.1 + i * 0.193, 0.633, 0.115, 0.089, cream);
    }
    for (const s of sides) {
      const u = x + s * 2.645;
      at(u, z - 2);
      block(u, 1.421, z - 2.684, 3.186, 2.842, 5.323, pearl, 0.316);
      block(u, 0.296, z - 2.584, 3.253, 0.599, 5.366, marine, 0.209);
      block(u, 0.559, z - 2.557, 3.27, 0.084, 5.341, coral);
      block(u, 2.31, z - 2.561, 3.342, 0.264, 5.379, marine, 0.127);
      block(u, 2.552, z - 2.555, 3.38, 0.349, 5.414, cream, 0.15);
      block(u, 2.753, z - 2.524, 3.201, 0.184, 5.206, lagoon, 0.087);
      block(u, 2.861, z - 2.51, 3.005, 0.115, 5.124, marine, 0.084);
      for (let j = 0; j < 6; j++) {
        const a = u + (j - 2.5) * 0.482;
        glass(a, 1.46, z + 0.116, 0.472, 1.376);
        block(a - 0.226, 1.422, z + 0.135, 0.044, 1.631, 0.112, ink);
        if (j % 2 === 0) {
          block(a - 0.204, 1.433, z + 0.139, 0.151, 1.71, 0.259, cream, 0.068);
          block(a - 0.204, 1.861, z + 0.276, 0.083, 0.465, 0.045, gold);
        }
        block(u + s * 1.601, 1.377, z - 0.689 - j * 0.77, 0.143, 1.372, 0.68, marine);
        block(u + s * 1.672, 1.314, z - 0.689 - j * 0.77, 0.041, 1.094, 0.528, lagoon);
      }
      block(u, 1.61, z + 0.126, 3.018, 0.075, 0.064, cream);
      block(u, 2.319, z + 0.156, 3.25, 0.112, 0.095, coral);
      // Raised solar fins and silver bus bars on the north roofs.
      for (let j = -2; j <= 2; j++) {
        const a = u + j * 0.554;
        block(a, 2.937, z - 3.985, 0.49, 0.12, 1.886, ink);
        for (let i = 0; i < 6; i++)
          block(a, 3.002, z - 3.259 - 0.29 * i, 0.424, 0.031, 0.254, i % 3 === 0 ? 0x44b3cd : 0x3862a0);
        block(a - 0.254, 3.009, z - 3.985, 0.036, 0.072, 1.923, cream);
      }
      // Copper cooling lines, deck rails and warning chevrons are visible
      // from the stairs even when the upper gantry leaves the frame.
      for (const b of sides) {
        const a = u + 1.35 * b;
        pipe(
          [
            [a, 2.909, z - 3.01],
            [a, 3.041, z - 2.83],
            [a, 3.041, z - 0.568],
            [a - 0.21 * b, 3.041, z - 0.348],
            [u + 0.664 * b, 3.041, z - 0.348],
          ],
          0.041,
          bronze,
          7,
        );
        for (let i = 0; i < 4; i++) block(a, 2.96, z - 0.63 - i * 0.583, 0.142, 0.145, 0.077, cream);
      }
      const edge = u + s * 1.437;
      for (let j = 0; j <= 5; j++)
        rod([edge, 2.909, z - 0.22 - j * 0.54], [edge, 3.29, z - 0.22 - j * 0.54], 0.026, cream);
      for (const h of [3.11, 3.29]) rod([edge, h, z - 0.22], [edge, h, z - 2.92], 0.021, gold);
      // Return the handrail around the outer corner, clear of the chevrons.
      const end = u + s * 0.971;
      for (const h of [3.11, 3.29])
        pipe(
          [
            [edge, h, z - 0.22],
            [edge - s * 0.073, h, z - 0.13],
            [end, h, z - 0.13],
          ],
          0.021,
          gold,
        );
      for (const [a, t] of [
        [end, z - 0.13],
        [edge, z - 0.22],
        [edge, z - 2.92],
      ]) {
        lathe(
          a,
          2.893,
          t,
          0.079,
          0.079,
          [
            [0, 1, ink],
            [0.097, 1, coral],
            [0.133, 0.52, cream],
          ],
          8,
        );
        bead(a, 3.29, t, 0.044, 0.043, 0.044, bronze, 6);
      }
      rod([end, 2.91, z - 0.13], [end, 3.29, z - 0.13], 0.026, cream);
      for (let j = -4; j <= 4; j++) {
        const a = u + j * 0.184;
        panel(
          [a - 0.06, 2.935, z - 0.114],
          [a + 0.046, 2.935, z - 0.114],
          [a + 0.132, 2.935, z - 0.271],
          [a + 0.026, 2.935, z - 0.271],
          j % 2 ? cream : gold,
        );
      }
      for (const b of sides) {
        const a = u + 1.478 * b;
        block(a, 1.471, z + 0.07, 0.26, 2.808, 0.348, pearl, 0.109);
        block(a, 0.336, z + 0.128, 0.372, 0.669, 0.387, 0xe1a557);
        if (b !== s) lantern(a, 2.802, z + 0.069);
      }
      for (let j = 0; j < 7; j++) {
        const a = x + s * 4.32,
          t = z - 0.718 - j * 0.825;
        block(a, 1.407, t, 0.139, 1.578, 0.655, marine);
        block(a + s * 0.09, 1.476, t, 0.046, 1.188, 0.519, 0x78cece);
      }
    }
    at(x, z);
    // Central vaulted gallery looking down the double stair.
    for (let j = 0; j < 9; j++) {
      const a = z - 5.56 + j * 0.666;
      for (let k = 0; k <= 16; k++) {
        const p = (k * PI) / 16,
          u = x + 1.065 * cos(p),
          h = 2.574 + 0.806 * sin(p);
        const i = v(u, h, a, lagoon, 0.62 + 0.42 * sin(p));
        v(u, h, a + 0.664, 0x57ced6, 0.67 + 0.52 * sin(p));
        if (k) quad(i - 2, i - 1, i + 1, i);
      }
      pipe(
        samples(16, (t) => [x + 1.069 * cos(PI * t), 2.574 + 0.81 * sin(PI * t), a + 0.657]),
        0.054,
        cream,
      );
    }
    block(x, 1.419, z - 0.062, 2.109, 2.839, 0.533, ink, 0.204);
    entry(x, z + 0.169, marine, true);
    for (const s of sides) {
      glass(x + s * 0.834, 1.081, z + 0.253, 0.288, 1.658);
      block(x + s * 1.011, 1.472, z + 0.216, 0.093, 2.572, 0.29, cream);
    }
    disc(x, 2.667, z + 0.482, 0.616, cream, 0.511, 32);
    disc(x, 2.667, z + 0.527, 0.536, marine, 0.061, 32);
    disc(x, 2.667, z + 0.548, 0.302, lagoon);
    pipe(
      samples(40, (t) => [
        x + 0.639 * cos(t * tau),
        2.667 + 0.28 * cos(t * tau) + 0.19 * sin(t * tau),
        z + 0.55 + 0.078 * sin(t * tau),
      ]),
      0.036,
      gold,
    );
    star(x - 0.153, 2.838, z + 0.623, 0.171, pearl);
    bead(x + 0.506, 3.002, z + 0.613, 0.069, 0.074, 0.078, coral);
    at(x - 2, z - 3);
    launch(x - 2.203, 2.915, z - 1.652);
    at(x + 2, z - 3);
    dish(x + 2.531, 2.917, z - 1.461);
  }

  function meteorGarden() {
    const x = 57,
      z = 21;
    at(x, z, 1);
    // Inlaid stone orrery. The two ellipses and the meteor trail continue
    // flush under the spectator at (56,21) and across the eastern path.
    lathe(
      x,
      0.007,
      z,
      1.328,
      1.328,
      [
        [0, 1, 0xb87756],
        [0.008, 0.969, cream],
        [0.014, 0.91, 0xd99a65],
      ],
      40,
    );
    for (const r of [0.74, 1.14]) hoop(x, 0.027, z, r, r, 0.016, cream);
    for (let j = 0; j < 12; j++) {
      const a = (tau * j) / 12;
      star(x + 0.938 * cos(a), 0.027, z + 0.938 * sin(a), j % 3 ? 0.08 : 0.169, j % 3 ? cream : marine, true);
    }
    for (let j = 0; j < 2; j++) {
      const track = (a) => [
        x + (1.82 + 0.26 * j) * cos(a),
        0.036,
        z + (j ? -0.64 : 0.64) * cos(a) + 0.84 * sin(a),
      ];
      pipe(
        samples(52, (t) => track(t * tau)),
        0.014,
        j ? gold : pearl,
        5,
      );
      for (let i = 0; i < 4; i++) {
        const [u, , w] = track(i * 1.57 + j * 0.89);
        lathe(
          u,
          0.022,
          w,
          0.121,
          0.121,
          [
            [0, 1, bronze],
            [0.021, 0.89, marine],
            [0.026, 0.57, gold],
          ],
          12,
        );
      }
    }
    at(x, z);
    lathe(
      x,
      0,
      z,
      0.571,
      0.534,
      [
        [0.013, 1, mahogany],
        [0.099, 0.91, 0x994d44],
        [0.151, 0.872, plum],
        [0.195, 0.796, marine],
      ],
      14,
      0.086,
    );
    // The script calls this the White Rock. A broken pearly crust over
    // blue-grey facets, embedded in fragments of darker impact glass.
    lathe(
      x,
      0.129,
      z,
      0.392,
      0.386,
      [
        [0, 0.81, 0x44748e],
        [0.261, 1.096, 0x8abac8],
        [0.679, 0.913, 0xe6f9ea],
        [0.793, 0.704, pearl],
        [1.034, 0.352, 0xffffed],
      ],
      9,
      0.156,
    );
    for (let i = 0; i < 9; i++) {
      const a = 2.4 * i;
      pebble(
        x + 0.418 * cos(a),
        0.12,
        z + 0.406 * sin(a),
        between(0.068, 0.13),
        i % 2 ? ink : 0x58547a,
        0.139,
      );
    }
    for (const [u, h, w] of [
      [0.184, 0.481, 0.36],
      [-0.118, 0.782, 0.348],
      [0.312, 0.624, 0.191],
    ])
      star(x + u, h, z + w, 0.061, pearl);
    for (const [a, b] of [
      [55, 18],
      [59, 20],
      [61, 21],
      [54, 25],
    ]) {
      const h = dune(a, b);
      lathe(
        a,
        h - 0.113,
        b,
        0.378,
        0.327,
        [
          [0, 1, ink],
          [0.312, 0.836, plum],
          [0.38, 0.789, marine],
          [0.52, 0.381, 0x656792],
        ],
        8,
        0.17,
      );
      rosette(a + 0.17, h, b + 0.203, 0.261);
      crystal(a - 0.23, h, b + 0.209, 0.098, 0.361, spray, -0.11);
    }
  }
  function notice(x, z) {
    at(x, z);
    const trim = x === 34 ? plum : x === 66 ? marine : lagoon;
    for (const s of sides) {
      block(x + s * 0.331, 0.382, z, 0.1, 0.764, 0.142, walnut);
      block(x + s * 0.331, 0.079, z, 0.178, 0.157, 0.213, bronze);
      rosette(x + s * 0.322, 0, z + 0.088, 0.192, 7);
    }
    block(x, 0.808, z, 1.018, 0.681, 0.163, trim, 0.067);
    block(x, 0.807, z + 0.092, 0.886, 0.534, 0.046, cream);
    block(x, 0.789, z + 0.127, 0.57, 0.044, 0.025, trim);
    block(x, 0.678, z + 0.126, 0.412, 0.039, 0.024, bronze);
    block(x, 1.128, z, 1.079, 0.082, 0.247, gold);
    disc(x, 1.071, z + 0.141, 0.186, trim);
    star(x, 1.07, z + 0.157, 0.147, pearl);
  }

  // This is an outdoor pack. Supply its complete terrain once, including
  // the verge, so the compiler's later meadow pass cannot fill the sea.
  let built = false;
  function terrain() {
    if (built) return;
    built = true;
    landscape();
    harbour();
    meteorGarden();
    gardens();
    for (const { x, z, to } of map.warps) {
      buildings.push([x, z]);
      switch (to) {
        case "14.0":
          gym(x, z);
          break;
        case "14.3":
          shop(x, z, true);
          break;
        case "14.5":
          shop(x, z, false);
          break;
        case "14.9":
          spaceCenter(x, z);
          break;
        case "14.11":
          arcade(x, z);
          break;
        default:
          cottage(x, z, to);
      }
    }
    for (const { x, z } of map.signs) {
      if (tile(x, z) === 3 || tile(x, z) === 0x131) notice(x, z);
    }
    finish();
  }
  if (brush.terrain) brush.terrain = terrain;
  terrain();
}
