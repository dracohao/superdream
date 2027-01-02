// Field objects for the --props build.
// Model space is one tile. +Z is the path-facing side of each garden.
import { labModels } from "./labProps.mjs";
import { leagueDoors } from "./leagueDoors.mjs";
import * as T from "three";
import launch from "./ferry.mjs";
import geode from "./obstacle.mjs";
import boulder from "./boulder.mjs";
const { PI, sin, cos, abs, max, pow } = Math;
const tau = 2 * PI;
const vec = (p) => new T.Vector3(...p);
const tint = (color, value = 1) => new T.Color(color).multiplyScalar(value);

function mesh(parent, geo, color, position) {
  const node = new T.Mesh(geo, new T.MeshBasicMaterial({ color }));
  if (position) node.position.set(...position);
  parent.add(node);
  return node;
}
function form(parent, vertices, colors, triangles) {
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.setIndex(triangles);
  geo.computeVertexNormals();
  return mesh(parent, geo, 0xffffff);
}
function oval(parent, p, radii, color, n = 12) {
  const node = mesh(parent, new T.SphereGeometry(1, n, max(4, n >> 1)), color, p);
  node.scale.set(...radii);
  return node;
}
function stalk(parent, points, radius, color) {
  mesh(
    parent,
    new T.TubeGeometry(new T.CatmullRomCurve3(points.map(vec)), points.length * 2, radius, 6, false),
    color,
  );
}
// Rows are [height, radius, color, offsetX, offsetZ]. A repeating radial
// wave can carve lobes into the skin without a faceted outline.
function lathe(parent, rows, count = 20, wave = () => 1, depth = 1) {
  const p = [],
    c = [],
    index = [];
  rows.forEach(([y, r, color, x = 0, z = 0], j) => {
    for (let i = 0; i < count; i++) {
      const a = (i * tau) / count,
        s = r * wave(a, j);
      p.push(x + s * cos(a), y, z + depth * s * sin(a));
      c.push(...tint(color).toArray());
      if (j === 0) continue;
      const b = j * count + i,
        d = j * count + ((i + 1) % count);
      index.push(b - count, b, d, b - count, d, d - count);
    }
  });
  return form(parent, p, c, index);
}

// Each blade curls down at its tip, folds along a pale midrib and darkens
// towards the stem. Darker lower tiers give the crown a clear silhouette.
function leaf(parent, origin, angle, span, width, rise, color, arch, twist = 0) {
  const p = [],
    c = [],
    index = [];
  const v = cos(angle),
    u = sin(angle);
  for (let j = 0; j <= 6; j++) {
    const t = j / 6,
      w = width * (0.025 + sin(t * PI) ** 0.79 * (0.72 + 0.42 * t));
    const length = span * t,
      bowl = sin(t * PI) * arch;
    for (const [k, side] of [-1, -0.16, 0, 0.16, 1].entries()) {
      const across = side * w + twist * t * t * 0.29;
      const y = rise * t + bowl + 0.3 * w * (1 - abs(side)) + side * twist * sin(PI * t);
      p.push(origin[0] + v * length - u * across, origin[1] + y, origin[2] + u * length + v * across);
      const tone = tint(color, 0.46 + 0.62 * t).lerp(tint(0xeafa86), (k === 2 ? 0.18 : 0) + 0.13 * t * t);
      c.push(...tone.toArray());
      if (j && k) {
        const b = p.length / 3 - 1;
        index.push(b - 6, b - 5, b, b - 6, b, b - 1);
      }
    }
  }
  return form(parent, p, c, index);
}

// A brass-capped, faceted bottle marks a pickup.
function pickup() {
  const root = new T.Group();
  mesh(root, new T.CylinderGeometry(0.12, 0.19, 0.29, 8), 0x22bba9, [0, 0.155, 0]);
  mesh(root, new T.CylinderGeometry(0.08, 0.12, 0.06, 8), 0x9beccd, [0, 0.33, 0]);
  mesh(root, new T.CylinderGeometry(0.09, 0.09, 0.075, 8), 0xfab94b, [0, 0.397, 0]);
  return root;
}

// Polygonal edges only on the broken earth. The humus slopes back into
// grass around the tile instead of leaving a raised square after picking.
function soil(root, wet) {
  const k = wet ? 0.52 : 1;
  lathe(
    root,
    [
      [-0.048, 0.506, 0x58372e],
      [0.026, 0.506, tint(0x814436, k)],
      [0.071, 0.438, tint(0xac6940, k)],
      [0.078, 0.32, tint(0x8d5031, k)],
      [0.085, 0.002, tint(0x612f22, k)],
    ],
    22,
    (a) => 1 + 0.024 * sin(7 * a) + 0.04 * cos(5 * a),
    0.87,
  );
  for (let i = -2; i <= 2; i++) {
    const x = i * 0.155,
      z = 0.321 - 0.031 * i * i;
    stalk(
      root,
      [
        [x, 0.063, -z],
        [x - 0.016, 0.076, 0],
        [x + 0.011, 0.062, z],
      ],
      0.038,
      tint(0xa4653f, k),
    );
  }
  for (let i = 0; i < 25; i++) {
    const a = (i * tau) / 25,
      r = 0.028 + 0.021 * (1 + cos(i * 7)) * 0.5;
    oval(
      root,
      [0.434 * cos(a), 0.063, 0.375 * sin(a)],
      [r, 0.032, 0.04],
      tint([0xda9564, 0x894625, 0xb87945][i % 3], k),
      6,
    );
  }
}

// Positions are shared with Swift. The first two hang on the near boughs
// so a normal first harvest is clear from the south or either side.
export const branches = [
  [-0.328, 0.816, 0.274, -0.28],
  [0.295, 0.884, 0.295, 0.34],
  [0.4, 0.654, 0.022, 1.26],
  [-0.391, 0.73, 0.005, -1.12],
  [0.19, 0.7, -0.335, 2.54],
  [-0.218, 0.652, -0.337, -2.28],
  [0.002, 0.91, 0.29, 0.1],
  [0.262, 0.943, -0.066, 0.77],
  [-0.252, 0.937, -0.051, -0.64],
  [-0.002, 0.902, -0.27, 2.9],
  [0.011, 0.503, 0.35, 0.07],
  [0.29, 0.495, -0.157, 1.62],
  [-0.282, 0.499, -0.186, -1.49],
  [-0.136, 1.076, 0.118, -0.42],
  [0.135, 1.09, -0.07, 1.41],
];
function flower(root, x, y, z, angle) {
  const bud = new T.Group();
  root.add(bud);
  bud.position.set(x, y, z);
  bud.rotation.set(-0.67, angle, 0, "YXZ");
  for (let i = 0; i < 5; i++) {
    const a = (tau * i) / 5;
    const petal = oval(
      bud,
      [0.063 * sin(a), 0.063 * cos(a), 0.018],
      [0.047, 0.071, 0.029],
      i === 1 ? 0xffdbda : 0xfff8ee,
      8,
    );
    petal.rotation.set(0.28, 0, -a, "ZXY");
  }
  oval(bud, [0, 0, 0.036], [0.039, 0.039, 0.036], 0xffaa35, 9);
  for (let i = 0; i < 5; i++)
    oval(bud, [0.022 * cos(i * 1.257), 0.022 * sin(i * 1.257), 0.06], [0.011, 0.011, 0.014], 0xffef62, 5);
}

function crown(root, cuttable = false) {
  const rows = cuttable
    ? [
        [-0.04, 0.173, 0x49312f],
        [0.132, 0.119, 0x85523c, 0.019],
        [0.395, 0.083, 0xb07041, -0.014],
        [0.66, 0.059, 0x9a4829, 0.035],
        [1.125, 0.018, 0xa37c36, -0.008],
      ]
    : [
        [0.046, 0.081, 0x593425],
        [0.28, 0.052, 0x8a4534, -0.018],
        [0.609, 0.038, 0x93612e, 0.019],
        [0.95, 0.023, 0x929139, -0.014],
        [1.118, 0.005, 0x608539],
      ];
  lathe(root, rows, 12, (a) => 1 + 0.11 * cos(5 * a));
  if (cuttable) {
    for (let i = 0; i < 5; i++) {
      const a = i * 1.257;
      stalk(
        root,
        [
          [0.035 * cos(a), 0.197, 0.035 * sin(a)],
          [0.081 * cos(a), 0.067, 0.081 * sin(a)],
          [0.194 * cos(a), 0.014, 0.194 * sin(a)],
        ],
        0.044,
        0x72452f,
      );
      leaf(root, [0, 0.01, 0], a + 0.81, 0.29, 0.078, 0.068, 0x709f43, 0.084);
    }
  }
  const golds = [0x85be38, 0xb2d549, 0x71b837, 0x65b048];
  const greens = cuttable
    ? [0x206f49, 0x257c41, 0x359353, 0x579e32]
    : [0x288d58, 0x46a734, 0x238953, 0x399839];
  for (let i = 0; i < 10; i++) {
    const a = i * 2.4,
      y = 0.407 + 0.053 * i,
      l = 0.295 - 0.0139 * i;
    const x = l * cos(a),
      z = l * sin(a);
    stalk(
      root,
      [
        [0, y - 0.112, 0],
        [x * 0.57, y + 0.02, z * 0.57],
        [x, y + 0.091, z],
      ],
      0.022,
      0x728334,
    );
    leaf(root, [x, y + 0.091, z], a + 0.12, 0.22, 0.08, 0.036, greens[i % 4], 0.051);
  }
  const tiers = cuttable
    ? [
        [0.653, 0.48, 13, -0.213],
        [0.79, 0.431, 13, -0.133],
        [0.943, 0.382, 11, -0.082],
        [1.039, 0.279, 9, 0.01],
        [1.124, 0.162, 7, 0.114],
      ]
    : [
        [0.474, 0.404, 11, -0.078],
        [0.553, 0.435, 13, -0.072],
        [0.668, 0.42, 13, -0.096],
        [0.843, 0.375, 11, -0.102],
        [0.937, 0.323, 9, -0.033],
        [1.045, 0.249, 8, 0.051],
      ];
  for (const [level, [y, r, n, tilt]] of tiers.entries()) {
    for (let i = 0; i < n; i++) {
      const a = (tau * i) / n + 2.4 * level,
        top = level >= tiers.length - 2;
      const color = (top ? golds : greens)[(i + level * 3) % 4];
      leaf(
        root,
        [0, y, 0],
        a,
        r + 0.024 * cos(a * 5 + i),
        r * 0.405,
        tilt + 0.044 * cos(a * 3),
        color,
        r * (0.27 + 0.07 * sin(a * 5)),
        0.027 * sin(a * 3 + level),
      );
    }
  }
  for (let i = 0; i < 4; i++)
    leaf(root, [0, 1.045, 0], i * 2.4, 0.148, 0.067, 0.194 + 0.043 * sin(i), golds[i], 0.059);
  return root;
}

function plot(stage, wet = false) {
  const root = new T.Group();
  soil(root, wet);
  if (stage === 0) return root;
  if (stage === 1) {
    for (let i = 0; i < 5; i++) {
      const a = (tau * i) / 5;
      oval(
        root,
        [0.094 * cos(a), 0.116, 0.08 * sin(a)],
        [0.117, 0.089, 0.099],
        tint([0x9b5634, 0xc68346, 0x9c6536][i % 3], wet ? 0.5 : 1),
        9,
      );
    }
    oval(root, [0, 0.18, 0], [0.044, 0.039, 0.054], 0xe8a355, 9);
    return root;
  }
  if (stage === 2 || stage === 3) {
    const h = stage === 2 ? 0.283 : 0.564;
    stalk(
      root,
      [
        [0, 0.069, 0],
        [-0.031, h * 0.69, 0],
        [0, h, 0.012],
      ],
      0.028,
      0x86ad34,
    );
    for (let i = 0; i < (stage === 2 ? 3 : 8); i++) {
      const a = i * 2.42 - 0.142,
        l = i < 3 ? 0.234 : 0.317;
      leaf(
        root,
        [-0.013, h - 0.04 - 0.035 * i, 0],
        a,
        l,
        0.106,
        i < 2 ? 0.129 : 0.016,
        [0x91cf32, 0x7bc539, 0x44a247, 0x2e9653][i % 4],
        0.103,
        0.038 * cos(i),
      );
    }
    return root;
  }
  crown(root);
  for (const [i, [x, y, z, angle]] of branches.entries()) {
    if (stage === 4 && i > 7) continue;
    const stem = y + (stage === 4 ? 0.038 : 0.116);
    stalk(
      root,
      [
        [x * 0.31, stem - 0.027, z * 0.31],
        [x * 0.88, stem + 0.046, z * 0.88],
        [x, stem, z],
      ],
      0.012,
      0x709835,
    );
    leaf(
      root,
      [x * 0.82, stem + 0.027, z * 0.82],
      angle + 2.16,
      0.154,
      0.062,
      0.023,
      [0x86bb33, 0x57a943, 0x67b834][i % 3],
      0.05,
    );
    if (stage === 4) flower(root, x, y, z, angle);
  }
  return root;
}

// Skin, second color, hanging profile, longitudinal ribs. Ordered by the
// berry table in the local cartridge. One mesh can supply a whole harvest.
const skins = [
  [0xe53b2e, 0xff8564, "cherry"],
  [0x8352be, 0xedcc6d, "nut", 6],
  [0xff9674, 0xffdc95, "peach", 2],
  [0x5ba3ea, 0x8fe8de, "drop", 3],
  [0xffcf22, 0xfff497, "spots", 6],
  [0xf64d1d, 0xffdc54, "apple", 4],
  [0x3666d3, 0x77dffa, "oran"],
  [0xff9368, 0xffdc99, "hook", 5],
  [0x64b345, 0xb6ef4a, "melon", 5],
  [0xffbd39, 0xffe966, "pear", 5],
  [0xed8962, 0xffea91, "fig", 5],
  [0x7957d3, 0x42358a, "grape"],
  [0xf48570, 0xf4d572, "hook"],
  [0x62ba54, 0xebe477, "melon", 6],
  [0xe37e32, 0xffdf85, "pumpkin", 6],
  [0xe54b19, 0xffad20, "grape"],
  [0x5c359b, 0xa766ed, "grape"],
  [0xf88b7d, 0xffe68a, "drop", 5],
  [0x72c333, 0xc2ef6a, "pear"],
  [0xedbe41, 0xfff293, "pine", 6],
  [0xf36428, 0xffbd44, "crown", 4],
  [0x6377df, 0x8edcfa, "rib", 3],
  [0xf39858, 0xffed7d, "pear", 3],
  [0x70bd24, 0xffec54, "melon", 7],
  [0xebae2b, 0xfff44b, "apple"],
  [0xec3620, 0xff8e3e, "star", 5],
  [0xac61b8, 0xf1a4ed, "grape"],
  [0xf87e6e, 0xffdd95, "apple"],
  [0x4d9e45, 0xf7e38c, "star", 8],
  [0xeacea9, 0xffff4c, "lemon", 4],
  [0xe44434, 0xff9886, "rib", 6],
  [0x79549c, 0xb29967, "nut", 4],
  [0xff9982, 0x93ca5b, "melon", 5],
  [0x499f2b, 0x8fd444, "star", 10],
  [0x8251c5, 0xc89bfc, "drop", 3],
  [0xf5bd49, 0xfff0bc, "spots", 5],
  [0x675997, 0xdec069, "melon", 4],
  [0x498546, 0xbdea74, "star", 5],
  [0xe87940, 0xffbd81, "pine", 7],
  [0x4d6bb0, 0xabc549, "nut", 2],
  [0xe86c4e, 0xffad74, "star", 5],
  [0x59bf41, 0xdaff89, "pear", 5],
  [0x987b63, 0xffebdc, "hook", 3],
];
function fruit(id) {
  const root = new T.Group();
  const [tone, accent, kind, lobes = 0] = skins[id - 1];
  const peach = kind === "peach",
    bent = kind === "hook",
    star = kind === "star";
  const profile =
    {
      pear: [
        [-1, 0],
        [-0.95, 0.55],
        [-0.67, 0.91],
        [-0.34, 0.99],
        [0.25, 0.84],
        [0.69, 0.55],
        [0.95, 0.27],
        [1, 0],
      ],
      fig: [
        [-1, 0],
        [-0.91, 0.67],
        [-0.52, 1],
        [0.15, 0.75],
        [0.68, 0.28],
        [0.99, 0.18],
        [1, 0],
      ],
      drop: [
        [-1, 0],
        [-0.89, 0.45],
        [-0.22, 0.83],
        [0.32, 0.92],
        [0.71, 0.71],
        [0.95, 0.37],
        [1, 0],
      ],
      rib: [
        [-1, 0],
        [-0.84, 0.39],
        [-0.65, 0.64],
        [-0.5, 0.48],
        [-0.28, 0.65],
        [0, 0.53],
        [0.22, 0.74],
        [0.47, 0.62],
        [0.67, 0.74],
        [1, 0],
      ],
      peach: [
        [-1, 0],
        [-0.86, 0.53],
        [-0.55, 0.92],
        [-0.09, 1],
        [0.49, 0.88],
        [0.86, 0.6],
        [1, 0.27],
        [0.89, 0],
      ],
      apple: [
        [-0.86, 0],
        [-0.97, 0.46],
        [-0.78, 0.8],
        [-0.04, 1],
        [0.55, 0.99],
        [0.96, 0.51],
        [0.86, 0],
      ],
      pumpkin: [
        [-0.78, 0],
        [-0.86, 0.38],
        [-0.51, 0.94],
        [-0.25, 1],
        [0.21, 0.87],
        [0.66, 0.42],
        [1, 0.25],
        [1, 0],
      ],
      lemon: [
        [-1, 0],
        [-0.7, 0.34],
        [0, 0.88],
        [0.58, 0.65],
        [1, 0],
      ],
      hook: [
        [-1, 0],
        [-0.9, 0.27],
        [-0.52, 0.53],
        [0.05, 0.78],
        [0.52, 0.85],
        [0.88, 0.58],
        [1, 0],
      ],
      nut: [
        [-0.87, 0],
        [-0.68, 0.69],
        [-0.26, 1],
        [0.11, 0.91],
        [0.54, 0.69],
        [1, 0.22],
        [1, 0],
      ],
      star: [
        [-1, 0],
        [-0.64, 0.59],
        [-0.33, 0.77],
        [0, 1],
        [0.27, 0.73],
        [0.68, 0.5],
        [1, 0],
      ],
    }[kind] ??
    Array.from({ length: 13 }, (_, i) => {
      const a = PI * (i / 12 - 0.5);
      return [sin(a), cos(a)];
    });
  const cherry = kind === "cherry",
    oran = kind === "oran";
  const w = cherry ? 0.115 : oran ? 0.14 : 0.128;
  const h =
    kind === "pear" || kind === "fig" || kind === "hook" ? 0.15 : cherry ? 0.111 : oran ? 0.124 : 0.13;
  const rows = profile.map(([y, r]) => {
    const low = kind === "nut" || kind === "apple" || bent;
    const t = low ? (y < -0.31 ? 1 : 0) : 0.07 + 0.61 * ((1 + y) * 0.5) ** 2;
    const color = tint(tone, 0.68 + 0.31 * (1 + y)).lerp(tint(accent), t);
    return [y * h, r * w, color, bent ? 0.083 * (y - 0.14) * (1 - y) : 0];
  });
  lathe(
    root,
    rows,
    max(24, lobes * 6),
    (a, j) => {
      const edge = star ? max(0, cos(lobes * a)) ** 4 * 0.45 : 0;
      const ridges = kind === "melon" ? 0.12 : peach ? 0.105 : 0.043;
      return 1 + edge - (lobes ? ridges * cos(lobes * a + j * 0.076) : 0);
    },
    0.95,
  );
  if (cherry) {
    stalk(
      root,
      [
        [0, 0.097, 0],
        [0.053, 0.144, 0.03],
        [0.077, 0.194, 0.02],
        [0.041, 0.23, 0.015],
        [-0.04, 0.21, 0],
        [-0.02, 0.161, -0.014],
        [0, 0.15, -0.015],
      ],
      0.012,
      0x85bf2a,
    );
    leaf(root, [0.046, 0.157, 0], 0.29, 0.136, 0.046, 0.049, 0xb8dc37, 0.053);
  } else if (oran) {
    // The pale eye of the fruit is offset to one side of the stem.
    const eye = lathe(
      root,
      [
        [-0.017, 0.048, 0x414994],
        [0.004, 0.044, 0x98b4ed],
        [0.012, 0.038, 0xcde4ff],
        [0.006, 0.024, 0x7a95cb],
        [0.004, 0, 0x4654a1],
      ],
      16,
    );
    eye.position.set(0.045, 0.102, 0.044);
    eye.rotation.set(0.44, 0, -0.46);
  } else if (kind === "grape") {
    for (let i = 0; i < 19; i++) {
      const y = -0.82 + i * 0.093,
        r = 0.101 * Math.sqrt(1 - y * y),
        a = i * 2.4;
      oval(
        root,
        [r * cos(a), y * 0.115, r * sin(a)],
        [0.048, 0.047, 0.048],
        tint(tone).lerp(tint(accent), (i % 4) / 5),
        9,
      );
    }
  } else if (kind === "spots" || kind === "pear") {
    for (let i = 0; i < 10; i++) {
      const a = i * 2.4,
        y = (i % 4) * 0.045 - 0.095,
        r = 0.126 - (y + 0.036) ** 2 * 3.64;
      oval(root, [r * cos(a), y, r * sin(a)], [0.013, 0.015, 0.014], tint(tone, 0.47), 7);
    }
  }
  if (kind === "apple" || kind === "pine" || id === 4 || peach || id === 26 || kind === "grape") {
    const n = peach ? 4 : 6;
    for (let i = 0; i < n; i++) {
      const a = (i * tau) / n,
        long = kind === "apple" && i < 2;
      leaf(
        root,
        [0, peach ? -0.111 : 0.115, 0],
        a,
        long ? 0.191 : 0.106,
        0.043,
        long ? 0.104 : peach ? 0.042 : kind === "pine" ? 0.094 : -0.039,
        i % 2 ? 0x78bc28 : 0x2d9351,
        0.043,
      );
    }
  }
  const spec = tint(accent).lerp(tint(0xfffdf1), 0.61);
  const shine = oval(root, [-w * 0.45, h * 0.41, w * 0.74], [0.027, 0.017, 0.009], spec, 9);
  shine.rotation.set(-0.45, -0.57, 0.52);
  oval(root, [-w * 0.18, h * 0.56, w * 0.77], [0.009, 0.009, 0.008], spec, 6);
  return root;
}

export function* models() {
  yield ["launch", launch()];
  yield* labModels();
  yield* leagueDoors();
  yield ["item", pickup()];
  yield ["smash", geode()];
  yield ["boulder", boulder()];
  yield ["sapling", crown(new T.Group(), true)];
  for (let stage = 0; stage <= 5; stage++) {
    yield ["plot-" + stage, plot(stage)];
    if (stage > 0 && stage < 5) yield ["plot-" + stage + "-wet", plot(stage, true)];
  }
  for (const id of skins.keys()) yield ["fruit-" + (id + 1), fruit(id + 1)];
}
