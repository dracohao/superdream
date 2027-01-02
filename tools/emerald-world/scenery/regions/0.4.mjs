// Fortree City · Route 119 to Route 120
export const name = "Fortree City";

// The cartridge supplies the live graphic and pose. In particular, object 7
// (Kecleon) must never fall back to a human while the Scope script runs.
export const actors = { 1: 2, 2: 1, 3: 4, 4: 3, 5: 8, 6: 3, 7: 0 };

export default function fortree({ T, root, map, random, tree, path, flower, boulder, buildings = [] }) {
  const { PI, sin, cos, abs, floor, max, min, hypot, sqrt } = Math;
  const tau = 2 * PI,
    sides = [-1, 1];
  const range = (a, b) => a + random() * (b - a);
  const pick = (a) => a[floor(random() * a.length)];
  const ease = (a, b, x) => T.MathUtils.smoothstep(x, a, b);
  const ink = 0x263744,
    umber = 0x522f30,
    bark = 0x794133,
    chestnut = 0xa85733;
  const cedar = 0xc2753d,
    honey = 0xe59a50,
    cane = 0xf4be71,
    brass = 0xe89a39;
  const gold = 0xffcf61,
    linen = 0xffe6ad,
    pearl = 0xfff4d1,
    terracotta = 0xca5239;
  const bay = 0x134e54,
    peacock = 0x1a7576,
    jade = 0x39a583,
    foam = 0x87d9b4;
  const sky = 0x8cddd9,
    blue = 0x257fa5,
    lapis = 0x1f4e71;
  const petals = [0xff6859, 0xff9470, 0xffbd81, 0xffecc0];
  const stars = [0xffbb27, 0xffdd6a, 0xfff8d2];
  const frond = [0x2e7546, 0x589b38, 0x8cc33e, 0xb9d94c];

  // One indexed surface per field batch. Material 1 receives the meadow's
  // grain and contact shadows. Use it only on surfaces the player stands on.
  const patches = new Map(),
    palette = new Map();
  let g;
  function at(x, z, ground = false) {
    const key = [floor((x + 0.5) / 5), floor((z + 0.5) / 5), +ground].join();
    if (!patches.has(key)) patches.set(key, { p: [], c: [], i: [], ground });
    g = patches.get(key);
  }
  function pigment(c) {
    if (c.isColor) return c;
    if (!palette.has(c)) palette.set(c, new T.Color(c));
    return palette.get(c);
  }
  const tint = (c, f) => pigment(c).clone().multiplyScalar(f);
  const mix = (a, b, t) => pigment(a).clone().lerp(pigment(b), t);
  function pt(x, y, z, c, k = 1) {
    const col = pigment(c);
    g.c.push(k * col.r, k * col.g, k * col.b);
    return g.p.push(x, y, z) / 3 - 1;
  }
  const tri = (a, b, c) => g.i.push(a, b, c);
  const quad = (a, b, c, d) => g.i.push(a, b, c, a, c, d);
  function join(a, b, n) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      quad(a + i, b + i, b + j, a + j);
    }
  }
  function cap(a, n, up = true) {
    for (let j = 2; j < n; j++)
      if (up) tri(a, a + j, a + j - 1);
      else tri(a, a + j - 1, a + j);
  }
  function face(c, points, lights = []) {
    const first = g.p.length / 3;
    for (let j = 0; j < points.length; j++) {
      pt(...points[j], c, lights[j]);
      if (j >= 2) tri(first, first + j - 1, first + j);
    }
  }

  // Chamfered timber with a planed top and a darker underside.
  function board(c, x, y, z, w, h, d, r = 0.023) {
    const a = w / 2,
      b = d / 2,
      e = min(r, a * 0.46, b * 0.46, h * 0.38),
      low = y - h / 2,
      top = y + h / 2;
    function loop(u, v, t, k) {
      const i = pt(x - u, t, z - v, c, k);
      pt(x + u, t, z - v, c, k);
      pt(x + u, t, z + v, c, k);
      pt(x - u, t, z + v, c, k);
      return i;
    }
    const i = loop(a, b, low, 0.52),
      j = loop(a, b, top - e, 0.94),
      k = loop(a - e, b - e, top, 1.08);
    join(i, j, 4);
    join(j, k, 4);
    cap(loop(a - e, b - e, top, 1), 4);
    if (low > 0.08) cap(i, 4, false);
  }

  // Elliptical turning. Profile entries give height, radius, light and
  // optionally a different fore-aft radius. Rotate towards the road for glass.
  function turn(c, x, y, z, profile, n = 10, front = false) {
    let last;
    for (const [h, w, k = 1, d = w] of profile) {
      const b = g.p.length / 3;
      for (let j = 0; j < n; j++) {
        const a = (tau * j) / n,
          u = w * cos(a),
          v = d * sin(a);
        if (front) pt(x + u, y - v, z + h, c, k);
        else pt(x + u, y + h, z + v, c, k);
      }
      if (last !== undefined) join(last, b, n);
      last = b;
    }
    cap(last, n);
  }
  function bead(c, x, y, z, w, h = w, d = w, n = 7) {
    turn(
      c,
      x,
      y,
      z,
      [
        [-0.94 * h, 0.31 * w, 0.52, 0.31 * d],
        [-0.22 * h, w, 0.84, d],
        [0.49 * h, 0.88 * w, 1.04, 0.88 * d],
        [0.97 * h, 0.29 * w, 1.18, 0.29 * d],
      ],
      n,
    );
  }
  function disc(c, x, y, z, r, d = 0.04, n = 20) {
    turn(
      c,
      x,
      y,
      z,
      [
        [-d, r, 0.57],
        [-d * 0.34, r, 0.95],
        [0, 0.91 * r, 1.1],
      ],
      n,
      true,
    );
  }

  // Transport a cross section along the grain. Shared rings keep long
  // curves continuous even where a branch turns up into a fork.
  function sweep(c, points, r, n = 6, fluted = false) {
    let u, prev;
    const axis = new T.Vector3(),
      v = new T.Vector3();
    for (let i = 0; i < points.length; i++) {
      const a = points[max(0, i - 1)],
        b = points[min(i + 1, points.length - 1)];
      const [x, y, z, radius = r] = points[i];
      axis.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
      if (!u) u = abs(axis.z) < 0.92 ? new T.Vector3(0, 0, 1) : new T.Vector3(1, 0, 0);
      v.crossVectors(u, axis).normalize();
      u.crossVectors(axis, v).normalize();
      const start = g.p.length / 3;
      for (let j = 0; j < n; j++) {
        const angle = (tau * j) / n,
          grain = fluted ? 0.13 * cos(5 * angle + i * 0.34) + 0.07 * sin(3 * angle) : 0;
        const l = radius * (1 + grain),
          s = cos(angle) * l,
          t = sin(angle) * l;
        pt(
          x + u.x * s + v.x * t,
          y + u.y * s + v.y * t,
          z + u.z * s + v.z * t,
          c,
          (0.92 + grain * 1.74) * (fluted ? 0.59 + 0.41 * min(1, y + 0.1) : 1),
        );
      }
      if (i) join(prev, start, n);
      prev = start;
    }
  }
  const rod = (c, a, b, r, n) => sweep(c, [a, b], r, n);
  const limb = (a, c = bark, n = 12) => sweep(c, a, 0, n, true);

  // Folded blades, with a bright midrib and a rolled, tapering tip.
  function leaf(c, x, y, z, a, l, w, rise, curl) {
    const dx = cos(a),
      dz = sin(a);
    function edge(t, s, h, k) {
      return pt(x + l * dx * t - w * dz * s, y + h + t * rise, z + l * dz * t + w * dx * s, c, k);
    }
    const b = edge(0, 0, 0, 0.4);
    edge(0.39, -1, curl * 0.81, 0.79);
    edge(0.44, 0, curl + w * 0.3, 1.19);
    edge(0.39, 1, curl * 0.7, 0.67);
    edge(0.78, -0.66, curl * 0.62, 1.1);
    edge(0.78, 0, curl * 0.74 + w * 0.18, 1.26);
    edge(0.78, 0.66, curl * 0.56, 0.92);
    edge(1, 0, 0, 1.04);
    for (let i = 1; i <= 2; i++) {
      tri(b, b + i + 1, b + i);
      quad(b + i, b + i + 1, b + i + 4, b + i + 3);
      tri(b + i + 3, b + i + 4, b + 7);
    }
  }
  function rosette(x, y, z, r, colors = frond, count = 9) {
    const a = range(0, tau);
    for (let j = 0; j < count; j++) {
      const k = j / count,
        s = r * range(0.74, 1.09);
      leaf(pick(colors), x, y, z, a + j * 2.4, s * (1 - 0.56 * k), s * 0.19, s * (0.12 + 0.84 * k), s * 0.35);
    }
  }
  function blossom(x, y, z, r, c) {
    for (let j = 0; j < 5; j++) {
      const a = (j * tau) / 5,
        dx = r * cos(a),
        dz = r * sin(a);
      const b = pt(x, y, z, c, 0.57);
      pt(x + dx * 0.48 + dz * 0.36, y + 0.4 * r, z + dz * 0.48 - dx * 0.36, c, 0.95);
      pt(x + dx, y + 0.35 * r, z + dz, c, 1.33);
      pt(x + dx * 0.48 - dz * 0.36, y + 0.36 * r, z + dz * 0.48 + dx * 0.36, c, 1.14);
      quad(b, b + 3, b + 2, b + 1);
    }
    bead(gold, x, y + r * 0.34, z, 0.29 * r, 0.32 * r, 0.29 * r, 5);
  }
  function vine(x, y, z, l, flowers = false) {
    const n = Math.ceil(l / 0.135),
      stem = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        u = x + 0.067 * sin(5 * t),
        h = y - t * l,
        v = z + 0.064 * cos(4 * t);
      stem.push([u, h, v]);
      const r = 0.12 * (1 - 0.58 * t);
      if (flowers && i > n * 0.46) {
        bead(i % 3 ? 0xf36d61 : 0xffad69, u, h, v + 0.027, r, 1.32 * r, r, 5);
      } else {
        leaf(i % 3 ? 0x639737 : 0x9ac43c, u, h, v, i % 2 ? 0.41 : 2.79, 1.64 * r, r * 0.86, -1.4 * r, 0.045);
      }
    }
    sweep(0x527437, stem, 0.014, 4);
  }

  // Cloudlike lobes over a cool, deeply recessed core. Leaves break up
  // the silhouette at the sunward edge and where fronds spill over a roof.
  function crown(x, y, z, w, h, d, hue, density = 12) {
    const phase = range(0, tau),
      n = 12;
    function surface(a, t, k) {
      const ripple = 0.092 * sin(5 * a + phase) + 0.068 * sin(3 * a + t * 2) + 0.058 * cos(7 * a - 3 * t);
      const r = k * (1 + ripple);
      return [x + cos(a) * r * w, y + h * (t + k * (ripple + 0.13 * cos(a + phase))), z + sin(a) * d * r];
    }
    const dark = mix(bay, hue, 0.22);
    let prev;
    for (const [t, k, f] of [
      [-0.96, 0.26, 0],
      [-0.56, 0.86, 0.15],
      [0.06, 1, 0.52],
      [0.65, 0.78, 0.91],
      [0.96, 0.26, 1],
    ]) {
      const b = g.p.length / 3;
      for (let i = 0; i < n; i++) {
        const a = (tau * i) / n;
        pt(...surface(a, t, k), mix(dark, hue, f), 0.78 + 0.24 * f + 0.16 * cos(a) + range(-0.11, 0.11));
      }
      if (prev !== undefined) join(prev, b, n);
      else cap(b, n, false);
      prev = b;
    }
    cap(prev, n);
    for (let j = 0; j < density; j++) {
      const a = phase + 2.4 * j,
        t = range(-0.35, 0.91),
        r = min(0.44, w * 0.43) * range(0.62, 1.25);
      const p = surface(a, t, 0.89 * sqrt(1 - t * t));
      const base = mix(dark, hue, 0.57 + 0.46 * t);
      for (let k = -1; k <= 1; k++)
        leaf(
          k ? base : tint(base, 1.24),
          ...p,
          a + 0.53 * k,
          r,
          0.29 * r,
          r * (t - 0.55 + 0.24 * k),
          0.33 * r,
        );
    }
  }

  // The walk surface stays within a boot sole of y=0. Undercut it with
  // graduated, overlapping sprays and a dark well between the tree crowns.
  function shadeBed(x, z, w, d, c) {
    const n = 15,
      phase = range(0, tau);
    let prev;
    for (const [k, y, t] of [
      [1.12, -0.009, 0.94],
      [0.89, 0.012, 0.83],
      [0.47, 0.015, 0.47],
      [0.14, 0.017, 0.28],
    ]) {
      const start = g.p.length / 3;
      for (let j = 0; j < n; j++) {
        const a = (j * tau) / n,
          r = k * (1 + 0.053 * cos(a * 5 + phase) + 0.05 * sin(a * 3));
        pt(x + w * r * cos(a), y, z + d * r * sin(a), c, t);
      }
      if (prev !== undefined) join(prev, start, n);
      prev = start;
    }
    cap(prev, n);
  }
  const deep = [0x155250, 0x1a6454, 0x257653, 0x457e3d];
  function hollow(l, r, z, depth) {
    path(
      [
        [l, z],
        [r, z],
      ],
      0.94,
    );
    for (let x = l + 0.24; x < r + 0.5; x += 1.36) {
      at(x, z);
      shadeBed(x, z, 1.58, depth, 0x235c4b);
      for (const s of sides) {
        for (let i = 0; i < 8; i++) {
          const t = range(0, 1),
            v = z + s * (0.58 + (depth - 0.72) * t),
            u = x + range(-0.64, 0.64);
          const size = 0.09 + 0.23 * t;
          if (!map.solid(Math.round(u), Math.round(v))) continue;
          if (map.warps.some((p) => abs(u - p.x) < 0.95 && abs(v - p.z) < 1)) continue;
          for (let j = 0; j < 5; j++)
            leaf(
              tint(pick(deep), 0.45 + 0.59 * t),
              u,
              0.013,
              v,
              j * 2.4 + u,
              size,
              size * 0.31,
              range(0.005, 0.064),
              size * 0.31,
            );
        }
      }
    }
  }

  function lantern(x, y, z, s = 1) {
    turn(
      umber,
      x,
      y,
      z,
      [
        [-0.237 * s, 0.062 * s],
        [-0.152 * s, 0.106 * s],
        [0.14 * s, 0.101 * s],
        [0.21 * s, 0.052 * s],
      ],
      7,
    );
    turn(
      0xff882e,
      x,
      y,
      z,
      [
        [-0.16 * s, 0.082 * s, 0.72],
        [-0.106 * s, 0.128 * s, 1.24],
        [0, 0.138 * s, 1.43],
        [0.106 * s, 0.128 * s, 1.15],
        [0.16 * s, 0.082 * s, 0.81],
      ],
      9,
    );
    turn(
      linen,
      x,
      y,
      z,
      [
        [-0.062 * s, 0.14 * s, 1.1],
        [0.046 * s, 0.14 * s, 1.35],
      ],
      9,
    );
    turn(
      bay,
      x,
      y,
      z,
      [
        [0.134 * s, 0.166 * s],
        [0.178 * s, 0.166 * s],
        [0.242 * s, 0.073 * s],
      ],
      9,
    );
    rod(terracotta, [x, y - 0.213 * s, z], [x, y - 0.376 * s, z, 0.042 * s], 0.023 * s);
  }
  const posts = [];
  function piling(x, z, h, lit = false) {
    if (posts.some(([u, v]) => hypot(u - x, v - z) < 0.12)) return;
    posts.push([x, z]);
    at(x, z);
    turn(
      bark,
      x,
      0,
      z,
      [
        [-0.03, 0.111, 0.48],
        [0.14, 0.1],
        [h - 0.062, 0.078],
        [h, 0.085],
      ],
      8,
    );
    for (const y of [0.14, h - 0.19, h - 0.142])
      turn(
        cane,
        x,
        y,
        z,
        [
          [-0.024, 0.098, 0.47],
          [0.012, 0.105],
          [0.027, 0.094, 1.16],
        ],
        8,
      );
    turn(
      0x286361,
      x,
      h,
      z,
      [
        [-0.062, 0.096],
        [0.005, 0.103],
        [0.029, 0.081],
      ],
      8,
    );
    turn(
      honey,
      x,
      h,
      z,
      [
        [0.03, 0.068],
        [0.044, 0.061],
      ],
      8,
    );
    if (lit) lantern(x, h + 0.237, z, 0.78);
    if (h > 0.65 && (h <= 0.68 || map.solid(Math.round(x), floor(z))) && cos(6 * x + z) > 0.22) {
      // Leave bare posts where a pedestrian can walk right up to the rail.
      const s = h > 0.8 ? -1 : 1;
      const stem = [];
      for (let j = 0; j < 7; j++) {
        const a = 1.2 * j;
        const p = [x + 0.102 * cos(a), h * (0.12 + 0.114 * j), z + 0.09 * sin(a)];
        stem.push(p);
        leaf(j % 2 ? 0x3e8447 : 0x8fbf38, ...p, a * 0.41 * s, 0.148, 0.079, 0.058, 0.052);
      }
      sweep(0x649740, stem, 0.019, 4);
    }
  }
  // A high back rope and a lower, loosely slung front one leave the
  // travellers' faces clear. Change the sag with each span's actual length.
  function rail(x, z, u, v, high = false, light = false) {
    const length = hypot(u - x, v - z),
      count = Math.ceil(length / 3.85);
    const h = high ? (length > 5 ? 0.879 : length > 2 ? 1.083 : 0.93) : 0.68;
    for (let i = 0; i <= count; i++) {
      const t = i / count;
      piling(x + t * (u - x), z + t * (v - z), h, light && (i === 0 || i === count));
      if (!i) continue;
      const div = length / count > 1.5 ? 10 : 6;
      const top = [],
        bottom = [];
      for (let j = 0; j <= div; j++) {
        const k = j / div,
          f = (i - 1 + k) / count,
          a = x + (u - x) * f,
          b = z + (v - z) * f;
        const sag = 4 * k * (1 - k) * min(high ? 0.392 : 0.23, (length / count) * (high ? 0.127 : 0.083));
        const y = h - 0.145 - sag;
        top.push([a, y, b]);
        bottom.push([a, 0.28 - 0.57 * sag, b]);
        if (j === div / 2 || (high && (j === 2 || j === div - 2))) {
          rod(chestnut, [a, 0.07, b], [a, y, b], 0.014, 5);
          bead(brass, a, y, b, 0.044, 0.037, 0.043, 5);
        }
      }
      sweep(0xf2bf78, top, 0.043);
      sweep(0xb27942, bottom, 0.022, 5);
      // Seize the cable just inside the posts. Lace only the long back
      // spans, using the actual sagged rings as attachment points.
      if (div === 10 && (high || length / count >= 3)) {
        for (const j of [1, div - 1]) {
          const [a, y, b] = top[j];
          const dy = ((top[j + 1][1] - top[j - 1][1]) * div * count) / (2 * length);
          const along = (t, r) => [a + (t * (u - x)) / length, y + t * dy, b + (t * (v - z)) / length, r];
          sweep(
            bay,
            [along(-0.103, 0.035), along(-0.084, 0.058), along(0.084, 0.058), along(0.103, 0.035)],
            0.058,
            7,
          );
          for (const t of [-0.067, 0.067]) rod(gold, along(t - 0.012), along(t + 0.012), 0.061, 7);
        }
        if (high) {
          for (const j of [2, 8]) {
            const step = j < 5 ? 1 : -1;
            sweep(honey, [top[j], bottom[j + step], top[j + 2 * step]], 0.022, 5);
            bead(peacock, ...bottom[j + step], 0.052, 0.061, 0.049, 6);
          }
        }
      }
    }
  }
  const wood = [0xb96c3d, 0xc77742, 0xd98c4b, 0xe9a654, 0xcd7941, 0xd18c51];
  // Rounded ends catch a thin highlight. Strips run across the boards for
  // quieter grain on the tread, bruised edges, and dark gaps between slats.
  function plank(x, z, w, d, longway, base, y, nails) {
    function local(u, v, h) {
      return longway ? [x + v, h, z - u] : [x + u, h, z + v];
    }
    const a = w * 0.5,
      b = d * 0.5;
    const rim = min(0.022, a * 0.17),
      delta = range(-0.008, 0.008);
    let prev;
    for (const [v, t, e] of [
      [-b, 0.42, rim],
      [-b + 0.026, 0.72, 0],
      [-b * 0.58, 1, 0],
      [b * 0.56, 1.09, 0],
      [b - 0.028, 0.85, 0],
      [b, 0.55, rim],
    ]) {
      const i = g.p.length / 3;
      for (const side of sides) pt(...local(side * (a - e) + delta * v, v, y - e * 0.57), base, t);
      if (prev !== undefined) quad(prev, i, i + 1, prev + 1);
      prev = i;
    }
    const k = range(-0.53, 0.55) * a,
      o = range(0.21, 0.83) * b;
    face(tint(base, 0.72), [
      local(k - 0.012, -o, y + 0.0025),
      local(k + 0.024, 0.38 * b, y + 0.0025),
      local(k + 0.014, -o, y + 0.0025),
    ]);
    face(tint(base, 1.25), [
      local(-k - 0.009, o, y + 0.0025),
      local(-k + 0.009, o, y + 0.0025),
      local(-k + 0.008, -o * 0.64, y + 0.0025),
    ]);
    if (nails)
      for (const s of sides) {
        const v = (b - 0.113) * s;
        face(umber, [
          local(-0.029, v - 0.023, y + 0.003),
          local(-0.021, v + 0.026, y + 0.003),
          local(0.027, v + 0.017, y + 0.003),
          local(0.025, v - 0.022, y + 0.003),
        ]);
      }
  }
  function deck(l, r, z, width, landing = false, crossing = false) {
    path(
      [
        [l + 0.1, z],
        [r - 0.1, z],
      ],
      width * 0.53 + 0.23,
    );
    const count = Math.round((r - l) / (landing ? 0.345 : 0.28));
    for (let j = 0; j < count; j++) {
      const k = (j + 0.5) / count,
        x = l + (r - l) * k,
        d = width + (landing ? 0 : range(-0.033, 0.033));
      const h = landing ? 0.034 : 0.024 + 0.01 * (2 * k - 1) ** 2;
      at(x, z, true);
      if (!crossing) board(umber, x, -0.021, z, (r - l) / count + 0.004, 0.072, d - 0.04, 0.009);
      plank(
        x,
        z,
        (r - l) / count - (crossing ? 0.045 : 0.013),
        d,
        false,
        pick(wood),
        h,
        !landing || j % 2 === 0,
      );
    }
    if (!landing)
      for (const s of sides) {
        at((l + r) / 2, z);
        rod(
          bark,
          [l, 0.036, z + s * (width * 0.5 - 0.077)],
          [r, 0.036, z + s * (width * 0.5 - 0.077)],
          0.044,
        );
      }
  }
  function stairs(x, z) {
    // The two ladder metatiles are walked at the field's fixed height.
    // Short treads and converging stiles describe the climb in perspective.
    path(
      [
        [x, z + 0.38],
        [x, z + 2.52],
      ],
      0.85,
    );
    at(x, z + 1.5, true);
    board(umber, x, -0.02, z + 1.515, 1.05, 0.073, 1.99);
    for (let j = 0; j < 9; j++) {
      const k = j / 9,
        v = z + 0.64 + j * 0.22;
      plank(x, v, 0.205, 1.17 - 0.16 * k, true, j % 2 ? honey : 0xdd9048, 0.035 - 0.011 * k, true);
    }
    at(x, z + 1.5);
    for (const s of sides) {
      const a = x + 0.61 * s,
        b = x + 0.523 * s;
      rod(chestnut, [a, 0.072, z + 0.51], [b, 0.038, z + 2.45], 0.063);
      rod(cane, [a, 0.12, z + 0.51], [b, 0.085, z + 2.45], 0.026);
      rod(cedar, [a, 0.566, z + 0.54], [b, 0.282, z + 2.38], 0.045);
      piling(b, z + 2.38, 0.435);
    }
  }

  // Bowed arch with independently inset reveals. The step on an open
  // treehouse warp extends through the event centre to the shadow inside.
  function arch(x, z, r, spring, c, frame) {
    const loop = [[x - r, 0.038, z]];
    for (let j = 0; j <= 14; j++) {
      const a = (PI * j) / 14;
      loop.push([x - r * cos(a), spring + r * sin(a), z]);
    }
    loop.push([x + r, 0.038, z]);
    const center = pt(x, 0.75, z, c, 1.05);
    for (let i = 0; i < loop.length; i++) {
      const b = pt(...loop[i], c, i === 0 || i === loop.length - 1 ? 0.4 : 0.71);
      if (i) tri(center, b, b - 1);
    }
    tri(center, center + 1, center + loop.length);
    sweep(frame, loop, 0.073, 9);
  }
  function portal(x, z, paint, shop = false) {
    arch(x, z - 0.072, 0.571, 1.275, umber, umber);
    arch(x, z, 0.513, 1.261, ink, honey);
    arch(x, z + 0.024, 0.443, 1.26, paint, brass);
    for (let i = -2; i <= 2; i++) {
      const u = x + 0.169 * i;
      board(i % 2 ? tint(paint, 0.81) : paint, u, 0.57, z + 0.049, 0.164, 1.066, 0.037);
    }
    disc(umber, x, 1.328, z + 0.081, 0.313, 0.062);
    disc(shop ? sky : 0xffbc56, x, 1.328, z + 0.11, 0.259);
    disc(shop ? 0xd1f8ed : linen, x, 1.311, z + 0.12, 0.195);
    for (const s of sides)
      rod(
        chestnut,
        [x - 0.186, 1.328 + s * 0.186, z + 0.122],
        [x + 0.186, 1.328 - s * 0.186, z + 0.122],
        0.018,
      );
    board(brass, x, 0.231, z + 0.079, 0.814, 0.045, 0.046);
    disc(umber, x + 0.281, 0.788, z + 0.102, 0.086, 0.04, 10);
    bead(gold, x + 0.281, 0.788, z + 0.137, 0.062);
  }
  function planter(x, y, z, w, colors) {
    board(umber, x, y, z, w, 0.213, 0.267);
    board(terracotta, x, y + 0.044, z, w + 0.037, 0.147, 0.284);
    board(honey, x, y + 0.105, z, w + 0.067, 0.062, 0.311);
    for (let i = 0; i < 8; i++) {
      const u = x + (i - 3.5) * w * 0.119,
        v = z + range(-0.061, 0.087);
      const r = range(0.12, 0.187);
      leaf(pick(frond), u, y + 0.105, v, i % 2 ? 0.82 : 2.17, r, r * 0.53, i % 3 ? 0.071 : -0.076, 0.136);
      if (i % 3) blossom(u, y + range(0.21, 0.274), v + 0.041, 0.085, pick(colors));
    }
  }
  function porthole(x, y, z, c, colors) {
    disc(umber, x, y, z, 0.424, 0.18);
    disc(cane, x, y, z + 0.038, 0.366);
    disc(bay, x, y, z + 0.069, 0.322);
    disc(sky, x, y, z + 0.096, 0.274);
    disc(0xffe2a3, x, y - 0.042, z + 0.108, 0.209);
    for (const s of sides) board(chestnut, x + s * 0.144, y, z + 0.123, 0.037, 0.475, 0.038);
    board(umber, x, y + 0.032, z + 0.137, 0.609, 0.045, 0.057);
    for (const s of sides) {
      const u = x + s * 0.432;
      board(c, u, y, z, 0.128, 0.492, 0.123);
      board(honey, u, y + 0.169, z + 0.056, 0.142, 0.041, 0.05);
    }
    planter(x, y - 0.526, z + 0.123, 0.803, colors);
  }

  // Overlapping rows of curved leaf shingles. The edges lift away from
  // the next leaf, with a lighter centre fold and a scalloped lower lip.
  function leafRoof(x, z, colors) {
    const mid = z - 0.869;
    turn(
      bark,
      x,
      0,
      mid,
      [
        [1.854, 1.85, 0.48, 1.22],
        [1.939, 2.091, 1, 1.363],
        [2.051, 1.96, 1, 1.357],
      ],
      32,
    );
    turn(
      cane,
      x,
      0,
      mid,
      [
        [1.919, 2.11, 0.71, 1.381],
        [1.974, 2.114, 1, 1.388],
      ],
      32,
    );
    turn(
      tint(colors[0], 0.58),
      x,
      0,
      mid,
      [
        [1.99, 1.98, 1, 1.29],
        [2.364, 1.525, 1, 1.016],
        [2.844, 0.855, 1, 0.587],
        [3.094, 0.375, 1, 0.304],
      ],
      32,
    );
    for (let tier = 0; tier < 3; tier++) {
      const n = [24, 20, 14][tier];
      const base = [2.06, 2.375, 2.68][tier],
        rad = [2.18, 1.924, 1.512][tier];
      const slope = [0.512, 0.768, 1.081][tier];
      for (let i = 0; i < n; i++) {
        const a = (tau * (i + (tier % 2) * 0.5)) / n;
        const c = tint(colors[tier], range(0.82, 1.16)),
          phase = range(-0.023, 0.023);
        let prev;
        for (const [t, width, dy, k] of [
          [0, 0.84, 0, 0.61],
          [0.38, 1, 0.13, 0.94],
          [0.86, 1, 0.31, 1.08],
          [1, 0.81, 0.435, 0.83],
        ]) {
          const start = g.p.length / 3;
          for (const f of [-1, -0.73, 0, 0.73, 1]) {
            const u = a + (PI * f * width) / n,
              wave = 0.049 * sin(3 * u) + 0.024 * sin(7 * u);
            const lip = t === 1 ? (1 - f * f) * (0.113 + 0.063 * sin(4 * a + x) + phase) : 0;
            const r = rad - slope * (1 - t) + lip + wave;
            const bend = 0.051 * (1 - abs(f)) + 0.054 * f * f * (1 - t) - 0.047 * t ** 4 - 0.14 * lip;
            pt(
              x + cos(u) * r,
              base + 0.394 - dy + bend + wave + phase,
              mid + sin(u) * r * 0.684,
              t === 1 ? mix(c, cane, 0.095) : c,
              k * (f === 0 ? 1.18 : abs(f) === 1 ? 0.71 : 1),
            );
          }
          if (prev !== undefined)
            for (let j = 0; j < 4; j++) quad(prev + j, prev + j + 1, start + j + 1, start + j);
          prev = start;
        }
        const tip = g.p.length / 3;
        for (let j = 0; j < 5; j++) {
          const p = (prev + j) * 3;
          pt(g.p[p], g.p[p + 1] - 0.046, g.p[p + 2], colors[0], 0.43);
        }
        for (let j = 0; j < 4; j++) quad(prev + j, prev + j + 1, tip + j + 1, tip + j);
      }
    }
    turn(
      brass,
      x,
      3.071,
      mid,
      [
        [-0.052, 0.531, 0.54, 0.411],
        [0.029, 0.502, 1, 0.392],
        [0.135, 0.248, 1, 0.22],
      ],
      17,
    );
  }

  // A fork-bound sling cups the window box. The front and rear cords
  // split at a glazed toggle, leaving the lantern and glass unobstructed.
  function sling(x, z, s, accent) {
    const p = (u, y, v) => [x + s * u, y, z + v];
    const toggle = p(1.863, 1.115, 0.31);
    sweep(
      cane,
      [p(2.25, 2.48, -0.72), p(2.238, 2.255, -0.521), p(2.107, 1.89, -0.224), p(1.959, 1.463, 0.12), toggle],
      0.048,
      7,
    );
    for (const d of [-1, 1]) {
      const end = p(1.442, 0.391, 0.25 + d * 0.139);
      sweep(
        honey,
        [
          toggle,
          p(1.707, 0.733, 0.277 + d * 0.102),
          end,
          p(1.253, 0.365, 0.25 + d * 0.122),
          p(0.805, 0.398, 0.25 + d * 0.097),
          p(0.726, 0.55, 0.25 + d * 0.112),
        ],
        0.036,
      );
    }
    for (const u of [0.793, 1.405]) {
      sweep(
        cane,
        [
          p(u, 0.613, 0.36),
          p(u, 0.56, 0.411),
          p(u, 0.393, 0.406),
          p(u, 0.361, 0.278),
          p(u, 0.398, 0.108),
          p(u, 0.54, 0.096),
        ],
        0.026,
        5,
      );
    }
    bead(umber, ...toggle, 0.111, 0.16, 0.105, 8);
    disc(accent, ...p(1.863, 1.115, 0.417), 0.102, 0.063, 10);
    disc(gold, ...p(1.863, 1.115, 0.445), 0.05, 0.036, 8);
    for (const dy of [-0.119, 0.119])
      turn(
        linen,
        ...p(1.863, 1.115 + dy, 0.31),
        [
          [-0.033, 0.088, 0.68],
          [0.004, 0.094],
          [0.036, 0.08],
        ],
        7,
      );
  }

  function treehouse(x, z, colors, accent, blooms) {
    at(x, z);
    const shop = x === 37,
      south = z === 13;
    const base = z - 0.46,
      start = g.p.length;
    // The trunk pierces the roof. Two outstretched forks cradle the room
    // and turn into the upper canopy. Keep the southern crowns to the sides.
    const lean = x === 12 ? 1 : x === 37 ? -1 : pick(sides);
    limb(
      [
        [x, 0, z - 1.21, 0.564],
        [x - 0.29 * lean, 1.7, z - 1.18, 0.514],
        [x, 3.04, z - 0.86, 0.532],
        [x + 0.36 * lean, 3.74, z - 0.73, 0.421],
        [x + 0.21 * lean, 4.42, z - 0.83, 0.24],
      ],
      bark,
      18,
    );
    for (const s of sides) {
      const u = x + s * 1.89;
      limb(
        [
          [x + s * 1.36, -0.09, base, 0.54],
          [u, 0.39, base - 0.16, 0.386],
          [u + s * 0.27, 1.18, base - 0.47, 0.312],
          [u + s * 0.45, 2.14, base - 0.42, 0.254],
          [u + s * 0.23, 2.75, base - 0.16, 0.206],
          [u + s * 0.59, 3.44, base + 0.12, 0.109],
        ],
        bark,
      );
      limb(
        [
          [u + s * 0.26, 1.434, base - 0.407, 0.217],
          [u - 0.13 * s, 1.76, base, 0.164],
          [u - 0.48 * s, 1.819, base + 0.23, 0.091],
        ],
        chestnut,
        9,
      );
      limb(
        [
          [x, 3.29, z - 0.95, 0.274],
          [x + s * 0.79, 3.43, z - 0.97, 0.239],
          [x + s * 1.51, 3.94, z - 0.831, 0.158],
          [u, 4.107, z - 0.57, 0.103],
        ],
        0x854732,
      );
      rosette(u, 0.018, base + 0.49, 0.49);
    }
    // Polygonal front, with an open recess at the actual door tile.
    const wall = [
      [-1.8, -0.94],
      [-1.64, -1.75],
      [-1.27, -1.973],
      [1.27, -1.973],
      [1.64, -1.75],
      [1.8, -0.94],
      [1.754, -0.204],
      [1.492, 0.04],
      [0.59, 0.04],
      [0.59, -0.39],
      [-0.59, -0.39],
      [-0.59, 0.04],
      [-1.492, 0.04],
      [-1.754, -0.204],
    ];
    for (let j = 0; j < wall.length; j++) {
      const [a, b] = wall[j],
        [u, v] = wall[(j + 1) % wall.length];
      const bands = [
        [0, umber],
        [0.185, chestnut],
        [0.322, honey],
        [0.43, linen],
        [1.595, cane],
        [1.753, umber],
        [1.939],
      ];
      for (let i = 0; i < bands.length - 1; i++) {
        const [low, c] = bands[i],
          top = bands[i + 1][0];
        face(
          j >= 8 && j <= 10 ? umber : c,
          [
            [x + a, low, z + b],
            [x + a, top, z + b],
            [x + u, top, z + v],
            [x + u, low, z + v],
          ],
          [0.61, i === 3 ? 0.82 : 1, i === 3 ? 0.82 : 1, 0.7],
        );
      }
      if (j !== 9) rod(chestnut, [x + a, 0.056, z + b], [x + a, 1.937, z + b], 0.076, 8);
    }
    for (const s of sides) {
      if (!shop && !(x === 32 && s === 1)) sling(x, z, s, accent);
      porthole(x + s * 1.084, 1.054, z + 0.126, accent, blooms);
      rod(honey, [x + s * 0.597, 0.256, z + 0.065], [x + s * 0.597, 1.84, z + 0.065], 0.048);
      rod(chestnut, [x + s * 0.621, 1.448, z + 0.057], [x + s * 0.242, 1.889, z + 0.122], 0.083);
      lantern(x + s * 1.675, 1.481, z + 0.342, 0.78);
      rod(umber, [x + s * 1.675, 1.617, z + 0.342], [x + s * 1.675, 1.959, z + 0.342], 0.021);
    }
    portal(x, z - 0.36, accent, shop);
    board(cedar, x, 0.006, z + 0.034, 1.34, 0.052, 1.05);
    for (const s of sides) board(brass, x + s * 0.496, 0.034, z + 0.167, 0.04, 0.01, 0.716);
    board(linen, x, 0.035, z + 0.382, 0.96, 0.009, 0.047);
    const eaves = g.p.length;
    leafRoof(x, z, colors);
    disc(umber, x, 1.923, z + 0.562, 0.253, 0.138);
    disc(gold, x, 1.923, z + 0.594, 0.208);
    disc(accent, x, 1.923, z + 0.62, 0.166);
    for (const s of sides)
      face(linen, [
        [x, 1.841, z + 0.632],
        [x + s * 0.115, 1.975, z + 0.632],
        [x + s * 0.034, 1.96, z + 0.651],
      ]);
    // Turn up the brim directly over the threshold so the player can
    // walk into the arch without disappearing behind it.
    for (let j = eaves; j < g.p.length; j += 3) {
      const f = (1 - ease(0.245, 0.968, abs(g.p[j] - x))) * ease(-0.46, 0.481, g.p[j + 2] - z);
      g.p[j + 1] += 0.283 * f;
      g.p[j + 2] -= 0.474 * f;
    }
    // Shorten the foreground trees above the narrow lane behind House 5.
    const h = south ? 3.93 : range(4.14, 4.6);
    const leaves = [0x60a232, 0x76ac3d, 0x429145, 0x84b637];
    for (const s of sides) {
      const u = x + s * 2.24,
        v = z - 0.428;
      crown(u, 3.494, v, 0.916, 0.612, 0.86, pick(leaves), 14);
      crown(u + 0.311 * s, 3.176, v + 0.22, 0.587, 0.423, 0.59, 0x629443, 9);
      crown(x + 1.39 * s, h - 0.08, z - 0.727, 1.326, 0.745, 1.091, pick(leaves), 17);
      vine(u + 0.17 * s, 3.33, v + 0.736, range(0.76, 1.28), s === lean);
      vine(u - 0.27 * s, 3.49, v + 0.69, 0.61);
      for (let j = 0; j < 3; j++)
        blossom(u + s * 0.23 * j, 3.575 + 0.112 * j, v + 0.73 - 0.081 * j, 0.118, pick(blooms));
    }
    crown(x + 0.21 * lean, h + 0.48, z - 0.93, 1.59, 0.836, 1.284, 0x85b839, 18);
    crown(x - 0.41 * lean, h + 0.063, z - 0.287, 0.976, 0.591, 0.728, 0x5a9f41, 13);
    if (shop) {
      // The furniture shop hangs a woven striped awning and a chair sign.
      for (let j = -5; j <= 5; j++) {
        const u = x + j * 0.274,
          c = j % 2 ? 0xf56545 : linen;
        if (abs(j) < 2) continue;
        face(c, [
          [u - 0.137, 1.788, z + 0.633],
          [u + 0.137, 1.788, z + 0.633],
          [u + 0.137, 1.962, z + 0.119],
          [u - 0.137, 1.962, z + 0.119],
        ]);
        bead(c, u, 1.758, z + 0.634, 0.142, 0.109, 0.052);
      }
      rod(bark, [x - 1.67, 1.849, z + 0.1], [x - 1.67, 1.849, z + 0.712], 0.06);
      board(bay, x - 1.67, 1.434, z + 0.63, 0.55, 0.557, 0.102);
      for (const s of sides) board(gold, x - 1.67 + s * 0.113, 1.327, z + 0.703, 0.045, 0.173, 0.057);
      board(gold, x - 1.67, 1.411, z + 0.702, 0.351, 0.054, 0.064);
      board(cane, x - 1.67, 1.541, z + 0.702, 0.25, 0.178, 0.067);
    } else if (x === 32) {
      // Mail roost outside the Wingull house.
      rod(bark, [x + 1.962, 0.02, z + 0.232], [x + 1.962, 0.888, z + 0.232], 0.064);
      board(terracotta, x + 1.962, 1, z + 0.232, 0.48, 0.298, 0.367);
      board(linen, x + 1.962, 1, z + 0.433, 0.314, 0.169, 0.043);
      for (const s of sides)
        rod(chestnut, [x + 1.962, 0.968, z + 0.466], [x + 1.962 + s * 0.144, 1.067, z + 0.466], 0.013);
    }
    if (south) {
      // The road brushes the north wall, then bends round the west fork.
      // Train these crowns to lean over their own porch. Taper the western
      // fork of House 5 in particular, beside the single tile at (10,11).
      for (let j = start; j < g.p.length; j += 3) {
        const dx = g.p[j] - x,
          h = g.p[j + 1],
          dz = g.p[j + 2] - z;
        const left = shop ? 2.072 : 1.465;
        const spread = ease(2.52, 3.683, h);
        const u = dx * (1 - spread * (dx < 0 && !shop ? 0.43 : 0.245));
        g.p[j] = x + u + 0.79 * max(0, -left - u) - 0.75 * max(0, u - 2.25);
        const lift = ease(2.3, 4.2, h);
        g.p[j + 2] += lift * (0.802 - 0.28 * (dz + 0.55));
        const rear = -2.521 + h * 0.459;
        if (g.p[j + 2] < z + rear) g.p[j + 2] += (z + rear - g.p[j + 2]) * 0.818;
      }
    }
  }

  // Painted shop lettering, cut as solid strokes so the signs read without
  // a font atlas. Both interaction tiles lie under the same projecting fascia.
  const lettering = {
    M: [
      [0, 0],
      [0, 1],
      [0.5, 0.42],
      [1, 1],
      [1, 0],
    ],
    A: [[0, 0], [0.5, 1], [1, 0], null, [0.21, 0.37], [0.79, 0.37]],
    R: [[0, 0], [0, 1], [0.79, 1], [1, 0.82], [1, 0.61], [0.79, 0.48], [0, 0.48], null, [0.55, 0.48], [1, 0]],
    T: [[0, 1], [1, 1], null, [0.5, 1], [0.5, 0]],
    G: [
      [1, 0.87],
      [0.8, 1],
      [0.19, 1],
      [0, 0.81],
      [0, 0.19],
      [0.19, 0],
      [0.84, 0],
      [1, 0.16],
      [1, 0.47],
      [0.58, 0.47],
    ],
    Y: [[0, 1], [0.5, 0.5], [1, 1], null, [0.5, 0.5], [0.5, 0]],
  };
  function letters(word, x, y, z, h, c) {
    for (let j = 0; j < word.length; j++) {
      let prev;
      for (const p of lettering[word[j]]) {
        if (!p) {
          prev = null;
          continue;
        }
        const v = [
          x + (j - (word.length - 1) * 0.5) * 1.12 * h + (p[0] - 0.5) * h * 0.73,
          y + (p[1] - 0.5) * h,
          z,
        ];
        if (prev) rod(c, prev, v, 0.103 * h, 7);
        prev = v;
      }
    }
  }
  // Domed enamel with a rolled edge and a glint on the upper lobe.
  function heart(x, y, z, r, paint) {
    const outline = new T.Shape();
    outline.moveTo(0, 0.42);
    outline.bezierCurveTo(-0.44, 1.14, -1.36, 0.52, -0.74, -0.21);
    outline.quadraticCurveTo(-0.49, -0.53, 0, -0.91);
    outline.quadraticCurveTo(0.49, -0.53, 0.74, -0.21);
    outline.bezierCurveTo(1.36, 0.52, 0.44, 1.14, 0, 0.42);
    const edge = outline.getPoints(5);
    const rim = (p, k, h) => [x + p.x * r * k, y + p.y * r * k, z + h * r];
    for (let j = 1; j < edge.length; j++) {
      const a = edge[j - 1],
        b = edge[j],
        u = rim(a, 0.94, 0.12),
        v = rim(b, 0.94, 0.12);
      face(paint, [rim(a, 1, -0.01), rim(b, 1, -0.01), v, u], [0.56, 0.56, 1, 1]);
      face(paint, [[x, y, z + 0.19 * r], u, v], [1.17, 1, 1]);
    }
    disc(0xfff3cf, x - 0.53 * r, y + 0.48 * r, z + 0.17 * r, 0.106 * r, 0.07 * r, 10);
  }
  function satchel(x, y, z, r) {
    for (const side of [-1, 1])
      board(peacock, x + side * 0.29 * r, y + 0.31 * r, z, 0.115 * r, 0.42 * r, 0.1 * r);
    board(peacock, x, y + 0.51 * r, z, 0.69 * r, 0.11 * r, 0.1 * r);
    board(peacock, x, y - 0.14 * r, z + 0.045 * r, 1.1 * r, 0.76 * r, 0.14 * r, 0.06 * r);
    board(gold, x, y + 0.015 * r, z + 0.13 * r, 0.99 * r, 0.105 * r, 0.06 * r);
    disc(pearl, x, y - 0.035 * r, z + 0.19 * r, 0.103 * r, 0.08 * r, 12);
  }

  // Curved eave cross sections with an upswept wing at the gym. The roof
  // rolls down tightly at the back of the Mart where the ROM allows walking.
  function eave(x, z, w, depth, h, bow, colors, gym = false) {
    const n = gym ? 20 : 14;
    function section(u, t, offset) {
      const arch = 1 - t * t,
        corner = abs(u) ** 5;
      const a = gym ? 0.61 * corner + 0.12 * cos(PI * u) : -0.14 * corner;
      return [x + u * (w + 0.053 * arch), h + bow * arch + a + offset, z + t * depth * (1 - 0.174 * corner)];
    }
    for (let i = 0; i < n; i++) {
      const a = (2 * i) / n - 1,
        b = (2 * (i + 1)) / n - 1;
      const c = colors[i % 2],
        p = [];
      let prev;
      for (let j = 0; j <= 10; j++) {
        const t = j * 0.2 - 1;
        const k = pt(...section(a, t, 0), c, 0.88 + 0.18 * (1 - t * t));
        pt(...section(b, t, 0), c, 1);
        if (j) quad(prev, k, k + 1, prev + 1);
        prev = k;
        p.push(section(a, t, 0.009));
        if (i === 0 || i === n - 1) {
          const u = i ? b : a;
          if (j)
            face(colors[2], [
              section(u, t - 0.2, -0.205),
              section(u, t - 0.2, 0),
              section(u, t, 0),
              section(u, t, -0.205),
            ]);
        }
      }
      if (gym || !(i % 2)) sweep(gym ? sky : colors[0], p, 0.028, 5);
    }
    for (const s of sides) {
      for (const [offset, r, c] of [
        [-0.225, 0.092, ink],
        [-0.109, 0.078, gym ? brass : pearl],
        [-0.021, 0.075, colors[1]],
      ]) {
        const points = [];
        for (let j = 0; j <= n; j++) points.push(section((2 * j) / n - 1, s, offset));
        sweep(c, points, r, 8);
      }
    }
  }
  function glassWall(x, z, w, y, h, trim) {
    board(ink, x, y, z, w + 0.081, h + 0.081, 0.09);
    board(sky, x, y, z + 0.062, w, h, 0.058);
    board(blue, x, y + h * 0.277, z + 0.098, w - 0.05, h * 0.396, 0.034);
    for (let j = -1; j <= 1; j++) board(trim, x + (j * w) / 2, y, z + 0.115, 0.043, h + 0.053, 0.057);
    board(pearl, x, y + 0.04, z + 0.114, w, 0.051, 0.06);
    board(cane, x, y - h / 2, z + 0.13, w + 0.13, 0.093, 0.163);
  }
  function sideLight(x, z, c) {
    board(umber, x, 1.177, z, 0.104, 1.208, 1.138);
    board(sky, x, 1.151, z, 0.131, 1.038, 0.987);
    board(c, x, 1.432, z, 0.142, 0.435, 0.987);
    for (const s of sides) {
      board(linen, x, 1.163, z + s * 0.216, 0.169, 1.082, 0.066);
      board(chestnut, x, 1.142, z + s * 0.612, 0.157, 1.789, 0.102);
    }
    board(pearl, x, 1.204, z, 0.173, 0.049, 1.02);
    board(cedar, x, 0.615, z, 0.263, 0.115, 1.216);
  }
  function service(x, z, center) {
    const m = x + 0.5,
      enamel = center ? 0xd93443 : 0x1f80bb,
      shade = center ? 0x923143 : lapis;
    at(m, z - 1);
    const start = g.p.length;
    const accent = center ? 0xf34f45 : 0x319acf;
    board(umber, m, 0.165, z - 0.98, 3.858, 0.379, 2.781, 0.072);
    board(linen, m, 1.143, z - 0.98, 3.794, 1.952, 2.731, 0.131);
    board(shade, m, 0.387, z - 0.96, 3.888, 0.344, 2.789);
    for (const s of sides) {
      const u = m + s * 1.841;
      turn(
        chestnut,
        u,
        0,
        z + 0.312,
        [
          [0, 0.129],
          [0.413, 0.143],
          [1.725, 0.105],
          [1.93, 0.162],
        ],
        9,
      );
      turn(
        enamel,
        u,
        0,
        z + 0.312,
        [
          [0.363, 0.153],
          [0.64, 0.134],
          [0.713, 0.112],
        ],
        9,
      );
      sideLight(m + s * 1.911, z - 0.841, lapis);
    }
    glassWall(x - 0.916, z + 0.392, 0.616, 1.187, 1.143, pearl);
    glassWall(x + 1.394, z + 0.392, 1.473, 1.217, 1.134, pearl);
    planter(x - 0.92, 0.47, z + 0.497, 0.67, center ? petals : stars);
    board(shade, x, 1.061, z + 0.371, 1.197, 2.05, 0.234, 0.057);
    portal(x, z + 0.503, lapis, true);
    board(honey, x, 0.019, z + 0.55, 1.322, 0.064, 0.494);
    for (let j = -1; j <= 1; j++) board(linen, x, 0.055, z + 0.688 + j * 0.069, 1.156, 0.012, 0.029);
    board(umber, x + 1.442, 0.653, z + 0.596, 1.593, 0.43, 0.175);
    board(enamel, x + 1.442, 0.664, z + 0.691, 1.493, 0.354, 0.069);
    if (center) heart(x + 1.442, 0.676, z + 0.726, 0.174, pearl);
    else letters("MART", x + 1.442, 0.682, z + 0.746, 0.244, pearl);
    eave(m, z - 1.001, 2.032, 1.587, 2.235, 0.672, [enamel, accent, shade]);
    board(shade, m, 2.082, z - 0.97, 3.712, 0.447, 2.579, 0.142);
    // Brass-capped vents and a raised skylight over the clerks' counter.
    board(shade, m, 2.878, z - 1, 1.149, 0.17, 0.884);
    for (let j = -2; j <= 2; j++) board(j % 2 ? sky : foam, m + j * 0.202, 2.97, z - 1, 0.18, 0.07, 0.738);
    for (const s of sides) {
      board(pearl, m, 2.962, z - 1 + s * 0.416, 1.132, 0.087, 0.073);
      const u = m + s * 1.482;
      for (let j = -2; j <= 2; j++) {
        const v = z - 1 + 0.211 * j,
          h = 2.883 - 0.018 * j * j;
        board(shade, u, h, v, 0.276, 0.044, 0.136);
        board(brass, u, h + 0.024, v + 0.043, 0.275, 0.034, 0.038);
      }
    }
    for (let j = 0; j < 9; j++) {
      const u = x + 0.716 + j * 0.174,
        c = j % 2 ? pearl : enamel;
      face(c, [
        [u - 0.088, 1.785, z + 0.797],
        [u + 0.088, 1.785, z + 0.797],
        [u + 0.088, 2.018, z + 0.377],
        [u - 0.088, 2.018, z + 0.377],
      ]);
      bead(c, u, 1.777, z + 0.797, 0.091, 0.061, 0.055, 6);
    }
    board(enamel, x, 1.955, z + 0.511, 1.367, 0.132, 0.762);
    disc(ink, x, 2.338, z + 0.782, 0.451, 0.13, 28);
    disc(brass, x, 2.338, z + 0.805, 0.411, 0.034, 28);
    disc(pearl, x, 2.338, z + 0.821, 0.36, 0.022, 24);
    if (center) heart(x, 2.338, z + 0.822, 0.302, accent);
    else satchel(x, 2.338, z + 0.822, 0.451);
    if (!center) {
      // Unlike the Center, the Mart has a walkable row across its back.
      for (let j = start; j < g.p.length; j += 3) {
        const rear = z - 2.402 + g.p[j + 1] * 0.471;
        if (g.p[j + 2] < rear) g.p[j + 2] += (rear - g.p[j + 2]) * 0.955;
      }
    }
  }

  // A spread feather crest on the gym and its roadside sign.
  function wing(x, y, z, k) {
    for (const s of sides) {
      for (let j = 0; j < 3; j++) {
        const u = x + s * 0.122 * k,
          h = y + (j - 1) * 0.103 * k;
        const dx = s * (0.43 + 0.155 * j) * k,
          dy = (j - 0.75) * 0.157 * k;
        const tip = [u + dx, h + dy, z],
          root = [u, h - 0.063 * k, z + 0.018 * k];
        const ridge = [u + 0.56 * dx, h + 0.4 * dy, z + 0.09 * k];
        const c = j === 2 ? gold : pearl;
        face(c, [root, ridge, tip, [u + 0.69 * dx, h + 0.67 * dy + 0.084 * k, z]], [0.6, 1.19, 1, 1]);
        face(c, [root, [u + 0.63 * dx, h + 0.54 * dy - 0.069 * k, z], tip, ridge], [0.73, 0.67, 0.85, 1.14]);
      }
    }
    disc(brass, x, y, z + 0.071 * k, 0.239 * k, 0.1 * k, 14);
    disc(peacock, x, y, z + 0.114 * k, 0.16 * k, 0.063 * k, 14);
    disc(foam, x, y, z + 0.131 * k, 0.1 * k, 0.041 * k, 12);
  }
  function gym(x, z) {
    at(x, z - 1.8);
    const mid = x - 0.5;
    board(bark, mid, 0.167, z - 1.973, 5.817, 0.414, 2.794);
    board(0xf2c680, mid, 1.171, z - 1.987, 5.71, 1.951, 2.818, 0.13);
    board(lapis, mid, 0.474, z - 1.941, 5.763, 0.425, 2.821, 0.092);
    for (const [u, w] of [
      [x - 2.272, 1.573],
      [x + 1.796, 0.829],
    ]) {
      glassWall(u, z - 0.598, w, 1.293, 1.186, lapis);
      for (const s of sides) {
        const a = u + s * (w * 0.5 + 0.108);
        rod(chestnut, [a, 0.124, z - 0.533], [a, 2.328, z - 0.533], 0.094, 9);
        for (const h of [0.322, 1.883])
          turn(
            brass,
            a,
            h,
            z - 0.533,
            [
              [0, 0.12],
              [0.101, 0.12],
            ],
            9,
          );
      }
    }
    eave(mid, z - 2.011, 2.939, 1.584, 2.257, 0.779, [0x3da6b0, 0x49b6bd, lapis], true);
    for (const s of sides) {
      const u = mid + s * 2.86;
      sideLight(u, z - 2.044, peacock);
      // Wing spars and a dark reveal under the raised outer tips.
      for (const v of [z - 1.169, z - 2.974]) {
        rod(chestnut, [u, 1.643, v], [u + s * 0.062, 2.49, v], 0.086, 8);
        rod(cedar, [u, 1.938, v], [u - s * 0.417, 2.472, v], 0.078, 8);
      }
      limb(
        [
          [u, 0.05, z - 1.06, 0.181],
          [u, 0.94, z - 1.018, 0.159],
          [u + s * 0.006, 1.768, z - 0.856, 0.137],
          [u - 0.42 * s, 2.378, z - 0.75, 0.092],
        ],
        0x975336,
        10,
      );
      // Scored end feathers rise from the eaves to catch the western light.
      for (let j = 0; j < 3; j++) {
        const v = z - 1.08 - j * 0.624;
        leaf(
          j % 2 ? gold : pearl,
          u - s * 1.033,
          2.612 + j * 0.084,
          v,
          s > 0 ? -0.16 : PI + 0.16,
          1.284,
          0.292,
          0.58 + j * 0.147,
          0.146,
        );
      }
    }
    at(x, z);
    board(ink, x, 1.128, z - 0.397, 2.709, 2.392, 1.408, 0.118);
    board(0x387b85, x, 1.067, z - 0.306, 2.505, 2.228, 1.37, 0.137);
    for (const s of sides) {
      const u = x + s * 0.975;
      turn(
        chestnut,
        u,
        0,
        z + 0.326,
        [
          [0, 0.202],
          [0.297, 0.183],
          [1.83, 0.131],
          [2.27, 0.219],
        ],
        12,
      );
      for (const h of [0.32, 1.741])
        turn(
          brass,
          u,
          h,
          z + 0.326,
          [
            [-0.058, 0.172],
            [0.084, 0.188],
            [0.133, 0.149],
          ],
          10,
        );
      turn(
        linen,
        u,
        0,
        z + 0.326,
        [
          [0.416, 0.158],
          [1.747, 0.151],
        ],
        10,
      );
      lantern(u, 1.316, z + 0.597, 0.83);
      rod(umber, [u, 1.461, z + 0.597], [u, 1.884, z + 0.597], 0.028);
      rod(bark, [u, 1.884, z + 0.26], [u, 1.884, z + 0.671], 0.048);
    }
    portal(x, z + 0.409, peacock, true);
    board(honey, x, 0.017, z + 0.547, 2.486, 0.066, 0.542);
    board(linen, x, 0.046, z + 0.704, 1.524, 0.019, 0.102);
    board(lapis, x, 2.17, z + 0.052, 2.828, 0.581, 1.236, 0.097);
    board(brass, x, 1.906, z + 0.259, 2.864, 0.088, 1.019);
    board(bay, x, 2.178, z + 0.866, 1.6, 0.501, 0.324);
    letters("GYM", x, 2.174, z + 1.052, 0.347, pearl);
    eave(x, z - 0.314, 1.559, 1.166, 2.638, 0.632, [blue, lapis, ink]);
    wing(x, 2.828, z + 0.844, 1.337);
  }

  function waymark(x, z, gymSign) {
    at(x, z);
    const w = gymSign ? 0.957 : 1.191;
    for (const s of sides) {
      rod(bark, [x + s * w * 0.307, -0.021, z], [x + s * w * 0.307, 1.015, z], 0.062);
      turn(
        cane,
        x + s * w * 0.307,
        0.423,
        z,
        [
          [0, 0.083],
          [0.061, 0.082],
        ],
        7,
      );
    }
    board(bark, x, 0.838, z, w, 0.659, 0.161);
    board(linen, x, 0.846, z + 0.087, w - 0.098, 0.513, 0.072);
    board(bay, x, 1.167, z, w + 0.072, 0.098, 0.331);
    board(jade, x, 1.224, z, w - 0.032, 0.049, 0.226);
    if (gymSign) letters("GYM", x, 0.859, z + 0.151, 0.208, lapis);
    else {
      for (let i = 0; i < 3; i++)
        board(i ? chestnut : bay, x + 0.127, 0.945 - 0.115 * i, z + 0.137, 0.635 - 0.064 * i, 0.041, 0.025);
      rod(bark, [x - 0.337, 0.661, z + 0.147], [x - 0.337, 0.851, z + 0.147], 0.021);
      for (const s of sides)
        disc(
          s === 1 ? 0x79a635 : 0x468549,
          x - 0.337 + s * 0.046,
          0.879 + s * 0.041,
          z + 0.171,
          0.099,
          0.052,
          9,
        );
    }
    rosette(x - 0.35, 0, z + 0.142, 0.246);
    rosette(x + 0.323, 0.012, z, 0.29);
  }

  // Follow the clearings, including the two narrower walks from the Mart
  // and decoration shop. The western and eastern approaches end at the seam.
  path(
    [
      [-0.5, 8.46],
      [2.31, 8.39],
      [5.07, 8.19],
    ],
    1.177,
  );
  path(
    [
      [5, 6.27],
      [5.01, 8.19],
      [6.62, 7.936],
      [9.536, 8.663],
      [10, 8.144],
      [10, 6.457],
    ],
    0.758,
  );
  path(
    [
      [8.437, 8.46],
      [8.637, 10.451],
      [7.986, 12.62],
      [7.688, 14.569],
      [7.12, 15.684],
    ],
    0.882,
  );
  path(
    [
      [4, 14.53],
      [4.451, 15.81],
      [6.636, 15.926],
      [8.62, 16.922],
      [10.507, 17.443],
      [11.946, 17.237],
      [12, 16.33],
    ],
    0.772,
  );
  path(
    [
      [25, 6.325],
      [25, 9.357],
      [25.081, 11.625],
      [24.343, 12.108],
      [22, 12.143],
      [22, 11.63],
    ],
    0.639,
  );
  path(
    [
      [24.81, 12.237],
      [20.7, 12.247],
    ],
    0.683,
  );
  path(
    [
      [32, 6.399],
      [32, 8.558],
      [33.164, 9.089],
      [35.672, 8.762],
      [39.5, 8.649],
    ],
    0.941,
  );
  path(
    [
      [32.968, 9.062],
      [32.361, 11.691],
      [32.037, 15.803],
      [32.567, 16.481],
      [34.639, 17.359],
      [36.69, 17.197],
      [37, 16.186],
    ],
    0.938,
  );

  // Clear grass under the platforms and the buildings. Feeding all nine
  // doors to the region lets the camera pitch up as it passes behind them.
  const houses = {
    "12.0": [[0x1b7358, 0x3c9e56, 0x81bf50], terracotta, stars],
    12.5: [[0x20645e, 0x269687, 0x5cc08c], 0x795282, petals],
    12.6: [[0x426e37, 0x8aa638, 0xc4c84a], bay, petals],
    12.7: [[0x215d65, 0x218281, 0x4eb99e], terracotta, stars],
    12.8: [[0x206c55, 0x479b48, 0x85ba39], peacock, petals],
    12.9: [[0x985035, 0xe27639, 0xf5ad48], bay, stars],
  };
  for (const { x, z, to } of map.warps) {
    buildings.push([x, z]);
    if (houses[to])
      path(
        [
          [x - 0.83, z - 0.866],
          [x + 0.83, z - 0.866],
        ],
        1.176,
      );
    else
      path(
        [
          [x - 1, z - 1.013],
          [x + 1.99, z - 1.013],
        ],
        1.324,
      );
  }

  hollow(11, 31.6, 4, 2.19);
  hollow(13.5, 18.72, 14, 1.97);
  hollow(19.2, 26, 14, 1.01);
  hollow(26.61, 28.99, 14, 1.77);
  hollow(34.54, 35.516, 14, 1.25);
  for (const [l, r, z] of [
    [12.5, 14.5, 4],
    [19.5, 22.5, 4],
    [27.5, 29.5, 4],
    [14.5, 29.5, 14],
    [33.5, 34.5, 14],
  ]) {
    deck(l, r, z, 1.277);
    rail(l, z - 0.586, r, z - 0.586, true, r - l > 2);
    rail(l, z + 0.586, r, z + 0.586);
  }
  // 0x24e admits both the east-west bridge and north-south traffic.
  // No stanchions or curbs across either approach to this four-tile stretch.
  deck(29.5, 33.5, 14, 1.325, true, true);
  for (const s of sides) {
    at(31.5, 14);
    const z = 14 + s * 0.584;
    sweep(
      bark,
      [
        [29.5, 0.094, z],
        [30.1, 0.051, z],
        [32.9, 0.051, z],
        [33.5, 0.094, z],
      ],
      0.033,
    );
    for (let j = 0; j < 12; j++) {
      const x = 29.667 + j / 3;
      rod(cane, [x - 0.032, 0.063, z], [x + 0.032, 0.063, z], 0.036, 6);
    }
  }
  for (const x of [29.5, 33.5]) {
    at(x, 14, true);
    for (const s of sides) board(cane, x + s * 0.077, 0.036, 14, 0.044, 0.012, 1.203);
  }
  for (const [l, r, z, ladder] of [
    [8.5, 12.5, 4, 10],
    [14.5, 19.5, 4],
    [22.5, 27.5, 4, 25],
    [29.5, 33.5, 4, 32],
    [10.5, 14.5, 14, 12],
    [34.5, 38.5, 14, 37],
  ]) {
    deck(l, r, z, 1.226, true);
    if (ladder) {
      stairs(ladder, z);
      rail(l, z + 0.56, ladder - 0.61, z + 0.56);
      rail(ladder + 0.61, z + 0.56, r, z + 0.56);
    } else rail(l, z + 0.56, r, z + 0.56);
    if (l === 8.5 || l === 10.5) rail(l, z - 0.589, l, z + 0.554, true);
    if (r === 33.5 || r === 38.5) rail(r, z - 0.589, r, z + 0.554, true);
  }
  // House 4 stands one tile farther north, with an extra row on its porch.
  deck(30.49, 33.51, 3, 0.91, true);
  rail(30.501, 2.551, 30.501, 3.434, true);
  rail(33.491, 2.551, 33.491, 3.434, true);
  for (const { x, z, to } of map.warps) {
    if (houses[to]) treehouse(x, z, ...houses[to]);
    else if (to === "12.1") gym(x, z);
    else service(x, z, to === "12.2");
  }
  for (const { x, z } of map.signs) {
    if (map.tile(x, z) === 3 || map.tile(x, z) === 0x25d) waymark(x, z, x === 26);
  }

  // Outer rainforest. Group the instanced crowns into a high, undulating
  // horizon and a second row of irregularly spaced trees in the near shade.
  for (let x = 0.64; x < 40; x += range(3.38, 4.031)) {
    tree(x, -5.157 + sin(x), range(1.45, 1.94));
    tree(x + 0.25, 25.92 + cos(x), range(0.883, 1.065));
  }
  for (const [x, z, s] of [
    [0.91, 1.03, 1.447],
    [3.92, -0.42, 1.213],
    [6.482, 0.181, 0.96],
    [10.36, -1.39, 1.19],
    [13.66, 0.23, 1.441],
    [16.335, -1.48, 1.53],
    [19.31, -0.56, 1.13],
    [21.27, 1.157, 1.053],
    [24.52, -0.147, 1.34],
    [28.413, 0.179, 1.261],
    [31.73, -1.61, 1.101],
    [35.46, 0.63, 1.224],
    [38.624, 0.486, 1.47],
    [1.334, 4.056, 0.84],
    [3.04, 3.79, 0.686],
    [35.81, 3.813, 0.928],
    [38.339, 4.103, 1.026],
    [8.448, 6.156, 0.441],
    [12.232, 6.553, 0.68],
    [14.82, 6.858, 0.873],
    [17.884, 6.344, 0.69],
    [11.941, 9.146, 0.496],
    [14.099, 9.416, 0.791],
    [16.785, 9.596, 0.991],
    [16.635, 12.126, 0.544],
    [18.117, 12.656, 0.376],
    [27.557, 6.654, 0.563],
    [29.964, 6.793, 0.596],
    [27.892, 8.664, 0.648],
    [30.111, 9.962, 0.604],
    [28.546, 11.776, 0.696],
    [27.234, 12.384, 0.355],
    [34.681, 6.324, 0.538],
    [35.041, 11.374, 0.382],
    [0.916, 12.54, 0.748],
    [1.83, 14.726, 0.595],
    [0.825, 17.333, 1.176],
    [2.931, 18.638, 0.723],
    [4.095, 22.56, 0.873],
    [7.663, 22.329, 0.793],
    [14.81, 17.632, 0.655],
    [15.756, 20.661, 1.066],
    [17.553, 17.243, 0.87],
    [19.22, 20.607, 1.108],
    [20.535, 17.407, 0.91],
    [22.934, 19.169, 1.226],
    [24.021, 16.951, 0.644],
    [26.052, 20.168, 1.18],
    [27.22, 17.21, 0.929],
    [29.481, 19.775, 0.932],
    [31.169, 21.448, 0.813],
    [38.984, 16.992, 0.55],
    [38.31, 19.978, 0.698],
    [35.911, 22.871, 1.103],
  ]) {
    if (s > 0.71) tree(x, z, s);
    else {
      // A whole instanced tree carries the same triangle cost at any size.
      // Short coppiced trees along the path only need a few crowns.
      at(x, z);
      const h = s * 3.17;
      limb(
        [
          [x, -0.05, z, s * 0.423],
          [x - 0.12, 0.43 * h, z, s * 0.243],
          [x + 0.11, 0.86 * h, z, s * 0.184],
        ],
        bark,
        9,
      );
      for (const d of sides) {
        rod(
          0x915330,
          [x - 0.08, 0.373 * h, z],
          [x + d * 0.719 * s, 0.701 * h, z + 0.101, s * 0.059],
          s * 0.136,
          7,
        );
        crown(x + d * 0.627 * s, 0.692 * h, z + 0.1, s * 0.864, s * 0.714, s * 0.934, 0x498c43, 8);
      }
      crown(x + 0.064, 0.953 * h, z - 0.04, s * 1.084, s * 0.827, s * 1.057, 0x79ae3a, 10);
    }
  }

  // Understory follows the collision contour. Keep the forest low along
  // the south side of each bridge and around every ladder mouth.
  function thicket(x, z, w, h, d, bright = false) {
    at(x, z);
    const hue = bright ? pick(frond) : pick([0x327b4b, 0x488a43, 0x73a039, 0x50973f]);
    crown(x, h * 0.4, z, w, h * 0.64, d, hue, 6);
    rosette(x + 0.48 * w, 0.013, z + d * 0.52, min(w * 0.67, 0.48), frond, 7);
    if (bright)
      for (let j = 0; j < 5; j++) {
        const a = j * 2.39;
        blossom(x + w * 0.51 * cos(a), h * 0.942, z + d * 0.48 * sin(a), range(0.063, 0.109), pick(petals));
      }
  }
  function verge(x, z, u, v, h, w = 0.631) {
    const n = Math.ceil(hypot(x - u, z - v) / (0.97 * w));
    for (let j = 0; j <= n; j++) {
      const t = j / max(1, n),
        a = x + (u - x) * t + range(-0.116, 0.116),
        b = z + (v - z) * t + range(-0.12, 0.12);
      thicket(a, b, w * range(0.82, 1.17), h * range(0.67, 1.18), w * 0.86, random() < 0.18);
    }
  }
  for (const row of [
    [0.37, 5.124, 3.167, 5.843, 0.94],
    [3.356, 5.16, 3.203, 2.29, 0.871],
    [8.28, 6.146, 9.167, 6.554, 0.675, 0.506],
    [8.208, 7.087, 9.017, 7.111, 0.411, 0.452],
    [11.146, 6.182, 11.293, 10.65, 0.822],
    [11.566, 6.032, 18.493, 6.527, 0.839],
    [12.392, 6.971, 17.71, 7.611, 1.082],
    [12.096, 9.811, 16.947, 10.719, 1.275],
    [15.214, 11.298, 17.224, 12.731, 0.786],
    [17.998, 7.819, 18.028, 9.048, 0.887, 0.502],
    [26.196, 6.123, 30.921, 6.61, 0.739],
    [26.16, 7.133, 26.156, 8.102, 0.594, 0.421],
    [27.155, 8.36, 27.1, 12.43, 0.976],
    [28.53, 7.078, 30.953, 7.249, 0.898],
    [28.271, 9.904, 30.731, 9.161, 1.226],
    [28.577, 11.861, 29.36, 12.198, 0.887],
    [33.133, 6.328, 35.806, 6.601, 0.92],
    [36.917, 5.772, 39.103, 5.775, 0.742],
    [0.502, 11.954, 2.399, 12.196, 0.817],
    [0.291, 14.552, 2.199, 14.203, 0.851],
    [2.131, 16.176, 4.497, 19.499, 0.782],
    [5.743, 19.428, 8.351, 19.698, 0.447],
    [9.327, 13.53, 9.714, 15.086, 0.671, 0.472],
    [10.489, 15.906, 11.011, 15.975, 0.622, 0.478],
    [13.206, 16.504, 13.825, 19.207, 0.849],
    [13.713, 15.993, 28.881, 16.148, 0.932],
    [14.126, 17.479, 29.408, 17.939, 1.25],
    [30.296, 17.775, 31.265, 18.871, 0.766, 0.47],
    [8.662, 20.174, 12.629, 20.201, 0.694],
    [32.294, 20.181, 37.351, 20.2, 0.797],
    [13.224, 2.103, 14.78, 2.26, 1.55],
    [20.362, 2.244, 22.379, 2.14, 1.434],
    [27.651, 2.37, 29.588, 1.982, 1.437],
    [34.496, 11.88, 34.372, 13.094, 0.644, 0.496],
    [35.075, 15.912, 36.126, 15.993, 0.631, 0.45],
    [38.687, 15.967, 38.161, 18.66, 0.655, 0.483],
  ])
    verge(...row);

  // Flower drifts, with breaks for the live signs and NPCs.
  for (const [x, z, rx, rz, colors] of [
    [1.834, 6.686, 1.212, 0.29, petals],
    [1.631, 10.634, 1.423, 0.314, stars],
    [5.86, 10.224, 0.652, 0.306, petals],
    [9.947, 10.858, 0.45, 0.49, stars],
    [7.368, 13.551, 0.219, 0.817, petals],
    [5.618, 17.044, 0.78, 0.302, stars],
    [10.757, 18.892, 1.36, 0.435, petals],
    [20.5, 13.028, 0.706, 0.276, stars],
    [25.074, 13.149, 0.691, 0.236, petals],
    [26.222, 11.875, 0.322, 0.646, stars],
    [33.965, 11.137, 0.332, 0.416, stars],
    [34.581, 7.784, 0.666, 0.19, petals],
    [37.846, 7.146, 1.038, 0.278, stars],
    [37.584, 9.982, 1.208, 0.246, petals],
    [30.433, 15.669, 0.471, 0.543, stars],
    [35.693, 18.878, 1.37, 0.381, stars],
  ]) {
    for (let j = 0; j < rx * rz * 53; j++) {
      const a = j * 2.4,
        r = sqrt(random());
      flower(x + r * rx * cos(a), z + r * rz * sin(a), pick(colors));
    }
  }
  for (const [x, z, s] of [
    [0.653, 5.653, 0.408],
    [2.962, 6.186, 0.271],
    [8.306, 6.83, 0.236],
    [11.04, 10.687, 0.336],
    [2.906, 15.718, 0.374],
    [17.584, 10.719, 0.272],
    [26.978, 12.65, 0.279],
    [30.113, 12.337, 0.286],
    [34.472, 12.984, 0.284],
    [36.917, 6.279, 0.317],
    [38.63, 18.19, 0.42],
  ]) {
    boulder(x, z, s);
    at(x, z);
    rosette(x - 0.207, 0.013, z + 0.078, s * 0.847);
  }

  // Distant crowns recede into the blue-green haze beyond the northern
  // treetops. The tall portrait frustum can see over the first two rows.
  for (let j = 0; j < 3; j++) {
    for (let x = -6; x < 48; x += range(2.991, 4.012)) {
      const z = -8.782 - 3.704 * j + sin(x * 1.246),
        h = 4.41 + 2.427 * j + cos(0.827 * x) + range(-0.44, 0.44);
      at(x, z);
      const hue = [0x43895c, 0x57987a, 0x81ac95][j];
      crown(x, h, z, range(3.04, 3.943), 2.853, 3.27, hue, j === 0 ? 9 : 3);
      crown(x + 1.424, h - 0.954, z + 1.641, 2.49, 2.247, 2.267, tint(hue, 0.846), 6);
    }
  }
  // Keep the nearer south bank low, even on the long portrait sightline.
  for (let x = 1.5; x < 43; x += 1.84) {
    at(x, 22);
    crown(x, 0.905, 22.17 + sin(x) * 0.6, 1.868, 1.045, 1.692, pick(deep), 12);
    crown(x + 0.37, 1.331, 23.82 + cos(x) * 0.79, 1.612, 1.476, 1.821, 0x518841, 13);
  }

  // Little fans of washed gravel around the path bends. Two differently
  // tinted rings suggest a buried edge without raising the walking plane.
  for (const [x, z, rx, rz] of [
    [1.976, 7.572, 1.275, 0.267],
    [3.603, 9.468, 1.406, 0.317],
    [6.954, 7.833, 0.517, 0.236],
    [8.264, 9.986, 0.389, 0.651],
    [8.221, 12.64, 0.322, 0.571],
    [5.676, 16.367, 0.958, 0.223],
    [8.523, 16.74, 0.631, 0.314],
    [11.014, 17.811, 0.946, 0.226],
    [21.015, 12.237, 0.526, 0.268],
    [23.609, 12.631, 0.993, 0.226],
    [25.23, 11.048, 0.205, 0.467],
    [32.125, 10.646, 0.336, 0.591],
    [35.712, 9.443, 1.472, 0.238],
    [38.468, 8.156, 0.837, 0.324],
    [32.692, 12.9, 0.23, 0.481],
    [33.348, 16.348, 0.704, 0.382],
    [35.78, 17.742, 1.019, 0.301],
  ]) {
    at(x, z, true);
    for (let j = 0; j < 16; j++) {
      const angle = j * 2.4,
        r = sqrt(random()),
        u = x + rx * r * cos(angle),
        v = z + rz * r * sin(angle);
      const size = range(0.037, 0.117),
        c = pick([0xebb978, 0xd19661, 0xf2ce92, 0xe5a96c]);
      const start = g.p.length / 3;
      for (let k = 0; k < 6; k++) {
        const a = angle + (tau * k) / 6;
        pt(u + size * cos(a), 0.003, v + size * 0.628 * sin(a), c, 0.624);
      }
      for (let k = 0; k < 6; k++) {
        const a = angle + (tau * k) / 6;
        pt(
          u + size * 0.728 * cos(a),
          0.009 + 0.065 * size,
          v + size * 0.432 * sin(a),
          c,
          1.067 - 0.17 * cos(a),
        );
      }
      join(start, start + 6, 6);
      cap(start + 6, 6);
    }
  }

  const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  for (const { p, c, i, ground } of patches.values()) {
    const geometry = new T.BufferGeometry();
    geometry.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    geometry.setAttribute("color", new T.Float32BufferAttribute(c, 3));
    geometry.setIndex(i);
    geometry.computeVertexNormals();
    const mesh = new T.Mesh(geometry, material);
    mesh.name = ground ? "Fortree · walkways" : "Fortree · village";
    if (ground) mesh.userData.fieldMaterial = 1;
    root.add(mesh);
  }
}
