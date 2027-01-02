import { BoxGeometry, Color, Float32BufferAttribute, CylinderGeometry, PlaneGeometry } from "three";
import { sculpt } from "../../brush/brush.mjs";

const walnut = 0x523638,
  shadow = 0x362b36,
  cedar = 0xa65a40,
  honey = 0xe6ac66;
const jade = 0x327575,
  enamel = 0x61afa0,
  brass = 0xffcb69,
  paper = 0xffeac0;
const keys = new Map();
function register(kind, layer, blocked, codes, behavior = 0) {
  for (const code of codes) keys.set("TrickHousePuzzle/" + code, { kind, layer, blocked, behavior, code });
}
register("beam", 0, true, [513, 514, 516, 623]);
register("wall", 0, true, [521, 522, 524]);
register("window", 1, true, [517, 518, 525, 526]);
register("door", 0, true, [631], 140);
register("deck", 0, false, [520, 528, 536, 537, 538, 539, 540, 541, 568, 569, 597, 602, 625]);
register("mat", 0, false, [529, 530], 101);
register("scroll", 1, true, [531]);
register("stop", 1, true, [532, 533, 620], 228);
register("switch", 1, false, [534, 600]);
register("screen", 1, true, [542, 545, 546, 547, 548, 549, 552, 554, 555, 556, 560, 565, 589]);
register("screen", 0, true, [550, 557]);
register("wall", 1, true, [562, 563, 564]);
register("gate", 0, true, [558, 559, 566, 567]);
register("gate", 1, true, [576, 577]);
register("latch", 1, true, [570, 578, 638]);
register("track", 1, false, [587, 588, 595, 596]);
register("well", 0, true, [616]);
register("hatch", 0, true, [617]);
register("slide", 0, false, [619], 72);
register("rail", 0, true, [640, 641, 642, 643, 644, 648, 649, 650, 651, 652, 656, 657, 658, 659, 660]);
register("lip", 1, true, [646], 59);
register("warp", 1, false, [647], 14);
register("turn", 0, false, [664, 665, 666, 667, 672, 673, 674, 675, 680, 681, 682, 683, 688, 689, 690, 691]);
register("switch", 1, false, [668, 676, 684, 692]);

// Join long horizontal pieces first, then join the single-width returns.
function spans(cells, width, visit) {
  const used = new Set();
  for (const [i, cell] of cells.entries()) {
    if (used.has(i)) continue;
    const x = i % width,
      z = Math.floor(i / width);
    const matches = (j) =>
      !used.has(j) &&
      cells[j]?.kind === cell.kind &&
      cells[j].elevation === cell.elevation &&
      cells[j].layer === cell.layer;
    let w = 1,
      d = 1;
    if (cell.kind === "gate" || cell.kind === "track") w = 2;
    else while (x + w < width && matches(i + w)) w++;
    if (w === 1 && cell.kind !== "gate" && cell.kind !== "track") {
      while (matches(i + d * width) && (x === width - 1 || !matches(i + d * width + 1))) d++;
    }
    for (let k = 0; k < w * d; k++) used.add(i + k * (w === 1 ? width : 1));
    visit(cell, x + (w - 1) / 2, z + (d - 1) / 2, w, d);
  }
}

// Bake the finish into the existing opaque batches.
function finish(g, shade) {
  const p = g.attributes.position,
    colors = [];
  for (let i = 0; i < p.count; i++) colors.push(...shade(p.getX(i), p.getY(i), p.getZ(i)).toArray());
  return g.setAttribute("color", new Float32BufferAttribute(colors, 3));
}

export function paint(reading, scene) {
  const { width, height, actors, exits, border } = reading;
  if (!border.every((c) => c.key === "Building/1")) throw Error("Unexpected workshop border");
  scene.userData.indoor = true;
  const clear = new Set([...actors, ...exits].map(({ x, z }) => z * width + x));
  const cells = reading.cells.map(({ key, behavior, collision, layer, elevation }, i) => {
    const part = keys.get(key);
    if (!part || part.layer !== layer || part.behavior !== behavior || part.blocked !== (collision !== 0))
      throw Error("Unsupported workshop cell " + key);
    return { ...part, elevation, kind: clear.has(i) && part.blocked ? "deck" : part.kind };
  });

  function box(x, y, z, w, h, d, color) {
    return sculpt(scene, new BoxGeometry(w, h, d, Math.ceil(w / 3), 1, Math.ceil(d / 3)), color, x, y, z);
  }
  function flat(x, z, w, d, color, y = 0.006) {
    const surface = new PlaneGeometry(w, d, Math.ceil(w / 3), Math.ceil(d / 3)).rotateX(-Math.PI / 2);
    return sculpt(scene, surface, color, x, y, z, 1);
  }
  // Plane the upper arris back inside the original stock. The skirt picks
  // up the darker stain, leaving a narrow band of exposed wood at the crown.
  function cap(x, y, z, w, h, d, color, cut = 0.055) {
    const g = new BoxGeometry(w, h, d, Math.ceil(w / 3), 1, Math.ceil(d / 3));
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      if (p.getY(i) > 0)
        p.setXYZ(i, p.getX(i) * (1 - (2 * cut) / w), p.getY(i), p.getZ(i) * (1 - (2 * cut) / d));
    }
    g.computeVertexNormals();
    finish(g, (_, v) => new Color(color).multiplyScalar(v > 0 ? 1.04 : 0.64));
    sculpt(scene, g, 0xffffff, x, y, z);
  }

  // A single let-in field per run, clipped at the ends like a stopped cut.
  function field(x, y, z, w, d, color) {
    const along = w >= d,
      length = Math.max(w, d),
      breadth = Math.min(w, d);
    const g = new PlaneGeometry(length, breadth, Math.ceil(length / 3), 3);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      if (Math.abs(p.getY(i)) > breadth / 3) p.setX(i, p.getX(i) * (1 - 0.26 / length));
    }
    finish(g, (_, v) => new Color(color).multiplyScalar(Math.abs(v) > breadth / 3 ? 0.84 : 1));
    g.rotateX(-Math.PI / 2);
    if (!along) g.rotateY(Math.PI / 2);
    sculpt(scene, g, 0xffffff, x, y, z);
  }

  // Turn a sloping rim on the controls. Omit the buried underside.
  function stud(x, y, z, r, color, h = 0.04, bevel = 0) {
    if (!bevel) return sculpt(scene, new CylinderGeometry(r, r, h, 12), color, x, y, z);
    const g = new CylinderGeometry(r - bevel, r, h, r < 0.11 ? 8 : 12);
    g.setIndex(Array.from(g.index.array.slice(0, g.groups[2].start)));
    g.clearGroups();
    finish(g, (_, v) => new Color(color).multiplyScalar(v > 0 ? 1.06 : 0.42));
    return sculpt(scene, g, 0xffffff, x, y, z);
  }

  // Flush butterfly keys across the beam and the brass door fitting.
  function butterfly(x, y, z, size, color) {
    const g = new PlaneGeometry(size, size * 0.72, 2, 1);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) if (p.getX(i) === 0) p.setY(i, p.getY(i) * 0.46);
    sculpt(scene, g.rotateX(-Math.PI / 2), color, x, y, z);
  }

  // A partial panel is still solid, but must not borrow the other half's fittings.
  for (const [i, cell] of cells.entries()) {
    if (cell.kind !== "gate" && cell.kind !== "track") continue;
    const left = [558, 566, 576, 587, 595].includes(cell.code);
    const step = left ? 1 : -1,
      mate = cells[i + step];
    if (
      (i % width) + step < 0 ||
      (i % width) + step >= width ||
      mate?.kind !== cell.kind ||
      mate.code !== cell.code + step ||
      mate.elevation !== cell.elevation
    )
      cell.kind = cell.blocked ? "screen" : "deck";
  }

  // Staggered boards under the mechanisms. Leave just a hairline of dark joint.
  flat((width - 1) / 2, (height - 1) / 2, width, height, walnut, -0.012);
  for (let z = 0; z < height; z++) {
    for (let a = -((z * 2) % 5); a < width; a += 5) {
      const start = Math.max(a, 0),
        end = Math.min(a + 5, width);
      const board = flat(
        (start + end - 1) / 2,
        z,
        end - start - 0.014,
        0.985,
        [0xe1a064, 0xe6ab70, 0xeab578, 0xdda16b][(a + 5 + z * 3) % 4],
        0,
      );
      finish(board.geometry, (_, v, t) => new Color().setScalar(t < 0 ? 0.91 : 1.055));
      board.material.vertexColors = true;
    }
  }

  spans(cells, width, ({ kind, code }, x, z, w, d) => {
    if (["wall", "beam", "window"].includes(kind)) {
      const top = kind === "beam" ? 1.62 : 1.29;
      box(x, top / 2, z, w, top, d, walnut);
      cap(x, top, z, w, 0.1, d, cedar);
      if (kind === "beam") {
        for (const side of w === 1 ? [0] : [-1, 1])
          butterfly(x + side * (w / 2 - 0.39), top + 0.054, z, 0.44, walnut);
      } else if (kind === "wall") {
        field(x, top + 0.055, z, w - 0.26, d - 0.32, 0x803e32);
        for (const side of [-1, 1])
          sculpt(
            scene,
            new PlaneGeometry(w - 0.56, 0.036, Math.ceil(w / 3)).rotateX(-Math.PI / 2),
            honey,
            x,
            top + 0.059,
            z + side * (d / 2 - 0.22),
          );
      }
      box(x, top - 0.12, z + d / 2, w, 0.06, 0.04, honey);
      if (kind === "window") {
        box(x, top + 0.06, z, w - 0.24, 0.04, d - 0.24, paper);
        for (const offset of [-0.33, 0, 0.33])
          box(x + offset * w, top + 0.09, z, 0.045, 0.045, d - 0.16, walnut);
      } else if (kind === "wall") {
        box(x, 0.64, z + d / 2, w - 0.12, 0.86, 0.026, cedar);
        const sections = Math.ceil(w / 3);
        sculpt(scene, new PlaneGeometry(w - 0.25, 0.68, sections), walnut, x, 0.64, z + d / 2 + 0.018);
        sculpt(scene, new PlaneGeometry(w - 0.34, 0.59, sections), 0xc77a45, x, 0.64, z + d / 2 + 0.024);
      }
    }
    if (kind === "screen" || kind === "rail" || kind === "stop" || kind === "lip") {
      const h = { screen: 0.88, rail: 0.57, stop: 0.39, lip: 0.18 }[kind];
      const color = kind === "screen" ? cedar : jade;
      box(x, h / 2, z, w - 0.035, h, d - 0.035, walnut);
      box(x, h * 0.57, z, w - 0.018, h * 0.63, d - 0.018, color);
      cap(x, h, z, w, 0.07, d, kind === "screen" ? honey : enamel);
      field(x, h + 0.039, z, w - 0.26, d - 0.26, kind === "screen" ? 0xd38a46 : 0x418f83);
      const along = w >= d;
      const line = new PlaneGeometry(
        along ? w - 0.48 : 0.046,
        along ? 0.046 : d - 0.48,
        Math.ceil(w / 3),
        Math.ceil(d / 3),
      ).rotateX(-Math.PI / 2);
      sculpt(scene, line, brass, x, h + 0.045, z);
      if (kind === "rail" || kind === "screen") {
        for (const t of w + d === 2 ? [0] : [-1, 1]) {
          const u = x + (t * (w - 1)) / 2,
            v = z + (t * (d - 1)) / 2;
          stud(u, h + 0.054, v, 0.091, walnut, 0.04, 0.015);
          const slot = new PlaneGeometry(0.106, 0.024).rotateX(-Math.PI / 2);
          sculpt(scene, slot, 0xb67d4d, u, h + 0.076, v).rotation.y = Math.PI / 4;
        }
      }
    }
    if (kind === "well" || kind === "hatch") {
      flat(x, z, w, d, shadow);
      if (kind === "hatch") {
        box(x, 0.05, z, 0.9, 0.1, 0.9, walnut);
        stud(x, 0.11, z, 0.31, brass, 0.04, 0.036);
        stud(x, 0.13, z, 0.24, shadow);
      }
    }
    if (kind === "mat") {
      flat(x, z, w, d, 0xb44737);
      for (const side of [-1, 1]) flat(x + side * (w / 2 - 0.12), z, 0.058, d, brass, 0.011);
    }
    if (kind === "slide") {
      flat(x, z, w, d, 0x82cacc);
      if (w >= 3) {
        flat(x, z - 0.23, w - 0.5, 0.05, 0xbfe8db, 0.011);
        flat(x + 0.2, z - 0.11, w * 0.54, 0.025, 0xbfe8db, 0.011);
      }
    }
    if (kind === "gate" || kind === "track") {
      for (const side of [-1, 1]) flat(x, z + side * 0.33, w, 0.08, walnut);
      if (kind === "gate") {
        const high = code === 576 || code === 577;
        const h = high ? 0.95 : 0.54;
        box(x, h / 2, z, w - 0.06, h, 0.65, walnut);
        box(x, h * 0.53, z, w - 0.18, h * 0.72, 0.68, high ? jade : cedar);
        cap(x, h, z, w, 0.08, 0.74, honey);
        field(x, h + 0.045, z, w - 0.52, 0.5, cedar);
        for (const side of [-1, 1]) box(x + side * (w / 2 - 0.19), h / 2, z, 0.11, h + 0.15, 0.78, brass);
        stud(x, h + 0.06, z, 0.16, walnut);
        stud(x, h + 0.09, z, 0.09, brass, 0.04, 0.02);
      }
    }
  });

  for (const [i, { kind, code, elevation }] of cells.entries()) {
    const x = i % width,
      z = Math.floor(i / width);
    if (code === 631) {
      flat(x, z, 1, 1, shadow);
      if (cells[i - width]?.code === 623 && cells[i - 1]?.code === 522 && cells[i + 1]?.code === 524) {
        cap(x, 1.718, z - 1, 0.85, 0.12, 0.65, brass);
        butterfly(x, 1.78, z - 1, 0.49, 0x994622);
      }
    }
    if (kind === "well") {
      for (const [dx, dz] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const other = cells[i + dx + dz * width];
        if (x + dx >= 0 && x + dx < width && other && other.kind !== kind)
          flat(x + dx * 0.46, z + dz * 0.46, dx ? 0.08 : 1, dz ? 0.08 : 1, honey, 0.012);
      }
    }
    if (
      kind === "turn" &&
      code % 8 === 1 &&
      [
        [1, 1],
        [width, -1],
        [width + 1, 2],
      ].every(
        ([offset, delta]) =>
          cells[i + offset]?.code === code + delta && cells[i + offset].elevation === elevation,
      ) &&
      x + 1 < width
    ) {
      const tint = [jade, cedar, 0x735880, 0x446499][Math.floor((code - 664) / 8)];
      stud(x + 0.5, 0.008, z + 0.5, 0.91, walnut, 0.01);
      stud(x + 0.5, 0.018, z + 0.5, 0.83, tint, 0.01);
      stud(x + 0.5, 0.028, z + 0.5, 0.65, honey, 0.01);
      stud(x + 0.5, 0.038, z + 0.5, 0.59, tint, 0.01);
    }
    if (kind === "warp") {
      stud(x, 0.01, z, 0.46, shadow, 0.012);
      stud(x, 0.02, z, 0.37, brass, 0.012);
      stud(x, 0.03, z, 0.29, jade, 0.012);
    }
    if (clear.has(i)) continue;
    if (kind === "switch" || kind === "latch") {
      const h = kind === "latch" ? 0.45 : 0.025;
      cap(x, h / 2, z, 0.76, h, 0.76, walnut, 0.035);
      stud(x, h + 0.018, z, 0.32, brass, 0.04, 0.035);
      stud(x, h + 0.05, z, 0.235, code === 534 ? enamel : 0xd45039, 0.04, 0.033);
    }
    if (kind === "scroll") {
      box(x, 0.36, z, 0.72, 0.72, 0.43, walnut);
      box(x, 0.74, z, 0.54, 0.05, 0.6, paper);
      for (const side of [-1, 1]) stud(x, 0.79, z + side * 0.27, 0.067, honey, 0.7).rotation.z = Math.PI / 2;
      box(x, 0.78, z, 0.15, 0.025, 0.15, cedar).rotation.y = Math.PI / 4;
    }
  }
}
