import { aside } from "../ledgeLand.mjs";
// Route 113 • the ash road from Route 111 to Fallarbor
export const name = "Route 113";

// Live object graphics take precedence over these town rigs. The Max Ether,
// Super Repel and Hyper Potion (6, 7, 12) belong to the removable prop pass.
export const actors = {
  1: 3,
  2: 8,
  3: 3,
  4: 3,
  5: 7, // Ninja Boy, Gentleman, Jaylen, Dillon, Madeline
  8: 3,
  9: 3,
  10: 1,
  11: 1, // Lao, Lung, Tori, Tia
  13: 2,
  14: 3,
  15: 1,
  16: 2, // Wyatt, Lawrence, Sophie, Coby
};

export default function route113({ T, root, map, random, path, flower, buildings }) {
  const { cos, sin, PI, floor, round, abs, min, max, sqrt, hypot } = Math;
  const { lerp, smoothstep: smooth, clamp } = T.MathUtils;
  const tau = 2 * PI;
  const range = (a, b) => lerp(a, b, random());
  const jitter = (r) => range(-r, r);
  const pick = (a) => a[floor(random() * a.length)];
  const ink = 0x292640,
    bark = 0x613638,
    redwood = 0x914233,
    cedar = 0xbe6739;
  const honey = 0xec9f43,
    gold = 0xffcd6a,
    cream = 0xffedbb,
    white = 0xfffee2;
  const deep = 0x193e4c,
    pine = 0x176057,
    jade = 0x30816b;
  const basalt = 0x886471,
    pumice = 0xc69884,
    dust = 0xe8d3b8;
  const coral = [0xff7753, 0xffaf82, 0xffdd91, 0xfff4cc];
  const butter = [0xffb621, 0xffd449, 0xffe596, 0xfffae8];
  const shoots = [0x458348, 0x629733, 0x90bc46, 0xbacd51];
  const pigments = new Map();
  function paint(c) {
    if (c.isColor) return c;
    if (!pigments.has(c)) pigments.set(c, new T.Color(c));
    return pigments.get(c);
  }
  const mix = (a, b, t) => paint(a).clone().lerp(paint(b), t);

  // Indexed meshes in the field renderer's five-tile culling cells. Ground
  // and fine vegetation receive the same foot shadows as Littleroot.
  const cells = new Map();
  let g;
  function at(x, z, material = 0) {
    const id = floor((x + 0.5) / 5) + floor((z + 0.5) / 5) * 64 + material * 4096;
    if (!cells.has(id)) cells.set(id, { material, p: [], c: [], i: [] });
    g = cells.get(id);
  }
  function point(x, y, z, tint, value = 1) {
    const c = paint(tint);
    g.c.push(value * c.r, value * c.g, value * c.b);
    return g.p.push(x, y, z) / 3 - 1;
  }
  function quad(a, b, c, d) {
    g.i.push(a, b, c, a, c, d);
  }
  function join(a, b, n) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      quad(a + i, b + i, b + j, a + j);
    }
  }
  function cap(a, n, top) {
    for (let i = 2; i < n; i++) {
      if (top) g.i.push(a, a + i, a + i - 1);
      else g.i.push(a, a + i - 1, a + i);
    }
  }
  // A profile runs from heel to crown. Keep a common silhouette through
  // the rings so the flecks of light break over the ridges of the form.
  function turn(x, y, z, w, h, d, rows, n = 8, rough = 0) {
    const phase = x * 5.3 + z * 4.1;
    let last;
    for (const [v, radius, c, light = 1] of rows) {
      const first = g.p.length / 3;
      for (let i = 0; i < n; i++) {
        const a = (tau * i) / n + phase;
        const chip = sin(3 * a + phase + v * 0.52) + 0.48 * cos(5 * a - z);
        const f = radius * (1 + rough * chip);
        point(
          x + w * (cos(a) * f + rough * v * cos(phase)),
          y + h * (v + rough * radius * (0.51 * sin(a + z) + 0.32 * chip)),
          z + d * sin(a) * f,
          c,
          light * (1 + rough * chip),
        );
      }
      if (last !== undefined) join(last, first, n);
      else if (y + v * h > 0) cap(first, n, false);
      last = first;
    }
    cap(last, n, true);
  }
  function oval(x, y, z, w, h, d, c, n = 7) {
    turn(
      x,
      y,
      z,
      w,
      h,
      d,
      [
        [-1, 0.28, c, 0.56],
        [-0.23, 1, c, 0.78],
        [0.64, 0.81, c],
        [1, 0.27, c, 1.2],
      ],
      n,
    );
  }
  // Sweep a round or chamfered section around the centre line. The frame
  // follows the previous ring through bends in the cables and architraves.
  function sweep(nodes, radii, c, n = 6, depth = 0) {
    const p = nodes.map((v) => new T.Vector3(...v));
    const axis = new T.Vector3(),
      u = new T.Vector3(1, 0, 0),
      v = new T.Vector3();
    for (let i = 0; i < p.length; i++) {
      axis.subVectors(p[min(i + 1, p.length - 1)], p[max(0, i - 1)]).normalize();
      if (abs(u.dot(axis)) > 0.98) u.set(0, 1, 0);
      u.addScaledVector(axis, -u.dot(axis)).normalize();
      v.crossVectors(u, axis);
      const k = g.p.length / 3,
        r = Array.isArray(radii) ? radii[i] : radii;
      for (let j = 0; j < n; j++) {
        const a = ((j + 0.5) * tau) / n;
        const s = r * (depth ? clamp(2 * cos(a), -1, 1) : cos(a));
        const t = depth ? depth * clamp(2 * sin(a), -1, 1) : r * sin(a);
        point(
          p[i].x + s * u.x + t * v.x,
          p[i].y + s * u.y + t * v.y,
          p[i].z + s * u.z + t * v.z,
          c,
          0.91 + 0.09 * cos(a),
        );
      }
      if (i) join(k - n, k, n);
      else cap(k, n, false);
      if (i === p.length - 1) cap(k, n, true);
    }
  }
  const pole = (x, y, z, r, h, c, n) =>
    sweep(
      [
        [x, y, z],
        [x, y + h, z],
      ],
      r,
      c,
      n,
    );
  const wood = (a, b, w, d, c) => sweep([a, b], w / 2, c, 8, d / 2);
  const plank = (x, y, z, w, h, d, c) => wood([x, y - h / 2, z], [x, y + h / 2, z], w, d, c);
  function stone(x, z, r, h, c, y = -0.02, ratio = 0.79) {
    turn(
      x,
      y,
      z,
      r,
      h,
      r * ratio,
      [
        [0, 1, c, 0.38],
        [0.55, 0.93, c, 0.76],
        [0.89, 0.68, c],
        [1, 0.41, mix(c, dust, 0.32)],
      ],
      7,
      0.126,
    );
  }
  function leaf(x, y, z, a, len, h, w, c) {
    const u = cos(a),
      v = sin(a);
    const p = (s, t, b, l) =>
      point(x + u * len * s - v * w * t, y + h * s + w * b, z + v * len * s + u * w * t, c, l);
    const k = p(0, 0, 0, 0.35);
    p(0.47, -1, 0.71, 0.71);
    p(0.44, 0, 1.28, 1.14);
    p(0.47, 1, 0.87, 0.91);
    p(1, 0, 0, 1.2);
    g.i.push(k, k + 2, k + 1, k, k + 3, k + 2, k + 1, k + 2, k + 4, k + 2, k + 3, k + 4);
  }
  function rosette(x, y, z, s, colors = shoots, n = 9) {
    const a = random() * tau;
    for (let i = 0; i < n; i++) {
      const t = i / n;
      leaf(
        x,
        y,
        z,
        a + i * 2.4,
        s * (1 - 0.58 * t),
        s * (0.09 + 0.9 * t),
        s * range(0.16, 0.28),
        pick(colors),
      );
    }
  }

  // Warm loam and young leaves show through at each weather boundary.
  // Only Fallarbor AshGrass bears powder. AshField (218) is bare ground.
  // 1130 is a batch tag, mapped back to grass (6) by AshField.swift.
  const coat = 1130;
  const ash = (x, z) => smooth(x + 0.45 * sin(z * 2), 13.5, 20) * (1 - smooth(x + 0.72 * sin(z), 85, 94));
  const tall = (x, z) => map.tile(x, z) === 0x20a;
  const wind = (x, z) =>
    0.47 * sin(x * 2.6 + z * 4.3 + sin(3 * x - z)) +
    0.35 * cos(z * 2.1 - x * 1.1) +
    0.18 * sin(x * 8 + z * 11);
  // Suppress the common green tufts below the custom coat of ash.
  path(
    [
      [-1, 9.5],
      [map.width, 9.5],
    ],
    11,
  );
  const tracks = [];
  function trail(r, points) {
    for (let i = 1; i < points.length; i++) {
      const [x, z] = points[i - 1],
        u = points[i][0] - x,
        v = points[i][1] - z;
      tracks.push({ x, z, u, v, r, len: u * u + v * v });
    }
  }
  trail(0.88, [
    [-1, 10.4],
    [2.4, 10.2],
    [6.9, 10],
    [10, 10.08],
    [13, 10.56],
    [15, 11.65],
    [18.6, 11.74],
    [21.8, 10.8],
  ]);
  trail(0.47, [
    [7, 6.25],
    [7, 9.6],
    [7.16, 13.5],
  ]);
  trail(0.51, [
    [14.93, 11.44],
    [14.44, 13.45],
    [14.72, 15.06],
  ]);
  trail(0.71, [
    [32.6, 12],
    [34.7, 11.32],
    [36.22, 10.7],
    [36.44, 8.86],
    [34.9, 7.16],
    [33.2, 6.47],
    [33, 5],
  ]);
  trail(0.53, [
    [33.34, 6.55],
    [31.25, 6.65],
    [29.22, 6.1],
    [27.69, 6.9],
  ]);
  trail(0.72, [
    [35.14, 11.74],
    [37.93, 12.86],
    [40.73, 13.04],
    [41.92, 14.18],
  ]);
  trail(0.62, [
    [43.13, 7.8],
    [45.29, 7.51],
    [46.71, 8.2],
    [47.44, 9.35],
    [50.1, 10],
    [52.4, 10.71],
    [54.44, 11.61],
  ]);
  trail(0.46, [
    [47.55, 9.08],
    [47.5, 5.83],
  ]);
  trail(0.45, [
    [56.1, 4.89],
    [57.1, 4.55],
    [58.74, 5.15],
    [60, 5.16],
  ]);
  trail(0.74, [
    [58.91, 9.14],
    [61.41, 8.91],
    [63.21, 9.46],
    [64.61, 11.12],
    [68.52, 11.22],
    [71.43, 10.48],
    [73.05, 10.16],
  ]);
  trail(0.45, [
    [69.38, 3.58],
    [70.13, 5.23],
    [74.79, 5.7],
    [78.98, 5.33],
  ]);
  trail(0.88, [
    [83.24, 9.78],
    [86.3, 9.39],
    [90.31, 8.93],
    [94.6, 9.44],
    [97.41, 9.03],
    [100.2, 8.38],
  ]);
  trail(0.46, [
    [86.1, 9.7],
    [86.96, 7.67],
    [87.87, 6.08],
  ]);
  function margin(x, z) {
    let d = 4;
    for (const t of tracks) {
      const a = x - t.x,
        b = z - t.z;
      if (abs(a) > abs(t.u) + 4 || abs(b) > abs(t.v) + 4) continue;
      const k = clamp((a * t.u + b * t.v) / t.len, 0, 1);
      d = min(d, hypot(a - k * t.u, b - k * t.v) - t.r);
    }
    return d + wind(x, z) * 0.16 + 0.045 * sin(x * 11 - z * 18);
  }
  // Bilinear weights at the edge of a drift soften the silhouette without
  // changing which tile owns its blades. Bias shadow toward the west.
  function coverage(x, z, test) {
    const a = floor(x),
      b = floor(z);
    const u = smooth(x - a, 0.22, 0.78),
      v = smooth(z - b, 0.22, 0.78);
    return lerp(lerp(+test(a, b), +test(a + 1, b), u), lerp(+test(a, b + 1), +test(a + 1, b + 1), u), v);
  }
  const solid = (x, z) => x >= 0 && x < map.width && z >= 0 && z < map.height && map.solid(x, z);
  function soil(x, z) {
    const f = wind(x, z),
      wave = 0.5 + 0.29 * sin(x * 0.86 + z * 1.43 + f) + 0.19 * f;
    const a = ash(x, z),
      rim = coverage(x + 0.26, z + 0.05, solid);
    const grass = coverage(x + 0.076 * f, z + 0.068 * sin(x * 4), tall);
    const road = 1 - smooth(margin(x, z), -0.21, 0.36);
    const meadow = x < 35 ? mix(0xc27a64, 0xeac28a, wave) : mix(0x72ae42, 0xbcd853, wave);
    const c = meadow.lerp(mix(0x89879f, 0xd3c2bf, wave), a);
    const moss = smooth(f + 0.7 * sin(x * 0.67 + z * 0.94) + rim, 0.51, 1.97);
    c.lerp(mix(0x72a83c, 0x74875b, a), moss * 0.88);
    c.lerp(mix(0xf2c579, 0xdfbaa0, a), road * (0.81 + 0.13 * f));
    c.lerp(mix(0x235556, 0x65905e, wave), grass * 0.94);
    c.lerp(paint(0x494154), rim * 0.62);
    return c;
  }
  // One shared lattice per patch. Its irregular interior breaks up the
  // long thin streams of grit. Boundary samples agree across patches.
  for (let z = 0; z < map.height; z += 5)
    for (let x = 0; x < map.width; x += 5) {
      at(x, z, 1);
      const n = 25;
      for (let j = 0; j <= n; j++)
        for (let i = 0; i <= n; i++) {
          const u = x - 0.5 + i / 5 + (i && i < n && j && j < n ? jitter(0.057) : 0);
          const v = z - 0.5 + j / 5 + (i && i < n && j && j < n ? jitter(0.057) : 0);
          const k = point(u, 0.012, v, soil(u, v), 0.97 + 0.049 * sin(u * 14 + v * 21));
          if (i && j) quad(k, k - n - 1, k - n - 2, k - 1);
        }
    }

  // Blades have an upright dark keel then bend into a common westerly
  // breeze. The high edge of each wave catches the powder first.
  function tuft(x, z, h, f, ashGrass) {
    const phase = tau * random();
    const base = ashGrass ? 0x133f48 : 0x365138;
    const mid = ashGrass ? mix(0x216361, 0x9bbda8, 0.49 + 0.48 * f) : pick(shoots);
    const tip = ashGrass ? mix(0x85c498, 0xf5f5ff, clamp(0.68 + 0.53 * f + jitter(0.21), 0.13, 1)) : 0xd7dc78;
    if (ashGrass) tip.b *= 1.27;
    const blades = ashGrass ? 5 : 3;
    for (let i = 0; i < blades; i++) {
      const a = phase + i * 2.4,
        u = cos(a),
        v = sin(a);
      const l = h * range(0.66, 1.17),
        w = (ashGrass ? 0.047 : 0.026) * range(0.79, 1.32);
      const dx = l * (0.58 * u - 0.31 - 0.29 * f),
        dz = l * (0.49 * v + 0.08);
      const k = point(x - v * w, 0.009, z + u * w, base);
      point(x + v * w, 0.009, z - u * w, base);
      point(x + dx * 0.27 - v * w * 0.71, l * 0.65, z + dz * 0.27 + u * w * 0.71, mid);
      point(x + dx * 0.27 + v * w * 0.71, l * 0.65, z + dz * 0.27 - u * w * 0.71, mid);
      point(x + dx, l, z + dz, tip, range(0.86, 1.15));
      g.i.push(k, k + 1, k + 2, k + 2, k + 1, k + 3, k + 2, k + 3, k + 4);
    }
  }
  function chip(x, z, r, hue) {
    const y = 0.014 + random() * 0.006,
      d = r * range(0.22, 0.64);
    const k = point(x - r, y, z + d * 0.4, hue, 0.79);
    point(x - r * 0.3, y, z + d, hue, 0.65);
    point(x + r, y, z - d * 0.25, hue, 0.96);
    point(x + r * 0.29, y, z - d, hue, 1.1);
    point(x, y + r * 0.19, z, hue, 1.09);
    for (let i = 0; i < 4; i++) g.i.push(k + i, k + ((i + 1) % 4), k + 4);
  }
  for (let z = 0; z < map.height; z++)
    for (let x = 0; x < map.width; x++) {
      if (tall(x, z)) {
        // Keep 23 x 5 x 5 consecutive vertices per site, in the existing
        // five-tile cells. The first root identifies the entire clump even
        // when a tip leans into another tile. No duplicate green mesh.
        for (let i = 0; i < 23; i++) {
          // A loose spiral gives every encounter tile a full central tuft.
          const r = sqrt(i / 23) * 0.55,
            a = 2.4 * i + wind(x, z);
          const u = x + clamp(cos(a) * r + jitter(0.079), -0.48, 0.48);
          const v = z + clamp(sin(a) * r + jitter(0.079), -0.48, 0.48),
            f = wind(u, v);
          at(x, z, coat);
          tuft(u, v, range(0.32, 0.48) + 0.09 * f, f, true);
          if (random() < 0.058) {
            at(x, z, 6); // Keep the seed heads separate from the blades.
            const y = 0.49 + f * 0.12;
            const k = point(u - 0.012, 0, v, pine);
            point(u + 0.012, 0, v, pine);
            point(u - 0.09, y, v, cream);
            g.i.push(k, k + 1, k + 2);
            for (let j = 0; j < 4; j++) {
              const a = u - 0.083 - j * 0.025,
                b = y - 0.066 + j * 0.04;
              const t = point(a, b - 0.032, v, 0xc69457);
              point(a + (j % 2 ? 0.057 : -0.047), b + 0.053, v, cream);
              point(a - 0.024, b + 0.07, v, white);
              g.i.push(t, t + 1, t + 2);
            }
          }
        }
        continue;
      }
      if (solid(x, z)) continue;
      const a = ash(x, z);
      at(x, z, 1);
      for (let i = 0; i < 11; i++) {
        const u = x + jitter(0.51),
          v = z + jitter(0.51);
        const edge = margin(u, v),
          f = wind(u, v);
        if (edge > -0.14 && random() < 0.3 + 0.41 * f + 0.53 * coverage(u + 0.3, v, solid) + 0.32 * (1 - a))
          tuft(u, v, range(0.09, 0.24), f, false);
        else if (random() < 0.43 + 0.22 * f) {
          const c =
            a > 0.4
              ? pick([dust, 0xa98c8b, 0xafa2a0, 0xe1ccbd, 0x837581])
              : pick([0xc17c57, 0xfcd583, 0xffdf95, 0xd8a571]);
          chip(u, v, (0.024 + 0.135 * random() ** 3) * (edge < -0.3 ? 0.64 : 1), c);
        }
      }
      if (map.tile(x, z) === 0x229) {
        // Identical low soot heaps for the buried trainers and hidden items.
        at(x, z);
        turn(
          x,
          0.012,
          z,
          0.48,
          0.145,
          0.38,
          [
            [0, 1, basalt],
            [0.34, 0.83, 0x948390],
            [0.79, 0.48, 0xb7a8ad],
            [1, 0.21, dust],
          ],
          11,
          0.12,
        );
        for (let i = 0; i < 7; i++) chip(x + jitter(0.48), z + jitter(0.43), range(0.04, 0.12), 0x847282);
      }
    }

  // A continuous lip follows the high side of each jump. The dark exposed
  // face and talus point downhill, including the bends in the switchbacks.
  // Lines are ordered with the drop on the right in map space.
  function ledge(nodes) {
    const sections = [];
    for (let i = 1; i < nodes.length; i++) {
      const [x, z] = nodes[i - 1],
        [u, v] = nodes[i];
      const count = Math.ceil(hypot(x - u, z - v) * 4);
      for (let j = 0; j < count; j++) sections.push([lerp(x, u, j / count), lerp(z, v, j / count)]);
    }
    sections.push(nodes.at(-1));
    const rows = [
      [-0.5, 0, 0x907877],
      [-0.36, 0.22, 0xbfa594],
      [-0.17, 0.345, dust],
      [0.11, 0.34, 0xd5ab91],
      [0.17, 0.255, 0x995f51],
      [0.128, 0.215, 0x643d47],
      [0.22, 0.159, 0x97595a],
      [0.33, 0.04, 0x603d4b],
      [0.44, 0, basalt],
    ];
    let prev;
    for (let i = 0; i < sections.length; i++) {
      const [x, z] = sections[i];
      const [a, b] = sections[max(0, i - 1)],
        [c, d] = sections[min(i + 1, sections.length - 1)];
      const length = hypot(d - b, c - a),
        nx = (b - d) / length,
        nz = (c - a) / length;
      const rough = jitter(0.064),
        h = 1 + jitter(0.156);
      const line = rows.map(([s, y, hue]) => [x + (s + rough) * nx, y * h, z + (s + rough) * nz, hue]);
      if (prev) {
        at(x, z);
        const k = g.p.length / 3;
        for (const edge of [prev, line]) for (const p of edge) point(...p);
        for (let j = 0; j < rows.length - 1; j++) {
          const q = k + j;
          quad(q, q + 1, q + 1 + rows.length, q + rows.length);
        }
        if (i === 1) cap(k, rows.length, true);
        if (i === sections.length - 1) cap(k + rows.length, rows.length, false);
        if (random() < 0.65)
          stone(
            x + 0.298 * nx,
            z + 0.298 * nz,
            range(0.088, 0.189),
            range(0.11, 0.28),
            pick([pumice, basalt, 0x98584b]),
          );
        if (random() < 0.61) rosette(x - 0.19 * nx, 0.28 * h, z - 0.19 * nz, range(0.115, 0.26), shoots, 6);
      }
      prev = line;
    }
  }
  aside([cells], () => {
    ledge([
      [15, -0.46],
      [15, 9],
      [18.46, 9],
    ]);
    ledge([
      [19.54, 4],
      [25.78, 4],
      [26, 4.23],
      [26, 7.78],
      [26.26, 8],
      [28.74, 8],
      [29, 8.23],
      [29, 9.74],
      [29.24, 10],
      [34.45, 10],
    ]);
    ledge([
      [51.55, 8],
      [55, 8],
      [55, 1.55],
    ]);
    ledge([
      [56.54, 15],
      [59, 15],
      [59, 10],
      [61.48, 10],
    ]);
    ledge([
      [64.55, 10],
      [68, 10],
      [68, 1.56],
    ]);
    ledge([
      [74.56, 7],
      [80, 7],
      [80, 3.56],
    ]);
  });

  // Layered lava shelves. Each buttress has its own eroded footprint and
  // fault lines that run through the red scoria and the paler pumice cap.
  // Low backs on the southern banks leave the tile to the north visible.
  function shelf(x0, z0, x1, z1, height, red = false) {
    const cx = (x0 + x1) / 2,
      cz = (z0 + z1) / 2,
      w = (x1 - x0) / 2,
      d = (z1 - z0) / 2;
    const bend = min(w * 0.68, d * 0.68, range(0.49, 0.93));
    const shape = [];
    for (let corner = 0; corner < 4; corner++) {
      const a = (corner * PI) / 2;
      const u = Math.sign(cos(a + 0.4)) * (w - bend),
        v = Math.sign(sin(a + 0.4)) * (d - bend);
      const side = corner % 2 ? d : w;
      for (let j = 0; j <= 4; j++) {
        const angle = a + (j * PI) / 8;
        shape.push([u + bend * cos(angle), v + bend * sin(angle)]);
      }
      const steps = Math.ceil((2 * (side - bend)) / 0.34);
      for (let j = 1; j < steps; j++) {
        const f = 1 - (2 * j) / steps;
        shape.push(corner % 2 ? [u - bend * sin(a), v * f] : [u * f, v + bend * cos(a)]);
      }
    }
    const colors = red
      ? [0x4d2834, 0x7a3d35, 0xb85e37, 0xd27d40, 0xe8af66, 0xf4c781]
      : [0x413246, 0x754956, 0xa56561, 0xb8796b, 0xd4997f, 0xe5b99b];
    const [shadow, seam, body, face, ledge, light] = colors;
    // Height, setback, rock; optional powder colour, sag and overhang.
    const rings = [
      [-0.04, 0.04, shadow],
      [0.09, 0, seam],
      [0.24, 0.054, body],
      [0.34, 0.14, face],
      [0.38, 0.153, seam],
      [0.43, 0.045, seam],
      [0.55, 0.03, body],
      [0.75, 0.114, face, 0x8c626c, 0.29],
      [0.78, 0.151, body, 0x705975, 0.34],
      [0.83, 0.094, ledge, 0x9990ac, 0.42, 0.048],
      [0.945, 0.145, light, 0xf2dfcf, 0.36, 0.087],
      [1, 0.28, red ? 0xd49964 : 0xe3c0af, 0xd2cad2],
    ];
    // A trailing cornice on the west lip. The wind strips the high
    // eastern corners clean and fills scallops in the broken basalt.
    function powder(x, z) {
      const lee = (cx - x) / w;
      const curl = sin(1.74 * x + 0.85 * z + sin(z * 2)) + 0.42 * cos(3 * z - x);
      return (
        ash(x, z) *
        smooth(z, -0.4, 1.6) *
        (1 - smooth(z, 17, 19.4)) *
        smooth(0.64 + 0.32 * lee + 0.26 * curl, 0.12, 0.93)
      );
    }
    const columns = shape.map(([dx, dz], i) => {
      const x = cx + dx,
        z = cz + dz;
      const fault = (0.5 + 0.5 * cos(x * 5.41 + z * 4.43)) ** 3;
      const cut = 0.16 * fault + jitter(0.066);
      const crest = height * (1 + 0.041 * sin(x * 3.5 + z) + 0.024 * cos(z * 4.5 - x) - 0.068 * fault);
      const sun = range(0.88, 1.07) * (1 - 0.34 * fault);
      const load = powder(x, z);
      // Keep the profile under the live fault overlays and beside the
      // path. Let only the pigment continue across those shoulders.
      const clear = map.warps.reduce((f, p) => min(f, smooth(hypot(x - p.x, z - p.z), 1.32, 2.18)), 1);
      const drift = solid(round(x), round(z)) ? load * clear : 0;
      const fall = drift * (0.07 + 0.1 * fault + 0.06 * (1 + sin(x * 3 + z * 2)));
      return rings.map(([h, offset, c, dust, depth = 0, lip = 0], j) => {
        const r = (cut + offset + 0.035 * sin(j * 1.61 + i * 0.74)) * min(1, w, d);
        const top = j === rings.length - 1;
        // Roll the existing rim outward, keeping the crown level for
        // its rooted plants. Fade from compact violet ash to loose dust.
        const inset = r - lip * drift;
        const tint = dust ? mix(c, dust, load) : c;
        const y = top ? height : crest * (h - depth * fall);
        return [
          cx + dx * (1 - inset / w),
          y,
          cz + dz * (1 - inset / d),
          tint,
          top ? 1 : lerp(sun, 1, load * lip * 6),
        ];
      });
    });
    // Split the long walls at column boundaries for streaming.
    function addColumn(row) {
      const a = g.p.length / 3;
      for (const p of row) point(...p);
      return a;
    }
    let previous, center, edge;
    for (let i = 1; i <= columns.length; i++) {
      const column = columns[i % columns.length];
      const [x, , z] = column[0];
      const last = g;
      at(x, z);
      if (i === 1 || g !== last) {
        previous = addColumn(columns[i - 1]);
        center = point(cx, height, cz, mix(red ? 0xd68c56 : 0xd8ab95, 0xb5adbf, powder(cx, cz)));
        edge = point(...columns[i - 1].at(-1));
      }
      const start = addColumn(column);
      for (let j = 1; j < rings.length; j++) {
        quad(previous + j - 1, previous + j, start + j, start + j - 1);
      }
      const next = point(...column.at(-1));
      g.i.push(center, next, edge);
      edge = next;
      previous = start;
    }
    for (let i = 0; i < shape.length * 0.32; i++) {
      const [x, y, z] = pick(columns).at(-1);
      at(x, z);
      if (random() < 0.5) {
        stone(x, z, range(0.092, 0.24), range(0.085, 0.21), red ? 0xc07748 : pumice, y - 0.04);
      } else rosette(x, y - 0.04, z, range(0.14, 0.38), shoots, 7);
    }
    for (let i = 0; i < w * d * 1.7; i++) {
      const x = cx + jitter(w * 0.77),
        z = cz + jitter(d * 0.76);
      at(x, z);
      const size = range(0.068, 0.43);
      const load = powder(x, z);
      turn(
        x,
        height - 0.012,
        z,
        size,
        0.049,
        size * 0.58,
        [
          [0, 1, mix(red ? 0xc87e49 : 0xb8877c, 0xa696af, load)],
          [1, 0.7, mix(red ? 0xe5ad72 : 0xe9c7ad, 0xffedda, load)],
        ],
        6,
        0.13,
      );
      if (i % 6 === 0) {
        stone(x, z, size, 0.21, red ? 0xaa5745 : 0xb88d83, height - 0.01);
        rosette(x + 0.18, height, z + 0.02, range(0.15, 0.36));
      }
    }
  }
  // The red bluff behind the four plots, the stone ribs south of them,
  // then the three isolated stacks between the fields.
  shelf(-0.5, -0.5, 14.4, 5.46, 2.52, true);
  shelf(-0.5, -1.4, 11.49, 3.05, 3.46, true);
  shelf(25.58, 14.56, 34.46, 19.5, 0.86);
  shelf(28.4, 15.6, 36.42, 19.5, 1.65);
  shelf(26.7, 16.34, 32.7, 19.44, 2.3);
  shelf(37.58, 8.56, 42.78, 12.44, 1.28);
  shelf(38.63, 7.58, 43.46, 11.71, 0.89);
  shelf(39.14, 9.21, 43.36, 11.76, 2.13);
  shelf(42.57, 8.58, 45.46, 12.66, 1.12);
  shelf(41.59, 10.88, 45.91, 14.37, 1.55);
  shelf(42.62, 12.19, 46.38, 15.44, 1.09);
  shelf(43.09, 11.35, 45.14, 13.82, 2.35);
  shelf(47.55, 3.58, 51.43, 8.4, 1.24);
  shelf(47.83, 5.02, 51.29, 8.35, 1.89);
  shelf(48.6, 5.61, 51.34, 7.95, 2.23);
  shelf(64.57, 5.59, 67.42, 9.41, 1.06);
  shelf(64.63, 6.49, 67.19, 9.26, 1.74);
  shelf(52.58, 12.57, 56.46, 19.47, 0.94);
  shelf(52.93, 14.36, 56.49, 19.49, 1.89);
  shelf(54.53, 15.52, 58.46, 19.48, 1.36);
  for (const [x, z] of [
    [47.5, 12.5],
    [57.5, 13.5],
  ]) {
    at(x, z);
    stone(x, z, 0.95, 1.05, basalt, -0.04, 0.96);
    stone(x - 0.44, z + 0.47, 0.44, 0.52, 0xad7167);
    rosette(x + 0.53, 0.04, z + 0.58, 0.5);
  }
  // Route 111 narrows between offset lava flows.
  shelf(84.57, -0.5, 92.35, 5.46, 1.92);
  shelf(85.47, -0.94, 95.91, 4.39, 3.04);
  shelf(91.22, -0.5, 99.5, 6.39, 2.15);
  shelf(89.55, 3.66, 93.27, 6.38, 1.31);
  shelf(91.57, 4.51, 98.45, 7.45, 1.16);
  shelf(95.32, -1.15, 99.5, 5.42, 2.73);
  shelf(90.28, 0.34, 94.49, 3.47, 3.9);
  shelf(76.58, 11.59, 87.68, 16.82, 0.76);
  shelf(85.17, 11.61, 99.5, 17.11, 0.88);
  shelf(89.55, 10.58, 99.5, 14.39, 0.63);
  shelf(75.55, 13.58, 81.29, 19.42, 1.5);
  shelf(78.55, 14.33, 88.95, 19.5, 2.4);
  shelf(81.81, 12.68, 90.39, 17.19, 1.43);
  shelf(88.48, 14.22, 99.5, 19.49, 2.28);
  shelf(93.47, 11.62, 99.5, 16.59, 1.49);
  shelf(83.82, 15.49, 90.38, 19.39, 3.1);

  function arch(x, y, z, r, base) {
    const line = [[x - r, base, z]];
    for (let j = 0; j <= 16; j++) {
      const a = (j * PI) / 16;
      line.push([x - r * cos(a), y + r * sin(a), z]);
    }
    line.push([x + r, base, z]);
    return line;
  }
  // Both dormant Terra warps are in the event table, but neither is
  // selected by the eight BPEE weather scripts. Keep the red base distinct.
  function fault(x, z, base, material = 0) {
    at(x, z, material);
    const front = z + 0.454,
      r = base ? 0.41 : 0.55;
    const c = base ? 0x943e39 : 0x583749;
    const spring = base ? 0.43 : 0.61;
    const rim = arch(x, spring, front - 0.085, r, 0.015);
    sweep(rim, 0.156, c, 8);
    const k = point(x, spring, front + 0.012, c, 0.5);
    for (const [u, y] of rim) point(u, y, front, c, 1.11);
    for (let i = 0; i < rim.length; i++) g.i.push(k, k + 1 + ((i + 1) % rim.length), k + 1 + i);
    for (let i = 0; i <= 8; i++) {
      const [u, y] = rim[1 + i * 2];
      stone(
        u,
        front - 0.086,
        range(0.154, 0.248),
        0.28,
        base ? 0xb75139 : pick([basalt, 0xa57270, pumice]),
        y - 0.09,
        0.78,
      );
    }
    for (const side of [-1, 1]) {
      stone(x + side * r, front - 0.11, 0.26, spring + 0.06, base ? 0xa45346 : basalt);
      rosette(x + side * (r + 0.17), 0.02, front, 0.31);
    }
    const crack = base
      ? [
          [-0.25, 0.1],
          [-0.07, 0.35],
          [-0.18, 0.52],
          [0.12, 0.47],
          [0.06, 0.75],
        ]
      : [
          [-0.2, 0.01],
          [0.01, 0.32],
          [-0.136, 0.54],
          [0.12, 0.69],
          [-0.033, 0.88],
          [0.18, 1.13],
        ];
    sweep(
      crack.map(([u, v]) => [x + u, v, front + 0.026]),
      0.038,
      ink,
      5,
    );
    sweep(
      [
        [x - 0.1, 0.52, front + 0.026],
        [x - 0.29, 0.6, front + 0.026],
        [x - 0.38, 0.55, front + 0.026],
      ],
      0.023,
      ink,
      5,
    );
  }
  // Active mouth. Pull the vault forward of the existing shelf face and
  // return its outer course into the cliff. A warm reflected edge runs
  // down one side of the throat and dies out on the worn basalt sill.
  // Deterministic so this alternative never reseeds the grove or kiln.
  function passage(x, z, material) {
    at(x, z, material);
    const throat = arch(x, 0.84, z, 0.605, 0.018);
    let last;
    for (const [s, depth, c] of [
      [0.68, 0.475, 0x17142c],
      [0.8, 0.51, 0x302339],
      [0.89, 0.588, 0x533046],
      [1, 0.69, 0x834952],
      [1.16, 0.672, 0xaa6460],
      [1.28, 0.58, 0xd79777],
      [1.44, 0.286, 0x965455],
    ]) {
      const row = g.p.length / 3;
      for (let j = 0; j < throat.length; j++) {
        const [u, y] = throat[j],
          a = ((j - 1) * PI) / 16;
        const scale = s * (1 + 0.034 * sin(5 * a) + 0.025 * cos(9 * a));
        point(
          x + (u - x) * scale,
          y * scale,
          z + depth + 0.014 * sin(7 * a),
          c,
          0.81 + 0.17 * cos(a) + 0.11 * sin(5 * a) + 0.12 * sin(11 * a),
        );
        if (j && last !== undefined) quad(last + j - 1, row + j - 1, row + j, last + j);
      }
      if (last === undefined) {
        const k = point(x, 0.49, z + 0.466, 0x090c23);
        for (let j = 0; j < throat.length; j++) g.i.push(k, row + j, row + ((j + 1) % throat.length));
      }
      last = row;
    }
    for (let i = 0; i <= 8; i++) {
      const [u, y] = throat[1 + i * 2],
        a = (i * PI) / 8;
      const w = 0.124 + 0.039 * cos(i * 5);
      turn(
        x + (u - x) * 1.21,
        1.22 * y - 0.095,
        z + 0.628,
        w,
        0.213 + 0.09 * sin(a),
        0.104,
        [
          [0, 0.83, 0x734453],
          [0.33, 1, 0x9c5655],
          [0.84, 0.89, 0xc57e67],
          [1, 0.54, 0xe2ab84],
        ],
        6,
        0.094,
      );
    }
    for (const side of [-1, 1]) {
      for (let j = 0; j < 3; j++) {
        const k = side * (0.715 + 0.024 * sin(j * 4));
        turn(
          x + k,
          j * 0.312,
          z + 0.583,
          0.205,
          0.36,
          0.177,
          [
            [0, 0.9, 0x63374b],
            [0.28, 1, basalt],
            [0.84, 0.86, 0xac6861],
            [1, 0.77, pumice],
          ],
          7,
          0.095,
        );
      }
      stone(x + side * 0.59, z + 0.79, 0.173, 0.19, basalt);
      stone(x + side * 0.79, z + 0.88, 0.107, 0.081, pumice);
    }
    for (let j = 0; j < 3; j++) {
      const v = z + 0.59 + j * 0.153;
      turn(
        x - 0.027 * j,
        0.012,
        v,
        0.513 + 0.04 * j,
        0.061 - 0.014 * j,
        0.139,
        [
          [0, 1, ink],
          [0.61, 1, basalt],
          [1, 0.89, [0x423044, 0x78515c, 0xab7870][j]],
        ],
        12,
        0.049,
      );
    }
  }
  // Odd tag = sealed, even = open. Both passes use the same live choice.
  for (const { x, z, to } of map.warps)
    if (to === "24.104") {
      const tag = x === 41 ? 1131 : 1133;
      fault(x, z, false, tag);
      passage(x, z, tag + 1);
    }
  fault(49, 8, true);

  // Cloud-shaped crowns, with dark pockets between the lower sprays.
  // The upper leaves carry a veil of grey ash, thinning toward Fallarbor.
  function crown(x, y, z, r, h, soot, shade, detail) {
    const a = mix(0x227747, 0x256c62, soot);
    const b = mix(0x7eb738, 0x68a68a, soot);
    const c = mix(0xbad646, 0xdad7cf, soot);
    turn(
      x,
      y,
      z,
      r,
      h,
      r * 0.91,
      [
        [-1, 0.28, deep, 0.65],
        [-0.64, 0.86, a, 0.66],
        [-0.07, 1, a],
        [0.52, 0.935, b, shade],
        [0.86, 0.66, c, shade],
        [1, 0.27, c, 1.08 * shade],
      ],
      detail ? 9 : 7,
      0.147,
    );
    const start = random() * tau;
    for (let i = 0; i < detail; i++) {
      const angle = start + i * 2.4,
        s = range(-0.36, 0.98);
      const t = sqrt(1 - s * s),
        u = x + cos(angle) * r * t * 0.94,
        v = z + sin(angle) * r * t * 0.85;
      const col = s < 0.06 ? b : s > 0.52 ? c : i % 2 ? a : c;
      for (let j = -1; j <= 1; j++)
        leaf(
          u,
          y + s * h,
          v,
          angle + j * 0.76,
          r * range(0.28, 0.54),
          h * range(-0.2, 0.36),
          r * range(0.092, 0.168),
          col,
        );
    }
  }
  function plum(x, z, s, detail = true) {
    at(x, z);
    const soot = ash(x, z) * range(0.58, 1),
      tint = range(0.82, 1.09);
    const lean = s * jitter(0.17);
    sweep(
      [
        [x, -0.06, z],
        [x, 0.26 * s, z],
        [x + lean, 0.81 * s, z],
        [x + lean * 0.6, 1.7 * s, z],
      ],
      [0.31 * s, 0.219 * s, 0.157 * s, 0.101 * s],
      bark,
      8,
    );
    for (let i = 0; i < 4; i++) {
      const a = (tau * i) / 4 + jitter(0.34),
        u = s * cos(a),
        v = s * sin(a);
      if (detail)
        sweep(
          [
            [x + 0.54 * u, 0.009, z + 0.54 * v],
            [x + 0.19 * u, 0.22 * s, z + 0.19 * v],
            [x, 0.52 * s, z],
          ],
          [0.038 * s, 0.124 * s, 0.084 * s],
          redwood,
          5,
        );
      const h = range(1.24, 1.67) * s;
      sweep(
        [
          [x + lean, 0.61 * s, z],
          [x + 0.48 * u, s, z + 0.48 * v],
          [x + 0.68 * u, h, z + 0.68 * v],
        ],
        [0.138 * s, 0.094 * s, 0.05 * s],
        bark,
        5,
      );
      crown(
        x + 0.57 * u,
        h,
        z + 0.57 * v,
        s * range(0.6, 0.81),
        s * range(0.56, 0.77),
        soot,
        tint,
        detail ? 5 : 0,
      );
    }
    crown(x + lean, s * 2, z, s * 0.94, s * 0.81, soot, tint, detail ? 9 : 0);
    if (detail) {
      for (let j = 0; j < 3; j++) rosette(x + jitter(0.44), 0.019, z + jitter(0.41), s * range(0.22, 0.52));
    }
  }
  const trunks = new Set([
    0x20c, 0x20d, 0x20e, 0x20f, 0x26b, 0x26c, 0x26d, 0x26e, 0x273, 0x274, 0x275, 0x276,
  ]);
  const forest = (x, z) => solid(x, z) && trunks.has(map.tile(x, z));
  // Leave room for the trainer's head even on a one-tile path. Shape
  // each side of the crown independently so the grove still closes behind it.
  function spread(x, z, dx, dz) {
    for (let r = 1; r <= 2; r++)
      for (let i = -r; i <= r; i++) {
        const u = x + dx * r + i * dz,
          v = z + dz * r + i * dx;
        if (v >= 0 && !solid(u, v)) return r - 0.46;
      }
    return 2.56;
  }
  function shapeGrove(start, x, z) {
    const west = spread(x, z, -1, 0),
      east = spread(x, z, 1, 0);
    const north = spread(x, z, 0, -1),
      south = spread(x, z, 0, 1);
    for (let i = start; i < g.p.length; i += 3) {
      const u = g.p[i] - x,
        v = g.p[i + 2] - z;
      const pad = 0.29 * (1 - smooth(g.p[i + 1], 0.23, 1.24));
      const w = (u < 0 ? west : east) + pad,
        d = (v < 0 ? north : south) + pad;
      g.p[i] = x + w * Math.tanh(u / w);
      g.p[i + 2] = z + d * Math.tanh(v / d);
    }
  }
  const grove = [];
  for (let z = 0; z < map.height; z++)
    for (let x = 0; x < map.width; x++) {
      if (forest(x, z)) {
        at(x, z);
        const border = !forest(x, z + 1) || !forest(x, z - 1) || !forest(x - 1, z) || !forest(x + 1, z);
        const soot = ash(x, z);
        // A low hedge gives even the thinnest tree line a continuous base.
        if (border) {
          const start = g.p.length;
          crown(
            x + jitter(0.156),
            0.27,
            z + jitter(0.155),
            range(0.61, 0.84),
            range(0.34, 0.62),
            0.74 * soot,
            range(0.83, 1.12),
            6,
          );
          rosette(x + jitter(0.26), 0.07, z + (forest(x, z + 1) ? -0.4 : 0.39), range(0.29, 0.52));
          shapeGrove(start, x, z);
        }
        if (grove.some(([u, v]) => hypot(u - x, v - z) < 1.66)) continue;
        let room = 4;
        for (let j = 1; j <= 4; j++) {
          if ([-1, 0, 1].some((i) => z >= j && !solid(x + i, z - j))) {
            room = j;
            break;
          }
        }
        const s = min(range(0.83, 1.29), [0.0, 0.3, 0.54, 0.81, 1.32][room]);
        if (s < 0.4) continue;
        const u = x + jitter(0.24),
          v = z + jitter(0.21);
        grove.push([u, v]);
        const start = g.p.length;
        plum(u, v, s, z < 17);
        shapeGrove(start, x, z);
      } else if (solid(x, z) && [0x219, 0x21a].includes(map.tile(x, z))) {
        at(x, z);
        stone(x - 0.08, z, 0.437, 0.66, 0x8a7380, -0.026, 1.02);
        stone(x + 0.26, z + 0.184, 0.23, 0.31, pumice);
        rosette(x - 0.31, 0.024, z + 0.3, 0.28);
      }
    }
  // The north has no map connection. A second forested escarpment rises
  // out of the compiler's apron behind the high trail.
  for (let x = 0; x < 100;) {
    const width = range(4.5, 9);
    shelf(x - 0.56, -8.5, x + width + 0.22, -1.23 - jitter(0.76), range(2.8, 4.54), x < 12);
    shelf(x - 0.45, -10.5, x + width + 1.2, -4.25, range(4.6, 7), x < 12);
    x += width;
  }
  for (let x = 14; x < 86; x += range(1.86, 2.79)) plum(x, -1.03 + jitter(0.4), range(1.14, 1.81), false);

  // Trailing sprays tuck into the gaps between shrubs. Let the orange
  // berries pick up the colour of the kiln on the cooler parts of the road.
  for (let z = 0; z < 16; z++)
    for (let x = 1; x < 86; x++) {
      if (!forest(x, z)) continue;
      const dir = !solid(x, z + 1) ? 1 : z > 0 && !solid(x, z - 1) ? -1 : 0;
      if (!dir) continue;
      at(x, z);
      const u = x + jitter(0.32),
        v = z + dir * 0.45;
      const scale = range(0.32, 0.55);
      for (let i = 0; i < 11; i++) {
        const a = 0.48 * i - 0.52;
        leaf(
          u,
          0.09,
          v,
          a * dir,
          scale * range(0.36, 0.64),
          scale * range(0.48, 1.47),
          0.11,
          pick([pine, 0x408956, 0x5a9d45, 0xa7c950]),
        );
      }
      if (random() < 0.64)
        for (let i = 0; i < 6; i++)
          oval(
            u + jitter(0.212),
            scale * range(0.7, 1.28),
            v + dir * 0.145 + jitter(0.06),
            0.055,
            0.066,
            0.057,
            pick([0xea5831, 0xff8a3a, gold]),
            5,
          );
    }

  // Lush islands at the toes of the cliffs. Irregular crescents of star
  // flowers alternate with the pale inflorescences of the encounter grass.
  function garden(x, z, r, colors = butter) {
    for (let i = 0; i < 23 * r; i++) {
      const a = random() * tau,
        t = r * sqrt(random());
      const u = x + t * cos(a),
        v = z + t * 0.53 * sin(a);
      if (tall(round(u), round(v))) continue;
      if (i % 4 === 0) {
        at(u, v);
        rosette(u, 0.012, v, range(0.14, 0.28), shoots, 6);
      } else flower(u, v, pick(colors));
    }
  }
  for (const [x, z, r] of [
    [1.4, 6.02, 1.27],
    [9.42, 5.99, 0.78],
    [12.99, 6.1, 1.18],
    [2, 14.1, 1.2],
    [10.95, 14.41, 1.5],
    [16.05, 9.41, 0.72],
    [19.46, 7.58, 0.65],
    [23.12, 13.91, 1.2],
    [27.26, 5.94, 0.86],
    [31.12, 5.4, 0.65],
    [34.88, 5.47, 1.02],
    [35.3, 13.9, 0.78],
    [39.25, 12.55, 0.64],
    [44.95, 15.51, 0.61],
    [46.66, 4.26, 0.65],
    [48.29, 8.51, 0.67],
    [51.26, 8.53, 0.73],
    [50.2, 14.38, 1.04],
    [57.53, 3.83, 0.77],
    [63.33, 12.97, 1.13],
    [66.12, 9.58, 1.14],
    [70.01, 6.02, 0.66],
    [72.21, 12.86, 0.61],
    [75.8, 4.61, 0.51],
    [85.41, 6.46, 0.54],
    [89.62, 6.87, 0.63],
    [93.82, 7.74, 0.85],
    [95.31, 10.63, 0.93],
    [98.39, 10.66, 1.07],
  ])
    garden(x, z, r, pick([butter, coral]));

  // The four beds stay low enough to walk across. A narrow north/south
  // aisle at x=7 is the shared six-tile sightline of Sophie and Coby.
  for (const x of [4.5, 9.5])
    for (const z of [8, 12]) {
      at(x, z);
      const n = 32;
      const profile = [
        [1, 0.014, 0xb68362],
        [0.955, 0.081, 0xd9aa79],
        [0.89, 0.065, 0x985846],
        [0.82, 0.03, 0x804336],
      ];
      for (const [s, y, c] of profile) {
        const first = g.p.length / 3;
        for (let i = 0; i < n; i++) {
          const a = (tau * i) / n;
          const corner = (u) => Math.sign(u) * abs(u) ** 0.5;
          point(
            x + 1.937 * s * corner(cos(a)),
            y,
            z + 1.39 * s * corner(sin(a)),
            c,
            0.97 + 0.09 * cos(3 * a),
          );
        }
        if (s !== 1) join(first - n, first, n);
        if (s === 0.82) cap(first, n, true);
      }
      for (let i = 0; i < 72; i++) {
        const u = x + jitter(1.47),
          v = z + jitter(0.92);
        turn(
          u,
          0.028,
          v,
          range(0.055, 0.21),
          range(0.019, 0.058),
          range(0.05, 0.116),
          [
            [0, 1, 0x603133],
            [1, 0.58, pick([0xa05b41, 0xb3734c, 0x905540])],
          ],
          5,
          0.088,
        );
      }
      for (let i = -1; i <= 1; i++)
        for (const j of [-1, 1]) {
          const u = x + i * 1.05 + jitter(0.16),
            v = z + 0.52 * j + jitter(0.16);
          const s = range(0.23, 0.414);
          rosette(u, 0.047, v, s, shoots, 8);
          if (random() < 0.62) {
            pole(u, 0.08, v, 0.013, s * 0.95, pine, 4);
            for (let j = 0; j < 5; j++)
              oval(
                u + 0.047 * cos(1.257 * j),
                0.08 + s * 0.95,
                v + 0.047 * sin(1.257 * j),
                0.056,
                0.037,
                0.051,
                cream,
                5,
              );
            oval(u, 0.108 + s * 0.95, v, 0.042, 0.031, 0.042, honey, 5);
          }
        }
      garden(x - 1.69, z + 0.7, 0.44, coral);
      garden(x + 1.62, z - 0.64, 0.46, butter);
    }

  // Fine streamers of windblown soot collect in the lee of stones. Lift
  // their centre just above the mottled ground for the packed depth buffer.
  for (let i = 0; i < 980; i++) {
    const x = range(13, 93),
      z = range(1, 16);
    const t = map.tile(round(x), round(z));
    if (tall(round(x), round(z)) || solid(round(x), round(z)) || t === 0x229) continue;
    at(x, z, 1);
    const length = range(0.14, 0.83),
      w = range(0.018, 0.075),
      f = wind(x, z);
    const color = mix(soil(x, z), pick([0xf4e2c5, 0xfff4e7, 0x817995]), range(0.12, 0.43));
    const k = point(x - length, 0.018, z + 0.19 * length, color);
    point(x - 0.13 * length, 0.021, z + 0.11 * f - w, color);
    point(x, 0.021, z + 0.11 * f + w, color);
    point(x + length, 0.018, z - 0.18 * length, color);
    g.i.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
    if (i % 4 === 0) {
      for (let j = 0; j < 5; j++)
        chip(x + jitter(0.27), z + jitter(0.13), range(0.036, 0.137), pick([0x8c7882, pumice, dust]));
    }
  }
  for (const [x, z, r] of [
    [14.06, 5.41, 0.41],
    [19.46, 6.3, 0.33],
    [25.84, 3.92, 0.32],
    [28.61, 8.2, 0.29],
    [39.11, 8.09, 0.4],
    [90.05, 11.13, 0.43],
    [34.18, 10, 0.31],
    [37.74, 10.5, 0.39],
    [38.09, 12.13, 0.38],
    [42.48, 14.15, 0.48],
    [45.86, 11.8, 0.53],
    [47.89, 5.64, 0.45],
    [51.12, 7.98, 0.44],
    [53.46, 13.19, 0.44],
    [56.39, 16.29, 0.46],
    [59.14, 10.47, 0.27],
    [64.82, 7.89, 0.46],
    [67.32, 9.02, 0.38],
    [73.17, 7.7, 0.33],
    [77.03, 12.18, 0.36],
    [84.18, 11.97, 0.48],
    [85.46, 4.95, 0.43],
    [90.22, 6.1, 0.49],
    [93.07, 7.28, 0.47],
    [96.03, 7.21, 0.38],
    [97.46, 11.05, 0.41],
  ]) {
    at(x, z);
    stone(x, z, r, r * 1.34, pick([basalt, pumice, 0x9e7773]));
    for (let i = 0; i < 6; i++) {
      const a = (tau * i) / 6,
        u = x + cos(a) * r,
        v = z + sin(a) * r * 0.83;
      if (i % 2) rosette(u, 0.04, v, r * range(0.66, 1.03));
      else stone(u, v, 0.53 * r, 0.61 * r, pick([basalt, pumice]));
    }
  }

  // Opaque blown glass. Concentrate the reflected sky along one edge and
  // put a small, very bright meniscus opposite the dark lip.
  const glass = [0x279dee, 0xffb31e, 0xff4a3c, 0x303654, 0xe4fffb];
  const lamp = [0xffac2b, 0x3be8cb, 0xff704c, 0xffd358, 0x74bfff];
  function drop(x, y, z, r, c) {
    const sky = mix(c, white, 0.49);
    turn(
      x,
      y,
      z,
      r,
      r,
      r,
      [
        [-1.35, 0.19, c],
        [-0.91, 0.72, c, 1.21],
        [-0.42, 1, sky, 1.9],
        [0.28, 0.9, c, 1.66],
        [1, 0.37, c],
        [1.21, 0.36, honey],
      ],
      8,
    );
    oval(x + r * 0.45, y + 0.08 * r, z + 0.73 * r, 0.21 * r, 0.39 * r, 0.19 * r, white, 5);
  }
  function garland(a, b, sag, count, r = 0.083) {
    const sample = (t) => [
      lerp(a[0], b[0], t),
      lerp(a[1], b[1], t) - 4 * sag * t * (1 - t),
      lerp(a[2], b[2], t) + 0.054 * sin(PI * t),
    ];
    const line = Array.from({ length: 17 }, (_, i) => sample(i / 16));
    at(line[8][0], line[8][2]);
    sweep(line, 0.018, ink, 5);
    for (let i = 0; i < count; i++) {
      const [x, y, z] = sample((i + 0.5) / count);
      const size = r * (i % 2 ? 0.87 : 1.14),
        length = size * (i % 3 === 0 ? 2.24 : 1.39);
      pole(x, y - length, z, 0.014, length, bark, 5);
      pole(x, y - length, z, size * 0.48, size * 0.65, honey, 6);
      drop(x, y - length - size, z, size, lamp[(i + count) % lamp.length]);
    }
  }
  function standard(x, z, h) {
    at(x, z);
    pole(x, 0, z, 0.066, h, redwood, 8);
    pole(x, 0.028, z, 0.125, 0.36, deep, 8);
    for (const y of [0.32, h - 0.21, h - 0.026]) pole(x, y, z, 0.093, 0.054, honey, 8);
    turn(x, h, z, 0.11, 0.19, 0.11, [
      [0, 1, deep],
      [0.52, 0.88, jade],
      [1, 0.14, gold],
    ]);
    rosette(x, 0.026, z, 0.41);
    return [x, h - 0.12, z];
  }
  function strand(points, sag) {
    const pegs = points.map((p) => standard(...p));
    for (let i = 1; i < pegs.length; i++) {
      const a = pegs[i - 1],
        b = pegs[i];
      garland(a, b, sag, round(hypot(b[0] - a[0], b[2] - a[2]) * 1.91));
    }
  }
  strand(
    [
      [1.08, 5.35, 1.64],
      [5.42, 5.32, 1.98],
      [10.64, 5.36, 1.56],
    ],
    0.54,
  );
  strand(
    [
      [20.18, 3.46, 1.65],
      [25.28, 3.46, 2.07],
    ],
    0.48,
  );
  strand(
    [
      [58.29, 2.46, 1.93],
      [62.63, 2.46, 1.7],
      [64.34, 2.46, 1.94],
    ],
    0.38,
  );
  strand(
    [
      [91.72, 7.25, 1.61],
      [96.08, 7.29, 1.84],
    ],
    0.47,
  );

  // Only the four readable boards have signposts. The two directional
  // boards carry enamel arrows, the workshop carries its little glass drop.
  for (const { x, z } of map.signs) {
    if (![0x003, 0x216].includes(map.tile(x, z))) continue;
    at(x, z);
    pole(x, 0, z, 0.082, 0.96, bark, 8);
    pole(x, 0.47, z, 0.098, 0.074, honey, 8);
    plank(x, 0.81, z, 0.964, 0.538, 0.151, redwood);
    plank(x, 0.813, z + 0.065, 0.888, 0.436, 0.099, cream);
    plank(x, 1.093, z, 1.04, 0.102, 0.242, deep);
    plank(x, 1.128, z + 0.011, 1.016, 0.046, 0.222, jade);
    for (const s of [-1, 1]) oval(x + s * 0.394, 0.935, z + 0.118, 0.023, 0.026, 0.017, honey, 5);
    stone(x, z, 0.205, 0.174, basalt);
    for (const side of [-1, 1]) rosette(x + side * 0.21, 0.042, z, 0.26);
    if (x === 12 || x === 85) {
      const f = x === 12 ? -1 : 1;
      // Little raised route numerals and an enamel direction arrow.
      const line = (points, c = deep) =>
        sweep(
          points.map(([u, y]) => [x + u, y, z + 0.127]),
          0.02,
          c,
          5,
        );
      for (const u of [-0.139, -0.008])
        line([
          [u - 0.052, 0.916],
          [u, 0.953],
          [u, 0.789],
        ]);
      line([
        [0.074, 0.951],
        [0.19, 0.951],
        [0.19, 0.787],
        [0.074, 0.787],
      ]);
      line([
        [0.104, 0.87],
        [0.19, 0.87],
      ]);
      line(
        [
          [-0.28 * f, 0.697],
          [0.28 * f, 0.697],
        ],
        redwood,
      );
      line(
        [
          [0.18 * f, 0.753],
          [0.28 * f, 0.697],
          [0.18 * f, 0.636],
        ],
        redwood,
      );
    } else if (x === 31) {
      drop(x, 1.302, z, 0.123, 0x32c7da);
      for (let i = 0; i < 5; i++)
        pole(x + (i - 2) * 0.115, 0.69, z + 0.138, 0.039, i % 2 ? 0.194 : 0.265, glass[i]);
    } else {
      for (const y of [0.709, 0.81, 0.911])
        plank(x, y, z + 0.121, y === 0.709 ? 0.39 : 0.582, 0.041, 0.021, deep);
      pole(x, 1.08, z, 0.037, 0.53, cedar);
      const k = point(x, 1.583, z, 0xff5e3b);
      point(x, 1.26, z, 0xe94424);
      point(x + 0.41, 1.43, z + 0.05, 0xffb93a);
      g.i.push(k, k + 1, k + 2);
    }
  }

  // The Glass Workshop. Its door is one tile in from the west corner.
  // A small front gable keeps the threshold readable below the kiln roof.
  function workshop(x, z) {
    buildings?.push([x, z]);
    at(x, z);
    const cx = x + 0.5,
      front = z + 0.14,
      ridge = z - 1.1;
    const blue = 0x254260,
      tile = 0x287584,
      plaster = 0xffcf87;
    const brass = 0xc98234,
      brick = 0xb85235;
    const place = (u, y, v, w, h, d, c) => plank(x + u, y, z + v, w, h, d, c);
    place(0.5, 0.17, -1.06, 3.85, 0.314, 2.72, 0x624151);
    place(0.5, 1.12, -1.09, 3.73, 1.9, 2.48, plaster);
    place(0.5, 0.39, -1.075, 3.79, 0.193, 2.55, redwood);
    place(0.5, 0.52, -1.07, 3.8, 0.079, 2.58, cedar);
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < 12; i++) {
        const u = (i - 5.5) * 0.309 + 0.5;
        if (abs(u) < 0.58) continue;
        place(u, 0.106 + 0.164 * j, 0.278, 0.302, 0.156, 0.114, pick([0xbc6945, 0xd08156, 0xb05742]));
      }
    for (const u of [-1.3, -0.73, 0.73, 2.29]) {
      place(u, 1.18, 0.166, 0.134, 1.84, 0.16, redwood);
      for (const y of [0.55, 1.72]) place(u, y, 0.18, 0.182, 0.071, 0.177, honey);
      for (const y of [0.71, 1.625]) oval(x + u, y, z + 0.26, 0.03, 0.032, 0.021, gold);
    }
    for (const side of [-1, 1]) {
      const wall = cx + 1.865 * side;
      for (const v of [-2.24, -0.21]) plank(wall, 1.14, z + v, 0.121, 1.87, 0.124, bark);
      for (const v of [-1.8, -1.13, -0.46]) {
        // Deep-set side lights and their projecting sills.
        plank(wall, 1.21, z + v, 0.122, 1.02, 0.58, redwood);
        plank(wall + side * 0.072, 1.21, z + v, 0.035, 0.89, 0.457, 0x34738b);
        plank(wall + side * 0.09, 1.03, z + v, 0.041, 0.51, 0.45, 0x8bd9d1);
        plank(wall + side * 0.12, 1.27, z + v, 0.062, 0.052, 0.459, cream);
        plank(wall + side * 0.11, 0.698, z + v, 0.17, 0.068, 0.62, cedar);
      }
      // The gable ends slope up under the tiled roof.
      const k = point(wall, 1.97, z + 0.16, plaster);
      point(wall, 3.21, ridge, cedar);
      point(wall, 1.97, z - 2.38, plaster);
      g.i.push(k, k + 1, k + 2);
      for (const v of [-2.34, -1.12, 0.05])
        wood([wall, 1.62, z + v], [wall + 0.25 * side, 1.98, z + v], 0.089, 0.107, cedar);
    }

    // A flared eave, then staggered courses of scalloped glazed tiles.
    // Curved rows share the same slope as the fascia and verge trim.
    function roof(mx, mz, peak, w, run, rise, count, rows, across) {
      function pos(u, v, offset = 0) {
        const h = peak - rise * (1.22 * abs(v) - 0.22 * v * v) + 0.077 * (u / w) ** 4 + offset;
        return across ? [mx + u, h, mz + v * run] : [mx + v * run, h, mz + u];
      }
      for (const side of [-1, 1]) {
        const coords = [-w, -w * 0.84, 0, w * 0.84, w];
        for (const [v, offset, r, c] of [
          [1, -0.076, 0.105, bark],
          [1, -0.006, 0.061, honey],
          [0.962, 0.011, 0.063, deep],
        ]) {
          sweep(
            coords.map((u) => pos(u, side * v, offset)),
            r,
            c,
            8,
          );
        }
        for (const u of [-w, w]) {
          const edge = Array.from({ length: 10 }, (_, i) => pos(u, (side * i) / 9, -0.073));
          sweep(edge, 0.093, redwood, 8);
          sweep(
            edge.map(([a, b, c]) => [a, b + 0.092, c]),
            0.051,
            cream,
            7,
          );
        }
        // The bed closes the small gaps between rounded tile ends.
        for (let j = 0; j < rows; j++) {
          const v = j / rows,
            next = (j + 1) / rows;
          const k = g.p.length / 3;
          for (const u of [-w, w]) {
            point(...pos(u, v * side, -0.015), blue);
            point(...pos(u, next * side, -0.015), blue);
          }
          quad(k, k + 1, k + 3, k + 2);
          const width = (2 * w) / count,
            shift = j % 2 ? 0.5 : 0;
          for (let i = 0; i < count + shift; i++) {
            const left = max(-w, -w + (i - shift) * width);
            const right = min(w, -w + (i + 1 - shift) * width);
            const main = pick([0x276478, tile, 0x368591, 0x307785, 0x317c89]);
            const glaze = mix(main, 0x96cdbb, range(0.08, 0.32));
            const a = g.p.length / 3;
            for (let m = 0; m < 5; m++) {
              const t = m * 0.25,
                bow = sin(t * PI),
                u = lerp(left, right, t);
              const lip = next + (0.135 * bow - 0.067) / rows;
              point(...pos(u, side * v, 0.006 + bow * 0.018), blue, 0.76 + 0.23 * bow);
              point(...pos(u, side * (lip - 0.07 / rows), 0.053 + bow * 0.027), main, 0.79 + bow * 0.26);
              point(...pos(u, side * lip, 0.052 + bow * 0.025), glaze);
              point(...pos(u, side * lip, 0.014), deep);
              if (!m) continue;
              const b = a + m * 4;
              for (let k = 0; k < 3; k++) {
                const f = b + k;
                if ((side === 1) === across) quad(f - 4, f - 3, f + 1, f);
                else quad(f, f + 1, f - 3, f - 4);
              }
            }
          }
        }
      }
      sweep(
        [-w, -w * 0.75, 0, w * 0.75, w].map((u) => pos(u, 0, 0.04)),
        0.109,
        deep,
        10,
      );
      for (let j = 0; j < 7; j++) {
        const u = lerp(-w, w, j / 6);
        sweep([pos(u - 0.03, 0, 0.04), pos(u + 0.03, 0, 0.04)], 0.121, brass, 10);
      }
    }
    roof(cx, ridge, 3.24, 2.071, 1.522, 1.24, 13, 6, true);
    roof(x, z + 0.107, 2.828, 0.543, 0.913, 0.854, 4, 4, false);
    // Sunburst leaded glass under the projecting gable.
    const p = point(x - 0.87, 1.92, z + 0.56, plaster);
    point(x + 0.87, 1.92, z + 0.56, plaster);
    point(x, 2.77, z + 0.56, cream);
    g.i.push(p, p + 1, p + 2);
    place(0, 1.928, 0.452, 1.77, 0.132, 0.245, redwood);
    for (const s of [-1, 1]) {
      wood([x + s * 0.835, 1.924, z + 0.587], [x, 2.732, z + 0.587], 0.116, 0.098, cedar);
      wood([x + s * 0.722, 1.58, z + 0.196], [x + s * 0.722, 1.928, z + 0.507], 0.109, 0.099, bark);
    }
    for (const [r, v, c] of [
      [0.261, 0.604, redwood],
      [0.215, 0.63, honey],
      [0.174, 0.659, deep],
    ])
      sweep(
        [
          [x, 2.245, z + v],
          [x, 2.245, z + v + 0.044],
        ],
        r,
        c,
        24,
      );
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 4;
      const k = point(x, 2.245, z + 0.714, white);
      for (const ang of [a + 0.065, a + PI / 4 - 0.065])
        point(x + 0.158 * cos(ang), 2.245 + 0.158 * sin(ang), z + 0.714, i % 2 ? 0x49e7ce : 0x45b2d4, 1.3);
      g.i.push(k, k + 1, k + 2);
    }
    drop(x, 2.909, z + 0.694, 0.114, 0x37e8d3);

    // Arched blue-green entry with a brass fanlight and a worn stone stoop.
    for (const [r, v, w, c] of [
      [0.548, 0.223, 0.103, bark],
      [0.51, 0.263, 0.075, cedar],
      [0.455, 0.296, 0.035, gold],
    ])
      sweep(arch(x, 1.18, z + v, r, 0.104), w, c, 8);
    for (let i = -4; i <= 4; i++) {
      const u = i * 0.097;
      const h = 1.18 + sqrt(0.469 ** 2 - u * u);
      place(u, h / 2, 0.237, 0.097, h, 0.104, i % 2 ? 0x20686b : 0x2e8181);
    }
    const fan = arch(x, 1.18, z + 0.301, 0.397, 1.135).slice(1, -1);
    const start = point(x, 1.18, z + 0.312, cream, 1.44);
    for (const [i, q] of fan.entries()) {
      point(...q, 0xff9339, 1.39);
      if (i) g.i.push(start, start + i + 1, start + i);
    }
    for (let i = 0; i <= 16; i += 4) sweep([[x, 1.18, z + 0.319], fan[i]], 0.021, brass, 5);
    for (const y of [0.31, 1.032, 1.18]) place(0, y, 0.302, 0.856, 0.062, 0.054, y === 1.18 ? honey : deep);
    for (let i = -1; i <= 1; i++) {
      place(i * 0.248, 0.675, 0.29, 0.198, 0.508, 0.064, deep);
      place(i * 0.248, 0.68, 0.327, 0.14, 0.415, 0.024, tile);
    }
    oval(x + 0.323, 0.884, z + 0.363, 0.057, 0.071, 0.057, gold);
    place(0, 0.062, 0.414, 1.405, 0.1, 0.503, 0x865254);
    place(0, 0.127, 0.343, 1.248, 0.071, 0.467, 0xe5ad79);
    for (let j = 0; j < 5; j++) {
      const u = x + sin(0.94 * j) * 0.09,
        v = z + 0.807 + j * 0.351;
      turn(
        u,
        0.012,
        v,
        range(0.42, 0.57),
        0.04,
        0.186,
        [
          [0, 1, 0xad7d68],
          [0.84, 0.93, 0xe5bb8c],
          [1, 0.82, 0xf4d2a5],
        ],
        9,
        0.096,
      );
    }

    // A brass rack of the five ash flutes. Recessed finger holes, flared
    // feet and a streak of reflected light keep them distinct at an angle.
    place(1.51, 1.152, 0.191, 1.4, 1.236, 0.173, redwood);
    place(1.51, 1.152, 0.287, 1.279, 1.12, 0.086, honey);
    place(1.51, 1.152, 0.335, 1.18, 1.013, 0.044, ink);
    for (let i = 0; i < 5; i++) {
      const x0 = x + 1.51 + (i - 2) * 0.219,
        y = 0.767,
        v = z + 0.425;
      const h = [1, 0.797, 0.913, 0.744, 0.851][i],
        c = glass[i];
      turn(
        x0,
        y,
        v,
        0.086,
        h,
        0.086,
        [
          [0, 1, c],
          [0.06, 0.99, c, 1.28],
          [0.153, 0.62, c],
          [0.83, 0.62, c, 1.48],
          [0.91, 0.7, c],
          [1, 0.55, mix(c, white, 0.4)],
        ],
        10,
      );
      for (const f of [0.014, 0.152, 0.8, 0.957])
        pole(x0, y + f * h, v, f === 0.014 ? 0.092 : 0.067, 0.026, gold, 8);
      pole(x0 + 0.038, y + 0.19 * h, v + 0.038, 0.008, 0.58 * h, white, 4);
      for (let j = 0; j < 4; j++)
        oval(x0 - 0.012, y + h * (0.33 + 0.105 * j), v + 0.054, 0.017, 0.021, 0.009, ink, 5);
    }
    for (const y of [0.685, 1.772]) place(1.515, y, 0.335, 1.44, 0.116, 0.392, cedar);
    place(1.515, 0.761, 0.412, 1.27, 0.058, 0.179, honey);
    place(1.515, 1.837, 0.342, 1.48, 0.036, 0.415, gold);
    for (const v of [-0.369, -1.415]) {
      const u = x + 2.384;
      turn(u, 0.12, z + v, 0.172, 0.35, 0.182, [
        [0, 0.56, brick],
        [0.7, 0.95, cedar],
        [0.8, 1, honey],
        [1, 0.87, brick],
      ]);
      rosette(u, 0.464, z + v, 0.225);
    }
    for (const u of [-1.036, 2.26]) {
      place(u, 1.67, 0.342, 0.081, 0.078, 0.391, bark);
      pole(x + u, 1.45, z + 0.497, 0.021, 0.22, brass);
      drop(x + u, 1.31, z + 0.497, 0.169, 0xff9627);
    }

    // Fired brick chimney, stepped copper flashing and a vented rain hood.
    const u = cx + 1.134,
      v = ridge - 0.25;
    turn(
      u,
      2.41,
      v,
      0.438,
      1.88,
      0.438,
      [
        [0, 1, bark],
        [0.24, 1, brick],
        [0.43, 0.79, redwood],
        [0.77, 0.73, brick],
        [0.94, 0.82, cedar],
        [1, 0.84, brick],
      ],
      10,
    );
    for (let i = 0; i < 7; i++) {
      const y = 3.161 + i * 0.173,
        r = 0.356 + abs(i - 3) * 0.016;
      pole(u, y, v, r, 0.037, 0x783a39, 10);
      for (let j = 0; j < 8; j++) {
        const a = ((j + i * 0.5) * PI) / 4;
        pole(
          u + cos(a) * r * 0.81,
          y + 0.025,
          v + sin(a) * r * 0.81,
          0.092,
          0.152,
          pick([0xbd5439, 0xd47341, 0xb55039]),
          7,
        );
      }
    }
    pole(u, 4.256, v, 0.446, 0.116, deep, 12);
    pole(u, 4.35, v, 0.45, 0.042, brass, 12);
    pole(u, 4.39, v, 0.301, 0.176, ink, 12);
    for (let i = 0; i < 6; i++)
      pole(u + 0.32 * cos((i * PI) / 3), 4.37, v + 0.32 * sin((i * PI) / 3), 0.035, 0.21, honey);
    turn(
      u,
      4.548,
      v,
      0.514,
      0.414,
      0.514,
      [
        [0, 1, bark],
        [0.14, 1, brass],
        [0.23, 0.91, cedar],
        [0.81, 0.29, honey],
        [1, 0.19, brass],
      ],
      12,
    );
    oval(u, 5.01, v, 0.08, 0.11, 0.08, deep);
    // Hang the short eastern swag from the ridge so the approach from
    // the grass stays visible from the steeper camera behind the eave.
    pole(x - 1.54, 1.948, z + 0.407, 0.047, 0.88, brass, 8);
    oval(x - 1.54, 2.868, z + 0.407, 0.077, 0.104, 0.077, gold);
    garland(standard(x - 5.4, z - 0.63, 2.77), [x - 1.54, 2.81, z + 0.407], 0.35, 7, 0.093);
    garland([x + 2.54, 3.287, ridge], standard(x + 4.63, z - 1.624, 2.92), 0.33, 6, 0.09);
  }
  for (const { x, z, to } of map.warps) if (to === "30.0") workshop(x, z);

  // A sparse veil of flakes in the ash weather band. Short, folded facets
  // turn alternately toward the sun and the blue shadow of the escarpment.
  for (let i = 0; i < 940; i++) {
    const x = range(15, 92),
      z = range(1.5, 15);
    if (random() > ash(x, z) || solid(round(x), round(z))) continue;
    const h = range(0.36, 3.65),
      s = range(0.009, 0.034);
    at(x, z, 6);
    const k = point(x - s, h, z, 0xc4bac8);
    point(x - 0.14 * s, h + s, z - 0.34 * s, white, 1.54);
    point(x + 1.38 * s, h + 0.46 * s, z - 0.46 * s, 0xfff8e8, 1.26);
    point(x + 0.17 * s, h - 0.54 * s, z + s * 0.56, 0xd3ced0);
    quad(k, k + 3, k + 2, k + 1);
  }

  const surface = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  for (const { p, c, i, material } of cells.values()) {
    if (!i.length) continue;
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    geo.setAttribute("color", new T.Float32BufferAttribute(c, 3));
    geo.setIndex(i);
    geo.computeVertexNormals();
    const mesh = new T.Mesh(geo, surface);
    mesh.userData.fieldMaterial = material;
    root.add(mesh);
  }
}
