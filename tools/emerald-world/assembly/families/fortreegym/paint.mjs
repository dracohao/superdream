import { BoxGeometry, BufferGeometry, Float32BufferAttribute, PlaneGeometry } from "three";
import { sculpt } from "../../brush/brush.mjs";

const gym = (n) => "FortreeGym/" + n;
const ledge = (c) =>
  c?.collision === 1 &&
  c.behavior === 59 &&
  c.layer === 0 &&
  c.elevation === 0 &&
  (c.key === gym(524) || c.key === gym(525));
const floor = (c) =>
  c?.collision === 0 &&
  c.behavior === 0 &&
  c.layer === 0 &&
  c.elevation === 3 &&
  (c.key === gym(514) || c.key === gym(517) || c.key === gym(519));
const wall = (c) =>
  c?.collision === 1 &&
  c.behavior === 0 &&
  c.layer === 1 &&
  [528, 529, 536, 537, 538, 556, 559, 563, 568, 570, 571, 582, 583].some((n) => c.key === gym(n));

export function paint(reading, scene) {
  const { width, height, cells, border, actors, exits } = reading;
  scene.userData.indoor = true;
  const open = new Set([...actors, ...exits].map(({ x, z }) => z * width + x));
  const at = (x, z) =>
    x >= 0 && x < width && z >= 0 && z < height ? cells[z * width + x] : border[(z & 1) * 2 + (x & 1)];
  const clear = (x, z) => !open.has(z * width + x);
  const box = (x, y, z, w, h, d, color) => sculpt(scene, new BoxGeometry(w, h, d), color, x, y, z);
  const flat = (x, z, w, d, color, y = 0) =>
    sculpt(scene, new PlaneGeometry(w, d).rotateX(-Math.PI / 2), color, x, y, z, 1);

  // Two cuts of canvas share a spar. Bow the cloth forward between the
  // luff and the free edge, with a narrow contrasting hem at the foot.
  function sail(x, z, side, rise, color) {
    const point = (u, v) => [
      side * (0.09 + 2.14 * u),
      0.48 + 0.21 * u + rise * (1 - u) * v,
      0.24 * Math.sin(Math.PI * u) * (1 - v * v),
    ];
    for (const [lo, hi, tint] of [
      [0, 0.09, 0xeaa556],
      [0.09, 1, color],
    ]) {
      const positions = [];
      for (let i = 0; i < 8; i++) {
        const a = point(i / 8, lo),
          b = point((i + 1) / 8, lo);
        const c = point(i / 8, hi),
          d = point((i + 1) / 8, hi);
        positions.push(...a, ...b, ...c);
        if (i < 7) positions.push(...b, ...d, ...c);
      }
      const g = new BufferGeometry();
      g.setAttribute("position", new Float32BufferAttribute(positions, 3));
      if (side < 0) g.setIndex(Array.from({ length: positions.length / 3 }, (_, i) => i + 2 - 2 * (i % 3)));
      sculpt(scene, g, tint, x, 0, z);
    }
  }

  function surface(x, z) {
    const c = at(x, z);
    if (!c.collision) {
      if (c.behavior === 101 && !c.layer && [6, 7].some((n) => c.key === "Building/" + n)) return "threshold";
      return "deck";
    }
    if (!clear(x, z)) return "deck";
    if (ledge(c) && floor(at(x, z - 1)) && floor(at(x, z + 1))) return "lip";
    if (wall(c)) return "beam";
    if (c.key === gym(544) && !c.layer && !c.behavior) return "well";
    return "rim";
  }

  for (let z = 0; z < height; z++) {
    for (let x = 0; x < width;) {
      const kind = surface(x, z);
      let end = x + 1;
      while (end < width && surface(end, z) === kind) end++;
      const w = end - x,
        mid = x + (w - 1) / 2;
      if (kind === "deck") {
        // Stagger the scarfs independently of cell boundaries. Keep the
        // entire playable plane free for moving gates, even at their tips.
        flat(mid, z, w, 1, 0x745044, -0.014);
        const ash = [0xd9a66d, 0xe1b57d, 0xdcae73, 0xe5ba84];
        for (let row = 0; row < 3; row++) {
          let left = x - 0.5,
            seed = 7 * z + 5 * row + x;
          while (left < end - 0.5) {
            let span = Math.min(2.5 + (seed % 7) * 0.45, end - 0.5 - left);
            if (end - 0.5 - left - span < 0.65) span = end - 0.5 - left;
            flat(left + span / 2, z + (row - 1) / 3, span - 0.014, 0.321, ash[seed % 4]);
            left += span;
            seed += 3;
          }
        }
      } else if (kind === "lip" || kind === "threshold") {
        flat(mid, z, w, 1, 0x277478);
        for (const dz of [-0.39, 0.39]) flat(mid, z + dz, w, 0.045, 0xffdfa0, 0.006);
        if (kind === "lip" && w >= 3) {
          for (const side of [-1, 1]) {
            flat(mid + side * 0.34, z, 0.78, 0.115, 0xffefd1, 0.009).rotation.y = side * 0.42;
          }
        }
      } else if (kind === "well") {
        flat(mid, z, w, 1, 0x254554, -0.055);
        box(mid, -0.16, z, w, 0.22, 0.9, 0x355965);
      } else {
        const h = kind === "beam" ? 0.55 : 0.22;
        box(mid, h / 2 - 0.14, z, w, h + 0.28, 0.98, 0x654139);
        box(mid, h, z, w - 0.018, 0.09, 0.96, kind === "beam" ? 0x347777 : 0x996044);
        box(mid, h - 0.12, z + 0.487, w - 0.06, 0.045, 0.024, 0xe2aa60);
      }
      x = end;
    }
  }

  // The backed crest above the open dais is the loft's only tall silhouette.
  for (let z = 0; z + 1 < height; z++) {
    for (let x = 2; x + 2 < width; x++) {
      if (
        ![0, 1, 2, 3, 4].every((i) => {
          const a = at(x + i - 2, z),
            b = at(x + i - 2, z + 1);
          return (
            clear(x + i - 2, z) &&
            a.key === gym(531 + i) &&
            a.collision === 1 &&
            a.layer === 1 &&
            !a.behavior &&
            !a.elevation &&
            b.key === gym(539 + i) &&
            b.layer === 1 &&
            !b.behavior &&
            !b.elevation &&
            b.collision === (i === 0 || i === 4 ? 1 : 0)
          );
        })
      )
        continue;
      box(x, 1.51, z, 0.12, 2.68, 0.14, 0x734534);
      box(x, 2.82, z, 0.19, 0.14, 0.19, 0xf8bb59);
      sail(x, z, -1, 2.19, 0xffedd0);
      sail(x, z, 1, 1.72, 0x56b9b3);
    }
  }
}
