import { BoxGeometry, CylinderGeometry, PlaneGeometry } from "three";
import { sculpt } from "../../brush/brush.mjs";

const brass = 0xe4b567,
  slate = 0x454451,
  clay = 0xb76949,
  chalk = 0xf1d59e;
const gym = (n) => "RustboroGym/" + n;
const keys = (...codes) => new Set(codes.map(gym));
const back = keys(517, 518, 519, 543);
const face = keys(525, 526, 527, 551);
const bed = keys(541, 544, 545, 546, 547, 548, 549, 561);
const lip = keys(552, 553, 554, 555);
const jamb = keys(520, 524, 528, 532);
const dais = keys(521, 522, 523, 529, 530, 531);
const paving = keys(
  513,
  514,
  515,
  516,
  534,
  536,
  537,
  538,
  539,
  542,
  556,
  557,
  558,
  559,
  560,
  562,
  563,
  564,
  565,
  567,
);

function surface(c, reserved) {
  const { key, behavior, layer, elevation, collision } = c;
  if (!collision && elevation === 3) {
    if (!layer && behavior === 101 && (key === "Building/6" || key === "Building/7")) return "sill";
    if (!behavior && !layer && paving.has(key)) return "floor";
    if (!behavior && layer === 1 && dais.has(key)) return "court";
  }
  if (reserved) return "floor";
  if (collision === 1 && behavior === 0) {
    if (elevation === 3 && layer === 1 && jamb.has(key)) return "plinth";
    if (!elevation) {
      if ((bed.has(key) && !layer) || (lip.has(key) && layer === 1)) return "basin";
      if (layer === 1 && key === gym(550)) return "stand";
      if (layer === 1 && (key === gym(533) || key === gym(535))) return "buttress";
      if (layer === Number(key === gym(543) || key === gym(551))) {
        if (back.has(key)) return "back";
        if (face.has(key)) return "wall";
      }
    }
  }
  throw Error("Unsupported RustboroGym cell " + key);
}

// Scan equal spans along either axis. An absent edge ends the current run.
function spans(lines, length, sample, draw) {
  for (let row = 0; row < lines; row++) {
    for (let i = 0; i < length;) {
      const kind = sample(i, row);
      let end = i + 1;
      while (end < length && sample(end, row) === kind) end++;
      if (kind) draw((i + end - 1) / 2, row, end - i, kind);
      i = end;
    }
  }
}

export function paint({ cells, width, height, actors, exits }, scene) {
  scene.userData.indoor = true;
  const clear = new Set([...actors, ...exits].map(({ x, z }) => z * width + x));
  const kinds = cells.map((c, i) => surface(c, clear.has(i)));
  const at = (x, z) => (x >= 0 && x < width && z >= 0 && z < height ? kinds[z * width + x] : null);
  const block = (x, y, z, w, h, d, color) => sculpt(scene, new BoxGeometry(w, h, d), color, x, y, z);
  const facet = (x, y, z, top, base, h, color, sides = 8) =>
    sculpt(scene, new CylinderGeometry(top, base, h, sides, 1, false, Math.PI / sides), color, x, y, z);

  // Continuous sediment seams across the cut face. Displace both sides of
  // each shared seam by the same amount, keeping the cap and foot level.
  function strata(x, z, w) {
    let bottom = 0;
    for (const [top, color, depth] of [
      [0.3, slate, 0.98],
      [0.78, 0x995c49, 0.91],
      [0.89, brass, 0.94],
      [1.48, 0xc07a55, 0.9],
      [1.67, 0x905651, 0.95],
      [2.13, 0xd29668, 0.9],
      [2.3, chalk, 0.99],
    ]) {
      const g = new BoxGeometry(w, top - bottom, depth, w * 2);
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const y = p.getY(i) > 0 ? top : bottom;
        const u = x + p.getX(i);
        p.setY(i, y === 0 || y === 2.3 ? y : y + 0.09 * Math.sin(u * 1.35 + y));
      }
      g.computeVertexNormals();
      sculpt(scene, g, color, x, 0, z);
      bottom = top;
    }
  }

  spans(height, width, at, (x, z, w, kind) => {
    const tint = { court: 0x36827b, sill: clay, basin: 0x71605c }[kind] ?? 0xdec49e;
    sculpt(scene, new PlaneGeometry(w, 1, w).rotateX(-Math.PI / 2), tint, x, 0, z, 1);
    if (kind === "back") block(x, 1.14, z, w, 2.28, 1, 0xae7256);
    if (kind === "wall") strata(x, z - 0.15, w);
    if (kind === "sill" || kind === "court") {
      const sign = kind === "sill" ? -1 : 1;
      if (at(x, z + sign) !== kind) block(x, 0.006, z + sign * 0.41, w, 0.012, 0.055, brass);
    }
    if (kind !== "basin") return;
    block(x, 0.105, z, w, 0.21, 1, slate);
    block(x, 0.22, z, w, 0.02, 1, 0x96715a);
    // A sparse outcrop in wide beds, with a smaller offset companion.
    if (w >= 3) {
      const u = x + 0.18 * w * Math.sin(z * 2);
      facet(u, 0.39, z, 0.28, 0.44, 0.34, clay, 6).rotation.y = z;
      facet(u + 0.42, 0.32, z + 0.09, 0.13, 0.26, 0.2, 0xd79a64, 5);
    }
  });

  // Trace only exposed sides. Leave the gold handrail open underneath.
  for (const vertical of [false, true]) {
    const cell = vertical ? (i, row) => at(row, i) : at;
    for (const side of [-1, 1]) {
      spans(
        vertical ? width : height,
        vertical ? height : width,
        (i, r) => cell(i, r) === "basin" && cell(i, r + side) !== "basin",
        (mid, row, n) => {
          const offset = row + side * 0.43;
          const bar = (y, d, h, color) =>
            vertical
              ? block(offset, y, mid, d, h, n - 0.14, color)
              : block(mid, y, offset, n - 0.14, h, d, color);
          bar(0.26, 0.14, 0.1, 0xc68c62);
          bar(0.48, 0.075, 0.06, brass);
          const count = Math.ceil(n / 2.5);
          for (let i = 0; i <= count; i++) {
            const u = mid + (i / count - 0.5) * (n - 0.3);
            block(vertical ? offset : u, 0.38, vertical ? u : offset, 0.085, 0.16, 0.085, slate);
          }
        },
      );
    }
  }

  // Paired metatiles form taller objects. Never place the upper half on
  // the walkable approach tile of an entry marker.
  kinds.forEach((kind, i) => {
    const x = i % width,
      z = Math.floor(i / width);
    const above = cells[i - width]?.key;
    if (kind === "wall" && cells[i].key === gym(551) && above === gym(543) && at(x, z - 1) === "back") {
      block(x, 1.36, z + 0.35, 1, 1.48, 0.08, slate);
      for (const [size, depth, tint] of [
        [0.68, 0.41, brass],
        [0.47, 0.45, 0x398780],
      ])
        block(x, 1.42, z + depth, size, size, 0.06, tint).rotation.z = Math.PI / 4;
    }
    if (kind === "buttress" || kind === "plinth") {
      const tall = kind === "buttress" || at(x, z + 1) === "plinth";
      const h = tall ? 1.3 : 0.52;
      facet(x, h / 2, z, 0.36, 0.49, h, clay);
      facet(x, h, z, 0.45, 0.41, 0.1, chalk);
      if (tall) facet(x, h + 0.18, z, 0.16, 0.32, 0.26, slate, 5);
    }
    if (kind === "stand" && above === gym(542)) {
      facet(x, 0.31, z, 0.32, 0.46, 0.62, slate);
      facet(x, 0.65, z, 0.42, 0.38, 0.09, brass);
      facet(x, 0.83, z, 0.29, 0.19, 0.28, 0x40847b, 6);
      facet(x, 1.06, z, 0.09, 0.29, 0.18, 0x83beb0, 6);
    }
  });
}
