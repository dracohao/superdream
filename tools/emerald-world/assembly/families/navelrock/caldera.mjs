import { BufferGeometry, Color, Float32BufferAttribute } from "three";
import { sculpt } from "../../brush/brush.mjs";

const { sin, cos, abs, max, min, floor, round, hypot, exp, PI } = Math;
const sat = (t) => max(0, min(1, t));
const mix = (a, b, k) => new Color(a).lerp(new Color(b), sat(k));

// Keep the rings indexed. The archive splits them into local five-tile
// cells after normal generation, so the shading continues across joins.
export function surface(scene, name, material = 0) {
  const xyz = [],
    rgb = [],
    ids = [];
  function point(x, y, z, tint, k = 1) {
    const c = tint.isColor ? tint : new Color(tint);
    rgb.push(c.r * k, c.g * k, c.b * k);
    return xyz.push(x, y, z) / 3 - 1;
  }
  const tri = (a, b, c) => ids.push(a, b, c);
  function join(a, b, c, d) {
    tri(a, b, c);
    tri(a, c, d);
  }
  function quad(a, b, c, d, color, light = () => 1) {
    join(...[a, b, c, d].map((p) => point(...p, color, light(...p))));
  }
  function finish() {
    if (!ids.length) return;
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(xyz, 3));
    g.setAttribute("color", new Float32BufferAttribute(rgb, 3));
    g.setIndex(ids);
    sculpt(scene, g, 0xffffff, 0, 0, 0, material).name = name;
  }
  return { point, tri, join, quad, finish };
}

export function carve(reading, bed, ground, m, open, cuts, thresholds) {
  const { width: w, height: h, cells } = reading;
  const { summit, basin, altitude, fork, axis } = bed;
  let seed = Number(reading.id.split(".")[1]);
  const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const range = (a, b) => a + (b - a) * rnd();
  const broad = ["26.68", "26.70", "26.86"].includes(reading.id);
  const phase = altitude * 23;
  const fold = (x, z) =>
    sin(x * 1.5 + z * 0.73 + phase) * cos(z * 1.3 - x * 0.57) + 0.38 * sin(3 * z + 2 * x);
  const damp = (x) => (fork ? sat((x - axis) * 0.1) : altitude < 0 ? 0.51 - 0.49 * altitude : 0);
  const dry = (x) => (fork ? sat((axis - x) * 0.1) : altitude > 0 ? 0.45 + 0.55 * altitude : 0);
  const tint = (x, a, b, c) => mix(mix(a, b, dry(x)), c, damp(x));
  const ink = (x) => tint(x, 0x291d36, 0x402039, 0x121832);
  const clay = (x) => tint(x, 0x984749, 0xcb5432, 0x255078);
  const rim = (x) => tint(x, 0xe19562, 0xffb950, 0x48bfc2);
  const sand = (x) => tint(x, 0xde915c, 0xffbc64, 0x6fb8bb);
  const path = 1,
    stair = 2,
    sea = 3,
    cloud = 4,
    bank = 5,
    ledge = 6,
    dark = 7;
  const tiles = cells.map((c, i) => {
    if (cuts.has(i)) return stair;
    if (summit && c.key === "NavelRock/828") return cloud;
    if (open.has(i) || thresholds.has(i)) return path;
    if (basin && (c.key === "General/327" || (c.collision && c.key === "NavelRock/868"))) return sea;
    if (c.key === "NavelRock/529" && !c.elevation) return dark;
    if (!c.collision) return path;
    if (
      [
        "NavelRock/583",
        "NavelRock/600",
        "NavelRock/602",
        "NavelRock/515",
        "NavelRock/725",
        "NavelRock/720",
        "NavelRock/722",
      ].includes(c.key)
    )
      return ledge;
    return bank;
  });
  const at = (x, z) => (x >= 0 && x < w && z >= 0 && z < h ? tiles[z * w + x] : summit ? cloud : dark);
  const walk = (t) => t === path || t === stair;
  // Distance to the landing controls bounce light and the clearance
  // envelope in front of the player, including the sunken stair.
  const near = (x, z, test, r = 3) => {
    let d = r;
    for (let j = round(z) - r; j <= round(z) + r; j++)
      for (let i = round(x) - r; i <= round(x) + r; i++) if (test(at(i, j))) d = min(d, hypot(x - i, z - j));
    return d;
  };
  const shaded = (x, z, d) => {
    if (broad) {
      const pool = sin(0.43 * z + 0.35 * x + phase) * cos(0.62 * x - 0.24 * z);
      const warm = mix(sand(x), tint(x, 0xffdb92, 0xffeb9e, 0xb9fff2), 0.33 + 0.13 * pool);
      // Measure across the lane boundary instead of scalloping the light
      // around every tile center.
      let edge = 1,
        outside = 1;
      for (let j = round(z) - 1; j <= round(z) + 1; j++)
        for (let i = round(x) - 1; i <= round(x) + 1; i++) {
          const gap = hypot(max(0, abs(i - x) - 0.5), max(0, abs(j - z) - 0.5));
          if (walk(at(i, j))) outside = min(outside, gap);
          else edge = min(edge, gap);
        }
      const glow = (0.58 + 0.38 * sat(edge * 2.1)) * sat(1 - outside * 1.55);
      return mix(ink(x), warm, glow).multiplyScalar(0.9 + 0.11 * pool);
    }
    const slope = fold(x, z);
    const pool = sin(0.79 * z + 0.62 * x + phase) + 0.45 * sin(2.3 * z - x);
    const warm = mix(sand(x), tint(x, 0xffdb92, 0xffeb9e, 0xb9fff2), 0.26 + 0.21 * pool);
    return mix(ink(x), warm, 0.24 + 0.74 * sat(1.51 - d * 1.25) + 0.09 * slope).multiplyScalar(
      0.85 + 0.18 * pool + 0.09 * rnd(),
    );
  };

  // The floor and its eroded margin share a jittered lattice. Lock all
  // four edges of a flight so that its negative space stays exact.
  function field(x, z) {
    let fixed = false;
    for (let i = Math.ceil(x - 0.5); i <= x + 0.5; i++)
      for (let j = Math.ceil(z - 0.5); j <= z + 0.5; j++) fixed ||= at(i, j) === stair;
    if (!fixed) {
      x += range(-0.12, 0.12);
      z += range(-0.12, 0.12);
    }
    const d = near(x, z, walk),
      f = fold(x, z);
    let y = 0,
      c = shaded(x, z, d);
    if (summit && d > 0.78) {
      y = -sat((d - 0.78) / 2.1) * (2.7 + 0.36 * f);
      c = mix(0xe38646, 0x623346, (d - 0.6) * 0.65);
    } else if (basin && near(x, z, (t) => t === sea) < 1.5 && d > 0.52) {
      const edge = near(x, z, (t) => t !== sea);
      y = -0.16 * sat((d - 0.52) * 3);
      const depth = sat((edge - 0.51) * 0.89 + 0.15 * f);
      c = mix(mix(0x73f5de, 0x097c94, depth * 2), 0x101742, depth * depth);
    } else if (d > 1) {
      y = -sat(d - 1) * 0.22;
      c = mix(ink(x), 0x100e25, (d - 1) * 0.5);
    }
    return ground.point(x, y, z, c);
  }
  const grid = new Map();
  function node(i, j) {
    const key = i + 4096 * j;
    if (!grid.has(key)) grid.set(key, field(i / 2 - 0.5, j / 2 - 0.5));
    return grid.get(key);
  }
  for (let z = 0; z < h; z++)
    for (let x = 0; x < w; x++) {
      const t = at(x, z);
      if (t === stair || t === cloud || (t === dark && near(x, z, walk, 4) > 3.5)) continue;
      for (let j = z * 2; j < z * 2 + 2; j++)
        for (let i = x * 2; i < x * 2 + 2; i++)
          ground.join(node(i, j), node(i, j + 1), node(i + 1, j + 1), node(i + 1, j));
    }

  // Give the long approach, fork and last landing a common fracture
  // direction. Pack adjacent solid tiles together within each sightline.
  function outcrops() {
    const bands = tiles.map((t, i) => {
      const x = i % w,
        z = floor(i / w);
      if (walk(t) || near(x, z, walk, 5) > 4.2) return 0;
      if (walk(at(x, z - 1)) || t === ledge) return 1;
      if (walk(at(x, z - 2))) return 2;
      if (walk(at(x, z - 3))) return 3;
      return 4;
    });
    for (let z = 0; z < h; z++)
      for (let x = 0; x < w; x++) {
        const band = bands[z * w + x];
        if (!band) continue;
        const same = (i, j) => i < w && j < h && bands[j * w + i] === band;
        const across =
          band !== 4 || walk(at(x, z + 1)) || (!walk(at(x - 1, z)) && !walk(at(x + 1, z)) && rnd() < 0.55);
        const span = floor(range(2, 5));
        let width = 1,
          depth = 1;
        while (width < (across ? span : 2) && same(x + width, z)) width++;
        while (depth < (across ? 2 : span)) {
          let i = 0;
          while (i < width && same(x + i, z + depth)) i++;
          if (i < width) break;
          depth++;
        }
        for (let j = z; j < z + depth; j++) bands.fill(0, j * w + x, j * w + x + width);

        const cx = x + (width - 1) / 2,
          cz = z + (depth - 1) / 2;
        const d = near(cx, cz, walk, 5);
        // Short returns on the approach taper toward the lane. Broad
        // foreground shelves stay low enough to expose the bottom tread.
        const shelf = band === 1 && width > 1;
        const high =
          band === 1
            ? range(0.11, 0.18) * (shelf ? 0.44 : 1)
            : band === 2
              ? range(0.22, 0.45)
              : band === 3
                ? range(0.55, 0.92)
                : min(2.12, range(0.72, 1.36) + 0.39 * (d - 1) + 0.3 * sin(cx * 0.74 + cz * 0.51));
        const slope = range(-0.44, 0.49),
          dip = range(-0.43, 0.34);
        const lean = range(-0.42, 0.42),
          shift = range(-0.34, 0.34);
        const stone = tint(cx, 0xb16c58, 0xc68056, 0x437e8a);
        const shade = tint(cx, 0x40334b, 0x513645, 0x202c4c);
        const value = range(0.82, 1.06);
        // Clip unequal corners, then shear the crown across the bedding.
        // The crown is a single inclined plane with no outline or lip.
        const cut = () => range(0.17, shelf ? 0.53 : 0.97);
        const contour = [
          [1, -1 + cut()],
          [1, 1 - cut()],
          [1 - cut(), 1],
          [-1 + cut(), 1],
          [-1, 1 - cut()],
          [-1, -1 + cut()],
          [-1 + cut(), -1],
          [1 - cut(), -1],
        ];
        // Overlap only into solid neighbors. Reserve the full width of
        // a flight, including its corners, even on the narrow landing.
        const margin = (i, j, dx, dz, count) => {
          for (let k = -1; k <= count; k++) {
            const t = at(i + k * dx, j + k * dz);
            if (walk(t)) return 0;
          }
          return shelf ? 0.74 : 0.44;
        };
        const left = margin(x - 1, z, 0, 1, depth),
          right = margin(x + width, z, 0, 1, depth);
        const rear = margin(x, z - 1, 1, 0, width),
          front = margin(x, z + depth, 1, 0, width);
        const pitch = band === 1 && !shelf ? 0.75 * Math.sign(right - left) : slope;
        const crown = [];
        let prev;
        for (const t of [0, 0.68, 1]) {
          const inset = t === 1 ? range(0.14, 0.27) * (shelf ? 0.3 : 1) : t === 0 ? -0.055 : 0.015;
          const a = (width + left + right) / 2 - inset,
            b = (depth + rear + front) / 2 - inset;
          const skew = min(shelf ? 0.12 : 0.31, a * 0.34),
            slant = min(0.2, b * 0.32);
          const row = contour.map(([u, v]) => {
            const X = cx + (right - left) / 2 + lean * inset + (a - skew) * u + skew * v;
            const Z = cz + (front - rear) / 2 + shift * inset + (b - slant) * v - slant * u;
            const top =
              high *
              (1 + (pitch * (X - cx)) / (width + left + right) + (dip * (Z - cz)) / (depth + rear + front));
            const Y = t === 0 ? -0.53 : t === 1 ? top : top * range(0.44, 0.89);
            const falloff = sat((near(X, Z, walk, 5) - 0.65) * 0.29);
            const light = (t === 0 ? 0.09 : t === 1 ? 0.98 : 0.69) * (1 - 0.98 * falloff);
            const color = mix(shade, stone, light);
            if (t === 1) crown.push([X, Y, Z, color]);
            return m.point(X, Y, Z, color, value);
          });
          if (prev)
            for (let i = 0; i < row.length; i++) {
              const j = (i + 1) % row.length;
              m.join(prev[i], row[i], row[j], prev[j]);
            }
          prev = row;
        }
        const face = crown.map((p) => m.point(...p, value));
        for (let i = 1; i < face.length - 1; i++) m.tri(face[0], face[i + 1], face[i]);
      }
  }

  // Inclined lava lobes. A narrow undercut separates successive pours.
  // The oxide band drifts along each face, pinching out on the lee side.
  function lobe(x, y, z, a, b, height, base, cap, style = 0, n = 8) {
    const twist = range(0, 6.28),
      tilt = range(-0.17, 0.17),
      lean = range(-0.13, 0.13);
    const rows =
      style === 1
        ? [
            [1, -0.08, 0],
            [0.97, 0.5, 0.46],
            [0.93, 0.62, 0.78],
            [0.76, 0.68, 0.04],
            [0.85, 0.73, 0.32],
            [0.86, 0.81, 0.61],
            [0.78, 0.87, 0.99],
            [0.59, 0.9, 0.37],
            [0.56, 0.94, 0.87],
            [0.32, 1, 0.65],
          ]
        : style === 2
          ? [
              [1, 0, 0],
              [0.92, 0.56, 0.23],
              [0.78, 0.9, 0.81],
              [0.49, 1, 1],
            ]
          : [
              [1, 0, 0],
              [0.87, 0.69, 0.63],
              [0.55, 1, 1],
            ];
    const ring = Array.from({ length: n }, (_, i) => {
      const angle = (i * 2 * PI) / n + twist;
      const r = range(0.84, 1.1);
      return [r * cos(angle), r * sin(angle), range(-0.1, 0.1)];
    });
    const strike = range(-0.19, 0.19);
    const patina = sat(0.5 + 0.49 * fold(x, z) + 0.23 * sin(x * 8 + z));
    const dip = style === 1 ? 0.4 + 0.55 * patina : 1;
    let last;
    for (const [rad, t, k] of rows) {
      const row = ring.map(([u, v, q]) => {
        const drift = (tilt * u + q + 0.04 * v) * dip * (style === 1 ? min(1, 1.46 / height) : 1);
        const X = x + a * (rad * u + lean * t + (style === 1 ? strike * v : 0)),
          Z = z + b * (rad * v + 0.13 * q * t);
        const Y = y + height * (t + drift * min(1, t * 3));
        let color = mix(base, cap, k);
        if (style === 1) {
          if (t === 0.87)
            color = mix(cap, tint(x, 0xffc575, 0xffeb88, 0x94fff4), sat(0.35 + 0.72 * fold(X, Z)));
          if (t === 0.9 || t === 0.68) color = mix(base, cap, 0.03 + 0.48 * patina);
          if (t === 1) color = mix(cap, base, 0.21 + 0.13 * u);
          if (t === 0.94) color = mix(cap, rim(x), 0.42);
        }
        return m.point(X, Y, Z, color, (0.56 + 0.49 * t + q + 0.21 * u) * (1 + 0.21 * fold(X, Z)));
      });
      if (last)
        for (let i = 0; i < n; i++) {
          const j = (i + 1) % n;
          m.join(last[i], row[i], row[j], last[j]);
        }
      last = row;
    }
    const tip = m.point(x + lean * a, y + height * 1.02, z, cap, 0.89);
    for (let i = 0; i < n; i++) m.tri(last[i], tip, last[(i + 1) % n]);
  }
  // Continue the cutaway into the unlit cave. Large distant folds use
  // the same normals and palette but far fewer vertices than the rim.
  const back = summit ? -3.6 : -0.72;
  // Raise the far cloud bank gradually to close the horizon within
  // the same viewing distance as the surrounding mountainside.
  const horizon = (Z) => back + max(0, -Z - 4) * 0.79;
  for (let z = summit ? -16 : -24; z < h + 10; z += 4)
    for (let x = -5; x < w + 4; x += 4) {
      if (
        x >= 0 &&
        z >= 0 &&
        x + 4 < w - 1 &&
        z + 4 < h - 1 &&
        !summit &&
        near(x + 2, z + 2, (t) => t === dark, 4) > 3
      )
        continue;
      if (summit) {
        const sky = (X, Z) =>
          m.point(
            X,
            horizon(Z),
            Z,
            mix(0x5795de, 0xffe5c4, exp(-((Z + 3) ** 2) / 43 - (X - axis) ** 2 / 84)),
          );
        m.join(sky(x, z), sky(x, z + 4), sky(x + 4, z + 4), sky(x + 4, z));
        continue;
      }
      const c = 0x100e25;
      m.quad(
        [x, back, z],
        [x, back, z + 4],
        [x + 4, back, z + 4],
        [x + 4, back, z],
        c,
        (X, Y, Z) => 1 + 0.25 * fold(X, Z),
      );
    }
  if (summit) {
    // Wind-sheared banks below the promontory. Leave a pale break
    // under the flight path, framed by blue shadow at either side.
    for (let j = 0; j < 10; j++) {
      const z = -10 + j * 2.9;
      for (let x = -3; x < w + 4; x += range(5, 8)) {
        const a = range(2, 5),
          b = range(0.58, 1.36);
        const high = range(0.38, 1.16);
        for (let k = 0; k < 5; k++) {
          const u = x + range(-a, a),
            v = z + range(-b, b) + sin(x) * 1.4;
          if (abs(u - axis) < 3.8 && abs(v) < 5) continue;
          const sun = sat(1 - abs(v) / 11);
          lobe(
            u,
            horizon(v) - 0.06,
            v,
            a * range(0.51, 1),
            b,
            high * range(0.58, 1),
            mix(0x81ade2, 0xeab4b5, sun),
            mix(0xd9faff, 0xfff7d2, sun),
            0,
            12,
          );
        }
      }
    }
  } else if (broad) {
    // A continuous low relief falls away behind the outermost faces.
    const dusk = (x, z) => {
      const relief = 0.5 + 0.5 * sin(0.57 * x + 0.31 * z) * cos(0.73 * z - 0.23 * x);
      const rise = sat((near(x, z, walk, 7) - 2.6) / 3);
      return m.point(
        x,
        -0.5 + rise * (0.66 + 1.45 * relief),
        z,
        mix(0x11122a, tint(x, 0x49324a, 0x53303c, 0x263e5b), 0.12 + 0.83 * relief),
      );
    };
    for (let z = -24; z < h + 10; z += 3)
      for (let x = -7; x < w + 6; x += 4)
        m.join(dusk(x, z), dusk(x, z + 3), dusk(x + 4, z + 3), dusk(x + 4, z));
  } else {
    for (let z = -12; z < h + 10; z += 2.25)
      for (let x = -4; x < w + 4; x += 2.75) {
        if (near(x, z, walk, 5) < 3.8 || (basin && near(x, z, (t) => t === sea) < 2.5)) continue;
        const glaze = mix(ink(x), clay(x), 0.12 + 0.08 * fold(x, z));
        const foreground = near(x, z - 2, walk) < 2.6;
        lobe(
          x + range(-0.6, 0.6),
          -0.62,
          z,
          range(1.6, 2.8),
          range(1.1, 2.1),
          foreground ? 0.89 : range(0.9, 2.1),
          0x0c0a20,
          glaze,
          0,
          7,
        );
      }
  }

  // Warm light comes up the last worn treads of the sea entrance.
  for (const id of thresholds) {
    const x = id % w,
      z = floor(id / w);
    for (let i = 0; i < 5; i++) {
      const a = z - 0.7 + i * 0.28,
        y = 0.012 + i * 0.011;
      m.quad(
        [x - 0.48, y, a],
        [x - 0.49, y, a + 0.26],
        [x + 0.49, y, a + 0.26],
        [x + 0.48, y, a],
        mix(0xba7644, 0xffeb9e, i / 4),
        (X, Y, Z) => (Z > a + 0.1 ? 1.25 : 0.75),
      );
    }
  }

  if (broad) return outcrops();

  function ripple(x, z, r, level, c) {
    const turn = range(0, 6.28);
    x += r * 0.49 * sin(7 * x + 11 * z + turn);
    z += r * 0.55 * cos(turn + 3 * z);
    for (let k = 0; k < 2; k++) {
      let prev;
      for (let i = 0; i <= 9; i++) {
        const a = turn + k * PI + i * 0.24,
          f = 0.024 * sin((i * PI) / 9) + 0.003;
        const p = (s) =>
          m.point(x + s * cos(a), level, z + s * 0.58 * sin(a), c, 0.68 + 0.32 * sin((i * PI) / 9));
        const row = [p(r), p(r + f)];
        if (prev) m.join(prev[0], row[0], row[1], prev[1]);
        prev = row;
      }
    }
  }
  // The north edge of each open channel determines the width and
  // position of its spring. The falling sheet opens into a foam shelf.
  function spring(x, z, width) {
    const foot = z + 0.42;
    const lip = 4.65;
    const rows = [
      [lip, -0.43, 0x204278],
      [lip - 0.34, -0.21, 0x2b8eac],
      [lip * 0.56, -0.1, 0x57cee0],
      [0.48, 0.01, 0x2594b4],
      [0.07, 0.21, 0xbaffff],
      [-0.14, 0.52, 0x47c3ce],
    ];
    let last;
    for (const [y, d, c] of rows) {
      const row = Array.from({ length: 31 }, (_, i) => {
        const u = i / 30 - 0.5;
        return m.point(
          x + u * width * (y < 0.2 ? 1.24 : 1),
          y + 0.025 * sin(i),
          foot + d + 0.036 * sin(5 * i),
          c,
          range(0.77, 1.12) * (1 - 2.8 * u * u),
        );
      });
      if (last) for (let i = 0; i < 30; i++) m.join(row[i], row[i + 1], last[i + 1], last[i]);
      last = row;
    }
    for (let k = 0; k < 46; k++) {
      const X = x + width * range(-0.49, 0.49),
        Y = range(0.2, lip - 0.63),
        r = range(0.005, 0.021);
      const line = (u, t) => m.point(X + u, t, foot + 0.19 - 0.099 * t, 0xc0ffff);
      m.tri(line(-r, Y), line(r, Y), line(0, Y + range(0.23, 0.76)));
      lobe(
        X,
        -0.19,
        foot + range(0.12, 0.44),
        range(0.09, 0.24),
        0.24,
        range(0.19, 0.34),
        0x359cbc,
        0xc4fffa,
        0,
        6,
      );
    }
    for (let i = 0; i < 10; i++)
      ripple(x + range(-0.56, 0.56), foot + range(0.38, 1.38), range(0.25, 0.87), -0.12, 0x6adce3);
  }
  if (basin)
    for (let x = 0; x < w; x++)
      if (at(x, 0) === sea && at(x - 1, 0) !== sea) {
        let length = 1;
        while (at(x + length, 0) === sea) length++;
        spring(x + (length - 1) / 2, 0, length);
      }

  function grass(x, y, z, size) {
    for (let i = 0; i < 17; i++) {
      const u = range(-size, size),
        v = range(-size, size) * 0.7;
      const h = size * range(0.5, 1.3),
        w = 0.137 * size;
      const foot = (d) => m.point(x + u + d, y, z + v, 0x577329);
      m.tri(
        foot(-w),
        foot(w),
        m.point(x + u * 0.66 - h * 0.55, y + h, z + v * 1.6, rnd() < 0.25 ? 0xffde58 : 0xb5d446),
      );
    }
  }
  function rock(x, z, t) {
    const d = near(x, z, walk, 4);
    if (!summit && d > 3.25 && (!basin || near(x, z, (u) => u === sea) > 2.5)) return;
    const door = near(x, z, (u) => u === stair, 2) < 1.5;
    const low = t === ledge || walk(at(x, z - 1));
    const f = fold(x, z),
      wet = damp(x);
    const reach = d < 1.1 ? (door ? 0.49 : 0.61) : d < 1.5 ? 0.77 : 1.21;
    const stretchX = !door && !walk(at(x - 1, z)) && !walk(at(x + 1, z));
    const stretchZ = !door && !walk(at(x, z - 1)) && !walk(at(x, z + 1));
    const shore = basin ? near(x, z, (u) => u === sea) : 3;
    // Keep the chimney flutes and the ledges behind them outside
    // the navigation lane, even when a long bed crosses a bend.
    const a = min(reach * range(0.86, stretchX ? 1.55 : 1.04), 0.68 * d, 0.73 * shore);
    const b = min(reach * range(0.77, stretchZ ? 1.52 : 1.05), 0.71 * d, 0.9 * shore);
    let top = low ? range(0.17, 0.37) : range(0.87, 1.49) + 0.32 * f + 0.53 * (d - 1);
    if (basin && d >= 2) top = min(4.4, top + 0.95 + 0.62 * f);
    if (shore < 1.1) top = min(top, 1.52 + 0.54 * sin(z * 1.4) + 0.25 * f);
    if (summit) top = 0.12 + 0.27 * f - 0.51 * (d - 1) + range(-0.26, 0.28);
    if (t === dark && d < 1.1 && walk(at(x, z - 1))) return;
    if (t === dark && walk(at(x, z - 2))) top = 0.38;
    if (t === dark && d > 2.5 && w > 10 && !basin && (x + z) % 2 === 0) return;
    if (door) top = min(top, 1.08);
    if (at(x, z - 1) === stair) top = 0.06;
    // A foreground spur can only rise as fast as the camera sightline.
    for (let i = 1; i <= 4; i++)
      for (let j = -1; j <= 1; j++)
        if (walk(at(x + j, z - i))) top = min(top, 0.23 + 0.65 * (i - 1) + 0.27 * abs(j));
    const start = summit ? -3.69 : -0.36;
    const base = ink(x);
    const light = summit ? 1 : max(0.14, 1 - 0.3 * (d - 1));
    const skin = mix(clay(x), rim(x), range(0.16, 0.91)).multiplyScalar(light);
    const u = x + range(-0.11, 0.11),
      v = z + range(-0.09, 0.09);
    const tall = top > 1.55 && !summit;
    const layered = (summit || top > 0.62) && (f > -0.36 || d < 1.1);
    lobe(u, start, v, a, b, top - start, base, skin, layered ? 1 : 0);
    if (layered && d < 2.6) {
      // Tapered shards of the upper bed, with a darker socket below.
      const Y = top + 0.015 * (top - start);
      for (let j = 0; j < 3; j++) {
        const X = u + range(-0.26, 0.26) * a,
          Z = v + range(-0.21, 0.21) * b;
        const r = range(0.039, 0.16) * a;
        lobe(
          X,
          Y - 0.18,
          Z,
          r,
          r * 0.51,
          0.185 + range(0.01, 0.048),
          base,
          mix(skin, bed.tread, rnd() * 0.61),
          0,
          5,
        );
      }
    }
    if (tall && !door && !walk(at(x, z + 1)) && !walk(at(x, z + 2)) && d < 3.1 && rnd() < 0.27 + wet * 0.41) {
      // Fluted basalt fans, most developed in the flooded shaft.
      for (let k = -1; k <= 1; k++) {
        const s = min(0.29, range(0.17, 0.31) * a);
        lobe(
          u + k * s * 1.55,
          -0.24,
          v + 0.63 * b,
          s,
          s * 1.15,
          top * range(0.8, 1.24),
          base,
          mix(skin, rim(x), 0.5),
          2,
          6,
        );
      }
    }
    if (!door && (d < 1.6 || (summit && d < 2.7) || basin)) {
      const side = walk(at(x + 1, z)) ? 1 : walk(at(x - 1, z)) ? -1 : 0;
      const X = x + side * 0.36,
        Z = z + (side ? range(-0.28, 0.28) : walk(at(x, z - 1)) ? -0.33 : 0.37);
      const r = range(0.17, 0.34);
      lobe(
        X,
        summit ? -0.65 : -0.19,
        Z,
        r,
        r * 0.81,
        (summit ? 0.62 + min(0, top) * 0.52 : 0.19) + r * range(0.41, 1.06),
        base,
        mix(skin, rim(x), 0.27),
        0,
        6,
      );
      if (summit && d < 1.5 && rnd() < 0.9) {
        const y = max(0.05, top * 0.62);
        const cross = walk(at(x, z - 1)) || walk(at(x, z + 1));
        lobe(X, -0.28, Z, cross ? 0.61 : 0.36, cross ? 0.35 : 0.67, 0.28 + y, 0x685027, 0xa6b832);
        for (let i = 0; i < 7; i++)
          grass(X + range(-0.2, 0.2), y - 0.05, Z + range(-0.16, 0.16), range(0.12, 0.24));
        for (let i = 0; i < 6; i++)
          lobe(
            X + range(-0.21, 0.21),
            y + 0.04,
            Z + range(-0.17, 0.17),
            0.056,
            0.055,
            0.071,
            0xe45120,
            rnd() < 0.6 ? 0xffbd23 : 0xfff4d4,
            0,
            5,
          );
      }
    }
  }
  for (let z = 0; z < h; z++)
    for (let x = 0; x < w; x++) {
      const t = at(x, z);
      if (t === bank || t === ledge || t === dark) rock(x, z, t);
      if (t === sea) {
        if (rnd() < 0.3) {
          const a = range(0.21, 0.64);
          ripple(x, z, a, -0.131, 0x3186b8);
          ripple(x, z, a * 0.82, -0.129, 0x5faec9);
        }
        for (let j = 0; j < 4; j++) {
          const X = x + range(-0.39, 0.39),
            Z = z + range(-0.37, 0.37);
          const a = range(0.052, 0.31);
          m.tri(
            m.point(X - a, -0.144, Z, 0x17658a),
            m.point(X, -0.144, Z + 0.021, 0x91fff4),
            m.point(X + a, -0.144, Z + 0.01, 0x2c98b1),
          );
        }
        if (rnd() < 0.36) ripple(x, z, range(0.21, 0.53), -0.136, 0x50d4dd);
      }
      if (t !== path || thresholds.has(z * w + x)) continue;
      const wet = damp(x);
      for (const [dx, dz] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const edge = at(x + dx, z + dz);
        if (walk(edge)) continue;
        const X = x + 0.41 * dx,
          Z = z + 0.41 * dz;
        if (wet > 0.35 && rnd() < wet * 0.63) {
          const u = X - 0.09 * dx,
            v = Z - 0.09 * dz;
          lobe(u, -0.042, v, 0.18 + 0.21 * abs(dz), 0.15 + 0.16 * abs(dx), 0.052, 0x153955, 0x318aa1, 0, 10);
          ripple(u, v, 0.113, 0.016, 0x97ece8);
        }
        for (let i = 0; i < 6; i++) {
          const a = range(-0.49, 0.49),
            b = range(-0.21, 0.1);
          const r = range(0.024, 0.1) * (i === 0 ? 1.56 : 0.81);
          const u = X + a * dz + b * dx,
            v = Z + a * dx + b * dz;
          const hue = mix(clay(x), bed.tread, rnd());
          if (i === 0)
            lobe(u, -0.014, v, r, r * range(0.51, 0.94), 0.015 + r * range(0.27, 0.91), ink(x), hue, 0, 5);
          else {
            const tip = m.point(u, 0.014 + r * 0.47, v, hue);
            const row = Array.from({ length: 5 }, (_, j) =>
              m.point(u + r * cos(1.257 * j), 0.003, v + 0.72 * r * sin(1.257 * j), hue, 0.47),
            );
            for (let j = 0; j < 5; j++) m.tri(row[j], tip, row[(j + 1) % 5]);
          }
        }
      }
      for (let i = 0; i < 6; i++) {
        const X = x + range(-0.4, 0.4),
          Z = z + range(-0.42, 0.42),
          a = range(0.028, 0.166);
        const c = shaded(X, Z, near(X, Z, walk));
        m.quad(
          [X - a, 0.005, Z],
          [X, 0.005, Z + a * 0.43],
          [X + a, 0.005, Z - 0.04],
          [X, 0.005, Z - a * 0.39 - 0.029],
          c,
          () => range(0.8, 1.15),
        );
      }
    }

  if (!summit) {
    // Carry the foreground down into shadow beyond the last parapet.
    // Stay below the stair sightline on the short landings.
    for (let x = -1; x < w + 2; x++) {
      const d = near(x, h, walk, 5);
      if (d > 4) continue;
      const darkRim = mix(ink(x), clay(x), 0.25);
      lobe(
        x,
        -0.74,
        h + 0.41 + 0.28 * sin(x),
        range(0.92, 1.46),
        1.49,
        range(0.91, 1.41),
        ink(x),
        darkRim,
        x % 3 ? 0 : 1,
        7,
      );
      lobe(x + 0.23, -0.74, h + 1.63, 1.35, 1.53, range(1.2, 1.94), 0x100e25, ink(x));
    }
    // Stained calcite grows along exposed joints. The high route
    // has short amber fans, the damp walls have long sea-green blades.
    for (let z = 0; z < h; z++)
      for (let x = 0; x < w; x++) {
        if (at(x, z) !== bank || near(x, z, (t) => t === stair, 2) < 1.8) continue;
        const side = at(x + 1, z) === path ? 1 : at(x - 1, z) === path ? -1 : 0;
        if (!side || rnd() > 0.29 || walk(at(x, z - 1))) continue;
        const wet = damp(x);
        const hue = tint(x, 0xffad44, 0xffdc5a, 0x7ffdea);
        for (let i = -2; i <= 2; i++) {
          const a = x + side * range(0.42, 0.53),
            b = z + i * 0.113;
          const height = (0.68 - 0.1 * abs(i) + wet * 0.33) * range(0.75, 1.25);
          const row = [];
          for (let j = 0; j < 5; j++) {
            const angle = (2 * PI * j) / 5;
            row.push(m.point(a + 0.1 * cos(angle), 0.01, b + 0.109 * sin(angle), clay(x), 0.74));
          }
          const tip = m.point(a + side * 0.124, height, b + i * 0.111, hue, 1.35);
          const mid = row.map((_, j) =>
            m.point(
              a + side * 0.091 + 0.068 * cos((2 * PI * j) / 5),
              height * 0.78,
              b + i * 0.088 + 0.074 * sin((2 * PI * j) / 5),
              hue,
              j % 2 ? 0.51 : 0.92,
            ),
          );
          for (let j = 0; j < 5; j++) {
            const k = (j + 1) % 5;
            m.join(row[j], mid[j], mid[k], row[k]);
            m.tri(mid[j], tip, mid[k]);
          }
        }
      }
  }
}
