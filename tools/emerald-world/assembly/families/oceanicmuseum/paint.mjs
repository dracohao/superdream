import {
  BoxGeometry,
  Color,
  CylinderGeometry,
  Float32BufferAttribute,
  Group,
  PlaneGeometry,
  SphereGeometry,
} from "three";
import { sculpt } from "../../brush/brush.mjs";

const ink = 0x254659,
  oak = 0xa05f46,
  brass = 0xe7b665,
  ivory = 0xffedc3;
const sea = 0x398c96,
  glass = 0x95deda,
  gleam = 0xe4ffef;

function part(parent, name, x, z) {
  const g = new Group();
  g.name = name;
  g.position.set(x, 0, z);
  parent.add(g);
  return g;
}

function box(g, color, x, y, z, w, h, d) {
  return sculpt(g, new BoxGeometry(w, h, d, Math.ceil(w / 3), 1, Math.ceil(d / 3)), color, x, y, z);
}

function oval(g, color, x, y, z, a, b, c) {
  const m = sculpt(g, new SphereGeometry(1, 10, 6), color, x, y, z);
  m.scale.set(a, b, c);
  return m;
}

// The brush is opaque. Leave the viewing face open and catch light on
// the two bevels, the corner seams and a pair of narrow diagonal glints.
function vitrine(g, w, d, h) {
  box(g, ink, 0, 0.18, 0, w, 0.36, d);
  box(g, oak, 0, 0.31, 0, w + 0.05, 0.13, d + 0.05);
  box(g, brass, 0, 0.39, 0, w, 0.04, d);
  box(g, glass, 0, 0.43, 0, w - 0.04, 0.04, d - 0.04);
  box(g, sea, 0, (h + 0.44) / 2, 0.03 - d / 2, w, h - 0.44, 0.05);
  for (const side of [-1, 1]) {
    box(g, glass, 0, h, side * (d / 2 - 0.02), w, 0.045, 0.04);
    box(g, gleam, side * (w / 2 - 0.02), h, 0, 0.04, 0.04, d);
    box(g, glass, side * (w / 2 - 0.02), (h + 0.44) / 2, d / 2 - 0.02, 0.035, h - 0.44, 0.035);
  }
  for (const i of [0, 1])
    box(g, gleam, w / 2 - 0.15 - i * 0.08, h - 0.15, d / 2, 0.023, 0.23 - i * 0.1, 0.018).rotation.z = -0.45;
  box(g, ivory, 0, 0.23, d / 2 + 0.02, Math.min(0.38, w * 0.44), 0.13, 0.04);
  box(g, ink, 0, 0.24, d / 2 + 0.045, 0.19, 0.021, 0.012);
}

function kelp(g, height, spread) {
  for (let i = -1; i <= 1; i++) {
    const x = i * spread,
      length = height * (1 - 0.24 * Math.abs(i));
    for (let j = 0; j < 4; j++) {
      const side = (j + i) % 2 ? 1 : -1;
      oval(
        g,
        [0x17665e, 0x319561, 0x87bf66, 0xbdd86b][j],
        x + 0.04 * side,
        0.46 + (length * (j + 0.5)) / 4,
        i * 0.06,
        0.055,
        length * 0.21,
        0.033,
      ).rotation.z = -0.43 * side;
    }
    oval(g, i ? 0xd5c592 : 0xe58760, x, 0.49, 0.13, 0.11, 0.07, 0.08);
  }
}

function model(g, ship) {
  vitrine(g, 3.72, 1.7, 1.68);
  for (const x of [-0.8, 0.8]) box(g, brass, x, 0.56, 0, 0.09, 0.23, 0.33);
  oval(g, ship ? oak : brass, 0, 0.82, 0, 1.49, 0.24, 0.37);
  if (ship) {
    box(g, ivory, 0, 0.95, 0, 2.67, 0.08, 0.53);
    box(g, ink, -0.24, 1.1, 0, 1.21, 0.24, 0.47);
    for (const x of [-0.59, 0.09]) {
      box(g, ivory, x, 1.35, 0, 0.21, 0.3, 0.23);
      box(g, oak, x, 1.49, 0, 0.23, 0.1, 0.25);
    }
  } else {
    oval(g, oak, -1.34, 0.89, 0, 0.19, 0.39, 0.08);
    box(g, brass, 0.16, 1.11, 0, 0.52, 0.23, 0.34);
    box(g, ink, 0.28, 1.34, 0, 0.07, 0.29, 0.07);
    box(g, ink, 0.37, 1.47, 0, 0.23, 0.075, 0.08);
  }
  for (let i = -2; i <= 2; i++) oval(g, ink, i * 0.4, 0.83, 0.36 - 0.027 * i * i, 0.08, 0.08, 0.05);
}

function rail(g, x, z, length, solid) {
  const mid = z + (length - 1) / 2;
  if (solid) box(g, sea, x, 0.31, mid, 0.29, 0.62, length - 0.14);
  for (let i = 0; i <= length * 2; i++) {
    const end = !i || i === length * 2;
    const at = z - 0.38 + (i * (length - 0.24)) / (length * 2);
    box(g, ink, x, 0.36, at, 0.14, 0.72, end ? 0.14 : 0.07);
    if (end) oval(g, brass, x, 0.81, at, 0.1, 0.1, 0.1);
  }
  box(g, brass, x, 0.61, mid, 0.21, 0.048, length - 0.12);
  box(g, oak, x, 0.71, mid, 0.24, 0.14, length - 0.08);
}

function stairs(g, up) {
  box(g, ink, 0, 0.83, -0.39, 1.36, 1.66, 0.2);
  for (let i = 0; i < 6; i++) {
    const y = 0.06 + 0.125 * (up ? i : 5 - i),
      z = 0.41 - i * 0.14;
    box(g, up ? 0x759fa7 : 0x527584, 0, y / 2, z, 1.08, y, 0.14);
    box(g, ivory, 0, y, z + 0.05, 1.08, 0.024, 0.04);
  }
  for (const s of [-1, 1]) {
    box(g, ink, s * 0.74, 0.66, 0, 0.39, 1.32, 1);
    box(g, brass, s * 0.74, 1.34, 0, 0.43, 0.05, 1);
    box(g, oak, s * 0.74, 0.71, 0.96, 0.38, 1.42, 0.92);
    box(g, brass, s * 0.74, 1.45, 0.96, 0.42, 0.08, 0.94);
  }
}

function recess(g, kind) {
  vitrine(g, 1.81, 0.86, 1.82);
  if (kind === 520 || kind === 550) {
    kelp(g, 1.16, 0.41);
    for (const s of [-1, 1])
      oval(g, s > 0 ? brass : ivory, 0.38 * s, 1.23 + 0.21 * s, 0.23, 0.18, 0.087, 0.05);
  } else {
    // Three different specimens in brass-rimmed roundels.
    for (const [r, z, color] of [
      [0.6, -0.19, brass],
      [0.54, -0.13, ink],
    ])
      sculpt(g, new CylinderGeometry(r, r, 0.08, 24), color, 0, 1.11, z).rotation.x = Math.PI / 2;
    const arms = kind === 530 ? 5 : kind === 532 ? 8 : 3;
    for (let i = 0; i < arms; i++) {
      const a = (i * 2 * Math.PI) / arms;
      oval(
        g,
        arms === 5 ? 0xf78a62 : ivory,
        0.21 * Math.sin(a),
        1.11 + 0.21 * Math.cos(a),
        0,
        0.088,
        0.24,
        0.06,
      ).rotation.z = -a;
    }
    oval(g, brass, 0, 1.11, 0.06, 0.13, 0.13, 0.08);
  }
}

export function paint(reading, scene) {
  const { width, height, cells, actors, exits } = reading;
  scene.userData.indoor = true;
  const open = new Set([...actors, ...exits].map((p) => p.z * width + p.x));
  const cell = (x, z) => x >= 0 && x < width && z >= 0 && z < height && cells[z * width + x];
  const match = (x, z, id, elevation = 0, layer = 0, behavior = 0, collision = 1) => {
    const c = cell(x, z);
    return (
      c &&
      c.key === "OceanicMuseum/" + id &&
      c.elevation === elevation &&
      c.layer === layer &&
      c.behavior === behavior &&
      c.collision === collision &&
      (!collision || !open.has(z * width + x))
    );
  };
  const ground = (x, z, id) => match(x, z, id, 3, 0, 0, 0);
  const panel = (x, z, id) => match(x, z, id, 0, 1, id === 563 ? 128 : 0);
  if (!cells.some((c) => c.key.startsWith("OceanicMuseum/"))) throw Error("Expected OceanicMuseum terrain");

  const wall = (x, z) =>
    (match(x, z, 516) && match(x, z + 1, 524)) || (match(x, z, 517) && match(x, z + 1, 525));

  // Blend contact shade across shared floor vertices. Overhang and shadow
  // codes remain walkable, including the strips in front of the cases.
  const floor = new PlaneGeometry(width, height, width, height).rotateX(-Math.PI / 2);
  const colors = [];
  for (let z = 0; z <= height; z++)
    for (let x = 0; x <= width; x++) {
      let shade = 0;
      for (const i of [x - 1, x])
        for (const j of [z - 1, z]) {
          if (cell(i, j)?.collision) shade += 0.15;
          else if ([515, 579, 580, 587].some((k) => ground(i, j, k))) shade += 0.065;
          else if (ground(i, j, 514)) shade += 0.034;
        }
      colors.push(...new Color(0xc6dfd9).multiplyScalar(1 - shade).toArray());
    }
  floor.setAttribute("color", new Float32BufferAttribute(colors, 3));
  sculpt(scene, floor, 0xffffff, (width - 1) / 2, 0, (height - 1) / 2, 1);

  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      const feature = (name, dx = 0, dz = 0) => part(scene, name, x + dx, z + dz);
      if (wall(x, z)) {
        let n = 1;
        while (wall(x + n, z)) n++;
        const g = feature("wainscot", (n - 1) / 2, 0.5);
        box(g, 0x80b4bd, 0, 0.91, 0, n, 1.82, 1.94);
        box(g, ink, 0, 0.32, 0.97, n, 0.64, 0.06);
        box(g, brass, 0, 0.66, 0.97, n, 0.055, 0.06);
        box(g, ivory, 0, 1.82, 0, n, 0.09, 2);
        x += n - 1;
        continue;
      }
      for (const id of [520, 530, 532, 534, 550]) {
        const layer = Number(id === 520);
        if (
          [0, 1].every((i) => match(x + i, z, id + i, 0, layer) && match(x + i, z + 1, id + 8 + i, 0, layer))
        ) {
          const g = feature("wall exhibit", 0.5, 0.99);
          box(g, ink, 0, 0.91, -0.98, 2, 1.82, 1);
          recess(g, id);
        }
      }
      for (const up of [true, false]) {
        if (
          match(x, z, up ? 518 : 519) &&
          match(x, z + 1, up ? 526 : 527, 0, 0, 96, 0) &&
          match(x - 1, z, up ? 605 : 609) &&
          match(x + 1, z, up ? 599 : 611) &&
          match(x - 1, z + 1, up ? 606 : 610) &&
          match(x + 1, z + 1, up ? 607 : 612)
        )
          stairs(feature(up ? "ascending" : "descending"), up);
      }
      if (match(x, z, 522, 0, 0, 101, 0) && match(x + 1, z, 523, 0, 0, 101, 0)) {
        const g = feature("threshold", 0.5);
        box(g, sea, 0, 0.008, 0, 1.94, 0.016, 0.94);
        for (const s of [-1, 1]) box(g, brass, 0, 0.021, s * 0.37, 1.94, 0.009, 0.035);
      }
      if (
        (match(x, z, 552, 0, 1) && ground(x, z - 1, 544)) ||
        (match(x, z, 553, 3, 1) && ground(x, z - 1, 545))
      ) {
        const g = feature("sample");
        vitrine(g, 0.81, 0.77, 1.12);
        if (ground(x, z - 1, 545)) kelp(g, 0.53, 0.19);
        else
          for (let i = 0; i < 9; i++) {
            const r = 0.24 - 0.021 * i;
            oval(
              g,
              i % 2 ? ivory : 0xf69b70,
              r * Math.cos(i),
              0.74 + r * Math.sin(i),
              0.018 * i,
              0.107,
              0.104,
              0.104,
            );
          }
      }
      if (panel(x, z, 549) && !panel(x, z - 1, 549)) {
        let n = 1;
        while (panel(x, z + n, 549)) n++;
        if (panel(x, z + n, 557) && panel(x, z + n + 1, 565)) rail(feature("balustrade"), 0, 0, n + 2, false);
      }
      if (
        match(x, z, 597, 3, 1) &&
        match(x + 3, z, 598, 3, 1) &&
        [0, 3].every((i) => match(x + i, z + 1, 574, 3, 1, 128) && match(x + i, z + 2, 608, 3, 1)) &&
        [1, 2].every((i) => [584, 585, 563].some((k) => match(x + i, z, k, 3, 1, 128)))
      ) {
        const g = feature("reception", 1.5);
        box(g, ink, 0, 0.32, 0, 3.91, 0.64, 0.76);
        box(g, oak, 0, 0.69, 0, 3.96, 0.12, 0.84);
        box(g, brass, 0, 0.57, -0.39, 3.91, 0.05, 0.04);
        for (const s of [-1, 1]) rail(g, 1.5 * s, 1, 2, true);
        const side = match(x + 1, z, 584, 3, 1, 128) ? -1 : 1;
        box(g, ivory, side * 0.73, 0.78, 0, 0.47, 0.06, 0.31);
        oval(g, brass, side * 0.24, 0.81, 0, 0.11, 0.12, 0.11);
      }
      for (const ship of [true, false]) {
        const row = ship ? [568, 569, 576, 556] : [554, 560, 561, 556];
        if (row.every((k, i) => panel(x + i, z, k) && panel(x + i, z + 1, [562, 563, 563, 564][i])))
          model(feature(ship ? "liner" : "submersible", 1.5, 0.5), ship);
      }
      for (const id of [601, 603]) {
        if ([0, 1].every((i) => panel(x + i, z, id + i) && ground(x + i, z - 1, id + i - 8))) {
          const g = feature("reef", 0.5);
          vitrine(g, 1.8, 0.8, 1.38);
          kelp(g, 0.81, id === 601 ? 0.49 : 0.34);
        }
      }
    }
}
