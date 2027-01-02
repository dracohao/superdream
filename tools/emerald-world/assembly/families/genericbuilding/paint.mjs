import {
  Color,
  BufferGeometry,
  Float32BufferAttribute,
  BoxGeometry,
  PlaneGeometry,
  CylinderGeometry,
} from "three";
import { sculpt } from "../../brush/brush.mjs";

const oak = 0x995f43,
  edge = 0x623e33,
  honey = 0xd59e66,
  linen = 0xffedc6;
const sage = 0x58847b,
  clay = 0xb86b55,
  ink = 0x324152;
const cube = new BoxGeometry(),
  flat = new PlaneGeometry().rotateX(-Math.PI / 2);

// Strips follow the folds or moulding profile. The last component is
// a wash of the base colour, darkest in the tucked edges.
function surface(rows, closed = false, cap = false) {
  const geometry = new BufferGeometry(),
    points = [],
    colors = [],
    faces = [];
  const n = rows[0].length;
  for (const [j, row] of rows.entries()) {
    for (const [i, [x, y, z, t = 1]] of row.entries()) {
      points.push(x, y, z);
      if (t.isColor) colors.push(t.r, t.g, t.b);
      else colors.push(t, t, t);
      if (j && (closed || i + 1 < n)) {
        const a = (j - 1) * n + i,
          b = (j - 1) * n + ((i + 1) % n);
        faces.push(a, b, b + n, a, b + n, a + n);
      }
    }
  }
  if (cap) {
    const top = (rows.length - 1) * n;
    for (let i = 1; i < n - 1; i++) faces.push(top, top + i, top + i + 1);
  }
  geometry.setAttribute("position", new Float32BufferAttribute(points, 3));
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  return geometry;
}

function outline(a, b, r, t, y = 0) {
  return [
    [-a + r, b],
    [a - r, b],
    [a, b - r],
    [a, -b + r],
    [a - r, -b],
    [-a + r, -b],
    [-a, -b + r],
    [-a, b - r],
  ].map(([x, z]) => [x, y, z, t]);
}

// Clipped corners and a rolled upper edge. The hidden underside rests
// against the carcass, mattress or wall.
function moulding(w, h, d, r, lip) {
  function ring(y, inset, t) {
    const a = w / 2 - inset,
      b = d / 2 - inset,
      c = r - inset * 0.5;
    return outline(a, b, c, t, y);
  }
  const rows = [ring(-h / 2, 0, 0.56)];
  if (lip) rows.push(ring(h / 2 - lip, 0, 0.91));
  const rim = ring(h / 2, lip, 1);
  for (const point of rim) point[3] += (0.085 * point[0]) / w + (0.16 * point[2]) / d;
  rows.push(rim);
  const g = surface(rows, true, true);
  // A triangulated fan should not pull the highlight toward its first corner.
  for (let i = 0; i < 8; i++) g.attributes.normal.setXYZ((rows.length - 1) * 8 + i, 0, 1, 0);
  return g;
}

// The backs sit inside the case and the bottoms rest on the ledge.
const volume = new BoxGeometry();
volume.setIndex(
  cube.groups
    .filter(({ materialIndex }) => ![3, 5].includes(materialIndex))
    .flatMap(({ start, count }) => Array.from(cube.index.array.slice(start, start + count))),
);
volume.clearGroups();

// Keep the seat binding flush even where it is woven into a carpet.
const pad = surface(
  [
    outline(0.347, 0.35, 0.105, 0.43),
    outline(0.324, 0.327, 0.098, 0.78, 0.007),
    outline(0.302, 0.305, 0.09, 1, 0.011),
    outline(0.21, 0.22, 0.07, 0.94, 0.012),
  ],
  true,
  true,
);
const leg = new CylinderGeometry(0.106, 0.071, 0.64, 4, 1, true, Math.PI / 4);
// A single turned profile keeps the wood case and dial watertight.
const dialFace = surface(
  [
    [0.36, -0.145, oak],
    [0.34, 0, oak],
    [0.294, 0.034, honey],
    [0.276, 0.035, linen],
    [0.262, 0.031, linen],
  ].map(([r, y, color]) =>
    Array.from({ length: 20 }, (_, i) => {
      const a = (i * Math.PI) / 10;
      return [r * Math.sin(a), y, r * Math.cos(a), new Color(color)];
    }),
  ),
  true,
  true,
);
const face = new PlaneGeometry();
const vessel = surface(
  [
    [0.18, 0, 0.43],
    [0.229, 0.277, 0.95],
    [0.261, 0.301, 0.78],
    [0.257, 0.37, 1],
    [0.209, 0.37, 0.96],
    [0.19, 0.347, 0.26],
  ].map(([r, y, t]) =>
    Array.from({ length: 10 }, (_, i) => {
      const a = (i * Math.PI) / 5;
      return [r * Math.sin(a), y, r * Math.cos(a), t];
    }),
  ),
  true,
  true,
);
const leaf = surface([
  [
    [-0.026, 0, 0],
    [0, 0, 0.01],
    [0.026, 0, 0],
  ],
  [
    [-0.155, 0.22, 0.045, 0.73],
    [0, 0.24, 0.12],
    [0.155, 0.22, 0.045, 0.8],
  ],
  [
    [-0.144, 0.388, 0.14, 0.94],
    [0, 0.417, 0.205],
    [0.144, 0.388, 0.14, 0.96],
  ],
  [
    [-0.075, 0.438, 0.246, 0.94],
    [0, 0.452, 0.273],
    [0.075, 0.438, 0.246, 0.95],
  ],
  [
    [-0.01, 0.423, 0.303, 0.84],
    [0, 0.425, 0.312],
    [0.01, 0.423, 0.303, 0.88],
  ],
]);
// A shallow glazed bowl with the dark tea surface just inside the rim.
const cup = surface(
  [
    [0.065, -0.079, 0.62],
    [0.106, 0.079, 1],
    [0.074, 0.068, 0.14],
  ].map(([r, y, t]) =>
    Array.from({ length: 8 }, (_, i) => {
      const a = (i * Math.PI) / 4;
      return [r * Math.sin(a), y, r * Math.cos(a), t];
    }),
  ),
  true,
  true,
);
const walls = new Set([
  514, 516, 517, 518, 519, 530, 532, 533, 534, 535, 560, 600, 622, 623, 632, 633, 634, 637, 646, 647, 678,
  679, 688, 689, 690, 702, 703, 712, 713, 727, 739, 740, 749, 751, 760, 808, 810, 817, 824, 825, 826, 870,
  871, 888, 889, 890, 912, 913, 914, 915, 919, 948, 949, 954, 955, 968, 969, 970, 971, 1008, 1009, 1010,
]);
const windows = new Set([518, 519, 535, 825, 826, 1009, 1010]);
const stacks = new Set([641, 642, 697, 698, 878, 879, 956, 957, 1003, 1004]);
const glazed = new Set([654, 710, 952]);
const trees = new Set([660, 554, 664, 665, 846, 847, 951, 972, 973, 998, 999]);
const seating = new Set([555, 556, 564, 572, 580, 733, 734, 737, 738, 836, 837, 942, 943, 987, 988]);
const tableStarts = new Set([584, 586, 588, 590, 602, 872, 874, 938, 1011]);
const pairs = new Map([
  [520, 521],
  [528, 529],
  [844, 845],
  [940, 941],
  [980, 981],
]);
const rug = (k) =>
  [565, 566, 567, 573, 574, 575, 581, 582, 583, 737, 738].includes(k)
    ? clay
    : [891, 892, 893, 899, 900, 901, 907, 908, 909].includes(k)
      ? sage
      : [916, 917, 918, 924, 925, 926, 932, 933, 934, 942, 943].includes(k)
        ? 0x537593
        : 0;

export function paint({ width, height, cells, actors, exits, border, id: mapID }, scene) {
  if (!border.every((c) => c.key.startsWith("Building/") || c.key.startsWith("GenericBuilding/")))
    throw Error("Expected Building primary bank");
  scene.userData.indoor = true;
  const at = (x, z) => z * width + x;
  const keys = cells.map((c) => {
    if (c.key === "Building/1") return 513; // blank margin
    if (c.key === "Building/2") return 542; // wall clock
    if (!c.key.startsWith("GenericBuilding/")) throw Error("Unexpected bank " + c.key);
    return Number(c.key.split("/")[1]);
  });
  const key = (x, z) => (x >= 0 && x < width && z >= 0 && z < height ? keys[at(x, z)] : null);
  const reserved = new Set([...actors, ...exits].map(({ x, z }) => at(x, z)));
  const solid = (x, z) =>
    key(x, z) != null && key(x, z) !== 513 && cells[at(x, z)].collision && !reserved.has(at(x, z));
  // Zero is a wildcard, never a reason to raise the walking plane.
  const level = (x, z, w, d) => {
    let elevation = 0;
    for (let j = z; j < z + d; j++)
      for (let i = x; i < x + w; i++) {
        if (!solid(i, j)) return false;
        const e = cells[at(i, j)].elevation;
        if (e && elevation && e !== elevation) return false;
        elevation ||= e;
      }
    return true;
  };
  function box(name, color, x, y, z, w, h, d) {
    const part = sculpt(scene, cube, color, x, y, z);
    part.name = name;
    part.scale.set(w, h, d);
    return part;
  }
  function cloth(color, x, y, z, w, d) {
    const part = sculpt(scene, flat, color, x, y, z, 1);
    part.scale.set(w, 1, d);
    return part;
  }
  function inlay(color, x, y, z, w, d) {
    const part = sculpt(scene, flat, color, x, y, z);
    part.scale.set(w, 1, d);
    return part;
  }
  function runs(z, kind, draw) {
    for (let x = 0; x < width;) {
      const value = kind(x, z);
      let end = x + 1;
      while (end < width && kind(end, z) === value) end++;
      if (value) draw(x, end - x, value);
      x = end;
    }
  }
  // Use the furnishing bank first. Coastal towns share several floor tiles.
  const town = Number(mapID?.split(".")[0]);
  const canopy = keys.includes(958),
    plaster = keys.includes(1022),
    inn = keys.includes(553);
  const paper = canopy ? 0xe9c595 : plaster ? 0xe3e2cd : keys.includes(931) ? 0xc7d6be : 0xf3deba;
  const fabric = canopy
    ? 0x557e66
    : plaster
      ? 0x507e99
      : inn
        ? 0xaa6050
        : keys.includes(931)
          ? 0x506d89
          : town === 14
            ? 0x497c87
            : 0x52897b;
  const boards = canopy
    ? [0xcf9963, 0xd39f68, 0xd19b64]
    : inn
      ? [0xcb9166, 0xd1986a, 0xce9466]
      : plaster
        ? [0xe2ba8d, 0xe6c093, 0xe4bc90]
        : [0xdca675, 0xe1aa79, 0xdda675];
  const wells = [];
  const wall = (x, z) =>
    walls.has(key(x, z)) &&
    (level(x, z, 1, 2) || (solid(x, z) && key(x, z + 1) === 656 && !reserved.has(at(x, z + 1))));
  const trunk = (x, z) =>
    key(x, z) === 958 &&
    key(x, z + 3) === 966 &&
    key(x + 1, z + 3) === 967 &&
    [0, 1, 2].every((j) => key(x, z + j) === 958 && key(x + 1, z + j) === 959) &&
    level(x, z, 2, 4);
  for (let z = 0; z < height; z++)
    runs(
      z,
      (x) => wall(x, z) && windows.has(key(x, z)),
      (start, w) => wells.push([start + (w - 1) / 2, z, w]),
    );

  // Continuous washes sampled across board ends, rugs and their bindings.
  // Contact shade follows fixed furniture only, never a moving actor.
  const bell = (t) => Math.exp(-t * t);
  function wash(color, x, z) {
    let light = 0,
      contact = 0;
    for (const [u, v, w] of wells)
      light = Math.max(light, bell((x - u + 0.32 * (z - v)) / (1.05 + w * 0.43)) * bell((z - v - 3) / 2.5));
    for (let j = Math.floor(z); j <= Math.ceil(z); j++)
      for (let i = Math.floor(x); i <= Math.ceil(x); i++) {
        if (!solid(i, j)) continue;
        const dx = Math.max(0, Math.abs(x - i) - 0.26),
          dz = Math.max(0, Math.abs(z - j) - 0.26);
        contact = Math.max(contact, bell(dx / 0.45) * bell(dz / 0.43));
      }
    const edge = Math.min(x + 0.5, width - 0.5 - x, z + 0.5, height - 0.5 - z);
    const shade = 0.24 * bell(edge / 0.83) + 0.35 * contact + 0.11 * bell((z - 0.8) / 1.4);
    if (canopy) light = 0.63 * bell((x - width * 0.72) / 2.15) * bell((z - height * 0.61) / 1.8);
    const c = new Color(color);
    c.r *= 1 - shade + 0.26 * light;
    c.g *= 1 - shade * 0.91 + 0.3 * light;
    c.b *= 1 - shade * 0.53 + 0.19 * light;
    return c;
  }
  function weave(color, x, y, z, w, d, step = 0.65) {
    const n = Math.ceil(w / step);
    const rows = [d / 2, -d / 2].map((v) =>
      Array.from({ length: n + 1 }, (_, i) => {
        const u = w * (i / n - 0.5);
        return [u, 0, v, wash(color, x + u, z + v)];
      }),
    );
    sculpt(scene, surface(rows), 0xffffff, x, y, z, 1);
  }
  function soft(name, color, x, y, z, w, h, d, r, lip) {
    const part = sculpt(scene, moulding(w, h, d, r, lip), color, x, y, z);
    part.name = name;
    return part;
  }
  function front(name, color, x, y, z, w, h) {
    const part = sculpt(scene, face, color, x, y, z);
    part.name = name;
    part.scale.set(w, h, 1);
    return part;
  }
  function windowPane(x, z, w, kind) {
    // Spread the reveal sideways over the plaster, leaving the opening on
    // the original centre. The lower panes pick up the garden's green.
    const arched = kind === 1009 || kind === 1010;
    const span = w + (kind === 535 ? 0.15 : 0.34);
    const half = span / 2 - 0.073;
    const sky = [
      [0.82, 0x75a990],
      [1.16, 0xb4d6ab],
      [1.36, 0xe7eed5],
      [1.58, 0xd1eee9],
    ];
    if (arched) {
      // The two narrow windows in the whitewashed houses end in a vault.
      const arc = [0, 1].map((outer) =>
        Array.from({ length: 13 }, (_, i) => {
          const a = (Math.PI * i) / 12;
          return [
            (half + outer * 0.08) * Math.cos(a),
            1.58 + (0.45 + outer * 0.077) * Math.sin(a),
            outer ? 0.041 : 0.074,
            outer ? 0.78 : 1,
          ];
        }),
      );
      sculpt(scene, surface([arc[1], arc[0]]), honey, x, 0, z);
      const fan = arc[0].map(([u, y]) => [
        u,
        y,
        0.056,
        new Color(0xd1eee9).lerp(new Color(0x86bbc9), (y - 1.58) / 0.45),
      ]);
      const dome = surface([fan], false, true);
      sculpt(scene, dome, 0xffffff, x, 0, z);
      for (const sign of [-1, 1]) front("jamb", oak, x + sign * (half + 0.035), 1.2, z + 0.049, 0.075, 0.76);
    } else {
      soft("recess", edge, x, 1.42, z, span, 0.1, 1.39, 0.1, 0.023).rotation.x = Math.PI / 2;
      sky.push([2.03, 0x86bbc9]);
      soft("lintel", honey, x, 2.065, z + 0.04, span + 0.06, 0.105, 0.22, 0.07, 0.025);
    }
    const glass = surface(sky.map(([y, c]) => [-1, 1].map((s) => [s * half, y, 0.056, new Color(c)])));
    sculpt(scene, glass, 0xffffff, x, 0, z).name = "glass";
    // A distant bank and a nearer canopy are part of the view through
    // the well, tucked behind the crossing bars.
    for (const [depth, profile, color] of [
      [0.061, [1.49, 1.55, 1.52, 1.42, 1.44, 1.48, 1.46], 0x90b7af],
      [0.068, [1.11, 1.16, 1.12, 1.15, 1.249, 1.272, 1.21], 0x87b284],
    ]) {
      const bank = [false, true].map((high) =>
        profile.map((h, i) => [(span - 0.15) * (i / 6 - 0.5), high ? h : 0.82, depth, high ? 1.17 : 0.64]),
      );
      sculpt(scene, surface(bank), color, x, 0, z);
    }
    if (arched) soft("sash", honey, x, 1.59, z + 0.119, span + 0.02, 0.064, 0.126, 0.026, 0.012);
    else front("sash", linen, x, 1.39, z + 0.082, span - 0.12, 0.052);
    for (let i = 1; i < 2 * w; i++)
      front("mullion", linen, x + span * (i / (2 * w) - 0.5), 1.42, z + 0.08, 0.044, 1.23);
    soft("sill", honey, x, 0.765, z + 0.092, span + 0.09, 0.11, 0.32, 0.07, 0.025);
    for (const side of [-1, 1]) {
      const folds = [
        [0.819, 0.29, 0.13],
        [1.14, 0.137, 0.095],
        [arched ? 1.41 : 1.54, 0.28, 0.145],
        [arched ? 1.59 : 2.04, arched ? 0.24 : 0.41, 0.096],
      ].map(([y, width, depth], j) =>
        [0.72, 1, 0.74, 0.94, 0.68].map((t, i) => {
          const u = (side === 1 ? 4 - i : i) / 4;
          return [
            side * (span / 2 - 0.013 - u * width),
            y + (j === 0 ? 0.062 * u : 0),
            depth + (i % 2 ? 0.047 : 0),
            t,
          ];
        }),
      );
      sculpt(scene, surface(folds), fabric, x, 0, z);
      soft("tie", linen, x + side * (span / 2 - 0.078), 1.15, z + 0.167, 0.188, 0.062, 0.072, 0.03, 0.013);
    }
  }
  function table(x, z, w, book) {
    for (const side of [-1, 1])
      for (const end of [-1, 1]) sculpt(scene, leg, oak, x + side * (w / 2 - 0.29), 0.32, z + end * 0.7);
    box("apron", edge, x, 0.55, z, w - 0.4, 0.21, 1.55);
    const top = surface(
      [
        [0.641, 0, 0.51],
        [0.733, 0.012, 0.79],
        [0.802, 0.035, 1.05],
        [0.825, 0.086, 1],
        [0.825, 0.42, 0.86],
      ].map(([y, inset, t]) => outline(w / 2 - 0.06 - inset, 0.93 - inset, 0.144 - inset * 0.19, t, y)),
      true,
      true,
    );
    for (let i = 24; i < 40; i++) top.attributes.normal.setXYZ(i, 0, 1, 0);
    sculpt(scene, top, 0xdca56c, x, 0, z).name = "table";
    // The woven strip turns over both bullnoses.
    const runner = [
      [-0.943, 0.676, 0.55],
      [-0.94, 0.78, 0.85],
      [-0.85, 0.835, 1],
      [-0.16, 0.835, 0.72],
      [0.85, 0.835, 1],
      [0.94, 0.78, 0.85],
      [0.943, 0.676, 0.55],
    ];
    sculpt(
      scene,
      surface(
        runner.map(([v, y, t]) => [
          [0.28, y, v, t],
          [-0.28, y, v, t],
        ]),
      ),
      fabric,
      x,
      0,
      z,
    );
    for (const s of [-1, 1]) {
      inlay(linen, x, 0.841, z + s * 0.79, 0.56, 0.045);
      inlay(linen, x, 0.841, z + s * 0.72, 0.56, 0.017);
    }
    if (book) {
      box("binding", edge, x + 0.39, 0.866, z - 0.39, 0.65, 0.08, 0.46);
      for (const side of [-1, 1]) {
        const page = [
          [0, 0.911, 0.67],
          [0.095, 0.96, 1],
          [0.245, 0.95, 1],
          [0.296, 0.922, 0.84],
          [0.296, 0.905, 0.76],
        ];
        sculpt(
          scene,
          surface(
            page.map(([u, y, t]) => [
              [side * u, y, -side * 0.2, t],
              [side * u, y, side * 0.2, t],
            ]),
          ),
          linen,
          x + 0.39,
          0,
          z - 0.39,
        );
      }
    } else {
      soft("tray", oak, x, 0.863, z - 0.16, 0.74, 0.055, 0.46, 0.09, 0);
      for (const side of [-1, 1]) sculpt(scene, cup, linen, x + side * 0.18, 0.969, z - 0.16);
    }
  }
  function bed(x, z) {
    box("frame", oak, x, 0.21, z, 1.85, 0.4, 1.96);
    soft("headboard", oak, x, 0.61, z - 0.89, 1.9, 0.14, 0.86, 0.13, 0.045).rotation.x = Math.PI / 2;
    soft("bed", linen, x, 0.48, z, 1.76, 0.23, 1.78, 0.13, 0.055);
    soft("pillow", 0xfff8dd, x, 0.66, z - 0.57, 1.19, 0.15, 0.4, 0.16, 0.072);
    soft("quilt", clay, x, 0.59, z + 0.32, 1.83, 0.2, 1.22, 0.116, 0.066);
    soft("fold", 0xf0aa79, x, 0.706, z - 0.18, 1.84, 0.053, 0.22, 0.066, 0.03);
    for (const s of [-1, 1]) inlay(linen, x + s * 0.72, 0.695, z + 0.38, 0.035, 0.93);
    for (const [size, color, y] of [
      [0.42, 0xf0aa79, 0.695],
      [0.32, linen, 0.699],
      [0.21, clay, 0.703],
    ])
      inlay(color, x, y, z + 0.36, size, size).rotation.y = Math.PI / 4;
  }
  function planter(x, z) {
    sculpt(scene, vessel, canopy ? clay : 0xb98660, x, 0, z);
    for (let i = 0; i < 7; i++) {
      const blade = sculpt(scene, leaf, [0x679359, 0x99b865, 0x518661, 0x8fa855][i % 4], x, 0.36, z);
      blade.rotation.order = "YXZ";
      blade.rotation.y = x * 0.75 + z + i * 2.4;
      blade.rotation.x = i < 4 ? 0.37 : -0.35;
      blade.scale.y = i < 4 ? 0.93 : 1.28;
    }
  }
  // A living post through the floor of the tree house. Sweep the broad
  // root folds up into a narrower shaft, with a sloping cut at roof level.
  function treeHouse(x, z) {
    const rings = [
      [0, 0.987, 1.48, 0.49],
      [0.15, 0.99, 1.41, 0.77],
      [0.56, 0.85, 1.17, 0.96],
      [1.42, 0.72, 0.97, 0.96],
      [2.44, 0.799, 0.975, 0.89],
      [2.51, 0.749, 0.913, 1.13],
      [2.52, 0.65, 0.79, 1.24],
      [2.52, 0.58, 0.67, 1.09],
      [2.52, 0.541, 0.624, 1.22],
      [2.52, 0.34, 0.417, 1.14],
      [2.52, 0.308, 0.375, 1.04],
      [2.52, 0.25, 0.3, 1.16],
    ];
    const rows = rings.map(([y, w, d, value], j) =>
      Array.from({ length: 24 }, (_, i) => {
        // Twist the flutes with the lean of the trunk. Shift the heartwood
        // off centre and let the rings follow the contour of the cambium.
        const a = (i * Math.PI) / 12,
          turn = a + 0.137 * y;
        const fold = Math.sin(5 * a) + 0.47 * Math.sin(8 * a + 0.4 * y);
        const r = 1 - (1.47 - fold) * (j < 3 ? 0.069 : j < 5 ? 0.049 : 0.021);
        const heart = j > 5 ? (1 - w) * 0.134 : 0;
        const u = Math.sin(turn) * w * r + heart;
        const v = Math.cos(turn) * d * r - 0.22 * Math.min(y, 1);
        const tone = j < 5 ? 0.94 + 0.16 * fold : 1;
        return [u, y + (j >= 4 ? 0.12 * v - 0.075 * u : 0), v, value * tone];
      }),
    );
    sculpt(scene, surface(rows, true, true), 0xb17b4b, x, 0, z);
  }
  function dresser(x, z, w, glass = false) {
    soft("plinth", edge, x, 0.087, z, w - 0.14, 0.15, 0.711, 0.053, 0.018);
    soft("cabinet", oak, x, 0.448, z, w - 0.064, 0.655, 0.739, 0.063, 0.027);
    soft("lip", honey, x, 0.788, z, w - 0.012, 0.117, 0.83, 0.082, 0.027);
    for (let i = 0; i < w; i++) {
      const u = x + i - (w - 1) / 2;
      soft("drawer", fabric, u, 0.445, z + 0.376, 0.867, 0.041, 0.467, 0.035, 0.012).rotation.x = Math.PI / 2;
      soft("pull", 0xe4b075, u, 0.51, z + 0.414, 0.198, 0.051, 0.068, 0.024, 0.013);
    }
    if (glass) {
      soft("hutch", oak, x, 1.228, z - 0.132, w - 0.068, 0.824, 0.525, 0.055, 0.018);
      const reflection = [
        [0.899, 0x507173],
        [1.24, 0x75999b],
        [1.535, 0x9db6af],
      ];
      for (const sign of [-1, 1])
        sculpt(
          scene,
          surface(reflection.map(([y, c]) => [-0.425, 0.425].map((u) => [u, y, 0.142, new Color(c)]))),
          0xffffff,
          x + sign * 0.452,
          0,
          z,
        );
      soft("cornice", honey, x, 1.65, z - 0.124, w - 0.015, 0.104, 0.617, 0.073, 0.022);
    }
  }
  function sink(x, z) {
    dresser(x, z, 2);
    soft("counter", 0xe3d7bb, x, 0.855, z, 1.99, 0.08, 0.86, 0.06, 0.023);
    const basin = [
      outline(0.487, 0.358, 0.105, 0.8, 0.895),
      outline(0.455, 0.33, 0.097, 1, 0.929),
      outline(0.399, 0.275, 0.082, 0.93, 0.929),
      outline(0.33, 0.211, 0.07, 0.43, 0.898),
    ];
    sculpt(scene, surface(basin, true, true), 0xd3e2d7, x - 0.321, 0, z + 0.045);
    box("tap", ink, x - 0.321, 1.046, z - 0.305, 0.069, 0.295, 0.058);
    soft("spout", 0x7f9892, x - 0.321, 1.196, z - 0.203, 0.082, 0.068, 0.261, 0.035, 0.012);
  }
  const taken = new Set();
  // A table replaces the carpet metatiles beneath it. Recover the textile
  // only where the same rug is present on both sides of the footprint.
  const carpet = (x, z) => {
    const isTable = (i) => [584, 585, 606, 592, 593, 938, 939, 946, 947].includes(key(i, z));
    if (!isTable(x)) return rug(key(x, z));
    let left = x - 1,
      right = x + 1;
    while (isTable(left)) left--;
    while (isTable(right)) right++;
    const color = rug(key(left, z));
    return color === rug(key(right, z)) ? color : 0;
  };
  for (let z = 0; z < height; z++) {
    runs(
      z,
      (x) => key(x, z) !== 513,
      (start, w) => {
        // Stagger board ends independently of the metatile grid.
        const cx = start + (w - 1) / 2;
        weave(0xb7835e, cx, 0, z, w, 1, 2);
        for (let j = 0; j < 3; j++) {
          const row = z * 3 + j;
          for (let x = start; x < start + w;) {
            const length = Math.min(start + w - x, x === start ? 1 + ((row * 7) % 11) / 3 : 3.75);
            weave(
              boards[(row * 5 + Math.round(x * 3) + z) % 3],
              x + (length - 1) / 2,
              0.004,
              z + (j - 1) / 3,
              length - 0.009,
              0.325,
              1.09,
            );
            x += length;
          }
        }
        // A shallow cut edge under the boards, including under the exit mat.
        if (z === height - 1) {
          const lip = sculpt(scene, face, oak, cx, -0.085, z + 0.49, 1);
          lip.scale.set(w, 0.17, 1);
        }
      },
    );
    runs(
      z,
      (x) => carpet(x, z),
      (start, w, color) => {
        const x = start + (w - 1) / 2;
        const top = !carpet(start, z - 1),
          bottom = !carpet(start, z + 1);
        for (const s of [-1, 1]) weave(color, x, 0.012, z + s * 0.25, w, 0.5);
        const hem = 0xf1d19f;
        if (top || bottom) weave(hem, x, 0.018, z + (top ? -0.345 : 0.345), w - 0.27, 0.045);
        for (const side of [-1, 1]) {
          const u = x + side * (w / 2 - 0.151);
          weave(hem, u, 0.019, z + (top ? 0.07 : bottom ? -0.07 : 0), 0.045, top || bottom ? 0.86 : 1);
          if (top || bottom) {
            const v = z + (top ? -0.345 : 0.345);
            cloth(wash(hem, u, v), u, 0.021, v, 0.145, 0.145).rotation.y = Math.PI / 4;
          }
        }
      },
    );
    runs(
      z,
      (x) => wall(x, z) || trunk(x, z) || trunk(x - 1, z),
      (start, w) => {
        const x = start + (w - 1) / 2;
        // Stop the exposed end faces inside the last cell's batch.
        const span = w - 0.012;
        const railZ = Array.from({ length: w }, (_, i) => key(start + i, z + 1)).includes(656) ? 0.42 : 0.49;
        box("paper", paper, x, 1.13, z, span, 2.26, 0.88);
        const plasterRows = [
          [0.64, 0.62],
          [1.25, 0.96],
          [1.88, 1],
          [2.18, 0.66],
        ];
        sculpt(
          scene,
          surface(
            plasterRows.map(([y, t]) =>
              Array.from({ length: w + 1 }, (_, i) => [
                span * (i / w - 0.5),
                y,
                0.447,
                t * (i === 0 || i === w ? 0.78 : 1),
              ]),
            ),
          ),
          paper,
          x,
          0,
          z,
        );
        box("crown", oak, x, 2.25, z, span, 0.16, 0.99);
        inlay(0xc07c48, x, 2.334, z + 0.384, span, 0.085);
        box("panel", canopy ? 0x795441 : 0x926c55, x, 0.32, z + railZ - 0.03, span, 0.64, 0.12);
        box("rail", honey, x, 0.66, z + railZ, span, 0.09, 0.15);
        for (let i = 0; i <= w; i += 2)
          box(
            "stile",
            0x805942,
            start - 0.46 + (i * (w - 0.08)) / w,
            0.31,
            z + railZ + 0.05,
            0.065,
            0.6,
            0.04,
          );
        for (let i = start; i < start + w; i++) taken.add(at(i, z));
      },
    );
    runs(
      z,
      (x) => wall(x, z) && windows.has(key(x, z)),
      (start, w) => windowPane(start + (w - 1) / 2, z + 0.46, w, key(start, z)),
    );
    for (let x = 0; x < width; x++) {
      const k = key(x, z),
        id = at(x, z),
        cell = cells[id];
      if (
        pairs.has(k) &&
        key(x + 1, z) === pairs.get(k) &&
        cell.behavior === 101 &&
        cells[id + 1].behavior === 101
      ) {
        const mat = surface(
          [outline(0.98, 0.44, 0.091, 0.68), outline(0.94, 0.402, 0.071, 1, 0.006)],
          true,
          true,
        );
        sculpt(scene, mat, canopy ? fabric : clay, x + 0.5, 0.019, z, 1);
        for (const s of [-1, 1]) cloth(0xf2d2a2, x + 0.5, 0.031, z + s * 0.31, 1.78, 0.039);
      }
      const landing = cell.behavior === 96 && !cell.collision && solid(x, z - 1);
      const recessed =
        k === 539 &&
        key(x, z - 1) === 531 &&
        level(x, z - 1, 1, 2) &&
        exits.some((e) => e.x === x && e.z === z + 1);
      if (
        (landing || recessed) &&
        [515, 531, 609, 750, 809].includes(key(x, z - 1)) &&
        solid(x - 1, z) &&
        solid(x + 1, z)
      ) {
        taken.add(at(x, z - 1));
        if (recessed) taken.add(id);
        for (let i = 0; i < 5; i++) {
          const h = (k === 537 ? 5 - i : i + 1) * 0.2;
          box("step", oak, x, h / 2, z + (recessed ? 0.4 : -0.6) - i * 0.2, 0.98, h, 0.195);
          box("nosing", honey, x, h, z + (recessed ? 0.47 : -0.53) - i * 0.2, 0.98, 0.04, 0.05);
        }
      }
      if (seating.has(k) && !reserved.has(id))
        sculpt(scene, pad, canopy ? 0xa8b788 : 0xe6b588, x, 0.025, z, 1);
      if (trunk(x, z)) {
        treeHouse(x + 0.5, z + 2);
        for (let j = 0; j < 4; j++) for (let i = 0; i < 2; i++) taken.add(at(x + i, z + j));
      }
      if (!solid(x, z) || taken.has(id)) continue;
      if (
        tableStarts.has(k) &&
        [k + 1, ...(k === 584 ? [606] : k === 590 ? [607] : [])].includes(key(x + 1, z)) &&
        key(x, z + 1) === k + 8 &&
        key(x + 1, z + 1) === k + 9 &&
        level(x, z, 2, 2)
      ) {
        if (k === 602) bed(x + 0.5, z + 0.5);
        else table(x + 0.5, z + 0.5, 2, key(x + 1, z) !== k + 1);
        for (const j of [id, id + 1, id + width, id + width + 1]) taken.add(j);
      }
    }
  }
  // Keep the wall's south row open for the shallow fittings. Only freestanding
  // pieces occupy the full depth of their footprint.
  const fallback = new Set();
  for (let z = 0; z < height; z++) {
    for (let x = 0; x < width; x++) {
      const k = key(x, z),
        id = at(x, z);
      if (!solid(x, z) || taken.has(id)) continue;
      if (
        k === 989 &&
        key(x + 1, z) === 990 &&
        key(x, z + 1) === 997 &&
        key(x + 1, z + 1) === 991 &&
        level(x, z, 2, 2)
      ) {
        table(x + 0.5, z + 0.5, 2, false);
        for (const j of [id + 1, id + width, id + width + 1]) taken.add(j);
        continue;
      }
      if (k === 744 || k === 894) {
        let w = 2;
        if (k === 744) while (key(x + w - 1, z) === 745) w++;
        else w = 3;
        const fits =
          k === 744
            ? key(x + w - 1, z) === 746 &&
              key(x + w - 1, z + 1) === 754 &&
              Array.from({ length: w - 1 }, (_, i) => key(x + i, z + 1) === (i ? 753 : 752)).every(Boolean)
            : key(x + 1, z) === 895 &&
              key(x + 2, z) === 910 &&
              key(x, z + 1) === 902 &&
              key(x + 1, z + 1) === 903 &&
              key(x + 2, z + 1) === 911;
        if (fits && level(x, z, w, 2)) {
          table(x + (w - 1) / 2, z + 0.5, w, true);
          for (let i = 0; i < w; i++) for (const j of [id + i, id + i + width]) taken.add(j);
          continue;
        }
      }
      if (glazed.has(k) && key(x + 1, z) === k + 1 && level(x, z, 2, 1)) {
        dresser(x + 0.5, z, 2, true);
        taken.add(id + 1);
        continue;
      }
      if ([620, 686].includes(k) && key(x + 1, z) === k + 1 && level(x, z, 2, 1)) {
        sink(x + 0.5, z);
        taken.add(id + 1);
        continue;
      }
      if ([640, 696, 927].includes(k)) {
        soft("icebox", 0xc4c3a9, x, 0.85, z, 0.949, 1.676, 0.775, 0.093, 0.045);
        for (const [y, h] of [
          [0.59, 1.027],
          [1.41, 0.536],
        ]) {
          soft("door", 0xe3ddc3, x, y, z + 0.39, 0.93, 0.113, h, 0.066, 0.035).rotation.x = Math.PI / 2;
          soft("grip", 0x637b75, x - 0.338, y + 0.044, z + 0.472, 0.054, 0.23, 0.065, 0.021, 0.011);
        }
        continue;
      }
      if (
        k === 995 &&
        key(x + 1, z) === 996 &&
        key(x, z + 1) === 1003 &&
        key(x + 1, z + 1) === 1004 &&
        level(x, z, 2, 2)
      ) {
        dresser(x + 0.5, z + 0.74, 2, true);
        for (const j of [id + 1, id + width, id + width + 1]) taken.add(j);
        continue;
      }
      if (k === 768) {
        let d = 1;
        while (key(x, z + d) === 768 && level(x, z, 1, d + 1)) taken.add(at(x, z + d++));
        box("divider", paper, x, 0.69, z + (d - 1) / 2, 0.38, 1.38, d);
        box("cap", oak, x, 1.41, z + (d - 1) / 2, 0.48, 0.12, d);
        continue;
      }
      if (wall(x, z - 1)) {
        let fitted = true;
        if (cells[id].behavior === 224) {
          box("housing", edge, x, 0.67, z - 0.09, 0.91, 1.32, 0.64);
          box("bezel", ink, x, 1.05, z + 0.24, 0.79, 0.53, 0.09);
          box("display", 0x99cfbb, x, 1.05, z + 0.3, 0.62, 0.36, 0.045);
          box("controls", linen, x, 0.63, z + 0.29, 0.72, 0.055, 0.3);
        } else if (stacks.has(k)) {
          box("shelf", 0x684b40, x, 0.75, z - 0.17, 1, 1.5, 0.56);
          soft("cornice", honey, x, 1.526, z - 0.137, 1, 0.09, 0.626, 0.043, 0.019);
          for (let row = 0; row < 3; row++) {
            const y = 0.18 + row * 0.45;
            box("ledge", honey, x, y, z + 0.13, 1, 0.065, 0.09);
            const bindings = [0x925751, 0xa77a55, 0x708375, 0xc4af86, 0x495e62];
            const stacked = (row + x) % 3 === 0;
            for (let i = 0; i < 5; i++) {
              const pick = (Math.floor(i / 2) + row * 2 + x * 3) % bindings.length;
              const laid = stacked && i > 2;
              const h = laid ? 0.105 : 0.262 + ((i + pick * 3) % 4) * 0.029;
              const u = laid ? 0.257 : (i - 2) * 0.167,
                v = y + 0.0325 + (laid ? (i - 3) * h : 0);
              const spine = sculpt(scene, volume, bindings[pick], x + u, v + h / 2, z + 0.12);
              spine.name = "volume";
              spine.scale.set(laid ? 0.335 : 0.153, h, 0.08);
            }
          }
        } else if (k === 542) {
          sculpt(scene, dialFace, 0xffffff, x, 1.48, z - 0.357).rotation.x = Math.PI / 2;
          for (const side of [-1, 1]) {
            front("hour", oak, x + side * 0.242, 1.48, z - 0.32, 0.047, 0.026);
            front("hour", oak, x, 1.48 + side * 0.242, z - 0.32, 0.026, 0.047);
          }
          front("hand", ink, x - 0.064, 1.522, z - 0.309, 0.164, 0.032).rotation.z = -0.57;
          front("hand", ink, x + 0.083, 1.545, z - 0.307, 0.215, 0.026).rotation.z = 0.67;
        } else if (cells[id].behavior === 225) {
          box("screen", ink, x, 1.28, z - 0.31, 1, 0.9, 0.29);
          box("picture", 0x91b9b7, x, 1.3, z - 0.15, 0.96, 0.71, 0.04);
        } else if ([522, 524, 538, 540, 757, 759, 816, 818].includes(k)) {
          box("newel", oak, x, 1, z - 0.14, 0.34, 2, 0.65);
          box("finial", honey, x, 2, z - 0.14, 0.44, 0.13, 0.75);
        } else if (
          [
            525, 526, 527, 541, 543, 747, 748, 832, 833, 834, 920, 921, 922, 976, 977, 978, 1016, 1017, 1018,
          ].includes(k)
        )
          continue;
        else fitted = false;
        if (fitted) continue;
      }
      if (k === 660 && key(x, z + 1) === 668 && level(x, z, 1, 2)) {
        planter(x, z + 0.69);
        taken.add(id + width);
      } else if (trees.has(k)) planter(x, z);
      else {
        fallback.add(cells[id].key);
        dresser(x, z, 1);
      }
    }
  }
  scene.userData.genericFittings = [...fallback].sort();
}
