import upstairs from "./upstairs.mjs";

export const name = "Oldale Town Pokémon Center 2F";
export const indoor = true;
export const actors = { 1: 4, 2: 4, 3: 4, 4: 2 };

export default function oldale(brush) {
  upstairs(brush, {
    style: "orchard",
    enamel: 0x298774,
    lining: 0x99d570,
    bloom: 0xffedab,
    roof: 0xda4730,
    floor: [0xffdd98, 0xffd491, 0xffdfa3, 0xfed99a],
    sky: [0xfff6c5, 0x9eeddc, 0x62cde7],
    sun: 2.106,
    clouds: [
      [0.3, 1.34, 0.677],
      [3.69, 1.397, 0.761],
      [8.37, 1.135, 0.857],
      [11.6, 1.412, 1.128],
    ],
    landscape: orchard,
    trim: arbor,
  });
}

// Orchard morning. Overlapping ridges, pitched red roofs and a windmill
// rise behind the foreground row of fruit trees.
function orchard({ ridge, oval, rail, stroke, dial, random }) {
  ridge(0x52ac89, 0.274, [
    [-0.71, 0.79],
    [0.65, 1.26],
    [1.6, 0.67],
    [3, 1.11],
    [5, 0.61],
    [6.9, 1.11],
    [8.9, 0.742],
    [10.7, 1.304],
    [12, 0.888],
    [13.71, 1.18],
  ]);
  ridge(0x89bb40, 0.289, [
    [-0.71, 0.78],
    [0.35, 0.86],
    [2, 0.49],
    [3.3, 0.93],
    [5.3, 0.4],
    [6.3, 0.537],
    [8.3, 0.95],
    [9.82, 0.42],
    [11.6, 0.68],
    [13.71, 0.61],
  ]);
  for (const [x, y, w] of [
    [1.559, 0.292, 1.22],
    [4.77, 0.309, 0.868],
    [8.267, 0.267, 0.89],
    [11.797, 0.262, 1.249],
  ]) {
    rail(0xffe5a3, x, y + 0.253, 0.335, w * 0.86, 0.571, 0.063);
    ridge(
      0xe4482f,
      0.379,
      [
        [x - w / 2, y + 0.563],
        [x, y + 0.94],
        [x + w / 2, y + 0.563],
      ],
      y + 0.482,
    );
    dial(0x285661, x, y + 0.652, 0.402, 0.096, 0.042, 10);
    rail(0xb15a35, x, y + 0.16, 0.389, 0.198, 0.343, 0.058);
    for (const s of [-1, 1]) rail(0x3a8e96, x + w * s * 0.246, y + 0.269, 0.391, 0.172, 0.193, 0.052);
  }
  const mill = 9.718;
  ridge(0xffcf79, 0.346, [
    [mill - 0.266, 0.2],
    [mill - 0.102, 1.301],
    [mill + 0.102, 1.301],
    [mill + 0.266, 0.2],
  ]);
  for (let i = 0; i < 4; i++) {
    const a = 0.504 + (i * Math.PI) / 2,
      u = Math.cos(a),
      v = Math.sin(a);
    stroke(0x864633, mill, 1.215, 0.377, 0.543 * u, 0.543 * v, 0.046);
    stroke(0xfff9de, mill + 0.188 * u, 1.215 + 0.188 * v, 0.412, 0.388 * u, 0.388 * v, 0.113);
  }
  dial(0xe64f2c, mill, 1.215, 0.441, 0.111, 0.061);
  for (let i = 0; i < 23; i++) {
    const x = -0.319 + i * 0.614,
      h = 0.27 + random() * 0.213;
    oval(0x377947, x, 0.232, 0.396, 0.409, h * 0.65, 0.132);
    oval(0x8bbb36, x + 0.069, 0.321, 0.431, 0.367, h * 0.72, 0.136);
  }
  for (const x of [0.122, 0.711, 2.844, 3.526, 5.59, 6.163, 7.329, 8.943, 10.719, 12.632, 13.214]) {
    const h = 0.058 + random() * 0.51;
    rail(0x763930, x, 0.442, 0.52, 0.105, 0.853, 0.071);
    for (let j = -1; j <= 1; j++) {
      const u = x + j * 0.201,
        v = 0.781 + h * 0.67 - Math.abs(j) * 0.191;
      oval(j ? 0x549936 : 0x97cb31, u, v, 0.539, 0.262, 0.293, 0.101);
      oval(j ? 0xe94429 : 0xff9738, u + 0.026, v, 0.636, 0.065, 0.076, 0.058);
    }
  }
}

function arbor({ rail, face, dial, oval, at, stroke, spray, flower, blade, random }) {
  for (const s of [-1, 1]) {
    const end = 6.5 + s * 7.113;
    stroke(0x95452b, end, 1.21, 0.596, -0.739 * s, 0.749, 0.144, 0.168);
    for (let j = 0; j < 6; j++) {
      const x = end - s * 0.39 * j;
      at(x, 2.118, 0.349, () => {
        spray(0, 0, 0, 0.497, 0.291 + random() * 0.16, 12);
        if (j % 2 === 0) flower(0, 0.224, 0.198, 0.172);
      });
    }
    for (let j = 0; j < 8; j++)
      blade(j % 2 ? 0x85c838 : 0x449847, end, 2.183 - 0.117 * j, 0.653, j * 2.4, 0.201, 0.143, -0.259, 0.049);
  }
  // Undo the gallery pitch and set the origin on the plaster at y=1.36, z=1.16.
  at(
    0,
    0,
    0,
    () =>
      at(0, -0.707, 0.198, () => {
        // A pine sorting case over the parcel end. The shelf noses lap the stiles.
        at(1.23, 0, 0, () => {
          rail(0x612f29, 0, 0, 0.037, 2.04, 0.95, 0.1);
          for (const x of [-0.97, -0.31, 0.35, 0.97]) rail(0xb85f30, x, 0, 0.142, 0.088, 0.976, 0.214);
          for (const y of [-0.45, -0.012, 0.452]) {
            rail(0x89422b, 0, y, 0.171, y > 0 ? 2.21 : 2.11, 0.086, 0.351);
            rail(0xffb855, 0, y + 0.014, 0.346, 2.08, 0.041, 0.027);
          }
          for (const [x, y, h, c] of [
            [-0.64, 0.031, 0.306, 0x409986],
            [0.01, -0.407, 0.235, 0xe07943],
            [0.66, 0.031, 0.26, 0xd49348],
            [-0.64, -0.407, 0.18, 0xffdfa1],
          ]) {
            rail(c, x, y + h / 2, 0.203, 0.458, h, 0.208);
            rail(0xffedb7, x - 0.054, y + h / 2, 0.208, 0.062, h + 0.012, 0.223);
          }
          for (const x of [0.012, 0.65]) {
            const y = x < 0.1 ? 0.187 : -0.251;
            rail(0xffebbf, x, y, 0.172, 0.472, 0.316, 0.078);
            for (const s of [-1, 1]) stroke(0xc87c41, x, y, 0.218, s * 0.22, 0.134, 0.028);
            dial(0xc7442b, x, y, 0.238, 0.061, 0.036, 8);
          }
        });

        // Carved fruit and leaves above a lipped display ledge.
        at(10.68, 0, 0, () => {
          face(0x794030, 0, 0, 0.052, 1.71, 0.84, 0.132, 0.21);
          face(0x266756, 0, 0, 0.123, 1.59, 0.71, 0.076, 0.18);
          for (const s of [-1, 1]) {
            stroke(0xffbf57, 0, -0.07, 0.175, s * 0.64, 0.134, 0.046, 0.045);
            at(s * 0.444, 0.133, 0.19, () => oval(0xadd657, 0, 0, 0, 0.21, 0.086, 0.067), 0, 0, s * 0.37);
            oval(s < 0 ? 0xe34d29 : 0xff9336, s * 0.149, -0.044, 0.231, 0.174, 0.189, 0.121);
            oval(0xffdb88, s * 0.149 - 0.045, 0.035, 0.333, 0.045, 0.041, 0.022, 6);
          }
          rail(0xac5431, 0, -0.399, 0.17, 1.89, 0.111, 0.353);
          rail(0xffbd56, 0, -0.36, 0.344, 1.84, 0.041, 0.035);
        });
      }),
    0,
    0.494,
  );
}
