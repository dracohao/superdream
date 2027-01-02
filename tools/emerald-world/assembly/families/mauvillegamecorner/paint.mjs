import { BoxGeometry, CylinderGeometry, PlaneGeometry } from "three";
import { sculpt } from "../../brush/brush.mjs";

const ink = 0x202039,
  shell = 0x453859,
  brass = 0xf4ac65;
const mint = 0x74ffe1,
  rose = 0xff6587,
  felt = 0x176164;

function block(scene, x, y, z, w, h, d, color) {
  return sculpt(scene, new BoxGeometry(w, h, d, Math.ceil(w / 4), 1, Math.ceil(d / 4)), color, x, y, z);
}

function disc(scene, x, y, z, radius, h, color) {
  return sculpt(scene, new CylinderGeometry(radius, radius, h, 16), color, x, y, z);
}

// Local X points out towards the player. Keep even the shelf inside the footprint.
function terminal(scene, x, z, side, light) {
  const part = (offset, y, w, h, d, color) => block(scene, x + side * offset, y, z, w, h, d, color);
  part(-0.12, 0.76, 0.64, 0.89, 0.91, shell);
  part(0.12, 0.94, 0.23, 0.53, 0.81, ink).rotation.z = side * 0.17;
  part(0.23, 0.94, 0.04, 0.37, 0.66, light).rotation.z = side * 0.17;
  for (const dz of [-0.19, 0, 0.19])
    block(scene, x + side * 0.26, 0.94, z + dz, 0.025, 0.22, 0.12, 0xfff0bf).rotation.z = side * 0.17;
  part(0.27, 0.62, 0.38, 0.09, 0.86, brass);
  disc(scene, x + side * 0.35, 0.69, z + 0.23, 0.065, 0.05, rose);
  part(-0.08, 1.24, 0.78, 0.1, 0.94, ink);
  part(0.18, 1.3, 0.15, 0.025, 0.7, light);
}

function wheel(scene, x, z, length) {
  block(scene, x, 0.61, z, 1.92, 0.12, length - 0.06, brass);
  block(scene, x, 0.68, z, 1.78, 0.04, length - 0.2, felt);
  disc(scene, x, 0.73, z, 0.76, 0.08, ink);
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8;
    block(
      scene,
      x + 0.59 * Math.sin(a),
      0.79,
      z + 0.59 * Math.cos(a),
      0.19,
      0.04,
      0.22,
      i === 0 ? mint : i % 2 ? rose : shell,
    ).rotation.y = a;
  }
  disc(scene, x, 0.8, z, 0.43, 0.07, brass);
  disc(scene, x, 0.88, z, 0.14, 0.14, ink);
}

export function paint(reading, scene) {
  const { width, height, cells, actors, exits, border } = reading;
  if (!border.every((c) => c.key === "Building/1")) throw Error("Unexpected Game Corner border");
  scene.userData.indoor = true;
  scene.name = "Game Corner";
  if (cells.some((c) => !c.key.startsWith("MauvilleGameCorner/")))
    throw Error("Unexpected Game Corner cell bank");
  const reserved = new Set([...actors, ...exits].map((p) => p.z * width + p.x));
  const at = (x, z) => {
    const i = z * width + x;
    if (x >= 0 && x < width && z >= 0 && z < height && !reserved.has(i)) return cells[i];
  };
  const key = (n) => "MauvilleGameCorner/" + n;
  const blocked = (c) => c?.collision === 1 && c.elevation === 0;
  const open = (c) => c?.collision === 0 && c.elevation === 3;
  const machines = new Set();
  const index = (x, z) => z * width + x;

  sculpt(
    scene,
    new PlaneGeometry(width, height, Math.ceil(width / 4), Math.ceil(height / 4)).rotateX(-Math.PI / 2),
    0x403351,
    (width - 1) / 2,
    0,
    (height - 1) / 2,
    1,
  );

  // Thin twin lines mark the entrance without raising either warp.
  for (const { x, z } of exits) {
    const c = cells[index(x, z)];
    if (open(c) && c.behavior === 101 && [key(518), key(519)].includes(c.key)) {
      for (const dz of [0.22, 0.35]) block(scene, x, 0.003, z + dz, 1, 0.006, 0.045, mint);
    }
  }

  function pair(x, z, left, behavior) {
    return [0, 1].every((dx) => {
      const c = at(x + dx, z);
      return blocked(c) && c.layer === 1 && c.behavior === behavior && c.key === key(left + dx);
    });
  }
  for (let x = 0; x < width; x++) {
    for (let z = 0; z < height; z++) {
      const reels = pair(x, z, 556, 137);
      if (!reels && !pair(x, z, 546, 138)) continue;
      let end = z + 1;
      while (pair(x, end, reels ? 556 : 554, reels ? 137 : 138)) end++;
      if (!pair(x, end, reels ? 564 : 562, reels ? 137 : 138)) continue;
      const length = end - z + 1,
        mid = (z + end) / 2;
      for (let row = z; row <= end; row++) {
        machines.add(index(x, row));
        machines.add(index(x + 1, row));
      }
      block(scene, x + 0.5, 0.28, mid, 1.82, 0.56, length - 0.04, ink).name = reels
        ? "reel bank"
        : "wheel table";
      if (!reels) wheel(scene, x + 0.5, mid, length);
      for (const side of [-1, 1]) {
        const edge = side < 0 ? x : x + 1;
        const light = reels ? rose : mint;
        block(scene, edge + side * 0.43, 0.12, mid, 0.07, 0.08, length - 0.16, light);
        let start = z;
        for (let row = z; row <= end; row++) {
          if (reels) terminal(scene, edge, row, side, row === end ? brass : light);
          const seat = at(edge + side, row);
          if (!open(seat)) {
            start = row + 1;
            continue;
          }
          if (row === end || !open(at(edge + side, row + 1))) {
            block(scene, edge + side * 0.55, 0.003, (start + row) / 2, 0.05, 0.006, row - start + 1, light);
          }
          // Flat upholstery inlays leave walkable chair cells at floor height.
          if (reels && seat.key === key(side < 0 ? 550 : 551)) {
            const cx = edge + side * 0.92;
            disc(scene, cx, 0.004, row, 0.32, 0.008, brass).name = "seat";
            disc(scene, cx, 0.01, row, 0.27, 0.006, 0xa33c65);
          }
        }
      }
      z = end;
    }
  }

  function role(x, z) {
    const c = at(x, z);
    if (!c || machines.has(index(x, z))) return;
    if (!blocked(c)) return;
    if (c.behavior === 128 || c.key === key(596) || c.key === key(599)) return "counter";
    if (c.behavior === 228) return "plant";
    return "wall";
  }
  for (let z = 0; z < height; z++) {
    for (let x = 0; x < width;) {
      const type = role(x, z);
      if (!type) {
        x++;
        continue;
      }
      let end = x + 1;
      while (end < width && role(end, z) === type) end++;
      const n = end - x,
        mid = x + (n - 1) / 2;
      if (type === "counter") {
        block(scene, mid, 0.34, z, n, 0.68, 0.85, shell);
        block(scene, mid, 0.71, z, n, 0.09, 0.96, brass);
        block(scene, mid, 0.48, z + 0.43, n - 0.14, 0.055, 0.04, mint);
      } else if (type === "plant") {
        disc(scene, mid, 0.24, z, 0.32, 0.48, brass);
        for (const dx of [-0.21, 0, 0.21])
          disc(scene, mid + dx, 0.65, z, 0.18, dx ? 0.5 : 0.84, felt).rotation.z = -dx;
      } else {
        block(scene, mid, 0.76, z, n, 1.52, 1, shell);
        block(scene, mid, 1.58, z, n, 0.12, 1, ink);
        block(scene, mid, 1.65, z + 0.36, n - 0.06, 0.02, 0.1, rose);
      }
      x = end;
    }
  }
}
