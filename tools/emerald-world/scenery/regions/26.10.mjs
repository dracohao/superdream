// Southern Island • the spring. The two scripted actors and their visibility
// remain live. Only the fixed interaction stone belongs to the garden.
import { garden } from "./southern.mjs";
import { noise, tau } from "../natureKit.mjs";
export const name = "Southern Island Interior";
export const actors = { 1: 0, 2: 0 };
export const shore = {
  kind: "lake",
  depth: 1.57,
  bank: () => () => false,
  water: (map) => (x, z) => map.behavior(x, z) === 0x16,
  beyond: () => false,
  keep: () => true,
};

export default function spring(brush, water) {
  const { map, path, tree } = brush;
  const { abs, sin, cos, hypot, round } = Math;
  const {
    at,
    point,
    tri,
    quad,
    finish,
    mix,
    rand,
    turn,
    stone,
    ridge,
    fan,
    orchid,
    drift,
    bank,
    elder,
    bower,
    trail,
  } = garden(brush);
  const [{ x, z }] = map.signs;
  const exit = (map.warps[0].x + map.warps[1].x) / 2,
    e = map.warps[0].z;
  const mouth = [
    [exit, e + 5],
    [exit, e + 0.5],
    [exit, e - 1.23],
    [x, e - 2.25],
  ];
  path(mouth, 0.65);
  trail(mouth, 0.65);
  path(
    [
      [x, z + 0.49],
      [x, z - 0.25],
    ],
    0.62,
  );

  // A grove of overhanging old trees forms an uneven bowl rather than a wall.
  // The flight from the north stays clear between the two bowed limbs.
  for (const [u, v, k] of [
    [6.15, 5.4, 1.25],
    [9.33, 4.77, 1.19],
    [17.83, 4.42, 1.21],
    [20.51, 7.75, 1.37],
    [5.94, 10.2, 1.17],
    [20.91, 11.5, 1.11],
    [5.7, 14.12, 1.26],
    [21.47, 15.1, 1.31],
    [8.22, 18.03, 1.08],
    [18.79, 17.91, 1.09],
    [10.22, 20.67, 1.02],
    [17.5, 21.37, 1.02],
  ])
    elder(u, v, k);
  bower(9.33, 4.77, 1, 1.1);
  bower(17.83, 4.42, -1, 1.2);
  for (const [a, b, k] of [
    [13, 2.4, 0.87],
    [15.1, 2.12, 1.45],
    [10.92, 1.2, 1.94],
    [13, -2.2, 1.58],
    [18.8, 1.4, 1.73],
    [8.16, 1.7, 1.7],
    [7.55, 7.8, 0.71],
    [20.18, 9.42, 0.71],
    [6.45, 12.34, 0.69],
    [19.86, 14.04, 0.69],
    [7.31, 16.51, 0.74],
    [19.6, 16.12, 0.72],
    [10.91, 19.1, 0.56],
    [16.84, 19.1, 0.65],
  ])
    tree(a, b, k);
  for (let side of [-1, 1])
    for (let i = 0; i < 6; i++)
      tree(x + side * rand(9.4, 10.7), 1.5 + i * 3.56 + rand(-0.9, 0.9), rand(1.22, 1.8));

  // Let the trail disappear between the trees south of the warp. Branches
  // overhead belong well beyond the two playable steps either side of it.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const a = exit + side * (1.8 + 0.25 * i),
        b = e + 1.42 + 1.13 * i;
      at(a, b);
      bank(a, b, 0.89, true);
      drift(a - side * 0.52, 0.04, b, 0.43, true);
      if (i % 2) tree(a + side * 0.68, b, 0.86);
    }
  }
  // A continuous low screen around the playable margin, broken by
  // fluted boulders. Leave the narrow return and its two approaches clear.
  for (let j = 3; j < 21; j++)
    for (let i = 4; i < 23; i++) {
      if ((j > e && abs(i - exit) < 2.1) || !map.solid(i, j) || (i === x && j === z)) continue;
      const edge = [
        [-1, 0],
        [0, 1],
        [1, 0],
        [0, -1],
      ].some(([a, b]) => !map.solid(i + a, j + b));
      if (!edge && rand() < 0.65) continue;
      const a = i + rand(-0.16, 0.16),
        b = j + rand(-0.17, 0.17);
      const k = edge ? rand(0.55, 0.86) : rand(0.94, 1.44);
      at(a, b);
      if (edge && sin(i * 0.48 + j * 1.22) > 0.21) {
        const height = k * rand(0.76, 1.27);
        stone(a, -0.06, b, k, height, k * 0.76, 0x52575d, 0x87a650);
        fan(a, height - 0.1, b, 0.38, 9, 0x456c38, 0xcfe87d);
      } else bank(a, b, k, edge);
      if (edge && rand() < 0.43) drift(i - 0.27, 0.015, j + 0.33, 0.52, true);
    }

  // The inscription faces south. Three rings of weathered schist carry
  // a single inset of green glass. Its shape repeats in the lotus petals.
  at(x, z);
  stone(x, 0, z, 0.489, 0.166, 0.434, 0x524e46, 0x729449);
  stone(x, 0.114, z, 0.407, 0.194, 0.352, 0x6a6357, 0xa9aa76);
  const rows = [
    [-0.393, 0.194, 0.181],
    [-0.353, 0.684, 0.167],
    [-0.209, 0.848, 0.129],
    [0.098, 0.902, 0.101],
    [0.323, 0.766, 0.13],
    [0.382, 0.172, 0.194],
  ];
  const front = rows.map(([a, y, d]) => point(x + a, y, z + d, mix(0x716259, 0xe7cf99, y)));
  const back = rows.map(([a, y]) => point(x + a * 0.91, y - 0.038, z - 0.23, 0x877f67));
  const face = point(x, 0.45, z + 0.224, 0xbcae85);
  for (let i = 0; i < 6; i++) {
    const j = (i + 1) % 6;
    tri(front[j], front[i], face);
    quad(front[j], back[j], back[i], front[i]);
  }
  for (let i = 2; i < 6; i++) tri(back[0], back[i], back[i - 1]);
  for (const [k, d, c] of [
    [1, 0.227, 0x574844],
    [0.89, 0.231, 0xfde19b],
    [0.73, 0.235, 0x226764],
    [0.47, 0.24, 0x6aeac7],
  ]) {
    const a = point(x, 0.54 + 0.228 * k, z + d, c);
    point(x + 0.13 * k, 0.54, z + d, c, 0.91);
    point(x, 0.54 - 0.228 * k, z + d, c, 0.64);
    point(x - 0.13 * k, 0.54, z + d, c, 1.12);
    quad(a, a + 3, a + 2, a + 1);
  }
  for (let j = 0; j < 13; j++) {
    const t = (j * tau) / 13;
    fan(x + 0.373 * cos(t), 0.094, z + 0.285 * sin(t), rand(0.127, 0.237), 7, 0x366c4a, 0xb9e453);
  }
  drift(x - 0.208, 0.153, z - 0.084, 0.27, true);
  fan(x + 0.17, 0.806, z - 0.085, 0.187, 9);

  // Split lily leaves have curved veins, an underside and a thin sunlit
  // lip. The footprint stays shallow enough to walk through every inlet.
  const y = water.waterline + 0.021;
  function pad(a, b, r, angle, open) {
    at(a, b);
    const p = point(a, y + 0.009, b, 0x42874d);
    for (let i = 0; i <= 14; i++) {
      const q = angle + (i * (tau - 0.43)) / 14;
      const k = r * (1 + 0.052 * sin(5 * q + angle));
      const h = y + 0.014 + 0.017 * sin(2 * q) + 0.008 * cos(3 * q);
      const u = cos(q) * k,
        v = sin(q) * k;
      const j = point(a + 0.92 * u, h, b + 0.92 * v, 0x7cb643, i % 2 ? 0.9 : 1.08);
      point(a + u, h + 0.009, b + v, 0xcfe27c);
      if (i) {
        tri(p, j, j - 2);
        quad(j - 2, j, j + 1, j - 1);
      }
    }
    if (open) orchid(a, y + 0.052, b, r * 0.64, 0xffcee7);
  }
  for (const [a, b] of [
    [10.1, 9.54],
    [14.86, 9.28],
    [15.89, 12.43],
    [11.98, 14.47],
    [9.99, 12.71],
  ]) {
    for (let i = 0; i < 7; i++) {
      const t = turn(),
        d = i === 0 ? 0 : rand(0.32, 0.76),
        u = a + d * cos(t),
        v = b + d * sin(t);
      if (water.out(u, v) > 0.08) pad(u, v, i === 0 ? 0.216 : rand(0.073, 0.18), t, i === 0);
    }
  }
  // Half-sunk shingle breaks up the edge of the spring. Sedge and iris
  // flowers grow in loose groups on the outer bank only.
  for (const ring of water.outline(0))
    for (const [u, v] of ring.points) {
      const shade = noise(u * 0.9, v * 0.9, 4);
      at(u, v);
      if (rand() < 0.42) {
        const k = rand(0.044, 0.166);
        stone(u, y - 0.029, v, k, k * 0.65, k * 0.72, 0x525260, 0xb8a788);
      }
      if (rand() < 0.57) fan(u, y, v, rand(0.109, 0.176), 6, 0x347340, 0xc5de66);
      if (hypot(u - x, v - z) < 2.075 || shade < -0.04 || rand() < 0.39) continue;
      fan(u, y, v, rand(0.149, 0.282), 10, 0x226741, 0xc1dd59);
      if (rand() < 0.28) orchid(u, 0.178, v, 0.087, 0xe0cbff);
    }
  for (let i = 0; i < 32; i++) {
    const a = x + rand(-4.85, 4.85),
      b = z + rand(-4.5, 5.3);
    if (abs(a - x) < 1.36 || map.solid(round(a), round(b)) || water.out(a, b) > -0.41) continue;
    at(a, b);
    drift(a, 0, b, rand(0.29, 0.54), i % 3 !== 0);
  }
  // Chiselled way stones and scatterings of blossom under the deep shade.
  for (const [a, b] of [
    [9.11, 6.83],
    [16.27, 6.12],
    [17.03, 6.45],
    [19.2, 11.8],
  ]) {
    if (!map.solid(round(a), round(b))) continue;
    at(a, b);
    stone(a, 0, b, 0.55, 1.32, 0.59, 0x765a55, 0xa4ad56);
    for (let i = 0; i < 5; i++) drift(a + rand(-0.58, 0.58), 0, b + rand(0.35, 0.91), rand(0.26, 0.45), true);
    fan(a, 1.21, b, 0.43, 15);
  }
  for (let i = 0; i < 94; i++) {
    const a = x + rand(-5.1, 5.1),
      b = z + rand(-4, 5.3);
    if (map.solid(round(a), round(b)) || water.out(a, b) > -0.27 || abs(a - x) < 1.04) continue;
    at(a, b);
    const r = rand(0.042, 0.084);
    orchid(a, 0.108, b, r, i % 2 ? 0xffe78b : 0xfffff8);
    fan(a, 0, b, 0.14, 4, 0x478441, 0xbbdf58);
  }
  ridge();
  finish();
}
