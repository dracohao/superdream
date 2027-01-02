// Mt. Chimney. Station floor is y=0 and the doors face the boarding lane (+Z).
// Twin ropes and CableRide.swift use the same 16-tile span, pitch and sag.
import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
const { sin, cos, PI, abs, floor, max, min, exp, sqrt } = Math;
const red = 0xd32f38,
  scarlet = 0xf45839,
  cream = 0xffe9b9,
  brass = 0xffbc54,
  steel = 0x445867,
  navy = 0x192e42,
  dark = 0x10182a,
  jade = 0x226063,
  pale = 0x89b7b7;
const vector = (p) => new T.Vector3(...p);
function mesh(g, geo, color, p = [0, 0, 0], kind = 0) {
  const node = new T.Mesh(geo, new T.MeshBasicMaterial({ color }));
  node.position.set(...p);
  node.userData.fieldMaterial = kind;
  g.add(node);
  return node;
}
function block(g, p, size, color, r = 0) {
  return mesh(g, r ? new RoundedBoxGeometry(...size, 2, r) : new T.BoxGeometry(...size), color, p);
}
function rod(g, a, b, r, color, n = 8) {
  const dir = vector(b).sub(vector(a)),
    len = dir.length();
  const node = mesh(g, new T.CylinderGeometry(r, r, len, n), color);
  node.position.lerpVectors(vector(a), vector(b), 0.5);
  node.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize());
  return node;
}
function pipe(g, path, r, color) {
  const c = new T.CatmullRomCurve3(path.map(vector));
  return mesh(g, new T.TubeGeometry(c, path.length * 4, r, 8), color);
}
function wheel(g, x, y, z, s) {
  const circle = (r, h, d, color) =>
    rod(g, [x, y, z + s * (h - d / 2)], [x, y, z + s * (h + d / 2)], r, color, 16);
  circle(0.134, 0, 0.083, navy);
  circle(0.107, 0.045, 0.02, steel);
  circle(0.068, 0.059, 0.016, navy);
  circle(0.039, 0.07, 0.02, brass);
}
// A stepped, curved roof with a lip, rain gutters and riveted panel seams.
export function cabin() {
  const g = new T.Group();
  block(g, [0, -0.017, 0], [2.37, 0.18, 1.49], navy, 0.079);
  block(g, [0, 0.062, 0], [2.24, 0.048, 1.4], 0x9b6746);
  for (let j = -6; j <= 6; j++) block(g, [j * 0.17, 0.088, 0], [0.012, 0.006, 1.34], 0x532d30);
  block(g, [0, 0.178, -0.703], [2.23, 0.22, 0.14], red, 0.048);
  block(g, [0, 0.65, -0.7], [2.35, 0.72, 0.118], jade, 0.048);
  block(g, [0, 0.998, -0.702], [2.37, 0.074, 0.138], cream, 0.028);
  block(g, [0, 0.373, -0.48], [2.14, 0.206, 0.418], 0x18384a, 0.05);
  block(g, [0, 0.498, -0.48], [2.14, 0.087, 0.4], 0x9f3336, 0.039);
  for (const s of [-1, 1]) {
    for (const [y, h, c] of [
      [0.16, 0.263, red],
      [0.37, 0.19, scarlet],
      [0.48, 0.053, cream],
      [0.618, 0.225, red],
      [0.761, 0.064, navy],
      [0.812, 0.053, brass],
    ]) {
      block(g, [1.116 * s, y, 0], [0.126, h + 0.009, 1.39], c);
      block(g, [0.823 * s, y, 0.69], [0.589, h + 0.009, 0.13], c);
    }
    for (const z of [-0.661, 0.661]) {
      block(g, [1.099 * s, 1.154, z], [0.166, 2.14, 0.214], red, 0.061);
      block(g, [1.129 * s, 1.465, z], [0.115, 1.524, 0.183], cream, 0.052);
      block(g, [1.094 * s, 0.196, z], [0.185, 0.22, 0.23], navy, 0.055);
    }
    block(g, [0.54 * s, 1.137, 0.69], [0.081, 2.17, 0.142], navy, 0.031);
    block(g, [0.56 * s, 1.472, 0.776], [0.063, 1.41, 0.042], cream, 0.016);
    rod(g, [s * 1.147, 0.789, 0.0], [s * 1.147, 2.19, 0], 0.028, cream);
    for (const z of [-0.5, -0.25, 0, 0.25, 0.5])
      block(g, [1.186 * s, 0.216, z], [0.013, 0.109, 0.164], 0x952b33);
    for (const x of [0.65, 0.84, 1.03]) rod(g, [x * s, 0.678, 0.745], [x * s, 0.678, 0.779], 0.023, brass);
    pipe(
      g,
      [
        [s * 0.75, 0.96, 0.727],
        [s * 0.75, 1.02, 0.81],
        [s * 0.75, 1.39, 0.81],
        [s * 0.75, 1.44, 0.727],
      ],
      0.017,
      brass,
    );
    rod(g, [s * 0.866, 0.295, 0.749], [s * 0.866, 0.295, 0.792], 0.116, navy, 24);
    rod(g, [s * 0.866, 0.295, 0.793], [s * 0.866, 0.295, 0.804], 0.084, brass, 24);
    rod(g, [s * 0.866, 0.295, 0.804], [s * 0.866, 0.295, 0.821], 0.055, cream, 20);
    rod(g, [s * 0.485, 0.86, -0.727], [s * 0.485, 2.19, -0.727], 0.034, navy);
    block(g, [s * 1.185, 1.954, 0], [0.02, 0.272, 1.26], 0x2b575e);
    block(g, [s * 1.205, 1.862, 0], [0.025, 0.04, 1.39], brass);
  }
  block(g, [0, 2.171, 0], [2.442, 0.15, 1.594], navy, 0.07);
  block(g, [0, 2.237, 0], [2.47, 0.085, 1.633], cream, 0.042);
  block(g, [0, 2.29, 0], [2.423, 0.144, 1.57], red, 0.069);
  block(g, [0, 2.331, 0], [2.24, 0.125, 1.395], scarlet, 0.06);
  block(g, [0, 2.393, 0], [1.32, 0.05, 0.86], red, 0.016);
  for (let j = -4; j <= 4; j++) block(g, [0.212 * j, 2.395, 0], [0.027, 0.022, 1.2], 0xb93730);
  block(g, [0, 2.415, 0], [1.16, 0.083, 0.55], navy, 0.04);
  for (const s of [-1, 1]) {
    for (const a of [-1, 1]) {
      rod(g, [0.44 * s, 2.462, 0.192 * a], [0.115 * s, 2.767, 0.192 * a], 0.054, steel);
      wheel(g, 0.379 * s, 3.381 + 0.225 * 0.379 * s, 0.05 * a, a);
    }
    block(g, [0, 2.795, 0.19 * s], [0.286, 0.177, 0.109], steel, 0.04);
    rod(g, [0, 2.79, 0.21 * s], [0, 2.79, 0.26 * s], 0.057, brass);
    rod(g, [0, 2.818, 0.155 * s], [0, 3.43, 0.155 * s], 0.061, navy);
    rod(g, [-0.504, 3.244, 0.155 * s], [0.504, 3.471, 0.155 * s], 0.057, steel);
    rod(g, [-0.312, 3.375, 0.155 * s], [0.343, 3.522, 0.155 * s], 0.026, brass);
  }
  return g;
}
export function door() {
  const g = new T.Group();
  block(g, [0, 0.458, 0.802], [0.521, 0.743, 0.067], red);
  block(g, [0, 0.483, 0.842], [0.519, 0.051, 0.03], cream);
  block(g, [0, 0.168, 0.843], [0.515, 0.076, 0.03], navy);
  block(g, [0, 0.778, 0.841], [0.52, 0.084, 0.043], brass);
  block(g, [0, 0.841, 0.813], [0.522, 0.056, 0.089], navy);
  block(g, [0, 2.054, 0.803], [0.518, 0.163, 0.081], red);
  for (const s of [-1, 1]) {
    block(g, [0.247 * s, 0.473, 0.805], [0.027, 0.764, 0.073], navy);
    block(g, [0.238 * s, 0.474, 0.843], [0.015, 0.698, 0.019], cream);
    rod(g, [0, 0.682, 0.841], [0.177 * s, 0.534, 0.841], 0.023, cream);
  }
  return g;
}
function infrastructure(g) {
  for (const z of [20, 16.35]) {
    for (let span = -1; span < 4; span++) {
      const pts = [];
      for (let j = 0; j <= 16; j++) {
        const x = span * 16 + j,
          t = j / 16;
        pts.push([x, 8.55 + 0.225 * x - 1.2 * t * (1 - t), z]);
      }
      pipe(g, pts, 0.027, navy);
    }
  }
  for (const x of [0, 16, 32, 48]) {
    const h = 8.55 + 0.225 * x,
      z = 18.175;
    const base = bed(x, z) - 0.3;
    block(g, [x, base + 0.33, z], [1.35, 0.94, 1.12], 0x646574, 0.066);
    const span = (h - base - 0.57) / 7;
    for (let j = 0; j < 7; j++) {
      const y = h - 0.57 - j * span,
        width = 0.22 + 0.037 * j,
        next = width + 0.037;
      for (const s of [-1, 1]) {
        const accent = j >= 2 ? steel : j === 1 ? cream : red;
        for (const b of [-1, 1]) {
          rod(g, [x + s * width, y, z + b * width], [x + s * next, y - span, z + b * next], 0.063, accent);
        }
        rod(g, [x + s * width, y, z + width], [x - s * next, y - span, z + next], 0.034, accent);
        rod(g, [x + width, y, z + s * width], [x + next, y - span, z - s * next], 0.034, accent);
        block(g, [x + width * s, y, z], [0.111, 0.125, width * 2], accent);
        block(g, [x, y, z + width * s], [width * 2, 0.125, 0.111], accent);
      }
    }
    block(g, [x, h - 0.202, z], [0.658, 1.11, 0.618], steel);
    block(g, [x, h + 0.48, z], [0.856, 0.237, 4.87], steel, 0.04);
    for (const side of [-1, 1]) {
      rod(g, [x, h - 0.37, z], [x, h + 0.342, z + side * 1.45], 0.085, steel);
      block(g, [x, h + 0.49, z + side * 2.321], [0.865, 0.251, 0.21], scarlet, 0.034);
      rod(g, [x, h + 0.58, z + side * 2.32], [x, h + 1.028, z + side * 2.32], 0.027, navy);
      rod(g, [x, h + 1.03, z + side * 2.32], [x, h + 1.15, z + side * 2.32], 0.062, brass);
      for (const dx of [-0.45, -0.15, 0.15, 0.45])
        wheel(g, x + dx, h + 0.145 + dx * 0.225, z + 1.825 * side, 1);
      block(g, [x, h + 0.28, z + side * 1.825], [1.44, 0.115, 0.26], pale).rotation.z = 0.221;
    }
  }
}
const river = (x) => 7.5 + sin(x * 0.235) * 2.99 + sin(x * 0.54) * 0.72;
const peek = (x, z, dx, dz) => exp(-((x / dx) ** 2 + (z / dz) ** 2));
function bed(x, z) {
  const r = abs(z - river(x));
  const cliff =
    0.56 * sin(0.34 * x + 0.19 * z) +
    0.43 * sin(0.14 * x - 0.65 * z) +
    0.18 * cos(0.91 * x + 0.39 * z) +
    0.09 * sin(2.1 * z + 0.87 * x);
  const ramp = T.MathUtils.smoothstep(x, 8, 56);
  const valley = T.MathUtils.smoothstep(r, 0.61, 8.24);
  const flank =
    4 * peek(x - 15, z + 4, 5.2, 9) +
    7 * peek(x - 34, z + 1, 6.7, 7) +
    4 * peek(x - 4, z - 1, 6, 4) +
    1.95 * peek(x - 7, z - 17, 4.1, 2.5) +
    4 * peek(x - 40, z - 19, 5, 6);
  return max(0.03, 0.39 + cliff * 0.12 + valley * (cliff + 1.12 + ramp * 7.79 + flank));
}
function quilt(g, x0, z0, d, n, fn) {
  const vertices = [],
    indices = [],
    colors = [];
  for (let j = 0; j <= n; j++) {
    for (let i = 0; i <= n; i++) {
      const x = x0 + (d * i) / n,
        z = z0 + (d * j) / n;
      const [y, c] = fn(x, z);
      vertices.push(x, y, z);
      colors.push(c.r, c.g, c.b);
      if (i * j > 0) {
        const b = j * (n + 1) + i;
        indices.push(b - n - 2, b - 1, b, b - n - 2, b, b - n - 1);
      }
    }
  }
  const geom = new T.BufferGeometry();
  geom.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  geom.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  mesh(g, geom, 0xffffff, [0, 0, 0], 31);
}
function ridge(x, z) {
  const r = bed(x, z);
  const ledge = min(1, abs(r - bed(x + 0.29, z)) + 0.6 * abs(r - bed(x, z + 0.31)));
  const slope = T.MathUtils.smoothstep(ledge, 0.16, 0.54);
  const foliage = new T.Color(0x258566).lerp(
    new T.Color(0xccbd63),
    0.45 + 0.28 * sin(0.73 * x - 0.341 * z) + 0.25 * sin(2 * x + 3.5 * z),
  );
  const dark = new T.Color(0x4a5166).lerp(
    new T.Color(0xaf8065),
    0.38 + 0.19 * sin(0.55 * z) + 0.17 * cos(1.26 * x - 3 * z),
  );
  const cliff = max(slope, T.MathUtils.smoothstep(x, 30, 50) * 0.91);
  const color = new T.Color(0xcdad79).lerp(foliage.lerp(dark, cliff), T.MathUtils.smoothstep(r, 0.5, 0.95));
  // Both tessellations meet below the ridge. A shared edge keeps the
  // distant crags anchored even where the ridge is seen from underneath.
  return [0.13 + (r - 0.13) * T.MathUtils.smoothstep(z, -8, -3), color];
}
function peaks(x, z) {
  const h =
    22.5 * peek(x - 32, z + 17, 14.3, 9.2) +
    14 * peek(x - 3, z + 21, 10, 17.6) +
    16 * peek(x - 60, z + 15, 11, 15);
  const fold = sin(0.52 * x + 0.15 * z) + 0.58 * cos(0.77 * x - 0.31 * z) + 0.21 * cos(1.9 * x + 0.3 * z);
  const r = 1.53 + h + fold * (0.28 + h / 12);
  const ash = new T.Color(0x3e4466).lerp(new T.Color(0xc78a79), 0.29 + 0.2 * sin(1.34 * r + 0.7 * fold));
  ash.lerp(new T.Color(0xffd7b5), T.MathUtils.smoothstep(r + fold, 17.1, 22.5));
  return [0.13 + (max(0.1, r) - 0.13) * T.MathUtils.smoothstep(-z, 8, 12.4), ash];
}
function plants(g, rand) {
  const bark = new T.CylinderGeometry(0.031, 0.062, 0.59, 6);
  const rock = new T.IcosahedronGeometry(1, 1);
  const attr = rock.attributes.position;
  for (let i = 0; i < attr.count; i++) {
    const x = attr.getX(i),
      y = attr.getY(i),
      z = attr.getZ(i);
    const r = 1 + 0.09 * sin(5 * x + 2 * z) + 0.09 * cos(3 * z + 4 * y);
    attr.setXYZ(i, r * x + 0.14 * y, r * y - 0.32 * x * z, r * z);
  }
  rock.computeVertexNormals();
  for (let i = 0; i < 2050; i++) {
    const x = rand() * 57 - 5,
      z = rand() * 29 - 6,
      y = bed(x, z);
    if (y < 0.88 || (z > 14 && z < 22 && abs(16 * Math.round(x / 16) - x) < 1.1)) continue;
    const density =
      0.34 + 0.17 * sin(0.83 * x) + 0.27 * cos(0.83 * z + 0.42 * x) + 0.13 * sin(z * 2.6 + x * 1.91);
    const height = 0.69 + rand() * 0.93;
    if (rand() * 0.88 + T.MathUtils.smoothstep(x, 30, 48) * 0.65 > density + 0.13) {
      if (rand() < 0.47 && x < 30) continue;
      const color = new T.Color(0x635671).lerp(new T.Color(0xb49d8d), rand() * 0.67);
      const stone = mesh(g, rock, color, [x, y - 0.13, z], 31);
      stone.scale.set(height * 0.56, 0.28 + 0.38 * rand(), height * 0.49);
      stone.rotation.set(rand() * 0.25, rand() * 6.28, rand() * 0.4);
      continue;
    }
    mesh(g, bark, 0x704536, [x, y + 0.21, z], 32).scale.y = height;
    const hue = rand(),
      autumn = x > 24 && rand() < 0.69;
    const shade = new T.Color(autumn ? 0xbd4523 : 0x155659).lerp(
      new T.Color(autumn ? 0xf7ab3a : 0x74ad33),
      hue * 0.68,
    );
    for (let j = 0; j < 3; j++) {
      const radius = (0.359 - 0.062 * j) * height;
      const geo = new T.ConeGeometry(radius, 0.61 * height, 16, 1, true);
      const attr = geo.attributes.position;
      for (let k = 0; k < attr.count; k++) {
        if (attr.getY(k) < 0) {
          const ext = k % 2 ? 0.66 : 0.93 + 0.14 * rand();
          attr.setXYZ(
            k,
            attr.getX(k) * ext,
            attr.getY(k) + height * (k % 2 ? 0.15 : rand() * 0.131),
            attr.getZ(k) * ext,
          );
        }
      }
      geo.computeVertexNormals();
      const hue = shade.clone().lerp(new T.Color(autumn ? 0xffc75d : 0xbeba5a), j * 0.09);
      mesh(g, geo, hue, [x, y + height * (0.39 + j * 0.181), z], 32).rotation.y = (i + j) * 0.37;
    }
  }
}
export function mountain() {
  const g = new T.Group();
  let n = 832545;
  const rand = () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296;
  // The unlit sky closes the volume beyond the last ridge. Clouds and ash
  // project from world coordinates in the Metal pass.
  mesh(g, new T.SphereGeometry(1, 56, 28), 0xffffff, [24, 10, 20], 7).scale.set(39, 29, 39);
  for (let i = -1; i <= 4; i++) {
    for (let j = -1; j < 2; j++) quilt(g, i * 16, j * 16 + 8, 16, 42, ridge);
    quilt(g, i * 16, -24, 16, 28, peaks);
    quilt(g, i * 16, -40, 16, 28, peaks);
    const water = mesh(g, new T.PlaneGeometry(16, 27, 4, 4), 0x319da9, [8 + i * 16, 0.57, 5], 33);
    water.rotation.x = -PI / 2;
  }
  infrastructure(g);
  plants(g, rand);
  // The cabin passes two updrafts of pale grit and soot on the ascent.
  const ash = new T.OctahedronGeometry(1);
  for (let i = 0; i < 1060; i++) {
    const x = rand() * 51;
    const z = rand() * 11 + 12;
    const y = 4 + 0.225 * x + rand() * 9;
    const chip = mesh(g, ash, rand() < 0.72 ? 0xffeddc : 0x38384f, [x, y, z], 34);
    const size = 0.008 + rand() * 0.016;
    chip.scale.set(size, 0.49 * size, size * 0.69);
    chip.rotation.set(2 * rand(), 2 * rand(), 4 * rand());
  }
  return g;
}
