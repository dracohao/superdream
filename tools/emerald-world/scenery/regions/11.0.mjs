// Devon Corporation • reception and marine collection
import { devon, paint } from "./devon.mjs";

export const indoor = true;
export const name = "Devon Corporation 1F";
export const actors = { 1: 8, 2: 8, 3: 4 };

export default function lobby(brush) {
  const { map, random } = brush;
  const {
    at,
    top,
    slab,
    panel,
    rim,
    turn,
    drum,
    rod,
    orb,
    art,
    rect,
    arc,
    stroke,
    label,
    seal,
    tint,
    crystal,
    leaf,
    plant,
    vitrine,
    windowBay,
    lamp,
    finish,
  } = devon(brush, 1);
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
    silver,
    white,
    brass,
    gold,
    straw,
    ivory,
    walnut,
    cherry,
    honey,
    wine,
    red,
    coral,
    lemon,
  } = paint;
  const { sin, cos, PI } = Math;

  // Gilt letters on dark bottle glass. The relief echoes the sunburst over
  // the paired doors in Rustboro, including the enamel D on the counter.
  // A bentwood architrave with a bottle-green lining and gilt corner fans.
  function galleryBay(x, z, w) {
    windowBay(x, z, w);
    at(x, 1.84, z, () => {
      slab(walnut, 0, 0.924, 0.139, w + 0.18, 0.124, 0.244, 0.048);
      slab(gold, 0, 0.865, 0.165, w + 0.115, 0.037, 0.205, 0.018);
      for (const side of [-1, 1]) {
        const u = side * (w / 2 - 0.019);
        panel(petrol, u, 0, 0.164, 0.103, 1.785, 0.104, 0.026);
        rect(gold, u, 0.008, 0.221, 0.024, 1.698);
        at(u, 0.844, 0.207, () => {
          art(
            [petrol, teal, deep, petrol],
            [
              [0, 0],
              [-side * 0.374, 0],
              [-side * 0.121, -0.128],
              [0, -0.361],
            ],
          );
          for (const [a, b] of [
            [0.251, 0.026],
            [0.098, 0.098],
            [0.026, 0.251],
          ])
            art(
              straw,
              [
                [0, -0.035],
                [-side * a, -b],
                [-side * 0.035, 0],
              ],
              0.006,
            );
        });
      }
    });
  }
  galleryBay(3.48, 1.126, 1.11);
  galleryBay(7.52, 1.126, 1.11);
  at(
    5.5,
    1.995,
    1.17,
    () => {
      panel(walnut, 0, 0, 0, 2.79, 1.47, 0.19, 0.27);
      panel(gold, 0, 0, 0.102, 2.74, 1.394, 0.102, 0.26);
      panel(petrol, 0, 0, 0.16, 2.61, 1.288, 0.092, 0.224);
      rect(teal, 0, 0.166, 0.211, 2.474, 0.85, 0.2);
      for (let i = 0; i < 19; i++) {
        const a = (PI * i) / 18,
          r = i % 2 ? 0.58 : 0.481;
        art(
          i % 2 ? gold : straw,
          [
            [-0.02 + cos(a) * 0.267, -0.026 + sin(a) * 0.267],
            [cos(a) * r * 1.68, -0.026 + sin(a) * r],
            [0.024 + cos(a) * 0.262, -0.03 + sin(a) * 0.278],
          ],
          0.219,
        );
      }
      arc(straw, 0, -0.037, 0.224, 0.321, 0.321, 0, PI);
      for (let j = 0; j < 2; j++) rect(j ? ice : mint, 0, -0.021 + j * 0.067, 0.229, 2.25 - j * 0.21, 0.027);
      label("DEVON", 0, -0.32, 0.233, 0.385, ivory);
    },
    0,
    -0.084,
  );
  for (const x of [2.594, 8.406]) lamp(x, 1.155);
  for (const x of [1, 17]) {
    galleryBay(x, 4.115, 1.84);
    plant(x === 1 ? 0.15 : 17.86, 0, 4.026, 1.27, true);
    lamp(x === 1 ? 1.979 : 16.021, 4.192);
  }
  // The NPC behind the counter stays unobstructed. The ends carry the
  // writing station and bell, leaving the middle free for conversations.
  at(5, 0, 4, () => {
    slab(walnut, 0, 0.075, 0, 4.7, 0.15, 0.785, 0.304);
    slab(gold, 0, 0.167, 0, 4.77, 0.064, 0.822, 0.296);
    slab(petrol, 0, 0.423, 0, 4.67, 0.48, 0.77, 0.304);
    for (let i = -12; i <= 12; i++) {
      const x = 0.158 * i;
      panel(teal, x, 0.436, 0.382, 0.119, 0.422, 0.041, 0.038);
      if (i % 3 === 0) rect(gold, x, 0.419, 0.407, 0.018, 0.374);
    }
    slab(brass, 0, 0.66, 0, 4.81, 0.117, 0.893, 0.31);
    slab(straw, 0, 0.703, 0, 4.875, 0.04, 0.943, 0.309);
    slab(white, 0, 0.789, 0, 4.914, 0.138, 0.956, 0.348);
    rim(honey, 0, 0.862, 0, 4.72, 0.814, 0.291, 0.023);
    panel(brass, 0, 0.432, 0.411, 0.912, 0.504, 0.073, 0.2);
    panel(ink, 0, 0.432, 0.458, 0.855, 0.431, 0.044, 0.19);
    seal(0, 0.437, 0.491, 0.206);
    at(
      -1.413,
      0.857,
      -0.007,
      () => {
        slab(deep, 0, 0.041, 0, 0.615, 0.076, 0.48, 0.073);
        for (let i = 0; i < 4; i++)
          for (let j = 0; j < 2; j++)
            slab(
              i === 3 ? coral : steel,
              -0.176 + i * 0.115,
              0.088,
              -0.099 + j * 0.084,
              0.085,
              0.042,
              0.052,
              0.015,
            );
        panel(iron, 0, 0.213, 0.102, 0.54, 0.313, 0.088, 0.045);
        rect(mint, 0, 0.231, 0.151, 0.421, 0.162, 0.018);
        for (let i = 0; i < 3; i++) rect(petrol, 0.076 - 0.09 * i, 0.231, 0.155, 0.046, 0.109);
      },
      0.27,
    );
    // Registration ledger, ruled pages, fountain pen and call bell.
    at(
      0.894,
      0.859,
      0,
      () => {
        slab(wine, 0, 0.018, 0, 0.726, 0.044, 0.482, 0.043);
        for (const side of [-1, 1]) slab(honey, side * 0.155, 0.047, 0, 0.299, 0.029, 0.393, 0.022);
      },
      -0.21,
    );
    top(
      0.894,
      0.922,
      0,
      () => {
        rect(walnut, 0, 0, 0, 0.041, 0.389);
        art(
          red,
          [
            [-0.111, -0.165],
            [-0.062, -0.165],
            [-0.062, -0.28],
            [-0.086, -0.255],
            [-0.111, -0.28],
          ],
          0.012,
        );
        for (const s of [-1, 1]) {
          rect(ivory, s * 0.153, 0, 0.005, 0.29, 0.38, 0.024);
          for (let i = 0; i < 5; i++)
            rect(i ? steel : wine, s * 0.153, 0.124 - 0.062 * i, 0.009, i === 4 ? 0.12 : 0.208, 0.014);
        }
        rod(ink, [0.153, 0.227, 0.023], [0.324, -0.065, 0.023], 0.021);
        rod(gold, [0.324, -0.065, 0.023], [0.358, -0.123, 0.023], 0.014);
      },
      -0.21,
    );
    turn(-0.622, 0.862, 0.108, [
      [0, 0.151],
      [0.041, 0.156, walnut],
      [0.062, 0.124, gold],
      [0.123, 0.104, brass],
      [0.174, 0.058, straw],
      [0.182, 0.019, gold],
      [0.213, 0.017, iron],
      [0.236, 0.047, gold],
    ]);
    plant(1.828, 0.857, 0, 0.535, true);
  });

  function capsule(x, y, z, r, c) {
    orb(c, x, y, z, r, r, r, 10);
  }
  // The two signs are readable exhibits, each with its own script.
  for (const { x, z } of map.signs) {
    if (x === 3)
      vitrine(x, z, teal, () => {
        turn(0, 0.588, 0, [
          [0, 0.211],
          [0.039, 0.221, gold],
          [0.124, 0.134, silver],
          [0.141, 0.167, straw],
        ]);
        capsule(0, 0.921, 0, 0.209, red);
        capsule(-0.178, 0.698, 0.158, 0.103, 0x307ad6);
        capsule(0.178, 0.698, 0.158, 0.103, lemon);
      });
    else
      vitrine(x, z, deep, () => {
        orb(iron, 0, 0.652, 0.017, 0.292, 0.103, 0.22);
        crystal(jade, -0.041, 0.655, 0, 0.142, 0.536, 0.17);
        crystal(mint, 0.062, 0.648, 0.02, 0.102, 0.386, -0.46);
        crystal(ice, -0.108, 0.646, 0.067, 0.084, 0.285, 0.723);
        crystal(gold, 0.011, 0.637, 0.157, 0.067, 0.16, -0.06);
      });
  }

  // A reef in a bowed brass surround in the solid wall between the two bays.
  // Space the fish off the gradient back and keep the front open to the camera.
  at(
    10.5,
    0,
    4.064,
    () => {
      panel(walnut, 0, 1.604, 0, 3.439, 2.62, 0.277, 0.27);
      panel(brass, 0, 1.615, 0.113, 3.368, 2.52, 0.214, 0.25);
      panel(steel, 0, 1.609, 0.212, 3.254, 2.414, 0.103, 0.195);
      panel(deep, 0, 1.609, 0.266, 3.16, 2.317, 0.061, 0.156);
      art(
        [0x163b69, 0x125276, 0x32ebd9, 0x238abf],
        [
          [-1.507, 0.547],
          [1.507, 0.547],
          [1.507, 2.701],
          [-1.507, 2.701],
        ],
        0.302,
      );
      for (let i = 0; i < 8; i++) {
        const x = -1.373 + i * 0.343,
          w = 0.069 + random() * 0.14;
        art(
          [0x1c6386, 0x1f7291, 0x63f7e6, 0x38cbdd],
          [
            [x - 0.084, 0.676],
            [x + 0.316, 0.676],
            [x + w, 2.672],
            [x, 2.672],
          ],
          0.303,
        );
      }
      for (let i = 0; i < 3; i++) {
        const pts = [
          [-1.49, 0.552],
          [1.49, 0.552],
        ];
        for (let j = 16; j >= 0; j--)
          pts.push([-1.49 + (j * 2.98) / 16, 1.08 - 0.155 * i + random() * 0.245]);
        art([0x10748b, 0x155275, 0x113853][i], pts, 0.308 + i * 0.004);
      }
      for (const s of [-1, 1]) {
        for (let j = 0; j < 8; j++) {
          const x = s * (1.12 + random() * 0.205);
          leaf(
            j % 2 ? 0x2dbb8a : mint,
            x,
            0.618,
            0.34,
            s * (1.1 + random() * 1.08),
            0.106 + random() * 0.163,
            0.267 + random() * 0.924,
            0.048,
            0.097,
          );
        }
        for (let j = 0; j < 4; j++) {
          const u = s * (0.725 + j * 0.099),
            y = 0.871 + random() * 0.324;
          stroke(
            s > 0 ? coral : 0xff9f61,
            [
              [u, 0.719],
              [u + 0.035, y],
              [u + 0.122, y + 0.101],
              [u + 0.122, y + 0.196],
            ],
            0.052,
            0.414,
          );
          stroke(
            s > 0 ? coral : 0xff9f61,
            [
              [u + 0.032, y - 0.044],
              [u - 0.055, y + 0.034],
              [u - 0.067, y + 0.134],
            ],
            0.043,
            0.414,
          );
        }
      }
      for (let i = 0; i < 23; i++)
        orb(
          [teal, steel, 0x53849a, ivory][i % 4],
          -1.395 + i * 0.127,
          0.634 + random() * 0.055,
          0.409,
          0.121,
          0.064 + random() * 0.1,
          0.071,
          7,
        );
      // Overlapping plate corals grow out of two different rock ledges.
      for (const [x, y, r, c] of [
        [-0.91, 0.73, 0.31, petrol],
        [-0.61, 0.72, 0.184, teal],
        [0.995, 0.748, 0.275, deep],
        [0.728, 0.715, 0.153, petrol],
      ]) {
        orb(c, x, y, 0.436, r, r * 0.62, r * 0.36, 8);
      }
      for (const [x, y, r, c] of [
        [-0.823, 0.836, 0.19, coral],
        [-0.727, 0.891, 0.114, 0xff9253],
        [-1.038, 0.811, 0.127, 0xf2854b],
        [0.962, 0.846, 0.177, 0x996abd],
        [1.033, 0.905, 0.109, 0xd581bd],
      ]) {
        at(
          x,
          y,
          0.466,
          () => {
            turn(
              0,
              0,
              0,
              [
                [-0.036, r * 0.21],
                [0.039, r, c],
                [0.049, r * 1.04, ivory],
                [0.043, r * 0.77, c],
                [0.026, r * 0.29, tint(c, 0.67)],
              ],
              11,
            );
          },
          0,
          -0.124,
          (x + 0.88) * 0.19,
        );
      }
      function fish(x, y, s, dir, c) {
        at(x, y, 0.468, () => {
          const u = (dx, dy) => [dir * dx * s, dy * s];
          art(
            [honey, straw, coral, honey],
            [u(-0.146, 0), u(-0.342, 0.151), u(-0.296, 0), u(-0.337, -0.121)],
          );
          art(c, [u(-0.1, 0.072), u(-0.144, 0.197), u(0.129, 0.067)]);
          art(gold, [u(0, -0.041), u(-0.114, -0.165), u(0.132, -0.05)]);
          orb(c, 0, 0, 0, 0.225 * s, 0.119 * s, 0.087 * s, 12);
          for (const dx of [-0.087, 0.04]) orb(ivory, dx * s, 0, 0, 0.023 * s, 0.117 * s, 0.092 * s, 8);
          arc(ink, 0.138 * dir * s, 0.025 * s, 0.079 * s, 0.028 * s);
          arc(white, 0.143 * dir * s, 0.036 * s, 0.084 * s, 0.009 * s);
        });
      }
      fish(-0.527, 1.82, 1.36, 1, coral);
      fish(0.668, 2.069, 1, -1, lemon);
      fish(0.46, 1.444, 0.85, -1, 0xff9044);
      fish(-0.115, 1.183, 0.56, 1, 0xffda5a);
      for (let j = 0; j < 3; j++)
        for (let i = 0; i < 6; i++) {
          const x = [-1.076, 0.04, 1.21][j] + 0.047 * sin(i * 4),
            y = 1.281 + i * 0.22 + random() * 0.143;
          const r = 0.022 + random() * 0.036;
          arc(ice, x, y, 0.539, r, 0.01, 0.36, 5.6, 12);
          arc(white, x - r * 0.36, y + r * 0.44, 0.544, 0.012);
        }
      // Stepped projecting hood, enamel fascia and rolled lower rail.
      slab(petrol, 0, 2.798, 0.456, 3.147, 0.128, 0.238, 0.071);
      slab(brass, 0, 2.864, 0.403, 3.251, 0.059, 0.389, 0.059);
      top(0, 2.897, 0.403, () => {
        rect(petrol, 0, 0, 0, 3.139, 0.282, 0.059);
        for (const s of [-1, 1]) {
          art(
            [honey, straw, gold],
            [
              [s * 0.212, 0],
              [s * 1.451, 0.042],
              [s * 1.451, -0.042],
            ],
            0.005,
          );
          arc(gold, s * 0.177, 0, 0.006, 0.027);
        }
        art(
          ice,
          [
            [-0.126, 0],
            [0, 0.093],
            [0.126, 0],
            [0, -0.093],
          ],
          0.006,
        );
      });
      slab(straw, 0, 2.732, 0.477, 3.093, 0.033, 0.225, 0.032);
      slab(walnut, 0, 0.434, 0.426, 3.239, 0.137, 0.348, 0.061);
      rod(gold, [-1.546, 0.532, 0.563], [1.546, 0.532, 0.563], 0.041, 10);
      for (const [y, c, w] of [
        [0.454, brass, 0.353],
        [0.55, straw, 0.383],
        [2.731, ice, 0.27],
        [2.816, gold, 0.345],
      ])
        slab(c, 0, y, 0.292, 3.292, 0.086, w, 0.13);
      for (const s of [-1, 1]) {
        rod(silver, [s * 1.534, 0.557, 0.39], [s * 1.534, 2.703, 0.39], 0.052);
        for (const d of [0, 0.111])
          stroke(
            ice,
            [
              [s * 1.236 + d, 2.111],
              [s * 1.236 + d + 0.126, 2.484],
            ],
            d ? 0.02 : 0.045,
            0.547,
          );
      }
    },
    0,
    -0.044,
  );

  // The brass compass runs across the guard's patrol, entirely below shoe level.
  top(13.985, 0.008, 6.522, () => {
    arc(wine, 0, 0, 0, 1.328, 0.097, 0, 2 * PI, 56);
    for (const r of [1.344, 1.236, 0.995]) arc(honey, 0, 0, 0.003, r, 0.021, 0, 2 * PI, 56);
    for (let i = 0; i < 16; i++)
      at(
        0,
        0,
        0.004,
        () => {
          const h = i % 4 ? (i % 2 ? 0.65 : 0.923) : 1.158;
          art(tint(wine, 1.34), [
            [-0.199, 0.36],
            [0, h],
            [0, 0.322],
          ]);
          art(0xf4ac69, [
            [0, 0.322],
            [0, h],
            [0.199, 0.36],
          ]);
        },
        0,
        0,
        (i * PI) / 8,
      );
    arc(cherry, 0, 0, 0.007, 0.37);
    arc(straw, 0, 0, 0.01, 0.331, 0.041);
    art(
      honey,
      [
        [0, 0.231],
        [0.142, 0],
        [0, -0.231],
        [-0.142, 0],
      ],
      0.012,
    );
  });
  const exits = map.warps.filter((w) => w.to === "0.3");
  top((exits[0].x + exits[1].x) / 2, 0.007, 7.984, () => {
    rect(wine, 0, 0, 0, 2.147, 0.964, 0.125);
    rect(straw, 0, 0, 0.003, 2.038, 0.889, 0.104);
    rect(red, 0, 0, 0.006, 1.955, 0.8, 0.078);
    for (const s of [-1, 1]) {
      for (const y of [-0.162, 0.025])
        stroke(
          ivory,
          [
            [s * 0.5 - 0.193, y + 0.138],
            [s * 0.5, y],
            [s * 0.5 + 0.193, y + 0.138],
          ],
          0.06,
          0.009,
        );
      rect(gold, s * 0.85, 0, 0.009, 0.032, 0.532);
    }
  });
  finish();
}
