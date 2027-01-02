import { BoxGeometry, DodecahedronGeometry, PlaneGeometry } from "three";
import { sculpt } from "../../brush/brush.mjs";

// Door, lintel, left and right jambs, door layer, span to either side,
// maximum depth, glazed roof colour. The paired entrance starts at its west leaf.
const fronts = new Map([
  [33, [25, 32, 19, 0, 1, 2, 3, 0xb46443]],
  [97, [89, 96, 98, 1, 1, 2, 3, 0xd25d46]],
  [475, [467, 738, 739, 0, 3, 3, 6, 0x527aaa]],
  [522, [514, 521, 523, 0, 4, 5, 4, 0x527f88]],
  [582, [574, 581, 583, 1, 1, 2, 3, 0x488c98]],
  [654, [646, 683, 695, 0, 1, 4, 4, 0xc17a52]],
  [743, [845, 852, 854, 0, 3, 3, 5, 0x366a82]],
  [780, [772, 779, 781, 1, 4, 4, 6, 0xad5951]],
  [813, [805, 836, 837, 1, 2, 2, 5, 0x627eac]],
]);

function surface(c) {
  const { code, behavior, collision, elevation, layer } = c;
  if (behavior === 21) return elevation === 3 ? "pool" : "sea";
  if (behavior === 16) return "pool";
  if (behavior === 23) return "shoal";
  if (behavior === 33) return "sand";
  if (behavior === 2) return "grass";
  if (code === 404 && collision && layer === 1) return "rock";
  if (behavior === 12) return "rock";
  if (behavior === 160) return "bed";
  if (behavior >= 56 && behavior <= 63) return "lip";
  if (!layer && !behavior) {
    if (code === 94 && !collision && elevation === 3) return "deck";
    if ([93, 95, 101, 103].includes(code) && collision) return "pile";
    if ([554, 555, 556, 562, 563, 564, 570, 571, 572].includes(code) && !collision) return "paving";
    if ([280, 281, 282, 289, 290, 296, 297, 298].includes(code)) return "trail";
    if ([175, 207, 30, 31].includes(code)) return "step";
    if (collision && (code === 198 || code === 199 || code === 22 || (code >= 462 && code <= 489)))
      return "grove";
  }
  if (collision && (code === 320 || (layer === 1 && [592, 593, 594, 600, 602, 329].includes(code))))
    return "rail";
  if (collision && ((code >= 104 && code <= 169) || (code >= 336 && code <= 382))) return "rock";
  return elevation === 5 ? "upland" : "lawn";
}

const palette = {
  sea: 0x439cab,
  pool: 0x60b6b2,
  shoal: 0x9cd7c5,
  sand: 0xeed29a,
  grass: 0x70a755,
  rock: 0x968c78,
  bed: 0x926442,
  lip: 0xbb9667,
  walk: 0x82573f,
  deck: 0x764d37,
  pile: 0x82573f,
  paving: 0xe4be8b,
  trail: 0xcbad74,
  step: 0xd8bb91,
  grove: 0x497958,
  rail: 0x91bc74,
  upland: 0xb9d987,
  lawn: 0xa4cd7a,
};
const wet = (kind) => ["sea", "pool", "shoal"].includes(kind);
const noise = (x, z) => (((Math.imul(x + 71, 73856093) ^ Math.imul(z + 37, 19349663)) >>> 8) % 997) / 997;

export function paint(r, scene) {
  scene.userData.indoor = false;
  const doors = (scene.userData.buildings = []);
  const { width: w, height: h } = r;
  function decode(c) {
    const code = c.word & 1023;
    if (c.key !== (code < 512 ? "General/" : "Lilycove/") + code)
      throw Error("Unexpected coastal bank " + c.key);
    return { ...c, code, kind: surface({ ...c, code }) };
  }
  const cells = r.cells.map(decode),
    border = r.border.map(decode);
  const at = (x, z) => (x >= 0 && x < w && z >= 0 && z < h ? cells[z * w + x] : undefined);
  // Match both edges of the timber path. Junctions replace the north
  // coping with a through plank where a spur joins the main walk.
  const plank = (c) => c && !c.collision && !c.layer && !c.behavior && c.elevation === 3;
  for (let z = 0; z < h; z++)
    for (let x = 0; x < w; x++) {
      const c = at(x, z),
        south = at(x, z + 1),
        east = at(x + 1, z);
      if (!plank(c)) continue;
      if (
        plank(south) &&
        ((south.code === c.code + 16 && [464, 465, 466].includes(c.code)) ||
          (c.code === 473 && south.code === 481))
      )
        c.kind = south.kind = "walk";
      if (plank(east) && ((c.code === 472 && east.code === 474) || (c.code === 464 && east.code === 466)))
        c.kind = east.kind = "deck";
    }
  for (const { x, z } of [...r.actors, ...r.exits]) {
    const c = at(x, z);
    if (c) c.event = true;
  }
  function box(x, y, z, a, b, d, color) {
    return sculpt(scene, new BoxGeometry(a, b, d), color, x, y, z);
  }
  function stone(x, y, z, a, b, d, color) {
    const mesh = sculpt(scene, new DodecahedronGeometry(1), color, x, y, z);
    mesh.scale.set(a, b, d);
    mesh.rotation.y = noise(x, z) * 3;
  }

  // Grow back only through contiguous solid rows. Keep the entire threshold
  // tile free, even where the closed door itself has collision.
  for (const { x, z } of r.exits) {
    const c = at(x, z),
      spec = fronts.get(c?.code);
    // A sea cave and a mountain tunnel have no building cutaway. Set the
    // recess into the solid cell behind the warp and flank it with stone.
    if (c?.code === 167 || c?.code === 689) {
      const sea = c.code === 689;
      const rear = at(x, z - 1);
      if (
        c.behavior !== (sea ? 108 : 96) ||
        c.collision ||
        !rear?.collision ||
        rear.event ||
        rear.code !== (sea ? 681 : 159) ||
        at(x - 1, z)?.code !== (sea ? 688 : 145) ||
        at(x + 1, z)?.code !== (sea ? 690 : 145)
      )
        continue;
      box(x, 0.6, z - 0.68, 1.25, 1.2, 0.32, 0x263d41);
      stone(x, 1.27, z - 0.95, 1.13, 0.42, 0.44, 0xb49c81);
      for (const side of [-1, 1]) {
        const flank = at(x + side, z);
        if (flank.collision && !flank.event) stone(x + side, 0.56, z - 0.23, 0.47, 0.84, 0.57, 0x927966);
      }
      continue;
    }
    if (!spec) continue;
    const [above, left, right, layer, l, u, depth, color] = spec;
    const paired = c.code === 522;
    if (
      c.layer !== layer ||
      c.behavior !== (paired || c.code === 743 ? 96 : 105) ||
      at(x, z - 1)?.code !== above ||
      (at(x - 1, z)?.code !== left && !(c.code === 582 && at(x - 1, z)?.code === 588)) ||
      at(x + 1, z)?.code !== right ||
      (paired && !r.exits.some((e) => e.x === x + 1 && e.z === z))
    )
      continue;
    const span = l + u + 1,
      mid = x + (u - l) / 2,
      opening = paired ? 2 : 1;
    function solidRow(row) {
      for (let i = x - l; i <= x + u; i++) {
        const tile = at(i, row);
        if (!tile?.collision || tile.event) return false;
      }
      return true;
    }
    let back = 0;
    while (back < depth && solidRow(z - back - 1)) back++;
    if (!back) continue;
    const tall = span >= 7 ? 2.15 : 1.48;
    const center = z - 0.5 - back / 2;
    box(mid, tall / 2, center, span - 0.24, tall, back - 0.08, 0xf3dcad);
    box(mid, tall - 0.08, center, span - 0.07, 0.16, back - 0.02, 0x594845);
    const slope = Math.min(0.49, 1.85 / back);
    const pitch = Math.atan(slope);
    for (const sign of [-1, 1]) {
      box(
        mid,
        tall + 0.09 + (slope * back) / 4,
        center + (sign * back) / 4,
        span - 0.1,
        0.14,
        (back - 0.1) / 2 / Math.cos(pitch),
        color,
      ).rotation.x = sign * pitch;
    }
    box(mid, tall + 0.12 + (slope * back) / 2, center, span - 0.06, 0.16, 0.19, 0xf1c77b);
    const portal = x + (opening - 1) / 2;
    box(portal, 0.59, z - 0.526, opening + 0.22, 1.18, 0.04, 0x483d40);
    for (let i = x - l; i <= x + u; i++) {
      if (i >= x && i < x + opening) continue;
      const wall = at(i, z);
      if (!wall?.collision || wall.event) continue;
      wall.facade = true;
      box(i, 0.64, z - 0.05, 0.98, 1.28, 0.9, 0xecd2a1);
      box(i, 0.2, z + 0.41, 0.98, 0.35, 0.08, 0xb78062);
      box(i, 0.84, z + 0.41, 0.62, 0.56, 0.07, 0x305669);
      box(i, 0.9, z + 0.45, 0.49, 0.31, 0.04, 0x87ccca);
      box(i, 1.34, z - 0.05, 1, 0.17, 0.96, color);
    }
    doors.push([x, z]);
    if (paired) doors.push([x + 1, z]);
  }

  // Along a link the next region supplies its own coast. Elsewhere sample
  // the repeating border so open ocean doesn't pick up a rectangular rim.
  function neighbor(x, z) {
    const local = at(x, z);
    if (local) return local;
    const dir = x < 0 ? "west" : x >= w ? "east" : z < 0 ? "north" : "south";
    if (r.connections.some((link) => link.direction === dir)) return undefined;
    return border[(z & 1) * 2 + (x & 1)];
  }
  for (let z = 0; z < h; z++) {
    for (let x = 0; x < w;) {
      const c = at(x, z),
        k = c.kind;
      let n = 1;
      while (
        n < 10 &&
        at(x + n, z)?.kind === k &&
        at(x + n, z).elevation === c.elevation &&
        !!at(x + n, z).event === !!c.event &&
        !!at(x + n, z).facade === !!c.facade
      )
        n++;
      const mid = x + (n - 1) / 2,
        t = noise(x, z);
      sculpt(scene, new PlaneGeometry(n, 1).rotateX(-Math.PI / 2), palette[k], mid, 0, z, 1);
      if (k === "walk") {
        for (let j = 0; j < n * 3; j++) {
          const p = x - 0.5 + (j + 0.5) / 3;
          const board = box(p, 0.009, z, 0.305, 0.018, 1, noise(p, 0) > 0.45 ? 0xcf985f : 0xdba972);
          board.name = "cross-plank";
        }
      }
      if (k === "deck" || k === "step") {
        for (let j = -1; j <= 1; j++)
          box(
            mid,
            0.009,
            z + j / 3,
            n - 0.01,
            0.018,
            0.303,
            k === "step" ? 0xf2d9ac : j ? 0xca905d : 0xdca76d,
          );
      }
      if (k === "paving" && n > 1) {
        // Stagger the faint joints in broad promenades.
        for (let p = x + 0.8 + (z % 2) * 1.2; p < x + n - 0.55; p += 2.4)
          box(p, 0.005, z, 0.023, 0.008, 0.86, 0xd3a978);
      }
      if (!c.event && !c.facade) {
        if (k === "pile" || k === "rail") {
          const vertical = [600, 602, 320].includes(c.code) || k === "pile";
          const wood = k === "pile" ? 0x714935 : 0x90654b;
          for (const y of [0.23, 0.49]) box(mid, y, z, vertical ? 0.13 : n, 0.09, vertical ? 1 : 0.13, wood);
          const count = Math.ceil(n / 2.6);
          for (let j = 0; j < count; j++) {
            const p = x - 0.5 + (n * (j + 0.5)) / count;
            box(p, 0.32, z, 0.22, 0.64, 0.22, wood);
            box(p, 0.65, z, 0.25, 0.08, 0.25, 0xf4d7a0);
          }
        } else if (k === "lip" || k === "rock") {
          const rise = k === "lip" ? 0.13 : 0.32 + t * 0.24;
          box(mid, rise / 2, z, n - 0.03, rise, 0.94, 0xae8866);
          box(mid, rise, z - 0.06, n - 0.02, 0.09, 0.84, k === "lip" ? 0x90bf61 : 0xd5b689);
          if (k === "rock" && n > 1) stone(mid + t - 0.5, rise + 0.04, z, 0.49, 0.26, 0.39, 0xb99c79);
        } else if (k === "grove") {
          const count = Math.ceil(n / 1.9);
          for (let j = 0; j < count; j++) {
            const p = x - 0.5 + (n * (j + 0.5)) / count,
              v = noise(p, z);
            stone(p, 0.46, z, (n / count) * 0.56, 0.63, 0.56, 0x316b51);
            stone(
              p,
              0.87 + v * 0.27,
              z - 0.05,
              (n / count) * 0.51,
              0.59 + v * 0.22,
              0.52,
              v > 0.5 ? 0x5e9d55 : 0x70aa59,
            );
          }
        } else if (k === "grass") {
          for (let j = 0; j < n; j++) {
            const v = noise(x + j, z);
            stone(x + j, 0.04, z + 0.48 * (v - 0.5), 0.38, 0.12 + v * 0.16, 0.29, 0x498c49);
          }
        }
      }
      if (wet(k) && t > 0.76 && n >= 3) box(mid, 0.009, z + t - 0.7, 0.55 + t, 0.012, 0.055, 0x98dcd3);
      x += n;
    }
  }

  // Join the wash and path edging into uninterrupted strips on both axes.
  for (const [dx, dz] of [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ]) {
    const a = Math.abs(dx),
      b = Math.abs(dz);
    for (let row = 0; row < (a ? w : h); row++) {
      const length = a ? h : w;
      function edge(i) {
        if (i >= length) return;
        const x = a * row + b * i,
          z = b * row + a * i;
        const k = at(x, z).kind,
          other = neighbor(x + dx, z + dz)?.kind;
        if (!other || k === other) return;
        if (wet(k) && !wet(other)) return 0xc1eee0;
        if (k === "trail" && other === "lawn") return 0xddc28e;
        if (k === "paving" && !wet(other) && other !== "step") return 0xffdfa4;
      }
      for (let i = 0; i < length;) {
        const color = edge(i);
        if (!color) {
          i++;
          continue;
        }
        let n = 1;
        while (n < 10 && edge(i + n) === color) n++;
        const p = i + (n - 1) / 2;
        box(
          a * row + b * p + dx * 0.435,
          0.012,
          b * row + a * p + dz * 0.435,
          a * 0.115 + b * n,
          0.018,
          b * 0.115 + a * n,
          color,
        );
        i += n;
      }
    }
  }
}
