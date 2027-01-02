import { BoxGeometry, BufferGeometry, CircleGeometry, Color, Float32BufferAttribute, Group } from "three";
import { sculpt } from "../../brush/brush.mjs";
import { bay, oak, strip } from "./daylight.mjs";

const ink = 0x416864,
  cedar = 0xb77c50,
  brass = 0xd6a871,
  plaster = 0xf0ddbb;
function box(parent, color, x, y, z, w, h, d) {
  return sculpt(parent, new BoxGeometry(w, h, d, Math.ceil(w / 3), 1, Math.ceil(d / 3)), color, x, y, z);
}

const walnut = 0x674437,
  honey = 0xffda89,
  shadow = 0x344744;

// Sweep a mitred section from the back to the sight edge. Separate faces keep
// the bevel normals crisp. Each stop gives inset, projection and incoming finish.
function moulding(parent, x, y, z, w, h, section, cap, far = cap) {
  const points = [],
    colors = [],
    indices = [];
  function quad(a, b, c, d, color, end = color) {
    // Keep long rails local to the same field batches as the wall segments.
    if (Math.abs(a[0] - b[0]) > 4) {
      const ab = a.map((v, i) => (v + b[i]) / 2),
        dc = d.map((v, i) => (v + c[i]) / 2);
      quad(a, ab, dc, d, color, end);
      quad(ab, b, c, dc, color, end);
      return;
    }
    const i = points.length / 3;
    points.push(...a, ...b, ...c, ...d);
    const lo = new Color(color).toArray(),
      hi = new Color(end).toArray();
    colors.push(...lo, ...lo, ...hi, ...hi);
    indices.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  let prev;
  for (const [inset, depth, color, end] of section) {
    const u = w / 2 - inset,
      v = h / 2 - inset;
    const rim = [
      [-u, -v, depth],
      [u, -v, depth],
      [u, v, depth],
      [-u, v, depth],
    ];
    if (!prev && depth < 0) quad(rim[3], rim[2], rim[1], rim[0], walnut);
    if (prev)
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4;
        quad(prev[i], prev[j], rim[j], rim[i], color, end);
      }
    prev = rim;
  }
  quad(...prev, cap, far);
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(points, 3));
  g.setAttribute("color", new Float32BufferAttribute(colors, 3));
  g.setIndex(indices);
  return sculpt(parent, g, 0xffffff, x, y, z);
}

function wash(segments, edge, center) {
  const g = new CircleGeometry(1, segments);
  const colors = new Color(center).toArray();
  for (let i = 1; i < g.attributes.position.count; i++) colors.push(...new Color(edge).toArray());
  g.setAttribute("color", new Float32BufferAttribute(colors, 3));
  return g;
}

// Local XY is the paper. Mount the same joinery upright or on a sloped reading desk.
function study(scene, x, y, z, width, seed, tilt = 0, table = 0) {
  const frame = new Group();
  frame.name = "Botanical study";
  frame.position.set(x, y, z);
  frame.rotation.x = tilt;
  frame.scale.setScalar(width);
  scene.add(frame);
  if (tilt) {
    // Cut the lectern wedge to the actual back plane of the tilted frame.
    const support = box(scene, walnut, x, table, z, width * 0.94, 1, width * 0.61 * -Math.sin(tilt));
    const p = support.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const rise = y - table - (0.032 * width + p.getZ(i) * Math.cos(tilt)) / -Math.sin(tilt);
      p.setY(i, p.getY(i) > 0 ? rise : 0);
    }
    support.geometry.computeVertexNormals();
  }
  moulding(
    frame,
    0,
    0,
    0,
    1,
    0.78,
    [
      [0, -0.033],
      [0, 0.018, walnut, cedar],
      [0.024, 0.032, brass],
      [0.043, 0.032, 0xe6be84],
      [0.058, 0.012, cedar, walnut],
      [0.072, 0.012, ink],
    ],
    0xe2ccab,
    0xfff6df,
  );

  // Pressed coastal flowers. Bow the stems out from a common base and
  // alternate the broad and edge-on leaves along each curve.
  const bloom = [0xc26b50, 0xd39948, 0x887495, 0xc77460, 0x7094ae][seed % 5];
  const lean = seed % 2 ? -0.065 : 0.065;
  const stems = 1 + (seed % 3);
  for (let i = 0; i < stems; i++) {
    const u = (i - (stems - 1) / 2) * 0.21;
    const height = 0.38 - Math.abs(u) * 0.42 + u * lean * 2;
    const at = (t) => [u * (0.24 + 0.76 * t * t) + lean * Math.sin(t * 4), -0.21 + height * t];
    const depth = 0.016 + i * 0.005;
    strip(
      frame,
      Array.from({ length: 9 }, (_, j) => {
        const [a, b] = at(j / 8);
        return [
          [a + 0.005, b, depth, ink],
          [a - 0.005, b, depth, ink],
        ];
      }),
    );
    for (let j = 0; j < 3; j++) {
      const sign = (j + seed) % 2 ? 1 : -1;
      const [a, b] = at(0.1 + j * 0.19);
      const length = (0.17 - 0.019 * j) * (sign * u < 0 ? 0.63 : 1);
      const leaf = Array.from({ length: 7 }, (_, k) => {
        const t = k / 6,
          arc = 0.065 + 0.935 * Math.sin(t * Math.PI);
        const x = a + sign * t * length,
          y = b + length * (0.48 * t + 0.25 * arc);
        const d = depth + 0.001 + j * 0.001;
        return [
          [x, y - 0.034 * arc, d, 0x416762],
          [x, y + 0.039 * arc, d, sign > 0 ? 0x91ae87 : 0x72a799],
        ];
      });
      strip(frame, sign > 0 ? leaf : leaf.reverse());
    }
    const [a, b] = at(1);
    const size = (1 - Math.abs(u)) * (stems === 1 ? 1.24 : 1);
    const petals = 5 + (seed % 3);
    for (let j = 0; j < petals; j++) {
      const t = (j * Math.PI * 2) / petals + u;
      const petal = sculpt(
        frame,
        wash(9, bloom, new Color(bloom).lerp(new Color(0xffeed2), 0.48)),
        0xffffff,
        a + 0.047 * size * Math.cos(t),
        b + 0.04 * size * Math.sin(t),
        0.032 + j * 0.0017,
      );
      petal.scale.set(0.053 * size, 0.039 * size, 1);
      petal.rotation.z = t;
    }
    sculpt(frame, wash(12, 0x985f40, honey), 0xffffff, a, b, 0.046).scale.setScalar(0.028 * size);
  }
}

// A recessed foot, painted shaft and projecting lip, all inside the old footprint.
function casework(scene, x, z, w, d, h) {
  // Sweep the foot, painted apron and bullnose around one rounded outline.
  const radius = Math.min(0.19, w * 0.24, d * 0.24),
    outline = [];
  for (let k = 0; k < 4; k++) {
    const u = Math.sign(Math.cos(((k + 0.5) * Math.PI) / 2)) * (w / 2 - radius);
    const v = Math.sign(Math.sin(((k + 0.5) * Math.PI) / 2)) * (d / 2 - radius);
    for (let j = 0; j <= 3; j++) {
      const t = ((k + j / 3) * Math.PI) / 2;
      outline.push([u, v, Math.cos(t), Math.sin(t)]);
    }
  }
  outline.push(outline[0]);
  const profile = [
    [0, 0.135, shadow],
    [0.1, 0.135, 0x384d48],
    [0.14, 0.086, 0x80a092],
    [h - 0.21, 0.086, 0x496c66],
    [h - 0.155, 0.086, 0x3c524c],
    [h - 0.12, 0.025, 0x9e6946],
    [h - 0.07, 0, 0xc78a55],
    [h - 0.022, 0.012, 0xebb478],
    [h, 0.052, 0xdda467],
  ];
  function ring([y, inset, c]) {
    return outline.map(([u, v, a, b]) => [x + u + a * (radius - inset), y, z - v - b * (radius - inset), c]);
  }
  const rings = profile.map(ring);
  strip(
    scene,
    outline.map((_, i) => rings.map((row) => row[i])),
  );
  const last = rings.at(-1);
  // Close the top between opposite halves of the outline.
  const top = last.slice(0, -1);
  const run = top.slice(4, 12).reverse();
  for (const p of top) p[3] = new Color(0xe2ae73).lerp(new Color(0xba8053), 0.5 + (p[2] - z) / d);
  strip(scene, run.map((point, i) => [point, top[(12 + i) % 16]]).reverse());
}

function partition(scene, x, z, width, depth) {
  const rear = z + 0.5 - depth,
    bottom = 0xbaa186;
  // The fixed camera never sees the back of a partition. Omit it so
  // the wall doesn't open a separate strip of cells behind the gallery.
  function shell(c, y, h, front) {
    const mesh = box(scene, c, x, y, (rear + front) / 2, width, h, front - rear);
    const g = mesh.geometry;
    const back = g.groups[5]; // BoxGeometry -Z
    g.setIndex(Array.from(g.index.array.slice(0, back.start)));
    g.clearGroups();
    return mesh;
  }
  const body = shell(0xffffff, 1.2, 2.4, z + 0.3);
  const pos = body.geometry.attributes.position,
    tint = [];
  for (let i = 0; i < pos.count; i++) tint.push(...new Color(pos.getY(i) > 0 ? plaster : bottom).toArray());
  body.geometry.setAttribute("color", new Float32BufferAttribute(tint, 3));
  body.material.vertexColors = true;
  const across = [];
  for (let i = 0; i <= Math.ceil(width / 2); i++)
    across.push(x - width / 2 + (width * i) / Math.ceil(width / 2));
  function sweep(y, z0, c, y1, z1, end) {
    strip(
      scene,
      across.map((u) => [
        [u, y, z0, c],
        [u, y1, z1, end],
      ]),
    );
  }
  sweep(0, z + 0.325, 0x365856, 0.48, z + 0.325, 0x6d9083);
  box(scene, cedar, x, 0.5, z + 0.335, width, 0.06, 0.09);
  sweep(0.54, z + 0.304, 0xc6a67e, 1.8, z + 0.304, 0xffebcb);
  sweep(1.8, z + 0.304, 0xffebcb, 2.4, z + 0.304, 0xb5a28c);
  shell(walnut, 2.41, 0.09, z + 0.4);
  sweep(2.455, z + 0.4, cedar, 2.51, z + 0.34, 0xebb573);
  sweep(2.51, z + 0.34, 0xd09a64, 2.51, rear, 0x976849);
  for (const side of [-1, 1]) {
    const u = x + (side * width) / 2;
    const ends = [rear, z + 0.34].map((v) => [
      [u, 2.455, v, cedar],
      [u, 2.51, v, 0xcb905a],
    ]);
    strip(scene, side < 0 ? ends : ends.reverse());
  }
}

export function paint({ id, cells, width, height, actors, exits }, scene) {
  scene.name = id === "13.2" ? "Lilycove City Lilycove Museum 1F" : "Lilycove City Lilycove Museum 2F";
  scene.userData.indoor = true;
  const reserved = new Set([...actors, ...exits].map(({ x, z }) => z * width + x));
  function at(x, z) {
    if (x < 0 || x >= width || z < 0 || z >= height) return;
    return cells[z * width + x];
  }
  function solid(x, z, code, layer = 0, behavior = 0) {
    const c = at(x, z);
    return (
      c?.key === "LilycoveMuseum/" + code &&
      c.collision === 1 &&
      c.elevation === 0 &&
      c.layer === layer &&
      c.behavior === behavior &&
      !reserved.has(z * width + x)
    );
  }
  function open(x, z) {
    const c = at(x, z);
    return c?.collision === 0 && c.elevation === 3 && !c.layer && !c.behavior;
  }

  const lights = [];
  function wall(x, z) {
    return (
      [523, 531, 529, 651, 633, 634, 632, 640, 641, 642, 648, 649, 650].some((k) => solid(x, z, k)) ||
      [
        536, 537, 538, 539, 540, 541, 542, 543, 544, 545, 546, 547, 548, 549, 550, 551, 557, 558, 559, 565,
        566, 567, 644, 645, 652, 653,
      ].some((k) => solid(x, z, k, 1))
    );
  }
  function windowBay(x, z, width) {
    lights.push({ x, z, width });
    bay(scene, x, z, width);
    box(scene, brass, x, 0.57, z + 0.39, width + 0.13, 0.085, 0.21);
  }
  function depth(x, z) {
    if (!wall(x, z) || wall(x, z + 1)) return 0;
    let d = 1;
    while (wall(x, z - d)) d++;
    return d;
  }
  for (let z = 0; z < height; z++) {
    for (let x = 0; x < width;) {
      const d = depth(x, z);
      if (!d) {
        x++;
        continue;
      }
      const start = x;
      while (x < width && depth(x, z) === d) x++;
      const w = x - start,
        mid = (start + x - 1) / 2;
      partition(scene, mid, z, w, d);
      // Span uninterrupted plaster between hung studies.
      const spans = [];
      for (let i = start; i < x;) {
        const blank = (u) => (solid(u, z, 531) || solid(u, z, 649)) && open(u, z + 1);
        if (!blank(i)) {
          i++;
          continue;
        }
        const first = i;
        while (i < x && blank(i)) i++;
        const span = i - first;
        if (span >= 2) spans.push({ center: (first + i - 1) / 2, span });
      }
      const primary = spans.sort(
        (a, b) => b.span - a.span || Math.abs(a.center - mid) - Math.abs(b.center - mid),
      )[0];
      if (primary && z - d < 0) {
        const span = Math.min(4.65, primary.span - 0.36);
        windowBay(primary.center, z, span);
      }
    }
  }

  // A full stair surround is required. Treads recede behind the live arrival cell.
  for (const { x, z } of exits) {
    const c = at(x, z);
    if (c?.collision || c?.layer || c?.elevation) continue;
    if (c.behavior === 101 && [534, 535].some((k) => c.key === "LilycoveMuseum/" + k)) {
      if (at(x + 1, z)?.behavior === 101) {
        lights.push({ x: x + 0.5, z, width: 2, entry: true });
        moulding(
          scene,
          x + 0.5,
          0.003,
          z - 1.14,
          2.65,
          3.18,
          [
            [0, 0],
            [0.047, 0.004, 0x426863],
            [0.09, 0.005, 0x79a399],
            [0.12, 0.006, 0x507e78],
            [0.14, 0.007, 0xc9b288],
          ],
          0x659389,
          0x497671,
        ).rotation.x = -Math.PI / 2;
      }
    }
    for (const key of [526, 627]) {
      if (
        c.behavior !== 96 ||
        c.key !== "LilycoveMuseum/" + key ||
        ![-1, 0, 1].every((i) => solid(x + i, z - 1, key - 8 + i)) ||
        ![-1, 1].every((i) => solid(x + i, z, key + i)) ||
        !open(x, z + 1)
      )
        continue;
      for (const side of [-1, 1]) {
        partition(scene, x + side, z, 1, 2);
        box(scene, ink, x + side, 1.42, z + 0.34, 0.81, 1.51, 0.06);
        box(scene, brass, x + side, 2.18, z + 0.35, 0.86, 0.075, 0.1);
      }
      box(scene, shadow, x, 1.16, z - 1.445, 1, 2.32, 0.11);
      box(scene, walnut, x, 2.36, z - 1.445, 1, 0.08, 0.11);
      for (let i = 0; i < 5; i++) {
        const h = key === 526 ? 0.143 * (i + 1) : 0.026 * (5 - i);
        const wood = new Color(cedar).lerp(new Color(shadow), i * 0.2);
        box(scene, wood, x, h / 2, z - 0.59 - i * 0.175, 1, h, 0.175);
        box(
          scene,
          wood.clone().lerp(new Color(honey), 0.3),
          x,
          h + 0.01,
          z - 0.521 - i * 0.175,
          1,
          0.02,
          0.04,
        );
        box(
          scene,
          new Color(ink).lerp(new Color(0x223734), i * 0.23),
          x,
          h + 0.014,
          z - 0.59 - i * 0.175,
          0.59,
          0.02,
          0.17,
        );
      }
    }
  }

  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      const panel = (k) => solid(x, z, k, 1) && solid(x, z - 1, k - 8, 1) && open(x, z + 1);
      const pair = [544, 546, 550, 565].find(panel);
      if (pair && solid(x + 1, z, pair + 1, 1) && solid(x + 1, z - 1, pair - 7, 1) && open(x + 1, z + 1))
        study(scene, x + 0.5, 1.45, z + 0.369, 1.68, pair + z);
      if ([548, 549, 567].some(panel)) study(scene, x, 1.45, z + 0.355, 0.96, x + z);
      if ([652, 653].some(panel)) windowBay(x, z, 0.81);

      // Recessed alcove with a broad triptych over a continuous credenza.
      if (
        solid(x, z, 560, 1) &&
        [0, 1, 2].every(
          (i) =>
            solid(x + i, z, 560 + i, 1) &&
            solid(x + i, z - 1, 552 + i, 1) &&
            solid(x + i, z + 1, 595, 1, 128),
        ) &&
        solid(x - 1, z, 586) &&
        solid(x + 3, z, 588) &&
        solid(x - 1, z - 1, 578) &&
        solid(x + 3, z - 1, 580)
      ) {
        partition(scene, x + 1, z, 5, 2);
        box(scene, ink, x + 1, 1.48, z + 0.32, 4.74, 1.71, 0.024);
        for (let i = 0; i < 3; i++) study(scene, x + 1 + (i - 1) * 1.42, 1.53, z + 0.38, 1.32, i);
      }
      if ([556, 563].some((k) => solid(x, z, k, 1))) {
        casework(scene, x, z, 0.78, 0.78, 0.84);
        study(scene, x, 1.01, z, 0.74, x + z, -1.06, 0.84);
      }

      // Paired lower panels identify a freestanding vitrine, not a wall.
      if (
        solid(x, z, 600) &&
        solid(x + 1, z, 601) &&
        solid(x - 1, z, 654) &&
        solid(x + 2, z, 631) &&
        solid(x - 1, z - 1, 646, 0, 128) &&
        solid(x, z - 1, 622) &&
        solid(x + 1, z - 1, 622) &&
        solid(x + 2, z - 1, 623) &&
        open(x, z + 1)
      ) {
        const mid = x + 0.5;
        casework(scene, mid, z - 0.5, 3.98, 1.96, 1);
        study(scene, mid, 1.18, z - 0.59, 2.23, x + Math.floor(z / 4), -1.4, 1);
        box(scene, plaster, x + 2, 1.017, z + 0.12, 0.52, 0.034, 0.28);
        box(scene, 0xab8764, x + 2, 1.036, z + 0.078, 0.32, 0.004, 0.023);
        box(scene, 0xc0a680, x + 2, 1.036, z + 0.15, 0.21, 0.004, 0.016);
      }
    }
  function counter(x, z) {
    return (
      [594, 596].some((k) => solid(x, z, k, 1)) ||
      [584, 585, 524, 532].some((k) => solid(x, z, k)) ||
      [516, 528, 568, 569].some((k) => solid(x, z, k, 0, 128)) ||
      [576, 577, 595].some((k) => solid(x, z, k, 1, 128))
    );
  }
  for (let z = 0; z < height; z++) {
    for (let x = 0; x < width;) {
      if (!counter(x, z)) {
        x++;
        continue;
      }
      const start = x;
      while (counter(x, z)) x++;
      const mid = (start + x - 1) / 2,
        w = x - start;
      // Carry one rail along the narrow returns, stopping at each crosspiece.
      const narrow = (row) => counter(start, row) && !counter(start - 1, row) && !counter(start + 1, row);
      if (w === 1 && narrow(z - 1)) continue;
      let depth = 1;
      if (w === 1) while (narrow(z + depth)) depth++;
      casework(scene, mid, z + (depth - 1) / 2, w, depth - 0.01, 0.85);
    }
  }
  oak(scene, width, height, lights, cells);
  box(scene, walnut, (width - 1) / 2, -0.15, (height - 1) / 2, width, 0.28, height);
  box(scene, cedar, (width - 1) / 2, -0.048, height - 0.5, width, 0.096, 0.012);
  for (const side of [-1, 1]) {
    const x = (width - 1) / 2 + side * (width / 2 - 0.065);
    box(scene, walnut, x, 0.068, (height - 1) / 2, 0.13, 0.136, height);
    box(scene, brass, x, 0.148, (height - 1) / 2, 0.13, 0.024, height);
  }
}
