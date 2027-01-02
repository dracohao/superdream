import { Color } from "three";

import { carve, surface } from "./caldera.mjs";

function slab(mesh, x, z, w, depth, y, color, light) {
  mesh.quad([x, y, z], [x, y, z + depth], [x + w, y, z + depth], [x + w, y, z], color, light);
}

const ochre = 0xd09b62;
const blend = (a, b, k) => new Color(a).lerp(new Color(b), k);

// Both routes reuse the same two landings. The cartridge numbers
// each flight in order, first from the fork to the summit, then down.
function strata({ id, width }, summit, basin) {
  const level = Number(id.split(".")[1]);
  const fork = 70,
    peak = 75,
    bottom = 87;
  const altitude =
    level <= fork ? 0 : level <= peak ? (level - fork) / (peak - fork) : -(level - peak) / (bottom - peak);
  const dry = Math.max(0, altitude),
    wet = Math.max(0, -altitude);
  const tint = (base, high, deep) => blend(blend(base, high, dry), deep, wet);
  const vein = tint(ochre, 0xffcf87, 0x64ded4);
  return {
    altitude,
    summit,
    basin,
    vein,
    fork: level === fork,
    axis: Math.floor(width / 2) - 0.5,
    tread: tint(0xe9b684, 0xffdc91, 0xa3e9df),
    bands: [
      0x211932,
      0x482e43,
      0x814441,
      vein,
      tint(0x773c43, 0x98432e, 0x234461),
      tint(0xbd7051, 0xe49852, 0x42889a),
    ],
  };
}

// In both directions the same mineral vein turns along the stringers.
// The rising flight starts beyond the warp. The descending one is cut
// below grade, leaving the native landing and approach free of relief.
function flight(mesh, x, z, rise, depth, bed) {
  const sign = rise ? 1 : -1;
  const start = z - 0.5;
  const count = depth * 5,
    step = (rise ? 0.72 : 0.42) / count;
  // Match the wall bed at the lip and expose its cross section
  // wherever the flight cuts through it.
  function section(left, right, bottom, top) {
    const levels = [bottom, ...[0.46, 0.52].filter((y) => bottom < y && y < top), top];
    for (let i = 1; i < levels.length; i++) {
      const lo = levels[i - 1],
        hi = levels[i];
      const point = ([u, v], y) => [u, sign * y, v];
      mesh.quad(
        point(left, lo),
        point(right, lo),
        point(right, hi),
        point(left, hi),
        lo >= 0.46 && hi <= 0.52 ? bed.vein : bed.bands[4],
      );
    }
  }
  for (let i = 0; i < count; i++) {
    const y = sign * i * step,
      next = y + sign * step;
    const a = start - (sign * i) / 5,
      b = start - (sign * (i + 1)) / 5;
    const L = x - 0.39,
      R = x + 0.39;
    section([L, a], [R, a], i * step, (i + 1) * step);
    slab(
      mesh,
      L,
      Math.min(a, b),
      0.78,
      0.2,
      next,
      bed.tread,
      (X, Y, Z) => (Z > (a + b) / 2 ? 1.16 : 0.68) * (rise ? 1 : 1 - (0.75 * (i + 1)) / count),
    );
    for (const side of [-1, 1]) {
      const edge = x + side * 0.39,
        outer = x + side * 0.5;
      const top = rise ? next + 0.035 : 0;
      slab(mesh, Math.min(edge, outer), Math.min(a, b), 0.11, 0.2, top, bed.vein);
      for (const [X, dir] of [
        [edge, -side],
        [outer, side],
      ]) {
        const [u, v] = dir > 0 ? [a, b] : [b, a];
        section([X, u], [X, v], 0, rise ? top : -next);
      }
      if (!rise) continue;
      const h = i ? y + 0.035 : 0;
      mesh.quad(
        [Math.min(edge, outer), h, a],
        [Math.max(edge, outer), h, a],
        [Math.max(edge, outer), top, a],
        [Math.min(edge, outer), top, a],
        bed.bands[5],
      );
    }
  }
  const end = start - sign * depth;
  if (!rise)
    mesh.quad(
      [x + 0.39, -0.42, end],
      [x - 0.39, -0.42, end],
      [x - 0.39, 0, end],
      [x + 0.39, 0, end],
      0x302937,
    );
}

export function paint(reading, scene) {
  const { width: w, height: h, cells, border, actors, exits } = reading;
  const summit = border.every((c) => c.key === "NavelRock/828");
  const basin = cells.some((c) => c.key === "General/327" && c.behavior === 17 && c.layer === 1);
  const bed = strata(reading, summit, basin);
  scene.userData.indoor = !summit;
  const floor = surface(scene, "Stone", 1);
  const rock = surface(scene, "Bedding");
  const up = surface(scene, "Ascent"),
    down = surface(scene, "Descent");
  const at = (x, z) => (x >= 0 && x < w && z >= 0 && z < h ? cells[z * w + x] : undefined);
  const open = new Set([...actors, ...exits].map(({ x, z }) => z * w + x));
  const cuts = new Set(),
    thresholds = new Set();
  for (const { x, z } of exits) {
    const c = at(x, z);
    if (!c || c.collision) continue;
    if (c.behavior === 101 && c.key === "NavelRock/519") {
      if (at(x, z + 1)?.key === "NavelRock/601") thresholds.add((z + 1) * w + x);
      continue;
    }
    if (c.behavior !== 97) continue;
    const backed = (d, key) => {
      const b = at(x, z - d);
      return (
        b?.key === "NavelRock/" + key &&
        b.layer === 1 &&
        b.collision &&
        !b.elevation &&
        !open.has((z - d) * w + x)
      );
    };
    let depth = 0;
    if (c.layer === 1 && c.elevation === 3 && c.key === "NavelRock/535" && backed(1, 527)) depth = 1;
    if (c.layer === 1 && !c.elevation && c.key === "NavelRock/870" && backed(1, 862) && backed(2, 854))
      depth = 2;
    if (basin && c.layer === 1 && !c.elevation && c.key === "NavelRock/907" && backed(1, 899)) depth = 1;
    if (depth) {
      for (let d = 1; d <= depth; d++) cuts.add((z - d) * w + x);
      flight(up, x, z, true, depth, bed);
    } else if (
      c.key === "NavelRock/575" &&
      !c.layer &&
      c.elevation === 3 &&
      [at(x - 1, z), at(x + 1, z)].some((b) => b && !b.collision && b.elevation === c.elevation)
    ) {
      cuts.add(z * w + x);
      flight(down, x, z, false, 1, bed);
    }
  }

  carve(reading, bed, floor, rock, open, cuts, thresholds);
  for (const mesh of [floor, rock, up, down]) mesh.finish();
}
