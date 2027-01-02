import { BoxGeometry, CylinderGeometry, TorusGeometry, Vector3 } from "three";
import { sculpt } from "../../brush/brush.mjs";

import { powerStation } from "./station.mjs";

const ink = 0x283643,
  steel = 0x96b5ba,
  brass = 0xe9b860,
  teal = 0x237779;
const oak = 0xb36742,
  honey = 0xedac67,
  cream = 0xffeaca;

function block(s, color, x, y, z, w, h, d, field = 0) {
  return sculpt(s, new BoxGeometry(w, h, d, Math.ceil(w / 2)), color, x, y, z, field);
}

function tube(s, color, radius, from, to) {
  const a = new Vector3(...from),
    b = new Vector3(...to);
  const m = a.clone().lerp(b, 0.5);
  const pipe = sculpt(s, new CylinderGeometry(radius, radius, a.distanceTo(b), 8), color, m.x, m.y, m.z);
  pipe.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), b.sub(a).normalize());
}

function wheel(s, x, y, z, r) {
  sculpt(s, new TorusGeometry(r, 0.045, 6, 24), ink, x, y, z);
  sculpt(s, new TorusGeometry(r - 0.05, 0.017, 5, 24), steel, x, y, z);
  for (let i = 0; i < 4; i++) block(s, steel, x, y, z, 2 * r, 0.016, 0.016).rotation.z = (i * Math.PI) / 4;
  tube(s, brass, 0.054, [x, y, z - 0.08], [x, y, z + 0.08]);
}

function stand(s, x, z, enamel) {
  block(s, ink, x, 0.055, z, 1.62, 0.11, 0.66);
  block(s, steel, x, 0.54, z - 0.18, 0.09, 0.98, 0.09);
  block(s, brass, x, 0.99, z - 0.09, 0.14, 0.1, 0.27);
  for (const side of [-1, 1]) wheel(s, x + side * 0.55, 0.54, z, 0.34);
  const rear = [-0.55, 0.54],
    crank = [-0.04, 0.51],
    seat = [-0.18, 1.01];
  const fork = [0.4, 0.94];
  for (const [a, b] of [
    [rear, crank],
    [rear, seat],
    [seat, crank],
    [seat, fork],
    [crank, fork],
    [fork, [0.55, 0.54]],
  ])
    tube(s, enamel, 0.037, [x + a[0], a[1], z], [x + b[0], b[1], z]);
  block(s, ink, x - 0.18, 1.06, z, 0.29, 0.09, 0.16);
  block(s, steel, x + 0.4, 1.06, z, 0.05, 0.26, 0.05);
  block(s, ink, x + 0.4, 1.19, z, 0.065, 0.065, 0.43);
  tube(s, steel, 0.1, [x - 0.04, 0.51, z], [x - 0.04, 0.51, z + 0.09]);
}

function counter(s, x, z, w) {
  block(s, ink, x, 0.08, z, w - 0.16, 0.16, 0.72);
  block(s, oak, x, 0.47, z, w - 0.08, 0.68, 0.81);
  block(s, honey, x, 0.87, z, w, 0.13, 0.96).name = "Counter";
  block(s, brass, x, 0.79, z + 0.43, w - 0.04, 0.035, 0.055);
  const count = Math.ceil(w / 1.5),
    span = (w - 0.16) / count;
  for (let i = 0; i < count; i++) {
    const center = x + (i - (count - 1) / 2) * span;
    block(s, 0x804432, center, 0.46, z + 0.41, span - 0.08, 0.48, 0.04);
    block(s, oak, center, 0.46, z + 0.44, span - 0.17, 0.39, 0.035);
    block(s, brass, center, 0.57, z + 0.47, 0.22, 0.04, 0.04);
  }
}

// A service rail and suspended rims above a continuous wainscot.
function rack(s, x, z, w) {
  block(s, teal, x, 0.54, z, w, 1.08, 1);
  block(s, cream, x, 1.63, z - 0.07, w, 1.1, 0.86);
  block(s, oak, x, 2.21, z, w, 0.09, 1);
  block(s, ink, x, 2.04, z + 0.38, w - 0.1, 0.055, 0.05);
  const n = Math.floor(w / 1.45);
  for (let i = 0; i < n; i++) {
    const cx = x + ((i - (n - 1) / 2) * w) / n;
    block(s, brass, cx, 1.98, z + 0.41, 0.045, 0.18, 0.09);
    wheel(s, cx, 1.52, z + 0.41, 0.39);
  }
}

export function paint(r, scene) {
  scene.userData.indoor = true;
  const { width, height, cells } = r;
  const reserved = new Set([...r.actors, ...r.exits].map((p) => p.z * width + p.x));
  const codes = cells.map((c) => {
    if (!/^BikeShop\/\d+$/.test(c.key)) throw Error("Unexpected bank " + c.key);
    return Number(c.key.slice(9));
  });
  const at = (x, z) => (x >= 0 && x < width && z >= 0 && z < height ? z * width + x : -1);
  const solid = (i) => cells[i]?.collision > 0 && !reserved.has(i);
  const open = (i) => cells[i]?.collision === 0 && cells[i].elevation === 3;
  // Both General/BikeShop layouts share the same primary. Identify the
  // utility interior by its coping over a wall face, even across empty bays.
  const plant = codes.some((k, i) => k === 543 && codes[i + width] === 551);
  if (plant) return powerStation(scene, r, codes, at, solid);
  function feature(x, z) {
    const i = at(x, z),
      k = codes[i],
      south = at(x, z + 1);
    if (k === 520) return "void";
    if ([96, 101].includes(cells[i].behavior) && open(i)) return "sill";
    if (!solid(i)) return "floor";
    if (cells[i].behavior === 128 && open(south) && open(at(x, z - 1))) return "desk";
    if (k >= 560 && k <= 565 && codes[i - width] === k - 8) return "rail";
    if (k === 584 || k === 585 || k === 587 || k === 588) {
      const left = at(x - Number(k === 585 || k === 588), z);
      if (
        left >= 0 &&
        (left % width) + 1 < width &&
        codes[left + 1] === codes[left] + 1 &&
        solid(left) &&
        solid(left + 1) &&
        open(left + 1 - width)
      )
        return "bench";
    }
    return k === 526 || k === 527 || k >= 595 ? "low" : "case";
  }

  for (let z = 0; z < height; z++) {
    for (let start = 0, end; start < width; start = end) {
      const kind = feature(start, z),
        level = cells[at(start, z)].elevation;
      end = start + 1;
      while (end < width && cells[at(end, z)].elevation === level && feature(end, z) === kind) end++;
      if (kind === "void") continue;
      const w = end - start,
        x = start + (w - 1) / 2;
      block(scene, 0xe6cfaa, x, -0.07, z, w, 0.14, 1, 1);
      if (kind === "floor") continue;
      if (kind === "sill") {
        block(scene, teal, x, 0.006, z, w, 0.012, 0.96);
        for (const dz of [-0.39, 0.39]) block(scene, brass, x, 0.016, z + dz, w, 0.008, 0.04);
      } else if (kind === "desk") counter(scene, x, z, w);
      else if (kind === "rail") rack(scene, x, z, w);
      else if (kind === "bench" && w >= 2) stand(scene, x, z, open(at(start, z + 1)) ? 0xd64e36 : teal);
      else {
        const h = kind === "low" ? 0.42 : 1.12;
        block(scene, teal, x, h / 2, z, w, h, 1);
        block(scene, honey, x, h, z, w, 0.09, 0.98);
      }
    }
  }
}
