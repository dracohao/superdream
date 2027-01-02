import { DodecahedronGeometry, BufferGeometry, Color, Float32BufferAttribute } from "three";
import { sculpt } from "../../brush/brush.mjs";

// Horizontal profiles share their perimeter between courses. Explicit normals
// keep long straight rails from pulling the light around a rounded corner.
function surface(scene, x, y, z) {
  const positions = [],
    normals = [],
    colors = [],
    indices = [];
  function point(x, y, z, nx, ny, nz, color) {
    positions.push(x, y, z);
    normals.push(nx, ny, nz);
    colors.push(color.r, color.g, color.b);
    return positions.length / 3 - 1;
  }
  function quad(a, b, c, d) {
    indices.push(a, b, c, a, c, d);
  }
  function finish(material = 0) {
    const g = new BufferGeometry();
    for (const [key, data] of [
      ["position", positions],
      ["normal", normals],
      ["color", colors],
    ])
      g.setAttribute(key, new Float32BufferAttribute(data, 3));
    g.setIndex(indices);
    return sculpt(scene, g, 0xffffff, x, y, z, material);
  }
  return { point, quad, finish, indices };
}

export function joinery(scene) {
  // Each section gives height, width, depth, fillet, pigment and slope.
  function turned(x, y, z, sections, steps = 2) {
    const { point, quad, finish, indices } = surface(scene, x, y, z);
    const circle = sections.every(([, w, d, r]) => w === 2 * r && d === 2 * r);
    const count = circle ? 8 : 4 * (steps + 1);
    let start, tint, level;
    for (const [h, w, d, r, color, tilt = 0] of sections) {
      level = h;
      tint = new Color(color);
      const rx = w / 2 - r,
        rz = d / 2 - r,
        side = Math.sqrt(1 - tilt * tilt);
      for (let i = 0; i < count; i++) {
        const corner = Math.floor(i / (steps + 1));
        const angle = circle
          ? (i * 2 * Math.PI) / count
          : ((corner + (i % (steps + 1)) / steps) * Math.PI) / 2;
        const u = Math.cos(angle),
          v = Math.sin(angle);
        const j = point(
          (corner === 0 || corner === 3 ? rx : -rx) + r * u,
          h,
          (corner < 2 ? rz : -rz) + r * v,
          u * side,
          tilt,
          v * side,
          tint,
        );
        if (!i) start = j;
        if (start) {
          const next = start + ((i + 1) % count);
          quad(j - count, j, next, next - count);
        }
      }
    }
    const center = point(0, level, 0, 0, 1, 0, tint.clone().multiplyScalar(1.05));
    for (let i = 0; i < count; i++) indices.push(center, start + ((i + 1) % count), start + i);
    return finish();
  }
  function board(color, x, y, z, w, h, d, r = 0.07, edge = color) {
    const bevel = Math.min(0.032, h * 0.38, r * 0.6);
    return turned(
      x,
      y - h / 2,
      z,
      [
        [0, w, d, r, new Color(edge).multiplyScalar(0.69)],
        [h - bevel, w, d, r, edge, 0.12],
        [h, w - 2 * bevel, d - 2 * bevel, r - bevel, color, 1],
      ],
      r < 0.08 ? 1 : 2,
    );
  }
  // A recessed tray. Tint its bed at the foot of each vessel or bag,
  // blending the contact into the surrounding felt on a shared grid.
  function tray(x, y, z, w, d, feet) {
    const { point, quad, finish } = surface(scene, x, y, z);
    const cols = Math.ceil(w * 6),
      rows = Math.ceil(d * 6);
    const felt = new Color(0xc79265),
      shadow = new Color(0x81583f);
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++) {
        const u = w * (i / cols - 0.5),
          v = d * (j / rows - 0.5);
        let occlusion = i === 0 || j === 0 || i === cols || j === rows ? 0.52 : 0;
        for (const [a, b, rx, rz] of feet) {
          const dist = ((x + u - a) / rx) ** 2 + ((z + v - b) / rz) ** 2;
          occlusion = Math.max(occlusion, Math.exp(-dist * 0.7));
        }
        const k = point(u, 0, v, 0, 1, 0, felt.clone().lerp(shadow, occlusion));
        if (i && j) quad(k - cols - 2, k - 1, k, k - cols - 1);
      }
    finish();
  }
  return { turned, board, tray };
}

// Sample distance to the actual cabinet footprints. Adjacent floor patches
// evaluate the same field at their shared edges, including irregular rooms.
export function flooring(scene, fixtures) {
  const shade = new Color(0x956f57),
    bounce = new Color(0xffe3af);
  return (color, x, z, w, d) => {
    const { point, quad, finish } = surface(scene, x, 0, z);
    const cols = w * 2,
      rows = d * 4;
    const light = [];
    const nearby = fixtures.filter(
      (f) => Math.abs(x - f.x) < (w + f.w) / 2 + 2 && Math.abs(z - f.z) < (d + f.d) / 2 + 2,
    );
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++) {
        // A shallow joint between broad boards, with no extra overlay.
        const u = i / 2 - w / 2,
          v = Math.floor(j / 4) + [0, 0.019, 0.5, 0.981][j % 4] - d / 2;
        const a = x + u,
          b = z + v;
        let distance = 2;
        for (const f of nearby) {
          const dx = Math.max(0, Math.abs(a - f.x) - f.w / 2);
          const dz = Math.max(0, Math.abs(b - f.z) - f.d / 2);
          distance = Math.min(distance, Math.hypot(dx, dz));
        }
        const tint = new Color(color)
          .lerp(bounce, 0.14 + 0.12 * Math.cos(a * 0.8 + b * 0.48))
          .lerp(shade, 0.32 * Math.exp(-distance * 6) + 0.26 * Math.exp(-distance * 1.45));
        light.push(tint.r);
        if (j % 4 === 0) tint.multiplyScalar(0.85);
        const k = point(u, 0, v, 0, 1, 0, tint);
        if (i && j) {
          // Cross the corner on the shallower diagonal to avoid a diagonal
          // streak of contact shade reaching out across the aisle.
          const a = k - cols - 2,
            b = k - 1,
            c = k - cols - 1;
          if (Math.abs(light[a] - light[k]) > Math.abs(light[b] - light[c])) quad(b, k, c, a);
          else quad(a, b, k, c);
        }
      }
    finish(1);
  };
}

// A folded blade opens from the shaded crown, then bends back at the tip.
export function sprig(scene, x, y, z, seed) {
  const { point, quad, finish } = surface(scene, x, y, z);
  const root = new Color(0x335845),
    tip = new Color(0xb2c574);
  for (let i = 0; i < 7; i++) {
    const angle = seed + 2.4 * i,
      u = Math.cos(angle),
      v = Math.sin(angle);
    const reach = 0.36 - i * 0.032,
      height = 0.19 + i * 0.048;
    const leaf = new Color([0x59915f, 0x82a855, 0x509072][i % 3]);
    function blade(t, h, w, ridge, color) {
      return point(
        u * reach * t - v * w,
        h * height + ridge,
        v * reach * t + u * w,
        -0.52 * u - v * w * 4,
        0.8,
        -0.52 * v + u * w * 4,
        color,
      );
    }
    const foot = blade(0, 0, 0, 0, root);
    const a = blade(0.44, 0.73, -0.1, 0, leaf);
    const mid = blade(0.48, 0.78, 0, 0.027, leaf.clone().lerp(tip, 0.38));
    const b = blade(0.44, 0.73, 0.1, 0, leaf);
    const end = blade(1, 1, 0, 0, leaf.clone().lerp(tip, 0.58));
    quad(mid, end, a, foot);
    quad(mid, foot, b, end);
  }
  finish();
  if (seed % 3) sculpt(scene, new DodecahedronGeometry(0.068), 0xca7355, x + 0.1, y + 0.37, z + 0.11);
}
