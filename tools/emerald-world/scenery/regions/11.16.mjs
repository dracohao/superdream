// Rustboro House 3. The couple face one another across the south places.
import { rustboro } from "./11.10.mjs";

export const indoor = true;
export const name = "Rustboro City · Elders’ House";
// Event 3 is a fixed, south-facing Pokémon. As in the moving truck,
// zero suppresses the townsperson alias. The ROM retains the talk target.
export const actors = { 1: 8, 2: 4, 3: 0 };

const { PI, sin, cos } = Math;
const tau = 2 * PI,
  sides = [-1, 1];
const ink = 0x252039,
  walnut = 0x5e2e32,
  persimmon = 0xc7472f,
  copper = 0xb55a34;
const amber = 0xe38a39,
  gold = 0xffc146,
  flax = 0xffd692,
  cream = 0xfff5d7;
const marine = 0x224074,
  indigo = 0x3367a0,
  blue = 0x67acbe,
  porcelain = 0xcbecdf;
const pine = 0x1d534e,
  jade = 0x2d8979,
  celadon = 0x8dcc9b,
  vermilion = 0xed5133;

export default function eldersHouse(brush) {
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
    paint: pine,
    trim: jade,
    fabric: 0x21857b,
    lining: gold,
    wall: 0xf1c765,
    floor: [0xd09559, 0xe4af68],
    rug: 0xf58c47,
    pot: marine,
    fruit: gold,
    daylight: true,
    sky: 0xffc990,
    windows: [
      [3.259, 1.332],
      [9.162, 1.258],
    ],
    bays: [
      [2.494, 4.396],
      [8.499, 9.524],
    ],
    shadows: [
      [5.5, 4.51, 1.18, 1.152, 0.946],
      [0, 8, 0.556, 0.571, 0.9],
      [11, 8, 0.554, 0.569, 0.9],
      [0.951, 1.337, 1.663, 0.409, 0.736],
      [10.426, 1.381, 1.218, 0.403, 0.688],
      [4, 4, 0.309, 0.209, 0.719],
    ],
    contacts: [
      [9.035, 1.15, 0.207, 0.185, 0.78],
      [0.109, 0.822, 0.255, 0.261, 0.927],
      [0.679, 0.782, 0.211, 0.205, 0.91],
      [2, 0.908, 0.278, 0.229, 0.92],
      [3.449, 1.066, 0.252, 0.226, 0.935],
      [5.899, 1.086, 0.267, 0.224, 0.86],
      [6.696, 0.831, 0.525, 0.343, 0.96],
      [10.126, 0.793, 0.263, 0.259, 0.908],
      [10.978, 0.756, 0.231, 0.227, 0.92],
      [5.51, 4.21, 0.751, 0.539, 0.907],
      [5.063, 5.014, 0.229, 0.235, 0.884],
      [5.951, 5.02, 0.22, 0.211, 0.854],
    ],
  });
  windowsAndTrim();

  // A pair of flying cranes in the weave. Broad wings and long trailing
  // legs remain readable next to the occupied places at the tea table.
  function crane(x, y, dir) {
    at(x, y, 0, 0, () => {
      const silk = (c, z, path) =>
        inlay(
          c,
          z,
          path.map(([u, v]) => [u * dir, v]),
        );
      for (const k of [-1, 1])
        cord(
          walnut,
          [
            [-0.154 * dir, -0.232, 0.005],
            [(-0.251 + 0.031 * k) * dir, -0.671, 0.005],
          ],
          0.014,
        );
      silk(flax, 0.011, [
        [-0.126, -0.084],
        [-0.506, 0.276],
        [-0.361, 0.88],
        [-0.163, 0.351],
        [0.121, 0.159],
      ]);
      silk(cream, 0.016, [
        [-0.239, -0.467],
        [-0.203, -0.016],
        [-0.026, 0.178],
        [0.105, 0.139],
        [0.167, -0.026],
      ]);
      silk(pine, 0.018, [
        [-0.239, -0.467],
        [-0.219, -0.164],
        [-0.158, -0.238],
        [-0.114, -0.193],
        [-0.061, -0.272],
      ]);
      silk(cream, 0.021, [
        [-0.097, 0.063],
        [0.263, 0.234],
        [0.635, 0.628],
        [0.436, -0.002],
        [0.057, -0.163],
      ]);
      silk(pine, 0.026, [
        [0.342, 0.322],
        [0.635, 0.628],
        [0.436, -0.002],
        [0.292, -0.056],
        [0.411, 0.156],
        [0.284, 0.083],
        [0.384, 0.248],
        [0.28, 0.166],
      ]);
      cord(
        cream,
        [
          [0, 0.043, 0.026],
          [-0.082 * dir, 0.288, 0.026],
          [0.011 * dir, 0.578, 0.026],
          [0.176 * dir, 0.725, 0.026],
        ],
        0.048,
      );
      oval(cream, 0.182 * dir, 0.734, 0.036, 0.114, 0.08, 0.023);
      silk(walnut, 0.058, [
        [0.249, 0.758],
        [0.516, 0.821],
        [0.245, 0.688],
      ]);
      oval(persimmon, 0.166 * dir, 0.801, 0.059, 0.073, 0.036, 0.018);
      button(ink, 0.212 * dir, 0.748, 0.067, 0.018, 0.009, 6);
    });
  }
  rug(5.5, 4.5, 5.974, 3.973, () => {
    for (const s of sides) {
      for (const [r, c, z] of [
        [0.455, persimmon, 0],
        [0.401, gold, 0.005],
        [0.364, 0xffca62, 0.01],
      ])
        button(c, 2.016 * s, 0.505, z, r, 0.006, 25);
      crane(2.012 * s, -0.163, -s);
      for (const t of sides)
        for (let i = 0; i < 3; i++)
          star(cream, s * (1.207 + i * 0.493), t * (1.012 + i * 0.112), 0.019, i === 1 ? 0.12 : 0.079);
    }
    for (const t of sides)
      for (let i = -5; i <= 5; i++) {
        for (const r of [0.133, 0.202]) {
          const arc = [];
          for (let j = 0; j <= 8; j++)
            arc.push([0.432 * i + r * cos((j * PI) / 8), t * (1.551 - r * sin((j * PI) / 8)), 0.006]);
          cord(i % 2 ? flax : 0xc64432, arc, 0.017, 8, 5);
        }
      }
  });

  // Cobalt-painted ceramics. The kettle's bent spout grows from the belly,
  // and its wrapped handle clears the removable lid.
  function vessel(x, y, z, size, kettle = false) {
    at(
      x,
      y,
      z,
      0,
      () => {
        disc(marine, 0, 0.027, 0, 0.166, 0.052, 0.151, 14);
        turn(
          porcelain,
          0,
          0,
          0,
          [
            [0.042, 0.15, 0.69],
            [0.092, 0.221],
            [0.182, 0.244],
            [0.29, 0.219],
            [0.358, 0.146],
            [0.381, 0.13],
          ],
          18,
        );
        disc(indigo, 0, 0.116, 0, 0.237, 0.031, 0.23, 18);
        disc(marine, 0, 0.331, 0, 0.166, 0.031, 0.199, 18);
        for (let i = 0; i < 9; i++)
          at(0, 0, 0, (tau * i) / 9, () => {
            star(indigo, 0, 0.23, 0.245, 0.079);
            button(blue, 0, 0.226, 0.248, 0.024, 0.008, 6);
          });
        turn(
          cream,
          0,
          0.377,
          0,
          [
            [0, 0.155],
            [0.038, 0.154],
            [0.077, 0.061],
          ],
          16,
        );
        disc(indigo, 0, 0.394, 0, 0.16, 0.027, 0.16, 16);
        oval(gold, 0, 0.476, 0, 0.048, 0.049, 0.048);
        if (kettle) {
          turn(porcelain, 0, 0, 0, [
            [0.107, 0.082, 0.671, 0.092, -0.175],
            [0.201, 0.078, 1, 0.078, -0.258],
            [0.276, 0.046, 1, 0.051, -0.323],
            [0.396, 0.051, 1, 0.058, -0.379],
            [0.412, 0.07, 1, 0.067, -0.395],
          ]);
          disc(indigo, -0.395, 0.416, 0, 0.069, 0.013, 0.067);
          disc(ink, -0.395, 0.424, 0, 0.043, 0.011);
          cord(
            walnut,
            [
              [-0.193, 0.305, 0],
              [-0.24, 0.511, 0],
              [-0.175, 0.672, 0],
              [0, 0.731, 0],
              [0.175, 0.672, 0],
              [0.24, 0.511, 0],
              [0.193, 0.305, 0],
            ],
            0.028,
            18,
          );
          cord(
            amber,
            [
              [-0.148, 0.692, 0],
              [0, 0.733, 0],
              [0.148, 0.692, 0],
            ],
            0.041,
          );
        }
      },
      size,
    );
  }
  function cup(x, y, z, size, color) {
    at(
      x,
      y,
      z,
      0,
      () => {
        turn(
          color,
          0,
          0,
          0,
          [
            [0, 0.121],
            [0.022, 0.191],
            [0.045, 0.199],
          ],
          14,
        );
        disc(cream, 0, 0.051, 0, 0.171, 0.016, 0.173, 14);
        turn(
          color,
          0,
          0.063,
          0,
          [
            [0, 0.056],
            [0.043, 0.101],
            [0.14, 0.13],
            [0.157, 0.127],
          ],
          14,
        );
        disc(porcelain, 0, 0.222, 0, 0.132, 0.023, 0.131, 14);
        disc(0x994731, 0, 0.231, 0, 0.109, 0.012, 0.108, 14);
        oval(gold, -0.069, 0.239, -0.013, 0.012, 0.003, 0.035);
        cord(
          color,
          [
            [0.114, 0.186, 0],
            [0.187, 0.194, 0],
            [0.18, 0.124, 0],
            [0.086, 0.124, 0],
          ],
          0.019,
        );
      },
      size,
    );
  }
  familyWall((x, y, s) => {
    if (s > 0 && y > 1) return vessel(x, y, 0.17, 1.071);
    if (s < 0 && y < 1) {
      for (let j = 0; j < 4; j++)
        turn(
          j % 2 ? blue : porcelain,
          x,
          y + j * 0.091,
          0.112,
          [
            [0, 0.159],
            [0.063, 0.296],
            [0.079, 0.299],
          ],
          14,
        );
    } else for (const t of sides) cup(x + t * 0.172, y, 0.191, 0.846, jade);
  });

  function mandarin(x, y, z, scale) {
    at(
      x,
      y,
      z,
      0,
      () => {
        oval(0xff8328, 0, 0.109, 0, 0.12, 0.106, 0.119, 10, 6);
        disc(walnut, 0, 0.221, 0, 0.013, 0.039, 0.02, 6);
        at(0.059, 0.227, 0, 0.286, () => oval(jade, 0, 0, 0, 0.083, 0.021, 0.039), 1, 0, 0.286);
      },
      scale,
    );
  }
  // The tree leans over its dish. Each pad has a dark mass and lighter tips.
  at(6.696, 0.921, 0.831, 0, () => {
    slab(walnut, 0, 0.047, 0, 0.793, 0.094, 0.539, 0.09);
    turn(
      jade,
      0,
      0.082,
      0,
      [
        [0, 0.298, 0.67, 0.176],
        [0.133, 0.399, 1, 0.228],
        [0.181, 0.432, 1, 0.254],
      ],
      14,
    );
    oval(pine, 0, 0.264, 0, 0.369, 0.074, 0.214);
    cord(
      walnut,
      [
        [0.098, 0.221, 0],
        [0.016, 0.437, 0],
        [-0.198, 0.671, 0.052],
        [0.039, 0.961, 0],
        [-0.127, 1.213, 0.081],
      ],
      0.067,
      14,
      8,
    );
    for (const [x, y, z, r] of [
      [0.324, 0.616, 0, 0.286],
      [-0.421, 0.822, 0.115, 0.268],
      [0.21, 1.043, -0.083, 0.216],
      [-0.144, 1.23, 0.096, 0.302],
      [-0.163, 0.591, 0.189, 0.172],
    ]) {
      cord(
        walnut,
        [
          [-0.087, y - 0.169, 0],
          [x * 0.75, y - 0.098, z],
          [x, y, z],
        ],
        0.039,
      );
      oval(pine, x, y, z, r, 0.113, r * 0.706, 10);
      for (let j = 0; j < 7; j++) {
        const a = (j * tau) / 7;
        oval(
          j % 2 ? 0x85b842 : 0x53a348,
          x + r * 0.587 * cos(a),
          y + 0.051,
          z + r * 0.434 * sin(a),
          r * 0.51,
          0.088,
          r * 0.416,
        );
      }
      oval(0xa8ca4e, x, y + 0.099, z, 0.152, 0.092, 0.12);
    }
  });
  stack(5.899, 0.923, 1.086, 2, 0.863);
  pot(2, 1.498, 0.908, 0.622, persimmon);
  vessel(0.109, 2.344, 0.822, 1.254);
  vessel(0.679, 2.344, 0.782, 0.963);
  vessel(10.978, 2.341, 0.756, 1.071);
  pot(10.126, 2.342, 0.793, 0.69, cream, false, vermilion);
  at(3.449, 1.012, 1.066, 0, () => {
    turn(
      copper,
      0,
      0,
      0,
      [
        [0, 0.129],
        [0.104, 0.236],
        [0.127, 0.256],
      ],
      12,
    );
    for (let j = 0; j < 3; j++)
      mandarin(0.118 * cos((j * tau) / 3), 0.083, 0.118 * sin((j * tau) / 3), 0.901);
    mandarin(0, 0.229, 0, 0.987);
  });
  // A silk reading lamp on the narrow return beside the television.
  at(9.035, 1.011, 1.15, 0, () => {
    turn(marine, 0, 0, 0, [
      [0, 0.147],
      [0.043, 0.161],
      [0.075, 0.101],
      [0.167, 0.136],
      [0.249, 0.111],
      [0.319, 0.046],
      [0.4, 0.047],
    ]);
    disc(gold, 0, 0.35, 0, 0.059, 0.051);
    disc(walnut, 0, 0.516, 0, 0.031, 0.303);
    // Pearly folds, brightest toward the bulb and amber at the bindings.
    cloth(
      0xffce73,
      24,
      4,
      (u, v) => {
        const r = 0.246 - 0.105 * v + 0.012 * cos(12 * tau * u);
        return [r * sin(tau * u), 0.364 + 0.377 * v, r * cos(tau * u)];
      },
      (u, v) => 0.87 + 1.12 * sin(PI * v) + 0.13 * cos(12 * tau * u),
    );
    disc(copper, 0, 0.368, 0, 0.259, 0.032, 0.264, 16);
    disc(amber, 0, 0.739, 0, 0.155, 0.032, 0.161, 16);
    disc(cream, 0, 0.756, 0, 0.124, 0.012, 0.125, 16);
    oval(gold, 0, 0.775, 0, 0.042, 0.046, 0.042);
  });
  finish("Pruned pine and cobalt jars");

  // The tall clock occupies the blocked strip only. Its bright dial faces
  // forward between the left-hand window and the porcelain console.
  at(4.959, 0, 0.827, 0, () => {
    slab(walnut, 0, 0.19, 0, 1.034, 0.356, 0.817, 0.122);
    slab(copper, 0, 0.404, 0, 1.124, 0.149, 0.884, 0.077);
    panel(ink, 0, 1.096, -0.126, 0.903, 1.342, 0.322);
    slab(walnut, 0, 1.821, 0, 1.149, 0.181, 0.889);
    slab(amber, 0, 1.733, 0, 1.068, 0.065, 0.851);
    for (const s of sides) {
      slab(copper, 0.423 * s, 1.111, 0, 0.142, 1.282, 0.722);
      turn(
        amber,
        0.401 * s,
        0.498,
        0.359,
        [
          [0, 0.099],
          [0.112, 0.083],
          [0.143, 0.104],
          [0.211, 0.063],
          [1.012, 0.063],
          [1.031, 0.099],
          [1.176, 0.077],
          [1.211, 0.095],
        ],
        10,
      );
      cord(
        gold,
        [
          [s * 0.213, 1.693, 0.18],
          [s * 0.213, 1.205, 0.18],
        ],
        0.012,
      );
      disc(amber, s * 0.213, 1.22 + s * 0.091, 0.179, 0.041, 0.263);
    }
    cord(
      amber,
      [
        [0, 1.706, 0.26],
        [-0.087, 0.879, 0.26],
      ],
      0.031,
    );
    button(amber, -0.084, 0.871, 0.258, 0.198, 0.081, 18);
    button(gold, -0.084, 0.871, 0.302, 0.162, 0.041, 18);
    star(cream, -0.084, 0.871, 0.329, 0.135);
    panel(copper, 0, 2.361, 0, 1.171, 1.111, 0.802, 0.246);
    for (const [c, z, r] of [
      [walnut, 0.379, 0.554],
      [gold, 0.428, 0.493],
      [ink, 0.461, 0.439],
      [cream, 0.48, 0.419],
    ])
      button(c, 0, 2.353, z, r, 0.079, 32);
    for (let i = 0; i < 12; i++)
      at(
        0,
        2.353,
        0.53,
        0,
        () => panel(walnut, 0, 0.359, 0, i % 3 ? 0.022 : 0.045, i % 3 ? 0.052 : 0.085, 0.021),
        1,
        0,
        (i * PI) / 6,
      );
    for (const [x, y] of [
      [-0.164, 0.127],
      [0.232, 0.214],
    ])
      cord(
        ink,
        [
          [0, 2.353, 0.552],
          [x, 2.353 + y, 0.552],
        ],
        0.025,
      );
    button(vermilion, 0, 2.353, 0.564, 0.048);
    slab(walnut, 0, 2.975, 0, 1.309, 0.152, 0.93, 0.086);
    slab(amber, 0, 3.066, 0, 1.211, 0.065, 0.871);
    // Arched walnut bonnet with a raised brass lip and two turned drops.
    const arch = (u) => 3.092 + 0.24 * sin(PI * u) ** 1.6;
    for (const s of sides) {
      cloth(walnut, 16, 1, (u, v) => [s * (u - 0.5) * 0.924, v ? arch(u) : 3.078, 0.055 + s * 0.274]);
      turn(
        copper,
        s * 0.513,
        3.092,
        0.266,
        [
          [0, 0.087],
          [0.054, 0.064],
          [0.094, 0.041],
          [0.171, 0.089],
          [0.213, 0.081],
          [0.276, 0.027],
        ],
        10,
      );
      disc(gold, s * 0.513, 3.161, 0.266, 0.065, 0.032);
    }
    cloth(
      copper,
      16,
      2,
      (u, v) => [(u - 0.5) * 0.924, arch(u), 0.329 - v * 0.548],
      (u, v) => 0.76 + 0.22 * sin(PI * u) + 0.17 * cos(PI * v) + 0.043 * sin(20 * u + v),
    );
    cord(
      gold,
      Array.from({ length: 17 }, (_, i) => [(i / 16 - 0.5) * 0.924, arch(i / 16), 0.327]),
      0.026,
      16,
    );
  });
  // A small hanging scroll over the writing shelf.
  at(7.129, 2.496, 0.439, 0, () => {
    panel(persimmon, 0, 0, 0, 0.798, 0.964, 0.05);
    panel(flax, 0, 0, 0.035, 0.718, 0.706, 0.032);
    button(vermilion, 0.137, 0.131, 0.066, 0.141, 0.016, 16);
    inlay(pine, 0.083, [
      [-0.338, -0.338],
      [-0.338, -0.143],
      [-0.179, 0.045],
      [-0.106, -0.041],
      [0.026, 0.118],
      [0.337, -0.166],
      [0.337, -0.338],
    ]);
    for (const s of sides)
      cord(
        walnut,
        [
          [-0.444, s * 0.467, 0.046],
          [0.444, s * 0.467, 0.046],
        ],
        0.037,
      );
  });
  finish("Brass pendulum and keepsake scroll");

  table(5.5, 2, () => {
    // Fringed runner folds over the lip of the table between the chairs.
    const drape = (u, v) => {
      const a = (Math.min(1, Math.max(0, 10 * (v - 0.15))) * PI) / 2;
      const edge = 0.852 + 0.094 * cos(a) + 0.012 * sin(tau * 4 * u) * (1 - v) ** 7;
      return [
        u * 0.67 - 0.335,
        -0.075 + 0.094 * sin(a) - 1.17 * Math.max(0, 0.15 - v),
        edge - 2.16 * Math.max(0, v - 0.25),
      ];
    };
    cloth(pine, 15, 20, drape);
    for (const s of sides)
      cloth(gold, 2, 20, (u, v) => {
        const [x, y, z] = drape(0.5 + s * 0.417 + u * 0.026, v);
        return [x, y + 0.009, z + 0.009];
      });
    for (let i = 0; i < 14; i++) {
      const a = drape((i + 0.5) / 14, 0);
      cord(flax, [a, [a[0], a[1] - 0.093, a[2] + 0.026]], 0.011, 1, 5);
    }
    slab(walnut, 0.01, 0.057, -0.29, 1.181, 0.089, 0.861, 0.182);
    slab(copper, 0.01, 0.103, -0.29, 1.099, 0.029, 0.777, 0.148);
    // Bent cane handles socketed into the lacquered tea tray.
    for (const s of sides) {
      const x = 0.01 + s * 0.545;
      cord(
        amber,
        [
          [x, 0.086, -0.51],
          [x + s * 0.052, 0.211, -0.461],
          [x + s * 0.066, 0.23, -0.29],
          [x + s * 0.052, 0.211, -0.119],
          [x, 0.086, -0.07],
        ],
        0.026,
      );
      for (const z of [-0.51, -0.07]) disc(gold, x, 0.108, z, 0.046, 0.034, 0.049, 8);
    }
    at(-0.158, 0.119, -0.302, -0.244, () => vessel(0, 0, 0, 1.21, true));
    disc(pine, 0.333, 0.155, -0.327, 0.183, 0.061);
    mandarin(0.325, 0.186, -0.317, 1.092);
    cup(-0.437, 0.024, 0.514, 1.02, marine);
    cup(0.451, 0.024, 0.52, 1.012, jade);
    disc(gold, 0, 0.042, 0.449, 0.217, 0.046, 0.173, 15);
    disc(cream, 0, 0.067, 0.449, 0.196, 0.021, 0.195, 15);
    for (const [x, z, c] of [
      [-0.086, 0.494, celadon],
      [0.085, 0.492, flax],
      [0, 0.374, 0xffa986],
    ])
      oval(c, x, 0.139, z, 0.081, 0.069, 0.081, 10, 5);
  });

  // Adapt the local model's swept ears, low hips and three-part tail to a
  // compact field silhouette. Tilt the face up toward the high field camera.
  const pet = brush.map.events.find((e) => e.id === 3 && e.gfx === 209);
  if (pet) {
    const yellow = 0xffc62a,
      ochre = 0xe49421,
      black = 0x291e29;
    at(
      pet.x,
      0.047,
      pet.z - 0.066,
      0,
      () => {
        const tail = [
          [-0.09, 0.143],
          [-0.328, 0.309],
          [-0.198, 0.402],
          [-0.444, 0.519],
          [-0.343, 0.752],
          [-0.098, 0.404],
          [-0.208, 0.313],
          [0.004, 0.189],
        ];
        at(0, 0, -0.214, -0.196, () => {
          for (const z of [-0.031, 0.031]) inlay(yellow, z, tail);
          for (let j = 0; j < tail.length; j++) {
            const a = tail[j],
              b = tail[(j + 1) % tail.length];
            cloth(j === 0 || j >= 6 ? copper : ochre, 1, 1, (u, v) => [
              a[0] + (b[0] - a[0]) * u,
              a[1] + (b[1] - a[1]) * u,
              (v - 0.5) * 0.062,
            ]);
          }
        });
        turn(
          yellow,
          0,
          0,
          0,
          [
            [0.027, 0.114, 0.61, 0.128],
            [0.086, 0.193, 0.83, 0.169],
            [0.17, 0.213, 1, 0.188],
            [0.326, 0.169, 1, 0.157],
            [0.451, 0.134, 1, 0.127],
          ],
          16,
        );
        for (const s of sides) {
          at(0.134 * s, 0.038, 0.052, 0.26 * s, () => {
            oval(yellow, 0, 0, 0, 0.074, 0.037, 0.139, 10);
            for (const j of [-1, 0, 1]) oval(ochre, j * 0.033, 0, 0.11, 0.018, 0.022, 0.038, 6);
          });
          at(
            0.141 * s,
            0.286,
            0.118,
            0.2 * s,
            () => {
              oval(yellow, 0, 0, 0, 0.061, 0.129, 0.067, 10);
              for (let i = -1; i <= 1; i++) oval(yellow, i * 0.022, -0.111, 0.027, 0.016, 0.031, 0.017, 6);
            },
            1,
            -0.491,
            0.337 * s,
          );
        }
        at(
          0,
          0.537,
          0.039,
          0.046,
          () => {
            turn(
              yellow,
              0,
              0,
              0,
              [
                [-0.166, 0.112, 0.78, 0.136],
                [-0.119, 0.211, 0.92, 0.185],
                [-0.063, 0.244, 1, 0.199],
                [0.019, 0.219, 1, 0.197],
                [0.118, 0.198, 1, 0.161],
                [0.172, 0.143, 1, 0.103],
                [0.194, 0.053, 1, 0.041],
              ],
              20,
            );
            for (const s of sides) {
              at(
                s * 0.129,
                0.113,
                -0.038,
                0,
                () => {
                  turn(
                    yellow,
                    0,
                    0,
                    0,
                    [
                      [0, 0.039, 0.8, 0.03],
                      [0.087, 0.068, 1, 0.047],
                      [0.212, 0.059, 1, 0.04],
                    ],
                    10,
                  );
                  turn(
                    black,
                    0,
                    0,
                    0,
                    [
                      [0.212, 0.059, 1, 0.04],
                      [0.272, 0.041, 1, 0.027],
                      [0.334, 0.012, 1, 0.01],
                    ],
                    10,
                  );
                },
                1,
                -0.165,
                s === 1 ? -0.749 : 0.575,
              );
              oval(black, 0.114 * s, 0.031, 0.166, 0.035, 0.042, 0.028, 10, 6);
              oval(cream, 0.114 * s - 0.007, 0.048, 0.188, 0.013, 0.014, 0.011);
              at(0.18 * s, -0.061, 0.133, 0.757 * s, () =>
                oval(0xf13324, 0, 0, 0, 0.059, 0.055, 0.017, 12, 6),
              );
              cord(
                black,
                [
                  [0, -0.064, 0.203],
                  [s * 0.028, -0.078, 0.202],
                  [s * 0.057, -0.067, 0.196],
                ],
                0.006,
                6,
                5,
              );
            }
            oval(black, 0, -0.027, 0.203, 0.015, 0.01, 0.011);
          },
          1,
          -0.49,
          -0.047,
        );
      },
      1.058,
    );
    finish("Pekachu · south-facing talk target");
  }
}
