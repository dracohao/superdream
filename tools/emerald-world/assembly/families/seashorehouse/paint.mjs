import {
  BoxGeometry,
  CircleGeometry,
  Color,
  CylinderGeometry,
  Float32BufferAttribute,
  PlaneGeometry,
} from "three";
import { sculpt } from "../../brush/brush.mjs";

const teak = 0x975439,
  edge = 0x673e35,
  honey = 0xe8ae65,
  milk = 0xffe6ac;
const lagoon = 0x378c87,
  deep = 0x225861,
  melon = 0xf07850;
const timber = new BoxGeometry();
const wall = [513, 514, 515, 516, 517, 558, 559];
const sill = [521, 522, 523, 524, 525];
const known = new Set([
  513, 514, 515, 516, 517, 518, 519, 521, 522, 523, 524, 525, 526, 527, 528, 529, 530, 531, 532, 533, 534,
  535, 536, 537, 538, 539, 540, 541, 542, 543, 544, 545, 546, 548, 549, 550, 551, 554, 556, 557, 558, 559,
  566, 567,
]);

export function paint({ width, height, cells, actors, exits }, scene) {
  scene.userData.indoor = true;
  scene.name = "Seashore House";
  const reserved = new Set([...actors, ...exits].map(({ x, z }) => x + z * width));
  const codes = cells.map(({ key }) => {
    const [bank, value] = key.split("/");
    if (bank !== "SeashoreHouse" || !known.has(+value)) throw Error("Unsupported cell " + key);
    return +value;
  });
  function blocked(x, z) {
    if (x < 0 || x >= width || z < 0 || z >= height) return;
    const i = x + z * width;
    if (cells[i].collision && cells[i].elevation === 0 && !reserved.has(i)) return codes[i];
  }
  function box(x, y, z, w, h, d, color) {
    const part = sculpt(scene, timber, color, x, y, z);
    part.scale.set(w, h, d);
    return part;
  }
  function round(x, y, z, r, h, color, taper = 1) {
    return sculpt(scene, new CylinderGeometry(r, r * taper, h, 12), color, x, y, z);
  }
  function flat(x, z, w, d, color, y = 0, field = 1) {
    sculpt(scene, new PlaneGeometry(w, d).rotateX(-Math.PI / 2), color, x, y, z, field);
  }

  // Colour the joinery at its edges without adding separate strips of trim.
  function tint(part, sample) {
    const g = part.geometry,
      p = g.attributes.position,
      colors = [];
    for (let i = 0; i < p.count; i++) sample(p.getX(i), p.getY(i), p.getZ(i)).toArray(colors, i * 3);
    g.setAttribute("color", new Float32BufferAttribute(colors, 3));
    part.material.vertexColors = true;
    return part;
  }

  // A compass rose cut into the enamel, echoed in the weave at the door.
  function rose(x, y, z, radius, field, color) {
    const g = new CircleGeometry(radius, 16).rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    for (let i = 1; i < p.count; i++) {
      const scale = i % 2 === 0 ? 0.26 : i % 4 === 3 ? 0.61 : 1;
      p.setXYZ(i, p.getX(i) * scale, 0, p.getZ(i) * scale);
    }
    tint(
      sculpt(scene, g, 0xffffff, x, y, z, field),
      (u, v, w) => new Color(u * u + w * w < 0.001 ? color : 0x60b9a4),
    );
  }

  // A worn slope on the exposed edges, square underneath.
  function slab(x, y, z, w, h, d, face, rim, cut) {
    const g = timber.clone(),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const bevel = p.getY(i) > 0 ? cut : 0;
      p.setXYZ(i, p.getX(i) * (w - 2 * bevel), p.getY(i) * h, p.getZ(i) * (d - 2 * bevel));
    }
    g.computeVertexNormals();
    return tint(sculpt(scene, g, 0xffffff, x, y, z), (_, v) => new Color(v > 0 ? face : rim));
  }

  function tableWidth(x, z) {
    const a = blocked(x, z),
      b = blocked(x + 1, z);
    if (a === 536 && b === 528 && blocked(x + 2, z) === 537) return 3;
    if ((a === 544 && b === 537) || (a === 536 && b === 545)) return 2;
    return 0;
  }

  const windows = [];
  function bay(x, z) {
    return (
      blocked(x, z) === 516 &&
      blocked(x + 1, z) === 517 &&
      blocked(x, z + 1) === 524 &&
      blocked(x + 1, z + 1) === 525
    );
  }
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) if (bay(x, z)) windows.push([x + 0.5, z + 0.5]);

  // Sand carried in at the threshold scours the finish down to pale wood.
  // Sample the light only near the openings, keeping long boards elsewhere.
  const boards = [0xe6ac70, 0xe1a46b, 0xedb879, 0xdea772, 0xe7ae72];
  const sand = new Color(0xffe4b1);
  for (let z = 0; z < height; z++) {
    flat((width - 1) / 2, z, width, 1, teak, -0.012);
    // Follow the actual blocked runs, including the shorter end tables.
    const spans = [];
    for (let x = 0; x < width; x++) {
      const w = tableWidth(x, z);
      if (w) spans.push([x, x + w - 1]);
    }
    for (let row = 0; row < 3; row++) {
      const n = z * 3 + row,
        v = z + (row - 1) / 3;
      const cuts = spans.flatMap(([a, b]) => [a - 0.5, a, b, b + 0.5]);
      for (const [x, back] of windows) {
        const d = v - back;
        if (d > 0.6 && d < 3.9) {
          const center = x - 0.32 * d;
          cuts.push(center - 1.13, center, center + 1.13);
        }
      }
      for (const e of exits) if (Math.abs(v - e.z) < 3) cuts.push(e.x - 1.6, e.x, e.x + 1.6);
      cuts.sort((a, b) => a - b);
      for (let left = 0, j = 0; left < width; j++) {
        const span = Math.min(width - left, j ? 3.8 : 1.2 + ((n * 1.47) % 2.8));
        const u = left + span / 2 - 0.5;
        const splits = cuts.filter((x) => Math.abs(x - u) < span / 2 - 0.05);
        const g = new PlaneGeometry(span - 0.012, 0.321, splits.length + 1).rotateX(-Math.PI / 2);
        for (const [i, x] of splits.entries()) {
          g.attributes.position.setX(i + 1, x - u);
          g.attributes.position.setX(i + 3 + splits.length, x - u);
        }
        tint(sculpt(scene, g, 0xffffff, u, 0, v, 1), (dx, _, dz) => {
          const X = u + dx,
            Z = v + dz;
          let wear = 0,
            light = 0;
          for (const e of exits)
            wear = Math.max(wear, Math.exp(-((X - e.x) ** 2 * 0.7 + (Z - e.z) ** 2 * 0.29)));
          for (const [x, back] of windows) {
            const d = Z - back;
            light += Math.exp(-(((X - x + 0.32 * d) / 0.84) ** 4 + ((d - 2.04) / 1.27) ** 4));
          }
          const base = new Color(boards[(n * 3 + j * 2) % boards.length]);
          let shade = 0.38 * Math.exp(-Math.max(0, Z - 1.55) * 2);
          for (const [a, b] of spans) {
            const inset = Math.min(X - a + 0.5, b + 0.5 - X);
            if (inset > 0) shade += Math.min(1, inset * 2) * (0.45 - 0.86 * Math.abs(Z - z));
          }
          return base.lerp(sand, 0.85 * wear + 0.8 * light).multiplyScalar(1 - shade);
        });
        left += span;
      }
    }
  }

  function shutters(x, z) {
    // A slice of horizon behind the folded leaves.
    box(x, 1.48, z, 1.42, 1.22, 0.12, deep);
    const pane = new PlaneGeometry(1.29, 0.94, 1, 3);
    // Keep the change from sky to water behind the horizontal sash.
    for (const i of [2, 3, 4, 5]) pane.attributes.position.setY(i, i < 4 ? -0.14 : -0.16);
    tint(
      sculpt(scene, pane, 0xffffff, x, 1.51, z + 0.09),
      (_, y) => new Color(y > 0.4 ? 0x74d4ed : y > -0.15 ? 0xfff8d8 : y > -0.4 ? 0x43aac4 : 0x91efda),
    );
    box(x, 1.36, z + 0.1, 1.29, 0.035, 0.02, milk);
    box(x, 1.51, z + 0.1, 0.046, 0.96, 0.04, milk);
    for (const side of [-1, 1]) {
      const u = x + side * 0.81;
      box(u, 1.5, z + 0.11, 0.34, 1.1, 0.11, deep);
      // Tilted louvres with sun-bleached leading edges.
      for (let i = 0; i < 6; i++) {
        const leaf = sculpt(scene, new PlaneGeometry(0.29, 0.17), 0xffffff, u, 1.1 + 0.16 * i, z + 0.2);
        leaf.rotation.x = -0.52;
        tint(leaf, (_, y) => new Color(y > 0 ? deep : 0x66cfb3));
      }
    }
    slab(x, 0.93, z + 0.12, 1.58, 0.11, 0.37, milk, honey, 0.04);
    box(x, 2.08, z + 0.1, 1.66, 0.11, 0.33, honey);
  }

  function counter(x, z, w, depth = 1) {
    box(x, 0.39, z, w - 0.13, 0.78, depth - 0.32, deep);
    box(x, 0.42, z + depth / 2 - 0.15, w - 0.24, 0.52, 0.04, lagoon);
    box(x, 0.15, z + depth / 2 - 0.12, w - 0.16, 0.06, 0.05, honey);
    box(x, 0.8, z, w, 0.13, depth - 0.14, teak);
    slab(x, 0.89, z, w, 0.065, depth - 0.1, milk, honey, 0.038);
  }

  function table(x, z, w, end) {
    for (const s of [-1, 1]) {
      const u = x + s * (w / 2 - 0.32);
      box(u, 0.32, z, 0.16, 0.64, 0.49, teak);
      box(u, 0.075, z, 0.25, 0.15, 0.68, edge);
    }
    box(x, 0.54, z, w - 0.38, 0.15, 0.52, lagoon);
    slab(x, 0.68, z, w - 0.12, 0.14, 0.81, teak, edge, 0.035).name = "Table";
    // Cross-grain end caps lock the three planks together with dark pegs.
    slab(x, 0.77, z, w - 0.14, 0.05, 0.77, 0xd28a48, teak, 0.018);
    for (const s of [-1, 0, 1]) flat(x, z + s * 0.25, w - 0.54, 0.234, s ? honey : 0xf9ce87, 0.797, 0);
    for (const s of [-1, 1]) {
      const u = x + s * (w / 2 - 0.17);
      flat(u - s * 0.08, z, 0.025, 0.73, teak, 0.797, 0);
      for (const t of [-1, 1]) flat(u, z + t * 0.25, 0.055, 0.055, edge, 0.797, 0);
    }
    if (end) return;
    const u = x + (Math.floor(x + z / 2) % 2 ? 0.68 : -0.68);
    round(u, 0.82, z, 0.23, 0.05, milk, 0.75);
    round(u, 0.87, z, 0.17, 0.06, melon, 0.72);
    box(u + 0.05, 0.92, z, 0.14, 0.04, 0.07, lagoon).rotation.z = 0.45;
  }

  for (let z = 0; z < height; z++) {
    for (let x = 0; x < width; x++) {
      const a = blocked(x, z),
        b = blocked(x + 1, z);
      const below = blocked(x, z + 1),
        diagonal = blocked(x + 1, z + 1);
      if (wall.includes(a)) {
        let stop = x + 1;
        while (wall.includes(blocked(stop, z))) stop++;
        const w = stop - x,
          mid = x + (w - 1) / 2;
        box(mid, 1.16, z, w, 2.32, 0.93, 0xc58050);
        box(mid, 0.37, z + 0.47, w, 0.74, 0.08, teak);
        slab(mid, 2.29, z + 0.1, w, 0.22, 1.14, 0x387a78, deep, 0.065);
        flat(mid, z + 0.49, w - 0.22, 0.046, honey, 2.403, 0);
        box(mid, 2.2, z + 0.67, w, 0.07, 0.08, honey);
        for (let i = x; i < stop; i++) {
          const k = blocked(i, z);
          if (k === 513 || k === 515) box(i, 1.1, z + 0.48, 0.24, 2.2, 0.28, edge);
          if (bay(i, z)) shutters(i + 0.5, z + 0.5);
          if (
            k === 558 &&
            blocked(i + 1, z) === 559 &&
            blocked(i, z + 1) === 566 &&
            blocked(i + 1, z + 1) === 567
          ) {
            const u = i + 0.5;
            counter(u, z + 1, 2);
            box(u, 1.69, z + 0.54, 1.56, 0.77, 0.1, edge);
            box(u, 1.69, z + 0.6, 1.43, 0.64, 0.04, deep);
            for (let j = -1; j <= 1; j++) {
              round(u + j * 0.41, 1.75, z + 0.64, 0.105, 0.05, [melon, honey, lagoon][j + 1]).rotation.x =
                Math.PI / 2;
              box(u + j * 0.41, 1.54, z + 0.64, 0.21, 0.04, 0.03, milk);
            }
          }
        }
        x = stop - 1;
      } else if (a === 543 && below === 551) {
        counter(x, z + 0.5, 1, 2);
        for (let j = -1; j <= 1; j++) {
          round(x + j * 0.22, 1.06, z, 0.092, 0.28, j ? lagoon : melon, 0.86);
          round(x + j * 0.22, 1.23, z, 0.05, 0.09, milk);
        }
      } else if (a === 518 && b === 519 && below === 526 && diagonal === 527) {
        box(x + 0.5, 0.42, z + 0.5, 1.8, 0.84, 1.64, teak);
        slab(x + 0.5, 0.86, z + 0.5, 1.86, 0.12, 1.7, milk, honey, 0.055);
        for (const s of [-1, 1]) {
          flat(x + 0.5, z + 0.5 + s * 0.65, 1.5, 0.03, lagoon, 0.923, 0);
          flat(x + 0.5 + s * 0.735, z + 0.5, 0.03, 1.27, lagoon, 0.923, 0);
        }
        rose(x + 0.5, 0.923, z + 0.5, 0.47, 0, deep);
        for (const offset of [0.08, 0.92]) {
          box(x + offset, 0.44, z + 1.33, 0.76, 0.63, 0.05, lagoon);
          box(x + offset, 0.63, z + 1.38, 0.25, 0.06, 0.08, honey);
        }
      } else if (a === 536 || a === 544) {
        const w = tableWidth(x, z);
        if (w) table(x + (w - 1) / 2, z, w, w === 2);
      } else if (sill.includes(a)) {
        let stop = x + 1;
        while (sill.includes(blocked(stop, z))) stop++;
        const w = stop - x,
          mid = x + (w - 1) / 2;
        box(mid, 0.31, z, w, 0.62, 0.86, teak);
        slab(mid, 0.66, z, w, 0.08, 0.94, honey, teak, 0.033);
        x = stop - 1;
      }
      const i = x + z * width;
      if (
        codes[i] === 534 &&
        codes[i + 1] === 535 &&
        x + 1 < width &&
        [cells[i], cells[i + 1]].every((c) => !c.collision && c.behavior === 101 && !c.elevation)
      ) {
        flat(x + 0.5, z, 2, 0.97, deep, 0.004);
        flat(x + 0.5, z, 1.9, 0.9, lagoon, 0.008);
        rose(x + 0.5, 0.012, z, 0.36, 1, milk);
        for (const side of [-1, 1]) flat(x + 0.5 + side * 0.78, z, 0.06, 0.9, milk, 0.012);
      }
    }
  }
}
