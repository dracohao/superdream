import { BoxGeometry, CylinderGeometry, Group, PlaneGeometry } from "three";
import { sculpt } from "../../brush/brush.mjs";

const ink = 0x304760,
  enamel = 0xf1f1da,
  jade = 0x448e91,
  brass = 0xf2ae53;
const glass = 0x99e8de,
  base = 0x648595;
const cube = new BoxGeometry();
function box(group, color, x, y, z, w, h, d) {
  const mesh = sculpt(group, cube, color, x, y, z);
  mesh.scale.set(w, h, d);
  return mesh;
}

function drum(group, color, x, y, z, r, h) {
  return sculpt(group, new CylinderGeometry(r, r, h, 12), color, x, y, z);
}

// Local +Z is the working edge. Keep the near half clear for the operator.
function bench(g, width, depth, kind) {
  const back = -0.23 * depth;
  box(g, ink, 0, 0.09, 0, width - 0.38, 0.18, depth - 0.38);
  box(g, jade, 0, 0.42, 0, width - 0.24, 0.55, depth - 0.26);
  box(g, base, 0, 0.7, 0, width, 0.08, depth);
  box(g, enamel, 0, 0.78, 0, width, 0.1, depth);
  for (const sign of [-1, 1]) {
    const x = sign * width * 0.21;
    box(g, glass, x, 0.55, depth / 2 - 0.12, width * 0.39, 0.19, 0.04);
    box(g, ink, x, 0.55, depth / 2 - 0.09, 0.23, 0.04, 0.04);
  }
  if (kind === "specimen") {
    // A shared worktop has one sample rack and a clean sorting end.
    const rack = new Group();
    rack.position.x = 0.95 - width / 2;
    g.add(rack);
    box(rack, ink, 0, 0.855, back, 1.25, 0.05, 0.54);
    for (const [x, color, h] of [
      [-0.41, brass, 0.26],
      [0, glass, 0.42],
      [0.41, 0xe58367, 0.33],
    ]) {
      drum(rack, color, x, 0.88 + h / 2, back, 0.13, h);
      drum(rack, enamel, x, 0.88 + h * 0.52, back, 0.135, 0.09);
      drum(rack, ink, x, 0.91 + h, back, 0.145, 0.06);
    }
    if (width > 3) {
      const end = width / 2 - 0.89;
      drum(g, base, end, 0.88, back, 0.38, 0.1);
      drum(g, glass, end, 0.95, back, 0.31, 0.045);
      box(g, ink, end + 0.42, 1.16, back, 0.08, 0.66, 0.1);
      box(g, ink, end + 0.2, 1.46, back, 0.5, 0.09, 0.1);
      drum(g, brass, end, 1.39, back, 0.11, 0.18);
    }
    box(g, brass, 0.39, 0.85, 0.32, 0.53, 0.04, 0.38).rotation.y = -0.13;
    return;
  }

  // Dial housing, inset face and angled needle.
  const x = width > 2 ? -0.62 : 0;
  box(g, ink, x, 1.15, back, 0.78, 0.64, 0.34);
  drum(g, brass, x, 1.16, back + 0.19, 0.27, 0.05).rotation.x = Math.PI / 2;
  drum(g, enamel, x, 1.16, back + 0.22, 0.22, 0.025).rotation.x = Math.PI / 2;
  box(g, ink, x + 0.05, 1.21, back + 0.24, 0.027, 0.19, 0.025).rotation.z = -0.78;
  if (width < 2) return;
  if (kind === "wind") {
    drum(g, base, 0.59, 0.89, back, 0.28, 0.12);
    drum(g, ink, 0.59, 1.27, back, 0.045, 0.65);
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3;
      const dx = Math.cos(a) * 0.35,
        dz = Math.sin(a) * 0.35;
      box(g, ink, 0.59 + dx / 2, 1.57, back + dz / 2, 0.36, 0.04, 0.04).rotation.y = -a;
      sculpt(g, new CylinderGeometry(0.11, 0.052, 0.14, 10), brass, 0.59 + dx, 1.6, back + dz);
    }
  } else {
    for (let i = 0; i < 3; i++) {
      const h = 0.35 + i * 0.14;
      drum(g, glass, 0.29 + i * 0.27, 0.83 + h / 2, back, 0.095, h);
      drum(g, jade, 0.29 + i * 0.27, 0.83 + h, back, 0.115, 0.055);
    }
  }
}

export function paint(reading, scene) {
  scene.userData.indoor = true;
  const { width, height, cells, actors, exits } = reading;
  const index = (x, z) => z * width + x;
  const reserved = new Set([...actors, ...exits].map((p) => index(p.x, p.z)));
  const at = (x, z) => (x >= 0 && x < width && z >= 0 && z < height ? cells[index(x, z)] : undefined);
  const solid = (x, z) => {
    const c = at(x, z);
    if (!c?.collision || reserved.has(index(x, z))) return;
    if (c.key === "Building/4") return "terminal";
    if (c.key.startsWith("Lab/")) return Number(c.key.slice(4));
  };
  const weather = cells.some((c) => c.key === "Lab/607");
  sculpt(
    scene,
    new PlaneGeometry(width, height, width, height).rotateX(-Math.PI / 2),
    weather ? 0xbcd5d5 : 0xe3debf,
    (width - 1) / 2,
    0,
    (height - 1) / 2,
    1,
  );

  const used = new Set();
  function claim(name, x, z, w, d) {
    const g = new Group();
    g.name = name;
    g.position.set(x + (w - 1) / 2, 0, z + (d - 1) / 2);
    scene.add(g);
    for (let j = z; j < z + d; j++) for (let i = x; i < x + w; i++) used.add(index(i, j));
    return g;
  }

  // Look across open floor to the opposite station. A short empty aisle
  // with no partner is still preferable to a wall.
  function score(x, z, side) {
    let distance = 0;
    for (; distance < 5; distance++) {
      const c = at(x + side * distance, z);
      if (!c || c.collision || c.elevation !== 3)
        return distance + (distance && ["Lab/595", "Lab/596"].includes(c?.key) ? 6 : 0);
    }
    return distance;
  }

  const wall = new Set([
    520, 521, 522, 523, 524, 525, 526, 528, 529, 530, 531, 536, 537, 538, 539, 572, 588, 607, 615, 622, 648,
    649, 656, 657,
  ]);
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      const key = solid(x, z);
      if (!key || used.has(index(x, z))) continue;
      const matches = (rows, offset = 0) =>
        rows.every((row, j) =>
          row.every(
            (k, i) => solid(x + offset + i, z + j) === k && at(x + offset + i, z + j).elevation === 0,
          ),
        );
      const wind = key === 612;
      const narrow = matches([[608], [596], [604]]);
      if (
        narrow ||
        matches([
          [wind ? 612 : 608, wind ? 613 : 609],
          [595, 596],
          [650, 651],
        ])
      ) {
        const w = narrow ? 1 : 2;
        const east = score(x + w, z + 1, 1) >= score(x - 1, z + 1, -1);
        const g = claim(wind ? "wind" : "pressure", x, z, w, 3);
        g.rotation.y = east ? Math.PI / 2 : -Math.PI / 2;
        bench(g, 2.72, w - 0.12, g.name);
      } else if (
        matches([
          [556, 557],
          [564, 565],
        ]) ||
        matches([
          [592, 593],
          [600, 601],
        ]) ||
        matches([
          [532, 533],
          [540, 541],
        ])
      ) {
        let w = 2;
        while (
          key === 556 &&
          matches(
            [
              [556, 557],
              [564, 565],
            ],
            w,
          )
        )
          w += 2;
        bench(claim("specimen", x, z, w, 2), w - 0.13, 1.65, "specimen");
      } else if (wall.has(key)) {
        let w = 1;
        while (wall.has(solid(x + w, z))) w++;
        const g = claim("bulkhead", x, z, w, 1);
        const h = z === 0 ? 1.96 : 1.04;
        box(g, base, 0, h / 2, 0, w, h, 1);
        box(g, enamel, 0, h, 0, w, 0.09, 1);
        box(g, jade, 0, h - 0.21, 0.49, w, 0.1, 0.04);
        for (let i = 0; i < w; i++) {
          const k = solid(x + i, z);
          if ((k === 528 || k === 530 || k === 648) && solid(x + i + 1, z) === k + 1) {
            const cx = i + 1 - w / 2;
            box(g, ink, cx, h + 0.06, 0, 1.79, 0.08, 0.79);
            box(g, glass, cx, h + 0.11, 0, 1.61, 0.04, 0.61);
            box(g, enamel, cx, h + 0.14, 0, 0.06, 0.04, 0.64);
          }
        }
      } else if (key === "terminal") {
        const g = claim("terminal", x, z, 1, 1);
        box(g, ink, 0, 0.68, 0, 0.91, 1.36, 0.86);
        box(g, glass, 0, 1, 0.44, 0.7, 0.45, 0.04);
      } else {
        // Short cabinets, partition ends and stair cheeks share a low profile.
        let d = 1;
        while (solid(x, z + d) === key) d++;
        const g = claim("cabinet", x, z, 1, d);
        box(g, base, 0, 0.34, 0, 0.87, 0.68, d - 0.13);
        box(g, enamel, 0, 0.72, 0, 0.94, 0.09, d - 0.06);
        box(g, brass, 0, 0.53, d / 2 - 0.05, 0.32, 0.06, 0.04);
      }
    }
  for (const { x, z } of exits) {
    const stair = at(x, z)?.behavior === 96;
    box(scene, stair ? ink : jade, x, 0.005, z, 1, 0.01, 0.84);
    for (const dz of stair ? [-0.27, 0, 0.27] : [0.25])
      box(scene, enamel, x, 0.016, z + dz, 0.85, 0.012, 0.055);
  }
}
