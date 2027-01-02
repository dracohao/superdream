import { BufferGeometry, Float32BufferAttribute, Color } from "three";

function surface(xyz, rgb, indices, normals) {
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(xyz, 3));
  g.setAttribute("color", new Float32BufferAttribute(rgb, 3));
  g.setIndex(indices);
  if (normals) g.setAttribute("normal", new Float32BufferAttribute(normals, 3));
  else g.computeVertexNormals();
  return g;
}

// Sweep a rounded section up through the foot, shoulder and rolled edge.
// Keep dimensions in world units so long counters don't stretch the radius.
export function mill(part) {
  const stock = new Map();
  return function piece(name, color, x, y, z, w, h, d, radius = 0.09, taper = 0) {
    const r = Math.min(radius, w * 0.47, d * 0.47),
      e = Math.min(r * 0.6, h * 0.32);
    const key = [w, h, d, r, taper].join();
    if (!stock.has(key)) {
      const pos = [],
        rgb = [],
        ns = [],
        ids = [];
      const steps = r > 0.13 ? 3 : r > 0.055 ? 2 : 1,
        n = 4 * (steps + 1);
      function ring(level, inset, angle, tone) {
        const start = pos.length / 3;
        for (let i = 0; i < n; i++) {
          const corner = Math.floor(i / (steps + 1));
          const a = ((corner + (i % (steps + 1)) / steps) * Math.PI) / 2;
          const u = Math.cos(a),
            v = Math.sin(a);
          const dx = (w / 2 - r) * (corner === 0 || corner === 3 ? 1 : -1);
          const dz = (d / 2 - r) * (corner < 2 ? 1 : -1);
          const scale = 1 - (taper * level) / h;
          pos.push((dx + (r - inset) * u) * scale, level, (dz + (r - inset) * v) * scale);
          ns.push(u * Math.cos(angle), Math.sin(angle), v * Math.cos(angle));
          rgb.push(tone, tone * 0.88 + 0.12, tone * 0.74 + 0.26);
          const j = start + i,
            k = start + ((i + 1) % n);
          if (start) ids.push(j - n, j, k, k, k - n, j - n);
        }
      }
      ring(0, 0, 0, 0.51);
      ring(h - e, 0, 0, 0.86);
      if (r > 0.055) ring(h - e * 0.24, e * 0.26, 0.8, 1.03);
      ring(h, e, Math.PI / 2, 0.98);
      const top = pos.length / 3 - n;
      for (let i = 1; i < n - 1; i++) ids.push(top, top + i + 1, top + i);
      stock.set(key, surface(pos, rgb, ids, ns));
    }
    return part(name, stock.get(key), color, x, y, z, 1, 1, 1);
  };
}

// A continuous light field sampled on both sides of every batch cut.
// Narrow joins are painted into the walking surface, never floating decals.
export function paving(width, height, solids, wood, water, window) {
  const shade = new Map();
  function light(x, z) {
    const key = x + "," + z;
    if (shade.has(key)) return shade.get(key);
    let distance = Math.min(x + 0.5, width - 0.5 - x, z + 0.5, height - 0.5 - z);
    for (let j = Math.max(0, Math.floor(z) - 1); j <= Math.min(height - 1, z + 1.5); j++)
      for (let i = Math.max(0, Math.floor(x) - 1); i <= Math.min(width - 1, x + 1.5); i++) {
        const kind = solids[j * width + i];
        if (!kind) continue;
        const edge = kind === "marker" ? 0.39 : 0.48;
        const gap = kind === "rail" ? 0.31 : 0;
        distance = Math.min(
          distance,
          gap + Math.hypot(Math.max(0, Math.abs(i - x) - edge), Math.max(0, Math.abs(j - z) - edge)),
        );
      }
    const sun = window
      ? Math.exp(-(((x - window.x - 0.48 * z) / 1.5) ** 2 + ((z - window.z - 2.4) / 2) ** 2))
      : 0.45 + 0.32 * Math.sin(0.72 * x - 0.38 * z) + 0.18 * Math.cos(0.88 * z);
    const value = new Color(1, 1, 1)
      .setRGB(0.88 + 0.42 * sun, 0.89 + 0.29 * sun, 0.93 + 0.1 * sun)
      .lerp(new Color(0.42, 0.52, 0.66), 0.91 * Math.exp(-distance * 3.6));
    shade.set(key, value);
    return value;
  }
  return function floor(color, x, z, w, d) {
    const pos = [],
      rgb = [],
      ids = [],
      sea = water.has(color),
      boards = wood && !sea;
    const row = boards ? 0.5 : 1,
      left = x - w / 2,
      back = z - d / 2;
    for (let j = 0; j < d / row; j++) {
      const north = back + j * row,
        course = (north + 0.5) / row;
      const points = [];
      for (let i = 0; i <= w * 2; i++) {
        const u = left + i * 0.5;
        const join = !sea && (boards ? (u + 0.5 + 1.5 * course) % 4 === 0 : (u + 0.5 + course) % 2 === 0);
        if (join && i) points.push([u - 0.022, 1]);
        points.push([u, join ? (boards ? 0.73 : 0.91) : 1]);
        if (join && i < w * 2) points.push([u + 0.022, 1]);
      }
      const rows = boards
        ? [
            [0, 0.76],
            [0.022, 1.02],
            [0.477, 0.98],
            [0.5, 0.76],
          ]
        : sea
          ? [
              [0, 1],
              [0.25, 1],
              [0.5, 1],
              [0.75, 1],
              [1, 1],
            ]
          : [
              [0, 0.92],
              [0.025, 1],
              [0.5, 1],
              [0.975, 1],
              [1, 0.92],
            ];
      for (const [v, t] of rows)
        for (let i = 0; i < points.length; i++) {
          const [u, k] = points[i],
            a = pos.length / 3,
            m = points.length,
            b = north + v;
          const c = light(u, b);
          let tone = t * k;
          if (boards) tone *= 1 + 0.04 * Math.sin(course * 5.5 + u * 0.9);
          if (sea) {
            const swell = Math.sin(5 * b + Math.sin(2 * u + b));
            tone *= 1 + 0.13 * swell + 0.07 * Math.cos(9 * b + u) + 0.24 * Math.max(0, swell) ** 8;
          }
          pos.push((u - x) / w, 0, (b - z) / d);
          rgb.push(c.r * tone, c.g * tone, c.b * tone);
          if (i && v) ids.push(a - m - 1, a - 1, a, a - m - 1, a, a - m);
        }
    }
    return surface(pos, rgb, ids);
  };
}

// Continuous basalt shelves. Only the exposed sides turn down to the floor.
// Sample a shared irregular lattice across cell boundaries, including corners.
export function escarpment(width, solids) {
  const pos = [],
    rgb = [],
    ids = [],
    shared = new Map();
  const rock = (x, z) => x >= 0 && x < width && solids[z * width + x] === "rock";
  function point(i, j) {
    const key = i + "," + j;
    if (shared.has(key)) return shared.get(key);
    const a = i / 4,
      b = j / 4;
    const rim = ![-0.01, 0.01].every((u) =>
      [-0.01, 0.01].every((v) => rock(Math.floor(a + u), Math.floor(b + v))),
    );
    const x = a - 0.5 + (i % 4 ? 0.082 * Math.sin(4 * i + j * 7) : 0);
    const z = b - 0.5 + (j % 4 ? 0.077 * Math.cos(7 * i - j * 3) : 0);
    const roll = Math.sin(x * 2.8 + Math.sin(z * 3)) * 0.45 + Math.cos(z * 2.3 - 0.7 * x) * 0.55;
    const seam = Math.abs(Math.sin(0.68 * x + 1.26 * z + 0.46 * roll));
    const rise = Math.min(1, seam * 1.62);
    const y = rim ? 0.18 + 0.085 * roll : 0.47 + 0.22 * roll + 0.28 * rise;
    const v = pos.length / 3,
      t = 0.24 + y * 0.79 + 0.12 * rise;
    pos.push(x, y, z);
    rgb.push(t, t * 0.89 + 0.08, t * 0.73 + 0.21);
    shared.set(key, v);
    return v;
  }
  function side(a, b) {
    const k = pos.length / 3;
    for (const v of [a, b]) {
      pos.push(pos[v * 3], 0, pos[v * 3 + 2]);
      rgb.push(0.29, 0.32, 0.45);
    }
    ids.push(a, b, k, k, b, k + 1);
  }
  const faces = new Map();
  solids.forEach((kind, n) => {
    if (kind !== "rock") return;
    const start = ids.length;
    const x = n % width,
      z = Math.floor(n / width);
    for (let i = x * 4; i < x * 4 + 4; i++)
      for (let j = z * 4; j < z * 4 + 4; j++) {
        const a = point(i, j),
          b = point(i, j + 1),
          c = point(i + 1, j + 1),
          d = point(i + 1, j);
        if ((i + j) % 2) ids.push(a, b, c, a, c, d);
        else ids.push(a, b, d, d, b, c);
        if (i % 4 === 0 && !rock(x - 1, z)) side(b, a);
        if (i % 4 === 3 && !rock(x + 1, z)) side(d, c);
        if (j % 4 === 0 && !rock(x, z - 1)) side(a, d);
        if (j % 4 === 3 && !rock(x, z + 1)) side(c, b);
      }
    faces.set(n, ids.slice(start));
  });
  // Compute normals on the continuous surface before cutting out the
  // occupied rectangles. This also keeps bounds clear of actors and exits.
  const normals = surface(pos, rgb, ids).attributes.normal.array;
  return (left, back, w, d) => {
    const points = [],
      colors = [],
      ns = [],
      triangles = [],
      seen = new Map();
    for (let z = back; z < back + d; z++)
      for (let x = left; x < left + w; x++) {
        for (const i of faces.get(z * width + x)) {
          if (!seen.has(i)) {
            seen.set(i, points.length / 3);
            points.push(...pos.slice(i * 3, i * 3 + 3));
            colors.push(...rgb.slice(i * 3, i * 3 + 3));
            ns.push(...normals.subarray(i * 3, i * 3 + 3));
          }
          triangles.push(seen.get(i));
        }
      }
    return surface(points, colors, triangles, ns);
  };
}
