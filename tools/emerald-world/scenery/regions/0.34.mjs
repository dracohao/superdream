import { aside } from "../ledgeLand.mjs";
// Route 119 • the two crossings of the rain river
export const name = "Route 119";

// Fallback rigs only. The cartridge supplies the rival, the bridge scene,
// Scott and the disguised trainers. The two invisible Kecleon have no human
// stand-in. Pickups and the three gardens belong to the live prop pass.
export const actors = {
  4: 3,
  5: 2,
  6: 2,
  7: 3,
  8: 2,
  9: 1,
  10: 3,
  11: 3,
  12: 3,
  13: 3,
  14: 8,
  15: 8,
  16: 7,
  23: 2,
  24: 2,
  25: 3,
  26: 3,
  31: 3,
  33: 3,
  34: 3,
  35: 0,
  36: 0,
  37: 2,
  38: 4,
  39: 8,
  40: 8,
  43: 2,
};

// Water, beach and banks are drawn by shoreline.mjs.
const riverbed = new Set([
  0x2c, 0x34, 0x3c, 0xb3, 0xb9, 0xbb, 0xbc, 0x11d, 0x125, 0x12c, 0x12d, 0x170, 0x171, 0x174, 0x178, 0x179,
  0x181, 0x188, 0x189, 0x18a, 0x190, 0x192, 0x193, 0x198, 0x19a, 0x206, 0x207, 0x20f, 0x210, 0x216, 0x217,
  0x218, 0x21e, 0x21f, 0x266, 0x267,
]);
export const shore = {
  kind: "river",
  beyond: (x, z) => (z < -4 ? false : undefined),
  water: (map) => (x, z) => {
    const t = map.tile(x, z);
    return (
      map.water(x, z) ||
      riverbed.has(t) ||
      (t >= 0xec && t <= 0xfd) ||
      (t >= 0x150 && t <= 0x159) ||
      (t >= 0x164 && t <= 0x16d)
    );
  },
};

export default function route119(brush, lay) {
  const { T, root, map, random, tree, sign, flower, buildings = [] } = brush;
  const { PI, cos, sin, abs, min, max, hypot, floor, round } = Math;
  const { lerp, smoothstep: smooth, clamp } = T.MathUtils;
  const tau = PI * 2,
    sides = [-1, 1];
  const rand = (a, b) => lerp(a, b, random());
  const jitter = (a) => rand(-a, a);
  const pick = (list) => list[floor(random() * list.length)];
  const ink = 0x273544,
    ocean = 0x19506a,
    jade = 0x16767a,
    pool = 0x5ecacc;
  const shadow = 0x503137,
    bark = 0x743e32,
    cedar = 0xa85230,
    oak = 0xca743a;
  const brass = 0xda8b38,
    sun = 0xffca56,
    cream = 0xffe5ac,
    ivory = 0xfff7d9;
  const vermilion = 0xe64c30,
    lichen = 0x89ae3d,
    pine = 0x19614f;
  const palette = new Map();
  function color(c) {
    if (c.isColor) return c;
    if (!palette.has(c)) palette.set(c, new T.Color(c));
    return palette.get(c);
  }
  const mix = (a, b, f) => color(a).clone().lerp(color(b), f);

  // Centre ten-tile sectors on the compiler's 2, 7, 12... grid. An
  // unshifted square rounds off-centre and inflates both culling radii.
  // Keep the dense meadow in the original five-tile cells.
  const batches = new Map();
  let g;
  const sector = (u) => floor((u + 2.5) / 10);
  const detail = (u) => floor((u + 0.5) / 5);
  function at(x, z, material = 0) {
    const cell = material === 6 ? detail : sector;
    const key = cell(x) + 64 * cell(z) + 4096 * material;
    if (!batches.has(key)) batches.set(key, new Map());
    const parts = batches.get(key);
    const id = material === 0 ? detail(x) + 64 * detail(z) : 0;
    if (!parts.has(id)) parts.set(id, { material, p: [], c: [], i: [] });
    g = parts.get(id);
  }
  const next = () => g.p.length / 3;
  function v(x, y, z, paint, light = 1) {
    const c = color(paint);
    g.c.push(c.r * light, c.g * light, c.b * light);
    return g.p.push(x, y, z) / 3 - 1;
  }
  const tri = (a, b, c) => g.i.push(a, b, c);
  const quad = (a, b, c, d) => g.i.push(a, b, c, a, c, d);
  function join(a, b, n) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      quad(a + i, b + i, b + j, a + j);
    }
  }
  function cap(a, n, top) {
    for (let j = 1; j < n - 1; j++) {
      if (top) tri(a, a + j + 1, a + j);
      else tri(a, a + j, a + j + 1);
    }
  }
  function finish() {
    const mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
    function emit({ p, c, i, material }) {
      if (!i.length) return;
      const geo = new T.BufferGeometry();
      geo.setAttribute("position", new T.Float32BufferAttribute(p, 3));
      geo.setAttribute("color", new T.Float32BufferAttribute(c, 3));
      geo.setIndex(i);
      geo.computeVertexNormals();
      const mesh = new T.Mesh(geo, mat);
      mesh.name = material === 1 ? "Rain trail" : material === 6 ? "Long grass" : "Rain river";
      mesh.userData.fieldMaterial = material;
      mesh.castShadow = material === 0;
      mesh.receiveShadow = true;
      root.add(mesh);
    }
    // Split busy scenery (notably the bridges and Institute) back into
    // local draws. The field and shadow passes both submit a whole batch
    // if even a corner of its bounds is in view.
    const sectorTriangles = 16000;
    for (const [key, parts] of batches) {
      batches.delete(key);
      const cells = [...parts.values()];
      if (cells.length === 1 || cells.reduce((n, b) => n + b.i.length, 0) > 3 * sectorTriangles) {
        for (const cell of cells) emit(cell);
        continue;
      }
      const first = cells[0];
      for (const cell of cells.slice(1)) {
        const base = first.p.length / 3;
        for (const x of cell.p) first.p.push(x);
        for (const x of cell.c) first.c.push(x);
        for (const i of cell.i) first.i.push(i + base);
      }
      emit(first);
    }
  }

  // Lathed details and eroded stone. Offset the strata along one shared
  // fault, so a seam doesn't jump when it rounds a corner.
  function turn(x, y, z, w, d, rows, n = 10, rough = 0) {
    const base = next(),
      phase = rough ? x * 7.3 + z * 2.53 : 0;
    for (const [h, r, c, light = 1] of rows) {
      const k = next();
      for (let i = 0; i < n; i++) {
        const a = (i * tau) / n + phase;
        const f = rough * (sin(3 * a + phase + h) + 0.52 * cos(5 * a - phase));
        v(
          x + w * (r * cos(a) * (1 + f) + h * rough * sin(phase)),
          y + h + min(w, d) * (0.4 * f + rough * 0.56 * sin(a)),
          z + d * r * sin(a) * (1 + f),
          c,
          light * (1 + f * 0.54),
        );
      }
      if (k !== base) join(k - n, k, n);
      else if (y + h >= 0) cap(k, n, false);
    }
    cap(next() - n, n, true);
  }
  function bead(x, y, z, w, h, d, c, n = 7) {
    turn(
      x,
      y,
      z,
      w,
      d,
      [
        [-h, 0.25, c, 0.52],
        [-0.3 * h, 1, c, 0.76],
        [0.55 * h, 0.9, c],
        [h, 0.29, c, 1.14],
      ],
      n,
    );
  }
  function chip(x, z, w, d, h, c, y = -0.012) {
    turn(
      x,
      y,
      z,
      w,
      d,
      [
        [0, 1, c, 0.55],
        [h, 0.68, c, 1.12],
      ],
      6,
      0.095,
    );
  }
  // Eight-sided cut corners, with narrow shoulder bevels. Top and bottom
  // rings have the same winding as the turned profiles.
  function block(x, y, z, w, h, d, c, radius = 0.036) {
    const r = min(radius, w * 0.29, d * 0.29),
      b = min(r * 0.57, h * 0.32);
    // Buried lower bevels and caps never meet either the lens or the sun.
    const buried = y - h / 2 + b < -0.001;
    const start = next();
    for (const [dy, inset, value] of [
      [-h / 2, b, 0.55],
      [-h / 2 + b, 0, 0.76],
      [h / 2 - b, 0, 1],
      [h / 2, b, 1.09],
    ]) {
      if (buried && dy === -h / 2) continue;
      const a = w / 2 - inset,
        l = d / 2 - inset,
        s = r - inset * 0.48;
      const first = next();
      for (const [px, pz] of [
        [a, l - s],
        [a - s, l],
        [-a + s, l],
        [-a, l - s],
        [-a, -l + s],
        [-a + s, -l],
        [a - s, -l],
        [a, -l + s],
      ])
        v(x + px, y + dy, z + pz, c, value);
      if (first > start) join(first - 8, first, 8);
      else if (!buried) cap(first, 8, false);
    }
    cap(next() - 8, 8, true);
  }
  // Sweep a round section with a transported frame along rope, pipe or vine.
  function tube(points, r, c, n = 6, taper = 1) {
    const ps = points.map((p) => new T.Vector3(...p));
    let u = new T.Vector3(1, 0, 0);
    for (let i = 0; i < ps.length; i++) {
      const t = ps[min(i + 1, ps.length - 1)]
        .clone()
        .sub(ps[max(0, i - 1)])
        .normalize();
      if (abs(u.dot(t)) > 0.98) u.set(0, 1, 0);
      const b = u.clone().cross(t).normalize();
      u = t.clone().cross(b);
      const k = next(),
        radius = r * lerp(1, taper, i / (ps.length - 1));
      for (let j = 0; j < n; j++) {
        const a = (j * tau) / n,
          normal = u.clone().multiplyScalar(cos(a)).addScaledVector(b, sin(a));
        const p = ps[i].clone().addScaledVector(normal, radius);
        v(p.x, p.y, p.z, c, 0.91 + 0.15 * normal.y);
      }
      if (i) join(k - n, k, n);
      else cap(k, n, false);
    }
    cap(next() - n, n, true);
  }
  const line = (a, b, r, c, n, taper) => tube([a, b], r, c, n, taper);
  const curve = (steps, fn) => Array.from({ length: steps + 1 }, (_, i) => fn(i / steps));

  const { width, height } = map;
  const inside = (x, z) => x >= 0 && z >= 0 && x < width && z < height;
  const tile = (x, z) => (inside(x, z) ? map.tile(x, z) : -1);
  const solid = (x, z) => inside(x, z) && map.solid(x, z);
  const jungle = (t) => t === 0xc6 || t === 0xc7 || t === 0x16 || t === 0x17;
  const grass = (t) => t === 0x15 || t === 0x208 || (t >= 0x281 && t <= 0x283);
  const garden = (t) => t === 0x14c || t === 0x293 || t === 0x294;
  const stair = (t) => t === 0xaf || t === 0xcf;
  const rail = (t) => t >= 0xec && t <= 0xfd;
  const span = (t) => (t >= 0x210 && t <= 0x21f) || t === 0x2fe || t === 0x306;
  const poolRock = (t) => (t >= 0x150 && t <= 0x159) || (t >= 0x164 && t <= 0x16d);
  const shallow = (t) => [0xc8, 0xca, 0xd1, 0xd8, 0xda, 0x124].includes(t);
  const wall = (t) =>
    (t >= 0x68 && t <= 0x92) ||
    [
      0xa9, 0xbf, 0xce, 0xd6, 0x17a, 0x17c, 0x182, 0x184, 0x1b0, 0x222, 0x223, 0x26d, 0x28b, 0x28c, 0x2bb,
      0x2c3, 0x2dc, 0x2dd, 0x2de, 0x2e4, 0x2e5, 0x2ec, 0x2ed,
    ].includes(t);
  // Metatiles with water painted under a bike rail or overpass often
  // have *land* behaviour. Paint those too, without changing collision.
  const river = (t) =>
    rail(t) ||
    poolRock(t) ||
    [
      0x2c, 0x34, 0x3c, 0xb3, 0xb9, 0xbb, 0xbc, 0x11d, 0x125, 0x12c, 0x12d, 0x170, 0x171, 0x174, 0x178, 0x179,
      0x181, 0x188, 0x189, 0x18a, 0x190, 0x192, 0x193, 0x198, 0x19a, 0x206, 0x207, 0x20f, 0x210, 0x216, 0x217,
      0x218, 0x21e, 0x21f, 0x266, 0x267,
    ].includes(t);
  const bridge = (x, z) => span(tile(x, z));
  const wet = (x, z) => river(tile(x, z));
  const stone = (t) => t === 0x71 || t === 0x69 || t === 0x6c || t === 0xbe || t === 0x191 || stair(t);
  const sand = (t) => t >= 0x118 && t <= 0x12a && !river(t) && !shallow(t);
  const open = (x, z) => inside(x, z) && !solid(x, z);
  const each = (fn) => {
    for (let z = 0; z < height; z++) for (let x = 0; x < width; x++) fn(x, z, tile(x, z));
  };

  // A single continuous wash, including the three types of long-grass
  // root, the packed stone terraces and both surfaces of the waterway.
  // Keep all playable ground on the same plane as the original foot grid.
  const fields = Array.from({ length: width * height }, (_, i) => {
    const x = i % width,
      z = floor(i / width),
      t = tile(x, z);
    // The bare landing below the stairs is sand (behavior 0x21).
    // Paint it as dry ground without planting it or scattering road grit.
    const landing = t === 0x124;
    return [
      +river(t),
      +(shallow(t) && !landing),
      +grass(t),
      +jungle(t),
      +(solid(x, z) && wall(t)),
      +stone(t),
      +(sand(t) || landing),
      +(t === 0xe8 || garden(t)),
    ];
  });
  const field = (x, z) => fields[clamp(x, 0, width - 1) + width * clamp(z, 0, height - 1)];
  function wash(x, z) {
    const n = sin(x * 1.58 + z * 2.26) * cos(z * 1.84 - x * 1.26);
    const grain = 0.55 * cos(x * 6.64 + z * 4.36) + 0.45 * sin(z * 9.7 - x * 3.13);
    const u = x + 0.09 * grain + 0.06 * n,
      w = z + 0.105 * n + 0.056 * sin(7 * x - z * 6);
    const a = floor(u),
      b = floor(w),
      f = smooth(u - a, 0, 1),
      h = smooth(w - b, 0, 1);
    const q = field(a, b),
      r = field(a + 1, b),
      s = field(a, b + 1),
      t = field(a + 1, b + 1);
    const mask = (i) => lerp(lerp(q[i], r[i], f), lerp(s[i], t[i], f), h);
    const depth = mask(0),
      rain = mask(1),
      leaf = mask(2),
      forest = mask(3),
      rock = mask(4);
    const dune = mask(6),
      shale = mask(5),
      mud = mask(7);
    const fleck = 0.5 + 0.28 * n + 0.18 * grain;
    let c = mix(0x71b84d, 0xb9d44d, fleck + 0.12 * cos(z * 0.71 + x * 0.83));
    c.lerp(color(0x326444), forest * 0.94);
    c.lerp(color(0x26724e), leaf * 0.89);
    c.lerp(mix(0x966e56, 0xe8c28a, fleck), smooth(shale, 0.11, 0.91));
    c.lerp(mix(0xd89a60, 0xffdb8b, fleck), smooth(dune, 0.23, 0.8));
    c.lerp(mix(0x77402d, 0xbb7742, fleck), smooth(mud, 0.17, 0.74));
    c.lerp(color(0x514146), rock * 0.91);
    if (z > 32.14 && z < 35 && x < 12) {
      const apron =
        smooth(z, 32, 32.72) * (1 - smooth(z, 33.36, 34.36)) * (1 - smooth(abs(x - 6), 1.52, 2.4));
      c.lerp(color(0xe3ad6e), apron);
    }
    // Narrow wear at the two exits, on the west bend and across the
    // stepping stones. It disappears entirely in the long grass.
    const worn = (cx, r) => 1 - smooth(abs(x - cx) + 0.08 * grain, r * 0.51, r);
    let tread = 0;
    if (z > 131 && z < 136) tread = worn(17 + 0.25 * sin(z * 2), 1.1) * smooth(z, 131, 134.5);
    if (z > 55 && z < 80) {
      const cx =
        z > 75
          ? lerp(8, 5.5, smooth(z, 75, 80))
          : z > 66
            ? 9.2 + 0.57 * cos(z * 1.2)
            : lerp(6.55, 8.8, smooth(z, 60, 65));
      tread = worn(cx, 1.42) * (1 - leaf) * 0.41;
    }
    if (x > 36 && z < 10) tread = smooth(x, 36, 38) * (1 - smooth(abs(z - 7.5), 0.34, 1.15));
    c.lerp(color(0xeac481), tread * 0.81);
    // The squeezed channel below a bridge is shaded even where the
    // low deck itself is in the ground pass and cannot cast a shadow.
    const spanShade = min(
      hypot(max(0, abs(x - 18) - 4.14), max(0, abs(z - 33.5) - 0.98)),
      hypot(max(0, abs(x - 20) - 13.26), max(0, abs(z - 84.5) - 0.98)),
    );
    c.multiplyScalar(0.48 + 0.52 * smooth(spanShade, 0, 0.43));
    const contact = min(
      1,
      hypot(max(0, abs(x - 6.2) - 4.72), max(0, abs(z - 29) - 3.23)),
      hypot(max(0, abs(x - 33.5) - 1.8), max(0, abs(z - 107.57) - 1.63)),
    );
    c.multiplyScalar((0.94 + 0.1 * n + 0.075 * grain) * (0.54 + 0.46 * smooth(contact, 0, 0.92)));
    if (rain > 0.03) {
      c.lerp(color(0x89794e), smooth(rain, 0.06, 0.41));
      c.lerp(mix(0x438e92, 0x96d9c3, fleck), smooth(rain, 0.32, 0.56));
    }
    if (depth > 0.01) {
      const band = sin(x * 1.71 + z * 3.3 + 0.81 * sin(x * 2.17) + n);
      const ripple = sin(z * 13.5 + x * 1.66 + 2 * sin(2 * x + z * 2.1));
      const deep = mix(0x18507c, 0x24869e, 0.52 + 0.19 * n + 0.22 * band + 0.09 * ripple);
      const shoal = mix(0x2ca5a1, 0x77ded0, 0.54 + 0.32 * n + 0.12 * grain);
      deep.lerp(
        shoal,
        0.13 + 0.26 * (0.5 + 0.5 * sin(z * 0.54 + x * 1.23)) + 0.39 * (1 - smooth(depth, 0.57, 0.99)),
      );
      deep.multiplyScalar(0.46 + 0.54 * smooth(spanShade, 0, 0.91));
      c.lerp(color(0x887449), smooth(depth, 0.02, 0.26) * (1 - rock));
      c.lerp(color(0xedce89), smooth(depth, 0.2, 0.42) * 0.78 * (1 - rock));
      c.lerp(deep, smooth(depth, 0.37, 0.59));
    }
    return c;
  }

  // Share the lattice within each sector. Keep every fifth-tile sample
  // on the river, the shallows and their banks, including under the decks.
  // Under dense, dry cover use a fan, matching each neighbouring edge.
  function ground() {
    function covered(x, z) {
      const t = tile(x, z);
      if (!grass(t) && !jungle(t) && !(solid(x, z) && wall(t))) return false;
      for (let j = z - 1; j <= z + 1; j++)
        for (let i = x - 1; i <= x + 1; i++) {
          if (wet(i, j) || shallow(tile(i, j))) return false;
        }
      return true;
    }
    const sparse = fields.map((_, i) => covered(i % width, floor(i / width)));
    const thin = (x, z) => inside(x, z) && sparse[z * width + x];
    // Tenths represent both the half- and fifth-tile spacing exactly.
    // Keep the two apron washes separate from the playable surface.
    const stride = 10 * (width + 20) + 1,
      layer = stride * (10 * (height + 20) + 1);
    const grids = new Map();
    for (let z = -10; z < height + 10; z++)
      for (let x = -10; x < width + 10; x++) {
        at(x, z, 1);
        const apron = !inside(x, z),
          green = apron && x >= 0 && z >= 0;
        if (!grids.has(g)) grids.set(g, new Map());
        const grid = grids.get(g);
        function sample(i, j) {
          const a = 10 * x + i,
            b = 10 * z + j;
          const key = a + stride * b + layer * (green ? 2 : +apron);
          if (!grid.has(key)) {
            const u = a / 10 - 0.5,
              w = b / 10 - 0.5;
            const c = green ? mix(0x34634c, 0x719b46, 0.5 + 0.38 * cos(u * 2 + w)) : wash(u, w);
            grid.set(key, v(u, apron ? -0.074 : 0, w, c));
          }
          return grid.get(key);
        }
        if (apron) {
          quad(sample(0, 0), sample(0, 10), sample(10, 10), sample(10, 0));
        } else if (thin(x, z)) {
          const center = sample(5, 5);
          for (const [dx, dz] of [
            [-1, 0],
            [0, 1],
            [1, 0],
            [0, -1],
          ]) {
            const step = thin(x + dx, z + dz) ? 5 : 2;
            const edge = (t) => sample(5 + dx * 5 + dz * t, 5 + dz * 5 - dx * t);
            for (let t = -5; t < 5; t += step) tri(center, edge(t), edge(t + step));
          }
        } else {
          for (let j = 0; j < 10; j += 2)
            for (let i = 0; i < 10; i += 2)
              quad(sample(i, j), sample(i, j + 2), sample(i + 2, j + 2), sample(i + 2, j));
        }
      }
  }

  // Curled leaves with a lit midrib. Fronds grow up from dark, folded
  // sheaths and bend back toward the ground at the last pair of pinnae.
  function blade(x, y, z, a, len, h, w, tip, base = pine) {
    const dx = cos(a),
      dz = sin(a),
      first = next();
    const mid = mix(base, tip, 0.58);
    v(x, y, z, base, 0.67);
    for (const [u, up, r] of [
      [0.32, 0.79, 0.94],
      [0.69, 1, 0.7],
    ]) {
      for (const s of [-1, 0, 1]) {
        const f = w * r * s;
        v(
          x + dx * len * u - dz * f,
          y + up * h + (s ? 0 : w * 0.41),
          z + dz * len * u + dx * f,
          u < 0.5 ? mid : tip,
          s === 1 ? 0.78 : s ? 1 : 1.14,
        );
      }
    }
    v(x + dx * len, y + h * 0.71, z + dz * len, tip, 1.16);
    for (let i = 0; i < 2; i++) {
      const k = first + i + 1;
      tri(first, k + 1, k);
      quad(k, k + 1, k + 4, k + 3);
      tri(k + 3, k + 4, first + 7);
    }
  }
  function tuft(x, y, z, size, n = 8) {
    const phase = rand(0, tau);
    for (let j = 0; j < n; j++) {
      const scale = size * rand(0.72, 1.12);
      blade(
        x,
        y,
        z,
        phase + j * 2.4,
        scale * (0.92 - (j / n) * 0.54),
        scale * (0.41 + (0.51 * j) / n),
        scale * 0.147,
        pick([0x68ac36, 0x319850, 0x93c43a, 0x48b36e, 0x99cd52]),
      );
    }
  }
  function fern(x, y, z, size) {
    const phase = rand(0, tau);
    for (let j = 0; j < 6; j++) {
      const a = phase + j * 2.4,
        dx = cos(a),
        dz = sin(a),
        l = size * rand(0.67, 1.08);
      const h = size * rand(0.41, 0.82);
      const p = (t) => [x + dx * l * t, y + h * (2.83 * t - 2.21 * t * t), z + dz * l * t];
      const tint = pick([0x84c94c, 0x6dbe3e, 0xc2d850, 0x60b65b]);
      // A continuous central strip. Each pair of pinnae borrows its two
      // inside edges from the strip, leaving only shoulders and tips to add.
      const start = next();
      for (let i = 0; i <= 7; i++) {
        const t = i / 7,
          [u, b, w] = p(t),
          col = mix(pine, tint, t),
          k = next();
        for (const s of sides) v(u - dz * s * 0.014, b, w + dx * s * 0.014, col);
        if (k > start) quad(k - 2, k - 1, k + 1, k);
      }
      for (let i = 1; i < 7; i++) {
        const t = i / 7,
          [u, b, w] = p(t),
          col = mix(pine, tint, t);
        for (const s of sides) {
          const d = s * l * (0.19 - 0.11 * t) * rand(0.84, 1.1),
            m = next();
          const k = start + 2 * i + (s > 0 ? 1 : 0);
          v(u + dx * l * 0.042 - dz * d * 0.67, b + 0.04, w + dz * l * 0.042 + dx * d * 0.67, col);
          v(u + dx * l * 0.18 - dz * d, b + 0.033 - 0.072 * t, w + dz * l * 0.18 + dx * d, tint, 1.14);
          if (s > 0) quad(k, m, m + 1, k + 2);
          else quad(k, k + 2, m + 1, m);
        }
      }
    }
  }
  function torch(x, y, z, size) {
    tuft(x, y, z, size * 0.73, 6);
    line([x, y, z], [x + 0.1 * size, y + size, z], 0.021 * size, pine, 5, 0.45);
    for (let i = 0; i < 5; i++) {
      const s = i % 2 ? -1 : 1,
        h = y + size * (0.57 + 0.08 * i);
      blade(
        x + 0.075 * size,
        h,
        z,
        s * 1.48 + 1.4,
        (0.19 - i * 0.018) * size,
        0.174 * size,
        0.061 * size,
        i === 4 ? sun : i >= 2 ? 0xff9835 : 0xff5230,
        0xb42635,
      );
    }
  }

  // Wide, curved encounter blades. The bottom row (0x208) is a fringe,
  // including the shorter grass directly below a secret-base shrub.
  function meadow(x, z, t) {
    const long = grass(t);
    if (solid(x, z) || wet(x, z) || shallow(t) || stone(t) || span(t) || t === 0xe8) return;
    if (t >= 0x2ca && t <= 0x2d6) return;
    const road = sand(t);
    const patch = 0.5 + 0.5 * sin(1.7 * x + 0.67 * z) * cos(z * 2.4 - x * 0.7);
    const tufts = long ? 21 + floor(7 * patch) : road ? 4 : 12 + floor(patch * 12);
    at(x, z, 6);
    for (let i = 0; i < tufts; i++) {
      const u = x + jitter(0.49),
        w = z + jitter(0.49);
      if (road && (t === 0x121 || random() < 0.66)) continue;
      const sweep = sin(u * 0.96 + w * 1.56 + 1.43 * cos(u * 0.98 - 0.34 * w));
      const h = long
        ? rand(0.44, 0.78) * (t === 0x15 ? 1 : 0.73) * (0.93 + 0.13 * sweep)
        : rand(0.075, 0.225);
      const tint = long
        ? mix(0x319648, 0xd9e646, 0.28 + 0.28 * patch + 0.21 * random() + 0.2 * sweep)
        : mix(0x67a435, 0xc0d65b, random());
      const dark = long ? 0x155843 : 0x477037;
      const mid = mix(dark, tint, 0.46);
      // Blades in a tuft emerge from the same dark sheath. Share close
      // root pairs (in either winding) but keep each curl and tip unique.
      const roots = [];
      function rootPair(dx, dz) {
        for (const { a, b, k } of roots) {
          const s = a * dx + b * dz < 0 ? -1 : 1;
          if (hypot(a - s * dx, b - s * dz) < (long ? 0.033 : 0.018)) return s > 0 ? [k, k + 1] : [k + 1, k];
        }
        const k = v(u - dx, 0.002, w - dz, dark);
        v(u + dx, 0.002, w + dz, dark);
        roots.push({ a: dx, b: dz, k });
        return [k, k + 1];
      }
      for (let j = 0; j < (long ? 4 : 3); j++) {
        const a = j * 2.4 + rand(0, 2),
          dx = cos(a),
          dz = sin(a);
        const rise = h * rand(0.76, 1.12),
          width = long ? rand(0.036, 0.069) : 0.032;
        const curl = rise * rand(0.19, 0.47),
          tilt = long ? 0.092 * sin(w * 0.97 + u * 1.3) : 0;
        let [left, right] = rootPair(-dz * width, dx * width);
        if (long) {
          const k = next();
          for (const s of sides)
            v(
              u + dx * curl * 0.22 - s * dz * width * 0.76 + tilt * 0.29,
              rise * 0.63,
              w + dz * curl * 0.22 + s * dx * width * 0.76,
              mid,
              s === 1 ? 0.86 : 1.13,
            );
          quad(left, right, k + 1, k);
          left = k;
          right = k + 1;
        }
        const end = v(u + dx * curl + tilt, rise, w + dz * curl, tint, rand(0.88, 1.26));
        tri(left, right, end);
      }
      if (long && i === 1 && random() < 0.46) {
        const k = next();
        v(u - 0.018, 0, w, dark);
        v(u + 0.018, 0, w, dark);
        v(u + 0.067, h + 0.14, w, cream);
        tri(k, k + 2, k + 1);
        for (let j = 0; j < 3; j++) {
          const b = h + 0.076 * j,
            s = j % 2 ? -1 : 1;
          const q = v(u + 0.047, b, w, lichen);
          v(u + 0.065 + s * 0.067, b + 0.091, w + 0.023, sun);
          v(u + 0.056, b + 0.083, w + 0.042, cream);
          tri(q, q + 1, q + 2);
        }
      }
    }
    if (!long && !road && random() < 0.16) {
      const c = pick([0xffc441, 0xff9e5c, ivory, 0xffed99]);
      for (let i = 0; i < 6; i++) flower(x + jitter(0.43), z + jitter(0.42), i % 3 ? c : ivory);
    }
  }

  // A split, tapered reflection. Broken arcs around exposed rock and
  // clearings in the rain give the river a direction even at rest.
  function glint(x, z, w, d, a, c, y = 0.012) {
    const dx = cos(a),
      dz = sin(a),
      k = next();
    v(x - w * dx, y, z - w * dz, c, 0.71);
    v(x - d * dz, y, z + d * dx, c);
    v(x + w * dx, y, z + w * dz, c, 1.07);
    v(x + d * dz, y, z - d * dx, c, 0.81);
    quad(k, k + 1, k + 2, k + 3);
  }
  function crag(x, z) {
    at(x, z);
    lay.stack({ x, z, h: rand(0.7, 1.1), r: rand(0.62, 0.8), warm: 0.05, cap: random() < 0.5 ? 0.9 : 0 });
    tuft(x - 0.09, 0.67, z - 0.18, 0.31, 6);
  }

  // Northern chute is climbable, so the middle remains a surface at y=0.
  // The inaccessible cataract above the long bridge has a full hanging lip.
  function falls(x, z, high) {
    at(x, z);
    const length = high ? 4.1 : 4,
      top = high ? 2.38 : 0.026;
    // The long drop breaks into three tongues where the basalt shelves
    // project through the lip. Keep the climbable chute on its old plane.
    const fold = (u, t) => 0.53 * cos(6 * u + 0.6 * t) + 0.29 * sin(11 * u - t) + 0.18 * cos(17 * u + 2 * t);
    const level = (t, u) => {
      const h = top + (high ? 0 : 0.59 * smooth(abs(u), 1.13, 1.55));
      const ripple = high ? fold(u, t) : 0;
      return (
        (h + 0.09 * ripple) * (1 - smooth(t, 0.18 + 0.085 * ripple, 0.87 + 0.033 * ripple)) +
        0.024 * sin(16 * t + u * 6) ** 2 +
        0.012
      );
    };
    const point = (u, t, lift = 0) => [
      x + u * (1 + 0.06 * t) + 0.032 * sin(t * 13 + u * 9),
      level(t, u) + lift,
      z + length * t + (high ? 0.13 * sin(5 * u) * (1 - smooth(t, 0, 0.34)) : 0),
    ];
    // Paint the streaks into the folded sheet itself. Keep the same
    // sequence of brush strokes for both falls and the downstream props.
    const strokes = Array.from({ length: 57 }, () => ({
      u: jitter(1.47),
      t0: rand(0.025, 0.77),
      dt: rand(0.086, 0.32),
      c: pick([ivory, 0xc7fffa, 0x6bcfef, 0x91f3fe]),
    }));
    const cols = high ? 72 : 24,
      rows = high ? 32 : 21;
    for (let j = 0; j <= rows; j++) {
      const t = j / rows;
      for (let i = 0; i <= cols; i++) {
        const u = (i - cols / 2) * 0.131 * (24 / cols);
        const c = mix(0x2079b8, 0x7fe1e5, 0.55 + 0.2 * cos(8 * u + 2 * t) + 0.24 * sin(21 * u + t * 3));
        c.lerp(color(0xe6fff5), 0.83 * (1 - smooth(abs(t - 0.87), 0, 0.15)) + 0.16 * cos(t * 38) ** 6);
        if (high) {
          const ridge = fold(u, t);
          c.lerp(color(0x105485), 0.57 * max(0, -ridge));
          c.lerp(color(0x42ddd2), 0.46 * (1 - smooth(t, 0, 0.39)));
          c.lerp(color(0xe2fff4), 0.83 * (1 - smooth(abs(t - 0.16 - 0.07 * ridge), 0, 0.085)));
          for (const stroke of strokes) {
            const f = (t - stroke.t0) / stroke.dt;
            if (f <= 0 || f >= 1) continue;
            const d = abs(u - stroke.u - 0.028 * sin(6 * t + stroke.u));
            c.lerp(color(stroke.c), sin(PI * f) * (1 - smooth(d, 0, 0.079)));
          }
        }
        const k = v(...point(u, t), c);
        if (i && j) quad(k - cols - 2, k - 1, k, k - cols - 1);
      }
    }
    if (high) {
      // A broken sill of wet shale with broad leaves at the two ends.
      for (const [dx, dz, h, r] of [
        [-1.52, 0.04, 2.68, 0.44],
        [-1.21, 0.31, 2.5, 0.27],
        [-0.49, -0.11, 2.49, 0.32],
        [0.87, -0.04, 2.54, 0.25],
        [1.48, 0.19, 2.81, 0.47],
      ]) {
        turn(
          x + dx,
          0,
          z + dz,
          r,
          r * 0.91,
          [
            [0, 1, ink],
            [h - 0.42, 1, 0x265266],
            [h - 0.15, 0.91, 0x457571],
            [h - 0.09, 0.89, 0x94beb2],
            [h, 0.67, 0x5a907b],
          ],
          8,
          0.053,
        );
        if (abs(dx) < 1.4) continue;
        for (let i = 0; i < 9; i++) {
          const t = i / 9;
          blade(
            x + dx,
            h - 0.16,
            z + dz,
            i * 2.4 + dx,
            0.73 - 0.44 * t,
            0.27 + 0.48 * t,
            0.128,
            mix(0x1e9475, 0xc5dc56, t),
          );
        }
      }
      block(x, 1.13, z + 0.31, 3.05, 2.29, 0.76, 0x344c64, 0.14);
      for (let i = -3; i <= 3; i++) {
        const u = x + i * 0.49;
        turn(
          u,
          -0.03,
          z - 0.48,
          0.68,
          0.94,
          [
            [0, 1, ink],
            [1.04, 1, 0x50646a],
            [2.2, 0.79, 0x657e77],
            [2.34, 0.69, 0x359dad],
          ],
          7,
          0.075,
        );
      }
    }
    if (!high)
      for (const { u, t0, dt, c } of strokes) {
        for (let i = 0; i <= 7; i++) {
          const t = t0 + (dt * i) / 7,
            r = 0.006 + 0.026 * sin((PI * i) / 7),
            k = next();
          for (const s of sides) v(...point(u + r * s, t, 0.035), c);
          if (i) quad(k - 2, k, k + 1, k - 1);
        }
      }
    for (let i = 0; i < 78; i++) {
      const u = x + jitter(1.55),
        w = z + length * rand(0.83, 1.04),
        r = rand(0.05, 0.195);
      const h = high || abs(u - x) > 1.12 ? r * 0.82 : 0.034;
      bead(u, 0.041, w, r, h, r * 0.8, pick([0x99deee, 0xc6faff, 0xf7fff5]), 5);
      if (i % 3 === 0) {
        const lift = rand(0.21, 0.58);
        if (high) bead(u, 0.04 + h * 0.54, w, r * 0.59, lift * 0.37, r * 0.51, 0xe6fff9, 5);
        else bead(u, lift, w, 0.034, 0.049, 0.034, ivory, 5);
      }
    }
  }

  // The Acro course has interrupted rails running north/south (0xed)
  // as well as side hops (0xf3). Never span the gap with a footpath.
  function bike(x, z, t) {
    if (!rail(t) || solid(x, z)) return;
    at(x, z);
    const vertical = [0xec, 0xf3, 0xf4, 0xf7].includes(t);
    const length = t === 0xed || t === 0xf3 ? 0.61 : 1.008;
    const w = vertical ? 0.16 : length,
      d = vertical ? length : 0.16;
    block(x, 0.021, z, w, 0.067, d, ink, 0.025);
    block(x, 0.061, z, w * 0.993, 0.04, d * 0.94, 0xb6e1de, 0.02);
    block(x, 0.084, z, w * (vertical ? 0.49 : 0.91), 0.013, d * (vertical ? 0.91 : 0.49), ivory, 0.006);
    for (const s of sides) {
      const u = x + (vertical ? 0 : s * w * 0.39),
        b = z + (vertical ? s * d * 0.39 : 0);
      block(u, 0.044, b, vertical ? 0.23 : 0.068, 0.104, vertical ? 0.068 : 0.23, brass, 0.014);
    }
    if ([0xf0, 0xf2, 0xfb, 0xfd, 0xf7, 0xec].includes(t)) {
      turn(
        x,
        -0.032,
        z,
        0.193,
        0.193,
        [
          [0, 1, ink],
          [0.12, 0.9, jade],
          [0.142, 0.72, cream],
        ],
        8,
      );
    }
  }

  // Two tread lanes on each span. Posts sit outside both lanes. The arcs
  // drop towards the middle, low enough to see a surfer through the ropes.
  function crossing(left, right, z, bays) {
    const length = right - left + 1;
    const boards = length * 4,
      a = left - 0.5,
      b = right + 0.5;
    // Keep the posts off the three land passages below the south bridge.
    const posts =
      z === 84.5
        ? [a + 0.06, 10.25, 14.54, 18.45, 22.16, 25.13, 29.26, b - 0.06]
        : curve(bays, (t) => lerp(a + 0.06, b - 0.06, t));
    for (let j = 0; j < boards; j++) {
      const x = a + 0.125 + 0.25 * j,
        d = rand(1.99, 2.09);
      at(x, z, 1);
      const c = pick([0xb66438, 0xcb7941, 0xc67945, 0xda8649, 0xb86639]);
      const h = rand(0.025, 0.046);
      block(x, h - 0.047, z, 0.244, 0.094, d, c, 0.024);
      for (const s of sides) {
        glint(
          x + jitter(0.067),
          z + s * 0.36,
          rand(0.19, 0.48),
          0.012,
          PI / 2 + jitter(0.036),
          pick([0x99522f, 0xea9f5a, 0xf2ae68]),
          h + 0.005,
        );
        chip(x, z + s * 0.772, 0.027, 0.027, 0.022, 0x55404a, h - 0.003);
      }
      if (j % 4 === 0) glint(x + 0.024, z + jitter(0.2), 0.07, 0.032, PI / 2, bark, h + 0.007);
      for (const dx of [-0.065, 0.061]) {
        const offset = sin(j * 6.7 + dx * 13);
        glint(x + dx, z + 0.26 * offset, 0.473, 0.007, PI / 2 + 0.032 * offset, 0xf2a856, h + 0.006);
      }
    }
    for (const s of sides) {
      const w = z + s * 0.989;
      for (let i = 0; i < bays; i++) {
        const x0 = posts[i],
          x1 = posts[i + 1];
        const center = (x0 + x1) * 0.5;
        at(center, w);
        block(center, 0.062, w, x1 - x0, 0.12, 0.109, bark, 0.028);
        const high = i === 0 || i === bays - 1;
        const postHeight = (j) => (j === 0 || j === bays ? 1.46 : s < 0 ? 1.04 : 0.82);
        const rope = (t, k) => [
          lerp(x0, x1, t),
          lerp(postHeight(i), postHeight(i + 1), t) * k - (high ? 0.35 : 0.21) * sin(PI * t) * k,
          w + s * 0.075 * sin(PI * t),
        ];
        for (const k of [0.42, 0.88]) {
          tube(
            curve(12, (t) => rope(t, k)),
            k > 0.5 ? 0.042 : 0.024,
            k > 0.5 ? 0xe3a756 : 0x9a582d,
            7,
          );
        }
        // A lighter strand wound into the top cable and short lashings.
        tube(
          curve(80, (t) => {
            const [x, y, z] = rope(t, 0.88);
            return [x, y + 0.039 * cos(t * tau * 17), z + 0.039 * sin(t * tau * 17)];
          }),
          0.012,
          cream,
          4,
        );
        for (let j = 1; j < 6; j++) {
          const t = j / 6,
            p = rope(t, 0.88);
          line(rope(t, 0.42), p, 0.016, 0x98552f, 5);
          if (j % 2) bead(...p, 0.043, 0.058, 0.065, cream, 5);
          if (j === 3) {
            const x = p[0];
            line([x, 0.077, w], p, 0.039, shadow);
            line([x - 0.072, 0.14, w], [x + 0.072, 0.14, w], 0.049, brass);
          }
        }
        for (const j of i === bays - 1 ? [i, i + 1] : [i]) {
          const x = j === i ? x0 : x1,
            h = postHeight(j),
            end = j === 0 || j === bays;
          const r = end ? 0.14 : 0.094;
          at(x, w);
          turn(
            x,
            -0.035,
            w,
            r,
            r,
            [
              [0, 1.24, ink],
              [0.21, 1.12, shadow],
              [0.26, 1.03, cedar],
              [h - 0.059, 0.86, oak],
              [h, 0.84, cream],
            ],
            9,
            0.036,
          );
          for (const y of [0.21, h * 0.42, h * 0.87, h * 0.92]) {
            line([x, y - 0.033, w], [x, y + 0.033, w], r * 1.17, y === 0.21 ? jade : 0xf7c175, 9);
          }
          if (!end) continue;
          const dx = j ? 0.406 : -0.406;
          // A mortised foot, diagonal brace and iron tie at each landing.
          block(x, 0.088, w, 0.351, 0.193, 0.343, ink, 0.052);
          line([x, h * 0.49, w], [x + dx, 0.048, w], 0.062, cedar, 7);
          line([x + dx, 0.011, w], [x + dx, 0.131, w], 0.126, bronze, 8);
          line([x + dx, 0.124, w], [x + dx, 0.166, w], 0.099, brass, 8);
          for (let l = 0; l < 3; l++)
            line(
              [x, h * 0.63 + l * 0.051, w],
              [x, h * 0.67 + l * 0.051, w],
              0.153,
              l === 1 ? 0xf2b556 : jade,
              9,
            );
          line([x, h - 0.04, w], [x, h + 0.03, w], 0.18, ink, 8);
          turn(
            x,
            h,
            w,
            0.154,
            0.154,
            [
              [0, 0.84, brass],
              [0.157, 1, cream],
              [0.29, 0.85, sun],
              [0.304, 1.38, jade],
              [0.37, 1.3, ocean],
              [0.48, 0.28, jade],
            ],
            8,
          );
          bead(x, h + 0.49, w, 0.047, 0.06, 0.047, brass);
          for (const dx of sides)
            for (const dz of sides)
              line(
                [x + dx * 0.085, h, w + dz * 0.085],
                [x + dx * 0.095, h + 0.32, w + dz * 0.095],
                0.014,
                ink,
                4,
              );
          for (let k = 0; k < 3; k++)
            blade(
              x,
              h * 0.78,
              w + s * 0.04,
              (j ? 0 : PI) + (k - 1) * 0.6,
              0.22,
              0.13,
              0.065,
              k ? jade : vermilion,
              brass,
            );
        }
      }
    }
    for (const x of [a - 0.11, b + 0.11]) {
      at(x, z, 1);
      for (let j = 0; j < 6; j++) block(x, 0.011, z + (j - 2.5) * 0.316, 0.207, 0.059, 0.31, 0xd9ad79, 0.032);
    }
  }

  // Old lava beds shear into ledges. Hydrated stone is cooler near the
  // river. Ferns root in the cracks and strands of pennywort follow them.
  function creeper(x, y, z, length) {
    const curl = jitter(0.19);
    const shoot = (u) => [x + curl * u + 0.053 * sin(8 * u), y - length * u, z + 0.046 * sin(u * PI)];
    tube(curve(6, shoot), 0.015, pine, 4, 0.48);
    for (let j = 0; j < 7; j++) {
      const [a, b, c] = shoot((j + 1) / 8),
        s = j % 2 ? -1 : 1;
      const l = rand(0.056, 0.119),
        k = next();
      v(a, b, c, pine);
      v(a + s * l * 0.89, b + 0.019, c + 0.026, 0x71b444);
      v(a + s * l * 1.28, b - l * 0.89, c + 0.041, 0xa5c743);
      v(a + s * l * 0.17, b - l * 0.69, c + 0.051, 0x429447);
      if (s > 0) quad(k, k + 3, k + 2, k + 1);
      else quad(k, k + 1, k + 2, k + 3);
    }
  }

  function terrace(x, z, t) {
    at(x, z);
    const water = wet(x + 1, z) || wet(x - 1, z) || wet(x, z + 1) || wet(x, z - 1);
    const front = open(x, z - 1) || bridge(x, z - 1);
    const low = t === 0x87 || t === 0xd6;
    const cliff = t === 0x75 || t === 0x73 || t === 0xa9 || t === 0x17a || t === 0x17c;
    const plot = garden(tile(x, z - 1));
    const h =
      (low ? 0.33 : plot ? 0.446 : front ? 0.61 : cliff ? 1.71 : 1.16) *
      (0.95 + 0.18 * cos(x * 1.56 + z * 0.72) + jitter(0.16));
    const face = water ? 0x566579 : 0x915c4c;
    const light = water ? 0xadb8a0 : 0xc99367;
    const moss = !low && random() < (water ? 0.78 : 0.49);
    const u = x + jitter(0.043),
      w = z + jitter(0.045);
    const seam = rand(0.34, 0.58),
      r = rand(0.73, 0.91);
    const rows = [
      [0, 1.02, 0x423844],
      [h * (seam - 0.064), 0.98, face],
      [h * seam, 0.89, 0x57424a],
      [h * (seam + 0.031), 1, face, 0.72],
      [h * (seam + 0.101), 1, light],
      [h * 0.86, r + 0.045, face],
      [h * 0.911, r, light],
    ];
    if (moss) {
      rows.push(
        [h * 0.934, r + 0.034, 0x446743],
        [h * 0.98, r + 0.017, 0x7c9e30],
        [h * 1.036, r - 0.129, 0x9cba39],
      );
    } else rows.push([h, r - 0.098, light, 1.14]);
    const stretch = wall(tile(x - 1, z)) && wall(tile(x + 1, z)) ? 1.18 : 1;
    turn(u, -0.074, w, 0.634 * stretch, 0.66, rows, 8, 0.083);
    if (moss) {
      if (random() < 0.81) tuft(u, h - 0.084, w, rand(0.27, 0.59) * (plot ? 0.48 : 1), 7);
      if (h > 0.74 && random() < 0.39) {
        creeper(u - 0.1, h - 0.108, w + 0.54, h * 0.61);
        creeper(u + 0.16, h - 0.118, w + 0.56, h * 0.36);
      }
    }
    if (open(x, z + 1) || water) {
      for (let i = 0; i < 3; i++) {
        const d = jitter(0.43),
          r = rand(0.14, 0.32);
        turn(
          x + d,
          -0.048,
          z + 0.47,
          r,
          r * 0.74,
          [
            [0, 1, ink],
            [r * 0.68, 0.88, face],
            [r, 0.6, light],
          ],
          6,
          0.12,
        );
      }
      if (random() < 0.46 && !low) fern(x - 0.22, 0.04, z + 0.414, 0.48);
      if (h > 0.76 && random() < 0.4) {
        const a = x + jitter(0.227);
        turn(
          a,
          h * seam - 0.109,
          w + 0.445,
          0.33,
          0.209,
          [
            [0, 0.86, face],
            [0.068, 1, light],
            [0.146, 0.79, light],
          ],
          6,
          0.119,
        );
        tuft(a, h * seam, w + 0.47, 0.34, 6);
      }
    }
    if (low) {
      // Southern hop edge: a chipped horizontal sandstone lip.
      block(x, 0.208, z - 0.21, 1.02, 0.12, 0.44, 0xd8ac71, 0.06);
      glint(x, z - 0.15, 0.31, 0.027, 0.04, cream, 0.276);
    }
    if (t === 0x1b0) {
      for (let j = 0; j < 3; j++) {
        const a = x + (j - 1) * 0.19;
        line([a, 0.14, z + 0.557], [a + 0.097, 0.33 + 0.086 * (j % 2), z + 0.54], 0.061, 0x34384d);
      }
    }
  }

  function steps(x, z) {
    const count = tile(x + 1, z) === 0xcf ? 2 : 1;
    at(x, z, 1);
    for (let i = 0; i < 5; i++) {
      const w = z + 0.411 - i * 0.2,
        h = 0.036 + sin(((i + 1) * PI) / 6) * 0.062;
      for (let j = 0; j < count; j++) {
        block(x + j, h - 0.06, w, 0.998, 0.12, 0.195, i % 2 ? 0xc3ac8d : 0xd6c2a2, 0.024);
        block(x + j, h - 0.004, w + 0.065, 0.949, 0.022, 0.037, cream, 0.008);
      }
    }
    for (const u of [x - 0.457, x + count - 0.543]) {
      at(u, z);
      for (let i = 0; i < 3; i++) {
        block(u, 0.093, z + (i - 1) * 0.34, 0.15, 0.21, 0.327, 0x866352, 0.042);
        block(u, 0.211, z + (i - 1) * 0.34, 0.167, 0.064, 0.332, 0xc99a62);
      }
    }
  }

  function soil(x, z, t) {
    at(x, z, 1);
    if (stone(t) || sand(t) || t === 0xe8) {
      for (let i = 0; i < 14; i++) {
        const u = x + jitter(0.46),
          w = z + jitter(0.43),
          r = rand(0.018, 0.117);
        if (i < 3 && !stair(t)) chip(u, w, r * 1.4, r * 0.72, 0.032, pick([0x986649, 0xd89659, 0xfce0a2]));
        else glint(u, w, r, r * 0.47, jitter(0.46), pick([0xd3a46e, 0xf1c486, 0xeda961]), rand(0.006, 0.013));
      }
    }
    if (t === 0xe8) {
      for (const d of [-0.27, 0, 0.27]) {
        tube(
          curve(8, (u) => [x + d + 0.056 * sin((u + z) * tau), 0.004, z + u - 0.5]),
          0.031,
          0x643f32,
          5,
        );
      }
      for (let j = 0; j < 4; j++) {
        const w = z - 0.36 + j * 0.244;
        for (const s of sides) glint(x + s * 0.17, w, 0.176, 0.029, s * 0.35, 0xd89b62, 0.041);
      }
    }
    if (garden(t)) {
      // Bare tilled loam under the live, harvestable plants.
      for (const s of sides) {
        tube(
          curve(7, (u) => [x - 0.5 + u, 0.009, z + s * 0.289 + 0.023 * sin(u * 12)]),
          0.05,
          0x8c502f,
        );
        for (let i = 0; i < 6; i++)
          chip(x + jitter(0.48), z + s * rand(0.32, 0.44), 0.064, 0.044, 0.045, 0x9a6034);
      }
    }
  }

  // Keep the short, scalloped walls of leaves distinctly different from
  // the other trees. A tiny break in the layers marks the interactable face.
  function thicket(x, z, t) {
    at(x, z);
    const notch = t === 0x271;
    for (let i = 0; i < 5; i++) {
      const u = x + jitter(0.29),
        w = z + jitter(0.24),
        r = rand(0.39, 0.57);
      turn(
        u,
        -0.04,
        w,
        r,
        r * 0.87,
        [
          [0, 0.8, 0x214b45],
          [0.44, 1, 0x217347],
          [0.78, 0.87, 0x4b963d],
          [rand(0.88, 1.06), 0.53, 0x9bbc37],
        ],
        7,
        0.092,
      );
      tuft(u, 0.79, w, r * 0.91, 6);
    }
    if (notch) {
      bead(x, 0.395, z + 0.517, 0.245, 0.36, 0.13, 0x17473b);
      for (const s of sides) tuft(x + 0.23 * s, 0.18, z + 0.558, 0.326);
      for (let j = 0; j < 3; j++) blade(x, 0.67, z + 0.516, PI * 0.5 + j - 1, 0.22, 0.216, 0.089, 0x98c036);
    }
  }
  function woods() {
    // Thin irregular stands from the interior out. The brush instantiates
    // the local Bough and Crown and cuts them back near the moving camera.
    const trees = [];
    function plant(x, z, size) {
      if (trees.some(([u, w, r]) => hypot(u - x, w - z) < 1.14 * (size + r))) return;
      // Include diagonal gaps and the thin paths on the far bank. In
      // particular, large crowns just behind a bend can obscure the player
      // even when the foreground trees have been parted by the shader.
      for (let i = round(x) - 3; i <= round(x) + 3; i++)
        for (let j = round(z) - 3; j <= round(z) + 3; j++) {
          if (open(i, j)) size = min(size, 0.37 + 0.274 * hypot(i - x, j - z));
          if (bridge(i, j)) size = min(size, 0.28 + 0.165 * hypot(i - x, j - z));
        }
      tree(x, z, size);
      trees.push([x, z, size]);
    }
    for (let i = 0; i < 3400; i++) {
      const x = floor(random() * width),
        z = floor(random() * height);
      if (!jungle(tile(x, z))) continue;
      const border = [
        [0, -1],
        [0, 1],
        [-1, 0],
        [1, 0],
      ].some(([a, b]) => open(x + a, z + b));
      const near = open(x, z - 1) || open(x - 1, z - 1) || open(x + 1, z - 1);
      if (border && i < 1600) continue;
      const size = near ? rand(0.39, 0.61) : border ? rand(0.59, 0.86) : rand(0.77, 1.32);
      plant(x + jitter(0.158), z + jitter(0.158), size);
    }
    // Carry the rainforest beyond the frame. Leave the road to Fortree
    // and the south connection entirely open on the neighboring side.
    for (let z = -4; z < height; z += 2.1)
      for (const x of [-4.6, -1.6, 41.2, 44.5]) {
        if (x > 39 && z < 21) continue;
        plant(x + jitter(0.59), z + jitter(0.73), rand(0.93, 1.69));
      }
    for (let x = -3; x < 40; x += 2.3) {
      if (x < 14 || x > 19) plant(x, -2.36 + jitter(0.67), rand(1.09, 1.68));
    }
    each((x, z, t) => {
      if (!jungle(t)) return;
      const edge = open(x, z + 1) || open(x, z - 1) || open(x + 1, z) || open(x - 1, z);
      if (!edge && random() < 0.62) return;
      at(x, z);
      const u = x + jitter(0.18),
        w = z + jitter(0.17);
      const h = rand(0.47, open(x, z - 1) ? 0.71 : 1.04);
      for (let j = 0; j < 3; j++) {
        const r = rand(0.37, 0.522),
          px = x + jitter(0.25),
          pz = z + jitter(0.25);
        const top = pick([0x5a9939, 0x73ab31, 0x86bc42, 0x428f44]);
        turn(
          px,
          -0.053,
          pz,
          r,
          r * 0.94,
          [
            [0, 0.86, 0x174a44],
            [h * 0.51, 1, 0x317344],
            [h * 0.86, 0.76, top],
            [h, 0.41, top, 1.13],
          ],
          7,
          0.115,
        );
      }
      if (!edge) return;
      tuft(u, h - 0.132, w, h * 0.64, 7);
      const side = open(x, z + 1) ? 1 : open(x, z - 1) ? -1 : 0;
      const px = x + (side ? 0 : open(x + 1, z) ? 0.301 : -0.301),
        pz = z + 0.306 * side;
      if (random() < 0.42) fern(px, 0.09, pz, rand(0.42, 0.562));
      else tuft(px, 0.031, pz, rand(0.36, 0.59));
      if (random() < 0.22) torch(u, 0.11, w + 0.19, h + 0.28);
      if (random() < 0.23) {
        for (let j = 0; j < 4; j++) {
          const a = px + jitter(0.23),
            b = pz + 0.16 + jitter(0.19),
            r = rand(0.041, 0.095);
          line([a, 0.027, b], [a, r * 1.9, b], r * 0.39, cream, 5);
          bead(a, r * 1.86, b, r, r * 0.63, r, j % 2 ? vermilion : brass);
        }
      }
    });
    at(18.5, 76);
    tree(18.5, 75.91, 0.88);
    for (const x of [18, 19]) {
      const s = x === 18 ? -1 : 1;
      tube(
        [
          [x, 0.02, 76.24],
          [x - 0.16 * s, 0.72, 76],
          [18.5, 1.33, 75.96],
        ],
        0.255,
        bark,
        8,
        0.62,
      );
      bead(x, 0.536, 76.263, 0.154, 0.223, 0.064, shadow);
      for (let i = 0; i < 4; i++) tuft(x + jitter(0.28), 0.014, 76.24 + jitter(0.23), 0.34, 5);
    }
  }

  // The Weather Institute. Wrap the windows all the way around each drum
  // so the building also reads correctly from the garden and side path.
  const sandstone = 0xe1a159,
    butter = 0xffd88c,
    bronze = 0x9a5632;
  const night = 0x253756,
    glass = 0x43b6cb;
  function drum(x, z, west) {
    at(x, z);
    const ring = (y, r, h, c) =>
      turn(
        x,
        y,
        z,
        r,
        r,
        [
          [0, 0.979, c, 0.58],
          [h * 0.24, 1, c, 0.89],
          [h * 0.77, 1, c],
          [h, 0.974, c, 1.13],
        ],
        32,
      );
    turn(
      x,
      -0.07,
      z,
      1.69,
      1.69,
      [
        [0, 1, shadow],
        [0.21, 1, bronze],
        [0.45, 0.97, sandstone],
        [0.6, 0.94, butter],
        [3.91, 0.94, night],
        [4, 0.99, sandstone],
      ],
      32,
    );
    ring(0.115, 1.716, 0.169, ocean);
    for (const y of [0.56, 2.19]) {
      ring(y - 0.12, 1.718, 0.184, butter);
      ring(y + 0.046, 1.669, 0.117, bronze);
      const r = 1.642;
      for (let j = 0; j < 20; j++) {
        const a = (tau * j) / 20,
          k = next();
        for (const [h, c] of [
          [0.171, 0x87e1da],
          [0.42, glass],
          [1.066, 0x337ca6],
          [1.47, night],
        ]) {
          for (const angle of [a + 0.009, a + tau / 20 - 0.009])
            v(x + r * cos(angle), y + h, z + r * sin(angle), c, 0.98 + 0.15 * cos(a));
        }
        for (let i = k; i < k + 6; i += 2) quad(i, i + 2, i + 3, i + 1);
        const u = x + 1.648 * cos(a),
          w = z + 1.648 * sin(a);
        line([u, y + 0.092, w], [u, y + 1.58, w], j % 4 ? 0.029 : 0.066, j % 4 ? ocean : butter, 6);
        if (j % 4 === 1 || j % 4 === 2) {
          const p = (t, h) => [
            x + 1.652 * lerp(cos(a), cos(a + tau / 20), t),
            y + h,
            z + 1.652 * lerp(sin(a), sin(a + tau / 20), t),
          ];
          const q = v(...p(0.13, 0.55), 0x79d3db);
          v(...p(0.23, 0.55), 0x79d3db);
          v(...p(0.66, 1.32), glass);
          v(...p(0.57, 1.32), glass);
          quad(q, q + 3, q + 2, q + 1);
        }
      }
      ring(y + 1.167, 1.658, 0.046, 0xffdd9b);
      ring(y + 1.44, 1.708, 0.145, ocean);
    }
    ring(3.758, 1.83, 0.217, bronze);
    ring(3.95, 1.859, 0.231, sandstone);
    ring(4.056, 1.886, 0.061, cream);
    ring(4.162, 1.708, 0.122, brass);
    ring(4.26, 1.38, 0.13, ink);
    ring(4.35, 1.268, 0.092, jade);
    // Faceted ceramic radome. Stagger the panel joints up the hemisphere.
    const center = new T.Vector3(x, 4.405, z),
      r = 1.17;
    const dome = (j, i) => {
      const a = (tau * (i + 0.5 * (j % 2))) / 16,
        e = (PI * 0.5 * j) / 6;
      return new T.Vector3(cos(e) * cos(a), sin(e), cos(e) * sin(a));
    };
    function panel(p, q, rim) {
      const k = next(),
        tint = pick([0xfff3cc, ivory, 0xe3eee0, 0xf7f0d6, 0xf6e7c4]);
      for (const normal of [p, q, rim]) {
        const a = normal.clone().multiplyScalar(r).add(center);
        v(a.x, a.y, a.z, tint, 0.82 + 0.23 * normal.y);
      }
      tri(k, k + 1, k + 2);
    }
    for (let j = 0; j < 6; j++)
      for (let i = 0; i < 16; i++) {
        const p = dome(j, i),
          q = dome(j, i + 1),
          a = dome(j + 1, i + (j % 2)),
          b = dome(j + 1, i + 1 + (j % 2));
        panel(p, a, q);
        if (j < 5) panel(q, a, b);
      }
    ring(4.405, 1.202, 0.063, brass);
    // Vent stacks along the front rim.
    for (let j = 0; j < 3; j++) {
      const a = PI / 2 + (west ? 1 : -1) * (0.35 + j * 0.32);
      const u = x + 1.51 * cos(a),
        w = z + 1.51 * sin(a);
      line([u, 4.2, w], [u, 4.53, w], 0.161, bronze, 10);
      for (const y of [4.37, 4.46, 4.55]) line([u, y, w], [u, y + 0.045, w], 0.19, butter, 10);
    }
  }

  function weatherMast(x, z, sock) {
    at(x, z);
    const y = 4.39;
    line([x, y - 0.56, z], [x, y + 2.06, z], 0.052, ink, 9, 0.58);
    for (const s of sides) line([x + s * 0.4, y - 0.33, z], [x, y + 0.51, z], 0.029, bronze);
    for (let i = 0; i < 4; i++) line([x, y + i * 0.43, z], [x, y + 0.22 + i * 0.43, z], 0.055, cream);
    bead(x, y + 2.074, z, 0.096, 0.114, 0.096, vermilion);
    if (sock) {
      // A flared throat, narrow tail, alternating silk gores.
      for (const s of sides) line([x, y + 1.82, z], [x + 0.31, y + 1.71 + s * 0.24, z], 0.014, ink, 4);
      for (let j = 0; j < 7; j++) {
        const k = next();
        for (const t of [j / 7, (j + 1) / 7]) {
          const r = 0.25 - 0.151 * t;
          for (let i = 0; i < 12; i++) {
            const a = (tau * i) / 12;
            v(
              x + 0.31 + 1.53 * t,
              y + 1.71 - 0.37 * t * t + r * sin(a),
              z + 0.17 * sin(5 * t) + r * cos(a),
              j % 2 ? ivory : vermilion,
              0.88 + 0.24 * sin(a),
            );
          }
        }
        join(k, k + 12, 12);
      }
    } else {
      for (let j = 0; j < 3; j++) {
        const a = (j * tau) / 3 + 0.21,
          u = x + 0.53 * cos(a),
          w = z + 0.53 * sin(a);
        line([x, y + 1.81, z], [u, y + 1.81, w], 0.022, bronze);
        const dx = sin(a) * 0.098,
          dz = -cos(a) * 0.098;
        line([u + dx, y + 1.81, w + dz], [u - dx, y + 1.81, w - dz], 0.072, brass, 9, 2.13);
        line([u - dx, y + 1.81, w - dz], [u - 1.14 * dx, y + 1.81, w - 1.14 * dz], 0.13, shadow, 9);
      }
    }
  }

  function institute(x, z) {
    buildings.push([x, z]);
    at(x, z - 2);
    block(x + 0.14, 1.91, z - 3.22, 4.86, 3.96, 4.85, sandstone, 0.33);
    block(x + 0.14, 0.253, z - 3.19, 4.89, 0.55, 4.92, ocean, 0.151);
    block(x + 0.14, 3.86, z - 3.02, 5.28, 0.37, 5.27, bronze, 0.12);
    block(x + 0.14, 4.04, z - 3.02, 5.33, 0.175, 5.26, butter, 0.086);
    // A shallow barrel vault of standing-seam brass between the domes.
    const vault = (u, t, lift = 0) => [x + 0.15 + u, 4.09 + 0.58 * sin(PI * t) + lift, z - 5.56 + 5.13 * t];
    // Recess a run of blue-green roof lights between folded copper pans.
    // Continue the curve through the glazing so the ribs seat on both.
    const ribs = [-2.48, -1.82, -1.2, -0.4, 0.4, 1.2, 1.82, 2.48];
    for (let i = 1; i < ribs.length; i++) {
      const left = ribs[i - 1],
        right = ribs[i],
        skylight = left >= -1.2 && right <= 1.2;
      for (let j = 0; j <= 26; j++) {
        const t = j / 26,
          k = next();
        for (const u of [left, right]) {
          const patina = 0.5 + 0.32 * sin(6 * t + u) + 0.18 * cos(19 * t - 2 * u);
          const c = skylight
            ? mix(0x19506a, 0x84e3dc, 0.5 + 0.44 * sin(8 * t - u * 0.65))
            : mix(0xb26137, 0xf9bb5a, patina);
          v(...vault(u, t), c, u === left ? 0.87 : 1.04);
        }
        if (j) quad(k - 2, k, k + 1, k - 1);
      }
    }
    for (const u of ribs) {
      const rim = abs(u) === 1.2 || abs(u) === 2.48;
      tube(
        curve(26, (t) => vault(u, t, 0.014)),
        rim ? 0.077 : 0.038,
        rim ? ocean : butter,
        6,
      );
      if (rim)
        tube(
          curve(26, (t) => vault(u, t, 0.082)),
          0.023,
          brass,
          5,
        );
    }
    for (const j of [0, 4, 9, 14, 19, 23, 26]) {
      const t = j / 26;
      line(vault(-1.2, t, 0.024), vault(1.2, t, 0.024), 0.037, j === 0 || j === 26 ? bronze : jade);
    }
    // Close the ends of the vault where they meet the round towers.
    for (const side of sides)
      for (let j = 0; j <= 26; j++) {
        const k = next(),
          u = side * 2.48;
        v(...vault(u, j / 26), brass);
        v(x + 0.15 + u, 4.02, z - 5.56 + (5.13 * j) / 26, bronze);
        if (j) quad(k - 2, k, k + 1, k - 1);
      }
    // Rolled gutter and stepped fascia close the front of the vault.
    block(x + 0.15, 4.013, z - 0.437, 5.28, 0.204, 0.19, bronze, 0.036);
    line(vault(-2.49, 1), vault(2.49, 1), 0.076, brass, 8);
    block(x + 0.15, 3.965, z - 0.314, 4.79, 0.078, 0.091, jade, 0.022);
    drum(x - 3.11, z - 2.36, true);
    drum(x + 3.45, z - 2.42, false);
    // Set the mast feet far enough down the vault that neither instrument
    // crosses the view of the Hondew beds behind the Institute.
    weatherMast(x - 1.62, z - 3.011, false);
    weatherMast(x + 0.91, z - 3.053, true);
    at(x, z);
    // Two storeys of recessed glazing, with deep pilasters and enamel sills.
    for (let j = -2; j <= 2; j++) {
      const u = x + j * 0.861;
      for (const y of [0.99, 2.76]) {
        block(u, y, z - 0.484, 0.88, 1.61, 0.35, night, 0.062);
        for (const s of sides) {
          const b = u + s * 0.192;
          block(b, y + 0.054, z - 0.291, 0.335, 1.23, 0.076, glass, 0.025);
          block(b, y + 0.309, z - 0.243, 0.326, 0.65, 0.031, 0x286496, 0.012);
          block(b, y + 0.361, z - 0.213, 0.354, 0.043, 0.059, cream, 0.015);
        }
        block(u, y - 0.594, z - 0.202, 0.84, 0.109, 0.302, cream, 0.03);
      }
    }
    for (let j = -2; j <= 3; j++) {
      const u = x + (j - 0.5) * 0.861;
      block(u, 1.94, z - 0.248, 0.122, 3.79, 0.32, butter, 0.047);
      block(u, 0.282, z - 0.22, 0.164, 0.565, 0.34, bronze, 0.04);
    }
    for (const y of [1.862, 3.759]) {
      block(x, y, z - 0.229, 4.76, 0.221, 0.664, ocean, 0.064);
      block(x, y + 0.084, z - 0.212, 4.805, 0.097, 0.71, butter);
    }
    // Recessed brass-framed double doors and the blue storm porch.
    block(x, 1.092, z - 0.324, 1.8, 2.25, 0.588, ink, 0.104);
    for (const s of sides) {
      const u = x + s * 0.343;
      block(u, 1.021, z - 0.048, 0.673, 1.972, 0.084, ocean);
      block(u, 1.311, z - 0.014, 0.562, 1.215, 0.059, 0x399db2, 0.022);
      block(u, 1.589, z + 0.026, 0.526, 0.454, 0.041, 0x246382, 0.016);
      for (const h of [0.38, 0.666, 1.701]) block(u, h, z + 0.049, 0.621, 0.037, 0.055, brass, 0.014);
      line([x + s * 0.105, 0.775, z + 0.108], [x + s * 0.105, 1.175, z + 0.108], 0.034, sun);
      block(x + s * 0.853, 1.08, z + 0.115, 0.261, 2.19, 0.519, butter, 0.052);
      for (const h of [0.183, 2.051]) block(x + s * 0.853, h, z + 0.117, 0.35, 0.241, 0.578, bronze, 0.049);
      block(x + s * 1.161, 1.47, z + 0.017, 0.165, 0.54, 0.216, ink);
      block(x + s * 1.161, 1.47, z + 0.091, 0.152, 0.39, 0.172, sun);
    }
    block(x, 2.21, z - 0.107, 2.96, 0.24, 1.18, night, 0.11);
    block(x, 2.329, z - 0.094, 3.04, 0.088, 1.23, cream, 0.041);
    for (let i = -7; i <= 7; i++)
      block(x + i * 0.194, 2.393, z - 0.067, 0.19, 0.121, 1.136, i % 2 ? jade : 0x309aa4, 0.052);
    // Sunburst behind a bank of cloud, legible from both bridge lanes.
    for (const [r, w, c] of [
      [0.626, 0.65, brass],
      [0.552, 0.706, ink],
      [0.491, 0.755, ocean],
    ])
      line([x, 2.79, z + w - 0.153], [x, 2.79, z + w], r, c, 32);
    bead(x + 0.089, 2.921, z + 0.77, 0.192, 0.192, 0.055, sun, 14);
    for (let j = 0; j < 6; j++) {
      const a = j * 0.59;
      line(
        [x + 0.089 + 0.24 * cos(a), 2.921 + 0.24 * sin(a), z + 0.783],
        [x + 0.089 + 0.305 * cos(a), 2.921 + 0.305 * sin(a), z + 0.783],
        0.021,
        sun,
      );
    }
    for (const [u, h, r] of [
      [-0.24, 2.74, 0.104],
      [-0.073, 2.793, 0.163],
      [0.14, 2.73, 0.11],
    ])
      bead(x + u, h, z + 0.811, r, r, 0.064, ivory, 10);
    block(x - 0.054, 2.696, z + 0.847, 0.514, 0.113, 0.074, ivory, 0.032);
    for (const u of [-0.155, 0, 0.155])
      line([x + u, 2.59, z + 0.796], [x + u - 0.046, 2.501, z + 0.796], 0.022, pool);
    at(x, z, 1);
    for (let i = 0; i < 3; i++) {
      const w = z + 0.37 + i * 0.373;
      for (let j = -2; j <= 2; j++) {
        block(x + j * 0.537, 0.043 - i * 0.026, w, 0.529, 0.123, 0.37, i % 2 ? 0xdca675 : 0xf0c384, 0.043);
      }
      block(x, 0.107 - i * 0.026, w + 0.11, 2.544, 0.022, 0.044, cream, 0.008);
    }
    for (const s of sides) {
      at(x + s * 2, z);
      block(x + s * 1.937, 0.222, z + 0.011, 1.11, 0.462, 0.629, bronze, 0.1);
      block(x + s * 1.937, 0.45, z + 0.011, 1.201, 0.091, 0.708, sandstone, 0.04);
      for (let j = -2; j <= 2; j++) {
        const u = x + s * 1.937 + j * 0.221;
        tuft(u, 0.458, z + 0.057, rand(0.32, 0.49), 7);
        bead(u, 0.781 + jitter(0.073), z + 0.144, 0.097, 0.116, 0.091, j % 2 ? vermilion : sun);
      }
    }
  }

  // The forest warden's hut. A clay pantile roof sheds rain into a barrel
  // at the east end. Keep the west side of the porch clear for the boy.
  function shelter(x, z) {
    buildings.push([x, z]);
    at(x, z - 1);
    const cx = x + 0.51,
      ridge = z - 1.53;
    block(cx, 1.039, ridge, 3.55, 2.17, 3.19, bark, 0.14);
    block(cx, 0.205, ridge, 3.626, 0.451, 3.265, 0x695455, 0.095);
    for (let j = 0; j < 10; j++)
      block(cx, 0.422 + j * 0.166, ridge, 3.582, 0.172, 3.224, j % 3 ? 0xe49c51 : 0xf0b461, 0.047);
    for (const s of sides) {
      const u = cx + s * 1.72;
      for (const w of [ridge - 1.556, ridge + 1.556]) {
        block(u, 1.067, w, 0.209, 2.153, 0.254, shadow, 0.054);
        block(u, 0.295, w, 0.264, 0.518, 0.296, bronze);
      }
      const k = next();
      for (const [w, h] of [
        [ridge - 1.62, 2.074],
        [ridge + 1.62, 2.074],
        [ridge, 3.35],
      ])
        v(u, h, w, cedar);
      if (s > 0) tri(k, k + 2, k + 1);
      else tri(k, k + 1, k + 2);
      line([u, 3.29, ridge], [u, 2.06, ridge], 0.087, bark);
      for (const d of sides) line([u, 3.28, ridge], [u, 1.98, ridge + d * 1.65], 0.119, shadow);
    }
    // Individual rolled courses follow a slight kick at the eave.
    for (const s of sides) {
      const h = (t) => 3.44 - 1.72 * t + 0.391 * t * t;
      for (let j = 0; j < 6; j++) {
        for (let i = 0; i < 17; i++) {
          const u = cx + (i - 8) * 0.235,
            first = next();
          const tint = pick([0xda4327, 0xc93c27, 0xe2512c, 0xb83529, 0xdb4928]);
          for (let a = 0; a < 3; a++)
            for (let b = 0; b <= 4; b++) {
              const t = (j + a * 0.543) / 6,
                rise = 0.056 * sin((PI * b) / 4) + 0.017 * a;
              const q = v(
                u + (b - 2) * 0.059,
                h(t) + rise,
                ridge + s * t * 1.957,
                tint,
                0.71 + 0.164 * a + 0.074 * b,
              );
              if (a && b) {
                if (s > 0) quad(q - 6, q - 1, q, q - 5);
                else quad(q - 6, q - 5, q, q - 1);
              }
            }
          if (j === 5) {
            for (let b = 0; b <= 4; b++) {
              const q = v(u + (b - 2) * 0.059, h(1) - 0.071, ridge + s * 1.984, shadow);
              const k = first + 10 + b;
              if (b) quad(k - 1, q - 1, q, k);
            }
          }
        }
      }
      line(
        [cx - 2.013, h(1) - 0.096, ridge + 1.92 * s],
        [cx + 2.013, h(1) - 0.096, ridge + 1.92 * s],
        0.106,
        shadow,
        8,
      );
      line(
        [cx - 2.013, h(1) - 0.096, ridge + 1.996 * s],
        [cx + 2.013, h(1) - 0.096, ridge + 1.996 * s],
        0.042,
        brass,
      );
      tube(
        curve(10, (t) => [cx + s * 1.992, h(abs(t * 2 - 1)) - 0.034, ridge + (t * 2 - 1) * 1.986]),
        0.087,
        bronze,
        8,
      );
    }
    // A small cross gable shelters the door. Shape the outline with
    // scalloped copper flashings and expose the cut ends of the rafters.
    const roofHeight = (t) => 2.829 - 0.47 * abs(t) + 0.04 * t * t;
    const start = next();
    v(x, 2.067, z + 0.523, bark);
    for (let j = 0; j <= 10; j++) {
      const t = (j - 5) / 5;
      const k = v(x + t * 0.831, roofHeight(t) - 0.066, z + 0.53, cedar);
      if (j) tri(start, k, k - 1);
    }
    for (const s of sides) {
      for (let j = 0; j <= 6; j++) {
        const t = j / 6,
          u = x + s * 0.887 * t,
          y = roofHeight(t);
        const a = v(u, y, z - 0.661, 0x963527);
        v(u, y, z + 0.598, j % 2 ? 0xe9652f : 0xc03e23);
        if (j) {
          if (s === 1) quad(a - 2, a - 1, a + 1, a);
          else quad(a - 2, a, a + 1, a - 1);
        }
      }
      for (let j = s < 0 ? 0 : 1; j <= 6; j++) {
        const u = x + (s * 0.887 * j) / 6,
          y = roofHeight(j / 6);
        line([u, y, z - 0.658], [u, y, z + 0.595], 0.037, 0xf78539, 7);
      }
      tube(
        curve(8, (t) => [x + s * 0.923 * t, roofHeight(t) - 0.046, z + 0.613]),
        0.082,
        shadow,
        8,
      );
      tube(
        curve(8, (t) => [x + s * 0.934 * t, roofHeight(t) - 0.033, z + 0.681]),
        0.042,
        cream,
        8,
      );
      line([x + s * 0.64, 1.671, z + 0.181], [x + s * 0.64, 2.143, z + 0.502], 0.055, bark);
    }
    block(x, 2.172, z + 0.549, 1.786, 0.119, 0.133, bronze, 0.027);
    line([x, 2.477, z + 0.548], [x, 2.477, z + 0.627], 0.178, cream, 14);
    line([x, 2.477, z + 0.625], [x, 2.477, z + 0.656], 0.132, ink, 14);
    for (let j = -1; j <= 1; j++) {
      const a = x + j * 0.067;
      line([a, 2.372, z + 0.668], [a, 2.582, z + 0.668], 0.013, brass, 6);
    }
    for (let i = -7; i <= 7; i++)
      line(
        [cx + i * 0.27 - 0.138, 3.48, ridge],
        [cx + i * 0.27 + 0.138, 3.48, ridge],
        0.12,
        vermilion,
        9,
        0.86,
      );
    for (let j = 0; j < 6; j++)
      block(cx + 1.13, 3.14 + j * 0.15, ridge - 0.61, 0.45, 0.143, 0.49, j % 2 ? bark : cedar);
    block(cx + 1.13, 4.035, ridge - 0.61, 0.552, 0.149, 0.562, ink);
    block(cx + 1.13, 4.122, ridge - 0.61, 0.342, 0.055, 0.359, shadow);
    block(x, 0.977, z + 0.092, 1.22, 1.982, 0.208, shadow, 0.06);
    for (let i = -2; i <= 2; i++)
      block(x + i * 0.185, 0.936, z + 0.205, 0.183, 1.846, 0.08, i % 2 ? jade : 0x226972, 0.018);
    block(x, 1.375, z + 0.249, 0.753, 0.776, 0.104, butter);
    block(x, 1.375, z + 0.301, 0.657, 0.685, 0.048, 0x904332);
    for (const s of sides)
      for (const d of sides)
        block(x + 0.156 * s, 1.375 + d * 0.162, z + 0.333, 0.281, 0.291, 0.039, d > 0 ? sun : cream, 0.014);
    bead(x + 0.332, 0.799, z + 0.294, 0.062, 0.062, 0.057, brass);
    for (const s of sides) block(x + s * 0.539, 1.024, z + 0.207, 0.105, 1.991, 0.161, cream, 0.029);
    const u = x + 1.35;
    block(u, 1.27, z + 0.133, 1.142, 1.124, 0.167, shadow);
    for (const s of sides) {
      block(u + s * 0.229, 1.282, z + 0.212, 0.393, 0.808, 0.071, 0x79d1cd);
      block(u + s * 0.229, 1.458, z + 0.247, 0.387, 0.395, 0.037, 0x4185a0);
      block(u + s * 0.459, 1.26, z + 0.243, 0.068, 1.022, 0.094, cream);
    }
    block(u, 1.306, z + 0.257, 0.93, 0.053, 0.085, cream);
    block(u, 1.79, z + 0.223, 1.155, 0.113, 0.297, cream);
    block(u, 0.691, z + 0.271, 1.032, 0.224, 0.321, cedar);
    for (let i = 0; i < 6; i++) {
      const a = u + (i - 2.5) * 0.163;
      tuft(a, 0.767, z + 0.308, 0.264, 6);
      bead(a, 0.952 + jitter(0.05), z + 0.328, 0.066, 0.087, 0.066, i % 2 ? ivory : vermilion);
    }
    // Brass porch lamp and a pine silhouette cut into the hanging board.
    line([x - 0.852, 1.89, z + 0.074], [x - 0.852, 1.89, z + 0.482], 0.037, ink);
    turn(
      x - 0.852,
      1.238,
      z + 0.381,
      0.141,
      0.141,
      [
        [0, 0.67, ink],
        [0.068, 1, bronze],
        [0.161, 0.81, sun],
        [0.44, 1, cream],
        [0.47, 1.19, ink],
        [0.602, 0.36, jade],
      ],
      6,
    );
    block(x - 0.865, 0.756, z + 0.187, 0.47, 0.523, 0.124, bark, 0.067);
    for (let j = 0; j < 3; j++) {
      const k = next(),
        r = 0.155 - j * 0.029;
      v(x - 0.865 - r, 0.612 + 0.092 * j, z + 0.258, lichen);
      v(x - 0.865 + r, 0.612 + 0.092 * j, z + 0.258, lichen);
      v(x - 0.865, 0.79 + 0.092 * j, z + 0.262, cream);
      tri(k, k + 1, k + 2);
    }
    // Stacked firewood under the sill with sawn end grain.
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 4 - j; i++) {
        const a = u + (i - (3 - j) / 2) * 0.204,
          h = 0.118 + 0.173 * j,
          w = z + 0.415 + 0.028 * sin(i * 13 + j);
        line([a, h, z + 0.136], [a, h, w], 0.101, shadow, 8);
        line([a, h, w - 0.015], [a, h, w + 0.013], 0.079, 0xf2b66f, 8);
        line([a, h, w + 0.012], [a, h, w + 0.022], 0.041, bronze, 7);
      }
    const barrel = x + 2.166;
    tube(
      [
        [cx + 1.86, 2.034, z + 0.343],
        [barrel, 1.82, z + 0.273],
        [barrel, 1.018, z + 0.226],
      ],
      0.056,
      bronze,
    );
    turn(
      barrel,
      0,
      z + 0.179,
      0.262,
      0.262,
      [
        [0, 0.9, bark],
        [0.38, 1.07, oak],
        [0.742, 0.9, cedar],
        [0.767, 0.79, pool],
      ],
      12,
    );
    for (const y of [0.14, 0.57])
      line([barrel, y, z + 0.179], [barrel, y + 0.066, z + 0.179], 0.277, ink, 12);
    at(x, z, 1);
    for (let j = 0; j < 3; j++)
      block(x, 0.046 - 0.021 * j, z + 0.36 + 0.219 * j, 1.31, 0.092, 0.21, 0xd98b4c);
    for (let j = 0; j < 5; j++) chip(x - 0.13 * j, z + 1.17 + 0.42 * j, 0.37, 0.219, 0.048, 0xe4b472);
  }

  // Like the shoreline routes, own this brush's entire outdoor surface.
  // A second pass of default meadow would sprout under the rails and decks.
  let built = false;
  function terrain() {
    if (built) return;
    built = true;
    ground();
    woods();
    each((x, z, t) => {
      if (t === 0x150 || t === 0x164) crag(x + 0.5, z + 0.5);
      if (solid(x, z) && wall(t)) aside(t === 0x87 || t === 0xd6 ? [batches] : [], () => terrace(x, z, t));
      if (t === 0xaf) steps(x, z);
      if (!solid(x, z)) soil(x, z, t);
      if (rail(t)) bike(x, z, t);
      if (t >= 0x270 && t <= 0x272) thicket(x, z, t);
      if ([0x244, 0x2d7, 0x2df, 0x2e7].includes(t)) {
        at(x, z);
        // Overhanging woodland marks the impassable south edge of the
        // viaduct. Gaps at x=13, 26 and 27 are the paths underneath it.
        turn(
          x,
          -0.042,
          z,
          0.667,
          0.531,
          [
            [0, 1, pine],
            [0.312, 0.93, 0x307944],
            [0.461, 0.62, 0x7aa935],
          ],
          7,
          0.096,
        );
        tuft(x, 0.26, z + 0.057, 0.54, 9);
        fern(x + 0.168, 0.29, z + 0.089, 0.515);
      }
      meadow(x, z, t);
    });
    falls(18, 24.53, false);
    falls(22, 78.57, true);
    crossing(14, 22, 33.5, 3);
    crossing(7, 33, 84.5, 7);
    for (const { x, z, to } of map.warps) {
      if (to === "32.0") institute(x, z);
      if (to === "32.2") shelter(x, z);
    }
    for (const { x, z } of map.signs) {
      if (tile(x, z) === 3 || tile(x, z) === 0x1b) sign(x, z);
    }
    finish();
  }
  if (brush.terrain) brush.terrain = terrain;
  terrain();
}
