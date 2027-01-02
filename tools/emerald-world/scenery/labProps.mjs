// Use yield* labModels() in props.mjs for the existing region.mjs packer.
// Omit the carton at (9,4) and both cartons at (10,4) from static 1.4.
// Both furniture packs pivot on tile (9,4).
import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";

const { PI, cos, sin } = Math;
const ink = 0x202338,
  petrol = 0x235464,
  teal = 0x37948c;
const pearl = 0xfff9e5,
  steel = 0x8095a4,
  gold = 0xffbd50;

function part(parent, geometry, color, x, y, z) {
  const mesh = new T.Mesh(geometry, new T.MeshBasicMaterial({ color }));
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

function bar(parent, color, x, y, z, w, h, d, bevel = 0) {
  const g = bevel
    ? mergeVertices(new RoundedBoxGeometry(w, h, d, 1, bevel).deleteAttribute("uv"))
    : new T.BoxGeometry(w, h, d);
  return part(parent, g, color, x, y, z);
}

// One continuous profile per turned part, including the shade in each
// recess. The region baker reads linear vertex colors before quantization.
function turn(parent, x, y, z, rings, segments = 32) {
  const profile = rings.map(([r, h]) => new T.Vector2(r, h));
  const g = new T.LatheGeometry(profile, segments);
  const colors = rings.flatMap(([, , color]) => new T.Color(color).toArray());
  const rgb = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i <= segments; i++) rgb.set(colors, i * colors.length);
  g.setAttribute("color", new T.BufferAttribute(rgb, 3));

  // Keep the analytic lathe normals but omit the collapsed triangle in
  // each quad touching a pole at the packer's 1/768 tile precision.
  const indices = [],
    faces = g.index.array;
  const pole = (index) => profile[index % rings.length].x < 1 / 768;
  for (let i = 0; i < faces.length; i += 3) {
    const a = faces[i],
      b = faces[i + 1],
      c = faces[i + 2];
    if (pole(a) + pole(b) + pole(c) < 2) indices.push(a, b, c);
  }
  g.setIndex(indices);
  return part(parent, g, 0xffffff, x, y, z);
}

function cartons() {
  const root = new T.Group();
  // Match the other parcels in Birch's lab. The upper carton sits on the
  // lower lid, with a slight turn and its label on the opposite flap.
  for (const [x, bottom, yaw, side] of [
    [0, 0, -0.046, -1],
    [1, 0, 0.023, -1],
    [1, 0.72, -0.072, 1],
  ]) {
    const box = new T.Group();
    box.position.set(x, bottom, 0);
    box.rotation.y = yaw;
    root.add(box);
    bar(box, 0xa35a30, 0, 0.044, 0, 0.836, 0.088, 0.814, 0.026);
    bar(box, 0xcf8642, 0, 0.35, 0, 0.86, 0.614, 0.83, 0.028);
    bar(box, 0x99502d, 0, 0.614, 0, 0.868, 0.038, 0.836);
    bar(box, 0xe6a757, 0, 0.665, 0, 0.887, 0.102, 0.853, 0.021);
    // Kraft tape wraps over the projecting lip, with a visible fold line.
    bar(box, 0xffda89, 0, 0.717, 0, 0.15, 0.006, 0.845);
    bar(box, 0xd39653, 0, 0.721, 0, 0.011, 0.005, 0.84);
    for (const face of [-1, 1]) {
      bar(box, 0xf4be72, 0, 0.664, 0.427 * face, 0.15, 0.109, 0.009);
      bar(box, 0xedb46a, 0, 0.543, 0.418 * face, 0.15, 0.153, 0.01);
    }
    const u = side * 0.213;
    bar(box, 0xffedc4, u, 0.297, 0.416, 0.261, 0.183, 0.009);
    bar(box, petrol, u, 0.347, 0.423, 0.204, 0.025, 0.006);
    for (const [i, w] of [0.021, 0.008, 0.026, 0.014, 0.012, 0.025].entries())
      bar(box, 0x744441, u + (i - 2.5) * 0.036, 0.273, 0.423, w, 0.072, 0.006);
    // Paired upright shipping marks.
    for (const dx of [-0.052, 0.052]) {
      bar(box, 0x8d482d, dx - u, 0.247, 0.417, 0.021, 0.119, 0.008);
      for (const s of [-1, 1])
        bar(box, 0x8d482d, dx - u + s * 0.017, 0.295, 0.417, 0.021, 0.052, 0.008).rotation.z = s * 0.77;
    }
  }
  return root;
}

// White enamel top and dark steel legs, like the alternate 1.4 layout.
// The three empty sockets are part of the table. Taking a ball must leave
// its seat intact, including after the map script stops spawning all three.
function table() {
  const root = new T.Group();
  for (const side of [-1, 1]) {
    const x = 1.305 * side;
    for (const face of [-1, 1]) {
      const z = 0.31 * face;
      bar(root, ink, x, 0.045, z, 0.19, 0.09, 0.182, 0.026);
      bar(root, petrol, x, 0.39, z, 0.159, 0.68, 0.152, 0.03);
      bar(root, steel, x, 0.396, z, 0.113, 0.575, 0.162, 0.023);
      bar(root, gold, x, 0.123, z, 0.168, 0.033, 0.173, 0.009);
    }
    bar(root, petrol, x, 0.179, 0, 0.123, 0.074, 0.591);
    bar(root, ink, x, 0.629, 0, 0.231, 0.128, 0.834, 0.03);
  }
  bar(root, 0x19384c, 0, 0.639, 0, 2.606, 0.133, 0.746);
  bar(root, teal, 0, 0.699, 0, 2.916, 0.116, 0.886, 0.04);
  bar(root, petrol, 0, 0.75, 0, 2.958, 0.057, 0.925, 0.02);
  bar(root, 0xb3c3c2, 0, 0.79, 0, 2.977, 0.079, 0.95, 0.032);
  bar(root, pearl, 0, 0.821, 0, 2.966, 0.078, 0.944, 0.034);
  for (const s of [-1, 1]) {
    bar(root, 0xd1d6c5, s * 1.393, 0.86, 0, 0.046, 0.008, 0.756);
    bar(root, gold, s * 1.313, 0.697, 0.442, 0.102, 0.044, 0.014);
  }
  for (const x of [-1, 0, 1]) {
    // The cup flares away from the ball at the rim. A slate contact
    // gradient gives the inset depth even at the high indoor camera angle.
    turn(root, x, 0.86, 0, [
      [0.331, -0.005, pearl],
      [0.328, 0.003, 0xe2decd],
      [0.296, 0.005, 0xa0a9a7],
      [0.277, 0.009, petrol],
      [0.264, 0.028, teal],
      [0.252, 0.042, 0x8cdace],
      [0.225, 0.046, pearl],
      [0.217, 0.047, gold],
      [0.203, 0.047, gold],
      [0.193, 0.046, petrol],
      [0.166, 0.047, ink],
      [0.117, 0.023, 0x172034],
      [0.08, 0.01, 0x28455a],
      [0, 0.003, 0x374f64],
    ]);
    for (const dx of [-0.06, 0, 0.06]) bar(root, petrol, x + dx, 0.694, 0.445, 0.03, 0.048, 0.01);
  }
  return root;
}

// Keep the runtime slot name, with an amber crystal on a metal foot.
function specimen() {
  const root = new T.Group();
  part(root, new T.CylinderGeometry(0.155, 0.2, 0.085, 8), petrol, 0, 0.043, 0);
  part(root, new T.OctahedronGeometry(0.21), gold, 0, 0.26, 0);
  return root;
}

export function* labModels() {
  yield ["lab-cartons", cartons()];
  yield ["lab-table", table()];
  yield ["lab-ball", specimen()];
}
