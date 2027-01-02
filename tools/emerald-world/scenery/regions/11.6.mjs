import upstairs from "./upstairs.mjs";

export const name = "Rustboro City Pokémon Center 2F";
export const indoor = true;
export const actors = { 1: 4, 2: 4, 3: 4, 4: 2 };

export default function rustboro(brush) {
  upstairs(brush, {
    style: "skyline",
    enamel: 0x405e91,
    lining: 0x8ccdec,
    bloom: 0xffad38,
    roof: 0xb43b32,
    floor: [0xffd6a1, 0xfbd8aa, 0xffdfa9, 0xffdaa4],
    sky: [0xffdb84, 0xffae79, 0xcf7384],
    sun: 4.144,
    clouds: [
      [0.611, 1.478, 0.821],
      [2.775, 1.247, 0.655],
      [8.641, 1.431, 0.842],
      [12.482, 1.391, 1.098],
    ],
    landscape: skyline,
    trim: clockwork,
  });
}

function clockwork({ stroke, at, rail, dial, arc }) {
  for (const s of [-1, 1]) {
    // A stepped stone pediment flanked by exposed brass wheels.
    for (let i = 0; i < 3; i++) {
      const w = 2.03 - 0.409 * i,
        x = 6.5 + s * (7.416 - w / 2);
      rail(0x3c5179, x, 2.089 + i * 0.143, 0.321, w, 0.171, 0.706);
      rail(0xffbb53, x, 2.158 + i * 0.143, 0.329, w + 0.039, 0.054, 0.717);
    }
    const edge = 6.5 + s * 6.867;
    dial(0x343450, edge, 1.933, 0.62, 0.54, 0.198, 28);
    at(
      edge,
      1.933,
      0.727,
      () => {
        arc(0xffb53e, 0, 0, 0, 0.279, 0.389, 0, Math.PI * 2, 30);
        for (let i = 0; i < 12; i++)
          at(
            0,
            0,
            0,
            () => {
              rail(0xffbf56, 0, 0.006, 0.416, 0.119, 0.042, 0.116);
              if (!(i % 2)) rail(0xe59033, 0, -0.002, 0.169, 0.061, 0.027, 0.246);
            },
            (i * Math.PI) / 6,
          );
      },
      0,
      Math.PI / 2,
    );
    dial(0xf8dc89, edge, 1.933, 0.759, 0.134, 0.079, 8);
    dial(0x98502f, edge, 1.933, 0.807, 0.069, 0.04, 6);
  }
  // Undo the gallery pitch and set the origin on the plaster at y=1.36, z=1.16.
  at(
    0,
    0,
    0,
    () =>
      at(0, -0.707, 0.198, () => {
        // Mantel clock with stepped shoulders and a brass bezel.
        at(1.26, -0.024, 0, () => {
          for (const s of [-1, 1]) {
            rail(0x663539, s * 0.633, -0.111, 0.112, 0.603, 0.563, 0.248);
            rail(0x42577e, s * 0.613, -0.089, 0.245, 0.482, 0.421, 0.063);
            rail(0xf8b450, s * 0.626, 0.168, 0.157, 0.689, 0.072, 0.339);
            rail(0xd2753d, s * 0.501, 0.276, 0.127, 0.476, 0.146, 0.274);
            at(
              s * 0.697,
              -0.076,
              0.287,
              () => rail(0xffc05e, 0, 0, 0, 0.142, 0.142, 0.04),
              0,
              0,
              Math.PI / 4,
            );
          }
          rail(0x63333a, 0, -0.396, 0.161, 2.087, 0.145, 0.36);
          rail(0xffb447, 0, -0.424, 0.344, 2.032, 0.044, 0.028);
          dial(0x303952, 0, 0.05, 0.157, 0.493, 0.35, 24);
          dial(0xe68d31, 0, 0.05, 0.328, 0.441, 0.085, 24);
          dial(0xffeaaa, 0, 0.05, 0.371, 0.368, 0.052, 24);
          for (const s of [-1, 1]) {
            rail(0xa95839, 0, 0.05 + s * 0.311, 0.405, 0.041, 0.071, 0.025);
            rail(0xa95839, s * 0.311, 0.05, 0.405, 0.071, 0.041, 0.025);
          }
          stroke(0x32344e, 0, 0.05, 0.409, -0.171, 0.094, 0.062, 0.032);
          stroke(0x32344e, 0, 0.05, 0.415, 0.152, 0.207, 0.042, 0.037);
          dial(0xcb472c, 0, 0.05, 0.439, 0.061, 0.045, 10);
        });

        // Walnut card index. Recessed blue fronts with hooded brass label pulls.
        at(10.637, 0, 0, () => {
          rail(0x66363b, 0, 0, 0.088, 1.801, 0.914, 0.204);
          for (const y of [-0.441, 0.441]) rail(0xc26d39, 0, y, 0.151, 1.924, 0.088, 0.33);
          for (const x of [-0.56, 0, 0.56])
            for (const y of [-0.19, 0.19]) {
              rail(y > 0 ? 0x536f9a : 0x374973, x, y, 0.219, 0.511, 0.334, 0.092);
              rail(0xffba51, x, y, 0.279, 0.281, 0.155, 0.048);
              rail(0xffedd1, x, y, 0.306, 0.208, 0.089, 0.023);
              rail(0xc97332, x, y + 0.069, 0.323, 0.291, 0.042, 0.089);
            }
        });
      }),
    0,
    0.494,
  );
}

// Distant rooftops, twin clock faces and the stone arches of the city.
function skyline({ ridge, oval, dial, stroke, rail, random }) {
  ridge(0xbb6874, 0.264, [
    [-0.71, 0.751],
    [1.361, 1.284],
    [3.51, 0.553],
    [5.233, 1.122],
    [6.176, 0.912],
    [8.321, 1.15],
    [10, 0.53],
    [12.078, 1.161],
    [13.71, 0.732],
  ]);
  for (let i = 0; i < 25; i++) {
    const x = -0.427 + i * 0.577,
      h = 0.679 + random() * 0.646;
    rail(i % 3 ? 0x89607e : 0x755270, x, h / 2, 0.301, 0.516, h, 0.05);
    rail(0x524e71, x, h, 0.319, 0.567, 0.071, 0.05);
    for (let j = -1; j <= 1; j++)
      rail(j === 0 ? 0xffaf53 : 0xffda7a, x + j * 0.144, h - 0.173, 0.333, 0.076, 0.136, 0.025);
  }
  for (const x of [1.563, 10.144]) {
    rail(0xc9643d, x, 0.746, 0.361, 0.803, 1.344, 0.093);
    for (const s of [-1, 1]) {
      rail(0xffb95e, x + s * 0.374, 0.892, 0.423, 0.078, 1.137, 0.05);
      rail(0x454464, x + s * 0.205, 0.631, 0.423, 0.118, 0.35, 0.051);
    }
    ridge(
      0x35496d,
      0.463,
      [
        [x - 0.562, 1.463],
        [x, 1.82],
        [x + 0.562, 1.463],
      ],
      1.383,
    );
    rail(0xffb132, x, 1.409, 0.48, 1.079, 0.064, 0.038);
    dial(0x324460, x, 1.109, 0.467, 0.259, 0.079, 24);
    dial(0xffec99, x, 1.109, 0.513, 0.208, 0.032, 24);
    stroke(0x562e43, x, 1.109, 0.547, 0.098, 0.056, 0.046);
    stroke(0x562e43, x, 1.109, 0.547, -0.093, 0.127, 0.043);
  }
  for (let i = 0; i < 15; i++) {
    const x = -0.16 + i * 0.947;
    rail(0x8f6371, x, 0.247, 0.524, 0.942, 0.431, 0.068);
    oval(0x343650, x, 0.178, 0.562, 0.329, 0.239, 0.053);
    rail(0x343650, x, 0.115, 0.568, 0.623, 0.187, 0.042);
    rail(0xe79656, x, 0.464, 0.569, 0.913, 0.069, 0.079);
    if (i % 3 === 0) {
      rail(0x353752, x, 0.592, 0.591, 0.045, 0.267, 0.052);
      oval(0xffda76, x, 0.747, 0.601, 0.091, 0.103, 0.072);
    }
  }
}
