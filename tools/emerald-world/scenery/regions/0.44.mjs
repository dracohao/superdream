// Route 129 • The pearl banks
export const name = "Route 129";
// Chase, Allison, Tisha, Reed, Clarence. Graphics and patrols are live.
export const actors = { 1: 3, 2: 7, 3: 7, 4: 3, 5: 3 };

// Water, beach and banks are drawn by shoreline.mjs.
export const shore = {
  kind: "beach",
  depth: 0.9,
  firm: () => () => true,
  sand: (map) => (x, z) => !map.water(x, z),
  bank: () => () => false,
};

export default function route129(brush, lay) {
  const { T, root, map, random } = brush;
  const { width, height, tile, solid } = map;
  const { PI, sin, cos, abs, floor, hypot, min, max, sqrt } = Math;
  const { clamp, smoothstep: smooth, lerp } = T.MathUtils;
  const tau = PI * 2;
  const range = (a, b) => lerp(a, b, random());
  const jitter = (r) => range(-r, r);
  const pick = (set) => set[floor(random() * set.length)];
  const inks = new Map();
  function ink(c) {
    if (c.isColor) return c;
    if (!inks.has(c)) inks.set(c, new T.Color(c));
    return inks.get(c);
  }
  const mix = (a, b, t) => ink(a).clone().lerp(ink(b), t);
  const milk = 0xdcfffc,
    glass = 0x80f5ec,
    shell = 0xffefbc,
    saffron = 0xffbc36;

  // Indexed, spatially local batches. Water and its highlights both use
  // material zero so the renderer can lift them together under the rider.
  const parts = new Map();
  let dst;
  function patch(x, z, label, size = 5) {
    const key = [label, floor((x + 0.5) / size), floor((z + 0.5) / size)].join();
    if (!parts.has(key)) parts.set(key, { label, p: [], c: [], i: [] });
    dst = parts.get(key);
  }
  const start = () => dst.p.length / 3;
  function point(x, y, z, tint, gain = 1) {
    const { r, g, b } = ink(tint);
    dst.c.push(gain * r, gain * g, gain * b);
    return dst.p.push(x, y, z) / 3 - 1;
  }
  const tri = (a, b, c) => dst.i.push(a, b, c);
  const quad = (a, b, c, d) => dst.i.push(a, b, c, a, c, d);
  function join(lo, hi, n) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      quad(lo + i, hi + i, hi + j, lo + j);
    }
  }
  function lid(ring, peak, n) {
    for (let i = 0; i < n; i++) tri(ring + i, peak, ring + ((i + 1) % n));
  }

  // The 33b..d breakers include solid sea cells. Conversely the ochre
  // mountain crowns have clear collision bits but are entirely landlocked.
  const bank = new Uint8Array(width * height);
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      const id = tile(x, z);
      bank[z * width + x] = solid(x, z) || id === 0x6c || id === 0x71 || id === 0xbe;
    }
  function rock(x, z) {
    return x >= 0 && z >= 0 && x < width && z < height && bank[x + z * width] === 1;
  }
  // A half-cell coastline shared by the submerged sand, shadow, exposed
  // ledge and surf. Interpolate distances, never the metatile numbers.
  const field = new Float32Array(bank.length);
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      const dry = rock(x, z);
      let r = 49;
      for (let v = z - 6; v <= z + 6; v++)
        for (let u = x - 6; u <= x + 6; u++) {
          if (rock(u, v) !== dry) r = min(r, (x - u) ** 2 + (z - v) ** 2);
        }
      field[z * width + x] = (dry ? 1 : -1) * (sqrt(r) - 0.5);
    }
  function coast(x, z) {
    const u = clamp(x, 0, width - 1),
      v = clamp(z, 0, height - 1);
    const i = min(width - 2, floor(u)),
      j = min(height - 2, floor(v));
    const k = j * width + i;
    const d = lerp(
      lerp(field[k], field[k + 1], u - i),
      lerp(field[k + width], field[k + width + 1], u - i),
      v - j,
    );
    return d - hypot(u - x, v - z);
  }
  const chop = (x, z) =>
    0.48 * sin(z * 4.7 - x * 1.3 + 1.8 * sin(1.28 * x + z)) +
    0.32 * sin(z * 8 + x * 1.8 + cos(x * 3.4)) +
    0.2 * cos(x * 4 - z * 10.8);
  const colourWash = (x, z) =>
    0.54 * cos(z * 0.94 - x * 0.48 + 2.4 * sin(x * 0.34 + z * 0.51)) +
    0.27 * sin(x * 0.97 + z * 1.78) +
    0.19 * sin(x * 2.6 - z * 1.71);

  // Split beds of limestone, with cooler slate outcrops on the outer reef.
  // Each cross section shares the same fractures. The strata dip across
  // the face and the last two rings turn over onto the sunlit crown.
  const lime = [0x304755, 0x815f53, 0xb78768, 0xdba97a, 0xf4ce92];
  const slate = [0x1a3953, 0x374d64, 0x606c7b, 0x849092, 0xbdb99a];
  const moss = [0x2b5158, 0x76524b, 0xb6825d, 0x378041, 0x9fc442];
  function stone(x, y, z, rx, rz, h, colours, turn = 0) {
    const n = rx + rz > 2.2 ? 24 : rx + rz > 1 ? 13 : 7;
    const phase = range(0, tau),
      dip = jitter(0.148),
      lean = jitter(0.105);
    const [wet, shade, face, rim, top] = colours;
    const garden = colours === moss;
    const levels =
      n > 7
        ? [
            [0, 0.97, wet],
            [0.25, 1, shade],
            [0.39, 0.99, face],
            [0.445, 0.946, shade],
            [0.47, 0.924, wet],
            [0.495, 0.961, shade],
            [0.535, 0.976, face],
            [0.69, 0.934, face],
            [0.755, 0.919, garden ? 0xdca273 : rim],
            [0.78, 0.907, garden ? 0x705841 : face],
            [0.816, 0.927, garden ? 0x2d5736 : rim],
            [0.91, 0.87, rim],
            [0.976, 0.716, top],
          ]
        : [
            [0, 0.94, wet],
            [0.56, 1, shade],
            [0.83, 0.86, rim],
            [0.97, 0.65, top],
          ];
    // Constrain a whole vertical section together where its base reaches
    // the water. Retain the overhang above the band's dark joint.
    const sections = [];
    for (let j = 0; j < n; j++) {
      const a = (j * tau) / n,
        u = cos(a),
        w = sin(a);
      let f =
        (1 + 0.089 * sin(3 * a + phase) + 0.074 * cos(5 * a - phase) + 0.049 * sin(8 * a + phase)) /
        (u ** 4 + w ** 4) ** 0.18;
      const dx = rx * u * cos(turn) - rz * w * sin(turn);
      const dz = rz * w * cos(turn) + rx * u * sin(turn);
      while (f > 0.24 && coast(x + dx * f, z + dz * f) < 0.022) f *= 0.936;
      const line = dip * u + 0.058 * sin(a * 3 + phase) + 0.033 * cos(7 * a);
      sections.push({ a, dx: dx * f, dz: dz * f, line });
    }
    const base = start();
    for (const [v, s, paint] of levels) {
      const k = start();
      for (let j = 0; j < n; j++) {
        const { a, dx, dz, line } = sections[j];
        const scale = s + 0.034 * sin(5 * a - phase + 4 * v) + 0.02 * cos(7 * a + 9 * v);
        const light = 0.87 + 0.121 * cos(a + turn) + 0.19 * sin(j * 4.5 + phase + v * 3);
        point(
          x + dx * scale + lean * v * min(rx, 1),
          y + h * (v + line * sin(v * PI)),
          z + dz * scale,
          paint,
          light,
        );
      }
      if (k > base) join(k - n, k, n);
    }
    const peak = point(x, y + h, z, top, garden ? 0.78 : 1.05);
    lid(peak - n, peak, n);
    if (garden) {
      // Follow the actual irregular rim with drifts of folded leaves
      // and a few long runners spilling over its southern face.
      for (let i = 0; i < n; i++) {
        const k = 3 * (peak - n + i);
        const u = dst.p[k],
          v = dst.p[k + 1],
          w = dst.p[k + 2];
        if (w < z - 0.46 || random() < 0.36) continue;
        const s = min(range(0.18, 0.42), coast(u, w) + 0.036);
        if (s < 0.115) continue;
        rosette(u, v - 0.022, w, s, false, 7);
        if (i % 3 === 0) flowers(u, v, w, s * 1.32);
        if (w > z && random() < 0.58) {
          const q = k - n * 6;
          const dx = dst.p[q] - u,
            dz = dst.p[q + 2] - w;
          const count = floor(range(4, 10));
          let px = u,
            py = v,
            pz = w;
          for (let j = 0; j < count; j++) {
            const t = (j + 1) / count,
              f = 1.37 * sin(t * 2.18);
            const r = 0.129 - 0.064 * t;
            const ax = u + f * dx,
              ay = v - 0.078 * j,
              az = w + f * dz;
            if (coast(ax, az) < r + 0.05) break;
            twig(px, py, pz, ax, ay, az, 0.023, 0.022, 0x387038, 0x639336);
            bead(ax + 0.056 * cos(j * 3), ay, az, r, r * 0.94, j % 2 ? 0x80c235 : 0x509832);
            px = ax;
            py = ay;
            pz = az;
          }
        }
      }
    }
    return y + h;
  }
  // Soft round grains, pods and polished nacre. Shade the underside in
  // the vertex colours so even a pearl only a few pixels wide reads round.
  function bead(x, y, z, r, h, tint, pearl = false) {
    const n = pearl ? 16 : 7,
      rows = pearl ? 9 : 3;
    const bottom = point(x, y - h, z, tint, 0.32);
    for (let i = 1; i <= rows; i++) {
      const a = (PI * i) / (rows + 1),
        v = -cos(a);
      const first = start();
      for (let j = 0; j < n; j++) {
        const t = (tau * j) / n,
          u = sin(a) * cos(t),
          w = sin(a) * sin(t);
        let c = tint,
          brightness = 0.73 + 0.34 * v + 0.09 * u;
        if (pearl) {
          const glint = max(0, 0.49 * u + 0.727 * v + 0.48 * w) ** 28;
          c = mix(0x8376b3, 0x9de6ff, smooth(v, -0.82, -0.1))
            .lerp(ink(0xffedf0), smooth(v + 0.52 * u, -0.45, 0.42))
            .lerp(ink(0xfff9c6), smooth(v, 0.56, 0.96));
          brightness = 0.92 + 0.22 * u + glint * 1.52;
        }
        point(x + r * u, y + h * v, z + r * w, c, brightness);
      }
      if (i > 1) join(first - n, first, n);
      else for (let j = 0; j < n; j++) tri(first + j, first + ((j + 1) % n), bottom);
    }
    const top = point(x, y + h, z, tint, 1.16);
    lid(top - n, top, n);
  }
  // A hinged fan shell. Radial pleats continue across the turned lip,
  // with a violet hollow behind the pearl and a copper outer valve.
  function scallop(x, y, z, scale, angle, blush) {
    const cs = cos(angle),
      sn = sin(angle);
    function vertex(u, v, w, c, f) {
      point(x + scale * (u * cs - w * sn), y + scale * v, z + scale * (w * cs + u * sn), c, f);
    }
    const n = 28;
    for (const upper of [false, true]) {
      const rows = upper
        ? [0, 0.39, 0.72, 0.9, 0.97, 1, 0.956, 0.65, 0.32, 0]
        : [0, 0.26, 0.55, 0.77, 0.94, 1, 0.92, 0.64, 0.22, 0];
      const tones = [
        0x84507f,
        0x987cb5,
        0xffb5bc,
        0xffdbb1,
        shell,
        0xffefda,
        blush,
        blush,
        0x9e4153,
        0x75384b,
      ];
      for (let i = 0; i < rows.length; i++) {
        const t = rows[i],
          outside = i > 5;
        for (let j = 0; j <= n; j++) {
          const a = ((2 * j) / n - 1) * 1.47;
          const rib = j % 2,
            r = t * (1 - 0.058 * rib + 0.04 * cos(6 * a + angle));
          const u = (0.134 + 0.63 * r) * sin(a);
          const f = (0.19 + 0.81 * cos(a)) * r;
          const bowl =
            0.34 * u * u +
            0.11 * cos(PI * 2 * t) +
            0.036 * rib * t -
            (outside ? 0.12 * sin(PI * t) + 0.033 : 0);
          const v = upper ? 0.14 + f * 0.95 + 0.17 * r : 0.153 + bowl;
          const w = upper ? -0.42 - 0.27 * f + bowl : -0.42 + f * 1.23;
          const k = start();
          // A broken band of nacre across the flutes, with cooler
          // violet wings on the shells facing the open eastern channel.
          const wash = smooth(abs(a), 0.35, 1.4);
          const lip = mix(tones[i], x > 30 ? 0x5899bf : 0xd45a55, wash * (i === 5 ? 0.14 : 0.7));
          if (i === 3) lip.lerp(ink(blush), 0.52 + 0.36 * sin(a * 9));
          if (i === 4) lip.lerp(ink(0xfff9de), 0.8);
          vertex(u, v, w, lip, (rib ? 0.68 : 1.07) * (0.88 + 0.15 * cos(a)));
          if (!i || !j) continue;
          if (upper) quad(k - n - 2, k - n - 1, k, k - 1);
          else quad(k - n - 2, k - 1, k, k - n - 1);
        }
      }
    }
    bead(
      x - 0.11 * scale * sn,
      y + 0.353 * scale,
      z + 0.11 * scale * cs,
      0.289 * scale,
      0.289 * scale,
      0xfff4ed,
      true,
    );
  }

  function twig(x, y, z, u, v, w, r, tip, c, end, n = 6) {
    const k = start();
    const axis = new T.Vector3(u - x, v - y, w - z).normalize();
    const a = new T.Vector3(axis.y, -axis.x, 0).normalize();
    const b = new T.Vector3().crossVectors(a, axis);
    for (const top of [false, true])
      for (let i = 0; i < n; i++) {
        const t = (i * tau) / n,
          s = top ? tip : r;
        const dx = cos(t) * s,
          dz = sin(t) * s;
        point(
          (top ? u : x) + dx * a.x + dz * b.x,
          (top ? v : y) + dx * a.y + dz * b.y,
          (top ? w : z) + dx * a.z + dz * b.z,
          top ? end : c,
        );
      }
    join(k, k + n, n);
    lid(k + n, point(u, v, w, end), n);
  }
  function coral(x, y, z, size) {
    const a = jitter(0.75),
      c = pick([0xff5643, 0xff8157, 0xe34957]),
      edge = 0xffc777;
    for (let i = -2; i <= 2; i++) {
      const dx = i * 0.24,
        dy = range(0.41, 0.59);
      const u = x + size * dx * cos(a),
        v = y + size * dy,
        w = z + size * (dx * sin(a) + jitter(0.12));
      twig(x, y - 0.05, z, u, v, w, size * 0.091, size * 0.054, 0x9b3843, c);
      for (const b of [-1, 1]) {
        const tx = u + size * (dx * 0.26 + b * 0.096);
        const ty = v + size * range(0.13, 0.46),
          tz = w + size * jitter(0.123);
        twig(u, v - 0.024, w, tx, ty, tz, 0.063 * size, 0.035 * size, c, edge);
        bead(tx, ty, tz, size * 0.055, size * 0.069, shell);
      }
    }
  }
  // Folded sword leaves. A ridge along the blade gives the lit and
  // shaded sides different normals, even at the scale of a small sprig.
  const greens = [0x1b754a, 0x339541, 0x69ac29, 0x99bd36];
  const weed = [0x168b78, 0x358f66, 0x3cb381, 0x85cb5b];
  function rosette(x, y, z, size, wet = false, petals = 9) {
    const palette = wet ? weed : greens;
    const angle = range(0, tau);
    for (let i = 0; i < petals; i++) {
      const a = angle + i * 2.4,
        c = pick(palette),
        tx = cos(a),
        tz = sin(a);
      const r = size * range(0.51, 1.05),
        w = size * range(0.107, 0.24);
      const h = size * range(0.42, 0.94),
        lean = range(-0.18, 0.23);
      const k = point(x, y - 0.041, z, 0x184944);
      for (const t of [0.38, 0.76]) {
        const d = t * r * (0.74 + 0.21 * t),
          f = sin(t * PI);
        for (let side = -1; side <= 1; side++) {
          const q = w * side * f + lean * d * t;
          point(
            x + d * tx - q * tz,
            y + h * sin(t * 1.94) + (1 - abs(side)) * w * 0.46,
            z + d * tz + q * tx,
            c,
            (0.38 + 0.94 * t) * (1 + 0.16 * side),
          );
        }
      }
      const tip = point(
        x + r * tx - lean * r * tz,
        y + h * range(0.56, 1.31),
        z + r * tz + lean * r * tx,
        wet ? 0x98e497 : 0xc1dd54,
      );
      for (let j = k + 1; j <= k + 2; j++) {
        tri(k, j + 1, j);
        quad(j, j + 1, j + 4, j + 3);
        tri(j + 3, j + 4, tip);
      }
    }
  }
  function flowers(x, y, z, size) {
    const c = pick([0xff6c4a, 0xff4930, 0xffae2c, 0xfff4d4]);
    for (let i = 0; i < 5; i++) {
      const a = i * 2.39,
        r = size * sqrt(i) * 0.31;
      const u = x + r * cos(a),
        v = y + size * range(0.35, 0.66),
        w = z + r * sin(a);
      twig(x, y - 0.04, z, u, v, w, 0.017 * size, 0.012 * size, 0x397233, 0xb4c743, 3);
      const k = point(u, v, w, saffron);
      for (let j = 0; j < 10; j++) {
        const b = a + (j * PI) / 5,
          d = (j % 2 ? 0.195 : 0.115) * size;
        point(
          u + cos(b) * d,
          v + size * 0.067 * (j % 2) - 0.3 * d * sin(b),
          w + sin(b) * d,
          c,
          j % 2 ? 1.12 : 0.78,
        );
      }
      lid(k + 1, k, 10);
    }
  }
  function palm(x, y, z, size, lean) {
    let px = x,
      py = y - 0.082,
      pz = z;
    for (let i = 1; i <= 9; i++) {
      const t = i / 9,
        radius = size * (0.106 - 0.052 * t);
      const u = x + size * lean * (t + 0.19 * sin(t * PI));
      const v = y + size * t,
        w = z + 0.091 * sin(PI * t);
      twig(px, py - 0.014, pz, u, v, w, radius, radius * 1.114, 0x79513c, 0xe5b075);
      px = u;
      py = v;
      pz = w;
    }
    for (let j = 0; j < 12; j++) {
      const a = j * 2.4 + lean,
        tx = cos(a),
        tz = sin(a),
        f = j / 12;
      const len = size * (1 - f * 0.42) * range(0.82, 1.04);
      const tint = mix(0x147044, 0x98ce32, f);
      const span = size * range(0.137, 0.185);
      for (let i = 0; i <= 14; i++) {
        const k = start(),
          t = i / 14,
          bow = sin(PI * t);
        const u = px + len * t * tx - 0.16 * size * t * t;
        const w = pz + len * t * tz;
        const v = py + size * (0.29 * bow + t * (f * 0.75 - 0.42));
        for (const side of [-1, 0, 1]) {
          const notch = i % 2 || i === 0 || i === 14 ? 1 : range(0.32, 0.87);
          const d = span * (0.038 + bow ** 0.66) * side * notch;
          const fold = abs(d) * (0.38 + 0.25 * t);
          point(
            u - d * tz + fold * tx,
            v - fold,
            w + d * tx + fold * tz,
            side === 0 ? mix(tint, 0xc6dd53, 0.34) : tint,
            0.48 + 0.67 * t + 0.11 * side,
          );
        }
        if (i) {
          quad(k - 3, k - 2, k + 1, k);
          quad(k - 2, k - 1, k + 2, k + 1);
        }
      }
    }
    for (let i = 0; i < 5; i++)
      bead(
        px + 0.092 * size * cos(i * 2.4),
        py - 0.063 * size,
        pz + 0.093 * size * sin(i * 2.4),
        0.08 * size,
        0.111 * size,
        i % 2 ? saffron : 0xc97628,
      );
  }
  // The rounded boulders leave gaps under the wider planted crowns.
  // Fit a broken limestone shelf to each bed, keeping the root plane
  // level while the two exposed bands dip towards the channel.
  function terrace(x, y, z, rx, rz, angle) {
    const n = 12,
      sides = [];
    for (let i = 0; i < n; i++) {
      const a = (tau * i) / n + angle;
      const u = rx * cos(a),
        v = rz * sin(a);
      // Leave room for the outermost roots at .58 of the bed radius.
      let r = max(0.74, 0.78 + 0.11 * sin(3 * a + x) + 0.076 * cos(5 * a - z));
      while (r > 0.15 && coast(x + u * r, z + v * r) < 0.07) r *= 0.94;
      sides.push([
        u * r,
        v * r,
        0.14 * sin(a + x) + 0.052 * cos(4 * a),
        0.87 + 0.21 * cos(a + angle) + 0.11 * sin(5 * a),
      ]);
    }
    let last;
    for (const [t, width, c] of [
      [0, 1, 0x435860],
      [0.26, 0.99, 0xb27758],
      [0.4, 0.88, 0x825650],
      [0.5, 0.99, 0xe8ad6f],
      [0.69, 0.94, 0xffdf9e],
      [0.84, 0.91, 0x42693e],
      [1, 0.86, mix(0x79a83c, 0xbed056, 0.5 + 0.5 * sin(x))],
    ]) {
      const k = start();
      for (const [u, v, dip, gain] of sides) {
        const scale = width * (1 + 0.032 * sin(12 * dip + 5 * t));
        point(x + u * scale, lerp(-0.06, y, t + dip * sin(PI * t)), z + v * scale, c, gain);
      }
      if (last !== undefined) join(last, k, n);
      last = k;
    }
    lid(last, point(x, y, z, 0x507b3c), n);
  }

  // Bed centres follow the long, staggered mountain tops. Keep the
  // northern faces low where a swimmer can pass directly behind a rock.
  function islands() {
    // Weathered blocks of the island stand on its sand.
    const block = (x, z, rx, rz, h) => {
      lay.rock({ x, z, h: 1.15 * h, r: (0.62 * (rx + rz)) / 2, warm: 0.35, cap: random() < 0.7 ? 0.9 : 0 });
      return 0.82 * h;
    };
    const beds = [
      // North cape, its eastern finger and the two sides of the inlet.
      [48.5, 2.36, 1.87, 1.24, 1.18, 0.24],
      [51.62, 3.23, 2.82, 1.8, 1.86, 0.25],
      [55.2, 4.53, 2.92, 2.27, 2.14, 0.17, 1.7],
      [59.33, 4.57, 2.32, 1.63, 1.64, 0.08],
      [61.79, 5.16, 1.41, 1.33, 1.13, 0.18],
      [57.8, 7.21, 1.67, 1.48, 1.43, -0.22],
      [57.15, 10.36, 1.16, 2.13, 0.97, 0.12],
      [52.11, 13.66, 1.15, 1.97, 1.02, 0.12],
      [50.9, 15.81, 1.57, 1.64, 1.75, 0.18, 1.07],
      [50.13, 18.17, 1, 1.59, 0.97, 0.1],
      [51.01, 21.08, 1.11, 1.11, 0.79, -0.18],
      // Between Reed and the northern crossing.
      [30.83, 8.53, 1.06, 1.46, 1.18, 0.02],
      // Allison's headland and the little bank below her patrol.
      [10.98, 10.74, 1.66, 1.26, 1.01, 0.16],
      [13.28, 10.37, 2.14, 1.55, 1.48, -0.13],
      [15.79, 10.42, 2.18, 2.12, 1.85, -0.18, 1.38],
      [18.49, 10.62, 2.28, 1.96, 1.56, -0.12],
      [21.35, 10.13, 1.44, 1.22, 1.21, 0.14],
      [9.57, 18.12, 1.19, 1.01, 0.78, -0.06],
      [11.41, 18.71, 1.58, 1.41, 1.16, 0.19],
      [15, 21.04, 1.13, 1.04, 0.92, -0.32],
      // The low northern edge here is just one tile below Clarence.
      [10.16, 29.77, 1.53, 1.07, 0.87, -0.16],
      [12.65, 29.83, 1.93, 1.42, 1.12, 0.19],
      [14.82, 30.65, 2.09, 1.66, 1.47, 0.23],
      [17.41, 31.81, 2.02, 1.77, 1.82, 0.1, -1.16],
      [20.78, 28.19, 1.18, 0.91, 0.76, -0.04],
      // The long south sill, with two wind-bent crowns.
      [23.93, 27.36, 1.57, 1.18, 1.02, -0.48],
      [26.85, 26.78, 2.08, 1.96, 1.73, -0.12, -1.14],
      [29.23, 27.79, 2.18, 1.83, 1.52, 0.21],
      [32.19, 28.12, 2.05, 1.32, 1.28, 0.2],
      [34.32, 29.63, 1.69, 1.76, 1.78, 0.06, 1.01],
      [36.7, 29.59, 1.52, 1.26, 1.01, 0.29],
    ];
    for (const [x, z, rx, rz, h, angle, tree] of beds) {
      patch(x, z, "Crowned limestone");
      const y = block(x, z, rx, rz, h);
      terrace(x, y, z, rx, rz, angle);
      if (tree) palm(x, y, z, abs(tree), tree > 0 ? 0.33 : -0.39);
      for (let j = 0; j < rx * rz * 3.5; j++) {
        const a = j * 2.4,
          r = range(0.16, 0.58);
        const u = x + rx * cos(a) * r,
          v = z + rz * sin(a) * r;
        const s = min(range(0.29, 0.69), coast(u, v) + 0.04);
        if (s < 0.16) continue;
        rosette(u, y - 0.039, v, s);
        if (j % 4 === 0) flowers(u, y - 0.015, v, s);
      }
      // Eroded blocks step down to the wash line, exposing the pale beds.
      for (let j = -1; j <= 1; j++) {
        const u = x + rx * j * 0.63,
          v = z + rz * (0.94 + jitter(0.19));
        const span = min(coast(u, v) + 0.16, range(0.54, 0.94));
        if (span < 0.33) continue;
        if (j === 0) {
          rosette(u, 0.02, v, range(0.4, 0.7), true);
          continue;
        }
        lay.rock({ x: u, z: v, h: h * range(0.43, 0.74), r: span * 0.7, warm: 0.35 });
      }
    }
    // The rocky neck of the eastern hook and the little bridge of stone
    // south of the facing swimmers sit below the grassy high tide line.
    for (const [x, z, rx, rz, h, turn] of [
      [49.41, 4.52, 1.16, 0.68, 0.76, 0.39],
      [51.04, 5.44, 1.12, 0.71, 0.68, 0.39],
      [52.09, 12.32, 0.86, 0.92, 0.81, -0.32],
      [53.17, 11.25, 0.81, 0.94, 0.92, 0.47],
      [56.96, 12.42, 0.82, 0.82, 0.59, 0.23],
      [15.12, 12.77, 1.05, 0.53, 0.66, -0.08],
      [18.32, 12.83, 1.29, 0.47, 0.73, -0.04],
      [21.9, 10.93, 0.94, 0.79, 0.73, -0.09],
      [17.94, 30.36, 1.41, 0.86, 1.09, 0.29],
      [21.47, 28.65, 0.88, 0.66, 0.64, 0.36],
      [31.35, 29.11, 1.54, 0.89, 0.94, 0.22],
      [28.07, 25.28, 1.25, 0.92, 0.83, -0.14],
    ]) {
      patch(x, z, "Tidal gardens");
      lay.rock({ x, z, h, r: 0.5 * (rx + rz) * 0.8, warm: 0.35 });
      rosette(x - 0.5 * rx, 0.02, z + 0.7 * rz, 0.5, true);
    }
  }

  function seaStar(x, y, z, r) {
    const angle = range(0, tau);
    const k = point(x, y + 0.27 * r, z, saffron);
    for (let j = 0; j < 10; j++) {
      const a = angle + (j * PI) / 5,
        d = r * (j % 2 ? 0.39 : 1);
      point(x + cos(a) * d, y - 0.033 * d, z + sin(a) * d, j % 2 ? 0xd04431 : 0xff7140);
    }
    lid(k + 1, k, 10);
  }
  function oysters() {
    // Whole two-by-two spurs have their own silhouettes. A few separated
    // low tables carry a shell, facing out to the approaching Surf lane.
    const beds = [
      [37, 2, -0.29],
      [23, 7, 0.54],
      [5, 12, -0.49],
      [25, 12, 0.36],
      [16, 18, 0.22],
      [34, 17, -0.48],
      [47, 19, 0.34],
      [30, 22, -0.25],
      [44, 25, 0.46],
      [4, 28, -0.22],
      [27, 31, 0.14],
    ];
    for (let z = 0; z < height - 1; z++)
      for (let x = 0; x < width - 1; x++) {
        const t = tile(x, z);
        if (!(
          t === 0x150 ||
          (t === 0x175 && tile(x + 1, z) === 0x176) ||
          (t === 0x33b && tile(x + 1, z) === 0x33d && tile(x, z + 1) === 0x17d)
        ))
          continue;
        const bed = beds.find(([u, v]) => x === u && z === v);
        const u = x + 0.5,
          v = z + 0.5;
        patch(u, v, bed ? "Pearl oysters" : "Skerries");
        const tint = t === 0x150 ? slate : lime;
        const side = random() < 0.5 ? -1 : 1;
        const y = bed
          ? stone(u, 0.035, v, range(0.79, 0.95), range(0.73, 0.9), range(0.5, 0.55), tint, jitter(0.33))
          : 0;
        if (!bed) {
          lay.rock({
            x: u,
            z: v,
            h: range(0.7, 1.3),
            r: range(0.66, 0.8),
            warm: 0.25,
            cap: random() < 0.4 ? 0.9 : 0,
          });
          lay.rock({ x: u + side * 0.6, z: v + 0.4, h: range(0.35, 0.6), r: range(0.3, 0.42), warm: 0.25 });
          continue;
        }
        if (bed) {
          const scale = range(0.71, 0.91);
          scallop(u, y - 0.037, v, scale, bed[2], pick([0xeb7863, 0xd96b91, 0xe59557]));
          rosette(u - 0.52, y - 0.061, v + 0.09, 0.43, true);
          rosette(u + 0.5, y - 0.05, v + 0.07, 0.32, true);
          for (let i = 0; i < 3; i++)
            bead(u - 0.37 + 0.13 * i, y + 0.016, v + 0.38, 0.074 - i * 0.012, 0.074 - i * 0.012, shell);
        } else if (t === 0x150 || random() < 0.42) {
          // Shattered outcrops rise at different angles out of the slate.
          for (let j = 0; j < 2; j++) {
            const s = j ? range(0.24, 0.36) : range(0.35, 0.58);
            const px = u + side * (j ? -0.39 : 0.21),
              pz = v + (j ? 0.18 : -0.16);
            const cap = stone(
              px,
              y * 0.58,
              pz,
              s,
              s * range(0.7, 1.08),
              (j ? 0.45 : 0.73) * range(0.84, 1.45),
              tint,
              jitter(0.84),
            );
            if (!j && random() < 0.5) rosette(px, cap, pz, s * 0.94, true);
          }
        } else if (random() < 0.52) {
          coral(u + side * 0.22, y - 0.041, v - 0.18, 0.67);
          seaStar(u - side * 0.22, y, v + 0.1, 0.236);
          rosette(u - side * 0.3, y - 0.043, v - 0.32, 0.34, true);
        } else {
          for (let j = 0; j < 5; j++) {
            const px = u + jitter(0.41),
              pz = v + jitter(0.35);
            rosette(px, y - 0.046, pz, range(0.25, 0.54), true);
            if (j === 0) flowers(px, y - 0.037, pz, 0.59);
          }
        }
        const sx = u + side * 0.55;
        const shelf = stone(sx, 0.06, v + 0.46, 0.393, 0.378, range(0.28, 0.45), lime, -0.17);
        if (bed || random() < 0.48) coral(sx, shelf, v + 0.46, range(0.29, 0.56));
        else rosette(sx, shelf, v + 0.46, 0.32, true);
      }
  }
  const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  function finish() {
    for (const { p, c, i, label } of parts.values()) {
      if (!i.length) continue;
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
      g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
      g.setIndex(i);
      g.computeVertexNormals();
      const mesh = new T.Mesh(g, material);
      mesh.name = "129 · " + label;
      mesh.castShadow = mesh.receiveShadow = true;
      root.add(mesh);
    }
  }

  islands();
  oysters();
  // Replace the outdoor meadow pass, including its grassy border apron.
  if (brush.terrain) brush.terrain = finish;
  else finish();
}
