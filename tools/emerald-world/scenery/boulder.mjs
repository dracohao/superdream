import * as T from "three";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";

// Strength rocks are intact and cool grey, with broad, worn faces. Keep them
// legible beside the much lower, orange, visibly split Rock Smash deposits.
export default function boulder() {
  const g = new T.IcosahedronGeometry(1, 21);
  g.deleteAttribute("normal");
  g.deleteAttribute("uv");
  const mesh = mergeVertices(g);
  const points = mesh.attributes.position;
  const { abs, sin, cos, pow, exp, min, max } = Math;
  const v = new T.Vector3();
  const tint = new T.Color();
  const rgb = [];
  // Intersections of oblique joints, capped by a worn tilted crown.
  const cuts = [
    [0.92, 0.51, 0.21, 0.94],
    [-0.57, 0.88, 0.33, 0.89],
    [-0.98, 0.06, -0.43, 0.96],
    [0.46, 0.44, -0.93, 0.91],
    [0.17, 1.04, 0.05, 0.9],
    [0.18, 0.21, 1, 0.94],
    [-0.26, -0.33, 1, 0.94],
    [0.94, -0.41, -0.16, 0.95],
    [-0.81, -0.4, 0.53, 0.91],
    [-0.42, 0.46, -0.93, 0.96],
    [0.04, -1, 0.02, 0.77],
  ];
  const blue = new T.Color(0x514961),
    clay = new T.Color(0xa59a9a);
  const pearl = new T.Color(0xead6ba),
    metal = new T.Color(0x685775);
  const band = (dist, w) => exp(-((dist / w) ** 2));
  for (let i = 0; i < points.count; i++) {
    v.fromBufferAttribute(points, i);
    const { x, y, z } = v;
    let r = pow(abs(x) ** 2.45 + abs(y) ** 2.45 + abs(z) ** 2.45, -1 / 2.45);
    for (const [a, b, c, d] of cuts) {
      const q = d / max(0.1, x * a + y * b + z * c);
      r = min(r, q) - 0.021 * max(0, 1 - abs(q - r) / 0.084) ** 2;
    }
    const grit = sin(14 * x + 8 * y) * cos(16 * z - 7 * y) + 0.58 * sin(23 * z + 37 * y + 17 * x);
    const layer = r * (y + 0.22 * x - 0.09 * z) + 0.038 * sin(5 * z + 2 * x) + 0.014 * grit;
    const fold = r * (x * 0.63 - 0.77 * z + 0.52 * y) - 0.21 + 0.024 * sin(10 * y + 6 * x);
    const seam = band(layer - 0.32, 0.038) + 0.72 * band(fold, 0.026);
    const nick = band(x - 0.53, 0.13) * band(z - 0.66, 0.11) * max(0, y);
    r += 0.011 * grit + 0.023 * sin(5 * y + 4 * x + 3 * z) - 0.024 * seam - 0.13 * nick;
    points.setXYZ(i, 0.456 * r * x, max(-0.026, 0.363 + 0.481 * r * y), 0.453 * r * z);
    tint
      .copy(blue)
      .lerp(clay, 0.48 + 0.4 * y + 0.075 * grit)
      .lerp(metal, 0.4 * band(layer + 0.14, 0.15))
      .lerp(pearl, 0.62 * band(layer - 0.395, 0.047) + 0.33 * band(fold + 0.071, 0.032))
      .multiplyScalar((1 - 0.46 * min(1, seam)) * (0.96 + 0.06 * grit + 0.08 * z + 0.14 * y));
    rgb.push(...tint.toArray());
  }
  mesh.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
  mesh.computeVertexNormals();
  return new T.Mesh(mesh, new T.MeshBasicMaterial({ vertexColors: true }));
}
