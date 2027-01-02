// Briney's launch. The 104 jetty is a little under two tiles wide.
// The pilot, guest, and wheel share a forward-facing (+Z) frame.
import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
const { sin, cos, PI } = Math;
const ink = 0x183245,
  marine = 0x11556f,
  jade = 0x237e83,
  sea = 0x51b9bf,
  cream = 0xffedca,
  white = 0xfffcf1,
  red = 0xec4a32,
  ruby = 0x8f242e,
  honey = 0xf5b450,
  oak = 0x71392e,
  teak = 0xc17547,
  gold = 0xffcd6d;
export default function launch() {
  const root = new T.Group();
  function mesh(g, c, x = 0, y = 0, z = 0) {
    const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: c }));
    m.position.set(x, y, z);
    root.add(m);
    return m;
  }
  function box(c, x, y, z, w, h, d, r = 0.014) {
    return mesh(new RoundedBoxGeometry(w, h, d, 1, r), c, x, y, z);
  }
  function pipe(c, r, points) {
    const curve = new T.CatmullRomCurve3(points.map((x) => new T.Vector3(...x)));
    return mesh(new T.TubeGeometry(curve, points.length * 3, r, 7), c);
  }
  function post(c, x, y, z, r, h) {
    return mesh(new T.CylinderGeometry(r, r, h, 12), c, x, y, z);
  }
  function hoop(c, x, y, z, r, w) {
    return mesh(new T.TorusGeometry(r, w, 8, 28), c, x, y, z);
  }
  // Sweep curved strakes around the keel. Split the normals at paint
  // breaks, and curl the gunwale back into a recessed teak cockpit.
  const outline = [
    [0, -1.16],
    [0.43, -1.16],
    [0.68, -1.11],
    [0.778, -0.98],
    [0.856, -0.48],
    [0.864, 0],
    [0.811, 0.45],
    [0.745, 0.69],
    [0.595, 0.98],
    [0.345, 1.254],
    [0.185, 1.352],
    [0, 1.43],
  ];
  outline.push(
    ...outline
      .slice(1, -1)
      .reverse()
      .map(([x, z]) => [-x, z]),
  );
  const lift = (z) => Math.max(0, z - 0.25) ** 2 * 0.166 + 0.037 * Math.max(0, -z - 0.5);
  function band(c, y0, w0, y1, w1) {
    const pos = [],
      index = [];
    for (const [x, z] of outline) {
      let i = pos.length / 3,
        j = (i + 2) % (outline.length * 2);
      pos.push(x * w0, y0 + lift(z), z * w0, x * w1, y1 + lift(z), z * w1);
      index.push(i, i + 1, j, j, i + 1, j + 1);
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.setIndex(index);
    g.computeVertexNormals();
    mesh(g, c);
  }
  band(marine, -0.24, 0.682, 0.078, 0.92);
  band(jade, 0.078, 0.92, 0.21, 0.971);
  band(cream, 0.21, 0.971, 0.285, 0.984);
  band(red, 0.285, 0.984, 0.358, 0.995);
  band(white, 0.358, 0.995, 0.436, 1);
  band(ink, 0.436, 1, 0.488, 1.02);
  band(honey, 0.488, 1.02, 0.513, 1);
  band(teak, 0.513, 1, 0.507, 0.895);
  band(cream, 0.507, 0.895, 0.466, 0.87);
  band(sea, 0.466, 0.87, 0.129, 0.813);
  band(marine, 0.129, 0.813, 0.117, 0);
  for (let j = 0; j < 14; j++) {
    const z = j * 0.125 - 0.876;
    const width = 1.462 - 0.14 * z * z - 0.29 * Math.max(0, z);
    box(j % 3 ? 0xda9252 : 0xecac5f, 0, 0.2, z, width, 0.082, 0.121, 0.007);
  }
  // Outboard motor, transom stripes and split boarding step.
  box(ink, 0, 0.193, -1.256, 0.394, 0.46, 0.321, 0.036);
  box(ruby, 0, 0.494, -1.252, 0.501, 0.207, 0.398, 0.055);
  box(red, 0, 0.614, -1.249, 0.5, 0.144, 0.397, 0.053);
  box(cream, 0, 0.526, -1.45, 0.295, 0.037, 0.01);
  for (let i = -1; i <= 1; i++) box(ink, i * 0.066, 0.684, -1.242, 0.034, 0.01, 0.226);
  for (const s of [-1, 1]) {
    box(cream, 0.473 * s, 0.308, -1.226, 0.39, 0.071, 0.208);
    box(teak, 0.473 * s, 0.349, -1.226, 0.335, 0.018, 0.164);
    // Air-filled fenders on laid rope. Twin brass mooring bits.
    for (const z of [-0.638, 0.372]) {
      const x = 0.915 * s;
      post(cream, x, 0.27, z, 0.088, 0.25);
      for (const y of [0.15, 0.39]) mesh(new T.SphereGeometry(0.088, 10, 6), cream, x, y, z);
      for (const y of [0.195, 0.345]) post(jade, x, y, z, 0.092, 0.027);
      pipe(honey, 0.016, [
        [x, 0.44, z],
        [x * 0.952, 0.572, z],
        [x * 0.862, 0.546, z],
        [x * 0.816, 0.486, z],
      ]);
      post(ink, x * 0.873, 0.541, z - 0.11, 0.035, 0.075);
      box(gold, x * 0.873, 0.585, z - 0.11, 0.066, 0.028, 0.138);
    }
    // Hand rails and small navigation lamps.
    pipe(cream, 0.023, [
      [s * 0.751, 0.486, 0.405],
      [s * 0.744, 0.65, 0.466],
      [s * 0.589, 0.698, 0.874],
      [s * 0.336, 0.762, 1.17],
      [s * 0.282, 0.682, 1.214],
    ]);
    post(marine, s * 0.698, 0.517, 0.634, 0.075, 0.071);
    post(s < 0 ? 0x6fd288 : red, s * 0.698, 0.581, 0.634, 0.061, 0.067);
    post(white, s * 0.698, 0.621, 0.634, 0.067, 0.021);
  }
  // V-shaped bow locker and forward-facing splash shield.
  box(white, 0, 0.411, 0.843, 1.07, 0.384, 0.413, 0.059);
  box(cream, 0, 0.577, 1.056, 0.686, 0.184, 0.236, 0.043);
  box(red, 0, 0.674, 1.042, 0.589, 0.034, 0.201, 0.026);
  box(marine, 0, 0.568, 0.523, 1.24, 0.566, 0.287, 0.051);
  box(cream, 0, 0.829, 0.515, 1.27, 0.126, 0.33, 0.047);
  for (const s of [-1, 1]) {
    const panel = box(0x3995aa, s * 0.311, 0.97, 0.633, 0.62, 0.253, 0.049, 0.017);
    panel.rotation.set(-0.33, -0.233 * s, 0);
    pipe(sea, 0.014, [
      [s * 0.438, 0.894, 0.644],
      [s * 0.571, 1.042, 0.583],
    ]);
    pipe(cream, 0.02, [
      [0, 1.096, 0.704],
      [s * 0.309, 1.096, 0.638],
      [s * 0.622, 1.096, 0.553],
      [s * 0.626, 0.846, 0.608],
    ]);
  }
  pipe(cream, 0.02, [
    [0, 0.855, 0.756],
    [0, 1.096, 0.704],
  ]);
  // Wooden wheel and engraved instruments under the pilot's hands.
  hoop(oak, 0.327, 0.827, 0.262, 0.16, 0.021).rotation.x = -0.436;
  for (let j = 0; j < 3; j++) {
    const spoke = box(honey, 0.327, 0.827, 0.262, 0.288, 0.015, 0.021);
    spoke.rotation.set(-0.436, 0, (PI * j) / 3);
  }
  mesh(new T.SphereGeometry(0.049, 10, 8), gold, 0.327, 0.827, 0.262);
  box(ink, -0.244, 0.894, 0.471, 0.334, 0.027, 0.181);
  for (const x of [-0.315, -0.174]) {
    post(white, x, 0.91, 0.47, 0.064, 0.009);
    box(red, x, 0.917, 0.47, 0.009, 0.005, 0.099).rotation.y = x * 8;
  }
  // Lifebuoy, spare line, signal staff and a folded pennant.
  hoop(red, -0.39, 0.314, -0.692, 0.224, 0.051).rotation.x = PI * 0.5;
  for (let j = 0; j < 4; j++) {
    const a = 0.5 * PI * j;
    box(
      white,
      -0.39 + 0.224 * cos(a),
      0.318,
      -0.692 + 0.224 * sin(a),
      0.109,
      0.108,
      0.071,
      0.025,
    ).rotation.y = -a;
  }
  for (let j = 0; j < 5; j++)
    hoop(honey, 0.364, 0.263 + 0.021 * j, -0.718, 0.14 + 0.012 * sin(j), 0.016).rotation.x = PI * 0.5;
  post(marine, 0.695, 0.911, -0.953, 0.025, 0.906);
  post(gold, 0.695, 1.385, -0.953, 0.039, 0.081);
  const points = [],
    faces = [];
  for (let i = 0; i <= 12; i++) {
    const k = i / 12,
      x = 0.695 + sin(7 * k) * 0.057,
      z = -0.954 - 0.508 * k;
    points.push(x, 1.332 - 0.112 * k, z, x, 1.084 + 0.126 * k, z);
    if (i > 0) faces.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i, 2 * i - 1, 2 * i + 1);
  }
  const cloth = new T.BufferGeometry();
  cloth.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  cloth.setIndex(faces);
  cloth.computeVertexNormals();
  mesh(cloth, red);
  return root;
}
