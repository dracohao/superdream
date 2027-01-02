// Route 124. Scarlet coral gardens under the shallows east of Lilycove.
export const name = "Underwater Route 124";
export const actors = {};

export default function gardens(brush) {
  const { T, root, map, random } = brush;
  const { width, height, solid, tile, signs } = map;
  const { PI, abs, cos, sin, floor, round, min, max, exp, hypot, sqrt } = Math;
  const { smoothstep: smooth, lerp } = T.MathUtils;
  const tau = 2 * PI;
  const range = (a, b) => lerp(a, b, random());
  const jitter = (r) => (2 * random() - 1) * r;
  const pick = (list) => list[floor(list.length * random())];
  const sq = (x) => x * x;
  const sat = (x) => min(1, max(0, x));
  // Outdoor lens and streamed neighbour, without a meadow underneath.
  if (brush.terrain) brush.terrain = () => {};

  const pigments = new Map();
  function rgb(c) {
    if (c.isColor) return c;
    if (!pigments.has(c)) pigments.set(c, new T.Color(c));
    return pigments.get(c);
  }
  const mix = (a, b, t) => rgb(a).clone().lerp(rgb(b), sat(t));
  const lattice = Float32Array.from({ length: 4096 }, () => jitter(1));
  function noise(x, z) {
    const i = floor(x),
      j = floor(z),
      k = i + j * 157;
    const u = smooth(x - i, 0, 1),
      v = smooth(z - j, 0, 1);
    return lerp(
      lerp(lattice[k & 4095], lattice[(k + 1) & 4095], u),
      lerp(lattice[(k + 157) & 4095], lattice[(k + 158) & 4095], u),
      v,
    );
  }

  // ---- Mesh buffers, one per five-tile compiler cell. Only `soft` points
  // may carry the G > B > R order that the current shader reads as foliage.
  const chunks = new Map();
  let mesh,
    soft = false;
  function select(x, z, bed = false) {
    const key = 2 * (floor((x + 0.5) / 5) + 64 * floor((z + 0.5) / 5)) + Number(bed);
    if (!chunks.has(key))
      chunks.set(key, { bed, p: [], c: [], i: [], samples: new Map(), leaves: [], slopes: [] });
    mesh = chunks.get(key);
  }
  const count = () => mesh.p.length / 3;
  function point(x, y, z, tint, gain = 1) {
    let { r, g, b } = rgb(tint);
    if (!soft && g > b && b > r) b = g;
    mesh.c.push(r * gain, g * gain, b * gain);
    return mesh.p.push(x, y, z) / 3 - 1;
  }
  const tri = (a, b, c) => mesh.i.push(a, b, c);
  const quad = (a, b, c, d) => mesh.i.push(a, b, c, a, c, d);
  function join(low, high, n) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      quad(low + i, high + i, high + j, low + j);
    }
  }
  function lid(start, n, peak) {
    for (let i = 0; i < n; i++) tri(start + i, peak, start + ((i + 1) % n));
  }
  function supple(draw) {
    const first = count();
    soft = true;
    draw();
    soft = false;
    mesh.leaves.push([first, count()]);
  }

  // ---- Footprint
  const open = (x, z) => x >= 0 && z >= 0 && x < width && z < height && !solid(x, z);
  const REACH = 9;
  function shore(x, z) {
    const a = round(x),
      b = round(z),
      water = open(a, b);
    let d = REACH ** 2;
    for (let ring = 0; ring <= REACH + 1 && sq(max(0, ring - 1)) < d; ring++)
      for (let j = b - ring; j <= b + ring; j++) {
        const step = abs(j - b) === ring || !ring ? 1 : 2 * ring;
        for (let i = a - ring; i <= a + ring; i += step) {
          if (open(i, j) === water) continue;
          d = min(d, sq(max(0, abs(x - i) - 0.5)) + sq(max(0, abs(z - j) - 0.5)));
        }
      }
    return water ? -sqrt(d) : sqrt(d);
  }
  // The field camera looks north over the swimmer. Whatever stands south
  // of a lane has to stay under that ray; the far bank is free to soar.
  function headroom(x, z, r = 0) {
    let h = 6;
    for (let j = floor(z + 0.5 + r); j > z - 9; j--) {
      const rise = 0.14 + 0.8 * max(0, z - j - 0.5 - r);
      if (rise >= h) break;
      for (let i = round(x - 3 - r); i <= round(x + 3 + r); i++)
        if (open(i, j)) h = min(h, rise + 1.9 * max(0, abs(x - i) - 0.56 - r));
    }
    // Sun comes in low from the east. Notches in that wall let broken
    // pools of it reach the floor of the north-south galleries.
    const notch = smooth(sin(0.62 * z + 1.3) + 0.5 * sin(1.13 * z + 0.4 * x), -0.55, 0.25);
    if (notch > 0)
      for (let i = 1; i < 7; i++)
        if (open(round(x) - i, round(z + 0.27 * i))) {
          h = min(h, lerp(6, 0.55 + 0.56 * (i - 0.5), notch));
          break;
        }
    return h;
  }

  // Crest of Route 126 along the shared border, sampled from its bank so
  // the two reefs meet without a step.
  const border = [
    1.63, 1.66, 1.57, 1.86, 1.89, 2.17, 2.32, 1.98, 1.9, 1.85, 1.98, 1.67, 1.62, 0.97, 1.87, 1.88, 2.21, 2.14,
    2.26, 1.68, 1, 1.52, 2.04, 1.05, 1.39, 1.35, 0.91, 1.45, 1.2, 1.26, 1.56, 2.97, 2.67, 3.03, 2.82, 2.25,
    2.33, 1.99, 1.63, 1.94, 2.56, 3.39, 2.53, 1.76, 2.11, 2.58, 2.88, 2.73, 2.79, 2.53, 2.96, 2.64, 2.27,
    2.04, 1.66, 2.3, 1.67, 2.38, 2.03, 2.89, 3.08, 2.13, 2.47, 2.99, 3.09, 2.63, 2.04, 1.37, 2.89, 2.58, 2.74,
    2.79, 2.76, 2.28, 2.26, 1.81, 2.65, 3.2, 3.27, 2.58,
  ];
  // Where the sand laps onto the rock, up to a third of a tile inside.
  const shelf = (x, z) =>
    max(0, 0.17 + 0.22 * noise(1.7 * x + 9, 1.7 * z) + 0.13 * noise(3.9 * x, 3.9 * z + 5));
  function reefTop(x, z, d = shore(x, z)) {
    if (d <= 0) return 0;
    const fold = noise(0.55 * x, 0.55 * z),
      flute = noise(1.7 * x + 9, 1.7 * z),
      broad = noise(0.23 * x + 31, 0.23 * z + 7);
    const cut = d * (1 + 0.2 * fold + 0.16 * flute),
      toe = shelf(x, z);
    let h = (0.38 + 0.16 * fold + 0.1 * flute) * smooth(d, toe, toe + 0.34);
    h += (0.55 + 0.24 * flute) * smooth(cut, 0.6, 1.02);
    h += (0.72 + 0.5 * fold) * smooth(cut, 1.25, 1.95);
    h += (0.75 + 1.05 * broad + 0.5 * fold) * smooth(cut, 2.2, 3.8) * (1 - 0.5 * smooth(d, 5, 9));
    // Ravines wander through the closed interior.
    h -= 0.95 * smooth(d, 2.6, 4.4) * exp(-sq(noise(0.31 * x + 70, 0.31 * z + 4) * 5.2));
    // Average the ceiling so its creases weather into shoulders.
    const e = 0.32,
      roof = headroom(x, z);
    const eased =
      0.2 * (roof + headroom(x - e, z) + headroom(x + e, z) + headroom(x, z - e) + headroom(x, z + e));
    h = min(max(0.1, h), 0.86 * min(eased, roof + 0.12));
    if (z > 76.4) {
      const u = min(78.99, max(0, x - 0.5)),
        k = floor(u);
      h = lerp(h, lerp(border[k], border[k + 1], u - k), smooth(z, 76.4, 79.5));
    }
    return h;
  }

  // ---- Seafloor pigment. Pale tiles are the places where light falls
  // straight down from the surface; the covered galleries turn cobalt.
  const meadow = (x, z) => open(x, z) && (tile(x, z) === 0x281 || tile(x, z) === 0x201);
  function wash(x, z) {
    if (!open(x, z)) return -1;
    const id = tile(x, z);
    return id === 0x216 || id === 0x2b0 ? 1 : id === 0x281 ? 0.16 : 0.42;
  }
  function sediment(x, z) {
    const i = floor(x),
      j = floor(z),
      u = smooth(x - i, 0.05, 0.95),
      v = smooth(z - j, 0.05, 0.95);
    let s = 0,
      k = 0;
    for (const [a, b, f] of [
      [i, j, (1 - u) * (1 - v)],
      [i + 1, j, u * (1 - v)],
      [i, j + 1, (1 - u) * v],
      [i + 1, j + 1, u * v],
    ]) {
      const w = wash(a, b);
      if (w >= 0) {
        s += f * w;
        k += f;
      }
    }
    return k > 0.001 ? s / k : 0.3;
  }
  function sunlight(x, z) {
    const u = 0.77 * x + 0.49 * z,
      v = 0.41 * x - 0.89 * z;
    return sq(0.5 + 0.5 * sin(1.44 * u + 0.47 * cos(v) + 0.26 * sin(2.34 * v)));
  }
  function sand(x, z, d) {
    const drift = noise(0.8 * x, 0.9 * z),
      grit = noise(5.3 * x, 6.1 * z),
      curl = noise(2.1 * x, 2.6 * z);
    const s = sediment(x + 0.2 * curl, z + 0.18 * drift) + 0.06 * grit + 0.12 * drift + 0.07 * curl;
    const beam = sunlight(x, z);
    // Wind-comb ripples, sharp on the crest and broken by the drift.
    const comb =
      0.5 + 0.5 * cos(10.1 * z + 3.4 * x + 2.2 * sin(1.2 * x - 0.8 * z) + 1.3 * drift + 0.5 * curl);
    const c = mix(0x23406e, 0x5f90a4, smooth(s, 0.06, 0.5));
    c.lerp(rgb(0xffc48c), smooth(s, 0.42, 0.9));
    c.lerp(rgb(0xffecc2), smooth(s, 0.92, 1.25));
    // Coralline dust, crushed off the bank, gathers in the scour line.
    const heel = 1 - smooth(-d + 0.07 * grit + 0.1 * curl, 0.05, 0.95);
    c.lerp(rgb(0xc9466a), 0.34 * heel * (0.6 + 0.5 * curl));
    c.lerp(rgb(0x3a2a62), 0.5 * (1 - smooth(-d + 0.05 * grit + 0.16 * curl, -0.05, 0.5)));
    for (const p of signs) {
      const r = hypot(x - p.x, 1.2 * (z - p.z)) + 0.03 * curl;
      c.lerp(rgb(0xffd894), 0.45 * (1 - smooth(r, 0.26, 0.66)));
      c.lerp(rgb(0x59324f), 0.85 * (1 - smooth(r, 0.08, 0.32)));
    }
    c.r *= 1.3;
    return c.multiplyScalar(
      (0.7 + 0.34 * beam + 0.14 * drift + 0.06 * grit + (0.12 + 0.26 * beam) * comb ** 4) *
        (1 + 0.24 * smooth(s, 0.7, 1.1)),
    );
  }
  // Limestone shoulders wear a living crust. Rose algae holds the lit
  // tops, indigo shadow stays in the flutes and under each bench.
  function crust(x, z, y, lift) {
    const p = noise(x * 1.9 + 3, z * 1.9),
      q = noise(x * 0.62, z * 0.62 + 11),
      s = noise(x * 4.7, z * 4.7);
    const c = mix(0x1d1a4a, 0x5d5a98, smooth(lift, 0.02, 0.72));
    const bloom = smooth(p + 0.8 * q + 0.3 * s, -0.35, 0.5) * smooth(lift, 0.3, 0.85);
    c.lerp(rgb(0xe0527c), 0.82 * bloom);
    c.lerp(rgb(0xffa873), 0.75 * smooth(q - 0.5 * p + 0.3 * s, 0.3, 0.8) * smooth(lift, 0.45, 0.9));
    // The crust pales toward the limestone of the southern caldera.
    c.lerp(rgb(0x5f86a4), 0.62 * smooth(z, 75.5, 79.8));
    c.r *= 1 + 0.7 * bloom;
    return c.multiplyScalar((0.84 + 0.16 * p + 0.12 * s) * (0.9 + 0.16 * cos(11 * y + 1.7 * p + x)));
  }

  // Grains drift a hand's width up the rock, and polyps creep down into
  // the sand, so the walkable outline never reads as squares.
  function bottom(u, v, depth, y, lift) {
    const seam = smooth(
      depth + 0.07 * noise(5.7 * u, 5.7 * v + 3),
      max(-0.1, shelf(u, v) - 0.12),
      shelf(u, v) + 0.12,
    );
    if (seam <= 0) return sand(u, v, depth);
    const c = crust(u, v, y, lift);
    return seam >= 1 ? c : c.lerp(sand(u, v, min(-0.04, depth)), 1 - seam);
  }
  const terrain = [],
    density = new Map(),
    stride = width + 40;
  const X0 = -9,
    X1 = width + 9,
    Z0 = -11;
  for (let z = Z0; z < height; z++)
    for (let x = X0; x < X1; x++) {
      const d = shore(x, z);
      const n = d < 0 ? 8 : d < 3 ? 4 : d < 8.9 ? 2 : 1;
      terrain.push({ x, z, d, n });
      density.set(x + stride * z, n);
    }
  const heights = new Map();
  function top(u, v) {
    const id = round(u * 4096) + round(v * 4096) * 1048576;
    if (!heights.has(id)) heights.set(id, reefTop(u, v));
    return heights.get(id);
  }
  function fanfill(edge, mid) {
    for (let k = 0; k < edge.length; k++) tri(edge[k], edge[(k + 1) % edge.length], mid);
  }
  for (const { x, z, d, n } of terrain) {
    select(x, z);
    function sample(i, j) {
      const u = x - 0.5 + i / n,
        v = z - 0.5 + j / n,
        id = (u + v * stride * 16) * 16;
      if (mesh.samples.has(id)) return mesh.samples.get(id);
      const depth = shore(u, v),
        y = top(u, v);
      let tint;
      if (depth > -0.3) {
        // Relative height on the slope stands in for sky exposure.
        const e = 0.3,
          about = 0.25 * (top(u - e, v) + top(u + e, v) + top(u, v - e) + top(u, v + e));
        tint = bottom(u, v, depth, y, sat(0.5 + 1.5 * (y - about) + 0.16 * y - 0.1 * smooth(depth, 3, 6)));
      } else tint = sand(u, v, depth);
      const index = point(u, y, v, tint);
      // Slope from the height field itself keeps cell borders invisible.
      const w = depth < 0.04 ? 0 : 0.11,
        g = smooth(depth, 0, 0.3);
      if (w)
        mesh.slopes.push([
          index,
          g * (top(u - w, v) - top(u + w, v)),
          2 * w,
          g * (top(u, v - w) - top(u, v + w)),
        ]);
      else mesh.slopes.push([index, 0, 1, 0]);
      mesh.samples.set(id, index);
      return index;
    }
    const k = x + stride * z;
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const a = sample(i, j),
          b = sample(i, j + 1),
          c = sample(i + 1, j + 1),
          e = sample(i + 1, j);
        const l = i === 0 && density.get(k - 1) > n,
          r = i === n - 1 && density.get(k + 1) > n;
        const t = j === 0 && density.get(k - stride) > n,
          s = j === n - 1 && density.get(k + stride) > n;
        if (l || r || t || s) {
          const edge = [a];
          if (l) edge.push(sample(i, j + 0.5));
          edge.push(b);
          if (s) edge.push(sample(i + 0.5, j + 1));
          edge.push(c);
          if (r) edge.push(sample(i + 1, j + 0.5));
          edge.push(e);
          if (t) edge.push(sample(i + 0.5, j));
          fanfill(edge, sample(i + 0.5, j + 0.5));
        } else if ((i + j) & 1) quad(a, b, c, e);
        else quad(b, c, e, a);
      }
  }
  for (let z = -43; z < height; z += 16)
    for (let x = -41; x < width + 40; x += 16) {
      if (z >= Z0 && x >= X0 && x + 16 < X1 && z + 16 < height) continue;
      select(x + 8, z + 8, true);
      const end = min(z + 16, height - 0.5);
      const a = point(x, -0.7, z, 0x122651);
      point(x, -0.7, end, 0x122651);
      point(x + 16, -0.7, end, 0x122651);
      point(x + 16, -0.7, z, 0x122651);
      quad(a, a + 1, a + 2, a + 3);
    }

  // ---- Living things. Red light dies first in seawater, so the pigments
  // are overdriven here and land as true scarlet after the dive grade.
  const scarlet = [0x7c0a26, 0xff1c26, 0xff8c62];
  const rose = [0x741048, 0xff2f7c, 0xffb0c0];
  const ember = [0x96260c, 0xff5c14, 0xffcb5e];
  const violet = [0x3b2380, 0x9a50ea, 0xf0beff];
  const reds = [scarlet, scarlet, rose, scarlet, ember];
  function enamel(c, light = 1) {
    const { r, g, b } = rgb(c);
    return new T.Color(r * 2.35 * light, g * 1.1 * light, b * 0.98 * light);
  }
  function colony(x, z) {
    const n = noise(x * 0.29 + 40, z * 0.29) + 0.35 * noise(x * 1.1, z * 1.1);
    return n < -0.52 ? violet : n < -0.2 ? rose : n < 0.42 ? scarlet : ember;
  }

  // Swept tube with a transported frame. Each path row is x,y,z,r,color,gain.
  const X = new T.Vector3(),
    U = new T.Vector3(),
    V = new T.Vector3();
  function tube(path, n = 5, point3 = true) {
    let last;
    for (let i = 0; i < path.length; i++) {
      const [x, y, z, r, c, k = 1] = path[i];
      const a = path[max(0, i - 1)],
        b = path[min(path.length - 1, i + 1)];
      X.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
      if (!i) U.set(abs(X.y) > 0.8 ? 1 : 0, abs(X.y) > 0.8 ? 0 : 1, 0);
      V.crossVectors(X, U).normalize();
      U.crossVectors(V, X).normalize();
      const row = count();
      for (let j = 0; j < n; j++) {
        const s = r * cos((tau * j) / n),
          t = -r * sin((tau * j) / n);
        point(
          x + U.x * s + V.x * t,
          y + U.y * s + V.y * t,
          z + U.z * s + V.z * t,
          c,
          k * (1 + (0.1 * (U.y * s + V.y * t)) / r),
        );
      }
      if (i) join(last, row, n);
      last = row;
    }
    const [x, y, z, r, c, k = 1] = path.at(-1);
    if (point3) lid(last, n, point(x + X.x * r, y + X.y * r, z + X.z * r, c, 1.12 * k));
  }

  // Gorgonian sea fan. Ribs divide outward in one curved plane and little
  // bridges knit neighbours together, leaving windows of blue between.
  function seafan(x, y, z, h, colors, yaw = jitter(0.4), lean = 0, detail = true, crown = false) {
    const dx = cos(yaw),
      dz = sin(yaw),
      phase = random() * tau;
    const deep = enamel(colors[0]),
      skin = enamel(colors[1]),
      tip = enamel(colors[2]);
    const levels =
      h > 1.5 && detail ? [1, 3, 7, 12, 18, 25, 33, 40] : h > 0.9 ? [1, 3, 7, 12, 18, 25] : [1, 3, 6, 10, 15];
    const last = levels.length - 1,
      spread = 1.22,
      bow = range(-0.18, 0.18);
    // The four cathedral fans grow in scalloped lobes. Keep the interior
    // lattice open and gather the outer ribs into a warm, rolled fringe.
    const flute = (a) => 12 * a + 0.45 * sin(phase);
    const at = (a, t) => {
      if (crown) {
        const wave = flute(a),
          curl = smooth(t, 0.34, 1);
        const edge = 0.5 + 0.5 * cos(wave);
        const radius =
          h * t * (0.87 + 0.06 * sin(4 * a + phase) + curl * (0.09 * edge - 0.17 * sq(1 - edge)));
        const angle = a - 0.035 * curl * sin(wave);
        const s = radius * sin(angle) * 0.77;
        const v = radius * (0.24 + 0.74 * cos(angle));
        const w = (bow * s * s) / h + h * t * (0.075 * curl * cos(wave) + 0.045 * sin(3 * a + phase));
        return [x + dx * s - dz * w, y + v, z + dz * s + dx * w];
      }
      const lobe = 0.83 + 0.1 * sin(3 * a + phase) + 0.08 * sin(7 * a + 2 * phase);
      const r = h * t * lobe * (1 - 0.13 * sq(a)),
        s = r * sin(a) * 0.95,
        v = r * cos(a * 0.93);
      const w = (bow * s * s) / h + 0.1 * h * t * t + 0.03 * h * sin(4 * a + phase) * t;
      return [x + dx * s - dz * w + lean * v, y + v, z + dz * s + dx * w];
    };
    const rows = levels.map((n, l) =>
      Array.from({ length: n }, (_, i) => {
        const t = l ? 0.12 + 0.88 * ((l + (l > 1 ? jitter(0.27) : 0)) / last) ** 0.93 : 0.1;
        const a = n > 1 ? spread * ((2 * (i + 0.5 + jitter(0.24))) / n - 1) : 0;
        return { a, t, p: at(a, t), keep: l < last || random() < 0.84 };
      }),
    );
    const thick = (l) => max(crown ? 0.024 : 0.014, h * 0.036 * (1 - l / (last + 0.6)) ** 1.25);
    const lip = crown ? mix(tip, enamel(0xffdf99), 0.55) : tip;
    const dye = (t) =>
      t < 0.45
        ? mix(deep, skin, 0.25 + 1.9 * t)
        : mix(skin, lip, crown ? smooth(t, 0.66, 1) : sq((t - 0.45) / 0.55) * 0.85);
    tube(
      [
        [x - lean * 0.2, y - 0.12 * h, z, h * 0.055, deep, 0.7],
        [...rows[0][0].p, h * 0.04, deep, 1],
      ],
      6,
      false,
    );
    for (let l = 1; l <= last; l++)
      for (const node of rows[l]) {
        if (!node.keep) continue;
        let parent = rows[l - 1][0];
        for (const q of rows[l - 1]) if (q.keep && abs(q.a - node.a) < abs(parent.a - node.a)) parent = q;
        if (crown && l === last) node.parent = parent;
        const mid = at(lerp(parent.a, node.a, 0.62), lerp(parent.t, node.t, 0.45));
        // Start inside the parent rib so forks read as one living piece.
        const k =
          l < last - 1
            ? (thick(l - 1) * 0.9) / max(0.02, hypot(...node.p.map((v, j) => v - parent.p[j])))
            : 0;
        const a = [...parent.p.map((v, j) => v - (node.p[j] - v) * k), thick(l - 1) * 0.88, dye(parent.t)],
          b = [...mid, thick(l - 0.5), dye(0.5 * (parent.t + node.t))];
        const c = [...node.p, thick(l) * (l === last && !crown ? 0.5 : 1), dye(node.t)];
        tube(l > last - 2 ? [a, c] : [a, b, c], l < 3 ? 5 : 3, crown && l === last);
      }
    // Stretch a narrow skirt between neighbouring tips within each lobe.
    // Its lower edge follows the actual forks, leaving the clefts clear.
    if (crown)
      for (let i = 1; i < rows[last].length; i++) {
        const a = rows[last][i - 1],
          b = rows[last][i];
        if (!a.keep || !b.keep || cos(flute((a.a + b.a) / 2)) < -0.35) continue;
        const hem = (node) => point(...node.p.map((v, j) => lerp(node.parent.p[j], v, 0.72)), tip);
        const left = point(...a.parent.p, skin),
          right = hem(b);
        tri(left, hem(a), right);
        if (a.parent !== b.parent) tri(left, right, point(...b.parent.p, skin));
      }
    for (let l = 2; l < last; l++)
      for (let i = 1; i < rows[l].length; i++) {
        const a = rows[l][i - 1],
          b = rows[l][i];
        if (!a.keep || !b.keep || random() > 0.5) continue;
        if (crown && l >= last - 2 && cos(flute((a.a + b.a) / 2)) < -0.35) continue;
        const r = thick(l) * 0.72;
        // Bow each bridge outward so the mesh rounds into cells.
        const m = at(0.5 * (a.a + b.a), 0.5 * (a.t + b.t) + 0.018);
        tube(
          l < 4
            ? [
                [...a.p, r, dye(a.t), 0.86],
                [...m, r, dye(a.t), 0.9],
                [...b.p, r, dye(b.t), 0.86],
              ]
            : [
                [...a.p, r, dye(a.t), 0.86],
                [...b.p, r, dye(b.t), 0.86],
              ],
          3,
          false,
        );
      }
  }

  // Staghorn thicket. Several stems lean out of one holdfast and fork in
  // three dimensions, each finger finishing in a pale growing tip.
  function staghorn(x, y, z, h, colors, stems = 4, depth = 2) {
    const base = enamel(colors[0]),
      skin = enamel(colors[1]),
      tip = enamel(colors[2], 1.1);
    const f = new T.Vector3();
    function grow(p, dir, length, r, level) {
      f.copy(dir).multiplyScalar(length);
      const q = [p[0] + f.x, p[1] + f.y, p[2] + f.z];
      // Fingers turn up toward the light halfway along.
      const m = [p[0] + 0.52 * f.x, p[1] + 0.44 * f.y, p[2] + 0.52 * f.z];
      const c = (k) => mix(base, skin, (1.7 * (k - y)) / h);
      tube(
        [
          [...p, r, c(p[1])],
          [...m, r * 0.86, c(m[1])],
          [...q, r * (level ? 0.72 : 0.55), level ? c(q[1]) : tip],
        ],
        h < 0.4 ? 3 : h < 0.9 ? 4 : level > 1 ? 6 : 5,
        !level,
      );
      if (!level) return;
      const spin = random() * tau,
        n = level > 1 && random() < 0.6 ? 3 : 2;
      for (let i = 0; i < n; i++) {
        const a = spin + (i * tau) / n,
          w = range(0.5, 0.86);
        const next = new T.Vector3(dir.x + w * cos(a), dir.y * 0.8 + 0.42, dir.z + w * sin(a)).normalize();
        grow(q, next, length * range(0.66, 0.92), r * 0.7, level - 1);
      }
      if (random() < 0.7) {
        const a = random() * tau;
        grow(
          m,
          new T.Vector3(dir.x + cos(a), dir.y + 0.3, dir.z + sin(a)).normalize(),
          length * range(0.4, 0.62),
          r * 0.6,
          0,
        );
      }
    }
    const turn = random() * tau;
    for (let i = 0; i < stems; i++) {
      const a = turn + i * 2.4,
        o = i ? range(0.4, 0.78) : 0.12;
      const dir = new T.Vector3(o * cos(a), 1, o * sin(a)).normalize();
      grow(
        [x + 0.09 * h * cos(a) * min(i, 1), y - 0.06 * h, z + 0.09 * h * sin(a) * min(i, 1)],
        dir,
        h * range(0.36, 0.46),
        h * 0.062,
        depth,
      );
    }
  }

  // Table coral. Thin ruffled plates on a waist, ribbed underneath and
  // bristling with stubby polyps on the sunny side.
  function table(x, y, z, r, colors, tiers = 2) {
    const small = r < 0.4,
      n = small ? 13 : round(16 + r * 12),
      phase = random() * tau;
    let ox = 0,
      oz = 0,
      h = 0;
    for (let k = 0; k < tiers; k++) {
      const w = r * (1 - 0.27 * k) * range(0.92, 1.06),
        lift = k ? r * range(0.36, 0.5) : r * 0.52;
      const tx = ox + (k ? jitter(0.34) * r : 0),
        tz = oz - (k ? range(0.05, 0.3) * r : 0);
      h += lift;
      const ruffle = (a) =>
        1 + 0.07 * sin(3 * a + phase + k) + 0.05 * sin(5 * a - phase) + 0.03 * sin(11 * a + k);
      const tilt = (a) => 0.07 * w * sin(a - 1.2 + k) + 0.035 * w * sin(5 * a + phase);
      const rows = [
        [0.16, -1, 0, 0.5, 1],
        [0.2, -0.42, 0, 0.6, 1],
        [0.58, -0.17, 0, 0.7, 0],
        [0.94, -0.02, 1, 0.72, 0],
        [1, 0.045, 2, 1.05, 0],
        [0.93, 0.075, 2, 1, 0],
        [0.72, 0.035, 1, 1, 0],
        [0.34, 0.0, 1, 0.86, 0],
      ];
      let last;
      for (const [f, v, t, g, stem] of rows) {
        if (small && (f === 0.58 || f === 0.93 || f === 0.72)) continue;
        const row = count(),
          c = enamel(colors[t]);
        const cx = stem && v === -1 ? ox : tx,
          cz = stem && v === -1 ? oz : tz;
        for (let i = 0; i < n; i++) {
          const a = (i * tau) / n,
            s = w * f * (stem ? 1 : ruffle(a));
          const yy = v === -1 ? h - lift - 0.06 : h + v * r * 0.5 + tilt(a) * f;
          point(x + cx + s * cos(a), y + yy, z + cz + s * sin(a), c, g * (i & 1 ? 1.08 : 0.86));
        }
        if (last !== undefined) join(last, row, n);
        last = row;
      }
      lid(last, n, point(x + tx, y + h + 0.01 * r, z + tz, enamel(colors[1]), 0.8));
      for (let i = 0, m = round(small ? 5 + 8 * r : 6 + r * r * 34); i < m; i++) {
        const a = i * 2.4 + phase,
          f = sqrt((i + 0.6) / m) * 0.9,
          s = w * f * ruffle(a),
          b = w * range(0.04, 0.066);
        const px = x + tx + s * cos(a),
          pz = z + tz + s * sin(a),
          py = y + h + tilt(a) * f + 0.012 * r;
        const e = count();
        for (let j = 0; j < 3; j++)
          point(
            px + b * cos((j * tau) / 3 + a),
            py - 0.01,
            pz + b * sin((j * tau) / 3 + a),
            enamel(colors[1]),
            0.92,
          );
        lid(
          e,
          3,
          point(
            px + 0.4 * b * cos(a),
            py + b * range(1.3, 2.3),
            pz + 0.4 * b * sin(a),
            enamel(colors[2]),
            1.1,
          ),
        );
      }
      ox = tx;
      oz = tz;
    }
  }

  // Brain coral. A meandering valley is cut into an otherwise full dome.
  function brain(x, y, z, r, colors) {
    const m = r > 0.45 ? 38 : r > 0.24 ? 26 : 16,
      n = r > 0.45 ? 14 : r > 0.24 ? 9 : 6,
      phase = range(0, 40),
      squash = range(0.72, 0.9);
    const ridge = enamel(colors[2], 0.86),
      groove = enamel(colors[0], 0.8),
      flank = enamel(colors[1], 0.74);
    let last;
    for (let j = 0; j <= n; j++) {
      const e = -0.34 + ((PI * 0.5 + 0.34) * j) / n,
        row = count();
      for (let i = 0; i < m; i++) {
        const a = (i * tau) / m,
          ux = cos(e) * cos(a),
          uy = sin(e),
          uz = cos(e) * sin(a);
        const f = r > 0.24 ? 5.2 : 3.1,
          wx = f * ux + 1.5 * sin(3.1 * uz + phase) + 0.9 * sin(4.2 * uy),
          wz = f * uz + 1.5 * sin(2.7 * ux + 1.3 * phase) + 0.8 * cos(3.7 * uy);
        const v = sin(2.1 * wx + 1.2 * sin(1.3 * wz)) * 0.6 + 0.5 * sin(1.9 * wz - 1.4 * cos(wx));
        const cut = (1 - smooth(abs(v), 0.04, 0.42)) * (1 - smooth(uy, 0.84, 0.99));
        const s = r * (1 + 0.04 * sin(2 * a + phase) - 0.085 * cut);
        const c = mix(mix(flank, ridge, 0.25 + 0.75 * uy), groove, 0.88 * cut);
        point(x + s * ux, y + squash * s * uy, z + s * uz, c, 0.62 + 0.44 * sat(uy + 0.3));
      }
      if (j) join(last, row, m);
      last = row;
    }
    lid(last, m, point(x, y + squash * r, z, ridge));
  }

  // Tube sponges with rolled lips and dark throats.
  function sponges(x, y, z, h, colors, n = 5) {
    const phase = random() * tau;
    for (let k = 0; k < n; k++) {
      const a = k * 2.4 + phase,
        size = h * (k ? range(0.45, 0.85) : 1),
        w = size * range(0.1, 0.15) + 0.012;
      const o = k ? h * range(0.16, 0.3) : 0.02,
        sides = h > 0.6 ? 9 : 6;
      let last;
      for (const [f, r, t, g] of h <= 0.6
        ? [
            [-0.2, 0.82, 0, 0.7],
            [0.45, 1, 1, 0.85],
            [0.97, 1.18, 2, 1],
            [0.97, 0.76, 1, 0.8],
            [0.8, 0.62, 0, 0.45],
          ]
        : [
            [-0.2, 0.8, 0, 0.7],
            [0.2, 0.86, 0, 1.1],
            [0.55, 1.04, 1, 0.85],
            [0.86, 1, 1, 1],
            [0.97, 1.18, 2, 1],
            [1, 1.08, 2, 1.12],
            [0.97, 0.78, 1, 0.8],
            [0.8, 0.62, 0, 0.45],
          ]) {
        const u = x + o * cos(a) * (0.5 + 0.6 * f),
          v = z + o * sin(a) * (0.5 + 0.6 * f),
          row = count();
        const c = enamel(colors[t], g);
        for (let i = 0; i < sides; i++) {
          const b = (i * tau) / sides;
          point(
            u + w * r * cos(b),
            y + size * f + 0.12 * w * cos(b - a),
            v + w * r * sin(b),
            c,
            0.93 + 0.09 * cos(3 * b),
          );
        }
        if (last !== undefined) join(last, row, sides);
        last = row;
      }
      lid(last, sides, point(x + o * cos(a) * 1, y + 0.7 * size, z + o * sin(a), 0x2c1236));
    }
  }

  // Anemones are the cool note. Their tentacles answer the current.
  function anemone(x, y, z, r) {
    let last;
    for (const [f, w, c] of [
      [-0.3, 0.72, 0x57204f],
      [0.25, 0.62, 0xa8406e],
      [0.52, 0.86, 0xf3879a],
      [0.5, 0.5, 0xffd0b8],
    ]) {
      const row = count();
      for (let i = 0; i < 12; i++)
        point(x + r * w * cos((i * tau) / 12), y + r * f, z + r * w * sin((i * tau) / 12), enamel(c, 0.8));
      if (last !== undefined) join(last, row, 12);
      last = row;
    }
    lid(last, 12, point(x, y + 0.42 * r, z, 0x8c2f56));
    supple(() => {
      for (let i = 0; i < 18; i++) {
        const a = i * 2.4,
          f = sqrt((i + 0.5) / 18),
          l = r * range(0.75, 1.1),
          s = r * 0.78 * f,
          o = 0.2 + 0.85 * f;
        const px = x + s * cos(a),
          pz = z + s * sin(a),
          k = r * 0.074;
        const q = (t) => [
          px + o * l * t * t * cos(a) + 0.08 * l * sin(5 * t + i),
          y + 0.48 * r + l * (t - 0.28 * o * t * t),
          pz + o * l * t * t * sin(a),
        ];
        tube(
          [
            [...q(0), k, 0x0b6a56],
            [...q(0.5), k * 0.86, 0x25c79c],
            [...q(0.88), k * 0.7, 0x7dffcf],
            [...q(1), k * 1.25, 0xd2fff0],
          ],
          3,
        );
      }
    });
  }

  // Ribbon kelp and sea grass, every hue safely inside the foliage mask.
  const jade = [0x07382c, 0x109a68, 0x7dffae];
  const pine = [0x06302c, 0x0a6a56, 0x35c08c];
  const mint = [0x085546, 0x1cc697, 0x9affdb];
  function kelp(x, y, z, h, colors, blades = 5) {
    const phase = random() * tau;
    supple(() => {
      for (let b = 0; b < blades; b++) {
        const a = phase + b * 2.4,
          tall = h * (b ? range(0.55, 0.95) : 1),
          w = h * range(0.034, 0.05) + 0.02;
        const reach = h * range(0.1, 0.3),
          wave = random() * tau,
          steps = h > 1.4 ? 9 : 6;
        let last;
        for (let j = 0; j <= steps; j++) {
          const t = j / steps,
            s = 0.22 * tall * t;
          const u = x + 0.05 * cos(a) + reach * t * t * cos(a) + s * 0.55 * sin(5.2 * t + wave),
            v = z + 0.05 * sin(a) + reach * t * t * sin(a) * 0.6 + s * 0.3 * cos(4.3 * t + wave);
          const yy = y + tall * (t - 0.09 * t * t),
            turn = a + 1.4 * t + 0.7 * sin(5 * t + wave);
          const c =
            t < 0.55 ? mix(colors[0], colors[1], 1.8 * t) : mix(colors[1], colors[2], 2.1 * (t - 0.55));
          if (j === steps) {
            const e = point(u, yy, v, colors[2]);
            tri(last, e, last + 1);
            tri(last + 1, e, last + 2);
            break;
          }
          const half = w * (0.4 + 1.05 * sin(PI * min(1, 0.12 + 0.88 * t))) * (1 + 0.2 * sin(13 * t + wave)),
            row = count();
          for (const k of [-1, 0, 1])
            point(
              u - k * half * sin(turn),
              yy + k * half * 0.4 * sin(9 * t + wave) + (k ? 0 : 0.3 * half),
              v + k * half * cos(turn),
              c,
              k ? 0.82 + 0.13 * k : 1.28,
            );
          if (j) {
            quad(last, row, row + 1, last + 1);
            quad(last + 1, row + 1, row + 2, last + 2);
          }
          last = row;
        }
      }
    });
  }
  function grass(x, y, z, h, colors, n) {
    supple(() => {
      const turn = random() * tau;
      for (let i = 0; i < n; i++) {
        const a = turn + 2.4 * i,
          dx = cos(a),
          dz = sin(a),
          l = h * range(0.62, 1.05),
          w = h * range(0.045, 0.075),
          r = h * range(0.08, 0.5);
        const row = count(),
          gain = range(0.82, 1.16);
        for (const [t, c, f] of [
          [0, 0, 0.7],
          [0.46, 1, 1],
        ])
          for (const s of [-1, 1])
            point(
              x + r * dx * t * t - dz * w * f * s,
              y + l * t,
              z + r * dz * t * t + dx * w * f * s,
              colors[c],
              gain * (s > 0 ? 1.08 : 0.74),
            );
        quad(row, row + 2, row + 3, row + 1);
        tri(row + 2, point(x + r * dx + 0.17 * h, y + l * 0.94, z + r * dz, colors[2], gain), row + 3);
      }
    });
  }

  // Rounded reef rock with a smooth wave-cut waist and an algal cap.
  function rock(x, y, z, w, h, d, tone = 1, fine = false) {
    const m = fine ? 18 : h > 1.1 ? 15 : 11,
      n = fine ? 9 : h > 1.1 ? 10 : 6,
      tall = sat(h / w - 0.7),
      phase = random() * 60,
      waist = range(0.05, 0.16);
    let last;
    for (let j = 0; j <= n; j++) {
      const t = j / n,
        e = -0.25 + (PI * 0.5 + 0.25) * t,
        row = count();
      for (let i = 0; i < m; i++) {
        const a = (i * tau) / m,
          ca = cos(a),
          sa = sin(a);
        const lump =
          1 +
          0.15 * sin(2 * a + phase) +
          0.1 * sin(3 * a - 1.7 * phase + 2 * t) +
          0.06 * sin(7 * a + phase + 5 * t);
        const shelf =
          tall * (0.13 * sin(9.4 * t + phase + 0.9 * sin(2 * a + phase)) + 0.05 * sin(21 * t + 2 * a));
        const r = cos(e) ** 0.5 * lump * (1 - waist * exp(-sq((t - 0.36) / 0.13)) + shelf * (1 - t * t));
        const u = x + w * r * ca,
          v = z + d * r * sa,
          yy = y + h * sin(e) * (1 + 0.1 * sin(2 * a + 2.3 * phase)) - (j ? 0 : 0.85);
        const c = crust(u + 0.7 * yy, v - 0.5 * yy, yy, 0.05 + 0.95 * t);
        point(u, yy, v, c, tone);
      }
      if (j) join(last, row, m);
      last = row;
    }
    lid(last, m, point(x, y + h * 1.015, z, crust(x, z, y + h, 1), tone));
  }

  function chip(x, y, z, w, h, c) {
    const a = range(0, tau),
      r = range(0.47, 0.92),
      start = count();
    for (let i = 0; i < 5; i++) {
      const t = a + (i * tau) / 5;
      point(x + w * cos(t), y, z + w * r * sin(t), c, 0.55 + 0.19 * cos(t));
    }
    lid(start, 5, point(x + 0.21 * w, y + h, z, c, 1.3));
  }
  function scallop(x, y, z, r, tint, angle) {
    const c = enamel(tint, 0.7),
      hinge = point(x, y + 0.01, z, c, 0.6);
    for (const f of [0.36, 0.72, 1])
      for (let j = -9; j <= 9; j++) {
        const a = angle + j * 0.13,
          rib = j & 1,
          d = r * f * (1 - 0.03 * rib - 0.17 * sq(j / 9));
        const h = r * (0.02 + (0.34 - 0.06 * rib) * sin(2.84 * f)) * (1 - 0.75 * sq(j / 9));
        const i = point(
          x + d * cos(a),
          y + 0.007 + h,
          z + d * sin(a),
          f === 1 ? 0xffe9cc : c,
          1.24 - 0.4 * rib,
        );
        if (j === -9) continue;
        if (f === 0.36) tri(hinge, i, i - 1);
        else quad(i - 20, i - 19, i, i - 1);
      }
  }
  function star(x, y, z, r, tint = 0xff5a3a) {
    const a = range(0, tau),
      c = enamel(tint),
      n = 5;
    const mid = point(x, y + 0.24 * r, z, enamel(0xffa860));
    for (let i = 0; i < n; i++) {
      const b = a + (i * tau) / n;
      const p = (t, l, h, k, g) =>
        point(x + l * r * cos(b + t), y + 0.006 + r * h, z + l * r * sin(b + t), k, g);
      const left = p(-PI / n, 0.35, 0.02, c, 0.6),
        right = p(PI / n, 0.35, 0.02, c, 0.6);
      const r1 = p(0, 0.42, 0.2, enamel(0xff9358), 1),
        wl = p(-0.24, 0.68, 0.02, c, 0.7),
        wr = p(0.24, 0.68, 0.02, c, 0.7);
      const r2 = p(0.04, 0.72, 0.13, enamel(0xff9358), 1),
        end = p(0.1, 1, 0.02, c, 1);
      tri(mid, right, r1);
      tri(mid, r1, left);
      quad(left, r1, r2, wl);
      quad(r1, right, wr, r2);
      tri(wl, r2, end);
      tri(r2, wr, end);
    }
  }
  function urchin(x, y, z, r) {
    const first = count();
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 8; i++)
        point(
          x + r * 0.42 * cos(j * 0.62) * cos((i * tau) / 8),
          y + r * 0.4 * sin(j * 0.62) + 0.02,
          z + r * 0.42 * cos(j * 0.62) * sin((i * tau) / 8),
          0x4a2a7c,
          0.8 + 0.2 * j,
        );
    join(first, first + 8, 8);
    join(first + 8, first + 16, 8);
    lid(first + 16, 8, point(x, y + r * 0.44, z, 0x8a5ad0));
    for (let i = 0; i < 34; i++) {
      const e = sqrt((i + 0.5) / 34) * 1.5,
        a = i * 2.4,
        dx = sin(e) * cos(a),
        dy = cos(e),
        dz = sin(e) * sin(a),
        k = count();
      for (let j = 0; j < 3; j++)
        point(
          x + r * 0.38 * dx + 0.026 * r * 2 * cos((j * tau) / 3),
          y + 0.02 + r * 0.36 * dy,
          z + r * 0.38 * dz + 0.026 * r * 2 * sin((j * tau) / 3),
          0x3a2468,
        );
      lid(k, 3, point(x + r * dx, y + 0.03 + r * 0.95 * dy, z + r * dz, 0xc79aff));
    }
  }
  // Giant clam, gaping. The mantle is the only cobalt velvet in the reef.
  function clam(x, y, z, r, yaw) {
    const ca = cos(yaw),
      sa = sin(yaw),
      n = 40;
    const put = (u, v, w, c, k) => {
      const h = v * 0.84 - w * 0.5 + 0.24 * r,
        q = w * 0.86 + v * 0.46;
      return point(x + u * ca - q * sa, y + h, z + u * sa + q * ca, c, k);
    };
    const lip = (a) => 0.17 * cos(6 * a);
    for (const side of [-1, 1]) {
      const gape = side * 0.3;
      let last;
      for (const [f, b, c, g] of [
        [0.05, -0.12, 0x8d7590, 0.7],
        [0.55, 0.5, 0xc4a3a8, 0.8],
        [0.88, 0.54, 0xffe2c8, 0.95],
        [1, 0.36, 0xfff1dc, 1.1],
        [0.96, 0.27, 0xffd4c8, 0.8],
      ]) {
        const row = count();
        for (let i = 0; i <= n; i++) {
          const a = -PI * 0.5 * 1.02 + (PI * 1.02 * i) / n,
            rib = abs(sin(5.5 * a));
          const u = r * sin(a) * (0.35 + 0.65 * f) * 1.12,
            v = r * max(0, cos(a)) ** 0.7 * f * 0.78;
          const w =
            r *
            (side * b * (0.4 + 0.6 * max(0, cos(a)) ** 0.5) * (1 + 0.13 * rib) +
              gape * f * 0.7 +
              lip(a) * f * f);
          put(u, v - 0.05 * r, w, c, g * (0.78 + 0.3 * rib));
          if (i && last !== undefined) quad(last + i - 1, last + i, row + i, row + i - 1);
        }
        last = row;
      }
    }
    let last;
    for (const [f, v, c, g] of [
      [-1, 0.0, 0x3af0ff, 1.5],
      [-0.8, 0.06, 0x2458ff, 1.2],
      [-0.45, 0.08, 0x8a3cff, 1.5],
      [-0.12, -0.02, 0xe060ff, 1.9],
      [0, -0.12, 0x1c0c4c, 0.7],
      [0.12, -0.02, 0xe060ff, 1.9],
      [0.45, 0.08, 0x8a3cff, 1.5],
      [0.8, 0.06, 0x2458ff, 1.2],
      [1, 0, 0x3af0ff, 1.5],
    ]) {
      const row = count();
      for (let i = 0; i <= n; i++) {
        const a = -PI * 0.46 + (PI * 0.92 * i) / n;
        const u = r * sin(a) * 1.07,
          y0 = r * max(0, cos(a)) ** 0.7 * 0.74 * (1 - 0.05 * abs(f));
        const w = r * (f * (0.3 + 0.26 * cos(a)) + lip(a) * 0.9 + 0.03 * sin(17 * a + f * 3));
        put(
          u,
          y0 + v * r + 0.02 * r * sin(13 * a + f * 4),
          w,
          (i + round(f * 5)) % 5 || abs(f) > 0.9 || !f ? c : 0x7af4ff,
          g * (i % 4 ? 1 : 1.25),
        );
        if (i && last !== undefined) quad(last + i - 1, last + i, row + i, row + i - 1);
      }
      last = row;
    }
  }

  function bubbles(x, y, z, n) {
    const phase = range(0, tau);
    for (let j = 0; j < n; j++) {
      const h = 0.12 + j * 0.24 + jitter(0.091),
        r = range(0.028, 0.075);
      const u = x + 0.09 * h + 0.104 * sin(h * 4 + phase) + jitter(0.05),
        v = z + 0.093 * cos(4 * h);
      for (const side of [-1, 1]) {
        const start = count(),
          c = side > 0 ? 0xf6ffff : 0x80dffe;
        for (let i = 0; i <= 7; i++) {
          const t = i / 7,
            a = side * PI * 0.5 + 0.56 + (t - 0.5) * (side > 0 ? 2.29 : 2.94);
          for (const w of [1, 0.88 - 0.21 * sin(PI * t)]) {
            const lift = r * w * sin(a),
              k = point(u + r * w * cos(a), y + h + 0.73 * lift, v - 0.69 * lift, c, 1 + sin(PI * t));
            if (k - start >= 2 && w === 1) quad(k - 2, k, k + 1, k - 1);
          }
        }
      }
    }
  }
  // Marine snow, thickest along the refracted shafts.
  function snow(x, z) {
    for (let j = 0, n = floor(1.2 + 3.2 * sunlight(x, z)); j < n; j++) {
      const y = range(0.25, 3.6),
        r = range(0.008, 0.022),
        u = x + 0.52 * y + jitter(0.45),
        v = z - 0.27 * y + jitter(0.45);
      const a = point(u - r, y, v, 0x8ab4dc);
      point(u, y - 0.62 * r, v + 0.8 * r, 0x8ec4f1);
      point(u + r, y, v, 0xf5ffff, 1.38);
      point(u, y + 0.97 * r, v - 0.83 * r, 0xffe9cf, 1.9);
      quad(a, a + 1, a + 2, a + 3);
    }
  }

  // ---- Landmarks. One quiet monument behind each shaft of daylight, so
  // the surfacing points can be told apart from inside the galleries.
  const taken = [];
  const blocks = new Map();
  const bin = (x, z) => round(x) + 200 * round(z);
  function claim(x, z, r) {
    const k = bin(x, z);
    if (!blocks.has(k)) blocks.set(k, []);
    blocks.get(k).push([x, z, r]);
  }
  function free(x, z, r) {
    if (taken.some(([a, b, s]) => hypot(a - x, b - z) < s + r)) return false;
    for (let j = -2; j <= 2; j++)
      for (let i = -2; i <= 2; i++)
        for (const [a, b, s] of blocks.get(bin(x + i, z + j)) ?? [])
          if (hypot(a - x, b - z) < s + r) return false;
    return true;
  }
  const ground = (x, z) => top(round(x * 8) / 8, round(z * 8) / 8);
  const fit = (x, z, r, y, h) => min(h, headroom(x, z, r) - y);

  function arch(x, z, span, rise, colors) {
    select(x, z);
    const y = min(ground(x - span, z), ground(x + span, z)),
      n = 44,
      sides = 18,
      phase = random() * 9;
    let last;
    const spine = (t) => {
      const a = PI * (1 - t);
      return [
        x + span * cos(a) * (1 + 0.1 * sin(3 * a + phase)),
        y - 1.5 + (rise + 1.5) * sin(a) ** 0.5 * (1 + 0.07 * sin(5 * a + phase)),
        z - 0.12 * sin(2 * a + phase),
      ];
    };
    for (let j = 0; j <= n; j++) {
      const t = j / n,
        [u, v, w] = spine(t),
        a = PI * (1 - t);
      const r = (0.3 + 0.34 * abs(cos(a)) ** 1.4) * (1 + 0.2 * sin(9 * t + phase) + 0.12 * sin(23 * t)),
        row = count();
      for (let i = 0; i < sides; i++) {
        const b = (i * tau) / sides,
          f =
            r *
            (1 +
              0.2 * sin(3 * b + 9 * t + phase) +
              0.13 * sin(5 * b - 17 * t) +
              0.2 * noise(9 * t + 2 * cos(b) + phase, 2.2 * sin(b) + 4));
        const up = sin(b),
          out = f * sin(b);
        const px = u + out * cos(a),
          py = v + out * sin(a) * 0.9,
          pz = w + f * cos(b) * 1.12;
        point(
          px,
          py,
          pz,
          crust(px * 1.3 + py, pz + 0.6 * py, py, sat(0.2 + 0.42 * (up * sin(a) + 1) + 0.2 * cos(b))),
        );
      }
      if (j) join(last, row, sides);
      last = row;
    }
    // The living keystone, then the shoulders.
    const crown = spine(0.5);
    seafan(x + 0.1, crown[1] + 0.22, z + 0.05, 0.98, colors, 0.12);
    for (const [t, s, k] of [
      [0.27, 0.62, 0],
      [0.72, 0.7, 1],
      [0.88, 0.62, 0],
    ]) {
      const [u, v, w] = spine(t);
      if (k === 1) staghorn(u, v + 0.3, w + 0.05, s, ember, 3, 2);
      else if (k === 2) table(u - 0.12, v + 0.12, w + 0.52, s * 0.46, rose, 2);
      else seafan(u, v + 0.3, w + 0.12, s, colors, jitter(0.4), t < 0.5 ? -0.2 : 0.2);
    }
    for (const t of [0.36, 0.46, 0.6]) {
      const [u, v, w] = spine(t);
      kelp(u, v - 0.62, w + 0.3, 0.44, mint, 3);
    }
    taken.push([x - span, z, 0.62], [x + span, z, 0.62], [x, z, 0.7]);
    bubbles(x + 0.2, 0.6, z + 0.5, 5);
  }
  function cathedral(x, z, h, colors) {
    select(x, z);
    const y = ground(x, z);
    rock(x, y - 0.35, z - 0.05, 0.95, 0.8, 0.66, 1, true);
    const b = y + 0.4;
    seafan(x - 0.05, b - 0.05, z, fit(x, z, 0.4, b, h), colors, 0.1, 0, true, true);
    seafan(x - 0.98, ground(x - 0.98, z + 0.12) + 0.02, z + 0.12, h * 0.56, ember, -0.32, -0.18);
    seafan(x + 1.02, ground(x + 1.02, z + 0.05) + 0.02, z + 0.05, h * 0.64, rose, 0.3, 0.2);
    table(x + 0.5, b - 0.1, z + 0.48, 0.34, ember, 2);
    brain(x - 0.55, b - 0.18, z + 0.47, 0.27, rose);
    taken.push([x, z, 1], [x - 0.98, z, 0.5], [x + 1.02, z, 0.5]);
  }
  function terrace(x, z, r, colors) {
    select(x, z);
    const y = ground(x, z);
    rock(x, y - 0.4, z, 0.8, 0.7, 0.6, 1, true);
    table(x, y + 0.12, z, r, colors, 4);
    table(x - 1.15, ground(x - 1.15, z + 0.1) - 0.02, z + 0.1, r * 0.62, rose, 3);
    staghorn(x + 1.12, ground(x + 1.12, z) - 0.02, z, 0.95, scarlet, 5);
    taken.push([x, z, 1], [x - 1.15, z, 0.55], [x + 1.12, z, 0.5]);
  }
  function organ(x, z, h, colors) {
    select(x, z);
    const y = ground(x, z);
    rock(x, y - 0.4, z, 0.85, 0.72, 0.6, 1, true);
    sponges(x, y + 0.2, z, h, colors, 8);
    seafan(x - 1.05, ground(x - 1.05, z), z, h * 0.95, scarlet, -0.2, -0.12);
    anemone(x + 0.62, y + 0.12, z + 0.5, 0.27);
    sponges(x + 1.1, ground(x + 1.1, z), z + 0.05, h * 0.55, ember, 5);
    taken.push([x, z, 0.95], [x - 1.05, z, 0.5], [x + 1.1, z, 0.45]);
  }
  function nursery(x, z, r, colors) {
    select(x, z);
    const y = ground(x, z);
    const seat = (u, v, s) =>
      max(
        ground(u, v),
        ground(u, v + 0.5 * s),
        ground(u - 0.7 * s, v + 0.4 * s),
        ground(u + 0.7 * s, v + 0.4 * s),
      );
    clam(x, seat(x, z + 0.1, r) - 0.1 * r, z + 0.1, r, 0.1);
    clam(x + 1.3, seat(x + 1.3, z + 0.15, r * 0.55) - 0.04, z + 0.15, r * 0.55, -0.4);
    clam(x - 1.25, seat(x - 1.25, z + 0.2, r * 0.46) - 0.04, z + 0.2, r * 0.46, 0.45);
    seafan(x - 0.5, y + 0.12, z - 0.75, 1.75, colors, -0.1);
    seafan(x + 0.75, ground(x + 0.75, z - 0.7), z - 0.7, 1.35, rose, 0.22);
    taken.push([x, z, 0.95], [x + 1.22, z, 0.45], [x - 1.1, z, 0.45], [x, z - 0.75, 0.7]);
  }
  function domes(x, z, r, colors) {
    select(x, z);
    const y = ground(x, z);
    brain(x, y - 0.04, z, r, colors);
    brain(x + r * 1.45, ground(x + r * 1.45, z + 0.12) - 0.02, z + 0.12, r * 0.55, rose);
    staghorn(x - r * 1.6, ground(x - r * 1.6, z) - 0.03, z, 1.15, scarlet, 5);
    seafan(x + 0.3, ground(x + 0.3, z - 1), z - 1, 1.7, scarlet, 0.1);
    taken.push([x, z, r + 0.1], [x + r * 1.45, z, r * 0.6], [x - r * 1.6, z, 0.6], [x + 0.3, z - 1, 0.5]);
  }
  arch(10.5, 0.9, 1.75, 2.35, scarlet);
  cathedral(42.5, 1.85, 2.3, scarlet);
  terrace(69, 6.9, 0.82, ember);
  organ(65.5, 16.9, 1.35, violet);
  cathedral(44.5, 32.85, 2.1, rose);
  arch(30.5, 27.75, 1.7, 2.2, scarlet);
  nursery(65.5, 29.95, 0.78, scarlet);
  domes(69.5, 34.9, 0.74, ember);
  terrace(52.5, 44.9, 0.78, scarlet);
  nursery(63.5, 48.95, 0.84, rose);
  organ(10.5, 57.95, 1.3, ember);
  domes(55.5, 54.95, 0.72, rose);
  arch(52.5, 68.8, 1.55, 2, rose);
  cathedral(70.5, 60.9, 2.2, scarlet);
  terrace(14.5, 22.85, 0.9, scarlet);
  cathedral(40, 44.8, 2.1, ember);

  // ---- The hedge of coral along every bank.
  // Low encrusting growth between the tall colonies.
  function carpet(x, z) {
    for (let i = 0; i < 2; i++) {
      const u = x + jitter(0.5),
        v = z + jitter(0.5);
      if (shore(u, v) < 0.3 || !free(u, v, 0.2)) continue;
      const b = ground(u, v),
        h = min(headroom(u, v, 0.16) - b, range(0.24, 0.6)),
        q = random(),
        c = random() < 0.6 ? colony(u, v) : pick(reds);
      if (h < 0.13) continue;
      if (q < 0.24) table(u, b - 0.03, v, h * 0.72, c, 2);
      else if (q < 0.42) brain(u, b - 0.05, v, h * 0.55, c);
      else if (q < 0.6) staghorn(u, b - 0.03, v, h, c, 4, 1);
      else if (q < 0.74) sponges(u, b - 0.03, v, h, c, 4);
      else if (q < 0.94) grass(u, b - 0.04, v, h, pick([jade, mint, pine]), 7);
      else anemone(u, b, v, min(0.24, h * 0.5));
    }
  }
  function hedge(x, z, d) {
    if (d > REACH - 0.1) return;
    const u = x + jitter(0.2),
      v = z + jitter(0.2),
      s = shore(u, v);
    if (s < 0.16) return;
    const front = open(x, z + 1),
      y = ground(u, v),
      pool = 0.5 + 0.5 * noise(u * 0.42 + 5, v * 0.42);
    // Boulders need a bench to sit on. A steep face would leave them hanging.
    const steep = y - min(ground(u, v + 0.7), ground(u - 0.7, v), ground(u + 0.7, v)) > 0.62;
    const colors = random() < 0.74 ? colony(x, z) : pick(reds);
    select(x, z);
    if (d < 1.1) {
      const room = headroom(u, v, 0.24) - y;
      if (!free(u, v, 0.3)) return;
      const w = min(0.6, s * 0.86 + 0.05);
      let perch = y;
      if (random() < 0.6 && room > 0.16 && !steep) {
        const h = min(room * 0.7, range(0.3, 0.62));
        rock(u, y - 0.3, v, w, h + 0.3, w * 0.86, 1);
        claim(u, v, w * 0.8);
        perch = y + h * 0.8;
      }
      const left = headroom(u, v, 0.3) - perch,
        roll = random();
      if (left > 0.85 && (front || random() < 0.5) && roll < 0.5) {
        seafan(u, perch - 0.05, v, min(left, range(0.95, 1.75)), colors);
      } else if (left > 0.5 && roll < 0.68)
        staghorn(u, perch - 0.04, v, min(left, range(0.6, 0.95)), colors, 4);
      else if (left > 0.3 && roll < 0.82)
        table(u, perch - 0.05, v, min(0.46, left * 0.62, s * 0.85), colors, left > 0.7 ? 3 : 2);
      else if (left > 0.24 && roll < 0.92) sponges(u, perch - 0.04, v, min(left, range(0.4, 0.8)), colors, 5);
      else if (left > 0.17) brain(u, perch - 0.06, v, min(0.36, left, s * 0.8), colors);
      // Small growth softens the foot of every bank.
      for (let i = 0; i < 4; i++) {
        const a = random() * tau,
          px = u + 0.5 * cos(a),
          pz = v + 0.5 * sin(a),
          gap = shore(px, pz);
        if (gap < 0.05 || !free(px, pz, 0.1)) continue;
        const b = ground(px, pz),
          h = min(headroom(px, pz, 0.12) - b, range(0.24, 0.5));
        if (h < 0.12) continue;
        const q = random();
        if (q < 0.3) grass(px, b - 0.03, pz, h, pick([jade, mint]), 7);
        else if (q < 0.52) staghorn(px, b - 0.02, pz, h, pick(reds), 3, 1);
        else if (q < 0.68) brain(px, b - 0.03, pz, min(0.2, h * 0.7), pick(reds));
        else if (q < 0.82) sponges(px, b - 0.02, pz, h * 0.9, pick([violet, ember, rose]), 3);
        else if (q < 0.9 && h > 0.24) anemone(px, b, pz, min(0.2, h * 0.6));
        else rock(px, b - 0.12, pz, 0.2, 0.12 + h * 0.7, 0.18, 1);
      }
      return;
    }
    if (!free(u, v, 0.45)) return;
    const near = d < 2.1,
      far = d > 4.2;
    if (far && random() < (d > 6 ? 0.68 : 0.55)) return;
    const room = headroom(u, v, 0.5) - y;
    if (room < 0.3) return;
    const roll = random();
    if (far) {
      // Dark bommies and tall fans read as silhouettes through the blue.
      const h = min(room, range(1, 2.7) * (0.6 + pool));
      if (roll < 0.58 && !steep) {
        const w = range(0.65, 1.2);
        rock(u, y - 0.5, v, w, h * 0.8 + 0.5, range(0.6, 1), 0.72);
        claim(u, v, w);
        if (room > h + 0.6 && random() < 0.5)
          seafan(u, y + h * 0.74, v, min(1.2, room - h), colors, jitter(0.4), 0, false);
      } else kelp(u, y - 0.1, v, min(room, range(1.6, 3)), pine, 4);
      return;
    }
    if (roll < 0.27 && !steep) {
      const h = min(room * 0.75, range(0.5, 1.5) * (0.55 + pool)),
        w = range(0.5, 0.82);
      rock(u, y - 0.45, v, w, h + 0.45, w * range(0.7, 0.95), near ? 1 : 0.86);
      claim(u, v, w);
      const over = headroom(u, v, 0.4) - y - h;
      if (over > 0.4) {
        if (random() < 0.5) seafan(u, y + h * 0.93, v, min(over, range(0.7, 1.5)), colors);
        else table(u, y + h * 0.93, v, min(0.5, over * 0.6), colors, 2);
      }
    } else if (roll < 0.55 && room > 0.8)
      seafan(
        u,
        y - 0.05,
        v,
        min(room, range(1.25, 2.3) * (near ? 0.95 : 1.08)),
        colors,
        jitter(0.4),
        0,
        near,
      );
    else if (roll < 0.7) staghorn(u, y - 0.05, v, min(room, range(0.8, 1.4)), colors, 5, near ? 2 : 1);
    else if (roll < 0.83) {
      table(u, y - 0.05, v, min(0.8, room * 0.55), colors, room > 1 ? 3 : 2);
      claim(u, v, 0.5);
    } else if (room > 0.8) kelp(u, y - 0.1, v, min(room, range(1.3, 2.6)), pool > 0.5 ? jade : pine, 5);
    else brain(u, y - 0.06, v, min(0.5, room), colors);
  }
  // Route 126 has pools just across the border. Dress the reef above them.
  const seen = (x, z, d) => (z > 73 && x > 3 && x < 46 ? min(d, 3) : d);
  for (const { x, z, d } of terrain) if (d > 0) hedge(x, z, seen(x, z, d));
  for (const { x, z, d } of terrain)
    if (d > 1 && (seen(x, z, d) < 4.3 || (d < 6 && random() < 0.4))) {
      select(x, z);
      carpet(x, z);
    }

  // ---- The floor stays swimmable: nothing here rises above the knee.
  for (const { x, z, d } of terrain) {
    if (d >= 0) continue;
    select(x, z);
    snow(x, z);
    const sign = signs.some((p) => p.x === x && p.z === z);
    const edge = d > -0.84,
      pale = wash(x, z) === 1,
      patch = noise(x * 0.66, z * 0.66);
    if (meadow(x, z)) {
      for (let i = 0; i < 9; i++) {
        const u = x + ((i % 3) - 1) * 0.33 + jitter(0.18),
          v = z + (floor(i / 3) - 1) * 0.33 + jitter(0.18);
        const sparse = noise(u * 1.3 + 20, v * 1.3);
        if (sparse < -0.55) continue;
        grass(
          u,
          -0.012,
          v,
          range(0.36, 0.54) + 0.12 * patch,
          sparse > 0.3 ? mint : random() < 0.36 ? pine : jade,
          9,
        );
      }
      // Scarlet seedlings keep the colour of the reef alive in the beds.
      if (random() < 0.2)
        staghorn(x + jitter(0.36), -0.02, z + jitter(0.36), range(0.2, 0.3), pick(reds), 3, 1);
    }
    if (sign) continue;
    if (edge)
      for (let i = 0; i < 3; i++) {
        const u = x + jitter(0.49),
          v = z + jitter(0.49);
        if (shore(u, v) < -0.2) continue;
        const q = random();
        if (q < 0.5) grass(u, -0.014, v, range(0.18, 0.32), pick([jade, mint]), 6);
        else if (q < 0.75) staghorn(u, -0.02, v, range(0.18, 0.3), pick(reds), 3, 1);
        else rock(u, -0.08, v, range(0.1, 0.2), range(0.16, 0.26), range(0.1, 0.17));
      }
    if (random() < (edge ? 0.62 : 0.36)) {
      const u = x + jitter(0.33),
        v = z + jitter(0.33);
      const c = pick([0xb3807c, 0xd98d80, 0xd9b39c, 0x7d7fa0]);
      for (let i = 0; i < 6; i++) {
        const w = 0.02 + random() ** 3 * 0.085;
        chip(u + jitter(0.28), 0.002, v + jitter(0.18), w, 0.36 * w, i ? c : 0xfff0d6);
      }
      if (meadow(x, z)) continue;
      const q = random();
      if (q < 0.2) scallop(u, 0, v, range(0.15, 0.25), pick([0xff6a6a, 0xffa070, 0xf58ab0]), random() * tau);
      else if (q < 0.33) star(u, 0, v, range(0.15, 0.25), pick([0xff4a30, 0xe03070, 0xff8a30]));
      else if (q < 0.4) urchin(u, 0, v, range(0.13, 0.19));
      else if (q < 0.5 && pale) {
        // Bleached coral fingers, broken off by the last swell.
        for (let i = 0; i < 3; i++) {
          const a = random() * tau,
            l = range(0.1, 0.2),
            px = u + jitter(0.2),
            pz = v + jitter(0.16);
          tube(
            [
              [px, 0.02, pz, 0.022, 0xffe4d0],
              [px + l * 0.6 * cos(a), 0.035, pz + l * 0.6 * sin(a), 0.019, 0xffd8c6],
              [px + l * cos(a + 0.4), 0.03, pz + l * sin(a + 0.4), 0.012, 0xfff4e6],
            ],
            5,
          );
        }
      }
    }
    if (edge && random() < 0.07) bubbles(x + jitter(0.3), 0.07, z + jitter(0.3), 5);
  }
  // Sifted fragments ring each buried find without marking its centre.
  for (const { x, z } of signs) {
    select(x, z);
    const a = range(0, tau);
    for (let i = 0; i < 15; i++) {
      const t = a + i * 0.38,
        r = range(0.27, 0.36);
      chip(
        x + r * cos(t),
        0.002,
        z + r * 0.8 * sin(t),
        range(0.026, 0.058),
        range(0.014, 0.044),
        pick([0xd0707c, 0xffecc8, 0xffb49a, 0xffd6cc]),
      );
    }
    scallop(x - 0.28, 0, z + 0.16, 0.17, 0xff8f80, 2.58);
  }

  const finish = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide });
  for (const { bed, p, c, i, leaves, slopes } of chunks.values()) {
    if (!i.length) continue;
    const geometry = new T.BufferGeometry();
    geometry.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    geometry.setAttribute("color", new T.Float32BufferAttribute(c, 3));
    geometry.setIndex(i);
    geometry.computeVertexNormals();
    // Thin blades take skylight on either face.
    const normal = geometry.attributes.normal;
    for (const [start, end] of leaves)
      for (let j = start; j < end; j++) {
        const x = normal.getX(j),
          y = abs(normal.getY(j)) + 0.48,
          z = normal.getZ(j),
          k = 1 / hypot(x, y, z);
        normal.setXYZ(j, x * k, y * k, z * k);
      }
    for (const [j, x, y, z] of slopes) {
      const k = 1 / hypot(x, y, z);
      normal.setXYZ(j, x * k, y * k, z * k);
    }
    const object = new T.Mesh(geometry, finish);
    object.name = bed ? "Coral gardens · seafloor" : "Coral gardens · reef";
    if (bed) object.userData.fieldMaterial = 1;
    root.add(object);
  }
}
