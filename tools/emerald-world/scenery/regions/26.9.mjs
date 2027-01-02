// Southern Island • the landing and the path around the headland
import { garden } from "./southern.mjs";
import { noise, tau, ROCK } from "../natureKit.mjs";
export const name = "Southern Island Exterior";
export const actors = { 1: 2, 2: 0 };
// The boat is a live cartridge event. Keep it out of the scenery mesh.
export const fieldModels = true;
export const berths = { 2: 1 };

const landing = (x, z) => z > 18.5 && z < 24.5 && x < 17.5 && (x > 13.5 || (x > 9.5 && z > 20.5));
export const shore = {
  kind: "cliff",
  water: (map) => (x, z) => landing(x, z) || map.water(x, z),
  beyond: (x, z) => x >= 32 || z > 16,
  bank: () => () => false,
  keep: (x, z) => landing(x, z) || (z < 0 && x < 31.5),
  froth: (x, z) => (landing(x, z) ? 0 : 0.13 + 0.13 * noise(x * 0.73, z * 0.62, 15)),
};

export default function headland(brush, water) {
  const { map, tree, path, sign } = brush;
  const { sin, cos, abs, hypot, min, max, round } = Math;
  const {
    at,
    point,
    next,
    tri,
    quad,
    join,
    mix,
    rand,
    pick,
    turn,
    stone,
    sweep,
    fan,
    sedge,
    ridge,
    drift,
    bank,
    elder,
    bower,
    trail,
    finish,
  } = garden(brush);
  const road = [
    [15.5, 18.65],
    [15.37, 17.39],
    [18.3, 16.49],
    [19.84, 15.66],
    [23.8, 15.31],
    [25.38, 14.47],
    [24.48, 13.1],
    [24.5, 10.2],
    [23.9, 8.48],
    [21.31, 8.21],
    [19.82, 8.5],
    [18.51, 9.81],
    [16.26, 9.42],
    [14.4, 7.93],
    [14.5, 5.31],
    [14.41, 1.5],
  ];
  path(road, 0.75);
  trail(road, 0.75);

  // The walkable part of each step sits almost flush with a walker's soles.
  // Each slab has an inset face and a broken leading edge of pale shellstone.
  path(
    [
      [15.5, 17.23],
      [15.5, 18.72],
    ],
    1.04,
  );
  path(
    [
      [24.5, 10.44],
      [24.5, 13.58],
    ],
    1.045,
  );
  function slab(x, y, z, w, d, h, base, top, chip) {
    at(x, z);
    const start = next();
    const corners = [
      [-w + chip, -d],
      [w - chip, -d],
      [w, -d + chip],
      [w, d - chip],
      [w - chip, d],
      [-w + chip, d],
      [-w, d - chip],
      [-w, -d + chip],
    ];
    for (const [lift, f, c] of [
      [-h, 1, base],
      [-h * 0.17, 1, top],
      [0, 0.968, top],
    ]) {
      for (let i = 0; i < 8; i++) {
        const [a, b] = corners[i];
        const k = point(
          x + a * f,
          y + lift,
          z + b * f,
          c,
          (i === 3 || i === 4 ? 1.13 : 1) * (lift ? 0.79 : 1),
        );
        if (k >= start + 8) {
          const j = i === 7 ? k - 7 : k + 1;
          quad(k - 8, k, j, j - 8);
        }
      }
    }
    for (let i = 1; i < 7; i++) tri(start + 16, start + 17 + i, start + 16 + i);
  }
  for (const [x, z] of [
    [15.5, 18],
    [24.5, 13],
    [24.5, 11],
  ]) {
    for (let i = -1; i <= 1; i++) {
      const seam = rand(-0.48, 0.48),
        v = z + i * 0.314;
      for (const [a, b] of [
        [-1.1, seam],
        [seam + 0.016, 1.1],
      ]) {
        const c = pick([0xe2c18f, 0xe4bd86, 0xccab7e, 0xdcb791]);
        slab(
          x + 0.5 * (a + b),
          0.068 - i * 0.011,
          v,
          (b - a) / 2,
          0.155,
          0.121,
          0x785946,
          c,
          rand(0.018, 0.07),
        );
      }
    }
    for (const side of [-1, 1]) {
      at(x + side, z);
      stone(x + side * 1.14, -0.057, z, 0.22, 0.37, 0.52, 0x926c55, 0xe6c586);
      if (z < 17) drift(x + side * 1.23, 0, z + 0.34, 0.28);
    }
  }

  // Scarfed cedar boards run across the pier. Make grain follow each cut
  // and dip round occasional knots instead of projecting a uniform stripe.
  function board(left, right, z) {
    const x = 0.5 * (left + right),
      w = 0.5 * (right - left),
      y = rand(0.026, 0.036);
    const c = pick([0xba7151, 0xb87250, 0xc78860, 0xc38559, 0xcf8e61, 0xb4775d]);
    slab(x, y, z, w, 0.122, 0.13, 0x472e38, c, 0.014);
    const knot = rand(0.24, 0.8),
      seed = turn(),
      knotted = rand() < 0.56;
    function grain(x0, z0, x1, z1, hue, r) {
      const a = point(x0, y + 0.004, z0 - r, hue);
      point(x0, y + 0.004, z0 + r, hue);
      point(x1, y + 0.004, z1 + r, hue);
      point(x1, y + 0.004, z1 - r, hue);
      quad(a, a + 1, a + 2, a + 3);
    }
    for (let i = 0; i < 4; i++) {
      const start = rand(0.028, 0.31),
        width = rand(0.31, 0.66);
      const k = mix(c, i % 2 ? 0x6d372d : 0xffe698, rand(0.114, 0.19));
      const line = (t) =>
        z +
        (i - 1.5) * 0.045 * (1 + (knotted ? 0.71 : 0) * Math.exp(-((t - knot) ** 2) * 180)) +
        0.014 * sin(t * 9 + seed) * sin(t * 5 + seed + 0.33 * i);
      for (let j = 0; j < 9; j++) {
        const t = start + (width * j) / 9,
          u = t + width / 9;
        grain(left + 2 * w * t, line(t), left + 2 * w * u, line(u), k, 0.006 * sin((j + 0.5) * 0.349));
      }
    }
    if (knotted && z % 1 < 0.53) {
      const start = left + 2 * w * knot;
      for (let i = 0; i < 8; i++) {
        const t = cos((i * tau) / 8),
          u = cos(((i + 1) * tau) / 8);
        grain(
          start + 0.072 * t,
          z + 0.022 * sin((i * tau) / 8),
          start + 0.072 * u,
          z + 0.022 * sin(((i + 1) * tau) / 8),
          0x97583c,
          0.004,
        );
      }
    }
    for (const u of [left + 0.096, right - 0.096]) stone(u, y, z, 0.019, 0.009, 0.019, 0x543a3a, 0x765447);
  }
  // The neck is four tiles wide. Extend only the four south rows westward
  // around the sailor, leaving a gap for the live boat's gangway.
  for (let i = 0; i < 24; i++) {
    const z = 18.625 + i * 0.25;
    board(13.509 + rand(-0.01, 0.01), 17.494 + rand(-0.01, 0.01), z);
    if (i >= 8) board(9.51 + rand(-0.01, 0.01), 13.494, z);
  }
  for (const [a, b, z] of [
    [13.51, 17.48, 18.64],
    [9.51, 13.51, 20.58],
    [9.54, 17.47, 24.41],
  ])
    slab((a + b) * 0.5, -0.07, z, 0.5 * (b - a), 0.087, 0.22, 0x482b40, 0x834732, 0.021);
  function bollard(x, z, s) {
    at(x, z);
    const h = 0.54 * s;
    function lathe(profile, tone) {
      sweep(
        profile.map(([y, r]) => [x, y, z, r]),
        tone,
        12,
      );
    }
    lathe(
      [
        [-0.65, 0.155],
        [0.06, 0.138],
        [0.15, 0.104],
        [h, 0.112],
        [h + 0.018, 0.096],
        [h + 0.026, 0.001],
      ],
      0x81483e,
    );
    lathe(
      [
        [0.034, 0.144],
        [0.112, 0.144],
        [0.138, 0.109],
      ],
      0x34343d,
    );
    lathe(
      [
        [h - 0.089, 0.114],
        [h - 0.044, 0.114],
        [h - 0.026, 0.106],
      ],
      0xe3ae57,
    );
    for (let i = 0; i < 3; i++) {
      const y = h - 0.116 - 0.038 * i;
      lathe(
        [
          [y - 0.029, 0.11],
          [y - 0.017, 0.124],
          [y, 0.11],
        ],
        i === 1 ? 0xe3b674 : 0xc68f54,
      );
    }
  }
  const rails = [
    [
      [13.99, 19.23],
      [13.67, 20.54],
      [11.87, 20.54],
      [9.89, 20.54],
      [9.89, 22.23],
      [9.89, 23.85],
      [11.85, 23.85],
    ],
    [
      [17.07, 19.23],
      [17.2, 20.6],
      [17.2, 22.2],
      [17.2, 23.85],
      [15.19, 23.85],
    ],
  ];
  for (const rail of rails)
    for (let i = 0; i < rail.length; i++) {
      const [x, z] = rail[i];
      bollard(x, z, 1);
      if (!i) continue;
      const [a, b] = rail[i - 1];
      sweep(
        Array.from({ length: 11 }, (_, j) => {
          const f = j * 0.1;
          return [x + (a - x) * f, 0.393 - 0.77 * f * (1 - f), z + (b - z) * f, 0.024];
        }),
        0xd6a365,
        7,
        0.12,
      );
    }

  // Anchor the quay with a wide face beam and salt-whitened capping. Two
  // small lamps guide the eye to the gap in the first row of rocks.
  slab(13.5, 0.046, 24.47, 4.038, 0.088, 0.29, 0x503536, 0x8a5543, 0.031);
  for (const [x, z, r] of [
    [9.58, 22.45, 1.99],
    [13.57, 19.54, 1.01],
    [17.42, 21.45, 2.98],
  ])
    slab(x, 0.05, z, 0.084, r, 0.21, 0x603437, 0x9f5541, 0.031);
  for (const [x, z] of [rails[0][0], rails[1][0]]) {
    at(x, z);
    const lamp = (c, profile) =>
      sweep(
        profile.map(([y, r]) => [x, y, z, r]),
        c,
        8,
      );
    lamp(0x2f3f43, [
      [0.538, 0.1],
      [0.608, 0.16],
      [0.642, 0.135],
    ]);
    lamp(0xffdb83, [
      [0.637, 0.107],
      [0.672, 0.137],
      [0.867, 0.137],
      [0.903, 0.116],
    ]);
    for (let i = 0; i < 4; i++) {
      const a = x + 0.128 * sin((tau * i) / 4),
        b = z + 0.128 * cos((tau * i) / 4);
      sweep(
        [
          [a, 0.616, b, 0.019],
          [a, 0.901, b, 0.019],
        ],
        0x3a3a3b,
      );
    }
    lamp(0xd69545, [
      [0.888, 0.156],
      [0.91, 0.156],
      [0.92, 0.129],
    ]);
    lamp(0x285750, [
      [0.905, 0.17],
      [0.93, 0.17],
      [1.047, 0.036],
      [1.058, 0.001],
    ]);
  }

  // The northern passage passes beneath two wind-bent trees. A matching
  // pair is visible across the spring, beyond the cut.
  for (const [u, v, k] of [
    [12.48, 5.7, 0.93],
    [17.76, 5.5, 0.9],
    [20.75, 5.64, 1.06],
    [23.53, 5.9, 0.94],
    [26.61, 5.77, 1.15],
    [10.8, 8.45, 1.16],
    [8.39, 7.41, 1.33],
    [12.29, 11.95, 0.77],
    [9.97, 10.66, 0.84],
    [21.72, 10.84, 0.63],
  ])
    elder(u, v, k);
  bower(12.48, 5.7, 1, 0.91);
  bower(17.76, 5.5, -1, 1.13);
  for (let i = 0; i < 13; i++) {
    const u = 2 + i * 2.31 + rand(-0.51, 0.42);
    tree(u, rand(-2.7, -0.71), rand(1.22, 1.68));
    // Do not leave a visible trunk in the opening behind the warp.
    tree(abs(u + 0.58 - 14.5) < 1.29 ? 12.89 : u + 0.58, rand(1.54, 3.49), rand(0.98, 1.47));
  }
  for (const [u, v, s] of [
    [18.44, 6.9, 0.59],
    [20.58, 10.16, 0.41],
    [23.01, 10.68, 0.42],
    [11.98, 9.46, 0.55],
    [14.11, 12.77, 0.4],
    [15.7, 12.83, 0.46],
    [6.16, 7.12, 1.11],
    [26.91, 8.71, 0.67],
    [26.68, 11.43, 0.52],
    [28.34, 7.81, 0.93],
  ])
    tree(u, v, s);
  for (const { x, z } of map.signs) {
    sign(x, z);
    at(x, z);
    for (const side of [-1, 1]) {
      stone(x + side * 0.36, -0.02, z + 0.13, 0.23, 0.17, 0.27, 0x79624e, 0xa2b14f);
      fan(x + side * 0.45, 0.03, z + 0.1, 0.26);
      drift(x + side * 0.39, 0.012, z + 0.25, 0.32, true);
    }
  }

  // The outer terraces are too steep to take root. Turquoise water runs
  // below layers of pale ochre cliff, alternating with seams of schist.
  const warm = [0xc18d67, 0xb98564, 0xbb8866, 0x996452, 0xaf7961, 0xd09c74];
  function crag(u, v, r, h, shade = 0) {
    at(u, v);
    const light = shade ? 0x749447 : pick([0xdba476, 0xc2b86c, 0xd7a476, 0xdcb483]);
    stone(u, -0.13, v, r, h, r * 0.81, pick(warm), light);
    for (let j = 0; j < 3; j++) {
      const a = turn(),
        d = rand(0.7, 1.06) * r;
      const x = u + d * cos(a),
        z = v + d * 0.69 * sin(a);
      if (landing(x, z) || !map.solid(round(x), round(z))) continue;
      const k = rand(0.23, 0.53) * r,
        height = rand(0.28, 0.8) * h;
      stone(x, -0.12, z, k, height, k * 0.76, pick(warm), light);
      if (shade && rand() < 0.63) fan(x, height - 0.19, z, 0.25, 8, 0x496a42, 0xbed95d);
    }
    if (shade)
      for (let i = 0; i < 5; i++) {
        const a = turn(),
          p = rand(0.03, 0.6);
        fan(
          u + p * r * cos(a),
          h * (0.96 - p * p * 0.33) - 0.15,
          v + p * r * 0.7 * sin(a),
          rand(0.22, 0.44),
          11,
          0x366f42,
          0xbccd5a,
        );
      }
  }
  for (const [u, v, r, h] of [
    [4.74, 13.5, 2.22, 2.7],
    [6.57, 15.92, 2.43, 2.23],
    [8.96, 16.19, 1.29, 1.82],
    [9.44, 13.79, 1.48, 1.6],
    [11.56, 14.43, 1.83, 1.68],
    [13.31, 14.39, 1.16, 1.18],
    [15.65, 13.61, 1.36, 1.55],
    [17.45, 13.74, 1.28, 1.91],
    [18.74, 12.43, 1.19, 1.76],
    [20.34, 12.57, 1.3, 1.67],
    [22.34, 12.68, 1.14, 1.48],
    [27.18, 10.54, 1.14, 1.79],
    [28.51, 12.3, 1.46, 1.58],
    [29.32, 8.53, 1.47, 2.1],
    [28.72, 5.14, 1.52, 1.98],
    [30.91, 6.51, 1.62, 1.82],
    [30.41, 2.65, 1.96, 2.35],
  ])
    crag(u, v, r, h, 1);

  // Wide bedding planes run parallel to the two long paths. A few
  // interrupted brows carry the light, with cooler seams in the shade.
  function shelf(x, z, length, width, h, yaw, green = false) {
    at(x, z, ROCK);
    const c = cos(yaw),
      s = sin(yaw);
    const skin = green ? 0xaca55e : 0xc6966f;
    const n = 24,
      p = turn();
    let prev;
    // Soft corners and a shallow inward dip partway along the brow.
    const bevel = (t) => Math.sign(t) * abs(t) ** 0.48;
    for (const [r, t, rim, k] of [
      [0.87, -0.49, 0, 0.66],
      [1, 0.18, 0, 0.78],
      [0.94, 0.36, 0.13, 0.77],
      [0.99, 0.42, 0.23, 0.97],
      [0.93, 0.68, 0.34, 0.87],
      [0.85, 0.8, 0.5, 0.85],
      [0.81, 0.88, 0.88, 1],
      [0.62, 0.99, 1, 1],
    ]) {
      const start = next();
      for (let i = 0; i < n; i++) {
        const a = (tau * i) / n;
        const e = 0.049 * sin(3 * a + p) + 0.027 * cos(6 * a + p);
        const u = length * bevel(cos(a)) * (r + e);
        const v = width * bevel(sin(a)) * (r + e * 1.33) + 0.079 * cos(6 * a + t);
        const y = h * (t + 0.062 * u + r * 0.055 * sin(4 * a + p));
        point(x + c * u - s * v, y, z + c * v + s * u, mix(0x975842, skin, rim), k + 0.46 * e);
      }
      if (prev != null) join(prev, start, n);
      prev = start;
    }
    const top = point(x, h, z, skin);
    for (let i = 0; i < n; i++) tri(top, prev + ((i + 1) % n), prev + i);
  }
  for (const [x, z, l, w, h, a] of [
    [10.6, 18.34, 1.83, 0.75, 0.59, 0.047],
    [13.27, 18.19, 1.19, 0.59, 0.41, -0.073],
    [18.49, 18.29, 1.96, 0.74, 0.52, 0.082],
    [21.71, 17.92, 1.76, 0.81, 0.81, 0.11],
    [24.15, 17.49, 1.69, 0.65, 0.61, -0.21],
    [26.41, 16.67, 1.67, 0.91, 0.73, -0.39],
  ])
    shelf(x, z, l, w, h, a);
  for (const [x, z, l, w, h, a] of [
    [10.46, 15.55, 1.73, 0.78, 0.66, 0.1],
    [13.08, 15.54, 1.43, 0.64, 0.78, -0.05],
    [16.76, 14.71, 1.9, 0.66, 0.69, -0.117],
    [19.52, 13.95, 1.48, 0.61, 0.67, -0.01],
    [21.96, 13.82, 1.54, 0.69, 0.54, 0.026],
  ])
    shelf(x, z, l, w, h, a, true);

  // Tie the terraces to the blocked cells, allowing slightly more headroom
  // immediately south of a walkable tile so a hero is never behind a crown.
  for (let j = 4; j <= 19; j++)
    for (let i = 7; i <= 30; i++) {
      if (!map.solid(i, j) || landing(i, j) || map.water(i, j) || (i === 16 && j === 7)) continue;
      if (abs(i - 14.5) < 1.5 && j <= 5) continue;
      if (j === 18 && i >= 10 && i <= 25 && i !== 11 && i !== 19 && i !== 22) continue;
      if (j === 17 && i >= 20 && i <= 26 && i !== 20 && i !== 25) continue;
      if (j === 16 && i >= 10 && i <= 14) continue;
      if (j === 15 && i >= 15 && i <= 18 && i !== 15) continue;
      if (j === 14 && i >= 19 && i <= 23 && i !== 21) continue;
      const front = !map.solid(i, j - 1) && !map.water(i, j - 1);
      const edge =
        front ||
        [
          [0, 1],
          [1, 0],
          [-1, 0],
        ].some(([a, b]) => !map.solid(i + a, j + b));
      const x = i + rand(-0.11, 0.11),
        z = j + rand(-0.117, 0.117);
      const s = edge ? rand(0.55, 0.81) : rand(0.76, 1.04);
      at(x, z);
      const forest = i < 27 && (j < 8 || (j < 12 && i < 24) || (j <= 13 && i <= 16));
      if (forest) {
        bank(x, z, s, edge);
        if (edge && rand() < 0.65) drift(x, 0.012, z + 0.38, 0.46, true);
      } else {
        const h = front ? rand(0.38, 0.68) : edge ? rand(0.56, 1.02) : rand(0.91, 1.45);
        const moss = j <= 15 && rand() < 0.68;
        stone(x, -0.12, z, s, h, s * 0.93, pick(warm), moss ? 0xadb553 : 0xd7a273);
        if (moss) fan(x, h - 0.17, z, 0.29, 11, 0x496c35, 0xd4db5d);
        if (edge && rand() < 0.44 && water.out(x, z + 0.41) < -0.86)
          drift(x, 0.014, z + 0.38, rand(0.29, 0.55));
      }
    }

  // Patches of salt-tolerant flowers and powdery ledge gravel break up the
  // road shoulder. Do not place any clumps over the cut stairs or the sign.
  for (let j = 0; j < 163; j++) {
    const x = rand(9.5, 27.17),
      z = rand(6.82, 17.54);
    if (landing(x, z) || map.solid(round(x), round(z)) || map.water(round(x), round(z))) continue;
    let dist = 5;
    for (let i = 1; i < road.length; i++) {
      const [u, v] = road[i - 1],
        [a, b] = road[i],
        dx = a - u,
        dz = b - v;
      const k = min(1, max(0, ((x - u) * dx + (z - v) * dz) / (dx * dx + dz * dz)));
      dist = min(dist, hypot(x - u - k * dx, z - v - k * dz));
    }
    if (dist < 0.87 || z > 17.03) continue;
    at(x, z);
    drift(x, 0, z, rand(0.27, 0.55), z < 11);
  }
  for (const [x, z, r, h] of [
    [7.2, 19.5, 0.65, 0.65],
    [8.9, 18.94, 0.67, 0.59],
    [11.1, 18.72, 0.49, 0.42],
    [19.48, 18.77, 0.64, 0.68],
    [20.38, 19.23, 0.43, 0.38],
    [22.26, 19.59, 0.7, 0.93],
    [25.34, 19.1, 0.67, 0.58],
    [27.74, 17.96, 0.92, 1.12],
    [29.55, 16.23, 0.48, 0.53],
    [30.08, 15.46, 0.74, 0.74],
    [31.22, 12.53, 0.74, 1.15],
    [31.27, 10.34, 0.87, 0.64],
  ])
    water.stack({ x, z, h, r, warm: 0.83, cap: 0.27 });
  // Recesses between stair stones carry orchids and salt grass. More
  // distant stacks are left bare for contrast against the dark foliage.
  for (let i = 0; i < 155; i++) {
    const t = rand(0.01, road.length - 1.001),
      j = Math.floor(t),
      k = t - j;
    const [a, b] = road[j],
      [u, v] = road[j + 1],
      dx = u - a,
      dz = v - b;
    const d = ((rand() < 0.5 ? 1 : -1) * rand(0.93, 1.42)) / hypot(dx, dz);
    const x = a + k * dx - dz * d,
      z = b + k * dz + dx * d;
    if (z > 17.3 || z < 4.27 || (x > 23 && abs(z - 12) < 1.48)) continue;
    if (map.solid(round(x), round(z))) continue;
    const h = rand(0.134, 0.232);
    sedge(x, 0, z, h, 0x4d7f3d, 0xcdeb5f);
    if (rand() < 0.18) drift(x, 0.018, z, 0.242, z < 9);
  }
  ridge();
  finish();
}
