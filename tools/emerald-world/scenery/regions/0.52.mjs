// Underwater Route 127. The long sunlit trench forks into the kelp beds.
// The small eastern basins have their own skylights and two Marine Cave mouths.
export const name = "Underwater Route 127";
export const actors = {};

export default function route127(brush) {
  const { T, root, map, random } = brush;
  const { width, height, solid, tile, warps, signs } = map;
  const { sin, cos, PI, floor, round, hypot, abs, min, max, sqrt, exp } = Math;
  const { lerp, smoothstep: smooth } = T.MathUtils;
  const tau = 2 * PI;
  const range = (a, b) => lerp(a, b, random());
  const jitter = (r) => range(-r, r);
  const pick = (a) => a[floor(random() * a.length)];
  const colors = new Map();
  function pigment(c) {
    if (c.isColor) return c;
    if (!colors.has(c)) colors.set(c, new T.Color(c));
    return colors.get(c);
  }
  const mix = (a, b, t) => pigment(a).clone().lerp(pigment(b), t);

  // Keep the outdoor camera and connected routes. This floor replaces the
  // compiler's meadow pass, including its off-map grass-coloured apron.
  if (brush.terrain) brush.terrain = () => {};

  // The archive culls in five-tile squares. Sand receives the field's fine
  // grain and moving shadows. Only the relief and vegetation cast shadows.
  const cells = new Map();
  function cell(x, z, sand = false) {
    const key = 2 * (floor((x + 0.5) / 5) + 64 * floor((z + 0.5) / 5)) + +sand;
    if (!cells.has(key)) cells.set(key, { p: [], c: [], i: [], bed: new Map(), sand });
    return cells.get(key);
  }
  function point(g, x, y, z, c, light = 1) {
    const rgb = pigment(c);
    g.c.push(rgb.r * light, rgb.g * light, rgb.b * light);
    return g.p.push(x, y, z) / 3 - 1;
  }
  function quad(g, a, b, c, d) {
    g.i.push(a, b, c, a, c, d);
  }
  function join(g, a, b, count) {
    for (let i = 0; i < count; i++) {
      const j = (i + 1) % count;
      quad(g, a + i, b + i, b + j, a + j);
    }
  }
  function cap(g, a, n) {
    for (let i = 1; i < n - 1; i++) g.i.push(a, a + i + 1, a + i);
  }

  // Continue the trench across the join to Route 128, but never put a
  // floor on top of its first row. Check collision even on the 0x213 slits.
  const blocked = (x, z) => x < 0 || x >= width || z < 0 || solid(x, min(z, height - 1));
  const bank = (x, z) => blocked(round(x), round(z));
  function coast(x, z) {
    const u = round(x),
      v = round(z),
      land = blocked(u, v);
    let d = 2.25;
    for (let j = v - 2; j <= v + 2; j++) {
      const dz = max(0, abs(z - j) - 0.5);
      if (dz >= d) continue;
      for (let i = u - 2; i <= u + 2; i++) {
        if (blocked(i, j) === land) continue;
        const dx = max(0, abs(x - i) - 0.5);
        d = min(d, sqrt(dx * dx + dz * dz));
      }
    }
    return land ? -d : d;
  }
  function mouth(x, z) {
    let d = 10;
    for (const w of warps) d = min(d, hypot(x - w.x, z - w.z + 0.32));
    return d;
  }
  // The camera looks north. Cut down the *south* lip of a cul-de-sac,
  // including the narrow return past (67,39), before growing the forest.
  function clearance(x, z) {
    for (let j = 0; j <= 5; j++) {
      const row = floor(z + 0.5) - j;
      for (let col = round(x - 0.61); col <= round(x + 0.61); col++) {
        if (!blocked(col, row)) return max(0.35, 0.17 + (z - row) * 0.88);
      }
    }
    return 6;
  }
  function shelf(x, z, d = coast(x, z)) {
    if (d >= 0) return 0;
    const swell = 0.25 * sin(x * 1.37 + z * 0.59) + 0.16 * cos(2.36 * z - x);
    const ledge =
      (0.68 + swell) * smooth(-d, 0, 0.54 + swell * 0.46) +
      (0.49 + 0.2 * cos(2 * x + z)) * smooth(-d, 0.66, 1.8);
    const wave = 0.062 * sin(x * 4.1 - z * 3) * sin(z * 6.7 + x);
    return min(clearance(x, z) * 0.73, ledge + wave * smooth(-d, 0, 0.28)) * smooth(mouth(x, z), 0.8, 1.76);
  }

  // The cartridge uses 0x216 for the four pale windows in the dark basins.
  // Blend the different sand bands across their metatile boundaries.
  function sediment(x, z) {
    if (blocked(x, z)) return 0;
    const id = tile(x, min(z, height - 1));
    if (id === 0x216) return 1.28;
    if (id === 0x22e || (id >= 0x278 && id <= 0x2a9)) return 0.1;
    if (id === 0x256 || id === 0x254 || id === 0x252) return 1;
    if (id === 0x23e || id === 0x23b) return 0.28;
    return 0.69;
  }
  function sandLight(x, z) {
    const i = floor(x),
      j = floor(z),
      u = smooth(x - i, 0, 1),
      v = smooth(z - j, 0, 1);
    return lerp(
      lerp(sediment(i, j), sediment(i + 1, j), u),
      lerp(sediment(i, j + 1), sediment(i + 1, j + 1), u),
      v,
    );
  }

  // The two arms meet in a broad, shallow fan. Eelgrass curls around
  // the washed-out stripe here, leaving the fork visible from the south.
  function eelgrass(x, z) {
    if (z < 44 || z > 70 || x < 23 || x > 41) return 0;
    const lane = 30.4 + 2.9 * sin((z - 56) * 0.147);
    const delta = x - lane + 0.38 * sin(1.42 * z + 0.67 * x);
    const arc = abs(delta) - 3.21 - sin(0.38 * z + 0.51 * delta);
    const reach = 1 - smooth(abs(z - 57), 4, 13);
    return (
      reach *
      (1 - smooth(abs(arc), 0.36, 1.77)) *
      smooth(sin(1.22 * x - 0.57 * z) + 0.74 * cos(1.6 * z + 0.48 * x), -0.93, 0.59)
    );
  }
  // Broad amber light pools and scalloped sand ripples under DiveLight's
  // moving caustic lines. Keep the centres flat at the swim datum.
  function bottom(x, z, d, h) {
    const grain = sin(x * 4.7 + z * 2) * cos(z * 5.7 - x);
    const roll = sin(z * 1.17 + x * 1.3) * cos(x * 0.73 - z * 0.52);
    if (d < 0) {
      const rim = smooth(h, 0.04, 0.88);
      const c = mix(0x252045, 0x537884, rim * (0.67 + 0.26 * roll + 0.07 * grain));
      // Carry the indigo of the recess down across the submerged sill.
      c.lerp(pigment(0x06051a), 1 - smooth(mouth(x, z), 1.05, 1.51));
      return c
        .lerp(pigment(0x162748), smooth(-d, 0.87, 2.23) * 0.8)
        .multiplyScalar(0.76 + 0.12 * grain + 0.18 * sin(13 * h + 0.8 * x));
    }
    const ripple = sin(11 * z + 4 * x + 2.8 * sin(1.9 * x + z) + 0.38 * grain);
    const beam = 0.5 + 0.5 * sin(1.12 * x + 0.72 * z + 0.72 * cos(0.38 * x - 0.9 * z));
    const sand = sandLight(x + 0.16 * grain, z + 0.14 * roll);
    const light = sand + 0.17 * roll + 0.063 * grain;
    const c = mix(0x36597a, 0x81c4bd, smooth(light, 0, 0.67));
    c.lerp(pigment(0xffd896), smooth(light, 0.53, 1.02));
    const window = smooth(sand, 1, 1.26);
    c.lerp(pigment(0xfff6cc), window);
    const focus = exp(-0.48 * ((x - 25) ** 2 + (z - 15) ** 2));
    c.lerp(pigment(0xffdf9c), focus * 0.78);
    c.lerp(pigment(0x278773), 0.86 * eelgrass(x, z));
    const border = smooth(d + 0.056 * grain, 0.01, 1.04);
    c.lerp(pigment(0x1d2648), 0.87 * (1 - border));
    let exposure =
      0.65 +
      0.33 * beam ** 3 +
      0.11 * roll +
      0.05 * grain +
      (0.055 + 0.085 * beam) * ripple +
      0.25 * window +
      0.19 * focus;
    for (const p of signs) {
      const r = hypot(x - p.x, (z - p.z) * 1.25);
      exposure *= 1 - 0.65 * (1 - smooth(r + 0.025 * grain, 0.14, 0.39));
    }
    return c.multiplyScalar(exposure * (0.36 + 0.64 * smooth(mouth(x, z), 0.5, 2.2)));
  }

  // Adaptive triangulation. All shared edges have exactly the same samples
  // even where the painted floor meets a less finely sampled rock face.
  const tiles = [];
  const density = new Map();
  for (let z = -9; z < height; z++)
    for (let x = 0; x < width + 9; x++) {
      let distance = 10;
      for (let j = max(z - 9, 0); j <= min(height - 1, z + 9); j++) {
        for (let i = max(x - 9, 0); i <= min(width - 1, x + 9); i++) {
          if (!solid(i, j)) distance = min(distance, hypot(i - x, j - z));
        }
      }
      const n = distance === 0 ? 8 : distance < 2 ? 4 : distance < 4 ? 2 : 1;
      density.set(x + 128 * z, n);
      tiles.push({ x, z, n, distance });
    }

  // The upper corners of the portrait frustum see well beyond the reef.
  // Continue the bottom *below* the streamed neighbours at the west and
  // south joins. No plants, waves or shadow-casting caps on these skirts.
  function skirt(x0, z0, x1, z1) {
    for (let z = z0; z < z1; z += 15)
      for (let x = x0; x < x1; x += 15) {
        const u = min(x1, x + 15),
          v = min(z1, z + 15);
        const g = cell((x + u) * 0.5, (z + v) * 0.5, true);
        const a = point(g, x, -0.42, z, 0x142c51);
        point(g, x, -0.42, v, 0x182c52);
        point(g, u, -0.42, v, 0x162844);
        point(g, u, -0.42, z, 0x162b4e);
        quad(g, a, a + 1, a + 2, a + 3);
      }
  }
  skirt(-23, -55, width + 26, -9.5);
  skirt(-23, -9.5, 0, height - 5);
  skirt(width + 6, -9.5, width + 26, height - 5);
  skirt(-23, height - 5, width + 26, height + 13);
  for (const { x, z, n, distance } of tiles) {
    const sand = distance === 0,
      g = cell(x, z, sand);
    function sample(i, j) {
      const u = x - 0.5 + i / n,
        v = z - 0.5 + j / n;
      const id = (u + v * 128) * 16;
      if (g.bed.has(id)) return g.bed.get(id);
      const d = coast(u, v),
        h = lerp(-0.42, shelf(u, v, d), smooth(v, -9.5, -3));
      const index = point(g, u, h, v, bottom(u, v, d, h));
      g.bed.set(id, index);
      return index;
    }
    const k = x + z * 128;
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const a = sample(i, j),
          b = sample(i, j + 1);
        const c = sample(i + 1, j + 1),
          e = sample(i + 1, j);
        const west = i === 0 && density.get(k - 1) > n;
        const south = j === n - 1 && density.get(k + 128) > n;
        const east = i === n - 1 && density.get(k + 1) > n;
        const north = j === 0 && density.get(k - 128) > n;
        if (west || south || east || north) {
          const ring = [a];
          if (west) ring.push(sample(i, j + 0.5));
          ring.push(b);
          if (south) ring.push(sample(i + 0.5, j + 1));
          ring.push(c);
          if (east) ring.push(sample(i + 1, j + 0.5));
          ring.push(e);
          if (north) ring.push(sample(i + 0.5, j));
          const mid = sample(i + 0.5, j + 0.5);
          ring.forEach((p, r) => g.i.push(p, ring[(r + 1) % ring.length], mid));
        } else if ((i + j) % 2) quad(g, a, b, c, e);
        else quad(g, b, c, e, a);
      }
  }

  // An eroded profile with fluted sides. Follow each flute from its foot
  // to the cap so that the lit lip overhangs the same dark recess.
  function profile(g, x, y, z, rx, h, rz, rows, n, rough = 0.08, lean = 0) {
    const phase = random() * tau;
    let last;
    for (const [v, r, color, light = 1] of rows) {
      const start = g.p.length / 3;
      for (let i = 0; i < n; i++) {
        const a = phase + (i * tau) / n;
        const fold = sin(3 * a + v * 0.71) + 0.46 * cos(5 * a - phase);
        const k = r * (1 + rough * fold);
        point(
          g,
          x + rx * k * cos(a) + v * lean,
          y + h * (v + rough * r * (0.23 * fold + 0.35 * cos(a + phase))),
          z + rz * k * sin(a),
          color,
          light * (1 + rough * fold),
        );
      }
      if (last !== undefined) join(g, last, start, n);
      last = start;
    }
    cap(g, last, n);
  }
  function stone(g, x, y, z, w, h, d, far = false) {
    const crown = far ? 0x375577 : pick([0x648c91, 0x58939b, 0x678299, 0x718ea4]);
    const k = range(0.69, 1.12);
    const chip = w < 0.32;
    const rows =
      far || chip
        ? [
            [-0.37, 0.96, 0x191939],
            [0.64, 0.89, chip ? 0x405571 : 0x27345b],
            [1, 0.56, crown],
          ]
        : [
            [-0.55, 0.85, 0x231c41],
            [0.13, 1, 0x343564, k],
            [0.52, 0.91, 0x465779, k],
            [0.64, 0.99, 0x587792, k],
            [0.86, 0.9, crown, k],
            [1, 0.57, crown, k * 1.13],
          ];
    profile(g, x, y, z, w, h, d, rows, chip ? 5 : far ? 6 : 8, 0.135, jitter(0.23) * w);
  }
  function pebble(g, x, y, z, r, h, c, n = 5) {
    const k = range(0.58, 0.94);
    const b = point(g, x + 0.14 * r, y + h, z, c, 1.22);
    for (let i = 0; i < n; i++) {
      const a = (tau * i) / n + z;
      point(g, x + r * cos(a), y, z + r * k * sin(a), c, 0.64 + 0.24 * cos(a));
      g.i.push(b, b + 1 + ((i + 1) % n), b + 1 + i);
    }
  }

  // All stipes, midribs, floats and blades stay G > B > R after the
  // archive's square-root colour quantization. DiveLight bends these
  // together, with most of the movement between .5 and 1.6 tiles high.
  const malachite = [0x0b4e34, 0x19b958, 0x65ff78];
  const jade = [0x0d5948, 0x1dca82, 0x95ffbc];
  const fern = [0x164d2a, 0x41c655, 0x91ff9f];
  const deep = [0x092f25, 0x0d764e, 0x33b578];
  const fronds = [malachite, fern, jade, malachite];
  function blade(g, x, y, z, angle, h, reach, width, palette, k, segments) {
    const dx = cos(angle),
      dz = sin(angle),
      phase = random() * tau;
    const twist = jitter(1.12),
      curl = range(0.05, 0.34);
    const [rootColor, mid, tip] = palette;
    const base = point(g, x, y, z, rootColor, k);
    let prev;
    for (let i = 1; i <= segments; i++) {
      const t = i / (segments + 1),
        a = angle + twist * t;
      const f = sin(PI * t);
      const w = width * (0.34 + 0.87 * f) * (1 + 0.18 * sin(13 * t + phase));
      const r = reach * (t * (0.5 + 0.5 * t) + 0.09 * f * sin(6 * t + phase));
      const wave = width * sin(7 * t + phase) * f * 0.54;
      const u = x + dx * r - dz * wave + h * 0.11 * t * t;
      const v = z + dz * r + dx * wave;
      const lift = y + h * (t + curl * f);
      const color = t < 0.53 ? mix(rootColor, mid, t * 1.88) : mix(mid, tip, (t - 0.53) * 1.92);
      const first = g.p.length / 3;
      for (let side = -1; side <= 1; side++) {
        const fold = side * w;
        point(
          g,
          u - sin(a) * fold,
          lift + (side ? fold * 0.32 * sin(phase + 5 * t) : 0.34 * w),
          v + cos(a) * fold,
          color,
          k * (side === 0 ? 1.29 : side < 0 ? 0.64 : 0.89),
        );
      }
      if (prev === undefined) g.i.push(base, first + 1, first, base, first + 2, first + 1);
      else {
        quad(g, prev, prev + 1, first + 1, first);
        quad(g, prev + 1, prev + 2, first + 2, first + 1);
      }
      prev = first;
    }
    const end = point(g, x + reach * dx + h * 0.11, y + h, z + reach * dz, tip, 1.12 * k);
    g.i.push(prev, prev + 1, end, prev + 1, prev + 2, end);
  }
  function rosette(g, x, y, z, h, spread, palette, count, steps = 3) {
    const phase = tau * random();
    for (let j = 0; j < count; j++) {
      const t = (j + 1) / count;
      blade(
        g,
        x,
        y,
        z,
        phase + 2.4 * j + jitter(0.3),
        h * (0.34 + 0.66 * t) * range(0.87, 1.04),
        spread * (1.1 - 0.76 * t),
        min(0.185, 0.18 * h) * range(0.61, 1.09),
        palette,
        0.67 + 0.32 * t,
        steps,
      );
    }
  }
  // Giant bladder kelp. Two ranks of pendant blades alternate around a
  // sinuous stalk. Smaller branching fans fill the light between them.
  function kelp(g, x, y, z, h, palette, far) {
    const phase = tau * random(),
      a = jitter(0.69);
    const count = far ? 5 : 8;
    const reach = min(0.77, h * 0.32);
    let prev;
    for (let i = 0; i <= count; i++) {
      const t = i / count;
      const u = x + reach * (0.34 * sin(6 * t + phase) * t + 0.38 * t);
      const v = z + reach * 0.23 * sin(4 * t + a) * t;
      const lift = y + h * 0.79 * t;
      const w = (0.056 - 0.028 * t) * min(1, h * 0.6);
      const first = g.p.length / 3;
      for (let j = 0; j < 3; j++) {
        const theta = (j * tau) / 3 + 0.4;
        point(g, u + w * cos(theta), lift, v + w * sin(theta), palette[1], 0.34 + 0.51 * t);
      }
      if (i) {
        join(g, prev, first, 3);
        const side = a + (i % 2 ? PI : 0) + 0.63 * sin(i * 1.9 + phase);
        const spread = reach * range(0.74, 1.14) * (1.13 - t * 0.43);
        blade(
          g,
          u,
          lift,
          v,
          side,
          h * range(0.11, 0.21),
          spread,
          spread * 0.24,
          palette,
          0.45 + 0.54 * t,
          far ? 2 : 4,
        );
        if (!far && i % 3 === 1) {
          profile(
            g,
            u + cos(side) * w,
            lift - w,
            v + sin(side) * w,
            w * 1.2,
            w * 3.7,
            w * 1.2,
            [
              [0, 0.46, palette[0]],
              [0.55, 1, palette[1]],
              [1, 0.54, palette[2]],
            ],
            5,
            0.03,
          );
        }
      }
      prev = first;
    }
    cap(g, prev, 3);
  }

  // Sugar kelp grows in long sheets. A shared bend gives a stand the
  // same current direction, then the two margins roll around each rib.
  function ribbons(g, x, y, z, h, count, palette) {
    const phase = random() * tau;
    for (let j = 0; j < count; j++) {
      const s = (j + 0.5) / count - 0.5,
        a = phase + 3 * s;
      const length = h * (1 - abs(s) * 0.75) * range(0.83, 1.07);
      const width = min(0.26, length * range(0.073, 0.136));
      const base = point(g, x + s * 0.44, y, z, palette[0]);
      let prev;
      for (let i = 1; i <= 10; i++) {
        const t = i / 11,
          wave = t * (1.24 - 0.24 * t);
        const u = x + s * (0.44 + t * 1.13) + length * (0.13 * sin(7 * t + a) * wave + 0.1 * t);
        const v = z + 0.27 * sin(6 * t + a) - t * t * 0.24;
        const turn = 1.23 * sin(7 * t + phase + j);
        const w = width * sin(PI * t) ** 0.63 * (1 + 0.17 * sin(23 * t + a));
        const lift = y + length * wave;
        const c =
          t < 0.67 ? mix(palette[0], palette[1], 1.49 * t) : mix(palette[1], palette[2], (t - 0.67) * 3);
        const first = g.p.length / 3;
        for (let side = -1; side <= 1; side++) {
          point(
            g,
            u + side * w * cos(turn),
            lift + side * w * 0.36 * cos(t * 15 - a),
            v + side * w * sin(turn) + (side ? 0 : w * 0.36),
            c,
            side ? 0.82 + side * 0.22 : 1.42,
          );
        }
        if (i === 1) g.i.push(base, first + 1, first, base, first + 2, first + 1);
        else {
          quad(g, prev, prev + 1, first + 1, first);
          quad(g, prev + 1, prev + 2, first + 2, first + 1);
        }
        prev = first;
      }
      const tip = point(
        g,
        x + s * 1.57 + length * (0.13 * sin(7 + a) + 0.1),
        y + length,
        z + 0.27 * sin(6 + a) - 0.24,
        palette[2],
      );
      g.i.push(prev, prev + 1, tip, prev + 1, prev + 2, tip);
    }
  }

  // Small seagrass in the sand uses curled, tapered strips instead of a
  // second tall canopy. Leave room to swim above the tussocks.
  function grass(g, x, y, z, h, count, palette) {
    const phase = random() * tau;
    for (let i = 0; i < count; i++) {
      const a = phase + i * 2.4,
        dx = cos(a),
        dz = sin(a);
      const l = h * range(0.52, 1.14),
        w = h * range(0.06, 0.14);
      const spread = range(0.26, 0.83) * min(h, 0.35);
      const start = g.p.length / 3;
      for (const t of [0, 0.61]) {
        const d = spread * (0.14 + t * t);
        for (const s of [-w, w]) {
          point(
            g,
            x + d * dx - s * dz + t * h * 0.09,
            y + t * l,
            z + d * dz + s * dx,
            t ? palette[1] : palette[0],
            0.77,
          );
        }
      }
      const end = point(g, x + spread * dx + min(h, 0.35) * 0.19, y + l, z + spread * dz, palette[2]);
      quad(g, start, start + 1, start + 3, start + 2);
      g.i.push(start + 2, start + 3, end);
    }
  }

  // Warm reef colonies. The pink and gold edges carry a little extra red
  // radiance because the dive pass absorbs red much faster than green.
  const rose = [0x922849, 0xff5452, 0xffc382];
  const honey = [0x9e4241, 0xff972d, 0xffe281];
  const orchid = [0x622568, 0xe3569e, 0xffc6c5];
  function coral(g, x, y, z, h, palette) {
    const [shadow, flesh, tip] = palette,
      angle = jitter(0.42);
    const dx = cos(angle),
      dz = sin(angle);
    function fork(u, v, w, lean, depth) {
      const r = 0.021 + 0.018 * depth;
      const length = range(0.18, 0.27);
      let prev;
      for (let j = 0; j <= 3; j++) {
        const t = j / 3,
          a = lean * (0.91 + 0.24 * sin(PI * t));
        const off = u + t * length * sin(a),
          rise = v + t * length * cos(a);
        const bend = w + t * 0.03 * sin(u * 11);
        const first = g.p.length / 3;
        const radius = r * (j === 3 ? 0.64 : j === 2 && depth === 0 ? 1.16 : 1);
        const color = depth === 0 && j > 1 ? tip : mix(shadow, flesh, smooth(rise, -0.1, 0.52));
        for (let i = 0; i < 5; i++) {
          const b = (tau * i) / 5,
            lateral = off + radius * cos(b) * cos(a);
          const f = bend + radius * sin(b);
          point(
            g,
            x + h * (dx * lateral - dz * f),
            y + h * (rise - radius * cos(b) * sin(a)),
            z + h * (dz * lateral + dx * f),
            color,
            1.24 + 0.63 * t,
          );
        }
        if (j) join(g, prev, first, 5);
        prev = first;
        if (j === 3 && depth) {
          for (const s of [-1, 1])
            fork(off, rise - 0.02, bend, lean * 0.59 + s * range(0.39, 0.89), depth - 1);
        }
      }
      cap(g, prev, 5);
    }
    fork(0, -0.06, 0, jitter(0.23), 3);
    for (const s of [-1, 1]) fork(0, 0.01, 0, s * 1.13, 2);
  }
  function sponges(g, x, y, z, size, palette) {
    const [shadow, body, lip] = palette;
    for (let j = 0; j < 3; j++) {
      const a = (tau * j) / 3,
        k = range(0.63, 1.15) * size;
      const u = x + cos(a) * 0.19 * size,
        v = z + sin(a) * 0.14 * size;
      profile(
        g,
        u,
        y - 0.06,
        v,
        0.13 * k,
        0.57 * k,
        0.13 * k,
        [
          [0, 0.65, shadow],
          [0.86, 1.04, body, 1.6],
          [1, 0.99, lip, 1.7],
          [0.97, 0.67, lip],
          [0.78, 0.53, 0x431b42],
        ],
        6,
        0.064,
        cos(a) * k * 0.13,
      );
    }
  }
  function plates(g, x, y, z, size, palette) {
    const [shadow, body, lip] = palette;
    for (let i = 0; i < 5; i++) {
      const s = size * (1 - 0.106 * i),
        a = i * 2.4;
      profile(
        g,
        x + 0.21 * s * cos(a),
        y + 0.086 * i * size - 0.09,
        z + 0.14 * s * sin(a),
        s * 0.38,
        0.2 * size,
        s * 0.34,
        [
          [-0.45, 0.18, shadow],
          [0.45, 1, body],
          [0.6, 1.03, lip, 1.7],
          [0.78, 0.86, body, 1.72],
          [0.66, 0.37, shadow, 1.4],
        ],
        10,
        0.19,
      );
    }
  }
  function star(g, x, z, r) {
    const a = tau * random();
    const center = point(g, x, r * 0.24, z, 0xffc35d, 2);
    for (let j = 0; j < 10; j++) {
      const s = j % 2 ? 0.41 : range(0.88, 1.11),
        b = a + (PI * j) / 5;
      const u = r * cos(b) * s,
        v = r * sin(b) * s;
      point(g, x + u, 0.006, z + v, 0xa73937);
      point(g, x + u * 0.83, r * (j % 2 ? 0.1 : 0.073), z + v * 0.83, j % 2 ? 0xff5126 : 0xffab43, 1.94);
      const k = center + 1 + j * 2,
        n = center + 1 + ((j + 1) % 10) * 2;
      quad(g, k, k + 1, n + 1, n);
      g.i.push(center, n + 1, k + 1);
    }
  }
  function scallop(g, x, z, r, base) {
    const angle = tau * random(),
      hinge = point(g, x, 0.008, z, base);
    for (let i = 0; i <= 12; i++) {
      const a = angle + (i - 6) * 0.21,
        dx = cos(a) * r,
        dz = sin(a) * r;
      const f = i % 2 ? 1 : 0.69;
      const mid = point(g, x + dx * 0.53, 0.008 + r * 0.32 * f, z + dz * 0.53, base, f * 1.3);
      point(g, x + dx * (0.9 + 0.1 * f), 0.007, z + dz * (0.9 + 0.1 * f), 0xffedb2, f * 1.36);
      if (i) {
        g.i.push(hinge, mid, mid - 2);
        quad(g, mid - 2, mid, mid + 1, mid - 1);
      }
    }
  }
  // Crescent rims leave the centres open. No transparent planes are needed
  // in the opaque field archive. The little suspended flecks drift with kelp.
  function bubbles(g, x, y, z, count) {
    let rise = 0;
    const phase = tau * random();
    for (let j = 0; j < count; j++) {
      rise += range(0.145, 0.35);
      const u = x + 0.12 * sin(4 * rise + phase) + 0.12 * rise + jitter(0.094);
      const v = z + 0.076 * cos(5 * rise + phase);
      const r = range(0.031, 0.083);
      for (const side of [-1, 1]) {
        const arc = side === 1 ? 1.26 : 0.91;
        let prev;
        for (let i = 0; i <= 6; i++) {
          const a = PI * 0.5 + 0.34 + (i / 3 - 1) * arc;
          const start = g.p.length / 3;
          for (const f of [1, 1 - 0.23 * sin(((i + 1) * PI) / 8)]) {
            const t = r * side * f * sin(a);
            point(
              g,
              u + r * side * f * cos(a),
              y + rise + 0.71 * t,
              v - 0.7 * t,
              side > 0 ? 0xe4ffff : 0x55bddb,
              side > 0 ? 1.85 : 1.13,
            );
          }
          if (i) quad(g, prev, start, start + 1, prev + 1);
          prev = start;
        }
      }
      pebble(g, u - 0.33 * r, y + rise + 0.34 * r, v - 0.29 * r, r * 0.19, r * 0.27, 0xfaffff, 4);
    }
  }
  function speck(g, x, y, z, size) {
    const p = point(g, x - size, y, z, 0x76efda);
    point(g, x, y - size * 0.83, z + size * 0.76, 0x44b49e);
    point(g, x + size, y, z, 0x8bffe4);
    point(g, x, y + size * 0.83, z - size * 0.76, 0xb7ffdf, 1.94);
    quad(g, p, p + 1, p + 2, p + 3);
  }

  // Ribbed ammonites exposed in the shoulders of the reef. Each whorl
  // grows just wide enough to overlap the previous turn. Sink the back
  // into the host stone and roll the last chamber inward to a dark cup.
  function ammonite(g, x, y, z, size, hand, shell) {
    const n = 12;
    let last;
    function ring(t, width, color, light) {
      const a = t - 0.48,
        r = size * exp(0.17 * t);
      const start = g.p.length / 3;
      for (let j = 0; j < n; j++) {
        const b = (hand * tau * j) / n,
          radial = r * (1 + width * cos(b));
        const u = radial * sin(a),
          v = r * width * sin(b);
        point(
          g,
          x + hand * radial * cos(a),
          y + 0.8 * u + 0.6 * v,
          z - 0.6 * u + 0.8 * v,
          color,
          light * (0.78 + 0.22 * sin(b)),
        );
      }
      if (last !== undefined) join(g, last, start, n);
      last = start;
    }
    for (let i = -88; i < 0; i++) {
      const rib = i % 2 === 0;
      ring((i * PI) / 20, rib ? 0.56 : 0.49, rib ? shell : 0xa44c59, 1.67 + 0.009 * i);
    }
    ring(0, 0.62, 0xffe7ad, 1.72);
    ring(0.07, 0.47, 0xffc487, 1.4);
    ring(-0.22, 0.34, 0x55234a, 0.73);
    cap(g, last, n);
  }

  // Recess the tunnel north of the warp. The opening itself spans the
  // entire swim lane, with the nearest stone behind the swimmer's head.
  function grotto({ x, z }) {
    const g = cell(x, z);
    const rows = [
      [0.65, 1.39, -1.33, 0x0b0823],
      [0.71, 1.56, -0.82, 0x131337],
      [0.77, 1.71, -0.48, 0x21315a],
      [0.84, 1.84, -0.35, 0x418797],
      [0.93, 1.94, -0.31, 0x75b8c4],
      [1.17, 2.12, -0.41, 0x44748b],
      [1.33, 2.32, -0.71, 0x365777],
      [1.48, 2.4, -1.07, 0x54798b],
      [1.57, 1.86, -1.62, 0x253555],
    ];
    const center = point(g, x, 0, z - 1.33, 0x0b0922);
    const n = 20;
    let last;
    for (const [rx, ry, offset, color] of rows) {
      const start = g.p.length / 3;
      for (let j = 0; j <= n; j++) {
        const a = (j * PI) / n,
          lobe = 0.038 * sin(a * 7) + 0.033 * cos(a * 13);
        const u = cos(a) * (1 + lobe),
          v = sin(a) * (1 + lobe);
        point(
          g,
          x + u * rx + 0.09 * v,
          -0.045 + v * ry,
          z + offset + lobe * 1.7,
          color,
          0.54 + 0.41 * v + 0.21 * sin(9 * a),
        );
        if (!j) continue;
        const k = start + j;
        if (last === undefined) g.i.push(center, k - 1, k);
        else quad(g, last + j - 1, k - 1, k, last + j);
      }
      last = start;
    }
    for (const side of [-1, 1]) {
      const u = x + side * 1.31;
      stone(g, u, 0.23, z - 0.34, 0.61, 1.64, 0.58);
      stone(g, u + 0.32 * side, 0.16, z + 0.05, 0.73, 0.86, 0.4);
      stone(g, x + side * 0.98, 0.15, z + 0.13, 0.32, 0.39, 0.3);
      rosette(g, u, 1.48, z - 0.32, 1.52, 0.74, malachite, 6, 4);
      sponges(g, u, 0.8, z + 0.18, 0.67, honey);
      bubbles(g, x + side * 0.93, 0.41, z + 0.27, 5);
      kelp(g, x + 1.97 * side, 0.31, z - 0.15, 2.43, fern, false);
    }
    const side = z < 10 ? -1 : 1;
    ammonite(g, x + side * 1.32, 1.29, z + 0.22, 0.48, side, z < 10 ? 0xffaf69 : 0xff96ad);
    for (let i = -2; i <= 2; i++) {
      const u = x + i * 0.49,
        h = 2.09 - i * i * 0.13;
      stone(g, u, h, z - 0.81, 0.48, range(0.38, 0.67), 0.49);
      if (i !== 0) plates(g, u, h + 0.12, z - 0.53, 0.65, i > 0 ? orchid : rose);
      grass(g, u, h + 0.38, z - 0.87, range(0.32, 0.84), 7, jade);
    }
  }
  warps.forEach(grotto);

  // Tall branching colonies mark different bends, including the first
  // look north from the Mossdeep dive at (25,15).
  const gardens = [
    [22.67, 12.86, 1.73, rose, -1],
    [27.17, 13.19, 1.18, honey],
    [28.87, 21.8, 1.16, orchid],
    [24.94, 29.78, 1.33, rose],
    [32.16, 37.07, 1.61, honey],
    [24.33, 41.13, 1.21, honey],
    [34.02, 51.1, 1.27, rose],
    [24.13, 62.5, 1.47, orchid],
    [37.93, 69.83, 1.56, rose],
    [28.03, 75.91, 1.19, honey],
    [12.34, 37.18, 1.82, honey],
    [17.18, 45.17, 1.28, orchid],
    [11.85, 52.3, 1.47, rose],
    [18.87, 61.82, 1.6, honey],
    [38.25, 33.08, 1.34, orchid],
    [34.06, 39.6, 1.24, honey],
    [41.92, 45.15, 1.42, rose],
    [50.57, 28.25, 1.78, orchid],
    [48.27, 35.22, 1.23, honey],
    [52.9, 42.2, 1.46, rose],
    [43.09, 51.91, 1.3, orchid],
    [69.35, 6.01, 1.52, honey],
    [67.06, 14.98, 1.32, rose],
    [76.56, 19.38, 1.62, rose],
    [54.05, 10.13, 1.62, orchid],
    [64.94, 31.19, 1.74, honey],
    [69.88, 46.55, 1.73, rose],
    [73.94, 55.86, 1.29, orchid],
  ];
  for (const [x, z, h, palette, fossil] of gardens) {
    const g = cell(x, z);
    const y = shelf(x, z);
    stone(g, x, y - 0.15, z, 0.62, 0.54, 0.5);
    if (fossil) ammonite(g, x, y + 0.27, z + 0.39, 0.42, fossil, 0xffc27a);
    coral(g, x, y + 0.24, z, h, palette);
    plates(g, x - 0.26, y, z + 0.35, 0.85, palette === honey ? rose : honey);
    rosette(g, x + 0.28, y + 0.06, z + 0.26, 0.79, 0.52, jade, 5);
    bubbles(g, x + 0.45, y + 0.5, z + 0.27, 7);
  }

  function reef(x, z, distance) {
    const g = cell(x, z),
      far = distance > 2.5;
    const u = x + jitter(0.22),
      v = z + jitter(0.22);
    if (mouth(u, v) < 1.92) return;
    const y = shelf(u, v),
      room = clearance(u, v) - y;
    const hollow = distance > 1.8;
    const crest = sin(0.91 * x + 0.62 * z) * cos(0.31 * x - 0.85 * z);
    const shoal = 0.51 + 0.37 * crest + 0.15 * sin(z * 2 - x);
    if (far) {
      // Broken ranks of distant pinnacles, with blue valleys in between.
      if (random() < 0.17 + 0.11 * crest) {
        const r = range(0.68, 1.29);
        stone(g, u, y - 0.38, v, r, min(room + 0.12, range(0.74, 1.93)), r * 0.91, true);
      } else if (random() < 0.35 * shoal + 0.09) {
        const h = min(room, range(1.34, 3.97));
        if (h > 0.85) {
          kelp(g, u, y - 0.36, v, h, deep, true);
          rosette(g, u, y - 0.32, v, h * 0.83, 0.86, deep, 4, 2);
        }
      }
      return;
    }
    const rock = random() < (hollow ? 0.34 : 0.79);
    const h = rock ? min(room, range(0.19, hollow ? 1.4 : 0.79)) : 0;
    if (rock) {
      const r = range(0.41, 0.69);
      stone(g, u, y - 0.13, v, r, h + 0.12, r * range(0.72, 1.12));
    }
    const base = y + h * 0.69 - 0.12;
    const tall = min(room - h * 0.69, range(1.29, 2.49) + 0.67 * crest);
    const palette = hollow && shoal < 0.59 ? deep : pick(fronds);
    if (tall > 1 && random() < 0.19 + 0.53 * shoal) {
      kelp(g, u, base, v, tall, palette, false);
      if (random() < 0.54) kelp(g, u - 0.21, base, v + 0.08, tall * 0.74, deep, true);
    }
    if (tall > 0.54 && random() < 0.73) {
      rosette(
        g,
        u,
        base,
        v,
        min(tall, range(0.85, 1.89)),
        range(0.38, 0.71),
        palette,
        5 + floor(random() * 4),
        4,
      );
    } else if (rock && tall > 0.43 && !hollow) {
      const colony = pick([plates, sponges]);
      colony(g, u, base + 0.12, v, min(0.99, tall), pick([rose, honey, orchid]));
    }
    if (hollow) return;
    const theta = tau * random();
    for (let i = 0; i < 4; i++) {
      const a = theta + i * 1.57,
        px = u + 0.47 * cos(a),
        pz = v + 0.47 * sin(a);
      const b = shelf(px, pz),
        r = range(0.11, 0.29);
      if (coast(px, pz) > 0.1 || mouth(px, pz) < 1.42) continue;
      if (i % 2 === 0) {
        stone(g, px, b - 0.09, pz, r, r * 1.29, r * 0.87);
        grass(g, px, b + r * 0.42 - 0.09, pz, range(0.23, 0.54), 5, pick(fronds));
      } else if (random() < 0.33) {
        const c = pick([rose, honey, orchid]);
        sponges(g, px, b - 0.065, pz, range(0.46, 0.87), c);
      } else grass(g, px, b - 0.13, pz, range(0.3, 0.76), 7, palette);
    }
  }

  function sandbar(x, z) {
    const g = cell(x, z),
      id = tile(x, z);
    const scour = id === 0x2b8;
    // A shallow depression and a few flecks of nacre hint at each hidden
    // item. The live pickup and its flag remain entirely cartridge-owned.
    if (scour) {
      const tint = x === 12 ? 0xffb36a : x === 50 ? 0xa0f8ee : x === 34 ? 0xffbad2 : 0xff7858;
      for (let i = 0; i < 13; i++) {
        const a = (tau * i) / 13,
          r = range(0.23, 0.32);
        pebble(
          g,
          x + r * cos(a),
          0.002,
          z + r * sin(a) * 0.76,
          range(0.027, 0.056),
          range(0.013, 0.039),
          i % 4 ? 0x96795e : tint,
        );
      }
    }
    const edge = coast(x, z) < 0.84;
    const window = id === 0x216;
    const u = x + jitter(0.36),
      v = z + jitter(0.36);
    if (!scour && random() < (edge ? 0.76 : 0.33)) {
      const color = pick([0xba926a, 0xb9aa88, 0x7c948b, 0x8c827b]);
      for (let i = 0; i < 6; i++) {
        const r = 0.02 + 0.089 * random() ** 3;
        pebble(g, u + jitter(0.35), 0.002, v + jitter(0.21), r, r * 0.31, i % 3 ? color : 0xffe2af);
      }
      if (random() < 0.24) scallop(g, u, v, range(0.13, 0.22), pick([0xfe9676, 0xe69798, 0xeeb572]));
      else if (random() < 0.09) star(g, u, v, range(0.15, 0.26));
    }
    if (mouth(x, z) > 1.84 && !scour && !window) {
      const bed = sin(0.99 * x + 0.46 * z) + 0.66 * cos(1.49 * z - 0.61 * x);
      const meadow = bed > 0.89 && id !== 0x256 && id !== 0x252;
      const count = edge ? 7 : meadow ? 5 : 1;
      for (let j = 0; j < count; j++) {
        const px = x + jitter(0.49),
          pz = z + jitter(0.49),
          d = coast(px, pz);
        if (d < 0.27) {
          const h = range(0.37, 0.86) * (1 - d * 1.67);
          if (j % 3 === 0) rosette(g, px, -0.013, pz, h, 0.26, pick(fronds), 5);
          else grass(g, px, -0.014, pz, h, 6, pick(fronds));
        } else if (meadow || random() < 0.17) {
          grass(g, px, -0.006, pz, range(0.091, meadow ? 0.31 : 0.17), 4, pick(fronds));
        }
      }
    }
    if (edge && !scour && random() < 0.082) bubbles(g, u, 0.06, v, 3 + floor(5 * random()));
    // Little pools of marine snow pick out the slant of the refracted key.
    const shaft = 0.77 * u + 0.49 * v;
    const count = 1 + floor(random() * 4 * (0.5 + 0.5 * sin(shaft * 1.44)));
    for (let j = 0; j < count; j++) {
      const lift = range(0.13, 2.72);
      speck(g, u + 0.52 * lift + jitter(0.34), lift, v - 0.27 * lift + jitter(0.23), range(0.009, 0.027));
    }
  }
  for (const { x, z, distance } of tiles) {
    if (!distance) sandbar(x, z);
    else if (distance < 9 && z < height - 1) reef(x, z, distance);
  }

  // Alternate groves and gaps. The largest sheets grow along the second
  // shelf, so the moving light can reach the centres of the swim lanes.
  for (const { x, z, distance } of tiles) {
    if (distance < 1.9 || distance > 6 || z > height - 2 || mouth(x, z) < 2.4) continue;
    const light = sin(0.96 * x + 0.38 * z) + 0.63 * cos(z * 1.04 - 0.67 * x);
    if (random() > 0.34 + 0.29 * light) continue;
    const u = x + jitter(0.28),
      v = z + jitter(0.24),
      y = shelf(u, v);
    const h = min(clearance(u, v) - y, range(1.66, 3.62));
    if (h > 1.22)
      ribbons(cell(x, z), u, y - 0.38, v, h, distance < 3 ? 4 : 3, distance > 3.6 ? deep : pick(fronds));
  }

  for (const { x, z, distance } of tiles) {
    if (distance || z < 44 || z > 70 || x < 23 || x > 41) continue;
    const g = cell(x, z);
    for (let i = 0; i < 16; i++) {
      const u = x + jitter(0.5),
        v = z + jitter(0.5),
        t = eelgrass(u, v);
      if (random() > t || coast(u, v) < 0.36) continue;
      const h = 0.13 + t * range(0.11, 0.206);
      if (i % 4) grass(g, u, -0.009, v, h, 5, pick(fronds));
      else rosette(g, u, -0.009, v, h, 0.24, jade, 4, 2);
    }
  }
  for (const [x, z, count] of [
    [23.54, 15.44, 9],
    [26.56, 16.55, 4],
    [29.27, 49.34, 6],
    [27.19, 56.88, 8],
    [34.1, 56.29, 11],
    [36.29, 62.27, 8],
    [57.98, 9.57, 7],
    [62.69, 31, 7],
    [71.98, 49.36, 6],
    [68.5, 55.84, 7],
  ])
    bubbles(cell(x, z), x, 0, z, count);
  star(cell(24, 16), 24.11, 16.27, 0.24);
  star(cell(31, 58), 31.47, 58.24, 0.21);

  const material = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide });
  for (const { p, c, i, sand } of cells.values()) {
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    geo.setAttribute("color", new T.Float32BufferAttribute(c, 3));
    geo.setIndex(i);
    geo.computeVertexNormals();
    const n = geo.attributes.normal;
    for (let j = 0; j < n.count; j++) {
      const k = j * 3;
      // Thin leaves scatter light through both faces. Bias their normals
      // toward the window above instead of giving the backs a black stripe.
      if (c[k + 1] > c[k + 2] && c[k + 2] > c[k]) {
        const up = 0.42 + abs(n.getY(j)),
          nx = n.getX(j),
          nz = n.getZ(j);
        const r = 1 / hypot(nx, up, nz);
        n.setXYZ(j, nx * r, up * r, nz * r);
      }
    }
    const mesh = new T.Mesh(geo, material);
    mesh.name = sand ? "Route 127 · shell sand" : "Route 127 · kelp reef";
    if (sand) mesh.userData.fieldMaterial = 1;
    root.add(mesh);
  }
}
