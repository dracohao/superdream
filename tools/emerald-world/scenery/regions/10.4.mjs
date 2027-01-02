import { oldaleRoom } from "./2.0.mjs";

export const name = "Mauville City · House 2";
export const indoor = true;
// MauvilleCity_House2_EventScript_Woman faces west at (4,5). The ROM owns
// the Harbor Mail trade here and the Rock Smash hand-off in House 1 (10.2).
export const actors = { 1: 4 };

const { sin, cos, PI, abs, max, min, hypot, sqrt, exp } = Math;
const tau = 2 * PI,
  sides = [-1, 1];
const walnut = 0x67313a,
  russet = 0x9e472c,
  oak = 0xc87336,
  maple = 0xe99645;
const honey = 0xffc464,
  brass = 0xd8882e,
  gold = 0xffc43b,
  light = 0xffe598;
const cream = 0xffefc2,
  paper = 0xfffae7,
  blush = 0xffba83,
  coral = 0xf96945;
const red = 0xda3a35,
  wine = 0x9c2a40,
  ink = 0x242343,
  blue = 0x365891;
const deep = 0x15455c,
  sea = 0x197c87,
  jade = 0x3ab3a7,
  mist = 0xa5e9d7;

export default function letterWriter(brush) {
  // LAYOUT_HOUSE1 is shared with Oldale. The two isolated floor tiles
  // behind the north-east planters belong in the recess, below the clock.
  const {
    at,
    bar,
    slab,
    panel,
    drum,
    turned,
    oval,
    line,
    sheet,
    disc,
    knob,
    ground,
    treePot,
    growing,
    leaf,
    bloom,
    tone,
    mix,
    finish,
  } = oldaleRoom(brush, {
    boards: [0xe7b45e, 0xe6bd69, 0xdfa755, 0xe6b666],
    rail: 0x70b9a7,
    trim: deep,
    curtain: coral,
    recess: 7.5,
    sill: 5.5,
    bloom: 0xff734b,
  });

  // The same sail on the wool emblem and on the cabinet's model boat.
  // Work in a local XY plane with the front of the cloth at +Z.
  function sail(c, x, y, z, w, h, billow, band) {
    // Sew the contrast panel into the same curved surface.
    const panels = band
      ? [
          [0, 0.25, 2, c],
          [0.25, 0.35, 1, band],
          [0.35, 1, 5, c],
        ]
      : [[0, 1, 7, c]];
    for (const [a0, a1, rows, cloth] of panels) {
      sheet(
        (x, y, z, i) => tone(cloth, 0.91 + 0.18 * sin((PI * (i % 5)) / 4)),
        4,
        rows,
        (u, t0) => {
          const v = a0 + (a1 - a0) * t0;
          if (w < 0) u = 1 - u;
          const t = sin(PI * v),
            a = sin(PI * u);
          return [
            x + w * (u * (1 - 0.98 * v + 0.105 * t) + 0.036 * t),
            y + h * (v + (0.057 * u + 0.034 * a) * (1 - v)),
            z + billow * a * (1 - v),
          ];
        },
      );
    }
  }

  function rug() {
    const w = 3.31,
      d = 1.81,
      r = 0.34;
    const yarn = (c) => (x, y, z) => ground(c, x, z);
    // Follow the same pools of sunlight and the shadows under the table
    // through all the bands. Leave the boards visible beyond the binding.
    slab(russet, 4, -0.016, 4.5, 2 * w + 0.042, 0.034, 2 * d + 0.042, r);
    sheet(
      (x, y, z) => {
        const edge = hypot(max(0, abs(x - 4) - w + r), max(0, abs(z - 4.5) - d + r));
        const weave = 0.989 + 0.029 * cos(31 * x + 4 * z) + 0.021 * sin(19 * z - 2 * x);
        return ground(tone(mix(0xffad73, 0xf77752, min(1, edge / r)), weave), x, z);
      },
      64,
      36,
      (u, v) => {
        const dz = (1 - 2 * v) * d,
          t = max(0, abs(dz) - d + r);
        return [4 + (2 * u - 1) * (w - r + sqrt(max(0, r * r - t * t))), 0.004, 4.5 + dz];
      },
    );
    for (const [inset, width, tint] of [
      [0.025, 0.045, light],
      [0.092, 0.111, cream],
      [0.246, 0.029, light],
    ]) {
      sheet(yarn(tint), 112, 1, (u, v) => {
        const i = u * 112,
          corner = Math.floor(i / 28) % 4,
          phase = i % 28;
        const angle = ((corner + min(1, phase / 8)) * PI) / 2;
        const t = max(0, phase - 8) / 20,
          radius = r - inset - width * v;
        const x = corner < 2 ? 1 : -1,
          z = corner === 0 || corner === 3 ? 1 : -1;
        return [
          4 + x * (w - r) * (corner % 2 ? 1 - 2 * t : 1) + radius * sin(angle),
          0.007,
          4.5 + z * (d - r) * (corner % 2 ? 1 : 1 - 2 * t) + radius * cos(angle),
        ];
      });
    }
    // Two-colour airmail selvage and a few knots at each short end.
    for (const s of sides) {
      for (let j = -12; j <= 12; j++) {
        sheet(yarn(j % 2 ? coral : 0x409d9a), 1, 1, (u, v) => [
          4 + 0.232 * j + 0.133 * (u - 0.5) + 0.066 * (v - 0.5),
          0.01,
          4.5 + s * (d - 0.146) - 0.11 * (v - 0.5),
        ]);
      }
      for (let i = -13; i <= 13; i++) {
        const z = 4.5 + i * 0.103,
          len = 0.091 + 0.019 * cos(4 * i);
        sheet(yarn(i % 3 ? blush : cream), 1, 1, (u, v) => [
          4 + s * (w + 0.04) + (u - 0.5) * len,
          -0.004,
          z + 0.041 * (0.5 - v) + 0.017 * u * sin(i),
        ]);
      }
    }

    at(5.69, 0, 4.5, 0, () => {
      for (const [radius, y, c] of [
        [1.182, 0.007, 0xf88550],
        [1.113, 0.01, light],
        [1.049, 0.013, 0xf79157],
        [0.932, 0.016, 0xffc477],
      ])
        disc(yarn(c), 0, y, 0, radius, 48);
      for (let i = 0; i < 32; i++) {
        const a = (i * tau) / 32;
        sheet(yarn(cream), 1, 1, (u, v) => {
          const t = a + (u - 0.5) * 0.114 + (v - 0.5) * 0.048,
            R = 1.022 - v * 0.07;
          return [R * sin(t), 0.015, R * cos(t)];
        });
      }
      disc(yarn(0xff9950), -0.43, 0.019, -0.423, 0.228, 22);
      at(
        0,
        0.022,
        0,
        0,
        () => {
          sail(paper, 0.015, -0.138, 0, 0.49, 0.867, 0);
          sail(cream, -0.054, -0.139, 0, -0.45, 0.632, 0);
          sheet(yarn(red), 1, 1, (u, v) => [
            -0.022 - 0.24 * (1 - u),
            0.614 + 0.05 * (1 - u) + (0.009 + 0.105 * u) * v,
            0,
          ]);
          sheet(yarn(russet), 1, 1, (u, v) => [-0.038 + 0.038 * u, -0.249 + 0.985 * v, 0.002]);
          sheet(yarn(0x287e87), 8, 1, (u, v) => [
            (u - 0.5) * (0.794 + 0.507 * v),
            -0.434 + v * 0.23 + 0.073 * (2 * u - 1) ** 2,
            0,
          ]);
          for (let j = 0; j < 2; j++) {
            sheet(yarn(j ? cream : 0x45afa3), 32, 1, (u, v) => [
              (u - 0.5) * (1.386 - j * 0.382),
              -0.558 - 0.134 * j + 0.046 * sin(5 * PI * u) + (v - 0.5) * 0.088 * (0.08 + sin(PI * u)),
              0.003,
            ]);
          }
        },
        1,
        -PI / 2,
      );
    });
    finish("Sunlit wool · airmail binding and embroidered sloop");
  }

  // Folded paper in face coordinates. A raised flap, edge and wax seal
  // distinguish a closed letter from a postcard even in the overhead view.
  function letter(stock, seal) {
    bar(stock, 0, 0, 0, 0.562, 0.362, 0.024);
    for (const s of sides) {
      sheet(tone(stock, 0.78), 1, 1, (u, v) => [
        s * 0.138 + (u - 0.5) * 0.279,
        -0.174 + (0.5 - s * (u - 0.5)) * 0.126 + v * 0.012,
        0.014,
      ]);
    }
    for (const [c, y, z] of [
      [tone(stock, 0.62), -0.019, 0.016],
      [mix(stock, paper, 0.51), 0, 0.021],
    ]) {
      sheet(c, 2, 1, (u, v) => [(u - 0.5) * 0.562, 0.181 - (1 - v) * (0.25 - abs(u - 0.5) * 0.448) + y, z]);
    }
    drum(seal, 0, -0.048, 0.036, 0.064, 0.024, 0.073, 10, PI / 2);
    drum(tone(seal, 1.32), 0, -0.048, 0.051, 0.047, 0.01, 0.041, 10, PI / 2);
    bar(light, 0, -0.048, 0.059, 0.039, 0.039, 0.008, 0, 0, PI / 4);
  }

  function inkwell() {
    turned(
      ink,
      0,
      0,
      0,
      [
        [0.093, 0],
        [0.126, 0.031],
        [0.114, 0.148],
        [0.071, 0.18],
        [0.068, 0.201],
        [0.087, 0.207],
        [0.088, 0.239],
        [0.054, 0.235],
        [0.051, 0.202],
      ],
      10,
    );
    drum(blue, 0, 0.079, 0, 0.124, 0.065, 0.13, 10);
    drum(gold, 0, 0.192, 0, 0.075, 0.025, 0.081);
    disc(0x120f30, 0, 0.221, 0, 0.06, 12);
    oval(mist, 0.055, 0.143, 0.1, 0.024, 0.016, 0.016);
    // Cut the vanes at different heights on either side of the nib.
    const shaft = (v) => [-0.32 * v + 0.091 * sin(PI * v), 0.215 + 0.77 * v, -0.088 * v];
    line(honey, 0.014, [0, 0.29, 0.6, 1].map(shaft));
    for (const s of sides) {
      sheet(
        (x, y, z, i) => mix(deep, s > 0 ? 0x38ccbd : 0x41a6c1, 0.17 + 0.052 * Math.floor(i / 3)),
        2,
        15,
        (u, v) => {
          const cut = Math.round(15 * v);
          const edge = (s < 0 ? [5, 11] : [3, 9, 13]).includes(cut) ? 0.42 : 1;
          const l = (s < 0 ? 1 - u : u) * edge * (0.005 + 0.123 * sin(PI * v) ** 0.68);
          const [x, y, z] = shaft(0.24 + 0.76 * v);
          return [x + l * (s * 0.91 - 0.213), y + l * (0.65 + 0.36 * s), z - l * 0.32];
        },
      );
    }
  }

  function cup() {
    turned(
      sea,
      0,
      0,
      0,
      [
        [0.058, 0],
        [0.146, 0.005],
        [0.218, 0.037],
        [0.211, 0.056],
        [0.182, 0.056],
        [0.131, 0.026],
        [0.03, 0.015],
      ],
      20,
    );
    drum(cream, 0, 0.034, 0, 0.199, 0.022, 0.15, 20);
    turned(
      paper,
      0,
      0,
      0,
      [
        [0.078, 0.04],
        [0.106, 0.06],
        [0.135, 0.13],
        [0.14, 0.23],
        [0.129, 0.237],
        [0.114, 0.218],
        [0.096, 0.161],
      ],
      16,
    );
    drum(sea, 0, 0.145, 0, 0.14, 0.033, 0.137, 16);
    turned(
      gold,
      0,
      0,
      0,
      [
        [0.141, 0.212],
        [0.143, 0.226],
        [0.134, 0.23],
      ],
      16,
    );
    disc(0x743323, 0, 0.212, 0, 0.12, 16);
    oval(0xd57e39, -0.046, 0.213, 0.014, 0.018, 0.004, 0.072, 0.3);
    oval(cream, 0.051, 0.214, -0.046, 0.034, 0.005, 0.009, -0.53);
    line(paper, 0.024, [
      [0.121, 0.2, 0],
      [0.207, 0.195, 0],
      [0.22, 0.137, 0],
      [0.185, 0.098, 0],
      [0.113, 0.092, 0],
    ]);
  }

  // Soft occlusion stays in the wood under each object when the field
  // renderer casts a much longer, sharper shadow towards the west.
  function pool(x, z, dx, dz) {
    return exp(-((x / dx) ** 2 + (z / dz) ** 2));
  }

  function stationery() {
    // The pages face the writer to the east. Lift the corner nearest
    // the ink pot away from the blotter.
    at(2.292, 0.85, 4.947, PI / 2 - 0.11, () => {
      slab(sea, 0, 0.018, 0, 0.645, 0.043, 0.811, 0.037);
      bar(blush, 0, 0.05, 0, 0.585, 0.033, 0.746);
      sheet(
        (x, y, z) => tone(paper, 0.96 + (y - 0.919) * 1.41),
        9,
        10,
        (u, v) => {
          const curl = max(0, u + v - 1.68);
          return [
            (u - 0.5) * 0.581 - curl * curl * 0.43,
            0.069 + curl * curl * 0.89,
            (0.5 - v) * 0.739 + curl * curl * 0.16,
          ];
        },
      );
      for (let j = 0; j < 5; j++) {
        const len = [0.186, 0.41, 0.38, 0.413, 0.24][j];
        sheet(blue, 10, 1, (u, v) => [
          u * len - 0.209,
          0.073,
          -0.212 + j * 0.083 - v * 0.016 + 0.008 * sin(28 * u + j),
        ]);
      }
      bar(red, 0.129, 0.075, 0.246, 0.126, 0.009, 0.046, 0.18);
    });
    at(2.041, 0.875, 4.027, -0.22, () => {
      bar(coral, 0, 0, 0, 0.679, 0.035, 0.452);
      bar(light, 0.02, 0.032, 0.001, 0.622, 0.028, 0.41, 0.076);
      at(0.031, 0.067, 0.039, 0.184, () => letter(mist, red), 1.03, -PI / 2);
    });
    at(1.846, 0.85, 4.547, -0.13, inkwell, 0.89);
    at(2.634, 0.85, 4.257, 0.69, cup);
  }

  // Both 2e2 chairs are passable. Tuck them into the eastern edge of the
  // solid 248/249/250/251 island so the writer and visitor have full tiles.
  function chair() {
    for (const s of sides) {
      for (const t of sides) {
        const x = 0.189 * t,
          z = 0.219 * s;
        line(
          russet,
          0.04,
          [
            [x * 1.16, 0, z * 1.157],
            [x, 0.24, z],
            [x, 0.465, z],
          ],
          4,
        );
        drum(maple, x * 1.157, 0.039, z * 1.15, 0.048, 0.062, 0.052, 8);
      }
    }
    slab(walnut, 0, 0.44, 0, 0.556, 0.109, 0.619, 0.114);
    slab(maple, 0, 0.486, 0, 0.565, 0.055, 0.637, 0.114);
    slab(coral, -0.014, 0.539, 0, 0.538, 0.125, 0.608, 0.121);
    slab(light, -0.014, 0.551, 0, 0.545, 0.017, 0.616, 0.12);
    oval(0xff8053, -0.014, 0.582, 0, 0.265, 0.063, 0.284);
    drum(red, 0.009, 0.642, 0, 0.044, 0.012, 0.047, 8);
    const bow = (v, h) => [0.247 + 0.051 * sin(PI * v), h + 0.206 * sin(PI * v), 0.258 * cos(PI * v)];
    line(
      russet,
      0.042,
      [
        [0.19, 0.472, 0.252],
        [0.229, 0.734, 0.26],
        ...[0, 0.25, 0.5, 0.75, 1].map((v) => bow(v, 0.897)),
        [0.229, 0.734, -0.26],
        [0.19, 0.472, -0.252],
      ],
      16,
    );
    for (const s of sides) {
      line(
        maple,
        0.029,
        [
          [0.206, 0.569, 0.139 * s],
          [0.242, 0.862, 0.116 * s],
          [0.293, 1.08, 0.087 * s],
        ],
        5,
      );
      oval(gold, 0.231, 0.782, s * 0.258, 0.054, 0.048, 0.054);
    }
    panel(oak, 0.257, 0.86, 0, 0.385, 0.129, 0.063, 0.062, PI / 2);
    panel(honey, 0.289, 0.86, 0, 0.309, 0.074, 0.026, 0.035, PI / 2);
  }

  function writingTable() {
    at(3.117, 0.01, 4.038, -0.056, chair);
    at(3.14, 0.01, 4.97, 0.078, chair);
    at(2.269, 0.01, 4.5, 0, () => {
      for (const s of sides)
        for (const t of sides) {
          const x = 0.493 * s,
            z = 0.713 * t;
          turned(
            russet,
            x,
            0,
            z,
            [
              [0.076, 0],
              [0.091, 0.037],
              [0.08, 0.084],
              [0.048, 0.137],
              [0.052, 0.276],
              [0.094, 0.394],
              [0.092, 0.463],
              [0.064, 0.509],
              [0.095, 0.578],
              [0.1, 0.678],
            ],
            10,
          );
          drum(maple, x, 0.472, z, 0.094, 0.049, 0.102, 10);
          drum(brass, x, 0.062, z, 0.094, 0.028, 0.089, 10);
        }
      slab(walnut, 0, 0.634, 0, 1.171, 0.145, 1.554, 0.077);
      panel(oak, 0, 0.615, 0.789, 0.806, 0.172, 0.064, 0.076);
      knob(0, 0.616, 0.827);
      slab(oak, 0, 0.725, 0, 1.374, 0.128, 1.797, 0.165);
      slab(honey, 0, 0.778, 0, 1.439, 0.087, 1.856, 0.149);
      slab(russet, 0, 0.811, 0, 1.308, 0.033, 1.718, 0.115);
      sheet(
        (x, y, z) => {
          const shade =
            0.54 * pool(x - 1.846, z - 4.547, 0.159, 0.153) +
            0.59 * pool(x - 2.634, z - 4.257, 0.213, 0.211) +
            0.63 * pool(x - 2.291, z - 4.947, 0.46, 0.368) +
            0.51 * pool(x - 2.041, z - 4.027, 0.391, 0.254);
          const grain = 0.026 * sin(z * 52 + 1.86 * x) + 0.032 * sin(z * 23 - 0.9 * x);
          return tone(0xffd877, 1.05 + grain - shade);
        },
        18,
        24,
        (u, v) => {
          const z = (1 - 2 * v) * 0.839,
            k = max(0, abs(z) - 0.738);
          return [(2 * u - 1) * (0.532 + sqrt(max(0, 0.101 ** 2 - k * k))), 0.84, z];
        },
      );
      for (const s of sides)
        for (const t of sides) bar(oak, 0.554 * s, 0.842, 0.743 * t, 0.066, 0.007, 0.066, PI / 4);
    });
    stationery();
    finish("Correspondence table · fresh ink, tea and tucked chairs");
  }

  // The hull, gunwale and stripe follow the same rising sheer line.
  function modelBoat() {
    slab(walnut, 0, 0.04, 0, 0.717, 0.08, 0.231);
    for (const s of sides) drum(brass, s * 0.215, 0.119, 0, 0.034, 0.133, 0.046, 8);
    for (const [y, h, w, lip, c] of [
      [0.148, 0.121, 0.636, 0.915, deep],
      [0.269, 0.033, 0.915, 0.976, paper],
      [0.302, 0.037, 0.976, 1.023, red],
    ]) {
      sheet(c, 20, 1, (u, v) => {
        const a = tau * u;
        return [
          (sin(a) * (w + (lip - w) * v)) / 2,
          y + h * v + 0.058 * sin(a) ** 2,
          0.114 * (w + (lip - w) * v) * cos(a),
        ];
      });
    }
    oval(oak, 0, 0.33, 0, 0.469, 0.027, 0.117);
    drum(russet, -0.028, 0.676, 0, 0.015, 0.744, 0.022, 8);
    // Rigging stays behind the cloth. The ochre boom follows the loose foot.
    for (const s of sides)
      line(
        walnut,
        0.009,
        [
          [-0.028, 0.993, 0],
          [s * 0.477, 0.378, 0],
        ],
        1,
      );
    line(
      brass,
      0.015,
      [
        [-0.028, 0.377, 0.008],
        [0.434, 0.41, 0.008],
      ],
      1,
    );
    sail(cream, 0.001, 0.379, 0.012, 0.411, 0.579, 0.094, coral);
    sail(mist, -0.052, 0.394, 0.014, -0.349, 0.442, 0.082);
    sheet(red, 5, 1, (u, v) => [
      u * 0.243 - 0.271,
      1.006 + 0.056 * (1 - u) + 0.107 * (v - 0.5) * (0.09 + u),
      0.034 * sin(6 * u),
    ]);
    oval(gold, -0.028, 1.064, 0, 0.032, 0.032, 0.032);
  }

  function albums(x, y, z, count) {
    const binding = [sea, coral, gold, blue, mist, wine];
    for (let i = 0; i < count; i++) {
      const h = 0.278 + 0.066 * sin(1 + i * 2.5),
        w = 0.082;
      const a = x + i * 0.088,
        front = z + 0.014 * sin(i);
      bar(binding[i], a, y + 0.5 * h, front - 0.11, w, h, 0.22);
      bar(cream, a, y + h, front - 0.117, w * 0.75, 0.005, 0.176);
      for (const b of [0.13, 0.75]) bar(light, a, y + h * b, front, w, 0.019, 0.008);
    }
  }

  function cabinet() {
    at(0.508, 0, 0.895, 0, () => {
      for (const s of sides)
        for (const t of sides)
          turned(
            walnut,
            s * 0.771,
            0,
            t * 0.293,
            [
              [0.077, 0],
              [0.097, 0.043],
              [0.063, 0.091],
              [0.111, 0.198],
            ],
            10,
          );
      slab(walnut, 0, 0.42, 0, 1.843, 0.553, 0.807);
      slab(oak, 0, 0.175, 0, 1.923, 0.14, 0.837);
      slab(maple, 0, 0.688, 0, 1.936, 0.091, 0.866);
      for (const s of sides) {
        panel(russet, 0.451 * s, 0.44, 0.407, 0.858, 0.372, 0.064);
        panel(oak, 0.451 * s, 0.44, 0.444, 0.757, 0.307, 0.038);
        panel(maple, 0.451 * s, 0.441, 0.465, 0.668, 0.227, 0.025);
        knob(0.155 * s, 0.461, 0.489);
        slab(russet, s * 0.875, 1.253, -0.021, 0.111, 1.151, 0.732, 0.047);
        bar(honey, s * 0.875, 1.268, 0.349, 0.03, 1.13, 0.022);
      }
      panel(ink, 0, 1.245, -0.314, 1.809, 1.098, 0.061);
      panel(deep, 0, 1.239, -0.107, 1.678, 1.037, 0.063);
      bar(walnut, 0, 1.244, 0.096, 0.067, 1.077, 0.456);
      for (const y of [0.725, 1.23]) {
        slab(oak, 0, y, 0.034, 1.735, 0.057, 0.564, 0.016);
        bar(honey, 0, y, 0.324, 1.707, 0.023, 0.017);
      }
      // Sliding panes. Keep the spines, letter bundles and the mail
      // displayed behind them visible in the compiler's opaque pass.
      for (const s of sides) {
        const z = 0.392 + 0.033 * s;
        for (const t of sides) {
          bar(russet, 0.418 * s + 0.392 * t, 1.253, z, 0.048, 1.02, 0.057);
          bar(russet, 0.418 * s, 1.253 + 0.479 * t, z, 0.812, 0.057, 0.058);
        }
        panel(brass, s * 0.093, 1.256, z + 0.04, 0.048, 0.223, 0.054, 0.034);
        for (let i = 0; i < 2; i++) {
          const x = 0.421 * s + 0.132 * s + 0.069 * i,
            y = 1.46 - s * 0.055;
          bar(i ? 0x92cddd : 0x72a2be, x, y, z, i ? 0.029 : 0.049, 0.235, 0.012, 0, 0, -0.617);
        }
      }
      at(-0.686, 0.758, 0.29, 0, () => albums(0, 0, 0, 6), 1.156);
      at(0.171, 1.262, 0.29, 0, () => albums(0, 0, 0, 5), 1.231);
      for (let j = 0; j < 3; j++) {
        const y = 0.819 + 0.118 * j;
        slab([sea, wine, maple][j], 0.414, y, 0.096, 0.593, 0.104, 0.369, 0.019, j * 0.048);
        bar(cream, 0.409, y, 0.113, 0.557, 0.067, 0.364, j * 0.048);
      }
      bar(coral, 0.409, 0.946, 0.309, 0.05, 0.336, 0.019);
      at(-0.426, 1.455, 0.164, 0, () => letter(cream, red), 1.064, -0.233, 0.087);
      bar(oak, -0.428, 1.315, 0.269, 0.691, 0.102, 0.048);
      slab(russet, 0, 1.788, 0, 1.887, 0.141, 0.822);
      slab(honey, 0, 1.856, 0, 1.937, 0.043, 0.869);
      slab(oak, 0, 1.925, 0, 1.958, 0.122, 0.909, 0.075);
      slab(maple, 0, 1.99, 0, 1.927, 0.052, 0.893);
      sheet(
        (x, y, z) =>
          tone(
            maple,
            1.04 +
              0.042 * sin(41 * z + x) -
              0.65 * pool(x + 0.016, z - 0.829, 0.235, 0.245) -
              0.58 * pool(x - 0.823, z - 0.934, 0.452, 0.195),
          ),
        17,
        8,
        (u, v) => [1.848 * (u - 0.5), 2.019, 0.801 * (0.5 - v)],
      );
      panel(walnut, 0, 1.837, 0.447, 0.426, 0.166, 0.036, 0.081);
      for (const s of sides) oval(gold, 0.078 * s, 1.835, 0.47, 0.071, 0.024, 0.019, 0, 0, 0.442 * s);
      oval(cream, 0, 1.85, 0.484, 0.029, 0.035, 0.022);
      at(0.315, 2.019, 0.039, -0.217, modelBoat, 0.945);
      growing(-0.524, 2.019, -0.066, 0.817, sea, 0xff7e55);
    });
    finish("Glazed cabinet · keepsake letters and model sloop");
  }

  function deskLamp() {
    drum(walnut, 0, 0.021, 0, 0.154, 0.042, 0.152, 16);
    turned(
      sea,
      0,
      0,
      0,
      [
        [0.152, 0.041],
        [0.14, 0.071],
        [0.085, 0.096],
        [0.154, 0.167],
        [0.139, 0.244],
        [0.066, 0.307],
        [0.052, 0.351],
      ],
      14,
    );
    drum(gold, 0, 0.419, 0, 0.043, 0.171, 0.045, 10);
    drum(brass, 0, 0.077, 0, 0.139, 0.025, 0.149, 16);
    oval(mist, 0.076, 0.244, 0.119, 0.019, 0.034, 0.011, 0.38, 0, -0.51);
    // Pleated silk with a scalloped lower hem.
    sheet(
      (x, y, z, i) => tone((i % 41) % 2 ? 0xffb449 : light, 1.21 + 0.22 * cos(9 * (x - 2.996))),
      40,
      3,
      (u, v) => {
        const a = u * tau,
          r = 0.314 - v * 0.153 + 0.012 * cos(20 * a);
        return [r * sin(a), 0.436 + v * 0.313 + 0.014 * cos(10 * a) * (1 - v), r * cos(a)];
      },
    );
    // Bound scallops and a turned enamel crown above the silk.
    sheet(sea, 40, 1, (u, v) => {
      const a = tau * u,
        r = 0.314 - 0.153 * 0.085 * v + 0.012 * cos(20 * a);
      return [r * sin(a), 0.436 + 0.313 * 0.085 * v + 0.014 * cos(10 * a) * (1 - 0.085 * v), r * cos(a)];
    });
    drum(honey, 0, 0.752, 0, 0.17, 0.022, 0.179, 20);
    disc(cream, 0, 0.764, 0, 0.148, 20);
    turned(
      sea,
      0,
      0,
      0,
      [
        [0.109, 0.759],
        [0.098, 0.787],
        [0.042, 0.807],
        [0.023, 0.817],
      ],
      16,
    );
    oval(gold, 0, 0.803, 0, 0.032, 0.062, 0.032);
    line(
      brass,
      0.008,
      [
        [0.184, 0.541, 0],
        [0.188, 0.38, 0],
        [0.19, 0.327, 0],
      ],
      3,
    );
    oval(red, 0.19, 0.315, 0, 0.024, 0.039, 0.024);
  }

  function stampChest() {
    at(2.489, 0, 0.878, 0, () => {
      for (const s of sides)
        for (const t of sides) drum(walnut, s * 0.766, 0.109, t * 0.287, 0.092, 0.206, 0.068, 8);
      slab(walnut, 0, 0.621, 0, 1.798, 0.962, 0.746, 0.074);
      for (const s of sides) {
        slab(oak, 0, 0.672 + 0.493 * s, 0, 1.892, 0.133, 0.843);
        bar(russet, 0.871 * s, 0.659, 0.361, 0.107, 0.872, 0.131);
      }
      slab(honey, 0, 1.241, 0, 1.924, 0.077, 0.898, 0.072);
      for (let j = 0; j < 3; j++) {
        const count = j === 2 ? 3 : 2,
          width = 1.617 / count;
        for (let i = 0; i < count; i++) {
          const x = (i + 0.5) * width - 0.8085,
            y = 0.393 + j * 0.28;
          const pull = j === 1 && i === 0 ? 0.045 : 0;
          panel(j === 0 ? oak : maple, x, y, 0.351 + pull, width - 0.027, 0.259, 0.151, 0.044);
          panel(j === 0 ? maple : honey, x, y, 0.431 + pull, width - 0.117, 0.183, 0.033, 0.035);
          panel(russet, x, y, 0.454 + pull, 0.216, 0.115, 0.028, 0.027);
          if (j === 2) {
            bar(cream, x, y + 0.014, 0.471, 0.166, 0.047, 0.012);
            bar(brass, x, y - 0.031, 0.486, 0.189, 0.031, 0.062);
          } else knob(x, y, 0.451 + pull);
        }
      }
      sheet(
        (x, y, z) => {
          const glow = pool(x - 2.996, z - 0.857, 0.424, 0.406);
          const shade =
            0.77 * pool(x - 2.096, z - 0.943, 0.503, 0.317) + 0.85 * pool(x - 2.996, z - 0.857, 0.176, 0.178);
          return tone(mix(honey, cream, 0.48 * glow), 1 + 0.284 * glow - shade);
        },
        18,
        9,
        (u, v) => [1.796 * (u - 0.5), 1.283, 0.796 * (0.5 - v)],
      );
      at(-0.393, 1.283, 0.065, 0.076, () => {
        slab(walnut, 0, 0.044, 0, 0.837, 0.088, 0.449);
        bar(oak, 0, 0.207, -0.176, 0.777, 0.298, 0.036);
        bar(russet, 0, 0.159, -0.052, 0.743, 0.179, 0.035);
        for (const s of sides) {
          bar(oak, s * 0.391, 0.149, 0, 0.057, 0.236, 0.394);
          at(
            0.116 * s,
            0.271 + s * 0.012,
            -0.035 - 0.087 * s,
            0,
            () => letter(s > 0 ? blush : paper, s > 0 ? sea : red),
            0.833,
            -0.147,
            -0.173 * s,
          );
        }
        panel(sea, 0, 0.143, 0.199, 0.823, 0.199, 0.061);
        bar(gold, 0, 0.229, 0.241, 0.784, 0.024, 0.009);
        panel(brass, 0, 0.137, 0.242, 0.216, 0.095, 0.032);
        bar(cream, 0, 0.137, 0.262, 0.16, 0.056, 0.011);
      });
      at(0.507, 1.283, -0.021, 0, deskLamp);
    });
    finish("Stamp drawers · letter rack and pleated lamp");
  }

  function postcards() {
    // A bowed cord holds three views, each pitched away from the wall.
    at(2.614, 2.515, 0.626, 0, () => {
      const sag = (x) => 0.201 * (x * x - 1);
      line(
        oak,
        0.013,
        [-1, -0.5, 0, 0.5, 1].map((x) => [x, sag(x), 0]),
      );
      for (const s of sides) {
        drum(brass, s, 0, -0.074, 0.018, 0.163, 0.018, 6, PI / 2);
        oval(gold, s, 0, 0, 0.045, 0.047, 0.04);
      }
      for (let j = 0; j < 3; j++) {
        const x = (j - 1) * 0.607;
        at(
          x,
          sag(x),
          0.032,
          0,
          () => {
            bar(paper, 0, -0.194, 0, 0.521, 0.378, 0.022);
            const sky = [0x8ddde3, 0xff9870, 0x70c6e5][j];
            bar(sky, 0, -0.172, 0.014, 0.468, 0.269, 0.009);
            drum(light, j === 1 ? -0.136 : 0.131, -0.135, 0.025, 0.063, 0.009, 0.063, 14, PI / 2);
            for (let i = 0; i < 2; i++) {
              const c = [
                [0x368678, 0x88ca48],
                [0x866590, blue],
                [sea, jade],
              ][j][i];
              sheet(c, 12, 1, (u, v) => {
                const rise = j === 2 ? 0.127 : 0.121 + 0.092 * sin(5 * u + 1.9 * j + 2 * i);
                return [0.468 * (u - 0.5), -0.306 + v * rise * (1 - i * 0.49), 0.034 + i * 0.008];
              });
            }
            if (j === 2) {
              bar(cream, -0.071, -0.157, 0.048, 0.027, 0.191, 0.007);
              bar(red, -0.064, -0.204, 0.056, 0.138, 0.033, 0.007);
            }
            bar(maple, 0, -0.016, 0.045, 0.052, 0.139, 0.058, 0, 0, 0.083);
            bar(brass, 0, -0.021, 0.078, 0.066, 0.023, 0.019);
          },
          1,
          -0.118,
          x * 0.247,
        );
      }
    });
    finish("Postcard line · grove, sunset and bay");
  }

  function lighthouse() {
    // A miniature harbour built in relief inside the gilt frame.
    at(6.785, 1.948, 0.596, 0, () => {
      panel(walnut, 0, 0, -0.021, 1.141, 1.348, 0.139, 0.111);
      panel(maple, 0, 0, 0.036, 1.068, 1.269, 0.071, 0.092);
      panel(light, 0, 0, 0.073, 0.961, 1.149, 0.033, 0.069);
      sheet(
        (x, y) => mix(0xffe5a3, 0x48b9eb, min(1, max(0, (y - 1.71) * 1.29))),
        1,
        6,
        (u, v) => [0.869 * (u - 0.5), v - 0.5, 0.093],
      );
      drum(cream, 0.201, 0.221, 0.104, 0.142, 0.014, 0.142, 22, PI / 2);
      for (const [x, y, size] of [
        [-0.321, 0.27, 0.081],
        [0.046, 0.16, 0.069],
        [0.31, 0.146, 0.056],
      ]) {
        line(
          blue,
          0.009,
          [
            [x - size, y, 0.128],
            [x - size * 0.47, y, 0.128],
            [x, y - 0.039, 0.128],
            [x + size * 0.47, y, 0.128],
            [x + size, y + 0.021, 0.128],
          ],
          6,
        );
      }
      for (let i = 0; i < 4; i++) {
        sheet([0x4fa2a1, 0x347ab2, 0x34b8bb, 0x4ed6c1][i], 18, 1, (u, v) => {
          const level = 0.443 - 0.09 * i + (i ? 0.023 : 0.071) * cos(u * (i ? 12 : 5) + i);
          return [0.869 * (u - 0.5), -0.5 + v * level, 0.124 + i * 0.01];
        });
      }
      for (const [x, y, w] of [
        [0.199, -0.177, 0.19],
        [0.093, -0.381, 0.185],
        [0.303, -0.327, 0.093],
      ])
        oval(mist, x, y, 0.164, w * 0.5, 0.011, 0.007);
      oval(deep, -0.164, -0.209, 0.168, 0.262, 0.11, 0.042);
      oval(0x72aa3c, -0.173, -0.148, 0.172, 0.229, 0.058, 0.042);
      for (let j = 0; j < 3; j++)
        drum(
          j % 2 ? red : paper,
          -0.151,
          -0.058 + 0.109 * j,
          0.186,
          0.09 - 0.013 * j,
          0.11,
          0.103 - 0.013 * j,
          12,
        );
      drum(ink, -0.151, 0.217, 0.186, 0.101, 0.029, 0.092, 12);
      drum(gold, -0.151, 0.268, 0.186, 0.067, 0.092, 0.067, 10);
      drum(red, -0.151, 0.349, 0.186, 0.017, 0.099, 0.115, 10);
    });
    finish("Framed miniature · the harbour light");
  }

  function clock() {
    // Stripes of a life ring surround a recessed brass ship's clock.
    at(8.523, 1.917, -0.391, 0, () => {
      for (const [r, z, c] of [
        [0.562, 0.017, walnut],
        [0.541, 0.078, brass],
        [0.489, 0.109, deep],
        [0.397, 0.151, gold],
        [0.363, 0.179, cream],
      ])
        drum(c, 0, 0, z, r, 0.079, r + 0.008, 36, PI / 2);
      for (let j = 0; j < 8; j++) {
        sheet(j % 2 ? paper : red, 6, 5, (u, v) => {
          const a = (tau * (j + u)) / 8 + PI / 8,
            r = 0.515 - v * 0.117;
          return [r * cos(a), r * sin(a), 0.151 + 0.056 * sin(PI * v)];
        });
      }
      for (let j = 0; j < 12; j++) {
        const a = (j * tau) / 12;
        bar(
          deep,
          0.309 * sin(a),
          0.309 * cos(a),
          0.224,
          j % 3 ? 0.021 : 0.041,
          j % 3 ? 0.032 : 0.066,
          0.011,
          0,
          0,
          -a,
        );
      }
      for (const [angle, len, thick] of [
        [-0.977, 0.193, 0.044],
        [0.922, 0.258, 0.027],
      ])
        bar(ink, len * 0.5 * sin(angle), len * 0.5 * cos(angle), 0.241, thick, len, 0.022, 0, 0, -angle);
      drum(red, 0, 0, 0.258, 0.045, 0.02, 0.051, 12, PI / 2);
    });
  }

  function windowLight() {
    // Graduated plaster between the two picture rails, with amber spill
    // behind the lamp and cooler shade around the curtain folds.
    sheet(
      (x, y) => {
        const lamp = pool(x - 2.996, y - 1.726, 0.649, 0.604);
        const sky = pool(x - 5, y - 1.747, 1.273, 0.946);
        const shade =
          0.36 * pool(x - 0.51, y - 1.681, 1.252, 0.584) + 0.23 * pool(x - 6.787, y - 1.917, 0.758, 0.856);
        const plaster = mix(0xffd399, 0xfff6ce, lamp + sky * 0.721);
        return tone(plaster, 0.884 + 0.594 * lamp + 0.496 * sky - shade);
      },
      42,
      11,
      (u, v) => [-0.579 + 8.076 * u, 1.164 + 1.607 * v, 0.489],
    );

    const pots = [
      [3.852, 1.094, 0.867, sea, red],
      [4.275, 1.251, 0.493, russet],
      [6.965, 1.043, 1.036, 0xd85536, light],
      [6.371, 1.187, 0.674, cream, coral],
    ];
    sheet(
      (x, y, z) => {
        const stripe = x + 0.44 * (z - 1) - 5;
        const sun = pool(stripe, z - 1.283, 1.05, 0.535) * (1 - 0.73 * exp(-85 * stripe * stripe));
        let shade = 0;
        for (const [u, v, size] of pots) shade += 0.719 * pool(x - u, z - v, 0.27 * size, 0.268 * size);
        return tone(mix(0xffcc71, cream, sun), 0.976 + 0.212 * sun - shade);
      },
      42,
      9,
      (u, v) => [5.5 + 3.994 * (u - 0.5), 0.891, 0.948 * (0.5 - v) + 0.98],
    );
    for (const [x, z, scale, c, petals] of pots) growing(x, 0.891, z, scale, c, petals);
    for (let j = 0; j < 2; j++) {
      const x = j ? 7.09 : 3.858;
      line(
        0x367441,
        0.013,
        [
          [x, 1.176, 1.098],
          [x + 0.041, 1.014, 1.423],
          [x - 0.017, 0.856, 1.531],
          [x + 0.022, 0.673, 1.532],
        ],
        7,
      );
      for (let i = 0; i < 6; i++) {
        const s = i % 2 ? 1 : -1;
        leaf(
          i % 3 ? 0x6dbc42 : 0x9dcd48,
          x,
          1.042 - 0.063 * i,
          1.442 + 0.017 * i,
          s * 1.964,
          0.167 - 0.012 * i,
          -0.093,
          0.044,
          0.069,
        );
      }
    }
    finish("Afternoon window · painted sill and trailing flowers");
  }

  function citrus() {
    treePot(8, 2, 0.936, cream, 0xff6731);
    treePot(9, 2, 0.977, cream, gold);
    // Keep the south-east corner low enough to see the runner at (9,7).
    treePot(9, 8, 0.777, sea, coral);
    for (const [x, y, z] of [
      [8.141, 1.198, 2.307],
      [8.832, 1.253, 2.307],
      [9.111, 1.346, 2.213],
    ])
      bloom(paper, x, y, z, 0.091);
    finish("Citrus alcove · ship’s clock and dwarf trees");
  }

  rug();
  writingTable();
  cabinet();
  stampChest();
  postcards();
  lighthouse();
  windowLight();
  clock();
  citrus();
}
