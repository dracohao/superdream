import { BufferGeometry, Color, Float32BufferAttribute } from "three";
import { sculpt } from "../../brush/brush.mjs";

export const mix = (a, b, t) => new Color(a).lerp(new Color(b), t);

export function joinery(scene) {
  function surface(points, faces, colors, x, y, z, material = 0, normals) {
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(points, 3));
    g.setAttribute(
      "color",
      new Float32BufferAttribute(
        colors.flatMap((c) => new Color(c).toArray()),
        3,
      ),
    );
    if (normals) g.setAttribute("normal", new Float32BufferAttribute(normals, 3));
    g.setIndex(faces);
    return sculpt(scene, g, 0xffffff, x, y, z, material);
  }

  // Shared perimeter vertices across the rolled shoulder. Explicit normals
  // keep the long flat faces independent of the triangulation at the ends.
  function form(x, y, z, w, d, radius, levels, field = 0) {
    const p = [],
      f = [],
      c = [],
      n = [];
    const r = Math.min(radius, w * 0.49, d * 0.49);
    const steps = r > 0.17 ? 3 : 2,
      count = 4 * (steps + 1);
    for (const [h, cut, tint, tilt] of levels) {
      for (let corner = 0; corner < 4; corner++) {
        const a = (corner === 0 || corner === 3 ? 1 : -1) * (w / 2 - r);
        const b = (corner < 2 ? -1 : 1) * (d / 2 - r);
        for (let j = 0; j <= steps; j++) {
          const angle = ((corner + j / steps) * Math.PI) / 2;
          const u = Math.cos(angle),
            v = -Math.sin(angle),
            i = p.length / 3;
          p.push(a + (r - cut) * u, h, b + (r - cut) * v);
          n.push(u * Math.cos(tilt), Math.sin(tilt), v * Math.cos(tilt));
          c.push(tint);
          if (i >= count) {
            const k = (i + 1) % count ? i + 1 : i + 1 - count;
            f.push(i - count, k - count, k, i - count, k, i);
          }
        }
      }
    }
    const last = c.length - count;
    for (let i = 1; i < count - 1; i++) f.push(last, last + i, last + i + 1);
    return surface(p, f, c, x, y, z, field, n);
  }

  function cap(x, y, z, w, h, d, rim, top, bevel = 0.035, radius = 0.15) {
    const b = Math.min(bevel, radius * 0.8, h * 0.46, w * 0.32, d * 0.32);
    return form(x, y, z, w, d, radius, [
      [-h / 2, b * 0.55, mix(rim, 0x473844, 0.36), -0.45],
      [h / 2 - b, 0, rim, 0.18],
      [h / 2, b, top, Math.PI / 2],
    ]);
  }
  return { surface, form, cap };
}

// Share the shaded joint between adjacent courses. The brush
// remaps shared vertices into the engine's local five-tile material batches.
export function floor(surface, width, height, solid) {
  const shade = (x, z) => {
    let occlusion = 0;
    for (let i = Math.floor(x); i <= Math.ceil(x); i++)
      for (let j = Math.floor(z); j <= Math.ceil(z); j++)
        if (solid(i, j))
          occlusion = Math.max(
            occlusion,
            1 - Math.hypot(Math.max(0, Math.abs(i - x) - 0.32), Math.max(0, Math.abs(j - z) - 0.32)) * 1.6,
          );
    const edge = Math.min(x + 0.5, width - 0.5 - x, height - 0.5 - z);
    return Math.min(0.69, occlusion * 0.52 + 0.3 * Math.exp(-edge * 2.6));
  };
  const p = [],
    f = [],
    c = [],
    n = [];
  const stride = width + 2;
  for (let row = 0; row <= height * 2; row++) {
    // Broad wash of daylight across the route from reception to the seats.
    for (const dz of row === height * 2 ? [0] : [0, 0.029, 0.46]) {
      const z = row / 2 - 0.5 + dz;
      for (let i = 0; i < stride; i++) {
        const x = i === 0 ? -0.5 : i === stride - 1 ? width - 0.5 : i - 1;
        const k = c.length,
          u = x - width * 0.55 + z * 0.41;
        const light = Math.exp(-((u / 4) ** 2 + ((z - height * 0.5) / 4) ** 2));
        const wood = mix(
          0xc49270,
          0xffdfa9,
          0.26 + light * (0.57 + 0.13 * Math.cos(u * 2)) + 0.045 * Math.sin(row * 4),
        );
        c.push(mix(wood, 0x594651, shade(x, z) + (dz ? 0 : 0.17)));
        p.push(x, 0, z);
        n.push(0, 1, 0);
        if (i && k >= stride) f.push(k - stride - 1, k - 1, k, k - stride - 1, k, k - stride);
      }
    }
  }
  surface(p, f, c, 0, 0, 0, 1, n);
}
