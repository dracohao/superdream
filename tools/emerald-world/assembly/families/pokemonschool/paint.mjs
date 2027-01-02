import { BoxGeometry, Group, PlaneGeometry, TorusGeometry } from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { sculpt } from "../../brush/brush.mjs";

const oak = 0xb67445,
  honey = 0xe6ad69,
  walnut = 0x734537,
  enamel = 0x406961;
const paper = 0xffefcd,
  books = [0xb95842, 0xe6b453, 0x427975, 0x596383, 0x91a668];

function part(scene, name, x, z) {
  const group = new Group();
  group.name = name;
  group.position.set(x, 0, z);
  scene.add(group);
  return group;
}

function box(parent, color, x, y, z, w, h, d, radius = 0) {
  const shape = radius ? new RoundedBoxGeometry(w, h, d, 1, radius) : new BoxGeometry(w, h, d);
  return sculpt(parent, shape, color, x, y, z);
}

function desk(scene, x, z, width, variant) {
  const teacher = width > 1;
  const g = part(scene, teacher ? "lectern" : "desk", x, z);
  const top = teacher ? 0.78 : 0.62;
  for (const side of [-1, 1]) {
    const leg = side * (width / 2 - 0.16);
    box(g, enamel, leg, top / 2, 0, 0.075, top, 0.34);
    box(g, walnut, leg, 0.04, 0, 0.11, 0.08, 0.61);
  }
  box(g, walnut, 0, top - 0.16, 0.19, width - 0.24, 0.21, 0.07);
  box(g, oak, 0, top - 0.14, 0, width - 0.25, 0.05, 0.42);
  box(g, honey, 0, top - 0.055, 0, width - 0.08, 0.11, 0.76, 0.032);
  if (teacher || variant === 1) {
    const pad = part(g, "notes", teacher ? -0.29 : -0.05, 0.02);
    pad.rotation.y = teacher ? -0.12 : 0.14;
    box(pad, enamel, 0, top + 0.014, 0, 0.49, 0.028, 0.34);
    for (const side of [-1, 1]) {
      box(pad, paper, side * 0.118, top + 0.04, 0, 0.219, 0.032, 0.31);
      for (let i = 0; i < 3; i++)
        box(pad, 0xa9b5aa, side * 0.118, top + 0.06, i * 0.052 - 0.07, 0.14, 0.008, 0.012);
    }
  }
  if (teacher || variant === 2) {
    const offset = teacher ? 0.55 : 0.09;
    box(g, paper, offset, top + 0.034, 0, 0.26, 0.068, 0.34);
    box(g, 0xb9543e, offset, top + 0.08, 0, 0.29, 0.024, 0.36);
    box(g, paper, offset, top + 0.096, -0.05, 0.14, 0.008, 0.054);
  }
}

function bookcase(scene, x, z, width) {
  const g = part(scene, "bookcase", x, z);
  box(g, walnut, 0, 0.47, -0.29, width - 0.1, 0.93, 0.12);
  for (const end of [-1, 1]) box(g, oak, end * (width / 2 - 0.09), 0.48, 0, 0.09, 0.96, 0.7);
  for (const y of [0.09, 0.52, 0.97]) box(g, y > 0.9 ? honey : oak, 0, y, 0, width - 0.06, 0.09, 0.76);
  for (let row = 0; row < 2; row++) {
    let left = -width / 2 + 0.16;
    for (let i = 0; left < width / 2 - 0.32; i++) {
      const seed = Math.round(x * 2) + row * 7 + i * 3;
      const w = 0.085 + (seed % 4) * 0.02,
        h = 0.23 + (seed % 3) * 0.042;
      box(g, books[seed % books.length], left + w / 2, 0.135 + row * 0.43 + h / 2, 0.08, w, h, 0.43);
      left += w + (i % 4 === 2 ? 0.09 : 0.012);
    }
  }
}

function board(scene, x, z) {
  const g = part(scene, "chalkboard", x, z);
  box(g, oak, 0, 1.29, -0.07, 3.86, 2.58, 0.53);
  box(g, 0x26554b, 0, 1.52, 0.21, 3.63, 1.91, 0.06);
  box(g, honey, 0, 0.54, 0.29, 3.84, 0.085, 0.34);
  box(g, paper, -0.96, 0.61, 0.35, 0.25, 0.055, 0.052);
  box(g, walnut, 1.37, 0.64, 0.31, 0.36, 0.115, 0.19);
  // A seedling study in chalk, with short annotation strokes.
  const stroke = (x, y, length, angle, color = paper) => {
    box(g, color, x, y, 0.25, length, 0.032, 0.016).rotation.z = angle;
  };
  stroke(-0.8, 1.37, 0.76, Math.PI / 2);
  stroke(-0.8, 0.99, 0.77, 0);
  for (const side of [-1, 1]) {
    const leaf = sculpt(
      g,
      new TorusGeometry(0.27, 0.018, 5, 20),
      0xc0dc95,
      -0.8 + side * 0.235,
      1.66 + side * 0.12,
      0.264,
    );
    leaf.scale.y = 0.48;
    leaf.rotation.z = side * 0.56;
  }
  for (const [i, length] of [1.18, 0.83, 1.03].entries()) {
    stroke(0.25, 1.92 - i * 0.35, 0.09, 0, 0xffcf71);
    stroke(0.43 + length / 2, 1.92 - i * 0.35, length, 0);
  }
}

export function paint({ width, height, cells, actors, exits, border }, scene) {
  scene.userData.indoor = true;
  const occupied = new Set([...actors, ...exits].map(({ x, z }) => z * width + x));
  function matches(c, code, solid = false, layer = 0) {
    const entry = code < 512;
    return (
      c?.key === (entry ? "Building/" : "PokemonSchool/") + code &&
      c.behavior === (entry ? 101 : 0) &&
      c.layer === layer &&
      c.collision === Number(solid) &&
      c.elevation === (solid || entry || code === 519 ? 0 : 3)
    );
  }
  function at(x, z, ...args) {
    return (
      x >= 0 &&
      x < width &&
      z >= 0 &&
      z < height &&
      !occupied.has(z * width + x) &&
      matches(cells[z * width + x], ...args)
    );
  }

  // Stagger the floor joints independently of the furniture grid.
  const floor = part(scene, "floor", 0, 0);
  const maple = [0xeac994, 0xe8c38e, 0xe5be87, 0xeac58f];
  for (let row = 0; row < height * 2; row++) {
    for (let left = 0; left < width;) {
      const span = Math.min(width - left, left ? 4 : 1 + ((row * 3) % 4));
      sculpt(
        floor,
        new PlaneGeometry(span, 0.5).rotateX(-Math.PI / 2),
        maple[(row + Math.floor(left / 4) * 3) % 4],
        left + span / 2 - 0.5,
        0,
        row / 2 - 0.25,
        1,
      );
      left += span;
    }
  }
  if (border.every((c) => matches(c, 519)))
    box(floor, walnut, (width - 1) / 2, -0.11, (height - 1) / 2, width, 0.2, height);

  // Flush trim marks the teaching line and the two halves of the exit.
  const trim = (c) => [544, 545, 568, 540, 541, 569].some((code) => matches(c, code));
  for (let z = 0; z < height; z++) {
    const row = cells.slice(z * width, (z + 1) * width);
    for (let x = 0; x < width; x++) {
      if (trim(row[x])) {
        const start = x;
        while (trim(row[x + 1])) x++;
        box(floor, oak, (start + x) / 2, 0.002, z + 0.44, x - start + 1, 0.004, 0.08);
      } else if (matches(row[x], 6) && matches(row[x + 1], 7)) {
        box(floor, enamel, x + 0.5, 0.003, z, 1.96, 0.006, 0.98);
        for (const side of [-1, 1]) box(floor, honey, x + 0.5, 0.008, z + side * 0.38, 1.84, 0.004, 0.045);
      }
    }
  }

  const wall = (x, z) => at(x, z, 520, true) || at(x, z, 521, true);
  const shelf = (x, z) =>
    wall(x, z - 1) && [529, 530].some((code) => at(x, z, code, true, 1) && at(x, z + 1, code + 8, false, 1));
  for (let z = 0; z < height; z++) {
    for (let x = 0; x < width; x++) {
      if (wall(x, z)) {
        const start = x;
        while (wall(x + 1, z)) x++;
        const g = part(scene, "wall", (start + x) / 2, z);
        const span = x - start + 1;
        box(g, 0xffe7bc, 0, 1.43, -0.03, span, 2.86, 0.8);
        box(g, enamel, 0, 0.54, 0.38, span, 1.08, 0.08);
        box(g, oak, 0, 1.1, 0.42, span, 0.085, 0.12);
        box(g, walnut, 0, 2.86, 0.05, span, 0.12, 0.88);
      } else if (shelf(x, z)) {
        const start = x;
        while (shelf(x + 1, z)) x++;
        bookcase(scene, (start + x) / 2, z, x - start + 1);
      } else if (at(x, z, 528, true) || at(x, z, 523, true)) {
        if (wall(x, z - 1) && at(x, z + 1, 536)) box(scene, oak, x, 1.39, z - 0.35, 0.18, 2.78, 0.29);
      } else if (
        [0, 1, 2, 3].every(
          (i) => wall(x + i, z - 1) && at(x + i, z, 552 + i, true) && at(x + i, z + 1, 560 + i, true),
        )
      ) {
        board(scene, x + 1.5, z + 1);
      } else if (
        at(x, z, 548, true, 1) &&
        at(x + 1, z, 549, true, 1) &&
        matches(cells[(z - 1) * width + x], 540) &&
        matches(cells[(z - 1) * width + x + 1], 541)
      ) {
        desk(scene, x + 0.5, z, 2, 0);
      } else {
        for (let i = 0; i < 3; i++)
          if (at(x, z, 524 + i, true, 1) && matches(cells[(z + 1) * width + x], 532 + i, false, 1))
            desk(scene, x, z, 1, i);
      }
    }
  }
}
