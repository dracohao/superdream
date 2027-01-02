import { BoxGeometry, Color, BufferGeometry, Float32BufferAttribute, PlaneGeometry } from "three";
import { sculpt } from "../../brush/brush.mjs";

// Floor, deep cut, exposed face, sunlit lip.
const finishes = new Map([
  ["SecretBaseRedCave", [0xe2aa80, 0x693e43, 0xa8513d, 0xd77e55]],
  ["SecretBaseBrownCave", [0xd2ae81, 0x503a36, 0x815341, 0xb48258]],
  ["SecretBaseBlueCave", [0xaac9cb, 0x34405e, 0x516f94, 0x86a9bf]],
  ["SecretBaseYellowCave", [0xf2d599, 0x81503b, 0xba793d, 0xe9ac53]],
  ["SecretBaseTree", [0xd8a467, 0x51362e, 0x885136, 0xc18449]],
  ["SecretBaseShrub", [0xb5c679, 0x294a3c, 0x48764a, 0x8eb951]],
]);
const rock = new Set([513, 515, 517, 519, 521, 523, 524, 525, 527, 528, 529, 530, 531]);

export function paint({ width, height, cells, border, actors, exits }, scene) {
  const bank = border[0].key.split("/")[0];
  if (!finishes.has(bank)) throw Error("Unsupported hideout " + bank);
  const [sand, dark, face, rim] = finishes.get(bank);
  const tree = bank === "SecretBaseTree",
    hedge = bank === "SecretBaseShrub";
  scene.userData.indoor = true;
  const at = (x, z) => (x >= 0 && x < width && z >= 0 && z < height ? cells[z * width + x] : undefined);
  const reserved = new Set([...actors, ...exits].map(({ x, z }) => x + "," + z));
  const free = (x, z) => !reserved.has(x + "," + z);
  const is = (c, n, behavior, layer = 0) =>
    c?.key === bank + "/" + n && c.layer === layer && c.behavior === behavior;
  const ground = (c) => c?.elevation === 3 && !c.collision && c.layer === 0;
  function wall(x, z) {
    const c = at(x, z);
    if (!free(x, z) || c?.collision !== 1 || ![0, 3].includes(c.elevation)) return 0;
    const n = c.word & 1023;
    if (!((rock.has(n) && is(c, n, 1)) || is(c, 514, 183))) return 0;
    // Keep the near edge low enough to see a walker immediately behind it.
    return ground(at(x, z - 1)) ? 0.22 : ground(at(x, z + 1)) ? 1.06 : 0.57;
  }
  const holes = new Set();
  for (let i = 0; i < cells.length; i++) {
    const x = i % width,
      z = Math.floor(i / width);
    const a = cells[i],
      b = at(x, z + 1);
    if (
      is(a, 546, 194, 1) &&
      is(b, 547, 194, 1) &&
      [a, b].every((c) => c.collision === 1 && c.elevation === 3) &&
      free(x, z) &&
      free(x, z + 1)
    )
      holes.add(i);
  }

  function box(name, x, y, z, w, h, d, color) {
    const mesh = sculpt(scene, new BoxGeometry(w, h, d, Math.ceil(w / 3)), color, x, y, z);
    mesh.name = name;
    return mesh;
  }

  // One continuous cut per run. The lower course stays plumb, while the
  // exposed beds above it turn down at the ends and break at narrow joints.
  function relief(mid, z, span, h) {
    const blue = bank === "SecretBaseBlueCave",
      red = bank === "SecretBaseRedCave";
    const ochre = bank === "SecretBaseYellowCave";
    const pitch = blue ? 1.29 : red ? 1.85 : ochre ? 2.35 : tree ? 1.95 : 1.55;
    const count = Math.max(1, Math.round(span / pitch));
    const positions = [],
      tints = [],
      indices = [];
    const tint = (a, b, f) => new Color(a).lerp(new Color(b), f);
    const edge = tint(rim, sand, hedge ? 0.05 : 0.32);
    const base = tint(face, dark, 0.38);
    function facet(points, color, light = 1) {
      const i = positions.length / 3;
      for (const p of points) {
        positions.push(...p);
        tints.push(color.r * light, color.g * light, color.b * light);
      }
      indices.push(i, i + 1, i + 2);
      if (points.length === 4) indices.push(i, i + 2, i + 3);
    }
    const shoulder = tint(face, rim, 0.28);
    const bed = tint(face, rim, hedge ? 0.17 : blue ? 0.65 : 0.44);
    const seam = red || ochre ? edge : bed;
    const courses = tree ? [shoulder, new Color(rim)] : [base, seam, shoulder, hedge ? bed : new Color(rim)];
    if (tree) courses.push(edge, new Color(rim), base, shoulder);
    else if (!hedge) courses.push(edge);
    courses.push(bed, new Color(face));

    // Shear the fractures across the roof, pinning both ends to the cell boundary.
    const bend = (x) => Math.sin((x + mid) * 1.63 + z * 2.1);
    let previous;
    function section(x, rise, light, knot = 0) {
      const wave = bend(x);
      const skew = Math.min(0.32, span / 2 - Math.abs(x)) * Math.sin(2.4 * x + z);
      const point = (y, d) => [x + skew * (0.3 - d), y * h, d];
      const line = 0.59 + wave * (ochre ? 0.085 : 0.047);
      const lip = 0.81 + wave * 0.055 + rise * 0.06;
      const top = 0.91 + rise * (hedge ? 0.12 : 0.195);
      const front = (blue ? 0.39 : 0.31) + wave * 0.06 - (1 - rise) * 0.19;
      const row = [point(0.48, 0.48)];
      if (!tree) row.push(point(line, 0.493), point(line + (red ? 0.035 : 0.062), 0.495));
      row.push(point(lip, tree ? 0.34 + 0.15 * rise : 0.47), point(top - 0.035, front));
      if (tree) {
        // The growth ring opens around a knot, then closes on the far side.
        const ring = -0.05 + wave * 0.086;
        row.push(
          point(top, front - 0.045),
          point(top, ring + 0.022 + knot),
          point(top, ring - 0.015 + knot * 0.65),
          point(top, ring - 0.025 - knot),
        );
      } else if (!hedge) {
        row.push(point(top, front - 0.055 - 0.04 * wave));
      }
      row.push(point(top - 0.05, -0.34 + wave * 0.07), point(0.48, -0.48));
      if (previous) {
        for (let j = 0; j < courses.length; j++)
          facet([previous[j], row[j], row[j + 1], previous[j + 1]], courses[j], light);
      }
      if (!previous || x === span / 2) {
        const center = point(0.66, 0);
        for (let j = 0; j < row.length; j++) {
          const a = row[j],
            b = row[(j + 1) % row.length];
          facet(previous ? [center, b, a] : [center, a, b], j < (tree ? 1 : 3) ? base : bed);
        }
      }
      previous = row;
    }
    let left = -span / 2;
    section(left, 0.12, 1);
    for (let i = 1; i <= count; i++) {
      const end = i === count ? span / 2 : ((i + 0.29 * bend(i) - count / 2) * span) / count;
      const w = end - left,
        wave = bend(left + w * 0.5);
      const rise = 0.81 + 0.19 * wave;
      section(left + w * (0.21 + 0.12 * wave), rise, tree ? 0.43 : 0.8);
      if (tree && w > 1.45) section(left + w * 0.48, rise, 1, 0.078 + 0.048 * wave);
      section(end - w * (0.19 - 0.105 * wave), blue ? rise * 0.66 : 0.84 - 0.16 * wave, 1 + 0.17 * wave);
      section(end, 0.12, tree ? 0.34 : 0.71);
      if (hedge) {
        // A spray rooted in the crown. Fold each blade along its midrib.
        for (const side of [-1, 0, 1]) {
          const angle = side * 2.08 + wave * 1.25;
          const dx = Math.sin(angle),
            dz = -Math.cos(angle);
          const blade = (length, width, y) => [
            left + w * (0.5 + length * dx - width * dz),
            h * y,
            length * dz + width * dx,
          ];
          const root = blade(0, 0, 0.8),
            ridge = blade(0.24, 0, 1.28);
          const tip = blade(0.48, 0, 1.12 + 0.11 * dx);
          const l = blade(0.23, -0.19, 1.1),
            r = blade(0.23, 0.19, 1.12);
          const leaf = side === 1 ? edge : tint(face, rim, 0.58 + 0.32 * wave);
          facet([root, ridge, l], leaf, 0.84);
          facet([l, ridge, tip], leaf);
          facet([root, r, ridge], leaf);
          facet([ridge, r, tip], leaf, 1.17);
        }
      }
      left = end;
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(positions, 3));
    g.setAttribute("color", new Float32BufferAttribute(tints, 3));
    g.setIndex(indices);
    sculpt(scene, g, 0xffffff, mid, 0, z).name = hedge ? "Foliage" : tree ? "Heartwood" : "Stratum";
  }

  // Shared corner shading keeps the walking plane seamless under live decorations.
  const floor = new PlaneGeometry(width, height, width, height).rotateX(-Math.PI / 2);
  const colors = [];
  for (let z = 0; z <= height; z++)
    for (let x = 0; x <= width; x++) {
      const shade = [wall(x, z), wall(x - 1, z), wall(x, z - 1), wall(x - 1, z - 1)].filter(Boolean).length;
      const grain = tree ? Math.sin(z * 2.6 + x * 0.22) : Math.sin(x * 0.83 + Math.cos(z * 1.3));
      colors.push(...new Color(sand).multiplyScalar(0.98 + 0.065 * grain - 0.12 * shade).toArray());
    }
  floor.setAttribute("color", new Float32BufferAttribute(colors, 3));
  const indices = [];
  for (let i = 0; i < cells.length; i++)
    if (!holes.has(i) && !holes.has(i - width)) indices.push(...floor.index.array.subarray(i * 6, i * 6 + 6));
  floor.setIndex(indices);
  sculpt(scene, floor, 0xffffff, (width - 1) / 2, 0, (height - 1) / 2, 1).name = "Clearing";
  for (const i of holes) {
    const x = i % width,
      z = Math.floor(i / width) + 0.5;
    box("Recess", x, -0.19, z, 1, 0.08, 2, 0x342934);
    for (const sign of [-1, 1]) {
      box("Cut", x + sign * 0.46, -0.075, z, 0.08, 0.15, 2, dark);
      box("Sill", x, -0.075, z + sign * 0.94, 0.84, 0.15, 0.12, face);
    }
  }

  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      const c = at(x, z),
        h = wall(x, z);
      if (h) {
        let end = x + 1;
        while (wall(end, z) === h) end++;
        const span = end - x,
          mid = (x + end - 1) / 2;
        box("Foot", mid, h * 0.12, z, span, h * 0.24, 0.998, dark);
        box("Face", mid, h * 0.36, z, span, h * 0.24, 0.96, face);
        relief(mid, z, span, h);
        x = end - 1;
      } else if (
        ground(c) &&
        is(c, 516, 101) &&
        exits.some((e) => e.x === x && e.z === z) &&
        ground(at(x, z - 1)) &&
        is(at(x, z + 1), 524, 1) &&
        at(x, z + 1).collision === 1 &&
        free(x, z + 1)
      ) {
        // Flush bands on the apron, outside the actual warp.
        for (let j = 0; j < 3; j++)
          box("Tread", x, 0.003, z + 0.67 + j * 0.32, 0.96, 0.006, 0.29, [rim, face, dark][j]);
      }
    }
}
