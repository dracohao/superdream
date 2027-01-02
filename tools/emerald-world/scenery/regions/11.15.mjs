// Rustboro Flat 2 • reading room and mineral collection
import { flat, paint } from "./11.13.mjs";

export const name = "Rustboro Flat 2 · 3F";
export const indoor = true;
export const actors = { 1: 8, 2: 4 };

const {
  ink,
  walnut,
  cedar,
  honey,
  maple,
  gold,
  butter,
  linen,
  white,
  brass,
  pine,
  deep,
  teal,
  jade,
  ice,
  wine,
  red,
  coral,
} = paint;
const blue = 0x3971a0,
  sky = 0x87dbea,
  indigo = 0x373664,
  moss = 0x84ac49;
const { PI, cos, sin, abs, max, sqrt } = Math;
const sides = [-1, 1],
  tau = 2 * PI;

export default function readingRoom(brush) {
  const {
    at,
    top,
    finish,
    slab,
    panel,
    turn,
    disc,
    button,
    oval,
    line,
    art,
    gem,
    patch,
    pot,
    leaves,
    choose,
    jitter,
    light,
  } = flat(brush, 3);

  // Distinct planes and facets make the tips catch the light as the
  // camera follows the player along the bookcase.
  function specimen(x, y, z, r) {
    at(
      x,
      y,
      z,
      () => {
        turn(
          walnut,
          0,
          0,
          0,
          [
            [0, 0.293],
            [0.052, 0.326],
            [0.139, 0.264],
          ],
          12,
          0.696,
        );
        turn(
          gold,
          0,
          0.048,
          0,
          [
            [0, 0.337],
            [0.033, 0.325],
          ],
          12,
          0.698,
        );
        for (const [dx, dz, size, angle, c] of [
          [0.023, -0.04, 1, -0.19, teal],
          [-0.138, 0.014, 0.72, 0.418, blue],
          [0.155, 0.061, 0.597, -0.606, 0x7953ba],
          [-0.041, 0.092, 0.506, 0.13, jade],
        ]) {
          at(
            dx,
            0.127,
            dz,
            () => {
              for (let i = 0; i < 6; i++) {
                at(
                  0,
                  0,
                  0,
                  () => {
                    const z = 0.109 * cos(PI / 6);
                    art(
                      i === 0 ? ice : c,
                      [
                        [-0.0545, 0.447],
                        [0.0545, 0.447],
                        [0.0545, 0],
                        [-0.0545, 0],
                      ],
                      z,
                      0.72 + 0.13 * (i % 4),
                    );
                    at(
                      0,
                      0.447,
                      z,
                      () => {
                        art(i % 2 === 0 ? sky : ice, [
                          [-0.0545, 0],
                          [0.0545, 0],
                          [0, Math.hypot(z, 0.148)],
                        ]);
                      },
                      0,
                      -Math.atan2(z, 0.148),
                    );
                  },
                  ((i + 0.5) * tau) / 6,
                );
              }
            },
            0.221,
            0,
            angle,
            size,
          );
        }
      },
      0,
      0,
      0,
      r,
    );
  }

  function books(x, y, z, width, h) {
    let u = -width / 2;
    const covers = [red, jade, honey, blue, linen, teal, coral, moss, 0x98638b];
    while (u < width / 2 - 0.104) {
      const w = Math.min(width / 2 - u, 0.13 + jitter(0.036)),
        a = x + u + w / 2;
      const size = h * (0.824 + jitter(0.133)),
        d = 0.437 + jitter(0.064),
        c = choose(covers);
      const face = z + d * 0.5;
      slab(c, a, y + size * 0.5, z, w - 0.006, size, d, 0.012);
      slab(butter, a, y + size - 0.007, z, w - 0.032, 0.02, d - 0.057, 0.007);
      for (const k of [0.14, 0.852])
        slab(c === linen ? cedar : maple, a, y + size * k, face, w - 0.017, 0.021, 0.016, 0.005);
      if (w > 0.124) gem(white, a, y + size * 0.61, face + 0.008, 0.024, 0.041);
      u += w;
    }
  }

  function library() {
    at(5.528, 0, 0.877, () => {
      slab(pine, 0, 1.193, -0.216, 1.832, 2.312, 0.176);
      panel(ink, 0, 1.393, -0.104, 1.684, 1.776, 0.062);
      for (const s of sides) {
        const x = s * 0.846;
        slab(deep, x, 1.213, 0, 0.146, 2.319, 0.916);
        panel(teal, x, 1.173, 0.445, 0.139, 2.171, 0.062);
        for (const y of [0.273, 2.073]) slab(jade, x, y, 0.089, 0.169, 0.105, 0.758);
        gem(gold, x, 1.863, 0.489, 0.051, 0.093);
        panel(deep, s * 0.393, 0.333, 0.349, 0.739, 0.385, 0.176, 0.047);
        panel(teal, s * 0.393, 0.339, 0.445, 0.657, 0.311, 0.059, 0.026);
        button(brass, s * 0.252, 0.349, 0.474, 0.076, 0.057);
        button(gold, s * 0.252, 0.349, 0.511, 0.046, 0.029);
      }
      for (const y of [0.093, 0.591, 1.378, 2.169]) {
        slab(deep, 0, y, 0.074, 1.822, 0.128, 0.821, 0.042);
        slab(jade, 0, y + 0.048, 0.087, 1.838, 0.039, 0.836);
        slab(pine, 0, y - 0.029, 0.494, 1.752, 0.023, 0.025);
      }
      books(-0.211, 0.659, 0.169, 1.056, 0.662);
      for (let i = 0; i < 3; i++) {
        at(
          0.525,
          0.731 + i * 0.147,
          0.159,
          () => {
            slab([wine, honey, blue][i], 0, 0, 0, 0.413, 0.14, 0.429, 0.018);
            panel(butter, 0, 0, 0.214, 0.38, 0.089, 0.009, 0.009);
          },
          jitter(0.168),
        );
      }
      books(0.294, 1.446, 0.159, 0.935, 0.665);
      specimen(-0.471, 1.446, 0.159, 0.883);
      slab(blue, 0, 2.266, 0.04, 1.889, 0.141, 0.935, 0.04);
      slab(sky, 0, 2.36, 0.04, 1.978, 0.069, 0.978, 0.071);
      slab(ice, 0, 2.408, 0.04, 1.816, 0.052, 0.863, 0.052);
      pot(-0.446, 2.434, 0.056, 0.706, blue);
      for (let j = 0; j < 4; j++) leaves(-0.693 + j * 0.036, 2.456 - j * 0.145, 0.436, 0.205 - j * 0.018, 6);
      // A brass lunar globe with its meridian angled on the spindle.
      at(0.337, 2.437, 0.133, () => {
        disc(brass, 0, 0.035, 0, 0.159, 0.069, 0.217);
        disc(gold, 0, 0.121, 0, 0.047, 0.137, 0.063);
        at(
          0,
          0.451,
          0,
          () => {
            oval(blue, 0, 0, 0, 0.266, 0.266, 0.266, 16);
            const orbit = Array.from({ length: 21 }, (_, i) => [
              0.322 * cos((PI * i) / 20),
              0.322 * sin((PI * i) / 20),
              0,
            ]);
            line(gold, orbit, 0.022, 20);
            line(
              brass,
              [
                [-0.343, 0, 0],
                [0.343, 0, 0],
              ],
              0.019,
              1,
            );
            for (const [a, b, r] of [
              [-0.126, 0.062, 0.076],
              [0.011, 0.119, 0.045],
              [0.114, -0.063, 0.061],
              [-0.038, -0.163, 0.049],
            ]) {
              oval(sky, a, b, sqrt(0.266 ** 2 - a * a - b * b) - 0.018, r, r * 0.801, 0.041);
            }
          },
          0.296,
          0,
          -1.172,
        );
      });
    });
    // The shorter green sidecase on 349 is a separate piece of furniture.
    at(7, 0, 0.973, () => {
      slab(pine, 0, 0.802, -0.212, 0.942, 1.57, 0.179);
      for (const s of sides) slab(moss, s * 0.411, 0.797, 0, 0.108, 1.543, 0.801);
      for (const y of [0.088, 0.689, 1.546]) slab(0x77963f, 0, y, 0, 0.961, 0.134, 0.842);
      slab(0xb9cf56, 0, 1.648, 0, 0.977, 0.096, 0.897, 0.068);
      panel(moss, 0, 0.396, 0.348, 0.758, 0.464, 0.191, 0.051);
      panel(0xbfd663, 0, 0.396, 0.447, 0.661, 0.374, 0.044, 0.037);
      panel(brass, 0, 0.426, 0.477, 0.312, 0.087, 0.07);
      books(0, 0.756, 0.099, 0.702, 0.681);
      specimen(-0.028, 1.696, 0.076, 1.007);
    });
  }

  function settee() {
    // Keep the cushions and the rolled arms behind z=1.5. The woman
    // stands directly in front of the middle cushion at (12,2).
    at(11.984, 0, 0.911, () => {
      for (const s of sides) {
        for (const t of sides)
          turn(
            cedar,
            s * 1.184,
            0,
            t * 0.323,
            [
              [0, 0.058],
              [0.076, 0.093],
              [0.16, 0.073],
              [0.229, 0.114],
            ],
            8,
          );
      }
      slab(cedar, 0, 0.251, 0, 2.82, 0.166, 0.916, 0.108);
      slab(honey, 0, 0.327, 0, 2.847, 0.087, 0.928, 0.091);
      slab(0xdba66a, 0, 0.444, 0, 2.847, 0.19, 0.928, 0.121);
      panel(butter, 0, 0.898, -0.236, 2.731, 1.009, 0.461, 0.213);
      line(
        white,
        [
          [-1.31, 1.197, -0.161],
          [-1.191, 1.359, -0.174],
          [0, 1.407, -0.2],
          [1.191, 1.359, -0.174],
          [1.31, 1.197, -0.161],
        ],
        0.039,
        22,
        7,
      );
      for (const s of sides) {
        const x = s * 0.577;
        panel(linen, x, 0.974, -0.084, 1.142, 0.768, 0.319, 0.168);
        for (const i of sides) button(0xdca96f, x + 0.232 * i, 1.069, 0.072, 0.045, 0.027);
        slab(white, x, 0.57, 0.203, 1.146, 0.327, 0.633, 0.161);
        line(
          butter,
          [
            [x - 0.497, 0.594, 0.501],
            [x, 0.594, 0.525],
            [x + 0.497, 0.594, 0.501],
          ],
          0.017,
          7,
          5,
        );
        slab(butter, 1.262 * s, 0.624, 0, 0.281, 0.55, 0.931, 0.111);
        at(
          1.256 * s,
          0.882,
          0,
          () => {
            turn(
              linen,
              0,
              0,
              0,
              [
                [-0.443, 0.106],
                [-0.38, 0.174],
                [0.367, 0.18],
                [0.466, 0.134],
              ],
              14,
            );
            disc(white, 0, 0.46, 0, 0.139, 0.047, 0.163, 14);
            disc(honey, 0, 0.496, 0, 0.061, 0.023, 0.062);
          },
          0,
          PI / 2,
        );
        at(
          s * 0.861,
          0.967,
          0.156,
          () => {
            panel(s > 0 ? blue : coral, 0, 0, 0, 0.446, 0.444, 0.239, 0.138);
            gem(butter, 0, 0, 0.127, 0.139, 0.148);
            gem(s > 0 ? jade : wine, 0, 0, 0.131, 0.077, 0.086);
          },
          -0.29 * s,
          -0.328,
          -s * 0.264,
        );
      }
      // A fringed blue throw spills off the left-hand cushion.
      const cloth = (u, v) => {
        const t = max(0, (v - 0.491) / 0.509);
        return [
          -0.714 + 0.511 * u,
          0.761 - 0.398 * t * t + 0.017 * sin(u * PI * 4 + v),
          0.063 + 0.471 * sin(v * PI * 0.626) + t * 0.055,
        ];
      };
      patch(
        blue,
        14,
        16,
        (u, v) => cloth(u, 1 - v),
        (u, v) => 0.937 + 0.096 * sin(u * PI * 4 + 1 - v),
      );
      for (const r of [0.072, 0.139, 0.79, 0.878])
        patch(sky, 14, 1, (u, v) => {
          const [a, b, c] = cloth(u, r - 0.032 * v);
          return [a, b + 0.005, c + 0.007];
        });
      for (let j = 0; j < 10; j++) {
        const [x, y, z] = cloth((j + 0.5) / 10, 1);
        line(
          ice,
          [
            [x, y, z],
            [x - 0.014, y - 0.072, z + 0.014],
          ],
          0.014,
          1,
          4,
        );
      }
      // A field guide left open on the free seat. The two page blocks
      // curl out of the gutter, with a ribbon falling over the front edge.
      at(
        0.335,
        0.733,
        0.319,
        () => {
          slab(wine, 0, 0.014, 0, 0.593, 0.035, 0.368, 0.022);
          const curl = (t) => 0.052 + 0.043 * sin(PI * t) + 0.013 * t;
          for (const s of sides) {
            const page = (u, v) => {
              const t = s < 0 ? 1 - u : u;
              return [s * (0.003 + 0.274 * t), curl(t), 0.168 - 0.336 * v];
            };
            patch(linen, 10, 1, page, (u, v) => 0.84 + 0.19 * sin(PI * u) + 0.09 * v);
            patch(maple, 10, 1, (u, v) => {
              const [a, b, c] = page(u, 0);
              return [a, 0.03 + v * (b - 0.03), c];
            });
            patch(butter, 1, 1, (u, v) => [s * 0.277, 0.03 + 0.035 * v, -s * 0.168 * (2 * u - 1)]);
          }
          for (const [z, w] of [
            [-0.11, 0.172],
            [-0.066, 0.211],
            [-0.022, 0.197],
            [0.022, 0.145],
            [0.107, 0.199],
          ])
            patch(cedar, 8, 1, (u, v) => {
              const t = 0.128 + (w * u) / 0.274;
              return [0.003 + 0.274 * t, curl(t) + 0.006, z - 0.015 * v];
            });
          for (const s of sides)
            for (const t of sides)
              patch(t < 0 ? jade : s < 0 ? deep : blue, 4, 1, (u, v) => {
                const d = s < 0 ? 1 - u : u,
                  x = -0.144 + s * 0.092 * d;
                return [
                  x,
                  curl((-x - 0.003) / 0.274) + 0.006,
                  t * 0.138 * (1 - 0.97 * d) * (t < 0 ? v : 1 - v),
                ];
              });
          line(
            red,
            [
              [0, 0.054, 0.06],
              [0, 0.056, 0.167],
              [0, 0.031, 0.206],
              [0, -0.074, 0.228],
            ],
            0.013,
            7,
            4,
          );
        },
        -0.087,
      );
      // A triptych of framed mineral sections over the settee.
      for (const j of [-1, 0, 1]) {
        const x = j * 0.818,
          h = 2.179 + 0.132 * (1 - abs(j));
        panel(walnut, x, h, -0.342, 0.706, 0.889, 0.082, 0.069);
        panel(gold, x, h, -0.291, 0.649, 0.821, 0.035, 0.053);
        panel(linen, x, h, -0.264, 0.579, 0.751, 0.026, 0.041);
        panel(indigo, x, h, -0.245, 0.467, 0.641, 0.023, 0.034);
        at(
          x,
          h,
          -0.218,
          () => {
            const shape = [
              [0, 0.242],
              [0.139, 0.124],
              [0.129, -0.153],
              [0, -0.227],
              [-0.138, -0.112],
              [-0.114, 0.129],
            ];
            const c = [teal, 0x9160ae, coral][j + 1];
            art(c, shape);
            art(ice, [shape[0], shape[1], [0, 0.064], shape[5]], 0.006);
            art(j === 1 ? gold : sky, [shape[1], shape[2], shape[3], [0, 0.064]], 0.008);
            art(white, [shape[5], [0, 0.064], [-0.072, 0.065]], 0.011);
            gem(butter, 0.157, 0.196, 0.009, 0.021, 0.047);
          },
          0,
          0,
          j * 0.217,
        );
      }
    });
  }

  function carpet() {
    // Tile 37b starts a five-by-two walkable rug. Its pile follows the same
    // window light as the stone below. Keep every thread below ankle height.
    const x = 9,
      z = 3.5;
    const pile = (k) => (a, b, c) => light(a, b, c) * k;
    const layers = [
      [wine, 2.406, 0.927, 0.323],
      [0xf07744, 2.361, 0.887, 0.29],
      [butter, 2.304, 0.837, 0.242],
      [0xe75f34, 2.232, 0.761, 0.193],
      [maple, 2.147, 0.678, 0.136],
      [0xff9856, 2.101, 0.629, 0.129],
    ];
    for (const [i, [c, w, h, r]] of layers.entries()) {
      const y = 0.001 + i * 0.004;
      patch(
        c,
        38,
        18,
        (u, v) => {
          const a = h * (1 - 2 * v),
            b = max(abs(a) - (h - r), 0);
          return [x + (2 * u - 1) * (w - r + sqrt(max(0, r * r - b * b))), y, z + a];
        },
        (u, v) => pile(0.964 + 0.045 * cos(58 * v) + 0.023 * sin(24 * u)),
      );
    }
    top(x, 0.027, z, () => {
      for (const s of sides)
        for (let i = -9; i <= 9; i++) {
          gem(i % 2 ? linen : wine, i * 0.218, s * 0.717, 0, 0.064, 0.029, pile(0.967));
        }
      for (let j = -2; j <= 2; j++) {
        const a = j * 0.811,
          w = j === 0 ? 0.684 : 0.396;
        at(a, 0, 0, () => {
          for (const s of sides)
            for (const t of sides) {
              const u = s * w;
              art(
                0xf57740,
                [
                  [0, 0.533 * t],
                  [u * 0.239, 0.268 * t],
                  [u, 0],
                  [u * 0.421, 0.307 * t],
                ],
                0,
                pile(0.958),
              );
            }
          gem(butter, 0, 0, 0.004, w * 0.393, 0.324, pile(1));
          gem(0xeb633b, 0, 0, 0.007, w * 0.289, 0.212, pile(0.993));
          gem(j === 0 ? teal : maple, 0, 0, 0.011, w * 0.119, 0.11, pile(1));
        });
      }
    });
    for (const s of sides)
      for (let j = 0; j < 19; j++) {
        const dz = (j - 9) * 0.072;
        const dx = 2.367 - abs(dz) ** 6 * 0.683;
        top(x + s * dx, 0.002, z + dz, () => {
          art(
            j % 2 ? butter : coral,
            [
              [0, -0.023],
              [s * 0.096, -0.019],
              [s * 0.116, 0.021],
              [0, 0.024],
            ],
            0,
            pile(0.947),
          );
        });
      }
  }

  library();
  finish("Two bookcases • globe and rock samples");
  settee();
  finish("Rolled arms • cornflower throw • mineral prints");
  for (const x of [8, 10]) pot(x, 1.133, 1.092, 0.465, blue);
  for (const x of [0.023, 2.921]) pot(x, 0.884, 0.972, 0.884, blue);
  finish("Landing and sill pots");
  carpet();
  finish("Apricot wool • faceted weave");
}
