// Rustboro House 2. Mother and daughter face each other west of the table.
import { rustboro } from "./11.10.mjs";

export const indoor = true;
export const name = "Rustboro City · Family Home";
export const actors = { 1: 7, 2: 1 };

const { sin, cos, PI } = Math;
const sides = [-1, 1],
  tau = 2 * PI;
const ink = 0x32233b,
  bark = 0x8a4234,
  tan = 0xc37a42,
  biscuit = 0xf6b566;
const red = 0xd83d4a,
  rose = 0xed5b68,
  pink = 0xff9d99,
  gold = 0xffb737;
const cream = 0xfff6d9,
  butter = 0xffdf7e,
  mint = 0x98e0bb,
  teal = 0x269994;
const leaf = 0x67ad46,
  green = 0x2f8262,
  blue = 0x4389be,
  lilac = 0x8d71c2;

export default function familyHouse(brush) {
  const {
    at,
    slab,
    panel,
    turn,
    disc,
    button,
    oval,
    cord,
    cloth,
    inlay,
    flat,
    star,
    finish,
    pot,
    stack,
    windowsAndTrim,
    rug,
    familyWall,
    table,
  } = rustboro(brush, {
    paint: 0x267a7e,
    trim: 0x7dd6bf,
    fabric: rose,
    lining: butter,
    wall: 0xffdc82,
    floor: [0xefbd80, 0xdca46d],
    rug: 0xffa568,
    pot: 0xfff4c4,
    fruit: rose,
    sky: 0x81dfef,
    windows: [
      [3.312, 1.397],
      [9.113, 1.208],
    ],
    bays: [
      [2.496, 5.535],
      [8.5, 9.522],
    ],
    shadows: [
      [5.5, 4.5, 1.194, 1.158, 0.94],
      [0, 8, 0.526, 0.519, 0.9],
      [11, 8, 0.526, 0.519, 0.9],
      [0.8, 1.37, 1.805, 0.4, 0.712],
      [10.5, 1.33, 1.198, 0.385, 0.75],
    ],
    contacts: [
      [0.411, 0.87, 0.249, 0.205, 0.93],
      [1.98, 0.88, 0.229, 0.221, 0.91],
      [2.97, 1.062, 0.336, 0.252, 0.86],
      [5.846, 0.807, 0.169, 0.162, 0.926],
      [6.359, 1.031, 0.397, 0.226, 0.873],
      [7.059, 0.802, 0.297, 0.225, 0.854],
      [9.031, 1.059, 0.203, 0.189, 0.92],
      [10.882, 0.726, 0.331, 0.292, 0.896],
      [5.52, 4.71, 0.737, 0.508, 0.923],
      [5.109, 4.034, 0.164, 0.161, 0.847],
      [5.807, 4.018, 0.308, 0.266, 0.909],
    ],
  });
  windowsAndTrim();

  function daisy(x, y, z, size, color) {
    at(
      x,
      y,
      z,
      0,
      () => {
        for (let j = 0; j < 8; j++)
          at(0, 0, 0, 0, () => oval(color, 0, 0.57, 0, 0.193, 0.434, 0.046, 6), 1, 0, (j * PI) / 4);
        button(color === cream ? gold : butter, 0, 0, 0.04, 0.294, 0.064);
      },
      size,
    );
  }
  rug(5.5, 4.5, 5.954, 3.968, () => {
    // The embroidered stems curve around the two occupied chair tiles.
    for (const s of sides) {
      for (const t of sides) {
        const path = [
          [0.593, 1.412],
          [1.479, 1.379],
          [2.034, 1.127],
          [2.384, 0.527],
          [2.383, 0],
        ];
        cord(
          green,
          path.map(([x, y]) => [x * s, y * t, 0.004]),
          0.018,
          14,
          5,
        );
        for (const [x, y, a] of [
          [1.08, 1.322, 0.32],
          [1.345, 1.473, -0.4],
          [1.631, 1.21, 0.28],
          [2.16, 0.647, 0.83],
          [2.448, 0.426, 1.25],
          [2.249, 0.215, 0.79],
        ])
          at(s * x, t * y, 0.008, 0, () => oval(leaf, 0, 0, 0, 0.161, 0.056, 0.01), 1, 0, -s * t * a);
        daisy(s * 2.057, t * 1.102, 0.013, 0.329, cream);
        daisy(s * 1.593, t * 1.347, 0.016, 0.173, red);
        star(butter, s * 1.857, t * 0.699, 0.019, 0.121);
        star(cream, s * 2.404, t * 1.372, 0.019, 0.086);
      }
      daisy(2.369 * s, 0, 0.015, 0.225, red);
      daisy(0, 1.421 * s, 0.013, 0.207, cream);
      for (let i = 1; i <= 3; i++)
        for (const t of sides)
          star(i === 2 ? red : cream, i * 0.201 * t + 0.25 * t, s * 1.412, 0.008, i === 2 ? 0.113 : 0.061);
    }
  });

  // Stuffed rabbit with folded ears, stitched nose, ribbon and foot pads.
  function rabbit(x, y, z, size, yaw) {
    at(
      x,
      y,
      z,
      yaw,
      () => {
        oval(biscuit, 0, 0.234, 0, 0.24, 0.263, 0.183, 12, 6);
        oval(cream, 0, 0.226, 0.129, 0.17, 0.171, 0.081);
        for (const s of sides) {
          at(
            s * 0.116,
            0.738,
            0,
            0,
            () => {
              oval(biscuit, 0, 0.182, 0, 0.096, 0.233, 0.073, 10, 6);
              oval(pink, 0, 0.181, 0.039, 0.059, 0.179, 0.046);
            },
            1,
            0.134,
            s < 0 ? 0.392 : -0.157,
          );
          oval(biscuit, s * 0.228, 0.256, 0.073, 0.091, 0.155, 0.091);
          oval(biscuit, s * 0.153, 0.108, 0.138, 0.119, 0.119, 0.138);
          oval(pink, s * 0.153, 0.111, 0.241, 0.075, 0.067, 0.041);
        }
        oval(biscuit, 0, 0.611, 0, 0.299, 0.253, 0.235, 16, 8);
        for (const s of sides) {
          oval(ink, s * 0.119, 0.627, 0.216, 0.029, 0.038, 0.028);
          oval(cream, s * 0.112, 0.643, 0.237, 0.011, 0.011, 0.011, 6);
          oval(cream, s * 0.044, 0.544, 0.204, 0.07, 0.063, 0.055);
          oval(rose, s * 0.067, 0.399, 0.188, 0.086, 0.056, 0.046);
        }
        oval(bark, 0, 0.573, 0.257, 0.032, 0.022, 0.024);
        oval(red, 0, 0.397, 0.22, 0.045, 0.044, 0.041);
      },
      size,
    );
  }
  const colors = [rose, teal, gold, lilac, blue, leaf];
  function pencils(x, y, z, size) {
    at(
      x,
      y,
      z,
      0,
      () => {
        turn(teal, 0, 0, 0, [
          [0, 0.131],
          [0.039, 0.145],
          [0.264, 0.172],
          [0.3, 0.167],
        ]);
        disc(butter, 0, 0.247, 0, 0.176, 0.036);
        disc(ink, 0, 0.303, 0, 0.137, 0.01);
        for (let i = 0; i < 6; i++) {
          const h = 0.439 + i * 0.039;
          at(
            0,
            0.047,
            0,
            (i * tau) / 6,
            () => {
              disc(colors[i], 0, h / 2, 0, 0.031, h, 0.031, 6);
              disc(cream, 0, h + 0.038, 0, 0.013, 0.078, 0.032, 6);
              disc(colors[i], 0, h + 0.089, 0, 0.003, 0.032, 0.014, 6);
            },
            1,
            0.261 + 0.059 * cos(i),
          );
        }
      },
      size,
    );
  }
  // A toy train of turned wheels, round boiler and open cab.
  function train(x, y, z, scale) {
    at(
      x,
      y,
      z,
      0,
      () => {
        slab(red, 0, 0.147, 0, 0.71, 0.104, 0.281);
        at(-0.1, 0.276, 0, 0, () => disc(teal, 0, 0, 0, 0.122, 0.407, 0.122, 12), 1, 0, PI / 2);
        disc(red, -0.203, 0.426, 0, 0.071, 0.163, 0.039, 8);
        slab(gold, 0.193, 0.339, 0, 0.242, 0.316, 0.273);
        panel(ink, 0.193, 0.382, 0.137, 0.14, 0.14, 0.019);
        slab(blue, 0.193, 0.511, 0, 0.321, 0.062, 0.365);
        for (const t of [-0.254, -0.043, 0.208]) {
          button(ink, t, 0.09, 0.143, 0.092, 0.065);
          button(butter, t, 0.09, 0.18, 0.041);
        }
      },
      scale,
    );
  }

  familyWall((x, y, s) => {
    if (y > 1 && s < 0) {
      // Stacking rings on a beech spindle.
      for (const [i, c] of [blue, teal, gold, rose].entries())
        disc(c, x, y + 0.052 + 0.106 * i, 0.128, 0.199 - 0.029 * i, 0.106, 0.211 - 0.029 * i, 12);
      oval(biscuit, x, y + 0.481, 0.128, 0.078, 0.078, 0.078);
      return;
    }
    if (s > 0 && y < 1) return stack(x, y, 0.149, 4);
    for (let j = 0; j < 3; j++) {
      const u = x + 0.214 * (j - 1),
        d = j === 1 ? 0.219 : 0.119;
      slab(colors[(j + (s < 0 ? 0 : 3)) % 6], u, y + d / 2, 0.171, 0.196, d, 0.269);
      star(cream, u, y + d / 2, 0.311, 0.05);
      disc(s < 0 ? blue : rose, u, y + d + 0.075, 0.166, 0.005, 0.149, 0.124, 5);
      if (j === 1) button(cream, u, y + d * 0.78, 0.313, 0.021);
    }
  });
  rabbit(0.411, 2.344, 0.862, 0.869, -0.179);
  pot(1.982, 1.499, 0.882, 0.608, rose, false, red);
  train(6.357, 0.926, 1.031, 1.03);
  stack(7.059, 0.926, 0.802, 3, 0.861);
  pencils(5.846, 0.926, 0.802, 0.904);
  pot(10.882, 2.34, 0.726, 0.833, teal, false, gold);
  stack(2.967, 1.014, 1.062, 2, 0.901);
  pot(9.031, 1.014, 1.059, 0.523, rose);
  // A little harbour cut from painted blocks, on the sill beside the train.
  flat(4.156, 1.014, 0.987, () => {
    inlay(blue, 0, [
      [-0.946, -0.359],
      [0.946, -0.359],
      [0.946, 0.36],
      [-0.946, 0.36],
    ]);
    for (const s of sides) {
      const edge = (c, h, path) =>
        inlay(
          c,
          h,
          path.map(([x, y]) => [s * x, y]),
        );
      edge(mint, 0.003, [
        [0.866, -0.359],
        [0.907, -0.359],
        [0.907, 0.36],
        [0.866, 0.36],
      ]);
      edge(cream, 0.005, [
        [0.708, 0.24],
        [0.835, 0.113],
        [0.736, 0.004],
        [0.835, -0.106],
        [0.708, -0.24],
        [0.708, -0.168],
        [0.766, -0.106],
        [0.671, 0.004],
        [0.766, 0.113],
        [0.708, 0.173],
      ]);
    }
  });
  at(4.156, 1.014, 1.032, 0, () => {
    slab(bark, 0, 0.053, 0, 1.398, 0.106, 0.546, 0.089);
    slab(biscuit, 0, 0.114, 0, 1.369, 0.039, 0.514, 0.074);
    slab(teal, 0, 0.168, 0, 1.322, 0.083, 0.476, 0.068);
    // The taper continues through the painted band to a projecting gallery.
    at(-0.329, 0.209, -0.029, 0, () => {
      disc(cream, 0, 0.108, 0, 0.148, 0.216, 0.181);
      disc(red, 0, 0.301, 0, 0.122, 0.17, 0.148);
      disc(cream, 0, 0.457, 0, 0.1, 0.142, 0.122);
      disc(ink, 0, 0.548, 0, 0.173, 0.051, 0.126);
      disc(butter, 0, 0.651, 0, 0.107, 0.163);
      for (const s of sides)
        cord(
          bark,
          [
            [s * 0.087, 0.569, 0.064],
            [s * 0.087, 0.736, 0.064],
          ],
          0.014,
        );
      disc(red, 0, 0.799, 0, 0.021, 0.145, 0.162);
      oval(gold, 0, 0.881, 0, 0.043, 0.043, 0.043, 6);
      panel(teal, 0, 0.087, 0.159, 0.092, 0.173, 0.047, 0.041);
    });
    at(0.236, 0.209, 0.027, -0.17, () => {
      turn(
        red,
        0,
        0,
        0,
        [
          [0, 0.217, 0.73, 0.079],
          [0.146, 0.354, 1, 0.129],
        ],
        10,
      );
      disc(bark, 0, 0.379, 0, 0.016, 0.481);
      inlay(cream, 0, [
        [-0.015, 0.197],
        [-0.015, 0.573],
        [-0.262, 0.197],
      ]);
      inlay(butter, 0, [
        [0.015, 0.197],
        [0.015, 0.503],
        [0.247, 0.197],
      ]);
      inlay(rose, 0, [
        [0, 0.56],
        [0, 0.616],
        [0.154, 0.587],
      ]);
    });
    for (const s of sides)
      inlay(mint, 0.241, [
        [s * 0.029, 0.151],
        [s * 0.277, 0.193],
        [s * 0.562, 0.155],
        [s * 0.277, 0.168],
      ]);
  });
  finish("Toy shelves, ribbon rabbit and paint box");

  // Drawings pinned at different heights under a sagging birthday garland.
  at(5.197, 2.029, 0.44, 0, () => {
    panel(bark, 0, 0, 0, 1.956, 1.598, 0.112, 0.124);
    panel(biscuit, 0, 0, 0.066, 1.847, 1.493, 0.07, 0.11);
    at(
      -0.339,
      -0.084,
      0.115,
      0,
      () => {
        panel(cream, 0, 0, 0, 0.87, 0.983, 0.036);
        button(gold, 0.237, 0.219, 0.026, 0.104, 0.009);
        panel(mint, 0, -0.17, 0.026, 0.423, 0.321, 0.013);
        inlay(red, 0.038, [
          [-0.306, -0.019],
          [0.011, 0.241],
          [0.32, -0.019],
        ]);
        panel(teal, 0.063, -0.212, 0.042, 0.115, 0.199, 0.012);
        for (let j = 0; j < 6; j++)
          oval(leaf, 0.113 * j - 0.307, -0.344 + 0.012 * sin(j * 2), 0.048, 0.119, 0.056, 0.017);
        button(red, -0.018, 0.413, 0.046, 0.039);
      },
      1,
      0,
      -0.103,
    );
    at(
      0.41,
      0.087,
      0.159,
      0,
      () => {
        panel(cream, 0, 0, 0, 0.686, 0.808, 0.034);
        for (let i = 0; i < 4; i++) {
          const arc = [];
          for (let j = 0; j <= 10; j++) {
            const a = (PI * j) / 10,
              r = 0.258 - i * 0.051;
            arc.push([cos(a) * r, -0.086 + r * sin(a), 0.038]);
          }
          cord([rose, gold, leaf, blue][i], arc, 0.026, 10, 5);
        }
        star(gold, -0.061, -0.208, 0.035, 0.103, 5);
        button(teal, 0, 0.34, 0.066, 0.041);
      },
      1,
      0,
      0.144,
    );
    const string = [];
    for (let i = 0; i <= 12; i++) {
      const k = i / 12,
        a = -1.29 + 3.876 * k,
        b = 0.994 - 0.363 * sin(k * PI);
      string.push([a, b, 0.299]);
      if (i && i < 12)
        inlay(colors[(i + 4) % 6], 0.311, [
          [a - 0.125, b],
          [a + 0.125, b],
          [a - 0.016, b - 0.253],
        ]);
    }
    cord(cream, string, 0.017, 14);
    daisy(0.707, -0.497, 0.178, 0.149, red);
  });
  finish("Children’s drawings and paper bunting");

  // An open pop-up book. Each page bows up from the stitched gutter.
  table(5.5, 2, () => {
    // A clamped reading lamp reaches over the binding, between the two stacks.
    slab(teal, 0, -0.044, -0.865, 0.199, 0.15, 0.168);
    disc(gold, 0, 0.058, -0.844, 0.084, 0.077);
    const base = [0, 0.088, -0.844],
      hinge = [-0.174, 0.714, -0.806],
      head = [0.143, 0.997, -0.561];
    cord(green, [base, hinge], 0.036);
    cord(tan, [hinge, head], 0.031);
    for (const [x, y, z] of [hinge, head]) {
      button(teal, x, y, z, 0.072, 0.102);
      button(gold, x, y, z + 0.051, 0.036, 0.017);
    }
    at(
      ...head,
      0,
      () => {
        disc(bark, 0, -0.066, 0, 0.049, 0.12, 0.092);
        turn(
          red,
          0,
          0,
          0,
          [
            [-0.329, 0.254],
            [-0.203, 0.204, 1.16],
            [-0.142, 0.144, 1.21],
            [-0.103, 0.076],
          ],
          14,
        );
        disc(butter, 0, -0.337, 0, 0.256, 0.027, 0.249, 14);
        oval(cream, 0, -0.349, 0, 0.163, 0.071, 0.163, 10);
      },
      1,
      -0.48,
      -0.23,
    );
    at(0.017, 0.01, 0.216, -0.108, () => {
      slab(teal, 0, 0.042, 0, 1.221, 0.079, 0.834, 0.046);
      for (const s of sides) {
        slab(butter, s * 0.298, 0.117, 0, 0.542, 0.087, 0.752);
        cloth(cream, 10, 3, (u, v) => {
          const t = s < 0 ? 1 - u : u;
          return [s * (0.014 + 0.549 * t), 0.162 + 0.068 * sin(t * PI), (0.5 - v) * 0.75];
        });
        for (let i = 0; i < 3; i++) {
          const points = [];
          for (let j = 0; j <= 7; j++) {
            const t = 0.146 + 0.097 * j;
            points.push([s * (0.014 + 0.549 * t), 0.172 + 0.068 * sin(t * PI), 0.156 + 0.069 * i]);
          }
          cord([teal, blue, mint][i], points, 0.017, 8, 5);
        }
      }
      at(
        0,
        0.234,
        0.028,
        -0.137,
        () => {
          inlay(red, 0.009, [
            [-0.423, 0.173],
            [-0.236, 0],
            [0.259, 0],
            [0.409, 0.173],
          ]);
          inlay(rose, 0.023, [
            [-0.423, 0.173],
            [-0.236, 0],
            [0.062, 0.173],
          ]);
          inlay(butter, 0.026, [
            [-0.314, 0.201],
            [-0.048, 0.603],
            [-0.048, 0.201],
          ]);
          inlay(blue, 0.029, [
            [0.026, 0.2],
            [0.026, 0.51],
            [0.289, 0.2],
          ]);
          cord(
            tan,
            [
              [-0.012, 0.15, 0.015],
              [-0.012, 0.68, 0.015],
            ],
            0.015,
          );
          inlay(red, 0.031, [
            [0, 0.561],
            [0, 0.672],
            [0.177, 0.631],
          ]);
        },
        1,
        -0.284,
      );
    });
    pencils(-0.399, 0.002, -0.478, 0.993);
    stack(0.307, 0.003, -0.482, 2, 0.968);
    flat(0.316, 0.226, -0.462, () => star(butter, 0, 0, 0, 0.119, 5), 0.2);
    at(
      -0.092,
      0.04,
      0.72,
      -0.058,
      () => {
        disc(rose, 0, 0, 0, 0.031, 0.611, 0.031, 6);
        disc(tan, 0, 0.359, 0, 0.002, 0.113, 0.031, 6);
      },
      1,
      0,
      PI / 2,
    );
  });
}
