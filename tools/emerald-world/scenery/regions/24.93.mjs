// Magma Hideout · return shaft. Both 0x309 landings are in the layout,
// but only the western one is wired to other floors. The boring machines
// are solid metatiles, not objects. This room has no object events.
export const name = "Magma Hideout 2F";
export const indoor = true;
export const actors = {};

export default function returnShaft({ T, root, map, random }) {
  const { abs, min, max, cos, sin, exp, hypot, floor, round, PI } = Math;
  const tau = 2 * PI,
    smooth = T.MathUtils.smoothstep;
  const range = (l, h) => l + (h - l) * random();
  const pick = (a) => a[floor(random() * a.length)];
  const clamp = (t) => min(1, max(0, t));
  const bell = (t) => exp(-t * t);
  const pigments = new Map();
  function paint(c) {
    if (c.isColor) return c;
    if (!pigments.has(c)) pigments.set(c, new T.Color(c));
    return pigments.get(c);
  }
  const mix = (a, b, t) => paint(a).clone().lerp(paint(b), clamp(t));
  const tint = (c, f) => paint(c).clone().multiplyScalar(f);
  const coal = 0x201827,
    ink = 0x30253a,
    iron = 0x454052,
    blue = 0x60647b;
  const steel = 0x9293a0,
    silver = 0xc9c7bc,
    bone = 0xffebc3;
  const oxide = 0x692632,
    wine = 0x932437,
    red = 0xce302c,
    enamel = 0xf55b35;
  const bronze = 0x854330,
    copper = 0xc36b38,
    brass = 0xf5ab4d,
    gilt = 0xffda84;
  const amber = new T.Color(2.48, 0.68, 0.088),
    wick = new T.Color(2.5, 1.48, 0.42);
  const sides = [-1, 1];

  // Coordinates below are relative to the top flight of each bore.
  const pos = [],
    rgb = [],
    idx = [],
    lamps = [],
    crowns = [];
  let ox, oz;
  function point(x, y, z, c, k = 1) {
    const a = paint(c);
    rgb.push(a.r * k, a.g * k, a.b * k);
    return pos.push(x + ox, y, z + oz) / 3 - 1;
  }
  function glow(x, y, z, r, strength) {
    lamps.push([x + ox, y, z + oz, r, strength]);
  }
  function quad(a, b, c, d) {
    idx.push(a, b, d, d, b, c);
  }
  function belt(a, b, n) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      quad(a + i, b + i, b + j, a + j);
    }
  }
  function cap(a, n, center, reverse = false) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      if (reverse) idx.push(a + j, center, a + i);
      else idx.push(a + i, center, a + j);
    }
  }

  // Turned pressure vessels, axle housings and machined rings. Each
  // profile stop is [distance along the shaft, radius, pigment].
  function lathe(x, y, z, axis, profile, n = 12, ends = true) {
    const base = pos.length / 3;
    for (const [d, r, c] of profile) {
      const row = pos.length / 3;
      for (let i = 0; i < n; i++) {
        const a = (tau * i) / n,
          u = r * cos(a),
          v = r * sin(a);
        const sheen = 0.86 + 0.12 * cos(a - 0.6) + 0.18 * max(0, cos(2 * a - 0.83)) ** 9;
        if (axis === "z") point(x + u, y - v, z + d, c, sheen);
        else if (axis === "x") point(x + d, y + u, z - v, c, sheen);
        else point(x + u, y + d, z + v, c, sheen);
      }
      if (row !== base) belt(row - n, row, n);
    }
    if (!ends) return;
    const last = pos.length / 3 - n;
    for (const end of [false, true]) {
      const [d, , c] = end ? profile.at(-1) : profile[0];
      const row = end ? last : base;
      cap(
        row,
        n,
        point(x + (axis === "x" ? d : 0), y + (axis === "y" ? d : 0), z + (axis === "z" ? d : 0), c),
        !end,
      );
    }
  }
  function cylinder(x, y, z, axis, l, r, c, n = 10) {
    lathe(
      x,
      y,
      z,
      axis,
      [
        [-l / 2, r, c],
        [l / 2, r, c],
      ],
      n,
    );
  }
  function tube(points, r, c, segments = 12, n = 7, closed = false) {
    const path = new T.CatmullRomCurve3(
      points.map((p) => new T.Vector3(...p)),
      closed,
    );
    const g = new T.TubeGeometry(path, segments, r, n, closed);
    const p = g.attributes.position,
      base = pos.length / 3;
    // Weld both parametric seams before normal generation.
    for (let j = 0; j <= segments - (closed ? 1 : 0); j++) {
      for (let i = 0; i < n; i++) {
        const k = j * (n + 1) + i;
        point(p.getX(k), p.getY(k), p.getZ(k), c);
      }
      if (j) belt(base + (j - 1) * n, base + j * n, n);
    }
    if (closed) belt(base + segments * n - n, base, n);
    g.dispose();
  }
  // Clipped corners, a dark return and a narrow light-catching bevel.
  function casting(x, y, z, w, h, d, c, bevel = 0.034) {
    const r = min(w * 0.24, d * 0.24, h * 0.35, bevel),
      base = pos.length / 3;
    for (const [dy, b, k] of [
      [-h / 2, 0, 0.56],
      [h / 2 - r, 0, 0.95],
      [h / 2, r * 0.78, 1.18],
    ]) {
      const a = w / 2 - b,
        f = d / 2 - b,
        t = min(a * 0.65, f * 0.65, r * 1.4 - b);
      for (const [u, v] of [
        [a, -f + t],
        [a, f - t],
        [a - t, f],
        [-a + t, f],
        [-a, f - t],
        [-a, -f + t],
        [-a + t, -f],
        [a - t, -f],
      ]) {
        point(x + u, y + dy, z + v, c, k);
      }
    }
    belt(base, base + 8, 8);
    belt(base + 8, base + 16, 8);
    cap(base + 16, 8, point(x, y + h / 2, z, c));
    cap(base, 8, point(x, y - h / 2, z, c, 0.52), true);
  }

  // Broken basalt with a tilted crown and a rusty layer just below the
  // rolled edge. A shared outline keeps the faces continuous as it twists.
  function rock(x, y, z, w, h, d, c, small = false) {
    // Reserve the recess behind the liner and its pair of oil lamps.
    if (z > -2 && z < 1.7 && abs(x) > 1.26 && y + h > 0.95) {
      x = Math.sign(x) * max(abs(x), 1.41 + 1.14 * w);
    }
    const n = small ? 5 : floor(range(6, 10)),
      a = range(0, tau);
    const shape = Array.from({ length: n }, (_, i) => {
      const b = a + (tau * (i + range(-0.14, 0.14))) / n;
      return [cos(b) * range(0.83, 1.1), sin(b) * range(0.81, 1.08), range(0.68, 1.21)];
    });
    const lean = range(-0.24, 0.24),
      tilt = range(-0.18, 0.18),
      base = pos.length / 3;
    const seam = 0.62 + 0.11 * sin(x + z * 4);
    const layers = small
      ? [
          [0, 1, 0.51],
          [0.78, 0.71, 1.1],
        ]
      : abs(x) > 9 || z > 14.6 || z < -2
        ? [
            [0, 1, 0.29],
            [0.76, 0.91, 0.86],
            [0.96, 0.55, 1],
          ]
        : [
            [0, 0.98, 0.26],
            [seam, 1, 0.72],
            [seam + 0.052, 0.91, 1.02],
            [seam + 0.084, 0.87, 0.48],
            [0.905, 0.82, 1.14],
            [0.982, 0.61, 1.32],
          ];
    // Pale feldspar follows a single folded bed through adjacent columns.
    const band = bell((abs(x) - 4.8 - 0.93 * sin(z * 0.83)) / 1.75);
    const cooling = clamp(0.38 + 0.48 * band + 0.19 * cos(x * 1.3 + z * 0.71));
    const stone = small ? c : mix(c, 0x262139, cooling);
    const crown = small ? c : mix(stone, 0x80748c, (0.1 + 0.31 * band) * smooth(z, -3, 1));
    for (const [f, r, k] of layers) {
      const row = pos.length / 3;
      for (const [u, v, t] of shape) {
        const edge = abs(u) * 0.045 + sin(v * 4 + x) * 0.055;
        const stratum =
          f === seam + 0.052 ? mix(stone, 0xe3bd91, 0.04 + 0.36 * band ** 2) : f > 0.95 ? crown : stone;
        const px = x + w * (u * r + f * lean),
          pz = z + d * (v * r + 0.082 * f);
        point(px, y + h * f * (1 + tilt * u - edge), pz, stratum, k * t * (0.91 + 0.19 * u));
      }
      if (row > base) belt(row - n, row, n);
    }
    const top = point(x + w * lean, y + h, z + 0.09 * d, crown, 1.1);
    cap(top - n, n, top);
    if (!small && abs(x) < 10 && z < 15 && z > -3) crowns.push([top, w, d]);
  }

  // The cinder floor is worn pale along the real approaches. Shadow
  // collects under the treads of both stationary drills and at the sill.
  const drills = [-4.5, 6.5];
  function ash(x, z) {
    const u = abs(x),
      a = sin(3 * x + z) + 0.66 * cos(4 * z - 1.21 * x);
    const f = sin(x * 8.2 - 4.2 * z + 1.5 * a) * cos(z * 7.8 + 0.4 * x);
    const grain = sin(z * 31 + x * 9) * cos(x * 25 - 13 * z);
    const lane = bell((x + 0.12 * a) / 0.92);
    const branch = bell((z - 12.72 + 0.17 * cos(1.4 * x)) / 0.47);
    const wear = max(lane, 0.75 * branch);
    const lip = min(13.5 - z, 7.5 - u, max(z - 10.5, 0.5 - u, min(1.5 - u, 0.5 - abs(z - 4))));
    const soil = mix(0x774451, 0xc68768, 0.4 + 0.12 * a + 0.11 * f + 0.07 * grain);
    soil.lerp(paint(0xffda9f), clamp(0.68 * wear + 0.1 * f + 0.083 * a));
    soil.lerp(paint(0x472539), 0.92 * (1 - smooth(lip + 0.068 * f, -0.07, 0.56)));
    if (z < 0.25) soil.lerp(paint(0x180f21), 1 - smooth(z, -0.97, 0.25));
    for (const dx of drills) {
      const contact = bell((x - dx) / 1.14) * bell((z - 11.67) / 1.04);
      soil.lerp(paint(coal), min(0.94, 1.48 * contact));
      const tread = bell((abs(x - dx) - 0.7) / 0.19) * bell((z - 12.42) / 0.53);
      soil.lerp(paint(0x6b3637), tread * (0.47 + 0.22 * cos(z * 34)));
    }
    return soil.multiplyScalar(0.94 + 0.05 * a + 0.059 * grain + 0.051 * f);
  }
  function ground() {
    // Widen only at the three-tile rest, then across the drill apron.
    // The same irregular triangulation runs under the stair stringers.
    const pieces = [
      [-0.57, 0.57, -1.5, 3.5],
      [-1.54, 1.54, 3.5, 4.5],
      [-0.57, 0.57, 4.5, 10.5],
      [-7.56, 7.56, 10.5, 13.52],
    ];
    for (let x = 0; x < map.width; x++) {
      if (abs(x - ox) > 16 || map.solid(x, map.height - 1)) continue;
      const u = x - ox,
        v = map.height - 1 - oz;
      pieces.push([u - 0.5, u + 0.5, v - 0.5, v + 0.5]);
    }
    for (const [left, right, top, bottom] of pieces) {
      const nx = round((right - left) * 8),
        nz = round((bottom - top) * 8);
      for (let j = 0; j <= nz; j++)
        for (let i = 0; i <= nx; i++) {
          const x = left + ((right - left) * i) / nx + (i && i < nx && top < 14 ? range(-0.036, 0.036) : 0);
          const z = top + ((bottom - top) * j) / nz + (j && j < nz && top < 14 ? range(-0.036, 0.036) : 0);
          const k = point(x, 0, z, top < 14 ? ash(x, z) : 0x442739);
          if (i && j) quad(k - nx - 2, k - 1, k, k - nx - 1);
        }
    }
  }
  function gravel() {
    for (let i = 0; i < 142; i++) {
      const x = range(-7.48, 7.48),
        z = range(10.48, 13.47);
      const edge = min(13.5 - z, 7.5 - abs(x), z - 10.5, ...drills.map((d) => hypot(x - d, z - 11.5) - 0.91));
      if (abs(x) < 0.66 || (edge > 0.28 && random() < 0.77)) continue;
      for (let j = 0; j < range(2, 7); j++) {
        const u = x + range(-0.25, 0.25),
          v = z + range(-0.15, 0.15);
        if (abs(u) > 7.5 || v > 13.47 || v < 10.51) continue;
        const r = range(0.024, 0.104) * (edge < 0.24 ? 1 : 0.53);
        rock(
          u,
          -0.009,
          v,
          r,
          r * 0.45,
          r * range(0.48, 0.83),
          mix(ash(u, v), pick([0xffdc97, 0x763434, 0x442838, 0xfcaa6a]), 0.62),
          true,
        );
      }
    }
  }

  // A split tongue of lava fans out round the landing. Clip the cooling
  // front of each piece of crust against its neighbours. Pulling the rims
  // apart at different rates exposes actual incandescent fracture walls.
  function current(u, z, s) {
    const channel = 1.35 + 0.085 * z + 0.48 * sin(z * 1.32 + s) + 1.2 * bell((z - 4) / 1.12);
    return bell((u - channel) / 1.13) * smooth(z, 1, 3) * (1 - smooth(z, 8.68, 10.61));
  }
  function lava(s) {
    const seeds = [];
    for (let i = 0; i < 450; i++) {
      const u = range(0.67, 5.15),
        z = range(1.08, 10.41);
      if (seeds.every(([a, b]) => hypot((u - a) * 1.08, z - b) > 0.48)) seeds.push([u, z]);
    }
    for (const [u, z] of seeds) {
      let shape = [
        [0.56, 1],
        [5.36, 1],
        [5.36, 10.5],
        [0.56, 10.5],
      ];
      for (const [a, b] of seeds) {
        const dx = a - u,
          dz = b - z;
        if (dx === 0 && dz === 0) continue;
        const side = ([p, q]) => (p - (u + a) * 0.5) * dx + (q - (z + b) * 0.5) * dz;
        const clipped = [];
        let prev = shape.at(-1),
          f = side(prev);
        for (const v of shape) {
          const g = side(v);
          if (f <= 0 !== g <= 0) {
            const k = f / (f - g);
            clipped.push([prev[0] + k * (v[0] - prev[0]), prev[1] + k * (v[1] - prev[1])]);
          }
          if (g <= 0) clipped.push(v);
          prev = v;
          f = g;
        }
        shape = clipped;
      }
      // Coalesce tiny corners before 1/768 tile packing.
      shape = shape.filter(([x, y], i) => {
        const [a, b] = shape[(i + 1) % shape.length];
        return hypot(x - a, y - b) > 0.006;
      });
      if (s < 0) shape.reverse();
      const hot = current(u, z, s);
      const underRest = shape.some(([a, b]) => a < 1.98 && abs(b - 4) < 1.19);
      const h = min(underRest ? -0.219 : 0.34, range(0.012, 0.34) - 0.31 * hot);
      const basalt = pick([0x453142, 0x322439, 0x29233b, 0x523242, 0x2b2334]);
      const n = shape.length,
        slope = range(-0.22, 0.22),
        retreat = 0.045 + random() ** 3 * 0.45;
      const edges = shape.map(([a, b]) => {
        const heat = current(a, b, s);
        return { a, b, heat, gap: 0.024 + heat * retreat, tilt: slope * (a - u) + range(-0.038, 0.038) };
      });
      for (let j = 0; j < 5; j++) {
        const row = pos.length / 3;
        for (const { a, b, heat, gap, tilt } of edges) {
          const k = [0, gap * 0.64, gap, gap + 0.08, gap + 0.2][j];
          const f = clamp(heat * 1.55);
          const color = [
            mix(coal, wick, heat ** 1.6),
            mix(0x3b1e32, new T.Color(2.41, 0.32, 0.022), f),
            mix(ink, 0xe83112, f),
            mix(basalt, 0xb82d29, f * 0.51),
            paint(basalt),
          ][j];
          const y = [-0.62, -0.52, -0.39 + 0.16 * h, h - 0.082 + tilt * 0.83, h + tilt][j];
          point((a + (u - a) * k) * s, y, b + (z - b) * k, color);
        }
        if (j) belt(row - n, row, n);
      }
      cap(pos.length / 3 - n, n, point(u * s, h + 0.045, z, basalt, range(0.81, 1.28)));
      if (hot > 0.2) glow(s * u, -0.22, z, 1.12, hot * 0.106);
    }
  }

  // Detached tiles at the very bottom of the layout are beyond the
  // solid apron. Keep them low and dark, disconnected from both bores.
  function outcrop() {
    // Roll the back of the cave up into shadow for portrait views.
    // Join both halls at x=32.5 in world space. Extend the opposite
    // edges beyond the corners of the wide landscape view.
    for (let j = 0; j <= 55; j++)
      for (let i = 0; i <= 66; i++) {
        const local = (i - 33) * 0.5 + (i > 0 && i < 66 ? range(-0.15, 0.15) : 0);
        const seam = smooth(abs(local), 12, 16.5);
        const outside = ox === 16 ? i < 33 : i > 33;
        const x = local + (outside ? Math.sign(local) * 8 * seam : 0);
        const z = j * 0.6 - 11 - oz * seam + (j > 0 && j < 55 ? range(-0.19, 0.19) * (1 - seam) : 0);
        const u = abs(x);
        const near = max(u - 7.5, 10.5 - z, z - 13.5);
        const ridge = z < 10.5 ? min((u - 1.4) * 0.71, abs(u + z - 10) * 0.55 + 0.4) : (u - 7.5) * 0.63;
        const fade = smooth(max(u - 9, 2 - z, z - 13), 0, 5.6);
        const w = 0.51 + 0.21 * sin(x * 0.76 + 1.28 * z) + 0.16 * cos(z * 2.3 - x) + range(-0.23, 0.23);
        let y = min(2.85, ridge) * (0.58 + w * 0.52) - 0.23;
        if (z > 13.5) y = min(y, 0.12);
        if (z + oz > 16.6) y = min(y, -0.14);
        if (near < 0.64 || (z > 0.32 && u < 6 && z < 11) || u < 1.75) y = -0.79;
        const c = mix(mix(0x392239, 0x90413a, w), 0x180f21, 0.27 + 0.73 * fade);
        const horizon = 7.6 * smooth(-z - oz, 3, 11);
        const k = point(x, y * (1 - fade) - 0.72 * fade + horizon, z, c, 0.94 - 0.45 * fade);
        if (i && j) quad(k - 68, k - 1, k, k - 67);
      }
    for (const s of sides) {
      // Diagonal rakes of columnar lava following the folded 27b/27c
      // escarpments. Let the central fissure read through to the apron.
      for (let layer = 0; layer < 3; layer++) {
        let z = -4;
        while (z < 13.95) {
          const r = range(0.55, 1.12) * (1 + layer * 0.21);
          const u = max(1.91, min(8.56, 2.55 + z * 0.59)) + layer * 1.38;
          const h = range(1.16, 2.32) + layer * 0.76 - (z > 10 ? 1 : 0);
          const tone = mix(0x412539, 0x9d4536, clamp(0.87 - 0.31 * layer + range(-0.24, 0.23)));
          rock(s * (u + range(-0.17, 0.17)), -0.84, z, r, h + 0.84, r * 1.31, tone);
          if (layer === 0) {
            for (let i = 0; i < 3; i++) {
              const w = range(0.25, 0.63);
              const x = max(z > 10 ? 8.13 : 1.31, u - 0.67 + range(-0.21, 0.19));
              rock(
                s * x,
                -0.81,
                z + range(-0.65, 0.65),
                w,
                h * range(0.22, 0.81) + 0.84,
                w * 1.14,
                pick([0x683142, 0x813437, 0xad5237, 0x53263b]),
              );
            }
          }
          z += 1.19 * r;
        }
      }
      for (let z = 1.3; z < 10.4; z += range(0.56, 0.96)) {
        const u = range(4.8, 5.4);
        rock(s * u, -0.82, min(9.46, z), range(0.59, 1.1), range(1.06, 1.73), 0.88, 0x512438);
      }
      for (let u = 0.97; u < 7.8; u += range(0.32, 0.51)) {
        const r = range(0.26, 0.53);
        rock(s * u, -0.67, 10.02, r, 0.68 + range(0.12, 0.55), 0.43, pick([0x713141, 0x562a3a, 0x933e34]));
      }
      for (let z = 10.67; z <= 13.45; z += 0.44) {
        rock(s * 7.95, -0.79, z, 0.44, range(1.03, 1.59), 0.48, 0x642d39);
      }
      // Low foreground cutaway. All three southern rows remain visible.
      for (let u = 1.06; u < 11.2; u += range(0.29, 0.57)) {
        const r = range(0.24, 0.5);
        rock(s * u, -0.78, 13.96, r, 0.79 + range(0.1, 0.32), 0.47, pick([0x853538, 0x9f4a39, 0x623041]));
        rock(s * u, -0.91, 14.65, r * 1.68, range(0.8, 1.16), 0.84, 0x472339);
      }
      for (let i = 0; i < 42; i++) {
        const u = range(0.99, 10.2),
          z = range(15, 18.7),
          r = range(0.32, 0.97);
        rock(
          s * u,
          -0.98,
          min(16.31 - oz, z),
          r,
          range(0.69, 1.23),
          r * 0.82,
          mix(0x3b2032, coal, (z - 15) / 2.9),
        );
      }
    }
  }

  // The same caldera badge on the boiler jackets and the tunnel crown.
  function peak(x, y, z, size, c) {
    function stamp(poly) {
      const pts = poly.map(([u, v]) => point(x + u * size, y + v * size, z, c));
      for (let i = 1; i < pts.length - 1; i++) idx.push(pts[0], pts[i], pts[i + 1]);
    }
    stamp([
      [-1, -0.54],
      [-0.52, -0.54],
      [-0.1, 0.46],
      [-0.38, 0.78],
    ]);
    stamp([
      [0.52, -0.54],
      [1, -0.54],
      [0.38, 0.78],
      [0.1, 0.46],
    ]);
    stamp([
      [-0.38, 0.78],
      [0, -0.1],
      [0.38, 0.78],
      [0, 0.47],
    ]);
    stamp([
      [-0.32, -0.54],
      [0.32, -0.54],
      [0, -0.15],
    ]);
  }
  function lamp(x, y, z, r) {
    lathe(
      x,
      y,
      z,
      "y",
      [
        [0, r, iron],
        [0.13 * r, 1.04 * r, copper],
        [0.41 * r, 0.84 * r, bronze],
        [0.56 * r, 0.72 * r, amber],
        [1.61 * r, 0.72 * r, wick],
        [1.8 * r, 0.9 * r, brass],
        [2 * r, 1.02 * r, iron],
        [2.24 * r, 0.62 * r, red],
      ],
      10,
    );
    for (const s of sides)
      cylinder(x + s * r * 0.56, y + 1.05 * r, z + 0.46 * r, "y", 1.27 * r, r * 0.105, bronze, 5);
    glow(x, y + r, z, 1.58, 0.59);
  }

  function stairs() {
    // Seven 2af tiles. Leave z=4 clear all the way across the rest.
    for (let z = 3; z <= 10; z++) {
      if (map.tile(ox, z + oz) !== 0x2af) continue;
      casting(0, -0.06, z, 1.18, 0.136, 1.001, iron);
      for (let j = 0; j < 2; j++) {
        const v = z + (j - 0.5) * 0.5;
        // Recess the backing below the inlay, including after vertex packing.
        casting(0, 0.011, v, 0.982, 0.036, 0.405, iron);
        casting(0, 0.026, v - 0.014, 0.926, 0.018, 0.305, mix(blue, steel, range(0.24, 0.58)));
        casting(0, 0.027, v + 0.17, 0.962, 0.028, 0.065, gilt);
        for (const s of sides) {
          cylinder(s * 0.397, 0.038, v - 0.033, "y", 0.011, 0.028, iron, 6);
          const u = s * range(0.21, 0.34);
          const a = point(u, 0.032, v + 0.064, silver);
          idx.push(a, point(u - 0.019, 0.038, v + 0.148, silver), point(u + 0.033, 0.038, v + 0.148, bone));
        }
      }
      for (const s of sides) {
        casting(s * 0.528, 0.01, z, 0.117, 0.14, 1, blue);
        casting(s * 0.571, 0.082, z, 0.025, 0.029, 0.97, silver);
      }
    }
    for (const s of sides) {
      for (const [a, b, count] of [
        [2.56, 3.43, 1],
        [4.59, 10.36, 4],
      ]) {
        const x = s * 0.649,
          m = (a + b) * 0.5;
        casting(x, -0.236, m, 0.183, 0.59, b - a + 0.24, ink);
        cylinder(x, 0.193, m, "z", b - a, 0.047, bronze);
        cylinder(x, 0.352, m, "z", b - a, 0.037, enamel);
        for (let i = 0; i <= count; i++) {
          const z = a + ((b - a) * i) / count;
          casting(x, 0.177, z, 0.114, 0.47, 0.126, red);
          casting(x, 0.081, z, 0.16, 0.13, 0.174, iron);
          casting(x, 0.383, z, 0.137, 0.064, 0.149, brass);
          if (i === count || i === 0) lamp(x, 0.418, z, 0.096);
          else casting(x, 0.301, z, 0.132, 0.049, 0.133, amber);
        }
      }
      // Return the side plates round the small midway shelf.
      for (const z of [3.45, 4.55]) casting(s * 1.123, 0.005, z, 0.91, 0.158, 0.12, bronze);
      casting(s * 1.556, 0.003, 4, 0.15, 0.18, 1.23, iron);
      for (let i = 0; i < 9; i++) {
        const r = range(0.043, 0.165);
        rock(s * range(1.19, 1.47), -0.019, range(3.58, 4.42), r, r * 0.46, r * 0.61, 0xba764b, true);
      }
      // Low steam main emerges from the lava tube, secured to the run.
      const p = [
        [1.36, -0.51, 5.41],
        [1.16, 0.14, 5.94],
        [0.95, 0.19, 6.63],
        [0.95, 0.19, 9.43],
        [1.22, 0.33, 9.84],
        [1.92, 0.34, 9.86],
        [2.55, 0.02, 9.75],
      ];
      tube(
        p.map(([u, y, z]) => [s * u, y, z]),
        0.118,
        red,
        25,
        10,
      );
      for (let j = 0; j < 3; j++) {
        const z = 6.88 + j * 1.12;
        cylinder(0.95 * s, 0.19, z, "z", 0.126, 0.152, iron);
        cylinder(0.95 * s, 0.19, z + 0.047, "z", 0.035, 0.156, brass);
      }
    }
  }

  function arrow(z, d) {
    // Raised enamel inlays, just clear of the sole plane.
    for (const k of [-0.108, 0.108])
      for (const s of sides) {
        const v = z + k * d;
        const a = point(0, 0.043, v + 0.154 * d, wick),
          b = point(0, 0.043, v + 0.022 * d, brass);
        const p = point(s * 0.29, 0.043, v - 0.116 * d, brass),
          q = point(s * 0.29, 0.043, v + 0.016 * d, amber);
        if (d * s > 0) quad(a, q, p, b);
        else quad(b, p, q, a);
      }
    glow(0, 0.13, z, 1.24, 0.36);
  }

  function adit(active) {
    // Half-round tunnel liner. Recede into the wall behind the last
    // open cell so neither the arch nor its badge passes over the actor.
    const back = active ? -0.82 : 0.15;
    function arch(r, front, depth, c, inner = false) {
      let last;
      for (let i = 0; i <= 16; i++) {
        const a = (i * PI) / 16,
          u = cos(a) * r,
          y = 1.02 + sin(a) * r;
        const p = point(u, y, back + front, c);
        point(u, y, back + front - depth, c, 0.53);
        if (i) {
          if (inner) quad(p, p + 1, last + 1, last);
          else quad(last, last + 1, p + 1, p);
        }
        last = p;
      }
    }
    function arcFace(r1, r2, z1, z2, c, n = 16) {
      for (let i = 0; i <= n; i++) {
        const a = (PI * i) / n;
        const p = point(r1 * cos(a), 1.02 + r1 * sin(a), back + z1, c, 0.63);
        point(r2 * cos(a), 1.02 + r2 * sin(a), back + z2, c, 1.09);
        if (i) quad(p - 2, p - 1, p + 1, p);
      }
    }
    casting(0, 0.9, back - 1.42, 2.63, 2.76, 0.1, 0x100b19);
    casting(0, -0.11, back - 0.5, 2.1, 0.184, 1.72, ink);
    arch(0.89, 0.18, 1.59, 0x362134, true);
    arch(1.53, 0.15, 0.8, oxide);
    arcFace(0.88, 0.94, 0.18, 0.24, brass);
    arcFace(0.94, 1.39, 0.24, 0.25, red);
    arcFace(1.39, 1.46, 0.25, 0.13, enamel);
    arcFace(1.46, 1.54, 0.13, 0.05, iron);
    for (let i = 1; i < 12; i++) {
      const a = (PI * i) / 12;
      cylinder(1.17 * cos(a), 1.02 + 1.17 * sin(a), back + 0.275, "z", 0.088, 0.065, silver, 6);
    }
    for (const s of sides) {
      casting(1.2 * s, 0.47, back - 0.44, 0.628, 1.13, 1.35, oxide);
      casting(s * 1.17, 0.51, back + 0.17, 0.48, 1.08, 0.23, red);
      for (const y of [0.14, 0.95]) casting(1.17 * s, y, back + 0.163, 0.59, 0.17, 0.32, iron);
      casting(1.19 * s, 0.64, back + 0.411, 0.44, 0.21, 0.34, bronze);
      lamp(1.19 * s, 0.75, back + 0.427, 0.186);
      for (let j = 0; j < 4; j++) {
        rock(s * range(1.76, 2.16), -0.72, back + range(-1.1, 0.08), 0.79, range(2.49, 3.48), 0.85, 0x833637);
      }
      for (let j = 0; j < 6; j++) {
        const z = j * 0.49 + 0.11,
          r = range(0.36, 0.56);
        rock(s * (0.55 + r), -0.81, z, r, min(1.13 + 0.42 * j, range(1.23, 1.78)), 0.53, 0x6f2e36);
      }
      for (let j = 0; j < 6; j++)
        rock(s * range(0.24, 2.42), -0.21, back - 1.81, 0.93, range(2.44, 3.63), 0.82, 0x5a2837);
    }
    casting(0, 2.25, back + 0.235, 1.08, 0.801, 0.28, iron, 0.106);
    casting(0, 2.25, back + 0.383, 0.972, 0.69, 0.092, wine);
    peak(0, 2.24, back + 0.439, 0.43, gilt);
    if (active) arrow(1, -1);
  }
  function lowerSill(active) {
    // A bright south lip, looking down into the return tunnel to 3F.
    casting(0, -0.11, 13.49, 1.68, 0.236, 0.284, steel);
    for (let j = 0; j < 6; j++) {
      const z = 13.77 + j * 0.24,
        y = -0.074 - j * 0.107;
      casting(0, y - 0.09, z, 1.53, 0.18, 0.246, mix(blue, coal, j / 4));
      casting(0, y, z - 0.092, 1.42, 0.012, 0.041, tint(brass, 1.3 * bell(j / 2)));
    }
    for (const s of sides) {
      casting(0.89 * s, -0.043, 13.812, 0.296, 0.46, 0.627, red);
      casting(0.89 * s, 0.17, 13.8, 0.33, 0.081, 0.676, iron);
      lamp(0.89 * s, 0.211, 13.69, 0.123);
      for (let j = 0; j < 4; j++)
        rock(s * 1.14, -0.83, 14.14 + j * 0.35, 0.36, 0.99 - j * 0.17, 0.44, 0x622639);
    }
    if (active) {
      casting(0, -0.019, 13.112, 0.94, 0.084, 0.722, oxide);
      casting(0, 0.019, 13.112, 0.844, 0.026, 0.646, iron);
      arrow(13.112, 1);
    }
  }

  function dial(x, y, z, r) {
    const start = pos.length;
    lathe(
      x,
      y,
      z,
      "z",
      [
        [-0.58 * r, 0.78 * r, iron],
        [-0.23 * r, 1.08 * r, iron],
        [-0.09 * r, r, brass],
        [0, 0.94 * r, copper],
        [0.02 * r, 0.84 * r, ink],
        [0.04 * r, 0.78 * r, bone],
      ],
      20,
    );
    for (let j = 0; j <= 10; j++) {
      const a = PI * (1.19 - 0.138 * j);
      const u = r * cos(a),
        v = r * sin(a);
      const k = point(x + 0.48 * u, y + 0.48 * v, z + 0.06 * r, j < 8 ? coal : red);
      point(x + 0.74 * u - 0.053 * v, y + 0.74 * v + 0.053 * u, z + 0.06 * r, j < 8 ? coal : red);
      point(x + 0.74 * u + 0.053 * v, y + 0.74 * v - 0.053 * u, z + 0.06 * r, j < 8 ? coal : red);
      idx.push(k, k + 2, k + 1);
    }
    const a = range(0.61, 2.36),
      u = r * cos(a),
      v = r * sin(a);
    const k = point(x + 0.67 * u, y + 0.67 * v, z + 0.08 * r, red);
    point(x - 0.09 * v, y + 0.09 * u, z + 0.08 * r, wine);
    point(x + 0.09 * v, y - 0.09 * u, z + 0.08 * r, wine);
    idx.push(k, k + 1, k + 2);
    cylinder(x, y, z + 0.106 * r, "z", 0.061 * r, 0.137 * r, iron, 8);
    // Tilt the readable face of the gauge toward the overhead camera.
    for (let i = start; i < pos.length; i += 3) {
      const dy = pos[i + 1] - y,
        dz = pos[i + 2] - oz - z;
      pos[i + 1] = y + 0.8 * dy + 0.6 * dz;
      pos[i + 2] = oz + z - 0.6 * dy + 0.8 * dz;
    }
  }
  function boiler(dx) {
    const s = Math.sign(dx),
      x = dx - 0.42 * s,
      z = 9.13;
    casting(x, 0.202, z, 1.81, 0.55, 1.69, iron, 0.14);
    lathe(
      x,
      0,
      z,
      "y",
      [
        [0.41, 0.788, coal],
        [0.54, 0.835, iron],
        [0.63, 0.804, copper],
        [0.696, 0.73, wine],
        [0.78, 0.73, wine],
        [1.51, 0.73, red],
        [1.82, 0.73, oxide],
        [1.99, 0.71, blue],
        [2.045, 0.708, silver],
        [2.08, 0.686, iron],
        [2.18, 0.636, wine],
        [2.34, 0.46, enamel],
        [2.4, 0.33, red],
        [2.43, 0.26, bronze],
        [2.45, 0.14, bronze],
      ],
      20,
    );
    for (const y of [0.827, 1.747]) {
      lathe(
        x,
        y,
        z,
        "y",
        [
          [-0.105, 0.725, oxide],
          [-0.072, 0.771, iron],
          [0.043, 0.78, blue],
          [0.081, 0.768, silver],
          [0.099, 0.72, oxide],
        ],
        18,
        false,
      );
      for (let j = 0; j < 7; j++) {
        const a = ((j + 0.5) * PI) / 7;
        cylinder(x + 0.797 * cos(a), y, z + 0.775 * sin(a), "z", 0.061, 0.044, brass, 6);
      }
    }
    peak(x, 1.259, z + 0.739, 0.405, bone);
    const pipe = x - 0.886 * s;
    tube(
      [
        [x, 1.78, z - 0.31],
        [x, 2.54, z - 0.46],
        [pipe, 2.54, z - 0.43],
        [pipe, 1.94, z - 0.34],
        [pipe, 0.88, z + 0.42],
        [pipe, 0.65, 9.91],
        [dx - 0.67 * s, 0.65, 10.37],
        [dx - 0.67 * s, 0.61, 10.86],
      ],
      0.127,
      copper,
      30,
      9,
    );
    for (const u of [-0.88, 0.88]) {
      casting(x + u, 1.25, z, 0.232, 1.62, 0.38, iron);
      casting(x + u, 1.34, z + 0.196, 0.157, 1.13, 0.056, wine);
      for (let i = 0; i < 5; i++)
        casting(x + u, 1.02 + 0.145 * i, z + 0.243, 0.087, 0.084, 0.027, i === 4 ? oxide : amber);
    }
    cylinder(x, 2.447, z, "y", 0.36, 0.172, bronze);
    cylinder(x, 2.635, z, "y", 0.072, 0.12, steel, 8);
    tube(
      Array.from({ length: 12 }, (_, i) => [
        x + 0.313 * cos((i * tau) / 12),
        2.611,
        z + 0.313 * sin((i * tau) / 12),
      ]),
      0.038,
      brass,
      20,
      6,
      true,
    );
    for (const a of [0, PI / 2, PI, PI * 1.5]) {
      tube(
        [
          [x, 2.604, z],
          [x + 0.312 * cos(a), 2.604, z + 0.312 * sin(a)],
        ],
        0.024,
        bronze,
        2,
        5,
      );
    }
    dial(x, 2.162, z + 0.65, 0.288);
    // Double feed to the rock face and return hose to the drive motor.
    for (const [j, r, c] of [
      [0, 0.149, red],
      [1, 0.087, brass],
    ]) {
      const v = z - 0.18 - j * 0.357;
      tube(
        [
          [x, 1.18, v],
          [x + s * 1.36, 1.18, v],
          [x + s * 1.73, 1.3, v - 0.27],
          [x + s * 1.87, 1.38, v - 1.56],
          [x + s * 2.04, 1.69, v - 2.91],
          [x + s * 3, 1.84, v - 3.87],
        ],
        r,
        c,
        24,
        9,
      );
      cylinder(x + 1.2 * s, 1.18, v, "x", 0.12, r * 1.29, blue);
    }
    tube(
      [
        [x + s * 0.61, 1.08, z + 0.19],
        [dx + s * 0.6, 1.1, 9.8],
        [dx + s * 0.67, 0.94, 10.48],
        [dx + s * 0.67, 0.66, 10.93],
      ],
      0.094,
      red,
      13,
      8,
    );
    cylinder(dx + s * 0.67, 0.79, 10.786, "y", 0.12, 0.152, brass);
  }

  function auger(x) {
    // A tapered Archimedean flight. Four ridges across the strip give it
    // a sheared steel face, silver cutting edge and a blue return bevel.
    const z = 11.527,
      y = 0.731,
      length = 0.927;
    lathe(
      x,
      y,
      z,
      "z",
      [
        [0, 0.42, ink],
        [0.084, 0.437, brass],
        [0.147, 0.398, iron],
        [0.179, 0.298, steel],
        [0.25, 0.284, blue],
        [length, 0.022, iron],
      ],
      16,
    );
    for (let i = 0; i <= 56; i++) {
      const t = i / 56,
        a = t * PI * 5.16,
        u = cos(a),
        v = -sin(a),
        p = pos.length / 3;
      const r = (1 - t) * 0.334 + 0.025;
      for (const [extra, b, c] of [
        [-0.054, 0, ink],
        [-0.016, 0.097, blue],
        [0.016, 0.1, silver],
        [0.047, 0, steel],
      ]) {
        const w = r + b * (1 - t ** 3);
        point(x + w * u, y + w * v, z + 0.162 + (length - 0.224) * t + extra, c);
      }
      if (i) for (let j = p; j < p + 3; j++) quad(j - 4, j - 3, j + 1, j);
    }
  }

  function driller(x) {
    boiler(x);
    casting(x, 0.296, 11.318, 1.66, 0.445, 1.46, ink, 0.123);
    for (const s of sides) {
      const u = x + s * 0.692;
      casting(u, 0.29, 11.488, 0.488, 0.609, 1.883, coal, 0.124);
      // Linked shoes wrap up over the idler under the fender.
      for (let i = 0; i < 7; i++) {
        casting(u, 0.571, 10.715 + 0.257 * i, 0.491, 0.082, 0.173, iron);
        if (i < 3) casting(u, 0.119 + i * 0.164, 12.421, 0.472, 0.093, 0.062, blue);
      }
      casting(u, 0.644, 11.427, 0.505, 0.288, 1.594, steel, 0.107);
      casting(u, 0.788, 11.467, 0.438, 0.069, 1.32, red);
      for (const v of [10.981, 11.955]) {
        casting(u, 0.816, v, 0.475, 0.071, 0.109, iron);
        for (const side of sides) cylinder(u + 0.159 * side, 0.868, v, "y", 0.034, 0.04, silver, 6);
      }
      cylinder(u, 0.643, 12.243, "z", 0.101, 0.143, bronze);
      cylinder(u, 0.643, 12.303, "z", 0.044, 0.099, wick);
      glow(u, 0.482, 12.36, 0.91, 0.34);
      cylinder(x + 0.489 * s, 0.732, 11.13, "x", 0.221, 0.344, iron);
    }
    lathe(
      x,
      0.731,
      11.1,
      "z",
      [
        [-0.542, 0.299, iron],
        [-0.42, 0.426, blue],
        [-0.278, 0.511, silver],
        [0.247, 0.511, silver],
        [0.37, 0.496, steel],
        [0.494, 0.39, iron],
      ],
      16,
    );
    casting(x, 1.166, 11.056, 0.593, 0.209, 0.671, iron, 0.065);
    for (let j = 0; j < 4; j++) casting(x, 1.271, 10.831 + 0.132 * j, 0.427, 0.061, 0.079, steel);
    for (let j = 0; j < 10; j++) {
      const a = (j * PI) / 5;
      cylinder(x + 0.425 * cos(a), 0.731 + 0.425 * sin(a), 11.553, "z", 0.116, 0.046, bronze, 6);
    }
    auger(x);
  }

  // Sulphur-stained quartz in the scoria. Paint the brightest clusters
  // by the pale glints in the cartridge wall. The needles grow out of
  // actual crown vertices, so a change in the rock cannot leave them aloft.
  function minerals() {
    ox = oz = 0;
    for (const [top, w, d] of crowns) {
      const x = pos[top * 3],
        y = pos[top * 3 + 1],
        z = pos[top * 3 + 2];
      const u = min(abs(x - 16), abs(x - 49));
      if (u < 1.82 || (z > 6.6 && u < 7.6 && z < 12) || y < 0.08) continue;
      const glint = round(z) >= 0 && [0x323, 0x331].includes(map.tile(round(x), round(z)));
      const ore = glint || (w > 0.59 && random() < 0.105 && z < 9);
      if (!ore && random() < 0.83) continue;
      const rangeX = min(0.34, w * 0.47);
      for (let i = 0, count = ore ? 6 : 4; i < count; i++) {
        const offset = range(-rangeX, rangeX),
          v = range(-0.29, 0.29) * d;
        const r = range(0.045, 0.132),
          a = range(0, tau);
        const h = ore ? r * range(2.4, 4.6) : r * range(0.42, 1.42);
        const lean = offset * h * 1.89;
        const base = pos.length / 3;
        const face = ore ? pick([brass, 0x91a7b3, 0xc6d5ce]) : pick([0x513144, 0x623747, 0x30283c]);
        for (const f of [0, 1])
          for (let j = 0; j < 5; j++) {
            const t = a + (j * tau) / 5,
              b = r * (1 - f * 0.17);
            point(
              x + offset + f * lean + b * cos(t),
              y - 0.24 + f * (h + 0.202 - 0.047 * sin(t)),
              z + v + b * 0.75 * sin(t),
              f ? face : ink,
              0.92 + 0.3 * cos(t * 2),
            );
          }
        belt(base, base + 5, 5);
        cap(base + 5, 5, point(x + offset + lean * 1.26, y + h + r * 0.53, z + v, ore ? bone : 0xb35a38));
      }
      if (ore) glow(x, y + 0.09, z, 1.34, 0.223);
    }
  }

  function scatter() {
    // Loose welded clinker tails off into fine specks inside the
    // walkable boundary. Leave both exit markings completely clear.
    for (const s of sides) {
      for (const v of [10.5, 13.5]) {
        let u = 1.36;
        while (u < 7.55) {
          const r = range(0.085, 0.294),
            side = v === 10.5 ? 1 : -1;
          const edge = v + side * (0.013 - 0.84 * r + 0.026 * sin(u * 3.2 + v));
          rock(
            s * u,
            -0.105,
            edge,
            r * 1.32,
            0.105 + r * range(0.41, 0.9),
            r,
            pick([0x612d35, 0x863834, 0x5d2733, 0x432036]),
            true,
          );
          u += r * range(1.14, 2.6);
        }
      }
    }
    for (let i = 0; i < 196; i++) {
      const x = range(-7.48, 7.48),
        z = range(10.56, 13.45);
      if (abs(x) < 0.56 || (z < 12.51 && drills.some((u) => abs(x - u) < 1))) continue;
      for (let j = 0; j < 4; j++) {
        const u = x + range(-0.23, 0.23),
          v = z + range(-0.06, 0.06);
        if (abs(u) > 7.48 || v > 13.45) continue;
        const r = 0.011 + 0.056 * random() ** 3,
          b = r * range(0.31, 0.58);
        const c = mix(ash(u, v), random() < 0.61 ? 0x763d39 : 0xffdb94, range(0.29, 0.67));
        const a = point(u - r, 0.004, v, c);
        point(u + r * 0.26, 0.006, v + b, c, 0.79);
        point(u + r, 0.004, v, c);
        point(u - r * 0.42, 0.004, v - b, c, 1.21);
        quad(a, a + 1, a + 2, a + 3);
      }
    }
  }

  function farWall() {
    // Step the silhouette up in three overlapping courses beyond the
    // arch. Only the last course reaches the back of the cutaway.
    for (let row = 0; row < 3; row++) {
      const z = -4.15 - 2.35 * row;
      for (let x = -11; x < 11.6; x += range(1.05, 1.86)) {
        const y = 0.23 + row * 1.67;
        const c = mix(0x642739, 0x291932, 0.32 * row + range(0.07, 0.42));
        rock(x, y - 0.95, z + range(-0.47, 0.47), range(0.86, 1.74), range(3.64, 5.32), 1.59, c);
      }
    }
    for (const s of sides)
      for (let z = -0.5; z < 15; z += range(0.86, 1.62)) {
        const u = range(11.6, 13.15);
        rock(s * u, -0.91, z, range(1.16, 1.86), range(2.56, 4.87), 1.7, 0x382037);
      }
  }

  // Find both copies of the alcove from the lower threshold and check
  // the four fixed machines against the cartridge, independently of warps.
  const halls = [];
  for (let z = 0; z < map.height; z++)
    for (let x = 0; x < map.width; x++) {
      if (map.tile(x, z) === 0x309) halls.push([x, z - 13]);
    }
  for ([ox, oz] of halls) ground();
  const groundEnd = idx.length;
  for ([ox, oz] of halls) {
    const warpAt = (z) => map.warps.some((w) => w.x === ox && w.z === oz + z);
    gravel();
    outcrop();
    for (const s of sides) lava(s);
    stairs();
    adit(warpAt(1));
    lowerSill(warpAt(13));
    for (const u of drills) {
      if (map.tile(ox + u - 0.5, oz + 11) === 0x358 && map.solid(ox + u - 0.5, oz + 11)) driller(u);
    }
  }
  minerals();
  for ([ox, oz] of halls) {
    scatter();
    farWall();
  }

  // Bounce a little amber back onto nearby geometry, in linear colour.
  // Limit to the range carried by the field pack's square-root encoding.
  for (let i = 0; i < pos.length; i += 3) {
    let bounce = 0;
    for (const [x, y, z, r, power] of lamps) {
      const dx = pos[i] - x;
      if (abs(dx) > r) continue;
      const dy = pos[i + 1] - y,
        dz = pos[i + 2] - z;
      const d2 = dx * dx + dy * dy + dz * dz;
      if (d2 < r * r) bounce += (power * (1 - d2 / (r * r)) ** 2) / (1 + 3 * d2);
    }
    rgb[i] = min(2.5, rgb[i] + bounce);
    rgb[i + 1] = min(2.5, rgb[i + 1] + bounce * 0.219);
    rgb[i + 2] = min(2.5, rgb[i + 2] + bounce * 0.027);
  }

  // Smooth each continuous surface before dividing into the compiler's
  // culling cells. Only the walkable ash uses the field's ground shader.
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geometry.setIndex(idx);
  geometry.computeVertexNormals();
  const normals = geometry.attributes.normal.array;
  const chunks = new Map();
  for (let i = 0; i < idx.length; i += 3) {
    const a = 3 * idx[i],
      b = 3 * idx[i + 1],
      c = 3 * idx[i + 2];
    const cx = floor((pos[a] + pos[b] + pos[c] + 1.5) / 15);
    const cz = floor((pos[a + 2] + pos[b + 2] + pos[c + 2] + 1.5) / 15);
    const kind = i < groundEnd ? 6 : 0,
      key = [cx, cz, kind].join();
    if (!chunks.has(key)) chunks.set(key, { kind, p: [], n: [], col: [], indices: [], ids: new Map() });
    const cell = chunks.get(key);
    for (let j = i; j < i + 3; j++) {
      const k = idx[j] * 3;
      if (!cell.ids.has(k)) {
        cell.ids.set(k, cell.p.length / 3);
        cell.p.push(pos[k], pos[k + 1], pos[k + 2]);
        cell.col.push(rgb[k], rgb[k + 1], rgb[k + 2]);
        cell.n.push(normals[k], normals[k + 1], normals[k + 2]);
      }
      cell.indices.push(cell.ids.get(k));
    }
  }
  const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  for (const { kind, p, n, col, indices } of chunks.values()) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    g.setAttribute("normal", new T.Float32BufferAttribute(n, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(col, 3));
    g.setIndex(indices);
    const mesh = new T.Mesh(g, material);
    mesh.userData.fieldMaterial = kind;
    mesh.name = kind === 6 ? "Magma Hideout · cinder" : "Magma Hideout · lower works";
    mesh.castShadow = !kind;
    mesh.receiveShadow = true;
    root.add(mesh);
  }
}
