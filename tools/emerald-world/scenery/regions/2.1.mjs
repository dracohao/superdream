import { oldaleRoom } from "./2.0.mjs";

export const indoor = true;
export const name = "Oldale Town · House 2";
// The fan and the schoolboy face one another across the two back seats.
export const actors = { 1: 4, 2: 3 };

const { PI, sin, cos, abs } = Math,
  tau = 2 * PI,
  sides = [-1, 1];
const plum = 0x603342,
  walnut = 0x863e2b,
  cherry = 0xa74c2a,
  oak = 0xc47134;
const maple = 0xe99944,
  biscuit = 0xffca69,
  straw = 0xffdd8c,
  custard = 0xffefbe;
const chalk = 0xfff6df,
  gold = 0xffb92e,
  tomato = 0xe04a32,
  peach = 0xff9263;
const mist = 0xb4e2cc,
  enamel = 0x69c6b5,
  harbor = 0x207679,
  spruce = 0x1d484c;
const ink = 0x26243a,
  denim = 0x39678e,
  chrome = 0xb9d9d7,
  silver = 0xe7f1db;

export default function familyKitchen(brush) {
  const { at, bar, slab, panel, drum, turned, oval, line, sheet, knob, treePot, growing, tone, finish } =
    oldaleRoom(brush, {
      boards: [0xdcb65a, 0xe6c468, 0xe2bb56, 0xe8c059],
      rail: 0x65ad9f,
      trim: 0x275e63,
      recess: Infinity,
      sill: 4.5,
      curtain: 0xf5643c,
      bloom: tomato,
      // A warm strip beneath the shelf picks up the rolled edges of
      // the pans and falls away across the cool glaze of the backsplash.
      light(c, x, y, z) {
        if (x < 7.49 || x > 9.5 || y < 1 || y > 2.3 || z > 1.5) return c;
        const k = 0.28 * Math.exp(-1.6 * (x - 8.5) ** 4 - 2 * (2.29 - y) ** 2 - 4 * (z - 0.91) ** 2);
        return c.clone().add(new brush.T.Color(k * (0.36 + c.r), 0.49 * k, 0.14 * k));
      },
    });

  function plate(x, y, z, size, tint) {
    at(
      x,
      y,
      z,
      0,
      () => {
        turned(
          tint,
          0,
          0,
          0,
          [
            [0.086, 0],
            [0.119, 0.012],
            [0.162, 0.044],
            [0.16, 0.056],
            [0.139, 0.053],
            [0.104, 0.029],
          ],
          16,
        );
        drum(denim, 0, 0.048, 0, 0.147, 0.012, 0.138, 16);
        drum(chalk, 0, 0.054, 0, 0.129, 0.009, 0.121, 16);
      },
      size,
    );
  }
  function fruit(x, y, z, r, c) {
    oval(c, x, y, z, r, r * 0.927, r);
    oval(spruce, x + 0.029, y + r * 0.876, z - 0.01, 0.066, 0.018, 0.039, -0.3, 0, 0.45);
    oval(custard, x + 0.37 * r, y + 0.692 * r, z + 0.411 * r, r * 0.196, 0.012, r * 0.151);
  }
  function basket(x, y, z, size) {
    at(
      x,
      y,
      z,
      0.14,
      () => {
        turned(
          oak,
          0,
          0,
          0,
          [
            [0.184, 0],
            [0.224, 0.031],
            [0.293, 0.23],
            [0.275, 0.23],
            [0.214, 0.091],
          ],
          16,
        );
        for (let i = 0; i < 5; i++)
          turned(
            i % 2 ? maple : biscuit,
            0,
            0,
            0,
            [
              [0.222 + i * 0.014, 0.024 + 0.044 * i],
              [0.246 + i * 0.014, 0.051 + 0.044 * i],
              [0.232 + i * 0.014, 0.067 + 0.044 * i],
            ],
            16,
          );
        for (let i = 0; i < 9; i++) {
          const a = (i * tau) / 9;
          bar(cherry, sin(a) * 0.264, 0.137, cos(a) * 0.264, 0.031, 0.219, 0.023, a, 0.312);
        }
        for (let i = 0; i < 5; i++) {
          const a = (i * tau) / 5;
          fruit(
            0.164 * cos(a),
            0.227 + 0.033 * cos(2 * a),
            0.164 * sin(a),
            0.101,
            [tomato, 0x85c635, gold][i % 3],
          );
        }
        fruit(0.01, 0.31, -0.013, 0.118, tomato);
        line(
          oak,
          0.02,
          [
            [-0.28, 0.229, 0],
            [-0.249, 0.439, 0],
            [0, 0.575, 0],
            [0.249, 0.439, 0],
            [0.28, 0.229, 0],
          ],
          11,
        );
      },
      size,
    );
  }
  function jar(x, y, z, size, c) {
    at(
      x,
      y,
      z,
      0,
      () => {
        turned(c, 0, 0, 0, [
          [0.093, 0],
          [0.115, 0.026],
          [0.119, 0.197],
          [0.093, 0.226],
          [0.094, 0.277],
        ]);
        drum(custard, 0, 0.119, 0, 0.122, 0.088);
        oval(c, 0, 0.119, 0.121, 0.046, 0.034, 0.01);
        drum(oak, 0, 0.271, 0, 0.106, 0.043);
        drum(biscuit, 0, 0.302, 0, 0.112, 0.037);
        oval(chalk, 0.063, 0.177, 0.097, 0.012, 0.047, 0.011);
      },
      size,
    );
  }

  function pantry() {
    at(0.507, 0, 0.972, 0, () => {
      for (const s of sides) {
        for (const t of sides) drum(walnut, 0.774 * s, 0.118, 0.298 * t, 0.082, 0.234, 0.058, 8);
      }
      slab(cherry, 0, 0.352, -0.065, 1.881, 0.471, 0.789);
      slab(maple, 0, 0.164, -0.01, 1.91, 0.124, 0.821);
      slab(maple, 0, 0.613, 0, 1.968, 0.104, 0.931);
      panel(0x42547b, 0, 1.156, -0.274, 1.82, 1.099, 0.166);
      for (const s of sides) {
        const x = 0.446 * s;
        panel(oak, x, 0.388, 0.337, 0.859, 0.316, 0.086);
        panel(maple, x, 0.388, 0.387, 0.73, 0.233, 0.027);
        knob(s * 0.111, 0.405, 0.415);
        // Arched lintel and mullions stand in front of the recessed shelves.
        panel(walnut, 0.891 * s, 1.171, 0.017, 0.107, 1.118, 0.804);
        line(
          maple,
          0.044,
          [
            [x - 0.411, 1.413, 0.405],
            [x - 0.287, 1.586, 0.405],
            [x, 1.636, 0.405],
            [x + 0.287, 1.586, 0.405],
            [x + 0.411, 1.413, 0.405],
          ],
          12,
        );
        for (let k = 0; k < 2; k++) {
          const y = 0.662 + 0.465 * k;
          slab(oak, x, y - 0.031, 0.049, 0.869, 0.067, 0.72, 0.021);
          bar(biscuit, x, y - 0.024, 0.415, 0.866, 0.021, 0.037);
          if (s > 0 && k === 0) {
            for (let i = 0; i < 4; i++) plate(x - 0.171, y + 0.049 * i, 0.16, 1.162, chalk);
            jar(x + 0.187, y, 0.156, 1.093, tomato);
          } else if (s < 0 && k === 1) {
            for (const t of sides) {
              drum(chalk, x + 0.171 * t, y + 0.183, 0.12, 0.167, 0.048, 0.154, 18, PI / 2);
              drum(denim, x + 0.171 * t, y + 0.183, 0.149, 0.127, 0.016, 0.127, 18, PI / 2);
              drum(mist, x + 0.171 * t, y + 0.183, 0.163, 0.098, 0.017, 0.105, 18, PI / 2);
            }
          } else
            for (let i = -1; i <= 1; i++)
              jar(x + i * 0.246, y, 0.126, 0.989 - 0.158 * abs(i), [harbor, peach, tomato][1 + i * s]);
        }
        // Long pale highlights and a thin glazing bead catch the sun.
        for (const dx of [0, 0.078])
          bar(0xb6e4fa, x - 0.133 + dx, 1.338, 0.418, dx ? 0.022 : 0.041, 0.33, 0.011, 0, 0, -0.5);
      }
      bar(cherry, 0, 1.151, 0.054, 0.084, 1.072, 0.781);
      slab(cherry, 0, 1.704, 0.011, 1.96, 0.179, 0.904);
      slab(biscuit, 0, 1.811, 0.003, 1.997, 0.124, 0.934, 0.075);
      basket(0.419, 1.873, 0.008, 1.118);
      jar(-0.619, 1.873, 0.099, 1.233, enamel);
      jar(-0.281, 1.873, 0.021, 1.489, harbor);
    });
    finish("Pantry • bottled berries and blue-rimmed crockery");
  }

  // 21e is an interactive TV. Keep its dark curved screen directly across
  // from (2,2) and keep the approach clear, including under the aerial.
  function television() {
    at(2.016, 0, 0.982, 0, () => {
      slab(spruce, 0, 0.126, -0.04, 0.818, 0.207, 0.629);
      slab(harbor, 0, 0.374, 0, 0.887, 0.577, 0.728);
      for (const s of sides) {
        panel(enamel, s * 0.206, 0.358, 0.377, 0.378, 0.444, 0.052);
        panel(mist, s * 0.206, 0.358, 0.412, 0.299, 0.363, 0.027);
        knob(s * 0.09, 0.447, 0.43);
      }
      slab(spruce, 0, 0.665, 0, 0.968, 0.102, 0.884);
      slab(chrome, 0, 0.689, 0, 0.976, 0.056, 0.892);
      slab(ink, 0, 0.764, 0.014, 0.638, 0.103, 0.578, 0.071);
      slab(0x585973, 0, 1.186, 0, 0.934, 0.817, 0.702, 0.136);
      panel(0x8487a0, 0, 1.196, 0.322, 0.932, 0.793, 0.134, 0.099);
      panel(ink, -0.028, 1.231, 0.392, 0.789, 0.579, 0.088, 0.107);
      sheet(
        (x, y, z, i) => {
          const u = (i % 23) / 22,
            v = Math.floor(i / 23) / 13;
          const stripe = abs(u - 0.619 * v);
          return tone(
            stripe < 0.063 || (stripe > 0.103 && stripe < 0.139) ? 0x91adbc : v > 0.567 ? 0x395376 : 0x263646,
            0.766 + 0.331 * v,
          );
        },
        22,
        13,
        (u, v) => {
          const a = u * 2 - 1,
            b = v * 2 - 1;
          return [
            -0.029 + 0.349 * a * (1 - 0.112 * b ** 6),
            1.234 + 0.241 * b * (1 - 0.135 * a ** 6),
            0.444 + 0.044 * (1 - a * a) * (1 - b * b),
          ];
        },
      );
      for (let i = 0; i < 7; i++) panel(ink, -0.326 + i * 0.051, 0.886, 0.39, 0.026, 0.082, 0.026, 0.012);
      for (const x of [0.213, 0.322]) {
        drum(ink, x, 0.89, 0.408, 0.047, 0.058, 0.052, 10, PI / 2);
        bar(silver, x, 0.894, 0.439, 0.014, 0.051, 0.011, 0, 0, -0.426);
      }
      oval(tomato, 0.085, 0.889, 0.407, 0.026, 0.026, 0.029);
      oval(ink, 0, 1.594, -0.11, 0.159, 0.087, 0.123);
      for (const s of sides) {
        const y = 2.076 + 0.077 * s;
        line(
          chrome,
          0.014,
          [
            [0, 1.626, -0.111],
            [0.154 * s, (y + 1.626) * 0.5, -0.12],
            [0.308 * s, y, -0.13],
          ],
          3,
        );
        oval(spruce, 0.31 * s, y, -0.133, 0.035, 0.035, 0.035);
      }
    });
    finish("Television • rounded glass, aerial, mint console");
  }

  function kitchen() {
    // From west to east, a drawer unit, a two-tile sink unit and the fridge.
    at(7, 0, 0.929, 0, () => {
      slab(walnut, 0, 0.472, -0.038, 0.901, 0.901, 0.831);
      for (const y of [0.299, 0.696]) {
        panel(oak, 0, y, 0.381, 0.857, 0.361, 0.069);
        panel(custard, 0, y, 0.428, 0.757, 0.276, 0.049);
        line(
          walnut,
          0.024,
          [
            [-0.168, y, 0.452],
            [-0.133, y, 0.52],
            [0.133, y, 0.52],
            [0.168, y, 0.452],
          ],
          8,
        );
      }
      slab(biscuit, 0, 0.982, 0, 1.014, 0.136, 0.975);
      jar(-0.211, 1.049, 0.07, 0.959, tomato);
      // Utensil crock, spatula, spoon and chopsticks.
      drum(harbor, 0.134, 1.198, -0.074, 0.141, 0.293, 0.101);
      drum(mist, 0.134, 1.32, -0.074, 0.148, 0.046);
      drum(ink, 0.134, 1.345, -0.074, 0.126, 0.026);
      for (let i = 0; i < 4; i++) {
        const x = -0.047 + 0.114 * i,
          y = 1.679 - 0.039 * i;
        bar(
          maple,
          (x + 0.136) / 2,
          (y + 1.259) / 2,
          i < 2 ? -0.127 : -0.051,
          0.032,
          y - 1.214,
          0.031,
          0,
          0,
          (0.139 - x) * 1.942,
        );
      }
      oval(cherry, -0.064, 1.698, -0.124, 0.073, 0.105, 0.036, 0.021, 0, 0.322);
      panel(tomato, 0.086, 1.651, -0.119, 0.105, 0.147, 0.051, 0.022);
    });

    at(8.496, 0, 0.953, 0, () => {
      slab(walnut, 0, 0.436, -0.021, 1.969, 0.837, 0.823);
      for (const x of [-0.706, -0.175, 0.535]) {
        const w = x > 0 ? 0.83 : 0.516;
        panel(oak, x, 0.447, 0.394, w, 0.721, 0.072);
        panel(maple, x, 0.446, 0.435, w - 0.12, 0.592, 0.029);
        knob(x + (x > 0 ? 0 : -0.179 * Math.sign(x + 0.346)), 0.623, 0.464);
      }
      // Rim pieces surround an actual well, with rolled enamel sides.
      slab(harbor, 0, 0.826, 0.01, 1.988, 0.061, 0.9);
      slab(chrome, 0, 0.95, -0.332, 1.989, 0.181, 0.272);
      slab(chrome, 0, 0.95, 0.402, 1.989, 0.181, 0.151);
      slab(silver, -0.934, 0.949, 0.066, 0.139, 0.182, 0.643);
      slab(silver, 0.568, 0.949, 0.066, 0.853, 0.182, 0.643);
      slab(0x548e98, -0.362, 0.868, 0.065, 1.114, 0.045, 0.614, 0.088);
      slab(enamel, -0.362, 0.893, 0.067, 0.87, 0.028, 0.433, 0.124);
      drum(spruce, -0.368, 0.917, 0.064, 0.074, 0.019, 0.08, 12);
      drum(silver, -0.368, 0.927, 0.064, 0.045, 0.01);
      for (let j = 0; j < 8; j++) slab(chrome, 0.251 + 0.085 * j, 1.044, 0.1, 0.037, 0.024, 0.478, 0.018);
      drum(harbor, -0.368, 1.065, -0.273, 0.098, 0.066, 0.117);
      line(
        0x6296ad,
        0.048,
        [
          [-0.368, 1.057, -0.269],
          [-0.368, 1.413, -0.272],
          [-0.293, 1.535, -0.141],
          [-0.185, 1.497, 0.061],
          [-0.176, 1.386, 0.081],
        ],
        14,
      );
      drum(silver, -0.176, 1.383, 0.082, 0.058, 0.089, 0.064);
      for (const s of sides) {
        drum(silver, -0.368 + s * 0.183, 1.086, -0.271, 0.066, 0.131, 0.079);
        drum(s > 0 ? denim : tomato, -0.368 + s * 0.183, 1.159, -0.271, 0.059, 0.029);
      }
      slab(harbor, 0.689, 1.077, -0.304, 0.304, 0.077, 0.183);
      slab(0xfca782, 0.699, 1.141, -0.304, 0.247, 0.087, 0.156);
      for (let j = 0; j < 3; j++) plate(0.575, 1.053 + 0.054 * j, 0.113, 1.236, chalk);

      // A striped towel folded over the lip, well short of the player's feet.
      sheet(
        (x, y, z, i) => ([2, 3, 13, 14].includes(i % 17) ? tomato : chalk),
        16,
        12,
        (u, v) => {
          const wave = cos(u * 6 * PI);
          return [
            -0.928 + 0.339 * u,
            0.547 + 0.517 * Math.min(1, v * 1.24) - 0.027 * wave * (1 - v),
            0.522 + 0.019 * wave - 0.086 * v ** 9,
          ];
        },
      );

      // Shallow green course of glazed tile, with copper utensils overhead.
      panel(harbor, 0, 1.376, -0.416, 1.934, 0.622, 0.055);
      for (let j = 0; j < 2; j++)
        for (let i = 0; i < 7; i++)
          panel(
            (i + j) % 4 ? mist : enamel,
            (i - 3) * 0.271,
            1.221 + j * 0.297,
            -0.381,
            0.261,
            0.286,
            0.039,
            0.025,
          );
      bar(custard, 0, 2.292, 0.013, 1.576, 0.046, 0.078);
      slab(oak, 0, 2.338, -0.197, 1.996, 0.088, 0.539);
      slab(maple, 0, 2.384, -0.173, 2.021, 0.047, 0.532);
      line(
        walnut,
        0.035,
        [
          [-0.948, 2.211, -0.184],
          [0, 2.209, -0.184],
          [0.948, 2.211, -0.184],
        ],
        3,
      );
      for (const s of sides)
        line(
          cherry,
          0.045,
          [
            [0.904 * s, 2.014, -0.396],
            [0.904 * s, 2.151, -0.26],
            [0.904 * s, 2.314, -0.061],
          ],
          5,
        );
      for (let j = 0; j < 3; j++) {
        const x = -0.57 + j * 0.54,
          y = 1.815 + 0.084 * abs(j - 1);
        const r = j === 1 ? 0.22 : 0.172;
        bar(walnut, x, 2.064, -0.179, 0.076, 0.329, 0.049);
        oval(biscuit, x, 2.163, -0.138, 0.025, 0.025, 0.02);
        drum(plum, x, y, -0.159, r, 0.085, r, 16, PI / 2);
        drum(j === 1 ? harbor : 0xe6823d, x, y, -0.082, r * 0.804, 0.092, r, 16, PI / 2);
        drum(j === 1 ? silver : biscuit, x, y, -0.034, r * 0.579, 0.021, r * 0.581, 16, PI / 2);
      }
      jar(-0.671, 2.407, -0.229, 0.967, tomato);
      jar(-0.372, 2.407, -0.221, 0.862, maple);
      growing(0.428, 2.407, -0.164, 0.634, harbor, 0xff7b47);
    });
    finish("Scullery • recessed basin, copper pans, folded towel");
  }

  function refrigerator() {
    at(10, 0, 0.927, 0, () => {
      slab(spruce, 0, 0.077, -0.046, 0.799, 0.154, 0.718);
      slab(harbor, 0, 1.063, -0.069, 0.907, 1.978, 0.827, 0.119);
      for (const [y, h] of [
        [0.754, 1.287],
        [1.732, 0.626],
      ]) {
        panel(chrome, 0, y, 0.323, 0.906, h, 0.219, 0.094);
        panel(0xfff5d1, 0, y, 0.405, 0.876, h - 0.044, 0.083, 0.088);
        const dy = h < 1 ? -0.063 : 0.317;
        line(
          denim,
          0.036,
          [
            [-0.329, y + dy - 0.139, 0.45],
            [-0.329, y + dy - 0.099, 0.518],
            [-0.329, y + dy + 0.099, 0.518],
            [-0.329, y + dy + 0.139, 0.45],
          ],
          8,
        );
      }
      slab(chalk, 0, 2.042, -0.012, 0.905, 0.088, 0.899, 0.096);
      panel(harbor, 0.206, 1.872, 0.462, 0.247, 0.065, 0.043, 0.032);
      // A child's paper drawing of the road ahead, fixed by a red magnet.
      at(
        0.055,
        0.929,
        0.456,
        0,
        () => {
          panel(0xffdd93, 0, 0, 0, 0.443, 0.542, 0.017, 0.015);
          panel(chalk, 0, 0, 0.011, 0.403, 0.494, 0.013, 0.011);
          oval(gold, 0.105, 0.104, 0.026, 0.054, 0.055, 0.01);
          for (const s of sides)
            sheet(s < 0 ? harbor : enamel, 1, 1, (u, v) => [
              s * 0.062 + (u - 0.5) * (0.258 - v * 0.248),
              -0.116 + (0.203 - 0.042 * s) * v,
              0.026 + s * 0.006,
            ]);
          line(
            denim,
            0.011,
            [
              [-0.109, -0.202, 0.043],
              [0.038, -0.168, 0.043],
              [0.049, -0.132, 0.043],
              [0, -0.102, 0.043],
            ],
            9,
          );
          drum(tomato, 0, 0.227, 0.043, 0.062, 0.042, 0.062, 12, PI / 2);
        },
        1,
        0,
        0.116,
      );
      growing(-0.048, 2.089, 0.021, 0.919, 0xec7641);
    });
    finish("Icebox • school drawing");
  }

  function readingSeat() {
    // A fitted, piped pad between the books and the geranium. Pinch the
    // cloth at three covered buttons and let the window light cross it.
    at(4.741, 0.885, 1.151, 0, () => {
      slab(spruce, 0, 0.048, 0, 1.926, 0.099, 0.619, 0.119);
      slab(straw, 0, 0.091, 0, 1.939, 0.035, 0.628, 0.126);
      slab(harbor, 0, 0.115, 0, 1.924, 0.054, 0.614, 0.122);
      const tuft = (x, z) => Math.exp(-85 * ((x - 0.49 * Math.round(x / 0.49)) ** 2 + z * z));
      sheet(
        (x, y, z) =>
          tone(enamel, 0.72 + 0.54 * Math.exp(-5 * (x - 5.09) ** 2) - 0.33 * tuft(x - 4.741, z - 1.151)),
        32,
        10,
        (u, v) => {
          const x = (u - 0.5) * (1.85 - 0.126 * (2 * v - 1) ** 6),
            z = (0.5 - v) * 0.563;
          return [x, 0.132 + sin(PI * u) ** 0.4 * sin(PI * v) ** 0.55 * (0.099 - 0.066 * tuft(x, z)), z];
        },
      );
      for (const x of [-0.49, 0, 0.49]) oval(straw, x, 0.17, 0, 0.042, 0.018, 0.042);
      // Roll with a gathered end and bands woven into the cover.
      at(
        -0.718,
        0.342,
        0.059,
        -0.117,
        () => {
          turned(
            (x, y, z, i) =>
              [cherry, tomato, custard, peach, tomato, tomato, peach, custard, tomato, cherry][i % 10],
            0,
            0,
            0,
            [
              [0.102, -0.266],
              [0.143, -0.232],
              [0.148, -0.192],
              [0.15, -0.155],
              [0.151, -0.121],
              [0.151, 0.121],
              [0.15, 0.155],
              [0.148, 0.192],
              [0.143, 0.232],
              [0.102, 0.266],
            ],
          );
          for (const s of sides) {
            drum(peach, 0, s * 0.259, 0, 0.11, 0.024, 0.11, 14);
            oval(custard, 0, s * 0.274, 0, 0.051, 0.025, 0.051);
          }
        },
        0.91,
        PI / 2,
      );
    });

    // Two shallow storage fronts with scooped brass cup pulls.
    for (const x of [3.5, 5.5]) {
      panel(spruce, x, 0.482, 1.437, 1.758, 0.468, 0.039, 0.095);
      panel(enamel, x, 0.482, 1.457, 1.666, 0.391, 0.028, 0.077);
      panel(harbor, x, 0.482, 1.469, 1.553, 0.302, 0.024, 0.068);
      sheet(
        (x, y, z, i) => [walnut, maple, straw][Math.floor(i / 13)],
        12,
        2,
        (u, v) => [
          x - 0.214 * cos(PI * u),
          0.45 + (0.012 + 0.104 * sin(PI * u)) * v,
          1.476 + 0.023 * sin(PI * u) * (1 - v),
        ],
      );
    }
  }

  function hooks() {
    at(3.336, 2.328, 0.586, 0, () => {
      panel(oak, 0, 0, 0, 1.311, 0.186, 0.095);
      for (const x of [-0.473, 0, 0.482]) {
        line(
          walnut,
          0.031,
          [
            [x, 0, 0.02],
            [x, -0.098, 0.173],
            [x, 0.026, 0.22],
          ],
          7,
        );
        oval(gold, x, 0.043, 0.222, 0.045, 0.041, 0.04);
      }
      // Summer straw hat on the first peg.
      at(
        -0.427,
        -0.181,
        0.191,
        -0.101,
        () => {
          drum(maple, 0, 0, 0, 0.349, 0.061, 0.336, 24);
          drum(straw, 0, 0.026, 0, 0.318, 0.041, 0.321, 24);
          turned(
            biscuit,
            0,
            0,
            0,
            [
              [0.228, 0.028],
              [0.204, 0.082],
              [0.188, 0.207],
              [0.14, 0.254],
              [0.079, 0.265],
              [0.044, 0.268],
            ],
            18,
          );
          oval(maple, 0, 0.269, 0, 0.054, 0.022, 0.054);
          drum(tomato, 0, 0.097, 0, 0.202, 0.065, 0.221, 18);
          oval(straw, 0.185, 0.099, 0.106, 0.047, 0.049, 0.066);
        },
        1,
        PI * 0.44,
      );

      // School satchel: bowed strap, flap, leather tabs and a small badge.
      at(
        0.379,
        -0.711,
        0.185,
        0.094,
        () => {
          line(
            walnut,
            0.029,
            [
              [-0.241, 0.113, 0],
              [-0.145, 0.507, -0.061],
              [0.096, 0.738, 0],
              [0.242, 0.541, -0.08],
              [0.26, 0.074, 0],
            ],
            13,
          );
          panel(denim, 0, 0, 0, 0.626, 0.544, 0.256, 0.104);
          panel(spruce, 0, 0.026, 0.139, 0.572, 0.416, 0.063, 0.083);
          panel(0x589bb4, 0, 0.137, 0.163, 0.644, 0.304, 0.083, 0.076);
          for (const s of sides) {
            panel(cherry, 0.185 * s, -0.02, 0.205, 0.089, 0.272, 0.036, 0.038);
            panel(gold, 0.185 * s, -0.048, 0.225, 0.106, 0.092, 0.025, 0.022);
            bar(walnut, 0.185 * s, -0.04, 0.244, 0.058, 0.041, 0.014);
          }
          drum(custard, 0, 0.157, 0.209, 0.078, 0.025, 0.078, 12, PI / 2);
          bar(tomato, 0, 0.158, 0.226, 0.074, 0.074, 0.013, 0, 0, PI / 4);
        },
        1,
        0,
        -0.105,
      );
    });
    for (let j = 0; j < 3; j++) {
      const x = 3.148 + j * 0.044;
      slab([tomato, harbor, denim][j], x, 0.937 + j * 0.089, 1.12, 0.697, 0.091, 0.406, 0.019, j * 0.101);
      bar(chalk, x, 0.938 + j * 0.089, 1.128, 0.664, 0.053, 0.407, j * 0.101);
    }
    growing(6.056, 0.886, 1.135, 0.832, chalk, tomato);
    treePot(0, 7, 0.985, mist, gold);
    treePot(10, 7, 1.012, mist, tomato);
    finish("Ready for the road • school bag, straw hat and citrus");
  }

  function chair(x, z, side) {
    // Both 22b and 22c are passable. The bowed backs tuck just inside
    // the solid two-by-two square, leaving room for the two live actors.
    at(x, 0, z, (side * PI) / 2, () => {
      for (const s of sides) {
        for (const t of sides) {
          const x = s * 0.237,
            z = 0.165 * t;
          bar(walnut, x, 0.224, z, 0.062, 0.456, 0.066, 0, 0.132 * t, -0.089 * s);
          drum(oak, x + s * 0.018, 0.066, z - 0.019 * t, 0.051, 0.112, 0.038, 8);
        }
        line(
          oak,
          0.042,
          [
            [s * 0.211, 0.459, 0.157],
            [s * 0.234, 0.721, 0.166],
            [s * 0.251, 1.009, 0.186],
          ],
          6,
        );
      }
      slab(cherry, 0, 0.438, 0, 0.602, 0.099, 0.493, 0.084);
      slab(tomato, 0, 0.506, 0, 0.611, 0.083, 0.507, 0.103);
      slab(peach, 0, 0.551, -0.023, 0.597, 0.091, 0.466, 0.126);
      oval(0xffaa79, 0, 0.587, -0.03, 0.24, 0.042, 0.179);
      oval(tomato, 0, 0.625, -0.052, 0.043, 0.016, 0.034);
      for (let i = -1; i <= 1; i++)
        bar(maple, 0.122 * i, 0.733, 0.162, 0.045, 0.33, 0.046, 0, 0.064, -0.206 * i);
      line(
        cherry,
        0.067,
        [
          [-0.26, 0.961, 0.171],
          [-0.134, 1.031, 0.196],
          [0, 1.045, 0.201],
          [0.143, 1.031, 0.196],
          [0.26, 0.961, 0.171],
        ],
        8,
      );
      line(
        peach,
        0.043,
        [
          [-0.21, 0.921, 0.176],
          [0, 0.978, 0.195],
          [0.21, 0.921, 0.176],
        ],
        7,
      );
      oval(gold, 0, 1.053, 0.199, 0.059, 0.065, 0.07);
    });
  }

  function dining() {
    for (const s of sides) for (const j of sides) chair(5.5 + s * 0.719, 4.5 + j * 0.476, s);

    at(5.5, 0, 4.5, 0, () => {
      // Trestle feet and two lathed columns under a pale inlaid maple top.
      for (const s of sides) {
        const z = 0.563 * s;
        slab(walnut, 0, 0.081, z, 0.842, 0.156, 0.247, 0.068);
        slab(oak, 0, 0.155, z, 0.542, 0.112, 0.196, 0.067);
        turned(cherry, 0, 0.165, z, [
          [0.146, 0],
          [0.136, 0.09],
          [0.081, 0.185],
          [0.089, 0.301],
          [0.152, 0.436],
          [0.161, 0.523],
        ]);
        drum(maple, 0, 0.319, z, 0.121, 0.064, 0.136);
      }
      slab(oak, 0, 0.334, 0, 0.128, 0.099, 1.084);
      slab(cherry, 0, 0.692, 0, 0.932, 0.167, 1.677, 0.172);
      slab(oak, 0, 0.77, 0, 1.223, 0.122, 1.869, 0.124);
      slab(biscuit, 0, 0.827, 0, 1.292, 0.071, 1.906, 0.144);
      slab(0xbd782d, 0, 0.861, 0, 1.184, 0.017, 1.788, 0.105);
      slab(0xffdf72, 0, 0.873, 0, 1.106, 0.013, 1.716, 0.079);
      for (const s of sides)
        for (const t of sides) {
          const x = s * 0.455,
            z = t * 0.748;
          for (const a of [-0.05, 0.05]) bar(oak, x + s * a, 0.883, z - t * a, 0.048, 0.006, 0.048, PI / 4);
          bar(custard, x, 0.884, z, 0.083, 0.008, 0.083, PI / 4);
        }
      // The pencil route runs from the houses to the mountain pass.
      // Everything here stays well below the child's eye line.
      at(0.008, 0.885, -0.182, -0.128, () => {
        slab(harbor, 0, 0.019, 0, 0.779, 0.036, 0.728, 0.028);
        for (const s of sides)
          sheet(
            (x, y, z, i) => (i % 9 === (s < 0 ? 8 : 0) ? straw : chalk),
            8,
            2,
            (u, v) => [s * 0.182 + 0.359 * (u - 0.5), 0.045 + 0.028 * sin(PI * u), (0.5 - v) * 0.673],
          );
        for (const s of sides) {
          bar(0xa2cb6b, s * 0.171, 0.077, 0.016, 0.266, 0.012, 0.487);
          for (let k = 0; k < 3; k++) {
            const x = s * 0.171 + (k - 1) * 0.078;
            sheet(harbor, 1, 1, (u, v) => [
              x + (u - 0.5) * (0.138 - v * 0.13),
              0.087 + k * 0.003,
              -0.114 - v * (0.161 - 0.033 * abs(k - 1)),
            ]);
          }
        }
        line(
          denim,
          0.017,
          [
            [-0.269, 0.092, -0.121],
            [-0.14, 0.092, 0.019],
            [-0.168, 0.092, 0.121],
            [-0.114, 0.092, 0.224],
          ],
          8,
        );
        for (let j = 0; j < 5; j++) {
          const x = 0.163 + 0.067 * sin(j * 1.63),
            z = 0.146 - 0.069 * j;
          drum(j % 4 === 0 ? tomato : chalk, x, 0.091, z, j % 4 ? 0.021 : 0.036, 0.014, 0.021, 8);
        }
        bar(tomato, -0.242, 0.096, 0.142, 0.077, 0.013, 0.082, 0.28);
        bar(custard, -0.242, 0.104, 0.142, 0.028, 0.008, 0.077, 0.28);
        bar(tomato, 0.041, 0.039, 0.348, 0.041, 0.015, 0.157);
      });
      bar(tomato, 0.445, 0.907, -0.018, 0.036, 0.04, 0.593, -0.159);
      bar(cherry, 0.405, 0.908, 0.246, 0.041, 0.047, 0.064, -0.159);
      plate(-0.159, 0.881, 0.473, 1.32, mist);
      fruit(-0.227, 1.022, 0.506, 0.091, tomato);
      fruit(-0.079, 1.016, 0.453, 0.085, 0x84bd2c);
    });
    finish("Trestle table • route notes, pencil and afternoon fruit");
  }
  pantry();
  television();
  kitchen();
  refrigerator();
  readingSeat();
  hooks();
  dining();
}
