import { Color, Float32BufferAttribute, PlaneGeometry } from "three";
import { sculpt } from "../../brush/brush.mjs";
import { craft, noise, tau, ink, jade, brass, gold, ivory, wood } from "./craft.mjs";
import { garden } from "./garden.mjs";
import { facilities } from "./facilities.mjs";

const reef = new Set([336, 337, 344, 345, 346, 347, 356, 357, 364, 365]);
const greens = new Set([1, 4, 5, 6, 7, 14, 15, 22, 23, 29, 198, 199, 206, 224]);
const bank = new Set([112, 114, 115, 116, 117, 120, 121, 122, 123, 124, 125, 137, 159, 169, 175, 224]);
const paving = 0xead6b1,
  honey = 0xe4b17b,
  mist = 0xa6cebc,
  grass = 0x85ba46;
const { cos, sin, floor, abs, min, max } = Math;

export function paint(reading, scene) {
  const { width, height, cells, actors, exits } = reading;
  const west = reading.id === "26.4",
    offset = west ? 0 : 56;
  if (!west && reading.id !== "26.14") throw Error("Unexpected Frontier map " + reading.id);
  scene.name = "Battle Frontier Outside " + (west ? "West" : "East");
  scene.userData.indoor = false;
  const art = craft(scene),
    gardenArt = garden(art);
  const { plate, oval, beam, point, quad, tri, badge, field } = art;
  const { tree, turf, flowers, spray, rock, crown } = gardenArt;
  const used = facilities(west, art, gardenArt);
  // Long beds are one piece, with a continuous coping and a recessed
  // soil line. Keep the aisles through the exhibition gardens open.
  function bed(x, z, w, d) {
    for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) used.add((z + j) * 128 + x + i);
    const a = x + (w - 1) / 2,
      b = z + (d - 1) / 2;
    plate(a, 0, b, w - 0.06, 0.34, d - 0.06, 0xc68a56, 0.25, ink);
    plate(a, 0.34, b, w, 0.086, d, ivory, 0.25);
    plate(a, 0.426, b, w - 0.18, 0.022, d - 0.18, 0x325444, 0.22);
    for (let j = 0; j < d; j++)
      for (let i = 0; i < w; i++) {
        const u = x + i,
          v = z + j,
          t = noise(u, v);
        gardenArt.bounds(u, v, [i === w - 1, i === 0, j === d - 1, j === 0]);
        if (w > 1 && d > 1 && i % 3 === 0 && j === 1) tree(u, v, 1.04 + t * 0.42);
        else if (w > 1 && d > 1 && j === 1) crown(u, 0.83, v, 0.71, true);
        const drift = 0.27 * (noise(u + 1, v) - 0.5);
        if (j >= 2 && d > 4 && t > 0.54) crown(u, 0.69, v, 0.55, true);
        spray(u - 0.16 + drift, 0.44, v - 0.14, 0.55 + 0.24 * t, 10, t > 0.65);
        flowers(u + 0.17, 0.46, v + drift, 0.39 + 0.17 * t);
      }
  }
  if (west) {
    bed(7, 40, 2, 4);
    bed(14, 40, 2, 4);
    bed(17, 45, 5, 3);
    bed(31, 45, 9, 3);
  } else {
    bed(15, 34, 5, 6);
    bed(18, 43, 9, 3);
    bed(33, 25, 1, 6);
    bed(45, 25, 1, 6);
  }
  gardenArt.bounds();
  const clear = new Set([...actors, ...exits].map(({ x, z }) => z * 128 + x));
  for (const { x, z } of exits) clear.add((z + 1) * 128 + x);
  const grid = cells.map((cell, i) => {
    const x = i % width,
      z = floor(i / width),
      n = Number(cell.key.split("/")[1]);
    // The tops of flags are upper-layer tiles projected over the sea.
    const flag = west
      ? (z <= 2 || z === 63 || z === 64) && [966, 967, 974, 975].includes(n)
      : (z === 2 || z === 3) && [1002, 1003, 1010, 1011].includes(n);
    const sea = cell.behavior === 19 || cell.behavior === 21 || reef.has(n) || flag || (!west && n === 193);
    const blocked = cell.collision && !clear.has(z * 128 + x);
    let c = paving;
    if (greens.has(n) || bank.has(n) || n === 3) c = grass;
    if (n >= 256 && n < 299) c = 0xe7c28e;
    if (west && n >= 616 && n <= 635) c = honey;
    if (!west && n >= 949 && n <= 977) c = mist;
    if (!west && z >= 34 && z <= 41 && x >= 38 && x <= 40) c = honey;
    const stepping = west ? n === 516 : z === 58 && x >= 40 && x <= 45;
    if (stepping) c = grass;
    if (!west && z === 57 && abs(x - 45) <= 1) c = paving;
    if ((west && z === 18 && abs(x - 19) <= 1) || (!west && x >= 15 && x <= 19 && z >= 16 && z <= 22))
      c = paving;
    if (!west && z === 33 && x === 39) c = honey;

    if (west && x >= 10 && z >= 65 && !sea) c = 0xc88c5e;
    return { n, sea, c, blocked, stepping, occupied: used.has(z * 128 + x) };
  });
  const at = (x, z) => (x >= 0 && x < width ? grid[z * width + x] : undefined);
  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];

  // Extend the sea only past the outside shore. Both painters end on
  // exactly the same half-tile at the internal cut.
  function lagoon(u, v) {
    const t = 0.42 + 0.18 * sin(u * 0.87 + v * 1.7) + 0.14 * cos(v * 2.4 - u * 0.32) + 0.2 * noise(u, v);
    return new Color(0x147995).lerp(new Color(0x5fdac2), t);
  }
  field(1);
  for (let z = -32; z < height + 21; z++)
    for (let x = west ? -20 : 0; x < width + (west ? 0 : 20); x++) {
      if (x >= 0 && x < width && z >= 0 && z < height) continue;
      const p = (u, v) => point(u - 0.5, -0.06, v - 0.5, lagoon(u + offset - 0.5, v - 0.5).getHex());
      quad(p(x, z), p(x, z + 1), p(x + 1, z + 1), p(x + 1, z));
    }
  field(0);
  function water(x, z, count) {
    const g = new PlaneGeometry(count, 1, count * 2, 2).rotateX(-Math.PI / 2);
    const rgb = [];
    for (let i = 0; i < g.attributes.position.count; i++) {
      const u = x + (i % (count * 2 + 1)) / 2 - 0.5,
        v = z + floor(i / (count * 2 + 1)) * 0.5 - 0.5;

      const coast = [floor(u), Math.ceil(u)].some((a) =>
        [floor(v), Math.ceil(v)].some((b) => at(a, b) && !at(a, b).sea),
      );
      rgb.push(
        ...lagoon(u + offset, v)
          .lerp(new Color(0x68e7bc), coast ? 0.67 : 0)
          .toArray(),
      );
    }
    g.setAttribute("color", new Float32BufferAttribute(rgb, 3));
    sculpt(scene, g, 0xffffff, x + (count - 1) / 2, -0.06, z, 1);
  }
  function shoal(x, z, n, t) {
    if (reef.has(n)) {
      const u = x - 0.28 + t * 0.52,
        v = z - 0.29 + 0.54 * noise(z, x),
        r = 0.39 + 0.42 * noise(x + z, z);
      oval(
        u,
        v,
        r * 1.37,
        r * 1.12,
        [
          [-0.055, 1, 0x4db8b0],
          [-0.055, 0.78, 0x277e88],
        ],
        10,
      );
      rock(u, -0.131, v, r, 0.29 + t * 0.48, true);
      rock(u + 0.28, -0.109, v + 0.33, 0.33, 0.31, true);
      if (t > 0.48) spray(u, 0.11, v - 0.14, 0.33, 7);
    }
    if (!west && n >= 179 && n <= 193) {
      // Continuous spillway. Vary the width and length of the lighter
      // water threads along the lip and scatter broken crests at the toe.
      field(1);
      const p = (u, v, c, g) => point(u, -0.043, v, c, g);
      for (let i = 0; i < 4; i++) {
        const u = x - 0.5 + 0.25 * i;
        const flow = (a, v) => {
          const k = noise(a, 22),
            s = v - 63.5;
          const crest = Math.exp(-8 * (s - 0.53 - 0.28 * k) ** 2);
          const foam = Math.exp(-4 * (s - 3.17 - 0.35 * k) ** 2);
          const color = lagoon(a + offset, v)
            .lerp(new Color(0x268eaf), min(1, s * 2, (4 - s) * 1.5))
            .lerp(new Color(0x8ee7d5), crest * 0.66)
            .lerp(new Color(0xddfff3), foam * 0.88 * min(1, (4 - s) * 2.6));
          return p(
            a,
            v,
            color.getHex(),
            1 + min(1, s * 2, (4 - s) * 2) * (-0.22 + 0.32 * k + 0.12 * sin(11 * a + v)),
          );
        };
        for (let j = 0; j < 4; j++) {
          const v = z - 0.5 + 0.25 * j;
          quad(flow(u, v), flow(u, v + 0.25), flow(u + 0.25, v + 0.25), flow(u + 0.25, v));
        }
      }
      for (let i = 0; i < 6; i++) {
        const a = x - 0.46 + 0.916 * noise(i + x, z);
        const b = z - 0.43 + 0.83 * noise(i, x);
        const l = (z === 67 ? 0.061 : 0.24) * noise(b, a);
        const w = z === 67 ? 0.071 : 0.018;
        quad(
          point(a - w, -0.034, b, 0x8cddcf),
          point(a, -0.034, b + l, 0x64c7c5),
          point(a + w, -0.034, b, 0x9ee4d8),
          point(a, -0.034, b - l, 0xc7f5de),
        );
      }
      field(0);
      return;
    }
    if (t < 0.56 || reef.has(n)) {
      const u = x + t - 0.4,
        v = z + 0.29 * sin(x * 4 + z),
        s = 0.08 + 0.24 * noise(z, x);
      field(1);
      quad(
        point(u - s, -0.052, v, 0x79d9cc),
        point(u, -0.052, v + 0.03, 0x92e5cd),
        point(u + s, -0.052, v, 0x67caba),
        point(u + 0.04, -0.052, v - 0.012, 0x6fceca),
      );
      field(0);
    }
  }
  // Continuous joints and warm, slightly worn limestone, with a narrow
  // cool occlusion band along the feet of walls and planting.
  function ground(x, z, cell, t) {
    const { c } = cell;
    const grassland = c === grass,
      deck = c === 0xc88c5e;
    const rim = dirs.map(([u, v]) => at(x + u, z + v));
    const edges = rim.map((b) => b && (b.blocked || (b.c === grass && c !== grass)));
    field(1);
    function p(u, v, col, gain = 1, y = 0) {
      const ao =
        (edges[0] ? max(0, u * 2) : 0) +
        (edges[1] ? max(0, -u * 2) : 0) +
        (edges[2] ? max(0, v * 2) : 0) +
        (edges[3] ? max(0, -v * 2) : 0);
      const shade =
        c === grass
          ? 0.81 + 0.12 * sin((x + offset + u) * 1.36 + z + v) + 0.1 * cos((z + v) * 2.24 - x - u) - 0.14 * ao
          : (1 - min(0.59, 0.38 * ao)) * (0.98 + 0.047 * sin((x + offset + u) * 1.25 + (z + v) * 0.65));
      return point(x + u, y, z + v, col, gain * shade);
    }
    function panel(a, b, l, r, col, g, y) {
      quad(
        p(a, l, col, g, y),
        p(a, r, col, g * 0.92, y),
        p(b, r, col, g * 0.97, y),
        p(b, l, col, g * 1.04, y),
      );
    }
    panel(-0.5, 0.5, -0.5, 0.5, grassland ? c : deck ? wood : 0xb19072, 1, 0);
    if (!grassland) {
      const rows = deck ? 4 : 2;
      for (let j = 0; j < rows; j++) {
        const l = j / rows - 0.49,
          r = (j + 1) / rows - 0.507;
        const cut = deck ? 1 : noise(x, z + j) * 0.23 - 0.11;
        const bounds = j === 1 && !deck ? [-0.494, cut, 0.494] : [-0.494, 0.494];
        for (let k = 1; k < bounds.length; k++) {
          const a = bounds[k - 1] + 0.004,
            b = bounds[k] - 0.004,
            g = 0.89 + 0.14 * noise(x + j, z + k);
          panel(a, b, l, r, c, g, 0.006);
          panel(a, b, l, l + 0.015, c, g * 1.15, 0.009);
        }
      }
      for (let i = 0; i < 4; i++) {
        const u = noise(x + i, z) - 0.45,
          v = noise(z - i, x) - 0.45,
          s = 0.012 + 0.041 * noise(u, v);
        tri(p(u - s, v, c, 0.72, 0.012), p(u, v + s * 0.58, c, 0.83, 0.012), p(u + s, v, c, 0.91, 0.012));
      }
      if (!deck)
        rim.forEach((b, i) => {
          if (!b || (b.c !== grass && !b.blocked) || cell.blocked) return;
          const [u, v] = dirs[i];
          for (const [d, s, col] of [
            [0.415, 0.16, 0xbb8655],
            [0.396, 0.086, ivory],
          ]) {
            panel(
              u * d - (u ? s : 1) / 2,
              u * d + (u ? s : 1) / 2,
              v * d - (v ? s : 1) / 2,
              v * d + (v ? s : 1) / 2,
              col,
              1,
              0.014 + i * 0.003 + (s < 0.1 ? 0.002 : 0),
            );
          }
        });
    }
    field(0);
    if (grassland && !cell.occupied && !cell.stepping && !(west && z === 26 && abs(x - 26) <= 2)) {
      turf(x, z, cell.blocked || edges.some(Boolean));
      if (!cell.blocked && t > 0.78 && !clear.has(z * 128 + x))
        flowers(x + 0.3 * sin(z), 0.01, z + 0.33 * cos(x), 0.19);
    }
    if (cell.stepping) {
      plate(x, 0.016, z, 0.94, 0.016, 0.91, 0xd9bb8c, 0.15);
      plate(x, 0.032, z, 0.81, 0.008, 0.78, 0xeed9b4, 0.14);
    }
    for (let i = 0; i < 4; i++)
      if (rim[i]?.sea) {
        const [u, v] = dirs[i];
        plate(x + 0.46 * u, -0.14, z + 0.46 * v, u ? 0.12 : 1, 0.156, v ? 0.12 : 1, 0xd4ae76, 0, 0x236363);
      }
  }
  function standard(x, z) {
    oval(
      x,
      z,
      0.18,
      0.18,
      [
        [0, 1.34, ink],
        [0.22, 1.34, brass],
        [0.36, 0.47, ink],
        [2.51, 0.28, brass],
        [2.56, 0.58, gold],
        [2.74, 0.03, brass],
      ],
      10,
    );
    let prev;
    for (let i = 0; i <= 7; i++) {
      const a = i / 7,
        u = x + 0.04 + a * 1.2,
        v = z + 0.21 * sin(a * 6),
        h = 2.47 - 0.13 * sin(a * 4);
      const row = [0, 0.088, 0.51, 0.6].map((dy, j) =>
        point(
          u,
          h - dy + (j >= 2 ? 0.16 * a : 0),
          v,
          j === 1 || j === 2 ? ((x + z) % 2 ? 0xe14a31 : 0x156889) : gold,
          0.79 + 0.2 * sin(a * 8),
        ),
      );
      if (prev) for (let j = 0; j < 3; j++) quad(prev[j], prev[j + 1], row[j + 1], row[j]);
      prev = row;
    }
    flowers(x - 0.28, 0, z + 0.07, 0.41);
  }
  function lamp(x, z, h = 1.85) {
    oval(
      x,
      z,
      0.15,
      0.15,
      [
        [0, 1.57, ink],
        [0.23, 1.46, jade],
        [0.32, 0.76, gold],
        [h - 0.44, 0.48, ink],
        [h - 0.36, 1.37, brass],
        [h - 0.32, 1.19, 0xffab45],
        [h, 1.34, ivory],
        [h + 0.06, 1.65, ink],
        [h + 0.22, 0.47, jade],
        [h + 0.34, 0.21, gold],
      ],
      8,
    );
    for (const k of [-1, 1])
      beam([x + 0.13 * k, h - 0.34, z + 0.1], [x + 0.145 * k, h, z + 0.11], 0.026, ink);
  }
  function sign(x, z) {
    for (const i of [-1, 1]) plate(x + i * 0.31, 0, z, 0.08, 0.89, 0.1, wood);
    plate(x, 0.44, z, 1, 0.66, 0.14, brass, 0.05, wood);
    plate(x, 0.49, z + 0.08, 0.92, 0.56, 0.05, ink);
    badge(x, 0.77, z + 0.12, 0.208, jade);
    plate(x, 1.09, z, 1.09, 0.1, 0.32, jade, 0.05, ink);
    flowers(x - 0.39, 0, z + 0.17, 0.21);
  }
  function planting(x, z, n, t) {
    if (n === 3) {
      sign(x, z);
      return;
    }
    if (n === 135 || n === 142) {
      // One-way drop below Artisan Cave.
      plate(x, 0, z, 1, 0.16, 0.63, 0xcba273, 0.014, 0x765042);
      plate(x, 0.16, z - 0.08, 1, 0.072, 0.54, 0x9cbb43, 0.04);
      for (let i = -2; i <= 2; i++) spray(x + i * 0.19, 0.15, z - 0.11, 0.17, 5, true);
      return;
    }
    if (reef.has(n)) return;
    if ([22, 23, 198, 199, 206].includes(n)) {
      if (t > 0.59) tree(x + t * 0.28 - 0.17, z, 0.71 + 0.39 * noise(z, x));
      else {
        crown(x + 0.29 * t - 0.15, 0.36 + t * 0.39, z + 0.16 * sin(x), 0.52 + t * 0.39, t > 0.34);
        flowers(x + 0.18, 0.24, z + 0.32, 0.34);
      }
      return;
    }
    if (bank.has(n)) {
      const shore = dirs.some(([u, v]) => at(x + u, z + v)?.sea);
      const h = (shore ? 0.42 : 0.32) + 0.19 * sin(x * 0.79 + z * 0.93) + 0.21 * t;
      const u = x + 0.39 * t - 0.18,
        v = z + 0.21 * cos(z * x);
      if (shore || t > 0.62) rock(u, -0.12, v, 0.59 + 0.27 * t, h + 0.14);
      if (shore) rock(x + 0.29, -0.12, z + 0.26, 0.48, h * 0.78);
      if (!shore && t > 0.77 && at(x, z - 1)?.blocked && at(x, z + 1)?.blocked) tree(u, v, 0.9 + t * 0.27);
      else if (!shore || t < 0.3) crown(u, 0.26 + h * 0.44, v, 0.52 + 0.19 * t, t > 0.42);
      if (t < 0.81) spray(x - 0.24, shore ? h * 0.71 : 0.13, z + 0.16, 0.56 + 0.12 * t, 9, t > 0.38);
      if (t > 0.54) flowers(x - 0.34, h * 0.45, z + 0.33, 0.37);
      return;
    }
    // Piers and the little flag standards occupy the anchor tile only.
    if ((west && [973, 982, 983].includes(n)) || (!west && n === 1017 && z === 4)) {
      standard(x, z);
      return;
    }
    if ((west && [1013, 1021].includes(n)) || (!west && [1021, 945].includes(n))) {
      lamp(x, z, 2.18);
      spray(x, 0.01, z, 0.56, 11);
      flowers(x - 0.22, 0.06, z + 0.19, 0.42);
      return;
    }
    if (west && z >= 68) {
      if (z === 68 && [10, 13, 16, 18, 21, 24, 27, 30].includes(x)) {
        oval(
          x,
          z,
          0.19,
          0.19,
          [
            [0, 1, ink],
            [0.58, 0.8, wood],
            [0.61, 1, brass],
            [0.72, 1, ink],
          ],
          12,
        );
        if (x !== 18 && x < 30) {
          const d = x === 16 ? 2 : 3;
          beam([x, 0.58, z], [x + d / 2, 0.31, z], 0.05, 0xc89962);
          beam([x + d / 2, 0.31, z], [x + d, 0.58, z], 0.05, 0xc89962);
        }
      }
      return;
    }
    const along = at(x - 1, z)?.blocked || at(x + 1, z)?.blocked;
    const w = along ? 1 : 0.63,
      d = along ? 0.64 : 1;
    plate(x, 0, z, w, 0.32, d, 0xc49262, 0.06, 0x645366);
    plate(x, 0.32, z, w + 0.013, 0.086, d + 0.016, ivory, 0.05);
    plate(x, 0.407, z, w * 0.84, 0.026, d * 0.84, 0x375d3e, 0.075);
    spray(x - 0.19, 0.43, z - 0.04, 0.52, 9, t > 0.52);
    if (t > 0.33) flowers(x + 0.17, 0.45, z + 0.09, 0.435);
    else spray(x + 0.21, 0.43, z + 0.09, 0.49, 9, t > 0.2);
  }
  function avenue(x, z, len, half) {
    field(1);
    for (const k of [-1, 1]) {
      const a = x + k * half;
      for (let i = 0; i < len; i++) {
        const v = z + i;
        for (const [dx, w, c] of [
          [0, 0.33, 0xae7550],
          [0, 0.276, 0x488585],
          [0.226, 0.038, brass],
          [-0.226, 0.038, brass],
        ]) {
          plate(a + dx, w === 0.33 ? 0.028 : 0.031, v, w, 0, 1, c, 0);
        }
        const p = (u, d, c) => point(a + u, 0.035, v + d, c);
        quad(p(-0.105, 0, ivory), p(0, 0.17, gold), p(0.105, 0, ivory), p(0, -0.17, gold));
      }
    }
    field(0);
  }
  function medallion(x, z, r, c) {
    field(1);
    for (const [a, b, col] of [
      [1, 0.97, brass],
      [0.97, 0.93, ivory],
      [0.93, 0.84, c],
      [0.84, 0.821, gold],
      [0.821, 0.79, ivory],
      [0.79, 0.01, c],
    ]) {
      oval(
        x,
        z,
        r,
        r,
        [
          [0.027, a, col],
          [0.027, b, col],
        ],
        64,
        b === 0.01,
      );
    }
    for (let i = 0; i < 48; i++) {
      const p = (a, s) =>
        point(x + r * s * cos((a * tau) / 48), 0.031, z + r * s * sin((a * tau) / 48), ivory);
      quad(p(i - 0.29, 0.883), p(i, 0.85), p(i + 0.29, 0.883), p(i, 0.924));
    }
    for (let i = 0; i < 16; i++) {
      const p = (a, s, col) =>
        point(x + r * s * cos((a * tau) / 16), 0.032, z + r * s * sin((a * tau) / 16), col);
      quad(
        p(i - 0.49, 0.31, brass),
        p(i, 0.17, ivory),
        p(i + 0.49, 0.31, brass),
        p(i, i % 2 ? 0.52 : 0.72, ivory),
      );
    }
    oval(
      x,
      z,
      r,
      r,
      [
        [0.039, 0.29, brass],
        [0.039, 0.26, gold],
      ],
      32,
    );
    oval(
      x,
      z,
      r,
      r,
      [
        [0.043, 0.235, ivory],
        [0.043, 0.22, ivory],
      ],
      32,
    );
    oval(
      x,
      z,
      r,
      r,
      [
        [0.047, 0.19, c],
        [0.047, 0.17, c],
      ],
      32,
    );
    field(0);
  }
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      const cell = at(x, z),
        t = noise(x + offset, z);
      if (cell.blocked)
        gardenArt.bounds(
          x,
          z,
          dirs.map(
            ([u, v]) =>
              !at(x + u, z + v)?.blocked ||
              !at(x + u + v, z + v + u)?.blocked ||
              !at(x + u - v, z + v - u)?.blocked,
          ),
        );
      else gardenArt.bounds();
      if (cell.sea) {
        if (!at(x - 1, z)?.sea) {
          let end = x + 1;
          while (at(end, z)?.sea) end++;
          water(x, z, end - x);
        }
        shoal(x, z, cell.n, t);
        continue;
      }
      ground(x, z, cell, t);
      if (cell.blocked && !cell.occupied) planting(x, z, cell.n, t);
    }
  gardenArt.bounds();
  if (west) {
    for (const x of [10.24, 17.86, 21.32, 29.69]) {
      for (const z of [68.92, 69.4]) plate(x, 0, z, 0.1, 0.052, 0.44, brass);
      oval(
        x,
        69.22,
        0.194,
        0.194,
        [
          [0, 1, ink],
          [0.07, 1, brass],
          [0.12, 0.68, wood],
          [0.31, 0.68, ink],
          [0.38, 1, brass],
        ],
        12,
      );
    }
    for (const x of [14, 25.5]) {
      const w = x === 14 ? 8.7 : 9.6;
      plate(x, 0.015, 69.32, w, 0.086, 0.19, wood);
      plate(x, 0.1, 69.32, w, 0.033, 0.13, brass);
    }
    // Cross the grass strip to the Dome without losing the bridge axis.
    for (let i = -2; i <= 2; i++) {
      plate(26 + i, 0.024, 26, 0.92, 0.013, 0.74, 0xe2c59b, 0.14);
      plate(26 + i, 0.037, 26, 0.86, 0.008, 0.68, 0xedd5a9, 0.14);
    }
    avenue(26, 28, 12, 2.07);
    avenue(26, 46, 16, 1.43);
    for (const z of [29, 35, 38, 53, 59]) lamp(29, z, 2.19);
    medallion(26, 43, 2.91, 0x549c92);
    medallion(19, 20.4, 1.81, 0xbe6445);
    medallion(11, 43, 1.72, 0x62869c);
  } else {
    for (const [x, z] of [
      [36, 42.26],
      [36.21, 42.6],
      [37.89, 44.1],
      [41.07, 43.91],
      [42.26, 42.4],
      [43.08, 44.21],
    ]) {
      flowers(x, 0.015, z, 0.22);
      flowers(x - 0.28, 0.012, z - 0.13, 0.17);
    }
    avenue(57, 28, 11, 2.61);
    medallion(16.4, 41.38, 1.28, 0x539b97);
    medallion(17, 20, 1.89, 0x638aaa);
    avenue(39, 34, 7, 1.38);
    medallion(39, 37, 1.16, 0xb45a43);
  }
  art.finish();
}
