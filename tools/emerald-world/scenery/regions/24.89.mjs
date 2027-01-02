// Magma Hideout · 3F, first chamber
export const name = "Magma Hideout 3F 1R";
export const indoor = true;
// Grunt9 and Grunt16 share FLAG_HIDE_MAGMA_HIDEOUT_GRUNTS. Graphic 59
// (the Nugget on the west spur) stays entirely in the live prop stream.
export const actors = { 1: 2, 2: 7 };

export default function sentryLadders({ T, root, map, random }) {
  const { abs, cos, exp, floor, hypot, max, min, PI, round, sin, sqrt } = Math;
  const { smoothstep: smooth, lerp } = T.MathUtils;
  const { width, height, tile, solid } = map;
  const tau = PI * 2,
    clamp = (t) => min(1, max(0, t));
  const range = (a, b) => lerp(a, b, random()),
    jitter = (r) => range(-r, r);
  const pick = (a) => a[floor(random() * a.length)];
  const palette = new Map();
  function paint(c) {
    if (c.isColor) return c;
    if (!palette.has(c)) palette.set(c, new T.Color(c));
    return palette.get(c);
  }
  const mix = (a, b, t) => paint(a).clone().lerp(paint(b), clamp(t));
  const iron = 0x353045,
    steel = 0x655967,
    black = 0x1a1327,
    bronze = 0xab5534;
  const wine = 0x792138,
    red = 0xc92c29,
    scarlet = 0xec4c2b,
    gold = 0xf5a139;
  const bone = 0xf6d59a,
    ember = 0xff7521,
    light = 0xffed93;
  const positions = [],
    pigment = [],
    triangles = [];
  function point(x, y, z, c, k = 1) {
    const tint = paint(c);
    pigment.push(tint.r * k, tint.g * k, tint.b * k);
    return positions.push(x, y, z) / 3 - 1;
  }
  function quad(a, b, c, d) {
    triangles.push(a, b, c, a, c, d);
  }
  function stitch(a, b, n, loop = true) {
    for (let i = 0; i < (loop ? n : n - 1); ++i) {
      const j = (i + 1) % n;
      quad(a + i, b + i, b + j, a + j);
    }
  }
  function lid(first, n, center, flip = false) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      if (flip) triangles.push(first + i, first + j, center);
      else triangles.push(first + i, center, first + j);
    }
  }

  // Loft a cable, casting or pipe around a transported cross section.
  // Nodes can change gauge and alloy at a flange or bend.
  function pipe(nodes, r, c, n = 8, loop = false) {
    const p = nodes.map(([x, y, z]) => new T.Vector3(x, y, z)),
      m = p.length;
    let u = new T.Vector3(1, 0, 0);
    const first = positions.length / 3;
    for (let i = 0; i < m; i++) {
      const next = p[i + 1] ?? p[loop ? 0 : i],
        prev = p[i - 1] ?? p[loop ? m - 1 : i];
      const axis = next.clone().sub(prev).normalize();
      if (abs(axis.dot(u)) > 0.97) u.set(0, abs(axis.y) < 0.9 ? 1 : 0, abs(axis.y) < 0.9 ? 0 : 1);
      const v = u.cross(axis).normalize();
      u = axis.clone().cross(v);
      const [x, y, z, R = r, tint = c] = nodes[i];
      const row = positions.length / 3;
      for (let j = 0; j < n; j++) {
        const a = (tau * j) / n,
          h = R * cos(a),
          k = R * sin(a);
        point(
          x + u.x * h + v.x * k,
          y + u.y * h + v.y * k,
          z + u.z * h + v.z * k,
          tint,
          0.91 + 0.09 * cos(a * 2),
        );
      }
      if (i) stitch(row - n, row, n);
    }
    if (loop) stitch(first + (m - 1) * n, first, n);
    else {
      lid(first, n, point(...p[0].toArray(), nodes[0][4] ?? c, 0.66), true);
      lid(first + (m - 1) * n, n, point(...p[m - 1].toArray(), nodes[m - 1][4] ?? c));
    }
  }
  // Enamelled, bevelled castings with clipped corners and a painted reveal.
  function casting(x, y, z, w, h, d, c, cut = min(w, d) * 0.16, yaw = 0, pitch = 0) {
    const a = w * 0.5,
      b = d * 0.5,
      e = min(cut * 0.65, h * 0.21, 0.048);
    const hull = [
      [-a + cut, -b],
      [a - cut, -b],
      [a, -b + cut],
      [a, b - cut],
      [a - cut, b],
      [-a + cut, b],
      [-a, b - cut],
      [-a, -b + cut],
    ];
    const first = positions.length / 3;
    for (const [dy, inset, value] of [
      [-h * 0.5, e, 0.46],
      [-h * 0.5 + e, 0, 0.72],
      [h * 0.5 - e, 0, 0.94],
      [h * 0.5, e, 1.14],
    ]) {
      const row = positions.length / 3;
      for (const [u, v] of hull) {
        const X = u * (1 - inset / a),
          Z = v * (1 - inset / b);
        const Y = dy * cos(pitch) - Z * sin(pitch),
          D = Z * cos(pitch) + dy * sin(pitch);
        point(x + X * cos(yaw) + D * sin(yaw), y + Y, z + D * cos(yaw) - X * sin(yaw), c, value);
      }
      if (row > first) stitch(row - 8, row, 8);
    }
    for (const sign of [-1, 1]) {
      const t = h * sign * 0.5;
      lid(
        first + (sign > 0 ? 24 : 0),
        8,
        point(
          x + t * sin(pitch) * sin(yaw),
          y + t * cos(pitch),
          z + t * sin(pitch) * cos(yaw),
          c,
          sign > 0 ? 1 : 0.48,
        ),
        sign < 0,
      );
    }
  }
  function ring(x, y, z, r, t, c, n = 18) {
    pipe(
      Array.from({ length: n }, (_, i) => [x + r * cos((i * tau) / n), y, z + r * sin((i * tau) / n)]),
      t,
      c,
      6,
      true,
    );
  }
  function stud(x, y, z, r, c) {
    pipe(
      [
        [x, y - r * 0.63, z, r],
        [x, y, z, r],
        [x, y + r * 0.28, z, r * 0.72],
      ],
      r,
      c,
      6,
    );
  }

  const meltIDs = new Set([
    0x2bd, 0x333, 0x32a, 0x32b, 0x32c, 0x31e, 0x332, 0x334, 0x33a, 0x33b, 0x33c, 0x346, 0x289, 0x215, 0x213,
    0x21d,
  ]);
  const molten = (x, z) => meltIDs.has(tile(x, z));
  const doors = map.warps.filter((p) => tile(p.x, p.z) === 0x25e);
  const exit = map.warps.find((p) => tile(p.x, p.z) === 0x208);
  const ladders = [],
    cabinets = [],
    drives = [];
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      const id = tile(x, z);
      if (id === 0x2af && tile(x, z - 1) !== id) ladders.push([x, z + 0.5]);
      if (id === 0x384) cabinets.push([x + 0.5, z + 1]);
      if (id === 0x382) drives.push([x + 0.5, z + 1]);
    }
  const machines = [...cabinets, ...drives];
  // The back of each arch is one cell north of the transition. The two
  // small 256 tiles have different collision bits on this cartridge.
  function inDoor(x, z) {
    return doors.some((d) => x === d.x && z === d.z - 1);
  }
  function onFloor(x, z) {
    return !solid(x, z) || inDoor(x, z) || (x === exit.x && z === exit.z + 1);
  }
  function distance(x, z, u, v, r = 0.5) {
    const a = max(0, abs(x - u) - r),
      b = max(0, abs(z - v) - r);
    return sqrt(a * a + b * b);
  }
  // The cutaway gets progressively lower in front of every passable cell.
  // In particular the two sentries must see all the way along rows 7 and 21.
  function room(x, z) {
    const X = round(x),
      Z = round(z),
      clear = onFloor(X, Z),
      hot = molten(X, Z);
    let edge = 3,
      shore = 3,
      ceiling = 3.5;
    for (let v = Z - 3; v <= Z + 3; v++)
      for (let u = X - 3; u <= X + 3; u++) {
        const walk = onFloor(u, v);
        if (walk !== clear) edge = min(edge, distance(x, z, u, v, 0.41) - 0.09);
        if (molten(u, v) !== hot) shore = min(shore, distance(x, z, u, v, 0.32) - 0.18);
        if (walk && v < z && abs(x - u) < 0.85)
          ceiling = min(ceiling, 0.22 + max(0, z - v - 0.49) * 1.22 + max(0, abs(x - u) - 0.46));
      }
    shore =
      (hot ? -shore : shore) +
      0.054 * sin(5 * x - 3 * z) +
      0.047 * cos(7 * z + 2 * x) +
      0.026 * sin(x * 16 + z * 10);
    // Low sill below the pressure gauges. Let the cliff stand taller on
    // either side of the two machines and behind the three falls.
    if (z > 13 && z < 15.13 && x > 7 && x < 20) {
      const head = 0.33 + 0.86 * smooth(abs(x - 10.5), 1.82, 3.15) + 0.16 * sin(3 * x);
      ceiling = min(ceiling, head);
    }
    if (z < 4.6 && x < 12.6) ceiling = min(ceiling, 2.11 + 0.48 * sin(x * 1.41) + 0.29 * sin(x * 3.75));
    return { wall: clear ? -edge : edge, shore, ceiling };
  }
  const tracks = [];
  function trail(r, points) {
    for (let i = 1; i < points.length; i++) {
      const [x, z] = points[i - 1],
        dx = points[i][0] - x,
        dz = points[i][1] - z;
      tracks.push([x, z, dx, dz, 1 / (dx * dx + dz * dz), r]);
    }
  }
  trail(0.73, [
    [23, 3],
    [22.85, 4.75],
    [19.5, 5.6],
    [15.4, 5.72],
    [13.6, 6.15],
    [12.57, 7],
    [7, 7],
    [2, 7],
  ]);
  trail(0.53, [
    [7, 7],
    [7, 10.54],
    [11, 10.35],
    [14.9, 10.79],
    [19.84, 10.35],
    [21, 9.15],
  ]);
  trail(0.63, [
    [20, 10.53],
    [20, 14.54],
    [20.57, 17.7],
    [19.3, 19.64],
    [17.32, 20.83],
    [15.17, 21],
    [7.14, 21],
  ]);
  trail(0.4, [
    [7, 21],
    [6.68, 19.31],
    [6.93, 16.9],
    [8.98, 16.4],
  ]);
  function wear(x, z) {
    let d = 2;
    for (const [u, v, dx, dz, k, r] of tracks) {
      const t = clamp(((x - u) * dx + (z - v) * dz) * k);
      d = min(d, ((x - u - t * dx) ** 2 + (z - v - t * dz) ** 2) / (r * r));
    }
    return 1 - smooth(d, 0.03, 2.37);
  }
  function grain(x, z) {
    return (
      0.54 * sin(x + z * 0.61 + sin(z * 1.17)) +
      0.31 * cos(x * 0.74 - z * 1.56) +
      0.15 * sin(z * 3.44 + x * 2.31)
    );
  }
  const wallWave = (x, z) =>
    0.62 * grain(x * 1.86, z * 1.71) + 0.24 * grain(x * 5, z * 4) + 0.14 * grain(x * 11, z * 9);
  function ground(x, z, { wall, shore, ceiling }) {
    const low = z > 13.53,
      noise = wallWave(x, z),
      strip = grain(x * 6 + 2 * noise, z * 8);
    const chips = grain(x * 13, z * 16);
    const worn = wear(x + 0.19 * noise, z + 0.14 * strip + 0.19 * noise);
    const d = wall + 0.07 * noise + 0.036 * chips;
    // A crown of red volcanic tuff above jointed, much darker basalt.
    const rise =
      smooth(d, 0.035, 0.51) * (0.74 + 0.47 * noise) + smooth(d, 0.26, 1.94) * (1.81 + 0.8 * noise);
    let y = min(ceiling, rise);
    let ash = mix(low ? 0x995d51 : 0x974c43, low ? 0xe4a268 : 0xd28556, 0.33 + 0.29 * noise + 0.49 * worn);
    ash.multiplyScalar(0.97 + 0.09 * strip + 0.073 * chips + 0.065 * noise);
    ash.lerp(paint(0x532938), smooth(d + 0.063 * strip, -0.76, 0.12) * (0.8 - 0.22 * worn));
    const strata = sin(9 * y + 1.7 * noise + sin(x * 2 + z));
    let wallTint = mix(0x472037, 0x9a4b44, 0.32 + 0.36 * noise + 0.11 * strata);
    wallTint.lerp(paint(0x24152a), smooth(wall, 1.05, 3));
    ash.lerp(wallTint, smooth(wall, 0.04, 0.44));
    for (const [u, v] of machines) {
      const a = max(abs(x - u) - 0.93, abs(z - v - 0.12) - 1.29);
      y *= smooth(a, 0.04, 0.44);
      ash.lerp(paint(black), 1 - smooth(a, -0.06, 0.57));
    }
    for (const { x: u, z: v } of doors) {
      const deep = !solid(u, v - 1);
      const r = max(abs(x - u) - 0.91, abs(z - v + (deep ? 0.83 : 0.38)) - (deep ? 1.27 : 0.84));
      y *= smooth(r, -0.07, 0.26);
      ash.lerp(paint(black), 1 - smooth(r, -0.05, 0.37));
    }
    for (const [u, v] of ladders) {
      const a = max(abs(x - u) - 0.52, abs(z - v) - 1);
      y = lerp(-0.105, y, smooth(a, -0.16, 0.11));
      const foot = hypot(abs(x - u) - 0.74, z - v - 0.59);
      y = min(y, 0.092 + smooth(foot, 0.18, 0.56));
      ash.lerp(paint(black), 1 - smooth(a, -0.095, 0.36));
    }
    if (abs(x - exit.x) < 1.3 && z > exit.z) {
      const s = smooth(z - exit.z, 0.39, 1.15) * (1 - smooth(abs(x - exit.x), 0.49, 0.82));
      y = lerp(y, -0.84, s);
      ash.lerp(paint(black), s);
    }
    // The lee side of the ledge drops through a charcoal rind into the lake.
    if (shore < 0.76) {
      const rim = 1 - smooth(shore, -0.015, 0.6);
      ash.lerp(paint(0x542437), rim * 0.67);
      ash.lerp(paint(0x32192b), 1 - smooth(shore, -0.19, 0.13));
      const heat = exp(-((shore + 0.19) ** 2) * 62);
      ash.r += 0.59 * heat;
      ash.g += 0.062 * heat;
      y = lerp(-0.86, y, smooth(shore, -0.34, 0.065));
    }
    // Cut a lip under each lava spring, including its narrowing throat.
    const sill = z < 7 ? 3.28 : 14.24;
    const across = z < 7 ? abs(x - 4.55) : abs(x - 15.11);
    if (abs(z - sill) < 0.7) {
      const t =
        smooth(z - sill, -0.12, 0.27) * (1 - smooth(across, z < 7 ? 0.31 : 0.51, z < 7 ? 0.77 : 1.06));
      y = lerp(y, min(y, lerp(1.18, -0.68, smooth(z - sill, -0.01, 0.395))), t);
      ash.lerp(paint(0xad321e), t * 0.42);
    }
    return [y, ash];
  }
  // Stagger and perturb the samples, sharing normals all the way across
  // compiler cell boundaries. Lowered slots are only under the ladder irons.
  function surface(x0, z0, w, h, density, sample, skirt = false) {
    const cols = round(w * density),
      rows = round(h * density);
    const first = positions.length / 3;
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++) {
        const x = x0 + ((i + (i && i < cols ? jitter(0.21) + ((j % 2) - 0.5) * 0.36 : 0)) * w) / cols;
        const z = z0 + ((j + (j && j < rows ? jitter(0.21) : 0)) * h) / rows;
        const [y, c] = sample(x, z);
        const k = point(x, y, z, c);
        if (i && j) {
          const a = k - cols - 2;
          if (j % 2) quad(a, k - 1, k, a + 1);
          else quad(k - 1, k, a + 1, a);
        }
      }
    if (skirt) {
      // Fold the perimeter under the broken edge of the cutaway. Keep
      // the visible rock face continuous even in front of the south exit.
      const edge = [];
      for (let i = 0; i < cols; i++) edge.push(first + i);
      for (let j = 0; j < rows; j++) edge.push(first + cols + j * (cols + 1));
      for (let i = cols; i > 0; i--) edge.push(first + rows * (cols + 1) + i);
      for (let j = rows; j > 0; j--) edge.push(first + j * (cols + 1));
      const base = positions.length / 3;
      for (const i of edge) {
        const x = positions[i * 3],
          z = positions[i * 3 + 2];
        point(x, -0.96, z, 0x160e20);
      }
      for (let i = 0; i < edge.length; i++) {
        const j = (i + 1) % edge.length;
        quad(base + i, edge[i], edge[j], base + j);
      }
    }
  }
  surface(-0.8, -0.8, width + 0.6, height + 0.6, 5, (x, z) => ground(x, z, room(x, z)), true);

  // Two baths fed by short tongues of falling lava. Ridges of brighter
  // liquid wrap the springs and compress into folds against the cool bank.
  const springs = [
    [4.48, 4.39, 0.91],
    [10.76, 5.07, 0.67],
    [14.82, 15.65, 1.18],
    [11.8, 18.97, 0.68],
    [16.79, 17.44, 0.83],
  ];
  function lava(x, z) {
    let crest = 0,
      source = 0;
    for (const [u, v, r] of springs) {
      const d = hypot(x - u, (z - v) * 1.14) / r;
      source = max(source, 1 - smooth(d, 0, 1.68));
      crest += sin(12 * d + 0.48 * grain(4 * x, 6 * z)) * exp(-d * 1.27);
    }
    const curl = grain(x * 1.35, z * 1.67);
    const ripples = grain(x * 3 + curl, z * 3.4 - 2 * curl);
    const vein = sin(7 * z + 4 * curl + 2 * ripples + 2 * sin(x * 2 - z));
    const hot = clamp(0.36 + 0.24 * curl + 0.135 * vein + 0.21 * ripples + 0.47 * source + 0.69 * crest);
    const tint = mix(0x970f26, 0xfc350f, hot * 2.13);
    tint.lerp(paint(0xff9b0a), smooth(hot, 0.39, 0.8));
    tint.lerp(paint(0xffe556), smooth(hot, 0.69, 1));
    tint.r *= 1.35 + 0.82 * hot;
    return [-0.517 + 0.03 * curl + 0.017 * ripples + 0.009 * vein + 0.068 * crest, tint];
  }
  surface(1.55, 2.55, 11, 4, 10, lava);
  surface(7.53, 14.55, 12, 6, 10, lava);

  // Clip pieces of one cooling skin against its local fracture planes.
  // Neighbouring shards share the bend in the current but lift and pull
  // apart independently, leaving the living melt visible through the joints.
  function crust(x, z, rx, rz, yaw, count) {
    const rim = [],
      seeds = [];
    for (let i = 0; i < 15; i++) {
      const t = (tau * i) / 15;
      rim.push([cos(t) * rx, sin(t) * rz]);
    }
    for (let i = 0; i < count; i++) {
      const t = tau * random(),
        d = 0.91 * sqrt(random());
      const a = rx * cos(t) * d,
        b = rz * sin(t) * d;
      if (!seeds.some(([u, v]) => hypot(a - u, b - v) < 0.18)) seeds.push([a, b]);
    }
    function place(u, v) {
      const a = u + 0.11 * sin(5 * v + x) + 0.046 * cos(6 * u + 4 * v);
      const b = v + 0.13 * sin(3.5 * u + z) + 0.054 * sin(v * 7 + u * 3);
      return [x + a * cos(yaw) - b * sin(yaw), z + b * cos(yaw) + a * sin(yaw)];
    }
    for (const [u, v] of seeds) {
      let poly = rim;
      for (const [s, t] of seeds) {
        if (s === u && t === v) continue;
        const side = ([a, b]) => (a - (s + u) * 0.5) * (s - u) + (b - (t + v) * 0.5) * (t - v);
        const next = [];
        poly.forEach((p, i) => {
          const q = poly[(i + 1) % poly.length],
            a = side(p),
            b = side(q);
          if (a <= 0) next.push(p);
          if (a > 0 !== b > 0) next.push([lerp(p[0], q[0], a / (a - b)), lerp(p[1], q[1], a / (a - b))]);
        });
        poly = next;
      }
      const edge = [];
      for (let i = 0; i < poly.length; i++) {
        const [a, b] = poly[i],
          [s, t] = poly[(i + 1) % poly.length];
        const length = hypot(a - s, b - t);
        if (length < 0.029) continue;
        const parts = Math.ceil(length / 0.25);
        for (let j = 0; j < parts; j++) edge.push([lerp(a, s, j / parts), lerp(b, t, j / parts)]);
      }
      if (edge.length < 3) continue;
      const [X, Z] = place(u, v);
      const cool = range(0.1, 1),
        tint = mix(0x941731, 0x251930, cool);
      const size = range(0.78, 0.97),
        y = lava(X, Z)[0] + 0.065 + 0.076 * cool;
      let prev;
      for (const [scale, dy, ink] of [
        [1, -0.23, 0xffbd26],
        [0.98, -0.076, 0xff4008],
        [0.86, -0.027, 0xa22623],
        [0.68, 0, tint],
      ]) {
        const row = positions.length / 3;
        for (const [a, b] of edge) {
          const [A, B] = place(lerp(u, a, size * scale), lerp(v, b, size * scale));
          point(A, y + dy + 0.035 * grain(A * 6, B * 5), B, ink, scale > 0.94 ? 1.8 : range(0.79, 1.18));
        }
        if (prev !== undefined) stitch(prev, row, edge.length);
        prev = row;
      }
      lid(prev, edge.length, point(X, y + 0.037, Z, mix(tint, 0x6d3644, 0.33)));
    }
  }
  for (const island of [
    [2.49, 4.77, 0.94, 1.17, 0.38, 8],
    [5.96, 5.75, 1.48, 0.46, -0.32, 7],
    [7.42, 3.5, 1.45, 0.58, 0.28, 9],
    [8.38, 4.83, 0.67, 0.43, 0.2, 3],
    [9.76, 6.26, 1.01, 0.41, 0.16, 7],
    [12.11, 5.51, 0.64, 0.94, -0.2, 6],
    [9.84, 15.23, 1.36, 0.55, 0.08, 7],
    [12.05, 16.42, 1.49, 0.65, 0.61, 10],
    [13.26, 14.9, 0.69, 0.54, -0.24, 4],
    [17.79, 15.43, 1.64, 0.56, 0.36, 10],
    [18.29, 16.28, 1, 0.38, 0.57, 6],
    [14.18, 18.48, 1.36, 0.66, -0.49, 9],
    [15.62, 19.44, 0.84, 0.57, -1.09, 6],
    [11.78, 20.11, 1.51, 0.53, 0.12, 8],
    [9.68, 18.94, 0.71, 0.43, 0.45, 5],
    [10.94, 17.41, 0.46, 0.31, 0, 3],
  ])
    crust(...island);

  function blister(x, z, r) {
    const y = lava(x, z)[0];
    let prev;
    for (const [s, h, c] of [
      [1.3, -0.044, 0xe4330b],
      [1, 0.014, 0xffad16],
      [0.88, 0.37, 0xff8b09],
      [0.54, 0.67, 0xff4808],
    ]) {
      const row = positions.length / 3;
      for (let j = 0; j < 10; j++) {
        const a = (tau * j) / 10;
        point(x + cos(a) * s * r, y + r * h, z + sin(a) * s * r, c, 1.53);
      }
      if (prev !== undefined) stitch(prev, row, 10);
      prev = row;
    }
    lid(prev, 10, point(x, y + 0.81 * r, z, 0xef3111, 1.37));
    if (r > 0.116)
      pipe(
        [
          [x + 0.08 * r, y + 0.72 * r, z + 0.32 * r, 0.046 * r],
          [x + 0.3 * r, y + 0.65 * r, z + 0.37 * r, 0.115 * r],
          [x + 0.57 * r, y + 0.53 * r, z + 0.38 * r, 0.035 * r],
        ],
        0.01,
        light,
        6,
      );
  }
  for (const [x, z, r] of springs) {
    for (let i = 0; i < 6; i++) {
      const a = i * 2.4 + random(),
        d = r * range(0.18, 0.76);
      blister(x + cos(a) * d, z + sin(a) * d, r * range(0.061, 0.204));
    }
    // Broken arc highlights, displaced by the same eddies as the surface.
    for (let j = 0; j < 8; j++) {
      const arc = [],
        theta = j * 2.4,
        R = r * range(0.43, 1.34);
      for (let k = 0; k <= 10; k++) {
        const a = theta + k * 0.105,
          d = R + 0.058 * sin(5 * a + z) + 0.022 * k;
        const X = x + d * cos(a),
          Z = z + 0.78 * d * sin(a);
        if (room(X, Z).shore > -0.28) break;
        arc.push([X, lava(X, Z)[0] + 0.013, Z, 0.005 + 0.02 * sin((k * PI) / 10), j % 3 ? 0xffac1c : light]);
      }
      if (arc.length >= 3) pipe(arc, 0.01, gold, 5);
    }
    for (let i = 0; i < 13; i++) {
      const X = x + jitter(r * 0.8),
        Z = z + jitter(r * 0.75),
        y = range(-0.26, 0.88);
      const a = range(0.011, 0.038) * (1 - 0.36 * y);
      pipe(
        [
          [X, y - a, Z, a * 0.38],
          [X, y, Z, a],
          [X + 0.65 * a, y + 2.7 * a, Z - 0.6 * a, a * 0.23],
        ],
        a,
        i % 3 ? gold : light,
        4,
      );
    }
  }
  // The far walls bleed through cracks running down to the eddies.
  function spill(x, z, w, h) {
    const courses = [
      [0, h, 0.18],
      [0.12, h - 0.06, 0.51],
      [0.21, h - 0.26, 0.57],
      [0.27, 0.04, 0.69],
      [0.32, -0.19, 0.75],
      [0.44, -0.38, 0.85],
      [0.57, -0.434, 1.03],
      [0.83, -0.5, 1.37],
      [1.08, -0.61, 1.6],
    ];
    let prev;
    for (const [d, y, r] of courses) {
      const row = positions.length / 3;
      for (let i = 0; i <= 18; i++) {
        const a = i / 9 - 1,
          ridge = sin(21 * a + d);
        const heat = (1 - abs(a) ** 3) * (0.73 + 0.18 * ridge + 0.1 * sin(12 * a - 3 * d));
        const c = mix(0x4b1931, 0xff3608, heat * 3).lerp(paint(0xffd844), smooth(heat, 0.32, 1));
        const drape = 0.11 * (1 - a * a) + 0.026 * ridge;
        point(
          x + w * a * r + 0.066 * sin(6 * d),
          y + drape * smooth(d, 0.3, 0.8),
          z + d + drape,
          c,
          1 + heat * 0.97,
        );
      }
      if (prev !== undefined) stitch(prev, row, 19, false);
      prev = row;
    }
  }
  spill(4.55, 3.13, 0.53, 1.18);
  spill(14.86, 14.395, 0.76, 1.12);
  spill(15.68, 14.37, 0.24, 0.84);

  // Jointed columns. Each shoulder cleaves on a slightly different plane.
  // The hot foot is wide, with a thinner iron-rich seam under the upper cap.
  function basalt(x, z, r, depth, base, top, tint, hot = false) {
    if (top - base < 0.075) return;
    const n = 6 + floor(3 * random()),
      turn = range(0, tau),
      lean = jitter(0.17);
    const slope = jitter(0.18),
      corners = [];
    for (let i = 0; i < n; i++) {
      const a = turn + ((i + jitter(0.13)) * tau) / n,
        s = range(0.79, 1.12);
      corners.push([cos(a) * s + sin(a) * 0.16, sin(a) * s, range(0.76, 1.14)]);
    }
    const h = top - base,
      tall = h > 1 && h < 3.1 && r > 0.3;
    const courses = tall
      ? [
          [0, 1.12, 0.38],
          [0.22, 0.99, 0.78],
          [0.53, 1.0, 0.94],
          [0.62, 0.86, 0.61],
          [0.647, 0.94, 1],
          [0.86, 0.88, 1.04],
          [0.96, 0.74, 1.23],
          [1, 0.57, 1.1],
        ]
      : [
          [0, 1.09, 0.51],
          [0.47, 0.99, 0.81],
          [0.83, 0.84, 1.13],
          [1, 0.56, 1.23],
        ];
    let prev;
    for (const [t, s, value] of courses) {
      const row = positions.length / 3;
      for (const [a, b, l] of corners) {
        const u = x + r * (a * s + lean * t + jitter(0.042)),
          v = z + b * s * depth;
        const height = base + t * (h + min(r, h) * (0.17 * a + slope * b + jitter(0.065)));
        let c = mix(tint, 0x2d1a32, (1 - t) * 0.63);
        if (tall) {
          const vein = 0.5 + 0.5 * sin(x * 1.6 + z * 0.87);
          if (t === 0.62) c.lerp(paint(0x211427), 0.68);
          if (t === 0.647) c.lerp(paint(0xcf653d), 0.23 * vein);
          if (t >= 0.96) c.lerp(paint(0x73546e), 0.24 * vein);
        }
        if (hot) c.lerp(paint(0xf33e13), 0.93 * exp(-((height + 0.49) ** 2) * 11));
        point(u, height, v, c, value * l);
      }
      if (prev !== undefined) stitch(prev, row, n);
      prev = row;
    }
    lid(prev, n, point(x + r * lean, top + 0.041 * min(r, h), z, tint, 1.12));
  }
  function reserved(x, z, r) {
    return (
      machines.some(([u, v]) => abs(x - u) < 0.91 + r && abs(z - v - 0.1) < 1.33 + r) ||
      doors.some(
        (d) =>
          abs(d.x - x) < 1 + r && z < d.z + 0.52 + r && z > d.z - (solid(d.x, d.z - 1) ? 1.28 : 2.29) - r,
      ) ||
      (z > exit.z && abs(exit.x - x) < 0.86 + r) ||
      ladders.some(
        ([u, v]) =>
          (abs(x - u) < 0.57 + r && abs(v - z) < 1 + r) ||
          hypot(abs(x - u) - 0.74, z - v - 0.59) < 0.19 + 1.41 * r,
      )
    );
  }
  // Dense buttresses at the shoreline and rail cuts, with larger, much
  // darker silhouettes disappearing into the unlit perimeter.
  function outcrop(x, z, size) {
    const { wall, shore, ceiling } = room(x, z);
    if (wall < 0.09 || shore < -0.1) return;
    const r = min(size, 0.79 * wall + 0.086, 0.55 * shore + 0.34);
    if (r < 0.09 || reserved(x, z, 0.73 * r)) return;
    if (abs(z - 3.42) < 0.66 && abs(x - 4.55) < 0.46 + r) return;
    if (abs(z - 14.45) < 0.6 && x > 14.21 - r && x < 15.91 + r) return;
    const depth = r * range(0.65, 1.08);
    const near = room(x, z - depth * 0.91);
    const h = min(ceiling, near.ceiling + 0.075, range(0.55, 1.2) * (0.24 + wall * 1.83) + 0.38 * r);
    const c = mix(0x482237, 0xb65740, 0.34 + 0.35 * wallWave(x, z) + jitter(0.23));
    c.lerp(paint(0x25172c), 0.91 * smooth(wall, 1, 2.95));
    if (shore < 0.66) c.lerp(paint(0x592138), 0.46);
    basalt(x, z, r, depth, shore < 0.67 ? -0.64 : -0.11, h, c, shore < 0.67);
  }
  for (let z = -0.36; z < height; z += 0.71) {
    for (let x = -0.23; x < width; x += range(0.59, 1.02))
      outcrop(x + jitter(0.16), z + jitter(0.25), range(0.43, 1.09));
  }
  for (let i = 0; i < 1260; i++) {
    const x = random() * width,
      z = random() * height;
    const { wall, shore } = room(x, z);
    if (wall < 0.72 || shore < 0.64) outcrop(x, z, range(0.13, 0.48));
  }
  // Successive knuckles of quenched lava line both irregular shores.
  for (let z = 2.5; z < 20.6; z += 0.19)
    for (let x = 1.4; x < 19.6; x += 0.19) {
      if (z > 6.75 && z < 14.25) continue;
      const u = x + jitter(0.08),
        v = z + jitter(0.08),
        { wall, shore } = room(u, v);
      if (abs(shore) > 0.118 || wall < -0.056 || random() < 0.26) continue;
      const r = range(0.077, 0.225);
      const tint = pick([0x7d3938, 0x592638, 0x48253a, 0x89443c, 0x632736]);
      basalt(
        u,
        v,
        r,
        r * range(0.66, 1.1),
        -0.635,
        0.036 + r * range(0.16, 0.84) + min(0, shore),
        tint,
        true,
      );
    }

  // Small broken pieces of tuff and sulphur in patches. Keep the middle
  // of the walking line polished; the coarse fragments collect at its sides.
  function chip(x, z, r, h, c, y = 0) {
    const n = 5,
      first = positions.length / 3,
      angle = random() * tau,
      skew = jitter(0.51);
    for (let i = 0; i < n; i++) {
      const t = angle + (i * tau) / n,
        s = r * range(0.82, 1.15);
      point(x + s * (cos(t) + skew * sin(t)), y - 0.006, z + 0.64 * s * sin(t), c, 0.56);
    }
    lid(first, n, point(x + r * 0.21, y + h, z, c, 1.27));
  }
  const ochres = [0xce8159, 0xe7a15f, 0xb86545, 0xa14b35, 0xf6bb72, 0x914742];
  const darks = [0x843d40, 0x994442, 0x633037, 0x673544, 0xb3533b, 0xbb7351];
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      if (solid(x, z) || tile(x, z) === 0x2af) continue;
      const chalk = [0x310, 0x311, 0x312, 0x313].includes(tile(x, z));
      for (let j = 0; j < 5; j++) {
        const X = x + jitter(0.52),
          Z = z + jitter(0.52),
          { wall, shore } = room(X, Z);
        if (wall > 0 || shore < 0.08 || reserved(X, Z, 0.065)) continue;
        const coarse = wall > -0.21,
          quartz = chalk && j === 1;
        const scale = coarse ? 1.45 : range(0.36, 0.88);
        for (let i = 0; i < 5; i++) {
          const u = X + jitter(0.21),
            v = Z + jitter(0.129),
            r = range(0.029, 0.116) * scale;
          if (!onFloor(round(u), round(v))) continue;
          chip(u, v, r, min(0.041, r * range(0.19, 0.39)), quartz ? bone : pick(coarse ? darks : ochres));
        }
      }
    }
  // Short, branching contraction joints in the older, paler floor below.
  function split(x, z, angle, len) {
    let prev;
    for (let j = 0; j <= 6; j++) {
      const dx = cos(angle),
        dz = sin(angle),
        w = 0.014 * sin((PI * (j + 0.32)) / 6.7);
      if (room(x, z).wall > -0.16 || reserved(x, z, 0.06)) break;
      const a = point(x - dz * w, 0.004, z + dx * w, 0xbe6b49);
      point(x, 0.004, z, 0x6b3640);
      point(x + dz * w * 1.27, 0.005, z - dx * w * 1.27, 0xe09963);
      if (prev !== undefined) stitch(prev, a, 3, false);
      prev = a;
      x += (dx * len) / 6;
      z += (dz * len) / 6;
      angle += jitter(0.8);
    }
  }
  for (let j = 0; j < 84; j++) {
    const x = range(5.7, 21.4),
      z = range(14, 21.3);
    if (room(x, z).wall > -0.18) continue;
    const a = random() * tau;
    split(x, z, a, range(0.47, 1.57));
    split(x, z, a + 2.43, range(0.25, 0.83));
    if (j % 2) split(x, z, a - 1.86, range(0.24, 0.56));
  }

  // Heat exchangers. The slatted doors and raised cowls repeat in all
  // three recesses. Only the outer pairs have a rotor and instrument desk.
  const ivory = 0xe2b47f,
    clay = 0xb17457,
    gunmetal = 0x51475a;
  function badge(x, y, z, r) {
    // A split caldera silhouette inlaid in the cowl.
    function enamel(points, c, lift = 0) {
      const start = positions.length / 3;
      for (const [u, v] of points) point(x + u * r, y + lift, z + v * r, c);
      for (const face of T.ShapeUtils.triangulateShape(
        points.map((p) => new T.Vector2(...p)),
        [],
      ))
        triangles.push(start + face[0], start + face[2], start + face[1]);
    }
    enamel(
      [
        [-1, 0.65],
        [-0.37, -0.7],
        [-0.23, -0.7],
        [0, -0.27],
        [0.23, -0.7],
        [0.37, -0.7],
        [1, 0.65],
        [0.5, 0.65],
        [0.27, 0.15],
        [0, 0.65],
        [-0.27, 0.15],
        [-0.5, 0.65],
      ],
      black,
    );
    enamel(
      [
        [-0.74, 0.52],
        [-0.29, -0.49],
        [0, 0.01],
        [0.29, -0.49],
        [0.74, 0.52],
        [0.58, 0.52],
        [0.27, -0.09],
        [0, 0.42],
        [-0.27, -0.09],
        [-0.58, 0.52],
      ],
      red,
      0.006,
    );
    enamel(
      [
        [-0.13, -0.7],
        [0, -0.47],
        [0.13, -0.7],
      ],
      scarlet,
    );
  }
  function chassis(x, v) {
    // The rear row of each three-cell footprint is a low service plinth.
    // Keep its pipes below the view of a trainer in the alley behind it.
    casting(x, 0.096, v - 1.21, 1.942, 0.26, 0.728, iron, 0.119);
    casting(x, 0.226, v - 1.409, 1.803, 0.07, 0.162, wine, 0.043);
    for (const s of [-1, 1]) {
      stud(x + s * 0.46, 0.261, v - 1.409, 0.05, bronze);
      pipe(
        [
          [x + s * 0.24, 0.208, v - 1.41],
          [x + s * 0.24, 0.281, v - 1.32],
          [x + s * 0.35, 0.333, v - 0.91],
        ],
        0.063,
        gunmetal,
      );
    }
    casting(x, 0.125, v, 1.96, 0.33, 2.19, iron, 0.24);
    casting(x, 0.33, v, 1.89, 0.15, 2.14, bronze, 0.21);
    for (const side of [-1, 1]) {
      const a = x + 0.77 * side;
      casting(a, 0.27, v + 0.86, 0.26, 0.45, 0.42, gunmetal, 0.077);
      stud(a, 0.492, v + 0.979, 0.058, bone);
      for (const [j, tint] of [red, bronze].entries()) {
        const b = x + side * (0.69 + 0.13 * j);
        pipe(
          [
            [b, 1.08, v - 0.67],
            [b, 1.58, v - 0.89],
            [b, 1.69, v - 1.09],
            [b, 1.62, v - 1.28],
            [b, 1.17, v - 1.45],
            [b, 0.36, v - 1.51],
          ],
          0.063,
          tint,
        );
      }
    }
  }
  for (const [x, z] of cabinets) {
    const v = z + 0.23;
    chassis(x, v);
    casting(x, 1.06, v, 1.84, 1.44, 1.94, wine, 0.27);
    casting(x, 1.14, v, 1.9, 1.2, 1.98, ivory, 0.23);
    casting(x, 0.98, v + 0.973, 1.44, 1.09, 0.117, iron, 0.052);
    for (const s of [-1, 1]) {
      const a = x + 0.348 * s;
      casting(a, 0.969, v + 1.025, 0.658, 1.012, 0.076, clay, 0.033);
      casting(a, 1.01, v + 1.068, 0.613, 0.893, 0.041, ivory, 0.017);
      casting(a, 0.86, v + 1.089, 0.409, 0.47, 0.026, iron, 0.007);
      for (let j = 0; j < 5; j++)
        casting(a, 0.685 + j * 0.088, v + 1.113, 0.423, 0.038, 0.073, clay, 0.012, 0, -0.17);
      pipe(
        [
          [a - 0.216 * s, 1.13, v + 1.117],
          [a - 0.216 * s, 1.31, v + 1.117],
        ],
        0.031,
        bronze,
      );
      casting(a + 0.08 * s, 1.32, v + 1.102, 0.19, 0.062, 0.029, s > 0 ? ember : red);
      casting(x + s * 0.83, 1.023, v + 0.827, 0.184, 1.29, 0.26, red, 0.05);
      casting(x + s * 0.83, 0.97, v + 0.844, 0.196, 0.182, 0.28, bronze, 0.05);
    }
    casting(x, 1.65, v, 1.96, 0.2, 2.13, iron, 0.31);
    casting(x, 1.81, v, 1.94, 0.23, 2.09, red, 0.29);
    casting(x, 1.948, v, 1.81, 0.124, 1.94, ivory, 0.23);
    casting(x, 2.02, v - 0.025, 1.34, 0.054, 1.28, bone, 0.184);
    badge(x, 2.052, v - 0.025, 0.55);
    for (const s of [-1, 1]) {
      for (let i = -1; i <= 1; i++) {
        casting(x + i * 0.424, 2.017, v + 0.784 * s, 0.336, 0.033, 0.091, gunmetal, 0.021);
        casting(x + i * 0.424, 2.034, v + 0.766 * s, 0.31, 0.027, 0.033, bronze);
      }
      for (const f of [-1, 1]) stud(x + s * 0.694, 2.021, v + 0.681 * f, 0.045, steel);
    }
    for (let i = -3; i <= 3; i++)
      casting(x + i * 0.165, 1.796, v + 1.056, 0.115, 0.065, 0.034, i === 0 ? light : scarlet);
  }
  function rotor(x, y, z) {
    pipe(
      [
        [x, y - 0.13, z, 0.859, iron],
        [x, y + 0.02, z, 0.85, red],
        [x, y + 0.09, z, 0.744, bronze],
        [x, y + 0.1, z, 0.665, black],
      ],
      0.69,
      iron,
      32,
    );
    ring(x, y + 0.117, z, 0.718, 0.05, ivory, 32);
    ring(x, y + 0.106, z, 0.587, 0.019, bronze, 28);
    for (let j = 0; j < 10; j++) {
      const angle = (tau * j) / 10;
      const pt = (r, t, h, c) => point(x + r * cos(angle + t), y + h, z + r * sin(angle + t), c);
      const inner = pt(0.206, 0, 0.154, iron);
      pt(0.21, 0.42, 0.17, steel);
      pt(0.429, 0.11, 0.203, 0x947267);
      pt(0.441, 0.45, 0.157, gunmetal);
      pt(0.58, 0.33, 0.218, ivory);
      pt(0.562, 0.54, 0.181, clay);
      quad(inner, inner + 1, inner + 3, inner + 2);
      quad(inner + 2, inner + 3, inner + 5, inner + 4);
      stud(x + 0.78 * cos(angle), y + 0.097, z + 0.78 * sin(angle), 0.036, bone);
    }
    pipe(
      [
        [x, y + 0.105, z, 0.248, black],
        [x, y + 0.203, z, 0.242, iron],
        [x, y + 0.25, z, 0.202, scarlet],
        [x, y + 0.27, z, 0.157, red],
      ],
      0.2,
      red,
      16,
    );
    stud(x, y + 0.288, z, 0.089, gold);
  }
  for (const [x, z] of drives) {
    const v = z + 0.24;
    chassis(x, v);
    casting(x, 0.912, v, 1.865, 1.16, 1.946, gunmetal, 0.23);
    casting(x, 1.397, v - 0.11, 1.878, 0.41, 1.864, red, 0.247);
    casting(x, 1.587, v - 0.119, 1.85, 0.134, 1.876, ivory, 0.226);
    rotor(x, 1.74, v - 0.174);
    for (const s of [-1, 1]) {
      const a = x + s * 0.721;
      casting(a, 0.91, v + 0.907, 0.313, 1.117, 0.274, wine, 0.073);
      for (let i = 0; i < 3; i++) casting(a, 0.57 + 0.288 * i, v + 1.019, 0.283, 0.106, 0.096, steel, 0.04);
      pipe(
        [
          [x + 0.45 * s, 0.43, v + 1.1],
          [a, 0.32, v + 1.13],
          [a + s * 0.22, 0.44, v + 0.947],
          [a + s * 0.22, 0.74, v + 0.66],
          [a + s * 0.18, 1.4, v + 0.55],
        ],
        0.048,
        bronze,
      );
    }
    casting(x, 0.9, v + 1.043, 1.147, 1.084, 0.239, iron, 0.098);
    casting(x, 0.68, v + 1.14, 0.975, 0.51, 0.086, steel, 0.04);
    for (let i = -2; i <= 2; i++) casting(x + i * 0.166, 0.68, v + 1.19, 0.092, 0.361, 0.048, black);
    // The shallow console faces up and south, towards the field camera.
    const tilt = 0.64;
    function panel(dx, dz, h, w, d, t, c) {
      casting(
        x + dx,
        1.303 + h * cos(tilt) - dz * sin(tilt),
        v + 1.103 + h * sin(tilt) + dz * cos(tilt),
        w,
        t,
        d,
        c,
        min(w, d) * 0.088,
        0,
        tilt,
      );
    }
    panel(0, 0, 0, 1.135, 0.708, 0.164, clay);
    panel(0, 0, 0.091, 1.041, 0.653, 0.047, iron);
    panel(-0.134, -0.077, 0.127, 0.625, 0.323, 0.026, black);
    panel(-0.134, -0.077, 0.144, 0.547, 0.23, 0.017, 0x2c9e9a);
    for (let i = 0; i < 8; i++) {
      const h = range(0.06, 0.17);
      panel(-0.346 + 0.059 * i, 0.006 - h * 0.5, 0.16, 0.032, h, 0.011, 0x8debc3);
    }
    for (let i = 0; i < 3; i++) {
      panel(0.316, -0.194 + 0.11 * i, 0.134, 0.173, 0.054, 0.036, [light, red, 0x71cfac][i]);
      panel(-0.335 + 0.23 * i, 0.206, 0.143, 0.162, 0.081, 0.049, i === 2 ? gold : bone);
    }
    panel(0.311, 0.177, 0.158, 0.157, 0.173, 0.078, scarlet);
  }

  // Cast iron ladders in the two rock cuts. The actor rig has one ground
  // plane, so sink the channel and keep every brass tread at shoe height.
  const lamps = [];
  function beacon(x, y, z, s) {
    const post = [
      [0, 0.135, black],
      [0.121, 0.139, bronze],
      [0.15, 0.091, red],
      [0.18, 0.094, ember],
      [0.344, 0.094, light],
      [0.39, 0.079, light],
      [0.392, 0.115, bronze],
      [0.455, 0.101, red],
      [0.49, 0.064, wine],
    ];
    pipe(
      post.map(([h, r, c]) => [x, y + h * s, z, r * s, c]),
      0.1,
      red,
      10,
    );
    for (let i = 0; i < 4; i++) {
      const X = x + 0.092 * s * cos((i * PI) / 2),
        Z = z + 0.092 * s * sin((i * PI) / 2);
      pipe(
        [
          [X, y + 0.169 * s, Z],
          [X, y + 0.391 * s, Z],
        ],
        0.009 * s,
        bronze,
        5,
      );
    }
    lamps.push([x, y + 0.285 * s, z, s]);
  }
  for (const [x, z] of ladders) {
    casting(x, -0.137, z, 1.01, 0.142, 2.105, black, 0.069);
    for (let i = 0; i < 9; i++) {
      const v = z + (i - 4) * 0.233;
      casting(x, -0.035, v, 0.96, 0.084, 0.154, bronze, 0.046);
      casting(x, 0.007, v, 0.873, 0.031, 0.117, i % 3 ? gold : bone, 0.014);
      for (const s of [-1, 1]) casting(x + s * 0.294, 0.024, v, 0.063, 0.008, 0.087, clay, 0.003);
    }
    for (const s of [-1, 1]) {
      const a = x + s * 0.507;
      casting(a, 0.04, z, 0.163, 0.229, 2.25, iron, 0.04);
      casting(a, 0.159, z, 0.116, 0.058, 2.206, red, 0.035);
      pipe(
        [
          [a, 0.108, z - 0.88],
          [a, 0.286, z - 0.88],
          [a, 0.373, z - 0.798],
          [a, 0.373, z + 0.798],
          [a, 0.29, z + 0.88],
          [a, 0.108, z + 0.88],
        ],
        0.043,
        bronze,
      );
      for (const f of [-1, 1]) {
        const v = z + f * 0.924;
        casting(a, 0.158, v, 0.211, 0.406, 0.218, wine, 0.051);
        casting(a, 0.27, v, 0.216, 0.079, 0.225, gold, 0.041);
        stud(a, 0.384, v, 0.081, bone);
        stud(a, 0.199, z + 0.456 * f, 0.043, bone);
      }
      casting(x + s * 0.719, 0.076, z + 0.591, 0.316, 0.246, 0.257, iron, 0.058);
      beacon(x + s * 0.744, 0.187, z + 0.591, 0.914);
    }
  }

  // Recessed arches, with faceted voussoirs and a continuous inner lining.
  function arch(x, warpZ) {
    const upper = !solid(x, warpZ - 1);
    const z = warpZ - (upper ? 1.39 : 0.425),
      back = z - 0.264,
      front = z + 0.091;
    const top = upper ? 1.34 : 1.04;
    function radial(a, r, v, c) {
      return point(x + r * cos(a), top + r * sin(a), v, c);
    }
    for (const side of [-1, 1]) {
      const u = x + side * 0.805;
      casting(u, top * 0.47, z - 0.24, 0.409, top + 0.133, 0.827, wine, 0.109);
      casting(u, 0.16, z - 0.208, 0.53, 0.358, 0.91, iron, 0.118);
      casting(u, 0.372, z - 0.171, 0.472, 0.069, 0.848, bronze, 0.079);
      casting(u, top - 0.056, z - 0.198, 0.51, 0.151, 0.877, red, 0.084);
      casting(u, top - 0.006, z - 0.19, 0.534, 0.056, 0.89, gold, 0.086);
      casting(u, top * 0.54, z + 0.237, 0.297, 0.43, 0.218, iron, 0.05);
      beacon(u, top * 0.54 - 0.071, z + 0.334, 1.12);
      pipe(
        [
          [x + side * 0.54, 0.008, warpZ + 0.248],
          [x + side * 0.54, 0.032, z - 0.518],
          [x + side * 0.54, 0.087, z - 0.81],
        ],
        0.037,
        bronze,
      );
    }
    for (let i = 0; i < 11; i++) {
      const a = (PI * i) / 11,
        b = (PI * (i + 1)) / 11,
        key = i === 5;
      const profile = [
        [0.595, back, black],
        [0.595, front, iron],
        [0.625, front + 0.035, bronze],
        [0.682, front + 0.044, key ? gold : scarlet],
        [0.91, front + 0.039, key ? gold : red],
        [0.998, front - 0.051, key ? bronze : wine],
        [0.973, back, iron],
        [0.595, back, iron],
      ];
      let prev;
      for (const [r, v, c] of profile) {
        const k = radial(a, r, v, c);
        radial(b, r, v, c);
        if (prev !== undefined) quad(prev, k, k + 1, prev + 1);
        prev = k;
      }
      if (i)
        pipe(
          [
            [x + 0.639 * cos(a), top + 0.639 * sin(a), front + 0.041],
            [x + 0.915 * cos(a), top + 0.915 * sin(a), front + 0.049],
          ],
          0.016,
          iron,
          5,
        );
      if (i % 2 === 0) {
        const u = x + 0.8 * cos((a + b) * 0.5),
          h = top + 0.8 * sin((a + b) * 0.5);
        pipe(
          [
            [u, h, front + 0.029, 0.064],
            [u, h, front + 0.08, 0.055],
          ],
          0.06,
          bone,
          6,
        );
      }
    }
    // A tapered throat shades the back of the passage. At the lower
    // arch the return wall stays below the upper sentry's line of sight.
    const dark = 0x100e20;
    const line = [
      [-0.62, 0],
      [-0.62, top],
    ];
    for (let i = 1; i <= 14; i++) line.push([-0.62 * cos((i * PI) / 14), top + 0.62 * sin((i * PI) / 14)]);
    line.push([0.62, 0]);
    let prev;
    for (const [v, k, c] of [
      [back, 1, iron],
      [z - 0.552, 0.66, black],
      [z - 0.93, 0.25, dark],
    ]) {
      const row = positions.length / 3;
      for (const [dx, h] of line) point(x + dx, h * k, v, c, 0.54);
      if (prev !== undefined) stitch(prev, row, line.length, false);
      prev = row;
    }
    const end = point(x, 0.15, z - 0.93, dark, 0.42);
    for (let i = 1; i < line.length; i++) triangles.push(prev + i - 1, end, prev + i);
    triangles.push(prev + line.length - 1, end, prev);
    casting(x, 0.006, (z + warpZ) * 0.5 - 0.26, 1.158, 0.024, 1.386 + warpZ - z, black, 0.116);
    if (upper) {
      for (let j = 0; j < 4; j++) casting(x, 0.013, z + 0.24 + j * 0.216, 1.08, 0.019, 0.172, iron, 0.035);
    }
    for (let j = 0; j < 3; j++)
      casting(x, 0.012, warpZ + 0.3 - j * 0.19, 1.11, 0.021, 0.164, [clay, gunmetal, iron][j], 0.035);
    for (const s of [-1, 1])
      pipe(
        [
          [x + s * 0.21, 0.025, warpZ + 0.316],
          [x, 0.026, warpZ + 0.183],
        ],
        0.026,
        bone,
        6,
      );
  }
  for (const { x, z } of doors) arch(x, z);

  // South-facing warp: the pale cartridge sill feeds a descending flight,
  // cut away towards the camera. The east-west lane passes over its top.
  {
    const { x, z } = exit;
    casting(x, -0.022, z + 0.16, 1.244, 0.066, 0.593, ivory, 0.123);
    casting(x, 0.012, z + 0.203, 1.148, 0.018, 0.405, bone, 0.079);
    for (const s of [-1, 1])
      pipe(
        [
          [x + 0.236 * s, 0.026, z + 0.111],
          [x, 0.027, z + 0.285],
        ],
        0.027,
        wine,
        6,
      );
    for (let j = 0; j < 5; j++) {
      const v = z + 0.574 + j * 0.208;
      casting(x, -0.144 - j * 0.135, v, 1.174, 0.208, 0.271, gunmetal, 0.036);
      casting(x, -0.036 - j * 0.135, v + 0.07, 1.154, 0.033, 0.093, j === 0 ? gold : clay, 0.023);
    }
    for (const s of [-1, 1]) {
      const u = x + s * 0.683;
      casting(u, 0.066, z + 0.698, 0.283, 0.462, 0.484, iron, 0.068);
      beacon(u, 0.282, z + 0.594, 1.11);
      pipe(
        [
          [u, 0.098, z + 0.447],
          [u, 0.422, z + 0.491],
          [u, 0.457, z + 0.616],
          [u, -0.072, z + 1.45],
          [u, -0.37, z + 1.535],
        ],
        0.058,
        red,
      );
    }
  }

  // Behind the high shelf, the solitary open 312 at (8,0) is isolated by
  // the wall. Continue the silhouette outside it without filling that cell.
  for (let i = 0; i < 6; i++) basalt(6.62 + 0.56 * i, -1.24, 0.79, 0.64, -0.38, range(1.48, 2.84), 0x391e32);

  // Sulphur blooms on the brightest chips of the rock walls. Short
  // translucent-looking tips grow outwards in fans from a common vein.
  function seam(x, y, z, s) {
    const bank = room(x, z).shore < 0.53;
    basalt(x, z, 0.4 * s, 0.31 * s, bank ? -0.63 : -0.08, y + 0.095 * s, 0x5c2a32, bank);
    for (let i = -3; i <= 3; i++) {
      const lean = i * 0.19 + jitter(0.12),
        r = range(0.039, 0.109) * s;
      const h = range(0.21, 0.54) * s * (1 - abs(lean) * 0.66);
      const u = x + 0.065 * s * i,
        v = z + jitter(0.079) * s;
      const first = positions.length / 3;
      for (const [t, k, c] of [
        [-0.32, 1.09, 0x71262b],
        [0.65, 1, 0xcc541a],
        [0.86, 0.84, 0xffae24],
      ]) {
        for (let j = 0; j < 5; j++) {
          const a = (tau * j) / 5 + i;
          point(
            u + t * h * lean + r * k * cos(a),
            y + t * h,
            v + t * 0.35 * h + r * k * sin(a),
            c,
            0.86 + 0.32 * cos(a),
          );
        }
      }
      stitch(first, first + 5, 5);
      stitch(first + 5, first + 10, 5);
      lid(first + 10, 5, point(u + lean * h, y + h, v + 0.38 * h, light, 1.26));
    }
    lamps.push([x, y + 0.17 * s, z + 0.04, s * 0.45]);
  }
  for (const vein of [
    [2.37, 0.44, 3.44, 0.89],
    [7.22, 0.62, 3.3, 1.11],
    [11.53, 0.63, 4.31, 0.72],
    [14.05, 0.094, 3.49, 0.75],
    [20.04, 0.12, 3.49, 0.82],
    [25.68, 0.13, 5.42, 0.84],
    [4.73, 0.08, 9.49, 0.86],
    [13.27, 0.11, 9.51, 0.71],
    [19.14, 0.1, 9.51, 0.64],
    [23.47, 0.17, 9.49, 0.9],
    [5.37, 0.18, 14.67, 0.85],
    [7.15, 0.12, 13.48, 0.72],
    [13.38, 0.22, 14.44, 0.82],
    [17.09, 0.56, 14.42, 1.1],
    [18.54, 0.18, 14.51, 0.78],
    [5.41, 0.12, 19.57, 0.71],
    [21.62, 0.13, 16.43, 0.83],
    [21.62, 0.09, 20.22, 0.72],
  ])
    seam(...vein);

  // Rope lava at the foot of the columns. Shape each fold around a
  // flowing core; only the hot lips show between the solidifying ridges.
  function fold(x, z, len, angle, width) {
    const steps = 14,
      wave = range(0.12, 0.24);
    let prev;
    for (let i = 0; i <= steps; i++) {
      const u = i / steps,
        taper = 0.09 + 0.91 * sin(PI * u);
      const row = positions.length / 3;
      for (const [v, h, c] of [
        [-1, -0.12, 0xff7511],
        [-0.82, 0.19, 0xffae0a],
        [-0.61, 0.43, 0xa41826],
        [-0.34, 0.58, 0x541632],
        [0.1, 0.62, 0x5d1826],
        [0.45, 0.52, 0x891126],
        [0.86, 0.21, 0xf9420a],
        [1, -0.083, 0xffbf18],
      ]) {
        const a = len * (u - 0.5),
          b = wave * sin(5 * u + x) + v * width * taper + 0.038 * sin(u * 11 + z);
        const X = x + a * cos(angle) - b * sin(angle),
          Z = z + a * sin(angle) + b * cos(angle);
        point(X, lava(X, Z)[0] + width * h * taper, Z, c, 1.1 + 0.2 * sin(u * 8));
      }
      if (prev !== undefined) stitch(row, prev, 8, false);
      prev = row;
    }
  }
  for (const flow of [
    [3.52, 3.44, 1.51, -0.51, 0.156],
    [6.72, 4.54, 1.91, 0.27, 0.148],
    [6.72, 4.79, 1.31, 0.25, 0.087],
    [9.24, 5.43, 1.33, -0.42, 0.119],
    [11.05, 15.62, 1.74, 0.27, 0.117],
    [11.11, 15.43, 1.24, 0.31, 0.088],
    [12.66, 17.91, 1.53, -0.61, 0.13],
    [13.52, 19.68, 1.7, 0.24, 0.132],
    [15.52, 16.93, 1.38, -0.38, 0.153],
    [17.51, 17.99, 1.14, -0.62, 0.105],
  ])
    fold(...flow);

  // Compress the near wall into a low cutaway, leaving the south flight
  // at its full depth. Keep its lighter facets below the last sentry lane.
  for (let i = 0; i < positions.length; i += 3) {
    const z = positions[i + 2];
    if (z <= 21.65 || positions[i + 1] <= 0) continue;
    const x = positions[i],
      t = smooth(z, 21.65, 23.84);
    const low = 0.16 + 0.067 * sin(3 * x + z) + 0.062 * cos(4 * z - x);
    positions[i + 1] *= lerp(1, low, t * smooth(abs(x - exit.x), 0.78, 1.2));
  }
  for (let x = 5.73; x < 21.51; x += range(0.146, 0.362)) {
    if (abs(x - exit.x) < 1) continue;
    const z = range(21.66, 21.93),
      r = range(0.123, 0.314);
    basalt(x, z, r, r * 0.73, -0.04, range(0.16, 0.43), pick(darks));
  }

  // The lower rotor draws through a swan neck over the bank. The bell
  // disappears into the bath, with a copper return tucked inside the bend.
  pipe(
    [
      [12.19, 0.84, 13.1],
      [12.19, 0.84, 13.41, 0.224, bronze],
      [12.19, 0.84, 13.52, 0.214, iron],
      [12.26, 0.92, 13.93],
      [12.56, 1.02, 14.28],
      [12.74, 1.02, 14.42],
      [12.83, 0.97, 14.64],
      [12.83, 0.84, 14.91],
      [12.83, 0.67, 15.02],
      [12.83, 0.38, 15.06],
    ],
    0.164,
    gunmetal,
    12,
  );
  pipe(
    [
      [12.15, 0.72, 13.16],
      [12.06, 0.69, 13.68],
      [12.14, 0.83, 14.04],
      [12.32, 0.86, 14.38],
      [12.48, 0.84, 14.63],
      [12.48, 0.68, 14.97],
      [12.49, 0.31, 15.06],
      [12.76, 0.14, 15.06],
    ],
    0.061,
    bronze,
  );
  pipe(
    [
      [12.83, -0.74, 15.06, 0.47, black],
      [12.83, -0.18, 15.06, 0.43, ember],
      [12.83, -0.09, 15.06, 0.43, iron],
      [12.83, 0.13, 15.06, 0.355, wine],
      [12.83, 0.24, 15.06, 0.33, red],
      [12.83, 0.31, 15.06, 0.265, bronze],
      [12.83, 0.54, 15.06, 0.206, iron],
    ],
    0.2,
    iron,
    12,
  );
  ring(12.83, 0.28, 15.06, 0.31, 0.047, gold, 12);
  ring(12.83, 0.484, 15.06, 0.213, 0.036, bronze, 12);
  for (const [x, z, dx, dz] of [
    [12.48, 14.21, 0.78, 0.63],
    [12.83, 14.72, 0, 1],
  ]) {
    pipe(
      [
        [-0.09, 0.168, iron],
        [-0.064, 0.216, bronze],
        [0.035, 0.218, gold],
        [0.073, 0.182, iron],
      ].map(([t, r, c]) => [x + t * dx, 1 - t * 0.34, z + t * dz, r, c]),
      0.17,
      iron,
      10,
    );
  }

  // Bake local bounce in linear space. The archive preserves values above
  // one, useful in the sun shadow at the bottom of the caldera. Limit the
  // amber edge to faces that can see the melt or the caged lamps.
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geometry.setIndex(triangles);
  geometry.computeVertexNormals();
  const normals = geometry.attributes.normal.array;
  const cascades = [
    [4.55, 3.48],
    [14.99, 14.76],
  ];
  for (let i = 0; i < positions.length; i += 3) {
    const x = positions[i],
      y = positions[i + 1],
      z = positions[i + 2];
    let bounce = 0;
    if (y > -0.3 && y < 1.85 && ((x < 14 && z < 8) || (x > 6 && x < 21 && z > 13))) {
      const d = room(x, z).shore;
      if (d < 1.26) {
        const facing = molten(round(x + normals[i] * 0.67), round(z + normals[i + 2] * 0.67));
        bounce = (facing ? 0.22 : 0.067) * exp(-1.81 * max(0, d) - 1.76 * y);
      }
    }
    // Each cascade lights the facing rock well above the waterline.
    for (const [u, v] of cascades) {
      const a = u - x,
        b = 0.57 - y,
        c = v - z,
        dd = a * a + b * b + c * c;
      if (dd > 9) continue;
      const facing = clamp((a * normals[i] + b * normals[i + 1] + c * normals[i + 2]) / sqrt(0.04 + dd));
      bounce += (0.086 + 0.53 * facing) * exp(-0.79 * dd);
    }
    for (const [u, h, v, s] of lamps) {
      const a = u - x,
        b = h - y,
        c = v - z,
        dd = a * a + b * b + c * c;
      if (dd > 2.7) continue;
      const f = clamp((a * normals[i] + b * normals[i + 1] + c * normals[i + 2]) / sqrt(0.01 + dd));
      bounce += s * (0.145 + 0.64 * f) * exp(-dd * 3.24);
    }
    const fade = 1 - 0.62 * smooth(z, 21.78, 24.06);
    pigment[i] = min(2.5, pigment[i] * fade + bounce);
    pigment[i + 1] = pigment[i + 1] * fade + bounce * 0.264;
    pigment[i + 2] = pigment[i + 2] * (0.24 + 0.76 * fade) + bounce * 0.029;
  }

  // Compute normals before splitting the mesh so light stays continuous
  // across the five-tile streaming cells, even on the crater walls.
  const bins = new Map();
  for (let i = 0; i < triangles.length; i += 3) {
    const a = 3 * triangles[i],
      b = 3 * triangles[i + 1],
      c = 3 * triangles[i + 2];
    const x = floor(min(width - 0.5, max(0, (positions[a] + positions[b] + positions[c]) / 3 + 0.5)) / 5);
    const z = floor(
      min(height - 0.5, max(0, (positions[a + 2] + positions[b + 2] + positions[c + 2]) / 3 + 0.5)) / 5,
    );
    const key = x + 64 * z;
    if (!bins.has(key)) bins.set(key, { p: [], c: [], n: [], ix: [], ids: new Map() });
    const bin = bins.get(key);
    for (const j of [a, b, c]) {
      if (!bin.ids.has(j)) {
        bin.ids.set(j, bin.p.length / 3);
        bin.p.push(positions[j], positions[j + 1], positions[j + 2]);
        bin.c.push(pigment[j], pigment[j + 1], pigment[j + 2]);
        bin.n.push(normals[j], normals[j + 1], normals[j + 2]);
      }
      bin.ix.push(bin.ids.get(j));
    }
  }
  const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  for (const { p, c, n, ix } of bins.values()) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
    g.setAttribute("normal", new T.Float32BufferAttribute(n, 3));
    g.setIndex(ix);
    const mesh = new T.Mesh(g, material);
    mesh.name = "Magma Hideout · sentry galleries";
    mesh.castShadow = mesh.receiveShadow = true;
    root.add(mesh);
  }
}
