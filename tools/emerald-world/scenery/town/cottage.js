import { GLTFLoader } from "/node_modules/three/examples/jsm/loaders/GLTFLoader.js";
const cottage = (await new GLTFLoader().loadAsync("/models/house.glb")).scene;
const blossomTree = (await new GLTFLoader().loadAsync("/models/bloom.glb")).scene;
import * as T from "/node_modules/three/build/three.module.js";
const { PI, cos, sin } = Math;
import { sheet } from "./sheets.js";
const loader = new T.TextureLoader();
const paint = await Promise.all(
  ["tiles", "joinery", "flora"].map(async (name) => {
    const t = window.customSheets
      ? await loader.loadAsync("art/" + name + ".png")
      : new T.CanvasTexture(sheet(name));
    t.name = name;
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 6;
    t.userData.persistent = true;
    return t;
  }),
);
const tiles = [0, 0.5, 0.5, 0.5],
  wood = [0.5, 0.5, 0.5, 0.5],
  plaster = [0, 0, 0.5, 0.5],
  stone = [0.5, 0, 0.5, 0.5],
  door = [0, 0, 0.5, 1],
  glass = [0.5, 0.5, 0.5, 0.5],
  shutter = [0.5, 0, 0.5, 0.5];
const rose = wood,
  bush = plaster,
  daisy = stone;

const white = 0xffffff,
  oak = 0xcaa49b,
  walnut = 0x84646b;
export function hamlet({ terrain, rand, scenery, part: instance, log, ball }) {
  // Bake UVs, ambient shading, and all the transformations into one buffer per sheet.
  let anchor = [0, 0, 0];
  const part = (...args) => {
    while (args.length < 11) args.push(0);
    instance(...args, anchor);
  };
  const groups = [0, 1, 2].map(() => ({
    p: [],
    n: [],
    uv: [],
    c: [],
    idx: [],
    tag: [],
  }));
  function bake(g, k, rect, c = white, ao = 0) {
    const { p, n, uv, c: colors, idx } = groups[k],
      base = p.length / 3;
    const [u, v, w, h] = rect,
      color = new T.Color(c);
    const a = g.attributes;
    for (let i = 0; i < a.position.count; i++) {
      const s = a.uv.getX(i),
        t = a.uv.getY(i);
      groups[k].tag.push(...anchor);
      p.push(a.position.getX(i), a.position.getY(i), a.position.getZ(i));
      n.push(a.normal.getX(i), a.normal.getY(i), a.normal.getZ(i));
      uv.push(u + w * (0.014 + 0.972 * s), v + h * (0.014 + 0.972 * t));
      const m = 1 - Math.abs(ao) * (ao < 0 ? t : 1 - t) ** 2;
      colors.push(color.r * m, color.g * m, color.b * (m * 0.86 + 0.14));
    }
    for (let i of g.index.array) idx.push(i + base);
  }
  function undergrowth() {
    // Arching, divided fronds at the forest edge, rooted below the shrubs.
    for (let i = 0; i < 950; i++) {
      const t = jitter() * 29 - 5,
        depth = jitter() ** 2 * 6;
      let x, z;
      if (i % 4 < 2) {
        x = i % 2 ? 1.44 - depth : 17.66 + depth;
        z = t;
      } else {
        x = t;
        z = i % 4 === 2 ? 1.3 - depth : 18.42 + depth;
      }
      if (z < 0 || (z < 2 && Math.abs(x - 10) < 2.2)) continue;
      anchor = [x, z, 0.5];
      const phase = jitter() * 6.28,
        h = 0.36 + jitter() * 0.66;
      for (let k = 0; k < 10; k++) {
        const a = phase + 2.4 * k,
          scale = h * (0.52 + 0.43 * jitter());
        const c = green[k < 4 ? 3 : 2].clone().lerp(green[4], jitter() * 0.24);
        shoot(
          x + 0.16 * scale * cos(a),
          0.13 * scale,
          z + 0.16 * scale * sin(a),
          a,
          1.29 - k * 0.118,
          scale,
          c,
        );
      }
    }
  }
  function finish() {
    undergrowth();
    flushTips(greenTips, foliage);
    flushTips(flowersBatch, petals);
    groups.forEach(({ p, n, uv, c, idx, tag }, k) => {
      const g = new T.BufferGeometry();
      for (const [name, arr] of Object.entries({
        position: p,
        normal: n,
        uv,
        color: c,
        anchor: tag,
      }))
        if (arr) g.setAttribute(name, new T.Float32BufferAttribute(arr, name === "uv" ? 2 : 3));
      g.setIndex(idx);
      const m = scenery();
      m.map = paint[k];
      m.shadowSide = T.DoubleSide;
      m.vertexColors = true;
      const mesh = new T.Mesh(g, m);
      mesh.castShadow = mesh.receiveShadow = true;
      terrain.add(mesh);
    });
  }
  // A shared tangent at each corner gives the cut edges of the timber a
  // continuous highlight. Preserve the flat center of every face.
  function moulding(w, h, d) {
    const g = new T.BoxGeometry(w, h, d, 3, 3, 3),
      p = g.attributes.position,
      n = g.attributes.normal;
    const radius = Math.min(0.039, 0.22 * Math.min(w, h, d));
    const v = new T.Vector3(),
      dir = new T.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      dir
        .set(
          Math.abs(v.x) > w * 0.4 ? Math.sign(v.x) : 0,
          Math.abs(v.y) > h * 0.4 ? Math.sign(v.y) : 0,
          Math.abs(v.z) > d * 0.4 ? Math.sign(v.z) : 0,
        )
        .normalize();
      v.set(
        Math.sign(v.x) * (w / 2 - radius),
        Math.sign(v.y) * (h / 2 - radius),
        Math.sign(v.z) * (d / 2 - radius),
      ).addScaledVector(dir, radius);
      p.setXYZ(i, v.x, v.y, v.z);
      n.setXYZ(i, dir.x, dir.y, dir.z);
    }
    return g;
  }
  function timber(x, y, z, w, h, d, tint = oak, rz = 0, rx = 0, ry = 0, mat = wood) {
    const g = moulding(w, h, d);
    g.rotateX(rx).rotateZ(rz).rotateY(ry).translate(x, y, z);
    const rect = mat === wood ? [0.5, 0.51 + rand() * 0.27, 0.5, 0.17] : mat;
    bake(g, 0, rect, tint);
  }
  function panel(rect, x, y, z, w, h, ry = 0, rx = 0, c = white, ao = -0.24) {
    // Inset glass, proud glazing bars and a projecting drip cap.
    if (rect === glass) {
      function bar(u, v, width, height, depth, shade, off = 0.027) {
        const rail = moulding(width, height, depth);
        rail.translate(u, v, off).rotateY(ry).translate(x, y, z);
        bake(rail, 0, wood, shade);
      }
      for (const s of [-1, 1]) {
        bar(s * w * 0.47, 0, w * 0.093, h, 0.115, oak);
        bar(0, s * h * 0.467, w + 0.076, 0.091, 0.141, walnut);
      }
      bar(0, 0.51 * h, w + 0.16, 0.054, 0.19, oak);
      bar(0, 0, 0.052, h * 0.904, 0.058, 0xf3d5a8);
      bar(0, h * 0.075, w * 0.909, 0.048, 0.058, 0xf3d5a8);
    }
    const g = new T.PlaneGeometry(w, h);
    g.rotateX(rx).rotateY(ry).translate(x, y, z);
    bake(g, [glass, door, shutter].includes(rect) ? 1 : 0, rect, c, ao);
  }
  // Closed, scalloped volumes. Shade the whole branch as one mass and
  // reserve the small contrasting shapes for leaf tips and blossoms.
  const green = [0x164759, 0x18625a, 0x338960, 0x72b74f, 0xc9df64].map((c) => new T.Color(c));
  function vertex(x, y, z, c) {
    const g = groups[2];
    g.p.push(x, y, z);
    g.uv.push(x + 0.46 * z, y + 0.31 * z);
    g.n.push(0, 1, 0);
    g.c.push(c.r, c.g, c.b);
    g.tag.push(...anchor);
    return g.p.length / 3 - 1;
  }
  // Draw four different bent shoots. Each leaf has separate sun and shade
  // lobes, a center vein, and an open silhouette at mip level zero.
  let leafSeed = 733;
  const jitter = () => (leafSeed = (leafSeed * 16807) % 2147483647) / 2147483647;
  const leafSheet = document.createElement("canvas");
  leafSheet.width = leafSheet.height = 1024;
  const pen = leafSheet.getContext("2d");
  function leaflet(x, y, angle, len, width, tone) {
    pen.save();
    pen.translate(x, y);
    pen.rotate(angle);
    pen.scale(width, len);
    for (const side of [-1, 1]) {
      const g = pen.createLinearGradient(0, 0, 0, -1);
      const v = tone * (side === 1 ? 0.82 : 1);
      g.addColorStop(0, "rgb(" + [v * 0.39, v * 0.49, v * 0.51] + ")");
      g.addColorStop(1, "rgb(" + [v * 1.06, v, v * 0.82] + ")");
      pen.fillStyle = g;
      pen.beginPath();
      pen.moveTo(0, 0);
      pen.bezierCurveTo(0.81 * side, -0.17, 0.44 * side, -0.66, 0.13, -1);
      pen.quadraticCurveTo(0.05 - 0.045 * side, -0.51, -side * 0.037, 0);
      pen.fill();
    }
    pen.restore();
  }
  for (let tile = 0; tile < 4; tile++) {
    pen.save();
    pen.translate((tile % 2) * 512 + 256, Math.floor(tile / 2) * 512 + 488);
    for (let j = -2; j <= 2; j++) {
      pen.save();
      pen.translate(0, -Math.abs(j) * 18);
      pen.rotate(j * (0.36 + jitter() * 0.12));
      const len = 368 - 91 * Math.abs(j),
        bend = 56 * jitter() - 28;
      pen.lineWidth = 4;
      pen.strokeStyle = "#8c8055";
      pen.beginPath();
      pen.moveTo(0, 0);
      pen.quadraticCurveTo(0, -len * 0.5, bend, -len);
      pen.stroke();
      for (let k = 0; k < 9; k++) {
        const t = 0.14 + 0.094 * k;
        const size = (0.88 + jitter() * 0.24) * (112 - 9 * Math.abs(j) - k * 2);
        leaflet(
          bend * t * t,
          -t * len,
          (k % 2 ? 1 : -1) * (0.88 + jitter() * 0.45 - 0.38 * t),
          size,
          size * (0.65 + jitter() * 0.3),
          151 + 68 * t + 34 * jitter(),
        );
      }
      leaflet(bend, -len, 0.08, len * 0.23, len * 0.13, 251);
      pen.restore();
    }
    pen.restore();
  }
  const foliage = new T.CanvasTexture(leafSheet);
  foliage.anisotropy = 4;
  // Four flowering shoots share the silhouettes of the green ones.
  // The petal cleft stays open even on the larger foreground flowers.
  const flowers = document.createElement("canvas");
  flowers.width = flowers.height = 1024;
  const brush = flowers.getContext("2d");
  brush.drawImage(leafSheet, 0, 0);
  for (let j = 0; j < 4; j++) {
    brush.save();
    brush.translate((j % 2) * 512 + 256, Math.floor(j / 2) * 512 + 238);
    for (let k = 0; k < 32; k++) {
      const a = k * 2.39996,
        r = 170 * Math.sqrt(jitter());
      brush.save();
      brush.translate(cos(a) * r, sin(a) * r);
      brush.rotate(jitter() * 6.28);
      const radius = 25 + 24 * jitter();
      brush.scale(radius, radius * (0.52 + 0.48 * jitter()));
      for (let l = 0; l < 5; l++) {
        brush.rotate((2 * PI) / 5);
        const color = brush.createLinearGradient(0, 0, 0, -1);
        color.addColorStop(0, "#a63054");
        color.addColorStop(0.72, "#ffd9de");
        color.addColorStop(1, "#fffbef");
        brush.fillStyle = color;
        brush.beginPath();
        brush.moveTo(0, 0);
        brush.bezierCurveTo(-0.63, -0.43, -0.54, -1.24, -0.08, -1.02);
        brush.lineTo(0, -0.9);
        brush.lineTo(0.115, -1.04);
        brush.bezierCurveTo(0.56, -1.12, 0.54, -0.32, 0, 0);
        brush.fill();
      }
      brush.fillStyle = "#ffcf6c";
      brush.beginPath();
      brush.arc(0, 0, 0.14, 0, PI * 2);
      brush.fill();
      brush.restore();
    }
    brush.restore();
  }
  const petals = new T.CanvasTexture(flowers);
  petals.anisotropy = 4;
  function bundle() {
    return {
      position: [],
      normal: [],
      color: [],
      uv: [],
      anchor: [],
      indices: [],
    };
  }
  const greenTips = bundle(),
    flowersBatch = bundle();
  function shoot(x, y, z, a, slope, size, c, tips = greenTips) {
    const base = tips.position.length / 3,
      tile = Math.floor(jitter() * 4);
    const nx = cos(a),
      nz = sin(a),
      twist = jitter() * 1.8 - 0.9;
    const sideX = -nz * cos(twist) - nx * sin(slope) * sin(twist);
    const sideZ = nx * cos(twist) - nz * sin(slope) * sin(twist);
    for (let j = 0; j < 3; j++) {
      const t = j * 0.5,
        r = size * (t - 0.29) * cos(slope);
      for (const side of [-1, 1]) {
        const w = size * 0.48 * side;
        tips.position.push(
          x + nx * r + w * sideX,
          y + size * (sin(slope) * (t - 0.29) + 0.145 * sin(PI * t)) + w * sin(twist) * cos(slope),
          z + nz * r + w * sideZ,
        );
        tips.normal.push(0.56 * nx, 0.8, 0.56 * nz);
        tips.uv.push(((tile % 2) + (side + 1) * 0.5) * 0.5, (Math.floor(tile / 2) + t) * 0.5);
        tips.anchor.push(...anchor);
        const lum = 0.42 + 0.81 * t;
        tips.color.push(c.r * lum, c.g * lum, c.b * lum);
      }
      const k = base + j * 2;
      if (j) tips.indices.push(k - 2, k, k + 1, k - 2, k + 1, k - 1);
    }
  }
  function flushTips(tips, foliage) {
    const g = new T.BufferGeometry();
    for (const key of ["position", "normal", "uv", "color", "anchor"])
      g.setAttribute(key, new T.Float32BufferAttribute(tips[key], key === "uv" ? 2 : 3));
    g.setIndex(tips.indices);
    const m = scenery();
    Object.assign(m, {
      map: foliage,
      alphaTest: 0.45,
      side: T.DoubleSide,
      shadowSide: T.DoubleSide,
      vertexColors: true,
    });
    const canopy = new T.Mesh(g, m);
    canopy.name = "Branchlets";
    canopy.receiveShadow = canopy.castShadow = true;
    terrain.add(canopy);
  }
  function crown(x, y, z, r, h, level, small = false) {
    const palette = green;
    const sectors = small ? 14 : 32,
      rings = small ? 6 : 11;
    const phase = rand() * 6.28,
      lean = rand() * 0.34 - 0.17,
      stretch = 0.72 + 0.28 * rand();
    const g = groups[2];
    function surface(a, t) {
      const lobe = sin(a * 5 + phase) * 0.145 + sin(a * 3 - phase) * 0.146 + cos(a * 8 + phase) * 0.087;
      const radius = Math.max(0, 1 - t * t) ** 0.55 * (1 + lobe);
      const X = cos(a) * radius,
        Z = sin(a) * radius;
      const s = 0.62 * t - 0.31 * X + 0.18 * Z + level * 0.48 + 0.09 * sin(3 * a + phase);
      const tone = s < -0.24 ? 0 : s < 0.073 ? 1 : s < 0.49 ? 2 : s < 0.93 ? 3 : 4;
      return [
        x + r * (X + lean * t),
        y + h * (t + radius * (lobe * 0.83 + lean * X)),
        z + r * Z * stretch,
        tone,
      ];
    }
    for (let j = 0; j <= rings; j++)
      for (let i = 0; i < sectors; i++) {
        const [u, v, w, tone] = surface((2 * PI * i) / sectors, -1 + (2 * j) / rings);
        const k = vertex(
          x + 0.66 * (u - x),
          y + 0.63 * (v - y),
          z + 0.66 * (w - z),
          palette[Math.max(0, tone - 1)],
        );
        if (j) {
          const next = i === sectors - 1 ? k + 1 - sectors : k + 1;
          if (j > 1) g.idx.push(k - sectors, k, next - sectors);
          if (j < rings) g.idx.push(next - sectors, k, next);
        }
      }
    // Keep the shaded heart of the branch inside its outer leaves.
    const count = small ? 49 : 104;
    for (let j = 0; j < count; j++) {
      const a = j * 2.39996 + phase,
        t = (1.88 * (j + jitter())) / count - 0.91;
      const [u, v, w, tone] = surface(a, t);
      const c = green[tone].clone().lerp(green[Math.min(4, tone + 1)], 0.18 + jitter() * 0.42);
      const f = 0.74 + 0.27 * jitter();
      shoot(
        x + (u - x) * f,
        y + (v - y) * f,
        z + (w - z) * f,
        a + 0.81 * jitter() - 0.4,
        t * 0.86 + 0.52 * jitter() - 0.19,
        r * (0.51 + 0.34 * jitter()),
        c,
      );
    }
    // Keep the rest of the seeded town layout stable across canopy edits.
    for (let j = 0; j < (small ? 4 : 21) * 5; j++) rand();
  }
  function spray(rect, x, y, z, w, h) {
    if (rect === bush) {
      crown(x, y, z, w * 0.426, h * 0.62, 0.34, true);
      return;
    }
    const vine = rect === rose;
    const c = new T.Color(vine ? 0xff7391 : 0xfff8cf),
      gold = new T.Color(0xffb31c);
    if (!vine) crown(x, y - 0.07, z, w * 0.43, h * 0.42, 0.45, true);
    for (let j = 0; j < (vine ? 10 : 4); j++) {
      const X = x + w * (rand() - 0.5) * (vine ? 0.39 : 0.74),
        Y = y + h * (vine ? 0.49 - j * 0.095 : rand() * 0.29),
        Z = z + 0.21 * w;
      if (vine) crown(X, Y, Z - 0.125, 0.17, 0.21, 0.31, true);
      const r = vine ? 0.086 : 0.072;
      for (let l = 0; l < 5; l++) {
        const a = l * 1.257;
        const b = vertex(X, Y, Z + 0.032, gold);
        for (let t of [-0.48, -0.32, 0, 0.32, 0.48]) {
          const width = r * (1 - 0.58 * (t / 0.48) ** 4);
          vertex(X + cos(a + t) * width, Y + sin(a + t) * width, Z + 0.018 + width * 0.47, c);
        }
        for (let t = 1; t < 5; t++) groups[2].idx.push(b, b + t, b + t + 1);
      }
    }
  }
  function garden(x, z, w, h = 0.64, y = 0) {
    if (anchor[2] !== 2) anchor = [x, z, 0.5];
    for (let j = 0; j < Math.ceil(w * 1.55); j++) {
      const u = x + rand() * w - w / 2,
        v = z + rand() * 0.28 - 0.14,
        H = h * (0.52 + rand() * 0.48);
      spray(bush, u, y + H * 0.35, v, H * 1.58, H, rand() * 2 - 1, -0.42, rand() * 0.5 - 0.25);
      if (j % 2 === 0)
        spray(daisy, u, y + H * 0.48, v + 0.086, H * 1.16, H * 1.04, rand() * 1.6 - 0.8, -0.23);
    }
  }
  function limb(from, to, r0, r1) {
    const a = new T.Vector3(...from),
      b = new T.Vector3(...to),
      axis = b.clone().sub(a);
    const g = new T.CylinderGeometry(r1, r0, axis.length(), r0 > 0.114 ? 23 : 9, r0 > 0.114 ? 6 : 3);
    const p = g.attributes.position;
    for (let j = 0; j < p.count; j++) {
      const y = p.getY(j),
        a = Math.atan2(p.getX(j), p.getZ(j));
      const rib = 1 + 0.085 * cos(a * 6 + y * 1.45) + 0.046 * cos(a * 9 - y * 0.68);
      p.setX(j, p.getX(j) * rib);
      p.setZ(j, p.getZ(j) * rib);
      p.setX(j, p.getX(j) + 0.11 * r0 * sin(5 * y));
      p.setZ(j, p.getZ(j) + 0.14 * r0 * cos(6 * y));
    }
    g.computeVertexNormals();
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), axis.normalize()));
    g.translate(...a.lerp(b, 0.5).toArray());
    bake(g, 0, [0.52, 0.52, 0.46, 0.46], 0xb18b79);
  }
  // Batch the imported tree with the rest of the grove. All three layers
  // share the same occlusion anchor. Only the canopy and petals bend.
  function bloom(x, z, h, pink) {
    const scale = h / 6.54;
    for (const mesh of blossomTree.children) {
      const layer = mesh.name;
      const cherry = layer === "Sprigs" || layer === "Petals";
      const bed = ["Turf", "Granite", "Herbs", "Litter"].includes(layer);
      if ((bed && x >= 0) || (cherry && !pink) || (pink && layer === "Crown")) continue;
      if (bed || cherry) {
        const g = mesh.geometry.clone();
        if (cherry)
          g.scale(scale, scale, scale)
            .rotateY(x < 1 ? 0 : z * 0.56)
            .translate(x, 0, z);
        if (layer === "Petals") {
          const { position: p, color, normal: n } = g.attributes;
          const shade = new T.Color();
          for (let i = 0; i < p.count; i += 12) {
            shade.fromBufferAttribute(color, i);
            shade.lerp(new T.Color(0xff9bb1), 0.31);
            const a = Math.atan2(n.getZ(i), n.getX(i)) + jitter() - 0.5;
            shoot(
              p.getX(i),
              p.getY(i),
              p.getZ(i),
              a,
              jitter() * 1.9 - 1.31,
              scale * (0.25 + 0.23 * jitter()),
              shade,
              flowersBatch,
            );
          }
          continue;
        }
        if (layer === "Turf") {
          const { position: p, uv } = g.attributes;
          for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + 16) / 52, 1 - (p.getZ(i) + 25) / 60);
          const turf = new T.Mesh(g, new T.MeshLambertMaterial());
          turf.name = "WestBank";
          turf.receiveShadow = true;
          terrain.add(turf);
          continue;
        }
        const tags = new Float32Array(g.attributes.position.count * 3);
        if (cherry) for (let i = 0; i < tags.length; i += 3) tags.set(anchor, i);
        g.setAttribute("anchor", new T.BufferAttribute(tags, 3));
        const mat = scenery();
        mat.vertexColors = true;
        mat.side = T.DoubleSide;
        mat.shadowSide = T.DoubleSide;
        const part = new T.Mesh(g, mat);
        part.castShadow = layer !== "Litter";
        part.receiveShadow = true;
        terrain.add(part);
        continue;
      }
      const geometry = mesh.geometry
        .clone()
        .scale(scale, scale, scale)
        .rotateY(x < 1 ? 0 : z * 0.56)
        .translate(x, 0, z);
      if (mesh.name === "Bough") {
        bake(geometry, 0, [0.52, 0.52, 0.46, 0.46], 0xb18b79);
        continue;
      }
      const { position: p, color: c } = geometry.attributes;
      const base = groups[2].p.length / 3,
        shade = new T.Color();
      for (let i = 0; i < p.count; i++) {
        shade.fromBufferAttribute(c, i);
        if (!pink) {
          const tone = Math.min(3.999, shade.r * 1.97 + shade.g * 3.12);
          shade.copy(green[Math.floor(tone)]).lerp(green[Math.ceil(tone)], tone % 1);
        }
        if (i % 2 === 0) {
          const n = geometry.attributes.normal;
          shoot(
            p.getX(i),
            p.getY(i),
            p.getZ(i),
            Math.atan2(n.getZ(i), n.getX(i)),
            n.getY(i) * 0.76 + jitter() * 0.7 - 0.32,
            scale * (0.56 + 0.42 * jitter()),
            shade,
          );
        }
        const normal = geometry.attributes.normal;
        const inset = 0.19 * scale;
        vertex(
          p.getX(i) - inset * normal.getX(i),
          p.getY(i) - inset * normal.getY(i),
          p.getZ(i) - inset * normal.getZ(i),
          shade.multiplyScalar(0.43),
        );
      }
      for (const k of geometry.index.array) groups[2].idx.push(k + base);
    }
  }
  function tree(x, z, H = 3 + rand() * 3, pink = false, near = false) {
    anchor = [x, z, 1];
    if (near) return bloom(x, z, H, pink);
    const thick = 0.042 * H,
      u = x + (rand() - 0.5) * H * 0.22,
      v = z + (rand() - 0.5) * H * 0.17;
    const fork = [u, 0.43 * H, v],
      root = [x, -0.27, z],
      bend = [x + 0.27 * (u - x), H * 0.197, z + 0.28 * (v - z)];
    limb(root, bend, thick * 1.42, thick);
    limb(bend, fork, thick * 1.03, thick * 0.716);
    for (let j = 0; j < 5; j++) {
      const a = 1.257 * j + rand() * 0.81;
      limb(
        [x + cos(a) * thick * 3.26, -0.095, z + sin(a) * thick * 3.26],
        [x, 0.131 * H, z],
        thick * 0.14,
        thick * 0.759,
      );
    }
    const count = H > 4 ? 7 : 5;
    const twist = rand() * PI;
    for (let j = 0; j < count; j++) {
      const a = 2.4 * j + twist,
        r = H * (0.433 - (0.323 * j) / count) * (0.7 + rand() * 0.48);
      const X = u + cos(a) * r,
        Y = H * (0.568 + (0.419 * j) / count + 0.12 * rand()),
        Z = v + sin(a) * r;
      const elbow = [u + cos(a + 0.35) * r * 0.61, Y * 0.7, v + sin(a + 0.35) * r * 0.61];
      limb(fork, elbow, thick * 0.67, thick * 0.35);
      limb(elbow, [X, Y, Z], thick * 0.38, thick * 0.091);
      const W = H * (0.236 + 0.084 * rand());
      crown(X, Y, Z, W, W * (0.51 + 0.18 * rand()), j / count);
    }
  }
  function verge(x, z) {
    anchor = [x, z, 0.5];
    for (let j = 0; j < 3; j++) {
      const a = rand() * 6.28,
        w = 0.63 + rand() * 0.79;
      spray(bush, x + 0.33 * sin(a), 0.3 * w, z + 0.32 * cos(a), w * 1.55, w * 0.91, a, -0.381);
    }
    if (rand() < 0.43) {
      const r = 0.25 + rand() * 0.69;
      part(ball, 0x77847a, x, 0.12, z, r, 0.7 * r, r * 0.71, rand() * 3, 0.3, rand() * 0.55);
    }
  }
  // A swept roof with a bell-shaped eave and gently kicked-up corners.
  function roof(x, y, z, w, d, rise, angle = 0, lab = false) {
    const eave = (u, t) => rise * (1 - t) ** 1.37 + 0.114 * Math.pow(Math.abs(u), 6) * t;
    for (const side of [-1, 1]) {
      // Each overlapping course has a rolled lip and curved pantiles.
      const rows = Math.round(d / 0.285);
      for (let row = 0; row < rows; row++) {
        const columns = 2 * Math.round(w / 0.62);
        const g = new T.PlaneGeometry(1, 1, columns * 8, 5);
        const p = g.attributes.position,
          uv = g.attributes.uv;
        for (let i = 0; i < p.count; i++) {
          const u = uv.getX(i) * 2 - 1,
            j = Math.floor(i / (columns * 8 + 1));
          const v = [0, 0.32, 0.74, 0.99, 1.04, 1.04][j];
          const t = Math.min(1, (row + v) / rows);
          const wave = (1 - cos(PI * (u + 1) * columns)) * 0.5;
          const roll = [0, 0.009, 0.026, 0.045, 0.038, -0.022][j];
          p.setXYZ(i, u * w * 0.5, eave(u, t) + 0.035 + roll + 0.055 * wave, d * t + wave * 0.018);
          uv.setXY(i, uv.getX(i), 1 - ((row % 8) + v * 0.97) / 8);
        }
        g.computeVertexNormals();
        g.rotateY(angle + (side === 1 ? 0 : PI)).translate(x, y, z);
        bake(g, 0, tiles, lab ? new T.Color(1, 1, 2) : 0xffe8df, -0.13);
      }
      // Close the underside along the curved eave.
      const soffit = new T.PlaneGeometry(1, 1, 32, 1);
      const rim = soffit.attributes.position;
      for (let k = 0; k < rim.count; k++) {
        const u = rim.getX(k) * 2;
        rim.setXYZ(k, u * w * 0.5, eave(u, 1) + (k < 33 ? 0.067 : -0.122), d - 0.025);
      }
      soffit.computeVertexNormals();
      soffit.rotateY(angle + (side === 1 ? 0 : PI)).translate(x, y, z);
      bake(soffit, 0, wood, walnut);
      const locate = (u, t) => [
        x + cos(angle) * u * w * 0.5 + sin(angle) * side * d * t,
        y + eave(u, t),
        z - sin(angle) * u * w * 0.5 + cos(angle) * side * d * t,
      ];
      for (let k = 0; k < 12; k++) {
        const u = k / 6 - 1,
          a = locate(u, 1),
          b = locate(u + 1 / 6, 1);
        timber(
          (a[0] + b[0]) / 2,
          (a[1] + b[1]) / 2 - 0.079,
          (a[2] + b[2]) / 2,
          w / 12 + 0.017,
          0.163,
          0.136,
          walnut,
          Math.atan2(b[1] - a[1], w / 12),
          0,
          angle,
        );
        for (const end of [-1, 1]) {
          const t = k / 12,
            c = locate(end, t),
            f = locate(end, t + 1 / 12);
          timber(
            (c[0] + f[0]) / 2,
            (c[1] + f[1]) / 2 - 0.042,
            (c[2] + f[2]) / 2,
            0.133,
            0.208,
            Math.hypot(d / 12, c[1] - f[1]) + 0.037,
            oak,
            0,
            side * Math.atan2(c[1] - f[1], d / 12),
            angle,
          );
        }
      }
    }
    for (let k = 0; k < Math.ceil(w / 0.34); k++) {
      const u = k * 0.34 - w / 2 + 0.14;
      part(
        log,
        lab ? 0x506e7c : 0xcb7455,
        x + cos(angle) * u,
        y + rise,
        z - sin(angle) * u,
        0.116,
        0.372,
        0.116,
        angle,
        0,
        PI / 2,
      );
    }
  }
  function house(X, Z, D) {
    const dir = Math.sign(D - X);
    for (const piece of cottage.children) {
      const kind = piece.name;
      if ((kind === "swallow" && dir < 0) || (kind === "gallery" && dir > 0)) continue;
      const g = piece.geometry
        .clone()
        .scale(dir * 0.957, 1, 0.64)
        .translate(X, 0, Z + 0.115);
      if (dir < 0) {
        const index = g.index.array;
        for (let i = 0; i < index.length; i += 3) {
          const a = index[i];
          index[i] = index[i + 1];
          index[i + 1] = a;
        }
        if (kind === "clay") {
          const c = g.attributes.color;
          for (let i = 0; i < c.count; i++) {
            const v = c.getX(i);
            c.setXYZ(i, 0.18 * v, 0.542 * v, 0.61 * v);
          }
        }
      }
      const tag = new Float32Array(3 * g.attributes.position.count);
      for (let i = 0; i < tag.length; i += 3) tag.set([X, Z, 2], i);
      g.setAttribute("anchor", new T.BufferAttribute(tag, 3));
      const m = scenery();
      m.vertexColors = true;
      m.side = T.DoubleSide;
      m.defines = { USE_UV: 1 };
      if (kind === "light") m.emissive.setRGB(1.22, 0.62, 0.13);
      if (kind === "glass") {
        m.transparent = true;
        m.opacity = 0.56;
        m.depthWrite = false;
        m.emissive.setRGB(0.011, 0.027, 0.05);
      }
      if (kind === "linen") m.emissive.setRGB(0.054, 0.038, 0.018);
      const mesh = new T.Mesh(g, m);
      mesh.castShadow = kind !== "glass";
      mesh.receiveShadow = true;
      terrain.add(mesh);
    }
  }
  function lab() {
    anchor = [6, 16, 2];
    const x = 6,
      f = 16.26,
      z = f - 1.24;
    timber(x, 1.03, z, 6.84, 2.056, 2.48, 0xcce5ee, 0, 0, 0, plaster);
    timber(x, 0.219, z, 6.9, 0.438, 2.52, 0xb4c5db, 0, 0, 0, stone);
    for (let u of [3.31, 4.52, 5.72, 8.52]) {
      panel(glass, u, 1.178, f + 0.03, 1.036, 1.24);
      timber(u, 0.524, f + 0.146, 1.184, 0.124, 0.33);
      garden(u, f + 0.216, 1, 0.465);
    }
    for (let s of [-1, 1]) {
      const X = x + 3.42 * s;
      timber(X, 1.018, f, 2.034, 0.17, 0.169, walnut, PI / 2);
      if (s === 1)
        for (let j = 0; j < 18; j++) {
          const d = j * 0.103;
          timber(x, 2.025 + d * 0.59, z, 6.841, 0.077, 2.472 - d * 1.317, 0xb8d2da, 0, 0, 0, plaster);
        }
      for (let k of [-1, 1]) panel(glass, X + s * 0.025, 1.125, z + k * 0.596, 1.081, 1.268, (s * PI) / 2);
    }
    panel(door, 7, 1.037, f + 0.022, 1.08, 2.04);
    timber(7, 0.062, f + 0.211, 1.45, 0.117, 0.59, white, 0, 0, 0, stone);
    roof(x, 2.1, z, 7.337, 1.457, 1.32, 0, true);
    const U = 3.66,
      brass = 0xc88745;
    for (let [c, y, r, h] of [
      [0x293946, 3.104, 0.738, 0.598],
      [brass, 3.447, 0.81, 0.096],
      [0x29475b, 3.528, 0.789, 0.082],
      [brass, 4.18, 0.151, 0.124],
      [0x5e3f36, 4.37, 0.023, 0.329],
    ])
      part(log, c, U, y, z, r, h, r);
    part(ball, 0x72bbcb, U, 3.478, z, 0.732, 0.686, 0.732);
    for (let j = 0; j < 12; j++) {
      const a = (j * PI) / 6;
      for (let i = 0; i < 6; i++) {
        const t = ((i + 0.5) * PI) / 12;
        part(
          log,
          brass,
          U + 0.739 * cos(t) * sin(a),
          3.501 + 0.681 * sin(t),
          z + 0.739 * cos(t) * cos(a),
          0.022,
          0.209,
          0.022,
          a,
          -t,
        );
      }
    }
    part(ball, brass, U, 4.557, z, 0.058, 0.058, 0.058);
  }
  function sign(x, z) {
    anchor = [x, z, 0.5];
    for (let s of [-1, 1]) {
      timber(x + s * 0.308, 0.447, z, 0.847, 0.109, 0.112, walnut, PI / 2);
      part(ball, 0xe2a132, x + s * 0.423, 0.839, z + 0.104, 0.035, 0.035, 0.019);
    }
    timber(x, 0.84, z, 1.108, 0.64, 0.148, walnut);
    timber(x, 0.84, z + 0.076, 0.982, 0.51, 0.033, 0xffe6b7, 0, 0, 0, plaster);
    // A painted crest at each landmark. Cut the crescent out of the same
    // ground color so it picks up the lighting on the rest of the plaque.
    const board = document.createElement("canvas");
    board.width = 512;
    board.height = 256;
    const ctx = board.getContext("2d");
    const day = x < 9 && z <= 10,
      night = x >= 11 && z <= 10;
    const base = day ? "#a64137" : night ? "#256387" : "#207766";
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 512, 256);
    ctx.translate(256, 128);
    const ivory = "#ffecb1";
    ctx.strokeStyle = ivory;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.roundRect(-241, -114, 482, 228, 28);
    ctx.stroke();
    ctx.fillStyle = ivory;
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.scale(side, 1);
      ctx.beginPath();
      ctx.moveTo(102, 7);
      ctx.quadraticCurveTo(152, 24, 186, -25);
      ctx.stroke();
      for (let j = 0; j < 3; j++) {
        const X = 119 + j * 21,
          Y = 5 - j * j * 4;
        ctx.beginPath();
        ctx.ellipse(X, Y - 16, 8, 21, -0.61, 0, PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(X + 16, Y + 17, 7, 21, 1.92, 0, PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    function disk(x, y, r, c) {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, 2 * PI);
      ctx.fill();
    }
    if (day) {
      for (let k = 0; k < 10; k++) {
        ctx.rotate(PI / 5);
        ctx.beginPath();
        ctx.moveTo(-10, -57);
        ctx.lineTo(0, -93);
        ctx.lineTo(10, -57);
        ctx.fill();
      }
      disk(0, 0, 46, ivory);
    } else if (night) {
      disk(-6, 0, 78, ivory);
      disk(26, -23, 68, base);
      disk(34, -11, 15, ivory);
    } else {
      for (let k = 0; k < 5; k++) {
        ctx.rotate((2 * PI) / 5);
        ctx.beginPath();
        ctx.ellipse(0, -49, 24, 41, 0, 0, 2 * PI);
        ctx.fill();
      }
      disk(0, 0, 33, base);
      disk(0, 0, 21, ivory);
    }
    const plane = new T.PlaneGeometry(0.982, 0.505).translate(x, 0.84, z + 0.094);
    plane.setAttribute(
      "anchor",
      new T.Float32BufferAttribute([...anchor, ...anchor, ...anchor, ...anchor], 3),
    );
    const coat = scenery();
    coat.map = new T.CanvasTexture(board);
    coat.map.colorSpace = T.SRGBColorSpace;
    coat.map.anisotropy = 4;
    const crest = new T.Mesh(plane, coat);
    crest.receiveShadow = true;
    terrain.add(crest);

    timber(x, 1.18, z, 1.21, 0.082, 0.34, oak, 0, 0.16);
    garden(x - 0.366, z + 0.046, 0.32, 0.401);
  }
  return { verge, tree, house, garden, lab, sign, finish };
}
