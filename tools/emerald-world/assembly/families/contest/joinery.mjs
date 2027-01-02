import { BufferGeometry, Color, Float32BufferAttribute } from "three";
import { sculpt } from "../../brush/brush.mjs";

// Horizontal sections of a rounded rail. Follow both long edges at the
// same stations so even the lid stays local to the brush's terrain cells.
export function rail(scene, x, z, width, depth, radius, profile, field = 0) {
  const xyz = [],
    rgb = [],
    indices = [];
  const across = depth > width;
  const length = Math.max(width, depth),
    span = Math.min(width, depth);
  const steps = Math.ceil(length / 2),
    half = steps + 5,
    count = half * 2;
  for (const [y, inset, tone] of profile) {
    const c = new Color(tone);
    const a = length / 2 - inset,
      b = span / 2 - inset;
    const r = Math.min(b * 0.97, Math.max(0.012, radius - inset));
    const base = xyz.length / 3;
    for (const side of [1, -1]) {
      const point = (u, v) => {
        if (across) xyz.push(side * v, y, -side * u);
        else xyz.push(side * u, y, side * v);
        rgb.push(c.r, c.g, c.b);
      };
      for (const sign of [-1, 1]) {
        for (let i = 0; i < 3; i++) {
          const angle = ((1 + sign * (i - 1)) * Math.PI) / 4;
          point(sign * (a - r + r * Math.sin(angle)), b - r + r * Math.cos(angle));
        }
        if (sign < 0) for (let j = 1; j < steps; j++) point((a - r) * ((2 * j) / steps - 1), b);
      }
    }
    if (base)
      for (let i = 0; i < count; i++) {
        const j = base + i,
          k = base + ((i + 1) % count);
        indices.push(j - count, k - count, j, j, k - count, k);
      }
  }
  const top = xyz.length / 3 - count;
  for (let i = 0; i < half - 1; i++) {
    const j = top + i,
      k = top + count - 1 - i;
    indices.push(j, j + 1, k, k, j + 1, k - 1);
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(xyz, 3));
  g.setAttribute("color", new Float32BufferAttribute(rgb, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return sculpt(scene, g, 0xffffff, x, 0, z, field);
}
