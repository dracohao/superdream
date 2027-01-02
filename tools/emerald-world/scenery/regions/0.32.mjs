// Route 117 • Verdanturf's flower gardens, the two pools and the Day Care.
export const name = "Route 117";

// Town fallbacks only. Zero leaves the four paddock animals to live graphics.
// Plots 11–13, the two balls and the Cut tree are all removable field props.
export const actors = {
  1: 4,
  2: 3,
  3: 2,
  4: 0,
  5: 0,
  6: 0,
  7: 0,
  8: 7,
  9: 4,
  10: 8, // Dylan, Lydia, Isaac
  17: 4,
  18: 2,
  19: 1,
  20: 1, // Maria, Derek, Meg, Anna
  21: 1,
  22: 1,
  23: 1,
  24: 4, // Girl, Brandi, Aisha, Melina
};

// The pools and their banks are drawn by shoreline.mjs. Some trees stand over
// water cells, and the little pool inside the paddock is solid.
const pools = [
  0xa1, 0xb0, 0xb1, 0xb2, 0xb8, 0xba, 0xc2, 0xcc, 0x2d, 0xc8, 0xd0, 0xd1, 0xd2, 0xd8, 0xd9, 0xda,
];
export const shore = {
  kind: "lake",
  trim: false,
  beyond: () => false,
  water: (map) => (x, z) => pools.includes(map.tile(x, z)),
};

export default function route117({ T, root, map, random, tree, path, sign, flower, buildings }, coast) {
  const { sin, cos, PI, floor, round, ceil, min, max, abs, sqrt, hypot } = Math;
  const { lerp, smoothstep } = T.MathUtils;
  const tau = 2 * PI;
  const range = (a, b) => lerp(a, b, random());
  const jitter = (d) => range(-d, d);
  const pick = (list) => list[floor(random() * list.length)];
  const cream = 0xffefbd,
    honey = 0xffc04c,
    brass = 0xd78b36,
    apricot = 0xff9558;
  const spruce = 0x205357,
    teal = 0x208983,
    ink = 0x382b3b,
    bark = 0x653a32;
  const cedar = 0xab5736,
    oak = 0xd58648,
    butter = 0xffdb84;
  const white = 0xfffae1,
    rose = 0xff6678,
    coral = 0xff8462;
  const leafHues = [0x348348, 0x65a83a, 0x8ebc3c, 0xa9c94c];
  const paint = new Map();
  function color(c) {
    if (c.isColor) return c;
    if (!paint.has(c)) paint.set(c, new T.Color(c));
    return paint.get(c);
  }
  const mix = (a, b, f) => color(a).clone().lerp(color(b), f);

  // Share vertices inside each sculpt, and batch at the field's culling scale.
  const cells = new Map();
  function patch(x, z, ground = false) {
    const id = [floor((x + 0.5) / 5), floor((z + 0.5) / 5), +ground].join(",");
    if (!cells.has(id)) cells.set(id, { p: [], c: [], i: [], ground });
    return cells.get(id);
  }
  function vertex(g, x, y, z, hue, light = 1) {
    const c = color(hue);
    g.c.push(c.r * light, c.g * light, c.b * light);
    return g.p.push(x, y, z) / 3 - 1;
  }
  function quad(g, a, b, c, d) {
    g.i.push(a, b, c, a, c, d);
  }
  function join(g, a, b, n) {
    for (let j = 0; j < n; j++) {
      const k = (j + 1) % n;
      quad(g, a + j, b + j, b + k, a + k);
    }
  }
  function lid(g, a, n, top) {
    for (let j = 1; j < n - 1; j++) {
      if (top) g.i.push(a, a + j + 1, a + j);
      else g.i.push(a, a + j, a + j + 1);
    }
  }

  // Horizontal contours [height, radius, tint, exposure]. Carry the same
  // fissures through the layers of a rock or the lobes of a shrub.
  function form(x, y, z, w, h, d, rows, n = 8, rough = 0, lean = 0) {
    const g = patch(x, z),
      phase = 3.72 * x + 7.15 * z;
    let last;
    for (const [v, r, c, value = 1] of rows) {
      const start = g.p.length / 3;
      for (let i = 0; i < n; i++) {
        const a = (tau * i) / n + phase;
        const f = sin(3 * a + phase + v * 0.8) + 0.44 * cos(5 * a - phase);
        const l = r * (1 + rough * f);
        vertex(
          g,
          x + lean * v + w * l * cos(a),
          y + h * (v + rough * r * (0.54 * sin(a) + 0.29 * f)),
          z + d * l * sin(a),
          c,
          value * (1 + 0.06 * f),
        );
      }
      if (last !== undefined) join(g, last, start, n);
      else if (y > 0) lid(g, start, n, false);
      last = start;
    }
    lid(g, last, n, true);
  }
  function oval(x, y, z, w, h, d, c, n = 7) {
    form(
      x,
      y - h,
      z,
      w,
      h * 2,
      d,
      [
        [0, 0.38, c, 0.48],
        [0.42, 1, c, 0.8],
        [0.8, 0.83, c],
        [1, 0.34, c, 1.14],
      ],
      n,
    );
  }
  function stone(x, z, w, h, d, c, y = -0.018) {
    form(
      x,
      y,
      z,
      w,
      h,
      d,
      w < 0.17
        ? [
            [0, 1, c, 0.5],
            [1, 0.66, c, 1.06],
          ]
        : [
            [0, 0.95, c, 0.46],
            [0.52, 1, c, 0.73],
            [0.92, 0.72, c],
            [1, 0.42, c, 1.12],
          ],
      w < 0.17 ? 5 : 8,
      0.11,
      0.085 * w,
    );
  }

  // Chamfered rails and turned rods. Split the end grain from the sides.
  function beam(a, b, w, c, depth = 0, taper = 1, segments = 8) {
    const g = patch((a[0] + b[0]) / 2, (a[2] + b[2]) / 2);
    const t = new T.Vector3(...b).sub(new T.Vector3(...a)).normalize();
    const u = abs(t.z) > 0.99 ? new T.Vector3(1, 0, 0) : new T.Vector3(t.y, -t.x, 0).normalize();
    const v = u.clone().cross(t);
    const n = depth ? 8 : segments;
    const start = g.p.length / 3;
    const bevel = min(w, depth) * 0.18;
    for (const p of [a, b]) {
      const s = p === a ? 1 : taper;
      for (let j = 0; j < n; j++) {
        const angle = ((j + 0.5) * tau) / n;
        const l = cos(angle),
          m = sin(angle);
        const dx = s * (depth ? Math.sign(l) * (w * 0.5 - (abs(l) < 0.5 ? bevel : 0)) : w * l);
        const dz = s * (depth ? Math.sign(m) * (depth * 0.5 - (abs(m) < 0.5 ? bevel : 0)) : w * m);
        vertex(
          g,
          p[0] + dx * u.x + dz * v.x,
          p[1] + dx * u.y + dz * v.y,
          p[2] + dx * u.z + dz * v.z,
          c,
          0.92 + 0.13 * (l * u.y + m * v.y),
        );
      }
    }
    join(g, start, start + n, n);
    for (let j = 0; j < 2 * n; j++) {
      const i = 3 * (start + j);
      vertex(g, g.p[i], g.p[i + 1], g.p[i + 2], c, j < n ? 0.83 : 1.06);
    }
    lid(g, start + 2 * n, n, false);
    lid(g, start + 3 * n, n, true);
  }
  const board = (x, y, z, w, h, d, c) => beam([x, y - h / 2, z], [x, y + h / 2, z], w, c, d);
  const disc = (x, y, z, r, d, c, n = 16) => beam([x, y, z - d / 2], [x, y, z + d / 2], r, c, 0, 1, n);

  // Folded lance leaves with a high vein and a hooked tip.
  function leaf(x, y, z, a, len, rise, w, arch, c) {
    const g = patch(x, z),
      u = cos(a),
      v = sin(a);
    const p = (t, s, lift, k) =>
      vertex(g, x + len * t * u - s * w * v, y + rise * t + lift, z + len * t * v + s * w * u, c, k);
    const i = p(0, 0, 0, 0.35);
    p(0.48, -1, arch, 0.77);
    p(0.5, 0, arch + 0.55 * w, 1.18);
    p(0.48, 1, arch, 0.84);
    p(1, 0, 0, 1.26);
    g.i.push(i, i + 2, i + 1, i, i + 3, i + 2, i + 1, i + 2, i + 4, i + 2, i + 3, i + 4);
  }
  function rosette(x, y, z, r, n = 8, palette = leafHues) {
    const turn = tau * random();
    for (let k = 0; k < n; k++) {
      const t = k / n;
      leaf(
        x,
        y,
        z,
        turn + k * 2.4,
        r * (0.97 - 0.51 * t),
        r * (0.12 + 0.87 * t),
        r * range(0.13, 0.23),
        r * 0.32,
        pick(palette),
      );
    }
  }
  // Swept petal fans tilt toward the sun. The butter-coloured inner cup
  // and pollen dome stay legible even on the small flowers along the trail.
  function bloom(x, y, z, r, c, n = 6, tilt = 0.35, heart = 0xffad21) {
    const g = patch(x, z),
      turn = tau * random();
    const core = vertex(g, x, y + 0.37 * r, z + 0.18 * tilt * r, heart, 1.24);
    const edge = [];
    for (let i = 0; i < n; i++) {
      const a = turn + (tau * i) / n,
        u = cos(a),
        v = sin(a);
      const p = (len, side, lift, tint, power = 1) => {
        const dz = r * (len * v + side * u);
        return vertex(
          g,
          x + r * (len * u - side * v),
          y + r * lift - dz * tilt,
          z + dz * (1 - tilt * 0.24),
          tint,
          power,
        );
      };
      const w = 2.29 / n;
      const k = p(0.29, 0, 0.15, heart, 0.86);
      edge.push(k);
      p(0.69, -w, 0.19, c);
      p(0.75, 0, 0.07, c, 1.13);
      p(0.69, w, 0.21, c);
      p(range(0.94, 1.09), 0, range(0.23, 0.46), mix(c, white, 0.26), 1.12);
      g.i.push(k, k + 2, k + 1, k, k + 3, k + 2, k + 1, k + 2, k + 4, k + 2, k + 3, k + 4);
    }
    for (let j = 0; j < n; j++) g.i.push(core, edge[(j + 1) % n], edge[j]);
  }
  function daisy(x, z, r, h, c, n = 6) {
    const g = patch(x, z),
      dx = h * (0.1 + jitter(0.24)),
      dz = jitter(0.19) * h;
    const i = vertex(g, x - 0.015, 0, z, 0x30713e);
    vertex(g, x + 0.015, 0, z, 0x30713e);
    vertex(g, x + dx + 0.009, h, z + dz, 0x9aca42);
    vertex(g, x + dx - 0.009, h, z + dz, 0x92b52a);
    quad(g, i, i + 1, i + 2, i + 3);
    for (const s of [-1, 1])
      leaf(
        x + dx * 0.25,
        h * 0.25,
        z + dz * 0.25,
        (s < 0 ? PI : 0) + jitter(1.1),
        1.24 * r,
        h * range(0.15, 0.38),
        0.44 * r,
        0.4 * r,
        pick(leafHues),
      );
    bloom(x + dx, h, z + dz, r, c, n, range(0.13, 0.69));
  }

  const water = (x, z) => coast.out(x, z) > -0.25;
  const tracks = [];
  function lane(nodes, r) {
    path(nodes, r);
    for (let i = 1; i < nodes.length; i++) {
      const [x, z] = nodes[i - 1],
        dx = nodes[i][0] - x,
        dz = nodes[i][1] - z;
      const l = hypot(dx, dz),
        u = dx / l,
        v = dz / l;
      tracks.push({ x, z, l, u, v, r });
      // Rounded clusters of embedded gravel are densest just inside a bend.
      for (let j = 0; j < l * 2.3; j++) {
        const t = random() * l,
          side = pick([-1, 1]) * range(0.62, 1.04) * r;
        const a = x + u * t - v * side,
          b = z + v * t + u * side;
        for (let k = 0; k < 3; k++) {
          const X = a + jitter(0.2),
            Z = b + jitter(0.16);
          if (water(X, Z) || map.solid(round(X), round(Z))) continue;
          const s = range(0.053, 0.15) / (1 + k * 0.52);
          stone(
            X,
            Z,
            s,
            0.016 + s * 0.2,
            s * range(0.46, 0.83),
            pick([0xd6965e, 0xf4cb8a, 0xffda9a, 0xc68556]),
            -0.008,
          );
        }
      }
    }
  }
  function margin(x, z) {
    let d = 20;
    for (const a of tracks) {
      const u = x - a.x,
        v = z - a.z,
        t = max(0, min(a.l, u * a.u + v * a.v));
      d = min(d, hypot(u - t * a.u, v - t * a.v) - a.r);
    }
    return d;
  }
  // Soft turf at Verdanturf, a sand turn between the gardens and a narrow
  // saddle between the pools. Meet Mauville's centre line at z = 8.53.
  lane(
    [
      [-0.6, 10],
      [2.4, 10.25],
      [5.2, 9.89],
      [8.86, 10.08],
    ],
    0.55,
  );
  lane(
    [
      [8.66, 10.08],
      [12.18, 10.21],
      [15.03, 10.07],
      [16.41, 9.39],
      [16.99, 7.94],
      [18.15, 7.57],
      [21.53, 7.5],
    ],
    1.07,
  );
  lane(
    [
      [21.21, 7.46],
      [23.04, 7.75],
      [25.44, 8.42],
      [27.92, 9.38],
      [30.26, 9.81],
    ],
    0.61,
  );
  lane(
    [
      [28.77, 9.54],
      [31.73, 9.88],
      [34.15, 9.6],
      [36.09, 8.13],
      [37.66, 7.54],
      [42.57, 7.48],
      [47.98, 7.53],
      [50.71, 8.08],
      [53.6, 9.29],
    ],
    1.02,
  );
  lane(
    [
      [52.49, 9.04],
      [55.21, 8.75],
      [58, 8.4],
      [60.12, 8.53],
    ],
    0.85,
  );
  lane(
    [
      [31.27, 9.98],
      [33.81, 11.09],
      [34.61, 13.97],
      [35.84, 15.89],
      [37.67, 16.51],
      [42, 16.41],
      [47.98, 16.48],
      [49.67, 15.61],
      [50.74, 13.2],
      [51.3, 10.69],
      [52.49, 9.09],
    ],
    1.01,
  );
  lane(
    [
      [51, 5.2],
      [51, 6.38],
      [51.51, 8.49],
    ],
    0.8,
  );
  lane(
    [
      [47, 4.88],
      [47.04, 6.3],
      [46.63, 7.5],
    ],
    0.41,
  );
  lane(
    [
      [42.1, 14.14],
      [42.29, 15.15],
      [42.12, 16.36],
    ],
    0.4,
  );

  const depth = (x, z) => coast.out(x, z);
  function ripple(x, z, w, d, start, arc, c) {
    const g = patch(x, z, true);
    for (let i = 0; i <= 9; i++) {
      const a = start + (arc * i) / 9,
        dw = 0.003 + 0.023 * sin((PI * i) / 9);
      const k = vertex(g, x + w * cos(a), 0.0, z + (d + dw) * sin(a), c);
      vertex(g, x + (w - 0.02) * cos(a), 0.0, z + (d - dw) * sin(a), c);
      if (i) quad(g, k - 2, k, k + 1, k - 1);
    }
  }
  for (const [x, z] of [
    [22.48, 3.8],
    [26.12, 1.15],
    [28.92, 6.66],
    [29.93, 4.18],
    [20.14, 11.57],
    [22.2, 15.59],
    [24.81, 13.29],
    [26.55, 16.58],
    [44.96, 1.95],
    [42.81, 3.61],
  ]) {
    for (let i = 0; i < 4; i++) {
      const a = tau * random(),
        r = 0.237 - i * 0.032;
      const u = x + (i ? 0.43 * cos(i * 2.4) : 0),
        v = z + (i ? 0.37 * sin(i * 2.4) : 0);
      if (depth(u, v) < r + 0.04 || !water(u, v)) continue;
      const g = patch(u, v);
      const k = vertex(g, u, 0.084, v, 0x297249);
      const tint = pick([0x6cb149, 0x8aca48, 0x58a646]);
      for (let j = 0; j <= 12; j++) {
        const t = a + j * 0.479;
        vertex(g, u + r * cos(t), 0.098 + 0.006 * cos(t * 3), v + r * 0.86 * sin(t), tint, 1 + 0.16 * cos(t));
        if (j) g.i.push(k, k + j + 1, k + j);
      }
      if (!i) {
        bloom(u, 0.115, v, 0.16, 0xff7798, 8, 0.09);
        bloom(u, 0.152, v, 0.11, 0xffd1be, 6, 0.12);
      }
    }
    ripple(x, z, 0.56, 0.29, 0.38, 1.68, 0x98eae2);
    ripple(x, z, 0.71, 0.36, 1.3, 1.43, 0x72dcd5);
  }
  for (const [x, z] of [
    [21.52, 2.88],
    [24.27, 4.55],
    [26.56, 6.86],
    [30.55, 4.36],
    [19.48, 12.45],
    [21.13, 9.54],
    [24.48, 11.5],
    [25.45, 13.25],
    [27.62, 16.01],
    [46.53, 1.21],
  ]) {
    for (let j = 0; j < 4; j++) {
      const a = x + jitter(0.16),
        b = z + jitter(0.12),
        h = range(0.31, 0.64);
      rosette(a, 0.057, b, h * 0.71, 6, [0x318555, 0x80b947, 0xc1cd56]);
      beam([a, 0.06, b], [a + 0.062, h, b], 0.014, 0x85a23e, 0, 0.74, 5);
      oval(a + 0.062, h, b, 0.036, 0.094, 0.036, 0x994c34, 5);
    }
  }

  // Low, blue-grey garden pales and taller oiled chestnut stock rails.
  // Each run ends on a solid cell. The openings are part of the walk grid.
  function fence(nodes, pasture = false, sharedStart = false) {
    const post = pasture ? 0xbd6939 : 0x849598;
    const rail = pasture ? 0xe6a15a : 0xe7d7ae;
    const base = pasture ? bark : 0x4a6066;
    const cap = pasture ? 0xffcb77 : 0xf5ebcb;
    const h = pasture ? 0.81 : 0.58;
    function pillar(x, z, gate) {
      const r = gate ? 0.161 : 0.119;
      form(
        x,
        -0.02,
        z,
        r,
        h + (gate ? 0.121 : 0),
        r,
        [
          [0, 1.1, base],
          [0.22, 1.09, base],
          [0.23, 0.92, post],
          [0.84, 0.89, post],
          [0.87, 1.13, base],
          [0.92, 1.14, cap],
          [1, 0.77, cap],
        ],
        8,
      );
      if (gate) {
        // Painted ceramic buds mark just the two garden openings.
        if (!pasture && (z === 7 || z === 13) && x > 8 && x < 14) {
          form(
            x,
            h + 0.09,
            z,
            0.152,
            0.336,
            0.152,
            [
              [0, 0.77, spruce],
              [0.17, 1, teal],
              [0.24, 0.76, honey],
              [0.31, 0.54, spruce],
              [0.55, 0.96, z === 7 ? apricot : rose],
              [0.82, 0.81, z === 7 ? butter : coral],
              [1, 0.26, cream],
            ],
            8,
          );
        } else oval(x, h + 0.152, z, 0.103, 0.089, 0.103, pasture ? honey : cap);
        rosette(x - 0.09, 0.016, z + 0.156, 0.22);
        rosette(x + 0.14, 0.014, z + 0.066, 0.23);
      }
      if (random() < 0.61) {
        const t = pick([-1, 1]);
        const a = x + 0.17 * t;
        rosette(a, 0, z + 0.122, 0.26, 7);
        daisy(a, z + 0.21, range(0.086, 0.131), range(0.26, 0.4), pick([white, butter, coral]));
      }
    }
    if (!sharedStart) pillar(...nodes[0], true);
    for (let j = 1; j < nodes.length; j++) {
      const [a, b] = nodes[j - 1],
        dx = nodes[j][0] - a,
        dz = nodes[j][1] - b;
      const count = ceil(hypot(dx, dz) / (pasture ? 1.59 : 1.4));
      const at = (t, y) => [a + (dx * t) / count, y, b + (dz * t) / count];
      for (let i = 0; i < count; i++) {
        const [x, , z] = at(i + 1, 0);
        pillar(x, z, i === count - 1 && j === nodes.length - 1);
        for (const k of [0.36, 0.77]) {
          beam(at(i, h * k), at(i + 1, h * k), 0.106, rail, 0.081);
          if (dx) disc(x, h * k, z + 0.116, 0.027, 0.012, base, 6);
        }
        if (pasture) {
          const rise = i % 2 === 0;
          beam(at(i, h * (rise ? 0.32 : 0.79)), at(i + 1, h * (rise ? 0.79 : 0.32)), 0.066, post, 0.065);
        } else {
          const n = round((hypot(dx, dz) / count) * 3);
          for (let k = 1; k < n; k++) {
            const [u, , v] = at(i + k / n, 0),
              y = h + jitter(0.032);
            board(u, y * 0.5, v, dx ? 0.112 : 0.069, y, dx ? 0.069 : 0.112, 0xc9d7c6);
            oval(u, y, v, 0.056, 0.049, 0.05, cream, 5);
          }
        }
      }
    }
  }
  fence([
    [-0.48, 7],
    [7, 7],
    [7, 3],
    [14, 3],
    [14, 7],
    [12.78, 7],
  ]);
  fence(
    [
      [7, 7],
      [8.25, 7],
    ],
    false,
    true,
  );
  fence([
    [-0.48, 13],
    [8, 13],
    [8, 17],
  ]);
  fence(
    [
      [8, 13],
      [10.19, 13],
    ],
    false,
    true,
  );
  fence([
    [13.82, 13],
    [16, 13],
    [16, 17],
    [9.8, 17],
  ]);
  fence(
    [
      [31, 0.85],
      [31, 5],
      [46.22, 5],
    ],
    true,
  );
  fence(
    [
      [47.78, 5],
      [48.39, 5],
    ],
    true,
  );
  fence(
    [
      [53.38, 5],
      [59.48, 5],
    ],
    true,
  );

  // Loose arcs of daisies across both enclosures. Shift the wavelength and
  // colours between beds, and let the little approaches wear through them.
  const sunburst = [0xffb723, 0xffcf38, 0xffde64, 0xffec98];
  const shell = [0xf65471, rose, 0xff9a8a, 0xffbe94];
  const flax = [0x8e87ea, 0xb5a4fa, 0xe2bcff, 0xffece6];
  const milk = [white, 0xfffff6, cream, 0xfff2cc];
  function garden(left, right, z, phase) {
    const span = right - left;
    const spots = [];
    for (let k = 0; k < span * 59; k++) {
      const x = left + random() * span,
        v = z + jitter(1.55);
      const open = 0.21 * sin(x * 2.28 + phase) + 0.16 * sin(v * 2.57 - x);
      const dy = v - z;
      const drift = sin((x + phase) * 1.55 + 1.1 * cos(dy * 2)) + 0.52 * sin(x * 0.75 + dy * 3.44);
      const entry = phase ? min(abs(x - 12.13), abs(x - 9.5) + max(0, z - v)) : abs(x - 10.81);
      const trim = smoothstep(entry + 0.63 * (1.5 - abs(dy)) + open, 0.08, 1.46);
      const r = range(0.092, 0.181) * (0.71 + 0.33 * trim);
      if (
        random() > 0.32 + 0.64 * trim ||
        spots.some(([a, b, s]) => (a - x) ** 2 + (b - v) ** 2 < (0.73 * (s + r)) ** 2)
      )
        continue;
      spots.push([x, v, r]);
      const h = 0.125 + trim * (0.117 + r * 0.61 + drift * 0.04 + jitter(0.086));
      const band = drift + jitter(0.45);
      const palette =
        band < -0.73
          ? phase
            ? shell
            : sunburst
          : band > 0.81
            ? sunburst
            : phase && band < -0.24
              ? flax
              : milk;
      if (random() < 0.2) flower(x, v, pick(palette));
      else daisy(x, v, r, h, pick(palette), r > 0.144 ? 8 : 6);
      if (random() < 0.48) rosette(x, 0, v, range(0.12, 0.24), 5);
    }
  }
  garden(7.42, 13.58, 5, 0);
  garden(8.43, 15.57, 15, 1.7);

  // Colonies of smaller flowers follow the contour of the lane, thinning
  // out in the tight sightlines and stopping short of the encounter grass.
  function drift(x, z, w, d, count, palette) {
    for (let i = 0; i < count; i++) {
      const a = tau * random(),
        t = sqrt(random());
      const u = x + w * t * cos(a),
        v = z + d * t * sin(a) + 0.1 * sin(2.9 * u);
      const X = round(u),
        Z = round(v),
        tile = map.tile(X, Z);
      if (
        map.solid(X, Z) ||
        water(u, v) ||
        tile === 13 ||
        tile === 0x25 ||
        tile === 0x14c ||
        margin(u, v) < 0.087 ||
        (X === 15 && Z === 2) ||
        map.events.some((p) => (p.x - u) ** 2 + (p.z - v) ** 2 < 0.17)
      )
        continue;
      if (random() < 0.51) flower(u, v, pick(palette));
      else daisy(u, v, range(0.074, 0.133), range(0.2, 0.33), pick(palette), 5);
    }
  }
  for (const args of [
    [2.5, 8.35, 3.3, 0.51, 46, milk],
    [5.8, 11.86, 2.2, 0.56, 34, sunburst],
    [8.77, 8.01, 1.28, 0.48, 27, shell],
    [10.86, 12.3, 2.51, 0.48, 39, milk],
    [14.7, 11.87, 1.43, 0.61, 29, shell],
    [15.7, 5.84, 1.02, 0.46, 19, flax],
    [19.01, 2.64, 1.83, 0.63, 28, sunburst],
    [18.66, 6.02, 1.38, 0.43, 24, milk],
    [20.37, 4.4, 1.11, 0.62, 26, shell],
    [19.23, 9.68, 1.19, 0.53, 17, sunburst],
    [24.27, 6.39, 1.61, 0.5, 25, flax],
    [24.14, 10.16, 1.56, 0.48, 23, milk],
    [26.54, 11.49, 1.38, 0.54, 22, shell],
    [28.1, 13.58, 1.01, 0.58, 16, sunburst],
    [31.92, 6.79, 1.31, 0.74, 36, sunburst],
    [34.41, 6.02, 1.19, 0.4, 17, milk],
    [37.65, 6, 1.63, 0.41, 29, shell],
    [39.38, 3.42, 1.67, 0.72, 19, sunburst],
    [44.9, 5.93, 1.33, 0.46, 24, milk],
    [46.87, 3.48, 1.25, 0.72, 22, flax],
    [48.84, 6.15, 1.11, 0.48, 28, shell],
    [53.94, 6.12, 1.45, 0.54, 35, sunburst],
    [57.62, 6.31, 2, 0.61, 41, milk],
    [57.69, 11.53, 2.02, 0.85, 51, shell],
    [53.54, 13.44, 1.16, 1.71, 33, flax],
    [48.43, 13.55, 0.57, 1.19, 21, milk],
    [46.01, 15.03, 1.31, 0.35, 17, shell],
    [39.61, 14.99, 1.6, 0.4, 19, sunburst],
    [37.16, 12.64, 0.56, 1.28, 23, flax],
    [36.4, 10.41, 1.38, 0.54, 20, milk],
    [40.01, 18.3, 2.22, 0.39, 29, shell],
    [45.48, 18.28, 1.83, 0.42, 29, milk],
    [50.4, 17.64, 1.04, 0.81, 24, sunburst],
    [54.68, 2.5, 1.57, 0.76, 23, shell],
  ])
    drift(...args);

  // Cool shadow under each scalloped crown, hot yellow-green new growth
  // catching the light. Keep the berry clearing and the item alley low.
  function shrub(x, z, r, h, flowers, y = -0.045) {
    const top = pick([0x90c43c, 0xa1c84a, 0x69b048, 0xb2cf46]);
    const mid = pick([0x378b46, 0x508d35, 0x2f8a52]);
    form(
      x,
      y,
      z,
      r,
      h,
      r * 0.89,
      [
        [0, 0.74, 0x163e43],
        [0.33, 1, 0x235e48],
        [0.68, 0.91, mid],
        [0.93, 0.55, top],
        [1, 0.22, top],
      ],
      9,
      0.12,
      jitter(0.11 * r),
    );
    const count = ceil(10 * r + 5);
    for (let i = 0; i < count; i++) {
      const a = i * 2.4 + x,
        t = sqrt(random());
      const u = x + r * 0.9 * t * cos(a),
        v = z + r * 0.82 * t * sin(a);
      const b = y + h * (0.95 - 0.38 * t * t);
      const l = r * range(0.22, 0.48);
      const c = random() < 0.5 ? top : mid;
      leaf(u, b, v, a + jitter(0.52), l, l * (0.72 - t), 0.37 * l, 0.29 * l, c);
      leaf(u, b, v, a + 1.1, l * 0.71, l * (0.9 - t), 0.27 * l, 0.32 * l, top);
      if (flowers && i % 4 === 0) bloom(u, b + 0.14 * r, v + 0.065, r * 0.17, pick(flowers), 5, 0.69);
    }
  }
  // A staggered second canopy fills the northern apron behind the fence.
  for (let x = 1; x < 60; x += range(2.56, 3.69)) {
    const z = -4.74 + jitter(0.98),
      size = range(1.19, 1.64);
    tree(x, z, size);
    form(
      x,
      -0.1,
      z + 0.16,
      range(3.4, 5),
      range(1.47, 3.05),
      2.86,
      [
        [0, 1, 0x236456],
        [0.51, 0.91, 0x438349],
        [0.85, 0.62, 0x83ae50],
        [1, 0.26, 0x9dc955],
      ],
      12,
      0.095,
    );
  }
  for (const [x, z, s] of [
    [0.62, 1.3, 1.3],
    [3.52, 1.78, 1.27],
    [5.84, 0.24, 1.02],
    [1.6, 4.12, 1.01],
    [4.71, 4.44, 0.84],
    [8.18, -1.53, 1.18],
    [11.27, -0.66, 0.87],
    [13.55, 0.41, 0.98],
    [16.69, 0.18, 1.15],
    [19.2, -1.56, 1.04],
    [22.42, -1.58, 1.23],
    [25.65, -1.25, 1.1],
    [28.68, -0.57, 1.21],
    [30.17, 1.46, 0.66],
    [31.69, -1.63, 0.88],
    [36.52, -2.01, 1.08],
    [39.82, -2.82, 1.12],
    [42.13, -2.03, 0.78],
    [46.42, -2.79, 1.11],
    [47, 1.02, 0.49],
    [50.14, -2.43, 0.87],
    [53.7, -2.72, 1.11],
    [56.01, 2.97, 0.48],
    [57.91, -2.83, 1.14],
    [2.12, 15.92, 0.72],
    [5.06, 15.27, 0.68],
    [6.84, 15.96, 0.55],
    [0.62, 18.32, 0.74],
    [2.58, 19.1, 0.53],
    [7.03, 19.25, 0.42],
    [12.9, 19.31, 0.36],
    [17.94, 18.93, 0.46],
    [21.74, 18.83, 0.61],
    [24.58, 18.93, 0.81],
    [28.96, 18.97, 0.64],
    [39.4, 10.74, 0.63],
    [41.5, 10.09, 0.71],
    [44.13, 10.5, 0.6],
    [46.11, 10.09, 0.69],
    [38.59, 12.6, 0.61],
    [45.93, 12.83, 0.58],
    [54.01, 16.18, 0.71],
    [56.63, 15.27, 0.76],
    [58.46, 13.93, 0.74],
    [54.76, 18.5, 0.88],
    [57.97, 18.29, 1.17],
  ])
    tree(x, z, s);
  for (let x = 1.2; x < 60; x += range(2.17, 3.13)) tree(x, 22.32 + jitter(0.51), range(0.67, 1));

  function woods(t) {
    return t === 0x16 || t === 0x17 || t === 0xc6 || t === 0xc7 || t === 0x40 || (t >= 0x1d4 && t <= 0x1f3);
  }
  for (let z = 0; z < map.height; z++)
    for (let x = 0; x < map.width; x++) {
      const t = map.tile(x, z);
      if (t === 0x25) {
        // These grassy edges still roll encounters, just like the 0x00d tiles.
        for (let i = 0; i < 21; i++)
          rosette(
            x + jitter(0.46),
            0,
            z + jitter(0.46),
            range(0.26, 0.47),
            6,
            [0x579936, 0x80b349, 0xaace3a],
          );
      }
      if (!map.solid(x, z) || !woods(t)) continue;
      const edge = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ].find(([a, b]) => !map.solid(x + a, z + b));
      if (!edge && random() < 0.65) continue;
      const grove = x >= 38 && x <= 47 && z >= 9 && z <= 14;
      const front = !map.solid(x, z - 1);
      const low = front || z >= 17 || (z === 3 && x === 7);
      const size = low ? range(0.43, 0.56) : edge ? range(0.49, 0.605) : range(0.55, 0.78);
      const h = low ? range(0.39, 0.68) : range(0.68, 1.03);
      const palette = grove ? (x < 43 ? shell : milk) : pick([milk, null, null, sunburst]);
      shrub(x + jitter(edge ? 0.049 : 0.13), z + jitter(edge ? 0.044 : 0.095), size, h, palette);
      if (edge) {
        const [u, v] = edge;
        const a = x + u * 0.28,
          b = z + v * 0.28;
        shrub(a - v * 0.39, b + u * 0.39, 0.297, h * 0.55, palette);
        if (!water(a + u * 0.25, b + v * 0.25)) {
          rosette(a + v * 0.35, 0, b - u * 0.35, 0.33);
          if (random() < 0.57) stone(a + 0.12 * u, b + 0.12 * v, 0.24, 0.19, 0.2, 0x859266);
        }
      }
    }
  // Between the two wings of the orchard only the outer lip is permanent.
  // The live soil mesh, fruit and sprouts must all be able to change together.
  path(
    [
      [41, 13],
      [43, 13],
    ],
    0.52,
  );
  for (const s of [-1, 1]) {
    for (let j = 0; j < 17; j++) {
      const x = 40.57 + j * 0.18,
        z = 13 + s * (0.455 + jitter(0.036));
      stone(x, z, range(0.075, 0.128), range(0.052, 0.092), 0.076, pick([0xaa7142, 0xca9254, 0xbd8046]));
    }
    for (let j = 0; j < 4; j++) rosette(42 + s * 1.67, 0, 12.67 + 0.23 * j, 0.19, 6);
  }

  // Ochre rock outcrops in the exercise pen. The small saddle at (33,3)
  // belongs to Zigzagoon. Keep its foreground ledge below the animal.
  function outcrop(x, z, w, h, d) {
    form(
      x,
      -0.04,
      z,
      w,
      h,
      d,
      [
        [0, 1, 0x67534c],
        [0.29, 0.93, 0x91604d],
        [0.53, 0.78, 0xbe8969],
        [0.58, 0.76, 0x955f48],
        [0.64, 0.81, 0xb98361],
        [0.92, 0.65, 0xd2a373],
        [1, 0.41, 0xb4b360],
      ],
      10,
      0.113,
      -0.13 * w,
    );
    rosette(x - 0.12 * w, h * 0.93, z + 0.11 * d, 0.24, 7);
    for (let i = 0; i < 4; i++) {
      const a = 0.67 * i + 0.31;
      stone(x + 0.83 * w * cos(a), z + 0.8 * d * sin(a), 0.28, 0.26, 0.23, 0xac8568);
    }
  }
  for (const args of [
    [33.02, 1.63, 0.68, 1.84, 0.81],
    [34.42, 2.02, 0.96, 1.27, 0.47],
    [35.09, 1.09, 0.59, 1.45, 0.66],
    [37.02, 2.19, 0.5, 0.88, 1.19],
    [32.17, 2.49, 0.62, 0.93, 1.04],
    [35.16, 3.18, 0.66, 0.75, 0.79],
    [32.57, 4.03, 0.84, 0.28, 0.41],
    [34.29, 4.03, 1.11, 0.31, 0.43],
  ])
    outcrop(...args);
  for (const x of [31.84, 33.71, 34.73, 35.82, 36.98]) {
    shrub(x, x < 35.5 ? 4.21 : 3.15, 0.4, 0.49, milk);
  }
  for (let x = 38; x < 59.5; x += range(0.32, 0.83)) {
    if (x > 42.4 && x < 46.5) continue;
    shrub(x, -1.12 + jitter(0.08), range(0.39, 0.77), range(0.59, 0.97), random() < 0.49 ? shell : null);
  }

  // The same speckled enamel egg hangs over the gate sign and the porch.
  function egg(x, y, z, s) {
    oval(x, y, z, 0.192 * s, 0.251 * s, 0.108 * s, cream, 16);
    oval(x - 0.067 * s, y + 0.086 * s, z + 0.084 * s, 0.065 * s, 0.068 * s, 0.024 * s, 0x69b94d, 9);
    oval(x + 0.075 * s, y - 0.052 * s, z + 0.095 * s, 0.046 * s, 0.053 * s, 0.022 * s, teal, 9);
    oval(x - 0.051 * s, y - 0.132 * s, z + 0.077 * s, 0.054 * s, 0.037 * s, 0.02 * s, 0x92c63d, 8);
    oval(x + 0.054 * s, y + 0.126 * s, z + 0.083 * s, 0.036 * s, 0.044 * s, 0.017 * s, white, 7);
  }
  // 3,18 is a hidden Repel, despite appearing in the inspector's sign list.
  for (const { x, z } of map.signs)
    if (map.tile(x, z) === 3) {
      sign(x, z);
      if (z === 5) {
        disc(x, 1.213, z, 0.261, 0.112, brass, 24);
        disc(x, 1.213, z + 0.04, 0.223, 0.073, spruce, 24);
        egg(x, 1.215, z + 0.105, 0.76);
        board(x, 0.782, z + 0.114, 0.79, 0.374, 0.036, cream);
        for (const s of [-1, 1]) {
          const u = x + s * 0.175;
          oval(u, 0.729, z + 0.143, 0.09, 0.072, 0.023, cedar);
          for (let j = -1; j <= 1; j++)
            disc(u + j * 0.082, 0.871 - 0.04 * abs(j), z + 0.148, 0.033, 0.022, cedar, 7);
        }
      } else {
        const s = x < 30 ? -1 : 1;
        const X = x + 0.12 * s;
        board(X, 1.235, z, 0.71, 0.215, 0.106, teal);
        beam([X - 0.24 * s, 1.236, z + 0.057], [X + 0.219 * s, 1.236, z + 0.057], 0.047, cream, 0.031);
        for (const k of [-1, 1])
          beam(
            [X + 0.091 * s, 1.235 + k * 0.076, z + 0.065],
            [X + 0.226 * s, 1.235, z + 0.065],
            0.046,
            cream,
            0.03,
          );
        board(x, 1.138, z - 0.012, 0.095, 0.25, 0.09, bark);
        // Raised route numerals and a separate fingerboard facing the town.
        board(x, 0.782, z + 0.112, 0.76, 0.376, 0.043, cream);
        const stroke = (a, b, c, d) =>
          beam([x + a, 0.788 + b, z + 0.148], [x + c, 0.788 + d, z + 0.148], 0.049, spruce, 0.033);
        for (const dx of [-0.212, 0]) {
          stroke(dx, -0.139, dx, 0.14);
          stroke(dx - 0.082, 0.061, dx + 0.012, 0.124);
          stroke(dx - 0.073, -0.119, dx + 0.073, -0.119);
        }
        stroke(0.115, 0.112, 0.319, 0.112);
        stroke(0.289, 0.112, 0.18, -0.139);
      }
      for (const s of [-1, 1]) {
        stone(x + 0.178 * s, z, 0.209, 0.143, 0.18, 0x838771);
        rosette(x + 0.282 * s, 0, z + 0.132, 0.24);
        daisy(x + 0.28 * s, z + 0.19, 0.097, 0.295, s === 1 ? white : honey);
      }
    }

  // One custom house, one real door. Register it for the same camera tilt
  // and foundation shade as the village cottages. Local origin is the warp.
  function daycare(X, Z) {
    buildings?.push([X, Z]);
    const red = 0xce4139,
      wine = 0x823340,
      clay = 0xec653e,
      mint = 0x5ebab0;
    const plaster = 0xffda90,
      sky = 0x8de3dc;
    const p = (x, y, z) => [X + x, y, Z + z];
    const plank = (x, y, z, w, h, d, c) => board(X + x, y, Z + z, w, h, d, c);
    const stud = (x, y, z, r, c) => disc(X + x, y, Z + z, r, 0.032, c, 9);
    const span = (a, b, w, c, d) => beam(p(...a), p(...b), w, c, d);
    function panel(x, y, z, w, h, c) {
      plank(x, y, z, w, h, 0.057, bark);
      plank(x, y, z + 0.023, w - 0.07, h - 0.07, 0.042, c);
    }
    function arch(x, y, z, r, thickness, d, c) {
      const g = patch(X + x, Z + z),
        n = 20;
      for (let j = 0; j <= n; j++) {
        const a = (j * PI) / n,
          k = g.p.length / 3;
        for (const [l, dz] of [
          [r, -d],
          [r, 0],
          [r - thickness, 0],
          [r - thickness, -d],
        ])
          vertex(g, X + x + l * cos(a), y + l * sin(a), Z + z + dz, c, dz < 0 ? 0.68 : 1);
        if (j) join(g, k - 4, k, 4);
      }
    }
    path(
      [
        [X - 0.59, Z - 0.68],
        [X + 1.73, Z - 0.68],
      ],
      1.13,
    );
    plank(0.5, 0.109, -1.068, 3.84, 0.28, 2.55, 0x845444);
    plank(0.5, 0.97, -1.08, 3.71, 1.88, 2.4, plaster);
    for (let j = 0; j < 11; j++) {
      const x = -1.19 + 0.339 * j;
      plank(x, 0.23, 0.12, 0.33, 0.306, 0.224, pick([0xc7825d, 0xd59a70, 0xb77a57]));
      plank(x, 1.122, 0.121, 0.327, 1.379, 0.023, j % 3 === 0 ? 0xffd588 : plaster);
    }
    plank(0.5, 0.395, 0.167, 3.86, 0.091, 0.16, cedar);
    plank(0.5, 1.945, -1.017, 3.88, 0.198, 2.57, bark);
    for (const x of [-1.29, 0.671, 2.29]) {
      plank(x, 1.074, 0.166, 0.141, 1.79, 0.178, cedar);
      plank(x, 1.087, 0.25, 0.073, 1.681, 0.03, oak);
      plank(x, 1.748, 0.174, 0.223, 0.166, 0.21, bark);
      plank(x, 0.361, 0.176, 0.219, 0.197, 0.232, bark);
      for (const y of [0.415, 1.752]) stud(x, y, 0.298, 0.03, brass);
    }

    // A broad clay roof with a spring at the eaves. Each pan has a convex
    // crown, a fired edge and a dark return below the overlapping course.
    const roof = (x, t) => 3.29 - 1.51 * t + 0.327 * t * t + 0.087 * ((x - 0.5) / 2.1) ** 4;
    const ridge = -1.17;
    const g = patch(X, Z);
    for (const side of [-1, 1]) {
      // A short rear slope keeps the exercise yard visible over the roof.
      const reach = side > 0 ? 1.681 : 1.086;
      for (let j = 0; j <= 9; j++) {
        const t = j / 9,
          k = g.p.length / 3;
        for (const x of [-1.52, 2.52]) {
          vertex(g, X + x, roof(x, t) - 0.064, Z + ridge + side * t * reach, wine);
          vertex(g, X + x, 1.944, Z + ridge + side * t * reach, bark);
        }
        if (j) {
          if (side > 0) {
            quad(g, k - 4, k, k + 2, k - 2);
            quad(g, k - 4, k - 3, k + 1, k);
            quad(g, k - 2, k + 2, k + 3, k - 1);
          } else {
            quad(g, k - 4, k - 2, k + 2, k);
            quad(g, k - 4, k, k + 1, k - 3);
            quad(g, k - 2, k - 1, k + 3, k + 2);
          }
        }
      }
      for (let row = 0; row < 7; row++)
        for (let col = 0; col < 16; col++) {
          const x = 0.5 + (col - 7.5) * 0.26,
            t0 = row / 7,
            t1 = (row + 1) / 7;
          const c = pick([0xd84b3c, red, clay, 0xe15a42, 0xe85536]);
          const x0 = g.p.length / 3;
          for (const [t, drop, k] of [
            [t0, -0.039, 0.57],
            [t1 - 0.028, 0.031, 0.98],
            [t1, 0.034, 1.11],
            [t1, -0.047, 0.59],
          ]) {
            for (let j = 0; j < 5; j++) {
              const u = x + (j - 2) * 0.065;
              const roll = sin((PI * j) / 4);
              vertex(
                g,
                X + u,
                roof(u, t) + drop + roll * 0.052,
                Z + ridge + side * t * reach,
                c,
                k * (0.82 + 0.21 * roll),
              );
            }
          }
          for (let i = 0; i < 3; i++)
            for (let j = 0; j < 4; j++) {
              const k = x0 + i * 5 + j;
              if (side > 0) quad(g, k, k + 5, k + 6, k + 1);
              else quad(g, k, k + 1, k + 6, k + 5);
            }
        }
      const e = ridge + side * reach;
      plank(0.5, 1.98, e - side * 0.077, 4.132, 0.168, 0.16, wine);
      plank(0.5, 2.011, e, 4.151, 0.058, 0.089, oak);
      for (let j = 0; j < 13; j++) plank(-1.42 + j * 0.32, 1.921, e - side * 0.113, 0.13, 0.139, 0.341, bark);
      for (const x of [-1.55, 2.55]) {
        for (let i = 0; i < 7; i++) {
          const pt = (t) => [x, roof(x, t) - 0.044, ridge + side * t * reach];
          span(pt(i / 7), pt((i + 1) / 7), 0.127, cedar, 0.103);
        }
      }
    }
    for (let i = 0; i < 12; i++) {
      const x = -1.607 + 0.35 * i;
      span([x, 3.29, ridge], [x + 0.357, 3.29, ridge], 0.119, i % 2 ? clay : 0xd44b38);
      span([x, 3.29, ridge], [x + 0.041, 3.29, ridge], 0.128, 0xff8b55);
    }
    // A pair of capped flues over the stone hearth.
    const flue = ridge + 0.12;
    plank(1.78, 3.124, flue, 0.508, 0.878, 0.483, 0xa05342);
    for (let i = 0; i < 4; i++) {
      const y = 3.164 + i * 0.117;
      plank(1.78, y, flue, 0.547, 0.101, 0.499, i % 2 ? 0xdd8e64 : 0xc67551);
      plank(1.78 + (i % 2 ? 0.09 : -0.09), y, flue + 0.254, 0.019, 0.1, 0.012, 0x995544);
    }
    plank(1.78, 3.63, flue, 0.648, 0.135, 0.611, bark);
    plank(1.78, 3.691, flue, 0.659, 0.063, 0.632, butter);
    for (const x of [1.637, 1.911]) {
      form(
        X + x,
        3.71,
        Z + flue,
        0.13,
        0.31,
        0.13,
        [
          [0, 0.95, cedar],
          [0.64, 0.79, oak],
          [0.72, 1, cedar],
          [0.96, 1, clay],
          [1, 0.74, ink],
        ],
        10,
      );
    }

    // Half-round porch roof. Recess the enamel medallion inside its arch.
    const brow = 2.079;
    // A half-disc leaves the transom and glass below the beam uncovered.
    const hub = vertex(g, X, brow, Z + 0.596, spruce, 0.68);
    for (let i = 0; i <= 24; i++) {
      const a = (PI * i) / 24;
      vertex(g, X + 0.7 * cos(a), brow + 0.7 * sin(a), Z + 0.596, spruce, 1 + 0.21 * sin(a));
      if (i) g.i.push(hub, hub + i, hub + i + 1);
    }
    arch(0, brow, 0.63, 0.791, 0.105, 1.27, wine);
    arch(0, brow, 0.641, 0.756, 0.066, 1.23, red);
    // Glazed barrel tiles over the porch. Each course laps the one below
    // it and rolls out to a honey lip. Bury the back in the main roof.
    for (let i = 0; i < 7; i++) {
      const front = 0.636 - i * 0.19;
      const glaze = [0x278986, 0x36a59a, 0x319693][i % 3];
      for (let j = 0; j <= 24; j++) {
        const a = (PI * j) / 24,
          k = g.p.length / 3;
        const tone = 0.84 + 0.19 * sin(a) + 0.07 * cos(6 * a);
        for (const [dz, r, c] of [
          [-0.21, 0.8, spruce],
          [-0.05, 0.84, glaze],
          [-0.02, 0.851, mint],
          [0, 0.849, i === 0 ? butter : teal],
          [0, 0.78, spruce],
        ])
          vertex(g, X + r * cos(a), brow + r * sin(a), Z + front + dz, c, tone);
        if (j) for (let u = k; u < k + 4; u++) quad(g, u - 5, u, u + 1, u - 4);
      }
    }
    for (const s of [-1, 1]) span([s * 0.81, brow, -0.47], [s * 0.81, brow, 0.649], 0.056, brass);
    // Turned copper bud locks the front hoop to the ridge.
    form(
      X,
      brow + 0.806,
      Z + 0.439,
      0.119,
      0.295,
      0.119,
      [
        [0, 0.85, spruce],
        [0.17, 0.85, brass],
        [0.29, 0.55, cedar],
        [0.54, 1, honey],
        [0.75, 0.76, brass],
        [1, 0.09, cream],
      ],
      10,
    );
    arch(0, brow, 0.704, 0.746, 0.093, 0.083, cream);
    plank(0, brow - 0.034, 0.473, 1.502, 0.125, 0.51, cedar);
    plank(0, brow + 0.031, 0.705, 1.54, 0.051, 0.063, brass);
    disc(X, 2.331, Z + 0.681, 0.328, 0.065, brass, 28);
    disc(X, 2.331, Z + 0.715, 0.283, 0.053, spruce, 28);
    egg(X, 2.336, Z + 0.759, 1);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const x = 0.352 + 0.088 * i;
        span([x * s, 2.222, 0.694], [(x + 0.099) * s, 2.344 - i * 0.031, 0.694], 0.033, honey);
      }
      span([s * 0.596, 1.561, 0.211], [s * 0.596, 1.996, 0.634], 0.106, oak, 0.088);
      plank(s * 0.589, 1.876, 0.426, 0.133, 0.179, 0.507, bark);
    }
    // Carved entry, little amber panes, kick rail and a low limestone step.
    plank(0, 0.942, 0.22, 1.165, 1.874, 0.211, bark);
    plank(0, 0.947, 0.322, 1.012, 1.753, 0.076, ink);
    plank(0, 0.932, 0.367, 0.914, 1.697, 0.071, teal);
    for (const s of [-1, 1]) {
      plank(s * 0.547, 0.978, 0.341, 0.106, 1.835, 0.118, cream);
      panel(0.201 * s, 0.501, 0.409, 0.364, 0.603, spruce);
      for (const y of [1.206, 1.554]) {
        plank(s * 0.191, y, 0.413, 0.344, 0.303, 0.048, brass);
        plank(s * 0.191, y, 0.445, 0.304, 0.264, 0.037, y > 1.3 ? 0xffc473 : 0xffecac);
      }
    }
    plank(0, 0.173, 0.418, 0.886, 0.071, 0.047, honey);
    disc(X + 0.32, 0.922, Z + 0.445, 0.084, 0.047, bark, 12);
    oval(X + 0.32, 0.922, Z + 0.507, 0.064, 0.064, 0.066, honey, 10);
    plank(0, 0.064, 0.487, 1.263, 0.139, 0.487, 0xad6e4c);
    plank(0, 0.131, 0.473, 1.256, 0.054, 0.461, cream);
    for (let i = 0; i < 3; i++) {
      const z = 0.92 + i * 0.364;
      stone(X + jitter(0.087), Z + z, 0.541 - i * 0.048, 0.066 - i * 0.008, 0.205, 0xe6c790);
    }

    // Sunlit sash with jade shutters and a planted, coopered window box.
    const wx = 1.479;
    plank(wx, 1.209, 0.238, 1.021, 1.22, 0.169, bark);
    plank(wx, 1.222, 0.331, 0.945, 1.108, 0.049, cream);
    for (const s of [-1, 1]) {
      const x = wx + s * 0.216;
      for (const dy of [-0.229, 0.229]) {
        plank(x, 1.218 + dy, 0.366, 0.394, 0.417, 0.049, dy > 0 ? 0x3b7692 : sky);
        plank(x, 1.098 + dy, 0.394, 0.376, 0.107, 0.019, dy > 0 ? 0x64b8ce : 0xffda8a);
        span([x - 0.137, 1.228 + dy, 0.405], [x - 0.031, 1.354 + dy, 0.405], 0.027, 0xc3fff1, 0.013);
        span([x - 0.057, 1.228 + dy, 0.405], [x + 0.012, 1.306 + dy, 0.405], 0.012, 0xc3fff1, 0.01);
      }
      const u = wx + s * 0.607;
      plank(u, 1.197, 0.252, 0.231, 1.104, 0.101, spruce);
      for (let j = 0; j < 8; j++)
        plank(u, 0.749 + j * 0.131, 0.313, 0.209, 0.106, 0.079, j % 2 ? teal : mint);
      for (const y of [0.864, 1.586]) stud(u, y, 0.366, 0.024, brass);
    }
    plank(wx, 1.792, 0.351, 1.229, 0.087, 0.196, cream);
    // A short scalloped linen shade tucked under the east eave.
    for (let i = 0; i < 7; i++) {
      const tint = i % 2 ? cream : 0xff9450;
      for (let j = 0; j <= 6; j++) {
        const u = X + wx + (i + j / 6 - 3.5) * 0.19,
          k = g.p.length / 3;
        const fold = sin((PI * j) / 6);
        vertex(g, u, 1.84, Z + 0.435, tint, 0.72);
        vertex(g, u, 1.795 + 0.021 * fold, Z + 0.623, tint);
        vertex(g, u, 1.692, Z + 0.806, tint, 1.15);
        vertex(g, u, 1.63 - 0.071 * fold, Z + 0.817, tint, 0.86);
        if (j) for (let e = k; e < k + 3; e++) quad(g, e - 4, e - 3, e + 1, e);
      }
    }
    for (const s of [-1, 1])
      span([wx + s * 0.605, 1.44, 0.327], [wx + s * 0.605, 1.685, 0.787], 0.027, cedar);
    plank(wx, 0.663, 0.364, 1.228, 0.113, 0.269, cream);
    plank(wx, 0.633, 0.436, 1.172, 0.211, 0.264, cedar);
    for (let i = 0; i < 9; i++)
      plank(wx + (i - 4) * 0.125, 0.644, 0.568, 0.117, 0.219, 0.044, i % 2 ? oak : 0xc06839);
    for (const y of [0.574, 0.734]) plank(wx, y, 0.575, 1.204, 0.048, 0.061, bark);
    for (let j = 0; j < 12; j++) {
      const x = X + wx - 0.52 + 0.094 * j;
      rosette(x, 0.738, Z + 0.465, 0.181, 6);
      bloom(
        x,
        range(0.843, 0.941),
        Z + 0.542 + jitter(0.059),
        range(0.071, 0.104),
        pick([rose, white, honey]),
        6,
        0.86,
      );
    }
    plank(-0.919, 1.32, 0.228, 0.148, 0.526, 0.125, bark);
    span([-0.92, 1.659, 0.244], [-0.92, 1.659, 0.613], 0.054, spruce);
    form(
      X - 0.92,
      1.105,
      Z + 0.539,
      0.154,
      0.543,
      0.154,
      [
        [0, 0.47, spruce],
        [0.09, 0.82, brass],
        [0.16, 0.64, apricot],
        [0.69, 0.8, cream],
        [0.71, 1, spruce],
        [0.84, 0.67, teal],
        [1, 0.17, spruce],
      ],
      8,
    );
    for (const x of [-1.09, 2.103]) {
      form(
        X + x,
        0.002,
        Z + 0.454,
        0.234,
        0.332,
        0.221,
        [
          [0, 0.61, bark],
          [0.71, 0.88, clay],
          [0.72, 1, wine],
          [0.96, 1, oak],
          [1, 0.88, bark],
        ],
        10,
      );
      rosette(X + x, 0.319, Z + 0.454, 0.36, 12);
      for (let j = 0; j < 5; j++)
        bloom(
          X + x + jitter(0.17),
          range(0.531, 0.661),
          Z + 0.513 + jitter(0.11),
          0.106,
          pick([honey, rose, cream]),
        );
    }
  }
  for (const { x, z } of map.warps) daycare(x, z);

  // Close the shaded back of the horseshoe, behind the three live plots.
  for (const [x, z, r] of [
    [41.24, 11.47, 0.77],
    [42.31, 11.8, 0.72],
    [43.18, 11.4, 0.81],
  ])
    shrub(x, z, r, 0.7, milk);
  for (let x = 0.4; x < 59; x += range(1.37, 2.21)) {
    const z = -1.83 + 0.28 * cos(x * 1.1);
    shrub(x, z, range(0.89, 1.29), range(0.98, 1.61), random() < 0.67 ? null : sunburst, -0.1);
  }

  // Carry the low foreground through the last row of shrubs. The foliage
  // behind the two item pockets starts beyond the interaction cells.
  for (let x = 0.17; x < map.width; x += range(0.62, 1.21)) {
    const z = 20.31 + 0.19 * sin(2.1 * x),
      h = range(0.53, 1.01);
    form(
      x,
      -0.119,
      z + 0.47,
      1.68,
      h,
      1.39,
      [
        [0, 1, 0x315f44],
        [0.43, 0.84, 0x54883b],
        [0.83, 0.65, 0x84b143],
        [1, 0.27, 0xacca52],
      ],
      9,
      0.12,
    );
    shrub(x, z - 0.147, range(0.48, 0.71), h * 0.7, pick([null, milk, null, sunburst]));
    for (let i = 0; i < 4; i++) rosette(x + jitter(0.47), -0.037, 19.67 + jitter(0.13), range(0.24, 0.45), 6);
  }
  for (const args of [
    [2.1, 9.16, 1.51, 0.38, 18, sunburst],
    [8.19, 11.56, 1.32, 0.38, 22, shell],
    [18.26, 11.58, 0.81, 0.62, 16, milk],
    [28.1, 11.22, 1.14, 0.53, 20, sunburst],
    [30.86, 12.88, 0.91, 0.45, 16, flax],
    [34.51, 14.16, 0.94, 0.46, 16, milk],
    [47.82, 8.98, 0.89, 0.39, 17, milk],
    [49.08, 10.58, 0.55, 0.74, 16, sunburst],
    [52.71, 11.74, 0.53, 0.94, 21, milk],
    [54.46, 11.13, 1.12, 0.46, 28, sunburst],
    [56.34, 10.69, 1.24, 0.58, 22, flax],
    [52.72, 15.68, 0.52, 1.36, 17, shell],
  ])
    drift(...args);

  // Wind has brought a few petals out onto the path. Group them in short
  // curls, exposing the ochre and gravel between the gardens.
  for (const [cx, cz, palette] of [
    [8.71, 9.23, sunburst],
    [10.38, 10.78, milk],
    [13.07, 9.14, shell],
    [16.14, 9.74, milk],
    [22.94, 7.43, flax],
    [27.47, 9.53, milk],
    [34.8, 8.53, sunburst],
    [38.8, 7.14, shell],
    [44.67, 7.86, milk],
    [49.42, 7.26, shell],
    [52.27, 8.01, sunburst],
    [50.44, 14.93, milk],
    [39.51, 16.14, sunburst],
    [36.45, 16.81, shell],
  ]) {
    for (let i = 0; i < 28; i++) {
      const a = random() * tau,
        r = random(),
        x = cx + r * cos(a),
        z = cz + 0.42 * r * sin(a) + 0.22 * sin(4 * x);
      if (margin(x, z) > -0.09) continue;
      leaf(x, 0.009, z, a, range(0.052, 0.101), range(0.002, 0.017), 0.024, 0.008, pick(palette));
    }
  }

  const mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  for (const [id, g] of cells) {
    const geometry = new T.BufferGeometry();
    geometry.setAttribute("position", new T.Float32BufferAttribute(g.p, 3));
    geometry.setAttribute("color", new T.Float32BufferAttribute(g.c, 3));
    geometry.setIndex(g.i);
    geometry.computeVertexNormals();
    const m = new T.Mesh(geometry, mat);
    m.name = "Route 117 / " + id;
    if (g.ground) m.userData.fieldMaterial = 1;
    root.add(m);
  }
}
