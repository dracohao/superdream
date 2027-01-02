// Underwater Route 128. The two little basins are reached by Dive from above.
// Their background events are hidden finds, and the submarine is in 24.26.
export const name = "Underwater Route 128";
export const actors = {};

export default function route128(brush) {
  const { T, root, map, random } = brush;
  const { width, height } = map;
  const { x: gateX, z: gateZ } = map.warps[0];
  const { PI, sin, cos, abs, max, min, floor, round, hypot, sqrt } = Math;
  const { lerp, smoothstep: smooth } = T.MathUtils;
  const tau = 2 * PI;
  const rand = (a, b) => lerp(a, b, random());
  const pick = (xs) => xs[floor(random() * xs.length)];
  const grain = Float32Array.from({ length: 4096 }, () => random() - 0.5);
  function noise(x, z) {
    const i = floor(x),
      j = floor(z),
      k = i + 89 * j;
    const a = smooth(x - i, 0, 1),
      b = smooth(z - j, 0, 1);
    return lerp(
      lerp(grain[k & 4095], grain[(k + 1) & 4095], a),
      lerp(grain[(k + 89) & 4095], grain[(k + 90) & 4095], a),
      b,
    );
  }

  // The dive lens uses the outdoor camera. Replace the meadow pass locally
  // and keep the north edge flush with Route 127's last row.
  if (brush.terrain) brush.terrain = () => {};
  const palette = new Map(),
    cells = new Map();
  function tint(c) {
    if (c.isColor) return c;
    if (!palette.has(c)) palette.set(c, new T.Color(c));
    return palette.get(c);
  }
  const mix = (a, b, u) => tint(a).clone().lerp(tint(b), u);
  let mesh;
  function cell(x, z, kind = 0) {
    const key = [floor((x + 0.5) / 5), floor((z + 0.5) / 5), kind].join();
    if (!cells.has(key)) cells.set(key, { kind, p: [], c: [], i: [] });
    mesh = cells.get(key);
  }
  function vertex(x, y, z, color, gain = 1) {
    const { r, g, b } = tint(color);
    mesh.c.push(gain * r, gain * g, gain * b);
    return mesh.p.push(x, y, z) / 3 - 1;
  }
  function tri(a, b, c) {
    mesh.i.push(a, b, c);
  }
  function quad(a, b, c, d) {
    mesh.i.push(a, b, c, a, c, d);
  }
  // Rings run from +x towards +z, bottom to top.
  function join(lo, hi, n) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      quad(lo + i, hi + i, hi + j, lo + j);
    }
  }
  function cap(ring, center, n) {
    for (let i = 0; i < n; i++) tri(ring + i, center, ring + ((i + 1) % n));
  }

  const swim = (x, z) => x >= 0 && x < width && z < height && !map.solid(x, max(z, 0));
  const lanes = [];
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      if (swim(x, z)) lanes.push([x, z]);
    }
  // Rounded tile distance, positive on the rock side of the shoreline.
  // The extra recess only extends northwards, into the cavern wall.
  function shore(x, z, radius = 3) {
    const i = round(x),
      j = round(z),
      open = swim(i, j);
    let d = radius * radius;
    for (let v = j - radius; v <= j + radius; v++) {
      for (let u = i - radius; u <= i + radius; u++) {
        if (open === swim(u, v)) continue;
        const dx = max(0, abs(u - x) - 0.5),
          dz = max(0, abs(v - z) - 0.5);
        d = min(d, dx * dx + dz * dz);
      }
    }
    if (open) return -sqrt(d);
    return min(sqrt(d), max(0, abs(x - gateX) - 1.04, abs(z - gateZ + 0.76) - 1.09));
  }
  function mouth(x, z) {
    return hypot((x - gateX) * 0.82, z - gateZ + 0.63);
  }
  // Clearance under the ray to the camera due south, including its sideways
  // bias. Keep the near lip low even at diagonal corners of a passage.
  function clearance(x, z, r = 0) {
    for (let j = floor(z); j > z - 8; j--) {
      for (let i = Math.ceil(x - r - 0.68); i <= x + r + 0.68; i++) {
        if (swim(i, j)) return max(0.36, 0.22 + 0.84 * (z - j - r));
      }
    }
    return 7;
  }
  const dusk = 0x141834,
    basalt = 0x353457,
    slate = 0x53587d;
  const enamel = 0x69b6c7,
    ink = 0x080e20,
    saffron = 0xffac39;
  const pearl = 0xffefd0,
    hot = 0xff572c;
  const ledges = [0x46557c, 0x55557d, 0x734e70, 0x3b6581, 0x446589];
  const crowns = [0x6196ac, 0x67a8b6, 0x7778a2, 0x967f9b, 0x65919f];

  // The ash gets swept into ripples. Broad bands of pale shell sand catch
  // the moving light in DiveLight, with a cooler falloff under the cliffs.
  function sand(x, z, d) {
    const tide = noise(0.48 * x, 0.51 * z);
    const silt = noise(2.2 * x + tide, 2.8 * z);
    const lee = d + 0.31 * silt + 0.47 * tide;
    const wave = 13 * z + 4.3 * x + 4 * tide + 1.7 * sin(1.7 * x + 0.4 * z) + 0.88 * silt;
    const ripple = (0.5 + 0.5 * cos(wave)) ** 5 * (0.5 + noise(x, z * 0.76));
    const wash = smooth(lee, 0.07, 1.43);
    const c = mix(0x313a65, 0x629cb0, smooth(lee, -0.14, 0.71));
    c.lerp(tint(0xf5cf99), wash * (0.77 + 0.42 * tide));
    c.lerp(tint(0xf8ecc4), 0.49 * ripple * wash);
    const throat = hypot(x - gateX, (z - gateZ + 0.3) * 0.77);
    // Two tongues of iron-rich sand wash out of the vent field.
    const drift = abs(x - gateX + 0.42 * tide) - 0.79 - 0.44 * (z - gateZ);
    const ochre = (1 - smooth(abs(drift + 0.23 * silt), 0.06, 0.61)) * (1 - smooth(throat, 1, 3.65));
    c.lerp(tint(0xea8350), ochre * (0.64 + 0.33 * ripple) * smooth(z - gateZ, 0.35, 1.1));
    c.lerp(tint(ink), 1 - smooth(throat, 0.56, 1.84));
    for (const p of map.signs) {
      const r = hypot(x - p.x, z - p.z);
      if (r < 0.65) c.lerp(tint(0x473864), 1 - smooth(r, 0.08, 0.4));
    }
    return c.multiplyScalar(
      (0.58 + 0.42 * smooth(d, 0, 0.56)) *
        (0.91 + 0.45 * tide + 0.27 * silt + 0.19 * noise(8 * x, 9 * z) - 0.14 * ripple),
    );
  }
  function bank(x, z, d) {
    const a = noise(0.51 * x, 0.49 * z),
      b = noise(1.6 * x, 1.27 * z);
    const h = min(clearance(x, z), (0.36 + 0.67 * d) * (1 + 0.96 * a + 0.39 * b));
    return h * smooth(d, 0, 0.52);
  }
  // Share all interior samples within each culling cell. The outer ridge
  // fades into deep blue, well beyond the last reachable camera position.
  const samples = new Map();
  for (let z = 0; z < height + 11; z++)
    for (let x = 0; x < width; x++) {
      const wet = swim(x, z),
        n = wet ? 8 : 2;
      cell(x, z, wet ? 1 : 0);
      if (!samples.has(mesh)) samples.set(mesh, new Map());
      const lookup = samples.get(mesh);
      const row = [];
      for (let j = 0; j <= n; j++) {
        let prev;
        for (let i = 0; i <= n; i++) {
          const u = x - 0.5 + i / n,
            v = z - 0.5 + j / n;
          const k = round(u * 8) + 2048 * round(v * 8);
          let id = lookup.get(k);
          if (id === undefined) {
            const d = shore(u, v, wet ? 3 : 5);
            if (wet || d <= 0) id = vertex(u, 0, v, sand(u, v, max(0, -d)));
            else {
              const h = bank(u, v, d);
              const c = mix(dusk, slate, smooth(h, 0, 3));
              id = vertex(u, h, v, c, 0.81 + 0.48 * noise(u * 1.31, v * 1.57));
            }
            lookup.set(k, id);
          }
          const above = row[i];
          if (i && j) quad(prev, row[i - 1], id, above);
          row[i] = id;
          prev = above;
        }
      }
    }
  samples.clear();

  // Rounded, split pebbles, coral nodes and pillows of cooled lava.
  function pebble(x, y, z, r, h, depth, c, n = 6) {
    const start = mesh.p.length / 3,
      phase = random() * tau;
    for (let i = 0; i < n; i++) {
      const a = phase + (tau * i) / n;
      vertex(x + r * cos(a), y, z + depth * sin(a), c, rand(0.33, 0.61));
    }
    for (let i = 0; i < n; i++) {
      const a = phase + (tau * i) / n + 0.25;
      vertex(
        x + r * (0.1 + 0.72 * cos(a)),
        y + h * rand(0.59, 0.86),
        z + depth * 0.73 * sin(a),
        c,
        rand(0.75, 1.11),
      );
    }
    join(start, start + n, n);
    cap(start + n, vertex(x + 0.18 * r, y + h, z - 0.09 * depth, c, 1.19), n);
  }

  // Fractured columnar lava. Each face gets its own normal, fluting,
  // waterline stain and sloping bevel. A broken rim catches the key light.
  function column(x, z, r, h, lean = 0, type = 0) {
    cell(x, z);
    r = min(r, 0.84 * (z + 0.5));
    const n = pick([5, 6, 6, 7]),
      phase = random() * tau;
    const c = pick(ledges),
      top = pick(crowns);
    const taper = type ? rand(0.38, 0.68) : rand(0.69, 1);
    const dz = rand(-0.17, 0.17) * r,
      slope = rand(-0.27, 0.27);
    const ring = [];
    for (let i = 0; i < n; i++) {
      const a = phase + (tau * (i + rand(-0.12, 0.12))) / n;
      const u = cos(a) * r * rand(0.82, 1),
        v = sin(a) * r * rand(0.78, 1);
      const edge = h + min(r, 0.54 * h) * (slope * cos(a) + rand(-0.14, 0.14));
      const f = rand(0.37, 0.66),
        b = min(0.23 * h, r * rand(0.19, 0.39));
      ring.push([
        [x + u, -0.05, z + v],
        [x + u * 0.94 + lean * f, edge * f, z + v * 0.93 + dz * f],
        [x + u * taper + lean, edge - b, z + v * taper + dz],
        [x + u * taper * 0.77 + lean, edge, z + v * taper * 0.77 + dz],
      ]);
    }
    for (let i = 0; i < n; i++) {
      const f = rand(0.65, 1.07),
        k = mesh.p.length / 3;
      const face = [dusk, mix(basalt, c, 0.46), c, top];
      for (const side of [ring[i], ring[(i + 1) % n]]) {
        for (let j = 0; j < 4; j++) vertex(...side[j], face[j], f * rand(0.8, 1.06));
      }
      quad(k, k + 1, k + 5, k + 4);
      quad(k + 2, k + 3, k + 7, k + 6);
      // Bands of mineral scale split the larger faces along a fault.
      // Trace the same cut through adjoining faces, varying the deposits.
      if (h < 1.24 || r < 0.38 || noise(x * 1.4, z) > 0.26) {
        quad(k + 1, k + 2, k + 6, k + 5);
        continue;
      }
      const seam = k + 8;
      const ore = mouth(x, z) < 2.8 ? 0xff9d4c : x > 65 ? 0xb488de : enamel;
      const sheen = 0.25 + 1.17 * smooth(sin(7 * x + 3 * z + i * 1.9), -0.4, 1);
      for (const side of [ring[i], ring[(i + 1) % n]]) {
        const [u, y, v] = side[1],
          [a, b, d] = side[2];
        const level = 0.47 + 0.28 * cos(2 * u + v * 4);
        for (const [t, relief, pigment, gain] of [
          [level - 0.16, 1.01, c, 0.78],
          [level - 0.04, 0.98, dusk, 0.65],
          [level, 1.014, ore, sheen],
          [level + 0.066, 1.022, c, 1.2],
        ]) {
          vertex(
            x + (lerp(u, a, t) - x) * relief,
            lerp(y, b, t),
            z + (lerp(v, d, t) - z) * relief,
            pigment,
            gain,
          );
        }
      }
      quad(k + 1, seam, seam + 4, k + 5);
      for (let j = seam; j < seam + 3; j++) quad(j, j + 1, j + 5, j + 4);
      quad(seam + 3, k + 2, k + 6, seam + 7);
    }
    const lid = mesh.p.length / 3;
    for (const side of ring) vertex(...side[3], top, rand(0.82, 1.16));
    cap(lid, vertex(x + lean, h + 0.067 * r, z + dz, top, 1.19), n);
    return [x + lean, h + 0.06 * r, z + dz, r * taper];
  }

  // Scatter independent fracture centres on both sides of the scarp.
  // A broad pillar may have a shorter splinter growing from its foot.
  const shelf = [],
    fractures = [];
  function scatter(x, z, deep) {
    if (z < 0.05 || mouth(x, z) < 2.54) return;
    const d = shore(x, z, deep ? 6 : 2);
    if (deep ? d < 1 || d > 5.8 : d < 0.23 || d > 0.98) return;
    const r = deep ? min(d + 0.05, rand(0.72, 1.82)) : d + rand(0.07, 0.23);
    if (fractures.some(([u, v, s]) => (x - u) ** 2 + (z - v) ** 2 < (0.71 * (s + r)) ** 2)) return;
    fractures.push([x, z, r]);
    const h = min(
      clearance(x, z, r * 0.84),
      (0.7 + 1.23 * d) * (0.97 + 0.54 * noise(x * 0.46, z * 0.32)) * rand(0.67, 1.5),
    );
    const crest = column(x, z, r, h, r * rand(-0.14, 0.14), deep && random() < 0.41);
    if (d < 2.4) shelf.push(crest);
    if (random() < 0.57) {
      const a = random() * tau,
        u = x + 0.86 * r * cos(a),
        v = z + 0.8 * r * sin(a);
      const s = min(r * rand(0.34, 0.67), shore(u, v) + 0.11);
      if (s > 0.19 && v >= 0) column(u, v, s, min(h * rand(0.42, 0.92), clearance(u, v, s)));
    }
  }
  for (let i = 0; i < 8; i++)
    for (const [x, z] of lanes) {
      scatter(x + rand(-1.34, 1.34), z + rand(-1.34, 1.34), false);
    }
  for (let i = 0; i < 5100; i++) scatter(rand(17, 89), rand(0, 43), true);

  // An old lava tube breached by the sea. The rock splits splay outwards
  // from the throat. Their roots stop behind the warp's approach tile.
  for (const [x, z, r, h, tilt] of [
    [-1.8, -2.1, 1.08, 3.59, -0.75],
    [0.48, -2.47, 1.08, 3.48, 0.2],
    [-0.58, -2.46, 0.91, 4.7, -0.67],
    [1.63, -1.55, 1.1, 3.8, 0.66],
    [2.41, -0.97, 0.97, 2.57, 0.86],
    [-2.26, -0.91, 0.99, 2.71, -0.51],
    [-1.73, -0.49, 0.84, 3.08, -0.65],
    [1.68, -0.49, 0.69, 3.21, 1.04],
    [-2.7, 0.03, 0.65, 2.08, -0.67],
    [2.4, 0.01, 0.66, 1.86, 0.57],
    [-1.65, 0.01, 0.65, 1.42, -0.16],
    [1.65, 0.04, 0.62, 1.22, 0.16],
  ])
    column(gateX + x, gateZ + z, r, h, tilt, 1);

  function cavern() {
    cell(gateX, gateZ);
    const lip = [
      [-1.21, -0.08],
      [-1.07, 0.59],
      [-1.14, 1.32],
      [-0.81, 1.8],
      [-0.64, 2.04],
      [-0.21, 2.26],
      [0.28, 2.19],
      [0.64, 1.93],
      [1, 1.65],
      [1.14, 0.93],
      [1.09, 0.57],
      [1.28, -0.08],
    ];
    // The irregular inner rings recede into near black under the overhang.
    const bands = [
      [0.68, -1.04, ink, 0.07],
      [0.8, -0.85, 0x101735, 0.25],
      [0.88, -0.6, 0x1a2242, 0.47],
      [0.96, -0.18, 0x31294a, 0.68],
      [1, 0.15, 0x974558, 1.54],
      [1.09, 0.22, 0xe28259, 1.72],
      [1.34, 0.09, 0x61547a, 0.93],
      [1.62, -0.43, 0x456689, 1],
      [1.71, -1.21, slate, 0.76],
    ];
    const arch = lip.map(([x, y]) => {
      const split = rand(-0.12, 0.11),
        offset = rand(-0.13, 0.1);
      return bands.map(([s, z, c, f]) => [
        gateX + x * s + split * (s - 1),
        y * s + max(y, 0) * offset * abs(s - 1),
        gateZ + z + split + rand(-0.052, 0.052),
        c,
        f,
      ]);
    });
    const middle = vertex(gateX, 0.62, gateZ - 1.18, ink, 0.04);
    for (let i = 1; i < arch.length; i++) {
      const a = arch[i - 1],
        b = arch[i];
      const v = rand(0.57, 1.18);
      // Split each span into a bevelled basalt wedge. Keep the end
      // sections welded to their neighbours; a broken seam of sulphur
      // runs over the projecting faces just above the copper lip.
      const thrust = 0.097 + 0.068 * cos(4 * i) + (i === 6 ? 0.19 : 0);
      const rows = [
        [0, 0],
        [0.12, 0.76],
        [0.36, 1],
        [0.88, 0.8],
        [1, 0],
      ];
      let prev;
      for (const [t, ridge] of rows) {
        const k = mesh.p.length / 3;
        for (let j = 0; j < bands.length; j++) {
          const [x, y, z, c, f] = a[j],
            next = b[j];
          const push = ridge * thrust * smooth(j, 2, 5) * (1 - smooth(j, 7, 8));
          const seam = j === 5 && ridge ? mix(c, 0xffb34c, 0.65 * ridge) : c;
          vertex(
            lerp(x, next[0], t),
            lerp(y, next[1], t) + push * (j === 7 ? 0.84 : 0.12),
            lerp(z, next[2], t) + push,
            seam,
            f * v * lerp(0.46, 1.19, ridge),
          );
          const q = k + j;
          if (prev !== undefined) {
            if (j) quad(prev + j - 1, q - 1, q, prev + j);
            else tri(middle, q, prev);
          }
        }
        prev = k;
      }
    }
    // Tiny roof teeth break the bright edge of the opening.
    for (const i of [3, 4, 7, 8]) {
      const [x, y, z] = arch[i][4],
        s = rand(0.09, 0.16);
      const pt = vertex(x + 0.03, y - rand(0.19, 0.36), z - 0.09, 0xb56d65);
      for (let j = 0; j < 5; j++) {
        const a = (tau * j) / 5;
        vertex(x + s * cos(a), y + 0.18, z - 0.09 + s * sin(a), 0x443452);
      }
      for (let j = 0; j < 5; j++) tri(pt, pt + 1 + j, pt + 1 + ((j + 1) % 5));
    }
  }
  cavern();

  // Bubble skins are open to the background. Two crescents pick up the
  // overhead glint and a dim bounce from the hot vent below.
  function bubbles(x, y, z, scale, count) {
    cell(x, z, 1);
    const p = rand(0, tau);
    for (let i = 0; i < count; i++) {
      const k = (i + random()) / count,
        t = 3.36 * k * scale;
      const u = x + 0.19 * t + 0.1 * sin(p + 3 * t) + rand(-0.09, 0.09);
      const v = z + 0.08 * sin(2 * t) + rand(-0.09, 0.09);
      const r = max(0.024, rand(0.022, 0.089) * scale);
      for (const a of [0, PI]) {
        const first = mesh.p.length / 3;
        for (let j = 0; j <= 5; j++) {
          const angle = a + 0.05 + (2.45 * j) / 5;
          for (const size of [1, 0.88 - 0.14 * sin((PI * j) / 5)]) {
            const h = r * size * sin(angle);
            vertex(
              u + r * size * cos(angle),
              y + t + 0.77 * h,
              v - 0.64 * h,
              a ? 0x69d0ea : 0xe4fcff,
              a ? 0.94 : 1.68,
            );
          }
          const b = first + 2 * j;
          if (j) quad(b - 2, b, b + 1, b - 1);
        }
      }
    }
  }

  // Flared hollow chimneys, growing in colonies along mineral seams.
  function chimney(x, y, z, r, h, dx, dz, smoker) {
    const n = smoker ? 10 : 7,
      phase = random() * tau;
    const rim = smoker ? 0xffda72 : 0xffbb73;
    const rings = [
      [0, 1.4, smoker ? dusk : 0x702357],
      [0.51, 0.89, smoker ? slate : 0xe14756],
      [0.83, 0.82, smoker ? 0x9f514e : hot],
      [0.97, 1.08, smoker ? hot : saffron],
      [1, 0.87, rim],
      [0.96, 0.6, 0xdf4c36],
      [0.64, 0.43, 0x3e163b],
    ];
    const base = mesh.p.length / 3;
    for (let j = 0; j < rings.length; j++) {
      const [t, s, c] = rings[j];
      for (let i = 0; i < n; i++) {
        const a = phase + (tau * i) / n,
          w = s * r * (1 + 0.1 * sin(3 * a + phase));
        const glow = j === 4 ? 2.35 : j === 3 ? 1.72 : 0.9;
        vertex(
          x + dx * t + w * cos(a),
          y + h * t + 0.1 * r * cos(3 * a),
          z + dz * t + w * sin(a),
          c,
          glow * (0.92 + 0.13 * cos(a * 5 + 0.9)),
        );
      }
      if (j) join(base + (j - 1) * n, base + j * n, n);
    }
    cap(base + 6 * n, vertex(x + 0.67 * dx, y + h * 0.59, z + 0.67 * dz, ink), n);
  }
  function vent(x, z, s) {
    cell(x, z);
    pebble(x, -0.06, z, s * 0.51, s * 0.36, s * 0.39, 0x813d51, 8);
    for (let j = 0; j < 5; j++) {
      const a = j * 2.4,
        r = j ? 0.27 * s : 0;
      const h = j ? rand(0.34, 0.87) * s : s * 1.24;
      chimney(
        x + r * cos(a),
        0,
        z + r * sin(a),
        s * (j ? 0.113 : 0.205),
        h,
        0.65 * r * cos(a),
        r * sin(a) * 0.51,
        true,
      );
    }
    bubbles(x, s * 1.23, z, s, 13);
  }
  // The fires on either side of the cavern can be seen across the lagoon.
  for (const [x, z, s] of [
    [36.37, 26.19, 1.16],
    [39.56, 26.23, 0.89],
    [28.31, 1.44, 0.74],
    [37.97, 7.23, 1.08],
    [45.83, 10.23, 0.9],
    [51.12, 12.26, 1.04],
    [52.64, 12.32, 0.58],
    [53.66, 17.63, 0.88],
    [46.28, 21.75, 1.09],
    [25.24, 20.35, 0.74],
    [48.27, 33.26, 0.81],
    [73.37, 18.35, 0.63],
  ])
    vent(x, z, s);

  // Ribbon kelp and the short rosettes on the sand use the same folded
  // blade. All three pigments keep G > B > R after archive quantisation,
  // the current mask in Field.metal. Rocks and coral stay outside it.
  function kelp(x, y, z, size, count, dx = 0, dz = 0) {
    const tall = size > 0.65;
    const tip = pick([0x73ffa4, 0x49ffaf, 0x55efc8, 0x90ffb2]);
    const body = pick([0x16bd89, 0x2bcb80, 0x17c6a6]);
    const phase = rand(0, tau);
    for (let i = 0; i < count; i++) {
      const a = phase + i * 2.4 + rand(-0.25, 0.25),
        u = cos(a),
        v = sin(a);
      const h = size * rand(0.54, 1.04),
        w = min(0.115, size * rand(0.075, 0.156));
      const bend = size * rand(0.19, 0.47),
        curl = rand(0, tau);
      const turn = rand(-1.17, 1.17),
        n = tall ? 7 : 3;
      for (let j = 0; j <= n; j++) {
        const t = j / n;
        const d = size * 0.06 + bend * t ** 1.44 + 0.069 * h * sin(curl + t * 7.1) * t;
        const flow = u * d + h * t * (0.21 + 0.12 * sin(6 * t + phase));
        // Turn the longer tips along the rock rather than across the lane.
        const across = flow * dx + v * d * dz;
        const tuck = across - 0.15 * Math.tanh(across / 0.15);
        let curlX = flow - dx * tuck;
        if (dz && swim(round(x) + Math.sign(curlX), round(z) + dz)) {
          curlX = 0.29 * Math.tanh(curlX / 0.29);
        }
        const cx = x + curlX,
          cz = z + v * d - dz * tuck;
        const cy = y - 0.023 + h * (t + 0.08 * sin(PI * t));
        const angle = a + 0.74 + turn * t + 0.52 * sin(t * 5 + curl);
        const r = w * (0.28 * (1 - t) + sin(PI * t) ** 0.62) * (0.87 + 0.14 * sin(t * 14 + phase));
        const c = t < 0.5 ? mix(0x094839, body, 2 * t) : mix(body, tip, 2 * t - 1);
        const k = mesh.p.length / 3;
        if (j === n) {
          vertex(cx, cy, cz, c, 1.56);
          tri(k - 3, k - 2, k);
          tri(k - 2, k - 1, k);
          break;
        }
        for (let b = -1; b <= 1; b++) {
          const ridge = b ? 0 : 0.4 * r;
          vertex(
            cx + b * r * cos(angle) - ridge * sin(angle),
            cy + 0.15 * b * r,
            cz + b * r * sin(angle) + ridge * cos(angle),
            c,
            b ? (b === 1 ? 0.86 : 0.69) : 1.42,
          );
        }
        if (j) {
          quad(k - 3, k - 2, k + 1, k);
          quad(k - 2, k - 1, k + 2, k + 1);
        }
      }
    }
  }

  // A colony of overlapping, fluted table corals. Each lobe has a dark
  // underside and a thin, almost white line of living polyps at its edge.
  const rose = [0x882350, 0xff4659, 0xffb08b];
  const mango = [0xad373a, 0xff782e, 0xffde7b];
  const iris = [0x562670, 0xcf68eb, 0xffc1e9];
  const opal = [0x34498c, 0x52c9ff, 0xd9faff];
  function plate(x, y, z, r, hue) {
    const n = 14,
      a = rand(0, tau),
      tilt = rand(-0.27, 0.27);
    const base = mesh.p.length / 3;
    for (const [j, s, h, k, gain] of [
      [0, 0.25, -0.41, 0, 0.6],
      [1, 0.96, 0.04, 1, 1.14],
      [2, 1, 0.14, 2, 1.93],
      [3, 0.91, 0.158, 1, 2.1],
      [4, 0.51, 0.062, 1, 1.38],
    ]) {
      for (let i = 0; i < n; i++) {
        const t = (tau * i) / n;
        const w = s * r * (1 + 0.16 * sin(3 * t + a) + 0.054 * cos(7 * t));
        const u = w * cos(t),
          v = w * sin(t);
        vertex(
          x + u,
          y + h * r + tilt * u - 0.22 * v + 0.1 * w * sin(4 * t + a),
          z + 0.84 * v,
          hue[k],
          gain * (i % 2 ? 0.78 : 1),
        );
      }
      if (j) join(base + (j - 1) * n, base + j * n, n);
    }
    cap(base + 4 * n, vertex(x, y - 0.047 * r, z, hue[0], 1.17), n);
  }
  function colony(x, y, z, s, hue) {
    const a = rand(0, tau);
    const base = mesh.p.length / 3;
    for (let j = 0; j < 3; j++) {
      const r = s * [0.4, 0.33, 0.18][j];
      for (let i = 0; i < 6; i++) {
        const t = a + (i * tau) / 6;
        vertex(x + r * cos(t), y + s * (0.57 * j - 0.21), z + r * sin(t), hue[0], 0.66 + j * 0.29);
      }
      if (j) join(base + 6 * (j - 1), base + 6 * j, 6);
    }
    for (let i = 0; i < 5; i++) {
      const t = i * 2.37 + a,
        f = s * (1 - i * 0.18);
      plate(
        x + f * cos(t) * 0.37,
        y + s * (0.18 + 0.19 * i),
        z + f * sin(t) * 0.38,
        s * rand(0.48, 0.87),
        hue,
      );
    }
  }

  // Sea fans branch in a slightly twisted plane. Split the stalk at uneven
  // heights and pale the last fork of each branch towards its growing tip.
  function fan(x, y, z, s, hue, angle) {
    const ca = cos(angle),
      sa = sin(angle),
      drift = rand(-0.22, 0.22);
    function branch(u, h, v, dx, dy, dz, r, level) {
      const base = mesh.p.length / 3,
        n = 5;
      const side = rand(-0.055, 0.055);
      for (let j = 0; j < 3; j++) {
        const t = j * 0.5;
        const p = u + t * dx + (j === 1 ? side : 0),
          q = v + dz * t;
        const k = h + t * dy,
          w = r * (1 - 0.51 * t);
        const c = level === 0 ? mix(hue[1], hue[2], t * t) : mix(hue[0], hue[1], min(1, k * 1.45));
        for (let i = 0; i < n; i++) {
          const a = (tau * i) / n;
          vertex(
            x + s * (ca * p - sa * q + drift * k + w * cos(a)),
            y + s * (k - 0.24 * w * cos(a) * Math.sign(dx)),
            z + s * (sa * p + ca * q + w * sin(a)),
            c,
            1.04 + 1.18 * k,
          );
        }
        if (j) join(base + (j - 1) * n, base + j * n, n);
      }
      const a = u + dx,
        b = h + dy,
        d = v + dz;
      cap(
        base + 2 * n,
        vertex(
          x + s * (ca * a - sa * d + drift * b),
          y + s * (b + r * 0.38),
          z + s * (sa * a + ca * d),
          level ? hue[1] : hue[2],
          2.24,
        ),
        n,
      );
      if (!level) return;
      for (const sign of [-1, 1]) {
        const k = rand(0.71, 0.99);
        branch(
          a - dx * (1 - k),
          b - dy * (1 - k),
          d - dz * (1 - k),
          dx * 0.44 + sign * rand(0.39, 0.86) * dy,
          dy * rand(0.66, 1.12),
          rand(-0.06, 0.06),
          r * 0.69,
          level - 1,
        );
      }
    }
    branch(0, -0.04, 0, 0, 0.34, 0, 0.089, 3);
    for (const sign of [-1, 1]) {
      branch(0, 0.09, 0, sign * 0.32, rand(0.17, 0.28), 0.08, 0.058, 2);
    }
  }

  // Each bend has its own colour grouping. The western basin grows
  // pink fans, the southern channels carry golden tables and lavender cups.
  function reef(x, z) {
    if (x > 65) return random() < 0.6 ? opal : iris;
    if (x < 34 && z < 17) return random() < 0.6 ? mango : rose;
    if (z > 31) return random() < 0.54 ? iris : mango;
    return abs(x - gateX) < 6 || random() < 0.5 ? rose : mango;
  }
  for (const [x, y, z, r] of shelf) {
    if (mouth(x, z) < 2.28 || r < 0.22) continue;
    const k = random(),
      s = min(0.75, 0.88 * r),
      hue = reef(x, z);
    cell(x, z);
    if (k < 0.32) {
      const limit = clearance(x, z, r);
      colony(x, y - 0.13 * s, z, s * (y >= limit - 0.26 ? 0.49 : 1), hue);
    } else if (k < 0.51 && r > 0.34 && clearance(x, z, r) > y + 0.69) {
      fan(x, y - 0.08, z, s * 1.4, hue, rand(-0.73, 0.73));
    } else if (k < 0.89) {
      for (let i = 0; i < 7; i++) {
        const a = i * 2.4,
          w = rand(0.12, 0.42) * s;
        pebble(
          x + 0.41 * s * cos(a),
          y - 0.16 * s,
          z + 0.4 * s * sin(a),
          w,
          w * rand(0.84, 1.89),
          w,
          pick([0x388198, 0x547ba6, 0x70c2cd, 0x678bad]),
          5,
        );
      }
    }
  }
  for (const [x, z, s, hue, turn] of [
    [28.36, 2.37, 1.22, mango, 1.24],
    [36.75, 4, 0.98, rose, -1.15],
    [30.41, 7.67, 0.74, rose, 0.92],
    [40.32, 7.35, 1.14, mango, 0.12],
    [46.82, 10.22, 1.15, iris, 0.28],
    [54.88, 11.33, 1.32, rose, 0.16],
    [63.45, 10.33, 1.24, mango, -0.22],
    [52.81, 19.26, 1.46, rose, -1.21],
    [46.33, 23.07, 1.07, mango, 1.17],
    [25.35, 20.12, 0.95, rose, 0.86],
    [29.84, 24.07, 1.11, rose, -1.28],
    [35.77, 17.23, 1.49, rose, 0.1],
    [39.79, 18.34, 1.16, iris, -1.24],
    [66.96, 17.29, 1.22, iris, -0.45],
    [71.6, 17.29, 1.32, opal, -0.13],
    [78.22, 18.34, 1.25, iris, 0.14],
    [34.89, 26.12, 1.51, rose, 0.17],
    [40.82, 26.12, 1.28, mango, -0.13],
    [45.92, 30.52, 0.96, rose, -1.17],
    [36.1, 31.93, 1.16, iris, -1.17],
    [49.6, 33.25, 1.07, mango, -0.15],
    [33.34, 36.28, 0.89, iris, 0.1],
  ]) {
    cell(x, z);
    fan(x, 0, z, s, hue, turn);
    colony(x - 0.14, 0.02, z + 0.05, s * 0.34, hue);
  }
  for (const [x, y, z, s, hue] of [
    [-2.25, 0.93, -0.04, 0.76, mango],
    [-1.65, 1.46, -0.02, 0.56, rose],
    [-1.57, 1.94, -0.12, 0.46, mango],
    [-0.97, 2.42, 0.05, 0.39, rose],
    [0.97, 2.28, 0.07, 0.5, mango],
    [1.64, 1.27, 0.04, 0.63, rose],
    [2.34, 0.57, 0.07, 0.7, rose],
    [2.9, 1.45, -0.04, 0.54, mango],
  ]) {
    cell(gateX + x, gateZ + z);
    colony(gateX + x, y, gateZ + z, s, hue);
  }

  // Plant from the swimmer's side of each real boundary. A fringe of dark
  // scree follows the foot of the tall stems and ties the rocks to the bed.
  const edges = [];
  for (const [x, z] of lanes) {
    for (const [dx, dz] of [
      [1, 0],
      [0, 1],
      [-1, 0],
      [0, -1],
    ]) {
      if (swim(x + dx, z + dz) || mouth(x, z) < 1.85) continue;
      edges.push([x, z, dx, dz]);
    }
  }
  for (const [x, z, dx, dz] of edges) {
    cell(x, z);
    const grove = noise(x * 0.39, z * 0.43);
    const seed = rand(-0.36, 0.36);
    const u = x + 0.39 * dx + seed * dz,
      v = z + 0.39 * dz - seed * dx;
    const high = dz <= 0 && grove > -0.12 && v > 0.06 && !swim(x + dx, z - 1);
    for (let j = 0; j < 6; j++) {
      const t = rand(-0.52, 0.52),
        w = rand(0.21, 0.49);
      const a = x + dx * w + dz * t,
        b = z + dz * w - dx * t;
      if (b < -0.4 || mouth(a, b) < 1.83) continue;
      const r = rand(0.058, 0.27) * (1 + grove * 0.4);
      pebble(a, -0.025, b, r, r * rand(0.51, 1.24), min(0.49 + b, r * rand(0.62, 0.99)), pick(ledges), 5);
    }
    if (high) {
      const h = rand(0.96, 1.58) + 0.26 * grove;
      kelp(u, 0, v, h, rand(6, 10), dx, dz);
      if (random() < 0.69) kelp(u - 0.26 * dz, 0, v - 0.28 * dx, 0.66 * h, 5, dx, dz);
    } else if (random() < 0.43) {
      const s = dz > 0 ? 0.46 : 0.76;
      const tubes = rand(3, 7);
      for (let j = 0; j < tubes; j++) {
        const a = j * 2.4,
          r = s * rand(0.043, 0.112);
        chimney(
          u + 0.08 * dx + s * 0.14 * cos(a),
          -0.02,
          v + 0.08 * dz + s * 0.12 * sin(a),
          r,
          s * rand(0.22, 0.72),
          0.065 * cos(a),
          0.061 * sin(a),
          false,
        );
      }
    }
    for (let i = 0; i < 3; i++) {
      const t = rand(-0.55, 0.55),
        w = rand(0.19, 0.45);
      const a = x + dx * w + dz * t,
        b = z + dz * w - dx * t;
      if (b < -0.32 || mouth(a, b) < 1.7) continue;
      kelp(a, 0, b, rand(0.18, 0.43), rand(4, 8));
    }
  }
  for (const sign of [-1, 1]) {
    cell(gateX, gateZ);
    kelp(gateX + 2.55 * sign, 0, gateZ + 0.42, 1.16, 8, 0, -1);
    kelp(gateX + 1.27 * sign, 0, gateZ + 0.4, 0.53, 7, 0, -1);
    for (let j = 0; j < 15; j++) {
      const t = random(),
        w = rand(0.08, 0.31);
      pebble(
        gateX + sign * (1.11 + 1.91 * t),
        -0.023,
        gateZ + rand(0.32, 0.69),
        w,
        0.87 * w,
        0.71 * w,
        pick(ledges),
        6,
      );
    }
  }

  // Fan shells with enamel ribs and a sunken hinge.
  function shell(x, z, r, a, c) {
    const base = mesh.p.length / 3;
    vertex(x, 0.014, z, 0xaf6963);
    for (let j = 0; j < 3; j++) {
      const f = [0.47, 0.88, 1][j];
      for (let i = 0; i <= 12; i++) {
        const t = a + (i / 12 - 0.5) * 2.03,
          d = r * f * (i % 2 ? 1 : 0.954);
        const h = r * (j === 2 ? 0.067 : (0.31 + 0.14 * (i % 2)) * sin((i * PI) / 12));
        const k = vertex(x + d * cos(t), 0.012 + h, z + d * sin(t), j === 2 ? pearl : c, i % 2 ? 1.42 : 0.78);
        if (!i) continue;
        if (!j) tri(base, k, k - 1);
        else quad(k - 14, k - 13, k, k - 1);
      }
    }
  }
  function star(x, z, r) {
    cell(x, z);
    const turn = random() * tau,
      c = random() < 0.55 ? 0xff4a2c : 0xff9c31;
    const base = mesh.p.length / 3;
    vertex(x, r * 0.33, z, pearl, 1.36);
    for (let i = 0; i < 5; i++) {
      const a = turn + (i * tau) / 5,
        u = cos(a),
        v = sin(a);
      const left = a - PI / 5,
        l = r * rand(0.83, 1.11);
      vertex(x + 0.37 * r * cos(left), 0.01, z + 0.37 * r * sin(left), c, 0.83);
      vertex(x + 0.45 * r * u, r * 0.31, z + 0.45 * r * v, c, 2.21);
      vertex(x + u * l, 0.016, z + v * l, 0xffbe7b, 1.65);
    }
    for (let i = 0; i < 5; i++) {
      const k = base + 1 + 3 * i,
        q = base + 1 + 3 * ((i + 1) % 5);
      quad(base, k + 1, k + 2, k);
      quad(base, q, k + 2, k + 1);
    }
  }
  const flecks = [0xffedc6, 0xcd9171, 0x977986, 0x618999, 0xffdaa4];
  function chip(x, z, r, c) {
    const n = 5,
      a = random() * tau,
      k = mesh.p.length / 3;
    for (let i = 0; i < n; i++) {
      const t = (i * tau) / n;
      const u = r * cos(t),
        v = r * 0.59 * sin(t);
      vertex(x + cos(a) * u - sin(a) * v, 0.003, z + sin(a) * u + cos(a) * v, c, 0.67);
    }
    cap(k, vertex(x + 0.2 * r, 0.008 + 0.27 * r, z, c, 1.27), n);
  }

  // Thin moving-sand crescents and beds of shell fragments. Concentrate
  // the coarse grains in lee pockets, keeping the central lanes quiet.
  for (const [x, z] of lanes) {
    if (mouth(x, z) < 1.55) continue;
    cell(x, z, 1);
    const d = -shore(x, z);
    const t = rand(-0.52, 0.52),
      u = x + rand(-0.49, 0.49),
      v = z + t;
    const edge = d < 0.8;
    const count = edge ? 3 : random() < 0.55 ? 1 : 0;
    for (let j = 0; j < count; j++) {
      const a = u + rand(-0.31, 0.31),
        b = v + rand(-0.27, 0.27);
      if (b < -0.35 || mouth(a, b) < 1.5) continue;
      for (let i = 0; i < 6; i++) {
        const s = rand(0.018, 0.095) * (edge ? 1.06 : 0.76);
        chip(a + rand(-0.24, 0.24), b + rand(-0.16, 0.16), s, pick(flecks));
      }
      if (random() < 0.12) shell(a, b, rand(0.1, 0.21), random() * tau, pick([pearl, 0xff9379, 0xffcb88]));
    }
    if (d > 1.1 && random() < 0.46 && z > 0) {
      const phase = rand(0, tau),
        span = rand(0.19, 0.57);
      for (let j = 0; j < 3; j++) {
        const a = u + 0.07 * j,
          b = v + 0.12 * j;
        const length = span * rand(0.5, 1.04);
        for (let i = 0; i <= 8; i++) {
          const f = (i - 4) * 0.25;
          const dx = length * f,
            dz = -0.071 * f * f + 0.038 * sin(phase + 3 * f) + 0.19 * dx;
          const size = 0.022 * (1.06 - f * f);
          const k = vertex(a + dx, 0.004, b + dz - size, 0x8eb3ad, 0.86);
          vertex(a + dx, 0.018, b + dz, 0xf6dfac, 1.19);
          vertex(a + dx, 0.004, b + dz + size, 0xcbbe91, 0.93);
          if (i) {
            quad(k - 3, k - 2, k + 1, k);
            quad(k - 2, k - 1, k + 2, k + 1);
          }
        }
      }
    }
    if (random() < 0.055 && z > 0 && map.tile(x, z) !== 0x2b8) star(x + 0.15, z - 0.12, rand(0.12, 0.28));
  }

  // The Protein and Pearl are script-owned. Leave only eroded hollows
  // at their coordinates, so they still make sense after collection.
  for (const { x, z } of map.signs) {
    cell(x, z, 1);
    for (let j = 0; j < 27; j++) {
      const a = j * 2.4,
        r = rand(0.21, 0.47);
      chip(x + r * cos(a), z + 0.77 * r * sin(a), rand(0.035, 0.095), pick(flecks));
    }
    for (const a of [1.07, 2.64, 4.18]) {
      shell(x + 0.31 * cos(a), z + 0.28 * sin(a), 0.174, a + 0.34, pearl);
    }
  }

  // Small reflective flecks suspended in the shafts, with much quieter
  // dust in the channels between them. These never write the shadow map.
  for (const [x, z] of lanes) {
    cell(x, z, 1);
    const beam = sin(1.44 * (0.77 * x + 0.49 * z));
    const n = beam > 0.38 ? 5 : 1;
    for (let j = 0; j < n; j++) {
      const h = rand(0.24, 3.85),
        u = x + rand(-0.65, 0.65) + 0.52 * h;
      const v = z + rand(-0.51, 0.51) - 0.27 * h;
      if (v < -0.46) continue;
      const r = rand(0.007, 0.024),
        gain = rand(0.66, 1.76);
      const k = vertex(u - r, h, v, enamel);
      vertex(u, h - 0.68 * r, v + 0.66 * r, 0x82d3ef, gain);
      vertex(u + r, h, v, enamel);
      vertex(u, h + 0.88 * r, v - 0.78 * r, 0xe9ffff, gain);
      quad(k, k + 1, k + 2, k + 3);
    }
  }

  // Great ribbed shells on the ledges over the eastern hollow. The upper
  // valve opens towards the sun, exposing the nacre along the wavy hinge.
  function valvePair(x, y, z, r, angle) {
    cell(x, z);
    const ca = cos(angle),
      sa = sin(angle);
    pebble(x, y - 0.36 * r, z, 0.67 * r, 0.53 * r, 0.52 * r, 0x514175, 9);
    for (const upper of [false, true]) {
      const layers = [0x433268, 0x9469bf, 0xe3b1dc, 0xfee7bf, 0xe2a0bd, 0x8054ac, 0x494d98];
      const n = 24;
      for (let j = 0; j < layers.length; j++) {
        const t = [0.055, 0.46, 0.87, 1, 1.005, 0.84, 0.055][j];
        for (let i = 0; i <= n; i++) {
          const a = (i / n - 0.5) * 2.18,
            wave = cos(18 * a);
          const reach = t * (1 + 0.037 * wave),
            u = reach * sin(a),
            v = reach * cos(a);
          const cup = (1 - 0.44 * abs(sin(a))) * sin(t * PI);
          const offset = j <= 3 ? 0 : j === 4 ? -0.061 : -0.15;
          const fold = 0.078 * t * wave - 0.18 * cup + offset;
          const h = upper ? 0.99 * v + 0.16 * fold : 0.18 * v + fold;
          const d = upper ? -0.15 * v + fold : 0.86 * v;
          const k = vertex(
            x + r * (u * ca - d * sa),
            y + r * (h + 0.11),
            z + r * (u * sa + d * ca),
            layers[j],
            (j === 3 ? 2.13 : 1.44) * (0.9 + 0.24 * wave),
          );
          if (i && j) {
            if (upper) quad(k - n - 2, k - n - 1, k, k - 1);
            else quad(k - n - 2, k - 1, k, k - n - 1);
          }
        }
      }
    }
  }
  valvePair(69.24, 0.87, 15.96, 0.93, -0.07);
  valvePair(68.34, 1.02, 16.07, 0.46, 0.4);
  valvePair(70.17, 1.36, 15.87, 0.42, -0.24);
  valvePair(74.18, 0.72, 18, 0.6, -0.27);
  valvePair(75, 0.56, 17.96, 0.48, 0.33);
  valvePair(79.33, 1.54, 18.95, 0.67, -0.42);

  const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  for (const { kind, p, c, i } of cells.values()) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
    g.setIndex(i);
    g.computeVertexNormals();
    const m = new T.Mesh(g, material);
    m.userData.fieldMaterial = kind;
    m.castShadow = !kind;
    m.receiveShadow = true;
    root.add(m);
  }
}
