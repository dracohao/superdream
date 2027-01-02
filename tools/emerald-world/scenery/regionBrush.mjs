import fs from "node:fs";
import { join } from "node:path";
import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { floraMaps, upgradeFlora } from "./flora.mjs";
import { borderland, crowns, lifted, meet, slopes } from "./floraEdge.mjs";

const { sin, cos, floor, sqrt, hypot, min, PI } = Math;
const smooth = (x, min, max) => T.MathUtils.smoothstep(x, min, max);
const color = (c) => new T.Color(c);
const mat = (c) => new T.MeshBasicMaterial({ color: c });
export async function loadBrushModels(directory) {
  const load = async (name) => {
    const data = fs.readFileSync(join(directory, name + ".glb"));
    const buffer = data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength);
    return (await new GLTFLoader().parseAsync(buffer, "")).scene;
  };
  const [cot, bloom] = await Promise.all([load("house"), load("bloom")]);
  return { cot, bloom };
}

function plant(bloom, bake, Batch, leaves, random) {
  // Reuse the authored Bough and Crown meshes and layer individual curled
  // shoots from the same cutout atlas used by the village. A map stores one
  // tree regardless of how many copies it draws.
  const mass = new Batch(5, 0),
    tips = new Batch(2, leaves);
  const trunk = bloom.getObjectByName("Bough").clone();
  trunk.material = mat(0x86624e);
  bake(trunk, mass);
  const g = bloom.getObjectByName("Crown").geometry;
  const { position: p, normal: n, color: c } = g.attributes;
  const hues = [0x194453, 0x206258, 0x33854e, 0x79b740, 0xcadd63].map(color);
  const base = mass.count;
  for (let i = 0; i < p.count; i++) {
    const m = Math.min(3.999, c.getX(i) * 1.97 + c.getY(i) * 3.12);
    const tint = hues[floor(m)].clone().lerp(hues[floor(m) + 1], m % 1);
    // Between the leaves one looks into the shade of the crown, never at a
    // sunlit surface: the core keeps to the deep greens.
    const deep = min(1.75, 0.6 + 0.42 * m),
      shade = hues[floor(deep)].clone().lerp(hues[floor(deep) + 1], deep % 1);
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i),
      nx = n.getX(i),
      ny = n.getY(i),
      nz = n.getZ(i);
    mass.point(x - 0.16 * nx, y - 0.16 * ny, z - 0.16 * nz, shade.multiplyScalar(0.52), 0, nx, ny, nz);
    if (i % 4 !== 0) continue;
    const a = Math.atan2(nz, nx),
      e = ny * 0.85 + random() * 0.57 - 0.25,
      t = 1.8 * random() - 0.9,
      k = 0.73 + random() * 0.39;
    const tile = floor(random() * 4),
      first = tips.count;
    for (let j = 0; j < 3; j++) {
      const u = j * 0.5,
        d = k * (u - 0.29) * cos(e);
      for (const side of [-1, 1]) {
        const w = k * 0.48 * side;
        tips.point(
          x + cos(a) * d - w * (sin(a) * cos(t) + cos(a) * sin(e) * sin(t)),
          y + k * (sin(e) * (u - 0.29) + 0.14 * sin(PI * u)) + w * sin(t) * cos(e),
          z + sin(a) * d + w * (cos(a) * cos(t) - sin(a) * sin(e) * sin(t)),
          tint.clone().multiplyScalar(0.44 + 0.79 * u),
          0,
          0.56 * cos(a),
          0.8,
          0.56 * sin(a),
          ((tile % 2) + (side + 1) * 0.5) * 0.5,
          (floor(tile / 2) + u) * 0.5,
        );
      }
      const q = first + j * 2;
      if (j) tips.indices.push(q - 2, q, q + 1, q - 2, q + 1, q - 1);
    }
  }
  for (let i of g.index.array) mass.indices.push(base + i);
  return [mass, tips];
}

// A light tree for the land beyond a map: the same leaves and colours on a
// smooth core, about a fifteenth of the triangles.
function farPlant(bloom, Batch, leaves, random, [wide, tall] = [1, 1]) {
  const mass = new Batch(5, 0),
    tips = new Batch(2, leaves),
    size = 0.62;
  const hues = [0x206258, 0x33854e, 0x79b740, 0xb3d056].map(color),
    bark = color(0x6d4a3d);
  const trunk = new T.CylinderGeometry(0.19, 0.34, 3.2, 8, 1, true),
    core = new T.IcosahedronGeometry(1, 3);
  for (const [g, at, k, tint] of [
    [trunk, [0, 1.5, 0], [1, 1, 1], bark],
    [core, [0, 4.1, 0], [2.95, 1.7, 2.95], color(0x2f7350).multiplyScalar(0.8)],
  ]) {
    const base = mass.count,
      { position: p, normal: n } = g.attributes;
    for (let i = 0; i < p.count; i++)
      mass.point(
        size * (at[0] + k[0] * p.getX(i)),
        size * (at[1] + k[1] * p.getY(i)),
        size * (at[2] + k[2] * p.getZ(i)),
        tint,
        0,
        n.getX(i),
        n.getY(i),
        n.getZ(i),
      );
    for (let i = 0; i < (g.index?.count ?? p.count); i++)
      mass.indices.push(base + (g.index ? g.index.getX(i) : i));
  }
  const { position: p, normal: n } = bloom.getObjectByName("Crown").geometry.attributes;
  for (let i = 0; i < p.count; i += 12) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i),
      a = Math.atan2(n.getZ(i), n.getX(i)),
      e = n.getY(i) * 0.8 + random() * 0.5 - 0.25,
      t = 1.6 * random() - 0.8,
      k = 1.5 + random() * 0.6,
      tile = floor(random() * 4),
      first = tips.count,
      up = 0.5 * smooth(y, 2.2, 6) + 0.35 * smooth(n.getY(i), -0.3, 0.9) + 0.2 * random(),
      m = min(2.999, up * 2.9),
      tint = hues[floor(m)].clone().lerp(hues[floor(m) + 1], m % 1);
    for (let j = 0; j < 3; j++)
      for (const side of [-1, 1]) {
        const u = j / 2,
          d = k * (u - 0.35) * cos(e),
          w = k * 0.5 * side;
        tips.point(
          size * (x + cos(a) * d - w * (sin(a) * cos(t) + cos(a) * sin(e) * sin(t))),
          size * (y + k * (sin(e) * (u - 0.35) + 0.14 * sin(PI * u)) + w * sin(t) * cos(e)),
          size * (z + sin(a) * d + w * (cos(a) * cos(t) - sin(a) * sin(e) * sin(t))),
          tint.clone().multiplyScalar(0.44 + 0.7 * u),
          0,
          0.56 * cos(a),
          0.8,
          0.56 * sin(a),
          ((tile % 2) + (side + 1) * 0.5) * 0.5,
          (floor(tile / 2) + u) * 0.5,
        );
      }
    for (const q of [first + 2, first + 4]) tips.indices.push(q - 2, q, q + 1, q - 2, q + 1, q - 1);
  }
  for (const b of [mass, tips])
    for (let i = 0; i < b.points.length; i += 12) {
      b.points[i] *= wide;
      b.points[i + 1] *= tall;
      b.points[i + 2] *= wide;
    }
  return [mass, tips];
}

export async function regionBrush(map, { batch, instance, Batch, bake, leaves }, models) {
  const { cot, bloom } = models;
  // Ground of the shared brush, kept for the blend at the joins.
  const floors = new Set(),
    place = batch;
  batch = (x, z, kind, tex) => {
    const b = place(x, z, kind, tex);
    if (kind === 1) floors.add(b);
    return b;
  };
  let seed = 30907 + map.group * 12357 + map.number * 961;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const root = new T.Group(),
    paths = [],
    buildings = [];
  const { width, height } = map;
  function add(g, c, x, y, z, parent = root) {
    const m = new T.Mesh(g, mat(c));
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  }
  function timber(c, x, y, z, w, h, d, r = 0.04, parent) {
    return add(new RoundedBoxGeometry(w, h, d, 1, r), c, x, y, z, parent);
  }
  const trunks = [];
  // Route 113 has no trees of its own, but lies between wooded maps.
  const wooded = () => trunks.length > 5 || map.key === "0.28";
  function tree(x, z, size = 1) {
    trunks.push([x, z]);
    instance("tree", () => plant(bloom, bake, Batch, leaves, random), x, z, random() * PI * 2, 0.57 * size);
  }
  function boulder(x, z, size = 0.5) {
    const g = new T.IcosahedronGeometry(1, 1),
      a = g.attributes.position;
    for (let j = 0; j < a.count; j++) {
      const u = a.getX(j),
        v = a.getY(j),
        w = a.getZ(j);
      const k = 1 + 0.07 * sin(u * 3.7 + w * 8) * cos(v * 4) + 0.03 * cos(u * 13);
      a.setXYZ(j, u * k + 0.19 * v, v * k, w * k);
    }
    g.computeVertexNormals();
    const m = add(g, random() < 0.6 ? 0x8b9080 : 0x728276, x, 0.02, z);
    m.scale.set(size, size * 0.64, size * (0.73 + 0.24 * random()));
    m.rotation.y = random() * 6.28;
  }
  function sign(x, z) {
    // One indexed prop in the sector's opaque batch. Dimensions are local
    // to the old post mortise, with the reading face towards +Z.
    const b = batch(x, z, 0);
    function vertex(u, h, d, c, nx = 0, ny = 0, nz = 1) {
      const i = b.count,
        k = 1 / hypot(nx, ny, nz);
      b.point(x + u, h, z + d, color(c), 0, nx * k, ny * k, nz * k);
      return i;
    }
    function band(a, r, closed = true) {
      for (let i = 0; i < a.length - (closed ? 0 : 1); i++) {
        const j = (i + 1) % a.length;
        b.indices.push(a[i], a[j], r[j], a[i], r[j], r[i]);
      }
    }
    function fan(r, center) {
      for (let i = 0; i < r.length; i++) b.indices.push(center, r[i], r[(i + 1) % r.length]);
    }

    // A weathered stone shoe underneath the bronze socket. Ever Grande
    // and Petalburg Woods supply their own masonry at these mortises.
    const key = map.key,
      stoneCap = key === "0.8";
    const warmth = ((13 * x + 7 * z) % 11) / 10;
    if (!stoneCap && key !== "24.11") {
      const stone = [
        [-0.15, 0.067],
        [-0.113, 0.116],
        [0.023, 0.119],
        [0.04, 0.107],
        [0.056, 0.118],
        [0.122, 0.11],
        [0.149, 0.064],
        [0.142, -0.078],
        [0.092, -0.114],
        [-0.109, -0.111],
        [-0.148, -0.074],
      ];
      let prev;
      for (const [h, s, c] of [
        [-0.024, 0.95, 0x48313a],
        [0.043, 1, 0x815451],
        [0.126, 0.98, 0xa66e52],
        [0.156, 0.83, 0xe5af74],
        [0.17, 0.73, 0x846052],
      ]) {
        const row = stone.map(([u, d], i) =>
          vertex(
            u * s,
            h + (i === 3 && h === 0.126 ? -0.025 : 0),
            d * s,
            color(c).multiplyScalar(i === 3 ? 0.37 : i === 2 ? 1.13 : 0.91),
            u * 0.58 + (i === 3 ? 0.09 : 0),
            h > 0.13 ? 0.19 : 0.018,
            d,
          ),
        );
        if (prev) band(prev, row);
        prev = row;
      }
      fan(prev, vertex(0, 0.17, 0, 0x482f36, 0, 1, 0));
    }
    // Short folded blades in two joints, tucked against the foot.
    for (const side of [-1, 1]) {
      const u = side * (stoneCap ? 0.181 : 0.135),
        d = side > 0 ? 0.097 : 0.051;
      for (const [lean, rise] of [
        [-0.023, 0.066],
        [0.029, 0.115],
        [0.071, 0.048],
      ]) {
        const h = rise * (side > 0 ? 1.24 : 0.74) * (1.12 - 0.24 * warmth);
        const base = vertex(u, 0.002, d, 0x37412b);
        const tip = vertex(u + side * lean, h, d + 0.032, 0xb9c947, -0.3, 0.7);
        const mid = u + side * lean * 0.29;
        const fold = vertex(mid, h * 0.42, d + 0.026, 0x889c32, -0.4, 0.3);
        const left = vertex(mid - 0.014, h * 0.4, d + 0.013, 0x637728, -0.6, 0.4);
        const right = vertex(mid + 0.014, h * 0.4, d + 0.013, 0x355433, 0.6, 0.2);
        b.indices.push(base, fold, left, base, right, fold, fold, tip, left, fold, right, tip);
      }
    }

    // Split cedar. Carry the ridges around a knot and darken the end
    // buried in the ground and the shoulder under the board.
    const shaft = [
      [-0.075, 0.042, -1],
      [-0.053, 0.066, -0.45],
      [-0.031, 0.066, 0],
      [-0.023, 0.062, 0.4],
      [-0.017, 0.067, -0.45],
      [0.008, 0.066, 0],
      [0.028, 0.064, 0.27],
      [0.036, 0.067, -0.28],
      [0.056, 0.066, 0],
      [0.074, 0.046, 1],
      [0.074, -0.065, 1],
      [-0.075, -0.065, -1],
    ];
    const cedar = [
      0x794331, 0xc78248, 0xa35330, 0x61302a, 0xd28a4e, 0x92442a, 0x72372b, 0xba6836, 0x98522c, 0x703729,
      0x613533, 0x583130,
    ];
    let prev;
    for (const [h, gain, bend] of [
      [-0.03, 0.23, 0],
      [0.2, 0.72, 0],
      [0.286, 1, 0.004],
      [0.319, 0.97, -0.004],
      [0.349, 0.95, -0.009],
      [0.374, 0.91, -0.006],
      [0.404, 0.84, 0.003],
      [0.46, 0.55, 0],
      [0.56, 0.19, 0],
    ]) {
      const row = shaft.map(([u, d, n], i) =>
        vertex(
          u + (i > 1 && i < 7 ? bend : 0),
          h,
          d,
          color(cedar[i])
            .lerp(color(0xbd6537), 0.27 * warmth)
            .multiplyScalar(gain),
          n,
          0,
          i >= 10 ? -1 : i === 0 || i === 9 ? 0.32 : 1,
        ),
      );
      if (prev) band(prev, row);
      prev = row;
    }
    // Socket lip clears Ever Grande's stone cap. Flare the upper tenon.
    for (const [h, w, metal] of [
      [0.166, 0.093, true],
      [0.456, 0.123, false],
    ]) {
      prev = null;
      for (const [dy, s, c] of [
        [0, 0.91, 0x422730],
        [0.012, 1, metal ? 0x255053 : 0x81412b],
        [0.05, 1, metal ? 0x437878 : 0xac6036],
        [0.063, 0.85, metal ? 0xbb8046 : 0x53292b],
      ]) {
        const row = shaft
          .filter((_, i) => i < 2 || i >= 8)
          .map(([u, d, n]) =>
            vertex((w * s * u) / 0.075, h + dy, d * s * 1.29, c, n, dy === 0.063 ? 1 : 0, d / 0.066),
          );
        if (prev) band(prev, row);
        prev = row;
      }
      fan(prev, vertex(0, h + 0.063, 0, metal ? 0x302932 : 0x55312b, 0, 1, 0));
    }

    // Chamfered outer rail, inner shadow and recessed enamel.
    function rim(w, h, cut, d, c, slope) {
      return [
        [-w + cut, -h, 0, -1],
        [w - cut, -h, 0, -1],
        [w, -h + cut, 1, 0],
        [w, h - cut, 1, 0],
        [w - cut, h, 0, 1],
        [-w + cut, h, 0, 1],
        [-w, h - cut, -1, 0],
        [-w, -h + cut, -1, 0],
      ].map(([u, v, n, m]) =>
        vertex(u, 0.78 + v, d, v > 0 ? color(c).multiplyScalar(0.62) : c, n * slope, m * slope, 1),
      );
    }
    prev = rim(0.48, 0.265, 0.043, -0.065, 0x63322a, 5);
    fan([...prev].reverse(), vertex(0, 0.78, -0.065, 0x773d29, 0, 0, -1));
    for (const args of [
      [0.48, 0.265, 0.043, 0.062, 0x8e462d, 3],
      [0.462, 0.248, 0.034, 0.094, 0xd6884c, 0.45],
      [0.425, 0.215, 0.026, 0.094, 0x9d4b2d, 0],
      [0.412, 0.202, 0.024, 0.077, 0x51272b, -1],
      [0.398, 0.189, 0.019, 0.081, 0xffdb91, 0],
    ]) {
      const row = rim(...args);
      band(prev, row);
      prev = row;
    }
    fan(prev, vertex(0, 0.78, 0.081, 0xffedb5));

    // A few long tapered cuts along the sill and stiles. Pair a dark
    // groove with its light-catching shoulder, following the timber.
    function gouge(points, vertical = false) {
      let last;
      for (const [a, t, w] of points) {
        const row = [-1, 0, 1].map((s, i) => {
          const offset = t + (vertical ? -s : s) * w;
          return vertex(
            vertical ? offset : a,
            vertical ? a : offset,
            s ? 0.095 : 0.099,
            [0x813c28, 0x703022, warmth > 0.5 ? 0xe39453 : 0xc57749][i],
            0,
            s * 0.48,
            1,
          );
        });
        if (last) band(row, last, false);
        last = row;
      }
    }
    gouge([
      [-0.41, 0.551, 0.001],
      [-0.33, 0.545, 0.007],
      [-0.25, 0.55, 0.005],
      [-0.13, 0.548, 0.006],
      [0.06, 0.555, 0.001],
    ]);
    gouge([
      [-0.077, 0.539, 0.001],
      [0.13, 0.543, 0.005],
      [0.235, 0.549, 0.008],
      [0.28, 0.546, 0.004],
      [0.389, 0.55, 0.001],
    ]);
    gouge(
      [
        [0.593, -0.448, 0.001],
        [0.654, -0.439, 0.006],
        [0.74, -0.443, 0.001],
      ],
      true,
    );
    gouge(
      [
        [0.826, 0.445, 0.001],
        [0.902, 0.439, 0.006],
        [0.978, 0.451, 0.001],
      ],
      true,
    );

    function disc(u, h, d, r, c, top, rise) {
      const ring = Array.from({ length: 10 }, (_, i) => {
        const a = (i * PI) / 5;
        return vertex(u + r * cos(a), h + r * sin(a), d, c, (cos(a) * rise) / r, (sin(a) * rise) / r, 1);
      });
      fan(ring, vertex(u, h, d + rise, top));
    }
    for (const side of [-1, 1]) {
      disc(side * 0.442, 0.778, 0.096, 0.027, 0x49262a, 0x703624, 0.006);
      disc(side * 0.442, 0.779, 0.102, 0.021, 0xbe7933, 0xffdf7a, 0.017);
    }

    // Leave the bespoke parking, switchback and pet plaques unobstructed.
    const covered =
      map.key === "0.32" || (map.key === "0.25" && ((x === 9 && z === 51) || (x === 15 && z === 25)));
    if (!covered) {
      // Enamel landscapes. Coordinates in thousandths of a tile, with
      // vertical slices following both contours of each wash. Keep the
      // relief below the rim and reserve headroom for Route 112's arrow.
      const low = key === "0.27" && x === 4;
      function ink(u, h, d, c) {
        return vertex(u / 1000, low ? 0.61 + (h - 610) * 0.00051 : h / 1000, d / 1000, c);
      }
      function wash(d, shade, light, columns) {
        let last;
        for (const [u, bottom, top] of columns) {
          const row = [ink(u, bottom, d, shade), ink(u, top, d, light)];
          if (last) band(row, last, false);
          last = row;
        }
      }
      function sun(u, h, r) {
        const ring = Array.from({ length: 16 }, (_, i) => {
          const a = (i * PI) / 8;
          return ink(u + r * cos(a), h + r * (low ? 2 : 1.32) * sin(a), 84, 0xe05a2d);
        });
        fan(ring, ink(u, h, 85, 0xff963e));
      }
      const deep = 0x19394a,
        pine = 0x175351,
        jade = 0x318578;
      const port = key === "0.1" || key === "0.5";
      const tide =
        key === "0.24" ||
        key === "0.33" ||
        key === "0.18" ||
        (key === "0.19" && z >= 50) ||
        (key === "0.25" && z > 60) ||
        (key === "0.30" && z === 64) ||
        (key === "0.36" && x === 32);
      const ridge =
        key === "0.8" || key === "0.27" || key === "0.29" || key === "0.30" || (key === "0.31" && x >= 40);
      if (port || tide) {
        sun(201, 851, 54);
        wash(86, 0x277780, 0x5ba99a, [
          [-367, 703, 706],
          [-231, 666, 750],
          [-42, 654, 737],
          [137, 675, 754],
          [267, 680, 744],
          [365, 699, 701],
        ]);
        if (port) {
          // A lateen sail, shaded along its curved leech, and a clay jib.
          wash(88, deep, jade, [
            [-259, 768, 769],
            [-212, 774, 808],
            [-162, 778, 862],
            [-111, 779, 939],
            [-104, 779, 888],
            [-97, 780, 825],
            [-94, 780, 780],
          ]);
          wash(88, 0x9e3626, 0xe67432, [
            [-73, 779, 916],
            [-44, 774, 864],
            [60, 766, 767],
          ]);
          wash(88, deep, 0x833e2b, [
            [-282, 750, 751],
            [-221, 683, 739],
            [-9, 682, 741],
            [88, 758, 759],
          ]);
        } else {
          // Curling breaker with a glimpse of the warm sky in its throat.
          wash(88, deep, jade, [
            [-359, 710, 714],
            [-298, 695, 741],
            [-207, 690, 821],
            [-156, 683, 862],
            [-127, 691, 878],
            [-112, 784, 885],
            [-84, 819, 890],
            [-51, 828, 886],
            [-14, 818, 871],
            [23, 790, 841],
            [45, 771, 772],
          ]);
          wash(90, 0x247d90, 0x6bc5af, [
            [-273, 717, 718],
            [-198, 696, 762],
            [-145, 703, 819],
            [-99, 842, 863],
            [-52, 877, 878],
          ]);
          wash(90, 0x276f83, 0x53ac99, [
            [-154, 690, 691],
            [-90, 679, 725],
            [-34, 684, 758],
            [0, 693, 762],
            [54, 710, 727],
            [83, 708, 709],
          ]);
        }
        wash(91, deep, 0x226c86, [
          [-365, 703, 706],
          [-280, 668, 714],
          [-199, 648, 706],
          [-85, 643, 690],
          [13, 645, 694],
          [142, 651, 731],
          [220, 658, 742],
          [292, 674, 720],
          [368, 697, 698],
        ]);
        wash(94, 0x64bfaf, 0xa6dac0, [
          [-167, 681, 682],
          [-84, 663, 678],
          [0, 665, 688],
          [109, 713, 714],
        ]);
      } else {
        const town = key === "0.0" || key === "0.10";
        const gym = key === "0.0" && x === 17 && z === 10;
        if (town) sun(192, key === "0.10" ? 859 : 886, 35);
        else if (ridge) sun(36, 864, low ? 32 : 49);
        else sun(72, 851, 49);
        wash(86, 0x487968, 0x77a477, [
          [-368, 691, 696],
          [-226, 659, 763],
          [-137, 652, 776],
          [38, 648, 733],
          [181, 655, 788],
          [247, 664, 783],
          [366, 691, 693],
        ]);
        function tree(u, h, s, d) {
          const canopy = [
            [-93, 117, 147],
            [-77, 90, 187],
            [-49, 86, 197],
            [-38, 89, 227],
            [-8, 85, 244],
            [25, 86, 237],
            [57, 91, 203],
            [61, 98, 176],
            [83, 100, 155],
            [90, 124, 134],
          ];
          wash(
            d,
            pine,
            s < 0.8 ? 0x689537 : jade,
            canopy.map(([a, b, c]) => [u + a * s, h + b * s, h + c * s]),
          );
          if (s > 0.8) {
            const leaves = [
              [-89, 147, 148],
              [-77, 142, 187],
              [-50, 169, 198],
              [-38, 166, 227],
              [-8, 210, 244],
              [24, 236, 237],
            ];
            wash(
              d + 2,
              0x448d58,
              0xa7ba4f,
              leaves.map(([a, b, c]) => [u + a * s, h + b * s, h + c * s]),
            );
          }
          wash(d + 4, deep, deep, [
            [u - 49 * s, h + 152 * s, h + 153 * s],
            [u - 15 * s, h + 79 * s, h + 120 * s],
            [u - 9 * s, h, h + 131 * s],
            [u, h, h + 188 * s],
            [u + 12 * s, h, h + 111 * s],
            [u + 21 * s, h + 85 * s, h + 111 * s],
            [u + 53 * s, h + 144 * s, h + 145 * s],
          ]);
        }
        if (ridge) {
          wash(88, 0x355964, 0x66978a, [
            [-80, 687, 701],
            [80, 688, 794],
            [151, 688, 876],
            [186, 688, 833],
            [219, 688, 825],
            [350, 691, 693],
          ]);
          wash(89, pine, 0x479487, [
            [-361, 694, 695],
            [-268, 686, 782],
            [-233, 684, 790],
            [-161, 681, 904],
            [-127, 680, 931],
            [-49, 682, 815],
            [34, 684, 744],
            [107, 693, 694],
          ]);
          wash(91, deep, 0x254d62, [
            [-204, 685, 686],
            [-158, 684, 805],
            [-151, 684, 834],
            [-127, 682, 930],
            [-49, 684, 815],
            [34, 685, 744],
            [108, 693, 694],
          ]);
          wash(93, 0xd99455, 0xf6cf84, [
            [-205, 840, 841],
            [-161, 851, 911],
            [-141, 889, 927],
            [-127, 880, 939],
            [-81, 855, 867],
            [-55, 818, 819],
          ]);
          wash(92, 0x24716d, 0x6aab87, [
            [-334, 703, 704],
            [-232, 738, 793],
            [-180, 806, 836],
            [-154, 854, 855],
          ]);
        } else if (town) {
          tree(-259, 684, 0.79, 87);
          tree(274, 685, 0.57, 87);
          // The high flared eaves echo Petalburg's gym.
          const roof = gym ? jade : 0xc65429;
          wash(88, 0xb56b42, 0xe6ac65, [
            [-143, 674, 781],
            [-52, 673, 874],
            [8, 674, 789],
            [136, 677, 792],
          ]);
          wash(90, deep, pine, [
            [-114, 681, 774],
            [-86, 680, 814],
            [-57, 681, 775],
          ]);
          wash(91, gym ? deep : 0x862e28, roof, [
            [-192, 771, gym ? 824 : 772],
            [-146, 767, 813],
            [-52, 859, 911],
            [6, 768, 903],
            [99, 766, 900],
            [152, 763, 814],
            [197, 769, gym ? 836 : 770],
          ]);
          wash(92, deep, pine, [
            [3, 680, 775],
            [138, 682, 773],
          ]);
          wash(94, 0xe79742, 0xffcc6c, [
            [34, 715, 755],
            [58, 715, 755],
          ]);
          wash(94, 0xe79742, 0xffcc6c, [
            [74, 715, 755],
            [98, 714, 755],
          ]);
        } else {
          tree(-98, 699, 0.74, 87);
          tree(-232, 678, 1.04, 90);
          tree(225, 680, 0.84, 89);
        }
        // A sunlit bend in the gap between the two banks.
        if (!town) {
          let path;
          for (const [h, u, w] of [
            [630, 36, 54],
            [654, 78, 43],
            [673, 87, 34],
            [690, 74, 25],
            [711, 23, 17],
            [725, 16, 10],
            [741, 52, 2],
          ]) {
            const row = [ink(u - w, h, 92, 0xe49a48), ink(u + w, h, 92, 0xffce73)];
            if (path) band(path, row, false);
            path = row;
          }
        }
        wash(96, deep, pine, [
          [-369, 698, 699],
          [-289, 662, 709],
          [-205, 644, 735],
          [-132, 636, 731],
          [-44, 632, 693],
          [21, 638, 666],
          [55, 658, 659],
        ]);
        wash(96, pine, 0x578d44, [
          [78, 631, 632],
          [114, 644, 685],
          [177, 651, 715],
          [258, 666, 735],
          [305, 678, 724],
          [369, 701, 702],
        ]);
      }
    }

    // Folded copper pans. Sweep across the roof, curling up at each
    // standing seam and turning the drip edge back under the eave.
    const profile = [
      [-0.12, 1.025, -1, 0x243039],
      [-0.12, 1.068, -0.7, 0x235259],
      [-0.052, 1.109, -0.22, 0x509b92],
      [-0.033, 1.112, 0.13, 0x6ab39e],
      [-0.022, 1.099, 1.2, 0x224c56],
      [-0.013, 1.098, 0.38, 0x387879],
      [0.054, 1.072, 0.55, 0x327a78],
      [0.114, 1.052, 0.23, 0x286164],
      [0.121, 1.041, 1, 0x529487],
      [0.119, 1.021, 4, 0x183846],
      [0.092, 1.014, 9, 0x302632],
    ];
    prev = null;
    for (const [u, lift, tint] of [
      [-0.515, 0, 0.72],
      [-0.487, 0.009, 1],
      [-0.468, 0, 0.78],
      [-0.306, -0.006, 1.06],
      [-0.198, 0, 0.93],
      [-0.184, 0.012, 1.26],
      [-0.168, 0.012, 0.95],
      [-0.157, 0, 0.47],
      [0.021, -0.004, 1],
      [0.15, 0, 0.91],
      [0.164, 0.012, 1.23],
      [0.18, 0.012, 0.95],
      [0.191, 0, 0.46],
      [0.339, -0.006, 0.97],
      [0.468, 0, 0.79],
      [0.487, 0.009, 1],
      [0.515, 0, 0.69],
    ]) {
      const end = Math.abs(u) >= 0.487;
      const row = profile.map(([d, h, n, c], i) =>
        vertex(
          u,
          h + lift,
          d,
          color(
            end
              ? [
                  0x412831, 0x784532, 0xd09859, 0xe2ad62, 0x894124, 0xb67036, 0xb57542, 0xa86936, 0xd6954c,
                  0x683829, 0x39242c,
                ][i]
              : c,
          ).multiplyScalar(tint),
          lift > 0 ? -0.65 : 0,
          i === 10 ? -1 : 1,
          n,
        ),
      );
      if (prev) band(prev, row);
      if (Math.abs(u) === 0.515)
        fan(u > 0 ? row : [...row].reverse(), vertex(u, 1.052, 0, 0x79432d, u, 0, 0));
      prev = row;
    }
  }
  function flower(x, z, c = 0xffecbb) {
    const b = batch(x, z, 6),
      start = b.count,
      tint = color(c),
      y = 0.127 + random() * 0.09;
    const stem = color(0x5a9030),
      gold = color(0xf9ad22);
    b.point(x - 0.012, 0, z, stem);
    b.point(x + 0.012, 0, z, stem);
    b.point(x, y, z, stem, 1);
    b.indices.push(start, start + 1, start + 2);
    const k = b.count;
    b.point(x, y + 0.016, z, gold, 1);
    for (let i = 0; i < 6; i++) {
      const t = (i * PI) / 3,
        ox = cos(t),
        oz = sin(t),
        n = b.count;
      b.point(x + 0.026 * ox, y + 0.012, z + 0.026 * oz, gold, 1);
      b.point(x + 0.05 * ox - 0.03 * oz, y + 0.01, z + 0.05 * oz + 0.03 * ox, tint, 1);
      b.point(x + 0.082 * ox, y + 0.022, z + 0.082 * oz, tint, 1);
      b.point(x + 0.05 * ox + 0.03 * oz, y + 0.01, z + 0.05 * oz - 0.03 * ox, tint, 1);
      b.indices.push(n, n + 1, n + 2, n, n + 2, n + 3, k, n, k + 1 + ((i + 1) % 6) * 4);
    }
  }
  function path(nodes, radius = 0.72) {
    for (let i = 1; i < nodes.length; i++) {
      const [x, z] = nodes[i - 1],
        [u, v] = nodes[i];
      paths.push({ x, z, a: u - x, b: v - z, radius });
    }
  }
  // Local units let the door plaque carry the same enamel as the eaves.
  function serviceIcon(x, y, z, r, clinic) {
    const icon = new T.Group();
    icon.position.set(x, y, z);
    icon.scale.setScalar(r);
    root.add(icon);
    if (clinic) {
      const heart = new T.Shape();
      heart.moveTo(0, 0.42);
      heart.bezierCurveTo(-0.44, 1.14, -1.36, 0.52, -0.74, -0.21);
      heart.quadraticCurveTo(-0.49, -0.53, 0, -0.91);
      heart.quadraticCurveTo(0.49, -0.53, 0.74, -0.21);
      heart.bezierCurveTo(1.36, 0.52, 0.44, 1.14, 0, 0.42);
      const enamel = new T.ExtrudeGeometry(heart, {
        depth: 0.11,
        bevelSize: 0.046,
        bevelThickness: 0.054,
        bevelSegments: 2,
        curveSegments: 6,
      });
      add(enamel, 0xef5146, 0, 0, 0, icon);
      const glint = add(new T.SphereGeometry(1, 12, 8), 0xfff1ce, -0.55, 0.49, 0.166, icon);
      glint.scale.set(0.154, 0.068, 0.037);
      glint.rotation.z = 0.47;
    } else {
      // Curved leather handle, folded teal flap and a brass catch.
      add(new T.TorusGeometry(0.39, 0.104, 8, 20, PI), 0x92502e, 0, 0.33, 0.07, icon);
      timber(0x195779, 0, -0.17, 0.07, 1.48, 1.04, 0.22, 0.11, icon);
      timber(0x239793, 0, 0.083, 0.16, 1.49, 0.54, 0.18, 0.09, icon);
      timber(0xffba49, 0, -0.17, 0.26, 0.3, 0.32, 0.1, 0.05, icon);
    }
  }
  function house(x, z, kind = "home") {
    buildings.push([x, z]);
    if (kind === "home") {
      const side = map.solid(x - 2, z) ? 1 : -1;
      instance(
        "cottage" + side,
        () => {
          const model = cot.clone();
          model.scale.set(side * 0.76, 0.8, 0.67);
          model.position.set(-side * 0.76, 0, 0);
          for (let part of model.children) {
            part.visible = part.name !== (side === 1 ? "gallery" : "swallow");
            if (side < 0 && part.name === "clay") {
              part.geometry = part.geometry.clone();
              const c = part.geometry.attributes.color;
              for (let i = 0; i < c.count; i++) {
                const v = c.getX(i);
                c.setXYZ(i, 0.18 * v, 0.542 * v, 0.61 * v);
              }
            }
          }
          const b = new Batch(0, 0);
          bake(model, b);
          return [b];
        },
        x,
        z,
        0,
        1,
      );
      return;
    }
    // Curved enamel eaves and a sunlit entrance bay carry a readable
    // silhouette from the fixed camera, even before the door comes into view.
    const red = kind === "center",
      enamel = red ? 0xda3c39 : 0x2594bf,
      shade = red ? 0x833447 : 0x1a557b;
    const cream = 0xfff1ce,
      outline = 0x374655,
      sky = 0x98e3db;
    const center = x + 0.48;
    const box = (c, dx, y, dz, w, h, d, r) => timber(c, center + dx, y, z + dz, w, h, d, r);
    // Chamfered plinth and warm sandstone steps tie the bay to the
    // broken paving. The paving stops short of the walkable lane.
    box(0x84504a, 0, 0.064, -1.13, 3.99, 0.192, 2.95, 0.066);
    for (let i = 0; i < 12; i++) {
      const px = (i - 5.5) * 0.318;
      box(i % 3 ? 0xdeaf85 : 0xf2ce97, px, 0.038, 0.39, 0.306, 0.085, 0.371, 0.036);
    }
    box(0x97634c, -0.48, 0.039, 0.621, 1.46, 0.087, 0.503);
    box(0xdbb68a, -0.48, 0.084, 0.602, 1.434, 0.077, 0.469);
    for (let i = 0; i < 3; i++) box(0xffdb96, -0.48, 0.142, 0.516 + i * 0.063, 1.26, 0.041, 0.033, 0.015);
    box(cream, 0, 1.05, -1.18, 3.79, 2.1, 2.7, 0.19);
    box(shade, 0, 0.28, -1.17, 3.85, 0.39, 2.78, 0.09);
    box(outline, 0, 2.1, -1.18, 4.05, 0.34, 3.04, 0.15);
    box(enamel, 0, 2.38, -1.18, 4.16, 0.59, 3.13, 0.28);
    box(cream, 0, 2.4, -1.18, 4.18, 0.064, 3.16, 0.025);
    for (let i = 0; i < 4; i++)
      box(enamel, 0, 2.62 + i * 0.098, -1.18, 3.72 - i * 0.43, 0.19, 2.72 - i * 0.29, 0.089);
    // Inlaid skylight, curved gutters and hand-set ceramic ribs.
    const bronze = 0xac7440;
    box(shade, 0, 2.98, -1.18, 1.44, 0.18, 0.962, 0.09);
    for (let i = 0; i < 5; i++)
      box(i % 2 ? 0x80c7cc : 0x77bac6, (i - 2) * 0.261, 3.071, -1.18, 0.236, 0.066, 0.78, 0.025);
    for (let i of [-1, 1]) {
      box(cream, i * 1.661, 2.681, -1.18, 0.055, 0.126, 1.954);
      for (let j = 0; j < 5; j++) box(shade, i * 1.618, 2.715, -1.86 + j * 0.34, 0.224, 0.09, 0.086);
    }
    for (let i = 0; i < 14; i++)
      box(i % 2 ? shade : bronze, -1.742 + i * 0.268, 2.189, 0.356, 0.184, 0.05, 0.055);
    for (const dx of [-1.41, 0.48, 1.21]) {
      box(outline, dx, 1.25, 0.181, 0.65, 1.27, 0.11);
      box(sky, dx, 1.25, 0.238, 0.536, 1.11, 0.06);
      box(0x519eb0, dx, 1.58, 0.271, 0.503, 0.42, 0.026);
      box(cream, dx, 1.25, 0.282, 0.037, 1.12, 0.064);
      box(0x80473a, dx, 0.592, 0.375, 0.648, 0.211, 0.28);
      box(0xb76542, dx, 0.667, 0.375, 0.705, 0.084, 0.314);
      for (let j = 0; j < 8; j++) {
        const px = center + dx + (j - 3.5) * 0.075,
          pz = z + 0.392 + 0.043 * sin(j * 2.3);
        const leaf = add(new T.IcosahedronGeometry(0.094, 1), j % 2 ? 0x41764b : 0x659449, px, 0.742, pz);
        leaf.scale.y = 0.8;
        add(new T.IcosahedronGeometry(0.047, 1), j % 3 === 0 ? 0xff9966 : 0xfff9ba, px, 0.811, pz + 0.03);
      }
      box(cream, dx, 1.41, 0.28, 0.57, 0.048, 0.07);
      box(cream, dx, 0.627, 0.238, 0.728, 0.093, 0.18);
    }
    box(cream, -0.48, 1.098, 0.225, 1.17, 2.14, 0.3);
    box(outline, -0.48, 0.952, 0.39, 1.02, 1.86, 0.086);
    for (const dx of [-0.71, -0.25]) {
      box(0x30617b, dx, 0.913, 0.445, 0.427, 1.77, 0.057);
      box(0xffdc8c, dx, 1.37, 0.482, 0.369, 0.64, 0.039);
    }
    box(cream, -0.48, 0.116, 0.493, 1.23, 0.112, 0.526);
    for (let dx of [-0.59, -0.37]) box(0xffd9a1, dx, 0.89, 0.497, 0.044, 0.36, 0.048);
    for (let j = 0; j < 8; j++)
      box(
        j % 2 ? 0x437d85 : 0x376c7c,
        -0.77 + (j % 4) * 0.191,
        0.41 + (j >> 2) * 0.26,
        0.478,
        0.135,
        0.206,
        0.037,
      );

    box(enamel, -0.48, 1.985, 0.416, 1.37, 0.184, 0.62);
    const bezel = [
      [0.468, outline, 0.367],
      [0.426, 0xffba49, 0.411],
      [0.372, cream, 0.449],
    ];
    for (const [r, col, dz] of bezel) {
      add(new T.CylinderGeometry(r, r, 0.102, 40), col, x, 2.51, z + dz).rotation.x = PI / 2;
    }
    serviceIcon(x, 2.51, z + 0.506, 0.312, red);
    for (let j = 0; j < 9; j++)
      box(j % 2 ? cream : enamel, 0.201 + j * 0.174, 2.065, 0.356, 0.176, 0.074, 0.5).rotation.x = 0.36;
  }
  const tintA = color(0x8fc752),
    tintB = color(0xb0d751),
    tintC = color(0x6ba750),
    dirt = color(0xe8bd74);
  function field(x, z) {
    let road = 10;
    for (const { x: u, z: v, a, b, radius } of paths) {
      const t = T.MathUtils.clamp(((x - u) * a + (z - v) * b) / (a * a + b * b || 1), 0, 1);
      road = Math.min(road, hypot(x - u - a * t, z - v - b * t) - radius);
    }
    const edge = road + 0.078 * sin(z * 11 + x * 4) + 0.063 * cos(z * 4 + x * 7.7);
    const lane = smooth(edge, -0.11, 0.17);
    const wash = 0.5 + 0.34 * cos(x * 2.34 + z * 1.97) * sin(z * 2.5 - x) + 0.13 * sin(x * 7.6 + z * 8.12);
    const h = map.tile(Math.round(x), Math.round(z)) === 13;
    const pigment = tintA
      .clone()
      .lerp(tintB, wash)
      .lerp(tintC, h ? 0.84 : 0.25 - 0.19 * cos(z * 1.25 - x * 0.8));
    let ambient = 1;
    for (const [dx, dz] of buildings) {
      const d = hypot(
        Math.max(0, Math.abs(x - dx - 0.36) - 1.82),
        Math.max(0, Math.abs(z - dz + 1.13) - 1.47),
      );
      ambient = Math.min(ambient, 0.39 + 0.61 * smooth(d, 0, 0.65));
    }
    return {
      base: pigment.lerp(dirt, 1 - lane).multiplyScalar(ambient * (0.88 + 0.17 * wash + 0.11 * random())),
      lane,
      h,
      edge,
    };
  }
  function terrain() {
    const shallows = color(0x369caa);
    // Seas, caves in the open and the sea floor have no wood to carry on.
    const land = wooded() ? borderland(map, root, T) : null;
    for (let z = -13; z < height + 11; z++) {
      for (let x = -13; x < width + 13; x++) {
        const apron = x < 0 || z < 0 || x >= width || z >= height;
        // The authored water surface has its own tide and high-water line.
        // Keep a submerged underlay at the edges, without meadow foliage
        // poking through the channel on low wave frames.
        const wet = !apron && (map.wet ?? map.water)(x, z);
        const floorMesh = batch(x, z, 1),
          N = apron || wet ? 1 : 7,
          first = floorMesh.count;
        for (let j = 0; j <= N; j++)
          for (let i = 0; i <= N; i++) {
            const u = x + i / N - 0.5,
              v = z + j / N - 0.5;
            const { base } = field(u, v);
            if (apron && land) continue;
            floorMesh.point(u, apron || wet ? -0.068 : (map.bank?.(u, v) ?? 0), v, wet ? shallows : base);
            if (i && j) {
              const m = first + j * (N + 1) + i;
              floorMesh.indices.push(m, m - 1, m - N - 2, m, m - N - 2, m - N - 1);
            }
          }
        if (apron || wet) continue;
        const tall = map.tile(x, z) === 13,
          tufts = tall ? 48 : map.solid(x, z) ? 19 : 46;
        const patch = batch(x, z, 6);
        for (let k = 0; k < tufts; k++) {
          const u = x - 0.5 + random(),
            v = z - 0.5 + random();
          if (map.bank?.(u, v) < 0) continue;
          const { base, lane, edge } = field(u, v);
          if (!tall && lane < 0.43 + random() * 0.48) {
            if (edge < -0.18 && random() < 0.112) {
              const j = patch.count,
                size = 0.027 + 0.071 * random(),
                t = base.multiplyScalar(0.72 + random() * 0.59);
              patch.point(u - size, 0.006, v, t);
              patch.point(u, 0.006, v + 0.55 * size, t);
              patch.point(u + size, 0.006, v + 0.19 * size, t);
              patch.point(u + size * 0.3, 0.006, v - 0.69 * size, t);
              patch.indices.push(j, j + 1, j + 2, j, j + 2, j + 3);
            }
            continue;
          }
          const h = tall ? 0.27 + random() * 0.21 : 0.061 + random() * 0.136;
          const shade = base.clone().multiplyScalar(tall ? 0.34 : 0.4),
            tip = base.clone().multiplyScalar(0.87 + random() * 0.51);
          if (tall) tip.lerp(tintB, 0.18);
          const mid = tip.clone().lerp(shade, 0.43);
          for (let f = 0; f < (tall ? 5 : 3); f++) {
            const a = 2.39 * f + random() * 1.6,
              d = cos(a),
              e = sin(a);
            const len = h * (0.7 + 0.5 * random()),
              w = tall ? 0.048 : 0.032,
              j = patch.count;
            const curl = len * (0.27 + 0.37 * random());
            for (let side of [-1, 1]) patch.point(u - side * e * w, -0.004, v + side * d * w, shade);
            for (let side of [-1, 1])
              patch.point(
                u + d * curl * 0.26 - side * e * w * 0.68,
                len * 0.54,
                v + e * curl * 0.26 + side * d * w * 0.68,
                mid,
                0.32,
              );
            patch.point(u + d * curl, len, v + e * curl, tip, 1);
            patch.indices.push(j, j + 1, j + 2, j + 2, j + 1, j + 3, j + 2, j + 3, j + 4);
          }
        }
        if (!tall && !map.solid(x, z) && random() < 0.17) {
          for (let f = 0; f < 7; f++) {
            const u = x + random() * 0.86 - 0.43,
              v = z + random() * 0.86 - 0.43;
            if (field(u, v).edge > 0.18 && !(map.bank?.(u, v) < 0))
              flower(u, v, random() < 0.23 ? 0xffb536 : 0xfff6de);
          }
        }
      }
    }
    return land;
  }
  // Runs last and with its own dice, so the map itself comes out as before.
  function beyond(land) {
    let own = 4177 + map.group * 271 + map.number * 7907;
    const next = () => (own = (own * 16807) % 2147483647) / 2147483647,
      rand = (a = 0, b = 1) => a + (b - a) * next();
    slopes(land, {
      instance,
      Batch,
      material: 1,
      point(g, lx, y, lz, u, v, n) {
        const shade = 0.72 + 0.28 * n.y + 0.2 * n.x;
        g.point(lx, y, lz, field(u, v).base.multiplyScalar(shade), 0, n.x, n.y, n.z);
      },
    });
    const near = [...trunks];
    for (const { x, z, kind, step, scale } of land.woods(rand, (u, v) => field(u, v).edge > 1.3)) {
      if (near.some(([u, v]) => hypot(x - u, z - v) < 1.7)) continue;
      near.push([x, z]);
      if (kind === "stone") {
        if (!step) boulder(x, z, 0.8 * scale);
        continue;
      }
      instance(
        "far:" + kind + "," + step,
        () => lifted(farPlant(bloom, Batch, leaves, rand, crowns[kind]), step),
        x,
        z,
        rand(0, 6.28),
        scale,
      );
    }
    // The meadow runs on down the near slope, in looser and longer grass.
    for (let z = height; z < height + 9; z++)
      for (let x = -6; x < width + 6; x++) {
        if (
          !land.mine(x, z) ||
          (land.taken(x, z) && !land.level(x, z)) ||
          (land.wet(x, z) && land.away(x, z) < 9)
        )
          continue;
        const patch = batch(x, z, 6),
          y = (u, v) => (land.level(x, z) ? 0 : land.lie(u, v));
        for (let k = 0; k < 10; k++) {
          const u = x + rand(-0.5, 0.5),
            v = z + rand(-0.5, 0.5),
            { base, edge } = field(u, v);
          if (edge < 0.2 || near.some(([a, b]) => hypot(u - a, v - b) < 0.9)) continue;
          const foot = y(u, v) - 0.01,
            h = rand(0.14, 0.34),
            shade = base.clone().multiplyScalar(0.42),
            tip = base.clone().multiplyScalar(rand(0.9, 1.35)),
            mid = tip.clone().lerp(shade, 0.43);
          for (let f = 0; f < 4; f++) {
            const a = 1.57 * f + rand(0, 1.4),
              d = cos(a),
              e = sin(a),
              len = h * rand(0.7, 1.2),
              w = 0.05,
              curl = len * rand(0.3, 0.66),
              q = patch.count;
            for (const side of [-1, 1]) patch.point(u - side * e * w, foot, v + side * d * w, shade);
            for (const side of [-1, 1])
              patch.point(
                u + d * curl * 0.26 - side * e * w * 0.7,
                foot + len * 0.54,
                v + e * curl * 0.26 + side * d * w * 0.7,
                mid,
                0.32,
              );
            patch.point(u + d * curl, foot + len, v + e * curl, tip, 1);
            patch.indices.push(q, q + 1, q + 2, q + 2, q + 1, q + 3, q + 2, q + 3, q + 4);
          }
        }
      }
  }
  const brush = {
    T,
    cottage: cot,
    root,
    map,
    random,
    tree,
    flower,
    boulder,
    sign,
    path,
    house,
    serviceIcon,
    buildings,
    terrain,
  };
  // Converted maps draw the same layout with the shared foliage of flora.mjs.
  if (floraMaps.has(map.key)) return upgradeFlora(brush, { batch, instance, Batch }, paths);
  // Many maps put their own ground in place of terrain(). Whoever draws it,
  // the joins and the land beyond the map come last.
  let ground = terrain,
    depth = 0,
    done = false;
  Object.defineProperty(brush, "terrain", {
    set(own) {
      ground = own;
    },
    // A map that wraps the shared ground reads it here before replacing it.
    get: () => {
      const draw = ground;
      return () => {
        depth++;
        const shared = draw();
        if (--depth || done) return shared;
        done = true;
        meet(map, root, floors, T, {
          grass: tintA.clone().lerp(tintB, 0.5).lerp(tintC, 0.25),
          soil: dirt.clone(),
        });
        const land = draw === terrain ? shared : wooded() ? borderland(map, root, T) : null;
        if (land) beyond(land);
      };
    },
  });
  return brush;
}
