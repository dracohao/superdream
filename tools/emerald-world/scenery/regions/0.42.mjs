// Route 127 — the sunken ridges south of Mossdeep.
export const name = "Route 127";
export const actors = {
  1: 3,
  2: 1, // Camden, Donny
  5: 2,
  6: 8,
  7: 2, // Jonah, Roger, Henry
  8: 3,
  9: 2,
  10: 7, // Aidan, Koji, Athena
};

// Water, beach and banks are drawn by shoreline.mjs.
export const shore = {
  kind: "beach",
  depth: 0.9,
  firm: () => () => true,
  sand: (map) => map.solid,
  bank: () => () => false,
};

export default function route127({ T, root, map, random, path }, lay) {
  const { width, height, tile, solid } = map;
  const { sin, cos, PI, min, max, abs, hypot, exp, floor, round, sqrt } = Math;
  const { lerp, smoothstep: smooth, clamp } = T.MathUtils;
  const tau = 2 * PI;
  const range = (a, b) => lerp(a, b, random());
  const jitter = (r) => range(-r, r);
  const pick = (list) => list[floor(random() * list.length)];
  const palette = new Map();
  function color(c) {
    if (c.isColor) return c;
    if (!palette.has(c)) palette.set(c, new T.Color(c));
    return palette.get(c);
  }
  const mix = (a, b, t) => color(a).clone().lerp(color(b), t);
  const chalk = 0xdffff8,
    spray = 0x94f5ec,
    jade = 0x26c8c4;
  const dusk = 0x153457,
    shale = 0x344964,
    pearl = 0xffefc1;

  // Match the five-tile culling cells. In Field.metal the local Surf wake
  // displaces blue/green vertices of material zero, including the foam.
  const patches = new Map();
  let patch;
  function at(x, z, ground = false) {
    const key = [floor((x + 0.5) / 5), floor((z + 0.5) / 5), +ground].join();
    if (!patches.has(key)) patches.set(key, { ground, pos: [], col: [], idx: [] });
    patch = patches.get(key);
  }
  const next = () => patch.pos.length / 3;
  function point(x, y, z, c, k = 1) {
    const { r, g, b } = color(c);
    patch.col.push(r * k, g * k, b * k);
    return patch.pos.push(x, y, z) / 3 - 1;
  }
  const tri = (a, b, c) => patch.idx.push(a, b, c);
  const quad = (a, b, c, d) => patch.idx.push(a, b, c, a, c, d);
  function belt(low, high, n) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      quad(low + i, high + i, high + j, low + j);
    }
  }
  function finish() {
    const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
    for (const { pos, col, idx, ground } of patches.values()) {
      if (!idx.length) continue;
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
      g.setAttribute("color", new T.Float32BufferAttribute(col, 3));
      g.setIndex(idx);
      g.computeVertexNormals();
      const mesh = new T.Mesh(g, material);
      mesh.name = ground ? "127 · beachcombing" : "127 · basalt straits";
      if (ground) mesh.userData.fieldMaterial = 1;
      root.add(mesh);
    }
  }

  // Keep the compiler's outdoor underlay but suppress the meadow beneath
  // the rock and sand. Route 127 combines General and Mossdeep metatiles.
  path(
    [
      [0, height / 2],
      [width, height / 2],
    ],
    height / 2 + 2,
  );
  const inside = (x, z) => x >= 0 && z >= 0 && x < width && z < height;
  const cap = (t) => t === 0x71 || t === 0x6c || t === 0xbe;
  const grove = (t) => t === 0x2f8 || t === 0x2f9 || t === 0x324 || t === 0x325;
  // 14e is the outer lip, already diveable. 230, 231, 238 and 239
  // are surface water. The two isolated 14f eyes have the same behaviour.
  const deep = (t) => t === 0x14e || t === 0x14f || t === 0x232 || t === 0x234 || (t >= 0x23a && t <= 0x25f);
  const sea = (t) =>
    t === 0x170 ||
    t === 0x1a3 ||
    t === 0x1a4 ||
    t === 0x1ad ||
    t === 0x1af ||
    t === 0x1b5 ||
    t === 0x1b7 ||
    (t >= 0x1bd && t <= 0x1bf) ||
    (t >= 0x206 && t <= 0x261) ||
    deep(t);
  // Open mountain tops have no traversable connection to the water or sand.
  const cliff = (x, z) => inside(x, z) && !grove(tile(x, z)) && (solid(x, z) || cap(tile(x, z)));
  const land = (x, z) => inside(x, z) && (solid(x, z) || !sea(tile(x, z)));
  const diving = (x, z) => inside(x, z) && deep(tile(x, z));
  const copse = (x, z) => inside(x, z) && grove(tile(x, z));
  const dune = (x, z) => inside(x, z) && tile(x, z) === 0x124;

  // Measure distance to the opposing tile footprints, then reconstruct
  // between centres. Extend only the three connected sides of the chart.
  function distanceField(mask, radius) {
    const stride = width + radius + 2;
    const table = new Float32Array(stride * height);
    const sample = (x, z) => mask(max(0, x), clamp(z, 0, height - 1));
    for (let z = 0; z < height; z++)
      for (let x = 0; x < stride; x++) {
        const inner = sample(x, z);
        let best = radius * radius;
        for (let j = -radius; j <= radius; j++) {
          const b = max(0, abs(j) - 0.5) ** 2;
          if (b >= best) continue;
          for (let i = -radius; i <= radius; i++) {
            const d = max(0, abs(i) - 0.5) ** 2 + b;
            if (d < best && sample(x + i, z + j) !== inner) best = d;
          }
        }
        table[x + z * stride] = (inner ? 1 : -1) * sqrt(best);
      }
    return (x, z) => {
      x = clamp(x, 0, stride - 1);
      z = clamp(z, 0, height - 1);
      const i = min(stride - 2, floor(x)),
        j = min(height - 2, floor(z));
      const u = x - i,
        k = i + j * stride;
      return lerp(lerp(table[k], table[k + 1], u), lerp(table[k + stride], table[k + stride + 1], u), z - j);
    };
  }
  function rounded(mask) {
    const f = distanceField(mask, 4);
    return (x, z) => {
      const d = f(x, z);
      if (abs(d) > 1.3) return d;
      const mean = (f(x - 0.63, z) + f(x + 0.63, z) + f(x, z - 0.63) + f(x, z + 0.63)) * 0.25;
      return lerp(d, mean, 0.73 * (1 - smooth(abs(d), 0.16, 1.3)));
    };
  }
  const coast = rounded(land),
    rock = distanceField(cliff, 3);
  const trench = rounded(diving),
    palm = distanceField(copse, 2);
  const grass = distanceField(dune, 2);
  const ripple = (x, z) =>
    0.46 * sin(x * 1.63 + z * 3.72 + 0.7 * sin(3 * x - z)) +
    0.31 * cos(z * 6.5 - x * 0.92) +
    0.23 * sin(x * 5.5 + z * 10.7);
  const drift = (x, z) =>
    0.53 * cos(x * 0.48 + z * 0.26 + sin(z * 0.71)) +
    0.47 * sin(z * 0.87 - x * 0.61 + 0.68 * sin(x * 0.97 + z));
  const tide = (x, z) => 0.015 + 0.007 * ripple(x, z) + 0.002 * cos(3 * z + x);
  function pigment(x, z) {
    const a = ripple(x, z),
      b = drift(x, z);
    const fleck = 0.59 * a + 0.41 * sin(x * 11 - z * 13) * cos(z * 4.3 + x * 5);
    const shore = coast(x, z) + 0.086 * a + 0.094 * b,
      basalt = rock(x, z);
    const abyss = trench(x, z) + 0.121 * a + 0.092 * b;
    const blue = smooth(-shore + 0.38 * b + 0.24 * a, 0, 3.72);
    const c = mix(0x26c6c1, 0x1269b6, blue);
    const current = sin(x * 0.67 + z * 0.31 + 1.9 * sin(z * 0.37 - x * 0.24) + 0.51 * a);
    c.lerp(color(0x1fa6dc), 0.28 + 0.25 * current);
    c.lerp(color(0x54ecd3), 0.68 * (1 - smooth(-shore + 0.19 * a, 0.08, 1.54)));
    c.lerp(color(0x94efd1), (1 - smooth(-shore, 0.03, 0.6)) * smooth(-basalt, 0.1, 0.82));
    c.lerp(color(0x165477), 0.9 * smooth(basalt + 0.14 * fleck, -0.67, 0.13));
    if (abyss > -0.8) {
      // A cyan shelf, a refracted cobalt step and a cold, very dark floor.
      // Break up the long north/south channels with diagonal shafts of light.
      const shaft = 0.5 + 0.5 * cos(x * 3.8 + z * 1.71 + 0.62 * b + 0.38 * a);
      const shelf = mix(0x1386bb, 0x245ba9, 0.51 + 0.35 * b);
      const floorTint = mix(0x102960, 0x244e97, 0.46 + 0.26 * current + 0.21 * shaft);
      shelf.lerp(floorTint, smooth(abyss + 0.2 * b, 0.07, 1.11));
      shelf.lerp(color(0x101e50), 0.54 * smooth(abyss, 1.1, 3.7));
      c.lerp(color(0x25bfd9), 0.62 * exp(-12 * (abyss + 0.21) ** 2));
      c.lerp(shelf, smooth(abyss, -0.16, 0.21));
    }
    const sand = smooth(shore, -0.15, 0.1);
    if (sand > 0) {
      const bed = mix(0xcb8657, 0xffdf9a, smooth(shore + 0.08 * fleck, 0, 0.73));
      bed.lerp(color(0xffefbc), 0.35 + 0.31 * b);
      bed.lerp(color(0xd38a58), 0.32 * exp(-53 * (shore - 0.24) ** 2));
      const green = max(grass(x, z) - 0.07, palm(x, z) + 0.14);
      bed.lerp(color(0xa9c953), smooth(green + 0.22 * fleck, -0.49, 0.19));
      bed.lerp(color(0x366c45), smooth(green + 0.15 * fleck, 0.05, 0.8));
      bed.lerp(color(0x86554d), 0.51 * smooth(basalt + 0.1 * a, -0.6, 0.09));
      bed.lerp(color(shale), smooth(basalt, -0.05, 0.35));
      c.lerp(bed, sand);
    }
    c.multiplyScalar(0.965 + (0.115 - 0.054 * sand) * a + 0.082 * fleck + 0.06 * b);
    return [lerp(tide(x, z), 0.025 + 0.005 * fleck, sand), c];
  }

  // Share all interior vertices. Boundary samples have identical coordinates,
  // including the small chop, so the wake cannot open seams between chunks.
  function sheet(x0, z0, n) {
    at(x0 + 2, z0 + 2);
    for (let j = 0; j <= n; j++)
      for (let i = 0; i <= n; i++) {
        const x = x0 - 0.5 + (5 * i) / n,
          z = z0 - 0.5 + (5 * j) / n;
        const [y, c] = pigment(x, z);
        const k = point(x, y, z, c);
        if (i && j) {
          if ((i + j) % 2) quad(k - n - 2, k - 1, k, k - n - 1);
          else quad(k - 1, k, k - n - 1, k - n - 2);
        }
      }
  }
  // A tapered brush stroke. The wind pulls the fine end to the east.
  function stroke(x, z, dx, dz, w, bow, c, y = 0.032, n = 5) {
    const l = hypot(dx, dz),
      u = -dz / l,
      v = dx / l;
    let last;
    for (let j = 0; j <= n; j++) {
      const t = j / n,
        f = sin(PI * t);
      const a = x + t * dx + u * f * bow,
        b = z + t * dz + v * f * bow;
      const h = y + 0.004 * f,
        r = w * (0.63 + 0.75 * (1 - t)) * f;
      if (!j || j === n) {
        const tip = point(a, h, b, c, 0.93);
        if (j) tri(last, last + 1, tip);
        else last = tip;
      } else {
        const k = point(a - u * r, h, b - v * r, c, 0.85);
        point(a + u * r, h, b + v * r, c, 1.09);
        if (j === 1) tri(last, k + 1, k);
        else quad(last, last + 1, k + 1, k);
        last = k;
      }
    }
  }
  function fleck(x, y, z, w, d, c, k = 1) {
    const a = point(x - w, y, z, c, k * 0.82);
    point(x - w * 0.14, y, z + d, c, k);
    point(x + w, y, z - d * 0.27, c, k);
    point(x + w * 0.17, y, z - d, c, k * 1.09);
    quad(a, a + 1, a + 2, a + 3);
  }

  // Rock stacks have a battered foot, a wet band, vertical cleavage and
  // an oblique fracture across the top. Repeat each fracture up the stone
  // but split the normals at the shoulder to keep the planes legible.
  const crags = [],
    crowns = [];
  // Select one broad, low crown at each break in the reef.
  const gardens = [
    [20, 40],
    [11, 57],
    [65, 53],
    [54, 55],
  ];
  function plates(x, y, z, r) {
    const turn = sin(x - z) * 1.7,
      blush = smooth(cos(z), -1, 1);
    const lip = mix(0xffdd87, 0xffb5ac, blush);
    const cups = [
      [-0.26, 0.06, 0.64, 0.77],
      [0.36, -0.12, 0.92, 0.58],
      [0.18, 0.28, 0.36, 0.51],
    ];
    for (const [u, v, lift, size] of cups.slice(0, blush > 0.5 ? 3 : 2)) {
      const dx = u * cos(turn) - v * sin(turn),
        dz = v * cos(turn) + u * sin(turn);
      let last;
      const n = 13;
      for (const [width, height, c] of [
        [0.16, -0.34, 0x732e52],
        [0.27, 0.41, 0xb54055],
        [0.96, 0.78, 0xe04e3d],
        [1, 0.98, lip],
        [0.82, 0.94, 0xff9344],
        [0.4, 0.7, 0xda4451],
      ]) {
        const row = next();
        for (let i = 0; i < n; i++) {
          const a = (tau * i) / n + turn,
            wave = 0.11 * sin(3 * a + z) + 0.055 * cos(6 * a + x);
          const d = width * size * (1 + wave);
          point(
            x + r * (dx * height + d * cos(a)),
            y + r * (lift * height + d * (wave + 0.18 * cos(a - turn))),
            z + r * (dz * height + 0.78 * d * sin(a)),
            c,
            0.94 + 0.14 * cos(a),
          );
        }
        if (last !== undefined) belt(last, row, n);
        last = row;
      }
      const core = point(x + r * dx * 0.6, y + r * lift * 0.6, z + r * dz * 0.6, 0x953455);
      for (let i = 0; i < n; i++) tri(core, last + ((i + 1) % n), last + i);
    }
  }
  function stack(x, z, r, h, warm, low, blade = false) {
    at(x, z);
    const n = blade ? 5 : pick([5, 6, 7]);
    const angle = range(0, tau),
      tilt = jitter(0.19);
    const shear = blade ? range(0.25, 0.54) : range(-0.11, 0.26);
    const aspect = blade ? range(0.54, 0.78) : range(0.77, 1.04);
    const facets = [];
    for (let i = 0; i < n; i++) {
      const a = angle + (tau * (i + jitter(0.14))) / n,
        d = range(0.86, 1.13);
      const u = d * cos(a),
        v = d * sin(a) * aspect;
      facets.push([u, v, 1 + tilt * u - 0.08 * v + jitter(0.054), range(0.78, 1.14)]);
    }
    const moss = !low && !blade && random() < (warm ? 0.69 : 0.24);
    const mid = warm
      ? pick([0x995843, 0xb26848, 0xa6573d, 0x885043])
      : pick([0x415374, 0x495979, 0x425970, 0x46506b, 0x68677a]);
    const cap = moss
      ? pick([0x8ca740, 0xb6c947, 0x6da746])
      : warm
        ? pick([0xe59b56, 0xf7c376, 0xe9ad68])
        : pick([0x979195, 0x85929e, 0xb2a399, 0x79909a]);
    const tip = blade ? range(0.13, 0.35) : range(0.51, 0.84);
    function rim(level, d, c, lum = 1, seam = false) {
      const k = next();
      for (const [u, v, f, light] of facets) {
        const y = seam ? level + 0.032 * u + 0.014 * sin(z + v * 3) : level;
        const tint = seam ? mix(0x193950, c, smooth(v + 0.36 * u, -0.6, 0.45)) : c;
        const dx = r * (u * d + shear * y),
          dz = r * (v * d - 0.08 * y);
        // Tuck projecting facets back against the cliff on narrow turns.
        let span = 1;
        while (span > 0.48 && rock(x + span * dx, z + span * dz) < -0.114) span -= 0.084;
        point(x + span * dx, y < 0 ? -0.05 : y * h * f, z + span * dz, tint, lum * light * (1 + 0.126 * u));
      }
      return k;
    }
    // The exposed spines carry a dipping seam of greenstone. Pinch it
    // out round the back of each column, leaving the small scree plain.
    const spine = blade && !warm && h > 1.35 && r > 0.43;
    const base = rim(-0.01, 1.08, warm ? 0x603744 : 0x183653, 0.73);
    const foot = rim(0.21, 1.01, warm ? 0x8e4e3c : 0x285167);
    if (spine) {
      let last = base;
      for (const [level, width, c] of [
        [0.073, 1.05, 0x206073],
        [0.108, 0.94, 0x17425c],
        [0.137, 1.025, 0x5cb8ac],
        [0.158, 1.03, 0x439193],
      ]) {
        const row = rim(level, width, c, 1, true);
        belt(last, row, n);
        last = row;
      }
      belt(last, foot, n);
    } else belt(base, foot, n);
    let prev = foot;
    if (h > 0.65) {
      const band = rim(0.26, 0.97, warm ? 0xc67c53 : 0x547880, 0.86);
      belt(prev, band, n);
      prev = band;
    }
    const top = rim(0.86, tip + 0.12, spine ? 0x515383 : mid, 1.19);
    belt(prev, top, n);
    // Salt streaks follow the two actual triangles of a sheared face.
    // Shrink them to long shards before they reach the splash zone.
    if (h > 0.74)
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n,
          [u, v] = facets[i],
          [a, b] = facets[j];
        if (v + b < -0.49 || (i + floor(angle)) % 3 === 0) continue;
        const split = (s, t, c) => {
          const p = patch.pos;
          const q = (axis) => {
            const l = (prev + i) * 3 + axis,
              m = (top + j) * 3 + axis;
            const w = (t > s ? top + i : prev + j) * 3 + axis;
            return p[l] * (1 - max(s, t)) + p[m] * min(s, t) + p[w] * abs(s - t);
          };
          return point(q(0) + 0.009 * (u + a), q(1) + 0.006, q(2) + 0.009 * (v + b), c);
        };
        const pale = spine ? color(0x93cfd1) : mix(mid, cap, 0.51),
          dark = mix(mid, warm ? 0x783545 : dusk, 0.52);
        const o = split(0.11, 0.99, pale);
        split(0.04, 0.94, mid);
        split(0.22, 0.12 + 0.16 * abs(u), dark);
        split(0.39, 0.96, mid);
        split(0.89, 0.99, pale);
        tri(o, o + 2, o + 1);
        tri(o, o + 3, o + 2);
        tri(o, o + 4, o + 3);
      }
    const edge = rim(0.86, tip + 0.12, moss ? 0x47724a : mid, 1.29);
    const face = rim(1, tip, spine ? 0xb4dcd6 : cap);
    belt(edge, face, n);
    const u = x + shear * r,
      v = z - 0.08 * r;
    const apex = point(u, h * 1.04, v, cap, 1.14);
    for (let i = 0; i < n; i++) tri(apex, face + ((i + 1) % n), face + i);
    if (low && !moss && r * tip > 0.29 && rock(u, v) > 0.32 && h > 0.25) {
      const site = gardens.findIndex(([a, b]) => hypot(a - u, b - v) < 0.5);
      if (site >= 0) {
        gardens.splice(site, 1);
        plates(u, h * 1.04, v, min(0.38, r * tip, rock(u, v)));
      }
    }
    if (moss && r > 0.49) crowns.push([u, h * 1.02, v, r * tip, warm]);
  }
  // Flatten the north shoulders in the camera's line of sight. Account
  // for the horizontal camera bias as well as the height of the stack.
  function clearance(x, z) {
    let h = 5.1;
    for (let i = -1; i <= 1; i++)
      for (let j = 1; j <= 5; j++) {
        const u = round(x) + i,
          v = round(z) - j;
        if (!cliff(u, v) && abs(u - x) < 1.46) h = min(h, 0.19 + 0.85 * (z - v));
      }
    return h;
  }
  const fissure = (x, z) => map.signs.some((p) => abs(p.x - x) < 0.74 && abs(p.z - z) < 0.84);
  const headland = (x, z) =>
    (x >= 43 && x <= 63 && z >= 15 && z <= 25) || (x >= 55 && x <= 69 && z >= 60 && z <= 73);
  function outcrop(x, z, r, h, blade = false) {
    const warm = headland(x, z),
      low = h < 0.56;
    h = min(h, clearance(x, z) * 0.91);
    stack(x, z, r, h, warm, low, blade);
    crags.push([x, z, r]);
    if (r > 0.65 || blade) {
      const turns = floor(range(2, 4.65));
      const start = random() * tau;
      for (let i = 0; i < turns; i++) {
        const a = start + (tau * i) / turns;
        const u = x + cos(a) * r * 0.76,
          v = z + sin(a) * r * 0.78;
        if (rock(u, v) < 0.17 || fissure(u, v)) continue;
        const size = min(r * range(0.31, 0.58), rock(u, v) + 0.09);
        const h2 = min(h * range(0.39, 0.88), clearance(u, v) * 0.91);
        stack(u, v, size, h2, warm, h2 < 0.47, blade || random() < 0.37);
      }
    }
  }

  // Asymmetric, leaning groups step down each spine. The twin flanks
  // of the big south fork and the sentinel at the western inlet are
  // visible well ahead of the one-tile turns.
  for (const [x, z, h, r] of [
    [3.6, 6.3, 4.05, 1.49],
    [2.1, 9.7, 3.48, 1.36],
    [8.3, 2.9, 2.83, 1.1],
    [42.2, 10.4, 2.8, 1.1],
    [38.6, 13.6, 3.92, 1.26],
    [36.2, 17, 3.35, 1.06],
    [35, 21.7, 2.62, 0.87],
    [63, 6.1, 2.93, 1.27],
    [77.3, 15.6, 3.72, 1.05],
    [76.6, 23, 2.64, 0.79],
    [20.4, 32.3, 3.68, 1.21],
    [21.7, 34.4, 4.55, 1.24],
    [20.5, 37, 3.07, 0.88],
    [43.9, 33.4, 3.28, 0.98],
    [43.1, 35.3, 2.58, 0.93],
    [57.8, 32.9, 3.31, 1.18],
    [56.2, 40.4, 4.39, 1.38],
    [57.2, 44.1, 3.52, 1.13],
    [54.5, 46.7, 3.17, 1.02],
    [76.4, 37.1, 2.54, 0.86],
    [4.4, 56.6, 3.3, 1.07],
    [5.5, 61.7, 4.01, 1.14],
    [8.1, 68.3, 3.54, 1.09],
    [12.5, 75.1, 4.27, 1.43],
    [22, 72.5, 2.79, 0.82],
    [45.3, 69.6, 3.89, 1.24],
    [46.1, 73.3, 4.41, 1.35],
    [74.9, 66.6, 3.86, 1.15],
    [76, 61, 3.04, 1.02],
    [71, 74, 2.47, 0.82],
  ]) {
    const radius = min(r, rock(x, z) + 0.02);
    if (radius > 0.49) outcrop(x, z, radius, h, true);
  }
  // Pack from the widest ledges out to the narrow skerries. Jitter, radius
  // and relief all depend on clearance, not the original metatile grid.
  const candidates = [];
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      if (!cliff(x, z) || fissure(x, z)) continue;
      const u = x + jitter(0.145),
        v = z + jitter(0.145);
      candidates.push([u, v, rock(u, v) + random() * 0.26]);
    }
  candidates.sort((a, b) => b[2] - a[2]);
  for (const [x, z] of candidates) {
    const id = tile(round(x), round(z)),
      warm = headland(x, z);
    const reef = (id >= 0x150 && id <= 0x176) || (id >= 0x206 && id < 0x230);
    const depth = rock(x, z);
    const r = min(range(0.97, 1.47), 0.4 + 0.65 * depth);
    if (crags.some(([u, v, d]) => (x - u) ** 2 + (z - v) ** 2 < (0.53 * (r + d)) ** 2)) continue;
    const relief = 0.66 + 0.41 * drift(x, z) + 0.23 * ripple(x, z);
    const h = reef
      ? range(0.24, 0.69)
      : warm
        ? min(2.45, 0.61 + depth * 0.56 + relief * 0.53) * range(0.82, 1.14)
        : (0.42 + min(1.81, depth * 0.73)) * range(0.58, 1.21) * (0.59 + 0.78 * relief);
    outcrop(x, z, r, h, !warm && !reef && random() < 0.26);
  }
  // Small angular chips along the wash line.
  function chip(x, y, z, w, h, d, c, n = 6) {
    const k = next(),
      angle = tau * random();
    for (let i = 0; i < n; i++) {
      const a = angle + (tau * i) / n,
        r = range(0.86, 1.1);
      point(x + w * r * cos(a), y, z + d * r * sin(a), c, 0.52 + 0.12 * cos(a));
    }
    const top = next();
    for (let i = 0; i < n; i++) {
      const a = angle + (tau * i) / n;
      point(
        x + w * (0.65 * cos(a) + 0.12),
        y + h * (0.74 + 0.14 * sin(a)),
        z + d * 0.64 * sin(a),
        c,
        1 + 0.18 * cos(a),
      );
    }
    belt(k, top, n);
    const cap = point(x + 0.08 * w, y + h, z + 0.02 * d, c, 1.12);
    for (let i = 0; i < n; i++) tri(cap, top + ((i + 1) % n), top + i);
  }
  for (const [u, v] of candidates) {
    const x = round(u),
      z = round(v);
    at(x, z);
    const dry = headland(x, z);
    if (!crags.some(([a, b, r]) => (x - a) ** 2 + (z - b) ** 2 < (0.43 * r) ** 2))
      chip(x, -0.03, z, 0.53, range(0.31, 0.68), 0.52, dry ? 0xb67548 : 0x445873);
    if (rock(x, z) > 0.58 || random() > 0.6) continue;
    const t = random() * tau;
    const ox = u + 0.41 * cos(t),
      oz = v + 0.41 * sin(t);
    if (rock(ox, oz) < -0.05) continue;
    const hue = dry ? pick([0xb66d48, 0x98534a, 0xe29651]) : pick([0x52617a, 0x667383, 0x48536b]);
    for (let j = 0; j < 3; j++) {
      const s = range(0.113, 0.34);
      chip(ox + jitter(0.11), -0.016, oz + jitter(0.11), s, s * range(0.65, 1.31), s * 0.83, hue, 5);
    }
  }

  // Folded blades. A raised central vein separates the light and cool
  // halves, and the far ends of the blades all catch the same breeze.
  function rosette(x, y, z, size, count, shade, tip, wide = 0.13) {
    const phase = tau * random();
    for (let j = 0; j < count; j++) {
      const a = phase + 2.4 * j + jitter(0.21),
        u = cos(a),
        v = sin(a);
      const l = size * range(0.71, 1.17),
        w = wide * l;
      const h = range(0.51, 1.14) * l,
        reach = l * range(0.38, 0.96);
      const c = mix(shade, tip, range(0.34, 0.68));
      const blade = (r, b, k, color, lum) =>
        point(
          x + (u * reach + 0.19 * l) * r - v * w * b,
          y + h * k,
          z + r * reach * v + u * w * b,
          color,
          lum,
        );
      const p = blade(0, 0, 0, shade, 0.72);
      blade(0.42, -1, 0.61, c, 0.85);
      blade(0.47, 0, 0.78, c, 1.23);
      blade(0.42, 1, 0.58, c, 0.94);
      blade(1, 0, 0.91 + 0.21 * sin(a * 2), tip, range(0.79, 1.19));
      tri(p, p + 2, p + 1);
      tri(p + 1, p + 2, p + 4);
      tri(p, p + 3, p + 2);
      tri(p + 2, p + 3, p + 4);
    }
  }
  function bloom(x, y, z, r, c) {
    const k = point(x, y, z, 0xa73c2e);
    for (let i = 0; i < 5; i++) {
      const a = (tau * i) / 5,
        u = cos(a),
        v = sin(a);
      point(x + r * (u + 0.34 * v), y + 0.46 * r, z + r * (v - 0.34 * u), c);
      point(x + r * 0.8 * (u - 0.47 * v), y + 0.6 * r, z + r * 0.81 * (v + 0.47 * u), c, 1.23);
      point(x + r * 0.53 * cos(a + 0.93), y + 0.17 * r, z + r * 0.53 * sin(a + 0.93), c, 0.73);
    }
    for (let j = 0; j < 15; j++) tri(k, k + 1 + ((j + 1) % 15), k + 1 + j);
    chip(x, y + 0.07 * r, z, r * 0.31, r * 0.58, r * 0.34, 0xffcf42, 4);
  }
  for (const [x, y, z, r, warm] of crowns) {
    at(x, z);
    const size = min(r, 0.47);
    rosette(x, y - 0.04, z, size, 7, 0x17584b, warm ? 0xcada42 : 0x90c452, 0.21);
    for (let i = 0; i < 3; i++) {
      const a = i * 2.39;
      const u = x + r * 0.63 * cos(a),
        v = z + r * 0.63 * sin(a);
      chip(u, y - 0.077, v, r * 0.41, 0.15, r * 0.36, pick([0x819e39, 0x52903e, 0x83b93a]), 5);
      if (random() < 0.44) rosette(u, y + 0.02, v, size * 0.63, 6, 0x397d38, 0xdbe35b);
    }
    if (random() < (warm ? 0.66 : 0.18))
      for (let j = 0; j < 3; j++)
        bloom(
          x + jitter(size * 0.5),
          y + size * 0.48,
          z + jitter(size * 0.39),
          size * 0.22,
          j === 1 ? 0xffbc37 : 0xf34a37,
        );
  }

  // These five background events are closed Secret Power indentations,
  // not signs or door warps. Shape an inset split in the south-facing
  // ochre wall; keep the lip behind the adjacent interaction square.
  for (const { x, z } of map.signs) {
    at(x, z);
    const red = x === 59 && z === 67;
    const clay = red ? 0xa54331 : 0xd08340,
      sun = red ? 0xe5794e : 0xfcc367;
    const h = 1.34,
      n = 11;
    const rim = [];
    for (let j = 0; j < n; j++) {
      const a = (tau * j) / n,
        r = range(0.87, 1.09);
      rim.push([r * cos(a), r * sin(a), jitter(0.035)]);
    }
    function layer(w, b, d, c) {
      const k = next();
      for (const [u, v, f] of rim)
        point(x + w * u, h * 0.47 + b * v, z + d + f, c, 0.91 + 0.18 * u + 0.12 * v);
      return k;
    }
    const back = layer(0.74, 0.88, -0.53, 0x834039);
    const ridge = layer(0.764, 0.842, 0.19, clay);
    const front = layer(0.531, 0.653, 0.414, sun);
    const split = layer(0.346, 0.41, 0.453, clay);
    const seam = layer(0.217, 0.263, 0.389, 0x5d3032);
    const hollow = layer(0.12, 0.18, 0.296, 0x36243a);
    for (const [a, b] of [
      [back, ridge],
      [ridge, front],
      [front, split],
      [split, seam],
      [seam, hollow],
    ])
      belt(b, a, n);
    const center = point(x, 0.59, z + 0.25, 0x251c31);
    for (let i = 0; i < n; i++) tri(center, hollow + i, hollow + ((i + 1) % n));
    for (const s of [-1, 1]) {
      chip(x + s * 0.61, -0.035, z + 0.07, 0.324, 0.626, 0.41, clay);
      chip(x + s * 0.49, -0.014, z + 0.336, 0.23, 0.338, 0.184, sun);
      rosette(x + s * 0.48, 0.188, z + 0.3, 0.223, 6, 0x458739, 0xcbd84d);
    }
    rosette(x, 1.265, z, 0.315, 9, 0x2c6c40, 0x9cbc36, 0.21);
  }

  // A leaning palm is built around the arc of the trunk. Each leaf is
  // folded along its rachis, with separate drooping, split outer vanes.
  function palmTree(x, y, z, h, lean, size) {
    at(x, z);
    const n = 8,
      trunk = (t) => x + lean * t * t - 0.12 * sin(PI * t);
    let prev;
    for (let j = 0; j <= 11; j++) {
      const t = j / 11;
      const r = (0.105 + 0.11 * (1 - t) ** 4 + 0.046 * (j === 11)) * size;
      for (const [offset, scale, c] of [
        [0, 1.16, 0x895040],
        [0.032, 1.09, 0xe29952],
      ]) {
        const k = next();
        for (let i = 0; i < n; i++) {
          const a = (tau * i) / n,
            f = t + offset;
          point(
            trunk(f) + r * scale * cos(a),
            y + h * f + 0.018 * sin(a * 2 + j),
            z + r * scale * sin(a),
            c,
            0.8 + 0.21 * cos(a) + t * 0.2,
          );
        }
        if (j || offset) belt(prev, k, n);
        prev = k;
      }
    }
    const cx = trunk(1),
      cy = y + h;
    for (let i = 0; i < 13; i++) {
      const a = i * 2.4 + jitter(0.18),
        u = cos(a),
        v = sin(a);
      const rank = i / 12,
        l = (1.63 - 0.97 * rank) * size * range(0.86, 1.18);
      const rise = size * (0.57 + 0.56 * rank);
      const fall = size * lerp(1.42, 0.19, rank);
      const width = size * (0.285 - 0.114 * rank);
      const base = mix(0x134747, 0x34823d, rank);
      const tint = mix(0x33963e, 0xe1e940, rank * 0.8 + random() * 0.19);
      const curl = jitter(0.23);
      function vane(s, b, c, lum) {
        const t = clamp(s, 0, 1);
        const w = sin(t * PI) ** 0.73 * width * b;
        const p = curl * t * t;
        return point(
          cx + l * u * t - v * (p + w) + 0.31 * t * t * size,
          cy + rise * (1 - (1 - t) ** 3) - fall * t * t - 0.55 * abs(w),
          z + l * v * t + u * (w + p),
          c,
          lum,
        );
      }
      for (const side of [-1, 1]) {
        for (let j = 0; j < 9; j++) {
          const t = j / 9,
            f = (j + 1) / 9;
          const c = mix(base, tint, 0.15 + 0.85 * t);
          const tip = mix(base, tint, f);
          const w = side * range(0.79, 1.12);
          const k = vane(t, 0, c, 1.05);
          vane(f, 0, tip, 1.13);
          if (j !== 8) vane(f + 0.029, w, tip, 0.97);
          if (j) vane(t + 0.054, w, c, 0.72);
          if (j === 8 || j === 0) {
            if (side > 0) tri(k, k + 2, k + 1);
            else tri(k, k + 1, k + 2);
          } else if (side > 0) quad(k, k + 3, k + 2, k + 1);
          else quad(k, k + 1, k + 2, k + 3);
        }
      }
    }
    for (let i = 0; i < 6; i++) {
      const a = 2.39 * i;
      chip(
        cx + 0.14 * cos(a),
        cy - 0.21 + 0.057 * sin(2 * a),
        z + 0.143 * sin(a),
        0.12,
        0.236,
        0.115,
        pick([0xce741c, 0x993b24, 0xf0ad23]),
      );
    }
  }
  // The two hooked thickets enclose Rare Candy and Carbos. Put the tall
  // fans on the far bank and splay the side palms away from the approach.
  for (const p of [
    [13.08, 0, 18.85, 1.78, 0.32, 0.73],
    [14.87, 0, 19.22, 2.28, -0.47, 0.73],
    [11.26, 0, 21.72, 1.5, -0.21, 0.64],
    [15.55, 0, 21.68, 1.68, -0.18, 0.78],
    [64.07, 0, 37.94, 1.92, 0.16, 0.84],
    [65.97, 0, 38.25, 2.21, -0.13, 0.82],
    [62.23, 0, 40.76, 1.57, -0.31, 0.61],
    [66.4, 0, 40.86, 2.49, 0.03, 0.89],
    [67.31, 0, 40.84, 1.43, -0.18, 0.66],
    [37.1, 0, 0, 1.63, 0.23, 0.77],
    [40.96, 0, 0, 1.88, 0.36, 0.89],
    [6.96, 0, 7.73, 2.8, 0.18, 0.96],
    [7.27, 0, 6.75, 2.27, -0.07, 0.73],
    [16.83, 0, 4.43, 2.48, -0.12, 0.89],
    [48.22, 0.72, 21.58, 2.67, -0.68, 1.07],
    [49.1, 0.6, 22, 2.11, 0.14, 0.9],
    [56.53, 0.41, 20.64, 2.46, 0.23, 1.03],
    [58.09, 0.42, 65.72, 2.68, -0.22, 1.06],
    [59.68, 0.5, 65.64, 2.17, -0.09, 0.81],
  ])
    palmTree(...p);
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      if (!copse(x, z)) continue;
      at(x, z);
      chip(x, 0, z, 0.55, range(0.31, 0.59), 0.55, 0x297644, 8);
      for (let i = 0; i < 7; i++) {
        const a = 2.4 * i + x,
          r = range(0.11, 0.46);
        const u = x + cos(a) * r * 0.89,
          v = z + sin(a) * r * 0.89;
        const s = range(0.28, 0.55);
        rosette(u, 0.14, v, s, 8, 0x124749, pick([0x4ab345, 0xb4da3d, 0x7fc535, 0x45bb6f]), 0.24);
        if (i % 3 === 0)
          bloom(u, 0.16 + s * 0.56, v, range(0.073, 0.108), pick([0xff6237, 0xffbd2c, 0xff5543]));
      }
    }

  // Fluted scallops and five-armed, ridged stars, half pressed into
  // rippled sand. Their contact tint follows the same low sun as the field.
  function shell(x, z, r, star) {
    const angle = tau * random();
    const c = star ? pick([0xea6135, 0xf8854e, 0xf15945]) : pick([0xffc592, 0xffecd2, 0xffb392]);
    fleck(x - 0.014, 0.033, z, r * 1.19, r * 0.89, 0xcd8f5c);
    if (star) {
      const k = point(x, 0.036 + 0.44 * r, z, 0xffbc69);
      for (let j = 0; j < 5; j++) {
        const a = (j * tau) / 5 + angle;
        point(x + 0.4 * r * cos(a - 0.63), 0.039, z + 0.4 * r * sin(a - 0.63), c, 0.86);
        point(x + r * cos(a), 0.042, z + r * sin(a), c);
        point(x + 0.52 * r * cos(a), 0.034 + 0.28 * r, z + 0.52 * r * sin(a), c, 1.32);
      }
      for (let i = 0; i < 5; i++) {
        const a = k + 1 + 3 * i,
          b = k + 1 + 3 * ((i + 1) % 5);
        tri(k, a + 2, a);
        tri(a, a + 2, a + 1);
        tri(k, b, a + 2);
        tri(a + 2, b, a + 1);
      }
    } else {
      const k = point(x - 0.4 * r * cos(angle), 0.043, z - 0.4 * r * sin(angle), 0xe4875b);
      for (let j = 0; j < 13; j++) {
        const a = angle + 1.39 * (j / 6 - 1),
          d = j % 2 ? 1 : 0.91;
        const m = point(x + 0.34 * r * cos(a), 0.035 + r * (j % 2 ? 0.64 : 0.43), z + 0.34 * r * sin(a), c);
        point(x + r * d * cos(a), 0.041, z + r * d * sin(a), pearl);
        if (j) {
          tri(k, m, m - 2);
          quad(m - 2, m, m + 1, m - 1);
        }
      }
    }
  }

  // Ochre grit on the high-water line, sparse in the middle of a beach.
  // Leave all interaction centres clean even when the compiler has taken
  // the item objects out of map.events for the removable prop pass.
  const contacts = [...map.events, ...map.signs, { x: 14, z: 6 }, { x: 13, z: 20 }, { x: 64, z: 39 }];
  const nearEvent = (x, z) => contacts.some((p) => (x - p.x) ** 2 + (z - p.z) ** 2 < 0.43);
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      if (!land(x, z) || cliff(x, z) || copse(x, z)) continue;
      at(x, z, true);
      for (let i = 0; i < 15; i++) {
        const u = x + jitter(0.53),
          v = z + jitter(0.5),
          d = coast(u, v);
        if (d < 0.094 || (d > 1 && random() < 0.67)) continue;
        const r = range(0.017, 0.063);
        const c = pick([0xd89c67, 0xf5c174, 0xffe198, 0xffedbb, 0xe5b67e]);
        fleck(u, 0.032 + random() * 0.003, v, r * 1.16, r * 0.67, c);
        if (i % 4 === 0) {
          fleck(u + 0.09, 0.034, v + 0.036, r * 0.63, r * 0.43, pearl);
          fleck(u - 0.07, 0.034, v + 0.027, r * 0.46, r * 0.39, c, 0.86);
        }
      }
      const u = x + jitter(0.37),
        v = z + jitter(0.38);
      if (nearEvent(u, v)) continue;
      const d = coast(u, v),
        bank = max(rock(u, v), palm(u, v));
      if (d > 0.16 && d < 0.91 && random() < 0.31) shell(u, v, range(0.073, 0.159), random() < 0.43);
      if (d > 0.43 && bank < -0.65 && random() < 0.39) {
        for (let j = 0; j < 3; j++)
          stroke(
            x - 0.25 + j * 0.09,
            z + 0.09 * j,
            0.43 + jitter(0.16),
            -0.064,
            0.014,
            0.034,
            j === 1 ? 0xffeeb6 : 0xeeb977,
            0.035,
          );
      }
      if (d > 0.36 && (bank > -0.57 || grass(u, v) > -0.36 || random() < 0.091)) {
        for (let j = 0; j < 6; j++) {
          const px = u + jitter(0.33),
            pz = v + jitter(0.29),
            s = range(0.063, 0.146);
          if (coast(px, pz) < 0.18) continue;
          if (j % 3) {
            chip(px, 0.013, pz, s, s * 0.51, s * 0.74, pick([0xd29865, 0xffcc7e, 0xefbc7d, 0xc7845b]), 5);
          } else {
            const size = bank > -0.49 ? 0.195 : 0.15;
            rosette(px, 0.013, pz, size, 8, 0x53732c, 0xcbd944, 0.127);
            if (j && random() < 0.46) bloom(px, 0.016 + size * 0.46, pz, 0.069, pick([pearl, 0xff8a22]));
          }
        }
      }
    }
  // White and gold beach daisies mark the pockets of dune grass on
  // Koji's cay. The low blades stay below the boots and the cave seams.
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      if (!dune(x, z)) continue;
      at(x, z, true);
      for (let i = 0; i < 16; i++) {
        const u = x + jitter(0.58),
          v = z + jitter(0.6);
        if (nearEvent(u, v)) continue;
        const h = range(0.095, 0.19);
        rosette(u, 0.018, v, h, 6, 0x658b34, 0xd6dd53);
        if (random() < 0.15) bloom(u, h * 0.75, v, 0.061, i % 2 ? pearl : 0xffbc29);
      }
    }
  finish();
}
