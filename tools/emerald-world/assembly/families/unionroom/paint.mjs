import {
  BoxGeometry,
  BufferGeometry,
  CircleGeometry,
  Color,
  CylinderGeometry,
  Float32BufferAttribute,
  PlaneGeometry,
  RingGeometry,
} from "three";
import { sculpt } from "../../brush/brush.mjs";

const pine = 0x264c53,
  deep = 0x203b4a,
  patina = 0x518c8b,
  mint = 0x99d2bf;
const brass = 0xdba563,
  amber = 0xf4bf78,
  cream = 0xffebc0,
  stone = 0xc1b89e;

function runs(length, type, draw) {
  for (let i = 0; i < length;) {
    const start = i,
      kind = type(i++);
    if (!kind) continue;
    while (i < length && type(i) === kind) i++;
    draw(kind, (start + i - 1) / 2, i - start);
  }
}

// Thin compass inlay. All its facets sit on the walking plane, with no relief.
function inlay(scene, x, z) {
  for (const [lo, hi, tint] of [
    [1.33, 1.38, brass],
    [1.2, 1.33, pine],
    [1.16, 1.2, cream],
    [0.98, 1.16, patina],
    [0.95, 0.98, brass],
    [0.13, 0.95, deep],
  ]) {
    sculpt(scene, new RingGeometry(lo, hi, 64).rotateX(-Math.PI / 2), tint, x, 0.003, z, 1);
  }
  sculpt(scene, new CircleGeometry(0.13, 20).rotateX(-Math.PI / 2), cream, x, 0.003, z, 1);
  const points = [],
    colors = [];
  function point(a, r, tint) {
    points.push(Math.sin(a) * r, 0, Math.cos(a) * r);
    colors.push(...new Color(tint).toArray());
  }
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    for (const sign of [-1, 1]) {
      const tint = sign < 0 ? brass : cream,
        tip = i % 2 ? 0.63 : 0.89;
      point(a, 0.1, tint);
      point(a + (sign < 0 ? -Math.PI / 8 : 0), sign < 0 ? 0.26 : tip, tint);
      point(a + (sign < 0 ? 0 : Math.PI / 8), sign < 0 ? tip : 0.26, tint);
    }
  }
  const rays = new BufferGeometry();
  rays.setAttribute("position", new Float32BufferAttribute(points, 3));
  rays.setAttribute("color", new Float32BufferAttribute(colors, 3));
  sculpt(scene, rays, 0xffffff, x, 0.006, z, 1).name = "compass";
}

export function paint({ width, height, cells, border, actors, exits }, scene) {
  if (
    !Array.isArray(border) ||
    border.length !== 4 ||
    !Array.from(border).every((c) => c?.key === "Building/1" && c.word === 1)
  )
    throw Error("Unsupported UnionRoom border");
  scene.userData.indoor = true;
  const reserved = new Set([...actors, ...exits].map((p) => p.z * width + p.x));
  const codes = cells.map((c) => {
    const n = c.word & 1023;
    if (c.key === "Building/1" && n === 1) return n;
    if (c.key !== "UnionRoom/" + n || !((n >= 513 && n <= 547 && n !== 520) || n === 552 || n === 560))
      throw Error("Unsupported UnionRoom tile " + c.key);
    return n;
  });
  function at(x, z, solid = false) {
    if (x < 0 || z < 0 || x >= width || z >= height) return null;
    const i = z * width + x,
      c = cells[i];
    if (solid)
      return c.collision === 1 &&
        !reserved.has(i) &&
        c.elevation === 0 &&
        c.behavior === 0 &&
        c.layer === (codes[i] === 1 ? 0 : 1)
        ? codes[i]
        : null;
    return !c.collision && c.elevation === 3 ? codes[i] : null;
  }
  function box(x, y, z, w, h, d, tint) {
    return sculpt(scene, new BoxGeometry(w, h, d, Math.ceil(w / 2), 1, 1), tint, x, y, z);
  }
  const light = [];
  function wall(kind, x, w, z) {
    const front = z + 1.5;
    box(x, 1.14, z + 0.32, w, 2.28, 1.64, pine);
    box(x, 0.14, front - 0.21, w, 0.28, 0.38, deep);
    box(x, 0.41, front - 0.22, w, 0.26, 0.3, patina);
    box(x, 0.57, front - 0.21, w, 0.06, 0.4, brass);
    box(x, 2.22, z + 0.42, w, 0.08, 1.84, brass);
    box(x, 2.37, z + 0.46, w, 0.22, 1.92, pine);
    if (kind === "post") {
      box(x, 1.39, front - 0.23, w * 0.67, 1.57, 0.25, deep);
      box(x, 1.39, front - 0.09, 0.09, 1.54, 0.045, brass);
      return;
    }
    if (kind === "clock") {
      const disc = (r, d, color) =>
        sculpt(scene, new CylinderGeometry(r, r, 0.04, 40).rotateX(Math.PI / 2), color, x, 1.4, front - d, 0);
      disc(0.68, 0.28, deep);
      disc(0.605, 0.23, brass);
      disc(0.535, 0.18, cream);
      for (const [angle, len] of [
        [1, 0.4],
        [-1.15, 0.28],
      ])
        box(
          x - (Math.sin(angle) * len) / 2,
          1.4 + (Math.cos(angle) * len) / 2,
          front - 0.13,
          0.054,
          len,
          0.035,
          deep,
        ).rotation.z = angle;
      return;
    }
    // Fit one row of curved glass bays to each uninterrupted wall run.
    const bays = Math.ceil(w / 2.8),
      span = w / bays;
    for (let k = 0; k < bays; k++) {
      const cx = x - w / 2 + (k + 0.5) * span;
      const glass = new PlaneGeometry(span * 0.88, 1.36, 16, 5);
      const p = glass.attributes.position,
        colors = [];
      for (let i = 0; i < p.count; i++) {
        const u = p.getX(i) / (span * 0.44),
          t = p.getY(i) / 1.36 + 0.5;
        p.setY(i, t * (1.06 + 0.3 * Math.sqrt(Math.max(0, 1 - u * u))));
        const c = new Color(amber).lerp(new Color(cream), Math.min(1, 2.6 * t));
        c.lerp(new Color(mint), Math.max(0, (t - 0.4) / 0.6));
        colors.push(...c.multiplyScalar(1 - 0.18 * u * u).toArray());
      }
      glass.setAttribute("color", new Float32BufferAttribute(colors, 3));
      sculpt(scene, glass, 0xffffff, cx, 0.71, front - 0.33);
      box(cx, 1.39, front - 0.27, 0.05, 1.4, 0.08, pine);
      box(cx, 1.56, front - 0.27, span * 0.89, 0.055, 0.08, pine);
      box(cx, 0.68, front - 0.24, span * 0.91, 0.09, 0.25, mint);
      light.push([cx, front]);
    }
  }
  for (let z = 0; z < height; z++) {
    runs(
      width,
      (x) => {
        const n = at(x, z, true);
        if (n === 1) return "sill";
        if (n === null || at(x, z + 1, true) !== n + 8) return;
        if (n === 514) return "window";
        if (n === 515 || n === 516 || n === 539) return "clock";
        if (n === 513 || n === 552) return "post";
      },
      (kind, x, w) => {
        if (kind === "sill") {
          box(x, 0.12, z, w, 0.24, 1, pine);
          box(x, 0.255, z, w, 0.03, 0.97, brass);
        } else wall(kind, x, w, z);
      },
    );
    for (let x = 0; x < width; x++) {
      if (at(x, z) !== 537) continue;
      // The eight neighbors are the eight parts of a single floor motif.
      let whole = true;
      for (let dx = -1; dx <= 1; dx++)
        for (let dz = -1; dz <= 1; dz++) if (at(x + dx, z + dz) !== 537 + dx + 8 * dz) whole = false;
      if (whole) inlay(scene, x, z);
    }
  }

  const slab = new PlaneGeometry(width, height, width * 6, height * 6).rotateX(-Math.PI / 2);
  slab.translate((width - 1) / 2, 0, (height - 1) / 2);
  const p = slab.attributes.position,
    colors = [];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i);
    const cell = at(Math.min(width - 1, Math.round(x)), Math.min(height - 1, Math.round(z)));
    const c = new Color(cell === null ? deep : stone);
    if ([517, 518, 519, 525, 526, 527, 532, 540].includes(cell)) c.set(patina);
    if ([533, 534, 535, 541, 542, 543].includes(cell)) c.set(cell === 542 ? amber : 0xaf614c);
    const shade = 0.85 + 0.08 * Math.cos(0.9 * x + 1.7 * z) + 0.04 * Math.sin(2 * x - z);
    c.multiplyScalar(shade);
    for (const [cx, cz] of light) {
      const r2 = ((x - cx - 0.31 * (z - cz)) / 1.18) ** 2 + ((z - cz) / 3.6) ** 2;
      c.lerp(new Color(cream), 0.56 * Math.exp(-r2));
    }
    colors.push(...c.toArray());
  }
  slab.setAttribute("color", new Float32BufferAttribute(colors, 3));
  sculpt(scene, slab, 0xffffff, 0, 0, 0, 1);
}
