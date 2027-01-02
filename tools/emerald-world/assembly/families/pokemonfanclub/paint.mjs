import {
  BoxGeometry,
  CylinderGeometry,
  Float32BufferAttribute,
  LatheGeometry,
  PlaneGeometry,
  TorusGeometry,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { sculpt } from "../../brush/brush.mjs";

const walnut = 0x734234,
  honey = 0xbf7648,
  brass = 0xf3bb63,
  porcelain = 0xffefd1;
const velvet = 0xb34455,
  piping = 0xffac83,
  teal = 0x357673,
  jade = 0x69aba0;

// Modulate the existing pigment at bake time. Keep the floor and solid batches separate.
function shade(shape, sample) {
  const p = shape.attributes.position,
    values = [];
  for (let i = 0; i < p.count; i++) {
    const v = sample(p.getX(i), p.getY(i), p.getZ(i));
    values.push(v, v, v);
  }
  shape.setAttribute("color", new Float32BufferAttribute(values, 3));
}

function block(scene, color, x, y, z, w, h, d, radius = 0) {
  const shape = radius
    ? new RoundedBoxGeometry(w, h, d, 1, radius)
    : new BoxGeometry(w, h, d, Math.ceil(w / 3), 1, Math.ceil(d / 3));
  shade(shape, (_, dy, dz) => 0.86 + (0.32 * dy) / h + (0.08 * dz) / d);
  return sculpt(scene, shape, color, x, y, z);
}

function disc(scene, color, x, y, z, r, height, taper = 1) {
  return sculpt(scene, new CylinderGeometry(r, r * taper, height, 12), color, x, y, z);
}

function cloth(scene, color, x, z, w, d, y, contact) {
  const density = contact ? 2 : 1;
  const sheet = new PlaneGeometry(w, d, Math.ceil(w * density), density).rotateX(-Math.PI / 2);
  shade(sheet, (dx, _, dz) => {
    const edge = Math.abs(dx / w) * 2;
    const occlusion = contact ? contact(x + dx, z + dz) : 1;
    return occlusion * (0.99 - 0.18 * edge ** 4) * (1 - 0.38 * Math.exp(-Math.max(0, z + dz - 1.5)));
  });
  sculpt(scene, sheet, color, x, y, z, 1);
}

// Turn the clay up through the lip. The narrow, brighter shoulder follows the glaze.
function turned(scene, color, x, y, z, profile, segments = 12) {
  const shape = new LatheGeometry(
    profile.map(([x, y]) => ({ x, y })),
    segments,
  );
  const height = Math.max(...profile.map((p) => p[1]));
  shade(
    shape,
    (dx, dy, dz) =>
      0.58 + (0.53 * dy) / height + 0.42 * Math.max(0, (dz - dx) / (Math.hypot(dx, dz) * Math.SQRT2)) ** 12,
  );
  sculpt(scene, shape, color, x, y, z);
}

function cupboard(scene, x, z, glazed) {
  block(scene, walnut, x, 0.91, z - 0.12, 1.96, 1.82, 0.85);
  block(scene, honey, x, 1.84, z, 2, 0.12, 0.93, 0.04);
  for (const side of [-1, 1]) block(scene, walnut, x + side * 0.925, 1.23, z + 0.35, 0.1, 1.12, 0.22);
  block(scene, brass, x, 0.68, z, 1.88, 0.045, 0.91);
  for (const side of [-1, 1]) {
    block(scene, honey, x + side * 0.45, 0.36, z + 0.38, 0.85, 0.49, 0.165);
    block(scene, brass, x + side * 0.13, 0.42, z + 0.47, 0.075, 0.075, 0.05);
  }
  block(scene, glazed ? teal : 0x482d30, x, 1.23, z + 0.31, 1.76, 0.96, 0.03);
  for (const level of [0.77, 1.25]) {
    block(scene, honey, x, level, z + 0.42, 1.81, 0.05, 0.24);
    for (const offset of [-0.54, 0, 0.54]) {
      const jar = glazed === (offset === 0);
      const base = level + 0.025;
      if (jar) {
        turned(
          scene,
          jade,
          x + offset,
          base,
          z + 0.43,
          [
            [0.09, 0],
            [0.13, 0.065],
            [0.13, 0.21],
            [0.095, 0.26],
            [0.095, 0.29],
          ],
          10,
        );
        disc(scene, brass, x + offset, base + 0.304, z + 0.43, 0.096, 0.035, 1.15);
      } else {
        turned(
          scene,
          porcelain,
          x + offset,
          base,
          z + 0.43,
          [
            [0.068, 0],
            [0.078, 0.045],
            [0.13, 0.14],
            [0.13, 0.17],
            [0.11, 0.17],
            [0.086, 0.11],
          ],
          10,
        );
        disc(scene, 0xb87950, x + offset, base + 0.105, z + 0.43, 0.09, 0.014);
      }
    }
  }
}

// The upholstery is traversable. Keep the seat low and roll the outer edge
// away from the approach, with a continuous welt across the entire bay.
function bay(scene, x, z, length, side) {
  function pad(color, offset, y, span, h, depth, radius) {
    block(
      scene,
      color,
      x + side * offset,
      y,
      z + (side ? 0 : -offset),
      side ? depth : span,
      h,
      side ? span : depth,
      radius,
    );
  }
  pad(walnut, 0, 0.066, length - 0.12, 0.12, 0.8);
  pad(piping, 0, 0.135, length - 0.04, 0.055, 0.92, 0.025);
  pad(0x76283f, 0, 0.19, length - 0.09, 0.09, 0.87, 0.04);
  pad(0x923049, 0.355, 0.305, length - 0.06, 0.32, 0.24, 0.105);
  pad(piping, 0.355, 0.46, length - 0.24, 0.028, 0.055);

  // The stuffing rises between the seams and pulls down at each tuft.
  // Work in seat coordinates so the same folds face the table on both sides.
  for (let i = 0; i < length; i++) {
    const t = i - (length - 1) / 2;
    const cushion = new PlaneGeometry(1, 1, 8, 6).rotateX(-Math.PI / 2);
    const p = cushion.attributes.position,
      colors = [];
    for (let j = 0; j < p.count; j++) {
      const u = p.getX(j) * 2,
        v = p.getZ(j) * 2;
      const loft = Math.sqrt((1 - u ** 4) * (1 - v ** 4));
      const tuck = Math.exp(-24 * ((Math.abs(u) - 0.5) ** 2 + v * v));
      const y = 0.226 + 0.081 * loft - 0.047 * tuck;
      p.setXYZ(j, u * 0.493 * (1 - 0.038 * v ** 6), y, v * 0.36 * (1 - 0.075 * u ** 6));
      const light = 0.55 + 0.68 * loft - 0.66 * tuck + 0.12 * v;
      colors.push(light, light, light);
    }
    cushion.computeVertexNormals();
    cushion.setAttribute("color", new Float32BufferAttribute(colors, 3));
    sculpt(scene, cushion, 0xd6555e, x + (side ? -0.075 * side : t), 0, z + (side ? t : 0.075)).rotation.y =
      (-side * Math.PI) / 2;
  }
  for (let i = -1; i <= 1; i += 2) padEnd(i * (length / 2 - 0.15));
  function padEnd(t) {
    block(
      scene,
      velvet,
      x + (side ? 0 : t),
      0.314,
      z + (side ? t : 0),
      side ? 0.75 : 0.22,
      0.18,
      side ? 0.22 : 0.75,
      0.085,
    );
  }
}

// Fold the two tiers of each clipped crown into broad overlapping leaves.
function crown(scene, x, y, z, r, h, taper, color, phase) {
  const shape = new CylinderGeometry(r, r * taper, h, 16, 2);
  const p = shape.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const dx = p.getX(i),
      dy = p.getY(i),
      dz = p.getZ(i);
    if (!dx && !dz) continue;
    const fold = Math.cos(8 * Math.atan2(dx, dz));
    const spread = 0.9 + 0.07 * fold - (0.18 * dy) / h;
    p.setXYZ(i, dx * spread, dy - 0.036 * fold * (0.5 - dy / h), dz * spread);
  }
  shape.computeVertexNormals();
  shade(shape, (dx, dy, dz) => 0.86 + (0.58 * dy) / h + 0.15 * Math.cos(8 * Math.atan2(dx, dz)));
  sculpt(scene, shape, color, x, y, z).rotation.y = phase;
}

function teaTable(scene, x, z, w) {
  for (const sign of [-1, 1]) block(scene, walnut, x + sign * w * 0.34, 0.26, z, 0.32, 0.52, 1.34);
  block(scene, walnut, x, 0.52, z, w - 0.14, 0.17, 1.77, 0.08);
  block(scene, honey, x, 0.63, z, w - 0.06, 0.12, 1.86, 0.059);
  block(scene, teal, x, 0.697, z, 1.26, 0.014, 1.83);
  for (const sign of [-1, 1]) {
    block(scene, brass, x, 0.706, z + sign * 0.824, 1.046, 0.008, 0.025);
    block(scene, brass, x + sign * 0.54, 0.706, z, 0.035, 0.008, 1.8);
    const cx = x + sign * 0.93,
      cz = z + sign * 0.18;
    disc(scene, porcelain, cx, 0.712, cz, 0.24, 0.044, 0.8);
    turned(scene, jade, cx, 0.734, cz, [
      [0.084, 0],
      [0.09, 0.034],
      [0.143, 0.095],
      [0.155, 0.18],
      [0.133, 0.18],
      [0.129, 0.143],
    ]);
    disc(scene, 0x823c26, cx, 0.882, cz, 0.132, 0.012);
    sculpt(scene, new TorusGeometry(0.053, 0.016, 5, 10), jade, cx + sign * 0.152, 0.835, cz);
  }
  disc(scene, brass, x, 0.73, z, 0.43, 0.055, 0.92);
  disc(scene, walnut, x, 0.76, z, 0.371, 0.012);
  turned(
    scene,
    porcelain,
    x,
    0.766,
    z,
    [
      [0.17, 0],
      [0.187, 0.032],
      [0.282, 0.102],
      [0.297, 0.203],
      [0.263, 0.292],
      [0.196, 0.335],
    ],
    16,
  );
  sculpt(scene, new TorusGeometry(0.146, 0.03, 6, 14), jade, x + 0.28, 0.963, z);
  disc(scene, jade, x, 1.132, z, 0.125, 0.074, 1.83);
  disc(scene, brass, x, 1.197, z, 0.075, 0.065, 0.63);
  disc(scene, porcelain, x - 0.31, 1.025, z, 0.064, 0.32, 1.9).rotation.z = 0.91;
}

export function paint({ width, height, cells, actors, exits }, scene) {
  scene.name = "Slateport City Pokémon Fan Club";
  scene.userData.indoor = true;
  const reserved = new Set([...actors, ...exits].map(({ x, z }) => z * width + x));
  const codes = cells.map(({ key }) => (key.startsWith("PokemonFanClub/") ? Number(key.slice(15)) : -1));
  const at = (x, z) => (x >= 0 && x < width && z >= 0 && z < height ? z * width + x : -1);
  const has = (i, ...keys) => keys.includes(codes[i]);
  const solid = (i) => codes[i] >= 0 && cells[i].collision && cells[i].elevation === 0 && !reserved.has(i);
  const seat = (i) => !reserved.has(i) && cells[i]?.elevation === 4 && !cells[i].collision;
  const rug = (i) => (codes[i] >= 552 && codes[i] <= 575) || (codes[i] >= 592 && codes[i] <= 615);
  function run(x, z, match, vertical = false) {
    let n = 0;
    while (match(at(x + (vertical ? 0 : n), z + (vertical ? n : 0)))) n++;
    return n;
  }

  // Broad maple boards under the carpet and threshold.
  const shades = [0xedd29e, 0xe9c994, 0xebcd99];
  for (let z = 0; z < height; z++) cloth(scene, shades[z % 3], (width - 1) / 2, z, width, 1, 0);

  const wall = (i) => solid(i) && has(i, 529, 530, 532);
  const panel = (i) => solid(i) && has(i, 541, 537, 538) && wall(i - width);
  const back = (i) => has(i, 600, 601, 602) && cells[i].elevation === 4 && !cells[i].collision;
  const table = (i) => solid(i) && has(i, 608, 609, 610);
  // Dampen the carpet at the feet of the furniture. Sample across row
  // boundaries so the falloff continues over the separate strips of pile.
  function underFurniture(x, z) {
    let light = 1;
    for (let row = Math.floor(z); row <= Math.ceil(z); row++)
      for (let col = Math.floor(x); col <= Math.ceil(x); col++) {
        const i = at(col, row);
        if (!rug(i) || (!solid(i) && !seat(i))) continue;
        const distance = (x - col) ** 2 + (z - row) ** 2;
        light = Math.min(light, 1 - 0.62 * Math.exp(-2.6 * distance));
      }
    return light;
  }
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      const i = at(x, z),
        left = at(x - 1, z),
        below = at(x, z + 1);
      if (rug(i) && !rug(left)) {
        const n = run(x, z, rug);
        cloth(scene, teal, x + (n - 1) / 2, z, n, 1, 0.009);
        cloth(scene, jade, x + (n - 1) / 2, z, n - 0.68, 1, 0.013, underFurniture);
        for (const edge of [x - 0.28, x + n - 0.72]) cloth(scene, brass, edge, z, 0.055, 1, 0.017);
        for (const dz of [-1, 1])
          if (!rug(at(x, z + dz))) {
            cloth(scene, teal, x + (n - 1) / 2, z + dz * 0.33, n, 0.34, 0.021);
            cloth(scene, brass, x + (n - 1) / 2, z + dz * 0.28, n - 0.44, 0.055, 0.025);
          }
      }
      if (wall(i) && !wall(left)) {
        const n = run(x, z, wall),
          mid = x + (n - 1) / 2;
        block(scene, 0xf4dba9, mid, 1.32, z, n, 2.64, 0.84);
        block(scene, walnut, mid, 2.64, z, n, 0.15, 0.97);
        block(scene, honey, mid, 0.59, z, n, 1.18, 0.94);
        block(scene, brass, mid, 1.22, z, n, 0.08, 0.97);
      }
      if (solid(i) && solid(below)) {
        const right = at(x + 1, z),
          diagonal = at(x + 1, z + 1);
        if (
          has(i, 576, 578) &&
          solid(right) &&
          solid(diagonal) &&
          has(right, codes[i] + 1) &&
          has(below, codes[i] + 8) &&
          has(diagonal, codes[i] + 9)
        )
          cupboard(scene, x + 0.5, z + 0.9, has(i, 578));
        if (has(i, 540) && has(below, 548, 549)) {
          block(scene, walnut, x, 1.05, z + 0.75, 0.62, 2.1, 0.66);
          block(scene, brass, x, 1.56, z + 0.75, 0.74, 0.12, 0.76);
          block(scene, porcelain, x, 1.82, z + 0.81, 0.65, 0.43, 0.71, 0.12);
        }
        if (has(i, 580, 581) && has(below, codes[i] + 8)) {
          disc(scene, honey, x, 0.33, z + 0.93, 0.43, 0.66, 0.68);
          disc(scene, jade, x, 0.69, z + 0.93, 0.47, 0.13);
          crown(scene, x, 0.98, z + 0.93, 0.345, 0.46, 1.32, teal, 0);
          crown(scene, x, 1.32, z + 0.93, 0.22, 0.36, 1.58, jade, Math.PI / 8);
        }
      }
      if (panel(i) && !panel(left)) {
        const n = run(x, z, panel),
          mid = x + (n - 1) / 2;
        block(scene, honey, mid, 0.48, z, n, 0.96, 0.97);
        block(scene, walnut, mid, 0.98, z, n, 0.09, 1);
      }
      if (panel(i)) {
        if (has(i, 537) && panel(at(x + 1, z)) && has(at(x + 1, z), 538)) {
          block(scene, walnut, x + 0.5, 1.87, z - 0.45, 1.86, 1.09, 0.3, 0.075);
          block(scene, teal, x + 0.5, 1.87, z - 0.28, 1.68, 0.93, 0.06);
          for (const dx of [-0.32, 0, 0.32])
            block(
              scene,
              dx ? brass : porcelain,
              x + 0.5 + dx,
              1.87,
              z - 0.23,
              dx ? 0.16 : 0.25,
              dx ? 0.16 : 0.25,
              0.06,
            ).rotation.z = Math.PI / 4;
        }
      }
      if (back(i) && has(i, 600)) {
        const n = run(x, z, back);
        if (n >= 2 && has(at(x + n - 1, z), 602)) {
          // An event may occupy the middle of an otherwise intact bench.
          for (let k = 0; k < n;) {
            const span = run(x + k, z, (j) => back(j) && seat(j));
            if (span) bay(scene, x + k + (span - 1) / 2, z, span, 0);
            k += span || 1;
          }
        }
      }
      if (seat(i) && has(i, 557, 558) && seat(below) && has(below, codes[i] + 8))
        bay(scene, x, z + 0.5, 2, has(i, 557) ? 1 : -1);
      if (table(i) && has(i, 608)) {
        const n = run(x, z, table);
        if (
          n >= 3 &&
          has(at(x + n - 1, z), 610) &&
          has(below, 604) &&
          run(x, z + 1, (j) => solid(j) && has(j, 604, 605, 606, 607)) === n &&
          has(at(x + n - 1, z + 1), 607)
        )
          teaTable(scene, x + (n - 1) / 2, z + 0.5, n);
      }
      if (solid(i) && has(i, 590, 591) && has(at(x, z - 1), codes[i] - 8)) {
        disc(scene, walnut, x, 0.22, z, 0.36, 0.44, 0.77);
        disc(scene, brass, x, 0.46, z, 0.38, 0.075);
        disc(scene, jade, x, 0.62, z, 0.29, 0.27, 1.18);
      }
      if (cells[i].key === "Building/6" && cells[at(x + 1, z)]?.key === "Building/7") {
        cloth(scene, velvet, x + 0.5, z, 2, 1, 0.009);
        cloth(scene, piping, x + 0.5, z - 0.35, 1.86, 0.055, 0.015);
      }
    }
}
