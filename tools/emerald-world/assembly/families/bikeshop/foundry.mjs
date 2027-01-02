import { BufferGeometry, Color, Float32BufferAttribute, Vector3 } from "three";
import { sculpt } from "../../brush/brush.mjs";

const tau = 2 * Math.PI;
export const tint = (c, k) => new Color(c).multiplyScalar(k);
export const mix = (a, b, k) => new Color(a).lerp(new Color(b), k);

// Indexed skins. Flush each solid footprint separately for event clearance.
// Brush partitions the result into the native five-tile draw cells.
export function foundry(scene, field = 0) {
  const xyz = [],
    rgb = [],
    indices = [];
  function point(x, y, z, c) {
    new Color(c).toArray(rgb, xyz.length);
    return xyz.push(x, y, z) / 3 - 1;
  }
  function quad(a, b, c, d) {
    indices.push(a, b, c, a, c, d);
  }
  function belt(a, b, n) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      quad(a + i, a + j, b + j, b + i);
    }
  }
  function lid(a, n) {
    for (let i = 2; i < n; i++) indices.push(a, a + i - 1, a + i);
  }
  function flush() {
    if (!indices.length) return;
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(xyz, 3));
    g.setAttribute("color", new Float32BufferAttribute(rgb, 3));
    g.setIndex(indices);
    sculpt(scene, g, 0xffffff, 0, 0, 0, field);
    xyz.length = rgb.length = indices.length = 0;
  }

  // Turn a series of radii and colours around a vertical or forward spindle.
  function turn(x, y, z, rings, n = 12, front = false, capped = true) {
    let last;
    for (const [h, r, c] of rings) {
      const start = xyz.length / 3;
      for (let i = 0; i < n; i++) {
        const angle = (tau * i) / n,
          u = r * Math.cos(angle),
          v = r * Math.sin(angle);
        const shine = Math.max(0, Math.sin(angle - 0.35));
        point(
          x + u,
          y + (front ? v : h),
          z + (front ? h : -v),
          tint(c, 0.8 + 0.33 * shine + 0.28 * shine ** 18),
        );
      }
      if (last !== undefined) belt(last, start, n);
      last = start;
    }
    if (capped) lid(last, n);
  }

  // Sand-cast plinths with clipped corners and a polished rolled shoulder.
  function shell(x, z, w, d, foot, top, dark, light, cut = 0.07) {
    const lip = Math.min(cut * 0.45, (top - foot) * 0.32);
    let last;
    for (const [y, inset, c] of [
      [foot, 0, dark],
      [top - lip, 0, light],
      [top, lip, tint(light, 1.24)],
    ]) {
      const a = w / 2 - inset,
        b = d / 2 - inset,
        r = cut - inset;
      const start = xyz.length / 3;
      for (const [u, v] of [
        [a, b - r],
        [a, -b + r],
        [a - r, -b],
        [-a + r, -b],
        [-a, -b + r],
        [-a, b - r],
        [-a + r, b],
        [a - r, b],
      ])
        point(x + u, y, z + v, tint(c, 1 - (0.24 * u) / w + (0.32 * v) / d));
      if (last !== undefined) belt(last, start, 8);
      last = start;
    }
    lid(last, 8);
  }

  // Parallel transport keeps the specular stripe continuous around elbows.
  function pipe(c, radius, path, n = 8, endAxis) {
    const first = xyz.length / 3;
    const pts = path.map((p) => new Vector3(...p));
    let last, normal;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i],
        dir = new Vector3();
      if (i)
        dir.add(
          p
            .clone()
            .sub(pts[i - 1])
            .normalize(),
        );
      if (i + 1 < pts.length) dir.add(pts[i + 1].clone().sub(p).normalize());
      dir.normalize();
      if (endAxis && (!i || i === pts.length - 1)) dir.set(...endAxis);
      normal ??= Math.abs(dir.z) < 0.8 ? new Vector3(0, 0, 1) : new Vector3(1, 0, 0);
      const binormal = new Vector3().crossVectors(dir, normal).normalize();
      normal.crossVectors(binormal, dir);
      const start = xyz.length / 3;
      for (let j = 0; j < n; j++) {
        const t = (tau * j) / n;
        const v = normal.clone().multiplyScalar(Math.cos(t)).addScaledVector(binormal, Math.sin(t));
        const k = Math.max(0, -0.38 * v.x + 0.83 * v.y + 0.4 * v.z);
        point(
          p.x + v.x * radius,
          p.y + v.y * radius,
          p.z + v.z * radius,
          tint(c, 0.47 + 0.64 * k + 0.64 * k ** 10),
        );
      }
      if (i) belt(last, start, n);
      last = start;
    }
    lid(last, n);
    for (let i = 2; i < n; i++) indices.push(first, first + i, first + i - 1);
  }
  function strip(x, y, z, w, d, c, slope = 0) {
    const a = point(x - w / 2 - slope, y, z + d / 2, c);
    point(x + w / 2 - slope, y, z + d / 2, c);
    point(x + w / 2 + slope, y, z - d / 2, c);
    point(x - w / 2 + slope, y, z - d / 2, c);
    quad(a, a + 1, a + 2, a + 3);
  }
  return { point, quad, turn, shell, pipe, strip, flush };
}
