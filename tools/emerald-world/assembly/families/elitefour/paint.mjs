import { BoxGeometry, CylinderGeometry, OctahedronGeometry, RingGeometry } from "three";
import { sculpt } from "../../brush/brush.mjs";

// The four suites share a metatile vocabulary at a stride of 48.
// Stone, runner, enamel, metal, light and number of points on the seal.
const suites = [
  [0x766774, 0x542538, 0xad4640, 0xe5aa66, 0xffdf95, 4],
  [0x656991, 0x362959, 0x805990, 0x72ccc6, 0xd0ffef, 5],
  [0x9fbacc, 0x35638c, 0x519eb6, 0xd1f2fb, 0xfaffff, 6],
  [0x82766a, 0x244447, 0x478779, 0xe39857, 0xffcd83, 3],
];
const crown = [0xbacbc7, 0x186777, 0x40a496, 0xffda86, 0xfff9cf, 8];
const passage = [0x778998, 0x35475c, 0x536e7e, 0xc3b088, 0xffecbc, 4];

// Merge identical spans vertically too, but keep long galleries local to batches.
function panels(width, height, classify, draw) {
  let active = new Map();
  for (let z = 0; z <= height; z++) {
    const next = new Map();
    for (let x = 0; z < height && x < width;) {
      const kind = classify(x, z);
      let end = x + 1;
      while (end < width && classify(end, z) === kind) end++;
      const key = [kind, x, end].join("/");
      const prior = active.get(key);
      if (prior && z - prior.start < 6) {
        active.delete(key);
        next.set(key, prior);
      } else {
        next.set(key, { kind, start: z, center: (x + end - 1) / 2, width: end - x });
      }
      x = end;
    }
    for (const { kind, start, center, width } of active.values())
      draw(kind, center, (start + z - 1) / 2, width, z - start);
    active = next;
  }
}

export function paint(reading, scene) {
  const { width, height, cells, actors, exits, border } = reading;
  const code = (c) => (c?.key.startsWith("EliteFour/") ? Number(c.key.slice(10)) : null);
  const at = (x, z) =>
    x >= 0 && x < width && z >= 0 && z < height ? cells[z * width + x] : border[(z & 1) * 2 + (x & 1)];
  const id = (x, z) => code(at(x, z));
  const level = (c) => c.collision === 0 && c.elevation === 3 && c.behavior === 0;
  const suite = suites.findIndex((_, n) =>
    cells.some((c) => code(c) === 556 + 48 * n && level(c) && c.layer === 1),
  );
  const grand = cells.some((c) => code(c) === 787 && level(c) && c.layer === 1);
  if (suite < 0 && !grand && !cells.some((c) => code(c) === 720 && level(c)))
    throw Error("Unrecognized EliteFour floor");
  const [stone, rug, enamel, metal, light, points] = suites[suite] ?? (grand ? crown : passage);
  const offset = suite * 48;
  const ink = 0x202637,
    slate = 0x394152;
  scene.userData.indoor = true;

  function box(x, z, w, d, bottom, top, color, field = 0) {
    return sculpt(scene, new BoxGeometry(w, top - bottom, d), color, x, (bottom + top) / 2, z, field);
  }
  function ring(x, z, radius, thickness, sides, y, color) {
    const shape = new RingGeometry(radius - thickness, radius, sides).rotateX(-Math.PI / 2);
    sculpt(scene, shape, color, x, y, z, 1);
  }
  function beacon(x, z, h) {
    const tier = (bottom, top, base, rim, color) =>
      sculpt(scene, new CylinderGeometry(rim, base, top - bottom, 8), color, x, (bottom + top) / 2, z);
    tier(0, 0.18, 0.46, 0.38, slate);
    tier(0.18, h, 0.31, 0.23, enamel);
    tier(h, h + 0.11, 0.26, 0.39, metal);
    tier(h + 0.11, h + 0.2, 0.39, 0.32, ink);
    const prism = sculpt(scene, new OctahedronGeometry(0.25), light, x, h + 0.45, z);
    prism.scale.y = suite === 2 ? 2 : 1.35;
    prism.rotation.y = Math.PI / 4;
  }

  // Closed doors are collision solids in the static reading. Reserve the
  // threshold and recess behind the leaf even before the script opens it.
  const clear = new Set([...actors, ...exits].map(({ x, z }) => z * width + x));
  const doors = exits.filter(({ x, z }) => {
    const c = at(x, z);
    if (c.layer !== 1 || c.elevation !== 0) return false;
    const key = code(c);
    const open = key === 837 && c.behavior === 96;
    const closed = (key === 522 || key === 806) && c.behavior === 0;
    const jamb = key === 806 ? 805 : 521;
    return (open || closed) && id(x - 1, z) === jamb && id(x + 1, z) === jamb + 2;
  });
  const jambs = new Set();
  for (const { x, z } of doors) {
    clear.add((z - 1) * width + x);
    for (const side of [-1, 1]) jambs.add(z * width + x + side);
  }
  const free = (x, z) => clear.has(z * width + x);
  const lamp = (x, z) => {
    const c = at(x, z);
    return (
      code(c) === 842 &&
      c.layer === 1 &&
      !c.collision &&
      !c.elevation &&
      id(x - 1, z) === 743 &&
      id(x + 1, z) === 743
    );
  };

  function surface(x, z) {
    const c = at(x, z),
      k = code(c);
    if (c.key === "Building/1") return "void";
    if (k === null) throw Error("Unexpected bank " + c.key);
    if (c.collision && !free(x, z)) {
      if (jambs.has(z * width + x)) return "jamb";
      if (k === 736 || k === 739 || k === 728 || k === 731) return "rail";
      if (k === 743 || k === 740 || k === 732) return "well";
      if (suite >= 0 && c.layer === 1 && ((k >= 528 && k < 720) || (k >= 832 && k <= 835))) return "plinth";
      if (grand && k >= 744 && k <= 829 && ![805, 807].includes(k)) return k >= 800 ? "rim" : "gallery";
      return c.layer === 1 || id(x, z + 1) === 721 ? "wall" : "rim";
    }
    if (level(c) && [729, 730, 737, 738, 813, 814, 815, 821, 822, 823].includes(k)) return "runner";
    if (suite >= 0 && level(c) && c.layer === 1 && ![556, 564, 552, 565, 566, 567, 573].includes(k - offset))
      return "carpet";
    return "stone";
  }

  panels(width, height, surface, (kind, x, z, w, d) => {
    if (kind === "void") return;
    if (kind === "well") {
      box(x, z, w, d, -0.65, -0.36, ink, 1);
      return;
    }
    if (kind === "runner" || kind === "carpet" || kind === "stone") {
      box(x, z, w, d, -0.16, 0, kind === "stone" ? stone : rug, 1);
      if ((kind === "runner" || kind === "carpet") && w >= 3)
        for (const side of [-1, 1]) box(x + side * (w / 2 - 0.14), z, 0.055, d, 0, 0.009, metal, 1);
      return;
    }
    if (kind === "jamb") {
      z -= 0.1;
      d -= 0.2;
    }
    const h = { jamb: 1.92, wall: 1.92, gallery: 1.15, rim: 0.38, rail: 0.28, plinth: 0.6 }[kind];
    box(x, z, w, d, -0.5, h, slate);
    box(x, z, w, d, h, h + 0.055, metal);
    box(x, z, w, d, h + 0.055, h + 0.16, kind === "rail" ? stone : ink);
  });

  for (const { x, z } of doors) {
    for (const side of [-1, 1]) {
      const px = x + side * 0.68;
      if (free(x + side, z)) continue;
      box(px, z + 0.39, 0.27, 0.14, 0, 2.22, enamel);
      box(px, z + 0.475, 0.055, 0.04, 0.2, 2.1, light);
      box(px, z + 0.39, 0.33, 0.19, 2.22, 2.31, metal);
    }
  }

  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      if (free(x, z)) continue;
      const k = id(x, z);
      if (lamp(x, z)) {
        // Open, zero-elevation marks in the long hall stay flush.
        ring(x, z, 0.32, 0.08, 8, 0.01, light);
      }
      if (
        surface(x, z) === "plinth" &&
        [534, 535, 558, 559].includes(k - offset) &&
        [x - 1, x + 1].some((px) => id(px, z) === 556 + offset && level(at(px, z)))
      )
        beacon(x, z, k - offset < 540 ? 1.65 : 1.05);
      if (grand && [786, 789].includes(k) && level(at(x, z))) {
        const px = x + (k === 786 ? -1 : 1);
        if (surface(px, z) === "gallery" && !free(px, z)) beacon(px, z, 1.94);
      }
    }

  // Keep the speaker on the floor. Only draw a full seal on uninterrupted cloth.
  for (const { x, z } of actors) {
    if (!grand && suite < 0) continue;
    const center = id(x, z);
    if (center !== (grand ? 787 : 538 + offset) || !level(at(x, z))) continue;
    const span = grand ? 787 : 537 + offset;
    if (id(x - 1, z) !== span || id(x + 1, z) !== (grand ? span : span + 2)) continue;
    ring(x, z, 0.45, 0.055, 16, 0.012, light);
    const cz = z + 1.5;
    if (
      Array.from({ length: 20 }, (_, i) => at(x - 2 + (i % 5), z + Math.floor(i / 5))).some(
        (c) => !level(c) || c.layer !== 1 || code(c) === null,
      )
    )
      continue;
    ring(x, cz, 1.88, 0.045, 32, 0.01, metal);
    ring(x, cz, 1.26, 0.16, points * 2, 0.014, enamel);
    ring(x, cz, 0.88, 0.045, points, 0.018, metal);
    for (let i = 0; i < points; i++) {
      const a = (2 * Math.PI * i) / points;
      ring(x + Math.sin(a) * 0.68, cz + Math.cos(a) * 0.68, 0.13, 0.12, 4, 0.022, light);
    }
  }
}
