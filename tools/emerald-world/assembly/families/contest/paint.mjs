import { readFileSync } from "node:fs";
import {
  BoxGeometry,
  CircleGeometry,
  Color,
  LatheGeometry,
  Vector2,
  ExtrudeGeometry,
  Float32BufferAttribute,
  PlaneGeometry,
  RingGeometry,
  Shape,
} from "three";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import { rail } from "./joinery.mjs";
import { sculpt } from "../../brush/brush.mjs";

const { layoutSets } = JSON.parse(readFileSync(new URL("../../../catalog.json", import.meta.url)));
const gold = 0xf2c678,
  ink = 0x393453,
  plum = 0x713853,
  rose = 0xa65361;
const maple = 0xeac08e,
  cream = 0xf9e6bd;

// Center motif, matching runner's left edge, and house silk.
const silks = [
  [641, 619, rose],
  [657, 635, 0x507994],
  [673, 651, 0xb76a84],
  [689, 667, 0x45877e],
  [658, 683, 0xb68246],
  [674, 699, 0x805898],
];
const runner = new Map(),
  motifs = new Map();
for (const [crest, edge, silk] of silks) {
  motifs.set(crest, silk);
  motifs.set(crest + 8, silk);
  for (const start of [edge, edge + 8]) for (let i = 0; i < 3; i++) runner.set(start + i, silk);
}

// Extend equal horizontal spans through successive rows. Narrow interruptions
// (including reserved cells in solid runs) always terminate the rectangle.
function rectangles(rows, draw) {
  let previous = new Map();
  for (const [z, row] of rows.entries()) {
    const next = new Map();
    for (let x = 0; x < row.length;) {
      const kind = row[x],
        left = x++;
      while (x < row.length && row[x] === kind) x++;
      if (kind == null) continue;
      const key = [left, x, kind].join("/");
      next.set(key, previous.get(key) ?? [kind, left, z, x - left]);
      previous.delete(key);
    }
    for (const rect of previous.values()) draw(...rect, z - rect[2]);
    previous = next;
  }
  for (const rect of previous.values()) draw(...rect, rows.length - rect[2]);
}

// Bake dye and finish into the normal opaque terrain batches.
function tint(mesh, sample) {
  const g = mesh.geometry,
    p = g.attributes.position;
  const colors = new Float32BufferAttribute(new Float32Array(3 * p.count), 3);
  const c = new Color();
  for (let i = 0; i < p.count; i++) {
    sample(c.copy(mesh.material.color), p.getX(i), p.getY(i), p.getZ(i));
    colors.setXYZ(i, c.r, c.g, c.b);
  }
  g.setAttribute("color", colors);
  mesh.material.color.setHex(0xffffff);
  mesh.material.vertexColors = true;
}

// The backing falls flare at the foot. On the shallow front screen keep
// the hem high enough for the reflected floor colour to show through.
function curtain(scene, x, z, width, height, color, front = false) {
  const bays = Math.max(1, Math.round(width / 5));
  const dye = new Color(color),
    shade = new Color(0x47394d),
    bounce = new Color(0xcd8d70);
  for (const [layer, rows] of [
    [0, 4],
    [1, 3],
    [2, 1],
  ]) {
    const mesh = new PlaneGeometry(1, 1, bays * 32, rows);
    const cloth = sculpt(scene, mesh, color, x, 0, z);
    cloth.name = "pleats";
    const p = mesh.attributes.position;
    let i = 0;
    tint(cloth, (c, u, v) => {
      const t = 0.5 - v,
        wave = (u + 0.5) * bays * Math.PI;
      const sweep = Math.sin(wave) ** 2;
      const phase = wave * 10 + 0.64 * Math.sin(2 * wave) * (1 - t) + 0.48 * Math.sin(wave * 3);
      const fold = Math.cos(phase);
      const drop = height * (0.145 + 0.21 * sweep);
      let y, depth;
      if (!layer) {
        y = height * (1 - t) + (0.055 + 0.034 * (1 - fold)) * t;
        depth = (0.047 + 0.035 * t) * fold + 0.025 * t;
        c.lerp(shade, 0.24 + 0.21 * (1 - t) + 0.11 * (1 - fold)).lerp(bounce, 0.12 * t ** 5);
      } else {
        const roll = 0.14 + 0.051 * sweep + 0.008 * fold;
        y = height - (layer === 1 ? drop * t : drop + 0.042 * t);
        depth = layer === 1 ? 0.12 + (roll - 0.12) * t + 0.045 * Math.sin(Math.PI * t) * sweep : roll;
        if (layer === 2) c.setHex(0xcfab80).lerp(dye, 0.26);
        else c.lerp(shade, 0.16 + 0.19 * (1 - sweep)).multiplyScalar(0.8 + 0.2 * t);
      }
      if (front) c.multiplyScalar(0.86);
      p.setXYZ(i++, u * width, y, depth);
    });
    mesh.computeVertexNormals();
  }
}

// Broad, cupped leaves arch out of a turned stoneware pot.
function planter(scene, x, z) {
  const pot = new LatheGeometry(
    [
      [0.19, 0],
      [0.2, 0.06],
      [0.32, 0.28],
      [0.32, 0.38],
      [0.35, 0.41],
      [0.34, 0.46],
      [0.28, 0.46],
      [0.27, 0.39],
      [0, 0.39],
    ].map((p) => new Vector2(...p)),
    12,
  );
  tint(sculpt(scene, pot, cream, x, 0, z), (c, u, y) => {
    if (y < 0.4) c.setHex(y < 0.1 ? 0x765447 : 0xb77453);
  });
  for (let i = 0; i < 7; i++) {
    const g = new PlaneGeometry(1, 1, 2, 4);
    const p = g.attributes.position;
    const reach = i < 4 ? 0.46 : 0.27;
    for (let j = 0; j < p.count; j++) {
      const t = 0.5 - p.getY(j),
        u = p.getX(j);
      const fan = Math.sin(Math.PI * (0.06 + 0.92 * t));
      p.setXYZ(
        j,
        -u * 0.38 * fan,
        0.4 + (i < 4 ? 0.42 : 0.61) * Math.sin(2.1 * t) - 0.13 * Math.abs(u) * fan,
        -reach * t,
      );
    }
    g.computeVertexNormals();
    const leaf = sculpt(scene, g, i < 4 ? 0x468373 : 0x79a269, x, 0, z);
    leaf.rotation.y = 1.61 * i + (i < 4 ? 0 : 0.58);
    tint(leaf, (c, u, y) => c.multiplyScalar(0.33 + 0.74 * y));
  }
}

// A shallow proscenium over registration. The same curve carries the
// inset lining, the shadow under the arch and its rounded timber edge.
function canopy(scene, x, face, width) {
  const section = [
    [0.06, 0, 0.018, 0x5d384b],
    [0.73, 0, 0.026, 0x95525b],
    [1.18, 0.63, 0.026, 0xb56867],
    [1.24, 0.63, 0.031, 0x784456],
    [1.26, 0.63, 0.105, 0x844c40],
    [1.3, 0.63, 0.13, 0xe7ac73],
    [1.39, 0.63, 0.13, 0xd59359],
    [1.42, 0.63, 0.09, 0xc18150],
    [1.42, 0.63, -0.08, 0x885440],
  ];
  const g = new PlaneGeometry(1, 1, 32, section.length - 1);
  const p = g.attributes.position;
  let i = 0;
  tint(sculpt(scene, g, cream, x, 0, face), (c, u, v) => {
    const [h, rise, depth, color] = section[Math.round((v + 0.5) * (section.length - 1))];
    const arch = (1 - 4 * u * u) ** 2;
    const fold = Math.cos(u * 12 * Math.PI);
    c.setHex(color);
    if (h < 1.25) c.multiplyScalar(0.73 + 0.23 * arch + 0.13 * fold);
    p.setXYZ(i++, u * width, h + rise * arch, depth + (h < 1.25 ? 0.023 * fold : 0));
  });
  g.computeVertexNormals();
}

// Run a moulding the full length of its support, with closed end grain.
function moulding(scene, x, z, width, profile, color, steps = 1) {
  const shape = new Shape();
  shape.moveTo(...profile[0]);
  for (const point of profile.slice(1)) shape.lineTo(...point);
  const g = new ExtrudeGeometry(shape, { depth: width, steps, bevelEnabled: false })
    .rotateY(-Math.PI / 2)
    .translate(width / 2, 0, 0);
  g.deleteAttribute("uv");
  return sculpt(scene, mergeVertices(g), color, x, 0, z);
}

export function paint(reading, scene) {
  const { width, height, cells, actors, exits, layout } = reading;
  const [primary, secondary] = layoutSets[layout - 1];
  if (secondary !== "Contest" || !["Building", "General"].includes(primary))
    throw Error("Unexpected Contest banks");
  scene.userData.indoor = true;
  const hall = primary === "Building";
  const reserved = new Set([...actors, ...exits].map((a) => a.x + "," + a.z));
  const at = (x, z) => (x >= 0 && x < width && z >= 0 && z < height ? cells[z * width + x] : null);
  const code = (x, z) => {
    const key = at(x, z)?.key;
    return key?.startsWith("Contest/") ? Number(key.slice(8)) : undefined;
  };
  const grid = (fn) =>
    Array.from({ length: height }, (_, z) =>
      Array.from({ length: width }, (_, x) => fn(x, z, code(x, z), at(x, z))),
    );
  const box = (x, y, z, w, h, d, color) =>
    sculpt(scene, new BoxGeometry(w, h, d, Math.ceil(w / 3), 1, Math.ceil(d / 3)), color, x, y, z);
  const flat = (x, y, z, w, d, color, nx = Math.ceil(w / 3), nz = Math.ceil(d / 3), field = 1) =>
    sculpt(scene, new PlaneGeometry(w, d, nx, nz).rotateX(-Math.PI / 2), color, x, y, z, field);

  // Keep the walking plane near the live actor feet. The raised edge and
  // recessed skirts carry the relief without raising the cast.
  const marks = actors.filter(
    ({ x, z }) => code(x, z) === 625 && (code(x, z + 1) === 633 || runner.has(code(x, z + 1))),
  );
  const desk = actors.filter(({ x, z }) => code(x, z + 1) === 735);
  const honey = new Color(0xffdfa5),
    cool = new Color(0x645463);
  // Carry the same pool across all the boards, including cut rows beside
  // the doors. Only solid neighbours contribute to contact occlusion.
  function light(c, x, z) {
    let contact = 0;
    for (let j = Math.floor(z) - 1; j <= z + 1.5; j++)
      for (let i = Math.floor(x) - 1; i <= x + 1.5; i++) {
        if (!at(i, j)?.collision) continue;
        const pot = [733, 594].includes(code(i, j));
        const dx = Math.max(0, Math.abs(i - x) - (pot ? 0.21 : 0.5));
        const dz = Math.max(0, Math.abs(j - z) - (pot ? 0.21 : 0.5));
        contact = Math.max(contact, Math.exp(-4 * (dx * dx + dz * dz)));
      }
    let pool = 0;
    for (const a of desk) pool = Math.max(pool, Math.exp(-0.085 * (a.x - x) ** 2 - 0.1 * (a.z + 3 - z) ** 2));
    c.lerp(honey, 0.48 * pool).lerp(cool, 0.47 * contact);
  }
  const boards = 0xd39d71,
    passage = 0x745961;
  const floor = grid((x, z, k, c) => {
    if (k === 515 || (k === 524 && code(x + 1, z) !== 525)) return ink;
    if (runner.has(k)) return runner.get(k);
    if (motifs.has(k) || [623, 625, 631].includes(k)) return maple;
    if ([516, 517, 612].includes(k)) return rose;
    if ([544, 545, 546, 552, 554, 560, 562, 568, 569, 576, 577].includes(k)) return 0x638780;
    if (
      [
        549, 533, 548, 550, 532, 534, 537, 540, 541, 542, 616, 617, 618, 624, 626, 632, 633, 634, 524, 525,
        526,
      ].includes(k)
    )
      return passage;
    if (c.collision && ![733, 594, 720, 736, 728, 729, 678, 694, 735, 744].includes(k)) return ink;
    return boards;
  });
  rectangles(floor, (color, l, t, w, d) => {
    const x = l + (w - 1) / 2,
      z = t + (d - 1) / 2;
    if (color === maple) {
      const deck = sculpt(scene, new BoxGeometry(w, 0.24, d, w * 2, 1, d * 2), maple, x, -0.085, z);
      tint(deck, (c, u, y, v) => {
        let pool = 0.49 * Math.exp(-0.16 * u * u - 0.4 * v * v);
        for (const a of marks)
          pool = Math.max(pool, Math.exp(-0.32 * (x + u - a.x) ** 2 - 0.58 * (z + v - a.z) ** 2));
        c.lerp(honey, pool).multiplyScalar(y < 0 ? 0.38 : 0.71 + 0.29 * pool);
      });
    } else if (w === 3 && runner.has(code(l, t))) {
      tint(flat(x, 0, z, w, d, color, 10, d), (c, u, y, v) => {
        c.multiplyScalar((1 - 0.18 * Math.abs(u)) * (1 - (0.22 * v) / d));
      });
      for (const side of [-1, 1]) flat(x + side * 1.31, 0.012, z, 0.042, d, 0xd1ac81);
    } else if (color === boards && hall) {
      for (let j = t; j < t + d; j++) {
        const row = flat(x, 0, j, w, 1, color, Math.ceil(w / 1.5), 3);
        const p = row.geometry.attributes.position;
        let i = 0;
        tint(row, (c, u, y, v) => {
          const edge = Math.abs(v) > 0.4;
          if (!edge) v = Math.sign(v) * 0.476;
          p.setZ(i++, v);
          light(c, x + u, j + v);
          c.multiplyScalar((edge ? 0.79 : 1) * (1 + 0.043 * Math.sin(2.4 * j + 0.42 * (x + u))));
        });
        for (let k = l; k < l + w; k++)
          if ((k + 3 * j) % 5 === 0 && k > l) flat(k - 0.5, 0.009, j, 0.015, 0.98, 0xb48765);
      }
    } else {
      const ground = flat(x, 0, z, w, d, color, w, d);
      if (color !== ink) tint(ground, (c, u, y, v) => light(c, x + u, z + v));
    }
  });

  const solids = grid((x, z, k, c) => {
    if (!c.collision || reserved.has(x + "," + z)) return;
    if (hall && c.key === "Building/4" && c.behavior === 131) return "terminal";
    if (k == null || k === 515) return;
    if (c.layer === 1 && !c.behavior && !c.elevation) {
      if ([524, 525, 526].includes(k)) return "screen";
      if ([616, 617, 618].includes(k)) return "back";
      if ([548, 550, 532, 534].includes(k)) return "wing";
      if ([624, 626, 632, 633, 634].includes(k)) return "lip";
      if ([537, 540, 541, 542].includes(k)) return "rail";
      if (hall && (k === 733 || (k === 594 && code(x, z - 1) === 586))) return "urn";
    }
    if (k === 631 && code(x, z - 1) === 623) return "stand";
    if (hall && [728, 729, 678, 694, 735, 744].includes(k)) return "counter";
    if (hall && [720, 736].includes(k)) return "stand";
    if (hall && k !== 524) return "wall";
  });
  rectangles(solids, (kind, l, t, w, d) => {
    const x = l + (w - 1) / 2,
      z = t + (d - 1) / 2;
    const trim = (r, profile) => rail(scene, x, z, w, d, r, profile);
    if (kind === "screen" || kind === "back") {
      const back = kind === "back";
      const h = back ? 0.86 : 1.95;
      if (w === 1) {
        box(x, h / 2, z - 0.21, w, h, 0.4, ink);
        box(x, h, z, w, 0.09, 0.75, gold);
        return;
      }
      box(x, h / 2, z - 0.24, w, h, 0.39, ink);
      const silk = motifs.get(code(Math.round(x), t + (back ? 2 : 4))) ?? rose;
      if (code(Math.round(x), t + 1) === (back ? 625 : 549)) curtain(scene, x, z + 0.04, w, h, silk, back);
      rail(scene, x, z - 0.1, w, 0.72, 0.13, [
        [h - 0.075, 0.04, plum],
        [h - 0.045, 0.012, 0x99634b],
        [h, 0.012, 0xd79d68],
        [h + 0.032, 0.055, 0xe5ae76],
        [h + 0.036, 0.112, 0xae7556],
      ]);
    } else if (kind === "rail" || kind === "wing") {
      const h = kind === "wing" ? 0.65 : 0.32;
      trim(0.18, [
        [0, 0.1, ink],
        [h - 0.14, 0.055, plum],
        [h - 0.12, 0.035, 0xb87c59],
        [h - 0.08, 0.035, 0xc78964],
        [h - 0.072, 0.055, plum],
      ]);
      const cushion = trim(0.19, [
        [h - 0.073, 0.065, 0x673e51],
        [h - 0.03, 0.045, 0x894958],
        [h + 0.012, 0.074, 0x9f5761],
        [h + 0.045, 0.17, 0x965463],
      ]);
      // Roll the audience side upward, keeping the sight line low.
      if (kind === "rail") {
        const p = cushion.geometry.attributes.position;
        for (let i = 0; i < p.count; i++)
          if (p.getY(i) > h - 0.04) p.setY(i, p.getY(i) + 0.15 * Math.max(0, p.getZ(i)));
        cushion.geometry.computeVertexNormals();
      }
    } else if (kind === "lip") {
      const skirt = trim(0.11, [
        [0, 0.06, plum],
        [0.08, 0.044, 0x845146],
        [0.12, 0.012, 0xbb8056],
        [0.153, 0.012, 0xd7a06a],
        [0.18, 0.052, 0xe1ae77],
        [0.184, 0.09, 0xc08c63],
      ]);
      const p = skirt.geometry.attributes.position,
        c = skirt.geometry.attributes.color;
      for (let i = 0; i < p.count; i++) {
        const shade = 0.94 + (0.17 * p.getZ(i)) / d;
        c.setXYZ(i, c.getX(i) * shade, c.getY(i) * shade, c.getZ(i) * shade);
      }
    } else if (kind === "counter" || kind === "stand") {
      const h = kind === "counter" ? 0.76 : 0.62;
      trim(0.23, [
        [0, 0.135, 0x674443],
        [0.075, 0.1, 0x926047],
        [0.12, 0.11, 0xba825b],
        [0.16, 0.145, 0x426569],
        [h - 0.16, 0.145, 0x527875],
        [h - 0.11, 0.105, 0x6c4942],
      ]);
      trim(0.22, [
        [h - 0.115, 0.075, 0x84534a],
        [h - 0.065, 0.015, 0xc18251],
        [h, 0.015, 0xd7975c],
        [h + 0.028, 0.056, 0xe9b67a],
        [h + 0.032, 0.12, 0xe2a668],
      ]);
      if (kind === "counter") {
        // Keep the writing pads at the two registration posts.
        const clerks = desk.filter((a) => a.x >= l && a.x < l + w && a.z === t - 1);
        for (const a of clerks)
          rail(scene, a.x, z, 0.87, 0.54, 0.08, [
            [h + 0.035, 0, plum],
            [h + 0.051, 0.03, rose],
          ]);
      }
    } else if (kind === "urn") {
      planter(scene, x, z);
    } else if (kind === "terminal") {
      trim(0.15, [
        [0, 0.1, ink],
        [0.58, 0.1, 0x406265],
        [0.66, 0.055, maple],
        [0.7, 0.055, 0xb77855],
      ]);
      rail(scene, x, z - 0.1, 0.83, 0.63, 0.11, [
        [0.7, 0.06, ink],
        [0.78, 0, 0x454458],
        [1.23, 0, 0x545265],
        [1.31, 0.07, cream],
      ]);
      const glass = box(x, 0.995, z + 0.218, 0.62, 0.38, 0.025, 0x87bbaf);
      tint(glass, (c, u, y) => c.multiplyScalar(0.94 + 1.1 * y - 0.24 * u));
      box(x, 0.72, z + 0.326, 0.56, 0.044, 0.175, cream);
    } else {
      // Continuous dado along the public face. Keep the cutaway cap
      // narrow by carrying plaster over the hidden depth of the wall.
      const plaster = box(x, 0.8, z - 0.09, w, 1.6, d - 0.22, 0xf1d29d);
      tint(plaster, (c, u, y) => c.multiplyScalar(0.88 + 0.18 * y));
      const face = z + d / 2 - 0.2;
      box(x, 0.31, face - 0.016, w, 0.62, 0.056, 0x476968);
      moulding(
        scene,
        x,
        face,
        w,
        [
          [-0.08, 0.55],
          [0.024, 0.55],
          [0.045, 0.64],
          [0.02, 0.67],
          [-0.08, 0.67],
        ],
        0xbd8055,
      );
      const cap = box(x, 1.61, z - 0.09, w, 0.05, d - 0.22, 0xa76c50);
      tint(cap, (c, u, y, v) => c.multiplyScalar(0.9 + (0.11 * v) / d));
      // The deep gallery is split into rectangles by the doorways.
      // Continue its cap over internal joins without a second fascia.
      for (let i = l; i < l + w;) {
        const start = i;
        while (i < l + w && solids[t + d]?.[i] === "wall") i++;
        if (i > start) {
          box((start + i - 1) / 2, 1.61, face + 0.105, i - start, 0.05, 0.21, 0xa76c50);
          continue;
        }
        while (i < l + w && solids[t + d]?.[i] !== "wall") i++;
        moulding(
          scene,
          (start + i - 1) / 2,
          face,
          i - start,
          [
            [-0.12, 1.5],
            [0.01, 1.5],
            [0.05, 1.59],
            [0.028, 1.65],
            [-0.12, 1.65],
          ],
          0xe2a062,
        );
      }
      for (let i = l; i < l + w; i++) {
        if (code(i, t + d - 1) !== 578 || code(i + 1, t + d - 1) !== 579) continue;
        const span = Math.min(4.8, w);
        canopy(scene, i + 0.5, face + 0.062, span);
        for (const side of [-1, 1])
          rail(scene, i + 0.5 + (side * span) / 2, face + 0.086, 0.19, 0.17, 0.045, [
            [0, 0.012, 0x674443],
            [0.56, 0.012, 0xab6949],
            [1.28, 0.012, 0xd58e58],
            [1.31, 0, 0xdfa467],
            [1.41, 0, 0xb97954],
          ]);
      }
    }
  });

  // The side lanes are passable. Let the nap of the inset turn in
  // the direction of the ROM movement tile without adding a raised seat.
  if (hall)
    for (let z = 0; z < height; z++)
      for (let x = 0; x < width; x++) {
        const k = code(x, z);
        if ((k === 584 || k === 585) && code(x, z + 1) === k + 8 && code(x, z + 2) === k + 16) {
          rail(
            scene,
            x,
            z + 1,
            0.91,
            2.94,
            0.18,
            [
              [0.008, 0, 0x947054],
              [0.023, 0.036, 0xd9ad76],
              [0.026, 0.072, 0x828574],
            ],
            1,
          );
          const nap = flat(x, 0.034, z + 1, 0.62, 2.38, 0x989783, 3, 2);
          const sign = at(x, z).behavior === 49 ? -1 : 1;
          tint(nap, (c, u, y, v) => c.multiplyScalar(0.9 + 0.32 * sign * u - 0.09 * Math.abs(v)));
        }
        if (k === 516 && code(x + 1, z) === 517) {
          // Extend the entrance carpet toward registration only when the
          // paired service posts face this threshold.
          const clerk = desk.find((a) => a.x === x && a.z < z);
          const length = clerk ? Math.max(1, z - clerk.z - 3) : 1;
          rail(
            scene,
            x + 0.5,
            z - (length - 1) / 2,
            2,
            length,
            0.24,
            [
              [0.005, 0, 0x794856],
              [0.014, 0.065, 0x975562],
              [0.018, 0.089, 0xcc9b79],
              [0.021, 0.12, 0xb87968],
              [0.022, 0.15, 0xa05b62],
              [0.024, 0.35, 0xaf6667],
            ],
            1,
          );
        }
        if (k === 612 && code(x, z - 1) === 604) {
          box(x, 0.7, z - 0.547, 0.99, 1.4, 0.08, 0x503c49);
          for (const side of [-1, 1]) box(x + side * 0.58, 0.73, z + 0.38, 0.14, 1.46, 0.16, 0xab6a49);
        }
      }

  if (hall && exits.length)
    moulding(
      scene,
      (width - 1) / 2,
      height - 0.5,
      width,
      [
        [-0.14, -0.21],
        [0, -0.21],
        [0, 0.011],
        [-0.028, 0.031],
        [-0.15, 0.031],
      ],
      0x995f45,
      Math.ceil(width / 2),
    ).userData.fieldMaterial = 1;

  for (const { x, z } of marks) {
    sculpt(scene, new RingGeometry(0.344, 0.383, 32).rotateX(-Math.PI / 2), 0xac7153, x, 0.048, z, 1);
  }
  for (let z = 0; z < height - 1; z++)
    for (let x = 0; x < width; x++) {
      const k = code(x, z),
        below = code(x, z + 1);
      // Paired pennant caps on the high gallery, above the continuous cornice.
      if (
        hall &&
        [630, 638, 646, 654, 662].includes(k) &&
        below === k + 18 &&
        solids[z][x] === "wall" &&
        solids[z + 1][x] === "wall"
      ) {
        const silk = silks[(k - 630) / 8][2];
        flat(x, 1.7, z + 0.4, 0.89, 1.78, silk);
        flat(x, 1.71, z + 1.15, 0.89, 0.08, gold);
        sculpt(scene, new CircleGeometry(0.3, 4).rotateX(-Math.PI / 2), cream, x, 1.72, z + 0.4, 1);
      }
      if (
        !motifs.has(k) ||
        below !== k + 8 ||
        at(x, z).elevation !== 3 ||
        at(x, z).collision ||
        at(x, z + 1).collision
      )
        continue;
      const inlay = new Color(motifs.get(k)).lerp(new Color(maple), 0.52);
      sculpt(scene, new CircleGeometry(0.56, 8).rotateX(-Math.PI / 2), inlay, x, 0.047, z + 0.5, 1);
      sculpt(scene, new CircleGeometry(0.41, 4).rotateX(-Math.PI / 2), maple, x, 0.059, z + 0.5, 1);
    }
}
