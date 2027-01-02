// Devon Corporation • president's office and private mineral collection
import { devon, paint } from "./devon.mjs";

export const indoor = true;
export const name = "Devon Corporation 3F";
// The second Mr. Stone event is an invisible talk target in the desk.
// Zero suppresses its distant field alias as well as a duplicate at close range.
export const actors = { 1: 2, 2: 8, 3: 0 };

export default function office(brush) {
  const { map, random } = brush;
  const {
    at,
    top,
    slab,
    panel,
    rim,
    turn,
    rod,
    orb,
    art,
    rect,
    arc,
    stroke,
    seal,
    crystal,
    plant,
    vitrine,
    windowBay,
    lamp,
    finish,
  } = devon(brush, 3);
  const {
    ink,
    deep,
    petrol,
    teal,
    jade,
    ice,
    mint,
    iron,
    steel,
    white,
    brass,
    gold,
    straw,
    ivory,
    walnut,
    cherry,
    oak,
    honey,
    wine,
    red,
    coral,
  } = paint;
  const { PI, sin, cos } = Math;
  const both = [-1, 1],
    tau = 2 * PI;

  // The long window seat is tucked into the wall. The sofa and armchair
  // graphics extend into traversable space, so use inset upholstery there.
  windowBay(9, 1.067, 4.547, 2.046);
  windowBay(14.746, 1.076, 1.645);
  // A walnut pelmet and gathered claret drapes frame the long seat.
  // The short reading window has the same joinery without the fabric.
  for (const [x, z, w, h] of [
    [9, 1.067, 4.547, 2.046],
    [14.746, 1.076, 1.645, 1.86],
  ]) {
    at(x, 1.84, z, () => {
      slab(walnut, 0, h / 2 - 0.016, 0.167, w + 0.209, 0.149, 0.297, 0.063);
      slab(honey, 0, h / 2 - 0.085, 0.209, w + 0.133, 0.046, 0.246, 0.022);
      for (const side of both) {
        const u = side * (w / 2 - 0.024);
        panel(cherry, u, 0, 0.172, 0.113, h - 0.077, 0.137, 0.03);
        rect(gold, u, 0, 0.246, 0.021, h - 0.138);
        if (w < 2) continue;
        // The folds pinch together at the brass tie and flare over the sill.
        for (let i = 0; i < 3; i++) {
          const c = [0x742e40, 0xb34849, 0x8f323f][i];
          at(
            u - side * (0.038 + i * 0.077),
            0,
            0.234 + 0.032 * i,
            () => {
              turn(
                0,
                0,
                0,
                [
                  [-0.886, 0.094],
                  [-0.821, 0.099, c],
                  [-0.348, 0.052, wine],
                  [-0.295, 0.071, gold],
                  [-0.244, 0.065, straw],
                  [0.219, 0.119, c],
                  [0.91, 0.165, c],
                ],
                8,
              );
            },
            0,
            0,
            side * (0.033 + i * 0.095),
          );
        }
      }
    });
  }
  for (const x of [3.618, 6.391, 11.638, 13.637, 15.87]) lamp(x, 1.112);
  function library(x, w) {
    at(x, 0, 1.147, () => {
      panel(walnut, 0, 1.721, -0.059, w, 2.374, 0.21, 0.102);
      panel(ink, 0, 1.695, 0.047, w - 0.176, 2.15, 0.081, 0.086);
      for (const s of both) {
        panel(cherry, s * (w / 2 - 0.077), 1.703, 0.126, 0.149, 2.224, 0.238, 0.039);
        rect(gold, s * (w / 2 - 0.077), 1.721, 0.253, 0.024, 2.005);
      }
      const bindings = [0x284961, 0x9e4545, 0x197473, 0xe0a252, 0x406860, 0x776282, 0xac5b3c];
      for (let j = 0; j < 4; j++) {
        const y = 0.658 + 0.526 * j;
        slab(oak, 0, y, 0.169, w, 0.067, 0.361, 0.038);
        rect(honey, 0, y, 0.354, w - 0.074, 0.023);
        const count = Math.floor((w - 0.319) / 0.157),
          dx = (w - 0.319) / count;
        for (let i = 0; i < count; i++) {
          const u = (i - (count - 1) * 0.5) * dx,
            h = 0.286 + 0.169 * random();
          const c = bindings[Math.floor(random() * bindings.length)],
            z = 0.28 + random() * 0.046;
          if (i === 0 && j === 3) continue;
          at(
            u,
            y + 0.037 + h / 2,
            z,
            () => {
              panel(c, 0, 0, -0.072, dx - 0.009, h, 0.144, 0.017);
              rect(i % 3 ? straw : mint, 0, h * 0.224, 0.005, dx * 0.706, 0.028);
              rect(gold, 0, -h * 0.278, 0.005, dx * 0.747, 0.015);
            },
            0,
            0,
            i === 1 && j === 3 ? 0.299 : 0,
          );
        }
      }
      slab(cherry, 0, 2.793, 0.119, w + 0.149, 0.114, 0.429, 0.044);
      slab(gold, 0, 2.878, 0.105, w + 0.192, 0.067, 0.481, 0.029);
      slab(walnut, 0, 2.94, 0.103, w + 0.238, 0.083, 0.497, 0.032);
    });
  }
  library(4.994, 1.997);
  library(12.648, 1.42);
  library(16.845, 1.369);
  for (const x of [0.123, 17.891]) plant(x, 0, 1.074, 1.234, true);
  at(9, 0, 1.185, () => {
    slab(walnut, 0, 0.184, 0.031, 3.069, 0.35, 0.508, 0.169);
    panel(deep, 0, 0.716, -0.018, 3.147, 0.852, 0.321, 0.166);
    for (let i = -1; i <= 1; i++) {
      panel(petrol, i * 0.84, 0.783, 0.144, 0.824, 0.636, 0.117, 0.103);
      for (const s of both) arc(gold, i * 0.84 + s * 0.16, 0.804, 0.211, 0.024);
    }
    slab(teal, 0, 0.418, 0.153, 2.686, 0.203, 0.412, 0.12);
    for (const s of both) {
      slab(deep, s * 1.378, 0.545, 0.094, 0.331, 0.362, 0.512, 0.151);
      at(
        s * 1.047,
        0.729,
        0.236,
        () => {
          panel(wine, 0, 0, 0, 0.462, 0.441, 0.187, 0.123);
          panel(0xbd5849, 0, 0, 0.061, 0.414, 0.397, 0.114, 0.108);
          art(
            straw,
            [
              [-0.118, 0],
              [0, 0.131],
              [0.118, 0],
              [0, -0.131],
            ],
            0.122,
          );
          arc(wine, 0, 0, 0.127, 0.05);
        },
        -s * 0.18,
        -0.217,
        -s * 0.222,
      );
    }
  });
  for (const [x, z, w, d] of [
    [9, 2, 2.978, 0.902],
    [5, 5, 0.929, 2.641],
    [17, 5, 0.916, 2.641],
  ]) {
    top(x, 0.006, z, () => {
      rect(walnut, 0, 0, 0, w, d, 0.19);
      rect(honey, 0, 0, 0.003, w - 0.101, d - 0.101, 0.138);
      rect(deep, 0, 0, 0.006, w - 0.168, d - 0.168, 0.126);
      for (const i of [-1, 0, 1])
        at(w > d ? i * 0.873 : 0, w > d ? 0 : i * 0.788, 0.009, () => {
          rect(petrol, 0, 0, 0, 0.617, 0.575, 0.128);
          art(
            teal,
            [
              [-0.197, 0],
              [0, 0.167],
              [0.197, 0],
              [0, -0.167],
            ],
            0.003,
          );
          arc(gold, 0, 0, 0.005, 0.036);
        });
    });
  }
  for (const { x, z } of map.signs) {
    const violet = z === 5;
    vitrine(x, z, violet ? 0x483f75 : petrol, () => {
      const c = violet ? 0xa671ff : 0x4cccdc;
      orb(steel, 0, 0.659, 0, 0.275, 0.113, 0.221, 9);
      for (let j = 0; j < 5; j++) {
        const t = j / 4 - 0.5;
        crystal(
          j % 2 ? c : violet ? 0xd8acfc : mint,
          t * 0.293,
          0.657,
          0.067 * sin(j * 3.4),
          0.093,
          0.561 - 0.512 * Math.abs(t),
          -1.474 * t,
          j * 0.127,
        );
      }
      crystal(gold, 0.027, 0.634, 0.151, 0.079, 0.167, 0.239);
      crystal(jade, -0.131, 0.624, 0.106, 0.061, 0.175, 0.59);
    });
  }

  function table(x, w) {
    at(x, 0, 5, () => {
      for (const s of both)
        for (const t of both) {
          const u = s * (w * 0.5 - 0.282),
            v = t * 1.17;
          turn(
            u,
            0,
            v,
            [
              [0, 0.124],
              [0.081, 0.155, walnut],
              [0.106, 0.148, brass],
              [0.141, 0.112, gold],
              [0.297, 0.075, cherry],
              [0.46, 0.132, oak],
              [0.529, 0.124, brass],
              [0.58, 0.162, straw],
              [0.703, 0.144, cherry],
            ],
            10,
          );
        }
      slab(cherry, 0, 0.569, 0, w - 0.347, 0.309, 2.632, 0.247);
      slab(brass, 0, 0.464, 0, w - 0.315, 0.057, 2.668, 0.252);
      slab(walnut, 0, 0.673, 0, w - 0.178, 0.129, 2.757, 0.283);
      slab(gold, 0, 0.747, 0, w - 0.11, 0.054, 2.831, 0.321);
      slab(oak, 0, 0.84, 0, w, 0.144, 2.939, 0.361);
      slab(ivory, 0, 0.92, 0, w - 0.047, 0.063, 2.886, 0.309);
      rim(gold, 0, 0.955, 0, w - 0.243, 2.736, 0.261, 0.047);
      top(0, 0.96, 0, () => {
        rect(walnut, 0, 0, 0, w - 0.354, 2.62, 0.248);
        rect(deep, 0, 0, 0.004, w - 0.437, 2.537, 0.214);
        for (const a of both)
          for (const b of both) {
            const dx = a * (w / 2 - 0.251),
              dz = b * 1.269;
            stroke(
              brass,
              [
                [dx - a * 0.288, dz],
                [dx - a * 0.179, dz - b * 0.17],
                [dx, dz - b * 0.299],
              ],
              0.025,
              0.01,
            );
            arc(gold, dx - a * 0.092, dz - b * 0.096, 0.013, 0.035);
          }
      });
      for (let j = 0; j < Math.floor(w * 4) - 2; j++) {
        const dx = (j - (Math.floor(w * 4) - 3) * 0.5) * 0.236;
        art(
          honey,
          [
            [dx - 0.065, 0.548],
            [dx, 0.606],
            [dx + 0.065, 0.548],
            [dx, 0.503],
          ],
          1.32,
        );
      }
      panel(cherry, 0, 0.601, 1.348, 0.601, 0.337, 0.082, 0.16);
      seal(0, 0.59, 1.394, 0.157);
    });
  }
  table(9, 4.938);
  table(15.5, 1.949);

  // A miniature relief model under discussion in the boardroom. The land
  // rises out of the chart in successive contours with a cut volcanic summit.
  at(9, 0.971, 5, () => {
    const coast = [
      [-1.83, -0.715],
      [-1.51, -0.64],
      [-1.411, -0.451],
      [-1.332, -0.591],
      [-1.184, -0.541],
      [-1.267, -0.163],
      [-1.792, -0.017],
      [-1.687, 0.176],
      [-1.854, 0.444],
      [-1.764, 0.776],
      [-1.402, 0.925],
      [-1.149, 0.842],
      [-0.917, 1.034],
      [-0.624, 0.93],
      [-0.464, 0.754],
      [-0.19, 0.817],
      [0.037, 0.666],
      [0.273, 0.874],
      [0.579, 0.812],
      [0.729, 0.496],
      [0.64, 0.278],
      [0.887, 0.183],
      [0.699, -0.058],
      [0.372, -0.104],
      [0.221, -0.313],
      [0.037, -0.248],
      [-0.279, -0.334],
      [-0.469, -0.51],
      [-0.779, -0.336],
      [-0.912, -0.529],
      [-0.784, -0.734],
      [-1.119, -0.967],
      [-1.543, -0.916],
    ];
    top(0, 0, 0, () => {
      rect(0x174961, 0, 0, 0, 4.196, 2.295, 0.167);
      // Hand-cut turquoise shallows around the shelf and island chain.
      art(
        0x237e88,
        coast.map(([u, v]) => [-0.597 + (u + 0.597) * 1.115, v * 1.091]),
        0.003,
      );
      for (const [x, y, r] of [
        [1.446, 0.594, 0.327],
        [0.97, -0.414, 0.264],
        [1.796, -0.642, 0.204],
        [-0.583, -0.888, 0.157],
      ])
        arc(0x289598, x, y, 0.004, r);
      for (let j = 0; j < 53; j++) {
        const x = (random() - 0.5) * 3.798,
          y = (random() - 0.5) * 1.969;
        stroke(
          0x308a98,
          [
            [x - 0.061, y],
            [x, y + 0.019],
            [x + 0.059, y],
          ],
          0.013,
          0.006,
        );
      }
      for (const [scale, c, h] of [
        [1.028, straw, 0.011],
        [1, jade, 0.022],
        [0.9, 0x6fa747, 0.036],
        [0.746, 0x94bc51, 0.046],
      ])
        art(
          c,
          coast.map(([u, v]) => [-0.597 + (u + 0.597) * scale, v * scale]),
          h,
        );
      for (const [x, y, r] of [
        [1.446, 0.594, 0.212],
        [0.97, -0.414, 0.152],
        [1.796, -0.642, 0.13],
        [-0.583, -0.888, 0.093],
      ]) {
        arc(straw, x, y, 0.014, r + 0.027);
        arc(jade, x, y, 0.023, r);
      }
      stroke(
        ice,
        [
          [-0.126, 0.716],
          [-0.054, 0.378],
          [-0.153, 0.104],
          [0.066, -0.12],
          [0.19, -0.348],
        ],
        0.071,
        0.053,
      );
      const road = [
        [-1.45, -0.637],
        [-1.524, 0.248],
        [-1.109, 0.293],
        [-0.662, 0.071],
        [-0.512, 0.399],
        [0.17, 0.331],
        [0.555, 0.248],
      ];
      stroke(ivory, road, 0.039, 0.064);
      for (const [x, y] of road) arc(gold, x, y, 0.068, 0.058);
      for (let i = 0; i < 24; i++) {
        const a = (i / 23) * PI * 1.595;
        arc(ivory, 0.555 + 1.175 * sin(a), 0.232 + 0.66 * (cos(a) - 0.785), 0.071, 0.018);
      }
      arc(gold, 1.712, 0.869, 0.014, 0.214, 0.021);
      for (let i = 0; i < 8; i++)
        at(
          1.712,
          0.869,
          0.021,
          () => {
            art(i % 2 ? gold : ivory, [
              [-0.036, 0.027],
              [0, i % 2 ? 0.114 : 0.185],
              [0.036, 0.027],
            ]);
          },
          0,
          0,
          (i * PI) / 4,
        );
    });
    for (const [x, z, r, h] of [
      [-1.347, -0.579, 0.244, 0.243],
      [-0.756, -0.521, 0.356, 0.397],
      [-0.284, -0.523, 0.198, 0.226],
    ]) {
      // Fluted spurs break up the cone below a pale, hollow crater lip.
      for (const [a, k] of [
        [0.21, 0.78],
        [1.9, 0.59],
        [3.72, 0.73],
        [5.1, 0.49],
      ]) {
        turn(
          x + sin(a) * r * 0.723,
          0.019,
          z + cos(a) * r * 0.687,
          [
            [0, 0.493 * r],
            [h * k * 0.52, 0.351 * r, 0x668646],
            [h * k, 0.127 * r, 0xa48953],
          ],
          6,
        );
      }
      turn(
        x,
        0.031,
        z,
        [
          [0, r],
          [h * 0.43, 0.682 * r, 0x81844a],
          [h * 0.72, 0.583 * r, oak],
          [h * 0.916, 0.413 * r, 0xdca878],
          [h, 0.354 * r, ivory],
          [h, 0.247 * r, straw],
          [h * 0.835, 0.189 * r, walnut],
          [h * 0.826, 0.157 * r, coral],
        ],
        9,
      );
    }
    for (const [u, v] of [
      [-1.148, 0.252],
      [-0.82, -0.136],
      [0.201, -0.561],
      [-1.607, -0.382],
    ]) {
      for (let j = 0; j < 6; j++) {
        const x = u + 0.137 * cos(j * 2.391),
          z = v + 0.117 * sin(j * 2.391),
          r = 0.054 + random() * 0.049;
        turn(
          x,
          0.033,
          z,
          [
            [0, r],
            [1.621 * r, r * 0.246, j % 2 ? 0x36744a : 0x448b46],
            [1.938 * r, 0.009, 0x96ca57],
          ],
          6,
        );
      }
    }
    for (const [x, z] of [
      [-1.467, 0.606],
      [-1.542, -0.195],
      [-0.657, -0.029],
      [0.473, -0.213],
      [1.455, -0.57],
    ]) {
      slab(ivory, x, 0.114, z, 0.189, 0.139, 0.146, 0.021);
      turn(
        x,
        0.161,
        z,
        [
          [0, 0.137],
          [0.077, 0.052, red],
        ],
        6,
      );
      rod(brass, [x, 0.217, z], [x, 0.45, z], 0.014);
      art(
        coral,
        [
          [x, 0.451],
          [x + 0.146, 0.407],
          [x, 0.364],
        ],
        z,
      );
    }
    // Tiny survey vessel and the short wake behind it.
    at(
      1.376,
      0.021,
      0.741,
      () => {
        slab(cherry, 0, 0.056, 0, 0.324, 0.101, 0.152, 0.073);
        rod(gold, [0, 0.097, 0], [0, 0.377, 0], 0.014);
        art(white, [
          [-0.013, 0.125],
          [-0.159, 0.125],
          [-0.017, 0.348],
        ]);
        art(ivory, [
          [0.143, 0.145],
          [0.017, 0.145],
          [0.017, 0.387],
        ]);
        for (const s of both)
          top(-0.139, 0.012, s * 0.071, () =>
            stroke(
              ice,
              [
                [0, 0],
                [-0.192, s * 0.067],
              ],
              0.025,
            ),
          );
      },
      0.395,
    );
  });

  // Mr. Stone's blotter faces west, across the invisible talk target.
  at(15.5, 0.971, 5, () => {
    top(-0.002, 0.002, 0.008, () => {
      rect(teal, 0, 0, 0, 1.234, 1.232, 0.107);
      rect(petrol, 0, 0, 0.005, 1.173, 1.184, 0.097);
    });
    // Hinged green banker lamp with a ribbed shade and pull chain.
    at(
      0.319,
      0,
      -0.825,
      () => {
        turn(0, 0, 0, [
          [0, 0.171],
          [0.042, 0.185, brass],
          [0.071, 0.12, gold],
          [0.111, 0.071, brass],
          [0.372, 0.028, straw],
          [0.393, 0.052, brass],
        ]);
        for (const s of both) {
          rod(brass, [0, 0.338, 0], [s * 0.235, 0.448, 0], 0.025);
          orb(straw, s * 0.245, 0.479, 0, 0.043);
        }
        orb(ivory, 0, 0.439, 0.046, 0.197, 0.082, 0.084);
        at(
          0,
          0.474,
          0,
          () => {
            turn(
              0,
              0,
              0,
              [
                [-0.226, 0.121],
                [-0.193, 0.14, gold],
                [-0.164, 0.151, teal],
                [-0.141, 0.154, mint],
                [0.141, 0.154, jade],
                [0.165, 0.151, teal],
                [0.197, 0.139, petrol],
                [0.226, 0.121, gold],
              ],
              14,
            );
            for (const side of both)
              turn(
                0,
                side * 0.176,
                0,
                [
                  [-0.012, 0.156],
                  [0.012, 0.156, brass],
                ],
                14,
              );
            rod(ice, [0.048, -0.126, 0.145], [0.048, 0.122, 0.145], 0.009);
          },
          0,
          0,
          PI / 2,
        );
        rod(gold, [0.179, 0.443, 0.108], [0.179, 0.223, 0.108], 0.009);
        orb(gold, 0.179, 0.214, 0.108, 0.019);
      },
      -0.276,
    );
    // Envelope and a signed letter held down by Devon's wax seal.
    at(
      0.063,
      0.015,
      -0.023,
      () => {
        slab(ivory, 0, 0.011, 0, 0.624, 0.019, 0.748, 0.023);
        top(0, 0.027, 0, () => {
          arc(brass, -0.191, 0.276, 0, 0.06, 0.016);
          rect(walnut, 0.051, 0.273, 0, 0.281, 0.027);
          for (let j = 0; j < 6; j++) {
            const w = 0.23 + random() * 0.216;
            rect(iron, -0.234 + w / 2, 0.164 - 0.056 * j, 0, w, 0.013);
          }
          stroke(
            petrol,
            [
              [0.019, -0.24],
              [0.082, -0.188],
              [0.077, -0.25],
              [0.126, -0.211],
              [0.154, -0.24],
              [0.224, -0.218],
            ],
            0.018,
          );
        });
      },
      -0.227,
    );
    top(
      -0.275,
      0.055,
      0.395,
      () => {
        rect(straw, 0, 0, 0, 0.473, 0.281, 0.021);
        stroke(
          oak,
          [
            [-0.23, 0.132],
            [0, -0.034],
            [0.23, 0.132],
          ],
          0.014,
          0.005,
        );
        arc(wine, 0, -0.03, 0.012, 0.048);
        arc(red, 0, -0.022, 0.016, 0.041);
      },
      0.26,
    );
    // Cut crystal paperweight, ink bottle and two-colour nib.
    turn(-0.373, 0, -0.763, [
      [0, 0.121],
      [0.041, 0.139, gold],
      [0.066, 0.108, iron],
    ]);
    crystal(mint, -0.373, 0.051, -0.763, 0.104, 0.204, 0.143);
    turn(
      0.412,
      0,
      0.499,
      [
        [0, 0.094],
        [0.094, 0.093, ink],
        [0.127, 0.063, deep],
        [0.143, 0.069, honey],
        [0.15, 0.05, ink],
      ],
      8,
    );
    at(
      0.412,
      0.111,
      0.499,
      () => {
        rod(gold, [0, 0, 0], [0, 0.528, 0], 0.012);
        art(
          [white, straw, ivory, white, ivory],
          [
            [-0.011, 0.097],
            [-0.092, 0.278],
            [-0.063, 0.418],
            [0, 0.555],
            [0, 0.169],
          ],
        );
        art(0xf6c176, [
          [0.01, 0.112],
          [0.078, 0.275],
          [0.062, 0.371],
          [0, 0.539],
        ]);
      },
      0,
      0,
      -0.283,
    );
    // Brass meridian and tilted axis of the president's desk globe.
    at(-0.161, 0, 0.897, () => {
      turn(0, 0, 0, [
        [0, 0.162],
        [0.044, 0.166, cherry],
        [0.069, 0.119, straw],
        [0.145, 0.037, brass],
      ]);
      at(
        0,
        0.34,
        0,
        () => {
          orb(0x22989c, 0, 0, 0, 0.193, 0.193, 0.193, 18);
          for (let j = 0; j < 12; j++) {
            const a = j * 2.399,
              v = 0.14 * sin(j * 1.207),
              r = Math.sqrt(0.191 ** 2 - v * v);
            orb(j % 2 ? 0xacc858 : straw, sin(a) * r, v, cos(a) * r, 0.049, 0.043, 0.028, 7);
          }
          rod(straw, [0, -0.245, 0], [0, 0.245, 0], 0.016);
          arc(gold, 0, 0, 0, 0.236, 0.024, 0, tau, 32);
          top(0, 0, 0, () => arc(brass, 0, 0, 0, 0.211, 0.023));
        },
        0.088,
        -0.26,
        0.338,
      );
    });
  });
  finish();
}
