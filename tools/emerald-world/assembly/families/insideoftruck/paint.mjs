import { BoxGeometry, Color, Float32BufferAttribute } from "three";
import { sculpt } from "../../brush/brush.mjs";

const iron = 0x485054,
  edge = 0x788083,
  oak = 0x915636;

function timber(scene, color, x, y, z, w, h, d) {
  return sculpt(scene, new BoxGeometry(w, h, d), color, x, y, z);
}

// Long, staggered courses. Darken the foot of the walls and let the
// native truck lighting supply the changing spill from the tail lift.
function deck(scene, width, depth) {
  timber(scene, 0x553528, (width - 1) / 2, -0.12, (depth - 1) / 2, width, 0.19, depth);
  const courses = Math.ceil(depth / 0.36);
  const pitch = depth / courses;
  for (let i = 0; i < courses; i++) {
    const z = (i + 0.5) * pitch - 0.5;
    const joint = width * (0.25 + 0.13 * ((i * 3) % 5)) - 0.5;
    for (const [left, right] of [
      [-0.5, joint],
      [joint, width - 0.5],
    ]) {
      const span = right - left;
      const g = new BoxGeometry(span - 0.012, 0.04, pitch - 0.012, Math.ceil(span * 2));
      const colors = [],
        p = g.attributes.position;
      const tone = new Color([0xcb945e, 0xc58a57, 0xd09a67, 0xc18a5b][(i + (left > 0 ? 1 : 0)) % 4]);
      for (let j = 0; j < p.count; j++) {
        const x = p.getX(j) + span / 2 + left;
        const shade = Math.min(1, 0.56 + 0.33 * Math.min(x + 0.5, z + 0.5, depth - 0.5 - z));
        colors.push(...tone.clone().multiplyScalar(shade).toArray());
      }
      g.setAttribute("color", new Float32BufferAttribute(colors, 3));
      sculpt(scene, g, 0xffffff, left + span / 2, -0.02, z, 1);
    }
  }
}

function crate(scene, x, z) {
  timber(scene, oak, x, 0.35, z, 0.84, 0.7, 0.82);
  for (let i = -2; i <= 2; i++) {
    timber(scene, i % 2 ? 0xd69c59 : 0xe2ad69, x + i * 0.167, 0.72, z, 0.16, 0.05, 0.82);
  }
  for (const side of [-1, 1]) {
    const face = z + side * 0.43;
    for (const y of [0.08, 0.65]) timber(scene, 0xc88b4b, x, y, face, 0.84, 0.11, 0.05);
    timber(scene, iron, x + side * 0.29, 0.39, z, 0.065, 0.76, 0.93);
  }
  timber(scene, 0xe4cb9c, x + 0.04, 0.752, z - 0.09, 0.27, 0.014, 0.19).rotation.y = -0.13;
  timber(scene, 0xc78b50, x, 0.36, z + 0.429, 0.56, 0.085, 0.04).rotation.z = 0.69;
}

function runs(length, matches, draw) {
  for (let i = 0; i < length;) {
    if (!matches(i)) {
      i++;
      continue;
    }
    const start = i++;
    while (i < length && matches(i)) i++;
    draw((start + i - 1) / 2, i - start);
  }
}

export function paint({ width, height, cells, actors, exits }, scene) {
  scene.userData.indoor = true;
  const at = (x, z) => (x >= 0 && x < width && z >= 0 && z < height ? cells[z * width + x] : undefined);
  const occupied = (x, z) => actors.some((a) => a.x === x && a.z === z);
  const warp = (x, z) => exits.some((e) => e.x === x && e.z === z);
  const codes = cells.map(({ key }) => {
    const match = /^InsideOfTruck\/(\d+)$/.exec(key);
    const n = Number(match?.[1]);
    if (!(n >= 513 && n <= 548)) throw Error("Unsupported truck cell " + key);
    return n;
  });
  const solid = (x, z) => at(x, z)?.collision && at(x, z).elevation === 0 && !warp(x, z);
  const floor = (cell) => cell?.collision === 0 && cell.elevation === 3;
  const east = width - 1,
    south = height - 1;
  deck(scene, width, height);

  // The rear and cab planking sit beyond the event footprints. Keep
  // the camera-facing coaming low, even alongside the cargo.
  runs(
    width,
    (x) => solid(x, 0) && codes[x] >= 513 && codes[x] <= 517,
    (x, w) => {
      for (let i = 0; i < 6; i++)
        timber(scene, i % 2 ? 0xb3784c : 0xa56a44, x, 0.17 + i * 0.34, -0.58, w, 0.333, 0.16);
      for (const y of [0.1, 1.99]) timber(scene, iron, x, y, -0.62, w, 0.13, 0.23);
      for (const end of [-1, 1]) timber(scene, edge, x + end * (w / 2 - 0.08), 1, -0.62, 0.15, 2, 0.22);
      if (w >= 3) {
        const lamp = x - 0.08 * w;
        timber(scene, iron, lamp, 2.16, -0.61, 0.68, 0.24, 0.22);
        timber(scene, 0xffdf9b, lamp, 2.15, -0.48, 0.53, 0.14, 0.05);
      }
    },
  );
  runs(
    height,
    (z) => solid(0, z) && [521, 529, 537].includes(codes[z * width]),
    (z, d) => {
      for (let i = 0; i < 5; i++)
        timber(scene, i % 2 ? oak : 0xa56a44, -0.58, 0.17 + i * 0.34, z, 0.16, 0.333, d);
      timber(scene, iron, -0.61, 1.7, z, 0.21, 0.1, d);
    },
  );
  runs(
    width,
    (x) => solid(x, south) && codes[south * width + x] >= 544,
    (x, w) => {
      timber(scene, oak, x, 0.13, south + 0.39, w, 0.26, 0.19);
      timber(scene, edge, x, 0.28, south + 0.39, w, 0.06, 0.21);
    },
  );

  cells.forEach((cell, i) => {
    const x = i % width,
      z = Math.floor(i / width);
    if (
      [538, 539].includes(codes[i]) &&
      solid(x, z) &&
      !occupied(x, z) &&
      floor(at(x, z - 1)) &&
      solid(x, z + 1)
    )
      crate(scene, x, z);
  });

  // Flush to the outer edge. No static panel across the moving gate.
  runs(
    height,
    (z) => {
      const c = at(east, z);
      return (
        warp(east, z) &&
        c.behavior === 0x62 &&
        !c.collision &&
        c.elevation === 0 &&
        [520, 528, 536].includes(codes[z * width + east]) &&
        floor(at(east - 1, z))
      );
    },
    (z, d) => {
      timber(scene, edge, east + 0.43, -0.045, z, 0.14, 0.104, d).name = "sill";
      for (const offset of [0.39, 0.46]) timber(scene, iron, east + offset, 0.011, z, 0.018, 0.009, d);
    },
  );
}
