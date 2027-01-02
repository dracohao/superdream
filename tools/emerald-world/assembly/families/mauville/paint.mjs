import { BoxGeometry, DodecahedronGeometry, Mesh, MeshBasicMaterial, PlaneGeometry } from "three";

// Match the lintel and the front course independently. A run can include
// several doors, as on the paired entrances beside the cycle road.
const courses = [
  ["General", 33, 25, [32, 19, 34], 0xad6545],
  ["General", 65, 57, [96, 66, 67], 0xc45942],
  ["General", 97, 89, [96, 98, 99], 0x4988ac],
  ["General", 461, 453, [456, 457, 458, 459, 460], 0x588b87],
  ["Mauville", 684, 676, [667, 685, 631, 669, 680, 681, 683, 682], 0x497784],
  ["Mauville", 649, 641, [670, 668, 671], 0x597488],
  ["Mauville", 723, 746, [721, 739, 722, 730, 738], 0x995543],
  ["Mauville", 929, 921, [928, 915, 916], 0xb27048],
  ["Mauville", 980, 972, [978, 979, 981, 982], 0x796561],
].map(([bank, door, lintel, sides, roof]) => ({
  door: bank + "/" + door,
  lintel: bank + "/" + lintel,
  roof,
  sides: new Set(sides.map((n) => bank + "/" + n)),
}));

const wood = new Set(["General/198", "General/199", "General/22", "General/23"]);
const street = new Set(
  [94, 256, 257, 258, 264, 266, 273, 274, 280, 281, 282, 288, 289, 290, 296, 297, 298].map(
    (n) => "General/" + n,
  ),
);

function surface(c) {
  if (wood.has(c.key) || c.key === "Mauville/657") return 0x527854;
  if (c.behavior === 16 || c.behavior === 21) return 0x559cad;
  if (c.behavior === 6 || c.behavior === 7) return 0xd9bc84;
  if (c.behavior === 12 || c.behavior === 112) return 0xa59780;
  if (street.has(c.key)) return 0xd8c797;
  if (c.behavior === 2) return 0x66984f;
  return c.collision ? 0x899661 : 0x99bb69;
}

function noise(x, z) {
  const v = Math.sin(72.31 * x + 39.79 * z + 3) * 43317;
  return v - Math.floor(v);
}

const box = new BoxGeometry(),
  crown = new DodecahedronGeometry(1);
const plane = new PlaneGeometry().rotateX(-Math.PI / 2);

export function paint({ width, height, cells, actors, exits }, scene) {
  if (
    !cells.some((c) => c.key.startsWith("Mauville/")) ||
    cells.some((c) => !/^(General|Mauville)\//.test(c.key))
  )
    throw Error("Expected General and Mauville terrain");

  const at = (x, z) => (x >= 0 && x < width ? cells[z * width + x] : undefined);
  const clear = new Set([...actors, ...exits].map((p) => p.x + "," + p.z));
  for (const { x, z } of exits) clear.add(x + "," + (z + 1));
  const solid = (x, z) => at(x, z)?.collision === 1 && at(x, z).elevation === 0 && !clear.has(x + "," + z);
  const doors = [];
  scene.userData.indoor = false;
  scene.userData.buildings = doors;

  const paints = new Map();
  function add(name, shape, tint, x, y, z, w, h, d) {
    if (!paints.has(tint)) paints.set(tint, new MeshBasicMaterial({ color: tint }));
    const mesh = new Mesh(shape, paints.get(tint));
    mesh.name = name;
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    scene.add(mesh);
    return mesh;
  }

  // Keep the walk plane continuous. Only interrupted, blocked spans rise.
  function planting(x, z) {
    if (!solid(x, z)) return;
    const key = at(x, z).key;
    if (wood.has(key)) return "Grove";
    if (key === "Mauville/657") return "Verge";
  }
  for (let z = 0; z < height; z++) {
    for (let x = 0; x < width;) {
      const tint = surface(at(x, z));
      let end = x + 1;
      while (end < width && end - x < 5 && surface(at(end, z)) === tint) end++;
      add("Ground", plane, tint, (x + end - 1) / 2, 0, z, end - x, 1, 1).userData.fieldMaterial = 1;
      x = end;
    }
    for (let x = 0; x < width;) {
      const kind = planting(x, z);
      if (!kind) {
        x++;
        continue;
      }
      const start = x;
      while (planting(x, z) === kind) x++;
      if (x - start === 1 && planting(start, z - 1) !== kind && planting(start, z + 1) !== kind) continue;
      const hedge = kind === "Verge";
      const length = x - start;
      add(kind, box, hedge ? 0xb39a6a : 0x395f43, (start + x - 1) / 2, 0.085, z, length - 0.06, 0.17, 0.81);
      // Vary lobe widths along the whole bed. Shorter skirts face open land.
      for (let u = start - 0.5; u < x - 0.5;) {
        const t = noise(u, z);
        const left = x - 0.5 - u,
          desired = (hedge ? 0.68 : 1.24) + 0.74 * t;
        const span = left < desired + 0.44 ? left : desired;
        const mid = u + span / 2,
          i = Math.round(mid);
        const fringe = planting(i, z + 1) !== "Grove";
        const high = hedge ? 0.39 + 0.16 * t : (fringe ? 1.23 : 1.72) + 0.52 * t;
        const green = hedge ? 0x619149 : fringe ? 0x488456 : 0x356d52;
        if (!hedge) add(kind, box, 0x674f38, mid, 0.34, z, span * 0.21, 0.68, 0.28);
        add(kind, crown, green, mid, 0.56 * high, z - 0.05, span * 0.5, high * 0.53, 0.44);
        add(
          kind,
          crown,
          hedge ? 0x98b94f : 0x71a254,
          mid + span * (t - 0.5) * 0.29,
          0.82 * high,
          z + 0.08,
          span * 0.34,
          high * 0.26,
          0.34,
        );
        if (hedge && t > 0.55) add(kind, crown, 0xffcf72, mid, 0.87 * high, z + 0.32, 0.088, 0.078, 0.085);
        u += span;
      }
    }
  }

  const covered = new Set();
  for (const { x, z } of exits) {
    const cell = at(x, z),
      back = at(x, z - 1),
      step = at(x, z + 1);
    const style = courses.find((s) => s.door === cell?.key && s.lintel === back?.key);
    if (
      !style ||
      cell.elevation !== 0 ||
      ![96, 105].includes(cell.behavior) ||
      ![0, 3].includes(back.elevation) ||
      step?.collision !== 0 ||
      step.elevation !== 3
    )
      continue;
    const wing = (i) => solid(i, z) && solid(i, z - 1) && style.sides.has(at(i, z).key);
    if (!wing(x - 1) || !wing(x + 1)) continue;
    doors.push([x, z]);
    // A recessed back wall gives depth without capping a warp or its approach.
    if (solid(x, z - 1)) {
      add("Recess", box, 0x473e36, x, 0.76, z - 1, 0.98, 1.52, 0.86);
      add("Lintel", box, style.roof, x, 1.61, z - 1, 0.99, 0.24, 0.94);
    }
    for (const dir of [-1, 1]) {
      let end = x + dir;
      if (covered.has(z * width + end)) continue;
      while (wing(end)) {
        covered.add(z * width + end);
        end += dir;
      }
      const size = Math.abs(end - x) - 1,
        mid = (end + x) / 2;
      add("Plinth", box, 0x846d51, mid, 0.14, z - 0.52, size - 0.08, 0.28, 1.75);
      add("Wall", box, 0xefd9a4, mid, 0.87, z - 0.56, size - 0.11, 1.26, 1.63);
      for (const side of [-1, 1])
        add("Eave", box, style.roof, mid, 1.66, z - 0.51 + side * 0.448, size - 0.03, 0.15, 1.01).rotation.x =
          side * 0.44;
      add("Ridge", box, 0x604e41, mid, 1.9, z - 0.51, size - 0.02, 0.13, 0.16);
      add("Frame", box, 0x795336, mid, 0.94, z + 0.28, 0.64, 0.67, 0.08);
      add("Glass", box, 0x537579, mid, 0.95, z + 0.33, 0.5, 0.51, 0.04);
      add("Sill", box, 0xffe5ae, mid, 0.63, z + 0.35, 0.74, 0.09, 0.14);
    }
  }
}
