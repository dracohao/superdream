import upstairs from "./upstairs.mjs";

export const name = "Petalburg City Pokémon Center 2F";
export const indoor = true;
export const actors = { 1: 4, 2: 4, 3: 4, 4: 2 };

export default function petalburg(brush) {
  upstairs(brush, {
    style: "pond",
    enamel: 0x117d90,
    lining: 0x6be1cc,
    bloom: 0xff8291,
    roof: 0xc83c45,
    floor: [0xffe7af, 0xf7e9b5, 0xffe8b5, 0xfbe1aa],
    sky: [0xfcf9be, 0x96ecda, 0x51bdda],
    sun: 10.54,
    clouds: [
      [1.77, 1.431, 1.375],
      [4.684, 1.259, 0.762],
      [9.223, 1.333, 0.626],
      [12.914, 1.348, 0.72],
    ],
    landscape: pond,
    trim: awning,
  });
}

function awning({ rail, stroke, dial, at, arc, face, oval }) {
  // Curved copper eyebrows with a small droplet suspended at each joint.
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const x = 6.5 + s * (2.112 + 2.07 * i);
      at(
        x,
        0.35,
        0.609,
        () => {
          for (const [c, r, w] of [
            [0x126877, 1.696, 0.32],
            [0x61dac9, 1.749, 0.12],
            [0xffdc79, 1.956, 0.06],
          ])
            arc(c, 0, c === 0x126877 ? 0 : 0.008, 0, r, r + w, Math.PI - 0.578, 1.156, 22);
        },
        0,
        Math.PI / 2,
      );
      const u = x + s * 1.021;
      face(0xffd46a, u, 1.909, 0.583, 0.118, 0.473, 0.183, 0.058);
      oval(0x52d4cf, u, 1.627, 0.605, 0.119, 0.174, 0.11);
      oval(0xc3fff5, u - 0.032, 1.663, 0.701, 0.04, 0.067, 0.036);
    }
  }
  // Undo the gallery pitch and set the origin on the plaster at y=1.36, z=1.16.
  at(
    0,
    0,
    0,
    () =>
      at(0, -0.707, 0.198, () => {
        // Glazed letter trough with overlapping correspondence and rolled ends.
        at(1.236, 0, 0, () => {
          face(0x155664, 0, -0.053, 0.064, 1.946, 0.823, 0.157, 0.18);
          for (const [x, y, height, angle, paper] of [
            [-0.59, -0.007, 0.65, 0.15, 0xffcf8e],
            [-0.08, -0.046, 0.58, -0.11, 0xfff7d5],
            [0.47, -0.006, 0.68, -0.215, 0xfba9a2],
          ]) {
            at(
              x,
              y,
              0.218 + 0.099 * x,
              () => {
                rail(paper, 0, 0, 0, 0.543, height, 0.042);
                rail(0x43868c, -0.037, 0.15, 0.026, 0.339, 0.041, 0.019);
                rail(0xb78367, -0.091, 0.066, 0.026, 0.231, 0.026, 0.018);
              },
              0,
              0,
              angle,
            );
          }
          rail(0x164858, 0, -0.4, 0.208, 1.844, 0.099, 0.368);
          face(0x199c99, 0, -0.243, 0.352, 1.89, 0.361, 0.115, 0.144);
          rail(0xffcf71, 0, -0.091, 0.416, 1.824, 0.053, 0.057);
          for (const s of [-1, 1]) {
            rail(0x1c7178, s * 0.91, -0.138, 0.232, 0.103, 0.466, 0.356);
            dial(0xffac53, s * 0.91, 0.044, 0.419, 0.091, 0.061, 10);
          }
        });

        // A water-lily fan in the same curved copper trim as the canopy.
        at(10.67, -0.296, 0, () => {
          face(0x135c66, 0, 0.297, 0.063, 1.71, 0.744, 0.142, 0.316);
          for (const s of [-1, 1]) {
            oval(0x67c99c, s * 0.441, 0.186, 0.151, 0.328, 0.12, 0.063);
            stroke(0xffd16e, s * 0.285, 0.119, 0.207, s * 0.369, 0.104, 0.036, 0.043);
          }
          for (const i of [-2, 2, -1, 1, 0])
            at(
              0,
              0.09,
              0.245 - 0.044 * Math.abs(i),
              () => oval(i ? 0xff838d : 0xffdfbd, 0, 0.248, 0, 0.127, 0.283, 0.069),
              0,
              0,
              i * 0.522,
            );
          oval(0xffbd3d, 0, 0.106, 0.291, 0.147, 0.093, 0.065);
          face(0x228d94, 0, -0.012, 0.168, 1.841, 0.175, 0.368, 0.083);
          rail(0x7fe3c7, 0, 0.033, 0.354, 1.708, 0.042, 0.034);
        });
      }),
    0,
    0.494,
  );
}

// The long vermilion bridge is reflected in broken strips of turquoise.
function pond({ at, ridge, oval, rail, arc, stroke, random }) {
  ridge(0x47a89a, 0.27, [
    [-0.71, 0.944],
    [0.52, 1.371],
    [2.38, 0.77],
    [3.9, 1.107],
    [6.328, 0.773],
    [7.927, 0.882],
    [9.261, 1.112],
    [10.47, 0.853],
    [12.37, 1.289],
    [13.71, 1.13],
  ]);
  for (let i = 0; i <= 24; i++) {
    const x = -0.369 + 0.573 * i,
      y = 0.76 + random() * 0.136;
    oval(i % 2 ? 0x258176 : 0x5da742, x, y, 0.288, 0.362, 0.186 + random() * 0.211, 0.033);
  }
  ridge(
    0x26b6be,
    0.327,
    [
      [-0.71, 0.764],
      [13.71, 0.764],
    ],
    0.024,
  );
  for (let i = 0; i < 57; i++)
    rail(
      i % 4 ? 0x95eacf : 0xffebaa,
      -0.416 + random() * 13.832,
      0.145 + random() * 0.571,
      0.345,
      0.101 + random() * 0.441,
      0.024,
      0.014,
    );
  for (const x of [2, 7.785]) {
    at(
      x,
      -1.668,
      0.392,
      () => {
        arc(0x784147, 0, 0, 0, 2.551, 2.714, Math.PI - 0.456, 0.912, 25);
        arc(0xe64037, 0, 0.033, 0, 2.934, 3.012, Math.PI - 0.476, 0.952, 25);
        arc(0xffb740, 0, 0.033, 0, 2.774, 2.812, Math.PI - 0.468, 0.936, 25);
      },
      0,
      Math.PI / 2,
    );
    for (let j = -4; j <= 4; j++) {
      const u = x + j * 0.291,
        y = 1.338 - j * j * 0.0152;
      rail(0xbd3239, u, y - 0.157, 0.45, 0.065, 0.436, 0.068);
      oval(0xffd148, u, y + 0.069, 0.458, 0.053, 0.057, 0.051);
      rail(0x27777f, u, 0.495 + 0.054 * Math.abs(j), 0.379, 0.182, 0.036, 0.019);
    }
  }
  for (const x of [-0.2, 4.976, 11.856, 13.284]) {
    stroke(0x724238, x, 0.584, 0.378, 0.14, 0.681, 0.122);
    for (let i = -3; i <= 3; i++) {
      const u = x + 0.048 + i * 0.132;
      const y = 1.364 - 0.037 * i * i;
      oval(i % 2 ? 0x61b539 : 0x98cf3e, u, y, 0.426, 0.148, 0.34, 0.088);
      oval(0x78af32, u + 0.067, y - 0.187, 0.459, 0.063, 0.258, 0.053);
    }
  }
  for (let i = 0; i < 12; i++) {
    const x = -0.212 + 1.186 * i,
      y = 0.215 + random() * 0.104;
    oval(0x309863, x, y, 0.454, 0.358, 0.092, 0.093);
    for (let j = -1; j <= 1; j++) {
      const u = x + j * 0.064;
      oval(j ? 0xff6e99 : 0xffc2b9, u, y + (j ? 0.097 : 0.126), 0.487, 0.085, 0.119, 0.051);
    }
  }
}
