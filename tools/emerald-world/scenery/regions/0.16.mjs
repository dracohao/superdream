import { aside } from "../ledgeLand.mjs";
export const name = "Route 101";
export const actors = { 1: 3, 2: 8, 3: 400, 4: 288, 5: 8, 6: 3 };
export default function route101({ T, root, tree, path, random, sign, boulder, flower, bank }) {
  // Two viewpoints, divided by the shortcuts down the ochre banks.
  path(
    [
      [9.52, -1],
      [9.41, 2.17],
      [9, 3],
      [9, 3.61],
    ],
    0.77,
  );
  path(
    [
      [9, 3.3],
      [7.5, 4.4],
      [6.1, 5.33],
    ],
    0.48,
  );
  path(
    [
      [5.07, 11.28],
      [7.79, 10.38],
      [9, 10.45],
    ],
    0.74,
  );
  path(
    [
      [7.46, 10.44],
      [6.78, 12.52],
      [6.65, 13.71],
    ],
    0.47,
  );
  path(
    [
      [9.96, 20.5],
      [10.18, 18.77],
      [10.48, 17.23],
      [9.81, 16.26],
    ],
    0.82,
  );
  sign(5, 9);
  const grove = [
    [-0.49, 0.55],
    [2.37, 0.66],
    [4.99, 0.12],
    [6.75, 0.48],
    [12.83, 0.49],
    [15.19, 0.73],
    [18.31, 0.84],
    [0.32, 2.56],
    [17.93, 3.06],
    [19.03, 4.63],
    [0.6, 6.89],
    [0.9, 9.47],
    [2.61, 10.3],
    [0.45, 12.29],
    [11.73, 7.27],
    [12.9, 6.89],
    [11.72, 8.4],
    [0.54, 16.3],
    [1.46, 18.64],
    [3.54, 18.88],
    [6.03, 18.66],
    [8.46, 18.61],
    [12.58, 15.26],
    [12.82, 18.03],
    [15.08, 17.13],
    [16.43, 19.04],
    [18.62, 15.35],
    [18.93, 18.24],
  ];
  for (let z = -2; z < 22; z += 2.26) grove.push([-2.56 - random(), z], [21.44 + random(), z]);
  for (const [x, z] of grove) {
    const nearBag = z > 14 && x > 2 && x < 14;
    const size = nearBag ? 0.32 + random() * 0.21 : 0.71 + random() * 0.59;
    // Open a window onto the sign from the south.
    tree(x, z, x === 2.61 ? size * 0.54 : size);
    for (let j = 0; j < 4; j++)
      boulder(x + random() * 1.56 - 0.78, z + random() * 0.96 - 0.48, 0.117 + random() * 0.34);
  }
  function ledge(x, end, z) {
    if (bank) return bank(x, end, z);
    // An eroded bank with a layered clay face, dry seam and overhanging moss.
    const g = new T.BufferGeometry(),
      p = [],
      colors = [],
      idx = [];
    const count = (end + 1 - x) * 10;
    for (let i = 0; i <= count; i++) {
      const t = x - 0.5 + i / 10,
        k = Math.min(1, 0.14 + Math.min(i, count - i) * 0.52);
      const y = k * (0.28 + 0.04 * Math.sin(t * 4) + 0.025 * random());
      const lip = 0.29 + 0.046 * Math.cos(t * 6) + 0.038 * random();
      const rows = [
        [-0.4, 0, 0x608748],
        [-0.32, y * 0.89, 0x8bb340],
        [0.08, y + 0.02, 0xaacc58],
        [lip, y, 0x97b84a],
        [lip + 0.04, y * 0.8, 0x578138],
        [lip - 0.02, y * 0.72, 0x87512f],
        [lip + 0.029, y * 0.36, 0xc77c44],
        [lip + 0.071, y * 0.24, 0xdb9d63],
        [lip + 0.124, -0.012, 0x925840],
      ];
      for (const [v, h, rgb] of rows) {
        const c = new T.Color(rgb).multiplyScalar(0.88 + 0.16 * random());
        p.push(t, h, z + v);
        colors.push(c.r, c.g, c.b);
      }
      if (i)
        for (let j = 1; j < rows.length; j++) {
          const a = i * rows.length + j,
            d = a - rows.length;
          idx.push(a, a - 1, d - 1, a, d - 1, d);
        }
      if (i % 3 === 0) boulder(t, z + 0.44, 0.052 + 0.074 * random());
    }
    g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    g.setIndex(idx);
    root.add(new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true })));
  }
  aside([root.children], () => {
    ledge(2, 6, 7);
    ledge(6, 10, 6);
    ledge(8, 11, 13);
  });
  // Foxgloves at the sign and a shorter echo at the Littleroot threshold.
  // Keep the tall stems against the woods, with the leaves falling forward.
  const positions = [],
    colors = [],
    indices = [];
  function point(x, y, z, color) {
    const c = new T.Color(color);
    colors.push(c.r, c.g, c.b);
    return positions.push(x, y, z) / 3 - 1;
  }
  const { cos, sin } = Math;
  function spire(x, z, size, lean, blush) {
    const at = (h, u, v, c) => point(x + size * (lean * h * h + u), size * h, z + size * v, c);
    // Broad cupped leaves with a pale crease and a recurved point.
    for (let i = 0; i < 8; i++) {
      const a = i * 2.4 + lean * 4,
        l = 0.47 - i * 0.031;
      const leaf = (r, w, h, c) => at(h, l * (r * cos(a) - w * sin(a)), l * (r * sin(a) + w * cos(a)), c);
      const base = leaf(0, 0, -0.025, 0x205444);
      const left = leaf(0.55, 0.27, 0.17, 0x4b9661);
      const right = leaf(0.55, -0.27, 0.15, 0x368368);
      const rib = leaf(0.52, 0, 0.23, 0xafd052);
      const tip = leaf(1, 0, 0.1 + 0.046 * i, 0x91bf55);
      indices.push(base, left, rib, rib, left, tip, base, rib, right, right, rib, tip);
    }
    let last;
    for (const h of [-0.02, 0.4, 0.72, 1]) {
      const stem = [0, 2.09, 4.19].map((a) =>
        at(h, 0.021 * cos(a), 0.021 * sin(a), h < 0.5 ? 0x396e47 : 0xa4bc52),
      );
      if (last)
        for (let i = 0; i < 3; i++) {
          const j = (i + 1) % 3;
          indices.push(last[i], stem[i], stem[j], last[i], stem[j], last[j]);
        }
      last = stem;
    }
    // Flared bells turn around the stem. A rolled lip encloses a warm throat.
    for (let i = 0; i < 7; i++) {
      const a = 1.2 + i * 2.4,
        h = 0.48 + 0.084 * i,
        s = 1 - i * 0.08;
      const bell = (d, r, t, c) =>
        point(
          x + size * (lean * h * h + s * (d * cos(a) - r * cos(t) * sin(a))),
          size * (h + s * (r * sin(t) - 0.36 * d)),
          z + size * s * (d * sin(a) + r * cos(t) * cos(a)),
          c,
        );
      const base = bell(0, 0, 0, 0x8f4068),
        throat = bell(0.098, 0, 0, 0xffac54);
      const rings = [];
      for (let j = 0; j < 8; j++) {
        const t = (j * Math.PI) / 4;
        rings.push([bell(0.104, 0.072, t, blush), bell(0.167 + 0.018 * (j % 2), 0.086, t, 0xffe6cd)]);
      }
      rings.forEach(([b, lip], j) => {
        const [next, edge] = rings[(j + 1) % 8];
        indices.push(base, b, next, b, edge, next, b, lip, edge, throat, edge, lip);
      });
    }
  }
  spire(3.68, 9.14, 0.89, -0.09, 0xcf5488);
  spire(4.04, 8.76, 1.16, 0.13, 0xf57684);
  spire(4.39, 9.21, 0.74, 0.17, 0xff9b78);
  spire(12.04, 17.84, 0.78, 0.14, 0xda598c);
  spire(11.79, 18.21, 0.54, -0.16, 0xff927a);
  const bed = new T.BufferGeometry();
  bed.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  bed.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  bed.setIndex(indices);
  bed.computeVertexNormals();
  root.add(new T.Mesh(bed, new T.MeshStandardMaterial({ vertexColors: true })));

  for (let i = 0; i < 32; i++) {
    const t = i / 31;
    flower(
      3.13 + t * 1.64 + random() * 0.18,
      9.27 - 0.56 * t * t + random() * 0.34,
      random() < 0.24 ? 0xffb427 : 0xffe7e5,
    );
  }
}
