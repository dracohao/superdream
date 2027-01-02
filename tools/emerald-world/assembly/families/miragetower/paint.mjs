import { PlaneGeometry } from "three";
import scope from "../../../catalog.json" with { type: "json" };
import { sculpt } from "../../brush/brush.mjs";

import { relief, grain, ruins, rubble, column, collapse, gallery, shell } from "./relief.mjs";
import { sand } from "./sand.mjs";

function kind({ key, behavior, layer, collision, elevation }) {
  if (key === "MirageTower/581") return "void";
  const [bank, id] = key.split("/");
  if (bank !== "MirageTower") throw Error("Unexpected bank " + key);
  const code = Number(id);
  if (!collision) {
    if (key === "MirageTower/559" && behavior === 210 && layer === 1) return "crack";
    if (key === "MirageTower/518" && behavior === 102 && layer === 0) return "hole";
    if (behavior === 97 && [517, 534, 535, 575].includes(code)) return "ladder";
    if (behavior === 101 && code === 572) return "exit";
    if (code === 516 || (code === 521 && behavior === 50 && elevation === 4)) return "sill";
    if (behavior === 8 && code === 529 && !layer) return "floor";
    if (behavior === 8 && layer && [664, 665, 666, 672, 673, 674, 680, 681, 682].includes(code))
      return "sand";
  } else {
    if (layer && [514, 515].includes(code)) return "rock";
    if ([520, 521, 522, 544, 600, 601, 624, 625].includes(code)) return "parapet";
    if (code === 528 || code === 530) return "side";
    if ([523, 526, 527, 536, 537, 538, 539, 540, 616, 617].includes(code)) return "wall";
  }
  throw Error("Unsupported tower cell " + key);
}

export function paint(reading, scene) {
  scene.userData.indoor = true;
  // The tower layouts occur in floor order, with other banks interleaved.
  const floor = scope.layoutSets.slice(0, reading.layout).filter(([, bank]) => bank === "MirageTower").length;
  scene.name = `Mirage Tower ${floor}F`;
  const { width, height, cells, actors, exits } = reading;
  const clear = new Set([...actors, ...exits].map(({ x, z }) => z * width + x));
  for (const { x, z } of exits) {
    if (cells[z * width + x].key === "MirageTower/572") clear.add((z + 1) * width + x);
  }
  const types = cells.map((cell, i) => {
    const type = kind(cell);
    return clear.has(i) && !["ladder", "exit"].includes(type) ? "floor" : type;
  });
  const at = (x, z) => (x >= 0 && x < width && z >= 0 && z < height ? types[z * width + x] : "void");
  const flat = (x, z, w, d, c, y = 0) =>
    sculpt(scene, new PlaneGeometry(w, d, Math.ceil(w / 3), 1).rotateX(-Math.PI / 2), c, x, y, z, 1);
  function stroke(x, z, u, v, w, c, y) {
    flat((x + u) / 2, (z + v) / 2, Math.hypot(u - x, v - z) + w * 0.4, w, c, y).rotation.y = Math.atan2(
      z - v,
      u - x,
    );
  }
  const sides = [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
  ];
  function fracture(x, z, hole) {
    const r = grain(x, z),
      cx = x + 0.21 * (r - 0.5),
      cz = z + 0.16 * (grain(z, x) - 0.5);
    if (hole) {
      flat(x, z, 1, 1, 0x2c1b29, -0.32);
      m.frame(x, z, 0, 0, 1);
      const rim = [];
      for (const [u, v] of sides)
        for (let j = 0; j < 4; j++) {
          const d = j * 0.25 - 0.5,
            k = 0.59 + 0.18 * grain(x + u + d, z + v);
          const a = 0.5 * u - d * v,
            b = 0.5 * v + d * u;
          rim.push([
            [a, 0.001, b, 0x754137],
            [a * (k + 0.09), 0.009, b * (k + 0.09), 0xcf824a],
            [a * k, -0.055, b * k, 0x824138],
            [a * k, -0.32, b * k, 0x341d2c],
          ]);
        }
      m.band([...rim, rim[0]].map((row) => row.reverse()));
    }
    for (const [i, [u, v]] of sides.entries()) {
      const neighbor = at(x + u, z + v);
      const linked =
        ["hole", "crack"].includes(neighbor) &&
        cells[z * width + x].elevation === cells[(z + v) * width + x + u].elevation;
      // Both halves of a broken joint sample the same midpoint.
      const bend = grain(x + u / 2, z + v / 2) - 0.5;
      const reach = linked ? 0.5 : 0.31 + 0.21 * Math.abs(bend);
      const ex = x + u * reach + v * 0.3 * bend,
        ez = z + v * reach + u * 0.3 * bend;
      const mx = x + 0.22 * u - 0.31 * v * bend,
        mz = z + 0.22 * v - 0.31 * u * bend;
      const weight = linked ? 0.084 : 0.051;
      if (!hole) {
        // The light catches only one lip of each fissure. Pinch it
        // out towards sound rock, leaving the shared joint open.
        m.frame(x, z, 0, 0, 1);
        m.band(
          [
            [cx, cz, weight + 0.046],
            [mx, mz, weight],
            [ex, ez, linked ? weight : 0.004],
          ].map(([a, b, w]) => {
            const lip = (d, h, c) => [a - x + v * w * d, h, b - z - u * w * d, c];
            return [
              lip(-0.83, 0.011, 0xdb8647),
              lip(-0.5, 0.014, 0x4c2431),
              lip(0.18, 0.016, 0x24192b),
              lip(0.52, 0.016, 0x3c1a27),
              lip(0.87, 0.013, 0xac593a),
            ];
          }),
        );
        if (i === Math.floor(r * 4))
          stroke(mx, mz, mx + 0.12 * u + 0.17 * v, mz + 0.12 * v + 0.17 * u, 0.022, 0x955c3f, 0.011);
      } else if (linked) {
        stroke(ex, ez, ex - 0.12 * u, ez - 0.12 * v, weight, 0x51302b, 0.006);
      }
    }
  }

  const m = relief(scene);
  const high = (x, z) => at(x, z) !== "void" && cells[z * width + x].elevation === 4;
  const seed = exits.reduce((s, c) => s + 17 * c.x + c.z, width);

  // Find the enclosed paved court from the uninterrupted central span.
  // Only set the mosaic where every stone beneath it is plain paving.
  const cx = Math.floor(width / 2),
    cz = Math.floor(height / 2);
  let radius = 0;
  while (radius < 3) {
    let paved = true;
    for (let i = -radius; i <= radius; i++)
      for (let j = -radius; j <= radius; j++)
        if (at(cx + i, cz + j) !== "floor" || clear.has((cz + j) * width + cx + i)) paved = false;
    if (!paved) break;
    radius++;
  }
  const reserved = (x, z) => clear.has(z * width + x) || (radius === 3 && Math.hypot(x - cx, z - cz) < 2.8);
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      const type = at(x, z),
        cell = cells[z * width + x];
      if (type === "void") continue;
      if (["wall", "parapet", "side"].includes(type)) {
        const vertical = type === "side",
          dx = vertical ? 0 : 1,
          dz = vertical ? 1 : 0;
        if (at(x - dx, z - dz) !== type) {
          let n = 1;
          while (at(x + dx * n, z + dz * n) === type) n++;
          const front = at(x + Math.floor(n / 2), z + 1);
          if (!vertical && at(x, z + 1) === "void" && n > 3) gallery(m, x, z, n, seed);
          ruins(
            m,
            x,
            z,
            n,
            vertical,
            type === "parapet",
            !vertical && at(x, z - 1) === "void",
            type === "wall" && n >= 7 && ["floor", "sand"].includes(front),
            seed + x + z,
          );
        }
        const r = grain(x + seed, z);
        if (
          type === "wall" &&
          at(x, z - 1) === "void" &&
          at(x, z + 1) === "wall" &&
          (at(x - 1, z) === "void" || at(x + 1, z) === "void")
        )
          column(m, x, z, 2.25 + 0.83 * r, 0.45, r);
        else if (
          type === "wall" &&
          at(x, z - 1) === "void" &&
          at(x, z + 1) === "wall" &&
          at(x - 1, z) === "wall" &&
          at(x + 1, z) === "wall" &&
          r > 0.62 &&
          grain(x - 1 + seed, z) <= 0.62
        )
          collapse(m, x, z, grain(z, x + seed));
        else if (
          type === "parapet" &&
          at(x, z + 1) !== "parapet" &&
          (at(x - 1, z) === "side" || at(x + 1, z) === "side")
        )
          column(m, x, z, 0.82 + 0.48 * r, 0.44, r);
        continue;
      }
      if (type !== "hole") sand(m, at, high, x, z, type, seed, reserved);
      if (type === "hole" || type === "crack") fracture(x, z, type === "hole");
      if (type === "rock") rubble(m, x, z);
      if (type === "ladder") {
        const up = cell.layer === 1;
        m.frame(x, z, 0, 0, 1);
        m.carve(
          0,
          0,
          [
            [-0.454, -0.43],
            [-0.45, 0.39],
            [-0.38, 0.474],
            [0.39, 0.474],
            [0.45, 0.42],
            [0.45, -0.47],
          ],
          [
            [0.003, 1, 0xe2a151],
            [0.007, 0.95, 0x673237],
            [0.009, 0.89, 0x301d2b],
          ],
        );
        for (const side of [-1, 1]) {
          flat(x + 0.345 * side, z, 0.095, 0.95, 0xac5430, 0.011);
          flat(x + 0.32 * side, z, 0.034, 0.94, 0xffc462, 0.014);
        }
        for (let i = 0; i < 4; i++) {
          const v = z + (up ? 1 : -1) * (i * 0.207 - 0.31);
          flat(x, v, 0.67, 0.114, [0xffdf94, 0xf3b764, 0xd79359, 0xa26145][i], 0.015);
          flat(x, v - 0.045, 0.65, 0.022, 0xffde91, 0.018);
        }
      } else if (type === "exit" || type === "sill") {
        m.frame(x, z, 0, 0, 1);
        m.carve(
          0,
          0,
          [
            [-0.5, -0.49],
            [-0.5, 0.45],
            [-0.41, 0.5],
            [0.44, 0.5],
            [0.5, 0.44],
            [0.5, -0.49],
          ],
          [
            [0, 1, 0x703342],
            [0.012, 0.93, high(x, z) ? 0xe1a15b : 0xae693f],
          ],
        );
        if (type === "exit") {
          for (const sign of [-1, 1]) stroke(x + 0.27 * sign, z - 0.09, x, z + 0.14, 0.073, 0xffce78, 0.018);
        } else if (high(x, z)) {
          m.oval(
            0,
            0,
            0.192,
            0.175,
            [
              [0.013, 1, 0x85442c],
              [0.016, 0.82, 0xffcd77],
              [0.019, 0.57, 0x476358],
            ],
            4,
          );
        }
        for (const side of [-1, 1]) {
          flat(x, z + 0.39 * side, 1, 0.103, 0x643938, 0.014);
          flat(x, z + 0.36 * side, 1, 0.048, 0xffcf7b, 0.018);
        }
      }
    }

  if (radius === 3) shell(m, cx, cz, 1.09, 0.012, seed);
  for (const { x, z, graphics } of actors)
    if (graphics === 199) {
      m.frame(x, z, 0, 0, 1);
      m.oval(
        0,
        0,
        0.69,
        0.65,
        [
          [0.002, 1, 0x743c31],
          [0.009, 0.9, 0xf5ad57],
          [0.015, 0.78, 0x8b4b38],
        ],
        24,
      );
      m.ring(
        0,
        0,
        0,
        2 * Math.PI,
        [
          [0.47, 0.016, 0xfcd37b],
          [0.51, 0.017, 0x446562],
          [0.56, 0.016, 0x446562],
        ],
        24,
      );
    }
  m.finish();
}
