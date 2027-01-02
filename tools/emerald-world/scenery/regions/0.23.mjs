// Route 108 • the wreck on the north shoal
export const name = "Route 108";

// Jerome, Tara, Matthew, Missy, Carolina and Cory. Object 7 is the live
// Star Piece. The background event on the southern spit is buried candy.
export const actors = { 1: 3, 2: 7, 3: 3, 4: 1, 5: 4, 6: 2 };

// Water, beach and banks are drawn by shoreline.mjs.
export const shore = { kind: "beach" };

export default function route108({ T, root, map, random, path }, lay) {
  const { PI, sin, cos, abs, min, max, hypot, floor, sqrt } = Math;
  const tau = 2 * PI;
  const { smoothstep: smooth, lerp, clamp } = T.MathUtils;
  const range = (a, b) => lerp(a, b, random());
  const jitter = (r) => range(-r, r);
  const pick = (list) => list[floor(random() * list.length)];
  const ink = 0x19334a,
    iron = 0x33546a,
    tar = 0x16273a,
    brass = 0xe7a443;
  const teal = 0x216369,
    patina = 0x51ac99,
    cream = 0xffe8b1,
    salt = 0xfff6d8;
  const oxide = 0x803e36,
    copper = 0xc7673b,
    enamel = 0xe24e32,
    timber = 0x784337;
  const mint = 0x94eed6,
    foam = 0xecfff1;
  const pigments = new Map();
  function color(c) {
    if (c.isColor) return c;
    if (!pigments.has(c)) pigments.set(c, new T.Color(c));
    return pigments.get(c);
  }
  const mix = (c, d, t) => color(c).clone().lerp(color(d), t);
  const along = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));

  // Match the region compiler's culling cells. Continuous curved surfaces
  // share their vertices, painted steel seams and deck edges split normals.
  const patches = new Map();
  let g;
  function at(x, z) {
    const outside = x < -0.5 || x > map.width - 0.5 || z < -0.5 || z > map.height - 0.5;
    const step = outside ? 15 : 5;
    const key = (outside ? 4096 : 0) + floor((x + 0.5) / step) + 64 * floor((z + 0.5) / step);
    if (!patches.has(key)) patches.set(key, { p: [], c: [], i: [] });
    g = patches.get(key);
  }
  function point([x, y, z], c, light = 1) {
    const v = color(c);
    g.c.push(v.r * light, v.g * light, v.b * light);
    return g.p.push(x, y, z) / 3 - 1;
  }
  function quad(a, b, c, d) {
    g.i.push(a, b, c, a, c, d);
  }
  function face(c, points, lights) {
    const base = g.p.length / 3;
    for (let i = 0; i < points.length; i++) {
      point(points[i], c, lights?.[i]);
      if (i > 1) g.i.push(base, base + i - 1, base + i);
    }
  }
  function stitch(a, b, count) {
    for (let j = 0; j < count; j++) {
      const k = (j + 1) % count;
      quad(a + j, b + j, b + k, a + k);
    }
  }
  function close(a, n, up = true) {
    for (let j = 2; j < n; j++) {
      if (up) g.i.push(a, a + j, a + j - 1);
      else g.i.push(a, a + j - 1, a + j);
    }
  }

  // Curved lines and tapered spars. Carry the section frame along the bend.
  function tube(c, line, radii, n = 6, caps = true) {
    const curve = line.map((p) => new T.Vector3(...p));
    const axis = new T.Vector3(),
      u = new T.Vector3(1, 0, 0),
      v = new T.Vector3();
    for (let i = 0; i < curve.length; i++) {
      axis.subVectors(curve[min(i + 1, curve.length - 1)], curve[max(i - 1, 0)]).normalize();
      if (abs(axis.dot(u)) > 0.98) {
        if (abs(axis.y) > 0.9) u.set(1, 0, 0);
        else u.set(0, 1, 0);
      }
      u.addScaledVector(axis, -u.dot(axis)).normalize();
      v.crossVectors(u, axis);
      const base = g.p.length / 3,
        p = curve[i];
      const r = Array.isArray(radii) ? radii[i] : radii;
      for (let j = 0; j < n; j++) {
        const a = (tau * j) / n,
          s = r * cos(a),
          t = r * sin(a);
        point([p.x + u.x * s + v.x * t, p.y + u.y * s + v.y * t, p.z + u.z * s + v.z * t], c);
      }
      if (i) stitch(base - n, base, n);
      if (caps && !i) close(base, n, false);
      if (caps && i === curve.length - 1) close(base, n);
    }
  }
  const rod = (c, a, b, r, n) => tube(c, [a, b], r, n);
  function arc(c, x, y, z, r, width, start = 0, end = tau, n = 18) {
    const points = [];
    for (let i = 0; i <= n; i++) {
      const a = lerp(start, end, i / n);
      points.push([x + r * cos(a), y + r * sin(a), z]);
    }
    tube(c, points, width, 6, false);
  }

  // Weathered, asymmetric sections. The profile gives rise, radius, tint
  // and ambient light, from the dark foot to the sun-facing ridge.
  function lump(x, y, z, w, h, d, profile, n = 8, rough = 0) {
    const phase = 21.1 * x + 3.3 * z;
    for (let i = 0; i < profile.length; i++) {
      const [t, r, c, k = 1] = profile[i],
        base = g.p.length / 3;
      for (let j = 0; j < n; j++) {
        const a = (tau * j) / n + phase;
        const f = sin(3 * a + phase + t * 0.73) + 0.64 * cos(5 * a - t);
        const radius = (1 + rough * f) * r;
        point(
          [
            x + w * (cos(a) * radius + t * rough * cos(phase)),
            y + h * (t + rough * r * (0.52 * f + 0.61 * sin(a + phase))),
            z + d * (sin(a) * radius + t * rough * sin(phase)),
          ],
          c,
          k * (1 + rough * f),
        );
      }
      if (i) stitch(base - n, base, n);
      if (i === profile.length - 1) close(base, n);
    }
  }
  function bead(c, x, y, z, r, h = r, d = r, n = 6) {
    lump(
      x,
      y,
      z,
      r,
      h,
      d,
      [
        [-0.86, 0.47, c, 0.58],
        [-0.07, 1, c, 0.87],
        [0.68, 0.75, c],
        [1, 0.31, c, 1.1],
      ],
      n,
    );
  }
  function dab(c, x, y, z, w, d, slope = 0) {
    face(
      c,
      [
        [x - w, y, z - slope],
        [x - w * 0.2, y, z + d],
        [x + w, y, z + slope],
        [x + w * 0.29, y, z - d],
      ],
      [0.76, 1, 1, 0.9],
    );
  }

  const { width, height } = map;
  const entrance = map.warps.find((w) => w.to === "24.54");
  const X = entrance.x,
    Z = entrance.z;
  // Cover the outdoor meadow with a single broad path. At the y=0
  // waterline only a depth bias above its packed gravel (5/768) is needed.
  path(
    [
      [-1, height / 2],
      [width, height / 2],
    ],
    height / 2 + 2,
  );
  const sea = 8 / 768;

  // Trace the dry sides of the intertidal metatiles. The north lip is
  // walkable. The other three fringes, even the inside corners, are Surf.
  const dry = new Set([0x19b, 0x19c, 0x19e, 0x194, 0x1ae, 0x15e, 0x15f, 0x16e, 0x16f]);
  function land(x, z) {
    if (x < 0 || z < 0 || x >= width || z >= height) return false;
    const id = map.tile(x, z);
    return dry.has(id) || (id >= 0x351 && id <= 0x36b) || (id === 0x1ad && x === 38);
  }
  const edges = new Map(),
    rocks = [];
  const stagger = [
    [-0.5, -0.5],
    [0.5, -0.5],
    [0.5, 0.5],
    [-0.5, 0.5],
  ];
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      const id = map.tile(x, z);
      // 162 replaces the NW quadrant of a blue stack against an east bank.
      if (map.solid(x, z) && [0x150, 0x162, 0x175, 0x15e, 0x194].includes(id)) {
        const h = id === 0x194 ? 0 : 0.5;
        rocks.push({ x: x + h, z: z + h, id, r: h ? 0.98 : 0.48 });
      }
      if (!land(x, z)) continue;
      for (let j = 0; j < 4; j++) {
        const [a, b] = stagger[j],
          [u, v] = stagger[(j + 1) % 4];
        if (!land(x + a + u, z + b + v)) edges.set([x + a, z + b].join(), [x + u, z + v]);
      }
    }
  const coasts = [];
  while (edges.size) {
    let p = edges.values().next().value,
      line = [];
    while (edges.has(p.join())) {
      line.push(p);
      const k = p.join();
      p = edges.get(k);
      edges.delete(k);
    }
    for (let pass = 0; pass < 2; pass++) {
      line = line.flatMap((a, j) => {
        const b = line[(j + 1) % line.length];
        return [along(a, b, 0.25), along(a, b, 0.75)];
      });
    }
    const xs = line.map((p) => p[0]),
      zs = line.map((p) => p[1]);
    coasts.push({ line, left: min(...xs), right: max(...xs), north: min(...zs), south: max(...zs) });
  }
  // Signed distance to the nearest beach. Use the same curves to lay
  // down wet sand, curling foam and the gradient through the lagoon.
  function shore(x, z) {
    let d = 16,
      inside = false;
    for (const { line, left, right, north, south } of coasts) {
      if (x < left - 4 || x > right + 4 || z < north - 4 || z > south + 4) continue;
      let [a, b] = line.at(-1);
      for (const [u, v] of line) {
        const dx = u - a,
          dz = v - b;
        if (v > z !== b > z && x < a + (dx * (z - b)) / dz) inside = !inside;
        const t = clamp(((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz), 0, 1);
        d = min(d, (x - a - t * dx) ** 2 + (z - b - t * dz) ** 2);
        a = u;
        b = v;
      }
    }
    // The stern has gouged a flooded pocket out of the east side.
    const inlet = 0.91 - hypot(max(0, abs(x - X - 2.73) - 0.17), z - Z + 1.48);
    return max(inlet, (inside ? -1 : 1) * sqrt(d));
  }
  function reef(x, z) {
    let d = 4;
    for (const rock of rocks) {
      if (abs(x - rock.x) < 5 && abs(z - rock.z) < 5) d = min(d, hypot(x - rock.x, z - rock.z) - rock.r);
    }
    return d;
  }
  const swell = (x, z) =>
    0.45 * sin(x * 1.56 + z * 0.72 + cos(z * 1.62)) +
    0.34 * cos(z * 3.8 + x * 1.13) +
    0.21 * sin(z * 9.5 - x * 2.46 + sin(x * 3));

  function pigment(x, z, d, r) {
    const w = swell(x, z),
      fine = cos(x * 7.9 + z * 4.6) * sin(10.83 * z - 6.27 * x);
    const shelf = min(r + 0.45, d);
    const current = 0.46 * sin(0.53 * x + 0.41 * z) + 0.29 * cos(0.32 * x - 0.84 * z) + 0.25 * w;
    const blue = mix(0x2056ad, 0x199fcf, smooth(current + 0.16 * w, -1.18, 1.13));
    blue.lerp(color(0x2cc8c7), 1 - smooth(shelf + 0.6 * current + 0.22 * w, 0.1, 3.7));
    blue.lerp(color(0x8de7ce), 1 - smooth(d + 0.11 * w, -0.22, 1.24));
    blue.lerp(color(0x19556c), 0.86 * (1 - smooth(r + 0.1 * w, -0.08, 0.43)));
    const wet = d + 0.089 * w + 0.047 * fine;
    const sand = mix(0xe7ad70, 0xffdc94, 1 - smooth(wet + 0.08 * w, -0.62, -0.02));
    blue.lerp(sand, 1 - smooth(wet, -0.14, 0.12));
    const hull = hypot(max(0, abs(x - X - 0.55) - 2.66), max(0, abs(z - Z + 1.51) - 0.83));
    const shade = min(
      0.55 + 0.45 * smooth(r, -0.12, 0.38),
      0.39 + 0.61 * smooth(hull, -0.02, 0.44) + 0.52 * smooth(x, 31.09, 32.41),
    );
    return blue.multiplyScalar(shade * (1 + 0.086 * w + 0.043 * fine + 0.06 * current));
  }

  // Little coral stars, scallop shells and flecks of crushed shell.
  function star(x, z, r, c) {
    const a = random() * tau,
      base = point([x, 0.083, z], c, 1.2);
    for (let k = 0; k < 10; k++) {
      const t = a - (k * PI) / 5,
        f = k % 2 ? 0.39 : 1;
      point([x + r * f * cos(t), 0.038, z + r * f * sin(t)], c, k % 2 ? 0.57 : 1);
      g.i.push(base, base + k + 1, base + ((k + 1) % 10) + 1);
    }
    for (let k = 0; k < 5; k++) {
      const t = a + (k * tau) / 5;
      bead(cream, x + r * 0.41 * cos(t), 0.068, z + r * 0.41 * sin(t), 0.012);
    }
  }
  for (let j = 0; j < 2700; j++) {
    const x = range(2, 55),
      z = range(-0.45, 17.6);
    if (!land(Math.round(x), Math.round(z)) || shore(x, z) > -0.12 || reef(x, z) < -0.14) continue;
    at(x, z);
    const c = pick([0xe5a760, 0xfff3bf, 0xf4c078, 0xc68a61]);
    dab(c, x, 0.035, z, range(0.027, 0.119), range(0.011, 0.036), jitter(0.03));
    dab(cream, x + 0.074, 0.038, z + 0.056, 0.029, 0.012);
    if (j % 8 === 0 && hypot(x - X, z - Z) > 1.46) {
      const a = range(0, tau);
      for (let k = -2; k <= 2; k++) {
        const t = a + k * 0.29;
        tube(
          k % 2 ? 0xffb889 : salt,
          [
            [x, 0.04, z],
            [x + 0.061 * cos(t), 0.081, z + 0.061 * sin(t)],
            [x + 0.106 * cos(t), 0.055, z + 0.106 * sin(t)],
          ],
          [0.009, 0.02, 0.024],
          4,
        );
      }
    }
  }
  for (const [x, z] of [
    [21.74, 2.74],
    [27.42, 3.29],
    [40.22, 5.08],
    [43.73, 4.49],
    [22.16, 15.15],
    [37.06, 13.11],
    [46.83, 13.8],
    [15.04, 15.03],
  ]) {
    at(x, z);
    star(x, z, range(0.11, 0.18), pick([0xff6843, 0xf49237]));
  }

  // A folded blade with a light spine and downturned tip. Used for
  // salt grass in crevices as well as the larger screw-pine rosettes.
  function blade(x, y, z, a, l, h, w, c, curl) {
    const u = cos(a),
      v = sin(a);
    const p = (t, s, r, k) =>
      point([x + u * t * l - v * w * s, y + t * h + r, z + v * t * l + u * w * s], c, k);
    const i = p(0, 0, 0, 0.29);
    p(0.49, -1, curl, 0.68);
    p(0.49, 0, curl + w * 0.64, 1.12);
    p(0.49, 1, curl, 0.81);
    p(1, 0, 0, 1.26);
    g.i.push(i, i + 2, i + 1, i, i + 3, i + 2, i + 1, i + 2, i + 4, i + 2, i + 3, i + 4);
  }
  function tuft(x, y, z, size, bloom = false) {
    const phase = random() * tau;
    for (let i = 0; i < 12; i++) {
      const a = phase + i * 2.4,
        t = i / 12;
      const c = mix(0x167664, 0xcadd47, t);
      blade(
        x,
        y,
        z,
        a,
        size * (1 - 0.68 * t) * range(0.69, 1.16),
        size * (t - 0.19),
        size * 0.176,
        c,
        size * range(0.18, 0.41),
      );
    }
    if (bloom) {
      for (let j = 0; j < 3; j++) {
        const t = phase + 2.1 * j;
        const u = x + cos(t) * size * 0.38,
          v = z + sin(t) * size * 0.38,
          h = y + size * (0.68 - j * 0.09);
        for (let k = 0; k < 5; k++)
          blade(u, h, v, t + (tau * k) / 5, 0.081, 0.031, 0.042, j === 1 ? 0xff7650 : salt, 0.02);
        bead(0xffb029, u, h + 0.026, v, 0.037);
      }
    }
  }
  function coral(x, y, z, size, c) {
    const a = jitter(0.68),
      u = cos(a),
      v = sin(a);
    const p = (dx, dy) => [x + u * dx * size, y + dy * size, z + v * dx * size];
    tube(
      c,
      [p(0, 0), p(0.09, 0.48), p(-0.06, 0.75), p(0.06, 1)],
      [0.125, 0.114, 0.09, 0.054].map((r) => r * size),
    );
    for (const k of [-1, 1]) {
      const t = k > 0 ? 0.22 : 0.39;
      tube(
        c,
        [p(0.03, t), p(0.36 * k, t + 0.18), p(0.42 * k, t + 0.59)],
        [0.112, 0.097, 0.055].map((r) => r * size),
      );
      rod(c, p(0.4 * k, t + 0.34), p(0.65 * k, t + 0.48), [0.084 * size, 0.046 * size]);
      bead(0xffbe81, ...p(0.42 * k, t + 0.59), 0.062 * size);
    }
  }
  function pebble(x, z, w, h, c, y = -0.029) {
    lump(
      x,
      y,
      z,
      w,
      h,
      w * 0.88,
      [
        [0, 0.96, 0x324359],
        [0.55, 1, c, 0.71],
        [0.87, 0.69, c],
        [1, 0.36, c, 1.15],
      ],
      6,
      0.134,
    );
  }

  // Two distinct strata. Sea-polished blue basalt, and rust-red stacks
  // fractured along a pale, tilted sandstone vein. Stacks toward the
  // foreground stay low to preserve the view down the trainer lanes.
  for (const { x, z, id, r } of rocks) {
    at(x, z);
    const wet = id === 0x150 || id === 0x162 || id === 0x175;
    const red = id === 0x175 || id === 0x15e;
    const small = id === 0x194;
    const h = small ? range(0.38, 0.66) : red ? range(1.02, 1.49) : range(0.57, 0.93);
    const height = z > 11 ? h * 0.78 : x === 25.5 && z === 3.5 ? 0.86 : h;
    const dark = red ? 0x693946 : 0x374760;
    const face = red ? pick([0xa65342, 0xb96448, 0xab5c42]) : pick([0x557687, 0x65758a, 0x5a7882]);
    const light = red ? 0xe89c64 : 0x9fb2ac;
    const algae = !small && random() < (wet ? 0.27 : 0.72);
    lay.stack({ x, z, h: 1.2 * height, r: 0.86 * r, warm: red ? 0.45 : 0.12, cap: algae ? 0.9 : 0 });
    if (algae) {
      tuft(x - 0.08, height * 0.968, z + 0.035, range(0.49, 0.69), random() < 0.55);
      tuft(x + 0.26, height * 0.77, z + 0.284, 0.41);
    } else if (wet && random() < 0.49) {
      const side = random() < 0.5 ? -1 : 1;
      coral(x + side * 0.51, 0.032, z + 0.8, range(0.29, 0.53), pick([0xff704b, 0xff9160, 0xe45153]));
    }
    if (small && (x === 22 || x === 45 || x === 44 || z === 2)) tuft(x - 0.23, 0.11, z + 0.26, 0.25, true);
  }

  // The Abandoned Ship. Stations run bow to stern, looking at the
  // starboard flank from the landing. All the fittings inherit the
  // same list and trim, except the loose chains which hang vertically.
  at(X, Z - 1.5);
  const deck = (x, z) => 0.98 - 0.253 * (x - 28.6) - 0.067 * (z - 4.5) - 0.31 * max(0, x - 30.7);
  const on = (x, z, h = 0) => [x, deck(x, z) + h, z];
  const stations = [
    [26.54, 0.035],
    [26.65, 0.34],
    [26.9, 0.595],
    [27.2, 0.765],
    [27.58, 0.884],
    [28, 0.936],
    [28.51, 0.94],
    [28.8, 0.94],
    [29.24, 0.94],
    [29.49, 0.94],
    [30.13, 0.94],
    [30.61, 0.94],
    [31.09, 0.94],
    [31.54, 0.925],
    [31.93, 0.854],
    [32.24, 0.708],
    [32.41, 0.48],
    [32.49, 0.091],
  ];
  const plan = stations.map(([x, d]) => [x, -d]).concat(stations.slice().reverse());
  const hull = (x, d, t, inset) => on(x + (29.5 - x) * inset * 0.46, 4.5 + d * (1 - inset), -t);
  // Rolled strakes over a pinched keel, with rusty plate ends and
  // a chalky band where the last layer of paint has flaked away.
  const ribs = [
    [1.79, 0.48, 0x312f45],
    [1.08, 0.19, 0x924035],
    [0.88, 0.122, 0xad4532],
    [0.84, 0.104, 0xd27742],
    [0.795, 0.084, 0x305565],
    [0.55, 0.023, ink],
    [0.366, 0.006, 0x33727a],
    [0.34, -0.014, brass],
    [0.295, -0.018, 0x945037],
    [0.279, 0.003, 0xe2b475],
    [0.11, 0.004, cream],
    [0.083, -0.027, teal],
    [0.04, -0.038, iron],
    [0.013, -0.021, brass],
    [0, 0, 0xffdd96],
  ];
  for (let i = 0; i < plan.length; i++) {
    const [x, d] = plan[i],
      [u, v] = plan[(i + 1) % plan.length];
    if (d > 0 && v > 0 && x <= X + 0.49 && u >= X - 0.49) continue;
    const plate = random(),
      tone = 0.83 + 0.16 * plate;
    let last;
    for (const [t, inset, c] of ribs) {
      const a = point(hull(x, d, t, inset), mix(c, oxide, plate * 0.11), tone);
      point(hull(u, v, t, inset), c, 0.99);
      if (last !== undefined) quad(last, a, a + 1, last + 1);
      last = a;
    }
    if (d > 0 && v > 0 && (x < 28.48 || u > 29.54)) {
      for (let j = 0; j < 3; j++) {
        const s = range(0.07, 0.79),
          size = range(0.043, 0.205);
        const p = (q, t) => hull(lerp(x, u, q), lerp(d, v, q), t, -0.006);
        const depth = range(0.134, 0.29);
        face(
          pick([0xb35c3d, 0xd89252, 0xf9da97]),
          [p(s + size, 0.09), p(s, 0.09), p(s - 0.03, depth), p(s + size * 0.59, depth - 0.023)],
          [0.69, 0.74, 1.18, 0.98],
        );
      }
    }
  }
  // Sun-silvered plank ends, broken across two missing sections at
  // the stern. Fit each board to the envelope of the curved bulwark.
  function beamAt(x) {
    const j = stations.findIndex(([u]) => u >= x);
    if (j <= 0) return stations[0][1];
    const [a, b] = stations[j - 1],
      [u, v] = stations[j];
    return lerp(b, v, (x - a) / (u - a));
  }
  for (let i = 1; i < stations.length; i++) {
    const [a, b] = stations[i - 1],
      [u, v] = stations[i];
    face(tar, [on(a, 4.5 - b), on(a, 4.5 + b), on(u, 4.5 + v), on(u, 4.5 - v)]);
  }
  const planks = [0x97543a, 0xc7834b, 0xdea962, 0xe7bf83, 0xb27246, 0xcb965f];
  for (let j = 0; j < 39; j++) {
    const a = 26.55 + j * 0.152,
      b = a + 0.142;
    const c = pick(planks);
    const board = (x, k) => on(x, 4.5 + beamAt(x) * k, 0.012);
    const crack = [27, 28, 30, 32].includes(j);
    const end = crack ? range(-0.28, 0.64) : 0.98;
    face(
      c,
      [board(a, -0.978), board(a, end), board(b, crack ? end - 0.19 : end), board(b, -0.978)],
      [0.48, 0.84, 1, 0.69],
    );
    if (crack) {
      face(oxide, [board(a, 0.79), board(a, 0.96), board(b, 0.96), board(b, 0.83)]);
    } else if (j > 2) {
      const t = range(-0.91, 0.29);
      face(
        cream,
        [board(a + 0.03, t), board(a + 0.032, t + 0.56), board(a + 0.056, t + 0.26)],
        [0.55, 0.87, 0.8],
      );
    }
  }
  // Flanged portholes. Some have a broken light or a dark cavity
  // behind the rim. Others still catch the blue of the sky.
  function port(x, y, z, r, broken = false) {
    rod(tar, [x, y, z - 0.045], [x, y, z + 0.023], r * 1.19, 14);
    rod(broken ? 0x1c2839 : 0x307a8a, [x, y, z + 0.022], [x, y, z + 0.042], r * 0.91, 14);
    arc(brass, x, y, z + 0.048, r, 0.018);
    arc(cream, x, y, z + 0.055, r, 0.012, 0.52, 2.52, 7);
    if (!broken)
      face(0x96e6dc, [
        [x - r * 0.75, y, z + 0.045],
        [x + r * 0.34, y + r * 0.61, z + 0.045],
        [x - r * 0.27, y + r * 0.66, z + 0.045],
      ]);
  }
  for (const [j, x] of [27.97, 28.28, 29.78, 30.14, 30.5, 30.86].entries()) {
    const h = deck(x, 5.43) - 0.548;
    if (h > 0.055) port(x, h, 5.417, 0.095, j % 3 === 1);
  }
  for (let j = 0; j < 23; j++) {
    const x = 27.86 + 0.141 * j;
    if (abs(x - X) > 0.59) bead(0xe6bd74, ...on(x, 5.451, -0.207), 0.016);
  }

  // A fouled anchor under the lifted bow.
  tube(
    tar,
    [
      [27.63, 1.54, 5.34],
      [27.56, 1.21, 5.46],
      [27.46, 0.98, 5.46],
    ],
    0.032,
  );
  arc(iron, 27.46, 0.937, 5.46, 0.086, 0.032);
  rod(ink, [27.46, 0.89, 5.46], [27.37, 0.364, 5.44], 0.052);
  rod(iron, [27.221, 0.741, 5.45], [27.636, 0.675, 5.45], 0.038);
  tube(
    ink,
    [
      [27.075, 0.61, 5.43],
      [27.192, 0.432, 5.45],
      [27.375, 0.36, 5.45],
      [27.56, 0.384, 5.45],
      [27.725, 0.513, 5.45],
    ],
    0.047,
  );
  for (const [x, y] of [
    [27.09, 0.574],
    [27.704, 0.485],
  ])
    face(iron, [
      [x - 0.095, y, 5.49],
      [x + 0.089, y, 5.49],
      [x, y + 0.162, 5.495],
    ]);

  // The walk-on trigger is one tile south of the actual wall. The
  // gangplank is flush there; all rising treads stay inside collision.
  function plank(c, x, y, z, w, d, h = 0.055) {
    const W = w / 2,
      D = d / 2,
      b = min(W, D, 0.021);
    const base = g.p.length / 3;
    for (const [s, t, k] of [
      [0, -h, 0.51],
      [0, -0.014, 0.77],
      [b, 0, 1],
    ]) {
      for (const [u, v] of [
        [-W + s, -D + s],
        [W - s, -D + s],
        [W - s, D - s],
        [-W + s, D - s],
      ])
        point([x + u, y + t, z + v], c, k);
    }
    stitch(base, base + 4, 4);
    stitch(base + 4, base + 8, 4);
    close(base + 8, 4);
  }
  plank(timber, X, 0.042, 5.94, 1.22, 1.1);
  for (let i = 0; i < 7; i++) {
    const z = 5.515 + i * 0.148;
    plank(i % 3 ? 0xd79353 : 0xeab76b, X, 0.065, z, range(1.14, 1.23), 0.142, 0.044);
    for (const s of [-1, 1]) bead(iron, X + s * 0.48, 0.064, z, 0.023, 0.011, 0.023);
  }
  const door = (dx, y, z = 5.48) => [X + dx, y, z];
  // Cut the strakes away here. The deck above is the stairwell ceiling.
  face(0x10283b, [door(-0.5, 0.58), door(0.5, 0.58), door(0.5, 1.05), door(-0.5, 1.31)]);
  face(0x0b1925, [door(-0.5, 0, 5.05), door(0.5, 0, 5.05), door(0.5, 1.04, 5.05), door(-0.5, 1.04, 5.05)]);
  for (let j = 0; j < 4; j++) {
    const y = 0.14 + j * 0.076,
      z = 5.44 - j * 0.099;
    plank([0xc48952, 0x99623e, 0x764638, 0x493039][j], X, y, z, 0.923, 0.107, 0.084);
  }
  for (const s of [-1, 1]) {
    const top = 1.28 - s * 0.132;
    const x = 0.506 * s;
    face(iron, [door(x, 0, 5.05), door(x, top, 5.05), door(x, top), door(x, 0)], [0.2, 0.37, 0.73, 0.53]);
    rod(oxide, door(x, 0.023), door(x, top), 0.087, 8);
    rod(cream, door(x, 0.082, 5.523), door(x, top, 5.523), 0.056, 8);
    for (const y of [0.155, 0.936]) rod(brass, door(x, y, 5.525), door(x, y + 0.064, 5.525), 0.066);
  }
  rod(teal, door(-0.62, 1.41), door(0.62, 1.103), 0.108, 8);
  rod(cream, door(-0.6, 1.464, 5.54), door(0.6, 1.16, 5.54), 0.042);
  // Concentric cast-brass lip over the companionway.
  arc(oxide, X, 1.02, 5.522, 0.205, 0.039, 0.25, PI - 0.25, 10);
  arc(brass, X, 1.02, 5.544, 0.202, 0.024, 0.24, PI - 0.24, 10);

  function buoy(x, y, z, r) {
    arc(tar, x, y, z - 0.032, r, r * 0.354);
    arc(enamel, x, y, z, r, r * 0.267);
    for (let k = 0; k < 4; k++) {
      const t = (k * PI) / 2 + 0.33;
      arc(salt, x, y, z, r, r * 0.293, t, t + 0.52, 4);
    }
  }
  buoy(28.074, 0.959, 5.534, 0.227);

  // Wraparound bridge windows follow the raked corners of the deckhouse.
  // Each pane is inset behind its own sill and a salt-streaked mullion.
  const cabin = [
    [27.96, 4.105],
    [28.19, 3.89],
    [30.12, 3.89],
    [30.39, 4.12],
    [30.39, 4.709],
    [30.12, 4.988],
    [28.21, 4.988],
    [27.96, 4.741],
  ];
  // Push the bridge toward the near rail. The apparent roof tiles in
  // row three are playable all the way around the back of the wreck.
  const bridge = (x, z, h) => on(x + 0.18, 4.73 + (z - 4.45) * 0.79, h * 0.94);
  function cabinPoint([x, z], t, inset = 0) {
    const spread = 1 - inset + 0.092 * t;
    return bridge(29.17 + (x - 29.17) * spread, 4.45 + (z - 4.45) * spread, t);
  }
  const band = (c, t, u, a, b) => {
    for (let j = 0; j < cabin.length; j++) {
      const p = cabin[j],
        q = cabin[(j + 1) % cabin.length];
      face(
        c,
        [cabinPoint(p, t, a), cabinPoint(p, u, b), cabinPoint(q, u, b), cabinPoint(q, t, a)],
        [0.66, 1, 0.96, 0.75],
      );
    }
  };
  band(oxide, 0, 0.126, -0.025, -0.025);
  band(teal, 0.12, 0.29, 0, 0);
  band(cream, 0.29, 0.453, 0, 0);
  band(brass, 0.452, 0.489, -0.03, -0.03);
  band(tar, 0.489, 1.002, 0, 0);
  for (let j = 0; j < cabin.length; j++) {
    const a = cabin[j],
      b = cabin[(j + 1) % cabin.length];
    const n = max(1, Math.round(hypot(b[0] - a[0], b[1] - a[1]) / 0.39));
    for (let i = 0; i < n; i++) {
      const p = (s, t, inset = -0.012) => cabinPoint(along(a, b, (i + s) / n), t, inset);
      const broken = j === 5 && i === 1;
      face(
        broken ? ink : 0x3e91a1,
        [p(0.08, 0.54), p(0.08, 0.933), p(0.92, 0.933), p(0.92, 0.54)],
        [1.31, 0.32, 0.29, 1.12],
      );
      if (broken) {
        face(0x7bbec1, [
          p(0.08, 0.54, -0.021),
          p(0.08, 0.798, -0.021),
          p(0.26, 0.692, -0.021),
          p(0.44, 0.72, -0.021),
          p(0.63, 0.54, -0.021),
        ]);
      } else {
        face(
          0x8ad3cf,
          [p(0.08, 0.617, -0.021), p(0.08, 0.737, -0.021), p(0.76, 0.922, -0.021), p(0.87, 0.922, -0.021)],
          [0.81, 1, 0.49, 0.68],
        );
      }
      rod(cream, p(0, 0.455), p(0, 0.993), 0.034);
      const s = random() * 0.55 + 0.21;
      face(copper, [p(s, 0.448), p(s + 0.23, 0.448), p(s + 0.05, 0.31)].reverse());
    }
  }
  band(timber, 0.975, 1.016, -0.057, -0.071);
  band(cream, 1.016, 1.088, -0.071, -0.065);
  band(teal, 1.088, 1.15, -0.065, -0.041);
  band(patina, 1.15, 1.177, -0.041, 0);
  face(0x488b82, cabin.map((p) => cabinPoint(p, 1.177)).reverse());
  for (let j = 0; j < 9; j++) {
    const x = 28.013 + j * 0.281,
      z = j === 0 || j === 8 ? 0.36 : 0.608;
    rod(0x7db6a0, bridge(x, 4.45 - z, 1.181), bridge(x, 4.45 + z, 1.181), 0.019);
    for (let k = 0; k < 4; k++) {
      const u = x + jitter(0.113),
        v = 4.46 + jitter(z - 0.103),
        l = range(0.03, 0.11);
      const stain = pick([0xb9ccb1, 0x98b69a, 0x337369, 0xa26843]);
      const edge = (a, b) => bridge(u + l * a, v + l * b, 1.185);
      face(
        stain,
        [
          edge(-0.56, -0.13),
          edge(-0.36, 0.81),
          edge(0.05, 1.09),
          edge(0.48, 0.69),
          edge(0.42, 0.12),
          edge(0.23, -0.39),
        ],
        [0.7, 0.91, 1, 0.79, 0.76, 1],
      );
    }
  }
  // Recessed skylight with a lost slat. A thin salt bloom follows the
  // downhill edge of the frame and gathers along the exposed plank ends.
  const hatch = (x, z, h = 0) => bridge(28.94 + x, 4.61 + z, 1.193 + h);
  face(tar, [hatch(-0.466, -0.236), hatch(-0.466, 0.236), hatch(0.466, 0.236), hatch(0.466, -0.236)]);
  for (const s of [-1, 1]) {
    rod(brass, hatch(0.47 * s, -0.26), hatch(0.47 * s, 0.26), 0.038);
    rod(oxide, hatch(-0.47, 0.24 * s), hatch(0.47, 0.24 * s), 0.046);
  }
  for (let j = -3; j <= 3; j++) {
    if (j === 1) continue;
    const x = j * 0.129;
    const slat = j === 2 ? 0.044 : 0;
    face(
      j % 2 ? 0x7ab2a4 : 0x518e89,
      [
        hatch(x - 0.057, -0.21, 0.088),
        hatch(x - 0.057, 0.21, 0.088 + slat),
        hatch(x + 0.046, 0.21, 0.031),
        hatch(x + 0.046, -0.21, 0.031),
      ],
      [1.18, 1, 0.61, 0.8],
    );
  }
  for (const x of [26.95, 27.224, 27.701, 30.92, 31.185, 31.506]) {
    const z = 4.5 + beamAt(x) * 0.86;
    for (let k = 0; k < 3; k++) {
      const a = x + 0.038 * k,
        l = 0.086 + 0.043 * cos(8 * x + 2.4 * k);
      face(k % 2 ? 0xecc481 : 0xd5c2a0, [
        on(a, z - l, 0.019),
        on(a - 0.014, z, 0.019),
        on(a + 0.026, z + 0.045, 0.019),
        on(a + 0.018, z - l * 0.8, 0.019),
      ]);
    }
  }
  const winch = (h) => on(27.129, 4.47, h);
  rod(iron, winch(0), winch(0.23), 0.107, 10);
  rod(brass, winch(0.194), winch(0.267), 0.14, 10);
  const coil = [];
  for (let i = 0; i <= 50; i++) {
    const a = (i * tau) / 14,
      r = 0.165 + i * 0.0027;
    coil.push(on(27.129 + r * cos(a), 4.47 + r * sin(a), 0.039));
  }
  tube(cream, coil, 0.019, 5);

  // A hollow, raked funnel. The windward side has lost strips of
  // vermilion enamel, right down to the brown boiler plate.
  const stack = (h, r = 0, a = 0) => [
    30.63 + 0.47 * h + r * cos(a),
    0.26 + h - 0.47 * r * cos(a),
    4.35 + 0.099 * h + r * sin(a),
  ];
  const flue = [
    [0, 0.46, ink],
    [0.38, 0.459, teal],
    [0.42, 0.475, brass],
    [0.48, 0.475, oxide],
    [0.51, 0.402, oxide],
    [1.26, 0.369, enamel],
    [1.32, 0.375, 0xf08443],
    [1.35, 0.377, cream],
    [1.62, 0.365, cream],
    [1.66, 0.368, copper],
    [1.73, 0.362, enamel],
    [1.75, 0.371, ink],
    [2.06, 0.361, iron],
    [2.09, 0.409, tar],
    [2.213, 0.409, iron],
    [2.23, 0.374, 0xa57151],
    [2.23, 0.302, ink],
    [2.138, 0.286, tar],
    [1.735, 0.27, 0x101d2a],
  ];
  for (let i = 0; i < flue.length; i++) {
    const [t, r, c] = flue[i],
      a = g.p.length / 3;
    // Buckle the rolled lip and its lining together on the high side.
    for (let j = 0; j < 24; j++) {
      const dent = max(0, 1 - abs(j - 9) / 2.6) * smooth(t, 1.87, 2.21);
      const edge = t === 2.23 && r > 0.35 && j > 5 && j < 16;
      point(
        stack(t - 0.093 * dent, r - 0.071 * dent, (tau * j) / 24),
        edge ? brass : c,
        0.94 + 0.055 * sin(j * 2.36 + i * 0.19) + 0.05 * cos(j) - 0.22 * dent,
      );
    }
    if (i) stitch(a - 24, a, 24);
    if (i === flue.length - 1) close(a, 24);
  }
  for (let i = 0; i < 24; i++) {
    const a = range(0.06, PI);
    const p = (t, v) => stack(t, 0.432 - 0.044 * t, v);
    face(i % 3 ? 0xb14a31 : 0xff995a, [p(1.27, a), p(1.27, a + 0.11), p(range(0.68, 1.21), a + 0.069)]);
  }
  // A maintenance ladder follows the list of the funnel. The foot
  // has pulled free of one socket and the last rung hangs crooked.
  const rail = (t, side) =>
    stack(t, 0.507 - 0.033 * t + 0.071 * max(0, 1 - t) * (side + 1), 1.05 + side * 0.263);
  for (const side of [-1, 1]) {
    tube(iron, [rail(0.55, side), rail(1, side), rail(2.09, side)], 0.026, 6);
    for (const t of [0.62, 1.32, 2.03]) {
      if (side === 1 && t === 0.62) continue;
      rod(oxide, stack(t, 0.33, 1.05 + side * 0.263), rail(t, side), 0.036);
    }
  }
  for (let i = 0; i < 7; i++) {
    const t = 2.01 - 0.208 * i;
    rod(i < 2 ? brass : i === 6 ? oxide : copper, rail(t, -1), rail(t - (i === 6 ? 0.122 : 0), 1), 0.024);
  }
  // Turned-over ventilator cowls, with the dark recess of the tube
  // visible under the rolled cream mouth.
  function vent(x, z, h, side) {
    tube(
      cream,
      [
        on(x, z),
        on(x, z, h - 0.14),
        on(x + 0.019 * side, z + 0.048, h),
        on(x + 0.094 * side, z + 0.16, h + 0.044),
      ],
      [0.091, 0.086, 0.119, 0.146],
      10,
    );
    const [u, y, v] = on(x + 0.094 * side, z + 0.16, h + 0.044);
    rod(oxide, [u, y, v], [u, y, v + 0.041], 0.111, 12);
    arc(cream, u, y, v + 0.033, 0.129, 0.024);
  }
  vent(27.891, 4.21, 0.416, -1);
  vent(30.22, 3.99, 0.634, 1);
  vent(30.86, 4.84, 0.428, -1);

  // Dented rail, peeled stanchions and slack safety lines. The gap in
  // front of the companionway leaves the actual warp unmistakable.
  function cable(c, a, b, sag, r = 0.014) {
    const pts = [];
    for (let i = 0; i <= 8; i++) {
      const p = along(a, b, i / 8);
      p[1] -= sag * sin((PI * i) / 8);
      pts.push(p);
    }
    tube(c, pts, r, 5, false);
  }
  for (const rail of [
    [
      [28.33, 5.38],
      [27.85, 5.36],
      [27.36, 5.239],
      [26.967, 5.05],
      [26.63, 4.701],
      [26.63, 4.299],
      [26.967, 3.95],
      [27.36, 3.761],
      [27.85, 3.65],
      [28.33, 3.65],
    ],
    [
      [29.74, 5.363],
      [30.164, 5.356],
      [30.584, 5.37],
      [31.032, 5.383],
      [31.43, 5.35],
    ],
    [
      [31.72, 5.28],
      [32.074, 5.144],
      [32.34, 4.824],
    ],
    [
      [30.64, 3.682],
      [31.12, 3.682],
      [31.67, 3.78],
      [32.08, 3.912],
      [32.36, 4.216],
    ],
  ]) {
    let last;
    for (const [x, z] of rail) {
      const height = 0.337 + jitter(0.037);
      const top = on(x + jitter(0.045), z + jitter(0.068), height);
      rod(x > 31 ? oxide : 0xd2b579, on(x, z), top, 0.024);
      rod(oxide, on(x, z), on(x, z, 0.092), 0.041);
      if (last) {
        const mid = (p) => [p[0], p[1] - 0.129, p[2]];
        rod(x > 31 ? copper : cream, last, top, 0.031);
        cable(iron, mid(last), mid(top), range(0.035, 0.11), 0.013);
      }
      last = top;
    }
  }

  // Cargo derricks. A tall kingpost and lattice jib over the bow,
  // a second, twisted hoist stranded at the flooded stern.
  function crane(x, z, dir, length, rise, mast) {
    const base = on(x, z),
      high = dir < 0;
    const p = (u, t, v = 0) => [x + dir * u, base[1] + t, z + v];
    const cap = p(-0.12, mast);
    for (const [y, h, r, c] of [
      [0.009, 0.176, 0.221, ink],
      [0.134, 0.255, 0.232, oxide],
      [0.25, 0.46, 0.17, brass],
      [0.39, 0.44, 0.192, iron],
    ])
      rod(c, p(0, y), p(0, h), r, 10);
    rod(brass, p(0, 0.34), cap, [0.094, 0.062], 10);
    rod(oxide, p(-0.12, mast - 0.1), p(-0.12, mast + 0.072), 0.09);
    bead(cream, ...p(-0.12, mast + 0.088), 0.076);
    // Triangular boom with alternating Warren truss diagonals.
    const end = p(length, rise, -0.16);
    const boom = (t, side) => {
      const w = lerp(0.153, 0.057, t);
      return p(length * t, 0.413 + (rise - 0.413) * t + (side === 0 ? w * 1.33 : 0), -0.16 * t + w * side);
    };
    for (const s of [-1, 0, 1]) rod(s ? brass : 0xf5c367, boom(0, s), boom(1, s), s ? 0.038 : 0.046);
    for (let j = 0; j < 7; j++) {
      const a = j / 7,
        b = (j + 1) / 7;
      rod(j === 2 ? oxide : copper, boom(a, -1), boom(a, 1), 0.018);
      for (const side of [-1, 1])
        rod(j % 3 ? 0xf5be56 : copper, boom(a, j % 2 ? side : 0), boom(b, j % 2 ? 0 : side), 0.026);
    }
    rod(ink, boom(1, -1), boom(1, 1), 0.088, 10);
    rod(iron, p(0, 0.435, -0.257), p(0, 0.435, 0.25), 0.123, 10);
    rod(oxide, p(0, 0.435, 0.211), p(0, 0.435, 0.262), 0.137, 10);
    bead(cream, ...p(0, 0.435, 0.27), 0.059);
    cable(tar, cap, boom(0.94, 0), 0.053, 0.019);
    cable(iron, p(-0.12, mast - 0.162), boom(0.63, 0), 0.024);
    cable(tar, p(-0.12, mast - 0.047), p(-0.433, 0.055, -0.38), 0.066);
    const [u, y, v] = end;
    const bottom = high ? 1.99 : 0.32;
    for (const s of [-1, 1]) rod(ink, [u + s * 0.041, y, v], [u + s * 0.025, bottom + 0.12, v], 0.012, 5);
    rod(oxide, [u, bottom + 0.119, v - 0.05], [u, bottom + 0.119, v + 0.05], 0.091, 8);
    arc(brass, u, bottom + 0.12, v + 0.053, 0.069, 0.015);
    tube(
      ink,
      [
        [u, bottom + 0.084, v],
        [u, bottom + 0.011, v],
        [u - 0.069, bottom - 0.088, v],
        [u - 0.021, bottom - 0.158, v],
        [u + 0.082, bottom - 0.121, v],
        [u + 0.102, bottom - 0.04, v],
      ],
      [0.022, 0.031, 0.033, 0.032, 0.021, 0.008],
    );
    return cap;
  }
  const fore = crane(27.57, 4.99, -1, 1.247, 1.81, 1.64);
  const aft = crane(31.029, 5.024, 1, 1.411, 0.866, 1.49);
  const mast = [29.384, 2.861, 4.969];
  rod(iron, bridge(29.14, 4.56, 1.16), mast, [0.046, 0.025]);
  rod(cream, [29.09, 2.59, 4.895], [29.612, 2.547, 4.895], 0.026);
  bead(brass, ...mast, 0.065);
  cable(ink, fore, mast, 0.246);
  cable(tar, mast, aft, 0.234);
  // Frayed fork-tail pennant on the signal yard.
  const flag = (u, t) => [
    mast[0] - 1.03 * u,
    2.835 - 0.34 * t + 0.084 * u + 0.065 * sin(7 * u),
    mast[2] + 0.164 * sin(8 * u) + 0.076 * u * t,
  ];
  for (let i = 0; i < 6; i++) {
    const a = i / 6,
      b = (i + 1) / 6;
    const c = i === 1 ? cream : i === 3 ? 0xb63430 : 0xff5935;
    if (i < 4) face(c, [flag(a, 0), flag(b, 0), flag(b, 1), flag(a, 1)], [1, 0.78, 0.86, 0.98]);
    else
      for (const k of [0, 1]) {
        const tail = [flag(a, k), flag(b, k)];
        if (b < 1) tail.push(flag(b, k + (1 - 2 * k) * (1 - b) * 1.45));
        tail.push(flag(a, k + (1 - 2 * k) * (1 - a) * 1.45));
        face(c, k ? tail.reverse() : tail);
      }
  }
  // Spume breaks across the deck, catching in the sunken handrails.
  for (let i = 0; i < 50; i++) {
    const z = range(3.65, 5.33);
    const x = 31.81 - 0.12 * (z - 4.5) + jitter(0.14);
    dab(i % 3 ? mint : foam, x, 0.028, z, range(0.057, 0.259), range(0.018, 0.081), jitter(0.04));
    if (i % 4 === 0) bead(foam, x, 0.031, z, 0.04, 0.024, 0.057);
  }
  // Clumps of sea lettuce, clustered limpets and coral taking hold
  // along the oxidised waterline, clear of the landing.
  for (const [x, z] of [
    [27.16, 5.199],
    [27.772, 5.433],
    [28.28, 5.432],
    [29.754, 5.423],
    [30.268, 5.465],
    [31.36, 5.384],
  ]) {
    tuft(x, 0.04, z, 0.203);
    for (let k = 0; k < 7; k++)
      bead(k % 2 ? 0xf4c083 : salt, x + jitter(0.143), 0.06, z + jitter(0.069), range(0.034, 0.061));
  }

  // A pair of sprung frames and a rusted winch drum still project
  // from the submerged hull. The black water between them is impassable.
  for (const [x, t] of [
    [31.85, 0.33],
    [32.12, 0.21],
  ]) {
    const p = (z, y) => [x - 0.26 * y, y, z];
    tube(oxide, [p(3.887, -0.08), p(4.016, t), p(4.374, t + 0.045), p(4.737, -0.021)], 0.048);
    tube(brass, [p(4.021, t + 0.029), p(4.36, t + 0.074)], 0.024);
  }
  rod(iron, [31.746, 0.139, 4.094], [32.225, 0.13, 4.094], 0.164, 12);
  for (let j = 0; j < 7; j++) {
    const x = 31.782 + j * 0.064;
    rod(j % 6 ? copper : oxide, [x, 0.139, 4.094], [x + 0.053, 0.139, 4.094], j % 6 ? 0.179 : 0.226, 12);
  }
  cable(tar, [32.14, 0.272, 4.11], [32.389, 0.012, 4.71], 0.046, 0.024);
  for (const [x, z] of [
    [32.148, 4.396],
    [31.68, 5.297],
  ])
    coral(x, 0.017, z, 0.287, 0xff7959);
  for (const x of [27.793, 30.026, 30.362]) {
    const y = deck(x, 5.445);
    tube(
      patina,
      [
        [x, 0.03, 5.439],
        [x - 0.018, 0.126, 5.452],
        [x + 0.061, y * 0.44, 5.443],
      ],
      [0.028, 0.042, 0.009],
      5,
    );
  }

  // Wind-pruned palms root in cracks on the stranded ridges. Sweep each
  // crown toward the next solid rock, keeping the sand paths open.
  function palm(x, z, dx, dz, h, size) {
    at(x, z);
    const trunk = (t) => [x + dx * (1.65 * t - 0.65 * t * t), 0.05 + t * h, z + t * dz + 0.109 * sin(PI * t)];
    const line = [],
      radii = [];
    for (let i = 0; i <= 10; i++) {
      line.push(trunk(i * 0.1));
      radii.push(size * (0.136 - i * 0.007));
    }
    tube(0x996038, line, radii, 8);
    for (let i = 1; i < 10; i++) {
      const t = i * 0.1,
        r = size * (0.145 - i * 0.007);
      rod(i % 2 ? 0xda9152 : 0xc68452, trunk(t - 0.023), trunk(t), [r, r * 1.07], 8);
    }
    const [u, y, v] = trunk(1);
    // The cut edges of each frond droop away from a curved central rib.
    for (let j = 0; j < 13; j++) {
      const a = j * 2.4 + x,
        upright = j > 7;
      const l = size * (upright ? range(0.48, 0.86) : range(0.91, 1.28));
      const rise = size * (upright ? range(0.19, 0.67) : range(-0.67, -0.21));
      const c = pick(upright ? [0x88bd35, 0xcdde48, 0xa7c735] : [0x2b9253, 0x479e40, 0x72aa32]);
      const p = (t, side) => {
        const d = t * l,
          w = size * side * 0.198 * (0.16 + 0.91 * sin(t * PI));
        return [
          u + d * cos(a) - w * sin(a),
          y + rise * t + size * 0.433 * sin(PI * t) - abs(w) * 0.75,
          v + d * sin(a) + w * cos(a),
        ];
      };
      for (const s of [-1, 1]) {
        for (let i = 0; i < 6; i++) {
          const a = i / 6,
            b = (i + 1) / 6;
          const f = [p(a, 0), p(min(1, a + 0.079), s), p(min(1, b + 0.039), s * 0.91), p(b, 0)];
          const k = [0.44 + a * 0.82, 0.38 + a * 0.77, 0.58 + a * 0.71, 0.65 + b * 0.61];
          face(c, s === 1 ? f : f.reverse(), s === 1 ? k : k.reverse());
        }
      }
    }
    for (let i = 0; i < 4; i++) {
      const a = 1.68 * i;
      bead(i % 2 ? 0xbd7633 : 0xe4a737, u + 0.122 * cos(a), y - 0.082, v + 0.122 * sin(a), 0.102, 0.127);
    }
  }
  for (const args of [
    [3.17, 3.82, -1.01, 0.046, 1.78, 0.82],
    [10.74, 4.86, 1.17, 0.14, 1.77, 0.74],
    [20.13, 2.891, -1.169, 0.172, 1.61, 0.72],
    [39.51, 3.71, -1.72, 0.173, 1.79, 0.807],
    [15.42, 16.77, -1.15, 0.112, 1.82, 0.84],
    [52.81, 15.71, 1.02, 0.17, 1.77, 0.85],
  ])
    palm(...args);

  // Pockets of dune spinach repeated in the shelter of the taller stacks.
  // Keep the item between the two eastern trainers clear on all sides.
  for (const [x, z, s] of [
    [3.56, 4.05, 0.54],
    [10.09, 5.077, 0.49],
    [20.25, 3.036, 0.59],
    [25.872, 1.562, 0.49],
    [26.03, 4.217, 0.45],
    [39.149, 4.046, 0.59],
    [40.03, 4.138, 0.44],
    [45.04, 3.812, 0.45],
    [15.65, 17.134, 0.58],
    [45.357, 14.105, 0.392],
    [52.519, 16.063, 0.51],
  ]) {
    at(x, z);
    for (let i = 0; i < 5; i++) {
      const a = (tau * i) / 5,
        u = x + 0.61 * s * cos(a),
        v = z + 0.63 * s * sin(a);
      const c = pick([0x268061, 0x48983c, 0x7aab39]);
      lump(
        u,
        0,
        v,
        0.64 * s,
        0.68 * s,
        0.564 * s,
        [
          [0, 1, 0x16496a],
          [0.7, 0.94, c],
          [1, 0.41, 0xb3ca47],
        ],
        7,
        0.1,
      );
      tuft(u, 0.52 * s, v, s * 0.72, i % 2 === 0);
    }
  }

  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: T.DoubleSide });
  for (const { p, c, i } of patches.values()) {
    const geometry = new T.BufferGeometry();
    geometry.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    geometry.setAttribute("color", new T.Float32BufferAttribute(c, 3));
    geometry.setIndex(i);
    geometry.computeVertexNormals();
    root.add(new T.Mesh(geometry, material));
  }
}
