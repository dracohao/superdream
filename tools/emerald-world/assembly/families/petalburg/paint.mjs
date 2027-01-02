import { BoxGeometry, Color, Float32BufferAttribute, IcosahedronGeometry, PlaneGeometry } from "three";
import { sculpt } from "../../brush/brush.mjs";
import { cottage } from "../../houses/cottage.mjs";

// The two banks use full metatile numbers, including the secondary offset.
function code(cell) {
  const [bank, number] = cell.key.split("/");
  const n = Number(number);
  if (!Number.isInteger(n) || bank !== (n < 512 ? "General" : "Petalburg"))
    throw Error("Unexpected Petalburg bank or key " + cell.key);
  return n;
}

const trees = new Set([468, 469, 470, 471, 476, 477, 484, 485, 486, 487, 498, 499, 508, 509]);
const fences = new Set([575, 580, 581, 582, 588, 589, 590, 596, 597, 598]);
const trail = new Set([464, 465, 466, 472, 473, 474, 480, 481, 482, 625, 626, 632, 633]);
const paving = new Set([280, 281, 282, 288, 289, 290, 296, 297, 298, 594, 595]);
const frontage = new Set([
  19, 32, 33, 34, 65, 66, 67, 96, 97, 98, 99, 458, 459, 461, 535, 550, 551, 552, 553, 554, 555, 564, 565, 568,
  569, 570, 584, 585, 644, 646, 647, 655,
]);

function surface(c) {
  const n = code(c);
  if (c.behavior === 16 && c.layer && c.elevation === 1) return "pond";
  if (c.collision) {
    if (trees.has(n)) return "grove";
    if (fences.has(n)) return "rail";
    if (c.layer === 1 && [56, 59, 62].includes(c.behavior)) return c.behavior === 56 ? "east" : "south";
    if ([3, 305, 612, 613].includes(n)) return "sign";
    if (n === 653) return "soil";
    if (n === 7) return "hedge";
    return "wall";
  }
  if (c.elevation === 3) {
    if (trail.has(n)) return "trail";
    if (paving.has(n) || n === 513) return "stone";
    if (c.behavior === 2) return "grass";
    if (n === 4 && c.layer === 1) return "bloom";
    if (n === 2) return "bank";
    if ([275, 276, 277, 652, 654].includes(n)) return "soil";
  }
  return "lawn";
}

const colors = {
  lawn: 0x99ca6d,
  grove: 0x649c61,
  grass: 0x70ac54,
  pond: 0x51b8bb,
  stone: 0xe2c596,
  trail: 0xe9ce96,
  soil: 0xb68456,
  bank: 0x80ba68,
};
const pebble = new IcosahedronGeometry(1, 0);
function oval(scene, tint, x, y, z, w, h, d, field = 0) {
  const mesh = sculpt(scene, pebble, tint, x, y, z, field);
  mesh.scale.set(w, h, d);
  return mesh;
}
function timber(scene, tint, x, y, z, w, h, d) {
  return sculpt(scene, new BoxGeometry(w, h, d), tint, x, y, z);
}
function noise(x, z) {
  const t = Math.sin(78.23 * x + 93.71 * z + 4.2) * 3491;
  return t - Math.floor(t);
}

// Public halls have a stepped metal roof and glazed entrance set back from the warp.
function hall(scene, door, x, z, mid, width, depth) {
  const roof = new Map([
    [65, 0x438dab],
    [97, 0xcc5543],
    [461, 0x577f87],
    [585, 0x72939a],
  ]).get(door);
  const back = z - 0.51 - depth / 2;
  timber(scene, 0xffdda2, mid, 1, back, width, 2, depth);
  timber(scene, 0x795048, mid, 0.18, back, width + 0.08, 0.36, depth + 0.08);
  for (let i = 0; i < 3; i++)
    timber(scene, roof, mid, 2.06 + i * 0.23, back, width + 0.32 - i * 0.31, 0.26, depth + 0.32 - i * 0.53);
  for (const side of [-1, 1]) {
    timber(scene, 0x70504a, x + side * 0.58, 1, z - 0.41, 0.13, 2, 0.18);
    for (let u = x + side * 1.16; Math.abs(u - mid) < width / 2 - 0.34; u += side * 0.85) {
      timber(scene, 0x845348, u, 1.17, z - 0.46, 0.76, 0.94, 0.13);
      timber(scene, 0x76b9b9, u, 1.2, z - 0.38, 0.62, 0.74, 0.05);
      timber(scene, 0xffefbd, u, 1.29, z - 0.34, 0.64, 0.06, 0.04);
    }
  }
  timber(scene, 0x365659, x, 0.93, z - 0.43, 1, 1.86, 0.18);
  timber(scene, 0xf7c56f, x, 1.5, z - 0.32, 0.87, 0.4, 0.05);
  timber(scene, roof, x, 1.94, z - 0.24, 1.64, 0.16, 0.68);
  oval(scene, 0xffefbd, x, 2.28, z - 0.27, 0.33, 0.33, 0.1);
  oval(scene, roof, x, 2.28, z - 0.19, 0.18, 0.18, 0.08);
}

function flower(scene, x, z, t) {
  const tint = t < 0.45 ? 0xff9876 : t < 0.8 ? 0xffefc2 : 0xffcd50;
  for (let i = 0; i < 4; i++) {
    const a = t * 6 + (i * Math.PI) / 2;
    oval(scene, tint, x + 0.068 * Math.cos(a), 0.143, z + 0.068 * Math.sin(a), 0.078, 0.054, 0.078);
  }
  oval(scene, 0xffb433, x, 0.18, z, 0.05, 0.05, 0.05);
  oval(scene, 0x519856, x, 0.067, z, 0.18, 0.09, 0.12);
}

export function paint(reading, scene) {
  const { width: w, height: h, cells, actors, exits, border } = reading;
  const kinds = cells.map(surface),
    fringe = border.map(surface);
  const inside = (x, z) => x >= 0 && x < w && z >= 0 && z < h;
  const at = (x, z) => (inside(x, z) ? kinds[z * w + x] : fringe[(z & 1) * 2 + (x & 1)]);
  const occupied = new Set([...actors, ...exits].map(({ x, z }) => z * w + x));
  for (const { x, z } of exits) occupied.add((z + 1) * w + x);
  const clear = (x, z) => inside(x, z) && !occupied.has(z * w + x);
  scene.userData.indoor = false;
  const doors = (scene.userData.buildings = []);

  for (const { x, z } of exits) {
    const c = cells[z * w + x],
      door = code(c);
    if (c.behavior !== 105 || at(x, z) !== "wall" || !frontage.has(door)) continue;
    const facade = (u) => at(u, z) === "wall" && frontage.has(code(cells[z * w + u]));
    let left = x,
      right = x;
    while (left > 0 && facade(left - 1)) left--;
    while (right + 1 < w && facade(right + 1)) right++;
    // The gym has walkable aprons beside its inset entrance.
    if (door === 461) {
      while (left > 0 && at(left - 1, z - 1) === "wall") left--;
      while (right + 1 < w && at(right + 1, z - 1) === "wall") right++;
    }
    let depth = 0;
    rows: while (depth < 6 && z > depth) {
      for (let u = left; u <= right; u++)
        if (at(u, z - depth - 1) !== "wall" || !clear(u, z - depth - 1)) break rows;
      depth++;
    }
    const mid = (left + right) / 2,
      width = right - left + 0.62;
    if (depth < 2 || x === left || x === right) continue;
    doors.push([x, z]);
    if ([33, 584, 647].includes(door)) {
      const house = cottage(z * w + x, width, depth, x - mid);
      house.position.set(x, 0, z - 0.61);
      scene.add(house);
    } else hall(scene, door, x, z, mid, width, depth);
  }

  // One continuous strip per ground run. Shared corner light keeps the wash
  // continuous across rows and darkens the water beneath overhanging trees.
  function shade(x, z, kind) {
    let light = 0.99 + 0.046 * Math.sin(x * 0.59 + z * 0.41) + 0.027 * Math.cos(x * 0.82 - z * 0.64);
    for (const u of [x - 1, x])
      for (const v of [z - 1, z]) {
        const near = at(u, v);
        if (near === "grove" || near === "wall") light -= 0.078;
        if (kind === "pond" && near !== "pond") light += 0.19;
      }
    return new Color(colors[kind] ?? colors.lawn).multiplyScalar(light).toArray();
  }
  for (let z = 0; z < h; z++)
    for (let x = 0, end; x < w; x = end) {
      const k = at(x, z);
      end = x + 1;
      while (end < w && at(end, z) === k) end++;
      const n = end - x,
        mid = x + (n - 1) / 2;
      const plane = new PlaneGeometry(n, 1, n).rotateX(-Math.PI / 2),
        rgb = [];
      for (const v of [z, z + 1]) for (let u = x; u <= end; u++) rgb.push(...shade(u, v, k));
      plane.setAttribute("color", new Float32BufferAttribute(rgb, 3));
      sculpt(scene, plane, 0xffffff, mid, 0, z, k === "pond" ? 0 : 1);

      if (k === "south") {
        timber(scene, 0x9a6648, mid, 0.125, z + 0.14, n, 0.25, 0.48);
        timber(scene, 0x84bc54, mid, 0.27, z + 0.09, n, 0.1, 0.61);
      }
      for (let u = x; u < end; u++) {
        if (!clear(u, z)) continue;
        const t = noise(u, z),
          s = noise(z + 1, u);
        if (k === "grove" && (u - x) % 2 === 0) {
          const paired = u + 1 < end && clear(u + 1, z);
          const cx = u + (paired ? 0.5 : 0) + 0.23 * (s - 0.5);
          const radius = paired ? 1.05 + 0.23 * t : 0.62;
          const high = (at(u, z + 1) === "grove" ? 1.46 : 0.94) + s * 0.32;
          timber(scene, 0x77533c, cx, 0.43, z, 0.4, 0.86, 0.4);
          oval(scene, 0x326c50, cx, high, z, radius, 0.85, 0.91, 5);
          oval(
            scene,
            t > 0.5 ? 0x559e56 : 0x499653,
            cx - 0.29 + 0.35 * t,
            high + 0.48,
            z - 0.24 + 0.32 * s,
            radius * 0.89,
            0.76 + t * 0.35,
            0.81,
            5,
          );
          oval(
            scene,
            0x86ba54,
            cx + 0.39 - 0.44 * s,
            high + 0.94 + t * 0.29,
            z + 0.1,
            radius * 0.58,
            0.46,
            0.54,
            5,
          );
        } else if (k === "trail" || k === "stone") {
          // Worn margins, leaving the centre and connected ends uninterrupted.
          for (const [dx, dz] of [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ]) {
            if (!inside(u + dx, z + dz) || at(u + dx, z + dz) !== "lawn") continue;
            oval(
              scene,
              0xccaa77,
              u + dx * 0.445,
              0.012,
              z + dz * 0.445,
              dx ? 0.056 : 0.18 + t * 0.32,
              0.018,
              dz ? 0.056 : 0.2 + s * 0.3,
            );
            if (t < 0.35) oval(scene, 0xffe3b2, u + dx * 0.27, 0.016, z + dz * 0.27, 0.088, 0.021, 0.06);
          }
        } else if (k === "pond") {
          if (at(u, z - 1) !== "pond" || at(u - 1, z) !== "pond") {
            oval(scene, 0x36998d, u - 0.26, 0.014, z - 0.24, 0.24, 0.018, 0.17);
            if (s < 0.42) oval(scene, 0x95cc6c, u - 0.23, 0.04, z - 0.24, 0.16, 0.025, 0.14);
          } else if (t < 0.18) oval(scene, 0xb5eddb, u, 0.018, z + s - 0.5, 0.19, 0.015, 0.035);
        } else if (k === "rail") {
          timber(scene, 0x89533a, u, 0.36, z, 0.16, 0.72, 0.16);
          for (const [dx, dz] of [
            [1, 0],
            [0, 1],
          ])
            if (clear(u + dx, z + dz) && at(u + dx, z + dz) === k)
              timber(scene, 0xc78848, u + dx / 2, 0.46, z + dz / 2, dx || 0.11, 0.16, dz || 0.11);
        } else if (k === "east") {
          timber(scene, 0x996347, u, 0.13, z, 0.52, 0.26, 1);
          timber(scene, 0x8cbe55, u, 0.29, z, 0.65, 0.1, 1);
        } else if (k === "sign") {
          timber(scene, 0x895435, u, 0.4, z, 0.14, 0.8, 0.14);
          timber(scene, 0xd69a59, u, 0.76, z, 0.82, 0.5, 0.14);
          timber(scene, 0xffdf99, u, 0.78, z + 0.08, 0.68, 0.32, 0.04);
        } else if (k === "hedge") {
          oval(scene, 0x55964c, u, 0.32, z, 0.63, 0.47, 0.6);
        } else if (k === "grass") {
          for (let i = 0; i < 5; i++)
            oval(
              scene,
              i % 2 ? 0x559944 : 0x98cb50,
              u + noise(u + i, z) - 0.5,
              0.12,
              z + noise(z - i, u) - 0.5,
              0.13,
              0.19 + 0.17 * noise(i + u, z),
              0.09,
            ).rotation.z = s - 0.5;
        } else if (
          k === "bloom" ||
          (k === "bank" && s < 0.55) ||
          (k === "lawn" && at(u, z + 1) === "south" && t < 0.5)
        ) {
          flower(scene, u - 0.19, z + s * 0.48 - 0.24, t);
          flower(scene, u + 0.19, z + 0.22 - t * 0.44, s);
        }
      }
    }
}
