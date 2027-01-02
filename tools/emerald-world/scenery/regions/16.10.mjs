// Ever Grande • the antechamber above the falls
import center from "./center.mjs";
import interiorKit from "../interiorKit.mjs";

export const name = "Ever Grande City · Pokémon League 1F";
export const indoor = true;
// Nurse, Mart employee and the two door guards. Keep both guard lanes open.
export const actors = { 1: 4, 2: 8, 3: 2, 4: 2 };

export default function league({ T, root, map, random }) {
  const { PI, sin, cos, sqrt, atan2, hypot, min, max, abs, exp } = Math;
  const tau = 2 * PI,
    half = PI / 2,
    sides = [-1, 1];
  const pick = (a) => a[Math.floor(random() * a.length)];
  const jitter = (n) => n * (2 * random() - 1);
  const { width, height, warps } = map,
    south = height - 0.5,
    mid = (width - 1) / 2;
  const axis = (z) => warps.filter((w) => w.z === z).reduce((sum, w) => sum + w.x, 0) / 2;
  const gate = axis(1),
    exit = axis(height - 1),
    stairs = warps.find((w) => w.to === "16.14");
  const ink = 0x19243b,
    indigo = 0x323853,
    grape = 0x4c2737,
    wood = 0x753533;
  const cedar = 0xb4552c,
    copper = 0xc5722c,
    bronze = 0x995025,
    gold = 0xffb637;
  const glint = 0xffdf80,
    cream = 0xffebbd,
    alabaster = 0xfff7df,
    sand = 0xe3a367;
  const petrol = 0x113b4a,
    pine = 0x13575a,
    jade = 0x16877c,
    mint = 0x50d8b3;
  const ice = 0xb3fff0,
    claret = 0x872040,
    silk = 0xc92241,
    vermilion = 0xf04c32;
  const tangerine = 0xff843f,
    blue = 0x245998,
    azure = 0x2aaae0,
    silver = 0xabcfcb;

  // Bake the mouldings, upholstery and inlays into indexed meshes by bay.
  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.71 });
  const palette = new Map();
  function dye(c) {
    if (c.isColor) return c;
    if (!palette.has(c)) palette.set(c, new T.Color(c));
    return palette.get(c);
  }
  const tint = (c, k) => dye(c).clone().multiplyScalar(k);
  const mix = (a, b, f) => dye(a).clone().lerp(dye(b), f);
  const xyz = [],
    rgb = [],
    normals = [],
    ids = [];
  const p = new T.Vector3(),
    n = new T.Vector3();
  let frame = new T.Matrix4();
  function at(x, y, z, draw, yaw = 0, pitch = 0, roll = 0, size = 1) {
    const prev = frame;
    frame = prev.clone().multiply(
      new T.Matrix4()
        .makeRotationFromEuler(new T.Euler(pitch, yaw, roll, "YXZ"))
        .scale(p.setScalar(size))
        .setPosition(x, y, z),
    );
    draw();
    frame = prev;
  }
  // Lay a front-facing ornament down with its crown pointing north.
  const flat = (x, y, z, draw, yaw = 0) => at(x, y, z, draw, yaw, -half);
  function point(c, x, y, z, nx, ny, nz, light = 1) {
    p.set(x, y, z).applyMatrix4(frame);
    n.set(nx, ny, nz).transformDirection(frame);
    const color = dye(c);
    const shine =
      c === gold || c === bronze || c === copper || c === glint
        ? 0.46 * max(0, 0.52 * n.x + 0.69 * n.y + 0.5 * n.z) ** 17
        : 0;
    const a = light * (0.95 + 0.05 * n.y + 0.025 * n.z);
    rgb.push(color.r * a + shine, color.g * a + 0.78 * shine, color.b * a + 0.43 * shine);
    normals.push(n.x, n.y, n.z);
    return xyz.push(p.x, p.y, p.z) / 3 - 1;
  }
  function finish(label) {
    const g = new T.BufferGeometry();
    for (const [key, values] of Object.entries({ position: xyz, color: rgb, normal: normals }))
      g.setAttribute(key, new T.Float32BufferAttribute(values, 3));
    g.setIndex(ids);
    const mesh = new T.Mesh(g, material);
    mesh.name = label;
    mesh.castShadow = mesh.receiveShadow = true;
    root.add(mesh);
    xyz.length = rgb.length = normals.length = ids.length = 0;
  }
  const quad = (a, b, c, d) => ids.push(a, b, c, a, c, d);
  function connect(a, b, count) {
    for (let i = 0; i < count; i++) {
      const j = (i + 1) % count;
      quad(a + i, a + j, b + j, b + i);
    }
  }
  function cap(first, count, center, down = false) {
    for (let i = 0; i < count; i++) {
      const a = first + i,
        b = first + ((i + 1) % count);
      ids.push(center, down ? b : a, down ? a : b);
    }
  }
  // Each row describes the radius, height, pigment and light along a turned piece.
  function lathe(x, y, z, rows, count = 12, depth = 1) {
    let last;
    for (let j = 0; j < rows.length; j++) {
      const [r, h, c, k = 1] = rows[j],
        start = xyz.length / 3;
      const [r0, h0] = rows[max(j - 1, 0)],
        [r1, h1] = rows[min(j + 1, rows.length - 1)];
      if (r === 0) point(c, x, y + h, z, 0, j ? 1 : -1, 0, k);
      else
        for (let i = 0; i < count; i++) {
          const u = sin((tau * i) / count),
            v = cos((tau * i) / count);
          point(c, x + r * u, y + h, z + r * depth * v, u * (h1 - h0), r0 - r1, (v * (h1 - h0)) / depth, k);
        }
      if (j) {
        if (r === 0) cap(last, count, start);
        else if (!r0) cap(start, count, last, true);
        else connect(last, start, count);
      }
      last = start;
    }
  }
  function bead(c, x, y, z, r, h = r, depth = r, count = 8) {
    lathe(
      x,
      y,
      z,
      [
        [0, -h, c, 0.53],
        [0.78 * r, -0.63 * h, c, 0.77],
        [r, 0, c],
        [0.78 * r, 0.63 * h, c, 1.12],
        [0, h, c, 1.22],
      ],
      count,
      depth / r,
    );
  }
  function slab(c, x, y, z, w, h, d, r = 0.055, bevel = 0.023) {
    r = min(r, w * 0.49, d * 0.49);
    const b = min(bevel, h * 0.42, r * 0.82);
    const steps = r > 0.48 ? 5 : r > 0.13 ? 3 : 1;
    const size = 4 * (steps + 1);
    function loop(v, inset, up, k) {
      const start = xyz.length / 3;
      for (let i = 0; i < 4; i++) {
        const u = (i < 2 ? 1 : -1) * (w / 2 - r),
          t = (i % 3 === 0 ? 1 : -1) * (d / 2 - r);
        for (let j = 0; j <= steps; j++) {
          const a = half * (i + j / steps),
            s = sin(a),
            q = cos(a);
          point(c, x + u + s * (r - inset), y + v, z + t + q * (r - inset), up ? 0 : s, up, up ? 0 : q, k);
        }
      }
      return start;
    }
    const bottom = loop(-h / 2, b, -1, 0.58),
      foot = loop(-h / 2 + b, 0, 0, 0.72);
    const rim = loop(h / 2 - b, 0, 0, 1),
      top = loop(h / 2, b, 1, 1.07);
    connect(bottom, foot, size);
    connect(foot, rim, size);
    connect(rim, top, size);
    cap(top, size, point(c, x, y + h / 2, z, 0, 1, 0, 1.04));
    cap(bottom, size, point(c, x, y - h / 2, z, 0, -1, 0, 0.6), true);
  }
  const plaque = (c, x, y, z, w, h, d, r) => at(x, y, z, () => slab(c, 0, 0, 0, w, d, h, r), 0, half);

  // Convex marquetry, gilt strokes and annular bands in the local XY plane.
  function leaf(c, z, outline, k = 1) {
    const base = xyz.length / 3;
    let area = 0;
    for (let i = 0; i < outline.length; i++) {
      const [x, y, light = k] = outline[i],
        q = outline[(i + 1) % outline.length];
      area += x * q[1] - y * q[0];
      point(c, x, y, z, 0, 0, 1, light);
    }
    for (let i = 2; i < outline.length; i++)
      ids.push(base, base + i - (area > 0 ? 1 : 0), base + i - (area > 0 ? 0 : 1));
  }
  function rect(c, x, y, z, w, h, k = 1) {
    leaf(c, z, [
      [x - w / 2, y - h / 2, k],
      [x + w / 2, y - h / 2, k],
      [x + w / 2, y + h / 2],
      [x - w / 2, y + h / 2],
    ]);
  }
  function line(c, z, x, y, u, v, w) {
    const f = w / (2 * hypot(u - x, v - y)),
      dx = (v - y) * f,
      dy = (x - u) * f;
    leaf(c, z, [
      [x + dx, y + dy],
      [u + dx, v + dy],
      [u - dx, v - dy],
      [x - dx, y - dy],
    ]);
  }
  function arc(c, x, y, z, r, R, start = 0, end = tau, count = 32, k = 0.87) {
    let prev;
    const center = r ? null : point(c, x, y, z, 0, 0, 1, 1.16);
    for (let i = 0; i <= count; i++) {
      const a = start + ((end - start) * i) / count,
        u = cos(a),
        v = sin(a);
      const j = point(c, x + R * u, y + R * v, z, 0, 0, 1, k + 0.13 * (v + 1));
      if (r) point(c, x + r * u, y + r * v, z, 0, 0, 1, 0.84);
      if (i && r) quad(prev, j, j + 1, prev + 1);
      else if (i) ids.push(center, prev, j);
      prev = j;
    }
  }
  function jewel(c, x, y, z, w, h, rise = 0.006) {
    const mid = point(c, x, y, z + rise, 0, 0, 1, 1.38);
    for (const [u, v, k] of [
      [w, 0, 1.1],
      [0, h, 1.24],
      [-w, 0, 0.73],
      [0, -h, 0.42],
    ])
      point(c, x + u, y + v, z, (u / w) * 0.3, (v / h) * 0.3, 1, k);
    cap(mid + 1, 4, mid);
  }
  function ray(c, x, y, z, a, len, w) {
    const u = cos(a),
      v = sin(a),
      m = len * 0.44;
    leaf(c, z, [
      [x, y, 0.59],
      [x + m * u - w * v, y + m * v + w * u, 1.29],
      [x + len * u, y + len * v],
      [x + m * u + w * v, y + m * v - w * u, 0.73],
    ]);
  }
  // Gilded type is part of the signs, including the little stair marker.
  const letters = {
    A: ["0059a0", "2383"],
    H: ["0009", "a0a9", "05a5"],
    E: ["a90900a0", "0585"],
    L: ["0900a0"],
    M: ["000955a9a0"],
    R: ["000989a8a68404", "54a0"],
    T: ["09a9", "5950"],
    P: ["000989a8a58505"],
    C: ["a829080120a1"],
    O: ["2080a2a78929070220"],
    K: ["0009", "a905a0"],
    N: ["0009a0a9"],
    U: ["09022080a2a9"],
    G: ["a7892907022080a2a454"],
  };
  function label(text, x, y, z, h, color = alabaster) {
    const w = h * 0.72;
    for (let j = 0; j < text.length; j++) {
      const left = x + (j - (text.length - 1) / 2) * h - w / 2;
      for (const path of letters[text[j]]) {
        const pts = path
          .split("")
          .map((ch, i) => (i % 2 ? y + (ch / 9 - 0.5) * h : left + (parseInt(ch, 16) * w) / 10));
        for (let i = 2; i < pts.length; i += 2)
          line(color, z, pts[i - 2], pts[i - 1], pts[i], pts[i + 1], h * 0.142);
        for (let i = 0; i < pts.length; i += 2)
          arc(color, pts[i], pts[i + 1], z + 0.0018, 0, h * 0.071, 0, tau, 6);
      }
    }
  }

  // A closed plan made from right-angled corners [x, z, radius]. Offsetting
  // the plan row by row gives curved counters, plinths and tables one
  // continuous moulding, inside corners included.
  function moulding(corners, rows, crown = true, bend = 5) {
    const m = corners.length;
    const plan = (inset) =>
      corners.flatMap(([x, z, r], i) => {
        const [a, b] = corners[(i + m - 1) % m],
          [c, d] = corners[(i + 1) % m];
        const back = [Math.sign(a - x), Math.sign(b - z)],
          next = [Math.sign(c - x), Math.sign(d - z)];
        // The interior lies to the left of travel, seen from above.
        const convex = back[0] * next[1] - back[1] * next[0] > 0;
        const side = convex ? 1 : -1,
          R = max(0.004, r - side * inset);
        const u = x + side * inset * (back[0] + next[0]) + R * (back[0] + next[0]);
        const v = z + side * inset * (back[1] + next[1]) + R * (back[1] + next[1]);
        return Array.from({ length: bend + 1 }, (_, j) => {
          const q = cos((half * j) / bend),
            s = sin((half * j) / bend);
          const nx = -(q * next[0] + s * back[0]),
            nz = -(q * next[1] + s * back[1]);
          return [u + R * nx, v + R * nz, side * nx, side * nz];
        });
      });
    let last, ring;
    const count = m * (bend + 1);
    for (const [j, [y, inset, c, k = 1]] of rows.entries()) {
      const [y0, i0] = rows[max(0, j - 1)],
        [y1, i1] = rows[min(rows.length - 1, j + 1)];
      const slope = hypot(y1 - y0, i1 - i0) || 1;
      ring = plan(inset);
      const start = xyz.length / 3;
      for (const [x, z, nx, nz] of ring)
        point(c, x, y, z, (nx * (y1 - y0)) / slope, (i1 - i0) / slope, (nz * (y1 - y0)) / slope, k);
      if (j) connect(last, start, count);
      last = start;
    }
    if (!crown) return;
    const [y, , c, k = 1] = rows.at(-1),
      start = xyz.length / 3;
    for (const [x, z] of ring) point(c, x, y, z, 0, 1, 0, k * 1.04);
    for (const [a, b, d] of T.ShapeUtils.triangulateShape(
      ring.map(([x, z]) => new T.Vector2(x, z)),
      [],
    ))
      ids.push(start + a, start + d, start + b);
  }
  const box = (x0, x1, z0, z1, r) => [
    [x1, z1, r],
    [x1, z0, r],
    [x0, z0, r],
    [x0, z1, r],
  ];
  // An open swept surface. sample returns [x, y, z, pigment, light].
  function sheet(cols, rows, sample) {
    const base = xyz.length / 3,
      wide = cols + 1;
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++) {
        const u = i / cols,
          v = j / rows,
          e = 0.004;
        const [x, y, z, c, k = 1] = sample(u, v);
        const a = sample(u + e, v),
          b = sample(u, v + e);
        const s = [a[0] - x, a[1] - y, a[2] - z],
          t = [b[0] - x, b[1] - y, b[2] - z];
        const nx = s[1] * t[2] - s[2] * t[1],
          ny = s[2] * t[0] - s[0] * t[2],
          nz = s[0] * t[1] - s[1] * t[0];
        const f = 1 / (hypot(nx, ny, nz) || 1);
        point(c, x, y, z, nx * f, ny * f, nz * f, k);
        if (i && j) {
          const q = base + j * wide + i;
          quad(q - wide - 1, q - wide, q, q - 1);
        }
      }
  }
  function cut(c, z, outline, k = 1) {
    const base = xyz.length / 3;
    for (const [x, y] of outline) point(c, x, y, z, 0, 0, 1, k);
    for (const f of T.ShapeUtils.triangulateShape(
      outline.map(([x, y]) => new T.Vector2(x, y)),
      [],
    ))
      ids.push(...f.map((i) => base + i));
  }
  function tube(c, r, path, steps = 14, slices = 7) {
    const curve = new T.CatmullRomCurve3(path.map((a) => new T.Vector3(...a)));
    const g = new T.TubeGeometry(curve, steps, r, slices),
      base = xyz.length / 3;
    const a = g.attributes.position,
      b = g.attributes.normal;
    for (let i = 0; i < a.count; i++)
      point(c, a.getX(i), a.getY(i), a.getZ(i), b.getX(i), b.getY(i), b.getZ(i), 0.94 + 0.14 * b.getY(i));
    for (const i of g.index.array) ids.push(base + i);
    g.dispose();
  }
  // Faceted finials and matching sunburst inlays.
  function ball(x, y, z, r, top = vermilion, tilt = 0.42) {
    at(
      x,
      y,
      z,
      () =>
        lathe(
          0,
          0,
          0,
          [
            [0, -1, gold],
            [0.93, -0.17, top],
            [0.77, 0.24, top],
            [0, 1, gold],
          ],
          8,
        ),
      0,
      tilt,
      0,
      r,
    );
  }
  function seal(x, y, z, r, top = vermilion, foot = alabaster, count = 40) {
    arc(gold, x, y, z, 0, r, 0, tau, count);
    arc(ink, x, y, z + 0.004, 0, r * 0.93, 0, tau, count);
    for (let j = 0; j < 8; j++)
      arc(j % 2 ? top : foot, x, y, z + 0.01, r * 0.25, r * 0.86, (j * tau) / 8, (j * tau) / 8 + 0.61, 6);
  }
  // LIGHT. Contact shade follows the real collision layout; the insignia
  // washes the surrounding stone with a soft sea-green halo.
  const hub = { x: gate, z: 6.5, r: 2.42 };
  function shade(x, z) {
    let d = min(x + 0.5, width - 0.5 - x);
    for (let i = Math.round(x) - 1; i <= Math.round(x) + 1; i++)
      for (let j = Math.round(z) - 1; j <= Math.round(z) + 1; j++)
        if (i >= 0 && j >= 0 && i < width && j < height && map.solid(i, j) && j < 11)
          d = min(d, hypot(max(0, abs(x - i) - 0.4), max(0, abs(z - j) - 0.4)));
    return (
      1 - 0.43 * exp(-3.7 * max(0, d)) - 0.13 * exp(-1.4 * max(0, z - 1.5)) + 0.05 * sin(x * 0.9 - z * 1.3)
    );
  }

  function foundation() {
    const x0 = -1.2,
      x1 = width + 0.2,
      z0 = -1.1,
      z1 = south + 0.62;
    for (const [top, foot, grow, c, r] of [
      [-0.012, -0.13, 0.06, alabaster, 0.42],
      [-0.13, -0.2, -0.03, gold, 0.4],
      [-0.2, -0.42, -0.07, petrol, 0.38],
      [-0.42, -0.5, 0.03, copper, 0.42],
      [-0.5, -1.52, -0.16, 0xe8c79a, 0.34],
      [-1.52, -1.66, 0.02, bronze, 0.42],
      [-1.66, -2.06, 0.14, indigo, 0.5],
      [-2.06, -2.5, 0.3, ink, 0.6],
    ])
      moulding(box(x0 - grow, x1 + grow, z0 - grow, z1 + grow, r), [
        [foot, 0.03, c, 0.5],
        [foot + 0.025, 0, c, 0.72],
        [top - 0.03, 0, c, 1],
        [top, 0.03, c, 1.12],
      ]);
    finish("Terrace • marble courses and copper drip");
    // A blind arcade under the terrace, with rain-lit crystal in each bay.
    const front = z1 - 0.16;
    for (let x = 0.2; x < width - 0.6; x += 1.62) {
      if (abs(x - exit) < 2.15) continue;
      at(x, -1, front, () => {
        plaque(sand, 0, -0.02, 0.005, 1.24, 0.94, 0.05, 0.08);
        rect(petrol, 0, -0.12, 0.034, 0.78, 0.62, 0.55);
        arc(petrol, 0, 0.16, 0.034, 0, 0.39, 0, PI, 16, 0.55);
        arc(gold, 0, 0.16, 0.05, 0.39, 0.45, 0, PI, 18);
        for (const s of sides) {
          rect(gold, s * 0.42, -0.135, 0.05, 0.06, 0.6, 0.8);
          jewel(copper, s * 0.53, 0.3, 0.036, 0.05, 0.07);
        }
        for (const [dx, h, a] of [
          [-0.14, 0.34, 0.25],
          [0.02, 0.55, 0],
          [0.17, 0.28, -0.3],
        ])
          at(
            dx,
            -0.4,
            0.05,
            () =>
              leaf(tint(azure, 1.3), 0, [
                [-0.055, 0, 0.5],
                [0.055, 0, 0.7],
                [0.075, h * 0.6, 1.4],
                [0, h, 2.1],
                [-0.075, h * 0.6, 1],
              ]),
            0,
            0,
            a,
          );
      });
    }
    for (let x = -0.6; x < width - 0.3; x += 0.54)
      at(x, -0.31, z1 - 0.06 + 0.13 - 0.04, () => jewel(mint, 0, 0, 0.045, 0.06, 0.06));
    finish("Terrace • blind arcade and rain crystal");
  }

  function floor() {
    const step = 1 / 6,
      seen = new Map(),
      base = [cream, 0xf3cfa4];
    const slabs = new Map();
    function pigment(a, b) {
      const key = a + "," + b;
      if (!slabs.has(key))
        slabs.set(key, mix(base[(a + b) & 1], pick([alabaster, 0xe9b98c, 0xffe2b4]), 0.1 + 0.26 * random()));
      return slabs.get(key);
    }
    // Reflected sky from the open terrace breaks across the marble.
    // Keep the veining in the same light as its parent stone.
    function marble(c, x, z) {
      const drift = x + 0.62 * z + 0.25 * sin(z * 1.6 + x);
      const sun = exp(-(((drift - 10) / 1.45) ** 2)) + 0.7 * exp(-(((drift - 17) / 2) ** 2));
      const spill = exp(-((x - gate) ** 2 * 0.35 + (z - 1.4) ** 2 * 0.55));
      const cool = mix(c, 0x809cc0, 0.34 - 0.28 * sun);
      return mix(cool, ice, 0.54 * spill).multiplyScalar(shade(x, z) * (0.86 + 0.32 * sun + 0.34 * spill));
    }
    function corner(i, j, a, b) {
      const key = [i, j, a, b].join();
      if (seen.has(key)) return seen.get(key);
      const x = i * step - 0.5,
        z = j * step + 1.5 - 2;
      const d = hypot(x - hub.x, z - hub.z) - hub.r;
      const halo = 0.7 * exp(-1.7 * max(0, d));
      const c = marble(mix(pigment(a, b), mint, halo * 0.5), x, z).multiplyScalar(1 + halo * 0.25);
      const k = point(c, x, 0, z, 0, 1, 0);
      seen.set(key, k);
      return k;
    }
    // Lozenges are 2 tiles across. Their joints run on the diagonals of the
    // shading grid, so every edge is exact at any subdivision.
    for (let j = 0; j < 12 / step; j++)
      for (let i = 0; i < width / step; i++) {
        const x = i * step - 0.5,
          z = j * step - 0.5;
        const s = x + z + step,
          t = x - z;
        const anti = abs(s / 2 - Math.round(s / 2)) < 1e-4;
        const at3 = (pts, u, v) => {
          const a = Math.floor((u + v) / 2),
            b = Math.floor((u - v) / 2);
          ids.push(...pts.map(([p, q]) => corner(i + p, j + q, a, b)));
        };
        const e = step / 3;
        if (anti) {
          at3(
            [
              [0, 0],
              [0, 1],
              [1, 0],
            ],
            x + e,
            z + e,
          );
          at3(
            [
              [1, 0],
              [0, 1],
              [1, 1],
            ],
            x + 2 * e,
            z + 2 * e,
          );
        } else {
          at3(
            [
              [0, 0],
              [0, 1],
              [1, 1],
            ],
            x + e,
            z + 2 * e,
          );
          at3(
            [
              [0, 0],
              [1, 1],
              [1, 0],
            ],
            x + 2 * e,
            z + e,
          );
        }
      }
    finish("Marble • warm lozenges and sea-green reflections");
    // Veins, pale joints and enamel keys.
    const inside = (x, z) => x > -0.46 && x < width - 0.54 && z > -0.4 && z < south - 0.04;
    flat(0, 0.003, 0, () => {
      for (const key of slabs.keys()) {
        const [a, b] = key.split(",").map(Number);
        const cx = a + b + 1,
          cz = a - b;
        for (let k = 0; k < 3; k++) {
          let u = 1.8 * random() - 0.9,
            v = -0.96,
            w = 0.012 + 0.02 * random();
          const c = mix(pigment(a, b), pick([0xb26e54, 0xd49a63, 0x8f8a80]), 0.3 + 0.25 * random());
          const lean = jitter(0.55);
          for (let n = 0; n < 7; n++) {
            const p = max(-0.96, min(0.96, u + lean * 0.28 + jitter(0.13))),
              q = v + 0.274;
            const x = cx + (u + v) / 2,
              z = cz + (u - v) / 2,
              X = cx + (p + q) / 2,
              Z = cz + (p - q) / 2;
            if (inside(x, z) && inside(X, Z)) line(marble(c, x, z), 0, x, -z, X, -Z, w * (1 - 0.1 * n));
            u = p;
            v = q;
          }
        }
      }
      for (let s = -20; s < 34; s += 2)
        for (let x = -0.5; x < width - 0.5; x += 0.5) {
          for (const sign of sides) {
            const z = sign > 0 ? s - x : x - s,
              Z = z - sign * 0.5;
            if (inside(x + 0.02, z) && inside(x + 0.48, Z))
              line(tint(0xbd7d55, shade(x, z)), 0.002, x, -z, x + 0.5, -Z, 0.018);
          }
        }
      for (let x = 0; x < width; x++)
        for (let z = 0; z < height; z++) {
          if ((x + z) % 2 || !inside(x, z)) continue;
          const k = shade(x, z);
          jewel(tint(copper, k), x, -z, 0.004, 0.135, 0.135, 0.001);
          jewel(tint(x & 1 ? pine : claret, k), x, -z, 0.008, 0.1, 0.1, 0.001);
        }
    });
    finish("Marble • veins, joints and enamel keys");
    // The perimeter band stops at the escalator comb and the entrance.
    flat(0, 0.013, 0, () => {
      const band = (x0, z0, x1, z1) => {
        const n = max(1, Math.round(hypot(x1 - x0, z1 - z0) / 0.5)),
          along = x1 !== x0;
        for (let i = 0; i < n; i++) {
          const x = x0 + ((x1 - x0) * (i + 0.5)) / n,
            z = z0 + ((z1 - z0) * (i + 0.5)) / n;
          const l = hypot(x1 - x0, z1 - z0) / n,
            k = shade(x, z);
          const put = (c, y, w, d) => rect(tint(c, k), x, -z, y, along ? l : w, along ? w : l, 1);
          put(gold, 0, 0.37);
          put(petrol, 0.003, 0.32);
          jewel(tint(glint, k), x, -z, 0.006, 0.1, 0.1, 0.001);
          for (const s of sides)
            jewel(
              tint(jade, k),
              x + (along ? s * 0.17 : 0),
              -z + (along ? 0 : s * 0.17),
              0.006,
              0.045,
              0.045,
              0.001,
            );
        }
      };
      band(-0.27, 3.9, -0.27, 6.1);
      band(-0.27, 7.9, -0.27, 11.45);
      band(width - 0.73, 3.9, width - 0.73, 11.45);
      band(-0.05, south - 0.23, exit - 1.2, south - 0.23);
      band(exit + 1.2, south - 0.23, width - 0.95, south - 0.23);
    });
    finish("Marble • petrol frieze");
  }

  function carpet() {
    const run = (z0, z1, open) =>
      flat(gate, 0.017, 0, () => {
        const w = 1.94,
          n = Math.ceil((z1 - z0) / 0.22);
        const sheen = (z) => shade(gate, z) * (0.76 + 0.43 * exp(-(((z - z0 - 0.56) / 0.64) ** 2)));
        const put = (c, x, W, y) => {
          for (let i = 0; i < n; i++) {
            const a = z0 + ((z1 - z0) * i) / n,
              b = z0 + ((z1 - z0) * (i + 1)) / n;
            const l = sheen(a),
              r = sheen(b);
            leaf(c, y, [
              [x - W / 2, -b, r],
              [x + W / 2, -b, r],
              [x + W / 2, -a, l],
              [x - W / 2, -a, l],
            ]);
          }
        };
        put(grape, 0, w + 0.09, 0);
        put(gold, 0, w, 0.003);
        put(claret, 0, w - 0.08, 0.006);
        put(silk, 0, w - 0.42, 0.009);
        for (const s of sides) put(glint, s * (w / 2 - 0.27), 0.028, 0.012);
        for (let z = z0 + 0.3; z < z1 - 0.12; z += 0.44) {
          for (const s of sides) {
            jewel(gold, s * (w / 2 - 0.13), -z, 0.01, 0.045, 0.07, 0.001);
            line(gold, 0.012, s * 0.16, -z, s * 0.32, -z - 0.12, 0.022);
            line(gold, 0.012, s * 0.32, -z - 0.12, s * 0.48, -z, 0.022);
            line(gold, 0.012, s * 0.32, -z + 0.12, s * 0.48, -z, 0.022);
            line(gold, 0.012, s * 0.16, -z, s * 0.32, -z + 0.12, 0.022);
            jewel(tangerine, s * 0.32, -z, 0.012, 0.05, 0.05, 0.001);
          }
          jewel(claret, 0, -z, 0.012, 0.085, 0.13, 0.001);
          jewel(gold, 0, -z, 0.015, 0.035, 0.06, 0.001);
        }
        if (open)
          for (let i = 0; i < 21; i++)
            for (const z of open) rect(i % 2 ? gold : glint, ((i - 10) * w) / 20.4, -z, 0, 0.045, 0.1);
      });
    run(1.52, hub.z - hub.r + 0.07);
    run(hub.z + hub.r - 0.07, south - 0.06, [south - 0.02]);
    // Marker for the walk-out, facing the terrace steps.
    flat(exit, 0.034, height - 1, () => {
      for (const s of sides) {
        line(grape, 0, 0, -0.25, s * 0.42, 0.04, 0.17);
        line(alabaster, 0.003, 0, -0.23, s * 0.4, 0.04, 0.1);
      }
    });
    finish("Champion's walk • woven crimson and gold");
  }

  function insignia() {
    const R = hub.r,
      glow = tint(mint, 2.1),
      light = tint(ice, 1.75);
    flat(hub.x, 0.022, hub.z, () => {
      arc(ink, 0, 0, 0, 0, R, 0, tau, 96, 0.8);
      arc(glow, 0, 0, 0.003, R - 0.075, R - 0.035, 0, tau, 96, 1);
      arc(gold, 0, 0, 0.003, R - 0.19, R - 0.11, 0, tau, 96);
      arc(petrol, 0, 0, 0.003, 1.63, R - 0.19, 0, tau, 96);
      arc(gold, 0, 0, 0.006, 1.6, 1.65, 0, tau, 96);
      // Eight badge stones, joined by laurel. Order follows the trek.
      const stones = [0xd79a4c, 0x4f8fe8, 0xffd23c, 0xff4a2e, 0xdde4e6, 0x5fe0f0, 0xff7fb2, 0x3b8bff];
      stones.forEach((c, i) => {
        const a = half - ((i + 0.5) * tau) / 8,
          u = 1.935 * cos(a),
          v = 1.935 * sin(a);
        arc(gold, u, v, 0.007, 0, 0.235, 0, tau, 24);
        arc(ink, u, v, 0.01, 0, 0.2, 0, tau, 24);
        at(
          u,
          v,
          0.013,
          () => {
            const n = [6, 5, 4, 3, 8, 5, 6, 7][i];
            let prev, first;
            const mid = point(tint(c, 1.6), 0, 0, 0.008, 0, 0, 1);
            for (let j = 0; j <= n; j++) {
              const b = half + (tau * j) / n;
              const q = point(
                tint(c, 0.72 + 0.5 * (0.5 + 0.5 * sin(b + 0.6))),
                0.165 * cos(b),
                0.165 * sin(b),
                0,
                0,
                0,
                1,
              );
              if (j) ids.push(mid, prev, q);
              prev = q;
            }
            jewel(tint(ice, 1.8), -0.035, 0.05, 0.012, 0.022, 0.035, 0.001);
          },
          0,
          0,
          a - half,
        );
        for (let j = -2; j <= 2; j++) {
          const b = a - tau / 16 + j * 0.072;
          for (const s of sides)
            at(
              1.935 * cos(b),
              1.935 * sin(b),
              0.007,
              () =>
                leaf(
                  j % 2 ? 0x3fae86 : glint,
                  0,
                  [
                    [0, 0, 0.6],
                    [0.06, 0.05, 1.1],
                    [0.04, 0.19, 1.25],
                    [-0.02, 0.07, 0.8],
                  ].map(([x, y, k]) => [s * x, y, k]),
                ),
              0,
              0,
              b - (b > half || b < -half ? PI : 0) + s * 0.6,
            );
        }
      });
      // Sunburst: folded brass rays in front of a jade field.
      arc(jade, 0, 0, 0.006, 1.02, 1.6, 0, tau, 72);
      for (let i = 0; i < 32; i++) {
        const a = half + (tau * i) / 32,
          long = i % 4 === 0;
        ray(
          long ? gold : i % 2 ? pine : glint,
          0,
          0,
          long ? 0.014 : i % 2 ? 0.009 : 0.011,
          a,
          long ? 1.57 : i % 2 ? 1.5 : 1.4,
          long ? 0.19 : 0.1,
        );
      }
      arc(ink, 0, 0, 0.018, 0, 1.18, 0, tau, 80);
      arc(light, 0, 0, 0.021, 1.09, 1.135, 0, tau, 80, 1);
      seal(0, 0, 0.021, 1.06, tangerine, alabaster, 80);
      arc(light, 0, 0, 0.046, 0.265, 0.295, 0, tau, 40, 1);
      for (const [x, y, w, h] of [
        [-0.42, 0.67, 0.05, 0.13],
        [-0.55, 0.51, 0.03, 0.07],
      ])
        jewel(tint(ice, 1.7), x, y, 0.04, w, h, 0.001);
    });
    finish("Insignia • badge stones, laurel and lit glass");
  }

  // BACK WALL. Teal damask behind a stone order; the gate pavilion steps
  // forward one tile to meet the warp cells.
  const F = 0.62,
    wing = [gate - 2.08, gate + 2.08];
  function column(x, z, h, r = 0.19) {
    slab(sand, x, 0.1, z, r * 3, 0.2, r * 3, 0.05);
    lathe(
      x,
      0.2,
      z,
      [
        [r * 1.38, 0, bronze, 0.7],
        [r * 1.42, 0.05, gold],
        [r * 1.24, 0.11, gold],
        [r * 1.05, 0.16, alabaster, 0.85],
        [r, 0.3, alabaster],
        [r * 0.95, h * 0.5, alabaster, 1.04],
        [r * 0.86, h - 0.62, alabaster, 1.08],
        [r * 1.02, h - 0.6, gold],
        [r * 1.02, h - 0.55, gold],
        [r * 0.9, h - 0.53, pine],
        [r * 1.12, h - 0.42, jade],
        [r * 1.5, h - 0.27, gold, 1.1],
        [r * 1.5, h - 0.2, gold, 0.8],
      ],
      18,
    );
    for (let i = 0; i < 9; i++) {
      const a = -half * 1.1 + (i * half * 1.1) / 4;
      at(
        x,
        0.2,
        z,
        () =>
          at(0, 0, r * 0.985, () =>
            leaf(
              0xc79a78,
              0,
              [
                [-0.012, 0.36],
                [0.012, 0.36],
                [0.01, h - 0.72],
                [-0.01, h - 0.72],
              ],
              0.82,
            ),
          ),
        a,
      );
    }
    for (let i = 0; i < 7; i++) {
      const a = -1.35 + i * 0.45;
      at(
        x,
        h - 0.33,
        z,
        () =>
          at(
            0,
            0,
            r * 1.13,
            () =>
              leaf(glint, 0, [
                [0, -0.1, 0.7],
                [0.05, 0.02, 1.1],
                [0, 0.12, 1.3],
                [-0.05, 0.02, 0.8],
              ]),
            0,
            -0.25,
          ),
        a,
      );
    }
    slab(alabaster, x, h - 0.04, z, r * 3.2, 0.1, r * 3.2, 0.04);
  }
  function wall(x0, x1) {
    const w = x1 - x0,
      x = (x0 + x1) / 2;
    slab(grape, x, 1.7, F - 0.4, w, 3.4, 0.72, 0.04);
    sheet(Math.ceil(w * 4), 12, (u, v) => {
      const X = x0 + w * u,
        y = 0.95 + 2.2 * v;
      return [
        X,
        y,
        F,
        mix(0x1b6d72, 0x2b9a8c, 0.5 + 0.3 * sin(X * 3 + y * 4)),
        0.62 + 0.5 * v - 0.3 * exp(-9 * min(w * u, w * (1 - u))),
      ];
    });
    // Damask: little gilded cones, dropped by half a repeat on alternate rows.
    for (let j = 0; j < 5; j++)
      for (let i = 0; i < w / 0.46; i++) {
        const X = x0 + 0.23 + i * 0.46 + (j % 2) * 0.23,
          y = 1.15 + j * 0.42;
        if (X > x1 - 0.1) continue;
        jewel(0x58c4a2, X, y, F + 0.008, 0.045, 0.085);
        for (const s of sides)
          leaf(0x46ad97, F + 0.008, [
            [X + s * 0.03, y - 0.06],
            [X + s * 0.12, y + 0.01],
            [X + s * 0.09, y + 0.09],
            [X + s * 0.05, y],
          ]);
      }
    slab(sand, x, 0.46, F + 0.02, w, 0.9, 0.1, 0.02);
    const n = max(1, Math.round(w / 0.78));
    for (let i = 0; i < n; i++) {
      const X = x0 + (w * (i + 0.5)) / n;
      plaque(claret, X, 0.48, F + 0.08, w / n - 0.14, 0.56, 0.03, 0.05);
      plaque(silk, X, 0.48, F + 0.095, w / n - 0.25, 0.44, 0.03, 0.04);
      jewel(gold, X, 0.48, F + 0.115, 0.07, 0.1);
    }
    slab(gold, x, 0.93, F + 0.05, w, 0.05, 0.19, 0.02);
    slab(alabaster, x, 0.98, F + 0.05, w, 0.07, 0.23, 0.03);
  }
  function cornice(x0, x1) {
    const w = x1 - x0,
      x = (x0 + x1) / 2;
    slab(gold, x, 3.09, F + 0.03, w, 0.05, 0.2, 0.02);
    slab(alabaster, x, 3.22, F + 0.02, w, 0.22, 0.24, 0.03);
    for (let i = 0, n = Math.round(w / 0.24); i < n; i++) {
      const X = x0 + (w * (i + 0.5)) / n;
      if (i % 2) jewel(vermilion, X, 3.22, F + 0.145, 0.05, 0.06);
      else slab(gold, X, 3.37, F + 0.13, 0.12, 0.1, 0.2, 0.02);
    }
    slab(petrol, x, 3.46, F - 0.02, w + 0.1, 0.1, 0.5, 0.05);
    slab(alabaster, x, 3.55, F - 0.04, w + 0.16, 0.1, 0.72, 0.06);
    slab(gold, x, 3.62, F - 0.08, w + 0.1, 0.05, 0.66, 0.05);
    // Glazed ridge tiles, lapped like the roofs in the city below.
    for (let i = 0, n = Math.round(w / 0.3); i < n; i++) {
      const X = x0 + (w * (i + 0.5)) / n;
      for (let j = 0; j < 2; j++)
        slab(
          mix(i % 2 ? silk : vermilion, claret, j * 0.3),
          X,
          3.69 + j * 0.055,
          F + 0.03 - j * 0.24,
          w / n - 0.012,
          0.07,
          0.32,
          0.11,
        );
    }
    slab(gold, x, 3.8, F - 0.37, w, 0.08, 0.1, 0.04);
  }
  function walls() {
    wall(-0.7, wing[0]);
    wall(wing[1], width - 0.3);
    cornice(-0.8, wing[0]);
    cornice(wing[1], width - 0.2);
    finish("League wall • teal damask and claret panels");
    for (const x of [-0.45, 4.62, 13.72, width - 0.55]) column(x, F + 0.14, 3.14, 0.15);
    finish("League wall • stone order");
  }

  function gateway() {
    const front = 1.44,
      H = 3.2;
    // Clear opening is exactly the two warp tiles, 2.72 high at the lintel.
    for (const s of sides) {
      const x = gate + s * 1.56;
      slab(sand, x, H / 2, 0.55, 1.04, H, 1.62, 0.05);
      slab(alabaster, x, 0.22, 0.62, 1.12, 0.44, 1.72, 0.07);
      slab(gold, x, 0.46, 0.62, 1.13, 0.05, 1.73, 0.07);
      plaque(petrol, x, 1.75, front - 0.07, 0.9, 2.4, 0.06, 0.05);
      for (const t of sides) column(x + t * 0.44, front - 0.02, 2.83, 0.1);
      // Bronze leaves folded back into the reveals.
      at(
        gate + s * 1.02,
        0,
        0.06,
        () => {
          plaque(bronze, 0, 1.3, 0, 1.02, 2.58, 0.07, 0.04);
          for (const y of [0.5, 1.32, 2.14]) {
            plaque(copper, 0, y, 0.045, 0.82, 0.68, 0.04, 0.05);
            plaque(petrol, 0, y, 0.07, 0.68, 0.54, 0.03, 0.05);
            jewel(gold, 0, y, 0.09, 0.17, 0.2);
            jewel(tint(mint, 1.5), 0, y, 0.1, 0.07, 0.09);
          }
        },
        -s * half,
      );
    }
    // Beyond the threshold: a short blue hall and the first Elite light.
    slab(indigo, gate, -0.025, -0.35, 2.2, 0.06, 2.1, 0.02);
    flat(gate, 0.016, -0.1, () => {
      for (let i = 0; i < 9; i++)
        rect(i % 2 ? 0x232c52 : 0x2f3a69, 0, 0.7 - i * 0.3 + 0.1, 0, 2.18, 0.285, 1.1 - 0.08 * (7 - i));
      rect(gold, 0, 0, 0.003, 1.28, 2.6, 0.7);
      // The silk gives way to the bridge's illuminated brass at the far sill.
      sheet(6, 24, (u, t) => {
        const edge = abs(2 * u - 1);
        const y = (t - 0.5) * 2.6 - 0.17 * edge * sin(PI * t);
        const brass = min(1, max(0, (t - 0.21) * 1.58));
        const c = mix(claret, gold, brass);
        const shine = 0.83 - 0.22 * edge + 0.34 * cos(16 * PI * t) * brass;
        return [(u - 0.5) * 1.18, y, 0.006, c, shine];
      });
    });
    plaque(ink, gate, 1.5, -1.3, 2.8, 3, 0.1, 0.03);
    for (const s of sides) {
      slab(indigo, gate + s * 1.22, 1.5, -0.75, 0.3, 3, 1.1, 0.03);
      for (const z of [-0.5, -0.95])
        at(
          gate + s * 1.065,
          1.25,
          z,
          () => {
            jewel(tint(azure, 1.5), 0, 0, 0.008, 0.07, 0.34);
            jewel(tint(ice, 1.7), 0, 0, 0.016, 0.03, 0.2);
          },
          -s * half,
        );
    }
    for (const [r, c] of [
      [0.88, azure],
      [0.72, indigo],
      [0.6, tint(ice, 1.6)],
      [0.52, tint(azure, 1.2)],
    ]) {
      arc(c, gate, 1.1, -1.24 + (1 - r) * 0.1, 0, r, 0, PI, 28);
      rect(c, gate, 0.55, -1.24 + (1 - r) * 0.1, 2 * r, 1.1);
    }
    slab(alabaster, gate, 0.012, 1.32, 1.98, 0.02, 0.3, 0.02, 0.004);
    for (let i = 0; i < 4; i++)
      flat(gate + (i - 1.5) * 0.46, 0.026, 1.32, () =>
        jewel(tint([0x8c6bd8, 0xd45fc0, 0x66e6ff, 0x4f8dff][i], 1.5), 0, 0, 0, 0.1, 0.07, 0.002),
      );
    finish("Gate of champions • bronze leaves and threshold");
    // Lintel, frieze and pediment.
    slab(copper, gate, 2.78, 0.72, 2.16, 0.1, 1.4, 0.02);
    slab(sand, gate, 3.02, 0.7, 4.24, 0.4, 1.5, 0.05);
    slab(gold, gate, 3.24, 0.7, 4.36, 0.06, 1.62, 0.06);
    at(
      gate,
      3.02,
      front + 0.06,
      () => {
        plaque(petrol, 0, 0, 0, 3.94, 0.42, 0.08, 0.06);
        for (const s of [1, -1]) slab(gold, 0, s * 0.2, 0.02, 3.96, 0.03, 0.1, 0.01);
        label("POKEMON", -0.98, 0, 0.052, 0.235, glint);
        label("LEAGUE", 0.98, 0, 0.052, 0.235, glint);
        jewel(tint(vermilion, 1.3), 0.03, 0, 0.05, 0.07, 0.1);
      },
      0,
      -0.12,
    );
    slab(alabaster, gate, 3.34, 0.72, 4.46, 0.14, 1.7, 0.08);
    for (let i = 0; i < 17; i++) slab(gold, gate + (i - 8) * 0.26, 3.26, front + 0.12, 0.12, 0.1, 0.12, 0.02);
    slab(petrol, gate, 3.45, 0.7, 4.3, 0.09, 1.6, 0.08);
    // A low arched crown behind the emblem, its rays gilt on crimson.
    at(
      gate,
      3.48,
      front - 0.3,
      () => {
        for (const [R, c, z] of [
          [1.72, copper, 0],
          [1.66, gold, 0.05],
          [1.55, claret, 0.08],
        ]) {
          const pts = Array.from({ length: 33 }, (_, i) => [
            R * cos((PI * i) / 32),
            0.74 * R * sin((PI * i) / 32),
          ]);
          cut(c, z, pts);
          for (let i = 0; i < 32; i++) {
            const [x, y] = pts[i],
              [u, v] = pts[i + 1],
              a = ((i + 0.5) * PI) / 32;
            const q = point(c, x, y, z, cos(a), sin(a), 0),
              w = point(c, u, v, z, cos(a), sin(a), 0);
            const r = point(c, u, v, z - 0.3, cos(a), sin(a), 0, 0.7),
              t = point(c, x, y, z - 0.3, cos(a), sin(a), 0, 0.7);
            quad(q, t, r, w);
          }
        }
        for (let i = 1; i < 14; i++) {
          const a = (PI * i) / 14,
            l = i % 2 ? 1.02 : 1.2;
          at(
            0,
            0.02,
            0.09,
            () => ray(i % 2 ? tangerine : gold, 0, 0, 0, 0, l * (0.82 + 0.28 * abs(cos(a))), 0.1),
            0,
            0,
            a,
          );
        }
        // Laurel wings and a faceted finial.
        for (const s of sides)
          for (let i = 0; i < 7; i++) {
            const t = i / 6,
              a = -0.25 + t * 1.65;
            at(
              s * 0.72 * cos(a),
              0.5 + 0.6 * sin(a),
              0.16 + 0.02 * (i % 2),
              () => {
                leaf(i % 2 ? glint : gold, 0, [
                  [0, -0.02, 0.6],
                  [s * 0.1, 0.08, 1.2],
                  [s * 0.07, 0.32, 1.4],
                  [-s * 0.05, 0.1, 0.8],
                ]);
              },
              0,
              0,
              s * (a * 0.75 - 0.5),
            );
          }
        dialRing(0, 0.5, 0.1, 0.62);
        ball(0, 0.5, 0.14, 0.5, vermilion, 0.16, 36);
      },
      0,
      -0.2,
    );
    for (const s of sides) {
      lathe(
        gate + s * 1.98,
        3.48,
        front - 0.28,
        [
          [0.15, 0, bronze, 0.7],
          [0.17, 0.05, gold],
          [0.07, 0.12, gold],
          [0.06, 0.2, copper],
          [0.17, 0.3, gold],
          [0.15, 0.36, bronze],
        ],
        16,
      );
      // The first pair of shell lights on the way to the cloud bridge.
      // A fluted reflector grows out of each bronze socket behind the pearl.
      at(gate + s * 1.98, 3.82, front - 0.28, () => {
        const shell = (u, t) => {
          const a = (u - 0.5) * 2.38,
            rib = sin(5 * PI * u) ** 2;
          const r = 0.055 + (0.56 + 0.079 * rib) * t;
          return [
            r * sin(a),
            r * cos(a) - 0.045,
            -0.055 - 0.22 * sin(t * 2.24) + 0.058 * t * rib,
            mix(petrol, mix(mint, ice, rib), 0.1 + 0.86 * t),
            0.68 + 0.55 * rib,
          ];
        };
        sheet(30, 6, shell);
        // Roll the lip over the very same scallops as the reflector.
        sheet(30, 5, (u, t) => {
          const [x, y, z] = shell(u, 1),
            a = (u - 0.5) * 2.38;
          const r = 0.028 * sin(PI * t);
          return [x + r * sin(a), y + r * cos(a), z - 0.065 * t, mix(glint, bronze, t), 1.2 - 0.4 * t];
        });
        bead(tint(ice, 1.7), 0, 0.16, 0, 0.15, 0.17, 0.15, 12);
      });
    }
    finish("Gate of champions • lettered frieze and laurel crown");
  }
  function dialRing(x, y, z, r) {
    at(
      x,
      y,
      z,
      () =>
        lathe(
          0,
          0,
          0,
          [
            [r * 1.06, -0.05, bronze, 0.7],
            [r * 1.06, 0.02, gold],
            [r, 0.06, glint],
            [r * 0.9, 0.03, petrol],
            [0, 0.03, petrol],
          ],
          40,
        ),
      0,
      half,
    );
  }

  // Cloth hangs in shallow folds from a turned rod. The weighted hem is
  // notched, and the device sits a finger in front of the deepest fold.
  function banner(x, y, z, w, h, c, dark, device, yaw = 0) {
    at(
      x,
      y,
      z,
      () => {
        const fold = (X) => 0.035 * sin((X / w) * 10.4 + 0.4);
        const hem = (X) => h * (1 - 0.34 * (0.5 - abs(X) / w));
        const cloth = (m, dz, dye, k) =>
          sheet(16, 10, (u, v) => {
            const X = (u - 0.5) * (w - 2 * m);
            return [
              X,
              -v * (hem(X) - 1.5 * m),
              dz + fold(X) * (0.25 + v) + 0.05 * sin(v * PI),
              dye,
              k + 0.2 * cos((X / w) * 10.4 + 0.4) - 0.1 * v,
            ];
          });
        // Rows run downwards; keep the face towards +Z.
        const flip = ids.length;
        cloth(0, 0, gold, 0.95);
        cloth(0.035, 0.012, dark, 0.9);
        cloth(0.075, 0.024, c, 0.92);
        for (let i = flip; i < ids.length; i += 3) [ids[i + 1], ids[i + 2]] = [ids[i + 2], ids[i + 1]];
        for (let i = 0; i < 9; i++) {
          const s = (i - 4) / 4;
          const X = s * (w / 2 - 0.03);
          bead(gold, X, -hem(X) - 0.02, fold(X) * 1.25, 0.022, 0.045, 0.022, 6);
        }
        at(0, 0, 0.02, () => {
          at(
            0,
            0,
            0,
            () =>
              lathe(
                0,
                -w / 2 - 0.09,
                0,
                [
                  [0.03, 0, bronze],
                  [0.03, w + 0.18, gold],
                ],
                8,
              ),
            0,
            0,
            half,
          );
          for (const s of sides) bead(gold, s * (w / 2 + 0.1), 0, 0, 0.055);
        });
        at(0, -h * 0.43, 0.14, () => {
          const r = w * 0.3;
          arc(gold, 0, 0, 0, r * 0.96, r * 1.08, 0, tau, 32);
          arc(dark, 0, 0, 0, 0, r * 0.96, 0, tau, 32);
          if (device === "ball") seal(0, 0, 0.004, r * 0.82, vermilion, alabaster, 28);
          if (device === "night") {
            arc(glint, 0, 0, 0.006, 0, r * 0.72, 0, tau, 28, 1.05);
            arc(dark, r * 0.28, r * 0.14, 0.01, 0, r * 0.6, 0, tau, 28);
            jewel(alabaster, r * 0.36, r * 0.14, 0.014, r * 0.16, r * 0.27);
          }
          if (device === "spirit") {
            leaf(alabaster, 0.006, [
              [0, -r * 0.7, 0.8],
              [r * 0.5, -r * 0.2],
              [r * 0.35, r * 0.2],
              [0, r * 0.8, 1.3],
              [-r * 0.2, r * 0.3],
              [-r * 0.5, -r * 0.2, 0.8],
            ]);
            leaf(c, 0.01, [
              [0, -r * 0.5],
              [r * 0.24, -r * 0.12],
              [0, r * 0.36, 1.3],
              [-r * 0.24, -r * 0.12],
            ]);
          }
          if (device === "ice")
            for (let i = 0; i < 6; i++) {
              ray(i % 2 ? ice : alabaster, 0, 0, 0.006, (i * tau) / 6 + half, r * 0.84, r * 0.15);
              at(
                0,
                0,
                0.01,
                () => {
                  for (const s of sides) line(alabaster, 0, 0, r * 0.42, s * r * 0.2, r * 0.64, r * 0.07);
                },
                0,
                0,
                (i * tau) / 6,
              );
            }
          if (device === "dragon")
            for (const s of [-1, 0, 1])
              leaf(s ? gold : glint, 0.006, [
                [s * r * 0.16, -r * 0.55, 0.7],
                [s * r * 0.6 + r * 0.12, r * 0.05, 1],
                [s * r * 0.5, r * (s ? 0.55 : 0.8), 1.35],
                [s * r * 0.34 - r * 0.14, r * 0.05, 0.8],
              ]);
        });
      },
      yaw,
    );
  }
  function gateBanners() {
    for (const s of sides) banner(gate + s * 1.56, 2.72, 1.47, 0.6, 1.75, silk, claret, "ball");
    finish("Champion banners • sunburst and laurel");
  }

  // WEST RECEPTION and EAST SHOP share one mirrored counter. The plan
  // follows row 3 and the solid return on column 5 or 14.
  function counter(s) {
    const e = s > 0 ? -0.62 : width - 0.38,
      X = (d) => e + s * d;
    // Reception is six cells wide, the shop five. L is the outer corner.
    const L = s > 0 ? 6.08 : 5.08;
    const pts = [
      [0, 3.42, 0.05],
      [L, 3.42, 0.42],
      [L, 1.02, 0.08],
      [L - 0.78, 1.02, 0.08],
      [L - 0.78, 2.6, 0.12],
      [0, 2.6, 0.05],
    ];
    let plan = pts.map(([d, z, r]) => [X(d), z, r]);
    if (s < 0) plan.reverse();
    moulding(plan, [
      [0, 0.1, ink, 0.5],
      [0.1, 0.1, ink, 0.7],
      [0.12, 0.05, gold],
      [0.17, 0.05, gold, 0.8],
      [0.18, 0.07, petrol, 0.7],
      [0.74, 0.07, petrol, 1.05],
      [0.75, 0.03, copper],
      [0.81, 0.03, copper],
      [0.82, -0.03, sand, 0.7],
      [0.87, -0.06, alabaster],
      [0.93, -0.06, alabaster, 1.06],
      [0.955, -0.025, alabaster, 1.1],
    ]);
    // Fluted panels face the room, on the long run and round the return.
    const panel = (w, d = 0) => {
      plaque(copper, 0, 0.46, 0, w, 0.46, 0.03, 0.06);
      plaque(jade, 0, 0.46, 0.016, w - 0.07, 0.39, 0.03, 0.05);
      jewel(tint(mint, 1.3), 0, 0.46, 0.036, 0.05, 0.11);
      for (const t of sides) line(gold, 0.034, t * 0.13, 0.46, t * (w / 2 - 0.12), 0.46, 0.02);
    };
    const bay = s > 0 ? 3.62 : 2.62; // Nurse on column 3, clerk on 16
    for (const d of s > 0 ? [0.54, 1.32, 2.1, 5.14] : [0.48, 1.16, 4.12])
      at(X(d), 0, 3.355, () => panel(s > 0 ? 0.7 : d < 2 ? 0.6 : 0.74));
    for (const z of [1.42, 2.1, 2.72]) at(X(L - 0.065), 0, z, () => panel(0.58), s * half);
    // Lit fascia in the centre of the service bay.
    at(
      X(bay),
      0.47,
      3.37,
      () => {
        plaque(gold, 0, 0, 0.01, 2.02, 0.56, 0.06, 0.14);
        plaque(s > 0 ? claret : 0x123f78, 0, 0, 0.03, 1.93, 0.47, 0.06, 0.12);
        label(s > 0 ? "CARE" : "MART", 0, 0, 0.066, 0.33, tint(alabaster, 1.35));
        for (const t of sides) seal(t * 0.79, 0, 0.062, 0.125, s > 0 ? vermilion : azure, alabaster, 20);
      },
      0,
      -0.1,
    );
    finish(s > 0 ? "Reception • marble counter and CARE sign" : "League shop • marble counter and MART sign");
    // The cartridge's twin beacons mark both corners.
    lathe(
      X(L - 0.4),
      0.955,
      2.98,
      [
        [0.25, 0, bronze, 0.7],
        [0.26, 0.04, gold],
        [0.2, 0.1, gold],
        [0.17, 0.13, petrol],
      ],
      24,
    );
    ball(X(L - 0.4), 1.29, 2.98, 0.235, vermilion, 0.5, 28);
    if (s > 0) {
      // Tray at the nurse, visitor ledger, bell and a jug of lilies.
      moulding(box(2.51, 3.49, 2.76, 3.24, 0.1), [
        [0.955, 0.02, copper],
        [0.99, 0, gold],
        [1.0, 0.03, gold],
        [0.985, 0.05, mint, 0.8],
        [0.985, 0.06, alabaster],
      ]);
      flat(3, 0.99, 3, () => {
        for (const [w, h] of [
          [0.3, 0.095],
          [0.095, 0.3],
        ])
          rect(vermilion, 0, 0, 0.004, w, h, 1.1);
      });
      for (const t of sides)
        for (let i = 0; i < 2; i++)
          ball(3 + t * (0.28 + 0.12 * i - 0.0), 1.05, 2.9 + 0.2 * i, 0.055, [vermilion, blue][i], 0.5, 10);
      lathe(
        1.98,
        0.955,
        3.05,
        [
          [0.13, 0, bronze],
          [0.135, 0.035, gold],
          [0.115, 0.1, gold, 1.1],
          [0.05, 0.15, glint],
          [0.03, 0.18, gold],
          [0, 0.2, glint, 1.2],
        ],
        18,
      );
      at(
        1.2,
        0.965,
        3.02,
        () => {
          slab(claret, 0, 0.012, 0, 0.72, 0.03, 0.5, 0.02);
          for (const t of sides) {
            slab(cream, t * 0.165, 0.045, 0, 0.32, 0.04, 0.44, 0.02);
            flat(t * 0.165, 0.068, 0, () => {
              for (let i = 0; i < 6; i++)
                line(
                  i ? 0x9c7a6a : vermilion,
                  0,
                  -0.11,
                  0.15 - i * 0.055,
                  i % 3 ? 0.1 : 0.04,
                  0.15 - i * 0.055,
                  0.012,
                );
            });
          }
          slab(gold, 0.02, 0.075, 0.1, 0.025, 0.015, 0.3, 0.01);
        },
        0.12,
      );
      lathe(
        0.35,
        0.955,
        2.98,
        [
          [0.1, 0, petrol, 0.7],
          [0.17, 0.1, jade],
          [0.15, 0.2, jade, 1.1],
          [0.09, 0.28, gold],
          [0.12, 0.33, gold],
          [0.1, 0.33, ink],
        ],
        18,
      );
      bouquet(0.35, 1.27, 2.98, 0.3);
    } else {
      // Glass-topped display of finials beside the price tray and till.
      moulding(box(15.58, 16.42, 2.76, 3.24, 0.1), [
        [0.955, 0.02, copper],
        [0.99, 0, gold],
        [1.0, 0.03, gold],
        [0.985, 0.05, azure, 0.8],
        [0.985, 0.06, alabaster],
      ]);
      flat(16, 0.99, 3, () => {
        for (let i = 0; i < 3; i++) {
          arc(gold, -0.2 + i * 0.2, 0, 0.004, 0, 0.075, 0, tau, 16);
          arc(glint, -0.2 + i * 0.2, 0, 0.008, 0, 0.05, 0, tau, 14, 1.1);
        }
      });
      at(17.36, 0.955, 3, () => {
        slab(bronze, 0, 0.04, 0, 1.24, 0.08, 0.56, 0.06);
        slab(claret, 0, 0.09, 0, 1.12, 0.03, 0.46, 0.05);
        [vermilion, 0x2a7de0, ink, 0x8f58d6].forEach((c, i) => {
          lathe(
            -0.41 + i * 0.275,
            0.1,
            0,
            [
              [0.1, 0, gold, 0.7],
              [0.11, 0.03, gold],
              [0.07, 0.05, gold],
            ],
            14,
          );
          ball(-0.41 + i * 0.275, 0.245, 0, 0.118, c, 0.5, 16);
        });
      });
      at(14.98, 0.955, 2.96, () => {
        slab(blue, 0, 0.1, 0, 0.46, 0.2, 0.4, 0.06);
        at(
          0,
          0.21,
          0.02,
          () => {
            slab(silver, 0, 0, 0, 0.4, 0.04, 0.34, 0.03);
            for (let i = 0; i < 9; i++)
              slab(
                i === 8 ? vermilion : alabaster,
                ((i % 3) - 1) * 0.1,
                0.03,
                (Math.floor(i / 3) - 1) * 0.085,
                0.075,
                0.03,
                0.06,
                0.012,
              );
          },
          0,
          0.3,
        );
        plaque(blue, 0, 0.38, -0.15, 0.44, 0.24, 0.1, 0.05);
        plaque(tint(mint, 1.2), 0, 0.39, -0.09, 0.34, 0.13, 0.02, 0.03);
      });
    }
    finish(s > 0 ? "Reception • beacon, ledger and lilies" : "League shop • beacon, till and ball case");
  }
  function bouquet(x, y, z, r) {
    for (let i = 0; i < 15; i++) {
      const a = i * 2.4,
        l = r * (0.75 + 0.45 * random()),
        up = r * (0.35 + 0.6 * random());
      sheetLeaf(x, y, z, a, l, up, r * 0.24, pick([0x2d8a4e, 0x5aac3c, 0x9ccc45]));
    }
    for (let i = 0; i < 6; i++) {
      const a = i * 2.4 + 0.4,
        d = i ? r * 0.62 : 0,
        u = x + d * sin(a),
        v = z + d * cos(a),
        h = y + r * (0.95 - 0.3 * (i > 2));
      const c = i % 2 ? alabaster : vermilion;
      at(
        u,
        h,
        v,
        () => {
          for (let j = 0; j < 6; j++)
            at(
              0,
              0,
              0,
              () =>
                leaf(c, 0.02, [
                  [0, 0, 0.7],
                  [r * 0.13, r * 0.2, 1.1],
                  [0, r * 0.42, 1.25],
                  [-r * 0.13, r * 0.2, 0.9],
                ]),
              0,
              0,
              (j * tau) / 6,
            );
          bead(gold, 0, 0, 0.035, r * 0.1);
        },
        0.3 * sin(a),
        -0.9,
      );
    }
  }
  function sheetLeaf(x, y, z, a, len, up, w, c) {
    at(
      x,
      y,
      z,
      () =>
        sheet(2, 5, (u, v) => {
          const s = 2 * u - 1,
            b = w * sin(PI * min(1, 0.08 + v * 0.92)) ** 0.8;
          return [
            -s * b,
            up * (1.9 * v - 1.5 * v * v) + (1 - abs(s)) * -0.02,
            len * v,
            c,
            0.55 + 0.65 * v + (s ? 0 : 0.25),
          ];
        }),
      a,
    );
  }

  function reception() {
    // Sign above the nurse, with a pulse trace and the healing heart.
    at(
      2.35,
      2.45,
      F + 0.06,
      () => {
        plaque(copper, 0, 0, 0, 3.5, 1.02, 0.12, 0.2);
        plaque(gold, 0, 0, 0.05, 3.4, 0.92, 0.06, 0.18);
        plaque(claret, 0, 0, 0.08, 3.28, 0.8, 0.05, 0.16);
        const wave = [
          [-1.5, 0],
          [-1.16, 0],
          [-1.07, 0.12],
          [-0.98, -0.2],
          [-0.86, 0.27],
          [-0.74, -0.14],
          [-0.66, 0],
          [-0.5, 0],
        ];
        for (const s of sides)
          for (let i = 1; i < wave.length; i++)
            line(
              tint(mint, 1.5),
              0.112,
              s * wave[i - 1][0],
              wave[i - 1][1],
              s * wave[i][0],
              wave[i][1],
              0.04,
            );
        dialRing(0, 0.04, 0.13, 0.52);
        ball(0, 0.04, 0.16, 0.43, vermilion, 0.22, 32);
      },
      0,
      -0.16,
    );
    // Folded linens on a shelf below the sign.
    for (const y of [1.36]) {
      slab(copper, 3.35, y, F + 0.17, 1.6, 0.07, 0.34, 0.04);
      slab(alabaster, 3.35, y + 0.045, F + 0.17, 1.66, 0.03, 0.38, 0.05);
      for (let i = 0; i < 3; i++)
        for (let j = 0; j < 2; j++)
          slab(
            [alabaster, 0xffb5a0, mint][(i + j) % 3],
            2.82 + i * 0.5,
            y + 0.1 + j * 0.08,
            F + 0.18,
            0.4,
            0.07,
            0.25,
            0.04,
          );
    }
    finish("Reception • pulse sign and linen shelf");
  }

  function lancet(x, w = 2) {
    // Stained glass over the PC: Ever Grande's falls at first light.
    at(x, 0, F, () => {
      const r = w / 2,
        y0 = 1.42,
        spring = 2.2,
        top = 0.72;
      const outline = (R, y) => [
        [-R, y],
        [R, y],
        ...Array.from({ length: 21 }, (_, i) => [
          R * cos((PI * i) / 20),
          spring + ((top * R) / r) * sin((PI * i) / 20),
        ]),
      ];
      cut(copper, 0.06, outline(r + 0.14, y0 - 0.13), 0.8);
      cut(gold, 0.075, outline(r + 0.08, y0 - 0.08));
      cut(ink, 0.09, outline(r, y0));
      const clipX = (y, m) =>
        y < spring ? r - m : (r - m) * sqrt(max(0, 1 - ((y - spring) / (top - m)) ** 2));
      const band = (lo, hi, c, d) => {
        const base = xyz.length / 3;
        for (let i = 0; i <= 24; i++) {
          const s = (2 * i) / 24 - 1,
            X = s * (r - 0.06);
          const lid = spring + (top - 0.06) * sqrt(max(0, 1 - s * s));
          const a = min(lid, lo(s)),
            b = min(lid, hi(s));
          point(c(0, s), X, a, d, 0, 0, 1);
          point(c(1, s), X, b, d, 0, 0, 1);
          if (i) {
            const q = base + 2 * i;
            quad(q - 2, q, q + 1, q - 1);
          }
        }
      };
      band(
        () => y0 + 0.06,
        () => 9,
        (t, s) => mix(tint(0xffd38a, 1.35), 0x4fb6d8, t * 0.8 + 0.1),
        0.1,
      );
      arc(tint(0xfff0b0, 1.7), 0.42, 2.32, 0.106, 0, 0.2, 0, tau, 24, 1);
      for (let i = 0; i < 10; i++)
        at(0.42, 2.32, 0.104, () => ray(tint(gold, 1.3), 0, 0, 0, (i * tau) / 10, 0.42, 0.035));
      band(
        () => y0 + 0.06,
        (s) => 1.95 + 0.3 * exp(-14 * (s + 0.35) ** 2) + 0.1 * sin(s * 7),
        (t) => (t ? 0x5f8fb5 : 0x2f5f86),
        0.112,
      );
      band(
        () => y0 + 0.06,
        (s) => 1.8 + 0.16 * sin(s * 5 + 1) + 0.05 * cos(s * 13),
        (t) => (t ? 0x8fcb58 : 0x2c7c58),
        0.118,
      );
      band(
        () => y0 + 0.06,
        (s) => 1.58 + 0.02 * sin(s * 20),
        (t) => (t ? 0x7ceaf0 : 0x1c78b0),
        0.124,
      );
      for (let i = 0; i < 5; i++)
        leaf(tint(i % 2 ? ice : azure, 1.3), 0.128, [
          [-0.42 + i * 0.07, 1.5, 0.9],
          [-0.35 + i * 0.07, 1.5, 0.9],
          [-0.37 + i * 0.06, 1.93, 1.3],
          [-0.42 + i * 0.06, 1.93, 1.3],
        ]);
      for (const X of [-r * 0.5, 0, r * 0.5])
        rect(bronze, X, (y0 + spring + 0.3) / 2, 0.14, 0.035, spring + 0.34 - y0);
      rect(bronze, 0, spring, 0.142, w - 0.04, 0.04);
      for (const s of sides) line(bronze, 0.141, 0, spring, s * r * 0.62, spring + top * 0.74, 0.032);
      jewel(gold, 0, spring, 0.15, 0.08, 0.1);
      slab(alabaster, 0, y0 - 0.1, 0.11, w + 0.42, 0.08, 0.3, 0.05);
    });
    finish("Stained glass • first light on the falls");
  }

  function atlas() {
    // The two region-map interaction cells sit directly below this frame.
    at(
      12.5,
      2,
      F + 0.1,
      () => {
        plaque(bronze, 0, 0, 0, 1.86, 1.52, 0.16, 0.14);
        plaque(gold, 0, 0, 0.06, 1.78, 1.44, 0.08, 0.12);
        plaque(ink, 0, 0, 0.09, 1.68, 1.34, 0.06, 0.09);
        for (let j = 0; j < 7; j++)
          rect(mix(0x1b69b5, 0x4bd0df, j / 6), 0, -0.55 + j * 0.184, 0.124, 1.58, 0.186);
        for (let i = 0; i < 22; i++) {
          const x = jitter(0.7),
            y = jitter(0.55);
          line(0x9defee, 0.126, x, y, x + 0.09, y, 0.012);
        }
        // Hoenn: the western mainland, Lilycove's shoulder and the islands.
        const land = [
          [-0.7, -0.12],
          [-0.62, -0.24],
          [-0.5, -0.22],
          [-0.44, -0.38],
          [-0.3, -0.4],
          [-0.22, -0.28],
          [-0.08, -0.3],
          [0.02, -0.18],
          [0.0, -0.04],
          [0.14, 0.02],
          [0.22, -0.02],
          [0.33, 0.1],
          [0.4, 0.26],
          [0.3, 0.36],
          [0.14, 0.34],
          [0.05, 0.46],
          [-0.12, 0.5],
          [-0.28, 0.44],
          [-0.42, 0.5],
          [-0.58, 0.42],
          [-0.6, 0.24],
          [-0.7, 0.12],
        ];
        const grow = (f, y) => land.map(([a, b]) => [-0.16 + (a + 0.16) * f, 0.06 + (b - 0.06) * f + y]);
        cut(0x0f4f86, 0.13, grow(1.07, -0.03));
        cut(0xffe09a, 0.137, grow(1.03, 0));
        cut(0x3f9a4c, 0.15, grow(0.98, -0.01));
        cut(0x8fd04f, 0.162, grow(0.93, 0.012));
        for (const [x, y, r] of [
          [0.56, 0.2, 0.09],
          [0.64, 0.05, 0.06],
          [0.44, -0.18, 0.08],
          [0.6, -0.32, 0.07],
          [-0.55, -0.48, 0.07],
        ]) {
          arc(0x0f4f86, x, y - 0.02, 0.13, 0, r * 1.18, 0, tau, 14);
          arc(0xffe09a, x, y, 0.137, 0, r * 1.05, 0, tau, 14);
          arc(0x7cc64c, x, y, 0.15, 0, r * 0.86, 0, tau, 14);
        }
        // Mt. Chimney and the snow above Sootopolis.
        for (const [x, y, s] of [
          [-0.22, 0.22, 1],
          [-0.34, 0.3, 0.7],
          [-0.1, 0.33, 0.7],
        ]) {
          leaf(0x9b5a3c, 0.17, [
            [x - 0.1 * s, y, 0.8],
            [x + 0.1 * s, y, 1.1],
            [x, y + 0.17 * s, 1.3],
          ]);
          leaf(tint(tangerine, 1.3), 0.175, [
            [x - 0.03 * s, y + 0.12 * s],
            [x + 0.03 * s, y + 0.12 * s],
            [x, y + 0.17 * s],
          ]);
        }
        const trail = [
          [-0.52, -0.13],
          [-0.52, 0.02],
          [-0.4, 0.3],
          [-0.18, 0.14],
          [-0.12, -0.06],
          [-0.16, -0.2],
          [0.02, 0.2],
          [0.3, 0.22],
          [0.56, 0.2],
          [0.46, -0.17],
          [0.6, -0.31],
        ];
        for (let i = 1; i < trail.length; i++) line(alabaster, 0.182, ...trail[i - 1], ...trail[i], 0.018);
        trail.forEach(([x, y], i) => {
          arc(ink, x, y, 0.186, 0, 0.042, 0, tau, 12);
          arc(i > 9 ? tint(gold, 1.3) : vermilion, x, y, 0.19, 0, 0.028, 0, tau, 12);
        });
        leaf(vermilion, 0.2, [
          [0.6, -0.3],
          [0.6, -0.1],
          [0.74, -0.16],
          [0.6, -0.22],
        ]);
        for (const s of sides) for (const t of sides) bead(glint, s * 0.84, t * 0.67, 0.1, 0.045);
      },
      0,
      -0.22,
    );
    // Brochures below, in league colours.
    slab(copper, 12.5, 1.06, F + 0.2, 1.5, 0.07, 0.3, 0.04);
    for (let i = 0; i < 5; i++)
      at(
        11.96 + i * 0.27,
        1.2,
        F + 0.24,
        () => {
          plaque(cream, 0, 0, 0, 0.2, 0.27, 0.03, 0.02);
          plaque([silk, jade, blue, tangerine, 0x7a4ab0][i], 0, 0.03, 0.012, 0.17, 0.17, 0.02, 0.02);
        },
        0,
        -0.35,
      );
    finish("Hoenn atlas • raised islands and route pins");
  }

  function potion(x, y, z, c, s = 1) {
    lathe(
      x,
      y,
      z,
      [
        [0.055 * s, 0, c, 0.7],
        [0.066 * s, 0.02 * s, c],
        [0.066 * s, 0.1 * s, c, 1.1],
        [0.034 * s, 0.14 * s, c, 1.2],
        [0.03 * s, 0.165 * s, alabaster],
        [0.045 * s, 0.17 * s, alabaster],
        [0.045 * s, 0.2 * s, alabaster, 1.1],
        [0, 0.205 * s, alabaster],
      ],
      10,
    );
    rect(alabaster, x, y + 0.06 * s, z + 0.067 * s, 0.06 * s, 0.05 * s, 1.05);
  }
  function shop() {
    // Two stepped cabinets in the solid cells behind the clerk.
    for (const x of [15.1, 17.42]) {
      const w = 1.5;
      slab(petrol, x, 0.28, 1.02, w, 0.56, 0.72, 0.07);
      slab(gold, x, 0.57, 1.02, w + 0.05, 0.04, 0.76, 0.07);
      for (const s of sides) {
        slab(copper, x + s * (w / 2 - 0.04), 1.15, 0.9, 0.08, 1.2, 0.5, 0.03);
        bead(gold, x + s * (w / 2 - 0.04), 1.8, 0.9, 0.06);
      }
      plaque(ink, x, 1.15, 0.7, w - 0.1, 1.16, 0.05, 0.03);
      for (let j = 0; j < 3; j++) {
        const y = 0.6 + j * 0.4,
          z = 1.1 - j * 0.13;
        if (j) {
          slab(copper, x, y - 0.025, z - 0.06, w - 0.1, 0.05, 0.42, 0.02);
          slab(gold, x, y - 0.02, z + 0.145, w - 0.1, 0.035, 0.025, 0.01);
        }
        for (let i = 0; i < 6; i++) {
          const X = x + (i - 2.5) * 0.22,
            kind = (j + (x > 16 ? 1 : 0)) % 3;
          if (kind === 0)
            potion(X, y, z, [0x8d5bd6, 0xf06a9a, 0xffa63c, 0x4aa8ef, 0xffd34d, 0x47c78a][i], 1.12);
          if (kind === 1)
            ball(X, y + 0.085, z, 0.082, [vermilion, 0x2a7de0, 0x333a4f][Math.floor(i / 2)], 0.4, 12);
          if (kind === 2) {
            slab([gold, mint, silk][i % 3], X, y + 0.1, z, 0.16, 0.2, 0.12, 0.02);
            jewel(alabaster, X, y + 0.1, z + 0.063, 0.045, 0.055);
          }
        }
      }
      for (let i = 0; i < 3; i++)
        at(x + (i - 1) * 0.44, 0.3, 1.385, () => {
          plaque(jade, 0, 0, 0, 0.38, 0.34, 0.03, 0.04);
          jewel(gold, 0, 0, 0.02, 0.05, 0.08);
        });
    }
    finish("League shop • potions, balls and remedies");
    // Scalloped awning, blue and cream, with an enamel MART board.
    const x0 = 13.98,
      x1 = 18.3,
      n = 13,
      w = (x1 - x0) / n;
    for (let i = 0; i < n; i++) {
      const c = i % 2 ? alabaster : 0x2169c4,
        X = x0 + (i + 0.5) * w;
      const strip = (u, v) => [
        X + (u - 0.5) * w,
        3.02 - 0.5 * v ** 1.15,
        F + 0.1 + 0.52 * v + 0.03 * sin(PI * u),
        c,
        0.82 + 0.28 * v,
      ];
      const first = ids.length;
      sheet(3, 4, strip);
      sheet(5, 2, (u, v) => [
        X + (u - 0.5) * w,
        2.52 - v * 0.16 * sin(PI * min(1, max(0, u))) ** 0.55 - 0.015 * v,
        F + 0.62 + 0.03 * sin(PI * u),
        c,
        0.92,
      ]);
      for (let k = first; k < ids.length; k += 3) [ids[k + 1], ids[k + 2]] = [ids[k + 2], ids[k + 1]];
    }
    slab(gold, (x0 + x1) / 2, 3.04, F + 0.1, x1 - x0 + 0.1, 0.07, 0.12, 0.03);
    at(
      16.15,
      2.92,
      F + 0.48,
      () => {
        plaque(gold, 0, 0, 0, 2.3, 0.56, 0.1, 0.18);
        plaque(0x123f78, 0, 0, 0.035, 2.18, 0.45, 0.08, 0.15);
        label("MART", 0, 0, 0.08, 0.32, tint(alabaster, 1.3));
        for (const s of sides) seal(s * 0.86, 0, 0.078, 0.14, azure, alabaster, 24);
      },
      0,
      -0.28,
    );
    finish("League shop • striped awning and sign");
  }

  // BALUSTRADE. Vase-turned bronze between marble piers. The front run is
  // lower, so row 11 and the entrance stay in view.
  function baluster(x, y, z, h) {
    const r = 0.062;
    lathe(
      x,
      y,
      z,
      [
        [r, 0, bronze, 0.7],
        [r, 0.03, gold],
        [r * 0.5, 0.07, bronze],
        [r * 1.15, h * 0.32, copper, 1.1],
        [r * 0.95, h * 0.46, bronze],
        [r * 0.42, h * 0.74, bronze],
        [r * 0.85, h * 0.82, gold],
        [r * 0.5, h * 0.88, bronze],
        [r, h, gold],
      ],
      9,
    );
  }
  function rail(x0, z0, x1, z1, h) {
    const along = x1 !== x0,
      l = hypot(x1 - x0, z1 - z0),
      x = (x0 + x1) / 2,
      z = (z0 + z1) / 2;
    const piece = (c, y, w, H, r) => slab(c, x, y, z, along ? l : w, H, along ? w : l, r);
    piece(sand, 0.05, 0.34, 0.12, 0.04);
    piece(alabaster, 0.13, 0.38, 0.05, 0.05);
    for (let i = 0, n = Math.max(1, Math.round(l / 0.27)); i < n; i++)
      baluster(x0 + ((x1 - x0) * (i + 0.5)) / n, 0.155, z0 + ((z1 - z0) * (i + 0.5)) / n, h - 0.2);
    piece(bronze, h - 0.02, 0.22, 0.06, 0.03);
    piece(alabaster, h + 0.045, 0.32, 0.08, 0.07);
    piece(gold, h + 0.09, 0.12, 0.02, 0.03);
  }
  function pier(x, z, h, lamp = true) {
    slab(sand, x, h / 2, z, 0.4, h, 0.4, 0.05);
    slab(alabaster, x, 0.1, z, 0.5, 0.2, 0.5, 0.06);
    slab(gold, x, 0.22, z, 0.46, 0.04, 0.46, 0.05);
    slab(alabaster, x, h + 0.04, z, 0.52, 0.1, 0.52, 0.07);
    slab(gold, x, h + 0.1, z, 0.4, 0.03, 0.4, 0.06);
    for (const [dx, dz, yaw] of [
      [0, 0.2, 0],
      [0.2, 0, half],
      [-0.2, 0, -half],
    ])
      at(
        x + dx,
        h * 0.58,
        z + dz,
        () => {
          plaque(petrol, 0, 0, 0, 0.27, h * 0.5, 0.02, 0.03);
          jewel(gold, 0, 0, 0.014, 0.07, 0.1);
        },
        yaw,
      );
    if (!lamp) {
      lathe(
        x,
        h + 0.11,
        z,
        [
          [0.12, 0, bronze, 0.7],
          [0.14, 0.03, gold],
          [0.06, 0.07, copper],
          [0.13, 0.15, gold],
          [0.1, 0.22, gold, 1.1],
          [0.03, 0.27, glint],
          [0, 0.32, glint],
        ],
        14,
      );
      return;
    }
    lathe(
      x,
      h + 0.11,
      z,
      [
        [0.12, 0, bronze, 0.7],
        [0.13, 0.03, gold],
        [0.06, 0.07, copper],
        [0.12, 0.13, gold],
        [0.13, 0.16, gold, 0.8],
      ],
      14,
    );
    lathe(
      x,
      h + 0.27,
      z,
      [
        [0.1, 0, tint(tangerine, 1.2)],
        [0.165, 0.1, tint(glint, 1.45)],
        [0.15, 0.2, tint(alabaster, 1.7)],
        [0.08, 0.28, tint(alabaster, 1.8)],
        [0.09, 0.285, gold],
        [0.03, 0.33, gold],
        [0, 0.4, glint],
      ],
      14,
    );
    for (let i = 0; i < 4; i++)
      at(
        x,
        h + 0.27,
        z,
        () =>
          tube(
            bronze,
            0.012,
            [
              [0, 0, 0.105],
              [0, 0.1, 0.178],
              [0, 0.2, 0.162],
              [0, 0.28, 0.09],
            ],
            6,
            4,
          ),
        i * half + PI / 4,
      );
  }
  function balustrade() {
    const west = -0.86,
      east = width - 0.14,
      h = 0.74;
    for (const [z0, z1, gap] of [
      [1.7, 3.8],
      [3.8, 5.95],
      [8.1, 9.85],
      [9.85, 11.55],
    ])
      rail(west, z0, west, z1, h);
    for (const z of [3.8, 5.95, 8.1, 9.85]) pier(west, z, 0.84);
    finish("Balustrade • west bronze and lamps");
    for (const [z0, z1] of [
      [1.7, 3.8],
      [3.8, 5.9],
      [5.9, 8],
      [8, 9.85],
      [9.85, 11.55],
    ])
      rail(east, z0, east, z1, h);
    for (const z of [3.8, 5.9, 8, 9.85]) pier(east, z, 0.84);
    finish("Balustrade • east bronze and lamps");
    const z = south + 0.32,
      low = 0.4;
    for (const [a, b] of [
      [west, 2.55],
      [2.55, 5.3],
      [5.3, 7.95],
    ])
      rail(a, z, b, z, low);
    for (const x of [2.55, 5.3]) pier(x, z, 0.46, false);
    pier(7.95, z, 0.52);
    finish("Balustrade • south-west run");
    for (const [a, b] of [
      [11.05, 13.7],
      [13.7, 16.35],
      [16.35, east],
    ])
      rail(a, z, b, z, low);
    for (const x of [13.7, 16.35]) pier(x, z, 0.46, false);
    pier(11.05, z, 0.52);
    finish("Balustrade • south-east run");
  }

  // Standards of the Elite Four outside each rail. Their poles sit past
  // the parapet, and never cross a playable tile.
  function standards() {
    const four = [
      [0x4a3a63, 0x231c36, "night"],
      [0x8a4bb5, 0x3c2160, "spirit"],
      [0x2aa6cc, 0x174b78, "ice"],
      [0x2b57ad, 0x182b63, "dragon"],
    ];
    for (const s of sides) {
      const x = s < 0 ? -1.2 : width + 0.2;
      [2.75, 4.88, s < 0 ? 8.98 : 6.95, s < 0 ? 10.72 : 8.95].forEach((z, i) => {
        slab(sand, x, 0.1, z, 0.4, 0.22, 0.4, 0.06);
        lathe(
          x,
          0.2,
          z,
          [
            [0.12, 0, bronze, 0.7],
            [0.12, 0.05, gold],
            [0.05, 0.12, gold],
            [0.036, 0.2, bronze],
            [0.036, 2.2, copper, 1.1],
            [0.07, 2.22, gold],
            [0.05, 2.28, gold],
          ],
          10,
        );
        ball(x, 2.58, z, 0.11, vermilion, 0.4, 14);
        const [c, d, mark] = four[i];
        banner(x + s * 0.43, 2.24, z + 0.02, 0.66, 1.45, c, d, mark);
      });
      finish(s < 0 ? "Elite standards • west" : "Elite standards • east");
    }
  }

  // Champion's flame in the two clipped corners of the room.
  function brazier(x, z) {
    moulding(box(x - 0.4, x + 0.4, z - 0.4, z + 0.4, 0.12), [
      [0, 0, sand, 0.6],
      [0.1, 0, sand],
      [0.13, 0.05, gold],
      [0.17, 0.05, gold],
      [0.2, 0.1, alabaster],
      [0.44, 0.13, alabaster],
      [0.48, 0.06, gold],
      [0.54, 0.06, alabaster, 1.05],
    ]);
    lathe(
      x,
      0.54,
      z,
      [
        [0.14, 0, bronze, 0.7],
        [0.08, 0.08, gold],
        [0.07, 0.15, bronze],
        [0.2, 0.22, copper],
        [0.36, 0.37, bronze, 1.1],
        [0.4, 0.43, gold, 1.1],
        [0.36, 0.44, gold],
        [0.32, 0.4, ink],
        [0, 0.4, tint(vermilion, 1.2)],
      ],
      24,
    );
    for (let i = 0; i < 11; i++) {
      const a = i * 2.4,
        d = i ? 0.2 * sqrt(i / 11) : 0,
        h = 0.52 * (1 - i * 0.045);
      at(
        x + d * sin(a),
        0.93,
        z + d * cos(a),
        () => {
          const c = [tint(0xfff0a0, 1.9), tint(gold, 1.6), tint(tangerine, 1.5), tint(vermilion, 1.35)][
            min(3, Math.floor(i / 3))
          ];
          lathe(
            0,
            0,
            0,
            [
              [0.03, 0, tint(vermilion, 1.3)],
              [0.095, h * 0.22, c],
              [0.07, h * 0.5, c, 1.1],
              [0.028, h * 0.8, c, 1.2],
              [0, h, tint(glint, 1.6)],
            ],
            11,
          );
        },
        a,
        0.12 * cos(a),
        -0.14 * sin(a),
      );
    }
    for (let i = 0; i < 8; i++)
      at(
        x,
        0.92,
        z,
        () => at(0, 0, 0.375, () => jewel(i % 2 ? vermilion : mint, 0, 0, 0, 0.05, 0.05)),
        (i * tau) / 8,
      );
  }

  function lounge() {
    for (const [x, z, west] of [
      [3.5, 10.52, true],
      [15.5, 8.5, false],
    ]) {
      for (const s of sides)
        for (const t of sides)
          lathe(
            x + s * 0.56,
            0,
            z + t * 0.56,
            [
              [0.09, 0, gold, 0.7],
              [0.1, 0.05, gold],
              [0.05, 0.1, bronze],
              [0.085, 0.3, copper, 1.1],
              [0.05, 0.46, bronze],
              [0.11, 0.56, gold],
            ],
            12,
          );
      moulding(box(x - 0.86, x + 0.86, z - 0.8, z + 0.8, 0.34), [
        [0.52, 0.1, bronze, 0.6],
        [0.58, 0.02, copper],
        [0.64, 0, gold, 0.9],
        [0.68, 0, gold, 1.1],
        [0.7, 0.04, petrol, 0.8],
        [0.7, 0.1, petrol],
        [0.704, 0.11, 0x2a8f98],
      ]);
      // Reflections etched into the glass, clipped short of the brass.
      flat(x, 0.71, z, () => {
        for (const [a, w] of [
          [-0.42, 0.1],
          [-0.27, 0.04],
          [0.3, 0.13],
        ])
          leaf(
            0x7cd8d2,
            0,
            [
              [a - w - 0.28, -0.42],
              [a - 0.28, -0.42],
              [a + 0.28, 0.42],
              [a - w + 0.28, 0.42],
            ],
            1,
          );
        arc(gold, 0, 0, 0.002, 0.5, 0.52, 0, tau, 48);
      });
      at(x, 0.714, z, () => (west ? tableau() : trophy()));
      finish(west ? "Lounge • glass table and strategy notes" : "Lounge • glass table and league cup");
    }
    for (let z = 4; z < height; z++)
      for (let x = 0; x < width; x++) {
        const id = map.tile(x, z);
        if (id !== 0x226 && id !== 0x234) continue;
        const c = id === 0x226 ? silk : 0xe9a21f,
          d = id === 0x226 ? claret : 0xa8621c;
        flat(x, 0.004, z, () => {
          arc(0x8a5a45, 0.02, -0.03, 0, 0, 0.47, 0, tau, 36, 0.8);
          arc(d, 0, 0, 0.004, 0, 0.43, 0, tau, 36);
          arc(gold, 0, 0, 0.008, 0.37, 0.4, 0, tau, 36);
          arc(c, 0, 0, 0.008, 0, 0.37, 0, tau, 36);
          for (let i = 0; i < 12; i++)
            line(
              d,
              0.012,
              0.12 * cos((i * tau) / 12),
              0.12 * sin((i * tau) / 12),
              0.34 * cos((i * tau) / 12),
              0.34 * sin((i * tau) / 12),
              0.012,
            );
          for (let i = 0; i < 12; i++)
            jewel(
              i % 2 ? glint : alabaster,
              0.3 * cos(((i + 0.5) * tau) / 12),
              0.3 * sin(((i + 0.5) * tau) / 12),
              0.013,
              0.028,
              0.028,
              0.002,
            );
          seal(0, 0, 0.013, 0.125, id === 0x226 ? vermilion : tangerine, alabaster, 18);
        });
      }
    finish("Lounge • quilted floor cushions");
    for (const x of [0, width - 1]) {
      brazier(x, height - 1.02);
      finish("Champion's flame " + x);
    }
  }
  function tableau() {
    // Someone has been planning a team: battle diagram, balls and tea.
    at(
      -0.12,
      0.002,
      0.02,
      () => {
        slab(cream, 0, 0.008, 0, 0.86, 0.014, 0.58, 0.02, 0.005);
        flat(0, 0.017, 0, () => {
          rect(jade, 0, 0.04, 0, 0.74, 0.36, 1);
          arc(alabaster, 0, 0.04, 0.003, 0.1, 0.115, 0, tau, 24);
          rect(alabaster, 0, 0.04, 0.003, 0.014, 0.36);
          for (const [x, y, c] of [
            [-0.25, 0.12, vermilion],
            [-0.18, -0.04, gold],
            [0.2, 0.12, azure],
            [0.27, -0.04, 0xb46be0],
          ])
            arc(c, x, y, 0.004, 0, 0.035, 0, tau, 12);
          line(alabaster, 0.005, -0.2, 0.11, 0.12, 0.08, 0.012);
          for (let i = 0; i < 2; i++)
            line(0x9c7a6a, 0.002, -0.35, -0.19 - i * 0.045, 0.3, -0.19 - i * 0.045, 0.012);
        });
        slab(vermilion, 0.5, 0.02, 0.12, 0.024, 0.024, 0.3, 0.01);
      },
      0.16,
    );
    for (let i = 0; i < 3; i++)
      ball(0.42 + i * 0.015, 0.085, -0.42 + i * 0.19, 0.082, [vermilion, 0x2a7de0, ink][i], 0.5, 14);
    lathe(
      -0.5,
      0,
      0.4,
      [
        [0.17, 0, alabaster, 0.8],
        [0.18, 0.02, alabaster],
        [0.09, 0.022, sand],
        [0.07, 0.03, jade],
        [0.1, 0.13, jade, 1.1],
        [0.09, 0.135, ink],
        [0, 0.12, copper],
      ],
      18,
    );
    tube(
      jade,
      0.015,
      [
        [-0.6, 0.06, 0.4],
        [-0.655, 0.075, 0.4],
        [-0.655, 0.11, 0.4],
        [-0.6, 0.12, 0.4],
      ],
      8,
      5,
    );
    slab(claret, -0.42, 0.03, -0.45, 0.4, 0.055, 0.28, 0.02);
    slab(blue, -0.4, 0.085, -0.44, 0.36, 0.05, 0.26, 0.02);
    seal2(-0.4, 0.113, -0.44, 0.07);
  }
  const seal2 = (x, y, z, r) => flat(x, y, z, () => seal(0, 0, 0, r, vermilion, alabaster, 16));
  function trophy() {
    slab(claret, 0, 0.05, -0.06, 0.44, 0.1, 0.44, 0.05);
    slab(gold, 0, 0.11, -0.06, 0.36, 0.03, 0.36, 0.05);
    lathe(
      0,
      0.12,
      -0.06,
      [
        [0.13, 0, gold, 0.8],
        [0.14, 0.03, gold],
        [0.05, 0.07, gold],
        [0.035, 0.15, gold],
        [0.07, 0.19, glint],
        [0.05, 0.22, gold],
        [0.13, 0.3, gold],
        [0.185, 0.43, gold, 1.08],
        [0.19, 0.55, gold],
        [0.215, 0.57, glint],
        [0.215, 0.59, glint],
        [0.18, 0.62, gold],
        [0.12, 0.67, gold, 1.1],
        [0.04, 0.7, glint],
        [0.03, 0.72, gold],
      ],
      24,
    );
    ball(0, 0.905, -0.06, 0.085, vermilion, 0.5, 18);
    for (const s of sides)
      tube(
        gold,
        0.02,
        [
          [s * 0.19, 0.62, -0.06],
          [s * 0.32, 0.62, -0.06],
          [s * 0.31, 0.48, -0.06],
          [s * 0.15, 0.4, -0.06],
        ],
        12,
        6,
      );
    at(0, 0.53, 0.125, () => seal(0, 0, 0, 0.075, vermilion, alabaster, 18), 0, -0.15);
    for (const [x, z, y] of [
      [-0.45, 0.3, 0.15],
      [0.42, 0.34, -0.3],
    ])
      at(
        x,
        0.012,
        z,
        () => {
          slab(cream, 0, 0, 0, 0.36, 0.016, 0.26, 0.02, 0.005);
          flat(0, 0.01, 0, () => {
            rect(x < 0 ? azure : tangerine, 0, 0.03, 0, 0.3, 0.12);
            for (let i = 0; i < 2; i++)
              line(0x9c7a6a, 0, -0.13, -0.055 - i * 0.035, 0.12, -0.055 - i * 0.035, 0.01);
          });
        },
        y,
      );
    for (let i = 0; i < 9; i++)
      sheetLeaf(0, 0.1, -0.06, (i * tau) / 9 + 0.2, 0.34, 0.08, 0.06, i % 2 ? 0x3fa05a : 0x86c244);
  }

  // Stair to the terrace below. Treads widen as they fall.
  function descent() {
    const z0 = south + 0.54,
      rise = 0.17,
      run = 0.3,
      n = 7;
    slab(claret, exit, 0.003, south + 0.3, 1.5, 0.02, 0.7, 0.02, 0.006);
    for (const s of sides) slab(gold, exit + s * 0.7, 0.013, south + 0.3, 0.03, 0.012, 0.7, 0.01, 0.004);
    for (let i = 0; i < n; i++) {
      const y = -0.02 - (i + 0.4) * rise,
        z = z0 + run * i,
        w = 2.6 + 0.1 * i;
      slab(sand, exit, y - 0.42, z + 0.2, w, 0.8, 0.42, 0.05);
      slab(i % 2 ? alabaster : cream, exit, y - 0.04, z + 0.2, w + 0.08, 0.08, 0.46, 0.05);
      slab(gold, exit, y + 0.004, z + 0.4, w - 0.1, 0.012, 0.03, 0.01, 0.004);
      slab(claret, exit, y + 0.006, z + 0.19, 1.5, 0.02, 0.42, 0.02, 0.006);
      for (const s of sides) {
        slab(gold, exit + s * 0.7, y + 0.016, z + 0.19, 0.03, 0.012, 0.42, 0.01, 0.004);
        if (i < n - 1) baluster(exit + s * (w / 2 - 0.14), y, z + 0.2, 0.46);
      }
    }
    // The raked rail is parallel to the nosing, and lands on a lit newel.
    for (const s of sides) {
      const level = (t) => 0.46 - (t + 0.4) * rise,
        out = (t) => exit + s * (1.16 + 0.05 * t);
      const path = [-0.2, 1.5, 3.5, 5.6].map((t) => [out(t), level(t) + 0.01, z0 + 0.2 + run * t]);
      tube(bronze, 0.062, path, 14, 10);
      tube(
        alabaster,
        0.075,
        path.map(([x, y, z]) => [x, y + 0.065, z]),
        14,
        10,
      );
      tube(
        gold,
        0.026,
        path.map(([x, y, z]) => [x, y + 0.135, z]),
        14,
        6,
      );
      at(0, -0.02 - (n - 0.6) * rise, 0, () => pier(out(n - 1), z0 + run * (n - 1) + 0.16, 0.52));
    }
    finish("Terrace stair • runner and swept rails");
  }

  // Shared Hoenn equipment, in the enamel of the League. The Center layout
  // sits five columns west here, with the PC on column 6.
  function equipment() {
    const store = new T.Group();
    const layout = {
      width: 14,
      height: 9,
      events: [],
      signs: [],
      connections: [],
      tile: () => 0,
      solid: () => false,
      warps: [
        { x: 6, z: 8, to: "" },
        { x: 7, z: 8, to: "" },
        { x: 1, z: 6, to: "16.14" },
      ],
    };
    let seed = 1610;
    center(
      { T, root: store, map: layout, random: () => (seed = (seed * 16807) % 2147483647) / 2147483647 },
      {
        view: "pass",
        enamel: 0x17626c,
        lining: mint,
        bloom: 0xff7064,
        roof: claret,
        sky: azure,
        hills: jade,
      },
    );
    const take = (label, dx, dz, keep) => {
      const mesh = store.getObjectByName(label),
        g = keep ? mesh.geometry.clone() : mesh.geometry;
      if (keep) {
        const x = g.attributes.position,
          list = [];
        for (let i = 0; i < g.index.count; i += 3) {
          const f = [0, 1, 2].map((j) => g.index.getX(i + j));
          if (keep(x.getX(f[0]))) list.push(...f);
        }
        const used = [...new Set(list)],
          order = new Map(used.map((k, i) => [k, i]));
        for (const key of Object.keys(g.attributes)) {
          const a = g.attributes[key];
          g.setAttribute(
            key,
            new T.Float32BufferAttribute(
              used.flatMap((k) => [a.getX(k), a.getY(k), a.getZ(k)]),
              3,
            ),
          );
        }
        g.setIndex(list.map((k) => order.get(k)));
      }
      const m = new T.Mesh(g, material);
      m.name = label + (keep ? " " + dx : "");
      m.position.set(dx, 0, dz);
      m.castShadow = m.receiveShadow = true;
      root.add(m);
    };
    take("Restoration bay • six ports", -5, 0);
    take("Upstairs • comb plate, steps and handrails", 0, stairs.z - 6);
    take("Storage PC and intake console", -4.06, 0.04, (x) => x > 9.1);
    take("Storage PC and intake console", -4.06, 0, (x) => x <= 9.1);
    const kit = interiorKit({ root, map }, { enamel: 0x17626c, lining: mint, bloom: 0xff5a48 });
    for (const [x, z, citrus] of [
      [1, 11, false],
      [2, 11, true],
      [17, 7, true],
      [18, 7, false],
    ])
      kit.plant(x, z - 0.06, { scale: 0.86, citrus, yaw: x * 0.8 });
  }

  foundation();
  floor();
  carpet();
  insignia();
  walls();
  gateway();
  gateBanners();
  lancet(6, 2.1);
  atlas();
  counter(1);
  counter(-1);
  reception();
  shop();
  equipment();
  balustrade();
  standards();
  lounge();
  descent();
}
