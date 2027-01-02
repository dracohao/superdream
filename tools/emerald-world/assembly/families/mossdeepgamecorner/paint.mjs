import {
  BoxGeometry,
  BufferGeometry,
  CylinderGeometry,
  Float32BufferAttribute,
  Group,
  PlaneGeometry,
} from "three";
import { sculpt } from "../../brush/brush.mjs";

const walnut = 0x613b37,
  cedar = 0xa55938,
  honey = 0xd89250,
  brass = 0xf2bd66;
const ink = 0x342831,
  jade = 0x236565,
  linen = 0xffdfa0;

function box(parent, color, x, y, z, w, h, d) {
  return sculpt(parent, new BoxGeometry(w, h, d, Math.ceil(w / 3), 1, Math.ceil(d / 3)), color, x, y, z);
}

function surface(scene, color, x, z, w, d, y = 0) {
  sculpt(
    scene,
    new PlaneGeometry(w, d, Math.ceil(w / 3), Math.ceil(d / 3)).rotateX(-Math.PI / 2),
    color,
    x,
    y,
    z,
    1,
  );
}

// Cut the corners before planing the lip. The underside beds into the piece below.
function facing(parent, color, x, y, z, width, depth, height, cut, bevel) {
  const points = [],
    faces = [];
  function rim(inset, level) {
    const a = width / 2 - inset,
      b = depth / 2 - inset,
      c = cut - inset * 0.6;
    return [
      [-a + c, level, b],
      [a - c, level, b],
      [a, level, b - c],
      [a, level, -b + c],
      [a - c, level, -b],
      [-a + c, level, -b],
      [-a, level, -b + c],
      [-a, level, b - c],
    ];
  }
  const foot = rim(0, 0),
    top = rim(bevel, height);
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8,
      k = points.length / 3;
    points.push(...foot[i], ...foot[j], ...top[j], ...top[i]);
    faces.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  const k = points.length / 3;
  for (const v of top) points.push(...v);
  for (let i = 1; i < 7; i++) faces.push(k, k + i, k + i + 1);
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(points, 3));
  g.setIndex(faces);
  return sculpt(parent, g, color, x, y, z);
}

// Paired sweeps of marquetry line up across the sliding pieces.
function inlay() {
  const points = [],
    faces = [];
  for (const sign of [-1, 1]) {
    for (let i = 0; i <= 4; i++) {
      const t = (i * Math.PI) / 8,
        k = points.length / 3;
      for (const r of [0.14, 0.208])
        points.push(sign * (0.174 - r * Math.cos(t)), 0, sign * (0.174 - r * Math.sin(t)));
      if (i) faces.push(k - 2, k, k - 1, k - 1, k, k + 1);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(points, 3));
  g.setIndex(faces);
  return g;
}

// Each case has a recessed sliding puzzle. Turn the missing corner toward the aisle.
function cabinet(scene, x, z, hand) {
  const body = new Group();
  body.name = "Puzzle cabinet";
  body.position.set(x, 0, z);
  scene.add(body);
  box(body, walnut, 0, 0.09, 0, 1.74, 0.18, 1.64);
  // Rake the two side boards under the sloped lid.
  const slope = 0.21;
  const shell = box(body, cedar, 0, 0.45, 0, 1.65, 0.62, 1.55);
  const vertices = shell.geometry.attributes.position;
  for (let i = 0; i < vertices.count; i++) {
    if (vertices.getY(i) > 0) vertices.setY(i, 0.34 - vertices.getZ(i) * Math.tan(slope));
  }
  shell.geometry.computeVertexNormals();
  box(body, walnut, 0, 0.42, 0.78, 1.36, 0.38, 0.04);
  box(body, honey, 0, 0.42, 0.81, 1.22, 0.27, 0.03);
  box(body, cedar, 0, 0.42, 0.83, 1.14, 0.2, 0.025);
  for (const side of [-1, 1]) {
    box(body, honey, side * 0.76, 0.46, 0.78, 0.105, 0.58, 0.12);
    sculpt(body, new CylinderGeometry(0.064, 0.088, 0.052, 8), brass, side * 0.35, 0.42, 0.861).rotation.x =
      Math.PI / 2;
  }

  const lid = new Group();
  body.add(lid);
  lid.position.y = 0.95;
  lid.rotation.x = slope;
  box(lid, walnut, 0, -0.12, 0, 1.89, 0.27, 1.85);
  facing(lid, honey, 0, 0.008, 0, 1.82, 1.78, 0.067, 0.13, 0.033);
  box(lid, ink, 0, 0.076, 0, 1.42, 0.04, 1.42);
  for (const side of [-1, 1]) {
    box(lid, cedar, side * 0.8, 0.07, 0, 0.09, 0.055, 1.58);
    for (const end of [-1, 1])
      sculpt(lid, new CylinderGeometry(0, 0.064, 0.032, 8, 1, true), brass, side * 0.8, 0.112, end * 0.76);
  }
  const sweep = inlay();
  for (let row = -1; row <= 1; row++) {
    for (let col = -1; col <= 1; col++) {
      if (row === 1 && col === hand) continue;
      const px = col * 0.445,
        pz = row * 0.445;
      const edge = Math.abs(row) + Math.abs(col) === 1;
      facing(lid, edge ? jade : 0xb54e32, px, 0.092, pz, 0.41, 0.41, 0.098, 0.064, 0.031);
      const turn = row * col === hand || (row === 0 && col === hand);
      sculpt(lid, sweep, edge ? 0x79cdb1 : linen, px, 0.193, pz).rotation.y = turn ? Math.PI / 2 : 0;
    }
  }
}

function wall(scene, x, z, width, height) {
  box(scene, 0x537477, x, height / 2, z, width, height, 0.78);
  box(scene, walnut, x, 0.32, z + 0.39, width, 0.64, 0.1);
  box(scene, honey, x, 0.65, z + 0.39, width, 0.07, 0.16);
  box(scene, walnut, x, height, z, width, 0.14, 0.92);
}

function sconce(scene, x, z) {
  box(scene, walnut, x, 1.27, z + 0.39, 0.84, 0.88, 0.12);
  box(scene, brass, x, 1.27, z + 0.45, 0.68, 0.72, 0.06);
  box(scene, linen, x, 1.27, z + 0.48, 0.56, 0.6, 0.025);
  for (const dx of [-0.17, 0.17]) box(scene, cedar, x + dx, 1.27, z + 0.485, 0.036, 0.61, 0.026);
}

function counter(scene, x, z, width) {
  box(scene, walnut, x, 0.36, z, width, 0.72, 0.78);
  box(scene, cedar, x, 0.4, z + 0.39, width - 0.14, 0.44, 0.05);
  box(scene, brass, x, 0.67, z + 0.4, width, 0.045, 0.06);
  box(scene, honey, x, 0.79, z, width, 0.16, 0.95);
  box(scene, brass, x, 0.874, z, width - 0.19, 0.014, 0.62);
  box(scene, jade, x, 0.882, z, width - 0.26, 0.012, 0.55);
}

export function paint({ cells, width, height, actors, exits }, scene) {
  scene.name = "Mossdeep City Game Corner 1F";
  scene.userData.indoor = true;
  const reserved = new Set([...actors, ...exits].map(({ x, z }) => x + "," + z));
  const at = (x, z) => x >= 0 && x < width && z >= 0 && z < height && cells[z * width + x];
  function cellIs(x, z, code, solid = true) {
    const cell = at(x, z);
    const bank = code < 512 ? "Building" : "MossdeepGameCorner";
    return (
      cell &&
      cell.key === bank + "/" + code &&
      cell.collision === Number(solid) &&
      cell.elevation === (solid ? 0 : 3)
    );
  }
  function matches(x, z, code, solid = true) {
    return cellIs(x, z, code, solid) && !reserved.has(x + "," + z);
  }

  // Continuous courses across the room, with staggered joints independent of tile edges.
  const maple = [0xe3b477, 0xe8ba80, 0xe1ae72, 0xe6b77c, 0xdeb077];
  for (let i = 0; i < height * 2; i++) {
    for (let start = -((i * 1.5) % 4), j = 0; start < width; start += 4, j++) {
      const left = Math.max(0, start),
        right = Math.min(width, start + 4);
      surface(
        scene,
        maple[(i * 3 + j) % maple.length],
        (left + right - 1) / 2,
        i / 2 - 0.25,
        right - left,
        0.5,
      );
    }
  }

  function runs(z, accepts, draw) {
    for (let x = 0; x < width;) {
      if (!accepts(x)) {
        x++;
        continue;
      }
      const left = x++;
      while (x < width && accepts(x)) x++;
      draw(scene, (left + x - 1) / 2, z, x - left);
    }
  }

  for (let z = 0; z < height; z++) {
    const backing = (x) => [515, 516, 517, 518, 519].some((k) => matches(x, z - 1, k));
    const panel = (x) =>
      backing(x) && [523, 524, 525, 526, 527, 530, 531, 532, 535].some((k) => matches(x, z, k));
    runs(z, panel, (s, cx, cz, span) => wall(s, cx, cz, span, 2));
    runs(
      z,
      (x) =>
        (matches(x, z, 562) && matches(x, z - 1, 554, false)) ||
        [546, 547, 548, 549, 550, 551].some((k) => matches(x, z, k) && cellIs(x, z - 1, k - 8)),
      counter,
    );

    for (let x = 0; x < width; x++) {
      if (matches(x, z, 4) && at(x, z).behavior === 131 && cellIs(x, z - 1, 552, false)) {
        wall(scene, x, z, 1, 2);
        box(scene, ink, x, 1.29, z + 0.4, 0.8, 0.69, 0.12);
        box(scene, 0x88d8c8, x, 1.32, z + 0.467, 0.62, 0.43, 0.03);
        box(scene, brass, x + 0.22, 1.02, z + 0.47, 0.12, 0.045, 0.035);
      }
      if (
        panel(x) &&
        panel(x + 1) &&
        [524, 526].some(
          (k) =>
            matches(x, z, k) &&
            matches(x + 1, z, k + 1) &&
            matches(x, z - 1, k - 8) &&
            matches(x + 1, z - 1, k - 7),
        )
      )
        sconce(scene, x + 0.5, z);
      // The painted crown is walkable. Only the lower two rows hold the case.
      if (
        [0, 1].every(
          (i) =>
            matches(x + i, z - 1, 528 + i, false) &&
            matches(x + i, z, 536 + i) &&
            matches(x + i, z + 1, 544 + i),
        )
      ) {
        const west = matches(x - 1, z, 534, false) && matches(x - 1, z + 1, 534, false);
        const east = matches(x + 2, z, 533, false) && matches(x + 2, z + 1, 533, false);
        if (west || east) cabinet(scene, x + 0.5, z + 0.5, west ? 1 : -1);
      }
      // Flush woven threshold follows the paired south warps.
      if (
        cellIs(x, z, 557, false) &&
        cellIs(x + 1, z, 558, false) &&
        [0, 1].every((i) => exits.some((e) => e.x === x + i && e.z === z))
      ) {
        surface(scene, jade, x + 0.5, z, 2, 1, 0.007);
        for (const dz of [-0.36, 0.36]) surface(scene, brass, x + 0.5, z + dz, 2, 0.055, 0.013);
      }
    }
  }
}
