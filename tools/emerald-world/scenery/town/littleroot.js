import { hill, track } from "./valley.js";
import { hamlet } from "./cottage.js";
import * as T from "/node_modules/three/build/three.module.js";
const { sin, cos, PI } = Math;
// Painted ground and planting share the same path boundaries.
function trail(x, z) {
  const lane = track(z);
  if (z < 4) return Math.abs(x - lane) - 0.9 + 0.09 * sin(x * 6 + z * 4) + 0.04 * cos(z * 12 - x * 7);
  const segment = (x1, z1, x2, z2, r) => {
    const u = x2 - x1,
      v = z2 - z1,
      k = T.MathUtils.clamp(((x - x1) * u + (z - z1) * v) / (u * u + v * v), 0, 1);
    return Math.hypot(x - x1 - k * u, z - z1 - k * v) - r;
  };
  return (
    Math.min(
      Math.hypot(x - lane, Math.max(z - 11, 0)) - 0.9,
      segment(5, 8, 5.4, 10.5, 0.64),
      segment(14, 8, 14.2, 10.6, 0.64),
      segment(5.4, 10.4, 14.3, 10.8, 0.78),
      segment(10.2, 11, 11.35, 15.7, 0.76),
      segment(11.35, 15.7, 10, 17.75, 0.69),
      segment(10, 17.75, 7, 17.28, 0.67),
    ) +
    0.09 * sin(x * 6 + z * 4) +
    0.04 * cos(z * 12 - x * 7)
  );
}
let painted;
function meadow() {
  if (painted) return painted;
  let seed = 54321;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const canvas = document.createElement("canvas"),
    unit = 48;
  const W = (canvas.width = 52 * unit),
    H = (canvas.height = 60 * unit);
  const ctx = canvas.getContext("2d"),
    im = ctx.createImageData(W, H);
  // Several scales of overlapping brush marks. Interpolate the underlying
  // color in world space so the town never has a visible texture boundary.
  const values = Float32Array.from({ length: 65536 }, () => rand() - 0.5);
  function brush(x, z) {
    const a = Math.floor(x),
      b = Math.floor(z),
      k = (a + 257 * b) & 65535;
    let u = x - a,
      v = z - b;
    u *= u * (3 - 2 * u);
    v *= v * (3 - 2 * v);
    return (
      (1 - v) * ((1 - u) * values[k] + u * values[(k + 1) & 65535]) +
      v * ((1 - u) * values[(k + 257) & 65535] + u * values[(k + 258) & 65535])
    );
  }
  for (let j = 0; j < H; j++) {
    const z = j / unit - 25;
    for (let i = 0; i < W; i++) {
      const x = i / unit - 16,
        k = (j * W + i) * 4;
      const broad = brush(x * 0.84, z * 1.03),
        patch = brush(x * 3.7 + 2 * broad, z * 4.6),
        fleck = brush(x * 12, z * 19);
      const variation = 0.63 * broad + 0.32 * patch + 0.21 * fleck;
      const border = T.MathUtils.smoothstep(Math.max(Math.abs(x - 9.6) - 7.2, z - 17), 0, 4);
      const d = (z < 0 || (z < 20 && x > 3 && x < 17) ? trail(x, z) : 4) + 0.24 * patch + 0.12 * fleck;
      const t = T.MathUtils.smoothstep(d, -0.09, 0.09);
      const rim = Math.exp(-d * d * 12);
      const dry = brush(x * 1.7, z * 2.3 + patch) * 0.5 + variation;
      const value = 1 - 0.17 * rim + 0.05 * fleck + 0.023 * (rand() - 0.5);
      im.data[k] = value * T.MathUtils.lerp(233 + dry * 26, 112 + variation * 107 - border * 49, t);
      im.data[k + 1] = value * T.MathUtils.lerp(177 + dry * 40, 178 + variation * 54 - border * 44, t);
      im.data[k + 2] = value * T.MathUtils.lerp(110 + dry * 41, 75 + variation * 12 + border * 8, t);
      im.data[k + 3] = 255;
    }
  }
  ctx.putImageData(im, 0, 0);
  ctx.setTransform(unit, 0, 0, unit, 16 * unit, 25 * unit);
  // Irregular worn cobbles, half buried in ochre soil, in broken clusters.
  for (let j = 0; j < 1850; j++) {
    const z = rand() * 34 - 15,
      x = z < 4 ? track(z) + (rand() - 0.5) * 11 : rand() * 11 + 4;
    if (trail(x, z) > -0.13) continue;
    for (let m = 0; m < 5; m++) {
      const u = x + 0.86 * (rand() - 0.5),
        v = z + 0.67 * (rand() - 0.5);
      if (trail(u, v) > -0.1) continue;
      const r = 0.035 + 0.17 * rand() ** 2,
        f = 0.46 + rand() * 0.37;
      const p = new Path2D();
      for (let n = 0; n < 8; n++) {
        const a = (n * PI) / 4,
          l = r * (0.76 + 0.35 * rand());
        p.lineTo(u + l * cos(a) + 0.18 * l * sin(a), v + f * l * sin(a));
      }
      p.closePath();
      ctx.fillStyle = "#88402739";
      ctx.fill(p);
      ctx.translate(0.008, -0.019);
      ctx.fillStyle = rand() < 0.55 ? "#ffe6ab96" : "#e699575c";
      ctx.fill(p);
      ctx.translate(-0.008, 0.019);
    }
  }
  painted = new T.CanvasTexture(canvas);
  painted.colorSpace = T.SRGBColorSpace;
  painted.anisotropy = 4;
  painted.userData.persistent = true;
  return painted;
}
// Rounded, partly buried gravel follows the same signed path distance as the
// meadow. Ground light and contact tint keep the chips in the road surface.
function gravel(terrain) {
  const pos = [],
    color = [],
    indices = [];
  let seed = 3492;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const hues = [0xbe8b62, 0xf9d294, 0xeab67e, 0xddae79, 0xf4d9a6, 0xc79a72].map((h) => new T.Color(h));
  for (let i = 0; i < 39000; i++) {
    const x = rand() * 16 + 2,
      z = -9 + rand() * 27,
      d = trail(x, z);
    if (d > 0.145 || (d < -0.26 && rand() > 0.055) || rand() > 0.52 + 0.37 * sin(x * 3 + z * 4)) continue;
    const r = (0.017 + 0.116 * rand() ** 3) * (d < -0.26 ? 0.48 : 1);
    const c = hues[Math.floor(rand() * hues.length)];
    const angle = rand() * 6.28,
      ratio = 0.42 + rand() * 0.42;
    const base = pos.length / 3;
    for (let j = 0; j < 3; j++) {
      const h = [-0.007, r * 0.18, r * 0.253][j];
      for (let k = 0; k < 7; k++) {
        const a = (k * 2 * PI) / 7,
          R = r * [1, 0.87, 0.52][j] * (1 + 0.156 * sin(a * 3 + x * 13));
        const dx = R * cos(a),
          dz = R * ratio * sin(a);
        pos.push(
          x + dx * cos(angle) - dz * sin(angle),
          hill(x, z) + h + dx * 0.062,
          z + dz * cos(angle) + dx * sin(angle),
        );
        const lum = (0.48 + 0.29 * j) * (1 - 0.21 * cos(a + angle));
        color.push(c.r * lum, c.g * lum, c.b * lum);
        const u = base + j * 7 + k,
          v = base + j * 7 + ((k + 1) % 7);
        if (j) indices.push(u - 7, u, v, u - 7, v, v - 7);
        if (j === 2 && k > 0 && k < 6) indices.push(base + 14, v, u);
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(color, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  const m = new T.MeshLambertMaterial({
    vertexColors: true,
    side: T.DoubleSide,
  });
  m.customProgramCacheKey = () => "gravel";
  const mesh = new T.Mesh(g, m);
  mesh.receiveShadow = true;
  terrain.add(mesh);
}
export function village({ cells, doors, w, h }, { part, ball, log, rand, pick, terrain, scenery }) {
  const orb = (...a) => part(ball, ...a);
  function flower(x, y, z, c, r) {
    for (let a = 0; a < 6.2; a += 1.257)
      orb(c, x + r * 0.61 * cos(a), y, z + r * 0.61 * sin(a), r * 0.52, r * 0.38, r * 0.54);
    orb(0xffbd27, x, y + r * 0.27, z, r * 0.44, r * 0.38, r * 0.44);
  }

  const { verge, house, tree, garden, lab, sign, finish } = hamlet({
    terrain,
    rand,
    scenery,
    part,
    log,
    ball,
  });
  // Trees are grouped in groves. Low rocks and shrubs follow the actual
  // collision boundary, leaving the north exit open to the valley.
  for (const [x, z, h, pink] of [
    [-0.97, 8.17, 6.22, true],
    [0.38, 0.91, 4.31],
    [4.27, -1.75, 5.77],
    [6.68, 0.21, 3.14],
    [14.85, -1.8, 4.27],
    [19.75, 0.61, 5.94],
    [19.97, 5.63, 4.08, true],
    [20.74, 12.56, 5.33],
    [18.62, 16.55, 4.22],
    [1.18, 18.21, 5.46],
    [9.86, 25.31, 3.44],
    [16.3, 25.42, 4.91, true],
  ])
    tree(x, z, h, pink, true);
  const grove = [];
  for (let j = 0; j < 420; j++) {
    const x = rand() * 45 - 13,
      z = rand() * 41 - 12;
    if (x > -1 && x < 20.2 && z > -2.3 && z < 20.6) continue;
    if (z < 0 && Math.abs(x - 10.37) < 3 - z * 0.46) continue;
    if (grove.some(([a, b]) => Math.hypot(a - x, b - z) < 2.87)) continue;
    grove.push([x, z]);
    // Leave enough room for the south-facing foreground to frame the path.
    tree(x, z > 20.6 ? z + 6 : z, 2.17 + rand() * 4.99);
  }
  for (let i = 0; i < 82; i++) {
    const t = rand() * 20;
    verge(i % 2 ? -0.31 : 19.81, t);
    if (t < 8.33 || t > 12.53) verge(t, -0.39 - rand() * 1.53);
  }
  for (let i = 0; i < cells.length; i++) {
    const x = i % w,
      z = Math.floor(i / w),
      t = cells[i] & 1023;
    if ([0x1d4, 0x1d6, 0x1ce].includes(t)) verge(x + 0.5, z + 0.48);
    if (t === 4) {
      garden(x, z, 0.88, 0.54);
    }
    if (t === 3) {
      sign(x, z);
    }
  }
  for (const [x, z] of doors) {
    if (z === 16) lab();
    else house(x === 5 ? 4 : 15, z, x);
  }
  // Rear foundation plantings occupy the remaining solid map tiles.
  for (const [x, z, width] of [
    [4, 5, 5],
    [15, 5, 5],
    [6, 13, 7],
  ]) {
    for (let i = 0; i < width; i++) garden(x + i - (width - 1) / 2, z + 0.16, 0.9, 0.54);
  }
  finish();
  // Cull off-camera meadows as a unit. Each patch shares a single wind shader.
  const patches = new Map();
  // Loose drifts of curved, wind-combed grass. Leave quiet areas of short turf
  // between the clumps so individual silhouettes read at phone scale.
  const root = new T.Color(),
    stem = new T.Color(),
    highlight = new T.Color();
  for (let i = 0; i < 85000; i++) {
    const x = rand() * 32 - 6,
      z = rand() * 37 - 13,
      d = trail(x, z);
    if (
      d < 0.2 * rand() - 0.09 ||
      (z < 8.87 && z > 4.43 && (Math.abs(x - 4) < 2.5 || Math.abs(x - 15) < 2.5)) ||
      (z > 13 && z < 16.88 && x > 2 && x < 10)
    )
      continue;
    const flow =
      sin(z * 1.6 + x + sin(x * 3)) * 0.48 + 0.37 * cos(x * 2.7 - z * 2.15) + 0.18 * sin(x * 9 + z * 7);
    if (flow < -0.14 && rand() < 0.78) continue;
    const height = (0.081 + 0.18 * rand()) * (1 + 0.48 * flow) * Math.min(1, 0.4 + d * 2.7);
    const y = hill(x, z) - 0.009;
    const gold = T.MathUtils.clamp(0.41 + 0.43 * flow + rand() * 0.25, 0, 1);
    root.setRGB(0.043, 0.169, 0.047);
    stem.setRGB(0.09 + 0.23 * gold, 0.34 + 0.22 * gold, 0.064);
    highlight.setRGB(0.23 + 0.52 * gold, 0.59 + 0.24 * gold, 0.1 + 0.09 * gold);
    for (let k = 0; k < 4; k++) {
      const a = k * 2.4 + rand(),
        u = cos(a),
        v = sin(a),
        l = height * (0.59 + rand() * 0.57);
      const w = 0.013 + rand() * 0.017,
        dx = l * (0.74 * u + 0.26 + flow * 0.25),
        dz = l * (0.73 * v - 0.2);
      const L = [x - v * w, y, z + u * w],
        R = [x + v * w, y, z - u * w],
        M = [x + 0.38 * dx - v * w * 0.66, y + l * 0.67, z + 0.38 * dz + u * w * 0.66],
        N = [x + 0.38 * dx + v * w * 0.66, y + l * 0.67, z + 0.38 * dz - u * w * 0.66];
      triangle(L, R, M, root, root, stem);
      triangle(M, R, N, stem, root, stem);
      triangle(M, N, [x + dx, y + l, z + dz], stem, stem, highlight);
    }
    if (d > 0.21 && flow > 0.23 && rand() < 0.041) {
      const hue = pick([0xfff4c2, 0xffbf34, 0xffffff, 0xffa178]);
      for (let k = 0; k < 3; k++) {
        const u = x + 0.34 * (rand() - 0.5),
          v = z + 0.32 * (rand() - 0.5),
          l = height * (0.74 + 0.57 * rand());
        triangle([u - 0.011, y, v], [u + 0.011, y, v], [u, y + l, v], root, root, stem);
        flower(u, y + l, v, hue, 0.041 + 0.036 * rand());
      }
    }
  }
  // Tall blades grow in pockets, with pink clover on the shaded west lawn
  // and pale yellow blooms in the open space by the east cottage.
  const beds = [
    [2.15, 9.71, 1.46, 0.82, 36, 0xffb485],
    [3.22, 11.66, 1.86, 0.578, 32, 0xffcf52],
    [1.14, 11.38, 0.78, 1.36, 25, 0xff9d9d],
    [6.53, 9.36, 0.75, 0.51, 13, 0xffe6bd],
    [7.63, 11.88, 1.45, 0.44, 18, 0xffcf56],
    [8.84, 7.17, 0.819, 1.73, 21, 0xffde93],
    [12.43, 9.21, 0.638, 0.744, 15, 0xfeb088],
    [16.81, 9.99, 1.72, 0.76, 29, 0xffd768],
    [14.66, 11.81, 1.9, 0.63, 23, 0xfff8c3],
    [12.38, 5.53, 0.712, 1.49, 14, 0xffa594],
    [6.11, 3.543, 2.66, 1.264, 27, 0xffc155],
  ];
  const deep = new T.Color(0x387445),
    middle = new T.Color(0x80b853),
    tip = new T.Color(0xc3dd70);
  function triangle(a, b, c, A, B, C) {
    const key = Math.floor(a[0] / 5) + 32 * Math.floor(a[2] / 5);
    if (!patches.has(key)) patches.set(key, { positions: [], colors: [] });
    const { positions, colors } = patches.get(key);
    positions.push(...a, ...b, ...c);
    for (const c of [A, B, C])
      colors.push(Math.round(c.r * 255), Math.round(c.g * 255), Math.round(c.b * 255));
  }
  for (const [cx, cz, rx, rz, buds, hue] of beds) {
    const cream = new T.Color(hue),
      heart = new T.Color(0xf68a28),
      light = new T.Color(0xfff8d6);
    for (let j = 0; j < rx * rz * 325; j++) {
      const theta = rand() * Math.PI * 2,
        r = Math.sqrt(rand());
      const x = cx + rx * r * cos(theta),
        z = cz + rz * r * sin(theta);
      const margin = trail(x, z);
      if (margin < 0.012 || (z < 9.08 && (Math.abs(x - 5) < 0.85 || Math.abs(x - 14) < 0.86))) continue;
      const h = (0.098 + 0.203 * rand()) * (1 - 0.44 * r) * Math.min(1, margin * 3.1);
      for (let k = -1; k <= 1; k++) {
        const dx = 0.057 * k,
          dz = 0.039 * sin(theta + 2 * k),
          y = h * (1 - 0.24 * Math.abs(k)),
          w = 0.011 + rand() * 0.017;
        const l = [x - w, 0, z],
          b = [x + w, 0, z],
          m = [x + dx * 0.41 - w * 0.78, y * 0.6, z + dz * 0.5],
          n = [m[0] + 1.57 * w, m[1], m[2]];
        triangle(l, b, m, deep, deep, middle);
        triangle(m, b, n, middle, deep, middle);
        triangle(m, n, [x + dx * 1.46 + 0.03, y, z + dz], middle, middle, tip);
      }
      if (j >= buds || margin < 0.18) continue;
      const y = h + 0.084,
        rad = 0.033 + rand() * 0.029;
      triangle([x - 0.008, 0, z], [x + 0.008, 0, z], [x, y, z], deep, deep, middle);
      for (let k = 0; k < 5; k++) {
        const a = theta + 1.25664 * k,
          u = rad * cos(a),
          v = rad * sin(a);
        const p = [x, y, z],
          l = [x + u * 0.65 - v * 0.35, y + 0.01, z + v * 0.65 + u * 0.35],
          b = [x + u * 0.65 + v * 0.35, y + 0.01, z + v * 0.65 - u * 0.35];
        triangle(l, b, p, cream, cream, heart);
        triangle(l, [x + u, y + 0.023, z + v], b, cream, light, cream);
      }
    }
  }
  const m = new T.MeshLambertMaterial({
    vertexColors: true,
    side: T.DoubleSide,
  });
  for (const { positions, colors } of patches.values()) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    g.setAttribute("color", new T.Uint8BufferAttribute(colors, 3, true));
    const sway = new Uint8Array(positions.length / 3);
    for (let i = 0; i < positions.length; i += 3) {
      const h = positions[i + 1] - hill(positions[i], positions[i + 2]);
      sway[i / 3] = Math.round(255 * T.MathUtils.clamp(h, 0, 1));
    }
    g.setAttribute("bladeHeight", new T.BufferAttribute(sway, 1, true));
    const normals = new Int8Array(positions.length);
    for (let i = 1; i < normals.length; i += 3) normals[i] = 127;
    g.setAttribute("normal", new T.BufferAttribute(normals, 3, true));
    g.computeBoundingSphere();
    g.boundingSphere.radius += 0.14;
    const grass = new T.Mesh(g, m);
    grass.receiveShadow = true;
    terrain.add(grass);
  }
  gravel(terrain);
  const map = meadow();
  const bank = terrain.getObjectByName("WestBank");
  if (bank) bank.material.map = map;
  return map;
}
