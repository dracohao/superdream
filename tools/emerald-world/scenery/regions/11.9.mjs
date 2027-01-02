import { flat, paint } from "./11.8.mjs";

export const name = "Rustboro City Flat 1 · 2F";
export const indoor = true;
// Five stationary doll events have their own geometry. A zero alias keeps
// the field renderer from drawing a townsperson on a doll's talk target.
export const actors = { 1: 4, 2: 1, 3: 0, 4: 0, 5: 0, 6: 2, 7: 0, 8: 0 };

const {
  ink,
  plum,
  walnut,
  cedar,
  oak,
  caramel,
  honey,
  straw,
  linen,
  cream,
  brass,
  gold,
  pine,
  deep,
  teal,
  jade,
  ice,
  wine,
  red,
  coral,
  peach,
} = paint;
const { PI, sin, cos } = Math;
const half = PI / 2,
  sides = [-1, 1];

export default function upstairs(brush) {
  const {
    at,
    top,
    finish,
    slab,
    panel,
    orb,
    turn,
    disc,
    line,
    rod,
    art,
    rect,
    spot,
    trim,
    star,
    taskLamp,
    bouquet,
    pick,
    jitter,
    fabric,
  } = flat(brush, true);

  const lilac = 0x9481da,
    iris = 0x574c9c,
    sky = 0x8bcffa,
    petal = 0xf78598;
  function bed() {
    // Walda's live pose stays at (9,5). The turned-back quilt meets her waist,
    // with the pillow just behind her and the blanket falling over the foot.
    at(9, 0, 5.5, () => {
      for (const s of sides)
        for (const t of sides) {
          const h = t < 0 ? 0.823 : 0.417;
          turn(
            s * 0.497,
            0.015,
            t * 0.829,
            [
              [0, 0.061, walnut],
              [0.081, 0.074, brass],
              [0.128, 0.057, oak],
              [h - 0.127, 0.046, oak],
              [h - 0.094, 0.081, caramel],
              [h - 0.054, 0.061, brass],
              [h, 0.067],
            ],
            8,
          );
          orb(gold, s * 0.497, h + 0.044, t * 0.829, 0.07);
        }
      slab(cedar, 0, 0.196, 0, 1.015, 0.241, 1.736, 0.083);
      slab(honey, 0, 0.274, 0, 1.072, 0.068, 1.789, 0.077);
      slab(linen, 0, 0.371, 0, 1.02, 0.173, 1.691, 0.124, 0.063);
      panel(walnut, 0, 0.539, -0.868, 1.036, 0.563, 0.093, 0.16);
      panel(iris, 0, 0.587, -0.808, 0.88, 0.382, 0.048, 0.124);
      line(
        caramel,
        [
          [-0.513, 0.747, -0.854],
          [-0.256, 0.82, -0.854],
          [0, 0.862, -0.854],
          [0.256, 0.82, -0.854],
          [0.513, 0.747, -0.854],
        ],
        0.047,
      );
      at(
        0,
        0.541,
        -0.668,
        () => {
          slab(cream, 0, 0, 0, 0.827, 0.2, 0.442, 0.178, 0.074);
          trim(straw, 0, 0.102, 0, 0.698, 0.307, 0.109, 0.025);
        },
        -0.041,
        0.273,
      );
      const fold = (u, v) => {
        const a = u * 2 - 1,
          s = Math.abs(a),
          edge = Math.max(0, (s - 0.72) / 0.28);
        const drop = Math.max(0, 1 - v * 6);
        const y =
          0.487 +
          0.085 * (1 - s * s) +
          0.019 * cos(a * 13 + 2 * v) +
          0.012 * sin(15 * v) -
          0.283 * edge * edge -
          0.244 * drop * drop;
        return [
          0.698 * a - 0.136 * a * edge * edge,
          y,
          0.943 - 1.261 * v - 0.14 * drop * drop,
          0.99 - 0.22 * edge - 0.13 * drop + 0.047 * sin(u * 37 - v * 6),
        ];
      };
      fabric(lilac, 28, 25, fold);
      for (const v of [0.178, 0.223, 0.781, 0.817]) {
        const pts = Array.from({ length: 23 }, (_, i) => {
          const [x, y, z] = fold(i / 22, v);
          return [x, y + 0.008, z];
        });
        line(v === 0.178 || v === 0.817 ? linen : iris, pts, 0.013, 25, 5);
      }
      fabric(cream, 28, 6, (u, v) => {
        const [x, y, z, k] = fold(u, 0.842 + v * 0.158);
        return [x, y + 0.03 + 0.032 * sin(PI * v), z, k];
      });
      for (let i = 0; i < 8; i++) {
        const u = 0.26 + 0.157 * (i % 4),
          v = 0.379 + (i < 4 ? 0 : 1) * 0.218;
        const [x, y, z] = fold(u, v);
        top(x, y + 0.018, z, () => star(i % 3 ? cream : straw, 0, 0, 0, 0.063, 4, i * 0.73));
      }
      panel(cedar, 0, 0.242, 0.863, 1.036, 0.241, 0.087, 0.065);
      rect(honey, 0, 0.25, 0.91, 0.825, 0.072, 0.029);
      for (const s of sides)
        art(
          walnut,
          [
            [s * 0.08, 0.25],
            [s * 0.228, 0.277],
            [s * 0.381, 0.25],
            [s * 0.228, 0.223],
          ],
          0.913,
        );
      star(straw, 0, 0.25, 0.915, 0.091, 5);
    });
    finish("Turned bed · star quilt");
  }

  // Bedtime companions. Keep the five seats tied to the room's talk
  // targets. Faces tilt up toward the camera and every bib carries one
  // little embroidered star from the quilt.
  function companion({ id, x, z }) {
    const [coat, bib, angle] = {
      3: [cream, iris, -0.155],
      4: [cedar, teal, -0.408],
      5: [lilac, wine, -0.189],
      7: [0x53769a, coral, 0.319],
      8: [caramel, deep, 0.171],
    }[id];
    at(
      x,
      0.017,
      z,
      () => {
        orb(coat, 0, 0.212, 0, 0.198, 0.213, 0.157, 12);
        orb(linen, 0, 0.209, 0.067, 0.148, 0.168, 0.11, 10);
        for (const s of sides) {
          at(
            0.198 * s,
            0.243,
            0,
            () => {
              orb(coat, 0, -0.015, 0, 0.081, 0.143, 0.077);
              orb(id === 4 ? plum : coat, 0, -0.104, 0.01, 0.067, 0.075, 0.068);
            },
            0,
            -0.54,
            s * 0.55,
          );
          orb(id === 8 || id === 4 ? plum : coat, s * 0.131, 0.085, 0.127, 0.092, 0.084, 0.117, 10);
          orb(id === 7 ? sky : peach, s * 0.131, 0.087, 0.222, 0.053, 0.051, 0.028);
        }
        orb(bib, 0, 0.33, 0.019, 0.204, 0.075, 0.162, 12);
        art(
          bib,
          [
            [-0.137, 0.334],
            [0, 0.17],
            [0.142, 0.334],
          ],
          0.183,
        );
        star(straw, 0, 0.277, 0.188, 0.046, 5, 0.12);
        at(
          0,
          0.49,
          0.01,
          () => {
            orb(coat, 0, 0, 0, 0.252, 0.216, 0.211, 16);
            if (id === 3) {
              for (let i = -2; i <= 2; i++)
                orb(cream, i * 0.082, 0.165 - 0.017 * i * i, 0.056, 0.098, 0.097, 0.096, 10);
              orb(linen, 0, -0.032, 0.104, 0.198, 0.17, 0.133, 12);
            } else if (id === 7) {
              // Cuffed fisherman's cap and a pair of ivory tusks.
              turn(
                0,
                0.106,
                0,
                [
                  [0, 0.211, coral],
                  [0.043, 0.222, wine],
                  [0.065, 0.2, coral],
                  [0.127, 0.155, red],
                  [0.172, 0.093, coral],
                  [0.19, 0.023],
                ],
                16,
              );
              orb(straw, 0, 0.31, 0, 0.063);
              for (const s of sides) {
                orb(cream, s * 0.058, -0.134, 0.207, 0.028, 0.086, 0.027);
                orb(linen, s * 0.067, -0.073, 0.215, 0.081, 0.058, 0.048, 10);
              }
            }
            for (const s of sides) {
              if (id !== 7) {
                const h = id === 5 ? 0.185 : 0.109;
                at(
                  0.19 * s,
                  id === 3 ? 0.036 : 0.146,
                  -0.025,
                  () => {
                    orb(coat, 0, 0.061, 0, 0.082, h, 0.06, 10);
                    orb(id === 4 ? plum : peach, 0, 0.062, 0.036, 0.055, h * 0.72, 0.033);
                  },
                  0,
                  -0.09,
                  -s * (id === 3 ? 1.93 : id === 5 ? 0.32 : 0.81),
                );
              }
              if (id === 4) {
                at(
                  s * 0.111,
                  0.019,
                  0.154,
                  () => {
                    orb(cream, 0, 0, 0, 0.069, 0.131, 0.055, 10);
                    orb(plum, 0, -0.004, 0.038, 0.064, 0.063, 0.024);
                  },
                  0,
                  0,
                  -s * 0.52,
                );
              } else if (id === 8) {
                const antler = [
                  [s * 0.088, 0.15, 0],
                  [s * 0.084, 0.243, 0],
                  [s * 0.13, 0.288, 0],
                  [s * 0.132, 0.349, 0],
                ];
                line(walnut, antler, 0.026, 9);
                orb(walnut, ...antler[3], 0.026);
                rod(walnut, antler[1], [s * 0.029, 0.312, 0], 0.022);
                orb(walnut, s * 0.029, 0.312, 0, 0.022);
                orb(straw, s * 0.063, 0.116, 0.173, 0.022);
              }
              const f = id === 3 || id === 4 ? 0.219 : 0.19;
              orb(ink, s * 0.096, 0.014, f, 0.03, 0.041, 0.019, 10);
              orb(cream, s * 0.096 - 0.008, 0.03, f + 0.016, 0.011);
            }
            if (id !== 7) {
              const d = id === 5;
              orb(d ? 0xdecff9 : cream, 0, -0.077, 0.192, d ? 0.143 : 0.102, d ? 0.085 : 0.066, 0.069, 12);
              if (d) for (const s of sides) orb(plum, s * 0.052, -0.062, 0.253, 0.014, 0.02, 0.008);
              else orb(plum, 0, -0.054, 0.255, 0.033, 0.021, 0.015);
              line(
                plum,
                [
                  [-0.044, -0.095, 0.253],
                  [0, -0.111, 0.256],
                  [0.044, -0.095, 0.253],
                ],
                0.007,
                7,
                5,
              );
            } else orb(ink, 0, -0.046, 0.255, 0.048, 0.029, 0.028);
          },
          0,
          -0.57,
          id % 2 ? 0.098 : -0.08,
        );
      },
      angle,
    );
  }
  bed();
  for (const event of brush.map.events) if (actors[event.id] === 0) companion(event);
  finish("Bedtime companions");

  function sofa() {
    at(10.239, 0, 1.018, () => {
      for (const s of sides) {
        turn(s * 1.031, 0.005, 0.253, [
          [0, 0.078, walnut],
          [0.071, 0.09, oak],
          [0.169, 0.109, brass],
          [0.193, 0.119],
        ]);
      }
      slab(cedar, 0, 0.224, 0, 2.376, 0.161, 0.869, 0.134);
      slab(caramel, 0, 0.312, 0, 2.403, 0.062, 0.896, 0.127);
      slab(0xd99457, 0, 0.386, 0, 2.364, 0.141, 0.866, 0.106);
      panel(0xd99059, 0, 0.795, -0.268, 2.461, 0.976, 0.317, 0.227, 0.089);
      for (let i = -1; i <= 1; i++) {
        const x = i * 0.729;
        at(
          x,
          0.928,
          -0.176,
          () => {
            panel(linen, 0, 0, 0, 0.751, 0.698, 0.238, 0.13, 0.088);
            for (const s of sides) orb(honey, s * 0.182, 0.053, 0.12, 0.037, 0.038, 0.016);
          },
          0,
          -0.134,
        );
        slab(cream, x, 0.535, 0.111, 0.746, 0.191, 0.659, 0.095, 0.064);
        slab(honey, x, 0.501, 0.44, 0.657, 0.021, 0.02, 0.008);
      }
      for (const s of sides) {
        slab(linen, s * 1.13, 0.539, 0.032, 0.247, 0.511, 0.856, 0.11, 0.064);
        at(
          s * 1.13,
          0.796,
          0.032,
          () => {
            turn(
              0,
              0,
              0,
              [
                [-0.371, 0.103, honey],
                [-0.32, 0.136, linen],
                [0.354, 0.145, honey],
                [0.424, 0.137, cream],
                [0.456, 0.101, caramel],
              ],
              12,
            );
          },
          0,
          half,
        );
        at(
          s * 0.853,
          0.85,
          0.126,
          () => {
            const c = s > 0 ? teal : coral;
            panel(c, 0, 0, 0, 0.489, 0.488, 0.248, 0.16, 0.093);
            for (let i = 0; i < 5; i++)
              spot(cream, 0.098 * sin((i * 2 * PI) / 5), 0.098 * cos((i * 2 * PI) / 5), 0.129, 0.062);
            spot(gold, 0, 0, 0.134, 0.064);
          },
          -s * 0.349,
          -0.42,
          -s * 0.24,
        );
      }
      // Tucked throw with a rolled hem and alternating wool tassels.
      const drape = (u, v) => {
        const a = Math.min(1, Math.max(0, (v - 0.37) / 0.2)) * half;
        const y = 0.324 + 0.709 * Math.min(v, 0.37) + 0.085 * sin(a);
        const z = 0.385 + 0.085 * cos(a) - 1.089 * Math.max(0, v - 0.57);
        const ripple = 0.013 * sin(u * 6 * PI + v);
        return [
          u * 0.566 - 0.455,
          y + ripple * sin(a),
          z + ripple * cos(a),
          0.917 + 0.071 * cos(u * 6 * PI + v),
        ];
      };
      fabric(lilac, 18, 16, drape);
      for (const v of [0.075, 0.21, 0.32])
        line(
          v === 0.21 ? straw : iris,
          Array.from({ length: 16 }, (_, i) => {
            const [x, y, z] = drape(i / 15, v);
            return [x, y + 0.013, z + 0.012];
          }),
          0.013,
          16,
          5,
        );
      for (let i = 0; i <= 10; i++) {
        const [x, y, z] = drape(i / 10, 0);
        rod(i % 2 ? straw : lilac, [x, y, z], [x - 0.015, y - 0.061, z + 0.013], 0.017, 4);
      }
    });
  }

  function books() {
    at(11.996, 0, 0.955, () => {
      const moss = 0x719238,
        lime = 0xb1c64b;
      panel(moss, 0, 0.821, -0.353, 1.021, 1.634, 0.136, 0.06);
      panel(pine, 0, 0.871, -0.268, 0.862, 1.348, 0.048);
      for (const s of sides) slab(moss, s * 0.453, 0.859, 0, 0.104, 1.591, 0.736);
      for (const y of [0.086, 0.638, 1.132, 1.626]) {
        slab(moss, 0, y, 0.01, 1.003, 0.101, 0.738);
        slab(lime, 0, y + 0.014, 0.393, 1.021, 0.089, 0.11);
      }
      for (let j = 0; j < 3; j++) {
        const y = [0.138, 0.69, 1.181][j];
        for (let i = 0; i < (j === 1 ? 3 : 6); i++) {
          const h = 0.287 + jitter(0.05) + (j === 0 ? 0.114 : 0.055);
          const c = pick([red, teal, iris, caramel, sky, wine, jade]);
          at(
            -0.335 + 0.119 * i,
            y,
            0.136 + jitter(0.021),
            () => {
              slab(c, 0, h * 0.5, 0, 0.11, h, 0.366, 0.021);
              slab(linen, 0, h - 0.003, -0.005, 0.076, 0.016, 0.291, 0.006);
              rect(straw, 0, h - 0.088, 0.186, 0.071, 0.019);
              rect(honey, 0, 0.041, 0.186, 0.086, 0.028);
            },
            0,
            0,
            i === 5 ? -0.168 : 0,
          );
        }
        if (j === 1)
          for (let i = 0; i < 3; i++) {
            slab([teal, red, lilac][i], 0.183, y + 0.042 + i * 0.089, 0.177, 0.365, 0.084, 0.336);
            rect(linen, 0.18, y + 0.042 + i * 0.089, 0.349, 0.317, 0.041);
          }
      }
      bouquet(0, 1.682, 0.092, 1.196, iris);
    });
  }

  // The family make their own little paper sky above the settee.
  function nursery() {
    sofa();
    books();
    at(10.271, 2.123, 0.547, () => {
      panel(cedar, 0, 0, 0, 1.885, 1.164, 0.139, 0.093);
      panel(honey, 0, 0, 0.069, 1.812, 1.097, 0.06, 0.08);
      rect(cream, 0, 0, 0.105, 1.717, 0.999, 0.044);
      rect(0x5a88bf, 0, 0, 0.113, 1.565, 0.859);
      spot(straw, 0.429, 0.158, 0.119, 0.169);
      for (const [x, y] of [
        [-0.49, 0.253],
        [-0.099, 0.149],
        [0.127, 0.331],
        [0.62, -0.063],
      ])
        star(cream, x, y, 0.122, 0.051);
      for (let j = 0; j < 2; j++) {
        const points = [
          [-0.782, -0.429],
          [0.782, -0.429],
        ];
        for (let i = 12; i >= 0; i--)
          points.push([(i / 6 - 1) * 0.782, -0.214 - 0.118 * j + 0.061 * sin(i * 0.91 + j * 2)]);
        art(j ? deep : jade, points, 0.127 + j * 0.007);
      }
      for (const [x, y, s] of [
        [-0.263, 0.026, 1],
        [0.237, -0.097, 0.544],
      ])
        at(
          x,
          y,
          0.143,
          () => {
            art(
              oak,
              [
                [-0.192, -0.176],
                [0.193, -0.176],
                [0.105, -0.268],
                [-0.131, -0.268],
              ],
              0,
            );
            art(
              cream,
              [
                [-0.034, 0.228],
                [-0.189, -0.15],
                [-0.034, -0.15],
              ],
              0.006,
            );
            art(
              coral,
              [
                [0, 0.244],
                [0, -0.15],
                [0.169, -0.15],
              ],
              0.007,
            );
            rect(walnut, -0.014, 0.051, 0.013, 0.024, 0.468);
            art(
              straw,
              [
                [-0.017, 0.316],
                [-0.183, 0.282],
                [-0.017, 0.227],
              ],
              0.018,
            );
          },
          0,
          0,
          0,
          s,
        );
    });
    line(
      walnut,
      [
        [9.097, 2.984, 0.539],
        [10.16, 2.823, 0.639],
        [11.511, 3.021, 0.555],
      ],
      0.017,
      13,
      5,
    );
    for (let i = 0; i <= 8; i++) {
      const x = 9.23 + i * 0.26,
        y = 2.817 + 0.134 * (x - 10.16) ** 2;
      at(
        x,
        y,
        0.64,
        () =>
          art(
            [coral, iris, teal, gold][i % 4],
            [
              [-0.1, 0],
              [0.108, 0],
              [0.008, -0.186 - jitter(0.043)],
            ],
            0,
          ),
        0,
        -0.23,
        jitter(0.143),
      );
    }
    // The short wall by the landing has a toy train and a hand-built kite.
    at(0.203, 0, 0.97, () => {
      slab(iris, 0, 0.244, 0, 1.235, 0.456, 0.791, 0.094);
      slab(lilac, 0, 0.493, 0, 1.265, 0.114, 0.829, 0.079);
      panel(gold, 0, 0.394, 0.417, 0.171, 0.177, 0.071, 0.042);
      star(cream, -0.374, 0.26, 0.403, 0.104, 5, 0.27);
      star(straw, 0.369, 0.26, 0.403, 0.137, 5, -0.17);
      for (let i = 0; i < 2; i++) {
        const x = 0.262 - 0.523 * i;
        slab(i ? red : deep, x, 0.709, 0.026, 0.475, 0.177, 0.227, 0.032);
        for (const s of sides)
          at(
            x + 0.136 * s,
            0.634,
            0.026,
            () => {
              disc(walnut, 0, 0, 0, 0.077, 0.304, 9);
              disc(gold, 0, 0.162, 0, 0.036, 0.021, 8);
            },
            0,
            half,
          );
        if (i) {
          panel(teal, x - 0.099, 0.883, 0.033, 0.233, 0.209, 0.241);
          rect(ice, x - 0.088, 0.888, 0.158, 0.139, 0.117);
          slab(red, x - 0.099, 1.006, 0.034, 0.289, 0.059, 0.279);
          turn(x + 0.137, 0.793, 0.032, [
            [0, 0.051, pine],
            [0.111, 0.046, teal],
            [0.166, 0.083, brass],
            [0.183, 0.08],
          ]);
        } else for (const s of sides) orb(s < 0 ? straw : coral, x + 0.112 * s, 0.803, 0.039, 0.095);
      }
    });
    at(
      0.177,
      2.302,
      0.594,
      () => {
        line(
          cedar,
          [
            [0, -0.509, 0],
            [-0.067, -0.766, 0],
            [0.201, -0.961, 0],
            [0.212, -1.129, 0],
          ],
          0.013,
        );
        for (const [x, y] of [
          [-0.058, -0.72],
          [0.177, -0.967],
        ]) {
          for (const s of sides)
            art(
              red,
              [
                [x, y],
                [x + s * 0.097, y - 0.082],
                [x + s * 0.133, y + 0.046],
              ],
              0.019,
            );
        }
        for (const s of sides)
          for (const t of sides)
            art(
              s * t < 0 ? teal : coral,
              [
                [0, 0.083],
                [s * 0.392, 0.083],
                [0, t * 0.576],
              ],
              0.015,
            );
        rod(honey, [0, -0.583, 0.017], [0, 0.583, 0.017], 0.023);
        rod(honey, [-0.408, 0.083, 0.017], [0.408, 0.083, 0.017], 0.019);
        star(straw, 0, 0.078, 0.044, 0.154);
      },
      0,
      0,
      0.186,
    );
    finish("Settee · seaside picture and toys");
  }

  function craft() {
    at(3, 0.834, 4.5, () => {
      // Bound yellow cloth with coral corner pieces, draped down the front.
      slab(straw, 0, 0.008, 0, 2.698, 0.029, 1.429, 0.155);
      trim(coral, 0, 0.028, 0, 2.66, 1.388, 0.143, 0.039);
      trim(cream, 0, 0.03, 0, 2.524, 1.245, 0.133, 0.017);
      for (const s of sides)
        for (const t of sides)
          top(s * 1.155, 0.034, t * 0.527, () => {
            spot(coral, 0, 0, 0, 0.132);
            star(cream, 0, 0, 0.004, 0.089, 5);
          });
      fabric(coral, 64, 6, (u, v) => [
        (0.5 - u) * 2.473,
        0.02 - v * (0.176 + 0.029 * cos(u * PI * 20)),
        0.689 + 0.064 * sin(v * half) + 0.013 * sin(u * PI * 20),
      ]);
      // The fabric falls toward -Y. Its outer face is toward the room.
      for (let i = 0; i < 10; i++) spot(cream, (i - 4.5) * 0.247, -0.078, 0.767, 0.025);
      taskLamp(-0.67, 0.022, -0.469);
      // The moon sheet repeats the midnight binding sewn into the cloth.
      for (const s of sides)
        top(s * 0.992, 0.033, 0, () => {
          rect(iris, 0, 0, 0, 0.046, 1.183);
          rect(petal, s * 0.062, 0, 0, 0.029, 1.183);
          for (const t of sides)
            art(
              cream,
              [
                [0, t * 0.309],
                [0.053, t * 0.387],
                [0, t * 0.465],
                [-0.053, t * 0.387],
              ],
              0.004,
            );
        });
      // A child's picture in progress, with a second sheet peeking out.
      top(
        -0.072,
        0.035,
        0.058,
        () => {
          rect(lilac, 0, 0, 0, 0.894, 0.753, 0.028);
          rect(cream, 0, 0, 0.006, 0.854, 0.721, 0.017);
        },
        0.184,
      );
      top(
        -0.093,
        0.049,
        0.035,
        () => {
          rect(cream, 0, 0, 0, 0.853, 0.699, 0.019);
          rect(sky, 0, 0, 0.006, 0.746, 0.603);
          spot(gold, 0.186, 0.112, 0.011, 0.121);
          spot(sky, 0.226, 0.153, 0.017, 0.102);
          for (const [x, y] of [
            [-0.232, 0.168],
            [-0.131, 0.046],
            [-0.024, 0.211],
            [0.193, -0.081],
          ])
            star(cream, x, y, 0.015, 0.052, 5, 0.14);
          for (let i = 0; i < 6; i++) spot(jade, -0.289 + i * 0.116, -0.216, 0.024, 0.081, 0.051);
          rect(deep, -0.078, -0.118, 0.028, 0.023, 0.142);
          for (let i = 0; i < 5; i++)
            spot(coral, 0.059 * sin(i * 0.4 * PI) - 0.078, 0.056 * cos(i * 0.4 * PI) - 0.047, 0.033, 0.043);
          spot(straw, -0.078, -0.047, 0.038, 0.034);
        },
        -0.167,
      );
      for (let i = 0; i < 3; i++)
        at(
          0.575 + i * 0.108,
          0.057,
          0.176,
          () => {
            rod([teal, red, iris][i], [0, 0, -0.274], [0, 0, 0.213], 0.023);
            rod(honey, [0, 0, 0.213], [0, 0, 0.277], 0.021);
            orb(ink, 0, 0, 0.278, 0.014);
          },
          -0.292 + i * 0.081,
        );
      turn(0.868, 0.031, -0.298, [
        [0, 0.106, deep],
        [0.043, 0.117, teal],
        [0.216, 0.141, ice],
        [0.264, 0.143, pine],
      ]);
      for (let i = 0; i < 7; i++) {
        const x = 0.868 + 0.126 * sin(i * 2.4),
          z = -0.298 + 0.114 * cos(i * 2.4),
          h = 0.411 + jitter(0.087);
        rod([red, cream, lilac, gold][i % 4], [0.868, 0.106, -0.298], [x, h, z], 0.024);
        orb(straw, x, h, z, 0.026, 0.042, 0.026, 6);
      }
      for (let i = 0; i < 3; i++)
        at(
          -0.847,
          0.079 + i * 0.087,
          0.061,
          () => {
            slab([teal, iris, coral][i], 0, 0, 0, 0.407, 0.087, 0.564, 0.034);
            rect(cream, 0, 0, 0.286, 0.347, 0.045);
            if (i === 2)
              top(0, 0.048, 0, () => {
                rect(straw, 0, 0, 0, 0.322, 0.46, 0.026);
                rect(red, 0, 0, 0.004, 0.289, 0.429, 0.022);
                star(cream, 0, 0, 0.011, 0.117, 5);
              });
          },
          jitter(0.24),
        );
    });
    finish("Pencil tin and moon drawing");
  }
  nursery();
  craft();
}
