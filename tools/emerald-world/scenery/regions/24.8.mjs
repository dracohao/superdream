// Granite Cave, B1F. The Poké Ball in the middle spur is a flag-owned field prop.
export const name = "Granite Cave B1F";
export const indoor = true;
export const actors = {};

export default function granite({ T, root, map, random }) {
  const { width, height, warps } = map;
  const { abs, cos, exp, floor, hypot, max, min, PI, round, sin } = Math;
  const { lerp, smoothstep: smooth } = T.MathUtils;
  const tau = 2 * PI;
  const rand = (a, b) => lerp(a, b, random());
  const pick = (a) => a[floor(random() * a.length)];
  const grain = Float32Array.from({ length: 4096 }, () => random() - 0.5);
  function noise(x, z) {
    const i = floor(x),
      j = floor(z),
      k = i + j * 131;
    const u = smooth(x - i, 0, 1),
      v = smooth(z - j, 0, 1);
    return lerp(
      lerp(grain[k & 4095], grain[(k + 1) & 4095], u),
      lerp(grain[(k + 131) & 4095], grain[(k + 132) & 4095], u),
      v,
    );
  }

  // Index the continuous surfaces inside each of the compiler's culling cells.
  // 6 receives foot contact, 12 gives mica and polished metal a moving highlight.
  const patches = new Map(),
    colors = new Map();
  const stone = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.86 });
  const vitreous = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.21 });
  let batch;
  function cell(x, z, kind = 0) {
    const key = [floor((x + 0.5) / 5), floor((z + 0.5) / 5), kind].join();
    if (!patches.has(key)) patches.set(key, { kind, pos: [], rgb: [], ix: [], ids: new Map() });
    batch = patches.get(key);
  }
  function tint(c) {
    if (c.isColor) return c;
    if (!colors.has(c)) colors.set(c, new T.Color(c));
    return colors.get(c);
  }
  function point(p, c, l = 1) {
    const { r, g, b } = tint(c);
    batch.rgb.push(r * l, g * l, b * l);
    return batch.pos.push(...p) / 3 - 1;
  }
  function shared(v) {
    if (!batch.ids.has(v)) batch.ids.set(v, point(...v));
    return batch.ids.get(v);
  }
  function quad(a, b, c, d) {
    batch.ix.push(a, b, c, a, c, d);
  }
  function join(a, b, count) {
    for (let i = 0; i < count; ++i) {
      const j = (i + 1) % count;
      quad(a + i, b + i, b + j, a + j);
    }
  }
  function cap(a, center, n) {
    for (let i = 0; i < n; ++i) batch.ix.push(a + i, center, a + ((i + 1) % n));
  }

  // The cutaway extends beyond the map. Treat the outside as solid bedrock.
  const outside = (x, z) => x < 0 || z < 0 || x >= width || z >= height;
  const solid = (x, z) => outside(x, z) || map.solid(x, z);
  const tile = (x, z) => (outside(x, z) ? -1 : map.tile(x, z));
  const rubble = (x, z) => [0x202, 0x203].includes(tile(x, z));
  // Metatile 0x211 is solid in the west but open on the eastern gallery.
  const wall = (x, z) => solid(x, z) && !rubble(x, z);
  const cracked = (x, z) => tile(x, z) === 0x22f;
  const shaft = (x, z) => tile(x, z) === 0x23f;
  const reserved = (x, z, reach = 0) =>
    warps.some((w) => hypot(x - w.x, z - w.z) < 0.83 + reach) || hypot(x - 15, z - 21) < 0.77 + reach;
  const ink = 0x241e39,
    dusk = 0x403258,
    iris = 0x706398,
    lilac = 0x9983b0;
  const pyrite = 0xe4984f,
    gilt = 0xffcf75,
    cream = 0xfff2bb;
  const plum = 0x784457,
    cedar = 0x994326,
    resin = 0xe47d30;
  const shelves = [0x554873, 0x725881, 0x5d5183, 0x845978, 0x595180];

  // Cool quartz and honey calcite mark the turns. Last coordinate is size.
  const quartz = [
    [2.14, 19.7, 1.03],
    [5.45, 23.78, 0.65],
    [4.96, 17.88, 0.8],
    [2.93, 13.14, 1.42],
    [10.43, 15.52, 0.71],
    [13.79, 18.77, 0.92],
    [14.99, 11.22, 1.31],
    [17.17, 14.85, 0.61],
    [23.74, 15.16, 0.92],
    [26.03, 19.19, 0.97],
    [30.18, 11.6, 0.95],
    [24.18, 10.17, 0.76],
    [10.75, 5.53, 0.73],
    [5.08, 4, 1.03],
    [1.85, 0.08, 0.75],
    [19.9, 0.11, 1.34],
    [25.86, 3.12, 0.94],
    [30.9, 4.57, 0.73],
  ];
  const honey = [
    [5.85, 11.17, 0.75],
    [8.22, 9.56, 0.53],
    [11.03, 21.63, 0.7],
    [16.13, 20.13, 0.71],
    [20.74, 10.95, 1.03],
    [23.11, 19.96, 0.62],
    [29.18, 19.4, 0.66],
    [26.21, 10.07, 1.14],
    [12.24, 4.88, 0.51],
    [15.83, 6.05, 0.87],
    [8.23, 0.08, 0.82],
    [28.06, 2.92, 0.59],
  ];
  const seeps = [
    [2.59, 20.38, 1.07],
    [5.43, 21.63, 0.88],
    [3.38, 17.47, 0.61],
    [3.26, 13.59, 0.91],
    [6.34, 11.69, 0.76],
    [10.58, 14.65, 0.91],
    [9.98, 10.75, 0.65],
    [13.67, 11.66, 1.08],
    [19.68, 11.67, 0.79],
    [14.35, 19.69, 0.82],
    [13.98, 22.34, 0.6],
    [18.34, 15.38, 0.71],
    [20.65, 17.27, 0.81],
    [25.43, 18.36, 0.85],
    [26.37, 19.65, 1.08],
    [28.34, 22.31, 0.69],
    [23.59, 11.42, 0.91],
    [29.35, 14.69, 0.82],
    [26.68, 18.29, 0.61],
    [10.31, 4.72, 0.81],
    [5.63, 6.33, 0.6],
    [1.34, 0.65, 0.74],
    [9.62, 0.67, 0.81],
    [13.73, 3.41, 0.82],
    [25.74, 3.59, 0.85],
    [28.66, 3.34, 0.63],
  ];
  // Distance to the actual bank, plus a soft penumbra under individual scree.
  function shore(x, z) {
    let d = 2.2;
    const a = round(x),
      b = round(z);
    for (let i = a - 2; i <= a + 2; ++i)
      for (let j = b - 2; j <= b + 2; ++j) {
        if (!solid(i, j)) continue;
        const u = abs(i - x),
          v = abs(j - z);
        d = min(d, rubble(i, j) ? hypot(u, v) - 0.38 : hypot(max(0, u - 0.5), max(0, v - 0.5)));
      }
    return d;
  }
  function pools(x, z, lights) {
    let l = 0;
    for (const [u, v, s] of lights) {
      const d = (x - u) ** 2 + (z - v) ** 2;
      if (d < 7) l += s * exp(-1.48 * d);
    }
    return l;
  }
  const lamps = warps.map(({ x, z, to }) => [x, z - 0.15, to === "24.7" ? 1.4 : 1]);
  function dust(x, z) {
    const broad = noise(x * 0.82, z * 1.17),
      stain = noise(x * 2.6, z * 4.3 + broad);
    const d = shore(x, z) + 0.26 * stain + 0.15 * broad;
    const worn = smooth(d + 0.41 * broad, 0.03, 1.25);
    const c = tint(0x624c70)
      .clone()
      .lerp(tint(0xbd816b), smooth(d, 0, 0.62))
      .lerp(tint(0xe9b574), worn * 0.78);
    if (tile(round(x), round(z)) === 0x211) c.lerp(tint(0xa788ae), 0.47);
    if (cracked(round(x), round(z))) c.lerp(tint(0xae7987), 0.83);
    // Scoured slipway between the two cheeks of the Mach Bike slope.
    const mud = 1 - smooth(abs(x - 9) + max(0, abs(z - 9.5) - 0.88) * 0.72, 0.22, 0.54);
    c.lerp(tint(0xb15835), mud);
    c.multiplyScalar(
      (0.29 + 0.71 * smooth(d, -0.06, 0.58)) *
        (0.84 + 0.41 * broad + 0.31 * stain + 0.24 * noise(x * 8, z * 11)),
    );
    const amber = pools(x, z, lamps) + 0.8 * pools(x, z, honey);
    const glint = pools(x, z, quartz);
    const moss = pools(x, z, seeps);
    c.lerp(tint(0x286965), 0.78 * smooth(moss, 0.33, 1));
    // Bounce from ochre in the lee of the eastern walls. The field key
    // casts long blue shadows to the west (32.4, 20, 8.6).
    const lee = 1 - smooth(shore(x + 1.58, z + 0.42), 0.02, 1.32);
    c.r += 0.57 * amber + 0.17 * lee + 0.26 * mud;
    c.g += 0.18 * amber + 0.27 * glint + 0.036 * lee;
    c.b += 0.018 * amber + 0.4 * glint;
    return c;
  }

  // The y=0 walking surface is continuous under the rock toes. Cut away the
  // five down shafts completely so the sides and submerged rungs have depth.
  const step = 6,
    floorPoints = new Map();
  function ground(i, j) {
    const k = i + 512 * j;
    if (!floorPoints.has(k)) {
      const x = i / step - 0.5 + (i % step ? rand(-0.042, 0.042) : 0);
      const z = j / step - 0.5 + (j % step ? rand(-0.042, 0.042) : 0);
      floorPoints.set(k, [[x, 0, z], dust(x, z)]);
    }
    return shared(floorPoints.get(k));
  }
  for (let z = 0; z < height; ++z)
    for (let x = 0; x < width; ++x) {
      if (shaft(x, z) || (wall(x, z) && [-1, 0, 1].every((u) => [-1, 0, 1].every((v) => wall(x + u, z + v)))))
        continue;
      cell(x, z, 6);
      for (let j = z * step; j < (z + 1) * step; ++j)
        for (let i = x * step; i < (x + 1) * step; ++i) {
          quad(ground(i, j), ground(i, j + 1), ground(i + 1, j + 1), ground(i + 1, j));
        }
    }

  // Rounded slate chips and tabular, sheared blocks. The bevel forms a fresh
  // fracture face with a pale lip over the purple, undercut bedding plane.
  function slab(x, y, z, w, h, d, turn, body, top = body, lean = 0, n = 7, ore = null) {
    const ca = cos(turn),
      sa = sin(turn),
      p = rand(0, tau);
    // The large crystal beds expose a broken lens in the host rock.
    // Pinch it out on the back, below the original prism sockets.
    const rings = ore
      ? [
          [-0.16, 0.88, 0.46],
          [0.19, 1, 0.69],
          [0.44, 0.95, 0.76],
          [0.52, 0.98, 1.06],
          [0.56, 0.87, 0.63],
          [0.77, 0.9, 0.84],
          [0.9, 0.69, 1.09],
        ]
      : h < 0.09
        ? [
            [-0.32, 0.93, 0.48],
            [0.68, 0.85, 1],
          ]
        : [
            [-0.16, 0.88, 0.46],
            [0.19, 1, 0.69],
            [0.77, 0.9, 0.84],
            [0.9, 0.69, 1.09],
          ];
    let prev;
    for (const [t, s, l] of rings) {
      const k = batch.pos.length / 3;
      for (let i = 0; i < n; ++i) {
        const a = (i * tau) / n,
          ripple = sin(a * 3 + p) + 0.44 * sin(a * 5 - p);
        const face = ore ? smooth(sin(a + 0.6 * cos(p)), -0.28, 0.87) : 0;
        const cut = face * smooth(t, 0.56, 0.9);
        const fold = ore && t >= 0.44 && t <= 0.56 ? 0.092 * cos(a + p) : 0;
        const r = (s - 0.12 * cut) * (1 + 0.113 * ripple);
        const u = w * (r * cos(a) + 0.14 * t),
          v = d * r * sin(a);
        const stone = t > 0.6 ? top : body;
        const pigment =
          face && t === 0.52
            ? tint(stone)
                .clone()
                .lerp(tint(ore), 0.66 * face)
            : stone;
        point(
          [
            x + ca * u - sa * v,
            y + h * (t + 0.065 * ripple + fold - 0.104 * cut) + u * lean,
            z + sa * u + ca * v,
          ],
          pigment,
          l * (0.96 + 0.08 * ripple + 0.074 * cos(a + p) + 0.28 * cut),
        );
      }
      if (prev !== undefined) join(prev, k, n);
      prev = k;
    }
    cap(prev, point([x + w * 0.12 * ca, y + h, z + w * 0.12 * sa], top, 1.09), n);
  }

  // Sight line from the south. Let the cliff grow up behind the traveller,
  // but cut down its opposite lip, including the wall in front of the item.
  function headroom(x, z) {
    let limit = 4.2;
    for (let i = floor(x) - 1; i <= floor(x) + 2; ++i) {
      const side = smooth(abs(x - i), 0.54, 1.08);
      for (let j = round(z); j >= floor(z) - 3; --j) {
        if (!solid(i, j) && solid(i, j + 1)) {
          limit = min(limit, max(0.44, z - j) + side * 3.1 + max(0, j - z) * 8);
          break;
        }
      }
    }
    return limit;
  }
  function crest(x, z) {
    const h =
      1.91 + 0.38 * sin(x * 0.91 + z * 0.32) + 0.62 * noise(x, z * 0.64) + 0.34 * noise(x * 2.2, z * 1.8);
    return min(h, headroom(x, z));
  }
  const perimeter = (x, z) => max(-x, -z, x - width + 1, z - height + 1);
  const rockLight = (x, z) => 1 - 0.93 * smooth(perimeter(x, z), -0.1, 2.5);

  // Build a single crumpled roof and expose its cross-section only against
  // open ground. Boundary vertices carry the entire stack of schist layers,
  // so bedding and thin pinching seams continue around convex and inset turns.
  const roof = new Map(),
    crowns = [],
    scale = 3;
  function column(i, j) {
    const key = i + 256 * j;
    if (roof.has(key)) return roof.get(key);
    const x = i / scale - 0.5,
      z = j / scale - 0.5;
    let nx = 0,
      nz = 0,
      count = 0;
    for (const u of [-1, 1])
      for (const v of [-1, 1]) {
        if (!wall(round(x + 0.01 * u), round(z + 0.01 * v))) {
          nx += u;
          nz += v;
          ++count;
        }
      }
    if (count === 2) {
      nx *= 0.5;
      nz *= 0.5;
    }
    const outer = smooth(perimeter(x, z), 1, 3.2);
    const wiggle = 0.049 + 0.055 * outer;
    const dx = rand(-wiggle, wiggle),
      dz = rand(-wiggle, wiggle);
    const bend = noise(x * 1.6, z * 1.6),
      fold = noise(x * 0.76, z * 0.95);
    const corner = count === 3 ? 0.039 : count === 1 ? -0.091 : 0;
    const inset = 0.173 + corner + 0.068 * bend;
    const X = x + dx - inset * nx,
      Z = z + dz - inset * nz;
    const h = crest(X, Z),
      l = rockLight(X, Z);
    const hue = tint(0x261e43)
      .clone()
      .lerp(tint(0x766496), 0.41 + fold);
    const top = [[X, h, Z], hue, l * (0.69 + 0.72 * bend + 0.26 * fold)];
    const profile = [];
    if (count) {
      const light = 0.83 + 0.53 * bend + 0.54 * fold;
      const add = (t, w, c, value) => {
        const o = w - corner + 0.14 * bend;
        profile.push([[x + dx * 0.54 + o * nx, t, z + dz * 0.54 + o * nz], c, value * light]);
      };
      add(-0.115, 0.075, ink, 0.45);
      const planes = [
        [0.19 + 0.11 * fold, 0x544785, 0.04],
        [0.43 + 0.15 * fold + 0.093 * bend, 0x764c7a, -0.012],
        [0.68 + 0.09 * fold - 0.077 * bend, 0x615391, -0.073],
        [0.89 + 0.04 * bend, 0x87759a, -0.118],
      ];
      for (const [t, c, offset] of planes) {
        const w = offset + 0.077 * sin(2.43 * x + z * 1.6 + t * 8) + 0.036 * cos(4 * z - 3 * x);
        add(h * (t - 0.084), w - 0.02, c, 0.88);
        add(h * (t - 0.026), w + 0.027, c, 0.88);
        add(h * t, w + 0.012, lilac, 1.16 + 0.54 * bend);
        add(h * (t + 0.02), w - 0.055, ink, 0.48);
      }
      profile.push(top);
    }
    const v = { top, profile };
    roof.set(key, v);
    return v;
  }
  function face(x, z, a, b) {
    const A = a.profile,
      B = b.profile;
    const ore = noise(0.63 * x + 6, 0.84 * z);
    for (let i = 0; i < A.length - 1; ++i) {
      const metal = (i === 6 && ore > 0.12) || (i === 10 && ore < -0.198);
      if (metal) {
        cell(x, z, 12);
        const c = i === 6 ? pyrite : 0x71bac9;
        quad(
          point(A[i][0], c, 0.57),
          point(A[i + 1][0], i === 6 ? gilt : 0xbde9e4),
          point(B[i + 1][0], c, 1.43),
          point(B[i][0], c, 0.72),
        );
        cell(x, z);
      } else {
        quad(shared(A[i]), shared(A[i + 1]), shared(B[i + 1]), shared(B[i]));
      }
    }
  }
  for (let z = -3; z < height + 3; ++z)
    for (let x = -3; x < width + 3; ++x) {
      if (!wall(x, z)) continue;
      cell(x, z);
      for (let i = 0; i < scale; ++i)
        for (let j = 0; j < scale; ++j) {
          const u = x * scale + i,
            v = z * scale + j;
          const a = column(u, v),
            b = column(u + 1, v),
            c = column(u + 1, v + 1),
            d = column(u, v + 1);
          const top = [a, d, c, b].map((p) => shared(p.top));
          quad(...top);
          if (perimeter(x, z) <= 1) crowns.push([batch.pos, top]);
          if (!j && !wall(x, z - 1)) face(x, z, a, b);
          if (i === scale - 1 && !wall(x + 1, z)) face(x, z, b, c);
          if (j === scale - 1 && !wall(x, z + 1)) face(x, z, c, d);
          if (!i && !wall(x - 1, z)) face(x, z, d, a);
        }
    }

  // Split schist into canting blades, with a bevel, a thin sunlit edge
  // and occasional strands of pyrite left in the fresh fracture surface.
  const gardens = [...quartz, ...honey];
  function outcrop(x, z, w, d, h, y, turn, shade) {
    const n = h > 0.49 ? 3 : 2,
      lean = rand(-0.29, 0.1);
    const body = tint(pick(shelves)).clone().multiplyScalar(shade);
    const ca = cos(turn),
      sa = sin(turn);
    const cut = noise(2 * x, 2 * z);
    const shape = [
      [-1, -0.17],
      [-0.59 + cut, -0.87],
      [0.47 + cut * 0.53, -0.88],
      [1, -0.41 - cut * 0.43],
      [0.86, 0.36 + cut],
      [0.36 - cut, 0.87],
      [-0.82, 0.63 - cut * 0.56],
    ];
    const foot = tint(ink).clone().multiplyScalar(shade);
    const edge = tint(lilac).clone().multiplyScalar(shade);
    // Follow one oblique fracture through the stack. Leave the top plane
    // intact under the pyrite, wearing down the exposed bevel below it.
    const mineral = tint(cut > 0 ? 0xcf887b : 0x7197ba)
      .clone()
      .multiplyScalar(shade);
    // Keep the original silhouette around the ladder rims and the pickup.
    const strength = reserved(x, z, hypot(w, d)) ? 0 : smooth(w, 0.39, 0.68) * smooth(h, 0.41, 0.72);
    for (let j = 0; j < n; ++j) {
      const t = j / n,
        size = 1 - (0.48 + cut * 0.57) * t,
        offset = (0.29 + cut * 0.61) * t;
      function local(u, v, b) {
        const U = w * (size * u + offset),
          V = d * (size * v - 0.23 * t + cut * u);
        return [x + ca * U - sa * V, y + h * (b / n + t + lean * u - 0.134 * v), z + sa * U + ca * V];
      }
      const light = rand(0.72, 1.33);
      let prev;
      for (const [b, r, c, l] of [
        [j === 0 ? -1.32 : -0.56, 0.84, foot, 0.55],
        [0.62, 1, body, 0.77],
        [0.9, 0.95, edge, 0.76],
        [1, 0.8, body, 1.09],
      ]) {
        const k = batch.pos.length / 3;
        for (const [u, v] of shape) {
          const seam = strength * smooth(0.83 - abs(u + 0.49 * v + cut - 0.47 * t), 0, 0.76);
          const wear = seam * (b === 0.9 ? 1 : b === 0.62 ? 0.44 : 0);
          const radius = r - 0.12 * wear;
          const vein = b === 1 ? 0.34 * seam : 0.78 * wear;
          const pigment = vein ? c.clone().lerp(mineral, vein) : c;
          point(
            local(u * radius, v * radius, b - 0.24 * wear),
            pigment,
            l * light * (1 + 0.25 * u + 0.17 * v + 0.27 * wear),
          );
        }
        if (prev !== undefined) join(prev, k, shape.length);
        prev = k;
      }
      cap(prev, point(local(0, 0, 1), body, light * 0.9), shape.length);
      if (j === n - 1 && random() < 0.19 && shade > 0.42) {
        cell(x, z, 12);
        const ore = pick([0xffb452, 0xe49256, 0x9375ca, 0x7da8cb]);
        const tilt = rand(-0.39, 0.46);
        for (let i = 0; i <= 5; ++i) {
          const u = i * 0.23 - 0.575,
            v = tilt * u + rand(-0.16, 0.16);
          const r = i === 0 || i === 5 ? 0.005 : rand(0.019, 0.057);
          const k = point(local(u, v - r, 1.042), ore, 0.46);
          point(local(u, v + r, 1.042), ore, 1.27);
          if (i) quad(k - 2, k - 1, k + 1, k);
        }
        cell(x, z);
      }
    }
  }
  for (let z = -1; z <= height; ++z)
    for (let x = -1; x <= width; ++x) {
      if (!wall(x, z)) continue;
      cell(x, z);
      const steep = !wall(x, z + 1),
        side = +!wall(x + 1, z) - +!wall(x - 1, z);
      const nearGarden = gardens.some(([u, v, s]) => hypot(u - x, v - z) < 0.57 + s * 0.42);
      if (!nearGarden && random() < 0.55 && wall(x, z - 1) && headroom(x, z - 0.61) > 1.17) {
        const u = x + rand(-0.14, 0.14),
          v = z + rand(-0.14, 0.14);
        const h = crest(u, v),
          r = rand(0.7, 1.32);
        const flank = !wall(x + 1, z) || !wall(x - 1, z);
        outcrop(
          u,
          v,
          flank ? 0.71 : r,
          flank || steep ? 0.38 : r * 0.44,
          min(0.58 * h, rand(0.45, 1.16)),
          h * 0.75,
          flank ? rand(1.19, 1.69) : rand(-0.55, 0.13),
          rockLight(u, v) * 0.8,
        );
      }
      if (steep && random() < 0.7) {
        const h = min(crest(x, z + 0.28), rand(0.56, 1.49));
        outcrop(x + rand(-0.16, 0.16), z + 0.38, rand(0.39, 0.78), 0.37, h, -0.09, rand(-0.27, 0.17), 1);
      } else if (side && random() < 0.53 && wall(x, z - 1)) {
        const h = min(crest(x + 0.19 * side, z), rand(0.47, 1.26));
        outcrop(x + 0.34 * side, z, 0.54, 0.33, h, -0.055, rand(1.29, 1.83), 0.94);
      }
    }
  // Roll back the overhanging edges along the foreground cut. Stop before
  // placing individual stones and crystal beds, which keep rigid silhouettes.
  for (const { kind, pos } of patches.values()) {
    if (kind === 6) continue;
    for (let i = 0; i < pos.length; i += 3) {
      const limit = headroom(pos[i], pos[i + 2]),
        delta = pos[i + 1] - 0.71 * limit;
      if (delta > 0) pos[i + 1] = limit * (1 - 0.29 * exp(-delta / (0.29 * limit)));
    }
  }

  // Separate, solid 202/203 boulders, including the two chokes in the
  // eastbound passage. A low spill of chips joins them to the surrounding dust.
  for (let z = 0; z < height; ++z)
    for (let x = 0; x < width; ++x) {
      if (!rubble(x, z)) continue;
      cell(x, z);
      const h = tile(x, z) === 0x202 ? 0.71 : 0.51;
      const a = rand(-0.78, 0.61);
      slab(x, -0.058, z, 0.49, h, 0.415, a, dusk, 0x846785, -0.22, 8);
      slab(x - 0.085, h * 0.49, z - 0.023, 0.34, h * 0.39, 0.29, a, iris, 0xad8c9f, -0.19);
      for (let i = 0; i < 9; ++i) {
        const t = rand(0, tau),
          r = rand(0.052, 0.17);
        slab(
          x + 0.401 * cos(t),
          0.002,
          z + 0.36 * sin(t),
          r,
          r * 0.68,
          r * 0.71,
          t,
          iris,
          pick(shelves),
          0,
          6,
        );
      }
    }

  // Hexagonal prisms with independent facet normals, a dark inclusion at
  // the root and a narrow, bright catch just below the oblique termination.
  function crystal(x, y, z, r, h, dx, dz, warm) {
    const base = warm ? 0xa63c1e : 0x21456e;
    const core = warm ? 0xff8d29 : 0x20adb5;
    const tip = warm ? cream : 0xbafffa;
    const a = rand(0, tau);
    const apex = [x + dx * 1.13 + r * 0.29, y + h, z + dz * 1.14];
    function side(i, t, f) {
      const u = a + (i * tau) / 6;
      return [x + dx * t + r * f * cos(u), y + h * t + 0.28 * r * cos(u) * t, z + dz * t + r * f * sin(u)];
    }
    for (let i = 0; i < 6; ++i) {
      const l = rand(0.52, 1.27);
      const k = point(side(i, 0, 0.84), base, 0.55);
      point(side(i + 1, 0, 0.84), base, 0.7);
      point(side(i, 0.61, 1), core, l * 0.56);
      point(side(i + 1, 0.61, 1), core, l);
      point(side(i, 0.78, 0.93), core, 1.3 * l);
      point(side(i + 1, 0.78, 0.93), tip, 0.85 * l);
      quad(k, k + 2, k + 3, k + 1);
      quad(k + 2, k + 4, k + 5, k + 3);
      batch.ix.push(k + 4, point(apex, tip, 1.42), k + 5);
    }
  }
  for (const [beds, warm] of [
    [quartz, false],
    [honey, true],
  ]) {
    for (const [x, z, size] of beds) {
      const clearance = 1.32 * min(headroom(x, z), headroom(x - 0.2, z), headroom(x + 0.2, z));
      const s = min(size, 0.39 * clearance);
      const y = min(crest(x, z) - 0.086 * s, clearance - 1.22 * s);
      cell(x, z);
      const ore = s > 0.94 ? (warm ? 0xe48b54 : 0x53b1c5) : null;
      slab(x, y - 0.5 * s, z, 0.59 * s, 0.71 * s, 0.42 * s, -0.2, dusk, warm ? plum : iris, -0.04, 7, ore);
      cell(x, z, 12);
      for (let i = 0; i < 10; ++i) {
        const a = i * 2.4,
          r = 0.114 * s * Math.sqrt(i);
        const h = s * (i ? rand(0.58, 1.01) * (1 - 0.042 * i) : 1.21);
        const u = cos(a) * r,
          v = sin(a) * r * 0.77;
        crystal(x + u, y, z + v, rand(0.084, 0.156) * s, h, 0.05 * s + u * 0.7, v * 0.94, warm);
      }
    }
  }

  // A tapered stroke with a narrow light-facing edge. The polygonal fissures
  // join across tile borders, but change course inside each brittle plate.
  function stroke(a, b, w, v, y, c, edge) {
    const dx = b[0] - a[0],
      dz = b[1] - a[1],
      len = hypot(dx, dz);
    if (len < 0.006) return;
    const u = -dz / len,
      t = dx / len;
    const p = (q, r, color) => point([q[0] + u * r, y, q[1] + t * r], color);
    const k = p(a, -w, c);
    p(a, w, c);
    p(b, v, c);
    p(b, -v, c);
    quad(k, k + 1, k + 2, k + 3);
    if (edge) {
      const j = p(a, w, edge);
      p(a, 1.69 * w, edge);
      p(b, 1.69 * v, edge);
      p(b, v, edge);
      quad(j, j + 1, j + 2, j + 3);
    }
  }
  function cracks(x, z) {
    const start = [x + rand(-0.25, 0.25), z + rand(-0.25, 0.25)];
    const sides = [
      [1, 0],
      [0, 1],
      [-1, 0],
      [0, -1],
    ];
    for (const [u, v] of sides) {
      const next = cracked(x + u, z + v);
      if (noise(7 * x + 3.5 * u, 7 * z + 3.5 * v) < -0.21) continue;
      const w = next ? 0.5 : rand(0.34, 0.47);
      const shift = noise((x + 0.5 * u) * 4, (z + 0.5 * v) * 4) * 0.86;
      const end = [x + w * u + abs(v) * shift, z + w * v + abs(u) * shift];
      const bend = [
        lerp(start[0], end[0], 0.57) + rand(-0.084, 0.084),
        lerp(start[1], end[1], 0.52) + rand(-0.071, 0.071),
      ];
      stroke(start, bend, 0.055, 0.028, 0.008, 0x2c1834, 0xffcf93);
      stroke(bend, end, 0.029, next ? 0.018 : 0.002, 0.008, 0x38233b, 0xf2c6ad);
      if (random() < 0.62) stroke(bend, [end[0] + v * 0.23, end[1] - u * 0.23], 0.021, 0.003, 0.009, plum);
    }
  }
  for (let z = 0; z < height; ++z)
    for (let x = 0; x < width; ++x) {
      if (wall(x, z) || rubble(x, z) || shaft(x, z)) continue;
      if (cracked(x, z)) {
        cell(x, z);
        cracks(x, z);
      }
      for (let j = 0; j < 7; ++j) {
        const u = x + rand(-0.5, 0.5),
          v = z + rand(-0.5, 0.5);
        if (reserved(u, v) || (abs(u - 9) < 0.57 && abs(v - 9.5) < 1.44)) continue;
        const d = shore(u, v);
        if (d > 0.36 && random() > 0.27) continue;
        const body = d < 0.31 ? pick(shelves) : pick([0xb86d53, 0xedba83, 0xd59a75]);
        const n = d < 0.31 ? 4 : 2;
        cell(u, v);
        for (let i = 0; i < n; ++i) {
          const r = (i === 0 ? 1 : 0.44) * (d < 0.31 ? rand(0.055, 0.183) : rand(0.029, 0.084));
          const a = u + rand(-0.15, 0.15),
            b = v + rand(-0.13, 0.13);
          const c = i && random() < 0.2 ? gilt : body;
          slab(
            a,
            0.002,
            b,
            r,
            r * (d < 0.31 && shore(a, b) < 0.29 ? 0.5 : 0.16),
            r * rand(0.4, 0.77),
            rand(-0.85, 0.53),
            body,
            c,
            0,
            5,
          );
        }
      }
    }
  // Interrupted herringbone ridges skim the churned clay. Keep the actual
  // slope flush with the hero's soles and the flanking rock off the bike lane.
  cell(9, 10);
  for (let i = 0; i < 14; ++i) {
    const z = 8.57 + i * 0.146;
    for (const side of [-1, 1]) {
      stroke(
        [9 + side * rand(0.025, 0.12), z],
        [9 + side * rand(0.32, 0.44), z + 0.095],
        0.024,
        0.012,
        0.007,
        0x763d37,
        0xf6ad58,
      );
    }
  }
  for (const side of [-1, 1]) {
    for (let j = 0; j < 9; ++j) {
      const z = 8.54 + j * 0.251,
        v = rand(0.12, 0.21);
      slab(9 + side * 0.5, 0.005, z, v, rand(0.11, 0.28), 0.221, 0.11, dusk, 0xcb8665, -0.06);
    }
  }

  // Turned cedar, bronze shoes, and the lamp cage share a lathed profile.
  // Horizontal members have their axis along x, and rails can rake into a well.
  function turned(x, y, z, r, sections, across = false, rake = 0, n = 8) {
    let prev;
    for (const [h, s, c] of sections) {
      const k = batch.pos.length / 3;
      for (let i = 0; i < n; ++i) {
        const a = (i * tau) / n,
          u = r * s * cos(a),
          v = r * s * sin(a);
        const p = across ? [x + h, y - u, z + v] : [x + u, y + h, z + v + h * rake];
        point(p, c, 0.93 - 0.19 * cos(a) + 0.09 * sin(a * 3));
      }
      if (prev !== undefined) join(prev, k, n);
      prev = k;
    }
    const [h, , c] = sections.at(-1);
    cap(prev, point(across ? [x + h, y, z] : [x, y + h, z + h * rake], c, 1.12), n);
  }
  function well(x, z) {
    const n = 4 * step,
      lip = [];
    // Reuse the exact perimeter of the painted floor, including jitter. The
    // opening changes from square to round entirely within the ground pass.
    cell(x, z, 6);
    const edge = [];
    for (let i = 0; i < n; ++i) {
      const j = i % step;
      const [u, v] = [
        [step, j],
        [step - j, step],
        [0, step - j],
        [j, 0],
      ][floor(i / step)];
      const id = ground(x * step + u, z * step + v);
      const a = Math.atan2(batch.pos[id * 3 + 2] - z, batch.pos[id * 3] - x);
      const p = (w, h) => [x + w * cos(a), h, z + w * sin(a)];
      const outer = p(0.464, 0);
      edge.push([id, point(outer, dust(outer[0], outer[2]), 0.72)]);
      lip.push([
        outer,
        p(0.435, 0.079 + rand(-0.016, 0.016)),
        p(0.381, 0.048),
        p(0.38, -0.21),
        p(0.358, -0.87),
      ]);
    }
    for (let i = 0; i < n; ++i) {
      const a = edge[i],
        b = edge[(i + 1) % n];
      quad(a[0], a[1], b[1], b[0]);
    }
    cell(x, z);
    for (let i = 0; i < n; ++i) {
      const a = lip[i],
        b = lip[(i + 1) % n];
      const c = pick([0xe5a055, 0xc29b88, 0xb28a86, 0xb67d68]);
      const colors = [plum, c, 0xffc786, ink, 0x0d0a20];
      let k;
      for (let j = 0; j < a.length; ++j) {
        const t = point(a[j], colors[j], j === 2 ? 0.71 : 0.77);
        point(b[j], colors[j], j === 2 ? 0.91 : 1.13);
        if (j) quad(k, t, t + 1, k + 1);
        k = t;
      }
      batch.ix.push(k, point([x, -0.92, z], 0x07051a), k + 1);
    }
  }
  function ladder({ x, z, to }) {
    const up = to === "24.7";
    const base = up ? -0.01 : -0.72,
      top = up ? 1.56 : 0.39;
    const back = up ? z - 0.32 : z - 0.115,
      rake = up ? -0.041 : -0.31;
    const half = up ? 0.322 : 0.258,
      r = up ? 0.072 : 0.058;
    cell(x, z);
    if (!up) well(x, z);
    for (const side of [-1, 1]) {
      const X = x + side * half;
      if (up) slab(X, 0.003, back, 0.14, 0.145, 0.135, 0.21, dusk, 0xbe8663);
      turned(
        X,
        0,
        back,
        r,
        [
          [base, 1, ink],
          [base + 0.17, 1.05, cedar],
          [top - 0.17, 0.97, resin],
          [top, 1, 0xf9ab53],
        ],
        false,
        rake,
      );
      for (const h of [top - 0.075, up ? 0.18 : 0.085]) {
        turned(
          X,
          h,
          back + h * rake,
          r,
          [
            [-0.072, 1, ink],
            [-0.058, 1.25, ink],
            [0.049, 1.25, 0x733827],
            [0.056, 1.13, pyrite],
          ],
          false,
          rake,
        );
        cell(x, z, 12);
        for (const t of [-0.044, 0.025]) {
          const Y = h + t;
          turned(
            X,
            Y,
            back + Y * rake,
            r,
            [
              [0, 1.27, pyrite],
              [0.016, 1.28, gilt],
            ],
            false,
            rake,
          );
        }
        cell(x, z);
      }
    }
    const levels = up ? [0.112, 0.422, 0.732, 1.042, 1.365] : [-0.604, -0.386, -0.168, 0.05, 0.26];
    for (const h of levels) {
      const Z = back + h * rake + 0.044,
        w = half + 0.07;
      const c = h < -0.24 ? plum : resin;
      turned(
        x,
        h,
        Z,
        up ? 0.046 : 0.055,
        [
          [-w, 0.76, cedar],
          [-w + 0.017, 1, c],
          [-0.6 * half, 1, c],
          [0.38 * half, 0.91, h < -0.24 ? cedar : 0xffbb68],
          [w - 0.02, 1, c],
          [w, 0.78, cedar],
        ],
        true,
      );
      for (const side of [-1, 1]) {
        const X = x + side * half;
        slab(X, h - 0.02, Z + 0.047, 0.022, 0.039, 0.022, 0, ink, gilt, 0, 6);
      }
    }
    if (up) {
      // Hooded amber lantern on the taller stiles. A light pool is painted
      // into the clay below it, independent of the field shadow map.
      const X = x + half,
        Y = top - 0.05,
        Z = back + top * rake + 0.052;
      const glow = tint(cream).clone().multiplyScalar(2.25);
      turned(X, Y, Z, 0.124, [
        [-0.02, 0.7, ink],
        [0.025, 1.17, plum],
        [0.052, 1.1, pyrite],
        [0.064, 0.82, resin],
        [0.113, 0.89, glow],
        [0.244, 0.76, glow],
        [0.26, 1.17, cedar],
        [0.292, 1.04, ink],
        [0.347, 0.5, plum],
        [0.36, 0.21, gilt],
      ]);
      for (let i = 0; i < 4; ++i) {
        const a = ((i + 0.5) * PI) / 2;
        turned(
          X + 0.098 * cos(a),
          Y,
          Z + 0.098 * sin(a),
          0.013,
          [
            [0.051, 1, ink],
            [0.26, 1, pyrite],
          ],
          false,
          0,
          5,
        );
      }
    }
  }
  for (const w of warps) ladder(w);

  // Small colonies of cup fungi at damp joints. Pale gills roll around the
  // lip into a tangerine cup. The surrounding fronds catch blue mineral light.
  function cup(x, z, s, turn) {
    let prev;
    for (const [t, r, c] of [
      [-0.1, 0.18, 0x824355],
      [0.27, 0.14, cream],
      [0.53, 0.1, 0xffb051],
      [0.61, 0.31, gilt],
      [0.81, 0.39, cream],
      [0.87, 0.36, 0xffb631],
      [0.76, 0.23, 0xec531f],
    ]) {
      const k = batch.pos.length / 3;
      for (let i = 0; i < 8; ++i) {
        const a = (i * tau) / 8,
          wave = cos(turn + a * 3);
        const u = r * cos(a),
          v = r * sin(a);
        point(
          [x + s * (u + 0.11 * t * cos(turn)), s * (t + r * (0.11 * wave - 0.27 * sin(a))), z + s * v],
          c,
          0.91 + 0.19 * wave + 0.18 * t,
        );
      }
      if (prev !== undefined) join(prev, k, 8);
      prev = k;
    }
    cap(prev, point([x + 0.08 * s * cos(turn), 0.7 * s, z], 0xaf3225), 8);
  }
  function fronds(x, z, h) {
    const phase = rand(0, tau);
    for (let j = 0; j < 9; ++j) {
      const a = phase + j * 2.4,
        u = cos(a),
        v = sin(a);
      const r = h * rand(0.45, 1.01),
        tilt = r * rand(0.31, 0.9);
      const leaf = (l, b, t, c) =>
        point([x + u * l * r - v * b * r, 0.02 + tilt * t, z + v * l * r + u * b * r], c);
      const k = leaf(0, 0, 0, 0x102f47);
      leaf(0.51, -0.17, 0.58, 0x147761);
      leaf(0.46, 0, 0.81, 0x61b78f);
      leaf(0.52, 0.17, 0.56, 0x23606a);
      leaf(1, 0, 0.87, pick([0xa1e3a4, 0x5ac9a9, 0x70bf74]));
      batch.ix.push(k, k + 2, k + 1, k, k + 3, k + 2, k + 1, k + 2, k + 4, k + 2, k + 3, k + 4);
    }
  }
  for (const [x, z, s] of seeps) {
    cell(x, z);
    for (let i = 0; i < 5; ++i) {
      const a = 2.4 * i,
        u = x + 0.183 * s * cos(a),
        v = z + 0.14 * s * sin(a);
      slab(u, -0.02, v, 0.2 * s, 0.106 * s, 0.15 * s, a, 0x213552, 0x24726a, 0, 6);
      fronds(u, v, rand(0.17, 0.27) * s);
    }
    cup(x, z, 0.54 * s, rand(0, tau));
    cup(x - 0.19 * s, z + 0.083 * s, 0.34 * s, 3);
    cup(x + 0.17 * s, z + 0.12 * s, 0.26 * s, 1);
  }

  // Mica plates break out across the crown. Intersect the vein with the
  // actual roof triangles so it rises and falls over the chisel marks.
  function mica(a, b, c) {
    const [x, y, z] = a;
    if (y < 0.38 || perimeter(x, z) > 0.9 || noise(x * 0.8, z * 0.83) < -0.19) return;
    const field = ([u, , v]) => sin(0.84 * u + 1.27 * v + 1.33 * noise(1.2 * u, 1.37 * v));
    const cut = [];
    function intersect(p, q) {
      const f = field(p),
        g = field(q);
      if (f < 0 !== g < 0) cut.push(p.map((v, i) => lerp(v, q[i], f / (f - g))));
    }
    intersect(a, b);
    intersect(b, c);
    intersect(c, a);
    if (cut.length === 2) {
      const [p, q] = cut;
      const across = new T.Vector3().subVectors(new T.Vector3(...q), new T.Vector3(...p));
      if (across.length() > 0.026) {
        const normal = T.Triangle.getNormal(
          new T.Vector3(...a),
          new T.Vector3(...b),
          new T.Vector3(...c),
          new T.Vector3(),
        );
        const w = 0.016 + 0.025 * noise(x * 3.6, z * 3.1);
        across.cross(normal).setLength(w);
        const ore = sin(x * 0.69 + z * 0.71) > 0.31 ? 0x5989be : 0xc97d44;
        cell(x, z, 12);
        const side = ([X, Y, Z], s, l) =>
          point([X + s * across.x, Y + 0.012 + s * across.y, Z + s * across.z], ore, l);
        quad(side(p, -1, 0.53), side(p, 1, 1.41), side(q, 1, 0.98), side(q, -1, 0.48));
      }
    }
    if (random() > 0.12) return;
    cell(x, z);
    const body = pick([0x675983, 0x523d76, 0x935f86, 0x936a74]);
    for (let i = 0; i < 3; ++i) {
      const t = rand(0.12, 0.8),
        u = rand(0.09, 1 - t);
      const [X, Y, Z] = a.map((v, j) => v * (1 - t - u) + t * b[j] + u * c[j]);
      const r = i ? rand(0.029, 0.079) : rand(0.077, 0.176);
      const hue = i === 2 && random() < 0.31 ? pyrite : body;
      const k = point([X - r, Y - 0.018, Z + 0.41 * r], dusk, 0.74);
      point([X - 0.32 * r, Y + 0.32 * r, Z + 0.34 * r], hue);
      point([X + 0.83 * r, Y + 0.01, Z - 0.58 * r], body);
      point([X - 0.41 * r, Y + 0.06 * r, Z - 0.26 * r], iris);
      quad(k, k + 1, k + 2, k + 3);
    }
  }
  for (const [pos, indices] of crowns) {
    const [a, b, c, d] = indices.map((i) => pos.slice(i * 3, i * 3 + 3));
    mica(a, b, c);
    mica(a, c, d);
  }

  for (const { kind, pos, rgb, ix } of patches.values()) {
    if (!ix.length) continue;
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
    g.setIndex(ix);
    g.computeVertexNormals();
    const mesh = new T.Mesh(g, kind === 12 ? vitreous : stone);
    mesh.name = kind === 6 ? "Ochre and clay" : kind === 12 ? "Granite • mineral veins" : "Violet schist";
    mesh.userData.fieldMaterial = kind;
    mesh.receiveShadow = true;
    mesh.castShadow = kind !== 6;
    root.add(mesh);
  }
}
