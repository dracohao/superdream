// Cliffs, headlands, far ranges and weathered boulders.
//
// headland() lofts a coast polyline: sea cliff with ledges and gullies, turf
// rim, then a hill that climbs to a broken spine and falls away behind. Its
// light is baked into the vertex colours, because these stand beyond the
// moving shadow map. The tree byte is extra air, 0...255: use it to push a
// range miles further off than the set really is.
// boulder() is live lit. Its tree byte is occlusion; uv.x is distance out
// from the beach and uv.y is 1 only for rocks that stand in the sea.
import {
  Batch,
  LAND,
  PI,
  abs,
  add,
  bell,
  cos,
  cross,
  dice,
  dot,
  fbm,
  floor,
  hypot,
  ink,
  lerp,
  max,
  min,
  mix,
  noise,
  ramp,
  ridged,
  sat,
  seq,
  sin,
  smooth,
  sqrt,
  unit,
} from "./natureKit.mjs";

// A flattering quarter light from the right, matched to the clouds.
const key = unit([0.74, 0.62, 0.26]);
const gold = [1.34, 1.12, 0.8],
  shade = [0.34, 0.5, 0.8],
  bounce = [0.1, 0.16, 0.15];
export function bakeLight(c, n, open = 1, sun = 1) {
  const k = smooth(-0.08, 0.75, dot(n, key)) * sun;
  const sky = (0.62 + 0.38 * n[1]) * open;
  return c.map((v, i) => max(0, v * (gold[i] * k + shade[i] * sky + bounce[i] * (0.5 - 0.5 * n[1]))));
}

// Point and outward normal along a smoothed polyline, by arc length.
function curve(nodes, count) {
  const at = (i) => nodes[min(nodes.length - 1, max(0, i))];
  const dense = [];
  for (let i = 0; i < nodes.length - 1; i++)
    for (let j = 0; j < 40; j++) {
      const t = j / 40,
        [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
      dense.push(
        seq(
          a.length,
          (k) =>
            0.5 *
            (2 * b[k] +
              (c[k] - a[k]) * t +
              (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t +
              (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3),
        ),
      );
    }
  dense.push(at(nodes.length - 1));
  const run = [0];
  for (let i = 1; i < dense.length; i++)
    run.push(run[i - 1] + hypot(dense[i][0] - dense[i - 1][0], dense[i][1] - dense[i - 1][1]));
  let m = 0;
  return seq(count, (i) => {
    const want = (run.at(-1) * i) / (count - 1);
    while (m < run.length - 2 && run[m + 1] < want) m++;
    const k = sat((want - run[m]) / (run[m + 1] - run[m] || 1));
    const p = dense[m].map((v, q) => lerp(v, dense[m + 1][q], k));
    const a = dense[max(0, m - 9)],
      b = dense[min(dense.length - 1, m + 10)],
      l = hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return { p, n: [-(b[1] - a[1]) / l, (b[0] - a[0]) / l], u: want };
  });
}

const sandstone = [
  [0, ink(0x7d6a68)],
  [0.3, ink(0xb58a68)],
  [0.55, ink(0xdcb488)],
  [0.8, ink(0xc79a78)],
  [1, ink(0xf0d2a4)],
];
const forest = [
  [0, ink(0x1f5a3c)],
  [0.45, ink(0x3f8a3f)],
  [0.8, ink(0x7fb544)],
  [1, ink(0xb4cf58)],
];

// coast: [x, z, cliff height, hill height] nodes, running left to right as
// seen from the sea, so the outward normal points at the water (+z).
export function headland({
  coast,
  sea = -0.105,
  depth = 5,
  seed = 1,
  columns = 220,
  air = 0,
  trees = 0,
  crown = 0.26,
  relief = 1,
  reach = () => 9,
}) {
  const rand = dice(seed),
    salt = rand(0, 50),
    mesh = new Batch(LAND, 1);
  const spine = curve(coast, columns),
    cliffRows = 17,
    hillRows = 26;
  const f = 1 / relief;
  const grid = spine.map(({ p: [x, z, cliff, hill], n, u }) => {
    const rows = [];
    const buttress =
      0.8 * relief * (ridged(u * 0.42 * f + salt, 1.3, 0, 3) - 0.5) +
      0.34 * relief * (ridged(u * 1.3 * f, salt, 2, 2) - 0.4);
    const rim = cliff * (0.82 + 0.34 * noise(u * 0.55 * f, salt, 3) + 0.12 * noise(u * 2.2 * f, salt, 5));
    // Two rows carry the foot of the cliff down out of sight in the water.
    for (let j = -2; j < cliffRows; j++) {
      const k = max(0, j / (cliffRows - 1)),
        y = rim * k;
      // Ledges follow gently folded beds instead of the horizon.
      const bed = (y + 0.1 * relief * noise(u * 0.3 * f, 2, salt) + 0.01 * u) / (0.34 * relief);
      const step = bed - floor(bed),
        hard = 0.5 + 0.5 * noise(floor(bed) * 5.1, u * 0.35 * f, salt);
      const ledge = 0.19 * relief * hard * (smooth(0, 0.18, step) - step);
      const gully =
        -0.34 * relief * smooth(0.55, 0.9, ridged(u * 0.85 * f + 9, y * 0.35 * f, salt, 2)) * (0.4 + 0.6 * k);
      const foot = 0.42 * relief * (1 - k) ** 3 * (0.55 + noise(u * 1.3 * f, 4, salt));
      const out =
        buttress +
        ledge +
        gully +
        foot -
        0.3 * cliff * k +
        0.17 * relief * fbm(u * 2.6 * f, y * 2.0 * f, salt, 4);
      const down = max(0, -j);
      rows.push({
        p: [x + n[0] * (out + 0.1 * down), sea - 0.03 + y - 0.34 * down, z + n[1] * (out + 0.1 * down)],
        bed,
        cliff: true,
        k,
      });
    }
    const edge = rows.at(-1).p;
    for (let j = 1; j <= hillRows; j++) {
      const k = (j / (hillRows - 3)) ** 1.25,
        back = depth * k;
      const px = edge[0] - n[0] * back,
        pz = edge[2] - n[1] * back;
      const climb = k < 1 ? sin(k * PI * 0.5) ** 1.15 : 1 - 1.6 * (k - 1);
      const spur = ridged(px * 0.24 * f + salt, pz * 0.24 * f, 1, 4) - 0.42;
      const h =
        hill * climb * (0.86 + 0.62 * spur) +
        0.16 * relief * fbm(px * 1.4 * f, pz * 1.4 * f, salt, 3) * smooth(0, 0.2, k);
      rows.push({ p: [px, edge[1] + max(-0.2, h), pz], bed: 0, cliff: false, k });
    }
    return rows;
  });
  // Open coasts sink into the sea at both ends instead of stopping short.
  const [head, tail] = [coast[0], coast.at(-1)];
  if (hypot(head[0] - tail[0], head[1] - tail[1]) > 0.1)
    grid.forEach((rows, i) => {
      const drop = 1.0 * smooth(12, 0, min(i, grid.length - 1 - i));
      for (const v of rows) v.p[1] -= drop;
    });
  // Broad occlusion on the hill: how far a point sits below its neighbours.
  const open = (i, j) => {
    let sum = 0,
      n = 0;
    for (const [a, b] of [
      [4, 0],
      [-4, 0],
      [9, 0],
      [-9, 0],
      [0, 2],
      [0, -2],
    ]) {
      const q = grid[i + a]?.[j + b];
      if (q) ((sum += q.p[1]), n++);
    }
    return sat(1 - (0.9 * (sum / n - grid[i][j].p[1])) / relief);
  };
  mesh.sheet(
    grid.map((rows, i) =>
      rows.map((v, j) => ({
        p: v.p,
        tree: 255 * air,
        uv: [reach(v.p[0], v.p[2]), 0],
        c: (n) => {
          const [x, y, z] = v.p,
            grain = fbm(x * 2.2 * f, z * 2.2 * f + y * 1.4, salt, 3);
          const flat = smooth(0.42, 0.72, n[1] + 0.3 * grain);
          const bed = floor(v.bed) * 0.37 + salt;
          let stone = ramp(sandstone, sat(0.52 + 0.42 * noise(bed, 0.5, 1) + 0.5 * grain));
          stone = mix(stone, ink(0x5d5870), 0.28 * smooth(0.5, 0.0, v.bed - floor(v.bed)));
          if (v.cliff)
            stone = mix(stone, ink(0x4b4a4c), 0.75 * smooth(0.2 * relief, 0.02, y - sea + 0.05 * grain));
          const green = ramp(forest, sat(0.44 + 0.9 * grain + 0.25 * noise(x * 0.5 * f, z * 0.5 * f, salt)));
          // Ground beneath a canopy is seen only as the dark between crowns.
          const floorCover =
            trees && !v.cliff ? mix(green, ink(0x174a35), 0.78 * smooth(0.02, 0.12, v.k)) : green;
          const c = mix(
            stone,
            floorCover,
            v.cliff ? flat * smooth(0.35, 0.8, v.k) : max(flat, 0.35 + 0.4 * smooth(0, 0.1, v.k)),
          );
          const a = v.cliff ? lerp(0.62, 1, sat(0.5 + v.k)) : open(i, j);
          return bakeLight(c, n, a, lerp(0.55, 1, a));
        },
      })),
    ),
    { flip: true },
  );
  // Broadleaf canopy as overlapping crowns, thickest in the folds.
  for (let t = 0; t < trees; t++) {
    const i = floor(rand(3, columns - 3)),
      j = floor(cliffRows + 2 + rand(0, 1) ** 1.15 * (hillRows - 4));
    const v = grid[i][j].p,
      thick = noise(v[0] * 0.42 * f, v[2] * 0.42 * f, salt + 8);
    if (thick < rand(-0.75, -0.25) || v[1] < sea + 0.15) continue;
    const r = crown * (0.55 + 0.85 * rand() ** 1.6) * (1 + 0.5 * thick);
    canopy(
      mesh,
      rand,
      [v[0] + rand(-0.1, 0.1), v[1] + r * 0.16, v[2] + rand(-0.1, 0.1)],
      r,
      air,
      air > 0.4 ? 8 : air > 0.2 ? 12 : v[0] > 14 ? 12 : 30,
    );
  }
  mesh.grid = grid;
  return mesh;
}

const seedling = (() => {
  const t = (1 + sqrt(5)) / 2;
  const v = [
    [-1, t, 0],
    [1, t, 0],
    [-1, -t, 0],
    [1, -t, 0],
    [0, -1, t],
    [0, 1, t],
    [0, -1, -t],
    [0, 1, -t],
    [t, 0, -1],
    [t, 0, 1],
    [-t, 0, -1],
    [-t, 0, 1],
  ].map(unit);
  const f = [
    [0, 11, 5],
    [0, 5, 1],
    [0, 1, 7],
    [0, 7, 10],
    [0, 10, 11],
    [1, 5, 9],
    [5, 11, 4],
    [11, 10, 2],
    [10, 7, 6],
    [7, 1, 8],
    [3, 9, 4],
    [3, 4, 2],
    [3, 2, 6],
    [3, 6, 8],
    [3, 8, 9],
    [4, 9, 5],
    [2, 4, 11],
    [6, 2, 10],
    [8, 6, 7],
    [9, 8, 1],
  ];
  return { v, f };
})();
// A unit sphere from a split icosahedron: 42, 162, 642 or 2562 points.
export function sphere(levels) {
  let v = seedling.v.map((p) => [...p]),
    f = seedling.f;
  for (let l = 0; l < levels; l++) {
    const known = new Map(),
      next = [];
    const mid = (a, b) => {
      const id = a < b ? a + "," + b : b + "," + a;
      if (!known.has(id)) known.set(id, v.push(unit(add(v[a], v[b]))) - 1);
      return known.get(id);
    };
    for (const [a, b, c] of f) {
      const x = mid(a, b),
        y = mid(b, c),
        z = mid(c, a);
      next.push([a, x, z], [x, b, y], [z, y, c], [x, y, z]);
    }
    f = next;
  }
  return { v, f };
}
function faceNormals(points, faces) {
  const out = points.map(() => [0, 0, 0]);
  for (const [a, b, c] of faces) {
    const n = cross(
      points[b].map((q, i) => q - points[a][i]),
      points[c].map((q, i) => q - points[a][i]),
    );
    for (const i of [a, b, c]) out[i] = add(out[i], n);
  }
  return out.map(unit);
}
const lump = sphere(1);

// A crown is a soft mound with loose sprays of leaves standing off it, which
// give it a leafy edge against the light.
function canopy(mesh, rand, at, r, air, sprays) {
  const salt = rand(0, 99),
    hue = rand(0.2, 0.5),
    base = mesh.count;
  const shape = lump.v.map((d) => {
    const k =
      1 +
      0.5 * noise(d[0] * 1.6 + salt, d[1] * 1.6, d[2] * 1.6) +
      0.1 * noise(d[0] * 4.2, d[1] * 4.2 + salt, d[2] * 4.2);
    return [d[0] * k * r, d[1] * k * r * 0.74, d[2] * k * r];
  });
  const normals = faceNormals(shape, lump.f);
  shape.forEach((p, i) => {
    const high = sat(0.5 + (0.62 * p[1]) / r),
      n = unit(add(normals[i], [0.12, 0.45, 0.12]));
    let c = ramp(forest, sat(hue + 0.32 * high + rand(-0.13, 0.13)));
    mesh.point(
      add(at, p),
      n,
      bakeLight(c, n, lerp(0.16, 0.72, high), lerp(0.08, 0.72, high)),
      [0, 0],
      0,
      255 * air,
    );
  });
  for (const [a, b, c] of lump.f)
    if ((shape[a][1] + shape[b][1] + shape[c][1]) / 3 > -0.45 * r) mesh.tri(base + a, base + b, base + c);
  for (let i = 0; i < sprays; i++) {
    const a = rand(0, 2 * PI),
      y = rand(-0.3, 1),
      k = sqrt(1 - y * y),
      d = [cos(a) * k, y, sin(a) * k];
    const out = rand(0.86, 1.1) * r,
      p = add(at, [d[0] * out, d[1] * out * 0.74, d[2] * out]);
    const n = unit(add(d, [0.12, 0.45, 0.12])),
      high = sat(0.5 + 0.55 * y),
      l = r * rand(0.34, 0.58);
    const dir = unit([d[0] + rand(-0.8, 0.8), 0.25 + rand(-0.5, 0.5), d[2] + rand(-0.8, 0.8)]),
      side = unit(cross(dir, add(d, [0, 0.2, 0.3])));
    let c = ramp(forest, sat(hue + 0.36 * high + rand(-0.12, 0.26)));
    const root = bakeLight(
        c.map((v) => v * 0.7),
        n,
        lerp(0.3, 1, high),
        lerp(0.2, 1, high),
      ),
      tip = bakeLight(c, n, 1, lerp(0.3, 1.12, high)),
      at0 = mesh.count;
    mesh.point(p, n, root, [0, 0], 0, 255 * air);
    mesh.point(add(add(p, dir, l * 0.5), side, l * 0.27), n, tip, [0, 0], 0, 255 * air);
    mesh.point(add(p, dir, l), n, tip, [0, 0], 0, 255 * air);
    mesh.point(add(add(p, dir, l * 0.5), side, -l * 0.27), n, tip, [0, 0], 0, 255 * air);
    mesh.indices.push(at0, at0 + 1, at0 + 2, at0, at0 + 2, at0 + 3);
  }
}

// Boulders are split along joint planes, then rounded by weather, so they
// keep a few broad faces with worn edges instead of facets or blobs.
export function boulder(
  mesh,
  { at, size, yaw = 0, seed, level = 3, hue = 0, sea, reach = 0, sink = 0.22, moss = 0 },
) {
  const rand = dice(seed),
    salt = rand(0, 99),
    base = mesh.count,
    ball = sphere(level);
  const cuts = seq(9, (i) => ({
    n: unit([rand(-1, 1), i < 2 ? rand(0.6, 1.4) : rand(-0.35, 0.75), rand(-1, 1)]),
    d: rand(0.52, 0.84),
  }));
  const c = cos(yaw),
    s = sin(yaw),
    cracks = [],
    edges = [];
  const shape = ball.v.map((d) => {
    let r = 1.0,
      worn = 0;
    // A smooth minimum over the joint planes leaves the rounded arrises.
    for (const cut of cuts) {
      const k = dot(d, cut.n);
      if (k > 0.05) {
        const q = cut.d / k,
          h = sat(0.5 + (0.5 * (r - q)) / 0.02);
        r = lerp(r, q, h) - 0.02 * h * (1 - h);
        worn = max(worn * (1 - h), 4 * h * (1 - h));
      }
    }
    const crack = smooth(0.8, 0.97, 1 - abs(noise(d[0] * 1.7 + salt, d[1] * 1.7, d[2] * 1.7)) * 2.2);
    cracks.push(crack);
    edges.push(worn);
    r *= 1 + 0.04 * fbm(d[0] * 2.6, d[1] * 2.6 + salt, d[2] * 2.6, 3) - 0.045 * crack;
    r += 0.01 * sin(26 * (d[1] * r + 0.22 * d[0]) + 3 * noise(d[0] * 2, d[2] * 2, salt)) * (1 - abs(d[1]));
    const q = [d[0] * r * size[0], d[1] * r * size[1], d[2] * r * size[2]];
    let y = at[1] + q[1] + size[1] * (0.62 - sink),
      wide = 1;
    // A rock in the sea goes on down to the bed, spreading as it goes.
    if (sea !== undefined && y < sea) ((wide = 1 + 1.7 * (sea - y)), (y = sea - 1.5 * (sea - y)));
    return [at[0] + (q[0] * c + q[2] * s) * wide, y, at[2] + (q[2] * c - q[0] * s) * wide];
  });
  const normals = faceNormals(shape, ball.f);
  shape.forEach((p, i) => {
    const n = normals[i],
      y = p[1] - at[1],
      crack = cracks[i];
    const grain = fbm(p[0] * 5, p[1] * 7, p[2] * 5 + salt, 4),
      top = smooth(0.35, 0.85, n[1] + 0.35 * grain);
    let c = mix(ink(0x756f84), ink(0xb0927e), sat(0.5 + hue + 1.2 * grain));
    c = mix(c, ink(0xe0cfb4), 0.5 * top);
    c = mix(c, ink(0xf1dfc4), 0.55 * edges[i] * sat(0.7 + n[1]));
    c = mix(c, ink(0x4f4656), 0.6 * crack);
    if (moss) c = mix(c, ink(0x6f9a3e), moss * smooth(0.45, 0.8, n[1] + 0.6 * grain));
    if (sea !== undefined) {
      // Weed below the tide, a pale barnacle line, then clean stone.
      const tide = p[1] - sea + 0.05 * grain;
      c = mix(c, ink(0xcdc4b2), 0.45 * bell((tide - 0.13) / 0.05));
      c = mix(c, ink(0x4d5546), 0.75 * smooth(0.1, 0.03, tide) * smooth(-0.22, -0.02, tide));
    }
    const ao = lerp(0.36, 1, smooth(-0.02, 0.34 * size[1] + 0.06, y)) * (1 - 0.35 * crack);
    mesh.point(p, n, c, [reach, sea !== undefined ? 1 : 0], 0, 255 * ao);
  });
  for (const [a, b, e] of ball.f)
    if (max(shape[a][1], shape[b][1], shape[e][1]) > at[1] - (sea === undefined ? 0.03 : 0.75))
      mesh.tri(base + a, base + b, base + e);
}
