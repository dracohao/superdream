import * as T from "three";

// Rust-coloured volcanic rock. Each plate is a solid wedge, so the
// tapered clefts remain visible from the path and from overhead.
export default function geode() {
  const root = new T.Group();
  const { cos, sin, PI } = Math;
  const vertices = [],
    faces = [],
    colors = [];
  const clay = new T.Color(0xb15f42);
  const basalt = new T.Color(0x5b3b42);
  const gold = new T.Color(0xffc77e);
  const brick = new T.Color(0xe98e50);
  const shale = new T.Color(0x86504b);
  const mix = (a, b, u) => a.clone().lerp(b, u);
  function facet(a, b, c, color) {
    const id = vertices.length / 3;
    for (const point of [a, b, c]) {
      const light = 0.91 + 0.24 * point[1] + 0.079 * point[0];
      vertices.push(...point);
      colors.push(color.r * light, color.g * light, color.b * light);
    }
    faces.push(id, id + 1, id + 2);
  }
  function join(a, b, c, d, color) {
    facet(a, b, d, color);
    facet(b, c, d, color);
  }
  const contour = [
    [0.08, 0.406, 0.095, 0.128],
    [0.467, 0.47, 0.086, 0.22],
    [0.87, 0.485, 0.029, 0.32],
    [1.34, 0.448, -0.008, 0.31],
    [1.79, 0.475, -0.04, 0.24],
    [2.23, 0.436, -0.052, 0.3],
    [2.61, 0.489, -0.079, 0.26],
    [3.22, 0.479, -0.024, 0.19],
    [3.61, 0.469, 0.018, 0.21],
    [4.06, 0.407, 0.041, 0.31],
    [4.36, 0.418, 0.025, 0.26],
    [4.97, 0.476, -0.056, 0.19],
    [5.45, 0.439, -0.052, 0.24],
    [5.91, 0.426, 0.017, 0.25],
  ];
  const cuts = [0, 3, 5, 8, 11, 14];
  for (let wedge = 0; wedge < 5; wedge++) {
    const from = cuts[wedge],
      to = cuts[wedge + 1];
    const h = [0.055, -0.025, 0.021, -0.046, 0.01][wedge];
    const rows = [];
    for (let j = from; j <= to; j++) {
      const [angle, r, y, belt] = contour[j % 14];
      const shift = j === from ? 0.034 : j === to ? -0.036 : 0;
      const p = (radius, level, bend = 0) => [
        r * radius * sin(angle + shift + bend) + 0.033 * level,
        level,
        r * 0.927 * radius * cos(angle + shift + bend) - 0.035 * level,
      ];
      rows.push([
        p(0.92, -0.03),
        p(1, belt - 0.075),
        p(0.993, belt - 0.046),
        p(0.955, belt),
        p(0.84, 0.424 + y * 0.7 + h),
        p(0.62, 0.552 + y * 0.7 + h, 0.063),
        p(0.54, 0.572 + y * 0.7 + h, 0.067),
        p(0.18, 0.611 + y * 0.27 + h, 0.15),
        [0.05, 0.614 + h, -0.06],
      ]);
    }
    const tones = [
      shale,
      clay,
      mix(clay, brick, 0.64),
      clay,
      mix(clay, brick, 0.54),
      mix(brick, gold, 0.52),
      brick,
      mix(clay, brick, 0.28),
    ];
    for (let j = 1; j < rows.length; j++) {
      const a = rows[j - 1],
        b = rows[j];
      for (let k = 0; k < tones.length; k++)
        join(
          a[k],
          b[k],
          b[k + 1],
          a[k + 1],
          tones[k].clone().multiplyScalar(0.94 + 0.057 * cos(2.4 * (j + wedge))),
        );
    }
    for (const reverse of [false, true]) {
      const row = reverse ? rows.at(-1).slice().reverse() : rows[0];
      for (let j = 1; j < row.length; j++) facet([0.032, 0.024, -0.027], row[j], row[j - 1], basalt);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.setIndex(faces);
  geo.computeVertexNormals();
  root.add(new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true })));
  for (let j = 0; j < 12; j++) {
    const a = (PI * 2 * j) / 12 + 0.18;
    const m = new T.Mesh(
      new T.DodecahedronGeometry(1),
      new T.MeshStandardMaterial({ color: mix(shale, brick, 0.43 + 0.32 * sin(j * 4.1)) }),
    );
    const size = 0.059 + 0.026 * sin(j * 8.3);
    m.position.set(0.455 * sin(a), 0.014, 0.44 * cos(a));
    m.scale.set(size, 0.77 * size, 1.27 * size);
    m.rotation.set(a, PI * 0.39, a * 0.35);
    root.add(m);
  }
  return root;
}
