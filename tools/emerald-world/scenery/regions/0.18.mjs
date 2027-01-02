import { aside } from "../ledgeLand.mjs";
// Route 103. Keep items and cut trees out of the permanent scenery.
export const name = "Route 103";
export const actors = {
  1: 2,
  2: 7,
  3: 4,
  4: 1,
  5: 1,
  6: 2,
  10: 3,
  11: 8,
  12: 2,
  16: 3,
  17: 2,
  18: 4,
  19: 3,
};

// Water, beach and banks are drawn by shoreline.mjs.
export const shore = {
  kind: "beach",
  beyond: (x, z) =>
    z < 0 ? z > -7.5 - 1.7 * Math.sin(x * 0.43) - 0.9 * Math.sin(x * 0.97) && x > 23 && x < 45 : undefined,
};

export default function route103({ T, root, map, random, tree, path, sign, flower }, lay) {
  const { sin, cos, PI, floor, abs, min, max } = Math;
  const tau = PI * 2,
    jitter = (n) => (random() - 0.5) * n;
  const tint = (c, s) => new T.Color(c).multiplyScalar(s);
  const mix = (a, b, t) => new T.Color(a).lerp(new T.Color(b), t);
  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.89 });
  const positions = [],
    colors = [],
    indices = [];
  function vertex(x, y, z, c) {
    const color = c.isColor ? c : new T.Color(c);
    colors.push(color.r, color.g, color.b);
    return positions.push(x, y, z) / 3 - 1;
  }
  function quad(a, b, c, d) {
    indices.push(a, b, c, a, c, d);
  }
  function finish(name) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    g.setIndex(indices.slice());
    g.computeVertexNormals();
    const mesh = new T.Mesh(g, material);
    mesh.name = name;
    root.add(mesh);
    positions.length = colors.length = indices.length = 0;
  }

  // Uneven horizontal contours, with the same fractures through successive strata.
  function form(x, y, z, w, h, d, rows, n = 8, rough = 0.1, lean = 0) {
    const phase = random() * tau;
    const rim = Array.from({ length: n }, (_, i) => {
      const a = phase + (i * tau) / n,
        r = 1 + jitter(rough);
      return [r * cos(a), r * sin(a), jitter(rough * 0.42), 1 + jitter(rough)];
    });
    let prev;
    for (const [v, s, c] of rows) {
      const ring = rim.map(([u, t, b, l]) =>
        vertex(x + w * s * u + lean * v, y + h * (v + b * s), z + d * s * t, tint(c, l)),
      );
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        if (prev) quad(prev[i], ring[i], ring[j], prev[j]);
      }
      prev = ring;
    }
    const [v, , c] = rows.at(-1);
    const top = vertex(x + lean, y + h * (v + 0.035), z, c);
    for (let i = 0; i < n; i++) indices.push(prev[i], top, prev[(i + 1) % n]);
  }
  function bud(x, y, z, w, h, d, c, n = 6) {
    form(
      x,
      y - h,
      z,
      w,
      h * 2,
      d,
      [
        [0, 0.32, tint(c, 0.48)],
        [0.45, 1, c],
        [0.88, 0.64, tint(c, 1.18)],
      ],
      n,
    );
  }
  function leaf(x, y, z, a, r, h, w, c) {
    const u = cos(a),
      v = sin(a);
    const base = vertex(x, y, z, tint(c, 0.42));
    const tip = vertex(x + r * u, y + h, z + r * v, mix(c, 0xffee89, 0.24));
    const side = (t) => vertex(x + r * u * 0.42 - t * v, y + h * 0.71, z + r * v * 0.42 + t * u, c);
    const mid = vertex(x + r * u * 0.45, y + h * 0.71 + w * 0.56, z + r * v * 0.45, tint(c, 1.14));
    const l = side(w),
      b = side(-w);
    indices.push(base, l, mid, l, tip, mid, mid, tip, b, base, mid, b);
  }
  function fern(x, y, z, s, n = 8, c = 0x76bf46) {
    for (let i = 0; i < n; i++) {
      const k = random();
      leaf(
        x,
        y,
        z,
        (tau * i) / n + jitter(0.45),
        s * (0.24 + 0.76 * k),
        s * (1 - 0.61 * k),
        s * 0.17,
        tint(c, 0.77 + random() * 0.45),
      );
    }
  }

  // Tidal channel. Reef metatiles include both walkable water and solid outcrops.
  function water(x, z) {
    const id = map.tile(x, max(0, min(map.height - 1, z)));
    return id >= 0x150 && id <= 0x19a;
  }
  function stone(x, y, z, w, h, d) {
    const c = mix(0x585878, 0xbe926f, random());
    form(
      x,
      y,
      z,
      w,
      h,
      d,
      [
        [0, 1, 0x39445c],
        [0.34, 0.98, tint(c, 0.7)],
        [0.81, 0.76, c],
        [0.97, 0.49, mix(c, 0xffdfac, 0.46)],
      ],
      7,
      0.29,
      jitter(w * 0.32),
    );
  }
  for (let z = 0; z < map.height; z++)
    for (let x = 22; x < 49; x++) {
      if (!water(x, z) || !map.solid(x, z)) continue;
      const rise = 0.75 + 0.32 * sin(1.36 * x + z) + random() * 0.47;
      lay.rock({
        x: x + jitter(0.31),
        z: z + jitter(0.28),
        h: 1.15 * rise,
        r: 0.56 + random() * 0.16,
        warm: 0.3,
        cap: rise > 1.13 ? 0.9 : 0,
      });
      if (random() < 0.6) lay.rock({ x: x - 0.33, z: z + 0.34, h: 0.5, r: 0.3, warm: 0.3 });
    }
  finish("Reef stacks and shell banks");

  // West meadow and two south-facing jump ledges.
  path(
    [
      [9.6, 22.5],
      [9.2, 18],
      [9.8, 15],
      [10.6, 14.5],
    ],
    0.69,
  );
  path(
    [
      [17.95, 11.4],
      [19, 10],
      [22.5, 10.4],
    ],
    0.69,
  );
  path(
    [
      [18.6, 10.4],
      [16, 9.6],
      [13, 10],
      [9.9, 9],
      [10.4, 6.1],
    ],
    0.57,
  );
  path(
    [
      [6.8, 3.65],
      [9.6, 3.8],
      [11, 4.2],
    ],
    0.52,
  );
  sign(11, 9);
  for (let z = 0; z < 22; z++)
    for (let x = 0; x < 26; x++) {
      const id = map.tile(x, z);
      if (id === 0x1d4 || id === 0x1d6) {
        const back = z > 0 && !map.solid(x, z - 1);
        tree(
          x + 0.5 + jitter(0.24),
          z + 0.56 + jitter(0.18),
          back ? 0.76 + random() * 0.1 : 0.92 + random() * 0.23,
        );
      }
      if ([0x87, 0x8d, 0x6f, 0xd5, 0xd6].includes(id))
        aside(id === 0x6f ? [] : [positions, colors, indices], () => {
          for (const s of [-1, 1]) {
            form(
              x + s * 0.25,
              0,
              z,
              0.425,
              0.44 + jitter(0.06),
              0.49,
              [
                [0, 1, 0x704538],
                [0.59, 0.97, 0xb0754a],
                [0.73, 1, 0xedbe70],
                [0.78, 1.04, 0x669c38],
                [0.98, 0.9, 0xb1d959],
              ],
              8,
              0.12,
            );
            fern(x + s * 0.25, 0.32, z - 0.12, 0.29, 7);
            stone(x + jitter(0.7), 0, z + 0.35, 0.17, 0.14, 0.14);
          }
        });
      if ([0xd, 0x1c6, 0x1c7].includes(id)) {
        for (let i = 0; i < 8; i++) {
          const a = x + jitter(0.99),
            b = z + jitter(0.99);
          fern(a, 0.016, b, 0.31 + random() * 0.26, 6, random() < 0.5 ? 0x55a547 : 0x85bf34);
        }
      }
    }
  for (const [x, z] of [
    [4.8, 3.2],
    [12.1, 4.2],
    [8.6, 8],
    [14.2, 7],
    [19, 8.1],
    [6.3, 13.6],
    [10.8, 15.7],
    [8.3, 19],
    [21, 12],
  ]) {
    fern(x, 0, z, 0.44);
    for (let i = 0; i < 7; i++)
      flower(x + jitter(1.22), z + jitter(0.76), [0xff815f, 0xffdf51, 0xfff3ca][i % 3]);
  }
  finish("Oldale meadow • grass fans and ochre ledges");

  // Sun-warmed basalt, with broken shelves and turf growing on the wet seams.
  function crag(x, z, w, h, d) {
    const c = mix(0x926761, 0xae8167, random());
    const cap = random() < 0.64;
    form(
      x,
      -0.04,
      z,
      w,
      h,
      d,
      [
        [0, 1, 0x574359],
        [0.18, 0.94, tint(c, 0.72)],
        [0.36, 0.91, c],
        [0.39, 0.84, tint(c, 0.52)],
        [0.43, 0.95, tint(c, 0.87)],
        [0.78, 0.86, c],
        [0.91, 0.77, mix(c, 0xffd58b, 0.42)],
        [0.94, 0.8, cap ? 0x599349 : 0xd39c70],
        [1, 0.63, cap ? 0xa6c956 : 0xebbc84],
      ],
      9,
      0.18,
      jitter(0.22),
    );
    if (cap) {
      fern(x, h - 0.09, z, 0.55, 9);
      for (let i = 0; i < 4; i++) {
        const u = x + jitter(w * 0.84);
        bud(u, h * 0.91 - 0.03, z + d * 0.52, 0.24, 0.18, 0.22, 0x79ab3e);
        if (random() < 0.4) leaf(u, h * 0.91 - 0.03, z + d * 0.55, 1.57, 0.32, -0.47, 0.09, 0x64ab52);
      }
    }
  }
  for (let x = 38; x <= 82; x += 1.55) {
    const edge = x < 40 ? 1 : x < 42 ? 3 : x < 44 ? 5 : x < 50 ? 6 : 4;
    crag(x, edge - 4, x < 39 ? 0.78 : 1.77, 3.5 + random() * 1.56, 3.65);
    if (x > 42 && random() < 0.65) tree(x, edge - 5.5, 1.4);
  }
  for (let x = 38; x < 80; x++) {
    let edge = -1;
    for (let z = 0; z <= 6; z++) {
      const id = map.tile(x, z);
      if ((id >= 0x71 && id <= 0xa9) || id === 0xce) edge = z;
    }
    if (edge < 0 || x === 45) continue;
    const portal = abs(x - 45) <= 1;
    crag(
      x,
      edge - (portal ? 1.23 : 0.74),
      portal ? 0.63 : 0.84,
      portal ? 2.85 : 1.68 + random() * 1.32,
      1.25,
    );
    if (!portal) {
      stone(x, 0.01, edge + 0.05, 0.51, 0.36 + random() * 0.5, 0.44);
      fern(x + 0.27, 0.04, edge + 0.29, 0.47);
    }
  }
  // A recessed throat behind the warp, with two staggered rings of voussoirs.
  form(45, -0.06, 5.18, 1.14, 2.45, 0.52, [
    [0, 1, 0x281e38],
    [0.56, 1, 0x16162c],
    [0.97, 0.74, 0x453553],
  ]);
  // Grade the floor into shadow at the mouth without covering the approach.
  for (let i = 0; i <= 8; i++) {
    const t = i / 8,
      z = 5.43 + t * 1.14,
      c = mix(0x201c32, 0xd3a878, t * t);
    const left = vertex(44.16, 0.042, z, c);
    vertex(45.84, 0.042, z, c);
    if (i) quad(left - 2, left, left + 1, left - 1);
  }
  // The mineral seam opens out into unequal fans at the two jambs.
  // A narrow shoulder breaks the light before each long, split point.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) stone(45 + side * 1.06, i * 0.46, 6, 0.49, 0.72, 0.61);
    fern(45 + side * 1.26, 0.03, 6.42, 0.64);
    const heights = side < 0 ? [0.35, 0.73, 0.49, 0.28] : [0.29, 0.46, 0.91, 0.58];
    for (let i = 0; i < 4; i++) {
      const h = heights[i] + jitter(0.08);
      const u = 45 + side * (0.76 + i * 0.157);
      form(
        u,
        -0.055,
        6.64 + jitter(0.14),
        0.146,
        h,
        0.138,
        [
          [0, 1, 0x493457],
          [0.27, 1, 0x6c4986],
          [0.72, 0.82, 0xb398dc],
          [0.76, 0.84, 0xdec1ec],
          [1, 0.065, 0xffecdc],
        ],
        5,
        0.12,
        side * (i - 1) * 0.102,
      );
    }
  }
  // Set the arch stones radially. The front edge is chamfered, with
  // a cool return inside the opening and a warmer band of exposed rock.
  for (let i = 0; i <= 10; i++) {
    const a = (PI * i) / 10,
      key = i === 5;
    // Match stone’s seven rim samples so the eastern woods keep their seed.
    const face = 6.58 + jitter(0.16),
      depth = 0.98 + random() * 0.21;
    const clay = mix(0x775661, 0xb0876c, random());
    const skew = jitter(0.09),
      split = random() * tau;
    const corners = [];
    for (const [r, t] of [
      [0.65, -0.16],
      [1.46, -0.16],
      [1.46, 0.16],
      [0.65, 0.16],
    ]) {
      const radius = r + jitter(0.08) + (key ? (r < 1 ? -0.045 : 0.14) : 0);
      const angle = t + jitter(0.015);
      corners.push([radius, angle, jitter(0.068), 1 + 0.08 * sin(r * 4 + t + split)]);
    }
    // Break each long outer face at a different point in the grain.
    const rim = [];
    for (let j = 0; j < 4; j++) {
      const p = corners[j],
        q = corners[(j + 1) % 4];
      rim.push(p);
      if (j === 3) continue;
      const k = 0.5 + jitter(0.22);
      rim.push([
        p[0] + k * (q[0] - p[0]) + jitter(0.085),
        p[1] + k * (q[1] - p[1]) + jitter(0.026),
        0.035 * sin(j + split),
        1 + 0.09 * cos(j + split),
      ]);
    }
    let prev;
    for (const [d, s, c] of [
      [-1, 1, 0x45394c],
      [-0.22, 1.05, clay],
      [-0.15, 1.02, mix(clay, 0xfbd09b, 0.36)],
      [0, 0.79, key ? 0xd89c69 : clay],
    ]) {
      const ring = rim.map(([r, t, b, l]) => {
        const angle = a + t * s + skew * d,
          radius = 1.04 + (r - 1.04) * s;
        return vertex(
          45 + radius * cos(angle),
          1.32 + radius * sin(angle),
          face + d * depth + b,
          tint(c, l * (r < 0.8 ? 0.68 : 1)),
        );
      });
      if (prev)
        ring.forEach((q, j) => {
          const k = (j + 1) % ring.length;
          quad(prev[j], prev[k], ring[k], q);
        });
      prev = ring;
    }
    const centre = vertex(45 + 1.05 * cos(a), 1.32 + 1.05 * sin(a), face + 0.07, key ? 0xffd598 : clay);
    prev.forEach((q, j) => indices.push(q, prev[(j + 1) % prev.length], centre));
  }
  fern(45.3, 2.56, 6.31, 0.55);
  // Leafy runners spill from the stone joints, clear of the throat.
  function runner(x, y, length, lean) {
    let prev;
    for (let i = 0; i <= length; i++) {
      const t = i / length,
        u = x + lean * t + 0.043 * sin(i * 1.5);
      const h = y - 0.117 * i,
        v = 6.26 + 0.46 * sin((min(1, t * 2) * PI) / 2);
      const left = vertex(u - 0.018, h, v, 0x44683c);
      vertex(u + 0.018, h, v, 0x91ac42);
      if (i) quad(prev, left, left + 1, prev + 1);
      const side = i % 2 ? 1 : -1;
      leaf(
        u,
        h,
        v,
        side > 0 ? 0.44 : 2.7,
        0.23 - 0.13 * t,
        -0.19 + 0.06 * t,
        0.096 - 0.042 * t,
        i % 3 ? 0x549957 : 0x90ba48,
      );
      prev = left;
    }
  }
  runner(44.12, 2.21, 8, -0.23);
  runner(44.26, 2.3, 5, 0.08);
  runner(46.12, 1.96, 4, 0.14);
  path(
    [
      [45, 6],
      [45.4, 7.2],
      [48.5, 7.5],
      [49.55, 9.8],
      [52, 11],
      [57, 12.5],
      [63, 12.6],
      [72, 12.4],
      [77, 10],
      [81, 9.5],
    ],
    0.91,
  );
  path(
    [
      [49.45, 8.2],
      [49.95, 5.3],
      [53.5, 5.06],
      [56.8, 5.2],
      [57.55, 6.35],
      [60.8, 6.5],
    ],
    0.41,
  );
  for (let i = 0; i < 120; i++) {
    const x = 50 + random() * 29,
      z = (x < 57 ? 10.5 + (x - 50) * 0.29 : x < 72 ? 12.55 : 12.55 - (x - 72) * 0.48) + jitter(1.42);
    if (!map.solid(Math.round(x), Math.round(z))) {
      const r = 0.033 + random() * 0.084;
      bud(x, 0.024, z, r, 0.024, r * 0.6, random() < 0.5 ? 0xffe3a3 : 0xd9a768, 5);
    }
  }
  finish("Altering Cave • amethyst and basalt");

  // Cheri, Leppa, Cheri. Low crowns keep the berry interaction tiles visible.
  for (let x = 58; x <= 60; x++) {
    const apple = x === 59;
    bud(x, 0.018, 5, 0.68, 0.083, 0.46, 0xa66b44, 12);
    form(
      x,
      0.06,
      5,
      0.092,
      0.66,
      0.083,
      [
        [0, 1, 0x73432c],
        [1, 0.64, 0xb27135],
      ],
      6,
    );
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4,
        u = x + 0.25 * cos(a),
        v = 5 + 0.25 * sin(a),
        y = 0.59 + i * 0.054;
      bud(u, y, v, 0.24, 0.195, 0.225, apple ? 0x45974e : 0x76ac32);
      leaf(u, y + 0.08, v, a, 0.28, 0.15, 0.087, 0xb5d848);
      for (let j = 0; j < (apple ? 1 : 2); j++) {
        const r = apple ? 0.103 : 0.077;
        bud(
          x + 0.427 * cos(a) + j * 0.107,
          y - 0.079 + j * 0.035,
          5 + 0.427 * sin(a),
          r,
          r * 1.16,
          r,
          apple ? 0xffac38 : 0xf44243,
          8,
        );
      }
    }
  }
  for (let i = 0; i < 13; i++) stone(57.57 + i * 0.24, 0, 5.4 + jitter(0.08), 0.16, 0.11, 0.12);
  finish("Berry garden");

  // Cut corridors are only one square wide. Keep the outer leaves low there.
  for (let z = 5; z < 22; z++)
    for (let x = 45; x < 80; x++) {
      const id = map.tile(x, z);
      if (![0xc6, 0xc7, 0x16, 0x17].includes(id) || !map.solid(x, z)) continue;
      const fringe =
        !map.solid(x, z - 1) || !map.solid(x, z + 1) || !map.solid(x - 1, z) || !map.solid(x + 1, z);
      const s = fringe ? 0.52 + random() * 0.35 : 0.82 + random() * 0.56;
      const cx = x + jitter(0.19),
        cz = z + jitter(0.19);
      const c = mix(0x238363, 0x83b841, 0.5 + 0.27 * sin(x * 0.84 + z) + jitter(0.38));
      form(
        cx,
        0,
        cz,
        0.76,
        s,
        0.74,
        [
          [0, 0.76, 0x175846],
          [0.43, 1, c],
          [0.83, 0.77, mix(c, 0xbedc55, 0.29)],
          [0.98, 0.4, mix(c, 0xffee75, 0.34)],
        ],
        7,
        0.24,
      );
      for (let i = 0; i < 3; i++) {
        const a = i * 2.1 + random();
        bud(
          cx + 0.39 * cos(a),
          s * 0.61,
          cz + 0.39 * sin(a),
          0.34,
          s * 0.39,
          0.34,
          tint(c, 0.9 + random() * 0.46),
          5,
        );
      }
      if (fringe) {
        fern(cx, s * 0.91, cz, 0.27 + random() * 0.22, 7, 0x91cb44);
        for (let j = 0; j < 5; j++) {
          const a = j * 1.26 + jitter(0.45);
          leaf(cx + 0.31 * cos(a), s * 0.62, cz + 0.31 * sin(a), a, 0.32, 0.18, 0.095, 0x7fc44b);
        }
        fern(x + 0.24, 0.035, z + 0.39, 0.36, 6);
        if (random() < 0.32)
          for (let i = 0; i < 4; i++)
            bud(
              x + jitter(0.57),
              s * 0.84 + jitter(0.12),
              z + 0.39 + jitter(0.19),
              0.063,
              0.068,
              0.061,
              0xffbc55,
              5,
            );
      } else if (z >= 18 && !(x % 2) && !(z % 2)) tree(x + jitter(0.45), z, 0.93 + random() * 0.25);
    }
  finish("Eastern thickets");
}
