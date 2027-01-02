// Petalburg City · House 2 (HouseWithBed). A Poké Fan and the schoolkid
// who tried to take on the town's new Gym Leader.
import { cottage, colors } from "./8.2.mjs";

export const name = "Petalburg City House 2";
export const indoor = true;
export const actors = { 1: 4, 2: 3 };

const { sin, cos, PI, abs, max, min, exp } = Math;
const both = [-1, 1],
  tau = 2 * PI;
const {
  ink,
  plum,
  walnut,
  cherry,
  oak,
  honey,
  wheat,
  cream,
  white,
  brass,
  gold,
  wine,
  red,
  coral,
  fir,
  jade,
  mint,
  grass,
  blue,
} = colors;
const indigo = 0x364479,
  iris = 0x6c81dd,
  sky = 0x99c8fb,
  moss = 0x79a83e;

export default function schoolhouse(brush) {
  const { random } = brush;
  const {
    at,
    top,
    finish,
    shade,
    wood,
    panel,
    surface,
    turn,
    disk,
    orb,
    curve,
    paint,
    rect,
    circle,
    stroke,
    tint,
    pick,
    plant,
    table,
    drawers,
  } = cottage(brush, {
    linen: 0xffc965,
    trim: 0x339a91,
    fire: 4.5,
    wall: 0xffe6bc,
    stove: 0xb34837,
    pine: [0xf6bc63, 0xe6ab5a, 0xf6c06e, 0xf2b863, 0xeeb462],
  });

  function ball(r) {
    orb(jade, 0, 0, 0, r, r, r);
  }
  // Norman's insignia repeats the divided disc on the Petalburg Gym door.
  function crest(r) {
    circle(gold, 0, 0, 0, r);
    circle(wine, 0, 0, 0.004, r * 0.896);
    circle(cream, 0, 0, 0.008, r * 0.697);
    rect(wine, 0, 0, 0.012, 1.464 * r, 0.153 * r);
    circle(wine, 0, 0, 0.016, r * 0.328);
    circle(cream, 0, 0, 0.02, r * 0.177);
  }
  function pennant() {
    at(
      4.5,
      2.938,
      0.665,
      () => {
        curve(
          walnut,
          0.034,
          [
            [-0.631, 0, 0],
            [0.631, 0, 0],
          ],
          3,
        );
        for (const s of both) orb(brass, 0.63 * s, 0, 0, 0.067);
        surface(24, 12, (u, v) => {
          const f = cos(tau * 3 * u + 0.18 * sin(v * PI));
          return [
            u - 0.5,
            -1.147 * (1 - v) + 0.296 * abs(2 * u - 1) * (1 - v),
            0.029 * f - 0.032 * v,
            u < 0.067 || u > 0.933 || v < 0.11 ? gold : 0xc32e35,
            1 + 0.134 * f,
          ];
        });
        at(0, -0.492, 0.041, () => crest(0.367));
      },
      0,
      -0.106,
    );
    // A scaled-down timber Gym with its broad turquoise tiled roof.
    at(4.5, 1.699, 1.017, () => {
      wood(walnut, 0, 0.036, 0, 0.852, 0.072, 0.432);
      wood(cream, 0, 0.184, 0, 0.689, 0.269, 0.33);
      for (const s of both) {
        panel(wine, s * 0.064, 0.165, 0.17, 0.12, 0.204, 0.028);
        panel(blue, s * 0.225, 0.214, 0.17, 0.101, 0.088, 0.029);
        at(
          0,
          0.373,
          0.107 * s,
          () => {
            wood(jade, 0, 0, 0, 0.885, 0.085, 0.286);
            for (let i = -4; i <= 4; i++)
              curve(
                0x3d9385,
                0.021,
                [
                  [i * 0.09, 0.044, -0.124],
                  [i * 0.09, 0.044, 0.124],
                ],
                2,
              );
          },
          0,
          s * 0.406,
        );
      }
      wood(fir, 0, 0.432, 0, 0.918, 0.075, 0.113);
      circle(gold, 0, 0.294, 0.266, 0.063);
      circle(wine, 0, 0.294, 0.272, 0.039);
    });
    finish("The new Gym · pennant and miniature");
  }

  function bed() {
    at(0.5, 0, 3.5, () => {
      for (const s of both)
        for (const t of both) {
          const x = s * 0.764,
            z = 0.802 * t,
            h = t < 0 ? 0.959 : 0.492;
          turn(
            x,
            0.004,
            z,
            [
              [0, 0.079],
              [0.056, 0.09, walnut],
              [0.109, 0.063, honey],
              [h - 0.104, 0.067, oak],
              [h - 0.056, 0.088, wheat],
              [h, 0.064, walnut],
            ],
            9,
          );
          orb(honey, x, h + 0.041, z, 0.094);
        }
      wood(walnut, 0, 0.202, 0, 1.642, 0.219, 1.673, 0.087);
      wood(honey, 0, 0.309, 0, 1.669, 0.067, 1.728, 0.124);
      panel(oak, 0, 0.582, -0.817, 1.521, 0.694, 0.125, 0.129);
      panel(0x477181, 0, 0.638, -0.738, 1.337, 0.462, 0.091, 0.162);
      curve(
        wheat,
        0.047,
        [
          [-0.761, 0.938, -0.797],
          [0, 1.025, -0.808],
          [0.761, 0.938, -0.797],
        ],
        10,
      );
      wood(cream, 0, 0.413, 0, 1.544, 0.244, 1.598, 0.161);
      wood(white, 0, 0.528, 0, 1.549, 0.061, 1.601, 0.171);
      // The pillow loft and its welt follow a pinched superellipse.
      at(
        0,
        0.532,
        -0.486,
        () => {
          const pinch = (x) => Math.sign(x) * abs(x) ** 0.61;
          function pillow(u, v) {
            const t = (v - 0.5) * PI * 0.982,
              r = cos(t) ** 0.69;
            const x = pinch(sin(u * tau)),
              z = pinch(cos(u * tau));
            return [
              0.502 * x * r,
              0.098 + 0.133 * pinch(sin(t)) + 0.014 * r * sin(u * tau * 6),
              0.243 * z * r,
              v < 0.5 ? 0xe1d7cc : white,
            ];
          }
          surface(28, 10, pillow, null, true);
          curve(
            0xb3c9e4,
            0.012,
            Array.from({ length: 29 }, (_, i) => pillow(i / 28, 0.5).slice(0, 3)),
            40,
          );
        },
        0.048,
        -0.19,
      );
      // Rounded side rolls, tucked foot and stitched channels all share
      // one continuous cover. Its overhang ends inside the four bed cells.
      function quilt(u, v) {
        const t = 2 * u - 1,
          side = max(0, (abs(t) - 0.75) * 4),
          front = max(0, 1 - v * 5);
        const fold =
          0.017 * cos(t * PI * 4 + 0.45 * cos(v * 5)) +
          0.006 * cos(v * tau * 4) +
          0.039 * exp(-((v - 0.91) ** 2) * 540) -
          0.014 * exp(-((v - 0.81) ** 2) * 620);
        const x = 0.84 * t + 0.042 * sin(PI * side) * Math.sign(t);
        const z = 0.867 - 1.187 * v + 0.049 * sin(PI * front);
        const y = 0.639 - 0.296 * max(side, front) ** 2 - 0.038 * min(side, front) + fold + 0.043 * v ** 7;
        const c =
          v > 0.946 || (v > 0.833 && v < 0.875)
            ? white
            : v > 0.813
              ? sky
              : v < 0.104
                ? indigo
                : v < 0.165
                  ? sky
                  : v < 0.44
                    ? iris
                    : 0x4755a4;
        return [x, y, z, c, (0.98 + fold * 3.78) * (1 - 0.18 * side - 0.14 * front)];
      }
      surface(32, 26, quilt);
      // Cut the moon and cloud banks from the same rolling surface.
      function applique(u, v, c, rise) {
        const [x, y, z, , k] = quilt(u, v);
        return [x + rise * Math.sign(u - 0.5) * max(0, abs(2 * u - 1) - 0.75) * 4, y + rise, z, c, k];
      }
      for (const layer of [0, 1])
        surface(32, 4, (u, v) => {
          const a = u;
          const crest = 0.37 - 0.074 * layer + 0.041 * cos(13 * u + 3 * layer) + 0.023 * sin(21 * u);
          return applique(a, 0.18 + (crest - 0.18) * v, layer ? sky : 0x779ae7, 0.009 + 0.009 * layer);
        });
      surface(3, 14, (u, v) => {
        const t = (v - 0.5) * PI * 0.95;
        const x = -0.107 * cos(t) + u * (0.126 * cos(t) - 0.062 * cos(t) ** 2);
        return applique(0.405 + x + 0.036 * sin(t), 0.567 + 0.144 * sin(t), u < 0.4 ? gold : cream, 0.014);
      });
      for (const [x, v, r] of [
        [0.233, 0.65, 0.035],
        [0.532, 0.534, 0.052],
        [0.683, 0.666, 0.04],
        [0.764, 0.48, 0.026],
      ]) {
        surface(6, 2, (a, b) => {
          const span = r * (0.08 + 1.32 * (1 - abs(2 * a - 1)) ** 2);
          return applique(x + r * (2 * a - 1), v + (2 * b - 1) * span, cream, 0.013);
        });
      }
      at(0.56, 0.719, -0.525, () => ball(0.182), -0.48, -0.508);
      panel(jade, 0, 0.234, 0.831, 1.562, 0.258, 0.103, 0.089);
      wood(honey, 0, 0.359, 0.832, 1.571, 0.069, 0.12);
    });
    finish("Cloud pillow · star quilt and bedside ball");
  }

  const bindings = [red, brass, 0xe49046, blue, moss, indigo, 0xa65767, jade];
  function books(left, y, z, n, stride) {
    for (let i = 0; i < n; i++) {
      const h = 0.272 + 0.146 * random(),
        w = stride - 0.012,
        c = pick(bindings);
      at(
        left + stride * (i + 0.5),
        y,
        z,
        () => {
          wood(c, 0, h / 2, 0, w, h, 0.354, 0.012);
          rect(cream, 0, h - 0.061, 0.181, w * 0.88, 0.024);
          if (i % 3) rect(wheat, 0, 0.057, 0.181, w * 0.8, 0.013);
          if (i % 2) rect(tint(c, 0.53), 0, h * 0.46, 0.181, w * 0.64, h * 0.289, 0.012);
          top(0, h + 0.002, 0, () => rect(cream, 0, 0, 0, w * 0.61, 0.309));
        },
        0,
        0,
        i === n - 1 ? -0.225 : 0,
      );
    }
  }

  function nursery() {
    // Only (1,1) is a picture bookshelf. Keep (0,1) a chest, with the
    // two bins low enough to read from the narrow row beside the bed.
    drawers(0, 0, 0.808, 0.932, 1.026, 2, oak);
    wood(0x425d38, 1, 0.595, 0.747, 0.771, 1.16, 0.69);
    for (const s of both) wood(moss, 1 + s * 0.397, 0.587, 0.811, 0.086, 1.15, 0.816);
    for (const y of [0.117, 0.611, 1.151]) wood(moss, 1, y, 0.825, 0.894, 0.105, 0.883);
    books(0.681, 0.181, 0.991, 5, 0.114);
    // Face-out storybooks, one with an illustrated mountain cover.
    at(
      0.81,
      0.876,
      1.077,
      () => {
        panel(coral, 0, 0, 0, 0.274, 0.401, 0.101, 0.029);
        rect(cream, 0, 0.021, 0.055, 0.212, 0.276);
        circle(gold, 0.027, 0.082, 0.06, 0.053);
        paint(
          grass,
          [
            [-0.098, -0.084],
            [0.035, 0.058],
            [0.098, -0.084],
          ],
          0.064,
        );
        rect(white, 0, 0.172, 0.058, 0.117, 0.018);
      },
      0,
      -0.201,
    );
    at(
      1.143,
      0.885,
      1.029,
      () => {
        panel(blue, 0, 0, 0, 0.279, 0.429, 0.143, 0.028);
        circle(white, 0, 0.012, 0.078, 0.088);
        rect(red, 0, 0.013, 0.082, 0.207, 0.04);
        circle(ink, 0, 0.013, 0.086, 0.042);
        circle(cream, 0, 0.013, 0.09, 0.024);
      },
      0,
      -0.181,
      -0.128,
    );
    for (const y of [0.231, 0.719]) wood(0xa2c547, 1, y, 1.242, 0.859, 0.113, 0.062);
    // A child's picture of the move, pinned above the little moving van.
    at(
      0.832,
      2.267,
      0.402,
      () => {
        panel(oak, 0, 0, 0, 1.541, 1.061, 0.12, 0.085);
        rect(0xaf5932, 0, 0, 0.068, 1.425, 0.941, 0.041);
        at(
          -0.152,
          0.024,
          0.077,
          () => {
            rect(cream, 0, 0, 0, 0.926, 0.717);
            rect(0x87cfe1, 0, 0.046, 0.008, 0.833, 0.497);
            circle(gold, 0.243, 0.159, 0.014, 0.087);
            paint(
              grass,
              [
                [-0.417, -0.244],
                [-0.417, 0.049],
                [-0.167, 0.142],
                [0.123, 0.004],
                [0.281, 0.063],
                [0.417, 0.039],
                [0.417, -0.244],
              ],
              0.021,
            );
            rect(white, -0.101, -0.057, 0.027, 0.363, 0.255);
            paint(
              coral,
              [
                [-0.368, 0.013],
                [-0.088, 0.209],
                [0.166, 0.013],
              ],
              0.033,
            );
            rect(jade, -0.137, -0.115, 0.039, 0.091, 0.139);
            rect(blue, -0.014, -0.059, 0.039, 0.082, 0.078);
            stroke(wheat, 0.044, 0.062, [
              [-0.137, -0.177],
              [0.083, -0.217],
              [0.314, -0.227],
            ]);
            orb(wine, 0, 0.315, 0.022, 0.043, 0.043, 0.026);
          },
          0,
          0,
          0.064,
        );
        at(
          0.454,
          -0.108,
          0.137,
          () => {
            rect(white, 0, 0, 0, 0.348, 0.441);
            rect(0x85cac8, 0, 0.023, 0.01, 0.301, 0.308);
            at(0, 0.021, 0.018, () => crest(0.116));
            orb(gold, 0, 0.194, 0.029, 0.039);
          },
          0,
          0,
          -0.106,
        );
      },
      0,
      -0.137,
    );
    at(
      0.049,
      1.09,
      0.835,
      () => {
        wood(ink, 0, 0.103, 0, 0.746, 0.092, 0.33);
        wood(white, -0.114, 0.303, 0, 0.495, 0.341, 0.367);
        wood(blue, 0.229, 0.246, 0, 0.249, 0.244, 0.358);
        wood(fir, 0.229, 0.321, 0, 0.227, 0.105, 0.366);
        wood(mint, 0.218, 0.391, 0, 0.266, 0.054, 0.396);
        rect(jade, -0.103, 0.24, 0.189, 0.456, 0.058);
        for (const side of both)
          at(0, 0, side * 0.18, () => {
            for (const s of both) {
              orb(ink, s * 0.21, 0.078, 0, 0.093, 0.093, 0.053);
              orb(cream, s * 0.21, 0.078, 0.041 * side, 0.046, 0.046, 0.021);
            }
          });
      },
      -0.312,
    );
    // An old enamel alarm clock on the higher shelf.
    at(
      1.024,
      1.481,
      0.83,
      () => {
        for (const s of both) {
          orb(walnut, s * 0.136, -0.228, 0, 0.039, 0.081, 0.041);
          orb(coral, 0.171 * s, 0.222, 0, 0.117, 0.072, 0.091);
        }
        orb(red, 0, 0, 0, 0.275, 0.259, 0.131, 12);
        circle(wheat, 0, 0, 0.105, 0.228);
        circle(white, 0, 0, 0.134, 0.198);
        for (let i = 0; i < 12; i++)
          circle(walnut, 0.164 * cos((i * PI) / 6), 0.164 * sin((i * PI) / 6), 0.138, 0.012);
        stroke(ink, 0.141, 0.024, [
          [-0.091, 0.056],
          [0, 0],
          [0.058, 0.118],
        ]);
        circle(brass, 0, 0, 0.145, 0.021);
      },
      0.244,
      -0.381,
    );
    finish("Picture books · clock and moving van");
  }

  function casework() {
    // Both (8,1) and (9,1) respond as full bookshelves.
    wood(fir, 8.5, 1.009, 0.558, 1.831, 1.872, 0.336);
    for (const s of both) wood(jade, 8.5 + 0.844 * s, 1.02, 0.797, 0.143, 1.981, 0.821);
    for (let j = 0; j < 4; j++) {
      const y = 0.132 + j * 0.47;
      wood(jade, 8.5, y, 0.811, 1.637, 0.081, 0.804);
      wood(mint, 8.5, y + 0.033, 1.218, 1.609, 0.031, 0.049);
      if (j === 1) {
        books(7.777, y + 0.043, 0.957, 7, 0.116);
        for (let i = 0; i < 3; i++) {
          const v = y + 0.092 + i * 0.102;
          at(
            8.917,
            v,
            0.948,
            () => {
              wood(pick(bindings), 0, 0, 0, 0.52, 0.104, 0.353, 0.023);
              rect(cream, 0, 0, 0.18, 0.475, 0.055);
            },
            0.138 * i - 0.147,
          );
        }
      } else books(7.779, y + 0.043, 0.928, 11, 0.123);
    }
    wood(fir, 8.5, 0.056, 0.82, 1.907, 0.113, 0.871);
    wood(mint, 8.5, 2.024, 0.814, 1.902, 0.137, 0.918);
    wood(0xc4f4e3, 8.5, 2.107, 0.828, 1.938, 0.066, 0.962);
    plant(8.872, 2.142, 0.811, coral);
    // Two cloth-bound atlases with their page blocks and ribbon markers.
    for (const s of both)
      at(
        8.096,
        2.221 + 0.073 * (s + 1),
        0.836,
        () => {
          wood(s > 0 ? wine : blue, 0, 0, 0, 0.607, 0.141, 0.445);
          rect(cream, 0, 0, 0.227, 0.544, 0.084);
          rect(gold, -0.112, -0.044, 0.234, 0.041, 0.118);
        },
        s * 0.11,
      );
    finish("Sea-glass bookcase · atlases and a pot of flowers");
  }

  function homework() {
    const [x, y, z] = table(8.5, 4.5, true);
    at(x, y, z, () => {
      // The open notebook has a gutter, turned-up corners, pencil lines
      // and a study of the same crest as the banner over the mantel.
      at(
        -0.101,
        0,
        0.119,
        () => {
          wood(indigo, 0, 0.031, 0, 0.935, 0.062, 0.657, 0.041);
          for (const s of both) {
            wood(cream, 0.222 * s, 0.073, 0, 0.427, 0.046, 0.57);
            surface(10, 6, (u, v) => {
              const a = s < 0 ? 1 - u : u;
              return [
                s * (0.011 + 0.427 * a),
                0.095 + 0.033 * sin(a * PI) + 0.026 * v ** 4 * a ** 5,
                (0.5 - v) * 0.576,
                white,
              ];
            });
          }
          top(0.216, 0.132, 0, () => crest(0.153));
          for (let i = 0; i < 6; i++)
            rectOnPage(i === 0 ? red : blue, -0.222, 0.187 - i * 0.068, 0.221 + 0.091 * random(), 0.019);
          rectOnPage(ink, 0.227, -0.212, 0.216, 0.016);
          function rectOnPage(c, a, b, w, h) {
            top(a, 0.136, -b, () => rect(c, 0, 0, 0, w, h));
          }
          wood(red, -0.041, 0.123, 0.241, 0.046, 0.018, 0.266);
        },
        -0.26,
      );
      at(
        0.487,
        0.032,
        0.094,
        () => {
          curve(
            gold,
            0.033,
            [
              [0, 0, -0.291],
              [0, 0, 0.243],
            ],
            2,
          );
          curve(
            coral,
            0.034,
            [
              [0, 0, 0.242],
              [0, 0, 0.297],
            ],
            2,
          );
          orb(ink, 0, 0, -0.324, 0.019, 0.021, 0.053);
        },
        -0.226,
      );
      at(-0.427, 0, -0.468, () => {
        disk(walnut, 0, 0.023, 0, 0.154, 0.046);
        at(0, 0.152, 0, () => ball(0.135), 0.387, -0.599);
      });
      at(0.228, 0, -0.42, () => {
        turn(0, 0, 0, [
          [0, 0.118],
          [0.174, 0.135, jade],
          [0.204, 0.135, cream],
          [0.228, 0.112, jade],
          [0.191, 0.101, fir],
        ]);
        for (let i = -2; i <= 2; i++) {
          const a = i * 0.049,
            h = 0.4 + 0.085 * sin(i * 4);
          curve(
            bindings[i + 2],
            0.021,
            [
              [a * 0.33, 0.197, 0],
              [a + 0.028 * i, h, 0.069 * cos(i * 4)],
            ],
            2,
          );
          orb(wheat, a + 0.028 * i, h, 0.069 * cos(i * 4), 0.02, 0.047, 0.02, 6);
        }
      });
    });
    finish("Gym practice · notebook, pencils and ball");
  }
  pennant();
  nursery();
  casework();
  bed();
  homework();
  shade();
}
