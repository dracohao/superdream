import { BoxGeometry, CircleGeometry, CylinderGeometry, Group, PlaneGeometry } from "three";
import { sculpt } from "../../brush/brush.mjs";

const walnut = 0x684539,
  oak = 0xb5754b,
  honey = 0xe2ad68,
  brass = 0xefbe67;
const ink = 0x34333c,
  felt = 0x296664,
  cream = 0xffe5ac;
const bank = "MysteryEventsHouse/";

function box(parent, color, x, y, z, w, h, d) {
  return sculpt(parent, new BoxGeometry(w, h, d), color, x, y, z);
}

// A planed bevel catches the room lighting along exposed edges.
function cap(g, color, x, y, z, w, h, d) {
  const geo = new BoxGeometry(w, h, d);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    if (p.getY(i) <= 0) continue;
    p.setX(i, p.getX(i) * (1 - h / w));
    p.setZ(i, p.getZ(i) * (1 - h / d));
  }
  geo.computeVertexNormals();
  sculpt(g, geo, color, x, y, z);
}

function inlay(parent, color, x, z, w, d, y = 0.006) {
  sculpt(parent, new PlaneGeometry(w, d).rotateX(-Math.PI / 2), color, x, y, z, 1);
}

// Veneers follow the face of their parent, including the pitched lid.
function face(g, color, x, y, z, w, h) {
  return sculpt(g, new PlaneGeometry(w, h), color, x, y, z);
}

function lozenge(g, color, x, y, z, w, h, flat = false, material = flat ? 1 : 0) {
  const geo = new PlaneGeometry().rotateZ(Math.PI / 4).scale(w / Math.SQRT2, h / Math.SQRT2, 1);
  if (flat) geo.rotateX(-Math.PI / 2);
  sculpt(g, geo, color, x, y, z, material);
}

function fixture(scene, name, x, z) {
  const group = new Group();
  group.name = name;
  group.position.set(x, 0, z);
  scene.add(group);
  return group;
}

function specimenCase(g) {
  box(g, walnut, 0, 0.32, 0, 1.76, 0.64, 1.66);
  box(g, oak, 0, 0.34, 0.83, 1.64, 0.42, 0.04);
  face(g, walnut, 0, 0.34, 0.854, 1.49, 0.32);
  face(g, 0xc98651, 0, 0.34, 0.858, 1.43, 0.26);
  box(g, brass, 0, 0.36, 0.89, 0.36, 0.06, 0.08);
  cap(g, honey, 0, 0.67, 0, 1.9, 0.1, 1.82);
  box(g, felt, 0, 0.73, 0, 1.73, 0.04, 1.64);
  const lid = fixture(g, "lid", 0, -0.77);
  lid.position.y = 0.76;
  lid.rotation.x = -0.32;
  box(lid, walnut, 0, 0.48, 0, 1.8, 0.96, 0.09);
  face(lid, honey, 0, 0.48, 0.05, 1.68, 0.84);
  face(lid, felt, 0, 0.48, 0.055, 1.61, 0.77);
  face(lid, brass, 0, 0.48, 0.06, 1.26, 0.025);
  lozenge(lid, brass, 0, 0.48, 0.065, 0.74, 0.59);
  lozenge(lid, ink, 0, 0.48, 0.07, 0.56, 0.45);
  lozenge(lid, cream, 0, 0.48, 0.075, 0.14, 0.33);
  for (const side of [-1, 1]) {
    sculpt(g, new CylinderGeometry(0.055, 0.055, 0.3, 10), brass, side * 0.6, 0.77, -0.76).rotation.z =
      Math.PI / 2;
    const x = side * 0.41;
    box(g, ink, x, 0.79, -0.05, 0.64, 0.08, 0.72);
    face(g, brass, x, 0.79, 0.314, 0.53, 0.024);
    sculpt(
      g,
      new CylinderGeometry(0.12, 0.25, 0.23, 6),
      side < 0 ? 0x72cac1 : 0xd96f51,
      x,
      0.945,
      -0.05,
    ).rotation.y = side * 0.25;
    box(g, cream, x, 0.77, 0.51, 0.35, 0.04, 0.15);
  }
}

function steps(g, up) {
  // The treads end behind the warp. Only flat nosing marks cross the landing.
  box(g, ink, 0, 0.84, -1.49, 1.14, 1.68, 0.02);
  for (let i = 0; i < 5; i++) {
    const h = 0.09 + (up ? 0.18 : 0.04) * i;
    const z = -0.61 - i * 0.19;
    // Only the exposed riser and tread are visible between the cheeks.
    face(g, walnut, 0, h / 2, z + 0.095, 1.08, h);
    face(g, up ? oak : walnut, 0, h + 0.018, z + 0.095, 1.09, 0.036);
    sculpt(g, new PlaneGeometry(1.09, 0.19).rotateX(-Math.PI / 2), up ? honey : oak, 0, h + 0.036, z);
  }
  for (const side of [-1, 1]) {
    const x = side * 0.71;
    box(g, walnut, x, 0.84, -0.45, 0.32, 1.68, 1.75);
    cap(g, oak, x, 1.69, -0.45, 0.36, 0.08, 1.78);
    face(g, oak, x, 0.87, 0.43, 0.23, 1.38);
    face(g, walnut, x, 0.82, 0.435, 0.13, 1.1);
    lozenge(g, brass, x, 1.32, 0.44, 0.17, 0.29);
    sculpt(g, new PlaneGeometry(0.22, 1.6).rotateX(-Math.PI / 2), honey, x, 1.734, -0.45);
  }
  inlay(g, ink, 0, 0, 1, 1);
  for (let i = 0; i < 3; i++) inlay(g, oak, 0, 0.35 - i * 0.3, 0.9, 0.07, 0.01);
}

function runner(g, w, d) {
  inlay(g, 0x843e37, 0, 0, w, d);
  inlay(g, honey, 0, 0, w - 0.2, d - 0.2, 0.01);
  inlay(g, 0xa64639, 0, 0, w - 0.29, d - 0.29, 0.012);
  if (d < 1) {
    lozenge(g, honey, 0, 0.016, 0, 0.69, 0.42, true);
    lozenge(g, walnut, 0, 0.019, 0, 0.43, 0.27, true);
    return;
  }
  for (const side of [-1, 1]) {
    inlay(g, 0x71313a, 0, side * (d / 2 - 0.27), w - 0.42, 0.11, 0.015);
    const x = side * (w / 2 - 0.93);
    lozenge(g, honey, x, 0.014, 0, 1.38, 2.14, true);
    lozenge(g, felt, x, 0.016, 0, 1.16, 1.87, true);
    lozenge(g, cream, x, 0.018, 0, 0.28, 1.24, true);
  }
  lozenge(g, 0x793039, 0, 0.014, 0, w - 3.42, 2.15, true);
  lozenge(g, honey, 0, 0.016, 0, w - 3.72, 1.87, true);
  lozenge(g, 0xb65743, 0, 0.018, 0, w - 4, 1.64, true);
}

function panelling(g, x, z, w, cellar) {
  box(g, cellar ? 0x537578 : 0x94afa2, x, 0.87, z, w, 1.74, 0.92);
  cap(g, walnut, x, 1.78, z, w, 0.09, 0.98);
  sculpt(g, new PlaneGeometry(w, 0.67).rotateX(-Math.PI / 2), 0x90563d, x, 1.829, z);
  face(g, honey, x, 1.706, z + 0.465, w, 0.055);
  face(g, oak, x, 0.6, z + 0.465, w, 0.16);
  for (const side of [-1, 1]) face(g, walnut, x + side * (w / 2 - 0.09), 1.17, z + 0.47, 0.18, 1.13);

  // Paired fan cuts at the shoulders of the upstairs panels.
  if (!cellar) {
    for (const side of [-1, 1]) {
      const edge = x + side * (w / 2 - 0.18);
      const angle = side < 0 ? -Math.PI / 2 : Math.PI;
      for (const [radius, color, depth] of [
        [0.36, oak, 0.475],
        [0.26, honey, 0.48],
      ])
        sculpt(g, new CircleGeometry(radius, 5, angle, Math.PI / 2), color, edge, 1.68, z + depth);
    }
    return;
  }

  // A lunar dial worked into the long stretch of plaster above the dado.
  if (w < 4) return;
  const y = 1.17;
  face(g, brass, x, y, z + 0.47, w - 0.86, 0.03);
  lozenge(g, brass, x, y, z + 0.475, 2.56, 0.94);
  lozenge(g, ink, x, y, z + 0.48, 2.23, 0.84);
  sculpt(g, new CircleGeometry(0.33, 16), cream, x, y, z + 0.485);
  sculpt(g, new CircleGeometry(0.277, 16), ink, x + 0.08, y + 0.045, z + 0.49);
  for (const side of [-1, 1]) {
    lozenge(g, honey, x + side * 0.68, y, z + 0.485, 0.15, 0.26);
    lozenge(g, brass, x + side * (w / 2 - 0.65), y, z + 0.475, 0.43, 0.32);
  }
}

export function paint({ cells, width, height, exits, actors }, scene) {
  scene.userData.indoor = true;
  const cellar = cells.some((c) => c.key === bank + 544);
  const reserved = new Set([...actors, ...exits].map(({ x, z }) => z * width + x));
  const at = (x, z) => (x >= 0 && x < width && z >= 0 && z < height ? cells[z * width + x] : undefined);
  const blocked = (x, z) => at(x, z)?.collision === 1 && !reserved.has(z * width + x);

  for (let z = 0; z < height; z++) {
    inlay(scene, z % 2 ? 0xd5a576 : 0xdaa979, (width - 1) / 2, z, width, 1, 0);
    if (z) inlay(scene, 0xb3815c, (width - 1) / 2, z - 0.5, width, 0.018, 0.004);
    for (let joint = 1 + ((z * 2) % 5); joint < width - 2; joint += 5)
      inlay(scene, 0xb3815c, joint - 0.5, z, 0.021, 0.98, 0.004);
    for (let x = 0; x < width; x++) {
      const c = at(x, z);
      function match(dx, dz, code, solid = false, layer = 1, behavior = 0) {
        const t = at(x + dx, z + dz);
        return (
          t?.key === bank + code &&
          t.elevation === c.elevation &&
          t.layer === layer &&
          t.behavior === behavior &&
          (solid ? blocked(x + dx, z + dz) : t.collision === 0)
        );
      }
      const shade = (dx) =>
        match(dx, 0, 566, false, 0) ||
        match(dx, 0, 539, true) ||
        [557, 567, 548, 549, 528, 529].some((code) => match(dx, 0, code));
      if (shade(0) && !shade(-1)) {
        let n = 1;
        while (shade(n)) n++;
        inlay(scene, 0xbf926b, x + (n - 1) / 2, z, n, 1, 0.003);
      }
      if (
        (match(0, 0, 536, false, 0) && match(0, 1, 539, true)) ||
        (match(0, 0, 547, false, 0) && match(0, 1, 538, true))
      ) {
        box(scene, walnut, x, 0.16, z + 1, 0.9, 0.32, 0.9);
        cap(scene, oak, x, 0.34, z + 1, 0.94, 0.06, 0.94);
        sculpt(scene, new PlaneGeometry(0.76, 0.76).rotateX(-Math.PI / 2), walnut, x, 0.374, z + 1);
        lozenge(scene, honey, x, 0.378, z + 1, 0.65, 0.65, true, 0);
      }
      if (
        match(0, 0, 534, true) &&
        match(1, 0, 535, true) &&
        match(0, 1, 542, true) &&
        match(1, 1, 543, true)
      ) {
        specimenCase(fixture(scene, "case", x + 0.5, z + 0.5));
      }
      if (
        match(0, 0, 532, true) &&
        match(1, 0, 533, true) &&
        match(0, 1, 540, true) &&
        match(1, 1, 541, true)
      ) {
        const g = fixture(scene, "shelves", x + 0.5, z + 1);
        box(g, walnut, 0, 0.94, 0, 1.94, 1.88, 0.86);
        sculpt(g, new PlaneGeometry(1.79, 0.72).rotateX(-Math.PI / 2), oak, 0, 1.885, 0);
        face(g, honey, 0, 1.8, 0.435, 1.94, 0.06);
        for (const y of [0.34, 1.08]) {
          face(g, ink, 0, y + 0.31, 0.46, 1.72, 0.62);
          box(g, oak, 0, y, 0.46, 1.82, 0.08, 0.07);
          for (const side of [-1, 1]) {
            box(g, side < 0 ? felt : oak, side * 0.42, y + 0.27, 0.46, 0.75, 0.44, 0.06);
            face(g, walnut, side * 0.42, y + 0.31, 0.495, 0.32, 0.16);
            face(g, cream, side * 0.42, y + 0.31, 0.5, 0.25, 0.1);
            face(g, brass, side * 0.42, y + 0.17, 0.497, 0.16, 0.035);
          }
        }
      }
      if (
        c.key === "Building/2" &&
        c.behavior === 134 &&
        c.layer === 0 &&
        blocked(x, z) &&
        match(0, -1, 551, true, 0) &&
        match(1, 0, 559, true)
      ) {
        const g = fixture(scene, "terminal", x, z);
        box(g, oak, 0.5, 0.36, 0, 1.94, 0.72, 0.9);
        face(g, walnut, 0.5, 0.31, 0.455, 1.76, 0.48);
        for (const x of [0.08, 0.92]) {
          face(g, 0x975538, x, 0.31, 0.46, 0.8, 0.41);
          face(g, brass, x, 0.41, 0.465, 0.26, 0.05);
        }
        face(g, honey, 0.5, 0.666, 0.455, 1.94, 0.07);
        box(g, ink, 0, 1.04, 0, 0.86, 0.67, 0.54);
        box(g, 0x86d6bd, 0, 1.06, 0.28, 0.68, 0.45, 0.04);
        face(g, 0x437773, 0, 1.23, 0.305, 0.68, 0.054);
        face(g, brass, 0.3, 0.777, 0.275, 0.065, 0.032);
        box(g, cream, 0.94, 0.79, 0.1, 0.58, 0.14, 0.43);
      }
      for (const center of [523, 577]) {
        if (
          match(0, 0, center, false, 0, 96) &&
          match(0, -1, center - 8, true, 0) &&
          [-1, 1].every((s) => match(s, 0, center + s, true, 0, 128) && match(s, -1, center - 8 + s, true, 0))
        ) {
          steps(fixture(scene, "stairs", x, z), center === 523);
        }
      }
      if (match(0, 0, 520, false, 1, 101) && match(1, 0, 521, false, 1, 101))
        runner(fixture(scene, "threshold", x + 0.5, z), 1.95, 0.96);
      if (match(0, 0, 544, false, 0)) {
        const column = (code) =>
          match(n, 0, code, false, 0) && match(n, 1, code + 8, false, 0) && match(n, 2, code + 16, false, 0);
        let n = 0;
        if (!column(544)) continue;
        n++;
        while (column(545)) n++;
        if (column(546)) runner(fixture(scene, "rug", x + n / 2, z + 1), n + 0.88, 2.88);
      }

      const panel = (dx) =>
        [517, 518, 519].some((code) => match(dx, 0, code, true)) ||
        match(dx, 0, 551, true, 0) ||
        match(dx, 0, 532, true) ||
        match(dx, 0, 533, true);
      if (panel(0) && !panel(-1)) {
        let n = 1;
        while (panel(n)) n++;
        const mid = x + (n - 1) / 2;
        panelling(scene, mid, z, n, cellar);
      } else if ([525, 526, 527, 531].some((code) => match(0, 0, code, true))) {
        let n = 1;
        while (match(n, 0, 525, true)) n++;
        box(scene, walnut, x + (n - 1) / 2, 0.23, z - 0.25, n, 0.46, 0.5);
        face(scene, oak, x + (n - 1) / 2, 0.39, z + 0.004, n, 0.09);
        sculpt(scene, new PlaneGeometry(n, 0.4).rotateX(-Math.PI / 2), oak, x + (n - 1) / 2, 0.465, z - 0.25);
        x += n - 1;
      }
    }
  }
}
