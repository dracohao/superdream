import { BoxGeometry, CylinderGeometry, IcosahedronGeometry, Mesh, MeshBasicMaterial } from "three";

const bank = "PrettyPetalFlowerShop/";
const walnut = 0x684638,
  cedar = 0xa66344,
  honey = 0xe3a966,
  sage = 0x538471;
const leaf = [0x317263, 0x70a050, 0xaac95d, 0x438658];
const petals = [0xff8767, 0xffce54, 0xffeee0, 0xdf5777];

// Return a solid feature only on the blocked plane. Several foreground
// plant and counter tiles are overlays on walkable floor.
function feature(cell) {
  if (!cell || cell.collision !== 1 || cell.elevation !== 0 || !cell.key.startsWith(bank)) return;
  const code = Number(cell.key.slice(bank.length));
  if (cell.behavior === 128 && cell.layer === 1 && [559, 567, 575].includes(code)) return "desk";
  if (cell.behavior !== 0) return;
  if (!cell.layer && code >= 528 && code <= 534) return "beam";
  if (code >= 535 && code <= 542 && cell.layer === Number(code === 535 || code === 542)) return "wall";
  if (cell.layer !== 1) return;
  if ([582, 583].includes(code)) return "return";
  if ([547, 548, 551, 563, 564].includes(code)) return "shelf";
  if ([555, 556, 571, 572].includes(code)) return "stock";
  if ([549, 557, 558, 565, 566].includes(code)) return "display";
}

export function paint({ width, height, cells, actors, exits }, scene) {
  scene.userData.indoor = true;
  const reserved = new Set([...actors, ...exits].map(({ x, z }) => x + "," + z));
  const at = (x, z) =>
    x >= 0 && x < width && z >= 0 && z < height && !reserved.has(x + "," + z)
      ? cells[z * width + x]
      : undefined;
  const kind = (x, z) => feature(at(x, z));
  const is = (x, z, n) => at(x, z)?.key === bank + n;
  const cube = new BoxGeometry(),
    bud = new IcosahedronGeometry(1);
  const clay = new CylinderGeometry(0.22, 0.15, 0.31, 9);
  const rim = new CylinderGeometry(0.245, 0.235, 0.075, 9);
  const materials = new Map();
  function shape(geometry, color, x, y, z, w = 1, h = 1, d = 1) {
    if (!materials.has(color)) materials.set(color, new MeshBasicMaterial({ color }));
    const mesh = new Mesh(geometry, materials.get(color));
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    scene.add(mesh);
    return mesh;
  }
  const box = (...args) => shape(cube, ...args);
  const oval = (...args) => shape(bud, ...args);

  // Long staggered fir boards, with narrow dark joints and a flush threshold.
  box(walnut, (width - 1) / 2, -0.09, (height - 1) / 2, width, 0.1, height);
  for (let row = 0; row < height * 2; row++) {
    for (let x = 0; x < width;) {
      const length = Math.min(width - x, x ? 3.6 : 1.1 + ((row * 1.37) % 2.8));
      box(
        [0xdba875, 0xe4b781, 0xe2b17c, 0xe9bd8b][(row + Math.floor(x)) % 4],
        x + length / 2 - 0.5,
        -0.025,
        row / 2 - 0.25,
        length - 0.014,
        0.05,
        0.49,
      ).userData.fieldMaterial = 1;
      x += length;
    }
  }
  function window(x, z, w) {
    box(cedar, x, 1.58, z, w, 1.66, 0.18).name = "window";
    box(0xffe097, x, 1.58, z + 0.1, w - 0.16, 1.49, 0.05);
    box(0xfff4c6, x, 1.93, z + 0.13, w - 0.16, 0.76, 0.025);
    box(honey, x, 1.56, z + 0.15, w, 0.075, 0.075);
    box(honey, x, 1.58, z + 0.16, 0.075, 1.5, 0.08);
    box(walnut, x, 0.77, z + 0.13, w + 0.12, 0.11, 0.38);
    for (const side of [-1, 1]) {
      const root = x + side * (w / 2 - 0.13);
      for (let i = 0; i < (side < 0 ? 8 : 5); i++) {
        const u = root + 0.06 * Math.sin(i * 0.96),
          y = 2.59 - i * 0.165;
        box(leaf[0], u, y, z + 0.24, 0.065, 0.2, 0.05);
        const sign = i % 2 ? -1 : 1;
        oval(leaf[i % 4], u + sign * 0.083, y - 0.035, z + 0.27, 0.106, 0.165, 0.062).rotation.z =
          sign * 0.83;
      }
    }
  }
  function pot(x, y, z, seed, bloom) {
    shape(clay, seed % 3 ? 0xbc5d42 : sage, x, y + 0.155, z);
    shape(rim, seed % 3 ? 0xee9761 : 0x90b998, x, y + 0.29, z);
    oval(0x563c32, x, y + 0.325, z, 0.217, 0.02, 0.217);
    const top = y + 0.51 + 0.06 * (seed % 4);
    for (let i = 0; i < 6; i++) {
      const angle = seed + i * 2.4;
      const blade = oval(
        leaf[(seed + i) % 4],
        x + 0.118 * Math.sin(angle),
        y + 0.46,
        z + 0.118 * Math.cos(angle),
        0.105,
        0.22 + i * 0.012,
        0.065,
      );
      blade.rotation.set(0.62 + i * 0.075, angle, 0, "YXZ");
    }
    if (!bloom) return;
    box(leaf[0], x, (top + y + 0.44) / 2, z, 0.04, top - y - 0.2, 0.04);
    for (let i = 0; i < 5; i++) {
      const angle = i * Math.PI * 0.4 + seed;
      oval(
        petals[seed % 4],
        x + 0.111 * Math.sin(angle),
        top + 0.08 + 0.067 * Math.cos(angle),
        z - 0.083 * Math.cos(angle),
        0.093,
        0.072,
        0.091,
      );
    }
    oval(0xffbf37, x, top + 0.12, z + 0.041, 0.078, 0.076, 0.07);
  }

  for (let z = 0; z < height; z++)
    for (let x = 0; x < width;) {
      const type = kind(x, z);
      if (!type) {
        if (
          at(x, z)?.key === "Building/6" &&
          at(x + 1, z)?.key === "Building/7" &&
          [at(x, z), at(x + 1, z)].every(
            (c) => c.behavior === 101 && !c.layer && !c.collision && !c.elevation,
          )
        )
          box(sage, x + 0.5, 0.005, z, 1.92, 0.01, 0.86);
        x++;
        continue;
      }
      let end = x + 1;
      while (type !== "desk" && kind(end, z) === type) end++;
      const w = end - x,
        mid = x + (w - 1) / 2;
      if (type === "beam") {
        box(sage, mid, 1.31, z, w, 2.62, 0.85);
        box(walnut, mid, 2.64, z, w, 0.16, 1);
        box(honey, mid, 2.49, z + 0.44, w, 0.08, 0.08);
        for (let i = x; i < end; i++) {
          if (is(i, z, 532) || is(i, z, 533) || is(i, z, 529) || i === x || i === end - 1)
            box(cedar, i, 1.28, z + 0.43, 0.18, 2.56, 0.13);
          const wide =
            i + 3 < end && is(i, z, 532) && is(i + 1, z, 531) && is(i + 2, z, 531) && is(i + 3, z, 533);
          const pair = i + 1 < end && is(i, z, 534) && is(i + 1, z, 534);
          if (wide || pair) {
            const start = wide ? i + 1 : i;
            if ([start, start + 1].every((u) => ["wall", "shelf"].includes(kind(u, z + 1))))
              window(start + 0.5, z + 0.48, wide ? 2.68 : 1.86);
          }
        }
      } else if (type === "wall") {
        box(sage, mid, 0.34, z, w, 0.68, 0.88);
        box(honey, mid, 0.68, z, w, 0.075, 0.94);
      } else if (type === "desk" || type === "return") {
        const vertical = type === "desk";
        if (!vertical || kind(x, z - 1) !== "desk") {
          let depth = 1;
          while (vertical && kind(x, z + depth) === "desk") depth++;
          const center = z + (depth - 1) / 2;
          box(walnut, mid, 0.36, center, w - 0.17, 0.72, depth - 0.12);
          box(sage, mid, 0.38, center, w - 0.13, 0.48, depth - 0.08);
          box(honey, mid, 0.79, center, w - 0.04, 0.15, depth - 0.03).name = "counter";
          if (vertical && depth >= 2) {
            // Open order book with a ribbon marker.
            for (const s of [-1, 1]) box(0xffefce, x, 0.89, z + s * 0.15, 0.47, 0.05, 0.28);
            box(0xbf4754, x + 0.14, 0.925, z + 0.08, 0.035, 0.025, 0.38);
          } else if (!vertical && w > 1) pot(x, 0.87, z, 7, true);
        }
      } else {
        const back = type === "shelf";
        const tier =
          type === "display" &&
          Array.from({ length: w }, (_, i) => x + i).every(
            (u) =>
              kind(u, z + 1) === "display" &&
              ((is(u, z, 549) && is(u, z + 1, 557)) ||
                (is(u, z, 557) && is(u, z + 1, 565)) ||
                (is(u, z, 558) && is(u, z + 1, 566))),
          );
        const level = back ? 0.85 : tier ? 0.48 : type === "stock" ? 0.39 : 0.22;
        box(walnut, mid, level / 2, z, w - 0.15, level, 0.69);
        box(cedar, mid, level, z, w - 0.05, 0.1, 0.87);
        box(honey, mid, level - 0.065, z + 0.36, w - 0.11, 0.055, 0.06);
        const count = Math.floor(w * 1.28);
        for (let j = 0; j < count; j++) {
          const seed = 13 * x + 7 * z + 5 * j;
          pot(
            x - 0.5 + ((j + 0.5) * w) / count,
            level + 0.05,
            z + 0.064 * Math.sin(seed),
            seed,
            back || (type === "display" && seed % 3 !== 0),
          );
        }
      }
      x = end;
    }
}
