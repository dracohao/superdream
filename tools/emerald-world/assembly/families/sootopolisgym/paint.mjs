import { BoxGeometry, CylinderGeometry, DodecahedronGeometry, OctahedronGeometry } from "three";
import { sculpt } from "../../brush/brush.mjs";

const pearl = 0xd3f6ef,
  brass = 0xe7b872,
  azure = 0x469cb5,
  deep = 0x173751;

// These sets describe the two architectural vocabularies, including the
// nonblocking perimeter tiles. Only the Building bank supplies a threshold.
const gallery = new Set([
  513, 521, 524, 529, 532, 537, 541, 542, 549, 550, 551, 557, 558, 559, 565, 567, 573, 605, 606,
]);
const upper = new Set([
  515, 516, 517, 518, 519, 520, 525, 526, 528, 533, 534, 535, 536, 540, 543, 544, 554, 555, 556, 561, 562,
  563, 564, 566, 569, 570, 571, 572, 574, 575, 576, 577, 578, 579, 580, 581, 582, 583, 584, 585, 586, 588,
  589, 590, 591, 592, 594, 596, 597, 598, 599, 600, 601, 603, 604, 607, 608, 609, 610, 616, 617, 624, 625,
  632, 633,
]);

function code({ key }) {
  if (key === "Building/6" || key === "Building/7") return "exit";
  if (key === "Building/1") return "void";
  const n = Number(key.split("/")[1]);
  if (key !== "SootopolisGym/" + n || !(upper.has(n) || gallery.has(n) || n === 527))
    throw Error("Unsupported gym key " + key);
  return n;
}

// Merge equal spans in both directions within the brush's five-tile scale.
function spans(rows, draw) {
  const used = rows.map((row) => new Set());
  rows.forEach((row, z) =>
    row.forEach((kind, x) => {
      if (!kind || used[z].has(x)) return;
      const matches = (i, j) => rows[j]?.[i] === kind && !used[j].has(i);
      let w = 1,
        h = 1;
      while (w < 5 && matches(x + w, z)) ++w;
      while (h < 5 && row.slice(x, x + w).every((_, i) => matches(x + i, z + h))) ++h;
      for (let j = z; j < z + h; ++j) for (let i = x; i < x + w; ++i) used[j].add(i);
      draw(kind, x + (w - 1) / 2, z + (h - 1) / 2, w, h);
    }),
  );
}

export function paint(reading, scene) {
  const { width, height, cells, actors, exits } = reading;
  scene.userData.indoor = true;
  const codes = cells.map(code);
  const below = codes.some((n) => gallery.has(n));
  if (below && codes.some((n) => upper.has(n))) throw Error("Mixed gym architecture");
  const reserved = new Set([...actors, ...exits].map(({ x, z }) => z * width + x));
  const grid = (fn) =>
    Array.from({ length: height }, (_, z) =>
      Array.from({ length: width }, (_, x) => fn(x, z, z * width + x)),
    );
  const at = (x, z) => (x >= 0 && x < width ? codes[z * width + x] : undefined);
  const ice = (n) => [525, 533, 526, 518].includes(n);
  const floor = grid((x, z, i) => {
    const n = codes[i],
      c = cells[i];
    if (n === "void" || n === 513) return "void";
    if (n === "exit") return "exit";
    if (reserved.has(i) && c.collision) return below ? "slate" : "marble";
    if (!c.collision) {
      if ((n === 540 || n === 532) && exits.some((e) => e.x === x && e.z === z)) return "hatch";
      if (ice(n)) return "basin";
      // The same chute code is a permanent passage in the lower gallery.
      if (n === 527 || n === 519) {
        if (below || c.elevation === 3) return "steps";
        return "basin";
      }
      if (below) return "slate";
      if ([554, 555, 556, 562, 563, 564].includes(n)) return "dais";
      if ([520, 616, 617, 624, 625, 632, 633].includes(n)) return "inlet";
      return "marble";
    }
    if ((n === 515 || n === 534) && [at(x - 1, z), at(x + 1, z), at(x, z - 1), at(x, z + 1)].some(ice))
      return "rock";
    if (n === 543 && at(x, z - 1) === 535) return "lamp";
    return "wall";
  });

  function block(x, z, w, d, top, color, thickness = 0.08) {
    return sculpt(scene, new BoxGeometry(w, thickness, d), color, x, top - thickness / 2, z);
  }
  function jewel(x, z, y, r, h, color) {
    sculpt(scene, new OctahedronGeometry(1), color, x, y, z).scale.set(r, h, r);
  }
  const stone = below ? 0x29465e : 0x34748e;
  const rim = below ? 0x55849a : 0x99dedc;
  const surfaces = {
    void: 0x0d2036,
    basin: 0x163b61,
    inlet: 0x246787,
    steps: deep,
    rock: 0x386c87,
    lamp: 0x85bac7,
    marble: 0xaccfd7,
    slate: 0x456880,
    dais: azure,
    exit: deep,
  };

  spans(floor, (kind, x, z, w, d) => {
    if (kind === "wall") {
      block(x, z, w, d, 0.26, stone, 0.59);
      block(x, z, w, d, 0.31, rim, 0.05);
      return;
    }
    if (kind === "hatch") {
      // The return ladder is flush at both ends of the warp.
      block(x, z, w, d, -0.22, deep);
      for (const sign of [-1, 1]) block(x + sign * 0.42, z, 0.12, d, 0, brass, 0.23);
      for (let j = -2; j <= 2; ++j)
        block(x, z + j * 0.2, 0.73, 0.11, -0.012 + 0.006 * (below ? -j : j), pearl, 0.035);
      return;
    }
    // IceGym.Drawer owns the entire changing surface, including the
    // fractured fans, dark hole centers and the full stair lift travel.
    const y = kind === "basin" ? -0.26 : kind === "void" ? -0.36 : 0;
    block(x, z, w, d, y, surfaces[kind], 0.12);
    if (kind === "steps" || kind === "exit") {
      for (let j = 0; j < d * 4; ++j)
        block(x, z - d / 2 + (j + 0.5) / 4, w - 0.18, 0.19, 0.009, kind === "exit" ? azure : rim, 0.009);
      for (const sign of [-1, 1]) block(x + sign * (w / 2 - 0.05), z, 0.05, d, 0.012, brass, 0.012);
    }
  });

  // A high back edge and a low foreground lip keep the next lane visible.
  const lane = (k) => k && !["wall", "void", "inlet"].includes(k);
  spans(
    grid((x, z) => {
      if (floor[z][x] !== "wall") return;
      if (lane(floor[z + 1]?.[x])) return "back";
      if (lane(floor[z - 1]?.[x])) return "lip";
    }),
    (kind, x, z, w, d) => {
      if (kind === "lip") {
        block(x, z - d / 2 + 0.09, w, 0.12, 0.345, pearl, 0.035);
        return;
      }
      const y = below ? 0.84 : 1.03;
      block(x, z, w, d, y, stone, y - 0.31);
      block(x, z + d / 2 - 0.03, w, 0.09, y - 0.13, brass, 0.045);
      block(x, z, w, d, y + 0.09, rim, 0.09);
      block(x, z + d / 2 - 0.07, w, 0.14, y + 0.12, pearl, 0.03);
    },
  );

  floor.forEach((row, z) =>
    row.forEach((kind, x) => {
      const n = at(x, z);
      // Paired spring heads feed the side inlets. On the blocked back
      // wall the same motif becomes a pair of tall fluted pilasters.
      if (
        n === 616 &&
        at(x + 1, z) === 617 &&
        at(x, z + 1) === 624 &&
        at(x + 1, z + 1) === 625 &&
        row[x + 1] === kind &&
        !reserved.has(z * width + x) &&
        !reserved.has(z * width + x + 1)
      ) {
        if (kind === "wall") {
          for (const dx of [0, 1]) {
            sculpt(scene, new CylinderGeometry(0.28, 0.38, 1.36, 8), azure, x + dx, 0.99, z);
            sculpt(scene, new CylinderGeometry(0.41, 0.32, 0.16, 8), brass, x + dx, 1.75, z);
            jewel(x + dx, z, 1.96, 0.27, 0.39, pearl);
          }
        } else if (kind === "inlet") {
          for (const [dx, length] of [
            [-0.12, 0.63],
            [0.41, 1.08],
            [0.83, 0.47],
          ]) {
            const glint = block(x + dx, z, 0.034, length, 0.008, rim, 0.008);
            glint.rotation.y = -0.87;
          }
        }
      }
      if (kind === "rock") {
        const turn = (x * 7 + z * 11) % 13;
        const rock = sculpt(scene, new DodecahedronGeometry(1), 0x47789b, x, 0.19, z);
        rock.scale.set(0.46, 0.39, 0.44);
        rock.rotation.y = turn;
        const cap = sculpt(scene, new DodecahedronGeometry(1), pearl, x, 0.37, z);
        cap.scale.set(0.39, 0.24, 0.37);
        cap.rotation.y = turn;
      }
      if (kind === "lamp") {
        sculpt(scene, new CylinderGeometry(0.23, 0.37, 0.64, 8), deep, x, 0.32, z);
        sculpt(scene, new CylinderGeometry(0.3, 0.25, 0.09, 8), brass, x, 0.685, z);
        jewel(x, z, 0.95, 0.24, 0.37, pearl);
      }
      if (kind === "wall" && n === 604 && at(x, z - 1) === 596) {
        jewel(x, z, 1.29, 0.45, 0.81, brass);
        jewel(x, z + 0.12, 1.29, 0.38, 0.68, 0x65e0e3);
      }
      if (kind === "dais" && row[x + 1] === "dais" && row[x - 1] === "dais" && floor[z + 1]?.[x] === "dais") {
        for (const [r, y, tint] of [
          [1.39, 0.005, brass],
          [1.29, 0.01, deep],
          [1.19, 0.015, azure],
        ]) {
          const disc = sculpt(scene, new CylinderGeometry(r, r, 0.005, 24), tint, x, y - 0.0025, z + 0.5);
          disc.scale.z = 0.67;
        }
      }
    }),
  );

  // In the gallery, reflect a narrow fan of cold light down each spillway.
  // End the reflection before the next cross-wall or occupied cell.
  if (below)
    floor.forEach((row, z) =>
      row.forEach((kind, x) => {
        if (kind !== "steps" || floor[z + 1]?.[x] !== "slate") return;
        let length = 0;
        while (
          length < 3 &&
          floor[z + 1 + length]?.[x] === "slate" &&
          !reserved.has((z + 1 + length) * width + x)
        )
          ++length;
        if (!length) return;
        for (const sign of [-1, 1]) {
          const streak = block(
            x + sign * 0.21,
            z + 0.5 + length / 2,
            0.045,
            length * 0.88,
            0.006,
            0x75adbf,
            0.006,
          );
          streak.rotation.y = sign * 0.14;
        }
      }),
    );
}
