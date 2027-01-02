// Rustboro Flat 2 • the inventor's family
import { flat, paint } from "./11.13.mjs";

export const name = "Rustboro Flat 2 · 2F";
export const indoor = true;
export const actors = { 1: 2, 2: 3 };

const {
  ink,
  plum,
  walnut,
  cedar,
  oak,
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
  slate,
  steel,
  wine,
  red,
  coral,
} = paint;
const { PI, cos, sin } = Math,
  tau = 2 * PI;

export default function workshop(brush) {
  const {
    at,
    finish,
    slab,
    panel,
    turn,
    disc,
    button,
    oval,
    line,
    art,
    leaf,
    leaves,
    pot,
    choose,
    jitter,
    table,
    cup,
  } = flat(brush, 2);

  // The glass-fronted hutch lives entirely on the solid north strip. The
  // blue reflections are slivers on the pane in front of the exhibits.
  function cabinet() {
    at(6.511, 0, 0.91, () => {
      slab(plum, 0, 0.122, 0, 1.771, 0.237, 0.817, 0.062);
      slab(cedar, 0, 0.493, 0, 1.872, 0.611, 0.879, 0.066);
      slab(oak, 0, 0.814, 0, 1.941, 0.109, 0.935, 0.083);
      slab(maple, 0, 0.87, 0, 1.912, 0.052, 0.866);
      panel(0x3b496e, 0, 1.601, -0.209, 1.842, 1.531, 0.143);
      panel(0x768bb7, 0, 1.602, -0.129, 1.615, 1.426, 0.041);
      slab(walnut, 0, 1.548, 0.113, 1.718, 0.082, 0.632);
      slab(honey, 0, 1.568, 0.424, 1.759, 0.054, 0.057);
      for (const s of [-1, 1]) {
        const a = s * 0.458;
        panel(honey, a, 0.487, 0.441, 0.858, 0.523, 0.098, 0.061);
        panel(cedar, a, 0.481, 0.492, 0.742, 0.381, 0.045, 0.046);
        panel(oak, a, 0.478, 0.514, 0.701, 0.342, 0.027, 0.032);
        panel(brass, s * 0.135, 0.499, 0.533, 0.098, 0.259, 0.04);
        panel(gold, s * 0.135, 0.531, 0.562, 0.071, 0.203, 0.04);
        slab(cedar, s * 0.87, 1.627, 0.074, 0.141, 1.511, 0.771);
        slab(honey, s * 0.863, 1.61, 0.417, 0.116, 1.462, 0.091);
        for (const y of [0.953, 2.233]) slab(maple, s * 0.868, y, 0.407, 0.143, 0.063, 0.134);
        button(gold, s * 0.09, 1.528, 0.492, 0.034);
        // Broad, broken sky streaks keep the lower shelf visible.
        for (const [u, v, h] of [
          [-0.286, 1.81, 0.31],
          [-0.192, 1.901, 0.209],
          [0.227, 1.023, 0.245],
        ]) {
          const x = s * 0.427 + u;
          art(
            0xb6ddeb,
            [
              [x, v],
              [x, v + 0.126],
              [x + 0.151, v + h + 0.126],
              [x + 0.151, v + h],
            ],
            0.469,
            1.07,
          );
        }
      }
      panel(oak, 0, 1.61, 0.438, 0.066, 1.452, 0.054);
      slab(cedar, 0, 2.347, 0.017, 1.893, 0.208, 0.934, 0.054);
      slab(honey, 0, 2.486, 0.013, 1.994, 0.142, 0.994, 0.083);
      slab(maple, 0, 2.571, 0, 1.944, 0.063, 0.937, 0.06);
      // A miniature brass orrery on the top shelf.
      disc(cedar, -0.418, 1.634, 0.173, 0.233, 0.088, 0.293, 16);
      disc(gold, -0.418, 1.702, 0.173, 0.09, 0.091, 0.143);
      oval(gold, -0.418, 1.918, 0.172, 0.173, 0.173, 0.17, 12);
      at(
        -0.418,
        1.918,
        0.173,
        () => {
          const arc = Array.from({ length: 21 }, (_, i) => [
            0.348 * cos((tau * i) / 20),
            0,
            0.269 * sin((tau * i) / 20),
          ]);
          line(steel, arc, 0.022, 20, 5);
          oval(jade, 0.327, 0, 0.023, 0.074);
          oval(coral, -0.298, 0.001, -0.123, 0.053);
        },
        0,
        0.372,
        0.39,
      );
      for (const [x, c, h] of [
        [0.183, coral, 0.472],
        [0.312, jade, 0.399],
        [0.441, linen, 0.459],
        [0.638, gold, 0.347],
      ]) {
        at(
          x,
          1.593,
          0.134,
          () => {
            slab(c, 0, h / 2, 0, 0.119, h, 0.396, 0.019);
            for (const y of [0.092, h - 0.072]) slab(brass, 0, y, 0.197, 0.111, 0.029, 0.016);
          },
          0,
          0,
          x > 0.6 ? -0.311 : 0,
        );
      }
      for (const [x, c] of [
        [-0.61, red],
        [-0.255, teal],
        [0.244, honey],
        [0.592, pine],
      ]) {
        disc(walnut, x, 0.937, 0.152, 0.129, 0.081, 0.15);
        oval(c, x, 1.122, 0.152, 0.151, 0.152, 0.151, 10);
        disc(butter, x, 1.122, 0.152, 0.154, 0.045, 0.154, 12);
        button(brass, x, 1.119, 0.301, 0.062);
        button(white, x, 1.119, 0.336, 0.033);
      }
      pot(-0.512, 2.605, 0.089, 0.678, teal);
      for (let j = 0; j < 3; j++) {
        const h = 2.664 + j * 0.127;
        at(
          0.286,
          h,
          0.047,
          () => {
            slab([teal, red, honey][j], 0, 0, 0, 0.673, 0.122, 0.453);
            panel(linen, 0, 0, 0.223, 0.599, 0.071, 0.024);
          },
          j * 0.19 - 0.195,
        );
      }
    });
  }

  function tree(x, lean, h) {
    at(x, 0, 2, () => {
      turn(
        steel,
        0,
        0,
        0,
        [
          [0, 0.225],
          [0.102, 0.289],
          [0.409, 0.353],
          [0.54, 0.342],
        ],
        12,
      );
      disc(linen, 0, 0.517, 0, 0.384, 0.115, 0.379, 12);
      disc(teal, 0, 0.464, 0, 0.37, 0.041, 0.364, 12);
      disc(plum, 0, 0.577, 0, 0.328, 0.023, 0.326, 12);
      leaves(0, 0.572, 0, 0.312, 10);
      const trunk = [
        [0, 0.548, 0],
        [-lean * 0.44, 0.893, 0],
        [lean, 1.366, -0.083],
        [lean * 0.76, h, -0.096],
      ];
      line(walnut, trunk, 0.091, 10, 8);
      for (const [a, b, c] of trunk.slice(0, 3)) disc(oak, a, b + 0.073, c, 0.097, 0.072, 0.121, 8);
      line(
        oak,
        [
          [lean, 1.337, -0.074],
          [lean + 0.151, 1.447, -0.021],
          [0.218, h - 0.091, 0.01],
        ],
        0.048,
      );
      // Two layers of arching leaves around a higher lime-green crown.
      for (let i = 0; i < 26; i++) {
        const t = i / 26,
          a = i * 2.399;
        const c = choose(t < 0.42 ? [0x258050, 0x438e37, 0x66b337] : [0x9dd536, 0xbdda55, 0x64b74b]);
        leaf(
          c,
          lean * 0.71,
          h + 0.227 * t,
          -0.075,
          a,
          0.476 - 0.192 * t,
          -0.398 + 0.678 * t,
          0.133 + jitter(0.032),
          0.21,
        );
      }
      leaves(0.228, h - 0.159, 0, 0.299, 9);
      for (let i = 0; i < 5; i++) {
        const a = (tau * i) / 5;
        oval(
          i % 2 ? gold : coral,
          0.331 * sin(a),
          h - 0.206 + jitter(0.059),
          0.309 * cos(a),
          0.069,
          0.082,
          0.067,
        );
      }
    });
  }
  function kite() {
    at(
      11.283,
      1.995,
      0.609,
      () => {
        line(
          wine,
          [
            [0, -0.434, 0],
            [0.142, -0.783, 0],
            [0.297, -0.855, 0],
            [0.37, -0.999, 0],
          ],
          0.017,
          9,
          5,
        );
        for (let i = 0; i < 3; i++) {
          const a = 0.122 * i + 0.071,
            b = -0.637 - 0.132 * i;
          for (const s of [-1, 1])
            art(
              i % 2 ? teal : coral,
              [
                [a, b],
                [a + s * 0.108, b + 0.067],
                [a + s * 0.108, b - 0.045],
              ],
              0.018,
            );
        }
        for (const s of [-1, 1]) {
          art(
            s > 0 ? red : butter,
            [
              [0, 0.637],
              [0.437 * s, 0.146],
              [0, 0],
            ],
            0.029,
          );
          art(
            s > 0 ? honey : teal,
            [
              [0, -0.537],
              [0.437 * s, 0.146],
              [0, 0],
            ],
            0.027,
          );
        }
        line(
          maple,
          [
            [0, -0.558, 0.048],
            [0, 0.661, 0.048],
          ],
          0.019,
          1,
        );
        line(
          maple,
          [
            [-0.44, 0.151, 0.05],
            [0, 0, 0.084],
            [0.44, 0.151, 0.05],
          ],
          0.022,
        );
        button(gold, 0, 0, 0.099, 0.056);
      },
      0,
      0,
      -0.164,
    );
  }

  // A wood and doped silk glider pinned beside the kite. The wing roots
  // meet the fuselage above the two short mounting pegs.
  function glider() {
    at(
      12.59,
      2.091,
      0.731,
      () => {
        for (const y of [-0.24, 0.21]) button(brass, 0, y, -0.11, 0.048, 0.197);
        for (const s of [-1, 1]) {
          const wing = [
            [0, 0.246],
            [0.585, 0.139],
            [0.711, 0.071],
            [0.68, -0.042],
            [0.572, -0.069],
            [0, -0.044],
          ];
          const span = (points) => points.map(([x, y]) => [s * x, y]);
          art(wine, span(wing.map(([x, y]) => [1.034 * x, 1.14 * y - 0.009])), -0.006);
          art(butter, span(wing));
          art(coral, span([wing[1], wing[2], wing[3], wing[4]]), 0.006);
          art(white, span([wing[0], wing[1], [0.579, 0.101], [0, 0.171]]), 0.009);
          for (const x of [0.219, 0.412])
            art(
              honey,
              span([
                [x, 0.22 - 0.18 * x],
                [x + 0.022, 0.216 - 0.18 * x],
                [x + 0.016, -0.05],
                [x, -0.05],
              ]),
              0.006,
            );
          art(
            red,
            span([
              [0, -0.247],
              [0.232, -0.352],
              [0.259, -0.441],
              [0, -0.411],
            ]),
          );
          art(
            maple,
            span([
              [0, -0.29],
              [0.225, -0.377],
              [0.23, -0.406],
              [0, -0.374],
            ]),
            0.007,
          );
        }
        turn(
          teal,
          0,
          0,
          0,
          [
            [-0.467, 0.021],
            [-0.049, 0.069],
            [0.23, 0.098],
            [0.331, 0.073],
          ],
          10,
        );
        disc(gold, 0, 0.34, 0, 0.071, 0.051, 0.082);
        oval(pine, 0, 0.016, 0.062, 0.052, 0.113, 0.042);
        oval(ice, 0, 0.048, 0.089, 0.039, 0.067, 0.021);
        oval(walnut, 0, 0.385, 0, 0.193, 0.025, 0.031);
        oval(red, 0, 0.403, 0, 0.048, 0.061, 0.046);
      },
      0,
      0,
      -1.032,
    );
  }

  function plans() {
    // Prototype and a drafting sheet.
    table(12.5, 3.5, true);
    at(12.58, 0.956, 3.5, () => {
      at(
        0.079,
        0.021,
        0.132,
        () => {
          slab(deep, 0, 0, 0, 1.183, 0.034, 1.286, 0.054);
          slab(0x387e9d, 0, 0.023, 0, 1.117, 0.021, 1.211);
          for (const s of [-1, 1]) {
            slab(jade, 0.513 * s, 0.036, 0, 0.019, 0.006, 1.167);
            slab(jade, 0, 0.036, 0.555 * s, 1.048, 0.006, 0.018);
          }
          const arc = (x, z, r) =>
            Array.from({ length: 25 }, (_, i) => [
              x + r * cos((tau * i) / 24),
              0.048,
              z + r * sin((tau * i) / 24),
            ]);
          line(ice, arc(-0.13, 0.158, 0.277), 0.013, 24, 4);
          line(ice, arc(0.025, 0.158, 0.102), 0.01, 24, 4);
          for (let i = 0; i < 4; i++)
            slab(jade, 0.321, 0.047, 0.217 + 0.067 * i, 0.243 - 0.02 * i, 0.013, 0.019);
        },
        -0.136,
      );
      at(
        0.114,
        0.064,
        -0.341,
        () => {
          slab(walnut, 0, 0.049, 0, 0.766, 0.09, 0.569, 0.092);
          slab(brass, 0, 0.105, 0, 0.695, 0.039, 0.506, 0.074);
          disc(deep, 0, 0.15, 0, 0.17, 0.086, 0.226, 16);
          turn(
            jade,
            0,
            0.176,
            0,
            [
              [0, 0.129],
              [0.18, 0.253],
              [0.24, 0.22],
              [0.52, 0.04],
            ],
            8,
          );
        },
        -0.368,
      );
      at(0.418, 0.099, 0.371, () => {
        disc(brass, 0, 0, 0, 0.126, 0.046, 0.126, 12);
        disc(slate, 0, 0.028, 0, 0.082, 0.026);
        for (let j = 0; j < 8; j++)
          at(0, 0, 0, () => slab(brass, 0, 0, 0.133, 0.054, 0.046, 0.063), (j * tau) / 8);
      });
      at(
        -0.458,
        0.124,
        0.392,
        () => {
          disc(oak, 0, 0, 0, 0.041, 0.607, 0.039, 6);
          disc(gold, 0, 0.266, 0, 0.043, 0.091, 0.043, 8);
          disc(maple, 0, -0.35, 0, 0.039, 0.107, 0.004, 6);
          disc(ink, 0, -0.397, 0, 0.013, 0.034, 0.004, 6);
        },
        -0.41,
        PI / 2,
      );
      cup(-0.539, 0.007, -0.53, teal, 1.084, 2.34);
    });
  }
  cabinet();
  kite();
  glider();
  finish("Glazed collector’s cabinet • kite and glider");
  for (const x of [8, 10]) pot(x, 1.13, 1.033, 0.521, red, false);
  tree(12, -0.088, 1.737);
  tree(13, 0.081, 1.923);
  finish("Twin citrus standards");
  plans();
  finish("Devon workshop • the boy’s gift");
}
